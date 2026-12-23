/* Room preregistration + Stager + identity clarity (2026-12-17).
   Run: node tests/preregistration.test.cjs */
"use strict";
const assert = require("node:assert");
const { roomSource } = require("./helpers/family-source.cjs");
const fs = require("node:fs");
const room = require("../app/js/modules/10h-sentinel-room.js");

const U1 = "11111111-1111-4111-8111-111111111111";
const U2 = "22222222-2222-4222-8222-222222222222";

// Normalize: dedupe by profile ID (never merge), placeholder kept,
// bogus UUID dropped to no-ID, sharing defaults private.
const entries = room.normalizePreregistered([
  { entryId: "e-alex", name: "Alex", profileUuid: U1, profileLocalId: "p1", source: "existing", sharingScope: "group" },
  { entryId: "e-alex2", name: "Alex Again", profileUuid: U1, profileLocalId: "p9", source: "existing" },
  { entryId: "e-bea", name: "Bea", profileUuid: "not-a-uuid", source: "placeholder" },
  { entryId: "e-cy", name: "Cy", profileUuid: U2, profileLocalId: "p2", source: "existing" },
  { name: "   " },
]);
assert.strictEqual(entries.length, 3, "duplicate profile ID dropped, not merged");
assert.strictEqual(entries[1].profileUuid, null);
assert.strictEqual(entries[2].sharingScope, "private", "private by default");

// Public expected group carries name + profile ID only.
const pub = room.publicExpectedGroup(entries);
assert.deepStrictEqual(Object.keys(pub[0]).sort(), ["entryId", "name", "profileUuid", "source"]);
assert.ok(!JSON.stringify(pub).includes("p1"), "host-local profile id never rides to guests");
// localOnly listed-profile entries: contribute topics, never public;
// exact profile ID from the owner's phone unifies (bound), name alone never.
const localEntries = room.normalizePreregistered([
  { entryId: "listed-alex", name: "Alex", profileUuid: U1, profileLocalId: "p1",
    source: "existing", sharingScope: "group", localOnly: true },
]);
assert.strictEqual(localEntries[0].localOnly, true);
assert.deepStrictEqual(room.publicExpectedGroup(localEntries), [],
  "localOnly profiles never ride to guests as expected seats");
assert.strictEqual(room.matchPreregistration(localEntries,
  { profileUuid: U1, name: "Alex", authority: "enrolled" }).status, "bound",
  "enrolled device presenting the ID unifies with host-loaded copy");
assert.strictEqual(room.matchPreregistration(localEntries,
  { profileUuid: U1, name: "Alex" }).status, "match-unconfirmed",
  "profile ID alone is not authority (2026-12-19)");
assert.strictEqual(room.preregisteredRosterText(localEntries, {}), "");

// Contributed topics: group-shared + Veil-allowed + rated only.
// Private profile (Cy) and placeholder (Bea) contribute nothing;
// Veiled topic t-veiled excluded even though rated.
const bridge = {
  veilAllowedTopicIds: (id) => (id === "p1" ? ["t-a", "t-b"] : ["t-a", "t-c"]),
  ratedTopicIds: (id) => (id === "p1" ? ["t-a", "t-veiled"] : ["t-c"]),
  topicLabel: (t) => "Label " + t,
};
const contributed = room.preregisteredContributedTopics(entries, bridge);
assert.deepStrictEqual(contributed.map((c) => c.topicId), ["t-a"]);
assert.deepStrictEqual(contributed[0].from, ["Alex"]);
assert.match(contributed[0].source, /host-local profile, group-shared opt-in/);
// Fail-closed without bridge scope.
assert.deepStrictEqual(room.preregisteredContributedTopics(entries, null), []);

// Binding: confirmed match binds; unconfirmed match does not;
// confirmed wrong profile ID mismatches with warning, no merge.
assert.strictEqual(room.matchPreregistration(pub,
  { entryId: "e-alex", confirmed: true, profileUuid: U1, name: "Alex", authority: "enrolled" }).status, "bound");
assert.strictEqual(room.matchPreregistration(pub,
  { entryId: "e-alex", confirmed: true, profileUuid: U1, name: "Alex", authority: "new-device" }).status, "match-unconfirmed",
  "confirmed claim from unenrolled device does not bind");
assert.strictEqual(room.matchPreregistration(pub,
  { profileUuid: U1, name: "Alex" }).status, "match-unconfirmed",
  "profile-ID match alone never binds silently");
const mismatch = room.matchPreregistration(pub,
  { entryId: "e-alex", confirmed: true, profileUuid: U2, name: "Alex" });
