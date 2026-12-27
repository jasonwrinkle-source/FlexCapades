// Minimal DOM harness for the canonical placard widget (no jsdom
// in this repo): just enough element/selector/event surface to
// mount the real widget bytes in a vm, dispatch pointer drags,
// and read back puck geometry/colour, receipt and onChange.
// Layout is stubbed deterministically: stage 360x264, vertical
// track x=176..184, y=22..242 (the CSS single-pole geometry).
"use strict";
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

const VOID = new Set(["input", "br", "img", "hr", "meta", "link"]);

function parseAttrs(s, el) {
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(s))) {
    const v = m[2] != null ? m[2] : m[3] != null ? m[3] : m[4] != null ? m[4] : "";
    el.setAttribute(m[1], v);
  }
}

class El {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.attributes = {};
    this._text = "";
    this._listeners = {};
    this.dataset = {};
    this.hidden = false;
    this.disabled = false;
    this.isConnected = true;
    const self = this;
    this.style = {
      _props: {},
      setProperty(k, v) { this._props[k] = String(v); },
      getPropertyValue(k) { return this._props[k] || ""; },
    };
    this.classList = {
      _set: new Set(),
      add(...cs) { cs.forEach((c) => this._set.add(c)); self._syncClass(); },
      remove(...cs) { cs.forEach((c) => this._set.delete(c)); self._syncClass(); },
      toggle(c, force) {
        const on = force == null ? !this._set.has(c) : !!force;
        if (on) this._set.add(c); else this._set.delete(c);
        self._syncClass();
        return on;
      },
      contains(c) { return this._set.has(c); },
    };
  }
  _syncClass() { this.attributes.class = [...this.classList._set].join(" "); }
  set className(v) {
    this.classList._set = new Set(String(v).split(/\s+/).filter(Boolean));
    this._syncClass();
  }
  get className() { return this.attributes.class || ""; }
  setAttribute(k, v) {
    this.attributes[k] = String(v);
    if (k === "class") this.classList._set = new Set(String(v).split(/\s+/).filter(Boolean));
    if (k === "hidden") this.hidden = true;
    if (k.startsWith("data-")) {
      const key = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      this.dataset[key] = String(v);
    }
  }
  getAttribute(k) { return k in this.attributes ? this.attributes[k] : null; }
  removeAttribute(k) { delete this.attributes[k]; if (k === "hidden") this.hidden = false; }
  hasAttribute(k) { return k in this.attributes; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) {
    this.children = this.children.filter((x) => x !== c);
    c.parentNode = null;
    return c;
  }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  replaceWith(c) {
    const p = this.parentNode;
    if (!p) return;
    p.children[p.children.indexOf(this)] = c;
    c.parentNode = p;
  }
  insertAdjacentHTML() {}
  get firstChild() { return this.children[0] || null; }
  get firstElementChild() { return this.children[0] || null; }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join("");
  }
  set innerHTML(html) {
    this.children = [];
    this._text = "";
    this._html = String(html);
    parseInto(this, String(html));
  }
  get innerHTML() { return this._html || ""; }
  addEventListener(type, fn) {
    (this._listeners[type] = this._listeners[type] || []).push(fn);
  }
  removeEventListener(type, fn) {
    const l = this._listeners[type] || [];
    this._listeners[type] = l.filter((f) => f !== fn);
  }
  dispatch(type, ev) {
    ev = ev || {};
    ev.type = type;
    if (!ev.target) ev.target = this;
    ev.currentTarget = this;
    ev.preventDefault = ev.preventDefault || (() => { ev.defaultPrevented = true; });
    ev.stopPropagation = ev.stopPropagation || (() => { ev._stopped = true; });
    (this._listeners[type] || []).slice().forEach((fn) => fn(ev));
    return ev;
  }
  focus() {}
  blur() {}
  select() {}
  setPointerCapture() {}
  matches(sel) { return matchCompound(this, sel.trim()); }
  closest(sel) {
    let el = this;
    while (el) {
      if (el instanceof El && matchCompound(el, sel.trim())) return el;
      el = el.parentNode;
    }
    return null;
  }
  contains(other) {
    let el = other;
    while (el) { if (el === this) return true; el = el.parentNode; }
    return false;
  }
  querySelectorAll(sel) {
    const out = [];
    const groups = sel.split(",").map((s) => s.trim()).filter(Boolean);
    const walk = (el) => {
      el.children.forEach((c) => {
        if (groups.some((g) => matchChain(c, g))) out.push(c);
        walk(c);
      });
    };
    walk(this);
    out.forEach = Array.prototype.forEach.bind(out);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  get clientWidth() {
    if (this.classList.contains("pw-xs-stage")) return 360;
    if (this.classList.contains("pw-xs-arm")) return 192;
    return 360;
  }
  get clientHeight() {
    if (this.classList.contains("pw-xs-stage")) return 264;
    if (this.classList.contains("pw-xs-arm")) return 78;
    return 264;
  }
  get offsetWidth() { return this.clientWidth; }
  // Canvas stub for polygon/radar shapes: records stroke
  // style/width and arc (handle) calls so tests can observe
  // which flank the stage emphasises after a selector switch.
  getContext() {
    if (!this._ctx) {
      const ops = this._ctxOps = [];
      const ctx = {
        lineWidth: 1, strokeStyle: "", fillStyle: "", globalAlpha: 1,
        clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
        closePath() {}, fill() {}, save() {}, restore() {}, clip() {},
        drawImage() {}, fillRect() {}, strokeRect() {}, setLineDash() {},
        putImageData() {},
        createImageData(w, h) {
          return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
        },
        stroke() {
          ops.push({ op: "stroke", lineWidth: ctx.lineWidth,
                     strokeStyle: ctx.strokeStyle });
        },
        arc(x, y, r) { ops.push({ op: "arc", x, y, r }); },
      };
      this._ctx = ctx;
    }
    return this._ctx;
  }
  getBoundingClientRect() {
    const cls = this.classList;
    if (cls.contains("pw-xs-track")) {
      return { left: 176, top: 22, width: 8, height: 220, right: 184, bottom: 242 };
    }
    if (cls.contains("pw-xs-stage")) {
      return { left: 0, top: 0, width: 360, height: 264, right: 360, bottom: 264 };
    }
    if (cls.contains("pw-xs-puck") || cls.contains("pw-xs-ghost-puck")) {
      const cx = puckCenterX(this), cy = puckCenterY(this);
      const w = cls.contains("pw-xs-puck") ? 34 : 30;
      return { left: cx - w / 2, top: cy - w / 2, width: w, height: w,
               right: cx + w / 2, bottom: cy + w / 2 };
    }
    return { left: 0, top: 0, width: 360, height: 264, right: 360, bottom: 264 };
  }
}

