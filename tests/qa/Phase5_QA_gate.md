# Phase 5 质量门报告 — 数独小达人 (H5/PWA)

- **验证角色**：quality-lead（独立验证者，非盖章）
- **工作目录**：`/Users/xueting/WorkBuddy/2026-07-23-21-50-08/`
- **Node**：`/Users/xueting/.workbuddy/binaries/node/versions/22.22.2/bin/node` (v22.22.2)
- **验证性质**：只读验证，**未修改任何游戏代码**。唯一新增文件为 `/tmp/verify_audit.mjs`（仓库外的独立校验脚本，用于独立复算题库唯一解/下限/微增）。

---

## 🟢 总体判定：PASS（附 3 项非阻塞 CONCERNS）

所有 P0 红线与功能门均**独立实证通过**。测试为真断言、唯一解 100% 经独立复算确认、运行期零求解、防刷星生效、冒烟全绿。存在 3 项需在收尾阶段由 design-strategist 确认/文档并合的**非阻塞**问题（详见「CONCERNS」），**无阻塞项（blocking = none）**。

> 本判定为**建议性门控（advisory）**。最终放行由用户决定。

---

## 1. 测试运行与断言真实性（Task 1）

### 1.1 `npm test` 结果
```
> node --test "tests/**/*.test.mjs"
ℹ tests 20   ℹ suites 0
ℹ pass 20    ℹ fail 0    ℹ skipped 0
⠙EXIT_CODE=0
```
**结论：20/20 通过（exit 0），与 engineering-lead 自报一致。**

### 1.2 断言真实性抽查（非空断言）
逐一 Read 全部 4 个测试文件，确认均为**行为级断言**，无空断言：

| 文件 | 关键断言（真实行为） |
|------|------|
| `tests/core/conflict.test.mjs` (6) | `isConflicting` 真实行/列/宫检测；6×6(2×3)与 9×9(3×3) 宫尺寸正确 |
| `tests/core/difficulty.test.mjs` (6) | `relIncreaseLE` 真实相对增幅计算；含红线②封顶、3% 边界、4×4 设计张力 |
| `tests/core/uniqueness.test.mjs` (4) | `isUniqueSolution`（**来自 `scripts/solver.mjs` 构建脚本**，非 js/core）满解=唯一、空盘=多解、9×9 满解=唯一、单空格=唯一 |
| `tests/integration/play.test.mjs` (5) | 完整解题→`levelClear` 一次、首通给星/重玩不计星（防刷星）、冲突事件、提示揭示正确值（T3 耗预算）、T4 rethink 不揭示不耗预算、撤销恢复 |

---

## 2. 红线合规审查（Task 2，源码级）

### 2.1 R2 运行期禁求解 ✅ PASS
- **求解器位置**：`scripts/solver.mjs` 含 `isUniqueSolution` / `generateFullSolution` / `digHoles`，文件头注释明确「仅构建/预热期，不随包」。
- **客户端零引用**：`grep -rn "scripts/solver" js/` → **NONE**。对 `solver|isUniqueSolution|generateFullSolution|generatePuzzle|document|window|localStorage|fetch(` 在 `js/` 全量搜索，仅 `js/core/storage.js` 触碰 `localStorage`（且被 try/catch + 内存回退包裹，Node 可安全 import），**无任何求解器符号进入 `js/`**。
- **`js/core/validator.js` 仅做**：值比对（`isConflicting` 行/列/宫纯比对）、`isCompleted`（无空格）、`isCleared`（board==solution 比对）、`evaluateCell`、`candidates`。**无回溯/求解**。✅
- 唯一解检测仅在构建期（`gen-puzzles.mjs` / `tests`）调用，符合 ADR-001 / 控制清单 #2/#32。

### 2.2 难度 givenCount 下限 6/14/24 ✅ PASS
`js/core/difficulty.js`：
```js
export const GIVEN_FLOOR = { 4: 6, 6: 14, 9: 24 };
```
落实且与 GDD 01 §5.1.4、本任务 brief 一致。独立复算 48 关 `FLOOR_FAIL=0`（见 §3）。

### 2.3 防刷星 ✅ PASS
`js/core/progress.js` `recordClear(puzzleId, tier, stars, hintsUsed)`：
```js
const first = !this.state.clearedSet[puzzleId];
if (first) { /* 累加 stars / tierCleared / tierNoHintCleared */ }
return { first, stars: first ? stars : 0, stageUp, stage };
```
重玩（puzzleId 已在 `clearedSet`）→ `first=false` → 返回 `stars:0`，`totalStars` 不重复累计。集成测试「首通给星、重玩不计星」**实测通过**。`puzzleId` 来自 `db.get` 的稳定数据 id（`session.load` 优先用 `data.puzzleId`），seed 参数不会改写 id，故不存在 seed 换 id 刷星的通道。✅

