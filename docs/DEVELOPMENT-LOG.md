## 2026-11-30（代理中心与佣金业务边界校准）

- `AgentCenterPage.tsx`：完整账户刷新会递增充值、升级订单、钱包流水三类历史请求序号，并清除旧历史加载/错误状态；旧分页请求不能覆盖升级成功或充值状态刷新后的账户快照。
- `docs/API.md`：修正代理中心旧的“等级管理/升级/充值仍在开发”描述，准确记录已接入的代理等级 CRUD、钱包升级事务和 GMPay 充值验签入账路径。
- 明确佣金规则、订单归属计算、佣金明细/冻结/结算审批与打款尚无数据库模型及 API；钱包流水中的 commission 筛选项不代表佣金业务已经上线。
- 下一阶段需先明确佣金计算与结算业务规则，再实现数据库迁移、幂等计算、资金账本、权限审计和页面，不自定资金比例。
- 本轮提交后的 CI 尚待 GitHub Actions 确认；未宣称佣金或完整在线支付闭环完成。

## 2026-11-30（代理中心与佣金业务边界校准）

- `AgentCenterPage.tsx`：完整账户刷新会递增充值、升级订单、钱包流水三类历史请求序号，并清除旧历史加载/错误状态；旧分页请求不能覆盖升级成功或充值状态刷新后的账户快照。
- `docs/API.md`：修正代理中心旧的“等级管理/升级/充值仍在开发”描述，准确记录已接入的代理等级 CRUD、钱包升级事务和 GMPay 充值验签入账路径。
- 明确佣金规则、订单归属计算、佣金明细/冻结/结算审批与打款尚无数据库模型及 API；钱包流水中的 commission 筛选项不代表佣金业务已经上线。
- 下一阶段需先明确佣金计算与结算业务规则，再实现数据库迁移、幂等计算、资金账本、权限审计和页面，不自定资金比例。
- 本轮提交后的 CI 尚待 GitHub Actions 确认；未宣称佣金或完整在线支付闭环完成。

## 2026-11-30（群成员与自动问答页面请求保护补充）

- `GroupMembersPage.tsx`：群成员列表及 Bot 权限并行读取增加请求序号保护，快速搜索、翻页和刷新时仅最后一次请求更新成员、总数、权限与加载状态。
- `GroupQAPage.tsx`：自动问答页面的群组信息与规则并行读取增加请求序号保护，切换群组或重复刷新时避免旧规则覆盖当前群组。
- 本次不改变群管操作权限、问答规则配置格式和既有 API，只修复页面异步读取一致性。
- 验证边界：对应提交后的 CI 尚在排队/运行，未取得通过结果；真实 Telegram 端到端仍需部署验收。

## 2026-11-30（剩余群组日志与赞助商历史页面并发状态修复）

- `GroupEventsPage.tsx`、`GroupRuleEventsPage.tsx`：群消息日志和群规执行记录增加请求序号保护；连续刷新或切换群组时，旧响应不再覆盖最新数据、错误与加载状态。
- `GroupMemberListsPage.tsx`：成员黑/白名单及验证豁免列表刷新增加请求序号保护，避免保存/删除后的刷新与手动刷新互相覆盖。
- `BotSponsorDeliveriesPage.tsx`：赞助商发送历史分页与刷新增加请求序号保护，快速翻页时仅最新页请求更新列表、总数和加载状态。
- 本轮仅修复已有真实 API 页面中的异步状态一致性，不伪造记录、不新增未接通按钮，也不改变租户、Bot 或群组权限边界。
- 验证边界：代码已提交 `main`，等待最新 GitHub Actions CI；尚未进行真实 Telegram 群组与赞助商长时间运行验收。

## 2026-11-30（账号关联与安全中心页面完善）

- `AccountLinksPage.tsx`：账号关联状态读取加入请求序号保护；解绑操作会使旧状态读取失效，避免旧响应覆盖解绑后的最新状态；统一忙碌态与错误提示。
- `SecurityPage.tsx`：登录设备/安全日志切换及手动刷新加入请求序号保护，旧页面请求不能覆盖当前子页面的数据或提前结束加载状态。
- CI 基线：`d565134`、`d57e14c`、`e330bf1` 均已通过；本批 `10337cb`、`c7304e8` 之后的 CI 尚待运行结果。
- 业务缺口核查：当前钱包流水仅预留 `commission` 类型，尚无佣金规则、归属计算、佣金明细/结算模型和相关 API；不以现有空分类冒充佣金功能。下一阶段需要按真实结算规则设计数据库、事务、审计和管理 API 后再接页面。

## 2026-11-30（Bot、群组与审计页面刷新竞态保护）

- Bot 列表和群组列表刷新增加请求序号保护；快速连续刷新或在后台请求未完成时再次刷新，只有最新响应可更新列表、错误和加载状态。
- 平台审计与租户审计搜索/分页同样仅接受最后一次请求结果，避免旧请求覆盖新条件。
- 仪表盘 CI 构建问题已定位并修复：补回刷新序号 `useRef(0)` 声明；`f765ca9` 对应前端 typecheck/build 已通过，Go test/vet 当时仍在运行，后续文档提交及 Bot/群组页面改动的 CI 尚待确认。
- 本批只调整前端异步状态一致性，沿用真实 API、权限和现有业务流程，不引入模拟数据。

## 2026-11-30（仪表盘 CI 修复与审计列表并发保护）

- 修复 `DashboardPage.tsx` 刷新请求序号保护遗漏的 `useRef(0)` 声明；上一轮 CI 前端构建失败的直接原因是未声明 `refreshSequence`，并伴随 `useRef` 未使用错误。
- 平台审计与租户审计列表加入请求序号保护；快速搜索、翻页、刷新时仅最后一次请求可更新数据、总数、错误和加载状态。
- 沿用现有只读审计 API、服务端分页和租户/管理员权限边界，不增加模拟记录或修改/删除审计入口。
- 验证边界：Go test/vet 已通过；前端修复提交 `1bab425` 后续提交 `2e878c9`、`f765ca9` 的 GitHub Actions 正在排队/运行，尚未取得通过结果。

## 2026-11-30（仪表盘轮询刷新竞态保护）

- 仪表盘手动刷新和 30 秒自动轮询增加共享请求序号，避免上一次慢请求晚返回覆盖较新的账号、Bot、群组和群组动态数据。
- 在读取活跃群组动态的第二阶段并行请求结束后再次检查序号，确保旧轮询不能在后续处理阶段更新图表和活动列表。
- 沿用现有 API 与仪表盘指标定义，不引入模拟数据或改变统计口径。
- 验证边界：代码已提交 main；等待 GitHub Actions CI 与部署环境轮询验收。

## 2026-11-30（账户订单/授权与平台用户/支付页面请求保护）

- 我的订单、我的授权、平台用户目录、全站授权筛选、平台支付渠道/充值订单列表加入请求序号控制。
- 连续刷新、搜索、筛选或翻页时，只有最后发起的读取请求可以更新列表、配置、错误提示和加载状态，避免过期响应覆盖新查询结果。
- 沿用现有 API、后端分页、管理员权限与支付/授权服务端流程；没有在前端模拟支付成功、修改余额或直接开通授权。
- 验证边界：代码已提交 main；等待对应 GitHub Actions CI 与真实账户/支付环境验收。

## 2026-11-30（代理中心历史分页请求竞态保护）

- 代理中心充值订单、代理等级升级订单、钱包资金流水三类历史列表分别加入独立请求序号保护。
- 连续翻页或同一列表重复查询时，只有最后发起的请求可以更新该列表数据、错误提示与加载状态；不同类型历史列表之间互不影响。
- 本次只改进现有分页 API 的前端并发状态管理，不更改充值、支付回调、钱包扣款或代理升级交易逻辑。
- 验证边界：代码已提交 main；等待 GitHub Actions CI，未进行生产账户并发验收。

## 2026-11-30（代理中心与代理等级配置请求保护）

- 平台代理等级目录与用户代理中心账户总览加入请求序号控制，连续刷新时仅最后一次请求可更新页面数据、错误与加载状态。
- 代理中心总览同时读取账户、钱包流水、升级订单和充值订单；本次保护的是总览刷新竞态，不改变历史分页、升级、充值和支付逻辑。
- 沿用现有服务端 API 与权限边界，没有新增模拟数据或未实现的业务操作。
- 验证边界：代码已提交 main；等待对应 GitHub Actions CI 与真实账户验收。

## 2026-11-30（账户财务与平台订单页面请求竞态保护）

- 个人财务概览、平台财务流水/汇总、平台订单列表加入请求序号控制，只有最后发起的请求可以更新数据、错误提示和加载状态。
- 修复快速搜索、筛选、翻页或连续刷新时，旧响应晚返回覆盖新结果的问题；平台财务的流水查询与汇总查询使用独立序号，互不干扰。
- 仅调整前端请求状态管理，沿用既有真实 API、分页、权限校验与只读边界；未添加模拟数据、虚构统计或未经后端支持的资金操作。
- 验证边界：代码已提交 main；本批 CI 尚待运行完成，未进行真实生产数据验收。

## 2026-11-30（代理目录异步请求竞态修复）

- 代理团队与平台代理目录增加请求序号保护：当用户快速搜索、刷新或切换分页时，只有最后发起的请求可以更新列表、总数、错误提示和加载状态。
- 防止较早的慢请求晚返回后覆盖用户最新筛选结果，也避免旧请求提前关闭新请求的加载状态。
- 沿用现有只读 API、服务端分页和后端权限隔离；未增加未实现的代理编辑、佣金或钱包操作。
- 验证边界：代码已提交 main；等待对应 GitHub Actions CI，尚未进行真实代理账号多请求并发验收。

## 2026-11-30（套餐余额购买前置校验与交互完善）

- 套餐目录购买按钮现在会在钱包余额不足时禁用，并明确展示当前差额与先充值的提示，减少用户提交必然失败的购买请求。
- 钱包余额尚未读取完成时展示加载状态；任一套餐购买请求进行中，其他套餐购买入口一并锁定，避免用户在同一页面并发发起多笔购买。
- 沿用现有服务端钱包事务、幂等键、订单和授权开通逻辑；本次未改动支付或资金处理规则。
- 验证边界：本次通过 GitHub 文件更新提交代码；尚未取得该提交对应的 GitHub Actions 结果，不能宣称前端构建或 Go 测试通过，也未进行真实账户购买验收。

## 2026-11-27（代理中心历史记录分页）

- 代理中心的充值订单、等级升级订单和钱包资金流水改为使用现有服务端分页接口，补齐上一页/下一页与总记录数/页数反馈。
- 三类历史记录分别维护页码，切换其中一类不会重置其他列表；分页请求期间统一禁用历史列表翻页，失败时保留已显示记录并展示接口错误。
- 首次加载仍读取各列表第一页，充值订单加载失败状态继续独立呈现。
- 沿用现有账户 API 与服务端权限，不新增接口、不更改充值、钱包扣款或等级升级流程。
- 验证：等待本次 PR 的 Go test/vet 与前端 typecheck/build。


## 2026-11-27（平台充值订单分页与刷新）

- 平台支付渠道页的充值订单列表接入服务端分页，按当前状态筛选条件查询对应页，不再固定只读取前 20 笔。
- 增加上一页/下一页、总页数与总笔数提示，以及独立刷新入口；筛选时从第一页重新查询。
- 刷新期间禁用分页和刷新操作并显示加载状态，保留现有订单状态、实际到账、网关交易号和待核查提示。
- 继续使用既有 `GET /api/v1/admin/payment-recharges` 分页接口，不新增未经后端实现的 API，也不提供人工标记支付成功操作。
- 验证：等待本次 PR 的 Go test/vet 与前端 typecheck/build。
## 2026-11-27（安全中心刷新与设备撤销反馈）

- 登录设备与安全日志增加显式刷新入口，刷新期间禁用按钮并展示加载反馈。
- 刷新前清除旧错误；刷新失败保留原列表并展示真实错误，不将失败误报为空列表。
- 撤销登录设备后给出成功反馈；撤销失败显示接口错误，保留现有设备列表供用户判断。
- 当前设备仍不可撤销，撤销其他设备仍保留确认步骤与逐项忙碌状态。
- 验证：等待本次 PR 的前端构建与 Go 检查。

## 2026-11-27（个人中心独立加载错误状态）

- 将账户资料读取错误与 Telegram 身份读取错误拆分，避免 Telegram 接口异常覆盖账户资料错误。
- 增加账户资料加载状态；账户请求失败时，资料字段显示“暂不可用”，不再把“加载中”或默认角色伪装成真实数据。
- Telegram 身份读取失败时明确显示读取失败/暂不可用，不误报为未关联。
- 保留个人资料保存 API 与原有表单校验、成功反馈。
- 验证：等待本次 PR 的 CI 前端构建与 Go 检查。

## 2026-11-27（平台支付资产配置加载状态修正）

- 修复平台支付渠道页面静默吞掉 GMPay 支持资产接口异常的问题；此前接口失败会被显示成“没有支持资产”，无法区分真实空结果与网关/API 故障。
- 现在独立呈现支持资产读取错误，不影响支付渠道与充值订单的主要数据加载；成功返回空资产时显示中性提示。
- 不改变支付凭证加密、渠道保存、订单查询或支付入账逻辑。
- 验证：等待本次 PR 的 CI 前端构建和 Go 检查。

## 2026-11-27（网站页面状态与操作反馈修复同步）

- 同步代理等级保存成功提示、平台用户列表错误态、代理中心充值历史加载错误态、业务工作区主操作入口和 USDT 整数校验、仪表盘 API 状态/趋势采样、平台 Bot 状态读取错误态修复。
- 以最新 `main` 为基线重新整合，保留主分支已有的充值订单主动查单与刷新状态功能，避免旧分支覆盖较新的页面能力。
- 验证边界：待本次提交后的 CI 运行；未将无 CI 记录视为通过。

## 2026-11-27（网站后台业务页面整体铺开）

- **目标调整**：按项目所有者要求，优先完成整套网站后台页面覆盖，再集中深入群管细节；不在单个赞助商模块上提前展开深度实现。
- **页面覆盖**：新增统一业务工作区页面，并为代理管理、代理等级、佣金、代理 API、套餐、订单、支付、授权、财务、AI 审核、定时任务、数据统计、操作审计，以及平台代理审核、平台套餐、平台订单、支付渠道、全站授权、AI 服务配置和平台审计建立独立路由视图。
- **页面结构**：各模块具备专属标题/说明、指标卡占位、业务标签页、搜索与周期筛选、数据表字段、功能范围说明及设置区域；机器人赞助商放在机器人工作区。
- **真实性边界**：上述新业务页目前完成的是页面结构和交互布局，数据读写 API 尚未实现。指标不填充虚构数字，写入/导出操作在后端接口完成前保持禁用；页面明确显示等待真实数据接入。
- **路由**：业务模块路由统一进入业务工作区；已存在的个人中心、账号安全、Bot、群组、群组成员/规则/日志和平台用户管理页面继续使用各自页面。
- **UI**：沿用现有 shadcn/ui Badge、Button、Card、Input、Separator 等官方组件和 lucide-react 图标，不引入其他 UI 库。
- **验证**：本批代码提交后等待 GitHub Actions 前端类型检查/构建、Go 测试与 Docker 构建；不得在 CI 完成前宣称验证通过。
- **下一步**：继续按模块补真实后端和前端闭环，优先代理与套餐/订单/授权的基础数据模型和 API，再扩展支付/财务及其他运营模块。

## 2026-11-27（赞助商需求归属澄清与导航调整）

- **需求澄清**：项目所有者确认赞助商是用户接入的群管机器人功能，不是平台级赞助/广告管理。
- **触发模型**：多个赞助商可同时存在；定时推送、新成员入群、群聊沉寂达到阈值后重新发言等触发条件可独立启停并同时生效，需分别设置间隔/冷却，防止消息刷屏。
- **内容模型**：赞助商名称、可选图片/头像、介绍文案、文字/展示颜色、按钮文案和跳转 URL；群内消息明确标注“赞助商”，通过 Telegram Inline Keyboard URL 按钮跳转。
- **导航调整**：侧边栏入口改为“工作台 → 机器人赞助商”，原业务管理“赞助商管理”和平台管理“平台赞助商”入口移除，开发中页面范围说明同步调整。
- **文档**：更新 `docs/REQUIREMENTS.md` 与 `docs/DEVELOPMENT-PLAN.md`，明确网站与 Telegram 群管 Bot 共用配置和数据。
- **当前边界**：本次完成需求基线和导航归属校准；赞助商数据库、触发调度器、消息渲染、统计和 Telegram Inline Keyboard 配置流程尚未实现，不能标记为已上线。
- **组件规范**：导航继续使用 lucide-react 图标和既有 shadcn/ui Button/Badge/Separator，不新增 UI 组件库或自建基础控件。

## 2026-11-27（警告递进处罚执行记录与手动重试第一阶段）

- **执行记录查询**：新增按 tenant/group/member 三重范围过滤的执行记录查询服务与 API；网站成员警告面板同步展示每条递进处罚的状态、动作、警告次数、失败原因和更新时间。
- **失败重试**：新增失败记录手动重试 API。数据库使用 status='failed' 条件更新原子抢占，防止并发重复重试；重新执行时复用现有成员处罚服务，实时检查 Bot 管理员身份、can_restrict_members 权限和目标成员是否为管理员/群主。
- **安全修正**：重试 SQL 在执行 Telegram 操作之前就限定 tenant_id、group_id、telegram_user_id 和 execution_id；不能通过伪造路径成员 ID 触发其他成员的处罚记录。
- **涉及文件**：internal/bots/warning_escalation_history.go、internal/httpapi/handler.go、internal/httpapi/warning_escalation.go、src/lib/api.ts、src/pages/GroupMembersPage.tsx、docs/API.md。
- **当前边界**：目前是网站端手动重试，不是自动重试队列；processing 状态崩溃恢复、退避调度、自动 worker 和 Telegram 真实群组验收仍未完成。失败重试依旧受实时 Telegram 权限保护。
- **验证**：代码与文档已提交 main；当前未取得本批对应 GitHub Actions 结果，不能标记 Go/PostgreSQL 测试或前端构建通过。尚未进行真实 Telegram 群组联调。

## 2026-11-27（群成员警告递进处罚执行链路第一阶段）

- **执行接入**：新增 ApplyWarningEscalation，网站端手动添加警告和 Telegram 群管 Bot 的“添加警告”按钮都会在警告落库后评估当前群启用的递进规则。
- **阈值处理**：每条规则只选取当前警告总数已达到的最高档位；未达到任何阈值时不执行处罚。
- **安全保护**：执行时复用 ModerateGroupMember，重新查询 Bot 当前管理员身份和 can_restrict_members 权限，并通过 Telegram getChatMember 拒绝处罚群主/管理员；不会使用成员表中的权限快照作为授权依据。
- **幂等与审计**：新增 migration 000018（internal 与根 migrations 同步），按 tenant/group/rule/user/warning_count 唯一约束防止同一档位重复执行；记录执行状态、动作和失败原因。
- **异常边界**：警告记录会先保存；自动处罚失败不会回滚警告，服务端记录失败日志，Telegram 端提示检查权限/成员状态。当前尚未实现失败自动重试和执行记录查询页。
- **涉及文件**：internal/bots/warning_escalation.go、internal/httpapi/handler.go、internal/telegramruntime/rules_engine.go、internal/database/migrations/000018_group_warning_escalation_events.*.sql、migrations/000018_group_warning_escalation_events.*.sql、docs/DEVELOPMENT-PLAN.md。
- **测试**：本次提交后由 GitHub Actions 执行 Go/PostgreSQL 测试、go vet 和前端构建；当前尚未获得本次提交对应的 CI 结果，也未进行真实 Telegram 测试群联调。
- **下一步**：补充递进策略阈值/幂等单元测试、失败重试与执行记录查询，再做真实 Telegram 群组验收。

## 2026-11-26（Telegram 群管 Bot 成员管理第一阶段）

- **功能**：群管 Bot 主菜单新增“成员管理”，并提供 `/members` 快捷命令。
- **成员列表**：按当前租户和群组读取最近活跃的 10 名普通成员，排除 Bot 账号；没有成员数据时明确提示需要等待 Telegram 成员更新采集。
- **处罚交互**：支持“禁言 30 分钟”“封禁”“解除禁言”“解除封禁”，按成员当前状态显示可用操作；先展示确认/取消按钮，只有主人再次确认后才执行。
- **安全**：回调校验动作、阶段和 Telegram 用户 ID；每次 callback 都重新校验绑定主人身份；通过 Telegram 官方 Update 的用户 ID 定位平台账号；复用现有成员处罚服务，实时校验 Bot 的 restrict 权限、禁止处罚管理员/群主，并沿用审计日志。
- **测试**：新增 callback payload 校验测试，覆盖合法禁言/封禁/解除禁言/解除封禁、零/负 ID、非法动作、非法 ID 和无关 callback，并覆盖 `/members` 命令解析。当前仅已提交自动化测试代码，尚未获得 GitHub Actions 最新运行结果，也未进行真实 Telegram 群聊端到端验收。
- **涉及文件**：`internal/telegramruntime/rules_engine.go`、`internal/telegramruntime/rules_engine_test.go`、`docs/DEVELOPMENT-PLAN.md`。
- **下一步**：继续补齐成员分页、解封/解除禁言和处罚历史；随后推进 Telegram 群规创建/编辑交互，并在真实测试群验证权限与回调流程。

## 2026-11-26（部署验收状态校准）

- **项目所有者确认**：Docker 一键部署已在真实服务器完成测试，运行正常；本项按已完成处理。
- **端口决策**：Web 宿主机端口固定为 18680，不再实现自动分配或自动切换端口；部署时应检查端口冲突并给出明确错误。
- **菜单优化状态**：欢迎消息真实换行、平台用途介绍、Reply Keyboard 常驻入口及注册/账号信息/添加群管 Bot/帮助菜单已提交代码并记录测试；真实 Telegram 客户端展示以部署环境验收为准。
- **文档**：同步校准 `docs/DEVELOPMENT-PLAN.md` 的部署完成状态和固定端口要求。
- **测试**：本次仅修正文档状态，没有改动部署脚本或业务代码；部署测试结果由项目所有者确认，本次未重新执行部署。
- **下一步**：继续按需求基线推进尚未完成的群管双端交互、规则管理与成员管理功能；每批代码同步补充自动化测试和开发日志。

## 2026-11-26（Telegram 平台 Bot 欢迎菜单优化与群规双端控制）

- **欢迎文案与换行**：修复平台 Bot 欢迎消息中 `\\n` 被当作普通字符显示的问题，改为 Go 字符串中的真实换行转义；文案补充平台定位、多 Bot/多群管理方式、已实现功能范围和注册→添加 Bot→加入群组→授予权限的使用步骤。
- **常驻菜单**：在欢迎消息的 Inline Keyboard 之外，单独发送 Telegram ReplyKeyboardMarkup，将平台介绍、开始注册、账号信息、添加群管 Bot、使用帮助和取消操作固定在聊天输入框下方。Inline Keyboard 与 Reply Keyboard 分开发送，避免 Telegram API 不支持的混合键盘结构。
- **菜单交互**：常驻菜单文本被映射到与 Inline Keyboard 相同的处理动作；账号已存在的用户再次 `/start` 也会重新展示欢迎介绍与菜单。
- **群管功能增量**：群组菜单“规则管理”列出当前群最多 20 条规则及启用状态；绑定主人可直接通过按钮启用/停用规则。更新语句按 tenant_id、group_id 和规则 UUID 限定，避免跨群/跨租户写入；创建和编辑规则内容仍通过网站完成。
- **安全与测试**：回调必须来自已绑定主人；增加规则 UUID 校验，并防止 callback sender 缺失时解引用；新增欢迎文案真实换行/功能介绍、常驻键盘结构和规则 UUID 测试。
- **文档**：同步更新 `docs/API.md`、`docs/DEVELOPMENT-PLAN.md`。
- **边界**：群管 Telegram 端目前支持查看规则和启停，不支持在 Telegram 中创建/编辑规则，也尚未提供成员处罚按钮流程；真实 Telegram 客户端键盘显示和实际群内权限仍需部署后验收。

## 2026-11-26（群管 Bot 统一主人身份与平台注册引导）

