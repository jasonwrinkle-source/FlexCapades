// Reason quality inset (Jason, 2026-12-27): every pole-tip reason
// carries a little "§ Sourced" / "✎ Draft" inset; tap, hover, or
// focus on the inset shows the source. Sourced only when a
// citation can actually be shown (recorded on the reason or in
// the skin's citation sidecar) — the source field alone never
// earns it, so uncited "research" reads Draft, and hypothesis
// classes are Draft outright. Word + icon + border style carry
// the distinction, never colour alone.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync, existsSync } = require("node:fs");
const vm = require("node:vm");

const js = readFileSync(
  "site-tree/public_html/widgets/placard-widget.js", "utf8");
const css = readFileSync(
  "site-tree/public_html/widgets/placard-widget.css", "utf8");

function loadWidget() {
  const sandbox = { window: {}, console };
  vm.createContext(sandbox);
  vm.runInContext(js, sandbox);
  return sandbox.window.SXPlacardWidget;
}
const q = loadWidget().reasonQuality;
assert.equal(typeof q, "function", "reasonQuality exported");

test("sourced only with a showable citation", () => {
  const cite = { citation: "Doe 2020, A Study",
    url: "https://example.org/study" };
  let r = q({ source: "research" }, cite, "loaded");
  assert.equal(r.kind, "sourced");
  assert.equal(r.label, "Sourced");
  assert.equal(r.citation, "Doe 2020, A Study");
  assert.equal(r.url, "https://example.org/study");

  // The honesty core: "research" with no stored citation is a
  // draft, not sourced.
  r = q({ source: "research" }, null, "loaded");
  assert.equal(r.kind, "draft");
  assert.match(r.detail, /no stored citation yet/);
  assert.match(r.detail, /unverified/);

  r = q({ source: "holder-voice-source" }, null, "loaded");
  assert.equal(r.kind, "draft");

  // URL recorded on the reason itself is showable.
  r = q({ source: "holder-voice: https://example.org/post" },
    null, "loaded");
  assert.equal(r.kind, "sourced");
  assert.equal(r.url, "https://example.org/post");
  assert.match(r.detail, /holder voice/);
});

test("hypothesis classes are draft outright, never cited", () => {
  const cite = { citation: "Should not be shown", url: null };
  for (const reason of [
    { source: "hypothesis" },
    { source: "design-hypothesis" },
    { source: "design-hypothesis: design-hypothesis" },
    // Responsa shape: source says research, basis says otherwise.
    { source: "research", basis: "design hypothesis",
      evidenceKey: "M" },
  ]) {
    const r = q(reason, cite, "loaded");
    assert.equal(r.kind, "draft", JSON.stringify(reason));
    assert.equal(r.citation, null);
    assert.match(r.detail, /design hypothesis/);
  }
  const un = q(
    { source: "unverified: https://example.org/maybe" },
    cite, "loaded");
  assert.equal(un.kind, "draft");
  assert.match(un.detail, /not verified/);
  assert.equal(un.url, "https://example.org/maybe",
    "candidate shown, labelled unverified");
});

test("caveats ride with sourced labels", () => {
  const cite = { citation: "X", url: "https://example.org/x" };
  assert.match(
    q({ source: "source-informed-inference" }, cite, "loaded")
      .detail,
    /inferred from sources, not a direct holder quote/);
  assert.match(
    q({ source: "context-only: https://example.org/x" },
      null, "loaded").detail,
    /context — not holder voice/);
  assert.match(
    q({ source: "holder-voice-source" }, cite, "loaded").detail,
    /holder voice/);
});

test("pending and unavailable never guess sourced or draft", () => {
  let r = q({ source: "research" }, null, "pending");
  assert.equal(r.kind, "checking");
  assert.equal(r.label, "Source…");
  r = q({ source: "research" }, null, "unavailable");
  assert.equal(r.kind, "unavailable");
  assert.equal(r.label, "Source?");
  assert.match(r.detail, /not verified here/);
  // Unknown / missing source classes default to draft.
  assert.equal(q({ source: "vibes" }, null, "loaded").kind,
    "draft");
  assert.equal(q({}, null, "loaded").kind, "draft");
  assert.equal(q(null, null, "loaded").kind, "draft");
});