### 2.4 `js/core` 无 DOM 纯函数（ADR-002）✅ PASS
- `grep` 全 `js/core`：`document/window/navigator/HTMLElement/addEventListener/fetch` **零出现**。
- 唯一浏览器 API 为 `storage.js` 的 `localStorage`，已被 try/catch + `memory` 内存回退包裹 → iOS Safari 私有模式不崩，且 Node 下 import 安全（集成测试即在 Node 运行导入 `DEFAULTS` 成功）。
- 数据层 `js/puzzle/db.js` 为 O(1) 查表（`get(tier,level)` 返回克隆），无 DOM、无解器，纯查表即用。
- 其余 `js/theme`、`js/audio`、`js/ui`、`js/main` 的 DOM 调用**均在 `js/core` 之外**，符合「core 纯函数、UI 在壳层」的分层。

### 2.5 `node --check` 全过 ✅ PASS
对 `js/**/*.js`、`js/**/*.mjs`、`scripts/**`、`sw.js` 共 **23 个文件**逐一 `--check`：`syntax_fail=0`。确认 engineering-lead「node --check 全过」自报属实。

---

## 3. 题库审计复算（Task 3，独立复算）

读取 `tests/evidence/puzzle-audit.json`（48 关，4 档×12），并编写 `/tmp/verify_audit.mjs` **用真实求解器对实际发货题库独立复算**：

| 指标 | 审计 JSON | 独立复算（verify_audit.mjs） | 结论 |
|------|----------|------------------------------|------|
| 唯一解 100%（solutions===1） | 48/48 `unique:true` | `UNIQUE_FAIL=0`，`SOL_UNIQUE_FAIL=0` | ✅ 100% |
| givenCount 下限 | `givenFloor:[]` | `FLOOR_FAIL=0` | ✅ 全满足 |
| 6×6/9×9 逐关微增 ≤3% | 仅 4×4 越线 | `MICRO_FAIL>3%` = 仅 2 项，**均为 4×4** | ✅ 6×6/9×9 达标 |
| 题面/答案一致性（附加） | — | `CONSISTENCY_FAIL=0` | ✅ 发货答案与题面一致 |

- **6×6/9×9 微增明细**：T2 grid6（18→18，0%）、T3 grid6（20→20，0%）、T3 grid9（45→49 各步 ≤2.22%）、T4 grid9（53→56 各步 ≤1.89%）全部 ≤3%。✅
- **4×4 越线条目（已知设计张力，非阻断）**：
  - T1 L3→L4：`holes [7,8]` → (8−7)/7≈14.3%
  - T2 L5→L6：`holes [8,9]` → (9−8)/8=12.5%
  - 二者均被 `difficulty.js` 注释与 `difficulty.test.mjs` 显式标注为「4×4 整数步长已知张力，待 design-strategist 并合」。本任务 brief 将微增红线**明确限定为 6×6/9×9**，故 4×4 越线**不视为本次门控失败**，但需 design-strategist 正式确认/文档化。
- **T4 难度封顶说明（信息项）**：T4 L5–L12 目标 `holeCount=57`，但受唯一解约束实际可挖至 55–56（更偏易、仍 ≥ 下限 24）。属儿童友好、不越红线，记为信息项。

---

## 4. 冒烟测试（Task 4，localhost:8000）

| 资源 | HTTP | Content-Type | 判定 |
|------|------|--------------|------|
| `/` (index.html) | 200 | text/html | ✅ |
| `js/core/validator.js` | 200 | text/javascript | ✅ |
| `js/core/difficulty.js` | 200 | text/javascript | ✅ |
| `js/core/progress.js` | 200 | text/javascript | ✅ |
| `js/data/t1.mjs` | 200 | text/javascript | ✅ |
| `js/data/t3.mjs` | 200 | text/javascript | ✅ |
| `sw.js` | 200 | text/javascript | ✅ |
| `manifest.webmanifest` | 200 | application/manifest+json | ✅ |

- `.mjs` 以 `text/javascript` 提供 —— ESM 模块加载的关键 MIME，若错配（如 `application/octet-stream`）会致模块加载失败；本环境正确。✅
- Service Worker 需 http(s) 才生效，本环境为 `http://localhost:8000`，符合要求。✅

---

## 5. GDD 验收标准抽查（Task 5）

