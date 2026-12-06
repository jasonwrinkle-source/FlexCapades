# Oikos paired-anchor fixture feasibility — 2026-12-06

**Research verdict:** fixtures feasible; numeric semantic eligibility **not established for any topic**. Initial Oikos release remains desired-only and separately gated. No production code, catalog, UI, data collection, merge or deployment changed. This report is Work's fixture research lane; Clawdia owns anchor/design reconciliation, YoBiche independent semantic/egress review.

## Pinned inputs and key result

- Owner's [projection/Oikos review and gates](2026-12-06-chatterine-projection-oikos-review.md), [semantic desk review](2026-12-06-chatterine-work-oikos-semantic-validation.md) and [owner confirmation](2026-12-06-chatterine-work-oikos-confirmation.md).
- Local checkout capades-skins at 0d291b8574b75f853f506219a7e64e1cad20fa2b, `independent-research/chatgpt-gpt-6.2-work-2026-12-04-oikos/wired-2026-12-05/oikoscapades.json`; exact file SHA-256 `018df77e7f45af06516fdd54b0b0a15e52642f376c4da5c26e01f4412a71a96b`. Reproducible against this file, not a claim about a future live build. FlexCapades source reference db2a4c47583a9f740ba45a46a6ebae052cfb9699, skin-loader/03-taxonomy-loader-layout.js: line scalar stored under line; negative means toward first pole, positive toward second, not rejection of first. Two sliders carry independent signed advocacy. Intensity/openness/receptivity not actual coordinates.
- **All eight direct arrangement candidates are line widgets.** That makes a line-only first research fixture tractable without solving the signed two-slider construct simultaneously. Of 23 contextual topics, 2 are lines and 21 are two-slider; of nine construct-drift topics, 7 are lines and 2 are two-slider. There are 17 lines, 23 two-sliders, 8 archetypes and 4 personas (JSON kind sample). The classification is triage only; no topic flag is promoted.
- Actual/desired paired arrangement questions below are **candidate research stimuli**, not a rewrite of the original desired advocacy question or an extra UI input. Comparing to the stored desired coordinate is only permitted if empirical comprehension confirms that coordinate expresses the same arrangement location. If it expresses strength of endorsement, preference neutrality, opposition or salience rather than arrangement location, keep original D-D exactly and render qualitative juxtaposition; any separate desired-arrangement rating would need separate owner authorization, not proposed here.

## Candidate line-anchor fixtures

Use the same reference object and meaning on both sides: “Where is your current [arrangement] on this continuum?” vs “Where would your preferred [arrangement] sit on that continuum?” Current status uses actual ordinary living arrangement; behavior examples use a consistent recent ordinary period only as a research candidate. For comparison tests, -100 points to listed first pole and +100 second. 0 means a genuine middle arrangement where meaningful, not unknown, indifference, refusal, or no opportunity. All numeric values authored **fictional fixtures**, never inferred placements for real people or catalog personas. Endpoints and middles should be checked in cognitive interviews, not hardcoded as extraction rules.

| Topic / real pole keys | -100 current / preferred anchor | 0 current / preferred candidate | +100 current / preferred anchor | Negative or ambiguous control |
|---|---|---|---|---|
| 0002 Building form detached/attached | exclusively detached residential building | regular use of both detached and attached homes, if participant sees meaningful midpoint | exclusively shares residential walls | apartment dweller advocating detached: distinguish actual positive / desired negative; shared workspace not home |
| 0004 Home size small/large | very limited floor area for fixed household needs | middle relative to the same household/use reference | ample floor area for same reference | same floor area with different household needs; not an income/wealth proxy |
| 0006 Household sharing private/shared | separate household with no co-residence | split ordinary home arrangements between separate and shared residence | co-resident household | private bedroom within shared domestic arrangements is not separate household |
| 0007 Generations separate/together | relevant adult generations live separately | split time/co-residence arrangements | relevant adult generations share home | no applicable second adult generation: unknown/not applicable; proximity not co-residence |
| 0010 Household animals animals/animal-free | companion animals present in ordinary household | only genuine split residency with/without animals; otherwise midpoint not meaningful | no household companion animals | current animal-free household can endorse pet companionship; visiting animal not necessarily household pet |
| 0011 Daily transport car/car-light | ordinary trips predominantly private-car dependent | similar practical reliance on car and shared/active travel | ordinary trips predominantly shared/active | owning car not evidence of use; no current trips unknown |
| 0021 Possessions few/many | minimal inventory under same household/use reference | middle inventory | extensive inventory under same reference | inventory inherited/forced, not personal value endorsement |
| 0028 Food pattern plant-centered/mixed | predominantly plant-centered ordinary meals | meaningful transition/middle between the *same* food-pattern anchors | regular plant and animal food pattern | no retained meal information unknown; economic/medical constraints not ethical endorsement |

