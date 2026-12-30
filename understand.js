// Turns "I want you to set me up 7:30 am for my OJT" into something Petal can do. It is a set of rules, not a language model:
// it needs no internet, and what she says stays on the phone. English, with everyday Tagalog words.
import { topicOf } from './smalltalk.js';

const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50 }, ONES = SMALL.slice(1, 10).join('|');
const HOURS = ['una', 'dos', 'tres', 'k[uw]+atro', 'singko', 'sais', 's[iy]+ete', 'otso', 'n[uw]+ebe', 'd[iy]+es', 'onse', 'dose'];
const DAYS = ['sunday|linggo', 'monday|lunes', 'tuesday|martes', 'wednesday|miyerkules', 'thursday|huwebes', 'friday|biyernes', 'saturday|sabado'];
const SHORT = ['sun', 'mon', 'tues?', 'wed', 'thu(?:rs?)?', 'fri', 'sat'];
const MONTHS = ['jan(?:uary)?|enero', 'feb(?:ruary)?|pebrero', 'mar(?:ch)?|marso', 'apr(?:il)?|abril', 'may|mayo', 'june?|hunyo', 'july?|hulyo', 'aug(?:ust)?|agosto', 'sep(?:t(?:ember)?)?|setyembre', 'oct(?:ober)?|oktubre', 'nov(?:ember)?|nobyembre', 'dec(?:ember)?|disyembre'];
const H = `(\\d{1,2}|${SMALL.slice(1, 13).join('|')})`, M = `(\\d{2}|(?:${Object.keys(TENS).join('|')})(?:[- ](?:${ONES}))?|(?:oh|o)[- ](?:${ONES})|${SMALL.slice(10).join('|')})`;
const COUNT = `(\\d{1,3}|half an?|an?|(?:${Object.keys(TENS).join('|')})(?:[- ](?:${ONES}))?|${SMALL.slice(1).join('|')})`;
const DAY = DAYS.join('|'), MONTH = MONTHS.join('|'), TH = '(?:st|nd|rd|th)', PART = 'morning|afternoon|evening|night|umaga|hapon|gabi|tanghali|madaling araw';
const re = (s, flags = 'i') => new RegExp(s, flags);
const number = w => {
  if (/^\d+$/.test(w)) return Number(w);
  if (/^half/i.test(w)) return .5;
  if (/^an?$/i.test(w)) return 1;
  return w.toLowerCase().split(/[- ]/).reduce((sum, x) => sum + (TENS[x] ?? Math.max(0, SMALL.indexOf(x))), 0);
};
const which = (list, word) => list.findIndex(x => re(`^(?:${x})$`).test(word));

const pad = n => String(n).padStart(2, '0');
const day = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const clock = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;

