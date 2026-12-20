# Independent verification of the reconciled reasonList heads — YoBiche

**Verifier:** YoBiche (independent of the application work; the Group G and Group J applications were mine, so this verification re-derives every number from the heads themselves rather than trusting the application reports). **Date:** 2026-12-06. **Heads verified:** FlexCapades Stage 1 `601eeccd`, capades-skins Stage 1 `90d1030` (exact SHAs, read by `git show` from origin).

**Verdict: PASS.** Every claim in the reconciliation record and the adjudication records reproduces independently from the heads. No discrepancies found.

## 1. Independent recount (from the skin files themselves, not the record)

| Skin | Topics | Poles | Reasons | Bad IDs | Bad fields |
|---|---|---|---|---|---|
| poliscapades | 111 | 333 | **1,143** | 0 | 0 |
| sexcapades | 382 | 730 | **1,458** | 0 | 0 |

The Polis total (1,143) and the Sex total (1,458) match the claimed totals exactly. Every reason ID matches `R:<topicId>:<poleKey>#<n>`; no reason carries any field outside `{id, text, source, weighable}`.

## 2. Byte-identity across all four production copies

- poliscapades: identical across app, hosted, qa, and capades-skins (MD5 `eb9de6cb51ed3711d34ecd5630a66340`).
- sexcapades: identical across all four copies (MD5 `1a28b6603f167d509238818a89b0b3ce`).
- All 25 skins byte-identical across all four places; only Polis and Sex carry a `reasonList`.

## 3. Pending, tombstones, and reuse

- Pending Polis: empty. Pending Sex: empty. **No pending poles remain.**
- Tombstoned: 63 IDs, all unique, **none reused** in any live reasonList.
- The 63 decompose as 32 Sex + 16 Polis Group G/R + 15 Polis Group J, matching the record.

## 4. Diff vs merge-base (is the diff exactly Stage 1 + adjudications?)

Merge-base: `2ee17353`. The diff touches 27 files: the 6 edited skins (Polis, Sex, Nous, Tech, Theori, Voca), the freeze snapshot, the reconciliation record, the reconciliation report, the taxonomy integration plan, the three adjudication records, the tooling, and the contract test. After stripping `reasonList` and excluding topic names (the 9 renames), the only differences in research text or ratings are the two documented Sex `move` corrections (t0406 stag + vixen, owner-ordered under the cuckqueen-dynamic convention, recorded in the record as `content_corrections`). No research text changed; no rating changed. The 9 renames were verified exactly in the Stage 1 verification and are unchanged since.

## 5. Tooling and tests on the exact heads

- Tooling `validate` (with `--skins-root` pointing at the capades-skins head): **PASS**, errors `[]`. Drift: Polis 0 exact / 0 enriched-prefix / 0 divergent / 333 reconciled; Sex 709 exact / 0 divergent / 21 reconciled.
- `check-links`: **PASS** (freeze hash linkage + reconciled coverage).
- `--strict-source`: **PASSES** (exit 0, errors `[]`) — no pending poles remain.
- Node suites: **10/10 PASS** (including taxonomy-integration, which computes the Polis expectation as base + added − retired and the Sex expectation the same way).

## 6. Chatterine's actual-data approval — corroborated

Chatterine's approval (`CHATTERINE-2026-12-06-POLIS-J-ACTUAL-DATA-APPROVAL`) states 25 active reasons across six Group J poles, 15 tombstones (1 remap, 14 retire), total Polis 1,143 independently counted, pending arrays empty. All four numbers reproduce independently here (25 reasons across the six Group J poles; 15 tombstones with 1 remap and 14 retire; Polis 1,143; both pending arrays empty). Her two-state #3 fallback approval is consistent with the record's rationale.

## Gates

- **Chatterine's semantic review:** PASS (draft ruling + actual-data approval, both owner-approved).
- **YoBiche's independent verification:** PASS (this report).
- **Group J ruling:** in (owner-approved).
- The Stage 1 merge remains stood down only on the owner's word to merge — the technical and semantic gates are all clear. **No merge, no deploy authorized by this verification.**
