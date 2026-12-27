// Cross-map profile identity (2026-12-16, Jason): one profile ID
// (the existing profileUuid) is the authoritative roster identity on
// every map, no accounts. identity {id, defaultName, defaultAbout,
// gender, pronouns} prepopulates a map's display name/about, which
// stay editable per-map overrides (profileName/aboutMe). Cross-map
// profile/roster import creates or selects the same-ID record on the
// current map with EMPTY ratings; same ID + same map dedupes.
// Samples and reveal/blind are excluded from dedupe/identity.
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

let uuidN = 0;
const mintUuid = () => `00000000-0000-4000-8000-${String(++uuidN).padStart(12, "0")}`;
const ID_A = "11111111-1111-4111-8111-111111111111";
const ID_B = "22222222-2222-4222-8222-222222222222";

function makeCtx(skin) {
    const selected = [];
    const ctx = {
        console,
        window: {
            SX: { SX_ACTIVE_SKIN: skin || "questcapades", sxErrLog: () => {} },
            addEventListener: () => {},
            removeEventListener: () => {},
        },
        document: {
            documentElement: { classList: { toggle: () => {} } },
            body: { classList: { toggle: () => {} } },
        },
        e: { byId: () => null },
        t: { setTimeout: () => 0, clear: () => {} },
        makeProfileUuid: mintUuid,
        sxRefreshGroupOwn: () => {},
        sxRefreshMatchTabs: () => {},
        sxRenderProfileTabs: () => {},
        sxAutoSelect: (id) => selected.push(id),
        sxNormalizeGenders: (v) => (Array.isArray(v) ? v : v ? [v] : [])
            .map((x) => String(x).trim().toLowerCase()).filter(Boolean).slice(0, 3),
    };
    ctx.window.SX.sxErrLog = () => {};
    // In the bundle, window.SX and window.SexcapadesEngine are the
    // same registry object (01-dispatcher); mirror that so 02j's
    // window.SX = window.SexcapadesEngine keeps SX_ACTIVE_SKIN.
    ctx.window.SexcapadesEngine = ctx.window.SX;
    vm.createContext(ctx);
    vm.runInContext(read("app/js/modules/02j-profile-state.js"), ctx);
    return { ctx, SX: ctx.window.SX, selected };
}