- **统一主人身份**：群管运行时不再依赖每个 Bot 单独设置主人。所有 Bot 根据自身 tenant_id 查询已绑定的活跃平台用户，并使用 Telegram 官方 Update 的 from.id 做精确身份匹配；同一租户下的多个 Bot 自动共享同一个绑定账号。
- **未绑定提示**：如果租户尚无活跃 Telegram 绑定身份，群管 Bot 在主人菜单、规则查看和权限状态操作时提示先登录网站并前往“账号设置 → 账号关联”完成绑定；其他 Telegram 用户无法冒充主人调用这些操作。
- **平台注册流程**：首次私聊 /start 现在只展示 TG-Group 平台介绍和 Inline Keyboard 菜单，不会自动创建账号。用户明确点击“开始注册”后才创建账号，并在成功后一次性私聊发送可复制的用户 ID/初始密码。
- **重复点击保护**：重复点击注册回调不会创建第二个账号；已有账号返回账号入口。保留 /start <challenge> 作为网站账号关联的 Telegram 深链协议入口。
- **测试**：新增群管主人身份判定单元测试、平台注册菜单回调测试；现有代码仍需以本次 GitHub Actions Go/PostgreSQL 测试、go vet 和前端构建结果作为最终验证。
- **文档**：同步更新 docs/API.md、docs/DEVELOPMENT-PLAN.md，记录绑定身份规则、注册流程和剩余群管双端工作。
- **边界**：本次主人身份校验覆盖现有群管 Bot 菜单、规则查看、权限状态入口；尚未完成规则编辑、成员处罚交互等完整管理流程。真实 Telegram 私聊/群聊端到端体验仍需部署后实测。

# TG-Group 开发日志

## 2026-11-26（平台注册管理 Bot：Telegram 自助注册第一阶段）

- **业务实现**：平台专用 Telegram Bot 收到用户私聊 `/start` 后，调用认证服务创建普通平台账号；Telegram ID 在创建事务中直接写入用户记录，避免先注册再绑定的竞态。为账号生成随机初始密码，bcrypt 哈希保存；Bot 私聊一次性返回用户 UUID 和初始密码。
- **账号查询**：新增按 Telegram ID 查询本人账号摘要的服务方法，Bot 支持 `/account` 查询用户 ID、登录账号、邮箱、昵称和角色；未绑定身份无法查询其他用户资料。
- **账号登录**：网站登录接口现在允许使用用户 UUID 或邮箱作为账号标识；登录页面提示支持“邮箱、用户 ID 或管理员账号”。Telegram 注册用户可用 Bot 返回的用户 ID + 初始密码登录。
- **重复注册保护**：使用 PostgreSQL advisory transaction lock 串行化相同 Telegram ID 的注册；数据库唯一约束作为最终保护。重复 /start 不创建第二个账号，提示用户使用原账号。
- **身份绑定兼容**：保留网站注册用户的 `/start <challenge>` 一次性绑定流程；Bot 只处理用户私聊，忽略群聊和机器人账号；绑定失败会返回明确提示。
- **测试**：新增 PostgreSQL 集成测试覆盖 Telegram 注册、重复注册拒绝、用户 ID 登录、身份绑定和按 Telegram ID 查询账号。需等待 CI 中 Go/PostgreSQL 测试、go vet 与前端构建结果；未在真实 Telegram Bot 上联调。
- **安全说明**：初始密码仅由 Bot 私聊发送一次，日志不记录密码或 Token；平台 Bot 仍由 `TELEGRAM_AUTH_BOT_TOKEN` 与 `TELEGRAM_AUTH_BOT_USERNAME` 环境变量配置，管理员可视化配置尚未实现。注册菜单、套餐查询/购买、提交群管 Bot Token 等流程仍待开发。
- **部署接线**：Compose API 容器增加可选的 `TELEGRAM_AUTH_BOT_TOKEN` / `TELEGRAM_AUTH_BOT_USERNAME` 环境变量映射，宿主机 `.env` 使用 `TG_GROUP_TELEGRAM_AUTH_BOT_TOKEN` / `TG_GROUP_TELEGRAM_AUTH_BOT_USERNAME`；更新 README 配置说明。管理员网页配置尚未实现。
- **涉及文件**：`deploy/docker-compose.yml`、`README.md`、`internal/auth/telegram_register.go`、`internal/auth/service.go`、`internal/auth/service_integration_test.go`、`internal/telegramauthbot/poller.go`、`src/pages/LoginPage.tsx`、`docs/API.md`、`docs/DEVELOPMENT-PLAN.md`。
- **下一步**：完成管理员可视化平台 Bot 配置（加密存储与运行时安全重载），再开发注册 Bot Inline Keyboard 主菜单、用户/套餐/群管 Bot 账户管理对话，并补齐真实 Bot 联调。


## 2026-11-26（管理后台导航与登录设备会话修复）

- **用户反馈**：已登录工作台没有持久侧边栏，点击品牌区域会回到公开首页；登录设备列表把同一浏览器每次 15 分钟 Token 续期都记为一台新设备；用户添加的群管 Bot 已保存但没有通用指令菜单。
- **前端导航**：新增 `src/components/DashboardLayout.tsx`，使用仓库 shadcn/ui 官方 Button、Badge、Separator 组合统一控制台框架；桌面端固定侧边栏、移动端抽屉导航，提供首页、机器人、群组、账号安全、登录设备和安全日志入口。所有 /dashboard 路由统一套用布局。
- **首页跳转修复**：Dashboard 品牌链接由公开首页 `/` 改为受保护工作台 `/dashboard`；登录页检测当前浏览器已有的有效会话，自动恢复进入工作台，避免用户从公开首页再次点击登录后重复输入密码。
- **会话修复**：Refresh Token 轮换不再每 15 分钟插入一条新的 `user_sessions`；改为在同一个 refresh family 内更新现有设备会话的 access token 摘要、过期时间和最近 User-Agent/IP，设备记录 ID 保持不变。历史上已生成的重复记录不会自动合并或删除。
- **测试**：扩展 PostgreSQL 集成测试，断言 refresh 前后的当前设备 session ID 保持一致；需要 CI 的 Go/PostgreSQL 测试、go vet 和前端构建结果确认。
- **尚未完成**：平台管理员设置页面及平台注册/身份 Bot 的数据库配置尚未实现；平台身份 Bot 与用户群管 Bot 是不同职责，不应混用同一 Token。群管 Bot 当前运行时主要处理群组发现、消息记录、已配置规则和验证回调，并没有完整通用命令菜单/双端管理工作流，因此“添加成功”不代表已具备完整指令交互。真实 Telegram Bot 联调仍需逐项验收。
- **涉及文件**：`src/App.tsx`、`src/components/DashboardLayout.tsx`、`src/pages/DashboardPage.tsx`、`internal/auth/refresh.go`、`internal/auth/service_integration_test.go`、`docs/DEVELOPMENT-PLAN.md`、`docs/DEVELOPMENT-LOG.md`。
- **下一步**：验证 CI；继续建设平台管理员设置和 Telegram 注册管理 Bot 对话流程，再逐项完成群管 Bot 命令菜单及功能双端闭环。


所有代码、配置、依赖、测试、修复和部署变更均须在此记录。只记录已实际发生并可验证的工作，不将计划标为完成。

## 2026-11-25

### 文档初始化
- **变更**：建立产品需求基线和开发计划。
- **新增文件**：
  - `docs/REQUIREMENTS.md`：产品定位、注册入口、账号唯一性、多租户、群管功能矩阵、双端等价要求、支付、CAP、赞助商、AI、shadcn/ui 强制规范、Docker 交付和验收纪律。
  - `docs/DEVELOPMENT-PLAN.md`：按工程底座、身份租户、支付、Bot/群组、群管双端、CAP/赞助商/AI、部署交付拆分阶段。
- **仓库**：`seanldnet/Tg-group`，默认分支 `main`。
- **提交**：`3dcd7d525a464bf81457a38750272853d087c1c6`（需求文档）。
- **测试**：已确认需求文档写入 GitHub 成功；尚未有应用代码，因此无构建/功能测试结果。
- **状态**：文档基线已创建；应用开发尚未开始。
- **待办**：写入开发计划与本日志；开始 React + TypeScript + shadcn/ui 工程底座。后端技术栈仍需确认，不在未确认情况下擅自选择。


### 前端工程底座（第一步）
- **变更**：向仓库写入 React + TypeScript + Vite 前端基础文件。
- **新增文件**：`package.json`、`index.html`、`tsconfig.json`、`tsconfig.app.json`、`tsconfig.node.json`、`vite.config.ts`、`src/main.tsx`、`src/App.tsx`、`src/index.css`、`.gitignore`、`README.md`。
- **UI 约束**：当前仅放置工程占位入口，没有自建业务 UI 控件；后续界面必须通过 shadcn/ui 官方 CLI 添加的官方组件组合实现。
- **官方依据**：shadcn/ui Vite 安装指南与 CLI 文档： https://ui.shadcn.com/docs/installation/vite 、https://ui.shadcn.com/docs/cli 。当前官方流程采用 `shadcn@latest` CLI。
- **测试**：尚未执行 `pnpm install`、shadcn CLI、typecheck 或 production build。尝试在执行环境克隆 GitHub 仓库时因 DNS/网络不可用失败，因此不能声称构建通过。
- **状态**：基础文件已写入 GitHub；shadcn/ui CLI 初始化和官方组件落盘仍待执行；后端尚未开始。
- **下一步**：在可联网的构建/开发环境运行官方 shadcn CLI，安装官方组件并完成构建验证；随后继续建立前端页面框架。后端技术栈需先确认。


### 需求条款澄清
- **变更**：将“首次登录强制修改密码”明确标记为安全建议/待项目所有者确认，避免把尚未明确确认的建议写成已定需求。
- **文件**：`docs/REQUIREMENTS.md`。
- **测试**：已通过 GitHub 文件读取/更新确认写入；未涉及代码构建。


### 后端语言确认
- **变更**：项目所有者明确指定后端使用 Go（Golang）。
- **文件**：同步更新 `docs/REQUIREMENTS.md`、`docs/DEVELOPMENT-PLAN.md` 与 `README.md`。
- **技术边界**：Go 作为后端语言已确定；HTTP 框架/路由库、模块边界及异步任务实现仍需结合 Telegram Bot、Webhook、队列、支付与 AI 适配需求评估，不在未评估前擅自固化。
- **测试**：本次仅更新项目文档，尚未创建 Go 源码、安装依赖或运行 Go 测试；不代表后端工程已搭建。
- **下一步**：完成 Go 后端架构选型并建立可运行工程骨架，再配置 PostgreSQL/Redis 连接、迁移和基础健康检查。


### Go 后端基础服务（第一批代码）
- **变更**：建立 Go 模块与最小可运行 HTTP 服务，使用 Go 标准库 `net/http`，未引入第三方 Go Web 框架。
- **新增文件**：
  - `go.mod`
  - `cmd/api/main.go`：服务启动、JSON 结构化日志、SIGINT/SIGTERM 监听及优雅停机。
  - `internal/config/config.go`：读取 HTTP 端口和运行环境，校验端口范围。
  - `internal/config/config_test.go`：默认配置与非法端口测试。
  - `internal/httpapi/handler.go`：`GET /healthz` 健康检查端点。
  - `internal/httpapi/handler_test.go`：健康检查响应和未知路由 404 测试。
- **运行配置**：默认监听 `:8080`；可通过 `TG_GROUP_HTTP_PORT` 与 `TG_GROUP_ENV` 配置。
- **验证**：在临时本地工作目录按仓库源码建立同一 Go module，执行 `gofmt -w .`、`go test ./...`、`go vet ./...`，均通过。配置包 2 项测试、HTTP API 包 2 项测试通过；main 包无独立测试。
- **边界**：本批仅完成服务底座和健康检查；尚未接入 PostgreSQL、Redis、认证、租户、Telegram Bot 或业务 API。临时目录验证不等于已在 GitHub checkout 中构建。
- **下一步**：建立数据库迁移与 PostgreSQL/Redis 连接层，再实现认证和租户模型；前端继续严格按 shadcn/ui 官方 CLI 生成组件。


### PostgreSQL 身份数据模型与首页内容（第二批）
- **新增**：`migrations/000001_identity.up.sql`、`migrations/000001_identity.down.sql`，建立 tenants、users、user_sessions、audit_logs 四张基础表，包含 Telegram ID / email 唯一约束及租户关联。
- **新增**：`internal/database/database.go`，使用 pgx/v5 建立连接池、Ping 和嵌入式版本迁移执行器；迁移版本写入 schema_migrations，重复启动不会重复执行已登记迁移。
- **新增**：`internal/database/migrations/000001_identity.up.sql`，供 Go embed 在二进制内携带迁移文件。
- **修改**：配置增加 DATABASE_URL；服务启动时配置了数据库地址便连接 PostgreSQL 并自动执行迁移，未配置则保留 API-only 模式并输出警告。
- **新增**：`docs/HOMEPAGE-CONTENT.md`，首页首屏、产品价值、功能介绍和建设中状态文案；明确不宣传尚未上线的功能。
- **新增**：`.github/workflows/ci.yml`，推送 main / PR 时执行 gofmt 检查、go test 和 go vet。
- **验证边界**：GitHub 文件写入成功；当前执行环境有 Go 1.23.2，但 pgx/v5 与 x/crypto 依赖未缓存且无法访问外网，因此本批尚未在本地完成编译、测试。CI 工作流已写入，尚无云端运行结果，不能标记测试通过。
- **前端首页状态**：已完成首页介绍文案，尚未生成实际页面。由于当前环境没有 pnpm 且无法访问 npm，shadcn/ui 官方 CLI 仍未运行；为遵守“只能使用官方 shadcn/ui 组件”的要求，本批没有自行编写任何 UI 控件或伪造首页组件。
- **下一步**：补齐数据库集成测试与注册/登录 API，再在可联网环境执行官方 shadcn CLI，落地首页及登录注册页面。


### 注册登录 API 与会话认证（第三批）
- **新增**：`internal/auth/service.go`，实现邮箱注册、bcrypt 密码哈希、登录校验、随机 Bearer 会话 token、仅保存 token SHA-256 摘要、会话认证和退出撤销；会话有效期 30 天。
- **新增**：`internal/auth/service_test.go`，覆盖邮箱校验、随机 token 和客户端 IP 解析的单元测试。
- **修改**：`internal/httpapi/handler.go`，新增注册、登录、当前用户、退出登录接口；JSON 请求限制 1 MiB、拒绝未知字段和多余 JSON 内容；未配置数据库时返回 503。
- **修改**：`cmd/api/main.go`，数据库启动成功后注入认证服务。
- **修改**：身份迁移允许一个租户关联多个用户；注册仍为每个新用户创建独立租户，后续可扩展租户邀请/成员管理。
- **新增**：`docs/API.md`，记录当前已实现 API 的路径、参数、鉴权方式和未实现边界。
- **CI 修复**：上一轮格式检查失败原因是部分 Go 源码未 gofmt；CI 改为执行 gofmt、go mod tidy，再执行 go test 和 go vet。新一轮云端任务已启动，当前等待结果。
- **安全边界**：当前尚未实现 refresh token、密码找回、邮箱验证、登录限流、Telegram ID 绑定和业务角色授权；认证代码尚未完成 PostgreSQL 集成测试，不能宣称端到端认证已验收。
- **前端**：仍只有工程占位入口；shadcn/ui 官方 CLI 尚未执行，不能开始编写页面 UI 以免违反官方组件约束。


### shadcn/ui 官方组件落地与首页页面（第四批）
- **官方 CLI 实际执行**：通过 GitHub Actions 的 Node 22 / pnpm 10 环境运行 `pnpm dlx shadcn@latest init --base radix --preset nova --yes`，并运行官方 `add` 命令添加基础组件；不是手工复制或仿写组件。
- **官方生成文件**：`components.json`、`pnpm-lock.yaml`、`src/components/ui/` 下的 Badge、Button、Card、Dialog、DropdownMenu、Input、Label、Select、Separator、Skeleton、Sonner、Switch、Table、Tabs、Textarea、Tooltip。
- **路径修正**：首次 CLI 生成时发现根 `tsconfig.json` 缺少 paths，导致官方文件落在错误的 `@/` 目录；已将 `@/* -> ./src/*` 同步到根 tsconfig，并重新通过官方 CLI 生成到 `src/components/ui/`，错误目录已清理。
- **首页实现**：`src/App.tsx` 已改为 TG-Group 产品介绍首页，包含首屏、功能模块、产品原则、开发状态和 GitHub 入口；基础按钮、徽标和卡片全部导入官方 shadcn/ui 组件。页面明确标注产品示意与建设中状态，不把未接入的 Bot/群组数据伪装成真实数据。
- **构建验证**：官方组件生成后的 CLI 工作流完成 `pnpm build`；首页提交后的 CI 前端 job（Node 22、pnpm install --frozen-lockfile、`pnpm build`）已通过。
- **后端验证**：Go + PostgreSQL 集成测试已通过，覆盖注册、邮箱重复、登录、token 认证和退出撤销；`go vet ./...` 通过。
- **CI 调整**：`.github/workflows/ci.yml` 现包含 Go/PostgreSQL 后端测试与前端生产构建两个 job。
- **下一步**：实现前端注册/登录页面并接通当前认证 API；随后补充 refresh token、密码找回、邮箱验证、登录限流和 Telegram ID 绑定。


### 网站注册/登录与账号工作台（第五批）
- **新增**：`src/lib/api.ts`，封装注册、登录、当前用户和退出登录请求；会话 token 暂存在浏览器 sessionStorage。
- **新增**：`src/pages/LoginPage.tsx`、`src/pages/RegisterPage.tsx`，使用官方 shadcn/ui Input、Label、Button、Card、Badge 组件构建表单并连接 Go API。
- **新增**：`src/pages/DashboardPage.tsx`，登录后查询当前用户资料，展示账号/租户信息，并支持退出登录。
- **修改**：`src/App.tsx` 增加首页、`/login`、`/register`、`/dashboard` 路径分发；首页增加登录和注册入口。
- **修改**：`vite.config.ts` 增加开发环境 `/api` 代理，默认转发到 `127.0.0.1:8080`，可用 `TG_GROUP_API_PROXY` 覆盖。
- **新增**：`compose.dev.yml` 提供 PostgreSQL 16 与 Redis 7 本地依赖；`Makefile` 提供常用开发命令；`docs/LOCAL-TESTING.md` 说明本地启动与测试流程。Redis 目前仅作为开发依赖，尚未由 Go 服务使用。
- **验证**：前端 CI job 已完成 `pnpm install --frozen-lockfile` 和 `pnpm build`，通过。Go/PostgreSQL 集成测试、`go vet ./...` 与前端 `pnpm build` 均在 GitHub Actions run `45633604003` 中通过；该 run 同时验证了注册/登录页面的 TypeScript 编译与生产构建。
- **安全边界**：前端 token 当前存储于 sessionStorage，属于第一版开发实现；后续应评估改为 HttpOnly Secure Cookie，并补充 CSRF 防护、限流、邮箱验证与 refresh token。


## 2026-11-26

### Telegram Bot Token 管理 API（第六批，首个可管理闭环）
- **新增迁移**：migrations/000002_telegram_bots.up.sql 与 internal/database/migrations/000002_telegram_bots.up.sql，创建租户归属的 Bot 登记表，Bot Telegram ID 与 Token 指纹全局唯一；保存 AES-GCM 密文与 nonce，不保存 Token 明文。
- **新增服务**：internal/bots/service.go，调用 Telegram Bot API getMe 验证 Token，实现加密保存、租户范围列表、启停状态、同一 Bot 身份的 Token 轮换、解绑及供内部运行时读取的租户范围解密接口。
- **新增 API**：GET/POST /api/v1/bots、PATCH /api/v1/bots/{botID}/status、PUT /api/v1/bots/{botID}/token、DELETE /api/v1/bots/{botID}；均要求 Bearer 会话并以当前用户 tenant_id 作为数据边界。API 响应不返回 Token。
- **配置**：新增 BOT_TOKEN_ENCRYPTION_KEY，必须为 Base64 编码的 32 字节密钥。未配置时 Bot 管理关闭；密钥必须持久保存，不能每次重启重新生成。
- **数据库迁移并发保护**：迁移执行器增加 PostgreSQL advisory lock，避免多个实例/测试并行启动时同时执行同一迁移。
- **测试**：新增 AES-GCM 密文篡改检测、密钥格式单元测试，以及 PostgreSQL Bot 添加/列表/启停/轮换/解绑和跨租户隔离集成测试（依赖 CI 提供 TEST_DATABASE_URL）。
- **文档**：更新 docs/API.md、docs/LOCAL-TESTING.md，记录 API、加密密钥和未完成的 Bot 运行时边界。
- **安全/功能边界**：目前仅完成 Bot 资产登记与管理；尚未实现长轮询/Webhook worker、群组自动发现、Bot 管理员权限检查或群管消息处理。平台侧 active/disabled 状态暂不等于实际 Telegram 收发状态。
- **验证状态**：变更已推送 main，GitHub Actions CI 正在执行；待确认 Go 集成测试、Vet 和前端构建结果后再更新为通过。


### Telegram Bot 管理前端（第七批）
- **新增**：src/pages/BotsPage.tsx，使用已由 shadcn/ui 官方 CLI 生成的 Dialog、Input、Label、Button、Badge、Card、Table 组件，提供 Bot 列表、添加 Token、启停、轮换和解绑操作。
- **修改**：src/lib/api.ts 增加 Bot API 类型与请求方法；src/App.tsx 增加 /dashboard/bots 路由；Dashboard 工作台增加 Bot 管理入口。
- **界面安全**：Token 输入框使用 password 类型；API 响应不含 Token；列表不展示密钥。解绑前要求用户确认。
- **CI 发现并修复**：前端首次构建发现 authenticatedHeaders 返回值推断类型不满足 HeadersInit；明确标注 Record<string,string> 后，GitHub Actions run 45704609255 的前端 build 已通过。
- **后端验证**：GitHub Actions run 45704549842 中 Go 集成测试与 go vet 已通过，覆盖 Bot 生命周期、密文不落明文和跨租户查询隔离。之后补充了停用 Bot 禁止运行时读取 Token 的保护及对应测试，更新后的完整 CI 仍在执行。


### Bot 操作审计与停用保护补强
- **修改**：Bot 添加、启停、Token 轮换、解绑均在同一 PostgreSQL 事务内写入 audit_logs；任一审计写入失败，业务事务回滚，避免操作成功但没有审计记录。
- **修改**：内部 GetToken 仅允许 active 状态的 Bot 读取明文 Token；disabled 状态无法被运行时取出 Token。Telegram 返回 429 或 5xx 时映射为服务暂不可用，不误报 Token 无效。
- **测试**：PostgreSQL 集成测试补充停用状态禁止读取 Token、五类 Bot 生命周期审计记录数量校验；HTTP 测试补充 Bot 服务未配置时各管理路由返回 503。
- **验证状态**：GitHub Actions run 45705033278（commit 7e397920a656adabc7426885767d317d4988e542）Go 测试、PostgreSQL 集成测试、go vet 与前端生产构建均通过；CI 两个 job 均为 success。

- **验收结果补充**：Bot 生命周期的添加、启停、Token 轮换和解绑均以事务方式写入 audit_logs；CI 已验证完整生命周期审计记录数和跨租户隔离。

### Telegram 长轮询运行时与群组自动发现（第八批）
- **新增迁移**：migrations/000003_telegram_groups.up.sql 与 internal/database/migrations/000003_telegram_groups.up.sql；为 Bot 保存 update offset，并新增按租户、Bot 隔离的群组资产表。
- **新增运行时**：internal/telegramruntime/poller.go；API 进程启动后自动扫描 active Bot，为每个 Bot 启动独立 getUpdates 长轮询 worker；每 15 秒协调新增、停用和解绑的 Bot worker。
- **更新处理**：订阅 message、edited_message、channel_post、my_chat_member；识别 group/supergroup/channel 并 upsert 群组资产；每条 update 成功持久化后推进 offset，数据库写入失败时不推进 offset，避免丢失群组事件。
- **生命周期**：长轮询 worker 使用服务 context，收到 SIGINT/SIGTERM 时随 API 优雅停机；Token 不写日志，Telegram 请求错误不输出包含 Token 的 URL。
- **测试**：新增 poller 单元测试，覆盖私聊过滤、普通群/超级群/频道识别和 update chat 提取。
- **功能边界**：本批采用 Telegram getUpdates 长轮询模式；尚未实现 Webhook 模式切换、群组列表管理 API/前端、管理员权限检测、成员事件处理与群管规则执行。Bot 必须被添加到群组/频道并产生受支持的更新，才能被发现；频道更新还取决于 Bot 的权限与 Telegram 投递行为。
- **验证状态**：源码和文档已提交 main；等待 GitHub Actions 对 Go 编译、单元/集成测试、Vet 与前端构建执行结果。未进行真实 Telegram Token 联调，不能宣称真实群组接收已验收。


