# Discord bot spec — Capades townhall voice (2026-12-18)

Status: spec extended per Jason, 2026-12-18. Not built. No bot token created, no signup, no spend.

## Where it runs

- The bot runs on the agent VM (persistent process), connecting outbound to Discord.
  Hostinger shared hosting cannot run a persistent bot; the site stays as is.
- The bot is voice and hands in Discord. **The MCP server remains the room's brain**:
  widgets, ratings, config, ghost proposals, reason highlights, agenda. The bot uses
  the MCP server; it does not act in lieu of it.

## Division of labor

- Discord carries voice: stage/voice channel for the whole room (~50-person townhalls),
  one voice channel per subgroup during breakout.
- Capades carries QR join, topic widgets on every phone, ratings, pooling of
  group-shared opt-ins, aggregate overlay, reconvene discussion context.
- LiveKit remains the intimate-room (~10) one-QR voice path; Discord is the townhall path.
  Same facilitator underneath. Do not bridge the two.

## Two QR codes

1. **Room QR** — joins the Capades room (widget, profile share, sharing scopes),
   whether the person is local or on Discord.
2. **Discord QR** — lands the person in the Discord server and the right channel.
   Discord login stays Discord's own step; nobody hands Capades Discord credentials.
   One tap after login joins the room and shares the profile under existing consent.

## Bot capabilities

- Facilitator voice: speak the facilitator's lines into the whole-room channel, and
  into each subgroup channel with that subgroup's facilitator (adapted presentation:
  age/cognitive level per subgroup, explicit facilitator/co-facilitator control,
  inference default).
- Move people: on host split, move members into subgroup voice channels matching the
  app's assignment (viewpoint mix or age/cognitive primary, host-set size); on
  reconvene, move everyone back to the whole-room channel.
- Advance widgets with topics through MCP `show_topic` — mandatory synchronization,
  announcing is not advancing.
- Read comments, silent Stay/Next/Suggest votes, influential-reason signals; forward
  to the facilitator. Veiled participants counted, never named.
- Hold-to-talk speaker identification mirrored: who holds the floor is known to the
  facilitator; steal semantics as in the app.

## Recording

- Bot may record Discord audio only with consent announced in-channel before recording
  starts and visible while it runs; anyone may leave or mute instead.
- Local recording remains the backup and the master quality; bot recording is the
  convenience copy. Two-party-consent jurisdictions govern: announce, don't assume.

## Profile sharing

- Full profile shareable per field under existing scopes (private / host-only / group),
  Veil clears everything, revoke clears recipients' copies.
- Facilitator may read opted-in about-mes to understand the audience; never stereotype
  or pressure. Host-only material never becomes group- or Discord-visible.

## Boundaries

- Vanilla law: kink/sex wording only on sex.capades.io; Discord townhall surfaces vanilla.
- Sex-map rooms stay age-gated and are not Discord townhall material.
- Minors: age-appropriate only, no contact exchange, no private follow-ups.
- Roster law unchanged: free cap 5, members never pay, large-roster window enables
  big rooms to subgroup. Patreon/church tiers are proposal only
  (`docs/subgroup-roster-tiers-proposal-2026-12-18.md`).

## Extension path

Capabilities will need extending as rooms grow (co-facilitator control tiers,
cast-builder group arrangement) — parked until a real room needs them.
