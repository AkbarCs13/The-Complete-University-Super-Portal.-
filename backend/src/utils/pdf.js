/**
 * Minimal dependency-free PDF generator (PDF 1.4).
 *
 * Produces a genuine, spec-valid PDF readable by any PDF viewer — it is NOT
 * JSON renamed to ".pdf". Text is laid out on Helvetica with auto pagination.
 *
 * All content is sanitised to Latin-1 so the byte stream is always valid.
 */

const latin1Safe = (value) =>
  String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .split('')
    .map((ch) => (/[\x00-\xff]/.test(ch) ? ch : '?'))
    .join('');

const esc = (value) => latin1Safe(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 44;

class Cursor {
  constructor() {
    this.pages = [];
    this.current = [];
    this.y = PAGE_H - MARGIN;
    this.page = 1;
  }

  ensure(needed) {
    if (this.y - needed < MARGIN) {
      this.pages.push(this.current);
      this.current = [];
      this.y = PAGE_H - MARGIN;
      this.page += 1;
    }
  }

  text(value, { size = 11, bold = false, gap = 15, center = false, max = PAGE_W - MARGIN * 2 } = {}) {
    const lines = String(value ?? '').split('\n');
    for (const line of lines) {
      this.ensure(size + 4);
      const font = bold ? 'Helvetica-Bold' : 'Helvetica';
      // Use two font resources so bold and regular can be mixed per document.
      const x = center ? MARGIN + Math.max(0, (max - line.length * size * 0.5) / 2) : MARGIN;
      this.current.push(`BT /${font === 'Helvetica-Bold' ? 'F2' : 'F1'} ${size} Tf 0 0 0 rg ${x.toFixed(1)} ${this.y} Td (${esc(line)}) Tj ET`);
      this.y -= gap;
    }
  }

  row(left, right, { gap = 14 } = {}) {
    this.ensure(14);
    this.current.push(`BT /F1 10 Tf 0 0 0 rg ${MARGIN} ${this.y} Td (${esc(left)}) Tj ET`);
    this.current.push(`BT /F1 10 Tf 0 0 0 rg 320 ${this.y} Td (${esc(right)}) Tj ET`);
    this.y -= gap;
  }

  line({ gap = 14 } = {}) {
    this.ensure(14);
    this.current.push(`0.8 0.8 0.8 RG 0.8 0.8 0.8 rg`);
    this.current.push(`${MARGIN} ${this.y - 1} m ${PAGE_W - MARGIN} ${this.y - 1} l S`);
    this.current.push('0 0 0 rg');
    this.y -= gap;
  }

  table(headers, rows, { widths = null } = {}) {
    const cols = headers.length;
    const w = widths || Array(cols).fill((PAGE_W - MARGIN * 2) / cols);
    this.ensure(18);
    // Header fill
    this.current.push(`0.94 0.94 0.94 rg ${MARGIN} ${this.y - 12} ${PAGE_W - MARGIN * 2} 14 re f`);
    this.current.push('0 0 0 rg');
    let x = MARGIN;
    headers.forEach((h, i) => {
      this.current.push(`BT /F1 9 Tf 0 0 0 rg ${x + 3} ${this.y - 10} Td (${esc(h)}) Tj ET`);
      x += w[i];
    });
    this.y -= 18;
    rows.forEach((row) => {
      this.ensure(14);
      x = MARGIN;
      row.forEach((cell, i) => {
        this.current.push(`BT /F1 9 Tf 0 0 0 rg ${x + 3} ${this.y - 10} Td (${esc(cell)}) Tj ET`);
        x += w[i];
      });
      this.y -= 14;
      this.line({ gap: 10 });
    });
  }

  get contentStreams() {
    return this.pages.length ? [...this.pages, this.current] : [this.current];
  }
}

/**
 * Build a valid PDF byte buffer from a structured document.
 */
export function makePdf({ title, subtitle, meta = [], sections = [], footer = null }) {
  const c = new Cursor();

  c.text(title, { size: 18, bold: true, gap: 22, center: true });
  if (subtitle) c.text(subtitle, { size: 12, gap: 14, center: true });
  c.line({ gap: 16 });

  meta.forEach(([k, v]) => c.row(k, v));
  if (meta.length) c.line();

  for (const section of sections) {
    if (section.heading) c.text(section.heading, { size: 13, bold: true, gap: 14 });
    if (section.line) c.line();
    if (section.table) c.table(section.table.headers, section.table.rows, { widths: section.table.widths });
    if (section.text) c.text(section.text, { gap: 12 });
  }

  if (footer) {
    c.line();
    c.text(footer, { size: 9, gap: 12, center: true });
  }

  return serialize(c.contentStreams);
}

function serialize(streams) {
  const objects = {};
  const offsets = {};
  let num = 1;

  objects[num++] = '<< /Type /Catalog /Pages 2 0 R >>';

  const kids = [];
  const perPage = 3;
  const pageStart = num + 1;
  streams.forEach((_, i) => kids.push(`${pageStart + i * perPage} 0 R`));
  objects[num++] = `<< /Type /Pages /Kids [ ${kids.join(' ')} ] /Count ${streams.length} >>`;

  streams.forEach((stream) => {
    const pageObjNum = num;
    const fontObjNum = num + 1;
    const contentObjNum = num + 2;
    objects[pageObjNum] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
      `/Resources << /Font << /F1 ${fontObjNum} 0 R /F2 ${fontObjNum + 1} 0 R >> >> /Contents ${contentObjNum} 0 R >>`;
    // Two font resources (regular + bold).
    objects[fontObjNum] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
    objects[fontObjNum + 1] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>';
    const content = stream.join('\n');
    objects[contentObjNum] = `<< /Length ${Buffer.byteLength(content, 'utf8')} >>\nstream\n${content}\nendstream`;
    num += 3;
  });

  let body = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  for (let i = 1; i <= num - 1; i++) {
    offsets[i] = Buffer.byteLength(body, 'utf8');
    body += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xrefStart = Buffer.byteLength(body, 'utf8');
  body += `xref\n0 ${num}\n0000000000 65535 f \n`;
  for (let i = 1; i <= num - 1; i++) {
    body += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${num} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(body, 'utf8');
}