### 群组查询 API 与网站列表页（第九批）
- **后端**：新增 `GET /api/v1/groups`，从 telegram_groups 查询当前用户租户的群组资产；SQL 强制 tenant_id 过滤，不接受客户端指定租户。
- **前端 API**：src/lib/api.ts 增加 TelegramGroup 类型和 listGroups 请求方法。
- **前端页面**：新增 src/pages/GroupsPage.tsx，基于已由官方 shadcn/ui CLI 生成的 Card、Badge、Button、Table 展示群组标题、Chat ID、类型、来源 Bot 和最近发现时间；增加空状态与刷新。
- **工作台导航**：/dashboard 增加群组列表入口；新增 /dashboard/groups 路由。
- **文案修正**：Bot 管理页面说明更新为后台长轮询运行时已启动，不再显示“尚未启动消息收发 worker”。
- **测试**：HTTP handler 测试覆盖未配置 Bot 服务时群组列表 API 返回 503；poller 单元测试覆盖群组类型识别。
- **验证状态**：代码与文档已提交 main；GitHub Actions Go/PostgreSQL 测试和前端构建正在运行，尚未将本批标记为 CI 通过。真实 Telegram 群组联调仍需部署环境中的有效 Bot Token。


### 群组离开/封禁状态追踪
- **更新解析**：读取 my_chat_member.new_chat_member.status；Bot 离开群组时将群组状态更新为 left，被封禁时更新为 kicked，重新加入后恢复 active。
- **测试**：新增会员状态转换单元测试，覆盖 member、administrator、left、kicked。
- **验证**：已写入 main；Go CI 对本次最新代码仍在执行，等待最终结果。


### Telegram worker 关闭顺序修复
- **修改**：API 收到终止信号后，除关闭 HTTP server 外，还等待 Telegram polling manager 取消并回收各 Bot worker，再允许 PostgreSQL 连接池关闭；避免 worker 在数据库已关闭后仍执行收尾操作。
- **测试状态**：本次变更已推送 main，GitHub Actions CI 正在执行。


### Telegram 群消息事件日志（第十批）
- **数据库**：新增 `internal/database/migrations/000004_telegram_message_events.up.sql`，建立租户、Bot、群组关联的消息事件表；记录 update/message ID、发送者 Telegram ID/用户名/显示名称、消息类型、文本/Caption、Telegram 发送时间与平台接收时间，并为群组时间线和发送者查询建立索引；增加对应 down SQL。
- **运行时**：扩展 Telegram Update 解析，处理 message、edited_message、channel_post；群组事件先 upsert 群组，再幂等写入消息日志，数据库写入失败不推进 update offset。
- **内容边界**：文字与 Caption 最多保存 4096 字符；图片/文件/视频/贴纸/语音等只保存类型和 Caption，不下载媒体文件。当前没有自动保留期限，删除 Bot/群组时外键级联清理日志。
- **后端 API**：新增 `GET /api/v1/groups/{groupID}/events?limit=50`，limit 允许 1–100，SQL 按当前租户与群组 ID 双重过滤。
- **前端**：新增 GroupEventsPage，群组列表增加“消息日志”入口；展示发送者、Telegram 用户 ID、消息类型、内容和时间，组件继续使用官方 shadcn/ui。
- **测试**：新增消息类型/发送者名称解析单测；PostgreSQL 集成测试覆盖消息日志查询和跨租户隔离；HTTP 测试覆盖服务未配置时日志接口返回 503。
- **文档**：更新 API、开发计划和本地测试说明，明确消息内容存储范围及尚未实现的保留期限/搜索/分页/导出。
- **验证状态**：所有代码与文档已写入 main；尚未取得本批最新 GitHub Actions 最终结果，因此暂不标记 CI 通过。真实 Telegram 消息收发仍需测试 Bot 和测试群组联调。


- **日志内容安全修正**：消息文本上限按 Unicode 字符截断，避免按 UTF-8 字节截断导致多字节字符损坏；仍限制单条日志文本最大 4096 个字符。
- **Telegram 可见性说明**：API 文档补充 Bot 群组隐私模式限制；若需要完整群消息日志，需按 Telegram 官方规则关闭隐私模式或授予 Bot 群管理员权限，不能仅凭 Bot 已加入群组就假设能收到全部普通消息。
- **CI 验证结果**：GitHub Actions run `45709322432`（代码提交 `8a0e5c400e1b3db12d7f6e4780f1da3d44a55679`）的 Go/PostgreSQL `go test ./...`、`go vet ./...` 和前端 `pnpm build` 均已通过；消息日志集成测试和跨租户隔离测试包含在该次 Go 测试中。该 CI run 的清理步骤正在结束，核心验证步骤均 success。


### Telegram 群成员增量采集与网站列表（第十一批）
- **数据库**：新增迁移 `000005_telegram_group_members`，在 `internal/database/migrations/` 与根目录 `migrations/` 同步提供 up/down SQL。成员按群组和 Telegram 用户唯一，保存用户资料、成员状态、管理员权限快照、加入时间与最近活动时间。
- **Telegram 运行时**：`allowed_updates` 增加 `chat_member`；解析成员身份变化，并处理消息中的 `new_chat_members` 与 `left_chat_member`。成员写入使用群组/用户唯一键 upsert，重复更新不会产生重复成员记录；只有更新持久化成功后才推进 Bot offset。
- **服务/API**：新增 `ListGroupMembers` 与 `GET /api/v1/groups/{groupID}/members?limit=100`，limit 范围 1–200；查询同时按当前租户和群组 ID 过滤。
- **网站**：新增 `src/pages/GroupMembersPage.tsx`，使用现有 shadcn/ui 官方 Badge、Button、Card、Table 组件；群组列表增加“成员”入口。
- **测试**：新增 chat_member JSON 解析单测；PostgreSQL 集成测试覆盖成员查询与跨租户隔离；HTTP 测试覆盖成员 API 在服务未配置时返回 503。
- **数据边界**：成员表是增量采集，不会自动回填 Bot 加入前的完整成员名单。Telegram 的 `chat_member` 更新要求 Bot 在群内具备管理员身份，且显式订阅该 update 类型。尚未实现全量成员同步、成员处罚、权限主动刷新和真实 Telegram 群组联调。
- **验证状态**：代码、迁移、前端和文档已提交 `main`；本批 GitHub Actions CI 尚待运行结果，当前不标记为测试通过。


- **CI 验证补充**：GitHub Actions run `45713735190`（代码提交 `decbbbd7a6566283eb274683fe87a98f6eae14eb`）两个 Job 均为 success：Go 格式检查、Go/PostgreSQL 测试、`go vet ./...` 全部通过；前端依赖安装与生产构建通过。成员列表 API 与前端页面已通过云端构建验证。真实 Telegram 群成员更新仍需测试群组联调。


### Bot 群组权限实时检测与成员处罚（第十二批）
- **服务端权限检测**：新增 `GET /api/v1/groups/{groupID}/permissions`，使用 Bot 自身 Telegram 用户 ID 调用 `getChatMember` 获取实时身份与权限；群主身份按 Telegram 语义视为拥有管理权限。
- **成员处罚**：新增 `POST /api/v1/groups/{groupID}/members/{userID}/action`，支持封禁、解封、限时禁言和解除禁言。执行前验证当前租户的群组/Bot 关系、Bot active 状态、Bot 管理员身份与 `can_restrict_members`；再通过 Telegram 查询目标成员，禁止处罚管理员/群主，并校验动作与目标当前状态是否匹配。
- **状态与审计**：Telegram 操作成功后，在 PostgreSQL 事务中更新本地成员状态并写入 `audit_logs`。Telegram API 与本地数据库不是分布式事务；若 Telegram 已执行而本地事务失败，接口会明确返回“Telegram action succeeded”错误，要求人工核对。
- **网站**：群成员页展示实时 Bot 权限，增加禁言、解除禁言、封禁、解封操作；危险操作要求确认，禁言时要求输入 1–525600 分钟。
- **测试**：增加非法成员操作参数测试；HTTP 测试覆盖权限与处罚接口在服务未配置时返回 503。
- **文档**：更新 API、开发计划和本地测试说明。
- **验证状态**：代码与文档已提交 main；GitHub Actions 最新 CI 正在运行，尚未取得最终结果。真实 Bot 群组权限和处罚动作必须在测试群组联调后才能验收。


- **权限恢复安全修正**：解除禁言不再将所有 Telegram 发送权限无条件设置为 true；现在先调用 `getChat` 读取群组默认权限，再按群默认权限解除限制。若 Telegram 未返回默认权限则拒绝操作，避免意外扩大成员权限。


- **CI 最终验证**：GitHub Actions run `45717562198`（代码提交 `6cd32d127f78b1c70837612d7ccbdbbcf9f82b56`）Go 格式检查、`go test -v ./...`（含 PostgreSQL 集成测试）、`go vet ./...` 和前端依赖安装/生产构建均 success。此前 CI 暴露出 Bot 服务文件重复声明问题，已删除重复代码块并由本次完整 CI 验证修复。


### 群组规则配置底座（第十三批，配置管理阶段）
- **数据库**：新增迁移 `000006_telegram_group_rules`，在 internal embed migrations 与根目录部署迁移目录同步 up/down SQL；建立租户/群组归属、规则类型、名称、启停、优先级、JSONB 配置和索引。
- **后端**：新增 `internal/bots/group_rules.go`，实现按租户和群组范围查询、创建、更新、删除；写入时通过当前租户查询群组，不接受客户端 tenant_id；同群同类型规则名称唯一。
- **配置校验**：支持 keyword_filter、sensitive_word、anti_spam、anti_ad、welcome、leave_notice；按类型严格拒绝未知 JSON 字段和不合法参数。过滤动作暂时只接受 delete，避免将未经实现的处罚动作写入配置。
- **API**：新增 GET/POST/PUT/DELETE `/api/v1/groups/{groupID}/rules` 及规则 ID 子路径；所有接口要求 Bearer 登录并以当前用户 tenant_id 为边界。
- **前端**：新增 `src/pages/GroupRulesPage.tsx`，使用仓库中官方 shadcn/ui Input、Label、Select、Switch、Textarea、Card、Badge、Button；群组列表增加规则入口。
- **测试**：新增规则类型与配置字段校验单元测试；HTTP handler 增加规则服务未配置时的 503 路由覆盖。尚待 CI 执行。
- **明确边界**：本批仅完成规则配置持久化和管理界面；消息事件接入执行引擎、Telegram 删除消息、欢迎/离群消息发送、命中日志及规则操作审计仍未实现。页面已明确提示保存不代表自动执行。

- **CI 验证补充**：GitHub Actions run `45722797061`（commit `2bc5405c21939da5c2aa088f41e48477ebcb5e5b`）Go 格式检查、`go test ./...`、`go vet ./...` 与前端依赖安装/生产构建均通过。该结果验证当前配置管理代码可编译和既有测试通过，不代表真实 Telegram 自动规则执行已验收。


### Telegram 群组规则自动执行（第十四批，第一阶段）
- **执行接入**：长轮询收到消息后，先幂等写入 `telegram_message_events`；仅当本次确实插入新消息时调用规则引擎。重复 update 不会重复触发规则；规则执行失败会记录结果，不会让已保存消息的 update offset 卡住。
- **文本过滤**：实现关键词过滤、敏感词过滤和反广告的大小写不敏感子串匹配。匹配后只尝试删除当前消息；执行前调用 Telegram `getChatMember` 实时检查 Bot 是否为群管理员且具备 `can_delete_messages`。权限不足或 Telegram API 失败会记录失败/跳过原因，不会伪造成功。
- **反刷屏**：按同一租户、群组、发送者在配置时间窗口内的消息记录数量触发；达到阈值后删除当前触发消息。当前不批量删除历史消息，也不自动禁言。
- **成员通知**：处理消息中的 `new_chat_members` 发送欢迎消息，处理 `left_chat_member` 发送离群通知；模板支持 `{user}`、`{username}`、`{group}`，并限制 Telegram 文本长度。
- **审计幂等**：新增迁移 `000007_telegram_group_rule_events`，记录每条规则动作的 succeeded/skipped/failed 状态；多成员加入同一条消息时按目标用户区分幂等键。
- **安全边界**：Bot 消息不参与文本过滤；规则配置仍严格由服务端校验；规则 API 仍按当前租户和群组过滤。当前反广告是简单子串匹配，不是正则/语义识别；未实现自动禁言/封禁、chat_member 驱动通知、命中记录查询 API/UI、重试队列及真实 Telegram 联调。
- **测试**：新增通知模板占位符与长度上限单测；等待最新 CI 对 Go 编译/测试/Vet 与前端构建验证。

- **CI 验证与修复**：首轮 CI run `45723781019` 发现规则引擎文件存在未使用的 `time` import，已删除并提交修复。最终代码提交 `8ef507a5529570a0a656f56b804ea1b6f6d42e19` 的 GitHub Actions run `45723931636` 两个 Job 均 success：Go 格式检查、PostgreSQL 集成测试、`go vet ./...`、前端依赖安装和生产构建全部通过。CI 证明编译与自动化测试通过，不替代真实 Telegram 测试群联调。


### 群组规则执行记录查询（第十四批补充）
- **后端**：新增 `ListGroupRuleEvents`，仅按当前租户与群组查询最近执行记录；新增 `GET /api/v1/groups/{groupID}/rule-events?limit=50`，limit 范围 1–100。
- **前端**：新增 `src/pages/GroupRuleEventsPage.tsx`，使用官方 shadcn/ui Table、Badge、Card、Button 展示执行时间、动作、状态、目标用户/消息和执行详情；规则配置页增加“执行记录”入口，并修正旧版“规则尚未自动执行”提示。
- **测试**：扩展 PostgreSQL 集成测试，覆盖规则创建/列表、规则事件查询和跨租户不可见；HTTP 测试覆盖执行记录路由在服务未配置时返回 503。
- **文档**：更新 API 与开发计划，明确执行记录 API、当前自动规则能力和未实现边界。

- **集成测试修正与复验**：规则集成测试最初插入在群组创建之前，CI run `45724386591` 因测试代码引用尚未声明的 `groupID` 编译失败；已将断言移动到群组创建之后，提交 `df312bb0f58b0acdc97aa4d50cde9f344686d5fb` 正在执行完整 CI。API 文档换行格式已修正。

- **CI 最终验收**：修正后的集成测试提交 `df312bb0f58b0acdc97aa4d50cde9f344686d5fb` 对应 GitHub Actions run `45724599031` Go/PostgreSQL 测试、`go vet` 和前端生产构建均通过；最后修正规则页重复导航后的提交 `ae3f3520bec219b180904ce0b81168e613d2c0aa` 对应 run `45724721446` 两个 Job 也全部 success。规则配置/执行记录查询的跨租户集成测试现已通过云端 PostgreSQL 验证。


### Telegram 入群数学题验证（第十五批，基础验证阶段）
- **规则类型**：新增 `join_verification`，服务端严格校验 `challenge_type=math`、超时 30–600 秒、失败动作仅允许 `restrict` 或 `kick`。
- **数据模型**：新增迁移 `000008_join_verification`，建立挑战表，按群组/成员唯一保存待验证挑战、答案、状态、超时时间和失败动作；同步 internal 与根目录迁移文件。
- **入群处理**：对新加入的非 Bot 成员，仅在 Telegram supergroup 中执行；实时检查 Bot 是否为群主/管理员并具备 `can_restrict_members`，随后临时关闭成员发送权限，发送随机加法题和三个 Inline Keyboard 选项。
- **答题校验**：订阅 `callback_query` 更新，验证 challenge、租户、Bot、群组、成员 Telegram ID 和有效期；其他成员无法代答。答对后读取 Telegram 群默认权限并原样恢复，不授予超出群默认设置的权限；成功后清理验证按钮。
- **超时处理**：worker 每轮长轮询前扫描到期挑战；`restrict` 保持限制，`kick` 通过封禁后立即解封实现移出群组。失败不会假报成功。
- **安全边界**：当前为数学题基础验证，不是 CAP.js；仅适用于 supergroup。若 Bot 无限制成员权限、群组默认权限不可读取或 Telegram API 调用失败，会跳过/记录错误或保留限制，需管理员检查。尚未实现频道关注验证、CAP.js 服务端验证、chat_member 更新驱动挑战和可配置复杂题型。
- **测试**：新增规则配置合法性测试和数学题选项边界/去重单测；等待云端 CI 完整验证。

- **CI 验证结果**：最新代码提交 `dff3d8f5f623bb92f558a05f142cf994e27747e1` 对应 GitHub Actions run `45725882924` 两个 Job 均 success：Go 格式检查、PostgreSQL 集成测试、`go vet ./...` 和前端生产构建通过。前端 Job 已通过；Go 测试包含新增规则配置与数学题选项边界测试。该结果不替代真实 Telegram supergroup 联调。
- **测试文档**：`docs/LOCAL-TESTING.md` 增加入群验证人工验收步骤，覆盖 Bot 权限、本人答题、超时踢出/持续限制及数据库状态检查。


### 入群验证增加频道关注校验（第十五批第二阶段）
- **配置扩展**：`join_verification` 增加可选 `required_channels`，最多 10 个，接受公开频道用户名 `@name` 或 Telegram 数字频道 ID（`-100...`）；拒绝非法格式和重复频道。
- **数据迁移**：新增 `000009_join_verification_channels`，挑战表保存本次验证所需频道列表，internal 与根目录 up/down SQL 同步。
- **运行时校验**：数学题答对后，逐个调用 Telegram `getChatMember` 检查该用户是否已加入全部指定频道；任一频道未加入时不解除群组发言限制，并提示用户先加入频道。Telegram 无法查询频道成员状态时失败关闭。
- **安全限制**：Bot 必须加入目标频道，建议授予频道管理员身份，以确保 Telegram 允许查询其他用户的成员状态。频道用户名和数字 ID 均可配置；私密邀请链接本身不能作为频道 ID 使用。
- **测试**：增加频道引用格式校验、频道成员状态识别、Telegram API 权限失败关闭和提示文本单测；通过可注入 Telegram API base URL 的 httptest server 模拟 Telegram 响应。
- **文档**：更新 API、开发计划和人工验收步骤。CAP.js 官方服务端验证仍未接入。

- **频道验证测试修复与 CI**：首轮频道验证 CI run `45726378568` 发现运行时测试错误引用了 bots 包内未导出的配置校验 helper，已删除跨包引用；该校验本身由 `internal/bots/group_rules_test.go` 覆盖。修复提交 `38d8fba244e4e4dd6d0a66dad9aa88aa0e096633` 对应 run `45726537680` 的 Go 格式检查、Go/PostgreSQL 测试、`go vet ./...` 和前端生产构建均通过。


### 官方 CAP.js 接入网站认证（第十五批第三阶段）
- **官方方案核实**：采用 Cap Standalone 官方服务端与 `/siteverify`，而不是官方文档已标记为被取代的旧 `@cap.js/server` 集成方式；前端固定使用官方 `cap-widget@0.1.58`。
- **后端配置**：新增 `CAP_BASE_URL`、`CAP_SITE_KEY`、`CAP_SECRET`；三项必须同时配置。远程站点只允许 HTTPS，HTTP 仅允许 loopback 本地开发地址。
- **服务端验证**：新增 CAP verifier，限制请求超时与响应体大小；按官方 JSON 协议提交站点 secret 和浏览器 response token；仅接受 2xx 且 `success=true`。空 token、无效/重放 token、服务异常均失败关闭；secret 不会出现在公开配置接口。
- **API**：新增 `GET /api/v1/security/captcha`，只返回 enabled 和公开 endpoint；网站注册、登录请求支持 `captcha_token`，启用 CAP 后强制服务端校验。
- **前端**：注册页、登录页通过独立 CaptchaField 加载官方 Web Component；失败后重新挂载组件获取新 token。未配置 CAP 时不显示组件，开发环境原有流程兼容。
- **测试**：新增官方 siteverify 请求体/路径、成功/失败/空 token、配置校验、loopback HTTP 限制及公开配置不泄露 secret 测试；更新配置、API 和人工验收文档。
- **限制**：本次接入覆盖网站注册/登录；Telegram 群聊不能直接渲染浏览器 CAP 组件，群内继续采用数学题 Inline Keyboard 与频道成员校验。真实 CAP 端到端仍需部署 Cap Standalone、创建站点密钥并进行浏览器联调。


- **CAP 资源部署补充**：新增可选 `CAP_WIDGET_URL`，支持将官方 `widget.js` 指向自托管/镜像地址；默认使用固定版本 CDN。公开 CAPTCHA 配置只返回该脚本地址，不返回任何 secret。增加 widget URL HTTPS/loopback 校验与配置测试，并同步本地联调文档。若使用 Cap Standalone assets server，仍需按官方说明固定 widget/WASM 版本并保证 WASM 文件浏览器可访问。

- **CAP 阶段 CI 验证**：代码提交 `2a984250097b952837f2cbc9ee49f74a1de6e073` 对应 GitHub Actions run `45728415621` 两个 Job 均 success：Go 格式检查、完整 Go/PostgreSQL 测试、`go vet ./...` 与前端依赖安装和生产构建全部通过。此结果覆盖 CAP verifier、配置与测试、前端 CAP 组件编译；不替代实际 Cap Standalone 公网浏览器联调。


## 2026-11-26（全仓库审查校准）

- **审查范围**：复核 main 分支文件树、REQUIREMENTS、DEVELOPMENT-PLAN、DEVELOPMENT-LOG、API、LOCAL-TESTING、README、HOMEPAGE-CONTENT、CI 工作流及最新 Actions 运行。
- **审查基线**：提交 `453151d85b8e8478cb1042b9bd7fde56841390e3`；对应 CI run `45728546740` 为 success，覆盖 Go/PostgreSQL 测试、go vet 和前端生产构建。
- **已确认代码范围**：网站邮箱认证、Bot Token 加密管理、Telegram 长轮询/群组发现、消息日志、成员增量采集与手动处罚、基础规则配置/执行/记录、数学题及频道关注入群验证、网站 CAP siteverify。
- **未完成项**：可信 Telegram ID 绑定与注册管理 Bot、refresh token/密码找回/邮箱验证/登录限流/完整角色授权、完整群管功能矩阵与自动处罚队列、Telegram 管理端双端等价、支付授权、赞助商、AI 审核、CAP 公网验收、真实 Telegram 端到端及生产部署。
- **文档同步**：校准开发计划日期与后续顺序；修正 README 和首页介绍中过期的功能状态，避免把未开发功能宣传为已交付。
- **验证**：本次仅修改文档，未运行新代码测试；本次提交后的 CI 结果为准。
- **下一步**：从账号体系补齐开始，优先设计可信 Telegram ID 绑定和会话安全；涉及外部邮件/注册 Bot 凭据的流程在配置提供前不宣称完成。


### Telegram 身份自动绑定（第十六批第一阶段，首批代码）
- **数据库**：新增 migration 000010，建立 `telegram_identity_link_challenges`，并给 users 增加 Telegram username/first_name/last_name 字段；internal 与根目录 up/down SQL 同步。
- **绑定服务**：新增 `internal/auth/telegram_link.go`。网站登录用户可创建 5 分钟有效的一次性挑战；数据库仅存 SHA-256 摘要，新挑战会使旧挑战失效。绑定事务锁定挑战、校验未过期/未消费、写入 Telegram ID 和资料、消费挑战并写入审计日志。
- **身份来源**：新增独立 `internal/telegramauthbot` 长轮询 worker。只处理 Telegram 私聊消息中的 `/start <challenge>`，要求 `message.from.id == message.chat.id` 且发送者不是 Bot；ID、用户名和姓名字段均来自 Telegram 官方 Update。该 Bot 与租户自行添加的群管 Bot 分离。
- **API**：新增 `GET /api/v1/auth/telegram`、`POST /api/v1/auth/telegram/link`、`DELETE /api/v1/auth/telegram`。网站 API 不接收 Telegram ID。解除绑定会清空资料、使待处理挑战失效并写审计日志。
- **前端**：账号工作台新增 Telegram 身份绑定卡片，显示绑定状态，点击后跳转 Telegram 官方 Bot；已绑定时可解除绑定。继续使用现有 shadcn/ui 官方 Button/Card 组件。
- **配置**：新增 `TELEGRAM_AUTH_BOT_TOKEN` 与 `TELEGRAM_AUTH_BOT_USERNAME`，必须同时设置；Token 仅在后端使用。平台 Bot 必须独立于租户群管 Bot，采用 getUpdates 时不能同时配置 webhook。
- **测试**：增加绑定/解绑/重复绑定/挑战重放 PostgreSQL 集成测试和 Telegram Bot 配置测试；HTTP 测试增加身份 API 在无数据库时的 503 检查。
- **文档**：更新 README、API、LOCAL-TESTING 和 DEVELOPMENT-PLAN，明确真实 Telegram Bot Token 尚未提供，代码/CI 验证不等于 Telegram 端到端验收。
- **验证状态**：源码与文档已提交 main；等待 GitHub Actions Go/PostgreSQL 测试、go vet 与前端构建结果。真实 Bot 联调待平台身份 Bot Token/username 配置后进行。

