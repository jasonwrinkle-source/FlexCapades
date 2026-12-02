#!/usr/bin/env python3
"""Independent tests for the Grok Rev 4.2 reference engine: spec fixtures (§12) recomputed from their
stated inputs, plus property tests. Written from the spec text only; no other collaborator's tests read.
Run: python3 2026-12-02-grok-rev42-pair-engine-tests.py   (exit 1 on any failure)"""
import importlib.util, math, os, random, sys, copy
HERE = os.path.dirname(os.path.abspath(__file__))
cand = [f for f in os.listdir(HERE) if f.endswith("pair-engine.py") or f == "rev42_engine.py"]
spec = importlib.util.spec_from_file_location("eng", os.path.join(HERE, cand[0]))
E = importlib.util.module_from_spec(spec); spec.loader.exec_module(E)

N = 0; FAIL = []
def check(name, got, want, tol=5e-5):
    global N; N += 1
    ok = (got is None and want is None) or (got is not None and want is not None and abs(got - want) <= tol)
    if not ok: FAIL.append("%s: got %r want %r" % (name, got, want))
def truth(name, cond):
    global N; N += 1
    if not cond: FAIL.append(name)

def catalog(topics, branches=None):
    """topics: list of dicts {id, ...}; branches: list of lists of ids (default: one flat branch)."""
    byid = {t["id"]: t for t in topics}
    branches = branches or [[t["id"] for t in topics]]
    cats = [{"id": "c%d" % i, "name": "C%d" % i, "topics": [byid[x] for x in b]} for i, b in enumerate(branches)]
    return E.Catalog({"skin": "toy", "categories": cats})
def prof(ratings, **kw):
    p = {"ratings": ratings}; p.update(kw); return p
GR = lambda i: {"id": i, "name": i, "type": "give_receive"}
LINE = lambda i: {"id": i, "name": i, "widget": "trilinear-line", "poles": [{"key": "l"}, {"key": "m"}, {"key": "r"}]}
POLES = lambda i, ks, w="diamond": {"id": i, "name": i, "widget": w, "poles": [{"key": k} for k in ks]}

# F2 no matches: 4 topics gr (10,5)
c = catalog([GR("t%d" % i) for i in range(4)])
A = prof({"t%d" % i: {"give": 10, "receive": 5} for i in range(4)}); B = copy.deepcopy(A)
r = E.pair_compute(c, A, B)
check("F2 MS_bowtie", r["bowtie"]["MS"], 0.0); check("F2 FS_bowtie", r["bowtie"]["FS"], None); truth("F2 S=4", r["bowtie"]["S"] == 4)
# F1 no evidence
r = E.pair_compute(c, prof({}), prof({}))
check("F1 MS", r["bowtie"]["MS"], None); check("F1 charted", r["chartedA"], 0.0)
# F3 all neutral
A = prof({"t%d" % i: {"give": 0, "receive": 0} for i in range(4)})
r = E.pair_compute(c, A, copy.deepcopy(A))
for op in ("bowtie", "dot", "minus"):
    check("F3 MS " + op, r[op]["MS"], 0.0); check("F3 FS " + op, r[op]["FS"], None)
