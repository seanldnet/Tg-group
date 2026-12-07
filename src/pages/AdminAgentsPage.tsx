import { useCallback, useEffect, useRef, useState } from "react"
import { Network, RefreshCw, Search } from "lucide-react"
import { listAdminAgents, type AdminAgent } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const limit = 25

function formatDate(value: string | null | undefined) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString()
}

export default function AdminAgentsPage() {
  const [items,setItems] = useState<AdminAgent[]>([])
  const [search,setSearch] = useState("")
  const [appliedSearch,setAppliedSearch] = useState("")
  const [total,setTotal] = useState(0)
  const [offset,setOffset] = useState(0)
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState("")
 const requestSequence=useRef(0)

  const load = useCallback(async (nextOffset = offset,nextSearch = appliedSearch) => {
    const requestID=++requestSequence.current
    setLoading(true);setError("")
    try {
      const result = await listAdminAgents(nextSearch,limit,nextOffset)
      if(requestID!==requestSequence.current)return
      setItems(result.items);setTotal(result.total);setOffset(nextOffset)
    } catch (cause) { if(requestID===requestSequence.current)setError(cause instanceof Error ? cause.message : "读取平台代理列表失败") }
    finally { if(requestID===requestSequence.current)setLoading(false) }
  },[offset,appliedSearch])

  useEffect(() => { void load(0,"");return()=>{requestSequence.current+=1} },[])
  async function submitSearch() { const value=search.trim();setAppliedSearch(value);await load(0,value) }

  return <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><Badge variant="secondary" className="mb-3">平台管理</Badge><h1 className="text-3xl font-semibold tracking-tight">平台代理管理</h1><p className="mt-2 text-sm text-muted-foreground">查看全站代理账号、等级和上下级关系。此页面为只读目录，不直接调整钱包余额或代理等级。</p></div>
      <Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={"mr-2 size-4 "+(loading?"animate-spin":"")}/>刷新</Button>
    </div>
    {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
    <Card>
      <CardHeader><div className="flex items-center gap-3"><Network className="size-5 text-primary"/><div><CardTitle>全站代理</CardTitle><CardDescription>共 {total} 个代理账号，按加入时间倒序排列</CardDescription></div></div></CardHeader>
      <CardContent className="space-y-4">
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={e => {e.preventDefault();void submitSearch()}}><Input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索邮箱、昵称、用户 ID、代理等级或上级邮箱"/><Button type="submit" disabled={loading}><Search className="mr-2 size-4"/>搜索</Button></form>
        {loading ? <p className="py-10 text-center text-sm text-muted-foreground">正在加载平台代理…</p> : items.length===0 && error ? <p className="py-10 text-center text-sm text-destructive">代理列表加载失败，请检查连接后刷新重试。</p> : items.length===0 ? <p className="py-10 text-center text-sm text-muted-foreground">没有找到符合条件的代理账号。</p> :
          <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>代理账号</TableHead><TableHead>等级</TableHead><TableHead>上级代理</TableHead><TableHead>直属下级</TableHead><TableHead>钱包余额</TableHead><TableHead>账号状态</TableHead><TableHead>加入时间</TableHead></TableRow></TableHeader><TableBody>{items.map(item => <TableRow key={item.user_id}>
            <TableCell><div className="font-medium">{item.display_name || "未设置昵称"}</div><div className="text-xs text-muted-foreground">{item.email}</div><div className="font-mono text-[10px] text-muted-foreground">{item.user_id}</div></TableCell>
            <TableCell><div className="font-medium">{item.level_name}</div><div className="text-xs text-muted-foreground">{item.level_code}</div></TableCell>
            <TableCell>{item.parent_email || <span className="text-muted-foreground">顶级代理</span>}</TableCell><TableCell>{item.direct_children}</TableCell>
            <TableCell className="whitespace-nowrap font-medium tabular-nums">{new Intl.NumberFormat("en-US").format(item.wallet_balance_usdt)} USDT</TableCell>
            <TableCell><Badge variant={item.status==="active"?"default":"destructive"}>{item.status==="active"?"正常":item.status}</Badge></TableCell>
            <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDate(item.created_at)}</TableCell>
          </TableRow>)}</TableBody></Table></div>}
        <div className="flex items-center justify-between border-t pt-4 text-sm text-muted-foreground"><span>显示 {items.length?offset+1:0}–{offset+items.length} / {total}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={offset===0||loading} onClick={() => void load(Math.max(0,offset-limit))}>上一页</Button><Button size="sm" variant="outline" disabled={offset+limit>=total||loading} onClick={() => void load(offset+limit)}>下一页</Button></div></div>
      </CardContent>
    </Card>
  </main>
}
