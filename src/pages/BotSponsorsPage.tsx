import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Bot, ExternalLink, RefreshCw, Search, Megaphone } from "lucide-react"
import { listBotSponsors, listBots, type BotSponsor, type TelegramBot } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type SponsorRow = { bot: TelegramBot; sponsor: BotSponsor }

export default function BotSponsorsPage() {
  const [rows, setRows] = useState<SponsorRow[]>([])
  const [bots, setBots] = useState<TelegramBot[]>([])
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<"all" | "enabled" | "disabled">("all")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")
  const requestSequence = useRef(0)

  const refresh = useCallback(async (manual = false) => {
    const requestID = ++requestSequence.current
    setError("")
    if (manual) setRefreshing(true)
    else setLoading(true)
    try {
      const botResult = await listBots()
      const sponsorResults = await Promise.all(botResult.items.map(async (bot) => {
        const result = await listBotSponsors(bot.id)
        return result.items.map((sponsor) => ({ bot, sponsor }))
      }))
      if (requestID !== requestSequence.current) return
      setBots(botResult.items)
      setRows(sponsorResults.flat())
    } catch (cause) {
      if (requestID === requestSequence.current) setError(cause instanceof Error ? cause.message : "读取赞助商配置失败")
    } finally {
      if (requestID === requestSequence.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }, [])

  useEffect(() => {
    void refresh()
    return () => { requestSequence.current += 1 }
  }, [refresh])

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase()
    return rows.filter(({ bot, sponsor }) => {
      const matchesStatus = status === "all" || (status === "enabled" ? sponsor.enabled : !sponsor.enabled)
      const matchesQuery = !needle || [bot.first_name, bot.username, sponsor.name, sponsor.content]
        .some((value) => value.toLocaleLowerCase().includes(needle))
      return matchesStatus && matchesQuery
    })
  }, [rows, query, status])

  const enabledCount = rows.filter(({ sponsor }) => sponsor.enabled).length

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="secondary" className="mb-3">Bot 运营</Badge>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">全局赞助商管理</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">汇总当前账号下所有 Bot 的赞助商配置。新增、编辑和删除操作在对应 Bot 工作区完成，发送记录可按 Bot 和赞助商查看。</p>
        </div>
        <Button variant="outline" onClick={() => void refresh(true)} disabled={refreshing || loading}>
          <RefreshCw className={`mr-2 size-4 ${refreshing ? "animate-spin" : ""}`} />刷新
        </Button>
      </div>

      {error && <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>}

      <section className="grid gap-3 sm:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardDescription>已接入 Bot</CardDescription><CardTitle className="text-2xl tabular-nums">{loading ? "—" : bots.length}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>赞助商配置</CardDescription><CardTitle className="text-2xl tabular-nums">{loading ? "—" : rows.length}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>已启用配置</CardDescription><CardTitle className="text-2xl tabular-nums">{loading ? "—" : enabledCount}</CardTitle></CardHeader></Card>
      </section>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Megaphone className="size-5 text-primary" />
            <div><CardTitle>赞助商目录</CardTitle><CardDescription>跨 Bot 汇总；配置和投放仍由所属 Bot 隔离管理。</CardDescription></div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索赞助商、内容或 Bot" />
            </div>
            <Select value={status} onValueChange={(value) => setStatus(value as typeof status)}>
              <SelectTrigger aria-label="赞助商状态筛选"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="enabled">仅已启用</SelectItem>
                <SelectItem value="disabled">仅已停用</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? <p className="py-10 text-center text-sm text-muted-foreground">正在汇总各 Bot 的赞助商配置…</p> :
            error && rows.length === 0 ? <div className="flex flex-col items-center gap-3 py-10 text-center"><p className="text-sm text-muted-foreground">暂时无法读取赞助商目录。</p><Button variant="outline" onClick={() => void refresh(true)} disabled={refreshing}>重试</Button></div> :
            filtered.length === 0 ? <div className="flex flex-col items-center gap-3 py-12 text-center"><Bot className="size-9 text-muted-foreground/50"/><p className="font-medium">{rows.length === 0 ? "还没有赞助商配置" : "没有符合条件的配置"}</p><p className="text-sm text-muted-foreground">{rows.length === 0 ? "先进入一个 Bot 工作区创建赞助商配置。" : "调整搜索词或状态筛选后重试。"}</p>{rows.length === 0 && <Button asChild variant="outline"><a href="/dashboard/bots">打开 Bot 管理</a></Button>}</div> :
            <div className="space-y-3">
              {filtered.map(({ bot, sponsor }) => (
                <article key={`${bot.id}:${sponsor.id}`} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-medium">{sponsor.name}</h2>
                      <Badge variant={sponsor.enabled ? "default" : "secondary"}>{sponsor.enabled ? "已启用" : "已停用"}</Badge>
                    </div>
                    <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">{sponsor.content}</p>
                    <p className="mt-2 text-xs text-muted-foreground">Bot：{bot.first_name || bot.username || bot.id}{bot.username ? ` · @${bot.username}` : ""} · 优先级 {sponsor.priority}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{[sponsor.trigger_schedule ? `定时（每 ${sponsor.interval_minutes} 分钟）` : null, sponsor.trigger_on_join ? "新成员入群" : null, sponsor.trigger_on_idle ? `群聊沉寂（${sponsor.idle_minutes} 分钟）` : null].filter(Boolean).join(" · ") || "未配置触发方式"} · 冷却 {sponsor.cooldown_minutes} 分钟</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline"><a href={`/dashboard/bots/${bot.id}/settings`}>编辑配置</a></Button>
                    <Button asChild size="sm" variant="ghost"><a href={`/dashboard/bots/${bot.id}/sponsors/${sponsor.id}/deliveries`}>发送记录 <ExternalLink className="ml-1 size-3.5"/></a></Button>
                  </div>
                </article>
              ))}
            </div>
          }
          {!loading && <p className="text-xs text-muted-foreground">当前显示 {filtered.length} / {rows.length} 条配置。所有数据来自各 Bot 的赞助商接口。</p>}
        </CardContent>
      </Card>
    </main>
  )
}
