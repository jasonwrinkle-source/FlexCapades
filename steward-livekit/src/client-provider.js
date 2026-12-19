"use strict";
/* Pinned client bundle + provider configuration + connection
   test + fallback. A bundle whose hash differs from the pin is
   never loaded; the room runs nonvoice instead. Provider keys
   are server-side only and redacted in every view. */
const crypto = require("node:crypto");
const PIN = { name: "livekit-client", version: "2.9.0",
  sha256: null }; // filled at vendoring time from the real bundle
function verifyPinnedClient(bundleBytes, pin = PIN) {
  if (!pin.sha256) return { ok: false, fallback: "nonvoice",
    reason: "client_not_vendored" };
  const got = crypto.createHash("sha256").update(bundleBytes).digest("hex");
  return got === pin.sha256 ? { ok: true, version: pin.version }
    : { ok: false, fallback: "nonvoice", reason: "client_hash_mismatch" };
}
const PROVIDERS = { anthropic: ["apiKey"], openai: ["apiKey"],
  xai: ["apiKey"], local: ["endpoint"] };
function validateProviderConfig(cfg = {}) {
  const need = PROVIDERS[cfg.provider];
  if (!need) throw new Error("unsupported_provider");
  for (const k of need) if (!cfg[k]) throw new Error("missing_" + k);
  return { provider: cfg.provider, configured: true }; // never echoes keys
}
async function connectionTest(transport, tenantView) {
  if (!tenantView || tenantView.revoked)
    return { ok: false, fallback: "nonvoice", reason: "tenant_revoked" };
  try {
    const r = await transport.ping(tenantView.livekitUrl);
    return r && r.ok ? { ok: true } :
      { ok: false, fallback: "nonvoice", reason: "unreachable" };
  } catch { return { ok: false, fallback: "nonvoice", reason: "unreachable" }; }
}
function fallbackDecision({ voiceConfigured, clientOk, limitsOk, consent }) {
  if (!voiceConfigured) return { mode: "nonvoice", reason: "voice_not_configured" };
  if (!clientOk) return { mode: "nonvoice", reason: "client_unavailable" };
  if (!limitsOk) return { mode: "nonvoice", reason: "limit_reached" };
  if (consent !== "granted") return { mode: "listen_only", reason: "mic_not_consented" };
  return { mode: "voice", reason: "ok" };
}
module.exports = { PIN, verifyPinnedClient, validateProviderConfig,
  connectionTest, fallbackDecision };
