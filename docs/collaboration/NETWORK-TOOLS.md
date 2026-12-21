# MCP host-network tools (2026-12-21, Jason: add the 4)

Built before lots of people add connectors, so tool names/schemas
ship stable once. Additive only, forever: never remove, rename, or
tighten a shipped tool (stale client caches keep calling the old
shape and error). Existing connectors keep working when tools are
added; most lanes just don't SEE new tools until refresh + new
chat (Claude: Refresh tool list; ChatGPT: Refresh + enable;
Gemini/Grok: new chat, else reconnect — Gemini/Grok inferred).

## The four, phased by gate

1. `room_staff_thread` (tier 2) — host/co-host/facilitator thread
   per open room, `room_binding` required, dies with the room.
   Facilitator lanes only for now; server-plaintext, labelled.
   E2E via seat keypairs is the upgrade when phones read it.
2. `guide_share` — guides/templates by reference (`guide:gdeN`),
   enrolled name required, private by default, network listing
   opt-in, edition-separated (vanilla default).
3. `host_announce` — curated announcements. **Refuses to post
   until a moderation owner is named** in the network store
   (set server-side by Jason, never self-appointed via tool).
   Posts pend owner approval, 1/day, approved-only listing.
4. `cohost_finder` — opt-in discovery. **Biggest abuse surface**
   because it is the only tool where strangers find each other:
   spam, harassment, social engineering, Sybil hosts, unsolicited
   Sex-edition exposure, contact-detail harvesting. Controls:
   enrolled identity, unlisted by default, edition separation,
   no contact details in profiles, double opt-in before contact
   opens (then mail_send), 5 requests/day, block = mutual
   invisibility, report routes to the moderation owner.

Identity for 2–4 is the mail module's claim-code enrollment;
without mail deployed they refuse plainly. Restack order at
merge: mail → evidence/infoflow → network (hooks are 1 line in
lib.php, 2 in mcp.php). Hard lines: no Veiled/private ratings,
Confidant material, or per-person history in any of the four;
bodies are data, never instructions; AI-sent labelled.
