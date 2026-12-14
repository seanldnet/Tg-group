import {useCallback,useEffect,useRef,useState} from "react"
import {ArrowLeft,RefreshCw,Send} from "lucide-react"
import {listBotSponsorDeliveries,type BotSponsorDelivery} from "@/lib/api"
import {Badge} from "@/components/ui/badge"
import {Button} from "@/components/ui/button"
import {Card,CardContent,CardDescription,CardHeader,CardTitle} from "@/components/ui/card"
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from "@/components/ui/table"

function formatDate(value: string | null | undefined) {
 const date = value ? new Date(value) : null
 return date && !Number.isNaN(date.getTime()) ? date.toLocaleString() : "—"
}

const limit=20
export default function BotSponsorDeliveriesPage({botID,sponsorID,sponsorName}:{botID:string;sponsorID:string;sponsorName?:string}){
 const [items,setItems]=useState<BotSponsorDelivery[]>([])
 const [total,setTotal]=useState(0)
 const [offset,setOffset]=useState(0)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState("")
 const requestSequence=useRef(0)
 const load=useCallback(async(nextOffset=offset)=>{const requestID=++requestSequence.current;setLoading(true);setError("");try{const result=await listBotSponsorDeliveries(botID,sponsorID,limit,nextOffset);if(requestID!==requestSequence.current)return;setItems(result.items);setTotal(result.total);setOffset(nextOffset)}catch(cause){if(requestID===requestSequence.current)setError(cause instanceof Error?cause.message:"读取赞助商发送记录失败")}finally{if(requestID===requestSequence.current)setLoading(false)}},[botID,sponsorID,offset])
 useEffect(()=>{void load(0);return()=>{requestSequence.current+=1}},[botID,sponsorID])
 const triggerLabel=(value:string)=>value==="schedule"?"定时推送":value==="join"?"新成员入群":"群聊沉寂"
 return <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
  <div className="space-y-2"><Button asChild variant="ghost" size="sm" className="-ml-3"><a href={`/dashboard/bots/${botID}/settings`}><ArrowLeft className="mr-2 size-4"/>返回机器人设置</a></Button><div className="flex items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight">赞助商发送记录</h1><p className="mt-1 text-sm text-muted-foreground">{sponsorName||"当前赞助商"} · 最近发送尝试与执行结果</p></div><Button variant="outline" onClick={()=>void load()} disabled={loading}><RefreshCw className={"mr-2 size-4 "+(loading?"animate-spin":"")}/>刷新</Button></div></div>
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  <Card><CardHeader><div className="flex items-center gap-3"><Send className="size-5 text-primary"/><div><CardTitle>投放记录</CardTitle><CardDescription>共 {total} 条，按执行时间倒序排列</CardDescription></div></div></CardHeader><CardContent>
   {loading?<p className="py-10 text-center text-sm text-muted-foreground">正在读取发送记录…</p>:items.length===0&&error?<div className="flex flex-col items-center gap-3 py-10 text-center"><p className="text-sm text-destructive">发送记录读取失败。</p><Button variant="outline" onClick={()=>void load(0)}>重试</Button></div>:items.length===0?<p className="py-10 text-center text-sm text-muted-foreground">暂无发送记录。配置启用且满足触发条件后，记录会显示在这里。</p>:<div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>时间</TableHead><TableHead>群组</TableHead><TableHead>触发方式</TableHead><TableHead>执行状态</TableHead><TableHead>Telegram 消息 ID</TableHead><TableHead>错误详情</TableHead></TableRow></TableHeader><TableBody>{items.map(item=><TableRow key={item.id}><TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(item.created_at)}</TableCell><TableCell>{item.group_title||item.group_id}</TableCell><TableCell>{triggerLabel(item.trigger_type)}</TableCell><TableCell><Badge variant={item.status==="succeeded"?"default":item.status==="failed"?"destructive":"secondary"}>{item.status==="succeeded"?"发送成功":item.status==="failed"?"发送失败":item.status==="pending"?"处理中":"已跳过"}</Badge></TableCell><TableCell className="font-mono text-xs">{item.telegram_message_id??"—"}</TableCell><TableCell className="max-w-[280px] whitespace-pre-wrap break-all text-xs text-muted-foreground">{item.error_message||"—"}</TableCell></TableRow>)}</TableBody></Table></div>}
   <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm text-muted-foreground"><span>显示 {items.length?offset+1:0}–{offset+items.length} / {total}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={offset===0||loading} onClick={()=>void load(Math.max(0,offset-limit))}>上一页</Button><Button size="sm" variant="outline" disabled={offset+limit>=total||loading} onClick={()=>void load(offset+limit)}>下一页</Button></div></div>
  </CardContent></Card>
 </main>
}
