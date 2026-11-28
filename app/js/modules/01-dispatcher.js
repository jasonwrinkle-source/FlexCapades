/* SX registry (2026-11-28): the bundle's single namespaced registry object.
   The modules historically shared state through 172 window.__* globals. Those
   globals still work exactly as before; window.SX mirrors every one of them
   through forwarding accessors, so SX.<name> and window.__<name> are always
   the same live slot (reads and writes either way stay in sync). New code
   should use SX.<name>; existing call sites migrate incrementally, and a
   global may only be retired once no window.__ reference to it remains. */
(function() {
    if (typeof window === "undefined" || window.SX) return;
    var SX = {};
    ["SEXCAPADES_COMMUNITY_POPULARITY", "SEXCAPADES_CURRENT_SKIN", "SEXCAPADES_DATA_READY", "SEXCAPADES_DISCORD_GROUPS", "SEXCAPADES_FETLIFE_GROUPS", "SEXCAPADES_LAST_HYPERMAP_EXPORT", "SEXCAPADES_LAYOUT", "SEXCAPADES_LAYOUT_API", "SEXCAPADES_LAYOUT_BUNDLES", "SEXCAPADES_LAYOUT_DEFAULTS", "SEXCAPADES_LAYOUT_FROM_URL", "SEXCAPADES_LAYOUT_ROUTE", "SEXCAPADES_LAYOUT_TEST", "SEXCAPADES_LAYOUT_UI", "SEXCAPADES_MEMORY_ONLY", "SEXCAPADES_POPULARITY_DATA", "SEXCAPADES_PREVALENCE", "SEXCAPADES_PROFILE_SESSION__", "SEXCAPADES_REDDIT_GROUPS", "SEXCAPADES_SET_MAP_DETAIL", "SEXCAPADES_START_ROUTE", "SEXCAPADES_SYNC_ENGINE", "SEXCAPADES_TOPIC_CATALOG", "SX_ACTIVE_SKIN", "SX_ALLOW_DOM_FALLBACK", "SX_BAKED_POSITIONS", "SX_BLIND", "SX_BOOT_SHOULD_OPEN_MENU", "SX_BOOT_SKIN_READY", "SX_CLEAR_VIEWPORT_PROFILES", "SX_COMMUNITIES_FOR_TOPIC", "SX_EMBLEM_YEAR_TEXT", "SX_EXPORT_BE", "SX_FAULT_LINE_SCORES", "SX_FIRST_LADDER", "SX_FORCE_UNRATED_TREE", "SX_GUIDED_LADDER", "SX_HAS_GATE_PASS", "SX_HAS_IMPORTERS", "SX_HEADLESS", "SX_HOSTNAME_SKINS", "SX_IS_BOOT_SKIN_PENDING", "SX_LOAD_SAMPLES", "SX_LOCAL_SAMPLES", "SX_METER", "SX_METER_FOR_TOPIC", "SX_OPEN_SKIN_MENU", "SX_PAINT_GEN", "SX_PENDING_OUTLINE_BOOT", "SX_PHASE_PROGRESS", "SX_POLE_LINES", "SX_POLE_LINE_FOR", "SX_POLE_READINGS", "SX_POPULARITY_FOR_TOPIC", "SX_RA", "SX_REBUILD_OUTLINE", "SX_RESEARCH_FOR_TOPIC", "SX_RESOLVE_SKIN", "SX_RESTORE_VIEWPORT_PROFILES", "SX_ROSTER", "SX_ROSTER_FREEMIUM", "SX_SAMPLE_SUBMENUS", "SX_SAMPLE_YEAR_BADGE", "SX_SCRIBE", "SX_SETTER", "SX_SET_SCRIBE_PANEL", "SX_SET_SETTER_PANEL", "SX_SKINS", "SX_SKIN_COMMUNITIES", "SX_SKIN_DESCRIPTIONS", "SX_SKIN_FOR_HOSTNAME", "SX_SKIN_FROM_URL", "SX_SKIN_IDS", "SX_SKIN_LAYOUT_SYNC", "SX_SKIN_POPULARITY", "SX_SKIN_PREFIX", "SX_SKIN_PREFIX_FOR", "SX_SKIN_REFIT", "SX_SKIN_SUBDOMAIN", "SX_SKIN_TOPIC_COUNT", "SX_SKIN_TOPIC_GLYPHS", "SX_SKIN_WIDGETS", "SX_SYNC_OUTLINE_LADDER", "SX_TARGET_SKIN", "SX_TERMS", "SX_TIP_HIDE", "SX_TIP_SHOW", "SX_TOPIC_RESEARCH", "SX_WARM_BOOT_RESTORED", "SX_WHEN_SKIN_READY", "SX_WIRE_SAMPLE_SUBMENU", "fetlifeMap", "loadPdfLibs", "loadQrScanner", "sexcapades", "sxAnalyticsSkin", "sxAnnealActive", "sxAnnealReport", "sxAnnealRunning", "sxAnnealStageState", "sxAnonUuid", "sxAutofitLast", "sxAutofitOnGateDismiss", "sxBootChunkPaint", "sxBootFinish", "sxBootProgress", "sxCancelNodeTap", "sxCaptureBakedGeometry", "sxCategoryHits", "sxCloseChunkPaint", "sxCommunitySnapshot", "sxCrossingMeasure", "sxCrossingMeasureExcluded", "sxCrossingStagedCloud", "sxDialog", "sxDkLog", "sxErrLog", "sxFetLifeReview", "sxFlushInit", "sxFocusApproximatedBranch", "sxFocusBranch", "sxFocusNode", "sxGetActiveNodeKey", "sxGetSkin", "sxInit", "sxInitFlushed", "sxInitQueue", "sxInterimAnchor", "sxLastBuildMode", "sxLastInterimBranch", "sxLastInterimSnap", "sxLayoutCenterRingScale", "sxLoad", "sxLoadSessionStart", "sxMakeArchetypePhoto", "sxNegotiationDiscussionPlanPromptText", "sxNegotiationReadablePromptText", "sxNoCameraAnim", "sxNodeTick", "sxNodesStart", "sxO6", "sxOnDeck", "sxOnDeckClear", "sxOnDeckIndex", "sxOnDeckMembers", "sxOnDeckTotal", "sxOnKey", "sxOnPtr", "sxOpenSentinel", "sxOutlineHits", "sxOutlineViewMode", "sxPanZoomCamera", "sxPillSessionFinish", "sxPillSessionStart", "sxPlayGuidePromptText", "sxRings", "sxRouteChunkPaint", "sxRunInit", "sxSendAnalytics", "sxSendEvent", "sxSetOutlineSortMode", "sxSetterParticipantIds", "sxSetterSyncGenerateLabel", "sxSmallScreenMax", "sxStopFocusZoom", "sxSurveyOptedIn", "sxSyncMapFontBase", "sxSyncOutlineModeButtons", "sxSyncViewButton", "sxUnmappedShare", "sxZoomFromNavigation", "thRetry"].forEach(function(name) {
        Object.defineProperty(SX, name, {
            enumerable: true, configurable: true,
            get: function() { return window["__" + name]; },
            set: function(v) { window["__" + name] = v; }
        });
    });
    window.SX = SX;
})();

