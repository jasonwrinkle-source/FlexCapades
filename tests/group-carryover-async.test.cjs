/* Slice D pins: carryover packet + async continuation.
   Runs the pure JS module; PHP is static-pinned (php -l and
   live proof are deferred validation). */
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const C = require(path.join(root,
  "app/js/modules/10h7-group-carryover.js"));
const php = fs.readFileSync(path.join(root,
  "site-tree/public_html/mcp-server/carryover.php"), "utf8");
let failures = 0;
function pin(name, cond) {
  if (!cond) { failures++; console.error("FAIL", name); }
  else console.log("ok", name);
}
function throws(name, fn, code) {
  try { fn(); pin(name, false); }
  catch (e) { pin(name, e.code === code); }
}
const NOW = 1766000000000;
function packet(extra) {
  return C.createPacket(Object.assign({
    packet_id: "p1", room_code: "ROOM1", skin: "polis",
    participants: ["ana", "bo"], now: NOW,
    receipt_topics: [
      { skin: "polis", topic_id: "x1", rating: 5 },
      { skin: "polis", topic_id: "x1" },
      { skin: "polis", topic_id: "x2" }],
    items: [
      { id: "c1", kind: "commitment", author_seat: "ana",
        approved_by: ["ana"], text: "Ana drafts the rota." },
      { id: "q1", kind: "question", author_seat: "bo",
        approved_by: ["bo"], text: "Who covers holidays?",
        topic_id: "x1" },
      { id: "a1", kind: "agreement", author_seat: "ana",
        parties: ["ana", "bo"], approved_by: ["ana", "bo"],
        text: "Review monthly." },
      { id: "m1", kind: "changed_mind", author_seat: "bo",
        approved_by: ["bo"],
        text: "Bo now favours the rota." }]
  }, extra || {}));
}

const p = packet();
pin("four kinds carried", C.visibleItems(p, NOW).length === 4);
pin("receipt topics referenced+deduped, no rating copied",
  p.receipt_topics.length === 2
  && !("rating" in p.receipt_topics[0]));
pin("default expiry 14d",
  p.expires_at - NOW === 14 * 86400000);
throws("ttl cap", () => packet({ ttl_days: 31 }),
  "ttl_out_of_range");
throws("raw transcript rejected", () => packet({
  items: [{ kind: "commitment", author_seat: "ana",
    approved_by: ["ana"], text: "x",
    transcript: "everything said" }] }),
  "forbidden_field:transcript");
throws("emotion inference rejected", () => packet({
  items: [{ kind: "changed_mind", author_seat: "ana",
    approved_by: ["ana"], text: "x", emotion: "angry" }] }),
  "forbidden_field:emotion");
throws("unapproved item rejected", () => packet({
  items: [{ kind: "commitment", author_seat: "ana",
    approved_by: ["bo"], text: "x" }] }),
  "not_author_approved");
throws("agreement needs all parties", () => packet({
  items: [{ kind: "agreement", author_seat: "ana",
    parties: ["ana", "bo"], approved_by: ["ana"],
    text: "x" }] }), "agreement_not_all_approved");

const brief = C.continuationBrief(p, NOW);
pin("brief dissuades repeat + names parked",
  brief.lines[0].includes("do not re-tread")
  && brief.lines.some((l) => l.includes("Parked questions"))
  && brief.lines.some((l) => l.includes("no inferred emotion")));
pin("expired packet brief empty",
  C.continuationBrief(p, p.expires_at).expired === true);
pin("expired visible items none",
  C.visibleItems(p, p.expires_at).length === 0);

const p2 = packet();
C.revokeItem(p2, "c1", "ana");
pin("author revoke removes from shared view",
  !C.visibleItems(p2, NOW).some((i) => i.id === "c1"));
throws("stranger cannot revoke",
  () => C.revokeItem(packet(), "c1", "bo"),
  "only_author_or_approver_revokes");

const p3 = packet();
const t3 = C.createThread(p3);
const post = C.postAnswer(p3, t3, { seat: "ana",
  question_id: "q1", text: "I can, in July.", now: NOW + 1000 });
pin("async answer parks->answered",
  post.question_id === "q1"
  && p3.items.find((i) => i.id === "q1").outcome === "answered");
pin("visible posts", C.visiblePosts(p3, t3, NOW).length === 1);
const rep = C.reportOutcome(p3, t3, { seat: "bo",
  post_id: post.id, reason: "needs review", now: NOW + 2000 });
pin("report hides post, pending review",
  rep.status === "pending_review"
  && C.visiblePosts(p3, t3, NOW).length === 0);

const p4 = packet();
const t4 = C.createThread(p4);
C.blockSeat(t4, "bo", "ana");
throws("blocked seat cannot answer blocker",
  () => C.postAnswer(p4, t4, { seat: "ana",
    question_id: "q1", text: "hi", now: NOW }),
  "posting_not_available");
throws("expired packet refuses answers",
  () => C.postAnswer(p4, t4, { seat: "bo",
    question_id: "q1", text: "hi", now: p4.expires_at }),
  "packet_expired");
throws("non-participant refused",
  () => C.postAnswer(p4, t4, { seat: "cy",
    question_id: "q1", text: "hi", now: NOW }),
  "not_participant");

const pending = C.pendingState(
  { status: "open", expires_at: NOW + 3600000,
    host_present: false }, packet(), C.createThread(packet()),
  NOW);
pin("host leaves: async open, parked counted",
  pending.state === "host_absent_async_open"
  && pending.async_open === true
  && pending.parked_questions === 1);
pin("room closed, packet live: still async open",
  C.pendingState({ status: "closed", host_present: false },
    packet(), null, NOW).async_open === true);
pin("packet expired: async closed plainly",
  C.pendingState(null, packet(), null,
    NOW + 15 * 86400000).state
    === "packet_expired_or_revoked");

pin("php mirror: forbidden + approval + pending pins",
  php.includes("CAP_CARRYOVER_FORBIDDEN")
  && php.includes("agreement_not_all_approved")
  && php.includes("host_absent_async_open")
  && php.includes("posting_not_available")
  && php.includes("never") && php.includes("transcript"));
pin("glue: whole-room refusal + invalid body refusal",
  php.includes("carryover_forbidden")
  && php.includes("whole-room; they wait for reconvene")
  && php.includes("invalid_carryover")
  && php.includes("host_carryover needs"));
pin("glue: caller now unset, packet_id server-set",
  php.includes("unset($raw['now'])")
  && php.includes("$raw['packet_id'] = 'pkt-'")
  && php.includes("random_bytes(8)"));
pin("glue: room_code/skin server-stamped, state withheld",
  php.includes("$raw['room_code'] = $room['room_code']")
  && php.includes("$raw['skin'] = $room['skin']")
  && php.includes("cap_carryover_visible_items($packet, $now)"));
pin("glue: answer dedupe + no-packet refusal",
  php.includes("no_carryover_packet")
  && php.includes("'deduped' => true"));
if (failures) { console.error(failures + " failures"); process.exit(1); }
console.log("group-carryover-async: PASS");
