"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const helpers = require("../app/js/modules/10h0-sentinel-helpers.js");
const room = require("../app/js/modules/10h-sentinel-room.js");

test("seam 1 helpers: encoding, ids, escaping, clone", () => {
  const bytes = new Uint8Array([0, 1, 2, 250, 255]);
  assert.deepEqual([...helpers.unb64u(helpers.b64u(bytes.buffer))], [...bytes]);
  assert.match(helpers.roomCode(), /^[A-Z2-9]{4}$/);
  assert.match(helpers.keyPhrase(), /^[a-z]+-[a-z]+-[a-z]+-[a-z]+$/);
  assert.match(helpers.randId("seat"), /^seat-[A-Za-z0-9]{1,12}$/);
  assert.equal(helpers.esc('<a href="x">&\''), "&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  assert.deepEqual(helpers.uniq(["a", "a", "", null, "b"]), ["a", "b"]);
  const src = { nested: { n: 1 } };
  const copy = helpers.cloneJson(src);
  copy.nested.n = 2;
  assert.equal(src.nested.n, 1);
});

test("seam 1 helpers: speech-safe text strips machine blocks", () => {
  assert.equal(
    helpers.stripForSpeech("**Hello** <<<ROOM_FOCUS>>>topic=x<<<ROOM_FOCUS_END>>> there"),
    "Hello there");
  assert.equal(helpers.speakText(""), false);
});

test("seam 1: room re-exports the extracted helpers unchanged", () => {
  assert.equal(room.stripForSpeech, helpers.stripForSpeech);
  assert.match(room.roomCode(), /^[A-Z2-9]{4}$/);
  const build = fs.readFileSync("app/data/build-bundle.py", "utf8");
  assert.ok(build.indexOf("10h0-sentinel-helpers.js") <
            build.indexOf("10h-sentinel-room.js"),
            "helpers load before the room module in the bundle");
});
