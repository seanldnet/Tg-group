CREATE TABLE telegram_bot_ai_configs (
    bot_id UUID PRIMARY KEY REFERENCES telegram_bots(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    provider VARCHAR(32) NOT NULL CHECK (provider IN ('openai','deepseek','openrouter','siliconflow','dashscope')),
    model VARCHAR(160) NOT NULL DEFAULT '',
    api_key_ciphertext BYTEA NOT NULL,
    api_key_nonce BYTEA NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX telegram_bot_ai_configs_tenant_idx ON telegram_bot_ai_configs(tenant_id, updated_at DESC);
