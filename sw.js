// 파일을 바꾸면 VERSION을 올려야 설치된 앱이 갱신된다.
const VERSION = 'copie-v3';
const ASSETS = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'src/app.js', 'src/canvas.js', 'src/db.js', 'src/export.js', 'src/render.js', 'src/speech.js', 'src/refresh.js', 'src/core/pull.js',
  'src/core/backup.js', 'src/core/ink.js', 'src/core/pdf.js', 'src/core/record.js', 'src/core/text.js',
  'src/data/texts.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
});
// 당겨서 새로고침할 때만 대기 중인 새 버전을 바로 적용한다.
self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('copie-') && k !== VERSION).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
