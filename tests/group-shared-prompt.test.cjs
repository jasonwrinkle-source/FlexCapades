"use strict";
const assert = require("node:assert");
const room = require("../app/js/modules/10h-sentinel-room.js");
const group = { audience: "group", scope: "agenda", veiled: false, seq: 2, detailFields: [] };
function session(members) {
  return { me: "host", info: { sharing: { maxAudience: "group" } }, agenda: { topicIds: ["t1", "t2"] }, members };
}
const members = {
  host: { admitted: true, name: "Host", share: group, ratings: { t1: { advocacy: { self: 40 } } } },
  bob: { admitted: true, name: "Bob", share: group, ratings: { t1: { advocacy: { self: -25 }, receptivity: { self: 70 } }, t2: { give: 55, receive: -10 } } },
  carol: { admitted: true, name: "Carol", share: { audience: "host", scope: "all", veiled: false, seq: 2 }, ratings: { t1: { advocacy: { self: 99 } } } },
  dan: { admitted: true, name: "Dan", veil: true, share: group, ratings: { t1: { advocacy: { self: 88 } } } },
};
let text = room.groupSharedRatingsPromptText(session(members), ["t1", "t2"]);
assert.match(text, /Bob: t1 .*=-25.*=70/, "group opt-in ratings included, flanks separate");
assert.match(text, /t2 .*Give=55.*Receive=-10/, "give/receive preserved");
assert.match(text, /Carol \(host & facilitator only[^)]*\): t1 .*99/, "host-audience reaches facilitator, labelled never-disclose");
assert.ok(!text.includes("Dan") && !text.includes("88"), "Veiled excluded");
// Revocation: Carol revokes host-audience to private — drops out.
members.carol.share = { audience: "private", scope: "all", veiled: false, seq: 3 };
text = room.groupSharedRatingsPromptText(session(members), ["t1", "t2"]);
assert.ok(!text.includes("Carol") && !text.includes("99"), "host-audience revocation honored");
// Revocation: Bob revokes to private — next export drops him.
members.bob.share = { audience: "private", scope: "agenda", veiled: false, seq: 3 };
text = room.groupSharedRatingsPromptText(session(members), ["t1", "t2"]);
assert.ok(!text.includes("Bob"), "revocation honored in subsequent export");
console.log("group-shared-prompt: PASS");
