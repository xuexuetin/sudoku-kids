# 数独小达人 · 架构控制清单（Phase 5 可执行规则）

> 用途：Phase 5 实现时**程序员可立即执行的一页规则**。违反即视为回归。
> 配套：架构文档 `数独小达人_架构文档.md` + `adr/ADR-001..004`。本清单为约束，非实现。

---

## A. 三条铁律（违反即回退）

1. **逻辑/渲染分离**：`js/core/**` 不得出现 `document` / DOM API；`js/ui/**` 不得写游戏规则，只渲染 `core` 给的状态。
2. **运行时零求解**：运行期 bundle（随包 JS）**不得包含任何回溯/求解器**。`validator.js` 只允许「值比对 + 行列宫冲突检测 + isCleared」。
3. **主题=皮肤层**：`theme` 只映射显示（CSS 变量 + 图标），绝不改答案/难度/校验（05 R1）。

---

## B. 架构边界规则

4. 跨模块通信**只经** `core/events.js`，且事件名限 7 个：`correct / wrong / conflict / hintUsed / levelClear / growthStageUp / themeSwitch`。禁止匿名广播或跨模块直接 import 可变单例改状态。
5. 状态变更**只允许**在 `session.js`（对局态）与 `progress.js`（长期态）内发生；其余模块只读。
6. 单例用 ES Module `export const` 暴露，**禁止在模块外 `new` 重建实例**。
7. 题库只经 `puzzle/db.js` 查表；任何「取盘」调用签名 `db.get(tier, level)` → `{puzzle, solution, puzzleId}`。

---

## C. 设计红线（来自 GDD，脚本可校验）

8. **唯一解强制**：题库 100% 唯一解，由**构建脚本**保证；运行期不验证唯一解（02 R4）。
9. **逐关微增 ≤3%**：同档同网格相邻关 `holeCount` 相对增幅 ≤3%（封顶停止，03 R1 / 难度模型 §1）。
10. **给定数下限**：`givenCount ≥` 4×4:6 / 6×6:14 / 9×9:24（01 §5.1.4）。
11. **提示通道不归零**：每档至少 1 种提示通道；T4 显式 `hintBudget=0` 但保留「再想想」（03 R2 / 难度模型 §3）。
12. **不惩罚**：`wrong`/`conflict` 绝不扣分/结束/锁格（02 R3 / 06 R3）。
13. **无倒计时 / 无 Game Over**（07 R2）：永不失败结算。
14. **冲突色恒定暖黄**：`--conflict` 在 `base.css` 统一定义，跨主题不覆盖（05 R3）。

---

## D. 离线 / PWA 规则

15. `sw.js` 预缓存 app shell；`fetch` 对静态与 `data/puzzles/*.json` 用 `cache-first`；导航回退缓存 `index.html`。
16. **题库 JSON 随包 + SW 缓存**；首屏仅取 `t1.json`，后台 `requestIdleCallback` 预热 `t2/t3/t4`（01 EC4 / 07 AC1）。
17. 进度/设置/续玩 → `localStorage`（`storage/store.js`），**同步读写**；启动时同步读回（续玩，07 R6）。
18. **SW 更新策略（主理人已定）**：采用 `skipWaiting` + `clients.claim`；**无活动对局**时静默刷新生效，**有活动对局**时延迟到下次启动生效（避免中断进行中关卡）；禁止静默 stale 缓存（评审 C4 / E6-S4）。
19. iOS Safari 私有模式 `localStorage` 可能抛异常 → `store.js` 全 `try/catch` + 内存回退（04 R1）。

---

## E. 平台 / 可访问性规则

20. **AudioContext** 懒初始化，首个用户手势 `resume()`（iOS/Chrome 自动播放策略，ADR-004）。
21. **震动**经 `navigator.vibrate`，先特性检测 + `try/catch`；iOS Safari 无 vibrate → 静默无震，不报错（06 EC1）。
22. 音效/震动开关（`settings.sfx` / `settings.vibration`）关闭时**仍保留视觉反馈**（06 EC2）。
23. 同类反馈事件 150ms 内去重；连击填对用渐强/合并而非每格重震（06 R5）。
24. 触控目标 ≥56dp（R3 / 05 AC3）；数字 + 图形双编码（05 R2）；色盲备选形状/高对比（05 EC3）。

---

## F. 数据 / 防刷星规则

25. `puzzleId = tier-level-seed` 派生（01 §4）；`clearedSet` 按 `puzzleId` 去重，重复过关不计主星（04 R3）。
26. 成长阶段由 `totalStars` 阈值单调推进（🌱0→发芽3→长叶8→开花15→结果24→🌳35），星数只增不减（04 R2）。
27. 首次过关给星（T1/T2=1⭐, T3=2⭐, T4=3⭐），重玩不计主星（难度模型 §5）。
28. 进度读回失败 → 重置 seed 阶段，不崩（04 EC1）。

---

## G. 性能预算（验收阈值）

29. 取盘查表 <50ms（01 AC2）；单格判定 4×4 <16ms、9×9 <50ms（02 AC1）。
30. 选 theme→tier→level 到可玩 <1s（07 AC1）。
31. 首启后台预热不阻塞入门档（01 AC3 / EC4）。

---

## H. 构建脚本规则（不随包）

32. 求解器**只存在构建脚本**（Node），**不在随包 bundle**。生成：满解→受控挖空→唯一解回退→下限/微增校验→导出 `t1..t4.json`。
33. 题库缺失（极端）→ **重读打包 JSON / SW 缓存重建索引**，**不**引入运行时求解器（ADR-001 C1，修订 01 EC2）。

---

*违反上述任一条 → 视为架构回归，Phase 5/6 质量门拦截。*
