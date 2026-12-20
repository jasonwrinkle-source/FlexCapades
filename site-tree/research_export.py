#!/usr/bin/env python3
"""Researcher export for FlexCapades statistics (Jason ruling 2026-12-20).

Reads the collect + relay SQLite stores (outside public_html) and writes
CSV + JSON tables with:
- salted re-hash of every UUID (salt from CAPADES_EXPORT_SALT env or a
  salt file beside the DB; never exported itself),
- small-cell suppression: aggregate cells with n < 20 are dropped,
- no free text, no private/Veiled material (none is stored).

Usage: python3 research_export.py [out_dir]
Data dictionary: docs/research-data-dictionary.md in the repo.
"""
import csv, hashlib, json, os, sqlite3, sys

DATA_DIR = os.path.expanduser(os.environ.get("CAPADES_DATA_DIR", "~/domains/capades-data"))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(DATA_DIR, "research-export")
K = 20

def salt():
    s = os.environ.get("CAPADES_EXPORT_SALT", "")
    if s:
        return s
    path = os.path.join(DATA_DIR, ".export-salt")
    if os.path.exists(path):
        return open(path).read().strip()
    s = hashlib.sha256(os.urandom(32)).hexdigest()
    with open(path, "w") as f:
        f.write(s)
    os.chmod(path, 0o600)
    return s

SALT = salt()
def rehash(v):
    if not v:
        return ""
    return hashlib.sha256((SALT + ":" + str(v)).encode()).hexdigest()[:24]

def dump(db_path, table, hash_cols, out_name):
    if not os.path.exists(db_path):
        print(f"skip {out_name}: no db")
        return
    db = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    db.row_factory = sqlite3.Row
    try:
        rows = [dict(r) for r in db.execute(f"SELECT * FROM {table}")]
    except sqlite3.Error as e:
        print(f"skip {out_name}: {e}")
        return
    for r in rows:
        for c in hash_cols:
            if c in r:
                r[c] = rehash(r[c])
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, out_name + ".json"), "w") as f:
        json.dump(rows, f, indent=1)
    if rows:
        with open(os.path.join(OUT, out_name + ".csv"), "w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)
    print(f"{out_name}: {len(rows)} rows")

def aggregate(db_path, sql, out_name, n_col="n"):
    if not os.path.exists(db_path):
        return
    db = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    db.row_factory = sqlite3.Row
    try:
        rows = [dict(r) for r in db.execute(sql)]
    except sqlite3.Error as e:
        print(f"skip {out_name}: {e}")
        return
    rows = [r for r in rows if (r.get(n_col) or 0) >= K]  # small-cell suppression
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, out_name + ".json"), "w") as f:
        json.dump(rows, f, indent=1)
    if rows:
        with open(os.path.join(OUT, out_name + ".csv"), "w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)
    print(f"{out_name}: {len(rows)} cells (n>={K})")

collect = os.path.join(DATA_DIR, "flexcapades_data.db")
relay = os.path.join(DATA_DIR, "sentinel_relay.db")
for table in ["events", "surveys", "survey_snapshots", "topic_exposures",
              "reason_exposures", "room_close_stats"]:
    dump(collect, table, ["uuid", "browser_uuid", "profile_uuid"], table)
dump(relay, "room_close_stats", [], "relay_room_close_stats")
aggregate(collect,
    "SELECT skin, topic_id, COUNT(DISTINCT uuid) AS n, SUM(shown_count) AS shown,"
    " SUM(rated) AS rated, AVG(dwell_ms) AS avg_dwell_ms, AVG(latency_ms) AS avg_latency_ms"
    " FROM topic_exposures GROUP BY skin, topic_id", "topic_exposure_aggregate")
aggregate(collect,
    "SELECT skin, topic_id, reason_id, pole_key, flank, state,"
    " COUNT(DISTINCT uuid) AS n, SUM(shown_count) AS shown"
    " FROM reason_exposures GROUP BY skin, topic_id, reason_id, pole_key, flank, state",
    "reason_exposure_aggregate")
print("export written to", OUT)
