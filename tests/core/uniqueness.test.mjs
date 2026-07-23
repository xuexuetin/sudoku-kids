import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isUniqueSolution } from '../../scripts/solver.mjs';

// 唯一解校验（红线①）：生成期/预热期守护。运行期不使用（控制清单 #2/#32）。
// 求解器仅存在于构建脚本 scripts/solver.mjs（不随包），故此处直接引用构建脚本，
// 而非 js/core（core 不得含求解器）。签名与 _ref.mjs 桩一致。

const full4x4 = [
  [1, 2, 3, 4],
  [3, 4, 1, 2],
  [2, 1, 4, 3],
  [4, 3, 2, 1],
];

test('完整合法 4x4 满解 = 唯一解', () => {
  assert.equal(isUniqueSolution(full4x4), true);
});

test('空 4x4 盘 = 多解（非唯一）', () => {
  const empty = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  assert.equal(isUniqueSolution(empty), false);
});

test('唯一解 9x9 满解 = true', () => {
  // 经典循环移位合法数独：val = (3*(r%3) + floor(r/3) + c) % 9 + 1
  const b = [];
  for (let r = 0; r < 9; r++) {
    const row = [];
    for (let c = 0; c < 9; c++) {
      row.push(((3 * (r % 3) + Math.floor(r / 3) + c) % 9) + 1);
    }
    b.push(row);
  }
  assert.equal(isUniqueSolution(b), true);
});

test('只有一个空格的 4x4 盘 = 唯一解', () => {
  // 在 full4x4 上挖一格，唯一解仍成立
  const b = full4x4.map((row) => row.slice());
  b[3][3] = 0;
  assert.equal(isUniqueSolution(b), true);
});
