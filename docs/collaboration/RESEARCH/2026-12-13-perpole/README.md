# Per-pole handoff · 13 December 2026

Use only the three **-reviewed.json** files with [apply.py](apply.py). Earlier numbered batches are superseded, including their statistics and counts. Start from capades-skins main, not the partial conversion at deb2427. Stage with `python3 apply.py /path/to/capades-skins /new/staging/path`. Output is compact JSON for integration through the normal repository formatter. Never deploy the staging directory.

| Reviewed input | Paired topics | Retired | New | Net |
|---|---:|---:|---:|---:|
| [Quest](quest-reviewed.json) |28|198|273|+75|
| [Dance](dance-reviewed.json) |40|123|188|+65|
| [Sex](sex-reviewed.json) |16|32|66|+34|
| Total |84|353|527|+174|

## Integration

- Apply research.give and research.receive only. Keep geometry, labels, ratings, and all single-role self blocks. Reggaeton xda0034 is included. Square and contra refer to positions within a called dance. The caller does not become a lead. For 13 Sex topics without explicit labels, editorialRoles records the proposed reading for validation only. Verify direction in the UI before release, particularly clothing, watching and chase roles.
- Import tombstones to the freeze and reconciliation records before changing pins. Each is a retirement, with no selection transfer. All 140 Quest LT identifiers include a same-topic editorial successor for comparison. Other retired wording has block-level lineage only. No invented one-to-one mapping or alias. Do not reuse any legacy ID. Recompute counts from the integrated files.
- [Experimental candidates](extension-collisions.json) are excluded. The scope field is historical. proposedBlock is the new editorial direction. 71 need comparison to a named successor and 41 require rewriting and substantiation. A comparison is not a determination of equivalence. No shared reason is a fallback for either pole.
- First-person motivations and movement conditions are editorial formulations grounded in the prior topic research and draft, not quotations or population claims. Each pole has two search strings and first-result pointers where available. Pointers document discovery, not endorsements. The fallback means no reliable role-specific figure was established during this pass. General popularity, unrelated samples, bundled categories and game sales were excluded. Four role figures use [Rehor 2015, Table 2](https://link.springer.com/content/pdf/10.1007/s10508-015-0524-2.pdf#page=5) for wrestling and biting, with scratching reported separately as a composite. They describe participation in that sample only.
- Local staging passed against all three complete files. Recursive comparison found changes only to the intended research objects. A second application failed before writing. No integration, cross-repo sync, deployment, or release authorization. Clawdia owns integration and gates, YoBiche independent validation.

## Tested input Git blob IDs

- dance 9e331f61af8922ff9b7051b3b68daf234c7953ce
- quest 7b869623462b81af2a5de45a1bd5075358f9e1a9
- sex b32a1731b7514c23db9aafe9aa0c7951fbbdf0bd
