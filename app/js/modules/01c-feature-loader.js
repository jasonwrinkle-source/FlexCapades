/* ================================================================
   01c-feature-loader.js — lazy feature pack (2026-11-28, refactor A)

   The AI feature modules (10b BYOK core, 10c Scribe story generation,
   10d Scribe TTS narration, 10e Scene Setter AI) ship as a separate
   bundle, app/data/data-features.js, instead of inside
   data-bootstrap.js. They are window-mediated by design (they read
   window.__sxAiByokCore inside their __sxInit callbacks, and __sxInit
   runs late callbacks immediately once the queue has flushed), so
   loading them after boot is safe.

   window.__sxLoadFeatures() injects the pack once and returns a
   promise for it. The pack also loads automatically on the first
   pointer or key interaction (panels are never a session's first
   interaction, so the pack is in place before any AI button can be
   reached) and immediately when the URL targets a scribe/setter view.
   ================================================================ */
var __sxFeaturesPromise = null;
var __sxFeaturesLoadedFlag = false;
var __sxFeaturesBase = (function() {
    try {
        var s = document.currentScript;
        if (s && s.src) return s.src.replace(/[^/]*$/, "");
    } catch (e) { __sxErrLog("feature-loader-base", e); }
    // The boot stream loader (shell-boot.js) injects data-bootstrap.js as
    // inline text, so document.currentScript has no src here. Fall back to
    // any script tag already on the page that lives beside the pack:
    // the packaged shell scripts sit in /hosted/app-assets/ next to
    // data-features.js. (Fix 2026-11-29: without this the pack 404s at
    // <page>/data/data-features.js and BYOK/Scribe/Setter AI never load.)
    try {
        var all = document.scripts || document.getElementsByTagName("script");
        for (var i = 0; i < all.length; i++) {
            var src = all[i] && all[i].src;
            if (src && (/\/app-assets\//.test(src) || /data-bootstrap\.js(\?|#|$)/.test(src))) {
                return src.replace(/[^/]*$/, "");
            }
        }
    } catch (e2) { __sxErrLog("feature-loader-base-scan", e2); }
    return "data/";
})();
window.__sxFeaturesLoaded = function() { return __sxFeaturesLoadedFlag; };
window.__sxLoadFeatures = function() {
    if (__sxFeaturesPromise) return __sxFeaturesPromise;
    __sxFeaturesPromise = new Promise(function(resolve, reject) {
        try {
            var el = document.createElement("script");
            el.src = __sxFeaturesBase + "data-features.js";
            el.onload = function() { __sxFeaturesLoadedFlag = true; resolve(true); };
            el.onerror = function(err) {
                // Reset so a later explicit call can retry after a
                // transient failure instead of reusing a dead promise.
                __sxFeaturesPromise = null;
                __sxErrLog("feature-loader-load", err || new Error("data-features.js failed to load"));
                reject(err || new Error("data-features.js failed to load"));
            };
            (document.head || document.documentElement).appendChild(el);
        } catch (e) { __sxErrLog("feature-loader-inject", e); reject(e); }
    });
    return __sxFeaturesPromise;
};
(function() {
    var kick = function() {
        // The failure is already logged by the loader; swallow the
        // rejection here so an unreachable pack never surfaces as an
        // unhandled promise rejection on an unrelated user click.
        window.__sxLoadFeatures().catch(function() {});
    };
    try {
        if (/(scribe|setter)/i.test(String(location.hash || ""))) { kick(); return; }
        window.addEventListener("pointerdown", kick, { once: true });
        window.addEventListener("keydown", kick, { once: true });
    } catch (e) { __sxErrLog("feature-loader-autoload", e); }
})();
