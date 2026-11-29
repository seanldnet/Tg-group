package bots

import (
	"context"
	"errors"
	"fmt"
	"net/url"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

var ErrInvalidSponsor = errors.New("invalid sponsor configuration")

type Sponsor struct {
	ID string `json:"id"`
	BotID string `json:"bot_id"`
	GroupID *string `json:"group_id"`
	Name string `json:"name"`
	Content string `json:"content"`
	MediaURL string `json:"media_url"`
	ButtonText string `json:"button_text"`
	ButtonURL string `json:"button_url"`
	Enabled bool `json:"enabled"`
	TriggerSchedule bool `json:"trigger_schedule"`
	IntervalMinutes int `json:"interval_minutes"`
	TriggerOnJoin bool `json:"trigger_on_join"`
	TriggerOnIdle bool `json:"trigger_on_idle"`
	IdleMinutes int `json:"idle_minutes"`
	CooldownMinutes int `json:"cooldown_minutes"`
	Priority int `json:"priority"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type SponsorInput struct {
	GroupID string `json:"group_id"`
	Name string `json:"name"`
	Content string `json:"content"`
	MediaURL string `json:"media_url"`
	ButtonText string `json:"button_text"`
	ButtonURL string `json:"button_url"`
	Enabled bool `json:"enabled"`
	TriggerSchedule bool `json:"trigger_schedule"`
	IntervalMinutes int `json:"interval_minutes"`
	TriggerOnJoin bool `json:"trigger_on_join"`
	TriggerOnIdle bool `json:"trigger_on_idle"`
	IdleMinutes int `json:"idle_minutes"`
	CooldownMinutes int `json:"cooldown_minutes"`
	Priority int `json:"priority"`
}

func validSponsorURL(value string,allowTelegram bool)bool{
	if value==""{return true}
	u,err:=url.Parse(value);if err!=nil||u.Host==""||u.User!=nil{return false}
	if u.Scheme=="https"{return true}
	return allowTelegram&&u.Scheme=="tg"
}

func normalizeSponsorInput(input SponsorInput)(SponsorInput,error){
	input.Name=strings.TrimSpace(input.Name);input.Content=strings.TrimSpace(input.Content)
	input.MediaURL=strings.TrimSpace(input.MediaURL);input.ButtonText=strings.TrimSpace(input.ButtonText);input.ButtonURL=strings.TrimSpace(input.ButtonURL)
	if input.IntervalMinutes==0{input.IntervalMinutes=1440};if input.IdleMinutes==0{input.IdleMinutes=60};if input.CooldownMinutes==0{input.CooldownMinutes=60}
	if input.Priority==0{input.Priority=100}
	if input.Name==""||len([]rune(input.Name))>120||input.Content==""||len([]rune(input.Content))>4000||(input.MediaURL!=""&&len([]rune(input.Content))>1024)||
		len(input.MediaURL)>2048||len(input.ButtonURL)>2048||len([]rune(input.ButtonText))>64||
		(input.ButtonText=="")!=(input.ButtonURL=="")||
		(input.TriggerSchedule==false&&input.TriggerOnJoin==false&&input.TriggerOnIdle==false)||
		(input.TriggerSchedule&&(input.IntervalMinutes<60||input.IntervalMinutes>10080))||
		(input.TriggerOnIdle&&(input.IdleMinutes<5||input.IdleMinutes>10080))||
		input.CooldownMinutes<1||input.CooldownMinutes>10080||input.Priority<0||input.Priority>1000||
		!validSponsorURL(input.MediaURL,false)||!validSponsorURL(input.ButtonURL,true){
		return SponsorInput{},ErrInvalidSponsor
	}
	return input,nil
}

func (s *Service) verifyBotGroup(ctx context.Context,tenantID,botID,groupID string)error{
	var exists bool
	if err:=s.pool.QueryRow(ctx,`SELECT EXISTS(SELECT 1 FROM telegram_bots WHERE tenant_id=$1 AND id=$2)`,tenantID,botID).Scan(&exists);err!=nil{return fmt.Errorf("verify sponsor Bot: %w",err)}
	if !exists{return ErrNotFound}
	if groupID!=""{
		if err:=s.pool.QueryRow(ctx,`SELECT EXISTS(SELECT 1 FROM telegram_groups WHERE tenant_id=$1 AND bot_id=$2 AND id=$3)`,tenantID,botID,groupID).Scan(&exists);err!=nil{return fmt.Errorf("verify sponsor group: %w",err)}
		if !exists{return ErrNotFound}
	}
	return nil
}

func scanSponsor(row pgx.Row)(Sponsor,error){
	var item Sponsor;var groupID string
	err:=row.Scan(&item.ID,&item.BotID,&groupID,&item.Name,&item.Content,&item.MediaURL,&item.ButtonText,&item.ButtonURL,&item.Enabled,
		&item.TriggerSchedule,&item.IntervalMinutes,&item.TriggerOnJoin,&item.TriggerOnIdle,&item.IdleMinutes,&item.CooldownMinutes,&item.Priority,&item.CreatedAt,&item.UpdatedAt)
	if groupID!=""{item.GroupID=&groupID};return item,err
}

const sponsorColumns=`id::text,bot_id::text,COALESCE(group_id::text,''),name,content,media_url,button_text,button_url,enabled,
	trigger_schedule,interval_minutes,trigger_on_join,trigger_on_idle,idle_minutes,cooldown_minutes,priority,created_at,updated_at`

func (s *Service) ListSponsors(ctx context.Context,tenantID,botID string)([]Sponsor,error){
	if err:=s.verifyBotGroup(ctx,tenantID,botID,"");err!=nil{return nil,err}
	rows,err:=s.pool.Query(ctx,`SELECT `+sponsorColumns+` FROM telegram_bot_sponsors WHERE tenant_id=$1 AND bot_id=$2 ORDER BY priority,created_at DESC`,tenantID,botID)
	if err!=nil{return nil,fmt.Errorf("list Bot sponsors: %w",err)};defer rows.Close()
	items:=make([]Sponsor,0);for rows.Next(){item,err:=scanSponsor(rows);if err!=nil{return nil,fmt.Errorf("scan Bot sponsor: %w",err)};items=append(items,item)}
	if err:=rows.Err();err!=nil{return nil,err};return items,nil
}

func (s *Service) CreateSponsor(ctx context.Context,tenantID,botID,actorID string,input SponsorInput)(Sponsor,error){
	input,err:=normalizeSponsorInput(input);if err!=nil{return Sponsor{},err}
	if err:=s.verifyBotGroup(ctx,tenantID,botID,input.GroupID);err!=nil{return Sponsor{},err}
	tx,err:=s.pool.Begin(ctx);if err!=nil{return Sponsor{},err};defer tx.Rollback(ctx)
	item,err:=scanSponsor(tx.QueryRow(ctx,`INSERT INTO telegram_bot_sponsors(tenant_id,bot_id,group_id,name,content,media_url,button_text,button_url,enabled,trigger_schedule,interval_minutes,next_scheduled_at,trigger_on_join,trigger_on_idle,idle_minutes,cooldown_minutes,priority)
		VALUES($1,$2,NULLIF($3,'')::uuid,$4,$5,$6,$7,$8,$9,$10,$11,CASE WHEN $10 THEN now()+($11 * interval '1 minute') ELSE NULL END,$12,$13,$14,$15,$16) RETURNING `+sponsorColumns,
		tenantID,botID,input.GroupID,input.Name,input.Content,input.MediaURL,input.ButtonText,input.ButtonURL,input.Enabled,input.TriggerSchedule,input.IntervalMinutes,input.TriggerOnJoin,input.TriggerOnIdle,input.IdleMinutes,input.CooldownMinutes,input.Priority))
	if err!=nil{return Sponsor{},fmt.Errorf("create Bot sponsor: %w",err)}
	if _,err:=tx.Exec(ctx,`INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata) VALUES($1,$2,'bot.sponsor.create','telegram_bot_sponsor',$3,jsonb_build_object('bot_id',$4::text,'name',$5::text))`,tenantID,actorID,item.ID,botID,item.Name);err!=nil{return Sponsor{},fmt.Errorf("audit sponsor create: %w",err)}
	if err:=tx.Commit(ctx);err!=nil{return Sponsor{},err};return item,nil
}

func (s *Service) UpdateSponsor(ctx context.Context,tenantID,botID,sponsorID,actorID string,input SponsorInput)(Sponsor,error){
	input,err:=normalizeSponsorInput(input);if err!=nil{return Sponsor{},err}
	if err:=s.verifyBotGroup(ctx,tenantID,botID,input.GroupID);err!=nil{return Sponsor{},err}
	tx,err:=s.pool.Begin(ctx);if err!=nil{return Sponsor{},err};defer tx.Rollback(ctx)
	item,err:=scanSponsor(tx.QueryRow(ctx,`UPDATE telegram_bot_sponsors SET group_id=NULLIF($4,'')::uuid,name=$5,content=$6,media_url=$7,button_text=$8,button_url=$9,enabled=$10,trigger_schedule=$11,interval_minutes=$12,next_scheduled_at=CASE WHEN $11 THEN now()+($12 * interval '1 minute') ELSE NULL END,trigger_on_join=$13,trigger_on_idle=$14,idle_minutes=$15,cooldown_minutes=$16,priority=$17,updated_at=now()
		WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 RETURNING `+sponsorColumns,
		tenantID,botID,sponsorID,input.GroupID,input.Name,input.Content,input.MediaURL,input.ButtonText,input.ButtonURL,input.Enabled,input.TriggerSchedule,input.IntervalMinutes,input.TriggerOnJoin,input.TriggerOnIdle,input.IdleMinutes,input.CooldownMinutes,input.Priority))
	if errors.Is(err,pgx.ErrNoRows){return Sponsor{},ErrNotFound};if err!=nil{return Sponsor{},fmt.Errorf("update Bot sponsor: %w",err)}
	if _,err:=tx.Exec(ctx,`INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata) VALUES($1,$2,'bot.sponsor.update','telegram_bot_sponsor',$3,jsonb_build_object('bot_id',$4::text,'name',$5::text))`,tenantID,actorID,item.ID,botID,item.Name);err!=nil{return Sponsor{},fmt.Errorf("audit sponsor update: %w",err)}
	if err:=tx.Commit(ctx);err!=nil{return Sponsor{},err};return item,nil
}

func (s *Service) DeleteSponsor(ctx context.Context,tenantID,botID,sponsorID,actorID string)error{
	tx,err:=s.pool.Begin(ctx);if err!=nil{return err};defer tx.Rollback(ctx)
	var name string
	err=tx.QueryRow(ctx,`DELETE FROM telegram_bot_sponsors WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 RETURNING name`,tenantID,botID,sponsorID).Scan(&name)
	if errors.Is(err,pgx.ErrNoRows){return ErrNotFound};if err!=nil{return fmt.Errorf("delete Bot sponsor: %w",err)}
	if _,err:=tx.Exec(ctx,`INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata) VALUES($1,$2,'bot.sponsor.delete','telegram_bot_sponsor',$3,jsonb_build_object('bot_id',$4::text,'name',$5::text))`,tenantID,actorID,sponsorID,botID,name);err!=nil{return fmt.Errorf("audit sponsor delete: %w",err)}
	return tx.Commit(ctx)
}

type SponsorDelivery struct {
	ID string `json:"id"`
	GroupID string `json:"group_id"`
	GroupTitle string `json:"group_title"`
	TriggerType string `json:"trigger_type"`
	Status string `json:"status"`
	TelegramMessageID *int64 `json:"telegram_message_id"`
	ErrorMessage string `json:"error_message"`
	CreatedAt time.Time `json:"created_at"`
	CompletedAt *time.Time `json:"completed_at"`
}

func (s *Service) ListSponsorDeliveries(ctx context.Context,tenantID,botID,sponsorID string,limit,offset int)([]SponsorDelivery,int64,error){
	if limit<1||limit>100{limit=20};if offset<0{offset=0}
	var exists bool
	if err:=s.pool.QueryRow(ctx,`SELECT EXISTS(SELECT 1 FROM telegram_bot_sponsors WHERE tenant_id=$1 AND bot_id=$2 AND id=$3)`,tenantID,botID,sponsorID).Scan(&exists);err!=nil{return nil,0,fmt.Errorf("verify sponsor delivery scope: %w",err)}
	if !exists{return nil,0,ErrNotFound}
	var total int64
	if err:=s.pool.QueryRow(ctx,`SELECT count(*) FROM telegram_bot_sponsor_deliveries WHERE tenant_id=$1 AND bot_id=$2 AND sponsor_id=$3`,tenantID,botID,sponsorID).Scan(&total);err!=nil{return nil,0,fmt.Errorf("count sponsor deliveries: %w",err)}
	rows,err:=s.pool.Query(ctx,`SELECT d.id::text,d.group_id::text,g.title,d.trigger_type,d.status,d.telegram_message_id,d.error_message,d.created_at,d.completed_at
		FROM telegram_bot_sponsor_deliveries d JOIN telegram_groups g ON g.id=d.group_id AND g.tenant_id=d.tenant_id
		WHERE d.tenant_id=$1 AND d.bot_id=$2 AND d.sponsor_id=$3
		ORDER BY d.created_at DESC,d.id DESC LIMIT $4 OFFSET $5`,tenantID,botID,sponsorID,limit,offset)
	if err!=nil{return nil,0,fmt.Errorf("list sponsor deliveries: %w",err)};defer rows.Close()
	items:=make([]SponsorDelivery,0)
	for rows.Next(){var item SponsorDelivery;if err:=rows.Scan(&item.ID,&item.GroupID,&item.GroupTitle,&item.TriggerType,&item.Status,&item.TelegramMessageID,&item.ErrorMessage,&item.CreatedAt,&item.CompletedAt);err!=nil{return nil,0,fmt.Errorf("scan sponsor delivery: %w",err)};items=append(items,item)}
	if err:=rows.Err();err!=nil{return nil,0,fmt.Errorf("iterate sponsor deliveries: %w",err)}
	return items,total,nil
}
