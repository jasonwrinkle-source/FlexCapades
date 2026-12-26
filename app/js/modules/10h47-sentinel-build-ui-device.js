/* ================================================================
   10h47-sentinel-build-ui-device.js — Session room, Phase 3 seam
   (Room UI shell, device authentication, recipient identity + signing, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var b64u = deps.b64u;
        var claimAuthority = deps.claimAuthority;
        var collectAgenda = deps.collectAgenda;
        var deviceIdentity = deps.deviceIdentity;
        var devicePubFingerprint = deps.devicePubFingerprint;
        var enrollProfileDevice = deps.enrollProfileDevice;
        var flankLabels = deps.flankLabels;
        var joinLink = deps.joinLink;
        var loadPreregisteredForRoom = deps.loadPreregisteredForRoom;
        var loadProfileDevices = deps.loadProfileDevices;
        var maybeAutoJoinFromFragment = deps.maybeAutoJoinFromFragment;
        var pairwiseKey = deps.pairwiseKey;
        var publicExpectedGroup = deps.publicExpectedGroup;
        var refreshJoinProfilePicker = deps.refreshJoinProfilePicker;
        var refreshRoomCap = deps.refreshRoomCap;
        var renderLive = deps.renderLive;
        var restoreActiveRoom = deps.restoreActiveRoom;
        var startHost = deps.startHost;
        var sxLocalStore = deps.sxLocalStore;
        var syncRoomCapInfo = deps.syncRoomCapInfo;
        var syncRoomCapTokens = deps.syncRoomCapTokens;
        var ui = deps.ui;
        var unb64u = deps.unb64u;
        var wire = deps.wire;

    /* ---------- UI ---------- */
    /* ui state object: defined above, with seam 3, so the agenda
       module can receive the same live object as a dep. */

    function el(html) {
        var d = document.createElement("div");
        d.innerHTML = html;
        return d.firstElementChild;
    }
    function status(msg, isError) {
        var n = ui.root && ui.root.querySelector("[data-room-status]");
        if (n) { n.textContent = msg; n.style.color = isError ? "#fca5a5" : ""; }
    }

    function buildUi() {
        var host = document.querySelector("#safetyDialog .safety-sections") || document.querySelector("#safetyDialog");
        if (!host || document.getElementById("sxSentinelRoom")) return;
        var labels = flankLabels();
        var card = el(
            /* No "Session room — live room" heading (Jason,
               2026-12-21): wasted space. Room QR out of
               Session (Jason, 2026-12-22 23:48): the
               scan-to-join QR's one home is Stager; Session
               keeps the join code/key line only. */
            '<section class="safety-card" id="sxSentinelRoom" aria-label="Live room">' +
            '<div class="sx-room-head"></div>' +
            '<div data-room-home>' +
            /* Start/Join live only in Stager (Jason,
               2026-12-19). Session with no room points there;
               the join entry below surfaces only when Stager's
               Join a room or a room QR/link brings someone here
               to finish joining — the same Join completing, not
               a second door. Room options live in Stager too. */
            '  <div data-room-no-room><p class="safety-hint">No room yet. Start or join in Stager.</p>' +
            '  <div class="safety-row"><button type="button" class="action-btn primary" data-room-go-group>Go to Stager</button></div></div>' +
            '  <div data-room-join-entry hidden>' +
            '  <div class="safety-row"><label class="safety-field"><span data-ui-tooltip="Defaults to your first profile name; type only to override.">Display name in room</span>' +
            '  <input type="text" data-room-name maxlength="40" placeholder="e.g. Alex"></label></div>' +
            '  <div data-room-join-box hidden>' +
            '    <div class="safety-row"><label class="safety-field"><span>Join as profile</span>' +
            '    <select data-room-join-profile aria-label="Choose which profile joins this room"></select></label></div>' +
            '    <p class="safety-hint" data-room-join-profile-hint></p>' +
            '    <p class="safety-hint" data-room-join-diagnostic style="font-family:monospace;font-size:11px;opacity:.75;word-break:break-word"></p>' +
            '    <div class="safety-row"><button type="button" class="action-btn primary" data-room-qr-scan data-ui-tooltip="Point at the host QR, then choose your profile.">Scan QR code</button>' +
            '    <button type="button" class="action-btn" data-room-qr-photo>Capture / choose QR photo</button>' +
            '    <input type="file" accept="image/*" capture="environment" data-room-qr-file hidden></div>' +
            '    <div class="qr-camera" data-room-qr-panel hidden>' +
            '      <video data-room-qr-video muted playsinline aria-label="Camera preview for room QR code"></video>' +
            '      <div class="safety-row"><button type="button" class="action-btn" data-room-qr-stop>Stop camera</button></div>' +
            '    </div>' +
            '    <details data-room-typed-fallback><summary>No camera? Type code + key phrase</summary>' +
            '    <div class="safety-row"><label class="safety-field"><span>Room code</span>' +
            '    <input type="text" data-room-code maxlength="8" style="text-transform:uppercase"></label>' +
            '    <label class="safety-field"><span>Key phrase (from the host screen)</span>' +
            '    <input type="text" data-room-phrase autocomplete="off"></label></div>' +
            '    <div class="safety-row"><button type="button" class="action-btn" data-room-lookup>Look up room</button></div></details>' +
            '    <div data-room-confirm hidden></div>' +
            '    <div class="safety-row"><button type="button" class="action-btn" data-room-go-group>Go to Stager</button></div>' +
            '  </div>' +
            '  </div>' +
            '</div>' +
            '<div data-room-live hidden></div>' +
            '<p class="safety-status" role="status" data-room-status></p>' +
            '</section>');
        host.insertBefore(card, host.firstElementChild);
        ui.root = card;
        /* Respond side drawer (Jason, 2026-12-21): static handle/
           panel beside Guide/GibberWear in the views; adopt the
           wrap into the room card so the card's delegated click/
           change handlers wire the response forms inside it.
           Fixed positioning keeps it on the left edge; listeners
           wired by the drawer module survive the move. */
        var respondWrap = document.querySelector(".respond-drawer-wrap");
        if (respondWrap) card.appendChild(respondWrap);
        wire(card, labels);
        // Prefill the display name from the active profile so a QR
        // join needs no typing at all.
        refreshJoinProfilePicker(card);
        /* Refresh restore retry (Jason, 2026-12-21): boot() runs
           before the Session view exists on the host computer, so
           its restoreActiveRoom() saw no ui.root and gave up for
           good. Restore here, the moment the card exists. */
        restoreActiveRoom();
        maybeAutoJoinFromFragment();
    }




    function useAgenda(card, opts) {
        var agenda = collectAgenda();
        var summary = (typeof document !== "undefined" && document.querySelector("[data-room-agenda-summary]")) ||
            (card && card.querySelector("[data-room-agenda-summary]"));
        if (!agenda) {
            ui.pendingAgenda = null;
            if (summary) summary.textContent = "No Setter/Scribe agenda found yet — prepare a timed plan or Scribe scope first.";
            if (!(opts && opts.quiet)) status("No Setter/Scribe agenda found yet.", true);
            return null;
        }
        ui.pendingAgenda = agenda;
        var timed = agenda.steps.some(function (st) { return st.start != null; });
        var text = agenda.source + ": " + agenda.steps.length + " step" + (agenda.steps.length === 1 ? "" : "s") +
            (timed ? " (timed)" : "") + ", " + agenda.topicIds.length + " topic" +
            (agenda.topicIds.length === 1 ? "" : "s") + ". Topic IDs and step order ride sealed into the room.";
        if (ui.promptContext && ui.promptContext.pipeline) {
            text += " One-flush pipeline: Setter + Scribe + Session context accumulated locally; no intermediate LLM needed.";
        }
        if (summary) summary.textContent = text;
        status(text);
        return agenda;
    }

    function createRoomShell(card) {
        if (!card) { buildUi(); card = ui.root; }
        if (!card) return Promise.reject({ error: "Room interface is not ready yet." });
        if (ui.session && ui.session.role === "host") return Promise.resolve(ui.session);
        ui.leftRoomCode = null;
        return startHost(card, { shellOnly: true });
    }
    function hostJoinLink() {
        var s = ui.session;
        if (!s || s.role !== "host") return Promise.resolve(null);
        return joinLink(s);
    }
    function roomShellState() {
        var s = ui.session;
        if (!s || s.role !== "host") return null;
        return { code: s.code, lobby: !!s.lobby, agendaBound: !!s.agenda,
            phrase: s.phrase || null };
    }
    function roomSessionState() {
        var s = ui.session;
        if (!s) return null;
        return { code: s.code, role: s.role, agenda: !!s.agenda };
    }
    function leftRoomCode() { return ui.leftRoomCode || null; }
    /* Device authentication from Edit/About profile (2026-12-19):
       pending verified new-device claims for a profile in the live
       room, one-tap enroll, and authenticate-this-device for the
       profile being edited. Registry stays host/device-local. */
    function pendingDeviceClaims(profileUuid) {
        var s = ui.session;
        if (!s || s.role !== "host" || !profileUuid) return [];
        return Object.keys(s.members || {}).filter(function (id) {
            var m = s.members[id];
            return id !== s.me && m.profileUuid === profileUuid &&
                m.authority === "new-device";
        }).map(function (id) {
            return { seatId: id, name: s.members[id].name || "Guest",
                admitted: !!s.members[id].admitted };
        });
    }
    function enrollPendingDevice(seatId) {
        var s = ui.session;
        if (!s || !s.enrollMemberDevice) return false;
        var ok = s.enrollMemberDevice(seatId);
        if (ok) renderLive(true);
        return ok;
    }
    /* Device-person link (item 17): same key the core profile
       dialog writes. Authenticating this device for an existing
       profile enrolls the device to that person when unset, so
       profiles created later here inherit the person ID. */
    var DEVICE_PERSON_KEY = "sxDevicePersonV1";
    function devicePerson() {
        try {
            var v = JSON.parse(sxLocalStore().get(DEVICE_PERSON_KEY) || "null");
            return v && v.personId ? v : null;
        } catch (e) { return null; }
    }
    function enrollDevicePerson(personId, name) {
        if (!personId) return null;
        var rec = { personId: personId, name: name || "", enrolledAt: Date.now() };
        try { sxLocalStore().set(DEVICE_PERSON_KEY, JSON.stringify(rec)); } catch (e) { /* session-only */ }
        return rec;
    }
    function authenticateThisDevice(profileUuid) {
        if (!profileUuid) return Promise.resolve(false);
        return deviceIdentity().then(function (id) {
            if (!id) return false;
            if (!devicePerson()) enrollDevicePerson(profileUuid, "");
            return enrollProfileDevice(profileUuid, devicePubFingerprint(id.pub));
        });
    }
    /* QR authenticate (Jason, 2026-12-19): device signing only.
       The profile itself arrives by Discord share / file; this
       one QR carries no profile data — the authorized device
       signs the profile ID, the receiving device verifies,
       enrolls the sender's device, and authenticates its own
       device so it may modify / join as that profile. Private
       key never travels. Short window: it is a bearer code. */
    function deviceAuthText(profileUuid, ts) {
        return "capades-device-auth-v1|" + String(profileUuid || "") +
            "|" + String(ts || 0);
    }
    function signDeviceAuth(profileUuid) {
        return deviceIdentity().then(function (id) {
            if (!id) return null;
            var ts = Date.now();
            return crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, id.priv,
                new TextEncoder().encode(deviceAuthText(profileUuid, ts)))
                .then(function (sig) {
                    enrollProfileDevice(profileUuid, devicePubFingerprint(id.pub));
                    return { v: 1, devicePub: id.pub, ts: ts, sig: b64u(sig) };
                });
        }).catch(function () { return null; });
    }
    function verifyDeviceAuth(profileUuid, device) {
        if (!profileUuid || !device || device.v !== 1 || !device.devicePub || !device.sig)
            return Promise.resolve(false);
        if (Math.abs(Date.now() - (Number(device.ts) || 0)) > 10 * 60 * 1000)
            return Promise.resolve(false);
        var fp = devicePubFingerprint(device.devicePub);
        if (!fp) return Promise.resolve(false);
        return crypto.subtle.importKey("jwk", device.devicePub,
            { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])
            .then(function (pub) {
                return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub,
                    unb64u(device.sig),
                    new TextEncoder().encode(deviceAuthText(profileUuid, device.ts)));
            }).then(function (ok) {
                if (!ok) return false;
                enrollProfileDevice(profileUuid, fp);
                return authenticateThisDevice(profileUuid).then(function () { return true; });
            }).catch(function () { return false; });
    }
    /* Discord profile offer (2026-12-19): one QR joins the Discord
       skin channel and offers the profile already shared with
       Steward, sealed to the recipient's public key — recipient
       sharing, neither private-only nor whole-server. The recipient
       keypair is this device's ECDH identity; its private half never
       leaves this device. The offer token is signed with the device
       signing key Steward has registered for the owner. */
    var RECIPIENT_IDENTITY_KEY = "sxRecipientIdentityV1";
    var _recipientIdentityPromise = null;
    function recipientIdentity() {
        if (_recipientIdentityPromise) return _recipientIdentityPromise;
        _recipientIdentityPromise = Promise.resolve().then(function () {
            var stored = null;
            try { stored = JSON.parse(sxLocalStore().get(RECIPIENT_IDENTITY_KEY) || "null"); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:8802", e); }
            if (stored && stored.pub && stored.priv) {
                return crypto.subtle.importKey("jwk", stored.priv,
                    { name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"])
                    .then(function (priv) { return { pub: stored.pub, priv: priv }; });
            }
            return crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveKey"])
                .then(function (pair) {
                    return Promise.all([
                        crypto.subtle.exportKey("jwk", pair.publicKey),
                        crypto.subtle.exportKey("jwk", pair.privateKey)
                    ]).then(function (jwks) {
                        try {
                            sxLocalStore().set(RECIPIENT_IDENTITY_KEY,
                                JSON.stringify({ pub: jwks[0], priv: jwks[1] }));
                        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:8817", e); }
                        return { pub: jwks[0], priv: pair.privateKey };
                    });
                });
        }).catch(function () { return null; });
        return _recipientIdentityPromise;
    }
    function keyCodeOf(pub) {
        return pub ? b64u(new TextEncoder().encode(JSON.stringify({ x: pub.x, y: pub.y }))) : null;
    }
    function parseRecipientKeyCode(code) {
        var s = String(code || "").trim();
        if (!s) return null;
        try {
            var j = JSON.parse(new TextDecoder().decode(unb64u(s)));
            if (j && typeof j.x === "string" && typeof j.y === "string") return { x: j.x, y: j.y };
        } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:8833", e); }
        var parts = s.split(".");
        if (parts.length === 2 && parts[0].length > 40 && parts[1].length > 40)
            return { x: parts[0], y: parts[1] };
        return undefined;
    }
    function deviceKeyCodes() {
        return Promise.all([deviceIdentity(), recipientIdentity()]).then(function (ids) {
            return {
                signing: ids[0] ? keyCodeOf(ids[0].pub) : null,
                recipient: ids[1] ? keyCodeOf(ids[1].pub) : null
            };
        });
    }
    function profileOfferText(o) {
        if (o.keyId) return ["capades-profile-offer-v2", o.skin, o.profileId,
            o.ownerDiscordId || "",
            o.recipientPub ? o.recipientPub.x + "." + o.recipientPub.y : "",
            o.exp, o.nonce, o.keyId, o.mode || "", o.reusable ? "1" : "0",
            o.label || ""].join("|");
        return ["capades-profile-offer-v1", o.skin, o.profileId, o.ownerDiscordId || "",
            o.recipientPub ? o.recipientPub.x + "." + o.recipientPub.y : "",
            o.exp, o.nonce].join("|");
    }
    function signText(text) {
        return deviceIdentity().then(function (id) {
            if (!id) return null;
            return crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, id.priv,
                new TextEncoder().encode(text)).then(function (sig) {
                    return { signingPub: { x: id.pub.x, y: id.pub.y }, sig: b64u(sig) };
                });
        }).catch(function () { return null; });
    }
    function sha256Hex(text) {
        return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
            .then(function (h) {
                return Array.from(new Uint8Array(h)).map(function (b) {
                    return b.toString(16).padStart(2, "0");
                }).join("");
            });
    }
    /* Share to Discord (2026-12-19): preferred sharing path. The app
       pushes the profile directly to Steward's mailbox over HTTPS,
       signed by this device; only that device key can update it.
       Auto-update pushes ride the same signature. */
    function signDiscordShare(fields) {
        var ts = Date.now();
        return sha256Hex(fields.profileJson).then(function (hash) {
            var text = ["capades-discord-share-v1", fields.profileId, fields.skin,
                fields.scope || "private", fields.discordUserId || "", ts, hash,
                fields.viewUntil || 0].join("|");
            return signText(text).then(function (signed) {
                return signed ? Object.assign({}, fields, signed, { ts: ts }) : null;
            });
        });
    }
    /* QR keys (2026-12-19): many keys per profile — permanent
       sync-card keys (reusable, revocable) and temporary phone-display
       keys (hours, one claim), different permanent cards included.
       Minting pushes the key to Steward immediately; the caller queues
       and retries while Steward/the VM is down. */
    function signQrKey(fields) {
        var ts = Date.now();
        var text = ["capades-qr-key-v1", fields.keyId, fields.profileId, fields.skin,
            fields.mode, fields.exp, fields.reusable ? "1" : "0",
            fields.label || "", fields.revoked ? "1" : "0", ts].join("|");
        return signText(text).then(function (signed) {
            return signed ? Object.assign({}, fields, signed, { ts: ts }) : null;
        });
    }
    /* Revocation + claim list (2026-12-19): owner device signs;
       Steward deletes its copy / lists who got copies. */
    function signOwnerAction(action, profileId) {
        var ts = Date.now();
        return signText(["capades-" + action + "-v1", profileId, ts].join("|"))
            .then(function (signed) {
                return signed ? Object.assign({ action: action, profileId: profileId, ts: ts }, signed) : null;
            });
    }
    function recipientPub() {
        return recipientIdentity().then(function (id) {
            return id ? { x: id.pub.x, y: id.pub.y } : null;
        });
    }
    function signProfileOffer(fields) {
        return deviceIdentity().then(function (id) {
            if (!id || !fields || !fields.profileId || !fields.skin) return null;
            var nonceBytes = new Uint8Array(16);
            crypto.getRandomValues(nonceBytes);
            var offer = {
                v: 1, kind: "capades-profile-offer",
                skin: String(fields.skin).toLowerCase(),
                profileId: String(fields.profileId),
                name: String(fields.name || "").slice(0, 80),
                ownerDiscordId: String(fields.ownerDiscordId || ""),
                recipientPub: fields.recipientPub || null,
                keyId: fields.keyId || "", mode: fields.mode || "",
                reusable: !!fields.reusable, label: String(fields.label || "").slice(0, 60),
                exp: fields.exp || Date.now() + 30 * 24 * 60 * 60 * 1000,
                nonce: b64u(nonceBytes.buffer),
                ownerPub: { x: id.pub.x, y: id.pub.y }
            };
            return crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, id.priv,
                new TextEncoder().encode(profileOfferText(offer)))
                .then(function (sig) {
                    offer.sig = b64u(sig);
                    return b64u(new TextEncoder().encode(JSON.stringify(offer)));
                });
        }).catch(function () { return null; });
    }
    function openSealedProfile(envelope) {
        if (!envelope || envelope.app !== "capades-sealed-profile" || !envelope.ephemeralPub)
            return Promise.resolve(null);
        return recipientIdentity().then(function (id) {
            if (!id) return null;
            return pairwiseKey(id.priv, { kty: "EC", crv: "P-256",
                x: envelope.ephemeralPub.x, y: envelope.ephemeralPub.y })
                .then(function (key) {
                    return crypto.subtle.decrypt(
                        { name: "AES-GCM", iv: unb64u(envelope.iv) }, key, unb64u(envelope.ct));
                })
                .then(function (pt) { return new TextDecoder().decode(pt); });
        }).catch(function () { return null; });
    }
    function thisDeviceEnrolled(profileUuid) {
        if (!profileUuid) return Promise.resolve(false);
        return deviceIdentity().then(function (id) {
            if (!id) return false;
            return claimAuthority(profileUuid,
                devicePubFingerprint(id.pub), loadProfileDevices()) === "enrolled";
        });
    }
    function refreshExpectedGroupToRoom() {
        var s = ui.session;
        if (!s || s.role !== "host" || !s.info) return Promise.resolve(null);
        s.info.expectedGroup = publicExpectedGroup(loadPreregisteredForRoom(s.code));
        syncRoomCapInfo(s);
        return syncRoomCapTokens(s).then(function () {
            return s.post("info", s.info);
        }).then(function () {
            return refreshRoomCap(s);
        }).then(function () {
            return s.broadcastRoster();
        }).then(function () { renderLive(true); });
    }
    /* Auto-load (Jason, 2026-12-18): no Bind button anywhere, and
       no visible "binding" language. The Setter/Scribe plan loads
       as the agenda automatically
       on room creation/entry/start; quiet when no plan exists,
       and never replaces an agenda already live on a topic. */
        return {
            el: el, status: status, buildUi: buildUi,
            useAgenda: useAgenda, createRoomShell: createRoomShell, hostJoinLink: hostJoinLink,
            roomShellState: roomShellState, roomSessionState: roomSessionState, leftRoomCode: leftRoomCode,
            pendingDeviceClaims: pendingDeviceClaims, enrollPendingDevice: enrollPendingDevice, authenticateThisDevice: authenticateThisDevice, devicePerson: devicePerson, enrollDevicePerson: enrollDevicePerson,
            deviceAuthText: deviceAuthText, signDeviceAuth: signDeviceAuth, verifyDeviceAuth: verifyDeviceAuth,
            RECIPIENT_IDENTITY_KEY: RECIPIENT_IDENTITY_KEY, _recipientIdentityPromise: _recipientIdentityPromise, recipientIdentity: recipientIdentity,
            keyCodeOf: keyCodeOf, parseRecipientKeyCode: parseRecipientKeyCode, deviceKeyCodes: deviceKeyCodes,
            profileOfferText: profileOfferText, signText: signText, sha256Hex: sha256Hex,
            signDiscordShare: signDiscordShare, signQrKey: signQrKey, signOwnerAction: signOwnerAction,
            recipientPub: recipientPub, signProfileOffer: signProfileOffer, openSealedProfile: openSealedProfile,
            thisDeviceEnrolled: thisDeviceEnrolled, refreshExpectedGroupToRoom: refreshExpectedGroupToRoom
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_BUILD_UI_DEVICE = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_BUILD_UI_DEVICE = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
