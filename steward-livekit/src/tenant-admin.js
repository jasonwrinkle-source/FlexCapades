"use strict";
/* Tenant administration mock. Server-side only: secrets are held in
   a private map, never serialized, never returned to a browser.
   Production shape mirrors voice-token.php: config lives outside
   public_html in capades.io/capades-data/voice-tenants.json
   (directory 700, file 600; template ships, real file never does). */
const crypto = require("node:crypto");
const hash = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");
const eq = (a, b) => a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

class TenantAdmin {
  #secrets = new Map(); #tenants = new Map(); #fails = new Map();
  constructor({ maxFails = 5, lockMs = 60000, now = () => Date.now() } = {}) {
    this.maxFails = maxFails; this.lockMs = lockMs; this.now = now;
  }
  register(tenantId, adminKey, config) {
    if (this.#tenants.has(tenantId)) throw new Error("tenant_exists");
    if (!config || !/^wss:\/\//.test(config.livekitUrl || ""))
      throw new Error("livekit_url_must_be_wss");
    this.#tenants.set(tenantId, { tenantId, adminKeyHash: hash(adminKey),
      livekitUrl: config.livekitUrl, caps: config.caps || {},
      revoked: false, generation: 1 });
    this.#secrets.set(tenantId, { apiKey: config.apiKey, apiSecret: config.apiSecret });
    return this.publicView(tenantId);
  }
  publicView(tenantId) { // the only shape a browser may ever see
    const t = this.#tenants.get(tenantId); if (!t) return null;
    return { tenantId, livekitUrl: t.livekitUrl, caps: t.caps,
      revoked: t.revoked, generation: t.generation };
  }
  authenticate(tenantId, adminKey) {
    const t = this.#tenants.get(tenantId);
    const f = this.#fails.get(tenantId) || { n: 0, until: 0 };
    if (f.until > this.now()) return { ok: false, error: "locked" };
    if (!t || t.revoked || !eq(hash(adminKey), t.adminKeyHash)) {
      f.n += 1; if (f.n >= this.maxFails) { f.until = this.now() + this.lockMs; f.n = 0; }
      this.#fails.set(tenantId, f);
      return { ok: false, error: "unauthorized" }; // same error, no oracle
    }
    this.#fails.delete(tenantId);
    return { ok: true, generation: t.generation };
  }
  /* Tenant isolation: a session minted for A can never read B. */
  withTenant(sessionTenantId, targetTenantId, fn) {
    if (sessionTenantId !== targetTenantId) throw new Error("tenant_isolation");
    return fn(this.publicView(targetTenantId));
  }
  rotate(tenantId, adminKey, newSecrets) {
    if (!this.authenticate(tenantId, adminKey).ok) throw new Error("unauthorized");
    this.#secrets.set(tenantId, { ...newSecrets });
    this.#tenants.get(tenantId).generation += 1; // old sessions die by generation
    return this.publicView(tenantId);
  }
  revoke(tenantId, adminKey) {
    if (!this.authenticate(tenantId, adminKey).ok) throw new Error("unauthorized");
    const t = this.#tenants.get(tenantId);
    t.revoked = true; t.generation += 1; this.#secrets.delete(tenantId);
    return this.publicView(tenantId);
  }
  toJSON() { return [...this.#tenants.keys()].map((id) => this.publicView(id)); }
}
class RateLimiter {
  constructor({ limit = 30, windowMs = 60000, now = () => Date.now() } = {}) {
    this.limit = limit; this.windowMs = windowMs; this.now = now; this.hits = new Map();
  }
  allow(key) {
    const t = this.now(), arr = (this.hits.get(key) || []).filter((x) => t - x < this.windowMs);
    if (arr.length >= this.limit) { this.hits.set(key, arr); return false; }
    arr.push(t); this.hits.set(key, arr); return true;
  }
}
module.exports = { TenantAdmin, RateLimiter };
