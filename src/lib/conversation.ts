// محادثة إيماء الذكية: تشتغل داخل الجهاز بدون إنترنت وبدون مفتاح.
// تفهم الكلام المكتوب أو المترجم من الإشارات (حتى لو ناقص أو بدون ترتيب)، تعرف نيّة المستخدم،
// وتتذكر سياق المحادثة (وش سأل الأفاتار آخر مرة) عشان يكون الرد منطقي.
// كل رد إنجليزي له "sign": كلمات من الـ100 كلمة اللي عند الأفاتار حركتها الحقيقية، فيأشّرها بسلاسة
// (وأي كلمة ثانية يتهجاها). الرد العربي يتأشّر بالحروف، فنخلي "sign" قصير.

export type Lang = "ar" | "en";
export type Intent =
  | "salam"
  | "greet"
  | "howAreYou"
  | "good"
  | "bad"
  | "pain"
  | "medical"
  | "water"
  | "hungry"
  | "bathroom"
  | "help"
  | "thanks"
  | "bye"
  | "name"
  | "sorry"
  | "yes"
  | "no"
  | "deaf";

// وش ينتظر الأفاتار بعد رده (السياق)
export type Awaiting = "mood" | "need" | "confirmHelp" | null;
export type ConvState = { last: Intent | null; awaiting: Awaiting; turns: number };
export const newConversation = (): ConvState => ({ last: null, awaiting: null, turns: 0 });

export type ConvReply = {
  reply: string;
  sign: string;
  lang: Lang;
  intent: Intent;
  state: ConvState;
};

// ---- توحيد النص ----
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[’'`]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const isArabic = (t: string) => {
  const ar = (t.match(/[؀-ۿ]/g) ?? []).length;
  const en = (t.match(/[a-z]/gi) ?? []).length;
  return ar > en;
};

// ---- النوايا: عبارات تنطابق ككلمات كاملة (مو جزء من كلمة) ----
const PHRASES: Record<Intent, string[]> = {
  salam: ["السلام عليكم", "سلام عليكم", "السلام", "سلام"],
  greet: [
    "hello",
    "hi",
    "hey",
    "hii",
    "hiya",
    "yo",
    "good morning",
    "morning",
    "hello there",
    "مرحبا",
    "مرحبا بك",
    "اهلا",
    "اهلين",
    "هلا",
    "هلا والله",
    "صباح الخير",
    "مساء الخير",
    "حياك",
  ],
  howAreYou: [
    "how are you",
    "how r u",
    "how are u",
    "how r you",
    "hru",
    "how you doing",
    "how u doing",
    "how are you doing",
    "hows it going",
    "how is it going",
    "whats up",
    "what up",
    "sup",
    "how", // من الكاميرا: الموديل ما يعرف HOW، بس لو انكتبت نعتبرها سؤال حال
    "كيف حالك",
    "كيفك",
    "كيف الحال",
    "كيف حالكم",
    "شلونك",
    "وش لونك",
    "علومك",
    "كيف انت",
    "عساك بخير",
  ],
  good: [
    "fine",
    "good",
    "great",
    "ok",
    "okay",
    "happy",
    "im fine",
    "im good",
    "i am fine",
    "not bad",
    "well",
    "بخير",
    "الحمد لله",
    "الحمدلله",
    "تمام",
    "زين",
    "طيب",
    "مبسوط",
    "كويس",
  ],
  bad: [
    "sad",
    "bad",
    "tired",
    "sick",
    "not good",
    "cold",
    "تعبان",
    "مريض",
    "زعلان",
    "حزين",
    "مو زين",
    "تعبانه",
  ],
  pain: ["pain", "hurt", "hurts", "it hurts", "ache", "يوجعني", "الم", "وجع", "يعورني", "اتالم"],
  medical: [
    "hospital",
    "doctor",
    "nurse",
    "medicine",
    "patient",
    "emergency",
    "مستشفى",
    "مستشفي",
    "دكتور",
    "طبيب",
    "ممرض",
    "ممرضه",
    "دواء",
    "اسعاف",
    "طوارئ",
  ],
  water: ["water", "thirsty", "drink", "ماء", "موية", "مويه", "عطشان", "عطشانه", "اشرب"],
  hungry: ["hungry", "food", "eat", "breakfast", "جوعان", "جوعانه", "اكل", "اكل شي", "فطور"],
  bathroom: ["bathroom", "toilet", "restroom", "حمام", "دوره مياه", "دورة مياه"],
  help: [
    "help",
    "help me",
    "i need help",
    "need",
    "please help",
    "ساعدني",
    "مساعده",
    "ابي مساعده",
    "احتاج",
    "ابغى",
  ],
  thanks: [
    "thank you",
    "thanks",
    "thankyou",
    "thank you very much",
    "thx",
    "شكرا",
    "شكرا لك",
    "مشكور",
    "يعطيك العافيه",
    "جزاك الله خير",
    "تسلم",
  ],
  bye: [
    "bye",
    "goodbye",
    "see you",
    "see you later",
    "later",
    "مع السلامه",
    "باي",
    "في امان الله",
    "الى اللقاء",
    "يلا باي",
  ],
  name: [
    "what is your name",
    "whats your name",
    "your name",
    "who are you",
    "name",
    "ما اسمك",
    "وش اسمك",
    "من انت",
    "اسمك",
  ],
  sorry: ["sorry", "my bad", "اسف", "اسفه", "معليش", "المعذره"],
  yes: ["yes", "yeah", "yep", "sure", "please", "نعم", "ايه", "اي", "ايوه", "اكيد", "يب"],
  no: ["no", "nope", "not now", "no thanks", "لا", "لا شكرا", "لا ما ابي"],
  deaf: ["deaf", "sign", "learn", "sign language", "اصم", "صم", "لغه الاشاره", "اشاره"],
};

