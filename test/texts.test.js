import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN } from '../src/data/texts.js';
import { tokenize, lookupKey } from '../src/core/text.js';

const lines = s => s.split('\n').filter(l => l.trim());
test('내장 글은 원문과 번역의 줄 수가 같고 id가 유일하다', () => {
  assert.ok(BUILTIN.length >= 6);
  assert.equal(new Set(BUILTIN.map(t => t.id)).size, BUILTIN.length);
  for (const t of BUILTIN) assert.equal(lines(t.translation).length, lines(t.body).length, t.id);
});
test('단어 뜻의 모든 표제어는 해당 원문에 실제로 있다', () => {
  for (const t of BUILTIN) {
    const words = new Set(tokenize(t.body).filter(x => x.word).map(x => lookupKey(x.text)));
    for (const key of Object.keys(t.glossary)) assert.ok(words.has(key), `${t.id}: ${key}`);
  }
});
