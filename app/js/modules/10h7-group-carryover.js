/* Group carryover packet + async continuation (Slice D,
   Jason group fold-in, 2026-12-21; YoBiche privacy converge).

   A carryover packet is what a group session hands to its own
   future: commitments, parked questions, agreements, and
   changed minds — each one participant-approved, revocable,
   and expiring. It is NEVER a raw transcript by default, and
   it carries no emotion/sentiment inference about anyone:
   only words a participant approved, attributed to that
   participant, for a stated time.

   Continuity receipts already live in profiles (topics
   covered, dissuading repeat). This module EXTENDS that: the
   packet references receipt topics (skin + topic_id only) so
   a continuation knows what not to re-tread, and adds only
   what receipts do not carry. It does not copy receipt
   contents, ratings, or per-person history.

   Async continuation: parked questions can be answered later
   in a room thread bound to the packet, not to the host's
   presence. A room persists server-side until its expiry
   even if the host leaves; the packet/thread have their own
   expiry, so async answers survive host absence and room
   close, and die on packet expiry or revocation.

   Pure logic, no DOM, no network: wiring (room UI, host
   relay, MCP tool) is a restack step, pinned in the doc. */
(function (root, factory) {
    var api = factory();
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }
    if (root) root.__SX_GROUP_CARRYOVER = api;
})(typeof window !== "undefined" ? window
    : (typeof globalThis !== "undefined" ? globalThis : null),
function () {
    "use strict";

    var KINDS = ["commitment", "question", "agreement",
        "changed_mind"];
    var DAY = 24 * 60 * 60 * 1000;
    var DEFAULT_TTL_DAYS = 14;
    var MAX_TTL_DAYS = 30;
    var MAX_TEXT = 1000;
    var MAX_ITEMS = 50;
    var MAX_POSTS_PER_SEAT_PER_DAY = 20;
    /* Fields that must never ride a packet: raw transcript by
       default, and any inferred inner state. Presence rejects
       the item loudly rather than silently stripping, so a
       caller cannot believe it was carried. */
    var FORBIDDEN = ["transcript", "raw_transcript",
        "rawTranscript", "emotion", "emotions", "sentiment",
        "mood", "inferred_emotion", "tone_score"];

    function fail(code) {
        var e = new Error(code); e.code = code; throw e;
    }
    function cleanText(v) {
        if (typeof v !== "string") fail("text_required");
        var t = v.trim();
        if (!t || t.length > MAX_TEXT) fail("text_length");
        return t;
    }
    function checkForbidden(obj) {
        FORBIDDEN.forEach(function (k) {
            if (obj && Object.prototype.hasOwnProperty.call(obj, k)) {
                fail("forbidden_field:" + k);
            }
        });
    }
    function dedupeReceiptTopics(list) {
        var seen = {}, out = [];
        (list || []).forEach(function (r) {
            if (!r || typeof r.skin !== "string"
                || typeof r.topic_id !== "string") return;
            var key = r.skin + "/" + r.topic_id;
            if (seen[key]) return;
            seen[key] = true;
            /* Reference only: no ratings, no receipt body. */
            out.push({ skin: r.skin, topic_id: r.topic_id });
        });
        return out;
    }

    function validateItem(raw, participants) {
        checkForbidden(raw);
        if (!raw || KINDS.indexOf(raw.kind) < 0) fail("bad_kind");
        if (participants.indexOf(raw.author_seat) < 0) {
            fail("author_not_participant");
        }
        var approved = Array.isArray(raw.approved_by)
            ? raw.approved_by.slice() : [];
        /* Participant-approved means the author approved their
           own words; an agreement needs every named party. */
        if (approved.indexOf(raw.author_seat) < 0) {
            fail("not_author_approved");
        }
        var parties = Array.isArray(raw.parties)
            ? raw.parties.slice() : [raw.author_seat];
        parties.forEach(function (p) {
            if (participants.indexOf(p) < 0) {
                fail("party_not_participant");
            }
        });
        if (raw.kind === "agreement") {
            parties.forEach(function (p) {
                if (approved.indexOf(p) < 0) {
                    fail("agreement_not_all_approved");
                }
            });
        }
        return {
            id: String(raw.id || ""),
            kind: raw.kind,
            author_seat: raw.author_seat,
            parties: parties,
            approved_by: approved,
            text: cleanText(raw.text),
            topic_id: typeof raw.topic_id === "string"
                ? raw.topic_id : null,
            revoked_by: [],
            outcome: raw.kind === "question" ? "parked" : null
        };
    }

    function createPacket(opts) {
        opts = opts || {};
        checkForbidden(opts);
        var now = typeof opts.now === "number" ? opts.now
            : Date.now();
        var participants = Array.isArray(opts.participants)
            ? opts.participants.slice() : [];
        if (!participants.length) fail("no_participants");
        var ttlDays = typeof opts.ttl_days === "number"
            ? opts.ttl_days : DEFAULT_TTL_DAYS;
        if (!(ttlDays > 0) || ttlDays > MAX_TTL_DAYS) {
            fail("ttl_out_of_range");
        }
        var items = (opts.items || []).map(function (raw, i) {
            var item = validateItem(raw, participants);
            if (!item.id) item.id = "item-" + (i + 1);
            return item;
        });
        if (items.length > MAX_ITEMS) fail("too_many_items");
        var ids = {};
        items.forEach(function (it) {
            if (ids[it.id]) fail("duplicate_item_id");
            ids[it.id] = true;
        });
        return {
            v: 1,
            packet_id: String(opts.packet_id || ""),
            room_code: String(opts.room_code || ""),
            skin: String(opts.skin || ""),
            participants: participants,
            people_key: peopleKey(opts.people_ids
                || participants),
            created_at: now,
            expires_at: now + ttlDays * DAY,
            receipt_topics: dedupeReceiptTopics(
                opts.receipt_topics),
            items: items,
            revoked: false
        };
    }

    function isExpired(packet, now) {
        return !packet || packet.revoked
            || (typeof now === "number" ? now : Date.now())
                >= packet.expires_at;
    }
    /* Shared view: expired/revoked packet shows nothing;
       an item any approver revoked is out of the shared
       view (revocation is withdrawal of approval). */
    function visibleItems(packet, now) {
        if (isExpired(packet, now)) return [];
        return packet.items.filter(function (it) {
            return !it.revoked_by.length;
        });
    }
    function revokeItem(packet, itemId, seat) {
        var item = packet.items.filter(function (it) {
            return it.id === itemId;
        })[0];
        if (!item) fail("unknown_item");
        if (item.author_seat !== seat
            && item.approved_by.indexOf(seat) < 0) {
            fail("only_author_or_approver_revokes");
        }
        if (item.revoked_by.indexOf(seat) < 0) {
            item.revoked_by.push(seat);
        }
        if (item.kind === "question") item.outcome = "withdrawn";
        return item;
    }
    function revokePacket(packet, seat) {
        if (packet.participants.indexOf(seat) < 0) {
            fail("not_participant");
        }
        packet.revoked = true;
        packet.revoked_by = seat;
        return packet;
    }

    /* People key: stable identity set, order-free. A packet
       resurfaces ONLY for the exact same set of people —
       a newcomer never hears another group's approved words,
       and a subset never hears an absent person's. */
    function peopleKey(ids) {
        var seen = {}, out = [];
        (ids || []).forEach(function (id) {
            var k = String(id || "").trim().toLowerCase();
            if (k && !seen[k]) { seen[k] = true; out.push(k); }
        });
        return out.sort().join("|");
    }
    function recapLines(packet, currentPeopleIds, now) {
        if (!packet || isExpired(packet, now)) return [];
        if (!packet.people_key
            || packet.people_key !== peopleKey(currentPeopleIds)) {
            return [];
        }
        if (!visibleItems(packet, now).length
            && !(packet.receipt_topics || []).length) return [];
        return continuationBrief(packet, now).lines;
    }

    /* Continuation brief for a later session/facilitator.
       Receipt topics dissuade repeat; a parked question or a
       changed mind is the explicit reason to reopen one. */
    function continuationBrief(packet, now) {
        if (isExpired(packet, now)) {
            return { expired: true, lines: [] };
        }
        var items = visibleItems(packet, now);
        var by = function (kind) {
            return items.filter(function (i) {
                return i.kind === kind;
            });
        };
        var lines = [];
        if (packet.receipt_topics.length) {
            lines.push("Already covered (continuity receipt; "
                + "do not re-tread unless a parked question or "
                + "changed mind reopens it): "
                + packet.receipt_topics.map(function (r) {
                    return r.skin + "/" + r.topic_id;
                }).join(", "));
        }
        [["commitment", "Commitments"],
         ["agreement", "Agreements"],
         ["changed_mind", "Changed minds"],
         ["question", "Parked questions"]].forEach(function (p) {
            by(p[0]).forEach(function (i) {
                lines.push(p[1] + " — " + i.author_seat
                    + ": " + i.text);
            });
        });
        lines.push("Packet expires "
            + new Date(packet.expires_at).toISOString()
            + "; items are participant-approved words, not a "
            + "transcript, and carry no inferred emotion.");
        return { expired: false, lines: lines };
    }

    /* ---- async room thread ---- */
    function createThread(packet) {
        return {
            packet_id: packet.packet_id,
            posts: [], reports: [], blocks: {}
        };
    }
    function blockSeat(thread, seat, blockedSeat) {
        thread.blocks[seat] = thread.blocks[seat] || [];
        if (thread.blocks[seat].indexOf(blockedSeat) < 0) {
            thread.blocks[seat].push(blockedSeat);
        }
        return thread;
    }
    function postAnswer(packet, thread, opts) {
        opts = opts || {};
        checkForbidden(opts);
        var now = typeof opts.now === "number" ? opts.now
            : Date.now();
        if (isExpired(packet, now)) fail("packet_expired");
        if (packet.participants.indexOf(opts.seat) < 0) {
            fail("not_participant");
        }
        var q = visibleItems(packet, now).filter(function (i) {
            return i.id === opts.question_id
                && i.kind === "question";
        })[0];
        if (!q) fail("unknown_or_withdrawn_question");
        /* Anti-harassment: a block by the question's author
           (or by any participant, for their own questions)
           stops answers to them; blocks are never announced
           to the blocked seat beyond a plain refusal. */
        var blockedBy = thread.blocks[q.author_seat] || [];
        if (blockedBy.indexOf(opts.seat) >= 0) {
            fail("posting_not_available");
        }
        var dayAgo = now - DAY;
        var recent = thread.posts.filter(function (p) {
            return p.seat === opts.seat && p.at > dayAgo;
        }).length;
        if (recent >= MAX_POSTS_PER_SEAT_PER_DAY) {
            fail("rate_limited");
        }
        var post = {
            id: String(opts.id || ("post-"
                + (thread.posts.length + 1))),
            question_id: q.id, seat: opts.seat,
            text: cleanText(opts.text), at: now,
            hidden: false
        };
        thread.posts.push(post);
        q.outcome = "answered";
        return post;
    }
    /* Report an outcome (answered / still parked / withdrawn)
       or report a post. A reported post is hidden pending
       host/facilitator review; reporting never deletes the
       record and never notifies beyond the review queue. */
    function reportOutcome(packet, thread, opts) {
        opts = opts || {};
        var now = typeof opts.now === "number" ? opts.now
            : Date.now();
        if (packet.participants.indexOf(opts.seat) < 0) {
            fail("not_participant");
        }
        if (opts.post_id) {
            var post = thread.posts.filter(function (p) {
                return p.id === opts.post_id;
            })[0];
            if (!post) fail("unknown_post");
            post.hidden = true;
            var report = {
                post_id: post.id, by_seat: opts.seat,
                reason: cleanText(opts.reason || "reported"),
                at: now, status: "pending_review"
            };
            thread.reports.push(report);
            return report;
        }
        var q = packet.items.filter(function (i) {
            return i.id === opts.question_id
                && i.kind === "question";
        })[0];
        if (!q) fail("unknown_question");
        if (["answered", "parked", "withdrawn"]
            .indexOf(opts.outcome) < 0) fail("bad_outcome");
        if (opts.outcome === "withdrawn"
            && q.author_seat !== opts.seat) {
            fail("only_author_withdraws");
        }
        q.outcome = isExpired(packet, now)
            ? "expired" : opts.outcome;
        return q;
    }
    function visiblePosts(packet, thread, now) {
        if (isExpired(packet, now)) return [];
        return thread.posts.filter(function (p) {
            return !p.hidden;
        });
    }

    /* Pending state when the host leaves: the room record
       persists until room expiry, but async continuation
       answers to the packet, so report both clocks and the
       parked/unanswered counts plainly. Nothing pending is
       silently dropped at host departure or room close;
       it ends at packet expiry/revocation, as "expired". */
    function pendingState(room, packet, thread, now) {
        now = typeof now === "number" ? now : Date.now();
        var items = packet ? visibleItems(packet, now) : [];
        var parked = items.filter(function (i) {
            return i.kind === "question"
                && i.outcome === "parked";
        }).length;
        var packetLive = !!packet && !isExpired(packet, now);
        return {
            room_status: room ? (room.status || null) : null,
            room_expires_at: room
                ? (room.expires_at || null) : null,
            host_present: !!(room && room.host_present),
            packet_live: packetLive,
            packet_expires_at: packet
                ? packet.expires_at : null,
            parked_questions: parked,
            reports_pending_review: thread
                ? thread.reports.filter(function (r) {
                    return r.status === "pending_review";
                }).length : 0,
            async_open: packetLive,
            state: !packetLive ? "packet_expired_or_revoked"
                : (room && room.host_present)
                    ? "live_with_host"
                    : "host_absent_async_open"
        };
    }

    return {
        KINDS: KINDS, DEFAULT_TTL_DAYS: DEFAULT_TTL_DAYS,
        MAX_TTL_DAYS: MAX_TTL_DAYS,
        createPacket: createPacket,
        visibleItems: visibleItems,
        revokeItem: revokeItem, revokePacket: revokePacket,
        continuationBrief: continuationBrief,
        createThread: createThread, blockSeat: blockSeat,
        postAnswer: postAnswer, reportOutcome: reportOutcome,
        visiblePosts: visiblePosts,
        pendingState: pendingState, isExpired: isExpired,
        peopleKey: peopleKey, recapLines: recapLines
    };
});
