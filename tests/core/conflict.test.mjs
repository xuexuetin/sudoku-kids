import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isConflicting } from '../../js/core/validator.js';

// 冲突检测（02 R2）：同行/列/宫重复。运行期零求解，仅比对（控制清单 #2）。
// 真实实现已落到 js/core/validator.js（保持签名）。

function emptyBoard(n) {
  return Array.from({ length: n }, () => Array(n).fill(0));
}

test('同行重复 → 冲突', () => {
  const b = emptyBoard(4);
  b[0][0] = 3;
  assert.equal(isConflicting(b, 0, 1, 3), true);
});

test('同列重复 → 冲突', () => {
  const b = emptyBoard(4);
  b[0][0] = 3;
  assert.equal(isConflicting(b, 1, 0, 3), true);
});

test('同宫(2x2)重复 → 冲突', () => {
  const b = emptyBoard(4);
  b[0][0] = 3;
  // (0,0) 与 (1,1) 同 2x2 宫
  assert.equal(isConflicting(b, 1, 1, 3), true);
});

test('无冲突值 → false', () => {
  const b = emptyBoard(4);
  b[0][0] = 3;
  assert.equal(isConflicting(b, 0, 1, 2), false);
  assert.equal(isConflicting(b, 1, 0, 2), false);
});

test('6x6 宫尺寸(2x3)正确', () => {
  const b = emptyBoard(6);
  b[1][2] = 5; // 与 (0,0) 同 2x3 宫，但不同行不同列
  assert.equal(isConflicting(b, 0, 0, 5), true); // 宫冲突
  assert.equal(isConflicting(b, 0, 3, 5), false); // 不同行/列/宫
});

test('9x9 宫尺寸(3x3)正确', () => {
  const b = emptyBoard(9);
  b[2][2] = 7; // 与 (0,0) 同 3x3 宫，但不同行不同列
  assert.equal(isConflicting(b, 0, 0, 7), true); // 宫冲突
  assert.equal(isConflicting(b, 0, 4, 7), false); // 不同行/列/宫
});
