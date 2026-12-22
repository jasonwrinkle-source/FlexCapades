/* ================================================================
   10h3-sentinel-receipt.js — Session room, seam 4 of the
   sentinel-room split (2026-12-20): own export receipt,
   extracted verbatim from 10h-sentinel-room.js. The bodies below
   are unchanged; room-internal names they used arrive through
   create(deps) from the room module, which destructures the
   returned api back into its own scope. The receipt carries only
   this device's own active-profile ratings on the room topics —
   Veiled/host-only material never enters it. Loaded immediately
   before 10h in the bundle; required directly under Node tests.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var developmentExportText = deps.developmentExportText,
            flankLabels = deps.flankLabels,
            homeMapAddress = deps.homeMapAddress,
            isConsoleOnly = deps.isConsoleOnly,
            ownProfileIdentity = deps.ownProfileIdentity,
            ownRatingRecord = deps.ownRatingRecord,
            roomSkin = deps.roomSkin, status = deps.status,
            topicLabel = deps.topicLabel, ui = deps.ui,
            uniq = deps.uniq;
    /* ---------- own export receipt ----------
       One button on every phone copies a machine block of THIS
       phone's active-profile ratings on the room topics. Flanks stay
       separate (advocacy/receptivity, give/receive on the Sex map),
       pole values are carried as recorded, and an unrated topic or
       flank is absent — never zero, never neutral. If the profile
       modules expose a text receipt export, that is used instead. */
    function receiptNum(v) {
        return Math.round(Number(v) * 100) / 100;
    }
    function receiptBagText(bag) {
        if (!bag || typeof bag !== "object") return "";
        return Object.keys(bag).filter(function (k) {
            return typeof bag[k] === "number" && Number.isFinite(bag[k]);
        }).sort().map(function (k) { return k + "=" + receiptNum(bag[k]); }).join(", ");
    }
    function receiptRatingParts(rating, labels) {
        var first = String(labels[0] || "Advocacy").toLowerCase();
        var second = String(labels[1] || "Receptivity").toLowerCase();
        if (typeof rating === "number" && Number.isFinite(rating)) {
            return ["value: " + receiptNum(rating)];
        }
        if (!rating || typeof rating !== "object") return [];
        var parts = [];
        var flankPairs = [["advocacy", "receptivity"], ["give", "receive"]];
        for (var i = 0; i < flankPairs.length; i++) {
            var aBag = rating[flankPairs[i][0]], bBag = rating[flankPairs[i][1]];
            var aText = receiptBagText(aBag), bText = receiptBagText(bBag);
            if (aText || bText) {
                if (aText) parts.push(flankPairs[i][0] + ": " + aText);
                if (bText) parts.push(flankPairs[i][1] + ": " + bText);
                return parts;
            }
        }
        if (typeof rating.give === "number" || typeof rating.receive === "number") {
            if (typeof rating.give === "number") {
                parts.push("give: " + receiptNum(rating.give) +
                    (typeof rating.giveIntensity === "number" ? ", intensity=" + receiptNum(rating.giveIntensity) : ""));
            }
            if (typeof rating.receive === "number") {
                parts.push("receive: " + receiptNum(rating.receive) +
                    (typeof rating.receiveIntensity === "number" ? ", intensity=" + receiptNum(rating.receiveIntensity) : ""));
            }
            return parts;
        }
        if (typeof rating.a === "number" || typeof rating.b === "number") {
            if (typeof rating.a === "number") parts.push(first + ": " + receiptNum(rating.a));
            if (typeof rating.b === "number") parts.push(second + ": " + receiptNum(rating.b));
            return parts;
        }
        // Legacy flat pole bag: the first flank's placement, as the
        // canonical widget reads it. No second flank is invented.
        var flat = receiptBagText(rating);
        if (flat) parts.push(first + ": " + flat);
        return parts;
    }
    function buildOwnReceipt(opts) {
        opts = opts || {};
        var labels = opts.labels || ["Advocacy", "Receptivity"];
        var lines = ["<<<ROOM_RECEIPT>>>"];
        lines.push("map: " + (opts.skin || "unknown"));
        lines.push("profile: " + (opts.profileName || "Unnamed profile"));
        if (opts.profileId) lines.push("profile_id: " + opts.profileId);
        var rated = 0;
        (opts.topics || []).forEach(function (t) {
            if (!t || !t.id) return;
            var parts = receiptRatingParts(t.rating, labels);
            if (!parts.length) return; // unrated: absent, never neutral
            rated++;
            if (opts.skin === "flexcapades" && /^xfl[0-9]{4}$/.test(t.id))
                lines.push("advisory: " + t.id + " | For Jason’s review only. No settings changed.");
            lines.push("topic: " + t.id + " | " + (t.label || t.id) + " | " + parts.join(" | "));
        });
        /* Sources viewed during the session, agent-readable;
           individual during, whole-group receipt after (Jason,
           2026-12-21). */
        (opts.sources || []).forEach(function (src) {
            if (src && src.reasonId) lines.push("source: " + src.reasonId +
                " | topic: " + (src.topicId || "room") + " | " +
                String(src.citation || "no stored citation").replace(/\n/g, " "));
        });
        (opts.comments || []).forEach(function (c) {
            if (c && c.text) lines.push("comment: " + (c.topicId || "room") +
                " | " + String(c.text).replace(/\n/g, " "));
        });
        lines.push("<<<ROOM_RECEIPT_END>>>");
        return { text: lines.join("\n"), rated: rated };
    }
    function roomTopicList(s) {
        var ids = s && s.agenda && s.agenda.topicIds && s.agenda.topicIds.length
            ? s.agenda.topicIds.slice()
            : (s ? s.questions.map(function (q) { return q.id; }) : []);
        if (s && s.focus && ids.indexOf(s.focus.topicId) < 0) ids.push(s.focus.topicId);
        return uniq(ids).map(function (tid) {
            var q = s.questions.filter(function (x) { return x.id === tid; })[0];
            var skinId = (s.focus && s.focus.topicId === tid && s.focus.skin) || (q && q.skin) || roomSkin(s);
            return { id: tid, skin: skinId,
                label: topicLabel(tid) + (skinId !== roomSkin(s) ? " [" + homeMapAddress(skinId) + "]" : "") };
        });
    }
    function ownReceiptText() {
        var s = ui.session;
        var identity = ownProfileIdentity();
        if (!s || !identity.recording) return null;
        var topics = roomTopicList(s);
        var skin = (s.agenda && s.agenda.skin) || (s.info && s.info.skin) ||
            (window.SX && window.SX.SX_ACTIVE_SKIN) || null;
        // Existing profile export wins when the profile modules
        // expose one that returns receipt text for these topics.
        var exporters = [];
        try {
            if (window.SX && typeof window.SX.sxExportProfileReceipt === "function") {
                exporters.push(function () {
                    return window.SX.sxExportProfileReceipt(identity.pid, topics.map(function (t) { return t.id; }));
                });
            }
            var store = window.FlexcapadesStore;
            if (store && typeof store.exportReceipt === "function") {
                exporters.push(function () {
                    return store.exportReceipt(identity.pid, topics.map(function (t) { return t.id; }));
                });
            }
        } catch (e) { exporters = []; }
        var fallback = function () {
            return buildOwnReceipt({
                skin: skin, profileName: identity.name || s.name,
                profileId: identity.uuid || identity.pid, labels: flankLabels(),
                comments: s.myComments || [], sources: s._viewedSources || [], topics: topics.map(function (t) {
                    return { id: t.id, label: t.label, skin: t.skin, rating: ownRatingRecord(t.id, t.skin) };
                })
            });
        };
        var withExport = function (receipt) {
            var dev = developmentExportText(s);
            if (dev && receipt && receipt.text) {
                receipt = Object.assign({}, receipt,
                    { text: receipt.text + "\n" + dev });
            }
            return receipt;
        };
        if (!exporters.length) return Promise.resolve(withExport(fallback()));
        return Promise.resolve().then(exporters[0]).then(function (text) {
            if (typeof text === "string" && text.trim()) {
                var mine = (s.myComments || []).map(function (c) {
                    return "comment: " + (c.topicId || "room") + " | " + c.text;
                });
                return withExport({ text: mine.length ? text + "\n" + mine.join("\n") : text,
                    rated: null, viaExport: true });
            }
            return withExport(fallback());
        }).catch(function () { return withExport(fallback()); });
    }
    function copyOwnReceipt(card) {
        if (isConsoleOnly(ui.session)) {
            status("Console only — this device has no rating profile or receipt. Rate from your phone, or choose Rate on this device.", true);
            return Promise.resolve(null);
        }
        var identity = ownProfileIdentity();
        if (!identity.recording) {
            status("Not recording — load your own profile first; there is no receipt to export.", true);
            return Promise.resolve(null);
        }
        return ownReceiptText().then(function (receipt) {
            if (!receipt) { status("No room receipt available yet.", true); return null; }
            if (receipt.rated === 0) {
                status("No ratings on the room topics yet for " + (identity.name || "your profile") +
                    " — unrated topics stay absent, so the receipt is empty.", true);
                return receipt;
            }
            return copyTextWithFallback(card, receipt.text, "[data-room-receipt-fallback]",
                "Your room receipt is copied — paste it where it was asked for. It carries only your own ratings on the room topics, flanks separate.",
                "Clipboard copy blocked — your room receipt is shown below; copy it manually.");
        });
    }
    function copyTextWithFallback(card, text, fallbackSelector, doneMsg, blockedMsg) {
        /* Re-render during async connection creation detaches the
           clicked card; the manual-copy box must be the LIVE one. */
        var liveCard = (ui.root && ui.root.isConnected !== false) ? ui.root : card;
        var fallback = liveCard && fallbackSelector ? liveCard.querySelector(fallbackSelector) : null;
        if (!fallback && card && card !== liveCard && fallbackSelector)
            fallback = card.querySelector(fallbackSelector);
        var blocked = function () {
            if (fallback) {
                fallback.value = text;
                fallback.hidden = false;
                if (typeof fallback.select === "function") fallback.select();
            }
            status(blockedMsg, true);
            return { copied: false, text: text };
        };
        if (typeof navigator !== "undefined" && navigator.clipboard &&
            typeof navigator.clipboard.writeText === "function") {
            return navigator.clipboard.writeText(text).then(function () {
                status(doneMsg);
                return { copied: true, text: text };
            }).catch(blocked);
        }
        return Promise.resolve(blocked());
    }
    function ratingSummary(rating, labels) {
        if (rating == null) return "";
        if (typeof rating === "number") return " · " + rating;
        if (typeof rating !== "object") return "";
        if (typeof rating.a === "number" || typeof rating.b === "number" ||
            rating.a === null || rating.b === null) {
            return " · " + labels[0] + " " + (rating.a == null ? "no position" : rating.a) +
                " / " + labels[1] + " " + (rating.b == null ? "no position" : rating.b);
        }
        var parts = [];
        ["give", "receive", "advocacy", "receptivity"].forEach(function (k) {
            var v = rating[k];
            if (typeof v === "number") parts.push(k + " " + v);
            else if (v && typeof v === "object") {
                var inner = Object.keys(v).filter(function (pk) { return typeof v[pk] === "number"; })
                    .map(function (pk) { return pk + " " + v[pk]; }).join(", ");
                if (inner) parts.push(k + " (" + inner + ")");
            }
        });
        return parts.length ? " · " + parts.join(" / ") : " · rated";
    }
        return {
            receiptNum: receiptNum, receiptBagText: receiptBagText,
            receiptRatingParts: receiptRatingParts,
            buildOwnReceipt: buildOwnReceipt,
            roomTopicList: roomTopicList,
            ownReceiptText: ownReceiptText,
            copyOwnReceipt: copyOwnReceipt,
            copyTextWithFallback: copyTextWithFallback,
            ratingSummary: ratingSummary
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_RECEIPT = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_RECEIPT = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
