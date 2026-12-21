/* ================================================================
   10h0-sentinel-helpers.js — Session room, seam 1 of the
   sentinel-room split (Jason, 2026-12-19): pure small helpers and
   speech-safe text, extracted verbatim from 10h-sentinel-room.js.
   No room state, no sharing/privacy decisions. Loaded immediately
   before 10h in the bundle; required directly under Node tests.
   ================================================================ */
(function () {
    "use strict";

    var WORDS = ("amber anchor apple arrow aspen atlas autumn bamboo banner basin beacon berry birch breeze bridge brook " +
        "cabin candle canyon cedar chalk charm cherry cider circle cliff clover cobalt comet copper coral creek crest " +
        "daisy dawn delta desert dolphin drift dune dusk eagle ember falcon fern ferry field finch flame flint flora " +
        "forest fossil frost garden garnet glacier glen harbor harvest hazel heron hill holly horizon indigo iris island " +
        "ivory jade jasper juniper karma kettle lagoon lake lantern lark laurel lava leaf lemon lilac linden lotus lunar " +
        "magnet mango maple marble marsh meadow mesa mint mirror mist moor moss nectar noble north oak oasis ocean olive " +
        "onyx opal orchard otter owl palm panda pearl pebble pepper pine pioneer plum pond poppy prairie quartz quill " +
        "rain raven reed reef ridge river robin rocky rose rowan ruby sage sail salmon sand sapphire scarlet sequoia " +
        "shadow shell shore sienna silk silver slate snow solar sparrow spice spruce stone storm stream summit sun " +
        "talon teal terra thistle tide tiger timber topaz trail tulip tundra umber valley velvet violet vista walnut " +
        "wave wheat willow wind winter wren yellow zephyr zinc").split(" ");

    function b64u(buf) {
        var bytes = new Uint8Array(buf), s = "";
        for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
        return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    function unb64u(str) {
        str = String(str).replace(/-/g, "+").replace(/_/g, "/");
        while (str.length % 4) str += "=";
        var bin = atob(str), out = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
    }
    function randId(prefix) {
        var a = new Uint8Array(9);
        crypto.getRandomValues(a);
        return prefix + "-" + b64u(a.buffer).replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
    }
    function roomCode() {
        var a = new Uint8Array(4), alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
        crypto.getRandomValues(a);
        var s = "";
        for (var i = 0; i < 4; i++) s += alphabet[a[i] % alphabet.length];
        return s;
    }
    function keyPhrase() {
        var a = new Uint8Array(4);
        crypto.getRandomValues(a);
        var words = [];
        for (var i = 0; i < 4; i++) words.push(WORDS[a[i] % WORDS.length]);
        return words.join("-");
    }
    function esc(s) {
        return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }
    function uniq(list) {
        var seen = {}, out = [];
        (list || []).forEach(function (x) {
            if (x == null || x === "" || seen[x]) return;
            seen[x] = true; out.push(x);
        });
        return out;
    }
    function cloneJson(x) {
        return x == null ? x : JSON.parse(JSON.stringify(x));
    }

    /* ---------- shared family helpers (Phase 1 slice D,
       2026-12-21): one home for the 10h/10j/10k/10l family.
       esc above is the canonical escaper (escapes ' as &#39;);
       the 10j/10k/10l copies omitted ', so migrating them only
       changes apostrophes inside already-escaped output to the
       entity form — render-identical, safer in attributes. */
    /* Storage adapter, verbatim from 10h (the most defensive of
       the three copies): resolve SexcapadesRuntime.Storage at
       call time; under Node tests fall back to raw localStorage.
       This is the one deliberate raw storage site for the family.
       The 10h1/10h2 copies read window.localStorage directly in
       each method; this copy also accepts a bare localStorage
       global — identical in the browser. */
    function sxLocalStore() {
        var rt = (typeof window !== "undefined" && window.SexcapadesRuntime) ||
            (typeof SexcapadesRuntime !== "undefined" ? SexcapadesRuntime : null);
        if (rt && rt.Storage && rt.Storage.local) return rt.Storage.local;
        var ls = (typeof window !== "undefined" && window.localStorage) ||
            (typeof localStorage !== "undefined" ? localStorage : null);
        return {
            get: function (k) { return ls.getItem(k); },
            set: function (k, v) { ls.setItem(k, v); },
            remove: function (k) { ls.removeItem(k); }
        };
    }
    /* cleanId: three genuinely different semantics existed in
       the family, so they are NOT unified into one behavior.
       Each variant is kept verbatim under a name that says what
       it does; call sites alias the variant they always used.
       - cleanIdToken (was 10h4 ledger): String-coerces, token
         charset [A-Za-z0-9_.:-] length 1-80, null on reject.
       - cleanIdTrimmed (was 10h5 charter): strings only, trims,
         any non-empty content (spaces/unicode/long), null on
         reject. Topic ids there are opaque, not tokens.
       - cleanIdSlug (was 10h6 changed-mind): String-coerces,
         collapses whitespace, slices to 160, must start
         alphanumeric then [A-Za-z0-9._:-], "" on reject. */
    function cleanIdToken(v) {
        v = String(v == null ? "" : v);
        return /^[A-Za-z0-9_.:-]{1,80}$/.test(v) ? v : null;
    }
    function cleanIdTrimmed(v) {
        return typeof v === "string" && v.trim() ? v.trim() : null;
    }
    function cleanIdSlug(value) {
        var s = String(value == null ? "" : value)
            .replace(/\s+/g, " ").trim().slice(0, 160);
        return /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(s) ? s : "";
    }
    /* Tooltip attribute: the family hand-rolled
       data-ui-tooltip="..." with the text sometimes unescaped.
       Returns the attribute with a leading space, text escaped. */
    function sxTooltipAttr(text) {
        return ' data-ui-tooltip="' + esc(text) + '"';
    }
    /* Disclosure builder: <details><summary>..</summary>body.
       attrs/summaryAttrs are raw attribute strings (call sites
       pass literals); summaryHtml/bodyHtml are already-built
       HTML. Output is byte-identical to the hand-rolled form:
       <details ATTRS[ open]><summary SATTRS>SUMMARY</summary>BODY
       </details>. */
    function sxDisclosureHtml(opts) {
        opts = opts || {};
        return "<details" + (opts.attrs ? " " + opts.attrs : "") +
            (opts.open ? " open" : "") + "><summary" +
            (opts.summaryAttrs
                ? (opts.summaryAttrs[0] === " " ? "" : " ") +
                  opts.summaryAttrs : "") +
            ">" + (opts.summaryHtml || "") + "</summary>" +
            (opts.bodyHtml || "") + "</details>";
    }
    /* Switch builder: the safety-hint header + safety-row group
       of action-btn toggles hand-rolled by the Scribe / Setter /
       Carry / facilitator-mode switches in 10h2. Byte-identical
       to those constructions. opts: label (header text, raw),
       headerTitleHtml (already-escaped title attribute value;
       omit for a data-ui-tooltip header via headerTooltip),
       ariaLabel, attr (data attribute name), options:
       [{key, label, labelHtml, hint, active}] — label is
       escaped, labelHtml is used raw, hint (optional) becomes
       the button title, escaped. */
    function sxSwitchHtml(opts) {
        opts = opts || {};
        var btns = (opts.options || []).map(function (o) {
            return '<button type="button" class="action-btn' +
                (o.active ? " primary" : "") + '" ' + opts.attr +
                '="' + o.key + '" aria-pressed="' + !!o.active + '"' +
                (o.hint != null ? ' title="' + esc(o.hint) + '"' : "") +
                ">" + (o.labelHtml != null ? o.labelHtml : esc(o.label)) +
                "</button>";
        }).join("");
        var header = opts.headerHtml != null ? opts.headerHtml
            : '<p class="safety-hint"><strong' +
              (opts.headerTooltip != null
                  ? sxTooltipAttr(opts.headerTooltip)
                  : ' title="' + (opts.headerTitleHtml || "") + '"') +
              ">" + opts.label + "</strong></p>";
        return header + '<div class="safety-row" role="group" ' +
            'aria-label="' + opts.ariaLabel + '">' + btns + "</div>";
    }


    /* ---------- speech-safe text ----------
       The focus marker (and every other machine block) is a silent
       instruction to the app. It is never spoken aloud and never
       shown as prose: strip delimited blocks, stray marker lines,
       and markdown emphasis before any text-to-speech. */
    function stripForSpeech(text) {
        return String(text == null ? "" : text)
            .replace(/<<<[A-Z_]+>>>[\s\S]*?<<<[A-Z_]+_END>>>/g, " ")
            .replace(/<<<[A-Z_]+(?:_END)?>>>/g, " ")
            .replace(/^\s*(topic|reason)=[^\n]*$/gim, " ")
            .replace(/\*\*([^*]+)\*\*/g, "$1")
            .replace(/\*([^*]+)\*/g, "$1")
            .replace(/^#{1,6}\s+/gm, "")
            .replace(/\s+/g, " ")
            .trim();
    }
    function speakText(text, onDone) {
        var clean = stripForSpeech(text);
        if (!clean || typeof window === "undefined" || !window.speechSynthesis ||
            typeof window.SpeechSynthesisUtterance === "undefined") {
            if (onDone) onDone(false);
            return false;
        }
        try {
            window.speechSynthesis.cancel();
            if (window.speechSynthesis.resume) window.speechSynthesis.resume();
            var utt = new window.SpeechSynthesisUtterance(clean);
            var voices = window.speechSynthesis.getVoices() || [];
            var local = voices.filter(function (v) { return v.localService; })[0] || voices[0];
            if (local) utt.voice = local;
            utt.onend = function () { if (onDone) onDone(true); };
            utt.onerror = function () { if (onDone) onDone(false); };
            window.speechSynthesis.speak(utt);
            return true;
        } catch (e) {
            if (onDone) onDone(false);
            return false;
        }
    }
    var api = {
        WORDS: WORDS, b64u: b64u, unb64u: unb64u, randId: randId,
        roomCode: roomCode, keyPhrase: keyPhrase, esc: esc,
        uniq: uniq, cloneJson: cloneJson,
        sxLocalStore: sxLocalStore,
        cleanIdToken: cleanIdToken,
        cleanIdTrimmed: cleanIdTrimmed,
        cleanIdSlug: cleanIdSlug,
        sxTooltipAttr: sxTooltipAttr,
        sxDisclosureHtml: sxDisclosureHtml,
        sxSwitchHtml: sxSwitchHtml,
        stripForSpeech: stripForSpeech, speakText: speakText
    };
    if (typeof window !== "undefined") window.__SX_SENTINEL_HELPERS = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_HELPERS = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
