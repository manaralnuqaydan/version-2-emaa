// ردود الأفاتار الذكية: قاموس ردود جاهزة يشتغل بدون إنترنت.
// المستخدم يكتب (أو يأشّر) تحية أو جملة معروفة، والأفاتار يرد عليه بالإشارة ويظهر الرد في فقاعة.
// لإضافة رد جديد: أضف سطر في REPLIES. "keys" هي الصيغ اللي نتعرف عليها،
// و"reply" اللي ينكتب، و"sign" (اختياري) نسخة أقصر يأشّرها الأفاتار عشان ما يطول التهجي.

export type Reply = { reply: string; sign?: string };
type Entry = { keys: string[] } & Reply;

const REPLIES: Entry[] = [
  // عربي
  {
    keys: [
      "السلام عليكم",
      "سلام عليكم",
      "السلام عليكم ورحمة الله",
      "السلام عليكم ورحمة الله وبركاته",
      "سلام",
    ],
    reply: "وعليكم السلام ورحمة الله وبركاته",
    sign: "وعليكم السلام",
  },
  {
    keys: ["مرحبا", "مرحبا بك", "اهلا", "اهلين", "هلا", "هلا والله"],
    reply: "أهلين، حياك الله",
    sign: "أهلين",
  },
  { keys: ["صباح الخير"], reply: "صباح النور", sign: "صباح النور" },
  { keys: ["مساء الخير"], reply: "مساء النور", sign: "مساء النور" },
  {
    keys: ["كيف حالك", "كيفك", "كيف الحال", "شلونك", "كيف حالكم", "وش لونك"],
    reply: "الحمد لله بخير، وأنت كيفك؟",
    sign: "بخير",
  },
  { keys: ["بخير", "الحمد لله", "تمام", "زين"], reply: "الحمد لله، دايم يا رب", sign: "الحمد لله" },
  {
    keys: ["شكرا", "شكرا لك", "مشكور", "يعطيك العافية", "جزاك الله خير"],
    reply: "العفو، بالخدمة",
    sign: "العفو",
  },
  {
    keys: ["مع السلامة", "باي", "في امان الله", "الى اللقاء"],
    reply: "مع السلامة، الله يحفظك",
    sign: "مع السلامة",
  },
  {
    keys: ["ما اسمك", "وش اسمك", "من انت"],
    reply: "أنا إيماء، أترجم بينك وبين لغة الإشارة",
    sign: "إيماء",
  },
  { keys: ["تصبح على خير"], reply: "وأنت من أهله", sign: "وأنت من أهله" },
  { keys: ["عيد مبارك", "كل عام وانتم بخير"], reply: "علينا وعليك يعود", sign: "وأنت بخير" },
  // English
  {
    keys: ["hello", "hi", "hey", "hello there"],
    reply: "Hello! Nice to see you",
    sign: "hello nice see you",
  },
  { keys: ["good morning", "morning"], reply: "Good morning to you too!", sign: "good morning" },
  {
    keys: ["how are you", "how are you doing", "hows it going", "how is it going"],
    reply: "I'm fine, thank you! And you?",
    sign: "fine thank you",
  },
  {
    keys: ["fine", "good", "im fine", "im good", "i am fine"],
    reply: "Happy to hear that!",
    sign: "happy",
  },
  {
    keys: ["thank you", "thanks", "thankyou", "thank you very much"],
    reply: "You're welcome!",
    sign: "you welcome",
  },
  {
    keys: ["bye", "goodbye", "see you", "see you later"],
    reply: "Bye! See you later",
    sign: "bye see you later",
  },
  {
    keys: ["what is your name", "whats your name", "who are you"],
    reply: "I'm EMAA, your sign language friend",
    sign: "emaa",
  },
  {
    keys: ["nice to meet you", "nice meet you"],
    reply: "Nice to meet you too!",
    sign: "nice meet you",
  },
  { keys: ["sorry"], reply: "No problem at all", sign: "ok" },
  {
    keys: ["help", "i need help", "help me"],
    reply: "I'm here. How can I help you?",
    sign: "help",
  },
];

// توحيد النص قبل المقارنة: نشيل التشكيل وعلامات الترقيم، ونوحد الألف والتاء المربوطة والياء.
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "") // تشكيل وتطويل
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[’'`]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const INDEX = REPLIES.flatMap((e) => e.keys.map((k) => ({ key: normalize(k), entry: e }))).sort(
  (a, b) => b.key.length - a.key.length, // الأطول أول: "السلام عليكم ورحمة الله" قبل "سلام"
);

// يرجع رد الأفاتار إذا الجملة معروفة، وإلا null (ونكمل مثل قبل: الأفاتار يأشّر النص نفسه)
export function findReply(text: string): Reply | null {
  const n = normalize(text);
  if (!n) return null;
  const padded = ` ${n} `;
  for (const { key, entry } of INDEX) {
    // تطابق كامل، أو الجملة تبدأ بالتحية ("السلام عليكم يا أحمد")
    if (n === key || padded.startsWith(` ${key} `)) return { reply: entry.reply, sign: entry.sign };
  }
  return null;
}
