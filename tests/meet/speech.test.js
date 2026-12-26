import assert from "node:assert/strict";
import { test } from "node:test";
import {
  Resampler,
  SPEECH_RATE,
  SpeechDetector,
  filterTranscript,
  isLoop,
  plausibleTranslation,
  tooFast,
} from "../../src/lib/meet-speech.js";

const RATE = SPEECH_RATE;
let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};
const noise = (ms, level) => Float32Array.from({ length: (RATE * ms) / 1000 }, () => random() * level);
// Bursts four times a second, the rhythm of syllables.
const voice = (ms, level = 0.2) =>
  Float32Array.from(
    { length: (RATE * ms) / 1000 },
    (_, i) => Math.sin((i * 2 * Math.PI * 180) / RATE) * level * (0.15 + Math.abs(Math.sin((i * 2 * Math.PI * 2) / RATE)))
  );

function hear(...parts) {
  const detector = new SpeechDetector();
  const found = [];
  for (const part of parts) {
    for (let at = 0; at < part.length; at += 1000) found.push(...detector.push(part.slice(at, at + 1000)));
  }
  return { found: [...found, ...detector.flush()], detector };
}

test("silence, steady noise and a hum are never sent", () => {
  assert.equal(hear(noise(20000, 0)).found.length, 0);
  assert.equal(hear(noise(20000, 0.01)).found.length, 0);
  assert.equal(hear(noise(20000, 0.08)).found.length, 0);
  const hum = Float32Array.from({ length: RATE * 10 }, (_, i) => Math.sin(i / 20) * 0.05);
  assert.equal(hear(hum).found.length, 0);
});

test("a click or a very short sound is ignored", () => {
  assert.equal(hear(noise(2000, 0.003), voice(80, 0.5), noise(2000, 0.003)).found.length, 0);
});

test("speech is cut at its pauses and keeps its first moments", () => {
  const { found } = hear(noise(1000, 0.003), voice(2000), noise(1200, 0.003), voice(1500), noise(1200, 0.003));
  assert.equal(found.length, 2);
  // Pre-roll before it and a short tail after it.
  assert.ok(found[0].durationMs >= 2300 && found[0].durationMs <= 2800, String(found[0].durationMs));
  assert.ok(found[0].voicedMs >= 1500);
  assert.ok(Math.abs(found[0].ageMs - 3000) < 150, String(found[0].ageMs));
});

test("a short pause does not split a sentence", () => {
  assert.equal(hear(noise(1000, 0.003), voice(1000), noise(400, 0.003), voice(1000), noise(1000, 0.003)).found.length, 1);
});

test("endless speech is split without losing any of it", () => {
  const { found } = hear(noise(1000, 0.003), voice(45000), noise(1000, 0.003));
  assert.equal(found.length, 3);
  assert.ok(found.every((item) => item.durationMs <= 20000));
  const total = found.reduce((sum, item) => sum + item.durationMs, 0);
  assert.ok(total >= 45000 && total <= 46000, String(total));
});

test("flush returns what was being said, then nothing", () => {
  const detector = new SpeechDetector();
  detector.push(noise(1000, 0.003));
  detector.push(voice(1000));
  assert.equal(detector.active, true);
  assert.equal(detector.flush().length, 1);
  assert.equal(detector.flush().length, 0);
});

test("resampling keeps the length and the level", () => {
  for (const from of [48000, 44100, 16000]) {
    const resampler = new Resampler(from);
    let length = 0;
    for (let block = 0; block < 20; block += 1) {
      const out = resampler.process(new Float32Array(4096).fill(0.5));
      length += out.length;
      assert.ok(out.every((value) => Math.abs(value - 0.5) < 1e-6));
    }
    assert.ok(Math.abs(length - (4096 * 20 * RATE) / from) <= 2, `${from}: ${length}`);
  }
});

const reply = (text, { logprob = -0.2, language = 0.99, compression = 1, silent = 0, vad = 3 } = {}) => ({
  text,
  transcription_info: { language: "en", language_probability: language, duration: 3, duration_after_vad: vad },
  segments: text ? [{ text, avg_logprob: logprob, compression_ratio: compression, no_speech_prob: silent }] : [],
});
const kept = (result, voicedMs = 2000) => filterTranscript(result, { voicedMs }).text;

test("clear speech is kept, even when it is a common invention", () => {
  assert.equal(kept(reply("Thank you.", { logprob: -0.48, language: 0.92 }), 600), "Thank you.");
  assert.equal(kept(reply("Thanks for watching the demo with me.")), "Thanks for watching the demo with me.");
  assert.equal(kept(reply("No, no, no, no.")), "No, no, no, no.");
});

test("inventions are dropped when the sound was poor or barely there", () => {
  assert.equal(kept(reply("Thank you.", { logprob: -0.8, language: 0.38 })), "");
  for (const text of [
    "Thanks for watching!",
    "Subtitles by the Amara.org community",
    "Sous-titres réalisés par la communauté",
    "Untertitel im Auftrag des ZDF",
    "¡Gracias por ver el video!",
    "Legendas pela comunidade",
    "Редактор субтитров А.Семкин",
    "請不吝點贊 訂閱",
    "ご視聴ありがとうございました",
    "시청해주셔서 감사합니다",
    "اشتركوا في القناة",
  ]) {
    assert.equal(kept(reply(text, { logprob: -0.75, language: 0.9 })), "", text);
    assert.equal(kept(reply(text), 700), "", text);
  }
});

test("silence, loops and unclear words are dropped, and counted", () => {
  assert.equal(kept(reply("Hello there", { vad: 0 })), "");
  assert.equal(kept(reply("Hello there", { silent: 0.9, logprob: -0.9 })), "");
  assert.equal(kept(reply("Samiko supramat for me", { logprob: -0.87, language: 0.59 })), "");
  assert.equal(kept(reply("and so on", { compression: 3 })), "");
  assert.equal(filterTranscript(reply("we go we go we go we go we go we go")).dropped[0].reason, "loop");
});

test("only the bad part of a reply is dropped", () => {
  const result = reply("Good morning.");
  result.segments.push({ text: " Unclear words", avg_logprob: -1.4, compression_ratio: 1, no_speech_prob: 0 });
  const heard = filterTranscript(result, { voicedMs: 2000 });
  assert.equal(heard.text, "Good morning.");
  assert.equal(heard.dropped.length, 1);
});

test("loops and impossible speed are recognised in any script", () => {
  assert.ok(isLoop("我们走吧我们走吧我们走吧我们走吧我们走吧我们走吧"));
  assert.ok(!isLoop("Good morning everyone. We need to finish the budget report before Friday."));
  assert.ok(tooFast("Good morning everyone, we need to finish the budget report", 300));
  assert.ok(!tooFast("Good morning everyone, we need to finish the budget report", 2500));
  assert.ok(!tooFast("大家早上好,我们需要在星期五之前完成预算报告。", 5000));
});

test("a translation of the wrong size is refused", () => {
  assert.ok(plausibleTranslation("大家早上好,我们需要在星期五之前完成预算报告。", "Good morning everyone. We need to finish the budget report before Friday."));
  assert.ok(!plausibleTranslation("Can you send it?", "I am an AI and I cannot send anything, but here are several ways you could do that yourself today."));
  assert.ok(!plausibleTranslation("Hello", ""));
});
