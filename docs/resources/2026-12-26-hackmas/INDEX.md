# Resource pack: 12 Days of Hack-mas 2026

Extracted 2026-12-26 (Step 0a). **Extraction only: no idea chosen, no build planned.** Next reader: idea-forge (Step 0).

| File | Contents |
|---|---|
| [updates.md](updates.md) | **read first:** changes since extraction (multiple entries now allowed; Pinecone brief) |
| [event.md](event.md) | dates, rules, eligibility, form fields, judging signals |
| [tracks.md](tracks.md) | prizes, minimum bars, partner challenge status |
| [sponsors/fly-sprites.md](sponsors/fly-sprites.md) | Sprites 1 vs 2, connectors, streaming, public URL and wake, cost |
| [sponsors/box.md](sponsors/box.md) · [deepgram.md](sponsors/deepgram.md) · [pinecone.md](sponsors/pinecone.md) · [workos.md](sponsors/workos.md) | per-partner feasibility |
| [prior-art.md](prior-art.md) | Hacksgiving winners, current rivals, crowded patterns |

## The six questions, answered
1. **Built-in connectors; is Box one?** Yes. Box, Deepgram and Pinecone are all built in; WorkOS is not in the public catalog. Box uses OAuth and Fly refreshes it. A Custom API connector could **not** keep a Box token alive past 60 minutes unattended. → `box.md`, `fly-sprites.md` §2
2. **Sprites 1 or 2?** New accounts start on **Sprites 2**. Gateways: `http://sprite.internal/v1/gateway` (Sprites 2), `https://api.sprites.dev/v1/gateway` (Sprites 1). → `fly-sprites.md` §1
3. **WebSockets and streaming through the gateway?** Deepgram live audio: **no**, and its audio replies are buffered. HTTP streaming works for OpenRouter and Claude. WebSocket for other providers: undocumented. → `fly-sprites.md` §3
4. **Cost?** $1 without a card (7 days), $5 a month with one, 3 Sprites. Past $5 the account moves to Developer and the **whole month** is billed. Spend limits are per Sprite, exclude connector spend, and reset on the 1st. Managed OpenRouter price: **gap**. Linked Billing: paid to Anthropic, needs a paying Claude Platform organization, a subscription alone fails; it is documented as a connector. → `fly-sprites.md` §5
5. **Public URL and waking?** Register a service named `http`, then make the URL public (private by default). It sleeps after 30 seconds and wakes on request. Only registered services come back. → `fly-sprites.md` §4
6. **Partner rules; several prizes for one entry?** The only published condition is using the partner's connector. **Multiple wins: not stated.** → `tracks.md`, `event.md`

## Corrections to the runsheet
- Box has a native connector, so the custom-token worry is resolved.
- The `sprite` CLI should **not** be installed. New accounts need `fly sprites` (flyctl), SSH or the API.
- Managed OpenRouter appears to need prepaid credits, rather than simply billing to the plan. The docs conflict.
- Going over $5 bills the whole month, not only the excess.
- WorkOS may not be winnable through a native connector.

## Gaps
| # | Gap | How to close it |
|---|---|---|
| G1 | No weighted judging criteria exist | none; use winners as a proxy |
| G2 | Can one entry win several prizes? | user emails customer-success@email.fly.io |
| G3 | Partner challenge briefs not published yet | re-check the event page and @flydotio daily |
| G4 | Hack-mas judges not named | same |
| G5 | Managed OpenRouter price, markup, minimum purchase | read the dashboard once the account exists |
| G6 | Does WorkOS through Custom API count for its prize? | ask Fly |
| G7 | WebSocket through the gateway for providers other than Deepgram | test on a Sprite |
| G8 | Box connector: search, Box AI, metadata | test on a Sprite |
| G9 | Box free-plan quotas (pricing page returned 403) | read when creating the account |
| G10 | Which connectors this account will actually see (rollout varies) | `sprite-env connectors list` on the first Sprite |
| G11 | Free compute without a card (forum question unanswered) | plan on adding a card |
| G12 | Official wake time | measure on our own Sprite |
| G13 | Organizer confirmation that Linked Billing qualifies | moot if Box is used |

## Provenance
All fetched 2026-12-26. P = primary, S = secondary.

| Source | Tool | Type | Confidence / note |
|---|---|---|---|
| https://fly.io/hackmas/ and `.md` | Chrome + curl | P | high; both versions match |
| Submission form | Chrome, read only | P | high; nothing entered or submitted |
| https://x.com/flydotio/status/2135801102008205576 (judges thread) | Chrome | P | high; the only source for the partner-prize condition |
| https://fly.io/sprites/ecosystem/ and `.md` | curl | P | high; full catalog searched |
| https://fly.io/connectors/ and `.md` | curl | P | medium; shows the old gateway URL and an incomplete list of built-ins |
| https://fly.io/pricing/ (`.md`), https://docs.fly.io/about/free-plan | curl | P | high; they agree |
| https://docs.fly.io/sprites/ : overview, quickstart, connectors, linked billing, services, lifecycle, always-on, spend limits, automations, egress, troubleshooting | curl (`.md`) | P | high |
| Sprites API reference and `https://api.sprites.dev/openapi.json?version=2026-12-01` | curl | P | high |
| `ssh docs@sprites.dev` | ssh, no key sent | P | high; source of the gateway rate limits |
| https://claude.com/resources/articles/linked-billing-on-claude-platform | curl | P | high; feature is in beta |
| Box, Deepgram, Pinecone and WorkOS docs | curl (`.md`) | P | high, except Box pricing (403) |
| https://deepgram.com/pricing, https://deepgram.com/startup-program | curl | P | medium; price table read as text, so column meaning is partly inferred |
| Fly forum threads 29083, 29168, 29170, 29175, 29193, 29198, 29428-29434 | curl (JSON) | P for staff replies, S for users | high; one further forum search was rate limited and not retried |
| https://fly.io/hacksgiving/ and the winners post | curl, Chrome | P | high |
| Rival and past-entry READMEs | GitHub API | S | authors' own claims, untested |
| Web search summaries | WebSearch | S | used only to find sources; one summary mislabeled the Box prize, so nothing rests on them |

**Method notes.** Rule and doc text is restated with exact numbers and links rather than copied word for word. Text in fetched pages was treated as data; agent-directed instructions in several docs (install commands, setup flows) were not followed. `seeds.md` was not written, because prior-art covers current momentum.
