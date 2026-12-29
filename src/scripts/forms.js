// Validation rules. A field is checked when the person leaves it and again on submit; a fixed field clears at once.
import { friendlyTime, minutes, timelineEnd, timelineStart } from './core.js';
import { announce } from './overlays.js';
import { formatDuration, parseDuration, parseTime, parseUrl } from './parse.js';

// Calendar apps hand out webcal:// addresses, which are ordinary web addresses.
export const calendarUrl = value => value.trim().replace(/^webcals?:/i, 'https:');
const required = message => value => value.trim() ? '' : message;
const rules = {
  'task-form': {
    title: required('Enter a title.'),
    time: (value, form) => {
      if (!form.elements.date.value) return '';
      const time = parseTime(value);
      if (!time) return 'Enter a time, such as 9:30 or 2pm.';
      if (minutes(time) < timelineStart) return 'The calendar starts at 7:00 AM.';
      const length = parseDuration(form.elements.duration.value) || 0;
      return minutes(time) + length > timelineEnd ? 'This must end by 11:00 PM.' : '';
    },
    duration: value => {
      const length = parseDuration(value);
      return length === null ? 'Enter a length, such as 45m or 1h 30m.' : length < 15 || length > 600 ? 'Use a length from 15m to 10h.' : '';
    },
    url: value => !value.trim() || parseUrl(value) ? '' : 'Enter a web address, such as example.com.',
    repeat: (value, form) => value && !form.elements.date.value ? 'Give it a date to repeat from.' : '',
  },
  'calendar-form': { url: value => parseUrl(calendarUrl(value)) ? '' : 'Enter the address of a calendar.' },
  'project-form': { name: required('Enter a name.') },
  'file-form': {
    url: value => parseUrl(value) ? '' : 'Enter a web address, such as example.com.',
    name: (value, form) => value.trim() || form.elements.url ? '' : 'Enter a name.',
  },
  'card-form': { text: required('Write something first.') },
  'person-form': { name: required('Enter a name.') },
  'invite-form': {},
  'password-form': { current: required('Enter your current password.'), password: value => value.length < 10 ? 'Use at least 10 characters.' : '' },
  'door-form': {
    code: required('Enter the setup code.'), team: required('Enter a team name.'), name: required('Enter your name.'),
    email: value => /^[^\s@]+@[^\s@]+$/.test(value.trim()) ? '' : 'Enter an email, such as name@example.com.',
    password: (value, form) => !value ? 'Enter a password.' : value.length < 10 && form.elements.password.autocomplete === 'new-password' ? 'Use at least 10 characters.' : '',
  },
  'profile-form': { name: required('Enter a name.') },
};

export function setFieldMessage(form, name, error) {
  const wrapper = form.querySelector(`[data-field="${name}"]`);
  const control = form.elements[name];
  if (!wrapper || !control) return;
  const message = wrapper.querySelector('.field-message');
  wrapper.toggleAttribute('data-invalid', Boolean(error));
  control.setAttribute('aria-invalid', String(Boolean(error)));
  message.textContent = error || message.dataset.help;
}

export function checkField(control) {
  const { form, name } = control;
  const rule = rules[form?.id]?.[name];
  if (!rule) return '';
  const error = rule(control.value, form);
  setFieldMessage(form, name, error);
  return error;
}

// Show the tidy version of what was typed: "2pm" becomes "2:00 PM".
export function tidyField(control) {
  if (!['task-form', 'file-form'].includes(control.form?.id) || checkField(control)) return;
  if (control.name === 'url' && control.value) control.value = parseUrl(control.value);
  if (control.name === 'time' && parseTime(control.value)) control.value = friendlyTime(parseTime(control.value));
  if (control.name === 'duration') control.value = formatDuration(parseDuration(control.value));
}

export function checkForm(form) {
  const invalid = Object.keys(rules[form.id] || {}).filter(name => form.elements[name] && checkField(form.elements[name]));
  if (!invalid.length) return true;
  const first = form.elements[invalid[0]];
  first.closest('details')?.setAttribute('open', '');
  first.focus();
  // Focus is often already there, and then nothing else reads the message out.
  announce(first.closest('.field')?.querySelector('.field-message').textContent || '');
  return false;
}
