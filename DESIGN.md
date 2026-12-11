## Design Direction

以「业务控制塔」为视觉主线：白色数据面板、薄雾灰画布与创煜绿色作为状态色，形成从同步状态→优先任务→风险订单→团队目标的单向阅读路径。第一视口用“今日优先处理”作为工作号角，右侧以轻量 AI 轨道表达系统正在把三店数据转化为行动，不使用空泛的 SaaS 渐变或装饰性指标。

## Reference Sources

- `C:\Users\HQDGG\.accio\accounts\1805501810_10809009\plugins\installed\alibaba-com-seller-assistant_0.3.81_r2\skills\alibaba-create-website\legokits-canvas\SYSTEM.md`：用于确定清晰层级、状态色与可执行主操作。
- `C:\Users\HQDGG\.accio\accounts\1805501810_10809009\plugins\installed\alibaba-com-seller-assistant_0.3.81_r2\skills\alibaba-create-website\legokits-canvas\craft\reference\anti-ai-slop.md`：用于规避默认紫色渐变、虚构数据卡和无意义装饰。
- 需求来源：`1208创煜-AI系统运营助手_需求框架.xlsx`，三店名称来自用户需求与截图。

## Design Tokens

- `--canvas`: `#F5F7F8`，工作台画布。
- `--panel`: `#FFFFFF`，数据面板。
- `--green`: `#16A678`，正常、完成、主操作。
- `--amber`: `#F2A24A`，临期提醒。
- `--red`: `#E27473`，逾期与高风险。
- `--blue`: `#62A7D8`，辅助分组。
- `--ink`: `#1D2730`，主文字；`--muted`: `#7B8790`，辅助文字。
- 圆角：面板 11–13px，控件 7–9px，标签 4–6px。
- 阴影：仅面板使用低对比度 `0 10px 30px rgba(34,52,62,.05)`。
- 字体：Inter / system-ui，标题使用紧凑字距，指标数字使用高对比度。

## Page Structure

1. `hero-banner`：今日任务摘要、同步结果、AI 优先级；无外部图片，采用 CSS 轨道视觉，适配工作台而非营销站。
2. `kpi-grid`：成交额、新增商机、待跟进/逾期、订单履约率四张实时摘要卡。
3. `lead-panel`：今日待跟进队列，展示公司、客户、国家、产品、分档、负责人、业务评分与到期状态。
4. `distribution-panel`：客户六档中的主要运营分布、总客户数与 AI 分档采纳率。
5. `fulfillment-panel`：3 天内临期、4–7 天临期、已逾期三组；同组保留拖拽视觉把手，禁止跨组逻辑由后续数据层实现。
6. `goal-panel`：团队成交目标、完成率、成员进度。
7. `insight-panel`：AI 洞察与风险提示。
8. `status-footer`：系统健康、店铺关联、审计日志状态。

## Animation Intent

工作台采用低动效策略：只使用 hover、toast 与进度条过渡，不使用 JS 动画库。数据是静态验收样例，未引入轮播和自动计数，避免把未接入的实时数据伪装成动态事实。

## Component Plan

- `app-shell`：侧栏、主区、全局状态。
- `side-nav`：模块切换与权限入口；业务员视图后续可按角色裁剪。
- `toolbar`：三店选择、客户搜索、交叉筛选、刷新。
- `hero-banner`：每日运营摘要。
- `kpi-grid`：经营核心指标。
- `lead-panel` / `lead-row`：商机优先级与节点提醒。
- `distribution-panel`：分档结构与 AI 采纳率。
- `fulfillment-panel` / `order-group`：订单临期分组。
- `goal-panel` / `insight-panel`：团队目标与业务洞察。

## Copy Tone

中文、短句、业务动作导向。使用“今日到期”“逾期 1 天”“处理”“查看全部”“生成最新洞察”等明确动作；不使用“赋能增长”“全链路闭环”等空泛词。金额、客户与订单均标记为当前验收用样例数据，接入真实接口后由同步数据替换。

## Responsive Rules

- 桌面端保留侧栏与双列数据面板。
- 1180px 以下 KPI 变为两列，履约风险分组纵向排列。
- 860px 以下隐藏侧栏，工具条换行，所有主要面板单列。
- 560px 以下 KPI 单列，AI 轨道降级为背景装饰，客户行保留公司、阶段、处理入口。
- 所有交互按钮保留可见文字，不依赖颜色单独传达状态。

## Implementation Notes

使用 React + Vite 单页实现，所有本轮数据为验收样例，未对真实订单、客户原始值做写入。三店筛选、搜索、模块切换、交叉筛选展开、周期切换和操作 toast 已实现；数据接入、角色权限、独立站 API、邮件发送与群机器人需要后续接入授权连接器后再实现。No company ID available — dynamic modules skipped.
