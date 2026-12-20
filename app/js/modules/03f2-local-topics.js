        /* LLM-proposed topics, Tiers 1+2 (Jason rulings 2026-12-17):
           a facilitator-proposed room topic renders through the
           canonical widget like any map topic; any participant may
           promote it into their own local skin, where it persists
           marked "yours", never confused with canonical. Tier 3
           (filter-up to canonical) is NOT built here.
           Registry: ephemeral room topics live in memory; promoted
           topics persist per skin in localStorage. Ratings record
           against the local topic id in each person's own profile
           through the existing placement path, provenance carried
           on the topic record. */
        window.SX = window.SX || {};
        var sxLocalEphemeral = {}; // id -> record (room topics, this session)
        function sxLocalSkin() {
            return (window.SX && window.SX.SX_ACTIVE_SKIN) || "sexcapades";
        }
        function sxLocalStorageKey(skin) { return "sxLocalTopics:" + (skin || sxLocalSkin()); }
        function sxLocalPromoted(skin) {
            try {
                var raw = window.localStorage && SexcapadesRuntime.Storage.local.get(sxLocalStorageKey(skin));
                var list = raw ? JSON.parse(raw) : [];
                return Array.isArray(list) ? list.filter(function (t) { return t && t.id; }) : [];
            } catch (e) { return []; }
        }
        function sxLocalSavePromoted(list, skin) {
            try {
                if (window.localStorage) SexcapadesRuntime.Storage.local.set(sxLocalStorageKey(skin), JSON.stringify(list));
            } catch (e) { /* storage unavailable: promotion is session-only */ }
        }
        function sxNormalizeLocalTopic(raw) {
            if (!raw || typeof raw !== "object") return null;
            var id = String(raw.id || "").trim();
            if (!/^local:[A-Za-z0-9-]{8,64}$/.test(id)) return null;
            var poles = (Array.isArray(raw.poles) ? raw.poles : []).map(function (p) {
                return { key: String(p && p.key || "").trim().slice(0, 40),
                         label: String(p && p.label || "").replace(/\s+/g, " ").trim().slice(0, 80) };
            }).filter(function (p) { return /^[a-z][a-z0-9_]*$/.test(p.key) && p.label; });
            if (poles.length < 2 || poles.length > 5) return null;
            var question = String(raw.question || "").replace(/\s+/g, " ").trim().slice(0, 240);
            if (!question) return null;
            var research = {};
            if (raw.research && typeof raw.research === "object") {
                Object.keys(raw.research).forEach(function (poleKey) {
                    var entry = raw.research[poleKey] || {};
                    var list = (Array.isArray(entry.reasonList) ? entry.reasonList : [])
                        .filter(function (r) { return r && r.id && r.text; })
                        .map(function (r) { return { id: String(r.id).slice(0, 90),
                            text: String(r.text).replace(/\s+/g, " ").trim().slice(0, 200) }; });
                    if (list.length) research[poleKey] = { reasonList: list };
                });
            }
            return {
                id: id,
                name: String(raw.name || question).replace(/\s+/g, " ").trim().slice(0, 90),
                question: question,
                type: raw.type === "give_receive" ? "give_receive" : null,
                widget: raw.widget ? String(raw.widget).slice(0, 40) : null,
                poles: poles,
                give_label: raw.give_label ? String(raw.give_label).slice(0, 80) : null,
                receive_label: raw.receive_label ? String(raw.receive_label).slice(0, 80) : null,
                research: research,
                local: true,
                provenance: raw.provenance && typeof raw.provenance === "object" ? {
                    source: String(raw.provenance.source || "facilitator-proposed").slice(0, 60),
                    why: String(raw.provenance.why || "").replace(/\s+/g, " ").trim().slice(0, 300),
                    roomCode: raw.provenance.roomCode ? String(raw.provenance.roomCode).slice(0, 20) : null,
                    at: raw.provenance.at || null,
                    promotedAt: raw.provenance.promotedAt || null,
                    lineage: Array.isArray(raw.provenance.lineage)
                        ? raw.provenance.lineage.map(String).slice(0, 6) : []
                } : { source: "facilitator-proposed", why: "", roomCode: null, at: null, promotedAt: null, lineage: [] }
            };
        }
        function sxLocalTopicRecord(id) {
            if (!id) return null;
            if (sxLocalEphemeral[id]) return sxLocalEphemeral[id];
            var found = sxLocalPromoted().filter(function (t) { return t.id === id; })[0];
            return found ? sxNormalizeLocalTopic(found) : null;
        }
        function sxRegisterRoomTopic(raw) {
            var rec = sxNormalizeLocalTopic(raw);
            if (!rec) return null;
            // A promoted copy wins: it is the same topic, kept.
            if (!sxLocalTopicRecord(rec.id)) sxLocalEphemeral[rec.id] = rec;
            return sxLocalTopicRecord(rec.id);
        }
        function sxIsLocalTopic(id) { return !!sxLocalTopicRecord(id); }
        function sxIsPromotedLocalTopic(id) {
            return sxLocalPromoted().some(function (t) { return t.id === id; });
        }
        /* Canonical-host info for a local topic, same shape
           sxCanonicalTopicInfo returns, so mount/seed/write/ghost
           all run the one path. */
        function sxLocalTopicInfo(id) {
            var rec = sxLocalTopicRecord(id);
            if (!rec) return null;
            return {
                id: rec.id,
                label: rec.name,
                question: rec.question,
                poles: rec.poles,
                lineEnds: null,
                single: false,
                stance: true,
                skin: sxLocalSkin(),
                widget: rec.widget,
                type: rec.type,
                local: true,
                promoted: sxIsPromotedLocalTopic(rec.id),
                topic: rec
            };
        }
        function sxLocalTokens(text) {
            var stop = { the: 1, a: 1, an: 1, of: 1, to: 1, or: 1, and: 1, is: 1, in: 1, on: 1, for: 1, you: 1, your: 1, what: 1, how: 1, should: 1, do: 1, does: 1 };
            return String(text || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/)
                .filter(function (w) { return w.length > 2 && !stop[w]; });
        }
        /* Dedup warning at promotion: question-token overlap plus
           pole-label overlap against canonical catalog + own local
           topics. Similarity, not equality; the person rules. */
        function sxLocalDedupCandidates(rec) {
            if (!rec) return [];
            var mine = {};
            sxLocalTokens(rec.question + " " + rec.name).forEach(function (w) { mine[w] = 1; });
            var myPoles = {};
            rec.poles.forEach(function (p) {
                sxLocalTokens(p.label).forEach(function (w) { myPoles[w] = 1; });
            });
            var pool = [];
            ((window.SX && window.SX.SX_SKIN_TOPICS) || []).forEach(function (t) {
                if (t && t.id && t.id !== rec.id) pool.push({ id: t.id, name: t.name || t.id,
                    question: t.question || "", poles: t.poles || [], local: false });
            });
            sxLocalPromoted().forEach(function (t) {
                if (t.id !== rec.id) pool.push({ id: t.id, name: t.name, question: t.question,
                    poles: t.poles || [], local: true });
            });
            var scored = [];
            pool.forEach(function (t) {
                var words = sxLocalTokens((t.question || "") + " " + (t.name || ""));
                var hit = words.filter(function (w) { return mine[w]; }).length;
                var poleHit = 0;
                (t.poles || []).forEach(function (p) {
                    sxLocalTokens(p.label || p.key).forEach(function (w) { if (myPoles[w]) poleHit++; });
                });
                var score = hit + poleHit * 2;
                if (score >= 4) scored.push({ id: t.id, name: t.name, local: !!t.local, score: score });
            });
            return scored.sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
        }
        /* Promote into own local skin. Merge folds starter reasons
           into the existing topic's local reason store only when
           the target is itself local; ratings are NEVER moved or
           reinterpreted — merging into canonical leaves the local
           rating where it is and the person re-rates there. */
        function sxPromoteLocalTopic(id, opts) {
            opts = opts || {};
            var rec = sxLocalTopicRecord(id);
            if (!rec) return { ok: false, error: "unknown-local-topic" };
            if (opts.mergeInto) {
                var target = sxLocalTopicRecord(opts.mergeInto);
                if (target) {
                    var list = sxLocalPromoted();
                    var kept = list.filter(function (t) { return t.id === target.id; })[0] || target;
                    Object.keys(rec.research || {}).forEach(function (poleKey) {
                        kept.research = kept.research || {};
                        var have = {};
                        ((kept.research[poleKey] || {}).reasonList || []).forEach(function (r) { have[r.id] = 1; });
                        var merged = ((kept.research[poleKey] || {}).reasonList || []).slice();
                        (rec.research[poleKey].reasonList || []).forEach(function (r) {
                            if (!have[r.id]) merged.push(r);
                        });
                        kept.research[poleKey] = { reasonList: merged };
                    });
                    kept.provenance = kept.provenance || {};
                    kept.provenance.lineage = (kept.provenance.lineage || []).concat([rec.id]).slice(-6);
                    sxLocalSavePromoted(list.filter(function (t) { return t.id !== kept.id; }).concat([kept]));
                    delete sxLocalEphemeral[rec.id];
                    return { ok: true, mergedInto: kept.id, ratingsMoved: false };
                }
                // Canonical target: reasons cannot fold into the
                // canonical skin from here; discard the local copy,
                // rating stays recorded under the local id.
                delete sxLocalEphemeral[rec.id];
                return { ok: true, mergedInto: opts.mergeInto, ratingsMoved: false, canonical: true };
            }
            var promoted = sxNormalizeLocalTopic(rec);
            promoted.provenance.promotedAt = new Date().toISOString();
            promoted.provenance.lineage = (promoted.provenance.lineage || []).concat([rec.id]).slice(-6);
            var existing = sxLocalPromoted().filter(function (t) { return t.id !== rec.id; });
            existing.push(promoted);
            sxLocalSavePromoted(existing);
            delete sxLocalEphemeral[rec.id];
            return { ok: true, topic: promoted };
        }
        function sxDiscardLocalTopic(id) {
            delete sxLocalEphemeral[id];
            sxLocalSavePromoted(sxLocalPromoted().filter(function (t) { return t.id !== id; }));
            return { ok: true };
        }
        /* Export/share: promoted local topics travel explicitly
           labelled; import is opt-in per topic (see ingest). */
        function sxLocalTopicsForExport(containedIds) {
            return sxLocalPromoted().filter(function (t) {
                return !containedIds || containedIds.has(t.id);
            }).map(function (t) {
                var rec = sxNormalizeLocalTopic(t);
                rec.local = true; rec.yours = true;
                return rec;
            });
        }
        window.SX.sxRegisterRoomTopic = sxRegisterRoomTopic;
        window.SX.sxLocalTopicRecord = sxLocalTopicRecord;
        window.SX.sxLocalTopicInfo = sxLocalTopicInfo;
        window.SX.sxIsLocalTopic = sxIsLocalTopic;
        window.SX.sxIsPromotedLocalTopic = sxIsPromotedLocalTopic;
        window.SX.sxLocalDedupCandidates = sxLocalDedupCandidates;
        window.SX.sxPromoteLocalTopic = sxPromoteLocalTopic;
        window.SX.sxDiscardLocalTopic = sxDiscardLocalTopic;
        window.SX.sxLocalTopicsForExport = sxLocalTopicsForExport;
        window.SX.sxNormalizeLocalTopic = sxNormalizeLocalTopic;
        window.SX.sxLocalPromotedTopics = function () { return sxLocalPromoted(); };
