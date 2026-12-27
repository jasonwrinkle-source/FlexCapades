  function readStoredProfilePayload() {
    try {
      var stored = SexcapadesRuntime.Storage.local.get(storageKey);
      return migrateStoredProfilePayload((stored && JSON.parse(stored)) || null);
    } catch (error) {
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error);
      return null;
    }
  }

  function readStoredProfiles() {
    var payload = readStoredProfilePayload();
    return (payload && payload.profiles) || {};
  }

  function readRememberFlag() {
    try { return SexcapadesRuntime.Storage.local.get(rememberFlagKey) === "1"; }
    catch (error) {
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error);
      return false;
    }
  }

  function writeRememberFlag(on) {
    try {
      // "0" records an explicit opt-out so a first-run default (below)
      // never overrides a user who deliberately turned remembering off.
      if (on) SexcapadesRuntime.Storage.local.set(rememberFlagKey, "1");
      else SexcapadesRuntime.Storage.local.set(rememberFlagKey, "0");
    } catch (error) {
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error);
    }
  }

  function flushStoredProfiles() {
    if (saveTimer) {
      try { SexcapadesRuntime.TimerManager.clear(saveTimer); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("timer-clear", error); }
      saveTimer = null;
    }
    try { SexcapadesRuntime.Storage.local.remove(storageKey); } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error); }
    writeRememberFlag(false);
  }

  function showSaveError() {
    rememberEnabled = false;
    writeRememberFlag(false);
    var control = checkbox();
    if (control) control.checked = false;
    if (SexcapadesRuntime.DOM.byId("rememberProfilesSaveError")) return;

    var banner = document.createElement("aside");
    banner.id = "rememberProfilesSaveError";
    banner.setAttribute("role", "alert");
    banner.setAttribute("aria-live", "assertive");
    banner.style.cssText = "position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:2147483647;width:min(680px,calc(100vw - 24px));box-sizing:border-box;background:#4b171b;color:#fff;border:2px solid #ff9a9a;border-radius:10px;padding:16px 48px 16px 18px;box-shadow:0 12px 36px rgba(0,0,0,.58);font:600 16px/1.45 'Source Sans 3',system-ui,sans-serif;";

    var title = document.createElement("strong");
    title.style.cssText = "display:block;font-size:20px;margin-bottom:4px;";
    title.textContent = "Profiles were not saved";
    var message = document.createElement("span");
    message.textContent = "This browser could not store them on this device. Keep this tab open and export your profiles before leaving, or free browser storage and turn Remember on again.";
    var close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Dismiss save error");
    close.textContent = "×";
    close.style.cssText = "position:absolute;top:8px;right:10px;border:0;background:transparent;color:#fff;font:700 28px/1 system-ui,sans-serif;cursor:pointer;padding:4px 8px;";
    close.addEventListener("click", function () { banner.remove(); });

    banner.appendChild(title);
    banner.appendChild(message);
    banner.appendChild(close);
    document.body.appendChild(banner);
    close.focus({ preventScroll: true });
  }

  function showRestoreError(failedCount, details) {
    // Do NOT turn Remember off here: that rewrote the user's flag,
    // made the bottom "Found N saved profiles" prompt re-offer the
    // same failed restore, and hid the real error. The stored copy
    // is preserved by failedRestoreIds in saveNow.
    if (SexcapadesRuntime.DOM.byId("rememberProfilesRestoreError")) return;

    var banner = document.createElement("aside");
    banner.id = "rememberProfilesRestoreError";
    banner.setAttribute("role", "alert");
    banner.setAttribute("aria-live", "assertive");
    banner.style.cssText = "position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:2147483647;width:min(680px,calc(100vw - 24px));box-sizing:border-box;background:#4b171b;color:#fff;border:2px solid #ff9a9a;border-radius:10px;padding:16px 48px 16px 18px;box-shadow:0 12px 36px rgba(0,0,0,.58);font:600 16px/1.45 'Source Sans 3',system-ui,sans-serif;";

    var title = document.createElement("strong");
    title.style.cssText = "display:block;font-size:20px;margin-bottom:4px;";
    title.textContent = "Saved profiles could not be restored";
    var message = document.createElement("span");
    message.textContent = failedCount + (failedCount === 1 ? " saved profile" : " saved profiles") + " on this device could not be restored. Nothing was deleted; the saved copy stays on this device. Keep any open profiles exported before leaving.";
    var detail = document.createElement("span");
    detail.style.cssText = "display:block;margin-top:6px;font-size:13px;font-weight:400;opacity:.92;word-break:break-word;";
    detail.textContent = "Detail: " + ((details && details.length) ? details.join(" · ") : "unknown restore error (see error log)");
    var close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Dismiss restore error");
    close.textContent = "×";
    close.style.cssText = "position:absolute;top:8px;right:10px;border:0;background:transparent;color:#fff;font:700 28px/1 system-ui,sans-serif;cursor:pointer;padding:4px 8px;";
    close.addEventListener("click", function () { banner.remove(); });

    banner.appendChild(title);
    banner.appendChild(message);
    banner.appendChild(detail);
    banner.appendChild(close);
    document.body.appendChild(banner);
    close.focus({ preventScroll: true });
  }

  function writeStoredProfiles(profiles, duringUnload) {
    try {
      var api = profilesApi();
      var activeId = api && typeof api.getActiveId === "function" ? api.getActiveId() : null;
      SexcapadesRuntime.Storage.local.set(storageKey, JSON.stringify({
        v: PROFILE_STORAGE_VERSION,
        savedAt: Date.now(),
        activeProfileId: activeId,
        profiles: profiles
      }));
      return true;
    } catch (error) {
      if (!duringUnload) showSaveError();
      return false;
    }
  }

  function saveNow(duringUnload) {
    if (!rememberEnabled || isRestoring) return false;
    var api = profilesApi();
    if (!api) return false;

    try {
      var payload = readStoredProfilePayload();
      var storedProfiles = (payload && payload.profiles) || {};
      var currentProfiles = api.getAll();
      var changed = false;
      var savedAt = Date.now();

      if (storageEverLoaded) {
        Object.keys(storedProfiles).forEach(function (profileId) {
          if (failedRestoreIds[profileId]) return; // unrestored != deleted
          if (!Object.prototype.hasOwnProperty.call(currentProfiles, profileId)) {
            delete storedProfiles[profileId];
            changed = true;
          }
        });
      }

      Object.keys(currentProfiles).forEach(function (profileId) {
        var profile = currentProfiles[profileId];
        try {
          var serialized = JSON.stringify(profile);
          var existing = storedProfiles[profileId];
          if (!existing || JSON.stringify(existing.data) !== serialized) {
            storedProfiles[profileId] = { data: JSON.parse(serialized), savedAt: savedAt };
            changed = true;
          }
        } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-parse", error); }
      });

      return !changed || writeStoredProfiles(storedProfiles, duringUnload);
    } catch (error) {
      if (!duringUnload) showSaveError();
      return false;
    }
  }

  // Save that survives a restore in flight: wait for the restore
  // to land, then save for real. A plain saveNow() during restore
  // returns false without attempting anything, which the unsaved-
  // changes prompt reported as "could not save" (2026-12-21).
  function saveNowAsync() {
    if (!isRestoring || !restorePromise) {
      return Promise.resolve(saveNow());
    }
    var settle = function () { return saveNow(); };
    return restorePromise.then(settle, settle);
  }

  function saveOne(profileId) {
    var api = profilesApi();
    if (!api || !profileId) return false;
    try {
      var current = api.getAll();
      var profile = current[profileId];
      if (!profile) return false;
      var stored = readStoredProfiles();
      stored[profileId] = { data: JSON.parse(JSON.stringify(profile)), savedAt: Date.now() };
      if (!writeStoredProfiles(stored)) return false;
      syncSavedMenu();
      return true;
    } catch (error) {
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error);
      showSaveError();
      return false;
    }
  }


  // Selectable-skins bundle import: profiles for OTHER maps cannot
  // ingest here (cross-map import is identity-only, ratings would be
  // dropped), so park each in remembered storage under a deterministic
  // key. Switching to that skin restores it with ratings intact via
  // the remember-restore path. Explicit import = explicit consent to
  // store, even if Remember is off for ordinary profiles.
  function stashBundleProfiles(payloads) {
    var stored = readStoredProfiles();
    var count = 0;
    (payloads || []).forEach(function (data) {
      if (!data || typeof data !== "object" || !data.ratings) return;
      var skin = String(data.skin || "sexcapades").toLowerCase();
      var uuid = String((data.identity && data.identity.id) || data.profileUuid || "unknown").toLowerCase();
      stored["bundle-" + uuid + "-" + skin] = { data: JSON.parse(JSON.stringify(data)), savedAt: Date.now() };
      count++;
    });
    if (count) {
      try {
        SexcapadesRuntime.Storage.local.set(storageKey, JSON.stringify({ v: PROFILE_STORAGE_VERSION, savedAt: Date.now(), profiles: stored }));
      } catch (error) { if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error); return 0; }
      syncSavedMenu();
    }
    return count;
  }

  window.Sexcapades2xRememberProfiles = {
    stashBundleProfiles: stashBundleProfiles,
    saveNow: saveNow,
    saveNowAsync: saveNowAsync,
    saveOne: saveOne,
    flush: flushStoredProfiles,
    isEnabled: function () {
      var control = checkbox();
      return Boolean(rememberEnabled && (!control || control.checked));
    }
  };

  /* Restore ordering (2026-12-13, Hot List refresh defect):
     importData is ASYNC until the importers pack has loaded — it
     returns a promise for the imported id, not the id. The old
     synchronous loop counted that promise as a finished import and
     activated the remembered profile before it existed, so
     activation silently no-oped; the profile landed a moment later
     with nothing active, and a Hot List refreshed onto #app/list
     stayed on the empty "New profile" preview (0 rated) until the
     view was re-entered. Await every import, THEN activate: the
     activation re-opens an already-open Hot List for the restored
     profile, so ratings display without re-entering the view. */
  function restoreErrorText(error) {
    return String((error && error.message) || error || "unknown error").slice(0, 240);
  }

  // Second-chance restore: strip the sections most likely to throw
  // in ingest (imported children, local topics, history, loader
  // state) and retry with identity + ratings + notes intact. The
  // stored original is never modified; a successful fallback still
  // counts as restored, and saveNow then rewrites from the live
  // profile. Ratings are never invented or reinterpreted here.
  function sanitizedRestoreData(data) {
    var copy = JSON.parse(JSON.stringify(data));
    delete copy.importedChildren;
    delete copy.localTopics;
    delete copy.conversationHistory;
    delete copy.conversationFatigue;
    delete copy.loaderState;
    delete copy.importAttention;
    delete copy.blind; // a stored reveal flag must not block local restore
    if (!copy.ratings || typeof copy.ratings !== "object" || Array.isArray(copy.ratings)) copy.ratings = {};
    return copy;
  }

  async function loadStoredProfiles() {
    var api = profilesApi();
    if (!api || !api.importData) {
      var unavailable = new Error("Stored profiles could not be restored: the profile store is unavailable.");
      if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", unavailable);
      showRestoreError(1, [restoreErrorText(unavailable)]);
      settleProfilesRestore();
      return 0;
    }
    if (isRestoring) return restorePromise || 0;
    isRestoring = true;
    restorePromise = new Promise(function (resolve) {
      restoreDoneResolve = resolve;
    });
    restoreAttempted = true;
    var loaded = 0;
    var failed = 0;
    var details = [];
    var restoredIds = [];
    try {
      var payload = readStoredProfilePayload();
      var storedProfiles = (payload && payload.profiles) || {};
      var preferredActiveId = (payload && payload.activeProfileId) || null;
      try {
        var rawStored = SexcapadesRuntime.Storage.local.get(storageKey);
        if (rawStored) JSON.parse(rawStored);
      } catch (error) {
        if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-storage", error);
        failed++;
        details.push(restoreErrorText(error));
      }
      for (const profileId of Object.keys(storedProfiles)) {
        var entry = storedProfiles[profileId];
        var data = entry && typeof entry === "object" && "data" in entry ? entry.data : entry;
        if (!data || typeof data !== "object") {
          failed++;
          failedRestoreIds[profileId] = true;
          details.push(profileId + ": no data to restore");
          if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", new Error("Stored profile " + profileId + " has no data to restore."));
          continue;
        }
        var imported = null;
        var lastError = null;
        // Attempt 1 as stored; attempt 2 after a beat (skin/importers
        // may still be settling on first load); attempt 3 sanitized.
        for (var attempt = 0; attempt < 3 && !imported; attempt++) {
          try {
            if (attempt === 1) await new Promise(function (resolve) { SexcapadesRuntime.TimerManager.setTimeout(resolve, 1200); });
            imported = await api.importData(profileId, attempt === 2 ? sanitizedRestoreData(data) : data, { rememberRestore: true });
            if (!imported) lastError = new Error("importData returned false");
          } catch (error) {
            lastError = error;
            if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", error);
          }
        }
        if (imported) {
          loaded++;
          delete failedRestoreIds[profileId];
          restoredIds.push(typeof imported === "string" ? imported : profileId);
        } else {
          failed++;
          failedRestoreIds[profileId] = true;
          details.push((data.profileName || profileId) + ": " + restoreErrorText(lastError));
          if (typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("profile-import", new Error("Stored profile " + profileId + " could not be restored: " + restoreErrorText(lastError)));
        }
      }

      storageEverLoaded = true;

      if (restoredIds.length > 0 && typeof api.activate === "function") {
        var targetId = (preferredActiveId && restoredIds.indexOf(preferredActiveId) !== -1)
          ? preferredActiveId
          : restoredIds[0];
        if (targetId) {
          api.activate(targetId);
        }
      }

      if (failed) showRestoreError(failed, details);
      return loaded;
    } finally {
      isRestoring = false;
      // Restore touches profiles (ingest/activate) and any save
      // attempted mid-restore was refused, so restored profiles
      // could sit dirty with no new ratings and prompt on the
      // next refresh (Jason, 2026-12-21). Persist once here and
      // clear exactly the restored profiles' dirty marks; a
      // failed save keeps them dirty and shows its own error.
      if (rememberEnabled && saveNow() &&
          api && typeof api.markSaved === "function") {
        restoredIds.forEach(function (id) { api.markSaved(id); });
      }
      syncSavedMenu();
      settleProfilesRestore();
      if (restoreDoneResolve) restoreDoneResolve(loaded);
      restorePromise = null;
      restoreDoneResolve = null;
    }
  }