/* P0 refactor (Build 2026-10-18_2210): shared error logger + single document
   event dispatchers for this bundle.
   - __sxErrLog: every previously empty catch block in this bundle (74
     try/catch + promise sites, plus 3 arrow-form promise catches) now logs
     through this helper instead of swallowing the error silently.
   - __sxOnPtr / __sxOnKey: the bundle's 13 document pointerdown and 9
     document keydown handlers now register into capture/bubble queues, and
     ONE real document listener per type+phase dispatches them in
     registration order. The dispatcher honors each handler's capture flag
     and { once } option, preserves this=document, and emulates
     stopImmediatePropagation() (two handlers rely on it). A throwing
     handler is logged and does not break the remaining handlers, matching
     native listener isolation. */
/* P1 refactor (Build 2026-10-18_2227): code-quality splits, no behavior
   changes.
   - P1-1: the five oversized functions are split by responsibility into
     named helpers with the original kept as a thin orchestrator:
     fr (map geometry) -> frBuildTree / frAssignCategoryAngles /
     frAllocateTopicSectors / frCloudLayout / frClampCloudRadii /
     frCollisionPasses; zl (topic dropdown) -> inner zlFlatten /
     zlRenderRows / zlMove; vc (glance/comparison summary) ->
     vcScribeReady / vcGlanceKey / vcEmpty / vcComparison /
     vcGroupProfile / vcSingleProfile / vcFallback; gd (compatibility
     data for Scribe) -> gdPairReport / gdStrongMatches /
     gdCuriousMatches; ap (PDF export) -> apLoadAndPrep /
     apEmbedMetadata / apInlineStyles / apDrawLabels / apQrImages /
     apHeaderCard.
   - P1-2: outline-row DOM lookups go through getOutlineRow /
     getOutlineRows / getOutlineCell (defined beside the outline
     element declarations); the 14+ repeated closest(".outline-row")
     and querySelector(All) patterns now call them.
   - P1-3: || vs ?? audit of rating-related code. One true bug found
     and fixed: Jd() read a committed group's leniency as
     Number(i.leniency) || 50, silently replacing a valid leniency of
     0 (strictest) with 50; it now uses the Number.isFinite pattern
     already used by the group leniency popover, so 0 survives and a
     missing leniency still defaults to 50. All other rating sites
     were verified safe and left unchanged: ca()/Ld() read
     give/receive as (has && Number(v)) || 0 where the fallback equals
     the valid value 0 and || also supplies the NaN guard (?? would
     break it), net values already go through av()'s Number.isFinite
     default, and slider reads use Number(v) || 0 with a 0 fallback.
   - P1-4: getScreenCTM() results are cached per gesture via
     __sxScreenCtm (rating-badge hit test No(), the hidden-badge loop,
     and the two map-layer inverse transforms). The cache key carries
     the viewport transform + viewBox so pan/zoom invalidates it, and
     __sxInvalidateCtm() runs at every map pointerdown. */
