package bots

import (
	"context"
	"encoding/json"
	"crypto/rand"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

var (
	ErrInvalidAIConfig = errors.New("invalid bot AI configuration")
	ErrAIConfigNotFound = errors.New("bot AI configuration not found")
	ErrAIProviderUnavailable = errors.New("AI provider model service is unavailable")
	ErrAIKeyRequired = errors.New("AI provider API key is required")
)

type AIProvider struct {
	ID string `json:"id"`
	Name string `json:"name"`
	BaseURL string `json:"base_url"`
}

type AIConfig struct {
	BotID string `json:"bot_id"`
	Provider string `json:"provider"`
	Model string `json:"model"`
	Enabled bool `json:"enabled"`
	KeyConfigured bool `json:"key_configured"`
	UpdatedAt time.Time `json:"updated_at"`
}

type AIConfigInput struct {
	Provider string `json:"provider"`
	Model string `json:"model"`
	APIKey string `json:"api_key"`
	Enabled bool `json:"enabled"`
}

type AIModel struct {
	ID string `json:"id"`
}

var aiProviders = []AIProvider{
	{ID:"openai",Name:"OpenAI",BaseURL:"https://api.openai.com/v1"},
	{ID:"deepseek",Name:"DeepSeek",BaseURL:"https://api.deepseek.com/v1"},
	{ID:"openrouter",Name:"OpenRouter",BaseURL:"https://openrouter.ai/api/v1"},
	{ID:"siliconflow",Name:"SiliconFlow",BaseURL:"https://api.siliconflow.cn/v1"},
	{ID:"dashscope",Name:"阿里云百炼",BaseURL:"https://dashscope.aliyuncs.com/compatible-mode/v1"},
}

func ListAIProviders() []AIProvider {
	result:=make([]AIProvider,len(aiProviders));copy(result,aiProviders);return result
}

func aiProviderByID(id string)(AIProvider,bool){
	for _,provider:=range aiProviders{if provider.ID==id{return provider,true}}
	return AIProvider{},false
}

func (s *Service) GetAIConfig(ctx context.Context,tenantID,botID string)(AIConfig,error){
	var result AIConfig
	var hasCiphertext bool
	err:=s.pool.QueryRow(ctx,`SELECT c.bot_id::text,c.provider,c.model,c.enabled,(octet_length(c.api_key_ciphertext)>0),c.updated_at
		FROM telegram_bot_ai_configs c JOIN telegram_bots b ON b.id=c.bot_id AND b.tenant_id=c.tenant_id
		WHERE c.tenant_id=$1 AND c.bot_id=$2`,tenantID,botID).Scan(&result.BotID,&result.Provider,&result.Model,&result.Enabled,&hasCiphertext,&result.UpdatedAt)
	if errors.Is(err,pgx.ErrNoRows){
		var exists bool
		if e:=s.pool.QueryRow(ctx,`SELECT EXISTS(SELECT 1 FROM telegram_bots WHERE tenant_id=$1 AND id=$2)`,tenantID,botID).Scan(&exists);e!=nil{return AIConfig{},fmt.Errorf("verify Bot ownership: %w",e)}
		if !exists{return AIConfig{},ErrNotFound}
		return AIConfig{BotID:botID},nil
	}
	if err!=nil{return AIConfig{},fmt.Errorf("read Bot AI config: %w",err)}
	result.KeyConfigured=hasCiphertext
	return result,nil
}

func (s *Service) SaveAIConfig(ctx context.Context,tenantID,botID,actorUserID string,input AIConfigInput)(AIConfig,error){
	provider,ok:=aiProviderByID(input.Provider)
	if !ok||(input.Enabled&&input.Model=="")||len(input.Model)>160||strings.TrimSpace(input.Model)!=input.Model||strings.ContainsAny(input.Model,"\r\n")||len(input.APIKey)>4096||strings.TrimSpace(input.APIKey)!=input.APIKey {
		return AIConfig{},ErrInvalidAIConfig
	}
	var exists bool
	if err:=s.pool.QueryRow(ctx,`SELECT EXISTS(SELECT 1 FROM telegram_bots WHERE tenant_id=$1 AND id=$2)`,tenantID,botID).Scan(&exists);err!=nil{return AIConfig{},fmt.Errorf("verify Bot ownership: %w",err)}
	if !exists{return AIConfig{},ErrNotFound}
	var oldProvider string
	var oldCiphertext,oldNonce []byte
	err:=s.pool.QueryRow(ctx,`SELECT provider,api_key_ciphertext,api_key_nonce FROM telegram_bot_ai_configs WHERE tenant_id=$1 AND bot_id=$2`,tenantID,botID).Scan(&oldProvider,&oldCiphertext,&oldNonce)
	if err!=nil&&!errors.Is(err,pgx.ErrNoRows){return AIConfig{},fmt.Errorf("read existing Bot AI key: %w",err)}
	if input.APIKey=="" {
		if len(oldCiphertext)==0||oldProvider!=input.Provider{return AIConfig{},ErrAIKeyRequired}
	} else {
		nonce:=make([]byte,s.aead.NonceSize())
		if _,err:=rand.Read(nonce);err!=nil{return AIConfig{},fmt.Errorf("generate AI key nonce: %w",err)}
		aad:=[]byte("tg-group/bot-ai/v1:"+tenantID+":"+botID)
		ciphertext:=s.aead.Seal(nil,nonce,[]byte(input.APIKey),aad)
		oldCiphertext,oldNonce=ciphertext,nonce
	}
	tx,err:=s.pool.Begin(ctx);if err!=nil{return AIConfig{},fmt.Errorf("begin Bot AI config transaction: %w",err)}
	defer tx.Rollback(ctx)
	if _,err:=tx.Exec(ctx,`INSERT INTO telegram_bot_ai_configs(bot_id,tenant_id,provider,model,api_key_ciphertext,api_key_nonce,enabled,updated_at)
		VALUES($1,$2,$3,$4,$5,$6,$7,now()) ON CONFLICT(bot_id) DO UPDATE SET tenant_id=EXCLUDED.tenant_id,
		provider=EXCLUDED.provider,model=EXCLUDED.model,api_key_ciphertext=EXCLUDED.api_key_ciphertext,
		api_key_nonce=EXCLUDED.api_key_nonce,enabled=EXCLUDED.enabled,updated_at=now()`,
		botID,tenantID,provider.ID,input.Model,oldCiphertext,oldNonce,input.Enabled);err!=nil{return AIConfig{},fmt.Errorf("save Bot AI config: %w",err)}
	if _,err:=tx.Exec(ctx,`INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata)
		VALUES($1,$2,'bot.ai_config.update','telegram_bot',$3,jsonb_build_object('provider',$4::text,'model',$5::text,'enabled',$6::boolean,'key_rotated',$7::boolean))`,
		tenantID,actorUserID,botID,provider.ID,input.Model,input.Enabled,input.APIKey!="");err!=nil{return AIConfig{},fmt.Errorf("audit Bot AI config update: %w",err)}
	if err:=tx.Commit(ctx);err!=nil{return AIConfig{},fmt.Errorf("commit Bot AI config: %w",err)}
	return s.GetAIConfig(ctx,tenantID,botID)
}

func (s *Service) ListAIModels(ctx context.Context,tenantID,botID string)([]AIModel,error){
	var providerID string
	var ciphertext,nonce []byte
	err:=s.pool.QueryRow(ctx,`SELECT c.provider,c.api_key_ciphertext,c.api_key_nonce
		FROM telegram_bot_ai_configs c JOIN telegram_bots b ON b.id=c.bot_id AND b.tenant_id=c.tenant_id
		WHERE c.tenant_id=$1 AND c.bot_id=$2`,tenantID,botID).Scan(&providerID,&ciphertext,&nonce)
	if errors.Is(err,pgx.ErrNoRows){return nil,ErrAIConfigNotFound};if err!=nil{return nil,fmt.Errorf("load Bot AI provider: %w",err)}
	provider,ok:=aiProviderByID(providerID);if !ok{return nil,ErrInvalidAIConfig}
	aad:=[]byte("tg-group/bot-ai/v1:"+tenantID+":"+botID)
	apiKey,err:=s.aead.Open(nil,nonce,ciphertext,aad);if err!=nil{return nil,errors.New("stored AI provider key could not be decrypted")}
	endpoint:=strings.TrimRight(provider.BaseURL,"/")+"/models"
	req,err:=http.NewRequestWithContext(ctx,http.MethodGet,endpoint,nil);if err!=nil{return nil,ErrAIProviderUnavailable}
	req.Header.Set("Authorization","Bearer "+string(apiKey))
	client:=&http.Client{Timeout:15*time.Second,CheckRedirect:func(*http.Request,[]*http.Request)error{return http.ErrUseLastResponse}}
	response,err:=client.Do(req);if err!=nil{return nil,ErrAIProviderUnavailable};defer response.Body.Close()
	body,err:=io.ReadAll(io.LimitReader(response.Body,2<<20));if err!=nil{return nil,ErrAIProviderUnavailable}
	if response.StatusCode<200||response.StatusCode>=300{return nil,fmt.Errorf("%w: provider returned HTTP %d",ErrAIProviderUnavailable,response.StatusCode)}
	return parseAIModels(body)
}

func parseAIModels(body []byte)([]AIModel,error){
	var payload struct{Data []struct{ID string `json:"id"`} `json:"data"`}
	if err:=json.Unmarshal(body,&payload);err!=nil{return nil,fmt.Errorf("%w: invalid model response",ErrAIProviderUnavailable)}
	models:=make([]AIModel,0,len(payload.Data));seen:=map[string]bool{}
	for _,item:=range payload.Data{item.ID=strings.TrimSpace(item.ID);if item.ID!=""&&!seen[item.ID]{models=append(models,AIModel{ID:item.ID});seen[item.ID]=true}}
	return models,nil
}

