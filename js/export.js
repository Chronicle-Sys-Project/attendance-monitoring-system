// ============ EXPORT THE TASK ASSIGNMENT SHEET (PDF / PNG / JPEG) ============
// The sheet is drawn on a canvas (a blank picture), then saved as a file.

const PAGE_W = 612, PAGE_H = 792;          // letter size, portrait
const MARGIN = 28, SCALE = 2.5;            // SCALE makes the picture sharp
let COLUMNS = [];                          // [title, width], worked out for each export
let TABLE_W = 0;
const LINE = 12;                           // height of one line of text

const font = (ctx, style = '', size = 9.5) => ctx.font = `${style} ${size}px "Times New Roman", serif`;

// Splits text into lines that fit inside the width.
function wrap(ctx, text, width) {
  const lines = [];
  let line = '';
  for (let word of String(text).split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (ctx.measureText(longer).width <= width) { line = longer; continue; }
    if (line) lines.push(line);
    while (ctx.measureText(word).width > width && word.length > 1) {   // one very long word
      let cut = word.length - 1;
      while (cut > 1 && ctx.measureText(word.slice(0, cut)).width > width) cut--;
      lines.push(word.slice(0, cut));
      word = word.slice(cut);
    }
    line = word;
  }
  lines.push(line);
  return lines;
}

// Turns a cell's text into a list of lines, each with its own style.
function cellLines(ctx, parts, width) {
  return parts.flatMap(({ text, style = '', color = '#000', align = 'center', indent = 0 }) => {
    font(ctx, style);
    return wrap(ctx, text, width - 10 - indent).map((line, i) =>
      ({ text: line, style, color, align, indent, bullet: indent > 0 && i === 0 }));
  });
}

// Name and Duty are only as wide as their longest text (long ones wrap).
function fitColumns(ctx, rows, headings) {
  const widest = (texts, style) => {
    font(ctx, style);
    return Math.max(0, ...texts.map(text => ctx.measureText(text).width));
  };
  const clamp = (width, min, max) => Math.ceil(Math.min(max, Math.max(min, width + 24)));
  COLUMNS = [
    ['Name', clamp(widest(rows.map(r => fullName(r.person)), ''), 80, 160)],
    ['ID Picture', 116],
    ['Duty', clamp(widest(rows.map(r => r.duty.role ?? ''), 'bold'), 80, 170)],
    ['Signature', 110],
  ];
  TABLE_W = COLUMNS.reduce((sum, column) => sum + column[1], 0);
  // The event title and date must still fit: give any extra space to Signature.
  const extra = Math.min(PAGE_W - MARGIN * 2, Math.ceil(widest(headings, 'bold') + 24)) - TABLE_W;
  if (extra > 0) {
    COLUMNS[3][1] += extra;
    TABLE_W += extra;
  }
}

const fullName = (person) => person.lastName ? `${person.lastName}, ${person.firstName}` : person.name;

// What goes in each column for one assigned member.
function rowCells(ctx, person, duty) {
  return [[{ text: fullName(person) }], [], [{ text: duty.role ?? '', style: 'bold' }], []]
    .map((parts, i) => cellLines(ctx, parts, COLUMNS[i][1]));
}

function loadImage(source) {
  return new Promise(resolve => {
    if (!source) return resolve(null);
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = source;
  });
}

function box(ctx, x, y, w, h, fill) {
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
  ctx.strokeRect(x, y, w, h);
}

function centered(ctx, text, y, style, size = 10) {
  font(ctx, style, size);
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.fillText(text, PAGE_W / 2, y, PAGE_W - MARGIN * 2 - 10);   // squeezes very long text
}

function drawLines(ctx, lines, x, y, width) {
  lines.forEach((line, i) => {
    const top = y + 12 + i * LINE;
    font(ctx, line.style);
    ctx.fillStyle = line.color;
    ctx.textAlign = line.align;
    if (line.bullet) ctx.fillText('-', x + 9, top);
    ctx.fillText(line.text, line.align === 'center' ? x + width / 2 : x + 5 + line.indent, top);
  });
}

