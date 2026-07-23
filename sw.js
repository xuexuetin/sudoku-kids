// sw.js — Service Worker（离线 / PWA，控制清单 #15-#18）。
// 策略：cache-first；首屏预缓存 app shell + t1.mjs，后台静默预热 t2-t4（#16）。
// 更新：skipWaiting + clients.claim（主理人已定，#18）；不中断进行中对局。

const CACHE = 'sudoku-kids-v2';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'icon.svg',
  'css/base.css', 'css/theme.css', 'css/components.css',
  'js/main.js',
  'js/core/validator.js', 'js/core/difficulty.js', 'js/core/events.js',
  'js/core/storage.js', 'js/core/puzzle.js', 'js/core/session.js', 'js/core/progress.js',
  'js/puzzle/db.js',
  'js/theme/theme.js', 'js/audio/sfx.js',
  'js/ui/dom.js', 'js/ui/board.js', 'js/ui/numpad.js', 'js/ui/growthTree.js', 'js/ui/screens.js',
  'js/data/t1.mjs'
];
const PREWARM = ['js/data/t2.mjs', 'js/data/t3.mjs', 'js/data/t4.mjs'];

self.addEventListener('install', (event) => {
  self.skipWaiting(); // 控制清单 #18
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim(); // 控制清单 #18（不重载页面，进行中对局不被打断）
    prewarm(); // 后台预热 t2-t4，不阻塞入门档（#16）
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached; // cache-first（#15/#16）
    try {
      const res = await fetch(req);
      const c = await caches.open(CACHE);
      c.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      if (req.mode === 'navigate') return caches.match('index.html'); // 导航回退（#15）
      throw err;
    }
  })());
});

// 后台预热题库（首启不阻塞；#16 / 01 EC4）
function prewarm() {
  caches.open(CACHE).then((c) => {
    PREWARM.forEach((url, i) => {
      setTimeout(() => {
        fetch(url).then((r) => { if (r.ok) c.put(url, r.clone()).catch(() => {}); }).catch(() => {});
      }, 400 + i * 350);
    });
  }).catch(() => {});
}
