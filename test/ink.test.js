import test from 'node:test';
import assert from 'node:assert/strict';
import { createInk } from '../src/core/ink.js';

const s = (...p) => ({ w: 3, c: '#111', p });
const line = () => s([0, 0, .5], [100, 0, .5]);

test('획을 추가하고 undo/redo 한다', () => {
  const ink = createInk();
  ink.add(line());
  assert.equal(ink.strokes.length, 1);
  assert.equal(ink.undo(), true);
  assert.equal(ink.strokes.length, 0);
  assert.equal(ink.redo(), true);
  assert.deepEqual(ink.strokes[0], line());
});
test('할 일이 없으면 undo/redo는 false', () => {
  const ink = createInk();
  assert.equal(ink.undo(), false);
  assert.equal(ink.redo(), false);
});
test('새 획을 그리면 redo 기록은 사라진다', () => {
  const ink = createInk();
  ink.add(line()); ink.undo(); ink.add(s([1, 1, .5]));
  assert.equal(ink.redo(), false);
});
test('지우개는 선분 중간도 지우며 undo하면 원래 순서로 복원한다', () => {
  const a = line(), b = s([0, 50, .5], [100, 50, .5]), c = s([0, 99, .5], [100, 99, .5]);
  const ink = createInk([a, b, c]);
  assert.equal(ink.erase(50, 52, 5), true);
  assert.deepEqual(ink.strokes, [a, c]);
  ink.undo();
  assert.deepEqual(ink.strokes, [a, b, c]);
});
test('반경 밖은 지우지 않고, 점 하나짜리 획은 지울 수 있다', () => {
  const ink = createInk([line()]);
  assert.equal(ink.erase(50, 20, 5), false);
  const dot = createInk([s([10, 10, .5])]);
  assert.equal(dot.erase(12, 10, 5), true);
  assert.equal(dot.strokes.length, 0);
});
test('지우개를 빠르게 움직이면 두 지점 사이에 지나간 획도 지운다', () => {
  const ink = createInk([line()]);
  assert.equal(ink.erase(50, 40, 5, [50, -40]), true);
  assert.equal(ink.strokes.length, 0);
  const far = createInk([line()]);
  assert.equal(far.erase(200, 40, 5, [200, -40]), false);
});
