// js/core/difficulty.js
// 4 档难度配置 + 逐关微增计算（红线②）。数据驱动，非硬编码（03 AC5）。
// 6×6/9×9 严格满足相邻关 holeCount 相对增幅 ≤3%；4×4 为整数离散档（已知张力，待 design-strategist 并合）。

// 相邻关 holeCount 相对增幅是否 ≤ maxRel（红线②）。
export function relIncreaseLE(a, b, maxRel) {
  return (b - a) / a <= maxRel;
}

// 每档 12 关。gridSize / holeCount 序列来自 难度模型.md §1。
// hintBudget：T1=Infinity（无限揭示+无限撤销），T2=3，T3=1，T4=0（仅"再想想"）。
// hintStrategy：auto（自动高亮+候选看1+无限撤销）/ peek（同行列高亮+揭示1格）/
//               peek1（仅冲突高亮+1次提示）/ rethink（不揭示，仅温和引导）。
export const TIERS = [
  {
    tier: 1, name: '入门小菜鸟', stars: 1, hintBudget: Infinity, hintStrategy: 'auto',
    grids: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    holes: [7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8],
  },
  {
    tier: 2, name: '进阶小能手', stars: 1, hintBudget: 3, hintStrategy: 'peek',
    grids: [4, 4, 4, 4, 4, 4, 6, 6, 6, 6, 6, 6],
    holes: [8, 8, 8, 8, 8, 9, 18, 18, 18, 18, 18, 18],
  },
  {
    tier: 3, name: '智慧小博士', stars: 2, hintBudget: 1, hintStrategy: 'peek1',
    grids: [6, 6, 6, 6, 6, 6, 9, 9, 9, 9, 9, 9],
    holes: [20, 20, 20, 20, 20, 20, 45, 46, 47, 48, 49, 49],
  },
  {
    tier: 4, name: '思维小王者', stars: 3, hintBudget: 0, hintStrategy: 'rethink',
    grids: [9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9],
    holes: [53, 54, 55, 56, 57, 57, 57, 57, 57, 57, 57, 57],
  },
];

export const LEVELS_PER_TIER = 12;

// 给定数下限（控制清单 #10 / 01 §5.1.4）。
export const GIVEN_FLOOR = { 4: 6, 6: 14, 9: 24 };

export function getTier(tier) { return TIERS[tier - 1]; }

export function getLevel(tier, level) {
  const t = getTier(tier);
  if (!t) return null;
  const idx = level - 1;
  if (idx < 0 || idx >= t.grids.length) return null;
  const grid = t.grids[idx];
  const holes = t.holes[idx];
  return {
    tier, level, grid, holes,
    givenCount: grid * grid - holes,
    hintBudget: t.hintBudget,
    hintStrategy: t.hintStrategy,
    stars: t.stars,
    name: t.name,
  };
}

// 自检：同档同网格相邻关 holeCount 相对增幅 ≤3%（跨网格重置允许，难度模型 §1）。
// 返回越线条目；4×4 越线为已知设计张力（待 design-strategist 并合），不阻断。
export function auditMicroIncrement() {
  const issues = [];
  for (const t of TIERS) {
    for (let i = 1; i < t.holes.length; i++) {
      if (t.grids[i] !== t.grids[i - 1]) continue; // 跨网格重置
      if (!relIncreaseLE(t.holes[i - 1], t.holes[i], 0.03)) {
        issues.push({ tier: t.tier, fromLevel: i, holes: [t.holes[i - 1], t.holes[i]], grid: t.grids[i] });
      }
    }
  }
  return issues;
}

// 自检：每关 givenCount ≥ 规格下限。
export function auditGivenFloor() {
  const issues = [];
  for (const t of TIERS) {
    for (let i = 0; i < t.grids.length; i++) {
      const g = t.grids[i];
      const given = g * g - t.holes[i];
      if (given < GIVEN_FLOOR[g]) issues.push({ tier: t.tier, level: i + 1, grid: g, given, floor: GIVEN_FLOOR[g] });
    }
  }
  return issues;
}
