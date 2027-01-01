// Everyday talk that is not about a reminder. topicOf finds what she means, LINES has several answers to each, and pick never gives the same one twice in a row.
const PETAL = "(?:you|u|yourself|pe[td]als?|this(?: app| thing)?|the app|it)", JOB = '(?:creator|maker|developer|dev|owner|programmer|designer|author|founder|boss)', VERY = '(?:so |very |really |the |a bit |kinda |such an? |too )*';
const TOPICS = Object.entries({
  maker: `(?:are|were) (?:you|pe[td]al) (?:made|created|built|developed|owned) by .*|did .+ (?:make|create|build) you|who(?:'s| is| has| had| was it that|'s it that)? ?(?:the one (?:who|that) )?(?:behind|made|makes?|created?|creates|built|builds?|developed|designed|programmed|coded|invented|owns?) ${PETAL}.*|(?:who(?:'s| is| are| was) |tell me about |what(?:'s| is) (?:the name of )?)?(?:your|the|pe[td]als?'?s?) ${JOB}(?:'?s)?(?: name| of .+)?|(?:who(?:'s| is)|sino (?:ba )?si) (?:alexis|hajie|caman).*|sino(?:ng)? (?:ba )?(?:ang |yung )?(?:gumawa|lumikha|nag-?gawa|nag-?develop|may[- ]?ari|may[- ]?gawa|creator|developer).*|(?:how|by who|by whom) (?:were|was) ${PETAL} (?:made|created|built)|${PETAL} (?:was|were) (?:made|created) by who(?:m)?`,
  who: `who (?:are|r) (?:you|u)|what(?:'s| is) your name|what are you|(?:who|what)(?:'s| is) pe[td]als?|(?:introduce|tell me about) yourself|sino ka|ano(?:ng)? pangalan mo|are you (?:an? )?(?:real|robot|bot|ai|human|person|girl|boy|claude|chat ?gpt|siri).*`,
  how: `how(?:'s| is| are|'re| r)? ?(?:you|u|ya|it going|things|everything|your day|life)(?: doing| going| feeling| been)*|how do you do|what'?s up|sup|was+up|(?:ku|ka)?musta(?: ka| na| ka na| araw mo)*|(?:are )?you ok(?:ay)?|ok(?:ay)? ka lang`,
  doing: `(?:what|wat) ?(?:'?s|are|r|'re)? (?:you|u|ya) (?:doing|up to)(?: .*)?|what are you doing.*|whatcha doing|wyd|ano(?:ng)? (?:ang )?(?:ginagawa|gawa) mo`,
  song: "(?:can|could|will|would) (?:you|u) (?:please )?(?:sing|dance|hum)(?: .*)?|(?:please )?sing (?:me |us |for me|a song|something|to me)(?: ?.*)?|(?:sing|dance)|kantahan mo (?:naman )?ako.*|(?:kumanta|sumayaw) ka(?: .*)?|marunong ka(?: ba(?:ng)?| bang)? (?:kumanta|sumayaw).*",
  friend: "(?:do you|did you) (?:love|like|miss) (?:me|us)|mahal mo ba ako|(?:will|can|could|would) (?:you|we) be (?:my )?(?:best ?)?friends?|are (?:you my|we) (?:best ?)?friends?|(?:pwede|puwede) ba(?:ng)? (?:kitang )?(?:maging )?(?:kaibigan|friend).*",
  fine: "(?:i'?m |i am |im |i feel |feeling |just )(?:doing |feeling |all )?(?:good|fine|ok|okay|great|well|alright|right|better)(?:[, ]+(?:thanks?|thank you|too|naman|lang|now|you|how about you|and you|what about you))*|ayos(?: lang| naman)*|mabuti(?: naman| lang)*|ok(?:ay)? lang(?: ako| naman)*|(?:nothing|not) much|nothing|wala(?: lang| naman)+|wala|(?:i'?m |im |i am )?(?:just )?(?:chilling|resting|relaxing|chillin)(?: .*)?|nagpapahinga(?: .*)?",
  sing: "(?:(?:can|may|could|should|shall) (?:i|we) |let me |let'?s |(?:i |i'?m |i am )(?:want to |wanna |will |going to |gonna |would like to |love to |like to )?)(?:sing|singing|dance|dancing|hum|kumanta)(?: .*)?|kakanta ako.*|kanta tayo.*|(?:pwede ba(?: ako(?:ng)?)?|gusto ko(?:ng)?) kumanta.*",
  talk: "let'?s (?:talk|chat)(?: .*)?|(?:can|could|may) (?:we|i|you) (?:just )?(?:talk|chat)(?: .*)?|(?:i )?(?:just )?(?:want|wanna|need)(?: to)? (?:talk|chat|someone to talk to)(?: .*)?|(?:talk|chat) (?:to|with) me|(?:mag-?)?usap tayo.*|kausapin mo (?:naman )?ako|kwentuhan tayo.*",
  confused: "what (?:are|r) (?:you|u) (?:talking about|saying)|what do you mean|what was that|huh+|what\\?*|ano daw|(?:i )?(?:don'?t|do not) (?:get|understand)(?: (?:you|it|that))?|that (?:makes no|does not make|doesn'?t make(?: any)?) sense|you(?:'re| are) not making sense|di kita (?:gets|maintindihan)|(?:no[, ]+)?(?:i mean(?:t)? )?(?:the |that )?other (?:one|thing)|what about (?:that|it|this)(?: one)?|(?:can|could) you explain(?: (?:it|that|this))?|explain (?:it|that|this)|(?:can you )?do (?:it|that) again|(?:no[, ]+)?(?:i was |i'?m |i am )?(?:just |only )?asking(?: you)?|you(?:'re| are)? (?:not|never) listen(?:ing)?",
  wait: "(?:just )?wait(?: lang| a (?:sec(?:ond)?|minute|moment|bit))?|hold on|(?:teka|sandali)(?: lang)?(?: muna)?|brb|(?:i(?:'?ll| will) )?be right back|(?:one|just a) (?:sec(?:ond)?|moment|minute)",
  oh: 'wow+|whoa+|hmm+|mm+|oh+(?: (?:i see|wow|no))?|ah+|aw+|i see|hala|luh|grabe|omg|ay|(?:ah|oh|ay) (?:ok(?:ay)?|ganun(?: ba)?|sige)|ganun(?: ba)?|gets(?: ko)?|i get it|same|true',
  sure: "(?:oh )?(?:really|talaga(?: ba)?|seryoso(?: ka)?(?: ba)?|totoo(?: ba)?(?: (?:yan|'?yun))?)|(?:are )?you (?:sure|serious|certain)(?: about (?:that|it))?|sure ka(?: ba)?(?: (?:diyan|dyan))?|is (?:that|it|this) (?:right|true|correct|real)|for real",
  eat: "(?:kumain|nag-?(?:lunch|dinner|breakfast|almusal)) ka na(?: ba)?|(?:have|did) (?:you|u) (?:(?:eat|eaten|ate)(?: .*)?|(?:had|have) (?:your |a |any )?(?:breakfast|lunch|dinner|snacks?|merienda|food)(?: .*)?)|(?:tara )?kain(?: na)?(?: tayo)?|let'?s eat(?: .*)?",
  wish: "(?:(?:happy|merry|advance) )+(?:new year|christmas|xmas|holidays?|valentine'?s?(?: day)?|halloween|anniversary|monthsary|fiesta|weekend)(?: .*)?|(?:manigong|maligayang) (?:bagong taon|pasko)(?: .*)?",
  laugh: '(?:ha|he|hi){2,}h?|lol+|lmao|rofl|(?:that(?:\'s| is|s) )?(?:so |very )?(?:funny|hilarious)|nakakatawa|(?:i was |i\'?m |i am )?(?:just |only )?(?:joking|kidding)',
  hello: 'hi+|hello+|hey+|yo|hola|good (?:morning|afternoon|evening|day)|morning|magandang (?:umaga|hapon|gabi|tanghali|araw)(?: sa ?yo)?',
  thanks: '(?:ok(?:ay)? |many )?(?:thanks?(?: you)?|ty|(?:maraming )?salamat)(?: so much| very much| a lot)?',
  bye: "(?:good ?)?bye+(?: bye+)?|ba-?bye|good ?night(?: pe[td]al)?(?:[, ]+(?:sleep (?:well|tight)|sweet dreams))?|sweet dreams|(?:i )?(?:have to|need to|got to|gotta|must) go(?: now)?|(?:uuwi|aalis|alis|matutulog|tulog) na ako|i(?:'m| am|m) (?:off|going|about) to (?:bed|sleep)|see (?:you|ya)(?: later| soon| tomorrow)?|(?:talk to you |talk |see you )?later|paalam|babay|(?:that'?s all|that is all|nothing else|wala na)(?: for now)?",
  love: `(?:i |we )?${VERY}(?:love|like) (?:you|u|pe[td]al|this app|it)(?: .*)?|mahal kita|(?:you(?:'re| are)|ur|pe[td]al is|this app is|this is) ${VERY}(?:cute|pretty|beautiful|smart|nice|good|great|best|awesome|amazing|sweet|kind|helpful|cool|funny)(?: .*)?|(?:good|great|nice|amazing) (?:job|girl|work|one)|well done|ang (?:galing|cute|ganda|bait)(?: .*)?`,
  rough: `(?:i'?m |i am |i feel |im |feeling |today was |it'?s )?${VERY}(?:tired|exhausted|stressed|stressful|sad|nervous|scared|anxious|worried|lonely|sleepy|overwhelmed|burn(?:ed|t) ?out|exhausting)(?: .*)?|(?:pagod|napapagod|malungkot|kinakabahan|inaantok|nakakapagod|stress)(?: .*)?`,
  joke: "(?:(?:can|could|will) (?:you|u) )?(?:please )?(?:(?:tell|give|make|say) (?:me )?(?:a|another|some) (?:joke|jokes|funny .*)|make me laugh)|(?:i'?m |im )?(?:so |really )*bored(?: .*)?|(?:another )?jokes?|mag-?joke.*|patawa.*",
  cheer: "(?:motivate|inspire|encourage) me|(?:give me |say |tell me |i need )(?:some )?(?:motivation|something nice|encouragement)|cheer me up|wish me luck|you can do it",
  time: "(?:what(?:'s| is) the time|what time is it|do you (?:know|have) the time|anong oras na)",
  date: "(?:what(?:'s| is) (?:the date|today'?s date|the day)|what (?:day|date) is (?:it|today)|anong (?:araw|petsa)(?: na)?)",
  age: "how old (?:are|r) (?:you|u)|when (?:were|was) (?:you|pe[td]al) (?:born|made|created)|when(?:'s| is) your birthday|ilang taon ka na",
  rude: `(?:you(?:'re| are) ${VERY}(?:stupid|dumb|useless|bad|ugly|slow|annoying|wrong)|i hate (?:you|this)|shut up|(?:ang )?(?:bobo|tanga|pangit)(?: mo)?)(?: .*)?`,
}).map(([topic, words]) => [topic, new RegExp(`^(?:${words})(?:[\\s,]+(?:pe[td]als?|po|naman|ba|please|today|now|ngayon|lang|too|then|there|again))*\\W*$`, 'i')]);

