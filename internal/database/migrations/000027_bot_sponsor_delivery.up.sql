ALTER TABLE telegram_bot_sponsors
    ADD COLUMN next_scheduled_at TIMESTAMPTZ;

UPDATE telegram_bot_sponsors
SET next_scheduled_at = now()
WHERE enabled = true AND trigger_schedule = true;

CREATE TABLE telegram_bot_sponsor_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    bot_id UUID NOT NULL REFERENCES telegram_bots(id) ON DELETE CASCADE,
    sponsor_id UUID NOT NULL REFERENCES telegram_bot_sponsors(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES telegram_groups(id) ON DELETE CASCADE,
    trigger_type VARCHAR(16) NOT NULL CHECK (trigger_type IN ('schedule','join','idle')),
    trigger_key VARCHAR(160) NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','succeeded','failed','skipped')),
    telegram_message_id BIGINT,
    error_message VARCHAR(500) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ,
    UNIQUE (sponsor_id,group_id,trigger_type,trigger_key)
);
CREATE INDEX telegram_bot_sponsor_deliveries_cooldown_idx
    ON telegram_bot_sponsor_deliveries(tenant_id,sponsor_id,group_id,status,created_at DESC);
CREATE INDEX telegram_bot_sponsor_deliveries_bot_idx
    ON telegram_bot_sponsor_deliveries(tenant_id,bot_id,created_at DESC);