// Takes the parts it knows out of the sentence. What is left is what the reminder is about.
function read(text, now, { bare, old, later } = {}) { // `later` says that another day is already known
  let rest = ` ${text} `;
  const p = { days: null }, take = (s, use) => {
    const m = re(s).exec(rest);
    if (!m || use(m) === false) return false;
    rest = `${rest.slice(0, m.index)} ${rest.slice(m.index + m[0].length)}`;
    return true;
  };
  const from = '(?:\\b(?:at|by|around|about|on|for|to|sa|ng|this|coming|of)\\s+)*';

  // from now
  take(`\\b(?:in|after|within)\\s+${COUNT}\\s+(minute|min|hour|hr|oras|minuto)s?(\\s+and a half)?\\b|\\b${COUNT}\\s+(minute|min|hour|hr)s?\\s+from now\\b`, m => {
    const n = number(m[1] ?? m[4]) + (m[3] ? .5 : 0);
    p.exact = new Date(+now + n * (/^[ho]/i.test(m[2] ?? m[5]) ? 3600000 : 60000));
  });

  // how often. "My daily report" is a name, "daily at 8" is a repeat.
  const alone = '\\b(?!\\s+(?!at|by|for|to|from|on|in|every|starting|please|remind|alarm|reminder)[a-z])';
  const list = `(?:${DAY})s?(?:(?:\\s*,\\s*|\\s+and\\s+|\\s+at\\s+|\\s*,\\s*and\\s+|\\s+)(?:${DAY})s?)*`;
  const weekly = m => { p.repeat = 'week'; p.weekdays = [...m[0].matchAll(re(DAY, 'gi'))].map(([w]) => which(DAYS, w)); };
  take('\\b(?:only once|just once|one time only|(?:do not|don\'?t|never|no) repeat(?:ing)?|not every ?day|isang beses)\\b', () => { p.repeat = ''; })
    || take(`\\b(?:every |each |tuwing )?(?:mon(?:day)?|lunes)\\s*(?:to|-|through|until|hanggang)\\s*(?:fri(?:day)?|biyernes)\\b|\\b(?:on |every |each |during )?(?:week|work|school) ?days?\\b(?<!school day)`, () => { p.repeat = 'weekday'; })
    || take(`\\b(?:every ?day|each day|araw[- ]araw)\\b|\\bdaily${alone}`, () => { p.repeat = 'day'; })
    || take(`\\b(?:every|each|tuwing)\\s+(${PART})\\b`, m => { p.repeat = 'day'; p.part = m[1].toLowerCase(); })
    || take(`\\b(?:every week|each week|kada linggo|linggo[- ]linggo)\\b|\\bweekly${alone}`, () => { p.repeat = 'week'; })
    || take(`\\b(?:every month|each month|buwan[- ]buwan|kada buwan)\\b|\\bmonthly${alone}`, () => { p.repeat = 'month'; })
    || take(`\\b(?:every|each)\\s+(?:the\\s+)?(\\d{1,2})${TH}(?: of (?:the|every|each) month)?\\b`, m => { p.repeat = 'month'; p.monthDay = Number(m[1]); })
    || take(`\\b(?:every|each|tuwing|kada)\\s+${list}\\b`, weekly) || take(`\\b(?:on\\s+)?(?:${DAY})s(?:(?:\\s*,\\s*|\\s+and\\s+)+(?:${DAY})s)*\\b`, weekly);

  // which day
  const y = now.getFullYear(), base = plus(now, 0);
  const dated = (month, d, year) => { const at = new Date(year ?? y, month, d); if (at.getMonth() !== month) return false; if (!year && at < base) at.setFullYear(y + 1); p.date = day(at); };
  const inMonth = d => { if (d < 1 || d > 31) return false; let at = new Date(y, now.getMonth(), d); if (at < base || at.getDate() !== d) at = new Date(y, now.getMonth() + 1, d); if (at.getDate() !== d) return false; p.date = day(at); };
  const span = m => { // "January 4 to 8", at most a month
    if (dated(which(MONTHS, m[1]), Number(m[2])) === false) return false;
    const start = p.date;
    if (dated(which(MONTHS, m[3] ?? m[1]), Number(m[4])) === false || p.date <= start) { delete p.date; return false; }
    const [y1, m1, d1] = start.split('-').map(Number), last = p.date;
    p.dates = Array.from({ length: 31 }, (_, i) => day(new Date(y1, m1 - 1, d1 + i))).filter(d => d <= last);
    p.date = start;
  };
  const nextWeek = w => { p.date = day(plus(now, 8 - (now.getDay() || 7) + (w + 6) % 7)); }; // weeks start on Monday here
  if (p.monthDay) inMonth(p.monthDay);
  else if (!p.weekdays) {
    take(`${from}(?:\\bfrom\\s+)?\\b(${MONTH})\\.?\\s+(\\d{1,2})${TH}?\\s*(?:to|-|–|until|till|through|hanggang)\\s*(?:(${MONTH})\\.?\\s+)?(\\d{1,2})${TH}?\\b(?!\\s*(?:[ap]\\.?\\s?m\\b|:))`, span)
      || take(`${from}\\bnext week\\s+(?:on\\s+)?(${DAY})\\b|${from}\\b(${DAY})\\s+(?:of\\s+)?next week\\b`, m => nextWeek(which(DAYS, m[1] ?? m[2])))
      || take(`${from}\\b(?:next )?weekend\\b`, () => { p.weekday = 6; })
      || take(`${from}\\b(${MONTH})\\.?\\s+(\\d{1,2})${TH}?\\b(?:,?\\s+(20\\d\\d)\\b)?`, m => dated(which(MONTHS, m[1]), Number(m[2]), m[3] && Number(m[3])))
      || take(`${from}\\b(?:the\\s+)?(\\d{1,2})${TH}?\\s+(?:of\\s+|ng\\s+)?(${MONTH})\\b(?:,?\\s+(20\\d\\d)\\b)?`, m => dated(which(MONTHS, m[2]), Number(m[1]), m[3] && Number(m[3])))
      || take(`${from}\\b(\\d{1,2})/(\\d{1,2})(?:/(?:20)?(\\d\\d))?\\b`, m => (Number(m[1]) > 12 ? dated(Number(m[2]) - 1, Number(m[1]), m[3] && 2000 + Number(m[3])) : dated(Number(m[1]) - 1, Number(m[2]), m[3] && 2000 + Number(m[3]))))
      || take('\\b(?:the )?day after tomorrow\\b|\\b(?:sa )?makalawa\\b', () => { p.date = day(plus(now, 2)); })
      || take(`${from}\\b(?:tomorrow|tomorow|tommorow|tmrw?|bukas)\\b(?:\\s+(?:ng|na))?`, () => { p.date = day(plus(now, 1)); })
      || take('\\btonight\\b|\\bmamayang gabi\\b', () => { p.date = day(now); p.part = 'night'; })
      || take(`${from}\\b(?:today|ngayon(?:g araw)?|mamaya(?:ng)?)\\b`, () => { p.date = day(now); })
      || take(`\\b(?:in|after)\\s+${COUNT}\\s+(day|araw|week|month)s?\\b|\\b${COUNT}\\s+(day|week|month)s?\\s+from now\\b`, m => { const n = number(m[1] ?? m[3]), u = (m[2] ?? m[4]).toLowerCase(); p.date = day(u === 'month' ? new Date(y, now.getMonth() + n, now.getDate()) : plus(now, n * (u === 'week' ? 7 : 1))); })
      || take(`${from}\\bnext week\\b|\\bsusunod na linggo\\b`, () => { p.date = day(plus(now, 7)); })
      || take(`${from}\\bnext month\\b`, () => { p.date = day(new Date(y, now.getMonth() + 1, now.getDate())); })
      || take(`${from}\\b(next\\s+)?(${DAY})\\b(?:\\s+(?:ng|na))?`, m => { p.weekday = which(DAYS, m[2]); p.next = !!m[1]; })
      || take(`\\b(?:on|this|(next))\\s+(${SHORT.join('|')})\\b`, m => { p.weekday = which(SHORT, m[2]); p.next = !!m[1]; })
      || take(`\\b(?:on\\s+)?the\\s+(\\d{1,2})${TH}\\b|\\bon\\s+(\\d{1,2})${TH}\\b`, m => inMonth(Number(m[1] ?? m[2])));
  }

  // what time
  const set = (h, m = 0, half) => { if (h > 23 || m > 59) return false; p.minutes = half ? (h % 12 + (half === 'p' ? 12 : 0)) * 60 + m : h * 60 + m; p.open = !half && h > 0 && h < 13; };
  const AP = '([ap])\\s?\\.?\\s?m\\b\\.?', pre = '(?:\\b(?:at|by|around|about|for|to|from|@|ng|sa|exactly)\\s+)*', soon = `(?=\\s*(?:$|[,.;!?]|(?:for|to|on|in|at|every|each|instead|please|po|and|so|because|sharp|para|ng|sa|na|this|the|${PART})\\b))`;
  const minute = w => { const [a, b] = w.toLowerCase().split(/[- ]/); return /^oh?$/.test(a) ? number(b) : number(w); };
  const timed = () => take(`${pre}\\b(half past|quarter past|quarter to|${COUNT}\\s+(?:minutes?\\s+)?(?:past|to))\\s+${H}\\b(?:\\s*${AP})?`, m => {
    const add = /^half/i.test(m[1]) ? 30 : /^quarter/i.test(m[1]) ? 15 : number(m[2]), total = number(m[3]) * 60 + (/to$/i.test(m[1]) ? -add : add);
    if (!m[4] && !/past|quarter/i.test(m[1]) && !/minute/i.test(m[1])) return false; // "2 to 5" is no time
    return set(Math.floor(total / 60) || 12, total % 60, m[4]?.toLowerCase());
  }) || take(`${pre}\\b${H}(?:\\s*[:.]?\\s*${M})?\\s*${AP}`, m => set(number(m[1]), m[2] ? minute(m[2]) : 0, number(m[1]) < 13 ? m[3].toLowerCase() : undefined))
    || take(`${pre}\\b(?:12\\s+|twelve\\s+)?(noon|midday|midnight|hatinggabi)\\b`, m => set(/mid?night|hating/i.test(m[1]) ? 0 : 12, 0, /mid?night|hating/i.test(m[1]) ? 'a' : 'p'))
    || take(`${pre}\\b(\\d{1,2})[:.]([0-5]\\d)\\b(?:\\s*o'?clock)?`, m => set(Number(m[1]), Number(m[2])))
    || take(`${pre}\\balas?[- ]?(${HOURS.join('|')}|\\d{1,2})(?:\\s+(?:y\\s+)?(medya|\\d{2}))?\\b`, m => set(/^\d/.test(m[1]) ? Number(m[1]) : which(HOURS, m[1]) + 1, m[2] ? (/^m/i.test(m[2]) ? 30 : Number(m[2])) : 0))
    || take(`${pre}\\b${H}(?:\\s+${M})?\\s*o'?clock\\b`, m => set(number(m[1]), m[2] ? minute(m[2]) : 0))
    || take(`\\b(?:at|by|around|@)\\s+${H}(?:\\s+${M})?\\b(?!\\s*(?:%|/|-|${TH}\\b|(?:day|hour|minute|week|month|client|people|person|time)s?\\b))`, m => set(number(m[1]), m[2] ? minute(m[2]) : 0))
    || take(`${pre}\\b${H}\\s+${M}\\b${soon}`, m => set(number(m[1]), minute(m[2])))
    || take(`${pre}\\b(\\d{1,2})\\s+(00|15|30|45)\\b(?!\\s*(?:%|minutes?|hours?|days?|pesos?|people|clients?|pcs|pieces)\\b)`, m => set(Number(m[1]), Number(m[2])))
    || take(`\\b(?:for|to|make it|it'?s|be|sa|ng)\\s+${H}(?:\\s+${M})?\\b${soon}`, m => set(number(m[1]), m[2] ? minute(m[2]) : 0))
    || take(`\\b${H}(?:\\s+${M})?\\s+(?=(?:in the |ng |sa )(?:${PART})\\b)`, m => set(number(m[1]), m[2] ? minute(m[2]) : 0))
    || (bare && take(`^\\s*(?:no|nope|actually|hindi|mali)?[\\s,]*${H}(?:\\s+${M})?[\\s.!]*$`, m => set(number(m[1]), m[2] ? minute(m[2]) : 0)));
  // "8 am to 5 pm" is one reminder with an end, "8 am and 5 pm" is two
  for (let more = true; more;) more = take(`(?<=\\d|(?:\\b|\\d)[ap]\\s?\\.?\\s?m\\.?|clock|\\b(?:${SMALL.slice(1).join('|')}|${Object.keys(TENS).join('|')}))\\s*(to|until|till|-|–|hanggang(?: sa)?|and|&|,)\\s+${H}(?:\\s*[:.]?\\s*${M})?\\s*${AP}`, m => {
    const at = (number(m[2]) % 12 + (/p/i.test(m[4]) ? 12 : 0)) * 60 + (m[3] ? minute(m[3]) : 0);
    if (/^(?:and|&|,)$/i.test(m[1])) (p.also ??= []).push(at); else p.until = at;
  });
  let hasTime = timed();
  if (!hasTime && p.also) { p.minutes = p.also.shift(); hasTime = true; }
  take('\\b(?:right )?after lunch\\b|\\bpagkatapos ng (?:tanghalian|lunch)\\b', () => { p.part = 'lunch'; }) || take(`(?<!good )\\b(?:(?:this|in the|at|sa|ng|during the)\\s+)*(${PART})\\b(?:\\s+(?:ng|na))?`, m => { p.part = m[1].toLowerCase(); });

  // a time without AM or PM: what she most likely means
  const early = /morning|umaga|madaling/.test(p.part ?? ''), at = p.minutes, nowMinutes = now.getHours() * 60 + now.getMinutes(), isToday = !later && !p.date && p.weekday === undefined && !p.weekdays || p.date === day(now);
  if (p.open) {
    const half = at % 720, noon = half + 720, h = half / 60;
    if (p.part) p.minutes = /tanghali/.test(p.part) ? (h >= 10 && h < 12 ? half : noon) : early || (/night|gabi/.test(p.part) && h < 1) ? half : noon;
    else {
      p.guessed = true;
      const dayWork = h >= 5 && /\b(?:wake|gising|ojt|duty|work|class|school|exam|pasok|klase)/i.test(text), likely = dayWork || (h >= 6 && h < 12) ? half : noon;
      p.minutes = h < 1 ? noon : old !== undefined ? (old >= 720 ? noon : half) : isToday && !p.repeat && !dayWork ? [half, noon].find(m => m > nowMinutes && m >= 300 && !(m >= p.until)) ?? likely : likely;
    }
  } else if (at === undefined && p.part) {
    p.guessed = true;
    p.minutes = early ? 480 : /lunch/.test(p.part) ? 780 : /afternoon|hapon/.test(p.part) ? 840 : /tanghali/.test(p.part) ? 720 : /evening/.test(p.part) ? 1080 : 1200;
  }
  const half = /\b(?:actually |make it |should be |not am,? |not pm,? )?\b([ap])\.?m\b\.?/i.exec(rest);
  if (half && !hasTime && old !== undefined) { p.minutes = old % 720 + (/p/i.test(half[1]) ? 720 : 0); rest = rest.replace(half[0], ' '); }

  p.rest = rest.replace(/\s+/g, ' ').trim();
  return p;
}

