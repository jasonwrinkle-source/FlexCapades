# Capades widget in-chat — MCP prototype (2026-12-16)

Plain idea: instead of asking an LLM to retype the widget library
(it truncates it, rebuilds a lookalike, or references a file its
sandbox cannot read), **our server hands the chat the real widget**.
The interviewing LLM calls one tool, `show_topic`; the exact
canonical placard widget appears inside the conversation; the
person drags; the rating returns to the server silently. No receipt
is copied, nothing machine-shaped is spoken.

## What is here

- `server.mjs` — zero-dependency MCP server (Node 18+). At startup
  it inlines `site-tree/public_html/widgets/placard-widget.js/.css`
  **verbatim** into the widget resource (generated, never committed,
  never forked). Tools: `show_topic`, `record_rating` (called by
  the widget itself), `list_topics`, `get_ratings`.
- `widget-shell.html` — thin bridge shell around the canonical
  widget. Speaks both host dialects: MCP Apps (`ui/initialize`,
  `ui/notifications/tool-result`, `tools/call` over postMessage —
  Claude and other MCP Apps hosts) and the ChatGPT Apps SDK
  (`window.openai.toolOutput` / `toolResponseMetadata` /
  `callTool`). The full topic record rides in tool-result `_meta`
  (widget-only), so the widget mounts pre-loaded and fetches
  nothing; the model only ever sees name, question, pole labels.
- `test.mjs` — protocol test, 14 checks. `node test.mjs`

Verified 2026-12-16: protocol test 14/14; headless-Chromium probe
7/7 — demo page renders the cross widget, a puck drag (lean +
appetite) saves through the bridge with a correct receipt in the
DOM; a simulated MCP Apps host (iframe + handshake + tool-result)
mounts the triangle widget and the drag calls `record_rating`
back through the host. **Not yet proven: a real Claude/ChatGPT
session, and whether voice mode renders widgets mid-conversation.**
That is what the test below settles.

## Run it

```
cd mcp-widget-prototype
CAPADES_MCP_TOKEN=pick-a-secret node server.mjs        # http://localhost:8791
```

Open `http://localhost:8791/` for the standalone demo widget
(`?skin=questcapades&topic=xqu0072` for a cross topic,
`xqu0001` for the triangle).

Remote connectors (Claude, ChatGPT) need a public HTTPS URL.
Tunnel the local server, e.g. `cloudflared tunnel --url
http://localhost:8791` or `ngrok http 8791`, and use
`https://<tunnel-host>/mcp` as the connector URL. Keep the token
set while tunneled; anyone with the URL can otherwise record
ratings into the local file. Local clients can instead run
`node server.mjs --stdio`.

## Test in Claude (text)

1. Settings → Connectors → Add custom connector → paste the
   `https://…/mcp` URL (add the bearer token if the UI asks).
2. New chat, enable the connector, paste the interviewer prompt
   from `PROMPT.md`.
3. Say: "Interview me on Quest. Start with Character Mortality."
4. Pass = the real widget (triangle, pole corners, advocacy disc +
   receptivity ring) renders in the chat; dragging it shows
   "Saved"; asking "what did I rate?" gets the values back via
   `get_ratings` — with no copying anywhere.

## Test in ChatGPT (text)

1. Settings → Apps/Connectors → Developer mode on → Create app /
   Add connector with the same `https://…/mcp` URL.
2. New chat with the app enabled, paste `PROMPT.md`, same opening
   line, same pass criteria. (ChatGPT reads the
   `openai/outputTemplate` + `text/html+skybridge` twin resource;
   Claude reads the MCP Apps `ui://` resource. One server, both.)

## The voice test (the open question)

In whichever client passed the text test, start **voice mode** in
the same conversation and say: "Keep interviewing me — take up
Rulings vs. Rules next." Three possible outcomes, all informative:

- **Widget appears during voice** → the magical route is real:
  LLM meanders vocally, widget posts itself, rating persists
  silently. Build the profile/room pairing next.
- **Widget appears only after voice ends / in transcript** → voice
  interview still works with a glance-and-drag between turns;
  judge whether that rhythm is acceptable.
- **No widget in voice at all** → MCP Apps upgrade the text
  interview only; voice keeps the room bridge (BYOK voice loop or
  external-tab paste-back) already live in build 1055.

## Prototype limits (do not mistake for the product)

- Ratings land in `ratings.jsonl` beside the server, **not** in the
  person's capades.io profile. Pairing (room code + key phrase →
  sealed envelope to the existing blind relay) is the follow-on;
  the bridge shape does not change.
- No account identity or auth beyond the optional bearer token.
- Sex map refused by default (`CAPADES_ALLOW_SEX=1` overrides
  locally) pending privacy/age-gate review before any rating from
  that map transits a server.
- One topic per widget; the LLM calls `show_topic` again to move on.
