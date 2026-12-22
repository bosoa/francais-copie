// 줄바꿈과 페이지 구성은 글꼴 폭이 아닌 글자 수로 정한다.
// 기기가 달라도 배치가 같아야 저장한 필기가 원문 줄과 어긋나지 않는다.
export const MAX_CHARS = 52;
export const ROWS_PER_PAGE = 8;

const normalize = s => s.normalize('NFC');

export function wrapLine(line, max = MAX_CHARS) {
  // 프랑스어 문장부호 앞 공백과 « 뒤 공백에서는 줄을 바꾸지 않는다.
  const words = line.trim()
    .replace(/\s+([?!:;»])/g, '\u00a0$1')
    .replace(/«\s+/g, '«\u00a0')
    .split(/[ \t]+/).filter(Boolean);
  const out = [];
  let cur = '';
  for (let w of words) {
    if (cur && cur.length + 1 + w.length <= max) { cur += ' ' + w; continue; }
    if (cur) out.push(cur);
    while (w.length > max) { out.push(w.slice(0, max)); w = w.slice(max); }
    cur = w;
  }
  if (cur) out.push(cur);
  return out.map(l => l.replace(/\u00a0/g, ' '));
}

const lines = s => normalize(s || '').split(/\r?\n/).filter(l => l.trim());

// max: 글마다 줄 길이를 달리할 때 사용. 이미 필기한 글의 값은 바꾸지 않는다.
export function paginate(body, translation, max = MAX_CHARS) {
  const tr = lines(translation);
  const rows = lines(body).flatMap((line, i) =>
    wrapLine(line, max).map((text, j) => ({ text, translation: j === 0 ? (tr[i] || '').trim() : '' })));
  const pages = [];
  for (let i = 0; i < rows.length; i += ROWS_PER_PAGE) pages.push(rows.slice(i, i + ROWS_PER_PAGE));
  return pages;
}

const TOKEN = /((?:l|d|j|m|t|s|n|c|qu|jusqu|lorsqu|puisqu|quoiqu)['’](?=\p{L}))|(\p{L}+(?:['’-]\p{L}+)*)|([^\p{L}]+)/giu;

export function tokenize(s) {
  return [...normalize(s).matchAll(TOKEN)].map(m => ({ text: m[0], word: !m[3] }));
}

export const lookupKey = w => normalize(w).toLocaleLowerCase('fr').replace(/'/g, '’');
