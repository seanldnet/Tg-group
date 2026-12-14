package auth

import (
	"context"
	"errors"
	"fmt"
	"os"
	"testing"
	"time"

	"github.com/seanldnet/tg-group/internal/database"
)

func TestNormalizeAgentAPIKeyScopes(t *testing.T) {
	if _,err:=normalizeAgentAPIKeyScopes([]string{"profile:read","unknown:scope"});!errors.Is(err,ErrInvalidAgentAPIKeyInput){t.Fatalf("unknown scope error = %v",err)}
	if _,err:=normalizeAgentAPIKeyScopes([]string{"team:read","team:read"});!errors.Is(err,ErrInvalidAgentAPIKeyInput){t.Fatalf("duplicate scope error = %v",err)}
	if _,err:=normalizeAgentAPIKeyScopes(nil);!errors.Is(err,ErrInvalidAgentAPIKeyInput){t.Fatalf("empty scope error = %v",err)}
	got,err:=normalizeAgentAPIKeyScopes([]string{"team:read","profile:read"})
	if err!=nil||len(got)!=2{t.Fatalf("valid scopes = %v, err=%v",got,err)}
}

func TestGenerateAgentAPIKey(t *testing.T) {
	secret,prefix,hash,err:=generateAgentAPIKey()
	if err!=nil{t.Fatal(err)}
	if len(secret)<40||len(prefix)!=13||len(hash)!=32{t.Fatalf("unexpected key dimensions: secret=%d prefix=%d hash=%d",len(secret),len(prefix),len(hash))}
	if secret[:len(prefix)]!=prefix{t.Fatalf("prefix %q does not match secret",prefix)}
	secret2,_,_,err:=generateAgentAPIKey()
	if err!=nil{t.Fatal(err)}
	if secret==secret2{t.Fatal("generated API keys must be unique")}
}

func TestAgentAPIKeyLifecyclePostgres(t *testing.T) {
	databaseURL:=os.Getenv("TEST_DATABASE_URL")
	if databaseURL==""{t.Skip("TEST_DATABASE_URL is not configured")}
	ctx,cancel:=context.WithTimeout(context.Background(),30*time.Second)
	defer cancel()
	db,err:=database.Open(ctx,databaseURL)
	if err!=nil{t.Fatalf("open test database: %v",err)}
	defer db.Close()
	if err:=db.Migrate(ctx);err!=nil{t.Fatalf("apply migrations: %v",err)}
	service:=NewService(db.Pool)
	email:=fmt.Sprintf("agent-key-%d@example.test",time.Now().UnixNano())
	user,err:=service.Register(ctx,email,"correct-horse-battery","Agent Key Test","","")
	if err!=nil{t.Fatalf("register agent: %v",err)}
	if _,err:=db.Pool.Exec(ctx,"INSERT INTO agent_profiles(user_id,level_id) SELECT $1,id FROM agent_levels WHERE code='base'",user.User.ID);err!=nil{t.Fatalf("create agent profile: %v",err)}
	created,err:=service.CreateAgentAPIKey(ctx,user.User.ID,user.User.TenantID,"integration key",[]string{"profile:read","team:read"})
	if err!=nil{t.Fatalf("create API key: %v",err)}
	if created.Secret==""||created.Prefix==""||created.ID==""{t.Fatalf("incomplete create response: %+v",created)}
	principal,err:=service.AuthenticateAgentAPIKey(ctx,created.Secret,"profile:read","GET","/api/external/v1/agent/profile")
	if err!=nil||principal.UserID!=user.User.ID||principal.KeyID!=created.ID{t.Fatalf("authenticate API key principal = %+v, err=%v",principal,err)}
	if _,err:=service.AuthenticateAgentAPIKey(ctx,created.Secret,"licenses:read","GET","/api/external/v1/agent/licenses");!errors.Is(err,ErrAgentAPIKeyScopeDenied){t.Fatalf("unauthorized scope error = %v",err)}
	usage,total,err:=service.ListAgentAPIKeyUsage(ctx,user.User.ID,created.ID,20,0)
	if err!=nil||total!=1||len(usage)!=1||usage[0].Path!="/api/external/v1/agent/profile"{t.Fatalf("API key usage = %+v total=%d err=%v",usage,total,err)}
	for i:=0;i<59;i++{if _,err:=service.AuthenticateAgentAPIKey(ctx,created.Secret,"profile:read","GET","/api/external/v1/agent/profile");err!=nil{t.Fatalf("authenticate request %d within rate limit: %v",i+2,err)}}
	if _,err:=service.AuthenticateAgentAPIKey(ctx,created.Secret,"profile:read","GET","/api/external/v1/agent/profile");!errors.Is(err,ErrAgentAPIKeyRateLimited){t.Fatalf("request beyond rate limit error = %v",err)}
	items,err:=service.ListAgentAPIKeys(ctx,user.User.ID)
	if err!=nil||len(items)!=1||items[0].ID!=created.ID{t.Fatalf("list keys = %+v, err=%v",items,err)}
	rotated,err:=service.RotateAgentAPIKey(ctx,user.User.ID,user.User.TenantID,created.ID)
	if err!=nil{t.Fatalf("rotate API key: %v",err)}
	if rotated.Secret==created.Secret||rotated.ID==created.ID{t.Fatal("rotation must create a new secret and key ID")}
	if _,err:=service.AuthenticateAgentAPIKey(ctx,created.Secret,"profile:read","GET","/api/external/v1/agent/profile");!errors.Is(err,ErrAgentAPIKeyUnauthorized){t.Fatalf("old key after rotation error = %v",err)}
	if _,err:=service.AuthenticateAgentAPIKey(ctx,rotated.Secret,"team:read","GET","/api/external/v1/agent/team");err!=nil{t.Fatalf("authenticate rotated API key: %v",err)}
	items,err=service.ListAgentAPIKeys(ctx,user.User.ID)
	if err!=nil{t.Fatalf("list rotated keys: %v",err)}
	statuses:=map[string]string{}
	for _,item:=range items{statuses[item.ID]=item.Status}
	if statuses[created.ID]!="revoked"||statuses[rotated.ID]!="active"{t.Fatalf("unexpected rotation statuses: %+v",statuses)}
	if err:=service.RevokeAgentAPIKey(ctx,user.User.ID,user.User.TenantID,rotated.ID);err!=nil{t.Fatalf("revoke rotated key: %v",err)}
	if _,err:=service.AuthenticateAgentAPIKey(ctx,rotated.Secret,"team:read","GET","/api/external/v1/agent/team");!errors.Is(err,ErrAgentAPIKeyUnauthorized){t.Fatalf("revoked key authentication error = %v",err)}
	if err:=service.RevokeAgentAPIKey(ctx,user.User.ID,user.User.TenantID,rotated.ID);!errors.Is(err,ErrAgentAPIKeyNotFound){t.Fatalf("revoke already revoked key error = %v",err)}
	otherEmail:=fmt.Sprintf("agent-key-other-%d@example.test",time.Now().UnixNano())
	other,err:=service.Register(ctx,otherEmail,"correct-horse-battery","Other User","","")
	if err!=nil{t.Fatalf("register other user: %v",err)}
	if err:=service.RevokeAgentAPIKey(ctx,other.User.ID,other.User.TenantID,created.ID);!errors.Is(err,ErrAgentAPIKeyNotFound){t.Fatalf("cross-user revoke error = %v",err)}
}
