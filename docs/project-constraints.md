# 项目约束

修改本项目前请先阅读本文件。各 Part 的范围和状态见 [`coding-roadmap.md`](coding-roadmap.md)。

## 数据真实性

- 所有票务事实必须来自可追踪的数据源，并保留来源、环境和获取时间。
- Sandbox、fixture 和测试数据不得描述为实时数据。
- 官方规则、第三方票务数据和本项目的规划估算分开展示。订票目标日期是规划估算，不是官方截止日期或售罄预测。
- 未知、请求失败和售罄是三种不同状态，不能互相替代。
- AI 只能使用服务端提供的事实，不能生成价格、余票、预约规则、网址或优先级。详细规则见 [`mvp-data-truth-statement.md`](mvp-data-truth-statement.md)。
- 地图使用 OpenFreeMap 提供的 OpenStreetMap 数据，必须始终显示 OpenFreeMap、OpenMapTiles 和 OpenStreetMap 署名，不得预先或批量下载地图数据。地图上只使用 Wikidata 坐标，不使用 Google Places 数据。
- Google Places 的地址和坐标不长期保存。在地图以外显示时，旁边必须有 “Google Maps” 标注。

## 架构

- 后端是 modular monolith，分为 controller、service、repository、entity 四层。Controller 不直接访问 Repository，也不包含业务规则。
- 新 Provider 必须实现统一的 adapter 接口。一个 Provider 失败不能清空其他来源的结果。
- 所有模型请求都通过 `OpenAiResponsesClient`，并计入每月用量上限。

## 流程

- 不提交 API key、密码或 token，也不提交 `.env`。
- 关键业务规则必须有自动化测试。
- 推送到 `main` 会自动部署前端和后端，因此推送前要运行全部检查。增加数据库 migration 时，必须在 Docker 可用的环境运行集成测试。
- README 和路线图中的状态必须与实际功能一致。
- 公开页面的英文文案改动后，同步更新 [`public-site-copy-zh.md`](public-site-copy-zh.md)。
