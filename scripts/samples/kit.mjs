// What every sample document is made of.
export const sheet = (body, kind = '') => `<section class="sheet ${kind}">${body}</section>`;
export const head = (title, about, right, under = '') => `<header><div><b>${title}</b><br><small>${about}</small></div><div><b>${right}</b><br><small>${under}</small></div></header>`;
export const foot = (title, page, of) => `<div class="foot"><span>${title} · a sample document made for Daymark</span><span>${page} of ${of}</span></div>`;
const cell = (tag, value) => typeof value === 'object' ? `<${tag} class="${value.num ? 'num' : ''}">${value.text}</${tag}>` : `<${tag}>${value}</${tag}>`;
export const table = (names, rows, total) => `<table><thead><tr>${names.map(name => cell('th', name)).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(value => cell('td', value)).join('')}</tr>`).join('')}${total ? `<tr class="total">${total.map(value => cell('td', value)).join('')}</tr>` : ''}</tbody></table>`;
