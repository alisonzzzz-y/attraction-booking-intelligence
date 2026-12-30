# ADR 0007：结果页地图改用 OpenStreetMap

状态：部分被 [ADR 0008](0008-vector-map-openfreemap.md) 取代（Leaflet 和标准地图图片）
日期：2026-12-25

## 背景

线上 Google 地图返回 `BillingNotEnabledMapError`，访客会看到错误弹窗。启用结算需要绑定付款方式，用户决定不绑定。

## 决定

- 使用 Leaflet 1.9.4 和 OpenStreetMap 标准地图图片，不需要 key、账号或付款方式。
- 地图只显示 Wikidata 坐标。Google Places 内容不得显示在其他地图上。
- 右下角始终显示 “OpenStreetMap contributors” 署名和链接。
- 只加载用户正在查看的区域，不预先或批量下载。浏览器测试拦截地图图片请求。
- 移除 `@googlemaps/js-api-loader` 和 `VITE_GOOGLE_MAPS_API_KEY`。

## 影响

- OpenStreetMap 的公共服务不保证可用性，也可能停止对某个网站提供服务。图片加载失败时，页面显示提示，景点列表照常工作。
- 地名按当地语言显示。
- 如果访问量明显增加，应改用其他图片服务商，只需修改图片地址和署名。

依据：[Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/)，2026-12-25 核对。
