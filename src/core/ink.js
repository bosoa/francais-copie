// 획: { w: 굵기, c: 색, p: [[x, y, 압력], ...] } (논리 페이지 좌표)
function distToSegment(x, y, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

const hits = (s, x, y, r) =>
  s.p.some((pt, i) => distToSegment(x, y, pt, s.p[i + 1] || pt) <= r + s.w / 2);

export function createInk(initial = []) {
  const strokes = [...initial];
  const done = [], undone = [];
  const push = op => { done.push(op); undone.length = 0; };
  const apply = op => {
    if (op.type === 'add') strokes.push(op.stroke);
    else for (let i = op.items.length - 1; i >= 0; i--) strokes.splice(op.items[i].index, 1);
  };
  const revert = op => {
    if (op.type === 'add') strokes.splice(strokes.lastIndexOf(op.stroke), 1);
    else for (const { index, stroke } of op.items) strokes.splice(index, 0, stroke);
  };
  return {
    strokes,
    add(stroke) { strokes.push(stroke); push({ type: 'add', stroke }); },
    // from 이 있으면 직전 지점에서 (x, y) 까지의 경로 전체를 지운다.
    erase(x, y, r, from = [x, y]) {
      const steps = Math.max(1, Math.ceil(Math.hypot(x - from[0], y - from[1]) / r));
      const path = Array.from({ length: steps + 1 }, (_, i) =>
        [from[0] + (x - from[0]) * i / steps, from[1] + (y - from[1]) * i / steps]);
      const items = strokes.map((stroke, index) => ({ stroke, index }))
        .filter(i => path.some(([px, py]) => hits(i.stroke, px, py, r)));
      if (!items.length) return false;
      const op = { type: 'erase', items };
      apply(op); push(op);
      return true;
    },
    undo() { const op = done.pop(); if (!op) return false; revert(op); undone.push(op); return true; },
    redo() { const op = undone.pop(); if (!op) return false; apply(op); done.push(op); return true; },
  };
}
