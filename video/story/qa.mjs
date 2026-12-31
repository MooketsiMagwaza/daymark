// Runs inside the same page that the story renderer photographs. These checks
// cover this particular shot design. Other films can pick different geometry.
export function inspect({ T, TICKS, W, H }) {
  const el = s => document.querySelector(s);
  const box = s => (typeof s === 'string' ? el(s) : s).getBoundingClientRect();
  const limits = {};
  const check = (ok, label, frame) => {
    if (!ok) throw Error(label + ' at frame ' + frame);
  };
  const space = (name, value, f) => {
    check(value >= 0, name + ' missed by ' + (-value).toFixed(1) + ' px', f);
    limits[name] = Math.min(limits[name] ?? Infinity, Math.floor(value));
  };
  const click = T.lifts[2];
  window.draw(click);
  const before = box('#open-map');
  window.draw(click + 2);
  check(box('#open-map').width < before.width, 'No feedback on the link', click + 2);
  window.draw(T.stops[2]);
  const board = box('#canvas');
  check(board.width > W * .6 && board.left < W/2 && board.right > W/2, 'Map failed to arrive', T.stops[2]);
  window.draw(T.slam + 30);
  check(parseFloat(el('#map-links').style.strokeDashoffset) === 0, 'Incomplete branches', T.slam + 30);
  check(el('#map-art svg').outerHTML === el('.copy svg').outerHTML, 'Artwork changed', T.slam + 30);

  for (let f = T.pocket; f < T.gather; f++) {
    window.draw(f);
    const phone = box('#phone'), nav = box('#phone nav'), rows = [...document.querySelectorAll('#phone .job')];
    check(rows.length === TICKS.length, 'Checklist changed', f);
    for (const [i, row] of rows.entries()) {
      const card = box(row), label = box(row.querySelector('b'));
      space('card inset', Math.min(card.left - phone.left, phone.right - card.right), f);
      space('navigation clearance', nav.top - card.bottom, f);
      space('label to check', box(row.querySelector('i')).left - label.right, f);
      space('story controls', H - 340 - label.bottom, f);
      check(row.classList.contains('checked') === (TICKS[i] <= f), 'Wrong task checked', f);
    }
    const thumb = box('.copy:last-child'), panel = box('.summary');
    space('thumbnail', Math.min(thumb.left - panel.left, panel.bottom - thumb.bottom,
      thumb.top - panel.top, box('#count').left - thumb.right), f);
    const count = TICKS.filter(at => at <= f).length;
    check(el('#count').textContent === count + ' of ' + rows.length + ' done', 'Wrong count', f);
    const percent = parseInt(el('#percent').textContent);
    check(Math.abs(percent - parseFloat(el('.meter div').style.width)) < .51, 'Meter and text disagree', f);
  }
  check(el('#percent').textContent === '100%', 'Incomplete project', T.gather - 1);
  return { click, checkedFrames: T.gather - T.pocket, minimumClearancePixels: limits };
}
