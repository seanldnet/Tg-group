import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Bot, BrainCircuit, RefreshCw, Search, ShieldCheck } from "lucide-react"
import { botAIProviders, getBotAIConfig, listBots, type BotAIConfig, type TelegramBot } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

type AIRow = { bot: TelegramBot; config: BotAIConfig | null; error: string }

function providerName(id: string) {
  return botAIProviders.find((provider) => provider.id === id)?.name ?? id
}

export default function AIOverviewPage() {
  const [rows, setRows] = useState<AIRow[]>([])
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")
  const [botsLoadFailed, setBotsLoadFailed] = useState(false)
  const requestSequence = useRef(0)

  const refresh = useCallback(async (manual = false) => {
    const requestID = ++requestSequence.current
    setError("")
    setBotsLoadFailed(false)
    if (manual) setRefreshing(true)
    else setLoading(true)
    try {
      const result = await listBots()
      const configs = await Promise.all(result.items.map(async (bot): Promise<AIRow> => {
        try {
          return { bot, config: await getBotAIConfig(bot.id), error: "" }
        } catch (cause) {
          return { bot, config: null, error: cause instanceof Error ? cause.message : "读取 AI 配置失败" }
        }
      }))
      if (requestID === requestSequence.current) setRows(configs)
    } catch (cause) {
      if (requestID === requestSequence.current) {
        setBotsLoadFailed(true)
        setError(cause instanceof Error ? cause.message : "读取机器人列表失败")
      }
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
    return rows.filter(({ bot }) => !needle || [bot.first_name, bot.username, bot.id].some((value) => value.toLocaleLowerCase().includes(needle)))
  }, [rows, query])

  const enabledCount = rows.filter(({ config }) => config?.enabled).length
  const configuredCount = rows.filter(({ config }) => config?.key_configured).length
  const unknownCount = rows.filter(({ error: configError }) => Boolean(configError)).length

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="secondary" className="mb-3">Bot 智能能力</Badge>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">AI 服务管理</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">汇总当前账号下各 Bot 的 AI 服务配置。API Key 不会在此页面读取或展示；请进入对应 Bot 工作区完成配置和模型选择。</p>
        </div>
        <Button variant="outline" onClick={() => void refresh(true)} disabled={loading || refreshing}><RefreshCw className={`mr-2 size-4 ${refreshing ? "animate-spin" : ""}`}/>刷新
        </Button>
      </div>

      {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardDescription>已接入 Bot</CardDescription><CardTitle className="text-2xl tabular-nums">{loading || refreshing || botsLoadFailed ? "—" : rows.length}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>已确认配置 API Key</CardDescription><CardTitle className="text-2xl tabular-nums">{loading || refreshing || botsLoadFailed ? "—" : configuredCount}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>已确认启用 AI</CardDescription><CardTitle className="text-2xl tabular-nums">{loading || refreshing || botsLoadFailed ? "—" : enabledCount}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>配置状态未知</CardDescription><CardTitle className="text-2xl tabular-nums">{loading || refreshing || botsLoadFailed ? "—" : unknownCount}</CardTitle></CardHeader></Card>
      </section>

      <Card>
        <CardHeader><div className="flex items-center gap-3"><BrainCircuit className="size-5 text-primary"/><div><CardTitle>各 Bot AI 配置</CardTitle><CardDescription>配置按 Bot 隔离；单个 Bot 读取失败不会隐藏其他 Bot 的状态。</CardDescription></div></div></CardHeader>
        <CardContent className="space-y-4">
          <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input className="pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索 Bot 名称、用户名或 ID"/></div>
          {loading ? <p className="py-10 text-center text-sm text-muted-foreground">正在读取 AI 配置…</p> :
            error && rows.length === 0 ? <div className="flex flex-col items-center gap-3 py-10 text-center"><p className="text-sm text-muted-foreground">无法读取 Bot 列表。</p><Button variant="outline" onClick={() => void refresh(true)} disabled={refreshing}>重试</Button></div> :
            filtered.length === 0 ? <div className="flex flex-col items-center gap-3 py-12 text-center"><Bot className="size-9 text-muted-foreground/50"/><p className="font-medium">{rows.length ? "没有匹配的 Bot" : "还没有接入 Bot"}</p><p className="text-sm text-muted-foreground">{rows.length ? "调整搜索条件后重试。" : "先添加 Bot，再为其配置 AI 服务。"}</p>{rows.length === 0 && <Button asChild variant="outline"><a href="/dashboard/bots">打开 Bot 管理</a></Button>}</div> :
            <div className="space-y-3">
              {filtered.map(({ bot, config, error: configError }) => (
                <article key={bot.id} className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><h2 className="font-medium">{bot.first_name || bot.username || bot.id}</h2><Badge variant={config?.enabled ? "default" : "secondary"}>{configError ? "状态未知" : config?.enabled ? "AI 已启用" : "AI 未启用"}</Badge></div>
                    <p className="mt-1 text-xs text-muted-foreground">{bot.username ? `@${bot.username}` : "未设置用户名"} · {bot.status === "active" ? "Bot 运行中" : "Bot 已停用"}</p>
                    {configError ? <p className="mt-2 text-xs text-destructive">配置读取失败：{configError}</p> : config ? <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span>{providerName(config.provider)} · {config.model || "尚未选择模型"}</span><span>·</span>{config.key_configured ? <span className="inline-flex items-center gap-1"><ShieldCheck className="size-3"/>密钥已配置</span> : "尚未配置密钥"}</p> : null}
                  </div>
                  <Button asChild size="sm" variant="outline"><a href={`/dashboard/bots/${bot.id}/settings`}>管理 AI 设置</a></Button>
                </article>
              ))}
            </div>
          }
          {!loading && <p className="text-xs text-muted-foreground">显示 {filtered.length} / {rows.length} 个 Bot。此页为状态汇总，不会显示、复制或导出任何 API Key。</p>}
        </CardContent>
      </Card>
    </main>
  )
}
