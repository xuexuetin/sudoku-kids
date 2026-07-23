// js/core/storage.js — localStorage 同步读写 + 内存回退（控制清单 #17/#19）。
// iOS Safari 私有模式 localStorage.setItem 可能抛异常 → try/catch + 内存回退，不崩。

const KEY = 'sudoku-kids-v1';
let memory = null;

function safeGet() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return memory ? JSON.stringify(memory) : null;
  }
}

function safeSet(str) {
  try {
    localStorage.setItem(KEY, str);
  } catch {
    try { memory = JSON.parse(str); } catch { /* 忽略 */ }
  }
}

function clone(o) { return JSON.parse(JSON.stringify(o)); }

export const DEFAULTS = {
  version: 1,
  settings: { sfx: true, vibration: true, theme: 'animal' },
  totalStars: 0,
  clearedSet: {},        // puzzleId -> true（首通去重，防刷星）
  starsByPuzzle: {},     // puzzleId -> 首通星数
  tierCleared: { 1: 0, 2: 0, 3: 0, 4: 0 },       // 各档已通不同关数（累计，解锁用）
  tierNoHintCleared: { 1: 0, 2: 0, 3: 0, 4: 0 }, // 各档「无提示」首通关数（T4 解锁用）
  unlockedTiers: { 1: true, 2: false, 3: false, 4: false },
  growthStage: 0,
};

export function load() {
  const raw = safeGet();
  if (!raw) return clone(DEFAULTS);
  try {
    const data = JSON.parse(raw);
    return {
      ...clone(DEFAULTS),
      ...data,
      settings: { ...DEFAULTS.settings, ...(data.settings || {}) },
      clearedSet: { ...(data.clearedSet || {}) },
      starsByPuzzle: { ...(data.starsByPuzzle || {}) },
      tierCleared: { ...DEFAULTS.tierCleared, ...(data.tierCleared || {}) },
      tierNoHintCleared: { ...DEFAULTS.tierNoHintCleared, ...(data.tierNoHintCleared || {}) },
      unlockedTiers: { ...DEFAULTS.unlockedTiers, ...(data.unlockedTiers || {}) },
    };
  } catch {
    return clone(DEFAULTS); // 读回失败重置 seed 阶段，不崩（控制清单 #28）
  }
}

export function save(state) {
  safeSet(JSON.stringify(state));
}
