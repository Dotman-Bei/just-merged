# Runsheet: Fly.io Hack-mas 2026

Guide seat: `claude-sonnet-5-6`, effort `high` (user-set). Opened 2026-12-26.

## Event
- **Name:** 12 Days of Hack-mas 2026 (Fly.io Sprites agents). https://fly.io/hackmas/
- **Form:** https://docs.google.com/forms/d/e/1FAIpQLSfyfa0GMCBakU0rt54H54aFKYaVroS7R0yL96fNtbItREuRxg/viewform
- **Deadline:** Fri 2027-01-01 23:59 US Pacific = **Sat 2027-01-02 08:59 WAT**. Winners announced Jan 4-7.
- **Qualify:** agent runs on a Fly.io Sprite AND uses at least one Sprites connector. Built during Hack-mas.
- **Multiple projects allowed** (changed by 2026-12-27; was one entry), a separate submission each.
- **Judging criteria:** none published with weights. Grand Prize is "the best present under the tree"; the Sweater award goes to the most gloriously tacky agent ("interface, design, concept").
- **Prizes:** Grand $2,500 / Second $1,500 / Ugliest Sweater $1,000 / Box $1,500 / Pinecone AirPods Pro 3 / WorkOS M5Stack StopWatch / Deepgram Startup Program / more partners to be announced.
- **Submission needs:** name, email, agent name, 1-2 sentence description, connectors used, public GitHub repo, public demo URL, link to a social post tagging @flydotio. Video does not affect score.

## Project repo
`Dotman-Bei/just-merged` (private), created by the guide 2026-12-26 as `flyio-hackmas-2026`, renamed by Step 0 on 12-27. The local folder keeps the old name.
Local: `C:\Users\bamig\Documents\VIBE CODE\Hackathons\flyio-hackmas-2026`
Flip to public only at submission (consent-gated).

## Kit
`C:\Users\bamig\Documents\VIBE CODE\Hackathons\build-system`, branch `seesaw-frontend` (the only copy with Step 1.5).
Observed 2026-12-26: 18 commits behind and 7 ahead of `origin/main`; a dry-run merge conflicts in `orchestrator/SKILL.md` and `references/tollgate.md`. Decision: use as is, no pull or merge mid-campaign. What is missing: Codex routing and a faster demo-studio.
`build-system-main/` and `build-system-demo/` are not used.

## Tollgate
Report: `docs/tollgate/2026-12-26-tollgate.md` (from Step 0a). CLEAR: 0a, 0, 1, 1.5, 2 (on C1; C3 connectors still open), 2.5 (browser scenes only), 3. C1 passed 12-28.
Do not install the old `sprite` CLI; it does not work with Sprites 2. Use flyctl 0.5.39+, SSH or the HTTP API.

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
- **Entries:** one flagship. No second entry: nothing was deployed by Dec 30.
- **Prize shortlist (3):** (1) Grand $2,500: core; (2) Ugliest Sweater $1,000: same build, won on concept; (3) Box $1,500: the only partner cash prize. Pinecone, Deepgram, WorkOS only where they do a real job in the product. Whether one project can win several prizes is not stated; Fly's Pinecone post suggests partner prizes stack with cash.
- **Risk appetite:** `novel-wow` (recommended; user may override). No weighted criteria, taste-based prizes, sweater clones already public on day one. Guardrail: one demo path, 2-3 connectors at most.
- **Sponsor depth:** deep: Sprites + connectors (incl. managed OpenRouter, Claude Linked Billing), Box, Deepgram, Pinecone. Lighter: WorkOS.

## Project (from Step 0)
**Just Merged:** a 24-hour Vegas wedding chapel that merges two conflicting versions of a Box document. Brief: `docs/idea-forge/2026-12-27-just-merged-brief.md`.
Connectors: Box, Gemini, Deepgram. Two Sprites (public `chapel`, private `registry`), one spare.
**Calendar fit (guide, 12-27 22:45):** fits if the Fly account exists on the morning of Dec 28 and the Sprite plumbing is proven first. It is all untested on a Sprite.
**Cut order if behind:** Pinecone (not approved), demo video, morning wedding column, drive-thru window. Never cut: the merge and its line count, speak-now with tap fallback, filing into Box.
**Pinecone:** not approved. Guide recommends revisiting Dec 30 evening, after the core is deployed.

