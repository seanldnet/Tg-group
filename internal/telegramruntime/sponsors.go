package telegramruntime

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
)

type dueSponsor struct {
	ID string
	GroupID string
	NextAt time.Time
	IntervalMinutes int
}

func (p *Poller) runDueBotSponsors(ctx context.Context,bot managedBot,token string){
	rows,err:=p.pool.Query(ctx,`SELECT id::text,COALESCE(group_id::text,''),next_scheduled_at,interval_minutes
		FROM telegram_bot_sponsors
		WHERE tenant_id=$1 AND bot_id=$2 AND enabled=true AND trigger_schedule=true
		AND next_scheduled_at IS NOT NULL AND next_scheduled_at<=now()
		ORDER BY next_scheduled_at LIMIT 20`,bot.tenantID,bot.id)
	if err!=nil{p.logger.Error("load due Bot sponsor schedules","bot_id",bot.id,"error",err);return}
	items:=make([]dueSponsor,0)
	for rows.Next(){var item dueSponsor;if err:=rows.Scan(&item.ID,&item.GroupID,&item.NextAt,&item.IntervalMinutes);err!=nil{p.logger.Error("scan due sponsor schedule","error",err);rows.Close();return};items=append(items,item)}
	if err:=rows.Err();err!=nil{p.logger.Error("iterate due sponsor schedules","error",err);rows.Close();return};rows.Close()
	for _,item:=range items{
		groupIDs:=make([]string,0)
		if item.GroupID!=""{groupIDs=append(groupIDs,item.GroupID)}else{
			groupRows,err:=p.pool.Query(ctx,`SELECT id::text FROM telegram_groups WHERE tenant_id=$1 AND bot_id=$2 AND status='active' ORDER BY id`,bot.tenantID,bot.id)
			if err!=nil{p.logger.Error("load Bot sponsor target groups","sponsor_id",item.ID,"error",err);continue}
			for groupRows.Next(){var groupID string;if err:=groupRows.Scan(&groupID);err!=nil{p.logger.Error("scan Bot sponsor target group","error",err);break};groupIDs=append(groupIDs,groupID)}
			groupRows.Close()
		}
		key:="schedule:"+item.NextAt.UTC().Format(time.RFC3339Nano)
		for _,groupID:=range groupIDs{p.deliverBotSponsors(ctx,bot,groupID,"schedule",key,item.ID,token)}
		_,err:=p.pool.Exec(ctx,`UPDATE telegram_bot_sponsors SET next_scheduled_at=now()+($3 * interval '1 minute'),updated_at=now()
			WHERE tenant_id=$1 AND bot_id=$2 AND id=$4 AND next_scheduled_at=$5`,bot.tenantID,bot.id,item.IntervalMinutes,item.ID,item.NextAt)
		if err!=nil{p.logger.Error("advance Bot sponsor schedule","sponsor_id",item.ID,"error",err)}
	}
}

func (p *Poller) processIdleBotSponsors(ctx context.Context,bot managedBot,groupID string,item update,message *telegramMessage,token string){
	if message==nil||message.From==nil||message.From.IsBot||message.MessageID<=0{return}
	var lastMessageAt *time.Time
	if err:=p.pool.QueryRow(ctx,`SELECT max(received_at) FROM telegram_message_events
		WHERE tenant_id=$1 AND bot_id=$2 AND group_id=$3 AND telegram_update_id<$4`,bot.tenantID,bot.id,groupID,item.UpdateID).Scan(&lastMessageAt);err!=nil{
		p.logger.Error("read previous group activity for sponsor trigger","group_id",groupID,"error",err);return
	}
	if lastMessageAt==nil{return}
	rows,err:=p.pool.Query(ctx,`SELECT id::text,idle_minutes FROM telegram_bot_sponsors
		WHERE tenant_id=$1 AND bot_id=$2 AND enabled=true AND trigger_on_idle=true
		AND (group_id IS NULL OR group_id=$3)`,bot.tenantID,bot.id,groupID)
	if err!=nil{p.logger.Error("load idle-trigger sponsors","group_id",groupID,"error",err);return}
	type target struct{id string;minutes int};targets:=make([]target,0)
	for rows.Next(){var item target;if err:=rows.Scan(&item.id,&item.minutes);err!=nil{p.logger.Error("scan idle-trigger sponsor","error",err);rows.Close();return};targets=append(targets,item)}
	if err:=rows.Err();err!=nil{p.logger.Error("iterate idle-trigger sponsors","error",err);rows.Close();return};rows.Close()
	now:=time.Now()
	if message.Date>0{now=time.Unix(message.Date,0)}
	for _,target:=range targets{if now.Sub(*lastMessageAt)>=time.Duration(target.minutes)*time.Minute{
		p.deliverBotSponsors(ctx,bot,groupID,"idle",fmt.Sprintf("idle:%d",item.UpdateID),target.id,token)
	}}
}