// ---- Core helpers: create identity profile, empty ratings, defaults
{
    const { ctx, SX, selected } = makeCtx("questcapades");
    const pid = SX.sxCreateIdentityProfile({
        app: "capades", version: 17, skin: "sexcapades",
        profileName: "Sex Map Name", aboutMe: "Sex map about",
        profileUuid: ID_A,
        identity: { id: ID_A, defaultName: "Ada", defaultAbout: "Default about", gender: ["woman"], pronouns: "She/Her" },
        ratings: { t0001: { give: 90, receive: 90 } },
    });
    assert.ok(pid, "identity profile created");
    const raw = SX.State.raw;
    const session = { profileRecords: raw.ratings, profileNameRecords: raw.names, profileAbout: raw.abouts, profileGenders: raw.genders, profilePronouns: raw.pronouns, profileUuids: raw.uuids, profileSkins: raw.skins, profileSampleFlags: raw.sampleFlags };
    assert.deepEqual(Object.keys(session.profileRecords[pid]), [], "cross-map ratings never import");
    assert.equal(session.profileNameRecords[pid], "Ada", "display name prepopulated from defaultName, not the other map's override");
    assert.equal(session.profileAbout[pid], "Default about", "about prepopulated from defaultAbout");
    assert.deepEqual(JSON.parse(JSON.stringify(session.profileGenders[pid])), ["woman"], "gender default carries");
    assert.equal(session.profilePronouns[pid], "She/Her", "pronouns default carries");
    assert.equal(session.profileUuids[pid], ID_A, "same UUID on current map");
    assert.equal(session.profileSkins[pid], "questcapades", "record belongs to current map");
    assert.equal(session.profileSampleFlags[pid], false, "identity profile is not a sample");
    assert.deepEqual(selected, [pid], "created profile is selected");

    // Per-map override edit does not rewrite the defaults.
    session.profileNameRecords[pid] = "Ada of Quest";
    session.profileAbout[pid] = "Quest about";
    const ident = SX.sxProfileIdentity(pid);
    assert.equal(ident.id, ID_A);
    assert.equal(ident.defaultName, "Ada", "defaultName survives per-map rename");
    assert.equal(ident.defaultAbout, "Default about", "defaultAbout survives per-map about edit");
    assert.deepEqual(JSON.parse(JSON.stringify(ident.gender)), ["woman"]);
    assert.equal(ident.pronouns, "She/Her");
    assert.equal(SX.sxProfileUuid(pid), ID_A);

    // Same ID + same map dedupes/selects instead of duplicating, and
    // leaves ratings and overrides untouched.
    session.profileRecords[pid].t0002 = { give: 10 };
    const again = SX.sxCreateIdentityProfile({ identity: { id: ID_A, defaultName: "Ada", defaultAbout: "Other", gender: [], pronouns: "" } });
    assert.equal(again, pid, "dedupe returns existing record");
    assert.equal(Object.keys(session.profileRecords).filter((id) => session.profileUuids[id] === ID_A).length, 1, "no duplicate record");
    assert.deepEqual(JSON.parse(JSON.stringify(session.profileRecords[pid])), { t0002: { give: 10 } }, "existing ratings untouched by re-import");
    assert.equal(session.profileNameRecords[pid], "Ada of Quest", "existing override untouched");
    assert.equal(SX.sxFindProfileByUuid(ID_A, { skin: "questcapades" }), pid);
    assert.equal(SX.sxFindProfileByUuid(ID_A, { skin: "poliscapades" }), null, "tagged record does not match another map");
    assert.equal(SX.sxFindIdentityProfile(ID_A), pid, "find without skin matches any map");

    // A sample carrying the same UUID is not roster identity.
    const samplePid = "profile-sample-ada";
    session.profileRecords[samplePid] = { t0001: { give: 1 } };
    session.profileNameRecords[samplePid] = "Ada (sample)";
    session.profileUuids[samplePid] = ID_B;
    session.profileSampleFlags[samplePid] = true;
    session.profileSkins[samplePid] = "questcapades";
    assert.equal(SX.sxFindProfileByUuid(ID_B, { skin: "questcapades" }), null, "sample excluded from identity find");
    const personPid = SX.sxCreateIdentityProfile({ identity: { id: ID_B, defaultName: "Bea", defaultAbout: "", gender: [], pronouns: "" } }, { select: false });
    assert.notEqual(personPid, samplePid, "identity create does not adopt the sample record");
    assert.deepEqual(Object.keys(session.profileRecords[personPid]), [], "person record starts empty beside the sample");

    // Legacy payload without identity: defaults fall back to
    // profileName/aboutMe/gender/pronouns, UUID preserved.
    const legacy = SX.sxIdentityFromPayload({ profileName: "Legacy", aboutMe: "Old about", gender: ["man"], pronouns: "He/Him", profileUuid: ID_B });
    assert.deepEqual(JSON.parse(JSON.stringify(legacy)), { id: ID_B, personId: ID_B, defaultName: "Legacy", defaultAbout: "Old about", gender: ["man"], pronouns: "He/Him", defaultsSticky: false });
    assert.equal(SX.sxIdentityFromPayload({}), null, "no name and no id is not an identity");
    console.log("core identity helpers: create/dedupe/defaults/sample-exclusion passed");
}

