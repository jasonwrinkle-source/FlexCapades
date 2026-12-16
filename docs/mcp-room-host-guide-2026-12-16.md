# Capades chat-AI room — host guide (2026-12-16)

One public Capades MCP server (`https://capades.io/mcp`) creates room
bindings for any host. A stranger host needs no Hostinger credentials,
no Capades account, and no server of their own. The only setup is on
the host's own LLM account, once: add the Capades connector and allow
its tools. Guests do no setup at all — they scan the room QR code,
land in the room, and rate on their own active profile.

## The flow

1. Host (once, in their LLM account): add connector
   `https://capades.io/mcp`. Claude uses the API-key field; ChatGPT,
   Gemini and Grok use OAuth — the consent page is anonymous (no
   account, no email; it mints an opaque profile ID). Allow the tools
   when asked. Write tools (`show_topic`, `record_rating`,
   `bind_room`) may ask for confirmation the first time; allow them
   for this connector.
2. Host phone: load your own profile, open Scene Sentinel, create the
   room (agenda optional), show the QR code. Guests scan and are in —
   no code, key phrase, account, or connector on their phones.
3. Host phone: **Connect chat AI (MCP) → Create binding → Copy prompt
   for chat AI.** Paste the prompt into the chat. The chat calls
   `bind_room`, then `show_topic` whenever it meanders to a topic;
   every phone's widget moves. An outside-agenda topic waits for the
   host's Allow. `room_status` returns aggregate counts and the silent
   nudge only — never names or individual ratings.
4. Each phone rates its own active profile (unique profile ID; the
   same ID follows a person across maps via profile/roster import,
   with per-map display name/about prepopulated and editable).
   Ratings stay on each phone and travel sealed; the chat widget's
   own rating is partitioned to the host profile ID.
5. Export: ask the chat in writing for your receipt
   (`export_receipt`, latest reading per topic, advocacy/receptivity
   separate, unrated absent), or use the room's own-profile export.
   Receipts are never spoken aloud.

Privacy: no accounts anywhere. The public server stores room bindings
(hashed secrets, ≤12h expiry), focus events, and chat-widget ratings
partitioned by profile ID. It never receives guests' ratings. The Sex
map is held out of the MCP server pending privacy/age-gate review;
the paste-a-reply fallback still works there.

## Which chat host is easiest? (checked 2026-12-16)

1. **Claude — easiest, proven.** Custom connector with API-key field;
   widget rendered in-chat in Jason's live test. One-time add + tool
   permission in the host account.
2. **Gemini — easy for US personal accounts.** Gemini Apps Developer
   Mode (gemini.google.com/devmode) connects a custom MCP app by URL;
   OAuth linking, interactive MCP Apps widgets. Conditions apply
   (18+, US, personal account, Keep Activity on, English, web).
   Gemini Enterprise also supports MCP Apps but needs workspace admin
   registration — not the stranger path.
3. **Grok — surface-dependent.** Grok Bot / Grok Build support remote
   MCP + interactive `ui://` cards with OAuth; ordinary grok.com chat
   widget rendering is not clearly documented. Test on the exact
   surface before relying on it.
4. **ChatGPT — hardest today.** Custom MCP servers are web-only;
   full read+write tools are documented for Business/Enterprise/Edu,
   Pro is read/fetch only, Plus/Free not listed. Our tools are writes
   (`show_topic` moves phones, `record_rating` saves), so a personal
   ChatGPT account may refuse them even though the OAuth route and
   widget are implemented. If your plan allows writes, the same
   connector URL + anonymous OAuth consent works with no bearer key.

## Write-tool test (any host, 2 minutes)

1. Add the connector, allow tools, paste the room prompt.
2. Say: "Bind the room, then take up Character Mortality."
   Pass: `bind_room` succeeds and every phone shows that widget.
3. Drag the in-chat widget; it should say Saved. Then ask in writing:
   "Give me my export receipt." Pass: a written block with map,
   topic ID/name, advocacy and receptivity separate.
4. Say: "Meander to Rulings vs. Rules." Pass: phones move; if the
   topic is outside the agenda, the host phone asks Allow first.
5. Voice mode: keep interviewing and change topic. Note whether the
   widget appears during voice, after voice, or not at all — that
   part is per-host and still being proven.
