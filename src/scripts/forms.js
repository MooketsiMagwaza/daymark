// Validation rules. A field is checked when the person leaves it and again on submit; a fixed field clears at once.
import { friendlyTime, minutes, timelineEnd, timelineStart } from './data.js';
import { formatDuration, parseDuration, parseTime } from './parse.js';

const required = message => value => value.trim() ? '' : message;
const rules = {
  'task-form': {
    title: required('Enter a title.'),
    time: (value, form) => {
      if (!form.elements.date.value) return '';
      const time = parseTime(value);
      if (!time) return 'Enter a time, such as 9:30 or 2pm.';
      if (minutes(time) < timelineStart) return 'The timeline starts at 8:00 AM.';
      const length = parseDuration(form.elements.duration.value) || 0;
      return minutes(time) + length > timelineEnd ? 'This must end by 6:00 PM.' : '';
    },
    duration: value => {
      const length = parseDuration(value);
      return length === null ? 'Enter a length, such as 45m or 1h 30m.' : length < 15 || length > 600 ? 'Use a length from 15m to 10h.' : '';
    },
  },
  'mail-form': { person: required('Enter a recipient.'), subject: required('Enter a subject.'), body: required('Write a message.') },
  'thread-form': { text: required('Write a reply.') },
  'profile-form': { name: required('Enter a display name.') },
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
  if (control.form?.id !== 'task-form' || checkField(control)) return;
  if (control.name === 'time' && parseTime(control.value)) control.value = friendlyTime(parseTime(control.value));
  if (control.name === 'duration') control.value = formatDuration(parseDuration(control.value));
}

export function checkForm(form) {
  const invalid = Object.keys(rules[form.id] || {}).filter(name => checkField(form.elements[name]));
  if (!invalid.length) return true;
  const first = form.elements[invalid[0]];
  first.closest('details')?.setAttribute('open', '');
  first.focus();
  return false;
}
