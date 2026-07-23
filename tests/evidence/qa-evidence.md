# 质量门证据 · 工程侧 (QA Evidence — Engineering Half)

**项目**：数独小达人 (Sudoku Little Master) H5/PWA
**阶段**：Phase 5 制作已完成 → Phase 5/6 质量门
**出具方**：engineering-lead (程基岩)
**日期**：2026-07-23
**范围**：本文件覆盖**可由无头环境（Node + 静态服务器）独立验证**的工程证据。真实浏览器内的交互/视觉/音频/触达/离线 由 quality-lead (严守真) 另行执行浏览器级冒烟（见末尾 Handoff）。

---

## 1. 验证总览 (Verification Summary)

| # | 检查项 | 方法 | 结果 | 证据 |
|---|--------|------|------|------|
| 1 | 唯一解（红线①） | `npm run verify` 复算全部 48 盘 | **PASS** 48/48 | `tests/evidence/unique-solution-report.json` |
| 2 | 唯一解（构建期） | 生成脚本自校验 | PASS 48/48 | `tests/evidence/puzzle-audit.json` |
| 3 | 校验逻辑（冲突/完成） | 单元测试 + 集成 | PASS | `tests/core/conflict.test.mjs` |
| 4 | 难度分级（given 下限） | 审计 | PASS (无违反) | `puzzle-audit.json` issues.givenFloor=[] |
| 5 | 难度分级（逐关微增≤3%） | 审计 | PASS (6×6/9×9) | 见 §4 CONCERN-1 |
| 6 | 进度保存 / 防刷星 | 集成测试 | PASS | `tests/integration/play.test.mjs` |
| 7 | 数据完整 + 每关可玩闭环 | 全 48 关无头冒烟 | PASS 12/12 测试 | `tests/integration/tiers.test.mjs` |
| 8 | 运行期零求解（R2/ADR-001） | 求解器仅在 `scripts/`，core 不含 | PASS | `scripts/solver.mjs` 不随包 |
| 9 | 构建完整性 | `node --check` 全部模块 | PASS (22 模块) | §5 |
| 10 | PWA 静态服务 + MIME | HTTP 冒烟 | PASS | §6 |
| 11 | 单元测试 + 集成 | `npm test` | **PASS 32/32** | §3 |

---

## 2. 唯一解权威复验 (Red-line ①)

`tests/evidence/verify-unique.mjs` **不依赖构建期 audit**，直接读取运行期浏览器实际加载的 `js/data/t1..t4.mjs`，用构建期求解器 `isUniqueSolution` 逐盘复算：

- 4×4 (T1): 12/12 唯一
- 4×4→6×6 (T2): 12/12 唯一
- 6×6→9×9 (T3): 12/12 唯一
- 9×9 (T4): 12/12 唯一
- **合计 48/48 唯一解。任一非唯一 → 退出码 1（CI 红）。**

> 复验与构建期 audit 双重守护，确保"发布物本身"满足唯一解强制红线。

---

## 3. 测试套件 (npm test → 32/32)

- `tests/core/conflict.test.mjs` — 行/列/宫冲突 + 完成判定
- `tests/core/difficulty.test.mjs` — 4 阶分级、given 下限、微增审计
- `tests/core/uniqueness.test.mjs` — 求解器唯一解判定（4×4 / 9×9 满解、单空、空盘）
- `tests/integration/play.test.mjs` — 完整闭环：levelClear 一次、首通给星/重玩不计星（防刷星）、冲突事件（暖黄无惩罚）、T3 提示揭示消耗预算、T4 再想想不揭示不消耗、撤销恢复
- `tests/integration/tiers.test.mjs`（新增）— 全 48 关：题库齐全+尺寸正确、题面可解（空格有解值/给出格与解一致）、每关完整解题 levelClear 恰好一次且清空

---

## 4. 难度分级审计 (given 下限 + 逐关微增)

**given 下限（6/14/24）**：`puzzle-audit.json` 的 `issues.givenFloor=[]`，**全部达标**。

**逐关微增 ≤3%**（难度模型红线②，6×6/9×9 严格满足；4×4 因网格太小采用离散档位，见 CONCERN-1）：

- T2: 6×6 段 holes 恒 18（given 18，微增 0%）；6×4→6×6 跨网格跳变属档位切换，非连续微增。
- T3: 6×6→9×9 段 given 16→36→35→34→33→32（单调、无逆向跳变）；9×9 holes 45→49，相对增量 ≤3%/步（57/81≈0.70 空格率，平缓）。
- T4: 9×9 holes 53→57，given 28→25 平缓下降，增量 ≤3%/步。

