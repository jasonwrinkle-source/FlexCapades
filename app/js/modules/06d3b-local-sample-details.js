        async function sxSaveLocalSample() {
            if (!Hy || !vt[Hy]) return;
            try { await window.SX.sxLoadImporters(); } catch (err) {
                sxShowStatusToast("Could not read this profile to save it as a sample.", { tone: "error", persistent: true });
                return;
            }
            var name = String(wt[Hy] || "").trim() || "Profile";
            var payload;
            try {
                payload = yx.serialize("profile", { person: Hy });
            } catch (err) {
                sxShowStatusToast("Could not read this profile to save it as a sample.", { tone: "error", persistent: true });
                return;
            }
            if (!payload || !payload.ratings || !Object.keys(payload.ratings).length) {
                sxShowStatusToast("Rate at least one topic first — a sample needs ratings to load back.", { tone: "error", persistent: true });
                return;
            }
            payload.photos = [];
            payload.noFlash = true;
            var api = window.SX.SX_LOCAL_SAMPLES;
            var existingAbout = "";
            try {
                var list0 = (api && typeof api.list === "function") ? (api.list(sxLocalSampleSkin()) || {}) : {};
                Object.keys(list0).forEach(function (k) {
                    if (String((list0[k] || {}).name || "").trim().toLowerCase() === name.toLowerCase()) existingAbout = String(list0[k].about || "");
                });
            } catch (err) { existingAbout = ""; }
            sxLocalSampleAboutDialog(name, existingAbout, function (aboutText) {
                sxFinishLocalSampleSave(name, payload, aboutText);
            });
        }
        function sxFinishLocalSampleSave(name, payload, aboutText) {
            var entry = { kind: "sample", name: name, count: Object.keys(payload.ratings).length, payload: payload, identity: payload.identity || null, profileUuid: payload.profileUuid || (payload.identity && payload.identity.id) || null };
            if (aboutText) entry.about = aboutText;
            var api = window.SX.SX_LOCAL_SAMPLES;
            if (!api || typeof api.save !== "function") {
                sxShowStatusToast("Local samples are not available right now — reload and try again.", { tone: "error", persistent: true });
                return;
            }
            var saved;
            try { saved = api.save(sxLocalSampleSkin(), entry); } catch (err) { saved = null; }
            if (!saved) {
                sxShowStatusToast("This device could not store the sample — browser storage may be full.", { tone: "error", persistent: true });
                return;
            }
            sxShowStatusToast(saved.updated ? "Updated the local sample for " + name + "." : "Saved " + name + " as a local sample — find it in the Samples menu.");
            sxSyncLocalSampleBtn();
            sxMarkLoadedSamples();
        }
        /* Create a roster from ALL loaded profiles (2026-11-27, Jason):
           one action instead of the per-profile flow (load a sample,
           open About, add sample, close About, repeat). It lists every
           profile currently loaded on this skin, lets Jason type a
           one-liner per profile, saves them all as local samples tagged
           with one roster, and downloads the roster pack. The one-liner
           rides in entry.about, which the Samples menu (and each roster
           submenu) already shows as a hover tip (data-ui-tooltip) —
           never inline, so the menu stays uncluttered. Only real
           individual profiles are listed: group and pair
           pseudo-profiles are computed, not members, so they are
           excluded. The cap is enforced per new member through the
           freemium gate — which also closes the gap where a personal
           sample joining a roster would otherwise skip the gate in
           api.save (that gate only fires for a brand-new name). */
        function sxCreateRosterFromLoaded() {
            var skin = sxLocalSampleSkin();
            var api = window.SX.SX_LOCAL_SAMPLES;
            if (!api || typeof api.list !== "function" || typeof api.save !== "function") {
                sxShowStatusToast("Local samples are not available right now — reload and try again.", { tone: "error", persistent: true });
                return;
            }
            var engine = (window.SX && window.SX.SEXCAPADES_SYNC_ENGINE) || window.__SEXCAPADES_SYNC_ENGINE;
            var loaded = Object.keys(vt).filter(function (id) {
                var ratings = vt[id];
                if (!ratings || !Object.keys(ratings).length) return false;
                if (!String(wt[id] || "").trim()) return false;
                var pskin = profileSkins[id];
                if (pskin && pskin !== skin) return false;
                if (engine && typeof engine.isPseudoProfile === "function" && engine.isPseudoProfile(id)) return false;
                return true;
            }).map(function (id) {
                return { id: id, name: String(wt[id]).trim() };
            }).sort(function (a, b) { return a.name.localeCompare(b.name); });
            if (!loaded.length) {
                sxShowStatusToast("No profiles loaded on this map yet — load a profile first, then create a roster from it.", { tone: "error", persistent: true });
                return;
            }
            /* Prefill each one-liner from the existing local sample of
               the same name, and the roster name from the one roster
               these profiles already share (if any). */
            var existing = {};
            try {
                var list = api.list(skin) || {};
                Object.keys(list).forEach(function (k) {
                    var e = list[k] || {};
                    var nm = String(e.name || "").trim().toLowerCase();
                    if (nm && !(nm in existing)) existing[nm] = e;
                });
            } catch (err) { existing = {}; }
            var sharedRoster = null;
            loaded.forEach(function (p) {
                var e = existing[p.name.toLowerCase()];
                if (e && e.roster) {
                    if (sharedRoster === null) sharedRoster = String(e.roster);
                    else if (sharedRoster !== String(e.roster)) sharedRoster = "";
                }
            });
            sxRosterFromLoadedDialog(loaded, existing, sharedRoster || "", function (rosterName, oneLiners) {
                sxFinishRosterFromLoaded(skin, api, loaded, rosterName, oneLiners);
            });
        }
        function sxRosterFromLoadedDialog(loaded, existing, defaultRosterName, onDone) {
            var dlg = e.byId("sxRosterFromLoadedDlg");
            if (!dlg) {
                dlg = document.createElement("dialog");
                dlg.id = "sxRosterFromLoadedDlg";
                dlg.style.cssText = "border:none;background:transparent;padding:0;max-width:92vw;";
                var st = document.createElement("style");
                st.textContent = "#sxRosterFromLoadedDlg::backdrop{background:rgba(8,10,12,.55);}";
                document.head.appendChild(st);
                document.body.appendChild(dlg);
                dlg.addEventListener("click", function (ev) { if (ev.target === dlg) dlg.close(); });
            }
            function escAttr(s) { return String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
            function escText(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
            var rowsHtml = loaded.map(function (p, ix) {
                var about = "";
                var ex = existing[p.name.toLowerCase()];
                if (ex && ex.about) about = String(ex.about);
                return '<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">'
                    + '<div style="min-width:110px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;" title="' + escAttr(p.name) + '">' + escText(p.name) + '</div>'
                    + '<input type="text" data-roster-oneliner="' + ix + '" maxlength="300" placeholder="One-liner — the hover tip in the Samples menu" value="' + escAttr(about) + '" style="flex:1;min-width:0;background:#0f1214;color:#f2f4f6;border:1px solid #3a4550;border-radius:8px;padding:7px 8px;font:inherit;">'
                    + '</div>';
            }).join("");
            dlg.innerHTML = '<div style="background:#171b1f;color:#f2f4f6;border:1px solid #3a4550;border-radius:12px;padding:18px;width:520px;max-width:92vw;box-sizing:border-box;box-shadow:0 12px 40px rgba(0,0,0,.5);font:14px/1.45 system-ui,sans-serif;">'
                + '<div style="font-weight:600;font-size:16px;margin-bottom:8px;">Create roster from loaded profiles</div>'
                + '<div style="opacity:.75;margin-bottom:12px;">' + loaded.length + ' profile' + (loaded.length === 1 ? "" : "s") + ' loaded on this map. Each one-liner is the hover tip in the Samples menu — it never shows inline, so the menu stays uncluttered.</div>'
                + '<label for="sxRflName" style="display:block;margin-bottom:6px;">Roster name</label>'
                + '<input type="text" id="sxRflName" maxlength="80" placeholder="Roster name — e.g. Friday Knights" value="' + escAttr(defaultRosterName) + '" style="width:100%;box-sizing:border-box;background:#0f1214;color:#f2f4f6;border:1px solid #3a4550;border-radius:8px;padding:8px;font:inherit;margin-bottom:12px;">'
                + '<div style="max-height:280px;overflow-y:auto;margin-bottom:4px;">' + rowsHtml + '</div>'
                + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">'
                + '<button type="button" id="sxRflCancel" style="padding:8px 14px;border-radius:8px;border:1px solid #3a4550;background:transparent;color:inherit;font:inherit;cursor:pointer;">Cancel</button>'
                + '<button type="button" id="sxRflSave" style="padding:8px 14px;border-radius:8px;border:1px solid #3a4550;background:#2b6cb0;color:#fff;font:inherit;cursor:pointer;">Create roster &amp; download pack</button>'
                + '</div></div>';
            if (!dlg.open) dlg.showModal();
            e.byId("sxRflSave").onclick = function () {
                var rosterName = String(e.byId("sxRflName").value || "").trim();
                if (!rosterName) {
                    sxShowStatusToast("Give the roster a name first.", { tone: "error" });
                    e.byId("sxRflName").focus();
                    return;
                }
                var oneLiners = {};
                loaded.forEach(function (p, ix) {
                    var inp = dlg.querySelector('[data-roster-oneliner="' + ix + '"]');
                    if (inp) oneLiners[p.id] = String(inp.value || "").trim();
                });
                dlg.close();
                onDone(rosterName, oneLiners);
            };
            e.byId("sxRflCancel").onclick = function () { dlg.close(); };
            e.byId("sxRflName").focus();
        }
        async function sxFinishRosterFromLoaded(skin, api, loaded, rosterName, oneLiners) {
            try { await window.SX.sxLoadImporters(); } catch (err) {
                sxShowStatusToast("Could not read the loaded profiles to save the roster — nothing was saved.", { tone: "error", persistent: true });
                return;
            }
            var rosterKey = String(rosterName).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "roster";
            var fr = window.SX.SX_ROSTER_FREEMIUM;
            var currentCount = 0;
            try { currentCount = (fr && typeof fr.count === "function") ? (fr.count(skin, rosterKey) || 0) : 0; } catch (err) { currentCount = 0; }
            var rosterNames = {};
            try {
                var list0 = api.list(skin) || {};
                Object.keys(list0).forEach(function (k) {
                    var e = list0[k] || {};
                    if (e.rosterKey === rosterKey) rosterNames[String(e.name || "").trim().toLowerCase()] = true;
                });
            } catch (err) { /* roster membership read failed: treat all as new */ window.SX.sxErrLog("06d3-profile-about:555", err); }
            var savedN = 0, updatedN = 0, blocked = [], failed = [], skipped = [];
            var lastGate = null;
            loaded.forEach(function (p) {
                var payload;
                try { payload = yx.serialize("profile", { person: p.id }); } catch (err) { payload = null; }
                if (!payload || !payload.ratings || !Object.keys(payload.ratings).length) { skipped.push(p.name); return; }
                payload.photos = [];
                payload.noFlash = true;
                var entry = { kind: "sample", name: p.name, count: Object.keys(payload.ratings).length, payload: payload, roster: rosterName, rosterKey: rosterKey, identity: payload.identity || null, profileUuid: payload.profileUuid || (payload.identity && payload.identity.id) || null };
                var about = oneLiners[p.id] || "";
                if (about) entry.about = about;
                var isMember = Boolean(rosterNames[p.name.toLowerCase()]);
                if (!isMember && fr && typeof fr.ensureGate === "function") {
                    var g;
                    try { g = fr.ensureGate(skin, rosterKey, currentCount + 1); } catch (err) { g = null; }
                    if (g && !g.allowed) { lastGate = g; blocked.push(p.name); return; }
                }
                var saved = null;
                try { saved = api.save(skin, entry); } catch (err) { saved = null; }
                if (!saved) { failed.push(p.name); return; }
                if (!isMember) currentCount += 1;
                if (saved.updated) updatedN += 1; else savedN += 1;
            });
            /* The pack is the FULL roster (every local sample carrying
               this rosterKey), not just the profiles saved just now. */
            var members = [];
            try {
                var list1 = api.list(skin) || {};
                Object.keys(list1).forEach(function (k) {
                    var e = list1[k] || {};
                    if (e.rosterKey !== rosterKey) return;
                    var copy = JSON.parse(JSON.stringify(e));
                    delete copy.local;
                    if (!copy.identity && copy.payload && copy.payload.identity) copy.identity = copy.payload.identity;
                    if (!copy.profileUuid) copy.profileUuid = (copy.identity && copy.identity.id) || (copy.payload && copy.payload.profileUuid) || null;
                    members.push(copy);
                });
            } catch (err) { members = []; }
            if (members.length) {
                try {
                    var pack = { format: "flexcapades-roster", version: 1, skin: skin, name: rosterName, exportedAt: new Date().toISOString(), samples: members };
                    var blob = new Blob([JSON.stringify(pack, null, 2) + "\n"], { type: "application/json" });
                    var a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = skin + "-" + rosterKey + ".json";
                    document.body.appendChild(a);
                    a.click();
                    SexcapadesRuntime.TimerManager.setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
                } catch (err) { /* the roster is saved even if the download fails */ window.SX.sxErrLog("06d3-profile-about:602", err); }
            }
            var parts = [];
            if (savedN) parts.push(savedN + " added");
            if (updatedN) parts.push(updatedN + " updated");
            var msg = "Roster '" + rosterName + "' — " + (parts.length ? parts.join(", ") : "no members") + " (" + members.length + " total)" + (members.length ? ", pack downloaded." : ".");
            if (blocked.length) {
                msg += " " + blocked.length + " profile" + (blocked.length === 1 ? "" : "s") + " could not be added" + (lastGate && lastGate.reason ? " — " + lastGate.reason : " — the roster is at the free cap.");
            }
            if (failed.length) msg += " " + failed.length + " could not be saved — browser storage may be full.";
            if (skipped.length) msg += " " + skipped.length + " skipped (no ratings).";
            sxShowStatusToast(msg, (blocked.length || failed.length || skipped.length) ? { tone: "error" } : {});
            try { if (typeof api.refresh === "function") api.refresh(); } catch (err) { /* menu rebuild is best-effort */ window.SX.sxErrLog("06d3-profile-about:614", err); }
            sxSyncLocalSampleBtn();
            sxMarkLoadedSamples();
        }
        window.sxCreateRosterFromLoaded = sxCreateRosterFromLoaded;
        function sxRemoveLocalSample(key) {
            var api = window.SX.SX_LOCAL_SAMPLES;
            if (!api || typeof api.remove !== "function") return;
            /* (a) Removing a roster member is a membership change: if
               the roster is large / grandfathered, it needs an active
               registration window. Removing from a free roster is free. */
            var frRem = window.SX.SX_ROSTER_FREEMIUM;
            if (frRem && typeof frRem.gateRemove === "function" && typeof frRem.individualsOf === "function") {
                try {
                    var listR = (api.list && typeof api.list === "function") ? (api.list(sxLocalSampleSkin()) || {}) : {};
                    var entryR = listR[key];
                    if (entryR && entryR.rosterKey) {
                        var gRem = frRem.gateRemove(sxLocalSampleSkin(), String(entryR.rosterKey), frRem.individualsOf(entryR));
                        if (!gRem.allowed) {
                            if (typeof frRem.blockedToast === "function") frRem.blockedToast(gRem);
                            return;
                        }
                    }
                } catch (err) { /* a gate failure must not block a remove */ window.SX.sxErrLog("06d3-profile-about:637", err); }
            }
            var removedName;
            try { removedName = api.remove(sxLocalSampleSkin(), key); } catch (err) { removedName = false; }
            if (removedName) {
                sxShowStatusToast("Removed " + removedName + " from local samples.");
                sxSyncLocalSampleBtn();
                sxMarkLoadedSamples();
            }
        }
        let fw = !1;
        function sxDismissIndependentTip() {
            var t = e.byId("profileIndependentTip");
            t && (t.hidden = !0, t.style.display = "none"), fw = !0;
        }
        // DETAILS HARD BLOCK (owner ruling, 2026-10-27): the profile
        // details dialog opens ONLY for the profile of the tab active in
        // the viewport. bw() is the dialog's only opener, so the gate
        // lives here, ahead of every state change bw makes: a blocked
        // attempt opens nothing, changes no profile, writes nothing, and
        // never activates the target's tab - it refuses with a visible
        // toast naming the profile. While a pair (match) tab is active,
        // only that pair's own saved-group profile may open; its member
        // profiles may not. bw(null) is profile CREATION (not any existing
        // profile's details) and the transient guide profile has no tab
        // at all, so neither is a non-active profile's details; both pass.
        function sxDetailsBlocked(t) {
            const a = e.byId("toast"), r = e.byId("toastMessage");
            if (!a || !r) return;
            r.textContent = `Details for ${wt[t] || "that profile"} open only while its tab is the one on screen — switch to that tab first.`;
            a.dataset.tone = "error", a.setAttribute("role", "alert"), a.classList.add("is-persistent", "show");
        }
        // Sharing surfaced in About (2026-12-19): status at a
        // glance; Edit profile is where it is managed.
        function sxRenderSharingSurface(pid) {
            const text = e.byId("profileDialogSharingText"), btn = e.byId("profileDialogSharingManage");
            const section = e.byId("profileDialogSharingSection");
            if (!section || !text || !pid) return;
            section.hidden = true;
            text.textContent = "";
            if (btn && !btn.dataset.wired) {
                btn.dataset.wired = "1";
                btn.addEventListener("click", () => sxSetProfileDialogMode("edit"));
            }
            const fill = () => {
                if (Hy !== pid || !window.SX.sxSharingSummary) return;
                const sum = window.SX.sxSharingSummary(pid);
                const win = sum.window;
                section.hidden = false;
                text.textContent = (sum.shared
                    ? "Shared to Discord (" + (sum.scope || "private") + ")" +
                      (sum.viewUntil ? ", viewable until " + new Date(sum.viewUntil).toLocaleString() : ", no view expiry") +
                      (sum.autoUpdate ? ", auto-update on" : "") + ". "
                    : sum.revokedAt ? "Discord share revoked " + new Date(sum.revokedAt).toLocaleString() + " — restore it in Edit profile. "
                    : "Not shared to Discord. ") +
                    sum.keysActive + " active QR key(s)" +
                    (sum.keysRevoked ? ", " + sum.keysRevoked + " revoked" : "") + ". " +
                    "Sharing window: shared copies viewable " +
                    (win.viewUntilHours ? win.viewUntilHours + " hours" : "without expiry") +
                    "; new QR keys live " +
                    (win.keyLifetimeHours ? win.keyLifetimeHours + " hours" : "their default span") + ".";
            };
            if (window.SX.sxSharingSummary) fill();
            else if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().then(fill).catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d3-profile-about.js:831", e); });
        }
        function sxRenderDeviceAuth(profileUuid, retried) {
            const host = e.byId("profileDeviceAuth");
            if (!host) return;
            host.innerHTML = "";
            const api = window.SX && window.SX.sxSentinelRoom;
            if (!profileUuid) return;
            if (!api || !api.authenticateThisDevice) {
                /* Room API ships in the Sentinel pack, not features:
                   loading features then recursing looped forever on
                   the cached promise (YoBiche 2026-12-20). Load the
                   right pack, retry once, then say so plainly. */
                if (!retried && window.SX.sxLoadSentinel) {
                    host.textContent = "Device authentication: loading room tools…";
                    window.SX.sxLoadSentinel()
                        .then(() => sxRenderDeviceAuth(profileUuid, true))
                        .catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d3-profile-about.js:840", e); host.textContent = "Device authentication unavailable — room tools could not be loaded. Reopen this profile to retry."; });
                } else {
                    host.textContent = "Device authentication unavailable — room tools did not register. Reopen this profile to retry.";
                }
                return;
            }
            const line = document.createElement("p");
            line.textContent = "Device authentication: checking this device…";
            host.appendChild(line);
            const syncRow = document.createElement("p");
            const syncBtn = document.createElement("button");
            syncBtn.type = "button"; syncBtn.className = "action-btn primary";
            syncBtn.textContent = "QR authenticate";
            syncBtn.title = "One signed QR code authenticates another device for this profile — device signing only, no profile data. Share the profile itself via Discord or file.";
            syncBtn.addEventListener("click", () => {
                if (window.SX.sxQrAuthenticate) window.SX.sxQrAuthenticate(Hy);
                else if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().then(() => window.SX.sxQrAuthenticate && window.SX.sxQrAuthenticate(Hy));
            });
            syncRow.appendChild(syncBtn);
            const offerBtn = document.createElement("button");
            offerBtn.type = "button"; offerBtn.className = "action-btn";
            offerBtn.textContent = "Discord profile offer QR";
            offerBtn.title = "One QR code joins the capades.io Discord and offers this profile, sealed to the recipient's public key — no QR sequence, and the sync card keeps its room.";
            offerBtn.addEventListener("click", () => {
                if (window.SX.sxDiscordOfferViaQr) window.SX.sxDiscordOfferViaQr(Hy);
                else if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().then(() => window.SX.sxDiscordOfferViaQr && window.SX.sxDiscordOfferViaQr(Hy));
            });
            syncRow.appendChild(offerBtn);
            const shareBtn = document.createElement("button");
            shareBtn.type = "button"; shareBtn.className = "action-btn primary";
            shareBtn.textContent = "Share via Sentinel";
            shareBtn.title = "Preferred sharing: push this profile to Sentinel, mint permanent sync-card or temporary QR keys, load profiles via Sentinel.";
            shareBtn.addEventListener("click", () => {
                if (window.SX.sxDiscordShareDialog) window.SX.sxDiscordShareDialog(Hy);
                else if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().then(() => window.SX.sxDiscordShareDialog && window.SX.sxDiscordShareDialog(Hy));
            });
            syncRow.appendChild(shareBtn); host.appendChild(syncRow);
            // Sharing window, managed here in Edit profile: standing
            // terms the Share via Sentinel dialog starts from.
            const winRow = document.createElement("p");
            const winLabel = document.createElement("span");
            winLabel.textContent = "Sharing window — shared copy viewable ";
            const vuSel = document.createElement("select");
            [["0","without expiry"],["24","1 day"],["168","7 days"],["720","30 days"]]
                .forEach(([v,t]) => { const o=document.createElement("option"); o.value=v; o.textContent=t; vuSel.appendChild(o); });
            const keyLabel = document.createElement("span");
            keyLabel.textContent = "; new QR keys live ";
            const lifeSel = document.createElement("select");
            [["0","their default span"],["1","1 hour"],["4","4 hours"],["24","1 day"],["168","7 days"],["720","30 days"],["8760","1 year"]]
                .forEach(([v,t]) => { const o=document.createElement("option"); o.value=v; o.textContent=t; lifeSel.appendChild(o); });
            const applyWin = () => {
                if (!window.SX.sxSharingWindow) return;
                const w = window.SX.sxSharingWindow();
                vuSel.value = String(w.viewUntilHours || 0);
                lifeSel.value = String(w.keyLifetimeHours || 0);
            };
            const saveWin = () => {
                if (window.SX.sxSetSharingWindow) window.SX.sxSetSharingWindow({
                    viewUntilHours: Number(vuSel.value) || 0,
                    keyLifetimeHours: Number(lifeSel.value) || 0 });
            };
            vuSel.addEventListener("change", saveWin);
            lifeSel.addEventListener("change", saveWin);
            winRow.append(winLabel, vuSel, keyLabel, lifeSel);
            const winNote = document.createElement("p");
            winNote.textContent = "Share via Sentinel manages scope, QR keys (revoke and un-revoke), who got copies, and revoking or restoring the share. About shows the status.";
            host.append(winRow, winNote);
            if (window.SX.sxSharingWindow) applyWin();
            else if (window.SX.sxLoadImporters) window.SX.sxLoadImporters().then(applyWin).catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06d3-profile-about.js:905", e); });
            const pending = api.pendingDeviceClaims ? api.pendingDeviceClaims(profileUuid) : [];
            pending.forEach(claim => {
                const row = document.createElement("p");
                row.textContent = `⚠ New device claiming this profile in the live room (${claim.name}${claim.admitted ? "" : ", waiting"}). Enroll only if it really is them — a shared profile file carries the ID, not authority. `;
                const btn = document.createElement("button");
                btn.type = "button"; btn.className = "action-btn primary";
                btn.textContent = "Enroll that device";
                btn.addEventListener("click", () => {
                    if (api.enrollPendingDevice(claim.seatId)) sxRenderDeviceAuth(profileUuid);
                });
                row.appendChild(btn); host.appendChild(row);
            });
            api.thisDeviceEnrolled(profileUuid).then(enrolled => {
                if (enrolled) { line.textContent = "Device authentication: this device is authenticated for this profile ✓"; return; }
                line.textContent = "Device authentication: this device is not yet authenticated for this profile. ";
                const btn = document.createElement("button");
                btn.type = "button"; btn.className = "action-btn";
                btn.textContent = "Authenticate this device";
                btn.title = "Enroll this device's signing key for this profile on this device. A host still approves a new device the first time it joins their room.";
                btn.addEventListener("click", () => {
                    api.authenticateThisDevice(profileUuid).then(() => sxRenderDeviceAuth(profileUuid));
                });
                line.appendChild(btn);
            });
        }

        /* Device enrollment / person link (item 17, Jason
           2026-12-25): this device knows whose it is. The first
           profile created here enrolls the device to that person
           ID; later new profiles inherit the person ID instead of
           orphaning, and this device authenticates for them at
           once. An unenrolled device can instead enroll via an
           existing profile (Scan or Import / QR authenticate).
           The link is device-local; it never travels in a profile
           export as authority. */
        const SX_DEVICE_PERSON_KEY = "sxDevicePersonV1";
        function sxDevicePerson() {
            try {
                const v = JSON.parse(SexcapadesRuntime.Storage.local.get(SX_DEVICE_PERSON_KEY) || "null");
                return v && v.personId ? v : null;
            } catch (e) { return null; }
        }
        function sxEnrollDevicePerson(personId, name, about) {
            const rec = { personId: personId, name: name || "", about: about || "", enrolledAt: Date.now() };
            try { SexcapadesRuntime.Storage.local.set(SX_DEVICE_PERSON_KEY, JSON.stringify(rec)); } catch (e) { /* session-only */ }
            return rec;
        }
        function sxAuthenticateNewProfile(uuid) {
            const run = () => {
                const api = window.SX && window.SX.sxSentinelRoom;
                if (api && api.authenticateThisDevice) api.authenticateThisDevice(uuid);
            };
            if (window.SX && window.SX.sxSentinelRoom) run();
            else if (window.SX && window.SX.sxLoadSentinel)
                window.SX.sxLoadSentinel().then(run).catch(e => { if (window.SX && window.SX.sxErrLog) window.SX.sxErrLog("06d3b:auth", e); });
        }
        window.SX.sxDevicePerson = sxDevicePerson;
        function sxOpenProfileDetails(t = null, n = {}) {
            if (t && vt[t] && t !== ROXY_PROFILE_ID) {
                const sxTab = sxCurrentTab(), sxAllowed = sxTab ? t === (sxTab.groupId || null) : t === Mt;
                if (!sxAllowed) return sxDetailsBlocked(t), !1;
            }
            zy = null, sxCloseAddMenu(), sxCloseSampleSubmenus(), sxCloseModalDialog(kg), Hy = t && vt[t] ? t : null;
            const i = Hy ? sxNormalizeGenders(rt[Hy]) : [];
            Hg.value = Hy ? wt[Hy] : "", sxApplyGenderSelection(i), sxApplyOrientationSelection(Hy ? ot[Hy] : []), sxApplyRoleSelection(Hy ? st[Hy] : []), sxRenderSelfLabels(Hy), Pz.value = Hy ? String(pz[Hy] || "") : "",
            Kg.value = Hy ? sxNormalizeAgeText(lt[Hy]) : "", zg.value = Hy ? sxNormalizeLocationText(ct[Hy]) : "", sxFillContactFields(Hy ? ut[Hy] : null),
            im.value = Hy ? String(nt[Hy] || "") : "", rm.value = Hy ? String(it[Hy] || "") : "",
            sxRefreshAboutCounts(), Wy = Hy ? sxClonePhotoRecords(dt[Hy]) : [], lm.value = "", sxRenderPhotoThumbs(), sxRenderTimingSummary(Hy),
            // Cross-map identity (2026-12-16): name/About Me above are
            // THIS map's display overrides, prepopulated from the
            // identity defaults when the profile arrived from another
            // map. Show the profile ID and defaults; the checkbox is
            // the explicit way to promote this map's wording to the
            // defaults other maps prepopulate from.
            (function () {
                const box = e.byId("profileDetailsIdentity"), text = e.byId("profileDetailsIdentityText"), promote = e.byId("profileDetailsIdentityPromote");
                if (!box || !text || !promote) return;
                promote.checked = Boolean(Hy && sxProfileIdentity(Hy) && (sxProfileIdentity(Hy).defaultsSticky || (wt[Hy] === sxProfileIdentity(Hy).defaultName && String(nt[Hy] || "") === sxProfileIdentity(Hy).defaultAbout)));
                if (!Hy) {
                    const dp = sxDevicePerson();
                    box.hidden = !1;
                    promote.checked = !0;
                    if (dp) { Hg.value = dp.name || ""; im.value = dp.about || ""; }
                    text.textContent = dp
                        ? `This device is enrolled to ${dp.name || "you"} (person ID ${dp.personId}). Name and About are pre-filled from the person record; ratings start blank. The new profile is a new snapshot linked to that person ID — same person, every map, phone and Chromebook — and this device is authenticated for it. Edits here stay in this snapshot.`
                        : "This device is not enrolled to a person yet. Creating this profile enrolls this device to its person ID, so later profiles here link to the same person. Already have a profile on another device? Cancel and use Scan or Import (or QR authenticate in that profile) to enroll this device to it instead.";
                    return;
                }
                const ident = sxProfileIdentity(Hy);
                box.hidden = !1;
                text.textContent = ident ? `Profile ID ${ident.id} — the same ID on every map, no account. Default name: ${ident.defaultName || "—"}. Name and About Me above are this map's wording; gender and pronouns carry to other maps as defaults.` : "";
                sxRenderDeviceAuth(ident ? ident.id : null);
            })(),
            sxRefreshGenderPicker(), sxCloseGenderPicker(), sxRefreshOrientationPicker(),
            sxCloseOrientationPicker(), sxRefreshRolePicker(), sxCloseRolePicker(), sxMarkFieldInvalid("profileDetailsNameField", "profileDetailsNameError", !1),
            sxMarkFieldInvalid("profileDetailsGenderField", "profileDetailsGenderError", !1), sxMarkFieldInvalid("profileDetailsSexualityField", "profileDetailsSexualityError", !1),
            sxMarkFieldInvalid("profileDetailsAgeField", "profileDetailsAgeError", !1), sm.textContent = "",
            Uy = sxEditorStateText(), Gy = sxClonePhotoRecords(Wy), e.byId("saveProfileDetails").textContent = Hy ? "Save changes" : "Create profile",
            e.byId("profileDetailsLoadersLabel").textContent = Hy ? "Tests and imported values" : "Start with a test or import",
            sxSetProfileDialogMode("about" === n.mode && Hy ? "about" : "edit");
            const a = e.byId("profileIndependentTip"), r = !Hy && Object.keys(vt).filter(e => e !== Et).length >= 1;
            a.hidden = !r || fw, a.hidden || (a.style.display = ""), r && !fw && (fw = !0);
            var o = e.byId("dismissProfileIndependentTip");
            o && !o.dataset.dpiBound && (o.dataset.dpiBound = "1", o.addEventListener("click", sxDismissIndependentTip)),
            sxOpenModalDialog(_g), requestAnimationFrame(() => {
                const t = _g.querySelector(".dialog-body");
                t && (t.scrollTop = 0);
                const i = "about" === gw ? e.byId("profileDialogEdit") : n.focusPhotos ? e.byId("chooseProfilePhotos") : Hg;
                n.focusPhotos && i.scrollIntoView({
                    block: "center"
                }), i.focus({
                    preventScroll: "about" === gw
                });
            });
            return !0;
        }
        function sxSaveProfileDetails(e = null, t = "auto") {
            sxScoringProfileIds();
            const typedName = Hg.value.trim().replace(/\s+/g, " "), n = typedName || "New profile", nameWasBlank = !typedName, i = sxReadGenderSelection(), a = sxReadOrientationSelection(), r = sxReadRoleSelection(), sxLabelsRead = sxReadSelfLabelSelection(), sxLabels = null === sxLabelsRead ? sxNormalizeSelfLabels(Hy ? sxSelfLabels[Hy] : []) : sxLabelsRead, o = sxNormalizeAgeText(Kg.value), s = sxNormalizeLocationText(zg.value), l = Hy, c = sxClonePhotoRecords(Wy), d = l ? sxClampVeilLevel(vpt[l]) : 50, u = readContactBlocks();
            if (Kg.value.trim() && !o) return sxMarkFieldInvalid("profileDetailsAgeField", "profileDetailsAgeError", !0, "Enter an age from 18 to 120."),
            sm.textContent = "Check the age and try again." + (jY ? ` Then your ${jY} opens.` : ""), void (Kg.focus(), jY && sm.scrollIntoView({ block: "nearest" }));
            sxMarkFieldInvalid("profileDetailsNameField", "profileDetailsNameError", !1), sxMarkFieldInvalid("profileDetailsGenderField", "profileDetailsGenderError", !1), sxMarkFieldInvalid("profileDetailsSexualityField", "profileDetailsSexualityError", !1);
            if (sm.textContent = "", u.error) return sm.textContent = u.error + (jY ? ` Then your ${jY} opens.` : ""), void (u.field.focus(), jY && sm.scrollIntoView({ block: "nearest" }));
            const p = u.contact, h = im.value.trim().slice(0, 975), g = rm.value.trim().slice(0, 325), m = sxFindProfileByName(n), q = Pz.value.trim().slice(0, 60), promoteBox = document.getElementById("profileDetailsIdentityPromote"), promoteIdentity = Boolean(promoteBox && promoteBox.checked);
            // NOTE: this function's first parameter is also named e
            // (the converter kind), shadowing the outer DOM helper —
            // e.byId here threw on every Save and no rename landed.
            if (!nameWasBlank && m && m !== l) return sm.textContent = `${n} already has a profile — rename this one differently, or switch to that profile.` + (jY ? ` Then your ${jY} opens.` : ""),
            sxMarkFieldInvalid("profileDetailsNameField", "profileDetailsNameError", !0, `${n} already has a profile.`), Hg.focus(),
            void (Hg.select(), Hg.scrollIntoView({ block: "nearest" }));
            const sxEditVy = id => { const b = Vy; Vy = null, jY = null, b && b(id); };
            const f = l && zy && zy.id === l ? zy : null;
            if (zy = null, sxCloseModalDialog(_g), queueMicrotask(() => {
                (_g.open || _g.hasAttribute("open")) && sxCloseModalDialog(_g);
            }), Hy = null, Wy = [], lm.value = "", Uy = "", Gy = [], l) {
                if (!vt[l]) return;
                const u = wt[l] !== n || JSON.stringify(sxNormalizeGenders(rt[l])) !== JSON.stringify(i) || JSON.stringify(sxNormalizeOrientations(ot[l])) !== JSON.stringify(a) || JSON.stringify(sxNormalizeRoles(st[l])) !== JSON.stringify(r) || JSON.stringify(sxNormalizeSelfLabels(sxSelfLabels[l])) !== JSON.stringify(sxLabels) || sxNormalizeAgeText(lt[l]) !== o || sxNormalizeLocationText(ct[l]) !== s || JSON.stringify(sxClonePhotoRecords(dt[l])) !== JSON.stringify(c) || JSON.stringify(sxNormalizeContactRecord(ut[l])) !== JSON.stringify(p) || String(nt[l] || "") !== h || String(it[l] || "") !== g || sxClampVeilLevel(vpt[l]) !== d || String(pz[l] || "") !== q;
                // Identity (2026-12-16): gender/pronouns are identity
                // defaults and always update; name/about are this
                // map's overrides and become the cross-map defaults
                // only when the person checked the promote box.
                const identBefore = sxProfileIdentity(l);
                profileIdentities[l] = {
                    id: identBefore ? identBefore.id : sxProfileUuid(l),
                    personId: identBefore && identBefore.personId ? identBefore.personId : (sxDevicePerson() || {}).personId || (identBefore ? identBefore.id : sxProfileUuid(l)),
                    defaultName: promoteIdentity ? n : identBefore ? identBefore.defaultName : n,
                    defaultAbout: promoteIdentity ? h : identBefore ? identBefore.defaultAbout : h,
                    gender: i.slice(),
                    pronouns: q,
                    defaultsSticky: promoteIdentity
                };
                const identChanged = !identBefore || JSON.stringify(profileIdentities[l]) !== JSON.stringify(identBefore);
                return wt[l] = n, rt[l] = i, ot[l] = a, st[l] = r, sxSelfLabels[l] = sxLabels, pz[l] = q, lt[l] = o, ct[l] = s, dt[l] = c,
                ut[l] = p, nt[l] = h, it[l] = g, vpt[l] = d, (u || identChanged) && sxTouchProfile(l), sxSendConsentedSurvey("save", l), void requestAnimationFrame(() => {
                    sxRenderProfileTabs(), sxRequestMapPaint({
                        animate: !1
                    }), Cn.getBoundingClientRect(), Oc.open && sxPrepScribeDialog(), f ? f.action() : "outline" === e ? sxOpenHotList(l) : "testchooser" === e ? sxOpenTestChooser(l) : e ? sxOpenResultConverter(e, t, l) : sxEditVy(l);
                });
            }
            const y = sxAllocateProfileId(n);
            SX_PROFILE_RECORD_LISTS.forEach(e => e[y] = {}), wt[y] = n, rt[y] = i, ot[y] = a, st[y] = r, sxSelfLabels[y] = sxLabels, pz[y] = q, lt[y] = o, ct[y] = s,
            dt[y] = c, ut[y] = p, nt[y] = h, it[y] = g, vpt[y] = d, vht[y] = !1, profileUuids[y] = makeProfileUuid(), sampleProfileFlags[y] = !1,
            profileIdentities[y] = { id: profileUuids[y], personId: (sxDevicePerson() || {}).personId || profileUuids[y], defaultName: n, defaultAbout: h, gender: i.slice(), pronouns: q, defaultsSticky: promoteIdentity },
            sxDevicePerson() || sxEnrollDevicePerson(profileUuids[y], n, h), sxAuthenticateNewProfile(profileUuids[y]),
            sxTouchProfile(y), sxAdoptDraftRatings(y),
            sxAutoSelect(y), sxActivateProfile(y, {
                blankStart: !0
            }), sxSendConsentedSurvey("save", y);
            const b = Vy;
            Vy = null, jY = null, "outline" === e ? sxOpenHotList(y) : "testchooser" === e ? sxOpenTestChooser(y) : e ? sxOpenResultConverter(e, t, y) : b && b(y);
        }
