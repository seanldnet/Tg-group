import { useCallback,useEffect,useRef,useState } from "react"
import { ArrowLeft,MessageCircleQuestion,Plus,RefreshCw,Save,Trash2 } from "lucide-react"
import { createGroupRule,deleteGroupRule,listGroupRules,listGroups,updateGroupRule,type TelegramGroup,type TelegramGroupRule } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select,SelectContent,SelectItem,SelectTrigger,SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

type QAConfig={triggers:string[];match_mode:"exact"|"contains"|"prefix";response:string;case_sensitive:boolean}
function normalizeQAConfig(value:unknown):QAConfig{
 const raw=value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{}
 const mode=raw.match_mode==="exact"||raw.match_mode==="prefix"?raw.match_mode:"contains"
 return {triggers:Array.isArray(raw.triggers)?raw.triggers.filter((item):item is string=>typeof item==="string"):[],match_mode:mode,response:typeof raw.response==="string"?raw.response:"",case_sensitive:raw.case_sensitive===true}
}
export default function GroupQAPage({groupID}:{groupID:string}){
 const [group,setGroup]=useState<TelegramGroup|null>(null)
 const [rules,setRules]=useState<TelegramGroupRule[]>([])
 const [editingID,setEditingID]=useState("")
 const [name,setName]=useState("自动问答")
 const [triggers,setTriggers]=useState("")
 const [matchMode,setMatchMode]=useState<QAConfig["match_mode"]>("contains")
 const [response,setResponse]=useState("")
 const [caseSensitive,setCaseSensitive]=useState(false)
 const [enabled,setEnabled]=useState(true)
 const [priority,setPriority]=useState("100")
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState("")
 const [notice,setNotice]=useState("")
 const requestSequence=useRef(0)
 const refresh=useCallback(async()=>{
  const requestID=++requestSequence.current
  setLoading(true);setError("")
  try{
   const [groupResponse,ruleResponse]=await Promise.all([listGroups(),listGroupRules(groupID)])
   const current=groupResponse.items.find(item=>item.id===groupID)
   if(!current)throw new Error("群组不存在或当前账号无权访问")
   if(requestID===requestSequence.current){setGroup(current);setRules(ruleResponse.items.filter(item=>item.rule_type==="qa"))}
  }catch(cause){if(requestID===requestSequence.current)setError(cause instanceof Error?cause.message:"读取自动问答规则失败")}
  finally{if(requestID===requestSequence.current)setLoading(false)}
 },[groupID])
 useEffect(()=>{void refresh();return()=>{requestSequence.current+=1}},[refresh])
 function reset(){setEditingID("");setName("自动问答");setTriggers("");setMatchMode("contains");setResponse("");setCaseSensitive(false);setEnabled(true);setPriority("100")}
 function edit(item:TelegramGroupRule){
  const cfg=normalizeQAConfig(item.config)
  setEditingID(item.id);setName(item.name);setTriggers((cfg.triggers||[]).join("\n"));setMatchMode(cfg.match_mode||"contains");setResponse(cfg.response||"");setCaseSensitive(Boolean(cfg.case_sensitive));setEnabled(item.enabled);setPriority(String(item.priority))
 }
 async function save(){
  const config:QAConfig={triggers:triggers.split("\n").map(x=>x.trim()).filter(Boolean),match_mode:matchMode,response:response.trim(),case_sensitive:caseSensitive}
  const parsedPriority = Number(priority)
  if(!name.trim()||config.triggers.length===0||!config.response){setError("请填写规则名称、至少一个触发词和回复内容");return}
  if(config.triggers.length>100){setError("触发词最多 100 个");return}
  if(config.triggers.some((item)=>item.length>100)){setError("每个触发词不能超过 100 个字符");return}
  if(new Set(config.triggers).size!==config.triggers.length){setError("触发词不能重复");return}
  if(!Number.isInteger(parsedPriority)||parsedPriority<0||parsedPriority>1000){setError("优先级必须为 0–1000 的整数");return}
  const input={rule_type:"qa" as const,name:name.trim(),enabled,priority:parsedPriority,config}
  setSaving(true);setError("");setNotice("")
  try{
   if(editingID){await updateGroupRule(groupID,editingID,input);setNotice("自动问答规则已更新")}
   else{await createGroupRule(groupID,input);setNotice("自动问答规则已创建")}
   reset();await refresh()
  }catch(cause){setError(cause instanceof Error?cause.message:"保存自动问答规则失败")}
  finally{setSaving(false)}
 }
 async function remove(id:string){
  if(!window.confirm("确定删除这条自动问答规则吗？"))return
  setSaving(true);setError("")
  try{await deleteGroupRule(groupID,id);setRules(items=>items.filter(item=>item.id!==id));if(editingID===id)reset();setNotice("规则已删除")}
  catch(cause){setError(cause instanceof Error?cause.message:"删除规则失败")}
  finally{setSaving(false)}
 }
 return <main className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
  <div className="flex flex-wrap items-center justify-between gap-3"><div className="space-y-2"><Button asChild variant="ghost" size="sm" className="-ml-3"><a href={group?`/dashboard/bots/${group.bot_id}/settings`:"/dashboard/bots"}><ArrowLeft className="mr-2 size-4"/>返回机器人设置</a></Button><div className="flex items-center gap-3"><MessageCircleQuestion className="size-7 text-primary"/><div><h1 className="text-2xl font-semibold tracking-tight">自动问答</h1><p className="text-sm text-muted-foreground">{group?.title||"正在读取群组"} · 规则只在此群组中生效</p></div></div></div><Button variant="outline" onClick={()=>void refresh()} disabled={loading||saving}><RefreshCw className={"mr-2 size-4 "+(loading?"animate-spin":"")}/>刷新规则</Button></div>
  {error&&<p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}{notice&&<p role="status" className="text-sm text-muted-foreground">{notice}</p>}
  <Card id="qa-rule-form"><CardHeader><CardTitle>{editingID?"编辑问答规则":"新建问答规则"}</CardTitle><CardDescription>问答数据保存在当前群组的规则表中；群组属于某一个 Bot，因此不同机器人之间不会共享问答规则。</CardDescription></CardHeader><CardContent className="space-y-4">
   <div className="grid gap-3 md:grid-cols-2"><div className="space-y-2"><Label>规则名称</Label><Input value={name} onChange={e=>setName(e.target.value)} maxLength={80}/></div><div className="space-y-2"><Label>匹配方式</Label><Select value={matchMode} onValueChange={v=>setMatchMode(v as QAConfig["match_mode"])}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="exact">完全匹配</SelectItem><SelectItem value="contains">包含触发词</SelectItem><SelectItem value="prefix">前缀匹配</SelectItem></SelectContent></Select></div></div>
   <div className="space-y-2"><Label>触发词（每行一个，最多 100 个）</Label><Textarea rows={5} maxLength={10000} value={triggers} onChange={e=>setTriggers(e.target.value)} placeholder={"群规\n联系方式\n怎么升级"}/></div>
   <div className="space-y-2"><Label>自动回复内容</Label><Textarea rows={5} maxLength={4000} value={response} onChange={e=>setResponse(e.target.value)} placeholder="输入机器人在匹配成功后发送的回复内容…"/></div>
   <div className="grid gap-3 sm:grid-cols-3"><div className="space-y-2"><Label>优先级（0–1000）</Label><Input type="number" min={0} max={1000} value={priority} onChange={e=>setPriority(e.target.value)}/></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={caseSensitive} onChange={e=>setCaseSensitive(e.target.checked)} className="size-4 accent-primary"/>区分大小写</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)} className="size-4 accent-primary"/>启用此规则</label></div>
   <div className="flex gap-2"><Button onClick={()=>void save()} disabled={saving||loading||!group}>{saving?<RefreshCw className="mr-2 size-4 animate-spin"/>:<Save className="mr-2 size-4"/>}{editingID?"保存修改":"创建问答规则"}</Button>{editingID&&<Button variant="outline" onClick={reset} disabled={saving}>取消编辑</Button>}</div>
  </CardContent></Card>
  <Card><CardHeader><CardTitle>当前群组问答规则（{rules.length}）</CardTitle><CardDescription>问答规则只在当前群组执行，不会同步到其他机器人或其他群组。</CardDescription></CardHeader><CardContent className="space-y-3">
   {loading?<p className="py-8 text-center text-sm text-muted-foreground">正在加载规则…</p>:error&&rules.length===0?<div className="flex flex-col items-center gap-3 py-8"><p className="text-sm text-destructive">无法读取当前群组的问答规则。</p><Button size="sm" variant="outline" onClick={()=>void refresh()} disabled={loading}><RefreshCw className="mr-2 size-4"/>重试</Button></div>:rules.length===0?<div className="py-8 text-center"><MessageCircleQuestion className="mx-auto mb-2 size-8 text-muted-foreground/50"/><p className="text-sm text-muted-foreground">当前群组尚未配置自动问答。</p><Button className="mt-3" variant="outline" onClick={()=>{reset();document.getElementById("qa-rule-form")?.scrollIntoView({behavior:"smooth"})}}><Plus className="mr-2 size-4"/>添加第一条规则</Button></div>:rules.map(item=>{const cfg=normalizeQAConfig(item.config);return <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-medium">{item.name}</span><Badge variant={item.enabled?"default":"secondary"}>{item.enabled?"已启用":"已停用"}</Badge><Badge variant="outline">{cfg.match_mode==="exact"?"完全匹配":cfg.match_mode==="prefix"?"前缀匹配":"包含匹配"}</Badge></div><p className="mt-1 text-xs text-muted-foreground">触发词：{(cfg.triggers||[]).join("、")}</p><p className="mt-2 whitespace-pre-wrap text-sm">{cfg.response}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={()=>edit(item)} disabled={saving}>编辑</Button><Button size="sm" variant="destructive" onClick={()=>void remove(item.id)} disabled={saving}><Trash2 className="mr-1 size-3.5"/>删除</Button></div></div>})}
  </CardContent></Card>
 </main>
}
