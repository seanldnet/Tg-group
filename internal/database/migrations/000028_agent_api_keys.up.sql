CREATE TABLE agent_api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(80) NOT NULL,
    key_prefix VARCHAR(16) NOT NULL,
    secret_hash BYTEA NOT NULL UNIQUE,
    scopes TEXT[] NOT NULL CHECK (cardinality(scopes) BETWEEN 1 AND 5),
    status VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')),
    rotated_from_id UUID REFERENCES agent_api_keys(id) ON DELETE SET NULL,
    last_used_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK ((status='active' AND revoked_at IS NULL) OR (status='revoked' AND revoked_at IS NOT NULL))
);
CREATE INDEX agent_api_keys_user_created_idx ON agent_api_keys(user_id,created_at DESC,id DESC);
CREATE INDEX agent_api_keys_tenant_status_idx ON agent_api_keys(tenant_id,status,created_at DESC);
