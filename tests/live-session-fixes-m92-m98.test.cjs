"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("Fix 1 + m92: ownProfileIdentity and ownProfileId stay pinned to roomProfilePid even when viewing another or archetype tab", () => {
    const mod = require("../app/js/modules/10h46a-sentinel-own-profile.js");
    const prevWin = global.window;
    try {
        let activePid = "arch-sda";
        const flags = { "arch-sda": true, "p-jason": false, "p-other": false };
        const profiles = { "p-jason": {}, "p-other": {}, "arch-sda": {} };
        const names = { "p-jason": "Jason", "p-other": "Other", "arch-sda": "Seventh-day Adventist" };
        const uuids = {
            "p-jason": "11111111-1111-4111-8111-111111111111",
            "p-other": "22222222-2222-4222-8222-222222222222"
        };
        global.window = {
            FlexcapadesStore: {
                getActiveProfileId: () => activePid,
                getAllProfiles: () => profiles,
                getProfileName: (id) => names[id] || "",
                getProfileUuid: (id) => uuids[id] || null
            },
            SX: { State: { getSampleFlags: () => flags } }
        };
        const ui = {
            session: { role: "host", ratingParticipation: true, roomProfilePid: "p-jason", hostProfilePid: "p-jason" }
        };
        const api = mod.create({
            UUID_RE: /^[0-9a-f-]{36}$/i,
            agendaTopicIds: () => [],
            cloneJson: (x) => JSON.parse(JSON.stringify(x)),
            flushCommentsToMcp: () => {},
            flushGhostStatesToMcp: () => {},
            foreignTopicRecord: () => null,
            forwardConfigToMcp: () => {},
            forwardFloorToMcp: () => {},
            forwardRatingStateToMcp: () => {},
            homeProfilePid: () => null,
            isBreakoutFacilitator: () => false,
            mcpExpired: () => false,
            normalizeShareConsent: () => ({}),
            randId: () => "id",
            relayVoiceConsent: () => {},
            roomCode: () => "CODE",
            roomSkin: () => "forescapades",
            shareScopeAllows: () => true,
            startMcpPolling: () => {},
            status: () => {},
            sxLocalStore: () => ({ get: () => null, set: () => {} }),
            ui: ui,
            updateMcpPanel: () => {}
        });

        // Viewing an archetype tab keeps solo host recording editable on pinned own profile
        const identArch = api.ownProfileIdentity();
        assert.equal(identArch.pid, "p-jason");
        assert.equal(identArch.recording, true);
        assert.equal(identArch.pinned, true);
        assert.equal(api.ownProfileId(), "p-jason");

        // Switching to another non-sample tab mid-room STILL stays pinned (no identity flip/flood)
        activePid = "p-other";
        const identOther = api.ownProfileIdentity();
        assert.equal(identOther.pid, "p-jason");
        assert.equal(identOther.uuid, uuids["p-jason"]);
        assert.equal(api.ownProfileId(), "p-jason");

        // Console-only mode does not pin
        ui.session.ratingParticipation = false;
        assert.equal(api.ownProfileId(), "p-other");
    } finally {
        global.window = prevWin;
    }

    // Leftmost tab gets visible host badge in tabs renderer + CSS
    const tabsSrc = read("app/js/modules/06db-profile-sheet-legacy-tabs.js");
    assert.match(tabsSrc, /profile-tab-host-badge[^>]*>host<\/span>/);
    assert.match(tabsSrc, /is-host-session/);
    const cssSrc = read("app/css/components/05-outline-relations-importers.css");
    assert.match(cssSrc, /#profileTabs \.profile-tab-host-badge/);
});

