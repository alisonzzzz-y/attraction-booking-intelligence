# 前端部署记录

最后更新：2027-01-01

## 当前部署

- 平台：Vercel
- 公开地址：<https://attraction-booking-intelligence.vercel.app/>
- 部署来源：GitHub 公开仓库的 `main` 分支
- 自动部署：`main` 分支每次推送都会触发 Vercel production 部署

Vercel 只部署静态 React 前端。Spring Boot 后端部署在 Render，并连接 Railway MySQL，见 [`backend-deployment.md`](backend-deployment.md)。首页、Methodology、条款和隐私页面不依赖后端；结果页的订票日期由浏览器计算，官方说明需要后端。

## Vercel 配置

| 配置项 | 值 |
| --- | --- |
| Framework Preset | Vite |
| Root Directory | `frontend` |
| Build Command | `npm run build`（Vercel 自动识别） |
| Output Directory | `dist` |
| Install Command | `npm install`（Vercel 自动识别） |
| Environment Variables | `VITE_API_BASE_URL`。地图使用 OpenFreeMap，不需要 key；不得配置服务端 secret |

`frontend/vercel.json` 将 `/assets/` 以外的路径重写到 `index.html`，因此 React Router 的深层路由可以由静态托管服务处理。`/assets/` 下不存在的文件返回 404，浏览器才能发现文件缺失。

## 发布时的自动刷新

每次发布都会删除上一个版本的文件。切换期间的几秒内，Vercel 可能返回旧页面，但旧页面需要的样式或代码已经不存在。`frontend/index.html` 中的一小段脚本会处理这种情况：

- 样式或代码加载失败后，每秒检查一次服务器上的页面，最多 20 次。连续两次都是新版本时，自动刷新。
- 刷新后仍然失败就不再刷新，避免反复刷新。页面完整加载一次后，这个限制才会解除。
- 没有新版本时不刷新，例如只是网络中断。
- 刷新标记只保存在当前标签页的历史记录状态中，不使用 cookie 或浏览器存储。
- 地图程序在页面加载完成后才下载，不在此范围内。它加载失败时，地图位置会提示手动刷新。

## 验证状态

- [x] Vercel production 自动部署已经配置。
- [x] 已获得稳定 HTTPS 地址。
- [x] 2026-08-23 本地后端 `./mvnw verify` 通过，共 33 个测试。
- [x] 2026-08-23 前端 lint、format check、13 个单元测试、production build 和 7 个 Playwright 测试通过。
- [x] 2026-12-25 前端 lint、format check、103 个单元测试、production build 和 10 个 Playwright 测试在本地通过。
- [x] 2026-12-25 提交 `0511229` 的 CI 通过，新功能已在公开地址确认可用。
- [x] 2026-12-25 完成线上主要页面、直接打开深层路由和控制台 smoke test（使用开发机网络）。
- [x] 2026-12-25 线上地图改用 OpenStreetMap（提交 `5b6c64c`）。桌面和手机尺寸下地图图片、13 个标记和署名均正常，页面不再请求 Google。Places 和 Viator 接口返回 503，与当前未启用这两个来源的配置一致，不影响其他内容。
- [x] 2026-12-25 从 GitHub Actions 的网络完成线上 smoke test（“Live check” 工作流，桌面和手机尺寸各 1 次）。后端已唤醒时，预约顺序在 0.5 秒内显示。部署后可以手动重新运行。

只有在 Vercel 或 GitHub 明确显示新提交部署成功，并完成线上 smoke test 后，才把本次发布记录为已验证上线。

## 更新方式

以后推送到 GitHub `main` 分支的前端改动会触发 Vercel 自动部署。部署前仍应运行：

```bash
cd frontend
npm run lint
npm run format:check
npm run test
npm run build
npm run test:e2e
```

前端环境变量中不得加入数据库密码、Provider API key 或其他服务端 secret。未来部署后端时，应使用独立的服务端 secret 配置。
