import { useEffect, useRef, useState, type FormEvent } from "react"
import { AlertCircle, CreditCard, RefreshCw, Save, ShieldCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getGMPaySupportedAssets, listAdminPaymentChannels, listAdminRechargeOrders, saveAdminPaymentChannel, type AdminRechargeOrder, type PaymentChannelStatus, type SupportedPaymentAsset } from "@/lib/api"

const initial = { name: "EPUSDT GMPay", base_url: "", merchant_pid: "", secret_key: "", currency: "usd", token: "usdt", network: "tron", enabled: false }

function formatDate(value: string | null | undefined) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString()
}

export default function AdminPaymentsPage() {
  const [form, setForm] = useState(initial)
  const [status, setStatus] = useState<PaymentChannelStatus | null>(null)
  const [channelLoadError, setChannelLoadError] = useState("")
  const [supportedAssets, setSupportedAssets] = useState<SupportedPaymentAsset[]>([])
  const [assetsError, setAssetsError] = useState("")
  const [rechargeOrders, setRechargeOrders] = useState<AdminRechargeOrder[]>([])
  const [rechargeTotal, setRechargeTotal] = useState(0)
  const [ordersError, setOrdersError] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const requestSequence = useRef(0)

  async function load(targetPage = page, targetStatusFilter = statusFilter) {
    const requestID = ++requestSequence.current
    setLoading(true)
    setError("")
    setOrdersError("")
    const failures: string[] = []
    const [channelsResult, ordersResult, assetsResult] = await Promise.allSettled([
      listAdminPaymentChannels(),
      listAdminRechargeOrders(targetStatusFilter, 20, targetPage * 20),
      getGMPaySupportedAssets(),
    ])
    if (requestID !== requestSequence.current) return

    if (channelsResult.status === "fulfilled") {
      const channel = channelsResult.value.items.find((item) => item.code === "epusdt_gmpay") ?? null
      setStatus(channel)
      setChannelLoadError("")
      if (channel) setForm((current) => ({
        ...current,
        name: channel.name,
        base_url: channel.base_url,
        merchant_pid: channel.merchant_pid,
        currency: channel.currency,
        token: channel.token,
        network: channel.network,
        enabled: channel.enabled,
        secret_key: "",
      }))
    } else {
      const message = channelsResult.reason instanceof Error ? channelsResult.reason.message : "读取支付渠道失败"
      setChannelLoadError(message)
      failures.push(message)
    }

    if (ordersResult.status === "fulfilled") {
      setRechargeOrders(ordersResult.value.items)
      setRechargeTotal(ordersResult.value.total)
      setPage(targetPage)
    } else {
      const message = ordersResult.reason instanceof Error ? ordersResult.reason.message : "读取充值订单失败"
      setOrdersError(message)
      failures.push(message)
    }

    if (assetsResult.status === "fulfilled") {
      setSupportedAssets(assetsResult.value.supported_assets)
      setAssetsError("")
    } else {
      const message = assetsResult.reason instanceof Error ? assetsResult.reason.message : "读取网关支持资产失败"
      setSupportedAssets([])
      setAssetsError(message)
    }

    setError(failures.length ? failures.join("；") : "")
    setLoading(false)
  }

  useEffect(() => { void load(0, "");return()=>{requestSequence.current+=1} }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    let gatewayURL: URL
    try { gatewayURL = new URL(form.base_url.trim()) } catch { setError("请输入有效的支付网关 HTTPS 地址。"); return }
    if (gatewayURL.protocol !== "https:") { setError("支付网关必须使用 HTTPS 地址。"); return }
    setSaving(true)
    setError("")
    setNotice("")
    try {
      const result = await saveAdminPaymentChannel("epusdt_gmpay", form)
      const channel = result.items.find((item) => item.code === "epusdt_gmpay") ?? null
      setStatus(channel)
      setForm((current) => ({ ...current, secret_key: "" }))
      setNotice("支付渠道配置已加密保存。密钥不会回显。")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存支付渠道失败")
    } finally {
      setSaving(false)
    }
  }

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-2 flex gap-2"><Badge variant="secondary">平台管理</Badge><Badge variant="outline">支付渠道</Badge></div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">支付渠道配置</h1>
          <p className="mt-2 text-sm text-muted-foreground">配置 EPUSDT GMPay 商户凭证与收银台参数，密钥使用 AES-256-GCM 加密保存。</p>
        </div>
        <Button variant="outline" onClick={() => void load(page, statusFilter)} disabled={loading || saving}><RefreshCw className={"mr-2 size-4 " + (loading ? "animate-spin" : "")} />刷新页面数据</Button>
      </div>

      {error && <div role="alert" className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle className="size-4 shrink-0" />{error}</div>}
      {notice && <p role="status" className="rounded-lg border p-3 text-sm">{notice}</p>}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-base">EPUSDT GMPay</CardTitle>
            {status && <Badge variant={status.enabled ? "default" : "secondary"}>{status.enabled ? "已启用" : "已停用"}</Badge>}
          </div>
          <CardDescription>新接入使用 GMPay HMAC-SHA256 协议。支付网关必须使用 HTTPS；币种和网络需要与 EPUSDT 公共配置支持项一致。</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? <p className="py-6 text-center text-sm text-muted-foreground">正在读取配置…</p> : channelLoadError ? <div className="flex flex-col items-center gap-3 py-8 text-center"><p className="text-sm text-destructive">支付渠道配置读取失败，当前表单内容不能作为已保存配置使用。</p><Button size="sm" variant="outline" onClick={() => void load(page, statusFilter)} disabled={loading}><RefreshCw className="mr-2 size-4" />重试读取配置</Button></div> : (
            <form className="space-y-5" onSubmit={submit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label htmlFor="payment-name">渠道名称</Label><Input id="payment-name" value={form.name} onChange={(event) => update("name", event.target.value)} required /></div>
                <div className="space-y-2"><Label htmlFor="payment-base-url">EPUSDT 网关 HTTPS 地址</Label><Input id="payment-base-url" type="url" inputMode="url" autoComplete="url" maxLength={500} value={form.base_url} onChange={(event) => update("base_url", event.target.value)} placeholder="https://pay.example.com" required /></div>
                <div className="space-y-2"><Label htmlFor="payment-pid">商户 PID</Label><Input id="payment-pid" value={form.merchant_pid} onChange={(event) => update("merchant_pid", event.target.value)} required /></div>
                <div className="space-y-2"><Label htmlFor="payment-secret">商户 Secret Key</Label><Input id="payment-secret" type="password" autoComplete="new-password" value={form.secret_key} onChange={(event) => update("secret_key", event.target.value)} placeholder="保存后不会回显；更新时请重新输入" required /></div>
                <div className="space-y-2"><Label htmlFor="payment-currency">计价币种</Label><Input id="payment-currency" value={form.currency} onChange={(event) => update("currency", event.target.value)} required /></div>
                <div className="space-y-2"><Label htmlFor="payment-token">收款资产</Label><Input id="payment-token" value={form.token} onChange={(event) => update("token", event.target.value)} required /></div>
                <div className="space-y-2"><Label htmlFor="payment-network">收款网络</Label><Input id="payment-network" value={form.network} onChange={(event) => update("network", event.target.value)} required /></div>
              </div>
              <label className="flex items-center gap-3 rounded-lg border p-3 text-sm"><input type="checkbox" checked={form.enabled} onChange={(event) => update("enabled", event.target.checked)} className="size-4" /><span>启用此支付渠道</span></label>
              <div className="flex items-start gap-2 rounded-lg bg-muted/40 p-3 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0" />请同时设置服务端环境变量 PAYMENT_CREDENTIALS_ENCRYPTION_KEY（Base64 编码的 32 字节密钥）和 PAYMENT_PUBLIC_BASE_URL（网站 HTTPS 公网根地址），并确保该地址能接收 GMPay 异步回调。</div>
              <div className="rounded-lg border p-3">
                <p className="text-sm font-medium">网关当前支持的资产与网络</p>
                {assetsError ? <p role="alert" className="mt-1 text-xs text-destructive">读取支持资产失败：{assetsError}。请检查网关连通性后刷新。</p> : supportedAssets.length ? <div className="mt-2 flex flex-wrap gap-2">{supportedAssets.map((asset) => <Badge key={asset.network} variant="secondary">{asset.display_name} · {asset.network} · {asset.tokens.join(", ")}</Badge>)}</div> : <p className="mt-1 text-xs text-muted-foreground">当前未返回可用资产，请检查网关配置或稍后刷新。</p>}
              </div>
              <div className="flex justify-end"><Button type="submit" disabled={saving || !form.secret_key.trim()}><Save className="mr-2 size-4" />{saving ? "正在保存…" : "保存渠道配置"}</Button></div>
            </form>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">最近充值订单</CardTitle>
          <CardDescription>平台共 {rechargeTotal} 笔充值订单。金额异常的订单进入待核查状态，不会自动入账。</CardDescription>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Label htmlFor="recharge-status-filter">订单状态</Label>
            <select id="recharge-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-9 rounded-md border bg-background px-3 text-sm">
              <option value="">全部状态</option>
              <option value="pending">待支付</option>
              <option value="paid">已到账</option>
              <option value="review">待核查</option>
              <option value="expired">已过期</option>
              <option value="failed">失败</option>
            </select>
            <Button size="sm" variant="outline" onClick={() => void load(0, statusFilter)} disabled={loading}>筛选</Button>
            <Button size="sm" variant="ghost" onClick={() => void load(page, statusFilter)} disabled={loading}><RefreshCw className={"mr-2 size-4 " + (loading ? "animate-spin" : "")} />刷新</Button>
          </div>
        </CardHeader>
        <CardContent>
          {ordersError && <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><span>充值订单读取失败：{ordersError}</span><Button size="sm" variant="outline" onClick={() => void load(page, statusFilter)} disabled={loading}>重试</Button></div>}
          {rechargeOrders.length ? (
            <div className="space-y-3">
              {rechargeOrders.map((order) => (
                <div key={order.id} className="space-y-2 rounded-lg border p-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0"><p className="font-medium">{order.order_no}</p><p className="mt-1 break-all text-xs text-muted-foreground">{order.email} · {order.channel_code} · {formatDate(order.created_at)}</p></div>
                    <Badge variant={order.status === "paid" ? "default" : order.status === "review" ? "destructive" : order.status === "pending" ? "secondary" : "outline"}>{order.status === "paid" ? "已到账" : order.status === "review" ? "待核查" : order.status === "pending" ? "待支付" : order.status === "expired" ? "已过期" : "失败"}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                    <span>订单金额：{order.amount_usdt} USDT</span>
                    <span>实际到账：{order.actual_amount || "—"} {order.token || "USDT"}</span>
                    <span>网关交易：{order.provider_trade_id || "—"}</span>
                  </div>
                  {order.block_transaction_id && <p className="break-all text-xs text-muted-foreground">链上交易：{order.block_transaction_id}</p>}
                  {order.status === "review" && <p className="text-xs text-destructive">实际到账数量不是整数 USDT，未自动入账。请核对网关交易后再按财务流程处理。</p>}
                </div>
              ))}
            </div>
          ) : <p className="py-8 text-center text-sm text-muted-foreground">{loading ? "正在读取充值订单…" : ordersError ? "暂时无法确认订单列表。" : "暂无充值订单。"}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <p className="text-xs text-muted-foreground">第 {rechargeTotal === 0 ? 0 : page + 1} / {Math.max(1, Math.ceil(rechargeTotal / 20))} 页 · 共 {rechargeTotal} 笔</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => void load(page - 1, statusFilter)} disabled={loading || page === 0}>上一页</Button>
              <Button size="sm" variant="outline" onClick={() => void load(page + 1, statusFilter)} disabled={loading || (page + 1) * 20 >= rechargeTotal}>下一页</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