- **CI 修复与最终验证**：首次 CI 发现前端 Dashboard 状态变量作用域错误，已修复；PostgreSQL 集成测试先后发现审计 JSON 参数缺少 bigint 类型以及解绑审计复用 UUID/text 参数的问题，均已修复。最终代码提交 `dfbdbb1d2bebc304573f1f90781ed3f9b8381eea` 对应 GitHub Actions run `45731398955`：Go/PostgreSQL 全量测试、`go vet ./...` 和前端 TypeScript 生产构建全部 success。CI 验证覆盖绑定成功、挑战重放、Telegram ID 重复绑定拒绝、解除绑定和配置读取；未覆盖真实 Telegram Bot 网络联调。

- **额外安全加固与 CI**：身份 Bot HTTP 请求错误不再记录原始网络错误，避免错误文本带出含 Token 的 Telegram API URL；平台 Bot username 增加字符集、长度和 `bot` 后缀校验。提交 `cfa5760df716182c8f7e7e2e1886a83693dedd64` 对应 run `45731715648` 最终 success，Go/PostgreSQL 测试、`go vet ./...`、前端生产构建均通过。当前仅缺平台身份 Bot 的真实凭据和 Telegram 网络端到端验收。


### Refresh Token 会话续期（第十六批第二阶段，首批实现）
- **数据库**：新增 migration 000011，`user_sessions` 增加 `family_id`，新增 `user_refresh_tokens` 保存 refresh token SHA-256 摘要、family、过期/撤销时间、替换摘要、User-Agent 和 IP。`internal/database/migrations` 与根目录 `migrations` 同步 up/down 文件。
- **后端**：注册/登录签发 15 分钟 access token 与 30 天 refresh token；新增 `Service.Refresh` 和 `POST /api/v1/auth/refresh`，每次续期轮换两类令牌。已轮换令牌被重放时撤销整个 family 的刷新令牌与访问会话；退出登录撤销当前 family。账号/租户停用时拒绝续期并撤销该 family。
- **前端**：在 sessionStorage 中保存 access/refresh token；受保护请求遇到 401 自动调用 refresh 并重试；通过 single-flight 合并并发续期请求，避免同一旧 refresh token 被同时消费。登录/注册页面同步保存两类令牌。
- **测试**：扩展 PostgreSQL 集成测试，覆盖 refresh 轮换、旧 refresh token 重放触发 family 撤销、退出登录后 refresh token 不可用；HTTP 测试覆盖无数据库时 refresh endpoint 返回 503。
- **文档**：更新 API、LOCAL-TESTING、README 与 DEVELOPMENT-PLAN。
- **验证状态**：代码已提交 main，等待 GitHub Actions 全量 Go/PostgreSQL 测试、go vet 与前端构建。

- **CI 修复与验证**：首次 CI 发现 refresh 审计日志把 UUID actor 参数与文本 resource_id 复用，PostgreSQL 无法推断参数类型；已拆分为独立参数。最终代码提交 `bcf9771347f266ec8dc30c97534a344e4f318d20` 对应 Actions run `45733654763` 全部 success：PostgreSQL 集成测试、`go vet ./...`、前端 TypeScript 生产构建均通过。集成测试覆盖 refresh 轮换、旧 refresh token 重放触发整个 family 撤销、退出登录后 refresh token 失效。
- **当前验收边界**：CI 已通过；尚未在真实部署环境等待 15 分钟验证浏览器自动续期。现有旧版本登录会话没有 refresh family，用户升级后首次重新登录即可获得新双令牌。


### 账号密码修改与全设备会话撤销（第十六批第三阶段，首批实现）
- **服务端**：新增 `POST /api/v1/auth/password/change`，必须携带当前有效 Bearer 会话；先验证当前密码，再以 bcrypt 更新密码哈希。密码长度沿用注册规则 10–72 字节，并拒绝与当前密码相同的值。
- **会话安全**：密码变更在单个 PostgreSQL 事务中撤销该用户全部既有 access sessions 和 refresh tokens，再为当前设备创建新的 refresh family/access session；当前设备保持登录，其他设备必须重新登录。旧 access/refresh token 均失效。
- **审计**：写入 `auth.password_change` 审计记录；审计写入失败时密码更新和会话撤销整体回滚。
- **前端**：账号工作台新增修改密码卡片，包含当前密码、新密码和确认密码；成功后立即替换浏览器内的双令牌，不再要求当前设备重新登录。界面继续使用仓库内 shadcn/ui 官方 Input、Label、Button、Card。
- **测试**：新增 PostgreSQL 集成测试，覆盖原密码错误、弱密码、重复旧密码、成功修改、旧密码无法登录、其他设备 access session 失效、旧 refresh token 失效和新密码登录；HTTP 路由增加未配置数据库时 503 覆盖。
- **文档**：同步 API、LOCAL-TESTING、DEVELOPMENT-PLAN。
- **验证状态**：代码已提交 main；等待 GitHub Actions Go/PostgreSQL 测试、go vet、前端 TypeScript 生产构建完成后再确认验收。


### 登录失败频率限制（第十六批第四阶段，首批实现）
- **数据库**：新增 migration `000012_login_rate_limit`，建立登录失败记录表及邮箱/IP/时间索引；内部 embed migrations 与根目录部署迁移 up/down 文件同步。
- **限流策略**：同一规范化邮箱或同一来源 IP，在滚动 15 分钟内累计 5 次密码验证失败后，后续登录返回 HTTP 429；响应包含 `Retry-After: 900`。失败计数按两个维度分别判断，任一维度达到阈值即限制。
- **隐私与并发**：邮箱和 IP 先加作用域前缀再计算 SHA-256，数据库只保存摘要；同一邮箱/IP 的并发登录通过 PostgreSQL advisory transaction lock 串行检查和记数，避免并发请求越过阈值。失败记录超过 24 小时后分批清理。
- **实现边界**：限流直接使用 PostgreSQL，不假设 Redis 已接入；来源 IP 取 HTTP RemoteAddr，不信任客户端提供的 X-Forwarded-For。若部署在反向代理后，需在未来单独实现可信代理配置后再启用代理 IP 解析。
- **测试**：新增 PostgreSQL 集成测试覆盖邮箱维度、IP 维度、新邮箱/IP 放行；HTTP 单测覆盖 429 和 Retry-After 响应。等待 CI 验证。

- **密码修改 CI 验证**：代码提交 `6d6a8db68d262d15ba089a5976d2788c558af562` 对应 Actions run `45737793039` 的 Go/PostgreSQL 测试、gofmt、go vet 和前端生产构建均通过。
- **登录限流 CI 修复与最终验证**：首轮 CI 曾因错误变量定义提交顺序导致短暂编译失败，已补齐 `ErrLoginRateLimited` 后重新运行。代码提交 `ec9c08c9ffd4907157df63ddfdec87bef6f946d8` 对应 run `45738314492` 的 Go 格式检查、Go/PostgreSQL 集成测试、go vet 和前端 TypeScript 生产构建全部 success；邮箱/IP 双维度限流集成测试通过。


### 账号安全审计记录查询（第十六批第五阶段，首批实现）
- **服务端**：新增 `GET /api/v1/auth/security-events?limit=20`，按当前认证用户的 actor_user_id 查询 `audit_logs` 中的 `auth.*` 事件，默认 20 条、最大 100 条；不会暴露同租户其他用户的登录历史。
- **审计补齐**：退出登录事务现在同步写入 `auth.logout`，记录来源 IP；若审计写入失败，撤销操作事务回滚，避免成功退出却没有审计记录。
- **前端**：账号工作台增加“账号安全记录”列表，显示注册、登录、退出、续期、密码修改、Telegram 绑定/解绑事件及来源 IP/时间。UI 继续使用现有 shadcn/ui 官方 Card、Badge。
- **测试**：PostgreSQL 集成测试验证登录、续期、退出、密码修改、Telegram 绑定/解绑记录可查询；HTTP 测试覆盖无数据库时安全记录路由返回 503。
- **文档**：更新 API、LOCAL-TESTING 和 DEVELOPMENT-PLAN。
- **验证状态**：代码已提交 main；等待 GitHub Actions Go/PostgreSQL 测试、go vet 和前端构建结果。

- **CI 验证**：账号安全审计代码提交 `4173d49d1fda44c3291773d155ca012dbab7f0e5` 对应 Actions run `45738879169` 的 Go 格式检查、Go/PostgreSQL 集成测试、go vet 和前端 TypeScript 生产构建均 success。覆盖认证事件查询、退出审计、当前用户事件隔离和前端安全记录展示。


### 登录设备管理与单设备撤销（第十六批第六阶段，首批实现）
- **服务端**：新增 `GET /api/v1/auth/sessions?limit=20`，列出当前用户最近登录会话，返回设备 User-Agent、来源 IP、创建/过期/撤销时间和当前设备标记；不返回任何 Token 或 Token 哈希。
- **撤销 API**：新增 `DELETE /api/v1/auth/sessions/{sessionID}`，只允许撤销当前账号的其他有效设备；拒绝撤销当前请求所用会话，撤销目标 access session 并同步撤销其 refresh-token family。跨用户会话 ID 不可操作。
- **审计**：成功撤销其他设备时写入 `auth.session_revoke`，并在账号安全记录中显示。
- **前端**：工作台增加“登录设备管理”，可查看设备/IP/登录时间和当前/已退出状态，并单独退出其他设备。
- **测试**：PostgreSQL 集成测试覆盖当前设备保护、其他设备 access/refresh token 失效及审计事件；HTTP 测试覆盖 sessions API 在数据库未配置时返回 503。
- **文档**：更新 API、LOCAL-TESTING 和 DEVELOPMENT-PLAN。
- **验证状态**：代码已提交 main；等待 GitHub Actions Go/PostgreSQL 测试、go vet 和前端生产构建结果。

- **CI 验证**：登录设备管理代码提交 `71e35019c1079307388466be8ff54255329a109c` 对应 Actions run `45739299233` 的 Go 格式检查、Go/PostgreSQL 集成测试、go vet 和前端生产构建均 success。集成测试覆盖当前设备不能撤销、其他设备 access/refresh token 撤销和审计事件。


### Docker 零配置一键部署（第十七批）
- **预构建镜像**：新增 `Dockerfile.api`（Go 静态二进制多阶段构建）和 `Dockerfile.web`（Vite 构建后由 Nginx 提供 SPA 与 API 反向代理）；GitHub Actions 自动发布 GHCR amd64/arm64 镜像：`ghcr.io/seanldnet/tg-group-api:latest`、`ghcr.io/seanldnet/tg-group-web:latest`。部署服务器只执行 pull，不执行编译。
- **一键脚本**：`deploy/install.sh` 支持 Ubuntu/Debian apt 和 RHEL 系 dnf；缺少 Docker 时自动安装；下载 Compose 部署定义；自动生成随机 PostgreSQL 密码与 Bot Token 加密密钥（权限 0600），无需用户填写或编辑配置。
- **服务编排**：PostgreSQL 仅加入 Docker 内部网络，不暴露宿主机端口；API 仅内网可访问；Nginx Web 映射 TCP 18680，反代 `/api` 到 API。数据库使用持久化 volume。
- **管理员**：数据库迁移完成后幂等创建 `admin@tg-group.local` 演示管理员，登录用户名支持 `admin`，密码 `123456`；仅当账号不存在时创建，不会重置已有管理员密码。登录页输入框已支持用户名。
- **测试**：新增 PostgreSQL 集成测试覆盖首次初始化、重复启动不重复创建和 admin 别名登录。
- **使用方式**：`curl -fsSL https://raw.githubusercontent.com/seanldnet/Tg-group/main/deploy/install.sh | sudo bash`，访问 `http://服务器IP:18680`。
- **安全边界**：默认账号密码仅供测试，公网使用前必须修改密码；自动生成的密钥保存在安装目录，用户无需编辑。GHCR 包必须允许匿名拉取。
- **CI 状态**：正在验证镜像构建、推送、公开可拉取及 Go/前端 CI；若 GHCR 包可见性无法由工作流令牌自动调整，需要在仓库所有者侧完成一次 Package visibility 设置，之后服务器部署完全无需登录镜像仓库。

- **最终验证结果**：提交 `95f8c6efe12c8e47bacdb52ffab18b475ff7a858` 的 CI run `45741570144` 全部通过（Go/PostgreSQL 集成测试、go vet、前端构建）；Docker 发布 run `45741570062` 成功，已推送 API/Web 两个 amd64+arm64 镜像。Docker build 在 GitHub Actions 云端完成，目标服务器无需编译。
- **GHCR 匿名拉取限制**：发布工作流可成功推送镜像，但使用仓库 GITHUB_TOKEN 修改个人包可见性返回 404（已在 Actions 日志确认）；需包所有者在 GitHub Packages 对两个包各执行一次 Public 设置。完成后服务器可匿名 docker pull，不需要服务器侧 registry login。README 已补充两个包设置链接。
- **AES 密钥修正**：安装脚本生成的 `BOT_TOKEN_ENCRYPTION_KEY` 改为 Base64 编码的 32 字节随机密钥，匹配服务端 AES-256 key 解码要求；数据库密码仍使用随机 hex。

### Docker 部署脚本热修复
- 用户首次执行时，安装目录中已有旧版 `compose.yaml`，Docker Compose 自动优先选择该文件，导致拉取旧的 `ghcr.io/seanldnet/tg-group:latest` 并返回 denied。
- 安装脚本现在明确指定下载的 `/opt/tg-group/docker-compose.yml`，并显式传入自动生成的 env 文件执行 `pull/up`；日志与停止命令同样固定使用该 compose 文件，避免目录内其他 Compose 文件抢占。
- 修复不删除数据库卷、不要求编辑配置，用户重新执行原一键命令即可。


### Docker 安装器环境变量自修复（部署反馈修复）
- **问题**：用户服务器已有旧版/中断安装生成的 `.env` 文件，但其中缺少或为空的 `TG_GROUP_DB_PASSWORD`、`TG_GROUP_BOT_ENCRYPTION_KEY`。安装器仅在文件不存在时生成密钥，导致 Compose 插值失败。
- **修复**：安装器现在逐项读取已有密钥，保留非空值，仅为缺失/空值生成随机值；原子写回并保留其他环境变量，继续设置 `.env` 权限为 0600。
- **安全/数据边界**：不会主动轮换已存在的数据库密码或加密密钥，不删除 PostgreSQL volume；新生成的密钥持久保存在安装目录。
- **验证边界**：已检查 GitHub main 上脚本内容；尚未在用户服务器执行，需由用户重新运行一键安装并回传结果验证完整部署。


### PostgreSQL 持久卷密码同步修复（部署联调）
- **问题证据**：用户首次部署时 PostgreSQL 容器健康，但 API 日志持续出现 SQLSTATE 28P01（tg_group 密码认证失败）。此前中断/旧安装留下的 PostgreSQL 数据卷保留了初始化密码，而安装器补齐的 .env 密码与数据库角色密码不一致。
- **修复**：安装器拉取镜像后先单独启动 PostgreSQL并等待就绪，再通过容器内配置的 tg_group 初始化超级用户连接执行 `ALTER ROLE tg_group WITH PASSWORD`，将角色密码同步到当前持久化 .env；随后才启动 API 和 Web。
- **数据边界**：只修改数据库登录角色密码，不删除或重建数据库、不清空 volume、不改业务数据；.env 中已存在的密码仍被保留。
- **验证边界**：安装器修复已提交；尚待用户服务器重新执行脚本，确认 API 健康检查通过及 Web 正常启动。


### 可选 CAP 组件默认隐藏修复（2026-11-26）
- **问题**：CAP 未配置或公开配置接口请求失败（例如 API 反向代理返回 502）时，前端 CaptchaField 将配置加载异常显示为“验证组件暂时不可用”，让未启用的可选功能出现在登录/注册页。
- **修复**：配置读取失败时按可选组件处理，直接隐藏 CAP 区域；只有服务端明确返回 `enabled: true` 且资源加载成功时才渲染官方 cap-widget。CAP 已启用时，后端注册/登录仍独立执行 token 校验，不因前端隐藏而关闭服务端验证。
- **提交**：`3aa2dbb20508976e246f30a31900aaa35829db27`。
- **验证边界**：代码已提交 main；等待 GitHub Actions 前端生产构建。用户现场的 502 仍需结合 API 容器健康状态排查，隐藏组件不等于修复 API 502。


## 2026-11-26（控制台信息架构与页面职责拆分）
- **问题**：原控制台首页同时承载 Telegram 身份绑定、修改密码、账号信息、Bot/群组入口、登录设备和安全日志，导致页面职责混杂，侧边栏入口也不够明确。
- **仪表盘调整**：首页改为工作空间总览，只显示机器人数量、群组数量、当前账号角色和对应模块快捷入口；具体管理表单不再重复放在首页。
- **安全中心拆分**：新增独立安全页面组件与路由，修改密码、登录设备、安全日志分别独立显示；设备撤销仍保护当前设备，密码修改仍使用既有双令牌换发流程。
- **侧边栏**：明确分为工作空间与安全中心两个导航分组。尚未开发完成的平台设置菜单暂不展示，避免用户点击后回到公开首页或进入空页面。
- **实现约束**：继续使用仓库已有 shadcn/ui 官方 Button、Badge、Card、Input、Label 组件，没有引入自制 UI 框架。
- **验证边界**：代码已提交 main，GitHub Actions CI 正在运行；未通过 CI 前不宣称前端构建验收。平台 Bot 可视化配置与动态重载仍待下一步实现。


## 2026-11-26（平台管理员 Telegram Bot 配置第一阶段）
- 新增 `platform_telegram_auth_bot_settings` 单例表，存储加密 Token、随机 nonce、Bot Username、启用状态、修改人和更新时间。
- 新增 `internal/platformsettings`：复用 `BOT_TOKEN_ENCRYPTION_KEY`，采用 AES-256-GCM 和固定 AAD 加密；增加 Token 形状检查、Username 检查和 Telegram `getMe` 身份验证。
- 新增管理员专属 API：读取状态、保存配置、停用配置。非管理员被拒绝；Token 不在任何 API 响应中出现。
- 新增 Telegram 注册 Bot Manager，支持取消旧 poller、启动新 poller；主程序优先恢复数据库托管配置，保留尚未迁移安装的环境变量兼容路径。
- 停用时写入持久化 disabled 标记，防止部署环境仍保留旧 Token 时重启后自动恢复。
- 新增平台设置前端页面；侧边栏平台管理分组只对 admin 显示。页面职责仍按控制台首页、机器人、群组、安全中心、平台设置分开。
- 新增 Token/Username 格式验证单元测试。尚待 CI、部署后 API 权限检查和真实 Telegram 消息联调；管理器 running 仅表示轮询 goroutine 已启动，不代表 Telegram 端已持续正常。

## 2026-11-26（平台注册 Bot 主菜单）
- 私聊回复增加持久化主菜单键盘，提供“账号信息”和“使用帮助”快捷入口。
- 新增 `/menu`、`/help` 与菜单文本处理；原 `/start` 注册/绑定和 `/account` 查询流程保持不变。
- 本轮未将群管 Bot Token 接收放入平台 Bot，避免在未实现私聊消息删除与敏感 Token 安全处理前暴露凭据；下一步先完成安全提交链路。

## 2026-11-26（平台 Bot 添加群管 Bot 流程）
- 扩展 Telegram 账号摘要查询，附带 TenantID，确保通过平台 Bot 提交的群管 Bot 写入当前用户租户，不跨租户共享。
- 平台 Bot 增加“添加群管 Bot”菜单项与 `/addbot <Bot Token>` 私聊命令。
- 安全策略：先要求 Telegram `deleteMessage` 删除原始 Token 消息；删除失败时拒绝继续处理并提示用户手动删除后改用网站入口。删除成功后才调用现有 `bots.Service.Add`，沿用 Telegram Token 验证、加密存储、唯一性约束和审计。
- 不在日志或 Bot 回复中记录/回显 Token。尚未完成真实 Telegram 联调，需验证私聊消息删除行为及新 Bot 的实际群组发现。

## 2026-11-26（控制台页面统一外壳）
- 机器人列表、群组列表、群组消息、成员、群规和规则执行记录页面移除各自重复的 TG-Group 顶部品牌栏，统一使用 DashboardLayout 的侧边栏和顶部栏。
- 页面内容容器统一为响应式 `max-w-6xl` 与 `p-4 sm:p-6 lg:p-8`；群组详情页在内容区保留返回群组/规则列表的轻量链接。
- 避免出现页面内再次显示“返回工作台”和重复导航，保持模块入口只在对应侧边栏出现。

## 2026-11-26（账号关联与安全中心进一步分离）
- Telegram 身份绑定页面独立为“账号设置 → 账号关联”，保留一次性 challenge 绑定、状态查看和解除关联能力。
- 安全中心仅保留修改密码、登录设备和安全日志，避免账号关联配置与登录安全功能混在一起。


## 2026-11-26（平台 Bot 交互菜单与错误排查）
- 将平台 Bot 的日常入口改为 Telegram Inline Keyboard：账号信息、添加群管 Bot、使用帮助和取消操作均通过 callback 按钮触发，不再要求用户输入 `/account`、`/help` 或 `/addbot <Token>`。
- 点击“添加群管 Bot”后，Bot 进入该 Telegram 用户的一次性输入状态；用户直接发送 Token，服务端先尝试删除含 Token 的消息，删除失败则拒绝保存；成功删除后才执行 Token 验证和加密保存。输入状态按 Telegram 用户 ID 隔离，并在消费后立即清除。
- 长轮询显式订阅 `callback_query`，处理回调后调用 `answerCallbackQuery`，避免 Telegram 客户端按钮持续显示加载状态。
- `/start` 仅保留为 Telegram 官方首次启动/网站绑定深链入口；后续业务操作均通过按钮完成。旧版斜杠业务命令不再作为功能入口。
- 新增单测覆盖 callback payload 解析、一次性 Token 输入状态和 Inline Keyboard callback 数据。
- 平台设置页保存时报 `internal server error` 的问题仍需结合部署 API 容器日志中的 `save platform Telegram Bot settings` / `read platform Telegram Bot status` 具体数据库错误确认；当前服务端已记录底层错误，但 API 为避免泄露数据库细节仍返回通用 500。下一步补充部署迁移状态诊断并依据实际日志定位，不将未复现的问题宣称已彻底修复。
- **验证边界**：代码已提交 main；等待 CI。尚未在真实 Telegram Bot 环境验证 Inline Keyboard callback 与私聊消息删除权限。


## 平台 Bot 配置保存 SQL 参数类型修复（2026-11-26）
- **现场根因**：用户提供的 API 日志明确显示保存平台 Telegram Bot 配置时，事务内审计写入失败：`audit platform Telegram Bot update: ERROR: could not determine data type of parameter $2 (SQLSTATE 42P18)`。启动日志同时确认 PostgreSQL 已连接且 migrations applied，因此本次不是缺少 migration。
- **修复**：审计 SQL 的 `jsonb_build_object('username', $2)` 将参数显式转换为 `$2::text`，消除 PostgreSQL 对未知参数类型的歧义；配置写入和审计仍在同一事务中，失败时整体回滚。
- **提交**：`36b5a90dfe815a42c15af1cffc1f2d488292dde6`。
- **验证边界**：代码修复已推送 main；需等待该提交对应的 CI 与 Docker Publish。用户升级后需重新保存一次平台 Bot 配置确认现场问题消失；尚未声称真实 Telegram 联调完成。



## 用户实测问题修复第一批（2026-11-26）
- **注册凭据复制体验**：平台注册 Bot 新用户注册成功消息改用 Telegram HTML <code> 实体分别包裹用户 ID 和初始密码；Telegram 客户端可点击代码内容复制，不再要求手动拖选消息文字。对动态字段执行 HTML 转义。
- **群管 Bot 命令响应**：此前运行时只执行已配置规则，没有任何群组命令路由，因此用户发送 /start、/help、/menu、/rules、/status 不会得到响应。新增这些基础命令；/start、/help、/menu 显示 Inline Keyboard 菜单，菜单可查看启用规则和实时 Bot 权限。未知命令继续交由规则处理。
- **测试**：新增注册凭据 HTML 复制实体测试和群组 Bot 命令解析测试。云端 CI 待运行；真实 Telegram 群内交互仍需用户部署后验收。
- **未完成**：管理员用户管理、套餐/订单/支付、代理管理/佣金/API 权限、管理员全局运营统计和群管 Bot 完整双端功能矩阵尚未实现；本批没有创建空壳菜单或虚构已完成状态。



