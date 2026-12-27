/* ---- module: landing ---- */
/* Landing view (Jason, 2026-12-20): "the landing page for every
   skin is now going to be the scene stager not the hypermap. That'll
   help the flow and the speed." Every skin, every genre (play /
   story / discussion) opens on Stager. Only explicit intent in the
   URL overrides the landing: a view/topic/room deep link keeps its
   meaning exactly as before. Everything else — a bare skin URL, the
   root router, the PWA start_url, a gate return (?verified=1), a
   ?skin= pick, a returning user whose URL carries only the app's
   own layout-* bookkeeping tokens — lands on Stager. There is no
   stored-view restoration in the app (verified 2026-12-20: no
   last-view key exists), so no stored state can reopen the
   hypermap over the landing; warm-boot map geometry still restores
   behind Stager, and a room rejoin link (#room=CODE&k=KEY) is
   explicit intent and still opens Session.
   Story default door (Jason, 2026-12-26 23:03, scope same
   sitting): at least a map with a single profile loaded opens on
   Story (Scribe in Story form) instead of Stager. Zero profiles
   and multi-profile entry are unchanged (Stager), and room flow
   is unchanged (a room link is explicit intent above). The caller
   passes the loaded-profile count for this map as the third
   argument once profile restore has settled; no count (or any
   count other than exactly one) keeps the Stager landing, so
   every explicit deep link above keeps its meaning at any count.
   This module is the pure decision only; view-nav/02-view-menu.js
   acts on it at boot. Kept dependency-free so tests can vm-load it
   standalone. */
(function () {
  /* Explicit hash intents, in the spellings the app itself emits:
     #app/map, #app/list, #app/import|scan, #app/compare (06e
     routes), #session (notification / picker link; #sentinel legacy alias), #setter and
     #stager (picker link / this landing's own deep link),
     #references (08-ui-wiring), #share= / #load-profile= (profile
     import doors), #room=CODE&k=KEY (room join QR), #kinktest
     (test door the pack loader preloads for). #scribe is NOT here:
     its deep-link door was removed by owner ruling 2026-10-27, so
     that hash boots like the plain app route — the default door
     (Story for a single loaded profile, else Stager). */
  var EXPLICIT_HASH = [
    [/^#\/?(?:app\/)?(?:map|mapview)\/?$/i, "map"],
    [/^#\/?(?:app\/)?(?:list|listview)\/?$/i, "list"],
    [/^#\/?(?:app\/)?(?:import(?:\/scan)?|scan)\/?$/i, "import"],
    [/^#\/?(?:app\/)?compare\/?$/i, "compare"],
    [/^#\/?(?:app\/)?(?:session|sentinel)\/?$/i, "sentinel"],
    [/^#\/?(?:app\/)?setter\/?$/i, "setter"],
    [/^#\/?(?:app\/)?(?:stager|scout)\/?$/i, "stager"],
    [/^#\/?references\/?$/i, "references"],
    [/^#share=[A-Za-z0-9_-]+$/, "share"],
    [/^#load-profile=[A-Za-z0-9_-]+$/, "load-profile"],
    [/^#kinktest\/?$/i, "kinktest"]
  ];

  function landingView(hash, search, profileCount) {
    var h = String(hash || "");
    try { h = decodeURIComponent(h); } catch (e) { /* keep raw hash */ }
    /* The layout editor upserts &-separated layout-* state tokens
       into the hash; they are the app's own bookkeeping, not user
       intent (same stripping as 06e sxDecodedRouteText). A hash of
       layout tokens alone is a returning user: Stager. */
    h = h.replace(/&layout-[^&]*/g, "");
    if (/^#room=[^&]+&k=[^&]+/.test(h) || /(?:^#|&)room=[^&]+/.test(h) && /(?:^#|&)k=[^&]+/.test(h)) {
      return "room";
    }
    for (var i = 0; i < EXPLICIT_HASH.length; i++) {
      if (EXPLICIT_HASH[i][0].test(h)) return EXPLICIT_HASH[i][1];
    }
    /* Explicit query intent: ?ui=deck is the opt-in deck shell,
       ?shared-profile=1 is the PWA share-target import. Skin,
       gate-return, campaign and display params (?skin=,
       ?verified=1, ?utm_*, ?hide-start-cta=1) name no view, so
       they land on Stager like a bare URL. */
    var q = String(search || "");
    if (/[?&]ui=deck(?:&|$)/.test(q)) return "deck";
    if (/[?&]shared-profile=1(?:&|$)/.test(q)) return "shared-profile";
    /* Default door only (no explicit intent above): exactly one
       profile loaded on this map opens Story; zero or several
       keep Stager (Jason, 2026-12-26 23:03). */
    if (profileCount === 1) return "story";
    return "stager";
  }

  if (typeof window !== "undefined") {
    window.SX = window.SX || {};
    window.SX.sxLandingView = landingView;
  }
})();
