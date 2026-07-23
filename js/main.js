// js/main.js — 编排：加载进度、应用主题、事件→反馈、导航、对局屏、庆祝/换肤弹层。
import { session } from './core/session.js';
import { progress } from './core/progress.js';
import { getLevel } from './core/difficulty.js';
import { on } from './core/events.js';
import * as sfx from './audio/sfx.js';
import { applyTheme, themeIcons, THEME_ORDER, THEMES } from './theme/theme.js';
import { createBoard } from './ui/board.js';
import { createNumpad } from './ui/numpad.js';
import { renderHome, renderSelect, themeSwitcher } from './ui/screens.js';
import { el, h, clear, svg } from './ui/dom.js';
import { GROWTH_STAGE_NAMES } from './ui/growthTree.js';

const app = { screen: document.getElementById('screen'), root: document.getElementById('app') };
const current = { board: null, numpad: null, meta: null, tier: 1, level: 1, cleared: false };

const nav = {
  toHome: () => renderHome(app, { progress, nav, onTheme, onToggle, unlock }),
  toSelect: () => renderSelect(app, { progress, nav, unlock }),
  toPlay: (tier, level) => buildPlay(tier, level),
};

function unlock() { sfx.unlock(); }

function onToggle(setting, value) {
  progress.setSetting(setting, value);
  if (setting === 'sfx') sfx.setSfx(value);
  if (setting === 'vibration') sfx.setVibration(value);
  // 重渲染首页以同步开关状态
  if (app.screen.querySelector('.screen.home')) nav.toHome();
}

function onTheme(key) {
  applyTheme(key);
  progress.setSetting('theme', key);
  sfx.unlock();
  sfx.themeSwitch();
  if (current.board) current.board.setTheme(key);
  if (app.screen.querySelector('.screen.home')) nav.toHome();
}

// ---- 事件 → 反馈（控制清单 #4，仅经 events.js）----
on('correct', ({ r, c }) => {
  sfx.correct();
  sfx.vibrate(15);
  if (current.board) { current.board.refresh(); current.board.pulse(r, c, 'correct'); }
});
on('wrong', ({ r, c }) => {
  sfx.wrong();
  sfx.vibrate(20);
  if (current.board) { current.board.refresh(); current.board.pulse(r, c, 'wrong'); }
});
on('conflict', ({ cells }) => {
  sfx.conflict();
  sfx.vibrate([15, 30, 15]);
  if (current.board) {
    current.board.refresh();
    (cells || []).forEach((cl) => current.board.pulse(cl.r, cl.c, 'conflict'));
  }
});
on('hintUsed', (p) => {
  sfx.hint();
  if (current.board) {
    if (p.rethink) (p.cells || []).forEach((cl) => current.board.pulse(cl.r, cl.c, 'rethink'));
    else current.board.refresh();
  }
  updateHintUI();
});
on('levelClear', (p) => handleClear(p));

function updateHintUI() {
  if (!current.numpad || !current.meta) return;
  const remaining = current.meta.hintBudget === Infinity
    ? Infinity
    : Math.max(0, current.meta.hintBudget - session.hintsUsed);
  current.numpad.update({
    hintLabel: current.meta.hintStrategy === 'rethink' ? '再想想' : '提示',
    hintRemaining: remaining,
  });
}

function handleClear(p) {
  if (current.cleared) return;
  current.cleared = true;
  const stars = current.meta.stars;
  const rec = progress.recordClear(session.puzzleId, p.tier, stars, session.hintsUsed);
  sfx.levelClear();
  if (rec.stageUp) sfx.star();
  showCelebration({
    earned: rec.stars,
    stageUp: rec.stageUp,
    stage: rec.stage,
    tier: p.tier,
    level: p.level,
  });
}

