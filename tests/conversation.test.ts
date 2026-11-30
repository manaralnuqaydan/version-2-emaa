// اختبارات محادثة إيماء (تشغيل: npm test)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { converse, detectIntents, findReply, newConversation } from "../src/lib/conversation.ts";

test("السلام عليكم gets the salam reply, whatever the spelling", () => {
  for (const t of [
    "السلام عليكم",
    "السَّلامُ عليكم!",
    "السلام عليكم ورحمة الله",
    "السلام عليكم يا أحمد",
    "سلام",
  ]) {
    assert.match(findReply(t)?.reply ?? "", /^وعليكم السلام ورحمة الله وبركاته/, t);
  }
});

test("English: How are you? and its variants", () => {
  for (const t of ["How are you?", "how r u", "how are you doing", "hru", "how u doing"]) {
    assert.equal(findReply(t)?.reply, "I'm doing great, thanks! How about you?", t);
  }
  assert.equal(
    findReply("hello how are you")?.reply,
    "Hi! I'm doing great, thanks! How about you?",
  );
});

test("Arabic: كيف حالك and its variants", () => {
  for (const t of ["كيف حالك؟", "كيفك", "شلونك", "كيف الحال"]) {
    assert.equal(findReply(t)?.reply, "أنا بخير والحمد لله! وأنت كيفك؟", t);
  }
  assert.equal(findReply("أهلاً")?.reply, "أهلين وسهلين! كيف حالك اليوم؟");
});

test("context: answer to the avatar's question is understood (EN + AR)", () => {
  let s = newConversation();
  const a = converse("how are you", s)!;
  s = a.state;
  assert.equal(s.awaiting, "mood");
  const b = converse("fine", s)!;
  assert.equal(b.reply, "Glad to hear that! How can I help you today?");
  const again = converse("how are you", a.state)!;
  assert.equal(again.reply, "Still doing great! How can I help you today?");

  let ar = converse("كيف حالك", newConversation())!.state;
  assert.equal(
    converse("بخير الحمد لله", ar)!.reply,
    "الحمد لله، دايم يا رب! كيف أقدر أساعدك اليوم؟",
  );
  ar = converse("تعبان", ar)!.state;
  assert.equal(converse("نعم", ar)!.reply, "أبشر، أحد جاي يساعدك الحين. انتظر شوي.");
});

test("signed camera words (ASL vocabulary) get useful replies", () => {
  assert.equal(findReply("pain")?.reply, "I'm sorry! Where does it hurt? I can call the nurse.");
  assert.equal(findReply("water")?.reply, "Sure! I'll bring you water now.");
  assert.deepEqual(detectIntents("hospital help"), ["medical", "help"]);
  let s = converse("pain", newConversation())!.state;
  assert.equal(converse("yes", s)!.reply, "OK, someone is coming to help you now. Please wait.");
  s = converse("pain", newConversation())!.state;
  assert.equal(converse("no", s)!.reply, "OK. I'm here if you need me.");
});

test("every English reply is signed with real avatar motions only (no stalling)", () => {
  const motions = JSON.parse(
    readFileSync(new URL("../model/asl_words_classes.json", import.meta.url), "utf8"),
  ).map(
    (w: string) =>
      ({ "W.H.A.T": "what", THANKYOU: "thank you", DONTKNOW: "don't know" })[w] ??
      w.replace(/[0-9]+$/, "").toLowerCase(),
  );
  const tests = [
    "hello",
    "how are you",
    "fine",
    "sad",
    "pain",
    "hospital",
    "water",
    "hungry",
    "bathroom",
    "help",
    "thank you",
    "bye",
    "sorry",
    "deaf",
  ];
  for (const t of tests) {
    const sign = converse(t)!.sign;
    const words = sign
      .replace("thank you", "thank_you")
      .split(" ")
      .map((w) => w.replace("_", " "));
    for (const w of words)
      assert.ok(motions.includes(w), `"${w}" in reply to "${t}" has no motion`);
  }
});

test("unknown sentences get no reply (literal translation stays as before)", () => {
  assert.equal(findReply("وين المستشفى البعيد") === null, false); // مستشفى = medical
  assert.equal(findReply("this is a test"), null);
  assert.equal(findReply("   "), null);
  assert.equal(findReply("history"), null); // "hi" inside a word is not a greeting
  assert.equal(findReply("عيد"), null);
});

test("camera fallback: the avatar always answers what it understood", async () => {
  const { echoReply } = await import("../src/lib/conversation.ts");
  assert.equal(echoReply("school ")?.reply, 'I understood: "school". Tell me more!');
  assert.equal(echoReply("مدرسه")?.reply, "فهمت: «مدرسه». قول لي أكثر!");
  assert.equal(echoReply("  "), null);
});
