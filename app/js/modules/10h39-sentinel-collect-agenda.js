/* ================================================================
   10h39-sentinel-collect-agenda.js — Session room, Phase 3 seam
   (Flank labels + agenda collection, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var CARRY_MODES = deps.CARRY_MODES;
        var capturePromptContext = deps.capturePromptContext;
        var carryLabels = deps.carryLabels;
        var currentCarry = deps.currentCarry;
        var currentFacilitatorMode = deps.currentFacilitatorMode;
        var currentScribeForm = deps.currentScribeForm;
        var defaultPreregBridge = deps.defaultPreregBridge;
        var loadPreregisteredForRoom = deps.loadPreregisteredForRoom;
        var namedTopicsInStep = deps.namedTopicsInStep;
        var normalizeAgenda = deps.normalizeAgenda;
        var normalizeFacilitatorMode = deps.normalizeFacilitatorMode;
        var ownProfileIdentity = deps.ownProfileIdentity;
        var parseGuideSteps = deps.parseGuideSteps;
        var preregisteredContributedTopics = deps.preregisteredContributedTopics;
        var proposedTopicRecord = deps.proposedTopicRecord;
        var publicExpectedGroup = deps.publicExpectedGroup;
        var renderLive = deps.renderLive;
        var roomSkin = deps.roomSkin;
        var sessionZeroDiscussionText = deps.sessionZeroDiscussionText;
        var setterEnabled = deps.setterEnabled;
        var status = deps.status;
        var ui = deps.ui;
        var uniq = deps.uniq;

    /* ---------- flank labels (map's own terms) ---------- */
    function flankLabels() {
        var isSex = false;
        try {
            if (window.SX && typeof window.SX.sxActiveSkinIsSex === "function") isSex = !!window.SX.sxActiveSkinIsSex();
            else if (/^sex\./.test(window.location.hostname)) isSex = true;
        } catch (e) { /* default to stance terms */ }
        return isSex ? ["Give", "Receive"] : ["Advocacy", "Receptivity"];
    }

    /* ---------- agenda collection from Setter / Scribe ---------- */
    function topicCatalog() {
        if (typeof ui !== "undefined" && ui && ui.topicCatalogOverride) return ui.topicCatalogOverride;
        try {
            if (window.SX && typeof window.SX.sxMapTalkTopics === "function") {
                var mt = window.SX.sxMapTalkTopics() || [];
                if (mt.length) return mt;
            }
        } catch (e) { /* fall through to core catalog */ }
        /* Agenda root cause (Jason, 2026-12-21, 4th/5th debug):
           sxMapTalkTopics reads the loaded skin's node registry
           and returns [] before/without that registry, so
           collectAgenda's default-session top-up had an empty
           pool and the agenda silently stayed null. The core
           skin catalog is the same topic set; use it whenever
           the map-talk catalog is empty or absent. */
        try {
            var core = window.SX && window.SX.SX_SKIN_TOPICS;
            if (Array.isArray(core) && core.length) {
                return core.filter(function (t) { return t && t.id; })
                    .map(function (t) {
                        return { id: t.id,
                            label: t.label || t.name || t.id,
                            branch: t.branch || "" };
                    });
            }
        } catch (e) { /* catalog unavailable */ }
        return [];
    }
    function topicLabel(topicId) {
        var foreign = foreignTopicRecord(topicId);
        if (foreign) return (foreign.topic.name || topicId) +
            " (" + homeMapAddress(foreign.skin) + ")";
        var local = proposedTopicRecord(topicId);
        if (local) return local.name;
        var hit = topicCatalog().filter(function (t) { return t.id === topicId; })[0];
        if (hit) return hit.label || topicId;
        try {
            if (window.SX && typeof window.SX.sxCanonicalTopicInfo === "function") {
                var info = window.SX.sxCanonicalTopicInfo(topicId);
                if (info) return info.label || topicId;
            }
        } catch (e) { /* label falls back to ID */ }
        return topicId;
    }
    function isMapTopic(topicId) {
        if (!topicId) return false;
        if (proposedTopicRecord(topicId)) return true;
        if (topicCatalog().some(function (t) { return t.id === topicId; })) return true;
        if (foreignTopicRecord(topicId)) return true;
        var s0 = ui.session;
        if (s0 && s0.questions.some(function (q) {
            return q.id === topicId && q.skin && q.skin !== roomSkin(s0) &&
                wanderingAllowed(roomSkin(s0), q.skin);
        })) return true;
        try {
            return !!(window.SX && typeof window.SX.sxCanonicalTopicInfo === "function" &&
                window.SX.sxCanonicalTopicInfo(topicId));
        } catch (e) { return false; }
    }
    /* Foreign-widget wandering (Jason, 2026-12-19): the room
       may surface a topic from another map; phones fetch that
       map's data, render its placard labelled with its home
       map address, and ratings land in the rater's HOME-map
       profile partition (same UUID, separate record). Vanilla
       law, hard direction: a vanilla room NEVER surfaces a Sex
       topic — refused at the server, and refused again here
       as defense in depth. Sex room may surface vanilla;
       vanilla-to-vanilla allowed. */
    function wanderingAllowed(roomSkinId, topicSkinId) {
        if (!topicSkinId || !/^[a-z]+capades$/.test(topicSkinId)) return false;
        // Responsacapades extra protection: its topics never wander
        // into another skin's room. A Responsacapades room itself
        // shares only under the ordinary explicit room consent.
        if (topicSkinId === "responsacapades" && roomSkinId !== "responsacapades") return false;
        if (topicSkinId === "sexcapades") return roomSkinId === "sexcapades";
        return true;
    }
    function homeMapAddress(skinId) {
        if (!skinId) return "";
        var prefix = skinId.replace(/capades$/, "");
        return prefix + ".capades.io";
    }
    var foreignSkinCache = {};
    function fetchForeignTopic(skinId, topicId) {
        if (!wanderingAllowed(roomSkin(ui.session), skinId)) {
            return Promise.resolve(null);
        }
        if (!foreignSkinCache[skinId]) {
            var urls = ["/hosted/data/skins/" + skinId + ".json",
                "https://flex.capades.io/hosted/data/skins/" + skinId + ".json"];
            foreignSkinCache[skinId] = urls.reduce(function (chain, url) {
                return chain.catch(function () {
                    return fetch(url).then(function (r) {
                        if (!r.ok) throw new Error("skin fetch " + r.status);
                        return r.json();
                    });
                });
            }, Promise.reject(new Error("start"))).catch(function () { return null; });
        }
        return foreignSkinCache[skinId].then(function (data) {
            if (!data) return null;
            var found = null;
            (function walk(cat) {
                if (!cat || found) return;
                ["parentTopics", "topics"].forEach(function (k) {
                    (cat[k] || []).forEach(function (tp) {
                        if (tp && tp.id === topicId) found = tp;
                    });
                });
                (cat.subcategories || []).forEach(walk);
            })({ subcategories: data.categories || [] });
            return found ? { skin: skinId, topic: found } : null;
        });
    }
    function ensureForeignTopic(skinId, topicId) {
        ui.foreignTopics = ui.foreignTopics || {};
        var key = skinId + "/" + topicId;
        if (ui.foreignTopics[key]) return Promise.resolve(ui.foreignTopics[key]);
        return fetchForeignTopic(skinId, topicId).then(function (rec) {
            if (rec) {
                ui.foreignTopics[key] = rec;
                var s = ui.session;
                if (s) {
                    s.questions.forEach(function (q) {
                        if (q.id === topicId && q.skin === skinId) q.label = rec.topic.name || q.label;
                    });
                    if (s.agenda) s.agenda.topics.forEach(function (tp) {
                        if (tp.id === topicId && tp.skin === skinId) tp.label = rec.topic.name || tp.label;
                    });
                }
                renderLive(true);
            }
            return rec;
        });
    }
    function homeProfilePid(skinId) {
        var identity = ownProfileIdentity();
        if (!identity.recording || !identity.uuid) return null;
        if (!skinId || skinId === roomSkin(ui.session)) return identity.pid;
        try {
            var store = window.FlexcapadesStore;
            var existing = store && store.findProfileByUuid
                ? store.findProfileByUuid(identity.uuid, { skin: skinId }) : null;
            if (existing) return existing;
            var ident = store && store.getProfileIdentity
                ? store.getProfileIdentity(identity.pid) : null;
            if (ident && store.createIdentityProfile) {
                return store.createIdentityProfile(ident,
                    { skin: skinId, select: false });
            }
        } catch (e) { /* fail plainly below */ }
        return null;
    }
    function foreignTopicRecord(topicId) {
        var s = ui.session;
        var q = s && s.questions.filter(function (x) { return x.id === topicId; })[0];
        var skinId = (s && s.focus && s.focus.topicId === topicId && s.focus.skin)
            || (q && q.skin) || null;
        if (!skinId || skinId === roomSkin(s)) return null;
        return (ui.foreignTopics || {})[skinId + "/" + topicId] || null;
    }

    function collectAgenda() {
        var catalog = topicCatalog();
        var skin = (window.SX && window.SX.SX_ACTIVE_SKIN) || null;
        var encounter = null, scribe = null, play = null;
        try {
            if (window.SX && typeof window.SX.sxSetterEncounterPlan === "function") encounter = window.SX.sxSetterEncounterPlan();
        } catch (e) { encounter = null; }
        try {
            if (window.SX && typeof window.SX.sxScribeStewardContext === "function") scribe = window.SX.sxScribeStewardContext();
        } catch (e) { scribe = null; }
        try {
            if (window.SX && typeof window.SX.sxGetGuidePlayState === "function") play = window.SX.sxGetGuidePlayState();
        } catch (e) { play = null; }
        var guideEl = typeof document !== "undefined" && document.getElementById("setterPlayGuideText");
        var guideText = guideEl ? String(guideEl.value || "") : "";
        // Setter material also lives in negotiationPanel dataset
        // (Sex/activity + map-talk outline store the prompt there,
        // not in the BYOK guide textarea). Recognize it as carried
        // without embedding the whole prompt (it carries the full
        // map appendix; the room prompt adds its own).
        var setterPanel = typeof document !== "undefined" && document.getElementById("negotiationPanel");
        var setterPromptText = setterPanel && setterPanel.dataset
            ? String(setterPanel.dataset.copy || setterPanel.dataset.playGuide || "") : "";
        var setterPromptBuilt = !!setterPromptText.trim();
        // Pre-1705 state: guide/story were built before encounter
        // plan/context storage existed. The built texts themselves
        // are the material — recover from them, never force rebuild.
        var scribePromptEl = typeof document !== "undefined" && document.getElementById("scenePromptText");
        var scribePromptText = scribePromptEl ? String(scribePromptEl.value || "") : "";
        if (!scribePromptText.trim() && window.SX && typeof window.SX.sxCurrentScribePromptText === "function") {
            try { scribePromptText = String(window.SX.sxCurrentScribePromptText() || ""); } catch (e) { scribePromptText = ""; }
        }
        var scribeFormEl = typeof document !== "undefined" && document.querySelector
            ? document.querySelector('input[name="scribeForm"]:checked') : null;
        var recoveredScribeForm = scribeFormEl ? String(scribeFormEl.value || "") : "";
        var guideSteps = guideText.trim() ? parseGuideSteps(guideText) : [];
        var mt = window.SX && window.SX.sxMapTalkContext;
        var steps = [], sourceParts = [], topicIds = [], operation = "";
        var revision = play && play.revision != null ? play.revision : null;
        // One-flush accumulation: every present stage contributes.
        // Only timing has precedence (one clock); topics, cast, form,
        // brief, guide text, and illustration accumulate host-locally.
        // The agenda object itself stays lean for guests/server.
        var candidates = [], stages = [];
        var castIds = [], materialIds = [], form = "", delivery = "", length = "", lengthUnit = "",
            detail = "", brief = "", illustration = "", presentation = "", explicitness = null;
        try {
            var presEl = document.querySelector('input[name="scribePresentation"]:checked');
            if (presEl) presentation = String(presEl.value || "");
            var expEl = document.getElementById("scribeExplicitness");
            if (expEl) explicitness = Math.min(5, Math.max(1, Number(expEl.value) || 4));
        } catch (e) { /* controls absent in this state */ }
        var setterOff = !setterEnabled();
        var carry = currentCarry();
        var zeroText = setterOff || carry === "plan" ? "" :
            String((setterPanel && setterPanel.dataset && setterPanel.dataset.negotiationGuide) || "").trim();
        var setterGuideText = setterOff || carry === "zero" ? "" : guideText.trim();
        if (setterOff) { guideSteps = []; setterPromptBuilt = false; setterPromptText = ""; encounter = null; }
        var scribeExplicitOff = (window.SX && window.SX.__sxScribeFormChoice === "off") ||
            (scribe && scribe.form === "off");
        var scribeScopeText = scribeExplicitOff
            ? "" : (scribe ? String(scribe.guideText || "").trim() : "");
        var playUsed = !!(play && Array.isArray(play.steps) && play.steps.length);
        var guideUsed = !playUsed && guideSteps.length > 0;
        if (playUsed) {
            steps = play.steps; sourceParts.push("Session timed plan");
            candidates.push({ label: "Session timed plan", used: true });
            stages.push({ stage: "Session", status: "timing carried", detail: steps.length + " timed steps" });
        } else if (play && Array.isArray(play.steps) && play.steps.length) {
            candidates.push({ label: "Session timed plan", used: false });
        }
        if (guideSteps.length || setterGuideText || setterPromptBuilt) {
            candidates.push({ label: "Setter timed plan", used: guideUsed || !!setterGuideText || setterPromptBuilt });
            stages.push({ stage: "Setter", status: guideUsed ? "guide + timing carried" : "guide carried", detail: guideSteps.length ? guideSteps.length + " steps" : setterGuideText ? "guide text" : "locally built Setter prompt" });
            if (guideUsed) { steps = guideSteps; sourceParts.push("Setter timed plan"); }
            else if (setterPromptBuilt && !setterGuideText) sourceParts.push("Setter plan");
        }
        var encounterPresent = !!(encounter && Array.isArray(encounter.topicIds) && encounter.topicIds.length);
        if (encounterPresent) {
            candidates.push({ label: "Setter encounter topics", used: true });
            topicIds = uniq(topicIds.concat(encounter.topicIds));
            operation = encounter.operation || operation;
            sourceParts.push("Setter encounter topics");
            castIds = uniq(castIds.concat(encounter.ids || []));
            materialIds = uniq(materialIds.concat(encounter.materialIds || []));
            form = "setter-discussion";
            if (!stages.some(function (st) { return st.stage === "Scene Setter"; })) {
                stages.push({ stage: "Setter", status: "encounter carried", detail: encounter.topicIds.length + " topics" });
            }
        }
        var scribeOff = scribeExplicitOff;
        var scribePresent = !scribeOff && !!(scribe && Array.isArray(scribe.topicIds) && scribe.topicIds.length);
        if (scribePresent) {
            candidates.push({ label: "Scribe scope", used: true });
            topicIds = uniq(topicIds.concat(scribe.topicIds));
            if (!operation || (operation === "exploration" && scribe.operation && scribe.operation !== "exploration")) operation = scribe.operation || operation;
            else if (scribe.operation && scribe.operation !== operation && scribe.operation !== "exploration") {
                stages.push({ stage: "Operation note", status: "both carried", detail: "Setter " + operation + "; Scribe " + scribe.operation + " — guide sequence wins, Scribe form still rides" });
            }
            sourceParts.push("Scribe scope");
            castIds = uniq(castIds.concat(scribe.castIds || []));
            // Scribe form is the conducting form even when Setter
            // supplied the guide/topics: that is the accumulation.
            form = scribe.form === "story" ? "story" : "discussion";
            delivery = scribe.delivery || "";
            length = scribe.length || ""; lengthUnit = scribe.lengthUnit || "";
            detail = scribe.detail || ""; brief = scribe.brief || "";
            illustration = scribe.illustration || "";
            if (!steps.length && scribe.guideText) steps = parseGuideSteps(scribe.guideText);
            stages.push({ stage: "Scribe", status: "details carried", detail: form + (delivery ? "/" + delivery : "") + ", " + scribe.topicIds.length + " topics" + (brief ? ", brief" : "") + (illustration ? ", illustration" : "") + (scribe.promptText ? ", locally built prompt" : "") });
        }
        var mtPresent = !!(mt && Array.isArray(mt.topicIds) && mt.topicIds.length);
        if (mtPresent) {
            candidates.push({ label: "Map talk selection", used: true });
            // Whole-map default selection (390 topics on Sex) is a
            // talk scope, not a room agenda: carry doorway topics
            // only when nothing narrower was collected. The full
            // map still rides in the facilitator prompt appendix.
            var mtTopics = mt.topicIds;
            if (mtTopics.length > 24 && !topicIds.length) {
                var ladderIds = [];
                try {
                    var ladder = window.SX && typeof window.SX.SX_GUIDED_LADDER === "function"
                        ? window.SX.SX_GUIDED_LADDER() : null;
                    if (ladder && ladder.phases && ladder.phases[0]) ladderIds = ladder.phases[0].ids || [];
                } catch (e) { ladderIds = []; }
                var mtSet = {};
                mtTopics.forEach(function (tid) { mtSet[tid] = true; });
                var doorway = ladderIds.filter(function (tid) { return mtSet[tid]; }).slice(0, 12);
                mtTopics = doorway.length ? doorway : mtTopics.slice(0, 12);
            } else if (mtTopics.length > 24) {
                mtTopics = [];
            }
            topicIds = uniq(topicIds.concat(mtTopics));
            if (!operation) operation = mt.operation || "";
            sourceParts.push("Map talk selection");
            // Archetype voices are material, never cast/participants.
            materialIds = uniq(materialIds.concat(mt.archetypeIds || []));
            if (!scribePresent) form = mt.kind === "play" ? "setter-play" : "map-talk";
            if (!steps.length && mt.outline) steps = parseGuideSteps(mt.outline);
            stages.push({ stage: "Map talk", status: "selection carried", detail: mt.topicIds.length + " topics" });
        }
        if (!form && (playUsed || guideUsed)) {
            var genre = window.SX && window.SX.SX_SETTER && window.SX.SX_SETTER.genre;
            form = genre === "moderation" ? "setter-discussion" : "setter-play";
        }
        // Preregistered group (Stager, before planning):
        // expected profiles are available to Setter/Scribe
        // planning, and group-shared, Veil-allowed rated topics
        // from host-local profiles contribute to topic selection
        // (marked host-local; private/Veiled excluded). Capped
        // doorway addition so a large map cannot flood the agenda.
        var shellCode = ui.session && ui.session.role === "host" ? ui.session.code : null;
        var preregistered = loadPreregisteredForRoom(shellCode);
        var contributed = preregisteredContributedTopics(preregistered, defaultPreregBridge());
        var expectedOnly = preregistered.filter(function (e) { return !e.localOnly; });
        if (expectedOnly.length) {
            candidates.push({ label: "Preregistered group", used: true });
            stages.push({ stage: "Stager preregistration", status: "expected group carried",
                detail: expectedOnly.length + " expected, " + contributed.length + " contributed topics" });
            sourceParts.push("Preregistered group");
        } else if (contributed.length) {
            candidates.push({ label: "Stager profiles", used: true });
            stages.push({ stage: "Stager profiles", status: "contributed topics carried",
                detail: contributed.length + " contributed topics from listed profiles" });
            sourceParts.push("Stager profiles");
        }
        // Group-shared contributors join the cast so their
        // confirmed ratings render with the recorded voices,
        // not only their contributed topic names.
        preregistered.forEach(function (e) {
            if (e.sharingScope === "group" && e.profileLocalId) {
                castIds = uniq(castIds.concat([e.profileLocalId]));
            }
        });
        if (contributed.length) {
            var fresh = contributed.filter(function (c) { return topicIds.indexOf(c.topicId) < 0; })
                .slice(0, 12);
            topicIds = uniq(topicIds.concat(fresh.map(function (c) { return c.topicId; })));
            if (!form) form = "discussion";
        }
        // Recovered-state synthesis: built Setter guide and/or
        // Scribe prompt present, but no topics/steps collected
        // (state built before plan/context storage). Synthesize a
        // doorway agenda from the guided ladder / catalog so Open
        // plan works; guide + story texts ride in guideParts below.
        var recoveredBuiltMaterial = !topicIds.length && !steps.length &&
            (setterPromptBuilt || setterGuideText || scribePromptText.trim());
        if (recoveredBuiltMaterial) {
            var catalogIds = (catalog || []).map(function (t) { return t && t.id; }).filter(Boolean);
            var ladderDoorway = [];
            try {
                var recLadder = window.SX && typeof window.SX.SX_GUIDED_LADDER === "function"
                    ? window.SX.SX_GUIDED_LADDER() : null;
                if (recLadder && recLadder.phases && recLadder.phases[0]) ladderDoorway = recLadder.phases[0].ids || [];
            } catch (e) { ladderDoorway = []; }
            var catalogSet = {};
            catalogIds.forEach(function (tid) { catalogSet[tid] = true; });
            topicIds = ladderDoorway.filter(function (tid) { return catalogSet[tid]; }).slice(0, 12);
            if (!topicIds.length) topicIds = catalogIds.slice(0, 12);
            if (topicIds.length) {
                if (!form) form = scribePromptText.trim()
                    ? (recoveredScribeForm === "story" ? "story" : "discussion")
                    : "setter-play";
                if (setterPromptBuilt && sourceParts.indexOf("Setter plan") < 0) sourceParts.push("Setter plan");
                if (scribePromptText.trim() && !scribePresent) {
                    sourceParts.push("Scribe scope");
                    candidates.push({ label: "Scribe scope", used: true });
                    stages.push({ stage: "Scribe", status: "built prompt recovered", detail: form + " prompt built locally" });
                }
                stages.push({ stage: "Recovered built material", status: "agenda synthesized", detail: topicIds.length + " doorway topics" });
            }
        }
        // Default session population (Jason, 2026-12-21): a room
        // opened by default must not collapse to "1 of 1". When no
        // timed guide governs the session, no specific topics were
        // explicitly picked, and this is not a Scribe story scope,
        // top the agenda up to a 30-minute session of topics
        // (minutes default 30; ~2.5 minutes of talk per topic, so
        // 12 topics — the house doorway size). Collected topics
        // keep their places first; the rest arrive in guided-
        // ladder order (first/core/deeper/full), then catalog
        // order. An explicit pick or a timed plan is never padded.
        var explicitScopeIds = [];
        try {
            if (window.SX && typeof window.SX.sxScribeScopeIds === "function") {
                explicitScopeIds = window.SX.sxScribeScopeIds() || [];
            }
        } catch (e) { explicitScopeIds = []; }
        /* Explicitly picked scope topics ARE the agenda even
           when no Scribe context was built from them yet;
           previously they only blocked the default top-up and
           collectAgenda returned null (proven 2026-12-21). */
        if (!topicIds.length && explicitScopeIds.length) {
            var scopeCatalog = {};
            (catalog || []).forEach(function (t) {
                if (t && t.id) scopeCatalog[t.id] = true;
            });
            var scoped = explicitScopeIds.filter(function (tid) {
                return scopeCatalog[tid];
            });
            if (scoped.length) {
                topicIds = uniq(scoped);
                if (!form) form = "discussion";
                sourceParts.push("Picked topics");
                candidates.push({ label: "Picked topics",
                    used: true });
                stages.push({ stage: "Picked topics",
                    status: "carried",
                    detail: topicIds.length + " topics" });
            }
        }
        /* Step-carried topics count before deciding to top up:
           a timed guide whose steps name topics is a real
           agenda, not an empty one to pad. */
        topicIds = uniq(topicIds.concat((steps || []).reduce(
            function (a, st) { return a.concat(st.topicIds || []); }, [])));
        var sessionMinutes = lengthUnit === "minutes" && Number(length) > 0
            ? Number(length) : 30;
        var sessionTarget = Math.max(4, Math.min(24,
            Math.round(sessionMinutes / 2.5)));
        /* Agenda 0 again (Jason, 2026-12-21, room FK96W7 vs
           23-topic X97W2J): the old guard let three states
           return null with an empty agenda — timed steps
           carrying no topics, a story form with no topics,
           and explicit scope IDs that filtered out against
           the catalog. An explicit pick or timed plan with
           topics is never padded; an EMPTY agenda always
           tops up from the catalog doorway pool. */
        var explicitPickHeld = explicitScopeIds.length >= 2 &&
            topicIds.length >= 2;
        var storyHeld = form === "story" && topicIds.length > 0;
        var timedHeld = steps.length > 0 && topicIds.length > 0;
        if (!explicitPickHeld && !storyHeld && !timedHeld &&
            topicIds.length < sessionTarget) {
            var catalogIdSet = {};
            (catalog || []).forEach(function (t) {
                if (t && t.id) catalogIdSet[t.id] = true;
            });
            var mtIdSet = {};
            ((mt && mt.topicIds) || []).forEach(function (tid) {
                mtIdSet[tid] = true;
            });
            var ladderOrder = [];
            try {
                var guided = window.SX &&
                    typeof window.SX.SX_GUIDED_LADDER === "function"
                    ? window.SX.SX_GUIDED_LADDER() : null;
                ((guided && guided.phases) || []).forEach(function (ph) {
                    ladderOrder = ladderOrder.concat(ph.ids || []);
                });
            } catch (e) { ladderOrder = []; }
            var pool = uniq([].concat(ladderOrder,
                (mt && mt.topicIds) || [],
                (catalog || []).map(function (t) { return t && t.id; })));
            var beforeTopUp = topicIds.length;
            pool.forEach(function (tid) {
                if (topicIds.length >= sessionTarget) return;
                if (!tid || topicIds.indexOf(tid) >= 0) return;
                if (!catalogIdSet[tid] && !mtIdSet[tid]) return;
                topicIds.push(tid);
            });
            if (topicIds.length > beforeTopUp) {
                if (!form) form = "discussion";
                sourceParts.push(sessionMinutes +
                    "-minute default session");
                candidates.push({ label: "Default session",
                    used: true });
                stages.push({ stage: "Default session",
                    status: "populated",
                    detail: topicIds.length + " topics for ~" +
                        sessionMinutes + " minutes" });
            }
        }
        steps = (steps || []).map(function (st) {
            var copy = Object.assign({}, st);
            copy.topicIds = uniq([].concat(copy.topicIds || [], namedTopicsInStep(copy, catalog)));
            return copy;
        });
        if (!topicIds.length && !steps.length) {
            capturePromptContext(null);
            return null;
        }
        var source = sourceParts.length ? sourceParts.join(" + ") : "Room agenda";
        if (!operation) operation = "exploration";
        var agenda = normalizeAgenda({
            skin: skin, operation: operation,
            mode: (typeof window !== "undefined" && window.SX && (window.SX.__sxPresetModeChoice === "explore_each_other" ||
                    window.SX.__sxPresetModeChoice === "co_explore"))
                ? window.SX.__sxPresetModeChoice
                : (operation === "exploration" ? "co_explore" : "explore_each_other"),
            source: source,
            guideRevision: revision, steps: steps, topicIds: topicIds
        }, catalog);
        if (!agenda.topicIds.length) {
            capturePromptContext(null);
            return null;
        }
        var guideParts = [];
        if (setterOff) guideParts.push("SETTER — OFF: no scene/session guide or plan was set. Facilitate from the map, the recorded profiles and ratings, and the live conversation" +
            (scribeOff ? " — with Scribe also off this is a plain facilitated room: skin, ratings, widgets, and conduct carry the session; no guide, no script, and do not invent either." : "."));
        if (!setterOff && carry === "zero") {
            guideParts.push(sessionZeroDiscussionText(zeroText));
        } else {
            if (setterGuideText) guideParts.push("SETTER GUIDE:\n" + setterGuideText);
            else if (recoveredBuiltMaterial && setterPromptText.trim()) {
                guideParts.push("SETTER GUIDE (built locally, recovered):\n" + setterPromptText.trim());
            }
            if (!setterOff && carry === "both" && zeroText &&
                guideParts.join("\n").indexOf(zeroText) < 0) {
                guideParts.push(carryLabels().zero.toUpperCase() + " CHECKLIST (binding layer):\n" + zeroText);
            }
            if (!setterOff && carry === "plan") {
                guideParts.push("CARRY — " + carryLabels().plan.toUpperCase() + " ONLY: the " +
                    carryLabels().zero.toLowerCase() + " checklist was deliberately not carried into this prompt; do not reconstruct or conduct it.");
            }
        }
        if (!scribeOff && recoveredBuiltMaterial && scribePromptText.trim() && !scribePresent) {
            guideParts.push("SCRIBE " + (form === "story" ? "STORY" : "DISCUSSION") +
                " PROMPT (built locally, recovered):\n" + scribePromptText.trim());
        }
        if (scribeScopeText && scribeScopeText !== setterGuideText) {
            guideParts.push("SCRIBE SCOPE:\n" + scribeScopeText);
        }
        if (mtPresent && mt.outline && String(mt.outline).trim() &&
            guideParts.join("\n").indexOf(String(mt.outline).trim()) < 0) {
            guideParts.push("MAP-TALK OUTLINE:\n" + String(mt.outline).trim());
        }
        stages.push({ stage: "Session room", status: "agenda ready", detail: agenda.topicIds.length + " topics, " + agenda.steps.length + " steps" });
        stages.push({ stage: "MCP/voice Sage", status: "one flush", detail: "evaluate guide + Scribe silently, then synchronize first widget and start" });
        capturePromptContext({
            skin: skin, source: agenda.source, operation: operation,
            mode: agenda.mode,
            storyPurpose: (typeof window !== "undefined" && window.SX && window.SX.__sxStoryPurposeChoice) || null,
            topicIds: agenda.topicIds.slice(), castIds: castIds, materialIds: materialIds,
            preregistered: publicExpectedGroup(preregistered),
            contributedTopics: contributed,
            form: (scribeOff || (!scribePresent && !scribePromptText.trim() && currentScribeForm() === "off")) ? "off" : form, delivery: delivery, presentation: presentation,
            explicitness: explicitness, length: length,
            lengthUnit: lengthUnit, detail: detail, brief: brief,
            guideText: guideParts.join("\n\n"), illustration: illustration,
            setterGuideText: setterGuideText, scribeScopeText: scribeScopeText, carry: carry,
            scribePromptBuilt: !scribeOff && !!((scribe && scribe.promptText) || scribePromptText.trim()),
            setterPromptBuilt: setterPromptBuilt,
            facilitatorMode: currentFacilitatorMode({
                setterGuideText: setterGuideText, scribeScopeText: scribeScopeText,
                form: form, source: agenda.source }),
            pipeline: { mode: "one-flush", intermediateLlm: false, stages: stages },
            candidates: candidates
        });
        return agenda;
    }
    function agendaFromPromptOpts(opts, data) {
        opts = opts && typeof opts === "object" ? opts : {};
        data = data && typeof data === "object" ? data : {};
        // One-flush: a Steward/BYOK prompt opened from Setter still
        // accumulates current Scribe details, and one opened from
        // Scribe still accumulates the Setter guide text. No view
        // has to send its material through an LLM first.
        var scribe = null;
        try {
            if (window.SX && typeof window.SX.sxScribeStewardContext === "function") {
                scribe = window.SX.sxScribeStewardContext();
            }
        } catch (e) { scribe = null; }
        var setterOffOpts = !setterEnabled() || opts.setter === "off" || data.setter === "off";
        var carryOpts = CARRY_MODES.indexOf(opts.carry) >= 0 ? opts.carry
            : CARRY_MODES.indexOf(data.carry) >= 0 ? data.carry : currentCarry();
        var zeroPanel = typeof document !== "undefined" && document.getElementById("negotiationPanel");
        var zeroTextOpts = setterOffOpts || carryOpts === "plan" ? "" :
            String(opts.zeroText || data.zeroText ||
                (zeroPanel && zeroPanel.dataset && zeroPanel.dataset.negotiationGuide) || "").trim();
        var setterGuideText = setterOffOpts || carryOpts === "zero" ? "" : String(opts.setterGuideText || data.setterGuideText || "").trim();
        if (!setterGuideText && typeof document !== "undefined") {
            var guideEl = document.getElementById("setterPlayGuideText");
            if (guideEl) setterGuideText = String(guideEl.value || "").trim();
        }
        var scribeOffOpts = (window.SX && window.SX.__sxScribeFormChoice === "off") || opts.form === "off" ||
            data.form === "off" || (scribe && scribe.form === "off");
        var scribeScopeText = scribeOffOpts ? "" : String(opts.scribeScopeText || data.scribeScopeText ||
            (scribe && scribe.guideText) || "").trim();
        var topicIds = uniq([].concat(
            Array.isArray(opts.topicIds) ? opts.topicIds : [],
            Array.isArray(data.topicIds) ? data.topicIds : [],
            scribe && Array.isArray(scribe.topicIds) ? scribe.topicIds : [],
            Array.isArray(data.reasonTopics)
                ? data.reasonTopics.map(function (t) { return t.topicId; }) : []));
        var guideText = String(opts.guideText || data.guideText || "");
        var steps = parseGuideSteps(setterGuideText || guideText);
        if (!steps.length && scribeScopeText) steps = parseGuideSteps(scribeScopeText);
        if (!topicIds.length && !steps.length) return null;
        var sourceParts = [];
        if (setterGuideText || (!opts.discussionOnly && guideText.trim())) sourceParts.push("Setter guide");
        if (scribeScopeText || opts.discussionOnly) sourceParts.push("Scribe scope");
        var agenda = normalizeAgenda({
            skin: (window.SX && window.SX.SX_ACTIVE_SKIN) || null,
            operation: opts.operation || data.operation || (scribe && scribe.operation) || "",
            source: sourceParts.length ? sourceParts.join(" + ") : "Setter / Steward guide",
            guideRevision: opts.rev == null ? null : opts.rev,
            steps: steps, topicIds: topicIds
        }, topicCatalog());
        if (agenda.topicIds.length) {
            var guideParts = [];
            if (setterOffOpts) guideParts.push("SETTER — OFF: no scene/session guide or plan was set. Facilitate from the map, the recorded profiles and ratings, and the live conversation" +
                (scribeOffOpts ? " — with Scribe also off this is a plain facilitated room: skin, ratings, widgets, and conduct carry the session; no guide, no script, and do not invent either." : "."));
            if (!setterOffOpts && carryOpts === "zero") {
                guideParts.push(sessionZeroDiscussionText(zeroTextOpts));
            } else {
                if (setterGuideText) guideParts.push("SETTER GUIDE:\n" + setterGuideText);
                if (!setterOffOpts && carryOpts === "both" && zeroTextOpts &&
                    guideParts.join("\n").indexOf(zeroTextOpts) < 0) {
                    guideParts.push(carryLabels().zero.toUpperCase() + " CHECKLIST (binding layer):\n" + zeroTextOpts);
                }
                if (!setterOffOpts && carryOpts === "plan") {
                    guideParts.push("CARRY — " + carryLabels().plan.toUpperCase() + " ONLY: the " +
                        carryLabels().zero.toLowerCase() + " checklist was deliberately not carried into this prompt; do not reconstruct or conduct it.");
                }
            }
            if (scribeScopeText && scribeScopeText !== setterGuideText) {
                guideParts.push("SCRIBE SCOPE:\n" + scribeScopeText);
            }
            if (!guideParts.length && guideText.trim()) guideParts.push(guideText.trim());
            var stages = [];
            if (setterGuideText || !opts.discussionOnly) stages.push({ stage: "Setter", status: "guide carried", detail: steps.length + " steps" });
            if (scribeScopeText || opts.discussionOnly) stages.push({ stage: "Scribe", status: "details carried", detail: (opts.form || (scribe && scribe.form) || "discussion") });
            stages.push({ stage: "Session room", status: "agenda ready", detail: agenda.topicIds.length + " topics" });
            stages.push({ stage: "MCP/voice Sage", status: "one flush", detail: "evaluate guide + Scribe silently, then synchronize first widget and start" });
            capturePromptContext({
                skin: agenda.skin, source: agenda.source,
                operation: agenda.operation, mode: agenda.mode,
                topicIds: agenda.topicIds.slice(),
                castIds: uniq([].concat(opts.castIds || [], data.castIds || [],
                    scribe && scribe.castIds ? scribe.castIds : [])),
                form: scribeOffOpts ? "off" : (opts.form || data.form || (scribe && scribe.form) ||
                    (opts.discussionOnly ? "discussion" : "setter-discussion")),
                delivery: opts.delivery || data.delivery || (scribe && scribe.delivery) || "",
                length: opts.length || data.length || (scribe && scribe.length) || "",
                lengthUnit: opts.lengthUnit || data.lengthUnit || (scribe && scribe.lengthUnit) || "",
                detail: opts.detail || data.detail || (scribe && scribe.detail) || "",
                brief: opts.brief || data.brief || (scribe && scribe.brief) || "",
                guideText: guideParts.join("\n\n"),
                setterGuideText: setterGuideText, scribeScopeText: scribeScopeText, carry: carryOpts,
                illustration: opts.illustration || data.illustration ||
                    (scribe && scribe.illustration) || "",
                scribePromptBuilt: !!((scribe && scribe.promptText) || opts.scribePromptText || data.scribePromptText),
                facilitatorMode: normalizeFacilitatorMode(
                    opts.facilitatorMode || data.facilitatorMode,
                    currentFacilitatorMode({ setterGuideText: setterGuideText,
                        scribeScopeText: scribeScopeText, source: agenda.source })),
                pipeline: opts.pipeline || data.pipeline ||
                    { mode: "one-flush", intermediateLlm: false, stages: stages },
                candidates: sourceParts.map(function (label) { return { label: label, used: true }; })
            });
        }
        return agenda;
    }
        return {
            flankLabels: flankLabels, topicCatalog: topicCatalog, topicLabel: topicLabel,
            isMapTopic: isMapTopic, wanderingAllowed: wanderingAllowed,
            homeMapAddress: homeMapAddress, foreignSkinCache: foreignSkinCache,
            fetchForeignTopic: fetchForeignTopic, ensureForeignTopic: ensureForeignTopic,
            homeProfilePid: homeProfilePid, foreignTopicRecord: foreignTopicRecord,
            collectAgenda: collectAgenda, agendaFromPromptOpts: agendaFromPromptOpts
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_COLLECT_AGENDA = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_COLLECT_AGENDA = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
