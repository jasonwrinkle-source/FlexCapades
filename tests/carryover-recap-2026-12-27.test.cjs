/* Carryover recap wiring (Jason, 2026-12-27): packet keyed
   by exact people set, resurfaces in Sage's opening prompt
   only for that same group. Privacy: subset, newcomer,
   expired, and revoked all get silence. */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const C = require(path.join(root,
  "app/js/modules/10h7-group-carryover.js"));
let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}
const NOW = 1766000000000;
const packet = C.createPacket({
  room_code: "ROOM1", participants: ["Jason", "Shel"],
  people_ids: ["uuid-shel", "uuid-jason"], now: NOW,
  items: [
    { id: "q1", kind: "question", author_seat: "Jason",
      approved_by: ["Jason"], parties: ["Jason", "Shel"],
      text: "Who covers holidays?" },
    { id: "c1", kind: "commitment", author_seat: "Jason",
      approved_by: ["Jason"], parties: ["Jason", "Shel"],
      text: "Draft the rota." }] });

pin("people key order-free",
  packet.people_key === "uuid-jason|uuid-shel");
pin("same people, any order: recap lines",
  C.recapLines(packet, ["uuid-shel", "uuid-jason"], NOW)
    .some((l) => l.includes("Who covers holidays?")));
pin("subset gets silence",
  C.recapLines(packet, ["uuid-jason"], NOW).length === 0);
pin("newcomer gets silence",
  C.recapLines(packet,
    ["uuid-jason", "uuid-shel", "uuid-new"], NOW).length === 0);
pin("different people get silence",
  C.recapLines(packet, ["uuid-a", "uuid-b"], NOW).length === 0);
pin("expired gets silence",
  C.recapLines(packet, ["uuid-jason", "uuid-shel"],
    packet.expires_at).length === 0);
const revoked = JSON.parse(JSON.stringify(packet));
C.revokePacket(revoked, "Jason");
pin("revoked gets silence",
  C.recapLines(revoked, ["uuid-jason", "uuid-shel"], NOW)
    .length === 0);
pin("legacy packet without people_key gets silence",
  C.recapLines({ ...packet, people_key: "" },
    ["uuid-jason", "uuid-shel"], NOW).length === 0);

const conv = fs.readFileSync(path.join(root,
  "app/js/modules/10j-convergence.js"), "utf8");
pin("index keyed by people, not room code",
  conv.includes("sx_carryover_by_people_v1")
  && conv.includes("saveCarryoverPacket(st.carryover)"));
pin("veiled and console seats never keyed",
  conv.includes("m.veil || m.consoleOnly"));
pin("save builds a real packet with people ids",
  conv.includes("people_ids: people.map"));
const binding = fs.readFileSync(path.join(root,
  "app/js/modules/10h43-sentinel-mcp-binding.js"), "utf8");
pin("recap rides Sage prompt, whole-room only",
  binding.includes("carryoverRecapText(s)")
  && binding.includes("!subgroup"));

if (failures) { console.error(failures + " failures");
  process.exit(1); }
console.log("carryover-recap: all pass");
