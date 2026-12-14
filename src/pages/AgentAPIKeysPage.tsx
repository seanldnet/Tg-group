import { useCallback, useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { KeyRound, LockKeyhole, RefreshCw, ShieldCheck, Trash2, Copy, ScrollText } from "lucide-react"
import { createAgentAPIKey, listAgentAPIKeys, listAgentAPIKeyUsage, revokeAgentAPIKey, rotateAgentAPIKey, type AgentAPIKey, type AgentAPIKeyUsage, type CreatedAgentAPIKey } from "@/lib/api"

const scopes = [
  { value: "profile:read", title: "代理资料查询", description: "读取当前代理账号和等级信息。" },
  { value: "team:read", title: "直属下级查询", description: "只读取允许访问的直属下级，不提供跨层级枚举。" },
]
function dateLabel(value: string | null) {
  if (!value) return "从未使用"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "时间未知" : date.toLocaleString()
}
export default function AgentAPIKeysPage() {
  const [items,setItems]=useState<AgentAPIKey[]>([])
  const [loading,setLoading]=useState(true)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState("")
  const [name,setName]=useState("")
  const [selectedScopes,setSelectedScopes]=useState<string[]>(["profile:read","team:read"])
  const [revealed,setRevealed]=useState<CreatedAgentAPIKey|null>(null)
  const [usageKey,setUsageKey]=useState<string|null>(null)
  const [usageByKey,setUsageByKey]=useState<Record<string,AgentAPIKeyUsage[]>>({})
  const [usageLoading,setUsageLoading]=useState(false)
  const load=useCallback(async()=>{setLoading(true);setError("");try{const result=await listAgentAPIKeys();setItems(result.items)}catch(err){setError(err instanceof Error?err.message:"读取 API 密钥失败")}finally{setLoading(false)}},[])
  useEffect(()=>{void load()},[load])
  function toggleScope(scope:string){setSelectedScopes(current=>current.includes(scope)?current.filter(item=>item!==scope):[...current,scope])}
  async function handleCreate(){if(name.trim().length<2||selectedScopes.length===0){setError("请输入至少 2 个字符的名称，并选择至少一个权限范围。");return}setSaving(true);setError("");try{const created=await createAgentAPIKey({name:name.trim(),scopes:selectedScopes});setRevealed(created);setName("");await load()}catch(err){setError(err instanceof Error?err.message:"创建 API 密钥失败")}finally{setSaving(false)}}
  async function handleRotate(item:AgentAPIKey){if(!window.confirm(`确定轮换“${item.name}”吗？旧密钥会在同一事务中立即撤销。`))return;setError("");try{setRevealed(await rotateAgentAPIKey(item.id));await load()}catch(err){setError(err instanceof Error?err.message:"轮换 API 密钥失败")}}
  async function handleRevoke(item:AgentAPIKey){if(!window.confirm(`确定撤销“${item.name}”吗？撤销后无法恢复。`))return;setError("");try{await revokeAgentAPIKey(item.id);if(revealed?.id===item.id)setRevealed(null);await load()}catch(err){setError(err instanceof Error?err.message:"撤销 API 密钥失败")}}
  async function handleUsage(item:AgentAPIKey){
    if(usageKey===item.id){setUsageKey(null);return}
    setUsageKey(item.id);setUsageLoading(true);setError("")
    try{const result=await listAgentAPIKeyUsage(item.id);setUsageByKey(current=>({...current,[item.id]:result.items}))}
    catch(err){setError(err instanceof Error?err.message:"读取调用记录失败")}
    finally{setUsageLoading(false)}
  }
  async function copySecret(){if(!revealed)return;try{await navigator.clipboard.writeText(revealed.secret)}catch{setError("复制失败，请手动复制一次性密钥。")}}
  return <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
    <div className="space-y-2"><div className="flex flex-wrap gap-2"><Badge variant="secondary">业务管理</Badge><Badge variant="outline">服务端密钥管理</Badge><Badge variant="outline">最小权限</Badge></div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">代理 API 密钥</h1><p className="max-w-3xl text-sm leading-6 text-muted-foreground">代理凭据已接入服务端创建、摘要存储、列表、轮换与撤销。明文仅在创建或轮换成功时展示一次。当前开放代理资料与直属团队查询两个外部端点，按密钥 scope 授权，并记录成功认证的请求。</p></div>
    {error&&<Card className="border-destructive/40"><CardContent className="p-4 text-sm text-destructive">{error}</CardContent></Card>}
    {revealed&&<Card className="border-primary/40"><CardHeader><CardTitle className="text-base">请立即保存新密钥</CardTitle><CardDescription>此明文只展示这一次。离开页面后无法再次读取，只能轮换生成新密钥。</CardDescription></CardHeader><CardContent className="flex flex-col gap-2 sm:flex-row"><Input readOnly value={revealed.secret} aria-label="一次性 API 密钥"/><Button type="button" variant="outline" onClick={()=>void copySecret()}><Copy className="mr-2 size-4"/>复制密钥</Button><Button type="button" variant="ghost" onClick={()=>setRevealed(null)}>我已保存</Button></CardContent></Card>}
    <div className="grid gap-4 lg:grid-cols-2">
      <Card><CardHeader><div className="flex items-center gap-2"><KeyRound className="size-5 text-primary"/><CardTitle className="text-base">创建 API 密钥</CardTitle></div><CardDescription>服务端生成高强度随机凭据；只保存 SHA-256 摘要，不保存明文。</CardDescription></CardHeader><CardContent className="space-y-4">
        <div className="space-y-2"><Label htmlFor="agent-api-key-name">密钥名称</Label><Input id="agent-api-key-name" value={name} onChange={event=>setName(event.target.value)} maxLength={80} placeholder="例如：自有 CRM 集成"/></div>
        <div className="space-y-3"><Label>权限范围</Label>{scopes.map(scope=><button type="button" key={scope.value} onClick={()=>toggleScope(scope.value)} className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors ${selectedScopes.includes(scope.value)?"border-primary bg-primary/5":"hover:bg-muted/50"}`}><span className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[10px] ${selectedScopes.includes(scope.value)?"border-primary bg-primary text-primary-foreground":"border-muted-foreground"}`}>{selectedScopes.includes(scope.value)?"✓":""}</span><span className="min-w-0"><span className="block text-sm font-medium">{scope.title}</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">{scope.description}</span><code className="mt-1 block text-[11px] text-muted-foreground">{scope.value}</code></span></button>)}</div>
        <Button onClick={()=>void handleCreate()} disabled={saving||loading||selectedScopes.length===0||name.trim().length<2}><KeyRound className="mr-2 size-4"/>{saving?"正在创建…":"创建并显示一次性密钥"}</Button>
      </CardContent></Card>
      <Card><CardHeader><div className="flex items-center gap-2"><ShieldCheck className="size-5 text-primary"/><CardTitle className="text-base">密钥安全策略</CardTitle></div><CardDescription>生命周期在服务端执行，不依赖浏览器本地草稿。</CardDescription></CardHeader><CardContent className="space-y-3 text-sm">
        <div className="rounded-lg border p-3"><p className="font-medium">摘要存储</p><p className="mt-1 text-xs leading-5 text-muted-foreground">数据库只保存 SHA-256 摘要和短前缀，无法从数据库还原密钥。</p></div>
        <div className="rounded-lg border p-3"><p className="font-medium">原子轮换</p><p className="mt-1 text-xs leading-5 text-muted-foreground">新密钥创建与旧密钥撤销在同一事务提交。</p></div>
        <div className="rounded-lg border p-3"><p className="font-medium">代理身份约束</p><p className="mt-1 text-xs leading-5 text-muted-foreground">只有有效代理可以创建、列出和管理自己的密钥；跨用户访问由服务端归属条件拒绝。</p></div>
        <div className="rounded-lg border p-3"><p className="font-medium">请求限流与调用记录</p><p className="mt-1 text-xs leading-5 text-muted-foreground">每把密钥每分钟最多 60 次成功认证请求；记录请求方法、路径和时间，可在密钥记录中查看。</p></div><div className="rounded-lg border p-3"><p className="font-medium">当前外部端点</p><p className="mt-1 text-xs leading-5 text-muted-foreground">GET /api/external/v1/agent/profile（profile:read）；GET /api/external/v1/agent/team（team:read）。客户与授权接口尚未开放。</p></div>
      </CardContent></Card>
    </div>
    <Card><CardHeader><div className="flex items-center justify-between gap-3"><div><div className="flex items-center gap-2"><ScrollText className="size-5"/><CardTitle className="text-base">密钥记录</CardTitle></div><CardDescription>仅展示前缀、权限、状态和使用时间，不会再次返回密钥明文。</CardDescription></div><Button type="button" variant="outline" size="sm" onClick={()=>void load()} disabled={loading}><RefreshCw className={`mr-2 size-4 ${loading?"animate-spin":""}`}/>刷新</Button></div></CardHeader><CardContent className="space-y-3">
      {loading?<p className="py-8 text-center text-sm text-muted-foreground">正在读取密钥记录…</p>:items.length===0?<div className="rounded-lg border border-dashed p-10 text-center"><LockKeyhole className="mx-auto mb-3 size-8 text-muted-foreground"/><p className="font-medium">尚无 API 密钥</p><p className="mt-1 text-xs text-muted-foreground">创建后将显示密钥前缀和授权范围。</p></div>:items.map(item=><div key={item.id} className="flex flex-col gap-3 rounded-lg border p-4 lg:flex-row lg:items-center lg:justify-between"><div className="min-w-0 space-y-2"><div className="flex flex-wrap items-center gap-2"><span className="font-medium">{item.name}</span><Badge variant={item.status==="active"?"default":"secondary"}>{item.status==="active"?"有效":"已撤销"}</Badge><code className="text-xs text-muted-foreground">{item.prefix}…</code></div><div className="flex flex-wrap gap-1">{item.scopes.map(scope=><Badge key={scope} variant="outline">{scope}</Badge>)}</div><p className="text-xs text-muted-foreground">创建：{dateLabel(item.created_at)} · 最近使用：{dateLabel(item.last_used_at)}{item.revoked_at?` · 撤销：${dateLabel(item.revoked_at)}`:""}</p></div>{item.status==="active"&&<div className="flex shrink-0 flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={()=>void handleUsage(item)}><ScrollText className="mr-2 size-4"/>{usageKey===item.id?"收起记录":"调用记录"}</Button><Button type="button" size="sm" variant="outline" onClick={()=>void handleRotate(item)}><RefreshCw className="mr-2 size-4"/>轮换</Button><Button type="button" size="sm" variant="destructive" onClick={()=>void handleRevoke(item)}><Trash2 className="mr-2 size-4"/>撤销</Button></div>}{usageKey===item.id&&<div className="mt-3 rounded-lg bg-muted/40 p-3"><p className="mb-2 text-xs font-medium">最近调用记录</p>{usageLoading?<p className="text-xs text-muted-foreground">正在读取…</p>:(usageByKey[item.id]??[]).length===0?<p className="text-xs text-muted-foreground">暂无调用记录</p>:<div className="space-y-2">{(usageByKey[item.id]??[]).map(log=><div key={log.id} className="flex flex-wrap items-center justify-between gap-2 text-xs"><span><Badge variant="outline">{log.method}</Badge> <code>{log.path}</code></span><span className="text-muted-foreground">{dateLabel(log.created_at)}</span></div>)}</div>}</div>}</div>)}
    </CardContent></Card>
  </main>
}