assert.strictEqual(mismatch.status, "mismatch");
assert.match(mismatch.warning, /Nothing was merged/);
assert.strictEqual(room.matchPreregistration(pub,
  { entryId: "e-bea", confirmed: true, profileUuid: U2, name: "Bea" }).status, "bound",
  "placeholder without profile ID binds on participant confirmation");
assert.strictEqual(room.matchPreregistration(pub,
  { profileUuid: "33333333-3333-4333-8333-333333333333", name: "Alex" }).status, "mismatch",
  "same name, different profile ID warns even without a claim");
assert.strictEqual(room.matchPreregistration(pub,
  { profileUuid: "33333333-3333-4333-8333-333333333333", name: "Dee" }).status, "unregistered");

// Session join applies binding; mismatch seat is marked, not merged.
const client = new room.Session("client");
client.me = "guest-9"; client.hostId = "host-1";
client.info = { expectedGroup: pub };
client.apply({ kind: "join", from: "guest-1" },
  { name: "Alex", profileUuid: U2, preregEntryId: "e-alex", preregConfirmed: true });
assert.strictEqual(client.members["guest-1"].prereg.status, "mismatch");
client.apply({ kind: "join", from: "guest-2" },
  { name: "Alex", profileUuid: U1, preregEntryId: "e-alex", preregConfirmed: true });
assert.strictEqual(client.members["guest-2"].prereg.status, "match-unconfirmed",
  "confirmed ID claim without an enrolled device does not bind (2026-12-19)");

// Roster text distinguishes preregistered vs live vs source material.
const roster = room.preregisteredRosterText(pub, {
  "guest-2": { admitted: true, name: "Alex", prereg: { status: "bound", entryId: "e-alex" } },
});
assert.match(roster, /PREREGISTERED expected group/);
assert.match(roster, /Alex \[live as Alex\]/);
assert.match(roster, /Bea \[expected, not yet live\] \(invite placeholder\)/);
assert.match(roster, /never attribute testimony/);

// Identity clarity: plain "Rating as <name>" (Jason 2026-12-19
// declutter: seat/profile banner in plain words, no technical
// profile ID); not-recording plain.
const line = room.identityLineHtml({ recording: true, name: "Alex", uuid: U1 });
assert.match(line, /Rating as <strong>Alex<\/strong>/);
assert.ok(!line.includes(U1), "no technical profile ID in the banner");
assert.match(room.identityLineHtml({ recording: false, reason: "sample" }), /Not recording/);

// Source-level UI contract: Stager naming, hypermap link,
// planning summaries, widget badge, join seat select.
const views = fs.readFileSync("app/html/03-views.html", "utf8");
const tail = fs.readFileSync("app/html/09-tail.html", "utf8");
const head = fs.readFileSync("app/html/00-head.html", "utf8");
const group = (fs.readFileSync("app/js/modules/10g0-cast-builder-group-builder.js", "utf8") + fs.readFileSync("app/js/modules/10g-cast-builder-evaluate.js", "utf8"));
const sentinel = roomSource();
const widgetHost = fs.readFileSync("app/js/modules/03f0-canonical-widget-host.js", "utf8");
assert.match(views, /Room \+ QR, profiles \(top is Host\)/); // Stager tooltip shortened 2026-12-20
assert.match(views, /<h2 class="sr-only" id="sceneScoutTitle"[^>]*>Stager<\/h2>/);
assert.match(tail, /<strong>Stager<\/strong><small>Start or join a room · casting &amp; profiles<\/small>/);
assert.doesNotMatch(tail, /groupBuilderQuickOpen/); // single Stager selector entry (Jason 2026-12-18)
assert.ok(!/Cast builder|Cast a compatible/.test(views + tail), "no visible Cast Builder naming");
assert.doesNotMatch(head, /groupBuilderLink/); // tab-row button removed 2026-12-18: selector only
assert.match(group, /id = "groupBuilderPanel"|groupBuilderPanel/);
assert.doesNotMatch(group, /data-group-add-placeholder|data-group-preregister|Preregistered expected group/,
  "expected-group panel removed 2026-12-18; profiles list is the group");
assert.match(group, /sxProfileDisplayOrderIds/, "Stager profiles in hypermap tab order");
assert.match(group, /draggable="true"/, "profile names drag to reorder");
assert.match(group, /Host changed: /, "dragging to top announces host change");
assert.match(group, /localOnly: true/, "listed-profile sharing scope stays host-local");
assert.ok(!views.includes("sx-pipeline"), "flowbar retired; unnumbered selector carries navigation");
assert.doesNotMatch(views, /sceneScoutToSetter|sceneScoutToScribe/,
  "bottom Continue buttons removed; numbered selector carries navigation");
