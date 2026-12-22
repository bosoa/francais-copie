import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPdf } from '../src/core/pdf.js';

const img = n => ({ jpeg: new Uint8Array([0xff, 0xd8, n, 0xff, 0xd9]), width: 10, height: 14 });
const latin1 = b => Buffer.from(b).toString('latin1');

test('페이지 수만큼 Page 객체가 생긴다', () => {
  const out = latin1(buildPdf([img(1), img(2)]));
  assert.ok(out.startsWith('%PDF-1.4'));
  assert.match(out, /\/Count 2/);
  assert.equal(out.match(/\/Type \/Page\b/g).length, 2);
});
test('xref의 모든 offset이 해당 객체를 가리킨다', () => {
  const out = latin1(buildPdf([img(1), img(2)]));
  const start = Number(out.match(/startxref\n(\d+)/)[1]);
  assert.equal(out.slice(start, start + 4), 'xref');
  const offsets = [...out.slice(start).matchAll(/(\d{10}) 00000 n /g)].map(m => Number(m[1]));
  assert.equal(offsets.length, 8);
  offsets.forEach((o, i) => assert.ok(out.slice(o).startsWith(`${i + 1} 0 obj`), `obj ${i + 1}`));
});
test('페이지가 없으면 오류', () => assert.throws(() => buildPdf([]), /페이지/));
