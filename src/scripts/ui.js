// The component catalogue. Screens compose these functions and never write their own card, chip, or button markup.
// Text arguments are escaped here. Arguments named `html`, `media`, `footer`, `controls` or `attrs` are trusted markup.
import { icon, safe } from './core.js';

export { icon, safe };

export function button(label, { variant = 'secondary', size = 'md', glyph, trailing, attrs = '', href, type = 'button' } = {}) {
  const body = `${glyph ? icon(glyph, 16) : ''}<span>${safe(label)}</span>${trailing ? icon(trailing, 16) : ''}`;
  const shared = `class="button" data-variant="${variant}" data-size="${size}" ${attrs}`;
  return href ? `<a href="${href}" ${shared}>${body}</a>` : `<button type="${type}" ${shared}>${body}</button>`;
}

export function iconButton(label, glyph, { attrs = '', size = 'md', variant = 'ghost', className = '' } = {}) {
  return `<button type="button" class="icon-button ${className}" data-variant="${variant}" data-size="${size}" aria-label="${safe(label)}" title="${safe(label)}" ${attrs}>${icon(glyph, 16)}</button>`;
}

export function segments(options, active, action, label) {
  return `<div class="segments" role="group" aria-label="${safe(label)}">${options.map(([value, text]) => `<button type="button" data-action="${action}" data-value="${value}" aria-pressed="${value === active}">${safe(text)}</button>`).join('')}</div>`;
}

// `stage` is for progress: an outline to do, filled while in progress, and a plain tick when done.
export function chip(label, { tone = '', glyph, stage = '' } = {}) {
  return `<span class="chip ${tone}" ${stage ? `data-stage="${stage}"` : ''}>${glyph ? icon(glyph, 14) : ''}${safe(label)}</span>`;
}

// A filter is a chip that can be pressed.
export function filterChip(label, { tone = '', pressed, attrs = '' }) {
  return `<button type="button" class="chip ${tone}" aria-pressed="${pressed}" ${attrs}>${safe(label)}</button>`;
}

// `text` puts a step number where the icon goes.
export function emblem(glyph, { tone = '', size = 'md', text = '' } = {}) {
  return `<span class="emblem ${tone}" data-size="${size}" aria-hidden="true">${text || icon(glyph, size === 'sm' ? 16 : 20)}</span>`;
}

export function avatar(initials, { size = 'md', tone = '' } = {}) {
  return `<span class="avatar ${tone}" data-size="${size}" data-person="${safe(initials)}" aria-hidden="true">${safe(initials)}</span>`;
}

// A picture for work that has none yet. The same `seed` always draws the same one, in the card's own tone.
export function poster(seed, kind = 'shapes') {
  let state = [...String(seed)].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);
  const roll = (low, high) => { state = (state * 1103515245 + 12345) >>> 0; return low + (state >>> 8) % (high - low + 1); };
  const rings = () => { const [x, y] = [roll(60, 140), roll(50, 80)]; return [96, 74, 54, 36, 18].map((r, index) => `<circle cx="${x}" cy="${y}" r="${r}" data-ink="${index % 2 ? 2 : 1}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="7" data-ink="4"/>`; };
  const shapes = () => {
    const [x, y, turn] = [roll(70, 100), roll(66, 84), roll(12, 40)];
    const bars = Array.from({ length: 13 }, (_, index) => `<rect x="${x + 26 + index * 8}" y="${roll(6, 46)}" width="${roll(2, 6)}" height="${roll(40, 120)}" data-ink="${index % 3 ? 3 : 1}"/>`).join('');
    return `<rect x="${x - 58}" y="${y - 66}" width="60" height="60" transform="rotate(${turn} ${x - 28} ${y - 36})" data-ink="3"/><circle cx="${x}" cy="${y + 8}" r="48" data-ink="4"/>${bars}`;
  };
  return `<svg class="poster" viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${kind === 'rings' ? rings() : shapes()}</svg>`;
}

// The people on something, overlapping. `list` is [{ name, initials, tone }]. The names are read out.
export function faces(list, { size = 'sm', max = 4 } = {}) {
  if (!list.length) return '';
  const rest = list.length - max;
  return `<span class="people" role="img" aria-label="${safe(list.map(person => person.name).join(', '))}" title="${safe(list.map(person => person.name).join(', '))}">${list.slice(0, max).map(person => avatar(person.initials, { size, tone: person.tone })).join('')}${rest > 0 ? `<span class="avatar" data-size="${size}" aria-hidden="true">+${rest}</span>` : ''}</span>`;
}

