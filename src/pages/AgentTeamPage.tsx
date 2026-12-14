import { useCallback, useEffect, useRef, useState } from "react"
import { Network, RefreshCw, Search, Users } from "lucide-react"
import { listAgentTeam, type AgentTeamMember } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const limit=20
function formatDate(value: string | null | undefined) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString()
}


export default function AgentTeamPage(){
 const [items,setItems]=useState<AgentTeamMember[]>([])
 const [search,setSearch]=useState("")
 const [appliedSearch,setAppliedSearch]=useState("")
 const [total,setTotal]=useState(0)
 const [offset,setOffset]=useState(0)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState("")
 const requestSequence=useRef(0)
 const load=useCallback(async(nextOffset=offset,nextSearch=appliedSearch)=>{
  const requestID=++requestSequence.current
  setLoading(true);setError("")
  try{const result=await listAgentTeam(nextSearch,limit,nextOffset);if(requestID!==requestSequence.current)return;setItems(result.items);setTotal(result.total);setOffset(nextOffset)}
  catch(cause){if(requestID===requestSequence.current)setError(cause instanceof Error?cause.message:"读取代理团队失败")}
  finally{if(requestID===requestSequence.current)setLoading(false)}
 },[offset,appliedSearch])
 useEffect(()=>{void load(0,"")},[])
 useEffect(()=>()=>{requestSequence.current+=1},[])
 async function submitSearch(){const value=search.trim();setAppliedSearch(value);await load(0,value)}
 return <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><Badge variant="secondary" className="mb-3">业务管理</Badge><h1 className="text-3xl font-semibold tracking-tight">代理团队</h1><p className="mt-2 text-sm text-muted-foreground">查看当前代理账号直接发展的下级代理。数据范围仅限直属下级，不包含其他代理的私有钱包和财务信息。</p></div><Button variant="outline" onClick={()=>void load()} disabled={loading}><RefreshCw className={"mr-2 size-4 "+(loading?"animate-spin":"")}/>刷新</Button></div>
  {error&&<p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
  <Card><CardHeader><div className="flex items-center gap-3"><Users className="size-5 text-primary"/><div><CardTitle>直属代理</CardTitle><CardDescription>共 {total} 位直属下级代理</CardDescription></div></div></CardHeader><CardContent className="space-y-4">
   <form className="flex flex-col gap-2 sm:flex-row" onSubmit={e=>{e.preventDefault();void submitSearch()}}><Input value={search} onChange={e=>setSearch(e.target.value)} placeholder="搜索邮箱、昵称、用户 ID 或代理等级"/><Button type="submit" disabled={loading}><Search className="mr-2 size-4"/>搜索</Button></form>
   {loading?<p className="py-10 text-center text-sm text-muted-foreground">正在读取团队成员…</p>:items.length===0&&error?<p className="py-10 text-center text-sm text-destructive">团队列表加载失败，请刷新重试。</p>:items.length===0?<div className="py-12 text-center"><Network className="mx-auto mb-3 size-8 text-muted-foreground/50"/><p className="text-sm text-muted-foreground">当前没有直属下级代理。</p></div>:
    <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>代理账号</TableHead><TableHead>代理等级</TableHead><TableHead>账号状态</TableHead><TableHead>代理状态</TableHead><TableHead>加入时间</TableHead></TableRow></TableHeader><TableBody>{items.map(item=><TableRow key={item.user_id}>
     <TableCell><div className="font-medium">{item.display_name||"未设置昵称"}</div><div className="text-xs text-muted-foreground">{item.email}</div></TableCell><TableCell>{item.level_name}</TableCell>
     <TableCell><Badge variant={item.account_status==="active"?"default":"destructive"}>{item.account_status==="active"?"正常":item.account_status}</Badge></TableCell><TableCell><Badge variant={item.agent_status==="active"?"secondary":"destructive"}>{item.agent_status==="active"?"正常":item.agent_status}</Badge></TableCell>
     <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(item.created_at)}</TableCell></TableRow>)}</TableBody></Table></div>}
   <div className="flex items-center justify-between border-t pt-4 text-sm text-muted-foreground"><span>显示 {items.length?offset+1:0}–{offset+items.length} / {total}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={offset===0||loading} onClick={()=>void load(Math.max(0,offset-limit))}>上一页</Button><Button size="sm" variant="outline" disabled={offset+limit>=total||loading} onClick={()=>void load(offset+limit)}>下一页</Button></div></div>
  </CardContent></Card>
 </main>
}