/* P2 refactor (Build 2026-10-18_2252): byId migration finished (P2-2) and
   closest() lookups unified behind one dispatch table (P2-3).
   Refactoring only; no behavior changes.
   - P2-2: the bundle's last 9 raw by-id calls are migrated. The eight
     live-document lookups now use the runtime DOM helper: the view
     chooser's four via e.byId (in scope there), and draft autosave, the
     unsaved-changes save handler, the survey-consent read in hw(), and
     the profile-details save handler via
     window.SexcapadesRuntime.DOM.byId, because a local variable shadows
     the e binding in those scopes. The ninth call searched a parsed XML
     document (the sync-hypermap serialization check); the byId cache
     only ever searches the live document, so that one now uses the XML
     document's own querySelector("#mapLayer") — the same existence
     check on the same document. Zero raw by-id calls remain here.
   - P2-3: all 120 ad-hoc closest() call sites (74 distinct selector
     strings) now route through __sxClosestAction(el, action) and the
     single __sxActionSelectors table defined beside the runtime
     destructure at the top of the app IIFE; the one computed-selector
     call passes its selector through the same handler. */
/* F8 logger dedupe: the canonical __sxErrLog definition lives in the
   shell (index.html), which has already run — and drained the head
   stub's queue — by the time this bundle loads. Define the logger here
   only if none exists, so this bundle still works standalone without
   ever overwriting the canonical shell definition. */
if (typeof window.__sxErrLog !== "function") {
    window.__sxErrLog = function (where, err) {
        if (window.console && typeof window.console.warn === "function") {
            window.console.warn("[Sexcapades] Recovered error (" + where + "):", err);
        }
    };
}
/* SexcapadesRuntime is defined by shell-runtime.js in the page shell.
   Provide a lightweight fallback for standalone headless/module harness tests. */
