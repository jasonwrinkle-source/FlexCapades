"use strict";
const assert = require("node:assert");
const { FacilitatorSession } = require("../src/session");
const { cleanStewardModel, STEWARD_INFERENCE_MODELS } =
  require("../src/providers");
(async () => {
  assert.ok(STEWARD_INFERENCE_MODELS
    .includes("openai/gpt-5-mini"));
  assert.equal(cleanStewardModel("openai/gpt-5"),
    "openai/gpt-5");
  assert.equal(cleanStewardModel("bad model!"), "");
  const models = [];
  const s = new FacilitatorSession({ room: "RM", scope: "whole",
    skin: "quest", mcp: { call: async () => ({ ok: true }) },
    llm: async (a) => { models.push(a.model);
      return "On trust, the tension is real. Who starts?"; },
    tts: async (t) => Buffer.from(t), speak: async () => {} });
  s.announceHeard = true;
  const silent = await s.typedTurn("steward_model:openai/gpt-5",
    { id: "seat-host" }, { audience: "steward_model",
      id: "m1", stewardModel: "openai/gpt-5" });
  assert.equal(silent.relayed, false);
  assert.equal(silent.answerText, null);
  assert.equal(s.stewardModel, "openai/gpt-5");
  await s.typedTurn("Begin now.", { id: "seat-host" },
    { audience: "start_cue", id: "cue-m",
      stewardModel: "openai/gpt-5-mini" });
  assert.equal(models[0], "openai/gpt-5-mini",
    "cue model reaches llm");
  s.setStewardModel("bad model!");
  assert.equal(s.stewardModel, "", "invalid clears to default");
  /* BYOK broker round-trip: worker asks host, host returns text */
  const reqs = [];
  s.onByokRequest = (r) => reqs.push(r);
  s.setStewardModel("byok:anthropic:claude-sonnet-5-5");
  assert.equal(s.stewardModel, "byok:anthropic:claude-sonnet-5-5");
  const pending = s.llm({ model: s.stewardModel,
    system: "sys", speaker: "Jason", text: "hello?",
    transcript: [], maxTokens: 100 });
  assert.equal(reqs.length, 1);
  const payload = JSON.parse(reqs[0].payload);
  assert.equal(payload.provider, "anthropic");
  assert.equal(payload.model, "claude-sonnet-5-5");
  const res = await s.typedTurn("Broker brain reply.",
    { id: "seat-host" }, { audience: "byok_llm_result",
      id: reqs[0].id });
  assert.equal(res.resolved, true);
  assert.equal(await pending, "Broker brain reply.");
  const bad = s.llm({ model: s.stewardModel, system: "s",
    speaker: "J", text: "x", transcript: [] });
  await s.typedTurn("byok_error:no_anthropic_key_in_broker",
    { id: "seat-host" }, { audience: "byok_llm_result",
      id: reqs[1].id });
  await assert.rejects(bad, /no_anthropic_key_in_broker/);
  /* BYOK deadlock regression: applyUpdate must return while a
     BYOK typed turn waits on the host, so the next poll can
     deliver byok_llm_result (was byok_host_timeout always). */
  const { WorkerManager } = require("../src/worker.js");
  const m = new WorkerManager({ env: {}, log: () => {} });
  const reqs2 = [];
  s.onByokRequest = (r) => reqs2.push(r);
  s.announceHeard = true;
  m.sessions.set("RM:whole", { session: s,
    adapter: { handleResult: async () => {},
      disconnect: async () => {} },
    startedAt: Date.now(), assignment: {}, seatMeta: {} });
  const upd = await Promise.race([
    m.applyUpdate({ room: "RM", scope: "whole",
      session_id: "sess1",
      typed_asks: [{ id: "ask-byok", seat_id: "host",
        audience: "group", text: "What matters here?",
        steward_model: "byok:anthropic:claude-sonnet-5-5" }] }),
    new Promise((_, rej) => setTimeout(
      () => rej(new Error("applyUpdate blocked on BYOK")), 2000))]);
  assert.equal(upd.ok, true, "poll returns while BYOK pending");
  assert.equal(reqs2.length, 1, "host request issued");
  await m.applyUpdate({ room: "RM", scope: "whole",
    session_id: "sess1",
    typed_asks: [{ id: reqs2[0].id, seat_id: "host",
      audience: "byok_llm_result",
      text: "Broker answer lands." }] });
  await new Promise((r) => setTimeout(r, 50));
  assert.ok(m.pendingTypedAnswers.some((e) =>
    e.id === "ask-byok" &&
    /Broker answer lands/.test(e.answerText)),
    "background BYOK answer queued for post-back");
  console.log("steward-model ok");
})().catch((e) => { console.error(e); process.exit(1); });
