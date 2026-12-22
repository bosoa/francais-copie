import { buildPdf } from './core/pdf.js';
import { PAGE_W, PAGE_H, drawPaper, drawStroke } from './render.js';

// iPad Safari 는 canvas 메모리 한도가 작으므로 다 쓴 canvas 는 바로 비운다.
const release = cv => { cv.width = cv.height = 0; };

function renderPage({ rows, footer, strokes }) {
  const paper = document.createElement('canvas');
  const ink = document.createElement('canvas');
  for (const cv of [paper, ink]) { cv.width = PAGE_W * 1.5; cv.height = PAGE_H * 1.5; cv.getContext('2d').scale(1.5, 1.5); }
  drawPaper(paper.getContext('2d'), rows, footer);
  strokes.forEach(s => drawStroke(ink.getContext('2d'), s));
  const ctx = paper.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(ink, 0, 0);
  release(ink);
  return paper;
}

const toBlob = (cv, type) => new Promise((resolve, reject) =>
  cv.toBlob(b => b ? resolve(b) : reject(new Error('이미지를 만들 수 없습니다.')), type, 0.92));

export async function pngFile(page, name) {
  const cv = renderPage(page);
  const blob = await toBlob(cv, 'image/png');
  release(cv);
  return new File([blob], `${name}.png`, { type: 'image/png' });
}

export async function pdfFile(pages, name) {
  const images = [];
  for (const page of pages) {
    const cv = renderPage(page);
    const blob = await toBlob(cv, 'image/jpeg');
    images.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: cv.width, height: cv.height });
    release(cv);
  }
  return new File([buildPdf(images)], `${name}.pdf`, { type: 'application/pdf' });
}

// 탭 직후에 호출해야 한다(iOS 공유 시트는 사용자 동작이 필요).
export async function shareOrDownload(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
