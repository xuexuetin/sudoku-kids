# 数独小达人 · 测试脚手架方案（tests/）

> 负责：engineering-lead｜Phase 4 预制作脚手架（非实现代码）
> 目标：零构建、零依赖、纯逻辑可 Node 直跑；先锁核心算法正确性，再扩 UI/集成。

---

## 1. 设计原则

- **零构建 / 零依赖**：只用 Node 内置 `node:test`（测试运行器）+ `node:assert`（断言）。无 jest/mocha/jsdom/vitest。
- **纯函数优先**：`js/core` 的 generator / validator / difficulty 设计为**纯函数、无 DOM**，既是浏览器运行时模块，也能被 Node 直接 `import` 测（呼应 ADR-002 铁律 #1：core 无 DOM）。
- **运行期零求解**：唯一解校验（solver）只在**构建脚本/预热**调用；运行期 `validator` 只做比对（控制清单 #2）。测试里对 solver 的测试属于「生成期校验」，不进随包热路径。
- **ESM 一致**：根 `package.json` 设 `"type":"module"`，使 `js/core/*.js` 在浏览器与 Node 同为 ESM。测试文件用 `*.test.mjs`，Node 直接识别。

## 2. 目录结构（当前 + Phase 5 扩展）

```
tests/
  README.md                 # 本文件
  package.json (root)       # type:module + "test":"node --test tests/"
  core/                     # 纯逻辑单测（Node 直跑，无 DOM）
    uniqueness.test.mjs     # 示例：唯一解校验（红线①）
    conflict.test.mjs       # 示例：行列宫冲突检测（02 R2）
    difficulty.test.mjs     # 示例：逐关微增 ≤3%（红线②）
    _ref.mjs                # ⚠️ 脚手架参考实现（Phase 5 删除，改 import js/core）
  # —— Phase 5 扩展（届时新建）——
  # ui/           DOM 测试：需 jsdom/Playwright，超出零依赖，按 Phase 6 质量门评估引入
  # integration/  端到端核心循环：需浏览器/Puppeteer，列入 Phase 6 冒烟
```

> **关于 `_ref.mjs`**：当前 `js/core` 尚未实现，为使示例测试**现在就能跑通并证明方案可行**，`_ref.mjs` 内含最小参考实现（带 `// SCAFFOLD REFERENCE` 标注）。Phase 5 把真实纯函数落到 `js/core/*.js` 后，**删除 `_ref.mjs`**，测试改为 `import` 真实模块（签名保持一致即可）。

## 3. 运行方式

```bash
node --test tests/          # 自动发现所有 *.test.mjs，零依赖
# 或单文件：
node --test tests/core/conflict.test.mjs
```

要求 Node ≥ 18（`node:test` 稳定于 20+；当前环境 v22 已验证）。

## 4. 测试范围分层

| 层 | 范围 | 运行环境 | 依赖 |
|----|------|----------|------|
| 纯逻辑（core） | 唯一解、冲突、isCleared、难度微增、puzzleId、防刷星、成长阈值 | Node 直跑 | 内置 assert |
| 渲染（ui） | 棋盘/键盘/动效 | 浏览器/jsdom | Phase 6 评估 |
| 集成（端到端） | 4×4 闭环 | 浏览器/Puppeteer | Phase 6 冒烟 |

## 5. 示例用例说明（本脚手架已附）

- **uniqueness.test.mjs**：`isUniqueSolution(board)` —— 完整合法盘=唯一解（true）；空盘/多解盘（false）。守护红线①。
- **conflict.test.mjs**：`isConflicting(board,r,c,val)` —— 同行/列/宫重复判 true，否则 false；覆盖 4×4 / 6×6 / 9×9 宫尺寸（box 尺寸通用计算）。呼应 02 R2 / 暖黄冲突。
- **difficulty.test.mjs**：`relIncreaseLE(a,b,0.03)` —— 校验相邻关 `holeCount` 相对增幅 ≤3%。守护红线②（难度模型 §1）。

---

*Phase 5 每 Story 实现后须在此补对应 `*.test.mjs`，并把证据路径回填到 production/epics 对应 Story。*
