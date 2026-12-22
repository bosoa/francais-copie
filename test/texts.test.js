import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILTIN } from '../src/data/texts.js';
import { tokenize, lookupKey, paginate } from '../src/core/text.js';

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
test('희곡은 장면과 노래 네 대목이 한 작품으로 묶인다', () => {
  const scenes = BUILTIN.filter(t => t.group === 'Cyrano de Bergerac');
  assert.deepEqual(scenes.map(t => t.title.split(' · ')[0]), ['장면', '노래', '노래', '장면']);
  // 행 수는 해당 대목의 원문 행 수다(발라드 3연×8행 + 결구 4행 등).
  assert.deepEqual(scenes.map(t => lines(t.body).length), [42, 28, 32, 9]);
});
test('희곡의 운문은 한 행이 두 줄로 접히지 않는다', () => {
  for (const t of BUILTIN.filter(x => x.group)) {
    assert.equal(paginate(t.body, t.translation, t.wrap).flat().length, lines(t.body).length, t.id);
  }
});
