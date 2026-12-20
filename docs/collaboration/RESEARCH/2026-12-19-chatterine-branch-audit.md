# Chatterine branch cleanup review · December 19, 2026

**Hold all 31 heads.** None has a demonstrated complete equivalent on [main at 253e6a8](https://github.com/jasonwrinkle-source/FlexCapades/tree/253e6a880729ddc4513a9ae0de6acdba3f768578). Paths was already absent from the live ref list. No branch was deleted, merged or rewritten during the review.

The table records the heads for the ownership ledger. A SHA in a document does not keep an unreachable object alive. Before pruning, preserve the exact commits in verified archive refs or a durable bundle containing the full history. Recheck the remote tip before any action. Hold a moved tip for another review. Never merge the older app or experimental data wholesale to clear the queue.

## Evidence and action

- **27 individual research branches.** Across these branches 5,166 distinct ID and text pairs were extracted. Of these, 4,481 match the later experimental final list exactly. In 22 branches every extracted pair occurs there. That list lives on another unmerged branch. Coverage decisions, rejected material, context, source notes and scripts are independently valuable. Preserve the sources together with the review branches. In the five partial cases, inspect Chem overflow, Dance role changes, Flex exclusions, Sex reassignment and Quest pilot history. A candidate absent from production is not a request to publish it.
- **Long-tail pole review.** All 4,388 distinct linked ID and text pairs in the initial and deeper lists occur in the individual branches. 4,264 occur exactly in the final candidate list. The six local Quest follow-up items are outside this linked count. The organization by pole, guide and supplemental notes are separate evidence. Several links use mutable branch names. Preserve or repoint them before pruning.
- **Per-pole adjudication.** The 5,079 experimental final candidates and 527 reviewed role entries are different populations. No experimental pair matched an active main reason by ID or normalized text. For the 527 reviewed roles all IDs survive, 470 with exact wording, 24 with differences only under normalization, 33 with further wording changes. Quest has 254 exact and 19 changed, Dance 185 exact and 3 changed, Sex 31 exact, 24 normalized and 11 changed. Preserve the staging and review history. Do not overwrite later edits. The separate [112-item reconciliation](2026-12-18-chatterine-work-closeout.md) remains authoritative for holds.
- **Quest pilot.** Of 557 pilot additions, 359 match ID and text, 35 share an ID with changed wording, 3 match normalized wording elsewhere and 160 have neither match. The other 333 branch pairs are separate experimental additions. Keep the baseline, report and builder with the data.
- **Curious Company.** Five documents have no same-path copy on main, including the show bible, co-host reconciliation, experience taxonomy, Quest direction and Discovery Receipts design. The charter overlaps but changes the first principle from a possibility of transcending common interests to ranking curiosity above them. Main also records the newer project arrangement. Preserve the five documents for selective reconciliation and retain the current charter.
- **Shared encounter planning.** The strongest rebuild case. Six historical blob matches. The implementation memo’s substantive added lines occur in the comparison set. The current encounter test passed all eight logged groups in a local Node run against pinned main source, including protected selection, notes, handoff and presentation. The old prompt, compatibility, Setter, generation, test and mailbox changes still differ. A green current test does not prove that every old behavior survived. Preserve the head and review remaining prompt and privacy changes before pruning.

## How to read the counts

[File-level evidence](2026-12-19-chatterine-branch-files.csv) lists all 205 changed paths from merge-base comparisons, including 192 additions and 13 modifications. Fifteen paths still exist on main. None of the 205 branch blobs matches any blob at any path on the pinned main tree. The historical check sampled objects reachable in the main history fetched since December 2. It is a positive-match aid only. Verified cached blob contents against Git object IDs. No file is certified equivalent solely from a path or commit message.

Compared canonical reason entries from 27 main skin files against deduplicated branch pairs. Exact requires both ID and original text. Normalization uses Unicode NFKC, case folding and word tokens. Normalized matches are leads, not semantic guarantees. Counts ignore unlabeled prose and working drafts outside the indicated lists. A blank CSV field means the metric does not apply. Separate linked and deeper files may repeat entries. Never add the aggregate branches to the individual totals.

For the two non-research branches, checked added lines longer than ten characters after trimming, against a focused set of main source, tests and related documents. For large inboxes used set difference. Missed lines can reflect paraphrase or relocation. This does not prove functional loss. The last numeric column below compares with the unmerged final candidate set, not production.

| Branch | Head | Files | Pairs | Exact on main | In final list | Action |
|---|---|---:|---:|---:|---:|---|
| chatterine/aesth-long-tail-independent-2026-12-12 | fc838c0e9a1084b920ec94e55b894c836d98780b | 2 | 106 | 0 | 106 | Preserve source |
| chatterine/bio-long-tail-independent-2026-12-12 | 65719d976d5ae38c5cea3c91031d077e7548d81e | 2 | 126 | 0 | 126 | Preserve source |
| chatterine/chem-long-tail-independent-2026-12-12 | ec482c590b663360a2ce5f8d8afeabe23e8819ce | 2 | 252 | 0 | 248 | Preserve source |
| chatterine/curious-company-cartography-2026-12-05 | 6aa6ba683c85c9a5b514548309023b6d7ff29eb3 | 6 | — | — | — | Unique documents |
| chatterine/dance-long-tail-independent-2026-12-12 | 2e7e9cb95f8165241288badb4bb8fcb5df77a7bb | 2 | 194 | 0 | 193 | Preserve source |
| chatterine/dharma-long-tail-independent-2026-12-12 | 662ced980b1e30a92a4d9fdb344f5d58503369b3 | 2 | 145 | 0 | 145 | Preserve source |
| chatterine/discourse-long-tail-independent-2026-12-12 | 6081abed638fdac48957dc450a35adb3e60b6d20 | 2 | 242 | 0 | 242 | Preserve source |
| chatterine/experi-long-tail-independent-2026-12-12 | 04ac77023bd880d06bb9e6216813247d277ea473 | 2 | 225 | 0 | 225 | Preserve source |
| chatterine/fast-long-tail-independent-2026-12-12 | 221e0ed92deb49bb42ce01a4656faad651b88fde | 2 | 92 | 0 | 92 | Preserve source |
| chatterine/flex-long-tail-independent-2026-12-12 | ca674759b39d83f823ba1a75528596fb1b9e39d2 | 4 | 188 | 0 | 184 | Preserve source |
| chatterine/fores-long-tail-independent-2026-12-12 | 6515026693ffe1a4c379c85fef5f3a9aaa1813d5 | 6 | 215 | 0 | 215 | Preserve source |
| chatterine/lingua-long-tail-independent-2026-12-12 | 857627eb747ac1f022e20715d704801389b256c4 | 2 | 102 | 0 | 102 | Preserve source |
| chatterine/long-tail-pole-review-2026-12-13 | 1ee3cbc65a37a183857ac63a754bc76fc90cd7ab | 42 | 4388 | 0 | 4264 | Derived index |
| chatterine/matter-long-tail-independent-2026-12-12 | 2eaf9c9994136d7f5e179466f0f811fd454ed081 | 2 | 225 | 0 | 225 | Preserve source |
| chatterine/metaindaba-long-tail-independent-2026-12-12 | f1df7254d660bc4fe2c8297debd8fccb85709fa6 | 2 | 175 | 0 | 175 | Preserve source |
| chatterine/nous-long-tail-independent-2026-12-12 | 975216bd18a80a16c00041f345a700beaf059b77 | 2 | 229 | 0 | 229 | Preserve source |
| chatterine/oikos-long-tail-independent-2026-12-12 | 9627ff7da74b33deca03ce5e2063c171c402cdd7 | 3 | 150 | 0 | 150 | Preserve source |
| chatterine/perpole-adjudication-2026-12-13 | aef92d8ffc37cf33a9273c1b4ec00a1974761e15 | 72 | 5606 | 470 | — | Preserve adjudication |
| chatterine/philos-long-tail-independent-2026-12-12 | 266df354810f4b05a8ff2bb0475d8afcbba537ac | 2 | 93 | 0 | 93 | Preserve source |
| chatterine/polis-long-tail-independent-2026-12-12 | 4bd3f17d2e46688d057c10de7a1f72f87a9a8a5d | 4 | 51 | 0 | 51 | Preserve source |
| chatterine/praxi-long-tail-independent-2026-12-12 | 1d7d13cef7869794104803837b5f67577e75d9a5 | 2 | 234 | 0 | 234 | Preserve source |
| chatterine/quanta-long-tail-independent-2026-12-12 | 58603d59d5680638ac1290fe5cf115a472f285eb | 2 | 227 | 0 | 227 | Preserve source |
| chatterine/quest-long-tail-independent-2026-12-11 | 6de3c4c681768d956595d6327f87dc2696c3e3f0 | 11 | 890 | 359 | 224 | Partial integration |
| chatterine/sage-long-tail-independent-2026-12-12 | 562c84898d4654b89c9550a429c780b52d48e02d | 2 | 161 | 0 | 161 | Preserve source |
| chatterine/sex-long-tail-independent-2026-12-12 | 98c1842c44df73497e433b23e86c28e900bb3286 | 1 | 35 | 0 | 25 | Preserve source |
| chatterine/shared-encounter-planning-2026-12-04 | b24631855f349ed26f8e9066bf79722875c362f8 | 14 | — | — | — | Rebuilt, review delta |
| chatterine/simul-long-tail-independent-2026-12-12 | 6365906241f627dce9223cfa34e109b4115eb9f2 | 2 | 233 | 0 | 233 | Preserve source |
| chatterine/tech-long-tail-independent-2026-12-12 | f8019462502d3dc42e74712b571fd8bf51e6e910 | 2 | 123 | 0 | 123 | Preserve source |
| chatterine/theori-long-tail-independent-2026-12-12 | 39c04bf419631ad911dceca7abb9a757b85415cc | 2 | 220 | 0 | 220 | Preserve source |
| chatterine/trip-long-tail-independent-2026-12-12 | af182d90e04387fee82c75c27c4e4c5d896c0e32 | 2 | 117 | 0 | 117 | Preserve source |
| chatterine/vo-long-tail-independent-2026-12-12 | c47b53b8e3013fd1217ebb71956ffc1a3c8568cb | 2 | 116 | 0 | 116 | Preserve source |
