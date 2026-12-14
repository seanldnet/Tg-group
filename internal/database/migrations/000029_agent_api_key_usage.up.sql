CREATE TABLE agent_api_key_usage_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    api_key_id UUID NOT NULL REFERENCES agent_api_keys(id) ON DELETE CASCADE,
    method VARCHAR(12) NOT NULL,
    path VARCHAR(240) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX agent_api_key_usage_key_created_idx ON agent_api_key_usage_logs(api_key_id,created_at DESC,id DESC);
CREATE INDEX agent_api_key_usage_tenant_created_idx ON agent_api_key_usage_logs(tenant_id,created_at DESC);
