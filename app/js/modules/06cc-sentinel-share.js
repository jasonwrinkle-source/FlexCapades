        // Share via Sentinel / Load via Sentinel / QR keys (2026-12-19):
        // preferred sharing path. Share pushes the profile (avatar +
        // attached images inside) directly to Sentinel's mailbox over
        // HTTPS, device-signed; auto-update re-pushes on change. QR
        // keys are many per profile: permanent sync-card keys
        // (reusable, revocable, different cards) and temporary
        // phone-display keys (hours, one claim). Minting pushes the
        // key to Sentinel at once; pushes queue in local storage and
        // retry while Sentinel/the VM is down. Load via Sentinel is
        // the sync card itself: scan/paste a QR key, Sentinel seals
        // the profile to this device, it imports in one step. No
        // recipient text key needed — the QR key is the secret, and
        // an optional recipient key key-seals it to one person so a
        // photographed QR (Charles) gets nothing.
        const SX_MAILBOX_URL = "https://capades.io/hosted/api/discord-profile.php";
        const SX_DISCORD_SHARE_KEY = "sxDiscordShareV1";
        const SX_QR_KEYS_KEY = "sxQrKeysV1";
        const SX_PUSH_QUEUE_KEY = "sxStewardPushQueueV1";
        function sxLocalJson(key, fallback) {
            try { return JSON.parse(SexcapadesRuntime.Storage.local.get(key) || "null") || fallback; }
            catch (e) { return fallback; }
        }
        function sxSaveLocalJson(key, value) {
            try { SexcapadesRuntime.Storage.local.set(key, JSON.stringify(value)); } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:689", e); }
        }
        // Sharing window (2026-12-19): the owner's standing terms,
        // set in Edit profile, surfaced in About, used as the
        // defaults in the Share via Sentinel dialog.
        const SX_SHARING_WINDOW_KEY = "sxSharingWindowV1";
        function sxSharingWindow() {
            const w = sxLocalJson(SX_SHARING_WINDOW_KEY, {});
            return { viewUntilHours: Number(w.viewUntilHours) || 0,
                keyLifetimeHours: Number(w.keyLifetimeHours) || 0 };
        }
        function sxSetSharingWindow(w) {
            sxSaveLocalJson(SX_SHARING_WINDOW_KEY, {
                viewUntilHours: Number(w.viewUntilHours) || 0,
                keyLifetimeHours: Number(w.keyLifetimeHours) || 0 });
        }
        window.SX.sxSharingWindow = sxSharingWindow;
        window.SX.sxSetSharingWindow = sxSetSharingWindow;
        // Local sharing summary for About/Edit: no network, just what
        // this device knows — share state, window, key counts.
        function sxSharingSummary(pid) {
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const mine = (sxLocalJson(SX_DISCORD_SHARE_KEY, {}))[profileId] || null;
            const keys = sxLocalJson(SX_QR_KEYS_KEY, []).filter(k => k.profileId === profileId);
            return { profileId, shared: !!(mine && !mine.revokedAt),
                revokedAt: mine && mine.revokedAt || 0,
                scope: mine && mine.scope || "", viewUntil: mine && mine.viewUntil || 0,
                autoUpdate: !mine || mine.autoUpdate !== false,
                keysActive: keys.filter(k => !k.revoked && k.exp > Date.now() &&
                    (k.reusable || !k.claimedAt)).length,
                keysRevoked: keys.filter(k => k.revoked).length,
                keysTotal: keys.length, window: sxSharingWindow() };
        }
        window.SX.sxSharingSummary = sxSharingSummary;
        async function sxMailbox(payload) {
            const r = await fetch(SX_MAILBOX_URL, { method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(payload) });
            const j = await r.json().catch(() => null);
            if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || ("Sentinel mailbox failed (" + r.status + ")"));
            return j;
        }
        // Retry queue: signed pushes survive Sentinel/VM downtime and
        // flush on load, on reconnect, and after every new push.
        async function sxFlushStewardQueue() {
            const queue = sxLocalJson(SX_PUSH_QUEUE_KEY, []);
            if (!queue.length) return 0;
            const left = [];
            for (const item of queue) {
                try { await sxMailbox(item); }
                catch (e) { left.push(item); }
            }
            sxSaveLocalJson(SX_PUSH_QUEUE_KEY, left);
            return queue.length - left.length;
        }
        async function sxPushSteward(payload) {
            try { return await sxMailbox(payload); }
            catch (e) {
                const queue = sxLocalJson(SX_PUSH_QUEUE_KEY, []);
                queue.push(payload);
                sxSaveLocalJson(SX_PUSH_QUEUE_KEY, queue.slice(-50));
                throw new Error("Sentinel unreachable — queued, will retry automatically (" + e.message + ")");
            }
        }
        window.addEventListener("online", () => { sxFlushStewardQueue().catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:754", e); }); });
        function sxActiveSkin() {
            return String((window.FlexcapadesSkins && window.FlexcapadesSkins.active && window.FlexcapadesSkins.active())
                || window.SX.SX_ACTIVE_SKIN || "").toLowerCase();
        }
        async function sxShareToDiscord(pid, opts) {
            opts = opts || {};
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            const skin = sxActiveSkin();
            if (/^sex/.test(skin)) throw new Error("Sex-map profiles are never shared via Sentinel — share that map privately.");
            const record = sxBuildProfileRecord(pid, false);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const plainJson = JSON.stringify(record);
            const settings = sxLocalJson(SX_DISCORD_SHARE_KEY, {});
            const mine = settings[profileId] || {};
            const scope = opts.scope || mine.scope || "private";
            const discordUserId = String(opts.discordUserId != null ? opts.discordUserId : mine.discordUserId || "").replace(/\D/g, "");
            const autoUpdate = opts.autoUpdate != null ? !!opts.autoUpdate : mine.autoUpdate !== false;
            const viewUntil = opts.viewUntil != null ? Number(opts.viewUntil) || 0
                : Number(mine.viewUntil) || 0;
            // Encrypted at rest with Sentinel too: the mailbox stores
            // ciphertext; claims seal that envelope to the recipient.
            const profileJson = JSON.stringify(await window.SX.sxProfileCrypto
                .encrypt(record, { viewUntil, skin }));
            const signed = await api.signDiscordShare({ action: "share", profileId, skin,
                skins: [skin], name: wt[pid] || "", scope, discordUserId,
                autoUpdate, viewUntil, profileJson, recipientPub: await api.recipientPub() });
            if (!signed) throw new Error("Device signing unavailable — share not started.");
            const out = await sxPushSteward(signed);
            settings[profileId] = { pid, skin, scope, discordUserId, autoUpdate, viewUntil,
                sharedAt: Date.now(), lastHash: plainJson.length + ":" + plainJson.slice(0, 64) };
            sxSaveLocalJson(SX_DISCORD_SHARE_KEY, settings);
            return out;
        }
        window.SX.sxShareToDiscord = sxShareToDiscord;
        // Auto-update: while the app is open, a shared profile whose
        // record changed re-pushes itself (debounced by the poll).
        /* raw timer: must survive bfcache/pagehide — poll: discord share auto-update, no pageshow re-arm */ window.setInterval(() => {
            const settings = sxLocalJson(SX_DISCORD_SHARE_KEY, {});
            Object.keys(settings).forEach(profileId => {
                const mine = settings[profileId];
                if (!mine || mine.revokedAt || mine.autoUpdate === false || !mine.pid || !vt[mine.pid]) return;
                if (sxActiveSkin() !== mine.skin) return;
                try {
                    const json = JSON.stringify(sxBuildProfileRecord(mine.pid, false));
                    const hash = json.length + ":" + json.slice(0, 64);
                    if (hash !== mine.lastHash) {
                        sxShareToDiscord(mine.pid, {}).catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:802", e); });
                    }
                } catch (e) { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:804", e); }
            });
            sxFlushStewardQueue().catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:806", e); });
        }, 60000);
        async function sxLoadFromDiscord(code) {
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            const token = String(code || "").trim().replace(/^.*profile-offer\/#/, "")
                .replace(/^\/profile claim code:/, "").trim();
            if (!token) throw new Error("Paste or scan a QR key first.");
            // Import semantics (Jason, 2026-12-19): a scanned QR key
            // imports as its OWN profile. It never overwrites the
            // profile being edited, the profile on screen, or a
            // pair/group load target. Confirm BEFORE the mailbox
            // claim, so cancelling never spends a one-claim key.
            // Same profile ID already here: ingest selects that
            // existing profile unchanged instead of duplicating or
            // overwriting it.
            let offer = null;
            try {
                const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
                offer = JSON.parse(new TextDecoder().decode(
                    Uint8Array.from(atob(b64 + "=".repeat((4 - b64.length % 4) % 4)),
                        c => c.charCodeAt(0))));
            } catch (e) { offer = null; }
            const who = offer && offer.name ? offer.name : "this profile";
            const map = offer && offer.skin ? " (" + offer.skin + ")" : "";
            if (typeof window.confirm === "function" && !window.confirm(
                "Import " + who + map + " as a separate profile?\n\n" +
                "It will not overwrite the profile you were editing or merge into a pair/group. " +
                "If that same profile is already here, the existing copy is selected unchanged." +
                (offer && !offer.reusable ? "\n\nThis is a one-claim QR code; importing spends it." : "")))
                throw new Error("QR key import cancelled — the code was not spent.");
            sxPairLoadInto = null;
            sxLoadOriginId = null;
            const got = await sxMailbox({ action: "load", code: token,
                recipientPub: await api.recipientPub() });
            const plain = await api.openSealedProfile(got.sealed);
            if (!plain) throw new Error("This profile is key-sealed to a different recipient — only that person's device can load it.");
            const id = sxMergeAsShared(await yx.parse("json", plain));
            return { id, name: got.name, skin: got.skin };
        }
        window.SX.sxLoadFromDiscord = sxLoadFromDiscord;
        // QR capture (Jason, 2026-12-19): a QR key is a scannable
        // code, not text to cut and paste. The phone camera opens
        // capades.io/profile-offer/#<key>; that page's one button
        // lands here as #load-profile=<key> on the right map, and
        // the profile loads itself — no copying anywhere. The key
        // leaves the address bar before the load starts.
        (function sxQrKeyDeepLink() {
            const m = String(window.location.hash || "")
                .match(/^#load-profile=([A-Za-z0-9_-]+)$/);
            if (!m) return;
            try {
                window.history.replaceState(null, "",
                    window.location.pathname + window.location.search);
            } catch (e) { window.location.hash = ""; }
            const run = async () => {
                try {
                    sxSetImportStatus("Loading the profile from that QR code…", "busy");
                    const got = await sxLoadFromDiscord(m[1]);
                    const msg = `Loaded ${got.name || "profile"} via Sentinel QR code.`;
                    sxSetImportStatus(msg, "success"), sxShowStatusToast(msg);
                } catch (e) {
                    const msg = "That QR code did not load: " + (e.message || e);
                    sxSetImportStatus(msg, "error", true), sxShowStatusToast(msg);
                }
            };
            if (typeof window.SX.SX_WHEN_SKIN_READY === "function") {
                let done = false;
                window.SX.SX_WHEN_SKIN_READY(() => { if (!done) { done = true; run(); } });
                /* raw timer: must survive bfcache/pagehide — fallback: skin-ready guarantee */ window.setTimeout(() => { if (!done) { done = true; run(); } }, 8000);
            } else run();
        })();
        async function sxMintQrKey(pid, opts) {
            opts = opts || {};
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            const skin = sxActiveSkin();
            if (/^sex/.test(skin)) throw new Error("Sex-map profiles are never offered via Sentinel.");
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const mode = opts.mode === "permanent" ? "permanent" : "temporary";
            const hours = Math.max(0, Math.min(24 * 3650, Number(opts.hours) || 0));
            const exp = hours
                ? Date.now() + hours * 60 * 60 * 1000
                : mode === "permanent"
                    ? Date.now() + 10 * 365 * 24 * 60 * 60 * 1000
                    : Date.now() + 4 * 60 * 60 * 1000;
            const keyId = "qrk-" + Array.from(crypto.getRandomValues(new Uint8Array(9)))
                .map(b => b.toString(16).padStart(2, "0")).join("");
            const label = String(opts.label || (mode === "permanent" ? "Sync card" : "Phone display")).slice(0, 60);
            const reusable = mode === "permanent";
            const recipientPub = opts.recipientKeyText
                ? api.parseRecipientKeyCode(opts.recipientKeyText) : null;
            if (recipientPub === undefined) throw new Error("That recipient key does not parse — copy it from their Edit profile, or leave it blank.");
            const token = await api.signProfileOffer({ skin, profileId, name: wt[pid] || "",
                recipientPub, keyId, mode, reusable, label, exp });
            if (!token) throw new Error("Could not sign the QR key on this device.");
            const settings = sxLocalJson(SX_DISCORD_SHARE_KEY, {});
            const signed = await api.signQrKey({ action: "key", keyId, profileId, skin,
                name: wt[pid] || "", mode, exp, reusable, label, revoked: false,
                discordUserId: (settings[profileId] || {}).discordUserId || "" });
            let pushed = true, pushError = "";
            try { await sxPushSteward(signed); }
            catch (e) { pushed = false; pushError = e.message; }
            const keys = sxLocalJson(SX_QR_KEYS_KEY, []);
            const entry = { keyId, profileId, skin, mode, label, exp, reusable,
                token, revoked: false, createdAt: Date.now(), pushed };
            keys.push(entry);
            sxSaveLocalJson(SX_QR_KEYS_KEY, keys);
            return Object.assign({}, entry, { pushError });
        }
        window.SX.sxMintQrKey = sxMintQrKey;
        // Revoke and un-revoke are the same signed key registration
        // with the flag flipped — Sentinel tracks the latest. An
        // un-revoked key works again unless it has also expired or
        // (temporary) already been claimed.
        async function sxSetQrKeyRevoked(entry, revoked) {
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            const signed = await api.signQrKey({ action: "key", keyId: entry.keyId,
                profileId: entry.profileId, skin: entry.skin, name: "", mode: entry.mode,
                exp: entry.exp, reusable: entry.reusable, label: entry.label, revoked: !!revoked });
            try { await sxPushSteward(signed); } catch (e) { /* queued retry */ }
            const keys = sxLocalJson(SX_QR_KEYS_KEY, []).map(k =>
                k.keyId === entry.keyId ? Object.assign({}, k, { revoked: !!revoked }) : k);
            sxSaveLocalJson(SX_QR_KEYS_KEY, keys);
        }
        window.SX.sxRevokeQrKey = entry => sxSetQrKeyRevoked(entry, true);
        window.SX.sxUnrevokeQrKey = entry => sxSetQrKeyRevoked(entry, false);
        // Revocation + claim list (2026-12-19): who got copies, and
        // pulling the whole share back. Revoking deletes Sentinel's
        // copy and revokes every QR key; copies already loaded into
        // someone's app cannot be clawed back (view-until governs
        // those), and the dialog says so plainly.
        async function sxDiscordOwnerAction(pid, action) {
            if (!window.SX.sxSentinelRoom && window.SX.sxLoadSentinel) await window.SX.sxLoadSentinel();
            const api = window.SX.sxSentinelRoom;
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const signed = await api.signOwnerAction(action, profileId);
            if (!signed) throw new Error("Device signing unavailable.");
            return sxMailbox(signed);
        }
        async function sxDiscordClaims(pid) {
            return (await sxDiscordOwnerAction(pid, "claims")).claims || [];
        }
        window.SX.sxDiscordClaims = sxDiscordClaims;
        async function sxRevokeDiscordShare(pid) {
            const out = await sxDiscordOwnerAction(pid, "revoke-share");
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const settings = sxLocalJson(SX_DISCORD_SHARE_KEY, {});
            if (settings[profileId]) settings[profileId].revokedAt = Date.now();
            sxSaveLocalJson(SX_DISCORD_SHARE_KEY, settings);
            const keys = sxLocalJson(SX_QR_KEYS_KEY, []).map(k =>
                k.profileId === profileId ? Object.assign({}, k, { revoked: true }) : k);
            sxSaveLocalJson(SX_QR_KEYS_KEY, keys);
            return out;
        }
        window.SX.sxRevokeDiscordShare = sxRevokeDiscordShare;
        // Un-revoke the share: re-push the current profile under the
        // saved terms. Sentinel's tombstone only lets the same device
        // key restore it; QR keys stay revoked until un-revoked one
        // by one, so restoring the share alone reopens nothing.
        async function sxRestoreDiscordShare(pid) {
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const mine = (sxLocalJson(SX_DISCORD_SHARE_KEY, {}))[profileId] || {};
            return sxShareToDiscord(pid, { scope: mine.scope || "private",
                discordUserId: mine.discordUserId || "",
                viewUntil: mine.viewUntil && mine.viewUntil > Date.now() ? mine.viewUntil : 0,
                autoUpdate: mine.autoUpdate !== false });
        }
        window.SX.sxRestoreDiscordShare = sxRestoreDiscordShare;
        // One dialog: Share via Sentinel (preferred), QR keys tap-through
        // (permanent cards + temporary), Load via Sentinel.
        async function sxDiscordShareDialog(pid) {
            if (!pid || !vt[pid]) return;
            const record = sxBuildProfileRecord(pid, true);
            const profileId = record.profileUuid || record.identity && record.identity.id;
            const settings = (sxLocalJson(SX_DISCORD_SHARE_KEY, {}))[profileId] || {};
            const dlg = document.createElement("dialog");
            dlg.className = "sx-qr-sync-dialog";
            dlg.innerHTML = `<h2>Share via Sentinel</h2>
                <p data-key-intro>Point the other phone's camera at this code.
                It loads this profile in one tap — no copying, no Discord login.</p>
                <img alt="QR key code" style="width:min(80vw,420px);height:auto;display:none;margin:0 auto"/>
                <p data-key-meta role="status"></p>
                <p><button type="button" data-key-new class="action-btn primary">Make a new QR code</button></p>
                <details>
                <summary>Advanced</summary>
                <label>Scope <select data-share-scope>
                    <option value="private">Private — load only with a QR key</option>
                    <option value="server">Server — members can /profile get</option>
                </select></label>
                <label>Your Discord user ID (optional, binds Sentinel's key list to you)
                    <input type="text" data-share-discord-id autocomplete="off" inputmode="numeric"/></label>
                <label><input type="checkbox" data-share-auto/> Auto-update Sentinel when this profile changes</label>
                <label>Shared copy viewable until <select data-share-view-until>
                    <option value="0">No expiry</option>
                    <option value="24">1 day</option>
                    <option value="168">7 days</option>
                    <option value="720">30 days</option>
                </select></label>
                <p>Sentinel stores the profile encrypted. After the view
                window, Sentinel stops serving it and the app refuses to
                open copies already loaded.</p>
                <p><button type="button" data-share-go class="action-btn">Share via Sentinel</button></p>
                <h3>QR keys</h3>
                <div data-key-list></div>
                <p><button type="button" data-key-prev>‹ Prev key</button>
                <span data-key-pos></span>
                <button type="button" data-key-next>Next key ›</button></p>
                <label>New key label <input type="text" data-key-label autocomplete="off" placeholder="Sync card / Phone display"/></label>
                <label>Key lifetime <select data-key-lifetime>
                    <option value="0">Default (permanent card / 4-hour temporary)</option>
                    <option value="1">1 hour</option>
                    <option value="4">4 hours</option>
                    <option value="24">1 day</option>
                    <option value="168">7 days</option>
                    <option value="720">30 days</option>
                    <option value="8760">1 year</option>
                </select></label>
                <label>Recipient key (optional — key-seals to one person)
                    <input type="text" data-key-recipient autocomplete="off"/></label>
                <p><button type="button" data-key-permanent class="action-btn">Mint permanent sync-card key</button>
                <button type="button" data-key-temporary class="action-btn">Mint temporary key (4 hours)</button>
                <button type="button" data-key-revoke>Revoke shown key</button>
                <button type="button" data-key-unrevoke>Un-revoke shown key</button>
                <button type="button" data-key-download hidden>Download QR PNG</button></p>
                <h3>Who got copies</h3>
                <div data-claim-list>Not checked yet.</div>
                <p><button type="button" data-claims-go class="action-btn">Who got copies?</button>
                <button type="button" data-revoke-share>Revoke Sentinel share</button>
                <button type="button" data-restore-share>Restore share (un-revoke)</button></p>
                <p>Revoking deletes Sentinel's copy and revokes every QR key.
                Copies already loaded into someone's app cannot be clawed
                back — a view-until window is what governs those.
                Restoring re-shares under your saved terms; QR keys stay
                revoked until you un-revoke them one by one.</p>
                <h3>Load via Sentinel</h3>
                <label>Paste a QR key instead (fallback)
                    <input type="text" data-load-code autocomplete="off"/></label>
                <p><button type="button" data-load-go class="action-btn">Load via Sentinel</button></p>
                </details>
                <p class="sx-offer-status" role="status"></p>
                <div><button type="button" data-share-close>Done</button></div>`;
            document.body.appendChild(dlg);
            const status = dlg.querySelector(".sx-offer-status");
            const img = dlg.querySelector("img");
            const dl = dlg.querySelector("[data-key-download]");
            dlg.querySelector("[data-share-scope]").value = settings.scope || "private";
            dlg.querySelector("[data-share-discord-id]").value = settings.discordUserId || "";
            dlg.querySelector("[data-share-auto]").checked = settings.autoUpdate !== false;
            dlg.querySelector("[data-share-view-until]").value = settings.viewUntil
                ? String(Math.max(0, Math.round((settings.viewUntil - Date.now()) / 3600000)))
                : String(sxSharingWindow().viewUntilHours || 0);
            dlg.querySelector("[data-key-lifetime]").value =
                String(sxSharingWindow().keyLifetimeHours || 0);
            let shown = Number.MAX_SAFE_INTEGER, qrUrl = "";
            async function renderKeys() {
                const keys = sxLocalJson(SX_QR_KEYS_KEY, [])
                    .filter(k => k.profileId === profileId);
                const list = dlg.querySelector("[data-key-list]");
                list.textContent = keys.length
                    ? keys.map(k => (k.revoked ? "✕ " : "• ") + k.label + " — " + k.mode +
                        (k.reusable ? ", reusable" : ", one claim") +
                        (k.revoked ? ", revoked" : k.exp < Date.now() ? ", expired"
                            : k.claimedAt && !k.reusable ? ", used" : ", active")).join("\n")
                    : "No QR keys yet — make one above.";
                list.style.whiteSpace = "pre-line";
                dlg.querySelector("[data-key-new]").textContent = keys.length
                    ? "Make a new QR code" : "Show a QR code to share";
                if (!keys.length) {
                    dlg.querySelector("[data-key-pos]").textContent = "";
                    dlg.querySelector("[data-key-intro]").textContent =
                        "One tap makes a QR code for this profile. The other phone just points its camera at it.";
                    dlg.querySelector("[data-key-meta]").textContent = "";
                    img.style.display = "none"; dl.hidden = true;
                    return;
                }
                shown = Math.max(0, Math.min(shown, keys.length - 1));
                const k = keys[shown];
                dlg.querySelector("[data-key-pos]").textContent =
                    "Key " + (shown + 1) + " of " + keys.length;
                const url = "https://capades.io/profile-offer/#" + k.token;
                qrUrl = (await qrEncode(url, { width: 900 }))[0];
                img.src = qrUrl; img.style.display = "block"; dl.hidden = false;
                dlg.querySelector("[data-key-meta]").textContent =
                    k.label + " — " + k.mode + (k.reusable ? ", reusable until revoked" : ", one claim") +
                    (k.revoked ? ", REVOKED" : k.claimedAt && !k.reusable
                        ? ", ALREADY USED — make a new QR code below"
                        : k.exp < Date.now() ? ", expired — make a new QR code below"
                        : k.mode === "temporary"
                        ? ", expires " + new Date(k.exp).toLocaleString() : ", permanent") +
                    (k.pushed === false ? " · Sentinel push queued (retrying)" : " · tracked by Sentinel");
                dlg.dataset.shownKeyId = k.keyId;
            }
            dlg.querySelector("[data-key-prev]").addEventListener("click", () => { shown--; renderKeys(); });
            dlg.querySelector("[data-key-next]").addEventListener("click", () => { shown++; renderKeys(); });
            dl.addEventListener("click", () => {
                const a = document.createElement("a");
                a.href = qrUrl; a.download = "capades-qr-key.png"; a.click();
            });
            dlg.querySelector("[data-share-go]").addEventListener("click", async () => {
                status.textContent = "Sharing to Discord…";
                try {
                    const vuH = Number(dlg.querySelector("[data-share-view-until]").value) || 0;
                    const out = await sxShareToDiscord(pid, {
                        scope: dlg.querySelector("[data-share-scope]").value,
                        discordUserId: dlg.querySelector("[data-share-discord-id]").value,
                        viewUntil: vuH ? Date.now() + vuH * 3600000 : 0,
                        autoUpdate: dlg.querySelector("[data-share-auto]").checked });
                    status.textContent = "Shared to Discord (" + out.scope + ") — Sentinel has the current copy" +
                        (dlg.querySelector("[data-share-auto]").checked ? " and auto-update is on." : ".");
                } catch (e) { status.textContent = e.message; }
            });
            async function mint(mode) {
                status.textContent = "Making your QR code…";
                try {
                    const vuH = Number(dlg.querySelector("[data-share-view-until]").value) || 0;
                    await sxShareToDiscord(pid, {
                        scope: dlg.querySelector("[data-share-scope]").value,
                        discordUserId: dlg.querySelector("[data-share-discord-id]").value,
                        viewUntil: vuH ? Date.now() + vuH * 3600000 : 0,
                        autoUpdate: dlg.querySelector("[data-share-auto]").checked });
                    const entry = await sxMintQrKey(pid, { mode,
                        hours: Number(dlg.querySelector("[data-key-lifetime]").value) || 0,
                        label: dlg.querySelector("[data-key-label]").value.trim() || undefined,
                        recipientKeyText: dlg.querySelector("[data-key-recipient]").value.trim() || undefined });
                    shown = Number.MAX_SAFE_INTEGER;
                    await renderKeys();
                    status.textContent = entry.pushed
                        ? "Ready — point the other phone's camera at the code."
                        : "Code ready; Sentinel push queued — it retries automatically. " + entry.pushError;
                } catch (e) { status.textContent = e.message; }
            }
            // Clear new-key path (Jason, 2026-12-19): a temporary
            // code is one claim, so once it is used the window must
            // offer a fresh one plainly — never just re-show the
            // spent code. This button always mints a new temporary
            // key; permanent sync cards stay under Advanced.
            dlg.querySelector("[data-key-new]").addEventListener("click", async () => {
                await mint("temporary");
            });
            // Mark one-claim keys Sentinel says were claimed, so a
            // used code reads USED instead of looking active. Best
            // effort: an unshared profile simply has no claims yet.
            async function refreshClaimedKeys() {
                try {
                    const claims = await sxDiscordClaims(pid);
                    const used = new Set(claims.map(c => c.keyId).filter(Boolean));
                    if (!used.size) return;
                    let changed = false;
                    const keys = sxLocalJson(SX_QR_KEYS_KEY, []).map(k => {
                        if (k.profileId === profileId && used.has(k.keyId) && !k.claimedAt) {
                            changed = true;
                            return Object.assign({}, k, { claimedAt: Date.now() });
                        }
                        return k;
                    });
                    if (changed) { sxSaveLocalJson(SX_QR_KEYS_KEY, keys); await renderKeys(); }
                } catch (e) { /* not shared yet / Sentinel down */ }
            }
            dlg.querySelector("[data-key-permanent]").addEventListener("click", () => mint("permanent"));
            dlg.querySelector("[data-key-temporary]").addEventListener("click", () => mint("temporary"));
            dlg.querySelector("[data-key-revoke]").addEventListener("click", async () => {
                const keys = sxLocalJson(SX_QR_KEYS_KEY, []).filter(k => k.profileId === profileId);
                const k = keys[Math.max(0, Math.min(shown, keys.length - 1))];
                if (!k) return;
                await sxRevokeQrKey(k);
                status.textContent = "Revoked " + k.label + " — Sentinel refuses it now.";
                renderKeys();
            });
            dlg.querySelector("[data-key-unrevoke]").addEventListener("click", async () => {
                const keys = sxLocalJson(SX_QR_KEYS_KEY, []).filter(k => k.profileId === profileId);
                const k = keys[Math.max(0, Math.min(shown, keys.length - 1))];
                if (!k) return;
                await window.SX.sxUnrevokeQrKey(k);
                status.textContent = "Un-revoked " + k.label + " — Sentinel honors it again" +
                    (k.exp < Date.now() ? ", though it has expired." : ".");
                renderKeys();
            });
            dlg.querySelector("[data-restore-share]").addEventListener("click", async () => {
                status.textContent = "Restoring Discord share…";
                try {
                    await sxRestoreDiscordShare(pid);
                    status.textContent = "Share restored — Sentinel has the current copy again. QR keys remain as they were.";
                    await renderKeys();
                } catch (e) { status.textContent = e.message; }
            });
            dlg.querySelector("[data-claims-go]").addEventListener("click", async () => {
                const list = dlg.querySelector("[data-claim-list]");
                list.textContent = "Checking with Sentinel…";
                try {
                    const claims = await sxDiscordClaims(pid);
                    list.style.whiteSpace = "pre-line";
                    list.textContent = claims.length ? claims.map(c =>
                        "• " + new Date(c.at).toLocaleString() + " — " +
                        (c.discordUserId ? "Discord user " + c.discordUserId
                            : c.recipientFp ? "device " + c.recipientFp : "a device") +
                        " via " + c.via + (c.label ? " (" + c.label + ")" : "") +
                        " · " + c.skin).join("\n")
                        : "Nobody has loaded a copy yet.";
                } catch (e) { list.textContent = e.message; }
            });
            dlg.querySelector("[data-revoke-share]").addEventListener("click", async () => {
                status.textContent = "Revoking Discord share…";
                try {
                    const out = await sxRevokeDiscordShare(pid);
                    status.textContent = "Revoked — Sentinel deleted its copy and revoked " +
                        out.revokedKeys + " QR key(s). Loaded copies stay governed by their view window.";
                    await renderKeys();
                } catch (e) { status.textContent = e.message; }
            });
            dlg.querySelector("[data-load-go]").addEventListener("click", async () => {
                status.textContent = "Loading from Discord…";
                try {
                    const got = await sxLoadFromDiscord(dlg.querySelector("[data-load-code]").value);
                    status.textContent = "Loaded " + (got.name || "profile") + " from Discord.";
                    sxShowStatusToast(status.textContent);
                } catch (e) { status.textContent = e.message; }
            });
            dlg.querySelector("[data-share-close]").addEventListener("click", () => dlg.close());
            dlg.addEventListener("close", () => dlg.remove());
            dlg.showModal();
            renderKeys();
            refreshClaimedKeys();
            sxFlushStewardQueue().catch((e) => { if (typeof window !== "undefined" && window.SX && typeof window.SX.sxErrLog === "function") window.SX.sxErrLog("06c-converter-pipeline.js:1234", e); });
        }
        window.SX.sxDiscordShareDialog = sxDiscordShareDialog;

