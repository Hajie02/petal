// Turns "I want you to set me up 7:30 am for my OJT" into something Petal can do. It is a set of rules, not a language model:
// it needs no internet, and what she says stays on the phone. English, with everyday Tagalog words.
import { topicOf, moodOf, DANGER } from './smalltalk.js';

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
    || (re(`\\b(?:tomorrow|bukas|today|ngayon|${DAY})\\s+(?:(?:ng|na)\\s+)?\\d{1,2}[\\s.!]*$`).test(text) && take('\\b([1-9]|1[0-2])[\\s.!]*$', m => set(Number(m[1]))))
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
  '(?:hey|hi|hello|ok(?:ay)?|yo|so|um+|uh+)\\b,?', 'petal\\b,?', '(?:please|pls|can you|could you|would you|will you|(?:can|could|may) (?:i|we)|kindly|pwede(?: (?:mo|nyo|ba(?:ng)?))*|paki)\\b',
  '(?:i|we)(?:\'d| would)? (?:want|need|like)(?: (?:you|petal|the app))?(?: to)?\\b', '(?:just|also|and|then|let\'?s)\\b',
  '(?:set|create|add|schedule|mag-?set|maglagay|gumawa)\\b(?: (?:me|for me|us|ka|ng|mo))*(?: up)?(?: (?:an?|the|my|another|one)\\b)?(?: new)?(?: (?:reminder|alarm|alert|notification|schedule|appointment)s?\\b)?',
  '(?:make|put|give|need|want)\\b(?: me)?(?: (?:an?|the|my|another))?(?: new)? (?:reminder|alarm|alert|notification)s?\\b', '(?:make|give) me\\b', '(?:remind|notify|alert|tell|ping|wake)\\s+(?:me|us)(?:\\s+up)?\\b',
  '(?:i|pa|ipa|paki|mag)?[- ]?(?:remind|alarm|set|add|sched|lagay|paalala(?:han(?:an)?)?|alala)(?: (?:mo|nyo|niyo))?(?: (?:nga|naman|na|po))*(?: (?:a?ko|sa akin|sakin))?\\b', '(?:gising(?:in)?|ilagay|lagyan|gawan|tandaan)(?: (?:mo(?:ng)?|nyo))?(?: (?:nga|naman|na|po))*(?: ako)?\\b', '(?:on|in|to|sa) (?:my |the )?(?:calendar|kalendaryo|schedule)(?: ko)?\\b', 'make sure(?: that)?(?: (?:i|to))?\\b', '(?:yung|ung|iyong|naman|nga|po)\\b', '(?:don\'?t(?: let me)?|do not) forget\\b', 'remember\\b', '(?:hu)?wag (?:mo(?:ng)? )?(?:ka)?kalimutan\\b', '(?:a |the )?(?:reminder|alarm|alert)s?\\b',
  '(?:it\'?s|it is|that)\\b', '(?:i|we)(?:\'ve| have)(?: got)?(?: to)?\\b', '(?:meron|may|mayroon)(?: akong?)?\\b', '(?:to|for|about|of|at|on|by|in|na|ng|para(?: sa)?|sa|ang|my|the|an?|akin|ako)\\b', '[-–:,.;!?]+'].map(s => re(`^\\s*${s}\\s*`));
