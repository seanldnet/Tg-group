export type User = {
  id: string
  tenant_id: string
  email: string
  display_name: string
  role: string
  created_at: string
}

export type AuthSession = {
  token: string
  expires_at: string
  refresh_token: string
  refresh_expires_at: string
  user: User
}






export type AdminFinanceSummary = {
  wallet_count: number
  total_wallet_balance_usdt: number
  ledger_entry_count: number
  credit_total_usdt: number
  debit_total_usdt: number
}

export type AdminWalletLedgerEntry = {
  id: number
  user_id: string
  user_email: string
  display_name: string
  entry_type: string
  amount_usdt: number
  balance_after_usdt: number
  reference_type: string
  reference_id: string
  description: string
  created_at: string
}

export function getAdminFinanceSummary() {
  return request<AdminFinanceSummary>("/api/v1/admin/finance/summary", {
    headers: authenticatedHeaders(),
  })
}

export function listAdminWalletLedger(input: { entry_type?: string; q?: string; limit?: number; offset?: number } = {}) {
  const params = new URLSearchParams({ limit: String(input.limit ?? 20), offset: String(input.offset ?? 0) })
  if (input.entry_type) params.set("entry_type", input.entry_type)
  if (input.q) params.set("q", input.q)
  return request<{ items: AdminWalletLedgerEntry[]; total: number; limit: number; offset: number }>(
    `/api/v1/admin/finance/ledger?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}

export type AdminOrder = {
  id: string
  order_no: string
  user_id: string
  user_email: string
  display_name: string
  plan_name: string
  amount_usdt: number
  payment_method: string
  status: string
  paid_at: string | null
  created_at: string
}

export type AdminLicense = {
  id: string
  user_id: string
  user_email: string
  display_name: string
  plan_name: string
  status: "active" | "expired" | "suspended"
  starts_at: string
  expires_at: string
  bot_limit: number
  group_limit: number
}

export function listAdminOrders(input: { status?: string; q?: string; limit?: number; offset?: number } = {}) {
  const params = new URLSearchParams({ limit: String(input.limit ?? 20), offset: String(input.offset ?? 0) })
  if (input.status) params.set("status", input.status)
  if (input.q) params.set("q", input.q)
  return request<{ items: AdminOrder[]; total: number; limit: number; offset: number }>(
    `/api/v1/admin/orders?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}

export function listAdminLicenses(input: { status?: string; q?: string; limit?: number; offset?: number } = {}) {
  const params = new URLSearchParams({ limit: String(input.limit ?? 20), offset: String(input.offset ?? 0) })
  if (input.status) params.set("status", input.status)
  if (input.q) params.set("q", input.q)
  return request<{ items: AdminLicense[]; total: number; limit: number; offset: number }>(
    `/api/v1/admin/licenses?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}

export function updateAdminLicenseStatus(licenseID: string, status: "active" | "suspended") {
  return request<AdminLicense>(`/api/v1/admin/licenses/${encodeURIComponent(licenseID)}/status`, {
    method: "PATCH",
    headers: authenticatedHeaders(),
    body: JSON.stringify({ status }),
  })
}

export type AccountOrder = {
  id: string
  order_no: string
  plan_id: string
  plan_name: string
  amount_usdt: number
  payment_method: "wallet"
  status: "pending" | "paid" | "failed" | "cancelled"
  paid_at: string | null
  created_at: string
}

export type AccountLicense = {
  id: string
  plan_id: string
  plan_name: string
  status: "active" | "expired" | "suspended"
  starts_at: string
  expires_at: string
  bot_limit: number
  group_limit: number
  features: Record<string, unknown>
}

export function purchasePlanWithWallet(planID: string, idempotencyKey: string) {
  return request<AccountOrder>("/api/v1/account/orders", {
    method: "POST",
    headers: { ...authenticatedHeaders(), "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ plan_id: planID }),
  })
}

export function listAccountOrders(limit = 20, offset = 0) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  return request<{ items: AccountOrder[]; total: number; limit: number; offset: number }>(
    `/api/v1/account/orders?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}

export function listAccountLicenses() {
  return request<{ items: AccountLicense[] }>("/api/v1/account/licenses", {
    headers: authenticatedHeaders(),
  })
}

export type Plan = {
  id: string
  code: string
  name: string
  description: string
  price_usdt: number
  duration_days: number
  bot_limit: number
  group_limit: number
  features: Record<string, unknown>
  sort_order: number
  enabled: boolean
}

export function listPlans() {
  return request<{ items: Plan[] }>("/api/v1/plans", {
    headers: authenticatedHeaders(),
  })
}

export function listAdminPlans() {
  return request<{ items: Plan[] }>("/api/v1/admin/plans", {
    headers: authenticatedHeaders(),
  })
}

export function createAdminPlan(input: Omit<Plan, "id">) {
  return request<Plan>("/api/v1/admin/plans", {
    method: "POST",
    headers: authenticatedHeaders(),
    body: JSON.stringify(input),
  })
}

export function updateAdminPlan(planID: string, input: Omit<Plan, "id" | "code">) {
  return request<Plan>(`/api/v1/admin/plans/${encodeURIComponent(planID)}`, {
    method: "PATCH",
    headers: authenticatedHeaders(),
    body: JSON.stringify(input),
  })
}

export type AgentLevel = {
  id: string
  code: string
  name: string
  price_usdt: number
  sort_order: number
  benefits: Record<string, unknown>
  enabled: boolean
}

export type AgentAccount = {
  is_agent: boolean
  status?: string
  current_level: AgentLevel | null
  parent_user_id: string | null
  wallet_balance_usdt: number
  levels: AgentLevel[]
}

export type WalletLedgerEntry = {
  id: number
  entry_type: string
  amount_usdt: number
  balance_after_usdt: number
  reference_type: string
  reference_id: string
  description: string
  created_at: string
}

const TOKEN_KEY = "tg-group-session-token"
const REFRESH_TOKEN_KEY = "tg-group-refresh-token"

export function saveToken(token: string, refreshToken?: string) {
  sessionStorage.setItem(TOKEN_KEY, token)
  if (refreshToken) sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
}

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_TOKEN_KEY)
}

