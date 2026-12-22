// JPEG 이미지를 한 장씩 담는 최소 PDF. 글자를 이미지로 넣으므로 폰트 임베딩이 필요 없다.
const WIDTH = 595;

export function buildPdf(images) {
  if (!images.length) throw new Error('내보낼 페이지가 없습니다.');
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let size = 0;
  const write = x => { const b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); size += b.length; };
  const obj = (id, ...parts) => { offsets[id] = size; write(`${id} 0 obj\n`); parts.forEach(write); write('\nendobj\n'); };

  write('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  images.forEach(({ jpeg, width, height }, i) => {
    const page = 3 + i * 3, content = page + 1, image = page + 2;
    const h = +(WIDTH * height / width).toFixed(2);
    const draw = `q ${WIDTH} 0 0 ${h} 0 0 cm /Im Do Q`;
    obj(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${h}] /Resources << /XObject << /Im ${image} 0 R >> >> /Contents ${content} 0 R >>`);
    obj(content, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    obj(image, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream');
  });
  const xref = size, count = offsets.length;
  write(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++) write(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  write(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}