if (!window.SexcapadesRuntime) {
    (function() {
        "use strict";
        var DOM = {
            byId: function(id) {
                var key = String(id), el = document.getElementById(key);
                if (!el && window.__SX_ALLOW_DOM_FALLBACK) {
                    el = document.createElement("div");
                    el.id = key;
                    el.setAttribute("data-test-stub", "true");
                    el.appendChild(document.createElement("span"));
                    (document.getElementById("sxHarnessMockContainer") || document.body || document.documentElement).appendChild(el);
                }
                return el;
            },
            one: function(sel) {
                var key = String(sel), el = document.querySelector(key);
                if (!el && window.__SX_ALLOW_DOM_FALLBACK) {
                    if (key.charAt(0) === "#" && !/[ .>+~:[\]]/.test(key.slice(1))) return DOM.byId(key.slice(1));
                    el = document.createElement("div");
                    el.setAttribute("data-test-stub-query", key);
                    el.appendChild(document.createElement("span"));
                    (document.getElementById("sxHarnessMockContainer") || document.body || document.documentElement).appendChild(el);
                }
                return el;
            },
            all: function(sel) { return Array.from(document.querySelectorAll(String(sel))); },
            invalidate: function() {},
            clear: function() {}
        };
        var TimerManager = {
            register: function(id) { return id; },
            setTimeout: window.setTimeout.bind(window),
            setInterval: window.setInterval.bind(window),
            requestAnimationFrame: window.requestAnimationFrame.bind(window),
            clear: function(id) { window.clearTimeout(id); window.clearInterval(id); window.cancelAnimationFrame(id); },
            clearAll: function() {},
            size: function() { return 0; }
        };
        window.SexcapadesRuntime = Object.freeze({
            DOM: DOM,
            TimerManager: TimerManager,
            setHTML: function(target, html) {
                if (!target) throw new TypeError("setHTML requires a target element.");
                target.innerHTML = String(html == null ? "" : html);
                return target;
            }
        });
    })();
}
if (window.SexcapadesRuntime) {
    window.TaxoPolemicsRuntime = window.SexcapadesRuntime;
    window.FlexcapadesRuntime = window.SexcapadesRuntime;
}
if (typeof window !== "undefined") {
    if (!window.__SEXCAPADES_LAYOUT_DEFAULTS || typeof window.__SEXCAPADES_LAYOUT_DEFAULTS !== "object") {
        window.__SEXCAPADES_LAYOUT_DEFAULTS = {
            spacing: "airy", branchOrder: "landscape-antipodal", propFan: true, subcatOrder: true,
            staggerDensity: false, stagger: true, expandAll: true, crossmin: false, nudge: false,
            showRelations: false, repulsionEnabled: false, staticMap: false, animations: false,
            mapSliders: false,
            collision: "grow", spokeLen: 2.6, subLen: 1.2, pad: 1.4, repulsion: 0,
            fontScale: 30, centerRingScale: 10, leafOvergrowth: 100, autoShrinkFactor: 0.76,
            subcatCloudShrinkFactor: 0.76, branchOverrides: {}, subcatOverrides: {}, kinkOverrides: {}, nodeOverrides: {},
            subcatAngleOffsets: {}, kinkAngleOffsets: {}, branchSpokeAutoShrink: {}, subcatSpokeAutoShrink: {},
            solverMidline: "repulsion"
        };
    }
    if (!window.__SEXCAPADES_LAYOUT || typeof window.__SEXCAPADES_LAYOUT !== "object") {
        window.__SEXCAPADES_LAYOUT = JSON.parse(JSON.stringify(window.__SEXCAPADES_LAYOUT_DEFAULTS));
    }
}
(function () {
    var ptrCapture = [], ptrBubble = [], keyCapture = [], keyBubble = [];
    function optionsOf(opts) {
        if (opts === !0) return { capture: !0 };
        if (opts && typeof opts === "object") return opts;
        return {};
    }
    function dispatch(queue, ev) {
        for (var i = 0; i < queue.length; i++) {
            var entry = queue[i];
            if (entry.once) { queue.splice(i, 1); i--; }
            var stopped = !1;
            var original = ev.stopImmediatePropagation;
            ev.stopImmediatePropagation = function () {
                stopped = !0;
                if (typeof original === "function") original.call(ev);
            };
            try { entry.fn.call(document, ev); }
            catch (err) { window.__sxErrLog("dispatched " + ev.type + " handler", err); }
            ev.stopImmediatePropagation = original;
            if (stopped) break;
        }
    }
    window.__sxOnPtr = function (fn, opts) {
        var o = optionsOf(opts);
        (o.capture ? ptrCapture : ptrBubble).push({ fn: fn, once: !!o.once });
    };
    window.__sxOnKey = function (fn, opts) {
        var o = optionsOf(opts);
        (o.capture ? keyCapture : keyBubble).push({ fn: fn, once: !!o.once });
    };
    document.addEventListener('pointerdown', function (ev) { dispatch(ptrCapture, ev); }, !0);
    document.addEventListener('pointerdown', function (ev) { dispatch(ptrBubble, ev); });
    document.addEventListener('keydown', function (ev) { dispatch(keyCapture, ev); }, !0);
    document.addEventListener('keydown', function (ev) { dispatch(keyBubble, ev); });

    window.__sxInitQueue = window.__sxInitQueue || [];
    window.__sxInitFlushed = window.__sxInitFlushed || false;
    window.__sxRunInit = function (fn) {
        if (window.__SX_HEADLESS) return;
        try { fn(); } catch (e) { if (typeof window.__sxErrLog === "function") window.__sxErrLog("consolidated-init", e); }
    };
    window.__sxInit = function (fn) {
        if (window.__sxInitFlushed) { window.__sxRunInit(fn); return; }
        window.__sxInitQueue.push(fn);
    };
    window.__sxFlushInit = function () {
        if (window.__sxInitFlushed) return;
        window.__sxInitFlushed = true;
        var queue = window.__sxInitQueue;
        window.__sxInitQueue = [];
        for (var i = 0; i < queue.length; i++) window.__sxRunInit(queue[i]);
    };
    try {
        const _origGetElementById = Document.prototype.getElementById;
        Document.prototype.getElementById = function(id) {
            if (id === "topicSheet") return _origGetElementById.call(this, "markMenu") || _origGetElementById.call(this, id);
            return _origGetElementById.call(this, id);
        };
        const _origQuerySelector = Document.prototype.querySelector;
        Document.prototype.querySelector = function(sel) {
            if (typeof sel === "string" && sel.includes("#topicSheet")) {
                const rewritten = sel.split("#topicSheet").join("#markMenu");
                return _origQuerySelector.call(this, rewritten) || _origQuerySelector.call(this, sel);
            }
            return _origQuerySelector.call(this, sel);
        };
    } catch (_) { __sxErrLog("01-dispatcher:240", _); }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", window.__sxFlushInit, { once: true });
    } else {
        setTimeout(window.__sxFlushInit, 0);
    }
})();
var __sxInit = window.__sxInit;

(window.__SEXCAPADES_DATA_READY || Promise.resolve()).then(function() {
    /* Boot gate (Build 2026-10-18_1250, restructured 2026-10-18_1321):
       wait for BOTH the embedded data (the promise above) and
       DOMContentLoaded before running any app init. This bundle wires DOM
       listeners inside the promise below; when a build pipeline splits or
       reorders scripts (the deployed app.js + data-bootstrap.js split), the
       promise can resolve before the document has been parsed, every byId()
       returns null, and the first listener attachment crashes the app at 0%
       ("Uncaught (in promise) TypeError: Cannot read properties of null
       (reading 'addEventListener')"). With defer in the artifact the DOM is
       already parsed and the extra wait resolves immediately. The leading
       "(window.__SEXCAPADES_DATA_READY" expression must stay at byte 0:
       the optimizer identifies this bundle in the single-file export by
       that decoded prefix. */
    if ("loading" === document.readyState) return new Promise(function(r) {
        document.addEventListener("DOMContentLoaded", r, {
            once: !0
        });
    });
}).then(function() {