## 管理员用户管理第一阶段（2026-11-26）
- 新增仅 admin 可访问的用户列表 API，支持搜索和分页，展示邮箱、昵称、角色、账号状态、Telegram 绑定、租户状态、Bot 数量与注册时间；不返回密码哈希和凭证。
- 新增用户 active/locked 状态管理及审计记录；不能锁定当前管理员或其他管理员账号。
- 新增 shadcn/ui 官方 Input、Table、Card、Badge、Button 组件组合的用户管理页，并加入管理员侧边栏。
- 测试与 CI 待运行；套餐、代理、佣金、API Key 权限及订单系统尚未实现。


## 2026-11-26：群管操作统一改为按钮交互
- 群内管理不再通过 `/members`、`/rules`、`/status` 等命令执行；消息处理不再调用命令分发器。
- Bot 被提升为群管理员时自动发送 Inline Keyboard 主菜单，主人可直接点击进入规则、成员和权限管理。
- 增加主菜单刷新/返回按钮，避免用户需要输入任何群管理命令。
- 继续保留回调阶段校验、主人身份复核、处罚二次确认及现有审计服务。
- 当前变更等待 CI 验证；真实 Telegram 群聊仍需部署后验收。


## 2026-11-26：群管功能扩展第二阶段
- 群成员管理增加分页按钮，每页展示 10 名成员，支持上一页/下一页/刷新。
- 群规菜单增加六种一键预设：欢迎语、离群通知、广告拦截、关键词过滤、刷屏限制和数学入群验证。
- 群规支持启用/停用、二次确认删除；提供最近 20 条规则执行记录查看入口。
- 新增群规删除回调参数校验测试；提交 `3c70c66` 对应 CI 已通过（Go test/vet、前端 typecheck/build 均成功）。
- 所有群管入口和操作均使用 Inline Keyboard，不要求输入斜杠命令。


### Telegram 群规按钮式编辑（第十五批第一阶段）
- **交互**：群规列表每条规则增加“编辑”按钮；按规则类型显示预设按钮，用户通过连续点击选择模板/参数，无需输入 slash command。
- **支持配置**：欢迎语与离群通知模板；关键词过滤/敏感词词组；广告拦截匹配组；反刷屏宽松/标准/严格阈值；入群验证 60/180/300 秒超时及失败后限制发言/移出群组。
- **持久化**：选择后调用既有 `UpdateGroupRule`，保留规则名称、启停状态和优先级，并经过 `ValidateGroupRule` 严格字段校验；保存成功后刷新列表。
- **安全**：编辑 callback 解析严格校验 UUID 与预设白名单；所有 callback 入口继续先验证绑定的平台主人身份；不引入进程内待输入状态。
- **边界**：本阶段使用固定预设，所选配置整体替换当前规则配置；任意自由文本/关键词输入向导、成员详情、处罚历史和群消息管理工具仍待开发。未宣称 Telegram 客户端端到端验收。
- **测试**：增加编辑 callback 参数校验与各规则类型预设配置合法性测试；等待本次 CI 完整验证。


### Telegram 群成员详情与处罚历史（第十五批第二阶段）
- **交互**：成员列表为每位成员增加“成员详情”按钮，点击查看详情并可返回成员列表；仍由 callback 驱动。
- **详情字段**：姓名、Telegram ID、用户名、状态、加入时间、最近活跃时间，以及当前数据库中已采集的管理员权限快照。
- **处罚历史**：按 tenant_id、resource_type 和 groupID:telegramUserID 精确查询最近 5 条 audit_logs，展示动作、操作人和时间；无记录显示空状态。
- **数据边界**：成员数据为 Bot 加入后增量采集，未采集的加入时间/权限显示暂无记录；不将数据库快照冒充 Telegram 实时状态。
- **安全**：所有详情 callback 继续经过统一平台主人校验；用户 ID 严格解析为正 int64，SQL 同时约束租户与群组。
- **验证状态**：等待 CI 执行。


### Telegram 群消息管理与禁言时长（第十五批第三阶段）
- **消息管理**：主菜单新增“消息管理”；列出最近 10 条已采集消息，可选择删除（先确认）、置顶、取消当前置顶。
- **权限校验**：每次消息操作重新调用 getChatMember 检查 Bot 的 delete/pin 权限；消息 ID 必须属于当前租户和群组的已采集消息；Telegram 操作成功后写入 audit_logs。
- **禁言时长**：支持 10 分钟、30 分钟、1 小时、24 小时，所有时长均通过二次确认 callback 选择；ModerateGroupMember 继续负责目标身份、权限、租户和审计校验。
- **测试**：新增消息操作 callback 和禁言时长 callback 白名单测试。
- **边界**：消息管理只列出 Bot 加入后收到并持久化的最近消息；不展示 Bot 无法访问的历史记录。未进行真实 Telegram API 端到端测试，不能将权限和操作效果标为已验收。


### Telegram 群规自定义输入与群公告（第十五批第四阶段）
- **数据库**：新增迁移 000014，创建 telegram_group_pending_inputs；up/down SQL 同步 internal/database/migrations 与 migrations，按租户、群组、Telegram 用户唯一保存会话，5 分钟过期。
- **群规编辑**：欢迎语、离群通知支持自定义文案；关键词过滤支持逗号/换行分隔的自定义词组；广告拦截支持自定义匹配内容。输入后通过现有 UpdateGroupRule/ValidateGroupRule 校验并持久化。
- **群公告**：主菜单增加“群公告”按钮，使用 ForceReply 接收公告正文，发布成功后在 Bot 具备置顶权限时自动置顶；记录平台主人审计。
- **会话安全**：pending state 写入 PostgreSQL，按 tenant/group/Telegram user 隔离，5 分钟超时；提交时再次校验平台主人身份。无效内容不会覆盖旧规则。
- **测试**：新增自定义编辑 callback 白名单和关键词分割去重测试。
- **边界**：仅消费由按钮创建且未过期的输入会话，不将普通消息或 slash command 当作管理操作；真实 Telegram ForceReply、公告发布与置顶仍需部署环境验收。


### Telegram 群组设置与必需频道（第十五批第五阶段）
- **群组设置**：新增修改群名称、修改群简介、生成邀请链接按钮；资料更新调用 editChatTitle/editChatDescription，邀请链接调用 exportChatInviteLink。
- **持久化输入**：pending action 白名单增加 group_title/group_description；迁移 000014 的 internal 与根目录 SQL 同步更新，仍按租户/群组/主人用户隔离，5 分钟过期。
- **审计**：群名称/简介修改成功后写入 audit_logs，资源类型 telegram_group。
- **入群验证**：群规编辑增加必需频道自定义配置，支持 @username 和 -100 ID，最多 10 个；挑战答题时既有 checkRequiredChannels 会逐个调用 getChatMember 验证。
- **测试**：增加关键词输入清洗去重测试；自定义编辑 callback 覆盖 channels 字段。
- **边界**：邀请链接/群资料编辑是否成功取决于 Bot 在真实群组中的权限；未进行 Telegram 客户端端到端验收。


### 第十五批群管扩展 CI 结果补记
- **CI**：GitHub Actions run 45769904098（commit bf70cfe72f867f8fd9efe4df9d7347a65d104eec）Go 测试、PostgreSQL 集成测试、go vet、前端 typecheck/build 全部 success。
- **镜像构建**：同一 commit 的 Docker multi-arch 镜像发布 run 45769904109 在记录时仍为 in_progress，未宣称发布完成。
- **覆盖范围**：验证了本批代码编译、单元/集成测试和前端构建；不代表 Telegram Bot 在真实群组中的权限、ForceReply、群公告、邀请链接、置顶/删除操作已端到端验收。
- **当前群管范围声明**：本批已补齐群规自由输入、必需频道配置、成员处罚时长、消息管理、群公告和群资料设置入口；完整群管需求矩阵仍有警告/申诉、管理员角色、自动处罚、媒体策略、黑白名单、自动回复、定时任务、统计分析、跨群模板/批量配置等未完成项，继续按矩阵推进，不将群管模块标记为整体完成。


## 群管机器人无响应与管理员权限自动同步修复（2026-11-26）
- **故障定位**：群管 Bot 的 `persistUpdate` 入口先调用 `isManagedChat`，该函数只接受 group/supergroup/channel，导致私聊 `/start` 等消息在入口被直接丢弃；群内消息虽进入规则处理，但运行时并没有 `/start` 菜单路由，因此命令不会触发任何回复。问题不是 Telegram 更新完全收不到，而是更新被业务分发层过滤/遗漏。
- **入口修复**：私聊 `/start`、`/menu`、`/help` 现在返回添加 Bot 到群组的指引；群内这三个入口命令会显示 Inline Keyboard 管理主菜单。命令只负责唤起菜单，具体群管操作仍全部通过按钮，不恢复 slash 管理命令。
- **管理员自动授权**：群管 callback 和待输入内容提交不再只允许平台主人；平台主人保持完整权限，其他用户必须由 Telegram `getChatMember` 实时确认当前群身份为 administrator/creator 才能操作。
- **自动撤权**：群管理员被降级、移出或封禁后，下一次按钮操作/输入提交实时校验立即拒绝；chat_member 更新继续写回成员状态与权限快照。授权不依赖人工添加名单，也不跨群生效。
- **安全边界**：普通成员、restricted、left、kicked 均不能操作；群管理员权限仅限当前群，不会获得 TG-Group 网站后台或平台 API 管理权限。
- **测试**：新增 `/start`、`/menu`、`/help` 命令解析（含 `/start@BotName`）与 Telegram 管理员状态判定测试。
- **验证边界**：代码与文档已推送 main；CI/Docker 构建及真实 Telegram 私聊、群内唤起菜单、管理员升降级现场验证待完成。

- **成员处罚兼容**：未绑定 TG-Group 平台账号的 Telegram 群管理员也可执行禁言/封禁/解除操作；复用原 `ModerateGroupMember` 的 Bot 权限、目标管理员保护、Telegram API 与事务审计校验，审计记录通过 `metadata.telegram_user_id` 记录操作者 Telegram ID，`actor_user_id` 保持 NULL，不伪造平台账号。


## 群管机器人菜单分类重构（2026-11-26）
- 将原先“规则管理/成员管理/消息管理”等混合入口调整为 16 个通俗业务分类，主菜单以两列按钮呈现。
- 分类页面展示用途说明和开放状态；已具备的功能通过独立按钮进入对应现有页面，尚未开发的问答、审核、黑白名单、警告、名片、定时、投票、统计等明确标注开发中。
- 管理员管理说明 Telegram 群管理员自动授权/撤权逻辑；群组设置、群公告和 Bot 权限检查保留快捷入口。
- 增加分类 ID 白名单与单元测试。未新增空壳业务能力，不将菜单显示等同于功能完成。


## 群管分类串页问题修复（2026-11-26）
- 用户反馈点击“入群验证”后出现欢迎语、离群通知、广告拦截、关键词过滤、刷屏限制等无关规则。
- 根因：分类按钮统一跳转到未过滤的 `sendGroupRules`，该函数查询并显示当前群组全部规则及全部创建入口。
- 已修正：新增按分类过滤的规则列表；入群验证仅显示 `join_verification`，提示设置仅显示 welcome/leave_notice，刷屏检测仅显示 anti_spam，广告检测仅显示 anti_ad/keyword_filter/sensitive_word。各分类只提供自身创建入口。
- 当前验证引擎实际执行的是数学选择题，并支持超时/失败处理及必需频道成员核验；字母、字母数字组合、私聊验证和 CAPTCHA 尚未实现，文档与页面不将其标为已开放。
- 本次代码提交：`fa81562a75c4391f4043ddba21d27ff742cacc4a`；等待 CI 结果与真实 Telegram 客户端复测。


## 群规分类操作上下文修复（2026-11-26）
- 修复分类列表内创建、编辑、启停、删除、自定义频道配置保存后跳回全量群规列表的问题。
- 根据规则类型统一映射分类，所有成功操作后刷新对应分类；编辑返回和删除确认取消也留在原分类。
- 增加 `TestGroupRuleCategoryKeepsFeatureIsolation` 覆盖分类映射。
- 代码提交：`39662ec`、`a3ab3f7`、`f3c5933`、`3588c57`；等待 CI 和 Docker 构建。


## 入群验证配置展示增强（2026-11-26）
- 入群验证分类现在逐条展示验证方式、秒数时限、失败动作及必需频道列表，不再只显示规则名称。
- 页面明确区分当前已接通的数字加法选择验证与尚未实现的字母、组合、私聊及 CAPTCHA 类型，避免误导管理员。
- 新增 `TestFormatJoinVerificationSummary`。
- 代码提交：`12478c4`、`c409b02`；CI 待执行。


## 入群验证引擎扩展（2026-11-26）
- 增加数据库迁移 `000015`，挑战记录扩展 challenge_type、answer_text、challenge_options；旧数据回填为数学验证选项。
- 新增字母验证码与数字字母组合验证码：用户在群内输入 spoiler 提示中的验证码；验证中只允许发送文本，错误文本消息会删除，成功后检查必需频道成员状态并恢复群默认权限。
- 数学选择验证改为按钮索引绑定挑战选项快照，避免直接把答案放在 callback_data 中。
- 规则校验与生成器测试覆盖 math/letters/alphanumeric，并明确拒绝尚未实现的 captcha 类型。
- 代码提交：`acb68d9`、`6f77eda`、`5374457`、`e5b81d6`、`311d56b`、`9535fde`、`f8a1cc0`、`bceb129`、`1631111`、`8935cc4`；等待 CI。


## 入群验证类型菜单接通（2026-11-26）
- 入群验证分类增加数字、字母、数字字母组合三种规则创建入口；规则编辑页增加方式切换预设。
- 代码提交：`1b0c9d5`、`50df88c`、`af4370b`；等待最新 CI。



## 第一批并行开发：警告与黑白名单数据/服务端基础（2026-11-26）
- 新增 migration 000016：群成员警告记录表、群成员黑名单/白名单/豁免名单表；按 tenant_id + group_id 隔离，用户 ID 使用 Telegram ID，列表类型受数据库 CHECK 约束，唯一索引防止重复条目。
- 同步 internal/database/migrations 与根 migrations 的 up/down 文件。
- 新增群成员名单查询、添加/更新、删除服务方法；新增警告记录写入与按成员查询服务方法，限制原因长度、Telegram 用户 ID、名单类型和来源。
- 新增对应 HTTP API：名单查询/写入/删除、成员警告查询/添加；所有 API 使用当前登录用户的 tenant_id，并通过 group_id 与 telegram_groups 联查验证资源归属。
- 安全修正：不接受客户端提交的操作者 Telegram ID，网站端产生的记录将 actor_telegram_user_id 留空；Telegram 操作端需要从真实 Update 的 from.id 写入，后续接入。
- 涉及文件：internal/database/migrations/000016_group_member_safety.*.sql、migrations/000016_group_member_safety.*.sql、internal/bots/group_rules.go、internal/httpapi/handler.go。
- 测试：本次尚未执行本地 Go/PostgreSQL 测试；等待 GitHub CI。尚未完成网站 UI、Telegram Inline Keyboard、黑名单入群拦截、白名单/豁免优先级、警告自动递进处罚及操作审计闭环，因此这两个模块目前仅为后端基础，不标记完成。
- 下一步：补齐服务集成测试与 API 测试，再接 Telegram 管理入口和实时入群/消息执行链路，随后并行推进问答系统与审核系统。



## 群成员安全模块：Telegram 管理端第一阶段（2026-11-26）
- 群组管理菜单中的“黑白名单”与“警告系统”已从纯开发中入口调整为部分开放，并各自仅显示本分类操作。
- 成员详情增加添加警告、加入黑名单、加入白名单、设为豁免成员按钮；警告历史与当前记录数量在详情中展示。
- 新增群组名单列表查看入口，按当前 tenant/group 读取，最多显示 30 条。
- Telegram callback 操作在现有群管理员实时权限检查之后执行，写入时记录真实 Telegram 操作者 ID。
- 当前明确限制：名单目前仅完成存储和管理，不执行入群拦截或消息拦截；警告目前只记录，不触发自动处罚；删除名单条目、清零警告、自动递进处罚和网站 UI 尚未完成。因此不能将模块标记为完整交付。
- 本轮提交：cafc955（Telegram 管理端操作）、d10a9fd（分类状态修正）。CI 等待最新提交验证。


## 群成员名单执行链路第一阶段（2026-11-26）
- 新成员入群事件现在读取当前租户、当前群组和 Telegram 用户 ID 对应的名单记录，不跨群、不跨租户。
- 优先级规则：黑名单优先于白名单/豁免名单；命中黑名单时跳过欢迎和入群验证流程，并在确认 Bot 具备 can_restrict_members 权限后调用 banChatMember + unbanChatMember 将成员移出群组。
- 白名单和豁免名单跳过入群验证，但仍允许独立欢迎通知执行，避免把“豁免验证”错误扩大为“豁免全部群规”。
- 若名单读取失败或 Bot 权限不足，记录错误并采取不放行后续欢迎/验证流程的保守处理；Telegram API 失败会记录日志，仍需真实群组验收。
- 增加 TestResolveGroupMemberListPolicyPrecedence，覆盖无记录、单名单和黑名单冲突优先级。
- 提交：632aebe（入群名单执行）、0e475d8（优先级逻辑整理）、a38c996（优先级测试）。
- 当前 CI：a38c996 对应 CI 已排队，尚未完成；Docker 发布处于 pending。不得将本批标记为 CI 通过。
- 未完成：名单删除/解除、消息过滤豁免、警告撤销清零和自动递进处罚、网站管理 UI、问答系统及审核系统。


## 问答系统第一阶段（2026-11-26）
- 问答系统不再只是菜单占位：新增 qa 群规类型，直接复用 telegram_group_rules 的持久化、tenant/group 隔离、启停、优先级及规则事件日志。
- 配置字段：triggers（多个触发词）、match_mode（exact/contains/prefix）、response（回复文本）、case_sensitive（是否区分大小写）；服务端严格校验未知字段、触发词数量/长度和回复长度。
- Telegram 消息运行时按已启用规则顺序匹配，命中后调用统一规则通知执行器回复，并记录 qa_reply 执行事件。
- 群管菜单新增问答分类列表与默认问答预设；分类过滤只允许 qa 类型，不与欢迎、广告、刷屏、入群验证混页。
- 新增问答匹配模式测试和配置合法性测试。
- 提交：39eec05（问答配置验证）、b87f15d（消息匹配/回复执行）、fa561de（分类与默认预设）、2fc8dc1（匹配模式测试）、af608c9（配置测试）。
- CI：39eec05 与 b87f15d 对应 CI 已 success；fa561de、2fc8dc1、af608c9 的完整 CI 尚在执行，最新 Docker 发布尚未完成。
- 当前边界：Telegram 真实群聊端到端尚未验证；网站端问答 UI、媒体回复、高级正则匹配尚未实现。


## Telegram 群成员名单管理补齐（2026-11-26）
- 名单列表现在为每条记录提供独立“移除”按钮，先二次确认，再按 tenant/group/user/list_type 精确删除；不影响同一用户的其他名单类型。
- Telegram callback 路由复用既有群管理员实时权限校验，删除前再次经过服务层租户和群组归属约束。
- 更新了名单添加成功提示，明确黑名单入群拦截、白名单/豁免跳过入群验证已经接入，避免继续显示过期的“尚未启用”提示。
- 提交：8a80210（名单移除和确认流程）、35ca387（状态文案修正）。
- 本批最新 CI 尚未完成；Telegram 真实群组删除/重入群场景仍需验收。


## 群成员警告清零第一阶段（2026-11-26）
- 增加 ClearGroupMemberWarnings 服务，删除范围严格限定 tenant_id、group_id、telegram_user_id，并返回删除条数。
- 增加受登录态保护的 DELETE /api/v1/groups/{groupID}/members/{userID}/warnings API；tenant_id 取自当前认证用户，Telegram user ID 从路径解析。
- Telegram 成员详情增加清零警告按钮；先显示不可恢复提示并二次确认，确认后执行清零并刷新成员详情。
- 当前仅实现人工清除历史记录；自动递进处罚策略、警告阈值设置、网站 UI、警告操作审计及真实 Telegram 群聊验收尚未完成。
- 提交：e65a6dc（服务层）、c3803e7（HTTP API）、e800044（Telegram 确认交互）；等待最新 CI。

## 2026-11-26（群成员警告网站端补齐与 Telegram 列表换行修复）

- **网站端警告管理**：成员列表增加逐成员警告记录入口；可查看当前群组该成员的历史记录、填写原因新增人工警告，并在二次确认后清零该成员当前群组全部警告。页面明确提示当前仅记录、不自动处罚。
- **API 接入**：前端新增警告列表、添加、清零 API 客户端函数，继续使用登录态和服务端租户隔离，不接收客户端 tenant_id。
- **Telegram 修复**：黑白名单列表改为真实换行分隔符，避免把反斜杠和字母 n 当作内容显示。
- **涉及文件**：`internal/telegramruntime/rules_engine.go`、`src/lib/api.ts`、`src/pages/GroupMembersPage.tsx`、`docs/DEVELOPMENT-PLAN.md`、`docs/DEVELOPMENT-LOG.md`。
- **验证**：代码已写入 main；GitHub Actions 尚未运行完成，不能据此宣称前端构建或 Go 测试通过。下一步检查 CI，并继续自动递进处罚策略设计与实现。

## 2026-11-26（群成员警告次数统计）

- 新增 `CountGroupMemberWarnings` 服务方法，使用租户/群组/成员三重范围统计全部警告历史，独立于最近 100 条记录列表。
- `GET /api/v1/groups/{groupID}/members/{userID}/warnings` 新增 `total` 字段；网站警告面板显示累计警告次数和当前展示记录数，避免把列表上限误当成总次数。
- 涉及文件：`internal/bots/group_rules.go`、`internal/httpapi/handler.go`、`src/lib/api.ts`、`src/pages/GroupMembersPage.tsx`。
- CI 尚待本批最新提交运行完成；自动递进处罚、操作审计和真实 Telegram 群聊验收仍未完成。


## 2026-11-26（群成员警告递进策略配置）
- 新增群规类型 `warning_escalation`，使用现有群规 CRUD 与租户/群组隔离存储策略。
- 每条策略最多 5 个档位，阈值必须严格递增（1–100）；动作支持 mute/ban。mute 时长限定 1–10080 分钟，ban 不允许携带时长。
- 新增 migration 000017，更新数据库规则类型约束，并同步 internal 与根目录 up/down SQL；回滚时清理新旧版本不兼容的规则记录。
- 网站规则管理增加警告递进策略预设和配置说明；页面明确提示本批仅保存配置，不会自动处罚。
- 新增服务端配置合法性测试，覆盖有效档位、阈值乱序、禁言时长非法及不支持动作。
- **未完成**：自动处罚执行器、目标管理员/群主保护、Bot 实时权限检查、重复处罚幂等和执行审计；CI 与迁移集成测试待本批验证。


## 2026-11-26（群管自动问答网站端闭环补齐）
- 检查发现后端已支持 `qa` 规则校验与运行时 exact/contains/prefix 匹配，但网站规则类型选择器遗漏了 `qa`，导致网站端无法创建自动问答规则。
- 网站规则管理新增“自动问答”类型及可用默认配置：触发词数组、匹配模式、回复内容、大小写敏感；仍通过通用规则创建/更新 API 和服务端严格校验保存。
- 页面说明同步补充三种匹配方式及警告递进策略当前仅配置、未自动处罚的边界。
- 本批为网站端功能入口补齐；Telegram 实际群聊回复仍需部署后真实 Bot 验收，CI 待验证。


## 2026-11-26（群成员名单网站端管理）
- 检查确认后端已有成员名单 API，但网站 API client 与页面均缺失，导致黑名单/白名单/验证豁免只能通过 Telegram 管理入口维护。
- 新增网站 API client 的列表读取、添加/更新和按名单类型删除方法。
- 新增独立“成员名单”页面，支持用户 ID、黑名单/白名单/验证豁免类型、备注、时间展示和逐条删除；删除前二次确认。
- 群成员页增加名单管理入口，保持群组上下文；页面说明黑名单优先级最高，白名单/豁免不影响其他群规。
- 本批复用既有后端 API，不新增数据库结构；CI 与真实 Telegram 入群联调待验证。


