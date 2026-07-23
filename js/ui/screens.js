// js/ui/screens.js — 首页 / 选关屏（ui 只渲染，状态来自 progress 单例）。
import { getTier } from '../core/difficulty.js';
import { THEMES, THEME_ORDER } from '../theme/theme.js';
import { growthTreeSVG, GROWTH_STAGE_NAMES } from './growthTree.js';
import { el, h, clear } from './dom.js';
import * as db from '../puzzle/db.js';

const TIER_EMOJI = { 1: '🐶', 2: '🚗', 3: '🧠', 4: '🏆' };

// 皮肤切换器（首页与弹层共用）。onPick(key) 由调用方提供。
export function themeSwitcher(progress, onPick) {
  const wrap = el('div', 'theme-switcher');
  for (const key of THEME_ORDER) {
    const t = THEMES[key];
    const b = h('button', {
      class: 'theme-chip' + (progress.settings.theme === key ? ' active' : ''),
      type: 'button',
      onclick: () => onPick(key),
      'aria-label': '切换皮肤：' + t.label,
    }, [h('span', { class: 'theme-emoji', text: t.emoji }), h('span', { class: 'theme-label', text: t.label })]);
    wrap.appendChild(b);
  }
  return wrap;
}

export function renderHome(app, ctx) {
  const { progress, nav, onTheme, onToggle, unlock } = ctx;
  clear(app.screen);
  const stage = progress.growthStage();
  const home = el('section', 'screen home');

  home.appendChild(h('div', { class: 'home-hero' }, [
    h('div', { class: 'mascot', text: '🐻' }),
    h('h1', { class: 'title', text: '数独小达人' }),
    h('p', { class: 'subtitle', text: '动动小脑筋，越玩越聪明！' }),
  ]));

  home.appendChild(h('div', { class: 'growth-card' }, [
    h('div', { class: 'growth-svg', html: growthTreeSVG(stage) }),
    h('div', { class: 'growth-info' }, [
      h('div', { class: 'stage-name', text: '🌱 ' + GROWTH_STAGE_NAMES[stage] }),
      h('div', { class: 'stars-total', text: '⭐ ' + progress.totalStars() }),
    ]),
  ]));

  home.appendChild(h('div', { class: 'section-title', text: '选择皮肤' }));
  home.appendChild(themeSwitcher(progress, onTheme));

  home.appendChild(h('div', { class: 'section-title', text: '设置' }));
  const settings = el('div', 'settings');
  settings.appendChild(toggleRow('🔊 音效', progress.settings.sfx, (v) => onToggle('sfx', v)));
  settings.appendChild(toggleRow('📳 震动', progress.settings.vibration, (v) => onToggle('vibration', v)));
  home.appendChild(settings);

  const start = h('button', { class: 'big-btn start', type: 'button', text: '开始游戏 ▶' });
  start.addEventListener('click', () => { unlock(); nav.toSelect(); });
  home.appendChild(start);

  app.screen.appendChild(home);
}

export function renderSelect(app, ctx) {
  const { progress, nav, unlock } = ctx;
  clear(app.screen);
  const screen = el('section', 'screen select');

  screen.appendChild(h('header', { class: 'select-head' }, [
    h('button', { class: 'icon-btn', type: 'button', text: '←', onclick: () => { unlock(); nav.toHome(); } }),
    h('h2', { text: '选择关卡' }),
    h('span', { class: 'head-stars', text: '⭐ ' + progress.totalStars() }),
  ]));

  for (const t of [1, 2, 3, 4]) {
    const meta = getTier(t);
    const unlocked = progress.isUnlocked(t);
    const card = h('section', { class: 'tier-card' + (unlocked ? '' : ' locked') }, [
      h('header', { class: 'tier-head' }, [
        h('h3', { text: TIER_EMOJI[t] + ' ' + meta.name }),
        h('span', { class: 'tier-progress', text: progress.state.tierCleared[t] + ' / 12 关' }),
      ]),
    ]);
    const levels = el('div', 'levels');
    const count = db.size(t);
    for (let L = 1; L <= count; L++) {
      const pid = db.get(t, L).puzzleId;
      const cleared = !!progress.state.clearedSet[pid];
      const chip = h('button', {
        class: 'level-chip' + (cleared ? ' cleared' : ''),
        type: 'button',
        disabled: !unlocked,
        onclick: () => { if (unlocked) { unlock(); nav.toPlay(t, L); } },
      }, [h('span', { class: 'lv-num', text: String(L) }), h('span', { class: 'lv-star', text: cleared ? '★' : '' })]);
      levels.appendChild(chip);
    }
    card.appendChild(levels);
    if (!unlocked) card.appendChild(h('div', { class: 'lock-badge', text: '🔒 通关上一档 3 关解锁' }));
    screen.appendChild(card);
  }
  app.screen.appendChild(screen);
}

// 设置开关行
function toggleRow(label, on, onChange) {
  const row = el('label', 'toggle-row');
  const span = el('span', 'toggle-label', label);
  const input = el('input');
  input.type = 'checkbox';
  input.checked = !!on;
  input.addEventListener('change', () => onChange(input.checked));
  row.append(span, input);
  return row;
}