let refreshInFlight: Promise<boolean> | null = null

async function refreshSession(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight
  refreshInFlight = performRefresh()
  try { return await refreshInFlight } finally { refreshInFlight = null }
}

async function performRefresh(): Promise<boolean> {
  const refreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY)
  if (!refreshToken) return false
  try {
    const response = await fetch("/api/v1/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
    })
    if (!response.ok) {
      clearToken()
      return false
    }
    const session = await response.json() as AuthSession
    saveToken(session.token, session.refresh_token)
    return true
  } catch {
    return false
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const send = () => {
    const headers = new Headers(init.headers)
    if (headers.has("Authorization")) {
      const token = getToken()
      if (token) headers.set("Authorization", `Bearer ${token}`)
    }
    headers.set("Content-Type", "application/json")
    return fetch(path, { ...init, headers, cache: "no-store" })
  }

  let response = await send()
  const requiresAuth = new Headers(init.headers).has("Authorization")
  const refreshable = requiresAuth && !path.endsWith("/auth/refresh") &&
    !path.endsWith("/auth/login") &&
    !path.endsWith("/auth/register")
  if (response.status === 401 && refreshable && sessionStorage.getItem(REFRESH_TOKEN_KEY)) {
    if (await refreshSession()) response = await send()
    else clearToken()
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { error?: string }
    throw new Error(body.error || `请求失败（${response.status}）`)
  }

  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export type CaptchaConfig = { enabled: boolean; endpoint?: string; widget_url?: string }

export function getCaptchaConfig() {
  return request<CaptchaConfig>("/api/v1/security/captcha")
}

export function register(input: {
  email: string
  password: string
  display_name: string
  captcha_token?: string
}) {
  return request<AuthSession>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function login(input: { email: string; password: string; captcha_token?: string }) {
  return request<AuthSession>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export function updateProfile(input: { display_name: string }) {
  return request<User>("/api/v1/auth/profile", {
    method: "PATCH",
    headers: authenticatedHeaders(),
    body: JSON.stringify(input),
  })
}

export function getAgentAccount() {
  return request<AgentAccount>("/api/v1/account/agent", {
    headers: authenticatedHeaders(),
  })
}

export type AgentAPIKey = {
  id: string
  name: string
  prefix: string
  scopes: string[]
  status: "active" | "revoked"
  created_at: string
  last_used_at: string | null
  expires_at: string | null
  revoked_at: string | null
}

export type CreatedAgentAPIKey = AgentAPIKey & { secret: string }

export type AgentAPIKeyUsage = {
  id: number
  method: string
  path: string
  created_at: string
}

export function listAgentAPIKeyUsage(keyID: string, limit = 20, offset = 0) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  return request<{ items: AgentAPIKeyUsage[]; total: number; limit: number; offset: number }>(
    `/api/v1/account/agent/api-keys/${encodeURIComponent(keyID)}/usage?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}

export function listAgentAPIKeys() {
  return request<{ items: AgentAPIKey[] }>("/api/v1/account/agent/api-keys", {
    headers: authenticatedHeaders(),
  })
}

export function createAgentAPIKey(input: { name: string; scopes: string[] }) {
  return request<CreatedAgentAPIKey>("/api/v1/account/agent/api-keys", {
    method: "POST",
    headers: authenticatedHeaders(),
    body: JSON.stringify(input),
  })
}

export function revokeAgentAPIKey(keyID: string) {
  return request<void>(`/api/v1/account/agent/api-keys/${encodeURIComponent(keyID)}`, {
    method: "DELETE",
    headers: authenticatedHeaders(),
  })
}

export function rotateAgentAPIKey(keyID: string) {
  return request<CreatedAgentAPIKey>(`/api/v1/account/agent/api-keys/${encodeURIComponent(keyID)}/rotate`, {
    method: "POST",
    headers: authenticatedHeaders(),
  })
}

export function listAdminAgentLevels() {
  return request<{ items: AgentLevel[] }>("/api/v1/admin/agent-levels", {
    headers: authenticatedHeaders(),
  })
}

export function createAdminAgentLevel(input: {
  code: string
  name: string
  price_usdt: number
  sort_order: number
  benefits: Record<string, unknown>
}) {
  return request<AgentLevel>("/api/v1/admin/agent-levels", {
    method: "POST",
    headers: authenticatedHeaders(),
    body: JSON.stringify(input),
  })
}

export function updateAdminAgentLevel(levelID: string, input: {
  name: string
  price_usdt: number
  sort_order: number
  benefits: Record<string, unknown>
  enabled: boolean
}) {
  return request<AgentLevel>(`/api/v1/admin/agent-levels/${encodeURIComponent(levelID)}`, {
    method: "PATCH",
    headers: authenticatedHeaders(),
    body: JSON.stringify(input),
  })
}

export type AgentUpgradeOrder = {
  id: string
  order_no: string
  from_level_id: string | null
  target_level_id: string
  amount_usdt: number
  payment_method: "wallet" | "usdt" | "epusdt" | "gmpay"
  status: "pending" | "paid" | "failed" | "cancelled"
  paid_at: string | null
  created_at: string
}

export function upgradeAgentWithWallet(targetLevelID: string, idempotencyKey: string) {
  return request<AgentUpgradeOrder>("/api/v1/account/agent/upgrade", {
    method: "POST",
    headers: { ...authenticatedHeaders(), "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ target_level_id: targetLevelID }),
  })
}

export function listAgentUpgradeOrders(limit = 20, offset = 0) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  return request<{ items: AgentUpgradeOrder[]; total: number; limit: number; offset: number }>(
    `/api/v1/account/agent/orders?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}

export function listWalletLedger(limit = 20, offset = 0) {
  return request<{ items: WalletLedgerEntry[]; total: number; limit: number; offset: number }>(
    `/api/v1/account/wallet/ledger?limit=${limit}&offset=${offset}`,
    { headers: authenticatedHeaders() },
  )
}

export function currentUser() {
  const token = getToken()
  return request<User>("/api/v1/auth/me", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
}

export function changePassword(input: { current_password: string; new_password: string }) {
  return request<AuthSession>("/api/v1/auth/password/change", {
    method: "POST",
    headers: authenticatedHeaders(),
    body: JSON.stringify(input),
  })
}

export function logout() {
  const token = getToken()
  return request<void>("/api/v1/auth/logout", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
}

export type TelegramBot = {
  id: string
  telegram_bot_id: number
  username: string
  first_name: string
  status: "active" | "disabled"
  verified_at: string
  created_at: string
}

function authenticatedHeaders(): Record<string, string> {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function listBots() {
  return request<{ items: TelegramBot[] }>("/api/v1/bots", {
    headers: authenticatedHeaders(),
  })
}

export function addBot(token: string) {
  return request<TelegramBot>("/api/v1/bots", {
    method: "POST",
    headers: authenticatedHeaders(),
    body: JSON.stringify({ token }),
  })
}

export function setBotStatus(botID: string, status: TelegramBot["status"]) {
  return request<TelegramBot>(`/api/v1/bots/${encodeURIComponent(botID)}/status`, {
    method: "PATCH",
    headers: authenticatedHeaders(),
    body: JSON.stringify({ status }),
  })
}

export function rotateBotToken(botID: string, token: string) {
  return request<TelegramBot>(`/api/v1/bots/${encodeURIComponent(botID)}/token`, {
    method: "PUT",
    headers: authenticatedHeaders(),
    body: JSON.stringify({ token }),
  })
}

export function removeBot(botID: string) {
  return request<void>(`/api/v1/bots/${encodeURIComponent(botID)}`, {
    method: "DELETE",
    headers: authenticatedHeaders(),
  })
}


export type TelegramGroup = {
  id: string
  bot_id: string
  telegram_chat_id: number
  title: string
  username: string
  chat_type: "group" | "supergroup" | "channel"
  is_forum: boolean
  status: "active" | "left" | "kicked"
  last_seen_at: string
}

export function listGroups() {
  return request<{ items: TelegramGroup[] }>("/api/v1/groups", {
    headers: authenticatedHeaders(),
  })
}


export type TelegramGroupMessageEvent = {
  id: number
  group_id: string
  telegram_message_id: number
  telegram_user_id: number
  sender_username: string
  sender_display_name: string
  message_type: string
  message_text: string
  telegram_sent_at: string | null
  received_at: string
}

export function listGroupEvents(groupID: string, limit = 50) {
  return request<{ items: TelegramGroupMessageEvent[] }>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/events?limit=${limit}`,
    { headers: authenticatedHeaders() },
  )
}

export type TelegramGroupMember = {
  id: number
  group_id: string
  telegram_user_id: number
  username: string
  first_name: string
  last_name: string
  is_bot: boolean
  status: "member" | "administrator" | "creator" | "restricted" | "left" | "kicked"
  is_anonymous: boolean
  can_manage_chat: boolean
  can_delete_messages: boolean
  can_restrict_members: boolean
  can_invite_users: boolean
  can_pin_messages: boolean
  can_manage_topics: boolean
  joined_at: string | null
  last_seen_at: string
}

export function listGroupMembers(groupID: string, limit = 20, offset = 0, search = "") {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  if (search.trim()) params.set("search", search.trim())
  return request<{ items: TelegramGroupMember[]; total: number; limit: number; offset: number; search?: string }>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/members?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}

export type TelegramGroupBotPermissions = {
  group_id: string
  bot_id: string
  bot_status: string
  can_manage_chat: boolean
  can_delete_messages: boolean
  can_restrict_members: boolean
  can_invite_users: boolean
  can_pin_messages: boolean
  can_manage_topics: boolean
}

export function getGroupBotPermissions(groupID: string) {
  return request<TelegramGroupBotPermissions>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/permissions`,
    { headers: authenticatedHeaders() },
  )
}


export type TelegramGroupMemberListEntry = {
  telegram_user_id: number
  list_type: "blacklist" | "whitelist" | "exempt"
  reason: string
  actor_telegram_user_id: number
  created_at: string
}

export function listGroupMemberLists(groupID: string) {
  return request<{ items: TelegramGroupMemberListEntry[] }>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/member-lists`,
    { headers: authenticatedHeaders() },
  )
}

export function upsertGroupMemberList(groupID: string, input: { telegram_user_id: number; list_type: TelegramGroupMemberListEntry["list_type"]; reason: string }) {
  return request<{ ok: boolean }>(`/api/v1/groups/${encodeURIComponent(groupID)}/member-lists`, {
    method: "POST",
    headers: authenticatedHeaders(),
    body: JSON.stringify(input),
  })
}

export function deleteGroupMemberList(groupID: string, userID: number, listType: TelegramGroupMemberListEntry["list_type"]) {
  return request<void>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/member-lists/${userID}?list_type=${encodeURIComponent(listType)}`,
    { method: "DELETE", headers: authenticatedHeaders() },
  )
}

export type TelegramGroupMemberWarning = {
  id: number
  telegram_user_id: number
  actor_telegram_user_id: number
  reason: string
  source: "manual" | "automatic"
  created_at: string
}

export function listGroupMemberWarnings(groupID: string, userID: number, limit = 10, offset = 0) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  return request<{ items: TelegramGroupMemberWarning[]; total: number; limit: number; offset: number }>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/members/${userID}/warnings?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}

export function addGroupMemberWarning(groupID: string, userID: number, reason: string) {
  return request<TelegramGroupMemberWarning>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/members/${userID}/warnings`,
    { method: "POST", headers: authenticatedHeaders(), body: JSON.stringify({ reason, source: "manual" }) },
  )
}

export function clearGroupMemberWarnings(groupID: string, userID: number) {
  return request<{ ok: boolean; deleted: number }>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/members/${userID}/warnings`,
    { method: "DELETE", headers: authenticatedHeaders() },
  )
}

export type BulkMemberModerationResult = {
  action: "ban" | "unban" | "mute" | "unmute"
  total: number
  succeeded: number
  failed: number
  items: Array<{ telegram_user_id: number; ok: boolean; error?: string }>
}

export function bulkModerateGroupMembers(
  groupID: string,
  userIDs: number[],
  action: "ban" | "unban" | "mute" | "unmute",
  durationMinutes = 0,
) {
  return request<BulkMemberModerationResult>(`/api/v1/groups/${encodeURIComponent(groupID)}/members/actions/bulk`, {
    method: "POST",
    headers: authenticatedHeaders(),
    body: JSON.stringify({ user_ids: userIDs, action, duration_minutes: durationMinutes }),
  })
}

export function moderateGroupMember(
  groupID: string,
  userID: number,
  action: "ban" | "unban" | "mute" | "unmute",
  durationMinutes = 0,
) {
  return request<{ ok: boolean; action: string; telegram_user_id: number }>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/members/${userID}/action`,
    {
      method: "POST",
      headers: authenticatedHeaders(),
      body: JSON.stringify({ action, duration_minutes: durationMinutes }),
    },
  )
}


export type TelegramGroupRule = {
  id: string
  group_id: string
  rule_type: "keyword_filter" | "sensitive_word" | "anti_spam" | "anti_ad" | "welcome" | "leave_notice" | "join_verification" | "qa" | "warning_escalation" | "media_restriction" | "anti_bot" | "anti_invite_flood"
  name: string
  enabled: boolean
  priority: number
  config: Record<string, unknown>
  created_at: string
  updated_at: string
}

export type TelegramGroupRuleInput = Omit<TelegramGroupRule, "id" | "group_id" | "created_at" | "updated_at">

export function listGroupRules(groupID: string) {
  return request<{ items: TelegramGroupRule[] }>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/rules`,
    { headers: authenticatedHeaders() },
  )
}

export function createGroupRule(groupID: string, input: TelegramGroupRuleInput) {
  return request<TelegramGroupRule>(`/api/v1/groups/${encodeURIComponent(groupID)}/rules`, {
    method: "POST",
    headers: authenticatedHeaders(),
    body: JSON.stringify(input),
  })
}

export function updateGroupRule(groupID: string, ruleID: string, input: TelegramGroupRuleInput) {
  return request<TelegramGroupRule>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/rules/${encodeURIComponent(ruleID)}`,
    { method: "PUT", headers: authenticatedHeaders(), body: JSON.stringify(input) },
  )
}

export function deleteGroupRule(groupID: string, ruleID: string) {
  return request<void>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/rules/${encodeURIComponent(ruleID)}`,
    { method: "DELETE", headers: authenticatedHeaders() },
  )
}