test("inset wiring: sibling button, tap/hover/focus, aria", () => {
  assert.ok(js.includes('"pw-tip-reason-quality is-"'),
    "inset element");
  assert.ok(js.includes('row.appendChild(b)'),
    "reason button in row");
  assert.ok(js.includes('row.appendChild(inset)'),
    "inset is a sibling, never nested in the reason button");
  assert.ok(!js.includes("b.appendChild(inset)"),
    "no nested button");
  for (const ev of ["click", "mouseenter", "mouseleave",
      "focus", "focusout", "keydown"]) {
    assert.ok(js.includes('addEventListener("' + ev + '"'),
      ev + " handler");
  }
  assert.ok(js.includes('"Escape"'), "Escape closes");
  assert.ok(js.includes('setAttribute("aria-expanded"'),
    "aria-expanded on inset");
  assert.ok(js.includes('setAttribute("aria-controls", panelId)'),
    "aria-controls points at the source panel");
  assert.ok(js.includes('"data-tip-reason-quality"'),
    "quality kind on the reason row data");
  assert.match(js, /sourced, source available from the Sourced inset/);
  assert.match(js, /draft, no stored citation/);
  // Inset tap must not tag influential: its click stops
  // propagation and never calls the toggle path.
  const insetClick = js.slice(
    js.indexOf('inset.addEventListener("click"'));
  assert.ok(insetClick.slice(0, 300)
    .includes("ev.stopPropagation()"));
  assert.ok(!insetClick.slice(0, 300)
    .includes("onReasonToggle"));
  // Citation text is DOM text, never markup.
  assert.ok(js.includes("appendLinkedText(panel, quality.citation)"));
  assert.ok(!js.includes("panel.innerHTML"));
  // Lazy sidecar fetch, same record the room Sources panel reads.
  assert.ok(js.includes('"../hosted/data/citations/" + skin'));
  assert.ok(js.includes("ensureCitations()"));
  // Pinned panel + inset focus survive tip rebuilds.
  assert.ok(js.includes("openSourceKeys"));
  assert.ok(js.includes('"data-tip-source-for"'));
});

test("not colour alone: word, icon, border style, stripes", () => {
  assert.ok(css.includes(
    ".pw button.pw-tip-reason-quality.is-sourced{border:1.5px solid"),
    "sourced solid border");
  assert.ok(css.includes(
    ".pw button.pw-tip-reason-quality.is-draft{border:1.5px dashed"),
    "draft dashed border");
  assert.ok(css.includes("repeating-linear-gradient"),
    "draft striped fill");
  assert.ok(css.includes("is-checking") &&
    css.includes("1.5px dotted"), "checking/unavailable dotted");
  assert.ok(js.includes('label: "Sourced", icon: "§"'));
  assert.ok(js.includes('label: "Draft", icon: "✎"'));
  assert.ok(css.includes(
    ".pw-tip-reason-row.is-source-open .pw-tip-reason-source" +
    "{display:block}"), "panel shows when open");
  assert.ok(css.includes(".pw-tip-reason-source{display:none"),
    "panel hidden by default");
  assert.ok(css.includes("padding-right:96px"),
    "reason text clears the inset");
  assert.ok(css.includes(
    "button.pw-tip-reason-quality:focus-visible"),
    "visible focus ring");
});

test("census: every shipped reason classifies honestly", () => {
  let total = 0, sourced = 0, draft = 0;
  const byKind = {};
  for (const file of readdirSync("app/data/skins")
      .filter(f => f.endsWith(".json"))) {
    const skin = file.replace(/\.json$/, "");
    const citePath = "app/data/citations/" + file;
    const cites = existsSync(citePath)
      ? JSON.parse(readFileSync(citePath, "utf8")).citations || {}
      : {};
    const data = JSON.parse(
      readFileSync("app/data/skins/" + file, "utf8"));
    const walk = o => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o.reasonList)) {
        for (const r of o.reasonList) {
          total++;
          const res = q(r, cites[r.id] || null, "loaded");
          byKind[res.kind] = (byKind[res.kind] || 0) + 1;
          if (res.kind === "sourced") {
            sourced++;
            assert.ok(res.citation || res.url,
              "sourced always showable: " + r.id);
          } else {
            draft++;
            assert.equal(res.kind, "draft",
              "loaded state resolves binary: " + r.id);
          }
          if (/hypothesis/.test(String(r.source)) ||
              /design hypothesis/i.test(String(r.basis || ""))) {
            assert.equal(res.kind, "draft",
              "hypothesis never sourced: " + r.id);
          }
        }
      }
      Object.values(o).forEach(walk);
    };
    walk(data);
  }
  assert.ok(total > 18000, "census substantial: " + total);
  assert.ok(sourced > 10000, "most reasons sourced: " + sourced);
  assert.ok(draft > 1000,
    "uncited/hypothesis drafts visible, not hidden: " + draft);
  console.log("reason-quality census", total,
    JSON.stringify(byKind));
});

