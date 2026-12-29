// A page is a list of blocks. What each kind holds, how it reads as Markdown, and which block follows which.
export const blockKinds = [
  ['text', 'Text', 'text', 'Plain writing'], ['heading', 'Heading 1', 'heading', 'A large section title', 1], ['heading', 'Heading 2', 'heading', 'A medium section title', 2], ['heading', 'Heading 3', 'heading', 'A small section title', 3],
  ['check', 'To-do', 'task', 'Something to tick off'], ['bullet', 'Bulleted list', 'log', 'A simple list'], ['number', 'Numbered list', 'numbers', 'A list in order'], ['toggle', 'Toggle', 'chevron', 'Hides what is indented under it'],
  ['quote', 'Quote', 'quote', 'Someone else’s words'], ['callout', 'Callout', 'spark', 'Makes something stand out'], ['code', 'Code', 'code', 'Keeps its spacing'], ['divider', 'Divider', 'minus', 'A line between parts'],
  ['image', 'Picture', 'image', 'From your computer'], ['embed', 'Something from Daymark', 'link', 'A task, page, canvas, or file'],
];
const kinds = new Set(blockKinds.map(([type]) => type));
export const calloutTones = ['yellow', 'sky', 'mint', 'peach', 'lilac'];
export const listTypes = ['check', 'bullet', 'number', 'toggle'];
const isRef = value => /^(task|note|file|design):.+/.test(value || '');
const picture = value => /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value || '') ? value : '';

export function cleanBlocks(list) {
  const seen = new Set();
  let serial = 0;
  const name = id => { if (typeof id === 'string' && /^[\w:.-]{1,80}$/.test(id) && !seen.has(id)) { seen.add(id); return id; } let next; do next = `b${serial += 1}`; while (seen.has(next)); seen.add(next); return next; };
  return (Array.isArray(list) ? list : []).filter(block => kinds.has(block?.type)).map(block => ({
    id: name(block.id), type: block.type, text: typeof block.text === 'string' ? block.text : '',
    ...(Number(block.indent) > 0 ? { indent: Math.min(4, Math.round(block.indent)) } : {}),
    ...(block.type === 'heading' ? { level: [1, 2, 3].includes(block.level) ? block.level : 2 } : {}),
    ...(block.type === 'check' ? { done: Boolean(block.done) } : {}),
    ...(block.type === 'toggle' && block.closed ? { closed: true } : {}),
    ...(block.type === 'callout' ? { tone: calloutTones.includes(block.tone) ? block.tone : 'yellow' } : {}),
    ...(block.type === 'image' ? { src: picture(block.src) } : {}),
    ...(block.type === 'embed' ? { ref: isRef(block.ref) ? block.ref : '' } : {}),
  }));
}

const pad = block => '  '.repeat(block.indent || 0);
const flat = text => text.replace(/\n/g, ' ');
// Each kind in the nearest thing Markdown has, so the file reads well in any editor.
export function blocksToMarkdown(blocks) {
  let out = '';
  let count = [];
  blocks.forEach((block, index) => {
    const { type, text } = block;
    const depth = block.indent || 0;
    count = count.slice(0, depth + 1);
    count[depth] = type === 'number' ? (count[depth] || 0) + 1 : 0;
    const line = {
      heading: () => `${'#'.repeat((block.level || 2))} ${flat(text)}`, check: () => `${pad(block)}- [${block.done ? 'x' : ' '}] ${flat(text)}`, bullet: () => `${pad(block)}- ${flat(text)}`, number: () => `${pad(block)}${count[depth]}. ${flat(text)}`,
      toggle: () => `${pad(block)}+ ${flat(text)}${block.closed ? ' <!-- closed -->' : ''}`, quote: () => text.split('\n').map(part => `> ${part}`).join('\n'), callout: () => `> [!${block.tone}]\n${text.split('\n').map(part => `> ${part}`).join('\n')}`,
      code: () => `\`\`\`\n${text}\n\`\`\``, divider: () => '---', image: () => `![${flat(text)}](${block.src})`, embed: () => `![[${block.ref}]]${text ? ` ${flat(text)}` : ''}`,
      text: () => block.indent ? `${pad(block)}\u200b${text}` : text,
    }[type]();
    const next = blocks[index + 1];
    out += line + (next && listTypes.includes(type) && listTypes.includes(next.type) ? '\n' : '\n\n');
  });
  return out.trimEnd();
}

