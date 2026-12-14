package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

var (
	ErrAgentAPIKeyAccessDenied = errors.New("agent API key access denied")
	ErrAgentAPIKeyNotFound = errors.New("agent API key not found")
	ErrAgentAPIKeyRevoked = errors.New("agent API key is revoked")
	ErrInvalidAgentAPIKeyInput = errors.New("invalid agent API key input")
)

var allowedAgentAPIKeyScopes = map[string]struct{}{
	"profile:read": {},
	"customers:read": {},
	"team:read": {},
}

type AgentAPIKey struct {
	ID string `json:"id"`
	Name string `json:"name"`
	Prefix string `json:"prefix"`
	Scopes []string `json:"scopes"`
	Status string `json:"status"`
	CreatedAt time.Time `json:"created_at"`
	LastUsedAt *time.Time `json:"last_used_at"`
	ExpiresAt *time.Time `json:"expires_at"`
	RevokedAt *time.Time `json:"revoked_at"`
}

type CreatedAgentAPIKey struct {
	AgentAPIKey
	Secret string `json:"secret"`
}

func normalizeAgentAPIKeyScopes(scopes []string) ([]string, error) {
	if len(scopes) == 0 || len(scopes) > len(allowedAgentAPIKeyScopes) { return nil, ErrInvalidAgentAPIKeyInput }
	seen := make(map[string]struct{}, len(scopes))
	result := make([]string, 0, len(scopes))
	for _, scope := range scopes {
		scope = strings.TrimSpace(scope)
		if _, ok := allowedAgentAPIKeyScopes[scope]; !ok { return nil, ErrInvalidAgentAPIKeyInput }
		if _, ok := seen[scope]; ok { return nil, ErrInvalidAgentAPIKeyInput }
		seen[scope] = struct{}{}
		result = append(result, scope)
	}
	return result, nil
}

func generateAgentAPIKey() (string, string, []byte, error) {
	random := make([]byte, 32)
	if _, err := rand.Read(random); err != nil { return "", "", nil, fmt.Errorf("generate agent API key: %w", err) }
	secret := "tgag_" + base64.RawURLEncoding.EncodeToString(random)
	prefix := secret[:13]
	sum := sha256.Sum256([]byte(secret))
	return secret, prefix, sum[:], nil
}

func (s *Service) CreateAgentAPIKey(ctx context.Context, userID, tenantID, name string, scopes []string) (CreatedAgentAPIKey, error) {
	name = strings.TrimSpace(name)
	if len(name) < 2 || len(name) > 80 { return CreatedAgentAPIKey{}, ErrInvalidAgentAPIKeyInput }
	normalized, err := normalizeAgentAPIKeyScopes(scopes)
	if err != nil { return CreatedAgentAPIKey{}, err }
	secret, prefix, hash, err := generateAgentAPIKey()
	if err != nil { return CreatedAgentAPIKey{}, err }
	tx, err := s.pool.BeginTx(ctx, pgx.TxOptions{})
	if err != nil { return CreatedAgentAPIKey{}, fmt.Errorf("begin create agent API key: %w", err) }
	defer tx.Rollback(ctx)
	var status string
	if err := tx.QueryRow(ctx, "SELECT status FROM agent_profiles WHERE user_id=$1 FOR SHARE", userID).Scan(&status); err != nil {
		if errors.Is(err, pgx.ErrNoRows) { return CreatedAgentAPIKey{}, ErrAgentAPIKeyAccessDenied }
		return CreatedAgentAPIKey{}, fmt.Errorf("load agent profile: %w", err)
	}
	if status != "active" { return CreatedAgentAPIKey{}, ErrAgentAPIKeyAccessDenied }
	item, err := insertAgentAPIKey(ctx, tx, userID, tenantID, name, prefix, hash, normalized, nil)
	if err != nil { return CreatedAgentAPIKey{}, err }
	if err := writeAgentAPIKeyAudit(ctx, tx, tenantID, userID, "agent_api_key.create", item.ID, prefix, normalized); err != nil { return CreatedAgentAPIKey{}, err }
	if err := tx.Commit(ctx); err != nil { return CreatedAgentAPIKey{}, fmt.Errorf("commit create agent API key: %w", err) }
	return CreatedAgentAPIKey{AgentAPIKey:item, Secret:secret}, nil
}

