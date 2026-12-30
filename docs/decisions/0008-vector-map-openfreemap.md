# ADR 0008：地图改用 MapLibre 和 OpenFreeMap

状态：已接受
日期：2026-12-30

## 背景

OpenStreetMap 标准地图图片颜色多、标注密，盖过了景点标记，而且图片的颜色不能调整。第一版使用的 Google 地图更清楚，但 Google 要求启用结算并绑定付款方式，用户在 2026-12-25 决定不绑定。

## 决定

- 使用 MapLibre GL JS 和 OpenFreeMap 的矢量地图数据，不需要 key、账号或付款方式。
- 地图样式由本项目自己定义，见 `frontend/src/features/attractions/mapStyle.ts`：浅色地面、灰蓝色道路、浅绿色公园和蓝色河流。
- 有英文名称时，地名优先显示英文。
- 右下角始终显示 OpenFreeMap、OpenMapTiles 和 OpenStreetMap 署名，小屏幕上也不折叠。
- 继续只显示 Wikidata 坐标，只加载用户正在查看的区域。自动测试拦截地图请求。
- 触屏上单指滚动页面，双指移动地图。

本决定取代 [ADR 0007](0007-openstreetmap-results-map.md) 中关于 Leaflet 和标准地图图片的部分。

## 影响

- 地图程序压缩后约 270 KB，比 Leaflet 大。它在页面加载完成后才下载，不影响首屏。
- 浏览器需要支持 WebGL 2。不支持或加载失败时，页面显示提示，景点列表照常工作。
- OpenFreeMap 是免费服务，不保证可用性。需要更换时，只需修改 `mapStyle.ts` 中的数据和字体地址。

依据：[OpenFreeMap Terms of Service](https://openfreemap.org/tos/) 和 [Privacy Policy](https://openfreemap.org/privacy/)，2026-12-30 核对。