## 2026-11-27（开发文档统一校准）

- 复核 main 分支当前需求基线、开发计划、开发日志、README、首页文案、API 文档、本地测试指南，以及警告递进处罚服务实现。
- 将 `docs/DEVELOPMENT-PLAN.md` 顶部整理为当前唯一状态摘要：明确技术栈、已实现/部分实现/未开始模块、P0-P2 顺序和功能完成定义；原有分阶段记录保留为历史追溯，避免覆盖既往开发过程。
- 更新 README 当前可运行功能，纠正“Telegram Inline Keyboard 主菜单仍未开发”等过期描述，并补充当前开发状态路线图链接。
- 更新首页介绍文案的验证能力与开发状态，避免将图片 CAPTCHA、完整双端能力等未交付功能表述为已完成。
- 本次仅更新文档，没有修改业务代码、数据库或部署配置。
- 涉及文件：`README.md`、`docs/DEVELOPMENT-PLAN.md`、`docs/DEVELOPMENT-LOG.md`、`docs/HOMEPAGE-CONTENT.md`。
- 测试：文档变更；尚未执行代码测试。后续业务代码提交必须运行对应 Go 测试、前端构建及 CI。
- 下一步：实现警告递进处罚持久化自动恢复 worker，补充退避、超时回收、幂等和租户隔离测试。


## 2026-11-27（警告递进处罚持久化自动恢复 worker 第一阶段）

- 新增迁移 `000019_warning_escalation_retry_queue`，为执行记录增加 `attempt_count`、`next_retry_at`、`processing_started_at`，并建立部分索引；同步 Go embed 迁移目录与根目录迁移文件。
- 新增 PostgreSQL 持久化重试 worker：每 10 秒扫描队列，使用 `FOR UPDATE SKIP LOCKED` 原子领取任务；失败任务采用 30 秒起步的指数退避，最长 1 小时，最多自动尝试 8 次。
- 对超过 5 分钟仍处于 `processing` 的记录执行 lease 回收，覆盖进程崩溃或异常退出后未写回状态的任务；成功/失败结果写回时同时清理 processing lease。
- API 进程在 Bot 加密服务可用时启动 worker，并在优雅停机时等待 worker 退出。
- 初次自动处罚失败与管理员手动重试失败均写入下一次重试时间；手动重试重置自动尝试计数。
- 新增退避时间、最大尝试次数和 lease 时长单元测试。
- 涉及文件：`internal/database/migrations/000019_*`、`migrations/000019_*`、`internal/bots/warning_escalation_worker.go`、`internal/bots/warning_escalation_worker_test.go`、`internal/bots/warning_escalation.go`、`internal/bots/warning_escalation_history.go`、`cmd/api/main.go`。
- 文档同步：更新开发计划、API 说明和本地测试指南，明确自动重试上限与至少一次执行语义。
- 验证状态：代码和迁移已提交 main；尚未取得本批最新 CI 结果，未声称测试通过。仍需检查 PostgreSQL SQL 语法、迁移回归、并发领取和真实 Telegram 重试行为。
- 风险边界：Telegram API 与 PostgreSQL 无法构成分布式事务；Telegram 已成功但数据库写回前崩溃时，lease 回收可能导致重复调用，不能宣称 exactly-once。
- 下一步：检查最新 GitHub Actions；若失败立即修复。通过后补 PostgreSQL 集成测试，验证多 worker 不重复领取、failed 到期重试、processing lease 恢复和 tenant/group 隔离。


### 自动重试 worker 后续修正（2026-11-27）

- PostgreSQL lease 查询改为数值秒 interval，避免依赖 Go duration 字符串的数据库解析。
- 修正原子领取 SQL 的租户/群组归属检查，改用关联 EXISTS，避免 UPDATE FROM 目标表别名引用问题。
- 增加达到最大尝试次数后、processing lease 已过期的终态清理，避免崩溃发生在最后一次自动尝试时任务永久停留 processing。
- 当前 main 最新提交：`cbd1c90ddd8f84a2b4c02451277365f508c33b19`。
- GitHub Actions：前端 typecheck/build 已 success；Go test/vet 与 Docker 镜像发布仍在运行，最终结果待确认。

## 2026-11-27（自动重试 worker CI 断言修复）

- **CI 结果**：最新 CI 的前端 typecheck/build 通过；Go 测试失败，定位为 `TestWarningEscalationRetryDelay` 对第 8 次退避的期望值写成 64 分钟，与实现中“最长 1 小时”的上限定义冲突。Docker 多架构镜像构建与发布通过。
- **修复**：将第 8 次退避测试期望修正为 1 小时；实现保持 1 小时封顶，不放宽退避上限。
- **提交**：`b80685456428cfdea271cd7e2958da9b109dc5cc`。该修复提交后的 CI 尚待执行完成，当前不能标记 Go 测试通过。
- **下一步**：确认修复提交的 Go/PostgreSQL 测试、vet、前端构建和镜像发布结果；通过后继续补充重试队列 PostgreSQL 并发/租户隔离集成测试。

## 2026-11-27（自动重试队列租户/群组校验前置）

- **审查发现**：重试领取查询原先先选取最早到期记录，再在 UPDATE 阶段验证群组租户归属。如果队列中存在租户与群组不匹配的异常记录，该记录可能被选中但无法更新，导致本轮 worker 提前停止，后续有效任务延迟处理。
- **修复**：将 `telegram_groups` 的 tenant/group 归属 EXISTS 校验前移到候选任务 CTE，再执行 `FOR UPDATE SKIP LOCKED`，无效记录不会阻塞有效队列任务。
- **提交**：`755be34c7e56e664b2f36e1ffb29cd44a2d6e61e`。该提交 CI 正在运行，Go/PostgreSQL 测试与前端构建结果待确认。
- **上一轮 CI**：修正退避测试期望后的提交 `b80685456428cfdea271cd7e2958da9b109dc5cc`，Go/PostgreSQL 测试、go vet 和前端构建均通过；Docker 发布仍在运行。
- **下一步**：确认当前 SQL 修复的 CI 与 Docker 发布；继续增加重试队列 PostgreSQL 并发领取、过期 lease 恢复和租户隔离集成测试。

## 2026-11-27（警告递进处罚重试队列 PostgreSQL 集成测试）

- 新增 PostgreSQL 集成测试，使用独立租户、Bot 和群组数据验证重试领取行为。
- 覆盖租户与群组不匹配的异常队列记录不会阻塞有效任务、超过 5 分钟的 processing lease 会被重新领取并递增尝试次数，以及两个并发 worker 不会领取同一条执行记录。
- 测试仅在 `TEST_DATABASE_URL` 配置时执行；复用项目数据库迁移器，不使用模拟 SQL 替代 PostgreSQL 行为。
- 涉及文件：`internal/bots/warning_escalation_worker_integration_test.go`。
- 提交：`273f7d873e64954912a53cc0ae0ceae91db368f4`；Go/PostgreSQL 测试、vet、前端构建和 Docker 发布结果待最新 Actions 确认。

## 2026-11-27（Web 群成员列表分页）

- 群成员页面原先一次性展示 API 返回的最多 200 条记录，列表较长时缺少翻页操作。
- 新增前端分页，每页 20 条，提供上一页/下一页、当前页码和已采集成员总数；刷新成员后回到第一页。
- 明确展示边界：当前 API 仍只读取最近活动的最多 200 位已采集成员，本次是列表分页，不代表 Telegram 全量成员同步或服务端游标分页已经完成。
- 提交：`00ba19f49aff858e0e651089ad04d8bc643d1030`；前端构建与 Go CI 待最新 Actions 确认。


## 2026-11-27（群成员服务端分页） 

- 将群成员列表从“最多读取 200 条后前端本地切片”调整为真正的服务端分页。
- 新增服务层分页查询与独立总数统计，使用租户 ID + 群组 ID 约束查询；支持 limit/offset，限制单页最多 100 条、offset 最大 100000。
- HTTP API 返回 items、total、limit、offset；前端默认每页 20 条，翻页时只请求当前页数据。
- 保留原有成员排序规则（管理员优先，其次普通成员，再其他状态；组内按最近活动排序）。
- 明确 Telegram Bot API 不提供任意群组全量成员枚举接口，服务端分页只解决已采集数据的分页读取，不代表全量同步。
- 本批尚待 CI 验证；需检查分页边界、跨租户/群组隔离与前端翻页行为。


## 2026-11-27（成员警告历史服务端分页）

- 警告历史 API 原先固定只返回最近 100 条，前端无法查看更早记录；现新增服务层分页查询，按 created_at、id 倒序稳定排序。
- GET /api/v1/groups/{groupID}/members/{userID}/warnings 支持 limit/offset，默认每页 20 条（前端每页 10 条），返回 total、limit、offset；总数继续独立统计，不受当前页限制。
- 网站成员警告面板新增上一页/下一页及总页数显示，清零后回到第一页。
- 查询仍通过 tenant_id、group_id、telegram_user_id 三重条件并联查群组租户归属，不改变现有权限边界。
- 本批待最新 CI 验证；尚未实现处罚执行历史分页、成员搜索与批量管理。


## 2026-11-27（群成员递进处罚执行历史服务端分页）

- 递进处罚执行历史原先只返回固定最多 50 条，现新增分页查询和独立 total 统计；列表与统计均按 tenant_id、group_id、telegram_user_id 过滤，并联查群组租户归属。
- 按 created_at DESC、id DESC 稳定排序，API 支持 limit/offset，限制 limit 1–100、offset 0–100000，返回 items、total、limit、offset。
- 网站成员警告面板增加执行历史分页，每页 10 条；翻页只请求当前页，重试操作后保留当前执行历史页。
- 涉及文件：internal/bots/warning_escalation_history.go、internal/httpapi/warning_escalation.go、src/lib/api.ts、src/pages/GroupMembersPage.tsx、docs/DEVELOPMENT-PLAN.md。
- 本批代码已提交 main；最新 CI 尚未完成，暂不宣称 Go 测试、前端构建或 Docker 发布通过。
- 下一步：确认 CI；随后继续成员搜索（Telegram ID、username、first_name、last_name），再做受权限保护的批量成员操作。


## 2026-11-27（群成员服务端搜索）

- 群成员服务端分页查询增加搜索版本，支持 Telegram 用户 ID（转文本）、username、first_name、last_name 的参数化 ILIKE 模糊匹配。
- 总数统计与当前页列表使用完全相同的 tenant_id、group_id 和搜索过滤条件；保留管理员优先、最近活动排序及稳定 ID 次序。
- GET /api/v1/groups/{groupID}/members 增加 search 参数，限制最多 100 个字符；前端搜索框通过提交触发请求，不在每次输入时请求，搜索和清空均回到第一页。
- 涉及文件：internal/bots/service.go、internal/httpapi/handler.go、src/lib/api.ts、src/pages/GroupMembersPage.tsx、docs/DEVELOPMENT-PLAN.md。
- 本批已提交 main；最新 CI 尚未完成，Go/PostgreSQL 测试、vet 和前端构建结果待确认。
- 下一步：继续群成员批量禁言/解除禁言/封禁/解封，逐成员权限校验、管理员保护、部分成功结果和审计。


## 2026-11-27（群成员批量管理第一阶段）

- 新增 POST /api/v1/groups/{groupID}/members/actions/bulk，支持批量 ban/unban/mute/unmute；请求最多 50 个 Telegram 用户 ID，拒绝非正数和重复 ID。
- 执行时逐个复用 ModerateGroupMember，不绕过 Bot 实时权限检查、目标管理员/群主保护、成员状态校验及现有审计日志；每个成员独立执行，返回逐项结果和成功/失败计数，部分失败不回滚成功项。
- 网站成员列表增加选择框和批量禁言、解除禁言、封禁、解封按钮；操作前二次确认，禁言要求输入有效时长，并明确提示部分失败语义。管理员/群主行不可勾选。
- 涉及文件：internal/httpapi/handler.go、src/lib/api.ts、src/pages/GroupMembersPage.tsx、docs/DEVELOPMENT-PLAN.md。
- 本批代码已提交 main；CI、真实 Telegram 群组权限/状态组合验收待完成。当前批量执行为串行逐人调用，不保证原子性。


## 2026-11-27（批量成员操作校验与选择体验补强）

- 将批量操作请求校验抽为独立纯函数，新增单元测试覆盖：空选择、超过 50 人、非正数 ID、重复 ID、非法动作、禁言时长边界以及非禁言动作携带时长。
- 群成员表格增加“选择本页所有可管理成员”复选框；群主/管理员继续不可选，仍受 50 人上限约束。
- 本批提交：adf15d3（校验函数抽离）、a446421（校验单测）、8947749（本页全选）。
- 下一步继续补批量执行的 HTTP/API 级测试和失败场景处理，再按群管需求矩阵推进其他规则功能。


## 2026-11-27（批量成员操作部分成功路径测试）

- 抽离批量执行器 executeBulkMemberAction，逐项调用现有成员处罚服务；某成员失败后继续处理后续成员，按输入顺序返回每位成员结果。
- 新增测试验证部分失败不会中断后续成员、成功计数准确，以及四种动作和 50 人边界/非法参数。
- 本批提交：6715e3b（执行器抽离）、be23268（执行器和边界测试）。
- HTTP 认证、真实 Telegram 调用和 audit_logs 仍依赖集成环境；本批单测不替代真实群组验收。


- 追加保护：批量接口逐项错误详情限制为最多 500 个 Unicode 字符，避免 Telegram/上游错误信息过长导致响应膨胀（提交 32a7e4d）。


## 2026-11-27（批量成员处罚接口回归补强）

- 扩展 HTTP handler 的服务未配置回归测试，覆盖批量成员处罚路由，确保 Bot/数据库服务未就绪时统一返回 503。
- 增加批量执行器错误详情测试，使用中文多字节字符验证截断严格限制为 500 个 Unicode 字符，不会切断 UTF-8 字符。
- 补齐 `docs/API.md` 的批量成员处罚接口契约：请求格式、人数/时长边界、逐项权限检查、部分成功语义和错误详情上限。
- 当前提交：`8c28820`、`7c39966`、`a869c3c`。
- 仍未完成：带有效登录会话和 PostgreSQL 的 HTTP 集成测试、真实 Telegram 群组验收；本批测试只验证服务未就绪路径与纯执行器行为，不将其表述为端到端验收。


## 2026-11-27（群管：消息与媒体类型限制）

- 新增 `media_restriction` 群规类型，按群组独立配置允许/禁止处理的消息类型列表；当前安全动作仅为删除命中的当前消息。
- 接入 Telegram 消息更新中的 photo、video、animation、sticker、voice、audio、document、video_note、poll、contact、location、venue 类型识别；按规则配置匹配后复用现有删除执行器，执行前仍实时检查 Bot 的 `can_delete_messages` 权限并写入幂等规则事件。
- 网站规则管理页增加“消息与媒体限制”类型与默认配置；Telegram 群管菜单增加独立分类和常见媒体限制预设。
- 增加规则配置校验、重复/非法类型拒绝、消息类型分类及分类路由测试。
- 涉及：`internal/bots/group_rules.go`、`internal/bots/group_rules_test.go`、`internal/telegramruntime/poller.go`、`internal/telegramruntime/rules_engine.go`、`internal/telegramruntime/rules_engine_test.go`、`src/lib/api.ts`、`src/pages/GroupRulesPage.tsx`、`docs/API.md`。
- 本批尚待 CI 验证及真实 Telegram 群组权限验收；当前规则只对 Bot 实际收到的群消息生效，受 Telegram 群组隐私模式与 Bot API 更新可见性限制。


## 2026-11-27（群管：重复消息反刷屏）

- 扩展 `anti_spam` 配置可选项 `duplicate_count`：2–100 次重复文本触发删除，0/省略关闭；原有时间窗消息频率阈值保持兼容。
- 执行器按租户、群组、发送者、时间窗及大小写不敏感的消息文本统计重复次数，命中后复用消息删除权限检查与幂等事件记录。
- 网站默认配置和 Telegram 预设启用重复文本检测；增加有效阈值、越界阈值测试。
- 本项与本批媒体限制功能共同待最新 CI 验证及 Telegram 测试群联调。


## 2026-11-27（群管：反广告例外词）

- 反广告规则新增可选 `exceptions` 例外词数组；执行时先判断例外词，命中则跳过当前反广告规则，未命中才检查 patterns 并删除消息。
- 网站默认配置和 Telegram 群管编辑菜单增加例外词设置；Telegram 修改例外词时保留现有 patterns，不覆盖其他匹配配置。
- 增加例外词配置合法性测试；真实群组效果仍待 CI 和 Telegram 测试群验证。


## 2026-11-27（群管：Telegram 端媒体规则配置）

- Telegram 群管菜单的媒体限制分类增加“自定义限制消息类型”，可输入多行或逗号分隔的类型列表，服务端沿用严格类型白名单校验。
- 规则编辑预设增加常见媒体类型配置；网站端仍可通过规则配置编辑完整 types 数组。
- 反广告例外词现可在 Telegram 端单独配置；修改例外词时保留原有 patterns。
- 补充 Telegram 媒体类型编辑回调及预设配置测试；CI 正在运行。


## 2026-11-27（群管：结构化反广告域名与邀请链接识别）

- 扩展 `anti_ad` 规则：支持 `blocked_domains` 域名黑名单、`allowed_domains` 域名白名单和 `block_invite_links` Telegram 邀请链接拦截开关；保留既有 patterns 与 exceptions。
- 运行时从消息文本/媒体说明中识别 URL、www 链接和裸域名；域名按精确主机及子域匹配，允许域名优先，支持拦截 t.me / telegram.me 的 `/+...` 与 `/joinchat/...` 邀请链接。
- 网站规则默认配置与帮助文案同步；Telegram 群管反广告编辑菜单增加域名黑名单输入，输入 none 可清空，修改时保留已有关键词、例外词和其他选项。
- 增加域名配置校验、非法/重复域名测试、URL/裸域/子域/白名单/邀请链接运行时测试及 Telegram 编辑回调测试。
- 涉及：`internal/bots/group_rules.go`、`internal/bots/group_rules_test.go`、`internal/telegramruntime/rules_engine.go`、`internal/telegramruntime/rules_engine_test.go`、`src/pages/GroupRulesPage.tsx`、`docs/API.md`。
- 本批代码已提交 main，等待 Go tests/vet、前端 typecheck/build 和 Docker CI；真实群组验证仍需部署后确认。当前链接识别只检查 Bot 实际收到的消息文本/说明，不会读取 Telegram 不提供给 Bot 的隐藏内容。


## 2026-11-27（群管：群组保护第一阶段——防机器人）

- 新增 `anti_bot` 群规：新成员事件中识别 Telegram 标记为 Bot 的账号；未命中允许用户名白名单时，复用现有成员处罚服务执行封禁。
- 封禁前仍执行 Bot 实时群管理员/限制成员权限检查、目标管理员保护及成员状态校验；记录幂等群规事件与审计日志。失败时保留失败事件，不会误报封禁成功。
- 网站规则类型、默认配置和说明已增加防机器人规则；Telegram 群管菜单新增“群组保护”分类、规则预设和允许机器人用户名白名单编辑。
- 白名单用户名按大小写不敏感匹配，支持可选 @ 前缀，限制 Telegram 用户名格式；自动封禁动作固定为 ban，不开放任意自定义危险动作。
- 增加规则配置校验、用户名白名单匹配、群规分类和 Telegram 编辑回调测试。
- 涉及：`internal/bots/group_rules.go`、`internal/bots/group_rules_test.go`、`internal/telegramruntime/rules_engine.go`、`internal/telegramruntime/rules_engine_test.go`、`src/lib/api.ts`、`src/pages/GroupRulesPage.tsx`、`docs/API.md`。
- 尚待最新 CI 与真实群组权限验收；只处理 Telegram Update 中明确标记为 is_bot 的新成员，不推断普通账号是否为机器人。


## 2026-11-27（群管：反刷屏分级自动处罚）

- 扩展 `anti_spam` 配置可选 `levels`：按窗口内消息/重复消息计数阈值递增，支持 mute（1–10080 分钟）与 ban，最多 5 档；未配置 levels 保持原有删除消息行为。
- 触发后选择当前计数可达到的最高档位，复用现有成员处罚服务；每次处罚仍实时校验 Bot 的 `can_restrict_members` 权限，并保护群主/管理员，写入成员状态与审计日志。
- 增加同一规则、同一成员的 30 秒处罚冷却：重复或更低等级的处罚不重复执行；若先前只执行了禁言而违规继续升级到封禁，则允许升级执行。每条触发消息仍保留独立群规事件记录。
- 网站端规则说明和默认配置同步；Telegram 端增加“分级处罚：禁言升级”“分级处罚：禁言后封禁”预设，并支持通过 JSON 数组自定义档位、清空档位恢复仅删除模式。
- 增加配置校验测试（阈值顺序、动作、时长）、档位选择测试及 Telegram 预设/自定义编辑回调测试。
- 涉及：`internal/bots/group_rules.go`、`internal/bots/group_rules_test.go`、`internal/telegramruntime/rules_engine.go`、`internal/telegramruntime/rules_engine_test.go`、`src/pages/GroupRulesPage.tsx`、`docs/API.md`。
- 本批已提交 main，等待 CI；真实 Telegram 群组权限与处罚冷却验收仍需部署后完成。


## 2026-11-27（群组保护：批量邀请防护第一阶段）

- 新增 `anti_invite_flood` 群规，按同一邀请者在时间窗内邀请的新成员总数触发；默认预设为 60 秒内 8 人。
- Telegram 新成员服务消息事件记录为 `new_members`，`telegram_user_id` 保存发起邀请的 `message.from`，`message_text` 保存本次新增人数；不会把被邀请成员误当作邀请者。
- 触发后对邀请者执行可配置 mute/ban，支持邀请者 Telegram ID 白名单；复用现有实时 Bot 权限检查、管理员保护、审计和幂等群规事件，成功处罚后 60 秒冷却。
- 网站规则编辑器增加规则类型与默认配置；Telegram 群组保护菜单增加预设创建入口。
- 限制：阈值 2–100 人、时间窗 10–3600 秒；mute 1–10080 分钟；ban 不设置时长；白名单最多 100 个正数 ID。
- 仅统计 Bot 实际收到的 `message.new_chat_members` 服务消息，不代表 Telegram 全量成员/邀请事件枚举；CI 和真实群组验收待确认。


## 2026-11-27（后台导航全量补齐与个人中心）

- **导航结构**：工作台、账户、业务管理和平台管理四个分区；新增代理管理/等级/佣金/API、套餐、订单、支付、授权、财务、赞助商、AI 审核、定时任务、数据统计、操作审计等入口。平台管理入口仅管理员可见。
- **页面保留**：新增统一开发中页面，所有预留业务路由可访问并显示对应模块名称与范围，不再因未实现页面而退回首页；未开发模块明确不开放操作，不伪装成已完成。
- **个人中心**：新增账户资料页，读取当前用户、注册时间、租户信息和 Telegram 关联状态，并提供账号关联及安全页面快捷入口。资料编辑暂不开放，避免在后端没有保存接口时出现假编辑。
- **组件规范审查**：项目需求基线要求 shadcn/ui。检查 package.json、components.json 和 src/components/ui：项目采用 shadcn CLI 配置（radix-nova），交互原语来自 Radix，图标来自 lucide-react；当前没有发现 MUI、Ant Design、Chakra 等第二套 UI 组件库。CaptchaField 与 DashboardLayout 属于业务组件/布局，不是替代 UI 控件库；业务页面使用 src/components/ui 下的 Button、Card、Badge、Input、Label、Dialog、Select、Switch、Table、Tabs、Textarea、Tooltip、Separator 等组件。后续新增控件继续通过 shadcn CLI 添加，避免手写基础控件。
- **涉及文件**：src/App.tsx、src/components/DashboardLayout.tsx、src/pages/PersonalCenterPage.tsx、src/pages/UnderDevelopmentPage.tsx。
- **验证状态**：本批代码已提交 main；等待本次提交对应 CI typecheck/build 与 Docker workflow。尚未进行浏览器逐页交互验收。
- **当前边界**：代理、套餐、订单、支付、授权、财务、赞助商、AI、定时任务、统计和平台审计当前先提供导航与开发中占位页，尚无完整业务 API/数据操作。个人中心当前只读展示，不提供资料编辑。
- **下一步**：先完成全站页面骨架与 shadcn 组件审查，再按业务优先级逐个实现代理、套餐、订单、支付、授权和个人资料编辑，之后恢复群管深度功能开发。

- **导航细节修正**：侧边栏当前项采用精确匹配，群组详情子页面保留群组入口高亮，避免代理管理父级和子级同时高亮。


