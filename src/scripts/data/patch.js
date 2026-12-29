// The difference between two versions of a record, and how to apply it. Undo, the team server, and the browser all use these two functions.
// A patch names only the fields that changed, so two people can change different parts of one record at the same time:
//   { set: { title: 'New' }, unset: ['url'], lists: { nodes: { set: [{ id, x, y }], remove: ['id'], order: [...] } } }
export const same = (left, right) => left === right || JSON.stringify(left) === JSON.stringify(right);
const isObject = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
// Cards on a board and branches of a mind map have ids, so they are compared one by one. Anything else is one value.
const named = value => Array.isArray(value) && value.every(item => isObject(item) && typeof item.id === 'string');
const unsafe = new Set(['__proto__', 'constructor', 'prototype']);
const ids = list => list.map(item => item.id);

function diffList(before, after) {
  const old = new Map(before.map(item => [item.id, item]));
  const set = [];
  for (const item of after) {
    const patch = old.has(item.id) ? diff(old.get(item.id), item, false) : { set: item, isNew: true };
    if (patch) set.push({ id: item.id, ...patch });
    old.delete(item.id);
  }
  const remove = [...old.keys()];
  const kept = ids(before).filter(id => !old.has(id));
  const order = same(kept, ids(after).slice(0, kept.length)) && after.length === kept.length ? undefined : ids(after);
  return { ...(set.length ? { set } : {}), ...(remove.length ? { remove } : {}), ...(order ? { order } : {}) };
}

// Returns null when nothing changed.
export function diff(before, after, lists = true) {
  const patch = {};
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (unsafe.has(key) || same(before[key], after[key])) continue;
    if (after[key] === undefined) (patch.unset ||= []).push(key);
    else if (lists && named(before[key]) && named(after[key]) && (before[key].length || after[key].length)) (patch.lists ||= {})[key] = diffList(before[key], after[key]);
    else (patch.set ||= {})[key] = after[key];
  }
  return Object.keys(patch).length ? patch : null;
}

function applyList(list, { set = [], remove = [], order }) {
  const gone = new Set(remove);
  let next = list.filter(item => !gone.has(item.id));
  for (const { id, isNew, ...patch } of set) {
    const at = next.findIndex(item => item.id === id);
    // A part someone else removed stays removed, unless this change is what adds it.
    if (at >= 0) next[at] = apply(next[at], patch);
    else if (isNew) next.push(apply({ id }, patch));
  }
  if (order) {
    // Parts this change did not know about keep their place after the part they followed.
    const byId = new Map(next.map(item => [item.id, item]));
    const known = new Set(order);
    const sorted = order.filter(id => byId.has(id));
    next.forEach((item, index) => { if (!known.has(item.id)) sorted.splice(index ? sorted.indexOf(next[index - 1].id) + 1 : 0, 0, item.id); });
    next = sorted.map(id => byId.get(id));
  }
  return next;
}

// Returns a new record. The one passed in is not changed.
export function apply(record, { set = {}, unset = [], lists = {} }) {
  const next = { ...record };
  for (const [key, value] of Object.entries(set)) if (!unsafe.has(key)) next[key] = structuredClone(value);
  for (const key of unset) delete next[key];
  for (const [key, value] of Object.entries(lists)) if (!unsafe.has(key)) next[key] = applyList(named(next[key]) ? next[key] : [], value);
  return next;
}
