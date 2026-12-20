        /* Statistics collection (Jason ruling 2026-12-20: collect the
           lot). Navigation analytics are always on, never gated (see
           02a). This module adds: catalog/build stamps, device class,
           entry view, language, return-visit interval, skin-switch
           path, topic exposure with order/dwell/latency/revisions,
           reason exposure, ghost and join-funnel counters, and
           room-close aggregate counters. Never private words, Veiled
           material, or free text: IDs, counts, buckets only. Survey
           reasons ride the separate opt-out survey (06d3). */
        var sxStats = (function () {
            var shown = {};       // skin|topicId -> record
            var orderCounter = 0;
            var reasonShown = {}; // skin|topic|reason|pole|flank|state -> count
            var skinPath = [];
            var sessionStart = Date.now();
            function build() {
                try { return document.querySelector('meta[name="sexcapades-build"]')?.getAttribute("content") || ""; } catch (e) { return ""; }
            }
            function catalogVersion(skin) { return (skin || sxAnalyticsSkin()) + "@" + (build() || "unknown"); }
            function deviceClass() {
                var w = Math.min(window.innerWidth || 0, window.screen && window.screen.width || 9999);
                var touch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
                if (w && w < 700) return touch ? "phone" : "small";
                if (w && w < 1100) return touch ? "tablet" : "laptop";
                return "desktop";
            }
            function entryView() {
                try {
                    var h = String(location.hash || "").replace(/^#/, "").split(/[/?]/)[0];
                    return h ? h.slice(0, 32) : "hypermap";
                } catch (e) { return "hypermap"; }
            }
            function returnInterval() {
                try {
                    var key = "sx_stats_last_visit";
                    var prev = Number(SexcapadesRuntime.Storage.local.get(key) || 0);
                    SexcapadesRuntime.Storage.local.set(key, String(Date.now()));
                    if (!prev) return "first";
                    var days = (Date.now() - prev) / 86400000;
                    if (days < 1) return "same-day";
                    if (days < 7) return "week";
                    if (days < 30) return "month";
                    return "longer";
                } catch (e) { return "unknown"; }
            }
            var returnBucket = null;
            function stamp(payload) {
                try {
                    if (!payload || typeof payload !== "object") return payload;
                    var skin = payload.skin || sxAnalyticsSkin();
                    if (skinPath[skinPath.length - 1] !== skin) skinPath.push(skin);
                    payload.app_build = payload.app_build || build();
                    payload.catalog_version = payload.catalog_version || catalogVersion(skin);
                    payload.device_class = payload.device_class || deviceClass();
                    payload.entry_view = payload.entry_view || entryView();
                    payload.language = payload.language || String(navigator.language || "").slice(0, 16);
                    if (returnBucket === null) returnBucket = returnInterval();
                    payload.return_interval = payload.return_interval || returnBucket;
                    payload.skin_path = skinPath.slice(-12).join(">");
                    return payload;
                } catch (e) { return payload; }
            }
            function post(payload) {
                try {
                    if (!/^(www\.)?sexcapades\.io$|^([^.]+\.)*capades\\.io$/.test(location.hostname)) return;
                    stamp(payload);
                    payload.uuid = payload.uuid || sxAnonUuid();
                    sxPostCollect(payload).catch(function (e) { window.SX.sxErrLog("stats-collection", e); });
                } catch (e) { window.SX.sxErrLog("stats-collection", e); }
            }
            function topicShown(topicId, skin) {
                if (!topicId) return;
                skin = skin || sxAnalyticsSkin();
                var key = skin + "|" + topicId;
                var now = Date.now();
                Object.keys(shown).forEach(function (k) {
                    var r = shown[k];
                    if (r.visibleSince) { r.dwellMs += now - r.visibleSince; r.visibleSince = 0; }
                });
                if (!shown[key]) {
                    shown[key] = { skin: skin, topic_id: String(topicId), order_index: ++orderCounter,
                        shown_count: 0, rated: 0, revisions: 0, dwellMs: 0,
                        firstShownAt: now, firstRatedAt: 0, visibleSince: now };
                }
                shown[key].shown_count += 1;
                shown[key].visibleSince = now;
            }
            function topicRated(topicId, skin) {
                if (!topicId) return;
                skin = skin || sxAnalyticsSkin();
                var key = skin + "|" + topicId;
                if (!shown[key]) topicShown(topicId, skin);
                var r = shown[key];
                r.revisions += 1;
                if (!r.rated) { r.rated = 1; r.firstRatedAt = Date.now(); }
            }
            function reasonExposure(topicId, reasonId, poleKey, flank, state, skin) {
                if (!topicId || !reasonId) return;
                skin = skin || sxAnalyticsSkin();
                var key = [skin, topicId, reasonId, poleKey || "", flank || "", state || "shown"].join("|");
                reasonShown[key] = (reasonShown[key] || 0) + 1;
            }
            function flush() {
                var now = Date.now();
                var rows = Object.keys(shown).map(function (k) {
                    var r = shown[k];
                    if (r.visibleSince) { r.dwellMs += now - r.visibleSince; r.visibleSince = now; }
                    return { skin: r.skin, topic_id: r.topic_id, order_index: r.order_index,
                        shown_count: r.shown_count, rated: r.rated, revisions: r.revisions,
                        dwell_ms: Math.round(r.dwellMs),
                        latency_ms: r.firstRatedAt ? Math.max(0, r.firstRatedAt - r.firstShownAt) : null };
                });
                if (rows.length) post({ action: "exposure", rows: rows.slice(0, 600) });
                var rrows = Object.keys(reasonShown).map(function (k) {
                    var p = k.split("|");
                    return { skin: p[0], topic_id: p[1], reason_id: p[2], pole_key: p[3],
                        flank: p[4], state: p[5], shown_count: reasonShown[k] };
                });
                if (rrows.length) post({ action: "reason_exposure", rows: rrows.slice(0, 600) });
                reasonShown = {};
            }
            function counter(eventType) {
                try { sxSendEvent(eventType); } catch (e) { window.SX.sxErrLog("stats-counter", e); }
            }
            function hostStats() {
                try { return JSON.parse(SexcapadesRuntime.Storage.local.get("sx_host_stats") || "{}"); }
                catch (e) { return {}; }
            }
            function recordHost(info) {
                try {
                    var h = hostStats();
                    h.rooms = (h.rooms || 0) + 1;
                    h.attendance = (h.attendance || 0) + (Number(info.room_size) || 0);
                    h.duration = (h.duration || 0) + (Number(info.duration_seconds) || 0);
                    h.topics = (h.topics || 0) + (Number(info.topics_focused) || 0);
                    h.agendaSteps = (h.agendaSteps || 0) + (Number(info.agenda_steps) || 0);
                    h.subgroups = (h.subgroups || 0) + (Number(info.subgroups) || 0);
                    h.facilitator = h.facilitator || {}; h.operation = h.operation || {};
                    var f = String(info.facilitator_type || "none"), o = String(info.operation || "exploration");
                    h.facilitator[f] = (h.facilitator[f] || 0) + 1;
                    h.operation[o] = (h.operation[o] || 0) + 1;
                    // Conversational close-out (2026-12-20): aggregate
                    // counters only, host device only, own rooms only.
                    // No names, seat IDs, topic IDs, or content; this
                    // is the aftermath record the audit allowed —
                    // no server store, no named drift, no roster
                    // attendance history.
                    if (info.conversational && typeof info.conversational === "object") {
                        var c = info.conversational;
                        var conv = h.conversational || (h.conversational = { sessions: 0 });
                        conv.sessions += 1;
                        ["topics_focused","agenda_topics_covered","agenda_topics_original",
                         "outside_agenda_focuses","wandering_focuses","host_overrides",
                         "vetoed_count","revisits","identified_seconds_total","floor_turns",
                         "transfers_while_held","comments_typed","comments_dictated",
                         "pace_votes","shared_rating_changes","repair_signals",
                         "agenda_never_focused_count","suggested_never_focused_count",
                         "steelman_offered","steelman_completed",
                         "reasons_discussed_linked","deference_invite_signal",
                         "pause_count","pause_seconds"]
                        .forEach(function (k) {
                            conv[k] = (conv[k] || 0) + Math.max(0, Number(c[k]) || 0);
                        });
                        conv.last_room_seconds = Math.max(0, Number(c.room_seconds) || 0);
                    }
                    SexcapadesRuntime.Storage.local.set("sx_host_stats", JSON.stringify(h));
                    renderHostSummary();
                } catch (e) { window.SX.sxErrLog("host-stats", e); }
            }
            function renderHostSummary() {
                try {
                    var el = document.querySelector("[data-host-stats]");
                    if (!el) return;
                    var h = hostStats();
                    if (!h.rooms) { el.textContent = "No rooms hosted on this device yet."; return; }
                    var mix = function (m) { return Object.keys(m || {}).map(function (k) { return k + " " + m[k]; }).join(", "); };
                    var fuDue = 0;
                    try {
                        var fuRows = JSON.parse(SexcapadesRuntime.Storage.local.get("sx-followup-checkins-v1") || "[]");
                        if (Array.isArray(fuRows)) fuDue = fuRows.filter(function (r) {
                            return r && !r.cancelled && r.consent === true &&
                                (r.due_at || []).some(function (due, i) {
                                    return due <= Date.now() &&
                                        !(r.returns || []).some(function (ret) { return ret.day === r.days[i]; });
                                });
                        }).length;
                    } catch (e) { fuDue = 0; }
                    el.textContent = (fuDue
                        ? "Follow-up check-in due on this device (" + fuDue +
                          ") — open a room as host to record the aggregate return or cancel. No server push sent this; it lives only here. "
                        : "") + h.rooms + " rooms hosted · " + (h.attendance || 0) +
                        " admitted seats total · " + Math.round((h.duration || 0) / 60) +
                        " minutes · " + (h.topics || 0) + " topics focused" +
                        (h.agendaSteps ? " of " + h.agendaSteps + " agenda steps" : "") +
                        (h.subgroups ? " · " + h.subgroups + " subgroups" : "") +
                        " · facilitator: " + mix(h.facilitator) + " · operation: " + mix(h.operation) +
                        (h.conversational && h.conversational.sessions
                            ? " Conversational counters across " + h.conversational.sessions +
                              " rooms: " + (h.conversational.floor_turns || 0) + " speaker-identification turns, " +
                              (h.conversational.shared_rating_changes || 0) + " shared-rating changes, " +
                              (h.conversational.pace_votes || 0) + " pace votes, " +
                              (h.conversational.repair_signals || 0) + " say-that-again signals, agenda covered " +
                              (h.conversational.agenda_topics_covered || 0) + " of " +
                              (h.conversational.agenda_topics_original || 0) + " original topics, " +
                              (h.conversational.steelman_completed || 0) + " steelman restatements of " +
                              (h.conversational.steelman_offered || 0) + " offered."
                            : "") +
                        " Your rooms only, kept on this device; no content, no one else's data.";
                } catch (e) { window.SX.sxErrLog("host-stats", e); }
            }
            function roomClose(info) {
                info = info || {};
                recordHost(info);
                post({ action: "room_close", skin: info.skin || sxAnalyticsSkin(),
                    room_size: Math.max(0, Math.min(500, Number(info.room_size) || 0)),
                    facilitator_type: String(info.facilitator_type || "none").slice(0, 16),
                    operation: String(info.operation || "").slice(0, 16),
                    completion: String(info.completion || "").slice(0, 16),
                    duration_seconds: Math.max(0, Math.round(Number(info.duration_seconds) || ((Date.now() - sessionStart) / 1000))),
                    topics_focused: Math.max(0, Math.min(5000, Number(info.topics_focused) || 0)),
                    conversational: info.conversational && typeof info.conversational === "object"
                        ? info.conversational : null });
            }
            try {
                document.addEventListener("visibilitychange", function () {
                    if (document.visibilityState === "hidden") flush();
                });
                window.addEventListener("pagehide", flush);
                SexcapadesRuntime.TimerManager.setInterval(flush, 120000);
            } catch (e) { window.SX.sxErrLog("stats-collection", e); }
            return { stamp: stamp, topicShown: topicShown, topicRated: topicRated,
                reasonExposure: reasonExposure, counter: counter, roomClose: roomClose,
                flush: flush, catalogVersion: catalogVersion, deviceClass: deviceClass,
                hostStats: hostStats, renderHostSummary: renderHostSummary };
        })();
        window.SX.sxStats = sxStats;
