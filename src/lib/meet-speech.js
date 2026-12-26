// Pure helpers behind the meeting transcriber: finding speech in raw microphone
// audio, and refusing words the speech model made up. No browser or server
// imports, so both sides and the tests can use them.

export const SPEECH_RATE = 16000;

const FRAME_MS = 20;
const FRAME = (SPEECH_RATE * FRAME_MS) / 1000;
const frames = (ms) => Math.round(ms / FRAME_MS);

const START_VOICED = frames(200);
// The voiced frames that open an utterance may have a gap or two between them.
const START_WINDOW = frames(280);
const PRE_ROLL = frames(300);
const PAUSE = frames(700);
const TAIL = frames(300);
const MIN_VOICED = frames(300);
const MAX_LENGTH = frames(20000);
const CUT_WINDOW = frames(3000);
const FLOOR_WINDOW = frames(3000);

const SETTLE = frames(500);

// Real recordings of people far from their microphone sit barely above this.
const MIN_LEVEL = 0.001;
const MAX_FLOOR = 0.05;

function rms(samples) {
  let energy = 0;
  for (let index = 0; index < samples.length; index += 1) energy += samples[index] * samples[index];
  return Math.sqrt(energy / samples.length);
}

// Brings a browser's own sample rate down to the 16 kHz the model reads. Each
// output sample averages the input it covers, and the remainder carries over to
// the next block so there is no click at the joins.
export class Resampler {
  constructor(from, to = SPEECH_RATE) {
    this.ratio = from / to;
    this.rest = new Float32Array(0);
    this.offset = 0;
  }

  process(input) {
    if (this.ratio === 1) return new Float32Array(input);
    const all = new Float32Array(this.rest.length + input.length);
    all.set(this.rest);
    all.set(input, this.rest.length);

    const out = [];
    let start = this.offset;
    while (start + Math.max(this.ratio, 1) <= all.length) {
      const first = Math.floor(start);
      const last = Math.max(first + 1, Math.floor(start + this.ratio));
      let sum = 0;
      for (let index = first; index < last; index += 1) sum += all[index];
      out.push(sum / (last - first));
      start += this.ratio;
    }
    const used = Math.floor(start);
    this.rest = all.slice(used);
    this.offset = start - used;
    return Float32Array.from(out);
  }
}

// Cuts a stream of 16 kHz samples into utterances. A sound counts as voice when
// it stands clear of the room's own noise, measured as the quiet end of the last
// three seconds, so a fan or a hum raises the bar instead of being recorded.
export class SpeechDetector {
  constructor() {
    this.total = 0;
    this.reset();
  }

  reset() {
    this.rest = new Float32Array(0);
    this.levels = [];
    this.recent = [];
    this.current = null;
  }

  // True while someone is speaking.
  get active() {
    return Boolean(this.current && this.current.quiet < frames(300));
  }

  floor() {
    const sorted = [...this.levels].sort((a, b) => a - b);
    const low = sorted[Math.floor(sorted.length * 0.1)] || 0;
    return Math.min(low, MAX_FLOOR);
  }

  // Returns the utterances this block completed, usually none.
  push(samples) {
    const all = new Float32Array(this.rest.length + samples.length);
    all.set(this.rest);
    all.set(samples, this.rest.length);
    const done = [];
    let offset = 0;
    for (; offset + FRAME <= all.length; offset += FRAME) {
      const finished = this.frame(all.slice(offset, offset + FRAME));
      if (finished) done.push(finished);
    }
    this.rest = all.slice(offset);
    return done;
  }

  frame(samples) {
    this.total += 1;
    const level = rms(samples);
    this.levels.push(level);
    if (this.levels.length > FLOOR_WINDOW) this.levels.shift();
    const floor = this.floor();

    if (!this.current) {
      const bar = Math.max(MIN_LEVEL, floor * 3);
      this.recent.push({ samples, level, voiced: level > bar });
      // The room's noise has to be known before anything can stand out from it.
      if (this.levels.length < SETTLE) return null;
      if (this.recent.length > PRE_ROLL + START_WINDOW) this.recent = this.recent.slice(-(PRE_ROLL + START_WINDOW));
      const opening = this.recent.slice(-START_WINDOW).filter((item) => item.level > bar).length;
      if (level <= bar || opening < START_VOICED) return null;
      this.current = { frames: this.recent, voiced: opening, quiet: 0, start: this.total - this.recent.length };
      this.recent = [];
      return null;
    }

    // Once speech has started, a softer ending still belongs to it.
    const voiced = level > Math.max(MIN_LEVEL * 0.7, floor * 2);
    const { current } = this;
    current.frames.push({ samples, level, voiced });
    current.voiced += voiced ? 1 : 0;
    current.quiet = voiced ? 0 : current.quiet + 1;

    if (current.quiet >= PAUSE) return this.close();
    if (current.frames.length >= MAX_LENGTH) return this.cut();
    return null;
  }

