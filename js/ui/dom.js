// js/ui/dom.js — 极简 DOM 辅助。
export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function svg(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstChild;
}

export function clear(node) {
  while (node && node.firstChild) node.removeChild(node.firstChild);
}

// 创建带属性/子节点的元素。attrs: {class, text, html, onclick, dataset:{}}
export function h(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'onclick') e.addEventListener('click', v);
    else if (k === 'dataset') Object.assign(e.dataset, v);
    else if (k === 'disabled' || k === 'checked') {
      if (v) e.setAttribute(k, '');
      else e.removeAttribute(k);
    } else e.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) e.appendChild(c);
  return e;
}
