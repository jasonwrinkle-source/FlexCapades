// Paste-back profile creation (owner order 2026-12-13): a receipt
// naming a person with no loaded profile ("PROFILE: YoBiche" after a
// straight-to-Scribe talk, one question) must not file under "You"
// or an invisible other-map profile and vanish on confirm. The
// predictions park under a placeholder, the Hot List door creates a
// real profile with that name and adopts them, and confirming then
// records into a profile with a tab. An archetype/sample voice name
// becomes no one, with a warning. Nothing is created at paste time.
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

function h(v) { return JSON.parse(JSON.stringify(v)); }

function makeCtx() {
    const profiles = {};   // id -> ratings
    const names = {};      // id -> name
    const skinTags = {};   // id -> skin tag
    const sampleFlags = {};
    const created = [];
    const joined = [];
    const ctx = {
        window: {
            SX: {
                SX_SKINS: { nouscapades: { id: "nouscapades", name: "Nous", type: "stance" } },
                SX_ACTIVE_SKIN: "nouscapades",
                sxErrLog: () => {},
                sxProfileSkinTag: (id) => skinTags[id] || null,
                sxClearProfileSkinTag: (id) => { const had = !!skinTags[id]; delete skinTags[id]; return had; },
                sxProfileIsSample: (id) => !!sampleFlags[id],
                sxCreateBlankProfile: (name) => {
                    const id = "profile-" + name.toLowerCase().replace(/\s+/g, "-");
                    profiles[id] = {}; names[id] = name; created.push(id);
                    return id;
                },
                sxJoinSelection: (id) => { joined.push(id); return true; }
            },
            SEXCAPADES_SAMPLE_PROFILES: {
                "nous-gnostic": {
                    kind: "archetype", name: "The Gnostic", count: 3,
                    payload: { ratings: { xno0001: { advocacy: { know: 80 } } } }
                }
            },
            FlexcapadesStore: {
                getAllProfiles: () => profiles,
                getProfile: (id) => profiles[id] || null,
                getProfileName: (id) => names[id] || "",
                getRatings: (id) => profiles[id] || null,
                saveProfile: (id, data) => { profiles[id] = data.ratings || {}; if (data.name) names[id] = data.name; },
                setActiveProfileId: () => {},
                getRating: (pid, tid) => (profiles[pid] || {})[tid] || null,
                setRating: (pid, tid, val) => {
                    if (!profiles[pid]) return;
                    profiles[pid][tid] = Object.assign({}, profiles[pid][tid] || {}, val);
                }
            }
        },
        localStorage: {
            _m: {},
            getItem(k) { return this._m[k] || null; },
            setItem(k, v) { this._m[k] = String(v); },
            removeItem(k) { delete this._m[k]; }
        },
        sxAllTopicIds: () => ["xno0001"],
        sxNodeRegistry: { xno0001: { label: "Gnosis", branch: "Knowing" } },
        sxDecodeTopicStance: () => ({ shape: { poleKeys: [] } }),
        sxWidgetConfig: () => ({ poleKeys: ["know", "believe"] }),
        document: {
            createElement: () => ({
                type: "", className: "", textContent: "", _click: null, children: [],
                appendChild(c) { this.children.push(c); },
                setAttribute() {},
                addEventListener(ev, fn) { if (ev === "click") this._click = fn; }
            }),
            getElementById: () => null,
            querySelector: () => null
        },
        location: { hash: "" },
        setTimeout: () => 0,
        Event: class { constructor(type) { this.type = type; } }
    };
    ctx.window.localStorage = ctx.localStorage;
    ctx.SexcapadesRuntime = {
        Storage: { local: {
            get: (k) => ctx.localStorage.getItem(k),
            set: (k, v) => ctx.localStorage.setItem(k, v),
            remove: (k) => ctx.localStorage.removeItem(k)
        } },
        TimerManager: { setTimeout: () => 0, setInterval: () => 0, clear: () => {} }
    };
    vm.createContext(ctx);
    vm.runInContext((readFileSync("app/js/modules/05b3a-zero-profile-selection.js", "utf8") + readFileSync("app/js/modules/05b3b-zero-profile-pasteback-parse.js", "utf8") + readFileSync("app/js/modules/05b3c-zero-profile-pending-write.js", "utf8")), ctx);
    return { ctx, SX: ctx.window.SX, profiles, names, skinTags, sampleFlags, created, joined };
}

