// Smarter Ask Petal. When her words are more than understand.js can read, they go to Google's Gemini through our own small server, which keeps the key.
// Only if she turned it on in Settings. The app works the same without it.
const server = () => (location.protocol === 'http:' ? '/ai' : 'https://petal-ai.glambook.workers.dev'); // http is only this project's preview on a PC
async function send(body, type) {
  const r = await fetch(server(), { method: 'POST', headers: { 'Content-Type': type }, body, signal: AbortSignal.timeout(25000) });
  const reply = await r.json();
  if (!r.ok) throw new Error(reply.error);
  return reply;
}
// -> what to do, in the same form as understand(), or nothing when no part of the answer is usable
export async function askAI(said, notes, talk) {
  const now = new Date(), coming = notes.filter(n => !n.done).sort((a, b) => a.at.localeCompare(b.at)).slice(0, 40);
  const { actions } = await send(JSON.stringify({
    said, now: `${now.toLocaleDateString('en-US', { weekday: 'long' })} ${stamp(now)}`,
    notes: coming.map(({ text, at, repeat }) => ({ text, at, repeat })), talk: talk.slice(-7, -1).map(({ me, text }) => ({ me, text })),
  }), 'application/json');
  return checked(actions, coming, now);
}
export const hearAI = async sound => (await send(sound, sound.type)).heard;

// The rules did not get it, or they would save a name that is half a sentence ("Client ako, pa-remind naman the night before").
const LEFTOVER = /\b(?:ako|ko|mo|naman|yung|kasi|pero|tapos|before|after|remind|so|if|because|then)\b|\d\s*[ap]m\b/i;
export const unsure = (u, text, known) => ['unknown', 'again'].includes(u.do) || (u.about && !known(u.about)) || (u.do === 'find' && !(u.about && /^(?:when|what time|kailan|anong oras)\b/i.test(text))) || (['add', 'mark'].includes(u.do) && (LEFTOVER.test(u.text ?? u.label ?? '') || (u.text ?? '').split(' ').length > 9));

const pad = n => String(n).padStart(2, '0');
const stamp = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const isTime = t => /^\d\d:\d\d$/.test(t) && t < '24:00' && t.slice(3) < '60';
const isMoment = s => /^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(s) && isTime(s.slice(11)) && stamp(new Date(s)) === s;
const REPEATS = { once: '', day: 'day', weekday: 'weekday', week: 'week', month: 'month' };

// An AI can be wrong or make things up, so only what fits the app goes on.
export function checked(actions, coming, now = new Date()) {
  const words = (x, n) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : ''), some = x => (Array.isArray(x) ? [...new Set(x)].sort() : []);
  const good = (Array.isArray(actions) ? actions : []).slice(0, 5).map(a => {
    const note = coming[a.id - 1], text = words(a.text, 120), days = some(a.days).filter(d => isMoment(`${d}T00:00`)).slice(0, 31), repeat = REPEATS[a.repeat];
    const time = isTime(a.time) ? a.time : undefined, start = isTime(a.in) ? a.in : undefined, end = isTime(a.out) ? a.out : undefined;
    if (a.do === 'add') {
      const times = some(a.times).filter(t => isMoment(t) && t > stamp(now)).slice(0, 14);
      return text && times.length && { do: 'add', text, times, repeat: repeat ?? '', ...(a.ring === true && { ring: true }) };
    }
    if (a.do === 'change') return note && (time || days.length || text || repeat !== undefined) && { do: 'change', id: note.id, time, days: days.length ? days.slice(0, 1) : undefined, repeat, ...(text && { text }) };
    if (a.do === 'done' || a.do === 'delete') return note && { do: a.do, id: note.id, about: '' };
    if (a.do === 'mark') return words(a.label, 40) && days.length && { do: 'mark', label: words(a.label, 40), days };
    if (a.do === 'note') return text && days.length && { do: 'note', day: days[0], text };
    if (a.do === 'punch') return (start || end) && (days[0] ?? '') <= stamp(now).slice(0, 10) && { do: 'punch', day: days[0] ?? stamp(now).slice(0, 10), said: true, in: start, out: end };
    if (a.do === 'list') return days.length ? { do: 'list', what: 'day', day: days[0] } : { do: 'list', what: 'week' };
    if (a.do === 'hours') return { do: 'hours' };
    return a.do === 'say' && words(a.text, 400) && { do: 'say', text: words(a.text, 400) };
  }).filter(Boolean);
  // Petal says what it did by itself, so next to other actions only a question stays
  const plan = good.some(a => a.do !== 'say') ? good.filter(a => a.do !== 'say' || a.text.includes('?')) : good;
  return plan.length ? plan : undefined;
}
