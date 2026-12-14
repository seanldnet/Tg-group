package telegramruntime

import (
	"context"
	"errors"
	"fmt"
	"net/url"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/seanldnet/tg-group/internal/bots"
)

type dueScheduledTask struct {
	id string
	groupID string
	taskType string
	title string
	message string
	scheduleType string
	timezone string
	localTime string
	weekdays []int16
	nextRunAt time.Time
	retryCount int
	retryScheduledFor *time.Time
}

func (p *Poller) runDueScheduledTasks(ctx context.Context, bot managedBot, token string) {
	tx,err:=p.pool.Begin(ctx)
	if err!=nil{p.logger.Error("begin scheduled task claim","bot_id",bot.id,"error",err);return}
	defer tx.Rollback(ctx)
	rows,err:=tx.Query(ctx,`SELECT id::text,group_id::text,task_type,title,message,schedule_type,timezone,COALESCE(to_char(local_time,'HH24:MI'),''),weekdays,next_run_at,retry_count,retry_scheduled_for
		FROM telegram_bot_scheduled_tasks
		WHERE tenant_id=$1 AND bot_id=$2 AND status='active' AND next_run_at<=now()
		AND (lease_until IS NULL OR lease_until<now())
		ORDER BY next_run_at,id LIMIT 10 FOR UPDATE SKIP LOCKED`,bot.tenantID,bot.id)
	if err!=nil{p.logger.Error("load due Bot scheduled tasks","bot_id",bot.id,"error",err);return}
	items:=make([]dueScheduledTask,0)
	for rows.Next(){var item dueScheduledTask;if err:=rows.Scan(&item.id,&item.groupID,&item.taskType,&item.title,&item.message,&item.scheduleType,&item.timezone,&item.localTime,&item.weekdays,&item.nextRunAt,&item.retryCount,&item.retryScheduledFor);err!=nil{p.logger.Error("scan due Bot scheduled task","error",err);rows.Close();return};items=append(items,item)}
	if err:=rows.Err();err!=nil{p.logger.Error("iterate due Bot scheduled tasks","error",err);rows.Close();return}
	rows.Close()
	for _,item:=range items{if _,err:=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_tasks SET lease_until=now()+interval '5 minutes' WHERE id=$1",item.id);err!=nil{p.logger.Error("lease Bot scheduled task","task_id",item.id,"error",err);return}}
	if err:=tx.Commit(ctx);err!=nil{p.logger.Error("commit scheduled task claims","bot_id",bot.id,"error",err);return}
	for _,item:=range items{p.executeScheduledTask(ctx,bot,token,item)}
}

func (p *Poller) executeScheduledTask(ctx context.Context,bot managedBot,token string,item dueScheduledTask){
	scheduledFor:=item.nextRunAt
	if item.retryScheduledFor!=nil{scheduledFor=*item.retryScheduledFor}
	attempt:=item.retryCount+1
	var runID int64
	err:=p.pool.QueryRow(ctx,`INSERT INTO telegram_bot_scheduled_task_runs(tenant_id,bot_id,task_id,scheduled_for,attempt,status)
		VALUES($1,$2,$3,$4,$5,'sending') ON CONFLICT(task_id,scheduled_for,attempt) DO NOTHING RETURNING id`,
		bot.tenantID,bot.id,item.id,scheduledFor,attempt).Scan(&runID)
	if errors.Is(err,pgx.ErrNoRows){
		p.markScheduledTaskUnknown(ctx,item,scheduledFor,attempt)
		return
	}
	if err!=nil{p.logger.Error("create scheduled task run","task_id",item.id,"error",err);return}
	var chatID int64
	if err:=p.pool.QueryRow(ctx,"SELECT telegram_chat_id FROM telegram_groups WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 AND status='active'",bot.tenantID,bot.id,item.groupID).Scan(&chatID);err!=nil{
		p.finishScheduledTaskFailure(ctx,item,scheduledFor,attempt,runID,err)
		return
	}
	var sent struct{MessageID int64 `json:"message_id"`}
	err=p.callTelegram(ctx,token,"sendMessage",map[string]any{"chat_id":chatID,"text":item.message},&sent)
	if err!=nil{p.finishScheduledTaskFailure(ctx,item,scheduledFor,attempt,runID,sanitizeScheduledTaskError(err,token));return}
	p.finishScheduledTaskSuccess(ctx,item,scheduledFor,runID,sent.MessageID)
}

func (p *Poller) finishScheduledTaskSuccess(ctx context.Context,item dueScheduledTask,scheduledFor time.Time,runID,messageID int64){
	tx,err:=p.pool.Begin(ctx);if err!=nil{p.logger.Error("begin scheduled task success commit","task_id",item.id,"error",err);return}
	defer tx.Rollback(ctx)
	if _,err:=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_task_runs SET status='succeeded',telegram_message_id=$2,error_message='',completed_at=now() WHERE id=$1 AND status='sending'",runID,messageID);err!=nil{p.logger.Error("record scheduled task success","task_id",item.id,"error",err);return}
	if item.scheduleType=="once"{
		_,err=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_tasks SET status='completed',next_run_at=NULL,last_run_at=now(),retry_count=0,retry_scheduled_for=NULL,lease_until=NULL,updated_at=now() WHERE id=$1",item.id)
	}else{
		next,nextErr:=bots.NextScheduledTaskOccurrence(scheduledFor,item.timezone,item.localTime,int16sToInts(item.weekdays))
		if nextErr!=nil{p.logger.Error("calculate next recurring scheduled task","task_id",item.id,"error",nextErr);return}
		_,err=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_tasks SET next_run_at=$2,last_run_at=now(),retry_count=0,retry_scheduled_for=NULL,lease_until=NULL,updated_at=now() WHERE id=$1",item.id,next)
	}
	if err!=nil{p.logger.Error("advance scheduled task after success","task_id",item.id,"error",err);return}
	if err:=tx.Commit(ctx);err!=nil{p.logger.Error("commit scheduled task success","task_id",item.id,"error",err)}
}

func (p *Poller) finishScheduledTaskFailure(ctx context.Context,item dueScheduledTask,scheduledFor time.Time,attempt int,runID int64,taskErr error){
	message:=taskErr.Error();if runes:=[]rune(message);len(runes)>500{message=string(runes[:500])}
	tx,err:=p.pool.Begin(ctx);if err!=nil{p.logger.Error("begin scheduled task failure commit","task_id",item.id,"error",err);return}
	defer tx.Rollback(ctx)
	if _,err:=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_task_runs SET status='failed',error_message=$2,completed_at=now() WHERE id=$1 AND status='sending'",runID,message);err!=nil{p.logger.Error("record scheduled task failure","task_id",item.id,"error",err);return}
	if attempt<3{
		delay:=time.Minute
		if attempt==2{delay=5*time.Minute}
		_,err=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_tasks SET retry_count=$2,retry_scheduled_for=$3,next_run_at=now()+$4::interval,lease_until=NULL,updated_at=now() WHERE id=$1",item.id,attempt,scheduledFor,delay.String())
	}else if item.scheduleType=="once"{
		_,err=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_tasks SET status='failed',next_run_at=NULL,last_run_at=now(),retry_count=0,retry_scheduled_for=NULL,lease_until=NULL,updated_at=now() WHERE id=$1",item.id)
	}else{
		next,nextErr:=bots.NextScheduledTaskOccurrence(scheduledFor,item.timezone,item.localTime,int16sToInts(item.weekdays))
		if nextErr!=nil{p.logger.Error("calculate next recurring scheduled task after failure","task_id",item.id,"error",nextErr);return}
		_,err=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_tasks SET next_run_at=$2,last_run_at=now(),retry_count=0,retry_scheduled_for=NULL,lease_until=NULL,updated_at=now() WHERE id=$1",item.id,next)
	}
	if err!=nil{p.logger.Error("schedule retry after task failure","task_id",item.id,"error",err);return}
	if err:=tx.Commit(ctx);err!=nil{p.logger.Error("commit scheduled task failure","task_id",item.id,"error",err)}
	p.logger.Warn("Bot scheduled task delivery failed","task_id",item.id,"attempt",attempt,"error",taskErr)
}

func (p *Poller) markScheduledTaskUnknown(ctx context.Context,item dueScheduledTask,scheduledFor time.Time,attempt int){
	tx,err:=p.pool.Begin(ctx);if err!=nil{p.logger.Error("begin stale scheduled task recovery","task_id",item.id,"error",err);return}
	defer tx.Rollback(ctx)
	_,err=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_task_runs SET status='unknown',error_message='worker lease expired while sending; Telegram delivery outcome is unknown and was not resent to avoid duplicate messages',completed_at=now() WHERE task_id=$1 AND scheduled_for=$2 AND attempt=$3 AND status='sending'",item.id,scheduledFor,attempt)
	if err!=nil{p.logger.Error("mark stale scheduled task run unknown","task_id",item.id,"error",err);return}
	if item.scheduleType=="once"{
		_,err=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_tasks SET status='failed',next_run_at=NULL,last_run_at=now(),retry_count=0,retry_scheduled_for=NULL,lease_until=NULL,updated_at=now() WHERE id=$1",item.id)
	}else{
		next,nextErr:=bots.NextScheduledTaskOccurrence(scheduledFor,item.timezone,item.localTime,int16sToInts(item.weekdays))
		if nextErr!=nil{p.logger.Error("calculate next scheduled task after unknown outcome","task_id",item.id,"error",nextErr);return}
		_,err=tx.Exec(ctx,"UPDATE telegram_bot_scheduled_tasks SET next_run_at=$2,last_run_at=now(),retry_count=0,retry_scheduled_for=NULL,lease_until=NULL,updated_at=now() WHERE id=$1",item.id,next)
	}
	if err!=nil{p.logger.Error("recover stale scheduled task","task_id",item.id,"error",err);return}
	if err:=tx.Commit(ctx);err!=nil{p.logger.Error("commit stale scheduled task recovery","task_id",item.id,"error",err)}
	p.logger.Warn("Bot scheduled task delivery outcome unknown; not automatically resent","task_id",item.id,"scheduled_for",scheduledFor)
}

func int16sToInts(values []int16)[]int{result:=make([]int,len(values));for i,value:=range values{result[i]=int(value)};return result}

func sanitizeScheduledTaskError(err error,token string)error{if err==nil{return nil};message:=strings.ReplaceAll(err.Error(),token,"[redacted]");message=strings.ReplaceAll(message,url.PathEscape(token),"[redacted]");return errors.New(message)}

var _ = fmt.Sprintf
var _ = strings.TrimSpace
