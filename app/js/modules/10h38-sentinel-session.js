/* ================================================================
   10h38-sentinel-session.js — Session room, Phase 3 seam
   (Room session + handle/apply, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var cloneJson = deps.cloneJson;
        var open = deps.open;
        var relay = deps.relay;
        var FACILITATOR_MODES = deps.FACILITATOR_MODES;
        var POLL_MS = deps.POLL_MS;
        var acceptProfileSync = deps.acceptProfileSync;
        var acceptRoomComment = deps.acceptRoomComment;
        var acceptTabletop = deps.acceptTabletop;
        var admissionGate = deps.admissionGate;
        var advance = deps.advance;
        var agendaClockControl = deps.agendaClockControl;
        var agendaQuestions = deps.agendaQuestions;
        var agendaStepForTopic = deps.agendaStepForTopic;
        var applyCarrybackAsHost = deps.applyCarrybackAsHost;
        var applyDecisionAsHost = deps.applyDecisionAsHost;
        var applyFlowAsFacilitator = deps.applyFlowAsFacilitator;
        var applyFlowConfirm = deps.applyFlowConfirm;
        var applyGhostProposalAsParticipant = deps.applyGhostProposalAsParticipant;
        var applyHostAssignment = deps.applyHostAssignment;
        var applyPackUpdate = deps.applyPackUpdate;
        var applyPauseRequest = deps.applyPauseRequest;
        var applyServerClock = deps.applyServerClock;
        var toggleAgendaClock = deps.toggleAgendaClock;
        var breakoutActive = deps.breakoutActive;
        var breakoutGroupFor = deps.breakoutGroupFor;
        var breakoutWithMember = deps.breakoutWithMember;
        var breakoutWithoutMember = deps.breakoutWithoutMember;
        var moveBreakoutMember = deps.moveBreakoutMember;
        var bringAllLive = deps.bringAllLive;
        var capTokenForKey = deps.capTokenForKey;
        var checkFloorTimeout = deps.checkFloorTimeout;
        var claimAuthority = deps.claimAuthority;
        var clearAgendaPreview = deps.clearAgendaPreview;
        var clearSharedMember = deps.clearSharedMember;
        var closeMcpBindingServer = deps.closeMcpBindingServer;
        var cohostPreselectIds = deps.cohostPreselectIds;
        var convRecord = deps.convRecord;
        var defaultShareConsent = deps.defaultShareConsent;
        var enrollProfileDevice = deps.enrollProfileDevice;
        var ensureForeignTopic = deps.ensureForeignTopic;
        var exchangeProfileSync = deps.exchangeProfileSync;
        var focusTopic = deps.focusTopic;
        var forwardGhostStateToMcp = deps.forwardGhostStateToMcp;
        var forwardNudgeToMcp = deps.forwardNudgeToMcp;
        var forwardTabletopResponse = deps.forwardTabletopResponse;
        var handleFloorIntent = deps.handleFloorIntent;
        var handleHostDeparture = deps.handleHostDeparture;
        var hostAssignmentOf = deps.hostAssignmentOf;
        var hostClearLoadedClientProfile = deps.hostClearLoadedClientProfile;
        var hostLoadClientProfile = deps.hostLoadClientProfile;
        var isBreakoutFacilitator = deps.isBreakoutFacilitator;
        var isCohost = deps.isCohost;
        var ixAccept = deps.ixAccept;
        var ixAuthority = deps.ixAuthority;
        var ixOffer = deps.ixOffer;
        var ixReset = deps.ixReset;
        var leaveVoiceRoom = deps.leaveVoiceRoom;
        var loadPreregistered = deps.loadPreregistered;
        var loadPreregisteredForRoom = deps.loadPreregisteredForRoom;
        var loadProfileDevices = deps.loadProfileDevices;
        var matchPreregistration = deps.matchPreregistration;
        var maybePostDoorHeartbeat = deps.maybePostDoorHeartbeat;
        var normalizeAgenda = deps.normalizeAgenda;
        var normalizeBreakout = deps.normalizeBreakout;
        var normalizeCanonicalCandidate = deps.normalizeCanonicalCandidate;
        var normalizeCarrybackTheme = deps.normalizeCarrybackTheme;
        var normalizeDecisionState = deps.normalizeDecisionState;
        var normalizeFloorState = deps.normalizeFloorState;
        var normalizeNudge = deps.normalizeNudge;
        var normalizeRoomComment = deps.normalizeRoomComment;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var normalizeTabletop = deps.normalizeTabletop;
        var normalizeVoiceDescriptor = deps.normalizeVoiceDescriptor;
        var noteLiveFocus = deps.noteLiveFocus;
        var noteLostSignal = deps.noteLostSignal;
        var notePulse = deps.notePulse;
        var orderedMemberIds = deps.orderedMemberIds;
        var ownBreakoutGroup = deps.ownBreakoutGroup;
        var ownSharedRatings = deps.ownSharedRatings;
        var packMember = deps.packMember;
        var pairwiseKey = deps.pairwiseKey;
        var pollMcpOnce = deps.pollMcpOnce;
        var postAdmittedRoomState = deps.postAdmittedRoomState;
        var postDoorState = deps.postDoorState;
        var privateMixPriority = deps.privateMixPriority;
        var publicId = deps.publicId;
        var pushCaption = deps.pushCaption;
        var publicPoint = deps.publicPoint;
        var orderedMemberIds = deps.orderedMemberIds;
        var queueTypedAsk = deps.queueTypedAsk;
        var randId = deps.randId;
        var ratingSurface = deps.ratingSurface;
        var reasonHighlightKey = deps.reasonHighlightKey;
        var recordAgendaSignal = deps.recordAgendaSignal;
        var recordVoiceConsent = deps.recordVoiceConsent;
        var registerProposedTopic = deps.registerProposedTopic;
        var relayAgendaClock = deps.relayAgendaClock;
        var relayPrivateAsk = deps.relayPrivateAsk;
        var renderLive = deps.renderLive;
        var roomSkin = deps.roomSkin;
        var sanitizeProfileDetails = deps.sanitizeProfileDetails;
        var savePreregistered = deps.savePreregistered;
        var seal = deps.seal;
        var sendPackUpdate = deps.sendPackUpdate;
        var setFacilitatorMode = deps.setFacilitatorMode;
        var setVoiceMic = deps.setVoiceMic;
        var shareAllowsTopic = deps.shareAllowsTopic;
        var shareRecipientAllows = deps.shareRecipientAllows;
        var shareScopeAllows = deps.shareScopeAllows;
        var status = deps.status;
        var stopMcpBinding = deps.stopMcpBinding;
        var syncPeers = deps.syncPeers;
        var syncRoomCapInfo = deps.syncRoomCapInfo;
        var ui = deps.ui;
        var validVoicePass = deps.validVoicePass;
        var validateReasonHighlights = deps.validateReasonHighlights;
        var validateVisual = deps.validateVisual;
        var verifyProfileClaim = deps.verifyProfileClaim;
        var voiceAfterAdmission = deps.voiceAfterAdmission;
        var voiceConsentOwnVeilRevoke = deps.voiceConsentOwnVeilRevoke;
        var voiceConsentVeilRevoke = deps.voiceConsentVeilRevoke;
        var voiceEligible = deps.voiceEligible;
        var voiceScopeFor = deps.voiceScopeFor;
        var wanderingAllowed = deps.wanderingAllowed;

    /* ---------- room session ---------- */
    function Session(role) {
        this.surfaceSeq = Date.now();
        this.role = role;               // "host" | "client"
        this.me = randId(role === "host" ? "host" : "guest");
        this.seq = 0;
        this.lastSeen = 0;
        this.timer = null;
        this.members = {};              // id -> {name, admitted, done:{}, ratings:{}, profile}
        this.step = -1;
        this.questions = [];
        this.agenda = null;
        this.focus = null;              // {topicId, stepIndex, seq, source, outsideAgenda}
        this.focusSeq = 0;
        this.focusHistory = [];         // topicIds in live order (local review deck)
        this.localReviewTopicId = null; // LOCAL review only; never room focus
        this.agendaStartedAt = null;    // epoch ms for timed agenda
        this.agendaPausedElapsed = null;
        this.serverClock = null;        // server-authoritative clock state
        this.clockSource = null;        // "server" | "local" | null
        this._clockTransitionApplied = 0;
        this.nudges = {};               // voter id -> latest nudge at its focusSeq
        this.reasonHighlights = {};     // topicId -> {topicId, seq, source, reasons[]}
        this.reasonHighlightSeq = 0;
        this.visual = null;             // facilitator visual for current topic (display only)
        this._flashReasonKeys = {};     // topicId|reasonId|flank -> expiry ms
        this.myNudge = null;
        this.comments = [];             // host: received push-to-talk comments
        this.roomMessages = [];         // whole-room text (broadcast, admitted only)
        this.whispers = [];             // private host/cofacilitator <-> participant words (pairwise sealed, never broadcast)
        this.myComments = [];           // own sent comments, recorded on this device
        this.myPrivateAsks = [];        // own private AI questions + answers (this device only)
        this.privateAskRelayCount = 0;  // facilitator phone: relayed count, text never displayed/stored
        this.lostSignalAt = 0;          // own "I'm lost" cooldown stamp
        this._lostSeats = {};           // facilitator phone: seat->ts, memory only, never rendered
        this.lostCueAt = 0;             // facilitator phone: last aggregate cue stamp
        this.myPulse = { enjoyment: null, endurance: null, depth: null };
        this.shareHeat = false;         // own opt-in: profile Heat in pulse aggregate
        // ^ own Help & pulse sliders; null = UNSET (never zero)
        this._pulseSeats = {};          // facilitator: seat->latest, memory only
        this._pulseBaseline = {};       // facilitator: slider->median baseline
        this.pulseCueAt = 0;            // facilitator: last pulse cue stamp
        this.pulseCue = null;           // facilitator: last cue bands only
        this.flowQuestions = [];        // facilitator arbiter: all queued questions
        this.myFlowQuestions = [];      // own queued questions (group + private)
        this.flowGroupQuestions = [];   // broadcast group queue view
        this.flowCommitments = [];      // confirmed commitments only
        this.myCommitmentProposals = []; // facilitator-proposed, awaiting my confirm
        this._markerSeats = {};         // facilitator: kind->seat->ts, memory only
        this.flowMarkers = null;        // aggregate marker cue bands only
        this._markerCueAt = {};         // facilitator: kind->last cue stamp
        this.floor = { holder: null, queue: [], seq: 0 }; // tap-to-identify speaker (host arbitrates)
        this.ghostProposals = {};       // topicId -> own unconfirmed ghost (private)
        this.proposedTopics = {};       // local topicId -> facilitator-proposed record (Tier 1)
        this.previousFocus = null;      // focus before a proposed topic (host veto returns here)
        this._ghostDispatched = {};     // host: clientId -> routed (dedupe)
        this._ghostStateQueue = [];     // host: confirm/dismiss counts awaiting MCP
        this.info = null;               // {approval, distribution, sharing, skin, hostPub, agenda}
        this.share = defaultShareConsent(); // own opt-in; private until chosen
        this.shareSeq = 0;
        this.inheritedHost = false;     // true after host-leaves succession
        this.hostAssignment = null;     // {hostSeatId, cohostSeatIds, seq} seat IDs only
        this._cohostPreselectApplied = {};
        this.breakout = null;           // subgroup assignment state (host-broadcast)
        this.breadcrumbs = [];          // confirmed discoveries on this device
        this.canonicalCandidates = {};  // host: key -> offered candidate (reconvene filter-up)
        this._canonicalOwnSelected = {};   // own explicit opt-ins, by candidate key
        this._canonicalPacketSelected = {}; // host explicit opt-ins for the packet
        this._breakoutFocusSeq = {};    // groupId -> last scoped focus seq
        this.voice = null;              // host-broadcast voice descriptor (no secrets)
        this.voiceCapability = null;    // own sealed capability for current scope
        this.ratingParticipation = null; // false = console only; true = profile rates here
        this.consoleOnlyExplicit = false; // true only when the person picked Console only (restore honors it; derived console heals)
        this.veil = false;
        this.onNewAdmitted = null;      // group sharers resend snapshot to late joiners
        this.onChange = function () {};
        this.onError = function () {};
    }
    function directOnly(kind) {
        return ["voice","whisper","private-ask","private-answer",
            "lost-signal","pulse","flow","flow-confirm","carryback","decision",
            "agenda-signal",
            "ix-request","ix-offer",
            "profile-sync"].includes(kind);
    }
    function directPeer(s,id) {
        var member = s.members[id];
        var pub = id === s.hostId && s.info ? s.info.hostPub : member && member.admitted && member.pub;
        if (!s.pair || !pub || id === s.me) throw new Error("Missing private connection");
        var pins = s.directPins || (s.directPins = new Map());
        var value = publicId(pub);
        if (pins.has(id) && pins.get(id) !== value) throw new Error("Private connection changed. Rejoin the room.");
        pins.set(id,value);
        return publicPoint(value);
    }
    function endPrivateSession(s) {
        if (ui.session === s) {
            leaveVoiceRoom();
            ui.voiceHost = ui.voiceAgentCaps = null;
        }
        s.voiceCapability = s.voice = null;
        s.directPins = null;
        s.whispers = [];
        s.pair = s.key = null;
    }
    Session.prototype.post = function (kind, obj, to, keyOverride) {
        var self = this;
        if (directOnly(kind)) {
            if (!keyOverride || keyOverride === this.key || !to) return Promise.reject(new Error("Private key required"));
            obj = Object.assign({},obj,{_route:[this.code,this.me,to,kind]});
        }
        return seal(keyOverride || this.key, obj).then(function (env) {
            return relay({
                action: "post", room: self.code, from: self.me,
                to: to || null, kind: kind, seq: ++self.seq, iv: env.iv, ct: env.ct
            });
        }).then(function (res) {
            if (!res.ok) {
                /* Visible broadcasts must not fail silently
                   in console only (Jason screenshot
                   2026-12-22: relay 400s while facilitator
                   prose blamed a mic glitch). Name the relay
                   rejection plainly, deduped. */
                if (["facilitator-text", "room-message",
                        "comment", "private-ask",
                        "private-answer"].includes(kind) &&
                        Date.now() -
                            (self._relayPostErrorAt || 0) > 30000) {
                    self._relayPostErrorAt = Date.now();
                    status("Room relay rejected this " + kind +
                        " message (" + (res._status || "error") +
                        ": " + (res.error || "unknown") +
                        ") — other phones did not receive it. " +
                        "This is not a microphone problem.", true);
                }
                throw res;
            }
            return res;
        });
    };
    Session.prototype.poll = function () {
        var self = this;
        maybePostDoorHeartbeat(this);
        return relay({ action: "poll", room: this.code, me: this.me, after: this.lastSeen })
            .then(function (res) {
                if (!res.ok) {
                    if (/^Room not found/i.test(res.error || "") && ui.session === self) {
                        ixReset(false);
                        endPrivateSession(self);
                        self.stopPolling();
                        ui.session = null;
                        ui.renderSig = "";
                        renderLive();
                    }
                    self._relayError = true;
                    self.onError(res.error || "Relay poll failed.");
                    return;
                }
                // Recovered: a stale "cannot reach the relay" from an
                // outage must not sit on screen after polls succeed
                // again (2026-12-16 phone report).
                if (self._relayError) { self._relayError = false; self.onError(""); }
                var chain = Promise.resolve();
                (res.envelopes || []).forEach(function (env) {
                    self.lastSeen = Math.max(self.lastSeen, env.id);
                    chain = chain.then(function () { return self.handle(env); });
                });
                return chain.then(function () {
                    if (res.clock) applyServerClock(self, res.clock);
                    if (self.role === "host" || isBreakoutFacilitator(self)) checkFloorTimeout();
                });
            })
            .catch(function () {
                self._relayError = true;
                self.onError("Cannot reach the room relay right now — retrying.");
            });
    };
    Session.prototype.startPolling = function () {
        var self = this;
        this.stopPolling();
        var generation = this.pollGeneration;
        var tick = function () { self.poll().then(function () {
            if (generation === self.pollGeneration) self.timer = /* raw timer: must survive bfcache/pagehide — poll: room relay loop, re-arms only on join */ setTimeout(tick, POLL_MS);
        }); };
        tick();
    };
    // Phone tabs get their timers throttled/frozen in the
    // background; poll at once when the tab is seen again so the
    // room state (and any stale relay error) refreshes immediately.
    if (typeof document !== "undefined" && document.addEventListener) {
        document.addEventListener("visibilitychange", function () {
            if (document.visibilityState !== "visible") return;
            if (ui.session && ui.session.timer) ui.session.poll();
            if (typeof pollMcpOnce === "function") pollMcpOnce();
        });
    }
    Session.prototype.stopPolling = function () {
        this.pollGeneration = (this.pollGeneration || 0) + 1;
        if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    };
    Session.prototype.member = function (id) {
        if (!this.members[id]) {
            this.members[id] = { id: id, name: "(joining…)", admitted: false, done: {}, ratings: {}, profile: null, veil: false, share: defaultShareConsent() };
        }
        return this.members[id];
    };
    Session.prototype.handle = function (env) {
        var self = this;
        if (directOnly(env.kind)) {
            return Promise.resolve().then(async function () {
                if (env.to !== self.me) return;
                var peer = directPeer(self,env.from);
                var key = await pairwiseKey(self.pair.privateKey,peer);
                var msg = await open(key,env);
                if (publicId(peer) !== publicId(directPeer(self,env.from)) ||
                    JSON.stringify(msg._route) !== JSON.stringify([self.code,env.from,self.me,env.kind])) return;
                self.apply(env,msg);
                self.onChange();
            }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:4532", e); }); // Never retry a private envelope with the room key.
        }
        // Host-only payloads are sealed to the host pairwise; try the
        // room key first, then the pairwise key for that sender.
        return open(this.key, env).catch(function () {
            var m = self.members[env.from];
            if (self.role === "host" && m && m.pub) {
                return pairwiseKey(self.pair.privateKey, m.pub).then(function (k) { return open(k, env); });
            }
            // Host-to-guest pairwise (ghost proposals): only the
            // addressed guest can open it; other room members
            // holding the room key cannot.
            if (self.role === "client" && env.from === self.hostId &&
                self.info && self.info.hostPub && self.pair) {
                return pairwiseKey(self.pair.privateKey, self.info.hostPub)
                    .then(function (k) { return open(k, env); });
            }
            // Breakout pairwise: subgroup facilitator <-> member
            // (comments, floor intents, ghost). The sender's room
            // public key rides the roster; a host-only payload
            // sealed to the host still cannot open this way.
            if (m && m.pub && self.pair) {
                return pairwiseKey(self.pair.privateKey, m.pub)
                    .then(function (k) { return open(k, env); });
            }
            throw new Error("unopenable");
        }).then(function (msg) {
            if (msg && msg._route) throw new Error("Unexpected private route");
            if (env.kind !== "join") return msg;
            return verifyProfileClaim(self.code, env.from, msg).then(function (fp) {
                msg._deviceFp = fp;
                // Recompute inherited roster membership locally. Never trust
                // a token supplied by a joining phone.
                delete msg._roomToken;
                if (self.inheritedHost && msg.profileUuid) {
                    return capTokenForKey(self,"uuid:"+String(msg.profileUuid).toLowerCase()).then(function (token) {
                        msg._roomToken=token;
                        return msg;
                    });
                }
                return msg;
            });
        }).then(function (msg) {
            self.apply(env, msg);
            self.onChange();
        }).catch(function () {
            // An envelope we cannot open is not ours to read (e.g. a
            // host-only payload seen by another client). Skip quietly.
        });
    };
    /* ---------- apply handlers ----------
       Per-kind handlers extracted from the former 44-case
       switch in Session.prototype.apply (2026-12-22).
       Case bodies moved verbatim (dedented one level;
       block-case braces dropped, their vars were already
       function-scoped): a case-level break is now return
       from the handler -- apply does nothing after
       dispatch, so return-from-handler is exactly the
       old break, and the join identity-switch return is
       unchanged. The shared var m is declared in each
       handler. this is the Session (handler.call).
       Authorization stays in apply, before dispatch. */
    var applyHandlers = {
        "door": function (env, msg) {
            var m;
            if (this.role === "client") {
                this.doorState = msg;
                this.waitingReason = msg.waitingReason || this.waitingReason || null;
                this.info = Object.assign({}, this.info || {}, {
                    hostName: msg.hostName, hostPub: msg.hostPub,
                    skin: msg.skin, approval: !!msg.approval,
                    distribution: msg.distribution || "host",
                    sharing: msg.sharing || (this.info && this.info.sharing),
                    roomCap: msg.roomCap || (this.info && this.info.roomCap),
                    voiceScope: msg.voiceScope ||
                        (this.info && this.info.voiceScope),
                    discordInvite: msg.discordInvite ||
                        (this.info && this.info.discordInvite)
                });
            }
            return;
        },
        "info": function (env, msg) {
            var m;
            if (this.role === "client" && !this.admitted &&
                this.members[this.me] && this.members[this.me]._joinedOnce) {
                /* Held at the door: full room info (agenda,
                   expected group, focus) is not applied until
                   admission, even if an older relay delivered it. */
                this.info = Object.assign({}, this.info || {}, {
                    hostName: msg.hostName, hostPub: msg.hostPub,
                    skin: msg.skin, approval: !!msg.approval,
                    distribution: msg.distribution,
                    sharing: msg.sharing, roomCap: msg.roomCap,
                    voiceScope: msg.voiceScope,
                    discordInvite: msg.discordInvite
                });
                return;
            }
            if (this.role === "client") {
                var priorScope = this.info &&
                    this.info.voiceScope;
                this.info = msg;
                if (["local", "discord", "livekit"]
                        .indexOf(msg.voiceScope) >= 0 &&
                        priorScope &&
                        priorScope !== msg.voiceScope &&
                        typeof status === "function")
                    status("Voice scope switched live: " +
                        (msg.voiceScope === "local"
                            ? "Local only — no Discord or " +
                              "LiveKit worker for this room."
                            : msg.voiceScope === "discord"
                            ? "Discord voice for this room."
                            : "LiveKit voice for this room."));
                if (msg.hostAssignment) applyHostAssignment(this, msg.hostAssignment);
                (msg.proposedTopics || []).forEach(function (t) { registerProposedTopic(t); });
                this.lobby = !!msg.lobby && !msg.agenda;
                this.agenda = msg.agenda ? normalizeAgenda(msg.agenda) : null;
                this.questions = msg.questions || agendaQuestions(this.agenda);
                if (msg.breakout) this.applyBreakoutState(msg.breakout);
                this.voice = normalizeVoiceDescriptor(msg.voice);
                if (!this.voice && ui.session === this && ui.voiceRoom)
                    leaveVoiceRoom();
                if (msg.focus && !breakoutActive(this)) this.applyFocus(msg.focus);
                if (msg.reasonHighlights) this.applyReasonHighlightState(msg.reasonHighlights);
                if (msg.visual === null) this.visual = null;
                else if (msg.visual) this.applyVisual(msg.visual);
                if (msg.floor && !breakoutActive(this)) this.applyFloorState(msg.floor);
            }
            return;
        },
        "join": function (env, msg) {
            var m;
            m = this.member(env.from);
            var rejoin = !!m.admitted || !!m._joinedOnce;
            var wasAdmittedSeat = !!m.admitted;
            var priorUuid = m.profileUuid || null;
            var priorConsole = !!m.consoleOnly;
            // A reconnect may refresh a key but cannot silently swap identities.
            if (this.role === "host" && wasAdmittedSeat && env.from !== this.me &&
                ((priorUuid && msg.profileUuid && priorUuid !== msg.profileUuid) ||
                 (m.deviceFp && m.deviceFp !== msg._deviceFp))) return;
            m._joinedOnce = true;
            m.unnamed = !String(msg.name || "").trim();
            m.name = msg.name || m.name || "Guest";
            if (msg.pub) m.pub = msg.pub;
            if (m.profileUuid!==msg.profileUuid) m.capToken=null;
            if (this.inheritedHost && msg._roomToken) m.capToken=msg._roomToken;
            m.consoleOnly = !!msg.consoleOnly;
            if (m.consoleOnly) {
                m.profileUuid = null;
                clearSharedMember(m);
            } else if (msg.profileUuid) m.profileUuid = String(msg.profileUuid);
            m.deviceFp = msg._deviceFp || null;
            m.authority = m.consoleOnly ? "none"
                : env.from === this.me ? "enrolled"
                : claimAuthority(m.profileUuid, m.deviceFp, loadProfileDevices());
            var veilWas = !!m.veil;
            m.veil = !!msg.veil;
            if (m.veil !== veilWas) voiceConsentVeilRevoke(this, env.from);
            // Preregistered seat binding: participant-confirmed
            // claim checked against the expected group carried
            // in room info (host) — mismatch warns, never merges.
            /* Host matches against EVERY profile loaded in
               Stager (localOnly included): a person who
               later joins from their own phone presenting the
               same profile ID is that loaded profile, unified
               under one identifier — not a new guest beside
               their own loaded copy. Guests only ever see the
               public expected group; loaded names/IDs are not
               broadcast to them. */
            var expected = this.role === "host"
                ? loadPreregisteredForRoom(this.code)
                : ((this.info && this.info.expectedGroup) || []);
            var match = m.consoleOnly
                ? { status: "none", entry: null, warning: "" }
                : matchPreregistration(expected, {
                entryId: msg.preregEntryId || null,
                confirmed: !!msg.preregConfirmed,
                profileUuid: m.profileUuid || msg.profileUuid || null,
                name: m.name, authority: m.authority
            });
            m.prereg = { status: match.status,
                entryId: match.entry ? match.entry.entryId : null,
                entryName: match.entry ? match.entry.name : null,
                warning: match.warning || "" };
            if (this.role === "host" && m.authority==="enrolled" && match.status === "bound" && match.entry &&
                match.entry.profileUuid===m.profileUuid) {
                var saved = loadPreregistered().map(function (e) {
                    if (e.entryId === match.entry.entryId) {
                        e.boundSeatId = env.from;
                        e.boundProfileUuid = m.profileUuid || e.profileUuid;
                    }
                    return e;
                });
                savePreregistered(saved);
            }
            if (!rejoin) {
                // Joining is never consent to share ratings.
                m.share = normalizeShareConsent(
                    { audience: "private", scope: "agenda", veiled: m.veil, seq: 0 }, this.info);
            }
            // Rejoin of the same seat resumes admission and the
            // person's existing sharing choice; it never resets
            // consent and never creates a second member.
            if (m.veil) clearSharedMember(m);
            if (this.role === "host" && env.from !== this.me) {
                var capGate = admissionGate(this,env.from,wasAdmittedSeat);
                var capKey = capGate.candidateKey ||
                    (m.profileUuid ? "uuid:" + String(m.profileUuid).toLowerCase()
                        : "seat:" + env.from);
                var selfSession = this;
                var joiningUuid=m.profileUuid;
                if (!this.inheritedHost || !m.capToken) capTokenForKey(this, capKey).then(function (tok) {
                    if (tok && selfSession.members[env.from] === m && joiningUuid===m.profileUuid && !m.capBlockedIdentity) {
                        selfSession.members[env.from].capToken = tok;
                        if (selfSession.members[env.from].admitted)
                            selfSession.broadcastRoster().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:4717", e); });
                    }
                });
                if (wasAdmittedSeat && !capGate.allowed && (priorUuid!==m.profileUuid || priorConsole!==m.consoleOnly)) {
                    /* Identity switch on an admitted seat that
                       would add a distinct person over cap:
                       keep the prior identity, kick nobody. */
                    m.profileUuid = priorUuid;
                    m.consoleOnly = priorConsole;
                    m.capBlockedIdentity = true;
                    postDoorState(this, env.from, { waiting: false,
                        waitingReason: "room-full-identity" }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:4728", e); });
                } else if (wasAdmittedSeat) {
                    m.admitted = true; m.waitingReason = null;
                    postAdmittedRoomState(this, env.from)
                        .then(() => voiceAfterAdmission(this, env.from))
                        .catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:4732", e); });
                } else if (!capGate.allowed) {
                    m.admitted = false;
                    m.waitingReason = capGate.reason;
                    postDoorState(this, env.from, { waiting: true,
                        waitingReason: capGate.reason,
                        roomCap: { cap: capGate.cap, tier: capGate.tier,
                            count: capGate.count, full: capGate.full,
                            over: capGate.over } }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:4740", e); });
                } else if (this.info && !this.info.approval && !capGate.manual) {
                    this.admit(env.from);
                } else {
                    m.waitingReason = capGate.guest ? "guest-approval" : "approval";
                    postDoorState(this, env.from, { waiting: true,
                        waitingReason: m.waitingReason }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:4746", e); });
                }
                syncRoomCapInfo(this);
            } else if (env.from === this.hostId) {
                m.admitted = true;
            }
            if (this.role === "host" && env.from !== this.me) {
                var joined = this.members[env.from];
                if (joined && joined.admitted && joined.profileUuid &&
                    joined.authority === "enrolled" &&
                    !this._cohostPreselectApplied[env.from] &&
                    cohostPreselectIds().indexOf(joined.profileUuid) >= 0) {
                    this._cohostPreselectApplied[env.from] = true;
                    var preselected = hostAssignmentOf(this).cohostSeatIds.slice();
                    if (preselected.indexOf(env.from) < 0) preselected.push(env.from);
                    applyHostAssignment(this, { hostSeatId: this.me,
                        cohostSeatIds: preselected,
                        seq: hostAssignmentOf(this).seq + 1 },
                        { force: true, requireAdmitted: true });
                    if (this.info) {
                        this.info.hostAssignment = cloneJson(hostAssignmentOf(this));
                        this.post("info", this.info).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:4767", e); });
                    }
                }
                this.broadcastRoster();
                var joinedSeat = this.members[env.from];
                if (joinedSeat && joinedSeat.admitted &&
                    joinedSeat.authority === "enrolled") {
                    exchangeProfileSync(this, env.from);
                }
            }
            return;
        },
        "admit": function (env, msg) {
            var m;
            m = this.member(msg.who);
            m.admitted = true; m.waitingReason = null;
            if (msg.who === this.me) {
                this.waitingReason = null; this.doorState = null;
            }
            if (msg.who === this.me) {
                var wasAdmitted = this.admitted;
                this.admitted = true;
                if (!wasAdmitted) { try { if (typeof window !== "undefined" && window.SX && window.SX.sxStats) window.SX.sxStats.counter("room_joined"); } catch (e) { if (typeof window !== "undefined" && window.SX) window.SX.sxErrLog("stats-hook", e); } }
                if (!wasAdmitted && !this._syncExchanged &&
                    this.members[this.me] &&
                    this.members[this.me].authority === "enrolled") {
                    this._syncExchanged = true;
                    exchangeProfileSync(this, this.hostId);
                }
                if (!wasAdmitted && this.share &&
                    this.share.audience !== "private" && !this.veil &&
                    typeof this.onNewAdmitted === "function") {
                    this.onNewAdmitted([this.me]);
                }
            }
            return;
        },
        "reject": function (env, msg) {
            var m;
            if (msg.who === this.me) { this.rejected = true; }
            delete this.members[msg.who];
            return;
        },
        "roster": function (env, msg) {
            var m;
            if (this.role === "client") {
                var self = this;
                var newlyAdmitted = [];
                if (msg.hostAssignment) applyHostAssignment(self, msg.hostAssignment);
                if (msg.completeRoster && Array.isArray(msg.members)) {
                    var liveIds=new Set(msg.members.map(function (entry) {return entry.id;}));
                    Object.keys(self.members).forEach(function (id) {
                        if (id!==self.me && self.members[id].admitted && !liveIds.has(id)) {
                            delete self.members[id];
                            if (self.directPins) self.directPins.delete(id);
                        }
                    });
                }
                (msg.members || []).forEach(function (r) {
                    var mm = self.member(r.id);
                    if (r.admitted && !mm.admitted && r.id !== self.me) newlyAdmitted.push(r.id);
                    mm.name = r.name; mm.admitted = r.admitted; mm.veil = !!r.veil;
                    mm.packMember = !!r.packMember;
                    mm.activeSurface = !!r.activeSurface;
                    mm.cohost = !!r.cohost;
                    mm.consoleOnly = !!r.consoleOnly;
                    if (r.pub) mm.pub = r.pub;
                    mm.profileUuid = mm.consoleOnly ? null : (r.profileUuid || mm.profileUuid || null);
                    if (r.authority || r.veil || r.consoleOnly) mm.authority = r.authority || "none";
                    if (r.prereg) mm.prereg = r.prereg;
                    if (r.capToken) mm.capToken = r.capToken;
                    mm.waitingReason = r.waitingReason || null;
                    if (r.id === self.me && r.admitted) self.admitted = true;
                });
                (msg.waiting || []).forEach(function (r) {
                    var wm = self.member(r.id);
                    wm.name = r.name; wm.admitted = false;
                    wm.veil = !!r.veil; wm.consoleOnly = !!r.consoleOnly;
                    if (r.pub) wm.pub = r.pub;
                    wm.profileUuid = wm.consoleOnly ? null : (r.profileUuid || null);
                    if (r.authority) wm.authority = r.authority;
                    if (r.prereg) wm.prereg = r.prereg;
                    if (r.capToken) wm.capToken = r.capToken;
                    wm.waitingReason = r.waitingReason || "approval";
                });
                if (msg.roomCap) {
                    self.info = self.info || {};
                    self.info.roomCap = msg.roomCap;
                }
                // A late joiner missed earlier group snapshots.
                // Only people who already opted in to group
                // sharing resend; private/host-only sends nothing.
                if (newlyAdmitted.length && this.share &&
                    this.share.audience === "group" && !this.veil &&
                    typeof this.onNewAdmitted === "function") {
                    this.onNewAdmitted(newlyAdmitted);
                }
                var selfSeat = this.members[this.me];
                if (selfSeat && selfSeat.admitted && selfSeat.authority==="enrolled") {
                    var peers=syncPeers(self,self.profileUuid);
                    peers.forEach(function (key) {
                        if (!(self.syncedPeers||[]).includes(key)) exchangeProfileSync(self,key);
                    });
                    self.syncedPeers=peers;
                }
                if (selfSeat && selfSeat.admitted && selfSeat.packMember && !this._packOffered && this.share) {
                    this._packOffered=true;
                    sendPackUpdate(this,normalizeShareConsent(this.share,this.info),ownSharedRatings(this,this.share));
                }
                if (selfSeat && selfSeat.admitted && !this._shareSentOnAdmit &&
                    this.share && this.share.audience !== "private" &&
                    !this.veil && typeof this.onNewAdmitted === "function") {
                    this._shareSentOnAdmit = true;
                    this.onNewAdmitted([this.me]);
                }
            }
            return;
        },
        "repair": function (env, msg) {
            var m;
            // Explicit say-that-again signal: aggregate counter
            // only, sender never stored in the ledger.
            var repairSender = this.members[env.from];
            if (!repairSender || !repairSender.admitted) return;
            if (breakoutActive(this)) {
                var repairGroup = breakoutGroupFor(this, env.from);
                if (!repairGroup || repairGroup.facilitatorId !== this.me) return;
            } else if (this.role !== "host") return;
            convRecord(function (ledger, s) {
                ledger.recordRepair({
                    topicId: s.focus ? s.focus.topicId : null });
            });
            if (typeof noteLostSignal === "function") noteLostSignal(env.from);
            return;
        },
        "pause_request": function (env, msg) {
            var m;
            var pauseSender = this.members[env.from];
            if (!pauseSender || !pauseSender.admitted) return;
            if (this.role !== "host" && !isBreakoutFacilitator(this)) return;
            applyPauseRequest(msg && msg.action, env.from);
            return;
        },
        "pause_state": function (env, msg) {
            var m;
            this.pauseState = { paused: !!(msg && msg.paused),
                at: (msg && msg.at) || Date.now() };
            status(this.pauseState.paused
                ? "Paused — the Sage holds its place. Say \"go on\" or tap Resume when ready."
                : "Resumed — the Sage recaps its last point, then continues.");
            renderLive(true);
            return;
        },
        "comment": function (env, msg) {
            var m;
            var sender = this.members[env.from];
            if (!sender || !sender.admitted) return;
            // During breakout a comment belongs to the sender's
            // subgroup facilitator alone — not the room host in
            // another subgroup, and not other facilitators.
            if (breakoutActive(this)) {
                var senderGroup = breakoutGroupFor(this, env.from);
                if (!senderGroup || senderGroup.facilitatorId !== this.me) return;
            } else if (this.role !== "host") return;
            var cmt = normalizeRoomComment(msg);
            if (!cmt) return;
            cmt.senderId = env.from;
            cmt.anonymous = cmt.anonymous || !!sender.veil;
            cmt.name = cmt.anonymous ? "a participant" : (sender.name || "Guest");
            if (acceptRoomComment(cmt)) {
                status("Comment from " + cmt.name + ": " + cmt.text);
            }
            return;
        },
        "room-message": function (env, msg) {
            var m;
            // Whole room (Jason, 2026-12-21): room-sealed
            // broadcast text. Admitted sender or host only;
            // Veiled anonymous; shown to everyone admitted.
            var rmSender = this.members[env.from];
            if (env.from !== this.hostId &&
                (!rmSender || !rmSender.admitted)) return;
            if (this.role !== "host" && !this.admitted) return;
            var rmText = String(msg.text || "").trim().slice(0, 1000);
            if (!rmText) return;
            this.roomMessages = this.roomMessages || [];
            if (msg.clientId && this.roomMessages.some(function (m) {
                return m.clientId === msg.clientId; })) return;
            this.roomMessages.push({ clientId: msg.clientId || null,
                name: msg.voiceTranscript && env.from === this.hostId
                    ? String(msg.voiceName || "a participant")
                        .slice(0, 80)
                    : (rmSender && rmSender.veil) ? "a participant"
                    : (env.from === this.hostId ? "Host"
                    : (rmSender.name || "Guest")),
                text: rmText, mine: env.from === this.me,
                voice: !!msg.voiceTranscript,
                at: msg.at || Date.now() });
            if (this.roomMessages.length > 50)
                this.roomMessages = this.roomMessages.slice(-50);
            pushCaption(rmText,
                (rmSender && rmSender.veil)
                    ? "A participant"
                    : (env.from === this.hostId ? "Host"
                    : (rmSender.name || "Guest")),
                msg.clientId || null);
            /* Discord voice: a guest's whole-room line is a
               group typed ask for the Steward (typed is its
               only ear there). Host queues its own line in
               sendWholeRoomMessage; same client id dedupes. */
            if (this.role === "host" &&
                    ui._voiceTransport === "discord" &&
                    !msg.voiceTranscript &&
                    msg.clientId &&
                    typeof queueTypedAsk === "function")
                queueTypedAsk({ id: msg.clientId,
                    seat_id: env.from, audience: "group",
                    anonymous: !!(rmSender && rmSender.veil),
                    /* Veiled sender's name never rides the
                       ask (Discord chat sync attribution). */
                    name: (rmSender && rmSender.veil) ? null
                        : ((rmSender && rmSender.name) ||
                            "Guest"),
                    topic_id: this.focus
                        ? this.focus.topicId : null,
                    text: rmText });
            return;
        },
        "private-ask": function (env, msg) {
            var m;
            // Relay only: facilitator phone forwards to MCP,
            // never displays or stores the question text.
            var paSender = this.members[env.from];
            if (!paSender || !paSender.admitted || env.to !== this.me) return;
            if (breakoutActive(this)) {
                var paGroup = breakoutGroupFor(this, env.from);
                if (!paGroup || paGroup.facilitatorId !== this.me) return;
            } else if (this.role !== "host") return;
            relayPrivateAsk({ clientId: String(msg.clientId || "").slice(0, 80),
                kind: msg.kind === "catch_up" ? "catch_up" : "question",
                text: String(msg.text || "").trim().slice(0, 1000),
                topicId: msg.topicId ? String(msg.topicId).slice(0, 64) : null,
                anonymous: !!msg.anonymous || !!paSender.veil,
                name: paSender.veil ? "a participant" : (paSender.name || "Guest"),
                senderId: env.from });
            return;
        },
        "agenda-signal": function (env, msg) {
            var m;
            /* Aggregate only: sealed pairwise to the host,
               latest signal per seat, tally rendered without
               names. Never moves the room. */
            var asSender = this.members[env.from];
            if (!asSender || !asSender.admitted ||
                env.to !== this.me) return;
            if (breakoutActive(this)) {
                var asGroup = breakoutGroupFor(this, env.from);
                if (!asGroup ||
                    asGroup.facilitatorId !== this.me) return;
            } else if (this.role !== "host") return;
            if (["ready-to-move", "stay", "return-live"]
                    .indexOf(msg.signal) < 0) return;
            recordAgendaSignal(this, env.from, {
                signal: msg.signal,
                direction: Number(msg.direction) || 0,
                targetTopicId: msg.targetTopicId
                    ? String(msg.targetTopicId).slice(0, 64)
                    : null
            });
            renderLive(true);
            return;
        },
        "facilitator-text": function (env, msg) {
            var m;
            /* Chat echo of spoken facilitator words,
               host/facilitator authority only. */
            var ftAuthority = env.from === this.hostId ||
                (breakoutActive(this) && ownBreakoutGroup(this) &&
                 env.from ===
                     ownBreakoutGroup(this).facilitatorId);
            if (!ftAuthority) return;
            if (this.role !== "host" && !this.admitted) return;
            var ftText = String(msg.text || "")
                .trim().slice(0, 1200);
            if (!ftText) return;
            this.roomMessages = this.roomMessages || [];
            if (msg.clientId && this.roomMessages.some(
                    function (m) {
                        return m.clientId === msg.clientId;
                    })) return;
            this.roomMessages.push({
                clientId: msg.clientId || null,
                name: "Sage", text: ftText,
                facilitator: true,
                at: msg.at || Date.now() });
            pushCaption(ftText, "Sage",
                msg.clientId || null);
            if (this.roomMessages.length > 50) {
                this.roomMessages =
                    this.roomMessages.slice(-50);
            }
            renderLive(true);
            return;
        },
        "review-live": function (env, msg) {
            var m;
            /* Host decree: every phone returns to live.
               Local review/preview only is cleared; focus
               itself is untouched. */
            var rlAuthority = env.from === this.hostId ||
                (breakoutActive(this) && ownBreakoutGroup(this) &&
                 env.from ===
                     ownBreakoutGroup(this).facilitatorId);
            if (!rlAuthority || !this.admitted &&
                this.role !== "host") return;
            clearAgendaPreview(this);
            renderLive(true);
            return;
        },
        "lost-signal": function (env, msg) {
            var m;
            // Aggregate only: sender identity is used solely
            // to dedupe within the window, kept in memory,
            // never rendered, stored, or relayed by name.
            var lsSender = this.members[env.from];
            if (!lsSender || !lsSender.admitted || env.to !== this.me) return;
            if (breakoutActive(this)) {
                var lsGroup = breakoutGroupFor(this, env.from);
                if (!lsGroup || lsGroup.facilitatorId !== this.me) return;
            } else if (this.role !== "host") return;
            noteLostSignal(env.from);
            return;
        },
        "pulse": function (env, msg) {
            var m;
            // Aggregate only: latest value per seat in
            // memory, identity solely to dedupe, never
            // rendered, stored, or relayed by name.
            var puSender = this.members[env.from];
            if (!puSender || !puSender.admitted || env.to !== this.me) return;
            if (breakoutActive(this)) {
                var puGroup = breakoutGroupFor(this, env.from);
                if (!puGroup || puGroup.facilitatorId !== this.me) return;
            } else if (this.role !== "host") return;
            notePulse(env.from, msg);
            return;
        },
        "flow": function (env, msg) {
            var m;
            var flSender = this.members[env.from];
            if (!flSender || !flSender.admitted || env.to !== this.me) return;
            if (breakoutActive(this)) {
                var flGroup = breakoutGroupFor(this, env.from);
                if (!flGroup || flGroup.facilitatorId !== this.me) return;
            } else if (this.role !== "host") return;
            applyFlowAsFacilitator(env.from, msg);
            return;
        },
        "flow-confirm": function (env, msg) {
            var m;
            if (env.to !== this.me) return;
            var fcAuth = env.from === this.hostId ||
                (breakoutActive(this) && ownBreakoutGroup(this) &&
                 env.from === ownBreakoutGroup(this).facilitatorId);
            if (!fcAuth) return;
            applyFlowConfirm(msg);
            return;
        },
        "flow-ledger": function (env, msg) {
            var m;
            var fgAuth = env.from === this.hostId ||
                (breakoutActive(this) && ownBreakoutGroup(this) &&
                 env.from === ownBreakoutGroup(this).facilitatorId);
            if (!fgAuth) return;
            this.flowGroupQuestions = Array.isArray(msg.questions)
                ? msg.questions.slice(0, 50) : [];
            this.flowCommitments = Array.isArray(msg.commitments)
                ? msg.commitments.slice(0, 50) : [];
            /* Marker cue bands are sealed tact for the
               arbiter phone + MCP facilitator only
               (lost/pulse model): never accepted from a
               broadcast, never rendered room-wide. */
            this.flowMarkers = null;
            renderLive(true);
            return;
        },
        "carryback": function (env, msg) {
            var m;
            var cbSender = this.members[env.from];
            if (!cbSender || !cbSender.admitted ||
                env.to !== this.me ||
                this.role !== "host" ||
                breakoutActive(this)) return;
            applyCarrybackAsHost(msg);
            return;
        },
        "decision": function (env, msg) {
            var m;
            var dcSender = this.members[env.from];
            if (!dcSender || !dcSender.admitted ||
                env.to !== this.me ||
                this.role !== "host" ||
                breakoutActive(this)) return;
            applyDecisionAsHost(env.from, msg);
            return;
        },
        "breakout-decision": function (env, msg) {
            var m;
            if (env.from !== this.hostId) return;
            this.carrybackThemes = (Array.isArray(msg.themes)
                ? msg.themes : []).map(function (t) {
                    return normalizeCarrybackTheme(
                        Object.assign(
                            { consented: true }, t));
                }).filter(Boolean).slice(0, 100);
            this.decisionState =
                normalizeDecisionState(msg.decision);
            renderLive(true);
            return;
        },
        "private-answer": function (env, msg) {
            var m;
            if (env.to !== this.me) return;
            var paFromAuthority = env.from === this.hostId ||
                (breakoutActive(this) && ownBreakoutGroup(this) &&
                 env.from === ownBreakoutGroup(this).facilitatorId);
            if (!paFromAuthority) return;
            var paMine = (this.myPrivateAsks || []).find(function (a) {
                return a.clientId === msg.askId &&
                    (!a.answer || a.timedOut);
            });
            if (!paMine) return;
            paMine.answer = String(msg.text || "").slice(0, 2000);
            paMine.timedOut = false;
            paMine.answerAt = new Date().toISOString();
            status("Steward answered your private question — only you can see it.");
            renderLive(true);
            return;
        },
        "step": function (env, msg) {
            var m;
            (msg.proposedTopics || []).forEach(function (t) { registerProposedTopic(t); });
            if (msg.agenda) this.agenda = normalizeAgenda(msg.agenda);
            if (msg.questions) this.questions = msg.questions;
            if (msg.focus) this.applyFocus(msg.focus);
            else if (Number.isInteger(msg.step)) {
                this.step = msg.step;
                var q = this.questions[this.step];
                if (q) {
                    this.focus = { topicId: q.id, stepIndex: agendaStepForTopic(this.agenda, q.id, this.step),
                        seq: this.focusSeq, source: "host" };
                }
            }
            if (msg.agendaStartedAt !== undefined) this.agendaStartedAt = msg.agendaStartedAt;
            if (msg.agendaPausedElapsed !== undefined) this.agendaPausedElapsed = msg.agendaPausedElapsed;
            if (msg.reasonHighlights) this.applyReasonHighlightState(msg.reasonHighlights);
            return;
        },
        "focus": function (env, msg) {
            var m;
            (msg.proposedTopics || []).forEach(function (t) { registerProposedTopic(t); });
            if (msg.proposedTopic) registerProposedTopic(msg.proposedTopic);
            if (msg.vetoedTopicId) {
                delete this.proposedTopics[msg.vetoedTopicId];
                this.questions = (this.questions || []).filter(function (q) {
                    return q.id !== msg.vetoedTopicId; });
                if (this.ghostProposals) delete this.ghostProposals[msg.vetoedTopicId];
                if (!msg.focus && this.focus && this.focus.topicId === msg.vetoedTopicId) this.focus = null;
            }
            if (msg.agenda) this.agenda = normalizeAgenda(msg.agenda);
            if (msg.questions) this.questions = msg.questions;
            if (msg.focus) this.applyFocus(msg.focus);
            if (msg.agendaStartedAt !== undefined) this.agendaStartedAt = msg.agendaStartedAt;
            if (msg.agendaPausedElapsed !== undefined) this.agendaPausedElapsed = msg.agendaPausedElapsed;
            if (msg.reasonHighlights) this.applyReasonHighlightState(msg.reasonHighlights);
            return;
        },
        "reasons": function (env, msg) {
            var m;
            this.applyReasonHighlightState(msg.reasonHighlights || msg);
            return;
        },
        "visual": function (env, msg) {
            var m;
            // Host authority checked above; markup vetted
            // again here. kind "clear" empties the panel.
            this.applyVisual(msg.visual || msg);
            return;
        },
        "share": function (env, msg) {
            var m;
            m = this.member(env.from);
            if (env.from !== this.hostId && !m.admitted && env.from !== this.me) return;
            var nextShare = normalizeShareConsent(msg.share || msg, this.info);
            var prevShare = normalizeShareConsent(m.share, this.info);
            if (nextShare.seq < prevShare.seq) return; // stale consent/revoke replay
            if (nextShare.seq === prevShare.seq &&
                (nextShare.audience !== prevShare.audience ||
                 nextShare.scope !== prevShare.scope ||
                 nextShare.veiled !== prevShare.veiled)) return;
            // Any audience/scope change first clears the old
            // room copy; the sender's fresh snapshot (if still
            // opted in) repopulates only what the new consent
            // allows. Private/Veil is a revoke.
            if (nextShare.audience !== prevShare.audience ||
                nextShare.scope !== prevShare.scope || nextShare.veiled ||
                JSON.stringify(nextShare.detailFields) !== JSON.stringify(prevShare.detailFields)) {
                if (env.from !== this.me) {
                    clearSharedMember(m);
                    if (nextShare.audience === "private" || nextShare.veiled) {
                        hostClearLoadedClientProfile(this, env.from);
                    }
                }
            }
            m.share = nextShare;
            m.veil = nextShare.veiled;
            if (nextShare.veiled !== prevShare.veiled) {
                voiceConsentVeilRevoke(this, env.from);
            }
            if (nextShare.veiled) {
                voiceConsentVeilRevoke(this, env.from);
                if (env.from === this.me) voiceConsentOwnVeilRevoke(this);
            }
            if (env.from === this.me) {
                this.share = nextShare;
                this.shareSeq = Math.max(this.shareSeq || 0, nextShare.seq);
                this.veil = nextShare.veiled;
            }
            return;
        },
        "rating": function (env, msg) {
            var m;
            m = this.member(env.from);
            var ratingShare = normalizeShareConsent(msg.share, this.info);
            var knownShare = normalizeShareConsent(m.share, this.info);
            // No consent metadata = no sharing (old clients and
            // private defaults fail closed). A newer consent in
            // the payload itself is the sender's opt-in; an
            // older sequence than a revoke is rejected.
            if (!msg.share || msg.veiled || ratingShare.veiled ||
                ratingShare.audience === "private" ||
                ratingShare.seq < knownShare.seq ||
                (ratingShare.seq === knownShare.seq && knownShare.seq > 0 &&
                 (ratingShare.audience !== knownShare.audience ||
                  ratingShare.scope !== knownShare.scope))) return;
            if (!shareAllowsTopic(this, env.from, ratingShare, msg.topicId)) return;
            var convBefore = m.ratings && m.ratings[msg.topicId] != null
                ? cloneJson(m.ratings[msg.topicId]) : null;
            if (ratingShare.seq > knownShare.seq && env.from !== this.me) clearSharedMember(m);
            m.share = ratingShare;
            m.veil = false;
            if (msg.rating == null) {
                delete m.ratings[msg.topicId];
                delete m.done[msg.topicId];
            } else {
                m.ratings[msg.topicId] = cloneJson(msg.rating);
                m.done[msg.topicId] = true;
            }
            if (m.profile) {
                m.profile.ratings = m.profile.ratings || {};
                if (msg.rating == null) delete m.profile.ratings[msg.topicId];
                else m.profile.ratings[msg.topicId] = cloneJson(msg.rating);
                hostLoadClientProfile(this, env.from);
            }
            if ((this.role === "host" || isBreakoutFacilitator(this)) &&
                !(breakoutActive(this) && ratingShare.audience === "host")) {
                var convAfter = msg.rating == null ? null : cloneJson(msg.rating);
                var convSkin = msg.skin || roomSkin(this);
                convRecord(function (ledger) {
                    ledger.recordMovement({ topicId: msg.topicId,
                        skin: convSkin, before: convBefore, after: convAfter });
                });
            }
            return;
        },
        "profile": function (env, msg) {
            var m;
            m = this.member(env.from);
            var profileShare = normalizeShareConsent(msg.share, this.info);
            var priorShare = normalizeShareConsent(m.share, this.info);
            if (!msg.share || msg.veiled || profileShare.veiled ||
                profileShare.audience === "private" ||
                profileShare.seq < priorShare.seq ||
                (profileShare.seq === priorShare.seq && priorShare.seq > 0 &&
                 (profileShare.audience !== priorShare.audience ||
                  profileShare.scope !== priorShare.scope))) return;
            if (!shareRecipientAllows(this, env.from, profileShare)) return;
            var incoming = msg.profile && typeof msg.profile === "object" ? msg.profile : {};
            if (incoming.uuid && m.profileUuid && incoming.uuid!==m.profileUuid) return;
            var incomingRatings = incoming.ratings && typeof incoming.ratings === "object"
                ? incoming.ratings : {};
            var filtered = {};
            Object.keys(incomingRatings).forEach(function (tid) {
                if (shareScopeAllows(this, profileShare, tid) && incomingRatings[tid] != null) {
                    filtered[tid] = cloneJson(incomingRatings[tid]);
                }
            }, this);
            var chunk = msg.chunk && typeof msg.chunk === "object" ? msg.chunk : null;
            var replace = !chunk || Number(chunk.index) === 0 ||
                profileShare.seq > priorShare.seq;
            if (replace && env.from !== this.me) clearSharedMember(m);
            m.share = profileShare;
            m.veil = false;
            m.name = msg.name || incoming.name || m.name;
            var mergedRatings = replace ? {} : cloneJson((m.profile && m.profile.ratings) || {});
            Object.keys(filtered).forEach(function (tid) { mergedRatings[tid] = filtered[tid]; });
            m.profile = { name: m.name,
                fullName: incoming.fullName || m.name,
                uuid: incoming.uuid || m.profileUuid || null,
                ratings: mergedRatings };
            // Only the signed join path can assign a participant identity.
            m.details = sanitizeProfileDetails(incoming.details, profileShare.detailFields);
            var avApi = typeof window !== "undefined" && window.SX && window.SX.sxAvatarStage;
            var joinAv = avApi && avApi.sanitizeJoinAvatar
                ? avApi.sanitizeJoinAvatar(incoming.avatar) : null;
            if (joinAv) { m.avatars = joinAv.avatars;
                m.avatarVanillaSafe = joinAv.avatarVanillaSafe; }
            else if (replace) { m.avatars = null; m.avatarVanillaSafe = false; }
            Object.keys(filtered).forEach(function (tid) {
                m.ratings[tid] = cloneJson(filtered[tid]);
                m.done[tid] = true;
            });
            if (!chunk || Number(chunk.index) >= Number(chunk.count) - 1) {
                hostLoadClientProfile(this, env.from);
            }
            return;
        },
        "profile-sync": function (env, msg) {
            var m;
            if (msg.packUpdate) { applyPackUpdate(this,env.from,msg); return; }
            acceptProfileSync(this, env.from, msg);
            return;
        },
        "nudge": function (env, msg) {
            var m;
            var nudge = normalizeNudge(msg);
            if (!nudge) return;
            m = this.members[env.from];
            // Only admitted participants vote; the host's own
            // vote is stored locally and never arrives by poll.
            if (env.from !== this.hostId && !(m && m.admitted)) return;
            if (nudge.choice === "clear") delete this.nudges[env.from];
            else this.nudges[env.from] = nudge;
            if (this.role === "host" && nudge.choice === "topic")
                forwardNudgeToMcp(nudge.topicId, env.from, nudge.role, nudge.veiled);
            if (this.role === "host" || isBreakoutFacilitator(this)) {
                convRecord(function (ledger, s) {
                    ledger.recordNudge({ choice: nudge.choice,
                        topicId: nudge.topicId,
                        focusTopicId: s.focus ? s.focus.topicId : null });
                });
            }
            return;
        },
        "floor": function (env, msg) {
            var m;
            // Guests send tap intents sealed pairwise to the
            // host; the host alone arbitrates and broadcasts
            // floor state. Clients accept state only from host.
            // During breakout the subgroup facilitator arbitrates
            // that subgroup's speaker identification instead.
            if (breakoutActive(this)) {
                var senderGroup2 = breakoutGroupFor(this, env.from);
                if (senderGroup2 && senderGroup2.facilitatorId === this.me &&
                    env.from !== this.me) {
                    var fm2 = this.members[env.from];
                    if (msg.seat_id && msg.seat_id !== env.from) return;
                    if (fm2 && fm2.admitted) {
                        handleFloorIntent(String(msg.action || ""), env.from);
                    }
                }
                return;
            }
            if (this.role === "host") {
                if (env.from === this.me) return;
                var fm = this.members[env.from];
                if (msg.seat_id && msg.seat_id !== env.from) return;
                if (!fm || !fm.admitted) return;
                handleFloorIntent(String(msg.action || ""), env.from);
            } else if (env.from === this.hostId && msg.floor) {
                this.applyFloorState(msg.floor);
            }
            return;
        },
        "voice": function (env, msg) {
            var m;
            var descriptor = normalizeVoiceDescriptor(this.voice);
            if (!descriptor || !descriptor.sessionId || env.to !== this.me ||
                msg.sessionId !== descriptor.sessionId) return;
            if (this.role === "host") {
                if (msg.action === "consent" && ui.session === this &&
                    voiceEligible(this, env.from, msg.scope)) {
                    recordVoiceConsent(this, env.from,
                        msg.consentGranted === true);
                } else if (msg.action === "request" && ui.session === this &&
                    voiceEligible(this, env.from, msg.scope)) voiceAfterAdmission(this, env.from);
            } else if (env.from === this.hostId && this.admitted &&
                msg.scope && msg.scope === voiceScopeFor(this) && validVoicePass(msg, descriptor.sessionId, msg.scope)) {
                this.voiceCapability = { capability: msg.capability, sessionId: msg.sessionId,
                    scope: msg.scope, expiresAt: msg.expiresAt };
            }
            return;
        },
        "breakout": function (env, msg) {
            var m;
            if (msg.action === "move") {
                // Co-host manual assignment: host validates the
                // co-host seat and broadcasts the new state.
                // Any live seat may be moved, profile shared or not.
                if (this.role !== "host" || !isCohost(this, env.from))
                    return;
                var moved = moveBreakoutMember(this,
                    String(msg.memberId || ""),
                    String(msg.groupId || ""));
                if (!moved) return;
                this.applyBreakoutState(moved);
                if (this.info) this.info.breakout = cloneJson(moved);
                this.post("breakout",
                    { action: "state", breakout: moved })
                    .catch(function () { return null; });
                if (typeof ui !== "undefined" && ui.session === this &&
                    typeof renderLive === "function") renderLive(true);
            } else if (msg.action === "state") {
                // Assignment/reconvene is room-host authority.
                if (env.from !== this.hostId && env.from !== this.me) return;
                this.applyBreakoutState(msg.breakout);
                if (msg.focus && msg.breakout &&
                    msg.breakout.phase === "reconvene") {
                    this.applyFocus(msg.focus);
                }
                if (msg.agenda) this.agenda = normalizeAgenda(msg.agenda);
                if (msg.questions) this.questions = msg.questions;
            } else if (msg.action === "focus" || msg.action === "reasons" ||
                       msg.action === "visual" ||
                       msg.action === "floor") {
                // Scoped control: only my subgroup's Sage
                // moves my phone; other subgroups are untouched.
                var ownGroup = ownBreakoutGroup(this);
                if (!ownGroup || ownGroup.id !== msg.groupId ||
                    ownGroup.facilitatorId !== env.from) return;
                (msg.proposedTopics || []).forEach(function (t) {
                    registerProposedTopic(t);
                });
                if (msg.vetoedTopicId) {
                    delete this.proposedTopics[msg.vetoedTopicId];
                    this.questions = (this.questions || []).filter(function (q) {
                        return q.id !== msg.vetoedTopicId; });
                    if (!msg.focus && this.focus &&
                        this.focus.topicId === msg.vetoedTopicId) this.focus = null;
                }
                if (msg.agenda) this.agenda = normalizeAgenda(msg.agenda);
                if (msg.questions) this.questions = msg.questions;
                if (msg.action === "focus" && msg.focus) {
                    this.applyBreakoutFocus(msg.groupId, msg.focus);
                }
                if (msg.reasonHighlights) {
                    this.applyReasonHighlightState(msg.reasonHighlights);
                }
                if (msg.action === "visual" &&
                    msg.visual !== undefined) {
                    if (msg.visual === null) this.visual = null;
                    else this.applyVisual(msg.visual);
                }
                if (msg.action === "floor" && msg.floor) {
                    this.applyFloorState(msg.floor);
                }
            } else if (msg.action === "canonical-candidates") {
                // Reconvene filter-up: host only, admitted sender,
                // reconvene phase only. Candidates were explicitly
                // ticked on the sending phone; storing one here is
                // not canonical adoption — the host must tick again
                // for the packet.
                var sender = this.members[env.from];
                if (this.role !== "host" || !sender || !sender.admitted ||
                    !this.breakout || this.breakout.phase !== "reconvene") return;
                (Array.isArray(msg.candidates) ? msg.candidates : [])
                    .slice(0, 40).forEach(function (raw) {
                        var c = normalizeCanonicalCandidate(raw, msg.groupLabel);
                        if (c) this.canonicalCandidates[c.key + "|" +
                            (c.groupLabel || "")] = c;
                    }, this);
            }
            return;
        },
        "ghost": function (env, msg) {
            var m;
            if (msg.action === "ghost-proposal") {
                // Only the host — or, during breakout, my own
                // subgroup facilitator — may propose, only to
                // the addressed phone.
                var ownGroup2 = ownBreakoutGroup(this);
                var fromFacilitator = breakoutActive(this) && ownGroup2 &&
                    ownGroup2.facilitatorId === env.from;
                if (this.role === "host" ||
                    (env.from !== this.hostId && !fromFacilitator)) return;
                if (!this.admitted) return;
                applyGhostProposalAsParticipant(msg.proposal);
            } else if (msg.action === "ghost-state") {
                var gm = this.members[env.from];
                if (!gm || !gm.admitted) return;
                if (breakoutActive(this)) {
                    var gmGroup = breakoutGroupFor(this, env.from);
                    if (!gmGroup || gmGroup.facilitatorId !== this.me) return;
                } else if (this.role !== "host") return;
                if (/^[A-Za-z0-9_.:-]{1,80}$/.test(String(msg.clientId || "")) &&
                    ["confirmed", "dismissed"].indexOf(msg.state) >= 0) {
                    forwardGhostStateToMcp(String(msg.clientId), msg.state);
                }
            }
            return;
        },
        "cohost": function (env, msg) {
            var m;
            // Checked co-host control, sealed pairwise to host.
            // Host validates assignment + action allowlist, then
            // applies through the same host paths. No assignment,
            // Allow, remove, split, or sharing action exists here.
            if (this.role !== "host" || env.to !== this.me ||
                !isCohost(this, env.from) ||
                !(this.members[env.from] && this.members[env.from].admitted)) return;
            if (typeof ui === "undefined" || ui.session !== this) return;
            if (breakoutActive(this) && (body || {}).action !== "admit") return;
            if (msg.action === "advance") {
                advance(msg.dir === -1 ? -1 : 1);
            } else if (msg.action === "focus_topic") {
                var qid = String(msg.topicId || "");
                // Co-host selection is host-strong (Jason,
                // 2026-12-21): same focusTopic path as host,
                // including adding an outside-agenda topic to
                // the agenda. Audience selection never does.
                if (qid) {
                    focusTopic(qid, { source: "cohost",
                        stepIndex: agendaStepForTopic(this.agenda, qid) });
                }
            } else if (msg.action === "admit") {
                var target = this.members[msg.who];
                if (target && !target.admitted && !admissionGate(this,msg.who,false).manual) this.admit(msg.who);
            } else if (msg.action === "facilitator_mode") {
                if (FACILITATOR_MODES[msg.mode]) setFacilitatorMode(msg.mode);
            } else if (msg.action === "agenda_clock_reset") {
                /* Confirm happened on the co-host phone. */
                var clockT = agendaClockControl(this, "reset",
                    { actor: "host", confirmed: true });
                if (clockT.ok) {
                    this._agendaClockHostStarted = false;
                    relayAgendaClock(this, "reset");
                    status("Agenda clock reset by co-host.");
                    renderLive(true);
                }
            } else if (msg.action === "agenda_clock_toggle") {
                /* Co-host Stop/Resume clock; host applies it.
                   No agenda-advance approval action exists
                   (2026-12-25): the facilitator controls the
                   agenda, host/co-host only suggest. */
                if (typeof toggleAgendaClock === "function")
                    toggleAgendaClock();
            } else if (msg.action === "bring_all_live") {
                bringAllLive();
            }
            return;
        },
        "ix-request": function (env, msg) {
            var m;
            if (env.to === this.me && this.members[env.from] && this.members[env.from].admitted)
                ixOffer(this,env.from,msg);
            return;
        },
        "ix-offer": function (env, msg) {
            var m;
            if (env.from === ixAuthority(this) && env.to === this.me) ixAccept(this,msg);
            return;
        },
        "tabletop": function (env, msg) {
            var m;
            // DM panel/choice/dice from host/Sage only.
            // Seat items arrive pairwise sealed to this device;
            // party items room-sealed. Anyone else is dropped.
            var tGroup = breakoutActive(this) ? ownBreakoutGroup(this) : null;
            var tAuthority = env.from === this.hostId ||
                (tGroup && env.from === tGroup.facilitatorId);
            if (!tAuthority) return;
            var tMsg = normalizeTabletop(msg);
            if (!tMsg) return;
            if (tMsg.audience === "seat" && env.to !== this.me) return;
            acceptTabletop(this, tMsg);
            return;
        },
        "tabletop-response": function (env, msg) {
            var m;
            if (this.role !== "host" && !isBreakoutFacilitator(this)) return;
            if (env.to !== this.me) return;
            var rSender = this.members[env.from];
            if (!rSender || !rSender.admitted) return;
            forwardTabletopResponse({
                client_id: String(msg.clientId || ""),
                client_response_id: String(msg.clientResponseId || ""),
                seat_id: env.from,
                name: rSender.veil ? "a participant" : (rSender.name || "Guest"),
                anonymous: !!rSender.veil,
                choice_id: msg.choiceId || null, text: msg.text || "",
                values: msg.values || null, mode: msg.mode || null
            });
            return;
        },
        "whisper": function (env, msg) {
            var m;
            // Private word: pairwise sealed to this device
            // only. Any admitted seat may send one (the
            // unified Respond follow-up is audience-to-
            // audience too, Jason 2026-12-21); unadmitted
            // or unknown senders are dropped, never shown.
            // Veiled senders arrive as "a participant".
            if (env.to !== this.me) return;
            var wText = String(msg.text || "").trim().slice(0, 1000);
            if (!wText) return;
            var wGroup = breakoutActive(this) ? ownBreakoutGroup(this) : null;
            var wFromAuthority = env.from === this.hostId || isCohost(this, env.from) ||
                (wGroup && env.from === wGroup.facilitatorId);
            var wSender = this.members[env.from];
            var wAdmitted = env.from === this.hostId ||
                !!(wSender && wSender.admitted);
            if (!wAdmitted) return;
            this.whispers = this.whispers || [];
            if (msg.clientId && this.whispers.some(function (w) { return w.clientId === msg.clientId; })) return;
            if (msg.replyTo && (msg.question || !this.whispers.some(function (w) {
                return w.mine && w.question && w.from === env.from && w.clientId === msg.replyTo;
            }))) return;
            if (wFromAuthority && wText.indexOf("\uD83D\uDD07") === 0 &&
                typeof ui !== "undefined" && ui.voiceRoom && !ui.voiceRoom.muted) {
                setVoiceMic(ui.voiceRoom, false);
            }
            this.whispers.push({ clientId: msg.clientId || null, from: env.from,
                question: !!msg.question, voiceInvite: !!msg.voiceInvite,
                replyTo: msg.replyTo || null,
                name: this.members[env.from] && !this.members[env.from].veil
                    ? this.members[env.from].name : (env.from === this.hostId ? "Host" : "a participant"),
                text: wText, mine: false, at: msg.at || null });
            return;
        },
        "bye": function (env, msg) {
            var m;
            var departedGroup = breakoutGroupFor(this, env.from);
            if (env.from === this.hostId && env.from !== this.me) {
                handleHostDeparture(this, env.from, msg.successorId || null);
            } else {
                delete this.members[env.from];
                delete this.nudges[env.from];
                if (isCohost(this, env.from)) {
                    applyHostAssignment(this, { hostSeatId: this.hostId,
                        cohostSeatIds: hostAssignmentOf(this).cohostSeatIds
                            .filter(function (id) { return id !== env.from; }),
                        seq: hostAssignmentOf(this).seq + 1 }, { force: true });
                    if (this.role === "host" && this.info) {
                        this.info.hostAssignment = cloneJson(hostAssignmentOf(this));
                        this.post("info", this.info).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:5286", e); });
                        this.broadcastRoster();
                    }
                }
                if (this.role === "host" || isBreakoutFacilitator(this)) {
                    handleFloorIntent("leave", env.from);
                }
            }
            // Keep assignment truthful; a departed facilitator
            // is succeeded by the next member of that subgroup.
            var shrunk = breakoutWithoutMember(this, env.from);
            if (shrunk) {
                this.applyBreakoutState(shrunk);
                if (this.role === "host" && departedGroup) {
                    this.post("breakout",
                        { action: "state", breakout: shrunk })
                        .catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:5302", e); });
                }
            }
            return;
        }
    };
    Session.prototype.apply = function (env, msg) {
        msg = msg && typeof msg === "object" ? msg : {};
        // Host authority: every room member holds the room key, so
        // sealing alone does not prove a control envelope came from
        // the host. Clients accept info/admit/reject/roster/step/
        // focus only from the host identity learned from room info.
        var hostControl = ["info", "door", "admit", "reject", "roster",
            "step", "focus", "reasons", "visual"].indexOf(env.kind) >= 0;
        if (this.role === "client" && hostControl && this.hostId && env.from !== this.hostId) return;
        if (this.role === "host" && hostControl && env.from !== this.me) return;
        if (typeof env.kind !== "string" ||
            !Object.prototype.hasOwnProperty.call(
                applyHandlers, env.kind)) return;
        applyHandlers[env.kind].call(this, env, msg);
    };
    Session.prototype.currentReasonHighlights = function () {
        var topicId = this.focus && this.focus.topicId;
        return topicId ? (this.reasonHighlights[topicId] || null) : null;
    };
    Session.prototype.applyVisual = function (raw) {
        var visual = validateVisual(raw);
        if (!visual) return false;
        if (visual.kind === "clear") {
            this.visual = null;
            return true;
        }
        // Vanilla law on the receiving phone too: a visual for
        // a skin that may not surface in this room is dropped,
        // whoever sealed it.
        var skin = roomSkin(this);
        if (visual.skin && skin &&
            !wanderingAllowed(skin, visual.skin)) return false;
        this.visual = visual;
        return true;
    };
    /* Replay/late-join state (m114, 2026-12-26): room info
       carries reasonHighlights as a topicId -> highlight MAP
       (postAdmittedRoomState clones the host's whole map),
       while focus/reasons envelopes carry ONE highlight.
       Feeding the map to applyReasonHighlights failed
       validation (no topicId on the map), so a rejoining or
       replaying phone silently got no highlights and no
       running Reasons list. Accept both shapes here, oldest
       seq first so the stale guard keeps the newest. */
    Session.prototype.applyReasonHighlightState = function (raw) {
        if (!raw || typeof raw !== "object") return false;
        if (raw.topicId || raw.topic_id) {
            return this.applyReasonHighlights(raw);
        }
        var entries = Object.keys(raw).map(function (k) {
            return raw[k];
        }).filter(function (v) {
            return v && typeof v === "object" &&
                (v.topicId || v.topic_id);
        }).sort(function (a, b) {
            return (Number(a.seq) || 0) - (Number(b.seq) || 0);
        });
        var ok = false;
        entries.forEach(function (entry) {
            if (this.applyReasonHighlights(entry)) ok = true;
        }, this);
        return ok;
    };
    Session.prototype.applyReasonHighlights = function (raw) {
        var msg = validateReasonHighlights(raw);
        if (!msg) return false;
        var seq = msg.seq;
        if (seq != null && seq < this.reasonHighlightSeq) return false;
        if (seq != null) this.reasonHighlightSeq = Math.max(this.reasonHighlightSeq, seq);
        var prior = this.reasonHighlights[msg.topicId];
        var active = {}, history = {};
        function put(map, r) { map[reasonHighlightKey(r)] = Object.assign({}, r); }
        if (prior) {
            (prior.reasons || []).forEach(function (r) { put(active, r); put(history, r); });
            (prior.historyReasons || []).forEach(function (r) { put(history, r); });
        }
        // Full-state replay (late joiner / guest broadcast) carries
        // current + history explicitly; preserve it as sent.
        var fullState = !!(msg.historyReasons && msg.historyReasons.length);
        if (fullState) {
            active = {}; history = {};
            msg.reasons.forEach(function (r) { put(active, r); });
            msg.historyReasons.forEach(function (r) { put(history, r); });
            this._reasonOrder = Math.max(this._reasonOrder || 0,
                Math.max.apply(null, msg.historyReasons.map(function (r) { return r.addressedOrder || 0; }).concat([0])));
        }
        /* Single-current granularity (Jason 2026-12-27):
           everything flashing at once is unhelpful. Only the
           ONE reason being talked about now is current — its
           pole pulses, it flashes. A batch still lands in
           history/running list, but current/flash take only
           the last reason; earlier ones are earlier. */
        var current = fullState
            ? (msg.currentReasons || []).slice(-1) : [];
        if (!fullState && msg.mode === "clear") {
            if (!msg.reasons.length) active = {};
            else msg.reasons.forEach(function (r) { delete active[reasonHighlightKey(r)]; });
            current = (prior && prior.currentReasons || []).filter(function (r) {
                return !!active[reasonHighlightKey(r)];
            });
        } else if (!fullState) {
            if (msg.mode === "replace") active = {};
            var now = Date.now();
            var lastKey = msg.reasons.length
                ? reasonHighlightKey(msg.reasons[msg.reasons.length - 1])
                : null;
            Object.keys(this._flashReasonKeys).forEach(function (k) {
                if (k.indexOf(msg.topicId + "|") === 0) {
                    delete this._flashReasonKeys[k];
                }
            }, this);
            msg.reasons.forEach(function (r) {
                var key = reasonHighlightKey(r);
                this._reasonOrder = (this._reasonOrder || 0) + 1;
                var ref = Object.assign({}, r, { addressedOrder: this._reasonOrder });
                active[key] = ref; history[key] = ref;
                if (key === lastKey) {
                    this._flashReasonKeys[msg.topicId + "|" + key] = now + 2600;
                }
            }, this);
            current = lastKey ? [active[lastKey]] : [];
        }
        var reasons = Object.keys(active).map(function (k) { return active[k]; });
        var hist = Object.keys(history).map(function (k) { return history[k]; });
        if (reasons.length || hist.length) {
            this.reasonHighlights[msg.topicId] = {
                topicId: msg.topicId, mode: "replace", seq: seq, source: msg.source,
                reasons: reasons, currentReasons: current, historyReasons: hist,
                at: msg.at || null
            };
        } else delete this.reasonHighlights[msg.topicId];
        return true;
    };
    Session.prototype.applyFloorState = function (raw) {
        var next = normalizeFloorState(raw);
        if (!next) return false;
        if (next.seq < ((this.floor && this.floor.seq) || 0)) return false;
        this.floor = next;
        if (next.holder && next.holder.id) {
            this._lastSpoken = this._lastSpoken || {};
            this._lastSpoken[next.holder.id] = Date.now();
        }
        return true;
    };
    Session.prototype.applyFocus = function (focus) {
        if (!focus || !focus.topicId) return false;
        var seq = Number(focus.seq);
        if (Number.isFinite(seq)) {
            if (seq < this.focusSeq) return false; // stale/replayed marker never moves room back
            this.focusSeq = seq;
        }
        var stepIndex = Number.isInteger(focus.stepIndex)
            ? focus.stepIndex : agendaStepForTopic(this.agenda, focus.topicId);
        if (focus.skin && !wanderingAllowed(roomSkin(this), focus.skin)) return false;
        var prevTopicId = this.focus && this.focus.topicId;
        // Item 11/12 (Jason 2026-12-25): same-topic focus echo
        // converges seq only — never replaces focus/widget state
        // or resets a rating in progress.
        if (prevTopicId === focus.topicId && this.focus) {
            if (Number.isFinite(seq)) this.focus.seq = seq;
            return false;
        }
        noteLiveFocus(this, focus);
        this.focus = {
            topicId: focus.topicId, skin: focus.skin || roomSkin(this),
            stepIndex: stepIndex,
            seq: Number.isFinite(seq) ? seq : this.focusSeq,
            source: focus.source || "host",
            outsideAgenda: !!focus.outsideAgenda,
            at: focus.at || null
        };
        if (focus.skin && focus.skin !== roomSkin(this)) {
            ensureForeignTopic(focus.skin, focus.topicId);
        }
        var qi = this.questions.findIndex(function (q) { return q.id === focus.topicId; });
        if (qi >= 0) this.step = qi;
        else if (stepIndex >= 0) this.step = stepIndex;
        if (prevTopicId && prevTopicId !== focus.topicId &&
            typeof ui !== "undefined" && ui.session === this &&
            ui.voiceHelp && typeof privateMixPriority === "function")
            privateMixPriority("the room moved to a new topic");
        return true;
    };
    Session.prototype.applyBreakoutState = function (raw) {
        var next = normalizeBreakout(raw);
        if (!next) return false;
        if (this.breakout && next.seq < this.breakout.seq) return false;
        var wasBreakout = breakoutActive(this);
        this.breakout = next;
        if (ui.session === this && ui.voiceRoom && ui.voiceRoom.scope !== voiceScopeFor(this)) leaveVoiceRoom();
        if (this.voiceCapability && this.voiceCapability.scope !== voiceScopeFor(this)) this.voiceCapability = null;
        if (this.info) this.info.breakout = cloneJson(next);
        if (next.phase === "breakout" && !wasBreakout) {
            // Each subgroup starts its own speaker identification;
            // the whole-room holder does not carry into a subgroup.
            this.floor = { holder: null, queue: [],
                seq: ((this.floor && this.floor.seq) || 0) + 1 };
        }
        if (next.phase === "reconvene" && wasBreakout) {
            this.floor = { holder: null, queue: [],
                seq: ((this.floor && this.floor.seq) || 0) + 1 };
            // A guest facilitator's subgroup connection ends at
            // reconvene; the room host's main connection carries on.
            if (typeof ui !== "undefined" && ui.session === this &&
                this.role !== "host" && ui.mcp && ui.mcp.breakout) {
                closeMcpBindingServer();
                stopMcpBinding("Subgroups reconvened — subgroup chat AI disconnected. The whole room continues together.");
                ui.mcp = null;
            }
        }
        return true;
    };
    Session.prototype.applyBreakoutFocus = function (groupId, focus) {
        if (!breakoutActive(this) || !focus || !focus.topicId) return false;
        var own = ownBreakoutGroup(this);
        if (!own || own.id !== groupId) return false;
        var seq = Number(focus.seq);
        var last = this._breakoutFocusSeq[groupId] || 0;
        if (Number.isFinite(seq) && seq < last) return false;
        if (Number.isFinite(seq)) this._breakoutFocusSeq[groupId] = seq;
        var stepIndex = Number.isInteger(focus.stepIndex)
            ? focus.stepIndex : agendaStepForTopic(this.agenda, focus.topicId);
        noteLiveFocus(this, focus);
        this.focus = {
            topicId: focus.topicId, stepIndex: stepIndex,
            seq: Number.isFinite(seq) ? seq : last,
            source: focus.source || "breakout-facilitator",
            outsideAgenda: !!focus.outsideAgenda,
            breakoutGroupId: groupId, at: focus.at || null
        };
        var qi = this.questions.findIndex(function (q) { return q.id === focus.topicId; });
        if (qi >= 0) this.step = qi;
        else if (stepIndex >= 0) this.step = stepIndex;
        return true;
    };
    /* Easiest approval (2026-12-19): one host tap enrolls a
       verified new device for its claimed profile — bound seat and
       co-host preselection follow immediately. Used by Approve on a
       waiting seat and by the roster Enroll button in auto-admit
       rooms, where there is no waiting step. */
    Session.prototype.enrollMemberDevice = function (id) {
        var m = this.member(id);
        if (this.role !== "host" || id === this.me || !m.profileUuid ||
            !m.deviceFp || m.authority !== "new-device") return false;
        enrollProfileDevice(m.profileUuid, m.deviceFp);
        m.authority = "enrolled";
        var rematch = matchPreregistration(loadPreregisteredForRoom(this.code), {
            profileUuid: m.profileUuid, name: m.name, authority: "enrolled",
            confirmed: true,
            entryId: (m.prereg && m.prereg.entryId) || null });
        if (rematch.status === "bound") {
            m.prereg = { status: "bound",
                entryId: rematch.entry.entryId,
                entryName: rematch.entry.name, warning: "" };
        }
        if (m.admitted && !(this._cohostPreselectApplied || {})[id] &&
            cohostPreselectIds().indexOf(m.profileUuid) >= 0) {
            this._cohostPreselectApplied = this._cohostPreselectApplied || {};
            this._cohostPreselectApplied[id] = true;
            var ids = hostAssignmentOf(this).cohostSeatIds.slice();
            if (ids.indexOf(id) < 0) ids.push(id);
            applyHostAssignment(this, { hostSeatId: this.me, cohostSeatIds: ids,
                seq: hostAssignmentOf(this).seq + 1 },
                { force: true, requireAdmitted: true });
            if (this.info) this.info.hostAssignment = cloneJson(hostAssignmentOf(this));
        }
        status("Device enrolled for " + (m.name || "that profile") +
            " — this device may now bind its seat, sync its profile, and take checked co-host duties.");
        if (m.admitted) exchangeProfileSync(this, id);
        this.broadcastRoster().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:5488", e); });
        if (this.info) this.post("info", this.info).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:5489", e); });
        return true;
    };
    Session.prototype.admit = function (id) {
        var m = this.member(id);
        if (this.role === "host" && id !== this.me && !m.admitted) {
            var gate = admissionGate(this,id,false);
            if (!gate.allowed) {
                m.waitingReason = gate.reason;
                syncRoomCapInfo(this);
                postDoorState(this, id, { waiting: true,
                    waitingReason: gate.reason,
                    roomCap: { cap: gate.cap, tier: gate.tier,
                        count: gate.count, full: gate.full, over: gate.over } })
                    .catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:5503", e); });
                this.broadcastRoster().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:5504", e); });
                status(gate.reason!=="room-full" ? "Still waiting: " + gate.reason.replace(/-/g," ") : "Room full at " + gate.cap + " — " +
                    (m.name || "that person") +
                    " is waiting at the door. Nobody was kicked out. " +
                    "Remove someone, use a larger roster, or leave them waiting.");
                this.onChange();
                return false;
            }
        }
        m.admitted = true; m.waitingReason = null;
        /* Host approval is the enrollment act (see enrollMemberDevice). */
        this.enrollMemberDevice(id);
        if (this.role === "host" && id !== this.me && m.profileUuid &&
            m.authority === "enrolled" &&
            !(this._cohostPreselectApplied || {})[id] &&
            cohostPreselectIds().indexOf(m.profileUuid) >= 0) {
            this._cohostPreselectApplied = this._cohostPreselectApplied || {};
            this._cohostPreselectApplied[id] = true;
            var preselectedIds = hostAssignmentOf(this).cohostSeatIds.slice();
            if (preselectedIds.indexOf(id) < 0) preselectedIds.push(id);
            applyHostAssignment(this, { hostSeatId: this.me,
                cohostSeatIds: preselectedIds,
                seq: hostAssignmentOf(this).seq + 1 },
                { force: true, requireAdmitted: true });
            if (this.info) this.info.hostAssignment = cloneJson(hostAssignmentOf(this));
        }
        var self = this;
        var assigned = breakoutWithMember(this, id);
        if (assigned) this.applyBreakoutState(assigned);
        postAdmittedRoomState(this, id, assigned)
            .then(function () {
                if (self.share && self.share.audience === "group" && !self.veil &&
                    typeof self.onNewAdmitted === "function") self.onNewAdmitted([id]);
                return voiceAfterAdmission(self, id);
            })
            .catch(function (e) { self.onError((e && e.error) || "Could not admit."); });
        this.onChange();
        return true;
    };
    Session.prototype.broadcastRoster = function () {
        if (this.role !== "host") return Promise.resolve();
        var assignment = hostAssignmentOf(this);
        var state = syncRoomCapInfo(this);
        var entry = function (id) {
            var m = this.members[id];
            return { id: id, name: m.name, admitted: !!m.admitted,
                veil: !!m.veil, consoleOnly: !!m.consoleOnly,
                packMember: !m.veil && m.admitted && m.authority==="enrolled" &&
                    !!packMember(this,m.profileUuid),
                activeSurface: !m.veil && ratingSurface(this,id)===id,
                cohost: assignment.cohostSeatIds.indexOf(id) >= 0,
                profileUuid: m.veil || m.consoleOnly ? null : (m.profileUuid || null),
                pub: m.pub || null,
                authority: m.veil ? null : (m.authority || null),
                prereg: m.prereg || null, capToken: m.capToken || null,
                waitingReason: m.waitingReason || null };
        }.bind(this);
        var admitted = orderedMemberIds(this).filter(function (id) {
            return this.members[id] && this.members[id].admitted;
        }, this).map(entry);
        var waiting = orderedMemberIds(this).filter(function (id) {
            return id !== this.me && this.members[id] &&
                !this.members[id].admitted;
        }, this).map(entry);
        var cap = { cap: state.cap, tier: state.tier, count: state.count,
            full: state.full, over: state.over,
            waitingCount: waiting.length };
        var self = this;
        return this.post("roster", { completeRoster:true, members: admitted,
            hostAssignment: cloneJson(assignment), roomCap: cap })
            .then(function () {
                /* Waiting identities go only to checked co-hosts,
                   addressed seat by seat — never broadcast. */
                return Promise.all(assignment.cohostSeatIds.map(function (id) {
                    if (!self.members[id] || !self.members[id].admitted)
                        return null;
                    return self.post("roster", { completeRoster:true, members: admitted,
                        waiting: waiting,
                        hostAssignment: cloneJson(assignment),
                        roomCap: cap }, id).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:5582", e); });
                }));
            });
    };
        return {
            Session: Session, directOnly: directOnly, directPeer: directPeer,
            endPrivateSession: endPrivateSession
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_SESSION = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_SESSION = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