test("Fix 2: Join Discord voice button persists invite across refreshes and shows waiting slot when unlinked", () => {
    const lkSrc = read("app/js/modules/10h15-sentinel-livekit.js");
    assert.match(lkSrc, /DISCORD_INVITE_KEY = "sxDiscordInvite\.v1"/);
    assert.match(lkSrc, /persistDiscordInvite\(s && s\.code, ui\._discordInvite\)/);
    assert.match(lkSrc, /restoreDiscordInvite\(s\.code\)/);

    const mod = require("../app/js/modules/10h19-sentinel-voice-render.js");
    const storeMap = {};
    const ui = { _voiceTransport: "discord", _discordInvite: null };
    const api = mod.create({
        ui,
        esc: (s) => String(s || ""),
        voiceScopeFor: () => "whole",
        voiceConsentVanillaOk: () => true,
        voiceButtonErrorHtml: () => "",
        rememberedVoiceHostKey: () => "",
        voiceRememberEnabled: () => false,
        sxLocalStore: () => ({
            get: (k) => storeMap[k] || null,
            set: (k, v) => { storeMap[k] = v; }
        }),
        stewardModelChoice: () => "default",
        parseStewardByok: () => null,
        rememberedStewardByok: () => null,
        STEWARD_MODELS: [],
        normalizeVoiceDescriptor: (v) => v,
        isBreakoutFacilitator: () => false,
        facilitatorBridgeHtml: () => "",
        voiceConsentSeatVeiled: () => false,
        PRIVATE_MIX_MODES: [],
        DISCORD_VOICES: [],
        discordVoiceChoice: () => "",
        LIVEKIT_VOICES: [],
        livekitVoiceChoice: () => ""
    });

    // Before invite ever arrives, shows waiting notice rather than blank emptiness
    const pendingHtml = api.voiceSetupHtml(false, false, "", { role: "host" }, false);
    assert.match(pendingHtml, /data-room-discord-join-waiting/);

    // After refresh with cached sxDiscordInvite.v1 in localStorage, restores active Join Discord voice button
    storeMap["sxDiscordInvite.v1"] = JSON.stringify({
        url: "https://discord.gg/restored123",
        channel: "Voice",
        roomCode: "ABCD",
        ts: Date.now()
    });
    const restoredHtml = api.voiceSetupHtml(false, false, "", { role: "host" }, false);
    assert.match(restoredHtml, /data-room-discord-join-btn/);
    assert.match(restoredHtml, /https:\/\/discord\.gg\/restored123/);
});

test("Fix 3 (m94): forward agenda advance moves phones directly with no host Allow gate in MCP PHP", () => {
    const phpSrc = read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
    const showTopicIdx = phpSrc.indexOf("function tool_show_topic(");
    assert.ok(showTopicIdx > 0, "tool_show_topic exists");
    const showTopicBody = phpSrc.slice(showTopicIdx, showTopicIdx + 6500);
    assert.doesNotMatch(showTopicBody, /'pending_host_approval'/);
    assert.match(showTopicBody, /'state' => 'posted_pending_host_ack'/);
    assert.match(showTopicBody, /'facilitator_controls_agenda' => true/);
});

test("Fix 4 (m95): confirmJoin isolates post-join render errors and surfaces plain error message instead of bare 'Join was refused.'", () => {
    const startSrc = read("app/js/modules/10h48-sentinel-start-lookup-join.js");
    assert.match(startSrc, /var joinSent = false;/);
    assert.match(startSrc, /e\.error \|\| e\.message/);
    assert.doesNotMatch(startSrc, /\|\|\s*"Join was refused\."/);
    assert.match(startSrc, /10h48-confirmJoin-renderLive/);
});

