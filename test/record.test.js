import test from 'node:test';
import assert from 'node:assert/strict';
import { dateKey, streak } from '../src/core/record.js';

test('날짜 키는 UTC가 아닌 로컬 날짜다', () => {
  assert.equal(dateKey(new Date(2026, 0, 5, 0, 30)), '2026-01-05');
  assert.equal(dateKey(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});
test('기록이 없으면 0일', () => assert.equal(streak([], new Date(2026, 0, 5)), 0));
test('연도를 넘어 연속일을 센다', () => {
  assert.equal(streak(['2025-12-31', '2026-01-01', '2026-01-02'], new Date(2026, 0, 2)), 3);
});
test('오늘 아직 쓰지 않았으면 어제까지의 연속일을 유지한다', () => {
  assert.equal(streak(['2026-01-01', '2026-01-02'], new Date(2026, 0, 3)), 2);
});
test('하루를 건너뛰면 끊긴다', () => {
  assert.equal(streak(['2026-01-01'], new Date(2026, 0, 3)), 0);
  assert.equal(streak(['2026-01-01', '2026-01-03'], new Date(2026, 0, 3)), 1);
});
