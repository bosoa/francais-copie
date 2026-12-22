import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBackup, parseBackup } from '../src/core/backup.js';

const data = {
  texts: [{ id: 'u1', title: 'T', author: '', body: 'é', translation: '' }],
  pages: [{ id: 'u1:0', strokes: [{ w: 3, c: '#111', p: [[1, 2, .5]] }] }],
  vocab: [{ id: 'été', word: 'été', meaning: '여름' }],
  days: [{ id: '2026-01-01' }],
};
test('백업을 만들고 다시 읽으면 같은 데이터다', () => {
  assert.deepEqual(parseBackup(makeBackup(data)), data);
});
test('JSON이 아니거나 다른 앱의 파일은 거부한다', () => {
  assert.throws(() => parseBackup('hello'), /백업/);
  assert.throws(() => parseBackup('{"app":"x"}'), /백업/);
});
test('항목에 id가 없거나 획이 손상되면 거부한다', () => {
  assert.throws(() => parseBackup(makeBackup({ ...data, vocab: [{ word: 'a' }] })), /손상/);
  assert.throws(() => parseBackup(makeBackup({ ...data, pages: [{ id: 'a:0', strokes: [{ p: 'x' }] }] })), /손상/);
});