// The days and the time it comes up, soonest first. Empty without a time.
function settle(p, now) {
  if (p.exact) return [`${day(p.exact)}T${clock(p.exact.getHours() * 60 + p.exact.getMinutes())}`];
  const passed = p.minutes !== undefined && p.minutes <= now.getHours() * 60 + now.getMinutes();
  const ahead = (w, next) => { const n = (w - now.getDay() + 7) % 7; return day(plus(now, n || (next || passed ? 7 : 0))); };
  let days = p.weekdays ? [...new Set(p.weekdays)].map(w => ahead(w)) : p.weekday !== undefined ? [ahead(p.weekday, p.next)] : p.date ? p.dates ?? [p.date] : null;
  p.dated = !!days;
  if (days?.[0] === day(now) && passed && !p.weekdays) { days = p.dates?.slice(1) ?? [day(plus(now, 1))]; p.moved = true; }
  days ??= [day(plus(now, passed ? 1 : 0))];
  if (p.repeat === 'weekday') days = days.map(d => { const at = new Date(`${d}T00:00`); return day(plus(at, { 6: 2, 0: 1 }[at.getDay()] ?? 0)); });
  p.days = days.sort();
  return p.minutes === undefined ? [] : p.days.flatMap(d => [p.minutes, ...(p.also ?? [])].map(m => `${d}T${clock(m)}`));
}