## Calendar targets (WAT)
Revised 2026-12-27 22:00, about a day behind the first plan.
Dec 27 night: 0, and user creates the Fly account. Dec 28: 1, preflight, 1.5. Dec 29-30: Step 2. Dec 31: deploy, demo, post, submit. Jan 1: buffer only.
Re-check the event page daily. Pinecone brief is out (see the pack's `updates.md`); Box, Deepgram, WorkOS not yet.

## Already public on day one (avoid)
- The Ugly Sweater Oracle: GitHub to sweater (community.fly.io Show & Tell)
- SweaterDuty: https://github.com/Yulius03/sweater-duty
- grandma-knits-your-receipts: spending ledger to sweater, https://github.com/zymphotography/grandma-knits-your-receipts

## Facts that constrain design (from the pack)
- Box, Deepgram, Pinecone have built-in connectors; WorkOS does not.
- Deepgram: no WebSocket; audio replies arrive only when complete. Voice is push-to-talk.
- Free plan: 3 Sprites; $5/month with a card; past $5 the whole month is billed. No org-wide hard cap.
- Box grant is read/write over the whole account: dedicated demo account, not on the public-facing Sprite.
- Only services registered on the Sprite restart after sleep.
- Runtime model: **Gemini** (user, 12-27), via the built-in connector. Free tier covers text and TTS, not image or music generation; daily caps could break a public demo. See pack `updates.md` §5.

## Frontend
- Looks come only from https://www.seesaw.website (user rule). Excluded by the last-3 history rule today: `superstate`, `frank-chimero-v2`, `sol`.
- **Decided (12-30):** seesaw only. The user did not answer the "sweater mode" question, so their original rule stands. Tackiness goes into concept, voice, certificates and copy; pick a loud seesaw entry.

## Step status
| Step | Status | Artifact | Verified | Seat |
|---|---|---|---|---|
| 0a | done | `docs/resources/2026-12-26-hackmas/`, tollgate report (c1e99bf) | guide reviewed 12-27: pushed, partner files present, prizes and deadline match the live page; one rule change recorded in `updates.md` | `claude-opus-5-6`, `high` |
| 0 | done | `docs/idea-forge/2026-12-27-just-merged-brief.md` (baa07a0) | guide reviewed 12-27: pushed, all required fields present, repo renamed, kickoff block matches the template | `opus` / `max` as kickoff (model id not reported to guide) |
| 1 | done | spec, 9 plans, 41 tasks (13 human), `manifest.json`, submission draft, stack requirements (80e4730) | guide reviewed 12-30: model and gates checked; one plan bug (two labels on the shared connectors, which grants nobody) **fixed in 87b081b**: Gemini and Deepgram take the label `just-merged`, Box takes `registry`; verified 12-30 | `claude-opus-5-6` |
| 1.5 | done | `docs/design/frontend-reference.md` (Yellowbird), frontend-ui plan, manifest 48 tasks (421becc) | guide checked 12-30: release:6 waits for ui 3-5. Both open items fixed and verified (38eb152) | |
| 2 | building (34 of 50) | `docs/superpowers/build-log.md` | C1 done: chapel live at https://chapel-caf67.sprites.app, committed as release:4 (be3ec69); guide saw the finished lobby live 12-30 | |
| 2.5 | kickoff handed over 12-30 15:30 | script today; record after C4 on 12-31, before 1-1 16:00; 45-60 s; keep it local | | |
| 3 | preflight done (P1-P9) | `docs/gates/connector-proof.md` (f094527), gate ledger (d3aa809) | guide checked 12-30 13:37: all 9 proof checks PASS; no personal details in the report | |

## Next action
User: C5 and C6 done 12-30. Build session commits README and live-check. Setup check: book one extra no-conflict couple dated 12-31 (first unattended wedding, a day before the Jan 1 proof), C2 from 16:39, confirm the 17:00 run fired. Demo studio: script now. C4 on 12-31 after 17:00.

## Timeline (WAT, supersedes Calendar targets)
Dec 30: plans, 1.5, connector proof, merge. Dec 31 18:00: cut gate (drive-thru and column dropped unless the lobby wedding is live and filing to Box). Jan 1 before 16:00: demo recorded, post drafted, repo checked. Jan 1 17:00: scheduled run marries the brunch couple. Jan 1 17:00-22:00: check evidence, repo public, post, submit. Deadline Jan 2 08:59.

## Change of plan (12-30 15:35): submit today
User's decision. Due logic (`apps/registry/src/daily.ts`): a booking is due when its folder date is on or before today in Pacific time. So before 17:00 WAT: rename the gift swap folder to 2026-12-30 and book the extra no-conflict couple for 2026-12-30. The 17:00 run is then the scheduled-run proof (replaces the Jan 1 check in release:10; fix that line in README and the submission draft). Do not run the seed job again (it would recreate the Dec 31 folder). Then C4, demo, C9, C10, C11, C12. The setup check chat runs all closing gates and commits its own files.

## User preference
- One paste block per message, never several at once (asked 12-30).

## C4 (12-30, about 20:12 WAT)
Done by the guide in Chrome at the user's request: gift swap couple settled ($20, the guide's pick), No. 0008, public data shows it settled by the owner with its column notice; 0 waiting. Audio not checked. Next: demo (no script in the repo yet), then C9-C12.

## Before the repo goes public
- `docs/design/ref/` holds screenshots of other people's sites: remove them from the public tree.
- Check `docs/` for personal details and account names; the user's email stays in commit history (decided 12-30: no rewrite, do not ask again). Secret scan.

## Open blockers
- Connectors (checked in the dashboard 12-30): Box (new developer account), Deepgram and Google Gemini connected, no Sprite access yet (tollgate C3 PASS). Dashboard: organization `emmanuel-bamigboye`, Sandboxes > Connectors.
- Plan check: an access rule needs every label listed, so `chapel` and `registry` cannot both be listed on one rule. Verify the scaffold-proof plan grants the two shared connectors in a way that admits both (and Box admits `registry` only).
- Gemini limits (read 12-30, `updates.md` section 6): 3.8 Flash 20 a day, 3.5 Flash Lite 500 a day. Switch the model to Flash Lite; verify the plans do.
