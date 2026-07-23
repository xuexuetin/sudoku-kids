// js/core/progress.js — 长期态单例（控制清单 #5）。仅此处变更长期状态、解锁、成长树。
import * as storage from './storage.js';

// 成长树 5 阶段阈值（美术圣经）：种子0 / 发芽10 / 幼苗30 / 小树60 / 大树100。
// 注：控制清单 #26 列 6 阶段（🌱0→发芽3→长叶8→开花15→结果24→🌳35），与美术圣经冲突；
// Phase 5 任务明确「5 阶段」，以美术圣经为准，#26 待架构评审并合。
export const GROWTH_THRESHOLDS = [0, 10, 30, 60, 100];
export const GROWTH_STAGE_NAMES = ['种子', '发芽', '幼苗', '小树', '大树'];

function computeStage(totalStars) {
  let s = 0;
  for (let i = 0; i < GROWTH_THRESHOLDS.length; i++) if (totalStars >= GROWTH_THRESHOLDS[i]) s = i;
  return s;
}

export const progress = {
  state: storage.load(),

  persist() { storage.save(this.state); },

  isUnlocked(tier) {
    if (tier <= 1) return true;
    const pre = tier - 1;
    // 心流保护：前置档累计通关 ≥3（儿童友好，连续→累计的务实简化，待 design-strategist 确认）
    if (tier === 2 || tier === 3) return (this.state.tierCleared[pre] || 0) >= 3;
    if (tier === 4) return (this.state.tierNoHintCleared[pre] || 0) >= 3; // 王者档：前置无提示通关 ≥3
    return false;
  },

  refreshUnlocks() {
    for (let t = 2; t <= 4; t++) this.state.unlockedTiers[t] = this.isUnlocked(t);
    this.persist();
  },

  // 记录首通：给星、累计、解锁、成长树进阶。重玩不计主星（防刷星，控制清单 #25/#27）。
  recordClear(puzzleId, tier, stars, hintsUsed) {
    const first = !this.state.clearedSet[puzzleId];
    let stageUp = false;
    let stage = this.state.growthStage;
    if (first) {
      this.state.clearedSet[puzzleId] = true;
      this.state.starsByPuzzle[puzzleId] = stars;
      this.state.totalStars += stars;
      this.state.tierCleared[tier] = (this.state.tierCleared[tier] || 0) + 1;
      if (hintsUsed === 0) this.state.tierNoHintCleared[tier] = (this.state.tierNoHintCleared[tier] || 0) + 1;
    }
    const newStage = computeStage(this.state.totalStars);
    stageUp = newStage > this.state.growthStage;
    this.state.growthStage = newStage;
    stage = newStage;
    this.refreshUnlocks();
    return { first, stars: first ? stars : 0, stageUp, stage };
  },

  growthStage() { return this.state.growthStage; },
  growthStageName() { return GROWTH_STAGE_NAMES[this.state.growthStage]; },
  totalStars() { return this.state.totalStars; },

  get settings() { return this.state.settings; },
  setSetting(k, v) { this.state.settings[k] = v; this.persist(); },
};

// 启动即刷新解锁态（基于已存进度）。
progress.refreshUnlocks();