const LEAD = [
  '(?:hey|hi|hello|ok(?:ay)?|yo|so|um+|uh+)\\b,?', 'petal\\b,?', '(?:please|pls|can you|could you|would you|will you|kindly|pwede(?: (?:bang?|mo(?: bang?)?))?|paki)\\b',
  '(?:i|we)(?:\'d| would)? (?:want|need|like)(?: (?:you|petal|the app))?(?: to)?\\b', '(?:just|also|and|then|let\'?s)\\b',
  '(?:set|create|add|schedule|mag-?set|maglagay|gumawa)\\b(?: (?:me|for me|us|ka|ng|mo))*(?: up)?(?: (?:an?|the|my|another|one)\\b)?(?: new)?(?: (?:reminder|alarm|alert|notification|schedule|appointment)s?\\b)?',
  '(?:make|put|give|need|want)\\b(?: me)?(?: (?:an?|the|my|another))?(?: new)? (?:reminder|alarm|alert|notification)s?\\b', '(?:make|give) me\\b', '(?:remind|notify|alert|tell|ping|wake)\\s+(?:me|us)(?:\\s+up)?\\b',
  '(?:i-?|pa-?)?(?:remind|paalala(?:han(?:an)?)?|alala)(?: (?:mo|nyo|niyo))?(?: (?:ako|sa akin|sakin))?\\b', '(?:gisingin) (?:mo|nyo) ako\\b', '(?:don\'?t(?: let me)?|do not) forget\\b', 'remember\\b', 'huwag (?:mong? )?kalimutan\\b', '(?:a |the )?(?:reminder|alarm|alert)s?\\b',
  '(?:it\'?s|it is|that)\\b', '(?:i|we)(?:\'ve| have)(?: got)?(?: to)?\\b', '(?:meron|may|mayroon)(?: akong?)?\\b', '(?:to|for|about|of|at|on|by|in|na|ng|para(?: sa)?|sa|ang|my|the|an?|akin|ako)\\b', '[-–:,.;!?]+'].map(s => re(`^\\s*${s}\\s*`));
