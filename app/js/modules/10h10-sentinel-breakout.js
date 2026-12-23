/* ================================================================
   10h10-sentinel-breakout.js — Session room, Phase 3 seam 3
   (Jason, 2026-12-21): breakout subgroup planning: normalize, staged group plans, balanced/strategy splits, aggregate text,
   extracted verbatim from 10h-sentinel-room.js. Loaded before
   10h in the bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var cloneJson = deps.cloneJson;
        var uniq = deps.uniq;
        var sxLocalStore = deps.sxLocalStore;
        var normalizeShareConsent = deps.normalizeShareConsent;
        var shareScopeAllows = deps.shareScopeAllows;
        var buildGroupOverlay = deps.buildGroupOverlay;
        var flankLabels = deps.flankLabels;
        var flattenRatingLeaves = deps.flattenRatingLeaves;
        var ratingSurface = deps.ratingSurface;

        /* ---------- breakout subgroups (Jason, 2026-12-18) ----------
           A large room splits into subgroups of about ten, each with
           its own local voice LLM, then reconvenes. Subgroups live
           inside the same sealed room: assignment is host-broadcast
           state, each subgroup's facilitator seat holds that group's
           chat-AI connection/prompt, and focus/floor/comments/ghost
           are scoped to the group. Ratings pool only through the
           existing group-shared opt-in — private, host-only and
           Veiled ratings never enter a subgroup prompt, the pooled
           overlay, or the reconvene summary. Host-only consent was
           given to the room host alone and is never retargeted at a
           subgroup facilitator. */
        var BREAKOUT_DEFAULT_SIZE = 10;
        function normalizeBreakout(raw) {
            if (!raw || typeof raw !== "object") return null;
            var phase = raw.phase === "reconvene" ? "reconvene" : "breakout";
            var groups = (Array.isArray(raw.groups) ? raw.groups : []).map(function (g, i) {
                g = g && typeof g === "object" ? g : {};
                var memberIds = uniq((Array.isArray(g.memberIds) ? g.memberIds : [])
                    .map(function (id) { return String(id || "").slice(0, 80); })
                    .filter(Boolean)).slice(0, 200);
                if (!memberIds.length) return null;
                var facilitatorId = String(g.facilitatorId || "").slice(0, 80);
                if (memberIds.indexOf(facilitatorId) < 0) facilitatorId = memberIds[0];
                return {
                    id: /^[A-Za-z0-9_.:-]{1,64}$/.test(String(g.id || ""))
                        ? String(g.id) : "group-" + (i + 1),
                    label: String(g.label || ("Group " + (i + 1))).slice(0, 40),
                    facilitatorId: facilitatorId,
                    memberIds: memberIds
                };
            }).filter(Boolean).slice(0, 50);
            if (!groups.length) return null;
            // A seat belongs to exactly one subgroup; first claim wins.
            var seen = {};
            groups.forEach(function (g) {
                g.memberIds = g.memberIds.filter(function (id) {
                    if (seen[id]) return false;
                    seen[id] = true; return true;
                });
                if (g.memberIds.indexOf(g.facilitatorId) < 0) {
                    g.facilitatorId = g.memberIds[0] || null;
                }
            });
            groups = groups.filter(function (g) { return g.memberIds.length; });
            if (!groups.length) return null;
            var size = Math.floor(Number(raw.size));
            return {
                phase: phase,
                seq: Math.max(0, Math.floor(Number(raw.seq) || 0)),
                size: Number.isFinite(size) && size >= 2 ? Math.min(50, size)
                    : BREAKOUT_DEFAULT_SIZE,
                groups: groups,
                splitPrimary: raw.splitPrimary === "age" ? "age" : "viewpoint",
                viewpointMix: ["complementary","same","mixed"].indexOf(raw.viewpointMix)>=0 ? raw.viewpointMix : "mixed",
                startedAt: raw.startedAt || null,
                reconvenedAt: raw.reconvenedAt || null
            };
        }
        function breakoutActive(s) {
            return !!(s && s.breakout && s.breakout.phase === "breakout");
        }
        function breakoutGroupFor(s, memberId) {
            if (!s || !s.breakout || !memberId) return null;
            return (s.breakout.groups || []).filter(function (g) {
                return g.memberIds.indexOf(memberId) >= 0;
            })[0] || null;
        }
        function ownBreakoutGroup(s) {
            return s ? breakoutGroupFor(s, s.me) : null;
        }
        function isBreakoutFacilitator(s, memberId) {
            var g = breakoutGroupFor(s, memberId || (s && s.me));
            return !!(breakoutActive(s) && g &&
                g.facilitatorId === (memberId || s.me));
        }
        function breakoutAgeBand(member, consent) {
            // Age grouping uses only age the person actually
            // shared for that detail field. Unshared, private,
            // partial-scope and Veiled seats are unknown here —
            // still groupable by presence, never sorted by a
            // profile they did not share.
            if (!member || member.veil) return 4;
            if (consent) {
                var c = normalizeShareConsent(consent, null);
                if (c.veiled || c.audience === "private" ||
                    c.detailFields.indexOf("ageLocation") < 0) return 4;
            }
            var d = member.details || {};
            var rawAge = d.ageLocation && typeof d.ageLocation === "object"
                ? d.ageLocation.age : (d.ageLocation || d.age);
            var text = String(rawAge || "");
            var m = text.match(/\b(\d{1,3})\b/);
            if (!m) return 4; // unknown last, never guessed
            var age = Number(m[1]);
            return age < 18 ? 0 : age < 40 ? 1 : age < 65 ? 2 : 3;
        }
        function breakoutViewScore(s, id) {
            // Group-shared ratings only: sorting must not leak private
            // or host-only positions through who lands together.
            var member = s.members[id];
            if (!member || member.veil) return null;
            var consent = normalizeShareConsent(id === s.me ? s.share : member.share, s.info);
            if (consent.veiled || consent.audience !== "group") return null;
            var ratings = member.ratings || {}, vals = [];
            Object.keys(ratings).forEach(function (tid) {
                if (!shareScopeAllows(s, consent, tid)) return;
                flattenRatingLeaves(ratings[tid], flankLabels()).forEach(function (l) { vals.push(l.value); });
            });
            return vals.length ? vals.reduce(function(a,b){return a+b;},0)/vals.length : null;
        }
        /* Stager group builder (Jason, 2026-12-19): profiles are
           assigned into breakout small groups in Stager, by
           drag or tap, with a balanced auto-split. The staged plan
           is keyed by profile UUID (local id fallback) and persists
           on the host device; when breakout starts, admitted seats
           keep their staged group and anyone unassigned fills the
           smallest group, so sizes stay balanced. */
        var STAGED_GROUP_KEY = "sxBreakoutGroupPlan.v1";
        function normalizeStagedGroupPlan(raw) {
            raw = raw && typeof raw === "object" ? raw : {};
            var seen = {};
            var groups = (Array.isArray(raw.groups) ? raw.groups : []).map(function (g) {
                return uniq((Array.isArray(g) ? g : []).map(function (k) {
                    return String(k || "").slice(0, 80);
                }).filter(function (k) {
                    if (!k || seen[k]) return false;
                    seen[k] = true; return true;
                })).slice(0, 200);
            }).slice(0, 50);
            var size = Math.floor(Number(raw.size));
            return { size: Number.isFinite(size) && size >= 2 ? Math.min(20, size) : 5,
                strategy: GROUP_STRATEGIES.indexOf(raw.strategy) >= 0 ? raw.strategy : "balanced",
                groups: groups };
        }
        function loadStagedGroupPlan() {
            try {
                return normalizeStagedGroupPlan(JSON.parse(
                    sxLocalStore().get(STAGED_GROUP_KEY) || "null"));
            } catch (e) { return normalizeStagedGroupPlan(null); }
        }
        function saveStagedGroupPlan(plan) {
            var clean = normalizeStagedGroupPlan(plan);
            try { sxLocalStore().set(STAGED_GROUP_KEY, JSON.stringify(clean)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:1108", e); }
            return clean;
        }
        function balancedSplitKeys(keys, size) {
            keys = uniq((keys || []).map(function (k) { return String(k || ""); }).filter(Boolean));
            size = Math.floor(Number(size));
            if (!Number.isFinite(size) || size < 2) size = 5;
            size = Math.min(20, size);
            if (!keys.length) return { size: size, groups: [] };
            var count = Math.max(1, Math.ceil(keys.length / size));
            var groups = [];
            for (var i = 0; i < count; i++) groups.push([]);
            // Round-robin in staged order: sizes differ by at most one.
            keys.forEach(function (k, idx) { groups[idx % count].push(k); });
            return { size: size, groups: groups };
        }
        /* Grouping strategies (Jason, 2026-12-19): similar /
           complementary / different views, age, and material /
           mental level. View scores come from group-shared ratings
           only. Age and levels are self-provided only — a stated
           age or a level the person wrote in their own profile
           details ("material level: 3"); never inferred from
           ratings, name, or voice. Unknowns group last, unguessed.
           Every strategy keeps sizes balanced within one. */
        var GROUP_STRATEGIES = ["balanced", "similar", "complementary",
            "different", "age", "material", "mental"];
        function selfProvidedLevel(details, kind) {
            if (!details || typeof details !== "object") return null;
            var direct = kind === "material"
                ? (details.materialLevel != null ? details.materialLevel : details.material_level)
                : (details.mentalLevel != null ? details.mentalLevel : details.mental_level);
            var n = Number(direct);
            if (direct != null && direct !== "" && Number.isFinite(n)) return n;
            var text = [details.about, details.basics, details.labels]
                .map(function (v) {
                    return typeof v === "string" ? v
                        : v && typeof v === "object" ? Object.values(v).join(" ") : "";
                }).join(" ");
            var m = text.match(new RegExp(kind + "\\s+level\\s*[:=]\\s*(-?\\d+(?:\\.\\d+)?)", "i"));
            return m ? Number(m[1]) : null;
        }
        function strategySplitEntries(entries, size, strategy) {
            entries = (entries || []).filter(function (e) { return e && e.key; });
            size = Math.floor(Number(size));
            if (!Number.isFinite(size) || size < 2) size = 5;
            size = Math.min(20, size);
            if (GROUP_STRATEGIES.indexOf(strategy) < 0) strategy = "balanced";
            if (!entries.length) return { size: size, strategy: strategy, groups: [] };
            var count = Math.max(1, Math.ceil(entries.length / size));
            var groups = [];
            for (var i = 0; i < count; i++) groups.push([]);
            var valueOf = function (e) {
                var v = strategy === "age" ? e.age
                    : strategy === "material" ? e.material
                    : strategy === "mental" ? e.mental : e.score;
                return v == null || !Number.isFinite(Number(v)) ? null : Number(v);
            };
            var known = entries.filter(function (e) { return valueOf(e) != null; })
                .slice().sort(function (a, b) { return valueOf(a) - valueOf(b); });
            var unknown = entries.filter(function (e) { return valueOf(e) == null; });
            var chunked = function (ordered) {
                ordered.forEach(function (e, idx) {
                    var gi = Math.min(count - 1,
                        Math.floor(idx * count / ordered.length));
                    groups[gi].push(e.key);
                });
            };
            if (strategy === "balanced") {
                entries.forEach(function (e, idx) { groups[idx % count].push(e.key); });
            } else if (strategy === "similar" || strategy === "age" ||
                       strategy === "material" || strategy === "mental") {
                // Contiguous bands: like with like, unknown last.
                chunked(known.concat(unknown));
            } else if (strategy === "different") {
                // Round-robin across the sorted range: every group
                // spans the full spread of views.
                known.concat(unknown).forEach(function (e, idx) {
                    groups[idx % count].push(e.key);
                });
            } else { // complementary: alternate extremes, pair into groups
                var seq = [], lo = 0, hi = known.length - 1;
                while (lo <= hi) {
                    seq.push(known[lo++]);
                    if (lo <= hi) seq.push(known[hi--]);
                }
                seq.forEach(function (e, idx) {
                    groups[Math.floor(idx / 2) % count].push(e.key);
                });
                unknown.forEach(function (e) {
                    var target = groups.slice().sort(function (a, b) {
                        return a.length - b.length;
                    })[0];
                    target.push(e.key);
                });
            }
            return { size: size, strategy: strategy,
                groups: groups.filter(function (g) { return g.length; }) };
        }
        function assignStagedGroup(plan, key, groupIndex) {
            plan = normalizeStagedGroupPlan(plan);
            key = String(key || "");
            if (!key) return plan;
            plan.groups = plan.groups.map(function (g) {
                return g.filter(function (k) { return k !== key; });
            });
            if (groupIndex != null && groupIndex >= 0) {
                while (plan.groups.length <= groupIndex) plan.groups.push([]);
                plan.groups[groupIndex].push(key);
            }
            return normalizeStagedGroupPlan(plan);
        }
        function breakoutSeatIds(s) {
            // Presence, not profile sharing, makes a seat
            // groupable: every admitted non-console seat counts,
            // shared, partial-scope, unshared or Veiled. A second
            // device for the same profile is one seat.
            if (!s) return [];
            return Object.keys(s.members || {}).filter(function (id) {
                return s.members[id] && s.members[id].admitted &&
                    !s.members[id].consoleOnly &&
                    ratingSurface(s, id) === id;
            });
        }
        function moveBreakoutMember(s, memberId, groupRef) {
            // Manual host/co-host assignment for every live seat,
            // regardless of profile sharing. groupRef is a group
            // id, an index, or "new" for a fresh group.
            if (!breakoutActive(s) || !memberId ||
                breakoutSeatIds(s).indexOf(memberId) < 0) return null;
            var next = cloneJson(s.breakout);
            var target = null;
            if (groupRef === "new" ||
                Number(groupRef) === next.groups.length) {
                target = { id: "group-" + (next.groups.length + 1),
                    label: "Group " + (next.groups.length + 1),
                    facilitatorId: memberId, memberIds: [] };
                next.groups.push(target);
            } else {
                target = next.groups.filter(function (g) {
                    return g.id === groupRef;
                })[0] || next.groups[Number(groupRef)] || null;
            }
            if (!target) return null;
            next.groups.forEach(function (g) {
                g.memberIds = g.memberIds.filter(function (id) {
                    return id !== memberId;
                });
                if (g.facilitatorId === memberId)
                    g.facilitatorId = g.memberIds[0] || null;
            });
            target.memberIds.push(memberId);
            if (!target.facilitatorId) target.facilitatorId = memberId;
            next.seq = (next.seq || 0) + 1;
            return normalizeBreakout(next);
        }
        function planBreakoutGroups(s, size, opts) {
            if (!s) return null;
            opts = opts || {};
            var primary = opts.primary === "age" ? "age" : "viewpoint";
            var mix = ["complementary","same","mixed"].indexOf(opts.mix)>=0 ? opts.mix : "mixed";
            size = Math.floor(Number(size));
            if (!Number.isFinite(size) || size < 3) size = BREAKOUT_DEFAULT_SIZE;
            size = Math.min(20, size);
            // Console-only seats run the room; every other live
            // seat forms subgroups by presence, profile shared
            // or not (host person joins from their phone).
            var admitted = breakoutSeatIds(s);
            if (!admitted.length) return null;
            var staged = opts.stagedPlan ? normalizeStagedGroupPlan(opts.stagedPlan)
                : loadStagedGroupPlan();
            var stagedKeys = {};
            staged.groups.forEach(function (g) { g.forEach(function (k) { stagedKeys[k] = true; }); });
            var seatKeys = function (id) {
                var m = s.members[id] || {};
                // Staged plans may key a live seat by seat id
                // (unshared/Veiled, no profile on host device)
                // or by shared profile UUID. Either matches.
                return [id, m.profileUuid,
                    m.profile && m.profile.uuid].filter(Boolean);
            };
            var seatKey = function (id) { return seatKeys(id)[1] || id; };
            if (staged.groups.some(function (g) { return g.length; }) &&
                admitted.some(function (id) {
                    return seatKeys(id).some(function (k) {
                        return stagedKeys[k];
                    });
                })) {
                var stagedGroups = staged.groups.map(function (g, i) {
                    return { id: "group-" + (i + 1), label: "Group " + (i + 1),
                        facilitatorId: null,
                        memberIds: admitted.filter(function (id) {
                            return seatKeys(id).some(function (k) {
                                return g.indexOf(k) >= 0;
                            });
                        }) };
                });
                var placed = {};
                stagedGroups.forEach(function (g) {
                    g.memberIds.forEach(function (id) { placed[id] = true; });
                });
                // Unassigned fill the smallest group: balanced overall.
                admitted.filter(function (id) { return !placed[id]; }).forEach(function (id) {
                    var target = stagedGroups.slice().sort(function (a, b) {
                        return a.memberIds.length - b.memberIds.length;
                    })[0];
                    if (!target) {
                        target = { id: "group-1", label: "Group 1",
                            facilitatorId: null, memberIds: [] };
                        stagedGroups.push(target);
                    }
                    target.memberIds.push(id);
                });
                stagedGroups = stagedGroups.filter(function (g) { return g.memberIds.length; });
                stagedGroups.forEach(function (g, i) {
                    g.id = "group-" + (i + 1); g.label = "Group " + (i + 1);
                    g.facilitatorId = g.memberIds.indexOf(s.hostId) >= 0
                        ? s.hostId : g.memberIds[0];
                });
                return normalizeBreakout({ phase: "breakout",
                    seq: ((s.breakout && s.breakout.seq) || 0) + 1,
                    size: size, splitPrimary: primary, viewpointMix: mix,
                    groups: stagedGroups, startedAt: Date.now() });
            }
            var count = Math.max(1, Math.ceil(admitted.length / size));
            var groups = [];
            for (var i=0;i<count;i++) groups.push({id:"group-"+(i+1),label:"Group "+(i+1),facilitatorId:null,memberIds:[]});
            var host = admitted.indexOf(s.hostId)>=0 ? s.hostId : null;
            var rest = admitted.filter(function(id){return id!==host;});
            var ordered;
            var fillSmallest = function (ids) {
                ids.forEach(function (id) {
                    var target = groups.slice().sort(function (a, b) {
                        return a.memberIds.length - b.memberIds.length;
                    })[0];
                    target.memberIds.push(id);
                });
            };
            if (primary === "age") {
                // Age/cognitive primary: contiguous bands from
                // shared age only; unshared age fills smallest
                // groups by presence, never guessed or excluded.
                var bandOf = function (id) {
                    return breakoutAgeBand(s.members[id],
                        id === s.me ? s.share : s.members[id].share);
                };
                var knownAge = rest.filter(function (id) {
                    return bandOf(id) < 4;
                }).sort(function (a, b) {
                    return bandOf(a) - bandOf(b);
                });
                var unknownAge = rest.filter(function (id) {
                    return bandOf(id) >= 4;
                });
                if (host) groups[0].memberIds.push(host);
                knownAge.forEach(function (id, idx) {
                    var gi = Math.min(count - 1,
                        Math.floor(idx * count /
                            Math.max(1, knownAge.length)));
                    groups[gi].memberIds.push(id);
                });
                fillSmallest(unknownAge);
            } else {
                var scored = rest.map(function(id){return {id:id,score:breakoutViewScore(s,id)};});
                var known = scored.filter(function(x){return x.score!=null;})
                    .sort(function(a,b){return a.score-b.score;});
                var unknown = scored.filter(function(x){return x.score==null;});
                if (mix === "same") {
                    ordered = known.map(function(x){return x.id;});
                    if (host) groups[0].memberIds.push(host);
                    ordered.forEach(function(id,idx){
                        var gi=Math.min(count-1,Math.floor(idx*count/Math.max(1,ordered.length)));
                        groups[gi].memberIds.push(id);
                    });
                    // No shared viewpoint: presence-based fill,
                    // spread across groups, never a leftover bin.
                    fillSmallest(unknown.map(function(x){return x.id;}));
                } else {
                    // mixed: round-robin across sorted viewpoints.
                    // complementary: alternate extremes into each group.
                    var seq=[];
                    if (mix === "complementary") {
                        var lo=0, hi=known.length-1;
                        while (lo<=hi) { seq.push(known[lo++].id); if(lo<=hi) seq.push(known[hi--].id); }
                    } else seq = known.map(function(x){return x.id;});
                    if (host) groups[0].memberIds.push(host);
                    seq.forEach(function(id,idx){
                        var gi = mix === "complementary"
                            ? Math.floor(idx/2)%count : idx%count;
                        groups[gi].memberIds.push(id); });
                    fillSmallest(unknown.map(function(x){return x.id;}));
                }
            }
            groups = groups.filter(function(g){return g.memberIds.length;});
            groups.forEach(function(g){ g.facilitatorId=g.memberIds[0]; });
            return normalizeBreakout({phase:"breakout",seq:((s.breakout&&s.breakout.seq)||0)+1,
                size:size,splitPrimary:primary,viewpointMix:mix,groups:groups,startedAt:Date.now()});
        }
        function breakoutWithMember(s, memberId) {
            // Late joiner during breakout: smallest group, never a
            // facilitator by arrival.
            if (!breakoutActive(s) || breakoutGroupFor(s, memberId) ||
                (s.members[memberId] && s.members[memberId].consoleOnly)) return null;
            var next = cloneJson(s.breakout);
            var target = next.groups.slice().sort(function (a, b) {
                return a.memberIds.length - b.memberIds.length;
            })[0];
            if (!target) return null;
            target.memberIds.push(memberId);
            next.seq = (next.seq || 0) + 1;
            return normalizeBreakout(next);
        }
        function breakoutWithoutMember(s, memberId) {
            if (!s || !s.breakout || !breakoutGroupFor(s, memberId)) return null;
            var next = cloneJson(s.breakout);
            next.groups.forEach(function (g) {
                g.memberIds = g.memberIds.filter(function (id) { return id !== memberId; });
                if (g.facilitatorId === memberId) g.facilitatorId = g.memberIds[0] || null;
            });
            next.seq = (next.seq || 0) + 1;
            return normalizeBreakout(next);
        }
        function breakoutAggregateText(s) {
            // Reconvene summary for the whole-room facilitator:
            // group-shared overlay only, no names, flanks/poles apart.
            var overlay = buildGroupOverlay(s);
            var lines = ["BREAKOUT RECONVENE — subgroups are back together. " +
                "Pooled shape below is group-shared opt-ins only (" +
                overlay.contributors + " sharing with the group); private, " +
                "host-only and Veiled ratings are excluded, missing means " +
                "no position, and flanks/poles stay separate. Discuss what " +
                "the subgroups found across groups; do not attribute a " +
                "position to any person or subgroup from this aggregate."];
            overlay.topics.forEach(function (t) {
                if (!t.series.length) return;
                lines.push("- " + t.label + " (" + t.contributors +
                    " group-shared): " + t.series.map(function (series) {
                        return series.path + " n=" + series.n + " mean " +
                            series.mean + " spread " + series.min + "…" + series.max;
                    }).join("; "));
            });
            if (lines.length === 1) {
                lines.push("- No group-shared positions yet; ask each subgroup " +
                    "what it found rather than inferring positions.");
            }
            return lines.join("\n");
        }


        return {
            BREAKOUT_DEFAULT_SIZE: BREAKOUT_DEFAULT_SIZE,
            STAGED_GROUP_KEY: STAGED_GROUP_KEY,
            GROUP_STRATEGIES: GROUP_STRATEGIES,
            normalizeBreakout: normalizeBreakout,
            breakoutActive: breakoutActive,
            breakoutGroupFor: breakoutGroupFor,
            ownBreakoutGroup: ownBreakoutGroup,
            isBreakoutFacilitator: isBreakoutFacilitator,
            breakoutAgeBand: breakoutAgeBand,
            breakoutViewScore: breakoutViewScore,
            normalizeStagedGroupPlan: normalizeStagedGroupPlan,
            loadStagedGroupPlan: loadStagedGroupPlan,
            saveStagedGroupPlan: saveStagedGroupPlan,
            balancedSplitKeys: balancedSplitKeys,
            selfProvidedLevel: selfProvidedLevel,
            strategySplitEntries: strategySplitEntries,
            assignStagedGroup: assignStagedGroup,
            breakoutSeatIds: breakoutSeatIds,
            moveBreakoutMember: moveBreakoutMember,
            planBreakoutGroups: planBreakoutGroups,
            breakoutWithMember: breakoutWithMember,
            breakoutWithoutMember: breakoutWithoutMember,
            breakoutAggregateText: breakoutAggregateText
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_BREAKOUT = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_BREAKOUT = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
