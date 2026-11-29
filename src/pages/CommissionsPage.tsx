import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { CircleDollarSign, FileClock, Scale, ShieldCheck } from "lucide-react"

const sections = [
  { title: "佣金明细", description: "按代理、来源订单、产生时间和状态查看每一笔佣金。明细将关联原始订单，便于追溯归属与计算依据。", icon: FileClock },
  { title: "结算记录", description: "查看结算批次、申请金额、处理结果和操作审计。结算完成前不会将待结算金额标记为已支付。", icon: Scale },
  { title: "佣金规则", description: "展示经业务确认并正式发布的归属规则、计算比例和生效范围。未确认的规则不会被系统自行推定。", icon: ShieldCheck },
]

export default function CommissionsPage() {
  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2"><Badge variant="secondary">业务管理</Badge><Badge variant="outline">页面已独立</Badge><Badge variant="outline">业务接口建设中</Badge></div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">佣金管理</h1>
          <p className="max-w-3xl text-sm leading-6 text-muted-foreground">统一查看代理佣金明细、来源订单和结算状态。当前尚未启用佣金计算与结算，不展示虚构金额或模拟记录。</p>
        </div>
      </div>

      <Card className="border-amber-600/25 bg-amber-500/[0.035] shadow-none">
        <CardHeader>
          <div className="flex items-center gap-2"><CircleDollarSign className="size-5 text-amber-600"/><CardTitle className="text-base">佣金业务尚未开放</CardTitle></div>
          <CardDescription className="leading-6">佣金规则、订单归属计算、资金冻结、结算审批和打款 API 尚未建立。为避免错误资金数据，本页面暂不显示统计金额，也不开放创建、调整或结算操作。</CardDescription>
        </CardHeader>
      </Card>

      <section className="grid gap-4 md:grid-cols-3">
        {sections.map(({title,description,icon:Icon}) => (
          <Card key={title} className="h-full">
            <CardHeader>
              <div className="mb-1 flex size-10 items-center justify-center rounded-xl bg-primary/8 text-primary"><Icon className="size-5"/></div>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription className="leading-6">{description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">佣金明细</CardTitle>
          <CardDescription>待佣金数据模型和查询 API 完成后，将在此提供服务端搜索、筛选和分页。</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-muted/40"><tr>{["代理账号","来源订单","计算基数","佣金金额（USDT）","产生时间","结算状态"].map((name)=><th key={name} className="whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-muted-foreground">{name}</th>)}</tr></thead>
              <tbody><tr><td colSpan={6} className="px-4 py-14 text-center"><p className="font-medium">暂无可展示的佣金记录</p><p className="mt-1 text-xs text-muted-foreground">当前不是“零佣金”结论，而是佣金计算和数据接口尚未交付。</p></td></tr></tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader><CardTitle className="text-base">上线前必须明确的业务口径</CardTitle><CardDescription>在实现资金相关操作前，先确定规则并写入版本化配置。</CardDescription></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {["订单归属：直属代理、间接代理及关系变更时如何确定归属。","计算方式：按订单实付金额、净额或其他明确基数计算。","资金状态：待确认、冻结、可结算、已结算及冲正的状态流转。","结算流程：结算周期、最低金额、审核角色、失败重试和对账凭证。"].map((item,index)=><div key={item}><p className="leading-6">{index+1}. {item}</p>{index!==3&&<Separator className="mt-3"/>}</div>)}
        </CardContent>
      </Card>
    </main>
  )
}
