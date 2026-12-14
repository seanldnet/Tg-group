import { useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, CalendarClock, Clock3, History, RefreshCw, ShieldCheck } from "lucide-react"

const taskTypes = [
  ["定时公告", "按指定 Bot 和群组发送预设公告。"],
  ["消息提醒", "按时区和重复计划发送提醒消息。"],
  ["定时消息", "按计划发送文本或受支持的媒体内容。"],
  ["自动清理", "按明确规则清理过期消息或临时内容。"],
  ["规则任务", "执行已配置且具备权限校验的群组自动化规则。"],
]

export default function ScheduledTasksPage({ botID }: { botID?: string }) {
  useEffect(() => { document.title = "定时任务｜TG-Group" }, [])
  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="space-y-2">
        {botID && <Button asChild variant="ghost" size="sm" className="-ml-3"><a href={`/dashboard/bots/${botID}/settings`}><ArrowLeft className="mr-2 size-4"/>返回机器人设置</a></Button>}
        <div className="flex flex-wrap gap-2"><Badge variant="secondary">Bot 自动化</Badge><Badge variant="outline">{botID ? "当前 Bot 工作区" : "请选择 Bot"}</Badge><Badge variant="outline">调度 API 建设中</Badge></div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">定时任务</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{botID ? "当前任务范围绑定到所选 Bot；任务执行时仍须由服务端验证 Bot 与群组归属。" : "定时任务属于具体 Telegram Bot。请先进入机器人工作区，再从对应 Bot 打开任务管理；平台不提供跨 Bot 的共享任务配置。"}</p>
      </div>
      {!botID && <Card><CardHeader><CardTitle className="text-base">选择机器人</CardTitle><CardDescription>打开机器人列表，选择需要配置自动化任务的 Bot。</CardDescription></CardHeader><CardContent><Button asChild><a href="/dashboard/bots">前往机器人管理</a></Button></CardContent></Card>}

      <Card className="border-amber-600/25 bg-amber-500/[0.035] shadow-none">
        <CardHeader><div className="flex items-center gap-2"><CalendarClock className="size-5 text-amber-600"/><CardTitle className="text-base">任务调度尚未开放</CardTitle></div><CardDescription className="leading-6">当前尚无持久化任务模型、Bot 作用域任务 API、调度 worker、时区重复计划和执行重试接口。本页面先明确功能结构，不创建只存在于浏览器中的假任务。</CardDescription></CardHeader>
      </Card>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {taskTypes.map(([title,description])=><Card key={title} className="h-full"><CardHeader><div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-primary/8 text-primary"><Clock3 className="size-5"/></div><CardTitle className="text-base">{title}</CardTitle><CardDescription className="leading-6">{description}</CardDescription></CardHeader></Card>)}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><div className="flex items-center gap-2"><History className="size-5"/><CardTitle className="text-base">执行记录</CardTitle></div><CardDescription>每次执行均应保留开始时间、结束时间、目标群组、执行结果和错误原因。</CardDescription></CardHeader>
          <CardContent><div className="rounded-lg border border-dashed p-8 text-center"><p className="font-medium">暂无执行记录</p><p className="mt-1 text-xs text-muted-foreground">执行历史 API 尚未接入，当前不展示模拟运行结果。</p></div></CardContent>
        </Card>
        <Card>
          <CardHeader><div className="flex items-center gap-2"><RefreshCw className="size-5"/><CardTitle className="text-base">失败恢复与安全</CardTitle></div><CardDescription>调度器上线前需要满足的运行约束。</CardDescription></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {["任务按 Bot 与群组作用域执行，服务端再次验证资源归属。","周期任务必须明确 IANA 时区，并正确处理夏令时切换。","使用幂等执行键避免同一计划重复投递。","失败记录保留错误原因、重试次数和下次重试时间。","暂停、恢复和删除操作均需权限校验与审计。"].map((item)=><div key={item} className="flex gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary"/><p className="text-xs leading-5 text-muted-foreground">{item}</p></div>)}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
