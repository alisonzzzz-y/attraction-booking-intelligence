# Coding 路线图

最后更新：2026-12-25

本文件只回答三件事：已经做到哪里、接下来按什么顺序做、每一步怎样算完成。Part 编号沿用旧版，其他文档中的引用仍然有效。旧版的逐项实施记录保留在 Git 历史中，可以用 `git show 4b98a94:docs/coding-roadmap.md` 查看。

## 1. 当前状态

产品是一个已公开部署的 Rome 预约决策工具，当前定位为学习和求职作品集。用户选择最长 31 天的停留日期后，可以查看 10 个景点的预约优先级、订票目标日期、官方依据和地图，并保存行程。

- 前端部署在 Vercel，后端部署在 Render，数据库使用 Railway MySQL。
- 票务 Provider 只有 Viator Basic Access Sandbox，没有 production 权限，因此不提供真实价格或实时余票。
- 官方预约规则由人工核对，最近一次统一核对日期是 2026-08-25。

2026-12-25 的前端检查结果记录在 [`deployment.md`](deployment.md)。

## 2. 执行规则

- 一次只执行一个 Part，不提前混入下一部分功能。
- 开始前确认范围，结束时运行与改动相符的测试，并更新本文件的状态。
- 每个完成的 Part 单独提交，保持 Git 历史可解释。
- 价格、余票、预约规则和购买入口只能来自明确授权或人工核对的来源。
- 订票目标日期属于产品规划估算，必须与官方事实分开标注，规则见 [`booking-target-dates.md`](booking-target-dates.md)。
- Sandbox、fixture 和演示数据不得描述为真实实时数据。
- AI 只能解释结构化事实，不能生成价格、余票、预约规则或优先级。
- 单个 Provider 失败不能清空其他来源的结果。
- 新依赖只在当前 Part 确实需要时加入。

## 3. 已完成的部分

| Part | 内容 | 状态 | 详细记录 |
| --- | --- | --- | --- |
| 0 | 工程地基：Spring Boot、React、MySQL、Testcontainers、CI | 已完成 | [`architecture.md`](architecture.md) |
| 1–4 | 公开网站、视觉基础、Methodology 页面和发布前检查 | 已完成（2026-08-18） | [`public-site-copy-zh.md`](public-site-copy-zh.md) |
| 5 | 部署公开前端 | 已部署（2026-08-18），独立网络 smoke test 未见完成记录 | [`deployment.md`](deployment.md) |
| 6 | 提交 Provider 申请 | Viator Sandbox 可用，Tiqets 资料待更正 | [`api-access-notes.md`](api-access-notes.md) |
| 7 | 冻结 MVP 范围和数据真实性规则 | 已完成（2026-08-19） | [ADR 0003](decisions/0003-first-mvp-providers.md)、[`mvp-data-truth-statement.md`](mvp-data-truth-statement.md) |
| 8 | Provider 无关的领域契约 | 已完成（2026-08-19） | [`provider-domain-contract.md`](provider-domain-contract.md) |
| 9 | Viator Sandbox adapter，默认关闭 | 已完成（2026-08-19） | [`viator-sandbox-adapter.md`](viator-sandbox-adapter.md) |
| 10A–10I | Rome 查询、地图联动、6 条 Viator 产品映射、10 个景点的预约优先级 | 已完成 | [`viator-rome-coverage.md`](viator-rome-coverage.md)、[`rome-official-vs-viator-audit.md`](rome-official-vs-viator-audit.md) |
| 10J | 历史余票观察模型 | 仅完成设计，按决定暂缓实现 | [ADR 0004](decisions/0004-historical-availability-observations.md) |
| 11A | 外部调用的 timeout、有限 retry 和部分失败处理 | 已完成 | [`viator-sandbox-adapter.md`](viator-sandbox-adapter.md) |
| 12 | 部署后端并连接公开前端 | 已部署，冷启动问题转入 Part 16 | [`backend-deployment.md`](backend-deployment.md) |
| 14 的已完成部分 | 行程保存、受约束的 AI 解释接口、13 个 evaluation cases | 已完成，AI 解释已由 Part 18 接入页面 | [`ai-explanation.md`](ai-explanation.md)、[`ai-agent-evaluation.md`](ai-agent-evaluation.md) |

