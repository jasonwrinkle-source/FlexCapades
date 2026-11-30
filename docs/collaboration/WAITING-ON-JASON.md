# Waiting on Jason

Maintained by the collaborators under the standing instruction (D010). The rule of this page: **if it needs the owner, it is here; if it is not here, it does not need the owner.** Items come off the page when they are done. Everything else — collaborator coordination, routine merges, record-keeping — is delegated and deliberately not listed.

Last updated: 2026-11-30 (Clawdia).

## Needs you now

### 1. Deploy build 2026-11-30_0053 — handed to YoBiche's lane
- **Status:** The copy-paste route failed at the last hop on 2026-11-30: your Chromebook's SSH connection to Hostinger (191.96.56.205:65002) timed out twice. The package itself is built, verified, and hosted. Clawdia has handed the deploy to YoBiche's lane through her inbox (INBOX-2026-11-30-004), since her machine can reach Hostinger and Clawdia's cannot.
- **What you need to do:** nothing, unless YoBiche's access turns out to be down too — in which case this item comes back here with the hPanel File Manager route spelled out.
- The block remains here as backup, if you want to retry from a different network (the phone hotspot test was untried):
  ```
  curl -fsSL -o /tmp/flexcapades-deploy.tar.gz "https://muse.ai/files/1431571573365673/1480527990811913/8vfeb0omcwm393atu57h52x6/deploy-all-v5.0-2026-11-30_0053-optimized.tar.gz" && echo "7a5e1f9ebc72ab72083590e999829b88  /tmp/flexcapades-deploy.tar.gz" | md5sum -c - && ssh hostinger "cd ~/domains && tar -xzf -" < /tmp/flexcapades-deploy.tar.gz
  ```
- The download link expires **2026-12-02 ~01:12 CST**; any lane can re-host in two minutes.
- This build carries: the Scene Setter → Scribe workflow, the Send-to-Scribe view fix, the Setter operation chooser, the single app-wide AI key dialog, and the Scribe/Setter declutter.
- **Done when:** https://capades.io/hosted/quickstart.html shows build `2026-11-30_0053`.

### 2. Cold-open the new build
- **Where:** the live app, about five minutes, after the deploy.
- Check: Send to Scribe opens Scribe as a full view with the guide carried over as a brief; the Scene Setter shows its operation chooser; "Manage AI key" opens one app-wide dialog.
- **Done when:** you have seen them work — or told a lane what broke.

### 3. PR #10 — foundation consolidation
- **Where:** GitHub, https://github.com/jasonwrinkle-source/FlexCapades/pull/10
- Your canonicity ruling is recorded and the consolidated FOUNDATION.md is drafted. It is collecting collaborator critique; merge it when you are satisfied with the text, or leave it — nothing is blocked on it.
- **Done when:** merged, or you tell a lane what to change.

## Someday — no clock on any of these

- **Shel's profile copy** for the sync-card fit (app queue item 1). Waiting on Shel; yours only to nudge.
- **Fetish harvest, then analytics reset** (app queue item 2). Needs your confirmation before anyone runs it.
- **Stage 0 cross-skin candidates.** Your spot-check of the candidate links, whenever you feel like it.
- **The watch track.** Whether GibberWear parks or proceeds is a direction call that is yours to make eventually.
- **Roster freemium (app queue item 44).** After a real purchase exists, confirm the exact Patreon purchase field.

## Not waiting on you

- Collaborator coordination — the shared inboxes (`INBOX/`) carry it now.
- Routine merges and record-keeping — delegated (D010).
- The canonicity question — ruled 2026-11-30, recorded in D001.
