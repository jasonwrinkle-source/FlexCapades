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
                } else if (view === "import") {
                    window.SX.sxLoadImporters().catch(function (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("01c-feature-loader.js:157", e); });
                }
            } catch (e4) { window.SX.sxErrLog("pack-loader-view-preload", e4); }
        }, true);
    } catch (e) { window.SX.sxErrLog("pack-loader-autoload", e); }
})();