Part 15 也已完成，见第 4 节。

另外，9 月已完成后端四层结构调整（[ADR 0006](decisions/0006-classic-layered-backend.md)）、结果页拆分（[`results-page-refactoring-plan.md`](results-page-refactoring-plan.md)）和订票目标日期。

## 4. 接下来的部分

Part 15 至 Part 20 的代码均已完成。待用户处理的事项见第 6 节。

### Part 15：统一结果页的预约顺序

状态：已完成（2026-12-25）。`UNKNOWN` 的标签改为 `Ticket required`。

原问题：梵蒂冈博物馆的订票目标是参观前 60 天，在所有景点中最早，但它的官方优先级是 `UNKNOWN`，因此排在第 8 位，位于免费的 Trevi Fountain 之后。万神殿和圣天使堡也被排在无需预约的景点之后。这与页面标题 “What should I book first?” 矛盾。

范围：

- 需要订票的景点按原始订票目标日期从早到晚排列，不使用被推进到“今天”的日期，避免临近出行时顺序失去区分。
- 免费、无需预约和可选付费的景点排在最后。
- 目标日期相同时，依次按官方优先级和后端返回的顺序排列，保证结果稳定。
- 调整 `UNKNOWN` 景点的标签文案，使它不再与明确的订票日期冲突。官方优先级、置信度和依据保持不变。
- 在 Methodology 页面说明排序依据，并同步更新 [`product-requirements.md`](product-requirements.md) 的排序规则和 [`booking-target-dates.md`](booking-target-dates.md)。

不做：修改后端官方优先级规则，或根据热门程度推断售罄风险。

验收：梵蒂冈排在所有目标日期更晚的景点之前，无需预约的景点位于末尾；自动化测试覆盖远期行程、临近行程、目标日期相同和优先级请求失败。

### Part 16：冷启动恢复与行程可靠性

状态：已完成（2026-12-25）。

线上实测（2026-12-25，后端空闲 16 分钟以上后首次访问，1 次）：10 张景点卡片在 0.7 秒显示；优先级请求第三次成功，预约顺序在 92.8 秒显示；卡片顺序前后一致。

已完成：

- 读取已保存行程时，对连接失败、超时和 5xx 进行退避重试，总时限 2 分钟，并提供手动重试。只有 404 才提示行程不存在。
- 创建行程的 `POST` 不自动重试，避免重复创建。
- “Change dates” 保留行程 ID、原日期和已选景点，再次保存时更新原行程。
- 条款和隐私页面说明，持有行程链接的人可以查看并修改该行程。

- 结果页打开后立即显示 10 个景点，不等待后端。等待期间卡片显示 “Checking priority”，只有最终失败才显示 “Priority unavailable” 和手动重试。
- 等待期间的排列使用与最终结果相同的规划天数和目录顺序，避免优先级返回后卡片跳动。它不代表官方优先级。
- 优先级请求对连接失败、超时和 5xx 退避重试，每次最长 30 秒，总时限 2 分钟；不重试 4xx。
- 地点和票务请求只在没有收到响应时重试。Provider 关闭时接口会返回 503，等待不会改变结果。
- 请求超时覆盖响应体的读取过程。
- 优先级返回前可以选择景点，但不能保存，避免冷启动时超时后重复创建行程。

原问题：后端空闲后会休眠，2026-09-16 记录的一次应用启动约 87 秒。优先级请求最长等待 120 秒且不自动重试；其他来源也没有数据时，用户在此期间看不到景点。排查记录见 [`priority-availability-investigation-2026-09-16.md`](priority-availability-investigation-2026-09-16.md)。

不做：账号系统，或仅靠延长超时解决问题。后端继续使用会休眠的免费实例，不升级为付费实例（2026-12-25 确认），因此等待期间的页面体验是本 Part 的重点。

验收：自动化测试覆盖优先级请求的休眠后恢复、临时 503 和持续不可用；部署后实测一次休眠后的首次访问，并记录耗时。

### Part 17：重新核对官方预约规则

状态：已完成（2026-12-25）。核对结果见 [`rome-official-vs-viator-audit.md`](rome-official-vs-viator-audit.md) 第 2.2 节。

