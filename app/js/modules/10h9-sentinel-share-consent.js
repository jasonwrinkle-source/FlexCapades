/* ================================================================
   10h9-sentinel-share-consent.js — Session room, Phase 3 seam 2
   (Jason, 2026-12-21): opt-in rating sharing, consent ceilings,
   recipient/scope checks, host loading of shared client profiles,
   extracted verbatim from 10h-sentinel-room.js. Private is the
   default; the room distribution is only a ceiling; Veil
   overrides consent. Loaded before 10h in the bundle; required
   directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ownProfileId = deps.ownProfileId,
            cloneJson = deps.cloneJson, uniq = deps.uniq,
            isCohost = deps.isCohost,
            admissionGate = deps.admissionGate;

        /* ---------- opt-in rating sharing ----------
           Private is the default for every person in every room. The
           room's distribution is only a ceiling: "host" rooms allow a
           person to opt in to host-only sharing; "everyone" rooms also
           allow whole-group sharing. Scope is agenda topics unless the
           person explicitly chooses all-map. Veil overrides consent.
           Consent carries a per-sender sequence so a rating queued
           before a revoke cannot land after it and resurrect sharing. */
        var PROFILE_DETAIL_FIELDS = ["about", "basics", "labels", "ageLocation", "terms", "contact"];
        function sanitizeProfileDetails(raw, fields) {
            raw = raw && typeof raw === "object" ? raw : {};
            fields = Array.isArray(fields) ? fields : [];
            var out = {}, str = function (v, n) { return String(v || "").trim().slice(0, n); };
            var arr = function (v) { return (Array.isArray(v) ? v : []).map(function (x) { return str(x, 60); }).filter(Boolean).slice(0, 12); };
            if (fields.indexOf("about") >= 0 && str(raw.about, 1000)) out.about = str(raw.about, 1000);
            if (fields.indexOf("basics") >= 0) {
                var b = { gender: arr(raw.gender), pronouns: str(raw.pronouns, 60),
                    orientation: arr(raw.orientation), role: arr(raw.role) };
                if (b.gender.length || b.pronouns || b.orientation.length || b.role.length) out.basics = b;
            }
            if (fields.indexOf("labels") >= 0 && arr(raw.labels).length) out.labels = arr(raw.labels);
            if (fields.indexOf("ageLocation") >= 0 && (str(raw.age, 10) || str(raw.location, 120)))
                out.ageLocation = { age: str(raw.age, 10), location: str(raw.location, 120) };
            if (fields.indexOf("terms") >= 0 && str(raw.terms, 400)) out.terms = str(raw.terms, 400);
            if (fields.indexOf("contact") >= 0 && raw.contact && typeof raw.contact === "object") {
                var c = {}; Object.keys(raw.contact).slice(0, 12).forEach(function (k) {
                    if (/^[A-Za-z0-9_-]{1,40}$/.test(k) && typeof raw.contact[k] === "string")
                        c[k] = str(raw.contact[k], 200);
                });
                if (Object.keys(c).length) out.contact = c;
            }
            return out;
        }
        function ownProfileDetails(consent) {
            var pid = typeof ownProfileId === "function" ? ownProfileId() : null;
            var store = typeof window !== "undefined" ? window.FlexcapadesStore : null;
            if (!pid || !store || typeof store.getProfileDetails !== "function") return {};
            try { return sanitizeProfileDetails(store.getProfileDetails(pid), consent.detailFields); }
            catch (e) { return {}; }
        }
        function ownJoinAvatar(s, consent) {
            consent = normalizeShareConsent(consent, s && s.info);
            if (consent.veiled || consent.audience === "private" || (s && s.veil)) return null;
            var pid = typeof ownProfileId === "function" ? ownProfileId() : null;
            var store = typeof window !== "undefined" ? window.FlexcapadesStore : null;
            if (!pid || !store || typeof store.getProfileAvatar !== "function") return null;
            try {
                var raw = store.getProfileAvatar(pid, roomSkin(s));
                var api = typeof window !== "undefined" && window.SX && window.SX.sxAvatarStage;
                return api && api.sanitizeJoinAvatar ? api.sanitizeJoinAvatar(raw) : null;
            } catch (e) { return null; }
        }
        function defaultShareConsent() {
            return { audience: "private", scope: "agenda", veiled: false, seq: 0, detailFields: [] };
        }
        /* Client profile relayed to host by default (Jason,
           2026-12-19): joining relays the client's profile to the
           host within the allowed sharing extent — host audience
           (never group by default), agenda-topic scope, no profile
           detail fields unless the person ticks them — and the host
           interface loads it automatically. The join screen says so
           plainly, with Private and Veil choices right there, and
           sharing controls revoke any time. */
        function defaultJoinShareConsent(info, hostId, opts) {
            opts = opts || {};
            if (opts.veiled || opts.privateChoice) {
                return normalizeShareConsent({ audience: "private",
                    scope: "agenda", veiled: !!opts.veiled, seq: 1 }, info);
            }
            /* Whole-group sharing default on (Jason, 2026-12-22):
               joining shares with the whole group, agenda scope;
               Private/Veil choices above still withhold. */
            var consent = normalizeShareConsent({ audience: "group",
                scope: "agenda", veiled: false, seq: 1, detailFields: [] }, info);
            if (hostId) consent.hostId = hostId;
            return consent;
        }
        function roomShareCeiling(info) {
            if (info && info.sharing && info.sharing.maxAudience === "group") return "group";
            if (info && info.sharing && info.sharing.maxAudience === "host") return "host";
            return info && info.distribution === "everyone" ? "group" : "host";
        }
        function normalizeShareConsent(raw, info) {
            raw = raw && typeof raw === "object" ? raw : {};
            var audience = ["private", "host", "group"].indexOf(raw.audience) >= 0
                ? raw.audience : "private";
            if (audience === "group" && roomShareCeiling(info) !== "group") audience = "host";
            var veiled = !!raw.veiled;
            if (veiled) audience = "private";
            var seq = Number(raw.seq);
            var out = {
                audience: audience,
                scope: raw.scope === "all" ? "all" : "agenda",
                veiled: veiled,
                seq: Number.isFinite(seq) && seq > 0 ? Math.floor(seq) : 0
            };
            // Host-only consent names the host it was given to. A
            // successor host inherits the room, never that consent:
            // payloads addressed to the departed host fail closed.
            if (typeof raw.hostId === "string" && raw.hostId) out.hostId = raw.hostId.slice(0, 80);
            out.detailFields = (Array.isArray(raw.detailFields) ? raw.detailFields : [])
                .filter(function (f) { return PROFILE_DETAIL_FIELDS.indexOf(f) >= 0; });
            if (veiled || audience === "private") out.detailFields = [];
            /* Co-hosts receive shared profile/ratings ONLY on
               explicit opt-in (Jason, 2026-12-21): host is the
               default audience with opt-out; co-hosts are less
               tied to the organization, so never by default. */
            out.cohostOptIn = !veiled && audience !== "private" &&
                raw.cohostOptIn === true;
            /* Life-group reversal (Jason, 2026-12-21): once a
               breakout becomes a life group, profiles are shared
               by default with the co-host and subgroup members.
               Opt-out/revocation preserved; Veiled never. */
            out.lifegroupShare = !veiled && audience !== "private" &&
                raw.lifegroupShare === true;
            return out;
        }
        function agendaTopicIds(s) {
            var ids = [];
            if (s && s.agenda && Array.isArray(s.agenda.topicIds)) ids = ids.concat(s.agenda.topicIds);
            if (s && Array.isArray(s.questions)) {
                ids = ids.concat(s.questions.map(function (q) { return q && q.id; }));
            }
            // An outside-agenda topic the host Allowed joins the agenda
            // on the host phone; if a guest's copy has not caught up,
            // the confirmed focus is still a room topic for agenda scope.
            if (s && s.focus && s.focus.topicId) ids.push(s.focus.topicId);
            return uniq(ids);
        }
        function shareScopeAllows(s, consent, topicId) {
            if (!topicId) return false;
            consent = normalizeShareConsent(consent, s && s.info);
            return consent.scope === "all" || agendaTopicIds(s).indexOf(topicId) >= 0;
        }
        function shareRecipientAllows(s, senderId, consent) {
            if (!s || !senderId) return false;
            consent = normalizeShareConsent(consent, s.info);
            if (consent.veiled || consent.audience === "private") return false;
            if (senderId === s.me) return true;
            var sender = s.members && s.members[senderId];
            var senderAdmitted = senderId === s.hostId || !!(sender && sender.admitted);
            if (!senderAdmitted) return false;
            if (consent.audience === "host") {
                if (s.role !== "host") {
                    if (consent.cohostOptIn === true && isCohost(s))
                        return true;
                    if (consent.lifegroupShare === true &&
                            s.breakout && breakoutActive(s)) {
                        var mine = ownBreakoutGroup(s);
                        return !!(mine && mine.memberIds &&
                            mine.memberIds.indexOf(senderId) >= 0);
                    }
                    return false;
                }
                if (consent.hostId) return consent.hostId === s.me;
                // Legacy consent named no host; after a succession it
                // cannot be assumed to mean the new host.
                return !(s.info && Number(s.info.hostEpoch) > 0);
            }
            if (consent.audience === "group") return s.role === "host" || !!s.admitted;
            return false;
        }
        function shareAllowsTopic(s, senderId, consent, topicId) {
            return shareRecipientAllows(s, senderId, consent) &&
                shareScopeAllows(s, consent, topicId);
        }
        function clearSharedMember(m) {
            if (!m) return;
            m.ratings = {};
            m.done = {};
            m.profile = null;
            m.details = null;
            m.avatars = null; m.avatar = null; m.photo = null;
            m.photos = null; m.avatarVanilla = null;
            m.avatarVanillaSafe = false;
        }
        /* Host interface auto-load (Jason, 2026-12-19): a client
           profile relayed within its sharing extent loads into the
           host interface automatically — profile tabs / Stager —
           without activating it or taking over the host seat. Same
           profile UUID dedupes to the already-loaded copy. Revoke
           clears the room-loaded copy's ratings/details. */
        function hostLoadClientProfile(s, memberId) {
            if (!s || s.role !== "host" || memberId === s.me) return null;
            var m = s.members && s.members[memberId];
            if (!m || !m.profile || m.veil || m.consoleOnly) return null;
            // A temporary visitor is never imported into the host's profile library.
            if (s.members[memberId] && admissionGate(s,memberId,false).guest) return null;
            var consent = normalizeShareConsent(m.share, s.info);
            if (consent.veiled || consent.audience === "private") return null;
            if (!shareRecipientAllows(s, memberId, consent)) return null;
            var api = typeof window !== "undefined" ? window.Sexcapades2xProfiles : null;
            if (!api || typeof api.importData !== "function") return null;
            var uuid = m.profileUuid || (m.profile && m.profile.uuid) || null;
            var loadedId = m.loadedProfileId ||
                (uuid ? "room-" + String(uuid).slice(0, 13) : "room-" + memberId);
            var details = sanitizeProfileDetails(m.details, consent.detailFields);
            var data = {
                app: "capades", version: 16,
                profileName: (m.profile && m.profile.fullName) || m.name,
                skin: (s.info && s.info.skin) ||
                    (typeof window !== "undefined" && window.SX &&
                     window.SX.SX_ACTIVE_SKIN) || undefined,
                identity: uuid ? { id: uuid,
                    defaultName: (m.profile && m.profile.fullName) || m.name } : undefined,
                profileUuid: uuid || undefined,
                ratings: cloneJson(m.profile.ratings || {})
            };
            if (details.about) data.aboutMe = details.about;
            if (details.basics) {
                data.gender = details.basics.gender;
                data.pronouns = details.basics.pronouns;
                data.orientation = details.basics.orientation;
                data.role = details.basics.role;
            }
            if (details.labels) data.labels = details.labels;
            if (details.ageLocation) {
                data.age = details.ageLocation.age;
                data.location = details.ageLocation.location;
            }
            if (details.terms) data.terms = details.terms;
            if (details.contact) data.contact = details.contact;
            m.loadedProfileId = loadedId;
            m.roomLoadedProfile = true;
            try {
                var result = api.importData(loadedId, data,
                    { autoSelect: false, rememberRestore: true });
                if (result && typeof result.then === "function") {
                    result.then(function (id) {
                        if (typeof id === "string" && id) m.loadedProfileId = id;
                    }).catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:706", e); });
                } else if (typeof result === "string" && result) {
                    m.loadedProfileId = result;
                }
            } catch (e) { /* room copy still held in member profile */ }
            return m.loadedProfileId;
        }
        function hostClearLoadedClientProfile(s, memberId) {
            if (!s || s.role !== "host") return;
            var m = s.members && s.members[memberId];
            if (!m || !m.roomLoadedProfile || !m.loadedProfileId) return;
            var api = typeof window !== "undefined" ? window.Sexcapades2xProfiles : null;
            if (!api || typeof api.importData !== "function") return;
            try {
                api.importData(m.loadedProfileId, {
                    app: "capades", version: 16,
                    profileName: m.name, ratings: {}
                }, { autoSelect: false, rememberRestore: true });
            } catch (e) { /* shared room copy already cleared */ }
        }
        function shareConsentLabel(consent) {
            consent = normalizeShareConsent(consent, null);
            if (consent.veiled) return "Veiled — private";
            if (consent.audience === "private") return "private";
            return "sharing with " + (consent.audience === "group" ? "the group"
                : "the host & facilitator" + (consent.cohostOptIn ? " + co-hosts (opted in)" : "")) +
                " · " + (consent.scope === "all" ? "all-map" : "agenda topics") +
                (consent.detailFields.length ? " · profile: " + consent.detailFields.join(", ") : "");
        }

        return {
            PROFILE_DETAIL_FIELDS: PROFILE_DETAIL_FIELDS,
            sanitizeProfileDetails: sanitizeProfileDetails,
            ownProfileDetails: ownProfileDetails,
            ownJoinAvatar: ownJoinAvatar,
            defaultShareConsent: defaultShareConsent,
            defaultJoinShareConsent: defaultJoinShareConsent,
            roomShareCeiling: roomShareCeiling,
            normalizeShareConsent: normalizeShareConsent,
            agendaTopicIds: agendaTopicIds,
            shareScopeAllows: shareScopeAllows,
            shareRecipientAllows: shareRecipientAllows,
            shareAllowsTopic: shareAllowsTopic,
            clearSharedMember: clearSharedMember,
            hostLoadClientProfile: hostLoadClientProfile,
            hostClearLoadedClientProfile: hostClearLoadedClientProfile,
            shareConsentLabel: shareConsentLabel
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_SHARE_CONSENT = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_SHARE_CONSENT = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
