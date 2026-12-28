/* PHP behavior harness (refactor Phase 2, slice B, 2026-12-21).
   Generalizes the disposable-tree pattern from
   tests/interaction-runtime.php — copy the PHP under test into a
   throwaway tree, never open a real store — from one library to
   whole entry points: the MCP dispatcher and the hosted API
   endpoints, executed for real through PHP's built-in server on
   loopback. No network beyond 127.0.0.1 (allow_url_fopen=0 makes
   outbound fetches fail closed), no real secrets: fixture config
   is seeded inside the disposable tree only.

   The tree mirrors the production layout because the endpoints
   resolve their private/data directories relative to __DIR__:
     <tmp>/domains/capades.io/public_html/mcp-server/*.php
     <tmp>/domains/capades.io/public_html/hosted/counter.php
     <tmp>/domains/capades.io/public_html/hosted/api/*.php
     <tmp>/domains/capades.io/mcp-private/   (lib.php: ../../)
     <tmp>/domains/capades.io/capades-data/  (voice-token canonical)
     <tmp>/domains/capades-data/             (stats DB, voice legacy)
   Copying the WHOLE mcp-server/ directory matters: lib.php require_once's
   fifteen sibling modules, and interaction-runtime.php's two-file
   copy list is exactly how that script silently broke. */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const { ROOT, phpBin } = require("./shared.cjs");

/* Same contract as mcp-php-parse.test.cjs: fail, never silently
   skip, when php is absent. A lane genuinely without php may set
   CAP_ALLOW_NO_PHP=1 explicitly; CI never does. Returns the php
   binary path, or null when waived. */
function requirePhp() {
  const php = phpBin();
  const probe = spawnSync(php, ["-v"], { encoding: "utf8" });
  if (probe.error && probe.error.code === "ENOENT") {
    assert.strictEqual(process.env.CAP_ALLOW_NO_PHP, "1",
      `php binary '${php}' not found: install php or set PHP_BIN ` +
      `(CAP_ALLOW_NO_PHP=1 only on a lane genuinely without php; ` +
      `PHP behavior must not ship unexecuted again)`);
    return null;
  }
  assert.strictEqual(probe.status, 0,
    `php -v failed: ${probe.stdout}${probe.stderr}`);
  const ext = spawnSync(php, ["-r",
    "exit(class_exists('SQLite3') && " +
    "function_exists('openssl_encrypt') ? 0 : 1);"],
    { encoding: "utf8" });
  if (ext.status !== 0) {
    assert.strictEqual(process.env.CAP_ALLOW_NO_PHP, "1",
      `php '${php}' lacks the sqlite3/openssl extensions the ` +
      `hosted endpoints require (CAP_ALLOW_NO_PHP=1 only on a ` +
      `lane genuinely without a usable php)`);
    return null;
  }
  return php;
}

const HOSTED_API = ["voice-token.php", "completion.php",
  "histogram.php", "rung_times.php"];
/* Phase 2 slice C: every hosted endpoint (and counter.php) loads
   api/bootstrap.php; relay.php also loads clock-lib.php. Always
   copy both, whatever endpoint list a caller passes. */
const HOSTED_API_ALWAYS = ["bootstrap.php", "clock-lib.php",
  "voice-token-lib.php", "voice-typed-asks-lib.php",
  "voice-token-store-lib.php",
  "voice-token-session-actions-lib.php",
  "voice-token-facilitator-actions-lib.php",
  "voice-token-private-actions-lib.php"];

function copyInto(srcDir, dstDir, files) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const file of files) {
    fs.copyFileSync(path.join(srcDir, file), path.join(dstDir, file));
  }
}

/* Build the disposable production-shaped tree. `hostedApi` names
   the hosted/api endpoints to copy; the whole mcp/ directory is
   always copied (see header). Nothing outside the tree is read
   at request time except the copied sources themselves. */
