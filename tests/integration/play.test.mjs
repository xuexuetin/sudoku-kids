// tests/integration/play.test.mjs — 真实可玩闭环集成测试（仅 core 模块，无 DOM）。
// 验证：完整解题→levelClear、首通给星/重玩不计星（防刷星）、冲突事件、提示通道、撤销。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { session } from '../../js/core/session.js';
import { progress } from '../../js/core/progress.js';
import { on } from '../../js/core/events.js';
import { getLevel } from '../../js/core/difficulty.js';
import { DEFAULTS } from '../../js/core/storage.js';

function resetProgress() {
  progress.state = JSON.parse(JSON.stringify(DEFAULTS));
  progress.refreshUnlocks();
}

test('完整解题触发 levelClear 一次，首通给星、重玩不计星（防刷星）', () => {
  resetProgress();
  session.load(1, 1);
  const sol = session.solution;
  const n = session.grid;
  let clearedCount = 0;
  const off = on('levelClear', () => { clearedCount++; });
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (!session.given[r][c]) { session.select(r, c); session.fill(sol[r][c]); }
  off();
  assert.equal(clearedCount, 1, 'levelClear 仅触发一次');
  assert.equal(session.isClearedNow(), true);
  const rec = progress.recordClear(session.puzzleId, 1, getLevel(1, 1).stars, session.hintsUsed);
  assert.equal(rec.first, true);
  assert.equal(rec.stars, 1, 'T1 首通 1 星');
  assert.equal(progress.totalStars(), 1);
  const rec2 = progress.recordClear(session.puzzleId, 1, getLevel(1, 1).stars, 0);
  assert.equal(rec2.first, false, '重玩不计首通');
  assert.equal(rec2.stars, 0, '重玩不给星');
  assert.equal(progress.totalStars(), 1, '总星不重复累计');
});

test('同行重复填入触发 conflict 事件（暖黄，不惩罚）', () => {
  resetProgress();
  session.load(1, 1);
  const n = session.grid;
  let target = null;
  for (let c = 0; c < n; c++) if (!session.given[0][c]) { target = { r: 0, c }; break; }
  let conflictVal = null;
  for (let c = 0; c < n; c++)
    if (session.given[0][c] && c !== target.c) { conflictVal = session.board[0][c]; break; }
  let got = null;
  const off = on('conflict', (p) => { got = p; });
  session.select(target.r, target.c);
  session.fill(conflictVal);
  off();
  assert.ok(got, '应发出 conflict 事件');
  assert.ok(got.cells && got.cells.length >= 1, '冲突格集合非空');
});

test('提示揭示正确值（T3 peek1 消耗预算）', () => {
  resetProgress();
  session.load(3, 1); // T3 L1 = 6×6，hintBudget 1
  const before = session.hintsUsed;
  const h = session.hint();
  assert.ok(h && h.r != null, '提示应揭示一格');
  assert.equal(session.board[h.r][h.c], session.solution[h.r][h.c], '揭示值为答案');
  assert.equal(session.hintsUsed, before + 1, '消耗 1 次预算');
});

test('T4 再想想不揭示、不消耗预算（红线③ 兜底通道）', () => {
  resetProgress();
  session.load(4, 1);
  const before = session.hintsUsed;
  const h = session.hint();
  assert.ok(h && h.rethink === true, 'T4 走 rethink 通道');
  assert.equal(session.hintsUsed, before, '不消耗预算');
});

test('撤销恢复上一值', () => {
  resetProgress();
  session.load(1, 1);
  const n = session.grid;
  let target = null;
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (!session.given[r][c]) { target = { r, c }; break; }
  if (target) {
    const orig = session.board[target.r][target.c];
    session.select(target.r, target.c);
    session.fill(1);
    assert.equal(session.board[target.r][target.c], 1);
    session.undo();
    assert.equal(session.board[target.r][target.c], orig);
  } else {
    assert.fail('应存在空格');
  }
});
