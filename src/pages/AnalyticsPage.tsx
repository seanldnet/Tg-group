import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Activity, BarChart3, MessageSquare, RefreshCw, Users, UsersRound } from "lucide-react"
import { listGroupEvents, listGroups, type TelegramGroup, type TelegramGroupMessageEvent } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type GroupSample = { group: TelegramGroup; events: TelegramGroupMessageEvent[] }
function chunks<T>(items: T[], size: number) { const result:T[][]=[]; for(let i=0;i<items.length;i+=size) result.push(items.slice(i,i+size)); return result }
function formatDate(value:string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString() }

export default function AnalyticsPage() {
  const [groups,setGroups]=useState<TelegramGroup[]>([])
  const [samples,setSamples]=useState<GroupSample[]>([])
  const [period,setPeriod]=useState("7")
  const [loading,setLoading]=useState(true)
  const [refreshing,setRefreshing]=useState(false)
  const [error,setError]=useState("")
  const [partialFailures,setPartialFailures]=useState(0)
  const requestSequence=useRef(0)

  const refresh=useCallback(async(manual=false)=>{
    const requestID=++requestSequence.current
    setError("")
    if(manual)setRefreshing(true)
    try {
      const response=await listGroups()
      if(requestID!==requestSequence.current)return
      setGroups(response.items)
      const results:GroupSample[]=[]
      let failures=0
      for(const batch of chunks(response.items,5)){
        const settled=await Promise.allSettled(batch.map(async(group)=>({group,events:(await listGroupEvents(group.id,100)).items})))
        if(requestID!==requestSequence.current)return
        for(const result of settled){if(result.status==="fulfilled")results.push(result.value);else failures++}
        setSamples([...results])
      }
      if(requestID===requestSequence.current){setSamples(results);setPartialFailures(failures)}
    } catch(cause) {
      if(requestID===requestSequence.current)setError(cause instanceof Error?cause.message:"加载统计数据失败")
    } finally {
      if(requestID===requestSequence.current){setLoading(false);setRefreshing(false)}
    }
  },[])

  useEffect(()=>{void refresh();return()=>{requestSequence.current++}},[refresh])

  const filtered=useMemo(()=>{
    const cutoff=period==="all"?0:Date.now()-Number(period)*86400000
    return samples.map(({group,events})=>({group,events:events.filter(event=>new Date(event.received_at).getTime()>=cutoff)}))
  },[samples,period])
  const summary=useMemo(()=>{
    const events=filtered.flatMap(item=>item.events)
    return {eventCount:events.length,senders:new Set(events.map(event=>event.telegram_user_id).filter(id=>id>0)).size,
      activeGroups:new Set(events.map(event=>event.group_id)).size,textCount:events.filter(event=>event.message_type==="text").length}
  },[filtered])
  const typeCounts=useMemo(()=>{
    const counts=new Map<string,number>()
    for(const item of filtered)for(const event of item.events)counts.set(event.message_type,(counts.get(event.message_type)??0)+1)
    return [...counts.entries()].sort((a,b)=>b[1]-a[1])
  },[filtered])
  const topGroups=useMemo(()=>[...filtered].sort((a,b)=>b.events.length-a.events.length),[filtered])

  return <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div>
      <Badge variant="secondary" className="mb-3">运营数据</Badge><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">数据统计</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">基于当前租户已登记群组及消息事件的实时采样统计。每个群组最多读取最近 100 条消息，不代表完整历史总量。</p>
    </div><div className="flex flex-wrap items-center gap-2">
      <Select value={period} onValueChange={setPeriod}><SelectTrigger className="w-[150px]" aria-label="统计时间范围"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="7">最近 7 天</SelectItem><SelectItem value="30">最近 30 天</SelectItem><SelectItem value="all">当前采样全部</SelectItem></SelectContent></Select>
      <Button variant="outline" onClick={()=>void refresh(true)} disabled={refreshing}><RefreshCw className={`mr-2 size-4 ${refreshing?"animate-spin":""}`}/>刷新数据</Button>
    </div></div>
    {error&&<p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
    {partialFailures>0&&<p role="status" className="rounded-lg border px-4 py-3 text-sm text-muted-foreground">{partialFailures} 个群组的消息数据读取失败，汇总仅包含成功读取的群组。</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[
        {label:"已登记群组",value:groups.length,icon:UsersRound},
        {label:"采样消息数",value:summary.eventCount,icon:MessageSquare},
        {label:"采样发言人数",value:summary.senders,icon:Users},
        {label:"有消息的群组",value:summary.activeGroups,icon:Activity},
      ].map(item=><Card key={item.label}><CardContent className="flex items-center gap-4 p-5"><div className="rounded-xl bg-primary/10 p-3 text-primary"><item.icon className="size-5"/></div><div><p className="text-xs text-muted-foreground">{item.label}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{loading?"…":item.value}</p></div></CardContent></Card>)}
    </div>
    <div className="grid gap-4 xl:grid-cols-2">
      <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><BarChart3 className="size-4"/>群组消息分布</CardTitle><CardDescription>所选时间范围内成功读取的消息事件计数</CardDescription></CardHeader><CardContent>
        {loading?<p className="py-8 text-center text-sm text-muted-foreground">正在加载统计数据…</p>:error&&groups.length===0?<div className="flex flex-col items-center gap-3 py-8 text-center"><p className="text-sm text-muted-foreground">统计数据暂时无法读取。</p><Button variant="outline" onClick={()=>void refresh(true)} disabled={refreshing}>重试</Button></div>:topGroups.length===0?<p className="py-8 text-center text-sm text-muted-foreground">暂无可统计的群组消息。</p>:
        <div className="space-y-4">{topGroups.slice(0,8).map(({group,events})=>{const maximum=Math.max(1,topGroups[0]?.events.length??1);return <div key={group.id} className="space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-sm"><span className="truncate font-medium">{group.title||group.username||group.telegram_chat_id}</span><span className="shrink-0 tabular-nums text-muted-foreground">{events.length}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width:`${events.length/maximum*100}%`}}/></div>
        </div>})}</div>}
      </CardContent></Card>
      <Card><CardHeader><CardTitle className="text-base">消息类型</CardTitle><CardDescription>消息事件类型分布；文字消息数 {loading?"…":summary.textCount}</CardDescription></CardHeader><CardContent>
        {loading?<p className="py-8 text-center text-sm text-muted-foreground">正在加载统计数据…</p>:typeCounts.length===0?<p className="py-8 text-center text-sm text-muted-foreground">暂无消息类型数据。</p>:
        <div className="space-y-3">{typeCounts.map(([type,count])=><div key={type} className="flex items-center justify-between border-b pb-2 text-sm last:border-0"><span>{type||"未知类型"}</span><Badge variant="secondary">{count}</Badge></div>)}</div>}
      </CardContent></Card>
    </div>
    <Card><CardHeader><CardTitle className="text-base">群组统计明细</CardTitle><CardDescription>每个群组最多统计最新 100 条已采集消息；未采集事件、进退群历史及规则执行量不在本页推算。</CardDescription></CardHeader><CardContent>
      {loading?<p className="py-8 text-center text-sm text-muted-foreground">正在加载群组明细…</p>:filtered.length===0?<p className="py-8 text-center text-sm text-muted-foreground">当前账号暂无已登记群组。</p>:
      <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>群组</TableHead><TableHead>状态</TableHead><TableHead>采样消息</TableHead><TableHead>采样发言人数</TableHead><TableHead>最近采集时间</TableHead></TableRow></TableHeader><TableBody>
        {topGroups.map(({group,events})=><TableRow key={group.id}><TableCell><div className="font-medium">{group.title||"未命名群组"}</div><div className="text-xs text-muted-foreground">{group.username?`@${group.username}`:group.telegram_chat_id}</div></TableCell>
          <TableCell><Badge variant={group.status==="active"?"default":"secondary"}>{group.status==="active"?"正常":group.status==="left"?"已离开":"已移除"}</Badge></TableCell>
          <TableCell className="tabular-nums">{events.length}</TableCell><TableCell className="tabular-nums">{new Set(events.map(event=>event.telegram_user_id).filter(id=>id>0)).size}</TableCell>
          <TableCell className="text-xs text-muted-foreground">{events[0]?formatDate(events[0].received_at):"暂无采样消息"}</TableCell></TableRow>)}
      </TableBody></Table></div>}
    </CardContent></Card>
    <p className="text-xs leading-5 text-muted-foreground">统计说明：当前 API 只提供每群组最近 100 条消息事件，因此本页为采样快照，不提供全量历史趋势、成员进退群趋势或处罚成功率。后续需补充按时间范围聚合的后端统计接口。</p>
  </main>
}