// How far something has come, drawn around what it is about.
export function ring(percent, inside = '', { tone = '', size = 'md', label = '' } = {}) {
  return `<span class="ring ${tone}" data-size="${size}" ${label ? `role="img" aria-label="${safe(label)}: ${percent}%"` : 'aria-hidden="true"'}><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" pathLength="100"/><circle cx="20" cy="20" r="18" pathLength="100" data-on stroke-dasharray="${percent} 100"/></svg><span>${inside}</span></span>`;
}

// Steps as a line of bars: how many there are and how many are done, at a glance.
export function track(done, total) {
  return `<span class="track" role="img" aria-label="${done} of ${total} steps done">${Array.from({ length: Math.min(total, 12) }, (_, index) => `<i ${index < Math.round(done * Math.min(total, 12) / total) ? 'data-done' : ''}></i>`).join('')}</span>`;
}

export function progress(percent, label = 'Progress') {
  return `<span class="progress" role="img" aria-label="${safe(label || 'Progress')}: ${percent}%"><i style="--value:${percent}%"></i>${label === false ? '' : `<small>${percent}%</small>`}</span>`;
}

// Steps as pills: finished ones are filled and ticked. Past six, a bar says it better.
export function steps(done, total) {
  if (total > 6) return progress(Math.round(done * 100 / total), 'Steps');
  return `<span class="steps" role="img" aria-label="${done} of ${total} steps done">${Array.from({ length: total }, (_, index) => `<i ${index < done ? 'data-done' : ''}>${index < done ? icon('check', 14) : ''}</i>`).join('')}</span>`;
}

// A half circle of ticks. `size` is set by the space around it.
export function gauge(percent, label = 'Progress') {
  const count = 41;
  return `<svg class="gauge" viewBox="0 0 200 106" role="img" aria-label="${safe(label)}: ${percent}%">${Array.from({ length: count }, (_, index) => `<line x1="8" y1="100" x2="26" y2="100" transform="rotate(${(index * 180 / (count - 1)).toFixed(1)} 100 100)" ${percent && index <= percent * (count - 1) / 100 ? 'data-on' : ''}/>`).join('')}<text x="100" y="96" text-anchor="middle">${percent}%</text></svg>`;
}

// Shares of a whole as circles. Area follows the count, so twice as many looks twice as big.
export function bubbles(parts) {
  const total = parts.reduce((sum, part) => sum + part.count, 0) || 1;
  const shown = parts.filter(part => part.count).sort((left, right) => right.count - left.count);
  const radii = shown.map(part => Math.max(14, 46 * Math.sqrt(part.count / total)));
  const [a = 0, b = 0, c = 0, d = 0, e = 0] = radii;
  // The largest on the left, the next two stacked beside it, the smallest at the end.
  const fourth = 2 * a + Math.max(2 * b - 6, 2 * c - 4) + d - 5;
  const places = [[a, 46], [2 * a + b - 6, b + 1], [2 * a + c - 4, 91 - c], [fourth, 46], [fourth + d + e - 4, 46]];
  const right = Math.max(...radii.map((r, index) => places[index][0] + r), 60);
  return `<svg class="bubbles" viewBox="0 0 ${Math.ceil(right)} 92" aria-hidden="true">${shown.map((part, index) => `<g class="${part.tone}"><circle cx="${places[index][0].toFixed(1)}" cy="${places[index][1].toFixed(1)}" r="${radii[index].toFixed(1)}"/><text x="${places[index][0].toFixed(1)}" y="${(places[index][1] + 4).toFixed(1)}" text-anchor="middle">${Math.round(part.count * 100 / total)}%</text></g>`).join('')}</svg>`;
}

// One number, said large. `tone` fills it; without one it is an outline waiting to be filled.
export function figure(value, label, { tone = '', attrs = '' } = {}) {
  const body = `<strong>${safe(value)}</strong><small>${safe(label)}</small>`;
  return attrs ? `<button type="button" class="figure ${tone}" ${attrs}>${body}</button>` : `<span class="figure ${tone}">${body}</span>`;
}

// How a total divides, as a line of rounded bars with the shares under it. `parts` is [{ label, value, share, tone }].
export function shares(parts) {
  return `<ul class="shares">${parts.map(part => `<li class="${part.tone}" style="--share:${part.share}"><small>${safe(part.value)}</small><i></i><span>${safe(part.label)}</span></li>`).join('')}</ul>`;
}

