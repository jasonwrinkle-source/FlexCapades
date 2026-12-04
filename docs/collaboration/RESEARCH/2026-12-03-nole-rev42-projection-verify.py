#!/usr/bin/env python3
"""Nole's independent re-implementation of Gemineigh's Rev 4.2 projection kernel (K_net+/Ks_net+).
Written from the model doc's formulas, not from the projection test suite. Shares only the
reference engine's normalize()/signed_components()/marks()/Catalog (the Rev 4.2 record layer).
Stdlib only. Run from anywhere: python3 2026-12-03-nole-rev42-projection-verify.py
"""
import importlib.util, json, math, os, re, statistics
HERE = os.path.dirname(os.path.abspath(__file__))
SK = os.path.join(HERE, "..", "..", "..", "app", "data", "skins")
spec = importlib.util.spec_from_file_location("e", os.path.join(HERE, "2026-12-02-grok-rev42-pair-engine.py"))
E = importlib.util.module_from_spec(spec); spec.loader.exec_module(E)

def js_round(x): return math.floor(x + 0.5)
def parse_float_js(d):  # JS parseFloat semantics (leading numeric prefix)
    m = re.match(r"\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?", d)
    return float(m.group(0)) if m else float("-inf")

def headlines(samples):
    groups, order, hl = {}, [], []
    for k, e in samples.items():
        if not e or not (e.get("payload") or {}).get("ratings"): continue
        s = e.get("stackKey") or e.get("stack")
        if s:
            if s not in groups: groups[s] = []; order.append(s)
            groups[s].append(k)
        elif e.get("kind") != "sample": hl.append(k)
    def lv(e):
        d = str(e.get("date")).strip() if e.get("date") is not None else ""
        return float("inf") if d.lower() == "present" else parse_float_js(d)
    for s in order:
        top = groups[s][0]
        for k in groups[s]:
            if lv(samples[k]) > lv(samples[top]): top = k
        hl.append(top)
    return hl

class Skin:
    def __init__(self, name):
        self.j = json.load(open(os.path.join(SK, name + ".json")))
        self.cat = E.Catalog(self.j); self.S = self.j["samples"]; self.hl = headlines(self.S)
        self.C, self.M = {}, {}
        for k, e in self.S.items():
            p = e.get("payload") or {}; c, m = {}, {}
            for t in self.cat.order:
                r = E.normalize(t, (p.get("ratings") or {}).get(t), self.cat)
                c[t] = E.signed_components(r) if r["rated"] else {}
                m[t] = E.marks(p, self.cat, t)
            self.C[k], self.M[k] = c, m
        # sigma_t: sqrt(mean over components of population variance across headline archetypes)/100
        self.sig = {}
        for t in self.cat.order:
            vecs = [self.C[a][t] for a in self.hl if self.C[a][t] and not self.M[a][t][0]]
            vs = []
            for ck in {c for v in vecs for c in v}:
                xs = [v[ck] for v in vecs if ck in v]
                if len(xs) >= 2:
                    mu = sum(xs) / len(xs); vs.append(sum((x - mu) ** 2 for x in xs) / len(xs) / 1e4)
            self.sig[t] = math.sqrt(sum(vs) / len(vs)) if (len(vecs) >= 2 and vs) else 0.0

    def K(self, u, a, disp, n_min=8):
        num = eu = ea = 0.0; nS = nU = 0; nums = eus = eas = 0.0
        for t in self.cat.order:
            if self.M[u][t][0] or self.M[a][t][0]: continue   # limits block
            cu, ca = self.C[u][t], self.C[a][t]
            if cu: nU += 1
            ks = [k for k in cu if k in ca]
            if not ks: continue
            nS += 1
            w = self.cat.share[t] * (E.FAV if (self.M[u][t][1] or self.M[a][t][1]) else 1.0)
            dot = opp = su = sa = 0.0
            for k in ks:
                x, y = cu[k], ca[k]
                if x * y < 0: opp += min(abs(x), abs(y)) / 100
                else: dot += (1 - abs(x - y) / 200) * math.sqrt(abs(x) * abs(y)) / 100
                su += abs(x) / 100; sa += abs(y) / 100
            n = len(ks); wd = w * self.sig[t] if disp else w
            num += wd * (dot - opp) / n; eu += wd * su / n; ea += wd * sa / n
            nums += w * (dot - opp) / n; eus += w * su / n; eas += w * sa / n
        if nS == 0: return None
        if disp and eu * ea <= 0: num, eu, ea = nums, eus, eas   # zero-dispersion fallback
        if eu * ea <= 0: return None
        k = num / math.sqrt(eu * ea)
        ramp = min(1.0, nS / min(n_min, max(1, nU)))
        return k, ramp, nS

