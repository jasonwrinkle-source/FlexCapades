        // Conversation history (Jason's rulings 2026-12-13, Clawdia
        // continuity reconciliation + history-export amendment):
        // per-person history entries (topic + pole + reasons
        // discussed, source, date) belong to that person's profile;
        // each new person's map starts clean and depth reached with
        // one person never leaks into conversation with another.
        // Own cross-conversation fatigue is a separate topic-level
        // summary: soft pace only with a new person, hard demotion
        // only on repeats with the same person/audience, never
        // exclusion, explicit selection always wins, and the
        // ~six-month fade decays demotion weight, never the entry.
        // Partner keying is local only: an entry lives on the
        // profile of the person it belongs to and names nobody.
        // Private Backup export carries history with all other
        // profile data; Share profile/sync strips it even under
        // opt-in; the fatigue summary (names nobody) may travel.
        // Archetypes/samples are source material, never people:
        // they hold no history and record none.
        const sxConversationHistory = Ve.conversationHistory || (Ve.conversationHistory = Object.create(null));
        const SX_HISTORY_CAP = 500;
        const SX_HISTORY_SOURCES = [ "steward-confirmed", "map-talk", "interview", "manual", "paste-back" ];
        function sxHistoryEligible(pid) {
            return Boolean(pid && pid !== Et && vt[pid] && !sampleProfileFlags[pid] && !ft[pid]);
        }
        function sxHistoryCleanList(value, max) {
            if (!Array.isArray(value)) return [];
            const out = [];
            value.forEach(v => {
                const s = String(v == null ? "" : v).trim().slice(0, 160);
                if (s && !out.includes(s)) out.push(s);
            });
            return out.slice(0, max || 24);
        }
        // Fail-closed normalization: only the ruled fields survive.
        // Any partner/counterpart/name field in an incoming record
        // is dropped, never stored or re-exported.
        function sxNormalizeConversationHistory(raw) {
            const out = { v: 1, entries: [], fatigue: {}, futureQuestions: [], storyBeats: [], structured: [], drift: [] };
            if (!raw || "object" != typeof raw) return out;
            const entries = Array.isArray(raw.entries) ? raw.entries : [];
            entries.forEach(en => {
                if (!en || "object" != typeof en) return;
                const topic = String(en.topic || "").trim().slice(0, 160);
                if (!topic) return;
                const at = Number.isNaN(Date.parse(en.at)) ? null : new Date(en.at).toISOString();
                if (!at) return;
                out.entries.push({
                    topic: topic,
                    poles: sxHistoryCleanList(en.poles),
                    reasons: sxHistoryCleanList(en.reasons),
                    source: SX_HISTORY_SOURCES.includes(en.source) ? en.source : "manual",
                    at: at
                });
            });
            out.entries.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
            if (out.entries.length > SX_HISTORY_CAP) out.entries = out.entries.slice(-SX_HISTORY_CAP);
            // Future questions (2026-12-14): pondering questions
            // from a conversation's close, per person, portable in
            // Backup, stripped on Share like entries.
            (Array.isArray(raw.futureQuestions) ? raw.futureQuestions : []).forEach(q => {
                if (!q || "object" != typeof q) return;
                const topic = String(q.topic || "").trim().slice(0, 160);
                const question = String(q.question || "").trim().slice(0, 500);
                if (!topic || !question) return;
                const at = Number.isNaN(Date.parse(q.at)) ? null : new Date(q.at).toISOString();
                if (!at) return;
                if (!out.futureQuestions.some(x => x.topic === topic && x.question === question)) {
                    out.futureQuestions.push({ topic: topic, question: question, source: SX_HISTORY_SOURCES.includes(q.source) ? q.source : "paste-back", at: at });
                }
            });
            if (out.futureQuestions.length > 100) out.futureQuestions = out.futureQuestions.slice(-100);
            // Story record (Jason, 2026-12-27 01:54): coded beats,
            // not a transcript — beat, fork offered, choice made,
            // reasons that mattered, correction, timestamp/offset.
            // Private per person, linked to profile snapshot/person;
            // continuity, inference audit, and playback read it.
            // Only ruled fields survive; names/transcript dropped.
            (Array.isArray(raw.storyBeats) ? raw.storyBeats : []).forEach(b => {
                if (!b || "object" != typeof b) return;
                const topic = String(b.topic || "").trim().slice(0, 160);
                const beat = String(b.beat || "").replace(/\s+/g, " ").trim().slice(0, 240);
                const at = Number.isNaN(Date.parse(b.at)) ? null : new Date(b.at).toISOString();
                if (!topic || !beat || !at) return;
                const off = Number(b.offsetSec);
                out.storyBeats.push({
                    topic: topic, beat: beat,
                    fork: String(b.fork || "").replace(/\s+/g, " ").trim().slice(0, 240),
                    choice: String(b.choice || "").replace(/\s+/g, " ").trim().slice(0, 240),
                    reasons: sxHistoryCleanList(b.reasons),
                    correction: String(b.correction || "").replace(/\s+/g, " ").trim().slice(0, 300),
                    purpose: ["explore","fulfill","discussion"].includes(b.purpose) ? b.purpose : "explore",
                    skin: String(b.skin || "").trim().slice(0, 80),
                    snapshotId: String(b.snapshotId || "").trim().slice(0, 80),
                    personId: String(b.personId || "").trim().slice(0, 80),
                    offsetSec: Number.isFinite(off) && off >= 0 ? Math.min(86400, Math.round(off)) : null,
                    at: at
                });
            });
            out.storyBeats.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
            if (out.storyBeats.length > 300) out.storyBeats = out.storyBeats.slice(-300);
            // Structured conversation record (Jason, 2026-12-27):
            // commitments, corrections, questions, forks coded in
            // MCP schema, not prompt prose. Private per person;
            // exportable close-out; aggregate comparison counts
            // kinds/topics only, never text or names.
            (Array.isArray(raw.structured) ? raw.structured : []).forEach(r => {
                if (!r || "object" != typeof r) return;
                const kind = String(r.kind || "").toLowerCase();
                const text = String(r.text || "").replace(/\s+/g, " ").trim().slice(0, 300);
                const at = Number.isNaN(Date.parse(r.at)) ? null : new Date(r.at).toISOString();
                if (!["commitment","correction","question","fork"].includes(kind) || !text || !at) return;
                const off = Number(r.offsetSec);
                out.structured.push({
                    kind: kind, text: text,
                    topic: String(r.topic || "").trim().slice(0, 160),
                    choice: String(r.choice || "").replace(/\s+/g, " ").trim().slice(0, 240),
                    reason: String(r.reason || "").replace(/\s+/g, " ").trim().slice(0, 240),
                    status: ["open","done","parked","answered"].includes(r.status) ? r.status : "open",
                    due: r.due && !Number.isNaN(Date.parse(r.due)) ? new Date(r.due).toISOString() : null,
                    skin: String(r.skin || "").trim().slice(0, 80),
                    offsetSec: Number.isFinite(off) && off >= 0 ? Math.min(86400, Math.round(off)) : null,
                    at: at
                });
            });
            out.structured.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
            if (out.structured.length > 300) out.structured = out.structured.slice(-300);
            // Drift (Jason, 2026-12-27): dated position snapshots
            // per topic, so a returning topic shows then beside
            // now and the hypermap time slider can draw ghost
            // trails. Private per person, backup-only, share-
            // stripped with history; only ruled numeric fields
            // survive, a missing flank stays missing (never
            // neutral, never inferred).
            (Array.isArray(raw.drift) ? raw.drift : []).forEach(d => {
                if (!d || "object" != typeof d) return;
                const topic = String(d.topic || "").trim().slice(0, 160);
                const at = Number.isNaN(Date.parse(d.at)) ? null : new Date(d.at).toISOString();
                if (!topic || !at) return;
                const src = d.values && "object" == typeof d.values ? d.values : {};
                const values = {};
                ["give","receive","advocacy","receptivity"].forEach(k => {
                    const v = Number(src[k]);
                    values[k] = src[k] != null && Number.isFinite(v) ? Math.max(-400, Math.min(400, Math.round(v))) : null;
                });
                if (!Object.values(values).some(v => v != null)) return;
                out.drift.push({ topic: topic, skin: String(d.skin || "").trim().slice(0, 80), values: values, at: at });
            });
            out.drift.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
            if (out.drift.length > 2000) out.drift = out.drift.slice(-2000);
            const fatigue = raw.fatigue && "object" == typeof raw.fatigue ? raw.fatigue : {};
            Object.keys(fatigue).forEach(topic => {
                const f = fatigue[topic];
                if (!f || "object" != typeof f) return;
                const n = Math.max(0, Math.min(9999, Math.floor(Number(f.n) || 0)));
                const last = Number.isNaN(Date.parse(f.last)) ? null : new Date(f.last).toISOString();
                if (n > 0 && last) out.fatigue[String(topic).slice(0, 160)] = { n: n, last: last };
            });
            // Fatigue is derived from entries when entries exist, so
            // the summary can never disagree with the record; a
            // fatigue-only import (shared profile) keeps its summary.
            if (out.entries.length) {
                const derived = {};
                out.entries.forEach(en => {
                    const d = derived[en.topic] || (derived[en.topic] = { n: 0, last: en.at });
                    d.n += 1;
                    if (en.at > d.last) d.last = en.at;
                });
                Object.keys(out.fatigue).forEach(topic => {
                    if (!derived[topic]) derived[topic] = out.fatigue[topic];
                });
                out.fatigue = derived;
            }
            return out;
        }
        function sxHistoryRecord(pid) {
            if (!pid) return { v: 1, entries: [], fatigue: {}, futureQuestions: [], storyBeats: [], structured: [], drift: [] };
            const rec = sxConversationHistory[pid];
            if (!rec || !Array.isArray(rec.entries) || !rec.fatigue || "object" != typeof rec.fatigue) {
                sxConversationHistory[pid] = sxNormalizeConversationHistory(rec);
            }
            return sxConversationHistory[pid];
        }
        // Record one explored topic for this person. Generated
        // mentions never call this: only confirmed/answered/manual
        // events do (design: generated-vs-explored). Same topic +
        // source on the same day merges poles/reasons instead of
        // duplicating, so confirming a rating and its reasons in
        // one sitting is one entry.
        function sxRecordConversationHistory(pid, entry) {
            if (!sxHistoryEligible(pid) || !entry || !entry.topic) return false;
            const rec = sxHistoryRecord(pid);
            const at = entry.at && !Number.isNaN(Date.parse(entry.at)) ? new Date(entry.at).toISOString() : new Date().toISOString();
            const source = SX_HISTORY_SOURCES.includes(entry.source) ? entry.source : "manual";
            const topic = String(entry.topic).trim().slice(0, 160);
            if (!topic) return false;
            const day = at.slice(0, 10);
            let existing = rec.entries.find(en => en.topic === topic && en.source === source && en.at.slice(0, 10) === day);
            if (!existing) {
                existing = { topic: topic, poles: [], reasons: [], source: source, at: at };
                rec.entries.push(existing);
                const f = rec.fatigue[topic] || (rec.fatigue[topic] = { n: 0, last: at });
                f.n += 1;
                if (at > f.last) f.last = at;
            }
            existing.poles = sxHistoryCleanList([ ...existing.poles, ...sxHistoryCleanList(entry.poles) ]);
            existing.reasons = sxHistoryCleanList([ ...existing.reasons, ...sxHistoryCleanList(entry.reasons) ]);
            if (rec.entries.length > SX_HISTORY_CAP) rec.entries = rec.entries.slice(-SX_HISTORY_CAP);
            try { sxTouchProfile(pid); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("02j2-conversation-history.js:130", _); }
            return true;
        }
        function sxRecordFutureQuestion(pid, entry) {
            if (!sxHistoryEligible(pid) || !entry || !entry.topic || !entry.question) return false;
            const rec = sxHistoryRecord(pid);
            if (!Array.isArray(rec.futureQuestions)) rec.futureQuestions = [];
            const topic = String(entry.topic).trim().slice(0, 160);
            const question = String(entry.question).trim().slice(0, 500);
            if (!topic || !question) return false;
            if (rec.futureQuestions.some(q => q.topic === topic && q.question === question)) return true;
            rec.futureQuestions.push({ topic: topic, question: question, source: SX_HISTORY_SOURCES.includes(entry.source) ? entry.source : "paste-back", at: new Date().toISOString() });
            if (rec.futureQuestions.length > 100) rec.futureQuestions = rec.futureQuestions.slice(-100);
            try { sxTouchProfile(pid); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("02j2-conversation-history.js:143", _); }
            return true;
        }
        function sxRecordStoryBeat(pid, beat) {
            if (!sxHistoryEligible(pid) || !beat || !beat.topic || !beat.beat) return false;
            const rec = sxHistoryRecord(pid);
            if (!Array.isArray(rec.storyBeats)) rec.storyBeats = [];
            const norm = sxNormalizeConversationHistory({ storyBeats: [Object.assign({}, beat, { at: beat.at || new Date().toISOString() })] }).storyBeats[0];
            if (!norm) return false;
            if (rec.storyBeats.some(b => b.topic === norm.topic && b.beat === norm.beat && b.at.slice(0,10) === norm.at.slice(0,10))) return true;
            rec.storyBeats.push(norm);
            if (rec.storyBeats.length > 300) rec.storyBeats = rec.storyBeats.slice(-300);
            try { sxTouchProfile(pid); } catch (_) { /* profile touch best-effort in standalone tests */ }
            return true;
        }
        function sxRecordStructured(pid, entry) {
            if (!sxHistoryEligible(pid) || !entry || !entry.kind || !entry.text) return false;
            const rec = sxHistoryRecord(pid);
            if (!Array.isArray(rec.structured)) rec.structured = [];
            const norm = sxNormalizeConversationHistory({ structured: [Object.assign({}, entry, { at: entry.at || new Date().toISOString() })] }).structured[0];
            if (!norm) return false;
            if (rec.structured.some(r => r.kind === norm.kind && r.text === norm.text && r.at.slice(0,10) === norm.at.slice(0,10))) return true;
            rec.structured.push(norm);
            if (rec.structured.length > 300) rec.structured = rec.structured.slice(-300);
            try { sxTouchProfile(pid); } catch (_) { /* profile touch best-effort in standalone tests */ }
            return true;
        }
        // Record today's position on a topic. Same topic + same
        // day replaces (a sitting is one position, however many
        // puck moves); a new day appends, which is what makes
        // drift visible when the topic returns.
        function sxRecordDrift(pid, topic, values, skin) {
            if (!sxHistoryEligible(pid) || !topic || !values) return false;
            const rec = sxHistoryRecord(pid);
            if (!Array.isArray(rec.drift)) rec.drift = [];
            const norm = sxNormalizeConversationHistory({ drift: [{ topic: topic, skin: skin || "", values: values, at: new Date().toISOString() }] }).drift[0];
            if (!norm) return false;
            const day = norm.at.slice(0, 10);
            const idx = rec.drift.findIndex(d => d.topic === norm.topic && d.at.slice(0, 10) === day);
            if (idx >= 0) rec.drift[idx] = norm; else rec.drift.push(norm);
            if (rec.drift.length > 2000) rec.drift = rec.drift.slice(-2000);
            try { sxTouchProfile(pid); } catch (_) { /* profile touch best-effort in standalone tests */ }
            return true;
        }
        function sxDriftFor(pid, topic) {
            const rec = pid && sxConversationHistory[pid];
            return rec && Array.isArray(rec.drift) ? rec.drift.filter(d => d.topic === topic) : [];
        }
        // Then-vs-now: the latest snapshot from an earlier day
        // whose values differ from now, or null. Same values =
        // no drift to show; silence, not a fake move.
        function sxDriftThen(pid, topic, nowValues) {
            const rows = sxDriftFor(pid, topic);
            const today = new Date().toISOString().slice(0, 10);
            for (let i = rows.length - 1; i >= 0; i--) {
                if (rows[i].at.slice(0, 10) === today) continue;
                const differs = ["give","receive","advocacy","receptivity"].some(k =>
                    (rows[i].values[k] == null) !== (!nowValues || nowValues[k] == null) ||
                    (rows[i].values[k] != null && nowValues && rows[i].values[k] !== nowValues[k]));
                if (differs) return rows[i];
            }
            return null;
        }
        function sxDriftDates(pid) {
            const rec = pid && sxConversationHistory[pid];
            const days = new Set(((rec && rec.drift) || []).map(d => d.at.slice(0, 10)));
            return Array.from(days).sort();
        }
        // Exportable close-out block: own record in full.
        function sxStructuredExport(pid) {
            const rec = pid && sxConversationHistory[pid];
            const rows = rec && Array.isArray(rec.structured) ? rec.structured : [];
            if (!rows.length) return "";
            return rows.map(r => [r.kind, r.topic || "-", r.text,
                r.choice ? "choice: " + r.choice : "",
                r.reason ? "reason: " + r.reason : "",
                r.due ? "due: " + r.due.slice(0,10) : "",
                r.status, r.at.slice(0,10)].filter(Boolean).join(" | ")).join("\n");
        }

        // Commitment export (Jason, 2026-12-27): dated
        // commitments integrate with task/calendar programs
        // like the .ics meeting export; the person chooses the
        // destination by choosing the format. Nothing is sent
        // anywhere -- export is a file they import where they
        // like. Undated commitments stay in the record (and in
        // checklist/CSV/JSON); only dated ones enter .ics.
        function sxCommitmentRows(rows) {
            return (Array.isArray(rows) ? rows : []).filter(r =>
                r && r.kind === "commitment" && r.status !== "done" && r.text);
        }
        function sxCommitmentExportText(rows, format) {
            const list = sxCommitmentRows(rows);
            const escIcs = s => String(s || "").replace(/\\/g, "\\\\")
                .replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
            const stamp = d => new Date(d).toISOString()
                .replace(/[-:]/g, "").split(".")[0] + "Z";
            if (format === "ics") {
                const dated = list.filter(r => r.due && !Number.isNaN(Date.parse(r.due)));
                if (!dated.length) return "";
                const lines = ["BEGIN:VCALENDAR", "VERSION:2.0",
                    "PRODID:-//FlexCapades//Commitments//EN"];
                dated.forEach((r, i) => {
                    lines.push("BEGIN:VTODO",
                        "UID:commitment-" + (r.at || i) + "-" + i + "@capades.io",
                        "DTSTAMP:" + stamp(new Date()),
                        "SUMMARY:" + escIcs(r.text),
                        "DUE:" + stamp(r.due),
                        "STATUS:NEEDS-ACTION");
                    if (r.topic || r.reason) lines.push("DESCRIPTION:" +
                        escIcs([r.topic, r.reason].filter(Boolean).join(" — ")));
                    lines.push("END:VTODO");
                });
                lines.push("END:VCALENDAR");
                return lines.join("\r\n");
            }
            if (format === "todoist") {
                const q = s => '"' + String(s || "").replace(/"/g, '""') + '"';
                const rowsCsv = [["TYPE","CONTENT","DESCRIPTION","PRIORITY","INDENT","AUTHOR","RESPONSIBLE","DATE","DATE_LANG","TIMEZONE"]];
                list.forEach(r => rowsCsv.push(["task", r.text,
                    [r.topic, r.reason].filter(Boolean).join(" — "), "4", "1", "", "",
                    r.due ? r.due.slice(0, 10) : "", "en", ""]));
                return rowsCsv.map(r => r.map(q).join(",")).join("\n");
            }
            if (format === "json") return JSON.stringify(list.map(r => ({
                text: r.text, due: r.due || null, topic: r.topic || "",
                reason: r.reason || "", status: r.status, at: r.at })), null, 2);
            // markdown checklist, the universal paste
            return list.map(r => "- [ ] " + r.text +
                (r.due ? " (due " + r.due.slice(0, 10) + ")" : "") +
                (r.topic ? " — " + r.topic : "")).join("\n");
        }
        function sxCommitmentExport(pid, format) {
            const rec = pid && sxConversationHistory[pid];
            return sxCommitmentExportText(rec && rec.structured, format);
        }
        // Comparable aggregate: counts by kind/topic only.
        function sxStructuredAggregate(pids) {
            const byKind = {}, byTopic = {};
            (pids || []).forEach(pid => {
                const rec = sxConversationHistory[pid];
                ((rec && rec.structured) || []).forEach(r => {
                    byKind[r.kind] = (byKind[r.kind] || 0) + 1;
                    if (r.topic) byTopic[r.topic] = (byTopic[r.topic] || 0) + 1;
                });
            });
            return { byKind: byKind, byTopic: byTopic };
        }
        // Invitations with carried threads (Jason, 2026-12-27):
        // an invite may bring the open question, commitment, or
        // parked topic that gives someone a reason to return.
        // Consent is explicit and per-invite: without it the
        // invite is the bare link and nothing of the record
        // travels. Corrections and forks never ride an invite;
        // done/answered threads are closed, not carried.
        function sxCarriedThreads(pid, limit) {
            const rec = pid && sxConversationHistory[pid];
            const rows = rec && Array.isArray(rec.structured) ? rec.structured : [];
            const cap = Math.max(1, Math.min(5, Math.floor(Number(limit) || 3)));
            return rows.filter(r =>
                (r.status === "parked" && (r.kind === "question" || r.kind === "commitment")) ||
                (r.status === "open" && (r.kind === "question" || r.kind === "commitment"))
            ).slice(-cap).map(r => ({
                kind: r.kind, text: r.text, topic: r.topic || "",
                status: r.status, at: r.at
            }));
        }
        function sxInviteWithThreads(link, pid, consent) {
            const base = String(link || "").trim();
            if (!base) return "";
            if (consent !== true) return base;
            const threads = sxCarriedThreads(pid, 3);
            if (!threads.length) return base;
            const label = { question: "Open question", commitment: "Commitment" };
            const lines = threads.map(r =>
                "- " + (r.status === "parked" ? "Parked" : label[r.kind]) +
                (r.topic ? " (" + r.topic + ")" : "") + ": " + r.text);
            return base + "\n\nCarried from last time — pick up where we left off, or not:\n" +
                lines.join("\n");
        }
        // Playback: timestamped beats in order for podcast replay.
        function sxStoryPlayback(pid) {
            const rec = pid && sxConversationHistory[pid];
            return rec && Array.isArray(rec.storyBeats) ? rec.storyBeats.slice() : [];
        }
        function sxClearFutureQuestion(pid, topic, question) {
            const rec = pid && sxConversationHistory[pid];
            if (!rec || !Array.isArray(rec.futureQuestions)) return false;
            rec.futureQuestions = rec.futureQuestions.filter(q => !(q.topic === topic && q.question === question));
            try { sxTouchProfile(pid); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("02j2-conversation-history.js:150", _); }
            return true;
        }
        function sxClearConversationHistory(pid, topic) {
            if (!pid || !sxConversationHistory[pid]) return false;
            if (topic) {
                const rec = sxConversationHistory[pid];
                rec.entries = rec.entries.filter(en => en.topic !== topic);
                delete rec.fatigue[topic];
            } else {
                sxConversationHistory[pid] = { v: 1, entries: [], fatigue: {}, futureQuestions: [], storyBeats: [], structured: [], drift: [] };
            }
            try { sxTouchProfile(pid); } catch (_) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("02j2-conversation-history.js:162", _); }
            return true;
        }
        // Demotion weight in [0,1]: count saturates, age fades with
        // a ~90-day half-life so by ~six months the push is small
        // (people grow before revisit) while the entry remains.
        function sxHistoryDecay(last, now) {
            const t = Date.parse(last);
            if (Number.isNaN(t)) return 0;
            const ageDays = Math.max(0, ((now || Date.now()) - t) / 86400000);
            return Math.pow(0.5, ageDays / 90);
        }
        function sxFatigueWeight(pid, topic, now) {
            const rec = pid && sxConversationHistory[pid];
            const f = rec && rec.fatigue && rec.fatigue[topic];
            if (!f) return 0;
            return Math.min(1, f.n / 3) * sxHistoryDecay(f.last, now);
        }
        function sxHistoryHasEntry(pid, topic) {
            const rec = pid && sxConversationHistory[pid];
            return Boolean(rec && Array.isArray(rec.entries) && rec.entries.some(en => en.topic === topic));
        }
        // Plan-layer demotion for one topic across the encounter's
        // participants. Hard only when the topic is in every
        // participant's own history (the same people/audience have
        // covered it together — both sides marked), or a solo
        // repeat. When only some participants carry it, that is
        // own cross-conversation fatigue meeting a new person:
        // soft pace only, never suppressing the skeleton and never
        // importing the depth. Returns a score multiplier in
        // (0,1]; never exclusion.
        function sxHistoryDemotion(ids, topic, now) {
            const list = (ids || []).filter(id => sxHistoryEligible(id));
            if (!list.length || !topic) return 1;
            const weights = list.map(id => sxFatigueWeight(id, topic, now));
            const maxW = Math.max(...weights);
            if (maxW <= 0) return 1;
            const allCovered = list.every(id => sxHistoryHasEntry(id, topic));
            if (allCovered) return 1 - 0.65 * Math.min(...weights.map(w => Math.max(w, 0.34)));
            return 1 - 0.2 * maxW;
        }
        // Serializer attach, mirroring sxActualAttach. mode
        // "backup"/"local-backup": full history + fatigue.
        // mode "share": fatigue summary only, entries stripped —
        // even under opt-in, even Veiled-but-present. Veil: on a
        // share, fatigue for Veiled topics is stripped too
        // (fail-closed egress); backup keeps everything.
        function sxHistoryAttach(payload, pid, options) {
            if (!payload || !sxHistoryEligible(pid)) return payload;
            const rec = sxNormalizeConversationHistory(sxConversationHistory[pid]);
            const mode = options && options.mode;
            if (mode === "backup" || mode === "local-backup") {
                if (rec.entries.length || Object.keys(rec.fatigue).length || (rec.futureQuestions || []).length || (rec.storyBeats || []).length || (rec.structured || []).length || (rec.drift || []).length) payload.conversationHistory = rec;
                return payload;
            }
            const allowed = options && options.allowedIds instanceof Set ? options.allowedIds : null;
            const passesVeil = options && typeof options.passesVeil === "function" ? options.passesVeil : null;
            const fatigue = {};
            Object.keys(rec.fatigue).forEach(topic => {
                if (allowed && !allowed.has(topic)) return;
                if (passesVeil && !passesVeil(topic)) return;
                if (!passesVeil && typeof sxTopicPassesVeil === "function" && !sxTopicPassesVeil(topic, pid)) return;
                fatigue[topic] = rec.fatigue[topic];
            });
            if (Object.keys(fatigue).length) payload.conversationFatigue = { v: 1, topics: fatigue };
            delete payload.conversationHistory;
            return payload;
        }
        // Import restore. Reveal/blind and sample/archetype imports
        // never receive history (fail-closed); a shared profile's
        // fatigue summary restores as fatigue only, entries empty,
        // so export-after-import cannot re-export what was never
        // shared. Merge never rewinds: entries union, fatigue
        // max-count/latest-date per topic.
        function sxHistoryRestore(pid, payload, reveal) {
            if (!pid || reveal || !payload || "object" != typeof payload) return false;
            if (payload.sampleProfile || payload.archetype || sampleProfileFlags[pid]) return false;
            const incoming = payload.conversationHistory
                ? sxNormalizeConversationHistory(payload.conversationHistory)
                : payload.conversationFatigue
                    ? sxNormalizeConversationHistory({ entries: [], fatigue: payload.conversationFatigue.topics || {} })
                    : null;
            if (!incoming) return false;
            const current = sxNormalizeConversationHistory(sxConversationHistory[pid]);
            const seen = new Set(current.entries.map(en => [ en.topic, en.source, en.at ].join("|")));
            incoming.entries.forEach(en => {
                const key = [ en.topic, en.source, en.at ].join("|");
                if (!seen.has(key)) { current.entries.push(en); seen.add(key); }
            });
            current.entries.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
            if (current.entries.length > SX_HISTORY_CAP) current.entries = current.entries.slice(-SX_HISTORY_CAP);
            const merged = sxNormalizeConversationHistory(current);
            Object.keys(incoming.fatigue).forEach(topic => {
                const inc = incoming.fatigue[topic], cur = merged.fatigue[topic];
                if (!cur || inc.n > cur.n || (inc.n === cur.n && inc.last > cur.last)) merged.fatigue[topic] = inc;
            });
            const fqSeen = new Set((merged.futureQuestions || []).map(q => q.topic + "|" + q.question));
            (incoming.futureQuestions || []).forEach(q => {
                const key = q.topic + "|" + q.question;
                if (!fqSeen.has(key)) { (merged.futureQuestions || (merged.futureQuestions = [])).push(q); fqSeen.add(key); }
            });
            const beatSeen = new Set((merged.storyBeats || []).map(b => b.topic + "|" + b.beat + "|" + b.at));
            (incoming.storyBeats || []).forEach(b => {
                const key = b.topic + "|" + b.beat + "|" + b.at;
                if (!beatSeen.has(key)) { (merged.storyBeats || (merged.storyBeats = [])).push(b); beatSeen.add(key); }
            });
            if ((merged.storyBeats || []).length > 300) merged.storyBeats = merged.storyBeats.slice(-300);
            const structSeen = new Set((merged.structured || []).map(r => r.kind + "|" + r.text + "|" + r.at));
            (incoming.structured || []).forEach(r => {
                const key = r.kind + "|" + r.text + "|" + r.at;
                if (!structSeen.has(key)) { (merged.structured || (merged.structured = [])).push(r); structSeen.add(key); }
            });
            if ((merged.structured || []).length > 300) merged.structured = merged.structured.slice(-300);
            const driftSeen = new Set((merged.drift || []).map(d => d.topic + "|" + d.at));
            (incoming.drift || []).forEach(d => {
                const key = d.topic + "|" + d.at;
                if (!driftSeen.has(key)) { (merged.drift || (merged.drift = [])).push(d); driftSeen.add(key); }
            });
            if ((merged.drift || []).length > 2000) merged.drift = merged.drift.slice(-2000);
            sxConversationHistory[pid] = merged;
            return true;
        }
        if (typeof window !== "undefined") {
            window.SX = window.SX || {};
            window.SX.sxRecordConversationHistory = sxRecordConversationHistory;
            window.SX.sxRecordFutureQuestion = sxRecordFutureQuestion;
            window.SX.sxRecordStoryBeat = sxRecordStoryBeat;
            window.SX.sxStoryPlayback = sxStoryPlayback;
            window.SX.sxRecordStructured = sxRecordStructured;
            window.SX.sxStructuredExport = sxStructuredExport;
            window.SX.sxStructuredAggregate = sxStructuredAggregate;
            window.SX.sxCommitmentExport = sxCommitmentExport;
            window.SX.sxCommitmentExportText = sxCommitmentExportText;
            window.SX.sxCarriedThreads = sxCarriedThreads;
            window.SX.sxInviteWithThreads = sxInviteWithThreads;
            window.SX.sxRecordDrift = sxRecordDrift;
            window.SX.sxDriftFor = sxDriftFor;
            window.SX.sxDriftThen = sxDriftThen;
            window.SX.sxDriftDates = sxDriftDates;
            window.SX.sxClearFutureQuestion = sxClearFutureQuestion;
            window.SX.sxClearConversationHistory = sxClearConversationHistory;
            window.SX.sxHistoryDemotion = sxHistoryDemotion;
            window.SX.sxFatigueWeight = sxFatigueWeight;
            window.SX.sxNormalizeConversationHistory = sxNormalizeConversationHistory;
            window.__sxConversationHistory = sxConversationHistory;
        }
