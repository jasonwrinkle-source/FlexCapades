/* ================================================================
   10h55a-sentinel-ix-cards.js — Session room, verbatim split batch (2026-12-22):
   ix session cards (reconvene filter-up). Bodies moved
   verbatim from 10h55-sentinel-live-core.js; ixLocal/ixWaiting
   state lives here and is read live through getters (the
   facade's renderLive previously read the same closure vars).
   Loaded before the facade in the bundle; required directly
   under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var MCP_ROOM_URL = deps.MCP_ROOM_URL,
            Session = deps.Session,
            breakoutActive = deps.breakoutActive,
            deviceEndpoint = deps.deviceEndpoint,
            devicePack = deps.devicePack,
            directPeer = deps.directPeer,
            el = deps.el,
            esc = deps.esc,
            forwardFloorToMcp = deps.forwardFloorToMcp,
            open = deps.open,
            openPrivateCards = deps.openPrivateCards,
            ownBreakoutGroup = deps.ownBreakoutGroup,
            pairwiseKey = deps.pairwiseKey,
            randId = deps.randId,
            relay = deps.relay,
            status = deps.status,
            ui = deps.ui,
            renderLive = deps.renderLive;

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

        return {
            get ixLocal() { return ixLocal; },
            get ixWaiting() { return ixWaiting; },
            clearIxWaiting: function () { ixWaiting = null; },
        ixToken: ixToken, ixAuthority: ixAuthority, ixGroup: ixGroup, ixAllowed: ixAllowed,
            ixTransport: ixTransport, ixRequest: ixRequest, ixReset: ixReset, ixStart: ixStart,
            ixOffer: ixOffer, ixAccept: ixAccept, ixRefresh: ixRefresh, ixDrafts: ixDrafts,
            ixRestore: ixRestore, ixContent: ixContent, ixHtml: ixHtml, ixClick: ixClick
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_IX_CARDS = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_IX_CARDS = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