test("mounted widget: insets render, tap pins, hover previews, " +
    "inset never tags", async () => {
  const { mountSingle } = require(
    "./helpers/widget-dom-harness.cjs");
  const toggles = [];
  const topic = {
    id: "xtest1", name: "Test topic", type: "single",
    poles: [{ key: "give", label: "this appeals" }],
    question: "Test?",
    research: { self: { reasonList: [
      { id: "R:xtest1:self#1", text: "cited reason",
        source: "research" },
      { id: "R:xtest1:self#2", text: "uncited research reason",
        source: "research" },
      { id: "R:xtest1:self#3", text: "hypothesis reason",
        source: "hypothesis" },
    ] } },
  };
  const h = await mountSingle(
    "site-tree/public_html/widgets/placard-widget.js", {
      topic,
      mountOpts: {
        adv: 0, advApp: 0, rec: 0, recApp: 0,
        citations: { "R:xtest1:self#1": {
          citation: "Doe 2020 https://example.org/study",
          url: "https://example.org/study" } },
        onReasonToggle: r => toggles.push(r),
      },
    });
  const pole = h.root.querySelector("[data-tip-pole]");
  assert.ok(pole, "pole tip trigger");
  pole.dispatch("click", {});
  const insets = h.root.querySelectorAll(
    ".pw-tip-reason-quality");
  assert.equal(insets.length, 3, "one inset per reason");
  assert.match(insets[0].textContent, /§ Sourced/);
  assert.match(insets[1].textContent, /✎ Draft/);
  assert.match(insets[2].textContent, /✎ Draft/);
  assert.ok(insets[0].classList.contains("is-sourced"));
  assert.ok(insets[1].classList.contains("is-draft"));
  for (const inset of insets) {
    assert.equal(inset.getAttribute("aria-expanded"), "false");
    assert.ok(inset.getAttribute("aria-controls"));
    assert.ok(inset.getAttribute("aria-label"));
  }
  const rows = h.root.querySelectorAll(".pw-tip-reason-row");
  assert.equal(rows.length, 3);
  const panel = rows[0].querySelector(".pw-tip-reason-source");
  assert.match(panel.textContent, /Doe 2020/);
  const link = panel.querySelector("a");
  assert.ok(link, "citation URL is a link");
  assert.equal(link.href, "https://example.org/study");
  assert.equal(link.rel, "noopener noreferrer");
  assert.match(rows[1].querySelector(".pw-tip-reason-source")
    .textContent, /no stored citation yet/);
  assert.match(rows[2].querySelector(".pw-tip-reason-source")
    .textContent, /design hypothesis/);

  // Hover previews; leaving the row closes an unpinned panel.
  insets[0].dispatch("mouseenter", {});
  assert.ok(rows[0].classList.contains("is-source-open"));
  assert.equal(insets[0].getAttribute("aria-expanded"), "true");
  rows[0].dispatch("mouseleave", {});
  assert.ok(!rows[0].classList.contains("is-source-open"));

  // Tap pins (and does not tag influential); tap again closes.
  insets[0].dispatch("click", {});
  assert.ok(rows[0].classList.contains("is-source-open"));
  rows[0].dispatch("mouseleave", {});
  assert.ok(rows[0].classList.contains("is-source-open"),
    "pinned panel survives mouseleave");
  assert.equal(toggles.length, 0,
    "inset tap never tags the reason");
  insets[0].dispatch("click", {});
  assert.ok(!rows[0].classList.contains("is-source-open"));

  // Focus previews; Escape closes.
  insets[1].dispatch("focus", {});
  assert.ok(rows[1].classList.contains("is-source-open"));
  rows[1].dispatch("keydown", { key: "Escape" });
  assert.ok(!rows[1].classList.contains("is-source-open"));
  assert.equal(toggles.length, 0);
});

test("mounted widget: citation fetch failure reads Source?, " +
    "never a guess", async () => {
  const { mountSingle } = require(
    "./helpers/widget-dom-harness.cjs");
  const topic = {
    id: "xtest2", name: "Test topic", type: "single",
    poles: [{ key: "give", label: "this appeals" }],
    question: "Test?",
    research: { self: { reasonList: [
      { id: "R:xtest2:self#1", text: "research reason",
        source: "research" },
    ] } },
  };
  // Harness fetch rejects: pending -> unavailable.
  const h = await mountSingle(
    "site-tree/public_html/widgets/placard-widget.js", {
      topic,
      mountOpts: { adv: 0, advApp: 0, rec: 0, recApp: 0 },
    });
  h.root.querySelector("[data-tip-pole]").dispatch("click", {});
  let inset = h.root.querySelector(".pw-tip-reason-quality");
  assert.match(inset.textContent, /Source…|Source\?/);
  await new Promise(r => setTimeout(r, 20));
  inset = h.root.querySelector(".pw-tip-reason-quality");
  assert.match(inset.textContent, /§ Source\?/);
  assert.ok(inset.classList.contains("is-unavailable"));
});