// '13:05' -> '1:05PM'
function clockLabel(time) {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${String(minute).padStart(2, '0')}${hour < 12 ? 'AM' : 'PM'}`;
}

// Returns one canvas for each page.
async function drawSheet(activity, rows) {
  const measure = document.createElement('canvas').getContext('2d');
  const date = new Date(`${activity.date}T00:00`);
  const when = `${showDate(activity.date)} | `
    + `${date.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase()} | `
    + clockLabel(activity.late || '00:00')
    + (activity.venue ? ` @ ${activity.venue}` : '');

  const times = [['CALL TIME', activity.callTime], ['ALL-IN', activity.allIn]]
    .filter(([, time]) => time).map(([label, time]) => `${label}: ${clockLabel(time)}`).join(' | ');
  const headings = [activity.title, when, ...(times ? [times] : [])];
  const headingHeight = 87 + (times ? 20 : 0);
  fitColumns(measure, rows, headings);
  const prepared = [];
  for (const { person, duty } of rows) {
    const cells = rowCells(measure, person, duty);
    const photo = await loadImage(person.photo);
    const textHeight = Math.max(...cells.map(lines => lines.length * LINE));
    prepared.push({ cells, photo, height: Math.max(115, textHeight + 10) });
  }

  // Decide which rows go on which page.
  const pages = [[]];
  let used = MARGIN + headingHeight;                  // headings on the first page
  for (const row of prepared) {
    if (used + row.height > PAGE_H - MARGIN && pages.at(-1).length) { pages.push([]); used = MARGIN; }
    pages.at(-1).push(row);
    used += row.height;
  }

  return pages.map((pageRows, pageNumber) => {
    let y = MARGIN;
    const left = (PAGE_W - TABLE_W) / 2;       // keeps the table centered
    const height = Math.max(PAGE_H, pageRows.reduce((sum, r) => sum + r.height, 0) + MARGIN * 2 + (pageNumber ? 0 : headingHeight));
    const canvas = Object.assign(document.createElement('canvas'), { width: PAGE_W * SCALE, height: height * SCALE });
    const ctx = canvas.getContext('2d');
    ctx.scale(SCALE, SCALE);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, PAGE_W, height);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 0.8;

    if (pageNumber === 0) {
      centered(ctx, 'SPECIAL TASK FORCE-NEW ERA UNIVERSITY', y + 8, 'bold');
      centered(ctx, 'Applied Education in Various Media', y + 20, 'bold');
      y += 28;
      for (const text of [...headings, null]) {
        const h = text === null ? 19 : 20;
        if (text !== null) {
          box(ctx, left, y, TABLE_W, h, '#ccc');
          centered(ctx, text, y + 13, 'bold');
        } else {
          let x = left;
          for (const [title, w] of COLUMNS) {
            box(ctx, x, y, w, h, '#ccc');
            font(ctx, 'bold');
            ctx.fillStyle = '#000';
            ctx.textAlign = 'center';
            ctx.fillText(title, x + w / 2, y + 13);
            x += w;
          }
        }
        y += h;
      }
    }

    for (const row of pageRows) {
      let x = left;
      COLUMNS.forEach(([, w], i) => {
        box(ctx, x, y, w, row.height);
        drawLines(ctx, row.cells[i], x, y, w);
        if (i === 1 && row.photo) ctx.drawImage(row.photo, x + (w - 100) / 2, y + (row.height - 100) / 2, 100, 100);
        x += w;
      });
      y += row.height;
    }
    return canvas;
  });
}

// Builds a PDF file that holds one JPEG picture per page.
function makePdf(canvases) {
  const chunks = [], offsets = [];
  let length = 0;
  const add = (data) => {
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id, head, stream) => {
    offsets[id] = length;
    add(`${id} 0 obj\n${head}\n`);
    if (stream) { add('stream\n'); add(stream); add('\nendstream\n'); }
    add('endobj\n');
  };
  add('%PDF-1.4\n');
  const pageIds = canvases.map((_, i) => 3 + i * 3);
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${canvases.length} /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] >>`);
  canvases.forEach((canvas, i) => {
    const page = pageIds[i], w = canvas.width / SCALE, h = canvas.height / SCALE;
    const jpeg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]), c => c.charCodeAt(0));
    const draw = `q ${w} 0 0 ${h} 0 0 cm /Im Do Q`;
    object(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im ${page + 2} 0 R >> >> /Contents ${page + 1} 0 R >>`);
    object(page + 1, `<< /Length ${draw.length} >>`, draw);
    object(page + 2, `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  });
  const table = length;
  add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (let id = 1; id < offsets.length; id++) add(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`);
  return new Blob(chunks, { type: 'application/pdf' });
}

function saveBlob(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// format is 'pdf', 'png' or 'jpeg'.
async function exportSheet(activity, rows, format) {
  const pages = await drawSheet(activity, rows);
  const name = `task-assignment-${showDate(activity.date)}-${activity.title.replace(/[^\p{L}\p{N}]+/gu, '-')}`;
  if (format === 'pdf') return saveBlob(makePdf(pages), `${name}.pdf`);
  // Pictures: join all pages into one tall image.
  const whole = Object.assign(document.createElement('canvas'), {
    width: pages[0].width, height: pages.reduce((sum, page) => sum + page.height, 0),
  });
  const ctx = whole.getContext('2d');
  let y = 0;
  for (const page of pages) { ctx.drawImage(page, 0, y); y += page.height; }
  whole.toBlob(blob => saveBlob(blob, `${name}.${format === 'jpeg' ? 'jpg' : 'png'}`), `image/${format}`, 0.92);
}