import { THEMES, PEOPLE, startScene, stopScene, stillScenes } from './scene.js';
import { docx, bytesOf } from './docx.js';
import { FLOWERS, flowerDefs, petals } from './flowers.js';
import { understand, moved, best, lookOf, wants } from './understand.js';
import { askAI, hearAI, unsure, clear, HERE } from './ai.js';
import { LINES, pick as oneOf } from './smalltalk.js';
import { shift, lunch, worked, hm, progress } from './hours.js';

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pref = (key, value) => (value === undefined ? localStorage.getItem(`petal-${key}`) : localStorage.setItem(`petal-${key}`, value));

const icon = name => `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`; // drawn in index.html

const EMOJIS = [...'💄💋💅👗👠👜🎀💍🌸🌷🌻🍓🍰🧋☕🍜💼📋📝📚💻📞📧📷⏰🚌🏠🛒💊💧🏃🎂🎉💖⭐🔥✨🐱🐰🦋'];
const COLORS = { rose: '#ff8fb1', peach: '#ffb27d', lemon: '#f7cf4f', mint: '#6fd3a8', sky: '#74bdf5', lilac: '#b79bf2' };
const REPEATS = { '': 'Never', day: 'Every day', weekday: 'Weekdays', week: 'Every week', month: 'Every month' };