def ranked(sk, u, disp, signed=False):
    out = []
    for a in sk.hl:
        r = sk.K(u, a, disp)
        if r:
            k, ramp, nS = r
            raw = 100 * (k if signed else max(0.0, k)) * ramp
            out.append((js_round(raw), sk.S[a]["name"], a, nS, k))
    out.sort(key=lambda x: (-x[0], x[1]))
    return out

if __name__ == "__main__":
    skins = E.SKINS
    res = {"hl": 0, "selffail": {}, "ties100": {}, "kmax_off": 0, "bound": 0, "signed_neg_top5": 0,
           "sp": {False: [], True: []}, "ns": {False: [], True: []}, "rank_change_signed": 0}
    cache = {}
    for s in skins:
        sk = cache[s] = Skin(s)
        if len(sk.hl) < 5: continue
        for u in sk.hl:
            res["hl"] += 1
            for disp in (False, True):
                arr = ranked(sk, u, disp)
                ks = [x[4] for x in arr]
                res["bound"] += sum(1 for k in ks if k < -1 - 1e-12 or k > 1 + 1e-12)
                if arr[0][2] != u or arr[0][0] != 100: res["selffail"][disp] = res["selffail"].get(disp, 0) + 1
                ties = [x for x in arr if x[2] != u and x[0] == 100]
                if ties: res["ties100"].setdefault(disp, []).append((s, u, [t[2] for t in ties]))
                res["sp"][disp].append(arr[0][0] - arr[4][0])
                ns = [x for x in arr if x[2] != u]
                if len(ns) >= 5: res["ns"][disp].append(ns[0][0] - ns[4][0])
                if disp:
                    sg = ranked(sk, u, True, signed=True)
                    if [x[2] for x in sg[:5]] != [x[2] for x in arr[:5]]: res["rank_change_signed"] += 1
                    res["signed_neg_top5"] += sum(1 for x in sg[:5] if x[0] < 0)
    print("headline archetypes:", res["hl"])
    print("self-projection failures K_net+/Ks_net+:", res["selffail"].get(False, 0), res["selffail"].get(True, 0))
    print("non-self ties at displayed 100:", {d: len(v) for d, v in res["ties100"].items()}, res["ties100"])
    print("bound violations:", res["bound"])
    for d in (False, True):
        print("disp" if d else "share", "median top5 spread", statistics.median(res["sp"][d]), "nonself", statistics.median(res["ns"][d]))
    print("Ks_net+ signed vs clamped: profiles with top-5 order change", res["rank_change_signed"], "| negative scores in signed top-5:", res["signed_neg_top5"])
    anchors = [("sexcapades", u) for u in ("adam", "sadist", "masochist", "eve", "submissive")] + \
              [("poliscapades", u) for u in ("pol-democrat", "pol-republican", "pol-libertarian")] + \
              [("questcapades", u) for u in ("maren", "theo", "priya")]
    for s, u in anchors:
        sk = cache[s]
        a, b = ranked(sk, u, False), ranked(sk, u, True)
        print(f"anchor {s}/{u}: K_net+ {a[0][0]-a[4][0]} ({a[0][0]}..{a[4][0]})  Ks_net+ {b[0][0]-b[4][0]} ({b[0][0]}..{b[4][0]})")
    sx = cache["sexcapades"]; tiny = 0; rp = []
    for u in sx.hl + ["adam", "eve"]:
        ns = [x for x in ranked(sx, u, True) if x[2] != u][:5]
        tiny += sum(1 for x in ns if x[3] < 8)
        rp += [(u, x[0], x[3]) for x in ns if x[2] == "roleplay-enthusiast"]
    print("Sexcapades profiles:", len(sx.hl) + 2, "| Ks_net+ non-self top-5 slots with S<8:", tiny, "/", 5 * (len(sx.hl) + 2))
    for u in ("sadist", "masochist"):
        r = [x for x in ranked(sx, u, True) if x[2] == "roleplay-enthusiast"]
        print(f"  Roleplay Enthusiast on {u}: score {r[0][0] if r else None}, shared {r[0][3] if r else None}, rank", [x[2] for x in ranked(sx, u, True)].index("roleplay-enthusiast") + 1 if r else None)
    print("  Roleplay Enthusiast in any non-self top-5:", rp)
