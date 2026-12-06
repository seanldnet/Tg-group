import { useCallback,useEffect,useRef,useState } from "react"
import { ClipboardList,RefreshCw,Search } from "lucide-react"
import { listTenantAuditLogs,type TenantAuditLog } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from "@/components/ui/card"
import { Table,TableBody,TableCell,TableHead,TableHeader,TableRow } from "@/components/ui/table"

const limit=25
function formatDate(value:string|null|undefined){if(!value)return "—";const date=new Date(value);return Number.isNaN(date.getTime())?"—":date.toLocaleString("zh-CN")}
export default function TenantAuditPage(){
 const [items,setItems]=useState<TenantAuditLog[]>([])
 const [search,setSearch]=useState("")
 const [appliedSearch,setAppliedSearch]=useState("")
 const [total,setTotal]=useState(0)
 const [offset,setOffset]=useState(0)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState("")
 const requestSequence=useRef(0)
 const load=useCallback(async(nextOffset=offset,nextSearch=appliedSearch)=>{const requestID=++requestSequence.current;setLoading(true);setError("");try{const result=await listTenantAuditLogs(nextSearch,limit,nextOffset);if(requestID!==requestSequence.current)return;setItems(result.items);setTotal(result.total);setOffset(nextOffset)}catch(cause){if(requestID!==requestSequence.current)return;setError(cause instanceof Error?cause.message:"读取业务审计记录失败")}finally{if(requestID===requestSequence.current)setLoading(false)}},[offset,appliedSearch])
 useEffect(()=>{void load(0,"");return()=>{requestSequence.current+=1}},[])
 async function submitSearch(){const value=search.trim();setAppliedSearch(value);await load(0,value)}
 return <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><Badge variant="secondary" className="mb-3">业务管理</Badge><h1 className="text-3xl font-semibold tracking-tight">操作审计</h1><p className="mt-2 text-sm text-muted-foreground">查询当前租户范围内的业务操作记录。记录由服务端生成，只读展示，不允许修改或删除。</p></div><Button variant="outline" onClick={()=>void load()} disabled={loading}><RefreshCw className={"mr-2 size-4 "+(loading?"animate-spin":"")}/>刷新</Button></div>
  {error&&<p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
  <Card><CardHeader><div className="flex items-center gap-3"><ClipboardList className="size-5 text-primary"/><div><CardTitle>审计记录</CardTitle><CardDescription>共 {total} 条记录，按发生时间倒序排列</CardDescription></div></div></CardHeader><CardContent className="space-y-4">
   <form className="flex flex-col gap-2 sm:flex-row" onSubmit={e=>{e.preventDefault();void submitSearch()}}><Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="搜索操作人、动作、资源类型或资源 ID"/><Button type="submit" disabled={loading}><Search className="mr-2 size-4"/>搜索</Button></form>
   {loading?<p className="py-10 text-center text-sm text-muted-foreground">正在读取审计记录…</p>:items.length===0&&error?<p className="py-10 text-center text-sm text-destructive">审计记录加载失败，请刷新重试。</p>:items.length===0?<p className="py-10 text-center text-sm text-muted-foreground">暂无符合条件的审计记录。</p>:
    <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>发生时间</TableHead><TableHead>操作人</TableHead><TableHead>动作</TableHead><TableHead>目标资源</TableHead><TableHead>来源 IP</TableHead><TableHead>元数据</TableHead></TableRow></TableHeader><TableBody>{items.map(item=><TableRow key={item.id}>
     <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(item.created_at)}</TableCell>
     <TableCell><div className="font-medium">{item.actor_display_name||"系统/已删除账号"}</div><div className="text-xs text-muted-foreground">{item.actor_email||"—"}</div></TableCell>
     <TableCell><Badge variant="outline">{item.action}</Badge></TableCell><TableCell><div>{item.resource_type||"—"}</div><div className="font-mono text-xs text-muted-foreground">{item.resource_id||"—"}</div></TableCell>
     <TableCell className="whitespace-nowrap font-mono text-xs">{item.ip_address||"—"}</TableCell><TableCell><pre className="max-w-[280px] whitespace-pre-wrap break-all text-[11px] text-muted-foreground">{JSON.stringify(item.metadata??{})}</pre></TableCell>
    </TableRow>)}</TableBody></Table></div>}
   <div className="flex items-center justify-between border-t pt-4 text-sm text-muted-foreground"><span>显示 {items.length?offset+1:0}–{offset+items.length} / {total}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={offset===0||loading} onClick={()=>void load(Math.max(0,offset-limit))}>上一页</Button><Button size="sm" variant="outline" disabled={offset+limit>=total||loading} onClick={()=>void load(offset+limit)}>下一页</Button></div></div>
  </CardContent></Card>
 </main>
}
