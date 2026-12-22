/* ================================================================
   10h55-sentinel-live-core.js — Session room, Phase 3 seam
   (Session cards (ix), topic choice, join QR, renderLive, restore, boot, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var MCP_ROOM_URL = deps.MCP_ROOM_URL;
        var Session = deps.Session;
        var agendaElapsedSec = deps.agendaElapsedSec;
        var agendaQuestions = deps.agendaQuestions;
        var applyHostAssignment = deps.applyHostAssignment;
        var assemblePanel = deps.assemblePanel;
        var bindAgendaToRoom = deps.bindAgendaToRoom;
        var breakoutActive = deps.breakoutActive;
        var buildUi = deps.buildUi;
        var canControlRoom = deps.canControlRoom;
        var clearActiveRoom = deps.clearActiveRoom;
        var cloneJson = deps.cloneJson;
        var consentCharterPopupHtml = deps.consentCharterPopupHtml;
        var defaultShareConsent = deps.defaultShareConsent;
        var deviceEndpoint = deps.deviceEndpoint;
        var devicePack = deps.devicePack;
        var directPeer = deps.directPeer;
        var doorPanel = deps.doorPanel;
        var el = deps.el;
        var esc = deps.esc;
        var exportPub = deps.exportPub;
        var facilitatorBridgeState = deps.facilitatorBridgeState;
        var flankLabels = deps.flankLabels;
        var fmtClock = deps.fmtClock;
        var focusTopic = deps.focusTopic;
        var forwardFloorToMcp = deps.forwardFloorToMcp;
        var ghostWidgetOverlay = deps.ghostWidgetOverlay;
        var guideAgendaWasOpen = deps.guideAgendaWasOpen;
        var guidePlayByPlayHtml = deps.guidePlayByPlayHtml;
        var headerPanel = deps.headerPanel;
        var homeProfilePid = deps.homeProfilePid;
        var identityPanel = deps.identityPanel;
        var isCohost = deps.isCohost;
        var isConsoleOnly = deps.isConsoleOnly;
        var isMapTopic = deps.isMapTopic;
        var joinLink = deps.joinLink;
        var keyFromPhrase = deps.keyFromPhrase;
        var lookupRoom = deps.lookupRoom;
        var makeKeyPair = deps.makeKeyPair;
        var maybeAutoJoinFromFragment = deps.maybeAutoJoinFromFragment;
        var maybeAutoVoice = deps.maybeAutoVoice;
        var membersHtml = deps.membersHtml;
        var normalizeAgenda = deps.normalizeAgenda;
        var nudgeHtml = deps.nudgeHtml;
        var open = deps.open;
        var openPrivateCards = deps.openPrivateCards;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var ownGhostProposal = deps.ownGhostProposal;
        var ownReasonWeights = deps.ownReasonWeights;
        var pairwiseKey = deps.pairwiseKey;
        var parseFragment = deps.parseFragment;
        var postDoorState = deps.postDoorState;
        var postJoin = deps.postJoin;
        var queueCanonicalSend = deps.queueCanonicalSend;
        var randId = deps.randId;
        var readActiveRoom = deps.readActiveRoom;
        var reasonHighlightKey = deps.reasonHighlightKey;
        var relay = deps.relay;
        var respondHtml = deps.respondHtml;
        var restoreMcpBinding = deps.restoreMcpBinding;
        var roomCapState = deps.roomCapState;
        var seatIdFor = deps.seatIdFor;
        var sendCohostIntent = deps.sendCohostIntent;
        var sendShareSnapshot = deps.sendShareSnapshot;
        var setJoinEntryOpen = deps.setJoinEntryOpen;
        var setLocalReview = deps.setLocalReview;
        var sharingHtml = deps.sharingHtml;
        var status = deps.status;
        var sxLocalStore = deps.sxLocalStore;
        var sxTimers = deps.sxTimers;
        var syncOwnIdentity = deps.syncOwnIdentity;
        var syncRoomCapInfo = deps.syncRoomCapInfo;
        var tickAgendaTimer = deps.tickAgendaTimer;
        var toggleInfluentialReason = deps.toggleInfluentialReason;
        var topicLabel = deps.topicLabel;
        var topicPanel = deps.topicPanel;
        var transcriptHtml = deps.transcriptHtml;
        var ui = deps.ui;
        var updateGhostPanel = deps.updateGhostPanel;
        var updateGroupOverlayPanel = deps.updateGroupOverlayPanel;
        var updateMcpPanel = deps.updateMcpPanel;
        var updateNudgePanel = deps.updateNudgePanel;
        var updateReasonPanel = deps.updateReasonPanel;
        var useAgenda = deps.useAgenda;
        var writeGuideSlot = deps.writeGuideSlot;

    /* Reconvene filter-up (Jason, 2026-12-18): proposed topics and
       breadcrumb reasons discovered in subgroups may filter toward
       canonical ONLY by explicit opt-in, twice — the phone holding
       one ticks it to offer it sealed to the host, and the host
       ticks it again to put it in the canonical-candidate packet.
       Nothing is offered, packeted, or made canonical by default;
       the packet is review material for the usual appropriateness
       check and batch ruling, never an automatic skin edit. Names,
       ratings, and Veiled material never ride a candidate. */
    // Device credentials and private content never enter Session, persisted
    // profiles, relay snapshots, transcripts or the shared host poll.
    var ixLocal = null, ixWaiting = null;
    function ixToken() {
        return Array.from(crypto.getRandomValues(new Uint8Array(32)),
            function (n) { return n.toString(16).padStart(2, "0"); }).join("");
    }
    function ixAuthority(s) {
        if (!breakoutActive(s)) return s.role === "host" ? s.me : s.hostId;
        var g = ownBreakoutGroup(s);
        // A whole-room binding cannot stand in for a subgroup.
        return g && g.facilitatorId !== s.hostId && s.role !== "host" ? g.facilitatorId : null;
    }
    function ixGroup(s) {
        var g = breakoutActive(s) && ownBreakoutGroup(s);
        return g ? g.id : null;
    }
    function ixAllowed(s) {
        return s && s === ui.session && (s.role === "host" || s.admitted) && !!ixAuthority(s) &&
            (!ixLocal || (ixLocal.group === ixGroup(s) && ixLocal.authority === ixAuthority(s)));
    }
    function ixTransport(body) {
        // Never forward credentials to the configurable host bridge URL.
        return fetch(MCP_ROOM_URL, { method:"POST", credentials:"omit", cache:"no-store",
            redirect:"error", keepalive:body.action === "ix_leave", referrerPolicy:"no-referrer", headers:{"Content-Type":"application/json"},
            body:JSON.stringify(body) }).then(function (r) {
            if (!r.ok) {
                var error = new Error("Interaction unavailable");
                error.expired = [401,403,404,410].indexOf(r.status) >= 0;
                throw error;
            }
            return r.json();
        });
    }
    function ixRequest(x, action, fields) {
        return ixTransport(Object.assign({action:action, room_id:x.room, seat_id:x.session.me,
            reader:x.reader, recipient_code:x.code}, fields));
    }
    function ixReset(leave) {
        var x = ixLocal;
        ixLocal = null;
        ixWaiting = null;
        if (x) {
            clearTimeout(x.timer);
            if (leave) ixRequest(x,"ix_leave").catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:13106", e); });
            x.cards = null;
            x.reader = x.code = "";
            x.endpoint = x.peer = x.verify = null; x.drafts = {};
        }
        var host = ui.root && ui.root.querySelector("[data-ix]");
        if (host) host.textContent = "";
    }
    if (typeof window !== "undefined" && window.addEventListener) {
        window.addEventListener("pagehide", function () { ixReset(true); });
    }
    function ixStart(s) {
        if (!ixAllowed(s) || ixLocal || ixWaiting) return;
        ixWaiting = {session:s, nonce:randId("join"),group:ixGroup(s),authority:ixAuthority(s)};
        var msg = {nonce:ixWaiting.nonce,group:ixWaiting.group};
        /* raw timer: must survive bfcache/pagehide — watchdog: session-card wait latch */ setTimeout(function () {
            if (ixWaiting && ixWaiting.nonce === msg.nonce && ixAllowed(s)) {
                ixWaiting = null;
                status("No card connection. Ask the host to connect the chat, then try again.",true);
            }
        },15000);
        if (ixAuthority(s) === s.me) return ixOffer(s,s.me,msg);
        status("Requesting access to session cards…");
        var authority=ixAuthority(s);
        var pub;
        try { pub=directPeer(s,authority); } catch (_) { pub=null; }
        if (!pub) { ixWaiting=null; return status("Facilitator unavailable.",true); }
        pairwiseKey(s.pair.privateKey,pub).then(function (k) {
            return s.post("ix-request",msg,authority,k);
        }).catch(function () { status("Could not request cards.",true); });
    }
    function ixOffer(s, seat, msg) {
        var m = ui.mcp, target = s.members[seat];
        var group=breakoutActive(s) && ownBreakoutGroup(s);
        if (!ixAllowed(s) || ixAuthority(s) !== s.me || !m || !m.bindingId || m.stopped ||
            msg.group !== ixGroup(s) || (m.breakout ? m.breakout.group_id : null) !== ixGroup(s) ||
            (group && group.memberIds.indexOf(seat)<0) ||
            (seat !== s.me && (!target || !target.admitted || !target.pub))) {
            if (seat === s.me) status("Connect the chat facilitator first.",true);
            return;
        }
        return forwardFloorToMcp(true).then(function () {
            if (ui.mcp !== m || !ixAllowed(s)) return;
            return ixTransport({action:"ix_ticket",room_id:m.bindingId,host_secret:m.hostSecret,seat_id:seat});
        }).then(function (r) {
            if (!r || !r.ticket || ui.mcp !== m || !ixAllowed(s)) return;
            var offer = {nonce:msg.nonce,room:m.bindingId,ticket:r.ticket,group:msg.group};
            if (seat === s.me) return ixAccept(s,offer);
            if (s.members[seat] !== target || !target.admitted) return;
            return pairwiseKey(s.pair.privateKey,directPeer(s,seat)).then(function (k) {
                return s.post("ix-offer",offer,seat,k);
            });
        }).catch(function () { if (seat === s.me) status("Cards unavailable.",true); });
    }
    function ixAccept(s, msg) {
        if (!ixWaiting || ixWaiting.session !== s || msg.nonce !== ixWaiting.nonce ||
            ixWaiting.group !== ixGroup(s) || msg.group !== ixGroup(s) || ixWaiting.authority !== ixAuthority(s) ||
            !ixAllowed(s) || ixLocal) return;
        ixWaiting = null;
        var x = ixLocal = {session:s,room:msg.room,reader:ixToken(),code:null,cards:null,drafts:{},
            group:ixGroup(s),authority:ixAuthority(s)};
        return deviceEndpoint().then(function (endpoint) {
            if (ixLocal !== x) return {};
            x.endpoint = endpoint;
            x.code = endpoint.address;
            return ixRequest(x,"ix_join",{ticket:msg.ticket,protocol:"ix1"});
        }).then(function (r) {
            if (!r.joined) throw new Error();
            if (ixLocal === x) ixRefresh(x);
        }).catch(function () {
            if (ixLocal === x) { ixReset(false); renderLive(true); status("Could not join cards.",true); }
        });
    }
    function ixRefresh(x) {
        if (x !== ixLocal || x.busy) return;
        if (!ixAllowed(x.session)) { ixReset(true); return; }
        clearTimeout(x.timer);
        x.busy = true;
        ixRequest(x,"ix_poll").then(async function (r) {
            if (x !== ixLocal) return;
            if (!ixAllowed(x.session) || !Array.isArray(r.party) || !Array.isArray(r.recipient)) throw new Error();
            r.recipient = await openPrivateCards(x,r.recipient);
            if (ixLocal !== x || !ixAllowed(x.session)) return;
            r.recipient.forEach(function (c) {
                if (c && c.id && c.revision && !c.answered)
                    ixRequest(x,"ix_ack",{id:c.id,revision:c.revision}).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:13191", e); });
            });
            x.busy = false;
            if (JSON.stringify(x.cards) !== JSON.stringify(r)) {
                x.cards = r;
                var panel = ui.root && ui.root.querySelector("[data-ix]");
                if (panel) {
                    ixDrafts(panel);
                    panel.innerHTML = ixContent(x);
                    ixRestore(panel);
                }
            }
            x.timer = /* raw timer: must survive bfcache/pagehide — poll: session-card refresh loop */ setTimeout(function () { ixRefresh(x); },3200);
        }).catch(function (error) {
            if (x !== ixLocal) return;
            if (error && error.expired) {
                ixReset(false);
                renderLive(true);
                status("Session cards disconnected.");
                return;
            }
            x.busy = false;
            x.cards = null;
            var panel = ui.root && ui.root.querySelector("[data-ix]");
            if (panel) panel.textContent = "Session cards unavailable.";
            x.timer = /* raw timer: must survive bfcache/pagehide — poll: session-card refresh loop */ setTimeout(function () { ixRefresh(x); },6000);
        });
    }
    // Keep unsubmitted answers on this device across room rerenders.
    function ixDrafts(panel) {
        if (!panel || !ixLocal) return;
        panel.querySelectorAll("[data-ix-draft]").forEach(function (box) {
            ixLocal.drafts[box.dataset.ixDraft] = Array.from(box.querySelectorAll("input,textarea"),
                function (el) { return el.type === "radio" ? el.checked : el.value; });
        });
    }
    function ixRestore(panel) {
        if (!panel || !ixLocal) return;
        panel.querySelectorAll("[data-ix-draft]").forEach(function (box) {
            var draft=ixLocal.drafts[box.dataset.ixDraft];
            if (!draft) return;
            if (!box.querySelector("input,textarea")) { delete ixLocal.drafts[box.dataset.ixDraft]; return; }
            box.querySelectorAll("input,textarea").forEach(function (el,i) {
                if (el.type === "radio") el.checked=!!draft[i];
                else el.value=draft[i] || "";
            });
        });
    }
    function ixContent(x) {
        if (!x || !x.cards) return '<button class="action-btn" type="button" data-ix-action="join">Open session cards</button>';
        var html = (x.group ? '<h3 data-ui-tooltip="Interactive cards your subgroup facilitator sent. Answer inside each card below — the card itself is not a button. ' +
            'Replies go to the card creator’s chat; shared answers are visible to everyone who joins; cards expire at session close.">Subgroup cards</h3>' : '<h3 data-ui-tooltip="Interactive cards the facilitator sent to this room. Answer inside each card below — the card itself is not a button. Replies go to the card creator’s chat, including anyone who can see it; shared ' +
            'answers are visible to everyone who joins; party content is visible to the service; private cards require a local facilitator bridge; cards expire at session close; copies in chat may remain.">Session cards</h3>') +
            '<button class="action-btn" type="button" data-ix-action="leave">Disconnect cards</button>' +
            '<details><summary>🔒 Private AI connection</summary><p>For browser-only questions, use Private word. The optional AI connection needs a local bridge. Only give this public invitation to the intended facilitator using the local bridge. Compare the verification code directly before sharing sensitive replies. Their AI provider can read replies.</p><code style="overflow-wrap:anywhere">' +
            esc(x.endpoint && x.endpoint.id) + '</code>' +
            (x.verify ? '<p>Compare on both devices</p><code>'+esc(x.verify)+'</code><p><button type="button" data-ix-action="verify">Show verification QR</button></p>' : '')+'</details>';
        ["recipient","party"].forEach(function (scope) {
            x.cards[scope].forEach(function (c,index) {
                html += '<section class="sx-ix-card" data-ix-draft="'+scope+'-'+esc(c.id)+'-'+Number(c.revision)+'" data-ix-scope="'+scope+'" data-ix-index="'+index+'"><h4>'+
                    (scope === "recipient" ? "🔒 Private · " : "Party · ") + esc(c.title) + '</h4><p>'+esc(c.text)+'</p>';
                var open = c.status === "open" && !c.answered;
                if (c.kind === "map" && c.points && c.points.length) {
                    html += '<svg viewBox="-6 -6 112 112" aria-hidden="true" style="max-width:24rem;width:100%;border:1px solid currentColor">' +
                        c.points.map(function (point,i) {
                            return '<g transform="translate('+Number(point[0])+' '+Number(point[1])+')"><circle r="4" fill="currentColor"/><text text-anchor="middle" y="1.7" font-size="5" fill="Canvas">'+(i+1)+'</text></g>';
                        }).join("")+'</svg>';
                }
                if (c.kind === "allocation") html += '<p>Allocate exactly '+esc(c.budget)+' points.</p>';
                html += '<ol>'+c.rows.map(function (row,i) {
                    var label=esc(row);
                    if (c.points && c.points[i]) label+=' ('+esc(c.points[i][0])+'% across, '+esc(c.points[i][1])+'% down)';
                    if (open && c.kind === "choice") label='<label><input type="radio" name="ix-'+scope+'-'+index+'" value="'+i+'"> '+label+'</label>';
                    if (open && c.kind === "allocation") label='<label>'+label+' <input type="number" min="0" max="'+esc(c.budget)+'" step="1" value="0"></label>';
                    return '<li>'+label+'</li>';
                }).join("")+'</ol>';
                c.released.forEach(function (answer) {
                    html += '<p>Shared answer · '+esc(Array.isArray(answer) ? answer.map(function (v,i) {return c.rows[i]+" "+v;}).join(", ") : answer)+'</p>';
                });
                if (c.release === "together" && c.status === "open")
                    html += '<p>Release together when everyone has answered, or on host override. '+Number(c.pending_count||0)+(c.expected_count?' of '+Number(c.expected_count):'')+' answered so far; answers stay hidden until release. You can withdraw until then.</p>';
                if (open && scope === "party" && (c.release === "together" || !c.reply_key) && x.session.veil) {
                    html += '<p>Sharing is disabled while Veiled.</p>';
                } else if (open) {
                    if (c.kind !== "choice" && c.kind !== "allocation")
                        html += '<label>Your reply <textarea autocomplete="off" maxlength="1000"></textarea></label>';
                    if (c.release !== "together" && (scope === "recipient" || c.reply_key)) html += '<button type="button" class="action-btn" data-ix-action="facilitator">Send to creator’s chat only</button>';
                    if (scope === "party" && !x.session.veil)
                        html += '<button type="button" class="action-btn" data-ix-action="party">Share with everyone</button>';
                } else if (c.answered && c.status === "open" && c.release === "together") {
                    html += '<button type="button" class="action-btn" data-ix-action="withdraw">Withdraw answer</button>';
                } else if (c.status === "closed" && c.release === "together" && !c.released.length) {
                    html += "<p>Closed without release.</p>";
                } else html += c.answered ? '<p>Reply sent.</p>' : '<p>Closed.</p>';
                html += '</section>';
            });
        });
        return html;
    }
    function ixHtml(s) {
        if (!ixAllowed(s)) return "";
        return '<div data-ix>'+ixContent(ixLocal && ixLocal.session === s ? ixLocal : null)+'</div>';
    }
    function ixClick(t) {
        var op=t.getAttribute("data-ix-action"), x=ixLocal;
        if (op === "verify" && x && x.verify) {
            if (!window.QRCode || !window.QRCode.toDataURL) return status("Compare the displayed code directly.");
            return window.QRCode.toDataURL("capades-verify:"+x.verify,{width:220,margin:3}).then(function (url) {
                if (x !== ixLocal || !t.isConnected) return;
                var img=document.createElement("img");
                img.src=url;
                img.alt="Session verification code";
                t.replaceWith(img);
            }).catch(function () { status("Compare the displayed code directly."); });
        }
        if (op === "join") return ixStart(ui.session);
        if (op === "leave") { ixReset(true); renderLive(true); return; }
        if (!x || !x.cards || !ixAllowed(x.session)) return;
        var box=t.closest("[data-ix-scope]"), scope=box.dataset.ixScope, c=x.cards[scope][Number(box.dataset.ixIndex)];
        if (!c || c.status !== "open") return;
        if (op === "withdraw") {
            return ixRequest(x,"ix_reply",{op:"withdraw",id:c.id,expected_revision:c.revision,
                request_id:randId("withdraw"),audience:scope}).then(function () { ixRefresh(x); })
                .catch(function () { status("Could not confirm withdrawal. Check the card.",true); });
        }
        if (c.answered) return;
        if (op === "party" && (scope !== "party" || x.session.veil ||
            !window.confirm("Share your answer with everyone in this room, including people who join later?"))) return;
        var value;
        if (c.kind === "choice") {
            var checked=box.querySelector("input:checked");
            if (!checked) return status("Select an option first.",true);
            value=c.rows[Number(checked.value)];
        } else if (c.kind === "allocation") {
            value=Array.from(box.querySelectorAll("input"),function (n) { return n.valueAsNumber; });
            if (value.some(function (v) {return !Number.isInteger(v) || v<0;}) ||
                value.reduce(function (a,b) {return a+b;},0)!==c.budget) return status("Check the point total.",true);
        } else {
            value=box.querySelector("textarea").value.trim();
            if (!value) return status("Write a reply first.",true);
        }
        t.disabled=true;
        var request = {op:"respond",id:c.id,expected_revision:c.revision,
            request_id:randId("reply"),audience:scope,disclose_to:op};
        Promise.resolve().then(async function () {
            if (op === "facilitator") {
                if (!c.reply_key || (scope === "recipient" && c.reply_key !== x.peer)) throw new Error();
                request.box = await devicePack(scope === "party" ? await deviceEndpoint() : x.endpoint,c.reply_key,scope+"-reply",c.id,c.revision,value);
            } else if (op === "party" && scope === "party" && !x.session.veil) request.answer=value;
            else throw new Error();
            if (x !== ixLocal || !ixAllowed(x.session)) throw new Error();
            return ixRequest(x,"ix_reply",request);
        }).then(function (r) {
            if (x !== ixLocal) return;
            if (!r.accepted) throw new Error();
            delete x.drafts[box.dataset.ixDraft];
            box.textContent="Reply sent.";
            ixRefresh(x);
        }).catch(function () {
            if (x===ixLocal) { t.disabled=false; status("Could not confirm the reply. Check the card before retrying.",true); }
        });
    }

    function chooseRoomTopic(topicId) {
        var s = ui.session;
        if (!s || !topicId || !isMapTopic(topicId)) return;
        if (s.role === "host") { focusTopic(topicId, { source: "host" }); return; }
        if (isCohost(s)) { sendCohostIntent("focus_topic", { topicId: topicId }); return; }
        setLocalReview(s, topicId);
        renderLive(true);
        status("Showing " + topicLabel(topicId) + " on this device. " +
            "Suggest it to the facilitator to bring the room here.");
    }
    function setGuestFocus(on) {
        // A QR guest lands on the widget, not the whole Session
        // workbench: GibberWear, guide setup and every other card
        // leave the guest viewport while the room session lasts.
        if (document.body && document.body.classList) {
            document.body.classList.toggle("sx-room-guest-focus", !!on);
        }
        if (ui.root) ui.root.setAttribute("data-room-role", on ? "guest" : "");
    }
    /* The one scan-to-join QR, top-right of the room heading.
       Host/co-host only (same audience as the two removed copies,
       which rendered this identical joinLink payload). The slot
       keeps its fixed size from the moment the room is live, so
       the rating widget's spot does not move when rating starts. */
    function updateJoinQrTop() {
        var card = ui.root;
        if (!card) return;
        var slot = card.querySelector("[data-room-join-qr-top]");
        if (!slot) return;
        var s = ui.session;
        var show = !!(s && canControlRoom(s));
        card.classList.toggle("sx-room-can-control", show);
        var qrDisc = card.querySelector("[data-room-qr-disclosure]");
        if (qrDisc) qrDisc.hidden = !show;
        if (!show) {
            slot.hidden = true;
            slot.classList.remove("is-enlarged");
            slot.innerHTML = "";
            slot._qrLink = null;
            return;
        }
        slot.hidden = false;
        if (!slot.querySelector(".sx-room-qr-btn")) {
            slot.innerHTML = '<span class="sx-room-qr-label">Scan to join</span>' +
                '<button type="button" class="sx-room-qr-btn" ' +
                ' ' +
                'data-ui-tooltip="Scan to join. Tap to enlarge." ' +
                'aria-expanded="false" ' +
                'aria-label="Enlarge the QR code to join this room"></button>';
        }
        joinLink(s).then(function (link) {
            if (ui.session !== s || slot._qrLink === link) return;
            slot._qrLink = link;
            if (!window.QRCode || typeof window.QRCode.toDataURL !== "function") return;
            window.QRCode.toDataURL(link, { width: 300, margin: 2 })
                .then(function (url) {
                    if (ui.session !== s) return;
                    var btn = slot.querySelector(".sx-room-qr-btn");
                    if (btn) btn.innerHTML =
                        '<img alt="QR code to join this room" src="' + url + '">';
                }).catch(function () { /* link + code still work */ });
        });
    }
    function renderLive(force) {
        /* Hold-to-talk (Jason, 2026-12-21 23:29, facilitator
           not hearing him): re-rendering replaces the talk
           button under the finger, firing pointercancel and
           ending the hold before speech. Defer every render
           until release; endTalkHold renders then. */
        if (ui._talkHold) { ui._renderAfterTalk = true; return; }
        if (ixLocal && !ixAllowed(ixLocal.session)) ixReset(true);
        if (ixWaiting && (ixWaiting.session !== ui.session || ixWaiting.group !== ixGroup(ixWaiting.session))) ixWaiting=null;
        var card = ui.root;
        if (!card) return;
        var live = card.querySelector("[data-room-live]");
        var home = card.querySelector("[data-room-home]");
        var s = ui.session;
        if (!s) {
            setGuestFocus(false);
            updateJoinQrTop();
            live.hidden = true; home.hidden = false; ui.renderSig = "";
            setJoinEntryOpen(card, !!ui.joinEntryOpen);
            if (ui.clockTimer) { clearInterval(ui.clockTimer); ui.clockTimer = null; }
            return;
        }
        setGuestFocus(s.role !== "host");
        /* Agenda retry (Jason, 2026-12-21): binding only on
           Session-view entry meant one early failure (catalog
           or plan not ready) left the room agenda-less for the
           whole session. While host has no agenda and no live
           focus, retry quietly at most every 15s; bindAgenda
           itself no-ops when nothing is collectable. */
        if (s.role === "host" && !(s.agenda && s.agenda.topicIds.length) &&
            !ui._agendaBindBusy &&
            Date.now() - (ui._agendaBindAt || 0) > 15000) {
            ui._agendaBindAt = Date.now();
            ui._agendaBindBusy = true;
            bindAgendaToRoom({ quiet: true }).then(function () {
                ui._agendaBindBusy = false;
            }, function () { ui._agendaBindBusy = false; });
        }
        maybeAutoVoice();
        updateJoinQrTop();
        home.hidden = true;
        live.hidden = false;
        var labels = flankLabels();
        // Covers a tab that joined before this fix / profile was
        // switched to a sample mid-room: never leave an admitted
        // phone with a silently disabled widget.
        var identity = syncOwnIdentity(s);
        var pid = identity.pid;
        var visualSig = null;
        if (s.visual && s.visual.svg) {
            var visualHash = 5381;
            for (var vi = 0; vi < s.visual.svg.length; vi++) {
                visualHash = ((visualHash << 5) + visualHash +
                    s.visual.svg.charCodeAt(vi)) | 0;
            }
            visualSig = [s.visual.kind, s.visual.topicId,
                s.visual.alt, s.visual.svg.length, visualHash];
        } else if (s.visual) {
            visualSig = [s.visual.kind, s.visual.topicId];
        }
        var sig = JSON.stringify({
            privateWords: (s.whispers || []).length,
            role: s.role, cohost: isCohost(s), consoleOnly: isConsoleOnly(s),
            admitted: !!s.admitted, rejected: !!s.rejected,
            step: s.step, focus: s.focus, pending: s.pendingFocus,
            pendingConfig: s.pendingConfig, breakout: s.breakout, voice: s.voice,
            visual: visualSig,
            agenda: s.agenda, questions: s.questions, pid: pid,
            identity: [identity.name, identity.uuid, identity.recording, identity.reason],
            mcpBinding: ui.mcp && ui.mcp.bindingId ? ui.mcp.bindingId : null,
            timer: [s.agendaStartedAt, s.agendaPausedElapsed],
            agendaPreview: s.agendaPreview || null,
            pendingAdvance: s.pendingAgendaAdvance || null,
            agendaSignals: s.agendaSignals || null,
            localReview: s.localReviewTopicId || null,
            comments: (s.comments || []).length,
            roomMessages: (s.roomMessages || []).length,
            facilitatorLog: facilitatorBridgeState().log.map(
                function (e) { return [e.id, e.state]; }),
            facilitatorOn: facilitatorBridgeState().on,
            voiceErrors: [ui._facilitatorVoiceError || null,
                ui._voiceEnableError || null,
                ui._voiceJoinError || null,
                ui._providerDegrade || null],
            share: s.share, veil: !!s.veil,
            waitingReason: s.waitingReason || null,
            door: s.doorState ? s.doorState.roomCap : null,
            roomCap: s.role === "host" ? roomCapState(s)
                : (s.info && s.info.roomCap) || null,
            members: Object.keys(s.members).sort().map(function (id) {
                var m = s.members[id];
                return [id, m.name, m.admitted, !!m.consoleOnly, !!m.activeSurface, isCohost(s, id),
                    m.waitingReason || null,
                    m.prereg && m.prereg.status, m.prereg && m.prereg.entryId];
            })
        });
        if (!force && sig === ui.renderSig && live.querySelector("[data-room-members]")) {
            // Rating/completion polls update the roster only; never
            // remount the widget under someone's finger.
            live.querySelector("[data-room-members]").innerHTML = membersHtml(s, labels);
            updateGroupOverlayPanel();
            updateGhostPanel();
            updateReasonPanel();
            updateNudgePanel();
            updateMcpPanel();
            return;
        }
        ui.renderSig = sig;
        var controlsDrawerEl = live.querySelector("[data-room-controls-drawer]");
        var controlsWasOpen = controlsDrawerEl ? !!controlsDrawerEl.open
            : canControlRoom(s) &&
              (function () { try { return sxLocalStore().get("sxControlsDrawerOpen") !== "0"; } catch (e) { return true; } })();
        var agendaWasOpen = guideAgendaWasOpen();
        if (!live._widgetDiscWired) {
            live._widgetDiscWired = true;
            live.addEventListener("toggle", function (ev) {
                if (!ev.target || !ev.target.matches) return;
                var key = ev.target.matches("[data-room-widget-disclosure]")
                    ? "sxWidgetDisclosureOpen"
                    : ev.target.matches("[data-room-pulse-disclosure]")
                    ? "sxPulseDisclosureOpen"
                    : ev.target.matches("[data-room-facilitator-disclosure]")
                    ? "sxFacilitatorDisclosureOpen"
                    : ev.target.matches("[data-room-controls-drawer]") &&
                      !ev.target.matches("[data-room-details]")
                    ? "sxControlsDrawerOpen" : null;
                if (key) {
                    try { sxLocalStore().set(key, ev.target.open ? "1" : "0"); } catch (e) { /* storage unavailable: default stands */ }
                }
            }, true);
        }
        var pulseDiscEl = live.querySelector("[data-room-pulse-disclosure]");
        if (pulseDiscEl) ui._pulseDisclosureOpen = !!pulseDiscEl.open;
        var html = "";
        var playByPlayHtml = "";
        var headerHtml = "", agendaHtml = "", rosterHtml = "",
            pendingHtml = "", topicHtml = "", receiptHtml = "",
            hostHtml = "", leaveHtml = "";
        if (s.rejected) {
            html += '<p class="safety-hint">The host did not admit you to this room.</p>' +
                '<div class="safety-row"><button type="button" class="action-btn" data-room-leave>Back</button></div>';
            var qrHomeEl = card.querySelector(".sx-room-head");
            var qrDiscHome = card.querySelector("[data-room-qr-disclosure]");
            if (qrDiscHome && qrHomeEl && qrDiscHome.parentElement !== qrHomeEl) qrHomeEl.appendChild(qrDiscHome);
            live.innerHTML = html;
        /* Agenda + Back/Next: one home, the play-by-play drawer
           (Jason, 2026-12-21). The agenda disclosure and the
           play-by-play were the same steps twice. */
        writeGuideSlot(playByPlayHtml);
            return;
        }
        headerHtml = headerPanel(s);
        var _identityPanel = identityPanel(s, identity, labels);
        var identityHtml = _identityPanel.identityHtml,
            bindingHtml = _identityPanel.bindingHtml,
            lobbyHtml = _identityPanel.lobbyHtml,
            expectedHtml = _identityPanel.expectedHtml;
        rosterHtml = _identityPanel.rosterHtml;
        var _doorPanel = doorPanel(s);
        var waitingHtml = _doorPanel.waitingHtml,
            waitingCount = _doorPanel.waitingCount;
        pendingHtml = _doorPanel.pendingHtml;
        var _topicPanel = topicPanel(s);
        topicHtml = _topicPanel.topicHtml;
        var q2 = _topicPanel.q2,
            foreignRec = _topicPanel.foreignRec;
        /* Silent nudge: no disclosure triangle (Jason,
           2026-12-22) — controls sit open; nudgeHtml carries
           its own heading + tooltip. */
        var nudge = nudgeHtml(s);
        var shareHtml = sharingHtml(s);
        if (!isConsoleOnly(s)) receiptHtml += '<div class="safety-row">' +
            '<button type="button" class="action-btn" data-room-own-receipt data-ui-tooltip="' +
            (identity.recording ? "Your own room-topic ratings only; unrated stays absent."
                : "Not recording — load your own profile to export a receipt.") + '"' +
            (identity.recording ? "" : " disabled") +
            ">Copy my room receipt</button></div>" +
            '<textarea data-room-receipt-fallback hidden readonly rows="6" style="width:100%" aria-label="Your room receipt for manual copy"></textarea>';
        /* No Back/Next, no Focus-topic pulldown, no Show on
           every phone, no Start agenda timer button (Jason,
           2026-12-21): Coming up rows preview locally, Focus
           room here moves the room, facilitator voice
           start/stop runs the agenda clock, Reset lives in
           Guide. hostDetailsHtml stays as the empty slot. */
        var hostDetailsHtml = "";
        {
            leaveHtml = '<div class="safety-row"><button type="button" class="action-btn" data-room-leave data-ui-tooltip="Leave only; the room persists for return.">Leave room</button></div>';
        }
        if (topicHtml) {
            var widgetOpen = true;
            try { widgetOpen = sxLocalStore().get("sxWidgetDisclosureOpen") !== "0"; } catch (e) { /* storage unavailable: default stands */ }
            /* Live focus: widget must not stay gone behind a
               persisted collapse while listening (Jason,
               2026-12-22). */
            if (s.focus && s.focus.topicId) widgetOpen = true;
            topicHtml = '<details class="sentinel-disclosure" data-room-widget-disclosure' +
                (widgetOpen ? " open" : "") +
                '><summary data-ui-tooltip="The current topic widget. Collapse it to make room; your rating is kept.">Topic widget ' +
                '<button type="button" class="action-btn" data-room-sources-toggle aria-expanded="false" ' +
                'data-ui-tooltip="Stored sources for the reasons actively being discussed; absent sources stay absent, never invented.">Sources</button></summary>' +
                topicHtml + "</details>";
        }
        html = assemblePanel(s, { identity: identity,
            controlsWasOpen: controlsWasOpen,
            waitingCount: waitingCount, headerHtml: headerHtml,
            lobbyHtml: lobbyHtml, waitingHtml: waitingHtml,
            pendingHtml: pendingHtml, hostHtml: hostHtml,
            hostDetailsHtml: hostDetailsHtml,
            expectedHtml: expectedHtml, rosterHtml: rosterHtml,
            receiptHtml: receiptHtml, leaveHtml: leaveHtml,
            topicHtml: topicHtml, identityHtml: identityHtml,
            bindingHtml: bindingHtml, shareHtml: shareHtml,
            nudge: nudge });
        playByPlayHtml = guidePlayByPlayHtml(s, agendaWasOpen);
        writeGuideSlot(playByPlayHtml);
        if (ixLocal) ixDrafts(card);
        var prevText = card.querySelector("[data-room-whisper-text]");
        var prevTarget = card.querySelector("[data-room-whisper-target]");
        var sameSession = live._privateOwner === s.me;
        if (sameSession) card.querySelectorAll("[data-answer-draft]").forEach(function (field) {
            var q = s.whispers.find(function (w) { return w.question && !w.mine && w.clientId === field.dataset.answerDraft; });
            if (q && !q.answered) q.draft = field.value;
        });
        live._privateOwner = s.me;
        /* Rescue the persistent QR node before the rewrite
           destroys its slot, then move it into the fresh
           Room controls slot (or back to the heading home
           when this render has no controls slot). */
        var qrDiscEl = card.querySelector("[data-room-qr-disclosure]");
        var headEl = card.querySelector(".sx-room-head");
        if (qrDiscEl && headEl && qrDiscEl.parentElement !== headEl) headEl.appendChild(qrDiscEl);
        /* Capture feed scroll BEFORE any rewrite: the
           transcript slot had no preservation at all, so
           every re-render jumped it to the top (Jason,
           2026-12-22); Respond captured after the live
           rewrite. Near-bottom pins to newest, scrolled-up
           readers keep their place. */
        function feedScrollState(el) {
            return el ? {
                top: el.scrollTop,
                nearBottom: el.scrollHeight - el.scrollTop -
                    el.clientHeight < 48
            } : null;
        }
        function restoreFeedScroll(el, state) {
            if (el) el.scrollTop =
                !state || state.nearBottom
                    ? el.scrollHeight : state.top;
        }
        var respondFeedState = feedScrollState(
            document.querySelector("[data-room-respond-history]"));
        var transcriptFeedState = feedScrollState(
            document.querySelector(
                "#gwTranscriptSlot [data-room-transcript-feed]"));
        live.innerHTML = consentCharterPopupHtml(s) + html;
        var respondSlotEl = document.getElementById("gwRespondSlot");
        if (respondSlotEl) respondSlotEl.innerHTML = respondHtml(s) ||
            '<p class="safety-hint">Join a room and the response forms appear here.</p>';
        restoreFeedScroll(document.querySelector(
            "[data-room-respond-history]"), respondFeedState);
        var transcriptSlotEl =
            document.getElementById("gwTranscriptSlot");
        if (transcriptSlotEl) transcriptSlotEl.innerHTML =
            transcriptHtml(s) ||
            '<p class="safety-hint">Join a room and the timed transcript appears here.</p>';
        restoreFeedScroll(document.querySelector(
            "#gwTranscriptSlot [data-room-transcript-feed]"),
            transcriptFeedState);
        var qrSlotEl = live.querySelector("[data-room-qr-slot]");
        if (qrDiscEl && qrSlotEl) qrSlotEl.appendChild(qrDiscEl);
        updateJoinQrTop();
        /* Author drag-arrange (10h12): re-apply this device's
           saved panel order/columns after every rewrite. */
        if (window.__SX_SENTINEL_ARRANGE && window.__SX_SENTINEL_ARRANGE.apply) {
            window.__SX_SENTINEL_ARRANGE.apply(live);
        }
        var nextText = card.querySelector("[data-room-whisper-text]");
        var nextTarget = card.querySelector("[data-room-whisper-target]");
        if (sameSession && prevTarget && nextTarget) nextTarget.value = prevTarget.value;
        if (sameSession && prevText && nextText && !!prevTarget === !!nextTarget) nextText.value = prevText.value;
        if (sameSession) card.querySelectorAll("[data-answer-draft]").forEach(function (field) {
            var q = s.whispers.find(function (w) { return w.question && !w.mine && w.clientId === field.dataset.answerDraft; });
            if (q && !q.answered) field.value = q.draft || "";
        });
        if (ixLocal) ixRestore(card);

        var widgetHost = live.querySelector("[data-room-canonical-widget]");
        if (widgetHost && q2) {
            var mounted = false;
            if (window.SX && typeof window.SX.sxMountCanonicalWidget === "function") {
                mounted = window.SX.sxMountCanonicalWidget(widgetHost, q2.id,
                    foreignRec ? homeProfilePid(foreignRec.skin) : pid, {
                    foreignTopic: foreignRec || undefined,
                    hideIdentity: true, // persistent Recording-as line sits directly above the widget
                    ghost: ghostWidgetOverlay(ownGhostProposal(q2.id)),
                    deferWrites: function () { return !!ownGhostProposal(q2.id); },
                    onProvisional: function (raw, detail) {
                        var proposal = ownGhostProposal(q2.id);
                        if (!proposal) return;
                        proposal.adjusted = { raw: raw, detail: detail };
                        updateGhostPanel();
                    },
                    onWrite: function () { queueCanonicalSend(q2.id); },
                    onRelease: function () {
                        if (!ownGhostProposal(q2.id)) queueCanonicalSend(q2.id);
                    },
                    /* Pole-tip reasons: live Steward highlight state
                       vs own influential selection, kept distinct.
                       Tap alone sends nothing; toggleInfluentialReason
                       stores privately and offers Signal Steward for
                       undiscussed picks exactly as the list did. */
                    getReasonState: function (reasonId, poleKey, flank) {
                        var cur = s.reasonHighlights[q2.id] || null;
                        var key = reasonId + "|" + flank;
                        var activeRef = null, historyRef = null, isCurrent = false;
                        (cur ? cur.reasons : []).forEach(function (r) {
                            if (reasonHighlightKey(r) === key) activeRef = r;
                        });
                        (cur ? cur.historyReasons || cur.reasons : []).forEach(function (r) {
                            if (reasonHighlightKey(r) === key) historyRef = r;
                        });
                        (cur ? cur.currentReasons || [] : []).forEach(function (r) {
                            if (reasonHighlightKey(r) === key) isCurrent = true;
                        });
                        try { if (typeof window !== "undefined" && window.SX && window.SX.sxStats) window.SX.sxStats.reasonExposure(q2.id, reasonId, poleKey, flank, historyRef ? historyRef.state : "shown"); } catch (e) { if (typeof window !== "undefined" && window.SX) window.SX.sxErrLog("stats-hook", e); }
                        var w = ownReasonWeights(q2.id)[reasonId];
                        var proposal = ownGhostProposal(q2.id);
                        var inferred = null;
                        (proposal ? proposal.reasons : []).forEach(function (r) {
                            if (r.reasonId === reasonId && r.flank === flank) inferred = r;
                        });
                        return {
                            selected: !!(w && w.source === "manual" &&
                                Number(w.weight) > 0 && (!w.flank || w.flank === flank)),
                            inferred: !!inferred,
                            inferredIncluded: !inferred || inferred.included !== false,
                            highlightState: historyRef ? historyRef.state : null,
                            current: isCurrent,
                            highlightSeq: cur && cur.seq != null ? cur.seq : null,
                            earlier: !!historyRef && !isCurrent,
                            flash: (s._flashReasonKeys[q2.id + "|" + key] || 0) > Date.now()
                        };
                    },
                    onReasonToggle: function (ref) {
                        return toggleInfluentialReason(ref);
                    }
                });
            }
            if (!mounted) widgetHost.textContent = q2.label + " — widget library unavailable; rate from the Hot List.";
        }
        var updateClock = function () {
            var slot = document.getElementById("gwRoomAgendaSlot");
            var clock = (slot &&
                slot.querySelector("[data-room-clock]")) ||
                live.querySelector("[data-room-clock]");
            if (!clock || !s.agenda) return;
            var elapsed = agendaElapsedSec(s);
            clock.textContent = elapsed == null ? "" :
                "Agenda clock " + fmtClock(elapsed)
                + (s.agendaPausedElapsed != null ? " (paused)" : "")
                + (s.clockSource === "server" ? " · server clock"
                    : s.clockSource === "local" ? " · host-device timer (server clock unavailable)" : "");
        };
        updateClock();
        if (ui.clockTimer) clearInterval(ui.clockTimer);
        ui.clockTimer = /* raw timer: must survive bfcache/pagehide — clock: room clock, re-arms only on render/join */ setInterval(function () {
            if (ui.session !== s) { clearInterval(ui.clockTimer); ui.clockTimer = null; return; }
            updateClock();
            tickAgendaTimer();
        }, 1000);

        if (canControlRoom(s)) {
            joinLink(s).then(function (link) {
                var linkEl = live.querySelector("[data-room-link]");
                if (linkEl) linkEl.textContent = "Join link: " + link;
            });
        }
    }

    /* Refresh restore: a persisted active room rejoins itself
       at boot -- participant through the ordinary lookup+join
       path with the stored choices, host by rebuilding the host
       session on the same code/seat and re-posting door/info.
       A fresh join fragment wins over the stored record. */
    function restoreActiveRoom() {
        if (ui.session || ui.pendingJoin || ui._restoringRoom) return false;
        var frag = parseFragment();
        if (frag.room && frag.k) return false;
        var rec = readActiveRoom();
        if (!rec || !ui.root) return false;
        if (window.SX && typeof window.SX.sxOpenSentinel === "function") {
            window.SX.sxOpenSentinel();
        }
        ui._restoringRoom = true;
        if (rec.role === "host") { restoreHostRoom(rec); return true; }
        setJoinEntryOpen(ui.root, true);
        var codeEl = ui.root.querySelector("[data-room-code]");
        if (codeEl) codeEl.value = rec.code;
        lookupRoom(rec.code, rec.phrase, rec.rawKey, { restore: rec });
        ui._restoringRoom = false;
        return true;
    }
    function restoreHostRoom(rec) {
        var s = new Session("host");
        s.code = rec.code;
        s.name = rec.name || "Host";
        s.phrase = rec.phrase;
        s.ratingParticipation = false;
        s.profileUuid = null;
        s.me = seatIdFor("host", s.code, null).id;
        s.hostId = s.me;
        var attempt = 0;
        /* The relay has lost this room (expired, or the opening
           info/door posts never landed): the host re-registers
           the same code under the same seat — relay create by
           the same host is a heartbeat, and a gone room simply
           registers again — then re-posts info/door/join below.
           Without this, restore failed identically on every
           refresh (Jason, 2026-12-21). A code another host has
           taken since is unrecoverable: clear the stale record
           instead of looping on it. */
        function healLostRoom(lastSeen) {
            return relay({ action: "create", room: s.code,
                host: s.me }).then(function (res) {
                if (!res.ok) {
                    if (res._status === 409) {
                        throw { _roomCodeTaken: true };
                    }
                    throw res;
                }
                s.lastSeen = lastSeen || 0;
                s.info = { approval: false, distribution: "host",
                    sharing: { defaultAudience: "group",
                        maxAudience: "group",
                        scopes: ["agenda", "all"],
                        veilOverrides: true },
                    questions: [], agenda: null,
                    hostName: s.name, hostConsoleOnly: true,
                    hostAssignment: { hostSeatId: s.me,
                        cohostSeatIds: [], seq: 1 } };
                s.agenda = null;
                s.questions = [];
                s.hostAssignment = cloneJson(s.info.hostAssignment);
                return null;
            });
        }
        function tryRestore() {
            attempt++;
            return keyFromPhrase(rec.phrase, s.code).then(function (key) {
                s.key = key;
                return relay({ action: "poll", room: s.code, me: s.me,
                    after: 0, door_latest: true });
            }).then(function (res) {
                if (!res.ok) {
                    if (res._status === 404) return healLostRoom(0);
                    throw res;
                }
                var infoEnvs = (res.envelopes || []).filter(function (e) {
                    return e.kind === "info";
                });
                var doorEnvs = (res.envelopes || []).filter(function (e) {
                    return e.kind === "door";
                });
                var env = infoEnvs[infoEnvs.length - 1] ||
                    doorEnvs[doorEnvs.length - 1];
                if (!env) return healLostRoom(res.last || 0);
                s.lastSeen = res.last || 0;
                return open(s.key, env);
            }).then(function (info) {
                if (info) {
                    s.info = info.door ? (s.info || {}) : info;
                    s.agenda = info.agenda ?
                        normalizeAgenda(info.agenda) : null;
                    s.questions = info.questions ||
                        agendaQuestions(s.agenda);
                    if (info.hostAssignment) {
                        applyHostAssignment(s, info.hostAssignment);
                    }
                }
                return makeKeyPair();
            }).then(function (pair) {
                s.pair = pair;
                return exportPub(pair);
            }).then(function (pub) {
                s.info = s.info || {};
                s.info.hostPub = pub;
                s.info.hostName = s.name;
                s.info.hostConsoleOnly = true;
                s.info.questions = s.questions;
                s.info.agenda = s.agenda;
                s.share = defaultShareConsent();
                s.veil = false;
                s.onNewAdmitted = function () { sendShareSnapshot(s); };
                ui.session = s;
                s.onChange = renderLive;
                s.onError = function (m) { status(m, true); };
                var self = s.member(s.me);
                self.name = s.name; self.admitted = true;
                self.profileUuid = null; self.consoleOnly = true;
                self.authority = "none";
                self.share = cloneJson(s.share); self.veil = false;
                syncRoomCapInfo(s);
                s.startPolling();
                return s.post("info", s.info)
                    .catch(function () { return null; });
            }).then(function () {
                return postDoorState(s)
                    .catch(function () { return null; });
            }).then(function () {
                return postJoin(s, {})
                    .catch(function () { return null; });
            }).then(function () {
                ui._restoringRoom = false;
                restoreMcpBinding();
                renderLive();
                status("Room " + s.code +
                    " restored after refresh — you are hosting again.");
            }).catch(function (err) {
                if (err && err._roomCodeTaken) {
                    ui._restoringRoom = false;
                    clearActiveRoom();
                    status("Your previous room code is in use by " +
                        "another host now — start a new room to " +
                        "continue.", true);
                    return;
                }
                /* Transient relay trouble retries here, in-page,
                   instead of sending the user through a refresh
                   that hits the same failure. The record is kept
                   either way (Jason, 2026-12-21): it expires in
                   7 days and Leave clears it. */
                if (attempt < 4) {
                    status("Restoring your room " + s.code +
                        "… retrying.");
                    return new Promise(function (resolve) {
                        sxTimers().setTimeout(resolve,
                            1500 * attempt);
                    }).then(tryRestore);
                }
                ui._restoringRoom = false;
                status("Your previous room could not be restored " +
                    "— start or join a room to continue. The saved " +
                    "room record is kept, so reopening this page " +
                    "tries again.", true);
            });
        }
        tryRestore();
    }

    /* ---------- boot ---------- */
    function boot() {
        buildUi();
        restoreActiveRoom();
        /* Agenda by default (Jason, 2026-12-18): entering Session
           auto-binds the Setter/Scribe plan as the room agenda —
           no Open-plan or Bind button. Quiet when no plan exists;
           never replaces an agenda already live on a topic. */
        var safetyEl = document.getElementById("safetyDialog");
        if (safetyEl && typeof MutationObserver === "function") {
            new MutationObserver(function () {
                if (!safetyEl.hasAttribute("open")) return;
                if (!ui.root) buildUi();
                if (!ui.root) return;
                if (!ui.session) restoreActiveRoom();
                if (ui.session && ui.session.role === "host") bindAgendaToRoom({ quiet: true });
                else if (!ui.session) useAgenda(ui.root, { quiet: true });
            }).observe(safetyEl, { attributes: true, attributeFilter: ["open"] });
        }
        // A QR scan while the app is already open on this device
        // changes only the fragment; enter the room the same way.
        window.addEventListener("hashchange", function () {
            if (!ui.root) buildUi();
            maybeAutoJoinFromFragment();
        });
        // The Session view may be built after this module loads.
        if (!document.getElementById("sxSentinelRoom")) {
            var tries = 0;
            var iv = /* raw timer: must survive bfcache/pagehide — boot poll: build sentinel UI */ setInterval(function () {
                buildUi();
                if (!ui.session) restoreActiveRoom();
                if (document.getElementById("sxSentinelRoom") || ++tries > 40) clearInterval(iv);
            }, 500);
        }
    }

        return {
            ixLocal: ixLocal, ixWaiting: ixWaiting, ixToken: ixToken,
            ixAuthority: ixAuthority, ixGroup: ixGroup, ixAllowed: ixAllowed,
            ixTransport: ixTransport, ixRequest: ixRequest, ixReset: ixReset,
            ixStart: ixStart, ixOffer: ixOffer, ixAccept: ixAccept,
            ixRefresh: ixRefresh, ixDrafts: ixDrafts, ixRestore: ixRestore,
            ixContent: ixContent, ixHtml: ixHtml, ixClick: ixClick,
            chooseRoomTopic: chooseRoomTopic, setGuestFocus: setGuestFocus, updateJoinQrTop: updateJoinQrTop,
            renderLive: renderLive, restoreActiveRoom: restoreActiveRoom, restoreHostRoom: restoreHostRoom,
            boot: boot
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_LIVE_CORE = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_LIVE_CORE = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
