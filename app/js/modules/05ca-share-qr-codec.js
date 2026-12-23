        // Share-link door (refactor item 3, ruled 2026-10-29): Nu is
        // called at boot AND from the hashchange handler, so a share
        // link pasted into a running app imports without a reload.
        // sxShareLinkToken is the last token this session handled:
        // the same token arriving twice for one stay on the #share=
        // hash (the boot call racing a hashchange, or a duplicate
        // hashchange) imports once, not twice. A call with any other
        // hash clears it, so leaving the share hash and pasting the
        // same link again imports again, exactly like a reload would.
        // The import itself is unchanged: wx with source "share-link"
        // still lands through the "profile" merge branch, which does
        // NOT auto-select or join the receiver's multiselect (F7).
        let sxShareLinkToken = "";
        async function sxImportShareHash() {
            // Share-link receiving side (unified framework adaptation):
            // the token format is bounded (see
            // sxShareLinkMaxTokenLength), so a token longer than any
            // complete link this map can make is refused plainly, a
            // hash that starts #share= but matches no token is no
            // longer met with silence, and a truncated token fails
            // closed in the parse below with the alternative named.
            // This bundle has no share-link CREATION caller - the only
            // producer of this token format is the anonymous survey
            // token in wu(), whose flags stay stripped - so there is
            // no sending-side warning to route here; the framework is
            // fitted on the side that exists. The #share= → "profile"
            // mapping and its HARD CONSTRAINT below are untouched.
            const sxHash = String(location.hash || "");
            const e = sxHash.match(/^#share=([A-Za-z0-9_-]+)$/);
            if (!e) {
                if (sxHash.startsWith("#share=")) sxShowStatusToast("That share link could not be opened: it looks cut off or damaged, so nothing was imported. Ask for the complete link, or use Export QR codes — the numbered QR sheet holds the complete profile.", {
                    tone: "error",
                    persistent: !0
                });
                return void (sxShareLinkToken = "");
            }
            if (e[1] === sxShareLinkToken) return;
            sxShareLinkToken = e[1];
            if (e[1].length > sxShareLinkMaxTokenLength()) return void sxShowStatusToast(sxOversizeShareMessage(e[1].length), {
                tone: "error",
                persistent: !0
            });
            try {
                /* A2: share-link parsing lives in the importer pack;
                   await it instead of assuming it is already here. */
                await window.SX.sxLoadImporters();
                sxMergeAsProfile(yx.parse("share-link", e[1]), {
                    source: "share-link"
                });
            } catch (e) {
                const sxMsg = (yx && yx.errorMessage ? yx.errorMessage(e, "That share link could not be opened.") : "That share link could not be opened.");
                sxShowStatusToast(sxMsg + (/incomplete|not a readable/i.test(sxMsg) ? " Ask for the complete link, or use Export QR codes — the numbered QR sheet holds the complete profile." : ""), {
                    tone: "error",
                    persistent: !0
                });
            }
        }
        const _u = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
        function sxDecodeBase45(e) {
            const t = String(e || ""), n = [];
            for (let e = 0; e < t.length; e += 3) {
                const i = t.length - e;
                if (1 === i) throw new Error("Invalid Base45 data");
                const a = _u.indexOf(t[e]), r = _u.indexOf(t[e + 1]), o = i > 2 ? _u.indexOf(t[e + 2]) : -1;
                if (a < 0 || r < 0 || i > 2 && o < 0) throw new Error("Invalid Base45 data");
                const s = a + 45 * r + (i > 2 ? 2025 * o : 0);
                if (s > (i > 2 ? 65535 : 255)) throw new Error("Invalid Base45 data");
                i > 2 ? n.push(s >> 8, 255 & s) : n.push(s);
            }
            return new Uint8Array(n);
        }
        async function sxEncodeShareToken(e, t = sxRatedNodeSet(e), n = !0, i = !1, a = !1, includeActual = !1) {
            await window.SX.sxLoadImporters();
            return async function(e) {
                const t = (new TextEncoder).encode(e);
                if ("function" != typeof CompressionStream) return "SCP2J:" + sxBase64UrlText(t);
                const n = new Blob([ t ]).stream().pipeThrough(new CompressionStream("deflate"));
                return "SCP3:" + function(e) {
                    let t = "";
                    for (let n = 0; n < e.length; n += 2) if (n + 1 < e.length) {
                        const i = 256 * e[n] + e[n + 1];
                        t += _u[i % 45] + _u[Math.floor(i / 45) % 45] + _u[Math.floor(i / 2025)];
                    } else {
                        const i = e[n];
                        t += _u[i % 45] + _u[Math.floor(i / 45)];
                    }
                    return t;
                }(new Uint8Array(await new Response(n).arrayBuffer()));
            }(JSON.stringify(await sxEncryptProfilePayload(function(e, t = sxRatedNodeSet(e), n = !0, i = !1, a = !1, includeActual = !1) {
                return yx.serialize("compact", {
                    person: e,
                    allowedIds: t,
                    includeProfileInfo: n,
                    blind: i,
                    stripIdentity: a,
                    includeActual: includeActual
                });
            }(e, t, n, i, a, includeActual))));
        }
        // ===== OVERSIZE UNIFIED FRAMEWORK (Rank 13, ruled 2026-10-30) =====
        // One common core for EVERY surface, plus per-surface
        // adaptations - not one rule for all surfaces. Common core:
        // never silently drop, truncate, enlarge, or shrink profile
        // data; every oversize event states, in user words, what is
        // missing and where to get the complete version. The
        // capacities below are the surfaces' existing physical
        // limits, named here and NOT changed by this framework: the
        // document page holds 2 scan codes, the Sync card tries 2
        // codes, then 3, then 4, then 5, the QR sheet is unbounded, and a share-link
        // token is bounded by the format itself (see
        // sxShareLinkMaxTokenLength). The two image shrink-to-fit
        // paths (the attached-photo 400px cap in Xu, the map-raster
        // 6400px side cap) are NOT data callers and are deliberately
        // not routed here: shrinking an image loses only resolution,
        // never profile data. The picture paths are likewise not
        // QR-routed: ru() already re-reads every finished PNG and
        // compares its embedded payload byte-for-byte (Rank 5), and
        // the scan reassembly in Kx/Wx stays fail-closed - a partial
        // numbered set never claims success, and its progress message
        // already states how many pieces are still missing.
        // sxOversizeAlt: the one complete-version alternative every
        // surface names - the numbered QR sheet from Export QR codes,
        // which holds every piece.
        function sxOversizeAlt() {
            return "Export QR codes — the numbered QR sheet holds every piece.";
        }
        // Document (PDF) page: warn-and-refuse. The helpers below
        // return the exact wordings the document and its export dialog
        // already used, from one source, so the count and the
        // alternative can never drift apart.
        function sxOversizeDocumentNote(neededPieces) {
            return `This profile needs ${neededPieces} scan codes and this page holds 2. For codes that hold every piece, use Export QR codes and print the numbered QR sheet instead.`;
        }
        function sxOversizeDocumentDialog(neededPieces) {
            return `PDF complete, but it has no scan codes: this profile is too large for document scan codes (it needs ${neededPieces} and the page holds 2), so none are printed — partial codes could never be scanned back in. For scannable codes, use Export QR codes: the numbered QR sheet holds every piece.`;
        }
        // Sync card: try 2 codes, then 3, then 4, then 5, then throw. The throw states
        // the measured size of the data that would not fit and names
        // the alternative; it does NOT claim a 700-character piece
        // count - the card's fit check is QR version capacity at two
        // fixed sizes, a different unit from the document's
        // 700-character pieces, and a piece count here would read as
        // if the profile fit the 4-code layout when it does not. The
        // card callers (op/lp) surface it in the export dialog
        // instead of their generic failure text.
        function sxOversizeCardMessage(payloadLength) {
            return `This profile is too large for the reliable two-code, three-code, four-code, or five-code Sync card layout: its scan-code data is ${payloadLength} characters long, too long for 2 codes at the large size, or 3, 4, or 5 codes at the small size. No partial card was made. ${sxOversizeAlt()}`;
        }
        // Share link: measured limit plus alternative. The limit is
        // derived from the format itself, not invented: a token is 9
        // header bytes, a name sliced to 40 code units (at most 3
        // UTF-8 bytes each), and 3 bytes per rated topic in fu, all
        // base64url-encoded with padding stripped. No complete link
        // this map version can make is longer than this; anything
        // longer cannot be complete, and anything cut short fails the
        // parse below, fail-closed, with the alternative named.
        function sxShareLinkMaxTokenLength() {
            const bytes = 9 + 40 * 3 + 3 * fu.length, groups = Math.ceil(bytes / 3);
            return groups * 4 - (3 - bytes % 3) % 3;
        }
        function sxOversizeShareMessage(tokenLength) {
            return `That share link is too long to be a complete Sexcapades link: it has ${tokenLength} characters and the longest complete link this map can make has ${sxShareLinkMaxTokenLength()}. Nothing was imported. Ask for the complete link, or use ${sxOversizeAlt()}`;
        }
        // CHUNKER (sharing-sync refactor F2): one splitter for the
        // SCP4 chunk format, replacing the two historical helpers
        // whose second argument meant opposite things. The option
        // is NAMED, never a bare number: { chunkSize } = max
        // characters per chunk (old Ou; a payload that fits comes
        // back as one UNPREFIXED string), { chunkCount } = the
        // exact number of chunks to emit (old Bu; always that many
        // SCP4-prefixed parts). The SCP4:<hash>:<i>:<n>:<slice>
        // wire format and the iu CRC32 hash are byte-identical to
        // both old paths, so existing codes stay readable.
        function chunkPayload(e, t = {}) {
            const n = String(e || ""), i = sxChecksumCrc32((new TextEncoder).encode(n)).toString(36).toUpperCase();
            // Splitter guardrails (unified framework core): an empty
            // payload has no pieces, and supplying BOTH chunkCount and
            // chunkSize is an error - count used to win silently and
            // size was ignored without complaint. No current caller
            // supplies both, so throwing here changes no live path;
            // it only refuses a contradictory instruction loudly.
            if (!n) throw new Error("chunkPayload: an empty payload has no pieces to split — nothing was encoded.");
            if (null != t.chunkCount && null != t.chunkSize) throw new Error("chunkPayload: chunkCount and chunkSize were both supplied — neither was applied. Supply exactly one, so no piece is silently sized by the wrong rule.");
            if (null != t.chunkCount && (!Number.isInteger(t.chunkCount) || t.chunkCount < 1)) throw new Error("chunkPayload: chunkCount must be a whole number of 1 or more.");
            if (null != t.chunkSize && (!Number.isInteger(t.chunkSize) || t.chunkSize < 1)) throw new Error("chunkPayload: chunkSize must be a whole number of 1 or more.");
            if (null != t.chunkCount) {
                const a = Math.ceil(n.length / t.chunkCount);
                return Array.from({
                    length: t.chunkCount
                }, (e, r) => `SCP4:${i}:${r + 1}:${t.chunkCount}:${n.slice(r * a, (r + 1) * a)}`);
            }
            const s = t.chunkSize || 700, a = Math.max(1, Math.ceil(n.length / s));
            return 1 === a ? [ n ] : Array.from({
                length: a
            }, (e, r) => `SCP4:${i}:${r + 1}:${a}:${n.slice(r * s, (r + 1) * s)}`);
        }
        function sxCanEncodeQr(e, t, r) {
            if (!window.QRCode || "function" != typeof QRCode.create) return !1;
            try {
                return e.forEach(e => QRCode.create(e, {
                    errorCorrectionLevel: r || "H",
                    version: t
                })), !0;
            } catch (e) {
                return !1;
            }
        }
        // QR SERVICE (sharing-sync refactor F1): the ONE QR encoder
        // for every path - sync cards, QR sheets, the overlap share,
        // and the PDF document path all encode through qrEncode.
        // One width policy (qrWidth: the requested width, with a 720px
        // rendering minimum for QR readability) and one return type: a promise for an ARRAY of
        // data-URL strings. Callers that need an <img> element wrap
        // the single result with zu (see qu below). Oversize
        // behavior is the UNIFIED FRAMEWORK (Rank 13, ruled
        // 2026-10-30): oversize "throw" (the default) rejects, which the
        // card/sheet callers rely on; oversize "split" (the PDF
        // document path only) retries as SCP4 chunks of 700 and
        // returns EVERY chunk code, or [] when the payload cannot
        // be split. (It used to return only the first two chunks and
        // silently drop the rest, so those codes could never be
        // reassembled; the document path now counts the codes it
        // gets back and warns plainly when they exceed the two the
        // page can hold - see apQrImages.) The framework block above
        // the CHUNKER states the common core and the per-surface
        // adaptations; the old open decision not to unify is closed
        // by that ruling.
        function qrWidth(e) {
            // Rendering minimum, not a data policy: QR images are
            // never rendered below 720px wide, so a code stays
            // scannable at the sizes it is drawn at. The payload is
            // never enlarged or shrunk by this - it only sets the
            // image size. (The overlap share requests 480 and is
            // rendered at this 720 minimum, as before.)
            return Math.max(720, Math.round(Number(e) || 1536));
        }
        async function qrEncode(e, t = {}) {
            if (!window.QRCode || "function" != typeof QRCode.toDataURL) throw new Error("The QR encoder did not load.");
            const n = {
                errorCorrectionLevel: t.errorCorrectionLevel || "H",
                version: t.version,
                margin: 6,
                width: qrWidth(t.width),
                color: {
                    dark: "#000000",
                    light: "#ffffff"
                }
            };
            if ("split" !== t.oversize) return [ await QRCode.toDataURL(e, n) ];
            try {
                return [ await QRCode.toDataURL(e, n) ];
            } catch (err) {
                const i = chunkPayload(e, {
                    chunkSize: 700
                });
                if (!i || i.length < 2) return [];
                const out = [];
                for (const part of i) out.push(await QRCode.toDataURL(part, n));
                return out;
            }
        }
        async function sxRenderSingleQr(e, t = 1536, n = {}) {
            // Element wrapper: single-code by default (reject-only),
            // and a caller-supplied oversize option passes through to
            // qrEncode, so a caller that needs splitting gets it
            // instead of a silent rejection. Width, version, and
            // error-correction pass through unchanged.
            return sxLoadImageSrc((await qrEncode(e, {
                width: t,
                version: n.version,
                errorCorrectionLevel: n.errorCorrectionLevel,
                oversize: n.oversize
            }))[0]);
        }
        function sxDecodeQrProfile(e, t) {
            const n = e => Vw[e] || e, i = {}, a = [];
            (e.d || []).forEach(e => {
                const r = n(t[Number(e[1])]), o = sxCreateImportedTopic(i, e[0], r);
                a.push(o && o.id || "");
            });
            const r = e => {
                const i = Number(e);
                return i < t.length ? n(t[i]) : a[i - t.length];
            }, o = {};
            (e.r || []).forEach(e => {
                const t = r(e[0]);
                if (!t) return;
                const rec = {};
                if (null != e[1] && Number.isFinite(Number(e[1]))) rec.give = Number(e[1]);
                if (null != e[2] && Number.isFinite(Number(e[2]))) rec.receive = Number(e[2]);
                if (Object.keys(rec).length) o[t] = rec;
            });
            // Compact v8 (2026-12-13): `x` carries every rating shape
            // the old encoder silently dropped - bare numbers, line,
            // flat poles, advocacy/receptivity, give/receive
            // placements. Pole values ride in the topic's declared
            // pole order from the same skin catalog the encoder read;
            // a {g:{...}} record is the literal-key fallback. v7
            // payloads have no `x` and decode exactly as before.
            const sxCatalog = (window.SX && window.SX.SX_SKIN_TOPICS) || [];
            const sxDeclaredPoles = id => {
                const hit = sxCatalog.find(t => t.id === id);
                if (hit && hit.poles && hit.poles.length) return hit.poles.map(pl => pl.key);
                if ("function" == typeof sxWidgetConfig) {
                    const w = sxWidgetConfig(id);
                    const ks = (w && (w.poleKeys || w.keys)) || [];
                    if (ks.length) return ks;
                }
                return [];
            };
            const sxDecObj = (id, enc) => {
                if (!enc || "object" != typeof enc) return null;
                if (enc.g && "object" == typeof enc.g) return Object.assign({}, enc.g);
                const keys = sxDeclaredPoles(id), out = {};
                (Array.isArray(enc[0]) ? enc[0] : []).forEach((v, i) => {
                    if (null != v && keys[i] && Number.isFinite(Number(v))) out[keys[i]] = Number(v);
                });
                if (null != enc[1] && Number.isFinite(Number(enc[1]))) out.intensity = Number(enc[1]);
                if (null != enc[2] && Number.isFinite(Number(enc[2]))) out.line = Number(enc[2]);
                return Object.keys(out).length ? out : null;
            };
            (Array.isArray(e.x) ? e.x : []).forEach(row => {
                if (!Array.isArray(row)) return;
                const t = r(row[0]);
                if (!t) return;
                const code = row[1];
                if (1 === code) {
                    if (Number.isFinite(Number(row[2]))) o[t] = Number(row[2]);
                    return;
                }
                const cur = o[t] && "object" == typeof o[t] ? o[t] : {};
                if (2 === code) {
                    if (Number.isFinite(Number(row[2]))) cur.line = Number(row[2]);
                } else if (3 === code) {
                    Object.assign(cur, sxDecObj(t, row[2]) || {});
                } else if (4 === code) {
                    const adv = sxDecObj(t, row[2]), rec = sxDecObj(t, row[3]), oth = sxDecObj(t, row[4]);
                    if (adv) cur.advocacy = adv;
                    if (rec) cur.receptivity = rec;
                    if (oth) Object.assign(cur, oth);
                } else if (5 === code) {
                    const gv = sxDecObj(t, row[2]), rc = sxDecObj(t, row[3]), oth = sxDecObj(t, row[4]);
                    if (gv) cur.give = gv;
                    if (rc) cur.receive = rc;
                    if (oth) Object.assign(cur, oth);
                } else return;
                if (Object.keys(cur).length) o[t] = cur;
            });
            const s = {};
            (e.m || []).forEach(e => {
                const t = r(e[0]);
                t && (s[t] = 1 === Number(e[1]) ? "favorite" : 3 === Number(e[1]) ? "notinterested" : "limit");
            });
            const l = {};
            (e.h || []).forEach(e => {
                const t = r(e);
                t && (l[t] = !0);
            });
            const c = {};
            (e.i || []).forEach(e => {
                const t = r(e);
                t && (c[t] = !0);
            });
            // Compact v9 (2026-12-13): `ac` carries actual-experience
            // placements [index, anchorVersion, position] when the
            // profile owner explicitly included them (D028 control).
            // Absence stays absence - unknown is never synthesized.
            // Import normalization (anchors, choices, zero meaning)
            // happens in the actual layer's importLayer downstream.
            const sxActual = {};
            (Array.isArray(e.ac) ? e.ac : []).forEach(row => {
                if (!Array.isArray(row)) return;
                const t = r(row[0]);
                if (!t || "string" != typeof row[1] || !row[1] || !row[2] || "object" != typeof row[2] || Array.isArray(row[2])) return;
                const position = {};
                Object.entries(row[2]).forEach(([k, v]) => {
                    if (Number.isFinite(Number(v))) position[k] = Number(v);
                });
                if (Object.keys(position).length) sxActual[t] = { anchorVersion: row[1], position };
            });
            const d = {}, dShared = {};
            // Compact payloads are positional: topic indices and pole
            // values mean whatever the catalog meant when the card was
            // printed. The Nous architecture batch changed that catalog,
            // so an unversioned (pre-batch) compact card carrying Nous
            // topics cannot be decoded safely against the new catalog.
            // Refuse it loudly rather than silently reinterpreting it;
            // new cards carry tv (taxonomy version).
            const sxTaxonomyVersion = "string" == typeof e.tv ? e.tv : "";
            if (sxTaxonomyVersion < "2026-12-17.1" &&
                (e.sk === "nouscapades" || Object.keys(o).some(id => /^xno\d+$/.test(id)))) {
                throw new Error("This QR card was printed before the Nous map was rebuilt, so its Nous ratings cannot be read safely against the new map. Re-export the profile from the app instead; nothing was imported.");
            }
            // Geometry splits/merges (2026-12-16.1) likewise changed
            // pole/topic indices on the affected maps.
            if (sxTaxonomyVersion < "2026-12-16.1" &&
                ["praxicapades", "simulcapades", "quantacapades", "chemcapades", "theoricapades", "sexcapades"].includes(e.sk)) {
                throw new Error("This QR card was printed before those map topics were split and merged, so its ratings cannot be read safely against the new map. Re-export the profile from the app instead; nothing was imported.");
            }
            // Polis unified integration (2026-12-17) changed Polis
            // topic indices and meanings (111 -> 117 topics).
            if (sxTaxonomyVersion < "2026-12-17" && e.sk === "poliscapades") {
                throw new Error("This QR card was printed before the Polis map was rebuilt, so its Polis ratings cannot be read safely against the new map. Re-export the profile from the app instead; nothing was imported.");
            }
            // Sex appropriateness Batch 1 (2026-12-17.2, 368 -> 377
            // topics) and profile labels + gap topics (2026-12-17.3,
            // 377 -> 378) changed Sex topic indices and meanings.
            if (sxTaxonomyVersion < "2026-12-17.3" && e.sk === "sexcapades") {
                throw new Error("This QR card was printed before the Sex map was rebuilt, so its Sex ratings cannot be read safely against the new map. Re-export the profile from the app instead; nothing was imported.");
            }

            if (sxTaxonomyVersion < "2026-12-20.1" &&
                ["linguacapades", "techcapades", "oikoscapades", "vocapades", "fastcapades", "flexcapades", "philoscapades"].includes(e.sk)) {
                throw new Error("This QR predates the map revisions. Import the original profile file to archive superseded answers.");
            }
            // Batch 4 (2026-12-20.2) changed Theorica/Experi/Matter/
            // Quanta meanings and compact topic indices.
            if (sxTaxonomyVersion < "2026-12-20.2" &&
                ["theoricapades", "expericapades", "mattercapades", "quantacapades"].includes(e.sk)) {
                throw new Error("This QR predates the map revisions. Import the original profile file to archive superseded answers.");
            }
            // Batch 3 changed meanings and compact topic indices.
            if (sxTaxonomyVersion < "2026-12-19.1" &&
                ["dancecapades","simulcapades","chemcapades","praxicapades"].includes(e.sk)) {
                throw new Error("This card predates the map changes. Import the original profile file to preserve archived ratings.");
            }

            // Batch 5 appropriateness (2026-12-17.4) changed topic
            // indices/meanings on six maps.
            if (sxTaxonomyVersion < "2026-12-17.4" &&
                ["metaindabacapades","sagecapades","discoursecapades","aesthcapades","biocapades","dharmacapades"].includes(e.sk)) {
                throw new Error("This QR card was printed before those maps were rebuilt, so its ratings cannot be read safely against the new map. Re-export the profile from the app instead; nothing was imported.");
            }
            return (e.t || []).forEach(e => {
                const t = r(e[0]);
                t && (d[t] = [ String(e[1] || "") ], dShared[t] = !0);
            }), {
                app: "capades",
                version: 17,
                taxonomyVersion: sxTaxonomyVersion,
                profileName: e.n || "QR profile",
                blind: 1 === e.k,
                gender: e.g || "",
                pronouns: e.p || "",
                sexuality: e.s || [],
                roles: e.w || [],
                selfDeclaredLabels: Array.isArray(e.sl) ? e.sl : [],
                age: e.y || "",
                location: e.l || "",
                contact: e.c || {},
                aboutMe: e.b || "",
                termsOfService: e.u || "",
                veil: sxClampVeilLevel(null != e.j ? e.j : e.e),
                veilEnabled: Boolean(null != e.z ? e.z : e.f),
                net: sxClampVeilLevel(e.e),
                netEnabled: Boolean(e.f),
                completionTimes: sxNormalizeTimers(e.q),
                ratings: o,
                annotations: s,
                fantasyOnly: l,
                alreadyTried: c,
                notes: d,
                noteShared: dShared,
                importedChildren: i,
                // Cross-map identity (2026-12-16): pi/sk restore the
                // profile ID, defaults, and home map so ingest can
                // dedupe or create the empty same-ID profile on
                // another map. A blind payload's pi is ignored —
                // reveal never links to roster identity.
                ...(1 !== e.k && Array.isArray(e.pi) && e.pi[0] ? {
                    profileUuid: String(e.pi[0]),
                    identity: {
                        id: String(e.pi[0]),
                        defaultName: String(e.pi[1] || e.n || "Profile"),
                        defaultAbout: String(e.pi[2] || ""),
                        gender: e.g || [],
                        pronouns: e.p || ""
                    }
                } : {}),
                ...(1 !== e.k && "string" == typeof e.sk && e.sk ? { skin: e.sk } : {}),
                ...(Object.keys(sxActual).length ? { actualRatings: sxActual } : {})
            };
        }
        function sxTraceRoundRect(e, t, n, i, a, r) {
            const o = Math.max(0, Math.min(r, i / 2, a / 2));
            e.moveTo(t + o, n), e.lineTo(t + i - o, n), e.quadraticCurveTo(t + i, n, t + i, n + o), 
            e.lineTo(t + i, n + a - o), e.quadraticCurveTo(t + i, n + a, t + i - o, n + a), 
            e.lineTo(t + o, n + a), e.quadraticCurveTo(t, n + a, t, n + a - o), e.lineTo(t, n + o), 
            e.quadraticCurveTo(t, n, t + o, n);
        }
        function sxPreferredUserText(e) {
            const t = sxNormalizeContactRecord(ut[e] || {}), n = [];
            if ([ "telegram", "linktree", "fetlife", "chaturbate", "stripchat", "myfreecams", "pornhub", "xvideos", "xhamster", "onlyfans", "reddit", "x" ].forEach(e => {
                t[e] && n.push(t[e]);
            }), (t.customSites || []).forEach(e => {
                e && e.username && n.push(e.username);
            }), !n.length) return "";
            const i = {};
            n.forEach(e => {
                const t = String(e).toLowerCase();
                i[t] || (i[t] = {
                    user: e,
                    n: 0
                }), i[t].n++;
            });
            let a = null;
            return Object.values(i).forEach(e => {
                (!a || e.n > a.n) && (a = e);
            }), a && a.n > 1 ? a.user : t.fetlife ? t.fetlife : n[0];
        }
        function sxPaintScoreRings(e, t, n, i, a, r, o) {
            const s = Math.max(4, .133 * i[0]), l = Math.max(10, Math.round(.234 * i[0]));
            i.forEach((i, l) => {
                const c = Math.max(0, Math.min(100, Number(a[l]) || 0));
                e.beginPath(), e.arc(t, n, i, 0, 2 * Math.PI), e.strokeStyle = function(e, t) {
                    const n = String(e || "").replace("#", ""), i = 3 === n.length ? n.split("").map(e => e + e).join("") : n, a = parseInt(i, 16);
                    return isNaN(a) ? `rgba(128,128,128,${t})` : `rgba(${a >> 16 & 255},${a >> 8 & 255},${255 & a},${t})`;
                }(r[l], o), e.lineWidth = s, e.stroke(), c > 0 && (e.beginPath(), c >= 99.5 ? e.arc(t, n, i, 0, 2 * Math.PI) : e.arc(t, n, i, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * c / 100), 
                e.strokeStyle = r[l], e.lineWidth = s, e.lineCap = "round", e.stroke());
            });
            const c = [ -Math.PI / 2, Math.PI / 6, 5 * Math.PI / 6 ];
            e.save(), e.textAlign = "center", e.textBaseline = "middle", i.forEach((i, o) => {
                const s = Math.round(Math.max(0, Math.min(100, Number(a[o]) || 0))), d = c[o], u = i + 1.27 * l;
                e.fillStyle = r[o], e.font = "700 " + l + "px system-ui, sans-serif", e.fillText(s + "%", t + u * Math.cos(d), n + u * Math.sin(d));
            }), e.restore();
        }
        function sxShareEnvelope(e, t, n = {}) {
            // App-identifier migration (2026-12-07): share bundles now
            // write "capades-share"; readers accept both "capades-share"
            // and the legacy "sexcapades-share" so old bundles keep loading.
            return Object.assign({
                app: "capades-share",
                appUrl: lu,
                version: 1,
                kind: e,
                profiles: t
            }, n);
        }
        function sxLoadImageSrc(e) {
            return new Promise((t, n) => {
                const i = new Image;
                i.onload = () => t(i), i.onerror = () => n(new Error("An attached photo could not be prepared for the compact export.")), 
                i.src = e;
            });
        }
        function sxBlobToDataUrl(e) {
            return new Promise((t, n) => {
                const i = new FileReader;
                i.onload = () => t(String(i.result || "")), i.onerror = () => n(new Error("An attached photo could not be prepared for the compact export.")), 
                i.readAsDataURL(e);
            });
        }
        function sxCanvasToBlob(e, t, n) {
            return new Promise(i => e.toBlob(i, t, n));
        }
        async function sxShrinkSharePhoto(e) {
            const t = await sxLoadImageSrc(e.data), n = t.naturalWidth || e.width, i = t.naturalHeight || e.height, a = Math.max(n, i), r = Math.min(1, 400 / a), o = Math.max(1, Math.round(n * r)), s = Math.max(1, Math.round(i * r)), l = document.createElement("canvas");
            l.width = o, l.height = s;
            const c = l.getContext("2d");
            c.fillStyle = "#151816", c.fillRect(0, 0, o, s), c.imageSmoothingEnabled = !0, c.imageSmoothingQuality = "high", 
            c.drawImage(t, 0, 0, o, s);
            let d = null;
            for (const e of [ .72, .62, .52, .44, .36 ]) if (d = await sxCanvasToBlob(l, "image/jpeg", e), 
            d && d.size <= 48e3) break;
            if (!d) throw new Error("An attached photo could not be prepared for the compact export.");
            return {
                data: await sxBlobToDataUrl(d),
                width: o,
                height: s,
                cropX: e.cropX,
                cropY: e.cropY,
                cropZoom: e.cropZoom,
                cropRotation: e.cropRotation,
                cropReady: !0 === e.cropReady,
                manualCrop: !0 === e.manualCrop
            };
        }
