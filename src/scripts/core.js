// Shared vocabulary: icons, task types, dates, and navigation. Nothing here changes while the app runs.

const drawings = {
  chat: '<path d="M20 15a3 3 0 0 1-3 3H9l-5 3v-6a3 3 0 0 1-1-2V6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3Zm-12-6h8m-8 4h5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  plane: '<path d="m3 11 18-8-8 18-2-8Zm8 2 10-10"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
  task: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 2.5 2.5L16 9"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',
  activity: '<path d="M3 17V7m0 14h18M8 16v-4m5 4V6m5 10V9"/>',
  settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.4" fill="currentColor"/><circle cx="15" cy="17" r="2.4" fill="currentColor"/>',
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4 4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  right: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  upRight: '<path d="M6 18 18 6M7 6h11v11"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  focus: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  flame: '<path d="M12 22c-4.1 0-7-2.7-7-6.5C5 12 7.5 9.7 9 8c.3 2 1.1 2.8 2 3 1.7-2.1 2.2-4.8 1.6-8 3.6 2.6 6.4 7 6.4 12.5 0 3.8-3 6.5-7 6.5Z"/>',
  video: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>',
  design: '<path d="m12 3 9 9-9 9-9-9 9-9Z"/><path d="M12 8v8m-4-4h8"/>',
  doc: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Z"/><path d="M13 3v7h7M8 14h8m-8 3h5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  archive: '<path d="M4 8v12h16V8M3 4h18v4H3zm6 8h6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  link: '<path d="m10 13 4-4m-5 6-1.5 1.5a3 3 0 0 1-4-4L7 9m10-1 1.5-1.5a3 3 0 0 0-4-4L11 6m6 2-2.5 2.5"/>',
  flag: '<path d="M5 21V4m0 1c4-4 8 4 13 0v10c-5 4-9-4-13 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  grip: '<path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" stroke-width="3.2"/>',
  refresh: '<path d="M21 4v6h-6M3 20v-6h6M20 10a8 8 0 0 0-14-4m-2 8a8 8 0 0 0 14 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5"/>',
  undo: '<path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.500-6 8-6s8 2 8 6"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3.500v.01"/>',
  mindmap: '<rect x="3" y="9" width="7" height="6" rx="2"/><path d="M10 12h10m-6 0V7a2 2 0 0 1 2-2h4m-6 7v5a2 2 0 0 0 2 2h4"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>',
  board: '<rect x="3" y="4" width="7" height="6" rx="1.500"/><rect x="14" y="14" width="7" height="6" rx="1.500"/><path d="M10 7h4a3 3 0 0 1 3 3v4"/>',
  map: '<circle cx="6" cy="7" r="2.500"/><circle cx="18" cy="6" r="2.500"/><circle cx="13" cy="18" r="2.500"/><path d="m8.500 7 7-.8M7.200 9.200l4.600 6.600M17 8.300l-3 7.400"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  tag: '<path d="M4 4h8l8 8-8 8-8-8Z"/><path d="M8.500 8.500h.01" stroke-width="3"/>',
  log: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.700 2.400c-.8.4-1.200.9-1.200 1.600m0 3v.01"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="3"/>',
  pin: '<path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.500"/>',
  people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.600 2.900-5.500 6.500-5.500s6.500 1.900 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400m2.500 4c1.900.8 3 2.400 3 4.800"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.500" cy="9.500" r="1.800"/><path d="m4 18 5.500-5 3.500 3 3-2.500 4.500 4"/>',
  minus: '<path d="M5 12h14"/>',
  play: '<path d="M8 5.500v13l11-6.500Z" fill="currentColor"/>',
  spark: '<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>',
};

