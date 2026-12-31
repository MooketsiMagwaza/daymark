// Turns the project's Markdown into docs pages at build time.
import { posix } from 'node:path';
import { getCollection } from 'astro:content';
import { docsPages } from './docs-nav.js';

const pictures = import.meta.glob(['../docs/guide/images/*.webp', '../docs/images/*.svg'], { query: '?url&no-inline', import: 'default', eager: true });
const drawings = import.meta.glob('../docs/images/*.svg', { query: '?raw', import: 'default', eager: true });
const plain = html => html.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#(?:39|x27);/g, '’').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// Links between documents become links between pages. A file that has no page here is shown as its name.
function link(html, file, base) {
  return html
    .replace(/<a href="(?!https?:|#|mailto:)([^"#]*)(#[^"]*)?">([\s\S]*?)<\/a>/g, (whole, path, hash = '', label) => {
      const target = posix.normalize(posix.join(posix.dirname(file), decodeURIComponent(path)));
      if (/^public\/assets\/film\/[\w-]+\.(mp4|vtt)$/.test(target)) {
        return `<a href="${base}${target.slice('public/'.length)}${hash}">${label}</a>`;
      }
      const page = docsPages.find(item => item.file === target);
      return page ? `<a href="${base}docs/${page.slug}/${hash}">${label}</a>` : target === 'docs/README.md' ? `<a href="${base}docs/">${label}</a>` : `<span title="${target}">${label}</span>`;
    })
    .replace(/<img [^>]*>/g, image => {
      const name = image.match(/images\/([\w-]+\.(?:webp|svg))/)?.[1];
      const alt = image.match(/alt=(?:"([^"]*)"|&quot;(.*?)&quot;)/)?.[1] ?? image.match(/alt(?:&quot;|"):(?:&quot;|")(.*?)(?:&quot;|")/)?.[1] ?? '';
      const source = Object.entries(pictures).find(([path]) => path.endsWith(`/${name}`))?.[1];
      if (!source) throw new Error(`${file}: no picture for ${image}`);
      const height = Object.entries(drawings).find(([path]) => path.endsWith(`/${name}`))?.[1].match(/height="(\d+)"/)[1] || 675;
      return `<img src="${source}" alt="${alt}" width="1080" height="${height}" loading="lazy">`;
    })
    .replace(/<table>/g, '<div class="docs-table"><table class="table">').replace(/<\/table>/g, '</table></div>');
}

export async function readDocs(base) {
  const entries = new Map((await getCollection('docs')).map(entry => [entry.id, entry]));
  return docsPages.map((page, index) => {
    const entry = entries.get(page.file);
    if (!entry) throw new Error(`${page.file} is in src/docs-nav.js but does not exist`);
    const html = link(entry.rendered.html, page.file, base).replace(/<h1[^>]*>[\s\S]*?<\/h1>/, '');
    const headings = entry.rendered.metadata.headings.filter(heading => heading.depth === 2 || heading.depth === 3);
    // One search entry for each section, so a result opens where the words are.
    const sections = html.split(/(?=<h[23] id=")/).map(part => ({ hash: part.match(/^<h[23] id="([^"]+)"/)?.[1] || '', title: plain(part.match(/^<h[23][^>]*>([\s\S]*?)<\/h[23]>/)?.[1] || ''), text: plain(part.replace(/^<h[23][^>]*>[\s\S]*?<\/h[23]>/, '')) })).filter(part => part.title || part.text);
    return { ...page, html, headings, sections, before: docsPages[index - 1], next: docsPages[index + 1] };
  });
}
