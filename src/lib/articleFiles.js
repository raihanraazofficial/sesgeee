// Makes the PDF and the ZIP of an article in the visitor's own browser. Loaded only when somebody asks for one.
import { jsPDF } from 'jspdf';
import { strToU8, zipSync } from 'fflate';
import { CONTACT_EMAIL, resized } from './utils';

const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\u200D\uFE0F\u20E3]/gu;
const clean = (text) => String(text || '').replace(EMOJI, (c) => (/[©®™]/.test(c) ? c : '')).replace(/[\u00A0\u2000-\u200B\u202F]/g, ' ').replace(/[\u2010\u2011\u2212]/g, '-');
/** The letters the PDF's own font has. An article with others (Bangla, mathematics) is printed by the browser instead. */
const KNOWN = /^[\t\n\r\x20-\x7E\xA0-\xFF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;
export const canWrite = (item, html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return !doc.querySelector('pre, table, .katex, .ql-formula') && KNOWN.test(clean(`${item.title}${item.excerpt}${item.author}${doc.body.textContent}`));
};
export const fileName = (item) => `SESG-${(item.title || 'article').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '')}`;

/** Any photo as a JPEG, so it opens on every computer. Null when its website does not let us read it. */
const pictures = new Map();
const picture = (src, background = '#fff') => {
  if (!pictures.has(src)) pictures.set(src, (async () => {
    const full = new URL(src, window.location.origin).href, sources = [...new Set([full, resized(src, 1200)])];
    for (const source of sources) {
      try {
        const response = await fetch(source);
        if (!response.ok) continue;
        const bitmap = await createImageBitmap(await response.blob());
        const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
        const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
        const context = canvas.getContext('2d');
        context.fillStyle = background; context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.88));
        return { data: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
      } catch { /* try the next address */ }
    }
    return null;
  })());
  return pictures.get(src);
};

const NAVY = [11, 18, 51], BLUE = [43, 60, 150], TEXT = [55, 65, 81], GREY = [107, 114, 128], SUN = [255, 205, 52];
const LEFT = 18, WIDTH = 174, BOTTOM = 277;

