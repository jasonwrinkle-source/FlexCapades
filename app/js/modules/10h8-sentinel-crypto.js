/* ================================================================
   10h8-sentinel-crypto.js — Session room, Phase 3 seam 1
   (Jason, 2026-12-21): room-key crypto, sealing, pairwise/device
   keys, private-card opening, and relay transport, extracted
   verbatim from 10h-sentinel-room.js. No room state, no sharing
   decisions: callers decide what may be sealed and to whom.
   Loaded before 10h in the bundle; required directly under Node.
   ================================================================ */
(function () {
    "use strict";

    function create(deps) {
        var b64u = deps.b64u, unb64u = deps.unb64u,
            RELAY_PATH = deps.RELAY_PATH,
            sxLocalStore = deps.sxLocalStore;

        /* ---------- crypto: room key + sealing ---------- */
        // The room key is 32 random bytes. The join link carries it in the
        // fragment; typed-code joiners derive the same key from the key
        // phrase with PBKDF2 (salt = room code, so the short code alone
        // still reveals nothing without the phrase).
        function keyFromPhrase(phrase, code) {
            var enc = new TextEncoder();
            return crypto.subtle.importKey("raw", enc.encode(String(phrase).trim().toLowerCase()), "PBKDF2", false, ["deriveKey"])
                .then(function (base) {
                    return crypto.subtle.deriveKey(
                        { name: "PBKDF2", salt: enc.encode("capades-room:" + code), iterations: 120000, hash: "SHA-256" },
                        base, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
                });
        }
        function importRoomKey(rawB64u) {
            return crypto.subtle.importKey("raw", unb64u(rawB64u), { name: "AES-GCM" }, true, ["encrypt", "decrypt"]);
        }
        function exportRoomKey(key) {
            return crypto.subtle.exportKey("raw", key).then(b64u);
        }
        function seal(key, obj) {
            var iv = new Uint8Array(12);
            crypto.getRandomValues(iv);
            var plain = new TextEncoder().encode(JSON.stringify(obj));
            return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, plain).then(function (ct) {
                return { iv: b64u(iv.buffer), ct: b64u(ct) };
            });
        }
        function open(key, env) {
            return crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(env.iv) }, key, unb64u(env.ct))
                .then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); });
        }
        // Pairwise key to the host (host-only distribution): ECDH P-256,
        // HKDF to AES-GCM. The host's public key travels inside the sealed
        // room-info envelope; each client sends its public key in its
        // sealed join envelope.
        function makeKeyPair() {
            return crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveKey"]);
        }
        function exportPub(pair) {
            return crypto.subtle.exportKey("jwk", pair.publicKey);
        }
        function pairwiseKey(myPriv, theirPubJwk) {
            return crypto.subtle.importKey("jwk", theirPubJwk, { name: "ECDH", namedCurve: "P-256" }, false, [])
                .then(function (pub) {
                    return crypto.subtle.deriveKey(
                        { name: "ECDH", public: pub }, myPriv,
                        { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
                });
        }

        // Only public P-256 coordinates leave an endpoint. The facilitator
        // imports these same functions in its local stdio MCP process.
        function publicId(pub) {
            if (!pub || pub.kty !== "EC" || pub.crv !== "P-256" ||
                !/^[A-Za-z0-9_-]{43}$/.test(pub.x) || !/^[A-Za-z0-9_-]{43}$/.test(pub.y))
                throw new Error("Invalid session key");
            return pub.x + "." + pub.y;
        }
        function publicPoint(id) {
            var parts = String(id).split(".");
            var pub = {kty:"EC",crv:"P-256",x:parts[0],y:parts[1]};
            if (publicId(pub) !== id) throw new Error("Invalid session key");
            return pub;
        }
        async function deviceAddress(id) {
            publicPoint(id);
            var digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(id));
            return Array.from(new Uint8Array(digest),function (b) { return b.toString(16).padStart(2,"0"); }).join("");
        }
        async function deviceEndpoint() {
            var pair = await makeKeyPair();
            var id = publicId(await exportPub(pair));
            return {id:id,address:await deviceAddress(id),privateKey:pair.privateKey};
        }
        async function devicePack(local, peer, direction, id, revision, value) {
            var key = await pairwiseKey(local.privateKey,publicPoint(peer));
            var sealed = await seal(key,["ix1",local.id,peer,direction,id,revision,value]);
            return {sender:local.id,iv:sealed.iv,ct:sealed.ct};
        }
        async function deviceUnpack(local, peer, direction, id, revision, box) {
            if (!box || !local || box.sender !== peer || peer === local.id) throw new Error("Unpaired device");
            var key = await pairwiseKey(local.privateKey,publicPoint(peer));
            var data = await open(key,box);
            if (!Array.isArray(data) || data.length !== 7 || data[0] !== "ix1" ||
                data[1] !== peer || data[2] !== local.id || data[3] !== direction ||
                data[4] !== id || data[5] !== revision) throw new Error("Wrong private message");
            return data[6];
        }
        async function verificationCode(a,b) {
            publicPoint(a); publicPoint(b);
            var input = new TextEncoder().encode(JSON.stringify(["capades-verify-v1"].concat([a,b].sort())));
            var bytes = new Uint8Array(await crypto.subtle.digest("SHA-256",input));
            return Array.from(bytes.slice(0,16),function(v){return v.toString(16).padStart(2,"0");}).join("").match(/.{4}/g).join(" ");
        }
        async function openPrivateCards(x, cards) {
            var items = [];
            for (var c of cards) {
                if (!c.box || !x.endpoint) throw new Error("Encrypted cards required");
                var peer = x.peer || c.box.sender;
                var rev = c.status === "closed" ? c.revision-1 : c.revision;
                var body = await deviceUnpack(x.endpoint,peer,"card",c.id,rev,c.box);
                if (!body || typeof body.title !== "string" || typeof body.text !== "string" ||
                    !Array.isArray(body.rows) || body.rows.length>16 || !body.rows.every(function(row){return typeof row==="string";}) ||
                    !["card","dashboard","timeline","map","question","choice","allocation","discovery"].includes(body.kind))
                    throw new Error("Unreadable private card");
                if (!x.peer) {
                    x.peer = peer;
                    x.verify = await verificationCode(x.endpoint.id,peer);
                }
                items.push({id:c.id,revision:c.revision,answered:c.answered,status:c.status,
                    released:[],release:"immediate",kind:body.kind,title:body.title,text:body.text,
                    budget:body.budget,rows:body.rows,points:body.points,reply_key:peer});
            }
            return items;
        }

        /* ---------- relay transport ---------- */
        function relayUrl() {
            try {
                var override = window.localStorage && sxLocalStore().get("sxSentinelRelayUrl");
                if (override) return override;
            } catch (e) { /* storage may be unavailable */ }
            try {
                return new URL(RELAY_PATH, window.location.href).href;
            } catch (e) { return RELAY_PATH; }
        }
        function relay(body) {
            /* Never throw synchronously: every caller chains
               .catch on the returned promise. */
            try {
            return fetch(relayUrl(), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body)
            }).then(function (r) {
                return r.json().catch(function () { return { ok: false, error: "Relay reply was not readable." }; })
                    .then(function (j) { j._status = r.status; return j; });
            });
            } catch (e) { return Promise.reject(e); }
        }

        return {
            keyFromPhrase: keyFromPhrase,
            importRoomKey: importRoomKey,
            exportRoomKey: exportRoomKey,
            seal: seal, open: open,
            makeKeyPair: makeKeyPair, exportPub: exportPub,
            pairwiseKey: pairwiseKey,
            publicId: publicId, publicPoint: publicPoint,
            deviceAddress: deviceAddress,
            deviceEndpoint: deviceEndpoint,
            devicePack: devicePack, deviceUnpack: deviceUnpack,
            verificationCode: verificationCode,
            openPrivateCards: openPrivateCards,
            relayUrl: relayUrl, relay: relay
        };
    }
    var api = { create: create };
    if (typeof window !== "undefined") window.__SX_SENTINEL_CRYPTO = api;
    if (typeof globalThis !== "undefined") globalThis.__SX_SENTINEL_CRYPTO = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
