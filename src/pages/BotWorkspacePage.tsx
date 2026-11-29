import { useCallback,useEffect,useState } from "react"
import { ArrowLeft,Bot,BrainCircuit,CheckCircle2,Loader2,RefreshCw,Save,ShieldCheck,Users } from "lucide-react"
import { Link } from "react-router-dom"
import { botAIProviders,getBotAIConfig,listBotAIModels,listBots,listGroups,saveBotAIConfig,type BotAIConfig,type BotAIModel,type TelegramBot,type TelegramGroup } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from "@/components/ui/select"

export default function BotWorkspacePage({botID}:{botID:string}){
 const [bot,setBot]=useState<TelegramBot|null>(null)
 const [groups,setGroups]=useState<TelegramGroup[]>([])
 const [config,setConfig]=useState<BotAIConfig|null>(null)
 const [provider,setProvider]=useState<string>("openai")
 const [model,setModel]=useState("")
 const [apiKey,setApiKey]=useState("")
 const [enabled,setEnabled]=useState(false)
 const [models,setModels]=useState<BotAIModel[]>([])
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [loadingModels,setLoadingModels]=useState(false)
 const [error,setError]=useState("")
 const [notice,setNotice]=useState("")
 const load=useCallback(async()=>{
  setLoading(true);setError("")
  try{
   const [botsResponse,groupsResponse,aiConfig]=await Promise.all([listBots(),listGroups(),getBotAIConfig(botID)])
   const current=botsResponse.items.find(item=>item.id===botID)
   if(!current)throw new Error("当前机器人不存在或无权访问")
   setBot(current);setGroups(groupsResponse.items.filter(group=>group.bot_id===botID))
   setConfig(aiConfig);setProvider(aiConfig.provider||"openai");setModel(aiConfig.model||"");setEnabled(aiConfig.enabled)
  }catch(cause){setError(cause instanceof Error?cause.message:"读取机器人设置失败")}
  finally{setLoading(false)}
 },[botID])
 useEffect(()=>{void load()},[load])
 async function fetchModels(){
  setLoadingModels(true);setError("");setNotice("")
  try{
   if(apiKey.trim()){
    const saved=await saveBotAIConfig(botID,{provider,model,api_key:apiKey.trim(),enabled:false})
    setConfig(saved);setApiKey("")
   }else if(!config?.key_configured){throw new Error("请先输入当前机器人的 AI API Key")}
   const result=await listBotAIModels(botID);setModels(result.items)
   setNotice(`已从服务商获取 ${result.items.length} 个模型`)
  }catch(cause){setError(cause instanceof Error?cause.message:"获取模型列表失败")}
  finally{setLoadingModels(false)}
 }
 async function save(){
  setSaving(true);setError("");setNotice("")
  try{
   const saved=await saveBotAIConfig(botID,{provider,model,api_key:apiKey.trim()||undefined,enabled})
   setConfig(saved);setApiKey("");setNotice("当前机器人的 AI 配置已加密保存")
  }catch(cause){setError(cause instanceof Error?cause.message:"保存 AI 配置失败")}
  finally{setSaving(false)}
 }
 return <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
  <div className="flex flex-wrap items-center justify-between gap-3">
   <div className="space-y-2"><Button asChild variant="ghost" size="sm" className="-ml-3"><Link to="/dashboard/bots"><ArrowLeft className="mr-2 size-4"/>返回机器人列表</Link></Button><div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Bot className="size-6"/></span><div><h1 className="text-2xl font-semibold tracking-tight">{bot?.first_name||"机器人设置"}</h1><p className="text-sm text-muted-foreground">{bot?.username?`@${bot.username}`:""} · 机器人独立设置工作区</p></div></div></div>
   <Badge variant={bot?.status==="active"?"default":"secondary"}>{bot?.status==="active"?"运行中":"已停用"}</Badge>
  </div>
  {error&&<p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
  {notice&&<p role="status" className="rounded-lg border border-border px-4 py-3 text-sm">{notice}</p>}
  {loading?<p className="py-12 text-center text-sm text-muted-foreground">正在读取机器人设置…</p>:bot&&<>
   <Card><CardHeader><div className="flex items-center gap-3"><BrainCircuit className="size-5 text-primary"/><div><CardTitle>AI 服务</CardTitle><CardDescription>API 密钥、模型和启用状态只属于当前机器人，不与其他机器人共享。</CardDescription></div></div></CardHeader><CardContent className="space-y-5">
    <div className="grid gap-4 md:grid-cols-2">
     <div className="space-y-2"><Label>AI 服务商</Label><Select value={provider} onValueChange={value=>{setProvider(value);setModels([]);setModel("")}}><SelectTrigger><SelectValue placeholder="选择服务商"/></SelectTrigger><SelectContent>{botAIProviders.map(item=><SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select></div>
     <div className="space-y-2"><Label htmlFor="bot-ai-key">API Key</Label><Input id="bot-ai-key" type="password" autoComplete="new-password" value={apiKey} onChange={e=>setApiKey(e.target.value)} placeholder={config?.key_configured?"已安全保存（不会回显），留空则沿用原密钥":"输入当前机器人的服务商 API Key"}/><p className="text-xs text-muted-foreground">密钥由服务端 AES-256-GCM 加密保存，切换机器人不会复用此密钥。</p></div>
    </div>
    <div className="flex flex-wrap items-center gap-2"><Button type="button" variant="outline" onClick={()=>void fetchModels()} disabled={loadingModels||saving||(!apiKey.trim()&&!config?.key_configured)}>{loadingModels?<Loader2 className="mr-2 size-4 animate-spin"/>:<RefreshCw className="mr-2 size-4"/>}自动获取模型</Button>{config?.key_configured&&<Badge variant="secondary"><ShieldCheck className="mr-1 size-3"/>密钥已配置</Badge>}</div>
    <div className="space-y-2"><Label>模型</Label><Select value={model} onValueChange={setModel} disabled={models.length===0}><SelectTrigger><SelectValue placeholder={models.length?"选择模型":"先获取服务商模型列表"}/></SelectTrigger><SelectContent>{models.map(item=><SelectItem key={item.id} value={item.id}>{item.id}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">模型列表实时读取服务商 /models 接口，不使用伪造的本地模型目录。</p></div>
    <label className="flex items-center gap-3 rounded-lg border p-3 text-sm"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)} className="size-4 accent-primary"/><span><span className="font-medium">启用当前机器人的 AI 服务</span><span className="mt-1 block text-xs text-muted-foreground">启用前必须保存有效密钥并选择模型。</span></span></label>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"><span className="text-xs text-muted-foreground">{config?.updated_at?`最近更新：${new Date(config.updated_at).toLocaleString()}`:"尚未保存 AI 配置"}</span><Button onClick={()=>void save()} disabled={saving||!provider||(enabled&&!model)}>{saving?<Loader2 className="mr-2 size-4 animate-spin"/>:<Save className="mr-2 size-4"/>}保存机器人 AI 设置</Button></div>
   </CardContent></Card>
   <Card><CardHeader><div className="flex items-center gap-3"><Users className="size-5 text-primary"/><div><CardTitle>此机器人管理的群组</CardTitle><CardDescription>群规、成员、事件等运行配置以当前机器人所管理的群组为边界。</CardDescription></div></div></CardHeader><CardContent>{groups.length===0?<p className="py-6 text-center text-sm text-muted-foreground">此机器人尚未发现群组。将机器人添加到 Telegram 群组并授予所需权限后，后台会自动发现。</p>:<div className="space-y-3">{groups.map(group=><div key={group.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="font-medium">{group.title||group.username||group.telegram_chat_id}</p><p className="text-xs text-muted-foreground">{group.chat_type} · {group.status}</p></div><Button asChild size="sm" variant="outline"><Link to={`/dashboard/groups/${group.id}/rules`}>管理群规</Link></Button></div>)}</div>}</CardContent></Card>
   <Card><CardHeader><CardTitle>其他机器人功能</CardTitle><CardDescription>以下能力将继续统一接入当前机器人工作区，配置均按机器人或其所属群组隔离。</CardDescription></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    <div className="rounded-lg border p-4"><p className="font-medium">群管与安全规则</p><p className="mt-1 text-xs text-muted-foreground">群规、成员管理、入群验证、警告处罚与事件记录。现有群组规则继续按群组独立保存。</p><Badge className="mt-3" variant="secondary">已有部分能力</Badge></div>
    <div className="rounded-lg border p-4"><p className="font-medium">自动问答</p><p className="mt-1 text-xs text-muted-foreground">问答规则与知识内容按机器人/群组隔离，不跨机器人共用。</p><Badge className="mt-3" variant="outline">待接入工作区</Badge></div>
    <div className="rounded-lg border p-4"><p className="font-medium">赞助商</p><p className="mt-1 text-xs text-muted-foreground">管理该机器人的赞助内容与展示触发条件。</p><Badge className="mt-3" variant="outline">待开发</Badge></div>
    <div className="rounded-lg border p-4"><p className="font-medium">自动化任务</p><p className="mt-1 text-xs text-muted-foreground">按机器人配置定时发布、提醒和周期任务。</p><Badge className="mt-3" variant="outline">待开发</Badge></div>
    <div className="rounded-lg border p-4"><p className="font-medium">消息与 AI 处理</p><p className="mt-1 text-xs text-muted-foreground">审核、自动回复等能力使用当前机器人的 AI 服务配置。</p><Badge className="mt-3" variant="outline">待开发</Badge></div>
   </CardContent></Card>
  </>}
 </main>
}
