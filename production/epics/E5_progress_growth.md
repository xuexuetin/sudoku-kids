# Epic E5 · 进度与成长

> 对应：GDD 04（进度/成长）、03（解锁 mastery）、ADR-003（localStorage）、控制清单 #17/#19/#25/#26/#27/#28
> 进度模型 `progress.js` 单例，持久化 localStorage（控制清单 #5/#17）。

---

## E5-S1 · 进度模型 + localStorage 封装
- **归属 Epic**：E5
- **复杂度**：M
- **依赖**：ADR-003
- **验收标准**
  - AC1 存 totalStars / growthStage / clearedSet / unlockedTiers / lastTheme / settings / currentSession（04 §4 / 架构 §7）。
  - AC2 `store.js` schemaVersion + 安全解析；读回失败重置 seed 不崩（04 EC1 / 控制清单 #28）。
  - AC3 iOS Safari 私有模式 localStorage 异常 → try/catch + 内存回退（04 R1 / 控制清单 #19）。

## E5-S2 · 防刷星 clearedSet
- **归属 Epic**：E5
- **复杂度**：S
- **依赖**：E5-S1
- **验收标准**
  - AC1 同 puzzleId 已在 clearedSet → 重玩不计主星，仅鼓励动效（04 R3 / 控制清单 #25）。
  - AC2 首通给星（T1/T2=1⭐, T3=2⭐, T4=3⭐），重玩不计（难度模型 §5 / 控制清单 #27）。

## E5-S3 · 成长树阶段阈值 + 单调推进
- **归属 Epic**：E5
- **复杂度**：S
- **依赖**：E5-S1
- **验收标准**
  - AC1 阶段由 totalStars 阈值单调推进：🌱0→发芽3→长叶8→开花15→结果24→🌳35（04 §5.2 / 控制清单 #26）。
  - AC2 星数只增不减，阶段不回退（04 R2 / EC4）。

## E5-S4 · 成长树 SVG/CSS 可视化
- **归属 Epic**：E5
- **复杂度**：M
- **依赖**：E5-S3、E3（跨主题共享）
- **验收标准**
  - AC1 SVG + CSS 渲染 6 阶段（04 §5.2）。
  - AC2 由 growthStage 驱动，跨主题一致（04 R2）。
  - AC3 进阶用 200–400ms 回弹仪式（06 R6）。

## E5-S5 · 解锁判定（mastery：连续 3 关 / 无提示）
- **归属 Epic**：E5
- **复杂度**：M
- **依赖**：E5-S1、03（difficulty）
- **验收标准**
  - AC1 T2：T1 连续 3 关过关；T3：T2 连续 3 关过关；T4：T3 连续 3 关**无提示**过关（03 R4 / 难度模型 §4）。
  - AC2 mastery 由 progress 准确判定（03 AC4）。
  - AC3 未解锁档在 UI 灰显不可选（07 R7 / E2-S7）。

---

**Epic E5 退出判据**：离线进度完整、防刷星生效、成长树可视化正确、解锁链按 mastery 准确门控。
