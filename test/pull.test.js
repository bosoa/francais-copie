import test from 'node:test';
import assert from 'node:assert/strict';
import { createPull, THRESHOLD } from '../src/core/pull.js';

const drag = (dx, dy, atTop = true) => {
  const p = createPull();
  p.start(100, 100, atTop);
  p.move(100 + dx, 100 + dy);
  return p.end();
};

test('맨 위에서 기준 거리 이상 당기면 새로고침', () => assert.equal(drag(0, THRESHOLD), true));
test('기준보다 1px 덜 당기면 새로고침하지 않는다', () => assert.equal(drag(0, THRESHOLD - 1), false));
test('맨 위가 아닌 곳에서 시작하면 무시', () => assert.equal(drag(0, THRESHOLD * 2, false), false));
test('위로 밀거나 옆으로 밀면 무시', () => {
  assert.equal(drag(0, -THRESHOLD * 2), false);
  assert.equal(drag(THRESHOLD * 2, THRESHOLD), false);
});
test('당겼다가 되돌리면 취소된다', () => {
  const p = createPull();
  p.start(0, 0, true);
  p.move(0, THRESHOLD + 20);
  assert.equal(p.move(0, 10), 10);
  assert.equal(p.end(), false);
});
test('cancel 하면 이후 움직임을 무시한다', () => {
  const p = createPull();
  p.start(0, 0, true);
  p.cancel();
  assert.equal(p.move(0, THRESHOLD * 2), 0);
  assert.equal(p.end(), false);
});
