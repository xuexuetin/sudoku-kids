// js/ui/numpad.js — 数字键盘（≥96rpx 触控，可访问性 Standard）+ 擦除/撤销/提示/重来。
import { el } from './dom.js';

// createNumpad(n, opts)
// opts: { icons:string[]|null, hintLabel:string, hintRemaining:number|Infinity,
//         onNumber(v), onErase(), onUndo(), onHint(), onRestart() }
// 返回 { el, update({hintLabel, hintRemaining}) } 以便提示额度变化时刷新。
export function createNumpad(n, opts) {
  const root = el('div', 'numpad');
  const keys = el('div', 'numkeys');
  keys.style.setProperty('--n', n);

  for (let v = 1; v <= n; v++) {
    const btn = el('button', 'numkey');
    btn.type = 'button';
    btn.dataset.val = v;
    const icon = opts.icons ? opts.icons[v - 1] : null;
    btn.innerHTML = icon
      ? `<span class="ico">${icon}</span><span class="num">${v}</span>`
      : `<span class="num big">${v}</span>`;
    btn.setAttribute('aria-label', '填入数字' + v);
    btn.addEventListener('click', () => opts.onNumber(v));
    keys.appendChild(btn);
  }
  root.appendChild(keys);

  const controls = el('div', 'controls');
  const erase = el('button', 'ctrl', '✕ 擦除');
  erase.type = 'button'; erase.addEventListener('click', () => opts.onErase());
  const undo = el('button', 'ctrl', '↩ 撤销');
  undo.type = 'button'; undo.addEventListener('click', () => opts.onUndo());
  const hint = el('button', 'ctrl ctrl-hint');
  hint.type = 'button'; hint.addEventListener('click', () => opts.onHint());
  const restart = el('button', 'ctrl', '⟳ 重来');
  restart.type = 'button'; restart.addEventListener('click', () => opts.onRestart());
  controls.append(erase, undo, hint, restart);
  root.appendChild(controls);

  function fmt(remaining) {
    if (remaining === Infinity) return '∞';
    return String(remaining);
  }
  function update({ hintLabel, hintRemaining } = {}) {
    if (hintLabel != null) hint.dataset.label = hintLabel;
    if (hintRemaining != null) hint.dataset.remaining = fmt(hintRemaining);
    hint.textContent = (hintLabel || '提示') + (hintRemaining === Infinity ? '' : `(${fmt(hintRemaining)})`);
  }
  update({ hintLabel: opts.hintLabel, hintRemaining: opts.hintRemaining });

  return { el: root, update };
}
