        async function apLoadAndPrep(svgMarkup) {
            if (void 0 !== window.jspdf && window.jspdf.jsPDF || !window.SX.loadPdfLibs || await window.SX.loadPdfLibs(), 
            void 0 === window.jspdf || !window.jspdf.jsPDF) throw new Error("PDF library did not load.");
            var JsPDF = window.jspdf.jsPDF, svgEl = (new DOMParser).parseFromString(svgMarkup, "image/svg+xml").documentElement;
            if (!svgEl || "svg" !== svgEl.tagName.toLowerCase()) throw new Error("Invalid vector data for PDF.");
            var vbParts = (svgEl.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number),
                widthAttr = parseFloat(svgEl.getAttribute("width")) || (4 === vbParts.length ? vbParts[2] : 2880),
                heightAttr = parseFloat(svgEl.getAttribute("height")) || (4 === vbParts.length ? vbParts[3] : 2880);
            widthAttr > 0 && heightAttr > 0 || (widthAttr = 2880, heightAttr = 2880);
            var vbX = 4 === vbParts.length ? vbParts[0] : 0,
                vbY = 4 === vbParts.length ? vbParts[1] : 0,
                vbW = 4 === vbParts.length ? vbParts[2] : widthAttr,
                vbH = 4 === vbParts.length ? vbParts[3] : heightAttr;
            svgEl.setAttribute("viewBox", vbX + " " + vbY + " " + vbW + " " + vbH);
            var pageSizeMm = 210, pdfDoc = new JsPDF({
                unit: "mm",
                format: [ pageSizeMm, pageSizeMm ],
                orientation: "portrait",
                compress: !0
            });
            if ("function" != typeof pdfDoc.svg) throw new Error("The PDF renderer did not load.");
            return {
                svgEl: svgEl,
                pdfDoc: pdfDoc,
                vbX: vbX,
                vbY: vbY,
                vbW: vbW,
                pageSizeMm: pageSizeMm
            };
        }
        async function apEmbedMetadata(pdfDoc, profileId, allowedIds, isSingle, includeNotes, viewUntil) {
            try {
                if (profileId && void 0 !== vt && vt[profileId]) {
                    var payload = sxSerializeExportPayload(profileId, allowedIds instanceof Set ? allowedIds : new Set(allowedIds || []), isSingle, "", includeNotes),
                        jsonStr = JSON.stringify(await sxEncryptProfilePayload(payload, { viewUntil: viewUntil })),
                        b64Payload = btoa(unescape(encodeURIComponent(jsonStr)));
                    pdfDoc.setProperties({
                        title: "Sexcapades hypermap - " + (isSingle ? String(void 0 !== wt && wt[profileId] || "Profile") : "Shared profile"),
                        subject: "Sexcapades hypermap (vector PDF)",
                        keywords: "sexcapades-profile:" + b64Payload,
                        creator: "Sexcapades"
                    });
                }
            } catch (err) {
                console.warn("PDF metadata embed failed", err);
            }
        }
        function apInlineStyles(svgClone) {
            try {
                svgClone.querySelectorAll(".topic-stem,.topic-pulse,.branch-stem,.concept-path,.spoke-line").forEach(function(el) {
                    try {
                        var cs = window.getComputedStyle(el);
                        if (cs) {
                            var strokeVal = cs.getPropertyValue("stroke") || cs.stroke,
                                strokeWidthVal = cs.getPropertyValue("stroke-width") || cs.strokeWidth;
                            if (strokeVal && "none" !== strokeVal && strokeVal.indexOf("var(") < 0) {
                                el.setAttribute("stroke", strokeVal);
                            } else if (strokeVal && strokeVal.indexOf("var(") >= 0) {
                                var resolvedStroke = cs.stroke;
                                resolvedStroke && resolvedStroke.indexOf("var(") < 0 && el.setAttribute("stroke", resolvedStroke);
                            }
                            strokeWidthVal && "" !== strokeWidthVal && el.setAttribute("stroke-width", strokeWidthVal);
                            el.setAttribute("stroke-linecap", "round");
                            el.setAttribute("stroke-linejoin", "round");
                        }
                    } catch (err) { window.SX.sxErrLog("export-style", err); }
                });
                svgClone.querySelectorAll("path").forEach(function(el) {
                    el.getAttribute("stroke-linecap") || el.setAttribute("stroke-linecap", "round");
                });
            } catch (err) {
                console.warn("PDF CSS var resolution failed", err);
            }
            var styleProps = [ "display", "visibility", "opacity", "fill", "fill-opacity", "fill-rule", "stroke", "stroke-opacity", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "stroke-dasharray", "stroke-dashoffset", "paint-order", "vector-effect", "font-family", "font-size", "font-style", "font-weight", "letter-spacing", "text-anchor", "dominant-baseline", "clip-path", "mask", "filter", "marker-start", "marker-mid", "marker-end", "stop-color", "stop-opacity" ];
            svgClone.querySelectorAll("*").forEach(function(el) {
                if ("style" !== el.localName && "script" !== el.localName) try {
                    var cs = window.getComputedStyle(el);
                    styleProps.forEach(function(prop) {
                        var val = cs.getPropertyValue(prop);
                        val && "initial" !== val && ("normal" !== val || "letter-spacing" !== prop && "paint-order" !== prop) && el.style.setProperty(prop, val);
                    });
                } catch (err) { window.SX.sxErrLog("style-apply", err); }
            });
            svgClone.querySelectorAll("style,script").forEach(function(el) {
                el.remove();
            });
        }
        function apDrawLabels(pdfDoc, svgClone, vbX, vbY, vbW) {
            try {
                var labels = svgClone.querySelectorAll("text.map-label");
                if (!labels || !labels.length) return;
                var mmPerSvgUnit = 210 / vbW;
                labels.forEach(function(labelEl) {
                    try {
                        var textPathEl = labelEl.querySelector("textPath");
                        if (!textPathEl) return;
                        var pathId = (textPathEl.getAttribute("href") || textPathEl.getAttribute("xlink:href") || "").replace(/^#/, "");
                        if (!pathId) return;
                        var pathEl = svgClone.querySelector("#" + CSS.escape(pathId));
                        if (!pathEl || "function" != typeof pathEl.getTotalLength) return;
                        var pathLen = pathEl.getTotalLength();
                        if (!(pathLen > 0)) return;
                        var startOffsetAttr = textPathEl.getAttribute("startOffset") || "50%";
                        var offsetDist = String(startOffsetAttr).indexOf("%") >= 0 ? pathLen * parseFloat(startOffsetAttr) / 100 : parseFloat(startOffsetAttr);
                        isNaN(offsetDist) && (offsetDist = pathLen / 2);
                        offsetDist = Math.max(0, Math.min(pathLen, offsetDist));
                        var pt = pathEl.getPointAtLength(offsetDist),
                            ptBefore = pathEl.getPointAtLength(Math.max(0, offsetDist - 2)),
                            ptAfter = pathEl.getPointAtLength(Math.min(pathLen, offsetDist + 2)),
                            angleDeg = 180 * Math.atan2(ptAfter.y - ptBefore.y, ptAfter.x - ptBefore.x) / Math.PI;
                        angleDeg > 90 && (angleDeg -= 180);
                        angleDeg < -90 && (angleDeg += 180);
                        var dyOffset = parseFloat(labelEl.getAttribute("dy") || "0");
                        isNaN(dyOffset) && (dyOffset = 0);
                        var angleRad = angleDeg * Math.PI / 180,
                            drawX = pt.x - Math.sin(angleRad) * dyOffset,
                            drawY = pt.y + Math.cos(angleRad) * dyOffset,
                            textStr = (textPathEl.textContent || "").trim();
                        if (!textStr) return;
                        var fontPx = 12, rawFontSize = labelEl.style && labelEl.style.fontSize;
                        if (rawFontSize) {
                            var sizeMatch = String(rawFontSize).match(/([\d.]+)/);
                            sizeMatch && (fontPx = parseFloat(sizeMatch[1]));
                        }
                        var fontPt = fontPx * mmPerSvgUnit * 2.83465, fillColor = "#ffffff";
                        try {
                            var cs = window.getComputedStyle(labelEl);
                            cs && cs.fill && "none" !== cs.fill && (fillColor = cs.fill);
                        } catch (err) { window.SX.sxErrLog("number-parse", err); }
                        var rCol = 255, gCol = 255, bCol = 255, hexMatch = String(fillColor).match(/#([0-9a-fA-F]{6})/);
                        if (hexMatch) {
                            rCol = parseInt(hexMatch[1].substr(0, 2), 16);
                            gCol = parseInt(hexMatch[1].substr(2, 2), 16);
                            bCol = parseInt(hexMatch[1].substr(4, 2), 16);
                        } else {
                            var rgbMatch = String(fillColor).match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
                            rgbMatch && (rCol = parseInt(rgbMatch[1]), gCol = parseInt(rgbMatch[2]), bCol = parseInt(rgbMatch[3]));
                        }
                        pdfDoc.setTextColor(rCol, gCol, bCol);
                        pdfDoc.setFontSize(Math.max(4, Math.min(48, fontPt)));
                        var pdfAlign = "middle", anchorAttr = textPathEl.getAttribute("text-anchor") || labelEl.getAttribute("text-anchor");
                        "start" === anchorAttr ? pdfAlign = "left" : "end" === anchorAttr && (pdfAlign = "right");
                        pdfDoc.text(textStr, (drawX - vbX) * mmPerSvgUnit, (drawY - vbY) * mmPerSvgUnit, {
                            angle: angleDeg,
                            align: pdfAlign,
                            baseline: "alphabetic"
                        });
                    } catch (err) { window.SX.sxErrLog("app", err); }
                });
            } catch (err) {
                console.warn("PDF label drawing failed", err);
            }
        }
        async function apQrImages(profileId, allowedIds, isSingle, includeNotes) {
            var qrImages = [], overflowPieces = 0, shareToken = null;
            try {
                if ("undefined" != typeof QRCode && "function" == typeof QRCode.toDataURL) {
                    shareToken = await sxEncodeShareToken(profileId, allowedIds, isSingle, includeNotes);
                    qrImages = await qrEncode(shareToken, {
                        width: 1200,
                        oversize: "split"
                    });
                    if (qrImages.length > 2) overflowPieces = qrImages.length;
                    else if (0 === qrImages.length && shareToken) overflowPieces = Math.max(2, chunkPayload(shareToken, {
                        chunkSize: 700
                    }).length);
                }
            } catch (err) {
                console.warn("PDF QR generation failed", err);
                if (shareToken && !qrImages.length) try {
                    overflowPieces = Math.max(2, chunkPayload(shareToken, {
                        chunkSize: 700
                    }).length);
                } catch (err2) {
                    overflowPieces = 2;
                }
            }
            if (overflowPieces) qrImages = [];
            return {
                images: qrImages,
                overflowPieces: overflowPieces
            };
        }
        function apHeaderCard(pdfDoc, profileId, allowedIds, isSingle, mmScale) {
            var displayTitle = isSingle ? "Profile" : "Shared profile";
            try {
                isSingle && (displayTitle = String(wt[profileId] || "Profile").replace(/\s+/g, " ").trim() || "Profile");
            } catch (err) { window.SX.sxErrLog("profile-name", err); }
            var handleText = "";
            try {
                isSingle && (handleText = sxPreferredUserText(profileId));
            } catch (err) { window.SX.sxErrLog("profile-name", err); }
            var ringPcts = [ 0, 0, 0 ];
            try {
                var glance = sxGlanceBucketsFor(profileId, allowedIds);
                glance && glance.percentages && (ringPcts = [ glance.percentages.green || 0, glance.percentages.yellow || 0, glance.percentages.red || 0 ]);
            } catch (err) { window.SX.sxErrLog("profile-stats", err); }
            var cardTopMm = 4.2;
            pdfDoc.setFont("helvetica", "bold");
            pdfDoc.setFontSize(8);
            var headerLabelW = pdfDoc.getTextWidth("SEXCAPADES PROFILE");
            pdfDoc.setFontSize(16);
            var titleW = pdfDoc.getTextWidth(displayTitle);
            pdfDoc.setFontSize(11);
            var handleW = handleText ? pdfDoc.getTextWidth("@" + handleText) : 0,
                maxTextW = Math.max(headerLabelW, titleW, handleW),
                cardUnitsW = Math.min(2e3, Math.max(900, maxTextW / mmScale + 430 + 96)),
                cardMmW = cardUnitsW * mmScale,
                cardMmH = (handleText ? 400 : 360) * mmScale;
            pdfDoc.setFillColor(13, 17, 15);
            pdfDoc.setDrawColor(99, 112, 104);
            pdfDoc.setLineWidth(.4);
            "function" == typeof pdfDoc.roundedRect ? pdfDoc.roundedRect(4.2, cardTopMm, cardMmW, cardMmH, 1.5, 1.5, "FD") : pdfDoc.rect(4.2, cardTopMm, cardMmW, cardMmH, "FD");
            pdfDoc.setFontSize(8);
            pdfDoc.setTextColor(215, 189, 85);
            pdfDoc.text("SEXCAPADES PROFILE", 7, cardTopMm + 34 * mmScale + .175);
            pdfDoc.setFontSize(16);
            pdfDoc.setTextColor(237, 242, 238);
            pdfDoc.text(displayTitle, 7, cardTopMm + 92 * mmScale + 8 * mmScale, {
                maxWidth: (cardUnitsW - 430 - 96) * mmScale
            });
            handleText && (pdfDoc.setFontSize(11), pdfDoc.setTextColor(215, 189, 85), pdfDoc.text("@" + handleText, 7, cardTopMm + 296 * mmScale + 5 * mmScale));
            var ringCenterX = 4.2 + cardMmW - 215 * mmScale,
                ringCenterY = cardTopMm + cardMmH / 2,
                ringRadii = [ 128 * mmScale, 106 * mmScale, 4.9 ],
                ringColors = [ [ 99, 199, 150 ], [ 215, 189, 85 ], [ 224, 111, 106 ] ];
            for (var rIdx = 0; rIdx < 3; rIdx++) {
                var radius = ringRadii[rIdx], pct = Math.max(0, Math.min(100, Number(ringPcts[rIdx]) || 0));
                if (pdfDoc.setDrawColor(70, 78, 73), pdfDoc.setLineWidth(1), pdfDoc.circle(ringCenterX, ringCenterY, radius, "D"), pct > 0) {
                    pdfDoc.setDrawColor(ringColors[rIdx][0], ringColors[rIdx][1], ringColors[rIdx][2]);
                    pdfDoc.setLineWidth(1);
                    for (var segs = Math.max(8, Math.ceil(pct / 100 * 72)), prevX = null, prevY = null, step = 0; step <= segs; step++) {
                        var theta = -Math.PI / 2 + 2 * Math.PI * (pct / 100) * (step / segs),
                            curX = ringCenterX + radius * Math.cos(theta),
                            curY = ringCenterY + radius * Math.sin(theta);
                        null !== prevX && pdfDoc.line(prevX, prevY, curX, curY);
                        prevX = curX;
                        prevY = curY;
                    }
                }
            }
            var labelAngles = [ -Math.PI / 2, Math.PI / 6, 5 * Math.PI / 6 ];
            pdfDoc.setFont("helvetica", "bold");
            pdfDoc.setFontSize(8);
            for (var cIdx = 0; cIdx < 3; cIdx++) {
                var labelRad = ringRadii[cIdx] + 2.1,
                    labelAngle = labelAngles[cIdx],
                    roundedPct = Math.round(Math.max(0, Math.min(100, Number(ringPcts[cIdx]) || 0)));
                pdfDoc.setTextColor(ringColors[cIdx][0], ringColors[cIdx][1], ringColors[cIdx][2]);
                pdfDoc.text(roundedPct + "%", ringCenterX + labelRad * Math.cos(labelAngle), ringCenterY + labelRad * Math.sin(labelAngle), {
                    align: "center",
                    baseline: "middle"
                });
            }
            var profileNote = "";
            try {
                isSingle && void 0 !== nt && nt && (profileNote = String(nt[profileId] || "").trim());
            } catch (err) { window.SX.sxErrLog("app", err); }
            if (profileNote) {
                pdfDoc.setFont("helvetica", "normal");
                pdfDoc.setFontSize(10);
                pdfDoc.setTextColor(150, 160, 155);
                var wrappedNote = pdfDoc.splitTextToSize(profileNote, (cardUnitsW - 96) * mmScale).slice(0, 4);
                pdfDoc.text(wrappedNote, 7, cardTopMm + cardMmH + .7);
            }
        }

        // Attached profile pictures as visible PDF pages (owner
        // ruling 2026-12-18): pics embedded only as file
        // attachments / payload data do not show outside the app,
        // so each selected photo gets its own page after the map
        // page. Only when profile info is included (isSingle);
        // a shared/blind export carries no photo pages. Images
        // are re-encoded through canvas (JPEG), which also strips
        // EXIF and normalizes webp/gif for jsPDF.
        async function apPhotoPages(pdfDoc, profileId, isSingle, photoIndices, pageSizeMm) {
            if (!isSingle || !profileId) return 0;
            var records = [];
            try {
                records = "function" == typeof sxClonePhotoRecords ? sxClonePhotoRecords(dt[profileId] || []) : (dt[profileId] || []).slice();
            } catch (err) { window.SX.sxErrLog("pdf-photos", err); return 0; }
            if (Array.isArray(photoIndices)) {
                var wanted = new Set(photoIndices.map(Number));
                records = records.filter(function(rec, idx) { return wanted.has(idx); });
            }
            records = records.filter(function(rec) {
                return rec && rec.data && !("function" == typeof sxIsGeneratedAvatarData && sxIsGeneratedAvatarData(rec.data) && !("undefined" != typeof sampleProfileFlags && sampleProfileFlags[profileId]));
            });
            var added = 0;
            for (var i = 0; i < records.length; i++) {
                try {
                    var img = await sxLoadImageSrc(records[i].data),
                        iw = img.naturalWidth || records[i].width || 0,
                        ih = img.naturalHeight || records[i].height || 0;
                    if (!(iw > 0 && ih > 0)) continue;
                    var scale = Math.min(1, 1600 / Math.max(iw, ih)),
                        cw = Math.max(1, Math.round(iw * scale)),
                        ch = Math.max(1, Math.round(ih * scale)),
                        canvas = document.createElement("canvas");
                    canvas.width = cw; canvas.height = ch;
                    var ctx = canvas.getContext("2d");
                    ctx.fillStyle = "#151816"; ctx.fillRect(0, 0, cw, ch);
                    ctx.drawImage(img, 0, 0, cw, ch);
                    var jpeg = canvas.toDataURL("image/jpeg", .85);
                    pdfDoc.addPage([ pageSizeMm, pageSizeMm ], "portrait");
                    pdfDoc.setFillColor(21, 24, 22);
                    pdfDoc.rect(0, 0, pageSizeMm, pageSizeMm, "F");
                    var margin = 10, captionH = 10,
                        availW = pageSizeMm - 2 * margin,
                        availH = pageSizeMm - 2 * margin - captionH,
                        fit = Math.min(availW / cw, availH / ch),
                        dw = cw * fit, dh = ch * fit;
                    pdfDoc.addImage(jpeg, "JPEG", (pageSizeMm - dw) / 2, margin + (availH - dh) / 2, dw, dh);
                    pdfDoc.setFont("helvetica", "normal");
                    pdfDoc.setFontSize(10);
                    pdfDoc.setTextColor(180, 190, 185);
                    var who = "";
                    try { who = String(wt[profileId] || "").trim(); } catch (err) { window.SX.sxErrLog("pdf-photos", err); }
                    pdfDoc.text((who ? who + " \u2014 " : "") + "attached photo " + (added + 1) + " of " + records.length, pageSizeMm / 2, pageSizeMm - margin, { align: "center" });
                    added++;
                } catch (err) { window.SX.sxErrLog("pdf-photo-page", err); }
            }
            return added;
        }
        async function sxDrawMapPdfBlob(svgMarkup, profileId, isSingle = !1, includeNotes = !1, allowedIds = null, photoIndices = null, viewUntil = 0) {
            await window.SX.sxLoadImporters();
            var prep = await apLoadAndPrep(svgMarkup),
                svgEl = prep.svgEl,
                pdfDoc = prep.pdfDoc,
                vbX = prep.vbX,
                vbY = prep.vbY,
                vbW = prep.vbW,
                pageSizeMm = prep.pageSizeMm;
            await apEmbedMetadata(pdfDoc, profileId, allowedIds, isSingle, includeNotes, viewUntil);
            var offscreenHost = document.createElement("div");
            offscreenHost.style.cssText = "position:fixed;left:-99999px;top:0;";
            var svgClone = document.importNode(svgEl, !0);
            offscreenHost.appendChild(svgClone);
            document.body.appendChild(offscreenHost);
            apInlineStyles(svgClone);

            try {
                await pdfDoc.svg(svgClone, {
                    x: 0,
                    y: 0,
                    width: pageSizeMm,
                    height: pageSizeMm
                });
                apDrawLabels(pdfDoc, svgClone, vbX, vbY, vbW);
            } finally {
                document.body.removeChild(offscreenHost);
            }
            var mmScale = pageSizeMm / 3600;
            allowedIds = allowedIds instanceof Set ? allowedIds : new Set(allowedIds || []);
            var qrRes = await apQrImages(profileId, allowedIds, isSingle, includeNotes),
                qrImages = qrRes.images,
                qrOverflow = qrRes.overflowPieces || 0;
            var qrSizeMm = 42, qrTopMm = 148.75, rightQrX = 2780 * mmScale, leftQrX = 100 * mmScale;
            if (1 === qrImages.length) {
                pdfDoc.setFillColor(255, 255, 255);
                pdfDoc.rect(rightQrX - 1.4, 147.35, 44.8, 44.8, "F");
                try {
                    pdfDoc.addImage(qrImages[0], "PNG", rightQrX, qrTopMm, qrSizeMm, qrSizeMm);
                } catch (err) { window.SX.sxErrLog("pdf-image", err); }
            } else if (qrImages.length >= 2) {
                pdfDoc.setFillColor(255, 255, 255);
                pdfDoc.rect(rightQrX - 1.4, 147.35, 44.8, 44.8, "F");
                try {
                    pdfDoc.addImage(qrImages[0], "PNG", rightQrX, qrTopMm, qrSizeMm, qrSizeMm);
                } catch (err) { window.SX.sxErrLog("pdf-image", err); }
                pdfDoc.setFillColor(255, 255, 255);
                pdfDoc.rect(leftQrX - 1.4, 147.35, 44.8, 44.8, "F");
                try {
                    pdfDoc.addImage(qrImages[1], "PNG", leftQrX, qrTopMm, qrSizeMm, qrSizeMm);
                } catch (err) { window.SX.sxErrLog("pdf-image", err); }
            }
            if (qrOverflow > 0) {
                try {
                    pdfDoc.setFont("helvetica", "normal");
                    pdfDoc.setFontSize(8);
                    var noteLines = pdfDoc.splitTextToSize(sxOversizeDocumentNote(qrOverflow), 196).slice(0, 2),
                        noteH = 5.4 + 4.4 * (1 + noteLines.length),
                        noteY = 210 - noteH - 1.5;
                    pdfDoc.setFillColor(255, 255, 255);
                    pdfDoc.rect(3, noteY, 204, noteH, "F");
                    pdfDoc.setTextColor(17, 17, 17);
                    pdfDoc.setFont("helvetica", "bold");
                    pdfDoc.setFontSize(9.5);
                    pdfDoc.text("Too large for document scan codes — none printed", 105, noteY + 5.2, {
                        align: "center"
                    });
                    pdfDoc.setFont("helvetica", "normal");
                    pdfDoc.setFontSize(8);
                    noteLines.forEach(function(line, li) {
                        pdfDoc.text(line, 105, noteY + 9.6 + 4.4 * li, {
                            align: "center"
                        });
                    });
                } catch (err) { window.SX.sxErrLog("pdf-qr-note", err); }
            }
            apHeaderCard(pdfDoc, profileId, allowedIds, isSingle, mmScale);
            var photoPages = await apPhotoPages(pdfDoc, profileId, isSingle, photoIndices, pageSizeMm);
            var outBlob = pdfDoc.output("blob");
            outBlob.sexcapadesPdfPhotoPages = photoPages;
            if (qrOverflow > 0) outBlob.sexcapadesQrOverflowPieces = qrOverflow;
            return outBlob;
        }
        async function sxExportVisibleMapPng(n, i = {}) {
            if (!vt[n] || !sxCanRunProfileAction(n, "capturing this profile", () => sxExportVisibleMapPng(n, i))) return;
            const a = Boolean(i.lowRes), r = a ? "Low-res visible-map PNG" : "Visible-map PNG", o = sxStartExportJob(`Capture ${sxFirstWordText(wt[n])}`, a ? "Building a compact PNG of the topics currently visible on your map…" : "Building a high-resolution PNG of the topics currently visible on your map…", {
                profileId: n
            });
            if (await sxFlushExportProgress(o, 6, "Preparing hypermap", "Opening a clean export canvas…"), o !== vf) return;
            const s = Boolean(i.includeProfileInfo), l = Boolean(i.blind), c = (s && wt[n], 
            sxExportFileNames(s ? wt[n] : "Shared profile")), d = a ? [ {
                scale: 4 / 9,
                compact: !0,
                label: "1600 × 1600"
            }, {
                scale: 1 / 3,
                compact: !0,
                label: "1200 × 1200"
            }, {
                scale: 2 / 9,
                compact: !0,
                label: "800 × 800"
            } ] : [ {
                scale: .8,
                compact: !1,
                label: "2880 × 2880"
            }, {
                scale: 2 / 3,
                compact: !1,
                label: "2400 × 2400"
            }, {
                scale: 4 / 9,
                compact: !0,
                label: "1600 × 1600"
            }, {
                scale: 1 / 3,
                compact: !0,
                label: "1200 × 1200"
            } ];
            let u = null, p = null;
            for (let e = 0; e < d.length; e++) {
                if (o !== vf) return;
                const a = d[e];
                e && (tf.textContent = `The larger render could not finish. Retrying at ${a.label}…`, 
                await sxFlushExportProgress(o, 8, "Retrying at a safer size", `The larger render could not finish. Trying ${a.label} without losing profile data…`));
                try {
                    u = {
                        blob: await sxExportVisibleMap(n, {
                            lowRes: a.compact,
                            outputScale: a.scale,
                            photoIndices: i.photoIndices,
                            includeProfileInfo: s,
                            blind: l,
                            background: i.background || "black",
                            allowedIds: i.allowedIds,
                            progress: (e, t, n) => sxFlushExportProgress(o, e, t, n)
                        }),
                        attempt: a,
                        index: e
                    };
                    break;
                } catch (e) {
                    p = e, console.warn(`Profile PNG attempt ${a.label} failed.`, e), await new Promise(e => t.setTimeout(e, 80));
                }
            }
            if (o === vf) {
                if (u) {
                    const e = !a && u.index > 0, t = a ? c.zoom : e ? c.map.replace(/-full-map\.png$/, "-memory-safe-visible-map.png") : c.map, d = a ? `Compact export of what's currently visible on your map, with matching re-importable data · ${(u.blob.size / 1048576).toFixed(1)} MB.` : e ? `Your browser switched to a memory-safe ${u.attempt.label} export. It still contains only what's currently visible on your map, with matching re-importable data.` : `${u.attempt.label} high-resolution export of what's currently visible on your map, with matching re-importable data embedded.`;
                    return void sxSaveExportPng(u.blob, t, {
                        title: `${r} · ${s ? sxShortNameText(wt[n], !0) : "Shared profile"}`,
                        subtitle: d + (s && sxCountFilledContacts(ut[n]) ? " A vCard is included." : ""),
                        zoomable: !0,
                        ninjaTransfer: !a,
                        preparedJob: o,
                        profileId: n,
                        includeProfileInfo: s,
                        blind: l,
                        allowedIds: new Set(u.blob.sexcapadesNodeIds || i.allowedIds || [])
                    });
                }
                bf = n, Bm.textContent = a ? "Compact PNG unavailable on this device" : "Full hypermap PNG unavailable on this device";
                try {
                    var h = "";
                    if (void 0 !== window.lastExportSvgMarkup && window.lastExportSvgMarkup) {
                        var g = window.lastExportSvgMarkup;
                        window.lastExportSvgMarkup = null, sxDrawMapPdfBlob(g, n, s, l, i.allowedIds, i.photoIndices).then(function(e) {
                            var i = URL.createObjectURL(e), a = document.createElement("a");
                            a.href = i, a.download = sxExportFileNames(s ? wt[n] : "Shared profile").pdf, document.body.appendChild(a), 
                            a.click(), a.remove(), t.setTimeout(function() {
                                URL.revokeObjectURL(i);
                            }, 5e3);
                        }).catch(function(e) {
                            console.warn("PDF fallback failed", e);
                        }), h = " A PDF was downloaded instead.";
                    }
                } catch (e) {
                    console.warn("fallback download failed", e);
                }
                jm.textContent = (a ? "The compact image render could not finish." : "Image renders could not finish.") + (void 0 !== p && p ? " Error: " + String(p.message || p).slice(0, 150) : "") + h, 
                tf.textContent = a ? "A PDF was downloaded instead to protect your ratings." : "A PDF was downloaded instead to protect your ratings. You can also try the Export low-res PNG.", 
                sxFailExportProgress(o, "The PNG could not be completed on this device. Your open profile is unchanged."), 
                e.byId("overlayStatus").textContent = "The image could not be created, but the profile and its JSON export are still available.", 
                console.error("Profile PNG export failed after memory-safe retries.", p);
            }
        }