// The black tab along the bottom of a canvas, with one coloured circle for each thing you can put on it. '|' is a gap.
export function toolDock(label, tools, end = '') {
  return `<div class="tool-dock on-frame" role="toolbar" aria-label="${safe(label)}">${tools.map(tool => tool === '|' ? '<hr>' : tool).map(tool => typeof tool === 'string' ? tool : (({ label: name, glyph, tone = '', attrs }) => `<button type="button" class="tool ${tone}" aria-label="${safe(name)}" title="${safe(name)}" ${attrs}>${icon(glyph, 20)}</button>`)(tool)).join('')}${end}</div>`;
}

// A set of colours to choose from. `options` is [name, label]; the colour is the token `--paint-name`. `custom` adds any other.
export function swatches(label, options, value, key, { none = '', custom = false, action = 'studio-set' } = {}) {
  const dot = ([name, text]) => `<button type="button" class="swatch" aria-label="${safe(text)}" title="${safe(text)}" aria-pressed="${name === value}" data-action="${action}" data-value="${key}:${name}" ${name ? `style="--swatch:var(--paint-${name})"` : 'data-none'}></button>`;
  const own = /^#/.test(value || '');
  return `<div class="swatches" role="group" aria-label="${safe(label)}">${none ? dot(['', none]) : ''}${options.map(dot).join('')}${custom ? `<label class="swatch swatch-custom" title="Another colour" ${own ? `data-on style="--swatch:${safe(value)}"` : ''}><span class="sr-only">Another colour</span><input type="color" name="${key}" value="${own ? safe(value) : '\u0023dccffa'}" data-change="studio"></label>` : ''}</div>`;
}

// A small box for one number, with its letter in front.
export function measure(letter, label, name, value, { attrs = '', unit = '' } = {}) {
  return `<label class="measure"><span aria-hidden="true">${letter}</span><input type="number" name="${name}" aria-label="${safe(label)}" value="${value}" data-change="studio" ${attrs}>${unit ? `<i aria-hidden="true">${unit}</i>` : ''}</label>`;
}

// A row of small symbols that belong together: choose one, or press one. `options` is [value, label, glyph].
export function glyphs(label, options, value, key, { action = 'studio-set' } = {}) {
  return `<div class="glyphs" role="group" aria-label="${safe(label)}">${options.map(([name, text, glyph]) => `<button type="button" aria-label="${safe(text)}" title="${safe(text)}" ${value === undefined ? '' : `aria-pressed="${name === value}"`} data-action="${action}" data-value="${key ? `${key}:` : ''}${name}">${icon(glyph, 16)}</button>`).join('')}</div>`;
}

export function kbd(keys) {
  return `<span class="keys">${keys.map(key => `<kbd>${safe(key)}</kbd>`).join('')}</span>`;
}

/* One card.
   surface: panel | paper | tone | glass     size: xs | sm | md | lg
   Reading order is fixed: overline, title, note, facts, inset, checks, caption, progress, footer.
   `lead` is a picture or faces above the title, `when` a quiet line under it, `below` what follows that line.
   `inline` puts the symbol, title, and tags on one line.
   `badge` is a round symbol set into the top right corner.
   `inset` is a dark pill for one linked thing. `tab` is the dark corner of a project card.
   The title is the control; its hit area covers the card, and `controls` sit above it. */
