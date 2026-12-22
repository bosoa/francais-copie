import { ROWS_PER_PAGE } from './core/text.js';

export const PAGE_W = 1000;
export const PAGE_H = 1400;
const TOP = 30;
const BLOCK = (PAGE_H - TOP * 2) / ROWS_PER_PAGE;
const SERIF = '"Iowan Old Style", "Palatino", Georgia, serif';

export function drawPaper(ctx, rows, footer) {
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  for (let i = 0; i < ROWS_PER_PAGE; i++) {
    const y = TOP + i * BLOCK;
    if (rows[i]) {
      ctx.fillStyle = '#4b5563';
      ctx.font = `30px ${SERIF}`;
      ctx.fillText(rows[i].text, 60, y + 40, PAGE_W - 100);
    }
    rule(ctx, y + 105, '#cfd8ea', [6, 8]); // x-height 안내선
    rule(ctx, y + 140, '#8ea0c4', []);     // 기준선
  }
  ctx.fillStyle = '#9ca3af';
  ctx.font = `20px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText(footer, PAGE_W / 2, PAGE_H - 8);
}

function rule(ctx, y, color, dash) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(40, y);
  ctx.lineTo(PAGE_W - 40, y);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawStroke(ctx, { w, c, p }) {
  ctx.strokeStyle = ctx.fillStyle = c;
  ctx.lineCap = ctx.lineJoin = 'round';
  if (p.length === 1) {
    ctx.beginPath();
    ctx.arc(p[0][0], p[0][1], width(w, p[0][2]) / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  for (let i = 1; i < p.length; i++) drawSegment(ctx, p[i - 1], p[i], w, c);
}

export function drawSegment(ctx, a, b, w, c) {
  ctx.strokeStyle = c;
  ctx.lineCap = 'round';
  ctx.lineWidth = width(w, (a[2] + b[2]) / 2);
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

const width = (w, pressure) => w * (0.4 + pressure * 1.2);
