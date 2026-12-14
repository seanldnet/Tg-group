import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { KeyRound, LockKeyhole, ScrollText, ShieldCheck } from "lucide-react"

const scopes = [
  ["授权开通", "在代理自身权限范围内为客户开通授权。"],
  ["授权变更", "仅允许执行明确授权的变更操作，并保留审计记录。"],
  ["授权查询", "查询当前代理有权访问的授权状态和期限。"],
  ["用户查询", "查询代理自身客户，不允许枚举其他租户用户。"],
  ["下级查询", "只读取允许访问的直属下级，不提供跨层级枚举。"],
]

export default function AgentAPIKeysPage() {
  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2"><Badge variant="secondary">业务管理</Badge><Badge variant="outline">安全设计</Badge><Badge variant="outline">API 尚未开放</Badge></div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">代理 API 密钥</h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">管理代理专用 API 凭据、最小权限范围和调用审计。此页面不会生成演示密钥，也不会将本地随机字符串误报为有效凭据。</p>
      </div>

      <Card className="border-amber-600/25 bg-amber-500/[0.035] shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2"><LockKeyhole className="size-5 text-amber-600"/><CardTitle className="text-base">密钥管理暂未开放</CardTitle></div>
          <CardDescription className="leading-6">服务端密钥摘要存储、创建时一次性明文展示、轮换、撤销、scope 校验和调用审计尚未形成完整闭环。相关 API 完成前，创建和轮换入口保持关闭。</CardDescription>
        </CardHeader>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader><div className="flex items-center gap-2"><KeyRound className="size-5 text-primary"/><CardTitle className="text-base">密钥生命周期</CardTitle></div><CardDescription>正式开放后，每个步骤都由服务端执行并写入审计。</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            {[
              ["创建", "服务端生成高强度随机凭据，仅在创建成功时展示一次明文。"],
              ["存储", "仅保存不可逆摘要和必要的前缀/元数据，不保存可还原的密钥明文。"],
              ["轮换", "新密钥确认生效后撤销旧密钥，避免长期并存造成权限扩大。"],
              ["撤销", "撤销后立即拒绝后续请求，并保留撤销时间和操作者。"],
            ].map(([title,description],index)=><div key={title} className="flex gap-3"><div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">{index+1}</div><div><p className="text-sm font-medium">{title}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p></div></div>)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><div className="flex items-center gap-2"><ShieldCheck className="size-5 text-primary"/><CardTitle className="text-base">允许的权限范围</CardTitle></div><CardDescription>以下为产品权限边界，不代表接口当前已可调用。</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {scopes.map(([title,description])=><div key={title} className="rounded-lg border p-3"><p className="text-sm font-medium">{title}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p></div>)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><div className="flex items-center gap-2"><ScrollText className="size-5"/><CardTitle className="text-base">密钥与调用记录</CardTitle></div><CardDescription>真实密钥 API 接入后，将在此展示密钥前缀、权限范围、状态、最近调用时间和分页调用日志。</CardDescription></CardHeader>
        <CardContent>
          <div className="rounded-lg border border-dashed p-10 text-center">
            <KeyRound className="mx-auto mb-3 size-8 text-muted-foreground"/>
            <p className="font-medium">尚无可展示的密钥记录</p>
            <p className="mt-1 text-xs text-muted-foreground">接口未接入，不代表账户当前没有密钥；此页面不会伪造密钥或调用日志。</p>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
