export const STORES = ['texts', 'pages', 'vocab', 'days'];

export const makeBackup = data => JSON.stringify({ app: 'francais-copie', version: 1, data });

const num = Number.isFinite;
const validStroke = s => s && num(s.w) && typeof s.c === 'string' && Array.isArray(s.p) &&
  s.p.length > 0 && s.p.every(pt => Array.isArray(pt) && pt.length === 3 && pt.every(num));

const validators = {
  texts: t => typeof t.title === 'string' && typeof t.body === 'string',
  pages: p => Array.isArray(p.strokes) && p.strokes.every(validStroke),
  vocab: v => typeof v.word === 'string' && typeof v.meaning === 'string',
  days: () => true,
};

export function parseBackup(json) {
  let file;
  try { file = JSON.parse(json); } catch { throw new Error('백업 파일이 아닙니다.'); }
  if (file?.app !== 'francais-copie' || file.version !== 1) throw new Error('이 앱의 백업 파일이 아닙니다.');
  for (const name of STORES) {
    const list = file.data?.[name];
    if (!Array.isArray(list) || !list.every(x => x && typeof x.id === 'string' && validators[name](x))) {
      throw new Error(`백업 파일이 손상되었습니다: ${name}`);
    }
  }
  return file.data;
}