const TAIL = re('(?:\\s*[-–:,.;!?]+|\\s+(?:(?:on|in|to|sa) (?:my |the )?(?:calendar|kalendaryo|schedule)(?: ko)?|a?ko|nga|naman|at|on|for|to|by|in(?<!\\btime in)|every|and|please|pls|po|ng|sa|na|instead|ok(?:ay)?|from now|about|with|my|the|a|too|thanks?|thank you))\\s*$');
const POINTS = /^(?:(?:it|that|this|them|those|one|the|same|other|another|time|day|again|too|instead|yan|iyan|yun|iyon)\b\s*)+$/i; // "set it again": a name that only points to something said before is no name
// " to prepare my kit" starts what she has to do. " to the salon" and "flight to Cebu" do not.
const TO = '(?<!\\b(?:go(?:es|ing)?|trip|flight|ride|drive|travel\\w*|bus|back|return\\w*|way|visit|needs?|have|has|wants?|plan|time|due|able|used|supposed|listen\\w*|talk\\w*))\\s+(?=to\\s+(?!(?:the|my|an?|our|your|his|her|work|school|ojt|duty|class)\\b)|para\\s+(?:mag|um|ma|i-)[a-z-]+)';
function title(rest) {
  let s = rest.replace(/\bbefore (?:i|we) forget\b/i, ' ').replace(/\s+/g, ' ').trim();
  for (let was; was !== s;) { was = s; for (const x of LEAD) s = s.replace(x, ''); }
  for (let was; was !== s;) { was = s; s = s.replace(TAIL, ''); }
  s = s.replace(re(`^((?:before|after)\\s.+?)(?:,?\\s+remind me)?${TO}to\\s+(.+)$`), (_, when, what) => `${what} ${when[0].toLowerCase()}${when.slice(1)}`); // "before bed to remove my makeup"
  s = s.trim().replace(/\bojt\b/gi, 'OJT');
  if (POINTS.test(s)) return '';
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

const LABELS = [['Day off', /\b(?:day ?off|days off|rest ?day|off (?:duty|work)|(?:am|'m|im|be|is|are|ako) off|wala(?:ng| (?:na )?(?:akong|kaming|tayong)) pasok|no (?:work|ojt|duty|class(?:es)?))\b/i], ['Holiday', /\bholiday\b/i], ['Sick', /\b(?:sick(?: leave| day)?|may sakit)\b/i], ['OJT day', /\bojt days?\b/i], ['School', /\bschool days?\b/i]];
const WHAT = '(?:it|this|that|them|the (?:reminder|alarm|time|date|day)|time|date)';

// Petal sets a reminder only when she asks for one. "I have class tomorrow" is talk, and "OJT 8 am bukas" gets one short question first.
const START = "^(?:(?:hey|hi|hello|ok(?:ay)?|so|and|then|also|now|just|yes|no|sige|please|pls|kindly|petal|(?:can|could|will|would) (?:you|u|we|i)|(?:i|we) (?:just |really )?(?:want|need|would like) you to|(?:i|we) (?:just |really )?(?:want|would like) to|i'd like(?: you)? to|go ahead and|paki)[\\s,!.-]+)*";
const ASKS = re(`${START}(?:remind|reminder|alarm|(?:alert|notify|ping) me|tell me (?:at|by) \\d|(?:i-?|pa-?)?set|(?:i-?)?sched(?:ule)?|add|wake me|paalala\\w*|remember to|(?:don'?t|do not) forget|don'?t let me|make sure (?:that )?(?:i|to))\\b|\\b(?:remind (?:me|us|mo|nyo|niyo)|help me (?:to )?remember|wake me|gisingin|don'?t let me forget|(?:i-?|(?:pa|ipa|paki|mag)[- ]?)(?:remind|alarm|paalala|alala|set|add|sched|lagay|note)\\w*|i (?:remind|alarm|set|add|note) (?:mo|nyo)|ako(?:ng)? i (?:remind|alarm)|(?:gising|lagay|lagyan|gawan|tandaan) (?:mo|nyo)\\w*|(?:hu)?wag (?:mo(?:ng)? )?(?:ka)?kalimutan|paalala(?:ha)n\\w*)\\b`);
const FOR_ONE = /\b(?:set|create|make|add|put|need|want|give me|new|another)\b(?:\W+[\w:.]+){0,4}?\W+(?:reminder|alarm)s?\b|\b(?:put|add|save|write)\b.+\b(?:on|in|to|sa) (?:my |the )?(?:calendar|kalendaryo|schedule|reminders)\b/i, TOLD = /^(?:should|shall|did|does|do|is|are|was|were|has|have (?:i|we|you)|why|who|which|where)\b|^(?:i|we) (?:forgot|already|always|usually|never|did|have|had|was|were|am|just (?!want|need))|^(?:he|she|they|someone|my \w+) (?:set|made|put|added|already|has|had|did)\b/i; // "I forgot to set my alarm" asks for nothing
const TALKS = re("\\?\\s*$|\\b(?:i|i'm|im|i'll|i've|i'd|we|we're|we'll|you|he|she|they|it's|its|is|are|was|were|has|have|had|ako|ko|akong|kong|kami|tayo|siya|sila|kita|niya|may(?! ?\\d)|meron|mayroon|let'?s|gonna|can|could|should|would|do|does|did|not|(?:did|do|does|is|was|are|were|have|has|had|ca|wo|could|would|should)n'?t|starts?|ends?|begins?|said|went|came|feels?|like|love|hate)\\b");
const asks = low => (ASKS.test(low) || (!TOLD.test(low) && (FOR_ONE.test(low) || (/\b(?:reminder|alarm)\b/i.test(low) && !TALKS.test(low))))) && !/^(?:you|they|these|those|did|why|do|does|thanks?)\b.*\bremind me\b/i.test(low);
// Did she ask for something at all? What the AI wants to do without this, Petal asks about first.
const ORDERS = re(`${START}(?:move|change|make|put|mark|label|tag|note|write|save|keep|log|list|cancel|delete|remove|reschedule|push|update|edit|time (?:in|out))\\b|\\b(?:please|pls|paki\\w*|palitan|ilipat|lipat|baguhin|gawin\\w*|ilagay|lagyan|isulat|itala|i-?(?:move|change|mark|log|save|list|edit|delete|cancel))\\b`);
export const wants = text => { const low = text.replace(/[‘’]/g, "'").trim().toLowerCase(); return asks(low) || ORDERS.test(low); };
// "Can you please delete it" is "delete it". "I want to" needs the name of something in the app too, or it is talk ("I want to remove my makeup").
const POLITE = re("^(?:(?:please|pls|kindly|(?:can|could|will|would) (?:you|u)|(?:i|we) (?:just |really )?(?:want|need|would like) you to|i'd like you to|paki|(?:pwede|puwede)(?: mo)?(?: ba(?:ng)?)?|((?:i|we) (?:just |really )?(?:want|need|would like) to|i'd like to))[\\s,-]+)+(?:i-)?|^i-(?=(?:delete|cancel|move|change|mark|undo|edit)\\b)");
const DOES = ['delete', 'undo', 'change', 'done', 'mark', 'note', 'list', 'find', 'hours', 'punch', 'open', 'ring', 'which', 'stop'], THINGS = /\b(?:reminders?|alarms?|it|this|that|them|undo|calendar|sched\w*|plans?|agenda|narratives?|reports?|themes?|settings|hours|notes?|time (?:in|out)|day ?off)\b|^(?:cancel|delete)\W*$/i;
// "I said what are you doing, not set me anything", "that's not what I said"
const SETS = '(?:i-?)?(?:set(?:ting)?|remind(?:er|ers|ing)?|alarms?|schedul\\w+|add(?:ing)?|creat\\w+)\\b';
const REFUSES = re(`^no (?:more )?(?:reminder|alarm)s?\\b|(?<!\\bi )\\b(?:do not|don'?t|never|stop|quit|no need to|(?:hu)?wag(?: mo)?(?: na)?)\\s+${SETS}|\\bnot\\s+(?:to\\s+)?(?:set|remind|a reminder|an alarm)\\b|\\b(?:did not|didn'?t|never) (?:ask|say|said|tell|told|want|mean)\\b|\\b(?:do not|don'?t) (?:want|need) (?:you to |an? |any )*${SETS}|\\b(?:not|isn'?t|wasn'?t) what i (?:said|say|asked|meant|mean|want(?:ed)?)\\b|\\byou (?:misunderst\\w+|got (?:it|me|that) wrong)\\b|\\b(?:di|hindi) (?:ko )?(?:naman )?(?:yan |iyan |'?yun )?(?:ang )?(?:naman )?(?:ko )?(?:sinabi|sinasabi|hiningi|tinatanong|ibig sabihin)\\b`);

const NOTE = /^(?:please )?(?:(?:add|put|write|make|leave|lagyan)\s+(?:mo )?(?:me )?(?:an? |ng )?)?notes?\b\s*(?:(?:for|on|to|sa)\b)?\s*(.*)$/i;
// `last` is the reminder she is talking about: { at, ... }. `need` is what Petal just asked for: { ask: 'time' | 'text' | 'date' | 'repeat' | 'sure', p, text }. `told` is what she last told Petal without asking for anything. `notes` are her reminders.
// Answers { do, ... }: add (`guessed` is a time Petal picked, `half` when AM or PM was clear), change, mark, note, list, done, delete, undo, open, which, yes, no, stop, chat, sorry, maybe, punch, hours, help or unknown. `loose` is a guess from a few words.
export function understand(said, { now = new Date(), last, need, told, notes } = {}) {
  const spoken = said.replace(/[‘’]/g, "'").replace(/[“”"]/g, '').replace(/(\d)(?=(?:min(?:ute)?s?|h(?:ou)?rs?|oras|days?|weeks?)\b)/gi, '$1 ').replace(/\b(pa|ipa|paki) (?=remind\b)/gi, '$1-').replace(/\s+/g, ' ').trim().replace(/^(?:(?:hey|hi|hello|ok(?:ay)?|yo|so)[\s,]+)?petal[\s,!.]+(?=\w)/i, '').replace(/^(?:yes|yeah|ok(?:ay)?|good|oo)[\s,]+(?:but|pero|and)\s+/i, '').replace(/^(what|when|who|where)s\b/i, "$1's").replace(/\b(?:put|save|write) (.+?) (?:on|in|to) (?:my |the )?(?:calendar|schedule)\b/i, 'add $1');
  const text = last ? spoken.replace(re(`\\b(?:not|i (?:did not|didn't) (?:say|mean)) (?:on |at |for |this )?(?:tomorrow|today|bukas|ngayon|(?:the )?(?:night|day) before|${DAY}|\\d{1,2}(?:[:.]\\d\\d)?(?:\\s*[ap]\\.?m\\b\\.?)?)[\\s,]*(?=\\S)(?:but )?`), '') : spoken, low = text.toLowerCase(), words = low.split(' ').length;
  const old = last && Number(last.at.slice(11, 13)) * 60 + Number(last.at.slice(14, 16));
  if (DANGER.test(low)) return { do: 'chat', topic: 'danger' };
  const command = /\b(?:remind|reminder|alarm|set|schedule|create|paalala|alala|wake)\b/i.test(low);
  if (!text) return { do: 'help' };
  const lead = need?.ask !== 'text' && POLITE.exec(text);
  if (lead) {
    const rest = text.slice(lead[0].length).replace(/^(?:tell|show) me (?=(?:what|when|where|how many)\b)/i, '').replace(/^(?:tell me|show me|see|check|view|know)(?: about)? (?=(?:my|the)\b)/i, 'show ').replace(/^(?:time|clock) me (?=in\b|out\b)/i, 'time ');
    const u = /^(?:show|tell|give) (?:you|him|her|them)\b/i.test(rest) || (lead[1] && !THINGS.test(rest)) ? {} : understand(rest, { now, last, need, told, notes });
    if (DOES.includes(u.do) && !(u.do === 'find' && !/^(?:what|when|where)\b/i.test(rest))) return u;
  }
  if (/^(?:never ?mind|nvm)\b|^(?:stop(?: it| that)?|forget (?:about )?(?:it|that)|(?:hu)?wag na)\W*$/i.test(low) || (need && /^cancel\W*$/i.test(low))) return { do: 'stop' };

  if (/^(?:undo|take (?:it|that) back|ibalik)\b/i.test(low)) return { do: 'undo' };
  const fixes = last && /\b(?:say|said|mean|meant)\b/i.test(low) && re(`\\d|\\b(?:${DAY}|tomorrow|today|bukas|ngayon)\\b`).test(low); // a new time in it ("I didn't say 5, I said 6") is a change, not a refusal
  if (need?.ask !== 'text' && !NOTE.test(text) && !(REFUSES.test(low) && !fixes) && !/^(?:how|what|when|where|why|who|which|should|shall|do|does|did|is|are|was|paano|ano(?:ng)?|kailan|bakit|sino|saan)\b/i.test(low)) {
    const sooner = early(text, now, { asked: asks(low), last, need, told, notes });
    if (sooner) return sooner.do === 'change' ? { ...sooner, each: n => early(text, now, { last: n }) } : sooner;
  }
  if (need?.ask === 'sure' && words < 6 && !/\d/.test(low)) {
    if (/^(?:yes|yeah|yep|yup|sure|please|pls|go|ok(?:ay)?|oo|opo|sige|correct|right|remind me|set it)\b/i.test(low)) return need.u;
    if (/^(?:no|nope|nah|not|don'?t|hindi|(?:hu)?wag)\b/i.test(low)) return { do: 'stop' };
  }
  // "I have class tomorrow", then "remind me": she means what she just said
  const same = told && re(`${START}(?:remind me|(?:i|pa)-?remind(?: mo)?(?: ako| yan| 'yan)?|set (?:it|that|this|one|a reminder))(?: (?:about|of|for|on))?(?: (?:it|that|this|them))?((?: (?:at|tonight|tomorrow|bukas|mamaya)\\b.*)?)\\W*$`).exec(low);
  if (same && !(same[1] && /\d/.test(told))) return understand(`remind me ${told}${same[1]}`, { now });
  let m = /\b(?:don'?t|do not|stop|quit|never|(?:hu)?wag(?: mo)?(?: na)?)\s+(?:i-?)?remind(?:ing)?(?: me| ako)? (?:about|of|to|for|sa|ng) (?!(?:it|that|this|anything)\b)(.+)$/i.exec(text);
  if (m) return { do: 'delete', about: title(m[1]) };
  if (REFUSES.test(low) && !fixes) {
    const rest = text.slice(0, REFUSES.exec(text)?.index).replace(/^(?:no[\s,]+)?(?:petal[\s,]+)?(?:i (?:just |only )?(?:said|asked|meant|was (?:just |only )?asking)\b[\s,:]*(?:you )?)?/i, '').replace(/[\s,.;-]+(?:and|but|that'?s?)?[\s,.;-]*$/i, '');
    return { do: 'sorry', topic: topicOf(rest) };
  }
  const topic = topicOf(text);
  if (topic) return { do: 'chat', topic };
  if (need?.ask !== 'text' && !/\b(?:remind|reminder|alarm|paalala|alala)\b/i.test(low)) {
    const hours = punch(text, now);
    if (hours) return hours;
    if (/^(?:my |show (?:me )?(?:my )?)?(?:ojt )?hours\W*$|\b(?:how many|ilang|ilan)\b.*\b(?:hours?|oras)\b(?!.*\b(?:until|before|till|bago)\b)|\bhours?\b.*\b(?:left|remaining|rendered|so far)\b|\b(?:when|kailan)\b.*\b(?:finish|complete|done with|matatapos)\b.*\bojt\b/i.test(low)) return { do: 'hours' };
  }
  if (words < 6 && /^(?:yes|yeah|yep|yup|correct|right|ok(?:ay)?|good|perfect|great|nice|thanks?|thank you|oo|opo|tama|salamat|sige|that'?s (?:right|correct|it))\b/i.test(low) && !/\b(?:but|change|make|pero)\b|\d/i.test(low)) return { do: 'yes' };
  if (/^(?:no|nope|wrong|incorrect|not (?:right|correct)|that'?s (?:wrong|not (?:right|correct))|it'?s wrong|hindi|mali)\b(?:[\s,]*(?:fix it|it'?s wrong|that'?s wrong|wrong|po|thanks?|thank you|need|salamat))?\W*$/i.test(low)) return { do: need && !need.change ? 'stop' : 'no' };
  m = /^(?:please )?(?:change|fix|edit|wrong)\s+(?:the |its? )?(time|date|day|name|title|repeat)\W*$/i.exec(low);
  if (m && last) return { do: 'which', ask: { time: 'time', repeat: 'repeat', date: 'date', day: 'date' }[m[1]] ?? 'text' };

  if ((m = /^(?:please )?(?:open|show|go to)(?: me)?(?: the| my)? (calendar|narratives?|reports?|themes?|settings|alerts?|home)\b/i.exec(low))) return { do: 'open', where: { c: 'calendar', n: 'narrative', r: 'narrative', t: 'themes', s: 'themes', a: 'alerts', h: 'home' }[m[1][0]] };
  if (/^(?:please )?(?:write|start|begin|new|make|create)(?: an?| my| the)?(?: new)? (?:narrative|report)(?: report)?\W*$/i.test(low)) return { do: 'open', where: 'write' };

  // "push it back 30 minutes", "one hour later"
  if (last && (m = re(`^(?:no[\\s,]+)?(?:please )?(?:(?:push|move|make|put|do)\\s+${WHAT}\\s*)?(back|up)?(?:\\s*by)?\\s*${COUNT}\\s+(minute|min|hour|hr|oras|minuto)s?\\s*(later|earlier|sooner|back)?\\W*$`).exec(low)) && (m[1] || m[4])) {
    const to = new Date(+new Date(last.at) + number(m[2]) * (/^[ho]/.test(m[3]) ? 3600000 : 60000) * (m[1] === 'up' || /earlier|sooner/.test(m[4] ?? '') ? -1 : 1));
    return { do: 'change', time: clock(to.getHours() * 60 + to.getMinutes()), open: false, days: day(to) === last.at.slice(0, 10) ? undefined : [day(to)] };
  }

  const plans = /^(?:show (?:me )?)?(?:my |the )?(?:sched(?:ule)?|agenda|reminders|plans|tasks|to ?dos?)(?: (?:for |on )?(?:today|tomorrow|tonight|(?:this |next )?(?:week|\w+day)|bukas|ngayon))?\W*$/i.test(low);
  if (/^(?:how|paano)\b.*\b(?:set|make|create|add|use|mag-?set)\b.*\b(?:reminder|alarm|petal|app)|^(?:can|could|do) (?:you|u) (?:set|make|create|do|have) (?:me )?(?:reminders|alarms)\b\D*$/i.test(low)) return { do: 'help' };
  if ((plans || /^(?:what|when|who|where|why|which|how|do i|am i|ano(?:ng)?|kailan|sino|(?:free|busy|available) ba)\b/i.test(low) || (!command && /^(?:is there|are there|any|show|list|meron ba|may(?=.*(?:\bba\b|\?)))\b/i.test(low))) && !/\d\s*(?:am|pm)/i.test(low)) {
    if (/day ?off|\boff\b|wala(?:ng| (?:na )?(?:akong|kaming|tayong)) pasok|rest ?day/i.test(low)) return { do: 'list', what: 'off' };
    if (/\b(?:weather|rain(?:ing|y)?|panahon|u?ulan|news|wear|eat|cook|watch|isusuot|susuotin|kakainin|lulutuin|are you)\b/i.test(low)) return { do: 'unknown' }; // no reminder can answer that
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
  if (need && !(command && need.ask !== 'text') && !(need.ask === 'text' && /\?\s*$/.test(text))) {
    if (need.ask === 'text') {
      const name = title(text);
      if (name) return last && need.change ? { do: 'change', text: name } : finish({ ...need.p, name }, now);
    } else {
      const p = read(text, now, { bare: need.ask === 'time', old: need.change ? old : undefined, later: need.p?.dated && need.p.days[0] !== day(now) });
      if (need.change && (p.minutes !== undefined || p.exact || p.date || p.weekday !== undefined || p.weekdays || p.repeat !== undefined)) return change(p, last, now);
      if (need.change && need.ask === 'repeat' && /\bnever\b|\bnone\b/i.test(low)) return { do: 'change', repeat: '' };
      if (!need.change && (p.minutes !== undefined || p.exact || (need.p?.before && isDated(p)))) return finish({ ...over(need.p ?? {}, p), ...(need.p?.before && !need.p.name && { name: title(p.rest).replace(IS, '') || undefined }) }, now);
      if (words < 4 && need.ask !== 'sure' && !TALKS.test(low)) return { do: 'again' };
    }
  }

  if ((m = NOTE.exec(text))) {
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
    const mark = { do: 'mark', label: name, days };
    if (re(`${START}(?:mark|label|tag|set|make|put|add|i-?mark)\\b`).test(low)) return mark;
    if (days.length && !(name === 'Sick' && !p.dated)) return { do: 'maybe', u: mark };
  }
  if ((m = /^(?:please )?(?:mark|tick|check)\s+(?:off )?(.+?)\s*(?:as )?(?:done|finished|complete[d]?)?\W*$/i.exec(text)) || (m = /^(?:i(?:'m| am|'ve| have)? )?(?:finished|done with|completed|did|tapos na(?: ako sa| ang| yung)?|natapos ko na(?: ang| yung)?)\s+(.+)$/i.exec(text)) || (m = /^(.+?)\s+is (?:done|finished)\W*$/i.exec(text))) return { do: 'done', about: title(m[1]), ...(!/^(?:please )?(?:mark|tick|check)\b/i.test(text) && { loose: true }) };

  const some = timed || p.minutes !== undefined || p.dated || p.date || p.weekday !== undefined || p.weekdays || p.repeat !== undefined;
  if ((m = /^(?:no[\s,]+)?(?:please )?(?:rename|call|name) (?:it|this|that)(?: to| as)?\s+(.+)$/i.exec(text)) || (m = /^(?:no[\s,]+)?(?:please )?(?:change|rename) (?:the |its? )?(?:name|title)(?: to| into)?\s+(.+)$/i.exec(text))) return last ? { do: 'change', text: title(m[1]) } : { do: 'unknown' };
  if ((m = re(`^(?:please )?(?:move|change|reschedule|edit|update|ilipat|palitan)\\s+(?!${WHAT}\\b)(?:the |my |ang )?(.+?)\\s+(?:(?:reminder|alarm)\\s+)?(?:to|sa|from|into|on)\\b`).exec(text)) && some) return change(read(text, now), null, now, title(m[1].replace(/\b(?:reminder|alarm)\b/gi, '')));
  const left = title(p.rest.replace(re(`^\\s*(?:(?:no|nope|that'?s (?:wrong|incorrect|not (?:right|correct))|wrong|actually|sorry|wait|hindi|mali|oops)\\b[\\s,.]*)*(?:(?:make|change|move|set|switch|put|reschedule|ilipat|gawin(?: mo)?)\\s+(?:${WHAT}|mo)?\\b)?(?:it'?s |it should be |should be |i (?:said|meant) )?`), ' '));
  const fixing = /^(?:no|nope|that'?s (?:wrong|incorrect|not (?:right|correct))|wrong|actually|sorry|wait|hindi|mali|oops|not|make it|change (?:it|the|to)|move (?:it|to)|i (?:said|meant)|it should|should be|instead)\b/i.test(low) || /\binstead\b/i.test(low);
  if (last && !some && /^(?:no[\s,]+)?(?:please )?(?:(?:make|turn|set|change) (?:it|this|that)(?: in)?(?: ?to)?(?: be)? (?:an? )?(?:alarm|ring(?:ing)?)|ring it)\b/i.test(low)) return { do: 'ring' };
  // "also on Friday" is one more, not a new day for the same one
  if (last && some && !left && /^(?:and |pati )?also\b|\b(?:too|as well|din|rin)\W*$/i.test(low)) return finish({ ...p, ...(p.minutes === undefined && !p.exact && { minutes: old }), repeat: p.repeat ?? (last.repeat === 'week' ? 'week' : ''), guessed: false, name: last.text, ring: last.ring }, now);
  if (last && some && !/\b(?:remind|reminder|alarm|paalala|alala|wake|gisingin)\b/i.test(low) && (fixing || !left)) return change(p, last, now);
  if (last && fixing && !some && left && !TALKS.test(left)) return { do: 'change', text: title(left.replace(/^(?:not .+?, ?)/i, '')) };
  const set = finish({ ...(old === undefined ? p : read(text, now)), ...(/alarm\b|\b(?:wake|gising(?:in)?)\b/i.test(low) && { ring: true }) }, now, /\b(?:wake|gising(?:in)?)\b/i.test(low) ? 'Wake up' : /alarm\b/i.test(low) ? 'Alarm' : '');
  if (asks(low)) return set.ask === 'text' && need?.text && ['time', 'date'].includes(need.ask) && !need.change ? finish(over({ ...need.p, before: undefined }, set.p), now) : set; // "remind me at 8 pm" answers "What time?"
  if (/\?\s*$/.test(text) || re(`${START}(?:(?:can|could|may|should|will|would) (?:i|we|you|he|she|they|it)|is|are|do|does|did)\\b`).test(low)) return { do: 'unknown' };
  if (/^(?:saan|nasaan|sino|ano(?:ng)?|kailan|bakit|paano|ilan|magkano|alin)\b|\bba(?:ng)?\b/i.test(low)) return { do: 'unknown' };
  const talks = TALKS.test(low);
  // "tell me a story", "give me makeup tips"
  if (re(`${START}(?:tell|give|teach|explain|help|write|translate|suggest|recommend|describe|find|search|say|turuan|bigyan|ituro|kwento|sabihin)\\b`).test(low)) return { do: 'unknown' };
  const ahead = timed || p.repeat !== undefined || (p.dated ?? some) && p.date !== day(now); // "so hot today" is no plan
  if (ahead && set.text && /\b(?:please|pls)(?: po)?\W*$/i.test(low)) return set;
  if (ahead && set.text && !talks) return { do: 'maybe', u: set, p: set.p ?? { ...p, name: set.text } };
  if (timed && !set.text && !talks) return set; // only "8 am tomorrow": Petal asks what it is for
  return words < 2 || ((ahead || /\d/.test(low)) && !talks) ? { do: 'unknown' } : { do: 'chat', topic: moodOf(text), loose: true };
}

// "Two hours before my client at 4 pm", "isang araw bago", "the night before": the time she says is the event's, and the reminder comes earlier.
const ILAN = ['isang', 'dalawang', 'tatlong', 'apat na', 'limang', 'anim na', 'pitong', 'walong', 'siyam na', 'sampung'], MANY = `(\\d+\\.\\d+|${COUNT.slice(1, -1)}|half|(?:a )?couple(?: of)?|kalahating|${ILAN.join('|')})`;
const EARLY = re(`(?:\\b(?:the|at least|about|around|mga|sa|nung|noong)\\s+)*(?<!\\b(?:in(?: the)?|after|within|at(?!\\s+(?:${ILAN.join('|')})\\s)|every|each|kada|tuwing|tomorrow|this|${DAY})\\s+)(?<!\\d[./])\\b(?:(?:${MANY}\\s+(?:hour|hr|oras)s?\\s+(?:and |at )?)?${MANY}\\s+(minute|min|minuto|hour|hr|oras|day|araw|week|linggo)s?(\\s+(?:and a half|at kalahati))?\\s+(?:before|bago|ahead(?: of)?|in advance(?: of)?|prior(?: to)?)\\b|(night|evening|gabi|day|(?<=\\bthe )(?:morning|afternoon))\\s+(?:before|bago|prior(?: to)?)\\b(?!\\s+(?:(?:i|we|ako|tayo|kami)\\s+)?(?:bed\\w*|sleep\\w*|go(?:ing)? to (?:bed|sleep)|matulog|yesterday)\\b))`);
// "Call mama before 5 pm", "eat before my client at 3 pm": she has to say when. Not "before and after photos", and "before bed at 9 pm" is the time itself.
const LIMIT = re(`\\bbefore(?=\\s+(?:\\d|(?:my|the|our|an?|noon|midnight|tomorrow|bukas|next|${SMALL.slice(1).join('|')}|${DAY}|${MONTH}|class|work|duty|ojt|school|exam|client|shift|meeting)\\b))|\\bbago(?=\\s+(?:mag\\b|alas|ang\\b|y?ung\\b))`);
const CLAUSE = "\\s*[,;]+\\s*|(?<!\\b(?:mr|mrs|ms|dr))\\.\\s+|\\s+and\\s+(?=(?:i|we) (?:need|have|want|should|must)\\b)|\\s+(?:(?:so|and|then|kaya|tapos|pero|but|at)\\s+)*(?=(?:(?:can|could|will|would) (?:you|u) |please |pls |paki-?)*(?:(?:i|pa|ipa)?-?remind|paalala|wake me|gisingin|(?:set|make|create|add|give me) (?:me )?(?:an? |another )?(?:reminder|alarm)|don'?t let me forget)\\b)";
const FIX = re(`^\\s*(?:(?:yes|yeah|yep|yup|sure|ok(?:ay)?|oo|opo|sige|please|pls|just|maybe|but|pero|no|nope|wrong|actually|sorry|wait|hindi|mali|oops)\\b[\\s,.]*)*(?:(?:make|change|move|set|switch|put|ilipat|gawin(?: mo)?)\\s+${WHAT}\\b(?:\\s+(?:to|sa|for|at)\\b)?|(?:it'?s|it should be|should be|i (?:said|meant))\\b)?\\s*`);
// "1 and a half hours", "2-3 hours" (the earlier one), "an hour or two"
const AMOUNTS = [[re(`\\b${MANY} and a half\\s+(hour|hr|day|week)s?\\b`), '$1 $2 and a half'], [re(`\\b${MANY}(?:-|–|\\s+(?:or|to)\\s+)(?=${MANY}\\s+(?:min|hour|hr|day|week|oras|araw))`), ''], [/\ban? (hour|day|week) or two\b/i, '2 $1s']];
// "right before", "a few hours before", "make it earlier": no amount, so Petal asks
const SOME = '(?:just|right|shortly|sometime|much|way|a (?:bit|little|while)|(?:a )?(?:few|several|ilang) (?:min(?:ute)?s?|hours?|hrs?|days?|minuto|oras|araw))', VAGUE = re(`\\s*\\b${SOME}\\s*$`);
const SOONER = re(`^\\s*(?:(?:no|nope|actually|please|pls|can you|could you)\\b[\\s,]*)*(?:(?:make|change|move|set|switch|put)\\s+${WHAT}\\s+(?:to\\s+)?(?:${SOME}\\s+)*(?:before|bago|earlier|sooner|later)|(?:${SOME}\\s+)*(?:earlier|sooner))(?:\\s+(?:please|pls|po))*\\s*[.!?]*$`);
const MAKES = re(`\\b(?:make|change|move|set|switch|put|ilipat|gawin(?: mo)?)\\s+${WHAT}\\b`), ALSO = /\b(?:also|too|as well|din|rin)\b/i, IS = /\s+(?:is|are|ay|will be|starts?|begins?|before|bago)$/i;
const isDated = p => !!(p.date || p.weekday !== undefined || p.weekdays), isTimed = p => !!p.exact || (p.minutes !== undefined && !(p.guessed && p.part && !p.open));
const minutesOf = d => d.getHours() * 60 + d.getMinutes(), stamp = d => `${day(d)}T${clock(minutesOf(d))}`;
const clock12 = m => `${Math.floor(m / 60) % 12 || 12}${m % 60 ? `:${pad(m % 60)}` : ''} ${m < 720 ? 'AM' : 'PM'}`;
const small = s => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
// What she said before, with what she says now on top
function over(old, p) {
  const { minutes, open, guessed, part, also, until, ...rest } = old;
  return { ...(p.minutes === undefined ? old : rest), ...Object.fromEntries(Object.entries(p).filter(([k, v]) => k !== 'rest' && v !== undefined && v !== null)) };
}
function early(text, now, { asked, last, need, told, notes = [] }) {
  for (const [x, y] of AMOUNTS) text = text.replace(x, y);
  const m = EARLY.exec(text), cut = m ?? (asked && LIMIT.exec(text));
  if (!cut) return last && !asked && SOONER.test(text) ? { do: 'which', ask: 'time' } : undefined;
  const named = r => title(r.rest).replace(IS, '');
  const clauses = (s, by) => s.replace(/\b(?:instead|also|too|again|as well|din|rin|lang|thanks?|thank you|salamat)\b/gi, ' ').replace(/\b([ap])\.\s?m\b\.?/gi, '$1m').split(re(by)).filter(x => x.trim()).map(x => {
    const r = read(x, now);
    return { x, r, name: named(r), dated: isDated(r), timed: isTimed(r), task: /(?:^\s*|\b(?:me|us|ako|ko|alarm|reminder)\s+)(?:to|na|para)\s/i.test(x) };
  });
  const all = [...text.matchAll(re(EARLY.source, 'gi'))], without = list => list.reduceRight((t, x) => `${t.slice(0, x.index)} ${t.slice(x.index + x[0].length)}`, text), named1 = t => clauses(t.replace(FIX, '').replace(/\b(?:and|at)\b/gi, ' '), CLAUSE).some(x => x.name);
  if (all.length > 1 && !asked) return (need || last) && !named1(without(all)) ? { do: 'unknown' } : undefined; // "make it the night before and 2 hours before"
  if (all.length > 1) { // "the night before and 2 hours before my client": a reminder for each
    const list = all.map(x => early(without(all.filter(y => y !== x)), now, { asked, last, need, told, notes })), set = list.filter(u => u?.do === 'add' && !u.ask);
    if (all.filter((x, i) => named1(text.slice(x.index + x[0].length, all[i + 1]?.index))).length > 1 || !set.length || list.some(u => !set.includes(u) && !u?.passed) || set.some(u => u.repeat !== set[0].repeat)) return { do: 'unknown' };
    const times = [...new Set(set.flatMap(u => u.times))].sort();
    return { ...set.find(u => u.times[0] === times[0]), times, skipped: set.length < list.length };
  }
  const before = text.slice(0, cut.index), start = before.replace(FIX, '').replace(VAGUE, ''), end = text.slice(cut.index + cut[0].length).replace(/^\s*mag[\s-]+(?=\d|alas)/i, ' ');
  const head = clauses(start, CLAUSE), tail = clauses(end, `${CLAUSE}|${TO}`), parts = [...head, ...tail];
  // "move my ojt to the night before", "make my client reminder 2 hours before"
  const one = m && !tail.length && /^(?:(?:move|change|reschedule|ilipat)\s+(?:the |my |ang |yung )?(.+?)(?:\s+(?:reminder|alarm))?\s+(?:to|sa)|(?:make|set|put)\s+(?:the |my |ang |yung )(.+?)\s+(?:reminder|alarm)(?:\s+to)?)\s*$/i.exec(start);
  if (one) {
    const about = title(one[1] ?? one[2]), note = best(notes, about), u = note && early(cut[0], now, { last: note });
    return !note ? { do: 'change', about } : u?.do === 'change' ? { ...u, about } : { do: 'unknown' };
  }
  if (!asked && (parts.some(x => x.name || x.dated) || !(need || last))) return;
  if (!m && !(tail[0]?.timed || tail[0]?.dated)) return;
  const due = !m && head.find(x => x.timed || x.dated); // "remind me tonight before my client tomorrow": tonight is the reminder's
  const b = m ? howEarly(m) : { days: Number(tail[0].dated && (!!due || !tail[0].timed)), open: true };
  const own = m && b.days && [head.at(-1), tail[0]].find(x => x?.timed && !x.dated && (!x.name || x.task)); // "the night before at 9 pm"
  const rest = parts.filter(x => x !== own && x !== due), sure = rest.filter(x => x.name && (x.dated || x.timed)), event = sure[0] ?? rest.find(x => x.name && !x.task);
  if (sure.some(x => x.name.toLowerCase() !== event.name.toLowerCase()) || re(`\\d\\s*[ap]m\\b|\\b${DAY}\\b`).test(event?.name)) return asked ? { do: 'unknown' } : undefined; // two events in one sentence
  const fix = !!last && !need && (!asked || /\binstead\b/i.test(text) || MAKES.test(before)) && !ALSO.test(text); // "make it the night before"
  let p = read(rest.map(x => x.x).join(', '), now), known;
  if ((!isDated(p) && !p.exact && p.repeat === undefined) || (b.minutes !== undefined && !isTimed(p))) {
    // She did not say when it is. Maybe she just told Petal, or it is one of her reminders.
    const said = !fix && (told ?? need?.said), on = x => { const y = { ...x }; settle(y, now); return y.days[0]; };
    const fits = x => (isDated(x) || isTimed(x)) && (!event || best([{ text: x.name, at: '' }], event.name)) && (!isDated(p) || !isDated(x) || on(p) === on(x)) && (!isTimed(p) || !isTimed(x) || p.minutes === x.minutes);
    const saved = n => { // the name may say when the event is ("Client on Saturday at 4 PM")
      const at = new Date(n.at), r = read(n.text, at), dated = isDated(r), { repeat } = n;
      settle(r, at);
      const date = dated ? r.days[0] : day(plus(at, isTimed(r) && r.minutes < minutesOf(at) ? 1 : 0)); // "OJT at 7:30 AM" at 7 PM is the evening before
      return { name: named(r) || n.text, minutes: isTimed(r) ? r.minutes : dated ? undefined : minutesOf(at), ...(repeat && { repeat }), ...(repeat === 'week' ? { weekdays: [new Date(`${date}T00:00`).getDay()] } : !/day$/.test(repeat ?? '') && { date }) };
    };
    const just = said ? read(said.replace(EARLY, ' '), now) : undefined, mine = event && best(notes.filter(n => n.at > stamp(now) && best([n], event.name) && fits(saved(n))), event.name);
    known = [...(just ? [{ ...just, name: named(just) }] : []), ...(last ? [saved(last)] : [])].find(fits) ?? (mine && saved(mine));
    if (known) p = over(known, p);
  }
  const has = (a, c) => a.toLowerCase().includes(c.toLowerCase()), others = parts.filter(x => x.name && x !== event).map(x => x.name), name = (event && others.find(x => has(x, event.name))) || (event ?? known)?.name;
  const wake = /\b(?:wake|gising(?:in)?)\b/i.test(text), alarm = /alarm\b/i.test(text), ring = (wake || alarm) && { ring: true };
  const task = others.filter(x => !name || !has(name, x)).map((x, i) => (i ? small(x) : x)).join(', ') || (wake ? 'Wake up' : alarm && !name ? 'Alarm' : '');
  const at = own && read(own.x, now, { later: true });
  const u = sooner({ ...p, name, task, before: b, own: at && (at.open && b.at !== undefined ? { minutes: at.minutes % 720 + (b.at < 720 ? 0 : 720) } : at), fix, ...ring }, now);
  return due ? finish({ ...due.r, name: u.text, bare: u.bare, ...ring }, now) : u;
}
function howEarly([, hours, n, unit, half, part]) {
  if (part) return { days: 1, at: /day/i.test(part) ? undefined : /morning/i.test(part) ? 480 : /afternoon/i.test(part) ? 840 : 1140 };
  const count = w => ILAN.indexOf(w.toLowerCase()) + 1 || (/couple/i.test(w) ? 2 : /^kalahati/i.test(w) ? .5 : /^\d/.test(w) ? Number(w) : number(w)), size = /^(?:h|o)/i.test(unit) ? 60 : /^m/i.test(unit) ? 1 : /^(?:d|a)/i.test(unit) ? 1440 : 10080;
  const all = (count(n) + (half ? .5 : 0)) * size + (hours ? count(hours) * 60 : 0);
  return size > 60 && all % 1440 === 0 ? { days: all / 1440 } : { minutes: Math.round(all) };
}
// p is the event. p.before says how much earlier its reminder is: minutes, or days with the same clock or with `at`. `open` leaves the time to her.
function sooner(p, now) {
  const { before: b, task, own } = p, nowAt = minutesOf(now);
  if (b.days && p.repeat === 'weekday') p = { ...p, repeat: 'week', weekdays: [1, 2, 3, 4, 5], date: undefined }; // the evenings before are Sunday to Thursday
  const timed = isTimed(p), known = isDated(p) || p.repeat !== undefined || !!p.exact;
  const at = b.open || !b.days ? undefined : own?.minutes ?? b.at ?? (timed ? p.minutes : undefined); // the reminder's clock on the earlier day
  // The first event whose reminder is still ahead. "The day before my client on Friday", said on a Friday, is about the next one.
  const from = p.exact || b.open || (isDated(p) && !p.repeat) ? (b.days && p.weekday === now.getDay() ? plus(now, 1) : now) : b.days ? plus(now, b.days + (at <= nowAt ? 1 : 0)) : new Date(+now + b.minutes * 60000);
  const events = settle(p, from);
  if (b.days === undefined ? !timed : !known && !(timed && (b.open || b.at !== undefined))) return { do: 'add', ask: known ? 'time' : 'date', text: p.name ?? '', p };

  // the name says when the event really is
  const on = new Date(events[0] ?? `${p.days[0]}T00:00`), hour = timed && new Set(events.map(e => e.slice(11))).size === 1 ? clock12(minutesOf(on)) : '';
  const part = ['morning|umaga|madaling araw', 'afternoon|hapon', 'evening|night|gabi'].findIndex(x => re(x).test(p.part ?? ''));
  const weekly = p.repeat === 'week' && p.weekdays?.length === 1, date = on.toLocaleDateString('en-US', weekly || on - now < 518400000 ? { weekday: 'long' } : { month: 'long', day: 'numeric' });
  const when = b.days && (!p.repeat || weekly) ? `on ${date}${hour ? ` at ${hour}` : timed ? '' : ['', ' morning', ' afternoon', ' evening'][part + 1]}` : hour && `at ${hour}`;
  const event = p.name && [task ? small(p.name) : p.name, when].filter(Boolean).join(' '), bare = [task, p.name].filter(Boolean).join(' ');
  const text = (event ? [task, event].filter(Boolean).join(b.open ? ' before ' : ', ') : task && when ? `${task} ${when.replace(/^\w+/, 'before')}` : task).slice(0, 120);
  const plain = { name: text || undefined, bare, rest: '', repeat: p.repeat, ring: p.ring, fix: p.fix };

  const days = b.days === undefined ? [] : (p.exact ? [day(p.exact)] : p.days).map(d => day(plus(new Date(`${d}T00:00`), -b.days))).filter(d => d >= day(now));
  const times = (b.days === undefined ? events.map(e => stamp(new Date(+new Date(e) - b.minutes * 60000))) : at === undefined ? [] : days.map(d => `${d}T${clock(at)}`)).filter(t => t > stamp(now));
  if (!times.length) return at === undefined && days.length ? finish({ ...plain, date: days[0] }, now) : { ...finish(plain, now), passed: true };
  if (!text) return { do: 'add', ask: 'text', p, times };
  return put({ do: 'add', text, bare, times, repeat: p.repeat ?? '', guessed: own ? !!own.guessed : b.at !== undefined || !!p.guessed, half: !own && b.at !== undefined, moved: !known && settle({ ...p }, now)[0] !== events[0], ...(p.ring && { ring: true }) }, p.fix);
}
const put = (u, fix) => (fix ? { do: 'change', text: u.text, time: u.times[0].slice(11), days: u.times.map(t => t.slice(0, 10)), repeat: u.repeat, open: false } : u);

// Everything there to set it, or the one thing that is missing.
function finish(p, now, named = '') {
  if (p.before) return sooner(p, now);
  const times = settle(p, now), text = p.name ?? (title(p.rest) || named), kept = { ...p, name: text || undefined }, bare = p.bare && { bare: p.bare }; // `bare` is the name without the event's time
  if (!times.length) return { do: 'add', ask: 'time', text, p: kept, ...bare };
  if (!text) return { do: 'add', ask: 'text', p: kept, times };
  return put({ do: 'add', text, times, repeat: p.repeat ?? '', guessed: !!p.guessed, half: !!p.part && !p.open, moved: !!p.moved, until: p.until === undefined ? undefined : clock(p.until), ...(p.ring && { ring: true }), ...bare }, p.fix);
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
