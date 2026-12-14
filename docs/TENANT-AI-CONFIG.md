# Tenant AI provider settings

The admin AI settings screen configures one default provider credential per tenant. Only users with role `owner` or `admin` in the current tenant can read or update it.

## Supported providers

The allowlist is fixed in the backend to prevent arbitrary outbound requests:

- OpenAI
- DeepSeek
- OpenRouter
- SiliconFlow
- Alibaba Cloud Model Studio (compatible-mode API)

The provider model directory is fetched from the selected provider's fixed `/models` endpoint. Redirects are disabled and response bodies are bounded.

## API

- `GET /api/v1/admin/ai`: returns provider/model/enabled/key-configured metadata and the provider allowlist. Never returns key material.
- `PUT /api/v1/admin/ai`: stores provider, model, enabled flag and optionally a new API key.
- `GET /api/v1/admin/ai/models`: fetches model IDs using the stored key.

When `api_key` is omitted for the currently selected provider, the existing encrypted key is retained. First-time setup and provider changes require a new key.

## Secret handling

- API keys are encrypted with the service AEAD key and tenant-specific additional authenticated data.
- The database stores ciphertext and nonce only.
- API responses never return plaintext keys.
- Key updates are recorded in tenant audit logs without recording key material.
- Provider IDs are allowlisted; arbitrary base URLs cannot be supplied by users.

## Current boundary

This phase delivers tenant-scoped credential storage and model discovery. It does not yet connect the tenant default to Bot runtime fallback, and does not implement tenant quotas, token/cost metering, or global AI usage analytics. Existing per-Bot AI settings remain independent and unchanged.
