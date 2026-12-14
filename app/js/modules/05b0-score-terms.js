        /* Domain-terms skinning (first i18n step, 2026-11-15): the active
           skin's words, resolved by the skin loader into
           window.SX.SX_TERMS (the loader owns the table; see
           skin-loader.js). Sexcapades keeps its own words; other skins
           get the vanilla equivalents. Falls back to the Sexcapades
           form when the loader hasn't run yet — never blank, and never
           wrong for the default skin. Shared by this module and
           05-compatibility.js (the bundle concatenates the modules
           into one scope, so this declaration is visible there). */
        function sxTerm(key) {
            var T = (typeof window !== "undefined" && window.SX.SX_TERMS) || null;
            var v = T && T[key];
            if (typeof v === "string" && v) return v;
            var fallback = { krossmatch: "Cross Match", kinkFactor: "Kink Factor", playMode: "Play", parlayMode: "Parlay", conversationMode: "Conversation", playMS: "Play MS", playKF: "Play KF", parlayMS: "Parlay MS", parlayKF: "Parlay KF", debateMS: "Difference Score", debateKF: "Difference Factor", getRatings: "Hot list · KinkTest · BDSMtest · Yes / No / Maybe · FetLife", heatMax: "Horndog", heatMin: "Turned off", roleLead: "Dom", roleLeadLower: "Dom", roleParticipantCap: "Sub", roleParticipant: "sub", activityExample: "Flogging" };
            return fallback[key] || key;
        }
        window.sxTerm = sxTerm;

        /* A2 disentangling relocation (2026-12-06): archetype/anon avatar
           photos and missing-detail keys are needed synchronously by core
           paint and the profile editor, so they live in core rather than
           the lazy Scribe pack. Moved verbatim from 05b-scribe.js. */
        function sxMakeArchetypePhoto(name, skinId) {
            name = String(name || "Archetype").trim();
            skinId = String(skinId || (typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades").toLowerCase();
            var bg1 = "#1e293b", bg2 = "#0f172a", fg = "#f8fafc", accent = "#38bdf8";
            if (skinId.includes("fores")) { bg1 = "#1e293b"; bg2 = "#0c1524"; accent = "#eab308"; fg = "#fef08a"; }
            else if (skinId.includes("sex")) { bg1 = "#2e1065"; bg2 = "#0f051d"; accent = "#ec4899"; fg = "#fbcfe8"; }
            else if (skinId.includes("dharma")) { bg1 = "#451a03"; bg2 = "#1c0a00"; accent = "#f59e0b"; fg = "#fde68a"; }
            else if (skinId.includes("philo")) { bg1 = "#14532d"; bg2 = "#052e16"; accent = "#84cc16"; fg = "#d9f99d"; }
            else if (skinId.includes("chem") || skinId.includes("matter")) { bg1 = "#164e63"; bg2 = "#082f49"; accent = "#06b6d4"; fg = "#a5f3fc"; }
            else if (skinId.includes("quanta") || skinId.includes("theori")) { bg1 = "#312e81"; bg2 = "#1e1b4b"; accent = "#a855f7"; fg = "#e9d5ff"; }
            else if (skinId.includes("polis")) { bg1 = "#1e3a8a"; bg2 = "#0f172a"; accent = "#3b82f6"; fg = "#bfdbfe"; }
            else if (skinId.includes("aesth")) { bg1 = "#701a75"; bg2 = "#2e0854"; accent = "#f43f5e"; fg = "#fecdd3"; }

            var parts = name.split(/\s+/).filter(Boolean);
            var initials = parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
            var lower = name.toLowerCase();
            var symbolSvg = "";

            if (lower.includes("creed") || lower.includes("baptist") || lower.includes("catholic") || lower.includes("orthodox") || lower.includes("lutheran") || lower.includes("methodist") || lower.includes("christian") || lower.includes("faith")) {
                symbolSvg = '<path d="M256 120 V392 M180 200 H332" stroke="' + accent + '" stroke-width="24" stroke-linecap="round"/>' +
                            '<circle cx="256" cy="200" r="44" fill="none" stroke="' + fg + '" stroke-width="8" stroke-dasharray="6 8" opacity="0.8"/>';
            } else if (lower.includes("buddhism") || lower.includes("zen") || lower.includes("dharma")) {
                symbolSvg = '<circle cx="256" cy="240" r="72" fill="none" stroke="' + accent + '" stroke-width="16"/>' +
                            '<circle cx="256" cy="240" r="24" fill="' + fg + '"/>' +
                            '<path d="M256 168 V312 M184 240 H328 M205 189 L307 291 M205 291 L307 189" stroke="' + accent + '" stroke-width="10"/>';
            } else if (lower.includes("sadist") || lower.includes("degrader") || lower.includes("edge")) {
                symbolSvg = '<path d="M256 130 C270 200 320 230 320 280 C320 330 290 370 256 370 C222 370 192 330 192 280 C192 230 242 200 256 130 Z" fill="' + accent + '" opacity="0.85"/>' +
                            '<path d="M256 220 C265 250 285 270 285 300 C285 325 270 345 256 345 C242 345 227 325 227 300 C227 270 247 250 256 220 Z" fill="' + fg + '"/>';
            } else if (lower.includes("dominant") || lower.includes("brat tamer") || lower.includes("rigger")) {
                symbolSvg = '<path d="M176 340 L160 210 L216 270 L256 160 L296 270 L352 210 L336 340 Z" fill="' + accent + '" stroke="' + fg + '" stroke-width="12" stroke-linejoin="round"/>' +
                            '<circle cx="160" cy="195" r="10" fill="' + fg + '"/><circle cx="256" cy="145" r="12" fill="' + fg + '"/><circle cx="352" cy="195" r="10" fill="' + fg + '"/>';
            } else if (lower.includes("submissive") || lower.includes("masochist") || lower.includes("prey") || lower.includes("bunny")) {
                symbolSvg = '<path d="M256 140 C320 140 340 180 340 250 C340 330 256 370 256 370 C256 370 172 330 172 250 C172 180 192 140 256 140 Z" fill="none" stroke="' + accent + '" stroke-width="16"/>' +
                            '<circle cx="256" cy="245" r="32" fill="' + fg + '" opacity="0.9"/>';
            } else if (lower.includes("switch")) {
                symbolSvg = '<path d="M256 150 A90 90 0 0 1 256 330 A45 45 0 0 1 256 240 A45 45 0 0 0 256 150 Z" fill="' + accent + '"/>' +
                            '<path d="M256 150 A90 90 0 0 0 256 330 A45 45 0 0 0 256 240 A45 45 0 0 1 256 150 Z" fill="' + fg + '"/>' +
                            '<circle cx="256" cy="195" r="12" fill="' + bg2 + '"/><circle cx="256" cy="285" r="12" fill="' + bg1 + '"/>';
            } else if (lower.includes("chemist") || lower.includes("physic") || lower.includes("science")) {
                symbolSvg = '<ellipse cx="256" cy="240" rx="90" ry="36" fill="none" stroke="' + accent + '" stroke-width="12" transform="rotate(30 256 240)"/>' +
                            '<ellipse cx="256" cy="240" rx="90" ry="36" fill="none" stroke="' + accent + '" stroke-width="12" transform="rotate(-30 256 240)"/>' +
                            '<circle cx="256" cy="240" r="18" fill="' + fg + '"/>';
            } else {
                symbolSvg = '<circle cx="256" cy="240" r="85" fill="none" stroke="' + accent + '" stroke-width="8" stroke-dasharray="14 10"/>' +
                            '<text x="256" y="260" font-family="system-ui, -apple-system, sans-serif" font-size="64" font-weight="700" fill="' + fg + '" text-anchor="middle" dominant-baseline="middle">' + initials + '</text>';
            }

            var labelText = name.length > 20 ? name.slice(0, 18) + '…' : name;
            var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">' +
                      '<defs>' +
                      '<radialGradient id="arcBg" cx="50%" cy="40%" r="65%">' +
                      '<stop offset="0%" stop-color="' + bg1 + '"/>' +
                      '<stop offset="100%" stop-color="' + bg2 + '"/>' +
                      '</radialGradient>' +
                      '<linearGradient id="arcRim" x1="0%" y1="0%" x2="100%" y2="100%">' +
                      '<stop offset="0%" stop-color="' + accent + '" stop-opacity="0.9"/>' +
                      '<stop offset="100%" stop-color="' + accent + '" stop-opacity="0.3"/>' +
                      '</linearGradient>' +
                      '</defs>' +
                      '<rect width="512" height="512" fill="url(#arcBg)"/>' +
                      '<circle cx="256" cy="256" r="236" fill="none" stroke="url(#arcRim)" stroke-width="14"/>' +
                      '<circle cx="256" cy="256" r="218" fill="none" stroke="' + fg + '" stroke-width="2" opacity="0.3"/>' +
                      symbolSvg +
                      '<text x="256" y="440" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="600" fill="' + fg + '" text-anchor="middle" letter-spacing="1" opacity="0.92">' +
                      labelText +
                      '</text>' +
                      '</svg>';

            return {
                data: "data:image/svg+xml;utf8," + encodeURIComponent(svg),
                width: 512,
                height: 512,
                cropX: .5,
                cropY: .5,
                cropZoom: 1,
                cropReady: !0
            };
        }
        if (typeof window !== "undefined") window.SX.sxMakeArchetypePhoto = sxMakeArchetypePhoto;

        // Avatar pictures (owner ruling 2026-12-13): the program
        // does not generate avatar pictures for user profiles. A
        // user profile shows its own supplied image, or a plain
        // initial placeholder — never the generated anon face
        // (assets/avatar-anon.webp), including one stored on the
        // profile by an older build. Archetype/sample emblems are
        // separate source material and keep their generated emblem.
        function sxIsGeneratedAvatarData(data) {
            return typeof data === "string" && data.includes("avatar-anon.webp");
        }
        function sxInitialPlaceholderPhoto(name) {
            var clean = String(name || "Profile").trim() || "Profile";
            var parts = clean.split(/\s+/).filter(Boolean);
            var initials = (parts.length >= 2 ? parts[0][0] + parts[1][0] : clean.slice(0, 2)).toUpperCase()
                .replace(/[<>&"']/g, "");
            var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
                + '<rect width="512" height="512" fill="#1e293b"/>'
                + '<circle cx="256" cy="256" r="218" fill="none" stroke="#64748b" stroke-width="6"/>'
                + '<text x="256" y="262" font-family="system-ui, -apple-system, sans-serif" font-size="150" font-weight="700" fill="#e2e8f0" text-anchor="middle" dominant-baseline="middle">'
                + initials + '</text></svg>';
            return {
                data: "data:image/svg+xml;utf8," + encodeURIComponent(svg),
                width: 512,
                height: 512,
                cropX: .5,
                cropY: .5,
                cropZoom: 1,
                cropReady: !0,
                initialPlaceholder: !0
            };
        }
        function sxIsSampleProfileId(e) {
            return Boolean((sampleProfileFlags && sampleProfileFlags[e])
                || (typeof window !== "undefined" && window.SEXCAPADES_SAMPLE_PROFILES && window.SEXCAPADES_SAMPLE_PROFILES[e] && window.SEXCAPADES_SAMPLE_PROFILES[e].kind !== "sample"));
        }
        // The picture a profile presents: user-supplied image first;
        // archetype/sample emblem for voices; plain initial for a
        // user profile with no supplied image (or only the old
        // generated anon face stored).
        function sxProfileAvatarPhoto(e) {
            var photo = (typeof dt !== "undefined" && dt[e] || [])[0];
            if (photo && photo.data && !sxIsGeneratedAvatarData(photo.data)) return photo;
            if (sxIsSampleProfileId(e)) {
                const name = (Xe && Xe[e]) || (typeof window !== "undefined" && window.SEXCAPADES_SAMPLE_PROFILES && window.SEXCAPADES_SAMPLE_PROFILES[e] && window.SEXCAPADES_SAMPLE_PROFILES[e].name) || e;
                const skin = (profileSkins && profileSkins[e]) || (typeof window !== "undefined" && window.SX.SX_ACTIVE_SKIN) || "sexcapades";
                return sxMakeArchetypePhoto(name, skin);
            }
            return sxInitialPlaceholderPhoto((Xe && Xe[e]) || e);
        }
        function sxAnonAvatarPhoto(e) {
            return sxProfileAvatarPhoto(e);
        }
        if (typeof window !== "undefined") {
            window.SX.sxIsGeneratedAvatarData = sxIsGeneratedAvatarData;
            window.SX.sxInitialPlaceholderPhoto = sxInitialPlaceholderPhoto;
            window.SX.sxProfileAvatarPhoto = sxProfileAvatarPhoto;
        }
        function sxMissingDetailKeys(e) {
            // Gender/orientation NO LONGER REQUIRED (owner ruling,
            // 2026-11-16): the profile-details demand is relaxed -
            // Scribe and Scene Setter pick pronouns from context
            // (hp() already falls back to they/them when no gender is
            // stored), so a profile without gender/sexuality is
            // complete as-is. od() stays as the "missing required
            // details" hook for any future required field; today the
            // set is empty. This stops the details dialog auto-opening
            // after archetype/sample loads (rk) and stops the export
            // gate (Jv) demanding them.
            return [];
        }
