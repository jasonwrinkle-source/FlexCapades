"use strict";
/* Scoped MCP client: JSON-RPC over HTTP to the Capades MCP server.
   The session enforces the tool allowlist and stamps room+scope on
   every call; this client only transports. Auth, when present, is an
   env-held bearer (broker/OAuth-issued), never logged. */
class McpClient {
  constructor({ url = "https://capades.io/mcp", token = null,
    fetchImpl = fetch } = {}) {
    this.url = url; this.token = token; this.fetchImpl = fetchImpl;
    this.seq = 0;
  }
  async call(tool, args = {}) {
    const r = await this.fetchImpl(this.url, { method: "POST",
      headers: { "content-type": "application/json",
        accept: "application/json, text/event-stream",
        ...(this.token ? { authorization: "Bearer " + this.token } : {}) },
      body: JSON.stringify({ jsonrpc: "2.0", id: ++this.seq,
        method: "tools/call", params: { name: tool, arguments: args } }) });
    if (!r.ok) throw new Error("mcp_http_" + r.status);
    const text = await r.text();
    let j; try { j = JSON.parse(text); } catch {
      const line = text.split("\n").find((l) => l.startsWith("data:"));
      if (!line) throw new Error("mcp_bad_response");
      j = JSON.parse(line.slice(5));
    }
    if (j.error) throw new Error("mcp_error:" +
      (j.error.message || j.error.code || "unknown"));
    return j.result;
  }
}
module.exports = { McpClient };
