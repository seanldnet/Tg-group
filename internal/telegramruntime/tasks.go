package telegramruntime

import (
	"context"

	"github.com/jackc/pgx/v5"
)

type dueBotTask struct {
	ID string
	GroupID string
	Message string
	NextRunAt time.Time
	IntervalMinutes int
}

func (p *Poller) runDueBotTasks(ctx context.Context,bot managedBot,token string){
	rows,err:=p.pool.Query(ctx,`SELECT id::text,COALESCE(group_id::text,''),message_text,next_run_at,interval_minutes
		FROM telegram_bot_tasks WHERE tenant_id=$1 AND bot_id=$2 AND enabled=true AND next_run_at IS NOT NULL AND next_run_at<=now()
		ORDER BY next_run_at LIMIT 20`,bot.tenantID,bot.id)
	if err!=nil{p.logger.Error("load due Bot tasks","bot_id",bot.id,"error",err);return}
	items:=make([]dueBotTask,0)
	for rows.Next(){var item dueBotTask;if err:=rows.Scan(&item.ID,&item.GroupID,&item.Message,&item.NextRunAt,&item.IntervalMinutes);err!=nil{p.logger.Error("scan due Bot task","error",err);rows.Close();return};items=append(items,item)}
	if err:=rows.Err();err!=nil{p.logger.Error("iterate due Bot tasks","error",err);rows.Close();return};rows.Close()
	for _,item:=range items{
		groupIDs:=make([]string,0)
		if item.GroupID!=""{groupIDs=append(groupIDs,item.GroupID)}else{
			groupRows,err:=p.pool.Query(ctx,`SELECT id::text FROM telegram_groups WHERE tenant_id=$1 AND bot_id=$2 AND status='active' ORDER BY id`,bot.tenantID,bot.id)
			if err!=nil{p.logger.Error("load Bot task target groups","task_id",item.ID,"error",err);continue}
			for groupRows.Next(){var groupID string;if err:=groupRows.Scan(&groupID);err!=nil{p.logger.Error("scan Bot task target group","error",err);break};groupIDs=append(groupIDs,groupID)}
			groupRows.Close()
		}
		for _,groupID:=range groupIDs{p.deliverBotTask(ctx,bot,item,groupID,token)}
		_,err:=p.pool.Exec(ctx,`UPDATE telegram_bot_tasks SET last_run_at=now(),next_run_at=now()+($3 * interval '1 minute'),updated_at=now()
			WHERE tenant_id=$1 AND bot_id=$2 AND id=$4 AND next_run_at=$5`,bot.tenantID,bot.id,item.IntervalMinutes,item.ID,item.NextRunAt)
		if err!=nil{p.logger.Error("advance Bot task schedule","task_id",item.ID,"error",err)}
	}
}

func (p *Poller) deliverBotTask(ctx context.Context,bot managedBot,item dueBotTask,groupID,token string){
	var runID string
	err:=p.pool.QueryRow(ctx,`INSERT INTO telegram_bot_task_runs(tenant_id,bot_id,task_id,group_id,scheduled_for,status)
		VALUES($1,$2,$3,$4,$5,'pending') ON CONFLICT(task_id,group_id,scheduled_for) DO NOTHING RETURNING id::text`,
		bot.tenantID,bot.id,item.ID,groupID,item.NextRunAt).Scan(&runID)
	if err==pgx.ErrNoRows{return};if err!=nil{p.logger.Error("record Bot task run","task_id",item.ID,"error",err);return}
	var chatID int64
	if err:=p.pool.QueryRow(ctx,`SELECT telegram_chat_id FROM telegram_groups WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 AND status='active'`,bot.tenantID,bot.id,groupID).Scan(&chatID);err!=nil{
		p.finishBotTaskRun(ctx,runID,0,err);return
	}
	var sent struct{MessageID int64 `json:"message_id"`}
	if err:=p.callTelegram(ctx,token,"sendMessage",map[string]any{"chat_id":chatID,"text":item.Message},&sent);err!=nil{p.finishBotTaskRun(ctx,runID,0,err);return}
	p.finishBotTaskRun(ctx,runID,sent.MessageID,nil)
}

func (p *Poller) finishBotTaskRun(ctx context.Context,runID string,messageID int64,runErr error){
	status:="succeeded";detail:=""
	if runErr!=nil{status="failed";detail=runErr.Error();if len(detail)>500{detail=detail[:500]}}
	_,err:=p.pool.Exec(ctx,`UPDATE telegram_bot_task_runs SET status=$2,telegram_message_id=NULLIF($3,0),error_message=$4,completed_at=now() WHERE id=$1`,runID,status,messageID,detail)
	if err!=nil{p.logger.Error("finish Bot task run","run_id",runID,"error",err)}
	if runErr!=nil{p.logger.Warn("Bot scheduled task delivery failed","run_id",runID,"error",runErr)}
}