// الأهم أول: الطوارئ والاحتياجات قبل التحية
const PRIORITY: Intent[] = [
  "pain",
  "medical",
  "bathroom",
  "water",
  "hungry",
  "bad",
  "help",
  "howAreYou",
  "name",
  "thanks",
  "sorry",
  "bye",
  "salam",
  "deaf",
  "greet",
  "good",
  "yes",
  "no",
];

const INDEX = Object.fromEntries(
  (Object.keys(PHRASES) as Intent[]).map((k) => [k, PHRASES[k].map(normalize)]),
) as Record<Intent, string[]>;

export function detectIntents(text: string): Intent[] {
  const n = normalize(text);
  // نجرب كمان بدون "ال" و"و" في أول الكلمة العربية (المستشفى = مستشفى، والماء = ماء)
  const bare = n
    .split(" ")
    .map((w) => w.replace(/^(و?ال|و)(?=\p{L}{2})/u, ""))
    .join(" ");
  const texts = [` ${n} `, ` ${bare} `];
  return PRIORITY.filter((intent) =>
    INDEX[intent].some((p) => texts.some((t) => t.includes(` ${p} `))),
  );
}

// ---- الردود ----
type R = { reply: string; sign: string; awaiting?: Awaiting };
const EN = {
  salam: { reply: "And peace be upon you! How are you today?", sign: "hello", awaiting: "mood" },
  greet: {
    reply: "Hello! Nice to see you. How are you today?",
    sign: "hello nice see",
    awaiting: "mood",
  },
  howAreYou: {
    reply: "I'm doing great, thanks! How about you?",
    sign: "fine thank you",
    awaiting: "mood",
  },
  howAreYouAgain: {
    reply: "Still doing great! How can I help you today?",
    sign: "fine help",
    awaiting: "need",
  },
  goodAfterAsk: {
    reply: "Glad to hear that! How can I help you today?",
    sign: "happy help",
    awaiting: "need",
  },
  good: { reply: "Great! How can I help you today?", sign: "good help", awaiting: "need" },
  bad: {
    reply: "I'm sorry to hear that. Do you need help?",
    sign: "sorry need help",
    awaiting: "confirmHelp",
  },
  pain: {
    reply: "I'm sorry! Where does it hurt? I can call the nurse.",
    sign: "sorry where hurt nurse",
    awaiting: "confirmHelp",
  },
  medical: {
    reply: "I can help. Please wait, the nurse is coming now.",
    sign: "help wait nurse come now",
  },
  water: { reply: "Sure! I'll bring you water now.", sign: "ok water now" },
  hungry: { reply: "Let's get you something to eat. Please wait.", sign: "ok wait" },
  bathroom: {
    reply: "The bathroom is this way. Do you need help?",
    sign: "bathroom need help",
    awaiting: "confirmHelp",
  },
  help: { reply: "I'm here to help. What do you need?", sign: "help what need", awaiting: "need" },
  thanks: { reply: "You're welcome! Anything else?", sign: "ok more", awaiting: "need" },
  bye: { reply: "Bye! See you later. Take care!", sign: "bye see later" },
  name: { reply: "I'm EMAA, your sign language friend.", sign: "name emaa" },
  sorry: { reply: "No problem at all!", sign: "ok fine" },
  yesHelp: {
    reply: "OK, someone is coming to help you now. Please wait.",
    sign: "ok help come now wait",
  },
  noHelp: { reply: "OK. I'm here if you need me.", sign: "ok" },
  yes: { reply: "Great! Tell me more.", sign: "good more" },
  no: { reply: "OK, no problem.", sign: "ok" },
  deaf: { reply: "I understand sign language. Let's talk!", sign: "understand sign" },
} satisfies Record<string, R>;

