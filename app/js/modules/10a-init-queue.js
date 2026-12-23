// Sexcapades Runtime Patches Entry
// Most runtime patches have been folded into modular source files in app/js/modules/
// (01-dispatcher through the 09 profile-storage parts and view-nav.js).
// This file serves as the fallback queue gate and houses client-side Gemini BYOK generation for Scribe.

window.SX.sxInitQueue = window.SX.sxInitQueue || [];
window.SX.sxInitFlushed = window.SX.sxInitFlushed || false;
window.SX.sxRunInit = function sxRunInit(fn) {
  try { fn(); } catch (e) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("consolidated-init", e); }
};
window.SX.sxInit = window.SX.sxInit || function(fn) {
  if (window.SX.sxInitFlushed) { window.SX.sxRunInit(fn); return; }
  window.SX.sxInitQueue.push(fn);
};
window.SX.sxFlushInit = function sxFlushInit() {
  if (window.SX.sxInitFlushed) return;
  window.SX.sxInitFlushed = true;
  var queue = window.SX.sxInitQueue;
  window.SX.sxInitQueue = [];
  for (var i = 0; i < queue.length; i++) window.SX.sxRunInit(queue[i]);
};
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", window.SX.sxFlushInit, { once: true });
} else {
  if (window.SexcapadesRuntime && SexcapadesRuntime.TimerManager) {
    SexcapadesRuntime.TimerManager.setTimeout(window.SX.sxFlushInit, 0);
  } else {
    /* raw timer: must survive bfcache/pagehide — fallback: TimerManager absent */ setTimeout(window.SX.sxFlushInit, 0);
  }
}