export function markdownToBlocks(source) {
  const blocks = [];
  let paragraph = [];
  const flush = () => { const text = paragraph.join('\n').trim(); if (text) blocks.push(/^\s*\u200b/.test(paragraph[0]) ? { type: 'text', indent: Math.floor(paragraph[0].match(/^ */)[0].length / 2), text: text.replace(/^\u200b/, '') } : { type: 'text', text }); paragraph = []; };
  const add = block => { flush(); blocks.push(block); };
  const lines = source.split('\n');
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at];
    const is = pattern => line.match(pattern);
    let found;
    if (is(/^```/)) {
      const body = [];
      const tag = line.slice(3).trim();
      let closed = false;
      for (at += 1; at < lines.length; at += 1) { if (/^```\s*$/.test(lines[at])) { closed = true; break; } body.push(lines[at]); }
      // A named language has nowhere to go in a code block, so the fence stays in the text.
      add(tag || !closed ? { type: 'text', text: [`\`\`\`${tag}`, ...body, ...(closed ? ['```'] : [])].join('\n') } : { type: 'code', text: body.join('\n') });
    } else if (is(/^>\s?/)) {
      const body = [];
      for (; at < lines.length && /^>/.test(lines[at]); at += 1) body.push(lines[at].replace(/^>\s?/, ''));
      at -= 1;
      const tone = body[0].match(/^\[!(\w+)\]\s*(.*)$/);
      if (tone) { const rest = [...(tone[2] ? [tone[2]] : []), ...body.slice(1)].join('\n'); add({ type: 'callout', tone: calloutTones.includes(tone[1]) ? tone[1] : 'yellow', text: rest }); } else add({ type: 'quote', text: body.join('\n') });
    } else if ((found = is(/^(#{1,6})\s+(.*)$/))) add({ type: 'heading', level: Math.min(3, found[1].length), text: found[2] });
    else if ((found = is(/^(\s*)[-*]\s+\[([ xX])\]\s?(.*)$/))) add({ type: 'check', done: found[2] !== ' ', text: found[3], indent: Math.floor(found[1].length / 2) });
    else if (!paragraph.length && is(/^(?:-{3,}|\*{3,}|_{3,})\s*$/)) add({ type: 'divider', text: '' });
    else if ((found = is(/^(\s*)\+\s+(.*?)( <!-- closed -->)?$/))) add({ type: 'toggle', text: found[2], closed: Boolean(found[3]), indent: Math.floor(found[1].length / 2) });
    else if ((found = is(/^(\s*)[-*]\s+(.*)$/))) add({ type: 'bullet', text: found[2], indent: Math.floor(found[1].length / 2) });
    else if ((found = is(/^(\s*)\d{1,4}[.)]\s+(.*)$/))) add({ type: 'number', text: found[2], indent: Math.floor(found[1].length / 2) });
    else if ((found = is(/^!\[([^\]]*)\]\((data:image\/[^)]+)\)$/))) add({ type: 'image', text: found[1], src: found[2] });
    else if ((found = is(/^!\[\[((?:task|note|file|design):[^\]]+)\]\]\s?(.*)$/))) add({ type: 'embed', ref: found[1], text: found[2] });
    else if (!line.trim()) flush();
    else paragraph.push(line);
  }
  flush();
  return cleanBlocks(blocks);
}

// A block and everything indented under it.
export function branchEnd(blocks, at) { const depth = blocks[at].indent || 0; let end = at + 1; while (end < blocks.length && (blocks[end].indent || 0) > depth) end += 1; return end; }
// Blocks folded away under a closed toggle.
export function foldedIds(blocks) { const gone = new Set(); blocks.forEach((block, at) => { if (block.type === 'toggle' && block.closed) for (let i = at + 1; i < branchEnd(blocks, at); i += 1) gone.add(blocks[i].id); }); return gone; }
export const numberAt = (blocks, at) => { const depth = blocks[at].indent || 0; let count = 1; for (let i = at - 1; i >= 0; i -= 1) { const other = blocks[i].indent || 0; if (other > depth) continue; if (other < depth || blocks[i].type !== 'number') break; count += 1; } return count; };
// What someone typed at the start of a line, turned into the block it stands for.
export const shortcuts = [[/^# $/, { type: 'heading', level: 1 }], [/^## $/, { type: 'heading', level: 2 }], [/^### $/, { type: 'heading', level: 3 }], [/^\[ ?\] $/, { type: 'check', done: false }], [/^\[x\] $/i, { type: 'check', done: true }], [/^[-*] $/, { type: 'bullet' }], [/^1[.)] $/, { type: 'number' }], [/^\+ $/, { type: 'toggle' }], [/^> $/, { type: 'quote' }], [/^! $/, { type: 'callout', tone: 'yellow' }], [/^```$/, { type: 'code' }], [/^---$/, { type: 'divider' }]];
export const wikiLink = /\[\[([^\]\n|]{1,120})(?:\|([^\]\n]{1,120}))?\]\]/g;