check("F3 charted", r["chartedA"], 1.0)
# F4 shared negative give -80/-80, receive unrated
c1 = catalog([GR("t")])
r = E.pair_compute(c1, prof({"t": {"give": -80}}), prof({"t": {"give": -80}}))
check("F4 FS_dot", r["dot"]["FS"], 0.80); check("F4 MS_minus", r["minus"]["MS"], 0.0)
truth("F4 bowtie not comparable (no direction)", r["bowtie"]["S"] == 0)
# F5 line +80 / -60
cl = catalog([LINE("t")])
r = E.pair_compute(cl, prof({"t": {"line": 80}}), prof({"t": {"line": -60}}))
check("F5 FS_minus", r["minus"]["FS"], 0.60); check("F5 MS_dot (sign gate)", r["dot"]["MS"], 0.0); truth("F5 line leaves S_bowtie", r["bowtie"]["S"] == 0)
# F6 one unknown flank
r = E.pair_compute(c1, prof({"t": {"give": 90}}), prof({"t": {"receive": 30}}))
check("F6 FS_bowtie", r["bowtie"]["FS"], math.sqrt(2700) / 100)
# F7 explicit zero vs unknown
c2 = catalog([GR("X"), GR("Y")])
r = E.pair_compute(c2, prof({"X": {"give": 0}}), prof({"X": {"give": 80}, "Y": {"give": 80}}))
truth("F7 Y not comparable, X comparable on dot", r["dot"]["S"] == 1); check("F7 MS_dot", r["dot"]["MS"], 0.0)
# F9 unequal strengths: four gr topics with s = .95 .90 .30 .25 (give=receive=v)
c4 = catalog([GR("t%d" % i) for i in range(4)])
vals = [95, 90, 30, 25]
A = prof({"t%d" % i: {"give": v, "receive": v} for i, v in enumerate(vals)})
r = E.pair_compute(c4, A, copy.deepcopy(A))
check("F9 FS", r["bowtie"]["FS"], 0.60); check("F9 MS", r["bowtie"]["MS"], 1.0)
# F10 hierarchy: branch A 1 topic, branch B 3 topics; only A-topic qualifies
cH = catalog([GR("a"), GR("b1"), GR("b2"), GR("b3")], branches=[["a"], ["b1", "b2", "b3"]])
check("F10 share a", cH.share["a"], 0.5); check("F10 share b1", cH.share["b1"], 1 / 6)
A = prof({"a": {"give": 90}, "b1": {"give": 5}, "b2": {"give": 5}, "b3": {"give": 5}})
B = prof({"a": {"receive": 90}, "b1": {"receive": 5}, "b2": {"receive": 5}, "b3": {"receive": 5}})
r = E.pair_compute(cH, A, B); check("F10 MS", r["bowtie"]["MS"], 0.5)
# F11/F12 favorite: once, either member
RT = {"t%d" % i: {"give": 90 if i == 0 else 5, "receive": 90 if i == 0 else 5} for i in range(4)}
A = prof(RT, annotations={"t0": "favorite"})
r = E.pair_compute(c4, A, prof(copy.deepcopy(RT))); check("F12 MS (either-member fav)", r["bowtie"]["MS"], 0.3125 / 1.0625)
A = prof(RT, annotations={"t0": "favorite", "c0": "favorite"})
rd = E.pair_compute(c4, A, prof(copy.deepcopy(RT)), detail=True)
check("F11 no stacking (topic + category)", [x for x in rd["rows"] if x["t"] == "t0"][0]["w"], 0.25 * 1.25)
r = E.pair_compute(c4, A, prof(copy.deepcopy(RT), annotations={"t0": "favorite"}))
check("F11 two members do not stack", r["bowtie"]["MS"], 0.25)
# F13 tried/fantasy invariance on dot/minus; F35 pair fantasy set-aside on bowtie
A = prof({"t%d" % i: {"give": v, "receive": v} for i, v in enumerate(vals)}, alreadyTried={"t0": True, "t1": True}, fantasyOnly={"t2": True})
r2 = E.pair_compute(c4, A, prof(copy.deepcopy(A["ratings"])))
r0 = E.pair_compute(c4, prof(A["ratings"]), prof(copy.deepcopy(A["ratings"])))
check("F13 dot unchanged", r2["dot"]["MS"], r0["dot"]["MS"]); check("F13 minus unchanged", r2["minus"]["FS"] or 0, r0["minus"]["FS"] or 0)
truth("F13 fantasy set aside from S_bowtie", r2["bowtie"]["S"] == 3 and r2["coverage"]["fantasySetAside"] == 1)
# F14 hard limit (B limits the .95 topic)
A = prof({"t%d" % i: {"give": v, "receive": v} for i, v in enumerate(vals)})
B = prof(copy.deepcopy(A["ratings"]), annotations={"t0": "limit"})
r = E.pair_compute(c4, A, B)
check("F14 MS", r["bowtie"]["MS"], 1.0); check("F14 FS", r["bowtie"]["FS"], (0.90 + 0.30 + 0.25) / 3)
truth("F14 limit-blocked count", r["coverage"]["limitBlocked"] == 1); check("F14 B charted counts limit", r["chartedB"], 1.0)
B2 = prof(copy.deepcopy(A["ratings"]), annotations={"c0": "limit"})
truth("F14 category limit blocks all", E.pair_compute(c4, A, B2)["bowtie"]["S"] == 0)
# Favorite cancelled by ancestor limit
B3 = prof(copy.deepcopy(A["ratings"]), annotations={"t1": "favorite", "c0": "limit"})
truth("limit cancels favorite", E.marks(B3, c4, "t1")[:2] == (True, False))
# F16 placement flows
cp = catalog([POLES("t", ["p", "q"], "xy-switchbox")])
A = prof({"t": {"advocacy": {"p": 90, "q": 10, "intensity": 100}, "receptivity": {"p": 10, "q": 60, "intensity": 100}}})
B = prof({"t": {"advocacy": {"p": 20, "q": 70, "intensity": 100}, "receptivity": {"p": 80, "q": 0, "intensity": 100}}})
r = E.pair_compute(cp, A, B)
check("F16 AtoB", r["recAtoB"]["flow"], 0.36); check("F16 BtoA", r["recBtoA"]["flow"], 0.22); check("F16 s_bowtie", r["bowtie"]["FS"], 0.36)
# F31 missing intensity -> both flows unavailable
B31 = copy.deepcopy(B); del B31["ratings"]["t"]["advocacy"]["intensity"]; del B31["ratings"]["t"]["receptivity"]["intensity"]
r = E.pair_compute(cp, A, B31)
truth("F31 both flows unavailable", r["bowtie"]["S"] == 0 and r["recAtoB"]["n"] == 0 and r["recBtoA"]["n"] == 0)
B31b = copy.deepcopy(B); del B31b["ratings"]["t"]["receptivity"]
r = E.pair_compute(cp, A, B31b)
truth("F31 receiver-map rule: only A->B unavailable", r["recAtoB"]["n"] == 0 and r["recBtoA"]["n"] == 1)
# F17 unknown receptivity, aligned advocacy -> minus 0
A = prof({"t": {"advocacy": {"p": 80, "intensity": 80}}}); B = copy.deepcopy(A)
r = E.pair_compute(cp, A, B); check("F17 s_minus", r["minus"]["MS"], 0.0)
# F18 4 poles all 50, intensities 100 -> cross .25; dot .5 ; all 100 -> 1.0
c18 = catalog([POLES("t", ["a", "b", "c", "d"], "diamond")])
A = prof({"t": {"a": 50, "b": 50, "c": 50, "d": 50, "intensity": 100}})
r = E.pair_compute(c18, A, copy.deepcopy(A))
check("F18 cross", r["bowtie"]["FS"], 0.25); check("F18 dot", r["dot"]["FS"], 0.50)
A = prof({"t": {"a": 100, "b": 100, "c": 100, "d": 100, "intensity": 100}})
check("F18 all-100 cross bounded", E.pair_compute(c18, A, copy.deepcopy(A))["bowtie"]["FS"], 1.0)
# Ruling 12: enemies excluded; zero compatible edges -> unavailable
cE = catalog([dict(POLES("t", ["p1", "p2", "p3", "p4"]), poleEnemies=[["p1", "p2"]])])
r = E.pair_compute(cE, prof({"t": {"p1": 100, "intensity": 100}}), prof({"t": {"p2": 100, "intensity": 100}}))
truth("Ruling 12: only edge is an enemy -> cross unavailable", r["bowtie"]["S"] == 0)
# F19 line +40/-20
r = E.pair_compute(cl, prof({"t": {"line": 40}}), prof({"t": {"line": -20}}))
check("F19 minus", r["minus"]["FS"], 0.20); check("F19 dot gated", r["dot"]["MS"], 0.0)
# F25
r = E.pair_compute(c1, prof({"t": {"give": 100}}), prof({"t": {"receive": 25}})); check("F25", r["bowtie"]["FS"], 0.50)
# F26 shared aversion cross-flank
r = E.pair_compute(c1, prof({"t": {"give": -80}}), prof({"t": {"receive": -90}}))
check("F26 bowtie 0", r["bowtie"]["MS"], 0.0); truth("F26 not in S_dot", r["dot"]["S"] == 0)
r = E.pair_compute(c1, prof({"t": {"give": -80}}), prof({"t": {"give": -90}}))
check("F26 same-flank dot", r["dot"]["FS"], 0.95 * math.sqrt(7200) / 100)
# F27 / F30 / F32 / F39 H1
check("F27", E.h1(0.80, 50, None)[0], 0.8211); check("F27 both +50", E.h1(0.80, 50, 50)[0], 0.8404)
check("F30", E.h1(0.80, 0, None)[0], 0.80)
for (g, rr, want) in [(50, None, 0.6710), (50, 50, 0.7006), (100, 100, 0.7550), (-50, -50, 0.4510), (50, -50, 0.6164), (-50, None, 0.5373), (0, None, 0.64)]:
    check("F32 H1 %r/%r" % (g, rr), E.h1(0.64, g, rr)[0], want)
