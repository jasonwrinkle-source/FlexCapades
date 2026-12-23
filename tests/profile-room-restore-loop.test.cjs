"use strict";
/* Jason, 2026-12-21: refresh with no new ratings prompted to save
   changes; "save to memory" failed ("could not save these changes
   to profile memory"); discard + reload then said the previous
   room could not be restored yet, refresh to retry — a loop.

   Root causes pinned here:
   1. Turning Remember on starts an async restore (isRestoring)
      and the very next synchronous saveNow() is refused for
      exactly that reason, so the save button reported failure
      for a save that was never attempted. Restored profiles
      also stayed dirty when the draft-autosave timer fired
      mid-restore, because nothing saved/cleared after restore.
   2. Host room restore gave up on the first transient relay
      failure (or a room whose info/door posts never landed)
      and told the user to refresh, which hit the same failure. */
const assert = require("node:assert");
const { roomSource } = require("./helpers/family-source.cjs");
const fs = require("node:fs");
const path = require("node:path");

const storage = (fs.readFileSync(path.join(__dirname, "../app/js/modules/09a-profile-storage-migrations.js"), "utf8") + fs.readFileSync(path.join(__dirname, "../app/js/modules/09b-profile-storage-live.js"), "utf8") + fs.readFileSync(path.join(__dirname, "../app/js/modules/09c-profile-storage-menu.js"), "utf8"));
const scales = fs.readFileSync(path.join(__dirname,
  "../app/js/modules/02o2-stance-scales.js"), "utf8");
const room = roomSource();

// 1a. A save requested during restore waits for the restore,
//     then actually saves — it is not refused outright.
assert.match(storage, /function saveNowAsync\(\)/,
  "saveNowAsync exists");
assert.match(storage, /saveNowAsync: saveNowAsync/,
  "saveNowAsync is exported for the save prompt");
const asyncFn = storage.slice(storage.indexOf("function saveNowAsync"),
  storage.indexOf("function saveOne"));
assert.match(asyncFn, /isRestoring/, "async save knows about restore");
assert.match(asyncFn, /restorePromise/, "async save waits on restore");
assert.match(asyncFn, /saveNow\(\)/, "async save saves after restore");

// 1b. The Remember change handler must not fire the doomed
//     synchronous save right after starting the async restore.
assert.doesNotMatch(storage, /loadStoredProfiles\(\);\s*\n\s*saveNow\(\);/,
  "no immediate saveNow after starting async restore");

// 1c. When restore finishes, persist and clear the dirty mark
//     restore itself created (false-dirty on refresh).
const loadFn = storage.slice(storage.indexOf("async function loadStoredProfiles"),
  storage.indexOf("function savedMenuEl"));
assert.match(loadFn, /finally \{[\s\S]*isRestoring = false;[\s\S]*saveNow\(\)/,
  "restore completion saves");
assert.match(loadFn, /markSaved/,
  "restore completion clears restored profiles' dirty marks");

// 1d. The unsaved-changes prompt's save button uses the async
//     save, so turning Remember on there cannot race itself.
const saveBtn = scales.slice(scales.indexOf("saveUnsavedToMemory"),
  scales.indexOf("exportUnsavedNow"));
assert.match(saveBtn, /saveNowAsync/,
  "save prompt waits out restore instead of failing");

// 2a. Host restore retries transient relay failures in-page
//     instead of telling the user to refresh into the same wall.
const hostFn = room.slice(room.indexOf("function restoreHostRoom"),
  room.indexOf("/* ---------- boot ---------- */"));
assert.match(hostFn, /attempt/i, "host restore has retry attempts");
assert.doesNotMatch(hostFn, /refresh to retry/,
  "host restore no longer loops the user through refresh");

// 2b. A room the relay has lost (expired, or info/door never
//     landed) is re-registered by its own host on the same code
//     instead of being unrestorable forever; a code taken by a
//     different host clears the stale record.
assert.match(hostFn, /action: "create"/,
  "host restore re-registers a lost room");
assert.match(hostFn, /409|already in use/,
  "code taken by another host is handled");
assert.match(hostFn, /clearActiveRoom\(\)/,
  "unrecoverable record is cleared, not looped");

console.log("profile-room-restore-loop: ok");
