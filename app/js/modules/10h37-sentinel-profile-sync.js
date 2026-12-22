/* ================================================================
   10h37-sentinel-profile-sync.js — Session room, Phase 3 seam
   (Profile authority + same-profile sync, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var cloneJson = deps.cloneJson;
        var esc = deps.esc;
        var unb64u = deps.unb64u;
        var b64u = deps.b64u;
        var defaultPreregBridge = deps.defaultPreregBridge;
        var directPeer = deps.directPeer;
        var isConsoleOnly = deps.isConsoleOnly;
        var loadPreregisteredForRoom = deps.loadPreregisteredForRoom;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var ownProfileDetails = deps.ownProfileDetails;
        var ownProfileId = deps.ownProfileId;
        var ownProfileIdentity = deps.ownProfileIdentity;
        var pairwiseKey = deps.pairwiseKey;
        var randId = deps.randId;
        var renderLive = deps.renderLive;
        var sanitizeProfileDetails = deps.sanitizeProfileDetails;
        var shareRecipientAllows = deps.shareRecipientAllows;
        var shareScopeAllows = deps.shareScopeAllows;
        var stagedEntryCountsAsIndividual = deps.stagedEntryCountsAsIndividual;
        var status = deps.status;
        var sxLocalStore = deps.sxLocalStore;
        var topicLabel = deps.topicLabel;
        var ui = deps.ui;

    /* ---------- profile authority: device keypair (2026-12-19) ----------
       A profile ID is an identifier, never authority: anyone who
       loads a shared/exported profile file carries the same UUID.
       Authority is a device keypair generated on this device; the
       private key lives only in this device's local storage and is
       never written into a profile, export, sync card, or share.
       Joining signs a claim (room + seat + profile ID + time) with
       it. The host verifies the signature, then checks its own
       enrollment registry: profile ID -> device fingerprints the
       host has approved. Only an enrolled device may bind a
       preregistered/loaded seat, take a co-host preselection, or
       inherit host controls as that profile. A verified signature
       from a new device is "new-device": the host approving the
       seat enrolls it. A shared server profile therefore cannot
       impersonate its owner or take over hosting — it has the ID
       but not an enrolled device key. */
    var DEVICE_IDENTITY_KEY = "sxDeviceIdentityV1";
    var PROFILE_DEVICES_KEY = "sxProfileDevicesV1";
    var _deviceIdentityPromise = null;
    function devicePubFingerprint(pubJwk) {
        if (!pubJwk || typeof pubJwk.x !== "string" || typeof pubJwk.y !== "string") return null;
        return pubJwk.x + "." + pubJwk.y;
    }
    function deviceIdentity() {
        if (_deviceIdentityPromise) return _deviceIdentityPromise;
        _deviceIdentityPromise = Promise.resolve().then(function () {
            var stored = null;
            try { stored = JSON.parse(sxLocalStore().get(DEVICE_IDENTITY_KEY) || "null"); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:3862", e); }
            if (stored && stored.pub && stored.priv) {
                return crypto.subtle.importKey("jwk", stored.priv,
                    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"])
                    .then(function (priv) { return { pub: stored.pub, priv: priv }; });
            }
            return crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])
                .then(function (pair) {
                    return Promise.all([
                        crypto.subtle.exportKey("jwk", pair.publicKey),
                        crypto.subtle.exportKey("jwk", pair.privateKey)
                    ]).then(function (jwks) {
                        try {
                            sxLocalStore().set(DEVICE_IDENTITY_KEY,
                                JSON.stringify({ pub: jwks[0], priv: jwks[1] }));
                        } catch (e) { /* claim still signs this session */ }
                        return { pub: jwks[0], priv: pair.privateKey };
                    });
                });
        }).catch(function () { return null; });
        return _deviceIdentityPromise;
    }
    function profileClaimText(code, seatId, profileUuid, name, ts) {
        return "capades-profile-claim-v1|" + String(code || "") + "|" +
            String(seatId || "") + "|" + String(profileUuid || "") + "|" +
            String(name || "") + "|" + String(ts || 0);
    }
    function signProfileClaim(s) {
        if (!s || !s.profileUuid) return Promise.resolve(null);
        return deviceIdentity().then(function (id) {
            if (!id) return null;
            var ts = Date.now();
            var text = profileClaimText(s.code, s.me, s.profileUuid, s.name, ts);
            return crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, id.priv,
                new TextEncoder().encode(text)).then(function (sig) {
                return { v: 1, devicePub: id.pub, ts: ts, sig: b64u(sig) };
            });
        }).catch(function () { return null; });
    }
    function verifyProfileClaim(code, seatId, msg) {
        var claim = msg && msg.claim;
        if (!claim || claim.v !== 1 || !claim.devicePub || !claim.sig ||
            !msg.profileUuid) return Promise.resolve(null);
        var ts = Number(claim.ts) || 0;
        if (Math.abs(Date.now() - ts) > 15 * 60 * 1000) return Promise.resolve(null);
        var fp = devicePubFingerprint(claim.devicePub);
        if (!fp) return Promise.resolve(null);
        return crypto.subtle.importKey("jwk", claim.devicePub,
            { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"])
            .then(function (pub) {
                return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub,
                    unb64u(claim.sig),
                    new TextEncoder().encode(profileClaimText(
                        code, seatId, msg.profileUuid, msg.name, ts)));
            }).then(function (ok) { return ok ? fp : null; })
            .catch(function () { return null; });
    }
    function loadProfileDevices() {
        try {
            var v = JSON.parse(sxLocalStore().get(PROFILE_DEVICES_KEY) || "{}");
            return v && typeof v === "object" && !Array.isArray(v) ? v : {};
        } catch (e) { return {}; }
    }
    function enrollProfileDevice(profileUuid, fingerprint) {
        if (!profileUuid || !fingerprint) return false;
        var reg = loadProfileDevices();
        var list = Array.isArray(reg[profileUuid]) ? reg[profileUuid] : [];
        if (list.indexOf(fingerprint) < 0) list.push(fingerprint);
        reg[profileUuid] = list.slice(-8);
        try { sxLocalStore().set(PROFILE_DEVICES_KEY, JSON.stringify(reg)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:3931", e); }
        return true;
    }
    /* Pure authority decision: enrolled device > new verified
       device > unverified ID claim. Registry is host-local. */
    function claimAuthority(profileUuid, fingerprint, registry) {
        if (!profileUuid) return "none";
        if (!fingerprint) return "unverified";
        var list = registry && Array.isArray(registry[profileUuid])
            ? registry[profileUuid] : [];
        return list.indexOf(fingerprint) >= 0 ? "enrolled" : "new-device";
    }
    function postJoin(s, extra) {
        return signProfileClaim(s).then(function (claim) {
            var msg = Object.assign({ name: s.name, pub: s.pub || null,
                veil: !!s.veil, consoleOnly: isConsoleOnly(s),
                profileUuid: isConsoleOnly(s) ? null : (s.profileUuid || null) }, extra || {});
            if (claim) msg.claim = claim;
            /* Join goes to the host seat only: a waiting person's
               name/profile ID is not broadcast to the room. */
            return s.role === "client" && s.hostId
                ? s.post("join", msg, s.hostId) : s.post("join", msg);
        });
    }


    /* ---------- same-profile sync across enrolled devices ----------
       Jason, 2026-12-19: the same profile on two devices should
       be ONE profile, synced — not two competing copies. "Enrolled"
       is the trust act: this device's signing key was approved for
       that profile (host Approve/Enroll, or QR authenticate from an
       authenticated copy). The profile ID alone never syncs: anyone
       holding a shared copy carries the ID. Sync rides the room as
       pairwise-sealed "profile-sync" envelopes between enrolled
       same-profile devices. Per topic, each change
       carries its timestamp and the timestamp it replaced
       (prevTs): a descendant change applies (newest wins along the
       chain); two changes that both moved away from the same base
       are a CONFLICT, surfaced for the person to pick — never
       averaged, never silently overwritten. */
    var PROFILE_SYNC_KEY = "sxProfileSyncV1";
    function syncDeviceLabel() {
        try {
            var v = sxLocalStore().get("sxSyncDeviceLabel");
            if (!v) { v = randId("dev"); sxLocalStore().set("sxSyncDeviceLabel", v); }
            return v;
        } catch (e) { return "this-device"; }
    }
    function syncSkinOf(s) {
        return String((s && s.info && s.info.skin) ||
            (typeof window !== "undefined" && window.SX && window.SX.SX_ACTIVE_SKIN) || "").toLowerCase();
    }
    function loadSyncMeta(uuid, skin) {
        try {
            var all = JSON.parse(sxLocalStore().get(PROFILE_SYNC_KEY) || "{}");
            var m = all && all[uuid + "|" + skin];
            return m && typeof m === "object" ? m : {};
        } catch (e) { return {}; }
    }
    function saveSyncMeta(uuid, skin, meta) {
        try {
            var all = JSON.parse(sxLocalStore().get(PROFILE_SYNC_KEY) || "{}");
            if (!all || typeof all !== "object") all = {};
            all[uuid + "|" + skin] = meta;
            sxLocalStore().set(PROFILE_SYNC_KEY, JSON.stringify(all));
        } catch (e) { /* sync still works this session */ }
    }
    function syncEntriesFor(ratings, meta) {
        ratings = ratings || {}; meta = meta || {};
        var tids = {};
        Object.keys(ratings).forEach(function (t) { tids[t] = true; });
        Object.keys(meta).forEach(function (t) { tids[t] = true; });
        return Object.keys(tids).sort().map(function (tid) {
            var m = meta[tid] || {};
            return { topicId: tid,
                rating: ratings[tid] == null ? null : cloneJson(ratings[tid]),
                ts: Number(m.ts) || 0, prevTs: Number(m.prevTs) || 0,
                device: m.device || null };
        });
    }
    /* Pure per-topic merge. Returns new ratings/meta, applied
       topic ids, and conflicts (both sides moved from one base). */
    function mergeSyncEntries(localRatings, localMeta, entries) {
        var ratings = cloneJson(localRatings || {});
        var meta = cloneJson(localMeta || {});
        var applied = [], conflicts = [];
        (Array.isArray(entries) ? entries : []).forEach(function (e) {
            if (!e || typeof e.topicId !== "string" || !e.topicId) return;
            var tid = e.topicId;
            var lm = meta[tid] || { ts: 0, prevTs: 0 };
            var local = ratings[tid] == null ? null : ratings[tid];
            var remote = e.rating == null ? null : e.rating;
            if (JSON.stringify(local) === JSON.stringify(remote)) {
                if ((Number(e.ts) || 0) > (Number(lm.ts) || 0)) {
                    meta[tid] = { ts: Number(e.ts) || 0,
                        prevTs: Number(e.prevTs) || 0, device: e.device || lm.device || null };
                }
                return;
            }
            var descendant = (Number(e.prevTs) || 0) >= (Number(lm.ts) || 0);
            var localDescendant = (Number(lm.prevTs) || 0) >= (Number(e.ts) || 0) &&
                (Number(lm.ts) || 0) > 0;
            if (descendant && !localDescendant) {
                if (remote == null) delete ratings[tid];
                else ratings[tid] = cloneJson(remote);
                meta[tid] = { ts: Number(e.ts) || 0,
                    prevTs: Number(e.prevTs) || 0, device: e.device || null };
                applied.push(tid);
            } else if (localDescendant && !descendant) {
                /* local already moved past this entry; keep local */
            } else {
                conflicts.push({ topicId: tid, local: cloneJson(local),
                    localTs: Number(lm.ts) || 0,
                    remote: cloneJson(remote), remoteTs: Number(e.ts) || 0,
                    remotePrevTs: Number(e.prevTs) || 0,
                    remoteDevice: e.device || null });
            }
        });
        return { ratings: ratings, meta: meta, applied: applied, conflicts: conflicts };
    }
    function stampSyncTopic(uuid, skin, topicId) {
        if (!uuid || !topicId) return null;
        var meta = loadSyncMeta(uuid, skin);
        var prev = meta[topicId] || { ts: 0 };
        var ts = Math.max(Date.now(), (Number(prev.ts) || 0) + 1);
        meta[topicId] = { ts: ts, prevTs: Number(prev.ts) || 0,
            device: syncDeviceLabel() };
        saveSyncMeta(uuid, skin, meta);
        return meta[topicId];
    }
    function localProfilePidForUuid(uuid, skin) {
        try {
            var store = window.FlexcapadesStore;
            if (store && typeof store.findProfileByUuid === "function") {
                return store.findProfileByUuid(uuid,
                    { skin: skin || undefined, includeSamples: false });
            }
        } catch (e) { /* no local copy */ }
        return null;
    }
    function localRatingsForUuid(uuid, skin) {
        var pid = localProfilePidForUuid(uuid, skin);
        if (!pid) return null;
        try {
            var rec = window.FlexcapadesStore.getProfile(pid);
            return { pid: pid, ratings: cloneJson(rec || {}) };
        } catch (e) { return null; }
    }
    function applySyncedRatings(uuid, skin, ratings) {
        var pid = localProfilePidForUuid(uuid, skin);
        if (!pid) return false;
        try {
            window.FlexcapadesStore.saveProfile(pid, { ratings: cloneJson(ratings) });
            return true;
        } catch (e) { return false; }
    }
    // Transport addresses stay distinct for pairwise delivery. Only one
    // address represents each identity in participant views and tallies.
    function ratingSurface(s,id) {
        var m=s.members[id];
        if (!m || !m.profileUuid || !m.admitted || m.consoleOnly) return id;
        var peers=Object.keys(s.members).filter(function (key) {
            var other=s.members[key];
            return other.admitted && !other.consoleOnly && other.profileUuid &&
                other.profileUuid.toLowerCase()===m.profileUuid.toLowerCase();
        });
        return peers.find(function (key) { return s.members[key].activeSurface; }) ||
            peers.find(function (key) { return key===s.hostId || s.members[key].authority==="enrolled"; }) || peers[0] || id;
    }
    function surfaceNotice(s) {
        var active=ratingSurface(s,s.me);
        return active===s.me ? "" : "Rating moved to device "+active.slice(-5)+
            ". Observing here. Rate on this device to take over.";
    }
    function claimSurface(s,id,uuid) {
        var m=s.members[id];
        if (s.role!=="host" || !m || !m.admitted || m.consoleOnly || m.veil ||
            !uuid || uuid!==m.profileUuid || (id!==s.me && m.authority!=="enrolled")) return false;
        var prior=ratingSurface(s,id);
        Object.keys(s.members).forEach(function (key) {
            var other=s.members[key];
            if (other.admitted && other.profileUuid===uuid) other.activeSurface=key===id;
        });
        if (prior!==id) {
            s.broadcastRoster().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:4115", e); });
            s.onChange();
        }
        return true;
    }
    function packMember(s,uuid) {
        if (!uuid || s.inheritedHost || s.role!=="host") return null;
        var staged=loadPreregisteredForRoom(s.code).find(function (row) {
            return row.profileUuid===uuid && stagedEntryCountsAsIndividual(row);
        });
        var api=typeof window!=="undefined" && window.SX && window.SX.SX_LOCAL_SAMPLES;
        var skin=syncSkinOf(s);
        if (!staged || !skin || !api || !api.list) return null;
        var rows=Object.values(api.list(skin)||{}).filter(function (row) {
            return row && row.rosterKey && (!staged.rosterKey || row.rosterKey===staged.rosterKey) &&
                (row.profileUuid || (row.identity && row.identity.id))===uuid && row.payload;
        });
        return rows.length===1 ? {api:api,skin:skin,row:rows[0]} : null;
    }
    function sharedPackRating(value) {
        if (value==null) return true;
        if (typeof value!=="object") return true;
        if (value.private || value.veiled || value.veil || value.visibility==="private" ||
            value.audience==="private") return false;
        return Object.keys(value).every(function (key) {
            return !["__proto__","prototype","constructor"].includes(key) && sharedPackRating(value[key]);
        });
    }
    // Only the authenticated pairwise snapshot can update a staged pack.
    // Never import the device-sync cache, a group edit or a name match.
    function applyPackUpdate(s,id,msg) {
        var m=s.members[id], consent=normalizeShareConsent(msg.share,s.info);
        if (s.role!=="host" || !m || !m.admitted || m.consoleOnly || m.veil ||
            m.authority!=="enrolled" || !m.profileUuid || msg.profileUuid!==m.profileUuid ||
            msg.skin!==syncSkinOf(s) || !shareRecipientAllows(s,id,consent) ||
            !Number.isSafeInteger(msg.at) || msg.at<=0 || !Array.isArray(msg.entries)) return false;
        var known=normalizeShareConsent(m.share,s.info);
        if (consent.seq<known.seq || (known.seq && consent.seq===known.seq &&
            (consent.audience!==known.audience || consent.scope!==known.scope ||
             consent.detailFields.some(function (f) {return !known.detailFields.includes(f);})))) return false;
        var match=packMember(s,m.profileUuid);
        if (!match) return false;
        var row=cloneJson(match.row), data=row.payload;
        // A host/group share is not permission to publish. Preserve the
        // pre-session export independently of the host's local reference.
        if (!row.roomExportBase) row.roomExportBase=cloneJson(match.row);
        var times=row.memberUpdated || {}, changed=false;
        data.ratings=data.ratings || {};
        msg.entries.forEach(function (entry) {
            var tid=entry && entry.topicId;
            if (!tid || !/^[a-zA-Z0-9_.:-]+$/.test(tid) || tid in Object.prototype ||
                !shareScopeAllows(s,consent,tid) || !sharedPackRating(entry.rating) ||
                !Number.isSafeInteger(entry.ts) || entry.ts<0) return;
            var previous=Number(times[tid] || (data.ratings[tid] && data.ratings[tid].updatedAt) || 0);
            if (entry.ts<=previous && (entry.ts!==0 || tid in times || tid in data.ratings || entry.rating==null)) return;
            if (entry.rating==null) delete data.ratings[tid];
            else data.ratings[tid]=cloneJson(entry.rating);
            times[tid]=entry.ts;
            changed=true;
        });
        if (msg.details && msg.at>Number(row.detailsUpdated||0)) {
            var raw=msg.details;
            var details=sanitizeProfileDetails(Object.assign({},raw,raw.basics,raw.ageLocation),consent.detailFields);
            if (details.about) data.aboutMe=row.about=details.about;
            if (details.basics) Object.assign(data,details.basics);
            if (details.ageLocation) Object.assign(data,details.ageLocation);
            ["labels","terms","contact"].forEach(function (k) {if (details[k]) data[k]=details[k];});
            if (Object.keys(details).length) {row.detailsUpdated=msg.at; changed=true;}
        }
        if (!changed && row.lastSeen>=msg.at) return false;
        row.lastSeen=Math.max(Number(row.lastSeen)||0,msg.at);
        row.memberUpdated=times;
        row.count=Object.keys(data.ratings).length;
        return !!match.api.save(match.skin,row);
    }
    function sendPackUpdate(s,consent,ratings) {
        var self=s.members[s.me], uuid=s.profileUuid, skin=syncSkinOf(s);
        if (!self || !self.packMember || !uuid || self.authority!=="enrolled" || s.veil ||
            !s.admitted || consent.audience==="private" || consent.veiled) return Promise.resolve();
        var bridge=defaultPreregBridge(), pid=ownProfileId();
        if (!bridge || !pid || ownProfileIdentity().uuid!==uuid) return Promise.resolve();
        return Promise.resolve().then(async function () {
            var allowed=new Set(bridge.veilAllowedTopicIds(pid));
            var entries=syncEntriesFor(ratings,loadSyncMeta(uuid,skin)).filter(function (e) {
                return allowed.has(e.topicId) && shareScopeAllows(s,consent,e.topicId) &&
                    sharedPackRating(e.rating) && (e.rating!=null || e.ts>0);
            });
            var key=await pairwiseKey(s.pair.privateKey,directPeer(s,s.hostId));
            var at=Date.now();
            for (var i=0;i<Math.max(1,entries.length);i+=25) {
                if (s!==ui.session || s.veil || uuid!==s.profileUuid ||
                    JSON.stringify(normalizeShareConsent(s.share,s.info))!==JSON.stringify(consent)) return;
                await s.post("profile-sync",{packUpdate:true,profileUuid:uuid,skin:skin,at:at,
                    share:consent,details:i===0 ? ownProfileDetails(consent) : null,
                    entries:entries.slice(i,i+25)},s.hostId,key);
            }
        }).catch(function () {status("Roster update unavailable. Your local ratings are unchanged.",true);});
    }
    function syncPeers(s,uuid) {
        var me=s.members[s.me];
        if (!uuid || s.profileUuid!==uuid || s.veil || !me || me.consoleOnly ||
            !me.admitted || me.authority!=="enrolled" || me.profileUuid!==uuid) return [];
        return Object.keys(s.members).filter(function (id) {
            var m=s.members[id];
            return id!==s.me && m.admitted && !m.consoleOnly && !m.veil &&
                m.authority==="enrolled" && m.profileUuid===uuid;
        });
    }
    function sendProfileSync(s, toSeatId, uuid, entries) {
        if (!s || !toSeatId || toSeatId === s.me || !entries.length) {
            return Promise.resolve({ ok: true, sent: 0 });
        }
        var pub = toSeatId === s.hostId && s.info ? s.info.hostPub
            : (s.members[toSeatId] && s.members[toSeatId].pub);
        if (!pub || !s.pair) return Promise.resolve({ ok: false, error: "no-peer-key" });
        var chunks = [];
        for (var i = 0; i < entries.length; i += 150) chunks.push(entries.slice(i, i + 150));
        var chain = Promise.resolve();
        chunks.forEach(function (part) {
            chain = chain.then(function () {
                if (!syncPeers(s,uuid).includes(toSeatId)) return;
                return pairwiseKey(s.pair.privateKey, directPeer(s,toSeatId)).then(function (k) {
                    if (!syncPeers(s,uuid).includes(toSeatId)) return;
                    return s.post("profile-sync", { profileUuid: uuid,
                        skin: syncSkinOf(s), entries: part }, toSeatId, k);
                });
            });
        });
        return chain.then(function () { return { ok: true, sent: entries.length }; })
            .catch(function () { return { ok: false, error: "sync-send-failed" }; });
    }
    // A host's reference copy cannot update the member's own devices.
    function exchangeProfileSync(s,seatId) {
        var uuid=s && s.profileUuid;
        if (!s || !syncPeers(s,uuid).includes(seatId)) return Promise.resolve({ok:true,sent:0});
        var skin=syncSkinOf(s), local=localRatingsForUuid(uuid,skin);
        if (!local) return Promise.resolve({ok:true,sent:0});
        return sendProfileSync(s,seatId,uuid,syncEntriesFor(local.ratings,loadSyncMeta(uuid,skin)));
    }
    function broadcastSyncEntry(s,uuid,topicId,rating,stamp) {
        if (!s || s.veil || !uuid || !stamp) return;
        var peers=syncPeers(s,uuid);
        if (!peers.length) return;
        var entry={topicId:topicId,rating:rating==null ? null : cloneJson(rating),
            ts:stamp.ts,prevTs:stamp.prevTs,device:stamp.device};
        peers.forEach(function (id) {sendProfileSync(s,id,uuid,[entry]);});
        if (s.role==="host") claimSurface(s,s.me,uuid);
        else {
            var claimSeq=++s.surfaceSeq;
            Promise.resolve().then(async function () {
                var key=await pairwiseKey(s.pair.privateKey,directPeer(s,s.hostId));
                if (!syncPeers(s,uuid).length) return;
                // No topic, value or profile contents go to the room controller.
                await s.post("profile-sync",{profileUuid:uuid,skin:syncSkinOf(s),
                    ratingClaim:true,seq:claimSeq},s.hostId,key);
            }).catch(function () {status("Could not confirm rating device.",true);});
        }
    }
    function acceptProfileSync(s,fromSeatId,msg) {
        if (!s || !msg || !msg.profileUuid || msg.skin!==syncSkinOf(s)) return false;
        var uuid=String(msg.profileUuid),m=s.members[fromSeatId];
        if (!m || !m.admitted || m.authority !== "enrolled" ||
                m.profileUuid !== uuid || m.veil || m.consoleOnly) return false;
        if (msg.ratingClaim) {
            if (s.role!=="host" || !Number.isSafeInteger(msg.seq) || msg.seq<=(m.surfaceSeq||0)) return false;
            m.surfaceSeq=msg.seq;
            return claimSurface(s,fromSeatId,uuid);
        }
        if (!syncPeers(s,uuid).includes(fromSeatId)) return false;
        var skin=syncSkinOf(s),local=localRatingsForUuid(uuid,skin);
        if (!local) return false;
        var merged = mergeSyncEntries(local.ratings, loadSyncMeta(uuid, skin), msg.entries);
        if (merged.applied.length) applySyncedRatings(uuid, skin, merged.ratings);
        saveSyncMeta(uuid, skin, merged.meta);
        s.syncConflicts = s.syncConflicts || [];
        merged.conflicts.forEach(function (c) {
            c.profileUuid = uuid;
            var ix = s.syncConflicts.findIndex(function (x) {
                return x.topicId === c.topicId && x.profileUuid === uuid; });
            if (ix >= 0) s.syncConflicts[ix] = c; else s.syncConflicts.push(c);
        });
        if (merged.applied.length || merged.conflicts.length) {
            status("Profile sync: " + merged.applied.length + " rating" +
                (merged.applied.length === 1 ? "" : "s") + " updated from your other device" +
                (merged.conflicts.length
                    ? "; " + merged.conflicts.length + " conflict" +
                      (merged.conflicts.length === 1 ? "" : "s") + " to pick below."
                    : "."));
            if (typeof renderLive === "function") renderLive(true);
        }
        return true;
    }
    function resolveSyncConflict(topicId, takeRemote) {
        var s = ui.session;
        if (!s || !Array.isArray(s.syncConflicts)) return false;
        var ix = s.syncConflicts.findIndex(function (c) { return c.topicId === topicId; });
        if (ix < 0) return false;
        var c = s.syncConflicts[ix];
        var skin = syncSkinOf(s);
        var local = localRatingsForUuid(c.profileUuid, skin);
        if (!local) return false;
        var ratings = cloneJson(local.ratings);
        var chosen = takeRemote ? c.remote : c.local;
        if (chosen == null) delete ratings[topicId];
        else ratings[topicId] = cloneJson(chosen);
        applySyncedRatings(c.profileUuid, skin, ratings);
        var meta = loadSyncMeta(c.profileUuid, skin);
        var base = Math.max(c.localTs || 0, c.remoteTs || 0,
            (meta[topicId] && meta[topicId].ts) || 0);
        meta[topicId] = { ts: Math.max(Date.now(), base + 1), prevTs: base,
            device: syncDeviceLabel() };
        saveSyncMeta(c.profileUuid, skin, meta);
        s.syncConflicts.splice(ix, 1);
        broadcastSyncEntry(s, c.profileUuid, topicId, chosen, meta[topicId]);
        status("Sync conflict on " + topicLabel(topicId) + " resolved — " +
            (takeRemote ? "took your other device's rating." : "kept this device's rating."));
        renderLive(true);
        return true;
    }
    function syncConflictsHtml(s) {
        if (!s || !Array.isArray(s.syncConflicts) || !s.syncConflicts.length) return "";
        return '<div data-room-sync-conflicts style="border:1px solid #92400e;border-radius:8px;padding:10px;margin:8px 0">' +
            '<p class="safety-hint"><strong>Profile sync conflicts</strong> — this device and your other enrolled device both changed these ratings. Pick which stands; nothing was averaged or overwritten.</p>' +
            s.syncConflicts.map(function (c) {
                return '<p class="safety-hint">' + esc(topicLabel(c.topicId)) + ': ' +
                    '<button type="button" class="action-btn" data-room-sync-keep="' + esc(c.topicId) + '">Keep this device</button> ' +
                    '<button type="button" class="action-btn primary" data-room-sync-take="' + esc(c.topicId) + '">Take other device</button></p>';
            }).join("") + "</div>";
    }
        return {
            DEVICE_IDENTITY_KEY: DEVICE_IDENTITY_KEY, PROFILE_DEVICES_KEY: PROFILE_DEVICES_KEY,
            _deviceIdentityPromise: _deviceIdentityPromise,
            devicePubFingerprint: devicePubFingerprint, deviceIdentity: deviceIdentity,
            profileClaimText: profileClaimText, signProfileClaim: signProfileClaim,
            verifyProfileClaim: verifyProfileClaim, loadProfileDevices: loadProfileDevices,
            enrollProfileDevice: enrollProfileDevice, claimAuthority: claimAuthority,
            postJoin: postJoin, PROFILE_SYNC_KEY: PROFILE_SYNC_KEY,
            syncDeviceLabel: syncDeviceLabel, syncSkinOf: syncSkinOf, loadSyncMeta: loadSyncMeta,
            saveSyncMeta: saveSyncMeta, syncEntriesFor: syncEntriesFor,
            mergeSyncEntries: mergeSyncEntries, stampSyncTopic: stampSyncTopic,
            localProfilePidForUuid: localProfilePidForUuid,
            localRatingsForUuid: localRatingsForUuid, applySyncedRatings: applySyncedRatings,
            ratingSurface: ratingSurface, surfaceNotice: surfaceNotice, claimSurface: claimSurface,
            packMember: packMember, sharedPackRating: sharedPackRating,
            applyPackUpdate: applyPackUpdate, sendPackUpdate: sendPackUpdate, syncPeers: syncPeers,
            sendProfileSync: sendProfileSync, exchangeProfileSync: exchangeProfileSync,
            broadcastSyncEntry: broadcastSyncEntry, acceptProfileSync: acceptProfileSync,
            resolveSyncConflict: resolveSyncConflict, syncConflictsHtml: syncConflictsHtml
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_PROFILE_SYNC = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_PROFILE_SYNC = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