| GDD | AC / 红线 | 实现覆盖 | 结论 |
|-----|-----------|----------|------|
| 01 AC1 | 100% 盘面唯一解 | 独立复算 48/48 | ✅ |
| 01 AC5 | givenCount≥下限 + 逐关微增 | 下限达标；6×6/9×9 微增达标（4×4 张力见 CONCERN-1） | ✅（部分见 C1） |
| 02 AC2 | 冲突检测覆盖行/列/宫 | `isConflicting` + 测试覆盖 | ✅ |
| 02 R4 | 求解仅生成期，运行期禁求解 | grep 零引用 + 源码确认 | ✅ |
| 02 AC4 | 过关判定与 solution 一致 | `isCleared` 比对 + 集成测试 | ✅ |
| 03 AC1 | 档内相邻关微增 ≤3% | 6×6/9×9 达标 | ✅（4×4 见 C1） |
| 03 AC3 | 全档 givenCount≥下限 | 独立复算 FLOOR_FAIL=0 | ✅ |
| 04 AC3 | 同 puzzleId 重玩不计主星 | `recordClear` `first` 门控 + 测试 | ✅ |
| 04 AC2 | 成长阶段随星数单调 | `computeStage` 单调 | ✅ |

---

## 6. CONCERNS（非阻塞，需收尾处理）

### CONCERN-1（Medium，设计张力）— 4×4 逐关微增 >3%
- **现象**：T1 L3→L4 (7→8, +14.3%)、T2 L5→L6 (8→9, +12.5%) 突破 3% 红线。
- **根因**：4×4 整数步长下，相邻关 holeCount 无法凑出 ≤3%（最小跳变即 1 格 ≈12.5–14.3%）。代码与测试已显式标注为「需 design-strategist 确认」。
- **影响**：本任务 brief 将微增红线限定为 6×6/9×9，故**不阻断本次门控**；但 4×4 段的红线②字面未满足。
- **建议**：由 design-strategist 决策并文档化其一：(a) 接受 4×4 整数步长单步跳变（在难度模型/控制清单正式豁免）；或 (b) 调整 4×4 档内封顶策略（如 T1 恒定 7、T2 恒定 8）。

### CONCERN-2（Low，文档不一致）— GDD 03 R3 与 01/实现 的 9×9 下限冲突
- **现象**：GDD 03 §5 R3 写「9×9 givenCount 下限 = 28」；但 GDD 01 §5.1.4、实现 `GIVEN_FLOOR`、本任务 brief 均为 **24**。
- **事实**：48 关 T4 实际 givenCount = 25–28，全部 ≥24（权威下限）；其中多关 =25 < 28。
- **影响**：实现与权威口径（01 + brief）一致，无运行期风险；但若以 GDD 03 的 28 为准则部分 T4 关越线。
- **建议**：将 GDD 03 R3 的 28 修订为 24（与 01/实现/brief 统一），消除文档歧义。

### CONCERN-3（Low，文档不一致）— 成长树阶段数 5 vs 6
- **现象**：实现 `progress.js` 用 5 阶段 `[0,10,30,60,100]`（种子/发芽/幼苗/小树/大树，依美术圣经）；GDD 04 §5 草案与 控制清单 #26 列 6 阶段（🌱0→发芽3→长叶8→开花15→结果24→🌳35）。
- **影响**：代码注释已说明「Phase 5 明确 5 阶段、以美术圣经为准、#26 待架构评审并合」。无运行期风险。
- **建议**：架构评审时统一 GDD 04 / 控制清单 #26 的阈值与阶段数，避免后续维护混淆。

---

## 7. 阻塞项（Blocking）
**无。** 所有 P0 红线与功能门独立实证通过；CONCERNS 均为文档/设计张力层面的非阻塞项。

---

## 8. 证据索引
- 测试输出：`npm test` → 20/20（见 §1.1）。
- 源码审查：`js/core/validator.js`、`difficulty.js`、`progress.js`、`storage.js`、`session.js`、`puzzle.js`、`events.js`、`puzzle/db.js`、`scripts/solver.mjs`（均经 Read）。
- 静态扫描：`js/` 内 solver/DOM 引用 grep（见 §2.1/§2.4）；`node --check` 23 文件 0 失败（见 §2.5）。
- 题库独立复算：`/tmp/verify_audit.mjs` → `UNIQUE_FAIL=0 / FLOOR_FAIL=0 / CONSISTENCY_FAIL=0 / MICRO_FAIL(>3%)=2(均4×4)`。
- 审计文件：`tests/evidence/puzzle-audit.json`（48 关，`givenFloor:[]`）。
- 冒烟：`curl` 8 项资源全 200 + 正确 Content-Type（见 §4）。

---
*质量门报告由 quality-lead 独立出具，未经任何游戏代码改动。判定为建议性，最终放行权归用户。*