  close() {
    const { current } = this;
    this.current = null;
    this.recent = [];
    const extra = Math.max(0, current.quiet - TAIL);
    return this.build(current, current.frames.length - extra);
  }

  // Nobody paused for twenty seconds: split where it was quietest just now, and
  // carry on with the rest as a new utterance.
  cut() {
    const { current } = this;
    let at = current.frames.length - 1;
    for (let index = current.frames.length - CUT_WINDOW; index < current.frames.length; index += 1) {
      if (current.frames[index].level < current.frames[at].level) at = index;
    }
    const later = current.frames.slice(at);
    const finished = this.build(current, at);
    this.current = {
      frames: later,
      voiced: later.filter((item) => item.voiced).length,
      quiet: current.quiet,
      start: current.start + at,
    };
    return finished;
  }

  build(utterance, count) {
    const kept = utterance.frames.slice(0, count);
    const voiced = kept.filter((item) => item.voiced).length;
    if (voiced < MIN_VOICED) return null;
    const samples = new Float32Array(kept.length * FRAME);
    kept.forEach((item, index) => samples.set(item.samples, index * FRAME));
    // A quiet voice is brought up to an ordinary level before it is read.
    const peak = samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
    const gain = Math.min(20, 0.5 / peak);
    if (gain > 1) for (let index = 0; index < samples.length; index += 1) samples[index] *= gain;
    return {
      samples,
      voicedMs: voiced * FRAME_MS,
      durationMs: kept.length * FRAME_MS,
      // How long ago the first word was, so the line gets the time it was said.
      ageMs: (this.total - utterance.start) * FRAME_MS,
    };
  }

  // Ends whatever is being said now, for leaving the call or muting.
  flush() {
    const finished = this.current ? this.close() : null;
    this.reset();
    return finished ? [finished] : [];
  }
}

// What speech models write when there is nothing to hear: the credits and
// sign-offs of the videos they learned from.
const CREDITS = [
  /thank(s| you)( so much| very much)? for (watching|viewing|listening)/,
  /(subtitles?|captions?|subtitled|transcri(bed|ption)) (by|from)\b/,
  /amara\s?org/,
  /(like and |please )?subscribe( to)? (my|the|our) channel/,
  /see you (in the )?next (video|time)/,
  /sous titr(es|age)/,
  /merci d avoir regardé/,
  /abonnez vous/,
  /untertitel(ung)?\b/,
  /(vielen dank|danke) fürs? zu(schauen|sehen)/,
  /(gracias por ver|subtítulos (por|de|realizados)|suscríbete)/,
  /(obrigad[oa] por assistir|legendas? (por|pela|de)\b|inscreva se)/,
  /(sottotitoli (creati|a cura|di)|grazie per (aver guardato|la visione))/,
  /(ondertiteling|bedankt voor het kijken)/,
  /(napisy (stworzone|wykonane)|dziękuję za (obejrzenie|uwagę))/,
  /(altyazı|izlediğiniz için teşekkür)/,
  /(редактор субтитров|субтитры (сделал|создавал|делал|подогнал)|спасибо за просмотр|продолжение следует)/,
  /(字幕|感謝觀看|感谢观看|谢谢观看|謝謝觀看|請不吝點贊|请不吝点赞|订阅|訂閱|明鏡|明镜)/,
  /(ご視聴ありがとう|ご覧いただき|チャンネル登録)/,
  /(시청해\s?주셔서 감사|구독과 좋아요|자막)/,
  /(ترجمة نانسي|اشتركوا في القناة|شكرا (على|لل)\s?(ال)?مشاهدة)/,
  /(देखने के लिए धन्यवाद|सब्सक्राइब)/,
  /(terima kasih (telah|sudah|kerana) (menonton)|cảm ơn (các bạn )?đã (theo dõi|xem))/,
];