func insertAgentAPIKey(ctx context.Context, tx pgx.Tx, userID, tenantID, name, prefix string, hash []byte, scopes []string, rotatedFrom *string) (AgentAPIKey, error) {
	var item AgentAPIKey
	err := tx.QueryRow(ctx, "INSERT INTO agent_api_keys(tenant_id,user_id,name,key_prefix,secret_hash,scopes,rotated_from_id) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id::text,name,key_prefix,scopes,status,created_at,last_used_at,expires_at,revoked_at", tenantID,userID,name,prefix,hash,scopes,rotatedFrom).
		Scan(&item.ID,&item.Name,&item.Prefix,&item.Scopes,&item.Status,&item.CreatedAt,&item.LastUsedAt,&item.ExpiresAt,&item.RevokedAt)
	if err != nil { return AgentAPIKey{}, fmt.Errorf("insert agent API key: %w", err) }
	return item,nil
}

func writeAgentAPIKeyAudit(ctx context.Context, tx pgx.Tx, tenantID,userID,action,keyID,prefix string,scopes []string) error {
	_,err:=tx.Exec(ctx,"INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata) VALUES($1,$2,$3,'agent_api_key',$4,jsonb_build_object('prefix',$5::text,'scopes',$6::text[]))",tenantID,userID,action,keyID,prefix,scopes)
	if err!=nil{return fmt.Errorf("write agent API key audit: %w",err)}
	return nil
}

func (s *Service) ListAgentAPIKeys(ctx context.Context, userID string) ([]AgentAPIKey, error) {
	var active bool
	if err:=s.pool.QueryRow(ctx,"SELECT EXISTS(SELECT 1 FROM agent_profiles WHERE user_id=$1 AND status='active')",userID).Scan(&active);err!=nil{return nil,fmt.Errorf("check agent API key access: %w",err)}
	if !active{return nil,ErrAgentAPIKeyAccessDenied}
	rows,err:=s.pool.Query(ctx,"SELECT id::text,name,key_prefix,scopes,status,created_at,last_used_at,expires_at,revoked_at FROM agent_api_keys WHERE user_id=$1 ORDER BY created_at DESC,id DESC",userID)
	if err!=nil{return nil,fmt.Errorf("list agent API keys: %w",err)}
	defer rows.Close()
	items:=make([]AgentAPIKey,0)
	for rows.Next(){
		var item AgentAPIKey
		if err:=rows.Scan(&item.ID,&item.Name,&item.Prefix,&item.Scopes,&item.Status,&item.CreatedAt,&item.LastUsedAt,&item.ExpiresAt,&item.RevokedAt);err!=nil{return nil,fmt.Errorf("scan agent API key: %w",err)}
		items=append(items,item)
	}
	if err:=rows.Err();err!=nil{return nil,fmt.Errorf("iterate agent API keys: %w",err)}
	return items,nil
}

func (s *Service) RevokeAgentAPIKey(ctx context.Context,userID,tenantID,keyID string) error {
	tx,err:=s.pool.BeginTx(ctx,pgx.TxOptions{})
	if err!=nil{return fmt.Errorf("begin revoke agent API key: %w",err)}
	defer tx.Rollback(ctx)
	tag,err:=tx.Exec(ctx,"UPDATE agent_api_keys SET status='revoked',revoked_at=now() WHERE id=$1 AND user_id=$2 AND status='active'",keyID,userID)
	if err!=nil{return fmt.Errorf("revoke agent API key: %w",err)}
	if tag.RowsAffected()==0{return ErrAgentAPIKeyNotFound}
	if _,err:=tx.Exec(ctx,"INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id) VALUES($1,$2,'agent_api_key.revoke','agent_api_key',$3)",tenantID,userID,keyID);err!=nil{return fmt.Errorf("write agent API key revoke audit: %w",err)}
	if err:=tx.Commit(ctx);err!=nil{return fmt.Errorf("commit revoke agent API key: %w",err)}
	return nil
}