// ---- Ingest: cross-map identity-only, same-map dedupe, fail-closed
{
    const { ctx, SX } = makeCtx("questcapades");
    const ingest = (read("app/js/modules/06c1a-import-result.js") + read("app/js/modules/06c1b-import-migrations.js") + read("app/js/modules/06c1c-apply-ratings.js") + read("app/js/modules/06c1d-ingest-dispatch.js"));
    const start = ingest.indexOf("function sxCheckSkinCompatibility(");
    const end = ingest.indexOf("            const a = {};", start);
    assert.ok(start >= 0 && end > start, "ingest identity slice found");
    const toasts = [];
    Object.assign(ctx, {
        sxClearStatusToast: () => {},
        sxCloseModalDialog: () => {},
        Sg: {},
        sxShowStatusToast: (msg) => toasts.push(msg),
        wt: SX.State.raw.names,
    });
    // The slice stops where rating ingestion begins; identity paths
    // return before it, anything else falls through to null here.
    vm.runInContext(ingest.slice(start, end) + "\n return null; }\n;globalThis.__ingest = sxIngestProfileFile;", ctx);
    const raw = SX.State.raw;
    const session = { profileRecords: raw.ratings, profileNameRecords: raw.names, profileAbout: raw.abouts, profileGenders: raw.genders, profilePronouns: raw.pronouns, profileUuids: raw.uuids, profileSkins: raw.skins, profileSampleFlags: raw.sampleFlags };

    const payload = {
        app: "capades", version: 17, skin: "sexcapades",
        profileName: "Ada (sex map)", aboutMe: "sex about", profileUuid: ID_A,
        identity: { id: ID_A, defaultName: "Ada", defaultAbout: "Default about", gender: ["woman"], pronouns: "She/Her" },
        ratings: { t0001: { give: 100, receive: 100 } },
    };
    const pid = ctx.__ingest(JSON.parse(JSON.stringify(payload)), {});
    assert.ok(pid);
    assert.deepEqual(Object.keys(session.profileRecords[pid]), [], "ingest cross-map: empty ratings");
    assert.equal(session.profileNameRecords[pid], "Ada");
    assert.equal(session.profileUuids[pid], ID_A);
    assert.match(toasts.join(" "), /ratings from the other map were not imported/);

    const again = ctx.__ingest(JSON.parse(JSON.stringify(payload)), {});
    assert.equal(again, pid, "ingest cross-map re-import dedupes to same record");

    // Same-map re-import of the same ID also dedupes/selects.
    const sameMap = { ...JSON.parse(JSON.stringify(payload)), skin: "questcapades" };
    assert.equal(ctx.__ingest(sameMap, {}), pid, "same ID + same map dedupes");

    // Sample and pair-merge cross-map fail closed; reveal cross-map
    // never becomes an identity profile.
    assert.throws(
        () => ctx.__ingest({ ...JSON.parse(JSON.stringify(payload)), sampleProfile: true, profileUuid: ID_B, identity: { id: ID_B, defaultName: "Bea", defaultAbout: "", gender: [], pronouns: "" } }, {}),
        /samples load on their own map/);
    assert.throws(
        () => ctx.__ingest(JSON.parse(JSON.stringify(payload)), { mergeIntoGroup: "profile-pair" }),
        /cannot be loaded into a pair/);
    assert.equal(SX.sxFindProfileByUuid(ID_B, { skin: "questcapades" }), null, "no identity created for the sample");
    console.log("ingest cross-map/dedupe/fail-closed passed");
}

