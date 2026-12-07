/* ---- module: topic-tostring (shared) ----
   The topic name-coercion overlay: every topic object carries a
   non-enumerable toString returning its name, because the outline, map,
   and match surfaces coerce topic objects to strings (row labels, path
   lines, aria-labels). This helper is the ONE implementation of that
   overlay (2026-11-28 dedup): it is built into data-bootstrap via the
   modules parts list AND prepended to skin-loader.js by build-bundle.py,
   since the loader runs in standalone contexts without the bootstrap.
   Guarded so loading both bundles never redefines it, and attaching is
   idempotent per object (the defineProperty is non-configurable, so a
   second attach would throw). */
if (typeof window.SX.sxAttachTopicToString !== "function") {
    window.SX.sxAttachTopicToString = function (t) {
        if (!t || typeof t !== "object") return;
        if (Object.prototype.hasOwnProperty.call(t, "toString")) return;
        Object.defineProperty(t, "toString", {
            value: function () { return this.name; },
            enumerable: false
        });
    };
}
