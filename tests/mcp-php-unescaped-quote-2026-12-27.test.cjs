// Regression (2026-12-27): the voice-control commit added "person's"
// unescaped inside the single-quoted instructions string in mcp.php.
// Parse error -> HTTP 500 on every MCP route (bind_room -32603, room
// create/disconnect, mail). No shipped MCP PHP module may contain a
// string that ends immediately before a bare word character, which
// is the shape an unescaped quote leaves and is never valid PHP.
const fs = require("fs");
const path = require("path");
const assert = require("assert");

function unescapedQuote(text) {
  let i = 0;
  const n = text.length;
  let state = null;
  while (i < n) {
    const c = text[i];
    if (state === null) {
      if (text.startsWith("/*", i)) { state = "block"; i += 2; continue; }
      if (text.startsWith("//", i) || c === "#") {
        const j = text.indexOf("\n", i);
        i = j < 0 ? n : j;
        continue;
      }
      if (text.startsWith("<<<", i)) {
        const m = text.slice(i).match(/^<<<['"]?([A-Za-z_][A-Za-z0-9_]*)['"]?/);
        if (m) {
          const j = text.indexOf("\n", i);
          if (j < 0) return "unterminated heredoc";
          const end = text.slice(j).search(
            new RegExp("^[ \\t]*" + m[1] + "\\b", "m"));
          if (end < 0) return "unterminated heredoc";
          i = j + end + m[1].length;
          continue;
        }
      }
      if (c === "'" || c === '"') state = c;
      i += 1;
    } else if (state === "block") {
      if (text.startsWith("*/", i)) { state = null; i += 2; continue; }
      i += 1;
    } else {
      if (c === "\\") { i += 2; continue; }
      if (c === state) {
        const nxt = i + 1 < n ? text[i + 1] : "";
        if (/[A-Za-z0-9_]/.test(nxt)) {
          const line = text.slice(0, i).split("\n").length;
          return "line " + line + ": string ends " +
            JSON.stringify(text.slice(Math.max(0, i - 25), i + 1)) +
            " then bare " + JSON.stringify(nxt);
        }
        state = null;
      }
      i += 1;
    }
  }
  return state ? "unterminated " + state : null;
}

const dir = "site-tree/public_html/mcp-server";
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".php")).sort();
assert(files.includes("mcp.php"), "mcp.php present");
for (const f of files) {
  const bad = unescapedQuote(fs.readFileSync(path.join(dir, f), "utf8"));
  assert(!bad, f + ": " + bad);
}
// The scanner itself catches the original break shape.
assert(unescapedQuote("<?php $a = 'the person's hand';"),
  "scanner catches unescaped apostrophe");
assert(!unescapedQuote("<?php $a = 'the person\\'s hand'; // don't"),
  "scanner allows escaped apostrophe and comment apostrophes");
console.log("mcp-php-unescaped-quote ok (" + files.length + " modules)");
