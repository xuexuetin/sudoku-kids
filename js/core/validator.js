// js/core/validator.js
// 运行期校验：仅「值比对 + 行列宫冲突检测 + 完成判定」。零求解（控制清单 #2 / ADR-001）。
// board: n×n 二维数组，0=空。兼容一维（长度 n*n）以便数据层灵活。

export function boxDims(n) {
  const br = Math.round(Math.sqrt(n)); // 行块高（band 行数）
  const bc = n / br; // 宫宽（stack 列数）
  return [br, bc];
}

function is2D(b) { return Array.isArray(b[0]); }

export function boardDim(b) {
  return is2D(b) ? b.length : Math.round(Math.sqrt(b.length));
}

function cell(b, r, c, n) {
  return is2D(b) ? b[r][c] : b[r * n + c];
}

// 宫扫描：band(行块, br 行) × stack(列堆, bc 列)，行优先枚举宫内角（支持 6×6 的 2×3 宫）。
function isInBox(r, c, i, j, br, bc) {
  const br0 = Math.floor(r / br) * br;
  const bc0 = Math.floor(c / bc) * bc;
  return i >= br0 && i < br0 + br && j >= bc0 && j < bc0 + bc;
}

// 在 (r,c) 放 val 是否与同行/列/宫已填格冲突（不含自身）。纯比对，无回溯（控制清单 #2）。
export function isConflicting(board, r, c, val) {
  const n = boardDim(board);
  const [br, bc] = boxDims(n);
  for (let i = 0; i < n; i++) {
    if (i !== c && cell(board, r, i, n) === val) return true; // 行
    if (i !== r && cell(board, i, c, n) === val) return true; // 列
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if ((i !== r || j !== c) && isInBox(r, c, i, j, br, bc) && cell(board, i, j, n) === val) return true;
    }
  }
  return false;
}

// 全盘冲突位置集合（用于暖黄高亮，非红叉；GDD 02 R2）。
export function conflictCells(board) {
  const n = boardDim(board);
  const [br, bc] = boxDims(n);
  const out = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const v = cell(board, r, c, n);
      if (v === 0) continue;
      let bad = false;
      for (let i = 0; i < n && !bad; i++) {
        if (i !== c && cell(board, r, i, n) === v) { bad = true; break; }
        if (i !== r && cell(board, i, c, n) === v) { bad = true; break; }
      }
      if (!bad) {
        for (let i = 0; i < n && !bad; i++)
          for (let j = 0; j < n && !bad; j++)
            if ((i !== r || j !== c) && isInBox(r, c, i, j, br, bc) && cell(board, i, j, n) === v) { bad = true; break; }
      }
      if (bad) out.push({ r, c });
    }
  }
  return out;
}

// 是否全部填满（无空格）。
export function isCompleted(board) {
  const n = boardDim(board);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (cell(board, r, c, n) === 0) return false;
  return true;
}

// 过关判定（GDD 02 R5）：无空格 且 与 solution 完全一致。仅值比对，无求解。
export function isCleared(board, solution) {
  if (!isCompleted(board)) return false;
  const n = boardDim(board);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (cell(board, r, c, n) !== cell(solution, r, c, n)) return false;
  return true;
}

// 单格判定（GDD 02 R1/R2）：correct / wrong / conflict / empty。
// correct=值等于答案；conflict=与同行列宫已填重复；wrong=非答案且无冲突（温柔，不惩罚）。
export function evaluateCell(board, solution, r, c) {
  const n = boardDim(board);
  const v = cell(board, r, c, n);
  if (v === 0) return 'empty';
  if (v === cell(solution, r, c, n)) return 'correct';
  if (isConflicting(board, r, c, v)) return 'conflict';
  return 'wrong';
}

// 候选值（T1「看1候选」用）：在 (r,c) 放哪些值不冲突。纯约束检查，非求解器。
export function candidates(board, r, c) {
  const n = boardDim(board);
  const out = [];
  for (let v = 1; v <= n; v++) if (!isConflicting(board, r, c, v)) out.push(v);
  return out;
}
