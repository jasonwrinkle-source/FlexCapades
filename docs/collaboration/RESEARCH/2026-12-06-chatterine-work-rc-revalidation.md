# Independent release candidate revalidation — 2026-12-06 CST

Owner authorized revalidation only. Isolated detached checkouts; no merge/deploy.

| Revision | Node suites | Bundle freshness |
|---|---|---|
| b15fc6855b92cef6e8740bcd52df132dc9579ffa | 3/3 | stale |
| 3ef28048669ad71513f2851bb598b393f86150fc (RC 0838 Steward head) | 3/3 | stale |
| 9f24e2023177c9f67e65f1c8f326912e6f1368d5 (actual Reveal + Steward merge) | 4/4 | stale |
| c0d2f339d38299c20ef5d8e05a5c8d1c9e78ebc3 (current main) | 7/7 | fresh |

Ran every tests/*.cjs and packaging-scripts/check-bundle-freshness.py in each isolated checkout. 17/17 source suite runs passed; the later heads additionally exercise 100 assembled skin/operation contracts. Zero-threshold Veil, absent predicate fail-closed, and caller override canary checks pass. Historical bundle freshness returns 1 and regenerates data-bootstrap.js. Actual diff includes removal of hasVeil > 0 shortcut, mandatory canonical predicate, removal of caller-supplied note override. Combined merge additionally has stale Reveal changes. Thus source PASS does not certify old runtime artifact. No archive checksum independently verified; tested exact source heads and actual combined merge, not downloaded RC archive.

Current main freshness returns 0; all seven suites pass, including D031 guards, projection, Steward room and room export. Existing D031 live closure record 1186725 and stamped build 1328 establish historical remediation, not a new deployment. Historical RCs superseded and should not be deployed. Full browser/provider/voice verification not repeated in this run: browser executable unavailable locally, no BYOK key. Current main automated PASS only; no new production certification or authorization. No regenerated files pushed.