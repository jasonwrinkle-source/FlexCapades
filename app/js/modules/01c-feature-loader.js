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
     (2026-12-20 boot-bundle lazy packs). Loads immediately on a
     room-join fragment or #sentinel intent, on Sentinel/Stager
     view intent, and otherwise as an idle background prefetch
     after boot so the flip into a room is instant when ready —
     skipped under data-saver / low-memory, where it loads on
     first real intent instead.
   - sex-tables.js: Sexcapades-only alias/description tables; a
     session on another skin never downloads them (core reads go
     through the lazy-table proxy in 01-dispatcher).

   Each loader injects its pack once and returns a promise for it;
   a failed load resets so a later call can retry. Features load
   on first interaction as before. Scribe/importer packs load when
   the URL or a view target names their surface, and bridge stubs
   cover any earlier call. Sex tables load for a Sexcapades boot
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
                if (name === "sentinel" && !(window.SX && window.SX.sxSentinelRoom)) {
                    __sxPackPromises[name] = null;
                    var hollow = new Error(file + " loaded without registering the room API");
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
    return window.SX.sxLoadSexTables().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:110", e); }).then(function() {
        return __sxLoadPackFile("importers", "data-importers.js");
    });
};
(function() {
    var kickFeatures = function() {
        window.SX.sxLoadFeatures().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:116", e); });
        /* A2 packs follow the feature pack's first-interaction pattern:
           out of the boot bundle, in place before any panel surface
           can be reached by a second interaction. Bridge stubs cover
           a first click that reaches a pack function sooner. */
        window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:121", e); });
        window.SX.sxLoadImporters().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:122", e); });
    };
    try {
        var hash = String(location.hash || "");
        if (/(scribe|setter)/i.test(hash)) {
            kickFeatures();
            window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:128", e); });
        } else {
            window.addEventListener("pointerdown", kickFeatures, { once: true });
            window.addEventListener("keydown", kickFeatures, { once: true });
        }
        if (/#(share=|import|kinktest|load-profile=)/i.test(hash)) {
            window.SX.sxLoadImporters().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:134", e); });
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
                    window.SX.sxLoadScribe().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:154", e); });
                    kickFeatures();
                } else if (view === "safety") {
                    /* Session room itself: real intent, load now. */
                    window.SX.sxLoadSentinel().catch(function (e) { window.SX.sxErrLog("pack-loader-sentinel-preload", e); });
                } else if (view === "scout") {
                    /* Stager is preload only: data-saver and
                       low-memory devices pay the room pack only on
                       real room intent, never on a Stager tap. */
                    var scoutConn = navigator.connection || {};
                    if (!scoutConn.saveData
                        && !(navigator.deviceMemory && navigator.deviceMemory <= 2)) {
                        window.SX.sxLoadSentinel().catch(function (e) { window.SX.sxErrLog("pack-loader-sentinel-preload", e); });
                    }
                } else if (view === "import") {
                    window.SX.sxLoadImporters().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:157", e); });
                }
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
        if (sentinelIntent()) {
            window.SX.sxLoadSentinel().catch(function (e) { window.SX.sxErrLog("pack-loader-sentinel-intent", e); });
        }
        window.addEventListener("hashchange", function() {
            if (sentinelIntent()) {
                window.SX.sxLoadSentinel().catch(function (e) { window.SX.sxErrLog("pack-loader-sentinel-hashchange", e); });
            }
        });
        /* Idle background prefetch (Jason, 2026-12-20): Stager is
           interactive first; the room pack then loads in idle time
           so flipping into Sentinel/Stager room actions is instant
           when ready, progressive (load-on-intent above) when not.
           Data-saver and low-memory devices skip the prefetch and
           pay the load only on real intent. Interaction does not
           cancel an in-flight script load, but the idle callback
           itself yields: it is scheduled after boot with a timeout
           cap, and requestIdleCallback only runs it in idle time. */
        var prefetchSentinelIdle = function() {
            try {
                if (window.SX.SX_HEADLESS) return;
                var conn = navigator.connection || {};
                if (conn.saveData) return;
                if (navigator.deviceMemory && navigator.deviceMemory <= 2) return;
                var run = function() {
                    window.SX.sxLoadSentinel().catch(function (e) { window.SX.sxErrLog("pack-loader-sentinel-idle", e); });
                };
                if (typeof window.requestIdleCallback === "function") {
                    window.requestIdleCallback(run, { timeout: 8000 });
                } else if (window.SexcapadesRuntime && SexcapadesRuntime.TimerManager) {
                    SexcapadesRuntime.TimerManager.setTimeout(run, 4000);
                }
            } catch (e5) { window.SX.sxErrLog("pack-loader-sentinel-idle-schedule", e5); }
        };
        if (document.readyState === "complete") prefetchSentinelIdle();
        else window.addEventListener("load", prefetchSentinelIdle, { once: true });
    } catch (e) { window.SX.sxErrLog("pack-loader-autoload", e); }
})();
