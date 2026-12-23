// Statistics collection (Jason ruling 2026-12-20: collect the lot).
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
let failures = 0;
const check = (name, cond) => { if (!cond) { failures++; console.error("FAIL", name); } };

const stats = read("app/js/modules/02a2-stats-collection.js");
for (const needle of ["topicShown", "topicRated", "reasonExposure", "roomClose",
  "deviceClass", "returnInterval", "skin_path", "catalogVersion", "dwellMs",
  "latency", "order_index", "revisions"]) {
  check("stats module has " + needle, stats.includes(needle));
}
check("stats never sends free text fields", !/note|freeText|privateWord/.test(stats));

const bundle = read("app/data/build-bundle.py");
check("stats module in bundle parts", bundle.includes("02a2-stats-collection.js"));

const collect = read("site-tree/public_html/hosted/api/collect.php");
for (const needle of ["survey_snapshots", "topic_exposures", "reason_exposures",
  "room_close_stats", "reason_set_version", "catalog_version", "device_class",
  "ghost_confirmed", "room_joined", "room_rated", "room_stayed"]) {
  check("collect has " + needle, collect.includes(needle));
}
check("reasons whitelist IDs only", collect.includes("'discussed' => !empty($r['discussed'])"));

const relay = read("site-tree/public_html/hosted/api/relay.php");
check("relay room-close aggregates", relay.includes("recordRoomCloseStats"));
check("relay stats store no room code", !/room_close_stats \([^)]*room TEXT/.test(relay));

const survey = (read("app/js/modules/06d3a-profile-about-projection.js") + read("app/js/modules/06d3b-local-sample-details.js"));
check("survey sends reasons", survey.includes("reasons: JSON.stringify(payload.reasons"));
check("survey reasons veil-filtered", survey.includes("topicAllowed(cid)"));

const privacy = read("site-tree/public_html/hosted/privacy.html");
for (const needle of ["Statistics collection", "retained indefinitely",
  "never gated behind a consent wall", "opt-out", "reason IDs only"]) {
  check("privacy discloses " + needle, privacy.includes(needle));
}

const exp = read("site-tree/research_export.py");
check("export salted rehash", exp.includes("CAPADES_EXPORT_SALT"));
check("export small-cell suppression", exp.includes("K = 20"));

if (failures) { console.error(failures + " failures"); process.exit(1); }
console.log("stats-collection: all checks pass");