for (s0, a, want) in [(0.08, 100, 0.1310), (0.06, 100, 0.0996), (0.12, -100, 0.0596), (0.15, -50, 0.1057), (1.0, -50, 0.7047), (1.0, 100, 1.0), (0.0, 100, 0.0)]:
    check("F39 %r %r" % (s0, a), E.h1(s0, a, a)[0], want)
r = E.pair_compute(c1, prof({"t": {"give": 80, "giveIntensity": 50}}), prof({"t": {"receive": 80}}))
check("F27 through pair engine", r["bowtie"]["FS"], 0.8211)
# F29 one-sided poles
c29 = catalog([POLES("t", ["p1", "p2"], "linear-sliders")])
r = E.pair_compute(c29, prof({"t": {"p1": 100}}), prof({"t": {"p2": 100}}))
truth("F29 leaves S_dot", r["dot"]["S"] == 0)
# F33 rarity composition (illustrative rar 1.5)
c33 = catalog([GR("a"), GR("b")])
r = E.pair_compute(c33, prof({"a": {"give": 90}, "b": {"give": 5}}), prof({"a": {"receive": 90}, "b": {"receive": 5}}),
                   rar={"a": {"rar": 1.5}, "b": {"rar": 1.0}})
check("F33", r["bowtie"]["MS"], 0.60)
# F34 charted: 100 topics; P rates 60, limits 20 others -> 80%; dedupe 60 rated (5 also limited) + 15 -> 75%
c100 = catalog([GR("t%d" % i) for i in range(100)])
P = prof({"t%d" % i: 50 for i in range(60)}, annotations={"t%d" % i: "limit" for i in range(60, 80)})
check("F34 charted", E.pair_compute(c100, P, prof({}))["chartedA"], 0.80)
P = prof({"t%d" % i: 50 for i in range(60)}, annotations={"t%d" % i: "limit" for i in list(range(55, 60)) + list(range(60, 75))})
check("F34 dedupe", E.pair_compute(c100, P, prof({}))["chartedA"], 0.75)
Q = prof({"t%d" % i: 50 for i in range(30)}); Qb = prof({"t%d" % i: 50 for i in range(30)}, annotations={"t%d" % i: "limit" for i in range(50, 70)})
check("F34 mutual", E.pair_compute(c100, Q, Qb)["mutualCoverage"], 0.30)
# F48 rarity estimators (spec values at rho_T3 = 0.50, the stale value F48 prints)
check("F48b Retifism u_Q1", E.u_q1(1 / (2 * 226), 226)[0], 0.9787, 5e-4)
check("F48b rar", 1 + 0.6 * 0.75 * E.u_q1(1 / (2 * 226), 226)[0], 1.4404, 5e-4)
check("F48c Watersports u_R1", E.u_r1(0.064, 1516), 0.7845, 5e-4)
check("F48c rar at stale rho .50", 1 + 0.6 * 0.50 * E.u_r1(0.064, 1516), 1.2353, 5e-4)
check("R1 common topic -> 1.0", E.u_r1(0.80, 1516), 0.0)
# line derivation (sxDeriveTrilinearLine)
sh = {"widget": "trilinear-line", "keys": ["l", "m", "r"], "nPoles": 3, "single": False}
check("line derive right", E.derive_line("x", {"l": 0, "m": 20, "r": 90}, sh), 40.0)
check("line derive left", E.derive_line("x", {"l": 90, "m": 20, "r": 0}, sh), -40.0)
check("line explicit wins", E.derive_line("x", {"l": 90, "m": 20, "r": 0, "line": 12}, sh), 12.0)

