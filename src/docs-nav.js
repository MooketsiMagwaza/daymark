// The build docs at /docs/: what is listed, in what order. Paths are from the top of the project.
export const docsNav = [
  { group: 'Start', pages: [
    { slug: 'setup', title: 'Set up', file: 'docs/build/SETUP.md', about: 'Run it, and the commands worth knowing' },
    { slug: 'architecture', title: 'Architecture', file: 'docs/ARCHITECTURE.md', about: 'Which file owns what, and how data moves' },
    { slug: 'server', title: 'Team server', file: 'docs/build/SERVER.md', about: 'Run it, put it online, and how changes meet' },
    { slug: "api", title: "Team API", file: "docs/build/API.md", about: "Sessions, roles, uploads, live events and errors" },
    { slug: "operations", title: "Launch and operations", file: "docs/build/OPERATIONS.md", about: "Solo and Teams, platform builds, monitoring and migrations" },
    { slug: 'packages', title: 'Packages', file: 'docs/build/PACKAGES.md', about: 'Everything it is built with, and why' },
    { slug: 'recipes', title: 'Recipes', file: 'docs/build/RECIPES.md', about: 'Add an action, a field, a screen, or a component' },
    { slug: 'contributing', title: 'Contributing', file: 'CONTRIBUTING.md', about: 'The promises every change keeps' },
  ] },
  { group: 'Design', pages: [
    { slug: 'design-language', title: 'Design language', file: 'DESIGN.md', about: 'The idea, the principles, the layout' },
    { slug: 'design-rules', title: 'Building a screen', file: '.claude/skills/daymark-design/SKILL.md', about: 'The steps, and the rules that settle most questions' },
    { slug: 'components', title: 'Components', file: 'docs/design/COMPONENTS.md', about: 'Every part and when to use it' },
    { slug: 'interactions', title: 'Interactions', file: 'docs/design/INTERACTIONS.md', about: 'What each click, key, and drag means' },
    { slug: 'tokens', title: 'Tokens', file: 'docs/design/TOKENS.md', about: 'Every color, size, and duration' },
    { slug: 'theming', title: 'Theming', file: 'docs/THEMING.md', about: 'Modes, accents, and contexts' },
    { slug: 'assets', title: 'Assets', file: 'docs/design/ASSETS.md', about: 'Artwork, fonts, and their rights' },
  ] },
  { group: 'Quality and release', pages: [
    { slug: 'testing', title: 'Testing', file: 'docs/build/TESTING.md', about: 'Five suites and what each one covers' },
    { slug: 'film', title: 'The film', file: 'docs/build/FILM.md', about: 'Form 01 on the home page and how the original film was made' },
    { slug: 'film-qa', title: 'Film production and review', file: 'docs/build/FILM-QA.md', about: 'A flexible checklist from the first idea to the exported cut' },
    { slug: 'film-review', title: 'Comparing cuts', file: 'docs/build/FILM-REVIEW.md', about: 'What changed across the stories and how to check a new shot' },
    { slug: 'releasing', title: 'Releasing', file: 'docs/build/RELEASING.md', about: 'Versions, installers, and the website' },
    { slug: 'changelog', title: 'Changelog', file: 'CHANGELOG.md', about: 'What changed' },
    { slug: 'dev-log', title: 'Dev log', file: 'DEVLOG.md', about: 'Why it changed, and how it was checked' },
  ] },
  { group: 'Product and research', pages: [
    { slug: 'direction', title: 'Direction', file: 'docs/product/DIRECTION.md', about: 'The problem, the solution, and what we optimise for' },
    { slug: 'roadmap', title: 'Roadmap', file: 'ROADMAP.md', about: 'What comes next, and when' },
    { slug: 'versions', title: 'Versions', file: 'docs/VERSIONS.md', about: 'What the numbers and the names mean' },
    { slug: 'decisions', title: 'Decisions', file: 'docs/decisions/README.md', about: 'What was chosen, why, and what it costs' },
    { slug: 'decision-1', title: 'One interface, three ways to save', file: 'docs/decisions/01-three-ways-to-save.md', about: 'Decision 1' },
    { slug: 'decision-2', title: 'Plain JavaScript, no framework', file: 'docs/decisions/02-no-framework.md', about: 'Decision 2' },
    { slug: 'decision-3', title: 'A server without packages', file: 'docs/decisions/03-server-without-packages.md', about: 'Decision 3' },
    { slug: 'decision-4', title: 'Changes merge by field', file: 'docs/decisions/04-merge-by-field.md', about: 'Decision 4' },
    { slug: 'decision-5', title: 'One screen that does not scroll away', file: 'docs/decisions/05-one-fixed-screen.md', about: 'Decision 5' },
    { slug: 'decision-6', title: 'One thing lit at a time', file: 'docs/decisions/06-one-thing-lit.md', about: 'Decision 6' },
    { slug: 'engine', title: 'The engine', file: 'docs/product/ENGINE.md', about: 'What runs underneath, what it can carry, and what to build next' },
    { slug: 'work-orders', title: 'Work orders', file: 'docs/WORK_ORDERS.md', about: 'The build board, and what to do next' },
    { slug: 'mind-maps', title: 'Mind maps', file: 'docs/product/MINDMAP.md', about: 'How the mind map works, and the choices behind it' },
    { slug: 'landing-page', title: 'Landing page', file: 'docs/research/LANDING.md', about: 'What award winners do, and what we took' },
    { slug: 'patterns', title: 'Interface patterns', file: 'docs/research/PATTERNS.md', about: 'How leading apps handle the basics' },
    { slug: 'prompts', title: 'Artwork prompts', file: 'docs/design/ARTWORK_PROMPTS.md', about: 'What the pictures were made from' },
  ] },
  { group: 'For people using it', pages: [
    { slug: 'walkthrough', title: 'Walkthrough', file: 'docs/guide/README.md', about: 'One project from start to finish' },
    { slug: 'help', title: 'Help', file: 'docs/guide/HELP.md', about: 'Every topic in the app' },
    { slug: 'questions', title: 'Questions', file: 'docs/guide/FAQ.md', about: 'The FAQ' },
    { slug: 'life-of-a-record', title: 'Life of a record', file: 'docs/guide/LIFECYCLE.md', about: 'What can happen to each kind, and its test' },
  ] },
];
export const docsPages = docsNav.flatMap(({ group, pages }) => pages.map(page => ({ ...page, group })));

// Kept in the project, but about versions that no longer exist or the first request.
export const leftOut = ['docs/product/DIRECTION-0.5.md', 'docs/README.md', 'docs/architecture/', 'docs/audit/'];
