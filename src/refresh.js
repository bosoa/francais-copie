import { createPull, THRESHOLD } from './core/pull.js';

// 새 버전이 있으면 받아서 적용한 뒤 다시 연다. 오프라인이면 그냥 다시 연다.
async function update() {
  const reg = await navigator.serviceWorker?.getRegistration();
  if (!reg) return;
  await reg.update();
  const next = reg.installing || reg.waiting;
  if (!next) return;
  await new Promise(resolve => {
    const check = () => {
      if (next.state === 'installed') next.postMessage('skipWaiting');
      if (next.state === 'activated' || next.state === 'redundant') resolve();
    };
    next.addEventListener('statechange', check);
    check();
  });
}

const timeout = ms => new Promise(resolve => setTimeout(resolve, ms));

export function pullToRefresh({ containers, indicator, blocked, beforeReload }) {
  let busy = false;
  const show = text => { indicator.textContent = text; indicator.hidden = !text; };

  for (const box of containers) {
    const pull = createPull();
    const stop = () => { pull.cancel(); if (!busy) show(''); };

    box.addEventListener('touchstart', e => {
      const t = e.touches[0];
      if (busy || e.touches.length > 1 || t.touchType === 'stylus' || blocked() ||
          e.target.closest('input, textarea, select')) return stop();
      pull.start(t.clientX, t.clientY, box.scrollTop <= 0);
    }, { passive: true });

    box.addEventListener('touchmove', e => {
      if (e.touches.length > 1 || blocked()) return stop();
      const d = pull.move(e.touches[0].clientX, e.touches[0].clientY);
      if (!busy) show(d < 30 ? '' : d < THRESHOLD ? '↓ 당겨서 새로고침' : '↻ 놓으면 새로고침');
    }, { passive: true });

    box.addEventListener('touchcancel', stop);
    box.addEventListener('touchend', async () => {
      if (!pull.end()) return stop();
      busy = true;
      show('새로고침 중…');
      try {
        await beforeReload();
        await Promise.race([update(), timeout(8000)]);
      } catch { /* 오프라인이면 저장된 버전으로 다시 연다. */ }
      location.reload();
    });
  }
}
