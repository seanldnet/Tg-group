package bots

import (
	"context"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"
	"unicode/utf16"
	_ "time/tzdata"

	"github.com/jackc/pgx/v5"
)

var (
	ErrInvalidScheduledTask = errors.New("invalid scheduled task")
	ErrScheduledTaskNotFound = errors.New("scheduled task not found")
	ErrScheduledTaskBusy = errors.New("scheduled task is currently executing")
)

type ScheduledTask struct {
	ID string `json:"id"`
	BotID string `json:"bot_id"`
	GroupID string `json:"group_id"`
	TaskType string `json:"task_type"`
	Title string `json:"title"`
	Message string `json:"message"`
	ScheduleType string `json:"schedule_type"`
	RunAt *time.Time `json:"run_at"`
	LocalTime string `json:"local_time"`
	Timezone string `json:"timezone"`
	Weekdays []int16 `json:"weekdays"`
	Status string `json:"status"`
	RetryCount int `json:"retry_count"`
	NextRunAt *time.Time `json:"next_run_at"`
	LastRunAt *time.Time `json:"last_run_at"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type ScheduledTaskInput struct {
	GroupID string `json:"group_id"`
	TaskType string `json:"task_type"`
	Title string `json:"title"`
	Message string `json:"message"`
	ScheduleType string `json:"schedule_type"`
	RunAt string `json:"run_at"`
	LocalTime string `json:"local_time"`
	Timezone string `json:"timezone"`
	Weekdays []int `json:"weekdays"`
}

type ScheduledTaskRun struct {
	ID int64 `json:"id"`
	TaskID string `json:"task_id"`
	ScheduledFor time.Time `json:"scheduled_for"`
	Attempt int `json:"attempt"`
	Status string `json:"status"`
	TelegramMessageID *int64 `json:"telegram_message_id"`
	ErrorMessage string `json:"error_message"`
	StartedAt time.Time `json:"started_at"`
	CompletedAt *time.Time `json:"completed_at"`
}

func normalizeScheduledTaskInput(input ScheduledTaskInput) (ScheduledTaskInput, time.Time, *time.Time, error) {
	input.GroupID = strings.TrimSpace(input.GroupID)
	input.TaskType = strings.TrimSpace(input.TaskType)
	input.Title = strings.TrimSpace(input.Title)
	input.Message = strings.TrimSpace(input.Message)
	input.ScheduleType = strings.TrimSpace(input.ScheduleType)
	input.Timezone = strings.TrimSpace(input.Timezone)
	input.LocalTime = strings.TrimSpace(input.LocalTime)
	if input.GroupID == "" || input.Title == "" || len([]rune(input.Title)) > 120 || input.Message == "" || len([]rune(input.Message)) > 4000 || len(utf16.Encode([]rune(input.Message))) > 4096 {
		return input, time.Time{}, nil, ErrInvalidScheduledTask
	}
	if input.TaskType != "announcement" && input.TaskType != "reminder" && input.TaskType != "message" {
		return input, time.Time{}, nil, ErrInvalidScheduledTask
	}
	if input.ScheduleType != "once" && input.ScheduleType != "daily" && input.ScheduleType != "weekly" {
		return input, time.Time{}, nil, ErrInvalidScheduledTask
	}
	if _, err := time.LoadLocation(input.Timezone); err != nil {
		return input, time.Time{}, nil, ErrInvalidScheduledTask
	}
	if input.ScheduleType == "once" {
		runAt, err := time.Parse(time.RFC3339, input.RunAt)
		if err != nil || !runAt.After(time.Now().Add(30*time.Second)) {
			return input, time.Time{}, nil, ErrInvalidScheduledTask
		}
		input.LocalTime, input.Weekdays = "", nil
		return input, runAt.UTC(), &runAt, nil
	}
	if _, err := time.Parse("15:04", input.LocalTime); err != nil || input.RunAt != "" {
		return input, time.Time{}, nil, ErrInvalidScheduledTask
	}
	if input.ScheduleType == "daily" {
		input.Weekdays = nil
	}
	if input.ScheduleType == "weekly" {
		if len(input.Weekdays) == 0 || len(input.Weekdays) > 7 {
			return input, time.Time{}, nil, ErrInvalidScheduledTask
		}
		seen := map[int]bool{}
		for _, day := range input.Weekdays {
			if day < 1 || day > 7 || seen[day] {
				return input, time.Time{}, nil, ErrInvalidScheduledTask
			}
			seen[day] = true
		}
		sort.Ints(input.Weekdays)
	}
	next, err := NextScheduledTaskOccurrence(time.Now(), input.Timezone, input.LocalTime, input.Weekdays)
	if err != nil {
		return input, time.Time{}, nil, err
	}
	return input, next, nil, nil
}

// NextScheduledTaskOccurrence uses IANA timezone wall-clock time and ISO weekdays (Mon=1..Sun=7).
func NextScheduledTaskOccurrence(after time.Time, timezone, localTime string, weekdays []int) (time.Time, error) {
	loc, err := time.LoadLocation(timezone)
	if err != nil {
		return time.Time{}, ErrInvalidScheduledTask
	}
	clock, err := time.Parse("15:04", localTime)
	if err != nil {
		return time.Time{}, ErrInvalidScheduledTask
	}
	selected := map[int]bool{}
	for _, day := range weekdays {
		selected[day] = true
	}
	localAfter := after.In(loc)
	for offset := 0; offset <= 8; offset++ {
		date := localAfter.AddDate(0, 0, offset)
		weekday := int(date.Weekday())
		if weekday == 0 {
			weekday = 7
		}
		if len(weekdays) > 0 && !selected[weekday] {
			continue
		}
		candidate := time.Date(date.Year(), date.Month(), date.Day(), clock.Hour(), clock.Minute(), 0, 0, loc)
		if candidate.Hour() != clock.Hour() || candidate.Minute() != clock.Minute() {
			continue // nonexistent wall time during a DST spring-forward gap
		}
		if candidate.After(localAfter) {
			return candidate.UTC(), nil
		}
	}
	return time.Time{}, ErrInvalidScheduledTask
}

func (s *Service) verifyScheduledTaskBot(ctx context.Context, tenantID, botID string) error {
	var active bool
	if err := s.pool.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM telegram_bots WHERE tenant_id=$1 AND id=$2 AND status='active')", tenantID, botID).Scan(&active); err != nil {
		return fmt.Errorf("verify scheduled task Bot: %w", err)
	}
	if !active {
		return ErrNotFound
	}
	return nil
}

func (s *Service) verifyScheduledTaskTarget(ctx context.Context, tenantID, botID, groupID string) error {
	if err := s.verifyScheduledTaskBot(ctx, tenantID, botID); err != nil {
		return err
	}
	var active bool
	if err := s.pool.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM telegram_groups WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 AND status='active')", tenantID, botID, groupID).Scan(&active); err != nil {
		return fmt.Errorf("verify scheduled task group: %w", err)
	}
	if !active {
		return ErrNotFound
	}
	return nil
}

const scheduledTaskColumns = "id::text,bot_id::text,group_id::text,task_type,title,message,schedule_type,scheduled_at,COALESCE(to_char(local_time,'HH24:MI'),''),timezone,weekdays,status,retry_count,next_run_at,last_run_at,created_at,updated_at"

func scanScheduledTask(row pgx.Row) (ScheduledTask, error) {
	var item ScheduledTask
	err := row.Scan(&item.ID, &item.BotID, &item.GroupID, &item.TaskType, &item.Title, &item.Message, &item.ScheduleType, &item.RunAt, &item.LocalTime, &item.Timezone, &item.Weekdays, &item.Status, &item.RetryCount, &item.NextRunAt, &item.LastRunAt, &item.CreatedAt, &item.UpdatedAt)
	return item, err
}

func (s *Service) ListScheduledTasks(ctx context.Context, tenantID, botID, status string) ([]ScheduledTask, error) {
	if err := s.verifyScheduledTaskBot(ctx, tenantID, botID); err != nil {
		return nil, err
	}
	rows, err := s.pool.Query(ctx, "SELECT "+scheduledTaskColumns+" FROM telegram_bot_scheduled_tasks WHERE tenant_id=$1 AND bot_id=$2 AND ($3='' OR status=$3) ORDER BY next_run_at NULLS LAST,created_at DESC", tenantID, botID, status)
	if err != nil {
		return nil, fmt.Errorf("list Bot scheduled tasks: %w", err)
	}
	defer rows.Close()
	items := make([]ScheduledTask, 0)
	for rows.Next() {
		item, err := scanScheduledTask(rows)
		if err != nil {
			return nil, fmt.Errorf("scan Bot scheduled task: %w", err)
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate Bot scheduled tasks: %w", err)
	}
	return items, nil
}

func (s *Service) CreateScheduledTask(ctx context.Context, tenantID, botID, actorID string, input ScheduledTaskInput) (ScheduledTask, error) {
	input, next, runAt, err := normalizeScheduledTaskInput(input)
	if err != nil {
		return ScheduledTask{}, err
	}
	if err := s.verifyScheduledTaskTarget(ctx, tenantID, botID, input.GroupID); err != nil {
		return ScheduledTask{}, err
	}
	weekdays := make([]int16, len(input.Weekdays))
	for i, day := range input.Weekdays {
		weekdays[i] = int16(day)
	}
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return ScheduledTask{}, err
	}
	defer tx.Rollback(ctx)
	item, err := scanScheduledTask(tx.QueryRow(ctx, `INSERT INTO telegram_bot_scheduled_tasks(tenant_id,bot_id,group_id,task_type,title,message,schedule_type,scheduled_at,local_time,timezone,weekdays,status,next_run_at,created_by)
		VALUES($1,$2,$3,$4,$5,$6,$7,$8,NULLIF($9::text,'')::time,$10,$11,'active',$12,$13) RETURNING `+scheduledTaskColumns,
		tenantID, botID, input.GroupID, input.TaskType, input.Title, input.Message, input.ScheduleType, runAt, input.LocalTime, input.Timezone, weekdays, next, actorID))
	if err != nil {
		return ScheduledTask{}, fmt.Errorf("create Bot scheduled task: %w", err)
	}
	if _, err := tx.Exec(ctx, "INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata) VALUES($1,$2,'bot.scheduled_task.create','telegram_bot_scheduled_task',$3,jsonb_build_object('bot_id',$4::text,'title',$5::text))", tenantID, actorID, item.ID, botID, item.Title); err != nil {
		return ScheduledTask{}, fmt.Errorf("audit scheduled task create: %w", err)
	}
	if err := tx.Commit(ctx); err != nil {
		return ScheduledTask{}, err
	}
	return item, nil
}

func (s *Service) SetScheduledTaskStatus(ctx context.Context, tenantID, botID, taskID, actorID, status string) error {
	if status != "active" && status != "paused" {
		return ErrInvalidScheduledTask
	}
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var leaseUntil *time.Time
	err = tx.QueryRow(ctx, "SELECT lease_until FROM telegram_bot_scheduled_tasks WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 FOR UPDATE", tenantID, botID, taskID).Scan(&leaseUntil)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrScheduledTaskNotFound
	}
	if err != nil {
		return err
	}
	if leaseUntil != nil && leaseUntil.After(time.Now()) {
		return ErrScheduledTaskBusy
	}
	tag, err := tx.Exec(ctx, "UPDATE telegram_bot_scheduled_tasks SET status=$4::varchar(16),lease_until=NULL,next_run_at=CASE WHEN $4::varchar(16)='active' AND (next_run_at IS NULL OR next_run_at<now()) THEN now() ELSE next_run_at END,retry_count=0,retry_scheduled_for=NULL,updated_at=now() WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 AND status IN ('active','paused','failed')", tenantID, botID, taskID, status)
	if err != nil {
		return fmt.Errorf("update scheduled task status: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrScheduledTaskNotFound
	}
	if _, err := tx.Exec(ctx, "INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata) VALUES($1,$2,'bot.scheduled_task.status','telegram_bot_scheduled_task',$3,jsonb_build_object('bot_id',$4::text,'status',$5::text))", tenantID, actorID, taskID, botID, status); err != nil {
		return fmt.Errorf("audit scheduled task status: %w", err)
	}
	return tx.Commit(ctx)
}

func (s *Service) DeleteScheduledTask(ctx context.Context, tenantID, botID, taskID, actorID string) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var leaseUntil *time.Time
	err = tx.QueryRow(ctx, "SELECT lease_until FROM telegram_bot_scheduled_tasks WHERE tenant_id=$1 AND bot_id=$2 AND id=$3 FOR UPDATE", tenantID, botID, taskID).Scan(&leaseUntil)
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrScheduledTaskNotFound
	}
	if err != nil {
		return err
	}
	if leaseUntil != nil && leaseUntil.After(time.Now()) {
		return ErrScheduledTaskBusy
	}
	tag, err := tx.Exec(ctx, "DELETE FROM telegram_bot_scheduled_tasks WHERE tenant_id=$1 AND bot_id=$2 AND id=$3", tenantID, botID, taskID)
	if err != nil {
		return fmt.Errorf("delete Bot scheduled task: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return ErrScheduledTaskNotFound
	}
	if _, err := tx.Exec(ctx, "INSERT INTO audit_logs(tenant_id,actor_user_id,action,resource_type,resource_id,metadata) VALUES($1,$2,'bot.scheduled_task.delete','telegram_bot_scheduled_task',$3,jsonb_build_object('bot_id',$4::text))", tenantID, actorID, taskID, botID); err != nil {
		return fmt.Errorf("audit scheduled task delete: %w", err)
	}
	return tx.Commit(ctx)
}

func (s *Service) ListScheduledTaskRuns(ctx context.Context, tenantID, botID, taskID string, limit, offset int) ([]ScheduledTaskRun, int64, error) {
	if limit < 1 || limit > 100 {
		limit = 20
	}
	if offset < 0 {
		offset = 0
	}
	var total int64
	if err := s.pool.QueryRow(ctx, "SELECT count(*) FROM telegram_bot_scheduled_task_runs r JOIN telegram_bot_scheduled_tasks t ON t.id=r.task_id WHERE r.tenant_id=$1 AND r.bot_id=$2 AND r.task_id=$3", tenantID, botID, taskID).Scan(&total); err != nil {
		return nil, 0, fmt.Errorf("count scheduled task runs: %w", err)
	}
	rows, err := s.pool.Query(ctx, "SELECT r.id,r.task_id::text,r.scheduled_for,r.attempt,r.status,r.telegram_message_id,COALESCE(r.error_message,''),r.started_at,r.completed_at FROM telegram_bot_scheduled_task_runs r JOIN telegram_bot_scheduled_tasks t ON t.id=r.task_id WHERE r.tenant_id=$1 AND r.bot_id=$2 AND r.task_id=$3 ORDER BY r.started_at DESC,r.id DESC LIMIT $4 OFFSET $5", tenantID, botID, taskID, limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("list scheduled task runs: %w", err)
	}
	defer rows.Close()
	items := make([]ScheduledTaskRun, 0)
	for rows.Next() {
		var item ScheduledTaskRun
		if err := rows.Scan(&item.ID, &item.TaskID, &item.ScheduledFor, &item.Attempt, &item.Status, &item.TelegramMessageID, &item.ErrorMessage, &item.StartedAt, &item.CompletedAt); err != nil {
			return nil, 0, fmt.Errorf("scan scheduled task run: %w", err)
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, 0, fmt.Errorf("iterate scheduled task runs: %w", err)
	}
	return items, total, nil
}
