package bots

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

var ErrInvalidBotTask=errors.New("invalid Bot scheduled task")

type BotTask struct {
	ID string `json:"id"`
	BotID string `json:"bot_id"`
	GroupID *string `json:"group_id"`
	Name string `json:"name"`
	TaskType string `json:"task_type"`
	MessageText string `json:"message_text"`
	IntervalMinutes int `json:"interval_minutes"`
	Enabled bool `json:"enabled"`
	NextRunAt *time.Time `json:"next_run_at"`
	LastRunAt *time.Time `json:"last_run_at"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type BotTaskInput struct {
	GroupID string `json:"group_id"`
	Name string `json:"name"`
	TaskType string `json:"task_type"`
	MessageText string `json:"message_text"`
	IntervalMinutes int `json:"interval_minutes"`
	Enabled bool `json:"enabled"`
}

func normalizeBotTask(input BotTaskInput)(BotTaskInput,error){
	input.Name=strings.TrimSpace(input.Name);input.MessageText=strings.TrimSpace(input.MessageText)
	if input.TaskType==""{input.TaskType="scheduled_message"}
	if input.IntervalMinutes==0{input.IntervalMinutes=1440}
	if input.TaskType!="scheduled_message"||input.Name==""||len([]rune(input.Name))>120||input.MessageText==""||len([]rune(input.MessageText))>4000||input.IntervalMinutes<5||input.IntervalMinutes>43200{return BotTaskInput{},ErrInvalidBotTask}
	return input,nil
}

func scanBotTask(row pgx.Row)(BotTask,error){
	var item BotTask;var groupID string
	err:=row.Scan(&item.ID,&item.BotID,&groupID,&item.Name,&item.TaskType,&item.MessageText,&item.IntervalMinutes,&item.Enabled,&item.NextRunAt,&item.LastRunAt,&item.CreatedAt,&item.UpdatedAt)
	if groupID!=""{item.GroupID=&groupID};return item,err
}

const botTaskColumns=`id::text,bot_id::text,COALESCE(group_id::text,''),name,task_type,message_text,interval_minutes,enabled,next_run_at,last_run_at,created_at,updated_at`

func (s *Service) ListBotTasks(ctx context.Context,tenantID,botID string)([]BotTask,error){
	if err:=s.verifyBotGroup(ctx,tenantID,botID,"");err!=nil{return nil,err}
	rows,err:=s.pool.Query(ctx,`SELECT `+botTaskColumns+` FROM telegram_bot_tasks WHERE tenant_id=$1 AND bot_id=$2 ORDER BY created_at DESC`,tenantID,botID)
	if err!=nil{return nil,fmt.Errorf("list Bot tasks: %w",err)};defer rows.Close()
	items:=make([]BotTask,0);for rows.Next(){item,err:=scanBotTask(rows);if err!=nil{return nil,fmt.Errorf("scan Bot task: %w",err)};items=append(items,item)}
	if err:=rows.Err();err!=nil{return nil,err};return items,nil
}

func (s *Service) CreateBotTask(ctx context.Context,tenantID,botID,actorID string,input BotTaskInput)(BotTask,error){
	input,err:=normalizeBotTask(input);if err!=nil{return BotTask{},err}
	if err:=s.verifyBotGroup(ctx,tenantID,botID,input.GroupID);err!=nil{return BotTask{},err}
	tx,err:=s.pool.Begin(ctx);if err!=nil{return BotTask{},err};defer tx.Rollback(ctx)
	item,err:=scanBotTask(tx.QueryRow(ctx,`INSERT INTO telegram_bot_tasks(tenant_id,bot_id,group_id,name,task_type,message_text,interval_minutes,enabled,next_run_at)
		VALUES($1,$2,NULLIF($3,'')::uuid,$4,$5,$6,$7,$8,CASE WHEN $8 THEN now()+($7 * interval '1 minute') ELSE NULL END)
		RETURNING `+botTaskColumns,tenantID,botID,input.GroupID,input.Name,input.TaskType,input.MessageText,input.IntervalMinutes,input.Enabled))
	if err!=nil{return BotTask{},fmt.Errorf("create Bot task: %w",err)}
	if _,err:=tx.Exec(ctx,`INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata)
		VALUES($1,$2,'bot.task.create','telegram_bot_task',$3,jsonb_build_object('bot_id',$4::text,'name',$5::text))`,tenantID,actorID,item.ID,botID,item.Name);err!=nil{return BotTask{},fmt.Errorf("audit Bot task create: %w",err)}
	if err:=tx.Commit(ctx);err!=nil{return BotTask{},err};return item,nil
}

func (s *Service) UpdateBotTask(ctx context.Context,tenantID,botID,taskID,actorID string,input BotTaskInput)(BotTask,error){
	input,err:=normalizeBotTask(input);if err!=nil{return BotTask{},err}
	if err:=s.verifyBotGroup(ctx,tenantID,botID,input.GroupID);err!=nil{return BotTask{},err}
	tx,err:=s.pool.Begin(ctx);if err!=nil{return BotTask{},err};defer tx.Rollback(ctx)
	item,err:=scanBotTask(tx.QueryRow(ctx,`UPDATE telegram_bot_tasks SET group_id=NULLIF($4,'')::uuid,name=$5,task_type=$6,message_text=$7,interval_minutes=$8,enabled=$9,
		next_run_at=CASE WHEN $9 THEN now()+($8 * interval '1 minute') ELSE NULL END,updated_at=now()
		WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 RETURNING `+botTaskColumns,tenantID,botID,taskID,input.GroupID,input.Name,input.TaskType,input.MessageText,input.IntervalMinutes,input.Enabled))
	if errors.Is(err,pgx.ErrNoRows){return BotTask{},ErrNotFound};if err!=nil{return BotTask{},fmt.Errorf("update Bot task: %w",err)}
	if _,err:=tx.Exec(ctx,`INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata)
		VALUES($1,$2,'bot.task.update','telegram_bot_task',$3,jsonb_build_object('bot_id',$4::text,'name',$5::text))`,tenantID,actorID,item.ID,botID,item.Name);err!=nil{return BotTask{},fmt.Errorf("audit Bot task update: %w",err)}
	if err:=tx.Commit(ctx);err!=nil{return BotTask{},err};return item,nil
}

func (s *Service) DeleteBotTask(ctx context.Context,tenantID,botID,taskID,actorID string)error{
	tx,err:=s.pool.Begin(ctx);if err!=nil{return err};defer tx.Rollback(ctx)
	var name string
	err=tx.QueryRow(ctx,`DELETE FROM telegram_bot_tasks WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 RETURNING name`,tenantID,botID,taskID).Scan(&name)
	if errors.Is(err,pgx.ErrNoRows){return ErrNotFound};if err!=nil{return fmt.Errorf("delete Bot task: %w",err)}
	if _,err:=tx.Exec(ctx,`INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata)
		VALUES($1,$2,'bot.task.delete','telegram_bot_task',$3,jsonb_build_object('bot_id',$4::text,'name',$5::text))`,tenantID,actorID,taskID,botID,name);err!=nil{return fmt.Errorf("audit Bot task delete: %w",err)}
	return tx.Commit(ctx)
}
