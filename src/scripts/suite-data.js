export const channels = [
  { id: 'studio', name: 'studio', topic: 'Studio updates and shared decisions' },
  { id: 'launch', name: 'launch', topic: 'Launch milestones, reviews, and handoffs' },
  { id: 'design', name: 'design', topic: 'Design feedback and component decisions' },
];

const sampleNotes = [
  { id: 'launch-brief', title: 'Studio launch brief', project: 'Studio Launch', blocks: [
    { type: 'heading', text: 'What we are shipping' },
    { type: 'text', text: 'A workspace refresh that makes planning, reviews, and handoffs easier for the studio.' },
    { type: 'heading', text: 'Before launch' },
    { type: 'check', text: 'Agree on the homepage direction', done: false },
    { type: 'check', text: 'Share the launch brief', done: true },
  ] },
  { id: 'review-notes', title: 'Design review notes', project: 'Brand Systems', blocks: [
    { type: 'heading', text: 'Homepage review' },
    { type: 'text', text: 'Review the hierarchy on phone screens first. The primary action should stay visible when an agenda card opens.' },
    { type: 'check', text: 'Check the mobile layout with the team', done: false },
  ] },
  { id: 'weekly-ops', title: 'Weekly operating notes', project: 'Operations', blocks: [
    { type: 'heading', text: 'Friday retro' },
    { type: 'text', text: 'Bring one thing that worked and one change the team can try next week.' },
  ] },
];

const sampleMessages = [
  { id: 'm1', channel: 'studio', author: 'Nora Vega', initials: 'NV', time: '9:04 AM', text: 'Morning! The launch brief is ready for review.', note: 'launch-brief' },
  { id: 'm2', channel: 'studio', author: 'Jules Lee', initials: 'JL', time: '9:14 AM', text: 'I put the homepage review on the calendar. There’s time afterward to record feedback.', task: 'design' },
  { id: 'm3', channel: 'launch', author: 'Sam Kim', initials: 'SK', time: '10:20 AM', text: 'Let’s use the roadmap block to confirm owners and dependencies.', task: 'roadmap' },
  { id: 'm4', channel: 'design', author: 'Nora Vega', initials: 'NV', time: '10:28 AM', text: 'The review notes cover the mobile layouts and the task card states.', note: 'review-notes' },
];

const sampleMail = [
  { id: 'mail1', person: 'Nora Vega', initials: 'NV', time: '9:16 AM', subject: 'Launch brief for review', body: 'I’ve shared the studio launch brief. Please add any open questions so we can cover them at the next sync.', note: 'launch-brief', read: false, folder: 'inbox' },
  { id: 'mail2', person: 'Jules Lee', initials: 'JL', time: '8:42 AM', subject: 'Homepage review agenda', body: 'We’ll review the mobile composition, navigation, then the agenda cards. Please bring one decision you’d like to make.', task: 'design', read: false, folder: 'inbox' },
  { id: 'mail3', person: 'Sam Kim', initials: 'SK', time: 'Fri', subject: 'Notes from the last retro', body: 'The team agreed to keep meetings short and reserve time afterward for follow-up. The operating notes are attached.', note: 'weekly-ops', read: true, folder: 'inbox' },
];

// The only definition of a project. Name, tone, team, and art are read from here everywhere.
export const projectProfiles = [
  { name: 'Studio Launch', key: 'DL', tone: 'yellow', art: 'launch', team: ['AM', 'JL', 'SK'], owner: 'Sam Kim', summary: 'Plan the workspace release, coordinate reviews, and get launch materials ready.' },
  { name: 'Brand Systems', key: 'BS', tone: 'peach', art: 'design', team: ['NV', 'SK', 'AM'], owner: 'Nora Vega', summary: 'Build the visual system and review the homepage and shared components.' },
  { name: 'Operations', key: 'OP', tone: 'mint', art: 'ops', team: ['JL', 'NV'], owner: 'Jules Lee', summary: 'Keep the studio moving through research, planning, and retrospectives.' },
];

export function createSuiteState(saved) {
  return {
    notes: Array.isArray(saved?.notes) ? saved.notes : structuredClone(sampleNotes),
    messages: Array.isArray(saved?.messages) ? saved.messages : structuredClone(sampleMessages),
    mail: Array.isArray(saved?.mail) ? saved.mail : structuredClone(sampleMail),
  };
}

export function taskStage(task) {
  return task.status === 'done' ? 'Done' : task.stage === 'progress' ? 'In progress' : 'To do';
}

export function taskKey(task) {
  const prefix = projectProfiles.find(profile => profile.name === task.project)?.key || 'DM';
  const seeded = ['sync', 'design', 'roadmap', 'brief', 'audit', 'notes', 'demo', 'retro'].indexOf(task.id);
  return `${prefix}-${seeded < 0 ? (task.issueNumber || task.id.slice(-4).toUpperCase()) : 101 + seeded}`;
}
