  /* ---- Patreon OAuth (PKCE) ----
     No client secret in the app. The flow:
     1. startPatreonOAuth(): make a code_verifier + code_challenge
        (SHA-256, base64url), save the verifier + a random state in
        sessionStorage, and send the browser to Patreon's authorize page.
     2. On return the app loads with ?code=...&state=... — the boot
        handler below exchanges the code for an access token (POST to
        the token endpoint with the code_verifier; no secret), then
        checks the purchase and records a window.
     3. checkPatreonPurchase(token): GET the Patreon identity API with
        the token and look for the configured one-off product among the
        buyer's memberships / entitlements. If found, record a window.
     VERIFICATION STEP STILL OWED (needs the real IDs): the exact field
     that carries a one-off product purchase in Patreon's member-facing
     API must be confirmed once the real product exists. The matcher
     below checks the documented membership/entitlement fields; if the
     product does not appear there, the check fails closed (no window)
     and the API response is logged to the console for diagnosis. */
  function sxRosterBase64Url(bytes) {
    var bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    var b64 = (typeof btoa === "function") ? btoa(bin) : "";
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function sxRosterRandomString(len) {
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
    var out = "";
    try {
      var arr = new Uint8Array(len);
      (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(arr) : null;
      for (var i = 0; i < len; i++) out += chars.charAt(arr[i] % chars.length);
      if (out.length === len) return out;
    } catch (e) { /* fall through to Math.random */ window.SX.sxErrLog("05-roster-freemium:409", e); }
    out = "";
    for (var j = 0; j < len; j++) out += chars.charAt(Math.floor(Math.random() * chars.length));
    return out;
  }
  function sxRosterSha256Base64Url(text) {
    try {
      var subtle = window.crypto && window.crypto.subtle;
      if (!subtle) return Promise.resolve(null);
      var data = new TextEncoder().encode(text);
      return subtle.digest("SHA-256", data).then(function (hash) {
        return sxRosterBase64Url(new Uint8Array(hash));
      });
    } catch (e) { return Promise.resolve(null); }
  }
  function sxPatreonStartOAuth() {
    var cfg = sxRosterFreemiumConfig();
    if (!sxRosterFreemiumConfigured()) {
      rosterToast("The registration window isn't for sale yet — the Patreon product still needs to be created. Check back soon.");
      return false;
    }
    var verifier = sxRosterRandomString(64);
    var state = sxRosterRandomString(32);
    try {
      SexcapadesRuntime.Storage.session.set(SX_ROSTER_OAUTH_VERIFIER_KEY, verifier);
      SexcapadesRuntime.Storage.session.set(SX_ROSTER_OAUTH_STATE_KEY, state);
    } catch (e) { rosterToast("Your browser would not store the login — try again."); return false; }
    sxRosterSha256Base64Url(verifier).then(function (challenge) {
      if (!challenge) { rosterToast("Your browser can't do the secure login — try a newer browser."); return; }
      var url = cfg.patreonAuthorizeUrl
        + "?response_type=code"
        + "&client_id=" + encodeURIComponent(cfg.patreonClientId)
        + "&redirect_uri=" + encodeURIComponent(cfg.patreonRedirectUri)
        + "&scope=" + encodeURIComponent(cfg.patreonScopes)
        + "&state=" + encodeURIComponent(state)
        + "&code_challenge=" + encodeURIComponent(challenge)
        + "&code_challenge_method=S256";
      window.location.assign(url);
    });
    return true;
  }
  function sxPatreonExchangeCode(code) {
    var cfg = sxRosterFreemiumConfig();
    var verifier = null;
    try { verifier = SexcapadesRuntime.Storage.session.get(SX_ROSTER_OAUTH_VERIFIER_KEY); } catch (e) { verifier = null; }
    if (!verifier) return Promise.resolve(null);
    var body = "grant_type=authorization_code"
      + "&code=" + encodeURIComponent(code)
      + "&redirect_uri=" + encodeURIComponent(cfg.patreonRedirectUri)
      + "&client_id=" + encodeURIComponent(cfg.patreonClientId)
      + "&code_verifier=" + encodeURIComponent(verifier);
    return fetch(cfg.patreonTokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body
    }).then(function (r) {
      if (!r.ok) throw new Error("token exchange failed");
      return r.json();
    }).then(function (tok) {
      if (!tok || !tok.access_token) return null;
      try { SexcapadesRuntime.Storage.session.set(SX_ROSTER_OAUTH_TOKEN_KEY, tok.access_token); } catch (e) { /* token kept in memory only */ window.SX.sxErrLog("05-roster-freemium:469", e); }
      try {
        SexcapadesRuntime.Storage.session.remove(SX_ROSTER_OAUTH_VERIFIER_KEY);
        SexcapadesRuntime.Storage.session.remove(SX_ROSTER_OAUTH_STATE_KEY);
      } catch (e) { /* non-fatal */ window.SX.sxErrLog("05-roster-freemium:473", e); }
      return tok.access_token;
    }).catch(function () { return null; });
  }
  function sxPatreonFindPurchase(identityJson) {
    /* Look for the configured one-off product among the buyer's
       memberships / entitlements. Checks the documented member-facing
       fields (currently_entitled_tiers, benefits, and any id that
       equals the product ID). VERIFICATION STEP: confirm the exact
       field once the real product exists — if the product does not
       appear in these fields, this fails closed (no window) and the
       response is logged for diagnosis. */
    var cfg = sxRosterFreemiumConfig();
    var want = String(cfg.patreonProductId || "");
    if (!want || !identityJson || typeof identityJson !== "object") return false;
    var found = false;
    var visit = function (node, depth) {
      if (found || !node || typeof node !== "object" || depth > 6) return;
      if (Array.isArray(node)) { node.forEach(function (x) { visit(x, depth + 1); }); return; }
      Object.keys(node).forEach(function (k) {
        var v = node[k];
        if ((k === "id" || k === "product_id" || k === "productId") && String(v) === want) found = true;
        if (v && typeof v === "object") visit(v, depth + 1);
      });
    };
    visit(identityJson, 0);
    return found;
  }
  function sxPatreonCheckPurchase(accessToken) {
    var cfg = sxRosterFreemiumConfig();
    var url = cfg.patreonIdentityUrl
      + "?include=memberships"
      + "&fields%5Bmember%5D=patron_status,pledge_relationship_start,currently_entitled_tiers"
      + "&fields%5Buser%5D=full_name";
    return fetch(url, { headers: { "Authorization": "Bearer " + accessToken } })
      .then(function (r) {
        if (!r.ok) throw new Error("identity check failed");
        return r.json();
      })
      .then(function (json) {
        var userId = (json && json.data && json.data.id) ? String(json.data.id) : null;
        var bought = sxPatreonFindPurchase(json);
        if (!bought) {
          try { console.log("[roster-freemium] Patreon purchase check: product not found in identity response.", json); } catch (e) { /* log only */ window.SX.sxErrLog("05-roster-freemium:516", e); }
        }
        return { bought: bought, userId: userId };
      })
      .catch(function () { return { bought: false, userId: null }; });
  }
  /* The buy link for the two-step flow (2026-11-27): the purchase-framed
     error toasts point here so the user can buy the $5 window on
     Patreon, then come back and verify. */
  function sxRosterBuyLink() {
    var cfg = sxRosterFreemiumConfig();
    return { href: cfg.patreonProductUrl || "https://www.patreon.com/posts/roster-window-30-176571871", text: "Buy the $5 window on Patreon" };
  }
  function sxPatreonHandleOAuthReturn() {
    /* Called at boot. If the app loaded with ?code=...&state=... from
       Patreon, verify the state, exchange the code, check the purchase,
       and record a window. Cleans the code out of the URL afterwards. */
    var params = null;
    try { params = new URLSearchParams(window.location.search || ""); } catch (e) { return; }
    var code = params.get("code");
    var state = params.get("state");
    if (!code) return;
    var savedState = null;
    try { savedState = SexcapadesRuntime.Storage.session.get(SX_ROSTER_OAUTH_STATE_KEY); } catch (e) { savedState = null; }
    if (!state || !savedState || state !== savedState) {
      rosterToast("That Patreon login did not confirm a $5 registration window purchase. Buy the $5 window on Patreon first, then try again.", sxRosterBuyLink());
      return;
    }
    var cleanUrl = function () {
      try {
        var u = new URL(window.location.href);
        u.searchParams.delete("code");
        u.searchParams.delete("state");
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      } catch (e) { /* the code staying in the URL is harmless: single-use */ window.SX.sxErrLog("05-roster-freemium:550", e); }
    };
    sxPatreonExchangeCode(code).then(function (token) {
      cleanUrl();
      if (!token) { rosterToast("Patreon would not confirm a $5 registration window purchase for that login. Buy the $5 window on Patreon first, then try again.", sxRosterBuyLink()); return; }
      return sxPatreonCheckPurchase(token);
    }).then(function (res) {
      if (!res) return;
      if (res.bought) {
        sxRosterRecordPurchase(res.userId);
        rosterToast("Registration window bought — 30 days, starting when you first use it on a roster. Add members or re-open a roster to use it.");
        if (typeof sxRosterRefreshBuyButton === "function") sxRosterRefreshBuyButton();
      } else {
        rosterToast("Patreon did not show that $5 registration window purchase. If you just bought it, wait a moment and try the login again — or buy the $5 window on Patreon first.", sxRosterBuyLink());
      }
    });
  }

  /* ---- UI: buy link + verify submenu (two-step, 2026-11-27, Jason) ----
     The add menu carries a split row: the buy link itself (an anchor to
     the Patreon product) plus a "Verify…" toggle that opens a drill-in
     submenu with "Verify my purchase" (the OAuth check). Buying comes
     first, verifying second — the old single button ran the OAuth check
     before the user had bought anything, which read backwards. The row
     is a grid item in #profileAddMenu; the submenu is a sibling of the
     add menu (like the roster submenus) and is registered in
     window.SX.SX_SAMPLE_SUBMENUS so 06d's close/refresh paths treat it
     like the others. The row is destroyed by menu rebuilds, so ensure
     drops the orphaned submenu too and recreates the pair fresh — the
     wire hook then binds exactly once per element pair. */
  function sxRosterBuyButtonEl() { return document.getElementById("rosterWindowChoice"); }
  function sxRosterVerifyToggleEl() { return document.getElementById("rosterWindowVerifyToggle"); }
  function sxRosterWindowMenuEl() { return document.getElementById("rosterWindowMenu"); }
  function sxRosterWindowMenuBackEl() { return document.getElementById("rosterWindowMenuBack"); }
  function sxRosterRemoveRosterWindowMenu(menu) {
    menu = menu || sxRosterWindowMenuEl();
    if (!menu) return;
    var reg = window.SX.SX_SAMPLE_SUBMENUS || [];
    var ix = reg.indexOf(menu);
    if (ix >= 0) reg.splice(ix, 1);
    if (menu.parentElement) menu.remove();
  }
  function sxRosterWireRosterWindowMenu() {
    var toggle = sxRosterVerifyToggleEl();
    var menu = sxRosterWindowMenuEl();
    var back = sxRosterWindowMenuBackEl();
    if (!toggle || !menu || menu.__sxRosterWired) return;
    var wire = (typeof window.SX.SX_WIRE_SAMPLE_SUBMENU === "function") ? window.SX.SX_WIRE_SAMPLE_SUBMENU : null;
    if (!wire) return;
    menu.__sxTrigger = toggle;
    wire(toggle, menu, back);
    menu.__sxRosterWired = true;
  }
  function sxRosterRefreshBuyButton() {
    var link = sxRosterBuyButtonEl();
    if (!link) return;
    var toggle = sxRosterVerifyToggleEl();
    var verifyBtn = document.getElementById("rosterWindowVerify");
    var cfg = sxRosterFreemiumConfig();
    var store = sxRosterReadWindows();
    var now = sxRosterNow();
    var active = null, ready = null;
    store.windows.forEach(function (w) {
      if (!w) return;
      if (w.startsAt && sxRosterWindowActive(w, now)) active = w;
      else if (!w.startsAt && sxRosterWindowActive(w, now)) ready = w;
    });
    var label, disabled;
    if (active) { label = "Registration window: " + sxRosterWindowLabel(active); disabled = true; }
    else if (ready) { label = "Registration window ready — 30 days, starts on first use"; disabled = true; }
    else { label = "Buy a registration window — $" + cfg.priceUSD + " · " + cfg.windowDays + " days · up to " + cfg.windowCapIndividuals; disabled = false; }
    link.textContent = label;
    if (disabled) { link.setAttribute("aria-disabled", "true"); link.classList.add("is-disabled"); }
    else { link.removeAttribute("aria-disabled"); link.classList.remove("is-disabled"); }
    if (toggle) toggle.disabled = disabled;
    if (verifyBtn) verifyBtn.disabled = disabled;
  }
  function sxRosterEnsureBuyButton() {
    var addMenu = document.getElementById("profileAddMenu");
    if (!addMenu) { sxRosterRefreshBuyButton(); return; }
    if (document.getElementById("rosterWindowChoice")) {
      sxRosterWireRosterWindowMenu();
      sxRosterRefreshBuyButton();
      return;
    }
    /* The row was destroyed by a menu rebuild. Drop the orphaned
       submenu too (its trigger is gone) so the pair is recreated
       fresh with exactly-once wiring. */
    sxRosterRemoveRosterWindowMenu();
    var cfg = sxRosterFreemiumConfig();
    var productUrl = cfg.patreonProductUrl || "https://www.patreon.com/posts/roster-window-30-176571871";
    var row = document.createElement("div");
    row.id = "rosterWindowRow";
    row.className = "roster-window-row";
    var link = document.createElement("a");
    link.id = "rosterWindowChoice";
    link.className = "roster-window-buy";
    link.setAttribute("role", "menuitem");
    link.href = productUrl;
    link.target = "_blank";
    link.rel = "noopener";
    link.addEventListener("click", function (e) {
      if (link.getAttribute("aria-disabled") === "true") e.preventDefault();
    });
    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.id = "rosterWindowVerifyToggle";
    toggle.className = "roster-window-verify-toggle";
    toggle.setAttribute("role", "menuitem");
    toggle.setAttribute("aria-haspopup", "menu");
    toggle.setAttribute("aria-expanded", "false");
    toggle.textContent = "Verify…";
    row.appendChild(link);
    row.appendChild(toggle);
    addMenu.appendChild(row);
    /* Drill-in submenu: "Verify my purchase" (the OAuth check). */
    var menu = document.createElement("div");
    menu.id = "rosterWindowMenu";
    menu.className = "profile-add-menu profile-sample-menu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", "Registration window");
    menu.hidden = true;
    var back = document.createElement("button");
    back.type = "button";
    back.id = "rosterWindowMenuBack";
    back.className = "sample-menu-back";
    back.setAttribute("role", "menuitem");
    back.textContent = "‹ Back";
    menu.appendChild(back);
    var verify = document.createElement("button");
    verify.type = "button";
    verify.id = "rosterWindowVerify";
    verify.setAttribute("role", "menuitem");
    verify.textContent = "Verify my purchase";
    verify.addEventListener("click", function () { sxPatreonStartOAuth(); });
    menu.appendChild(verify);
    if (addMenu.parentElement) addMenu.parentElement.appendChild(menu);
    else document.body.appendChild(menu);
    menu.__sxTrigger = toggle;
    (window.SX.SX_SAMPLE_SUBMENUS = window.SX.SX_SAMPLE_SUBMENUS || []).push(menu);
    sxRosterWireRosterWindowMenu();
    sxRosterRefreshBuyButton();
  }
  function sxRosterBlockedToast(gate) {
    /* The gate blocked a membership change. Show the reason and offer
       the purchase as the way through (a second click starts OAuth). */
    rosterToast(gate.reason + " Open “Buy a registration window” in the add menu — buy it on Patreon, then choose “Verify my purchase” there.");
  }

  /* ---- Public API (called from 02-samples-rosters.js, 03-taxonomy-loader-layout.js, 06d3-profile-about.js) ---- */
  window.SX.SX_ROSTER_FREEMIUM = {
    config: sxRosterFreemiumConfig,
    configured: sxRosterFreemiumConfigured,
    individualsOf: sxRosterEntryIndividuals,
    leafCount: sxRosterLeafCount,
    count: sxRosterIndividualCount,
    isGrandfathered: sxRosterIsGrandfathered,
    gate: sxRosterGate,
    gateAdd: sxRosterGateAdd,
    gateRemove: sxRosterGateRemove,
    gateImport: sxRosterGateImport,
    ensureGate: sxRosterEnsureGate,
    hasWindow: sxRosterHasWindow,
    useWindow: sxRosterUseWindow,
    availableWindow: sxRosterAvailableWindow,
    windowLabel: sxRosterWindowLabel,
    startPurchase: sxPatreonStartOAuth,
    handleOAuthReturn: sxPatreonHandleOAuthReturn,
    ensureBuyButton: sxRosterEnsureBuyButton,
    refreshBuyButton: sxRosterRefreshBuyButton,
    blockedToast: sxRosterBlockedToast
  };

  /* Boot: handle a Patreon OAuth return (if this load came back from
     Patreon with ?code=...) and make sure the buy button exists. */
  try { sxPatreonHandleOAuthReturn(); } catch (e) { try { console.error("[roster-freemium] OAuth return handler failed:", e); } catch (_) { /* best-effort: never break boot */ window.SX.sxErrLog("05-roster-freemium:725", _); } }
  try { sxRosterEnsureBuyButton(); } catch (e) { /* the menu may not exist yet; refreshSampleMenu rebuilds it */ window.SX.sxErrLog("05-roster-freemium:726", e); }
