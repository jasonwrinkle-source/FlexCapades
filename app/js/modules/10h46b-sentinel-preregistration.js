/* ================================================================
   10h46b-sentinel-preregistration.js — Session room, verbatim split batch (2026-12-22):
   preregistration, recording identity, rating participation.
   Bodies moved verbatim from the facade module named in the
   facade header; deps passed in, api destructured back under
   the same names there. Loaded before the facade in the
   bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var UUID_RE = deps.UUID_RE,
            clearSharedMember = deps.clearSharedMember,
            cloneJson = deps.cloneJson,
            exchangeProfileSync = deps.exchangeProfileSync,
            isConsoleOnly = deps.isConsoleOnly,
            joinProfileOptions = deps.joinProfileOptions,
            loadSavedJoinProfile = deps.loadSavedJoinProfile,
            normalizeShareConsent = deps.normalizeShareConsent,
            postJoin = deps.postJoin,
            rememberJoinProfilePid = deps.rememberJoinProfilePid,
            rememberedJoinProfilePid = deps.rememberedJoinProfilePid,
            renderLive = deps.renderLive,
            roomCapGate = deps.roomCapGate,
            roomCode = deps.roomCode,
            roomDisplayNameFor = deps.roomDisplayNameFor,
            stagedEntryCapKey = deps.stagedEntryCapKey,
            status = deps.status,
            sxLocalStore = deps.sxLocalStore,
            syncPeers = deps.syncPeers,
            syncRoomStore = deps.syncRoomStore,
            thisDeviceEnrolled = deps.thisDeviceEnrolled,
            topicLabel = deps.topicLabel,
            ui = deps.ui,
            ownProfileIdentity = deps.ownProfileIdentity,
            ensureOwnRecordingProfile = deps.ensureOwnRecordingProfile;

    var PREREG_KEY = "sxPreregisteredGroup.v1";
    function normalizePreregistered(list) {
        var seen = {}, out = [];
        (Array.isArray(list) ? list : []).forEach(function (e, i) {
            if (!e || typeof e !== "object") return;
            var name = String(e.name || "").trim().replace(/\s+/g, " ").slice(0, 80);
            if (!name) return;
            var uuid = typeof e.profileUuid === "string" && UUID_RE.test(e.profileUuid.trim())
                ? e.profileUuid.trim() : null;
            var entryId = String(e.entryId || "").trim().slice(0, 80) ||
                ("expected-" + (uuid || name.toLowerCase().replace(/[^a-z0-9]+/g, "-")) + "-" + i);
            if (seen[entryId]) return;
            // One entry per profile ID: a second entry naming the
            // same profile ID is a duplicate, never a merge.
            if (uuid && out.some(function (x) { return x.profileUuid === uuid; })) return;
            seen[entryId] = true;
            out.push({
                entryId: entryId, name: name, profileUuid: uuid,
                profileLocalId: e.profileLocalId ? String(e.profileLocalId).slice(0, 80) : null,
                source: e.source === "existing" && e.profileLocalId ? "existing" : "placeholder",
                sharingScope: e.sharingScope === "group" ? "group" : "private",
                boundSeatId: e.boundSeatId ? String(e.boundSeatId).slice(0, 80) : null,
                boundProfileUuid: typeof e.boundProfileUuid === "string" && UUID_RE.test(e.boundProfileUuid)
                    ? e.boundProfileUuid : null,
                roomCode: e.roomCode ? String(e.roomCode).trim().toUpperCase().slice(0, 8) : null,
                localOnly: !!e.localOnly,
                sourceClass: e.sourceClass ? String(e.sourceClass).slice(0, 40) : null,
                rosterKey: e.rosterKey ? String(e.rosterKey).slice(0, 120) : null
            });
        });
        return out.slice(0, 200);
    }
    function loadPreregistered() {
        try {
            var raw = sxLocalStore().get(PREREG_KEY);
            var obj = raw ? JSON.parse(raw) : null;
            return normalizePreregistered(obj && obj.entries);
        } catch (e) { return []; }
    }
    function savePreregistered(entries) {
        var clean = normalizePreregistered(entries);
        try {
            sxLocalStore().set(PREREG_KEY,
                JSON.stringify({ version: 1, entries: clean }));
        } catch (e) { /* storage unavailable: caller still gets clean list */ }
        return clean;
    }
    function roomCapRemovedKeys(code) {
        try {
            var raw = sxLocalStore().get("sxRoomCapRemoved:" + code);
            var arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) { return []; }
    }
    function markRoomCapRemoved(code, keys) {
        var cur = roomCapRemovedKeys(code);
        (keys || []).forEach(function (k) {
            if (k && cur.indexOf(k) < 0) cur.push(k);
        });
        try {
            sxLocalStore().set("sxRoomCapRemoved:" + code,
                JSON.stringify(cur.slice(-200)));
        } catch (e) { /* removal still applies this session */ }
        return cur;
    }
    function loadPreregisteredForRoom(code) {
        var all = loadPreregistered();
        if (!code) return all;
        var removed = roomCapRemovedKeys(code);
        return all.filter(function (e) {
            if (e.roomCode && e.roomCode !== code) return false;
            return removed.indexOf(stagedEntryCapKey(e)) < 0 &&
                removed.indexOf("entry:" + e.entryId) < 0;
        });
    }
    function adoptPreregisteredForRoom(code) {
        // Room shell created first: unscoped expected entries are
        // cast into THIS room; entries for another room stay put.
        var adopted = loadPreregistered().map(function (e) {
            if (!e.roomCode) e.roomCode = code;
            return e;
        });
        savePreregistered(adopted);
        return loadPreregisteredForRoom(code);
    }
    function publicExpectedGroup(entries) {
        // What rides sealed in room info: name + profile ID only.
        // No ratings, no sharing scope, no host-local profile id.
        return normalizePreregistered(entries).filter(function (e) { return !e.localOnly; }).map(function (e) {
            return { entryId: e.entryId, name: e.name,
                profileUuid: e.profileUuid, source: e.source };
        });
    }
    /* Topics a preregistered group contributes to planning.
       bridge: { veilAllowedTopicIds(localId), ratedTopicIds(localId),
                 topicLabel(topicId) } — injected so the rule is
       testable and the Veil scope comes from the canonical host
       bridge, never recomputed here. Fail-closed: missing bridge
       scope contributes nothing. */
    function preregisteredContributedTopics(entries, bridge) {
        var byTopic = {};
        normalizePreregistered(entries).forEach(function (e) {
            if (e.source !== "existing" || !e.profileLocalId) return;
            if (e.sharingScope !== "group") return; // private: excluded
            if (!bridge || typeof bridge.veilAllowedTopicIds !== "function" ||
                typeof bridge.ratedTopicIds !== "function") return;
            var veil = bridge.veilAllowedTopicIds(e.profileLocalId);
            var rated = bridge.ratedTopicIds(e.profileLocalId);
            if (!Array.isArray(veil) || !Array.isArray(rated)) return;
            var veilSet = {};
            veil.forEach(function (t) { veilSet[t] = true; });
            rated.forEach(function (tid) {
                if (!veilSet[tid]) return; // Veiled: excluded
                var rec = byTopic[tid] || (byTopic[tid] = {
                    topicId: tid,
                    label: bridge.topicLabel ? bridge.topicLabel(tid) : tid,
                    from: [], source: "host-local profile, group-shared opt-in"
                });
                if (rec.from.indexOf(e.name) < 0) rec.from.push(e.name);
            });
        });
        return Object.keys(byTopic).map(function (k) { return byTopic[k]; })
            .sort(function (a, b) {
                return (b.from.length - a.from.length) ||
                    String(a.label).localeCompare(String(b.label)) ||
                    a.topicId.localeCompare(b.topicId);
            });
    }
    function defaultPreregBridge() {
        var b = (typeof window !== "undefined" && window.__sxCastBuilderHost) || null;
        if (!b) return null;
        return {
            veilAllowedTopicIds: function (id) { return b.veilAllowedTopicIds(id); },
            ratedTopicIds: function (id) {
                return b.targetRatedTopicIds ? b.targetRatedTopicIds("opened:" + id) : [];
            },
            topicLabel: function (tid) { return topicLabel(tid); }
        };
    }
    /* Seat <-> expected-entry binding. Participant-confirmed:
       the joining person selects (or later confirms) their entry;
       a profile-ID match alone is "match-unconfirmed", never a
       silent binding. A confirmed entry whose profile ID differs
       from the seat's profile ID is a mismatch warning for host
       and guest — nothing merges, no ratings move. A placeholder
       with no profile ID binds on confirmation alone. */
    function matchPreregistration(entries, claim) {
        claim = claim || {};
        /* localOnly = profile loaded on the host device. It is
           matchable by exact profile ID (unification) even though
           it is never published to guests as an expected seat. */
        var list = normalizePreregistered(entries);
        var uuid = typeof claim.profileUuid === "string" && UUID_RE.test(claim.profileUuid)
            ? claim.profileUuid : null;
        var claimed = claim.entryId
            ? list.filter(function (e) { return e.entryId === claim.entryId; })[0] : null;
        if (claim.entryId && !claimed) {
            return { status: "mismatch", entry: null,
                warning: "That expected-group entry is not in this room's preregistered group. Nothing was merged; join as yourself or ask the host to check the expected group." };
        }
        if (claimed) {
            if (claimed.profileUuid && uuid && claimed.profileUuid !== uuid) {
                return { status: "mismatch", entry: claimed,
                    warning: "Profile mismatch: the expected seat for " + claimed.name +
                        " carries a different profile ID than the profile active on this device. " +
                        "Nothing was merged and no ratings moved. Switch to the expected profile, or join as yourself and tell the host." };
            }
            if (claimed.profileUuid && !uuid) {
                return { status: "mismatch", entry: claimed,
                    warning: "Profile mismatch: the expected seat for " + claimed.name +
                        " carries a profile ID, but this device has no profile ID to match it. Nothing was merged." };
            }
            if (!claim.confirmed && !(claimed.localOnly && claimed.profileUuid && uuid && claimed.profileUuid === uuid)) {
                return { status: "match-unconfirmed", entry: claimed,
                    warning: "This looks like the expected seat for " + claimed.name +
                        " — confirm it is you to claim this seat. Nothing is claimed silently." };
            }
            /* A profile ID is not authority (2026-12-19): binding a
               seat that carries a profile ID requires a signed claim
               from a device the host has enrolled for that profile.
               Anyone holding a shared copy has the ID; they do not
               have an enrolled device key. Placeholders with no
               profile ID still bind on confirmation alone. */
            if (claimed.profileUuid && claim.authority !== "enrolled") {
                return { status: "match-unconfirmed", entry: claimed,
                    warning: "This device is not enrolled for " + claimed.name +
                        "'s profile, so the seat is not bound yet. A profile ID alone proves nothing — " +
                        "the host approving this seat enrolls this device. Nothing was merged." };
            }
            return { status: "bound", entry: claimed, warning: "" };
        }
        var byUuid = uuid ? list.filter(function (e) { return e.profileUuid === uuid; })[0] : null;
        if (byUuid) {
            /* Same profile ID presented from the person's own
               phone IS the same identifier the host loaded:
               unify automatically, one person addressed once.
               No ratings merge or move — the live phone is
               authoritative for its own profile. Name-only
               resemblance below still never binds silently. */
            if (byUuid.localOnly && claim.authority === "enrolled")
                return { status: "bound", entry: byUuid, warning: "" };
            if (byUuid.localOnly) return { status: "match-unconfirmed", entry: byUuid,
                warning: "A device presenting " + byUuid.name + "'s profile ID joined, but that device is not " +
                    "enrolled for the profile — a shared copy carries the ID, not authority. " +
                    "Approve the seat to enroll this device if it really is " + byUuid.name + "." };
            return { status: "match-unconfirmed", entry: byUuid,
                warning: "Your profile ID matches the expected seat for " + byUuid.name +
                    " — confirm it is you to claim this seat. Nothing is claimed silently." };
        }
        var byName = claim.name ? list.filter(function (e) {
            return e.name.trim().toLowerCase() === String(claim.name).trim().toLowerCase() &&
                e.profileUuid && uuid && e.profileUuid !== uuid;
        })[0] : null;
        if (byName) {
            return { status: "mismatch", entry: byName,
                warning: "Profile mismatch: an expected seat for " + byName.name +
                    " carries a different profile ID than the profile active on this device. " +
                    "Nothing was merged and no ratings moved." };
        }
        return { status: list.length ? "unregistered" : "none", entry: null, warning: "" };
    }
    function preregisteredRosterText(entries, members) {
        var liveByEntry = {};
        Object.keys(members || {}).forEach(function (id) {
            var m = members[id];
            if (m && m.admitted && m.prereg && m.prereg.status === "bound" && m.prereg.entryId) {
                liveByEntry[m.prereg.entryId] = m;
            }
        });
        /* Loaded (localOnly) profiles are named here only once
           their owner is live and bound — then as ONE unified
           person, never as a loaded copy plus a guest. Absent
           loaded profiles stay unnamed in the prompt. */
        var list = normalizePreregistered(entries).filter(function (e) {
            return !e.localOnly || !!liveByEntry[e.entryId];
        });
        if (!list.length) return "";
        return "PREREGISTERED expected group (built by the host in Stager before planning; " +
            "an expected person is NOT a live participant until they join and confirm their seat live below — " +
            "never attribute testimony or a rating to an expected-but-absent person): " +
            list.map(function (e) {
                var live = liveByEntry[e.entryId];
                return e.name + (live
                    ? " [live as " + (live.name || e.name) +
                      (e.localOnly ? " — same profile the host had loaded, unified under one identifier; address this person once, never as a loaded copy plus a guest" : "") + "]"
                    : " [expected, not yet live]") +
                    (e.source === "placeholder" ? " (invite placeholder)" : "");
            }).join(", ") + ".";
    }
    /* Recording identity follows this device's explicit rating
       participation. Console-only host/co-host devices run the
       room without creating, selecting, or claiming a profile.
       A rating device's comment identity is its recording
       profile; switching it mid-room is announced, never silent,
       and ratings already made stay where they were made. */
    function consoleIdentity(s) {
        return { pid: null, activePid: null, name: (s && s.name) || "Host",
            uuid: null, sample: false, recording: false, reason: "console-only" };
    }
    function syncOwnIdentity(s) {
        if (!s) return ownProfileIdentity();
        var self = s.members[s.me];
        /* Derived console-only heals in-room (Jason, 2026-12-27):
           a host seat that was console-only merely because no
           profile was loaded on this map/device starts rating
           the moment one is loaded, created, or imported —
           no disconnect, no re-copy. An explicit Console-only
           pick is a decision and is honored until the person
           picks a Host profile again. */
        if (isConsoleOnly(s) && s.role === "host" &&
                !s.consoleOnlyExplicit && !s._healingHostProfile) {
            var healed = ownProfileIdentity();
            if (healed && healed.recording && healed.pid &&
                    s._healAttemptedPid !== healed.pid) {
                s._healAttemptedPid = healed.pid;
                s._healingHostProfile = true;
                Promise.resolve()
                    .then(function () {
                        return setRatingParticipation(true, healed.pid);
                    })
                    .catch(function () {})
                    .then(function () { s._healingHostProfile = false; });
            }
        }
        if (isConsoleOnly(s)) {
            s.profileUuid = null;
            if (self) {
                self.name = s.name || self.name || "Host";
                self.profileUuid = null;
                self.consoleOnly = true;
                self.authority = "none";
                clearSharedMember(self);
            }
            return consoleIdentity(s);
        }
        var identity = ensureOwnRecordingProfile(s.name);
        if (self) self.consoleOnly = false;
        var displayName = s.displayNameExplicit
            ? s.name : roomDisplayNameFor(identity.name);
        if (identity.recording && identity.name &&
            (displayName !== s.name || (identity.uuid && identity.uuid !== s.profileUuid))) {
            var was = s.name;
            s.name = displayName || s.name;
            s.profileUuid = identity.uuid || s.profileUuid || null;
            if (self) { self.name = s.name; self.profileUuid = s.profileUuid; }
            if (s.key && s.code) {
                postJoin(s, { identityUpdate: true }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:6998", e); });
            }
            if (was && was !== s.name) {
                status("Room identity updated: this device now records and comments as " + s.name +
                    ". Ratings already made stay on the profile that made them.");
                if (s.role === "host") {
                    if (s.info) { s.info.hostName = s.name; s.post("info", s.info).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7004", e); }); }
                    if (s.broadcastRoster) s.broadcastRoster().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7005", e); });
                }
            }
        } else if (identity.uuid && !s.profileUuid) {
            s.profileUuid = identity.uuid;
            if (self) self.profileUuid = s.profileUuid;
        }
        return identity;
    }
    /* Host seat profile == recording-as profile, always (Jason,
       2026-12-19): one picker over every host-loaded profile —
       which, since client profiles relay and load on the host
       by default, is every profile in the room — plus Console
       only. Choosing a profile makes it both the seat's profile
       and the profile this device records as; there is no
       second identity to drift from it. */
    function setRatingParticipation(on, pid) {
        var s = ui.session;
        if (!s) return Promise.resolve(null);
        if (on && (pid || !ownProfileIdentity().recording)) {
            var remembered = rememberedJoinProfilePid();
            var options = joinProfileOptions();
            var pick = options.filter(function (o) { return o.pid === pid; })[0] ||
                (!pid && options.filter(function (o) { return o.pid === remembered; })[0]) ||
                (!pid ? options[0] : null) || null;
            if (pick && pick.saved) {
                return loadSavedJoinProfile(pick).then(function (loadedId) {
                    if (!loadedId) {
                        status("Your saved profile could not be loaded here — open it from the profile tabs first. Nothing was created for you.", true);
                        return null;
                    }
                    rememberJoinProfilePid(loadedId);
                    return setRatingParticipation(on, loadedId);
                });
            }
            if (!pick) {
                status("No profile on this device to rate as — load or create your named profile first, or rate from your phone. Nothing was created for you.", true);
                return Promise.resolve(null);
            }
            if (pick.uuid) {
                var rateGate = roomCapGate(s, { profileUuid: pick.uuid,
                    seatId: s.me }, { replaceSeatId: s.me });
                var knownCount = s.info && s.info.roomCap
                    ? Number(s.info.roomCap.count) || 0 : 0;
                if (!rateGate.allowed ||
                    (!rateGate.alreadyCounted && knownCount >= rateGate.cap &&
                     s.role !== "host")) {
                    status("Room full at " + rateGate.cap +
                        " — this device stays console only until a slot opens or the cap rises. Nobody was kicked out.", true);
                    renderLive(true);
                    return Promise.resolve(null);
                }
            }
            if (pick.sampleFlagged) {
                /* Explicitly picking a sample-flagged loaded
                   profile as the host seat claims it as their
                   own recording profile, same as join. */
                try {
                    var rateFlags = window.SX && window.SX.State &&
                        window.SX.State.raw &&
                        window.SX.State.raw.sampleFlags;
                    if (rateFlags) rateFlags[pick.pid] = false;
                } catch (e) { /* identity check below reports truth */ }
            }
            try {
                var rateStore = window.FlexcapadesStore;
                if (rateStore && typeof rateStore.setActiveProfileId === "function")
                    rateStore.setActiveProfileId(pick.pid);
                if (window.SX && window.SX.State &&
                    typeof window.SX.State.setActiveProfileId === "function")
                    window.SX.State.setActiveProfileId(pick.pid);
            } catch (e) { /* identity check below reports the truth */ }
            s.roomProfilePid = pick.pid;
            if (s.role === "host") s.hostProfilePid = pick.pid;
            if (!ownProfileIdentity().recording) {
                s.roomProfilePid = null;
                if (s.role === "host") s.hostProfilePid = null;
                status("Could not activate " + pick.name + " on this device — load your named profile first. Nothing was created for you.", true);
                return Promise.resolve(null);
            }
            rememberJoinProfilePid(pick.pid);
        }
        s.ratingParticipation = !!on;
        /* Explicit choice (2026-12-27): picking Console only
           here is a decision restore must honor even when a
           profile is loaded; picking a profile clears it. A
           merely-derived console seat (no profile at create)
           carries no explicit flag and heals on restore. */
        s.consoleOnlyExplicit = !on;
        try { var _rec = JSON.parse(sxLocalStore().get("sxActiveRoom.v1") || "null");
            if (_rec && _rec.code === s.code) { _rec.consoleOnly = !on;
                _rec.consoleOnlyExplicit = !on;
                _rec.profilePid = on ? (s.roomProfilePid || _rec.profilePid || null) : null;
                if (!_rec.seatId && s.me) _rec.seatId = s.me;
                sxLocalStore().set("sxActiveRoom.v1", JSON.stringify(_rec)); } } catch (e) { /* storage unavailable or quota exceeded */ }
        if (!on) {
            s.roomProfilePid = null;
            if (s.role === "host") s.hostProfilePid = null;
        }
        var identity = syncOwnIdentity(s);
        if (on && identity && identity.pid && !s.roomProfilePid) {
            s.roomProfilePid = identity.pid;
            if (s.role === "host") s.hostProfilePid = identity.pid;
        }
        if (typeof window !== "undefined" && window.SX && typeof window.SX.sxRenderProfileTabs === "function") {
            try { window.SX.sxRenderProfileTabs(); } catch (e) { /* badge refresh optional */ }
        }
        var self = s.member(s.me);
        self.name = s.name; self.consoleOnly = !on;
        if (s.role==="host" && on && s.profileUuid) {
            var selectedUuid=s.profileUuid;
            thisDeviceEnrolled(selectedUuid).then(function (verified) {
                if (!verified || s!==ui.session || s.profileUuid!==selectedUuid || self.consoleOnly) return;
                self.authority="enrolled";
                s.broadcastRoster().then(function () {
                    syncPeers(s,selectedUuid).forEach(function (id) {exchangeProfileSync(s,id);});
                }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7094", e); });
            });
        }
        self.profileUuid = on ? s.profileUuid : null;
        if (!on) {
            clearSharedMember(self);
            s.share = normalizeShareConsent(
                { audience: "private", scope: "agenda", veiled: s.veil,
                  seq: (s.shareSeq = (s.shareSeq || 0) + 1) }, s.info);
            self.share = cloneJson(s.share);
        }
        var jobs = [];
        if (s.key && s.code) jobs.push(postJoin(s, { identityUpdate: true }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7106", e); }));
        if (s.role === "host") {
            if (s.info) {
                s.info.hostName = s.name;
                s.info.hostConsoleOnly = !on;
                if (s.key && s.code) jobs.push(s.post("info", s.info).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7111", e); }));
            }
            if (s.broadcastRoster) jobs.push(s.broadcastRoster().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:7113", e); }));
        }
        renderLive(true);
        if (typeof syncRoomStore === "function") syncRoomStore("rating-participation");
        var bindingNote = "";
        if (s.role === "host" && ui.mcp && ui.mcp.bindingCode && !ui.mcp.stopped &&
            (ui.mcp.hostProfileUuid || null) !== (on ? (s.profileUuid || null) : null)) {
            /* Host-console rating sync (2026-12-27): the poll
               reconcile in 10h43 posts host_profile within one
               cycle — no disconnect/fresh prompt for this. */
            ui.mcp.pendingHostProfile = true;
            bindingNote = on && !s.profileUuid
                ? " Sage cannot claim this seat yet: the profile has no profile ID."
                : " Sage is being told automatically — no need to disconnect or copy a fresh prompt.";
        }
        status((on
            ? "This device now rates as " + s.name +
              ". Host/co-host permission is unchanged."
            : "Console only on this device — it can run the room, but it claims no profile and records no ratings. Choose a profile here, or rate from another phone.") +
            bindingNote);
        return Promise.all(jobs).then(function () { return identity; });
    }
        return {
        PREREG_KEY: PREREG_KEY, normalizePreregistered: normalizePreregistered,
            loadPreregistered: loadPreregistered, savePreregistered: savePreregistered,
            roomCapRemovedKeys: roomCapRemovedKeys, markRoomCapRemoved: markRoomCapRemoved,
            loadPreregisteredForRoom: loadPreregisteredForRoom,
            adoptPreregisteredForRoom: adoptPreregisteredForRoom,
            publicExpectedGroup: publicExpectedGroup,
            preregisteredContributedTopics: preregisteredContributedTopics,
            defaultPreregBridge: defaultPreregBridge, matchPreregistration: matchPreregistration,
            preregisteredRosterText: preregisteredRosterText, consoleIdentity: consoleIdentity,
            syncOwnIdentity: syncOwnIdentity, setRatingParticipation: setRatingParticipation
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_PREREGISTRATION = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_PREREGISTRATION = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
