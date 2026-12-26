// Accept what people type, store one format. Each parser returns null when it cannot tell what was meant.

export function parseTime(text) {
  const match = String(text ?? '').trim().toLowerCase().replace(/\./g, '').match(/^(\d{1,2})(?::?(\d{2}))?\s*(am|pm|a|p)?$/) ||
    (/^noon$/i.test(String(text).trim()) ? [null, '12', '00', 'pm'] : null);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const half = match[3]?.[0];
  if (minute > 59 || hour > 23 || (half && (hour > 12 || hour < 1))) return null;
  if (half === 'p' && hour < 12) hour += 12;
  if (half === 'a' && hour === 12) hour = 0;
  // Without am or pm, 1 to 6 means the afternoon: the workday runs from 8 AM to 6 PM.
  if (!half && hour >= 1 && hour <= 6 && !/^0/.test(match[1])) hour += 12;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function parseDuration(text) {
  const value = String(text ?? '').trim().toLowerCase().replace(',', '.');
  let match = value.match(/^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)(?:\s*(\d+)\s*(?:m|min|mins|minutes)?)?$/);
  if (match) return Math.round(Number(match[1]) * 60) + Number(match[2] || 0);
  match = value.match(/^(\d+):(\d{2})$/);
  if (match) return Number(match[1]) * 60 + Number(match[2]);
  match = value.match(/^(\d+)\s*(?:m|min|mins|minutes)?$/);
  return match ? Number(match[1]) : null;
}

export function formatDuration(total) {
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return [hours && `${hours}h`, rest && `${rest}m`].filter(Boolean).join(' ') || '0m';
}
