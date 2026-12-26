# Runsheet: Fly.io Hack-mas 2026

Guide seat: `claude-sonnet-5-6`, effort `high` (user-set). Opened 2026-12-26.

## Event
- **Name:** 12 Days of Hack-mas 2026 (Fly.io Sprites agents). https://fly.io/hackmas/
- **Form:** https://docs.google.com/forms/d/e/1FAIpQLSfyfa0GMCBakU0rt54H54aFKYaVroS7R0yL96fNtbItREuRxg/viewform
- **Deadline:** Fri 2027-01-01 23:59 US Pacific = **Sat 2027-01-02 08:59 WAT**. Winners announced Jan 4-7.
- **Qualify:** agent runs on a Fly.io Sprite AND uses at least one Sprites connector. Built during Hack-mas.
- **One entry per person.**
- **Judging criteria:** none published with weights. Grand Prize is "the best present under the tree"; the Sweater award goes to the most gloriously tacky agent ("interface, design, concept").
- **Prizes:** Grand $2,500 / Second $1,500 / Ugliest Sweater $1,000 / Box $1,500 / Pinecone AirPods Pro 3 / WorkOS M5Stack StopWatch / Deepgram Startup Program / more partners to be announced.
- **Submission needs:** name, email, agent name, 1-2 sentence description, connectors used, public GitHub repo, public demo URL, link to a social post tagging @flydotio. Video does not affect score.

## Project repo
`Dotman-Bei/flyio-hackmas-2026` (private), created by the guide 2026-12-26.
Local: `C:\Users\bamig\Documents\VIBE CODE\Hackathons\flyio-hackmas-2026`
Flip to public only at submission (consent-gated).

## Kit
`C:\Users\bamig\Documents\VIBE CODE\Hackathons\build-system`, branch `seesaw-frontend` (the only copy with Step 1.5).
Observed 2026-12-26: 18 commits behind and 7 ahead of `origin/main`; a dry-run merge conflicts in `orchestrator/SKILL.md` and `references/tollgate.md`. Decision: use as is, no pull or merge mid-campaign. What is missing: Codex routing and a faster demo-studio.
`build-system-main/` and `build-system-demo/` are not used.

## Tollgate
No report yet. Step 0a Stage 0 creates `docs/tollgate/<date>-tollgate.md`.
Guide pre-probe (this session only): git OK, gh logged in OK, Chrome tools OK, Node 22.23.4, ffmpeg present, `sprite`/`fly`/`flyctl` CLI **missing** (needed before Step 2).

## Goal
Win the Grand Prize, the Ugliest Sweater Award and partner prizes, using partner tech.
Builder skills: Solidity/DeFi, TypeScript/React, Python/ML.

## Strategy
| Step | Decision | Reason |
|---|---|---|
| 0a | run, time-boxed | Sprites and connectors are new and doc-heavy; the qualifying rule depends on them |
| 0 | run | no idea yet |
| 1 | run | |
| 1.5 | run | the submission needs a public demo URL, so there is a UI |
| 3 preflight | right after Step 1, in parallel with 1.5/2 | accounts, connectors, keys |
| 2 | run | |
| 2.5 | run short (60-90 s) | the social post needs a short demo; video does not score. First thing to cut |
| 3 closing | run | deploy, repo public, post, form |

- **Mode:** guided.
- **Prize shortlist (3):** (1) Grand $2,500: core; (2) Ugliest Sweater $1,000: same build, won on concept; (3) Box $1,500: the only partner cash prize. Pinecone, Deepgram, WorkOS only where they do a real job in the product. Whether one entry can win several prizes is not stated.
- **Risk appetite:** `novel-wow` (recommended; user may override). No weighted criteria, taste-based prizes, sweater clones already public on day one. Guardrail: one demo path, 2-3 connectors at most.
- **Sponsor depth:** deep: Sprites + connectors (incl. managed OpenRouter, Claude Linked Billing), Box, Deepgram, Pinecone. Lighter: WorkOS.

## Calendar targets (WAT)
Dec 26: 0a, 0. Dec 27: 1, preflight, 1.5. Dec 28-30: Step 2. Dec 31: deploy, demo, post, submit. Jan 1: buffer only.
Re-check the event page daily: partners and challenges are revealed one per day.

## Already public on day one (avoid)
- The Ugly Sweater Oracle: GitHub to sweater (community.fly.io Show & Tell)
- SweaterDuty: https://github.com/Yulius03/sweater-duty
- grandma-knits-your-receipts: spending ledger to sweater, https://github.com/zymphotography/grandma-knits-your-receipts

## To verify in Step 0a
1. Is there a native Box connector? A custom connector holds a static token, and Box developer tokens expire after about 60 minutes (guide's background knowledge, unverified).
2. Gateway URL differs: Sprites 2 `http://sprite.internal/v1/gateway`, Sprites 1 `https://api.sprites.dev/v1/gateway`. Which to build on?
3. Gateway calls work only from inside a Sprite, so integration tests must run there.
4. Free plan: $5 usage, 3 Sprites, card required; after $5 the account moves to the paid Developer plan. Managed OpenRouter bills to the plan.
5. Does the gateway proxy WebSockets (Deepgram streaming)?
6. A public demo URL lets strangers drive connector spend: rate limits and endpoint allowlists.

## Frontend
- Looks come only from https://www.seesaw.website (user rule). Excluded by the last-3 history rule today: `superstate`, `frank-chimero-v2`, `sol`.
- **Open decision before Step 1.5:** the Sweater award rewards tacky interfaces. Recommended: keep seesaw for layout and put the tackiness in the concept and what the agent produces (artifacts, voice, copy), choosing a loud seesaw entry. Alternative: an explicit user-approved "sweater mode" override.

## Step status
| Step | Status | Artifact | Verified | Seat |
|---|---|---|---|---|
| 0a | pending | | | |
| 0 | pending | | | |
| 1 | pending | | | |
| 1.5 | pending | | | |
| 2 | pending | | | |
| 2.5 | pending | | | |
| 3 | pending | | | |

## Next action
User: open a fresh session, set `opus` / `high`, connect Chrome, paste the Step 0a kickoff.

## Open blockers
- Fly.io account (card required for the monthly $5): user creates it; set a spend limit.
- Frontend decision above (not blocking until Step 1.5).