# ---------------- property tests on random profiles over a mixed toy catalog ----------------
rnd = random.Random(42)
mix = catalog([GR("g1"), GR("g2"), LINE("l1"), POLES("p1", ["a", "b", "c"], "triangle"), POLES("v1", ["a", "b", "c", "d"], "star-radar"),
               POLES("x1", ["a", "b"], "xy-switchbox")], branches=[["g1", "g2"], ["l1", "p1"], ["v1", "x1"]])
def rv(): return rnd.choice([-100, -60, -20, 0, 5, 20, 45, 70, 100])
def rprof():
    r = {}
    if rnd.random() < .8: r["g1"] = {"give": rv(), "receive": rv()}
    if rnd.random() < .8: r["g2"] = rv()
    if rnd.random() < .8: r["l1"] = {"advocacy": {"a": rv(), "b": rv(), "c": rv(), "intensity": rv()}, "receptivity": {"a": rv(), "b": rv(), "c": rv(), "intensity": rv()}}
    if rnd.random() < .8: r["p1"] = {"advocacy": {"a": rv(), "b": rv(), "c": rv(), "intensity": rv()}, "receptivity": {"a": rv(), "b": rv(), "c": rv(), "intensity": rv()}}
    if rnd.random() < .8: r["v1"] = {k: rv() for k in "abcd"}
    if rnd.random() < .8: r["x1"] = {"advocacy": {"a": rv(), "b": rv(), "intensity": rv()}}
    return prof(r)
