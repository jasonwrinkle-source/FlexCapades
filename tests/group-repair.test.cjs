/* Group repair protocol pins + pure logic (2026-12-21).
   Slice C: tension/private-help trigger, private options with
   no naming, no emotion inference. */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const src = read("app/js/modules/10i1-group-repair.js");
const doc = read("docs/collaboration/GROUP-REPAIR.md");
const R = require(path.join(root,
  "app/js/modules/10i1-group-repair.js"));

let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}
const T0 = 1000000;

/* --- triggers: explicit only, never inferred --- */
pin("explicit triggers offered",
  R.TRIGGERS.join(",") ===
    "tension,private-help,facilitator-offer");
for (const bad of ["pulse", "pulse-low", "heat", "silence",
    "quiet", "ratings", "voice", "sentiment", "pace",
    "engagement", "inferred", "detected"]) {
  const r = R.offerRepair(R.createRepairState(),
    { trigger: bad }, T0);
  pin("inferred trigger refused: " + bad,
    !r.ok && r.error === "inferred-trigger");
}
pin("unknown trigger refused",
  !R.offerRepair(R.createRepairState(),
    { trigger: "vibes" }, T0).ok);
for (const good of R.TRIGGERS) {
  pin("trigger accepted: " + good,
    R.offerRepair(R.createRepairState(),
      { trigger: good }, T0).ok);
}

/* --- privacy: identity/text dropped, never stored --- */
{
  const r = R.offerRepair(R.createRepairState(),
    { trigger: "tension", seatId: "seat-7", name: "Jo",
      text: "Jo is upset with Sam", emotion: "angry" }, T0);
  const blob = JSON.stringify(r.state);
  pin("triggerer identity never enters state",
    r.ok && !blob.includes("seat-7") && !blob.includes("Jo")
    && !blob.includes("upset") && !blob.includes("angry"));
  pin("state has no seat/name/text fields",
    !("seatId" in r.state) && !("name" in r.state)
    && !("text" in r.state));
}

/* --- private options: all six steps, no naming --- */
{
  const opts = R.privateOptions();
  pin("six private options",
    opts.map((o) => o.id).join(",") ===
    "pause,restate-confirm,mediated-turn,apology-amends," +
    "boundary-reset,park");
  const html = R.privateOptionsHtml();
  pin("options panel private + unnamed copy",
    html.includes("data-group-repair-panel")
    && html.includes("just for you")
    && html.includes("no name attached")
    && html.includes("data-group-repair-let-go"));
  for (const o of opts) {
    pin("option button: " + o.id,
      html.includes('data-group-repair-step="' + o.id + '"'));
  }
}

/* --- offer lifecycle: cooldown, expiry, let-go --- */
{
  let s = R.offerRepair(R.createRepairState(),
    { trigger: "private-help" }, T0).state;
  pin("second offer while open refused",
    R.offerRepair(s, { trigger: "tension" }, T0 + 1).error ===
      "repair-already-open");
  const late = R.chooseStep(s, "pause", {},
    T0 + R.OFFER_TTL_MS + 1);
  pin("expired offer cannot choose",
    !late.ok && late.error === "offer-expired"
    && late.state.phase === "idle");
  s = R.letGo(s).state;
  pin("let-go closes with outcome",
    s.phase === "closed" && s.outcome === "let-go");
  pin("cooldown after an offer",
    R.offerRepair(s, { trigger: "tension" }, T0 + 1000)
      .error === "cooldown");
  pin("offer allowed after cooldown",
    R.offerRepair(s, { trigger: "tension" },
      T0 + R.OFFER_COOLDOWN_MS + 1).ok);
}

/* --- pause --- */
{
  let s = R.offerRepair(R.createRepairState(),
    { trigger: "tension" }, T0).state;
  const c = R.chooseStep(s, "pause", {}, T0 + 1);
  pin("pause announcement generic, no naming",
    c.ok && c.publicText.includes("pausing")
    && !/someone|asked|requested|upset|angry|tense/i
      .test(c.publicText));
  s = R.advanceRepair(c.state, "resume").state;
  pin("pause resume resolves",
    s.phase === "closed" && s.outcome === "resolved");
}

/* --- restate-confirm: no rebuttal before confirm --- */
{
  let s = R.chooseStep(
    R.offerRepair(R.createRepairState(),
      { trigger: "private-help" }, T0).state,
    "restate-confirm", {}, T0 + 1).state;
  pin("rebuttal blocked before restatement",
    s.stepState.rebuttalAllowed === false
    && !R.advanceRepair(s, "complete").ok);
  pin("confirm before restate refused",
    !R.advanceRepair(s, "confirmed").ok);
  s = R.advanceRepair(s, "restated").state;
  pin("rebuttal still blocked awaiting confirmation",
    s.stepState.rebuttalAllowed === false);
  s = R.advanceRepair(s, "corrected").state;
  pin("correction opens rebuttal",
    s.stepState.rebuttalAllowed === true);
  s = R.advanceRepair(s, "complete").state;
  pin("restate-confirm completes resolved",
    s.outcome === "resolved");
  let d = R.chooseStep(
    R.offerRepair(R.createRepairState(),
      { trigger: "tension" }, T0).state,
    "restate-confirm", {}, T0 + 1).state;
  d = R.advanceRepair(d, "declined").state;
  pin("declining restatement is complete",
    d.stepState.rebuttalAllowed === true
    && R.advanceRepair(d, "complete").ok);
}

