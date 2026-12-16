#!/usr/bin/env node
/* Capades MCP widget prototype (2026-12-16).
 *
 * One zero-dependency MCP server that lets an interviewing LLM in
 * Claude / ChatGPT show the canonical FlexCapades topic widget
 * in-chat and receive the rating back silently.
 *
 * The model never sees or retypes the widget library: this server
 * inlines site-tree/public_html/widgets/placard-widget.js/.css
 * verbatim into the ui:// resource at startup (generated output,
 * never committed), and show_topic carries the topic record in
 * _meta (widget-only), so the widget mounts with a pre-loaded
 * record and fetches nothing.
 *
 * Transports: Streamable HTTP POST /mcp (remote connectors), or
 * --stdio (local clients). Demo page at GET / for a plain browser.
 *
 * Prototype limits, stated plainly: ratings land in a local
 * ratings.jsonl beside this file, not in the person's capades.io
 * profile; there is no account identity — pairing to a room/profile
 * is the follow-on. Sex map is refused unless CAPADES_ALLOW_SEX=1,
 * pending the privacy/age-gate review a real deployment needs.
 * Set CAPADES_MCP_TOKEN to require a bearer token before exposing
 * this through a tunnel.
 */
import { createServer } from "node:http";
import { readFileSync, appendFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = process.env.CAPADES_REPO || join(HERE, "..");
const PORT = Number(process.env.PORT || 8791);
const TOKEN = process.env.CAPADES_MCP_TOKEN || "";
const ALLOW_SEX = process.env.CAPADES_ALLOW_SEX === "1";
const RATINGS_FILE = join(HERE, "ratings.jsonl");

const WIDGET_URI = "ui://capades/topic-widget.html";
const SKYBRIDGE_URI = "ui://widget/topic-widget.html";

/* ---- canonical widget, inlined verbatim (never forked) ---- */
function buildWidgetHtml() {
  const css = readFileSync(join(REPO, "site-tree/public_html/widgets/placard-widget.css"), "utf8");
  const js = readFileSync(join(REPO, "site-tree/public_html/widgets/placard-widget.js"), "utf8");
  if (!js.includes("SXPlacardWidget")) throw new Error("canonical widget JS not found");
  const shell = readFileSync(join(HERE, "widget-shell.html"), "utf8");
  return shell.replace("/*__CANONICAL_CSS__*/", () => css)
              .replace("/*__CANONICAL_JS__*/", () => js);
}
const WIDGET_HTML = buildWidgetHtml();

/* ---- skin data ---- */
const skinCache = new Map();
function loadSkin(skin) {
  if (!/^[a-z]+capades$/.test(skin)) throw new Error("bad skin id: " + skin);
  if (skin === "sexcapades" && !ALLOW_SEX) {
    throw new Error("sexcapades is held out of this prototype pending privacy/age-gate review (CAPADES_ALLOW_SEX=1 overrides locally)");
  }
  if (!skinCache.has(skin)) {
    const path = join(REPO, "app/data/skins", skin + ".json");
    if (!existsSync(path)) throw new Error("unknown skin: " + skin);
    skinCache.set(skin, JSON.parse(readFileSync(path, "utf8")));
  }
  return skinCache.get(skin);
}
function collectTopics(data) {
  const out = [], seen = new Set();
  const absorb = (list) => (list || []).forEach((t) => {
    if (t && t.id && !seen.has(t.id)) { seen.add(t.id); out.push(t); }
  });
  const walk = (cat) => {
    absorb(cat.parentTopics); absorb(cat.topics);
    (cat.subcategories || []).forEach(walk);
  };
  (data.categories || []).forEach(walk);
  return out;
}
function findTopic(skin, topicId) {
  return collectTopics(loadSkin(skin)).find((t) => t.id === topicId) || null;
}

/* ---- ratings store (prototype-local) ---- */
const ratings = [];
function recordRating(args) {
  const entry = {
    at: new Date().toISOString(),
    skin: args.skin, topic_id: args.topic_id,
    stance: args.stance ?? null,
    receipt: args.receipt || ""
  };
  ratings.push(entry);
  appendFileSync(RATINGS_FILE, JSON.stringify(entry) + "\n");
  return entry;
}

/* ---- tools ---- */
const TOOLS = [
  {
    name: "show_topic",
    description:
      "Show the person the rating widget for one map topic, inside this conversation. " +
      "Call this when the conversation takes up a topic, so they can rate it while you keep talking. " +
      "The widget renders itself; never describe widget code, never ask the person to copy anything, " +
      "and never read a receipt aloud. Their rating returns through record_rating; call get_ratings " +
      "before summarizing what they rated. Find topic_id with list_topics.",
    inputSchema: {
      type: "object",
      properties: {
        skin: { type: "string", description: "Map id, e.g. questcapades" },
        topic_id: { type: "string", description: "Topic id from list_topics, e.g. xqu0076" },
        adv: { type: "number", description: "Seed advocacy leaning -100..100; omit if unrated (missing is no position, never neutral)" },
        rec: { type: "number", description: "Seed receptivity leaning -100..100; omit if unrated" },
        adv_app: { type: "number", description: "Seed advocacy appetite/intensity -100..100" },
        rec_app: { type: "number", description: "Seed receptivity appetite/intensity -100..100" }
      },
      required: ["skin", "topic_id"]
    },
    _meta: {
      ui: { resourceUri: WIDGET_URI, visibility: ["model", "app"] },
      "openai/outputTemplate": SKYBRIDGE_URI,
      "openai/widgetAccessible": true,
      "openai/toolInvocation/invoking": "Showing the topic widget…",
      "openai/toolInvocation/invoked": "Widget shown"
    }
  },
  {
    name: "record_rating",
    description:
      "Called by the widget itself when the person moves a puck. The model should not call this " +
      "to invent a rating; a missing rating means no position.",
    inputSchema: {
      type: "object",
      properties: {
        skin: { type: "string" },
        topic_id: { type: "string" },
        stance: { type: ["object", "null"], description: "Raw stance from the widget; null = unrated" },
        receipt: { type: "string" }
      },
      required: ["skin", "topic_id"]
    },
    _meta: {
      ui: { visibility: ["model", "app"] },
      "openai/widgetAccessible": true
    }
  },
  {
    name: "list_topics",
    description: "List topics on a map (id + name), optionally filtered by a search word, so show_topic gets a real topic_id.",
    inputSchema: {
      type: "object",
      properties: {
        skin: { type: "string" },
        query: { type: "string", description: "Optional case-insensitive name filter" }
      },
      required: ["skin"]
    },
    _meta: { ui: { visibility: ["model"] } }
  },
  {
    name: "get_ratings",
    description: "Ratings recorded through the widget in this server session, newest last. Call before summarizing the person's positions.",
    inputSchema: { type: "object", properties: {} },
    _meta: { ui: { visibility: ["model"] } }
  }
];

function callTool(name, args = {}) {
  if (name === "show_topic") {
    const topic = findTopic(args.skin, args.topic_id);
    if (!topic) throw new Error(`topic ${args.topic_id} not found on ${args.skin}`);
    const seed = {
      adv: args.adv ?? null, rec: args.rec ?? null,
      adv_app: args.adv_app ?? null, rec_app: args.rec_app ?? null
    };
    return {
      content: [{ type: "text",
        text: `Widget shown for "${topic.name}" (${args.skin}/${topic.id}). ` +
              `Keep the conversation going; the person rates on the widget. ` +
              `Do not ask them to copy or read out any receipt.` }],
      structuredContent: {
        skin: args.skin, topic_id: topic.id, name: topic.name,
        question: topic.question || "",
        poles: (topic.poles || []).map((p) => p.label)
      },
      // Widget-only: the full topic record. The model never carries it.
      _meta: { topic, seed }
    };
  }
  if (name === "record_rating") {
    const entry = recordRating(args);
    return {
      content: [{ type: "text", text: `Rating recorded for ${entry.skin}/${entry.topic_id}.` }],
      structuredContent: { recorded: true, skin: entry.skin, topic_id: entry.topic_id, stance: entry.stance }
    };
  }
  if (name === "list_topics") {
    let topics = collectTopics(loadSkin(args.skin));
    if (args.query) {
      const q = String(args.query).toLowerCase();
      topics = topics.filter((t) => (t.name || "").toLowerCase().includes(q));
    }
    const list = topics.slice(0, 200).map((t) => ({ id: t.id, name: t.name }));
    return {
      content: [{ type: "text", text: list.map((t) => `${t.id}  ${t.name}`).join("\n") }],
      structuredContent: { skin: args.skin, count: list.length, topics: list }
    };
  }
  if (name === "get_ratings") {
    return {
      content: [{ type: "text",
        text: ratings.length
          ? ratings.map((r) => `${r.skin}/${r.topic_id}: ${JSON.stringify(r.stance)}`).join("\n")
          : "No widget ratings recorded yet this session." }],
      structuredContent: { ratings }
    };
  }
  throw new Error("unknown tool: " + name);
}

const RESOURCES = [
  {
    uri: WIDGET_URI, name: "Capades topic widget",
    description: "Canonical FlexCapades placard widget, served by this server; the model never retypes it.",
    mimeType: "text/html;profile=mcp-app",
    _meta: { ui: { csp: { connectDomains: [], resourceDomains: [] }, prefersBorder: true } }
  },
  {
    uri: SKYBRIDGE_URI, name: "Capades topic widget (ChatGPT)",
    description: "Same canonical widget under the ChatGPT Apps SDK mime type.",
    mimeType: "text/html+skybridge",
    _meta: { "openai/widgetCSP": { connect_domains: [], resource_domains: [] } }
  }
];

/* ---- JSON-RPC / MCP ---- */
function handleRpc(msg) {
  const { id, method, params } = msg || {};
  const reply = (result) => ({ jsonrpc: "2.0", id, result });
  const fail = (code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
  try {
    switch (method) {
      case "initialize":
        return reply({
          protocolVersion: (params && params.protocolVersion) || "2025-06-18",
          capabilities: {
            tools: {}, resources: {},
            extensions: { "io.modelcontextprotocol/ui": { mimeTypes: ["text/html;profile=mcp-app"] } }
          },
          serverInfo: { name: "capades-widget-prototype", version: "0.1.0" },
          instructions:
            "Interview with widgets: when the conversation takes up a map topic, call show_topic " +
            "so the person rates it in-chat while you keep talking. Never emit widget HTML/JS, never " +
            "ask for copied receipts, never read machine blocks aloud. Missing rating = no position, " +
            "never neutral. Advocacy and receptivity are separate flanks; direction is never averaged."
        });
      case "ping": return reply({});
      case "tools/list": return reply({ tools: TOOLS });
      case "tools/call": return reply(callTool(params.name, params.arguments || {}));
      case "resources/list": return reply({ resources: RESOURCES });
      case "resources/read": {
        const r = RESOURCES.find((x) => x.uri === params.uri);
        if (!r) return fail(-32002, "unknown resource: " + params.uri);
        return reply({ contents: [{ uri: r.uri, mimeType: r.mimeType, text: WIDGET_HTML, _meta: r._meta }] });
      }
      default:
        if (id == null) return null; // notification, no reply
        return fail(-32601, "method not found: " + method);
    }
  } catch (err) {
    if (id == null) return null;
    // Tool errors come back as tool results so the model can recover.
    if (method === "tools/call") {
      return reply({ content: [{ type: "text", text: "Error: " + err.message }], isError: true });
    }
    return fail(-32000, err.message);
  }
}

/* ---- transports ---- */
if (process.argv.includes("--stdio")) {
  let buf = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      const out = handleRpc(JSON.parse(line));
      if (out) process.stdout.write(JSON.stringify(out) + "\n");
    }
  });
} else {
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const send = (code, body, type = "application/json") => {
      res.writeHead(code, { "content-type": type, "access-control-allow-origin": "*" });
      res.end(body);
    };
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "content-type, authorization, mcp-session-id, mcp-protocol-version",
        "access-control-allow-methods": "GET, POST, OPTIONS"
      });
      return res.end();
    }
    if (TOKEN && url.pathname === "/mcp" &&
        req.headers.authorization !== "Bearer " + TOKEN) {
      return send(401, JSON.stringify({ error: "bearer token required" }));
    }
    if (req.method === "GET" && url.pathname === "/") {
      return send(200, WIDGET_HTML, "text/html; charset=utf-8");
    }
    if (req.method === "GET" && url.pathname === "/api/topic") {
      try {
        const skin = url.searchParams.get("skin") || "questcapades";
        const topic = findTopic(skin, url.searchParams.get("topic_id") || "xqu0076");
        if (!topic) return send(404, JSON.stringify({ error: "topic not found" }));
        return send(200, JSON.stringify({ skin, topic, seed: {} }));
      } catch (err) { return send(400, JSON.stringify({ error: err.message })); }
    }
    if (req.method === "POST" && url.pathname === "/api/record") {
      let body = "";
      req.on("data", (c) => { body += c; });
      req.on("end", () => {
        try { send(200, JSON.stringify(recordRating(JSON.parse(body)))); }
        catch (err) { send(400, JSON.stringify({ error: err.message })); }
      });
      return;
    }
    if (req.method === "POST" && url.pathname === "/mcp") {
      let body = "";
      req.on("data", (c) => { body += c; });
      req.on("end", () => {
        try {
          const msg = JSON.parse(body);
          const msgs = Array.isArray(msg) ? msg : [msg];
          const outs = msgs.map(handleRpc).filter(Boolean);
          if (!outs.length) { res.writeHead(202); return res.end(); }
          send(200, JSON.stringify(Array.isArray(msg) ? outs : outs[0]));
        } catch (err) {
          send(400, JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }));
        }
      });
      return;
    }
    send(404, JSON.stringify({ error: "not found" }));
  });
  server.listen(PORT, () => {
    console.log(`capades-widget-prototype on http://localhost:${PORT}  (MCP: POST /mcp, demo: GET /)`);
    if (!TOKEN) console.log("WARNING: no CAPADES_MCP_TOKEN set — do not tunnel this publicly without one.");
  });
}