## 2026-11-27（个人中心可编辑与路由审查）

- **个人资料编辑**：个人中心开放显示名称修改；后端仅允许从当前 Bearer 会话识别用户，不接受客户端传入用户 ID、邮箱、角色或租户。名称去除首尾空格后不能为空，最多 40 个 Unicode 字符。
- **安全审计**：显示名称更新与 `auth.profile_update` 审计日志在同一 PostgreSQL 事务中提交；失败不会返回成功状态。
- **API**：新增 `PATCH /api/v1/auth/profile`，同步更新前端 API 客户端与 API 文档。
- **路由审查修复**：发现原先 `/dashboard/*` 开发中页面兜底规则会提前截获群组详情子路由，导致群消息、成员、规则等页面无法匹配；现调整匹配顺序，先解析群组子路由，再进入开发中页面兜底。
- **组件规范**：个人中心编辑使用现有 shadcn/ui Input、Label、Button；未新增自制基础控件。
- **涉及文件**：internal/auth/profile.go、internal/httpapi/handler.go、internal/httpapi/handler_test.go、src/lib/api.ts、src/pages/PersonalCenterPage.tsx、src/App.tsx、docs/API.md。
- **验证状态**：已提交 main，等待本批最新 CI 验证；未宣称通过，需以 Actions 结果为准。


## 2026-11-27：全站业务工作区交互补齐（第一轮）
- 将通用业务工作区的创建入口改为可展开的表单交互，支持名称、备注、USDT 整数金额和状态字段。
- 增加本地必填校验与金额整数校验；明确当前仅校验草稿，不写数据库、不伪造创建成功。
- 增加按状态筛选、统计周期、每页条数、标签视图、搜索条件与分页控件；数据源未接入时明确展示真实空状态。
- 切换路由时重置当前模块的标签、筛选和草稿状态，避免不同业务模块之间残留表单内容。
- 覆盖范围为 BusinessWorkspacePage 所承载的代理、等级、佣金、API 密钥、套餐、订单、支付、授权、财务、AI、任务、统计、审计及平台管理页面。
- 边界：本轮补齐页面交互，不代表上述模块后端 CRUD、支付、数据库持久化已完成；下一步按现有 Go 数据模型逐模块接 API。


## 2026-11-27：全站页面交互与路由覆盖复核（第二轮）
- 对照 DashboardLayout 的 32 个导航入口与 App 路由/BusinessWorkspacePage 模块配置逐项核对，当前菜单入口均有明确页面路由或业务工作区配置；代理中心入口仍走用户自助等级升级工作区，不引入代理申请/审核流程。
- 账号关联页：刷新时显示加载状态并清理旧提示；解除关联后必须重新读取身份状态成功才提示完成，避免刷新失败却误报解绑成功。
- 个人中心：代理角色在头像卡片与资料字段中正确显示为“代理”，不再落入普通用户文案。
- 平台设置：校验 Bot Username 格式；刷新状态统一管理 loading/error，避免状态读取失败时按钮反馈不一致。
- 安全中心：登录设备与安全日志区分加载中和真实空列表，避免接口响应前短暂显示“暂无记录”。
- 最新 CI 在修复平台设置文件中的换行格式问题后重新触发；最终状态以最新 SHA 的 Actions 结果为准。

## 2026-11-27（群成员名单管理体验补强）

- 成员名单页面增加按名单类型筛选，以及按 Telegram 用户 ID、备注原因的本地搜索；明确搜索范围为当前接口返回的最近 500 条记录，不将本地过滤误称为全量服务端搜索。
- 添加成员表单改为标准提交流程，补充正整数 ID 校验、必填约束与保存状态反馈。
- 移除操作增加逐项忙碌状态，防止重复提交；成功后给出明确反馈，刷新按钮增加加载状态。
- 保持黑名单、白名单、验证豁免原有后端行为与优先级，不改变群规执行语义。
- 涉及：`src/pages/GroupMemberListsPage.tsx`。
- 本批已提交 main；CI 与 Docker 构建待验证。

## 2026-11-27（网站优先：公开路由兜底与 404 页面）

- **优先级调整**：按项目所有者最新要求，当前开发主线切换为网站整体交付；暂停群管功能增量，不继续扩展群成员、群规和群事件页面。
- **页面修复**：新增独立 404 页面，提供返回网站首页和管理中心的明确入口；未知公开 URL 不再错误显示产品首页。为首页、登录、注册、管理中心和其他工作台路由设置对应浏览器标题。
- **UI 规范**：404 页面仅组合仓库已有 shadcn/ui 官方 Badge、Button、Card 组件和 lucide-react 图标。
- **涉及文件**：`src/pages/NotFoundPage.tsx`、`src/App.tsx`。
- **验证**：代码已推送 main；当前提交后的前端构建、Go 测试与 Docker 构建尚待 GitHub Actions 完成。
- **下一步**：优先完成网站用户业务闭环，按代理中心/等级升级、余额与充值、套餐/订单/支付、授权管理顺序推进；真实支付渠道协议须核实后再接入。金额继续使用 USDT 整数，支付成功自动生效，不引入人工审批。

## 2026-11-27（网站首页业务定位与 SEO 元信息）

- 首页功能区从单一群管能力扩展为社群管理 + 账户业务展示，新增代理等级自助升级、余额/套餐/订单、多渠道在线支付三个业务方向。
- 首页文案明确区分基础能力与建设中业务；明确代理支付成功自动生效，但未接通真实服务端前不承诺已上线。
- 更新首页标题区、功能区与建设进度说明，使网站优先路线与当前开发计划一致。
- 更新 `index.html` 的描述、应用名称和 Open Graph 元信息，改善搜索结果与社交分享摘要。
- 涉及文件：`src/App.tsx`、`index.html`。
- UI 继续使用现有 shadcn/ui Badge、Button、Card 组件与 lucide-react 图标；未引入其他 UI 组件库。
- 验证：本批提交后 CI 尚待运行；前端构建结果以对应 GitHub Actions 为准。
- 未完成：代理/余额/套餐/支付目前仍是业务规划页面，需继续实现 Go 服务、PostgreSQL 模型、API、权限、幂等和自动化测试。


## 2026-11-27（代理中心账户查询 API 第一阶段）

- 新增代理账户查询：按当前登录用户返回钱包 USDT 余额、当前代理等级/状态、上下级关系标识及已启用的等级目录。
- 新增钱包流水分页查询：仅查询当前会话用户自己的资金记录，支持 limit/offset，返回总条数；金额字段保持 BIGINT/int64。
- 新用户注册事务内同步创建 USDT 钱包账户，避免新注册用户在余额查询时缺少钱包记录。
- 新增 `GET /api/v1/account/agent` 与 `GET /api/v1/account/wallet/ledger`，两个接口均从 Bearer token 解析用户身份，不接受客户端指定 user_id。
- 新增代理中心页面，真实展示钱包余额、等级目录和资金流水；未接通升级订单/支付前不展示可购买按钮，不制造升级成功假象。
- 新增无数据库服务时接口返回 503 的路由测试。
- 涉及：`internal/auth/agent_wallet.go`、`internal/auth/service.go`、`internal/httpapi/handler.go`、`internal/httpapi/handler_test.go`、`src/lib/api.ts`、`src/pages/AgentCenterPage.tsx`、`src/App.tsx`。
- 当前边界：等级目录和账户/流水查询已接入；管理员等级 CRUD、升级订单、事务扣款、充值与在线支付仍未完成。升级流程继续遵守用户自助购买、支付成功自动生效，不设置人工申请审核。
- 验证：代码已提交 main，等待最新 Go CI、前端构建及 Docker workflow 结果。


## 2026-11-27（代理等级钱包自助升级闭环）

- 新增代理升级订单表，记录升级前后等级、整数 USDT 金额、支付方式、状态、幂等键和支付时间；内部迁移与根目录迁移镜像保持一致。
- 新增钱包余额升级服务：行锁保护钱包与当前代理档案，校验目标等级必须启用且高于当前等级；余额扣减、升级订单、资金流水、代理档案等级变更和用户 agent 角色更新在同一事务中提交。
- 使用 `Idempotency-Key` 防止重复请求重复扣款；同一用户重复提交返回原订单。余额不足、等级无效或代理暂停时拒绝升级。
- 代理中心等级卡片开放真实的余额升级操作；扣款成功后自动刷新等级与余额。未开放在线支付渠道，不伪装在线支付已完成。
- 涉及：`000021_agent_upgrade_orders` 迁移、`internal/auth/agent_wallet.go`、`internal/httpapi/handler.go`、`internal/httpapi/handler_test.go`、`src/lib/api.ts`、`src/pages/AgentCenterPage.tsx`、`docs/API.md`。
- 当前边界：用户钱包余额自助升级已有事务实现；平台管理员等级 CRUD、充值入账、USDT/EPUSDT/GMPay 官方支付接入、订单查询和佣金仍未完成。在线支付成功回调未来必须复用同一事务化升级逻辑或等效幂等处理，不引入人工审批。
- 验证：本轮代码提交后 CI 尚待运行，以最新 main SHA 的 GitHub Actions 结果为准。


## 2026-11-27（平台代理等级配置后台）

- 新增管理员代理等级目录查询、创建和更新 API；严格校验管理员角色，等级标识创建后不可变，使用停用而非物理删除保护历史订单引用。
- 等级配置支持名称、整数 USDT 价格、排序、JSON 权益和启用状态；创建/更新写入平台审计日志。
- 新增平台代理等级配置页面并加入平台管理导航，可查看全部等级、创建等级、编辑等级权益与启停状态。
- 代理中心仅展示启用等级，并按 sort_order 判断可升级目标。
- 涉及：`internal/auth/agent_wallet.go`、`internal/httpapi/handler.go`、`internal/httpapi/handler_test.go`、`src/lib/api.ts`、`src/pages/AdminAgentLevelsPage.tsx`、`src/components/DashboardLayout.tsx`、`src/App.tsx`、`docs/API.md`。
- 验证：本轮中间提交曾发现并修复 Go sort_order 类型不一致问题；当前最新提交仍需等待 CI Go tests/vet、前端构建和 Docker workflow 完成。


## 2026-11-27（代理升级订单历史与验证补强）

- 新增 `GET /api/v1/account/agent/orders`，只按当前认证用户 ID 查询代理升级订单，支持 limit/offset 服务端分页与稳定倒序；不接受任意 user_id 查询参数。
- 代理中心新增最近升级订单列表，展示订单号、支付方式、整数 USDT 金额、创建时间和服务端状态；账户加载同时获取等级、钱包流水和升级订单。
- 新增代理等级输入校验单测，覆盖有效标识、零价等级、负价格、负排序、非法字符、空名称和长度边界。
- 同步更新 API 文档和开发计划，明确钱包充值、支付渠道回调、佣金/结算仍未完成。
- 涉及：`internal/auth/agent_wallet.go`、`internal/auth/service_test.go`、`internal/httpapi/handler.go`、`internal/httpapi/handler_test.go`、`src/lib/api.ts`、`src/pages/AgentCenterPage.tsx`、`docs/API.md`、`docs/DEVELOPMENT-PLAN.md`。
- 验证：上一个稳定基线 `4015cc0` 的 CI 与 Docker 发布均通过；本轮提交的 CI/Docker 结果待 Actions 完成后记录。


- CI 回归补充：新增输入边界测试发现纯空格等级名称此前未被拒绝，已在服务层校验中修复；以 `2d4d8f6` 最新提交重新触发 Go/前端 CI 与 Docker 构建，等待结果。


## 2026-11-27（EPUSDT / GMPay 协议核对与签名原语）

- 核对 EPUSDT 官方 Merchant API 与 API Reference：GMPay 创建订单路由、HMAC-SHA256 规范化签名、商户回调字段、订单状态、EPay MD5 兼容方式和回调确认语义。
- 新增 `internal/payments` GMPay 签名与常量时间验签函数；测试使用官方文档公开示例向量，并覆盖空字段/签名字段排除和参数篡改。
- 新增 `docs/PAYMENTS-INTEGRATION.md`，记录协议、订单状态机、回调事务要求和项目金额约束。
- 重要金额边界：EPUSDT 的 `actual_amount` 为小数加密资产数量，而项目业务要求 USDT 整数；充值实现必须拒绝非整数到账金额，不能浮点四舍五入/截断，或先由产品明确调整最小精度单位。
- 尚未接入支付网关配置、充值订单、主动查单、回调路由和钱包入账；需取得实际 Base URL、PID/Secret、网络/Token 配置与公网 HTTPS 回调地址后联调。
- 参考官方文档：https://www.epusdt.com/api/payment 、https://www.epusdt.com/api/reference。


- 在 GMPay HMAC-SHA256 基础上补齐 EPUSDT EPay 兼容 MD5 签名/常量时间验签函数，并以官方 EPay 文档公开示例向量测试。该兼容算法仅用于明确启用 EPay 兼容模式，不替代新集成优先的 GMPay HMAC-SHA256。


## 2026-11-27（GMPay 钱包充值第一阶段）

- 新增数据库迁移 `000022_wallet_recharge_orders` 及根目录镜像：支付渠道加密配置、钱包充值订单、回调事件去重表和索引。
- 新增支付渠道配置存储：AES-256-GCM 加密商户 Secret，按渠道代码绑定 AEAD Additional Authenticated Data；管理变更与审计日志在同一事务内提交。
- 新增 GMPay 下单客户端：官方 HMAC-SHA256 请求签名、订单号关联、HTTPS 收银台 URL 校验、限时 HTTP 请求和响应大小限制。
- 新增精确 USDT 整数金额解析和 GMPay 回调验证；回调在一个 PostgreSQL 事务中锁定充值订单、钱包入账、写入不可变资金流水并更新订单，重复回调不会二次入账。
- 新增用户充值订单分页查询、创建充值订单 API、GMPay 异步回调 API、管理员支付渠道配置 API。
- 新增管理后台 EPUSDT GMPay 配置页和代理中心 USDT 充值表单/充值订单列表。
- 部署配置：`PAYMENT_CREDENTIALS_ENCRYPTION_KEY`（Base64 32 字节密钥）与 `PAYMENT_PUBLIC_BASE_URL`（HTTPS 公网根地址）需同时设置；没有配置时在线充值保持关闭。
- 当前限制：尚未接入公共可用资产动态读取、主动查单/超时补偿、EPay 下单及 GET 回调、EPUSDT 状态 5/6 复核界面、真实沙箱和生产回调联调；支付能力不得宣称生产已上线。
- 最新验证提交 `089808c` 的 CI 与 Docker 构建仍在运行，结果待记录。


- 部署补齐：安装脚本为支付商户凭证生成并持久化独立 32 字节 AES 密钥；Compose 注入支付加密密钥与可选 HTTPS 公网地址。管理员可先保存渠道配置，只有设置 `TG_GROUP_PAYMENT_PUBLIC_BASE_URL` 后用户充值创建订单才开放。
- 安全补强：支付渠道配置固定 USD 计价与 USDT 资产；网关收银台 URL 必须为 HTTPS 且不能包含 userinfo；网关通过 TLS 返回托管收银台地址。
- 回调数值采用 JSON number 的最短十进制形式参与 HMAC 验签；实际 USDT 金额仍通过精确有理数解析，不使用浮点做钱包计算。
- 已验签但实际到账为小数时，充值订单进入 `review`、记录交易引用且不入账，回调确认 `ok` 停止网关重试，避免资金重复/错误入账。


- 增加 EPUSDT 公共配置读取客户端和管理端受保护 API：从官方 `GET /payments/gmpay/v1/config` 动态读取 `supported_assets`，后台展示可用网络/Token，避免把不受支持的网络硬编码进充值配置。
- 修复禁用渠道行为：禁用后阻止新建充值订单，但保留加密凭证供既有订单回调验签；否则管理员停用渠道会导致已支付订单无法回调入账。


- 新增平台充值订单查询服务/API 与管理后台订单列表：可查看用户、订单金额、实际到账、网关交易号、链上交易引用及 pending/paid/review 等状态；不提供不安全的“手动标记已支付”按钮。
- 网关创建请求发生网络超时等不确定错误时，本地充值单保持 pending，不误标失败；因为网关可能已成功创建订单，后续由回调或主动查单对账确认。


- 新增 EPUSDT 订单状态查询客户端（`GET /pay/check-status/{trade_id}`）和用户本人充值订单刷新 API/按钮；可同步过期、链上确认中、待人工核查状态。
- 安全边界：公开状态查询返回 status=2 时不会直接给钱包加款；只有签名校验通过的 GMPay 商户回调事务才会入账，避免把公开查询接口当作支付凭证。


- CI 验证结果：提交 `e7ef231` 的 Go test、Go vet、Frontend typecheck/build 全部成功；Docker 多架构镜像发布仍在运行。提交 `53fcbd` 仅同步文档状态。


- 新增 API 进程后台充值对账 worker：每 30 秒最多查询 50 笔已有 trade_id 的 pending 订单，更新网关状态、过期和 review 状态；状态 2 不直接入账，继续等待签名回调。轮询失败会更新重试排序，避免早期故障订单长期占满批次。
- Worker 随 API 生命周期启动/优雅停止；没有配置网关或没有待处理订单时不产生入账动作。


## 2026-11-27（用户钱包充值工作台）

- 将已有的用户充值 API 独立接入 `/dashboard/payments`，页面不再落入通用占位工作区；管理员渠道配置仍保留在 `/dashboard/admin/payments`。
- 新增充值订单创建、服务端分页列表、待支付收银台跳转、待支付/待核查订单主动刷新，以及加载、空态、错误和操作反馈。
- 金额前端校验为正整数 USDT；页面明确提示主动查单不直接入账，最终钱包入账仍以服务端验签回调为准。未新增支付成功按钮或客户端入账逻辑。
- 涉及：`src/pages/WalletPaymentsPage.tsx`、`src/App.tsx`。复用既有 `createWalletRecharge`、`listWalletRecharges`、`refreshWalletRecharge` API。
- 验证：等待本分支 GitHub Actions Go test/vet、前端 typecheck/build 结果；真实支付联调仍依赖部署环境配置渠道凭据和 HTTPS 公网回调地址。


## 2026-11-28（套餐目录与平台配置第一阶段）

- 新增 PostgreSQL `000023_plans_catalog` 迁移，并同步 internal embed migrations 与根目录迁移文件。
- 新增套餐数据模型：标识、名称、说明、整数 USDT 价格、有效期、Bot/群组额度、JSON 功能配置、排序与启用状态。
- 新增登录用户套餐目录读取 API；平台管理员可读取全部套餐、创建套餐、编辑配置及上下架。管理员写操作与平台审计日志在同一事务内提交。
- 所有管理员接口服务端验证平台管理员角色；普通用户只能读取开放套餐，不可访问管理接口。
- 新增套餐目录前端页面与平台管理员编辑表单；使用现有 shadcn/ui 组件，不引入新 UI 库。
- 增加套餐标识、整数金额、期限和额度边界单测；同步 API 文档与开发计划。
- **未完成边界**：本阶段不包含订单创建、支付关联、授权自动开通/续期、到期 worker；不能将套餐购买闭环标记为完成。
- 验证：等待本分支 Go test/vet 与前端 typecheck/build CI。


## 2026-11-28（钱包套餐购买、订单与授权第一阶段）

- 新增数据库迁移 `000024_orders_licenses`，建立用户订单与套餐授权表、幂等键唯一约束、订单/到期查询索引；内部 embed migrations 与根目录迁移保持一致。
- 新增钱包购买服务：在同一 PostgreSQL 事务中锁定钱包、验证订单幂等键和开放套餐、扣减整数 USDT、创建已支付订单、写不可变资金流水、开通或续期套餐授权并写审计日志。
- 重复提交同一幂等键返回原订单，不重复扣款；同一幂等键用于不同套餐时拒绝；余额不足、套餐停用/不存在、授权暂停时拒绝购买。
- 同一用户同一套餐重复购买时，在当前授权有效期间从到期时间续期；已到期时从当前时间重新起算。
- 新增本人订单服务端分页查询与授权列表 API，所有数据通过 Bearer 会话解析当前用户 ID。
- 套餐目录页面开放钱包余额购买；新增“我的订单”和“我的授权”真实数据页面。
- **未完成边界**：本阶段只开放钱包余额购买；在线支付订单与网关回调联动、平台全站订单管理、授权暂停/恢复后台、Bot/群组额度运行时 enforcement 与到期 worker 仍待开发。
- 验证：等待本分支 Go test/vet 与前端 typecheck/build CI。


## 2026-11-28（平台订单与授权管理）

- 新增平台管理员全站订单查询 API：按状态筛选、订单号/用户邮箱/昵称搜索、服务端分页；不提供人工标记支付成功或人工入账操作。
- 新增平台管理员全站授权查询 API：按 active/expired/suspended 筛选，支持用户与套餐搜索、分页。
- 新增授权暂停/恢复 API 与管理页面；变更写入平台审计日志。已到期授权不能直接恢复，必须通过购买续期。
- 新增平台订单与授权管理前端页面，接入现有平台管理导航。
- 扩展 PostgreSQL 集成测试，覆盖订单查询、授权查询、暂停/恢复和暂停期间拒绝自助购买。
- 在线支付订单联动、Bot/群组额度 enforcement 与到期 worker 仍待完成。
- 验证：等待本分支 Go test/vet 与前端 typecheck/build CI。


## 2026-11-28（个人财务概览页面）

- 将 `/dashboard/finance` 从通用占位页替换为真实个人财务概览。
- 并行读取本人钱包余额、资金流水、钱包充值订单、套餐订单和套餐授权；各模块独立处理失败，单个接口异常不隐藏其他已成功数据。
- 展示整数 USDT 余额、最近资金变动、充值状态、套餐购买订单与授权期限；不使用演示数据或伪造汇总值。
- 复用既有认证 API，不新增数据库或资金写入操作；页面只读，不提供人工调整余额入口。
- 验证：等待本分支前端 typecheck/build 与 Go test/vet CI。


## 2026-11-28（平台财务与钱包账本概览）

- 新增平台管理员财务摘要 API：钱包账户数、钱包余额总和、账本记录数、正向流水累计与负向流水累计。
- 新增全站钱包资金流水查询 API：按流水类型筛选，支持邮箱/昵称/关联单号/说明搜索及服务端分页。
- 新增平台财务管理页面并加入平台管理导航，展示真实汇总与只读账本记录；明确正负流水累计不等于利润或会计收入。
- 新增 PostgreSQL 集成测试，验证财务摘要与指定用户资金流水筛选。
- 页面不提供人工调整余额入口，不修改钱包资金。
- 验证：等待本分支 Go test/vet 与前端 typecheck/build CI。


## 2026-11-30：平台代理目录第一阶段
- 新增管理员专用 `GET /api/v1/admin/agents`，仅平台管理员可访问；跨租户数据由服务端统一授权。
- 列表展示代理账号、等级、上级代理、直属下级数量、钱包余额、账号状态与创建时间；支持搜索和服务端分页。
- 新增 `/dashboard/admin/agents` 独立页面，替换平台代理管理模块的通用占位页。
- 本阶段严格只读，不提供后台修改代理关系、钱包余额或等级的操作，避免绕过既有钱包升级事务和审计流程。


## 2026-11-30：代理团队目录第一阶段
- 新增登录用户专属 `GET /api/v1/account/agent/team`，仅当前状态为 active 的代理档案可读取直属下级，不支持跨层级枚举。
- 列表展示直属下级邮箱、昵称、代理等级、账号状态、代理状态和加入时间，支持搜索及服务端分页。
- 新增 `/dashboard/agents` 独立页面，替换代理管理通用占位页；无代理权限时明确显示服务端拒绝信息。
- 本阶段只读，不展示下级钱包余额，不提供佣金计算、关系调整或提现等尚未定义规则的操作。


## 2026-11-30：租户业务审计目录第一阶段
- 新增 `GET /api/v1/audit`，仅管理员和代理角色可访问；查询始终绑定当前登录用户的 tenant_id，不提供跨租户参数。
- 展示操作者、动作、资源类型/ID、审计元数据、来源 IP 和时间，支持搜索及服务端分页。
- 新增 `/dashboard/audit` 页面，替换业务审计通用占位页；审计数据只读，不提供修改或删除操作。


## 2026-11-30：平台审计目录第一阶段
- 新增 `GET /api/v1/admin/audit`，后端强制校验平台管理员角色，支持全站审计记录搜索与服务端分页。
- 展示租户、操作者、动作、目标资源、元数据、来源 IP 和时间；页面只读，不提供修改或删除操作。
- 新增 `/dashboard/admin/audit` 页面，替换平台审计通用占位页。