**Binary-status caveat:** Building form, animals and generations (and sharing for some households) may not admit a meaningful midpoint for single ordinary arrangements. A line permits a neutral desired stance even when actual arrangements have only discrete categories. If actual 0 lacks a defensible arrangement meaning, no fictitious middle, and an indifference/uncertainty D=0 does not license an actual-vs-desired numeric distance. A genuine change of circumstances is not a neutral actual position by itself. Candidate scales must support meaningful interpolation before interpreting the geometry as more than ordered placement. Food pattern also has overlapping language: mostly plants may still contain animal foods; require distinguishable common endpoints rather than impose an arbitrary share threshold. Home size and possessions require a shared reference; same nominal count across differently sized households is not commensurate.

## Conditional/two-slider counterexamples (not adoption)

| Actual taxonomy topic | Example fixture and required behavior |
|---|---|
| 0001 Tenure own/rent (two sliders) | Nora rents, wants ownership; desired opposition to renting is an endorsement value, not a missing rental allocation. Neither title nor lease (guest/informal arrangement) is not (-100,-100). No number without common independent anchors. |
| 0013 Work location on-site/flexible-location | Hybrid worker may report both. No present paid work = not applicable; no remote access does not mean opposition. A ratio of remote days and strength of support are different constructs. |
| 0022 Product lifetime repair/replace | Someone with no recent equipment failure supplies no evidence for either practice. Both repair and replacement may occur in different events; choose consistent reference in candidate wording. |
| 0026 Food preparation cook/convenience | Frequent cooking and convenience may coexist; household division of labor affects reported lived practice. Independent anchors required. |
| 0035 Belonging local/distributed | Relationship distance distribution is not intensity of belonging. Construct drift: qualitative only absent matched definition. |
| 0039 Digital presence connected/limited (line) | Limited internet access vs selective connectivity by preference is not equivalent. Construct drift, no numeric gap solely from access. |

Two-slider geometry test vectors explicitly use synthetic *already comparable* coordinates: A=(30,90), D=(80,60) => distance 0.20; gap D-A=(50,-30). A=(100,100), D=(-100,-100) => 1.00. Missing second coordinate => unavailable, even if first is known and same. A=(0,0) may be valid only for an actual construct with explicitly meaningful zero on both independent scales. Negative actual coordinates require specific validated meaning; "has none" must not be converted to negative advocacy. No-signed-actual compatibility is a valid research finding.

## Fixture acceptance matrix

Concrete synthetic examples; each expected numeric case assumes validated matching construct, not a passed production gate.

| Case | A | D | Expected |
|---|---|---|---|
| Same line arrangement | -100 | -100 | 0 |
| Opposite line arrangements | -100 | +100 | 1 |
| Actual middle, desired left | 0 | -100 | .5 only if both placements mean same arrangement; not indifference |
| Desired endorsement intensity vs actual location | 30 | 30 | numeric unavailable if semantics differ; equality of numbers is immaterial |
| Actual-only available | 0 | missing | no gap; actual layer entry stands alone |
| Settlement two constructs | compact because walkable rural village | dispersed because wants space | no numeric gap until shared axis established |
| Asymmetric external share | Alice authorized A, Bob authorized D | Bob A excluded or unavailable | Alice→Bob eligible only if common construct and both values known; reverse unavailable, no exclusion cause |
| Practitioner own D withheld | Alice authorized A | Alice's D excluded, Bob's D authorized | cross-person actual→desired can work; no practitioner self-gap/status inferred or disclosed |
| Repaint | unrelated profile supplies same-ID custom label | current subject + canonical taxonomy unchanged | desired/actual eligibility, label, shape and result invariant; shared resolver dependency |
| Layer exclusion | existing authorized scope would otherwise include A | layer switched off | no actual or derived material on any outbound surface; no additional per-topic controls |
| No numerical actual portable receipt | actual comparison computed locally if eligible | receipt generation | do not include numerical portable actual despite local availability until separately validated |

Biography fixtures: Nora current rental vs desired ownership; Maya actual co-residence for cost vs preferred separate space; Sam actual moves for jobs vs desire to settle near friends (not leisure travel); Eli car-dependent trips/rural workshop, no inferred current caregiving, shared housing or tenure. Explicit facts may support qualitative endpoints for testing, but no precise magnitudes automatically assigned. Curators can author numeric fictional test placements with explicit fictional provenance and written basis; original 8 archetypes remain desired-only; fictional persona/Ensemble placements must trace to biography and not change canon automatically.

## Reproducible arithmetic/shape checks (not empirical validation)

