import { createSuiteState, projectProfiles as projects } from './suite-data.js';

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
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>',
  spark: '<path d="M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z"/>',
};

const types = {
  meeting: { label: 'Meeting', tone: 'yellow', icon: 'video' },
  design: { label: 'Design', tone: 'peach', icon: 'design' },
  focus: { label: 'Focus time', tone: 'mint', icon: 'focus' },
  task: { label: 'Task', tone: 'lilac', icon: 'doc' },
};
const initialTasks = [
  { id: 'sync', title: 'Weekly team sync', project: 'Studio Launch', type: 'meeting', date: '2025-05-19', time: '09:30', duration: 45, status: 'open', description: 'Review launch milestones, confirm owners, and call out blockers before the team starts the week.' },
  { id: 'design', title: 'Homepage design review', project: 'Brand Systems', type: 'design', date: '2025-05-19', time: '11:00', duration: 60, status: 'open', description: 'Walk through the landing page direction and decide which composition to take into the next round.' },
  { id: 'roadmap', title: 'Q2 roadmap planning', project: 'Studio Launch', type: 'focus', date: '2025-05-19', time: '14:00', duration: 90, status: 'open', description: 'Put the next three releases in order, flag dependencies, and leave room for customer feedback.' },
  { id: 'brief', title: 'Share launch brief', project: 'Studio Launch', type: 'task', date: '2025-05-20', time: '10:30', duration: 60, status: 'done', description: 'Share the final brief with everyone working on launch week.' },
  { id: 'audit', title: 'Audit component library', project: 'Brand Systems', type: 'design', date: '2025-05-20', time: '12:30', duration: 120, status: 'open', description: 'Check spacing, states, and naming in the shared component library.' },
  { id: 'notes', title: 'Update research notes', project: 'Operations', type: 'task', date: '2025-05-21', time: '09:00', duration: 90, status: 'done', description: 'Review interview notes and group them by follow-up question.' },
  { id: 'demo', title: 'Prototype walkthrough', project: 'Studio Launch', type: 'meeting', date: '2025-05-22', time: '11:30', duration: 90, status: 'open', description: 'Test the main flow and record the changes we agree on.' },
  { id: 'retro', title: 'Friday studio retro', project: 'Operations', type: 'meeting', date: '2025-05-23', time: '13:30', duration: 60, status: 'done', description: 'Discuss what went well and pick one change to try next week.' },
];
const taskPresets = {
  sync: {
    checklist: [
      { label: 'Collect agenda items', done: true },
      { label: 'Review owners and blockers', done: false },
    ],
  },
  design: {
    priority: 'high',
    checklist: [
      { label: 'Review the page structure', done: true },
      { label: 'Check the mobile layout', done: true },
      { label: 'Choose the next direction', done: false },
    ],
  },
  roadmap: {
    checklist: [
      { label: 'List the next releases', done: true },
      { label: 'Settle dependencies', done: false },
      { label: 'Reserve time for feedback', done: false },
    ],
  },
  audit: {
    checklist: [
      { label: 'Check names and spacing', done: false },
      { label: 'Review component states', done: false },
    ],
  },
};

const colorModes = [['dark', 'Dark'], ['light', 'Light'], ['system', 'System']];
const palettes = [['daymark', 'Daymark'], ['orchid', 'Orchid'], ['lagoon', 'Lagoon']];
const defaults = { name: 'Alex Morgan', theme: 'dark', palette: 'daymark', motion: true, artwork: true, compact: false };
const demoDay = '2025-05-19';
const mainNav = [['dashboard','Overview','grid'], ['projects','Projects','folder'], ['timeline','Timeline','calendar'], ['tasks','Issues','task'], ['notes','Notes','doc']];
const connectNav = [['chat','Chat','chat'], ['mail','Mail','mail'], ['meetings','Meetings','video'], ['activity','Activity','activity']];
const routeLabels = Object.fromEntries([...mainNav, ...connectNav, ['home','Product home'], ['settings','Settings']].map(([id, label]) => [id, label]));
const dayFormat = new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
const timelineStart = 8 * 60;
const timelineEnd = 18 * 60;
const slotPixels = 56;
const compactSlotPixels = 35;

// Demo "today" is Monday, so the current week has one logged day.
const activityData = {
  current: [[4,3],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]],
  previous: [[2,3],[4,2],[3,4],[5,3],[4,2],[2,1],[0,1]],
};

export function createInitialState(route = 'dashboard', saved = {}) {
  const preferences = { ...defaults, ...saved.preferences };
  if (!colorModes.some(([key]) => key === preferences.theme)) preferences.theme = defaults.theme;
  if (!palettes.some(([key]) => key === preferences.palette)) preferences.palette = defaults.palette;
  return {
    tasks: (Array.isArray(saved.tasks) ? saved.tasks : initialTasks).map(task => ({
      ...structuredClone(taskPresets[task.id] || {}), ...task,
    })),
    preferences,
    notificationsRead: saved.notificationsRead ?? false,
    suite: createSuiteState(saved.suite),
    issueMode: 'list', noteId: '', channel: 'studio', mailId: '', mailFolder: 'inbox',
    route,
    period: 'today', filter: 'all', project: '', week: 0, mobileNav: false,
    activityRange: 'previous', scheduleView: 'workweek', drafts: {},
    timelineMode: 'cards', timelineDensity: 'regular', timelineQuery: '', timelineType: 'all',
    timelineArchive: false, priorityOnly: false,
  };
}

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
  return timeFormat.format(new Date(`${demoDay}T${time}:00Z`));
}

function minutes(time) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

function toTime(total) {
  return [Math.floor(total / 60), total % 60].map(value => String(value).padStart(2, '0')).join(':');
}

function sorted(tasks) {
  // Unscheduled issues follow scheduled ones.
  const key = task => task.date ? task.date + task.time : '9999';
  return [...tasks].sort((left, right) => key(left).localeCompare(key(right)));
}

function timelineSlotSize(state) {
  return state.timelineDensity === 'compact' ? compactSlotPixels : slotPixels;
}

const icons = Object.keys(drawings);

export {
  icons,
  activityData, addDays, colorModes, palettes, dateFormat, demoDay, friendlyDate, friendlyTime, scheduleLabel, icon, mainNav, connectNav,
  minutes, monthFormat, projects, routeLabels, safe, sorted, timelineEnd, timelineSlotSize,
  timelineStart, toTime, types,
};
