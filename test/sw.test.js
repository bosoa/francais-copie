import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const sw = readFileSync(new URL('sw.js', root), 'utf8');
const listed = [...sw.match(/ASSETS = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);

test('모든 소스 파일이 오프라인 캐시 목록에 있다', () => {
  const sources = readdirSync(new URL('src/', root), { recursive: true })
    .filter(f => f.endsWith('.js')).map(f => `src/${f}`);
  assert.deepEqual(sources.filter(f => !listed.includes(f)), []);
});
test('캐시 목록의 파일이 실제로 존재한다', () => {
  assert.deepEqual(listed.filter(f => f !== './' && !existsSync(new URL(f, root))), []);
});
