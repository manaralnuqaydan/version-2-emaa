// اختبارات ردود الأفاتار (تشغيل: npm test)
import { test } from "node:test";
import assert from "node:assert/strict";
import { findReply } from "../src/lib/replies.ts";

test("السلام عليكم gets the full reply, whatever the spelling", () => {
  for (const t of [
    "السلام عليكم",
    "السَّلامُ عليكم!",
    "السلام عليكم ورحمة الله",
    "السلام عليكم يا أحمد",
    "سلام",
  ]) {
    assert.equal(findReply(t)?.reply, "وعليكم السلام ورحمة الله وبركاته", t);
  }
});

test("English greetings", () => {
  assert.equal(findReply("Hi!")?.reply, "Hello! Nice to see you");
  assert.equal(findReply("How are you?")?.reply, "I'm fine, thank you! And you?");
  assert.equal(findReply("Thank you")?.reply, "You're welcome!");
});

test("unknown sentences get no reply (avatar signs the text as before)", () => {
  assert.equal(findReply("وين المستشفى"), null);
  assert.equal(findReply("this is a test"), null);
  assert.equal(findReply("   "), null);
  assert.equal(findReply("history"), null); // "hi" inside a word is not a greeting
});
