import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, parseDuration, parseTime } from '../src/scripts/parse.js';

test('times accept what people type', () => {
  const cases = { '9': '09:00', '930': '09:30', '9:30': '09:30', '9:30am': '09:30', '2pm': '14:00', '2': '14:00', '2:15 p.m.': '14:15', '14:00': '14:00', '1400': '14:00', noon: '12:00', '12am': '00:00', '12 PM': '12:00', '09:00': '09:00', '06:00': '06:00' };
  for (const [typed, stored] of Object.entries(cases)) assert.equal(parseTime(typed), stored, typed);
});
test('unclear times are refused, not guessed', () => {
  for (const typed of ['', 'later', '25:00', '9:75', '13pm', '0am', null]) assert.equal(parseTime(typed), null, String(typed));
});
test('durations accept hours, minutes, and both', () => {
  const cases = { 45: 45, '45m': 45, '45 min': 45, '1h': 60, '1.5h': 90, '1,5 hours': 90, '1h 30m': 90, '1h30': 90, '1:30': 90 };
  for (const [typed, stored] of Object.entries(cases)) assert.equal(parseDuration(typed), stored, typed);
  assert.equal(parseDuration('soon'), null);
});
test('a formatted duration parses back to itself', () => {
  for (const total of [15, 45, 60, 75, 90, 120, 600]) assert.equal(parseDuration(formatDuration(total)), total);
});
