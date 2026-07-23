// js/ui/board.js — 棋盘渲染（ui 不写规则，只渲染 core 给的状态，控制清单 #1）。
import { isConflicting } from '../core/validator.js';
import { cellContent } from '../theme/theme.js';
import { el } from './dom.js';

// createBoard(session, themeKey, onSelect) → { el, refresh, pulse, setTheme }
// session 提供：board / solution / given / grid / selected（对局态单例）。
export function createBoard(session, themeKey, onSelect) {
  let theme = themeKey;
  const n = session.grid;
  const wrap = el('div', 'board-wrap');
  const board = el('div', 'board');
  board.style.setProperty('--n', n);
  const cells = []; // cells[r][c] = button

  for (let r = 0; r < n; r++) {
    cells[r] = [];
    for (let c = 0; c < n; c++) {
      const b = el('button', 'cell');
      b.type = 'button';
      b.dataset.r = r;
      b.dataset.c = c;
      b.addEventListener('click', () => onSelect(r, c));
      board.appendChild(b);
      cells[r][c] = b;
    }
  }
  wrap.appendChild(board);

  function peerSet() {
    const s = session.selected;
    if (!s) return null;
    const set = new Set();
    const br = Math.round(Math.sqrt(n));
    const bc = n / br;
    const br0 = Math.floor(s.r / br) * br;
    const bc0 = Math.floor(s.c / bc) * bc;
    for (let i = 0; i < n; i++) { set.add(s.r + ',' + i); set.add(i + ',' + s.c); }
    for (let i = br0; i < br0 + br; i++)
      for (let j = bc0; j < bc0 + bc; j++) set.add(i + ',' + j);
    return set;
  }

  function refresh() {
    const peers = peerSet();
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const b = cells[r][c];
        const val = session.board[r][c];
        const given = session.given[r][c];
        b.className = 'cell';
        if (given) b.classList.add('given');
        if (val === 0) {
          b.classList.add('empty');
          b.innerHTML = '';
        } else {
          const { emoji, num } = cellContent(val, n, theme);
          b.innerHTML = emoji
            ? `<span class="ico">${emoji}</span><span class="num">${num}</span>`
            : `<span class="num big">${num}</span>`;
          if (val === session.solution[r][c]) b.classList.add('correct');
          else if (isConflicting(session.board, r, c, val)) b.classList.add('conflict');
          else b.classList.add('wrong');
        }
        if (peers && peers.has(r + ',' + c)) b.classList.add('peer');
        if (session.selected && session.selected.r === r && session.selected.c === c) b.classList.add('selected');
        b.setAttribute('aria-label', `第${r + 1}行第${c + 1}列${val ? '，数字' + val : '，空'}`);
      }
    }
  }

  function pulse(r, c, type) {
    const b = cells[r] && cells[r][c];
    if (!b) return;
    const cls = 'pulse-' + type;
    b.classList.remove(cls);
    void b.offsetWidth; // 强制重排以重启动画
    b.classList.add(cls);
    setTimeout(() => b.classList.remove(cls), 600);
  }

  function setTheme(key) { theme = key; refresh(); }

  refresh();
  return { el: wrap, refresh, pulse, setTheme };
}