export async function makePdf({ item, html, cover, photos, date, url }) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  let y = 16;
  const room = (height) => { if (y + height > BOTTOM) { pdf.addPage(); y = 20; } };
  const hexagon = (x, top, w, h, colour) => { pdf.setFillColor(...colour); pdf.lines([[w / 2, 0], [w / 4, h / 2], [-w / 4, h / 2], [-w / 2, 0], [-w / 4, -h / 2]], x + w / 4, top, [1, 1], 'F', true); };

  /** Writes runs of { text, bold, italic, link } and breaks the lines by itself. */
  const write = (runs, { size = 10.5, colour = TEXT, x = LEFT, width = WIDTH, gap = 3, line = 1.5, mark } = {}) => {
    const height = (size * line * 25.4) / 72;
    const style = (r) => { pdf.setFont('helvetica', r.bold ? (r.italic ? 'bolditalic' : 'bold') : r.italic ? 'italic' : 'normal'); pdf.setFontSize(size); };
    const lines = [[]];
    let used = 0;
    runs.forEach((run) => clean(run.text).split(/(\s+)/).forEach((word) => {
      if (!word) return;
      const space = /^\s+$/.test(word);
      if (word.includes('\n') && run.newline) { lines.push([]); used = 0; return; }
      if (space && !used) return;
      style(run);
      let rest = space ? ' ' : word;
      while (rest) {
        let part = rest;
        while (part.length > 1 && pdf.getTextWidth(part) > width) part = part.slice(0, -1);
        const w = pdf.getTextWidth(part);
        if (used + w > width && used) { lines.push([]); used = 0; if (space) return; }
        lines.at(-1).push({ ...run, text: part, at: used, w });
        used += w;
        rest = rest.slice(part.length);
      }
    }));
    const full = lines.filter((l) => l.length);
    if (!full.length) return;
    room(height * Math.min(full.length, 2));
    mark?.(); // the bullet, once it is certain on which page the text starts
    full.forEach((words) => {
      room(height);
      words.forEach((w) => { style(w); pdf.setTextColor(...(w.link ? BLUE : colour)); pdf.text(w.text, x + w.at, y + height * 0.72); if (w.link) pdf.link(x + w.at, y, w.w, height, { url: w.link }); });
      y += height;
    });
    y += gap;
  };
  const runsOf = (node, style = {}) => [...node.childNodes].flatMap((n) => {
    if (n.nodeType === 3) return [{ ...style, text: n.data.replace(/\s+/g, ' ') }];
    if (n.nodeType !== 1 || ['UL', 'OL', 'IMG', 'IFRAME', 'VIDEO', 'BUTTON'].includes(n.tagName)) return [];
    if (n.tagName === 'BR') return [{ text: '\n', newline: true }];
    return runsOf(n, { ...style, ...(/^(STRONG|B)$/.test(n.tagName) && { bold: true }), ...(/^(EM|I)$/.test(n.tagName) && { italic: true }), ...(n.tagName === 'A' && /^(https?:|mailto:)/.test(n.getAttribute('href') || '') && { link: n.href }) });
  });
  const place = async (src, { tallest = 82, width = WIDTH, x = LEFT, top } = {}) => {
    const p = await picture(src);
    if (!p) return 0;
    // Rather a somewhat smaller photo than a page that ends half empty
    const left = BOTTOM - y - 12, most = top === undefined && left >= 52 ? Math.min(tallest, left) : tallest;
    const scale = Math.min(width / p.width, most / p.height), w = p.width * scale, h = p.height * scale;
    if (top === undefined) room(h + 12); // with its caption
    pdf.addImage(p.data, 'JPEG', x + (width - w) / 2, top ?? y, w, h, src.slice(0, 40) + src.length, 'FAST');
    if (top === undefined) y += h + 5;
    return h;
  };

  // Letterhead
  const [bracu, bsrm, sesg] = await Promise.all([picture('/bracu-logo.png'), picture('/bsrm-logo.png'), picture('/logo512.png')]);
  const logo = (p, x, h) => { if (p) pdf.addImage(p.data, 'JPEG', x, y + (15 - h) / 2, (p.width / p.height) * h, h); };
  logo(bracu, LEFT, 15);
  pdf.setTextColor(...NAVY); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9.5);
  const name = ['Sustainable Energy and', 'Smart Grid Research Group'], nameAt = LEFT + WIDTH - Math.max(...name.map((l) => pdf.getTextWidth(l)));
  pdf.text(name[0], nameAt, y + 6.8); pdf.text(name[1], nameAt, y + 11);
  logo(sesg, nameAt - 15, 13);
  // In the middle of the space between the other two
  if (bracu && bsrm) logo(bsrm, (LEFT + (bracu.width / bracu.height) * 15 + nameAt - 15 - (bsrm.width / bsrm.height) * 11) / 2, 11);
  y += 18; pdf.setFillColor(...BLUE); pdf.rect(LEFT, y, WIDTH, 0.7, 'F'); pdf.setFillColor(...SUN); pdf.rect(LEFT, y, 30, 0.7, 'F'); y += 7;

  write([{ text: item.title, bold: true }], { size: 19, colour: NAVY, line: 1.22, gap: 2 });
  write([{ text: [item.author && `By ${item.author}`, date].filter(Boolean).join('   |   ') }], { size: 9.5, colour: GREY, gap: 5 });
  if (cover) await place(cover, { tallest: 96 });
  if (item.excerpt) write([{ text: item.excerpt, bold: true }], { size: 11.5, colour: BLUE, gap: 4 });

  const block = async (node) => {
    if (node.nodeType === 3) { if (node.data.trim()) write([{ text: node.data }]); return; }
    if (node.nodeType !== 1 || node.matches('iframe, video, button, script, style')) return;
    if (node.tagName === 'IMG') { await place(node.getAttribute('src')); return; }
    if (/^H[1-6]$/.test(node.tagName)) {
      const big = /^H[12]$/.test(node.tagName);
      if (!clean(node.textContent).trim()) return;
      y += big ? 4 : 2; room(24);
      if (big) hexagon(LEFT, y + 2, 4.2, 3.7, SUN);
      write([{ text: node.textContent.trim(), bold: true }], { size: big ? 14.5 : 12, colour: big ? NAVY : BLUE, x: big ? LEFT + 6.5 : LEFT, width: WIDTH - 7, line: 1.3, gap: 2.5 });
      return;
    }
    if (/^(UL|OL)$/.test(node.tagName)) {
      let n = 0;
      for (const li of node.children) {
        n += 1;
        const number = `${n}.`;
        const mark = () => { if (node.tagName === 'OL') { pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10.5); pdf.setTextColor(...BLUE); pdf.text(number, LEFT + 1, y + 4); } else hexagon(LEFT + 1.5, y + 1.7, 2.6, 2.3, BLUE); };
        write(runsOf(li), { x: LEFT + 7.5, width: WIDTH - 7.5, gap: 1.4, mark });
        for (const inner of li.querySelectorAll(':scope > img, :scope > ul, :scope > ol')) await block(inner);
      }
      y += 2; return;
    }
    if (node.querySelector('p, h1, h2, h3, h4, ul, ol, div, blockquote')) { for (const child of [...node.childNodes]) await block(child); return; }
    const caption = node.children.length === 1 && node.firstElementChild.tagName === 'EM' && node.firstElementChild.textContent === node.textContent;
    write(runsOf(node), caption ? { size: 9, colour: GREY, gap: 5 } : {});
    for (const img of node.querySelectorAll('img')) await block(img);
  };
  for (const node of [...new DOMParser().parseFromString(html, 'text/html').body.childNodes]) await block(node);

  if (photos.length) {
    y += 4; room(70); hexagon(LEFT, y + 2, 4.2, 3.7, SUN);
    write([{ text: 'Photos', bold: true }], { size: 14.5, colour: NAVY, x: LEFT + 6.5, line: 1.3 });
    const half = (WIDTH - 6) / 2;
    for (let i = 0; i < photos.length; i += 2) {
      room(66);
      const heights = [];
      for (const [n, p] of photos.slice(i, i + 2).entries()) heights.push(await place(p.src, { tallest: 62, width: half, x: LEFT + n * (half + 6), top: y }));
      y += Math.max(...heights) + 6;
    }
  }
  const pages = pdf.getNumberOfPages();
  for (let n = 1; n <= pages; n += 1) {
    pdf.setPage(n); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(...GREY);
    pdf.setDrawColor(209, 213, 219); pdf.setLineWidth(0.2); pdf.line(LEFT, 284, LEFT + WIDTH, 284);
    pdf.textWithLink(url.replace(/^https?:\/\//, ''), LEFT, 289, { url }); pdf.text(CONTACT_EMAIL, 105, 289, { align: 'center' }); pdf.text(`Page ${n} of ${pages}`, LEFT + WIDTH, 289, { align: 'right' });
  }
  pdf.setProperties({ title: item.title, author: item.author || 'SESG', subject: 'Sustainable Energy and Smart Grid Research Group, BRAC University' });
  return new Uint8Array(pdf.output('arraybuffer'));
}

/** The photos as JPEG files, with the article beside them. */
export async function makeZip({ name, pdf, text, photos }) {
  const files = pdf ? { [`${name}.pdf`]: pdf } : { [`${name}.txt`]: strToU8(text) };
  const loaded = await Promise.all(photos.map((p) => picture(p.src)));
  loaded.forEach((p, i) => { if (p) files[`photos/${String(i + 1).padStart(2, '0')}${photos[i].alt ? `-${photos[i].alt.replace(/[^a-z0-9]+/gi, '-').slice(0, 50).replace(/^-|-$/g, '')}` : ''}.jpg`] = p.data; });
  return { data: zipSync(files, { level: 0 }), missing: loaded.filter((p) => !p).length };
}
