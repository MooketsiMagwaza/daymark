import { readDocs } from '../../docs.js';

const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const GET = async () => new Response(JSON.stringify((await readDocs(base)).flatMap(page => page.sections.map(({ hash, title, text }) => [`${base}docs/${page.slug}/${hash ? `#${hash}` : ''}`, page.title, title, text]))), { headers: { 'content-type': 'application/json' } });