func (s *Service) RotateAgentAPIKey(ctx context.Context,userID,tenantID,keyID string) (CreatedAgentAPIKey,error) {
	secret,prefix,hash,err:=generateAgentAPIKey()
	if err!=nil{return CreatedAgentAPIKey{},err}
	tx,err:=s.pool.BeginTx(ctx,pgx.TxOptions{})
	if err!=nil{return CreatedAgentAPIKey{},fmt.Errorf("begin rotate agent API key: %w",err)}
	defer tx.Rollback(ctx)
	var activeAgent bool
	if err:=tx.QueryRow(ctx,"SELECT EXISTS(SELECT 1 FROM agent_profiles WHERE user_id=$1 AND status='active')",userID).Scan(&activeAgent);err!=nil{return CreatedAgentAPIKey{},fmt.Errorf("check agent API key rotation access: %w",err)}
	if !activeAgent{return CreatedAgentAPIKey{},ErrAgentAPIKeyAccessDenied}
	var name string
	var scopes []string
	var oldPrefix string
	err=tx.QueryRow(ctx,"SELECT name,scopes,key_prefix FROM agent_api_keys WHERE id=$1 AND user_id=$2 AND status='active' FOR UPDATE",keyID,userID).Scan(&name,&scopes,&oldPrefix)
	if err!=nil{
		if errors.Is(err,pgx.ErrNoRows){return CreatedAgentAPIKey{},ErrAgentAPIKeyNotFound}
		return CreatedAgentAPIKey{},fmt.Errorf("load agent API key for rotation: %w",err)
	}
	if _,err=tx.Exec(ctx,"UPDATE agent_api_keys SET status='revoked',revoked_at=now() WHERE id=$1",keyID);err!=nil{return CreatedAgentAPIKey{},fmt.Errorf("revoke old agent API key: %w",err)}
	item,err:=insertAgentAPIKey(ctx,tx,userID,tenantID,name,prefix,hash,scopes,&keyID)
	if err!=nil{return CreatedAgentAPIKey{},err}
	if err:=writeAgentAPIKeyAudit(ctx,tx,tenantID,userID,"agent_api_key.rotate",item.ID,prefix,scopes);err!=nil{return CreatedAgentAPIKey{},err}
	if _,err:=tx.Exec(ctx,"INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata) VALUES($1,$2,'agent_api_key.rotate_old','agent_api_key',$3,jsonb_build_object('replaced_by',$4::text,'prefix',$5::text))",tenantID,userID,keyID,item.ID,oldPrefix);err!=nil{return CreatedAgentAPIKey{},fmt.Errorf("write old key rotation audit: %w",err)}
	if err:=tx.Commit(ctx);err!=nil{return CreatedAgentAPIKey{},fmt.Errorf("commit rotate agent API key: %w",err)}
	return CreatedAgentAPIKey{AgentAPIKey:item,Secret:secret},nil
}



var (
	ErrAgentAPIKeyUnauthorized = errors.New("invalid or inactive agent API key")
	ErrAgentAPIKeyScopeDenied = errors.New("agent API key scope denied")
	ErrAgentAPIKeyRateLimited = errors.New("agent API key rate limited")
)

type AgentAPIPrincipal struct {
	KeyID string
	UserID string
	TenantID string
	Scopes []string
}

type AgentAPIKeyUsage struct {
	ID int64 `json:"id"`
	Method string `json:"method"`
	Path string `json:"path"`
	CreatedAt time.Time `json:"created_at"`
}

