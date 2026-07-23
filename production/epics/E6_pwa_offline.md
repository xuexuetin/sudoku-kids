# Epic E6 · PWA 离线

> 对应：ADR-003（SW + localStorage）、控制清单 #15/#16/#18（SW 更新策略）、manifest
> 离线优先：app shell + 题库 JSON 离线可读；进度 localStorage 同步读写。

---

## E6-S1 · Service Worker app shell 预缓存
- **归属 Epic**：E6
- **复杂度**：M
- **依赖**：无
- **验收标准**
  - AC1 install 预缓存 index.html / css/* / js/** / manifest.json / 图标（控制清单 #15）。
  - AC2 版本化缓存键，activate 清理旧版（架构 §4.1）。
  - AC3 离线可加载 app shell（断网完整，04 AC4）。

## E6-S2 · SW 缓存 data/puzzles + cache-first
- **归属 Epic**：E6
- **复杂度**：S
- **依赖**：E1-S3、E6-S1
- **验收标准**
  - AC1 fetch 对静态与 `data/puzzles/*.json` 用 cache-first（控制清单 #15）。
  - AC2 导航请求回退缓存 index.html（离线壳）。
  - AC3 题库随包 + SW 缓存，离线可取盘（ADR-001 / 架构 §5.2）。

## E6-S3 · manifest.json + 可安装
- **归属 Epic**：E6
- **复杂度**：S
- **依赖**：无
- **验收标准**
  - AC1 含 name / icons / display=standalone / theme_color（PWA 可安装）。
  - AC2 添加到主屏后独立运行，离线可用。

## E6-S4 · SW 更新策略（skipWaiting + clients.claim）
- **归属 Epic**：E6
- **复杂度**：S
- **依赖**：E6-S1、控制清单 #18
- **验收标准**
  - AC1 采用 `skipWaiting` + `clients.claim`（主理人拍板，控制清单 #18）。
  - AC2 **无活动对局**时静默刷新生效；**有活动对局**时延迟到下次启动生效，避免中断进行中关卡。
  - AC3 禁止静默 stale 缓存（评审 C4 / 控制清单 #18）。

---

**Epic E6 退出判据**：PWA 可安装、离线完整可玩；SW 更新不中断活跃对局、无 stale 缓存。