// Ordinary short replies that are also favourite inventions. They are only
// doubted when the sound was barely there.
const FILLERS = new Set(
  "thank you|thanks|you|bye|bye bye|okay|ok|so|the end|merci|gracias|obrigado|obrigada|danke|vielen dank|grazie|dank je|tack|dziękuję|teşekkürler|teşekkür ederim|спасибо|谢谢|謝謝|ありがとうございました|감사합니다|شكرا|धन्यवाद|asante|terima kasih".split("|")
);

const POOR_LOGPROB = -0.7;
const UNSURE_LANGUAGE = 0.6;
const DENSE_SCRIPT = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/gu;

export function plainWords(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

// The same few words over and over is a model stuck in a loop, not a person.
export function isLoop(text) {
  const joined = plainWords(text).replace(/ /g, "");
  const match = /(.{2,60}?)\1{3,}/u.exec(joined);
  return Boolean(match && match[0].length >= 20 && match[0].length > joined.length * 0.5);
}

// More letters than anyone could say in the time there was a voice.
export function tooFast(text, voicedMs) {
  if (!voicedMs) return false;
  const letters = plainWords(text).replace(/[ \p{M}]/gu, "");
  const dense = (letters.match(DENSE_SCRIPT) || []).length;
  const seconds = voicedMs / 1000 + 0.4;
  return dense / 16 + (letters.length - dense) / 40 > seconds;
}

function dropReason(segment, { languageProbability, voicedMs }) {
  const words = plainWords(segment.text);
  if (!words) return "empty";
  const logprob = Number.isFinite(segment.avg_logprob) ? segment.avg_logprob : 0;
  const poor = logprob < POOR_LOGPROB || languageProbability < UNSURE_LANGUAGE;

  if (segment.no_speech_prob > 0.6 && logprob < POOR_LOGPROB) return "no speech";
  if (logprob < -0.95) return "unclear";
  // Neither the language nor the words are certain: this is how speech in a
  // misheard language, and noise, come back.
  if (logprob < POOR_LOGPROB && languageProbability < UNSURE_LANGUAGE) return "unclear";
  if (segment.compression_ratio > 2.4 || isLoop(segment.text)) return "loop";
  if ((poor || (voicedMs && voicedMs < 1200)) && CREDITS.some((pattern) => pattern.test(words))) return "invented";
  if ((poor || (voicedMs && voicedMs < 360)) && FILLERS.has(words)) return "invented";
  return "";
}

/**
 * Keeps what the model heard and drops what it invented. `result` is Whisper's
 * reply; `voicedMs` is how much voice the device measured in that audio.
 */
export function filterTranscript(result, { voicedMs = 0 } = {}) {
  const info = result?.transcription_info || {};
  const languageProbability = Number.isFinite(info.language_probability) ? info.language_probability : 1;
  const all = Array.isArray(result?.segments) ? result.segments : [];
  const segments = all.length ? all : result?.text ? [{ text: result.text }] : [];
  const dropped = [];
  const kept = [];

  for (const segment of segments) {
    const reason = info.duration_after_vad === 0 ? "no speech" : dropReason(segment, { languageProbability, voicedMs });
    if (reason) dropped.push({ text: String(segment.text || "").trim(), reason });
    else kept.push(segment);
  }

  let text = kept.map((segment) => segment.text).join("").replace(/\s+/g, " ").trim();
  if (text && (isLoop(text) || tooFast(text, voicedMs))) {
    dropped.push({ text, reason: isLoop(text) ? "loop" : "too fast" });
    text = "";
  }

  let weight = 0;
  let sum = 0;
  for (const segment of kept) {
    const size = String(segment.text || "").length;
    weight += size;
    sum += size * (Number.isFinite(segment.avg_logprob) ? segment.avg_logprob : 0);
  }
  return {
    text,
    dropped,
    confidence: text ? sum / Math.max(1, weight) : -Infinity,
    language: String(info.language || "").toLowerCase(),
    languageProbability,
  };
}

// A translation is about as long as what it translates. Far shorter lost words;
// far longer added some. Chinese, Japanese and Korean say more per character.
export function plausibleTranslation(original, translated) {
  const size = (value) => {
    const text = String(value || "").trim();
    return text.length + (text.match(DENSE_SCRIPT) || []).length * 2;
  };
  const before = size(original);
  const after = size(translated);
  if (!after) return false;
  return after <= before * 3 + 20 && after >= before * 0.3 - 5;
}