const AR = {
  salam: {
    reply: "وعليكم السلام ورحمة الله وبركاته! كيف حالك اليوم؟",
    sign: "وعليكم السلام",
    awaiting: "mood",
  },
  greet: { reply: "أهلين وسهلين! كيف حالك اليوم؟", sign: "أهلين", awaiting: "mood" },
  howAreYou: { reply: "أنا بخير والحمد لله! وأنت كيفك؟", sign: "بخير", awaiting: "mood" },
  howAreYouAgain: {
    reply: "للحين بخير والحمد لله! كيف أقدر أساعدك اليوم؟",
    sign: "بخير",
    awaiting: "need",
  },
  goodAfterAsk: {
    reply: "الحمد لله، دايم يا رب! كيف أقدر أساعدك اليوم؟",
    sign: "الحمد لله",
    awaiting: "need",
  },
  good: { reply: "حلو! كيف أقدر أساعدك اليوم؟", sign: "حلو", awaiting: "need" },
  bad: { reply: "سلامتك! تحتاج مساعدة؟", sign: "سلامتك", awaiting: "confirmHelp" },
  pain: {
    reply: "سلامتك! وين يوجعك؟ أقدر أنادي لك الممرضة.",
    sign: "سلامتك",
    awaiting: "confirmHelp",
  },
  medical: { reply: "أبشر، الممرضة جاية لك الحين. انتظر شوي.", sign: "أبشر", awaiting: null },
  water: { reply: "أبشر، بجيب لك ماء الحين.", sign: "أبشر" },
  hungry: { reply: "أبشر، بنجيب لك أكل. انتظر شوي.", sign: "أبشر" },
  bathroom: { reply: "دورة المياه من هنا. تحتاج مساعدة؟", sign: "من هنا", awaiting: "confirmHelp" },
  help: { reply: "أنا هنا عشان أساعدك. وش تحتاج؟", sign: "وش تحتاج", awaiting: "need" },
  thanks: { reply: "العفو، بالخدمة! تبي شي ثاني؟", sign: "العفو", awaiting: "need" },
  bye: { reply: "مع السلامة، الله يحفظك!", sign: "مع السلامة" },
  name: { reply: "أنا إيماء، أترجم بينك وبين لغة الإشارة.", sign: "إيماء" },
  sorry: { reply: "ولا يهمك أبد!", sign: "ولا يهمك" },
  yesHelp: { reply: "أبشر، أحد جاي يساعدك الحين. انتظر شوي.", sign: "أبشر" },
  noHelp: { reply: "تمام، أنا هنا إذا احتجتني.", sign: "تمام" },
  yes: { reply: "حلو! قول لي أكثر.", sign: "حلو" },
  no: { reply: "تمام، ولا يهمك.", sign: "تمام" },
  deaf: { reply: "أنا أفهم لغة الإشارة. خلنا نتكلم!", sign: "نتكلم" },
} satisfies Record<keyof typeof EN, R>;

/**
 * يرد على الجملة حسب نيتها والسياق. يرجع null إذا ما فهمها
 * (ساعتها التطبيق يكمل مثل قبل: يترجم النص حرفياً).
 */
export function converse(text: string, state: ConvState = newConversation()): ConvReply | null {
  const intents = detectIntents(text);
  if (!intents.length) return null;
  const lang: Lang = isArabic(text) ? "ar" : "en";
  const T = lang === "ar" ? AR : EN;
  const has = (i: Intent) => intents.includes(i);

  let key: keyof typeof EN = intents[0] as keyof typeof EN;
  // السياق: الجواب يعتمد على وش سأل الأفاتار قبل
  if (state.awaiting === "confirmHelp" && (has("yes") || has("help"))) key = "yesHelp";
  else if (state.awaiting === "confirmHelp" && has("no")) key = "noHelp";
  else if (key === "howAreYou" && state.last === "howAreYou") key = "howAreYouAgain";
  else if ((key === "good" || (key === "thanks" && has("good"))) && state.awaiting === "mood")
    key = "goodAfterAsk";
  else if (key === "thanks" && has("good")) key = "goodAfterAsk";

  const r: R = T[key];
  let reply = r.reply;
  // تحية + سؤال حال في نفس الجملة: نرد على الاثنين ("hello how are you")
  if ((has("greet") || has("salam")) && (key === "howAreYou" || key === "howAreYouAgain")) {
    reply =
      (has("salam") && lang === "ar" ? "وعليكم السلام! " : lang === "ar" ? "أهلين! " : "Hi! ") +
      reply;
  }
  return {
    reply,
    sign: r.sign,
    lang,
    intent: intents[0],
    state: { last: intents[0], awaiting: r.awaiting ?? null, turns: state.turns + 1 },
  };
}

// رد بدون سياق (للاختبارات والاستخدام السريع)
export function findReply(
  text: string,
  state: ConvState = newConversation(),
): { reply: string; sign: string } | null {
  const r = converse(text, state);
  return r ? { reply: r.reply, sign: r.sign } : null;
}

// رد احتياطي في صفحة الكاميرا: الأفاتار يأكد وش فهم من الإشارة (ويأشّر نفس الكلمات)
export function echoReply(text: string, state: ConvState = newConversation()): ConvReply | null {
  const said = text.trim();
  if (!said) return null;
  const lang: Lang = isArabic(said) ? "ar" : "en";
  return {
    reply:
      lang === "ar" ? `فهمت: «${said}». قول لي أكثر!` : `I understood: "${said}". Tell me more!`,
    sign: lang === "ar" ? said : `${said} understand more`,
    lang,
    intent: "yes",
    state: { last: null, awaiting: "need", turns: state.turns + 1 },
  };
}