const TAIL = re('(?:\\s*[-–:,.;!?]+|\\s+(?:at|on|for|to|by|in|every|and|please|pls|po|ng|sa|na|instead|ok(?:ay)?|from now|about|with|my|the|a|too|thanks?|thank you))\\s*$');
function title(rest) {
  let s = rest.replace(/\s+/g, ' ').trim();
  for (let was; was !== s;) { was = s; for (const x of LEAD) s = s.replace(x, ''); }
  for (let was; was !== s;) { was = s; s = s.replace(TAIL, ''); }
  s = s.trim().replace(/\bojt\b/gi, 'OJT');
  return s.slice(0, 1).toUpperCase() + s.slice(1, 120);
}

// "Time in", "time out at 5", "I worked 8 am to 5 pm yesterday": her OJT hours, today or on a day that has passed.
const PUNCH = /^(?:(?:please|pls|petal|hey|ok(?:ay)?|now|just|already|log|my|i|i'm|i am|i have|i've)\b[\s,]*)*(?:(?:time[ds]?|timing|clock(?:ed|ing)?|punch(?:ed|ing)?)[\s-]*(in|out)\b|(?:worked|rendered|duty|(?:had|did) (?:my )?(?:ojt|duty))\b)/i;
const SPAN = /(?:\bfrom\s+)?\b(\d{1,2})(?:[:.](\d\d))?\s*(?:([ap])\.?\s?m\b\.?)?\s*(?:to|until|till|-|–|hanggang(?: sa)?)\s*(\d{1,2})(?:[:.](\d\d))?\s*(?:([ap])\.?\s?m\b\.?)?/i;
function punch(text, now) {
  const m = PUNCH.exec(text);
  if (!m) return;
  let rest = text.slice(m[0].length), back = 0;
  rest = rest.replace(/\b(?:yesterday|kahapon)\b/i, () => { back = 1; return ' '; });
  // Without AM or PM: in from 5 to 11 is morning, out from 1 to 11 is afternoon or evening.
  const at = (h, min, half, way) => { const n = Number(h) % 12; return Number(h) > 23 || Number(min ?? 0) > 59 ? undefined : clock((half ? n + (/p/i.test(half) ? 12 : 0) : Number(h) > 12 ? Number(h) : n + (way === 'in' ? (n < 5 ? 12 : 0) : 12)) * 60 + Number(min ?? 0)); };
  const times = {};
  if (!m[1]) {
    const s = SPAN.exec(rest);
    if (!s) return;
    Object.assign(times, { in: at(s[1], s[2], s[3], 'in'), out: at(s[4], s[5], s[6], 'out') });
    if (!times.in || !times.out) return;
    rest = rest.replace(s[0], ' ');
  }
  const p = read(rest, now, { bare: !!m[1] }), way = m[1]?.toLowerCase();
  if (/[a-z]/i.test(p.rest.replace(/\b(?:ojt|work|duty|now|na|ako|already|for|from|at|on|in|the|my|po|please|sa|ng|ngayon|hours?|time|today)\b/gi, ''))) return; // it is about something else
  settle({ ...p }, now);
  if (way) times[way] = p.minutes === undefined ? clock(now.getHours() * 60 + now.getMinutes()) : p.open && !p.part ? at(Math.floor(p.minutes / 60) % 12 || 12, p.minutes % 60, '', way) : clock(p.minutes);
  let on = day(plus(now, -back));
  if (!back && (p.date || p.weekday !== undefined)) {
    on = p.date ?? day(plus(now, -((now.getDay() - p.weekday + 7) % 7)));
    const [y, month, d] = on.split('-').map(Number);
    if (on > day(now) && y > now.getFullYear()) on = day(new Date(y - 1, month - 1, d)); // "December 28" was this year
    if (on > day(now)) return; // not yet, so it is a reminder
  }
  return { do: 'punch', day: on, said: !way || p.minutes !== undefined, ...times };
}