const types = {
  task: { label: 'Task', tone: 'lilac', icon: 'task' },
  design: { label: 'Design', tone: 'peach', icon: 'design' },
  focus: { label: 'Focus time', tone: 'mint', icon: 'focus' },
  meeting: { label: 'Meeting', tone: 'yellow', icon: 'video' },
  review: { label: 'Review', tone: 'sky', icon: 'eye' },
};
const tones = [['yellow', 'Yellow'], ['peach', 'Pink'], ['mint', 'Mint'], ['lilac', 'Lilac'], ['sky', 'Sky']];
const artworks = [['launch', 'Laptop'], ['design', 'Drawing tablet'], ['ops', 'Timer'], ['', 'None']];

const colorModes = [['light', 'Light'], ['dark', 'Dark'], ['system', 'System']];
const skies = [['auto', 'Follow the clock'], ['day', 'Day'], ['dusk', 'Dusk'], ['night', 'Night']];
const palettes = [['daymark', 'Lavender'], ['orchid', 'Pink'], ['lagoon', 'Mint']];
const defaults = { name: 'You', theme: 'light', palette: 'daymark', sky: 'auto', motion: true, artwork: true, compact: false, letters: true, guide: true };
const mainNav = [['dashboard', 'Today', 'home'], ['timeline', 'Calendar', 'calendar'], ['projects', 'Projects', 'folder'], ['tasks', 'Tasks', 'task'], ['notes', 'Notes', 'doc'], ['map', 'Map', 'map'], ['log', 'Log', 'log']];
const routeLabels = { ...Object.fromEntries(mainNav.map(([id, label]) => [id, label])), project: 'Project', settings: 'Settings', help: 'Help', welcome: 'Welcome', signin: 'Sign in', home: 'Product home' };

// The person's own date. Everything in the product is relative to it.
const localDate = (value = new Date()) => [value.getFullYear(), value.getMonth() + 1, value.getDate()].map(part => String(part).padStart(2, '0')).join('-');
const today = localDate();
const mondayOf = date => addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));
const isWeekend = date => [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
const dayFormat = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
const timelineStart = 7 * 60;
const timelineEnd = 23 * 60;
const slotPixels = 96;
const compactSlotPixels = 35;

function icon(name, size = 20) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[name] || ''}</svg>`;
}

function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function addDays(date, days) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function friendlyDate(date, formatter = dayFormat) {
  return formatter.format(new Date(`${date}T00:00:00Z`));
}

function scheduleLabel(task, formatter = dateFormat) {
  return task.date ? `${friendlyDate(task.date, formatter)} · ${friendlyTime(task.time)}` : 'No date';
}

function friendlyTime(time) {
  return timeFormat.format(new Date(`2000-01-01T${time}:00Z`));
}

function minutes(time) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

function toTime(total) {
  return [Math.floor(total / 60), total % 60].map(value => String(value).padStart(2, '0')).join(':');
}

// "9:30 – 11:30 AM": the half of the day is said once when both ends share it.
function timeSpan({ time, duration }) {
  const [from, to] = [friendlyTime(time), friendlyTime(toTime(Math.min(minutes(time) + duration, 24 * 60 - 1)))];
  return from.slice(-2) === to.slice(-2) ? `${from.slice(0, -3)} – ${to}` : `${from} – ${to}`;
}

function sorted(tasks) {
  // Tasks without a date follow scheduled ones.
  const key = task => task.date ? task.date + task.time : '9999';
  return [...tasks].sort((left, right) => key(left).localeCompare(key(right)));
}

function timelineSlotSize(state) {
  return state.timelineDensity === 'compact' ? compactSlotPixels : slotPixels;
}

const icons = Object.keys(drawings);

// What it looks like outside. The app stands in it.
const skyAt = (hour = new Date().getHours()) => hour < 6 || hour >= 20 ? 'night' : hour >= 17 ? 'dusk' : 'day';
const newId = () => globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export {
  addDays, artworks, colorModes, dateFormat, defaults, friendlyDate, friendlyTime, icon, icons, isWeekend, localDate, mainNav, minutes, mondayOf,
  monthFormat, newId, palettes, plural, routeLabels, safe, scheduleLabel, skies, skyAt, sorted, timelineEnd, timelineSlotSize, timelineStart, timeSpan, today, tones, toTime, types,
};