/* --- mediated turns --- */
{
  let s = R.chooseStep(
    R.offerRepair(R.createRepairState(),
      { trigger: "facilitator-offer" }, T0).state,
    "mediated-turn", {}, T0 + 1).state;
  s = R.advanceRepair(s, "turn-done").state;
  s = R.advanceRepair(s, "turn-done").state;
  pin("turns counted, no speaker stored",
    s.stepState.turnsTaken === 2
    && !JSON.stringify(s).includes("speaker"));
  s = R.advanceRepair(s, "finish").state;
  pin("mediated turns finish resolved",
    s.outcome === "resolved");
}

/* --- apology/amends: invited, never compelled --- */
{
  let s = R.chooseStep(
    R.offerRepair(R.createRepairState(),
      { trigger: "private-help" }, T0).state,
    "apology-amends", {}, T0 + 1).state;
  pin("apology copy requires nothing",
    R.publicAnnouncement(s).includes("Nothing is required"));
  pin("complete with no apology is allowed",
    R.advanceRepair(s, "complete").ok);
  s = R.advanceRepair(s, "apology-given").state;
  s = R.advanceRepair(s, "amends-offered").state;
  s = R.advanceRepair(s, "response-deferred").state;
  pin("apology/amends/response tracked as acts only",
    s.stepState.apology === "given"
    && s.stepState.amends === "offered"
    && s.stepState.response === "deferred");
  s = R.advanceRepair(s, "complete").state;
  pin("apology-amends completes", s.outcome === "resolved");
}

/* --- boundary reset --- */
{
  let s = R.chooseStep(
    R.offerRepair(R.createRepairState(),
      { trigger: "tension" }, T0).state,
    "boundary-reset", {}, T0 + 1).state;
  pin("boundary items topic/pace/sharing/limits",
    R.BOUNDARY_ITEMS.join(",") === "topic,pace,sharing,limits");
  s = R.advanceRepair(s, "check-pace").state;
  pin("boundary item checked", s.stepState.items.pace === true);
  pin("unknown boundary item refused",
    !R.advanceRepair(s, "check-mood").ok);
  s = R.advanceRepair(s, "confirm").state;
  pin("boundary reset confirms resolved",
    s.outcome === "resolved");
}

/* --- park: owner + revisit or refused --- */
{
  const offered = R.offerRepair(R.createRepairState(),
    { trigger: "private-help" }, T0).state;
  pin("park without owner refused",
    R.chooseStep(offered, "park", { revisit: "after break" },
      T0 + 1).error === "park-needs-owner-and-revisit");
  pin("park without revisit refused",
    R.chooseStep(offered, "park", { owner: "host" },
      T0 + 1).error === "park-needs-owner-and-revisit");
  const c = R.chooseStep(offered, "park",
    { owner: "host", revisit: "after the break" }, T0 + 1);
  pin("park announcement names owner + revisit only",
    c.ok && c.publicText.includes("Owner: host")
    && c.publicText.includes("after the break")
    && c.publicText.includes("not dropped") === false
    && c.publicText.includes("parking"));
  const s = R.advanceRepair(c.state, "parked").state;
  pin("park closes as parked, owner kept",
    s.outcome === "parked" && s.parked.owner === "host");
}

/* --- facilitator cue + aggregate: counts/step only --- */
{
  const s = R.chooseStep(
    R.offerRepair(R.createRepairState(),
      { trigger: "tension", name: "Jo" }, T0).state,
    "mediated-turn", {}, T0 + 1).state;
  const cue = R.facilitatorCue(s);
  pin("cue carries step + guidance, no triggerer",
    cue.step === "mediated-turn" && !!cue.guidance
    && !JSON.stringify(cue).includes("Jo")
    && !("trigger" in cue));
  const agg = R.repairAggregate(
    R.advanceRepair(s, "finish").state);
  pin("aggregate counts only",
    agg.offers === 1 && agg.steps["mediated-turn"] === 1
    && agg.outcomes.resolved === 1);
}

/* --- copy pins: no emotion attribution anywhere public --- */
{
  const publics = R.STEPS.map((s) => s.publicText).join(" ");
  pin("public copy attributes no emotion",
    !/upset|angry|hurt|offended|tense|frustrated/i
      .test(publics));
  pin("module states no-emotion-inference rule",
    src.includes("NO EMOTION INFERENCE")
    && src.includes("never names who triggered"));
  pin("doc covers wiring contract + deferred validation",
    doc.includes("10h-sentinel-room")
    && doc.includes("YoBiche")
    && doc.includes("not merged, not deployed"));
}

if (failures) {
  console.error(failures + " failure(s)");
  process.exit(1);
}
console.log("group-repair: all pins pass");
