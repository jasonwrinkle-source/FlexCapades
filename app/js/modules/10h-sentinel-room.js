/* ================================================================
   10h-sentinel-room.js — Session room (multi-device).
   Jason's Dec 12 room-code design, built 2026-12-16.

   One host phone creates the room, holds the question list, advances
   the step, and approves joiners when approval is on. Clients join
   by QR / link, or by typed room code + key phrase, rate only their
   own profile, and follow the current step.

   The server relay (hosted/api/relay.php) is the default route and
   is blind: every payload — display names, the question list,
   ratings, profile payloads — is sealed on the sending phone with
   AES-GCM (WebCrypto) under a room key the server never sees. The
   key rides in the QR / join-link URL fragment (fragments are not
   sent to servers) or is derived from the key phrase the host
   screen shows for typed-code joins. The short room code alone is
   NOT the key.

   Room choices, made at creation:
   - Holding the code is enough to join (default), or the host
     approves each joiner first.
   - A client profile relays to the host by default within the
     allowed sharing extent (host audience, agenda scope, no
     detail fields) and loads in the host interface; Private/
     Veil at join or revoke inside stops it. Wider sharing is
     opt-in per person. The room sets the widest audience:
     host only (default room policy), or whole group when the host
     configures profile sharing. Each person separately chooses
     private / host / group and agenda topics only (default) or
     explicitly all-map. Nobody's ratings or profile are sent
     merely because they joined or because the room allows group
     sharing. Host-audience payloads are additionally sealed to
     the host's own key (ECDH), so other room members cannot open
     them even though they hold the room key. Sharing can be
     revoked at any time; revocation clears recipients' room copy.
   - When a participant's Veil is on, it overrides sharing:
     values and completion stay private, no "done" mark is shown,
     and any previously shared room copy is revoked/cleared.

   Roster cap (Jason, 2026-12-19): the cap counts the union of
   distinct individuals staged for the room and distinct admitted
   participants. Free cap 5; the $5/30-day registration window
   raises one room/roster to 25; a larger organization cap applies
   only when an explicit verified entitlement carries that cap.
   The next distinct person is held at the door — not admitted,
   nobody kicked — until the host frees a slot or raises the cap
   and explicitly admits them. Same profile ID on another device
   and a console-only host consume no extra slot.

   Direction is never contracted: the two flanks (give/receive on
   the Sex map, advocacy/receptivity on stance maps) are recorded
   and shown separately, never averaged. A missing rating means
   "no position", never neutral. Room copy stays vanilla-neutral
   so it works on every skin.

   LLM bridge (2026-12-16, owner order): a Setter/Scribe agenda can
   open as the room agenda, preserving timed steps and topic IDs.
   The designated Steward facilitator may meander by ending a reply
   with one ROOM_FOCUS marker. The host browser validates the topic
   against the current map and agenda, then broadcasts the focus sealed through
   the same blind relay. Every admitted device mounts that topic's
   canonical widget, seeded from and writing to its own profile.
   Room state returns to the Steward only on invitation/paste-back,
   never continuously, and host-only or Veiled values are not
   forwarded to the LLM.

   Chat-AI MCP sync (2026-12-16): the host — only the host — may
   connect this room to a Claude/ChatGPT chat through the Capades
   MCP connector. The host phone creates the connection (internal
   binding) at
   capades.io/mcp/room, copies a prompt telling the chat AI to
   bind_room, then obey the mandatory topic-widget synchronization protocol: show_topic before discussing any different topic.
   That copied prompt is the full Scribe/Setter prompt material —
   full map with poles and reasons, recorded voices, timed steps,
   and the chosen Discussion/Story form — captured host-locally at
   agenda collection. It never rides the sealed room agenda, the
   MCP create payload, or any guest phone; only the host's paste
   into their own chat carries it.
   and polls for those topic events, applying each through the
   same focusTopic path (facilitator controls the agenda,
   2026-12-25: advance moves every seat at once, no host
   approval; bind cues the agenda/scene clock). Acks carry
   aggregate room state only — counts,
   current topic, nudge tally; never names or individual ratings.
   Guests do no setup beyond the QR snap. The external paste
   fallback above stays for chats without the connector.

   Discussed reasons (2026-12-16): the connected facilitator may
   highlight exact recorded reasons it is discussing or prompting
   for consideration (MCP highlight_reasons, or ROOM_REASONS on
   marker routes). The host validates topic/reason IDs and
   broadcasts the highlight sealed; every phone shades/flashes
   those entries in the current topic's reason list. Every reason
   is tappable: tap tags it influential in that person's pole
   selection — multi-select (Jason reversed the 2026-12-13
   no-self-selected-reasons ruling for flashing reasons, then
   extended it to undiscussed reasons later on 2026-12-16),
   stored locally as that person's manual reason weight on the
   named flank. Taps never move the rating puck and are not by
   themselves consent to share: a tag stays private unless the
   person explicitly presses Signal Steward for undiscussed picks,
   which sends only those named reasons (username, or anonymous
   when Veiled) through the comment channel so the Steward may
   discuss them — unanimous assent does not skip a signaled
   reason, because matching ratings may hide different reasons.

   Ghost suggested ratings (Dance inference, 2026-12-17): the
   Steward may propose a rating + inferred reasons grounded in a
   named participant's attributed testimony (MCP propose_rating).
   The host routes it sealed pairwise to that participant only;
   Veiled/unnamed proposals are rejected plainly. It draws as a
   dashed ghost beside the confirmed marker, private to that
   person, excluded from sharing/comparisons/aggregates. Drag
   adjusts provisionally; only Confirm commits through the
   existing placement path; Dismiss commits nothing. The
   facilitator learns counts only (ghost_sync). Tap-to-floor is
   speaker identification, not seizure or a gag.
   ================================================================ */
(function () {
    "use strict";

    /* Phase 3 seams (2026-12-22): the seam wiring itself now
       lives in 10h56-10h59 (four stages threading one shared
       scope) and the export api object in 10h60, loaded before
       this module in the bundle and required directly under
       Node. Wiring/api moved verbatim; this module only
       threads the scope, publishes the api, and boots. */
    var _sentinelWiringA = (typeof require === "function")
        ? require("./10h56-sentinel-wiring-a.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_WIRING_A) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_WIRING_A));
    var _sentinelWiringB = (typeof require === "function")
        ? require("./10h57-sentinel-wiring-b.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_WIRING_B) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_WIRING_B));
    var _sentinelWiringC = (typeof require === "function")
        ? require("./10h58-sentinel-wiring-c.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_WIRING_C) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_WIRING_C));
    var _sentinelWiringD = (typeof require === "function")
        ? require("./10h59-sentinel-wiring-d.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_WIRING_D) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_WIRING_D));
    var _sentinelExportApi = (typeof require === "function")
        ? require("./10h60-sentinel-export-api.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_EXPORT_API) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_EXPORT_API));
    var _scope = {};
    _sentinelWiringA.create(_scope);
    _sentinelWiringB.create(_scope);
    _sentinelWiringC.create(_scope);
    _sentinelWiringD.create(_scope);
    var api = _sentinelExportApi.create(_scope);
    var cueRoomStart = _scope.cueRoomStart, boot = _scope.boot;
    if (typeof window !== "undefined") {
        window.SX = window.SX || {};
        window.SX.sxSentinelRoom = api;
        window.SX.sxCueRoomStart = cueRoomStart;
        if (typeof window.SX.sxInit === "function") window.SX.sxInit(boot);
        else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
        else boot();
    }
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
