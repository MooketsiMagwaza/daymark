// The header is a pull handle on small screens. The body still has native scrolling.
// Use the same dismissal path as Close, including draft recovery and focus return.
export function setupSheets(dismiss) {
  const sheet = document.getElementById('dialog');
  const small = matchMedia('(max-width: 560px)');
  let pull;
  function end() {
    if (!pull) return;
    const { header, id } = pull;
    pull = null;
    sheet.style.removeProperty('translate');
    delete sheet.dataset.pulling;
    if (header.hasPointerCapture(id)) header.releasePointerCapture(id);
  }
  sheet.addEventListener('pointerdown', event => {
    if (pull) { end(); return; }
    if (!small.matches || !event.isPrimary || event.pointerType === 'mouse' || event.button !== 0) return;
    const header = event.target.closest('dialog:is([data-kind=panel], [data-kind=form]) > .dialog-header');
    if (!header || event.target.closest('button, a, input, textarea, select') || sheet.querySelector('#popover:not([hidden])')) return;
    const id = event.pointerId;
    header.setPointerCapture(id);
    pull = { header, id, x: event.clientX, y: event.clientY, threshold: Math.min(100, Math.max(56, sheet.offsetHeight / 4)) };
  });
  sheet.addEventListener('pointermove', event => {
    if (pull?.id !== event.pointerId) return;
    const dy = event.clientY - pull.y;
    if (!pull.header.isConnected || Math.abs(event.clientX - pull.x) > Math.max(12, dy)) { end(); return; }
    if (dy < 6 && !sheet.hasAttribute('data-pulling')) return;
    sheet.dataset.pulling = '';
    sheet.style.translate = `0 ${Math.max(0, dy)}px`;
  });
  sheet.addEventListener('pointerup', event => {
    if (pull?.id !== event.pointerId) return;
    const close = pull.header.isConnected && sheet.open && sheet.hasAttribute('data-pulling') &&
      event.clientY - pull.y >= pull.threshold;
    end();
    if (close) dismiss();
  });
  for (const name of ['pointercancel', 'lostpointercapture', 'close']) sheet.addEventListener(name, end);
  small.addEventListener('change', end);
  window.addEventListener('blur', end);
}
