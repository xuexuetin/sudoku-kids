// scripts/solver.mjs — 求解器（仅构建/预热期，不随包；控制清单 #2/#32 / ADR-001）。
// 提供：唯一解判定 isUniqueSolution、满解生成 generateFullSolution、受控挖空 digHoles。
// 注意：本文件由 gen-puzzles.mjs 与 tests/core/uniqueness.test.mjs 引用，绝不进入运行期 bundle。

export function boxDims(n) {
  const br = Math.round(Math.sqrt(n)); // 行块高（band）
  const bc = n / br; // 宫宽（stack）
  return [br, bc];
}

function cloneBoard(b) { return b.map((row) => row.slice()); }

function findEmpty(board, n) {
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (board[r][c] === 0) return [r, c];
  return null;
}

// 宫扫描：band(行块, br 行) × stack(列堆, bc 列)，支持 6×6 的 2×3 宫。
function isInBox(r, c, i, j, br, bc) {
  const br0 = Math.floor(r / br) * br;
  const bc0 = Math.floor(c / bc) * bc;
  return i >= br0 && i < br0 + br && j >= bc0 && j < bc0 + bc;
}

function canPlace(board, r, c, val, n, br, bc) {
  for (let i = 0; i < n; i++) {
    if (board[r][i] === val) return false;
    if (board[i][c] === val) return false;
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      if (isInBox(r, c, i, j, br, bc) && board[i][j] === val) return false;
  return true;
}

// 回溯计数解（超过 limit 即停，唯一解判定只需知道是否 >1）。
function countSolutions(board, n, br, bc, limit, count) {
  if (count.v >= limit) return;
  const empty = findEmpty(board, n);
  if (!empty) { count.v += 1; return; }
  const [r, c] = empty;
  for (let v = 1; v <= n; v++) {
    if (count.v >= limit) return;
    if (canPlace(board, r, c, v, n, br, bc)) {
      board[r][c] = v;
      countSolutions(board, n, br, bc, limit, count);
      board[r][c] = 0;
    }
  }
}

// 唯一解判定（生成期/预热期调用；运行期不使用）。
export function isUniqueSolution(board) {
  const b = cloneBoard(board);
  const n = b.length;
  const [br, bc] = boxDims(n);
  const count = { v: 0 };
  countSolutions(b, n, br, bc, 2, count);
  return count.v === 1;
}

// 确定性 RNG（mulberry32），保证同 seed 可复现（01 AC6）。
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 生成一份合法满解（随机种子 + 行列宫约束回溯填充）。
// 采用显式栈回溯（非递归），避免大网格下的调用栈溢出，且确定性可复现（01 AC6）。
export function generateFullSolution(n, rng) {
  const board = Array.from({ length: n }, () => Array(n).fill(0));
  const [br, bc] = boxDims(n);
  const order = shuffle(Array.from({ length: n }, (_, i) => i + 1), rng); // 每格试值顺序（同一随机排列）
  const nextCell = (r, c) => (c === n - 1 ? [r + 1, 0] : [r, c + 1]);
  // 栈帧 {r, c, k}：在 (r,c) 尝试 order[k..n-1]
  const stack = [{ r: 0, c: 0, k: 0 }];
  while (stack.length) {
    const top = stack[stack.length - 1];
    const { r, c, k } = top;
    if (r === n) return board; // 末格之后 → 成功
    if (k >= n) { board[r][c] = 0; stack.pop(); continue; } // 该格所有值耗尽 → 回溯
    top.k = k + 1;
    const v = order[k];
    if (canPlace(board, r, c, v, n, br, bc)) {
      board[r][c] = v;
      const [nr, nc] = nextCell(r, c);
      stack.push({ r: nr, c: nc, k: 0 });
    }
  }
  return null; // 无解（空盘不应发生）
}

// 受控挖空：随机移除格子，每次移除后若仍唯一解则保留，否则回退（01 §5.1.3）。
export function digHoles(solution, n, holeCount, rng) {
  const puzzle = cloneBoard(solution);
  const pos = shuffle(Array.from({ length: n * n }, (_, i) => i), rng);
  let holes = 0;
  for (const p of pos) {
    if (holes >= holeCount) break;
    const r = Math.floor(p / n);
    const c = p % n;
    if (puzzle[r][c] === 0) continue;
    const saved = puzzle[r][c];
    puzzle[r][c] = 0;
    if (isUniqueSolution(puzzle)) holes++;
    else puzzle[r][c] = saved; // 破坏唯一性 → 回退
  }
  return puzzle;
}

// 生成单盘：满解 → 受控挖空 → 唯一解校验。
export function generatePuzzle(n, holeCount, seed) {
  const rng = mulberry32(seed);
  const solution = generateFullSolution(n, rng);
  const puzzle = digHoles(solution, n, holeCount, rng);
  return { puzzle, solution };
}
