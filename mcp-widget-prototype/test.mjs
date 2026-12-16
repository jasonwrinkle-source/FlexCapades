#!/usr/bin/env node
/* Protocol test: spawns the server, speaks MCP JSON-RPC over HTTP,
   and checks the widget resource carries the canonical library
   verbatim. Run: node test.mjs */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PORT = 8799;
const server = spawn("node", [join(HERE, "server.mjs")],
  { env: { ...process.env, PORT: String(PORT) }, stdio: "pipe" });
let failures = 0;
const check = (name, ok) => {
  console.log((ok ? "PASS " : "FAIL ") + name);
  if (!ok) failures++;
};
const rpc = async (method, params, id = 1) => {
  const r = await fetch(`http://localhost:${PORT}/mcp`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params })
  });
  return r.json();
};

try {
  await new Promise((res) => server.stdout.once("data", res));

  const init = await rpc("initialize", { protocolVersion: "2025-06-18" });
  check("initialize returns serverInfo", init.result?.serverInfo?.name === "capades-widget-prototype");

  const tools = await rpc("tools/list", {});
  const show = tools.result.tools.find((t) => t.name === "show_topic");
  check("show_topic links ui resource (MCP Apps)",
    show?._meta?.ui?.resourceUri === "ui://capades/topic-widget.html");
  check("show_topic links ChatGPT outputTemplate",
    show?._meta?.["openai/outputTemplate"] === "ui://widget/topic-widget.html");
  const record = tools.result.tools.find((t) => t.name === "record_rating");
  check("record_rating is widget-accessible", record?._meta?.["openai/widgetAccessible"] === true);

  const res = await rpc("resources/read", { uri: "ui://capades/topic-widget.html" });
  const html = res.result.contents[0].text;
  const canonicalJs = readFileSync(join(HERE, "../site-tree/public_html/widgets/placard-widget.js"), "utf8");
  const canonicalCss = readFileSync(join(HERE, "../site-tree/public_html/widgets/placard-widget.css"), "utf8");
  check("widget resource inlines canonical JS verbatim", html.includes(canonicalJs));
  check("widget resource inlines canonical CSS verbatim", html.includes(canonicalCss));
  check("widget mime is mcp-app profile",
    res.result.contents[0].mimeType === "text/html;profile=mcp-app");

  const shown = await rpc("tools/call",
    { name: "show_topic", arguments: { skin: "questcapades", topic_id: "xqu0076" } });
  check("show_topic structuredContent is small (name/poles only)",
    shown.result.structuredContent.name === "Character Mortality" &&
    shown.result.structuredContent.poles.length === 3);
  check("show_topic _meta carries full topic record for widget",
    shown.result._meta.topic.id === "xqu0076" && !!shown.result._meta.topic.research);
  check("unseeded rating stays missing (no position), not neutral",
    shown.result._meta.seed.adv === null && shown.result._meta.seed.rec === null);

  const bad = await rpc("tools/call",
    { name: "show_topic", arguments: { skin: "questcapades", topic_id: "nope" } });
  check("unknown topic is a recoverable tool error", bad.result.isError === true);

  const sex = await rpc("tools/call",
    { name: "show_topic", arguments: { skin: "sexcapades", topic_id: "t0001" } });
  check("sex map held out by default", sex.result.isError === true);

  await rpc("tools/call", { name: "record_rating", arguments: {
    skin: "questcapades", topic_id: "xqu0076",
    stance: { advocacy: { "telegraphed-fair-lethality": 40, intensity: 40 },
              receptivity: { "osr-meat-grinder-danger": 20, intensity: 20 } },
    receipt: "test"
  }});
  const got = await rpc("tools/call", { name: "get_ratings", arguments: {} });
  check("record_rating round-trips through get_ratings",
    got.result.structuredContent.ratings.some((r) => r.topic_id === "xqu0076"));

  const list = await rpc("tools/call",
    { name: "list_topics", arguments: { skin: "questcapades", query: "mortality" } });
  check("list_topics finds Character Mortality",
    list.result.structuredContent.topics.some((t) => t.id === "xqu0076"));
} finally {
  server.kill();
}
console.log(failures ? `\n${failures} FAILURES` : "\nALL PASS");
process.exit(failures ? 1 : 0);
