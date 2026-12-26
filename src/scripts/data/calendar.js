// Reads iCalendar files (.ics). Events are worked out once into plain dates, so screens never deal with rules or time zones.
import { addDays, localDate, today } from '../core.js';

const limit = 5000;
const clock = date => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

// Files often name a time zone without describing it. The browser knows the usual names.
function inZone(time, zone) {
  const wall = Date.UTC(time.year, time.month - 1, time.day, time.hour, time.minute, time.second);
  let format;
  try { format = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); } catch { return time.toJSDate(); }
  const offset = at => { const part = Object.fromEntries(format.formatToParts(at).map(({ type, value }) => [type, Number(value)])); return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second) - at; };
  const guess = wall - offset(wall);
  return new Date(wall - offset(guess));
}

export async function readCalendar(source, { from = addDays(today, -90), to = addDays(today, 400) } = {}) {
  const { default: ICAL } = await import('ical.js');
  const parsed = ICAL.parse(source);
  const roots = (typeof parsed[0] === 'string' ? [parsed] : parsed).map(item => new ICAL.Component(item)).filter(item => item.name === 'vcalendar');
  if (!roots.length) throw new Error('This is not a calendar');
  const events = [];
  const add = (item, start, end, allDay) => {
    const entry = { title: String(item.summary || 'Busy').slice(0, 200), place: String(item.location || '').slice(0, 200) };
    if (allDay) {
      for (let day = start, count = 0; (day < end || !count) && count < 62; day = addDays(day, 1), count += 1) if (day >= from && day <= to) events.push({ ...entry, date: day, time: '', duration: 0 });
      return;
    }
    // Something that runs past midnight is shown on each of its days.
    for (let at = start, count = 0; (at < end || !count) && count < 62; count += 1) {
      const midnight = new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1);
      const stop = end < midnight ? end : midnight;
      const date = localDate(at);
      if (date >= from && date <= to) events.push({ ...entry, date, time: clock(at), duration: Math.max(0, Math.round((stop - at) / 60000)) });
      at = midnight;
    }
  };
  for (const root of roots) {
    const zones = new Map(root.getAllSubcomponents('vtimezone').map(zone => [zone.getFirstPropertyValue('tzid'), new ICAL.Timezone(zone)]));
    const components = root.getAllSubcomponents('vevent').filter(item => item.getFirstProperty('dtstart'));
    const changed = components.filter(item => item.hasProperty('recurrence-id'));
    const uid = item => item.getFirstPropertyValue('uid');
    const convert = (time, name) => {
      const zone = zones.get(name);
      if (zone) { const copy = time.clone(); copy.zone = zone; return copy.toJSDate(); }
      return name && time.zone === ICAL.Timezone.localTimezone ? inZone(time, name) : time.toJSDate();
    };
    const zoneOf = item => item.component.getFirstProperty('dtstart').getFirstParameter('tzid');
    const put = (item, start, end) => {
      if (item.component.getFirstPropertyValue('status') === 'CANCELLED') return;
      if (start.isDate) add(item, start.toString(), end.toString(), true);
      else add(item, convert(start, zoneOf(item)), convert(end, zoneOf(item)), false);
    };
    for (const component of components.filter(item => !changed.includes(item))) {
      const event = new ICAL.Event(component, { exceptions: changed.filter(item => uid(item) === uid(component)) });
      if (!event.isRecurring()) { put(event, event.startDate, event.endDate); continue; }
      const steps = event.iterator();
      for (let next = steps.next(), count = 0; next && count < 40000 && events.length <= limit; next = steps.next(), count += 1) {
        if (next.toString().slice(0, 10) > addDays(to, 1)) break;
        if (next.toString().slice(0, 10) < addDays(from, -62)) continue;
        const { item, startDate, endDate } = event.getOccurrenceDetails(next);
        put(item, startDate, endDate);
      }
    }
    // A changed occurrence whose series is not in the file still happens.
    const masters = new Set(components.filter(item => !changed.includes(item)).map(uid));
    for (const component of changed.filter(item => !masters.has(uid(item)))) { const event = new ICAL.Event(component); put(event, event.startDate, event.endDate); }
  }
  events.sort((left, right) => (left.date + left.time).localeCompare(right.date + right.time));
  return { name: String(roots[0].getFirstPropertyValue('x-wr-calname') || '').slice(0, 60), events: events.slice(0, limit), cut: events.length > limit };
}
