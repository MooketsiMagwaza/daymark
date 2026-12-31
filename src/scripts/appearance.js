// Native cursors keep the pointer hotspot at the device position, even on a busy frame.
let lastPalette;
export function updatePointer({ accentPointer, palette }) {
  const root = document.documentElement;
  if (!accentPointer) {
    if (lastPalette) {
      root.removeAttribute('data-accent-pointer');
      root.style.removeProperty('--pointer-arrow');
      root.style.removeProperty('--pointer-hand');
      lastPalette = undefined;
    }
    return;
  }
  if (palette === lastPalette) return;
  lastPalette = palette;
  const accent = getComputedStyle(root).getPropertyValue('--accent').trim();
  const cursor = (path, x, y, fallback) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="30" viewBox="0 0 28 30"><path d="${path}" stroke="black" stroke-linejoin="round" stroke-width="4"/><path d="${path}" fill="${accent}" stroke="white" stroke-linejoin="round" stroke-width="2"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${x} ${y}, ${fallback}`;
  };
  root.style.setProperty('--pointer-arrow', cursor('M3 3L22 16L14 17L18 25L14 27L10 19L4 24Z', 3, 3, 'auto'));
  root.style.setProperty('--pointer-hand', cursor('M9 16V5a2 2 0 0 1 4 0v8a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v5l-3 7H11l-8-9q-1-4 3-3l3 3Z', 11, 3, 'pointer'));
  root.dataset.accentPointer = '';
}