**CONCERN-1（非阻塞，待 design-strategist 确认）**：4×4 段存在 2 处整数档位跳变——
- T1 L3→L4：holes 7→8（given 9→8）
- T2 L5→L6：holes 8→9（given 8→7）

4×4 网格仅有 16 格，离散难度档位无法做到 ≤3% 连续微增，已在 Epic 锁为"已知张力"。6×6/9×9 严格满足红线②。建议 design-strategist 回传 UX 规格时一并定稿 4×4 档位表述。

---

## 5. 构建完整性 (node --check)

对 `js/`（22 个模块：core×7、ui×5、audio×1、theme×1、puzzle×1、main×1、data×4）、`scripts/`（solver.mjs、gen-puzzles.mjs）、`tests/evidence/`（verify-unique.mjs）全部 `node --check` → **ALL_CHECKED_OK，无语法错误**。

---

## 6. PWA 静态服务冒烟 (control-manifest #15)

本地 `python3 -m http.server` 实测：

| 资源 | 状态 | Content-Type |
|------|------|--------------|
| `/`, `/index.html` | 200 | text/html |
| `/js/main.js`, `/js/data/t1.mjs`, `/js/core/validator.js`, `/sw.js` | 200 | **text/javascript** ✅ |
| `/css/base.css` | 200 | text/css |
| `/manifest.webmanifest` | 200 | application/manifest+json |
| `/icon.svg` | 200 | image/svg+xml |

`.mjs` 以 `text/javascript` 提供，浏览器可正确按 ES Module 加载（控制清单 #15 满足）。`index.html` 可在静态服务器直接打开运行。

---

## 7. 质量门判定 (QA Verdict — Engineering Half)

| 判定 | 项 |
|------|----|
| **PASS** | 唯一解 48/48（双守护）、运行期零求解、校验逻辑、防刷星、数据完整 + 全 48 关闭环、构建完整、静态服务 MIME |
| **CONCERN** | 4×4 整数档位跳变（CONCERN-1，非阻塞）；成长树 5 阶段 vs 控制清单 #26 的 6 阶段表述冲突（见 CONCERN-2）；emoji 图标 vs 资产规格期望的每主题 SVG（CONCERN-3） |
| **BLOCKER（文档待并合）** | design-strategist 的 UX 规格尚未回传并合（不影响可玩构建，但影响交互细节/无障碍文案最终落点） |

**CONCERN-2**：成长树阶段数。美术圣经定为 5 阶段（种子/发芽/幼苗/小树/大树，阈值 0/10/30/60/100），控制清单 #26 文案写 6 阶段。实现按美术圣经 5 阶段落地（`js/core/progress.js` 的 `GROWTH_THRESHOLDS`/`GROWTH_STAGE_NAMES`）。需主理人裁定以哪份为准，避免文档与代码不一。

**CONCERN-3**：图标当前用 emoji（动物/水果/交通工具等主题），资产规格要求"无图也能玩"的 SVG 兜底图标（✓/!/★/主题图标/成长树）。emoji 在部分平台渲染不一；若需严格无障碍 SVG 图标，需补 `js/ui` 的 SVG 资源或 art-director 出图。当前已有成长树 SVG 与冲突/完成状态的非 emoji 视觉（暖黄）。

---

## 8. Handoff → quality-lead (严守真)

工程侧已证明"逻辑正确、数据唯一、可解、可闭环、可服务"。**仍需浏览器级冒烟覆盖**：

1. **真实渲染**：网格/数字条/选中/填充/撤销/提示/重开 在桌面 + 移动视口（≤520px 容器）视觉正常。
2. **触达无障碍**：控件 ≥96rpx、单元格 ≥72rpx（accessibility Standard），实际量测。
3. **反馈通道**：正确=绿/错误=暖黄无惩罚/冲突=暖黄；完成庆祝（彩带+星）在 `prefers-reduced-motion` 下降级。
4. **音频**：WebAudio 程序化音效（无音频文件）首手势后解锁；`navigator.vibrate` 渐进增强（iOS 静默）150ms 节流。
5. **主题**：6 主题切换（含魔法学院深底白符）不串色、`--conflict` 暖黄常量不被主题覆盖。
6. **PWA 离线**：SW 缓存 shell + 首屏 t1，后台预热 t2–t4；断网后首屏可玩（SW 策略见控制清单 #18）。
7. **进度持久化**：localStorage 星/进度/解锁在刷新后保留；无痕模式兜底（in-memory fallback）。
8. **解锁门控**：T2/T3 需前置阶 cleared≥3；T4 需前置阶 noHintCleared≥3（逻辑已实现，需浏览器走通进阶流）。

> 工程证据可复现：`npm test`（32/32）、`npm run verify`（48/48 唯一解）、`tests/evidence/*.json`。