function container() {
    return {
        children: [], hidden: true,
        replaceChildren() { this.children = []; },
        appendChild(c) { this.children.push(c); }
    };
}

const receipt = (profileLine) => [
    "One question, answered.",
    "<<<PREDICTED_RATINGS_START>>>",
    "MAP: nouscapades",
    profileLine,
    "xno0001 | know@advocacy=70, believe@advocacy=-20, appetite@advocacy=55 | explicit: direct knowing over belief",
    "<<<PREDICTED_RATINGS_END>>>"
].filter(Boolean).join("\n");

// 1. Unmatched PROFILE name: parks, creates nothing at paste time,
//    status + button name the creation, door creates + adopts.
{
    const { SX, profiles, names, created, joined } = makeCtx();
    const box = container(), status = { textContent: "" };
    const res = SX.sxHandleRatingPaste(receipt("PROFILE: YoBiche"), ["xno0001"], box, status, null);
    assert.equal(res.ratings.invalid, false, JSON.stringify(res.ratings.rejections));
    assert.equal(res.ratings.predictions[0].profileName, "YoBiche");
    assert.deepEqual(h(res.people), [{ id: "__new__:yobiche", name: "YoBiche", isNew: true }]);
    assert.equal(created.length, 0, "nothing is created at paste time");
    assert.equal(Object.keys(profiles).length, 0, "nothing is recorded before confirm");
    const parked = SX.sxMapTalkPending("__new__:yobiche");
    assert.ok(parked && parked.ratings.xno0001, "predictions park under the placeholder");
    assert.equal(SX.sxMapTalkPending(SX.sxMapTalkPendingKey()), null, "not filed under You");
    assert.ok(status.textContent.includes("No profile named YoBiche"), "status names the missing profile");
    assert.ok(status.textContent.includes("nothing is lost"), "status says declining loses nothing");
    assert.equal(box.children.length, 2, "readback panel plus create-profile button");
    assert.equal(box.children[0].children[0].textContent, "Positions and reasons · YoBiche");
    assert.equal(box.children.at(-1).textContent, "Create profile YoBiche and go to Hot List");
    // Declining (not clicking) keeps the parked predictions.
    assert.ok(SX.sxMapTalkPending("__new__:yobiche"), "parked predictions survive not clicking");
    // The door: creates the real profile, adopts, joins selection.
    box.children.at(-1)._click();
    assert.deepEqual(created, ["profile-yobiche"]);
    assert.equal(names["profile-yobiche"], "YoBiche");
    assert.deepEqual(joined, ["profile-yobiche"], "new profile joins selection/scoring");
    assert.equal(SX.sxMapTalkPending("__new__:yobiche"), null, "placeholder emptied");
    // Auto-apply on creation (2026-12-14): explicit receipt lands
    // in the created profile under the movement log, no confirm.
    assert.ok(profiles["profile-yobiche"].xno0001, "explicit rating auto-applied into the created profile");
    assert.equal(SX.sxMovementLog("profile-yobiche").length, 1, "movement log batch recorded");
    const adopted = SX.sxMapTalkPending("profile-yobiche");
    assert.ok(!adopted || !adopted.ratings.xno0001, "nothing left pending after auto-apply");
}

// 2. Matched loaded profile: files under it, no creation offered.
{
    const { SX, profiles, names, created } = makeCtx();
    profiles["profile-yobiche"] = {}; names["profile-yobiche"] = "YoBiche";
    const box = container(), status = { textContent: "" };
    const res = SX.sxHandleRatingPaste(receipt("PROFILE: yobiche"), ["xno0001"], box, status, null);
    assert.deepEqual(h(res.people), [{ id: "profile-yobiche", name: "YoBiche" }]);
    assert.ok(profiles["profile-yobiche"].xno0001, "matched profile auto-applies at paste"); assert.equal(SX.sxMovementLog("profile-yobiche").length, 1);
    assert.equal(box.children.at(-1).textContent, "Go to Hot List");
    box.children.at(-1)._click();
    assert.equal(created.length, 0, "matched profile is not recreated");
}

