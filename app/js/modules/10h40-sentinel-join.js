/* ================================================================
   10h40-sentinel-join.js — Session room, Phase 3 seam
   (Join entry / QR / join profile picker, 2026-12-22)
   — extracted from 10h-sentinel-room.js. Loaded before 10h in
   the bundle; required directly under Node. Bodies/strings
   moved verbatim; deps passed in, api destructured back
   under the same names in the room module.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var esc = deps.esc;
        var buildUi = deps.buildUi;
        var confirmJoin = deps.confirmJoin;
        var el = deps.el;
        var lookupRoom = deps.lookupRoom;
        var profileUuidFor = deps.profileUuidFor;
        var setGuestFocus = deps.setGuestFocus;
        var status = deps.status;
        var sxLocalStore = deps.sxLocalStore;
        var ui = deps.ui;

    // Arrived by QR / join link: #room=CODE&k=KEY (fragment only).
    // Open Session and look the room up, but do NOT join yet:
    // the person first chooses which profile on this device
    // records/comments. An OS-camera scan may land in a browser
    // with none of the installed app's profiles; that state is
    // stated plainly instead of silently minting a Guest seat.
    function setJoinEntryOpen(card, open) {
        ui.joinEntryOpen = !!open;
        if (!card) return;
        if (open && typeof resetGuestExplicit === "function") resetGuestExplicit(card);
        var entry = card.querySelector("[data-room-join-entry]");
        var noRoom = card.querySelector("[data-room-no-room]");
        if (entry) entry.hidden = !open;
        if (noRoom) noRoom.hidden = !!open;
    }
    /* Single-QR Discord prompt (Jason, 2026-12-23): the room
       QR carries voice=discord (+ the bot invite) only when
       Discord is the host's selected voice service. Capture
       it here; the prompt itself shows only after the guest
       joins the room, and the Stager Join Discord voice
       button remains the fallback if it is dismissed or no
       QR was used. A fresh scan re-arms a dismissed prompt. */
    function rememberDiscordQrPrompt(code, frag) {
        if (!frag || frag.voice !== "discord") {
            ui._discordQrPrompt = null;
            return;
        }
        var url = String(frag.discord || "");
        if (!/^https:\/\/(discord\.com|discord\.gg)\//.test(url))
            url = "";
        ui._discordQrPrompt = {
            code: String(code || "").toUpperCase(),
            url: url,
            channel: String(frag.channel || "").slice(0, 80),
            joined: false, dismissed: false };
        try {
            sxLocalStore().remove(
                "sxDiscordQrPromptDismissed." +
                ui._discordQrPrompt.code);
        } catch (e) { /* dismissal memory is best-effort */ }
    }
    function maybeAutoJoinFromFragment() {
        var frag = parseFragment();
        if (!frag.room || !frag.k || !ui.root) return false;
        if (ui.session && ui.session.code === frag.room) return false;
        if (ui.autoJoinCode === frag.room) return false;
        ui.autoJoinCode = frag.room;
        rememberDiscordQrPrompt(frag.room, frag);
        setGuestFocus(true);
        // The fragment carries the room key; take it out of the
        // address bar so a screenshot, reload, or shared URL does
        // not carry it further. The values are already captured.
        try {
            window.history.replaceState(null, "",
                window.location.pathname + window.location.search);
        } catch (e) { /* address bar keeps the fragment; join still runs */ }
        var card = ui.root;
        setJoinEntryOpen(card, true);
        card.querySelector("[data-room-join-box]").hidden = false;
        card.querySelector("[data-room-code]").value = frag.room;
        var openSentinel = function (tries) {
            if (window.SX && typeof window.SX.sxOpenSentinel === "function") {
                window.SX.sxOpenSentinel();
                if (card.scrollIntoView) card.scrollIntoView({ block: "start" });
                return;
            }
            if (tries < 40) /* raw timer: must survive bfcache/pagehide — retry: open sentinel view */ setTimeout(function () { openSentinel(tries + 1); }, 250);
        };
        openSentinel(0);
        refreshJoinProfilePicker(card);
        status("Room QR received — choose which profile joins, then tap Join this room.");
        lookupRoom(frag.room, null, frag.k, { fromQr: true });
        return true;
    }

    // Joiner QR capture: already inside the app, so scanning the
    // host QR here must work too — nobody should have to leave,
    // open a camera app, or type the code/key phrase. The QR
    // payload is the ordinary join link; parse only a Capades room
    // fragment (or this origin in local testing), then stop at
    // the profile-choice confirm — capture never joins by itself.
    function parseRoomQrPayload(text) {
        var raw = String(text || "").trim();
        if (!raw) return null;
        var frag = "";
        if (raw.charAt(0) === "#") frag = raw.slice(1);
        else {
            var url;
            try { url = new URL(raw); } catch (e) { return null; }
            var host = String(url.hostname || "").toLowerCase();
            var sameOrigin = typeof window !== "undefined" && window.location &&
                url.origin === window.location.origin;
            var capadesHost = host === "capades.io" || /\.capades\.io$/.test(host);
            if (!sameOrigin && !(url.protocol === "https:" && capadesHost)) return null;
            frag = String(url.hash || "").replace(/^#/, "");
        }
        var out = {};
        frag.split("&").forEach(function (part) {
            var i = part.indexOf("=");
            if (i <= 0) return;
            try {
                out[decodeURIComponent(part.slice(0, i))] =
                    decodeURIComponent(part.slice(i + 1));
            } catch (e) { /* malformed fragment part: ignore */ }
        });
        var code = String(out.room || "").trim().toUpperCase();
        var key = String(out.k || "").trim();
        if (!/^[A-Z2-9]{4}$/.test(code)) return null;
        if (!/^[A-Za-z0-9_-]{20,}$/.test(key)) return null;
        var parsed = { code: code, key: key };
        if (out.voice === "discord") {
            var discordUrl = String(out.discord || "");
            parsed.voice = "discord";
            parsed.discord =
                /^https:\/\/(discord\.com|discord\.gg)\//
                    .test(discordUrl) ? discordUrl : "";
            parsed.channel =
                String(out.channel || "").slice(0, 80);
        }
        return parsed;
    }
    function acceptRoomQrPayload(text, card) {
        var parsed = parseRoomQrPayload(text);
        if (!parsed) return false;
        rememberDiscordQrPrompt(parsed.code, parsed);
        stopRoomQrScan(card);
        card = card || ui.root;
        if (card) {
            var codeInput = card.querySelector("[data-room-code]");
            var phraseInput = card.querySelector("[data-room-phrase]");
            if (codeInput) codeInput.value = parsed.code;
            if (phraseInput) phraseInput.value = "";
            var joinBox = card.querySelector("[data-room-join-box]");
            if (joinBox) joinBox.hidden = false;
        }
        setGuestFocus(true);
        refreshJoinProfilePicker(card);
        status("Room QR captured — choose which profile joins room " + parsed.code + ".");
        lookupRoom(parsed.code, null, parsed.key, { fromQr: true });
        return true;
    }
    function loadRoomQrDecoder() {
        if (typeof window !== "undefined" && typeof window.jsQR === "function") {
            return Promise.resolve(window.jsQR);
        }
        var load = null;
        if (typeof window !== "undefined" && window.SX &&
            typeof window.SX.loadQrScanner === "function") load = window.SX.loadQrScanner;
        else if (typeof window !== "undefined" &&
            typeof window.__loadQrScanner === "function") load = window.__loadQrScanner;
        if (!load) return Promise.reject(new Error("QR reader unavailable"));
        return Promise.resolve(load()).then(function () {
            if (typeof window.jsQR !== "function") throw new Error("QR reader unavailable");
            return window.jsQR;
        });
    }
    function decodeRoomQrSource(source, width, height) {
        var jobs = [];
        if (typeof BarcodeDetector === "function") {
            jobs.push(Promise.resolve().then(function () {
                return new BarcodeDetector({ formats: ["qr_code"] }).detect(source);
            }).then(function (found) {
                return found && found[0] && found[0].rawValue ? found[0].rawValue : null;
            }).catch(function () { return null; }));
        }
        jobs.push(loadRoomQrDecoder().then(function (jsQR) {
            if (!width || !height || typeof document === "undefined") return null;
            var scale = Math.min(1, 1100 / Math.max(width, height));
            var canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(width * scale));
            canvas.height = Math.max(1, Math.round(height * scale));
            var ctx = canvas.getContext("2d", { willReadFrequently: true });
            if (!ctx) return null;
            ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
            var img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            var found = jsQR(img.data, img.width, img.height,
                { inversionAttempts: "attemptBoth" });
            return found && found.data ? found.data : null;
        }).catch(function () { return null; }));
        return Promise.all(jobs).then(function (values) {
            for (var i = 0; i < values.length; i++) if (values[i]) return values[i];
            return null;
        });
    }
    function stopRoomQrScan(card) {
        var scan = ui.qrScan;
        ui.qrScan = null;
        if (scan) {
            scan.stopped = true;
            if (scan.raf && typeof cancelAnimationFrame === "function") {
                cancelAnimationFrame(scan.raf);
            }
            if (scan.stream && scan.stream.getTracks) {
                scan.stream.getTracks().forEach(function (t) { t.stop(); });
            }
        }
        card = card || ui.root;
        if (card) {
            var panel = card.querySelector("[data-room-qr-panel]");
            var video = card.querySelector("[data-room-qr-video]");
            if (video) video.srcObject = null;
            if (panel) panel.hidden = true;
        }
    }
    function startRoomQrScan(card) {
        card = card || ui.root;
        if (!card) return Promise.resolve(false);
        stopRoomQrScan(card);
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            status("Camera capture is unavailable here — capture/choose a QR photo, or use the typed fallback.", true);
            return Promise.resolve(false);
        }
        var panel = card.querySelector("[data-room-qr-panel]");
        var video = card.querySelector("[data-room-qr-video]");
        status("Opening camera — point it at the host QR code.");
        return navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" } }, audio: false
        }).then(function (stream) {
            var scan = { stream: stream, raf: 0, busy: false, stopped: false, lastBad: "" };
            ui.qrScan = scan;
            video.srcObject = stream;
            panel.hidden = false;
            return Promise.resolve(video.play()).then(function () {
                status("Point the camera at the host QR code — then choose which profile joins.");
                var tick = function () {
                    if (scan.stopped || ui.qrScan !== scan) return;
                    if (!scan.busy && video.videoWidth && video.videoHeight) {
                        scan.busy = true;
                        decodeRoomQrSource(video, video.videoWidth, video.videoHeight)
                            .then(function (text) {
                                scan.busy = false;
                                if (scan.stopped || !text) return;
                                if (acceptRoomQrPayload(text, card)) return;
                                if (scan.lastBad !== text) {
                                    scan.lastBad = text;
                                    status("That QR is not a Capades room QR — keep pointing at the host code.", true);
                                }
                            }).catch(function () { scan.busy = false; });
                    }
                    scan.raf = requestAnimationFrame(tick);
                };
                tick();
                return true;
            });
        }).catch(function () {
            stopRoomQrScan(card);
            status("Camera permission was not granted — capture/choose a QR photo, or use the typed fallback.", true);
            return false;
        });
    }
    function decodeRoomQrPhoto(file, card) {
        if (!file) return Promise.resolve(false);
        status("Reading QR photo…");
        var bitmapJob = (typeof createImageBitmap === "function")
            ? createImageBitmap(file)
            : Promise.reject(new Error("no bitmap"));
        return bitmapJob.catch(function () {
            return new Promise(function (resolve, reject) {
                var img = new Image();
                var url = URL.createObjectURL(file);
                img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
                img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("bad image")); };
                img.src = url;
            });
        }).then(function (source) {
            var width = source.naturalWidth || source.width;
            var height = source.naturalHeight || source.height;
            return decodeRoomQrSource(source, width, height).then(function (text) {
                if (source.close) source.close();
                if (text && acceptRoomQrPayload(text, card)) return true;
                status("No Capades room QR found in that photo — try the live camera scan.", true);
                return false;
            });
        }).catch(function () {
            status("That photo could not be read — try the live camera scan.", true);
            return false;
        });
    }

    function parseFragment() {
        var out = {};
        (window.location.hash || "").replace(/^#/, "").split("&").forEach(function (part) {
            var i = part.indexOf("=");
            if (i > 0) out[decodeURIComponent(part.slice(0, i))] = decodeURIComponent(part.slice(i + 1));
        });
        return out;
    }
    /* Room display name (Jason, 2026-12-19): defaults to the
       first real name token in the profile name, skipping a
       leading "The" ("The Exhibitionist Jason" shows as
       "Exhibitionist", "Jason Mark Wrinkle" as "Jason"). It is
       not a separate stored setting: the field shows that
       default, and only typing in it creates an explicit
       override for this room entry. */
    function roomDisplayNameFor(profileName, override) {
        var explicit = String(override || "").trim().replace(/\s+/g, " ");
        if (explicit) return explicit.slice(0, 40);
        var tokens = String(profileName || "").trim().split(/\s+/).filter(Boolean);
        while (tokens.length > 1 &&
               tokens[0].toLowerCase().replace(/[^a-z]/g, "") === "the") {
            tokens.shift();
        }
        return (tokens[0] || "").slice(0, 40);
    }
    function displayNameOverride(card) {
        var input = card && card.querySelector("[data-room-name]");
        if (!input || input.getAttribute("data-room-name-explicit") !== "1") return "";
        return String(input.value || "").trim();
    }
    function myName(card) {
        var override = displayNameOverride(card);
        if (override) return override.slice(0, 40);
        var picked = selectedJoinProfile(card);
        if (picked.pid) return roomDisplayNameFor(picked.name) || "Guest";
        var v = (card.querySelector("[data-room-name]").value || "").trim();
        return v || "Guest";
    }
    /* Saved-but-not-loaded profiles (Jason, 2026-12-19: a lone
       profile on the phone, no profiles loaded in the room, and
       Join insisted on guest): remember-profiles storage holds
       the person's profile even when nothing is loaded into the
       store yet (remember off, restore not run, bundle parked
       for another map). The picker must offer those too, and
       choosing one loads it — guest is never the only door
       while a saved named profile sits on the device. */
    function savedJoinProfiles() {
        var out = [];
        try {
            var raw = sxLocalStore().get(
                "sexcapades_2x_remembered_profiles");
            if (!raw) return out;
            var payload = JSON.parse(raw);
            var profiles = payload && payload.profiles &&
                typeof payload.profiles === "object"
                ? payload.profiles : payload;
            if (!profiles || typeof profiles !== "object") return out;
            var activeSkin = String(window.SX && window.SX.SX_ACTIVE_SKIN ||
                "").toLowerCase();
            var byUuid = {};
            Object.keys(profiles).forEach(function (pid) {
                var entry = profiles[pid];
                var data = entry && typeof entry === "object" &&
                    "data" in entry ? entry.data : entry;
                if (!data || typeof data !== "object") return;
                if (data.sampleProfile === true || data.archetype === true) return;
                if (data.pairKind === "group" || data.kind === "group") return;
                var name = String(data.profileName || data.name ||
                    (data.identity && (data.identity.defaultName ||
                        data.identity.name)) || "").trim();
                if (!name || /^unknown$/i.test(name)) return;
                var uuid = String((data.identity && data.identity.id) ||
                    data.profileUuid || "").toLowerCase();
                var skin = String(data.skin || "").toLowerCase();
                var cand = { pid: pid, name: name, active: false,
                    saved: true, skin: skin, uuid: uuid };
                if (uuid && byUuid[uuid]) {
                    /* Same person saved for several maps: prefer
                       this map's copy. */
                    if (skin && skin === activeSkin &&
                        byUuid[uuid].skin !== activeSkin) byUuid[uuid] = cand;
                    return;
                }
                if (uuid) byUuid[uuid] = cand;
                out.push(cand);
            });
            out = out.filter(function (c) {
                return !c.uuid || byUuid[c.uuid] === c;
            });
        } catch (e) { /* saved discovery is best-effort */ }
        return out;
    }
    function loadSavedJoinProfile(pick) {
        if (!pick || !pick.saved) return Promise.resolve(pick && pick.pid);
        var api = window.Sexcapades2xProfiles;
        if (!api || typeof api.importData !== "function") {
            return Promise.resolve(null);
        }
        var data = null;
        try {
            var payload = JSON.parse(sxLocalStore().get(
                "sexcapades_2x_remembered_profiles") || "{}");
            var profiles = payload && payload.profiles ? payload.profiles : payload;
            var entry = profiles && profiles[pick.pid];
            data = entry && typeof entry === "object" && "data" in entry
                ? entry.data : entry;
        } catch (e) { data = null; }
        if (!data) return Promise.resolve(null);
        return Promise.resolve(api.importData(pick.pid, data,
            { autoSelect: true, rememberRestore: true }))
            .then(function (id) {
                return typeof id === "string" && id ? id : null;
            }).catch(function () { return null; });
    }
    function joinProfileOptions() {
        /* Eligibility, hardened (Jason, 2026-12-19, still forced
           to guest with a loaded profile after 1609): union EVERY
           place a loaded profile can live — ratings records, name
           table, raw state maps, the profiles API export list,
           active id from either store — with each source isolated
           so one throwing accessor cannot kill the whole picker
           and leave guest as the only door. A loaded profile is
           offered even unnamed. Only a true sample flag or a real
           pair/group pseudo-profile (source list present) is
           excluded; stale pair metadata on a person's profile
           never hides them. Saved-not-loaded profiles merge last. */
        var out = [];
        var ids = {};
        var names = {};
        var flags = {};
        var comparisons = {};
        var activeId = null;
        var store = null;
        function safe(fn, fallback) {
            try { var v = fn(); return v == null ? fallback : v; }
            catch (e) { return fallback; }
        }
        store = safe(function () { return window.FlexcapadesStore; }, null);
        var state = safe(function () { return window.SX && window.SX.State; }, null);
        var raw = safe(function () { return state && state.raw; }, null) || {};
        names = safe(function () {
            return state && typeof state.getNames === "function"
                ? state.getNames() : raw.names;
        }, {}) || {};
        flags = safe(function () {
            return state && typeof state.getSampleFlags === "function"
                ? state.getSampleFlags() : raw.sampleFlags;
        }, {}) || {};
        comparisons = raw.comparisons || {};
        activeId = safe(function () {
            return store && typeof store.getActiveProfileId === "function"
                ? store.getActiveProfileId() : null;
        }, null) || safe(function () {
            var api = window.Sexcapades2xProfiles;
            return api && typeof api.getActiveId === "function"
                ? api.getActiveId() : null;
        }, null) || safe(function () {
            return state && typeof state.getActiveProfileId === "function"
                ? state.getActiveProfileId() : null;
        }, null);
        function addIds(map) {
            if (!map || typeof map !== "object") return;
            Object.keys(map).forEach(function (pid) { if (pid) ids[pid] = true; });
        }
        addIds(safe(function () {
            return store && typeof store.getAllProfiles === "function"
                ? store.getAllProfiles() : null;
        }, null));
        addIds(names);
        addIds(raw.ratings);
        addIds(raw.names);
        addIds(raw.identities);
        addIds(raw.uuids);
        var exported = safe(function () {
            var api = window.Sexcapades2xProfiles;
            return api && typeof api.getAll === "function" ? api.getAll() : null;
        }, null);
        addIds(exported);
        addIds(safe(function () {
            var api = window.Sexcapades2xProfiles;
            if (!api || typeof api.getIds !== "function") return null;
            var m = {};
            (api.getIds() || []).forEach(function (pid) { m[pid] = true; });
            return m;
        }, null));
        if (activeId) ids[activeId] = true;
        /* Visible profile tabs are proof a profile is loaded on
           this device (Jason, 2026-12-19: loaded profile absent
           from picker, guest only, after three fixes). Union the
           tab strip itself, so no store-shape mismatch can hide
           a profile the person can see. A tab profile carrying a
           sample flag is still offered, labelled sample-flagged:
           explicitly choosing it to join claims it as their own
           recording profile (confirmJoin clears the flag); a
           sample with no tab stays excluded. */
        var tabProfiles = {};
        var tabOrder = {};
        var tabIdx = 0;
        safe(function () {
            if (typeof document === "undefined") return null;
            document.querySelectorAll(
                "#profileTabs [data-profile-tab-id]").forEach(function (el) {
                var pid = el.getAttribute("data-profile-tab-id");
                if (!pid) return;
                if (!Object.prototype.hasOwnProperty.call(tabOrder, pid)) {
                    tabOrder[pid] = tabIdx++;
                }
                var label = el.querySelector("[data-profile-label]");
                tabProfiles[pid] = String(
                    (label && (label.getAttribute("data-full-label") ||
                        label.textContent)) || "").trim();
                ids[pid] = true;
            });
            return null;
        }, null);
        Object.keys(ids).forEach(function (pid) {
            if (!pid) return;
            var sampleFlagged = flags[pid] === true;
            if (sampleFlagged && !tabProfiles.hasOwnProperty(pid)) return;
            var meta = comparisons && comparisons[pid];
            if (meta && (meta.isPseudoProfile === true ||
                    (meta.kind === "group" &&
                     Array.isArray(meta.sourceIds) &&
                     meta.sourceIds.length >= 2))) return;
            var name = safe(function () {
                return store && typeof store.getProfileName === "function"
                    ? String(store.getProfileName(pid) || "") : "";
            }, "");
            if (!name) name = String(names[pid] || (raw.names && raw.names[pid]) || "");
            if (!name && exported && exported[pid]) {
                var ex = exported[pid];
                name = String(ex.profileName || ex.name ||
                    (ex.identity && (ex.identity.defaultName ||
                        ex.identity.name)) || "");
            }
            if (!name && raw.identities && raw.identities[pid]) {
                var ident = raw.identities[pid];
                name = String(ident.defaultName || ident.name || "");
            }
            if (!name) name = tabProfiles[pid] || "";
            var opt = { pid: pid, name: name.trim() || "Unnamed profile",
                active: pid === activeId };
            if (sampleFlagged) opt.sampleFlagged = true;
            if (tabProfiles.hasOwnProperty(pid)) {
                opt.tab = true;
                opt.tabIndex = tabOrder[pid];
            }
            out.push(opt);
        });
        var loadedUuids = {};
        out.forEach(function (o) {
            var u = safe(function () { return profileUuidFor(o.pid); }, null);
            if (u) loadedUuids[String(u).toLowerCase()] = true;
        });
        safe(function () { return savedJoinProfiles(); }, [])
            .forEach(function (c) {
                if (ids[c.pid]) return;
                if (c.uuid && loadedUuids[c.uuid]) return;
                out.push(c);
            });
        out.sort(function (a, b) {
            var aHasTab = typeof a.tabIndex === "number";
            var bHasTab = typeof b.tabIndex === "number";
            if (aHasTab !== bHasTab) return aHasTab ? -1 : 1;
            if (aHasTab && bHasTab && a.tabIndex !== b.tabIndex) return a.tabIndex - b.tabIndex;
            if (a.active !== b.active) return a.active ? -1 : 1;
            if (!!a.saved !== !!b.saved) return a.saved ? 1 : -1;
            return String(a.name).localeCompare(String(b.name));
        });
        return out;
    }
    /* m92: leftmost loaded non-sample tab profile is the default room
       session profile at connect (host and join alike). */
    function leftmostTabProfile(options) {
        var list = Array.isArray(options) ? options : joinProfileOptions();
        var tabbedOwn = list.filter(function (o) {
            return o && !o.saved && typeof o.tabIndex === "number" && !o.sampleFlagged;
        }).sort(function (a, b) { return a.tabIndex - b.tabIndex; });
        if (tabbedOwn.length) return tabbedOwn[0];
        var loadedOwn = list.filter(function (o) {
            return o && !o.saved && !o.sampleFlagged;
        });
        if (loadedOwn.length) return loadedOwn[0];
        var tabbedAny = list.filter(function (o) {
            return o && !o.saved && typeof o.tabIndex === "number";
        }).sort(function (a, b) { return a.tabIndex - b.tabIndex; });
        if (tabbedAny.length) return tabbedAny[0];
        return list[0] || null;
    }
    /* Visible picker diagnostic (Jason, 2026-12-19): after three
       guest-only fixes, the join box itself states what this
       device sees — build, origin, skin, loaded/saved/tab
       counts, active profile and its sample flag — so a
       screenshot is evidence, not another guess. Own device
       only; nothing here leaves the phone. */
    function joinPickerDiagnostic(options) {
        function safe(fn, fallback) {
            try { var v = fn(); return v == null ? fallback : v; }
            catch (e) { return fallback; }
        }
        var build = safe(function () {
            var m = document.querySelector(
                'meta[name="sexcapades-build"]');
            return m && m.getAttribute("content");
        }, "?");
        var origin = safe(function () {
            return window.location.hostname;
        }, "?");
        var skin = safe(function () {
            return window.SX && window.SX.SX_ACTIVE_SKIN;
        }, "?");
        var store = safe(function () {
            return window.FlexcapadesStore;
        }, null);
        var loaded = safe(function () {
            return Object.keys(store.getAllProfiles() || {}).length;
        }, -1);
        var activeId = safe(function () {
            return store.getActiveProfileId();
        }, null);
        var activeName = activeId ? safe(function () {
            return store.getProfileName(activeId);
        }, "") : "";
        var activeSample = activeId ? safe(function () {
            var f = window.SX.State.getSampleFlags() || {};
            return f[activeId] === true;
        }, false) : false;
        var tabs = safe(function () {
            return document.querySelectorAll(
                "#profileTabs [data-profile-tab-id]").length;
        }, -1);
        var saved = safe(function () {
            return savedJoinProfiles().length;
        }, -1);
        var names = (options || []).map(function (o) {
            return o.name + (o.saved ? " (saved)" : "") +
                (o.sampleFlagged ? " (sample-flagged)" : "");
        }).join(", ") || "none";
        return "picker check · build " + build + " · " + origin +
            " · skin " + skin + " · loaded " + loaded +
            " · tabs " + tabs + " · saved " + saved +
            " · active " + (activeName || activeId || "none") +
            (activeSample ? " (sample-flagged)" : "") +
            " · offered: " + names;
    }
    function rememberedJoinProfilePid() {
        try { return sxLocalStore().get("sxJoinProfilePid") || ""; }
        catch (e) { return ""; }
    }
    function rememberJoinProfilePid(pid) {
        try {
            if (pid) sxLocalStore().set("sxJoinProfilePid", pid);
        } catch (e) { /* picker still defaults to active profile */ }
    }
    function refreshJoinProfilePicker(card) {
        card = card || ui.root;
        if (!card) return [];
        var sel = card.querySelector("[data-room-join-profile]");
        if (!sel) return [];
        var prior = sel.value || "";
        var options = joinProfileOptions();
        var diag = card.querySelector("[data-room-join-diagnostic]");
        if (diag) diag.textContent = joinPickerDiagnostic(options);
        /* Refresh fires on focus/pointerdown too (a profile may
           load after the join box rendered); rebuilding the
           select under an opening native dropdown can cancel
           it, so only rebuild when the option set changed. */
        var sig = options.map(function (o) {
            return o.pid + "|" + o.name + "|" + (o.active ? 1 : 0) +
                "|" + (o.saved ? 1 : 0) + "|" + (o.sampleFlagged ? 1 : 0);
        }).join(";");
        if (sel.getAttribute("data-options-sig") === sig && prior) {
            /* Same option set, but a stale guest value must not
               outrank a named profile (Jason, 2026-12-19). */
            if (prior === "__new__" && options.length &&
                    sel.getAttribute("data-guest-explicit") !== "1") {
                var leftmost0 = leftmostTabProfile(options);
                var rem0 = rememberedJoinProfilePid();
                sel.value = (leftmost0 && leftmost0.tab ? leftmost0.pid
                    : (options.some(function (o) { return o.pid === rem0; })
                        ? rem0 : options[0].pid));
            }
            syncJoinNameFromPicker(card);
            return options;
        }
        sel.setAttribute("data-options-sig", sig);
        sel.innerHTML = options.map(function (o) {
            return '<option value="' + esc(o.pid) + '">' + esc(o.name) +
                (o.active ? " (active)" :
                 o.saved ? " (saved on this device)" : "") +
                (o.sampleFlagged ? " (sample-flagged)" : "") + "</option>";
        }).join("") + '<option value="__new__">Join as guest (new profile)</option>';
        /* m92: leftmost loaded non-sample tab is the connect default;
           explicit dropdown choice wins for this join attempt, falling
           back to remembered choice when no profile tabs are mounted. */
        var remembered = rememberedJoinProfilePid();
        var leftmost = leftmostTabProfile(options);
        if (options.some(function (o) { return o.pid === prior; })) sel.value = prior;
        else if (prior === "__new__" && sel.getAttribute("data-guest-explicit") === "1" && options.length) sel.value = "__new__";
        else if (leftmost && leftmost.tab) sel.value = leftmost.pid;
        else if (options.some(function (o) { return o.pid === remembered; })) sel.value = remembered;
        else sel.value = leftmost ? leftmost.pid : (options.length ? options[0].pid : "__new__");
        var hint = card.querySelector("[data-room-join-profile-hint]");
        if (hint) hint.textContent = options.length
            ? "You join, record, and comment as this profile — pinned for this session (switching tabs later will not switch your room profile). Guest is only if none of these is you."
            : "No saved profiles are in this browser/app. If your profile lives in the installed Capades app, open that app and use Join a room in Stager there; otherwise join here as a guest with your name.";
        syncJoinNameFromPicker(card);
        return options;
    }
    function resetGuestExplicit(card) {
        /* A guest choice belongs to one join attempt only. A
           fresh Join/lookup defaults back to the named profile,
           so an earlier forced guest tap can never shadow a
           profile loaded since (Jason, 2026-12-19). */
        card = card || ui.root;
        var sel = card && card.querySelector("[data-room-join-profile]");
        if (sel) sel.removeAttribute("data-guest-explicit");
    }
    function selectedJoinProfile(card) {
        card = card || ui.root;
        var sel = card && card.querySelector("[data-room-join-profile]");
        var value = sel ? sel.value : "";
        var options = joinProfileOptions();
        var hit = options.filter(function (o) { return o.pid === value; })[0];
        if (!hit && options.length &&
                !(value === "__new__" && sel &&
                  sel.getAttribute("data-guest-explicit") === "1")) {
            /* Stale/empty/guest value while a named profile is
               on offer: leftmost tab wins (m92), else remembered,
               never a silent new guest. */
            var leftmostPick = leftmostTabProfile(options);
            var rem = rememberedJoinProfilePid();
            hit = (leftmostPick && leftmostPick.tab ? leftmostPick : null) ||
                options.filter(function (o) { return o.pid === rem; })[0] ||
                leftmostPick || options[0];
            if (sel) sel.value = hit.pid;
        }
        return hit ? { pid: hit.pid, name: hit.name, isNew: false,
                       saved: !!hit.saved, skin: hit.skin || "",
                       sampleFlagged: !!hit.sampleFlagged }
                   : { pid: null, name: "", isNew: true };
    }
    function syncJoinNameFromPicker(card) {
        var picked = selectedJoinProfile(card);
        var nameInput = card && card.querySelector("[data-room-name]");
        /* An explicit override survives picker changes; without
           one the field always shows the derived default. */
        if (nameInput && picked.pid && !displayNameOverride(card)) {
            nameInput.value = roomDisplayNameFor(picked.name);
        }
        return picked;
    }
    function openJoinScanner() {
        if (!ui.root) buildUi();
        var card = ui.root;
        if (!card) return Promise.resolve(false);
        if (window.SX && typeof window.SX.sxOpenSentinel === "function")
            window.SX.sxOpenSentinel();
        setJoinEntryOpen(card, true);
        card.querySelector("[data-room-join-box]").hidden = false;
        refreshJoinProfilePicker(card);
        if (card.scrollIntoView) card.scrollIntoView({ block: "start" });
        return startRoomQrScan(card);
    }
        return {
            setJoinEntryOpen: setJoinEntryOpen,
            maybeAutoJoinFromFragment: maybeAutoJoinFromFragment,
            parseRoomQrPayload: parseRoomQrPayload, acceptRoomQrPayload: acceptRoomQrPayload,
            loadRoomQrDecoder: loadRoomQrDecoder, decodeRoomQrSource: decodeRoomQrSource,
            stopRoomQrScan: stopRoomQrScan, startRoomQrScan: startRoomQrScan,
            decodeRoomQrPhoto: decodeRoomQrPhoto, parseFragment: parseFragment,
            roomDisplayNameFor: roomDisplayNameFor, displayNameOverride: displayNameOverride,
            myName: myName, savedJoinProfiles: savedJoinProfiles,
            loadSavedJoinProfile: loadSavedJoinProfile, joinProfileOptions: joinProfileOptions,
            leftmostTabProfile: leftmostTabProfile,
            joinPickerDiagnostic: joinPickerDiagnostic,
            rememberedJoinProfilePid: rememberedJoinProfilePid,
            rememberJoinProfilePid: rememberJoinProfilePid,
            refreshJoinProfilePicker: refreshJoinProfilePicker,
            resetGuestExplicit: resetGuestExplicit, selectedJoinProfile: selectedJoinProfile,
            syncJoinNameFromPicker: syncJoinNameFromPicker, openJoinScanner: openJoinScanner
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_JOIN = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_JOIN = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
