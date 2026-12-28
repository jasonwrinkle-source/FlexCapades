  function savedMenuEl() { return SexcapadesRuntime.DOM.byId("profileSavedMenu"); }
  function savedChoiceEl() { return SexcapadesRuntime.DOM.byId("loadSavedProfileChoice"); }

  function savedProfileName(entry) {
    var data = entry && typeof entry === "object" && "data" in entry ? entry.data : entry;
    var name = data && typeof data.profileName === "string" && data.profileName.trim() ? data.profileName.trim()
      : data && data.identity && typeof data.identity.defaultName === "string" ? data.identity.defaultName.trim() : "";
    return name && !/^unknown$/i.test(name) ? name : "Untitled profile";
  }

  function syncSavedMenu() {
    var choice = savedChoiceEl();
    if (!choice) return;
    var stored = readStoredProfiles();
    var ids = Object.keys(stored);
    /* Never grey this out silently (Jason, 2026-12-27): each map
       is its own origin, so a profile saved on another map is
       invisible here and a disabled item reads as broken. The
       submenu always opens; empty says why and offers the doors
       that work on this map. */
    choice.disabled = false;
    choice.setAttribute("aria-disabled", "false");
    choice.title = ids.length
      ? ids.length + " saved profile" + (ids.length === 1 ? "" : "s") + " on this map"
      : "No saved profile on this map yet";
    var rows = SexcapadesRuntime.DOM.byId("profileSavedRows");
    if (!rows) return;
    rows.textContent = "";
    if (!ids.length) {
      var empty = document.createElement("div");
      empty.className = "saved-profile-empty";
      var why = document.createElement("p");
      why.textContent = "No saved profile on this map yet. Profiles saved on another map live there — bring yours here with Scan or Import, or start one:";
      empty.appendChild(why);
      [["New profile", "newBlankProfile"],
       ["Scan or Import", "importProfileChoice"]].forEach(function (pair) {
        var door = document.createElement("button");
        door.type = "button";
        door.className = "saved-profile-choice";
        door.setAttribute("role", "menuitem");
        door.textContent = pair[0];
        door.addEventListener("click", function () {
          closeSavedMenu();
          var target = SexcapadesRuntime.DOM.byId(pair[1]);
          if (target) target.click();
        });
        empty.appendChild(door);
      });
      rows.appendChild(empty);
    }
    var api = profilesApi();
    ids.forEach(function (profileId) {
      var name = savedProfileName(stored[profileId]);
      var loaded = Boolean(api && api.has && api.has(profileId));
      var row = document.createElement("div");
      row.className = "saved-profile-row";
      var load = document.createElement("button");
      load.type = "button";
      load.className = "saved-profile-choice";
      load.setAttribute("role", "menuitem");
      load.dataset.savedProfile = profileId;
      load.disabled = loaded;
      load.setAttribute("aria-disabled", String(loaded));
      var strong = document.createElement("strong");
      strong.textContent = name;
      var small = document.createElement("small");
      small.textContent = loaded ? "Loaded" : "Saved on this device";
      load.appendChild(strong);
      load.appendChild(small);
      load.addEventListener("click", function () { loadOneSavedProfile(profileId); });
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "saved-profile-remove";
      remove.textContent = "✕";
      remove.setAttribute("aria-label", "Remove " + name + " from this device");
      remove.title = "Remove from this device";
      remove.addEventListener("click", function () { removeOneSavedProfile(profileId); });
      row.appendChild(load);
      row.appendChild(remove);
      rows.appendChild(row);
    });
  }

  function closeSavedMenu() {
    var menu = savedMenuEl();
    if (menu) {
      menu.hidden = true;
      menu.classList.remove("is-submenu");
    }
    var choice = savedChoiceEl();
    if (choice) choice.setAttribute("aria-expanded", "false");
  }

  function openSavedMenu() {
    var addMenu = SexcapadesRuntime.DOM.byId("profileAddMenu");
    var choice = savedChoiceEl();
    var menu = savedMenuEl();
    if (!addMenu || addMenu.hidden || !choice || !menu) return;
    syncSavedMenu();
    var sampleMenu = SexcapadesRuntime.DOM.byId("profileSampleMenu");
    if (sampleMenu) sampleMenu.hidden = true;
    var sampleChoice = SexcapadesRuntime.DOM.byId("loadSampleProfileChoice");
    if (sampleChoice) sampleChoice.setAttribute("aria-expanded", "false");
    menu.hidden = false;
    menu.classList.add("is-submenu");
    choice.setAttribute("aria-expanded", "true");
    var addButton = document.querySelector("[data-add-profile]");
    if (addButton) addButton.setAttribute("aria-expanded", "true");
    var rect = choice.getBoundingClientRect();
    var width = menu.offsetWidth;
    var height = menu.offsetHeight;
    var left, top;
    if (window.innerWidth <= (window.SX.sxSmallScreenMax || 620)) {
      left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left));
      var below = rect.bottom + 6;
      var above = rect.top - height - 6;
      top = below + height <= window.innerHeight - 8 ? below : above >= 8 ? above : Math.max(8, window.innerHeight - height - 8);
    } else {
      left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.right + 6));
      top = Math.max(8, Math.min(window.innerHeight - height - 8, rect.top));
    }
    menu.style.left = left + "px";
    menu.style.top = top + "px";
    var first = menu.querySelector(".saved-profile-choice:not(:disabled)");
    if (first) first.focus({ preventScroll: true });
  }

  async function loadOneSavedProfile(profileId) {
    var api = profilesApi();
    if (!api || !api.importData) return;
    var stored = readStoredProfiles();
    var entry = stored[profileId];
    if (!entry) { syncSavedMenu(); return; }
    var data = entry && typeof entry === "object" && "data" in entry ? entry.data : entry;
    if (!data) return;
    var result = null;
    try {
      result = await api.importData(profileId, data, {autoSelect: !0, rememberRestore: true});
      if (!result) result = await api.importData(profileId, sanitizedRestoreData(data), {autoSelect: !0, rememberRestore: true});
    } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", error); }
    closeSavedMenu();
    var addMenu = SexcapadesRuntime.DOM.byId("profileAddMenu");
    if (addMenu) addMenu.hidden = true;
    var addButton = document.querySelector("[data-add-profile]");
    if (addButton) addButton.setAttribute("aria-expanded", "false");
    if (!result) {
      failedRestoreIds[profileId] = true;
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", new Error("Saved profile " + profileId + " could not be loaded (importData returned false)."));
      showRestoreError(1, [profileId + ": importData returned false"]);
      return;
    }
    delete failedRestoreIds[profileId];
    var loadedId = typeof result === "string" ? result : profileId;
    var tab = document.querySelector('[data-view="' + loadedId + '"]');
    if (tab) tab.click();
    syncSavedMenu();
  }

  function removeOneSavedProfile(profileId) {
    var stored = readStoredProfiles();
    if (!Object.prototype.hasOwnProperty.call(stored, profileId)) return;
    delete stored[profileId];
    try {
      if (Object.keys(stored).length) {
        SexcapadesRuntime.Storage.local.set(storageKey, JSON.stringify({ v: PROFILE_STORAGE_VERSION, savedAt: Date.now(), profiles: stored }));
      } else {
        SexcapadesRuntime.Storage.local.remove(storageKey);
      }
    } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error); }
    syncSavedMenu();
    if (!Object.keys(readStoredProfiles()).length) closeSavedMenu();
  }

  function setupSavedMenu() {
    var choice = savedChoiceEl();
    if (!choice) return;
    syncSavedMenu();
    var hoverTimer = 0;
    function clearHover() {
      if (hoverTimer) {
        try { SexcapadesRuntime.TimerManager.clear(hoverTimer); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("timer-clear", error); }
        hoverTimer = 0;
      }
    }
    function scheduleClose() {
      clearHover();
      hoverTimer = SexcapadesRuntime.TimerManager.setTimeout(function () {
        var menu = savedMenuEl();
        var addMenu = SexcapadesRuntime.DOM.byId("profileAddMenu");
        if (menu && !menu.matches(":hover") && !(addMenu && addMenu.matches(":hover"))) closeSavedMenu();
      }, 180);
    }
    choice.addEventListener("pointerenter", function () { clearHover(); openSavedMenu(); });
    choice.addEventListener("focus", function () { openSavedMenu(); });
    choice.addEventListener("click", function (event) { event.preventDefault(); openSavedMenu(); });
    var sampleChoice = SexcapadesRuntime.DOM.byId("loadSampleProfileChoice");
    if (sampleChoice) {
      sampleChoice.addEventListener("pointerenter", closeSavedMenu);
      sampleChoice.addEventListener("focus", closeSavedMenu);
      sampleChoice.addEventListener("click", closeSavedMenu);
    }
    var addMenu = SexcapadesRuntime.DOM.byId("profileAddMenu");
    if (addMenu) {
      addMenu.addEventListener("pointerleave", scheduleClose);
      addMenu.addEventListener("pointerenter", clearHover);
      if (window.MutationObserver) {
        new MutationObserver(function () { if (!addMenu.hidden) syncSavedMenu(); }).observe(addMenu, { attributes: true, attributeFilter: ["hidden"] });
      }
    }
    var menu = savedMenuEl();
    if (menu) {
      menu.addEventListener("pointerleave", scheduleClose);
      menu.addEventListener("pointerenter", clearHover);
    }
    var back = SexcapadesRuntime.DOM.byId("backToProfileAddMenuFromSaved");
    if (back) {
      back.addEventListener("click", function () {
        closeSavedMenu();
        choice.focus({ preventScroll: true });
      });
    }
    var addButton = document.querySelector("[data-add-profile]");
    if (addButton) {
      addButton.addEventListener("click", function () {
        var menuNow = savedMenuEl();
        if (menuNow && !menuNow.hidden) closeSavedMenu();
        syncSavedMenu();
      });
    }
    window.addEventListener("pointerdown", function (event) {
      var menuNow = savedMenuEl();
      if (!menuNow || menuNow.hidden) return;
      var addMenuNow = SexcapadesRuntime.DOM.byId("profileAddMenu");
      if (menuNow.contains(event.target) || addMenuNow && addMenuNow.contains(event.target) || event.target.closest && event.target.closest("[data-add-profile]")) return;
      closeSavedMenu();
    }, true);
    window.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeSavedMenu();
    });
  }

  var suppressRememberChange = false;

  function init() {
    var control = checkbox();
    if (!control) return;
    control.addEventListener("change", function () {
      if (suppressRememberChange) return;
      rememberEnabled = control.checked;
      writeRememberFlag(rememberEnabled);
      if (rememberEnabled) {
        // Restore is async; saving synchronously here was refused
        // by isRestoring every time. Wait for it, then save.
        Promise.resolve(loadStoredProfiles())
          .then(function () { saveNow(); });
      } else {
        try { SexcapadesRuntime.Storage.local.remove(storageKey); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error); }
        if (saveTimer) {
          try { SexcapadesRuntime.TimerManager.clear(saveTimer); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("timer-clear", error); }
          saveTimer = null;
        }
      }
    });
    suppressRememberChange = true;
    control.checked = false;
    var storedRememberFlag = null;
    try { storedRememberFlag = SexcapadesRuntime.Storage.local.get(rememberFlagKey); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error); }
    if (storedRememberFlag === null) {
      // M1 (usability Wave 1A): first run on this device — remember by
      // default so anonymous and sample-profile ratings survive a reload
      // instead of vanishing silently. Storage stays local-only; the
      // checkbox remains the opt-out and flushes stored profiles.
      control.checked = true;
      rememberEnabled = true;
      writeRememberFlag(true);
    } else if (readRememberFlag()) {
      control.checked = true;
      rememberEnabled = true;
    }
    suppressRememberChange = false;
    if (rememberEnabled) {
      var restoreTries = 0;
      var restoreTimer = SexcapadesRuntime.TimerManager.setInterval(function () {
        restoreTries++;
        var api = profilesApi();
        if (api && api.importData) {
          SexcapadesRuntime.TimerManager.clear(restoreTimer);
          loadStoredProfiles();
        } else if (restoreTries > 40) {
          SexcapadesRuntime.TimerManager.clear(restoreTimer);
        }
      }, 100);
    }
    var flushButton = SexcapadesRuntime.DOM.byId("flushProfilesBtn2x");
    if (flushButton) {
      flushButton.addEventListener("click", function () {
        flushStoredProfiles();
        rememberEnabled = false;
        control.checked = false;
      });
    }
    window.addEventListener("beforeunload", function () { saveNow(true); });
    /* Atlas audit (2026-12-27): beforeunload alone loses ratings and
       history when a mobile tab is killed. pagehide and hiding the
       tab save too, and the interval below watches dirty profiles,
       not only profile count. */
    window.addEventListener("pagehide", function () { if (rememberEnabled) saveNow(true); });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden" && rememberEnabled) saveNow(true);
    });

    var previousCount = -1;
    SexcapadesRuntime.TimerManager.setInterval(function () {
      if (!rememberEnabled) return;
      var api = profilesApi();
      if (!api) return;
      var count = api.getIds().length;
      var dirty = typeof api.isDirty === "function" &&
        api.getIds().some(function (id) { return api.isDirty(id); });
      if (count !== previousCount || dirty) {
        previousCount = count;
        if (saveTimer) SexcapadesRuntime.TimerManager.clear(saveTimer);
        saveTimer = SexcapadesRuntime.TimerManager.setTimeout(saveNow, 800);
      }
    }, 2000);

    SexcapadesRuntime.TimerManager.setTimeout(function () {
      if (rememberEnabled || restoreAttempted) return;
      var count = Object.keys(readStoredProfiles()).length;
      if (count > 0 && !SexcapadesRuntime.DOM.byId("rememberProfilesPrompt")) {
        var prompt = document.createElement("div");
        prompt.id = "rememberProfilesPrompt";
        prompt.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:1000;background:var(--paper-2,#222);border:1px solid var(--line-strong,#555);border-radius:8px;padding:10px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,.4);font-size:14px;";
        var message = document.createElement("span");
        message.textContent = "Found " + count + " saved profile" + (count === 1 ? "" : "s") + ". Restore " + (count === 1 ? "it" : "each one") + " as " + (count === 1 ? "a separate profile tab?" : "separate profile tabs?");
        var load = document.createElement("button");
        load.textContent = count === 1 ? "Restore profile" : "Restore profiles";
        load.style.cssText = "padding:6px 14px;border-radius:6px;border:1px solid var(--line-strong);background:var(--accent,#4a9);color:#fff;cursor:pointer;font-weight:600;";
        load.onclick = function () {
          loadStoredProfiles();
          prompt.remove();
        };
        var dismiss = document.createElement("button");
        dismiss.textContent = "✕";
        dismiss.setAttribute("aria-label", "Dismiss");
        dismiss.style.cssText = "padding:4px 8px;border:0;background:transparent;cursor:pointer;opacity:.6;font-size:16px;";
        dismiss.onclick = function () { prompt.remove(); };
        prompt.appendChild(message);
        prompt.appendChild(load);
        prompt.appendChild(dismiss);
        document.body.appendChild(prompt);
      }
    }, 2000);
  }

  /* Atlas carry (Jason, 2026-12-27): each map is its own origin,
     so remembered profiles live per map and a bare jump to another
     *.capades.io host landed with nobody active — surfing created
     data with nowhere to connect to the person. The jump now
     carries identity only (profile UUID + name, never ratings,
     history, or about) in the URL fragment, which no server sees;
     arrival creates or selects that identity's record on this map
     (empty ratings, per-map record linked by UUID) and strips the
     fragment. Samples, groups, and the empty preview never carry. */
  function atlasFragment() {
    try {
      var pid = (typeof window.Vi === "function") ? window.Vi() : null;
      var api = profilesApi();
      if (!pid || pid === "__empty-profile-preview__" || !api) return "";
      if (typeof api.isSample === "function" && api.isSample(pid)) return "";
      var full = typeof api.exportFullProfile === "function" ? api.exportFullProfile(pid) : null;
      if (!full || full.pairKind) return "";
      var identity = window.SX && typeof window.SX.sxProfileIdentity === "function"
        ? window.SX.sxProfileIdentity(pid) : null;
      if (!identity || !identity.id || !identity.defaultName) return "";
      var payload = JSON.stringify({ v: 1, id: identity.id, name: identity.defaultName });
      var b64 = btoa(unescape(encodeURIComponent(payload)))
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      return "#sxAtlas=" + b64;
    } catch (error) {
      if (window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("atlas-carry", error);
      return "";
    }
  }
  function atlasArrive(identity, skin) {
    var tries = 0;
    var timer = SexcapadesRuntime.TimerManager.setInterval(function () {
      tries++;
      var ready = window.SX && typeof window.SX.sxCreateIdentityProfile === "function" &&
        (!rememberEnabled || restoreAttempted) && !isRestoring;
      if (!ready && tries < 60) return;
      SexcapadesRuntime.TimerManager.clear(timer);
      if (!window.SX || typeof window.SX.sxCreateIdentityProfile !== "function") return;
      var pid = window.SX.sxCreateIdentityProfile(
        { id: identity.id, defaultName: identity.name },
        { skin: skin || (window.SX.SX_ACTIVE_SKIN || undefined) });
      if (!pid) return;
      if (rememberEnabled) saveNowAsync();
      var note = SexcapadesRuntime.DOM.byId("skinNote");
      if (note) {
        if (note.parentNode !== document.body) document.body.appendChild(note);
        note.textContent = "Recording as " + identity.name + " on this map — your data here connects to you.";
        note.hidden = false;
        SexcapadesRuntime.TimerManager.setTimeout(function () { note.hidden = true; }, 5000);
      }
    }, 150);
  }
  function atlasBoot() {
    var match = /#sxAtlas=([A-Za-z0-9_-]+)/.exec(window.location.hash || "");
    if (!match) return;
    try {
      var b64 = match[1].replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      var identity = JSON.parse(decodeURIComponent(escape(atob(b64))));
      if (identity && /^[0-9a-f-]{36}$/i.test(String(identity.id || "")) && identity.name) {
        atlasArrive({ id: String(identity.id).toLowerCase(), name: String(identity.name).slice(0, 40) });
      }
    } catch (error) {
      if (window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("atlas-arrive", error);
    }
    try {
      var restHash = (window.location.hash || "").replace(/#sxAtlas=[A-Za-z0-9_-]+&?/, "#").replace(/^#$/, "");
      window.history.replaceState(null, "", window.location.pathname + window.location.search + restHash);
    } catch (_) { /* history.replaceState optional on restricted origin */ }
  }
  if (typeof window !== "undefined") {
    window.SX = window.SX || {};
    window.SX.sxAtlasFragment = atlasFragment;
    window.SX.sxAtlasArrive = function (skin) {
      var pid = (typeof window.Vi === "function") ? window.Vi() : null;
      var identity = pid && window.SX && typeof window.SX.sxProfileIdentity === "function"
        ? window.SX.sxProfileIdentity(pid) : null;
      if (identity && identity.id) {
        atlasArrive({ id: identity.id, name: identity.defaultName }, skin);
      }
    };
  }

  setupSavedMenu();
  init();
  atlasBoot();
})();
});