export type TelegramGroupRuleEvent = {
  id: number
  group_id: string
  rule_id: string
  telegram_update_id: number
  telegram_message_id: number
  telegram_user_id: number
  action: string
  status: "succeeded" | "skipped" | "failed"
  detail: string
  created_at: string
}

export function listGroupRuleEvents(groupID: string, limit = 50) {
  return request<{ items: TelegramGroupRuleEvent[] }>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/rule-events?limit=${limit}`,
    { headers: authenticatedHeaders() },
  )
}


export type TelegramIdentity = {
  id: number | null
  username: string
  first_name: string
  last_name: string
}

export type TelegramIdentityStatus = {
  linked: boolean
  telegram: TelegramIdentity
}

export function getTelegramIdentity() {
  return request<TelegramIdentityStatus>("/api/v1/auth/telegram", {
    headers: authenticatedHeaders(),
  })
}

export function createTelegramLink() {
  return request<{ url: string; expires_at: string }>("/api/v1/auth/telegram/link", {
    method: "POST",
    headers: authenticatedHeaders(),
  })
}

export function unlinkTelegramIdentity() {
  return request<void>("/api/v1/auth/telegram", {
    method: "DELETE",
    headers: authenticatedHeaders(),
  })
}

export type AccountSecurityEvent = {
  id: number
  action: string
  resource_type: string
  resource_id: string
  ip_address: string
  created_at: string
}

export function listSecurityEvents(limit = 20) {
  return request<{ items: AccountSecurityEvent[] }>(
    `/api/v1/auth/security-events?limit=${limit}`,
    { headers: authenticatedHeaders() },
  )
}

export type AccountSession = {
  id: string
  user_agent: string
  ip_address: string
  created_at: string
  expires_at: string
  revoked_at: string | null
  current: boolean
}

export function listAccountSessions(limit = 20) {
  return request<{ items: AccountSession[] }>(
    `/api/v1/auth/sessions?limit=${limit}`,
    { headers: authenticatedHeaders() },
  )
}

export function revokeAccountSession(sessionID: string) {
  return request<void>(`/api/v1/auth/sessions/${encodeURIComponent(sessionID)}`, {
    method: "DELETE",
    headers: authenticatedHeaders(),
  })
}


export type PlatformTelegramBotStatus = {
  configured: boolean
  username: string
  running: boolean
  updated_at?: string
}

export function getPlatformTelegramBotStatus() {
  return request<PlatformTelegramBotStatus>("/api/v1/admin/platform/telegram-auth-bot", {
    headers: authenticatedHeaders(),
  })
}

export function savePlatformTelegramBot(input: { token: string; username: string }) {
  return request<PlatformTelegramBotStatus>("/api/v1/admin/platform/telegram-auth-bot", {
    method: "PUT",
    headers: authenticatedHeaders(),
    body: JSON.stringify(input),
  })
}

export function clearPlatformTelegramBot() {
  return request<PlatformTelegramBotStatus>("/api/v1/admin/platform/telegram-auth-bot", {
    method: "DELETE",
    headers: authenticatedHeaders(),
  })
}

export type AdminUser = {
  id: string
  tenant_id: string
  tenant_name: string
  tenant_status: string
  email: string
  display_name: string
  role: "user" | "agent" | "admin"
  status: "active" | "locked" | "deleted"
  telegram_id: number | null
  telegram_username: string
  telegram_first_name: string
  telegram_last_name: string
  bot_count: number
  created_at: string
}

export function listAdminUsers(search = "", limit = 25, offset = 0) {
  const params = new URLSearchParams({ search, limit: String(limit), offset: String(offset) })
  return request<{ items: AdminUser[]; total: number; limit: number; offset: number }>(
    `/api/v1/admin/users?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}