func (p *Poller) deliverBotSponsors(ctx context.Context,bot managedBot,groupID,triggerType,triggerKey,sponsorID,token string){
	if triggerType!="schedule"&&triggerType!="join"&&triggerType!="idle"{return}
	rows,err:=p.pool.Query(ctx,`SELECT id::text,name,content,media_url,button_text,button_url,cooldown_minutes
		FROM telegram_bot_sponsors
		WHERE tenant_id=$1 AND bot_id=$2 AND enabled=true AND (group_id IS NULL OR group_id=$3)
		AND ($4='' OR id=$4::uuid)
		AND (($5='schedule' AND trigger_schedule=true) OR ($5='join' AND trigger_on_join=true) OR ($5='idle' AND trigger_on_idle=true))
		ORDER BY priority,created_at DESC`,bot.tenantID,bot.id,groupID,sponsorID,triggerType)
	if err!=nil{p.logger.Error("load Bot sponsor delivery configs","group_id",groupID,"error",err);return}
	type config struct{id,name,content,mediaURL,buttonText,buttonURL string;cooldown int}
	configs:=make([]config,0)
	for rows.Next(){var item config;if err:=rows.Scan(&item.id,&item.name,&item.content,&item.mediaURL,&item.buttonText,&item.buttonURL,&item.cooldown);err!=nil{p.logger.Error("scan Bot sponsor delivery config","error",err);rows.Close();return};configs=append(configs,item)}
	if err:=rows.Err();err!=nil{p.logger.Error("iterate Bot sponsor delivery configs","error",err);rows.Close();return};rows.Close()
	for _,item:=range configs{
		var cooling bool
		err:=p.pool.QueryRow(ctx,`SELECT EXISTS(SELECT 1 FROM telegram_bot_sponsor_deliveries
			WHERE tenant_id=$1 AND sponsor_id=$2 AND group_id=$3 AND status='succeeded'
			AND created_at>now()-($4 * interval '1 minute'))`,bot.tenantID,item.id,groupID,item.cooldown).Scan(&cooling)
		if err!=nil{p.logger.Error("check Bot sponsor cooldown","sponsor_id",item.id,"error",err);continue}
		if cooling{continue}
		var deliveryID string
		err=p.pool.QueryRow(ctx,`INSERT INTO telegram_bot_sponsor_deliveries(tenant_id,bot_id,sponsor_id,group_id,trigger_type,trigger_key,status)
			VALUES($1,$2,$3,$4,$5,$6,'pending') ON CONFLICT(sponsor_id,group_id,trigger_type,trigger_key) DO NOTHING RETURNING id::text`,
			bot.tenantID,bot.id,item.id,groupID,triggerType,triggerKey).Scan(&deliveryID)
		if errors.Is(err,pgx.ErrNoRows){continue}
		if err!=nil{p.logger.Error("record Bot sponsor delivery attempt","sponsor_id",item.id,"error",err);continue}
		var chatID int64
		if err:=p.pool.QueryRow(ctx,`SELECT telegram_chat_id FROM telegram_groups WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 AND status='active'`,bot.tenantID,bot.id,groupID).Scan(&chatID);err!=nil{
			p.finishSponsorDelivery(ctx,deliveryID,0,err);continue
		}
		method,payload:=buildSponsorTelegramPayload(chatID,item.content,item.mediaURL,item.buttonText,item.buttonURL)
		var sent struct{MessageID int64 `json:"message_id"`}
		if err:=p.callTelegram(ctx,token,method,payload,&sent);err!=nil{p.finishSponsorDelivery(ctx,deliveryID,0,err);continue}
		p.finishSponsorDelivery(ctx,deliveryID,sent.MessageID,nil)
	}
}

func (p *Poller) finishSponsorDelivery(ctx context.Context,deliveryID string,messageID int64,deliveryErr error){
	status:="succeeded";message:=""
	if deliveryErr!=nil{status="failed";message=deliveryErr.Error();if len(message)>500{message=message[:500]}}
	_,err:=p.pool.Exec(ctx,`UPDATE telegram_bot_sponsor_deliveries SET status=$2,telegram_message_id=NULLIF($3,0),error_message=$4,completed_at=now() WHERE id=$1`,deliveryID,status,messageID,message)
	if err!=nil{p.logger.Error("finish Bot sponsor delivery record","delivery_id",deliveryID,"error",err)}
	if deliveryErr!=nil{p.logger.Warn("Bot sponsor Telegram delivery failed","delivery_id",deliveryID,"error",deliveryErr)}
}


func buildSponsorTelegramPayload(chatID int64,content,mediaURL,buttonText,buttonURL string)(string,map[string]any){
	payload:=map[string]any{"chat_id":chatID}
	method:="sendMessage"
	if mediaURL!=""{method="sendPhoto";payload["photo"]=mediaURL;payload["caption"]=content}else{payload["text"]=content}
	if buttonURL!=""{payload["reply_markup"]=map[string]any{"inline_keyboard":[][]map[string]string{{{"text":buttonText,"url":buttonURL}}}}}
	return method,payload
}
