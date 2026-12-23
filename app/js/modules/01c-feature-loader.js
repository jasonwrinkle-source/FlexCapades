/* ================================================================
   01c-feature-loader.js — lazy packs (2026-11-28 refactor A;
   2026-12-06 refactor A2 + per-skin tables)

   Packs ship beside data-bootstrap.js instead of inside it:
   - data-features.js: AI modules (10b-10e), window-mediated.
   - data-scribe.js: Scribe panel/prompts (05b/05b2) and the Scene
     Setter (05d, Option B 2026-12-07), registered through the pack
     bridge (02a1) into the app IIFE scope. Setter entry points gate
     on sxLoadScribe() so no synchronous Setter path can run against
     a pack load-stub.
   - data-importers.js: importer pipeline (06b/06c*), same bridge.
   - data-sentinel.js: Sentinel room modules (10h0-10h4 + 10h),
     standalone window-mediated IIFEs like the feature pack
     (2026-12-20 boot-bundle lazy packs). Loads only on room
     intent: a room-join fragment, #sentinel, a persisted active
     room, or Session/Stager view intent (Stager preload still
     skipped under data-saver / low-memory). No idle prefetch
     and no service-worker precache (2026-12-22 lazy-trigger
     audit): room code downloads for room users, not everyone;
     the SW runtime-caches it on that first intent load, so
     repeat/offline room entry keeps working.
   - data-talk.js: prompt-core + zero-profile + cartography +
     interview-me (2026-12-22 surface packs). Co-loads with the
     scribe/setter/session/stager surfaces (their prompt builders
     read its SX exports unguarded) and on Hot List / pasteback /
     interview intent; map-only sessions never download it.
   - data-deknotter.js: cascade/diagnostics + deknotter API.
     Layout-editor anneal/autofit intent only; the render/solve
     substrate stays in bootstrap for first paint.
   - data-export.js: share codec + export renderers. Export/
     share intent, #share= hash, and co-loaded before importers
     (sync codec reads). Serializers stay core (05cb0).
   - sex-tables.js: Sexcapades-only alias/description tables; a
     session on another skin never downloads them (core reads go
     through the lazy-table proxy in 01-dispatcher).

   Each loader injects its pack once and returns a promise for it;
   a failed load resets so a later call can retry. Intent only
   (2026-12-22): no pack loads on a generic first tap/keypress —
   that loaded features+scribe+importers together (~342KB gzip)
   for every session that touched the page. Features load with
   the surface that needs the AI modules (Scribe/Setter, Session/
   Stager/room intent, or an explicit caller gate); scribe and
   importer packs load when the URL or a view target names their
   surface, and bridge stubs cover any earlier call. Sex tables
   load for a Sexcapades boot
   skin, on switch to Sexcapades (skin-loader), and before the
   importer pack (its alias seeding reads them).
   ================================================================ */
