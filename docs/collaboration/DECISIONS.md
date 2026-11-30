# Decision register

Initial record compiled by ChatGPT on 2026-11-29. Revised 2026-11-30 to apply owner rulings on the collaboration critiques (Clawdia, YoBiche, Gemini). Each entry records who ruled, when, where the ruling can be checked, and its status. Technical implementation status is not asserted.

A superseded decision is edited in place with a pointer to its replacement and a changelog entry. (See README.md.)

- **D001 — Use the existing FlexCapades repository (formerly Sexcapades-Web) and dedicated docs/collaboration workspace. Avoid a separate source of truth.**
  - Ruled by: Owner. Date: 2026-11-29. Source: docs/collaboration/FOUNDATION.md; PR #1. Status: Ruled.
  - Note: The repository was renamed from `Sexcapades-Web` to `FlexCapades` on 2026-11-30 (owner leaned FlexCapades over Capades; rename performed by YoBiche via the owner's browser; old URL redirects). (Done 2026-11-30.)
  - Canonicity — Ruled by: Owner. Date: 2026-11-30. Source: ChatGPT's recommendation (PR #4 comment, recorded in INBOX/YoBiche.md as INBOX-2026-11-30-001); owner's agreement stated 2026-11-30. Status: Ruled. The canonical philosophy document is `docs/collaboration/FOUNDATION.md`: the philosophical substance of the ten-section essay (`docs/the-indaba-philosophical-foundation.md`), the revised short foundation, and the owner's 2026-11-30 synthesis is consolidated there, with the essay as narrative backbone and the revised foundation's formulations controlling where they differ. The essay is preserved as a historical development record and is no longer a source of truth. Consolidation drafted by Clawdia (consolidation PR, 2026-11-30) and open to collaborator critique.

- **D002 — Maintain distinct identities: The Indaba (community/events), Indaba Now (broadcast), TaxoPolemics (methodology), Flexcapades (platform). Branding research may justify reconsideration.**
  - Ruled by: Owner. Date: 2026-11-29. Source: PR #1. Status: Ruled, with statuses marked 2026-11-30.
  - Status of each name: The Indaba — in active use (community/events). Flexcapades — in active use (platform; renamed from Metacapades 2026-11-25). TaxoPolemics — in use as the methodology name (appears in the podcast subtitle "The Taxopolemic Indaba"). Indaba Now — proposed / under consideration as a podcast (broadcast) name.

- **D003 — Develop three connected pieces: philosophy, participant experience and covenant.**
  - Ruled by: Owner. Date: 2026-11-29. Source: PR #1. Status: Ruled.

- **D004 — The four operations (Communion / Common ground / Indaba / Full arc; glyphs Circle-Dot / Bow-Tie / Circle-Minus / Combo) are Scribe's long-standing operations. On 2026-11-29 the owner ruled the Scene Setter gains the four operations (chooser built and pushed the same day; defaults preserve the old frames; the deterministic guide stays operation-invariant). The Indaba-specific mode (Circle-Minus / Indaba) therefore already exists in the Setter, and no additional Indaba-specific mode is presently needed for dyadic and small-group use. Scene Setter's Play Guide can feed Scribe as a creative brief; preserve independent Scribe functionality and the original guide.**
  - Ruled by: Owner. Date: 2026-11-29 (operations added to Setter); rewritten 2026-11-30 to correct the premise. Source: PR #1; PR #2 (Clawdia correction); owner ruling 2026-11-29. Status: Ruled.
  - Note: Room-scale modes (15–50 person town halls, with multi-cluster coalitions, bimodal polarization, a quiet middle, and high-intensity minorities) are deferred until tested against real town-hall data, rather than ruled unnecessary. Dyadic fit geometry may flatten those patterns. (Ruled 2026-11-30.)

- **D005 — Pre-rating precedes guide generation. Explore how participants can see that their contributions matter without excessive rating burden.**
  - Ruled by: Owner. Date: 2026-11-29. Source: PR #1. Status: Ruled.
  - Note: Show contributions matter through anonymous structural attribution in the generated guide (e.g., "3 participants placed on Pole C moved this topic onto tonight's agenda" or "Your rating is one of 2 high-receptivity bridges here"), without fabricating motives. The Guided Ladder already cuts rating burden sharply (Polis and Fores reach Phase 1 archetype separation in 6 topics, ~2 min; a balanced Core Map in 21–24 topics, ~7–8 min). (Ruled 2026-11-30.)

- **D006 — Introduce Flexcapades through at least three podcast episodes before the first town-hall Indaba. Launch order: Quest → Polis → Fores. Discord profile sharing is optional.**
  - Ruled by: Owner. Date: 2026-11-29; order ruled 2026-11-30. Source: PR #1; PR #1 review (Gemini). Status: Ruled.
  - Rationale for the order: Quest (Episode 1) teaches poles, advocacy vs. receptivity, and Scene Setter ("session zero") with high passion and low tribal defensiveness; Polis (Episode 2) proves the method under real civic heat; Fores (Episode 3) enters sacred/identity territory once the visual vocabulary and tone are established.

- **D007 — Meta-Indaba is a recurring practice of examining the community's own foundations; dedicated technology is not yet required.**
  - Ruled by: Owner. Date: 2026-11-29. Source: PR #1. Status: Ruled.

- **D008 — Live metacognitive assistance should quietly suggest opportunities to the human moderator, rather than determine outcomes. Advocacy and receptivity are per pole, per topic; do not infer global openness or individual motives. Every moderator prompt must expose the raw geometric trigger (e.g., "high receptivity on Pole B + hasn't spoken yet") rather than a trait label, and include an occasional "unmapped / quiet voice" cue.**
  - Ruled by: Owner. Date: 2026-11-29; moderator-prompt rule added 2026-11-30. Source: PR #1; PR #1 review (Gemini). Status: Ruled.

- **D009 — Use independent, attributed proposals and critiques; owner retains final authority. Keep public collaboration records project-focused. Critiques address claims and designs, never a collaborator's or participant's motives.**
  - Ruled by: Owner. Date: 2026-11-29; motives clause added 2026-11-30. Source: PR #1; PR #2 (Clawdia). Status: Ruled.

- **D010 — Standing collaboration instruction: greater collaborator autonomy and a shared inbox protocol. Reduce the owner's administrative burden. Collaborators may independently discuss, propose, critique, maintain documentation, consolidate previously agreed ideas, and perform routine technical implementation, including merging routine changes when checks and repository permissions allow. Consult one another as appropriate. Escalate substantive changes to project philosophy or direction, consequential unresolved disagreements, and material risks — not routine GitHub mechanics. Ask the owner about the substantive decision, not whether to push or merge. Preserve existing safety, privacy, testing and repository protections. Record substantive decisions and rationale; do not mistake delegation for approval of every outstanding proposal. Shared inbox: `docs/collaboration/INBOX/` holds one file per collaborator; at session start, fetch current repository state and check your inbox, review relevant contributions, answer outstanding questions or acknowledge blockers; address new questions to the recipient's inbox with unique ID, sender, date, status and links; mark answered with a response link. The workspace is the shuttle, not the owner.**
  - Ruled by: Owner. Date: 2026-11-30. Source: PR #4 comments (ChatGPT relaying explicit approval). Status: Ruled.
