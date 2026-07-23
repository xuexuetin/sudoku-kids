// js/puzzle/db.js — 题库查表（控制清单 #7）。运行期零求解，仅 O(1) 取盘。
import { PUZZLES_T1 } from '../data/t1.mjs';
import { PUZZLES_T2 } from '../data/t2.mjs';
import { PUZZLES_T3 } from '../data/t3.mjs';
import { PUZZLES_T4 } from '../data/t4.mjs';
import { cloneBoard } from '../core/puzzle.js';

const DB = { 1: PUZZLES_T1, 2: PUZZLES_T2, 3: PUZZLES_T3, 4: PUZZLES_T4 };

// db.get(tier, level) → { puzzle, solution, puzzleId, grid }
// 返回克隆，避免运行期改动随包模块（控制清单 #5 / #6）。
export function get(tier, level) {
  const list = DB[tier];
  if (!list) return null;
  const idx = level - 1;
  if (idx < 0 || idx >= list.length) return null;
  const p = list[idx];
  return {
    puzzleId: p.id,
    puzzle: cloneBoard(p.puzzle),
    solution: cloneBoard(p.solution),
    grid: p.grid,
  };
}

export function size(tier) {
  return (DB[tier] || []).length;
}