export function setAdminUserStatus(userID: string, status: "active" | "locked") {
  return request<{ ok: boolean; status: string }>(
    `/api/v1/admin/users/${encodeURIComponent(userID)}/status`,
    { method: "PATCH", headers: authenticatedHeaders(), body: JSON.stringify({ status }) },
  )
}


export type TelegramWarningEscalationExecution = {
  id: number
  group_id: string
  rule_id: string
  telegram_user_id: number
  warning_count: number
  action: "mute" | "ban"
  duration_minutes: number
  status: "processing" | "succeeded" | "failed" | "skipped"
  detail: string
  created_at: string
  updated_at: string
}

export function listWarningEscalations(groupID: string, userID: number, limit = 10, offset = 0) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  return request<{ items: TelegramWarningEscalationExecution[]; total: number; limit: number; offset: number }>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/members/${userID}/warning-escalations?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}

export function retryWarningEscalation(groupID: string, userID: number, executionID: number) {
  return request<TelegramWarningEscalationExecution>(
    `/api/v1/groups/${encodeURIComponent(groupID)}/members/${userID}/warning-escalations/${executionID}/retry`,
    { method: "POST", headers: authenticatedHeaders() },
  )
}


export type PaymentChannelStatus = {
  code: "epusdt_gmpay" | "epusdt_epay"
  name: string
  base_url: string
  merchant_pid: string
  currency: string
  token: string
  network: string
  enabled: boolean
}