var __sxPackBase = (function() {
    try {
        var s = document.currentScript;
        if (s && s.src) return s.src.replace(/[^/]*$/, "");
    } catch (e) { window.SX.sxErrLog("pack-loader-base", e); }
    // The boot stream loader (shell-boot.js) injects data-bootstrap.js as
    // inline text, so document.currentScript has no src here. Fall back to
    // any script tag already on the page that lives beside the packs:
    // the packaged shell scripts sit in /hosted/app-assets/ next to them.
    try {
        var all = document.scripts || document.getElementsByTagName("script");
        for (var i = 0; i < all.length; i++) {
            var src = all[i] && all[i].src;
            if (src && (/\/app-assets\//.test(src) || /data-bootstrap\.js(\?|#|$)/.test(src))) {
                return src.replace(/[^/]*$/, "");
            }
        }
    } catch (e2) { window.SX.sxErrLog("pack-loader-base-scan", e2); }
    return "data/";
})();
var __sxPackPromises = {};
var __sxPackLoadedFlags = {};
/* Build-stamped pack URLs (2026-12-12): every other app asset is
   requested as ?v=<build> and served immutable, while packs rode
   unstamped URLs with must-revalidate — so after a deploy the packs
   were always the newest files on the page, free to pair with a
   cached older bootstrap that lacks helpers the fresh pack
   references (owner's dead Prompt button, build 2026-12-11_2043:
   ReferenceError inside the scribe pack, zero UI feedback).
   Stamping pack URLs with the document's build makes each pack
   build-addressed like the rest: the service worker's cache-first
   exact-URL match and the immutable HTTP cache then preserve
   version coherence instead of defeating it. */
var __sxPackBuild = (function() {
    try {
        var m = document.querySelector('meta[name="sexcapades-build"]');
        var v = m && m.getAttribute("content");
        return (v && /^[A-Za-z0-9._-]+$/.test(v)) ? v : "";
    } catch (e) { return ""; }
})();
function __sxLoadPackFile(name, file) {
    if (__sxPackPromises[name]) return __sxPackPromises[name];
    __sxPackPromises[name] = new Promise(function(resolve, reject) {
        try {
            var el = document.createElement("script");
            el.src = __sxPackBase + file + (__sxPackBuild ? "?v=" + __sxPackBuild : "");
            el.onload = function() {
                /* A pack that loads without registering its API is a
                   failed load, not a cached success: reset the promise
                   so the next intent retries instead of recursing on a
                   resolved-but-hollow pack (YoBiche 2026-12-20). The
                   room API registers synchronously at pack eval. */
                if ((name === "sentinel" && !(window.SX && window.SX.sxSentinelRoom))
                        || ((name === "talk" || name === "deknotter" || name === "export")
                            && !(window.SX && window.SX["__sxPackRegistered_" + name]))) {
                    __sxPackPromises[name] = null;
                    var hollow = new Error(file + " loaded without registering its API");
                    if (window.SX && window.SX.sxErrLog) window.SX.sxErrLog("pack-loader-hollow", hollow);
                    reject(hollow);
                    return;
                }
                __sxPackLoadedFlags[name] = true;
                try { window.dispatchEvent(new CustomEvent("sx-pack-loaded", { detail: { name: name } })); }
                catch (e) { window.SX.sxErrLog("pack-loader-event", e); }
                resolve(true);
            };
            el.onerror = function(err) {
                __sxPackPromises[name] = null;
                window.SX.sxErrLog("pack-loader-load", err || new Error(file + " failed to load"));
                reject(err || new Error(file + " failed to load"));
            };
            (document.head || document.documentElement).appendChild(el);
        } catch (e) { window.SX.sxErrLog("pack-loader-inject", e); reject(e); }
    });
    return __sxPackPromises[name];
}
window.SX.sxFeaturesLoaded = function() { return !!__sxPackLoadedFlags.features; };
window.SX.sxPackLoaded = function(name) { return !!__sxPackLoadedFlags[name]; };
window.SX.sxLoadFeatures = function() { return __sxLoadPackFile("features", "data-features.js"); };
window.SX.sxLoadSexTables = function() { return __sxLoadPackFile("sexTables", "sex-tables.js"); };
window.SX.sxLoadScribe = function() {
    return __sxLoadPackFile("scribe", "data-scribe.js");
};
window.SX.sxLoadSentinel = function() {
    return __sxLoadPackFile("sentinel", "data-sentinel.js");
};
window.SX.sxLoadTalk = function() {
    return __sxLoadPackFile("talk", "data-talk.js");
};
window.SX.sxLoadDeknotter = function() {
    return __sxLoadPackFile("deknotter", "data-deknotter.js");
};
window.SX.sxLoadExport = function() {
    return __sxLoadPackFile("export", "data-export.js");
};
window.__sxLoadSentinel = window.SX.sxLoadSentinel;
/* Option B core-safe operation bridge (2026-12-07): the zero-arg
   window.SX.sxSetterOperation lives in the Scribe pack (05d), but
   programmatic callers may ask for the operation before the pack
   arrives. Until the pack registers the real one, answer with the
   genre default read straight from the skin's Setter spec — the
   same source sxSetterIsModeration uses — so a play-genre session
   can never silently flip into moderation mode against a load-stub.
   No cast preference can exist before the pack loads (the Setter
   panel is gated on the pack), so the default is exact, not a
   guess. The pack's assignment replaces this bridge on load. */
if (typeof window.SX.sxSetterOperation !== "function") {
    window.SX.sxSetterOperation = function() {
        return (window.SX.SX_SETTER && "moderation" === window.SX.SX_SETTER.genre) ? "minus" : "cross";
    };
}
window.SX.sxLoadImporters = function() {
    /* Export pack first: the importer pipeline reads the share
       codec (sxDecodeBase45, qrEncode, sxShareEnvelope, ...)
       synchronously through bridge vars, so the real functions
       must be registered before importer code runs. */
    return Promise.all([
        window.SX.sxLoadSexTables().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:110", e); }),
        window.SX.sxLoadExport()
    ]).then(function() {
        return __sxLoadPackFile("importers", "data-importers.js");
    });
};
(function() {
    var loadQuiet = function(promise, tag) {
        promise.catch(function (e) {
            if (typeof window !== "undefined" && window.SX &&
                    typeof window.SX.sxErrLog === "function")
                window.SX.sxErrLog(tag, e);
        });
    };
    /* Scribe/Setter surfaces need both packs: the panel/prompts
       (scribe) and the AI generation/BYOK/TTS modules (features).
       Importers are not part of that intent. */
    var loadScribeSurface = function() {
        loadQuiet(window.SX.sxLoadScribe(), "pack-loader-scribe-intent");
        loadQuiet(window.SX.sxLoadFeatures(), "pack-loader-features-intent");
        /* Prompt builders in scribe/features read prompt-core and
           zero-profile exports unguarded at generation time. */
        loadQuiet(window.SX.sxLoadTalk(), "pack-loader-talk-intent");
    };
    /* Room intent needs the room pack plus the AI modules: host
       BYOK generation, Manage AI key, and facilitator TTS read
       the features core synchronously once a room is open, and
       a QR-join guest never passes a view target that loads it. */
    var loadRoomSurface = function() {
        loadQuiet(window.SX.sxLoadSentinel(), "pack-loader-sentinel-intent");
        loadQuiet(window.SX.sxLoadFeatures(), "pack-loader-features-room");
        /* Facilitator prompt text reads prompt-core exports. */
        loadQuiet(window.SX.sxLoadTalk(), "pack-loader-talk-room");
    };
    try {
        var hash = String(location.hash || "");
        if (/(scribe|setter)/i.test(hash)) loadScribeSurface();
        if (/#(share=|import|kinktest|load-profile=)/i.test(hash)) {
            loadQuiet(window.SX.sxLoadImporters(),
                "pack-loader-importers-intent");
        }
        /* Sexcapades tables only for a Sexcapades session; other skins'
           data arrives in their own skin JSON and nothing else. */
        var bootSkin = null;
        try {
            bootSkin = typeof window.SX.SX_TARGET_SKIN === "function"
                ? window.SX.SX_TARGET_SKIN(location.hostname)
                : null;
        } catch (e3) { window.SX.sxErrLog("pack-loader-boot-skin", e3); }
        if (bootSkin === "sexcapades") window.SX.sxLoadSexTables().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:144", e); });
        /* View targets naming a pack surface preload it in capture
           phase, ahead of the click handler that opens the surface. */
        window.addEventListener("pointerdown", function(ev) {
            try {
                var t = ev.target && ev.target.closest
                    ? ev.target.closest("[data-view-target]")
                    : null;
                var view = t && t.getAttribute("data-view-target");
                if (view === "scribe" || view === "setter") {
                    loadScribeSurface();
                } else if (view === "safety") {
                    /* Session room itself: real intent, load now.
                       Scribe pack too: Session prompt builders ride
                       in it and goSafety awaits it. */
                    loadRoomSurface();
                    loadQuiet(window.SX.sxLoadScribe(),
                        "pack-loader-scribe-session");
                } else if (view === "scout") {
                    /* Stager panel itself lives in the features
                       pack, so that load is intent, not preload.
                       The room pack is preload only: data-saver
                       and low-memory devices pay it only on real
                       room intent, never on a Stager tap. */
                    loadQuiet(window.SX.sxLoadFeatures(),
                        "pack-loader-features-stager");
                    loadQuiet(window.SX.sxLoadTalk(),
                        "pack-loader-talk-stager");
                    var scoutConn = navigator.connection || {};
                    if (!scoutConn.saveData
                        && !(navigator.deviceMemory && navigator.deviceMemory <= 2)) {
                        loadQuiet(window.SX.sxLoadSentinel(),
                            "pack-loader-sentinel-preload");
                    }
                } else if (view === "import") {
                    loadQuiet(window.SX.sxLoadImporters(),
                        "pack-loader-importers-intent");
                } else if (view === "list") {
                    /* Hot List hosts Interview Me, pasteback, and
                       On Deck pending markers (talk pack). */
                    loadQuiet(window.SX.sxLoadTalk(),
                        "pack-loader-talk-list");
                }
                /* Surface buttons without a view target: capture
                   phase, ahead of the click that needs the pack. */
                var intentEl = ev.target && ev.target.closest
                    ? ev.target.closest("#sxUniversalPastebackItem, #interviewMeButton")
                    : null;
                if (intentEl) loadQuiet(window.SX.sxLoadTalk(),
                    "pack-loader-talk-button");
                var exportEl = ev.target && ev.target.closest
                    ? ev.target.closest("[data-save-profile], #exportUnsavedNow, #milestoneExport, #completionExport, #outlinePayoffCard")
                    : null;
                if (exportEl) loadQuiet(window.SX.sxLoadExport(),
                    "pack-loader-export-button");
                var dkEl = ev.target && ev.target.closest
                    ? ev.target.closest("#layoutAnnealBtn, #layoutAutofitBtn")
                    : null;
                if (dkEl) loadQuiet(window.SX.sxLoadDeknotter(),
                    "pack-loader-deknotter-button");
            } catch (e4) { window.SX.sxErrLog("pack-loader-view-preload", e4); }
        }, true);
        /* Sentinel room intent: a join fragment (#room=CODE&k=KEY)
           or #sentinel loads the room pack immediately — the join
           fast path never waits on idle time. A QR scan while the
           app is already open changes only the fragment, so
           hashchange re-checks the same intent. */
        var sentinelIntent = function() {
            var h = String(location.hash || "");
            if (/(?:^#|&)room=[^&]+/.test(h) && /(?:^#|&)k=[^&]+/.test(h)) return true;
            if (/^#\/?(?:app\/)?sentinel\/?$/i.test(h)) return true;
            /* Refresh restore: a persisted active room is room
               intent -- load the pack at boot so the seat comes
               back without a tap or manual rejoin. */
            try {
                return !!(window.SexcapadesRuntime && window.SexcapadesRuntime.Storage &&
                    window.SexcapadesRuntime.Storage.local.get("sxActiveRoom.v1"));
            } catch (e) { return false; }
        };
        if (sentinelIntent()) loadRoomSurface();
        window.addEventListener("hashchange", function() {
            if (sentinelIntent()) loadRoomSurface();
        });
    } catch (e) { window.SX.sxErrLog("pack-loader-autoload", e); }
})();
