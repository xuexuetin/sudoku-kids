// js/core/events.js — 跨模块通信唯一通道（控制清单 #4）。仅 7 个事件名。
export const EVENTS = [
  'correct',        // 单格填对 {r,c,val}
  'wrong',          // 单格填错（非答案、未冲突，温柔） {r,c,val}
  'conflict',       // 冲突 {cells:[{r,c}], val}
  'hintUsed',       // 提示被使用 {r,c,val} 或 {rethink:true, cells}
  'levelClear',     // 过关 {tier,level, stars?, stageUp?, stage?}（部分字段由 progress 回填）
  'growthStageUp',  // 成长树进阶 {stage}
  'themeSwitch',    // 主题切换 {theme}
];

const listeners = new Map();
for (const e of EVENTS) listeners.set(e, new Set());

export function on(event, fn) {
  if (!listeners.has(event)) throw new Error(`未知事件: ${event}`);
  listeners.get(event).add(fn);
  return () => listeners.get(event).delete(fn);
}

export function emit(event, payload) {
  if (!listeners.has(event)) throw new Error(`未知事件: ${event}`);
  for (const fn of [...listeners.get(event)]) fn(payload);
}
