        async function sxHaltQrCamera() {
            Bx && cancelAnimationFrame(Bx), Bx = 0, Ox && (Ox.getTracks().forEach(e => e.stop()), 
            Ox = null), Rx.srcObject = null, Dx.hidden = !0;
        }
        async function sxWatchQrCamera() {
            if (Ox) {
                try {
                    const e = await sxScanProfileQrImage(Rx);
                    if (e && await sxImportNumberedQr(e)) return void await sxHaltQrCamera();
                } catch (e) {
                    sxSetImportStatus(`QR import failed: ${e.message || "That QR code could not be read."}`, "error", !0);
                }
                Bx = requestAnimationFrame(sxWatchQrCamera);
            }
        }
        async function sxOpenQrCamera() {
            sxSendEvent("scan_started");
            try {
                await sxHaltQrCamera(), Ox = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: {
                            ideal: "environment"
                        }
                    },
                    audio: !1
                }), Rx.srcObject = Ox, Dx.hidden = !1, await Rx.play(), sxSetImportStatus("Point the camera at a QR key code or a profile-data QR. A QR key imports as a separate profile after you confirm. For a numbered set, scan every code in any order.", "busy"), 
                sxWatchQrCamera();
            } catch (e) {
                sxSetImportStatus("Camera scanning is unavailable or permission was not granted.", "error", !0);
            }
        }
        e.byId("startQrCamera") && (e.byId("startQrCamera").onclick = sxOpenQrCamera), e.byId("stopQrCamera") && (e.byId("stopQrCamera").onclick = sxHaltQrCamera);
        let Zx = 0;
        async function sxImportEmbeddedQr(e, t, n) {
            if (n !== Zx) throw new Error("Import cancelled.");
            sxSetImportStatus("No embedded profile data found. Looking for a profile QR…", "busy"), await sxYieldToNextFrame();
            const i = await sxScanProfileQrImage(e, !0);
            if (n !== Zx) throw new Error("Import cancelled.");
            const a = i.filter(e => sxParseScp4Chunk(e) || /profile-offer\/#[A-Za-z0-9_-]+/.test(String(e || "")) || String(e || "").startsWith("SCP3:") || String(e || "").startsWith("SCP2J:"));
            if (!a.length) throw t;
            let r = null, o = null;
            for (const e of a) {
                o = sxParseScp4Chunk(e) || o;
                const t = await sxImportNumberedQr(e, "metadata has been stripped, data has been recovered from QR code.");
                t && (r = t), await sxYieldToNextFrame();
            }
            if (r) return r;
            if (o) {
                const e = Gx.get(o.bundleId), t = e ? e.parts.size : 0;
                throw new Error(`Found ${t} of ${o.total} numbered profile QR codes. Try the original image or scan the missing codes with the camera.`);
            }
            throw t;
        }
        function sxImportProfileFile(t, onDone) {
            if (!t) return;
            const n = ++Zx;
            sxSetImportStatus(`Reading ${t.name}…`, "busy");
            const i = new FileReader;
            i.onload = async () => {
                if (n !== Zx) return;
                const a = new Uint8Array(i.result), r = 137 === a[0] && 80 === a[1] && 78 === a[2] && 71 === a[3], o = "application/pdf" === t.type || /\.pdf$/i.test(t.name) || 37 === a[0] && 80 === a[1] && 68 === a[2] && 70 === a[3], s = "application/json" === t.type || "application/vnd.capades.profile" === t.type || /\.(?:json|hypermap|capadesio)(?:\s*\(\d+\))?$/i.test(t.name) || 123 === a.find(e => 32 !== e && 9 !== e && 10 !== e && 13 !== e && 239 !== e && 187 !== e && 191 !== e), l = "image/svg+xml" === t.type || /\.svg$/i.test(t.name), c = /\.svgz$/i.test(t.name) || 31 === a[0] && 139 === a[1], d = String(t.type || "").startsWith("image/") || r;
                let u = "read";
                try {
                    if (await sxYieldToNextFrame(), n !== Zx) return;
                    if (s) {
                        u = "json";
                        const text = (new TextDecoder).decode(a);
                        let sealed = null;
                        try { const j = JSON.parse(text); if (j && j.app === "capades-sealed-profile") sealed = j; } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:1306", e); }
                        if (sealed) {
                            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
                            const plain = window.SX.sxSentinelRoom && window.SX.sxSentinelRoom.openSealedProfile
                                ? await window.SX.sxSentinelRoom.openSealedProfile(sealed) : null;
                            if (!plain) throw new Error("This profile is sealed to a different recipient key — only that person's device can open it.");
                            sxMergeAsShared(await yx.parse("json", plain));
                        } else sxMergeAsShared(await yx.parse("json", text));
                    } else if (o) u = "pdf", 
                    sxMergeAsShared(await yx.parse("pdf", a)); else if (l || c) {
                        u = c ? "svgz" : "svg";
                        let e = a;
                        if (c) {
                            if ("function" != typeof DecompressionStream) throw new Error("This browser cannot open SVGZ files. Import the uncompressed SVG instead.");
                            e = new Uint8Array(await new Response(new Blob([ a ]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
                        }
                        const i = (new DOMParser).parseFromString((new TextDecoder).decode(e), "image/svg+xml");
                        if (i.querySelector("parsererror") || !i.documentElement || "svg" !== i.documentElement.localName) throw new Error("This SVG file is not valid.");
                        const r = i.querySelector("metadata > sexcapades-profile, sexcapades-profile");
                        if (r && String(r.textContent || "").trim()) {
                            let e;
                            try {
                                e = JSON.parse(r.textContent);
                            } catch (e) {
                                throw new Error("The profile data embedded in this SVG is damaged or incomplete.");
                            }
                            u = "profile", sxMergeAsShared(await window.SX.sxProfileCrypto.maybeDecrypt(e));
                        } else {
                            if (c) throw new Error("This SVGZ does not contain embedded Sexcapades profile data.");
                            u = "qr", await sxImportEmbeddedQr(t, new Error("This SVG does not contain embedded Sexcapades profile data."), n);
                        }
                    } else {
                        if (!d) throw new Error("Choose a .CapadesIO file, or a current Sexcapades SVG, SVGZ, PNG, PDF, sync card or profile-QR image, or profile JSON file.");
                        if (r) {
                            let e = null;
                            try {
                                e = await yx.parse("png", a);
                            } catch (e) {
                                u = "qr", await sxImportEmbeddedQr(t, e, n);
                            }
                            if (e) {
                                u = "profile";
                                const t = sxMergeAsShared(e.payload);
                                e.vcard && sxApplyImportedVcard(e.vcard, t);
                            }
                        } else u = "qr", await sxImportEmbeddedQr(t, new Error("This image does not contain a readable Sexcapades profile-data QR code."), n);
                    }
                } catch (e) {
                    n === Zx && sxShowImportFailure(e, t, u);
                }
                "function" == typeof onDone && onDone();
            }, i.onerror = () => {
                n === Zx && sxShowImportFailure(new Error("The file could not be read."), t, "read"), "function" == typeof onDone && onDone();
            }, i.readAsArrayBuffer(t);
        }
        function sxImportSelectedFile(e) {
            const t = (e && e.sxCapturedFile) || (e && e.target && e.target.files && e.target.files[0]);
            t && sxImportProfileFile(t, () => {
                if (e && e.target) e.target.value = "";
            });
        }
        let sxLaunchQueueInstalled = !1;
        function sxWaitForActiveSkinReady(maxWaitMs = 4000) {
            return new Promise(resolve => {
                if (window.SX.SX_ACTIVE_SKIN) return void resolve();
                const started = Date.now(), timer = /* raw timer: must survive bfcache/pagehide — poll: wait-for-skin promise guarantee */ setInterval(() => {
                    if (window.SX.SX_ACTIVE_SKIN || Date.now() - started >= maxWaitMs) {
                        clearInterval(timer), resolve();
                    }
                }, 60);
            });
        }
        /* File-open skin stash (2026-11-27): the sessionStorage key the
           launch consumer reads on boot. A file bound for Sexcapades is
           stashed here BEFORE the gate redirect, so it survives the
           gate round-trip (same origin) and imports on return. Appends
           to any existing stash; never overwrites it. */
        function sxStashLaunchFile(name, text) {
            try {
                const key = "sx_launch_hypermap_files";
                let items = [];
                try {
                    const raw = window.sessionStorage && SexcapadesRuntime.Storage.session.get(key);
                    if (raw) { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) items = parsed; }
                } catch (e) { items = []; }
                items.push({ name: name, text: text });
                if (window.sessionStorage) SexcapadesRuntime.Storage.session.set(key, JSON.stringify(items));
            } catch (e) { /* stash is best-effort; the load still redirects */ window.SX.sxErrLog("06c-converter-pipeline:683", e); }
        }
        async function sxImportHypermapText(name, text) {
            await sxWaitForActiveSkinReady();
            try {
                const parsed = await yx.parse("json", String(text || ""));
                /* Open in the file's own skin (2026-11-27): a .hypermap
                   carries its skin id in parsed.skin. If it names a
                   known skin different from the current one, switch in
                   place first (FlexcapadesSkins.load), then import.
                   Trade-off: the browser URL / PWA shell stays on the
                   opening subdomain (e.g. flex.capades.io showing
                   Polis) — a cross-subdomain redirect would need
                   fragile file transport (sessionStorage is per-origin).
                   If the skin is missing/unknown, or the switch fails,
                   fall back to importing into the current skin. */
                const targetSkin = parsed && typeof parsed.skin === "string" ? parsed.skin : null;
                const currentSkin = (window.FlexcapadesSkins && typeof window.FlexcapadesSkins.active === "function")
                    ? window.FlexcapadesSkins.active()
                    : (window.SX.SX_ACTIVE_SKIN || null);
                const catalog = window.SX.SX_SKINS || null;
                const canSwitch = targetSkin && targetSkin !== currentSkin && catalog && catalog[targetSkin]
                    && window.FlexcapadesSkins && typeof window.FlexcapadesSkins.load === "function";
                if (canSwitch) {
                    if (targetSkin === "sexcapades" && window.SX.SX_HAS_GATE_PASS && !window.SX.SX_HAS_GATE_PASS()) {
                        /* Gate edge case: switching to Sexcapades without
                           a pass redirects to the gate, which would drop
                           this in-memory file. Stash it first, then load.
                           The gate round-trip stays on this origin, so the
                           stash survives and the file imports on return.
                           Do NOT await the load and do NOT fall through:
                           the redirect is synchronous, so awaiting would
                           run the merge below into the wrong skin before
                           navigation. */
                        sxStashLaunchFile(name, text);
                        try { window.FlexcapadesSkins.load(targetSkin); } catch (e) { /* stash covers the file */ window.SX.sxErrLog("06c-converter-pipeline:718", e); }
                        return;
                    }
                    try {
                        await window.FlexcapadesSkins.load(targetSkin);
                    } catch (err) {
                        window.SX.sxErrLog("launch-queue-skin-switch", err);
                        sxShowStatusToast("Could not switch to the file's skin — importing into the current skin.", {
                            tone: "error",
                            persistent: !0
                        });
                    }
                }
                const importedId = sxMergeAsShared(parsed);
                const label = importedId && sxProfileNames[importedId] ? sxProfileNames[importedId] : (name || "profile");
                if (importedId) sxShowStatusToast(`Imported ${label} from ${name || ".CapadesIO"}`);
            } catch (err) {
                const msg = yx.errorMessage(err, "The .CapadesIO file could not be imported.");
                sxShowStatusToast(`Import failed (${name || ".CapadesIO"}): ${msg}`, {
                    tone: "error",
                    persistent: !0
                });
            }
        }
        /* Roster sniff (2026-11-27): a roster pack is JSON with
           format "flexcapades-roster" (mirrors ROSTER_FORMAT in
           02-samples-rosters.js) and a samples array. */
        function sxIsRosterParsed(parsed) {
            return !!(parsed && parsed.format === "flexcapades-roster" && Array.isArray(parsed.samples));
        }
        async function sxImportRosterText(name, text) {
            await sxWaitForActiveSkinReady();
            let parsed = null;
            try {
                parsed = await yx.parse("json", String(text || ""));
            } catch (err) {
                const msg = yx.errorMessage(err, "That file could not be read as a roster pack.");
                sxShowStatusToast(`Import failed (${name || ".roster"}): ${msg}`, {
                    tone: "error",
                    persistent: !0
                });
                return;
            }
            if (!sxIsRosterParsed(parsed)) {
                /* Not a roster pack — importPack says so itself (its own
                   "That file is not a roster pack." toast). */
                if (window.SX.SX_ROSTER && typeof window.SX.SX_ROSTER.importPack === "function") {
                    window.SX.SX_ROSTER.importPack(parsed, "file");
                } else {
                    sxShowStatusToast("That file is not a roster pack.", {
                        tone: "error",
                        persistent: !0
                    });
                }
                return;
            }
            /* Skin switch (same pattern as the profile path): a roster
               only loads on its own skin, and importPack rejects a
               mismatched skin — so switch in place BEFORE importing. */
            const targetSkin = typeof parsed.skin === "string" ? parsed.skin : null;
            const currentSkin = (window.FlexcapadesSkins && typeof window.FlexcapadesSkins.active === "function")
                ? window.FlexcapadesSkins.active()
                : (window.SX.SX_ACTIVE_SKIN || null);
            const catalog = window.SX.SX_SKINS || null;
            const canSwitch = targetSkin && targetSkin !== currentSkin && catalog && catalog[targetSkin]
                && window.FlexcapadesSkins && typeof window.FlexcapadesSkins.load === "function";
            if (canSwitch) {
                if (targetSkin === "sexcapades" && window.SX.SX_HAS_GATE_PASS && !window.SX.SX_HAS_GATE_PASS()) {
                    /* Gate edge case: same as the profile path — stash
                       first, load WITHOUT awaiting (it redirects to the
                       gate), and return. The stash reader imports the
                       roster on return. */
                    sxStashLaunchFile(name, text);
                    try { window.FlexcapadesSkins.load(targetSkin); } catch (e) { /* stash covers the file */ window.SX.sxErrLog("06c-converter-pipeline:791", e); }
                    return;
                }
                try {
                    await window.FlexcapadesSkins.load(targetSkin);
                } catch (err) {
                    window.SX.sxErrLog("launch-queue-roster-skin-switch", err);
                    sxShowStatusToast("Could not switch to the roster's skin — importing into the current skin.", {
                        tone: "error",
                        persistent: !0
                    });
                }
            }
            if (window.SX.SX_ROSTER && typeof window.SX.SX_ROSTER.importPack === "function") {
                window.SX.SX_ROSTER.importPack(parsed, "file");
            } else {
                sxShowStatusToast("Roster packs are not available right now — reload and try again.", {
                    tone: "error",
                    persistent: !0
                });
            }
        }
        /* Shared file-open dispatch (2026-11-27): a launched file can be
           a profile (.hypermap / .capadesIO / .json) or a roster pack
           (.roster, or a .json whose content is a roster). A .roster
           file routes to the roster import (extension wins); a .json
           file is decided by the content sniff, so a roster .json is
           not misread as a profile. Used by BOTH the launchQueue
           consumer and the boot stash reader, so a stashed roster
           (gate case) routes correctly too. */
        async function sxImportLaunchFile(name, text) {
            const isRosterExt = /\.(?:roster)$/i.test(name || "");
            let parsed = null, parsedOk = false;
            try { parsed = await yx.parse("json", String(text || "")); parsedOk = true; } catch (e) { parsedOk = false; }
            if (isRosterExt || (parsedOk && sxIsRosterParsed(parsed))) {
                await sxImportRosterText(name, text);
                return;
            }
            /* Not a roster — the profile path (it parses again and
               reports its own errors for unreadable JSON). */
            await sxImportHypermapText(name, text);
        }
        function sxInstallHypermapLaunchConsumer() {
            if (sxLaunchQueueInstalled) return;
            sxLaunchQueueInstalled = !0;
            try {
                const stashed = window.sessionStorage && SexcapadesRuntime.Storage.session.get("sx_launch_hypermap_files");
                if (stashed) {
                    SexcapadesRuntime.Storage.session.remove("sx_launch_hypermap_files");
                    const items = JSON.parse(stashed);
                    Array.isArray(items) && items.forEach(item => {
                        item && "string" == typeof item.text && sxImportLaunchFile(item.name || "profile.hypermap", item.text);
                    });
                }
            } catch (err) {
                window.SX.sxErrLog("launch-queue-stash", err);
            }
            /* Android share_target stash: the service worker parked
               shared .CapadesIO file texts in a dedicated cache
               (Chrome for Android has no file_handlers association).
               Import once, then delete so a reload never re-imports. */
            try {
                if (window.caches && "function" == typeof window.caches.open) {
                    window.caches.open("sx-shared-files").then(async cache => {
                        const res = await cache.match("/__sx_shared_files");
                        if (!res) return;
                        await cache.delete("/__sx_shared_files");
                        const items = await res.json();
                        if (Array.isArray(items)) {
                            for (const item of items) {
                                if (item && "string" == typeof item.text) {
                                    await sxImportLaunchFile(item.name || "profile.CapadesIO", item.text);
                                }
                            }
                        }
                    }).catch(err => window.SX.sxErrLog("shared-files-stash", err));
                }
            } catch (err) {
                window.SX.sxErrLog("shared-files-stash", err);
            }
            if ("launchQueue" in window && window.launchQueue && "function" == typeof window.launchQueue.setConsumer) {
                window.launchQueue.setConsumer(async launchParams => {
                    if (!launchParams || !Array.isArray(launchParams.files) || !launchParams.files.length) return;
                    for (const handle of launchParams.files) {
                        try {
                            const file = await handle.getFile();
                            if (!file) continue;
                            if (/\.(?:hypermap|capadesio|roster|json)$/i.test(file.name) || "application/json" === file.type) {
                                const text = await file.text();
                                await sxImportLaunchFile(file.name, text);
                            } else {
                                sxImportProfileFile(file);
                            }
                        } catch (err) {
                            window.SX.sxErrLog("launch-queue-file", err);
                            sxShowStatusToast(`Could not open ${handle && handle.name ? handle.name : ".CapadesIO file"}.`, {
                                tone: "error",
                                persistent: !0
                            });
                        }
                    }
                });
            }
        }
        // sxClearStatusToast / sxShowStatusToast relocated to
        // 01-dispatcher.js (refactor A2, 2026-11-29): core modules show
        // toasts, so they live in the core bundle; this file ships in
        // the lazy importer pack.
        // Refactor A2 (2026-11-29): this file ships in the lazy
        // importer pack, so 06e's boot-time install call (guarded by
        // typeof) usually runs before the pack exists. Install the
        // launch consumer when the pack loads instead; the installer
        // is idempotent, so 06e's call remains a harmless no-op when
        // it lands second.
        sxInstallHypermapLaunchConsumer();
        Sg.addEventListener("close", () => {
            Zx++, sxHaltQrCamera(), sxPairLoadInto = null, sxLoadOriginId = null;
        });
