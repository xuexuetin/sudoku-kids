// tests/integration/tiers.test.mjs — 全 48 关无头冒烟（数据完整 + 可解 + 完整闭环）。
// 覆盖质量门"数独生成唯一解 / 进度保存"之外，补齐"数据完整性 + 每关可玩闭环"的端到端证明。
// 不依赖 DOM：仅 core/puzzle 模块，可直接在 Node 跑；真正浏览器交互/视觉/音频由 quality-lead 负责。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { get as dbGet, size as dbSize } from '../../js/puzzle/db.js';
import { session } from '../../js/core/session.js';
import { progress } from '../../js/core/progress.js';
import { on } from '../../js/core/events.js';
import { DEFAULTS } from '../../js/core/storage.js';
import { LEVELS_PER_TIER } from '../../js/core/difficulty.js';

// 各阶网格尺寸预期（难度模型）：T1=4×4；T2=4×4→6×6；T3=6×6→9×9；T4=9×9。
const EXPECTED_GRID = { 1: 4, 2: [4, 6], 3: [6, 9], 4: 9 };

function resetProgress() {
  progress.state = JSON.parse(JSON.stringify(DEFAULTS));
  progress.refreshUnlocks();
}

for (let tier = 1; tier <= 4; tier++) {
  test(`T${tier}: 题库 12 关齐全且尺寸正确`, () => {
    assert.equal(dbSize(tier), LEVELS_PER_TIER, `T${tier} 应有 ${LEVELS_PER_TIER} 关`);
    const exp = EXPECTED_GRID[tier];
    for (let level = 1; level <= LEVELS_PER_TIER; level++) {
      const e = dbGet(tier, level);
      assert.ok(e, `T${tier} L${level} 存在`);
      const okGrid = Array.isArray(exp) ? exp.includes(e.grid) : e.grid === exp;
      assert.ok(okGrid, `T${tier} L${level} 网格尺寸应为 ${exp}，实得 ${e.grid}`);
      assert.equal(e.solution.length, e.grid, 'solution 行数');
      assert.equal(e.puzzle.length, e.grid, 'puzzle 行数');
    }
  });

  test(`T${tier}: 每关题面可解（空格均有对应答案值、给出格与解一致）`, () => {
    for (let level = 1; level <= LEVELS_PER_TIER; level++) {
      const e = dbGet(tier, level);
      const n = e.grid;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (e.puzzle[r][c] === 0) {
            assert.ok(
              e.solution[r][c] >= 1 && e.solution[r][c] <= n,
              `T${tier} L${level} (${r},${c}) 解缺失/越界`
            );
          } else {
            assert.equal(
              e.puzzle[r][c],
              e.solution[r][c],
              `T${tier} L${level} (${r},${c}) 题面与答案不一致`
            );
          }
        }
      }
    }
  });

  test(`T${tier}: 每关完整解题触发 levelClear 恰好一次且清空`, () => {
    resetProgress();
    for (let level = 1; level <= LEVELS_PER_TIER; level++) {
      session.load(tier, level);
      const n = session.grid;
      let cleared = 0;
      const off = on('levelClear', () => {
        cleared++;
      });
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!session.given[r][c]) {
            session.select(r, c);
            session.fill(session.solution[r][c]);
          }
        }
      }
      off();
      assert.equal(cleared, 1, `T${tier} L${level} levelClear 仅触发一次`);
      assert.equal(session.isClearedNow(), true, `T${tier} L${level} 盘面已清空`);
    }
  });
}
