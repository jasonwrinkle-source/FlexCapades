"use strict";
/* 2026-12-21 live bugs: (1) inference LLM raw-HTTP with empty key
   + model "default" -> silence; (2) ESCALATE hold never answered
   because transcript notes don't wake the flagship chat;
   (3) real TTS voices with robot fallback on quota. */
const test = require("node:test");
const assert = require("node:assert");
const { makeLlm, makeTts, llmConfig, ttsConfig } =
  require("../src/providers");
const { FacilitatorSession } = require("../src/session");

function fakeAgents(capture) {
  return { llm: { ChatContext: { empty: () => ({
    items: [],
    addMessage(m) { this.items.push(m); capture.messages = this.items; },
  }) } } };
}
test("inference LLM: default model mapped, SDK chat used", async () => {
  const env = { CAPADES_LLM_PROVIDER: "livekit-inference",
    CAPADES_LLM_MODEL: "default" };
  assert.equal(llmConfig(env).model, "openai/gpt-4.1-mini");
  const capture = {};
  const llm = makeLlm(env, {
    agents: fakeAgents(capture),
    createLlm: () => ({ chat: ({ chatCtx }) => {
      capture.ctx = chatCtx;
      return (async function* () {
        yield { delta: { content: "Hello " } };
        yield { delta: { content: "room." } };
      })();
    } }),
  });
  const out = await llm({ system: "sys", speaker: "Jason",
    text: "hi", transcript: [{ who: "Jason", text: "hi" }] });
  assert.equal(out, "Hello room.");
  assert.equal(capture.messages[0].role, "system");
  assert.match(capture.messages.at(-1).content, /Jason: hi/);
});
test("inference LLM quota -> llm_credits_exhausted", async () => {
  const llm = makeLlm({ CAPADES_LLM_PROVIDER: "livekit-inference" }, {
    agents: fakeAgents({}),
    createLlm: () => ({ chat: () => (async function* () {
      throw new Error("429 quota exceeded");
    })() }),
  });
  await assert.rejects(
    llm({ system: "s", speaker: "a", text: "t", transcript: [] }),
    /llm_credits_exhausted/);
});
test("inference TTS: two voices, wav out", async () => {
  const seen = [];
  const tts = makeTts({ CAPADES_TTS_PROVIDER: "livekit-inference" }, {
    createTts: (env, voice) => ({ stream: () => {
      let text = "";
      const gen = (async function* () {
        seen.push(voice + ":" + text);
        yield { frame: { data: new Int16Array([100, -100, 200]),
          sampleRate: 16000, channels: 1 } };
      })();
      gen.pushText = (t) => { text = t; };
      gen.flush = () => {}; gen.endInput = () => {};
      return gen;
    } }),
    localTts: async () => Buffer.from("robot"),
  });
  assert.equal(ttsConfig({}).voices.facilitator, "Selene");
  assert.equal(ttsConfig({}).voices.steward, "Ashley");
  const a = await tts("reply", { voice: "facilitator" });
  const b = await tts("announce", { voice: "steward" });
  assert.deepEqual(seen, ["Selene:reply", "Ashley:announce"]);
  assert.equal(a.toString("ascii", 0, 4), "RIFF");
  assert.equal(b.toString("ascii", 0, 4), "RIFF");
  assert.equal(tts.stats.inference, 2);
});
test("inference TTS quota -> robot fallback, never text", async () => {
  const tts = makeTts({ CAPADES_TTS_PROVIDER: "livekit-inference" }, {
    createTts: () => ({ stream: () => {
      const gen = (async function* () {
        throw new Error("429 insufficient credits");
      })();
      gen.pushText = () => {}; gen.flush = () => {};
      gen.endInput = () => {};
      return gen;
    } }),
    localTts: async (text) => Buffer.from("robot:" + text),
  });
  const wav = await tts("still speaking", { voice: "facilitator" });
  assert.equal(wav.toString(), "robot:still speaking");
  assert.equal(tts.stats.fallback, 1);
  assert.match(tts.stats.lastFallbackReason, /tts_credits_exhausted/);
});
function session(llm, caps = {}) {
  const spoken = [];
  const s = new FacilitatorSession({ room: "r1", scope: "whole",
    skin: "vanilla", mcp: null,
    stt: async () => "what do you think?",
    llm, tts: async (text, opts) => {
      spoken.push((opts && opts.voice) + ":" + text);
      return Buffer.from("wav"); },
    caps: { escalationTimeoutMs: 20, ...caps } });
  s.speak = async () => {};
  s.announceHeard = true; s.announced = true;
  s.joinSeat({ id: "seat-1" });
  return { s, spoken };
}
const seat = { id: "seat-1", voiceRoom: "capades-r1-whole",
  consentGranted: true };