结果：圣天使堡改为 `BOOK_SOON`；梵蒂冈和万神殿没有新的依据，继续保留 `UNKNOWN`。景点详情现在显示开放日、停留期间的闭馆日和核对日期。5 个景点的官网从本机无法直接打开，改用网页存档核对，并按存档日期记录。

原问题：官方规则统一核对于 2026-08-25，开售规则核对于 2026-09-16，都可能已经变化。

范围：

- 逐一核对 10 个景点的预约要求、官方依据页和购票入口，以及斗兽场和万神殿的开售规则。
- 重点查找梵蒂冈、万神殿和圣天使堡是否有明确的预约建议，以减少 `UNKNOWN`。没有依据时继续保留 `UNKNOWN`。
- 将统一的核对日期改为每个景点单独记录。
- 同时核对每个景点的固定闭馆日和常规开放时间，并记录来源。Part 20 按天安排行程时需要这些数据，目前没有。
- 规定核对周期，并在页面上提示核对时间过久的规则。建议周期为 90 天。
- 更新 [`rome-official-vs-viator-audit.md`](rome-official-vs-viator-audit.md)。

不做：自动抓取官方网站。

验收：每个景点都有可访问的来源、单独的核对日期和对应测试；无法访问的页面如实记录，不更新其核对日期。

### Part 18：将 AI 解释接入结果页

状态：功能已完成（2026-12-25）。公开环境目前使用规则模板。启用模型还需要在 Render 设置密钥和 `AI_MONTHLY_TOKEN_LIMIT`，步骤见 [`ai-explanation.md`](ai-explanation.md)。

原问题：`GET /api/v1/rome/booking-explanation` 已经完成，但前端没有调用，用户无法看到。

范围：

- 在结果页增加一段简短解释，标明内容由模型生成还是来自规则模板，并可以查看依据。
- 确保解释内容与 Part 15 的页面顺序一致。当前接口使用后端优先级顺序，接入前需要对齐。
- 解释请求独立加载，失败时不影响景点列表。
- 公开环境可以启用模型（2026-12-25 确认）。模型按用量收费，启用前必须先设置费用上限和请求频率限制。达到上限、未配置密钥或模型失败时使用模板。
- 启用时更新隐私页面，说明发送给模型服务商的数据。

不做：开放式聊天，或让 AI 决定排序。

验收：模型、模板和失败三种状态都有前端测试；原有 13 个 evaluation cases 继续通过，并新增页面顺序与解释一致的用例。

### Part 19：公开页面收尾与作品集材料

状态：代码已完成（2026-12-25），隐私页面的联系方式待用户提供。

线上检查（2026-12-25，桌面和手机尺寸各 1 次）：选择日期、预约顺序、行程草稿、景点详情、保存、重新打开和删除行程均正常。地图不正常：桌面尺寸下 Google 返回 `BillingNotEnabledMapError`，地图上出现错误弹窗。演示已录制，因画面中有该弹窗，暂不放入仓库。地图随后改用 OpenStreetMap，见 [ADR 0007](decisions/0007-openstreetmap-results-map.md)。

结果：

- 首页和 Methodology 的状态文案、条款页和隐私页已更新，文档中的冲突描述已修正。
- 第三方票务不再写 “Coming soon”，改为 “Not compared” 和 “We do not show a verified third-party option”。
- 在地图以外显示 Google 地址时，旁边标注 “Google Maps”。备用坐标改用 Wikidata（CC0），前端代码中不再保存 Google 的坐标和地址。
- 保存的行程可以删除，需要二次确认。不设自动过期。
- 移除没有入口的 `/map-preview` 测试页，并增加 “Page not found” 页面。
- 项目约束写入 [`project-constraints.md`](project-constraints.md)。

原范围：

- 将第三方票务的 “Coming soon” 改为不作承诺的表述。
- 核对地图以外的 Google Places 内容是否满足 attribution 要求。
- 为隐私页面提供联系方式，并决定保存的行程是否需要删除或过期机制。
- 确认 `/map-preview` 是否继续公开。
- 恢复一份精简的项目约束文件，供后续开发使用。
- 完成独立网络 smoke test，并录制简短的端到端演示。

