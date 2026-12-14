import { useCallback, useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BrainCircuit, KeyRound, RefreshCw, Save, ShieldCheck } from "lucide-react"
import { getTenantAIConfig, listTenantAIModels, saveTenantAIConfig, type TenantAIConfig, type TenantAIProvider } from "@/lib/api"

function dateLabel(value:string|null){if(!value)return "尚未配置";const date=new Date(value);return Number.isNaN(date.getTime())?"时间未知":date.toLocaleString()}

export default function AdminAISettingsPage(){
  const [config,setConfig]=useState<TenantAIConfig|null>(null)
  const [providers,setProviders]=useState<TenantAIProvider[]>([])
  const [provider,setProvider]=useState("openai")
  const [model,setModel]=useState("")
  const [apiKey,setApiKey]=useState("")
  const [enabled,setEnabled]=useState(false)
  const [models,setModels]=useState<string[]>([])
  const [loading,setLoading]=useState(true)
  const [saving,setSaving]=useState(false)
  const [loadingModels,setLoadingModels]=useState(false)
  const [error,setError]=useState("")
  const [notice,setNotice]=useState("")

  const load=useCallback(async()=>{
    setLoading(true);setError("")
    try{
      const result=await getTenantAIConfig()
      setConfig(result.config);setProviders(result.providers)
      setProvider(result.config.provider||result.providers[0]?.id||"openai")
      setModel(result.config.model||"");setEnabled(result.config.enabled)
    }catch(err){setError(err instanceof Error?err.message:"读取 AI 服务配置失败")}
    finally{setLoading(false)}
  },[])
  useEffect(()=>{void load()},[load])

  const providerChanged=Boolean(config?.key_configured&&config.provider!==provider)
  async function handleSave(){
    setSaving(true);setError("");setNotice("")
    try{
      const saved=await saveTenantAIConfig({provider,model:model.trim(),api_key:apiKey.trim()||undefined,enabled})
      setConfig(saved);setApiKey("");setNotice("AI 服务配置已安全保存。")
    }catch(err){setError(err instanceof Error?err.message:"保存 AI 配置失败")}
    finally{setSaving(false)}
  }
  async function handleModels(){
    setLoadingModels(true);setError("");setNotice("")
    try{
      if(!config?.key_configured||providerChanged||apiKey.trim()){setError("请先保存当前服务商和 API Key，再读取模型列表。");return}
      const result=await listTenantAIModels()
      setModels(result.items.map(item=>item.id))
      setNotice(`已读取 ${result.items.length} 个模型。`)
    }catch(err){setError(err instanceof Error?err.message:"读取模型列表失败")}
    finally{setLoadingModels(false)}
  }

  return <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
    <div className="space-y-2"><div className="flex flex-wrap gap-2"><Badge variant="secondary">管理员</Badge><Badge variant="outline">租户级配置</Badge><Badge variant="outline">密钥加密存储</Badge></div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">AI 服务配置</h1><p className="max-w-3xl text-sm leading-6 text-muted-foreground">管理员可为当前租户托管默认 AI 服务商凭据并选择模型。API Key 只在提交时发送，服务端使用加密密钥保存，读取接口永不返回明文。各 Bot 仍可保留自己的独立 AI 配置。</p></div>
    {error&&<Card className="border-destructive/40"><CardContent className="p-4 text-sm text-destructive">{error}</CardContent></Card>}
    {notice&&<Card className="border-primary/30"><CardContent className="p-4 text-sm">{notice}</CardContent></Card>}
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <Card><CardHeader><div className="flex items-center gap-2"><BrainCircuit className="size-5 text-primary"/><CardTitle className="text-base">服务商与模型</CardTitle></div><CardDescription>更换服务商时必须重新提供该服务商的 API Key。</CardDescription></CardHeader><CardContent className="space-y-4">
        {loading?<p className="py-8 text-center text-sm text-muted-foreground">正在读取配置…</p>:<>
          <div className="space-y-2"><Label>AI 服务商</Label><Select value={provider} onValueChange={value=>{setProvider(value);setModels([]);setModel("")}}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{providers.map(item=><SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label>API Key</Label><Input type="password" autoComplete="new-password" value={apiKey} onChange={event=>setApiKey(event.target.value)} placeholder={config?.key_configured&&!providerChanged?"已安全保存；留空表示保持现有密钥":"输入服务商 API Key"}/><p className="text-xs text-muted-foreground">当前密钥状态：{config?.key_configured&&!providerChanged?"已配置（不可读取）":"需要提供新密钥"}</p></div>
          {providerChanged&&<p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700">已切换服务商。为避免把旧服务商密钥错误用于新服务商，请输入新的 API Key。</p>}
          <div className="space-y-2"><div className="flex items-center justify-between gap-2"><Label>模型</Label><Button type="button" size="sm" variant="outline" onClick={()=>void handleModels()} disabled={loadingModels||!config?.key_configured||providerChanged||Boolean(apiKey.trim())}><RefreshCw className={`mr-2 size-4 ${loadingModels?"animate-spin":""}`}/>读取模型</Button></div>
            {models.length>0?<Select value={model} onValueChange={setModel}><SelectTrigger><SelectValue placeholder="选择模型"/></SelectTrigger><SelectContent>{models.map(item=><SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>:<Input value={model} onChange={event=>setModel(event.target.value)} placeholder="填写模型 ID，例如 gpt-4o"/>}
            <p className="text-xs text-muted-foreground">可先保存服务商和密钥，再读取模型列表；也可直接填写服务商提供的模型 ID。</p>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3"><div><p className="text-sm font-medium">启用租户级 AI 配置</p><p className="text-xs text-muted-foreground">仅保存配置；Bot 是否继承此默认配置由后续策略接入决定。</p></div><Button type="button" size="sm" variant={enabled?"default":"outline"} onClick={()=>setEnabled(value=>!value)}>{enabled?"已启用":"已停用"}</Button></div>
          <Button onClick={()=>void handleSave()} disabled={saving||!provider||(!config?.key_configured&&!apiKey.trim())|| (providerChanged&&!apiKey.trim()) || (enabled&&!model.trim())}><Save className="mr-2 size-4"/>{saving?"正在保存…":"保存 AI 配置"}</Button>
        </>}
      </CardContent></Card>
      <Card><CardHeader><div className="flex items-center gap-2"><ShieldCheck className="size-5 text-primary"/><CardTitle className="text-base">安全与适用范围</CardTitle></div><CardDescription>密钥管理与运行时使用范围分开控制。</CardDescription></CardHeader><CardContent className="space-y-3 text-sm">
        <div className="rounded-lg border p-3"><p className="font-medium">加密保存</p><p className="mt-1 text-xs leading-5 text-muted-foreground">服务端使用 AEAD 加密，租户 ID 作为附加认证数据；API 响应不包含密钥明文。</p></div>
        <div className="rounded-lg border p-3"><p className="font-medium">权限控制</p><p className="mt-1 text-xs leading-5 text-muted-foreground">仅 role=admin 的当前租户管理员可读取、修改和验证服务商配置。</p></div>
        <div className="rounded-lg border p-3"><p className="font-medium">Bot 隔离</p><p className="mt-1 text-xs leading-5 text-muted-foreground">现有 Bot 独立配置优先保留；本页的租户级配置不会覆盖已经单独配置的 Bot。</p></div>
        <div className="rounded-lg border p-3"><p className="font-medium">配置更新时间</p><p className="mt-1 text-xs text-muted-foreground">{dateLabel(config?.updated_at??null)}</p></div>
        <div className="rounded-lg border p-3"><div className="flex items-center gap-2"><KeyRound className="size-4"/><p className="font-medium">当前密钥</p></div><p className="mt-1 text-xs leading-5 text-muted-foreground">{config?.key_configured?"密钥已保存且不会回显。":"尚未配置密钥。"}</p></div>
      </CardContent></Card>
    </div>
    <Card><CardHeader><CardTitle className="text-base">当前阶段边界</CardTitle><CardDescription>本次交付管理员配置的密钥托管和模型发现，不虚报尚未实现的运行能力。</CardDescription></CardHeader><CardContent className="text-sm leading-6 text-muted-foreground">租户级默认配置已可保存和读取模型目录；Bot 运行时继承策略、租户额度、用量计量/审计和费用统计仍需后续接入。当前 Bot 独立 AI 配置行为不变。</CardContent></Card>
  </main>
}