// 3. Same name tagged to another map: tab would never show here, so
//    a new profile for this map is offered instead of filing there.
{
    const { SX, profiles, names, skinTags, created } = makeCtx();
    profiles["you-1"] = {}; names["you-1"] = "YoBiche"; skinTags["you-1"] = "questcapades";
    const box = container(), status = { textContent: "" };
    const res = SX.sxHandleRatingPaste(receipt("PROFILE: YoBiche"), ["xno0001"], box, status, null);
    assert.equal(res.people[0].isNew, true, "other-map profile does not receive this map's receipt");
    assert.equal(SX.sxMapTalkPending("you-1"), null);
    box.children.at(-1)._click();
    assert.equal(created.length, 1, "a visible profile is created");
}

// 4. Archetype voice name: warned, filed nowhere, no profile created.
{
    const { SX, created } = makeCtx();
    const box = container(), status = { textContent: "" };
    const res = SX.sxHandleRatingPaste(receipt("PROFILE: The Gnostic"), ["xno0001"], box, status, null);
    assert.deepEqual(h(res.voices), ["The Gnostic"]);
    assert.equal(res.people.length, 0);
    assert.ok(status.textContent.includes("archetype/sample voice, not a person"), "voice warning is explicit");
    assert.equal(box.hidden, true, "no door offered for a voice");
    assert.equal(SX.sxMapTalkPending(SX.sxMapTalkPendingKey()), null, "voice ratings do not file under You");
    assert.equal(created.length, 0);
}

// 5. Archetype section beside a real person: the person's lines land,
//    the voice's reject by name.
{
    const { SX } = makeCtx();
    const text = [
        "<<<PREDICTED_RATINGS_START>>>",
        "PROFILE: The Gnostic",
        "xno0001 | know@advocacy=90 | explicit: voice position",
        "PROFILE: YoBiche",
        "xno0001 | know@advocacy=70 | explicit: her answer",
        "<<<PREDICTED_RATINGS_END>>>"
    ].join("\n");
    const box = container(), status = { textContent: "" };
    const res = SX.sxHandleRatingPaste(text, ["xno0001"], box, status, null);
    assert.equal(res.ratings.predictions.length, 1);
    assert.equal(res.ratings.predictions[0].profileName, "YoBiche");
    assert.ok(res.ratings.rejections.some((r) => /unknown PROFILE/.test(r.error)));
    assert.ok(status.textContent.includes("archetype/sample voice"));
    assert.ok(SX.sxMapTalkPending("__new__:yobiche").ratings.xno0001);
}

// 6. Unnamed receipt: the old one-person form still files under You,
//    and ensuring You untags it so its tab shows on every map.
{
    const { SX, profiles, names, skinTags, ctx } = makeCtx();
    profiles["you-9"] = {}; names["you-9"] = "YoBiche"; skinTags["you-9"] = "questcapades";
    ctx.localStorage.setItem("sx_you_profile_id", "you-9");
    const box = container(), status = { textContent: "" };
    const res = SX.sxHandleRatingPaste(receipt(null), ["xno0001"], box, status, null);
    assert.equal(res.ratings.invalid, false);
    assert.ok(profiles["you-9"].xno0001, "unnamed receipt auto-applies under You"); assert.equal(SX.sxMovementLog("you-9").length, 1);
    assert.equal(SX.sxEnsureRatingProfile(), "you-9");
    assert.equal(skinTags["you-9"], undefined, "You is untagged so its tab shows here");
}

// 7. Personal cast plus a receipt naming someone new: both file
//    under their own names, never merged.
{
    const { SX, profiles, names } = makeCtx();
    profiles["jason"] = {}; names["jason"] = "Jason";
    const text = [
        "<<<PREDICTED_RATINGS_START>>>",
        "PROFILE: Jason",
        "xno0001 | know@advocacy=10 | explicit: his answer",
        "PROFILE: YoBiche",
        "xno0001 | know@advocacy=70 | explicit: her answer",
        "<<<PREDICTED_RATINGS_END>>>"
    ].join("\n");
    const box = container(), status = { textContent: "" };
    const res = SX.sxHandleRatingPaste(text, ["xno0001"], box, status,
        { participants: [{ id: "jason", name: "Jason" }] });
    assert.equal(res.ratings.predictions.length, 2);
    assert.equal(profiles["jason"].xno0001.advocacy.know, 10, "loaded cast member auto-applies");
    assert.equal(SX.sxMapTalkPending("__new__:yobiche").ratings.xno0001.poles.know, 70);
    assert.equal(box.children.at(-1).textContent, "Create profile YoBiche and go to Hot List");
}

console.log("pasteback-new-profile: all assertions passed");