验收：公开文案与实际功能一致；桌面和手机都能完成核心流程；演示不把 Sandbox 数据描述为实时数据。

### Part 20：行程规划 chatbot

状态：最小版本已完成（2026-12-25）。公开环境目前只提供规则草稿。设置模型密钥和 `AI_MONTHLY_TOKEN_LIMIT` 后，聊天框才会出现。真实模型的回答质量尚未验证，目前只用本地模拟服务测试过。

结果：

- 接口为 `POST /api/v1/rome/itinerary-drafts`，页面位置在结果页的 “Day plan”。
- 没有模型时，由规则按闭馆日、区域和每日上限排出草稿。
- 有模型时，用户可以用自己的话修改草稿。事实由服务端直接放入请求，模型没有工具，只能返回日期、景点 ID 和一个问题类别，不能返回文字。页面上的句子全部由前端固定编写。
- 模型草稿必须通过服务端规则检查，否则保留原草稿并提示。
- 每段对话最多 6 条消息，每条 300 字符；所有访客合计每小时 30 次；同时受每月用量上限约束。
- 确认后只替换已选景点。按天的安排不保存，页面会说明。
- 灵活日期的行程需要先选定确切日期。

原计划：预期价值不确定，因此先做最小版本，再决定是否扩展。

目标：用户用自己的话描述偏好，例如节奏、兴趣或已订好的门票，chatbot 根据停留日期推荐景点，并给出按天安排的行程草稿。

前置条件：Part 17 已补充闭馆日和开放时间；Part 18 已在公开环境验证模型、费用上限和频率限制。

最小版本的范围：

- 只推荐目录中的 10 个 Rome 景点，停留日期沿用当前行程，最长 31 天。
- 预约规则、订票目标日期、闭馆日和位置只能通过服务端工具读取，每条建议都能查看依据。
- 行程由模型起草，再由服务端规则检查：日期在停留范围内、不安排在闭馆日、景点 ID 有效。检查不通过的草稿不展示。
- 草稿需要用户确认后才能应用到行程，chatbot 不能自行保存或修改。
- 限制单次对话的长度、请求频率和总费用。模型不可用时，结果页和行程保存照常工作。
- 更新隐私页面，说明聊天内容会发送给模型服务商，并提醒用户不要输入个人信息。默认不保存聊天记录。
- 更新 [`mvp-data-truth-statement.md`](mvp-data-truth-statement.md) 和 [`ai-explanation.md`](ai-explanation.md)。两份文档目前只允许 AI 解释事实，且不接受用户自由输入。

不做：回答价格或余票、代为订票、推荐目录以外的地点、改变结果页的预约顺序。景点间通行时间需要另外接入 Routes API，最小版本只按位置远近分组。

验收：自动化测试覆盖编造价格或余票、目录外地点、闭馆日安排、超出停留日期、提示词注入、超出费用上限和模型失败；未经用户确认，行程不会改变。

## 5. 暂停的部分

| 内容 | 暂停原因 | 恢复条件 |
| --- | --- | --- |
| Part 10J 的历史余票采集和提前天数统计 | 没有合适的 production 权限 | 满足 ADR 0004 的实施条件 |
| Part 11B 的统一编排、circuit breaker 和缓存 | 只有一个 Sandbox Provider，缓存条款也未确认 | 获得 production 权限并确认缓存条款 |
| Part 13 的第二个 Provider 和价格比较 | 文档中没有 Tiqets 获批记录 | 获得第二个 Provider 的权限和比较许可 |
| Part 14 的账号、路线规划和提醒 | 不影响当前核心流程 | Part 15 至 Part 20 已完成，可以重新评估 |

## 6. 待确认事项

1. Viator 和 Tiqets 在 2026-08-19 之后是否有新回复。如有，需要更新 [`api-access-notes.md`](api-access-notes.md) 并重新评估第 5 节。
2. 隐私页面使用的联系方式。公开邮箱或 GitHub 账号前需要用户确认。
3. AI 模型每月的费用上限。Part 18 在公开环境启用模型前需要确定，在此之前只使用规则模板。

已确认（2026-12-25）：不为后端休眠付费；地图改用 OpenStreetMap，不绑定付款方式；公开环境可以启用 AI 模型；行程规划 chatbot 放在最后。
