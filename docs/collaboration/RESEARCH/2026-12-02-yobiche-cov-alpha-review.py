"""Independent Cov_alpha review — written from Gemini's §2 definitions only.
No reuse of her suite or evaluator. Checks:
 1. Theorem 2.1 validity range (0.5, 1) for g_tier
 2. Section 1D hazard numbers (raw 0.545 -> 0.818, thin 0 -> 1, Cov monotone)
 3. Lineage numbers 0.6364 -> 0.4773
 4. Exhaustive monotonicity + submodularity over random small universes
 5. Calibration: 1 new (0.75) beats 2 backups (0.50), ties 3 (0.75)
"""
import itertools, random

def g(c, alpha=0.75):
    return 0.0 if c == 0 else (alpha if c == 1 else 1.0)

def cov(cast, reqs, covers, alpha=0.75, lineage=None):
    # covers: member -> set of req ids; lineage: member -> family tag
    total = sum(w for _, w in reqs)
    s = 0.0
    detail = {}
    for r, w in reqs:
        witnesses = set()
        for m in cast:
            if r in covers.get(m, set()):
                witnesses.add(lineage.get(m, m) if lineage else m)
        c = len(witnesses)
        s += w * g(c, alpha)
        detail[r] = c
    return s / total, detail

fails = []
def check(name, ok, info=""):
    print(("PASS " if ok else "FAIL ") + name + (" | " + info if info else ""))
    if not ok:
        fails.append(name)

# 1. Validity range: concavity needs d1>=d2>=d3>=0 where d1=a, d2=1-a, d3=0;
#    P6 needs a > 1-a; P3 needs 0 < a < 1.
for a in [0.40, 0.50, 0.60, 0.75, 0.90, 1.00]:
    d = [g(1, a) - g(0, a), g(2, a) - g(1, a), g(3, a) - g(2, a)]
    concave = d[0] >= d[1] >= d[2] >= 0
    p6 = d[0] > d[1]
    p3 = 0 < g(1, a) < 1
    expect = (a > 0.5) and (a < 1.0)  # all three hold iff a in (0.5, 1)
    check(f"alpha={a}: all P3+P5+P6 hold iff in (0.5,1)",
          (concave and p6 and p3) == expect,
          f"deltas={d}, concave={concave}, P6={p6}, P3={p3}")

# 2. Section 1D hazard
reqs = [("r1", 1.0), ("r2", 2.0), ("r3", 1.5), ("r4", 1.0)]
covers = {"m1": {"r1", "r2"}, "m1b": {"r1", "r2"}, "m2": {"r2", "r3"}}
c0, d0 = cov({"m1", "m1b"}, reqs, covers)
c1, d1 = cov({"m1", "m1b", "m2"}, reqs, covers)
raw0 = sum(w for r, w in reqs if d0[r] >= 1) / 5.5
raw1 = sum(w for r, w in reqs if d1[r] >= 1) / 5.5
thin0 = sum(1 for r, w in reqs if d0[r] == 1)
thin1 = sum(1 for r, w in reqs if d1[r] == 1)
check("1D: raw 3.0/5.5 -> 4.5/5.5, thin 0 -> 1, Cov rises",
      abs(raw0 - 3.0/5.5) < 1e-9 and abs(raw1 - 4.5/5.5) < 1e-9
      and thin0 == 0 and thin1 == 1 and c1 > c0,
      f"raw {raw0:.4f}->{raw1:.4f}, thin {thin0}->{thin1}, Cov {c0:.4f}->{c1:.4f}")

# 3. Lineage numbers
covers2 = {"m2": {"r2", "r3"}, "m4": {"r2", "r3"}}
nc, _ = cov({"m2", "m4"}, reqs, covers2)
wc, wd = cov({"m2", "m4"}, reqs, covers2, lineage={"m2": "family_X", "m4": "family_X"})
check("1B: lineage 0.6364 -> 0.4773, backed -> thin",
      abs(nc - 0.6364) < 5e-5 and abs(wc - 0.4773) < 5e-5
      and wd["r2"] == 1 and wd["r3"] == 1,
      f"uncollapsed={nc:.4f}, collapsed={wc:.4f}")

# 4. Exhaustive monotonicity + submodularity, random small universes
random.seed(20261202)
bad_mono = bad_sub = 0
for trial in range(60):
    n_req = random.randint(2, 5)
    members = [f"m{i}" for i in range(random.randint(2, 5))]
    rq = [(f"r{i}", random.choice([0.5, 1.0, 1.5, 2.0])) for i in range(n_req)]
    cv = {m: {r for r, _ in rq if random.random() < 0.5} for m in members}
    subs = [frozenset(s) for k in range(len(members) + 1)
            for s in itertools.combinations(members, k)]
    val = {s: cov(set(s), rq, cv)[0] for s in subs}
    for A in subs:
        for m in members:
            if m in A:
                continue
            if val[A | {m}] < val[A] - 1e-12:
                bad_mono += 1
            for B in subs:
                if A <= B and m not in B:
                    if val[B | {m}] - val[B] > val[A | {m}] - val[A] + 1e-12:
                        bad_sub += 1
check("Exhaustive mono+submod over 60 random universes",
      bad_mono == 0 and bad_sub == 0, f"mono violations={bad_mono}, submod={bad_sub}")

# 5. Calibration
check("Calibration: 1 new (0.75) > 2 backups (0.50), = 3 backups (0.75)",
      abs(g(1) - 0.75) < 1e-12 and abs(2 * (1 - g(1)) - 0.50) < 1e-12
      and abs(3 * (1 - g(1)) - 0.75) < 1e-12)

print(f"\nTOTAL: {10 - len(fails)}/10 passed, {len(fails)} failed")
raise SystemExit(1 if fails else 0)
