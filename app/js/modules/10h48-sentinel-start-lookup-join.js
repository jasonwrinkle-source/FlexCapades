/* ================================================================
   10h48-sentinel-start-lookup-join.js — Session room, Phase 3 seam
   (Agenda bind, start host, lookup room, confirm join, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var Session = deps.Session;
        var adoptPreregisteredForRoom = deps.adoptPreregisteredForRoom;
        var agendaQuestions = deps.agendaQuestions;
        var applyHostAssignment = deps.applyHostAssignment;
        var cloneJson = deps.cloneJson;
        var collectAgenda = deps.collectAgenda;
        var defaultJoinShareConsent = deps.defaultJoinShareConsent;
        var defaultShareConsent = deps.defaultShareConsent;
        var displayNameOverride = deps.displayNameOverride;
        var ensureOwnRecordingProfile = deps.ensureOwnRecordingProfile;
        var esc = deps.esc;
        var exportPub = deps.exportPub;
        var forwardAgendaToMcp = deps.forwardAgendaToMcp;
        var importRoomKey = deps.importRoomKey;
        var isGenericRoomName = deps.isGenericRoomName;
        var keyFromPhrase = deps.keyFromPhrase;
        var keyPhrase = deps.keyPhrase;
        var loadPreregisteredForRoom = deps.loadPreregisteredForRoom;
        var loadSavedJoinProfile = deps.loadSavedJoinProfile;
        var makeKeyPair = deps.makeKeyPair;
        var myName = deps.myName;
        var normalizeAgenda = deps.normalizeAgenda;
        var open = deps.open;
        var ownProfileIdentity = deps.ownProfileIdentity;
        var persistActiveRoom = deps.persistActiveRoom;
        var postDoorState = deps.postDoorState;
        var postJoin = deps.postJoin;
        var profileUuidFor = deps.profileUuidFor || function (pid) {
            try {
                var st = typeof window !== "undefined" && window.FlexcapadesStore;
                return st && typeof st.getProfileUuid === "function" ? st.getProfileUuid(pid) : null;
            } catch (e) { return null; }
        };
        var publicExpectedGroup = deps.publicExpectedGroup;
        var refreshJoinProfilePicker = deps.refreshJoinProfilePicker;
        var refreshRoomCap = deps.refreshRoomCap;
        var relay = deps.relay;
        var relayVoiceConsent = deps.relayVoiceConsent;
        var rememberJoinProfilePid = deps.rememberJoinProfilePid;
        var renderLive = deps.renderLive;
        var resetGuestExplicit = deps.resetGuestExplicit;
        var roomCode = deps.roomCode;
        var roomDisplayNameFor = deps.roomDisplayNameFor;
        var roomShareCeiling = deps.roomShareCeiling;
        var seatIdFor = deps.seatIdFor;
        var selectedJoinProfile = deps.selectedJoinProfile;
        var sendShareSnapshot = deps.sendShareSnapshot;
        var status = deps.status;
        var syncRoomStore = deps.syncRoomStore;
        var sxLocalStore = deps.sxLocalStore;
        var syncRoomCapInfo = deps.syncRoomCapInfo;
        var syncRoomCapTokens = deps.syncRoomCapTokens;
        var ui = deps.ui;
        var useAgenda = deps.useAgenda;

    function bindAgendaToRoom(opts) {
        opts = opts || {};
        var s = ui.session;
        if (!s || s.role !== "host") return Promise.resolve(null);
        /* A live focus never blocks filling an EMPTY agenda
           (FK96W7): only a populated agenda is left alone. */
        if (s.focus && s.agenda && s.agenda.topicIds.length)
            return Promise.resolve(s.agenda);
        var agenda = collectAgenda();
        if (!agenda) {
            if (!opts.quiet) status("No Setter/Scribe plan yet — plan in Setter/Scribe and it loads automatically when you enter or start the room.", true);
            return Promise.resolve(null);
        }
        if (s.agenda && JSON.stringify(s.agenda) === JSON.stringify(agenda)) {
            ui.pendingAgenda = agenda;
            forwardAgendaToMcp();
            return Promise.resolve(agenda);
        }
        s.agenda = agenda;
        s.questions = agendaQuestions(agenda);
        s.lobby = false;
        if (s.info) {
            s.info.agenda = agenda; s.info.questions = s.questions;
            s.info.lobby = false; s.info.skin = agenda.skin || s.info.skin;
            s.info.expectedGroup = publicExpectedGroup(loadPreregisteredForRoom(s.code));
        }
        ui.pendingAgenda = agenda;
        syncRoomCapInfo(s);
        /* Skin may have changed with the agenda: relay the
           host-authenticated gate state (skin + seat Veil) to
           the voice server now, so a vanilla->adult transition
           cancels private voice instead of waiting for the next
           host voice action. No-op when voice is off. */
        relayVoiceConsent(s);
        return syncRoomCapTokens(s).then(function () {
            return s.post("info", s.info);
        }).then(function () {
            return refreshRoomCap(s);
        }).then(function () {
            return s.broadcastRoster();
        }).then(function () {
            /* Agenda bound/topped-up after the chat binding was
               created must reach the facilitator (Jason,
               2026-12-21: agenda 0 facilitator-side). */
            forwardAgendaToMcp();
            renderLive(true);
            if (!opts.quiet) status("Setter/Scribe plan loaded as the agenda: " +
                agenda.topicIds.length + " topics.");
            return agenda;
        });
    }
    function startHost(card, opts) {
        opts = opts || {};
        var agenda = collectAgenda() || ui.pendingAgenda || (opts.shellOnly ? null : useAgenda(card));
        if (!opts.shellOnly && !agenda) { status("No Setter/Scribe plan yet — create the room shell, plan in Setter/Scribe, and it loads automatically on entry/start.", true); return Promise.resolve(); }
        var questions = agenda ? agendaQuestions(agenda) : [];
        if (!opts.shellOnly && !questions.length) { status("That plan has no topics yet — add topics in Setter/Scribe first.", true); return Promise.resolve(); }
        /* Room options live with Start room in Stager;
           absent options mean the plain defaults. */
        var approvalEl = typeof document !== "undefined" && document.querySelector("[data-room-approval]");
        var everyoneEl = typeof document !== "undefined" && document.querySelector("[data-room-everyone]");
        var approval = !!(approvalEl && approvalEl.checked);
        var distribution = everyoneEl && everyoneEl.checked ? "everyone" : "host";
        var s = new Session("host");
        s.code = roomCode();
        s.questions = questions;
        s.agenda = agenda;
        s.lobby = !!opts.shellOnly && !agenda;
        s.hostId = s.me;
        s.name = myName(card);
        s.displayNameExplicit = !!displayNameOverride(card);
        /* Host-only seat ratings live (Jason, 2026-12-24 m67 + m80 + m92 + 12-25 Stager Host):
           bind the leftmost non-sample/non-group profile tab at connect
           (pinning s.roomProfilePid + s.hostProfilePid) so ratings on the
           host seat are editable immediately even when solo or viewing an
           archetype tab, and switching tabs later never changes the room
           profile. Check all UUID accessors via profileUuidFor; never lock
           out a solo host whose loaded own profile lacks a UUID accessor. */
        var hostIdent = null;
        try {
            var store = typeof window !== "undefined" && window.FlexcapadesStore;
            var state = typeof window !== "undefined" && window.SX && window.SX.State;
            var flags = state && typeof state.getSampleFlags === "function" ? state.getSampleFlags() : {};
            var comps = state && typeof state.getComparisons === "function" ? state.getComparisons() : {};
            var tabIds = [];
            if (typeof document !== "undefined" && document.querySelectorAll) {
                Array.prototype.forEach.call(
                    document.querySelectorAll("#profileTabs [data-profile-tab-id], #profileTabs .profile-tab-button[data-view]"),
                    function (b) {
                        var id = b.getAttribute("data-profile-tab-id") || b.getAttribute("data-view");
                        if (id && tabIds.indexOf(id) < 0) tabIds.push(id);
                    });
            }
            var allMap = store && typeof store.getAllProfiles === "function" ? store.getAllProfiles() : null;
            if (allMap && typeof allMap === "object") {
                Object.keys(allMap).forEach(function (id) {
                    if (id && tabIds.indexOf(id) < 0) tabIds.push(id);
                });
            }
            var fallbackNoUuid = null;
            for (var hi = 0; hi < tabIds.length; hi++) {
                var cand = tabIds[hi];
                if (!cand || (flags && flags[cand])) continue;
                if (comps && comps[cand] && (comps[cand].kind === "group" || comps[cand].isPseudoProfile === true)) continue;
                var candUuid = profileUuidFor(cand) || null;
                var candName = store && typeof store.getProfileName === "function"
                    ? String(store.getProfileName(cand) || "") : "";
                var recCand = { pid: cand, activePid: cand, name: candName,
                    uuid: candUuid, sample: false, recording: true, reason: "" };
                if (candUuid) { hostIdent = recCand; break; }
                if (!fallbackNoUuid) fallbackNoUuid = recCand;
            }
            if (!hostIdent) hostIdent = fallbackNoUuid;
        } catch (e) { /* fall back to ownProfileIdentity below */ }
        if (!(hostIdent && hostIdent.recording)) {
            /* Host rates by default (Jason, 2026-12-27 m157):
               console-only only when explicitly chosen, never
               because no profile happened to be loaded. Create
               or select this device's own recording profile,
               same as joining does. Opening the room under a
               real typed name is the explicit act, so creation
               is authorized here; a generic name never mints
               Guest-XXXX (2026-12-19) and the status line says
               plainly what to do instead. */
            hostIdent = ensureOwnRecordingProfile(s.name,
                { createExplicit: !isGenericRoomName(s.name) });
        }
        var hostCanRate = !!(hostIdent && hostIdent.recording && hostIdent.pid);
        if (hostCanRate) {
            s.ratingParticipation = true;
            s.profileUuid = hostIdent.uuid || null;
            s.roomProfilePid = hostIdent.pid || null;
            s.hostProfilePid = hostIdent.pid || null;
            if (!s.displayNameExplicit && hostIdent.name) s.name = hostIdent.name;
        } else {
            s.ratingParticipation = false;
            s.profileUuid = null;
            s.roomProfilePid = null;
            s.hostProfilePid = null;
        }
        s.me = seatIdFor("host", s.code, hostCanRate ? hostIdent : null).id;
        s.hostId = s.me;
        var phrase = keyPhrase();
        s.phrase = phrase;
        return keyFromPhrase(phrase, s.code).then(function (key) {
            s.key = key;
            return makeKeyPair();
        }).then(function (pair) {
            s.pair = pair;
            return exportPub(pair);
        }).then(function (pub) {
            s.info = { approval: approval, distribution: distribution,
                sharing: { defaultAudience: "group",
                    maxAudience: "group",
                    scopes: ["agenda", "all"], veilOverrides: true },
                hostPub: pub, questions: questions, lobby: !!opts.shellOnly && !agenda,
                expectedGroup: publicExpectedGroup(adoptPreregisteredForRoom(s.code)),
                agenda: agenda, skin: agenda ? agenda.skin : ((window.SX && window.SX.SX_ACTIVE_SKIN) || null),
                hostName: s.name, hostConsoleOnly: !s.ratingParticipation,
                voiceScope: (ui._voiceTransport === "discord" ||
                    ui._voiceTransport === "livekit")
                    ? ui._voiceTransport : "local",
                hostAssignment: { hostSeatId: s.me, cohostSeatIds: [], seq: 1 } };
            s.share = defaultShareConsent();
            s.veil = false;
            s.onNewAdmitted = function () { sendShareSnapshot(s); };
            return relay({ action: "create", room: s.code, host: s.me });
        }).then(function (res) {
            if (!res.ok) throw res;
            ui.session = s;
            persistActiveRoom({ code: s.code, role: "host",
                seatId: s.me,
                phrase: phrase, name: s.name,
                profilePid: s.roomProfilePid || null,
                consoleOnly: !hostCanRate,
                consoleOnlyExplicit: false });
            if (typeof window !== "undefined" && window.SX && typeof window.SX.sxRenderProfileTabs === "function") {
                try { window.SX.sxRenderProfileTabs(); } catch (e) { /* badge refresh optional */ }
            }
            s.hostAssignment = cloneJson(s.info.hostAssignment);
            s.onChange = renderLive;
            s.onError = function (m) { status(m, true); };
            var self = s.member(s.me);
            self.name = s.name; self.admitted = true;
            self.profileUuid = s.profileUuid; self.consoleOnly = !s.ratingParticipation;
            self.authority = s.ratingParticipation ? "unverified" : "none";
            self.prereg = { status: "none", entryId: null, entryName: null, warning: "" };
            self.share = cloneJson(s.share); self.veil = false;
            syncRoomCapInfo(s);
            if (typeof syncRoomStore === "function") syncRoomStore("start-host");
            /* Poll (and therefore the door heartbeat) starts before
               the opening posts: one failed info/door/join post must
               not leave an apparently open host room deaf and
               doorless. Each opening post is retried by the live
               room paths/heartbeat rather than aborting creation. */
            s.startPolling();
            return syncRoomCapTokens(s).then(function () {
                return s.post("info", s.info).catch(function () { return null; });
            }).then(function () {
                return postDoorState(s).catch(function () { return null; });
            });
        }).then(function () {
            return postJoin(s, {}).catch(function () { return null; });
        }).then(function () {
            renderLive();
            status((opts.shellOnly && !agenda
                ? "Room created — code and QR are live. Guests may join the lobby now; casting and planning are optional depth, and a Setter/Scribe plan loads automatically on entry/start. "
                : "Room is open" + (agenda ? " with the Setter/Scribe plan loaded as agenda" : "") + ". Show the code, key phrase, or QR to your group. ") +
                (s.ratingParticipation ? "You are the host seat and rate as " + s.name + " on this device." : "This host device is console only — choose a Host profile in Stager to rate here, or join from your phone to rate there."));
            return s;
        });
    }

    // Adult-room gate (2026-12-16): Sex rooms are 18+ only. The
    // app's age gate is the same self-confirmation used everywhere
    // on the Sex map; this check is the fail-closed backstop for
    // typed-code/QR joins attempted from a vanilla map, where the
    // boot gate never ran.
    function hasAgeGatePass() {
        try {
            if (window.SX && typeof window.SX.SX_HAS_GATE_PASS === "function") {
                return !!window.SX.SX_HAS_GATE_PASS();
            }
        } catch (e) { /* fall through to stored flags */ }
        try {
            if (document.cookie.split(";").some(function (p) {
                return p.trim() === "sexcapades_age_verified=1";
            })) return true;
            if (sxLocalStore().get("sexcapades_age_verified") === "true") return true;
        } catch (e) { /* no storage: fail closed */ }
        return false;
    }
    function sexRoomGateBlocked(skin) {
        return skin === "sexcapades" && !hasAgeGatePass();
    }

    // Joiner flow: fetch + open the room-info envelope first, show the
    // room's mode, and only join after the person confirms.
    function lookupRoom(code, phrase, rawKeyB64u, opts) {
        opts = opts || {};
        resetGuestExplicit(ui.root);
        if (ui.root) refreshJoinProfilePicker(ui.root);
        var s = new Session("client");
        s.code = code;
        s._joinPhrase = phrase || null;
        s._joinRawKey = rawKeyB64u || null;
        var keyPromise = rawKeyB64u ? importRoomKey(rawKeyB64u) : keyFromPhrase(phrase, code);
        status("Looking up room " + code + "…");
        keyPromise.then(function (key) {
            s.key = key;
            var attempt = function (n) {
                return relay({ action: "poll", room: code, me: s.me,
                    after: 0, door_latest: true }).then(function (res) {
                    if (!res.ok) throw res;
                    var hasDoor = (res.envelopes || []).some(function (e) {
                        return e.kind === "door" || e.kind === "info";
                    });
                    if (hasDoor || n >= 5) return res;
                    status("Room " + code + " found — waiting for its host door…");
                    return new Promise(function (resolve) {
                        /* raw timer: must survive bfcache/pagehide — retry delay: join attempt loop */ setTimeout(resolve, 2000);
                    }).then(function () { return attempt(n + 1); });
                });
            };
            return attempt(0);
        }).then(function (res) {
            if (!res.ok) throw res;
            // Latest info wins: a room shell posts info at creation,
            // then again when the expected group is cast into it and
            // when the agenda binds after planning. A late joiner
            // must land on the current expected group/agenda, not
            // the empty shell.
            var doorEnvs = (res.envelopes || []).filter(function (e) { return e.kind === "door"; });
            var infoEnvs = (res.envelopes || []).filter(function (e) { return e.kind === "info"; });
            /* Door first: before admission a joiner gets host name,
               skin, approval and cap state only — no agenda,
               expected group, roster or profiles. Full info is the
               fallback for rooms started before the door existed. */
            var infoEnv = doorEnvs[doorEnvs.length - 1] ||
                infoEnvs[infoEnvs.length - 1];
            if (!infoEnv) throw { error: res.door_missing
                ? "That room exists, but its host has not posted the door yet — keep the host room open, wait a few seconds, and scan again. If the host room was opened before this update, start a fresh room there."
                : "That room has no host door yet — check the code, or keep the host room open and scan again." };
            s.hostId = infoEnv.from;
            s.lastSeen = res.last || 0;
            s._lookupEnvelopes = res.envelopes || [];
            return open(s.key, infoEnv);
        }).then(function (info) {
            s.info = info;
            if (info.hostAssignment) applyHostAssignment(s, info.hostAssignment);
            if (sexRoomGateBlocked(info.skin || (info.agenda && info.agenda.skin))) {
                throw { error: "This is an 18+ Sex room. Pass the age gate on sex.capades.io first, then scan the QR code again." };
            }
            if (info.door) {
                s.doorState = info;
                s.agenda = null; s.questions = [];
                info.expectedGroup = [];
            } else {
                s.agenda = info.agenda ? normalizeAgenda(info.agenda) : null;
                s.questions = info.questions || agendaQuestions(s.agenda);
            }
            // A late joiner lands on the current focus: replay host
            // control envelopes already in the room, in relay order.
            var chain = Promise.resolve();
            (s._lookupEnvelopes || []).forEach(function (env) {
                if (info.door) return;
                if (["step", "focus", "roster", "reasons", "visual"]
                    .indexOf(env.kind) < 0) return;
                chain = chain.then(function () {
                    return open(s.key, env).then(function (msg) { s.apply(env, msg); }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:9200", e); });
                });
            });
            delete s._lookupEnvelopes;
            return chain.then(function () { return info; });
        }).then(function (info) {
            ui.pendingJoin = s;
            refreshJoinProfilePicker(ui.root);
            var box = ui.root.querySelector("[data-room-confirm]");
            box.hidden = false;
            var joinIdentityPreview = selectedJoinProfile(ui.root);
            box.innerHTML =
                '<p class="safety-hint">Room <strong>' + esc(code) + '</strong>, hosted by <strong>' + esc(info.hostName || "the host") + '</strong>. ' +
                '<span data-room-join-preview>' +
                (joinIdentityPreview.pid
                    ? "You will join, record, and comment as <strong>" +
                      esc(roomDisplayNameFor(joinIdentityPreview.name,
                          displayNameOverride(ui.root))) +
                      "</strong> (profile " + esc(joinIdentityPreview.name) +
                      "). Change Join as profile above if that is not you. "
                    : "Joining as a guest creates a new profile on this device under your name above. ") +
                "</span>" +
                "By default your profile name and <strong>agenda-topic ratings are relayed to the host</strong> and load in the host interface — other guests never receive yours. " +
                "Tick Private or Veil below to stop that, widen or revoke sharing any time inside the room" +
                (roomShareCeiling(info) === "group"
                    ? " (whole-group and all-map sharing are explicit choices there)."
                    : " (all-map sharing is an explicit choice there).") + " " +
                (info.roomCap && info.roomCap.full
                    ? "<strong>Room full at " + esc(info.roomCap.cap) + ".</strong> " +
                      "You can join the waiting line at the door; the host admits you if a slot opens or the cap rises. Nobody already in is kicked out."
                    : info.approval ? "The host approves each joiner before they take part."
                               : "Open rooms admit up to capacity — no host approval needed.") +
                " Room details appear after you are admitted.</p>" +
                ((info.expectedGroup && info.expectedGroup.length)
                    ? '<label class="safety-field"><span data-ui-tooltip="Confirms your seat; an ID mismatch warns — nothing merges.">Expected group — I am joining as</span>' +
                      '<select data-room-prereg-entry><option value="">Not preregistered / just myself</option>' +
                      info.expectedGroup.map(function (e) {
                          return '<option value="' + esc(e.entryId) + '">' + esc(e.name) +
                              (e.source === "placeholder" ? " (invite placeholder)" : "") + "</option>";
                      }).join("") + "</select></label>" +
                      ''
                    : "") +
                ((ui._discordQrPrompt &&
                        ui._discordQrPrompt.code === code)
                    ? '<p class="safety-hint" ' +
                      'data-room-discord-qr-note><strong>' +
                      'Discord voice is selected.</strong> ' +
                      'Join this room first; then you will ' +
                      'be prompted to open Discord voice. ' +
                      'The Join Discord voice button stays ' +
                      'as a fallback.</p>'
                    : "") +
                '<label class="safety-pre-item"><input type="checkbox" data-room-private> <span>Private: do not relay my profile to the host</span></label>' +
                '<label class="safety-pre-item"><input type="checkbox" data-room-veil> <span>Veil: keep my values and completion private — this overrides any sharing choice</span></label>' +
                '<div class="safety-row"><button type="button" class="action-btn primary" data-room-confirm-join>Join this room</button></div>';
            status(opts.fromQr ? "QR captured. Choose Join as profile, then tap Join this room." : "Choose Join as profile, check the room details, then join.");
            if (opts.restore) {
                /* Refresh restore: the join choices were already
                   made on this device before the reload, so land
                   back in the seat without a manual rejoin. */
                var rec = opts.restore;
                var nameEl = ui.root.querySelector("[data-room-name]");
                if (nameEl && rec.name) {
                    nameEl.value = rec.name;
                    nameEl.setAttribute("data-room-name-explicit", "1");
                }
                var sel = ui.root.querySelector("[data-room-join-profile]");
                if (sel && rec.profilePid) sel.value = rec.profilePid;
                var veilEl = box.querySelector("[data-room-veil]");
                if (veilEl) veilEl.checked = !!rec.veil;
                var privEl = box.querySelector("[data-room-private]");
                if (privEl) privEl.checked = !!rec.privateChoice;
                status("Restoring your seat in room " + code + "…");
                confirmJoin(ui.root);
            }
        }).catch(function (e) {
            ui.autoJoinCode = null;
            var lookReason = (e && (e.error || e.message)) || "";
            if (!lookReason && e && e._status) lookReason = "HTTP " + e._status;
            status(lookReason || "Could not open that room — check the code and key phrase.", true);
        });
    }

    function persistedPreregClaim(code, uuid) {
        try {
            var raw = sxLocalStore().get("sxPreregBindings");
            var obj = raw ? JSON.parse(raw) : {};
            var hit = obj[String(code || "") + "|" + String(uuid || "")];
            return hit && hit.entryId ? hit : null;
        } catch (e) { return null; }
    }
    function persistPreregClaim(code, uuid, entryId) {
        try {
            var raw = sxLocalStore().get("sxPreregBindings");
            var obj = raw ? JSON.parse(raw) : {};
            obj[String(code || "") + "|" + String(uuid || "")] =
                { entryId: entryId, confirmed: true };
            sxLocalStore().set("sxPreregBindings", JSON.stringify(obj));
        } catch (e) { /* binding still rides the join envelope */ }
    }
    function confirmPreregBinding(entryId) {
        var s = ui.session;
        if (!s || !entryId) return Promise.resolve(null);
        var identity = ownProfileIdentity();
        persistPreregClaim(s.code, identity.uuid || s.profileUuid, entryId);
        s.preregEntryId = entryId; s.preregConfirmed = true;
        return postJoin(s, { preregEntryId: entryId,
            preregConfirmed: true }).then(function () {
            status("Seat confirmed. Recovery rejoins this same seat — no need to repeat your testimony.");
            renderLive(true);
        }).catch(function () {
            status("Seat confirmation could not be sent — check the connection and confirm again.", true);
        });
    }
    function confirmJoin(card) {
        var s = ui.pendingJoin;
        if (!s) return;
        if (sexRoomGateBlocked(s.info && (s.info.skin || (s.info.agenda && s.info.agenda.skin)))) {
            ui.pendingJoin = null;
            ui.autoJoinCode = null;
            status("This is an 18+ Sex room. Pass the age gate on sex.capades.io first, then scan the QR code again.", true);
            return;
        }
        refreshJoinProfilePicker(card);
        var pickedProfile = selectedJoinProfile(card);
        if (pickedProfile.pid && pickedProfile.saved) {
            status("Loading your saved profile " + pickedProfile.name + "…");
            loadSavedJoinProfile(pickedProfile).then(function (loadedId) {
                if (!loadedId) {
                    status("Your saved profile could not be loaded here — open it from the profile tabs first, then join. Nothing was created for you.", true);
                    return;
                }
                rememberJoinProfilePid(loadedId);
                refreshJoinProfilePicker(card);
                var sel = card.querySelector("[data-room-join-profile]");
                if (sel) sel.value = loadedId;
                confirmJoin(card);
            });
            return;
        }
        if (!pickedProfile.pid && isGenericRoomName(myName(card))) {
            status("Type your name above first — a guest profile is created under your name, never Guest-XXXX.", true);
            var guestName = card.querySelector("[data-room-name]");
            if (guestName) guestName.focus();
            return;
        }
        if (pickedProfile.pid) rememberJoinProfilePid(pickedProfile.pid);
        if (pickedProfile.pid && pickedProfile.sampleFlagged) {
            /* Explicitly choosing a tab-visible sample-flagged
               profile to join claims it as their own recording
               profile; without clearing the flag the seat would
               silently fall back to guest (Jason, 2026-12-19). */
            try {
                var rawFlags = window.SX && window.SX.State &&
                    window.SX.State.raw &&
                    window.SX.State.raw.sampleFlags;
                if (rawFlags) rawFlags[pickedProfile.pid] = false;
            } catch (e) { /* identity check below reports truth */ }
        }
        /* m92: pin the chosen profile on s.roomProfilePid without
           disturbing the user's editing tab. Only an explicit new-guest
           join creates and selects a new profile. */
        s.name = myName(card);
        s.displayNameExplicit = !!displayNameOverride(card);
        s.ratingParticipation = true;
        var joinIdentity = null;
        if (pickedProfile.pid) {
            var pickedName = pickedProfile.name || "";
            try {
                var joinStore = typeof window !== "undefined" && window.FlexcapadesStore;
                if (joinStore && typeof joinStore.getProfileName === "function") {
                    pickedName = String(joinStore.getProfileName(pickedProfile.pid) || pickedName);
                }
            } catch (e) { /* pickedProfile.name stands */ }
            joinIdentity = {
                pid: pickedProfile.pid,
                activePid: pickedProfile.pid,
                name: pickedName,
                uuid: profileUuidFor(pickedProfile.pid),
                sample: false,
                recording: true,
                reason: ""
            };
            s.roomProfilePid = pickedProfile.pid;
        } else {
            joinIdentity = ensureOwnRecordingProfile(s.name,
                { forceNew: pickedProfile.isNew, createExplicit: pickedProfile.isNew });
            s.roomProfilePid = (joinIdentity && joinIdentity.pid) || null;
        }
        /* The seat keeps the room display name (derived default
           or explicit override); the profile's full name never
           replaces it. */
        if (isGenericRoomName(s.name) && joinIdentity && joinIdentity.name) {
            s.name = roomDisplayNameFor(joinIdentity.name);
        }
        s.profileUuid = joinIdentity && joinIdentity.uuid || null;
        var seat = seatIdFor("client", s.code, joinIdentity);
        s.me = seat.id; s.resumedSeat = seat.resumed;
        var preregSel = card.querySelector("[data-room-prereg-entry]");
        var persisted = persistedPreregClaim(s.code, s.profileUuid);
        s.preregEntryId = (preregSel && preregSel.value) ||
            (persisted && persisted.entryId) || null;
        s.preregConfirmed = !!s.preregEntryId;
        if (s.preregEntryId) persistPreregClaim(s.code, s.profileUuid, s.preregEntryId);
        var veilBox = card.querySelector("[data-room-veil]");
        s.veil = !!(veilBox && veilBox.checked);
        var privateBox = card.querySelector("[data-room-private]");
        var privateChoice = !!(privateBox && privateBox.checked);
        s.share = defaultJoinShareConsent(s.info, s.hostId,
            { veiled: s.veil, privateChoice: privateChoice });
        s.shareSeq = s.share.seq;
        s.onNewAdmitted = function () { sendShareSnapshot(s); };
        /* m95: keep postJoin failure handling separate from post-join UI
           setup so a post-join render/storage exception can never mask an
           accepted join as "Join was refused.", and always surface the
           plain reason (e.error || e.message || HTTP status). */
        var joinSent = false;
        makeKeyPair().then(function (pair) {
            s.pair = pair;
            return exportPub(pair);
        }).then(function (pub) {
            s.pub = pub;
            return postJoin(s, { resumed: !!s.resumedSeat,
                preregEntryId: s.preregEntryId || null,
                preregConfirmed: !!s.preregConfirmed });
        }).then(function () {
            joinSent = true;
            ui.session = s;
            /* Room joined: now the Discord prompt may show
               (single QR, Jason 2026-12-23). Only a QR that
               carried voice=discord arms it. */
            var discordPrompt = ui._discordQrPrompt &&
                ui._discordQrPrompt.code === s.code
                ? ui._discordQrPrompt : null;
            if (discordPrompt) {
                discordPrompt.joined = true;
                discordPrompt.dismissed = false;
            }
            persistActiveRoom({ code: s.code, role: "client",
                seatId: s.me,
                phrase: s._joinPhrase, rawKey: s._joinRawKey,
                name: s.name, profilePid: s.roomProfilePid || pickedProfile.pid || null,
                veil: s.veil,
                discordVoice: !!discordPrompt,
                discordUrl: discordPrompt
                    ? discordPrompt.url : null,
                discordChannel: discordPrompt
                    ? discordPrompt.channel : null,
                privateChoice: privateChoice });
            ui.pendingJoin = null;
            s.onChange = renderLive;
            s.onError = function (m) { status(m, true); };
            var self = s.member(s.me);
            self.name = s.name; self.profileUuid = s.profileUuid;
            self.consoleOnly = false;
            self.share = cloneJson(s.share); self.veil = s.veil;
            if (typeof syncRoomStore === "function") syncRoomStore("confirm-join");
            self._joinedOnce = true; self.admitted = false;
            s.admitted = false;
            s.waitingReason = s.info && s.info.roomCap && s.info.roomCap.full
                ? "room-full" : (s.info && s.info.approval ? "approval" : null);
            /* No optimistic admission and no profile relay while
               waiting: the host admit envelope opens the room. */
            s.startPolling();
            try {
                renderLive();
            } catch (renderErr) {
                if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") {
                    window.SX.sxErrLog("10h48-confirmJoin-renderLive", renderErr);
                }
            }
            if (typeof window !== "undefined" && window.SX && typeof window.SX.sxRenderProfileTabs === "function") {
                try { window.SX.sxRenderProfileTabs(); } catch (e) { /* badge refresh optional */ }
            }
            status((s.waitingReason === "room-full"
                ? "Room full at " + (((s.info && s.info.roomCap) || {}).cap || 5) +
                  " — you are waiting at the door. The host can admit you if a slot opens or the cap rises; you can leave any time."
                : s.info && s.info.approval ? "Waiting for the host to admit you…"
                : "Joining the room…") +
                (discordPrompt
                    ? " Discord voice is selected — use the " +
                      "Join Discord voice prompt above."
                    : ""));
        }).catch(function (e) {
            if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") {
                window.SX.sxErrLog("10h48-confirmJoin", e);
            }
            if (joinSent) {
                var postReason = (e && (e.error || e.message)) || "display update error";
                status("Join sent, waiting for the host (" + postReason + ").", true);
                return;
            }
            // Join refusals and failures land here in plain words. A full
            // room is not a refusal: the join is stored and held.
            var msg = (e && (e.error || e.message)) || "";
            if (!msg && e && e._status) msg = "Relay returned HTTP " + e._status + ".";
            if (!msg) msg = "Join could not complete — check your connection and try again.";
            if (e && e.buy_url) msg += " Buy: " + e.buy_url;
            status(msg, true);
        });
    }

        return {
            bindAgendaToRoom: bindAgendaToRoom, startHost: startHost, hasAgeGatePass: hasAgeGatePass,
            sexRoomGateBlocked: sexRoomGateBlocked, lookupRoom: lookupRoom, persistedPreregClaim: persistedPreregClaim,
            persistPreregClaim: persistPreregClaim, confirmPreregBinding: confirmPreregBinding, confirmJoin: confirmJoin
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_START_LOOKUP_JOIN = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_START_LOOKUP_JOIN = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
