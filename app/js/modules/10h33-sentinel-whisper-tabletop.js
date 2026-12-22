/* ================================================================
   10h33-sentinel-whisper-tabletop.js — Session room, Phase 3 seam
   (Whisper + tabletop actions, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ui = deps.ui;
        var status = deps.status;
        var isCohost = deps.isCohost;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var breakoutActive = deps.breakoutActive;
        var directPeer = deps.directPeer;
        var pairwiseKey = deps.pairwiseKey;
        var mcpPost = deps.mcpPost;
        var randId = deps.randId;
        var renderLive = deps.renderLive;
        var whisperTargets = deps.whisperTargets;

    function sendWhisper(targetId, text, question, reply, voiceInvite) {
        var s = ui.session;
        text = String(text || "").trim().slice(0, 1000);
        if (!s || !text) { status("Write the private word first.", true); return Promise.resolve({ ok: false }); }
        var isAuthority = s.role === "host" || isCohost(s) || isBreakoutFacilitator(s);
        if (reply) {
            var replyMember = s.members[targetId];
            if (!s.whispers.includes(reply) || reply.mine ||
                    !reply.question || reply.from !== targetId ||
                    !(targetId === s.hostId ||
                      (replyMember && replyMember.admitted))) {
                status("The original sender is unavailable. Nothing sent.",true);
                return Promise.resolve({ok:false});
            }
        } else if (!targetId) {
            /* Legacy private-reply fallback: no person
               chosen, so answer the host / facilitator. */
            var g = breakoutActive(s) ? ownBreakoutGroup(s) : null;
            var lastWhisper = (s.whispers || []).filter(function (w) { return !w.mine; }).slice(-1)[0];
            targetId = g ? g.facilitatorId
                : (lastWhisper && (lastWhisper.from === s.hostId || isCohost(s, lastWhisper.from))
                    ? lastWhisper.from : s.hostId);
        }
        var targetMember = s.members[targetId];
        /* Audience explicit targets must be admitted
           non-Veiled recipients; authority moderation
           (mute/nudge) may still reach a Veiled seat. */
        var allowed = whisperTargets(s).indexOf(targetId) >= 0 ||
            (isAuthority && targetMember &&
                targetMember.admitted) ||
            (reply && targetMember && targetMember.admitted) ||
            targetId === s.hostId;
        if (!targetId || targetId === s.me || !allowed) {
            status("That participant is not in your private-word reach.", true);
            return Promise.resolve({ ok: false });
        }
        var target = s.members[targetId];
        var pub;
        try { pub = directPeer(s,targetId); } catch (_) { pub = null; }
        if (!pub) { status("That phone has no pairwise key yet; nothing was sent.", true); return Promise.resolve({ ok: false }); }
        var msg = { question: !!question, voiceInvite: !!voiceInvite, replyTo: reply ? reply.clientId : null, clientId: randId("whisper"), text: text, at: new Date().toISOString() };
        return pairwiseKey(s.pair.privateKey, pub).then(function (k) {
            return s.post("whisper", msg, targetId, k);
        }).then(function () {
            if (s !== ui.session || !s.pair) return {ok:false};
            s.whispers = s.whispers || [];
            s.whispers.push({ question: msg.question, replyTo: msg.replyTo, clientId: msg.clientId, from: targetId,
                name: target && !target.veil ? target.name : "a participant",
                text: text, mine: true, at: msg.at });
            status("Private word sent sealed — only that phone can read it.");
            renderLive(true);
            return { ok: true };
        }).catch(function (e) {
            status((e && e.error) || "Private word could not send.", true);
            return { ok: false };
        });
    }

    function normalizeTabletop(raw) {
        raw = raw && typeof raw === "object" ? raw : {};
        var kind = ["panel","choice","dice"].indexOf(raw.kind) >= 0 ? raw.kind : null;
        var clientId = String(raw.client_id || raw.clientId || "");
        if (!kind || !/^[A-Za-z0-9_.:-]{1,80}$/.test(clientId)) return null;
        var out = { kind: kind, clientId: clientId,
            audience: raw.audience === "party" ? "party" : "seat",
            seatId: raw.seat_id || raw.seatId || null, at: raw.at || null };
        if (kind === "panel") {
            out.title = String(raw.title || "").trim().slice(0,120);
            out.body = String(raw.body || "").trim().slice(0,2000);
            if (!out.title || !out.body) return null;
        } else if (kind === "choice") {
            out.prompt = String(raw.prompt || "").trim().slice(0,1000);
            out.options = (Array.isArray(raw.options) ? raw.options : []).slice(0,8)
                .map(function(o){ return { id:String(o.id||"").slice(0,40),
                    label:String(o.label||"").trim().slice(0,200) }; })
                .filter(function(o){ return o.id && o.label; });
            out.freeText = raw.free_text !== false && raw.freeText !== false;
            if (!out.prompt || out.options.length < 2) return null;
        } else {
            out.label = String(raw.label || "").trim().slice(0,200);
            out.notation = String(raw.notation || "").slice(0,20);
            out.count = Math.max(1, Math.min(20, parseInt(raw.count,10)||1));
            out.sides = Math.max(2, Math.min(1000, parseInt(raw.sides,10)||20));
            out.modifier = Math.max(-100, Math.min(100, parseInt(raw.modifier,10)||0));
            out.mode = ["digital","physical","either"].indexOf(raw.mode)>=0 ? raw.mode : "either";
            out.target = raw.target == null ? null : parseInt(raw.target,10);
            if (!out.label || !out.notation) return null;
        }
        return out;
    }
    function acceptTabletop(s, msg) {
        s.tabletop = s.tabletop || [];
        if (s.tabletop.some(function(x){ return x.clientId === msg.clientId; })) return false;
        s.tabletop.push(msg);
        if (s.tabletop.length > 20) s.tabletop = s.tabletop.slice(-20);
        return true;
    }
    function dispatchTabletopAsHost(raw) {
        var s = ui.session;
        var msg = normalizeTabletop(raw);
        if (!s || !msg) return Promise.resolve({ ok:false, error:"invalid-tabletop" });
        var wire = Object.assign({}, raw, { client_id: msg.clientId });
        if (msg.audience === "party") {
            acceptTabletop(s, msg);
            return s.post("tabletop", wire).then(function(){ renderLive(true); return { ok:true }; })
                .catch(function(e){ return { ok:false, error:(e&&e.error)||"tabletop-send-failed" }; });
        }
        if (msg.seatId === s.me) { acceptTabletop(s, msg); renderLive(true); return Promise.resolve({ ok:true }); }
        var target = s.members[msg.seatId];
        if (!target || !target.admitted) return Promise.resolve({ ok:false, error:"seat-not-admitted" });
        if (!target.pub) return Promise.resolve({ ok:false, error:"seat-no-key" });
        return pairwiseKey(s.pair.privateKey, target.pub).then(function(k){
            return s.post("tabletop", wire, msg.seatId, k);
        }).then(function(){ return { ok:true }; })
          .catch(function(e){ return { ok:false, error:(e&&e.error)||"tabletop-send-failed" }; });
    }
    function forwardTabletopResponse(resp) {
        var s = ui.session, m = ui.mcp;
        if (!s || (s.role !== "host" && !isBreakoutFacilitator(s)) || !m || !m.bindingId || m.stopped)
            return Promise.resolve(null);
        return mcpPost(Object.assign({ action:"host_tabletop_response",
            binding_id:m.bindingId, room_id:m.bindingId,
            host_secret: m.hostSecret }, resp)).catch(function(){ return null; });
    }
    function sendTabletopResponse(clientId, data) {
        var s = ui.session;
        if (!s) return Promise.resolve({ ok:false, error:"no-room" });
        var item = (s.tabletop || []).filter(function(x){ return x.clientId === clientId; })[0];
        if (!item || item.answered) return Promise.resolve({ ok:false, error:"already-answered" });
        var resp = { clientId: clientId, clientResponseId: randId("ttresp"),
            choiceId: data.choiceId || null, text: String(data.text||"").slice(0,500),
            values: data.values || null, mode: data.mode || null };
        item.answered = resp;
        renderLive(true);
        if (s.role === "host" || isBreakoutFacilitator(s)) {
            return forwardTabletopResponse({
                client_id: clientId, client_response_id: resp.clientResponseId,
                seat_id: s.me, name: s.veil ? "a participant" : (s.name || "Host"),
                anonymous: !!s.veil, choice_id: resp.choiceId, text: resp.text,
                values: resp.values, mode: resp.mode
            }).then(function(){ return { ok:true }; });
        }
        var pub = s.info && s.info.hostPub;
        if (!pub) return Promise.resolve({ ok:false, error:"host-no-key" });
        return pairwiseKey(s.pair.privateKey, pub).then(function(k){
            return s.post("tabletop-response", resp, s.hostId, k);
        }).then(function(){ status("Answer sent to the DM."); return { ok:true }; })
          .catch(function(e){ item.answered = null; renderLive(true);
              return { ok:false, error:(e&&e.error)||"response-send-failed" }; });
    }
    function rollDigital(item) {
        var values = [];
        for (var i=0;i<item.count;i++) {
            var buf = new Uint32Array(1);
            if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(buf);
            else buf[0] = Math.floor(Math.random()*4294967296);
            values.push(1 + (buf[0] % item.sides));
        }
        return values;
    }
        return {
            sendWhisper: sendWhisper,
            normalizeTabletop: normalizeTabletop,
            acceptTabletop: acceptTabletop,
            dispatchTabletopAsHost: dispatchTabletopAsHost,
            forwardTabletopResponse: forwardTabletopResponse,
            sendTabletopResponse: sendTabletopResponse,
            rollDigital: rollDigital
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_WHISPER_TABLETOP = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_WHISPER_TABLETOP = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