// ---- Roster pack: entries carry identity; cross-map creates people
{
    const { ctx, SX } = makeCtx("questcapades");
    const rosterSrc = read("app/js/skin-loader/02-samples-rosters.js");
    const store = {};
    Object.assign(ctx, {
        localStorage: {
            getItem: (k) => (k in store ? store[k] : null),
            setItem: (k, v) => { store[k] = String(v); },
        },
        SexcapadesRuntime: { Storage: { local: {
            get: (k) => (k in store ? store[k] : null),
            set: (k, v) => { store[k] = String(v); },
            remove: (k) => { delete store[k]; }
        } } },
        cache: {},
        rebuildSampleMenu: () => {},
        activeSkin: "questcapades",
    });
    ctx.window.crypto = { randomUUID: mintUuid };
    ctx.window.SEXCAPADES_SAMPLE_PROFILES = {};
    ctx.document = {
        ...ctx.document,
        getElementById: () => null,
        createElement: () => ({ style: {}, addEventListener: () => {}, appendChild: () => {} }),
        body: { appendChild: () => {}, classList: { toggle: () => {} } },
    };
    vm.runInContext(rosterSrc, ctx);
    const raw = SX.State.raw;
    const session = { profileRecords: raw.ratings, profileNameRecords: raw.names, profileAbout: raw.abouts, profileGenders: raw.genders, profilePronouns: raw.pronouns, profileUuids: raw.uuids, profileSkins: raw.skins, profileSampleFlags: raw.sampleFlags };

    const pack = {
        format: "flexcapades-roster", version: 1, skin: "sexcapades", name: "Friday Knights",
        samples: [
            { kind: "sample", name: "Ada (sex map)", identity: { id: ID_A, defaultName: "Ada", defaultAbout: "Default about", gender: ["woman"], pronouns: "She/Her" }, profileUuid: ID_A,
              payload: { profileName: "Ada (sex map)", aboutMe: "sex about", ratings: { t0001: { give: 90 } } } },
            { kind: "sample", name: "Bea", identity: { id: ID_B, defaultName: "Bea", defaultAbout: "", gender: [], pronouns: "They/Them" }, profileUuid: ID_B,
              payload: { profileName: "Bea", ratings: {} } },
        ],
    };
    const result = SX.SX_ROSTER.importPack(JSON.parse(JSON.stringify(pack)), "file");
    assert.equal(result.crossMap, true);
    assert.equal(result.added, 2, "both members created, including the ratings-free entry");
    const ada = SX.sxFindProfileByUuid(ID_A, { skin: "questcapades" });
    const bea = SX.sxFindProfileByUuid(ID_B, { skin: "questcapades" });
    assert.ok(ada && bea, "same UUIDs on current map");
    assert.deepEqual(Object.keys(session.profileRecords[ada]), [], "roster cross-map ratings never import");
    assert.equal(session.profileNameRecords[ada], "Ada", "roster identity default prepopulates name");
    assert.equal(session.profilePronouns[bea], "They/Them");
    assert.deepEqual(JSON.parse(JSON.stringify(SX.SX_LOCAL_SAMPLES.list("questcapades"))), {}, "other-map ratings are not stored as local samples");

    const again = SX.SX_ROSTER.importPack(JSON.parse(JSON.stringify(pack)), "file");
    assert.equal(again.added, 0, "cross-map roster re-import creates no duplicates");
    assert.equal(again.selected, 2, "existing members selected/deduped");

    // Same-map local sample save stamps identity + profileUuid, and
    // identity-first dedupe updates in place under a new name.
    const saved = SX.SX_LOCAL_SAMPLES.save("questcapades", {
        kind: "sample", name: "Ada", roster: "Knights", rosterKey: "knights",
        identity: { id: ID_A, defaultName: "Ada", defaultAbout: "Default about", gender: ["woman"], pronouns: "She/Her" },
        payload: { profileName: "Ada", ratings: { t0001: { give: 5 } } },
    });
    assert.ok(saved && !saved.updated);
    let locals = SX.SX_LOCAL_SAMPLES.list("questcapades");
    let entry = locals[saved.key];
    assert.equal(entry.profileUuid, ID_A, "local sample entry carries profileUuid");
    assert.equal(entry.identity.id, ID_A, "local sample entry carries identity");
    assert.equal(entry.payload.identity.id, ID_A, "payload identity mirrored");
    assert.equal(entry.payload.profileUuid, ID_A, "payload profileUuid mirrored");
    const renamed = SX.SX_LOCAL_SAMPLES.save("questcapades", {
        kind: "sample", name: "Ada of Quest",
        identity: { id: ID_A, defaultName: "Ada", defaultAbout: "Default about", gender: ["woman"], pronouns: "She/Her" },
        payload: { profileName: "Ada of Quest", ratings: { t0001: { give: 6 } } },
    });
    assert.equal(renamed.key, saved.key, "same ID updates the same entry under a new display name");
    assert.equal(renamed.updated, true);
    locals = SX.SX_LOCAL_SAMPLES.list("questcapades");
    assert.equal(Object.keys(locals).length, 1, "no duplicate local sample for one identity");
    console.log("roster cross-map + entry identity + identity-first dedupe passed");
}