function makeDisposableTree(hostedApi = HOSTED_API) {
  const root = fs.mkdtempSync(
    path.join(os.tmpdir(), "capades-php-harness-"));
  const domain = path.join(root, "domains", "capades.io");
  const docroot = path.join(domain, "public_html");
  const mcpSrc = path.join(ROOT, "site-tree/public_html/mcp-server");
  copyInto(mcpSrc, path.join(docroot, "mcp-server"),
    fs.readdirSync(mcpSrc).filter((f) => f.endsWith(".php")));
  const hostedSrc = path.join(ROOT, "site-tree/public_html/hosted");
  copyInto(hostedSrc, path.join(docroot, "hosted"), ["counter.php"]);
  copyInto(path.join(hostedSrc, "api"),
    path.join(docroot, "hosted", "api"),
    [...new Set([...hostedApi, ...HOSTED_API_ALWAYS])]);
  const tree = {
    root,
    docroot,
    privateDir: path.join(domain, "mcp-private"),
    canonicalDataDir: path.join(domain, "capades-data"),
    legacyDataDir: path.join(root, "domains", "capades-data"),
  };
  for (const dir of [tree.privateDir, tree.canonicalDataDir,
    tree.legacyDataDir]) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  tree.cleanup = () => {
    if (process.env.CAP_KEEP_PHP_HARNESS_TREE === "1") {
      console.log(`php-harness tree kept at ${root}`);
      return;
    }
    assert.ok(root.startsWith(os.tmpdir()) &&
      path.basename(root).startsWith("capades-php-harness-"),
      `refusing to delete non-harness tree ${root}`);
    fs.rmSync(root, { recursive: true, force: true });
  };
  return tree;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

/* One loopback request against the disposable server. Returns
   {status, headers, text, json} with json null when the body is
   not JSON (e.g. a 304 or a PHP fatal page — tests assert). */
async function request(base, urlPath, opts = {}) {
  const headers = { connection: "close", ...(opts.headers || {}) };
  let body;
  if (opts.json !== undefined) {
    headers["content-type"] = "application/json";
    body = typeof opts.json === "string"
      ? opts.json : JSON.stringify(opts.json);
  } else if (opts.form !== undefined) {
    headers["content-type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams(opts.form).toString();
  }
  const res = await fetch(base + urlPath, {
    method: opts.method || (body === undefined ? "GET" : "POST"),
    headers, body,
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* asserted by caller */ }
  return { status: res.status, headers: res.headers, text, json };
}

/* Start `php -S` on an ephemeral loopback port serving the
   disposable docroot. Retries the free-port race a few times;
   readiness is a real request (counter.php answers 405 to GET),
   never a sleep-and-hope. */
async function startPhpServer(php, tree) {
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const port = await freePort();
    const base = `http://127.0.0.1:${port}`;
    const proc = spawn(php, [
      "-d", "allow_url_fopen=0",
      "-d", "display_errors=1",
      "-d", `error_log=${path.join(tree.root, "php-error.log")}`,
      "-S", `127.0.0.1:${port}`,
      "-t", tree.docroot,
    ], {
      env: { PATH: process.env.PATH || "", TMPDIR: tree.root },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let log = "";
    proc.stdout.on("data", (d) => { log += d; });
    proc.stderr.on("data", (d) => { log += d; });
    const deadline = Date.now() + 10000;
    let ready = false;
    while (Date.now() < deadline && proc.exitCode === null) {
      try {
        const r = await request(base, "/hosted/counter.php");
        if (r.status === 405) { ready = true; break; }
      } catch { /* not up yet */ }
      await new Promise((r) => setTimeout(r, 50));
    }
    if (ready) {
      return {
        base,
        log: () => log,
        async stop() {
          if (proc.exitCode !== null) return;
          proc.kill("SIGTERM");
          await Promise.race([
            new Promise((r) => proc.once("exit", r)),
            new Promise((r) => setTimeout(r, 3000)),
          ]);
          if (proc.exitCode === null) proc.kill("SIGKILL");
        },
      };
    }
    lastError = new Error(
      `php -S did not become ready on ${base}: ${log}`);
    proc.kill("SIGKILL");
  }
  throw lastError;
}

/* Run a tests/*.php fixture script (e.g. the seed) against the
   disposable tree and return its stdout. */
function runPhpScript(php, scriptRel, args) {
  const r = spawnSync(php, [path.join(ROOT, scriptRel), ...args],
    { encoding: "utf8", timeout: 30000 });
  assert.strictEqual(r.status, 0,
    `${scriptRel} failed: ${r.stdout}${r.stderr}`);
  return r.stdout;
}

module.exports = {
  requirePhp, makeDisposableTree, startPhpServer, request,
  runPhpScript, HOSTED_API,
};
