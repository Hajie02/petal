// Everyday talk that is not about a reminder. topicOf finds what she means, LINES has several answers to each, and pick never gives the same one twice in a row.
const PETAL = "(?:you|u|yourself|pe[td]als?|this(?: app| thing)?|the app|it)", JOB = '(?:creator|maker|developer|dev|owner|programmer|designer|author|founder|boss)', VERY = '(?:so |very |really |the |a bit |kinda |such an? |too )*';
const TOPICS = Object.entries({
  maker: `who(?:'s| is| has| had| was it that|'s it that)? ?(?:the one (?:who|that) )?(?:made|makes?|created?|creates|built|builds?|developed|designed|programmed|coded|invented|owns?) ${PETAL}.*|(?:who(?:'s| is| are| was) |tell me about |what(?:'s| is) the name of )?(?:your|the|pe[td]als?'?s?) ${JOB}s?(?: of .+)?|who(?:'s| is) (?:alexis|hajie|caman).*|sino (?:ba )?(?:ang |yung )?(?:gumawa|lumikha|nag-?gawa|nag-?develop|may-?ari|creator|developer).*|(?:how|by who|by whom) (?:were|was) ${PETAL} (?:made|created|built)|${PETAL} (?:was|were) (?:made|created) by who(?:m)?`,
  who: `who (?:are|r) (?:you|u)|what(?:'s| is) your name|what are you|(?:who|what)(?:'s| is) pe[td]als?|(?:introduce|tell me about) yourself|sino ka|ano(?:ng)? pangalan mo|are you (?:an? )?(?:real|robot|bot|ai|human|person|girl|boy|claude|chat ?gpt|siri).*`,
  how: `how(?:'s| is| are|'re| r)? ?(?:you|u|ya|it going|things|everything|your day|life)(?: doing| going| feeling| been)*|how do you do|what'?s up|sup|was+up|(?:ku|ka)?musta(?: ka| na| ka na| araw mo)*|(?:are )?you ok(?:ay)?|ok(?:ay)? ka lang`,
  hello: 'hi+|hello+|hey+|yo|hola|good (?:morning|afternoon|evening|day)|morning|magandang (?:umaga|hapon|gabi|tanghali|araw)(?: sa ?yo)?',
  thanks: '(?:ok(?:ay)? |many )?(?:thanks?(?: you)?|ty|(?:maraming )?salamat)(?: so much| very much| a lot)?',
  bye: "(?:good ?)?bye+(?: bye+)?|ba-?bye|good ?night|see (?:you|ya)(?: later| soon| tomorrow)?|(?:talk to you |talk |see you )?later|paalam|babay|(?:that'?s all|that is all|nothing(?: else)?|wala na)(?: for now)?",
  love: `(?:i |we )?${VERY}(?:love|like) (?:you|u|pe[td]al|this app|it)(?: .*)?|mahal kita|(?:you(?:'re| are)|ur|pe[td]al is|this app is|this is) ${VERY}(?:cute|pretty|beautiful|smart|nice|good|great|best|awesome|amazing|sweet|kind|helpful|cool|funny)(?: .*)?|(?:good|great|nice|amazing) (?:job|girl|work|one)|well done|ang (?:galing|cute|ganda|bait)(?: .*)?`,
  rough: `(?:i'?m |i am |i feel |im |feeling |today was |it'?s )?${VERY}(?:tired|exhausted|stressed|stressful|sad|nervous|scared|anxious|worried|lonely|sleepy|overwhelmed|burn(?:ed|t) ?out|exhausting)(?: .*)?|(?:pagod|napapagod|malungkot|kinakabahan|inaantok|nakakapagod|stress)(?: .*)?`,
  joke: "(?:tell|give) me (?:a|another|some) (?:joke|jokes|funny .*)|make me laugh|(?:i'?m |im )?(?:so |really )*bored(?: .*)?|(?:another )?jokes?|mag-?joke.*|patawa.*",
  cheer: "(?:motivate|inspire|encourage) me|(?:give me |say |tell me |i need )(?:some )?(?:motivation|something nice|encouragement)|cheer me up|wish me luck|you can do it",
  time: "(?:what(?:'s| is) the time|what time is it|do you (?:know|have) the time|anong oras na)",
  date: "(?:what(?:'s| is) (?:the date|today'?s date|the day)|what (?:day|date) is (?:it|today)|anong (?:araw|petsa)(?: na)?)",
  age: "how old (?:are|r) (?:you|u)|when (?:were|was) (?:you|pe[td]al) (?:born|made|created)|when(?:'s| is) your birthday|ilang taon ka na",
  rude: `(?:you(?:'re| are) ${VERY}(?:stupid|dumb|useless|bad|ugly|slow|annoying|wrong)|i hate (?:you|this)|shut up|(?:ang )?(?:bobo|tanga|pangit)(?: mo)?)(?: .*)?`,
}).map(([topic, words]) => [topic, new RegExp(`^(?:${words})(?:[\\s,]+(?:pe[td]als?|po|naman|ba|please|today|now|ngayon|lang|too|then|there|again))*\\W*$`, 'i')]);

