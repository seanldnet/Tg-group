import { ArrowLeft, Clock3, Construction } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const modules: Record<string, { title: string; description: string; availablePath?: string; availableLabel?: string }> = {
  "/dashboard/admin/ai": {
    title: "平台 AI 服务配置",
    description: "平台级 AI 服务商密钥托管、统一模型策略、租户额度和全站用量审计尚未接入对应管理 API。当前已支持在各 Bot 工作区独立配置 AI 服务商、加密保存密钥并读取服务商模型列表。",
    availablePath: "/dashboard/ai",
    availableLabel: "查看各 Bot AI 配置",
  },
}

export default function UnderDevelopmentPage({ pathname }: { pathname: string }) {
  const module = modules[pathname] || { title: "功能页面", description: "该功能入口已预留，页面正在开发中" }
  return <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
    <div className="flex items-center gap-2 text-sm text-muted-foreground"><span>管理中心</span><span>/</span><span className="text-foreground">{module.title}</span></div>
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/20 p-6 sm:p-8">
        <div className="mb-3 flex items-center gap-2"><Badge variant="secondary">开发中</Badge><span className="text-xs text-muted-foreground">功能入口已开放</span></div>
        <CardTitle className="text-2xl">{module.title}</CardTitle>
        <CardDescription className="max-w-2xl text-sm leading-6">{module.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center px-6 py-16 text-center sm:py-20">
        <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><Construction className="size-8"/></div>
        <h2 className="text-lg font-semibold">页面正在开发中</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">该模块已加入系统导航，相关功能完成后会在此页面开放。现有账户和业务数据不会受到影响。</p>
        <div className="mt-6 inline-flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-3.5"/>尚未开放操作</div>
        <div className="mt-7 flex flex-wrap justify-center gap-2">{module.availablePath && <Button asChild><a href={module.availablePath}>{module.availableLabel}</a></Button>}<Button asChild variant="outline"><a href="/dashboard"><ArrowLeft className="mr-2 size-4"/>返回总览</a></Button></div>
      </CardContent>
    </Card>
  </main>
}
