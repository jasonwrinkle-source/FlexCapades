/* ================================================================
   10h13-sentinel-voice-runtime.js — Session room, Phase 3 seam 5
   (2026-12-22): LiveKit client load/pin, voice token endpoint,
   remembered host voice key, voice setup, beside-button voice
   errors, provider degrade, agent capability expiry — extracted
   verbatim from 10h-sentinel-room.js. Loaded before 10h in the
   bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var ui = deps.ui;
        var esc = deps.esc;
        var status = deps.status;
        var renderLive = deps.renderLive;
        var normalizeVoiceDescriptor = deps.normalizeVoiceDescriptor;

        /* Voice runtime: token service + LiveKit client adapter.
           Joining voice is NOT transcription consent: each seat
           grants/revokes facilitator mic transcription separately,
           default off, stop anytime (seat consent UI 2026-12-20).
           The vendored LiveKit client (2.26.3) lazy-loads only on
           Join, and only after its fetched bytes match the pinned
           SHA-256 (same pin as steward-livekit/src/client-provider.js).
           Absent/mismatched bundle = nonvoice; never a CDN fallback. */
        var LIVEKIT_CLIENT_PIN = {
            version: "2.26.3",
            sha256: "d82d9d2075fd0b0dfb28d3f00f2e6149932f2f04289f00c29f0bbb18cc246eac"
        };
        var livekitClientPromise = null;
        function livekitClientUrl(pathname) {
            var p = String(pathname || "");
            var base = (p.indexOf("/hosted/") === 0 || !/\.html$/.test(p))
                ? "/hosted/app-assets/" : "";
            return base + "vendor/livekit-client.umd.js";
        }
        function verifyLivekitBytes(bytes) {
            var subtle = (typeof crypto !== "undefined" && crypto.subtle) || null;
            if (!subtle || !bytes || !bytes.byteLength) return Promise.resolve(false);
            return subtle.digest("SHA-256", bytes).then(function (digest) {
                var hex = Array.from(new Uint8Array(digest)).map(function (b) {
                    return b.toString(16).padStart(2, "0");
                }).join("");
                return hex === LIVEKIT_CLIENT_PIN.sha256;
            }).catch(function () { return false; });
        }
        function loadLivekitClient() {
            var existing = window.LivekitClient || window.LiveKitClient;
            if (existing && typeof existing.Room === "function")
                return Promise.resolve(existing);
            if (livekitClientPromise) return livekitClientPromise;
            livekitClientPromise = fetch(livekitClientUrl(window.location.pathname),
                { cache: "no-cache" }).then(function (r) {
                if (!r.ok) throw new Error("livekit_bundle_absent");
                return r.arrayBuffer();
            }).then(function (bytes) {
                return verifyLivekitBytes(bytes).then(function (ok) {
                    if (!ok) throw new Error("livekit_hash_mismatch");
                    return bytes;
                });
            }).then(function (bytes) {
                return new Promise(function (resolve, reject) {
                    var url = URL.createObjectURL(new Blob([bytes],
                        { type: "text/javascript" }));
                    var script = document.createElement("script");
                    script.src = url;
                    script.onload = function () {
                        URL.revokeObjectURL(url);
                        var LK = window.LivekitClient || window.LiveKitClient;
                        if (LK && typeof LK.Room === "function") resolve(LK);
                        else reject(new Error("livekit_bundle_invalid"));
                    };
                    script.onerror = function () {
                        URL.revokeObjectURL(url);
                        reject(new Error("livekit_bundle_invalid"));
                    };
                    document.head.appendChild(script);
                });
            }).catch(function (e) {
                livekitClientPromise = null; // allow a later retry
                throw e;
            });
            return livekitClientPromise;
        }
        function voiceEndpoint(s) {
            var v = normalizeVoiceDescriptor(s && s.voice);
            var rel = v ? v.endpoint : "api/voice-token.php";
            return new URL(rel, window.location.href).href;
        }
        function voicePost(s, body, timeoutMs) {
            /* Bounded POST (2026-12-22 host BYOK timeout):
               a hung fetch wedged the single-flight relay
               forever — every later relay queued behind it
               and BYOK requests sat unpicked until the
               worker timed out. 8s cap, then plain failure.
               Relay hops pass a tighter cap: assignment_update
               + assign_facilitator fallback serially at 8s
               each ate 16s of the worker's 20s reply budget
               before the model (3-6s) even started. */
            return fetch(voiceEndpoint(s), { method: "POST",
                headers: { "Content-Type": "application/json" },
                signal: (typeof AbortSignal !== "undefined" &&
                    AbortSignal.timeout)
                    ? AbortSignal.timeout(timeoutMs || 8000)
                    : undefined,
                body: JSON.stringify(body) }).then(function (r) {
                return r.json().catch(function () {
                    return { ok: false, error: "Voice service reply was not readable." };
                }).then(function (j) { j._status = r.status; return j; });
            });
        }
        /* Remembered host voice key (2026-12-19): only the Capades
           host voice key may live on this device, opt-in and on by
           default for the host device. The LiveKit API secret, API
           key and URL are never stored on the device; the secret
           stays encrypted server-side only. */
        var VOICE_HOST_KEY_STORAGE = "capades.voiceHostKey.v1";
        var VOICE_REMEMBER_STORAGE = "capades.voiceHostKeyRemember.v1";
        function voiceDeviceStorage(storage) {
            if (storage) return storage;
            try {
                /* raw storage: injectable getItem/setItem interface (Node tests pass a fake); default is the real area object */
                return (typeof window !== "undefined" && window.localStorage) || null;
            } catch (e) { return null; }
        }
        function voiceRememberEnabled(storage) {
            var st = voiceDeviceStorage(storage);
            if (!st) return false;
            try { return st.getItem(VOICE_REMEMBER_STORAGE) !== "0"; }
            catch (e) { return false; }
        }
        function rememberedVoiceHostKey(storage) {
            var st = voiceDeviceStorage(storage);
            if (!st || !voiceRememberEnabled(st)) return "";
            try { return st.getItem(VOICE_HOST_KEY_STORAGE) || ""; }
            catch (e) { return ""; }
        }
        function rememberVoiceHostKey(key, storage) {
            var st = voiceDeviceStorage(storage);
            if (!st || !key || !voiceRememberEnabled(st)) return false;
            try { st.setItem(VOICE_HOST_KEY_STORAGE, key); return true; }
            catch (e) { return false; }
        }
        function forgetVoiceHostKey(storage) {
            var st = voiceDeviceStorage(storage);
            if (!st) return;
            try {
                st.removeItem(VOICE_HOST_KEY_STORAGE);
                st.setItem(VOICE_REMEMBER_STORAGE, "0");
            } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("10h-sentinel-room.js:11951", e); }
        }
        function setVoiceRemember(enabled, key, storage) {
            var st = voiceDeviceStorage(storage);
            if (!st) return false;
            try {
                st.setItem(VOICE_REMEMBER_STORAGE, enabled ? "1" : "0");
                if (!enabled) st.removeItem(VOICE_HOST_KEY_STORAGE);
                else if (key) st.setItem(VOICE_HOST_KEY_STORAGE, key);
                return true;
            } catch (e) { return false; }
        }
        function setupVoice(card) {
            var s = ui.session;
            if (!s || s.role !== "host" || !card) return Promise.resolve(null);
            var urlEl = card.querySelector("[data-room-voice-lk-url]");
            var keyEl = card.querySelector("[data-room-voice-lk-key]");
            var secretEl = card.querySelector("[data-room-voice-lk-secret]");
            var url = urlEl ? urlEl.value.trim() : "";
            var apiKey = keyEl ? keyEl.value.trim() : "";
            var apiSecret = secretEl ? secretEl.value.trim() : "";
            if (secretEl) secretEl.value = ""; // never keep it in the page
            if (ui._lkSetupDraft) ui._lkSetupDraft.secret = "";
            if (!/^wss:\/\//.test(url) || !apiKey || !apiSecret) {
                var setupDetails = card.querySelector("[data-room-voice-lk-setup]");
                if (setupDetails) setupDetails.open = true;
                if (urlEl && !url) urlEl.focus();
                status("Enter your LiveKit wss:// URL, API key and API secret.", true);
                return Promise.resolve(null);
            }
            status("Saving your LiveKit setup…");
            return voicePost(s, { action: "tenant_setup", livekit_url: url,
                livekit_api_key: apiKey, livekit_api_secret: apiSecret })
            .then(function (res) {
                apiSecret = "";
                if (!res.ok) {
                    if (ui._lkSetupDraft) ui._lkSetupDraft.open = true;
                    var failedDetails = card.querySelector("[data-room-voice-lk-setup]");
                    if (failedDetails) failedDetails.open = true;
                    if (secretEl) secretEl.focus();
                    status(res.error || "LiveKit voice setup could not be saved.", true);
                    return null;
                }
                var hostKeyEl = card.querySelector("[data-room-voice-key]");
                if (hostKeyEl) hostKeyEl.value = res.host_voice_key || "";
                rememberVoiceHostKey(res.host_voice_key || "");
                var out = card.querySelector("[data-room-voice-key-out]");
                var wrap = card.querySelector("[data-room-voice-key-once]");
                if (out) out.value = res.host_voice_key || "";
                if (wrap) wrap.hidden = false;
                status("Voice account saved. Copy the host voice key into your password manager now — it is shown once — then Enable LiveKit voice." + (voiceRememberEnabled() ? " It is also remembered on this device." : ""));
                return res;
            }).catch(function () {
                apiSecret = "";
                status("Voice service unreachable; nothing was saved.", true);
                return null;
            });
        }
        /* Beside-button voice errors (Jason, 2026-12-21): a
           prerequisite/start failure sits plainly beside the
           button that was tapped and stays until the next tap —
           status-line-only errors at the bottom were missed. */
        function setVoiceButtonError(kind, msg) {
            if (kind === "facilitator") ui._facilitatorVoiceError = msg;
            else if (kind === "enable") ui._voiceEnableError = msg;
            else if (kind === "join") ui._voiceJoinError = msg;
            if (msg) status(msg, true);
            renderLive(true);
        }
        function voiceButtonErrorHtml(kind) {
            var msg = kind === "facilitator"
                ? ui._facilitatorVoiceError
                : kind === "enable" ? ui._voiceEnableError
                : ui._voiceJoinError;
            return msg
                ? ' <span data-room-voice-error="' + kind +
                  '" role="alert">' + esc(msg) + "</span>"
                : "";
        }
        function providerDegradeHtml() {
            return ui._providerDegrade
                ? ' <span data-room-provider-degrade role="alert">' +
                  esc(ui._providerDegrade) + "</span>"
                : "";
        }
        function noteProviderDegrade(msg) {
            ui._providerDegrade = msg || null;
            if (msg) status(msg, true);
            renderLive(true);
        }
        /* Agent capability expiry/spent tracking: caps stay bare
           strings in ui.voiceAgentCaps (existing readers); meta
           rides beside them so Start can reissue instead of
           dying on an expired/spent capability. */
        function agentCapMeta(scope) {
            return (ui.voiceAgentCapMeta &&
                ui.voiceAgentCapMeta[scope]) || null;
        }
        function agentCapStale(scope) {
            var cap = ui.voiceAgentCaps && ui.voiceAgentCaps[scope];
            if (!cap) return false;
            var meta = agentCapMeta(scope);
            if (!meta) return false;
            if (meta.spent) return true;
            return !!(meta.expiresAt &&
                Number(meta.expiresAt) * 1000 <= Date.now() + 1000);
        }

        return {
            LIVEKIT_CLIENT_PIN: LIVEKIT_CLIENT_PIN,
            livekitClientUrl: livekitClientUrl,
            verifyLivekitBytes: verifyLivekitBytes,
            loadLivekitClient: loadLivekitClient,
            voiceEndpoint: voiceEndpoint,
            voicePost: voicePost,
            VOICE_HOST_KEY_STORAGE: VOICE_HOST_KEY_STORAGE,
            VOICE_REMEMBER_STORAGE: VOICE_REMEMBER_STORAGE,
            voiceDeviceStorage: voiceDeviceStorage,
            voiceRememberEnabled: voiceRememberEnabled,
            rememberedVoiceHostKey: rememberedVoiceHostKey,
            rememberVoiceHostKey: rememberVoiceHostKey,
            forgetVoiceHostKey: forgetVoiceHostKey,
            setVoiceRemember: setVoiceRemember,
            setupVoice: setupVoice,
            setVoiceButtonError: setVoiceButtonError,
            voiceButtonErrorHtml: voiceButtonErrorHtml,
            providerDegradeHtml: providerDegradeHtml,
            noteProviderDegrade: noteProviderDegrade,
            agentCapMeta: agentCapMeta,
            agentCapStale: agentCapStale
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_VOICE_RUNTIME = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_VOICE_RUNTIME = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
