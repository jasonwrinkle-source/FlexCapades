        async function sxExportVisibleMap(e, t = {}) {
            const n = Boolean(t.lowRes), i = Boolean(t.includeProfileInfo), a = Boolean(t.blind), r = dt[e], o = Math.max(.25, Math.min(1, Number(t.outputScale) || (n ? 4 / 9 : .8))), s = "function" == typeof t.progress ? t.progress : async () => {};
            let l = null, c = null, d = null;
            if (i) {
                if (n) {
                    await s(10, "Preparing photos", "Sizing selected profile photos for this export…"), 
                    d = await async function(e, t) {
                        const n = sxClonePhotoRecords(e), i = Array.isArray(t) ? new Set(t.map(Number)) : new Set(n.map((e, t) => t));
                        return Promise.all(n.filter((e, t) => i.has(t)).map(sxShrinkSharePhoto));
                    }(r, t.photoIndices), dt[e] = d;
                    const n = (r || [])[0];
                    n && !dt[e].length && (dt[e] = [ n ]);
                }
            } else dt[e] = (r || []).slice(0, 1);
            try {
                const r = i ? sxFirstWordText(wt[e]) || "Profile" : sxShortNameText(wt[e] || "Profile", !1) || "Profile";
                await s(18, "Rendering hypermap", "Laying out the visible hypermap at export resolution…"), 
                l = await sxRenderExportMap([ e ], e, {
                    profileFill: !0,
                    centerOnMap: !0,
                    outputScale: o,
                    displayName: r,
                    background: t.background || "black",
                    allowedIds: t.allowedIds
                }), await s(44, "Drawing hypermap", "Painting the hypermap, profile header, and rating rings…");
                const u = new Set(l.sexcapadesNodeIds || []), p = function(e = 1, t = "black") {
                    const n = document.createElement("canvas"), i = Math.max(.25, Math.min(1, Number(e) || 1));
                    n.width = Math.round(3600 * i), n.height = Math.round(3600 * i);
                    const a = n.getContext("2d", {
                        alpha: !0
                    });
                    return a.clearRect(0, 0, n.width, n.height), "transparent" !== t && (a.fillStyle = "white" === t ? "#ffffff" : "#151816", 
                    a.fillRect(0, 0, n.width, n.height)), a.scale(i, i), a.fillStyle = "white" === t ? "#151816" : "#edf2ee", 
                    a.textBaseline = "top", {
                        canvas: n,
                        ctx: a
                    };
                }(o, t.background || "black"), h = p.ctx, g = sxGlanceBucketsFor(e, u);
                if (c = p.canvas, !h) throw new Error("This browser could not allocate the export canvas.");
                !function(e, t) {
                    const n = t.naturalWidth || 3600, i = t.naturalHeight || 3600;
                    e.drawImage(t, 0, 0, n, i, 0, 0, 3600, 3600);
                }(h, l);
                const m = t.background || "black";
                !function(e, t, n, i = "black", a = !1) {
                    const r = a ? String(sxFirstWordText(wt[t] || "Profile")).replace(/\s+/g, " ").trim() || "Profile" : "Shared profile", o = a ? sxPreferredUserText(t) : "", s = "white" === i ? "#151816" : "#edf2ee", l = "#d7bd55", c = [ n && n.percentages ? n.percentages.green : 0, n && n.percentages ? n.percentages.yellow : 0, n && n.percentages ? n.percentages.red : 0 ];
                    e.save(), e.textBaseline = "top", e.textAlign = "left";
                    const d = "SEXCAPADES PROFILE";
                    e.font = "700 42px system-ui, sans-serif";
                    const u = e.measureText(d).width;
                    e.font = "700 88px system-ui, sans-serif";
                    const p = e.measureText(r).width;
                    e.font = "600 54px system-ui, sans-serif";
                    const h = o ? e.measureText("@" + o).width : 0, g = Math.max(u, p, h), m = Math.min(2e3, Math.max(900, Math.ceil(g + 430 + 96))), f = o ? 400 : 360;
                    e.beginPath(), sxTraceRoundRect(e, 72, 72, m, f, 26), "transparent" !== i && (e.fillStyle = "rgba(13,17,15,.84)", 
                    e.fill()), e.strokeStyle = "rgba(99,112,104,.7)", e.lineWidth = 3, e.stroke();
                    const y = 120;
                    e.fillStyle = l, e.font = "700 42px system-ui, sans-serif", e.fillText(d, y, 106), 
                    e.fillStyle = s, e.font = "700 88px system-ui, sans-serif", "transparent" === i && (e.lineJoin = "round", 
                    e.strokeStyle = "rgba(17,21,19,.92)", e.lineWidth = 12, e.strokeText(r, y, 164)), 
                    sxDrawWrappedLines(e, r, y, 164, m - 430 - 96, 94, 2), o && (e.fillStyle = l, e.font = "600 54px system-ui, sans-serif", 
                    e.fillText("@" + o, y, 368)), sxPaintScoreRings(e, 72 + m - 215, 72 + f / 2, [ 128, 106, 84 ], c, [ "#63c796", "#d7bd55", "#e06f6a" ], "white" === i ? .16 : .26);
                    const b = a ? String(nt[t] || "").trim() : "";
                    if (b) {
                        e.font = "500 40px system-ui, sans-serif";
                        const t = Math.min(1600, m), n = 52, a = 36, r = 4, o = String(b).split(/\s+/), l = [];
                        let c = "";
                        o.forEach(n => {
                            const i = c ? c + " " + n : n;
                            e.measureText(i).width > t && c ? (l.push(c), c = n) : c = i;
                        }), c && l.push(c);
                        const d = l.slice(0, r), u = d.length * n + 1.4 * a, p = 72 + f + 24;
                        e.beginPath(), sxTraceRoundRect(e, 72, p, m, u, 26), "transparent" !== i && (e.fillStyle = "rgba(13,17,15,.84)", 
                        e.fill()), e.strokeStyle = "rgba(99,112,104,.7)", e.lineWidth = 3, e.stroke(), e.textAlign = "left", 
                        e.textBaseline = "top", d.forEach((t, o) => {
                            const c = t + (o === r - 1 && l.length > r ? "…" : "");
                            "transparent" === i && (e.lineJoin = "round", e.strokeStyle = "rgba(17,21,19,.92)", 
                            e.lineWidth = 10, e.strokeText(c, y, p + .7 * a + o * n)), e.fillStyle = s, e.fillText(c, y, p + .7 * a + o * n);
                        });
                    }
                    e.restore();
                }(h, e, g, m, i), await s(58, "Preparing clean map", "Keeping the visible-map image free of QR overlays…"), 
                n && i && (dt[e] = d);
                await window.SX.sxLoadImporters();
                const f = yx.serialize("envelope", {
                    bundleKind: "profile",
                    profiles: [ sxSerializeExportPayload(e, u, i, "", a) ],
                    extra: n ? {
                        lowResolution: !0
                    } : {}
                }), y = i && sxCountFilledContacts(ut[e]) ? sxBuildProfileVcardText(e) : "", b = n ? await async function(e, t, n = "", i = 2097152, a = null) {
                    let r = e, o = await sxEmbedProfilePng(r, t, n, a);
                    for (;o.size > i && r.width > 960; ) {
                        a && await a(82, "Optimizing PNG size", "Reducing the compact image so it stays easy to share…");
                        const e = document.createElement("canvas"), i = .85;
                        e.width = Math.max(960, Math.round(r.width * i)), e.height = Math.round(r.height * e.width / r.width);
                        const s = e.getContext("2d");
                        s.imageSmoothingEnabled = !0, s.imageSmoothingQuality = "high", s.drawImage(r, 0, 0, e.width, e.height), 
                        r = e, o = await sxEmbedProfilePng(r, t, n, a);
                    }
                    return o;
                }(c, f, y, 2097152, s) : await sxEmbedProfilePng(c, f, y, s);
                return b.sexcapadesNodeIds = Array.from(u), b;
            } finally {
                l && (l.removeAttribute("src"), l.src = ""), c && (c.width = 1, c.height = 1), dt[e] !== r && (dt[e] = r, 
                sxRequestMapPaint());
            }
        }
        async function sxRenderSyncCard(e, n = {}) {
            const i = Boolean(n.includeProfileInfo), a = Boolean(n.blind), r = i ? sxNormalizeContactRecord(ut[e]) : {}, o = i ? wt[e] || "Profile" : "Shared profile", s = n.background || "black", l = n.printFont ? "Georgia, serif" : "system-ui, sans-serif", c = "function" == typeof n.progress ? n.progress : async () => {};
            await c(7, "Rendering card hypermap", "Drawing the rated topics for the card front…");
            const d = await sxRenderExportMap([ e ], e, {
                outputWidth: 1600,
                outputHeight: 1600,
                displayName: i ? sxFirstWordText(wt[e]) || "Profile" : "Shared profile",
                background: s,
                allowedIds: n.allowedIds
            }), u = new Set(d.sexcapadesNodeIds || []), p = (() => {
                const e = document.createElement("canvas");
                return e.width = 2100, e.height = 1200, e;
            })(), h = p.getContext("2d");
            "transparent" !== s && (h.fillStyle = "white" === s ? "#ffffff" : "#151816", h.fillRect(0, 0, p.width, p.height));
            const g = "white" === s ? "#151816" : "#eff2ec", m = "white" === s ? "#4f5a53" : "#d7ded8", f = 936, y = 1128;
            h.save(), h.beginPath(), sxTraceRoundRect(h, f, 36, y, y, 22), h.clip(), "transparent" !== s && (h.fillStyle = "white" === s ? "#ffffff" : "#202521", 
            h.fillRect(f, 36, y, y)), function(e, t, n, i, a, r, o = 1) {
                const s = t.naturalWidth || t.width, l = t.naturalHeight || t.height, c = a / r;
                let d = s, u = l;
                s / l > c ? d = l * c : u = s / c;
                const p = Math.max(1, Number(o) || 1);
                d /= p, u /= p;
                const h = (s - d) / 2, g = (l - u) / 2;
                e.drawImage(t, h, g, d, u, n, i, a, r);
            }(h, d, f, 36, y, y, 1.2), h.restore(), h.strokeStyle = "#59645d", h.lineWidth = 5, 
            h.strokeRect(f, 36, y, y), h.textBaseline = "top", h.fillStyle = "#d7bd55", h.font = `700 25px ${l}`, 
            h.fillText("SYNC CARD · FRONT", 72, 58), h.fillStyle = g, h.font = `700 56px ${l}`, 
            sxDrawWrappedLines(h, o, 72, 98, 760, 62, 2), await c(28, "Building card front", "Creating the Discord QR key…");
            // Sync card = Discord QR key (2026-12-19): the front code is
            // a permanent, revocable QR key — scanning loads the current
            // profile from Discord (Sentinel), images included, instead
            // of carrying the whole profile in numbered codes. Sex-map
            // and blind/reveal cards keep the app-scan code (vanilla
            // law; reveal carries no identity). If Sentinel is
            // unreachable the key still mints and its push retries.
            let sxDiscordKey = null;
            const sxCardSkin = String(window.SX.SX_ACTIVE_SKIN || "").toLowerCase();
            if (i && !a && !/^sex/.test(sxCardSkin)) {
                try {
                    if (!window.SX.sxMintQrKey && window.__sxLoadFeatures) await window.__sxLoadFeatures();
                    if (!window.SX.sxMintQrKey && window.SX.sxLoadImporters) await window.SX.sxLoadImporters();
                    if (window.SX.sxShareToDiscord && window.SX.sxMintQrKey) {
                        await window.SX.sxShareToDiscord(e, {});
                        sxDiscordKey = await window.SX.sxMintQrKey(e, { mode: "permanent", label: "Sync card" });
                    }
                } catch (err) { sxDiscordKey = null; }
            }
            const b = sxDiscordKey
                ? "https://capades.io/profile-offer/#" + sxDiscordKey.token
                : "https://" + (window.SX.SX_SKIN_PREFIX || "sex") + ".capades.io/#app/scan";
            const v = await sxRenderSingleQr(b, 720);
            h.fillStyle = "#fff", h.fillRect(76, 236, 748, 748), h.imageSmoothingEnabled = !1, 
            h.drawImage(v, 100, 260, 700, 700), h.imageSmoothingEnabled = !0, h.textAlign = "center", 
            h.fillStyle = g, h.font = `700 32px ${l}`, h.fillText(sxDiscordKey ? "Scan to load via Sentinel" : "Scan to import this card", 450, 996), 
            h.font = `600 24px ${l}`, h.fillStyle = m, h.fillText(sxDiscordKey ? "capades.io/profile-offer · permanent QR key" : b, 450, 1054);
            await window.SX.sxLoadImporters();
            const sxCardProfile = sxSerializeCardPayload(e, u, o, i, a);
            // Actuals ride the card only under the explicit D028
            // control (owner-authorized for QR 2026-12-13): the same
            // inclusion covers the front image's embedded payload and
            // the back QR codes, Veil-scoped either way.
            if (!a && n.includeActual === true) sxActualAttach(sxCardProfile, e, {mode:"qr", includeActual:true, allowedIds:u, passesVeil:id=>sxTopicPassesVeil(id,e)});
            const w = yx.serialize("envelope", {
                bundleKind: "profile",
                profiles: [ sxCardProfile ]
            }), k = i && sxCountFilledContacts(ut[e]) ? sxBuildProfileVcardText(e) : "";
            await c(40, "Encoding card front", "Preparing the front image…");
            const x = await sxEmbedProfilePng(p, w, k);
            if (n.frontOnly) return d.removeAttribute("src"), d.src = "", window.lastExportSvgMarkup = null, 
            {
                front: x,
                back: null,
                payload: w,
                vcard: k
            };
            await c(52, "Checking card size", sxDiscordKey ? "Discord QR key minted — no numbered codes needed…" : "Seeing whether this profile fits a Sync card…");
            const sxCardEncoded = sxDiscordKey ? "" : await sxEncodeShareToken(e, u, i, a, !0, !a && n.includeActual === true), sxCardFit = sxDiscordKey ? { parts: [], size: 600, columns: 1 } : function(e) {
                const t = chunkPayload(e, {
                    chunkCount: 2
                });
                if (sxCanEncodeQr(t, 18, "M")) return {
                    parts: t,
                    size: 600,
                    columns: 1,
                    maxVersion: 18,
                    errorCorrectionLevel: "M"
                };
                const r = chunkPayload(e, {
                    chunkCount: 3
                });
                if (sxCanEncodeQr(r, 18, "M")) return {
                    parts: r,
                    size: 450,
                    columns: 2,
                    maxVersion: 18,
                    errorCorrectionLevel: "M"
                };
                const n = chunkPayload(e, {
                    chunkCount: 4
                });
                if (sxCanEncodeQr(n, 15, "M")) return {
                    parts: n,
                    size: 450,
                    columns: 2,
                    maxVersion: 15,
                    errorCorrectionLevel: "M"
                };
                const a = chunkPayload(e, {
                    chunkCount: 5
                });
                if (sxCanEncodeQr(a, 15, "M")) return {
                    parts: a,
                    size: 360,
                    columns: 2,
                    maxVersion: 15,
                    errorCorrectionLevel: "M"
                };
                throw new Error(sxOversizeCardMessage(e.length));
            }(sxCardEncoded);
            const S = document.createElement("canvas");
            S.width = 1200, S.height = 2100;
            const $ = S.getContext("2d");
            $.fillStyle = "white" === s ? "#ffffff" : "#151816", "transparent" !== s && $.fillRect(0, 0, S.width, S.height), 
            $.textBaseline = "top", $.fillStyle = "#d7bd55", $.font = `700 25px ${l}`, $.fillText("SYNC CARD · BACK", 72, 54);
            const E = await sxRenderSingleQr(su, 720);
            $.fillStyle = "#fff", $.fillRect(60, 100, 444, 444), $.imageSmoothingEnabled = !1, 
            $.drawImage(E, 72, 112, 420, 420), $.imageSmoothingEnabled = !0, $.fillStyle = g, 
            $.font = `700 27px ${l}`, $.fillText("Capades Companion", 72, 560), $.font = `500 19px ${l}`, 
            $.fillStyle = m, $.fillText(su, 72, 602);
            const A = sxListContactLinks(r);
            $.fillStyle = g, $.font = `700 30px ${l}`, $.fillText("Contact", 550, 112), $.font = `600 23px ${l}`;
            let C = 160;
            A.length ? A.forEach(e => {
                C = sxDrawWrappedLines($, `${e.label}: ${e.user}`, 550, C, 578, 31, 2) + 9;
            }) : ($.fillStyle = m, $.font = `500 22px ${l}`, $.fillText("No contact details included.", 550, C));
            const M = sxCardFit, I = M.parts, P = [];
            if (sxDiscordKey) {
                P.push(await sxRenderSingleQr(b, 900));
            } else {
                for (let e = 0; e < I.length; e++) await c(58 + Math.round(22 * (e + 1) / I.length), "Building profile codes", `Creating profile code ${e + 1} of ${I.length}…`), 
                P.push(await sxRenderSingleQr(I[e], 900, {
                    version: M.maxVersion,
                    errorCorrectionLevel: M.errorCorrectionLevel
                })), await new Promise(e => t.setTimeout(e, 0));
            }
            const L = P.length, T = M.columns, F = Math.ceil(L / T), N = sxDiscordKey ? 760 : M.size, _ = 2 === L ? 0 : 48, D = N + 58, R = Math.max(650, Math.min(780, C + 34)), O = R + 56;
            $.fillStyle = g, $.textAlign = "left", $.font = `700 32px ${l}`, $.fillText(sxDiscordKey ? "Load via Sentinel" : "Profile data", 72, R), 
            $.fillStyle = m, $.font = `500 20px ${l}`, $.fillText(sxDiscordKey ? "One permanent QR key — current profile, images included." : `Scan all ${L} numbered codes in any order.`, sxDiscordKey ? 430 : 280, R + 8), 
            P.forEach((e, t) => {
                const n = Math.floor(t / T), i = t % T, a = Math.min(T, L - n * T), r = a * N + (a - 1) * _, o = (S.width - r) / 2 + i * (N + _), s = O + n * D;
                $.fillStyle = "#fff", $.fillRect(o, s, N, N), $.imageSmoothingEnabled = !1, $.drawImage(e, o, s, N, N), 
                $.imageSmoothingEnabled = !0, $.textAlign = "center", $.fillStyle = g, $.font = `700 23px ${l}`, 
                $.fillText(sxDiscordKey ? "Discord QR key · permanent, revocable" : `Profile data · ${t + 1} of ${L}`, o + N / 2, s + N + 17);
            });
            const B = Math.max(O + F * D + 20, R + 120);
            if (B <= 1980) {
                // Freed space (2026-11-17): when the profile needs
                // fewer than the maximum codes, the back has room
                // below the codes. Print the card hypermap there (the
                // map decoration) so the space is not left blank, with
                // the Notes lines to its right. The Contact block is
                // already at the top of the back.
                const mapAvail = 2010 - B - 8, mapSize = Math.min(mapAvail, 280);
                let notesX = 72;
                if (mapSize >= 180) {
                    $.imageSmoothingEnabled = !1, $.drawImage(d, 72, B + 8, mapSize, mapSize), $.imageSmoothingEnabled = !0, $.strokeStyle = "#59645d", $.lineWidth = 3, $.strokeRect(72, B + 8, mapSize, mapSize), notesX = 72 + mapSize + 24;
                }
                $.textAlign = "left", $.fillStyle = g, $.font = `700 32px ${l}`, $.fillText("Notes:", notesX, B), 
                $.strokeStyle = "white" === s ? "rgba(21,24,22,.32)" : "rgba(237,242,238,.32)", 
                $.lineWidth = 2, $.setLineDash([ 5, 12 ]);
                for (let e = B + 72; e <= 2010; e += 88) $.beginPath(), $.moveTo(e < B + 8 + mapSize && mapSize >= 180 ? notesX : 72, e), $.lineTo(1128, e), 
                $.stroke();
                $.setLineDash([]);
            }
            await c(86, "Encoding card back", "Preparing the back image…");
            const j = await sxEmbedProfilePng(S, w, k);
            return d.removeAttribute("src"), d.src = "", window.lastExportSvgMarkup = null, 
            await c(96, "Finalizing Sync card", "Checking both finished images…"), {
                front: x,
                back: j,
                payload: w,
                vcard: k
            };
        }
        function sxTileCardSheet(e, t = !1, n = "letter") {
            const i = "a4" == ("a4" === n ? "a4" : "letter") ? {
                width: 2480,
                height: 3508,
                label: "A4 compatible · 10 cards"
            } : {
                width: 2550,
                height: 3300,
                label: "Avery 5371 compatible · 10 cards · US Letter"
            }, a = document.createElement("canvas"), r = i.width, o = i.height, s = 1050, l = 600, c = Math.round((r - 2100) / 2), d = Math.round((o - 3e3) / 2);
            a.width = r, a.height = o;
            const u = a.getContext("2d", {
                alpha: !1
            });
            u.fillStyle = "#fff", u.fillRect(0, 0, r, o), u.imageSmoothingEnabled = !0, u.imageSmoothingQuality = "high";
            for (let n = 0; n < 5; n++) for (let i = 0; i < 2; i++) {
                const a = c + i * s, r = d + n * l;
                t ? (u.save(), u.translate(a + s, r), u.rotate(Math.PI / 2), u.drawImage(e, 0, 0, e.naturalWidth || 1200, e.naturalHeight || 2100, 0, 0, l, s), 
                u.restore()) : u.drawImage(e, 0, 0, e.naturalWidth || 2100, e.naturalHeight || 1200, a, r, s, l), 
                u.strokeStyle = "#777", u.lineWidth = 1, u.strokeRect(a + .5, r + .5, 1049, 599);
            }
            u.save(), u.fillStyle = "#111", u.textAlign = "center", u.textBaseline = "top", 
            u.font = "600 22px system-ui, sans-serif", u.fillText(`${i.label} · print at 100% / Actual Size`, r / 2, 42), 
            u.strokeStyle = "#111", u.lineWidth = 2, u.beginPath(), [ c, c + s, c + 2100 ].forEach(e => {
                u.moveTo(e, d - 34), u.lineTo(e, d), u.moveTo(e, d + 3e3), u.lineTo(e, d + 3e3 + 34);
            });
            for (let e = 0; e <= 5; e++) {
                const t = d + e * l;
                u.moveTo(c - 34, t), u.lineTo(c, t), u.moveTo(c + 2100, t), u.lineTo(c + 2100 + 34, t);
            }
            return u.stroke(), u.restore(), a;
        }
        function sxShortNameText(e, t = !1) {
            const n = String(e || "Profile").replace(/\s+/g, " ").trim() || "Profile";
            return t ? n : n.split(" ")[0] || "Profile";
        }
        function sxExportFileNames(e) {
            const t = String(e || "Profile").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, "-").replace(/^-+|-+$/g, "") || "Profile", n = t.toLowerCase();
            const skinShort = (function () {
                /* Item 43 (2026-11-27): {ProfileName}-{SkinShort}.CapadesIO.
                   The skin short name is the catalog prefix (quest/sex/
                   polis, …), capitalized — NOT sxSkinDownloadPrefix(),
                   which returns the full "Questcapades". */
                var id = String((typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades");
                var prefix = (typeof window !== "undefined" && window.SX.SX_SKIN_SUBDOMAIN && window.SX.SX_SKIN_SUBDOMAIN[id]) || "";
                if (!prefix) prefix = id.replace(/capades$/, "") || "sex";
                return prefix.charAt(0).toUpperCase() + prefix.slice(1);
            })();
            return {
                hypermap: `${t}-${skinShort}.CapadesIO`,
                map: `Sexcapades-${t}-visible-map.png`,
                zoom: `Sexcapades-${t}-low-res-visible-map.png`,
                card: `Sexcapades-${t}-sync-card-front.png`,
                cardBack: `Sexcapades-${t}-sync-card-back.png`,
                cardSheet: `Sexcapades-${t}-10-up-sync-card-front-sheet.png`,
                cardBackSheet: `Sexcapades-${t}-10-up-sync-card-back-sheet.png`,
                fingerprint: `Sexcapades-${t}-kink-fingerprint.png`,
                qr: `${n}-qr.jpg`,
                json: `Sexcapades-${t}-profile.json`,
                pdf: `Sexcapades-${t}-visible-map.pdf`,
                svg: `Sexcapades-${t}-visible-map.svg`,
                svgz: `Sexcapades-${t}-visible-map.svgz`
            };
        }
        // P1 refactor (Build 2026-10-18_2227): ap (PDF export) split by
        // responsibility - apLoadAndPrep loads the PDF library, parses
        // and centre-crops the SVG and creates the document;
        // apEmbedMetadata embeds the serialized profile; apInlineStyles
        // resolves computed styles onto the export clone; apDrawLabels
        // redraws the curved map labels as native PDF text; apQrImages
        // builds the sync QR images; apHeaderCard draws the profile
        // header card. ap itself is now a thin orchestrator.