test("autonomous room reply: facilitator voice, distinct from steward",
  async () => {
    const { s, spoken } = session(async () => "I think we explore it.");
    const r = await s.turn(Buffer.from("x"), seat);
    assert.equal(r.speechText, "I think we explore it.");
    assert.deepEqual(spoken, ["facilitator:I think we explore it."]);
  });
test("escalation timeout: actor answers itself, no text press",
  async () => {
    let calls = 0;
    const { s, spoken } = session(async () => {
      calls += 1;
      return calls === 1 ? "[[ESCALATE]]" : "Here is my own answer.";
    });
    const r = await s.turn(Buffer.from("x"), seat);
    assert.equal(r.escalated, true);
    await new Promise((res) => setTimeout(res, 60));
    assert.equal(calls, 2);
    assert.ok(spoken.some((x) =>
      x === "facilitator:Here is my own answer."));
    assert.equal(s.pendingEscalation, null);
  });
test("verbatim in time cancels fallback", async () => {
  let calls = 0;
  const { s, spoken } = session(async () => {
    calls += 1; return "[[ESCALATE]]";
  }, { escalationTimeoutMs: 30 });
  await s.turn(Buffer.from("x"), seat);
  await s.speakVerbatim({ id: "v1", text: "Director line." });
  await new Promise((res) => setTimeout(res, 60));
  assert.equal(calls, 1);
  assert.ok(spoken.includes("facilitator:Director line."));
});
test("housekeeping announce uses steward voice", async () => {
  const { s, spoken } = session(async () => "x");
  s.announceHeard = false;
  await s.announceSpoken();
  assert.match(spoken[0], /^steward:/);
});

test("room prompt: discuss topic, not moderation only", () => {
  const { s } = session(async () => "x");
  const prompt = s.systemPrompt();
  assert.match(prompt, /Discuss the topic itself, substantively/);
  assert.match(prompt, /not a moderation-only announcer/);
  assert.match(prompt, /Never substitute generic moderation/);
  assert.doesNotMatch(prompt, /conductor, not conversationalist/);
  s.topicContext = "Current topic: Lifepath";
  assert.match(s.systemPrompt(), /Lifepath/);
});

test("stale British steward env migrates to warm Ashley", () => {
  assert.equal(ttsConfig({
    CAPADES_TTS_VOICE_STEWARD: "Victoria" }).voices.steward,
    "Ashley");
});
test("first sentence streams to TTS before LLM finishes",
  async () => {
    const { s, spoken } = session(async (args) => {
      args.onDelta("First sentence here, spoken early. ");
      assert.deepEqual(spoken,
        ["facilitator:First sentence here, spoken early."]);
      args.onDelta("Second sentence follows after.");
      return "First sentence here, spoken early. " +
        "Second sentence follows after.";
    });
    const r = await s.turn(Buffer.from("x"), seat);
    assert.match(r.speechText, /Second sentence/);
    assert.deepEqual(spoken, [
      "facilitator:First sentence here, spoken early.",
      "facilitator:Second sentence follows after."]);
  });
