// js/ui/growthTree.js — 成长树 SVG（5 阶段，美术圣经）：种子0 / 发芽10 / 幼苗30 / 小树60 / 大树100。
// 纯 SVG 形状（资产规格：生长树用 SVG，非 emoji），颜色由 CSS 类控制，随主题协调。
export const GROWTH_STAGE_NAMES = ['种子', '发芽', '幼苗', '小树', '大树'];

export function growthTreeSVG(stage) {
  stage = Math.max(0, Math.min(4, stage | 0));
  const baseY = 122;
  const stemH = [0, 20, 38, 50, 58][stage];
  let p = `<ellipse class="gt-soil" cx="60" cy="${baseY + 6}" rx="36" ry="11"/>`;
  if (stemH > 0) p += `<rect class="gt-trunk" x="57.5" y="${baseY - stemH}" width="5" height="${stemH}" rx="2.5"/>`;
  const topY = baseY - stemH;
  const L = (cx, cy, rot, rx = 9, ry = 5) =>
    `<ellipse class="gt-leaf" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})"/>`;
  if (stage === 0) {
    p += `<ellipse class="gt-seed" cx="60" cy="${baseY - 2}" rx="6" ry="8"/>`;
  } else if (stage === 1) {
    p += L(48, baseY - 10, -35) + L(72, baseY - 10, 35);
  } else if (stage === 2) {
    p += L(46, baseY - 20, -35) + L(74, baseY - 20, 35) + L(50, baseY - 32, -22) + L(70, baseY - 32, 22);
  } else if (stage === 3) {
    const r = 20;
    const cy = topY - r + 6;
    p += `<circle class="gt-leaf" cx="60" cy="${cy}" r="${r}"/>` + L(44, topY - 2, -30) + L(76, topY - 2, 30);
  } else if (stage === 4) {
    const r = 27;
    const cy = topY - r + 6;
    p += `<circle class="gt-leaf" cx="60" cy="${cy}" r="${r}"/>` +
      `<circle class="gt-leaf" cx="${(60 - r * 0.45).toFixed(1)}" cy="${(cy + r * 0.35).toFixed(1)}" r="${(r * 0.7).toFixed(1)}"/>` +
      `<circle class="gt-leaf" cx="${(60 + r * 0.45).toFixed(1)}" cy="${(cy + r * 0.35).toFixed(1)}" r="${(r * 0.7).toFixed(1)}"/>`;
    const fruits = [[48, cy - r * 0.2], [72, cy - r * 0.1], [60, cy + r * 0.5], [40, cy + r * 0.3], [80, cy + r * 0.3]];
    for (const [fx, fy] of fruits) p += `<circle class="gt-fruit" cx="${fx}" cy="${fy}" r="3.2"/>`;
  }
  return `<svg class="growth-tree" viewBox="0 0 120 150" role="img" aria-label="成长树：${GROWTH_STAGE_NAMES[stage]}">${p}</svg>`;
}
