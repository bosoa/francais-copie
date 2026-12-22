// 파일을 바꾸면 VERSION을 올려야 설치된 앱이 갱신된다.
const VERSION = 'copie-v1';
const ASSETS = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'src/app.js', 'src/canvas.js', 'src/db.js', 'src/export.js', 'src/render.js', 'src/speech.js',
  'src/core/backup.js', 'src/core/ink.js', 'src/core/pdf.js', 'src/core/record.js', 'src/core/text.js',
  'src/data/texts.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('copie-') && k !== VERSION).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