Run Python 3 standard library below on pinned Oikos file. Executed: **14,800 grid comparisons PASS** (17×25 + 23×625), plus missing/zero/invalid/withheld cases for each topic. Checks are reference-harness behavior, not browser/runtime integration or implementation certification. Explicit Boolean/string/nonfinite/out-of-range invalid; current general desired normalizer coerces numeric inputs, so future actual parser must reject or explicitly validate rather than assume existing desired parser is strict. No desired normalizer modification authorized. No threshold or eligibility adopted.

```python
import json, sys, collections, hashlib, itertools, math
p=sys.argv[1]
raw=open(p,'rb').read()
skin=json.loads(raw)
topics={t['id']:t for c in skin['categories'] for t in c['topics']}
direct={2,4,6,7,10,11,21,28}
drift={3,8,16,20,24,30,31,35,39}
kind=lambda n:'A' if n in direct else 'C' if n in drift else 'B'
counts=collections.Counter((kind(int(k[3:])),t['widget']) for k,t in topics.items())
assert len(topics)==40 and len(skin['categories'])==8
assert counts=={('A','trilinear-line'):8,('B','trilinear-line'):2,('B','linear-sliders'):21,('C','trilinear-line'):7,('C','linear-sliders'):2}
assert skin['meter']=='commitment'
assert collections.Counter(s['kind'] for s in skin['samples'].values())=={'archetype':8,'sample':4}
print(hashlib.sha256(raw).hexdigest(),dict(sorted(counts.items())))
# Synthetic reference harness only. Contract eligibility is exogenous, not derived
# from ratings, biographies, or A/B/C labels.
def valid(v):
    return type(v) in (int,float) and math.isfinite(v) and -100<=v<=100
def distance(keys,a,d,commensurable,scope=True):
    if not commensurable or not scope or a is None or d is None:return None
    if not all(valid(x.get(k)) for x in (a,d) for k in keys):return None
    return sum(abs(a[k]-d[k]) for k in keys)/(200*len(keys))
grid=(-100,-50,0,50,100)
n=0
for tid,t in topics.items():
    keys=['line'] if t['widget']=='trilinear-line' else [p['key'] for p in t['poles']]
    vals=list(itertools.product(grid,repeat=len(keys)))
    for a,d in itertools.product(vals,repeat=2):
        a,d=dict(zip(keys,a)),dict(zip(keys,d))
        dist=distance(keys,a,d,True)
        assert 0<=dist<=1 and dist==distance(keys,d,a,True)
        assert (dist==0)==(a==d)
        assert distance(keys,a,d,False) is None
        assert distance(keys,a,d,True,False) is None
        n+=1
    zero=dict.fromkeys(keys,0)
    assert distance(keys,zero,zero,True)==0
    for k in keys:
        for bad in (None,True,"0",math.nan,math.inf,-101,101):
            assert distance(keys,{**zero,k:bad},zero,True) is None
        assert distance(keys,{j:0 for j in keys if j!=k},zero,True) is None
    assert distance(keys,None,zero,True) is None
print(n,'grid comparisons; per-topic missing/zero/invalid/withheld cases PASS')
```

## Proposed research procedure and next gates

1. Clawdia reviews candidate prompts against exact topic and existing desired interpretation (including polarity, no forced midpoint and no silent desired-scale change). Start with the eight line candidates. For each, paired fictional vignettes include arrangement vs endorsement conflict and missing/not applicable; ask participants to explain what first/middle/second and their own desired 0 mean. Counterbalance Actual/Desired wording and order in a research setting, no permanent new UI.
2. In a separately authorized, consented construct study, use diverse household, geographic and life-stage settings; repeat unchanged vignettes to distinguish unstable anchors and test everyday language comprehension. No collection now; no public personal actual records or survey egress. Numeric promotion requires independently reviewed evidence that both coordinates mean comparable arrangement, same polarity and scale; unknown and unavailable correctly distinguished, no automatic conversion from strength of advocacy. Exact sample sizes and empirical cutoffs are research candidates, not adopted parameters. If evidence fails, continue qualitative rendering. One-sided actual information remains valid without numeric comparison.
3. YoBiche independent review of semantic/egress checks remains mandatory; source/browser tests only when authorized build exists. Initial desired-only release, separate actual implementation commission, shared scoped resolver, old-reader roundtrip loss warning, authorized-scope and visible ordinary-sharing disclosure with one layer exclusion remain prerequisites. No BLE dependency. Stats safeguards and numerical portable actual receipts remain gated independently.

**Recommendation:** proceed with candidate line-anchor validation design; do not yet promote any numeric actual topic. The fixture approach is feasible without adding user controls, committing real-life data, or changing desired advocacy. If validation cannot bridge the original desired coordinate and actual arrangement, retain qualitative juxtaposition and return only genuine new design decisions to owner.
