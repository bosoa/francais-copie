// 필기 면: 입력을 논리 페이지 좌표의 획으로 바꾼다.
import { createInk } from './core/ink.js';
import { PAGE_W, PAGE_H, drawPaper, drawStroke, drawSegment } from './render.js';

const ERASE_RADIUS = 14;

export function createSurface({ paper, layer, onChange }) {
  const bg = paper.getContext('2d');
  const fg = layer.getContext('2d');
  const state = { tool: 'pen', width: 3, color: '#1f2a5c', finger: false };
  let ink = createInk();
  let page = { rows: [], footer: '' };
  let active = null; // { id, stroke, erased }
  let key = null; // 지금 화면에 있는 쪽의 저장 id

  function fit() {
    const scale = (layer.clientWidth * (window.devicePixelRatio || 1)) / PAGE_W;
    if (!scale) return;
    for (const cv of [paper, layer]) {
      cv.width = Math.round(PAGE_W * scale);
      cv.height = Math.round(PAGE_H * scale);
      cv.getContext('2d').setTransform(scale, 0, 0, scale, 0, 0);
    }
    drawPaper(bg, page.rows, page.footer);
    redraw();
  }

  function redraw() {
    fg.clearRect(0, 0, PAGE_W, PAGE_H);
    for (const s of ink.strokes) drawStroke(fg, s);
    if (active?.stroke) drawStroke(fg, active.stroke);
  }

  const point = e => {
    const r = layer.getBoundingClientRect();
    const round = n => Math.round(n * 10) / 10;
    // 압력을 지원하지 않는 입력(마우스)은 0.5로 통일
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;
    return [round((e.clientX - r.left) * PAGE_W / r.width), round((e.clientY - r.top) * PAGE_H / r.height), Math.round(pressure * 100) / 100];
  };

  const allowed = e => e.pointerType !== 'touch' || state.finger;

  function eraseAt([x, y]) {
    if (ink.erase(x, y, ERASE_RADIUS, active.last)) { active.erased = true; redraw(); }
    active.last = [x, y];
  }

  layer.addEventListener('pointerdown', e => {
    if (active || !allowed(e) || e.button > 0) return;
    e.preventDefault();
    layer.setPointerCapture?.(e.pointerId);
    const pt = point(e);
    if (state.tool === 'eraser') {
      active = { id: e.pointerId, erased: false };
      eraseAt(pt);
    } else {
      active = { id: e.pointerId, stroke: { w: state.width, c: state.color, p: [pt] } };
      drawStroke(fg, active.stroke);
    }
  });

  layer.addEventListener('pointermove', e => {
    if (!active || e.pointerId !== active.id) return;
    const coalesced = e.getCoalescedEvents?.() ?? [];
    for (const ev of coalesced.length ? coalesced : [e]) {
      const pt = point(ev);
      if (!active.stroke) { eraseAt(pt); continue; }
      const last = active.stroke.p.at(-1);
      active.stroke.p.push(pt);
      drawSegment(fg, last, pt, active.stroke.w, active.stroke.c);
    }
  });

  function end(e) {
    if (!active || e.pointerId !== active.id) return;
    const { stroke, erased } = active;
    active = null;
    if (stroke) { ink.add(stroke); onChange(key, ink.strokes, true); }
    else if (erased) onChange(key, ink.strokes, false);
  }
  layer.addEventListener('pointerup', end);
  layer.addEventListener('pointercancel', end);

  // Pencil 터치와, 획을 긋는 동안의 손바닥 터치는 스크롤을 막는다.
  // 그 밖의 손가락은 그대로 스크롤(손가락 쓰기를 켠 경우 제외).
  const blockScroll = e => {
    if (state.finger || active || [...e.changedTouches].some(t => t.touchType === 'stylus')) e.preventDefault();
  };
  layer.addEventListener('touchstart', blockScroll, { passive: false });
  layer.addEventListener('touchmove', blockScroll, { passive: false });
  layer.addEventListener('contextmenu', e => e.preventDefault());

  new ResizeObserver(fit).observe(layer);

  return {
    state,
    isDrawing: () => active !== null,
    load(id, rows, footer, strokes) { key = id; active = null; page = { rows, footer }; ink = createInk(strokes); fit(); },
    undo() { if (ink.undo()) { redraw(); onChange(key, ink.strokes, false); } },
    redo() { if (ink.redo()) { redraw(); onChange(key, ink.strokes, false); } },
  };
}
