import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapLine, paginate, tokenize, lookupKey, MAX_CHARS, ROWS_PER_PAGE } from '../src/core/text.js';

test('짧은 줄은 그대로 한 줄이다', () => {
  assert.deepEqual(wrapLine('Les sanglots longs', 30), ['Les sanglots longs']);
});
test('긴 줄은 단어 경계에서 나눈다', () => {
  assert.deepEqual(wrapLine('Il pleure dans mon cœur', 12), ['Il pleure', 'dans mon', 'cœur']);
});
test('? ! : ; » 는 앞 단어와, « 는 뒤 단어와 떨어지지 않는다', () => {
  assert.deepEqual(wrapLine('Quelle langueur ?', 16), ['Quelle', 'langueur ?']);
  assert.deepEqual(wrapLine('Il dit « non » hier', 9), ['Il dit', '« non »', 'hier']);
});
test('한 줄 길이를 넘는 단어는 강제로 자른다', () => {
  assert.deepEqual(wrapLine('abcdefghij', 4), ['abcd', 'efgh', 'ij']);
});
test('빈 원문은 페이지가 없다', () => {
  assert.deepEqual(paginate(' \n\n', ''), []);
});
test('정확히 한 페이지 분량과 한 줄 초과의 경계', () => {
  const make = n => Array.from({ length: n }, (_, i) => `ligne ${i}`).join('\n');
  assert.equal(paginate(make(ROWS_PER_PAGE), '').length, 1);
  const two = paginate(make(ROWS_PER_PAGE + 1), '');
  assert.equal(two.length, 2);
  assert.equal(two[1][0].text, `ligne ${ROWS_PER_PAGE}`);
});
test('번역은 원문 줄에 맞추고, 접힌 줄에는 첫 줄에만 붙인다', () => {
  const long = 'mot '.repeat(MAX_CHARS).trim();
  const rows = paginate(`A\n\n${long}`, '가\n나').flat();
  assert.equal(rows[0].translation, '가');
  assert.equal(rows[1].translation, '나');
  assert.equal(rows[2].translation, '');
});
test('NFD로 입력한 악상은 NFC로 통일한다', () => {
  assert.equal(paginate('e\u0301te\u0301', '')[0][0].text, 'été');
});
test('축약 관사는 분리하되 aujourd’hui는 유지한다', () => {
  const words = tokenize('L’été, aujourd’hui qu\'il pleut !').filter(t => t.word).map(t => t.text);
  assert.deepEqual(words, ['L’', 'été', 'aujourd’hui', 'qu\'', 'il', 'pleut']);
});
test('토큰을 이어 붙이면 원문과 같다', () => {
  const s = '« Où vas-tu ? » — l’ami.';
  assert.equal(tokenize(s).map(t => t.text).join(''), s);
});
test('단어장 키는 대소문자와 아포스트로피 모양을 구분하지 않는다', () => {
  assert.equal(lookupKey('Qu\''), 'qu’');
  assert.equal(lookupKey('Été'), 'été');
});