// ---- Export contract + wiring pins
{
    const share = (read("app/js/modules/05ca-share-qr-codec.js") + read("app/js/modules/05cb0-profile-serialize.js") + read("app/js/modules/05cb-share-export-card.js"));
    assert.match(share, /identity: \(function \(\) \{/, "serializer emits identity");
    assert.match(share, /delete r\.identity; delete r\.profileUuid;/, "blind/reveal strips identity");
    const ingest = (read("app/js/modules/06c1a-import-result.js") + read("app/js/modules/06c1b-import-migrations.js") + read("app/js/modules/06c1c-apply-ratings.js") + read("app/js/modules/06c1d-ingest-dispatch.js"));
    assert.match(ingest, /sxCreateIdentityProfile\(e, \{/, "ingest cross-map uses identity create");
    assert.match(ingest, /rememberRestore/, "remember-restore bypass is explicit");
    const storage = (read("app/js/modules/09a-profile-storage-migrations.js") + read("app/js/modules/09b-profile-storage-live.js") + read("app/js/modules/09c-profile-storage-menu.js"));
    assert.match(storage, /rememberRestore: true/, "storage restore marks itself");
    const fields = read("app/js/modules/02k-compare-dials.js");
    assert.match(fields, /profileUuids, profileIdentities, sampleProfileFlags/, "identity defaults ride the canonical field list");
    const about = (read("app/js/modules/06d3a-profile-about-projection.js") + read("app/js/modules/06d3b-local-sample-details.js"));
    assert.match(about, /profileDetailsIdentityPromote/, "editor promote-to-defaults wired");
    // Regression 2026-12-16: sxSaveProfileDetails' first parameter is
    // named e (converter kind), shadowing the DOM helper; reading the
    // promote box via e.byId threw on every Save, so renaming the
    // auto-created Guest profile silently did nothing.
    const saveFn = about.slice(about.indexOf("function sxSaveProfileDetails("));
    assert.match(saveFn, /promoteBox = document\.getElementById\("profileDetailsIdentityPromote"\)/,
        "promote box read without the shadowed helper");
    assert.doesNotMatch(saveFn.slice(0, saveFn.indexOf("\n        function ", 10) > 0
        ? saveFn.indexOf("\n        function ", 10) : undefined),
        /[^.]e\.byId\(/, "no shadowed-helper call inside save");
    assert.match(saveFn, /sxMarkFieldInvalid\("profileDetailsNameField", "profileDetailsNameError", !0, `\$\{n\} already has a profile\.`\)/,
        "duplicate-name error surfaces at the name field, not only below the fold");
    assert.match(about, /identity: payload\.identity/, "roster/local-sample entries carry identity");
    const html = read("app/html/04-profile.html");
    assert.match(html, /profileDetailsIdentityPromote/, "editor identity UI present");
    console.log("export contract + wiring pins passed");
}

// ---- Compact QR decode: identity/skin restore, blind ignores pi
{
    const { ctx } = makeCtx("questcapades");
    const qr = (read("app/js/modules/05ca-share-qr-codec.js") + read("app/js/modules/05cb0-profile-serialize.js") + read("app/js/modules/05cb-share-export-card.js"));
    const start = qr.indexOf("function sxDecodeQrProfile(");
    const end = qr.indexOf("\n        function ", start + 1);
    Object.assign(ctx, { Vw: {}, sxClampVeilLevel: (x) => x || 0, sxNormalizeTimers: () => ({}) });
    vm.runInContext(qr.slice(start, end), ctx);
    const decoded = ctx.sxDecodeQrProfile(
        { n: "Ada of Sex", g: ["woman"], p: "She/Her", b: "sex about", r: [[0, 80, 90]], pi: [ID_A, "Ada", "Default about"], sk: "sexcapades", tv: "2026-12-17.4" },
        ["t0001"]);
    assert.equal(decoded.skin, "sexcapades", "compact carries home map");
    assert.equal(decoded.profileUuid, ID_A);
    assert.deepEqual(JSON.parse(JSON.stringify(decoded.identity)),
        { id: ID_A, defaultName: "Ada", defaultAbout: "Default about", gender: ["woman"], pronouns: "She/Her" });
    const blind = ctx.sxDecodeQrProfile(
        { k: 1, n: "Shared profile", r: [[0, 80, 90]], pi: [ID_A, "Ada", "Default about"], sk: "sexcapades", tv: "2026-12-17.4" },
        ["t0001"]);
    assert.equal(blind.blind, true);
    assert.equal(blind.identity, undefined, "blind compact never links to roster identity");
    assert.equal(blind.profileUuid, undefined);
    console.log("compact QR identity decode passed");
}

console.log("profile-identity: all checks passed");
