/* ---- inline block 1 (document order) ---- */

      /* GATE APP HEADER — About dialog. (Avatar music demoted to /songbook/ 2026-12-17.)
         Self-contained; does not import the app bundle. The verse is the
         app's hypermap verse (avatar-music.js TABLE "hypermap"). The mp3s
         are not in the repo yet (Jason adds them from his machine), so a
         missing file is a quiet no-op: the button returns to idle, no
         crash, no console error storm. */
      (function () {
        "use strict";
        /* ---- About dialog ---- */
        var aboutBtn = document.getElementById("gateAppAboutBtn");
        var aboutDlg = document.getElementById("gateAboutDialog");
        var aboutClose = document.getElementById("gateCloseAbout");
        if (aboutClose && aboutDlg) {
          aboutClose.addEventListener("click", function () { aboutDlg.close(); });
        }
        if (aboutDlg) {
          aboutDlg.addEventListener("click", function (e) {
            if (e.target === aboutDlg) aboutDlg.close();
          });
        }

        /* Songbook demoted 2026-12-17: avatar is a plain link to /songbook/; no player here. */
      })();

    
/* ---- inline block 2 (document order) ---- */

      (function () {
        var funnelEndpoint = '/hosted/api/collect.php';
        var incomingSearchParams = new URLSearchParams(window.location.search);
        var incomingUtmSource = incomingSearchParams.get('utm_source') || '';
        var isFlyerReferral = incomingSearchParams.get('src') === 'flyer';
        var ageGate = document.getElementById('ageGate');
        var destinationMenu = document.getElementById('destinationMenu');
        var enterButton = document.getElementById('enterButton');
        var appViewTrigger = document.getElementById('appViewTrigger');
        var appViewMenu = document.getElementById('appViewMenu');

        try {
          window.sessionStorage.setItem('sexcapades_utm_source', incomingUtmSource);
        } catch (storageError) {
          // Continue without persistence when browser storage is unavailable.
        }

        function createBrowserUuid() {
          if (window.crypto && typeof window.crypto.randomUUID === 'function') {
            return window.crypto.randomUUID();
          }

          return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (character) {
            var randomValue = Math.random() * 16 | 0;
            var replacement = character === 'x' ? randomValue : (randomValue & 3 | 8);
            return replacement.toString(16);
          });
        }

        function getBrowserUuid() {
          var browserUuid = '';

          try {
            browserUuid = window.localStorage.getItem('sexcapades_uuid') || '';
            if (!browserUuid) {
              browserUuid = createBrowserUuid();
              window.localStorage.setItem('sexcapades_uuid', browserUuid);
            }
          } catch (storageError) {
            browserUuid = createBrowserUuid();
          }

          return browserUuid;
        }

        function getStoredUtmSource() {
          try {
            return window.sessionStorage.getItem('sexcapades_utm_source') || '';
          } catch (storageError) {
            return incomingUtmSource;
          }
        }

        /* Per-skin analytics (2026-11-18): the gate-passed event carries
           the current skin id. Resolved from the gate's own skin prefix
           (hostname, with the ?skin= override — see the GATE_SKINS block
           below; this function runs after that block, so the prefix is
           set), falling back to the hostname directly so the field is
           never missing. A vanilla skin sends no gate-passed event at
           all (no gate to pass), so in practice this is "sexcapades";
           the field is here so the record is complete and the bundle's
           gate-passed event and this one share the same shape. */
        var GATE_SKIN_IDS = (typeof window !== "undefined" && window.__SX_HOSTNAME_SKINS) || {};
        function gateAnalyticsSkin() {
          try {
            if (typeof gateSkinPrefix === "string" && GATE_SKIN_IDS[gateSkinPrefix]) return GATE_SKIN_IDS[gateSkinPrefix];
            var host = window.location.hostname.toLowerCase();
            if (host === "sexcapades.io" || host === "www.sexcapades.io") return "sexcapades";
            if (/\.capades\.io$/.test(host) && GATE_SKIN_IDS[host.split(".")[0]]) return GATE_SKIN_IDS[host.split(".")[0]];
          } catch (e) { /* default below */ }
          return "sexcapades";
        }

        function sendGatePassedEvent() {
          var payload = JSON.stringify({
            action: 'event',
            uuid: getBrowserUuid(),
            event_type: 'gate_passed',
            utm_source: getStoredUtmSource(),
            skin: gateAnalyticsSkin()
          });

          if (navigator.sendBeacon) {
            try {
              if (navigator.sendBeacon(funnelEndpoint, new Blob([payload], { type: 'application/json' }))) return;
            } catch (beaconError) {
              // Fall through to a keepalive fetch.
            }
          }

          fetch(funnelEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
            keepalive: true
          }).catch(function () {
            // Tracking must never interrupt navigation.
          });
        }

        var destinationUrls = {
          app: '/hosted/app.html',
          companion: '/hosted/companion.html',
          guide: '/hosted/companion.html',
          flyer: '/hosted/flyer.html',
          faq: '/hosted/faq.html',
          quickstart: '/hosted/quickstart.html',
          'how-it-works': '/hosted/how-it-works.html'
        };

        // Guide sections: a guide deep link may name a section after the
        // page (guide/scene-sentinel), and a bare section hashtag
        // (scene-sentinel) is a guide section too. The section is a single
        // safe anchor (letters, digits, hyphens); companion.html itself ignores
        // unknown anchors and shows the contents page, so this cannot
        // misdirect — the URL stays on one of our own hosts, and the gate still
        // runs first before any of these destinations are followed.
        var guideSectionPattern = /^[a-z0-9][a-z0-9_-]*$/i;

        function getDeepLinkDestination() {
          var fragment = window.location.hash.slice(1);
          var segments;
          var page;
          var subroute;

          if (!fragment || fragment.indexOf('#') !== -1) return '';

          segments = fragment.split('/');
          page = segments.shift().toLowerCase();

          // A bare section hashtag is a guide section (e.g. #scene-sentinel
          // opens the Sentinel section of the guide after the gate passes).
          if (!Object.prototype.hasOwnProperty.call(destinationUrls, page)) {
            if (segments.length) return '';
            if (!guideSectionPattern.test(page)) return '';
            return destinationUrls.companion + '#' + page;
          }
          if (!segments.length) return destinationUrls[page];

          if (page === 'companion' || page === 'guide') {
            subroute = segments.join('/');
            if (!guideSectionPattern.test(subroute)) return '';
            return destinationUrls.companion + '#' + subroute;
          }

          if (page !== 'app') return '';

          subroute = segments.join('/');
          if (!/^[a-z0-9][a-z0-9/_-]*$/i.test(subroute)) return '';

          return destinationUrls.app + '#app/' + subroute;
        }

        // The app bounces unverified visitors here with ?return=<the app URL
        // they came from>. Honor it after verification, but only for same-site
        // HTTPS URLs and never back to this gate page itself, so the parameter
        // can't be abused as an open redirect or restart the loop.
        function getReturnDestination() {
          var raw;
          var parsed;

          try {
            raw = new URLSearchParams(window.location.search).get('return');
          } catch (searchError) {
            return '';
          }

          if (!raw) return '';

          try {
            // The app sends a same-site path (`/qa/app.html?...`), not an
            // absolute URL. Resolve that against this page before the
            // host check; an unbased URL() rejects every relative return.
            parsed = new URL(raw, window.location.origin);
          } catch (parseError) {
            return '';
          }

          // A same-origin return stays put, including http://localhost.
          // Anything else must be https on one of our hosts, so the
          // parameter can't be abused as an open redirect.
          var sameOrigin = parsed.origin === window.location.origin;
          if (!sameOrigin && parsed.protocol !== 'https:') return '';
          if (!sameOrigin && parsed.hostname !== 'sexcapades.io' && parsed.hostname !== 'www.sexcapades.io' && !/(^|\.)capades\.io$/i.test(parsed.hostname)) return '';
          if (parsed.username || parsed.password) return '';
          if (/\/gate\.html$/i.test(parsed.pathname) || parsed.pathname === '/hosted/gate.html') return '';

          return parsed.href;
        }

        function markAgeVerified() {
          try {
            window.localStorage.setItem('sexcapades_age_verified', 'true');
            window.localStorage.setItem('sexcapades_age_verified_at', new Date().toISOString());
          } catch (storageError) {
            // Storage can be unavailable (private mode); the cookie below still remembers this visit's pass.
          }

          try {
            // Both an Expires date and Max-Age: some browsers/webviews drop a
            // cookie that carries only one of the two lifetime attributes.
            var cookieValue = 'sexcapades_age_verified=1' +
              '; Expires=' + new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toUTCString() +
              '; Max-Age=31536000; Path=/; SameSite=Lax';
            // Share the pass between the apex domain and www (and any other
            // subdomain): a host-only cookie set on one is invisible to the other.
            if (/(^|\.)sexcapades\.io$/i.test(window.location.hostname)) {
              cookieValue += '; Domain=sexcapades.io';
            }
            if (window.location.protocol === 'https:') cookieValue += '; Secure';
            document.cookie = cookieValue;
          } catch (cookieError) {
            // Cookies can be unavailable too; the gate still works for this visit.
          }
        }

        function hasAgeVerifiedCookie() {
          try {
            return document.cookie.split(';').some(function (part) {
              return part.trim() === 'sexcapades_age_verified=1';
            });
          } catch (cookieError) {
            return false;
          }
        }

        function hasPreviousGatePass() {
          if (hasAgeVerifiedCookie()) return true;

          try {
            return window.localStorage.getItem('sexcapades_age_verified') === 'true' ||
              Boolean(window.localStorage.getItem('sexcapades_uuid'));
          } catch (storageError) {
            return false;
          }
        }

        function revealDestinations() {
          ageGate.classList.add('is-confirmed');
          ageGate.removeAttribute('aria-labelledby');
          ageGate.setAttribute('aria-label', isVanillaSkinGate ? (GATE_SKINS[gateSkinPrefix][0] + ' destinations') : 'Sexcapades destinations');
          destinationMenu.classList.add('is-visible');
          destinationMenu.setAttribute('aria-hidden', 'false');
          if (enterButton) enterButton.setAttribute('aria-expanded', 'true');
        }


        // Skin-aware gate (consolidated gate, 2026-11-17): this page is the
        // front door for every skin, not just Sexcapades. The skin is read
        // from the hostname prefix. A ?skin= override applies on every host
        // except a sex host — it can never override the age gate — including
        // flex, localhost, and a vanilla skin host, so a site-relative picker
        // link stays on the origin you are already browsing. A vanilla skin
        // has no age gate: the init flow below
        // reveals the destinations straight away, no verification is
        // recorded and no gate-passed event is sent, because there is no
        // gate to pass. A sex host runs the age gate as before. Any other
        // host (localhost, unknown) with no ?return= is sent to the picker.
        var GATE_SKINS = (typeof window !== "undefined" && window.__SX_GATE_SKINS) || {};
        var gateSkinPrefix = "";
        try {
          var gateHost = window.location.hostname.toLowerCase();
          if (/\.capades\.io$/.test(gateHost)) gateSkinPrefix = gateHost.split(".")[0];
          else if (gateHost === "sexcapades.io" || gateHost === "www.sexcapades.io") gateSkinPrefix = "sex";
        } catch (e) { gateSkinPrefix = ""; }
        if (gateSkinPrefix !== "sex") {
          try {
            var skinParam = new URLSearchParams(window.location.search).get("skin");
            if (skinParam && GATE_SKINS[skinParam.toLowerCase()]) gateSkinPrefix = skinParam.toLowerCase();
          } catch (e) { /* no override; fall through to the picker redirect */ }
        }
        var isVanillaSkinGate = !!(gateSkinPrefix && GATE_SKINS[gateSkinPrefix] && gateSkinPrefix !== "sex");
        if (isVanillaSkinGate) {
          var skinName = GATE_SKINS[gateSkinPrefix][0];
          var skinBrand = GATE_SKINS[gateSkinPrefix][1];
          try { document.title = skinBrand; } catch (e) { /* title stays */ }
          var siteTitle = document.querySelector(".site-title");
          if (siteTitle) siteTitle.textContent = skinName;
          var headerNote = document.querySelector(".site-header-note");
          if (headerNote) headerNote.style.display = "none";
          var aboutBtn = document.getElementById("gateAppAboutBtn");
          if (aboutBtn) aboutBtn.textContent = skinBrand;
          destinationMenu.setAttribute("aria-label", skinName + " destinations");
          // About dialog skinning (2026-11-18): the dialog is static
          // Sexcapades copy in the HTML, like the app About. Skin it at
          // runtime the same way the app does — title from the skin
          // brand, description from the skin JSON's `about` field. The
          // tally brand swaps to Flex.Capades.IO on vanilla (the app's
          // rule). The sex gate never runs this branch, so its copy is
          // unchanged by construction.
          var gateAboutTitle = document.getElementById("gateAboutTitle");
          if (gateAboutTitle) gateAboutTitle.textContent = "About " + skinBrand;
          var gateCloseAbout = document.getElementById("gateCloseAbout");
          if (gateCloseAbout) gateCloseAbout.setAttribute("aria-label", "Close About " + skinBrand);
          document.querySelectorAll(".sx-tally-brand").forEach(function (b) { b.textContent = "Flex.Capades.IO"; });
          // Description: fetch the skin JSON (same relative path the app
          // uses from /hosted/) and write its `about` field, the skin
          // name in a leading .sx-brand span. Any failure — fetch error
          // or no `about` field — leaves the hardcoded Sexcapades copy.
          (function () {
            var descEl = document.getElementById("gateAboutDescription");
            if (!descEl) return;
            var skinId = skinName.toLowerCase();
            fetch("data/skins/" + skinId + ".json").then(function (r) {
              if (!r.ok) throw new Error("skin file not found: data/skins/" + skinId + ".json");
              return r.json();
            }).then(function (data) {
              var aboutText = data && typeof data.about === "string" ? data.about : "";
              if (!aboutText) return;
              var tail = aboutText;
              if (tail.indexOf(skinName) === 0) tail = tail.slice(skinName.length);
              descEl.innerHTML = "";
              var nameSpan = document.createElement("span");
              nameSpan.className = "sx-brand";
              nameSpan.textContent = skinName;
              descEl.appendChild(nameSpan);
              descEl.appendChild(document.createTextNode(tail));
            }).catch(function () { /* keep the static Sexcapades copy */ });
          })();
          // The compare page exists only for skins with comparison data
          // (Sexcapades and Poliscapades). Hide the gate's Compare link
          // on every other skin. (Jason, 2026-11-17.)
          if (gateSkinPrefix !== "polis") {
            var compareItem = document.getElementById("gateCompareLinkItem");
            if (compareItem) compareItem.style.display = "none";
          }
        } else if (gateSkinPrefix === "flex" || window.__SX_IS_PICKER) {
          try { document.title = "Flexcapades — Talk to a Map"; } catch (e) {}
          var aboutBtn = document.getElementById("gateAppAboutBtn");
          if (aboutBtn) aboutBtn.textContent = "Flex.Capades.IO";
          destinationMenu.setAttribute("aria-label", "Flexcapades destinations");
          var gateAboutTitle = document.getElementById("gateAboutTitle");
          if (gateAboutTitle) gateAboutTitle.textContent = "About Flex.Capades.IO";
          var gateCloseAbout = document.getElementById("gateCloseAbout");
          if (gateCloseAbout) gateCloseAbout.setAttribute("aria-label", "Close About Flex.Capades.IO");
          document.querySelectorAll(".sx-tally-brand").forEach(function (b) { b.textContent = "Flex.Capades.IO"; });
          var compareItem = document.getElementById("gateCompareLinkItem");
          if (compareItem) compareItem.style.display = "none";
          revealDestinations();
        } else if (gateSkinPrefix !== "sex") {
          var hasReturn = false;
          try { hasReturn = !!new URLSearchParams(window.location.search).get("return"); } catch (e) { hasReturn = false; }
          if (!hasReturn) window.location.replace("/picker.html");
        }

        if (!isVanillaSkinGate && (gateSkinPrefix === "sex" || !gateSkinPrefix)) {
          var c2 = document.getElementById("mapCenterLine2");
          if (c2) c2.textContent = "DESIRES";
          var l1 = document.getElementById("mapLeaf1");
          if (l1) l1.textContent = "WHAT I WANT";
          var l2 = document.getElementById("mapLeaf2");
          if (l2) l2.textContent = "MY LIMITS";
        }

        // When this host does not already name the skin (flex, localhost,
        // or a different vanilla subdomain), carry it onto the app links.
        // The app's ?skin= value is the full id (aesthcapades), which is
        // the gate's display name lowercased. A sex host already selects
        // Sexcapades, so its links stay bare.
        (function stampSkinOnAppLinks() {
          if (!gateSkinPrefix || !GATE_SKINS[gateSkinPrefix]) return;
          var host = "";
          try { host = window.location.hostname.toLowerCase(); } catch (e) { host = ""; }
          var hostPrefix = "";
          if (host === "sexcapades.io" || host === "www.sexcapades.io" || host === "sex.capades.io" || host === "www.sex.capades.io") hostPrefix = "sex";
          else if (/\.capades\.io$/.test(host)) hostPrefix = host.split(".")[0];
          if (hostPrefix === gateSkinPrefix) return;
          var q = "skin=" + encodeURIComponent(GATE_SKINS[gateSkinPrefix][0].toLowerCase());
          destinationUrls.app = "/hosted/app.html?" + q;
          document.querySelectorAll('a[href*="/hosted/app.html"]').forEach(function (a) {
            var href = a.getAttribute("href") || "";
            var hash = "";
            var i = href.indexOf("#");
            if (i >= 0) { hash = href.slice(i); href = href.slice(0, i); }
            if (href.indexOf("skin=") === -1) href += (href.indexOf("?") >= 0 ? "&" : "?") + q;
            a.setAttribute("href", href + hash);
          });
        })();

        var initialDeepLinkDestination = getDeepLinkDestination();
        var previousGatePass = hasPreviousGatePass();

        // A vanilla skin has no age gate: the gate page is the skin's front
        // door, so the destinations open straight away. No verification is
        // recorded and no gate-passed event is sent — there is no gate to pass.
        if (isVanillaSkinGate) revealDestinations();

        // Self-heal: if either store kept the pass, rewrite both. A returning
        // visitor whose cookie survived but whose localStorage was cleared (or
        // the reverse) would otherwise lose the gate skip the next time the
        // surviving store is cleared too.
        if (previousGatePass) markAgeVerified();

        // A returning visitor bounced here by the app carries a return URL
        // with verified=1: send them straight back before any other branch.
        if (previousGatePass) {
          var returnDestination = getReturnDestination();
          if (returnDestination) {
            window.location.replace(returnDestination);
            return;
          }
        }

        if (initialDeepLinkDestination && previousGatePass) {
          window.location.replace(initialDeepLinkDestination);
          return;
        }

        // Returning verified visitors skip the confirmation panel entirely:
        // Gate passed: on sex gate forward directly to app; on vanilla/flex reveal destinations
        if (previousGatePass && !isVanillaSkinGate && gateSkinPrefix !== "flex" && !window.__SX_IS_PICKER) {
          if (isFlyerReferral) {
            window.location.replace(destinationUrls.quickstart);
            return;
          }
          var prevReturn = getReturnDestination();
          if (prevReturn) {
            window.location.replace(prevReturn);
            return;
          }
          var prevDeep = getDeepLinkDestination();
          if (prevDeep) {
            window.location.replace(prevDeep);
            return;
          }
          window.location.replace(destinationUrls.app);
          return;
        }

        if (enterButton) enterButton.addEventListener('click', function () {
          var deepLinkDestination = getDeepLinkDestination();

          markAgeVerified();
          sendGatePassedEvent();

          var returnDestination = getReturnDestination();
          if (returnDestination) {
            window.location.assign(returnDestination);
            return;
          }

          if (deepLinkDestination) {
            window.location.assign(deepLinkDestination);
            return;
          }

          if (isFlyerReferral) {
            window.location.assign(destinationUrls.quickstart);
            return;
          }

          if (window.sxGateMusicAutoPlay) window.sxGateMusicAutoPlay();
          if (gateSkinPrefix === "flex" || window.__SX_IS_PICKER) {
            revealDestinations();
            var titleBtn = document.getElementById("gateAppAboutBtn");
            var menu = document.getElementById("skinMenu");
            if (titleBtn && menu && menu.hidden) {
              if (typeof window.__SX_RENDER_SKIN_MENU === "function") {
                window.__SX_RENDER_SKIN_MENU(menu, activeSkin);
              }
              var r = titleBtn.getBoundingClientRect();
              menu.style.visibility = "hidden";
              menu.hidden = false;
              var mw = menu.offsetWidth, mh = menu.offsetHeight;
              var left = Math.max(8, Math.min(r.left, window.innerWidth - mw - 8));
              var top = r.bottom + 8;
              if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 8);
              menu.style.left = left + "px";
              menu.style.top = top + "px";
              menu.style.visibility = "";
            }
            return;
          }
          window.location.assign(destinationUrls.app);
        });

        // App view pull-down menu: anchored to the "App" button, drops
        // down from it, closes on outside click and on Escape. Entries are
        // plain links, so choosing one navigates exactly as before.
        if (appViewTrigger && appViewMenu) {
          var appViewItems = Array.prototype.slice.call(appViewMenu.querySelectorAll('a'));

          function closeAppViewMenu() {
            appViewMenu.hidden = true;
            appViewTrigger.setAttribute('aria-expanded', 'false');
          }

          function openAppViewMenu() {
            appViewMenu.hidden = false;
            appViewTrigger.setAttribute('aria-expanded', 'true');
          }

          appViewTrigger.addEventListener('click', function () {
            if (appViewMenu.hidden) openAppViewMenu();
            else closeAppViewMenu();
          });

          // Keyboard: ArrowDown/ArrowUp on the trigger opens the menu and
          // moves focus into it; arrows then move between items (wrapping),
          // and Escape closes the menu and returns focus to the trigger.
          appViewTrigger.addEventListener('keydown', function (event) {
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            if (appViewMenu.hidden) openAppViewMenu();
            var item = event.key === 'ArrowDown' ? appViewItems[0] : appViewItems[appViewItems.length - 1];
            if (item) item.focus();
          });

          appViewMenu.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
              closeAppViewMenu();
              appViewTrigger.focus();
              return;
            }
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            var index = appViewItems.indexOf(document.activeElement);
            if (event.key === 'ArrowDown') {
              index = index < 0 ? 0 : (index + 1) % appViewItems.length;
            } else {
              index = index < 0 ? appViewItems.length - 1 : (index - 1 + appViewItems.length) % appViewItems.length;
            }
            if (appViewItems[index]) appViewItems[index].focus();
          });

          document.addEventListener('click', function (event) {
            if (!appViewMenu.hidden &&
                !appViewMenu.contains(event.target) &&
                !appViewTrigger.contains(event.target)) {
              closeAppViewMenu();
            }
          });

          document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !appViewMenu.hidden) {
              closeAppViewMenu();
              appViewTrigger.focus();
            }
          });
        }


        // Also wire docsViewMenu in destination header
        (function() {
          var docsTrigger = document.getElementById('docsViewTrigger');
          var docsMenu = document.getElementById('docsViewMenu');
          if (!docsTrigger || !docsMenu) return;
          var glossaryTrigger = document.getElementById('docsGlossaryTrigger');
          var glossaryFlyout = document.getElementById('docsGlossaryFlyout');
          var faqTrigger = document.getElementById('docsFaqTrigger');
          var faqFlyout = document.getElementById('docsFaqFlyout');
          var openFlyoutEl = null;
          var openFlyoutTrigger = null;
          var items = Array.prototype.slice.call(docsMenu.querySelectorAll('a, .docs-submenu-trigger'));
          // Flyouts live outside the scrolling Docs menu (position: fixed,
          // placed by script) so the menu's overflow cannot clip them.
          function positionFlyout(trigger, flyout) {
            var row = trigger.getBoundingClientRect();
            var menu = docsMenu.getBoundingClientRect();
            var vw = window.innerWidth;
            var vh = window.innerHeight;
            var fw = flyout.offsetWidth;
            var fh = flyout.offsetHeight;
            var left = menu.right + 4;
            var top = row.top;
            // Flip to the left when there is no room on the right.
            if (left + fw > vw - 8) left = menu.left - fw - 4;
            // Narrow screen: no room on either side — put the flyout
            // below the Docs menu, same width, so the menu stays visible
            // and its other rows stay reachable.
            if (left < 8 || left + fw > vw - 8) {
              left = Math.min(menu.left, vw - menu.width - 8);
              left = Math.max(8, left);
              top = menu.bottom + 4;
              flyout.style.width = menu.width + 'px';
              fw = flyout.offsetWidth;
              fh = flyout.offsetHeight;
            } else {
              flyout.style.width = '';
            }
            // Keep the flyout inside the viewport vertically.
            if (top + fh > vh - 8) top = Math.max(8, vh - fh - 8);
            flyout.style.left = Math.max(8, left) + 'px';
            flyout.style.top = top + 'px';
          }
          function closeFlyout(focusTrigger) {
            if (!openFlyoutEl) return;
            var trigger = openFlyoutTrigger;
            openFlyoutEl.hidden = true;
            if (trigger) trigger.setAttribute('aria-expanded', 'false');
            openFlyoutEl = null;
            openFlyoutTrigger = null;
            if (focusTrigger && trigger) trigger.focus();
          }
          function openFlyout(trigger, flyout) {
            if (openFlyoutEl === flyout) { closeFlyout(false); return; }
            closeFlyout(false);
            flyout.hidden = false;
            trigger.setAttribute('aria-expanded', 'true');
            openFlyoutEl = flyout;
            openFlyoutTrigger = trigger;
            positionFlyout(trigger, flyout);
            var first = flyout.querySelector('a');
            if (first) first.focus();
          }
          function repositionOpenFlyout() {
            if (openFlyoutEl && openFlyoutTrigger) positionFlyout(openFlyoutTrigger, openFlyoutEl);
          }
          function wireSubmenu(trigger, flyout) {
            if (!trigger || !flyout) return;
            trigger.addEventListener('click', function(e) {
              e.stopPropagation();
              openFlyout(trigger, flyout);
            });
            trigger.addEventListener('keydown', function(e) {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                openFlyout(trigger, flyout);
              }
            });
            flyout.addEventListener('keydown', function(e) {
              if (e.key === 'Escape' || e.key === 'ArrowLeft') {
                e.preventDefault();
                e.stopPropagation();
                closeFlyout(true);
              }
            });
          }
          wireSubmenu(glossaryTrigger, glossaryFlyout);
          wireSubmenu(faqTrigger, faqFlyout);
          docsMenu.addEventListener('scroll', repositionOpenFlyout);
          window.addEventListener('resize', repositionOpenFlyout);
          function closeDocs() {
            closeFlyout(false);
            docsMenu.hidden = true;
            docsTrigger.setAttribute('aria-expanded', 'false');
          }
          function openDocs() {
            docsMenu.hidden = false;
            docsTrigger.setAttribute('aria-expanded', 'true');
          }
          docsTrigger.addEventListener('click', function(e) {
            e.stopPropagation();
            if (docsMenu.hidden) openDocs();
            else closeDocs();
          });
          docsTrigger.addEventListener('keydown', function(e) {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
            e.preventDefault();
            if (docsMenu.hidden) openDocs();
            var item = e.key === 'ArrowDown' ? items[0] : items[items.length - 1];
            if (item) item.focus();
          });
          document.addEventListener('click', function(e) {
            if (!docsMenu.hidden && !docsMenu.contains(e.target) && !docsTrigger.contains(e.target)
                && !(openFlyoutEl && openFlyoutEl.contains(e.target))) {
              closeDocs();
            }
          });
          document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && !docsMenu.hidden) {
              closeDocs();
              docsTrigger.focus();
            }
          });
        })();

        // Flexcapades Skin Menu parity for Gate
        (function() {
          var header = document.getElementById("gateAppHeader");
          var titleBtn = document.getElementById("gateAppAboutBtn");
          var menu = document.getElementById("skinMenu");
          var note = document.getElementById("skinNote");
          if (!header || !menu) return;

          var noteTimer = null;

          function menuOpen() { return !menu.hidden; }

          /* Picker parity with the app (Jason, 2026-12-27): same
             expanding categories and big-question behaviour as
             app/js/view-nav/03-skin-menu.js — flyout card beside
             the picker on hover-capable fine pointers, first tap
             expands questions inline on touch, second tap opens. */
          function fineHover() {
            try {
              return window.matchMedia("(hover:hover) and (pointer:fine)").matches;
            } catch (e) { return false; }
          }
          var flyout = document.createElement("div");
          flyout.className = "skin-questions-flyout";
          flyout.id = "skinQuestionsFlyout";
          flyout.setAttribute("role", "tooltip");
          flyout.hidden = true;
          document.body.appendChild(flyout);
          var flyoutTimer = null;
          var flyoutFor = null;
          function hideFlyout() {
            if (flyoutTimer) { clearTimeout(flyoutTimer); flyoutTimer = null; }
            flyoutFor = null;
            flyout.hidden = true;
          }
          function skinName(item) {
            var n = item.querySelector(".skin-name");
            return n ? n.textContent.trim() : (item.getAttribute("data-skin") || "That skin");
          }
          function showFlyout(item) {
            if (!fineHover() || !menuOpen() || !item) return;
            if (item.closest && item.closest("[hidden]")) return;
            var qs = item.querySelectorAll(".skin-question");
            if (!qs.length) { hideFlyout(); return; }
            flyoutFor = item;
            flyout.textContent = "";
            var name = document.createElement("span");
            name.className = "skin-flyout-name";
            name.textContent = skinName(item);
            flyout.appendChild(name);
            qs.forEach(function (q) {
              var sp = document.createElement("span");
              sp.className = "skin-question";
              sp.textContent = q.textContent;
              flyout.appendChild(sp);
            });
            item.setAttribute("aria-describedby", flyout.id);
            flyout.hidden = false;
            var mr = menu.getBoundingClientRect();
            var ir = item.getBoundingClientRect();
            var fw = flyout.offsetWidth, fh = flyout.offsetHeight;
            var left = mr.right + 8;
            if (left + fw > window.innerWidth - 8) left = mr.left - fw - 8;
            if (left < 8) left = Math.max(8, window.innerWidth - fw - 8);
            var top = Math.max(8, Math.min(ir.top, window.innerHeight - fh - 8));
            flyout.style.left = left + "px";
            flyout.style.top = top + "px";
          }
          function queueFlyout(item) {
            if (flyoutFor === item && !flyout.hidden) return;
            if (flyoutTimer) clearTimeout(flyoutTimer);
            flyoutTimer = setTimeout(function () {
              flyoutTimer = null;
              showFlyout(item);
            }, 180);
          }
          menu.addEventListener("mouseover", function (ev) {
            var it = ev.target && ev.target.closest
              ? ev.target.closest("[data-skin]") : null;
            if (it && menu.contains(it)) queueFlyout(it);
            else hideFlyout();
          });
          menu.addEventListener("mouseleave", hideFlyout);
          menu.addEventListener("scroll", hideFlyout);
          menu.addEventListener("focusin", function (ev) {
            var it = ev.target && ev.target.closest
              ? ev.target.closest("[data-skin]") : null;
            var keyboard = true;
            try { keyboard = it && it.matches(":focus-visible"); } catch (e) {}
            if (it && menu.contains(it) && keyboard) showFlyout(it);
            else if (!it) hideFlyout();
          });
          menu.addEventListener("focusout", function (ev) {
            if (!ev.relatedTarget || !menu.contains(ev.relatedTarget)) hideFlyout();
          });

          function showNote(text) {
            if (!note) return;
            note.textContent = text;
            note.hidden = false;
            if (noteTimer) clearTimeout(noteTimer);
            noteTimer = setTimeout(function () {
              note.hidden = true;
              noteTimer = null;
            }, 5000);
          }
          if (note) note.addEventListener("click", function () {
            note.hidden = true;
            if (noteTimer) { clearTimeout(noteTimer); noteTimer = null; }
          });

          function positionMenu(x, y) {
            menu.style.visibility = "hidden";
            menu.hidden = false;
            var mw = menu.offsetWidth, mh = menu.offsetHeight;
            var left = Math.max(8, Math.min(x, window.innerWidth - mw - 8));
            var top = y + 8;
            if (top + mh > window.innerHeight - 8) top = Math.max(8, y - mh - 8);
            menu.style.left = left + "px";
            menu.style.top = top + "px";
            menu.style.visibility = "";
          }

          var activeSkin = (function() {
            if (typeof window.__SX_SKIN_FOR_HOSTNAME === "function") return window.__SX_SKIN_FOR_HOSTNAME();
            if (gateSkinPrefix && GATE_SKINS[gateSkinPrefix]) return GATE_SKINS[gateSkinPrefix][0].toLowerCase();
            return "flexcapades";
          })();

          function markCurrent(skin) {
            menu.querySelectorAll("[data-skin]").forEach(function (it) {
              it.setAttribute("aria-checked", it.getAttribute("data-skin") === skin ? "true" : "false");
            });
          }

          function openMenu(x, y, targetEl) {
            if (typeof window.__SX_RENDER_SKIN_MENU === "function") {
              window.__SX_RENDER_SKIN_MENU(menu, activeSkin);
            }
            if (targetEl && targetEl.getBoundingClientRect) {
              var r = targetEl.getBoundingClientRect();
              x = r.left;
              y = r.bottom;
            }
            positionMenu(x, y);
            var cur = menu.querySelector('[data-skin="' + activeSkin + '"]') || menu.querySelector('[data-skin="flexcapades"]');
            if (cur) { try { cur.focus({ preventScroll: true }); } catch (e) { cur.focus(); } }
            markCurrent(activeSkin);
          }

          function closeMenu() {
            hideFlyout();
            if (!menuOpen()) return;
            menu.hidden = true;
          }

          var SKIN_SUBDOMAIN = (typeof window !== "undefined" && window.__SX_SKIN_SUBDOMAIN) || {};

          /* Installed window stays on this origin. A jump to another
             *.capades.io host leaves the manifest scope and the browser
             draws its address bar over the app. A normal tab still jumps. */
          function sxInstalledApp() {
            try {
              if (window.matchMedia("(display-mode: standalone)").matches) return true;
              if (window.matchMedia("(display-mode: fullscreen)").matches) return true;
              if (window.matchMedia("(display-mode: window-controls-overlay)").matches) return true;
              if (window.navigator.standalone) return true;
            } catch (e) {}
            return false;
          }

          function choose(item) {
            if (!item) return;
            var skin = item.getAttribute("data-skin");
            closeMenu();
            var prefix = SKIN_SUBDOMAIN[skin];
            if (prefix && sxInstalledApp()) {
              window.location.href = "/hosted/app.html?skin=" + encodeURIComponent(skin);
              return;
            }
            if (prefix) {
              window.location.href = "https://" + prefix + ".capades.io/";
              return;
            }
            showNote("Switching to " + skin + "...");
          }

          /* Talk-to-a-map front door (Jason, 2026-12-27): the picker
             lives in-flow on capades.io — pick a map, say who is
             talking, Start. Selection does not navigate; Start opens
             the app on Stager with ?talk= carrying the reply mode
             (companion/confidant solo, everyday with someone), which
             room config honors. Double-click a map starts at once. */
          var talkDoor = !!(window.__SX_TALK_DOOR && document.getElementById("skinMenuMount"));
          var talkMode = "companion";
          var talkSkin = null;
          function talkSelectedText() {
            var el = document.getElementById("talkSelected");
            var btn = document.getElementById("talkStart");
            if (!el || !btn) return;
            if (!talkSkin) { el.textContent = "Pick a map above to begin."; btn.disabled = true; return; }
            var skins = window.__SX_SKINS || {};
            var s = skins[talkSkin] || {};
            var who = talkMode === "confidant" ? "just you, privately (Confidant)"
              : talkMode === "companion" ? "just you (Companion)"
              : "with someone (Everyday)";
            el.textContent = (s.name || talkSkin) + " — " + (s.desc || "") +
              ". Talking: " + who + "." + (s.isAdult ? " 18+ gate inside." : "");
            btn.disabled = false;
            btn.textContent = "Start talking — " + (s.name || talkSkin);
          }
          function talkStart() {
            if (!talkSkin) return;
            try { window.sessionStorage.setItem("sxTalkMode", talkMode); } catch (e) {}
            window.location.href = "/hosted/app.html?skin=" +
              encodeURIComponent(talkSkin) + "&talk=" +
              encodeURIComponent(talkMode) + "#stager";
          }
          if (talkDoor) {
            document.getElementById("skinMenuMount").appendChild(menu);
            menu.hidden = false;
            menu.removeAttribute("role");
            if (typeof window.__SX_RENDER_SKIN_MENU === "function") {
              window.__SX_RENDER_SKIN_MENU(menu, activeSkin);
            }
            document.querySelectorAll("[data-talk-mode]").forEach(function (chip) {
              chip.addEventListener("click", function () {
                talkMode = chip.getAttribute("data-talk-mode") || "companion";
                document.querySelectorAll("[data-talk-mode]").forEach(function (c) {
                  var on = c === chip;
                  c.classList.toggle("is-on", on);
                  c.setAttribute("aria-checked", on ? "true" : "false");
                });
                talkSelectedText();
              });
            });
            var search = document.getElementById("talkSearch");
            if (search) search.addEventListener("input", function () {
              var q = search.value.trim().toLowerCase();
              menu.querySelectorAll(".skin-menu-group").forEach(function (group) {
                var any = false;
                group.querySelectorAll("[data-skin]").forEach(function (it) {
                  var hit = !q || it.textContent.toLowerCase().indexOf(q) >= 0;
                  it.style.display = hit ? "" : "none";
                  if (hit) any = true;
                });
                group.hidden = q ? !any : group.getAttribute("data-talk-was-hidden") === "1";
                var cat = menu.querySelector('[data-skin-category="' +
                  group.getAttribute("data-skin-group") + '"]');
                if (cat) {
                  cat.style.display = q && !any ? "none" : "";
                  if (q) cat.setAttribute("aria-expanded", any ? "true" : "false");
                }
              });
            });
            menu.querySelectorAll(".skin-menu-group").forEach(function (g) {
              g.setAttribute("data-talk-was-hidden", g.hidden ? "1" : "0");
            });
            var startBtn = document.getElementById("talkStart");
            if (startBtn) startBtn.addEventListener("click", talkStart);
            talkSelectedText();
          }

          menu.addEventListener("click", function(e) {
            var cat = e.target && e.target.closest
              ? e.target.closest("[data-skin-category]") : null;
            if (cat && menu.contains(cat)) {
              var id = cat.getAttribute("data-skin-category");
              var wasOpen = cat.getAttribute("aria-expanded") === "true";
              menu.querySelectorAll("[data-skin-category]").forEach(function (b) {
                var open = !wasOpen && b.getAttribute("data-skin-category") === id;
                b.setAttribute("aria-expanded", open ? "true" : "false");
                b.classList.toggle("is-open", open);
                var caret = b.querySelector(".skin-menu-category-caret");
                if (caret) caret.textContent = open ? "\u25be" : "\u25b8";
              });
              menu.querySelectorAll("[data-skin-group]").forEach(function (g) {
                g.hidden = wasOpen || g.getAttribute("data-skin-group") !== id;
                g.setAttribute("data-talk-was-hidden", g.hidden ? "1" : "0");
              });
              hideFlyout();
              menu.querySelectorAll(".is-questions-open").forEach(function (b) {
                b.classList.remove("is-questions-open");
              });
              var r = menu.getBoundingClientRect();
              positionMenu(r.left, r.top - 8);
              return;
            }
            var it = e.target && e.target.closest ? e.target.closest("[data-skin]") : null;
            if (it && menu.contains(it)) {
              if (talkDoor) {
                talkSkin = it.getAttribute("data-skin");
                markCurrent(talkSkin);
                talkSelectedText();
              } else if (!fineHover() && !it.classList.contains("is-questions-open")) {
                menu.querySelectorAll(".is-questions-open").forEach(function (b) {
                  b.classList.remove("is-questions-open");
                });
                it.classList.add("is-questions-open");
                return;
              } else choose(it);
            }
          });
          if (talkDoor) menu.addEventListener("dblclick", function(e) {
            var it = e.target && e.target.closest ? e.target.closest("[data-skin]") : null;
            if (it && menu.contains(it)) { talkSkin = it.getAttribute("data-skin"); talkStart(); }
          });

          var brandClickTimer = null;
          var BRAND_DBLCLICK_DELAY = 220;

          function triggerGateAbout() {
            var dlg = document.getElementById("gateAboutDialog");
            if (!dlg) return;
            if (typeof dlg.showModal === "function") {
              if (!dlg.open) dlg.showModal();
            } else {
              dlg.setAttribute("open", "");
            }
            var closeBtn = document.getElementById("gateCloseAbout");
            if (closeBtn) requestAnimationFrame(function () { closeBtn.focus(); });
          }

          /* Brand title click swap (2026-11-22):
             Single click on brand title drops down / toggles the skin picker menu.
             Double click on brand title opens the About dialog. */
          if (titleBtn) {
            titleBtn.addEventListener("click", function (ev) {
              if (ev.shiftKey) {
                /* Shift+Click is GONE (2026-11-24, Jason's word): no
                   hidden trigger opens the picker — tap opens it,
                   double-tap opens About. A shifted click does nothing. */
                ev.preventDefault();
                ev.stopPropagation();
                return;
              }
              ev.preventDefault();
              ev.stopPropagation();

              if (ev.detail >= 2) {
                if (brandClickTimer) {
                  clearTimeout(brandClickTimer);
                  brandClickTimer = null;
                }
                if (menuOpen()) closeMenu();
                triggerGateAbout();
                return;
              }

              if (brandClickTimer) clearTimeout(brandClickTimer);
              var clickX = ev.clientX, clickY = ev.clientY;
              brandClickTimer = setTimeout(function () {
                brandClickTimer = null;
                if (talkDoor) {
                  var mount = document.getElementById("skinMenuMount");
                  if (mount) mount.scrollIntoView({ behavior: "smooth", block: "start" });
                } else if (menuOpen()) {
                  closeMenu();
                } else {
                  openMenu(clickX, clickY, titleBtn);
                }
              }, BRAND_DBLCLICK_DELAY);
            });

            titleBtn.addEventListener("dblclick", function (ev) {
              ev.preventDefault();
              ev.stopPropagation();
              if (brandClickTimer) {
                clearTimeout(brandClickTimer);
                brandClickTimer = null;
              }
              if (menuOpen()) closeMenu();
              triggerGateAbout();
            });
          }

          document.addEventListener("click", function(ev) {
            if (!talkDoor && menuOpen() && !menu.contains(ev.target) && !header.contains(ev.target)) {
              closeMenu();
            }
          });

          document.addEventListener("keydown", function(ev) {
            if (menuOpen() && ev.key === "Escape") {
              closeMenu();
              if (titleBtn) titleBtn.focus();
            }
          });

          if (!talkDoor && (window.__SX_AUTO_OPEN_PICKER || gateSkinPrefix === "flex" || window.__SX_IS_PICKER)) {
            revealDestinations();
            setTimeout(function () {
              if (titleBtn) openMenu(0, 0, titleBtn);
            }, 50);
          }
        })();

      }());
    
/* ---- inline block 3 (document order) ---- */

(function(){var c=document.getElementById('odometer-digits-GATE');if(!c)return;
function render(n){try{var s=String(n).padStart(6,'0');c.innerHTML='';for(var i=0;i<s.length;i++){var d=document.createElement('div');d.className='odometer-digit';d.textContent=s[i];c.appendChild(d);}}catch(e){}}
try{
var skinId = 'sexcapades';
try {
  var host = window.location.hostname.toLowerCase();
  var prefix = host.split('.')[0];
  if (prefix && prefix !== 'sex' && prefix !== 'sexcapades' && prefix !== 'www') skinId = prefix;
  var q = new URLSearchParams(window.location.search || '').get('skin');
  if (q) skinId = q;
} catch(e){}
fetch('/hosted/api/collect.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'get_stats',skin:skinId})}).then(function(r){return r.json();}).then(function(d){render((d&&d.unique_visitors)||0);}).catch(function(){render(0);});
}catch(e){render(0);}})();
