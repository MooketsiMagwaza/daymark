// Takes a canvas out of Daymark: SVG, PNG, or PDF. The PDF writer comes from Pathfinder Draw.
import { boundsOf, boundsOfAll, overlaps } from './geometry.js';
import { defs, drawAll } from './render.js';

const encoder = new TextEncoder();
// One picture on each page and nothing else, so no library is needed.
export function buildPdf(pages, title = 'Canvas') {
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = data => { const bytes = typeof data === 'string' ? encoder.encode(data) : data; chunks.push(bytes); length += bytes.length; };
  const object = (number, body, stream) => { offsets[number] = length; push(`${number} 0 obj\n${body}`); if (stream) { push('\nstream\n'); push(stream); push('\nendstream'); } push('\nendobj\n'); };
  push('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  object(3, `<< /Title (${String(title).replace(/[^\x20-\x7e]|[()\\]/g, ' ')}) /Producer (Daymark) >>`);
  pages.forEach(({ jpeg, px, pt: [w, h] }, i) => {
    const at = 4 + i * 3;
    const content = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} 0 0 cm /Im0 Do Q`;
    object(at, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w.toFixed(2)} ${h.toFixed(2)}] /Resources << /XObject << /Im0 ${at + 2} 0 R >> >> /Contents ${at + 1} 0 R >>`);
    object(at + 1, `<< /Length ${content.length} >>`, encoder.encode(content));
    object(at + 2, `<< /Type /XObject /Subtype /Image /Width ${px[0]} /Height ${px[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  });
  const xref = length;
  push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) { out.set(chunk, at); at += chunk.length; }
  return out;
}

let font;
const typeface = () => font ||= fetch(`${document.body.dataset.base || '/'}fonts/figtree.woff2`).then(answer => answer.arrayBuffer()).then(buffer => { let text = ''; const bytes = new Uint8Array(buffer); for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(text); }).catch(() => '');

// A file on its own: the colours are written out and the typeface goes along.
export async function toSvg(db, items, { box, background = '' } = {}) {
  const area = box || (() => { const all = boundsOfAll(items); return { x: all.x - 32, y: all.y - 32, w: all.w + 64, h: all.h + 64 }; })();
  const colours = getComputedStyle(document.documentElement);
  const data = await typeface();
  const body = `${defs}${background ? `<rect x="${area.x}" y="${area.y}" width="${area.w}" height="${area.h}" fill="${background}"/>` : ''}${drawAll(items.filter(item => overlaps(boundsOf(item), area)), { db, live: false })}`;
  return { ...area, text: `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(area.w)}" height="${Math.ceil(area.h)}" viewBox="${area.x} ${area.y} ${area.w} ${area.h}" font-family="Figtree, system-ui, sans-serif"><style>${data ? `@font-face{font-family:Figtree;src:url(data:font/woff2;base64,${data}) format("woff2");font-weight:300 900}` : ''}</style>${body}</svg>`.replace(/var\((--[\w-]+)\)/g, (whole, name) => colours.getPropertyValue(name).trim() || 'none') };
}
async function toPixels(svg, scale) {
  const picture = new Image();
  picture.src = URL.createObjectURL(new Blob([svg.text], { type: 'image/svg+xml' }));
  try { await picture.decode(); } finally { setTimeout(() => URL.revokeObjectURL(picture.src), 1000); }
  const canvas = document.createElement('canvas');
  // Browsers refuse a canvas past a certain size, so a very large drawing comes out a little softer.
  const fit = Math.min(scale, 8000 / svg.w, 8000 / svg.h);
  Object.assign(canvas, { width: Math.ceil(svg.w * fit), height: Math.ceil(svg.h * fit) });
  canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
}
const blobOf = (canvas, type, quality) => new Promise(done => canvas.toBlob(done, type, quality));
export async function toPng(db, items, options) { return blobOf(await toPixels(await toSvg(db, items, options), 2), 'image/png'); }
// Each frame is a page. A canvas without frames is one page.
export async function toPdf(db, items, title) {
  const frames = items.filter(item => item.kind === 'frame' && !item.hidden);
  const white = getComputedStyle(document.documentElement).getPropertyValue('--paint-white').trim();
  const pages = [];
  for (const frame of frames.length ? frames : [null]) {
    const svg = await toSvg(db, items, { box: frame && { x: frame.x, y: frame.y, w: frame.w, h: frame.h }, background: white });
    const canvas = await toPixels(svg, 2);
    pages.push({ jpeg: new Uint8Array(await (await blobOf(canvas, 'image/jpeg', .92)).arrayBuffer()), px: [canvas.width, canvas.height], pt: [svg.w * .75, svg.h * .75] });
  }
  return new Blob([buildPdf(pages, title)], { type: 'application/pdf' });
}
export function download(blob, name) {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
