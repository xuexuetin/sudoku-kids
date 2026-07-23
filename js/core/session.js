// js/core/session.js — 对局态单例（控制清单 #5）。仅此处变更对局态。
import { get } from '../puzzle/db.js';
import { getLevel } from './difficulty.js';
import { cloneBoard, puzzleId } from './puzzle.js';
import { isConflicting, isCleared, evaluateCell } from './validator.js';
import { emit } from './events.js';

export const session = {
  tier: 1, level: 1, grid: 4,
  puzzle: null, solution: null, puzzleId: '',
  board: null, given: null, // given: 布尔掩码，给定格不可改
  selected: null, // {r,c}
  hintsUsed: 0, hintBudget: 0, hintStrategy: '',
  undoStack: [],

  load(tier, level, seed) {
    const meta = getLevel(tier, level);
    const data = get(tier, level);
    if (!meta || !data) return false;
    this.tier = tier;
    this.level = level;
    this.grid = meta.grid;
    this.puzzle = cloneBoard(data.puzzle);
    this.solution = cloneBoard(data.solution);
    this.puzzleId = data.puzzleId || puzzleId(tier, level, seed != null ? seed : tier * 100 + level);
    this.board = cloneBoard(data.puzzle);
    this.given = this.puzzle.map((row) => row.map((v) => v !== 0));
    this.selected = null;
    this.hintsUsed = 0;
    this.hintBudget = meta.hintBudget;
    this.hintStrategy = meta.hintStrategy;
    this.undoStack = [];
    return true;
  },

  select(r, c) {
    if (!this.board || this.given[r][c]) return;
    this.selected = { r, c };
  },

  // 填入数字。返回判定结果；并发出对应事件（控制清单 #4）。
  fill(val) {
    const s = this.selected;
    if (!s || this.given[s.r][s.c]) return null;
    if (this.board[s.r][s.c] === val) return null; // 无变化
    this.undoStack.push({ r: s.r, c: s.c, prev: this.board[s.r][s.c] });
    this.board[s.r][s.c] = val;
    const result = evaluateCell(this.board, this.solution, s.r, s.c);
    if (result === 'correct') emit('correct', { r: s.r, c: s.c, val });
    else if (result === 'conflict') emit('conflict', { cells: this._conflictPeers(s.r, s.c, val), val });
    else emit('wrong', { r: s.r, c: s.c, val }); // 温柔，不惩罚（02 R3）
    if (isCleared(this.board, this.solution)) emit('levelClear', { tier: this.tier, level: this.level });
    return result;
  },

  erase() {
    const s = this.selected;
    if (!s || this.given[s.r][s.c]) return;
    if (this.board[s.r][s.c] === 0) return;
    this.undoStack.push({ r: s.r, c: s.c, prev: this.board[s.r][s.c] });
    this.board[s.r][s.c] = 0;
  },

  undo() {
    const last = this.undoStack.pop();
    if (!last) return;
    this.board[last.r][last.c] = last.prev;
  },

  // 提示：rethink 策略不揭示、不消耗预算（T4 兜底通道，红线③）；其余揭示 1 格并消耗预算。
  hint() {
    if (this.hintStrategy === 'rethink') {
      const cells = this._conflictOrSelected();
      emit('hintUsed', { rethink: true, cells });
      return { rethink: true, cells };
    }
    if (this.hintBudget !== Infinity && this.hintsUsed >= this.hintBudget) return { exhausted: true };
    const s = this.selected || this._firstEmpty();
    if (!s) return null;
    if (this.given[s.r][s.c]) return null;
    const correct = this.solution[s.r][s.c];
    if (this.board[s.r][s.c] === correct) return null;
    this.undoStack.push({ r: s.r, c: s.c, prev: this.board[s.r][s.c] });
    this.board[s.r][s.c] = correct;
    this.hintsUsed += 1;
    emit('hintUsed', { r: s.r, c: s.c, val: correct });
    if (isCleared(this.board, this.solution)) emit('levelClear', { tier: this.tier, level: this.level });
    return { r: s.r, c: s.c, val: correct };
  },

  restart() {
    this.board = cloneBoard(this.puzzle);
    this.undoStack = [];
    this.hintsUsed = 0;
    this.selected = null;
  },

  isClearedNow() { return isCleared(this.board, this.solution); },

  _firstEmpty() {
    for (let r = 0; r < this.grid; r++)
      for (let c = 0; c < this.grid; c++)
        if (this.board[r][c] === 0 && !this.given[r][c]) return { r, c };
    return null;
  },

  _conflictPeers(r, c, val) {
    const cells = [{ r, c }];
    const n = this.grid;
    for (let i = 0; i < n; i++) {
      if (i !== c && this.board[r][i] === val) cells.push({ r, c: i });
      if (i !== r && this.board[i][c] === val) cells.push({ r: i, c });
    }
    const br = Math.round(Math.sqrt(n));
    const bc = n / br;
    const br0 = Math.floor(r / br) * br;
    const bc0 = Math.floor(c / bc) * bc;
    for (let i = br0; i < br0 + br; i++)
      for (let j = bc0; j < bc0 + bc; j++)
        if ((i !== r || j !== c) && this.board[i][j] === val) cells.push({ r: i, c: j });
    return cells;
  },

  _conflictOrSelected() {
    const s = this.selected || this._firstEmpty();
    if (!s) return [];
    // 返回当前/首空格及其同行列宫，供"再想想"温和闪烁
    const n = this.grid;
    const cells = new Map();
    const add = (r, c) => cells.set(r + ',' + c, { r, c });
    add(s.r, s.c);
    for (let i = 0; i < n; i++) { add(s.r, i); add(i, s.c); }
    const br = Math.round(Math.sqrt(n));
    const bc = n / br;
    const br0 = Math.floor(s.r / br) * br;
    const bc0 = Math.floor(s.c / bc) * bc;
    for (let i = br0; i < br0 + br; i++)
      for (let j = bc0; j < bc0 + bc; j++) add(i, j);
    return [...cells.values()];
  },
};