const LABELS = [['Day off', /\b(?:day ?off|days off|rest ?day|off (?:duty|work)|(?:am|'m|im|be|is|are|ako) off|walang pasok|no (?:work|ojt|duty|class(?:es)?))\b/i], ['Holiday', /\bholiday\b/i], ['Sick', /\b(?:sick(?: leave| day)?|may sakit)\b/i], ['OJT day', /\bojt days?\b/i], ['School', /\bschool days?\b/i]];
const WHAT = '(?:it|this|that|them|the (?:reminder|alarm|time|date|day)|time|date)';

// `last` is the reminder she is talking about: { at, ... }. `need` is what Petal just asked for: { ask: 'time' | 'text' | 'date' | 'repeat', p, text }.
// Answers { do, ... }: add, change, mark, note, list, done, delete, undo, open, which, yes, no, stop, chat, punch, hours, help or unknown.
export function understand(said, { now = new Date(), last, need } = {}) {
  const spoken = said.replace(/[‘’]/g, "'").replace(/[“”"]/g, '').replace(/\s+/g, ' ').trim().replace(/^(?:yes|yeah|ok(?:ay)?|good|oo)[\s,]+(?:but|pero|and)\s+/i, '').replace(/^(what|when|who|where)s\b/i, "$1's");
  const text = last ? spoken.replace(re(`\\bnot (?:on |at |for |this )?(?:tomorrow|today|bukas|ngayon|${DAY}|\\d{1,2}(?:[:.]\\d\\d)?(?:\\s*[ap]\\.?m\\b\\.?)?)[\\s,]*(?=\\S)(?:but )?`), '') : spoken, low = text.toLowerCase(), words = low.split(' ').length;
  const old = last && Number(last.at.slice(11, 13)) * 60 + Number(last.at.slice(14, 16));
  const command = /\b(?:remind|reminder|alarm|set|schedule|create|paalala|alala|wake)\b/i.test(low);
  if (!text) return { do: 'help' };
  if (need && /^(?:never ?mind|stop|cancel|forget it|wag na|huwag na)\W*$/i.test(low)) return { do: 'stop' };

  if (/^(?:undo|take (?:it|that) back|ibalik)\b/i.test(low)) return { do: 'undo' };
  const topic = topicOf(text);
  if (topic) return { do: 'chat', topic };
  if (need?.ask !== 'text' && !/\b(?:remind|reminder|alarm|paalala|alala)\b/i.test(low)) {
    const hours = punch(text, now);
    if (hours) return hours;
    if (/^(?:my |show (?:me )?(?:my )?)?(?:ojt )?hours\W*$|\b(?:how many|ilang|ilan)\b.*\b(?:hours?|oras)\b(?!.*\b(?:until|before|till|bago)\b)|\bhours?\b.*\b(?:left|remaining|rendered|so far)\b|\b(?:when|kailan)\b.*\b(?:finish|complete|done with|matatapos)\b.*\bojt\b/i.test(low)) return { do: 'hours' };
  }
  if (words < 6 && /^(?:yes|yeah|yep|yup|correct|right|ok(?:ay)?|good|perfect|great|nice|thanks?|thank you|oo|opo|tama|salamat|sige|that'?s (?:right|correct|it))\b/i.test(low) && !/\b(?:but|change|make|pero)\b|\d/i.test(low)) return { do: 'yes' };
  if (/^(?:no|nope|wrong|incorrect|not (?:right|correct)|that'?s (?:wrong|not (?:right|correct))|it'?s wrong|hindi|mali)\b(?:[\s,]*(?:fix it|it'?s wrong|that'?s wrong|wrong|po))?\W*$/i.test(low)) return { do: 'no' };
  let m = /^(?:please )?(?:change|fix|edit|wrong)\s+(?:the |its? )?(time|date|day|name|title|repeat)\W*$/i.exec(low);
  if (m && last) return { do: 'which', ask: { time: 'time', repeat: 'repeat', date: 'date', day: 'date' }[m[1]] ?? 'text' };

  if ((m = /^(?:please )?(?:open|show|go to)(?: me)?(?: the| my)? (calendar|narratives?|reports?|themes?|settings|alerts?|home)\b/i.exec(low))) return { do: 'open', where: { c: 'calendar', n: 'narrative', r: 'narrative', t: 'themes', s: 'themes', a: 'alerts', h: 'home' }[m[1][0]] };
  if (/^(?:please )?(?:write|start|begin|new|make|create)(?: an?| my| the)?(?: new)? (?:narrative|report)(?: report)?\W*$/i.test(low)) return { do: 'open', where: 'write' };

  // "push it back 30 minutes", "one hour later"
  if (last && (m = re(`^(?:no[\\s,]+)?(?:please )?(?:(?:push|move|make|put|do)\\s+${WHAT}\\s*)?(back|up)?(?:\\s*by)?\\s*${COUNT}\\s+(minute|min|hour|hr|oras|minuto)s?\\s*(later|earlier|sooner|back)?\\W*$`).exec(low)) && (m[1] || m[4])) {
    const to = new Date(+new Date(last.at) + number(m[2]) * (/^[ho]/.test(m[3]) ? 3600000 : 60000) * (m[1] === 'up' || /earlier|sooner/.test(m[4] ?? '') ? -1 : 1));
    return { do: 'change', time: clock(to.getHours() * 60 + to.getMinutes()), open: false, days: day(to) === last.at.slice(0, 10) ? undefined : [day(to)] };
  }

  const asks = /^(?:show (?:me )?)?(?:my |the )?(?:sched(?:ule)?|agenda|reminders|plans|tasks|to ?dos?)(?: (?:for |on )?(?:today|tomorrow|tonight|(?:this |next )?(?:week|\w+day)|bukas|ngayon))?\W*$/i.test(low);
  if ((asks || /^(?:what|when|who|where|why|which|how|do i|am i|anong?|kailan|sino)\b/i.test(low) || (!command && /^(?:is there|are there|any|show|list|meron ba|may)\b/i.test(low))) && !/\d\s*(?:am|pm)/i.test(low)) {
    if (/day ?off|\boff\b|walang pasok|rest ?day/i.test(low)) return { do: 'list', what: 'off' };
    const p = read(text, now);
    settle(p, now);
    if (/\bweek\b|linggong ito/i.test(low) && !p.weekdays) return { do: 'list', what: 'week' };
    if (p.dated) return { do: 'list', what: 'day', day: p.days[0] };
    if (/\bnext\b|susunod|upcoming|coming up/i.test(low)) return { do: 'list', what: 'next' };
    if (/remind|sched|plan|task|to ?do|have|gagawin|meron/i.test(low)) return { do: 'list', what: 'week' };
    return /can you|help/i.test(low) ? { do: 'help' } : { do: 'find', about: title(low.replace(/^(?:what|when|who|where|why|which|how|do i|am i)\b(?:'s|\s+(?:time|is|are|does|do|many|much))*/i, '').replace(/\?/g, '')) };
  }
  if (/^(?:(?:can|could|will|would) you )?(?:please )?help\b[\s,]*(?:me|petal)?(?: out)?(?: please)?\W*$/i.test(low)) return { do: 'help' };

  if ((m = /^(?:please )?(?:delete|remove|cancel|turn (?:it |this |that )?off|(?:stop|patayin)(?=.*\b(?:alarm|reminder))|burahin|tanggalin|alisin)\b\s*(.*)$/i.exec(text))) {
    const about = title(m[1].replace(/\b(?:reminders?|alarms?|it|that|this|mo)\b/gi, ' '));
    return { do: 'delete', about };
  }

  // an answer to what Petal asked
  if (need && !(command && need.ask !== 'text')) {
    if (need.ask === 'text') {
      const name = title(text);
      if (name) return last && need.change ? { do: 'change', text: name } : finish({ ...need.p, name }, now);
    } else {
      const p = read(text, now, { bare: need.ask === 'time', old: need.change ? old : undefined, later: need.p?.dated && need.p.days[0] !== day(now) });
      if (need.change && (p.minutes !== undefined || p.exact || p.date || p.weekday !== undefined || p.weekdays || p.repeat !== undefined)) return change(p, last, now);
      if (need.change && need.ask === 'repeat' && /\bnever\b|\bnone\b/i.test(low)) return { do: 'change', repeat: '' };
      if (!need.change && (p.minutes !== undefined || p.exact)) return finish({ ...need.p, ...Object.fromEntries(Object.entries(p).filter(([k, v]) => k !== 'rest' && v !== undefined && v !== null)) }, now);
      if (words < 4) return { do: 'again' };
    }
  }

  if ((m = /^(?:please )?(?:(?:add|put|write|make|leave|lagyan)\s+(?:mo )?(?:me )?(?:an? |ng )?)?notes?\b\s*(?:(?:for|on|to|sa)\b)?\s*(.*)$/i.exec(text))) {
    const p = read(m[1], now), keep = m[1];
    settle({ ...p, minutes: undefined }, now);
    const only = { days: null, date: p.date, weekday: p.weekday, next: p.next };
    settle(only, now);
    // the words keep their time ("client at 3 pm"), only the day is taken out
    const about = title(only.dated ? keep.replace(re(`(?:\\b(?:for|on|to|sa)\\s+)?\\b(?:the day after tomorrow|tomorrow|bukas|today|ngayon|tonight|next week|(?:next |this )?(?:${DAY})|(?:${MONTH})\\.?\\s+\\d{1,2}${TH}?(?:,?\\s+20\\d\\d)?|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?)\\b\\s*[:,-]?`), ' ') : keep);
    return { do: 'note', day: only.days[0], text: about };
  }

  const p = read(text, now, { bare: !!last, old: last && !command ? old : undefined }), timed = p.minutes !== undefined && !(p.guessed && p.part && !p.open) || !!p.exact;
  const label = LABELS.find(([, x]) => x.test(text))?.[0], custom = /^(?:please )?(?:mark|label|set|make)\b.*?\b(?:as|to be)\s+(?:an? |my )?(.+)$/i.exec(p.rest)?.[1];
  if (!/\bremind|paalala|alala/i.test(low) && !timed && (label || (custom && !/^done\b/i.test(custom)))) {
    settle(p, now);
    const name = label ?? (/^ojt\b/i.test(custom) ? 'OJT day' : /^school\b/i.test(custom) ? 'School' : title(custom));
    // Days have no repeat, so "every Sunday" marks the next eight.
    const days = p.weekdays ? p.days.flatMap(d => Array.from({ length: 8 }, (_, i) => day(plus(new Date(`${d}T00:00`), i * 7)))).sort() : p.dated ? p.days : name === 'Sick' ? [day(now)] : [];
    if (days.length || !last) return { do: 'mark', label: name, days };
  }
  if ((m = /^(?:please )?(?:mark|tick|check)\s+(?:off )?(.+?)\s*(?:as )?(?:done|finished|complete[d]?)?\W*$/i.exec(text)) || (m = /^(?:i(?:'m| am|'ve| have)? )?(?:finished|done with|completed|did|tapos na(?: ako sa| ang| yung)?|natapos ko na(?: ang| yung)?)\s+(.+)$/i.exec(text)) || (m = /^(.+?)\s+is (?:done|finished)\W*$/i.exec(text))) return { do: 'done', about: title(m[1]) };

  const some = timed || p.minutes !== undefined || p.dated || p.date || p.weekday !== undefined || p.weekdays || p.repeat !== undefined;
  if ((m = /^(?:no[\s,]+)?(?:please )?(?:rename|call|name) (?:it|this|that)(?: to| as)?\s+(.+)$/i.exec(text)) || (m = /^(?:no[\s,]+)?(?:please )?(?:change|rename) (?:the |its? )?(?:name|title)(?: to| into)?\s+(.+)$/i.exec(text))) return last ? { do: 'change', text: title(m[1]) } : { do: 'unknown' };
  if ((m = re(`^(?:please )?(?:move|change|reschedule|edit|update|ilipat|palitan)\\s+(?!${WHAT}\\b)(?:the |my |ang )?(.+?)\\s+(?:(?:reminder|alarm)\\s+)?(?:to|sa|from|into|on)\\b`).exec(text)) && some) return change(read(text, now), null, now, title(m[1].replace(/\b(?:reminder|alarm)\b/gi, '')));
  const left = title(p.rest.replace(re(`^\\s*(?:(?:no|nope|wrong|actually|sorry|wait|hindi|mali|oops)\\b[\\s,.]*)*(?:(?:make|change|move|set|switch|put|reschedule|ilipat|gawin(?: mo)?)\\s+(?:${WHAT}|mo)?\\b)?(?:it'?s |it should be |should be |i (?:said|meant) )?`), ' '));
  const fixing = /^(?:no|nope|wrong|actually|sorry|wait|hindi|mali|oops|not|make it|change (?:it|the|to)|move (?:it|to)|i (?:said|meant)|it should|should be|instead)\b/i.test(low) || /\binstead\b/i.test(low);
  if (last && !some && /^(?:no[\s,]+)?(?:please )?(?:(?:make|turn|set|change) (?:it|this|that)(?: in)?(?: ?to)?(?: be)? (?:an? )?(?:alarm|ring(?:ing)?)|ring it)\b/i.test(low)) return { do: 'ring' };
  // "also on Friday" is one more, not a new day for the same one
  if (last && some && !left && /^(?:and |pati )?also\b|\b(?:too|as well|din|rin)\W*$/i.test(low)) return finish({ ...p, ...(p.minutes === undefined && !p.exact && { minutes: old }), repeat: p.repeat ?? (last.repeat === 'week' ? 'week' : ''), guessed: false, name: last.text, ring: last.ring }, now);
  if (last && some && !/\b(?:remind|reminder|alarm|paalala|alala|wake)\b/i.test(low) && (fixing || !left)) return change(p, last, now);
  if (last && fixing && !some && left) return { do: 'change', text: title(left.replace(/^(?:not .+?, ?)/i, '')) };
  if (!some && !command && (words > 12 || /\?$/.test(text) || words < 2 && text.length < 3)) return { do: 'unknown' };
  return finish({ ...(old === undefined ? p : read(text, now)), ...(/\b(?:alarm|wake|gising(?:in)?)\b/i.test(low) && { ring: true }) }, now, /\b(?:wake|gisingin)\b/i.test(low) ? 'Wake up' : /\balarm\b/i.test(low) ? 'Alarm' : '');
}

// Everything there to set it, or the one thing that is missing.
function finish(p, now, named = '') {
  const times = settle(p, now), text = p.name ?? (title(p.rest) || named), kept = { ...p, name: text || undefined };
  if (!times.length) return { do: 'add', ask: 'time', text, p: kept };
  if (!text) return { do: 'add', ask: 'text', p: kept, times };
  return { do: 'add', text, times, repeat: p.repeat ?? '', guessed: !!p.guessed, moved: !!p.moved, until: p.until === undefined ? undefined : clock(p.until), ...(p.ring && { ring: true }) };
}
// Only what she named changes. `about` is the reminder's name when she said it, otherwise it is the last one.
function change(p, last, now, about) {
  settle(p, now);
  const time = p.exact ? clock(p.exact.getHours() * 60 + p.exact.getMinutes()) : p.minutes === undefined ? undefined : clock(p.minutes);
  return { do: 'change', about, time, open: !!p.open && !!p.guessed, days: p.exact ? [day(p.exact)] : p.dated ? p.days : undefined, repeat: p.repeat };
}
// The new time of `note` after a change. A time that has passed goes to the next day.
export function moved(note, { time, days, repeat }, now = new Date()) {
  let date = days?.[0] ?? note.at.slice(0, 10);
  const rule = repeat ?? note.repeat, clockAt = time ?? note.at.slice(11), next = d => day(plus(new Date(`${d}T00:00`), 1));
  if (new Date(`${date}T${clockAt}`) <= now) { date = day(now); if (new Date(`${date}T${clockAt}`) <= now) date = next(date); }
  if (rule === 'weekday') while (new Date(`${date}T00:00`).getDay() % 6 === 0) date = next(date);
  return { at: `${date}T${clockAt}`, repeat: rule };
}

// The reminder she means by "the makeup one": the most shared words, then the soonest.
export function best(notes, about) {
  const cut = s => s.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(w => !/^(?:the|my|an?|for|to|of|at|on|and|one|ang|ng|sa)$/.test(w)) ?? [], want = cut(about);
  const score = n => { const has = cut(n.text); return want.filter(w => has.some(h => h === w || (w.length > 3 && h.startsWith(w)) || (h.length > 3 && w.startsWith(h)))).length; };
  return notes.map(n => [score(n), n]).filter(([s]) => s).sort((a, b) => b[0] - a[0] || a[1].at.localeCompare(b[1].at))[0]?.[1];
}

const LOOKS = [[/\bwake|gising|alarm/i, '⏰', 'lemon'], [/make ?up|client|bride|kolorete/i, '💄', 'rose'], [/nail/i, '💅', 'rose'], [/hair|buhok/i, '🎀', 'rose'], [/report|narrative|submit|pasa|form|requirement/i, '📋', 'sky'], [/ojt|duty|work|shift|trabaho/i, '💼', 'sky'],
  [/exam|class|school|study|aral|klase/i, '📚', 'lilac'], [/call|tawag/i, '📞', 'mint'], [/e-?mail|message/i, '📧', 'sky'], [/medicine|gamot|vitamin|pill/i, '💊', 'peach'], [/water|tubig/i, '💧', 'sky'], [/birthday|bday|kaarawan/i, '🎂', 'lemon'], [/party/i, '🎉', 'lemon'],
  [/coffee|kape/i, '☕', 'peach'], [/milk ?tea/i, '🧋', 'peach'], [/lunch|dinner|breakfast|eat|food|kain/i, '🍜', 'peach'], [/buy|shop|bili|grocer/i, '🛒', 'mint'], [/photo|picture|shoot/i, '📷', 'lilac'], [/bus|jeep|commute|ride|biyahe/i, '🚌', 'mint'], [/exercise|gym|run|walk/i, '🏃', 'mint'], [/home|bahay|uwi/i, '🏠', 'mint'], [/date|love|anniversary/i, '💖', 'rose']];
export const lookOf = text => { const [, emoji, color] = LOOKS.find(([x]) => x.test(text)) ?? [, '🌸', 'rose']; return { emoji, color }; };