// --- storage: everything stays in this phone's IndexedDB. Photos have their own store: { id, blob, added } ---
const ask = r => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
// Versions 1 and 2 kept each photo as text inside its reminder or narrative, so saving one word wrote every photo again.
function movePhotos(t) {
  const move = url => {
    const id = crypto.randomUUID();
    t.objectStore('photos').put({ id, blob: new Blob([bytesOf(url)], { type: 'image/jpeg' }), added: Date.now() });
    return id;
  };
  const change = (store, edit) => {
    t.objectStore(store).openCursor().onsuccess = ({ target: { result: c } }) => { if (c) { c.update(edit(c.value)); c.continue(); } };
  };
  change('notes', n => ({ ...n, photos: n.photos.map(move) }));
  change('stories', s => ({ ...s, html: s.html.replace(/ src="(data:[^"]+)"/g, (_, url) => ` data-photo="${move(url)}"`) }));
}
const db = await (() => {
  const r = indexedDB.open('petal', 4);
  r.onupgradeneeded = e => {
    ['notes', 'meta', 'stories', 'photos', 'days'].filter(s => !r.result.objectStoreNames.contains(s)).forEach(s => r.result.createObjectStore(s, { keyPath: 'id' }));
    if (e.oldVersion && e.oldVersion < 3) movePhotos(r.transaction);
  };
  return ask(r);
})().catch(e => {
  $('#view').textContent = 'Cannot open storage on this device. Turn off Private Browsing and try again.';
  throw e;
});
db.onversionchange = () => db.close(); // lets a newer version, open elsewhere, upgrade the storage

let notes = [], stories = [], days = [], mine, frame; // `mine` is her own background: { id, file }. `frame` is the photo on Home: { id, photo }
async function load() {
  const t = db.transaction(['notes', 'stories', 'days', 'meta']), every = s => ask(t.objectStore(s).getAll());
  const [all, written, marked, background, framed] = await Promise.all([every('notes'), every('stories'), every('days'), ...['background', 'frame'].map(id => ask(t.objectStore('meta').get(id)))]);
  days = marked;
  stories = written.sort((a, b) => b.created - a.created);
  notes = all.map(n => (n.done ? n : latestAt(n))).sort((a, b) => a.at.localeCompare(b.at));
  mine = background;
  frame = framed;
  navigator.setAppBadge?.(overdue(notes)).catch(() => {}); // iPhone shows it once alerts are allowed
}
// Returns false when nothing was saved.
async function commit(store, change) {
  try {
    await new Promise((resolve, reject) => {
      const t = db.transaction(store, 'readwrite');
      t.oncomplete = resolve;
      t.onabort = t.onerror = () => reject(t.error);
      change(t.objectStore(store));
    });
  } catch (e) {
    say(`Not saved. ${e?.message || 'Storage may be full.'}`);
    return false;
  }
  return true;
}
async function write(store, change) {
  if (!await commit(store, change)) return false;
  await load();
  render();
  syncPush();
  return true;
}
const put = n => write('notes', s => s.put(n));

// --- photos: pages hold only an id, <img data-photo="id">, and this brings in the picture ---
const photoBlob = async id => (await ask(db.transaction('photos').objectStore('photos').get(id)))?.blob;
const photoUrls = new Map();
async function showPhotos(root) {
  await Promise.all([...root.querySelectorAll('img[data-photo]:not([src])')].map(async img => {
    const id = img.dataset.photo;
    if (!photoUrls.has(id)) {
      const blob = await photoBlob(id);
      if (!blob) return void (img.alt = 'Photo is missing');
      photoUrls.set(id, URL.createObjectURL(blob));
    }
    img.src = photoUrls.get(id);
  }));
}
// Shrinks and saves one picked file. Returns { id, width, height }, or nothing when it did not work.
async function keepPhoto(file, turned) {
  let photo;
  try { photo = await shrink(file, turned); } catch { return void say(`Cannot open ${file.name}`); }
  const id = crypto.randomUUID();
  if (await commit('photos', s => s.put({ id, blob: photo.blob, added: Date.now() }))) return { id, width: photo.width, height: photo.height };
}
// Once per start: removes photos that nothing uses. They wait a day, for a form still open in another window.
function clearPhotos() {
  const used = new Set([frame?.photo, ...notes.flatMap(n => n.photos), ...stories.flatMap(s => [...s.html.matchAll(/data-photo="([^"]+)"/g)].map(m => m[1]))]);
  return commit('photos', s => {
    s.openCursor().onsuccess = ({ target: { result: c } }) => {
      if (!c) return;
      if (!used.has(c.key) && c.value.added < Date.now() - 86400000) c.delete();
      c.continue();
    };
  });
}

// Sheets can open on top of each other. The one opened last is in front.
let layer = 0;
const lift = d => { d.dataset.layer = ++layer; d.showModal(); };
const front = () => [...document.querySelectorAll('dialog[open]')].sort((a, b) => a.dataset.layer - b.dataset.layer).at(-1) ?? document.body;
let toastTimer, toastRun;
function say(text, label, run) {
  const t = $('#toast');
  front().append(t); // an open sheet covers the page, so the message sits inside it
  $('#toast-text').textContent = text;
  $('#toast-action').textContent = label ?? '';
  $('#toast-action').hidden = !label;
  toastRun = run;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, run ? 8000 : 4000);
}

// --- dates: local time as text, like "2026-12-30T15:00" ---
const pad = n => String(n).padStart(2, '0');
const stamp = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const today = (add = 0) => { const d = new Date(); d.setDate(d.getDate() + add); return stamp(d).slice(0, 10); };
const clock = d => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const dayName = date => ({ [today(-1)]: 'Yesterday', [today()]: 'Today', [today(1)]: 'Tomorrow' })[date] ?? new Date(`${date}T00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const when = at => `${dayName(at.slice(0, 10))}, ${clock(new Date(at))}`;
const inWords = (date, on = '') => dayName(date).replace(/^(?:Today|Tomorrow|Yesterday)$|^/, x => x.toLowerCase() || on); // "tomorrow", "on Mon, Jan 4"

// --- screens ---
let tab = 'home';
const isLate = n => !n.done && n.at <= stamp();
const ticked = n => (n.repeat ? { ...afterNow(n), doneAt: Date.now() } : { ...n, done: true, doneAt: Date.now() });
const snoozed = n => (!n.done && n.snooze?.for === n.at && n.quiet !== n.at && ringAt(n) > Date.now() ? `Snoozed to ${clock(new Date(n.snooze.until))}` : '');
const card = n => `<article class="note${n.done ? ' done' : ''}" style="--c:${COLORS[n.color]}">
  <button class="open" data-act="edit" data-id="${esc(n.id)}"><span class="emoji" aria-hidden="true">${esc(n.emoji)}</span>
    <span class="words"><b>${esc(n.text)}</b><small class="${isLate(n) ? 'late' : ''}">${[when(n.at), n.repeat && REPEATS[n.repeat], n.ring && (snoozed(n) || 'Alarm')].filter(Boolean).map((t, i, all) => `<span class="bit">${t}${all[i + 1] ? ' ·' : ''}</span>`).join(' ')}</small>${n.more ? `<small class="more">${esc(n.more)}</small>` : ''}</span>
    ${n.photos.length ? `<span class="thumb"><img data-photo="${esc(n.photos[0])}" alt="">${n.photos.length > 1 ? `<i>${n.photos.length}</i>` : ''}</span>` : ''}</button>
  <button class="tick" data-act="tick" data-id="${esc(n.id)}" aria-pressed="${!!n.done}" aria-label="${esc(n.text)}, done"><span>${n.done ? icon('done') : ''}</span></button></article>`;
const section = (title, rows) => (rows.length ? `<h2>${title}</h2>${rows.map(card).join('')}` : '');
const peek = s => {
  const page = new DOMParser().parseFromString(s.html, 'text/html');
  return { photos: page.images, words: [...page.body.children].map(p => p.textContent.trim()).filter(Boolean).join(' ') };
};
const storyCard = s => {
  const { photos, words } = peek(s);
  return `<article class="note" style="--c:${COLORS.lilac}"><button class="open" data-act="story" data-id="${esc(s.id)}"><span class="emoji" aria-hidden="true">${icon('write')}</span>
    <span class="words"><b>${esc(s.title || 'Untitled')}</b><small>${when(stamp(new Date(s.edited)))}</small>${words ? `<small class="more">${esc(words.slice(0, 160))}</small>` : ''}</span>
    ${photos.length ? `<span class="thumb"><img data-photo="${esc(photos[0].dataset.photo)}" alt="">${photos.length > 1 ? `<i>${photos.length}</i>` : ''}</span>` : ''}</button></article>`;
};
// --- calendar: any day can have a label like "Day off", notes and OJT hours (see hours.js): { id: '2026-12-30', label, text, in, out, rest } ---
const MARKS = { 'Day off': ['cup', 'mint'], 'OJT day': ['badge', 'sky'], Holiday: ['gift', 'lemon'], Sick: ['fever', 'peach'], School: ['book', 'lilac'] };
const markOf = ({ label }) => { const [face, color] = MARKS[label] ?? (label ? ['tag', 'rose'] : ['note', 'lilac']); return { face: icon(face), color: COLORS[color] }; };
const longDay = d => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
let month = today().slice(0, 7), dayId; // `dayId` is the open day
// Every time a reminder comes up, repeats included, as far ahead as alerts.js looks.
const everyTime = () => notes.flatMap(n => (n.done ? [n] : timesOf(n, Date.now())));
const byDay = () => Object.groupBy(everyTime(), n => n.at.slice(0, 10));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
// One day: its number in a flower when it has a label, notes or is today, and a small petal for each reminder.
function dayCell(d, times, m, picked) { // `m` is the month on show, `picked` the chosen date when the form asks for one
  const id = stamp(d).slice(0, 10), day = days.find(x => x.id === id), mark = day && markOf(day), due = times[id] ?? [], left = due.filter(n => !n.done).length;
  const says = [longDay(d), day?.label, day?.text && 'has notes', worked(day) && hm(worked(day)), left && plural(left, 'reminder')].filter(Boolean).join(', ');
  return `<button type="button" data-act="${picked ? 'plan-day' : 'day'}" data-id="${id}"${picked ? ` aria-pressed="${id === picked}"` : ''} class="${d.getMonth() === m ? '' : 'other'}${mark ? ' marked' : ''}${left ? ' busy' : ''}"${mark ? ` style="--c:${mark.color}"` : ''}${id === today() ? ' aria-current="date"' : ''} aria-label="${esc(says)}">
    ${mark || id === today() || id === picked ? `<svg class="bloom" aria-hidden="true"><use href="#bloom-${m}"/></svg>` : ''}<span class="face"><b>${d.getDate()}</b>${mark?.face ?? ''}</span>
    <span class="due">${due.sort((a, b) => !!a.done - !!b.done).slice(0, 4).map(n => `<svg viewBox="-5 -9 10 9.4"${n.done ? ' class="past"' : ''}><use href="#petal"/></svg>`).join('')}</span></button>`;
}
function calendar(month, picked) {
  const act = picked ? 'plan-month' : 'month', [y, m] = month.split('-').map(Number), first = new Date(y, m - 1, 1), name = first.toLocaleDateString(undefined, { month: 'long' }), flower = FLOWERS[m - 1], times = byDay();
  const cells = Array.from({ length: 42 }, (_, i) => new Date(y, m - 1, i + 1 - first.getDay())).map(d => dayCell(d, times, m - 1, picked)).join('');
  const kinds = picked ? [] : Object.entries(Object.groupBy(days.filter(d => d.label && d.id.startsWith(month)), d => d.label));
  return `<div class="card cal" style="--f:${flower.color};--d:${flower.deep}">${flowerDefs(flower, m - 1)}
    <div class="cal-top"><span class="art" aria-hidden="true">${`<svg><use href="#art-${m - 1}"/></svg>`.repeat(4)}</span>
      <button type="button" data-act="${act}" data-id="0" aria-label="${name} ${y}, back to this month"><b>${name}</b><small>${y} · ${flower.name}</small></button>
      <button type="button" data-act="${act}" data-id="-1" aria-label="Previous month">${icon('left')}</button><button type="button" data-act="${act}" data-id="1" aria-label="Next month">${icon('right')}</button></div>
    <div class="cal-days"><span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>${cells}</div>
    ${kinds.length ? `<p class="legend">${kinds.map(([label, list]) => `<span style="--c:${markOf({ label }).color}">${markOf({ label }).face}${esc(label)} <b>${list.length}</b></span>`).join('')}</p>` : ''}</div>`;
}

// --- widgets on Home. She can hide each one in Themes ---
const WIDGETS = { week: 'This week, wide', ojt: 'OJT hours, wide', photo: 'My photo, tall', next: 'Next reminder, small', off: 'Next day off, small', report: 'My narrative, large' };
const hidden = () => (pref('hidden') ?? '').split(' ');
const daysTo = id => Math.round((new Date(`${id}T00:00`) - new Date(`${today()}T00:00`)) / 86400000);
const inDays = n => (n ? plural(n, 'day') : 'Today');
function until(at) {
  const minutes = Math.max(1, Math.ceil((new Date(at) - Date.now()) / 60000)), away = daysTo(at.slice(0, 10));
  return minutes < 60 ? `${minutes} min` : minutes < 1440 ? hm(minutes) : inDays(away);
}
const on = id => !hidden().includes(id);
function widgets(coming) { // `coming` is every open reminder that is not late, soonest first
  const now = new Date(), next = coming[0];
  const off = days.filter(d => ['Day off', 'Holiday'].includes(d.label) && d.id >= today()).sort((a, b) => a.id.localeCompare(b.id))[0];
  const week = () => {
    const times = byDay();
    return `<div class="card week">${flowerDefs(FLOWERS[now.getMonth()], now.getMonth())}<div class="cal-days">${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => `<span>${d}</span>`).join('')}
      ${Array.from({ length: 7 }, (_, i) => dayCell(new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay() + i), times, now.getMonth())).join('')}</div></div>`;
  };
  const small = (attrs, face, title, big, line) => `<button class="card widget" ${attrs}><small>${icon(face)}${title}</small><b>${big}</b><span>${line}</span></button>`;
  const photo = () => `<button class="card frame" data-act="frame" aria-label="${frame ? 'My photo, change it' : 'Add my photo'}">${frame ? `<img data-photo="${esc(frame.photo)}" alt="">` : `${icon('camera')}<b>Your photo here</b>`}</button>`;
  return `<div class="widgets">${on('week') ? week() : ''}${on('ojt') ? ojtWidget() : ''}${on('photo') ? photo() : ''}
    <div class="stack">${on('next') && next ? small(`data-act="edit" data-id="${esc(next.id)}" style="--c:${COLORS[next.color]}"`, 'clock', 'Next', until(next.at), `${esc(next.emoji)} ${esc(next.text)}`) : ''}
    ${on('off') ? (off ? small(`data-act="day" data-id="${off.id}" style="--c:${COLORS.mint}"`, 'cup', 'Next day off', inDays(daysTo(off.id)), new Date(`${off.id}T00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }))
      : small(`data-tab="all" style="--c:${COLORS.mint}"`, 'cup', 'Next day off', 'Not set', 'Pick a day')) : ''}</div></div>`;
}
// High on Home, because she times in and out every day.
function ojtWidget() {
  const ojt = days.filter(d => (d.label === 'OJT day' || worked(d)) && d.id <= today()), h = hoursNow(), now = days.find(d => d.id === today());
  return `<div class="card widget ojt" style="--c:${COLORS.sky}"><button class="count" data-act="hours"><small>${icon('badge')}OJT hours</small><b>${hm(h.done)}</b>
      <span>${h.goal ? (h.left ? `${hm(h.left)} left of ${h.goal}` : `All ${h.goal} hours done! 🎉`) : 'Tap to set your goal'}</span></button><button class="big punch" data-act="punch">${now?.out ? 'Edit today' : now?.in ? 'Time out' : 'Time in'}</button>
      <span class="garden" aria-hidden="true">${h.goal ? Array.from({ length: 10 }, (_, i) => `<svg viewBox="-9 -9 18 18"${h.part * 10 >= i + 1 ? '' : ' class="past"'}><use href="#flower"/></svg>`).join('') : '<svg viewBox="-9 -9 18 18"><use href="#flower"/></svg>'.repeat(Math.min(ojt.length, 24))}</span></div>`;
}
function storyWidget() { // under the reminders, so what she has to do comes first
  const last = stories.toSorted((a, b) => b.edited - a.edited)[0], { photos, words } = last ? peek(last) : {};
  return `<div class="widgets">${on('report') ? `<button class="card report" ${last ? `data-act="story" data-id="${esc(last.id)}"` : 'data-act="write"'}>${photos?.length ? `<img data-photo="${esc(photos[0].dataset.photo)}" alt="">` : ''}
      <span class="words"><small>${icon('write')}My narrative</small><b>${last ? esc(last.title || 'Untitled') : 'Start your report'}</b><span class="more">${last ? esc(words.slice(0, 200)) : 'Write about your OJT and add photos.'}</span>${last ? `<small>${when(stamp(new Date(last.edited)))}${photos.length ? ` · ${plural(photos.length, 'photo')}` : ''}</small>` : ''}</span></button>` : ''}</div>`;
}
function openDay(id) {
  const day = days.find(d => d.id === id) ?? { label: '', text: '' };
  dayId = id;
  document.body.append($('#toast')); // the next line would throw it away
  $('#day').innerHTML = `<header><b>${longDay(new Date(`${id}T00:00`))}</b><button class="save" data-act="day-close">Done</button></header>
    <div class="group"><div class="marks" role="group" aria-label="What kind of day">${Object.entries(MARKS).map(([label, [face]]) => `<button data-act="mark" data-id="${label}" aria-pressed="${label === day.label}">${icon(face)}${label}</button>`).join('')}</div>
      <label class="line"><input id="day-label" class="wide" maxlength="40" placeholder="Or type your own, like Team lunch" aria-label="What kind of day" autocomplete="off" value="${esc(day.label)}"></label></div>
    ${id <= today() ? '<h2>OJT hours</h2><div class="group" id="work"></div>' : ''}
    <h2>Notes</h2><div class="group"><label class="line"><textarea id="day-text" rows="4" placeholder="Anything to remember about this day" aria-label="Notes for this day">${esc(day.text)}</textarea></label></div>
    ${section('Reminders', everyTime().filter(n => n.at.startsWith(id)).sort((a, b) => a.at.localeCompare(b.at)))}
    ${id >= today() ? '<div class="group"><button class="line tint" data-act="day-add">+ Add reminder on this day</button></div>' : ''}`;
  work = { in: day.in, out: day.out, rest: day.rest };
  plan = { date: id, open: '' };
  drawWork();
  showPhotos($('#day'));
  lift($('#day'));
}
async function saveDay() {
  if (!dayId) return true;
  const id = dayId, label = $('#day-label').value.trim(), text = $('#day-text').value.trim(), old = days.find(d => d.id === id);
  if (label === (old?.label ?? '') && text === (old?.text ?? '') && ['in', 'out', 'rest'].every(k => work[k] === old?.[k])) return true;
  return commit('days', s => (label || text || work.in || work.out ? s.put({ ...old, id, label, text, ...work }) : s.delete(id)));
}

// --- OJT hours: time in, time out, and how many are left ---
let work, hoursMonth; // `work` has the times of the open day: { in, out, rest }
const goal = () => Number(pref('goal')) || 0, before = () => Number(pref('before')) || 0;
const hoursNow = () => ({ goal: goal(), ...progress(days, { goal: goal(), before: before(), today: today() }) });
const clockOf = time => clock(new Date(`2026-01-01T${time}`));
const timesOfDay = d => (d.in || d.out ? `${d.in ? clockOf(d.in) : 'No time in'} – ${d.out ? clockOf(d.out) : d.id === today() ? 'now' : 'no time out'}${worked(d) ? ` · ${hm(worked(d))}` : ''}` : '');
function drawWork(b) {
  if (!$('#work')) return;
  if (plan.open) work[plan.open] = plan.time;
  const row = (id, face, label) => `<button type="button" class="line pick" data-act="work" data-id="${id}" aria-expanded="${plan.open === id}">${icon(face)}<span>${label}</span><b>${work[id] ? clockOf(work[id]) : 'Not set'}</b></button>${plan.open === id ? flowerClock() : ''}`;
  $('#work').innerHTML = `${row('in', 'sun', 'Time in')}${row('out', 'moon', 'Time out')}
    ${!work.in || !work.out ? '' : shift(work) <= 0 ? '<p class="line wrong" role="alert">Time out must be later than time in. This day counts 0 hours.</p>'
      : `<div class="line pick">${icon('cup')}<span>Lunch break</span></div><div class="marks" role="group" aria-label="Lunch break">${[[0, 'None'], [30, '30 min'], [60, '1 hour'], [90, '1 h 30 min']].map(([n, label]) => `<button type="button" data-act="work-rest" data-id="${n}" aria-pressed="${lunch(work) === n}">${label}</button>`).join('')}</div>
        <div class="line pick">${icon('badge')}<span>This day counts</span><b>${hm(worked(work))}</b></div>`}
    ${work.in || work.out ? '<button type="button" class="line red" data-act="work-clear">Clear times</button>' : ''}`;
  if (b) $(`#work [data-act="${b.dataset.act}"][data-id="${b.dataset.id}"]`)?.focus({ preventScroll: true }); // it was drawn again
}
// Ask Petal and the Time in button save here. The rest of the day stays as it is.
const saveTimes = (id, times) => { const old = days.find(d => d.id === id); return swap('days', [[id, { text: '', ...old, id, label: old?.label || 'OJT day', ...times }]]); };
async function punch() {
  const id = today(), now = stamp().slice(11), day = days.find(d => d.id === id);
  if (day?.out) return openDay(id); // both are set, so she can change them there
  if (day?.in >= now) return say(day.in === now ? 'You just timed in.' : `Your time in is ${clockOf(day.in)}. Tap the day to change it.`);
  if (!await saveTimes(id, day?.in ? { out: now } : { in: now })) return;
  say(day?.in ? `Timed out. Today counts ${hm(worked(days.find(d => d.id === id)))}.` : `Timed in at ${clockOf(now)}`, 'Undo', back);
}
const TENTHS = petals({ n: 10, shape: 'round', w: 14.5 }).split('M').slice(1).map(d => `M${d}`);
function openHours() {
  hoursMonth = today().slice(0, 7);
  drawHours();
  if (!$('#hours').open) lift($('#hours'));
  document.querySelectorAll('.tenths path').forEach((el, i) => move(el, [{ scale: .2, opacity: 0 }, {}], { duration: 420, delay: i * 30, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }));
}
function drawHours() {
  const h = hoursNow(), now = days.find(d => d.id === today()), [y, m] = hoursMonth.split('-').map(Number), name = new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const rows = days.filter(d => (d.in || d.out) && d.id.startsWith(hoursMonth)).sort((a, b) => b.id.localeCompare(a.id));
  const near = h.end && new Date(`${h.end}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: h.end.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric' });
  document.body.append($('#toast')); // the next line would throw it away
  $('#hours').innerHTML = `<header><span></span><b>OJT hours</b><button data-act="hours-close">Close</button></header>
    <div class="group sum"><div class="tenths" role="img" aria-label="${h.goal ? `${Math.floor(h.part * 100)} percent done` : 'No goal yet'}"><svg viewBox="-50 -50 100 100">${TENTHS.map((d, i) => `<path d="${d}" style="--p:${Math.round(Math.min(1, Math.max(0, h.part * 10 - i)) * 100)}%"/>`).join('')}<circle r="25"/></svg><p><b>${h.goal ? `${Math.floor(h.part * 100)}%` : `${Math.floor(h.done / 60)} h`}</b><small>${h.goal ? 'in bloom' : 'so far'}</small></p></div>
      <p><b>${h.goal ? (h.left ? `${hm(h.left)} left` : 'You did it! 🎉') : 'How many hours do you need?'}</b><span>${h.goal ? `${hm(h.done)} of ${h.goal} hours` : 'Write it below, then every petal is 10 percent.'}</span>${near ? `<span>About ${plural(h.more, 'more day')}, near ${near}</span>` : ''}</p>
      <button class="big wide" data-act="punch">${now?.out ? 'Edit today' : now?.in ? 'Time out' : 'Time in'}</button>${now?.in ? `<small>Today: ${timesOfDay(now)}</small>` : ''}</div>
    <div class="group"><label class="line"><span>Hours I need</span><input id="goal" type="number" inputmode="numeric" min="0" max="5000" placeholder="486" value="${goal() || ''}"></label>
      <label class="line"><span>Hours before Petal</span><input id="before" type="number" inputmode="decimal" min="0" max="5000" step="any" placeholder="0" value="${before() || ''}"></label></div>
    <div class="group"><div class="line turn"><button data-act="hours-month" data-id="-1" aria-label="Previous month">${icon('left')}</button><b>${name}</b><button data-act="hours-month" data-id="1" aria-label="Next month">${icon('right')}</button></div>
      ${rows.map(d => `<button class="line log" data-act="day" data-id="${d.id}"><span class="words"><b>${new Date(`${d.id}T00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</b><small${worked(d) || d.id === today() ? '' : ' class="late"'}>${d.in ? clockOf(d.in) : 'No time in'} – ${d.out ? clockOf(d.out) : d.id === today() ? 'now' : 'no time out'}</small></span><b>${worked(d) || d.out ? hm(worked(d)) : '–'}</b></button>`).join('')}
      ${rows.length ? `<div class="line"><span>Total, ${plural(rows.filter(worked).length, 'day')}</span><b>${hm(rows.reduce((sum, d) => sum + worked(d), 0))}</b></div><button class="line tint" data-act="dtr">${icon('file')}Send as daily time record</button>` : '<p class="line">No hours this month. For a past day, tap it in Calendar and add its times.</p>'}</div>`;
}
// The daily time record as a Word file, through the same screen as a narrative.
function sendRecord() {
  const [y, m] = hoursMonth.split('-').map(Number), name = new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), h = hoursNow(), page = document.createElement('div'), blank = '_'.repeat(34);
  const rows = days.filter(d => (d.in || d.out) && d.id.startsWith(hoursMonth)).sort((a, b) => a.id.localeCompare(b.id));
  page.innerHTML = `<p>Name: ${pref('name') ? `<b>${esc(pref('name'))}</b>` : blank}</p><p>School: ${blank}</p><p>Company: ${blank}</p>
    <table><tr>${['Date', 'Time in', 'Time out', 'Break', 'Hours'].map(t => `<th>${t}</th>`).join('')}</tr>${rows.map(d => `<tr>${[new Date(`${d.id}T00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }), d.in ? clockOf(d.in) : '', d.out ? clockOf(d.out) : '', worked(d) && lunch(d) ? hm(lunch(d)).replace(/^0 h /, '') : '', worked(d) ? hm(worked(d)) : ''].map(t => `<td>${t}</td>`).join('')}</tr>`).join('')}
    <tr><th>Total</th><th></th><th></th><th>${plural(rows.filter(worked).length, 'day')}</th><th>${hm(rows.reduce((sum, d) => sum + worked(d), 0))}</th></tr></table>
    <p><br></p><p>Total hours so far: <b>${hm(h.done)}</b>${h.goal ? ` of ${h.goal} hours` : ''}</p><p>I certify that this record is true and correct.</p><p><br></p><p>Student: ${blank}</p><p>Supervisor: ${blank}</p><p>Date: ${blank}</p>`;
  openSend(`Daily Time Record, ${name}`, page, { ...lookNow(), gap: 1 });
}
// There is no Cancel: whatever she wrote is kept. Returns false when it could not be saved.
async function closeDay(anyway) {
  if (anyway !== true && !await saveDay()) return void say('Not saved. The phone’s storage may be full.', 'Close anyway', () => closeDay(true));
  dayId = null;
  plan = null;
  $('#day').close();
  await load();
  render();
  return true;
}
$('#day').addEventListener('cancel', e => { e.preventDefault(); closeDay(); });
$('#day').addEventListener('input', e => { if (e.target.id === 'day-label') pressMark(e.target.value.trim()); });
const pressMark = label => document.querySelectorAll('.marks button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === label));

// A link opened from Messenger, Facebook or Instagram shows inside that app, where nothing can be installed.
const IN_APP = /FB(?:AN|AV|_IAB)|Messenger|Instagram/.test(navigator.userAgent);
const INSTALL = IN_APP ? 'You cannot install me from here. Tap <b>•••</b>, then <b>Open in browser</b> or <b>Open in Safari</b>, and start there.'
  : navigator.standalone === false ? 'Tap <b>Share</b> (it may be under <b>•••</b>), then <b>Add to Home Screen</b>, and open Petal from there. Safari and the app save separately.' : '';
const installHint = () => (INSTALL ? `<p class="card">${INSTALL}</p>` : '');

const screens = {
  home() {
    const open = notes.filter(n => !n.done), late = open.filter(isLate), rest = open.filter(n => !isLate(n));
    const now = rest.filter(n => n.at.startsWith(today())), next = rest.filter(n => !n.at.startsWith(today())).slice(0, 3);
    const finished = notes.filter(n => n.doneAt >= +new Date(`${today()}T00:00`)).length, total = finished + late.length + now.length;
    const mark = days.find(d => d.id === today());
    return `<header class="hero"><button class="bell glass" data-act="alarm" aria-label="Alerts are ${pref('push') ? 'on' : 'off'}">${icon('bell')}${pref('push') ? '' : '<i></i>'}</button><p class="hello">Hi${pref('name') ? `, ${esc(pref('name'))}` : ' there'}! 🌸</p>
      <p class="clock">${clock(new Date())}</p><p>${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>${mark?.label ? `<p class="mark">${markOf(mark).face}${esc(mark.label)}</p>` : ''}</header>
      ${installHint()}<div class="askbar glass"><button data-act="chat"><b>Ask Petal</b><small>“Set me up 7:30 AM for my OJT”</small></button><button class="mic" data-act="chat-talk" aria-label="Talk to Petal">${icon('mic')}</button></div>${widgets(rest)}
      ${total ? `<div class="card day"><p><b>${finished} of ${total}</b> done today${finished === total ? ' 🎉' : ''}</p><progress max="${total}" value="${finished}" aria-label="Done today"></progress></div>` : ''}
      ${mark?.text ? `<button class="card memo" data-act="day" data-id="${mark.id}"><b>${icon('note')}Notes for today</b>${esc(mark.text)}</button>` : ''}
      ${section('Late', late)}${section('Today', now)}${section('Coming up', next)}
      ${open.length ? '' : '<div class="card empty"><p><b>Nothing to remember</b><br>Add your next OJT task, meeting or deadline.</p><button class="big" data-act="add">Add reminder</button></div>'}
      ${storyWidget()}`;
  },
  all() {
    const open = notes.filter(n => !n.done), done = notes.filter(n => n.done).sort((a, b) => b.doneAt - a.doneAt);
    return `<h1>Calendar</h1>${calendar(month)}${section('Late', open.filter(isLate))}${section('Coming up', open.filter(n => !isLate(n)))}${section('Done', done.slice(0, 20))}${done.length > 20 ? `<p class="foot">The latest 20 of ${done.length}.</p>` : ''}
      ${notes.length ? '' : '<div class="card empty"><p>No reminders yet.</p><button class="big" data-act="add">Add reminder</button></div>'}`;
  },
  story: () => `<h1>Narrative</h1>${stories.map(storyCard).join('')}
    ${stories.length ? '' : '<div class="card empty"><p><b>Your OJT narrative report</b><br>Write it here with photos, then send it as a Word file.</p><button class="big" data-act="add">Start writing</button></div>'}`,
  look: () => `<div class="top"><h1>Themes</h1><button class="tint" data-act="settings">Settings</button></div>${themeId() === 'mine' ? '' : `
    <h2>Character</h2>
    <div class="views people">${Object.entries(PEOPLE).map(([id, { label }]) => `<button data-act="who" data-id="${id}" aria-pressed="${whoId() === id}"><span class="shot"><canvas data-still="${themeId()}" data-who="${id}" data-near="1"></canvas></span>${label}</button>`).join('')}</div>
    <h2>Theme</h2>`}
    <div class="themes">${Object.entries(THEMES).map(([id, t]) => `<button data-act="theme" data-id="${id}" aria-pressed="${themeId() === id}">
      <span class="shot">${id === 'mine' ? icon('picture') : `<canvas data-still="${id}" data-who="${whoId()}"></canvas>`}</span>${t.label}</button>`).join('')}</div>
    <div class="group">
      <label class="line tint"><input type="file" id="background" accept="image/*,video/*" class="away">${mine ? 'Change my picture or video' : 'Use my own picture or video'}</label>
      <label class="line"><span>Moving background</span><input type="checkbox" class="switch" id="motion" ${moving() ? 'checked' : ''}></label>
    </div>
    <h2>Home widgets</h2>
    <div class="group">${Object.entries(WIDGETS).map(([id, label]) => `<label class="line"><span>${label}</span><input type="checkbox" class="switch" data-widget="${id}" ${hidden().includes(id) ? '' : 'checked'}></label>`).join('')}</div>
    <h2 id="settings">Settings</h2>
    <div class="group">
      <button class="line tint" data-act="tour">${icon('help')}How to use Petal</button>
      <button class="line tint" data-act="intro">${icon('sun')}See the intro again</button>
      <label class="line"><span>Your name</span><input id="name" maxlength="30" placeholder="Name" autocomplete="off" value="${esc(pref('name'))}"></label>
      <label class="line"><span>Alerts on this phone</span><input type="checkbox" class="switch" id="alerts" ${pref('push') ? 'checked' : ''}></label>
      <button class="line tint" data-act="alarm">${icon('bell')}Test or fix alerts</button>
      <label class="line"><span>Haptics when I tap</span><input type="checkbox" class="switch" id="haptics" ${haptics() ? 'checked' : ''}></label>
      <label class="line"><span>Smarter Ask Petal<small>Google’s AI helps me chat with you and understand harder sentences. It gets your message, your last few messages and your coming reminders, and your voice if this browser cannot write it down. Google may read them and use them to improve its products, so leave out private things.</small></span><input type="checkbox" class="switch" id="ai" ${pref('ai') ? 'checked' : ''}></label>
    </div>
    <p class="foot">Alerts work when Petal is closed, but need internet. Narratives and photos stay on this phone only. So do reminders, unless Smarter Ask Petal is on.</p>`,
};
function render() {
  $('#view').innerHTML = screens[tab]();
  showPhotos($('#view'));
  document.body.dataset.tab = tab;
  $('.tabs').style.setProperty('--at', Object.keys(screens).indexOf(tab));
  $('nav .add').setAttribute('aria-label', tab === 'story' ? 'New narrative' : 'Add reminder');
  document.querySelectorAll('nav [data-tab]').forEach(b => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  stillScenes(document.querySelectorAll('[data-still]'));
  if ($('#hours').open && !$('#hours input:focus')) drawHours();
  if ($('#chat').open) drawTalk(); // a reminder in it may have changed
}

// --- themes ---
const themeId = () => (Object.hasOwn(THEMES, pref('theme') ?? '') && (pref('theme') !== 'mine' || mine) ? pref('theme') : 'sakura');
const whoId = () => (Object.hasOwn(PEOPLE, pref('who') ?? '') ? pref('who') : 'girl');
const moving = () => (pref('motion') ? pref('motion') === 'on' : !matchMedia('(prefers-reduced-motion: reduce)').matches);
let mineUrl, mineFile;
function showBackdrop() {
  const id = themeId(), t = THEMES[id], root = document.documentElement;
  root.style.colorScheme = t.dark ? 'dark' : 'light';
  for (const k of ['tint', 'on', 'bg']) root.style.setProperty(`--${k}`, t[k]);
  root.style.setProperty('--ground', t.grass?.[2] ?? t.bg); // more hill under the picture, when the intro moves it up
  if (id !== 'mine') { $('#mine').replaceChildren(); mineFile = null; } else if (mineFile !== mine.file) {
    URL.revokeObjectURL(mineUrl);
    mineFile = mine.file;
    mineUrl = URL.createObjectURL(mineFile);
    const el = document.createElement(mineFile.type.startsWith('video/') ? 'video' : 'img');
    if (el.tagName === 'VIDEO') Object.assign(el, { muted: true, loop: true, playsInline: true });
    el.src = mineUrl;
    $('#mine').replaceChildren(el);
  }
  const rings = $('#ring').open && !document.hidden, seen = tab === 'home' && !document.hidden && !$('#sheet').open && !rings, video = $('#mine video');
  if (seen && moving()) video?.play().catch(() => {}); else video?.pause();
  if (rings) startScene($('#ring canvas'), id === 'mine' ? 'sakura' : id, moving(), whoId()); else if (seen) startScene($('#scene'), id, moving(), whoId()); else stopScene();
}

// --- add and edit ---
let draft;
const photoGrid = () => draft.photos.map((p, i) => `<div><button type="button" class="photo" data-act="zoom" aria-label="Photo ${i + 1}, larger"><img data-photo="${esc(p)}" alt=""></button>
  <button type="button" class="remove" data-act="photo-remove" data-id="${i}" aria-label="Remove photo ${i + 1}">×</button></div>`).join('');
const drawPhotos = () => { $('#photos').innerHTML = photoGrid(); showPhotos($('#photos')); };
const emojiRow = () => [...new Set([draft.emoji, ...EMOJIS])].map(e => `<button type="button" data-act="emoji" data-id="${esc(e)}" aria-pressed="${e === draft.emoji}">${esc(e)}</button>`).join('');
const colorRow = () => Object.entries(COLORS).map(([id, c]) => `<button type="button" data-act="color" data-id="${id}" style="--c:${c}" aria-label="${id}" aria-pressed="${id === draft.color}"></button>`).join('');

function openForm(n, date = today()) {
  const soon = new Date(Date.now() + 3600000);
  soon.setMinutes(0);
  draft = structuredClone(n ?? { emoji: '🌸', color: 'rose', text: '', more: '', repeat: '', at: date === today() ? stamp(soon) : `${date}T09:00`, photos: [] });
  $('#form').innerHTML = `<header><button type="button" data-act="close">Cancel</button><b>${n ? 'Edit reminder' : 'New reminder'}</b><button class="save">Save</button></header>
    <div class="group"><label class="line title"><span class="emoji" id="picked" style="--c:${COLORS[draft.color]}" aria-hidden="true">${esc(draft.emoji)}</span>
      <input name="text" maxlength="120" placeholder="What to remember?" aria-label="What to remember" autocomplete="off" value="${esc(draft.text)}"></label>
      <div class="emojis" role="group" aria-label="Emoji">${emojiRow()}</div>
      <label class="line"><span>Any other emoji</span><input id="own-emoji" placeholder="😊" autocomplete="off"></label></div>
    <div class="group"><div id="plan"></div>
      <label class="line"><span>Ring like an alarm<small>Rings up to 6 minutes, with snooze</small></span><input type="checkbox" class="switch" name="ring" ${draft.ring ? 'checked' : ''}></label></div>
    <div class="group"><label class="line tint"><input type="file" id="add-photos" accept="image/*" multiple class="away">${icon('camera')}Add photos</label><div id="photos">${photoGrid()}</div></div>
    <div class="group"><div class="line"><span>Color</span><span class="colors" role="group" aria-label="Card color">${colorRow()}</span></div>
      <label class="line"><textarea name="more" rows="3" placeholder="Notes" aria-label="Notes">${esc(draft.more)}</textarea></label></div>
    ${n ? '<div class="group"><button type="button" class="line red" data-act="delete">Delete reminder</button></div>' : ''}`;
  plan = { date: draft.at.slice(0, 10), time: draft.at.slice(11), repeat: draft.repeat, open: '', month: draft.at.slice(0, 7), dial: 'hour' };
  drawPlan();
  showPhotos($('#photos'));
  lift($('#sheet'));
  $('#sheet').scrollTop = 0;
  showBackdrop(); // the picture behind the form rests, which leaves the phone free for typing
}

$('#sheet').addEventListener('close', () => showBackdrop());

// --- when: a flower calendar, a flower clock and a week of petals, in place of the phone's plain pickers ---
let plan; // what the form shows: { date, time, repeat, open: 'date' | 'time' | '', month, dial: 'hour' | 'minute' }
// The 31st stays the 31st when a shorter month moved the date, until she picks another date.
const monthDay = date => date === draft.at.slice(0, 10) && draft.day || Number(date.slice(8));
const minutesOf = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const timeOf = minutes => { const n = (minutes + 1440) % 1440; return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`; };
// The clock's flower changes color through the day.
const DAYPARTS = [[5, 'Night', '#8c92f5'], [11, 'Morning', '#ffd35c'], [13, 'Noon', '#ffb14d'], [17, 'Afternoon', '#ff9f78'], [20, 'Evening', '#f58fb4'], [24, 'Night', '#8c92f5']];
const PETALS = petals({ n: 12, shape: 'round', w: 12.5 }).split('M').slice(1).map(d => `M${d}`); // the first one points up, like 12
function flowerClock() {
  const now = minutesOf(plan.time), hour = Math.floor(now / 60), minute = now % 60, hours = plan.dial === 'hour', [, part, color] = DAYPARTS.find(([end]) => hour < end);
  const chosen = hours ? hour % 12 : minute / 5;
  return `<div class="dial" style="--f:${color}"><svg viewBox="-50 -50 100 100" aria-hidden="true">${PETALS.map((d, i) => `<path d="${d}"${i === chosen ? ' class="on"' : ''}/>`).join('')}<circle r="21"/></svg>
    <div role="group" aria-label="${hours ? 'Hour' : 'Minutes'}">${PETALS.map((_, i) => {
      const a = i / 12 * 2 * Math.PI, label = hours ? i || 12 : pad(i * 5);
      return `<button type="button" class="hour" data-act="plan-set" data-id="${i}" aria-pressed="${i === chosen}" aria-label="${hours ? `${label} o’clock` : `${label} minutes`}" style="left:${(50 + 38 * Math.sin(a)).toFixed(1)}%;top:${(50 - 38 * Math.cos(a)).toFixed(1)}%">${label}</button>`;
    }).join('')}</div>
    <div class="core"><div><button type="button" data-act="plan-dial" data-id="hour" aria-pressed="${hours}" aria-label="Hour, ${hour % 12 || 12}">${hour % 12 || 12}</button>:<button type="button" data-act="plan-dial" data-id="minute" aria-pressed="${!hours}" aria-label="Minutes, ${pad(minute)}">${pad(minute)}</button></div><small>${part}</small></div>
    ${[['am', 'sun', 'AM', hour < 12], ['pm', 'moon', 'PM', hour > 11]].map(([id, face, label, on]) => `<button type="button" class="corner ${id}" data-act="plan-half" data-id="${id}" aria-pressed="${on}">${icon(face)}${label}</button>`).join('')}
    <button type="button" class="corner less" data-act="plan-minute" data-id="-1" aria-label="One minute earlier">−1</button><button type="button" class="corner more" data-act="plan-minute" data-id="1" aria-label="One minute later">+1</button></div>`;
}
// Which days of a week it comes back, as petals from Sunday to Saturday.
const repeatDays = id => ({ day: [0, 1, 2, 3, 4, 5, 6], weekday: [1, 2, 3, 4, 5], week: [new Date(`${plan.date}T00:00`).getDay()] })[id];
function repeatCards() {
  const petal = on => `<svg viewBox="-5 -9 10 9.4"${on ? '' : ' class="past"'}><use href="#petal"/></svg>`;
  const face = id => (id === 'month' ? `<svg viewBox="-9 -9 18 18" class="full"><use href="#flower"/></svg><b>${monthDay(plan.date)}</b>` : id ? Array.from({ length: 7 }, (_, i) => petal(repeatDays(id).includes(i))).join('') : petal(true));
  const next = [];
  for (let n = { at: `${plan.date}T${plan.time}`, repeat: plan.repeat, day: monthDay(plan.date) }; plan.repeat && next.length < 3; next.push(n.at.slice(0, 10))) n = { ...n, at: nextAt(n) };
  return `<div class="repeats" role="group" aria-label="Repeat">${Object.entries(REPEATS).map(([id, label]) => `<button type="button" data-act="plan-repeat" data-id="${id}" aria-pressed="${id === plan.repeat}"><span class="due" aria-hidden="true">${face(id)}</span>${label}</button>`).join('')}</div>
    ${next.length ? `<p class="then">Then ${next.map(dayName).join(' · ')}</p>` : ''}`;
}
function drawPlan(b) {
  if (dayId) return drawWork(b); // the open day has the same clock
  const row = (id, face, label, value) => `<button type="button" class="line pick" data-act="plan" data-id="${id}" aria-expanded="${plan.open === id}">${icon(face)}<span>${label}</span><b>${value}</b></button>`;
  $('#plan').innerHTML = `${['date', 'time', 'repeat'].map(k => `<input type="hidden" name="${k}" value="${plan[k]}">`).join('')}
    ${row('date', 'calendar', 'Date', dayName(plan.date))}${plan.open === 'date' ? calendar(plan.month, plan.date) : ''}
    ${row('time', 'clock', 'Time', clock(new Date(`${plan.date}T${plan.time}`)))}${plan.open === 'time' ? flowerClock() : ''}
    <div class="line pick">${icon('repeat')}<span>Repeat</span></div>${repeatCards()}`;
  if (b) $(`#plan [data-act="${b.dataset.act}"][data-id="${b.dataset.id}"]`)?.focus({ preventScroll: true }); // it was drawn again
}
const openPetals = () => document.querySelectorAll('.dial path').forEach((el, i) => move(el, [{ scale: .2, opacity: 0 }, {}], { duration: 420, delay: i * 22, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }));

let saving = false;
$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target), text = f.get('text').trim(), date = f.get('date'), time = f.get('time'), at = `${date}T${time}`;
  if (!text) return say('Write what to remember first.');
  if (!date || !time) return say('Pick a date and a time.');
  const moved = !draft.id || at !== draft.at, repeat = f.get('repeat');
  if (moved && !repeat && !draft.done && at <= stamp()) return say('That time has passed. Pick a later one.');
  if (saving) return;
  saving = true;
  try {
  const day = monthDay(date);
  const note = { ...draft, id: draft.id ?? crypto.randomUUID(), text, at, repeat, day, more: f.get('more').trim(), ring: f.has('ring') };
  if (await put(note)) {
    $('#sheet').close();
    if (pref('push') || note.done) say(note.done ? 'Saved' : `Set for ${when(note.at)}`);
    else say('Saved. Alerts are off.', 'Turn on', () => setPush(true));
  }
  } finally { saving = false; }
});

async function shrink(file, turned) { // `turned` is a quarter to the right
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight)), canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const { width, height } = canvas, pen = canvas.getContext('2d');
    if (turned) {
      Object.assign(canvas, { width: height, height: width });
      pen.setTransform(0, 1, -1, 0, height, 0);
    }
    pen.drawImage(img, 0, 0, width, height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    if (!blob) throw new Error('No picture');
    return { blob, width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// --- narrative: a page to write on as in Word. It saves itself while she types ---
let story, storyTimer, spot, picked; // `spot` is where the cursor was, `picked` the photo she tapped
const paper = () => $('#paper');
const stroke = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const LEFT = stroke('M4 6h16M4 12h10M4 18h13'), CENTER = stroke('M4 6h16M7 12h10M5 18h14'), RIGHT = stroke('M4 6h16M10 12h10M7 18h13');
const FORMATS = [['bold', '<b>B</b>', 'Bold'], ['italic', '<i>I</i>', 'Italic'], ['underline', '<u>U</u>', 'Underline'], ['heading', 'H', 'Heading'],
  ['insertUnorderedList', stroke('M4 6h.01M9 6h11M4 12h.01M9 12h11M4 18h.01M9 18h11'), 'List'], ['insertOrderedList', stroke('M4 4.6l1.4-.8v4.4M3.8 14.4a1.3 1.3 0 0 1 2.4.7c0 1-2.4 2-2.4 3.1h2.6M10 6h10M10 12h10M10 18h10'), 'Numbered list'],
  ['justifyCenter', CENTER, 'Center'], ['justifyRight', RIGHT, 'Right'], ['justifyFull', stroke('M4 6h16M4 12h16M4 18h16'), 'Justify'], ['highlight', '<mark>A</mark>', 'Highlight']];
// How the page is set up, here and in Word. Sizes are in inches; the margin is 1 inch on each side.
const SHEETS = { short: ['Short bond', 8.5, 11], a4: ['A4', 8.27, 11.69], long: ['Long bond', 8.5, 13] };
const LOOK = { sheet: Object.keys(SHEETS), gap: [1.5, 2, 1], font: ['Times New Roman', 'Arial', 'Calibri'] };
const lookNow = () => ({ sheet: 'short', gap: 1.5, font: 'Times New Roman', ...story?.look });
function showLook() {
  const { sheet, gap, font } = lookNow(), [name, wide, tall] = SHEETS[sheet];
  $('.page').style.cssText = `--sheet: ${wide} / ${tall}; --gap: ${gap}; --font: '${font}'`;
  $('#page-tools').innerHTML = [['sheet', name, 'Paper'], ['gap', { 1: 'Single space', 1.5: '1.5 space', 2: 'Double space' }[gap], 'Line spacing'], ['font', font, 'Font']].map(([id, now, label]) => `<button data-act="look" data-id="${id}" aria-label="${label}: ${now}. Change it">${now}</button>`).join('');
}

function openStory(s) {
  story = s ? { ...s } : { title: '', html: '', created: Date.now() };
  spot = picked = null;
  document.body.append($('#toast')); // the next line would throw it away
  $('#story').innerHTML = `<header><button data-act="story-close">Done</button><div class="backs"><button data-act="undo" aria-label="Undo" disabled>${stroke('M8.5 5 4.5 9l4 4M5 9h9a5 5 0 0 1 0 10h-3')}</button><small id="saved" role="status"></small><button data-act="redo" aria-label="Redo" disabled>${stroke('m15.5 5 4 4-4 4M19 9h-9a5 5 0 0 0 0 10h3')}</button></div><button class="save" data-act="send">Send</button></header>
    <div class="bar" id="formats" role="toolbar" aria-label="Format">${FORMATS.map(([id, face, label]) => `<button data-act="format" data-id="${id}" aria-label="${label}" aria-pressed="false">${face}</button>`).join('')}
      <button data-act="page-tools" aria-label="Page setup" aria-expanded="false">${icon('file')}</button>
      <label class="tint"><input type="file" id="story-photos" accept="image/*" multiple class="away" aria-label="Add photos">${icon('camera')}</label></div>
    <div class="bar" id="photo-tools" role="toolbar" aria-label="Photo" hidden>${[['left', LEFT, 'Left'], ['center', CENTER, 'Center'], ['right', RIGHT, 'Right']].map(([id, face, label]) => `<button data-act="photo-side" data-id="${id}" aria-label="${label}" aria-pressed="false">${face}</button>`).join('')}<button data-act="photo-size" data-id="small">Half</button><button data-act="photo-size" data-id="big">Full</button>
      <button data-act="photo-turn" aria-label="Turn">${stroke('M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.8 3.6v4.2h-4.2')}</button><button data-act="photo-caption" aria-label="Caption">${stroke('M5.5 3.8h13v9.4h-13ZM4 17h16M8 20.4h8')}</button><button class="red" data-act="photo-cut" aria-label="Remove photo">${stroke('M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10.3 10.8v5M13.7 10.8v5')}</button></div>
    <div class="bar" id="page-tools" role="toolbar" aria-label="Page setup" hidden></div>
    <div class="desk"><div class="page"><input id="story-title" maxlength="150" placeholder="Title" aria-label="Title" autocomplete="off" value="${esc(story.title)}">
      <div id="paper" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Narrative" data-hint="Tell what you did, then tap the camera to add photos…"></div>
      <div id="grip" hidden>${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => `<i data-x="${x}" data-y="${y}"></i>`).join('')}<output></output></div><div id="drop" hidden></div></div>
      <p id="count"></p>${s ? '<button class="line red" data-act="story-delete">Delete narrative</button>' : ''}</div>`;
  paper().innerHTML = story.html || '<p><br></p>';
  tidy();
  showLook();
  paper().querySelectorAll('img').forEach(img => img.style.width || resize(img, usual(img, img.dataset.size !== 'small'))); // from before photos could be dragged
  showPhotos(paper());
  document.execCommand('defaultParagraphSeparator', false, 'p');
  showHint();
  past = [];
  mark();
  paperSize.disconnect();
  paperSize.observe(paper());
  lift($('#story'));
  if (!s) $('#story-title').focus();
}
const blank = () => !paper().textContent.trim() && !paper().querySelector('img');
function showHint() {
  paper().classList.toggle('blank', blank() && paper().children.length < 2);
  const photos = paper().querySelectorAll('img').length;
  $('#count').textContent = [plural(paper().textContent.split(/\s+/).filter(Boolean).length, 'word'), ...(photos ? [plural(photos, 'photo')] : [])].join(' · ');
}
// Browsers leave a list inside a paragraph, and words after it in no paragraph at all. Both would come back different.
function tidy() {
  const s = getSelection(), at = s.anchorNode, to = s.anchorOffset, near = at?.nodeType === 1 ? at.childNodes[to] ?? at.lastChild : null;
  let home;
  paper().querySelectorAll(':scope > p:has(> ol, > ul)').forEach(p => p.replaceWith(...p.childNodes));
  for (const n of [...paper().childNodes]) {
    if (/^(P|DIV|H\d|UL|OL|BLOCKQUOTE)$/.test(n.nodeName)) { home = null; continue; }
    if (!home && n.nodeType === 3 && !n.data.trim()) continue;
    if (!home) n.before(home = document.createElement('p'));
    home.append(n);
  }
  if (!at || !s.rangeCount || (at === s.anchorNode && to === s.anchorOffset)) return;
  if (paper().contains(at)) s.collapse(at, to); else if (paper().contains(near)) s.collapse(near.parentNode, [...near.parentNode.childNodes].indexOf(near));
}
const pageHtml = () => paper().innerHTML.replace(/ (src="blob:[^"]*"|data-picked="")/g, '');
function changed() {
  story.dirty = true;
  $('#saved').textContent = 'Saving…';
  showHint();
  $('[data-act=undo]').disabled = false;
  clearTimeout(markTimer);
  markTimer = setTimeout(mark, 500);
  clearTimeout(storyTimer);
  storyTimer = setTimeout(saveStory, 900);
}
async function saveStory() {
  clearTimeout(storyTimer);
  const mineNow = story;
  if (!mineNow?.dirty) return true;
  const title = $('#story-title').value.trim();
  if (!mineNow.id && !title && blank()) return true;
  mineNow.id ??= crypto.randomUUID();
  mineNow.dirty = false;
  const { dirty, ...kept } = mineNow;
  if (!await commit('stories', s => s.put({ ...kept, title, html: pageHtml(), edited: Date.now() }))) {
    mineNow.dirty = true;
    return false;
  }
  if (story === mineNow && !mineNow.dirty) $('#saved').textContent = 'Saved';
  return true;
}
// Undo keeps its own steps: the browser's cannot follow photos that are dragged.
let past = [], stepNow = 0, markTimer; // `past` is a list of { html, at }, `stepNow` the one on show
function mark() {
  clearTimeout(markTimer);
  if (!story) return;
  const html = pageHtml(), s = getSelection();
  if (html !== past[stepNow]?.html) {
    past = [...past.slice(0, stepNow + 1), { html }].slice(-100);
    stepNow = past.length - 1;
  }
  if (s.rangeCount && paper().contains(s.anchorNode)) past[stepNow].at = placeOf(s.getRangeAt(0));
  $('[data-act=undo]').disabled = !stepNow;
  $('[data-act=redo]').disabled = stepNow === past.length - 1;
}
// Where the cursor is, as child numbers, so it can be found again in a page that was put back.
function placeOf({ startContainer, startOffset }) {
  const at = [startOffset];
  for (let n = startContainer; n !== paper(); n = n.parentNode) at.unshift([...n.parentNode.childNodes].indexOf(n));
  return at;
}
function goBack(by) {
  if (!story) return;
  mark();
  const to = past[stepNow + by], typing = document.activeElement === paper();
  if (!to) return;
  stepNow += by;
  pick(null);
  paper().innerHTML = to.html;
  paper().querySelectorAll('img').forEach(img => photoUrls.has(img.dataset.photo) && (img.src = photoUrls.get(img.dataset.photo)));
  showPhotos(paper());
  const at = to.at ?? [0], node = at.slice(0, -1).reduce((n, i) => n.childNodes[i] ?? n, paper());
  spot = document.createRange();
  spot.setStart(node, Math.min(at.at(-1), node.nodeType === 3 ? node.length : node.childNodes.length));
  if (typing) { getSelection().removeAllRanges(); getSelection().addRange(spot); }
  changed();
  mark();
}
async function closeStory() {
  story = null;
  $('#story').close();
  await load();
  render();
}
// Back to where she was typing, or the end: a button or the photo picker may have taken the cursor away.
function backToText() {
  const s = getSelection();
  if (paper().contains(s.anchorNode) && document.activeElement === paper()) return;
  paper().focus();
  s.removeAllRanges();
  if (!spot || !paper().contains(spot.startContainer)) { spot = document.createRange(); spot.selectNodeContents(paper()); spot.collapse(false); }
  s.addRange(spot);
}
// One photo fills the width. Several picked together go side by side.
async function addStoryPhotos(files) {
  const target = story, line = document.createElement('p');
  line.style.textAlign = 'center';
  for (const file of files) {
    const photo = await keepPhoto(file);
    if (!photo) continue;
    const img = new Image(photo.width, photo.height); // the size keeps its place on the page before the picture is there
    img.dataset.photo = photo.id;
    resize(img, usual(img, files.length < 2));
    line.append(img, ' ');
  }
  await showPhotos(line);
  if (story !== target || !line.children.length) return;
  mark();
  backToText();
  let block = paper().contains(getSelection().anchorNode) ? getSelection().anchorNode : spot.startContainer;
  while (block !== paper() && block.parentNode !== paper()) block = block.parentNode;
  if (block === paper()) block.append(line); else block.after(line);
  if (block !== paper() && !block.textContent.trim() && !block.querySelector?.('img')) block.remove();
  const next = document.createElement('p');
  next.innerHTML = '<br>';
  line.after(next);
  getSelection().collapse(next, 0);
  next.scrollIntoView({ block: 'center' });
  changed();
  mark();
}
function pick(img) {
  picked?.removeAttribute('data-picked');
  picked = img;
  picked?.setAttribute('data-picked', '');
  $('#photo-tools').hidden = !img;
  $('#formats').hidden = !!img;
  if (img) { paper().blur(); $('#page-tools').hidden = true; } // the keyboard goes, so there is room to drag
  placeGrip();
}
const lineOf = node => { while (node.parentNode !== paper()) node = node.parentNode; return node; };
const captionOf = line => (line.nextElementSibling?.matches('.caption') ? line.nextElementSibling : null);
const photoOnly = line => !line.textContent.trim() && !!line.querySelector('img');

// --- a tapped photo: pull a corner to resize it, drag it to move it ---
const ratioOf = img => (img.getAttribute('height') || img.naturalHeight || 3) / (img.getAttribute('width') || img.naturalWidth || 4);
// Widths are a part of the text's width. A photo never gets taller than a page with its title and caption, or Word would shrink it.
const partFor = (img, inches) => { const [, wide, tall] = SHEETS[lookNow().sheet]; return Math.min(100, (tall - inches) / ratioOf(img) / (wide - 2) * 100); };
const HALF = 48.5; // two fit side by side
const usual = (img, big) => Math.min(big ? 100 : HALF, partFor(img, 5));
const resize = (img, part) => { img.style.width = `${Math.round(Math.max(20, Math.min(part, partFor(img, 2.8))) * 10) / 10}%`; };
const partOf = img => parseFloat(img.style.width);
let pull; // the drag that is going on
const paperSize = new ResizeObserver(() => placeGrip());
function placeGrip() {
  const grip = $('#grip');
  if (!grip) return;
  grip.hidden = !picked;
  if (!picked || pull?.moving) return;
  const a = picked.getBoundingClientRect(), b = $('.page').getBoundingClientRect();
  Object.assign(grip.style, { left: `${a.left - b.left}px`, top: `${a.top - b.top}px`, width: `${a.width}px`, height: `${a.height}px`, translate: '' });
  const side = getComputedStyle(lineOf(picked)).textAlign.replace('-webkit-', '');
  document.querySelectorAll('[data-act=photo-side]').forEach(x => x.setAttribute('aria-pressed', x.dataset.id === (/center|right/.exec(side)?.[0] ?? 'left')));
}
$('#story').addEventListener('pointerdown', e => {
  const grip = e.target.closest('#grip');
  if (!grip || !e.isPrimary || e.button) return;
  e.preventDefault();
  grip.setPointerCapture(e.pointerId);
  const { x, y } = e.target.dataset;
  mark();
  pull = { id: e.pointerId, x: e.clientX, y: e.clientY, nowX: e.clientX, nowY: e.clientY, scroll: $('.desk').scrollTop, side: Number(x), down: Number(y), corner: !!x, wide: picked.offsetWidth, both: getComputedStyle(lineOf(picked)).textAlign.includes('center') ? 2 : 1 };
});
$('#story').addEventListener('pointermove', e => {
  if (e.pointerId !== pull?.id) return;
  Object.assign(pull, { nowX: e.clientX, nowY: e.clientY });
  if (pull.corner) return stretch();
  if (!pull.moving && Math.hypot(e.clientX - pull.x, e.clientY - pull.y) > 7) {
    pull.moving = true;
    $('#grip').style.backgroundImage = `url("${picked.src}")`;
    $('#story').classList.add('moving');
    buzz();
    creep();
  }
  if (pull.moving) carry();
});
function stretch() {
  const across = pull.side * (pull.nowX - pull.x) * pull.both, along = pull.down * (pull.nowY - pull.y) / ratioOf(picked);
  const raw = (pull.wide + (Math.abs(across) > Math.abs(along) ? across : along)) / paper().clientWidth * 100;
  const stop = [25, 33.3, HALF, 66.7, 75, 100].find(p => Math.abs(p - raw) < 1.6); // it clicks into the common sizes
  if (stop && stop !== pull.stop) buzz();
  pull.stop = stop;
  resize(picked, stop ?? raw);
  $('#grip output').textContent = `${Math.round(partOf(picked))}%`;
  placeGrip();
}
function carry() {
  $('#grip').style.translate = `${pull.nowX - pull.x}px ${pull.nowY - pull.y + $('.desk').scrollTop - pull.scroll}px`;
  const drop = pull.drop = dropAt(pull.nowX, pull.nowY), b = $('.page').getBoundingClientRect(), text = paper().getBoundingClientRect(), at = (drop.beside ?? drop.block).getBoundingClientRect();
  $('#drop').hidden = false;
  Object.assign($('#drop').style, drop.beside ? { left: `${(drop.before ? at.left : at.right) - b.left - 3}px`, top: `${at.top - b.top}px`, width: '6px', height: `${at.height}px` }
    : { left: `${text.left - b.left}px`, top: `${(drop.before ? at.top : at.bottom) - b.top - 3}px`, width: `${text.width}px`, height: '6px' });
}
// Over the middle of another photo it goes beside it. Anywhere else it goes above or below what is there.
function dropAt(x, y) {
  const blocks = [...paper().children];
  let block = blocks.find(b => b.getBoundingClientRect().bottom > y) ?? blocks.at(-1);
  const r = block.getBoundingClientRect(), part = (y - r.top) / r.height, others = photoOnly(block) ? [...block.querySelectorAll('img')].filter(i => i !== picked) : [];
  if (others.length && part > .2 && part < .8) {
    const far = i => { const a = i.getBoundingClientRect(); return Math.hypot(a.left + a.width / 2 - x, a.top + a.height / 2 - y); }, beside = others.reduce((a, i) => (far(i) < far(a) ? i : a)), a = beside.getBoundingClientRect();
    return { block, beside, before: x < a.left + a.width / 2 };
  }
  const before = part < .5 && !block.matches('.caption'); // a caption stays with its photo
  if (!before) block = captionOf(block) ?? block;
  return { block, before };
}
function movePhoto({ block, beside, before }) {
  const img = picked, line = lineOf(img), alone = photoOnly(line) && line.querySelectorAll('img').length === 1, caption = alone && captionOf(line);
  if (beside) {
    beside[before ? 'before' : 'after'](...(before ? [img, ' '] : [' ', img]));
    const row = [...block.querySelectorAll('img')], tall = i => partOf(i) * ratioOf(i); // side by side they get the same height
    const height = Math.min(Math.max(...row.map(tall)), (100 - 1.5 * row.length) / row.reduce((sum, i) => sum + 1 / ratioOf(i), 0));
    row.forEach(i => resize(i, height / ratioOf(i)));
    if (caption && line !== block) { (captionOf(block) ?? block).after(caption); line.remove(); }
    else if (alone && line !== block) line.remove();
    return;
  }
  if (caption && caption === block) return;
  let home = line;
  if (!alone) {
    home = document.createElement('p');
    home.style.textAlign = 'center';
    home.append(img);
  }
  block[before ? 'before' : 'after'](home);
  if (caption) home.after(caption);
}
// Near the top or bottom edge the page scrolls along.
function creep() {
  if (!pull?.moving) return;
  const desk = $('.desk'), r = desk.getBoundingClientRect(), by = pull.nowY < r.top + 55 ? -9 : pull.nowY > r.bottom - 55 ? 9 : 0;
  if (by) { desk.scrollTop += by; carry(); }
  requestAnimationFrame(creep);
}
function letGo(e) {
  if (e.pointerId !== pull?.id) return;
  const { moving, drop, corner } = pull;
  pull = null;
  $('#story').classList.remove('moving');
  $('#drop').hidden = true;
  $('#grip').style.backgroundImage = $('#grip output').textContent = '';
  if (moving && drop && e.type === 'pointerup') { movePhoto(drop); buzz(true); }
  placeGrip();
  if (moving) move($('#grip'), [{ scale: 1.06 }, {}], { duration: 260 });
  if (moving || corner) { changed(); mark(); }
}
$('#story').addEventListener('pointerup', letGo);
$('#story').addEventListener('pointercancel', letGo);
// The file is made before she taps Send: iPhone only opens its share sheet straight after a tap.
let outbox;
const canSend = file => navigator.canShare?.({ files: [file] });
async function openSend(title = $('#story-title').value.trim(), page = paper(), look = lookNow()) {
  const ids = new Set([...page.querySelectorAll('img[data-photo]')].map(i => i.dataset.photo));
  const name = `${title.replace(/[\s\\/:*?"<>|.]+/g, ' ').trim() || 'Narrative'}.docx`;
  outbox = null;
  document.body.append($('#toast'));
  $('#send').innerHTML = `<header><span></span><b>Send to laptop</b><button data-act="send-close">Close</button></header>
    <div class="group"><div class="line"><span class="emoji" aria-hidden="true">${icon('file')}</span><span class="words"><b>${esc(name)}</b><small id="send-info" role="status">Getting it ready…</small></span></div></div>
    <button class="big wide" id="send-go" data-act="send-go" disabled>Send</button><div id="send-how"></div>`;
  lift($('#send'));
  saveStory();
  try {
    const stored = new Map();
    for (const id of ids) {
      const blob = await photoBlob(id);
      if (blob) stored.set(id, new Uint8Array(await blob.arrayBuffer()));
    }
    if (!$('#send').open) return;
    outbox = new File([docx(title, page, stored, { ...look, wide: SHEETS[look.sheet][1], tall: SHEETS[look.sheet][2] })], name, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  } catch { return void ($('#send-info').textContent = 'Could not make the file. Close this and try again.'); }
  const mb = outbox.size / 1e6, share = canSend(outbox);
  $('#send-info').textContent = `Word file, ${ids.size ? `${plural(ids.size, 'photo')}, ` : ''}${mb < 1 ? `${Math.ceil(mb * 1000)} KB` : `${mb.toFixed(1)} MB`}`;
  $('#send-go').textContent = share ? 'Send' : 'Download';
  $('#send-go').disabled = false;
  $('#send-how').innerHTML = share ? `<ol><li>Tap <b>Send</b> and pick ${mb > 20 ? 'Google Drive or OneDrive. The file is too big for most email' : 'Mail, Messenger or Google Drive'}.</li><li>Send it to yourself.</li><li>Open it on the laptop in Word.</li></ol>` : '';
}
async function shareFile(file) {
  if (canSend(file)) {
    try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const YELLOW = 'rgb(255, 241, 118)', PLAIN = 'rgb(255, 255, 255)'; // browsers do not switch a highlight off while typing, so plain is paper white
const isOn = (id, at) => (id === 'heading' ? !!at.closest('#paper h2') : id === 'highlight' ? document.queryCommandValue('backColor') === YELLOW : document.queryCommandState(id));
function showFormats() {
  const { anchorNode: at } = getSelection();
  document.querySelectorAll('#formats [data-act=format]').forEach(b => b.setAttribute('aria-pressed', isOn(b.dataset.id, at.nodeType === 1 ? at : at.parentElement)));
}
document.addEventListener('selectionchange', () => {
  const s = getSelection();
  if (!story || !s.rangeCount || !paper().contains(s.anchorNode)) return;
  spot = s.getRangeAt(0).cloneRange();
  showFormats();
});
$('#story').addEventListener('mousedown', e => { if (e.target.closest('.bar button, .backs button') || e.target.matches('#paper img')) e.preventDefault(); }); // keeps the cursor and the keyboard
$('#story').addEventListener('click', e => { if (e.target.closest('.desk') && !e.target.closest('#grip')) pick(e.target.matches('#paper img') ? e.target : null); });
$('#story').addEventListener('input', e => {
  if (!e.target.closest('#paper, #story-title')) return;
  const at = getSelection().anchorNode, line = e.inputType === 'insertParagraph' && paper().contains(at) && at !== paper() && lineOf(at);
  if (line && line.matches('.caption') && line.previousElementSibling?.matches('.caption')) { line.removeAttribute('class'); line.style.textAlign = ''; } // Enter after a caption goes on with the text
  changed();
});
$('#story').addEventListener('beforeinput', e => {
  const by = { historyUndo: -1, historyRedo: 1 }[e.inputType];
  if (by && e.target.closest('#paper')) { e.preventDefault(); goBack(by); }
});
$('#story').addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y') && !e.target.matches('#story-title')) { e.preventDefault(); goBack(key === 'y' || e.shiftKey ? 1 : -1); }
  if (picked && (key === 'delete' || key === 'backspace') && !e.target.matches('input')) { e.preventDefault(); actions['photo-cut'](); }
});
$('#story').addEventListener('cancel', e => { if (e.target !== e.currentTarget) return; /* she closed the photo picker */ e.preventDefault(); if (picked) pick(null); else actions['story-close'](); });
// Only plain words and photos come in, so the page stays clean and the Word file matches it.
$('#story').addEventListener('paste', e => {
  if (!e.target.closest('#paper')) return;
  e.preventDefault();
  const photos = [...e.clipboardData.files].filter(f => f.type.startsWith('image/'));
  if (photos.length) addStoryPhotos(photos); else document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
});
$('#story').addEventListener('drop', e => e.preventDefault());
// The iPhone keyboard covers the bottom of the page, so the writing page shrinks to what is left.
const view = window.visualViewport;
const fitStory = () => ['#story', '#chat'].forEach(page => { $(page).style.height = `${view.height}px`; $(page).style.top = `${view.offsetTop}px`; });
view?.addEventListener('resize', fitStory);
view?.addEventListener('scroll', fitStory);

// --- Ask Petal: she says or types it, Petal sets it, then asks if it is correct. understand.js reads the words, on this phone ---
let talk = []; // what was said: { me, text } from her, { text, cards, chips } from Petal. It is gone when the app closes
let about = [], need, prefix = '', back, wipe, answering = false; // the reminders being talked about, what Petal asked for, how to undo, what waits for a yes to delete
const HELP = ['Set me up 7:30 AM for my OJT', 'What do I have tomorrow?', 'Mark Friday as my day off'];
const CHECK = ['Yes, correct', 'No, fix it'];
const flip = time => clock(new Date(`2026-01-01T${timeOf(minutesOf(time) + 720)}`)); // the same time in the other half of the day
const andMore = (list, max) => (list.length > max ? ` I show the first ${max}.` : '');

const bubble = (m, i) => {
  const cards = (m.cards ?? []).map(c => (typeof c === 'string' ? dayCard(c) : byId(c.id) && card({ ...byId(c.id), ...(c.at && { at: c.at }) }))).filter(Boolean).join('');
  if (m.thinking) return '<div class="said"><p class="dots" role="img" aria-label="Petal is thinking"><i></i><i></i><i></i></p></div>';
  return `<div class="said${m.me ? ' me' : ''}">${m.text ? `<p>${esc(m.text)}</p>` : ''}${cards}${m.chips && i === talk.length - 1 ? `<div class="chips">${m.chips.map(c => (Array.isArray(c) ? `<button data-act="${c[1]}" data-id="${esc(c[2])}">${c[0]}</button>` : `<button data-act="chat-say">${esc(c)}</button>`)).join('')}</div>` : ''}</div>`;
};
const dayCard = id => {
  const d = days.find(x => x.id === id), mark = d && markOf(d);
  return d && `<article class="note" style="--c:${mark.color}"><button class="open" data-act="day" data-id="${id}"><span class="emoji" aria-hidden="true">${mark.face}</span><span class="words"><b>${esc(d.label || 'Notes')}</b><small>${longDay(new Date(`${id}T00:00`))}</small>${d.in || d.out ? `<small>${timesOfDay(d)}</small>` : ''}${d.text ? `<small class="more">${esc(d.text)}</small>` : ''}</span></button></article>`;
};
function drawTalk(fresh) {
  $('#talk').innerHTML = talk.map(bubble).join('');
  showPhotos($('#talk'));
  if (!fresh) return;
  $('#talk').scrollTop = 1e6;
  move($('#talk').lastElementChild, [{ opacity: 0, transform: 'translateY(16px) scale(.96)' }, {}], { duration: 320 });
}
const tell = (text, more = {}) => { talk.push({ text, ...more }); drawTalk(true); };
function openChat() {
  document.body.append($('#toast')); // the next line would throw it away
  $('#chat').innerHTML = `<header><span></span><b><svg class="ic" viewBox="-9 -9 18 18" aria-hidden="true"><use href="#flower"/></svg>Ask Petal</b><button data-act="chat-close">Close</button></header><div id="talk" role="log" aria-live="polite"></div>
    <form id="ask"><div class="askbox"><textarea id="ask-text" rows="1" maxlength="500" placeholder="Talk or type here" aria-label="Talk or type here" autocomplete="off" enterkeyhint="send"></textarea><span id="wave" aria-hidden="true">${'<i></i>'.repeat(22)}</span><button type="button" class="mic" data-act="mic" aria-label="Talk">${icon('mic')}</button><button type="button" class="go" data-act="chat-send" aria-label="Send">${icon('send')}</button></div><p id="ask-hint"></p></form>`;
  hint();
  if (!talk.length) talk.push({ text: `Hi${pref('name') ? ` ${pref('name')}` : ''}! I am Petal. How can I help you today? 🌸`, chips: HELP });
  lift($('#chat'));
  drawTalk(true);
}
const hint = text => { $('#ask-hint').textContent = text ?? (deaf && !taped() ? (touch.matches ? 'Tap the box, then the mic on your keyboard, and talk.' : `${deaf} ${navigator.userAgent.includes('Windows') ? 'Press Windows + H to talk' : 'Type instead'}, or open Petal in Chrome.`) + (pref('ai') ? '' : ' Or turn on Smarter Ask Petal in Themes, under Settings.') : ''); };

// Saves [id, new record or nothing] pairs and remembers how it was before.
async function swap(store, pairs) {
  const now = { notes, days }[store], old = pairs.map(([id]) => [id, now.find(x => x.id === id)]);
  const save = list => write(store, s => list.forEach(([id, x]) => (x ? s.put(x) : s.delete(id))));
  if (!await save(pairs)) return false;
  back = () => save(old);
  return true;
}
// The reminders as she wants them now. Several of one kind (Monday, Wednesday and Friday) change together.
function corrected(list, u) {
  const clocks = [...new Set(list.map(n => n.at.slice(11)))];
  if (clocks.length > 1 && u.time && !u.days) { // "8 am and 5 pm": the nearest one is meant
    const [near] = clocks.toSorted((a, b) => Math.abs(minutesOf(a) - minutesOf(u.time)) - Math.abs(minutesOf(b) - minutesOf(u.time)));
    return corrected(list.filter(n => n.at.slice(11) === near), u);
  }
  const renamed = n => (u.text ? { text: u.text, ...(n.emoji === lookOf(n.text).emoji && lookOf(u.text)) } : {});
  const set = (n, id, change) => { const to = moved(n, change); return [id, { ...n, ...renamed(n), ...to, id, day: to.at === n.at ? n.day ?? Number(to.at.slice(8, 10)) : Number(to.at.slice(8, 10)) }]; };
  const dates = u.days ?? (u.repeat !== undefined && u.repeat !== 'week' ? [list[0].at.slice(0, 10)] : null);
  if (!dates) return list.map(n => set(n, n.id, u));
  const free = [...list];
  const kept = (u.time ? [u.time] : clocks).flatMap(time => dates.map(d => set(free[0] ?? list[0], free.shift()?.id ?? crypto.randomUUID(), { ...u, time, days: [d] })));
  return [...kept, ...free.map(n => [n.id])];
}

const noIdea = () => tell(pref('ai') ? oneOf('lost', ['Sorry, I am not sure about that one. Can you say it another way?', 'Hmm, I did not catch that. What do you mean?', 'I am not sure I understand. Tell me a little more?'])
  : oneOf('lost', ['Sorry, I did not get that. Can you say it another way?', 'I do not know that one, sorry. I am better with reminders, days and your OJT hours.', 'Hmm, that one is too hard for me alone. Smarter Ask Petal, in Themes under Settings, can help me answer.']));
// What Petal would do, for "Do you want me to …?"
const WOULD = {
  add: u => `remind you about “${u.text}”${u.times ? ` ${inWords(u.times[0].slice(0, 10), 'on ')} at ${clockOf(u.times[0].slice(11))}${u.times.length > 1 ? ` and ${plural(u.times.length - 1, 'more time')}` : ''}` : ''}`,
  mark: u => `mark ${u.days.length > 1 ? plural(u.days.length, 'day') : inWords(u.days[0])} as “${u.label}” on your calendar`,
  note: u => `write “${u.text}” in your notes for ${inWords(u.day)}`,
  change: u => `change “${byId(u.id)?.text}”${u.days || u.time ? ` to ${[u.days && inWords(u.days[0]), u.time && clockOf(u.time)].filter(Boolean).join(' at ')}` : ''}`,
  punch: u => `write ${[u.in && `time in ${clockOf(u.in)}`, u.out && `time out ${clockOf(u.out)}`].filter(Boolean).join(' and ')} for ${inWords(u.day)}`,
};
const WHICH = { time: ['What time should it be?', ['7:00 AM', '8:00 AM', '5:00 PM']], date: ['Which day?', ['Tomorrow', 'Monday']], text: ['What should I call it?'], repeat: ['How often?', ['Every day', 'Every weekday', 'Every week', 'Only once']] };
const REPLIES = {
  async add(u, asked) {
    if (u.ask) {
      need = u;
      if (u.p?.before && u.ask !== 'text') return tell(`Sure! ${u.ask === 'time' ? 'What time' : 'When'} is ${u.text ? `“${u.text}”` : 'it'}?`, { chips: WHICH[u.ask][1] }); // the event, not the reminder
      const sure = u.passed ? 'That time has passed already.' : 'Sure!';
      return u.ask === 'time' ? tell(u.text ? `${sure} What time should I remind you about “${u.text}”?` : `${sure} What time?`, { chips: WHICH.time[1] })
        : tell(`OK, ${when(u.times[0])}. What is it for?`, { chips: ['My OJT', 'Submit my report', 'Client makeup'] });
    }
    const twin = notes.find(n => !n.done && n.text === u.text && n.at === u.times[0] && n.repeat === u.repeat);
    if (twin) { about = [twin.id]; if (u.ring && !twin.ring) return REPLIES.ring(); return tell('You already have that one.', { cards: [{ id: twin.id }] }); }
    const made = u.times.map(at => ({ id: crypto.randomUUID(), ...lookOf(u.text), text: u.text, more: u.until ? `Until ${clock(new Date(`2026-01-01T${u.until}`))}` : '', repeat: u.repeat, at, photos: [], day: Number(at.slice(8, 10)), ...(u.ring && { ring: true }) }));
    if (!await swap('notes', made.map(n => [n.id, n]))) return;
    about = made.map(n => n.id);
    const time = u.times[0].slice(11), sure = asked?.need?.ask === 'sure', late = u.moved ? ' That time has passed today, so I set it for the next day.' : u.skipped ? ' The earlier time has passed already, so I left it out.' : '';
    tell(`Done! I set ${made.length > 1 ? `${made.length} reminders` : 'it'}.${u.ring ? ' It will ring like an alarm.' : ''}${late}${u.guessed ? ` I guessed ${clock(new Date(u.times[0]))}.` : ''}${!sure ? ' Is it correct?' : pref('push') ? '' : ' Alerts are off, so I cannot remind you while I am closed.'}`,
      { cards: made.slice(0, 7).map(n => ({ id: n.id })), chips: [...(!sure ? [CHECK[0]] : pref('push') ? [] : [['Turn on alerts', 'alarm', '']]), ...(u.guessed && made.length === 1 ? [`Make it ${u.half ? clock(new Date(+new Date(u.times[0]) + 3600000)) : flip(time)}`] : []), CHECK[1]] });
  },
  async ring() {
    const list = about.map(byId).filter(Boolean);
    if (!list.length) return tell('Which reminder? Say it first, like “set an alarm at 6 AM”.');
    if (!await swap('notes', list.map(n => [n.id, { ...n, ring: true }]))) return;
    tell('It is an alarm now, so it will ring. Is it correct?', { cards: list.map(n => ({ id: n.id })), chips: CHECK });
  },
  async change(u) {
    const found = u.about && best(notes.filter(n => !n.done), u.about), list = u.about ? [found].filter(Boolean) : about.map(byId).filter(Boolean);
    if (!list.length) return tell(u.about ? `I could not find “${u.about}”.` : 'Which reminder? Say its name, like “move OJT to 8 AM”.');
    const pairs = u.each && list.length > 1 ? list.flatMap(n => { const one = u.each(n); return corrected([n], one?.do === 'change' ? one : {}); }) : corrected(list, u); // each keeps its own day
    if (!await swap('notes', pairs)) return;
    about = pairs.filter(([, n]) => n).map(([id]) => id);
    tell('Changed. Is it correct now?', { cards: about.map(id => ({ id })), chips: [CHECK[0], ...(u.open ? [`Make it ${flip(u.time)}`] : []), CHECK[1]] });
  },
  async mark({ label, days: ids }) {
    if (!ids.length) { prefix = `mark @ as ${label}`; return tell(`Which day is “${label}”?`, { chips: ['Today', 'Tomorrow'] }); }
    if (!await swap('days', ids.map(id => [id, { text: '', ...days.find(d => d.id === id), id, label }]))) return;
    about = [];
    wrongDay = `mark @ as ${label}`;
    tell(`Done! ${ids.length > 1 ? `I marked ${plural(ids.length, 'day')}.` : 'I marked the day.'}${andMore(ids, 3)} Is it correct?`, { cards: ids.slice(0, 3), chips: CHECK });
  },
  async note({ day: id, text }) {
    if (!text) { prefix = `Note on ${Number(id.slice(5, 7))}/${Number(id.slice(8))}: @`; return tell(`What should I write for ${dayName(id)}?`); }
    const old = days.find(d => d.id === id);
    if (!await swap('days', [[id, { label: '', ...old, id, text: [old?.text, text].filter(Boolean).join('\n') }]])) return;
    about = [];
    wrongDay = '';
    tell('I wrote it down. Is it correct?', { cards: [id], chips: CHECK });
  },
  async punch({ day: id, said, in: start, out: end }) {
    const times = { ...(start && { in: start }), ...(end && { out: end }) }, old = days.find(d => d.id === id), way = times.in ? 'in' : 'out', next = { ...old, ...times }, on = { [today()]: '', [today(-1)]: ' yesterday' }[id] ?? ` on ${dayName(id)}`;
    if (!said && old?.[way]) return tell(`You already timed ${way} at ${clockOf(old[way])}. To change it, say “time ${way} at ${way === 'in' ? 8 : 5} ${way === 'in' ? 'AM' : 'PM'}”.`, { cards: [id] });
    if (!next.in) return tell(`I have no time in${on} yet. Say it first, like “time in at 8 AM”.`);
    if (next.out && next.out <= next.in) return tell(`Time out must be later than time in. I have ${clockOf(next.in)} to ${clockOf(next.out)}. Please say it again.`);
    if (!await saveTimes(id, { ...times, ...(times.in && times.out && { rest: undefined }) })) return;
    about = [];
    wrongDay = '';
    tell(`${times.in && times.out ? `I wrote ${clockOf(times.in)} to ${clockOf(times.out)}` : `Timed ${way} at ${clockOf(times[way])}`}${on}.${next.out ? ` That is ${hm(worked(days.find(d => d.id === id)))}.` : ''} Is it correct?`, { cards: [id], chips: CHECK });
  },
  hours() {
    const h = hoursNow();
    tell(h.goal ? (h.left ? `You have ${hm(h.done)} of ${h.goal} hours. ${hm(h.left)} left, about ${plural(h.more, 'more day')}.` : `You finished all ${h.goal} hours! 🎉`) : `You have ${hm(h.done)} so far. Tell me your goal in OJT hours, and I can count what is left.`, { chips: [['Open OJT hours', 'hours', '']] });
  },
  list({ what, day }) {
    if (what === 'off') {
      const off = days.filter(d => ['Day off', 'Holiday'].includes(d.label) && d.id >= today()).map(d => d.id).sort();
      return tell(off.length ? `Your next free day is ${dayName(off[0])}.` : 'No day off is marked yet. You can say “mark Friday as my day off”.', { cards: off.slice(0, 3) });
    }
    const all = everyTime().filter(n => !n.done).sort((a, b) => a.at.localeCompare(b.at)), end = today(6);
    const list = what === 'day' ? all.filter(n => n.at.startsWith(day)) : what === 'next' ? all.filter(n => n.at > stamp()).slice(0, 1) : all.filter(n => n.at.slice(0, 10) <= end);
    const marked = days.filter(d => (what === 'day' ? d.id === day : what === 'week' && d.id >= today() && d.id <= end)).map(d => d.id).sort(), name = what === 'day' ? dayName(day) : 'The next 7 days';
    about = what === 'next' ? list.map(n => n.id) : about;
    if (!list.length) return tell(what === 'next' ? 'Nothing is coming up.' : `${name}: no reminders.`, { cards: marked.slice(0, 3) });
    tell(what === 'next' ? 'This is next:' : `${name}: ${plural(list.length, 'reminder')}.${andMore(list, 6)}`, { cards: [...marked.slice(0, 3), ...list.slice(0, 6).map(n => ({ id: n.id, at: n.at }))] });
  },
  find(u) {
    const n = u.about && best(notes.filter(x => !x.done), u.about);
    if (!n) return noIdea();
    about = [n.id];
    tell(`${n.text} is ${when(n.at)}.`, { cards: [{ id: n.id }] });
  },
  async done(u) {
    const n = best(notes.filter(x => !x.done), u.about) ?? (/^(?:it|that|this)?$/i.test(u.about) ? byId(about[0]) : null);
    if (!n) return tell(u.loose ? 'Nice work! 🎉' : `I could not find “${u.about}”.`);
    if (!await swap('notes', [[n.id, ticked(n)]])) return;
    about = [n.id];
    tell(n.repeat ? 'Nice work! 🎉 I moved it to the next time.' : 'Nice work! 🎉', { cards: [{ id: n.id }], chips: ['Undo'] });
  },
  delete(u) {
    const n = u.about ? best(notes.filter(x => !x.done), u.about) : null, ids = u.about ? [n?.id].filter(Boolean) : about.filter(byId);
    if (!ids.length) return tell(u.about ? `I could not find “${u.about}”.` : 'Which reminder? Say its name, like “delete OJT”.');
    wipe = ids;
    tell(ids.length > 1 ? `Delete these ${ids.length}?` : 'Delete this one?', { cards: ids.map(id => ({ id })), chips: ['Yes, delete', 'No, keep it'] });
  },
  async undo() {
    if (!back) return tell('There is nothing to undo.');
    const run = back;
    back = null;
    if (await run()) tell('OK, it is back to how it was.');
  },
  async yes(u, asked) {
    if (asked.wipe) {
      if (!await swap('notes', asked.wipe.map(id => [id]))) return;
      about = [];
      return tell('Deleted.', { chips: ['Undo'] });
    }
    if (talk.at(-2)?.casual) return tell(oneOf('yes', ['I am listening. 🌸', 'Nice! Tell me more.', 'Great! Go on.']), { casual: true });
    const n = byId(about[0]);
    if (!n || n.done || !talk.at(-2)?.chips?.includes(CHECK[0])) return tell('Great! 🌸');
    if (pref('push')) tell(`Great! I will remind you ${when(n.at)}. 🌸`);
    else tell('Great, it is saved. Alerts are off, so I cannot remind you while I am closed.', { chips: [['Turn on alerts', 'alarm', '']] });
  },
  async no(u, asked) {
    if (asked.wipe) return tell('OK, I kept it.');
    if (talk.at(-2)?.casual) return /^(?:no|nope|hindi)\W*$/i.test(talk.at(-1).text) ? tell(oneOf('no', ['OK! 🌸', 'No problem!', 'Alright, no worries.']), { casual: true }) : REPLIES.sorry({}, asked);
    if (about.some(byId)) return tell('Sorry! What should I change? You can also just say it, like “8 AM” or “Friday”.', { chips: ['Change the time', 'Change the day', 'Change the name', 'Change the repeat', ['Open it', 'edit', about[0]], 'Delete it'] });
    if (wrongDay === undefined || !back) return tell('OK. Tell me what to do.', { chips: HELP });
    const run = back;
    back = null;
    if (!await run()) return;
    prefix = wrongDay;
    tell(prefix ? 'Sorry! I took it back. Which day should it be?' : 'Sorry! I took it back. Please say it again.', { chips: prefix ? ['Today', 'Tomorrow'] : undefined });
  },
  which(u) { need = { ask: u.ask, change: true }; const [text, chips] = WHICH[u.ask]; tell(text, { chips }); },
  again(u, asked) { ({ need, prefix } = asked); tell('Sorry, I did not get that. Say it again, or say “never mind”.'); },
  stop: () => tell('OK, never mind.'),
  chat({ topic }, asked) {
    ({ need, prefix } = asked); // she can still answer what was asked before
    const now = new Date(), coming = everyTime().filter(n => !n.done && n.at > stamp()).sort((a, b) => a.at.localeCompare(b.at));
    tell(oneOf(topic, LINES[topic]({ name: pref('name') ? ` ${pref('name')}` : '', hour: now.getHours(), clock: clock(now), date: longDay(now), left: coming.filter(n => n.at.startsWith(today())).length, next: coming[0] && `${coming[0].text}, ${when(coming[0].at)}` })), { casual: true, ...(topic === 'danger' && { danger: true, chips: [['Call 0917-899-8727', 'call', '']] }) });
  },
  // She named a plan but did not ask for anything, so Petal asks once.
  maybe({ u, p }) {
    need = { ask: 'sure', u, p };
    tell(`${u.label === 'Sick' ? 'Oh no, I hope you feel better soon! ' : ''}Do you want me to ${(u.list ?? [u]).map(a => WOULD[a.do](a)).join(', and ')}?`, { chips: ['Yes, please', 'No, thanks'] });
  },
  all: ({ list }) => follow(list),
  // She says that Petal misunderstood. `off` is true when what Petal had just set is gone again.
  sorry({ topic }, asked, off) {
    const then = off ? 'Sorry about that! I misunderstood you, so I took it back.' : 'Sorry about that! I misunderstood you.';
    if (!topic) return tell(`${then} What did you mean?`, { casual: true });
    REPLIES.chat({ topic }, {});
    talk.at(-1).text = `${then} ${talk.at(-1).text}`;
    drawTalk(true);
  },
  say: ({ text }) => tell(text, { ai: true, casual: true }),
  help: () => tell('Of course! What do you need? I can chat with you, set reminders, change or delete them, mark days, add notes, count your OJT hours and tell you what is coming up.', { chips: HELP }),
  unknown: noIdea,
  open({ where }) { $('#chat').close(); ({ narrative: () => go('story'), themes: () => go('look'), home: () => go('home') }[where] ?? QUICK[where])(); },
};
let told; // what she last told Petal without asking for anything, for a "remind me" right after it
let wrongDay; // the sentence to finish after a wrong day: "mark @ as Day off"
async function hear(text) {
  text = text.trim();
  if (!text || answering) return;
  answering = true;
  talk.push({ me: true, text });
  drawTalk(true);
  const asked = { need, prefix, wipe }, last = byId(about[0]), options = { last: last && !last.done ? last : undefined, need, told, notes: notes.filter(n => !n.done) };
  need = wipe = undefined;
  prefix = '';
  let u = understand(text, options);
  if (asked.prefix && !['stop', 'undo', 'no'].includes(u.do)) { const whole = understand(asked.prefix.replace('@', () => text)); if (whole.do === 'note' || whole.days?.length) u = whole; }
  told = u.loose || u.do === 'maybe' ? text : undefined;
  if (u.ask) u.said = text; // "the night before" may be the answer
  try {
    const off = u.do === 'sorry' && talk.at(-2)?.chips?.includes(CHECK[1]) && await takeBack();
    const open = notes.filter(n => !n.done), agreed = asked.need?.u && u === asked.need.u, answers = talk.at(-2)?.ai && !clear(u); // the AI may have asked her something
    const plan = pref('ai') && !agreed && (answers || unsure(u, text, name => best(open, name))) && await think(text);
    const heavy = talk.at(-2)?.casual && talk.slice(-7, -1).some(m => m.danger) && !HERE.includes(u.topic); // she may hurt herself, so a "no" must not get "No problem!"
    if (!plan && heavy && ['chat', 'yes', 'no', 'sorry', 'stop', 'unknown'].includes(u.do)) return REPLIES.chat({ topic: 'care' }, asked);
    if (!plan) return await REPLIES[u.do](u, asked, off);
    const invited = answers && u.do !== 'maybe' && talk.at(-2).text.includes('?'); // she answers the AI's question
    const sly = invited || wants(text) ? [] : plan.filter(a => WOULD[a.do]); // the AI wants to do what she did not ask for
    if (!sly.length) return await follow(plan, off);
    REPLIES.maybe({ u: sly.length > 1 ? { do: 'all', list: sly } : sly[0] });
    if (off) tookBack();
  } finally { answering = false; }
}
// Does everything the AI planned. One undo takes all of it back.
async function follow(plan, off) {
  const backs = [];
  for (const a of plan) {
    if (a.do === 'undo') { off ||= await takeBack(); continue; }
    if (a.id) about = [a.id];
    const was = back;
    await REPLIES[a.do](a, {});
    if (back && back !== was) backs.unshift(back);
  }
  if (backs.length > 1) back = async () => { for (const undo of backs) if (!await undo()) return false; return true; };
  if (talk.at(-1).me) return off ? REPLIES.sorry({}, {}, true) : tell('There is nothing to undo.');
  if (off) tookBack();
}
// The AI does not know if an undo worked, so Petal says it.
function tookBack() {
  const m = talk.at(-1);
  m.text = m.ai ? `${m.text} I took back what I just did.` : `I took back the last one. ${m.text}`;
  drawTalk(true);
}
// Undoes the last thing without a word. What she did not ask for should not stay.
async function takeBack() {
  const run = back;
  back = null;
  about = [];
  return !!run && await run();
}
// Google's AI reads what the rules could not. Without an answer from it, the rules' own answer is used.
async function think(text) {
  hint();
  talk.push({ thinking: true });
  drawTalk(true);
  const shown = c => (typeof c === 'string' ? `${c} ${days.find(d => d.id === c)?.label ?? ''}` : byId(c.id) ? `${byId(c.id).text}, ${byId(c.id).at}` : 'deleted');
  const said = talk.filter(m => m.text).map(m => ({ me: m.me, text: m.cards?.length ? `${m.text} [${m.cards.map(shown).join('; ')}]` : m.text })); // what the cards say, so "the other one" makes sense
  try { return await askAI(text, notes, said); } catch (e) {
    hint(e.message === 'limit' ? 'The free AI limit is used up for now, so I used my own rules.' : 'I could not reach the AI, so I used my own rules.');
  } finally { talk = talk.filter(m => !m.thinking); drawTalk(); }
}
$('#chat').addEventListener('submit', e => { e.preventDefault(); actions['chat-send'](); });
$('#chat').addEventListener('close', () => ear?.halt());
$('#chat').addEventListener('input', () => { ear?.halt(); fit(); }); // she types instead
$('#chat').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.id === 'ask-text') { e.preventDefault(); actions['chat-send'](); } });
$('#chat').addEventListener('click', e => { if (e.target.closest('[data-act]:not(.mic, .go)')) ear?.halt(); }, true);

// --- her voice. Web apps on the iPhone's Home Screen often may not listen; the keyboard's own mic always can ---
const Speech = window.SpeechRecognition ?? window.webkitSpeechRecognition;
const touch = matchMedia('(pointer: coarse)');
const NO_VOICE = 'This browser cannot turn voice into text.';
let ear, deaf = Speech ? '' : NO_VOICE, tongue = 'en-PH'; // `deaf` says why it cannot listen
// Where the browser cannot write down her voice (Brave, many Home Screen apps), Petal records it and Google's AI writes it down, if she turned that on.
const taped = () => pref('ai') && window.MediaRecorder && deaf && (deaf === NO_VOICE || touch.matches);
// Has the same methods and events as the browser's own, so listen() works with both.
class Tape {
  async start() {
    try { this.sound = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return this.onerror({ error: 'not-allowed' }); }
    if (this.off) return this.free();
    const mimeType = ['audio/webm;codecs=opus', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported(t)), parts = [];
    this.tape = new MediaRecorder(this.sound, { mimeType, audioBitsPerSecond: 32000 });
    this.tape.ondataavailable = e => parts.push(e.data);
    this.tape.onstop = async () => {
      this.free();
      if (this.off) return;
      hint('Writing down what you said…');
      let wrong = '';
      try {
        const transcript = await hearAI(new Blob(parts, { type: mimeType.split(';')[0] }));
        if (this.off) return;
        if (transcript) this.onresult({ results: [[{ transcript }]] }); else wrong = 'I did not hear anything. Tap the mic and try again.';
      } catch (e) { wrong = e.message === 'limit' ? 'The free AI limit is used up for now. Please type instead.' : 'I could not write that down. Check your internet and try again.'; }
      if (this.off) return;
      hint(wrong);
      this.onend();
    };
    this.tape.start();
    this.onstart();
  }
  free() { this.sound.getTracks().forEach(t => t.stop()); }
  stop() { if (this.tape?.state === 'recording') this.tape.stop(); }
  abort() { this.off = true; this.stop(); }
}
// Listens until she taps the square or sends, however long she thinks. The words go in the box, so she can fix them first.
function listen() {
  if (ear && !ear.done) return ear.started ? ear.finish() : ear.cannot();
  ear?.halt();
  const box = $('#ask-text');
  if (!taped() && (!Speech || deaf && touch.matches)) { hint(); return box.focus(); } // a computer tries again: she may have allowed the mic since
  const me = ear = new (taped() ? Tape : Speech)(), dots = $('#wave').children, loud = Array(dots.length).fill(0);
  let failed, slow, quiet, beat, last = 0, level = 0, kept = box.value.trim(); // `kept` is what was in the box before
  const show = on => {
    $('#ask').classList.toggle('hearing', on);
    box.placeholder = on ? 'Listening…' : 'Talk or type here';
    $('#ask .mic').innerHTML = icon(on ? 'stop' : 'mic');
    $('#ask .mic').setAttribute('aria-label', on ? 'Stop listening' : 'Talk');
    clearInterval(beat);
    if (on) beat = setInterval(() => { // each dot is a moment, the newest on the right
      loud.push(Math.max(level, me.level?.() ?? 0));
      loud.shift();
      level *= .6;
      loud.forEach((n, i) => { dots[i].style.height = `${3 + n * 21}px`; });
    }, 90);
  };
  const stop = () => { clearTimeout(slow); clearTimeout(quiet); show(false); me.quit?.(); if (ear === me) ear = null; };
  const rest = () => { clearTimeout(quiet); quiet = setTimeout(() => { if (me.sound) return me.finish(); me.halt(); if (!box.value) hint('I did not hear anything. Tap the mic and try again.'); }, 60000); }; // she may have walked away
  me.halt = () => { stop(); me.abort(); };
  // The last word may still be on its way, so it waits a moment for it. `then` runs after that.
  me.finish = then => {
    if (then) me.then = then;
    if (me.done) return;
    me.done = true;
    clearTimeout(quiet);
    show(false);
    me.stop();
    quiet = setTimeout(me.over, me.sound ? 30000 : 1200); // a recording is written down first
  };
  me.over = () => { if (ear !== me) return; me.halt(); fit(); if (me.then) me.then(); else if (!touch.matches) box.focus(); };
  const cannot = me.cannot = (why = 'The mic is blocked here.') => { failed = true; deaf = why; me.halt(); if (taped() && !(me instanceof Tape)) return listen(); hint(); box.focus(); move($('#ask-hint'), [{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 500 }); };
  Object.assign(me, { lang: tongue, interimResults: true, continuous: true });
  me.onstart = () => {
    last = Date.now();
    if (me.started) return;
    me.started = true;
    if (!me.sound) deaf = '';
    clearTimeout(slow);
    hint();
    rest();
    loudness(me);
  };
  me.onresult = e => {
    if (ear !== me) return;
    const text = [kept, ...[...e.results].map(r => r[0].transcript)].join(' ').replace(/\s+/g, ' ').trim();
    if (text === box.value) return;
    level = 1;
    box.value = text;
    fit();
    if (!me.done) rest();
  };
  me.onerror = ({ error }) => {
    if (failed || ear !== me || ['no-speech', 'aborted'].includes(error)) return; // onend goes on
    if (me.again || me.done) return me.over();
    if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(error)) return cannot();
    if (error === 'network' && navigator.onLine) return cannot(NO_VOICE); // Brave has the mic but no speech service
    failed = true;
    stop();
    if (error === 'language-not-supported' && tongue !== 'en-US') { tongue = 'en-US'; return listen(); }
    hint(error === 'network' ? 'Voice needs the internet. You can type instead.' : 'That did not work. Tap the mic and try again.');
  };
  me.onend = () => { // browsers stop by themselves after a pause, so it starts again
    if (failed || ear !== me) return;
    if (!me.started) return cannot();
    if (me.done) return me.over();
    kept = box.value;
    me.again = true;
    setTimeout(() => { if (ear === me && !me.done) try { me.start(); } catch { me.over(); } }, Date.now() - last < 500 ? 500 : 0);
  };
  // It may be waiting for her to allow the mic, so it never gives up by itself. An iPhone may also just stay silent.
  slow = setTimeout(() => hint('Tap Allow if you are asked. If nothing happens, tap the square.'), 1500);
  if (!touch.matches) box.focus(); // so Enter sends it. On a phone this would open the keyboard
  hint();
  show(true);
  try { me.start(); } catch { cannot(); }
}
// On a computer the dots follow how loud she is. A phone lets one thing use the mic, so there they follow her words, or the recording.
async function loudness(me) {
  if (!me.sound && (touch.matches || !window.chrome)) return;
  const sound = me.sound ?? await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
  if (!sound) return;
  const room = new AudioContext(), meter = room.createAnalyser(), wave = new Uint8Array(meter.fftSize = 512);
  me.quit = () => { sound.getTracks().forEach(t => t.stop()); room.close(); me.quit = null; };
  if (ear !== me || me.done) return me.quit();
  room.resume(); // an iPhone starts it paused
  room.createMediaStreamSource(sound).connect(meter);
  me.level = () => { meter.getByteTimeDomainData(wave); return Math.min(1, Math.max(...wave.map(v => Math.abs(v - 128))) / 50); };
}
// The box grows with what she says, up to five lines.
const fit = () => { const box = $('#ask-text'); if (!box) return; box.style.height = 'auto'; box.style.height = `${box.scrollHeight}px`; box.scrollTop = 1e5; };

// --- alerts ---
let pushSent = null, pushBusy = false; // the times the sender has now, or null when that is not known
const sendTimes = async (endpoint, times) => {
  const r = await fetch(PUSH_URL, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint, times }), signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`Sender answered ${r.status}`);
};
const dueTimes = () => [...new Set(alerts(notes).map(a => a.at))].filter(t => t > Date.now()).sort((a, b) => a - b).slice(0, 500);
const helper = async () => await navigator.serviceWorker?.getRegistration() && navigator.serviceWorker.ready; // `ready` alone waits forever where there is none
const subscription = async () => (await helper())?.pushManager.getSubscription();
// Runs after every change and every 15 seconds, so a change made offline goes out later.
async function syncPush() {
  const times = dueTimes();
  if (!pref('push') || pushBusy || pushSent === String(times)) return;
  pushBusy = true;
  try {
    const sub = await subscription();
    if (!sub) { // turned off in iPhone Settings
      localStorage.removeItem('petal-push');
      if (tab === 'look') render();
      return say('Alerts have stopped.', 'Turn on', () => setPush(true));
    }
    await sendTimes(sub.endpoint, times);
    pushSent = String(times);
  } catch { /* offline: the next run tries again */ } finally {
    pushBusy = false;
  }
}
async function setPush(on) {
  try {
    if (!on) {
      localStorage.removeItem('petal-push');
      const sub = await subscription(), endpoint = sub?.endpoint;
      await sub?.unsubscribe();
      if (endpoint) sendTimes(endpoint, []).catch(() => {}); // unsubscribed already, so nothing can arrive
      return;
    }
    if (navigator.standalone === false) return say('Add Petal to your Home Screen first, then turn this on there.');
    if (!('PushManager' in window) || !navigator.serviceWorker) return say('This phone needs iOS 16.4 or later for alerts.');
    // Ask first: iPhone only allows the question straight after a tap.
    if (await Notification.requestPermission() !== 'granted') return say('Alerts are off. Allow them in iPhone Settings, under Petal.');
    const worker = await helper();
    if (!worker) return say('Alerts work once Petal is online, on its own web address.');
    const sub = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: PUSH_KEY });
    await sendTimes(sub.endpoint, dueTimes());
    pushSent = null;
    pref('push', 'on');
    say('Alerts are on');
  } catch {
    say(on ? 'Could not turn on alerts. Check your internet and try again.' : 'Could not turn off fully. Try again.');
  } finally {
    render();
    if ($('#alarm').open) openAlarm();
  }
}
function openAlarm() {
  const isOn = pref('push'), blocked = window.Notification?.permission === 'denied';
  document.body.append($('#toast')); // the next line would throw it away
  $('#alarm').innerHTML = `<header><span></span><b>Alerts</b><button data-act="alarm-close">Close</button></header>
    <div class="group"><div class="line"><span class="emoji" aria-hidden="true">${icon('bell')}</span><span class="words"><b>Alerts are ${isOn ? 'on' : blocked ? 'blocked' : 'off'}</b>
      <small>${isOn ? 'Petal reminds you even when it is closed.' : blocked ? `${touch.matches ? 'iPhone' : 'This browser'} is blocking them. Follow the steps below.` : 'Turn them on to be reminded when Petal is closed.'}</small></span></div></div>
    <button class="big wide" data-act="${isOn ? 'alarm-test' : 'alarm-on'}">${isOn ? 'Send a test alert' : 'Turn on alerts'}</button>
    <div class="group"><button class="line tint" data-act="ring-try">${icon('bell')}Hear the alarm</button></div>
    <p class="foot">With Petal open, an alarm rings for up to 6 minutes. With Petal closed, it comes as an alert each minute, up to ${RINGS + 1} times. Silent mode and Focus can mute that, so for waking up, set the iPhone Clock too.</p>
    <h2>Not getting alerts?</h2>
    <ol><li>Open Petal from its icon on the Home Screen, not from Safari.</li><li>In iPhone <b>Settings</b>, open <b>Notifications</b>, then <b>Petal</b>, and turn on <b>Allow Notifications</b>.</li><li>Turn off Focus or Do Not Disturb.</li><li>Stay connected to the internet.</li></ol>`;
  if (!$('#alarm').open) lift($('#alarm'));
  if (!$('#toast').hidden) $('#alarm').append($('#toast')); // back above the screen
}

// --- alarm: rings on the screen while Petal is open. When it is closed, the sender wakes the phone each minute instead (see alerts.js) ---
const TUNE = [[0, 659], [.17, 784], [.34, 988], [.51, 1319], [.95, 988], [1.12, 1319]]; // seconds and pitch, like a music box
let sound, tune, rung, ringLoop, rungSince; // `rung` is the reminder that rings now, without an id when she only tries it
// Browsers allow sound only after a tap, so the first tap prepares it.
function wakeSound() {
  if (!window.AudioContext) return;
  sound ??= new AudioContext();
  if (sound.state !== 'running') sound.resume().catch(() => {});
}
for (const tap of ['click', 'touchend']) addEventListener(tap, () => { if (rung || notes.some(n => n.ring && !n.done)) wakeSound(); }, true);
function playTune(loud) {
  if (sound?.state !== 'running') return;
  tune = sound.createGain();
  tune.gain.value = loud;
  tune.connect(sound.destination);
  for (const [after, pitch] of TUNE) for (const [times, part] of [[1, .5], [2, .2], [3, .08]]) {
    const note = sound.createOscillator(), fade = sound.createGain(), at = sound.currentTime + .05 + after;
    note.frequency.value = pitch * times;
    fade.gain.setValueAtTime(0, at);
    fade.gain.linearRampToValueAtTime(part, at + .012);
    fade.gain.exponentialRampToValueAtTime(.001, at + 1.1);
    note.connect(fade).connect(tune);
    note.start(at);
    note.stop(at + 1.2);
  }
}
const hush = n => navigator.serviceWorker?.ready.then(r => r.getNotifications()).then(all => all.filter(x => x.tag.startsWith(n.id)).forEach(x => x.close())).catch(() => {}); // its alert on the lock screen goes too
const ringingNow = () => ringing(notes.map(n => (n.done ? n : latestAt(n))));
function openRing(n) {
  rung = n;
  rungSince = Date.now();
  ear?.halt(); // the mic would hear the alarm
  document.body.append($('#toast')); // the next line would throw it away
  $('#ring').innerHTML = `<canvas></canvas><div class="ringing"><p class="clock"></p><p class="ring-face" aria-hidden="true"><span>${esc(n.emoji)}</span></p><p class="mute" hidden>Tap anywhere for sound</p></div>
    <div class="ring-do"><h2>${esc(n.text)}</h2>${n.more ? `<p class="more">${esc(n.more)}</p>` : ''}<p>Snooze</p><div class="snoozes">${[5, 10, 30].map(m => `<button data-act="ring-snooze" data-id="${m}">${m} min</button>`).join('')}</div><button class="big wide" data-act="ring-stop">Stop</button></div>`;
  lift($('#ring'));
  showBackdrop();
  if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhone: also with the silent switch on
  wakeSound();
  const round = () => {
    if (rung.id && !ringingNow().some(x => x.id === rung.id)) return $('#ring').close(); // nobody came
    $('#ring .clock').textContent = clock(new Date());
    $('#ring .mute').hidden = sound?.state === 'running'; // opened without a tap, so the phone keeps it silent
    playTune(Math.min(.45, .1 + (Date.now() - rungSince) / 60000)); // starts soft, full after 20 seconds
    buzz(true);
    if (haptics()) navigator.vibrate?.([400, 200, 400]);
  };
  setTimeout(() => { if (rung) round(); }, 150); // the sound needs a moment to wake up
  ringLoop = setInterval(round, 2600);
}
$('#ring').addEventListener('cancel', e => e.preventDefault());
$('#ring').addEventListener('close', () => {
  clearInterval(ringLoop);
  tune?.disconnect();
  rung = null;
  navigator.vibrate?.(0);
  if (navigator.audioSession) navigator.audioSession.type = 'auto';
  showBackdrop();
});
setInterval(() => { const n = !rung && ringingNow()[0]; if (n) openRing(n); }, 1000);

// --- haptics: a small tick on each tap ---
// Web apps on iPhone cannot vibrate, but its own switch control ticks. Until iOS 26.4 a script may flip a hidden one. Since 26.5 a finger
// has to land on a real one, so the main buttons carry an invisible switch. Cards and days do not: it could get in the way of scrolling.
const TICKS = 'nav button, .big, .save, .tick, .bell, .widget:not(.ojt), .count, .marks button, .cal-top button, .dial button, .repeats button, .themes button, .views button, .turns button, .chips button, .snoozes button, .mic, .go, dialog header button';
const iosTick = 'switch' in HTMLInputElement.prototype;
const haptics = () => pref('haptics') !== 'off';
const ticker = document.createElement('label');
ticker.innerHTML = '<input type="checkbox" switch>';
document.head.append(ticker);
function buzz(strong) {
  if (!haptics()) return;
  if (iosTick) ticker.click(); else navigator.vibrate?.(strong ? [14, 70, 24] : 9);
}
function layTicks() {
  if (!iosTick) return;
  document.querySelectorAll('.switch').forEach(s => s.toggleAttribute('switch', haptics()));
  if (!haptics()) return document.querySelectorAll('.tap').forEach(t => t.remove());
  document.querySelectorAll(TICKS).forEach(b => b.querySelector(':scope > .tap') ?? b.insertAdjacentHTML('beforeend', '<input type="checkbox" switch class="tap" tabindex="-1" aria-hidden="true">'));
}
new MutationObserver(layTicks).observe(document.body, { childList: true, subtree: true });

// --- motions when she taps. A phone set to Reduce Motion gets none ---
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const move = (el, frames, options) => (calm.matches || !el ? Promise.resolve() : el.animate(frames, { easing: 'cubic-bezier(.2, .9, .3, 1)', fill: 'backwards', ...options }).finished.catch(() => {}));
// Petals fly out from where she tapped.
function burst(x, y, count = 5, far = 34) {
  if (calm.matches) return;
  const box = document.createElement('div');
  box.className = 'burst';
  box.innerHTML = '<svg viewBox="-5 -9 10 9.4"><use href="#petal"/></svg>'.repeat(count);
  box.style.translate = `${x}px ${y}px`;
  front().append(box); // above an open sheet
  Promise.all([...box.children].map((p, i) => {
    const turn = (i + Math.random() * .6) / count * 360, a = turn * Math.PI / 180, r = far * (.7 + Math.random() * .6), dx = Math.sin(a) * r, dy = -Math.cos(a) * r;
    return move(p, [{ transform: `rotate(${turn}deg) scale(.3)`, opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) rotate(${turn + 60}deg) scale(1)`, opacity: 1, offset: .55 },
      { transform: `translate(${dx * 1.15}px, ${dy + far * .7}px) rotate(${turn + 190}deg) scale(.7)`, opacity: 0 }], { duration: 620 + count * 14, fill: 'both', easing: 'cubic-bezier(.15, .7, .4, 1)' });
  })).then(() => box.remove());
}
const rise = root => [...root.children].slice(0, 9).forEach((el, i) => move(el, [{ opacity: 0, transform: 'translateY(18px)' }, {}], { duration: 380, delay: i * 40 }));
const blossom = root => root.querySelectorAll('.bloom, .art svg').forEach((el, i) => move(el, [{ scale: 0, rotate: '-90deg' }, {}], { duration: 520, delay: 60 + i * 45, easing: 'cubic-bezier(.3, 1.5, .5, 1)' }));
const monthAfter = (month, by) => { const [y, m] = month.split('-').map(Number); return stamp(new Date(y, m - 1 + by, 1)).slice(0, 7); };
function slideMonth(root, by) {
  move(root.querySelector('.cal-days'), [{ opacity: 0, transform: `translateX(${by * 40}px)` }, {}], { duration: 340 });
  blossom(root);
}
function go(to, still) {
  tab = to;
  render();
  showBackdrop();
  scrollTo(0, 0);
  if (!still) rise($('#view'));
  blossom($('#view'));
}

// --- intro: the first thing she sees, full screen over the live picture. The tour is separate: it comes after, if she wants it. ---
// The flower of the app icon. It opens one petal at a time, and then the clock hands turn.
const BLOOM = `<svg class="sprig" viewBox="-184 -184 368 368" aria-hidden="true"><defs>
  <linearGradient id="bl-pink" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff86ac"/><stop offset=".42" stop-color="#ffd2e0"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <linearGradient id="bl-gold" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffb03a"/><stop offset="1" stop-color="#ffe07a"/></linearGradient></defs>
  ${[72, 144, 216, 288, 0].map(turn => `<g transform="rotate(${turn})"><g class="leaf" style="--i:${turn / 72}"><path d="M0 0C-62-26-92-104-56-172Q-24-166 0-140 24-166 56-172C92-104 62-26 0 0Z" fill="url(#bl-${turn === 72 ? 'gold' : 'pink'})"/><path class="vein" d="M0-62V-112M-20-66Q-33-92-35-122M20-66Q33-92 35-122"/></g></g>`).join('')}
  <g class="hands"><circle r="47"/><path d="M0 0V-31"/><path d="M0 0 19 11"/></g></svg>`;
const DEMO = `<div class="demo" aria-hidden="true"><p class="me">Set me up 7:30 AM for my OJT</p>
  <div class="note" style="--c:${COLORS.sky}"><span class="open"><span class="emoji">💼</span><span class="words"><b>OJT</b><small>Tomorrow, 7:30 AM</small></span></span>${icon('done')}</div>
  <div class="pair"><div class="card"><small>${icon('badge')}OJT hours</small><b>176 h</b><progress max="486" value="176"></progress></div><div class="card"><small>${icon('write')}Narrative</small><b>Week 1</b><span class="snaps">💄🌸📷</span></div></div></div>`;
const BANNER = '<div class="demo top-most" aria-hidden="true"><div class="banner glass"><img src="icon-180.png" alt=""><span class="words"><b>💼 OJT</b><small>Today, 7:30 AM</small></span><small>now</small></div></div>';
const views = (kind, all, canvas) => `<div class="strip" data-kind="${kind}">${all.map(([id, { label }]) => `<button type="button" data-act="intro-view" data-id="${id}" aria-pressed="${id === (kind === 'who' ? whoId() : themeId())}"><span class="shot"><canvas ${canvas(id)}></canvas></span>${label}</button>`).join('')}</div>`;
const INTRO = [
  { id: 'hello', stage: `${BLOOM}<h1 tabindex="-1">Petal</h1><p>Your OJT, one petal at a time</p>`, next: 'Get started' },
  ...(INSTALL ? [{ id: 'install', title: 'Put me on your Home Screen', later: 'Look around here first', extra: () => `<ol>${(IN_APP
    ? ['Tap <b>•••</b> in the corner', 'Tap <b>Open in browser</b> or <b>Open in Safari</b>', 'I will show you the next step there']
    : [`Tap <b>Share</b> ${icon('share')}, maybe under <b>•••</b>`, 'Tap <b>Add to Home Screen</b>, then <b>Add</b>', 'Open <b>Petal</b> from its new icon']).map(t => `<li><span>${t}</span></li>`).join('')}</ol>
    <p>Set me up there, not here. ${IN_APP ? 'This page' : 'Safari'} and the app save separately.</p>` }] : [
    { id: 'demo', stage: DEMO, title: 'Say it, and it’s set', text: 'Reminders, alarms, days off, OJT hours and your report, all in one place.' },
    { id: 'name', title: 'What should I call you?', extra: () => `<input id="name" class="field" maxlength="30" placeholder="Your name" aria-label="Your name" autocomplete="off" enterkeyhint="next" value="${esc(pref('name'))}">` },
    { id: 'view', title: 'Make it yours', text: 'Pick who stands here, and where.', extra: () => views('who', Object.entries(PEOPLE), id => `data-still="${themeId()}" data-who="${id}" data-near="1"`) + views('theme', Object.entries(THEMES).filter(([id]) => id !== 'mine'), id => `data-still="${id}" data-who="${whoId()}"`) },
    { id: 'alerts', stage: BANNER, title: 'Never miss your shift', text: 'With alerts on, I can remind you even when I am closed.', next: 'Turn on alerts', act: 'intro-alerts', later: 'Not now' },
    { id: 'ready', stage: BLOOM, title: () => `You’re all set${pref('name') ? `, ${esc(pref('name'))}` : ''}!`, text: 'Want a quick look around first?', next: 'Show me around', act: 'intro-tour', later: 'Start using Petal', done: true },
  ]),
];
const petalSteps = (at, of) => `<p class="steps" role="img" aria-label="Step ${at + 1} of ${of}">${Array.from({ length: of }, (_, n) => `<svg viewBox="-5 -9 10 9.4"${n === at ? ' class="now"' : ''}><use href="#petal"/></svg>`).join('')}</p>`;
let pages = [], page = 0;
function startIntro() {
  pages = INTRO.filter(s => s.id !== 'alerts' || !pref('push'));
  go('home', true);
  document.body.append($('#toast'));
  lift($('#intro'));
  showIntro(0);
}
function showIntro(i) {
  document.activeElement?.blur(); // saves a name she is still typing
  const s = pages[i], box = $('#intro'), [stage, pane] = box.querySelectorAll('.stage, .pane'), next = s.done ? 'intro-end' : 'intro-next';
  page = i;
  box.dataset.page = s.id;
  stage.innerHTML = s.stage ?? '';
  pane.innerHTML = `${s.title ? `${pages.length > 2 ? petalSteps(i - 1, pages.length - 1) : ''}<h2 tabindex="-1">${typeof s.title === 'string' ? s.title : s.title()}</h2>` : ''}${s.text ? `<p>${s.text}</p>` : ''}${s.extra?.() ?? ''}
    ${s.next || !s.later ? `<button type="button" class="big wide" data-act="${s.act ?? 'intro-next'}">${s.next ?? 'Next'}</button>` : ''}${s.later ? `<button type="button" class="later" data-act="${pages[i + 1] ? next : 'intro-end'}">${s.later}</button>` : ''}`;
  stillScenes(pane.querySelectorAll('[data-still]'));
  pane.querySelectorAll('.strip [aria-pressed=true]').forEach(b => { b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetWidth / 2 + b.offsetWidth / 2; });
  rise(pane);
  box.querySelector('h1, h2').focus({ preventScroll: true }); // a screen reader starts at the title
  if (s.done) for (const x of [.25, .5, .75]) burst(innerWidth * x, innerHeight * .28, 9, 120);
}
function endIntro(still) {
  pref('tour', 'done');
  document.activeElement?.blur();
  $('#intro').close();
  document.body.append($('#toast'));
  go('home', still);
}
$('#intro .pane').addEventListener('submit', e => { e.preventDefault(); showIntro(page + 1); });
$('#intro').addEventListener('cancel', e => { e.preventDefault(); endIntro(); });

// --- tour: points at the real thing on the screen, again from Themes ---
const TOUR = [
  { tab: 'home', at: '.askbar', title: 'Just tell me', text: 'Tap the mic and say “set me up 7:30 AM for my OJT”. I set it, show it, and ask if it is correct.' },
  { tab: 'home', at: 'nav .add', title: 'Add a reminder', text: 'Tap the flower. Pick an emoji, date and time, and add photos. Turn on <b>Ring like an alarm</b> when you must not miss it.' },
  { tab: 'home', at: '.note .open', title: 'Change or finish it', text: 'Tap a card to edit its date, time or photos. Tap its circle when you are done.' },
  { tab: 'home', at: '.week', title: 'Your widgets', text: 'Your week, next reminder, days off and a photo of yours. Hide any of them in Themes.' },
  { tab: 'home', at: '.ojt', title: 'Count your OJT hours', text: 'Tap <b>Time in</b> when you start and <b>Time out</b> when you finish. Tap the hours to set your goal and send your daily time record.' },
  { tab: 'all', at: '.cal-days [aria-current]', title: 'Every day is a flower', text: 'Tap a day to mark a day off or write notes. Small petals under a day are its reminders. Swipe to change the month.' },
  { tab: 'story', at: '#view .big, #view .note', title: 'Write your report', text: 'Type like in Word and put photos in it. Tap a photo to drag or resize it. Tap <b>Send</b> to get it on your laptop as a Word file.' },
  { tab: 'look', at: '.themes [data-id=mine]', title: 'Make it yours', text: 'Pick a character and a theme, or use your own picture or video, like your favorite anime.' },
  { tab: 'look', at: '.line:has(#alerts)', title: 'Turn on alerts', text: 'Then I can remind you even when I am closed. This needs internet.', extra: () => (pref('push') ? '' : '<button type="button" class="field tint" data-act="tour-alerts">Turn on alerts</button>') },
  { tab: 'look', at: '[data-act=tour]', title: 'See this again', text: 'Tap here anytime you forget how something works.' },
];
let steps = [], step = 0;
function startTour() {
  steps = [...TOUR];
  document.body.append($('#toast'));
  showStep(0);
}
function showStep(i) {
  const s = steps[i], back = i < step;
  if (!s) return endTour();
  if (s.tab && s.tab !== tab) go(s.tab, true); // still, because the light needs to know where things are
  if (!$(s.at)) return steps.splice(i, 1), showStep(back ? i - 1 : i); // nothing to point at, such as a card when there is none yet
  step = i;
  $('#tip').innerHTML = `<h2>${s.title}</h2><p>${s.text}</p>${s.extra?.() ?? ''}
    ${petalSteps(i, steps.length)}
    <div class="turns"><button type="button" data-act="${i ? 'tour-back' : 'tour-end'}">${i ? 'Back' : 'Skip'}</button>${i && i < steps.length - 1 ? '<button type="button" data-act="tour-end">Skip</button>' : ''}<button type="button" class="big" data-act="tour-next">${i < steps.length - 1 ? 'Next' : 'Done'}</button></div>`;
  if (!$('#tour').open) lift($('#tour'));
  placeStep();
  rise($('#tip'));
  $('#tip .big').focus({ preventScroll: true });
}
function placeStep() {
  const s = steps[step], at = s?.at && $(s.at), spot = $('#spot'), tip = $('#tip');
  spot.hidden = !at;
  tip.style.top = '';
  if (!at) return;
  const room = 8, fits = block => {
    at.scrollIntoView({ block });
    const r = at.getBoundingClientRect(), above = r.top > innerHeight - r.bottom, y = above ? r.top - room - 14 - tip.offsetHeight : r.bottom + room + 14;
    Object.assign(spot.style, { left: `${r.left - room}px`, top: `${r.top - room}px`, width: `${r.width + 2 * room}px`, height: `${r.height + 2 * room}px` });
    tip.style.top = `${Math.max(8, Math.min(y, innerHeight - tip.offsetHeight - 8))}px`;
    return y >= 8 && y + tip.offsetHeight <= innerHeight - 8;
  };
  if (!fits('center')) fits('start'); // a small phone: more room below when it sits at the top
}
function endTour() {
  $('#tour').close();
  document.body.append($('#toast'));
  go('home');
}
$('#tip').addEventListener('submit', e => { e.preventDefault(); showStep(step + 1); });
$('#tour').addEventListener('cancel', e => { e.preventDefault(); endTour(); });

// --- actions ---
const byId = id => notes.find(n => n.id === id);
const press = (row, b) => row.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
const actions = {
  add: () => (tab === 'story' ? openStory() : openForm()),
  story: b => openStory(stories.find(s => s.id === b.dataset.id)),
  async 'story-close'() {
    if (await saveStory()) return closeStory();
    say('Not saved. The phone’s storage may be full.', 'Close anyway', closeStory);
  },
  async 'story-delete'() {
    const old = { ...stories.find(s => s.id === story.id), title: $('#story-title').value.trim(), html: pageHtml() }; // Undo brings back her latest words
    clearTimeout(storyTimer);
    if (!await commit('stories', s => s.delete(old.id))) return;
    await closeStory();
    say('Deleted', 'Undo', () => write('stories', s => s.put(old)));
  },
  send: () => (!$('#story-title').value.trim() && blank() ? say('Write something first.') : openSend()),
  'send-close': () => $('#send').close(),
  async 'send-go'() { await shareFile(outbox); $('#send').close(); },
  format({ dataset: { id } }) {
    backToText();
    mark();
    const anchor = getSelection().anchorNode, on = isOn(id, anchor.nodeType === 1 ? anchor : anchor.parentElement);
    if (id === 'heading') document.execCommand('formatBlock', false, on ? 'p' : 'h2');
    else if (id === 'highlight') document.execCommand('hiliteColor', false, on ? PLAIN : YELLOW);
    else document.execCommand(id.startsWith('justify') && on ? 'justifyLeft' : id);
    tidy();
    showFormats();
    changed();
    mark();
  },
  undo: () => goBack(-1),
  redo: () => goBack(1),
  'page-tools'(b) {
    const bar = $('#page-tools');
    bar.hidden = !bar.hidden;
    b.setAttribute('aria-expanded', !bar.hidden);
  },
  look(b) {
    const { id } = b.dataset, typing = document.activeElement === paper(), list = LOOK[id], now = lookNow();
    story.look = { ...now, [id]: list[(list.indexOf(now[id]) + 1) % list.length] };
    showLook();
    if (!typing) $(`#page-tools [data-id=${id}]`).focus({ preventScroll: true });
    changed();
  },
  'photo-size'(b) { mark(); resize(picked, b.dataset.id === 'small' ? HALF : 100); placeGrip(); changed(); mark(); },
  'photo-side'(b) {
    const line = lineOf(picked);
    mark();
    for (const p of [line, captionOf(line)]) if (p) p.style.textAlign = b.dataset.id;
    placeGrip();
    changed();
    mark();
  },
  async 'photo-turn'() {
    const img = picked, target = story, blob = await photoBlob(img.dataset.photo), photo = blob && await keepPhoto(blob, true);
    if (!photo || story !== target || !img.isConnected) return;
    mark();
    img.dataset.photo = photo.id;
    img.setAttribute('width', photo.width);
    img.setAttribute('height', photo.height);
    img.removeAttribute('src');
    resize(img, partOf(img));
    await showPhotos(paper());
    placeGrip();
    changed();
    mark();
  },
  // The number in front comes by itself, and Word can make a list of figures from it.
  'photo-caption'() {
    const line = lineOf(picked);
    let caption = captionOf(line);
    mark();
    if (!caption) {
      caption = document.createElement('p');
      caption.className = 'caption';
      caption.style.textAlign = line.style.textAlign;
      caption.innerHTML = '<br>';
      line.after(caption);
    }
    pick(null);
    paper().focus();
    getSelection().selectAllChildren(caption);
    getSelection().collapseToEnd();
    caption.scrollIntoView({ block: 'center' });
    changed();
    mark();
  },
  'photo-cut'() {
    const page = story, img = picked, line = img.parentNode, next = img.nextSibling, block = lineOf(img), caption = block.querySelectorAll('img').length === 1 && captionOf(block);
    mark();
    pick(null);
    img.remove();
    if (caption) caption.remove();
    changed();
    mark();
    say('Photo removed', 'Undo', () => {
      if (story !== page) return;
      if (!line.isConnected || !block.isConnected) return actions.undo(); // the page was drawn again since
      line.insertBefore(img, next?.parentNode === line ? next : null);
      if (caption) block.after(caption);
      changed();
      mark();
    });
  },
  async edit(b) { if (!dayId || await closeDay()) openForm(byId(b.dataset.id)); },
  day: b => openDay(b.dataset.id),
  frame: () => $('#frame').click(),
  settings: () => $('#settings').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }),
  'day-close': () => closeDay(),
  punch: () => punch(),
  hours: () => openHours(),
  'hours-close': () => $('#hours').close(),
  'hours-month'(b) { hoursMonth = monthAfter(hoursMonth, Number(b.dataset.id)); drawHours(); $(`[data-act=hours-month][data-id="${b.dataset.id}"]`).focus({ preventScroll: true }); },
  dtr: () => sendRecord(),
  work(b) {
    const id = b.dataset.id, open = plan.open === id ? '' : id;
    Object.assign(plan, { open, dial: 'hour', time: work[id] ?? (dayId === today() ? stamp().slice(11) : id === 'in' ? '08:00' : '17:00') });
    if (open && !$('#day-label').value) pressMark($('#day-label').value = 'OJT day');
    drawWork(b);
    openPetals();
    const dial = $('#work .dial');
    dial?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    move(dial, [{ opacity: 0, transform: 'translateY(-14px)' }, {}], { duration: 320 });
  },
  'work-rest'(b) { work.rest = Number(b.dataset.id); drawWork(b); },
  'work-clear'() {
    const old = work, id = dayId;
    work = { in: undefined, out: undefined, rest: undefined };
    plan.open = '';
    drawWork();
    say('Times cleared', 'Undo', () => { if (dayId === id) { work = old; drawWork(); } else saveTimes(id, old); });
  },
  async 'day-add'() { const date = dayId; if (await closeDay()) openForm(null, date); },
  mark(b) {
    $('#day-label').value = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.id;
    pressMark($('#day-label').value);
  },
  month(b) {
    const by = Number(b.dataset.id);
    month = by ? monthAfter(month, by) : today().slice(0, 7);
    render();
    $(`[data-act=month][data-id="${by}"]`).focus({ preventScroll: true });
    slideMonth($('#view'), by);
  },
  plan(b) {
    Object.assign(plan, { open: plan.open === b.dataset.id ? '' : b.dataset.id, month: plan.date.slice(0, 7), dial: 'hour' });
    drawPlan(b);
    openPetals();
    blossom($('#plan'));
    const shown = $('#plan .cal, #plan .dial');
    shown?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    move(shown, [{ opacity: 0, transform: 'translateY(-14px)' }, {}], { duration: 320 });
  },
  'plan-month'(b) {
    const by = Number(b.dataset.id);
    plan.month = by ? monthAfter(plan.month, by) : today().slice(0, 7);
    drawPlan(b);
    slideMonth($('#plan'), by);
  },
  'plan-day'(b) {
    plan.date = b.dataset.id;
    plan.month = plan.date.slice(0, 7);
    drawPlan(b);
    move($('#plan [aria-pressed=true] .bloom'), [{ scale: 0, rotate: '-120deg' }, {}], { duration: 480, easing: 'cubic-bezier(.3, 1.6, .5, 1)' });
  },
  'plan-dial'(b) { plan.dial = b.dataset.id; drawPlan(b); openPetals(); },
  // An hour first, then the petals turn into minutes.
  'plan-set'(b) {
    const n = Number(b.dataset.id), now = minutesOf(plan.time), hours = plan.dial === 'hour';
    plan.time = timeOf(hours ? (now >= 720 ? 720 : 0) + n * 60 + now % 60 : now - now % 60 + n * 5);
    if (hours) plan.dial = 'minute';
    drawPlan(b);
    if (hours) openPetals(); else move($('.dial .on'), [{ scale: .7 }, {}], { duration: 380, easing: 'cubic-bezier(.3, 1.8, .5, 1)' });
  },
  'plan-half'(b) { plan.time = timeOf(minutesOf(plan.time) % 720 + (b.dataset.id === 'pm' ? 720 : 0)); drawPlan(b); },
  'plan-minute'(b) { plan.time = timeOf(minutesOf(plan.time) + Number(b.dataset.id)); plan.dial = 'minute'; drawPlan(b); },
  'plan-repeat'(b) {
    plan.repeat = b.dataset.id;
    drawPlan(b);
    document.querySelectorAll('.repeats [aria-pressed=true] svg').forEach((el, i) => move(el, [{ transform: 'translateY(8px) scale(.3)' }, {}], { duration: 360, delay: i * 40, easing: 'cubic-bezier(.3, 1.8, .5, 1)' }));
  },
  close: () => $('#sheet').close(),
  async tick(b) {
    const old = byId(b.dataset.id);
    if (old.done) return put({ ...old, done: false, doneAt: 0 });
    await move(b.closest('.note'), [{}, { opacity: 0, transform: 'translateX(60px) rotate(2deg)' }], { duration: 260, fill: 'both', easing: 'ease-in' });
    if (await put(ticked(old))) say('Done! 🎉', 'Undo', () => put(old));
  },
  async delete() {
    const old = byId(draft.id);
    if (!await write('notes', s => s.delete(old.id))) return;
    $('#sheet').close();
    say('Deleted', 'Undo', () => put(old));
  },
  emoji(b) { draft.emoji = b.dataset.id; $('#picked').textContent = draft.emoji; press(b.parentElement, b); },
  color(b) { draft.color = b.dataset.id; $('#picked').style.setProperty('--c', COLORS[draft.color]); press(b.parentElement, b); },
  zoom: b => b.parentElement.classList.toggle('zoomed'),
  'photo-remove'(b) { draft.photos.splice(b.dataset.id, 1); drawPhotos(); },
  theme(b) {
    if (b.dataset.id === 'mine' && !mine) return $('#background').click();
    pref('theme', b.dataset.id);
    render();
    showBackdrop();
    move($('#scene'), [{ opacity: 0, scale: 1.08 }, {}], { duration: 500 });
  },
  who(b) { pref('who', b.dataset.id); render(); },
  write: () => openStory(),
  chat: () => openChat(),
  'chat-talk'() { openChat(); listen(); },
  'chat-close': () => $('#chat').close(),
  'chat-say': b => hear(b.textContent),
  'chat-send'() {
    if (ear?.started) return ear.finish(actions['chat-send']); // it comes back here with her last word
    ear?.halt();
    const box = $('#ask-text'), text = box.value;
    if (!text.trim() || answering) return;
    box.value = '';
    fit();
    hear(text);
  },
  mic: () => listen(),
  alarm: () => openAlarm(),
  call: () => { location.href = 'tel:09178998727'; },
  'alarm-close': () => $('#alarm').close(),
  'alarm-on': () => setPush(true),
  // A real reminder, so it takes the whole way: this phone, the sender, and back.
  async 'alarm-test'() {
    if (await put({ id: crypto.randomUUID(), emoji: '🔔', color: 'lemon', text: 'Test alert', more: '', repeat: '', at: stamp(new Date(Date.now() + 120000)), photos: [] })) say('Close Petal now. The alert comes in about 2 minutes.');
  },
  'ring-try'() { $('#alarm').close(); openRing({ emoji: '⏰', text: 'This is how it rings' }); },
  async 'ring-stop'() {
    const n = rung;
    $('#ring').close();
    if (!n.id) return;
    hush(n);
    if (/^(?:wake|alarm)/i.test(n.text)) { if (await put(ticked(n))) say(new Date().getHours() < 11 ? 'Good morning! 🌸' : 'Alarm stopped'); return; } // there is nothing left to do
    if (await put({ ...n, quiet: n.at })) say('Stopped. Is it done too?', 'Yes, done', () => put(ticked(n)));
  },
  async 'ring-snooze'(b) {
    const n = rung, until = stamp(new Date(Date.now() + b.dataset.id * 60000 + 30000));
    $('#ring').close();
    if (n.id) hush(n);
    if (!n.id) return say('This was only a test, so it will not ring again.');
    if (await put({ ...n, snooze: { for: n.at, until } })) say(`I will ring again at ${clock(new Date(until))}`);
  },
  intro: () => startIntro(),
  'intro-next': () => showIntro(page + 1),
  'intro-back': () => showIntro(page - 1),
  'intro-end': () => endIntro(),
  'intro-tour'() { endIntro(true); startTour(); }, // still, because the light needs to know where things are
  async 'intro-alerts'(b) { b.disabled = true; await setPush(true); b.disabled = false; if (pref('push') && b.isConnected) showIntro(page + 1); },
  'intro-view'(b) { // the picture behind changes at once, and so do the faces in the other row
    const { kind } = b.parentElement.dataset;
    if (kind === 'theme') actions.theme(b); else { actions.who(b); showBackdrop(); }
    press(b.parentElement, b);
    const others = [...document.querySelectorAll(`#intro .strip:not([data-kind=${kind}]) canvas`)];
    for (const c of others) c.dataset[kind === 'theme' ? 'still' : 'who'] = b.dataset.id;
    stillScenes(others);
  },
  tour: () => startTour(),
  'tour-next': () => showStep(step + 1),
  'tour-back': () => showStep(step - 1),
  'tour-end': endTour,
  'tour-alerts': () => setPush(true),
  toast() { $('#toast').hidden = true; toastRun?.(); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act], button[data-tab]'), save = e.target.matches('.tap') && e.target.closest('.save'); // body has a data-tab too
  if (save?.form) return save.form.requestSubmit(); // the switch on top took the tap
  if (!b) return;
  if (!e.target.matches('.tap')) buzz(b.matches('.tick[aria-pressed=false]')); // with a switch on top, the phone ticks by itself
  const spin = b.matches('.add') && b.firstElementChild;
  if (spin) move(spin, [{ rotate: '0deg' }, { rotate: '144deg' }], { duration: 600 });
  if (e.clientX && !b.closest('.bar')) burst(e.clientX, e.clientY, ...(b.matches('.tick[aria-pressed=false]') ? [16, 80] : [])); // a big one for something finished
  if (b.dataset.act) return void actions[b.dataset.act](b);
  go(b.dataset.tab);
});
// Swipe the calendar to change the month.
let swipe;
document.addEventListener('touchstart', e => { swipe = e.touches.length === 1 && e.target.closest('.cal:has(.cal-top)') ? e.touches[0] : null; }, { passive: true });
document.addEventListener('touchend', e => {
  if (!swipe) return;
  const dx = e.changedTouches[0].clientX - swipe.clientX, dy = e.changedTouches[0].clientY - swipe.clientY;
  if (Math.abs(dx) > 50 && Math.abs(dy) < Math.abs(dx) / 2) actions[swipe.target.closest('#plan') ? 'plan-month' : 'month']({ dataset: { act: 'none', id: dx < 0 ? 1 : -1 } });
}, { passive: true });
document.addEventListener('change', async e => {
  const { id, files, checked, value } = e.target;
  if (id === 'name') pref('name', value.trim());
  if (id === 'goal' || id === 'before') { pref(id, Math.min(5000, Math.max(0, Number(value) || 0))); render(); drawHours(); }
  if (e.target.dataset.widget) pref('hidden', [...document.querySelectorAll('[data-widget]:not(:checked)')].map(w => w.dataset.widget).join(' '));
  if (id === 'alerts') setPush(checked);
  if (id === 'motion') pref('motion', checked ? 'on' : 'off');
  if (id === 'ai') pref('ai', checked ? 'on' : '');
  if (id === 'haptics') { pref('haptics', checked ? 'on' : 'off'); layTicks(); }
  if (e.target.matches('.switch') && !iosTick) buzz();
  if (id === 'frame' && files[0]) {
    const photo = await keepPhoto(files[0]);
    e.target.value = '';
    if (photo) write('meta', s => s.put({ id: 'frame', photo: photo.id }));
  }
  if (id === 'background' && files[0]) {
    const file = files[0];
    if (!/^(image|video)\//.test(file.type)) return say('Pick a picture or a video.');
    if (file.size > 80e6) return say('That file is over 80 MB. Pick a shorter video.');
    if (!await write('meta', s => s.put({ id: 'background', file }))) return;
    pref('theme', 'mine');
    render();
    showBackdrop();
    say('Your background is on Home');
  }
  if (id === 'story-photos') {
    const chosen = [...files];
    e.target.value = '';
    addStoryPhotos(chosen);
  }
  if (id === 'add-photos') {
    const target = draft, picked = [...files];
    e.target.value = '';
    for (const file of picked) {
      const photo = await keepPhoto(file);
      if (photo) target.photos.push(photo.id);
    }
    if (draft === target) drawPhotos();
  }
});
// The iPhone keyboard has every emoji. Only the first one typed is used.
document.addEventListener('input', e => {
  if (e.target.id !== 'own-emoji') return;
  const first = [...new Intl.Segmenter().segment(e.target.value)].map(s => s.segment).find(s => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(s));
  if (!first) return;
  draft.emoji = first;
  $('#picked').textContent = first;
  $('.emojis').innerHTML = emojiRow();
  e.target.value = '';
  e.target.blur();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveStory(); saveDay(); ear?.halt(); } else refresh(); showBackdrop(); });
addEventListener('resize', () => { showBackdrop(); if ($('#tour').open) placeStep(); });

let shownAt = stamp();
async function refresh() {
  syncPush();
  if (stamp() === shownAt || tab === 'look') return; // redrawing would take the name field away while typing
  shownAt = stamp();
  await load();
  render();
}
setInterval(refresh, 15000);

await load();
render();
showBackdrop();
clearPhotos();
// Quick actions: ./?do=add starts right there. The manifest lists them for a long press on the icon.
const QUICK = { ask: () => openChat(), add: () => openForm(), time: () => punch(), today: () => openDay(today()), write: () => { go('story'); openStory(); }, calendar: () => go('all'), alerts: () => openAlarm() };
const quick = new URLSearchParams(location.search).get('do');
if (quick) history.replaceState(null, '', location.pathname); // so opening it again starts at Home
if (!pref('tour')) startIntro(); else if (Object.hasOwn(QUICK, quick ?? '')) QUICK[quick]();
navigator.storage?.persist?.();
if (location.hostname !== 'localhost') navigator.serviceWorker?.register('sw.js'); // on localhost the files change all the time
