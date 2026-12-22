import * as db from './db.js';
import { BUILTIN } from './data/texts.js';
import { paginate, tokenize, lookupKey } from './core/text.js';
import { dateKey, streak } from './core/record.js';
import { makeBackup, parseBackup, STORES } from './core/backup.js';
import { createSurface } from './canvas.js';
import { pngFile, pdfFile, shareOrDownload } from './export.js';
import { speak, stop } from './speech.js';
import { pullToRefresh } from './refresh.js';

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

let current = null; // { text, pages, index }
let saving = Promise.resolve();

const surface = createSurface({
  paper: $('#paper'),
  layer: $('#ink'),
  onChange(id, strokes, added) {
    const copy = [...strokes];
    // 저장 순서를 보장한다.
    saving = saving.then(async () => {
      await db.put('pages', { id, strokes: copy });
      if (added) await db.put('days', { id: dateKey(new Date()) });
    }).catch(() => toast('저장하지 못했습니다. 백업을 확인하세요.'));
  },
});

const pageId = (textId, index) => `${textId}:${index}`;
const allTexts = async () => [...BUILTIN, ...await db.all('texts')];

function toast(message) {
  const t = $('#toast');
  t.textContent = message;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 3000);
}

function ask(dialog) {
  dialog.returnValue = 'cancel';
  dialog.showModal();
  return new Promise(resolve => dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true }));
}

async function show(view) {
  stop();
  resetBackup(); // 화면을 옮겨 필기가 바뀌면 만들어 둔 백업은 낡은 것이 된다.
  if (view === 'writer' && !current) await openText(localStorage.getItem('last') || BUILTIN[0].id);
  document.querySelectorAll('.view').forEach(v => (v.hidden = v.id !== view));
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.view === view));
  if (view === 'library') await renderLibrary();
  if (view === 'vocab') await renderVocab();
}

async function renderLibrary() {
  await saving;
  const [texts, pages, days] = [await allTexts(), await db.all('pages'), await db.all('days')];
  const written = new Set(pages.filter(p => p.strokes.length).map(p => p.id));
  const keys = days.map(d => d.id);
  $('#stats').textContent = `연속 ${streak(keys)}일 · 필사한 날 ${keys.length}일 · 필사한 쪽 ${written.size}`;
  let group = '';
  $('#texts').replaceChildren(...texts.flatMap(t => {
    const total = paginate(t.body, '', t.wrap).length;
    let done = 0;
    for (let i = 0; i < total; i++) if (written.has(pageId(t.id, i))) done++;
    const open = el('button', { className: 'card' },
      el('strong', { textContent: t.title, lang: 'fr' }),
      el('span', { textContent: t.author }),
      el('progress', { max: total, value: done }),
      el('small', { textContent: `${done} / ${total}쪽` }));
    open.onclick = async () => { await openText(t.id); await show('writer'); };
    const li = el('li', {}, open);
    if (!t.id.startsWith('b-')) {
      const remove = el('button', { className: 'remove', textContent: '삭제' });
      remove.onclick = () => removeText(t, total);
      li.append(remove);
    }
    // 같은 작품의 장면·노래는 제목 아래에 묶는다.
    const heading = t.group && t.group !== group
      ? [el('li', { className: 'group' }, el('h2', { textContent: t.group, lang: 'fr' }))] : [];
    group = t.group || '';
    return [...heading, li];
  }));
}

async function removeText(text, total) {
  $('#confirm-text').textContent = `‘${text.title}’ 글과 필기를 삭제할까요? 되돌릴 수 없습니다.`;
  if (await ask($('#confirm-dialog')) !== 'ok') return;
  await db.del('texts', text.id);
  for (let i = 0; i < total; i++) await db.del('pages', pageId(text.id, i));
  if (current?.text.id === text.id) current = null;
  if (localStorage.getItem('last') === text.id) localStorage.removeItem('last');
  await renderLibrary();
}

