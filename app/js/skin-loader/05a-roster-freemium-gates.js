/* ---- Roster freemium — registration-period model (2026-11-27, Jason) ----
   RULED model (item 44):
   - Free roster creation up to 5 individuals (RULED 2026-11-27 — free
     is 5 from the start; supersedes "intro 10, then 5 once it takes
     off"). 5 is the size of a real conversation (around a table, five
     people can actually talk; more than 5 is a different challenge).
     The cap counts INDIVIDUALS, not profiles: a couple = 2, a single
     = 1. A 10-way dynamic is free only via two 5-person rosters (the
     friction of managing two rosters is the deterrent); the $5 window
     buys a single roster over 5.
   - Registration period: 30 days / $5 SETTLED. A one-off ~$5 purchase
     buys a 30-day window to ADD/REMOVE members on ONE roster. A new
     window can EITHER re-open ADD/REMOVE on an existing roster OR
     create a new 10+ roster. No blockchain, no gas.
   - The window gates MEMBERSHIP (ADD/REMOVE — the creator's job), NOT
     content. Members update their own roster profiles at any time.
     ADD/REMOVE both (not ADD-only).
   - One-time use is preferred (one window = one roster). The window is
     bound to a roster on first use (best-effort client-side: the
     binding lives in localStorage). FALLBACK, if one-time use proves
     too hard to enforce: unlimited creations during the window. The
     binding code below is the one-time-use implementation; relaxing it
     is a one-line change (see sxRosterUseWindow).
   - Verification path: Patreon OAuth (PKCE). Discord Premium Role is
     UNAVAILABLE (capades.io has no Server Shop / Server Products, even
     after Community was enabled). Signed-token flow is NOT built (it
     needs a real-time issuer/bot). The app opens a Patreon login in
     the browser, the user grants permission to see their membership /
     purchases, and the app calls Patreon's API from the browser to
     check the one-off $5 product purchase. All client-side, no server
     login. The app learns the user's Patreon identity (with consent) —
     the privacy policy must disclose this (not written here).
   - Patreon IDs (LIVE 2026-11-27): OAuth app "Capades Roster"
     (client ID in the config below; manage at
     patreon.com/portal/registration/register-clients) and the $5
     one-off product "Roster Registration Window (30 days)" (product
     ID 176571871; live in the Shop at
     patreon.com/c/flexcapadesio/shop). Do NOT ship a real client
     secret in the app — PKCE needs no secret.
   Storage: windows live in localStorage key "sexcapades_roster_windows"
   (per device). A window is { id, rosterKey (null until bound),
   createdAt, startsAt (null until first use), expiresAt, patreonUserId,
   productId }. The 30-day clock starts on first use (first add/re-open
   on a roster), and expiresAt = startsAt + 30 days. */

  /* rosterToast (2026-11-27): this module runs at top level, AFTER the
     shared IIFE (01 opens it, 04 closes it) that holds 02's rosterToast,
     so 02's is out of scope here and every call threw ReferenceError —
     swallowed silently by the boot catch, which is why the OAuth return
     showed no message at all. This is the same implementation as 02's,
     so the freemium's messages actually show. */
  function rosterToast(msg, link) {
    /* msg is plain text; link (optional) is {href, text} and is rendered
       as a real anchor (DOM-built, never innerHTML) after the message.
       A toast that carries a link does NOT auto-hide — it stays until
       the user taps it (the toast dismisses on tap, including on the
       link itself, which still opens Patreon in a new tab). */
    try {
      var el = document.getElementById("sxRosterToast");
      if (!el) {
        el = document.createElement("div");
        el.id = "sxRosterToast";
        el.setAttribute("role", "status");
        el.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9999;max-width:min(92vw,480px);background:#14181c;color:#f2f4f6;border:1px solid #3a4550;border-radius:10px;padding:10px 14px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.45);";
        /* Tap to dismiss: the only dismiss path for a link toast (which
           never auto-hides); harmless on a plain toast, which also
           still auto-hides after 7s. */
        el.addEventListener("click", function () {
          try { clearTimeout(rosterToast._t); } catch (_) { window.SX.sxErrLog("05-roster-freemium:69", _); }
          el.style.display = "none";
        });
        document.body.appendChild(el);
      }
      el.textContent = msg;
      if (link && link.href) {
        var a = document.createElement("a");
        a.href = link.href;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = link.text || link.href;
        a.style.color = "#a8d8ff";
        a.style.textDecoration = "underline";
        el.appendChild(document.createTextNode(" "));
        el.appendChild(a);
      }
      el.style.display = "block";
      clearTimeout(rosterToast._t);
      if (!link || !link.href) {
        rosterToast._t = SexcapadesRuntime.TimerManager.setTimeout(function () { el.style.display = "none"; }, 7000);
      }
    } catch (e) { /* a toast must never break the app */ window.SX.sxErrLog("05-roster-freemium:91", e); }
  }

  /* ---- Config: ONE location. Change the cap and the Patreon IDs here. ---- */
  var SX_ROSTER_FREEMIUM_CONFIG = {
    /* Free roster size cap, in INDIVIDUALS. 5 from the start (RULED
       2026-11-27): 5 is the size of a real conversation — around a
       table, five people can actually talk; more than 5 is a different
       kind of challenge. A 10-way dynamic is free only via two 5-person
       rosters (the friction of managing two rosters is the deterrent);
       the $5 window buys a single roster over 5 (one roster, any size). */
    freeCapIndividuals: 5,
    /* Registration window: $5 one-time, 30-day enrollment, one roster
       over 5 aimed at groups of 20-25 (Jason, 2026-12-19). */
    windowDays: 30,
    priceUSD: 5,
    windowCapIndividuals: 25,
    /* Private Discord voice: $5 one-time / 30 days, smaller groups;
       church / large-group tier $25/month: 25+ roster, longer (90-day)
       enrollment, private voice + subgroup channels included. Host or
       organization pays; members never pay individually. Patreon is
       the purchase path; Steward records entitlements in Discord. */
    privateVoicePriceUSD: 5,
    privateVoiceDays: 30,
    churchPriceUSDPerMonth: 25,
    churchEnrollmentDays: 90,
    /* Patreon OAuth (PKCE). Real IDs (live 2026-11-27).
       - OAuth app "Capades Roster": https://www.patreon.com/portal/registration/register-clients
         Redirect URIs registered (26, as of 2026-11-27 — the app page
         itself is the redirect, and Patreon needs an exact match per
         host, so EVERY skin subdomain needs its own listing):
         3 roots: https://flex.capades.io/ , https://sex.capades.io/ , https://capades.io/
         23 app pages (/hosted/app.html on each): capades.io + all 22
         skin subdomains (dance, quest, sex, aesth, bio, chem, dharma,
         experi, fast, fores, lingua, matter, flex, nous, philo, polis,
         praxi, quanta, simul, tech, theori, voca). A new skin subdomain
         needs its app-page URI added here AND on Patreon. The legacy
         bare sexcapades.io is NOT registered (struck 2026-11-27).
         (the app page URL below must match one of them).
       - One-off product "Roster Registration Window (30 days)", $5:
         https://www.patreon.com/posts/roster-window-30-176571871
         (live in the Shop; product ID 176571871).
       Do NOT put a client secret anywhere in this file. */
    patreonClientId: "MYH16SFh3pcPlxr9wx7y9R7e_XlUDUx7JNs0Q8SAmDe9XeDRGJ9f5kCxMS0AqFVm",
    patreonProductId: "176571871",
    /* Direct link to buy the $5 window (the first step of the two-step
       flow, 2026-11-27): the add-menu buy link and the purchase-framed
       error toasts all point here. */
    patreonProductUrl: "https://www.patreon.com/posts/roster-window-30-176571871",
    /* Redirect URI: the app page itself. This exact value must be
       registered in the Patreon OAuth app, or Patreon refuses the login. */
    patreonRedirectUri: "",
    /* Patreon OAuth scopes: identity (who the buyer is) so the app can
       read their memberships/purchases. Adjust if Patreon requires a
       different scope for the one-off purchase check. */
    patreonScopes: "identity identity[email]",
    /* Patreon endpoints. */
    patreonAuthorizeUrl: "https://www.patreon.com/oauth2/authorize",
    patreonTokenUrl: "https://www.patreon.com/api/oauth2/token",
    patreonIdentityUrl: "https://www.patreon.com/api/oauth2/v2/identity"
  };
  function sxRosterFreemiumConfig() {
    var c = SX_ROSTER_FREEMIUM_CONFIG;
    if (!c.patreonRedirectUri) {
      try { c.patreonRedirectUri = window.location.origin + window.location.pathname; } catch (e) { c.patreonRedirectUri = ""; }
    }
    return c;
  }
  function sxRosterFreemiumConfigured() {
    var c = sxRosterFreemiumConfig();
    return Boolean(c.patreonClientId && c.patreonClientId.indexOf("REPLACE_WITH_") !== 0 && c.patreonProductId && c.patreonProductId.indexOf("REPLACE_WITH_") !== 0 && c.patreonRedirectUri);
  }

  var SX_ROSTER_WINDOWS_KEY = "sexcapades_roster_windows";
  var SX_ROSTER_OAUTH_STATE_KEY = "sexcapades_patreon_oauth_state";
  var SX_ROSTER_OAUTH_VERIFIER_KEY = "sexcapades_patreon_oauth_verifier";
  var SX_ROSTER_OAUTH_TOKEN_KEY = "sexcapades_patreon_oauth_token";

  function sxRosterReadWindows() {
    try {
      var raw = SexcapadesRuntime.Storage.local.get(SX_ROSTER_WINDOWS_KEY);
      if (!raw) return { v: 1, windows: [] };
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.windows)) return { v: 1, windows: [] };
      return parsed;
    } catch (e) { return { v: 1, windows: [] }; }
  }
  function sxRosterWriteWindows(store) {
    try { SexcapadesRuntime.Storage.local.set(SX_ROSTER_WINDOWS_KEY, JSON.stringify(store)); return true; } catch (e) { return false; }
  }
  function sxRosterNow() { return Date.now(); }
  function sxRosterWindowExpired(w, now) {
    if (!w) return true;
    now = now || sxRosterNow();
    return Boolean(w.expiresAt && now >= w.expiresAt);
  }
  function sxRosterWindowActive(w, now) {
    if (!w) return false;
    now = now || sxRosterNow();
    if (!w.startsAt) return true; /* bought but not yet started: still usable */
    return now < (w.expiresAt || 0);
  }
  function sxRosterWindowFor(rosterKey) {
    var store = sxRosterReadWindows();
    var now = sxRosterNow();
    var found = null;
    store.windows.forEach(function (w) {
      if (w && w.rosterKey === rosterKey && sxRosterWindowActive(w, now)) found = w;
    });
    return found;
  }
  function sxRosterHasWindow(rosterKey) { return Boolean(sxRosterWindowFor(rosterKey)); }
  function sxRosterAvailableWindow() {
    /* An unbound, active window (bought, not yet used on any roster). */
    var store = sxRosterReadWindows();
    var now = sxRosterNow();
    var found = null;
    store.windows.forEach(function (w) {
      if (w && !w.rosterKey && sxRosterWindowActive(w, now)) found = w;
    });
    return found;
  }
  function sxRosterUseWindow(rosterKey) {
    /* Bind an available window to this roster (one-time use: one window
       = one roster) and start its 30-day clock on first use. Returns
       the window, or null if none is available for this roster.
       FALLBACK (if one-time use proves too hard): relax the binding by
       returning the available window without setting rosterKey — the
       window would then serve any roster for its 30 days. */
    var cfg = sxRosterFreemiumConfig();
    var existing = sxRosterWindowFor(rosterKey);
    if (existing) return existing;
    var store = sxRosterReadWindows();
    var now = sxRosterNow();
    var win = null;
    store.windows.forEach(function (w) {
      if (!win && w && !w.rosterKey && sxRosterWindowActive(w, now)) win = w;
    });
    if (!win) return null;
    win.rosterKey = String(rosterKey);
    if (!win.startsAt) {
      win.startsAt = now;
      win.expiresAt = now + cfg.windowDays * 24 * 60 * 60 * 1000;
    }
    sxRosterWriteWindows(store);
    return win;
  }
  function sxRosterRecordPurchase(patreonUserId) {
    /* A verified $5 purchase creates a window (unbound, unstarted).
       It binds to a roster and starts its 30-day clock on first use. */
    var cfg = sxRosterFreemiumConfig();
    var store = sxRosterReadWindows();
    var now = sxRosterNow();
    var win = {
      id: "win-" + now.toString(36) + "-" + Math.floor(Math.random() * 1296).toString(36),
      rosterKey: null,
      createdAt: now,
      startsAt: null,
      expiresAt: null,
      patreonUserId: patreonUserId || null,
      productId: cfg.patreonProductId,
      priceUSD: cfg.priceUSD,
      windowDays: cfg.windowDays
    };
    store.windows.push(win);
    sxRosterWriteWindows(store);
    return win;
  }
  function sxRosterWindowLabel(w) {
    if (!w) return "";
    if (!w.startsAt) return "Registration window ready — 30 days, starts on first use.";
    try {
      var d = new Date(w.expiresAt);
      return "Registration window active until " + d.toLocaleDateString() + ".";
    } catch (e) { return "Registration window active."; }
  }

  /* ---- Counting individuals (the cap counts INDIVIDUALS, not profiles) ----
     A single profile = 1. A couple (a group of 2 individuals) = 2.
     For a live profile id, count leaf (non-group) source individuals
     recursively. For a sample/pack entry, count from its payload:
     a couple entry carries payload.members (an array of two individual
     payloads); anything else counts as 1. */
  function sxRosterLeafCount(profileId, seen) {
    if (!profileId) return 0;
    seen = seen || {};
    if (seen[profileId]) return 0;
    seen[profileId] = true;
    try {
      var rec = (typeof ft !== "undefined" && ft) ? ft[profileId] : null;
      if (rec && rec.kind === "group" && Array.isArray(rec.sourceIds) && rec.sourceIds.length) {
        var total = 0;
        rec.sourceIds.forEach(function (id) { total += sxRosterLeafCount(id, seen); });
        return total;
      }
    } catch (e) { /* fall through: count as a single */ window.SX.sxErrLog("05-roster-freemium:275", e); }
    return 1;
  }
  function sxRosterEntryIndividuals(entry) {
    if (!entry || typeof entry !== "object") return 0;
    var payload = entry.payload || {};
    /* A couple entry: payload.members is an array of the individuals. */
    if (Array.isArray(payload.members) && payload.members.length) {
      var n = 0;
      payload.members.forEach(function (m) {
        if (m && Array.isArray(m.members) && m.members.length) n += m.members.length;
        else n += 1;
      });
      return n;
    }
    /* A live group profile saved as a sample: sourceIds name its members. */
    if (Array.isArray(payload.sourceIds) && payload.sourceIds.length) {
      var seen = {};
      var total = 0;
      payload.sourceIds.forEach(function (id) { total += sxRosterLeafCount(id, seen); });
      return total || 1;
    }
    if (entry.kind === "couple" && Array.isArray(entry.members) && entry.members.length) return entry.members.length;
    return 1;
  }
  function sxRosterIndividualCount(skinId, rosterKey) {
    var api = window.SX.SX_LOCAL_SAMPLES;
    if (!api || typeof api.list !== "function") return 0;
    var list = api.list(skinId || currentSkinId()) || {};
    var total = 0;
    Object.keys(list).forEach(function (k) {
      var e = list[k];
      if (e && e.rosterKey === rosterKey) total += sxRosterEntryIndividuals(e);
    });
    return total;
  }
  function sxRosterIsGrandfathered(skinId, rosterKey) {
    /* A roster over the current free cap: it was built when the cap was
       higher (or with a window). It stays as it is but can't grow. */
    var cfg = sxRosterFreemiumConfig();
    return sxRosterIndividualCount(skinId, rosterKey) > cfg.freeCapIndividuals;
  }

  /* ---- The gate: ADD / REMOVE of roster members ----
     Free roster (at or under the cap): adding up to the cap is free;
     removing is free. Adding beyond the cap needs an active window for
     that roster. Large / grandfathered roster (over the cap): ANY
     membership change (add or remove) needs an active window for that
     roster — its membership is managed through the window. Updating a
     member's own profile (ratings/blurb) is a content update, NOT a
     membership change, and is never gated here (see save() in
     02-samples-rosters.js, which preserves rosterKey on update).
     Returns { allowed, needsWindow, reason }. */
  function sxRosterGate(skinId, rosterKey, newCount) {
    var cfg = sxRosterFreemiumConfig();
    var cap = cfg.freeCapIndividuals;
    var current = sxRosterIndividualCount(skinId, rosterKey);
    if (current > cap) {
      /* Large / grandfathered roster: membership changes need a window. */
      if (sxRosterHasWindow(rosterKey)) return { allowed: true, needsWindow: false, reason: "" };
      return { allowed: false, needsWindow: true, reason: "This roster is over the free cap of " + cap + " individuals, so it stays as it is — buy a registration window ($" + cfg.priceUSD + " · " + cfg.windowDays + " days) to change its membership." };
    }
    if (newCount <= cap) return { allowed: true, needsWindow: false, reason: "" };
    if (newCount > cfg.windowCapIndividuals) return { allowed: false, needsWindow: false, needsChurch: true, reason: "Rosters over " + cfg.windowCapIndividuals + " are the church / large-group tier ($" + cfg.churchPriceUSDPerMonth + "/month — longer enrollment, private Discord voice and subgroups included; the host or organization pays, members never do). The $" + cfg.priceUSD + " registration window covers one roster up to " + cfg.windowCapIndividuals + "." };
    if (sxRosterHasWindow(rosterKey)) return { allowed: true, needsWindow: false, reason: "" };
    return { allowed: false, needsWindow: true, reason: "Adding that would take this roster over the free cap of " + cap + " individuals — buy a registration window ($" + cfg.priceUSD + " · " + cfg.windowDays + " days, one roster up to " + cfg.windowCapIndividuals + ") to add more." };
  }
  function sxRosterGateAdd(skinId, rosterKey, individualsToAdd) {
    var current = sxRosterIndividualCount(skinId, rosterKey);
    return sxRosterGate(skinId, rosterKey, current + (individualsToAdd || 0));
  }
  function sxRosterGateRemove(skinId, rosterKey, individualsToRemove) {
    var current = sxRosterIndividualCount(skinId, rosterKey);
    return sxRosterGate(skinId, rosterKey, current - (individualsToRemove || 0));
  }
  function sxRosterGateImport(skinId, rosterKey, packIndividuals) {
    /* A pack import REPLACES the roster's membership, so the gate is on
       the resulting size (the pack's total individuals). If the roster
       is currently large, any membership change needs a window. */
    var cfg = sxRosterFreemiumConfig();
    var current = sxRosterIndividualCount(skinId, rosterKey);
    if (current > cfg.freeCapIndividuals) {
      if (sxRosterHasWindow(rosterKey)) return { allowed: true, needsWindow: false, reason: "" };
      return { allowed: false, needsWindow: true, reason: "This roster is over the free cap of " + cfg.freeCapIndividuals + " individuals, so it stays as it is — buy a registration window ($" + cfg.priceUSD + " · " + cfg.windowDays + " days) to change its membership." };
    }
    if (packIndividuals > cfg.windowCapIndividuals) return { allowed: false, needsWindow: false, needsChurch: true, reason: "That roster pack holds " + packIndividuals + " individuals — over " + cfg.windowCapIndividuals + " is the church / large-group tier ($" + cfg.churchPriceUSDPerMonth + "/month, private Discord voice included)." };
    if (packIndividuals <= cfg.freeCapIndividuals) return { allowed: true, needsWindow: false, reason: "" };
    if (sxRosterHasWindow(rosterKey)) return { allowed: true, needsWindow: false, reason: "" };
    return { allowed: false, needsWindow: true, reason: "That roster pack holds " + packIndividuals + " individuals — over the free cap of " + cfg.freeCapIndividuals + ". Buy a registration window ($" + cfg.priceUSD + " · " + cfg.windowDays + " days) to load it." };
  }

  function sxRosterEnsureGate(skinId, rosterKey, newCount) {
    /* Check the gate; if it is blocked only for want of a window and
       the creator has an available (unbound) window, bind it to this
       roster (one-time use) and re-check. Returns the final gate. */
    var g = sxRosterGate(skinId, rosterKey, newCount);
    if (g.allowed) return g;
    if (g.needsWindow && sxRosterAvailableWindow()) {
      sxRosterUseWindow(rosterKey);
      g = sxRosterGate(skinId, rosterKey, newCount);
    }
    return g;
  }