export function card({
  title, surface = 'panel', size = 'md', tone = '', glyph, tag, overline, note, facts, caption,
  percent, media = '', footer = '', controls = '', arrow = false, href, open = '', attrs = '', style = '', className = '', heading = 'strong', html = '',
  inset, checks, tab, inline = false, lead = '', when = '', below = '', badge = '', lean = false,
}) {
  const label = `<${heading} class="card-title">${title}</${heading}>`;
  const target = href ? `<a class="card-open" href="${href}" ${open}>${label}</a>` : open ? `<button type="button" class="card-open" ${open}>${label}</button>` : label;
  return `<article class="card ${tone} ${className}" data-surface="${surface}" data-size="${size}" ${open || href ? 'data-interactive' : ''} ${lean ? `data-lean="${lean === true ? '' : lean}"` : ''} ${style ? `style="${style}"` : ''} ${attrs}>
    ${lead}
    ${inline ? `<div class="card-head">${icon(glyph, 20)}${target}<span class="card-tags">${tag}</span></div>` : ''}
    ${!inline && (glyph || tag || overline) ? `<div class="card-top">${glyph ? (size === 'xs' || (size === 'sm' && overline) ? icon(glyph, 14) : emblem(glyph, { size: size === 'lg' ? 'md' : 'sm' })) : ''}${overline ? `<span class="card-overline">${overline}</span>` : ''}${tag || ''}</div>` : ''}
    ${inline ? '' : target}
    ${when ? `<small class="card-when">${when}</small>` : ''}${below}
    ${note ? `<p class="card-note">${note}</p>` : ''}
    ${facts ? `<dl class="card-facts">${facts.map(([term, value]) => `<div><dt>${safe(term)}</dt><dd>${value}</dd></div>`).join('')}</dl>` : ''}
    ${inset ? `<span class="card-inset">${icon(inset.glyph, 14)}<span>${safe(inset.text)}</span></span>` : ''}
    ${checks ? `<ul class="card-checks">${checks.map(item => `<li ${item.done ? 'data-done' : ''}><i>${item.done ? icon('check', 14) : ''}</i><span>${safe(item.label)}</span></li>`).join('')}</ul>` : ''}
    ${caption ? `<small class="card-caption">${caption}</small>` : ''}
    ${percent === undefined ? '' : progress(percent)}
    ${html}${media}
    ${tab ? `<div class="card-tab"><span><small>${safe(tab.label)}</small><strong>${safe(tab.value)}</strong></span><i>${icon('right', 20)}</i></div>` : ''}
    ${footer ? `<div class="card-footer">${footer}</div>` : ''}
    ${badge ? `<span class="card-badge ${tone}" aria-hidden="true">${icon(badge, 20)}</span>` : ''}
    ${arrow ? `<span class="card-arrow" aria-hidden="true">${icon('upRight', 16)}</span>` : ''}
    ${controls ? `<div class="card-controls">${controls}</div>` : ''}
  </article>`;
}

/* One row: lead, title and caption, then trailing facts. Used by lists, menus of records, search and quick actions. */
export function row({ title, caption, lead = '', trail = '', href, attrs = '', current = false, before = '', after = '', context = '', tone = '', className = '', style = '' }) {
  const body = `${lead ? `<span class="row-lead">${lead}</span>` : ''}<span class="row-text"><strong>${title}</strong>${caption ? `<small>${caption}</small>` : ''}</span>${trail ? `<span class="row-trail">${trail}</span>` : ''}`;
  const shared = `class="row-main" ${attrs} ${current ? 'aria-current="page"' : ''}`;
  return `<div class="row ${tone} ${className}" ${style ? `style="${style}"` : ''} ${context}>${before}${href ? `<a href="${href}" ${shared}>${body}</a>` : attrs ? `<button type="button" ${shared}>${body}</button>` : `<div class="row-main">${body}</div>`}${after}</div>`;
}

export function panel(title, body, { action = '', caption = '', className = '', id = '' } = {}) {
  return `<section class="panel ${className}" ${id ? `aria-labelledby="${id}"` : ''}>${title ? sectionHeader(title, action, { caption, id }) : ''}${body}</section>`;
}

export function sectionHeader(title, action = '', { caption = '', id = '', level = 2 } = {}) {
  return `<header class="section-header"><div><h${level} ${id ? `id="${id}"` : ''}>${title}</h${level}>${caption ? `<p>${caption}</p>` : ''}</div>${action}</header>`;
}

// Title on the left, one primary action on the far right, on every screen.
export function pageHeader(title, { caption = '', actions = '' } = {}) {
  return `<header class="page-header"><div><h1 tabindex="-1">${title}</h1>${caption ? `<p>${caption}</p>` : ''}</div>${actions ? `<div class="page-actions">${actions}</div>` : ''}</header>`;
}

export function toolbar(start, end = '') {
  return `<div class="toolbar"><div>${start}</div><div>${end}</div></div>`;
}

export function textLink(label, href, attrs = '', glyph = 'right') {
  return `<a class="text-link" href="${href}" ${attrs}>${safe(label)} ${icon(glyph, 14)}</a>`;
}