async function openText(id, index) {
  const texts = await allTexts();
  const text = texts.find(t => t.id === id) || texts[0];
  const pages = paginate(text.body, text.translation, text.wrap);
  const saved = Number(localStorage.getItem(`page:${text.id}`)) || 0;
  current = { text, pages, index: Math.min(index ?? saved, pages.length - 1) };
  localStorage.setItem('last', text.id);
  await loadPage();
}

const pageData = (text, pages, i, strokes) =>
  ({ rows: pages[i], footer: `${text.title} — ${text.author || '내 글'} · ${i + 1}/${pages.length}`, strokes });

async function loadPage() {
  await saving;
  const { text, pages, index } = current;
  const id = pageId(text.id, index);
  const saved = await db.get('pages', id);
  // 읽는 동안 다른 쪽으로 넘어갔으면 늦게 온 결과는 버린다.
  if (current.text !== text || current.index !== index) return;
  const { rows, footer, strokes } = pageData(text, pages, index, saved?.strokes || []);
  surface.load(id, rows, footer, strokes);
  localStorage.setItem(`page:${text.id}`, index);
  $('#page-label').textContent = `${index + 1} / ${pages.length}`;
  $('#prev').disabled = index === 0;
  $('#next').disabled = index === pages.length - 1;
  $('.scroller').scrollTop = 0;
  renderSentences();
}

async function turn(step) {
  stop();
  current.index = Math.max(0, Math.min(current.pages.length - 1, current.index + step));
  await loadPage();
}

function renderSentences() {
  const showTr = $('#show-tr').checked;
  $('#sentences').replaceChildren(...current.pages[current.index].map(row => {
    const play = el('button', { className: 'play', textContent: '▶', ariaLabel: '이 줄 듣기' });
    play.onclick = () => say([row.text]);
    const line = el('p', { lang: 'fr' }, ...tokenize(row.text).map(t => {
      if (!t.word) return t.text;
      const word = el('button', { className: 'word', textContent: t.text });
      word.onclick = () => editWord(t.text);
      return word;
    }));
    const li = el('li', {}, play, line);
    if (showTr && row.translation) li.append(el('p', { className: 'tr', textContent: row.translation }));
    return li;
  }));
}

function say(sentences) {
  if (!speak(sentences, Number($('#rate').value))) toast('이 브라우저는 음성 읽기를 지원하지 않습니다.');
}

async function editWord(word, glossary = current?.text.glossary) {
  const id = lookupKey(word);
  const saved = await db.get('vocab', id);
  $('#word-title').textContent = saved?.word || word;
  $('#word-meaning').value = saved?.meaning ?? glossary?.[id] ?? '';
  $('#word-delete').hidden = !saved;
  const action = await ask($('#word-dialog'));
  if (action === 'save') {
    await db.put('vocab', { id, word: saved?.word || word.toLocaleLowerCase('fr'), meaning: $('#word-meaning').value.trim() });
    toast('단어장에 저장했습니다.');
  } else if (action === 'delete') await db.del('vocab', id);
}

async function renderVocab() {
  const words = (await db.all('vocab')).sort((a, b) => a.word.localeCompare(b.word, 'fr'));
  $('#words').replaceChildren(...(words.length ? words.map(w => {
    const play = el('button', { className: 'play', textContent: '▶', ariaLabel: '발음 듣기' });
    play.onclick = () => say([w.word]);
    const edit = el('button', { className: 'card' }, el('strong', { textContent: w.word, lang: 'fr' }), el('span', { textContent: w.meaning || '(뜻 없음)' }));
    edit.onclick = async () => { await editWord(w.word, {}); await renderVocab(); };
    return el('li', {}, play, edit);
  }) : [el('li', { textContent: '저장한 단어가 없습니다.' })]));
}

