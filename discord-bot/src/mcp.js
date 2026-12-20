// Minimal MCP client (JSON-RPC 2.0) — the MCP server remains the brain.
// Transport: HTTP endpoint (CAPADES_MCP_URL) or stdio subprocess
// (CAPADES_MCP_CMD). No credentials are created or stored here; any auth
// header comes from the operator's environment.
import { spawn } from 'node:child_process';

export class McpClient {
  constructor({ url = process.env.CAPADES_MCP_URL, cmd = process.env.CAPADES_MCP_CMD } = {}) {
    this.url = url; this.cmd = cmd; this.seq = 0; this.proc = null; this.pending = new Map();
  }
  async callTool(name, args = {}) {
    const req = { jsonrpc: '2.0', id: ++this.seq, method: 'tools/call',
      params: { name, arguments: args } };
    const res = this.url ? await this.#http(req) : await this.#stdio(req);
    if (res.error) throw new Error(`MCP ${name}: ${res.error.message ?? 'error'}`);
    const text = res.result?.content?.find(c => c.type === 'text')?.text;
    try { return text ? JSON.parse(text) : res.result; } catch { return text; }
  }
  async #http(req) {
    const headers = { 'content-type': 'application/json' };
    if (process.env.CAPADES_MCP_AUTH) headers.authorization = process.env.CAPADES_MCP_AUTH;
    const r = await fetch(this.url, { method: 'POST', headers, body: JSON.stringify(req) });
    if (!r.ok) throw new Error(`MCP HTTP ${r.status}`);
    return r.json();
  }
  #stdio(req) {
    if (!this.cmd) throw new Error('Set CAPADES_MCP_URL or CAPADES_MCP_CMD — bot does not act in lieu of the MCP server');
    if (!this.proc) {
      const [bin, ...rest] = this.cmd.split(/\s+/);
      this.proc = spawn(bin, rest, { stdio: ['pipe', 'pipe', 'inherit'] });
      let buf = '';
      this.proc.stdout.on('data', d => {
        buf += d;
        let i; while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i); buf = buf.slice(i + 1);
          if (!line.trim()) continue;
          const msg = JSON.parse(line);
          this.pending.get(msg.id)?.(msg); this.pending.delete(msg.id);
        }
      });
    }
    return new Promise(resolve => {
      this.pending.set(req.id, resolve);
      this.proc.stdin.write(JSON.stringify(req) + '\n');
    });
  }
}
