// js/core/puzzle.js — 纯工具：puzzleId 派生、棋盘克隆/转换、givenCount。无可变单例状态。

// puzzleId = tier-level-seed（控制清单 #25）。
export function puzzleId(tier, level, seed) {
  return `${tier}-${level}-${seed}`;
}

export function cloneBoard(b) {
  return Array.isArray(b[0]) ? b.map((row) => row.slice()) : b.slice();
}

// 一维数组 → 二维矩阵（n×n）。
export function toMatrix(arr, n) {
  const m = [];
  for (let r = 0; r < n; r++) m.push(arr.slice(r * n, r * n + n));
  return m;
}

export function toFlat(m) {
  return m.flat();
}

// 统计已给格数（非 0）。
export function countGiven(board) {
  const n = Array.isArray(board[0]) ? board.length : Math.round(Math.sqrt(board.length));
  let k = 0;
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if ((Array.isArray(board[0]) ? board[r][c] : board[r * n + c]) !== 0) k++;
  return k;
}
