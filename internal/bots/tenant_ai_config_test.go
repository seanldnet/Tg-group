package bots

import (
	"context"
	"errors"
	"fmt"
	"os"
	"testing"
	"time"

	"github.com/seanldnet/tg-group/internal/auth"
	"github.com/seanldnet/tg-group/internal/database"
)

func TestTenantAIConfigEncryptedAndTenantScoped(t *testing.T){
	databaseURL:=os.Getenv("TEST_DATABASE_URL")
	if databaseURL==""{t.Skip("TEST_DATABASE_URL is not configured")}
	ctx,cancel:=context.WithTimeout(context.Background(),30*time.Second);defer cancel()
	db,err:=database.Open(ctx,databaseURL);if err!=nil{t.Fatalf("open database: %v",err)};defer db.Close()
	if err:=db.Migrate(ctx);err!=nil{t.Fatalf("apply migrations: %v",err)}
	authService:=auth.NewService(db.Pool);suffix:=time.Now().UnixNano()
	owner,err:=authService.Register(ctx,fmt.Sprintf("tenant-ai-owner-%d@example.test",suffix),"correct-horse-battery","Tenant AI Owner","","")
	if err!=nil{t.Fatalf("register owner: %v",err)}
	other,err:=authService.Register(ctx,fmt.Sprintf("tenant-ai-other-%d@example.test",suffix),"correct-horse-battery","Other Tenant","","")
	if err!=nil{t.Fatalf("register other tenant: %v",err)}
	key:=make([]byte,32);for i:=range key{key[i]=byte(i+1)}
	service,err:=NewService(db.Pool,encodeKey(key));if err!=nil{t.Fatalf("create Bot service: %v",err)}
	input:=TenantAIConfigInput{Provider:"openai",Model:"gpt-4o",APIKey:"sk-tenant-ai-test-secret",Enabled:true}
	saved,err:=service.SaveTenantAIConfig(ctx,owner.User.TenantID,owner.User.ID,input)
	if err!=nil{t.Fatalf("save tenant AI config: %v",err)}
	if !saved.KeyConfigured||!saved.Enabled||saved.Provider!="openai"||saved.Model!="gpt-4o"{t.Fatalf("unexpected saved config: %+v",saved)}
	var ciphertext,nonce []byte
	if err:=db.Pool.QueryRow(ctx,"SELECT api_key_ciphertext,api_key_nonce FROM tenant_ai_configs WHERE tenant_id=$1",owner.User.TenantID).Scan(&ciphertext,&nonce);err!=nil{t.Fatalf("read encrypted key: %v",err)}
	if len(ciphertext)==0||len(nonce)==0||string(ciphertext)=="sk-tenant-ai-test-secret"{t.Fatal("API key was not stored as ciphertext")}
	preserved,err:=service.SaveTenantAIConfig(ctx,owner.User.TenantID,owner.User.ID,TenantAIConfigInput{Provider:"openai",Model:"gpt-4o-mini",Enabled:false})
	if err!=nil||!preserved.KeyConfigured||preserved.Model!="gpt-4o-mini"{t.Fatalf("preserve existing key config = %+v err=%v",preserved,err)}
	if _,err:=service.SaveTenantAIConfig(ctx,owner.User.TenantID,owner.User.ID,TenantAIConfigInput{Provider:"deepseek",Model:"deepseek-chat",Enabled:false});!errors.Is(err,ErrAIKeyRequired){t.Fatalf("provider switch without new key error = %v",err)}
	isolated,err:=service.GetTenantAIConfig(ctx,other.User.TenantID)
	if err!=nil||isolated.KeyConfigured||isolated.Provider!=""{t.Fatalf("other tenant AI config = %+v err=%v",isolated,err)}
}