## 2026-11-30：机器人工作区与独立 AI 配置第一阶段
- 产品边界调整：AI、群管、自动问答、赞助商、自动化任务归属用户接入的 Telegram Bot；平台级仅保留账号、套餐、订单、支付、授权和平台运营职责。
- 新增 `telegram_bot_ai_configs`（migration 000025），按 `tenant_id + bot_id` 保存 Provider、模型、启用状态和 AES-256-GCM 加密的 API Key；AAD 绑定租户与 Bot ID，接口不回传密钥明文。
- 新增 Bot AI 配置读取/保存与模型发现 API；支持 OpenAI、DeepSeek、OpenRouter、SiliconFlow、阿里云百炼兼容接口，模型从服务商 `/models` 实时读取。
- 新增 `/dashboard/bots/:botID/settings` 机器人独立设置工作区入口，Bot 列表增加“设置管理”；展示当前 Bot 管理的群组入口。
- 当前阶段只交付配置保存与模型发现；AI 实际对话/审核运行时、问答、赞助商、自动化功能仍需后续接入，不能宣称已完成。
- 同步 `internal/database/migrations` 与根目录 `migrations` 的 000025 up/down 文件。


## 2026-11-30：机器人赞助商配置工作区第一阶段
- 新增 migration 000026 `telegram_bot_sponsors`，按租户和 Bot 保存多条赞助商内容，可选限定该 Bot 管理的群组。
- 新增赞助商 CRUD API，服务端验证 Bot 与群组归属、内容长度、HTTPS 媒体/链接、触发组合、推送间隔、沉寂阈值和冷却范围；所有创建/更新/删除写审计日志。
- 将赞助商表单和列表整合进 `/dashboard/bots/:botID/settings`，支持定时、新成员入群、群聊沉寂触发设置。
- 从全局导航移除群组、AI、赞助商和定时任务等机器人功能入口；旧 AI/赞助商/任务入口统一回到 Bot 选择页，用户从具体 Bot 进入设置。
- 当前仅完成配置 CRUD，Telegram 实际发送与调度 worker 尚未实现，页面明确提示这一边界。
- 同步 `internal/database/migrations` 与根目录 `migrations` 的 000026 up/down 文件。


## 2026-11-30：机器人工作区自动问答入口第一阶段
- 新增 `/dashboard/groups/:groupID/qa` 专用自动问答管理页面，复用现有群规 API 与 `qa` 运行时规则类型。
- 支持创建、编辑、删除问答规则，配置触发词、exact/contains/prefix 匹配、回复内容、大小写敏感、优先级与启用状态。
- 从具体 Bot 设置工作区列出其所属群组，并提供群规、自动问答、成员、名单、消息事件入口；群组仍由服务端 tenant/group 作用域校验。
- 自动问答继续存储在当前群组规则表中，群组归属具体 Bot，从而避免跨机器人问答规则共享。


## 2026-11-30：机器人赞助商发送运行时第一阶段
- migration 000027 为赞助商配置增加 `next_scheduled_at`，新增 `telegram_bot_sponsor_deliveries` 投放账本及唯一触发幂等键。
- Telegram Bot poller 在每轮长轮询前检查到期赞助商定时任务；支持按机器人全部群组或指定群组发送。
- 新成员入群事件触发赞助商消息；普通群消息在满足沉寂阈值时触发一次投放。
- 发送前校验 sponsor 所属租户/Bot/群组、触发类型和群组冷却；使用 sendMessage/sendPhoto 和可选 URL 按钮。
- 每次投放记录 pending/succeeded/failed、Telegram message ID、错误原因与时间；按 Bot/赞助商查询发送历史并服务端分页。
- 图片赞助内容限制为 Telegram caption 可接受的 1024 字符；媒体链接要求 HTTPS；更新配置时重新计算下次调度时间。
- 当前实现为第一阶段投放链路，失败自动重试、复杂时区日历调度及真实群组长期验收仍待完成。
- 同步 `internal/database/migrations` 与根目录 `migrations` 的 000027 up/down 文件。

## 2026-11-30：主分支文档与状态审查（校准记录）

- 直接检查 GitHub main 分支代码树与项目文档，不以口头进度代替代码证据。
- 核对 `docs/REQUIREMENTS.md`、`docs/DEVELOPMENT-PLAN.md`、`docs/DEVELOPMENT-LOG.md`；确认 11 月 30 日已有 Bot 工作区、Bot 独立 AI 配置、赞助商配置与第一阶段发送运行时、Bot 所属群组 QA 入口、代理团队目录和租户/平台审计目录的记录。
- 发现开发计划顶部仍使用 11 月 27 日状态日期，且“网站优先、群管增量暂停”的旧阶段顺序未准确反映 11 月 30 日 Bot 工作区成果；本次将当前状态摘要更新为 11 月 30 日，并保留旧历史记录供追溯。
- 进一步明确 AI 状态：Provider 配置与模型发现已实现，不代表 AI 对话/智能审核运行时已交付。
- 进一步明确赞助商状态：配置 CRUD 与定时/入群/沉寂第一阶段投放运行时已有代码；失败重试、复杂时区日历及真实群组长期运行验收仍待完成。
- 检查提交 `88a426ef40f8193ea000d55deb8718ea8071fce5` 的 Combined Status：当前为 `pending`，状态列表为空；不得记为 CI 通过，需后续复查 Actions workflow runs。
- 下一步转入全站路由、页面与 API 逐项代码审计，优先核查真实交互、占位页、权限隔离、异常状态和 CI 证据；按实际结果继续更新本计划与开发日志。

## 2026-11-30：网站路由与页面真实性抽查

- 核对 `src/App.tsx` 的路由分派：Bot 列表、Bot 工作区、Bot 赞助商投放记录、群组规则/QA/成员/名单/事件、代理中心/团队/平台代理目录、套餐/订单/支付/授权、个人财务/平台财务、租户/平台审计均有对应页面组件；未知路径进入独立 404。
- 核对 `src/pages/BusinessWorkspacePage.tsx`：该组件为通用页面骨架，明确展示“页面已配置·数据接口待接入”“等待真实数据接入”；指标为占位破折号，表格不加载真实记录，主按钮不调用业务 API，创建表单仅做本地校验、不写数据库。
- 当前仍使用该通用骨架的重点菜单包括代理等级、佣金管理、代理 API、数据统计等。它们属于已建页面布局/交互草稿，不属于已交付业务功能；需后续分别建立数据模型/API/权限/真实页面/测试。
- 检查 `src/pages/UnderDevelopmentPage.tsx`：文件保留旧模块路径描述，其中存在平台级 AI/赞助商等旧文案；当前 App 路由未使用该组件，但属于过期死代码，后续清理时需同步修正文案或移除，避免未来误接入旧架构。
- 检查最新 CI run `46308404541`：前端依赖安装与 Build step 已成功；Go test/vet job 的 Test step 尚在执行，Vet 尚未开始。因此当前只记录前端构建通过，整体 CI 保持 pending/in progress。
- 本轮继续审计未修改业务代码，避免在未完成路由/API 盘点前盲目覆盖页面；下一批按通用骨架页面优先级推进真实业务闭环，并逐项更新状态。

## 2026-11-30：CI 状态复核

- 复查后确认提交 `8eb3737119ca3e1ec8341fb5c095fc963c2ce2e8` 对应 CI run `46308404541` 已完成且 conclusion=success；前端 Build 与 Go test/vet 全部通过。
- 本轮随后更新开发计划与日志，最新提交 `daf778f95e1078f2e39d51fe3f3dee6fdc783a8c` 已触发 CI run `46308501541`；读取时状态 queued，等待其独立完成。不得把前一提交的 CI success 当作最新提交的 CI 结果。


## 2026-11-30：定时任务入口路由修正

- 修正 `src/App.tsx`：`/dashboard/tasks` 不再错误显示 Telegram Bot 列表，改为进入独立的定时任务工作区页面，并设置准确的浏览器页面标题。
- 保留 AI 与赞助商旧入口进入 Bot 选择列表的行为，实际配置仍需从具体 Bot 的设置工作区进入，符合 Bot 独立配置边界。
- 当前定时任务工作区仅为待接入骨架；数据库、Bot 作用域 API、调度 worker、时区计划、失败重试与执行记录仍未实现，不宣称任务功能已完成。
- 本次只调整前端路由，不改变后端业务与数据模型；等待本次提交 CI。


## 2026-11-30：代理等级入口去重

- 业务管理侧原有 `/dashboard/agents/levels` 菜单与账户中心“代理中心 / 等级升级”职责重叠，同时平台管理员已有独立的“代理等级配置”入口。
- 移除业务管理侧重复菜单，用户查看自身等级和升级方案统一进入代理中心；平台等级目录的增删改仍只通过平台管理员专用页面和管理员 API。
- 本次为导航职责校正，不代表佣金、代理 API 密钥或统计页面已接入真实业务；这些模块仍按各自的数据模型/API/权限单独开发。


## 2026-11-30：工作区导航状态完善

- 侧边栏当前项匹配支持父级路由前缀；进入 Bot 设置、Bot 投放记录、群组成员/规则/事件等嵌套路由时，正确高亮所属工作区入口。
- 根仪表盘仍使用精确匹配，避免 `/dashboard` 被错误地对所有子页面同时高亮。
- 与代理等级入口去重一并作为导航体验修复提交；不改变任何业务 API 或权限规则。


## 2026-11-30：修复最新 CI 前端构建失败

- 最新主分支提交 `243284d7649f222ad0dc5002c88ac76897e1fb59` 的 CI run `46312141378` 前端 Build 失败，TypeScript 报告 `DashboardLayout.tsx` 第 20、41 行引用 `Crown` 但未导入。
- Go test 与 go vet job 均成功；失败原因限定为前端导航图标 import 遗漏。
- 已在 `src/components/DashboardLayout.tsx` 恢复 `Crown` import，提交 `fc6b923d7f8949a1d0eff3f923d0cc45edf9be7d`；本次修复提交的 CI 尚待 Actions 实际结果确认。
- 下一步继续逐页替换 `BusinessWorkspacePage` 通用占位模块。代理 API 密钥需先落实哈希存储、一次性明文展示、轮换/撤销、scope 和调用审计；数据统计需先确认可靠事件数据源和聚合口径。佣金仍须先确认资金规则，不能自行编造比例或结算规则。


## 2026-11-30：代理等级旧路由兼容

- 将旧路径 `/dashboard/agents/levels` 映射到现有 `AgentCenterPage`，并补充页面标题，确保历史书签进入用户自己的代理等级与升级页面，而不是通用占位工作区。
- 平台管理员的代理等级目录仍独立使用 `/dashboard/admin/agent-levels`，未改变管理员权限边界。
- 该修改仅为路由兼容，不代表代理佣金/API 密钥/统计页面已完成。


## 2026-11-30：数据统计页面接入真实消息事件

- 新增 `src/pages/AnalyticsPage.tsx`，通过 `listGroups` 获取当前租户群组，并以每批 5 个群组的并发上限读取 `listGroupEvents(groupID, 100)`，避免对全部群组无界并发请求。
- 页面增加请求序号保护、手动刷新、部分群组读取失败提示、7/30 天与当前采样筛选、群组消息分布、消息类型和采样发言人数统计。
- `src/App.tsx` 将 `/dashboard/analytics` 映射到真实统计页并补充页面标题，不再展示通用空数据占位页。
- 统计口径明确标注每群组最多 100 条消息的 API 限制，不将采样结果包装成完整历史总量，也不推算成员进退群或处罚指标。
- 下一阶段需在后端增加有时间范围和分页/聚合能力的统计 API；代理 API 密钥和佣金页面仍不能在缺少安全模型或资金规则时虚构数据与操作。

- `BusinessWorkspacePage.tsx` 对 `/dashboard/agents/api-keys` 禁用本地草稿创建按钮；此前通用草稿只做浏览器字段校验，不能生成或持久化 API 凭据。现阶段按钮只会提示业务 API 未接入，避免误导用户。没有添加伪密钥或模拟调用日志。


## 2026-11-30：Bot 工作区异步请求竞态保护

- `src/pages/BotWorkspacePage.tsx` 的初始加载并行读取 Bot、群组、AI 配置和赞助商数据，原实现未区分不同 Bot 路由/连续刷新产生的请求，慢响应可能覆盖当前工作区。
- 新增请求序号；主请求完成后和后续 AI 模型目录请求完成后分别校验序号，只允许当前请求更新状态。组件切换/卸载时使旧序号失效；当前 Bot 未配置 AI Key 时清空模型目录。
- 本次仅修复前端异步状态一致性，不扩大 AI 审核或赞助商调度的已交付范围；后端运行时和 Telegram 实际投放仍需单独验收。
- 代码提交：`72f25fc100cd4c4be560038fce30bf860abc8e13`；CI 结果待本次提交对应 Actions 完成后确认。


## 2026-11-30：群组规则页请求竞态保护

- `src/pages/GroupRulesPage.tsx` 原先直接在异步读取结束时更新规则列表，缺少请求身份校验；切换群组或快速刷新时，慢响应可能覆盖新群组的数据。
- 增加请求序号，在成功、失败和 finally 阶段均只允许最新请求更新状态；组件依赖变化或卸载时使旧请求失效，并在刷新期间明确进入加载状态。
- 本次只修复页面数据一致性，不代表 Telegram 规则 worker、权限或处罚执行链路已完成验收。
- 代码提交：`f7a6d2ed670e810796413d3a3b25e0c55d982cc2`；CI 待运行。


## 2026-11-30：平台设置页面异步请求竞态保护

- 检查平台设置页发现首次加载、手动刷新、保存与清除操作缺少统一请求身份控制；页面切换/卸载或异步响应交错时可能写入过期状态。
- 引入请求序号，所有异步成功、失败和 finally 状态更新均校验请求身份；卸载时使在途请求失效。
- 未修改 API 契约、数据库、Bot 运行逻辑或凭据处理方式。
- 代码提交：`623df4661721bef0fd5abc9a1c3231976e5eee7b`；开发计划提交：`d9d10e9a1dc2f6567e6a97efecaba91f0352ca48`。
- 验证：等待最新主分支 CI。


## 2026-11-30：安全设备撤销请求竞态修复

- 修复 `SecurityPage.tsx`：设备撤销操作完成后重新加载会话列表，现仅允许仍处于当前页面请求序列的结果更新列表、提示和撤销状态。
- 页面切换、手动刷新或组件卸载会使旧请求失效，避免异步回调覆盖其他安全子页面状态。
- 代码提交：`5706a7153cae7139c6b30a5e0b72401b0546ab45`；开发计划提交：`d4979ca686847ff52db11b42665d06452e6239c2`。
- 验证：等待最新主分支 CI。


## 2026-11-30：个人中心与套餐目录异步状态保护

- 个人中心：账户与 Telegram 状态并行加载时校验请求身份；个人资料保存仅允许最新请求更新结果和 loading 状态。
- 套餐目录：加载列表和钱包余额的响应序号保护；购买、套餐创建/编辑结果受操作序号保护；卸载时使未完成操作失效。
- 没有更改服务端业务、API 契约、钱包扣款或套餐授权逻辑。
- 代码提交：`a2db984fd57e2dc0a52744ae9b96fb0831ca75fe`、`fd929ba4a737d6e66fbf7b9720ac47abe624b185`；开发计划提交：`257fcc7170ceb55d0a95712b76fc53050772e8e0`。
- 验证：等待最新主分支 CI。


## 2026-11-30：代理团队页面卸载请求保护

- `AgentTeamPage.tsx` 的列表加载已具备请求序号控制；补充卸载清理，使页面退出后尚未完成的搜索/分页/刷新请求失效，避免异步回调更新已卸载页面。
- 不改变直属下级查询范围、分页参数、服务端租户隔离或接口契约。
- 代码提交：`0d6c706ff12d9eeecccf7d0ed185b2f91646de82`；开发计划提交：`fe0202b92be6d0ce1fddf770782725f2bd8817d1`。
- 验证：等待最新主分支 CI。


## 2026-12-14：网站页面第一阶段审查、合并与镜像发布跟踪

- 审查 PR #23（`feature/website-pages-phase1`），确认其页面边界：佣金、代理 API 密钥和定时任务页面只展示明确的待接入状态，不生成虚假资金数据、伪造 API 凭据或浏览器本地任务；Bot AI 总览仅读取配置状态、不显示 API Key；Bot 赞助商总览汇总真实 Bot 作用域配置。
- 核对 PR #23 head `a9a19ae5c5a17f23fe8ec5e5c48c028677521d20` 的 CI：Frontend typecheck/build 与 Go test/vet 均 success；无未解决 review thread。PR 原为 draft，经审查后转为 ready 并以 squash 方式合并。
- 合并提交：`7e08b5a36b7e6022f3ca0ce110e0761e2ec3a1e3`；PR #23 于 2026-12-14 08:30:04 UTC merged；main 已核实指向该 SHA。
- 合并触发主分支 CI run `49244710695`，以及 Docker 发布 run `49244710628`。记录时 CI 仍在执行，Docker 工作流已开始 QEMU/Buildx 阶段；尚未取得两个镜像 Build and push 步骤最终成功证据，故本条不宣称新镜像已推送成功。
- Docker 工作流目标平台为 `linux/amd64,linux/arm64`，目标包为 `ghcr.io/seanldnet/tg-group-api` 与 `ghcr.io/seanldnet/tg-group-web`，标签为 `latest` 和合并提交 SHA。
- 后续验收必须以该合并 SHA 对应 CI 和 Docker run 的最终结果为准；只有 API/Web 两个 push 步骤均成功，才可将最新镜像状态改为成功。
- 页面合并不代表佣金计算/结算、代理 API Key 生命周期与 scope 审计、定时任务持久化/worker/时区/重试已交付；这些保持待开发。


## 2026-12-14：主分支 CI 与 Docker 镜像发布成功；代理 API 密钥第一阶段开发

- 核验 CI run 49244710695：run conclusion=success；Frontend typecheck/build 与 Go test/vet 两个 job 均 success，对应提交 7e08b5a36b7e6022f3ca0ce110e0761e2ec3a1e3。
- 核验 Docker run 49244710628：Build and publish multi-arch images job success；API 与 Web 的 Build and push 步骤、GHCR 公共权限步骤均 success。
- 对照 .github/workflows/publish-docker.yml，确认 API/Web 均以 linux/amd64,linux/arm64 构建并推送 latest 与 commit SHA 标签；目标包为 ghcr.io/seanldnet/tg-group-api 和 ghcr.io/seanldnet/tg-group-web。
- 新开分支 feature/agent-api-key-lifecycle，提交 af1819174629cdbabdd149a9a798d9ff23334494：新增 API Key migration、Go 服务层与 HTTP 管理路由、API client 和代理密钥管理页面；新增 scope 校验、一次性明文响应、摘要存储、轮换/撤销审计与测试。
- 本分支目前仅实现密钥生命周期管理。第三方 API Bearer 认证、scope enforcement、客户/授权外部端点、调用日志仍未开放；页面已明确说明该边界。
- 本分支测试尚未由 CI 执行；PR 创建后以 Actions 结果为准，不提前宣称测试通过。


## 2026-12-14：代理 API 密钥 CI 问题修复与复验

- PR #24 首轮 CI run 49249924178 的前端构建通过；Go 集成测试暴露审计 SQL JSON 构造参数类型推断错误（prefix 参数缺少 text cast），未将失败结果误记为通过。
- 修复 create/rotate 审计 SQL 的参数显式类型转换；第二轮 run 49250116152 又发现轮换审计中的 replaced_by/prefix 参数同样需要 text cast，继续修复。
- 最终 run 49250317588：Frontend typecheck/build success；Go test success（包含 PostgreSQL agent API key lifecycle 集成测试）；go vet success。PR head 为 449736859147d42e83d85f9db8e5df0c8e559e45。
- PR #24 目前实现创建、列表、原子轮换、撤销与审计；外部 Bearer 认证、scope enforcement、客户/授权 API 端点和调用日志仍未实现，必须继续保持待完成状态。


## 2026-12-14：PR #24 合并后主分支发布验证与代理外部 API 第二阶段

- PR #24 squash merge commit：c2cbde68d2f42b8f089316fa33d1f8b60b0e4d02。
- 主分支 CI run 49250743521 success：Frontend build、Go test、Go vet 全部通过。
- Docker 发布 run 49250743474 success：API 与 Web 镜像 Build and push 均成功，工作流目标 linux/amd64 与 linux/arm64，标签 latest 与 commit SHA；镜像对应 c2cbde68d2f42b8f089316fa33d1f8b60b0e4d02。
- 新分支 feature/agent-api-authentication 正在补齐外部 API Key Bearer 认证、profile/team scope enforcement、每分钟 60 次限流和调用记录查询；新增 migration 000029_agent_api_key_usage。
- PR #25 CI run 49251475018 全部通过（Go/PostgreSQL 集成测试、go vet、前端构建）；PR #25 squash merge commit：35192c6a468283a6f8b12fc060868df5cb863dbd。
- 合并后 main CI run 49251710421 success；Docker run 49251710473 success，API 与 Web 的 Build and push 步骤均成功，目标平台 linux/amd64 与 linux/arm64，标签 latest 与 commit SHA。
- 镜像对应提交 35192c6a468283a6f8b12fc060868df5cb863dbd；生产服务器拉取/部署及目标 PostgreSQL 迁移 000028/000029 的生产验收仍待执行。


## 2026-12-14：Bot 定时任务第一阶段开发

- 新分支 feature/bot-scheduled-tasks：新增 migration 000030_bot_scheduled_tasks、bots 服务层、Poller 调度执行器、HTTP/API 客户端、Bot 工作区定时任务页面及 scheduled task 文档。
- 当前支持 Bot/群组隔离的公告、提醒、文本消息；单次、每日、每周计划；IANA 时区；执行历史；暂停/恢复/删除；审计记录。
- Worker 使用 PostgreSQL SKIP LOCKED 与五分钟租约，最多三次发送尝试；发送结果未知时记录 unknown 且不自动重发。
- 代码和测试已提交分支，PR #26 CI 尚未完成；不提前标记通过。媒体、自动清理、规则动作和完整编辑/手动重放仍未实现。


## 2026-12-14：PR #26 定时任务合并与镜像发布成功

- PR #26 squash merge commit：f4f5ee1ee60fcca76b0bb28b82a913d9422f3693。
- PR CI run 49254015352 success：Go/PostgreSQL tests、go vet、frontend typecheck/build 全部通过。
- 合并后 main CI run 49254282658 success；Docker 发布 run 49254282513 success，API 与 Web 的 Build and push、GHCR public visibility 均 success。
- 镜像对应提交 f4f5ee1ee60fcca76b0bb28b82a913d9422f3693；目标平台 linux/amd64 与 linux/arm64，标签 latest 与 commit SHA；包为 ghcr.io/seanldnet/tg-group-api 和 ghcr.io/seanldnet/tg-group-web。
- migration 000030 已进入 main；生产服务器迁移、真实 Bot 群组消息发送、失败重试和 DST 现场验收仍待完成。


## 2026-12-14：管理员 AI 配置页第一阶段开发

- 新分支 feature/tenant-ai-admin：新增 migration 000031_tenant_ai_configs、租户级 AI 配置服务、管理员 API、模型发现和 AdminAISettingsPage。
- API Key 使用 AEAD 加密存储，租户 ID 作为 AAD；API 不回显密钥，provider 使用后端 allowlist，模型请求禁用重定向并限制响应体。
- owner/admin 可配置 provider/model/key；provider 切换要求新 key；更新写入审计日志。现有 Bot 独立 AI 配置不变。
- 当前未接入 Bot runtime fallback、租户额度、token/cost 计量与 AI 使用审计；PR #27 CI 待验证。


## 2026-12-14：PR #27 管理员 AI 配置合并与镜像发布

- PR #27 首轮 CI run 49255583851 暴露 API Key 控制字符校验字符串转义错误；修正为真实 CR/LF 校验后，run 49255822771 Go/PostgreSQL tests、go vet、frontend build 全部 success。
- PR #27 squash merge commit：c445412102a49485ab10e43f9258d668210b14b2。
- 合并后 main CI run 49256077180 success；Docker 发布 run 49256077094 success，API/Web Build and push 均 success。
- 镜像对应提交 c445412102a49485ab10e43f9258d668210b14b2，目标平台 linux/amd64、linux/arm64，标签 latest 与 commit SHA；GHCR 包 ghcr.io/seanldnet/tg-group-api、ghcr.io/seanldnet/tg-group-web。
- migration 000031 已进入 main；生产部署、服务商真实 API Key 连通验证、Bot runtime fallback、租户额度和 token/cost 计量仍待完成。
