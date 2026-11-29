import { useCallback,useEffect,useState } from "react"
import { ArrowLeft,Bot,BrainCircuit,Loader2,RefreshCw,Save,ShieldCheck,Users } from "lucide-react"
import { botAIProviders,createBotSponsor,createBotTask,deleteBotSponsor,deleteBotTask,getBotAIConfig,listBotAIModels,listBotSponsors,listBotTasks,listBots,listGroups,saveBotAIConfig,updateBotSponsor,updateBotTask,type BotAIConfig,type BotAIModel,type BotSponsor,type BotSponsorInput,type BotTask,type BotTaskInput,type TelegramBot,type TelegramGroup } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

const emptyTask=():BotTaskInput=>({group_id:"",name:"",task_type:"scheduled_message",message_text:"",interval_minutes:1440,enabled:true})
const emptySponsor=():BotSponsorInput=>({group_id:"",name:"",content:"",media_url:"",button_text:"",button_url:"",enabled:true,trigger_schedule:false,interval_minutes:1440,trigger_on_join:true,trigger_on_idle:false,idle_minutes:60,cooldown_minutes:60,priority:100})

export default function BotWorkspacePage({botID}:{botID:string}){
 const [bot,setBot]=useState<TelegramBot|null>(null)
 const [groups,setGroups]=useState<TelegramGroup[]>([])
 const [config,setConfig]=useState<BotAIConfig|null>(null)
 const [sponsors,setSponsors]=useState<BotSponsor[]>([])
 const [tasks,setTasks]=useState<BotTask[]>([])
 const [taskDraft,setTaskDraft]=useState<BotTaskInput>(emptyTask())
 const [editingTaskID,setEditingTaskID]=useState("")
 const [savingTask,setSavingTask]=useState(false)
 const [sponsorDraft,setSponsorDraft]=useState<BotSponsorInput>(emptySponsor())
 const [editingSponsorID,setEditingSponsorID]=useState("")
 const [savingSponsor,setSavingSponsor]=useState(false)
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
   const [botsResponse,groupsResponse,aiConfig,sponsorResponse,taskResponse]=await Promise.all([listBots(),listGroups(),getBotAIConfig(botID),listBotSponsors(botID),listBotTasks(botID)])
   const current=botsResponse.items.find(item=>item.id===botID)
   if(!current)throw new Error("当前机器人不存在或无权访问")
   setBot(current);setGroups(groupsResponse.items.filter(group=>group.bot_id===botID))
   setSponsors(sponsorResponse.items);setTasks(taskResponse.items);setConfig(aiConfig);setProvider(aiConfig.provider||"openai");setModel(aiConfig.model||"");setEnabled(aiConfig.enabled);if(aiConfig.key_configured){try{const available=await listBotAIModels(botID);setModels(available.items)}catch{setModels([])}}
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
 async function saveSponsor(){
  setSavingSponsor(true);setError("");setNotice("")
  try{
   if(editingSponsorID){await updateBotSponsor(botID,editingSponsorID,sponsorDraft);setNotice("赞助商配置已更新")}
   else{await createBotSponsor(botID,sponsorDraft);setNotice("赞助商配置已创建")}
   setSponsorDraft(emptySponsor());setEditingSponsorID("");const result=await listBotSponsors(botID);setSponsors(result.items)
  }catch(cause){setError(cause instanceof Error?cause.message:"保存赞助商配置失败")}
  finally{setSavingSponsor(false)}
 }
 async function removeSponsor(id:string){
  if(!window.confirm("确定删除这条赞助商配置吗？"))return
  setSavingSponsor(true);setError("")
  try{await deleteBotSponsor(botID,id);setSponsors(current=>current.filter(item=>item.id!==id));if(editingSponsorID===id){setEditingSponsorID("");setSponsorDraft(emptySponsor())}setNotice("赞助商配置已删除")}
  catch(cause){setError(cause instanceof Error?cause.message:"删除赞助商配置失败")}
  finally{setSavingSponsor(false)}
 }
 function editSponsor(item:BotSponsor){
  setEditingSponsorID(item.id);setSponsorDraft({group_id:item.group_id||"",name:item.name,content:item.content,media_url:item.media_url,button_text:item.button_text,button_url:item.button_url,enabled:item.enabled,trigger_schedule:item.trigger_schedule,interval_minutes:item.interval_minutes,trigger_on_join:item.trigger_on_join,trigger_on_idle:item.trigger_on_idle,idle_minutes:item.idle_minutes,cooldown_minutes:item.cooldown_minutes,priority:item.priority})
 }
 async function saveTask(){
  setSavingTask(true);setError("");setNotice("")
  try{
   if(editingTaskID){await updateBotTask(botID,editingTaskID,taskDraft);setNotice("定时任务已更新")}
   else{await createBotTask(botID,taskDraft);setNotice("定时任务已创建")}
   setEditingTaskID("");setTaskDraft(emptyTask());const result=await listBotTasks(botID);setTasks(result.items)
  }catch(cause){setError(cause instanceof Error?cause.message:"保存定时任务失败")}
  finally{setSavingTask(false)}
 }
 async function removeTask(id:string){
  if(!window.confirm("确定删除这项定时任务吗？"))return
  setSavingTask(true);setError("")
  try{await deleteBotTask(botID,id);setTasks(current=>current.filter(item=>item.id!==id));if(editingTaskID===id){setEditingTaskID("");setTaskDraft(emptyTask())}setNotice("定时任务已删除")}
  catch(cause){setError(cause instanceof Error?cause.message:"删除定时任务失败")}
  finally{setSavingTask(false)}
 }
 function editTask(item:BotTask){
  setEditingTaskID(item.id);setTaskDraft({group_id:item.group_id||"",name:item.name,task_type:item.task_type,message_text:item.message_text,interval_minutes:item.interval_minutes,enabled:item.enabled})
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
   <div className="space-y-2"><Button asChild variant="ghost" size="sm" className="-ml-3"><a href="/dashboard/bots"><ArrowLeft className="mr-2 size-4"/>返回机器人列表</a></Button><div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Bot className="size-6"/></span><div><h1 className="text-2xl font-semibold tracking-tight">{bot?.first_name||"机器人设置"}</h1><p className="text-sm text-muted-foreground">{bot?.username?`@${bot.username}`:""} · 机器人独立设置工作区</p></div></div></div>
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
   <Card><CardHeader><div className="flex items-center gap-3"><Bot className="size-5 text-primary"/><div><CardTitle>机器人赞助商</CardTitle><CardDescription>赞助商内容属于当前机器人，可限定到它管理的群组，并配置定时、新成员入群或群聊沉寂触发条件。</CardDescription></div></div></CardHeader><CardContent className="space-y-5">
    <div className="space-y-3"><div className="grid gap-3 md:grid-cols-2"><div className="space-y-2"><Label>赞助商名称</Label><Input value={sponsorDraft.name} onChange={e=>setSponsorDraft(v=>({...v,name:e.target.value}))} placeholder="例如：品牌名称"/></div><div className="space-y-2"><Label>展示群组</Label><Select value={sponsorDraft.group_id||"all"} onValueChange={v=>setSponsorDraft(s=>({...s,group_id:v==="all"?"":v}))}><SelectTrigger><SelectValue placeholder="选择群组范围"/></SelectTrigger><SelectContent><SelectItem value="all">此机器人全部群组</SelectItem>{groups.map(group=><SelectItem key={group.id} value={group.id}>{group.title||group.username||group.telegram_chat_id}</SelectItem>)}</SelectContent></Select></div></div>
     <div className="space-y-2"><Label>赞助内容</Label><Textarea value={sponsorDraft.content} onChange={e=>setSponsorDraft(v=>({...v,content:e.target.value}))} rows={4} placeholder="填写要发送到 Telegram 群组的赞助商介绍"/></div>
     <div className="grid gap-3 md:grid-cols-3"><div className="space-y-2"><Label>图片链接（可选）</Label><Input value={sponsorDraft.media_url} onChange={e=>setSponsorDraft(v=>({...v,media_url:e.target.value}))} placeholder="https://…"/></div><div className="space-y-2"><Label>按钮文案（可选）</Label><Input value={sponsorDraft.button_text} onChange={e=>setSponsorDraft(v=>({...v,button_text:e.target.value}))} placeholder="了解更多"/></div><div className="space-y-2"><Label>按钮链接（可选）</Label><Input value={sponsorDraft.button_url} onChange={e=>setSponsorDraft(v=>({...v,button_url:e.target.value}))} placeholder="https://…"/></div></div>
     <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sponsorDraft.trigger_schedule} onChange={e=>setSponsorDraft(v=>({...v,trigger_schedule:e.target.checked}))} className="size-4 accent-primary"/>定时推送</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sponsorDraft.trigger_on_join} onChange={e=>setSponsorDraft(v=>({...v,trigger_on_join:e.target.checked}))} className="size-4 accent-primary"/>新成员入群</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sponsorDraft.trigger_on_idle} onChange={e=>setSponsorDraft(v=>({...v,trigger_on_idle:e.target.checked}))} className="size-4 accent-primary"/>群聊沉寂后</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sponsorDraft.enabled} onChange={e=>setSponsorDraft(v=>({...v,enabled:e.target.checked}))} className="size-4 accent-primary"/>启用配置</label></div>
     <div className="grid gap-3 sm:grid-cols-3">{sponsorDraft.trigger_schedule&&<div className="space-y-1"><Label>推送间隔（分钟）</Label><Input type="number" min={60} max={10080} value={sponsorDraft.interval_minutes} onChange={e=>setSponsorDraft(v=>({...v,interval_minutes:Number(e.target.value)}))}/></div>}{sponsorDraft.trigger_on_idle&&<div className="space-y-1"><Label>沉寂分钟数</Label><Input type="number" min={5} max={10080} value={sponsorDraft.idle_minutes} onChange={e=>setSponsorDraft(v=>({...v,idle_minutes:Number(e.target.value)}))}/></div>}<div className="space-y-1"><Label>触发冷却（分钟）</Label><Input type="number" min={1} max={10080} value={sponsorDraft.cooldown_minutes} onChange={e=>setSponsorDraft(v=>({...v,cooldown_minutes:Number(e.target.value)}))}/></div></div>
     <div className="flex flex-wrap gap-2"><Button onClick={()=>void saveSponsor()} disabled={savingSponsor||!sponsorDraft.name.trim()||!sponsorDraft.content.trim()||(!sponsorDraft.trigger_schedule&&!sponsorDraft.trigger_on_join&&!sponsorDraft.trigger_on_idle)}>{savingSponsor?<Loader2 className="mr-2 size-4 animate-spin"/>:<Save className="mr-2 size-4"/>}{editingSponsorID?"保存修改":"添加赞助商"}</Button>{editingSponsorID&&<Button variant="outline" onClick={()=>{setEditingSponsorID("");setSponsorDraft(emptySponsor())}} disabled={savingSponsor}>取消编辑</Button>}</div>
    </div>
    <div className="space-y-3 border-t pt-4"><div className="font-medium">已配置赞助商（{sponsors.length}）</div>{sponsors.length===0?<p className="py-5 text-center text-sm text-muted-foreground">当前机器人还没有赞助商配置。</p>:sponsors.map(item=><div key={item.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-medium">{item.name}</span><Badge variant={item.enabled?"default":"secondary"}>{item.enabled?"已启用":"已停用"}</Badge></div><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.content}</p><p className="mt-2 text-xs text-muted-foreground">{[item.trigger_schedule?"定时":null,item.trigger_on_join?"新成员入群":null,item.trigger_on_idle?"群聊沉寂":null].filter(Boolean).join(" · ")} · 冷却 {item.cooldown_minutes} 分钟</p></div><div className="flex flex-wrap gap-2"><Button asChild size="sm" variant="outline"><a href={`/dashboard/bots/${botID}/sponsors/${item.id}/deliveries`}>发送记录</a></Button><Button size="sm" variant="outline" onClick={()=>editSponsor(item)} disabled={savingSponsor}>编辑</Button><Button size="sm" variant="destructive" onClick={()=>void removeSponsor(item.id)} disabled={savingSponsor}>删除</Button></div></div>)}</div>
    <p className="text-xs text-muted-foreground">赞助商配置按机器人隔离；满足触发条件后由该机器人的 Telegram worker 执行发送，具体结果可在发送记录中查看。</p>
   </CardContent></Card>
   <Card><CardHeader><div className="flex items-center gap-3"><RefreshCw className="size-5 text-primary"/><div><CardTitle>自动化与定时任务</CardTitle><CardDescription>为当前机器人创建周期性群公告，可投放到该机器人管理的全部群组或指定群组。</CardDescription></div></div></CardHeader><CardContent className="space-y-5">
    <div className="grid gap-3 md:grid-cols-2"><div className="space-y-2"><Label>任务名称</Label><Input value={taskDraft.name} onChange={e=>setTaskDraft(v=>({...v,name:e.target.value}))} placeholder="例如：每日群公告"/></div><div className="space-y-2"><Label>执行群组</Label><Select value={taskDraft.group_id||"all"} onValueChange={v=>setTaskDraft(s=>({...s,group_id:v==="all"?"":v}))}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">此机器人全部群组</SelectItem>{groups.map(group=><SelectItem key={group.id} value={group.id}>{group.title||group.username||group.telegram_chat_id}</SelectItem>)}</SelectContent></Select></div></div>
    <div className="space-y-2"><Label>公告内容</Label><Textarea rows={4} value={taskDraft.message_text} onChange={e=>setTaskDraft(v=>({...v,message_text:e.target.value}))} placeholder="填写定时发送的群公告内容"/></div>
    <div className="grid gap-3 sm:grid-cols-[220px_1fr]"><div className="space-y-2"><Label>发送间隔（分钟，最少 5）</Label><Input type="number" min={5} max={43200} value={taskDraft.interval_minutes} onChange={e=>setTaskDraft(v=>({...v,interval_minutes:Number(e.target.value)}))}/></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={taskDraft.enabled} onChange={e=>setTaskDraft(v=>({...v,enabled:e.target.checked}))} className="size-4 accent-primary"/>启用此任务</label></div>
    <div className="flex gap-2"><Button onClick={()=>void saveTask()} disabled={savingTask||!taskDraft.name.trim()||!taskDraft.message_text.trim()||taskDraft.interval_minutes<5}>{savingTask?<Loader2 className="mr-2 size-4 animate-spin"/>:<Save className="mr-2 size-4"/>}{editingTaskID?"保存修改":"创建定时任务"}</Button>{editingTaskID&&<Button variant="outline" onClick={()=>{setEditingTaskID("");setTaskDraft(emptyTask())}} disabled={savingTask}>取消编辑</Button>}</div>
    <div className="space-y-3 border-t pt-4"><div className="font-medium">已配置任务（{tasks.length}）</div>{tasks.length===0?<p className="py-5 text-center text-sm text-muted-foreground">当前机器人尚未配置定时任务。</p>:tasks.map(item=><div key={item.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-medium">{item.name}</span><Badge variant={item.enabled?"default":"secondary"}>{item.enabled?"已启用":"已停用"}</Badge></div><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.message_text}</p><p className="mt-2 text-xs text-muted-foreground">每 {item.interval_minutes} 分钟 · {item.group_id?"指定群组":"此机器人全部群组"} · 下次执行：{item.next_run_at?new Date(item.next_run_at).toLocaleString():"未安排"}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>editTask(item)} disabled={savingTask}>编辑</Button><Button size="sm" variant="destructive" onClick={()=>void removeTask(item.id)} disabled={savingTask}>删除</Button></div></div>)}</div>
    <p className="text-xs text-muted-foreground">任务由当前机器人的 Telegram worker 执行；目前支持按分钟间隔重复发送，复杂 cron 表达式和时区日历仍待后续扩展。</p>
   </CardContent></Card>
   <Card><CardHeader><div className="flex items-center gap-3"><Users className="size-5 text-primary"/><div><CardTitle>此机器人管理的群组</CardTitle><CardDescription>群规、成员、事件等运行配置以当前机器人所管理的群组为边界。</CardDescription></div></div></CardHeader><CardContent>{groups.length===0?<p className="py-6 text-center text-sm text-muted-foreground">此机器人尚未发现群组。将机器人添加到 Telegram 群组并授予所需权限后，后台会自动发现。</p>:<div className="space-y-3">{groups.map(group=><div key={group.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="font-medium">{group.title||group.username||group.telegram_chat_id}</p><p className="text-xs text-muted-foreground">{group.chat_type} · {group.status}</p></div><div className="flex flex-wrap gap-2"><Button asChild size="sm" variant="outline"><a href={`/dashboard/groups/${group.id}/rules`}>群规设置</a></Button><Button asChild size="sm" variant="outline"><a href={`/dashboard/groups/${group.id}/qa`}>自动问答</a></Button><Button asChild size="sm" variant="outline"><a href={`/dashboard/groups/${group.id}/members`}>成员管理</a></Button><Button asChild size="sm" variant="outline"><a href={`/dashboard/groups/${group.id}/member-lists`}>成员名单</a></Button><Button asChild size="sm" variant="ghost"><a href={`/dashboard/groups/${group.id}/events`}>消息事件</a></Button></div></div>)}</div>}</CardContent></Card>
   <Card><CardHeader><CardTitle>其他机器人功能</CardTitle><CardDescription>以下能力将继续统一接入当前机器人工作区，配置均按机器人或其所属群组隔离。</CardDescription></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    <div className="rounded-lg border p-4"><p className="font-medium">群管与安全规则</p><p className="mt-1 text-xs text-muted-foreground">群规、成员管理、入群验证、警告处罚与事件记录。现有群组规则继续按群组独立保存。</p><Badge className="mt-3" variant="secondary">已有部分能力</Badge></div>
    <div className="rounded-lg border p-4"><p className="font-medium">自动问答</p><p className="mt-1 text-xs text-muted-foreground">从下方对应群组的“自动问答”入口配置触发词和回复，规则按群组独立保存。</p><Badge className="mt-3" variant="secondary">已接入群组设置</Badge></div>
    <div className="rounded-lg border p-4"><p className="font-medium">赞助商</p><p className="mt-1 text-xs text-muted-foreground">管理该机器人的赞助内容、触发条件与发送记录。</p><Badge className="mt-3" variant="secondary">已接入</Badge></div>
    <div className="rounded-lg border p-4"><p className="font-medium">自动化任务</p><p className="mt-1 text-xs text-muted-foreground">当前支持机器人级周期公告，任务按分钟间隔执行并记录最近执行时间。</p><Badge className="mt-3" variant="secondary">已接入第一阶段</Badge></div>
    <div className="rounded-lg border p-4"><p className="font-medium">消息与 AI 处理</p><p className="mt-1 text-xs text-muted-foreground">审核、自动回复等能力使用当前机器人的 AI 服务配置。</p><Badge className="mt-3" variant="outline">待开发</Badge></div>
   </CardContent></Card>
  </>}
 </main>
}