// AuthenticateAgentAPIKey validates the one-time secret, agent/account state,
// required scope, and a serialized per-key rate limit. Successful requests are
// recorded without ever persisting the bearer secret.
func (s *Service) AuthenticateAgentAPIKey(ctx context.Context, secret, requiredScope, method, path string) (AgentAPIPrincipal, error) {
	secret = strings.TrimSpace(secret)
	if len(secret) < 40 || !strings.HasPrefix(secret, "tgag_") { return AgentAPIPrincipal{}, ErrAgentAPIKeyUnauthorized }
	prefix := secret[:13]
	sum := sha256.Sum256([]byte(secret))
	tx,err:=s.pool.BeginTx(ctx,pgx.TxOptions{})
	if err!=nil{return AgentAPIPrincipal{},fmt.Errorf("begin agent API authentication: %w",err)}
	defer tx.Rollback(ctx)
	var principal AgentAPIPrincipal
	err=tx.QueryRow(ctx,"SELECT k.id::text,k.user_id::text,k.tenant_id::text,k.scopes FROM agent_api_keys k JOIN agent_profiles p ON p.user_id=k.user_id JOIN users u ON u.id=k.user_id JOIN tenants t ON t.id=k.tenant_id WHERE k.key_prefix=$1 AND k.secret_hash=$2 AND k.status='active' AND (k.expires_at IS NULL OR k.expires_at>now()) AND p.status='active' AND u.status='active' AND t.status='active' FOR UPDATE OF k",prefix,sum[:]).
		Scan(&principal.KeyID,&principal.UserID,&principal.TenantID,&principal.Scopes)
	if err!=nil{
		if errors.Is(err,pgx.ErrNoRows){return AgentAPIPrincipal{},ErrAgentAPIKeyUnauthorized}
		return AgentAPIPrincipal{},fmt.Errorf("load agent API key principal: %w",err)
	}
	allowed:=false
	for _,scope:=range principal.Scopes{if scope==requiredScope{allowed=true;break}}
	if !allowed{return AgentAPIPrincipal{},ErrAgentAPIKeyScopeDenied}
	var recent int
	if err:=tx.QueryRow(ctx,"SELECT count(*) FROM agent_api_key_usage_logs WHERE api_key_id=$1 AND created_at>now()-interval '1 minute'",principal.KeyID).Scan(&recent);err!=nil{return AgentAPIPrincipal{},fmt.Errorf("count recent agent API requests: %w",err)}
	if recent>=60{return AgentAPIPrincipal{},ErrAgentAPIKeyRateLimited}
	if len(method)>12{method=method[:12]}
	if len(path)>240{path=path[:240]}
	if _,err:=tx.Exec(ctx,"UPDATE agent_api_keys SET last_used_at=now() WHERE id=$1",principal.KeyID);err!=nil{return AgentAPIPrincipal{},fmt.Errorf("update agent API key last use: %w",err)}
	if _,err:=tx.Exec(ctx,"INSERT INTO agent_api_key_usage_logs(tenant_id,api_key_id,method,path) VALUES($1,$2,$3,$4)",principal.TenantID,principal.KeyID,strings.ToUpper(method),path);err!=nil{return AgentAPIPrincipal{},fmt.Errorf("record agent API key usage: %w",err)}
	if err:=tx.Commit(ctx);err!=nil{return AgentAPIPrincipal{},fmt.Errorf("commit agent API key authentication: %w",err)}
	return principal,nil
}

func (s *Service) ListAgentAPIKeyUsage(ctx context.Context,userID,keyID string,limit,offset int)([]AgentAPIKeyUsage,int64,error){
	if limit<1||limit>100{limit=20};if offset<0{offset=0}
	var total int64
	if err:=s.pool.QueryRow(ctx,"SELECT count(*) FROM agent_api_key_usage_logs l JOIN agent_api_keys k ON k.id=l.api_key_id WHERE k.user_id=$1 AND k.id=$2",userID,keyID).Scan(&total);err!=nil{return nil,0,fmt.Errorf("count agent API key usage: %w",err)}
	rows,err:=s.pool.Query(ctx,"SELECT l.id,l.method,l.path,l.created_at FROM agent_api_key_usage_logs l JOIN agent_api_keys k ON k.id=l.api_key_id WHERE k.user_id=$1 AND k.id=$2 ORDER BY l.created_at DESC,l.id DESC LIMIT $3 OFFSET $4",userID,keyID,limit,offset)
	if err!=nil{return nil,0,fmt.Errorf("list agent API key usage: %w",err)}
	defer rows.Close()
	items:=make([]AgentAPIKeyUsage,0)
	for rows.Next(){var item AgentAPIKeyUsage;if err:=rows.Scan(&item.ID,&item.Method,&item.Path,&item.CreatedAt);err!=nil{return nil,0,fmt.Errorf("scan agent API key usage: %w",err)};items=append(items,item)}
	if err:=rows.Err();err!=nil{return nil,0,fmt.Errorf("iterate agent API key usage: %w",err)}
	return items,total,nil
}
