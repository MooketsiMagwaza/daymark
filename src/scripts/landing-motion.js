// Scrolling moves the landing page through its day. It only reads the scroll position and sets a few custom properties;
// CSS does the rest, and turns it off for people who prefer less motion.
const opens = 6 * 60 + 40;
const closes = 22 * 60;
const clamp = value => Math.max(0, Math.min(1, value));
let queued = false;

function update() {
  queued = false;
  const page = document.querySelector('[data-landing]');
  if (!page) return;
  const height = innerHeight;
  const minutes = Math.round((opens + clamp(scrollY / (document.documentElement.scrollHeight - height)) * (closes - opens)) / 5) * 5;
  const hour = Math.floor(minutes / 60);
  page.querySelector('.landing-clock').textContent = `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
  // 0 when a section's top reaches the bottom of the window, 1 when its end does the same.
  for (const section of page.querySelectorAll('[data-progress]')) {
    const box = section.getBoundingClientRect();
    if (box.bottom > -height && box.top < 2 * height) section.style.setProperty('--p', clamp((height - box.top) / box.height).toFixed(4));
  }
  // The strip behind the scrollbar takes the colour of whatever is on screen.
  const shown = [...page.querySelectorAll('section:not(.bands), .band, .landing-evening')].findLast(section => { const box = section.getBoundingClientRect(); return box.top <= height / 2 && box.bottom > height / 2; });
  if (shown) document.documentElement.style.setProperty('--strip', getComputedStyle(shown).backgroundColor);
  const story = page.querySelector('.story');
  const chapters = [...story.querySelectorAll('.story-chapter')];
  // On a phone the picture covers the top of the window, so a chapter starts lower down.
  const line = height * (innerWidth <= 860 ? .75 : .6);
  const step = chapters.findLastIndex(chapter => chapter.getBoundingClientRect().top < line);
  story.dataset.step = Math.max(0, step);
}
export function moveLanding() { if (!queued) { queued = true; requestAnimationFrame(update); } }
addEventListener('scroll', moveLanding, { passive: true });
addEventListener('resize', moveLanding, { passive: true });
