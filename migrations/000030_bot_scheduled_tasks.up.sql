CREATE TABLE telegram_bot_scheduled_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    bot_id UUID NOT NULL REFERENCES telegram_bots(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES telegram_groups(id) ON DELETE CASCADE,
    task_type VARCHAR(24) NOT NULL CHECK (task_type IN ('announcement','reminder','message')),
    title VARCHAR(120) NOT NULL,
    message TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 4000),
    schedule_type VARCHAR(12) NOT NULL CHECK (schedule_type IN ('once','daily','weekly')),
    scheduled_at TIMESTAMPTZ,
    local_time TIME,
    timezone VARCHAR(80) NOT NULL,
    weekdays SMALLINT[] NOT NULL DEFAULT '{}',
    status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','completed','failed')),
    retry_count SMALLINT NOT NULL DEFAULT 0 CHECK (retry_count BETWEEN 0 AND 2),
    retry_scheduled_for TIMESTAMPTZ,
    next_run_at TIMESTAMPTZ,
    last_run_at TIMESTAMPTZ,
    lease_until TIMESTAMPTZ,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (
      (schedule_type='once' AND scheduled_at IS NOT NULL AND local_time IS NULL AND cardinality(weekdays)=0) OR
      (schedule_type='daily' AND scheduled_at IS NULL AND local_time IS NOT NULL AND cardinality(weekdays)=0) OR
      (schedule_type='weekly' AND scheduled_at IS NULL AND local_time IS NOT NULL AND cardinality(weekdays) BETWEEN 1 AND 7)
    ),
    CHECK (status<>'completed' OR next_run_at IS NULL)
);
CREATE INDEX telegram_bot_scheduled_tasks_due_idx ON telegram_bot_scheduled_tasks(bot_id,status,next_run_at) WHERE status='active';
CREATE INDEX telegram_bot_scheduled_tasks_tenant_bot_idx ON telegram_bot_scheduled_tasks(tenant_id,bot_id,created_at DESC);

CREATE TABLE telegram_bot_scheduled_task_runs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    bot_id UUID NOT NULL REFERENCES telegram_bots(id) ON DELETE CASCADE,
    task_id UUID NOT NULL REFERENCES telegram_bot_scheduled_tasks(id) ON DELETE CASCADE,
    scheduled_for TIMESTAMPTZ NOT NULL,
    attempt SMALLINT NOT NULL CHECK (attempt BETWEEN 1 AND 3),
    status VARCHAR(16) NOT NULL CHECK (status IN ('sending','succeeded','failed','unknown')),
    telegram_message_id BIGINT,
    error_message VARCHAR(500) NOT NULL DEFAULT '',
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,
    UNIQUE(task_id,scheduled_for,attempt)
);
CREATE INDEX telegram_bot_scheduled_task_runs_task_idx ON telegram_bot_scheduled_task_runs(task_id,started_at DESC,id DESC);