function puckCenterX(el) {
  const left = String(el.style.left || "50%");
  let m = /calc\(50% \+ (-?[\d.]+)px\)/.exec(left);
  if (m) return 180 + parseFloat(m[1]);
  m = /calc\(50% - ([\d.]+)px\)/.exec(left);
  if (m) return 180 - parseFloat(m[1]);
  if (left.endsWith("%")) return parseFloat(left) / 100 * 360;
  // Legacy single-pole: fixed flank offsets in the transform.
  const t = String(el.style.transform || "");
  if (t.includes("- 21px")) return 180 - 21;
  if (t.includes("+ 21px")) return 180 + 21;
  return 180 + (parseFloat(el.style.marginLeft) || 0);
}
function puckCenterY(el) {
  const top = String(el.style.top || "50%");
  if (top.endsWith("%")) return parseFloat(top) / 100 * 264;
  return parseFloat(top) || 132;
}

function matchCompound(el, sel) {
  // tag, .class, [attr], [attr="v"], :not(...) unsupported (unused here)
  let rest = sel;
  const tag = /^[a-zA-Z][\w-]*/.exec(rest);
  if (tag) {
    if (el.tagName !== tag[0].toUpperCase()) return false;
    rest = rest.slice(tag[0].length);
  }
  while (rest) {
    let m;
    if ((m = /^\.([\w-]+)/.exec(rest))) {
      if (!el.classList.contains(m[1])) return false;
    } else if ((m = /^\[([\w-]+)(?:="([^"]*)")?\]/.exec(rest))) {
      const v = el.getAttribute(m[1]);
      if (v == null) return false;
      if (m[2] != null && v !== m[2]) return false;
    } else return false;
    rest = rest.slice(m[0].length);
  }
  return true;
}
function matchChain(el, sel) {
  const parts = sel.split(/\s+/).filter(Boolean);
  if (!matchCompound(el, parts[parts.length - 1])) return false;
  let cur = el.parentNode;
  for (let i = parts.length - 2; i >= 0; i--) {
    let found = false;
    while (cur) {
      if (cur instanceof El && matchCompound(cur, parts[i])) { found = true; cur = cur.parentNode; break; }
      cur = cur.parentNode;
    }
    if (!found) return false;
  }
  return true;
}

function parseInto(root, html) {
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[5] != null) {
      if (m[5].trim()) stack[stack.length - 1]._text += m[5];
      continue;
    }
    const tag = m[2].toLowerCase();
    if (m[1] === "/") {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tagName === tag.toUpperCase()) { stack.length = i; break; }
      }
      continue;
    }
    const el = new El(tag);
    parseAttrs(m[3] || "", el);
    if (el.hasAttribute("hidden")) el.hidden = true;
    stack[stack.length - 1].appendChild(el);
    if (!VOID.has(tag) && m[4] !== "/") stack.push(el);
  }
}