test("Fix 5 (m96+m97): Session header shows disclosure triangle with code+keyphrase and QR for host/co-host only, never guests", () => {
    const mod = require("../app/js/modules/10h23-sentinel-live-panels.js");
    const api = mod.create({
        canControlRoom: (s) => s.role === "host",
        esc: (x) => String(x || ""),
        roomShareCeiling: () => "group",
        identityLineHtml: () => "",
        surfaceNotice: () => "",
        matchPreregistration: () => ({ status: "none" }),
        loadPreregisteredForRoom: () => [],
        roomCapSummaryText: () => "",
        roomCapState: () => ({ count: 1, cap: 5, tier: "free", full: false }),
        isCohost: () => false,
        isBreakoutFacilitator: () => false,
        isConsoleOnly: () => false,
        ownProfileIdentity: () => ({ pid: null }),
        membersHtml: () => "",
        syncConflictsHtml: () => "",
        topicLabel: (id) => id,
        configSummaryText: () => "",
        effectiveFocus: () => null,
        foreignTopicRecord: () => null,
        topicPromptText: () => "",
        isMapTopic: () => false,
        breakoutActive: () => false,
        ownBreakoutGroup: () => null,
        ownGhostProposal: () => null,
        ghostPanelHtml: () => "",
        reasonPanelHtml: () => "",
        groupOverlayHtml: () => "",
        tabletopHtml: () => "",
        bringAgentHtml: () => "",
        voiceHtml: () => "",
        floorHtml: () => "",
        pulsePairHtml: () => "",
        topicFinderHtml: () => ""
    });

    const hostHeader = api.headerPanel({
        role: "host",
        code: "MUR3",
        phrase: "velvet-cedar-lamp",
        info: { approval: false, hostName: "Jason" }
    });
    assert.match(hostHeader, /<details[^>]*data-room-session-qr-disclosure/);
    assert.match(hostHeader, /MUR3/);
    assert.match(hostHeader, /velvet-cedar-lamp/);
    assert.match(hostHeader, /data-room-session-qr-img/);

    const guestHeader = api.headerPanel({
        role: "client",
        admitted: false,
        code: "MUR3",
        phrase: "velvet-cedar-lamp",
        info: { approval: false, hostName: "Jason" }
    });
    assert.doesNotMatch(guestHeader, /data-room-session-qr-disclosure/);
    assert.doesNotMatch(guestHeader, /velvet-cedar-lamp/, "keyphrase must never leak to non-joined guests");

    const coreSrc = read("app/js/modules/10h55-sentinel-live-core.js");
    assert.match(coreSrc, /data-room-session-qr-img/);
    assert.match(coreSrc, /QRCode\.toDataURL/);
});

test("Fix 7 (m98): host I'm lost and Say that again immediately post host_lost_signal and wake room_wait", async () => {
    const lostMod = require("../app/js/modules/10h51-sentinel-lost-pulse.js");
    const posted = [];
    const ui = {
        session: {
            role: "host",
            me: "host-1",
            members: { "host-1": { admitted: true } }
        },
        mcp: { bindingId: "bind-1", hostSecret: "sec-1", stopped: false }
    };
    const lostApi = lostMod.create({
        LOST_CUE_COOLDOWN_MS: 600000,
        breakoutActive: () => false,
        directPeer: () => null,
        isBreakoutFacilitator: () => false,
        mcpPost: (body) => { posted.push(body); return Promise.resolve({ ok: true }); },
        ownBreakoutGroup: () => null,
        pairwiseKey: () => Promise.resolve(null),
        renderLive: () => {},
        status: () => {},
        sxLocalStore: () => ({ get: () => null, set: () => {} }),
        ui
    });

    // Solo host pressing I'm lost must forward immediately with host_direct: true
    const res = await lostApi.sendLostSignal();
    assert.equal(res.ok, true);
    assert.equal(res.forwarded, true);
    assert.equal(posted.length, 1);
    assert.equal(posted[0].action, "host_lost_signal");
    assert.equal(posted[0].host_direct, true);
    assert.equal(posted[0].count, 1);
    assert.equal(posted[0].admitted, 1);

    // Server PHP accepts host_direct and wakes room_wait on unpicked lost_signal
    const lostPhp = read("site-tree/public_html/mcp-server/lost-signal.php");
    assert.match(lostPhp, /\$hostDirect = !empty\(\$body\['host_direct'\]\)/);
    assert.match(lostPhp, /function cap_lost_signal_unpicked/);
    assert.match(lostPhp, /function cap_pickup_lost_signal/);

    const toolsPhp = read("site-tree/public_html/mcp-server/mcp-room-tools-lib.php");
    assert.match(toolsPhp, /cap_lost_signal_unpicked\(\$room\)/);
    assert.match(toolsPhp, /\|\| \$lostUnpicked\) break;/);
    assert.match(toolsPhp, /cap_pickup_lost_signal\(\$room\['room_id'\]\)/);

    // Repair button also forwards to noteLostSignal
    const floorSrc = read("app/js/modules/10h52-sentinel-floor-actions.js");
    assert.match(floorSrc, /noteLostSignal\(s\.me, \{ hostDirect: true \}\)/);
    const sessSrc = read("app/js/modules/10h38-sentinel-session.js");
    assert.match(sessSrc, /if \(typeof noteLostSignal === "function"\) noteLostSignal\(env\.from\)/);
});
