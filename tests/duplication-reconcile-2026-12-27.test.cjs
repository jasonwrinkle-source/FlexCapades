/* Duplication reconcile (Jason, 2026-12-27): Clawdia's
   carryover/session-artifact extensions vs YoBiche's
   structured record / invitations / recent rooms.
   Audit verdict pinned here: one canonical record.
   Close-out (hence carryover packet) reads structured
   record + flow ledger, deduped; done/answered close. */
const path = require("path");
const root = path.join(__dirname, "..");
const conv = require(path.join(root,
  "app/js/modules/10j-convergence.js"));
let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}
const s = {
  flowCommitments: [{ text: "Draft the rota." }],
  flowQuestions: [{ text: "Who covers holidays?",
    status: "open" }],
  structuredRecord: [
    { kind: "commitment", text: "draft  the rota.",
      status: "open" },
    { kind: "commitment", text: "Call the venue.",
      status: "open" },
    { kind: "commitment", text: "Old promise.",
      status: "done" },
    { kind: "question", text: "Who covers holidays?",
      status: "parked" },
    { kind: "question", text: "What about parking?",
      status: "open" },
    { kind: "question", text: "Settled thing?",
      status: "answered" },
    { kind: "fork", text: "Chose the hall.",
      status: "open" },
    { kind: "correction", text: "Not Tuesday.",
      status: "open" }]
};
const co = conv.closeOutData(s, { changedMinds: [] });
pin("structured commitment reaches close-out/carryover",
  co.commitments.includes("Call the venue."));
pin("same commitment in both stores counted once",
  co.commitments.filter((t) =>
    /draft the rota/i.test(t)).length === 1);
pin("done structured commitment does not carry",
  !co.commitments.includes("Old promise."));
pin("structured question reaches parked",
  co.parked.includes("What about parking?"));
pin("same question in both stores counted once",
  co.parked.filter((t) =>
    t === "Who covers holidays?").length === 1);
pin("answered structured question does not carry",
  !co.parked.includes("Settled thing?"));
pin("forks/corrections stay record-only, not carryover",
  !co.commitments.join(" ").includes("hall")
  && !co.parked.join(" ").includes("Tuesday"));

if (failures) { console.error(failures + " failures");
  process.exit(1); }
console.log("duplication-reconcile: all pass");