export type WalletRechargeOrder = {
  id: string
  order_no: string
  merchant_order_id: string
  provider_trade_id?: string
  amount_usdt: number
  actual_amount?: string
  token?: string
  network?: string
  receive_address?: string
  payment_url?: string
  status: "pending" | "paid" | "expired" | "failed" | "review"
  provider_status: number
  expires_at?: string
  created_at: string
}

export function listAdminPaymentChannels() {
  return request<{ items: PaymentChannelStatus[] }>("/api/v1/admin/payment-channels", {
    headers: authenticatedHeaders(),
  })
}

export function saveAdminPaymentChannel(code: PaymentChannelStatus["code"], input: {
  name: string; base_url: string; merchant_pid: string; secret_key: string;
  currency: string; token: string; network: string; enabled: boolean
}) {
  return request<{ items: PaymentChannelStatus[] }>(`/api/v1/admin/payment-channels/${encodeURIComponent(code)}`, {
    method: "PUT", headers: authenticatedHeaders(), body: JSON.stringify(input),
  })
}

export function createWalletRecharge(amountUSDT: number) {
  return request<WalletRechargeOrder>("/api/v1/account/wallet/recharge", {
    method: "POST", headers: authenticatedHeaders(), body: JSON.stringify({ amount_usdt: amountUSDT }),
  })
}

