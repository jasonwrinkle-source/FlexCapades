// Control homes (Jason, 2026-12-21): each setup control one home;
// room controls are live in-session only.
const assert = require("assert");
const fs = require("fs");
const read = p => fs.readFileSync(p, "utf8");
const agenda = read("app/js/modules/10h2-sentinel-agenda.js");
const room = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h17-sentinel-transcript-render.js") +
  read("app/js/modules/10h18-sentinel-respond-render.js") +
  read("app/js/modules/10h19-sentinel-voice-render.js") +
  read("app/js/modules/10h20-sentinel-members-render.js") +
  read("app/js/modules/10h21-sentinel-sharing-render.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  read("app/js/modules/10h23-sentinel-live-panels.js") +
  read("app/js/modules/10h24-sentinel-group-overlay-render.js") +
  read("app/js/modules/10h25-sentinel-pulse-render.js");
const cast = read("app/js/modules/10g-cast-builder-evaluate.js");
const views = read("app/html/03-views.html");
const compat = read("app/js/modules/05-compatibility.js");

// Stager bundle: facilitator mode + carry only (plus agenda).
const bundle = agenda.slice(agenda.indexOf("function facilitatorModeHtml"),
  agenda.indexOf("function setFacilitatorMode"));
assert.match(bundle, /data-room-facilitator-mode/);
assert.match(bundle, /carrySwitchHtml\(\)/);
assert.doesNotMatch(bundle, /presentationLevelHtml\(\)|setterSwitchHtml\(\)|scribeSwitchHtml\(\)/);
// Carry buttons render in Stager, so Stager wires their clicks
// (Phase 1: they were dead — handler sat in Session only).
assert.match(cast, /\[data-room-carry\][\s\S]{0,200}setCarry\(t\.getAttribute\("data-room-carry"\)\)/,
  "Carry into prompt wired where it renders (Stager)");
assert.doesNotMatch(room, /data-room-carry|data-room-setter|data-room-scribe-form/,
  "no dead switch branches in Session card");
assert.doesNotMatch(agenda, /function (scribeSwitchHtml|setterSwitchHtml|presentationLevelHtml)/,
  "unrendered switch renderers deleted, not just uncalled");
// Room controls: no setup bundle, no breakout presentation copy.
assert.doesNotMatch(room, /hostDetailsHtml \+= facilitatorModeHtml/);
assert.doesNotMatch(room, /if \(controls\) html \+= " " \+ presentationLevelHtml/);
// Homes: Setter pulldown in Setter strip (all skins), Scribe
// pulldown in Scribe strip, audience presentation in Scribe view.
assert.doesNotMatch(cast, /data-setter-onoff/, "no redundant Setter on/off; purpose Off is the switch");
assert.match(cast, /anchorId === "scribeChoiceProfiles"[\s\S]{0,200}data-scribe-form-pulldown/);
assert.match(views, /id="audiencePresentationSelect"/);
assert.match(compat, /audiencePresentationSelect[\s\S]{0,600}sxPresentationLevel/);
// Hold-to-talk: short visible label, explanation in tooltip/aria.
assert.doesNotMatch(room, /Hold to talk \\u2014 identifies me as speaking/);
assert.match(room, /aria-label="Hold to talk — ' \+ tip/);
assert.doesNotMatch(room, /data-room-find-topic|data-room-choose-topic/,
  "bottom Find/Choose duplicate removed");
const picker = read("app/js/modules/04-topic-picker.js");
assert.match(picker, /room\.chooseRoomTopic\(id\)/,
  "top Choose wired to act in the room");
assert.match(picker, /room\.chooseRoomTopic\(e\.id\)/,
  "top Find wired to act in the room");
assert.match(room, /data-room-pulse-disclosure/, "pulse under own disclosure");
assert.doesNotMatch(room, /Pulse is how the discussion ' \+/,
  "pulse explanation in tooltip, not grey text");
assert.match(room, /data-room-pulse-clear>Clear pulse/, "clear pulse retained");
const viewsHtml = read("app/html/03-views.html");
assert.ok(viewsHtml.indexOf('id="gwJournalTitle"') > viewsHtml.indexOf('id="gwGuideDrawerPanel"'),
  "scene journal & aftercare in unified play-by-play flow drawer");
assert.match(viewsHtml, /id="gwRoomAgendaSlot"/, "agenda slot in play-by-play");
console.log("control-homes: ok");

/* Disclosure triangles + pulse placement + facilitator contact
   grouping (Jason, 2026-12-21). */
{
  const room = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h17-sentinel-transcript-render.js") +
  read("app/js/modules/10h18-sentinel-respond-render.js") +
  read("app/js/modules/10h19-sentinel-voice-render.js") +
  read("app/js/modules/10h20-sentinel-members-render.js") +
  read("app/js/modules/10h21-sentinel-sharing-render.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  read("app/js/modules/10h23-sentinel-live-panels.js") +
  read("app/js/modules/10h24-sentinel-group-overlay-render.js") +
  read("app/js/modules/10h25-sentinel-pulse-render.js");
  assert.ok(room.includes("data-room-qr-disclosure") &&
    !room.includes("<summary data-ui-tooltip=\"Join QR") &&
    !room.includes("Session room — live room</h3>"),
    "QR always visible, no disclosure; Session room heading removed");
  // QR + Connect chat AI are part of Host room controls, split
  // from Audience room controls (Jason 2026-12-21): no floating
  // QR beside the heading leaving a blank void.
  assert.ok(room.includes("data-room-qr-slot") &&
    room.includes("Host room controls") &&
    room.includes("Audience room controls") &&
    room.includes("data-room-audience-controls"),
    "Host/Audience room controls split, QR slot in host drawer");
  // Audience controls one row, no disclosure (Jason 2026-12-22).
  assert.ok((room.match(/data-room-audience-row/g) || []).length >= 2 &&
    !room.includes("data-room-audience-controls' +") &&
    !/data-room-details' \+\s*\(detailsWasOpen/.test(room),
    "Audience room controls one row, no disclosure triangle");
  assert.match(room, /data-room-qr-slot[\s\S]{0,80}mainPromptHtml/,
    "Connect chat AI inside Host room controls beside QR");
  assert.doesNotMatch(room, /controlsHtml \+ mainPromptHtml/,
    "Connect chat AI not a separate block under the drawer");
  assert.ok(!room.includes("sxQrDisclosureOpen"),
    "QR never hides: no disclosure state to remember (Jason 2026-12-21)");
  assert.ok(room.includes("data-room-widget-disclosure"), "widget under disclosure triangle");
  assert.ok(room.includes('sxLocalStore().get("sxWidgetDisclosureOpen") !== "0"'),
    "widget open by default, remembered per device");
  assert.ok(room.includes("topicHtml + floorHtml(s) + pulsePairHtml(s) + topicFinderHtml(s)"),
    "pulse surfaces right below the widget");
  assert.ok(room.includes("function pulseHtml(s)"), "pulse extracted from Help panel");
  assert.ok(room.includes("data-room-facilitator-contact"),
    "comment + private ask grouped in one facilitator-contact area");
  assert.ok(room.includes("data-room-facilitator-text data-room-comment-text data-room-private-ask-text"),
    "one shared text entry; button chooses ask-privately vs comment");
  assert.ok(room.includes("data-room-facilitator-privacy"),
    "privacy distinction stated at the send buttons");
  // Respond SIDE drawer (Jason correction 2026-12-21): response
  // forms in a left-edge drawer like Guide/GibberWear, NOT a
  // disclosure triangle in the main column. Help stays in main,
  // paired opposite How it's going.
  assert.ok(!room.includes("data-room-conversation-drawer"),
    "no Conversation disclosure in main column");
  assert.ok(room.includes("function respondHtml(s)") &&
    room.includes("messageHtml(s, true)") && room.includes('flowLedgerHtml(s, "queue") + wrapUpHtml(s)') && room.includes('breakoutDecisionHtml(s, "carryback", "history")') && !room.includes("data-room-write-disclosure") && !room.includes("followupHtml(s) + '</div>'") &&
    room.includes('getElementById("gwRespondSlot")'),
    "response forms render into Respond side drawer slot");
  assert.ok(room.includes("pulseHtml(s) +\n            privateAskHtml(s)"),
    "Help paired with How it's going in main, not in drawer");
  assert.ok(!room.includes("'</section></details>' + privateAskHtml(s)"),
    "Help not appended inside facilitator contact / drawer");
  const views2 = read("app/html/03-views.html");
  assert.ok(views2.includes('id="gwRespondDrawerHandle"') &&
    views2.includes('id="gwRespondDrawerPanel"') &&
    views2.includes('id="gwRespondSlot"') &&
    views2.indexOf('id="gwRespondDrawerHandle"') > views2.indexOf('id="gwGuideDrawerHandle"'),
    "Respond handle/panel beside Guide/GibberWear drawers");
  const watch = read("app/js/scene-sentinel/02-watch-link.js");
  assert.ok(watch.includes('sxWireLeftDrawer("gwRespondDrawerHandle"'),
    "Respond drawer wired non-modal like Guide/GibberWear");
  const css2 = read("app/css/components/03-scene-sentinel-layout-editor.css");
  assert.ok(css2.includes(".respond-drawer-handle{top:42vh") &&
    css2.includes(".respond-drawer.is-open"),
    "Respond handle stacked below Guide, open shrinks main");
  assert.ok(!room.includes("tabletopHtml(s) + messageHtml(s)"),
    "conversation boxes not scattered below tabletop");
  assert.strictEqual((room.match(/<textarea data-room-facilitator-text/g) || []).length, 1,
    "exactly one facilitator text field");
}
console.log("control-homes disclosures/pulse/contact: ok");
{
  const css = read("app/css/components/03-scene-sentinel-layout-editor.css");
  for (const sel of ["data-room-pulse-disclosure][open]", "data-room-facilitator-contact]",
                     "data-room-private-ask-panel]", "data-room-nudge]",
                     "data-room-details][open]"]) {
    assert.ok(css.includes(sel), "two-column layout covers " + sel);
  }
  assert.ok(css.includes("grid-template-columns:minmax(0,1fr) minmax(0,1fr)"),
    "dual-column grid present");
}
console.log("control-homes two-column: ok");
{
  const room = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h17-sentinel-transcript-render.js") +
  read("app/js/modules/10h18-sentinel-respond-render.js") +
  read("app/js/modules/10h19-sentinel-voice-render.js") +
  read("app/js/modules/10h20-sentinel-members-render.js") +
  read("app/js/modules/10h21-sentinel-sharing-render.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  read("app/js/modules/10h23-sentinel-live-panels.js") +
  read("app/js/modules/10h24-sentinel-group-overlay-render.js") +
  read("app/js/modules/10h25-sentinel-pulse-render.js");
  assert.ok(room.includes("ui._pulseDisclosureOpen !== false"),
    "How it's going expanded by default");
  assert.ok(room.includes("sx-pulse-stack") && room.includes("data-room-pulse-item"),
    "pulse sliders stacked under How it's going");
  assert.ok(!room.includes("<details open class=\"safety-hint sx-pulse-row\""),
    "pulse items have no individual disclosure triangles");
  assert.ok(room.includes("outline-trilinear-slider-row"),
    "pulse reuses single-puck slider styling, no cross/advocacy semantics");
  assert.ok(room.lastIndexOf("data-room-pulse-clear") < room.indexOf("sx-pulse-stack"),
    "Clear pulse beside heading");
  assert.ok(room.includes("data-room-facilitator-disclosure"),
    "facilitator contact under disclosure, closed by default");
  assert.ok(!room.includes("data-room-nudge-disclosure"),
    "silent nudge open, no disclosure (Jason 2026-12-22)");
}
console.log("control-homes defaults: ok");
{
  const room = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h17-sentinel-transcript-render.js") +
  read("app/js/modules/10h18-sentinel-respond-render.js") +
  read("app/js/modules/10h19-sentinel-voice-render.js") +
  read("app/js/modules/10h20-sentinel-members-render.js") +
  read("app/js/modules/10h21-sentinel-sharing-render.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  read("app/js/modules/10h23-sentinel-live-panels.js") +
  read("app/js/modules/10h24-sentinel-group-overlay-render.js") +
  read("app/js/modules/10h25-sentinel-pulse-render.js");
  assert.ok(room.includes("Commitments made in this session"), "commitments label plain");
  assert.ok(room.includes("None yet — when someone promises something"), "commitments empty state");
  assert.ok(!room.includes("data-flow-commitment-confirm"), "no confirm checkbox: one button records");
  assert.ok(room.includes("Record commitment</button>"), "single Record commitment button");
}
console.log("control-homes commitments: ok");
{
  const room = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h17-sentinel-transcript-render.js") +
  read("app/js/modules/10h18-sentinel-respond-render.js") +
  read("app/js/modules/10h19-sentinel-voice-render.js") +
  read("app/js/modules/10h20-sentinel-members-render.js") +
  read("app/js/modules/10h21-sentinel-sharing-render.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  read("app/js/modules/10h23-sentinel-live-panels.js") +
  read("app/js/modules/10h24-sentinel-group-overlay-render.js") +
  read("app/js/modules/10h25-sentinel-pulse-render.js");
  const stager = read("app/js/modules/10g-cast-builder-evaluate.js");
  assert.ok(stager.includes("<summary>Room options</summary>"), "Room options in Stager");
  assert.ok(!room.includes("<summary>Room options</summary>"),
    "no Room options duplicate in Session; Session keeps live Room controls only");
}
console.log("control-homes room-options: ok");
{
  const room = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h17-sentinel-transcript-render.js") +
  read("app/js/modules/10h18-sentinel-respond-render.js") +
  read("app/js/modules/10h19-sentinel-voice-render.js") +
  read("app/js/modules/10h20-sentinel-members-render.js") +
  read("app/js/modules/10h21-sentinel-sharing-render.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  read("app/js/modules/10h23-sentinel-live-panels.js") +
  read("app/js/modules/10h24-sentinel-group-overlay-render.js") +
  read("app/js/modules/10h25-sentinel-pulse-render.js");
  const conv = read("app/js/modules/10j-convergence.js");
  const lg = read("app/js/modules/10k-life-groups.js");
  assert.ok(room.includes(">Facilitate room</button>") && room.includes(">Interview me</button>"),
    "Connect buttons carry only the difference");
  assert.ok(!room.includes("What this means"), "What-this-means disclosure removed");
  assert.ok(!room.includes("Let AI hear me") && room.includes("No Steward worker or facilitator bridge is hearing group voice yet") && room.includes("Facilitator hearing group voice"),
    "Let AI hear me removed; hearing copy reflects actual bridge state");
  assert.ok(room.includes("Connection expires:") && room.includes("mcpStatusTip"),
    "expires/last-event in tooltip");
  assert.ok(room.includes("How it\\u2019s going") || room.includes("How it’s going"), "pulse renamed");
  assert.ok(room.includes("data-room-help-panel") && !room.includes("data-room-help-disclosure") && !room.includes("<strong>Help</strong>"), "Help always visible, no disclosure or heading");
  assert.ok(room.includes("sx-pulse-track"), "pulse sliders justified grid");
  assert.ok(room.includes('data-conv-changed="moved"'), "moved/learned with moment buttons");
  assert.ok(!conv.includes('data-conv-changed="') && !conv.includes("data-conv-charter>") && !conv.includes("data-conv-access>"),
    "closeout no longer buries moved; charter/accessibility single buttons");
  assert.ok(conv.includes("write your because in the"), "because error names its control");
  assert.ok(lg.includes("Breakout groups") && !lg.includes("Rejoin via"),
    "Breakout groups heading, rejoin block removed");
  assert.ok(lg.includes("congregationLabel") && lg.includes("data-lg-reconvene"),
    "congregation name shown/editable; reconvene control");
}
console.log("control-homes audit pile: ok");
{
  const room = read("app/js/modules/10h-sentinel-room.js")
    + read("app/js/modules/10h9-sentinel-share-consent.js"); // Phase 3 seam 
    + read("app/js/modules/10h21-sentinel-sharing-render.js");
  assert.ok(room.includes("cohostOptIn") && room.includes("data-room-share-cohost"),
    "co-host sharing opt-in only");
  assert.ok(room.includes("data-room-breakout-sharing"),
    "sharing choices surface when breakout groups form");
  assert.ok(room.includes('audience: "host"'), "host is default sharing audience");
}
console.log("control-homes sharing: ok");
{
  const room = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h17-sentinel-transcript-render.js") +
  read("app/js/modules/10h18-sentinel-respond-render.js") +
  read("app/js/modules/10h19-sentinel-voice-render.js") +
  read("app/js/modules/10h20-sentinel-members-render.js") +
  read("app/js/modules/10h21-sentinel-sharing-render.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  read("app/js/modules/10h23-sentinel-live-panels.js") +
  read("app/js/modules/10h24-sentinel-group-overlay-render.js") +
  read("app/js/modules/10h25-sentinel-pulse-render.js");
  const lg = read("app/js/modules/10k-life-groups.js");
  assert.ok(room.includes("lifegroupShare"), "life-group sharing default flag");
  assert.ok(lg.includes("Life-group roster") && lg.includes("data-lg-share-default"),
    "roster pack with members/co-host/shared state");
}
console.log("control-homes lifegroup sharing: ok");
{
  const room = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h17-sentinel-transcript-render.js") +
  read("app/js/modules/10h18-sentinel-respond-render.js") +
  read("app/js/modules/10h19-sentinel-voice-render.js") +
  read("app/js/modules/10h20-sentinel-members-render.js") +
  read("app/js/modules/10h21-sentinel-sharing-render.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  read("app/js/modules/10h23-sentinel-live-panels.js") +
  read("app/js/modules/10h24-sentinel-group-overlay-render.js") +
  read("app/js/modules/10h25-sentinel-pulse-render.js");
  const guide = read("app/js/scene-sentinel/03-guide.js");
  const views = read("app/html/03-views.html");
  const css = read("app/css/components/03-scene-sentinel-layout-editor.css");
  assert.ok(room.includes("agendaSlotEl2.innerHTML = playByPlayHtml"),
    "agenda/play-by-play inserted into guide drawer slot");
  assert.ok(!guide.includes("gwGuideSteps.appendChild") && !views.includes('id="gwGuideSteps"'),
    "no bottom repeat of guide steps");
  assert.ok(room.includes("pulseHtml(s) +\n            privateAskHtml(s)") &&
    !room.includes("'</section></details>' + privateAskHtml(s)"),
    "Help disclosure in main paired with pulse, not in Respond drawer");
  assert.ok(room.includes("data-room-voice-controls-block"),
    "voice controls labelled block in Room controls");
  assert.ok(css.includes(":has(.gw-drawer.is-open) .safety-sections"),
    "open left drawer reflows content, collapsed reserves no void");
}
  assert.ok(room.includes("data-room-unified-feed") &&
    room.includes("data-room-transcript-feed") &&
    room.includes("Nothing yet") &&
    !room.includes("data-room-facilitator-speech-log"),
    "ONE interspersed feed in Respond; no second transcript in Voice setup");
  const synth = read("app/js/modules/10h11-sentinel-synthesis.js");
  assert.ok(synth.includes("data-carryback-form") &&
    synth.includes("Save theme on my phone") &&
    synth.includes("data-carryback-feedback"),
    "carryback theme field+buttons reunited with proximate feedback");
{
  const css = read("app/css/components/03-scene-sentinel-layout-editor.css");
  assert.ok(!/#sxSentinelRoom \[data-room-live\]\{[^}]*overflow-y:auto/.test(css) &&
    !/#sxSentinelRoom \[data-room-live\]\{[^}]*overscroll-behavior:contain/.test(css),
    "room surface is not a scroll container (1957 trap: wheel/touch never chained to .safety-sections)");
  assert.ok(css.includes("html,body{overscroll-behavior-y:contain}") &&
    css.includes("#safetyDialog .safety-sections{overscroll-behavior:contain"),
    "pull-refresh stopped at root, real scroller contained");
  assert.ok(css.includes("#safetyDialog:has(.respond-drawer.is-open) .gw-drawer-handle,") && css.includes("left:min(520px,94vw)}") &&
    css.includes("#safetyDialog:has(.gw-drawer.is-open) .gw-drawer-handle{left:min(400px,92vw)}"),
    "drawer tabs roll out with the open drawer, not pinned at left edge");
}
{
  const css = read("app/css/components/03-scene-sentinel-layout-editor.css");
  assert.ok(css.includes("#safetyDialog .gw-drawer{width:100vw;inset:0"),
    "mobile drawer full screen");
  assert.ok(css.includes("Mobile is just tabs, not a drawer") &&
    css.includes(".main-view-handle{display:block;left:0}") &&
    css.includes(".transcript-drawer-handle{left:66.66vw}"),
    "mobile bottom tab bar, every tab visible");
  assert.ok(!css.includes(".checkin-drawer-handle{top:auto;left:292px}"),
    "bottom tab row overflow gone");
}
{
  const room = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h17-sentinel-transcript-render.js") +
  read("app/js/modules/10h18-sentinel-respond-render.js") +
  read("app/js/modules/10h19-sentinel-voice-render.js") +
  read("app/js/modules/10h20-sentinel-members-render.js") +
  read("app/js/modules/10h21-sentinel-sharing-render.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  read("app/js/modules/10h23-sentinel-live-panels.js") +
  read("app/js/modules/10h24-sentinel-group-overlay-render.js") +
  read("app/js/modules/10h25-sentinel-pulse-render.js");
  assert.ok(room.includes("data-room-consent-popup") &&
    room.includes("data-conv-charter-confirm") &&
    !room.includes("consentCharterHtml()"),
    "consent charter popup on join; disclosure copies removed from controls");
}
console.log("control-homes guide/help/voice/drawer: ok");

/* 2026-12-21 late batch: drawer tabs, captions, wording. */
{
  const room = read("app/js/modules/10h-sentinel-room.js") +
  read("app/js/modules/10h17-sentinel-transcript-render.js") +
  read("app/js/modules/10h18-sentinel-respond-render.js") +
  read("app/js/modules/10h19-sentinel-voice-render.js") +
  read("app/js/modules/10h20-sentinel-members-render.js") +
  read("app/js/modules/10h21-sentinel-sharing-render.js") +
  read("app/js/modules/10h22-sentinel-floor-render.js") +
  read("app/js/modules/10h23-sentinel-live-panels.js") +
  read("app/js/modules/10h24-sentinel-group-overlay-render.js") +
  read("app/js/modules/10h25-sentinel-pulse-render.js");
  const css = read("app/css/components/03-scene-sentinel-layout-editor.css");
  const watch = read("app/js/scene-sentinel/02-watch-link.js");
  assert.ok(watch.includes("sx-drawer-switching") &&
    css.includes("html.sx-drawer-switching"),
    "drawer tab switch swaps in place, no close/reopen slide");
  assert.ok(css.includes("background:var(--paper-2)") &&
    !css.includes("color-mix(in srgb,var(--focus) 34%,var(--panel))"),
    "active drawer tab = drawer page shade, not glowing cyan");
  assert.ok(!room.includes("this phone"), "copy: this device, not this phone");
  assert.ok(room.includes("data-conv-captions-toggle") &&
    room.includes("pushCaption(ftText") &&
    room.includes("Works without joining voice"),
    "captions beside Join voice, fed without voice join");
  assert.equal((room.match(/data-conv-captions-toggle/g) || []).length, 3,
    "one captions toggle (wire + button), duplicates removed");
}
console.log("control-homes late batch: ok");