export function topicOf(text) {
  if (/\d|\b(?:remind|reminder|alarm|set|paalala)\b/i.test(text)) return;
  const said = text.replace(/[’‘]/g, "'").trim(), rest = said.replace(/^(?:hi+|hello+|hey+|ok(?:ay)?|so|well|um+|uh+)(?:[\s,!.]+(?:pe[td]als?|there))?[\s,!.]+/i, ''); // "Hello Petal, who made you?"
  for (const words of [rest, said]) { const hit = TOPICS.find(([, x]) => x.test(words)); if (hit) return hit[0]; }
}

const last = {};
export function pick(topic, lines) {
  const fresh = lines.filter(x => x !== last[topic]);
  return last[topic] = fresh[Math.floor(Math.random() * fresh.length)];
}

// `me` is what Petal knows now: { name, hour, clock, date, left: reminders still open today, next: "OJT, Tomorrow, 7:30 AM" }
const part = h => (h < 5 ? 'evening' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening');
const count = n => `${n} reminder${n === 1 ? '' : 's'}`;
const news = me => (me.left ? pick('news', [`You have ${count(me.left)} left today.`, `Just ${count(me.left)} to go today.`]) : me.next ? pick('news', [`Next up is ${me.next}.`, `Your next one is ${me.next}.`]) : pick('news', ['Nothing is waiting for you today.', 'Your day is clear so far.']));
const offer = () => pick('offer', ['What should I remember for you?', 'Do you want me to set something up?', 'What is next for your OJT?', 'Tell me anything you do not want to forget.']);
export const LINES = {
  hello: me => [`Hi${me.name}! ${news(me)} ${offer()}`, `Hello${me.name}! 🌸 ${offer()}`, `Good ${part(me.hour)}${me.name}! ${news(me)}`, `Hey${me.name}! Good to see you. ${offer()}`, `Hi hi! ${news(me)}`],
  how: me => [`I am blooming, thank you! 🌸 How about you? ${news(me)}`, `Doing great${me.name}! ${offer()}`, 'Fresh as a new petal! How is your day going?', `All good here, watching your reminders. ${news(me)}`, 'Happy, because you asked! How is your OJT?'],
  maker: () => ['Alexis Hajie Caman made me! A 4th year BSIT student who turned an idea into a little flower that remembers things. 🌸',
    'My creator is Alexis Hajie Caman, a BSIT student in 4th year. I was built with lots of care, and maybe some late nights. 🌙',
    'That would be Alexis Hajie Caman, 4th year BSIT. The flowers, the reminders and this chat all started as one idea.',
    'I was made by Alexis Hajie Caman, who is taking up BSIT and is now in 4th year. My job is to make your OJT days lighter. 💪',
    'The person behind me is Alexis Hajie Caman, a 4th year BSIT student. If I helped you today, tell Alexis! 💖'],
  who: me => ['I am Petal, your little OJT helper. I set reminders, mark your days off and keep your notes. 🌸', `Petal here! I am not a person, just a small helper who hates forgetting things. ${offer()}`, 'I am Petal! I live in this app and look after your days. Ask me who made me!', `My name is Petal. You talk, I remember. ${news(me)}`],
  thanks: me => ['You are welcome! 🌸', `Anytime${me.name}!`, 'Happy to help! 💖', 'No problem. Good luck with your OJT!', 'That is what I am here for. 🌷'],
  bye: me => [`Bye${me.name}! I will keep an eye on your reminders. 🌸`, me.hour >= 19 || me.hour < 4 ? 'Good night! Rest well, I will remember the rest. 🌙' : 'See you later! Have a lovely day. ☀️', `Take care${me.name}! ${news(me)}`, 'Bye bye! Come back anytime. 👋'],
  love: () => ['Aww, that made my petals pink! 💖', 'You are sweet! I like you too. 🌸', 'Thank you! Alexis, who made me, would smile at that. 🥰', 'That is so kind. You are doing great too!', 'Stop, I am blushing! 🌷'],
  rough: me => [`That sounds hard${me.name}. Take a slow breath and drink some water. You do not have to do everything at once. 💗`, 'It is OK to feel that way. One small thing at a time is enough. Do you want me to remind you to take a break?', `You have come a long way already. Rest a little, I will hold your list. ${news(me)}`, 'Sending you a big hug. If it stays heavy, please talk to someone you trust. 🫂'],
  joke: () => ['Why did the makeup artist bring a pencil? To draw some attention! 💄', 'What do you call a flower that runs on power? A power plant! 🌱', 'Why did the calendar feel popular? It had so many dates! 📅', 'Why was the lipstick so calm? It knew how to make up after a fight! 💋', 'What did the big flower say to the little one? Hi, bud! 🌷'],
  cheer: me => [`You can do this${me.name}! Every client you help makes you better. 💪`, 'Small steps still count. Today is one of them. 🌱', 'Flowers do not bloom in one day, and you are already opening. 🌸', 'Good luck! Trust your hands, you have practiced for this. ✨', 'One day you will tell someone, “I started with an OJT too.” 💖'],
  time: me => [`It is ${me.clock}.`, `${me.clock} now. ${news(me)}`],
  date: me => [`Today is ${me.date}.`, `It is ${me.date}. ${news(me)}`],
  age: () => ['I am very new! I first bloomed in December 2026. 🌱', 'Still a baby flower. I was made in December 2026! 🌸'],
  rude: () => ['Sorry about that. I am still learning. Say it another way and I will try again.', 'Ouch! OK, let me do better. What did you want me to do?', 'Sorry! Tell me what went wrong, or say “undo”.'],
};
