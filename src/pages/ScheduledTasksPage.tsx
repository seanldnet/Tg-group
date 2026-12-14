import { useCallback, useEffect, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, CalendarClock, Clock3, History, RefreshCw, ShieldCheck, Trash2, Play, Pause, Plus } from "lucide-react"
import {
  createBotScheduledTask, deleteBotScheduledTask, listBotScheduledTaskRuns, listBotScheduledTasks, listGroups, setBotScheduledTaskStatus,
  type BotScheduledTask, type BotScheduledTaskInput, type BotScheduledTaskRun, type TelegramGroup,
} from "@/lib/api"

const weekdayOptions=[{value:1,label:"周一"},{value:2,label:"周二"},{value:3,label:"周三"},{value:4,label:"周四"},{value:5,label:"周五"},{value:6,label:"周六"},{value:7,label:"周日"}]
const taskTypeLabels={announcement:"定时公告",reminder:"消息提醒",message:"定时消息"}
const statusLabels={active:"运行中",paused:"已暂停",completed:"已完成",failed:"失败"}
function localDateTimeValue(date:Date){const pad=(value:number)=>String(value).padStart(2,"0");return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`}
function dateLabel(value:string|null){if(!value)return "—";const date=new Date(value);return Number.isNaN(date.getTime())?"时间未知":date.toLocaleString()}
function scheduleLabel(task:BotScheduledTask){
  if(task.schedule_type==="once")return "单次 · "+dateLabel(task.run_at)
  if(task.schedule_type==="daily")return "每天 "+task.local_time+" · "+task.timezone
  const days=task.weekdays.map(day=>weekdayOptions.find(item=>item.value===day)?.label??String(day)).join("、")
  return "每周 "+days+" "+task.local_time+" · "+task.timezone
}

export default function ScheduledTasksPage({botID}:{botID?:string}){
  const [tasks,setTasks]=useState<BotScheduledTask[]>([])
  const [groups,setGroups]=useState<TelegramGroup[]>([])
  const [loading,setLoading]=useState(true)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState("")
  const [groupID,setGroupID]=useState("")
  const [taskType,setTaskType]=useState<BotScheduledTaskInput["task_type"]>("announcement")
  const [title,setTitle]=useState("")
  const [message,setMessage]=useState("")
  const [scheduleType,setScheduleType]=useState<BotScheduledTaskInput["schedule_type"]>("once")
  const [runAt,setRunAt]=useState(()=>localDateTimeValue(new Date(Date.now()+10*60*1000)))
  const [localTime,setLocalTime]=useState("09:00")
  const [timezone,setTimezone]=useState(()=>Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC")
  const [weekdays,setWeekdays]=useState<number[]>([1,2,3,4,5])
  const [expandedTask,setExpandedTask]=useState<string|null>(null)
  const [runsByTask,setRunsByTask]=useState<Record<string,BotScheduledTaskRun[]>>({})
  const [runsLoading,setRunsLoading]=useState(false)
  const activeGroups=useMemo(()=>groups.filter(group=>group.bot_id===botID&&group.status==="active"),[groups,botID])
  const load=useCallback(async()=>{
    if(!botID){setLoading(false);return}
    setLoading(true);setError("")
    try{
      const [taskResult,groupResult]=await Promise.all([listBotScheduledTasks(botID),listGroups()])
      setTasks(taskResult.items);setGroups(groupResult.items)
      if(!groupID){const first=groupResult.items.find(group=>group.bot_id===botID&&group.status==="active");if(first)setGroupID(first.id)}
    }catch(err){setError(err instanceof Error?err.message:"读取定时任务失败")}
    finally{setLoading(false)}
  },[botID,groupID])
  useEffect(()=>{void load()},[load])
  function toggleWeekday(day:number){setWeekdays(current=>current.includes(day)?current.filter(value=>value!==day):[...current,day].sort((a,b)=>a-b))}
  async function handleCreate(){
    if(!botID||!groupID||title.trim().length<1||message.trim().length<1){setError("请选择目标群组，并填写任务标题和消息内容。");return}
    if(scheduleType==="weekly"&&weekdays.length===0){setError("每周任务至少选择一天。");return}
    if(scheduleType==="once"&&new Date(runAt).getTime()<=Date.now()+30000){setError("单次执行时间必须至少晚于当前时间 30 秒。");return}
    setSaving(true);setError("")
    const input:BotScheduledTaskInput={group_id:groupID,task_type:taskType,title:title.trim(),message:message.trim(),schedule_type:scheduleType,run_at:scheduleType==="once"?new Date(runAt).toISOString():"",local_time:scheduleType==="once"?"":localTime,timezone,weekdays:scheduleType==="weekly"?weekdays:[]}
    try{await createBotScheduledTask(botID,input);setTitle("");setMessage("");await load()}
    catch(err){setError(err instanceof Error?err.message:"创建定时任务失败")}
    finally{setSaving(false)}
  }
  async function handleStatus(task:BotScheduledTask,status:"active"|"paused"){
    if(!botID)return
    setError("")
    try{await setBotScheduledTaskStatus(botID,task.id,status);await load()}
    catch(err){setError(err instanceof Error?err.message:"更新任务状态失败")}
  }
  async function handleDelete(task:BotScheduledTask){
    if(!botID||!window.confirm("确定删除任务“"+task.title+"”及其执行记录吗？"))return
    setError("")
    try{await deleteBotScheduledTask(botID,task.id);if(expandedTask===task.id)setExpandedTask(null);await load()}
    catch(err){setError(err instanceof Error?err.message:"删除任务失败")}
  }
  async function handleRuns(task:BotScheduledTask){
    if(!botID)return
    if(expandedTask===task.id){setExpandedTask(null);return}
    setExpandedTask(task.id);setRunsLoading(true);setError("")
    try{const result=await listBotScheduledTaskRuns(botID,task.id);setRunsByTask(current=>({...current,[task.id]:result.items}))}
    catch(err){setError(err instanceof Error?err.message:"读取任务执行记录失败")}
    finally{setRunsLoading(false)}
  }
  if(!botID)return <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8"><div className="space-y-2"><Badge variant="secondary">Bot 自动化</Badge><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">定时任务</h1><p className="text-sm text-muted-foreground">定时任务必须绑定到具体 Bot 与群组。平台不提供跨 Bot 的共享任务配置。</p></div><Card><CardHeader><CardTitle className="text-base">选择机器人</CardTitle><CardDescription>打开机器人列表，选择需要配置自动化任务的 Bot。</CardDescription></CardHeader><CardContent><Button asChild><a href="/dashboard/bots">前往机器人管理</a></Button></CardContent></Card></main>
  return <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
    <div className="space-y-2"><Button asChild variant="ghost" size="sm" className="-ml-3"><a href={`/dashboard/bots/${botID}/settings`}><ArrowLeft className="mr-2 size-4"/>返回机器人设置</a></Button><div className="flex flex-wrap gap-2"><Badge variant="secondary">Bot 自动化</Badge><Badge variant="outline">当前 Bot 工作区</Badge><Badge variant="outline">文本消息调度第一阶段</Badge></div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">定时任务</h1><p className="max-w-3xl text-sm leading-6 text-muted-foreground">任务按当前 Bot 与群组隔离。支持单次、每日和每周发送公告/提醒/文本消息，使用 IANA 时区计算下一次执行时间。</p></div>
    {error&&<Card className="border-destructive/40"><CardContent className="p-4 text-sm text-destructive">{error}</CardContent></Card>}
    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <Card><CardHeader><div className="flex items-center gap-2"><Plus className="size-5 text-primary"/><CardTitle className="text-base">创建任务</CardTitle></div><CardDescription>当前第一阶段发送纯文本消息；图片/媒体、自动清理和规则动作仍未开放。</CardDescription></CardHeader><CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label>任务类型</Label><Select value={taskType} onValueChange={value=>setTaskType(value as BotScheduledTaskInput["task_type"])}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="announcement">定时公告</SelectItem><SelectItem value="reminder">消息提醒</SelectItem><SelectItem value="message">定时消息</SelectItem></SelectContent></Select></div><div className="space-y-2"><Label>目标群组</Label><Select value={groupID} onValueChange={setGroupID}><SelectTrigger><SelectValue placeholder="选择当前 Bot 的群组"/></SelectTrigger><SelectContent>{activeGroups.map(group=><SelectItem key={group.id} value={group.id}>{group.title}</SelectItem>)}</SelectContent></Select></div></div>
        <div className="space-y-2"><Label htmlFor="scheduled-task-title">任务标题</Label><Input id="scheduled-task-title" value={title} onChange={event=>setTitle(event.target.value)} maxLength={120} placeholder="例如：每日群公告"/></div>
        <div className="space-y-2"><Label htmlFor="scheduled-task-message">发送内容</Label><Textarea id="scheduled-task-message" value={message} onChange={event=>setMessage(event.target.value)} rows={4} maxLength={4000} placeholder="输入需要发送到目标群组的文本消息"/></div>
        <div className="space-y-2"><Label>重复计划</Label><Select value={scheduleType} onValueChange={value=>setScheduleType(value as BotScheduledTaskInput["schedule_type"])}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="once">单次执行</SelectItem><SelectItem value="daily">每天</SelectItem><SelectItem value="weekly">每周</SelectItem></SelectContent></Select></div>
        {scheduleType==="once"?<div className="space-y-2"><Label htmlFor="scheduled-task-run-at">执行时间（本地时区）</Label><Input id="scheduled-task-run-at" type="datetime-local" value={runAt} onChange={event=>setRunAt(event.target.value)}/></div>:<div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="scheduled-task-local-time">本地执行时间</Label><Input id="scheduled-task-local-time" type="time" value={localTime} onChange={event=>setLocalTime(event.target.value)}/></div><div className="space-y-2"><Label htmlFor="scheduled-task-timezone">IANA 时区</Label><Input id="scheduled-task-timezone" value={timezone} onChange={event=>setTimezone(event.target.value)} placeholder="Asia/Shanghai"/></div></div>}
        {scheduleType==="weekly"&&<div className="space-y-2"><Label>每周执行日</Label><div className="flex flex-wrap gap-2">{weekdayOptions.map(day=><Button key={day.value} type="button" size="sm" variant={weekdays.includes(day.value)?"default":"outline"} onClick={()=>toggleWeekday(day.value)}>{day.label}</Button>)}</div></div>}
        {scheduleType==="once"&&<p className="text-xs text-muted-foreground">时区：{timezone}（单次时间按浏览器本地时区转换为绝对时间保存）。</p>}
        <Button onClick={()=>void handleCreate()} disabled={saving||loading||activeGroups.length===0||!groupID||!title.trim()||!message.trim()}><CalendarClock className="mr-2 size-4"/>{saving?"正在创建…":"创建并启用任务"}</Button>
        {activeGroups.length===0&&!loading&&<p className="text-xs text-muted-foreground">当前 Bot 尚无可用群组，请先将 Bot 加入群组并完成发现。</p>}
      </CardContent></Card>
      <Card><CardHeader><div className="flex items-center gap-2"><ShieldCheck className="size-5 text-primary"/><CardTitle className="text-base">调度与失败恢复</CardTitle></div><CardDescription>执行器由每个 Bot 的独立 Poller worker 处理。</CardDescription></CardHeader><CardContent className="space-y-3 text-sm">
        <div className="rounded-lg border p-3"><p className="font-medium">时区与夏令时</p><p className="mt-1 text-xs leading-5 text-muted-foreground">每日/每周按 IANA 时区的墙上时间计算；遇到夏令时不存在的本地时间会跳过该次并等待下一次有效日期。</p></div>
        <div className="rounded-lg border p-3"><p className="font-medium">重试策略</p><p className="mt-1 text-xs leading-5 text-muted-foreground">发送失败最多尝试 3 次（首次 + 两次重试，间隔 1 分钟和 5 分钟）；周期任务最终失败后进入下一周期。</p></div>
        <div className="rounded-lg border p-3"><p className="font-medium">幂等与不确定结果</p><p className="mt-1 text-xs leading-5 text-muted-foreground">每个计划时点/尝试有唯一记录。Worker 租约过期且发送结果不确定时标记 unknown，不自动重发以避免重复消息。</p></div>
        <div className="rounded-lg border p-3"><p className="font-medium">资源隔离</p><p className="mt-1 text-xs leading-5 text-muted-foreground">创建和执行均校验 tenant、Bot、群组归属与启用状态；暂停/恢复/删除会写审计记录。</p></div>
      </CardContent></Card>
    </div>
    <Card><CardHeader><div className="flex items-center justify-between gap-3"><div><div className="flex items-center gap-2"><History className="size-5"/><CardTitle className="text-base">任务列表与执行记录</CardTitle></div><CardDescription>展示下一次执行、运行状态和最近执行结果。</CardDescription></div><Button type="button" variant="outline" size="sm" onClick={()=>void load()} disabled={loading}><RefreshCw className={`mr-2 size-4 ${loading?"animate-spin":""}`}/>刷新</Button></div></CardHeader><CardContent className="space-y-3">
      {loading?<p className="py-8 text-center text-sm text-muted-foreground">正在读取任务…</p>:tasks.length===0?<div className="rounded-lg border border-dashed p-10 text-center"><Clock3 className="mx-auto mb-3 size-8 text-muted-foreground"/><p className="font-medium">暂无定时任务</p><p className="mt-1 text-xs text-muted-foreground">创建任务后会显示下一次执行时间与运行历史。</p></div>:tasks.map(task=><div key={task.id} className="rounded-lg border p-4"><div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between"><div className="min-w-0 space-y-2"><div className="flex flex-wrap items-center gap-2"><span className="font-medium">{task.title}</span><Badge variant="outline">{taskTypeLabels[task.task_type]}</Badge><Badge variant={task.status==="active"?"default":task.status==="failed"?"destructive":"secondary"}>{statusLabels[task.status]}</Badge></div><p className="text-xs text-muted-foreground">{activeGroups.find(group=>group.id===task.group_id)?.title??"目标群组"} · {scheduleLabel(task)}</p><p className="whitespace-pre-wrap text-sm">{task.message}</p><p className="text-xs text-muted-foreground">下一次：{dateLabel(task.next_run_at)} · 上次执行：{dateLabel(task.last_run_at)} · 重试计数：{task.retry_count}</p></div><div className="flex shrink-0 flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={()=>void handleRuns(task)}><History className="mr-2 size-4"/>{expandedTask===task.id?"收起记录":"执行记录"}</Button>{(task.status==="active"||task.status==="paused"||task.status==="failed")&&<Button type="button" size="sm" variant="outline" onClick={()=>void handleStatus(task,task.status==="active"?"paused":"active")}>{task.status==="active"?<Pause className="mr-2 size-4"/>:<Play className="mr-2 size-4"/>}{task.status==="active"?"暂停":task.status==="failed"?"重新启用":"恢复"}</Button>}<Button type="button" size="sm" variant="destructive" onClick={()=>void handleDelete(task)}><Trash2 className="mr-2 size-4"/>删除</Button></div></div>
        {expandedTask===task.id&&<div className="mt-3 rounded-lg bg-muted/40 p-3"><p className="mb-2 text-xs font-medium">执行历史</p>{runsLoading?<p className="text-xs text-muted-foreground">正在读取…</p>:(runsByTask[task.id]??[]).length===0?<p className="text-xs text-muted-foreground">暂无执行记录</p>:<div className="space-y-2">{(runsByTask[task.id]??[]).map(run=><div key={run.id} className="flex flex-col gap-1 border-b pb-2 last:border-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap items-center gap-2"><Badge variant={run.status==="succeeded"?"default":run.status==="failed"?"destructive":"secondary"}>{run.status==="succeeded"?"成功":run.status==="failed"?"失败":run.status==="unknown"?"结果未知":"发送中"}</Badge><span className="text-xs">{dateLabel(run.scheduled_for)} · 第 {run.attempt} 次</span></div><p className="text-xs text-muted-foreground">{run.error_message||(run.telegram_message_id?"Telegram 消息 ID："+run.telegram_message_id:"—")}</p></div>)}</div>}</div>}
      </div>)}
    </CardContent></Card>
  </main>
}