// 파일은 미리 만들어 두고, 버튼을 누르는 순간 바로 공유한다.
async function openExport() {
  await saving;
  const { text, pages, index } = current;
  const png = $('#share-png'), pdf = $('#share-pdf');
  png.disabled = pdf.disabled = true;
  $('#export-status').textContent = '파일을 만드는 중…';
  $('#export-dialog').showModal();
  try {
    const list = [];
    for (let i = 0; i < pages.length; i++) {
      list.push(pageData(text, pages, i, (await db.get('pages', pageId(text.id, i)))?.strokes || []));
    }
    const name = text.title.replace(/[\\/:*?"<>|]/g, '_');
    const image = await pngFile(list[index], `${name}-${index + 1}`);
    png.onclick = () => shareOrDownload(image);
    png.disabled = false;
    const book = await pdfFile(list, name);
    pdf.onclick = () => shareOrDownload(book);
    pdf.disabled = false;
    $('#export-status').textContent = '저장할 형식을 선택하세요.';
  } catch (e) {
    $('#export-status').textContent = `내보내기에 실패했습니다: ${e.message}`;
  }
}

let backupFile = null;
function resetBackup() {
  backupFile = null;
  $('#backup').textContent = '백업 파일 만들기';
}

async function backup() {
  const button = $('#backup');
  if (backupFile) {
    await shareOrDownload(backupFile);
    resetBackup();
    return;
  }
  await saving;
  const data = {};
  for (const name of STORES) data[name] = await db.all(name);
  backupFile = new File([makeBackup(data)], `copie-backup-${dateKey(new Date())}.json`, { type: 'application/json' });
  button.textContent = '백업 파일 저장하기';
}

async function restoreFrom(file) {
  try {
    await db.restore(parseBackup(await file.text()));
    current = null;
    await renderLibrary();
    toast('복원했습니다. 같은 항목은 백업 내용으로 바뀝니다.');
  } catch (e) { toast(e.message); }
}

document.querySelectorAll('nav button').forEach(b => (b.onclick = () => show(b.dataset.view)));

function setTool(tool) {
  surface.state.tool = tool;
  $('#tool-pen').setAttribute('aria-pressed', tool === 'pen');
  $('#tool-eraser').setAttribute('aria-pressed', tool === 'eraser');
}
$('#tool-pen').onclick = () => setTool('pen');
$('#tool-eraser').onclick = () => setTool('eraser');
$('#width').onchange = e => (surface.state.width = Number(e.target.value));
$('#color').oninput = e => (surface.state.color = e.target.value);
$('#undo').onclick = () => surface.undo();
$('#redo').onclick = () => surface.redo();
$('#finger').onclick = e => {
  surface.state.finger = !surface.state.finger;
  e.target.setAttribute('aria-pressed', surface.state.finger);
  $('#ink').classList.toggle('finger', surface.state.finger);
};
$('#prev').onclick = () => turn(-1);
$('#next').onclick = () => turn(1);
$('#export').onclick = openExport;
$('#toggle-side').onclick = e => {
  const side = $('#side');
  side.hidden = !side.hidden;
  e.target.setAttribute('aria-pressed', !side.hidden);
};
$('#play-page').onclick = () => say(current.pages[current.index].map(r => r.text));
$('#stop').onclick = stop;
$('#show-tr').onchange = renderSentences;
$('#backup').onclick = backup;
$('#restore').onchange = async e => {
  if (e.target.files[0]) await restoreFrom(e.target.files[0]);
  e.target.value = '';
};
$('#add-form').onsubmit = async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  if (!data.title.trim() || !paginate(data.body, '').length) return toast('제목과 원문을 입력하세요.');
  await db.put('texts', { ...data, title: data.title.trim(), id: `u-${Date.now()}` });
  e.target.reset();
  await renderLibrary();
  toast('추가했습니다.');
};

$('#install-hint').hidden = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
pullToRefresh({
  containers: [$('#library'), $('#vocab'), $('.scroller')],
  indicator: $('#pull'),
  // 필기 중이거나, 손가락 쓰기 중이거나, 입력 중인 내용이 있으면 새로고침하지 않는다.
  blocked: () => surface.isDrawing() || surface.state.finger || !!document.querySelector('dialog[open]') ||
    [...$('#add-form').elements].some(f => f.value),
  async beforeReload() {
    await saving;
    sessionStorage.setItem('view', document.querySelector('.view:not([hidden])').id);
  },
});

// 새로고침한 경우에는 보던 화면으로 돌아간다.
const lastView = sessionStorage.getItem('view');
sessionStorage.removeItem('view');
show(lastView || 'library');
