package bots

import (
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

type TenantAIConfig struct {
	Provider string `json:"provider"`
	Model string `json:"model"`
	Enabled bool `json:"enabled"`
	KeyConfigured bool `json:"key_configured"`
	UpdatedAt *time.Time `json:"updated_at"`
}

type TenantAIConfigInput struct {
	Provider string `json:"provider"`
	Model string `json:"model"`
	APIKey string `json:"api_key"`
	Enabled bool `json:"enabled"`
}

func (s *Service) GetTenantAIConfig(ctx context.Context,tenantID string)(TenantAIConfig,error){
	var result TenantAIConfig
	var hasKey bool
	err:=s.pool.QueryRow(ctx,"SELECT provider,model,enabled,(octet_length(api_key_ciphertext)>0),updated_at FROM tenant_ai_configs WHERE tenant_id=$1",tenantID).
		Scan(&result.Provider,&result.Model,&result.Enabled,&hasKey,&result.UpdatedAt)
	if errors.Is(err,pgx.ErrNoRows){return TenantAIConfig{},nil}
	if err!=nil{return TenantAIConfig{},fmt.Errorf("read tenant AI config: %w",err)}
	result.KeyConfigured=hasKey
	return result,nil
}

func (s *Service) SaveTenantAIConfig(ctx context.Context,tenantID,actorID string,input TenantAIConfigInput)(TenantAIConfig,error){
	provider,ok:=aiProviderByID(input.Provider)
	if !ok||(input.Enabled&&strings.TrimSpace(input.Model)=="")||len(input.Model)>160||strings.TrimSpace(input.Model)!=input.Model||strings.ContainsAny(input.Model,"\r\n")||len(input.APIKey)>4096||strings.TrimSpace(input.APIKey)!=input.APIKey||strings.ContainsAny(input.APIKey,"\\r\\n"){
		return TenantAIConfig{},ErrInvalidAIConfig
	}
	var oldProvider string
	var ciphertext,nonce []byte
	err:=s.pool.QueryRow(ctx,"SELECT provider,api_key_ciphertext,api_key_nonce FROM tenant_ai_configs WHERE tenant_id=$1",tenantID).Scan(&oldProvider,&ciphertext,&nonce)
	if err!=nil&&!errors.Is(err,pgx.ErrNoRows){return TenantAIConfig{},fmt.Errorf("read existing tenant AI key: %w",err)}
	if input.APIKey==""{
		if len(ciphertext)==0||oldProvider!=input.Provider{return TenantAIConfig{},ErrAIKeyRequired}
	}else{
		nonce=make([]byte,s.aead.NonceSize())
		if _,err:=rand.Read(nonce);err!=nil{return TenantAIConfig{},fmt.Errorf("generate tenant AI key nonce: %w",err)}
		aad:=[]byte("tg-group/tenant-ai/v1:"+tenantID)
		ciphertext=s.aead.Seal(nil,nonce,[]byte(input.APIKey),aad)
	}
	tx,err:=s.pool.Begin(ctx);if err!=nil{return TenantAIConfig{},fmt.Errorf("begin tenant AI config transaction: %w",err)}
	defer tx.Rollback(ctx)
	if _,err:=tx.Exec(ctx,`INSERT INTO tenant_ai_configs(tenant_id,provider,model,api_key_ciphertext,api_key_nonce,enabled,updated_by,updated_at)
		VALUES($1,$2,$3,$4,$5,$6,$7,now()) ON CONFLICT(tenant_id) DO UPDATE SET provider=EXCLUDED.provider,model=EXCLUDED.model,
		api_key_ciphertext=EXCLUDED.api_key_ciphertext,api_key_nonce=EXCLUDED.api_key_nonce,enabled=EXCLUDED.enabled,updated_by=EXCLUDED.updated_by,updated_at=now()`,
		tenantID,provider.ID,input.Model,ciphertext,nonce,input.Enabled,actorID);err!=nil{return TenantAIConfig{},fmt.Errorf("save tenant AI config: %w",err)}
	if _,err:=tx.Exec(ctx,`INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata)
		VALUES($1,$2,'tenant.ai_config.update','tenant_ai_config',$3,jsonb_build_object('provider',$4::text,'model',$5::text,'enabled',$6::boolean,'key_rotated',$7::boolean))`,
		tenantID,actorID,tenantID,provider.ID,input.Model,input.Enabled,input.APIKey!="");err!=nil{return TenantAIConfig{},fmt.Errorf("audit tenant AI config: %w",err)}
	if err:=tx.Commit(ctx);err!=nil{return TenantAIConfig{},fmt.Errorf("commit tenant AI config: %w",err)}
	return s.GetTenantAIConfig(ctx,tenantID)
}

func (s *Service) ListTenantAIModels(ctx context.Context,tenantID string)([]AIModel,error){
	var providerID string
	var ciphertext,nonce []byte
	err:=s.pool.QueryRow(ctx,"SELECT provider,api_key_ciphertext,api_key_nonce FROM tenant_ai_configs WHERE tenant_id=$1",tenantID).Scan(&providerID,&ciphertext,&nonce)
	if errors.Is(err,pgx.ErrNoRows){return nil,ErrAIConfigNotFound}
	if err!=nil{return nil,fmt.Errorf("load tenant AI provider: %w",err)}
	provider,ok:=aiProviderByID(providerID);if !ok{return nil,ErrInvalidAIConfig}
	aad:=[]byte("tg-group/tenant-ai/v1:"+tenantID)
	apiKey,err:=s.aead.Open(nil,nonce,ciphertext,aad);if err!=nil{return nil,errors.New("stored tenant AI key could not be decrypted")}
	endpoint:=strings.TrimRight(provider.BaseURL,"/")+"/models"
	req,err:=http.NewRequestWithContext(ctx,http.MethodGet,endpoint,nil);if err!=nil{return nil,ErrAIProviderUnavailable}
	req.Header.Set("Authorization","Bearer "+string(apiKey))
	client:=&http.Client{Timeout:15*time.Second,CheckRedirect:func(*http.Request,[]*http.Request)error{return http.ErrUseLastResponse}}
	response,err:=client.Do(req);if err!=nil{return nil,ErrAIProviderUnavailable};defer response.Body.Close()
	body,err:=io.ReadAll(io.LimitReader(response.Body,2<<20));if err!=nil{return nil,ErrAIProviderUnavailable}
	if response.StatusCode<200||response.StatusCode>=300{return nil,fmt.Errorf("%w: provider returned HTTP %d",ErrAIProviderUnavailable,response.StatusCode)}
	return parseAIModels(body)
}
