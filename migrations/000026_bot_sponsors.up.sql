CREATE TABLE telegram_bot_sponsors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    bot_id UUID NOT NULL REFERENCES telegram_bots(id) ON DELETE CASCADE,
    group_id UUID REFERENCES telegram_groups(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    content TEXT NOT NULL,
    media_url TEXT NOT NULL DEFAULT '',
    button_text VARCHAR(64) NOT NULL DEFAULT '',
    button_url TEXT NOT NULL DEFAULT '',
    enabled BOOLEAN NOT NULL DEFAULT true,
    trigger_schedule BOOLEAN NOT NULL DEFAULT false,
    interval_minutes INTEGER NOT NULL DEFAULT 1440 CHECK (interval_minutes BETWEEN 60 AND 10080),
    trigger_on_join BOOLEAN NOT NULL DEFAULT false,
    trigger_on_idle BOOLEAN NOT NULL DEFAULT false,
    idle_minutes INTEGER NOT NULL DEFAULT 60 CHECK (idle_minutes BETWEEN 5 AND 10080),
    cooldown_minutes INTEGER NOT NULL DEFAULT 60 CHECK (cooldown_minutes BETWEEN 1 AND 10080),
    priority INTEGER NOT NULL DEFAULT 100 CHECK (priority BETWEEN 0 AND 1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (trigger_schedule OR trigger_on_join OR trigger_on_idle),
    CHECK ((button_text='' AND button_url='') OR (button_text<>'' AND button_url<>''))
);
CREATE INDEX telegram_bot_sponsors_bot_idx ON telegram_bot_sponsors(tenant_id,bot_id,enabled,priority,created_at DESC);
CREATE INDEX telegram_bot_sponsors_group_idx ON telegram_bot_sponsors(tenant_id,group_id,enabled);