// Load widget bytes into a fresh vm with a fresh document/window
// (fresh-profile state: nothing carried between mounts).
function loadWidget(srcPath) {
  const src = readFileSync(srcPath, "utf8");
  const winListeners = {};
  const document = {
    createElement: (tag) => new El(tag),
    createTextNode: (text) => {
      const el = new El("#text");
      el._text = String(text);
      return el;
    },
    addEventListener: () => {},
    activeElement: null,
    execCommand: () => false,
  };
  const window = {
    innerWidth: 400,
    innerHeight: 800,
    addEventListener(type, fn) {
      (winListeners[type] = winListeners[type] || []).push(fn);
    },
    removeEventListener(type, fn) {
      winListeners[type] = (winListeners[type] || []).filter((f) => f !== fn);
    },
    dispatch(type, ev) {
      ev = ev || {};
      ev.type = type;
      ev.preventDefault = ev.preventDefault || (() => {});
      ev.stopPropagation = ev.stopPropagation || (() => {});
      (winListeners[type] || []).slice().forEach((fn) => fn(ev));
      return ev;
    },
  };
  const ctx = {
    window, document, console,
    navigator: {},
    innerHeight: 800, innerWidth: 400,
    setTimeout, clearTimeout,
    fetch: () => Promise.reject(new Error("no fetch in harness")),
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { W: window.SXPlacardWidget, window, document, El };
}

async function mountSingle(srcPath, opts) {
  const env = loadWidget(srcPath);
  const container = new El("div");
  const changes = [], releases = [];
  const topic = (opts && opts.topic) || {
    id: "xqu0062", name: "Music & ambience", type: "single",
    // Canonical-host shape for a type-single topic: widget config
    // keys collapse to ["give"], labelled "this appeals".
    poles: [{ key: "give", label: "this appeals" }],
    question: "Music & ambience: the playlist under the session.",
    research: { self: { reasonList: [
      { id: "R:xqu0062:self#1", text: "music is the cheapest immersion there is" },
      { id: "R:xqu0062:self#2", text: "ambience is my invisible set design" },
    ] } },
  };
  const mountOpts = Object.assign({
    skin: "questcapades", topicId: topic.id, topic, embed: true,
    onChange: (raw, detail) => changes.push({ raw, detail }),
    onRelease: (detail) => releases.push(detail),
  }, opts && opts.mountOpts);
  await env.W.mount(container, mountOpts);
  const root = container.children[0];
  const puck = (dir) => root.querySelector(
    `.pw-xs[data-dir="${dir}"] .pw-xs-puck`);
  const sliderEl = (dir) => root.querySelector(`.pw-xs[data-dir="${dir}"]`);
  // One pointer drag on a puck: down at its centre, move by
  // (dx,dy) in steps, up. Window listeners carry move/up.
  function drag(dir, dx, dy, steps) {
    const p = puck(dir);
    const r = p.getBoundingClientRect();
    const sx = r.left + r.width / 2, sy = r.top + r.height / 2;
    p.dispatch("pointerdown", { pointerId: 1, clientX: sx, clientY: sy,
                                pointerType: "touch" });
    const n = steps || 5;
    for (let i = 1; i <= n; i++) {
      env.window.dispatch("pointermove", {
        pointerId: 1, clientX: sx + dx * i / n, clientY: sy + dy * i / n,
        pointerType: "touch" });
    }
    env.window.dispatch("pointerup", {
      pointerId: 1, clientX: sx + dx, clientY: sy + dy, pointerType: "touch" });
  }
  return { ...env, container, root, puck, sliderEl, drag, changes, releases,
           receipt: () => root.querySelector('[data-pw="receipt"]').textContent };
}

module.exports = { El, loadWidget, mountSingle };