// ---- 对局屏 ----
function buildPlay(tier, level) {
  if (!session.load(tier, level)) { nav.toSelect(); return; }
  const meta = getLevel(tier, level);
  current.tier = tier; current.level = level; current.meta = meta; current.cleared = false;
  clear(app.screen);

  const screen = el('section', 'screen play');

  screen.appendChild(h('header', { class: 'play-head' }, [
    h('button', { class: 'icon-btn', type: 'button', text: '←', onclick: () => nav.toSelect() }),
    h('div', { class: 'play-title' }, [
      h('span', { class: 'tier-name', text: meta.name }),
      h('span', { class: 'lv-label', text: '第 ' + level + ' 关' }),
    ]),
    h('button', { class: 'icon-btn theme-btn', type: 'button', text: '🎨', onclick: openThemePicker, 'aria-label': '切换皮肤' }),
  ]));

  const board = createBoard(session, progress.settings.theme, (r, c) => {
    session.select(r, c);
    board.refresh();
  });
  screen.appendChild(board.el);

  const numpad = createNumpad(session.grid, {
    icons: themeIcons(progress.settings.theme, session.grid),
    hintLabel: meta.hintStrategy === 'rethink' ? '再想想' : '提示',
    hintRemaining: meta.hintBudget,
    onNumber: (v) => session.fill(v),
    onErase: () => session.erase(),
    onUndo: () => session.undo(),
    onHint: () => session.hint(),
    onRestart: () => session.restart(),
  });
  screen.appendChild(numpad.el);

  app.screen.appendChild(screen);
  current.board = board;
  current.numpad = numpad;
  board.refresh();
  updateHintUI();
}

// ---- 庆祝弹层 ----
function showCelebration({ earned, stageUp, stage, tier, level }) {
  const overlay = el('div', 'overlay celebrate');
  const card = el('div', 'celebrate-card');
  card.appendChild(h('div', { class: 'celebrate-emoji', text: '🎉' }));
  card.appendChild(h('h2', { class: 'celebrate-title', text: '太棒了！' }));

  const stars = el('div', 'celebrate-stars');
  for (let i = 0; i < earned; i++) stars.appendChild(svg('<svg class="star-svg" viewBox="0 0 24 24"><path d="M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 17.8 5.9 20.4l1.4-6.8L2.2 9l6.9-.7z"/></svg>'));
  card.appendChild(stars);

  if (stageUp) card.appendChild(h('p', { class: 'celebrate-growth', text: `🌱 成长树进阶：${GROWTH_STAGE_NAMES[stage]}！` }));

  const btns = el('div', 'celebrate-btns');
  if (level < 12) {
    const next = h('button', { class: 'big-btn', type: 'button', text: '下一关 ▶' });
    next.addEventListener('click', () => { overlay.remove(); nav.toPlay(tier, level + 1); });
    btns.appendChild(next);
  }
  const sel = h('button', { class: 'ghost-btn', type: 'button', text: '选关' });
  sel.addEventListener('click', () => { overlay.remove(); nav.toSelect(); });
  const home = h('button', { class: 'ghost-btn', type: 'button', text: '首页' });
  home.addEventListener('click', () => { overlay.remove(); nav.toHome(); });
  btns.append(sel, home);
  card.appendChild(btns);

  overlay.appendChild(card);
  if (!prefersReducedMotion()) card.appendChild(makeConfetti());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  app.root.appendChild(overlay);
}

function makeConfetti() {
  const wrap = el('div', 'confetti-layer');
  const colors = ['#FF8A5B', '#5FD068', '#FFC93C', '#6FB7FF', '#FF7AB6', '#B388FF'];
  const N = 24; // ≤24 粒子（资产规格）
  for (let i = 0; i < N; i++) {
    const p = el('span', 'confetti');
    p.style.left = (Math.random() * 100) + '%';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = (Math.random() * 0.6) + 's';
    p.style.animationDuration = (1.2 + Math.random() * 0.8) + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    wrap.appendChild(p);
  }
  return wrap;
}

// ---- 换肤弹层 ----
function openThemePicker() {
  const overlay = el('div', 'overlay picker');
  const card = el('div', 'picker-card');
  card.appendChild(h('h3', { text: '选择皮肤' }));
  card.appendChild(themeSwitcher(progress, (key) => {
    onTheme(key);
    overlay.remove();
  }));
  const close = h('button', { class: 'ghost-btn', type: 'button', text: '关闭' });
  close.addEventListener('click', () => overlay.remove());
  card.appendChild(close);
  overlay.appendChild(card);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  app.root.appendChild(overlay);
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ---- 启动 ----
function init() {
  applyTheme(progress.settings.theme);
  sfx.setSfx(progress.settings.sfx);
  sfx.setVibration(progress.settings.vibration);
  window.addEventListener('pointerdown', () => sfx.unlock(), { once: true });
  nav.toHome();
}

init();