export function listWalletRecharges(limit = 20, offset = 0) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  return request<{ items: WalletRechargeOrder[]; total: number; limit: number; offset: number }>(
    `/api/v1/account/wallet/recharges?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}


export type SupportedPaymentAsset = {
  network: string
  display_name: string
  tokens: string[]
}

export function getGMPaySupportedAssets() {
  return request<{ supported_assets: SupportedPaymentAsset[] }>("/api/v1/admin/payment-channels/epusdt_gmpay/assets", {
    headers: authenticatedHeaders(),
  })
}


export type AdminRechargeOrder = {
  id: string
  order_no: string
  user_id: string
  email: string
  channel_code: string
  amount_usdt: number
  actual_amount?: string
  token?: string
  network?: string
  provider_trade_id?: string
  block_transaction_id?: string
  status: "pending" | "paid" | "expired" | "failed" | "review"
  created_at: string
  paid_at?: string
}

export function listAdminRechargeOrders(status = "", limit = 25, offset = 0) {
  const params = new URLSearchParams({ status, limit: String(limit), offset: String(offset) })
  return request<{ items: AdminRechargeOrder[]; total: number; limit: number; offset: number }>(
    `/api/v1/admin/payment-recharges?${params.toString()}`,
    { headers: authenticatedHeaders() },
  )
}


export function refreshWalletRecharge(orderID: string) {
  return request<WalletRechargeOrder>(`/api/v1/account/wallet/recharges/${encodeURIComponent(orderID)}/refresh`, {
    method: "POST", headers: authenticatedHeaders(),
  })
}


export type AdminAgent = {
 user_id:string; email:string; display_name:string; role:string; status:string; level_id:string; level_code:string; level_name:string; parent_user_id:string|null; parent_email:string; direct_children:number; wallet_balance_usdt:number; created_at:string
}

export function listAdminAgents(search = "", limit = 25, offset = 0) {
 const params = new URLSearchParams({limit:String(limit),offset:String(offset)}); if(search.trim()) params.set("search",search.trim())
 return request<{items:AdminAgent[];total:number;limit:number;offset:number}>(`/api/v1/admin/agents?${params.toString()}`,{headers:authenticatedHeaders()})
}


export type AgentTeamMember = { user_id:string; email:string; display_name:string; account_status:string; level_name:string; agent_status:string; created_at:string }
export function listAgentTeam(search = "", limit = 20, offset = 0) {
 const params=new URLSearchParams({limit:String(limit),offset:String(offset)});if(search.trim())params.set("search",search.trim())
 return request<{items:AgentTeamMember[];total:number;limit:number;offset:number}>(`/api/v1/account/agent/team?${params.toString()}`,{headers:authenticatedHeaders()})
}


export type TenantAuditLog = { id:number; actor_user_id:string|null; actor_email:string; actor_display_name:string; action:string; resource_type:string; resource_id:string; metadata:Record<string,unknown>; ip_address:string; created_at:string }
export function listTenantAuditLogs(search="",limit=25,offset=0){const params=new URLSearchParams({limit:String(limit),offset:String(offset)});if(search.trim())params.set("search",search.trim());return request<{items:TenantAuditLog[];total:number;limit:number;offset:number}>(`/api/v1/audit?${params.toString()}`,{headers:authenticatedHeaders()})}


export type AdminAuditLog = TenantAuditLog & { tenant_id:string; tenant_name:string }
export function listAdminAuditLogs(search="",limit=25,offset=0){const params=new URLSearchParams({limit:String(limit),offset:String(offset)});if(search.trim())params.set("search",search.trim());return request<{items:AdminAuditLog[];total:number;limit:number;offset:number}>(`/api/v1/admin/audit?${params.toString()}`,{headers:authenticatedHeaders()})}


export type BotAIConfig = { bot_id:string; provider:string; model:string; enabled:boolean; key_configured:boolean; updated_at:string }
export type BotAIModel = { id:string }
export const botAIProviders = [
 {id:"openai",name:"OpenAI"},
 {id:"deepseek",name:"DeepSeek"},
 {id:"openrouter",name:"OpenRouter"},
 {id:"siliconflow",name:"SiliconFlow"},
 {id:"dashscope",name:"阿里云百炼"},
] as const
export function getBotAIConfig(botID:string){return request<BotAIConfig>(`/api/v1/bots/${encodeURIComponent(botID)}/ai`,{headers:authenticatedHeaders()})}
export function saveBotAIConfig(botID:string,input:{provider:string;model:string;api_key?:string;enabled:boolean}){return request<BotAIConfig>(`/api/v1/bots/${encodeURIComponent(botID)}/ai`,{method:"PUT",headers:authenticatedHeaders(),body:JSON.stringify(input)})}
export function listBotAIModels(botID:string){return request<{items:BotAIModel[]}>(`/api/v1/bots/${encodeURIComponent(botID)}/ai/models`,{headers:authenticatedHeaders()})}


export type BotSponsor = { id:string; bot_id:string; group_id:string|null; name:string; content:string; media_url:string; button_text:string; button_url:string; enabled:boolean; trigger_schedule:boolean; interval_minutes:number; trigger_on_join:boolean; trigger_on_idle:boolean; idle_minutes:number; cooldown_minutes:number; priority:number; created_at:string; updated_at:string }
export type BotSponsorInput = { group_id:string; name:string; content:string; media_url:string; button_text:string; button_url:string; enabled:boolean; trigger_schedule:boolean; interval_minutes:number; trigger_on_join:boolean; trigger_on_idle:boolean; idle_minutes:number; cooldown_minutes:number; priority:number }
export function listBotSponsors(botID:string){return request<{items:BotSponsor[]}>(`/api/v1/bots/${encodeURIComponent(botID)}/sponsors`,{headers:authenticatedHeaders()})}
export function createBotSponsor(botID:string,input:BotSponsorInput){return request<BotSponsor>(`/api/v1/bots/${encodeURIComponent(botID)}/sponsors`,{method:"POST",headers:authenticatedHeaders(),body:JSON.stringify(input)})}
export function updateBotSponsor(botID:string,sponsorID:string,input:BotSponsorInput){return request<BotSponsor>(`/api/v1/bots/${encodeURIComponent(botID)}/sponsors/${encodeURIComponent(sponsorID)}`,{method:"PUT",headers:authenticatedHeaders(),body:JSON.stringify(input)})}
export function deleteBotSponsor(botID:string,sponsorID:string){return request<void>(`/api/v1/bots/${encodeURIComponent(botID)}/sponsors/${encodeURIComponent(sponsorID)}`,{method:"DELETE",headers:authenticatedHeaders()})}


export type BotSponsorDelivery = { id:string; group_id:string; group_title:string; trigger_type:"schedule"|"join"|"idle"; status:"pending"|"succeeded"|"failed"|"skipped"; telegram_message_id:number|null; error_message:string; created_at:string; completed_at:string|null }
export function listBotSponsorDeliveries(botID:string,sponsorID:string,limit=20,offset=0){const params=new URLSearchParams({limit:String(limit),offset:String(offset)});return request<{items:BotSponsorDelivery[];total:number;limit:number;offset:number}>(`/api/v1/bots/${encodeURIComponent(botID)}/sponsors/${encodeURIComponent(sponsorID)}/deliveries?${params.toString()}`,{headers:authenticatedHeaders()})}


export type BotScheduledTask = {
  id:string; bot_id:string; group_id:string; task_type:"announcement"|"reminder"|"message"; title:string; message:string;
  schedule_type:"once"|"daily"|"weekly"; run_at:string|null; local_time:string; timezone:string; weekdays:number[];
  status:"active"|"paused"|"completed"|"failed"; retry_count:number; next_run_at:string|null; last_run_at:string|null; created_at:string; updated_at:string
}
export type BotScheduledTaskInput = {
  group_id:string; task_type:"announcement"|"reminder"|"message"; title:string; message:string;
  schedule_type:"once"|"daily"|"weekly"; run_at:string; local_time:string; timezone:string; weekdays:number[]
}
export type BotScheduledTaskRun = {
  id:number; task_id:string; scheduled_for:string; attempt:number; status:"sending"|"succeeded"|"failed"|"unknown";
  telegram_message_id:number|null; error_message:string; started_at:string; completed_at:string|null
}
export function listBotScheduledTasks(botID:string,status=""){
  const params=new URLSearchParams();if(status)params.set("status",status)
  const query=params.toString()
  return request<{items:BotScheduledTask[]}>(`/api/v1/bots/${encodeURIComponent(botID)}/scheduled-tasks${query?"?"+query:""}`,{headers:authenticatedHeaders()})
}
export function createBotScheduledTask(botID:string,input:BotScheduledTaskInput){
  return request<BotScheduledTask>(`/api/v1/bots/${encodeURIComponent(botID)}/scheduled-tasks`,{method:"POST",headers:authenticatedHeaders(),body:JSON.stringify(input)})
}
export function setBotScheduledTaskStatus(botID:string,taskID:string,status:"active"|"paused"){
  return request<void>(`/api/v1/bots/${encodeURIComponent(botID)}/scheduled-tasks/${encodeURIComponent(taskID)}/status`,{method:"PATCH",headers:authenticatedHeaders(),body:JSON.stringify({status})})
}
export function deleteBotScheduledTask(botID:string,taskID:string){
  return request<void>(`/api/v1/bots/${encodeURIComponent(botID)}/scheduled-tasks/${encodeURIComponent(taskID)}`,{method:"DELETE",headers:authenticatedHeaders()})
}
export function listBotScheduledTaskRuns(botID:string,taskID:string,limit=20,offset=0){
  const params=new URLSearchParams({limit:String(limit),offset:String(offset)})
  return request<{items:BotScheduledTaskRun[];total:number;limit:number;offset:number}>(`/api/v1/bots/${encodeURIComponent(botID)}/scheduled-tasks/${encodeURIComponent(taskID)}/runs?${params.toString()}`,{headers:authenticatedHeaders()})
}

export type TenantAIConfig = {provider:string;model:string;enabled:boolean;key_configured:boolean;updated_at:string|null}
export type TenantAIProvider = {id:string;name:string;base_url:string}
export function getTenantAIConfig(){return request<{config:TenantAIConfig;providers:TenantAIProvider[]}>("/api/v1/admin/ai",{headers:authenticatedHeaders()})}
export function saveTenantAIConfig(input:{provider:string;model:string;api_key?:string;enabled:boolean}){return request<TenantAIConfig>("/api/v1/admin/ai",{method:"PUT",headers:authenticatedHeaders(),body:JSON.stringify(input)})}
export function listTenantAIModels(){return request<{items:BotAIModel[]}>("/api/v1/admin/ai/models",{headers:authenticatedHeaders()})}
