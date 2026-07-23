# Epic E2 · 对局 UI（Session UI）

> 对应：GDD 07（对局流程）、05（主题皮肤）、ADR-002（零依赖状态机）、控制清单 #1/#4/#5/#11/#13
> 铁律：ui 不持有游戏规则，只渲染 core 给的状态（控制清单 #1）。

---

## E2-S1 · 对局状态机（Idle→Playing→Clearing→Cleared）
- **归属 Epic**：E2
- **复杂度**：M
- **依赖**：ADR-002、E1-S7
- **验收标准**
  - AC1 状态转移符合 07 R1：`Idle→Playing→Clearing→Cleared`，可 Pause/Exit 保留进度。
  - AC2 **无倒计时、无 Game Over**（07 R2 / 控制清单 #13）。
  - AC3 胜利判定来自 02 `isCleared`，非计时（07 R3）。
  - AC4 状态变更仅发生在 `session.js`（控制清单 #5）。

## E2-S2 · 棋盘渲染 + 单格交互
- **归属 Epic**：E2
- **复杂度**：M
- **依赖**：E3-S1、E1-S4/S5
- **验收标准**
  - AC1 渲染 4×4 / 6×6 / 9×9 网格，触控目标 ≥56dp（控制清单 #24）。
  - AC2 单格填入触发校验并高亮（correct 弹跳 / conflict 暖黄轻摇，06 R1/R2）。
  - AC3 误触可改/可擦除，不惩罚（07 EC3 / 控制清单 #12）。

## E2-S3 · 数字键盘（数字+图形双编码）+ 擦除
- **归属 Epic**：E2
- **复杂度**：M
- **依赖**：E3-S2
- **验收标准**
  - AC1 键盘数字 + 图形双编码，低识字可辨（05 R2 / 控制清单 #24）。
  - AC2 给定格（puzzle 原值）锁定不可改；玩家格可填/擦（呼应 01 puzzle/solution）。
  - AC3 候选数字仅 T1 显示 1 个且为教学脚手架，T2 起移除（跨 GDD R6 / 架构 §11 C3）。

## E2-S4 · 提示系统（hintBudget 消耗 + 再想想兜底）
- **归属 Epic**：E2
- **复杂度**：M
- **依赖**：E1、03（difficulty）
- **验收标准**
  - AC1 每次提示消耗 `hintBudget`（来自 03），额度用尽仍保留「再想想」温和提示（07 R4 / 03 R2 / 控制清单 #11）。
  - AC2 提示通道不归零（红线③ / 难度模型 §3 / 控制清单 #11）。
  - AC3 T4 显式 `hintBudget=0`，「再想想」常驻兜底（难度模型 §3）。

## E2-S5 · 中断续玩（Pause/Exit 存 currentSession）
- **归属 Epic**：E2
- **复杂度**：S
- **依赖**：E5-S1
- **验收标准**
  - AC1 Pause/Exit 写 `currentSession`（board + hintsUsed + tier + level + theme）（07 R6）。
  - AC2 重开恢复 board/hints，数据一致（07 AC4）。

## E2-S6 · 首关引导（tier1-level1 手把手）
- **归属 Epic**：E2
- **复杂度**：M
- **依赖**：E2-S2
- **验收标准**
  - AC1 t1&l1 触发高亮当前该填格 + 语音/图标引导，可跳过（07 R5）。
  - AC2 仅首次触发，重进不再强制（07 EC4）。

## E2-S7 · 选 theme→tier→level 路由/屏幕
- **归属 Epic**：E2
- **复杂度**：M
- **依赖**：E3-S1、E5-S5（解锁）
- **验收标准**
  - AC1 选 theme→tier→level 到可玩 <1s（查库）（07 AC1 / 控制清单 #30）。
  - AC2 未解锁档灰显不可选（07 R7 / 03 R4）。
  - AC3 过关结算只触发一次（防刷星，07 EC5 / 04 R3）。

---

**Epic E2 退出判据**：完整核心循环可玩、无挫败、可续玩、解锁约束生效；垂直切片即由本 Epic + E1 + E3 + E4 + E5 的最小 Story 组成。