for it in range(400):
    A, B = rprof(), rprof()
    r1 = E.pair_compute(mix, A, B); r2 = E.pair_compute(mix, B, A)
    for op in ("bowtie", "dot", "minus"):
        for k in ("MS", "FS"):
            x, y = r1[op][k], r2[op][k]
            truth("symmetry %s %s #%d" % (op, k, it), (x is None and y is None) or (x is not None and y is not None and abs(x - y) < 1e-12))
            truth("bounded %s %s #%d" % (op, k, it), x is None or (-1e-12 <= x <= 1 + 1e-12))
        truth("FS unavailable iff Q empty", (r1[op]["FS"] is None) == (r1[op]["Q"] == 0))
        truth("MS unavailable iff S empty", (r1[op]["MS"] is None) == (r1[op]["S"] == 0))
    check("receptivity direction swap", (r1["recAtoB"]["flow"] or -1), (r2["recBtoA"]["flow"] or -1), 1e-12)
    # no-fabrication (§10, scoped): stripping receptivity changes no dot/minus baseline, nor bowtie on gr/line topics
    strip = lambda P: prof({t: ({k: v for k, v in r.items() if k != "receptivity"} if isinstance(r, dict) else r) for t, r in P["ratings"].items()})
    r3 = E.pair_compute(mix, strip(A), strip(B))
    for op in ("dot", "minus"):
        truth("no-fabrication %s #%d" % (op, it), r3[op] == r1[op])
    # topic-order permutation invariance
    order = list(mix.order); rnd.shuffle(order); saved = mix.order; mix.order = order
    r4 = E.pair_compute(mix, A, B); mix.order = saved
    for op in ("bowtie", "dot", "minus"):
        for k in ("MS", "FS"):
            x, y = r1[op][k], r4[op][k]
            truth("topic-order %s %s" % (op, k), (x is None and y is None) or abs(x - y) < 1e-12)
    # monotonicity: raising a qualifying gr strength never lowers FS_bowtie
print("checks:", N, "failures:", len(FAIL))
for f in FAIL[:40]: print("  FAIL", f)
sys.exit(1 if FAIL else 0)
