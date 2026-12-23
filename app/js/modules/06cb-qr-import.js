        const Nx = e.byId("fileInput"), _x = e.byId("qrImageInput"), Dx = e.byId("qrCameraPanel"), Rx = e.byId("qrCameraVideo");
        let Ox = null, Bx = 0;
        function sxFilterQrLuma(e, t, n = 128) {
            const i = new Uint8ClampedArray(e.length);
            for (let a = 0; a < e.length; a += 4) {
                const r = .299 * e[a] + .587 * e[a + 1] + .114 * e[a + 2];
                let o;
                o = "contrast" === t ? Math.max(0, Math.min(255, 1.55 * (r - 128) + 128)) : r < n ? 0 : 255, 
                i[a] = i[a + 1] = i[a + 2] = o, i[a + 3] = 255;
            }
            return i;
        }
        function sxYieldToNextFrame() {
            return new Promise(e => requestAnimationFrame(() => t.setTimeout(e, 0)));
        }
        async function sxDecodeCanvasQr(e, t, n = 1 / 0) {
            const i = e.getImageData(0, 0, t.width, t.height), a = {
                inversionAttempts: "dontInvert"
            };
            await sxYieldToNextFrame();
            let r = jsQR(i.data, i.width, i.height, a);
            if (r && r.data) return r.data;
            if (performance.now() > n) return null;
            const o = sxFilterQrLuma(i.data, "contrast");
            if (await sxYieldToNextFrame(), r = jsQR(o, i.width, i.height, a), r && r.data) return r.data;
            if (performance.now() > n) return null;
            const s = sxFilterQrLuma(o, "threshold", function(e) {
                const t = new Uint32Array(256);
                let n = 0, i = 0;
                for (let a = 0; a < e.length; a += 4) {
                    const r = Math.round(.299 * e[a] + .587 * e[a + 1] + .114 * e[a + 2]);
                    t[r]++, i += r, n++;
                }
                let a = 0, r = 0, o = -1, s = 128;
                for (let e = 0; e < 256; e++) {
                    if (a += t[e], !a) continue;
                    const l = n - a;
                    if (!l) break;
                    r += e * t[e];
                    const c = r / a, d = (i - r) / l, u = a * l * (c - d) * (c - d);
                    u > o && (o = u, s = e);
                }
                return s;
            }(o));
            return await sxYieldToNextFrame(), r = jsQR(s, i.width, i.height, {
                inversionAttempts: "attemptBoth"
            }), r && r.data || null;
        }
        function sxParseScp4Chunk(e) {
            const t = String(e || "").match(/^SCP4:([0-9A-Z]+):(\d+):(\d+):([\s\S]*)$/);
            if (!t) return null;
            const n = Number(t[2]), i = Number(t[3]);
            return !Number.isInteger(n) || !Number.isInteger(i) || n < 1 || i < 2 || n > i || i > 99 ? null : {
                bundleId: t[1],
                index: n,
                total: i,
                data: t[4]
            };
        }
        async function sxScanProfileQrImage(e, t = !1) {
            if ("function" != typeof window.jsQR && (window.SX.loadQrScanner && await window.SX.loadQrScanner(), 
            "function" != typeof window.jsQR)) throw new Error("The QR reader did not load.");
            const n = e instanceof HTMLVideoElement, i = n ? e : "function" == typeof createImageBitmap && e instanceof Blob ? await createImageBitmap(e) : await sxLoadImageSrc(await sxBlobToDataUrl(e)), a = n ? e.videoWidth : i.naturalWidth || i.width, r = n ? e.videoHeight : i.naturalHeight || i.height, o = [], s = new Set, l = performance.now() + (n ? 900 : 8500), c = e => !(!e || s.has(e) || (s.add(e), 
            o.push(e), 0));
            if (!a || !r) return n || "function" != typeof i.close || i.close(), t ? [] : null;
            if ("function" == typeof BarcodeDetector) try {
                const e = new BarcodeDetector({
                    formats: [ "qr_code" ]
                }), n = await e.detect(i);
                for (const e of n || []) c(e.rawValue);
                if (o.length && !t) return o[0];
            } catch (e) { window.SX.sxErrLog("app", e); }
            const d = n ? [ [ 0, 0, a, r, 1100 ] ] : [ [ .755 * a, .69 * r, .235 * a, .235 * r, 1320 ], [ .72 * a, .62 * r, .28 * a, .38 * r, 1120 ], [ 0, .62 * r, .32 * a, .38 * r, 1120 ], [ 0, 0, .34 * a, .38 * r, 1120 ], [ .66 * a, 0, .34 * a, .38 * r, 1120 ], [ 0, 0, a, r, 1200 ], [ .5 * a, .5 * r, .5 * a, .5 * r, 1120 ], [ 0, .5 * r, .5 * a, .5 * r, 1120 ], [ .5 * a, 0, .5 * a, .5 * r, 1120 ], [ 0, 0, .5 * a, .5 * r, 1120 ] ], u = new Set, p = e => {
                const n = sxParseScp4Chunk(e);
                if (!t || !n || u.has(n.total)) return;
                u.add(n.total);
                const i = 1 === n.total ? 1 : n.total <= 6 ? 2 : 3, o = Math.ceil(n.total / i), s = .047 * a, l = .035 * r, c = n.total > 1 ? .045 * r : 0, p = .0275 * a, h = .021 * r, g = (a - 2 * s - p * (i - 1)) / i, m = (r - 2 * l - c - .082 * r - h * (o - 1)) / o;
                for (let e = 0; e < o; e++) for (let t = 0; t < i; t++) {
                    const n = s + t * (g + p), i = l + c + e * (m + h);
                    d.push([ n, i, g, m, 1120 ]);
                }
            };
            o.forEach(p);
            const h = document.createElement("canvas"), g = h.getContext("2d", {
                willReadFrequently: !0
            });
            try {
                for (const [e, o, s, u, m] of d) {
                    if (performance.now() > l) break;
                    const d = Math.max(0, Math.floor(e)), f = Math.max(0, Math.floor(o)), y = Math.max(1, Math.min(a - d, Math.ceil(s))), b = Math.max(1, Math.min(r - f, Math.ceil(u))), v = Math.max(y, b), w = 175e4, k = Math.min(n ? 1.35 : 3.25, m / v, Math.sqrt(w / (y * b)));
                    h.width = Math.max(1, Math.round(y * k)), h.height = Math.max(1, Math.round(b * k)), 
                    g.clearRect(0, 0, h.width, h.height), g.imageSmoothingEnabled = !1, g.filter = "none", 
                    g.drawImage(i, d, f, y, b, 0, 0, h.width, h.height);
                    const x = await sxDecodeCanvasQr(g, h, l);
                    if (x && (c(x), p(x), !t)) return x;
                    await sxYieldToNextFrame();
                }
            } finally {
                h.width = 1, h.height = 1, n || "function" != typeof i.close || i.close();
            }
            return t ? o : o[0] || null;
        }
        // chooseFile/chooseQrImage click handlers and fileInput/qrImageInput
        // change listeners live in core (06d-profile-sheet.js) so cold file
        // selections lazy-load this pack without double-binding.
        const Gx = new Map;
        async function sxImportNumberedQr(e, t = "") {
            const n = sxParseScp4Chunk(e);
            let i = String(e || ""), a = "";
            if (n) {
                let e = Gx.get(n.bundleId);
                if (e && e.total === n.total || (e = {
                    total: n.total,
                    parts: new Map
                }, Gx.set(n.bundleId, e)), e.parts.set(n.index, n.data), e.parts.size < e.total) return sxSetImportStatus(`Captured profile QR ${n.index}/${e.total} · ${e.parts.size} of ${e.total} collected. Scan the remaining numbered codes in any order.`, "busy"), 
                null;
                if (i = Array.from({
                    length: e.total
                }, (t, n) => e.parts.get(n + 1) || "").join(""), !i || sxChecksumCrc32((new TextEncoder).encode(i)).toString(36).toUpperCase() !== n.bundleId) throw Gx.delete(n.bundleId), 
                new Error("The numbered profile QR set is incomplete or damaged.");
                Gx.delete(n.bundleId), a = `Recovered all ${e.total} numbered profile QR codes.`;
            }
            const offerMatch = i.match(/profile-offer\/#([A-Za-z0-9_-]+)/);
            if (offerMatch) {
                // Load via Sentinel: the sync card itself. Sentinel seals
                // the profile to this device and it imports in one step.
                const got = await sxLoadFromDiscord(offerMatch[1]);
                const msg = `Loaded ${got.name || "profile"} via Sentinel QR key.`;
                Sg.open && sxCloseModalDialog(Sg);
                sxSetImportStatus(msg, "success"), sxShowStatusToast(msg);
                return got.id;
            }
            if (i.startsWith("CAPAUTH1:")) {
                const env = JSON.parse(i.slice(9));
                /* verifyDeviceAuth is the Sentinel pack's room API:
                   load it before judging the code, or a cold first
                   scan reads as a bad signature (YoBiche 2026-12-20). */
                if (!(window.SX && window.SX.sxSentinelRoom) && window.SX && window.SX.sxLoadSentinel) {
                    try { await window.SX.sxLoadSentinel(); }
                    catch (e) { throw new Error("Room tools could not be loaded to verify this code — check your connection, then scan again."); }
                }
                const api = window.SX && window.SX.sxSentinelRoom;
                if (!api || !api.verifyDeviceAuth)
                    throw new Error("Room tools unavailable to verify this code — reopen the app, then scan again.");
                const ok = await api.verifyDeviceAuth(env && env.profileUuid, env && env.device);
                if (!ok) throw new Error("QR authenticate signature did not verify — device not authenticated.");
                const o = `Device authenticated for ${env.name || "that profile"} via QR — this device may modify and join as that profile. (The profile itself travels by Discord share or file, not this code.)`;
                return Sg.open && sxCloseModalDialog(Sg), sxSetImportStatus(o, "success"), sxShowStatusToast(o), null;
            }
            const r = sxMergeAsShared(await yx.parse("qr", i)), o = a || t || `Imported ${wt[r]} from profile-data QR.`;
            return Sg.open && sxCloseModalDialog(Sg), sxSetImportStatus(o, "success"), (t || a) && sxShowStatusToast(o), r;
        }

        // QR authenticate (Jason, 2026-12-19): device signing
        // only, ONE code. The profile itself is shared via
        // Discord/file; this signed code authorizes the scanning
        // device to modify / join as the profile. No profile
        // data, no avatar, no sequence.
        async function sxQrAuthenticate(pid) {
            const api = window.SX && window.SX.sxSentinelRoom;
            if (!pid || !vt[pid]) return;
            if (!api || !api.signDeviceAuth) {
                /* signDeviceAuth is the Sentinel pack's room API. */
                if (window.SX && window.SX.sxLoadSentinel) {
                    try { await window.SX.sxLoadSentinel(); }
                    catch (e) { sxShowStatusToast("Room tools could not be loaded — QR authenticate not started. Check your connection, then tap again."); return; }
                }
            }
            const roomApi = window.SX && window.SX.sxSentinelRoom;
            if (!roomApi || !roomApi.signDeviceAuth) { sxShowStatusToast("Device signing unavailable — QR authenticate not started."); return; }
            const record = sxBuildProfileRecord(pid, true);
            const uuid = record.profileUuid || record.identity && record.identity.id;
            const device = await roomApi.signDeviceAuth(uuid);
            if (!device) { sxShowStatusToast("Device signing unavailable — QR authenticate not started."); return; }
            const payload = "CAPAUTH1:" + JSON.stringify({ v: 1, profileUuid: uuid, name: wt[pid] || "", device: device });
            const code = (await qrEncode(payload, { width: 900 }))[0];
            const dlg = document.createElement("dialog");
            dlg.className = "sx-qr-sync-dialog";
            dlg.innerHTML = `<h2>QR authenticate</h2>
                <p>On the other device: + → Scan / Import, point its camera here.
                One code, device signing only — no profile data rides it
                (share the profile itself via Discord or file first).
                Scanning authenticates that device to modify and join as this profile.
                Valid about ten minutes; treat it like a key while it is on screen.</p>
                <img alt="QR authenticate code" style="width:min(80vw,420px);height:auto;display:block;margin:0 auto"/>
                <div><button type="button" data-qr-auth-close>Done</button></div>`;
            document.body.appendChild(dlg);
            dlg.querySelector("img").src = code;
            dlg.querySelector("[data-qr-auth-close]").addEventListener("click", () => dlg.close());
            dlg.addEventListener("close", () => dlg.remove());
            dlg.showModal();
        }
        window.SX.sxQrAuthenticate = sxQrAuthenticate;
        // Discord profile offer QR (2026-12-19): ONE code joins the
        // Discord skin channel and offers the profile already shared
        // with Sentinel, sealed to the recipient's public key when one
        // is pasted (only that person can claim/open it), or as a
        // one-time bearer offer for a sync-card handout. The profile
        // itself never rides the QR — that frees the sync card.
        async function sxDiscordOfferViaQr(pid) {
            if (!pid || !vt[pid]) return;
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            if (!api || !api.signProfileOffer) { sxShowStatusToast("Device signing unavailable — offer not started."); return; }
            const skin = (window.FlexcapadesSkins && window.FlexcapadesSkins.active && window.FlexcapadesSkins.active())
                || window.SX.SX_ACTIVE_SKIN || "";
            if (/^sex/i.test(String(skin))) {
                sxShowStatusToast("Sex-map profiles are never offered on Discord — share that map privately.");
                return;
            }
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const dlg = document.createElement("dialog");
            dlg.className = "sx-qr-sync-dialog";
            dlg.innerHTML = `<h2>Discord profile offer QR</h2>
                <p>One code: scanning joins the capades.io Discord and offers this
                ${skin} profile — already shared with Sentinel via /profile share —
                sealed to the recipient. Paste their recipient key (from their
                Edit profile) and only that person can claim it. Leave it blank
                for a one-time bearer offer, e.g. printed on a sync card.
                First time: register your signing key with Sentinel (/profile key).</p>
                <label>Recipient key (optional)<input type="text" data-offer-key autocomplete="off"/></label>
                <p><button type="button" data-offer-make class="action-btn primary">Make offer QR</button>
                <button type="button" data-offer-copy-keys>Copy my key codes</button></p>
                <img alt="Discord profile offer QR code" style="width:min(72vw,360px);height:auto;display:none;margin:0 auto"/>
                <p class="sx-offer-status" role="status"></p>
                <div><button type="button" data-offer-download hidden>Download QR PNG</button>
                <button type="button" data-offer-close>Done</button></div>`;
            document.body.appendChild(dlg);
            const img = dlg.querySelector("img"), status = dlg.querySelector(".sx-offer-status");
            const dl = dlg.querySelector("[data-offer-download]");
            let qrUrl = "";
            dlg.querySelector("[data-offer-copy-keys]").addEventListener("click", async () => {
                const codes = await api.deviceKeyCodes();
                const text = `signing-key: ${codes.signing || ""}\nrecipient-key: ${codes.recipient || ""}`;
                try { await navigator.clipboard.writeText(text); status.textContent = "Key codes copied — register with Sentinel: /profile key"; }
                catch (e) { status.textContent = text; }
            });
            dlg.querySelector("[data-offer-make]").addEventListener("click", async () => {
                const keyText = dlg.querySelector("[data-offer-key]").value;
                const recipientPub = api.parseRecipientKeyCode(keyText);
                if (recipientPub === undefined) { status.textContent = "That recipient key does not parse — copy it from their Edit profile."; return; }
                const token = await api.signProfileOffer({ skin, profileId,
                    name: wt[pid] || "", recipientPub });
                if (!token) { status.textContent = "Could not sign the offer on this device."; return; }
                const url = "https://capades.io/profile-offer/#" + token;
                qrUrl = (await qrEncode(url, { width: 900 }))[0];
                img.src = qrUrl; img.style.display = "block"; dl.hidden = false;
                status.textContent = recipientPub
                    ? "Sealed to that recipient — only their device can open the claimed profile. Offer expires in 30 days, one claim."
                    : "Bearer offer — whoever scans claims it once, sealed to their key. Expires in 30 days.";
            });
            dl.addEventListener("click", () => {
                const a = document.createElement("a");
                a.href = qrUrl; a.download = "capades-discord-offer-qr.png"; a.click();
            });
            dlg.querySelector("[data-offer-close]").addEventListener("click", () => dlg.close());
            dlg.addEventListener("close", () => dlg.remove());
            dlg.showModal();
        }
        window.SX.sxDiscordOfferViaQr = sxDiscordOfferViaQr;

