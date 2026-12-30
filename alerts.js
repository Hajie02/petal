// When reminders come up. A classic script, because both the page and sw.js load it. Taken from Glam Book's alerts.js.
// The sender is Glam Book's (its push/worker.js). It gets due times and the phone's push address, never the words.
const PUSH_URL = 'https://glam-book-push.glambook.workers.dev';
const PUSH_KEY = 'BJ4Dr7DTyMeyCmhN-zTZ1WofCkaz8KXoPBj2kro7KVydqgdTo2aRFFA6JgHU9Y3oXJNqHpCXKk6PUw5ZqBOKBdU';
const REPEAT_AHEAD = 60 * 86400000; // how far ahead repeating reminders are sent to the sender. Opening the app adds more.

// The next time a repeating reminder comes up. `day` brings a monthly one back to the 31st after a shorter month.
function nextAt({ at, repeat, day }) {
  const [y, m, d] = at.slice(0, 10).split('-').map(Number);
  const next = repeat === 'month' ? new Date(y, m, Math.min(day ?? d, new Date(y, m + 1, 0).getDate()))
    : new Date(y, m - 1, d + (repeat === 'week' ? 7 : 1));
  if (repeat === 'weekday') while (next.getDay() % 6 === 0) next.setDate(next.getDate() + 1);
  const pad = n => String(n).padStart(2, '0');
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}${at.slice(10)}`;
}
// One that was not ticked off moves to its latest time, so it never piles up.
function latestAt(n, now = Date.now()) {
  while (n.repeat && +new Date(nextAt(n)) <= now) n = { ...n, at: nextAt(n) };
  return n;
}
// Ticked off: the first time still to come.
function afterNow(n, now = Date.now()) {
  do n = { ...n, at: nextAt(n) }; while (+new Date(n.at) <= now);
  return n;
}
function timesOf(n, now) {
  const times = [n];
  for (let next; n.repeat; times.push(next)) {
    next = { ...n, at: nextAt(times.at(-1)) };
    if (+new Date(times.at(-1).at) > now && +new Date(next.at) > now + REPEAT_AHEAD) break;
  }
  return times;
}
// A reminder with `ring` is an alarm: it comes again each minute until she stops it (`quiet`) or snoozes it. Both belong to one time only, so a repeating one rings again the next day.
const RINGS = 5; // how many times it comes again
const RING_AHEAD = 14 * 86400000; // the sender takes 500 times, so far ones get one alert each. Opening the app adds more.
const ringAt = n => +new Date(n.snooze?.for === n.at ? n.snooze.until : n.at);
const ringing = (notes, now = Date.now()) => notes.filter(n => n.ring && !n.done && n.quiet !== n.at && ringAt(n) <= now && now < ringAt(n) + (RINGS + 1) * 60000);
const alerts = (notes, now = Date.now()) => notes.filter(n => !n.done).flatMap(n => timesOf(n, now)).flatMap(n => {
  const one = { key: `${n.id} ${n.at}`, at: +new Date(n.at), title: `${n.emoji} ${n.text}`, body: [n.ring && 'Tap to stop or snooze', n.more].filter(Boolean).join(' · ') || 'Reminder' }, start = ringAt(n);
  if (!n.ring || n.quiet === n.at || start > now + RING_AHEAD) return [one];
  return [one, ...Array.from({ length: RINGS + 1 }, (_, i) => start + i * 60000).filter(at => at !== one.at).map(at => ({ ...one, key: `${one.key} ${at}`, at, of: one.key }))];
});
// The number on the app's icon: what has come up and is not ticked off.
const overdue = (notes, now = Date.now()) => notes.filter(n => !n.done && +new Date(n.at) <= now + 30000).length;
// 30 seconds of slack for clocks that differ. A reminder older than a day is not announced any more, and of an alarm only the latest ring.
const dueAlerts = (notes, shown, now = Date.now()) =>
  alerts(notes, now).filter(a => a.at <= now + 30000 && a.at > now - (a.of ? 90000 : 86400000) && !shown.includes(a.key));
