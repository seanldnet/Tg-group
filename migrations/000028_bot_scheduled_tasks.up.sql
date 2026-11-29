CREATE TABLE telegram_bot_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    bot_id UUID NOT NULL REFERENCES telegram_bots(id) ON DELETE CASCADE,
    group_id UUID REFERENCES telegram_groups(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    task_type VARCHAR(32) NOT NULL CHECK (task_type IN ('scheduled_message')),
    message_text TEXT NOT NULL CHECK (length(message_text) BETWEEN 1 AND 4000),
    interval_minutes INTEGER NOT NULL CHECK (interval_minutes BETWEEN 5 AND 43200),
    enabled BOOLEAN NOT NULL DEFAULT true,
    next_run_at TIMESTAMPTZ,
    last_run_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX telegram_bot_tasks_due_idx ON telegram_bot_tasks(bot_id,enabled,next_run_at) WHERE enabled=true;
CREATE INDEX telegram_bot_tasks_tenant_idx ON telegram_bot_tasks(tenant_id,bot_id,created_at DESC);

CREATE TABLE telegram_bot_task_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    bot_id UUID NOT NULL REFERENCES telegram_bots(id) ON DELETE CASCADE,
    task_id UUID NOT NULL REFERENCES telegram_bot_tasks(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES telegram_groups(id) ON DELETE CASCADE,
    scheduled_for TIMESTAMPTZ NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','succeeded','failed')),
    telegram_message_id BIGINT,
    error_message VARCHAR(500) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,
    UNIQUE(task_id,group_id,scheduled_for)
);
CREATE INDEX telegram_bot_task_runs_history_idx ON telegram_bot_task_runs(tenant_id,bot_id,task_id,created_at DESC);
