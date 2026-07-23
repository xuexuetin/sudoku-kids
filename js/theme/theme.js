// js/theme/theme.js — 主题=皮肤层（控制清单 #3）。只映射显示，不改答案/难度/校验。
// 6 套主题：每套给「数值→图标」映射（emoji 形状 + 数字双编码，色盲安全）。
// 冲突色 --conflict 在 base.css 统一定义，主题不覆盖（控制清单 #14）。

export const THEMES = {
  animal: { label: '动物乐园', emoji: '🐶', icons: ['🐶', '🐱', '🐰', '🐼', '🦊', '🐸', '🐵', '🐯', '🐮'] },
  fruit: { label: '水果世界', emoji: '🍎', icons: ['🍎', '🍊', '🍋', '🍇', '🍓', '🍉', '🍑', '🍒', '🥝'] },
  vehicle: { label: '交通工具', emoji: '🚗', icons: ['🚗', '🚕', '🚙', '🚌', '🚓', '🚑', '🚒', '🚜', '🚲'] },
  hero: { label: '超级英雄', emoji: '🦸', icons: ['🦸', '🚀', '⚡', '🔥', '💧', '🌟', '🛡️', '🌈', '💎'] },
  magic: { label: '魔法学院', emoji: '🔮', icons: ['🔮', '🪄', '⭐', '🌙', '🦄', '🐉', '🔥', '💧', '🌟'] },
  number: { label: '数字', emoji: '🔢', icons: null },
};

export const THEME_ORDER = ['animal', 'fruit', 'vehicle', 'hero', 'magic', 'number'];

// 取前 n 个图标（按当前网格阶数）。数字主题返回 null → 仅显示数字（双编码）。
export function themeIcons(themeKey, n) {
  const t = THEMES[themeKey] || THEMES.animal;
  if (!t.icons) return null;
  return t.icons.slice(0, n);
}

// 单元格内容：图标（大）+ 数字（小，双编码/色盲兜底）。数字主题仅数字。
export function cellContent(val, n, themeKey) {
  const icons = themeIcons(themeKey, n);
  if (!icons || val < 1 || val > n) return { emoji: '', num: val };
  return { emoji: icons[val - 1], num: val };
}

export function applyTheme(themeKey) {
  if (!THEMES[themeKey]) themeKey = 'animal';
  document.body.dataset.theme = themeKey;
}