export function topicOf(text) {
  if (/\d|\b(?:remind|reminder|alarm|set|paalala)\b/i.test(text)) return;
  const said = text.replace(/[’‘]/g, "'").trim(), rest = said.replace(/^(?:(?:hi+|hello+|hey+|ok(?:ay)?|so|well|um+|uh+|pe[td]als?|there|no(?=[\s,]+(?:pe[td]al|i |what|who|how|can))|i (?:mean|meant|said|asked|was (?:just |only )?asking)(?: you)?)[\s,!.]+)+(?=.)/i, ''); // "Hello Petal, who made you?", "no, I said what are you doing?"
  for (const words of [rest, said]) { const hit = TOPICS.find(([, x]) => x.test(words)); if (hit) return hit[0]; }
}

// What a sentence is about when she only tells Petal something. The first that fits.
const GEAR = '(?:phone|cell(?:phone)?|cp|battery|laptop|pc|computer|car|ilaw|kuryente|wifi|signal|internet)';
const MOODS = [['loss', new RegExp(`\\b(?:passed away|(?<!\\b${GEAR} (?:just )?)died|namatay(?:an)?(?! (?:na )?(?:ang |yung )?${GEAR})|funeral|lamay|libing)\\b`, 'i')], ['rough', /\b(?:not|isn'?t|don'?t feel|hindi(?: ako)?) (?:really |so |very |feeling )*(?:ok(?:ay)?|fine|happy|good|great|masaya|maayos)\b|\bcan'?t (?:do this|take (?:it|this)|sleep|stop crying)\b/i],
  ['sick', /\b(?:sick|ill|passed out|faint(?:ed|ing)?|nahimatay|dizzy|nahihilo|fever|headache|stomach ?ache|cough|lagnat|sakit|ubo|sipon|not feeling (?:well|good)|masakit|masama (?:ang )?pakiramdam)\b/i], ['rough', /\b(?:tired|stress\w*|sad|nervous|scared|anxious|failed|crying|cried|broke up|hurts?|lost(?! weight)|angry|mad at|shouted|yelled|scolded|cancell?ed|hate|worst|terrible|awful|(?:bad|hard|rough) day|low grades?|fight|frustrat\w+|disappointed|heart ?broken|pagod|malungkot|kinakabahan|umiiyak|bagsak|nagalit|galit|pinagalitan|sinigawan|nakakainis|naiinis|nag-? ?away|wala(?:ng)?(?: akong)? tulog|miss|homesick)\b/i], ['party', /\b(?:my (?:\d+\w* )?birthday|birthday ko|kaarawan ko|happy birthday)\b/i], ['yay', /\b(?:passed(?! (?:out|away|by))|pumasa|graduat\w+|won(?!['’]?t)|nanalo|promoted|finally (?:done|finished|home|over)|natapos ko|got (?:the|a|my) (?:job|award|certificate)|happy|masaya|excited)\b/i], ['hungry', /\b(?:hungry|starving|craving|n?a?gugutom|gutom)\b/i],
  ['more', /\b(?:was|were|went|did|had|finished|yesterday|earlier|last (?:night|week)|kahapon|kanina|not|don'?t|can'?t|won'?t|hate|love|like|enjoy)\b/i], ['study', /\b(?:study\w*|exams?|quiz|class|school|review|homework|assignment|thesis|lesson|(?:mag-?)?aaral|klase)\b/i], ['work', /\b(?:ojt|duty|work|shift|clients?|bride|bridal|make ?up|meeting|interview|presentation|report|narrative|trabaho|pasok|papasok)\b/i]];
const NOT = /\b(?:not|never|no|isn'?t|don'?t|hindi|di|wala(?:ng)?)(?: (?:na|naman|pa|ako(?:ng)?|kaming|really|so|very|that|even|feel|feeling|have|a|any|may))*\s*$/i; // "I am not hungry", "I don't have a fever"
export function moodOf(text) {
  const [mood, words] = MOODS.find(([, x]) => x.test(text)) ?? ['more'];
  return words && NOT.test(text.slice(0, text.search(words))) ? 'more' : mood;
}

// She may want to hurt herself. This comes before everything else, and the answer is always the same and needs no internet.
export const DANGER = /\b(?:(?:want|wanna|going|gonna|ready|planning|rather) (?:to )?(?:just )?(?:die\b(?! laughing| of )|end (?:it all|my life|everything))|(?:kill|killing) my ?self|(?:want to|wanna|going to|gonna|might|will|feel like) (?:just )?(?:hurt|harm|cutt?)(?:ing)? my ?self|(?:been|keep|started) (?:hurting|harming|cutting) my ?self|end(?:ing)? (?:my life|it all)|suicidal|commit suicide|(?:don'?t|do not) (?:want to|wanna) (?:live|be alive|exist)|better off dead|no reason to live|wish i (?:was|were) dead|gusto ko(?:ng)?(?: na| nang| lang| nalang)* (?:mamatay|magpakamatay)|sana mamatay na(?: lang)? ako|pagod na ako(?:ng)? mabuhay|gana(?:ng)? mabuhay|(?:papatayin|sasaktan) ko (?:na )?(?:ang |yung )?sarili ko|magpa(?:pa)?kamatay|(?:ayoko|ayaw ko)(?: na| nang)* mabuhay)\b/i;

const last = {};
export function pick(topic, lines) {
  const fresh = lines.filter(x => x !== last[topic]);
  return last[topic] = fresh[Math.floor(Math.random() * fresh.length)];
}

// `me` is what Petal knows now: { name, hour, clock, date, left: reminders still open today, next: "OJT, Tomorrow, 7:30 AM" }
const part = h => (h < 5 ? 'evening' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening');
const count = n => `${n} reminder${n === 1 ? '' : 's'}`;
const news = me => (me.left ? pick('news', [`You have ${count(me.left)} left today.`, `Just ${count(me.left)} to go today.`]) : me.next ? pick('news', [`Next up is ${me.next}.`, `Your next one is ${me.next}.`]) : pick('news', ['Nothing is waiting for you today.', 'Your day is clear so far.']));
const offer = () => pick('offer', ['What are you up to?', 'How is your day going?', 'What is on your mind?', 'How can I help?']);
export const LINES = {
  danger: me => [`I am so sorry it feels this heavy${me.name}. You matter, and you do not have to carry this alone. 💗 Please talk to someone now. Call the NCMH crisis line at 0917-899-8727, or 1553 from a landline, any time of day. If you are in danger, call 911. Is someone you trust near you?`],
  care: () => ['Thank you for telling me. You do not have to explain it all. Please call 0917-899-8727 now, someone there will listen. 💗', 'I am glad you are still talking to me. I am only a small app, so please tell a person too. Call or message someone you trust right now. 🫂', 'One breath at a time. Stay where other people are, and keep away from anything that could hurt you. The crisis line is open day and night: 0917-899-8727. 💗'],
  doing: () => ['Hey! I am here and ready to help. What are you up to?', 'Just here chatting with you. What is on your mind?', 'Not much, just keeping you company. 🌸 How about you?', 'Sitting in the sun like a good flower. ☀️ What are you doing?'],
  song: () => ['La la la! 🎶 That is all I know. Your turn!', 'I can only hum in the wind. 🍃 Will you sing for me?', 'If I had a voice, I would! Which song is stuck in your head? 🎵'],
  friend: () => ['Of course! We are friends. 🌷', 'Always! You are my favorite person in this garden. 🌸', 'Yes! Good days, bad days, I am here. 💖'],
  fine: me => ['Glad to hear that! 🌸', `Nice! I am here if you need me${me.name}.`, 'Good! Enjoy your day. ☀️', 'That is good. Take it slow today. 🌷'],
  sing: () => ['Of course! I would love to hear what song you have in mind. 🎤', 'Yes, please! Which song is it?', 'Go for it! I am all petals. 🎶'],
  talk: () => ['Sure! What is on your mind?', 'I would love to. How was your day?', 'Of course, I am here. What do you want to talk about? 🌸'],
  confused: () => ['Sorry, that was not clear! What did you want to say?', 'Sorry, I mixed things up. Tell me again and I will listen better.', 'My mistake, I may have misunderstood you. What did you mean?'],
  wait: () => ['Sure, take your time. 🌸', 'OK, I will be right here.', 'No rush!'],
  oh: () => ['Mm-hm! 🌸', 'I know, right? 😄', 'Hehe. What else is new?'],
  sure: () => ['I think so! If something looks wrong, just tell me.', 'Yes, as far as I know. 🌸', 'That is what I have. Did I get something wrong?'],
  eat: () => ['I only drink sunlight and water! 🌱 How about you, have you eaten?', 'Flowers eat sunshine. ☀️ Did you eat already?'],
  wish: me => [`Same to you${me.name}! 🎉 I hope it is a good one.`, 'Thank you, you too! 🌸'],
  party: me => [`Ooh, happy birthday${me.name}! 🎂 I hope it is a lovely one.`, 'Happy birthday! 🎉 Eat some cake for me too.'],
  laugh: () => ['Haha! 😄', 'Hehe, that made me smile. 🌸', 'Haha, I like your sense of humor!'],
  sick: me => [`Oh no, I hope you feel better soon${me.name}. Rest and drink some water. 💗`, 'Get well soon! Be gentle with yourself today. 🌷', 'That does not sound fun. Take it easy, OK? 💗'],
  loss: me => [`I am so sorry for your loss${me.name}. 💗 I am here if you want to talk about it.`, 'I am really sorry. That must hurt a lot. Take all the time you need. 🕊️'],
  hungry: () => ['Time for something yummy! What are you craving? 🍜', 'Go and eat first, everything else can wait. 😋', 'A hungry flower cannot bloom! What sounds good to you?'],
  yay: me => [`Yay, that is great news${me.name}! 🎉`, 'That makes me happy too! Tell me more. 🌸', 'Wow, I am proud of you! 💖'],
  study: me => ['Good luck with your studies! Let me know if you need help. 📚', `You can do it${me.name}! One page at a time.`, 'Good luck! I hope it goes well. ✨'],
  work: me => [`Good luck${me.name}! You will do great. 💪`, 'I hope it goes well! Trust your hands. ✨', 'You have got this. Tell me how it goes! 🌸'],
  more: () => ['I see! Tell me more.', 'Oh, really? How do you feel about it?', 'I am listening. 🌸', 'Oh, I see! And then?'],
  hello: me => [`Hi${me.name}! ${offer()}`, `Hello${me.name}! 🌸 ${offer()}`, `Good ${part(me.hour)}${me.name}! ${offer()}`, `Hey${me.name}! Good to see you. ${offer()}`, `Hi hi! 🌷 ${offer()}`],
  how: me => [`I am blooming, thank you! 🌸 How about you?`, `Doing great${me.name}! ${offer()}`, 'Fresh as a new petal! How is your day going?', 'All good here! What about you?', 'Happy, because you asked! How is your OJT?'],
  maker: () => ['Alexis Hajie Caman made me! A 4th year BSIT student who turned an idea into a little flower that remembers things. 🌸',
    'My creator is Alexis Hajie Caman, a BSIT student in 4th year. I was built with lots of care, and maybe some late nights. 🌙',
    'That would be Alexis Hajie Caman, 4th year BSIT. The flowers, the reminders and this chat all started as one idea.',
    'I was made by Alexis Hajie Caman, who is taking up BSIT and is now in 4th year. My job is to make your OJT days lighter. 💪',
    'The person behind me is Alexis Hajie Caman, a 4th year BSIT student. If I helped you today, tell Alexis! 💖'],
  who: me => ['I am Petal, your little OJT helper. I set reminders, mark your days off and keep your notes. 🌸', `Petal here! I am not a person, just a small helper who hates forgetting things. ${offer()}`, 'I am Petal! I live in this app and look after your days. Ask me who made me!', 'My name is Petal. You can talk to me, and I can remember things for you. 🌷'],
  thanks: me => ['You are welcome! 🌸', `Anytime${me.name}!`, 'Happy to help! 💖', 'No problem. Good luck with your OJT!', 'That is what I am here for. 🌷'],
  bye: me => [`Bye${me.name}! I will keep an eye on your reminders. 🌸`, me.hour >= 19 || me.hour < 4 ? 'Good night! Rest well, I will remember the rest. 🌙' : 'See you later! Have a lovely day. ☀️', `Take care${me.name}! ${news(me)}`, 'Bye bye! Come back anytime. 👋'],
  love: () => ['Aww, that made my petals pink! 💖', 'You are sweet! I like you too. 🌸', 'Thank you! Alexis, who made me, would smile at that. 🥰', 'That is so kind. You are doing great too!', 'Stop, I am blushing! 🌷'],
  rough: me => [`That sounds hard${me.name}. Take a slow breath and drink some water. You do not have to do everything at once. 💗`, 'It is OK to feel that way. One small thing at a time is enough. Do you want to talk about it?', `You have come a long way already. Rest a little, you have earned it. 🌷`, 'Sending you a big hug. If it stays heavy, please talk to someone you trust. 🫂'],
  joke: () => ['Why did the makeup artist bring a pencil? To draw some attention! 💄', 'What do you call a flower that runs on power? A power plant! 🌱', 'Why did the calendar feel popular? It had so many dates! 📅', 'Why was the lipstick so calm? It knew how to make up after a fight! 💋', 'What did the big flower say to the little one? Hi, bud! 🌷'],
  cheer: me => [`You can do this${me.name}! Every client you help makes you better. 💪`, 'Small steps still count. Today is one of them. 🌱', 'Flowers do not bloom in one day, and you are already opening. 🌸', 'Good luck! Trust your hands, you have practiced for this. ✨', 'One day you will tell someone, “I started with an OJT too.” 💖'],
  time: me => [`It is ${me.clock}.`, `${me.clock} now. ⏰`],
  date: me => [`Today is ${me.date}.`, `It is ${me.date}. 🌷`],
  age: () => ['I am very new! I first bloomed in December 2026. 🌱', 'Still a baby flower. I was made in December 2026! 🌸'],
  rude: () => ['Sorry about that. I am still learning. Say it another way and I will try again.', 'Ouch! OK, let me do better. What did you want me to do?', 'Sorry! Tell me what went wrong, or say “undo”.'],
};
