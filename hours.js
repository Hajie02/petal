// OJT hours. A day that she worked has `in` and `out`, like "08:00", and `rest` in minutes only when she picked her own lunch break.
// shortcut: a shift must end on the day it starts, add a next-day time out when she has a night duty
const minutesOf = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const plus = (id, n) => { const [y, m, d] = id.split('-').map(Number), at = new Date(y, m - 1, d + n); return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`; };
const weekday = id => { const [y, m, d] = id.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };

export const shift = d => (d?.in && d.out ? minutesOf(d.out) - minutesOf(d.in) : 0); // below 0 when she mixed them up
export const lunch = d => d.rest ?? (shift(d) > 300 ? 60 : 0); // more than 5 hours usually has a 1-hour lunch
export const worked = d => Math.max(0, shift(d) - lunch(d ?? {}));
export const hm = minutes => `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;

// Minutes done and left, and when she may finish. `goal` and `before` are hours, `before` is what she had before Petal.
export function progress(days, { goal = 0, before = 0, today }) {
  const logged = days.filter(d => worked(d)), here = logged.reduce((sum, d) => sum + worked(d), 0), done = here + Math.round(before * 60), left = Math.max(0, goal * 60 - done);
  const more = Math.ceil(left / (logged.length ? here / logged.length : 480));
  // The days of the week she works, once there are enough to tell. Until then Monday to Friday.
  const week = new Set(logged.length < 5 ? [1, 2, 3, 4, 5] : logged.map(d => weekday(d.id))), free = new Set(days.filter(d => ['Day off', 'Holiday'].includes(d.label)).map(d => d.id));
  let end = days.some(d => d.id === today && d.out) ? today : plus(today, -1);
  if (left && more <= 700) for (let n = more; n;) { end = plus(end, 1); if (week.has(weekday(end)) && !free.has(end)) n--; }
  return { count: logged.length, done, left, more, part: goal ? Math.min(1, done / (goal * 60)) : 0, end: left && more <= 700 ? end : undefined };
}