// An empty place says what belongs there, how to begin, and where to read more.
// `steps` are at most three. `topic` is a help topic.
export function empty(title, copy, action = '', glyph = 'task', { steps = [], topic = '' } = {}) {
  return `<div class="empty">${emblem(glyph)}<h2>${safe(title)}</h2><p>${safe(copy)}</p>${steps.length ? `<ol class="steps-list">${steps.map(step => `<li>${safe(step)}</li>`).join('')}</ol>` : ''}${action || topic ? `<div class="empty-actions">${action}${topic ? button('How it works', { variant: 'ghost', attrs: `data-action="help" data-value="${topic}"` }) : ''}</div>` : ''}</div>`;
}

export function disclosure(title, body, { id = '', open = false } = {}) {
  return `<details ${id ? `id="${id}"` : ''} ${open ? 'open' : ''}><summary class="disclosure">${safe(title)}</summary>${body}</details>`;
}

// Something to know about the whole screen, with what to do about it.
export function banner(text, actions = '', { glyph = 'alert', tone = '' } = {}) {
  return `<div class="banner ${tone}">${icon(glyph, 16)}<span>${text}</span>${actions}</div>`;
}

/* A field always has a visible label, optional help, and a reserved line for its message, so errors never move the form. */
export function field(label, control, { name, help = '', optional = false } = {}) {
  return `<div class="field" data-field="${name}"><label for="field-${name}">${safe(label)}${optional ? ' <span>Optional</span>' : ''}</label>${control}<p class="field-message" id="message-${name}" data-help="${safe(help)}">${safe(help)}</p></div>`;
}

export function input(name, { value = '', type = 'text', attrs = '' } = {}) {
  return `<input class="input" id="field-${name}" name="${name}" type="${type}" value="${safe(value)}" aria-describedby="message-${name}" ${attrs}>`;
}

export function select(name, options, value, { attrs = '', id = `field-${name}` } = {}) {
  return `<select class="input" id="${id}" name="${name}" ${attrs}>${options.map(([key, text]) => `<option value="${safe(key)}" ${key === value ? 'selected' : ''}>${safe(text)}</option>`).join('')}</select>`;
}

export function textarea(name, value = '', { rows = 3, attrs = '' } = {}) {
  return `<textarea class="input" id="field-${name}" name="${name}" rows="${rows}" aria-describedby="message-${name}" ${attrs}>${safe(value)}</textarea>`;
}

export function toggle(name, label, caption, checked) {
  return `<label class="setting"><span><strong>${safe(label)}</strong><small>${safe(caption)}</small></span><input class="switch" type="checkbox" role="switch" data-change="setting" name="${name}" ${checked ? 'checked' : ''}></label>`;
}

// Something you can choose along with others: a face or a symbol, and its name.
export function pick(name, label, checked, lead = '') {
  return `<label class="pick"><input class="sr-only" type="checkbox" name="${name}" ${checked ? 'checked' : ''}>${lead}<span>${safe(label)}</span></label>`;
}

export function checkControl(label, checked, attrs = '') {
  return `<button type="button" class="check" aria-pressed="${checked}" aria-label="${safe(label)}" ${attrs}>${icon('check', 14)}</button>`;
}

export function menu(label, items) {
  return `<div class="menu" role="menu" aria-label="${safe(label)}">${items.map(item => item === '-' ? '<hr>' :
    `<button type="button" role="menuitem" tabindex="-1" class="menu-item" ${item.danger ? 'data-danger' : ''} ${item.attrs}>${icon(item.glyph, 16)}<span>${safe(item.label)}</span>${item.keys ? kbd(item.keys) : ''}</button>`).join('')}</div>`;
}

export function skeleton(shape = 'text', count = 1) {
  return `<span class="skeleton" data-shape="${shape}" aria-hidden="true"></span>`.repeat(count);
}

export function skeletonList(count = 5) {
  return `<div class="list" role="status" aria-label="Loading">${`<div class="row"><div class="row-main"><span class="row-lead">${skeleton('avatar')}</span><span class="row-text">${skeleton('text')}${skeleton('caption')}</span></div></div>`.repeat(count)}</div>`;
}

/* A day and what is on it. The number is as large as in the calendar, so a list can be read by its dates. `body` is rows or entries. */
export const dayGroup = ({ figure, label, name, body, now = false, attrs = '' }) => `<section class="day-group ${now ? 'is-today' : ''}" ${attrs}><h2><span class="sr-only">${name}</span><strong aria-hidden="true">${figure}</strong><span aria-hidden="true">${label}</span></h2><div class="day-group-body list list-plain">${body}</div></section>`;
