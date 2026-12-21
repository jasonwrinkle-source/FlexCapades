/* 10k-life-groups.js — life groups (Jason, 2026-12-21).
   Breakout groups are the default, formed through the cast
   builder, temporary and coordinated through the cast. A breakout
   may become a persistent life group if the group deems it proper:
   the host may declare intent (gentle obligation, trial horizon),
   the co-host surfaces the possibility by judgement of the
   session, members individually opt in quietly. NO user vote on
   forming — users vote only on reconvene time and place. Silence
   is not consent; leaving is unobtrusive, back to the general
   pool, no announcement. Life-group records live server-side
   (mcp/life-groups.php) tied to a congregation/assembly and
   survive between sessions; this panel is a window onto them,
   not device-local state. Strangers are never assigned into a
   life group by the cast builder — trust and continuity are the
   purpose. Visitors are guest seats, personally invited only.
   Thin sessions (1-2 members) merge with another life group for
   that session or sit out with the large group — never topped
   up with strangers, and neither life group dissolves. */
(function () {
    "use strict";

    var _sxHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));
    var sxLocalStore = _sxHelpers.sxLocalStore,
        sxDisclosureHtml = _sxHelpers.sxDisclosureHtml,
        sxTooltipAttr = _sxHelpers.sxTooltipAttr;
    var MIN_VIABLE = 3;
    /* esc: canonical family escaper from 10h0 (Phase 1
       slice D). The local copy omitted ' -> &#39;; output is
       render-identical, safer in attributes. */
    var esc = _sxHelpers.esc;
    /* Cast planning. Input: full roster keys the host dumped,
       existing life groups [{id,label,memberKeys,guestKeys}]
       (guests personally invited, already admitted), options
       {size}. Output sessions: life sessions keep members paired
       (guests ride along as guest seats), thin life groups merge
       pairwise for the session or sit out, everyone else forms
       breakout groups balanced by size. A roster key who is a
       life-group member is never placed in a breakout, and a
       non-member is never placed in a life session. */
    function planCast(roster, lifeGroups, opts) {
        opts = opts || {};
        var size = Math.max(3, Math.min(20,
            Math.floor(Number(opts.size) || 5)));
        roster = (roster || []).map(String).filter(Boolean);
        var present = {};
        roster.forEach(function (k) { present[k] = true; });
        var claimed = {};
        /* Split dimension: when the age split runs, age life
           groups pair; processing groups do not constrain it.
           One life group per type per person. */
        if (opts.splitType) {
            lifeGroups = (lifeGroups || []).filter(function (g) {
                return (g.type || g.group_type || "general") ===
                    opts.splitType;
            });
        }
        var life = (lifeGroups || []).map(function (g) {
            var members = (g.memberKeys || []).map(String)
                .filter(function (k) {
                    return present[k] && !claimed[k]; });
            members.forEach(function (k) { claimed[k] = true; });
            var guests = (g.guestKeys || []).map(String)
                .filter(function (k) {
                    return present[k] && !claimed[k]; });
            guests.forEach(function (k) { claimed[k] = true; });
            return { id: g.id, label: g.label || g.id,
                memberKeys: members, guestKeys: guests };
        }).filter(function (g) { return g.memberKeys.length; });
        var sessions = [], thin = [];
        life.forEach(function (g) {
            if (g.memberKeys.length >= MIN_VIABLE) {
                sessions.push({ kind: "life", groupIds: [g.id],
                    label: g.label, memberKeys: g.memberKeys,
                    guestKeys: g.guestKeys });
            } else thin.push(g);
        });
        /* Thin groups merge with each other for this session
           only; neither dissolves. A lone thin group sits out
           with the large group rather than taking strangers. */
        var sitOut = [];
        for (var i = 0; i + 1 < thin.length; i += 2) {
            var a = thin[i], b = thin[i + 1];
            sessions.push({ kind: "life-merged",
                groupIds: [a.id, b.id],
                label: a.label + " + " + b.label,
                memberKeys: a.memberKeys.concat(b.memberKeys),
                guestKeys: a.guestKeys.concat(b.guestKeys),
                note: "merged for this session only; neither " +
                    "life group dissolves" });
        }
        if (thin.length % 2 === 1) {
            var last = thin[thin.length - 1];
            sitOut.push({ groupId: last.id, label: last.label,
                memberKeys: last.memberKeys,
                guestKeys: last.guestKeys,
                note: "too thin this session — joins the large " +
                    "group; never topped up with strangers" });
        }
        var pool = roster.filter(function (k) { return !claimed[k]; });
        var count = pool.length
            ? Math.max(1, Math.ceil(pool.length / size)) : 0;
        var breakouts = [];
        for (var j = 0; j < count; j++) {
            breakouts.push({ kind: "breakout",
                label: "Breakout " + (j + 1), memberKeys: [],
                guestKeys: [] });
        }
        pool.forEach(function (k, idx) {
            breakouts[idx % count].memberKeys.push(k);
        });
        var all = sessions.concat(breakouts);
        /* Physical spots (hybrid congregation): host-defined
           tables/rooms/corners with capacity. Life groups keep
           their preferred spot week to week when it fits;
           remaining sessions take the smallest fitting spot.
           Virtual members join that subgroup's room; in-person
           phones show where to physically go. */
        var spots = (opts.spots || []).map(function (sp) {
            return { label: String(sp.label || ""),
                capacity: Math.max(1, Number(sp.capacity) || 10),
                taken: false };
        }).filter(function (sp) { return sp.label; });
        var preferred = {};
        (lifeGroups || []).forEach(function (g) {
            if (g.preferredSpot) preferred[g.id] = g.preferredSpot;
        });
        var headcount = function (sess) {
            return sess.memberKeys.length + sess.guestKeys.length;
        };
        all.forEach(function (sess) {
            var want = (sess.groupIds || [])
                .map(function (id) { return preferred[id]; })
                .filter(Boolean)[0];
            var spot = spots.filter(function (sp) {
                return !sp.taken && sp.label === want &&
                    sp.capacity >= headcount(sess);
            })[0] || spots.filter(function (sp) {
                return !sp.taken && sp.capacity >= headcount(sess);
            }).sort(function (a, b) {
                return a.capacity - b.capacity; })[0] || null;
            if (spot) { spot.taken = true; sess.spot = spot.label; }
            else sess.spot = null;
        });
        return { sessions: all, sitOut: sitOut, pool: pool };
    }
    function storeKey(s) {
        return "sx_lifegroup_" + String((s && s.code) || "room");
    }
    function loadState(s) {
        if (s._lg) return s._lg;
        var st = { congregationId: null, hostKey: null,
            groupId: null, joinToken: null, cohostKey: null,
            memberKey: null, view: null, roster: null,
            parkedAfter: [] };
        try {
            var raw = sxLocalStore().get(storeKey(s));
            if (raw) Object.assign(st, JSON.parse(raw));
        } catch (e) { /* ignore */ }
        if (!st.memberKey) {
            st.memberKey = "seat-" + Math.random()
                .toString(36).slice(2, 12);
        }
        s._lg = st;
        return st;
    }
    function saveState(s) {
        try { sxLocalStore().set(
            storeKey(s), JSON.stringify(s._lg)); }
        catch (e) { /* ignore */ }
    }
    function icsFor(meeting, label) {
        if (!meeting || !meeting.start) return "";
        var start = new Date(meeting.start);
        if (isNaN(start)) return "";
        var end = new Date(start.getTime() + 60 * 60 * 1000);
        function fmt(d) { return d.toISOString()
            .replace(/[-:]/g, "").split(".")[0] + "Z"; }
        var ics = ["BEGIN:VCALENDAR", "VERSION:2.0",
            "PRODID:-//FlexCapades//LifeGroup//EN", "BEGIN:VEVENT",
            "UID:" + start.getTime() + "@capades.io",
            "DTSTAMP:" + fmt(new Date()),
            "DTSTART:" + fmt(start), "DTEND:" + fmt(end),
            "SUMMARY:" + String(label || "Life group")
                .replace(/\n/g, " "),
            meeting.place ? "LOCATION:" + String(meeting.place)
                .replace(/\n/g, " ") : "",
            "END:VEVENT", "END:VCALENDAR"]
            .filter(Boolean).join("\r\n");
        return "data:text/calendar;charset=utf-8," +
            encodeURIComponent(ics);
    }
    function candidateHtml(c, i, tally) {
        var t = (tally || [])[i] || {};
        return '<div class="safety-row"><span>' +
            esc(new Date(c.start).toLocaleString()) +
            (c.place ? " · " + esc(c.place) : "") +
            " · " + esc(c.mode || "hybrid") +
            (t.yes != null ? " (" + t.yes + " yes, " +
                t.maybe + " maybe, " + t.no + " no)" : "") +
            "</span>" +
            ["yes", "maybe", "no"].map(function (v) {
                return '<button type="button" class="action-btn" ' +
                    'data-lg-vote="' + i + ":" + v + '">' + v +
                    "</button>"; }).join("") + "</div>";
    }
    function panelHtml(s, ctx) {
        ctx = ctx || {};
        var st = loadState(s);
        var v = st.view;
        var isHost = s.role === "host";
        var summaryHtml = "Breakout groups" +
            (st.congregationLabel
                ? " · " + esc(st.congregationLabel) : "");
        var html = "";
        if (isHost && !st.congregationId) {
            html += '<div class="safety-row"><input ' +
                'data-lg-cong-label placeholder="Congregation / ' +
                'assembly name" aria-label="Congregation name">' +
                '<button type="button" class="action-btn" ' +
                'data-lg-cong-create>Set up congregation</button>' +
                "</div>";
        }
        if (isHost && st.congregationId) {
            html += '<div class="safety-row"><label>Congregation ' +
                '<input data-lg-cong-rename value="' +
                esc(st.congregationLabel || "") +
                '" aria-label="Congregation name"></label>' +
                '<button type="button" class="action-btn" ' +
                'data-lg-cong-rename-save>Save name</button></div>';
        }
        if (isHost && st.congregationId && !st.groupId) {
            html += '<div class="safety-row"><input ' +
                'data-lg-group-type placeholder="type: age, ' +
                'processing, general" aria-label="Group type">' +
                '<input data-lg-group-label ' +
                'placeholder="Breakout label" ' +
                'aria-label="Breakout label"><label>' +
                '<input type="checkbox" data-lg-intent> meant ' +
                "to become a life group</label>" +
                '<button type="button" class="action-btn" ' +
                'data-lg-group-create>Form breakout</button></div>';
        }
        if (v) {
            html += '<p class="safety-hint"><strong' +
                (v.intent_life
                    ? ' tabindex="0" data-ui-tooltip="This ' +
                      "breakout is meant to become a life " +
                      "group — give it the trial (" +
                      v.trial_sessions + " sessions) before " +
                      'judging it on one flat night." ' +
                      'aria-label="' + esc(v.label) +
                      ": this breakout is meant to become " +
                      "a life group — give it the trial (" +
                      v.trial_sessions + " sessions) before " +
                      'judging it on one flat night."'
                    : "") + ">" +
                esc(v.label) + "</strong> · " + esc(v.kind) +
                " (" + esc(v.group_type || "general") + ")" +
                " · " + esc(v.status) + " · " + v.member_count +
                " members · you are " + esc(v.you_are) + "</p>";
            if (v.status === "surfaced" && v.you_are !== "member") {
                html += '<div class="safety-row"><button ' +
                    'type="button" class="action-btn" ' +
                    'data-lg-optin data-ui-tooltip="Opting ' +
                    "in is individual and unannounced. Not " +
                    'opting in needs no reason." ' +
                    'aria-label="Quietly opt in: opting in ' +
                    "is individual and unannounced. Not " +
                    'opting in needs no reason.">Quietly ' +
                    "opt in</button></div>";
            }
            if (v.you_are === "member") {
                /* Roster pack (Jason, 2026-12-21): members,
                   co-host, and shared profiles per the
                   life-group default / opt-out. */
                var pack = (s.breakout && s.breakout.groups || [])
                    .filter(function (g) {
                        return g.memberIds &&
                            g.memberIds.indexOf(s.me) >= 0; })[0];
                if (pack) {
                    html += '<p class="safety-hint"><strong>' +
                        "Life-group roster</strong></p><ul>" +
                        pack.memberIds.map(function (id) {
                            var m = s.members && s.members[id];
                            var shared = m && m.share &&
                                (m.share.lifegroupShare ||
                                 m.share.audience === "group");
                            return "<li>" + esc(m ? (m.name ||
                                "a participant") : "a participant") +
                                (id === pack.facilitatorId
                                    ? " (co-host)" : "") +
                                (id === s.me ? " (you)" : "") +
                                (m && m.veil ? " · Veiled"
                                    : shared ? " · profile shared"
                                    : " · profile not shared") +
                                "</li>";
                        }).join("") + "</ul>";
                }
                var lgShared = !!(s.share &&
                    s.share.lifegroupShare);
                html += '<div class="safety-row"><button ' +
                    'type="button" class="action-btn" ' +
                    "data-lg-share-default" +
                    sxTooltipAttr("Life-group default: profiles " +
                        "shared with the co-host and subgroup " +
                        "members. Opt out any time; Veiled " +
                        "never shares.") + ">" +
                    (lgShared
                        ? "Stop sharing with my life group"
                        : "Share with my life group (default)") +
                    "</button></div>";
                html += '<div class="safety-row"><button ' +
                    'type="button" class="action-btn" ' +
                    'data-lg-share>' +
                    (v.your_share_profile
                        ? "Stop sharing my profile"
                        : "Share my profile with my life group") +
                    '</button><button type="button" ' +
                    'class="action-btn" data-lg-leave>Leave ' +
                    "quietly</button></div>";
                if ((v.carryover || []).length) {
                    html += '<p class="safety-hint">Carryover: ' +
                        esc(v.carryover.join("; ")) + "</p>";
                }
                if ((v.commitments || []).length) {
                    html += '<p class="safety-hint">Commitments: ' +
                        esc(v.commitments.join("; ")) + "</p>";
                }
            }
            if ((v.candidates || []).length) {
                html += '<p class="safety-hint">' +
                    '<strong tabindex="0" data-ui-tooltip="' +
                    "Face-to-face counts; hybrid can mean " +
                    "everyone at the same place, e.g. " +
                    "Chili's, same menu, same atmosphere, " +
                    "virtual members joining from their " +
                    'own table." aria-label="Reconvene — ' +
                    "vote time and place: face-to-face " +
                    "counts; hybrid can mean everyone at " +
                    "the same place, same menu, same " +
                    "atmosphere, virtual members joining " +
                    'from their own table.">Reconvene — ' +
                    "vote time and place</strong></p>" +
                    v.candidates.map(function (c, i) {
                        return candidateHtml(c, i, v.tally);
                    }).join("");
            }
            if (v.spot) {
                html += '<p class="safety-hint">' +
                    '<strong tabindex="0" data-ui-tooltip="' +
                    "In person, head there; virtual, you " +
                    "are already in this subgroup's " +
                    'room." aria-label="Go to ' +
                    esc(v.spot) + ": in person, head " +
                    "there; virtual, you are already in " +
                    'this subgroup room.">Go to: ' +
                    esc(v.spot) + "</strong></p>";
            }
            if (v.next_meeting) {
                html += '<p class="safety-hint">Next meeting: ' +
                    esc(new Date(v.next_meeting.start)
                        .toLocaleString()) +
                    (v.next_meeting.place
                        ? " · " + esc(v.next_meeting.place) : "") +
                    ' <a class="action-btn" ' +
                    'download="life-group.ics" href="' +
                    icsFor(v.next_meeting, v.label) +
                    '">Add to calendar (.ics)</a></p>';
            }
            if (st.cohostKey || isHost) {
                html += '<div class="safety-row"><button ' +
                    'type="button" class="action-btn" ' +
                    'data-lg-surface>Surface life-group ' +
                    'possibility</button><button type="button" ' +
                    'class="action-btn" data-lg-culminate>' +
                    "Culminate scheduling</button>" +
                    '<button type="button" class="action-btn" ' +
                    'data-lg-agent-invite>Invite co-host agent' +
                    "</button></div>" +
                    '<div class="safety-row"><input ' +
                    'data-lg-flag-member placeholder="member key" ' +
                    'aria-label="Member to flag"><input ' +
                    'data-lg-flag-note placeholder="private note ' +
                    'to host (misfit?)" aria-label="Flag note">' +
                    '<button type="button" class="action-btn" ' +
                    'data-lg-flag data-ui-tooltip="Co-hosts ' +
                    "see only this subgroup; the host sees " +
                    "the whole picture and re-sorts " +
                    'quietly." aria-label="Flag privately ' +
                    "to host: co-hosts see only this " +
                    "subgroup; the host sees the whole " +
                    'picture and re-sorts quietly.">Flag ' +
                    "privately to host</button></div>";
            }
            if (v.you_are === "member") {
                html += '<textarea data-lg-park-text rows="2" ' +
                    'maxlength="500" style="width:100%" ' +
                    'placeholder="Park a question for after ' +
                    'adjournment" aria-label="Parked question">' +
                    '</textarea><div class="safety-row"><input ' +
                    'data-lg-park-to placeholder="For (person ' +
                    'or facilitator)" aria-label="Parked for">' +
                    '<button type="button" class="action-btn" ' +
                    'data-lg-park>Park for after</button></div>';
            }
            if ((st.parkedAfter || []).length) {
                html += '<p class="safety-hint"><strong>Parked ' +
                    "for after adjournment</strong></p><ul>" +
                    st.parkedAfter.map(function (p) {
                        return "<li>For " + esc(p.to) + ": " +
                            esc(p.text) + " — " + esc(p.from) +
                            "</li>"; }).join("") + "</ul>";
            }
        }
        if (isHost && st.groupId) {
            html += '<div class="safety-row"><button type="button" ' +
                'class="action-btn primary" data-lg-reconvene' +
                sxTooltipAttr("Bring breakout groups back " +
                    "together; each group reports up in " +
                    "aggregate only — no names, quotes, or " +
                    "ratings.") +
                ">Reconvene whole room</button></div>";
        }
        if (isHost && st.roster) {
            html += '<p class="safety-hint">' +
                '<strong tabindex="0" data-ui-tooltip="' +
                'Roster only — never private content." ' +
                'aria-label="Life groups in this ' +
                "congregation: roster only, never " +
                'private content.">Life groups in this ' +
                "congregation</strong></p><ul>" +
                st.roster.map(function (g) {
                    return "<li>" + esc(g.label) + " · " +
                        esc(g.kind) + " · " + g.member_count +
                        " members</li>"; }).join("") + "</ul>";
        }
        return sxDisclosureHtml({
            attrs: "data-lg-panel",
            open: !!(st.panelOpen || st.congregationId),
            summaryAttrs: sxTooltipAttr("Breakouts are the " +
                "default. A breakout may become a life " +
                "group — a persistent group that lives past " +
                "the event — when the co-host surfaces it " +
                "and members quietly opt in. Nobody votes " +
                "on forming; you vote only on when and where " +
                "to reconvene. Silence is not consent, and " +
                "leaving is quiet, back to the pool."),
            summaryHtml: summaryHtml,
            bodyHtml: html
        });
    }
    function handle(action, el, card, s, ctx) {
        ctx = ctx || {};
        var st = loadState(s);
        var say = ctx.status || function () {};
        var render = ctx.render || function () {};
        var post = ctx.post || function () {
            return Promise.resolve({ ok: false }); };
        var val = function (sel) {
            var n = card && card.querySelector(sel);
            return n ? n.value.trim() : "";
        };
        var checked = function (sel) {
            var n = card && card.querySelector(sel);
            return !!(n && n.checked);
        };
        var base = function () {
            return { group_id: st.groupId,
                join_token: st.joinToken,
                cohost_key: st.cohostKey, host_key: st.hostKey,
                member_key: st.memberKey,
                label: s.name || "Member",
                veiled: !!s.veil };
        };
        var done = function (r, msg) {
            if (r && !r.error) {
                if (r.id || r.you_are) st.view = r;
                saveState(s); render();
                if (msg) say(msg);
            } else say((r && r.error_description) ||
                "Life-group request failed.", true);
        };
        if (action === "cong-create") {
            post({ action: "lg_congregation_create",
                label: val("[data-lg-cong-label]") })
                .then(function (r) {
                    if (r && r.congregation_id) {
                        st.congregationId = r.congregation_id;
                        st.hostKey = r.host_key;
                        st.congregationLabel =
                            val("[data-lg-cong-label]") ||
                            "Congregation";
                        st.panelOpen = true;
                        saveState(s); render();
                        say("Congregation \u201c" +
                            st.congregationLabel +
                            "\u201d set up. Form a breakout " +
                            "group below.");
                    } else done(r);
                });
        } else if (action === "share-default") {
            var on = !(s.share && s.share.lifegroupShare);
            if (ctx.setSharing) ctx.setSharing({
                audience: on ? "host" : "private",
                scope: (s.share && s.share.scope) || "agenda",
                detailFields: (s.share &&
                    s.share.detailFields) || [],
                cohostOptIn: on, lifegroupShare: on,
                veiled: !!s.veil });
            st.panelOpen = true; saveState(s);
            say(on ? "Sharing with your life group " +
                    "(co-host + subgroup)."
                  : "Opted out — profile no longer shared " +
                    "with your life group.");
        } else if (action === "cong-rename-save") {
            st.congregationLabel = val("[data-lg-cong-rename]") ||
                st.congregationLabel;
            st.panelOpen = true; saveState(s); render();
            say("Congregation name saved: " +
                st.congregationLabel);
        } else if (action === "reconvene") {
            st.panelOpen = true; saveState(s); render();
            say("Reconvening: breakout groups come back " +
                "together; aggregate report-up only.");
            if (ctx.sendComment) ctx.sendComment(
                "[RECONVENE] Host reconvenes the whole room " +
                "from breakout groups. Each co-host agent " +
                "reports up in aggregate only.");
        } else if (action === "group-create") {
            post({ action: "lg_group_create",
                congregation_id: st.congregationId,
                host_key: st.hostKey,
                label: val("[data-lg-group-label]") || "Breakout",
                group_type: val("[data-lg-group-type]") ||
                    "general",
                intent_life: checked("[data-lg-intent]"),
                trial_sessions: 4 }).then(function (r) {
                    if (r && r.group_id) {
                        st.groupId = r.group_id;
                        st.joinToken = r.join_token;
                        st.cohostKey = r.cohost_key;
                        saveState(s);
                        post(Object.assign(base(),
                            { action: "lg_get" }))
                            .then(function (v) { done(v,
                                "Breakout formed. Share the join " +
                                "code by link/QR."); });
                    } else done(r);
                });
        } else if (action === "join") {
            st.groupId = val("[data-lg-join-id]") || st.groupId;
            st.joinToken = val("[data-lg-join-token]") ||
                st.joinToken;
            saveState(s);
            post(Object.assign(base(), { action: "lg_get" }))
                .then(function (r) { done(r, "Rejoined."); });
        } else if (action === "surface") {
            post(Object.assign(base(), { action: "lg_surface" }))
                .then(function (r) { done(r,
                    "Surfaced. Members opt in quietly; no vote."); });
        } else if (action === "optin") {
            post(Object.assign(base(), { action: "lg_optin" }))
                .then(function (r) { done(r,
                    "You're in. Nothing was announced."); });
        } else if (action === "leave") {
            post(Object.assign(base(), { action: "lg_leave" }))
                .then(function (r) {
                    st.view = null; st.groupId = null;
                    saveState(s); render();
                    say("Left quietly — back in the general pool.");
                });
        } else if (action === "share") {
            var next = !(st.view && st.view.your_share_profile);
            post(Object.assign(base(), { action: "lg_update",
                share_profile: next })).then(function (r) {
                    done(r, next ? "Profile shared with your " +
                        "life group only." : "Sharing stopped.");
                });
        } else if (action === "vote") {
            var parts = String(el.getAttribute("data-lg-vote"))
                .split(":");
            post(Object.assign(base(), { action: "lg_vote",
                answers: [{ candidate: Number(parts[0]),
                    state: parts[1] }] }))
                .then(function (r) {
                    if (r && r.tally && st.view) {
                        st.view.tally = r.tally;
                    }
                    done(st.view, "Vote counted. The large " +
                        "group/host culminates.");
                });
        } else if (action === "culminate") {
            post(Object.assign(base(),
                { action: "lg_culminate" })).then(function (r) {
                    if (r && r.next_meeting && st.view) {
                        st.view.next_meeting = r.next_meeting;
                    }
                    done(st.view, "Next meeting set — .ics " +
                        "is in the panel.");
                });
        } else if (action === "park") {
            post(Object.assign(base(), { action: "lg_park",
                text: val("[data-lg-park-text]"),
                to: val("[data-lg-park-to]") || "facilitator" }))
                .then(function (r) { done(st.view,
                    "Parked for after adjournment."); });
        } else if (action === "parked") {
            post(Object.assign(base(), { action: "lg_parked" }))
                .then(function (r) {
                    st.parkedAfter = (r && r.parked) || [];
                    saveState(s); render();
                });
        } else if (action === "agent-invite") {
            post(Object.assign(base(),
                { action: "lg_agent_invite" })).then(function (r) {
                    say(r && r.invite_token
                        ? "Co-host agent invite (scoped to this " +
                          "subsession, expires with it): " +
                          r.invite_token
                        : "Invite failed.", !(r && r.invite_token));
                });
        } else if (action === "flag") {
            post(Object.assign(base(),
                { action: "lg_flag_misfit",
                  member_key: val("[data-lg-flag-member]"),
                  note: val("[data-lg-flag-note]") }))
                .then(function (r) {
                    say(r && r.flagged
                        ? "Flagged privately to the host."
                        : "Flag failed (co-host of this subgroup " +
                          "only).", !(r && r.flagged));
                });
        } else if (action === "roster") {
            post({ action: "lg_roster",
                congregation_id: st.congregationId,
                host_key: st.hostKey }).then(function (r) {
                    st.roster = (r && r.groups) || [];
                    saveState(s); render();
                });
        }
    }
    var api = { MIN_VIABLE: MIN_VIABLE, planCast: planCast,
        panelHtml: panelHtml, handle: handle, icsFor: icsFor,
        loadState: loadState };
    if (typeof window !== "undefined") {
        window.SX = window.SX || {};
        window.SX.sxLifeGroups = api;
    }
    if (typeof module !== "undefined" && module.exports)
        module.exports = api;
})();
