package bots

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"github.com/seanldnet/tg-group/internal/auth"
	"github.com/seanldnet/tg-group/internal/database"
)

func TestScheduledTaskCRUDPostgres(t *testing.T) {
	databaseURL:=os.Getenv("TEST_DATABASE_URL")
	if databaseURL==""{t.Skip("TEST_DATABASE_URL is not configured")}
	ctx,cancel:=context.WithTimeout(context.Background(),30*time.Second)
	defer cancel()
	db,err:=database.Open(ctx,databaseURL)
	if err!=nil{t.Fatalf("open database: %v",err)}
	defer db.Close()
	if err:=db.Migrate(ctx);err!=nil{t.Fatalf("apply migrations: %v",err)}
	authService:=auth.NewService(db.Pool)
	suffix:=time.Now().UnixNano()
	owner,err:=authService.Register(ctx,fmt.Sprintf("scheduled-owner-%d@example.test",suffix),"correct-horse-battery","Scheduled Task Owner","","")
	if err!=nil{t.Fatalf("register owner: %v",err)}
	other,err:=authService.Register(ctx,fmt.Sprintf("scheduled-other-%d@example.test",suffix),"correct-horse-battery","Other Owner","","")
	if err!=nil{t.Fatalf("register other tenant: %v",err)}
	telegramID:=suffix
	server:=httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter,r *http.Request){
		if r.URL.Path!="/bot111:scheduled-test-token-abcdefghijklmnop/getMe"{http.NotFound(w,r);return}
		_ = json.NewEncoder(w).Encode(map[string]any{"ok":true,"result":map[string]any{"id":telegramID,"is_bot":true,"first_name":"Scheduled Test Bot","username":"scheduled_test_bot"}})
	}))
	defer server.Close()
	key:=make([]byte,32);for i:=range key{key[i]=byte(i+1)}
	service,err:=NewService(db.Pool,encodeKey(key));if err!=nil{t.Fatalf("create Bot service: %v",err)}
	service.apiBaseURL=server.URL
	bot,err:=service.Add(ctx,owner.User.TenantID,owner.User.ID,"111:scheduled-test-token-abcdefghijklmnop")
	if err!=nil{t.Fatalf("add Bot: %v",err)}
	var groupID string
	if err:=db.Pool.QueryRow(ctx,"INSERT INTO telegram_groups(tenant_id,bot_id,telegram_chat_id,title,chat_type) VALUES($1,$2,$3,'Scheduled Test Group','supergroup') RETURNING id::text",owner.User.TenantID,bot.ID,-telegramID).Scan(&groupID);err!=nil{t.Fatalf("create group: %v",err)}
	runAt:=time.Now().Add(10*time.Minute).UTC().Format(time.RFC3339)
	once,err:=service.CreateScheduledTask(ctx,owner.User.TenantID,bot.ID,owner.User.ID,ScheduledTaskInput{GroupID:groupID,TaskType:"announcement",Title:"One-time announcement",Message:"Scheduled message",ScheduleType:"once",RunAt:runAt,Timezone:"Asia/Tokyo"})
	if err!=nil{t.Fatalf("create one-time task: %v",err)}
	if once.Status!="active"||once.NextRunAt==nil||once.ScheduleType!="once"{t.Fatalf("unexpected one-time task: %+v",once)}
	weekly,err:=service.CreateScheduledTask(ctx,owner.User.TenantID,bot.ID,owner.User.ID,ScheduledTaskInput{GroupID:groupID,TaskType:"reminder",Title:"Weekly reminder",Message:"Remember this",ScheduleType:"weekly",LocalTime:"09:15",Timezone:"Asia/Tokyo",Weekdays:[]int{1,3,5}})
	if err!=nil{t.Fatalf("create weekly task: %v",err)}
	if weekly.NextRunAt==nil||len(weekly.Weekdays)!=3{t.Fatalf("unexpected weekly task: %+v",weekly)}
	items,err:=service.ListScheduledTasks(ctx,owner.User.TenantID,bot.ID,"")
	if err!=nil||len(items)!=2{t.Fatalf("owner task list = %d items, err=%v",len(items),err)}
	otherItems,err:=service.ListScheduledTasks(ctx,other.User.TenantID,bot.ID,"")
	if len(otherItems)!=0||!errors.Is(err,ErrNotFound){t.Fatalf("cross-tenant task list = %d items, err=%v",len(otherItems),err)}
	if err:=service.SetScheduledTaskStatus(ctx,owner.User.TenantID,bot.ID,weekly.ID,owner.User.ID,"paused");err!=nil{t.Fatalf("pause task: %v",err)}
	if err:=service.SetScheduledTaskStatus(ctx,owner.User.TenantID,bot.ID,weekly.ID,owner.User.ID,"active");err!=nil{t.Fatalf("resume task: %v",err)}
	if err:=service.DeleteScheduledTask(ctx,owner.User.TenantID,bot.ID,once.ID,owner.User.ID);err!=nil{t.Fatalf("delete task: %v",err)}
	if err:=service.DeleteScheduledTask(ctx,other.User.TenantID,bot.ID,weekly.ID,other.User.ID);err!=ErrScheduledTaskNotFound{t.Fatalf("cross-tenant delete error = %v",err)}
	if err:=service.DeleteScheduledTask(ctx,owner.User.TenantID,bot.ID,weekly.ID,owner.User.ID);err!=nil{t.Fatalf("delete weekly task: %v",err)}
}