assert.match(group, /data-prereg-planning-summary/);
assert.match(group, /Recording as:/);
assert.match(sentinel, /data-room-prereg-entry/);
assert.match(sentinel, /data-room-prereg-warning/);
assert.match(sentinel, /data-room-prereg-confirm/);
assert.match(sentinel, /expectedGroup: publicExpectedGroup\(adoptPreregisteredForRoom\(s\.code\)\)/);
assert.match(sentinel, /ROSTER DISTINCTION: LIVE participants/);
assert.match(widgetHost, /data-recording-as/);
assert.match(widgetHost, /Recording as: /);

console.log("preregistration.test.cjs: all assertions passed");

// Room-shell-first sequence (2026-12-17 refinement).
assert.doesNotMatch(sentinel, /data-room-shell|data-room-join-open/,
  "Start/Join only in Stager; Sentinel is the live room only");
assert.match(sentinel, /No room yet\. Start or join in Stager\./);
assert.match(sentinel, /data-room-go-group[^>]*>Go to Stager</);
assert.match(group, /data-room-create-box/, "Room options live with Start in Stager");
assert.match(group, /data-room-approval/);
assert.match(group, /data-room-everyone/);
assert.match(sentinel, /roomShellState: roomShellState/);
assert.match(group, /data-group-create-room[^>]*>Start room</);
assert.ok(!group.includes("data-group-bind"), "no Bind button in Stager; auto-bind");
assert.ok(!group.includes("data-group-open-room"), "no Open room button in Stager; selector step 3 is the live room");
assert.ok(!group.includes("data-group-plan"), "no Plan in Setter/Scribe buttons in Stager; selector carries navigation");
assert.ok(!group.includes("Plan in Setter") && !group.includes("Plan in Scribe"),
  "redundant Plan buttons removed (Jason, 2026-12-18)");
assert.match(group, /data-room-create-box><summary>Room options<\/summary>/); // decluttered copy, 2026-12-19
assert.match(sentinel, /data-room-lobby/);
assert.ok(!sentinel.includes("data-room-bind-agenda"), "no Bind button in Sentinel; auto-bind");
assert.match(sentinel, /bindAgendaToRoom\(\{ quiet: true \}\)/, "auto-bind on entry/start");
assert.match(sentinel, /adoptPreregisteredForRoom/);
assert.ok(!views.includes("Room — start") && !views.includes("Room + Stager"), "no room-entry maze labels");
const shellEntries = room.normalizePreregistered([
  { entryId: "e-room", name: "Roomy", source: "placeholder", roomCode: "k7qx" },
]);
assert.strictEqual(shellEntries[0].roomCode, "K7QX");
console.log("room-shell-first assertions passed");

// Stager own view; selecting it never auto-creates a room
// (2026-12-19) — Start/Join are explicit taps there.
const viewMenu = fs.readFileSync("app/js/view-nav/02-view-menu.js", "utf8");
assert.doesNotMatch(viewMenu, /goGroupBuilderWithRoom|openRoomWithQr/);
assert.match(viewMenu, /v === "scout"\) goScout\(\); \/\/ view only/);
assert.match(viewMenu, /return "Stager"/);
assert.match(group, /data-group-room-qr/);
assert.match(group, /Scan to join · /);
assert.match(sentinel, /hostJoinLink: hostJoinLink/);
console.log("group-builder-view + explicit Start/Join assertions passed");

// Stager room trap (2026-12-19): Leave in Stager, no auto-reopen after leaving.
assert.match(group, /data-group-leave-room[^>]*>Leave room/);
assert.match(group, /Start room or Join a room above for a different/);
assert.match(sentinel, /leaveRoom: leaveRoom/);
assert.match(sentinel, /ui\.leftRoomCode = s\.code/);
console.log("stager room-trap assertions passed");
const profileHtml = fs.readFileSync("app/html/04-profile.html", "utf8");
const profileAbout = (fs.readFileSync("app/js/modules/06d3a-profile-about-projection.js", "utf8") + fs.readFileSync("app/js/modules/06d3b-local-sample-details.js", "utf8"));
assert.match(profileHtml, /id="profileDeviceAuth"/);
assert.match(profileAbout, /Authenticate this device/);
assert.match(profileAbout, /Enroll that device/);
assert.match(sentinel, /pendingDeviceClaims: pendingDeviceClaims/);
console.log("profile device-auth assertions passed");
