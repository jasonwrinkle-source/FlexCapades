/* 10l-avatar-stage.js — avatar stage (Jason, 2026-12-21).
   The speaking person's avatar surfaces in a corner on
   everyone's device without obscuring the widget or topic
   image. A topic image (when the topic carries one) also
   lives in a corner; tapping the corner swaps widget <->
   image focus. Tapping the avatar opens it full-screen.
   Follow-up lives in the unified Respond surface (10h):
   per-recipient voice / park / mailbox actions there, no
   separate follow-up disclosure here. Veiled people are
   never pictured or named. */
(function () {
    "use strict";

    var _sxHelpers = (typeof require === "function")
        ? require("./10h0-sentinel-helpers.js")
        : ((typeof window !== "undefined" && window.__SX_SENTINEL_HELPERS) ||
            (typeof globalThis !== "undefined" && globalThis.__SX_SENTINEL_HELPERS));
    /* esc: canonical family escaper from 10h0 (Phase 1
       slice D). The local copy omitted ' -> &#39;; output is
       render-identical, safer in attributes. */
    var esc = _sxHelpers.esc;
    function safeImageUrl(u) {
        u = String(u || "").trim();
        if (/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);/.test(u))
            return u.slice(0, 400000);
        if (/^https:\/\/[^\s"']+$/.test(u)) return u.slice(0, 500);
        if (/^(images|app\/images)\/[A-Za-z0-9_.\/-]+$/.test(u))
            return u;
        return "";
    }
    function initials(name) {
        var parts = String(name || "?").trim().split(/\s+/)
            .filter(Boolean);
        if (!parts.length) return "?";
        return (parts[0][0] +
            (parts.length > 1 ? parts[parts.length - 1][0] : ""))
            .toUpperCase();
    }
    /* Avatar for a person: photo only when they shared one
       into the room and are not Veiled; otherwise an
       initials disc. Veiled = anonymous disc, no name. */
    /* Vanilla rooms: avatars must be non-pornographic.
       Cheap path, no paid moderation API: skin-scoped
       variants — a vanilla room shows ONLY the person's
       vanilla variant (avatars.vanilla / avatarVanilla),
       never their default/Sex variant; no vanilla variant
       means initials. A flagged or host-hidden avatar
       falls back to initials everywhere. Host can hide /
       replace instantly from the stage. */
    function avatarFor(person, opts) {
        person = person || {}; opts = opts || {};
        if (person.anonymous || person.veil)
            return { kind: "anonymous", label: "a participant",
                initials: "?", src: "" };
        /* Avatar set per profile/atlas: variants keyed by
           skin (avatars.questcapades, avatars.sexcapades,
           avatars.vanilla...), not one global picture. The
           room's skin variant wins; a vanilla room accepts
           only its own skin variant or the vanilla variant,
           never the Sex/default picture. */
        var variants = person.avatars || {};
        var skinVar = opts.skin ? variants[opts.skin] : "";
        /* Inheritance: the default/global picture set
           filters down into every profile; a profile/atlas
           variant overrides it. A vanilla-safe default
           (avatarVanillaSafe) keeps vanilla rooms safe even
           with no per-profile upload; an unmarked default
           never shows in a vanilla room. */
        var dflt = variants.default || variants.global || "";
        var raw = opts.vanilla
            ? (skinVar || variants.vanilla ||
               person.avatarVanilla ||
               (person.avatarVanillaSafe ? dflt : "") || "")
            : (skinVar || variants.sexcapades || dflt ||
               person.avatar || person.photo ||
               (Array.isArray(person.photos)
                   ? person.photos[0] : "") ||
               variants.vanilla || person.avatarVanilla || "");
        var src = (person.flagged || opts.hidden)
            ? "" : safeImageUrl(raw);
        var name = String(person.name || "Guest").slice(0, 80);
        return { kind: src ? "photo" : "initials", label: name,
            initials: initials(name), src: src };
    }
    /* Join-payload avatar: sender selects ONE variant for
       this room (per-profile override, else global default
       filtered down); receiver re-sanitizes. Size-capped so
       a photo cannot bloat the relay envelope. */
    var MAX_AVATAR_CHARS = 200000;
    var MAX_PHOTOS = 8;
    var MAX_PHOTOS_TOTAL_CHARS = 800000;
    var setCache = {};
    /* Whole photo set (Jason, 2026-12-21): all profile
       photos travel in the join payload, avatar = first.
       Per-photo cap, count cap, and total cap so the set
       cannot bloat the relay; extras past the total are
       dropped in order, never the avatar. */
    function sanitizeJoinAvatar(raw) {
        if (!raw || typeof raw !== "object") return null;
        var out = { avatars: {}, photos: [] };
        var variants = raw.avatars && typeof raw.avatars === "object"
            ? raw.avatars : {};
        Object.keys(variants).slice(0, 4).forEach(function (k) {
            if (!/^[a-z0-9_-]{1,40}$/.test(k)) return;
            var v = String(variants[k] || "");
            if (v.length > MAX_AVATAR_CHARS) return;
            var safe = safeImageUrl(v);
            if (safe && safe.length <= MAX_AVATAR_CHARS)
                out.avatars[k] = safe;
        });
        var total = 0;
        (Array.isArray(raw.photos) ? raw.photos : [])
            .slice(0, MAX_PHOTOS).forEach(function (v) {
                v = String(v || "");
                if (!v || v.length > MAX_AVATAR_CHARS) return;
                var safe = safeImageUrl(v);
                if (!safe || safe.length > MAX_AVATAR_CHARS) return;
                if (out.photos.length &&
                    total + safe.length > MAX_PHOTOS_TOTAL_CHARS)
                    return;
                total += safe.length;
                out.photos.push(safe);
            });
        if (!Object.keys(out.avatars).length && out.photos.length)
            out.avatars.default = out.photos[0];
        if (!Object.keys(out.avatars).length) return null;
        if (!out.photos.length)
            out.photos = [out.avatars[Object.keys(out.avatars)[0]]];
        setCache[out.photos[0]] = out.photos.slice();
        out.avatarVanillaSafe = !!raw.avatarVanillaSafe;
        out.photosVanillaSafe = out.avatarVanillaSafe;
        return out;
    }
    /* Photo set visible in this room: Veiled/flagged/hidden
       show none; a vanilla room shows the set only when it
       is vanilla-safe, never the Sex set. */
    function photosFor(person, opts) {
        person = person || {}; opts = opts || {};
        if (person.anonymous || person.veil || person.flagged ||
            opts.hidden) return [];
        if (opts.vanilla && !person.avatarVanillaSafe &&
            !person.photosVanillaSafe) return [];
        var list = Array.isArray(person.photos) ? person.photos : [];
        var out = [];
        list.slice(0, MAX_PHOTOS).forEach(function (v) {
            var safe = safeImageUrl(v);
            if (safe) out.push(safe);
        });
        if (!out.length) {
            var a = avatarFor(person, opts);
            if (a.kind === "photo")
                out = (setCache[a.src] || [a.src]).slice();
        }
        return out;
    }
    function topicImageFor(topic) {
        if (!topic) return "";
        return safeImageUrl(topic.image || topic.img ||
            topic.curatedImage || topic.photo || "");
    }
    function swapFocus(focus) {
        return focus === "image" ? "widget" : "image";
    }
    /* Follow-up routes for one person, consumed by the
       unified Respond surface per recipient. Voice needs
       them still in the room and not Veiled (consent both
       sides); mailbox needs an MCP agent / mail name on
       record; parking a question for after always works
       for a named (non-Veiled) recipient. */
    function followUpOptions(person, ctx) {
        person = person || {}; ctx = ctx || {};
        var present = !!person.present;
        var veiled = !!(person.anonymous || person.veil);
        return {
            voice: present && !veiled && !person.isSelf,
            mailbox: !veiled && !person.isSelf &&
                !!(person.mailName || person.agentInstalled),
            park: !person.isSelf && !veiled
        };
    }
    function state(s) {
        if (!s._av) s._av = { focus: "widget", fullscreen: null, hidden: {} };
        return s._av;
    }
    function avatarHtml(person, size, action, opts) {
        var a = avatarFor(person, opts);
        var inner = a.kind === "photo"
            ? '<img src="' + esc(a.src) + '" alt="' +
              esc(a.label) + '" style="width:100%;height:100%;' +
              'object-fit:cover;border-radius:50%">'
            : '<span aria-hidden="true">' + esc(a.initials) +
              "</span>";
        return '<button type="button" ' + (action || "") +
            ' aria-label="' + esc(a.label) + '" title="' +
            esc(a.label) + '" style="width:' + size + "px;height:" +
            size + "px;border-radius:50%;overflow:hidden;" +
            "display:inline-flex;align-items:center;" +
            "justify-content:center;font-weight:700;padding:0\">" +
            inner + "</button>";
    }
    function panelHtml(s, ctx) {
        ctx = ctx || {};
        if (!s || (s.role !== "host" && !s.admitted)) return "";
        var st = state(s);
        var holder = s.floor && s.floor.holder;
        var holderMember = holder && s.members
            ? s.members[holder.id] : null;
        var vanilla = ctx.vanilla != null ? !!ctx.vanilla : true;
        var speaker = holder ? {
            name: holder.name, anonymous: holder.anonymous,
            veil: holderMember && holderMember.veil,
            avatar: holderMember && holderMember.avatar,
            avatars: holderMember && holderMember.avatars,
            avatarVanilla: holderMember &&
                holderMember.avatarVanilla,
            flagged: holderMember && holderMember.avatarFlagged,
            avatarVanillaSafe: holderMember &&
                holderMember.avatarVanillaSafe,
            photo: holderMember && holderMember.photo,
            photos: holderMember && holderMember.photos
        } : null;
        var speakerOpts = { vanilla: vanilla, skin: ctx.skin,
            hidden: !!(holder && st.hidden[holder.id]) };
        var topic = ctx.topic || null;
        var img = topicImageFor(topic) ||
            safeImageUrl(s.focus && s.focus.image);
        var html = '<div data-av-stage style="position:relative;' +
            'min-height:64px">';
        /* Corner stage: speaker avatar + topic image/widget
           thumb, neither obscuring the main widget. */
        html += '<div data-av-corner style="display:flex;gap:8px;' +
            'align-items:center;justify-content:space-between">';
        html += speaker
            ? '<span data-av-speaker>' +
              avatarHtml(speaker, 56, "data-av-fullscreen", speakerOpts) +
              ' <strong>' + esc(avatarFor(speaker, speakerOpts).label) +
              "</strong> speaking" +
              (s.role === "host" && holder
                  ? ' <button type="button" class="action-btn" ' +
                    'data-av-hide="' + esc(holder.id) + '">' +
                    (st.hidden[holder.id] ? "Show avatar"
                        : "Hide avatar") + "</button>" : "") +
              "</span>"
            : '<span class="safety-hint">Nobody is identified ' +
              "as speaking right now.</span>";
        if (img) {
            html += st.focus === "image"
                ? '<button type="button" class="action-btn" ' +
                  'data-av-swap>Show widget</button>'
                : '<button type="button" data-av-swap ' +
                  'aria-label="Show topic image" style="padding:0;' +
                  'border-radius:8px;overflow:hidden">' +
                  '<img src="' + esc(img) + '" alt="Topic image" ' +
                  'style="width:72px;height:54px;object-fit:cover;' +
                  'display:block"></button>';
        }
        html += "</div>";
        if (img && st.focus === "image") {
            html += '<div data-av-image-focus><img src="' +
                esc(img) + '" alt="Topic image" style="width:100%;' +
                'max-height:60vh;object-fit:contain"></div>' +
                '<p class="safety-hint">Topic image is in focus; ' +
                "tap Show widget to swap back. The rating widget " +
                "is unchanged underneath.</p>";
        }
        if (st.fullscreen && speaker) {
            var a = avatarFor(speaker, speakerOpts);
            html += '<div data-av-fullscreen-view role="dialog" ' +
                'aria-label="' + esc(a.label) + '" style="' +
                "position:fixed;inset:0;z-index:60;background:" +
                "rgba(0,0,0,.88);display:flex;flex-direction:" +
                'column;align-items:center;justify-content:center;' +
                'gap:12px;color:#fff">' +
                (a.kind === "photo"
                    ? photosFor(speaker, speakerOpts).map(
                        function (src) {
                            return '<img src="' + esc(src) +
                              '" alt="' + esc(a.label) +
                              '" style="max-width:92vw;' +
                              'max-height:76vh;object-fit:contain">';
                        }).join("")
                    : avatarHtml(speaker, 180, "", speakerOpts)) +
                "<strong>" + esc(a.label) + "</strong>" +
                '<button type="button" class="action-btn" ' +
                "data-av-fullscreen-close>Close</button></div>";
        }
        html += "</div>";
        return html;
    }
    function handle(action, el, card, s, ctx) {
        ctx = ctx || {};
        var st = state(s);
        var say = ctx.status || function () {};
        var render = ctx.render || function () {};
        var comment = ctx.sendComment || function () {
            return Promise.resolve(null); };
        if (action === "hide") {
            var hid = el.getAttribute("data-av-hide");
            if (s.role === "host" && hid) {
                st.hidden[hid] = !st.hidden[hid];
                comment("[AVATAR " +
                    (st.hidden[hid] ? "HIDDEN" : "RESTORED") +
                    "] host " +
                    (st.hidden[hid]
                        ? "hid an avatar; initials placeholder " +
                          "shows instead (vanilla-safe)."
                        : "restored an avatar."));
                say(st.hidden[hid]
                    ? "Avatar hidden — initials show instead."
                    : "Avatar restored.");
            }
            render();
        } else if (action === "swap") {
            st.focus = swapFocus(st.focus); render();
        } else if (action === "fullscreen") {
            st.fullscreen = true; render();
        } else if (action === "fullscreen-close") {
            st.fullscreen = null; render();
        }
    }
    var api = { avatarFor: avatarFor, initials: initials,
        safeImageUrl: safeImageUrl, topicImageFor: topicImageFor,
        swapFocus: swapFocus,
        followUpOptions: followUpOptions,
        sanitizeJoinAvatar: sanitizeJoinAvatar,
        photosFor: photosFor,
        MAX_AVATAR_CHARS: MAX_AVATAR_CHARS,
        MAX_PHOTOS: MAX_PHOTOS,
        MAX_PHOTOS_TOTAL_CHARS: MAX_PHOTOS_TOTAL_CHARS,
        panelHtml: panelHtml, handle: handle };
    if (typeof window !== "undefined") {
        window.SX = window.SX || {};
        window.SX.sxAvatarStage = api;
    }
    if (typeof module !== "undefined" && module.exports)
        module.exports = api;
})();
