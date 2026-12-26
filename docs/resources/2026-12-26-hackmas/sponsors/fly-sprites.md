# Fly.io Sprites and Sprites connectors

Fetched 2026-12-26. All doc pages below also serve Markdown at the same path plus `.md`. Index: https://docs.fly.io/llms.txt. Full Sprites 2 reference, no account needed: `ssh docs@sprites.dev` (cited as [SSH]).

## 1. Sprites 1 or Sprites 2? Build on Sprites 2
Source: https://docs.fly.io/sprites/sprites-2/overview

- **Default for a new account: Sprites 2.** Any organization that has never used Sprites starts there, with nothing to switch on. An organization already on Sprites 1 stays there until an admin turns on Sprites 2.

| | Sprites 2 (current) | Sprites 1 (legacy) |
|---|---|---|
| **Gateway base URL** | `http://sprite.internal/v1/gateway` | `https://api.sprites.dev/v1/gateway` |
| CLI | `fly sprites` (flyctl v0.5.34+; v0.5.39+ for files over 16 MiB), SSH, or HTTP API | `sprite` CLI (**does not work with Sprites 2 orgs**) |
| API header | `Sprites-Api-Version: 2026-12-01` on every request | default version `2026-01-09` |
| Tokens | start with `fm2_` | older format |
| Per-service URLs | yes | no |
| Internal network, forking, custom images, automations, spend limits, scoped tokens, strict egress | yes | not in this form; automations and spend limits are Sprites 2 only |
| Keep awake for a job | `sprite-env keep-awake --for 15m` | Tasks API (`/v1/tasks`), which **does not exist on Sprites 2** |
| Region | Virginia (`iad`) only | n/a |

- The wrong gateway URL returns `404`. The marketing page https://fly.io/connectors/ still shows the Sprites 1 URL.
- Much public example code, including the Hacksgiving winner, is Sprites 1 style (`sprite` CLI, Tasks API). Do not copy it blindly.
- Sprites 2 is not yet covered by Fly's SOC 2 report or EU data processing terms.
- Latency from West Africa: every request crosses to Virginia and back.

## 2. Connectors: how they work
Sources: https://docs.fly.io/sprites/concepts/connectors · https://docs.fly.io/sprites/sprites-2/connectors · [SSH]

- The credential is stored once per organization. The Sprite calls `http://sprite.internal/v1/gateway/<provider>/<connection_id>/<path>` with **no Authorization header**; the gateway identifies the Sprite and attaches the credential.
- **Deny by default.** Grant by `name_prefix`, `sprite_labels` (all listed must match), or `allow_all`. Name prefix `dev` also matches `dev-2`.
- `allowed_endpoints` / `blocked_endpoints` take exact paths or trailing `*`. Blocks win. The connectors doc says these lists are **API only**, not in the dashboard.
- **Gateway calls only work from inside a running Sprite** (`401` from a laptop or CI). Integration tests must run on a Sprite.
- Discovery inside a Sprite: `sprite-env connectors list`, `sprite-env connectors find box`, or `curl -sS http://sprite.internal/v1/gateway/list` (returns `connections`, `restricted`, `available`).
- Limits: 2,000 gateway requests a minute per Sprite with 32 open at once; 20,000 a minute per organization with 1,000 open [SSH]. Connector request body: 32 MB.
- The gateway trusts the **whole Sprite**, not one process: any code on a Sprite with a grant can use that connector. This was the Hacksgiving winner's main design lesson, and why it used two Sprites (https://github.com/FilippoGalli001/airlock).
- The same author reports that a Custom API connector pointed at the Sprites API itself is refused.

### Built-in connectors relevant here (catalog: https://fly.io/sprites/ecosystem/)
| Provider | Built in? | Auth | Notes |
|---|---|---|---|
| **Box** | **YES** | OAuth, auto-refreshed | `sponsors/box.md` |
| **Deepgram** | **YES** | your API key | REST only, no WebSocket. `sponsors/deepgram.md` |
| **Pinecone** | **YES** | your API key | `sponsors/pinecone.md` |
| **WorkOS** | **NO** (not in the public catalog) | Custom API possible | `sponsors/workos.md` |
| OpenRouter | YES | own key, or managed | see Cost |
| Claude (linked billing) | YES | linked organization | see Cost |
| Anthropic, OpenAI, Google Gemini | YES | your API key | |
| GitHub | YES | OAuth | used by most rival entries |
| Google Workspace | YES | your own Google OAuth client | mail, calendar, drive |
| Others | YES | | ElevenLabs (agents only; its TTS and STT are refused), AgentMail, Resend, Exa, Tavily, Firecrawl, Browserbase, Slack, Discord, Notion, Hugging Face, Ollama Cloud, S3-compatible, Tigris, Pushover, Link Agent Payments (US and Canada only) |
| **Custom API** | YES | static token | any public HTTP API; private and loopback addresses are blocked |

The catalog lists 140 connectors. Several are marked as varying by organization during rollout, **including Deepgram and Claude linked billing**. Confirm in the user's own dashboard early.

### Custom API connector
Source: https://docs.fly.io/sprites/api/connectors/create-a-custom-api-connector
- Required: `name`, `base_api_url`, `access_token`. `auth_method` is `header` (default prefix `Bearer`), `custom_header`, `query_param` or `url_path`.
- **Expiring tokens:** the API accepts an optional `refresh_token` and stores it, but no field for a token endpoint, client id or client secret exists, and no doc says a Custom API connector refreshes itself. Fly's auto-refresh statement is about its OAuth connectors. Treat custom tokens as **static**.
- Rotation from outside is possible: `PUT /v1/oauth/connections/custom_api/<id>` with a new `access_token`. It needs a full-access organization token, which should not live on a Sprite.

## 3. WebSockets and streaming
| Question | Answer |
|---|---|
| Browser to your Sprite's public URL over WebSocket | **Yes.** An open WebSocket also keeps the Sprite awake. Idle ones close after 5 minutes of silence [SSH] |
| Streaming HTTP responses through the gateway | **Yes, per provider.** Fly documents token streaming for OpenRouter, and for `POST /v1/messages` on the Claude connector. **Deepgram audio is an exception: buffered until complete** |
| WebSocket through the connector gateway | **Not for Deepgram:** the catalog says realtime WebSocket speech and Voice Agent are unsupported. For other providers and Custom API the docs are **silent (gap)**; no page claims support. Assume no |
| Outbound WebSocket from a Sprite directly to a provider | Allowed by default egress, but the key would then be on the Sprite, which defeats the connector pattern |

Consequence: design voice as **push-to-talk**: record a clip, `POST /v1/listen`, think, `POST /v1/speak`. Options for live audio are in `sponsors/deepgram.md`.

## 4. Public URL and waking during judging
Sources: https://docs.fly.io/sprites/concepts/services · https://docs.fly.io/sprites/concepts/lifecycle · https://docs.fly.io/sprites/keeping-sprites-running · [SSH]

**Publish**
1. Register the web server as a service named `http`, listening on `0.0.0.0`:
   `sprite-env service register http --port 8080 --protocol http -- npm start`
2. **URLs are private by default.** Open it: `fly sprites config update -o ORG NAME --url-auth public`, or `ssh ORG@sprites.dev sprite update NAME --public`
3. URLs: `https://NAME-ORGCODE.sprites.app/` and `https://http--NAME--default--ORG.sprites.app/`. Each other service gets its own URL and its own public/private switch. Only HTTP services can be public.
4. The platform signs nobody in on a public URL. The app must do its own abuse control.

**Sleep and wake**
- Idle timeout is 30 seconds by default (settable from 10 seconds to 24 hours). Then the Sprite suspends with memory saved.
- A request to the URL wakes it. **Registered services restart on wake; processes started from a shell do not survive a warm or cold stop.** This is the most likely way to have a dead demo.
- A request that arrives while a service starts waits up to 60 seconds, then gets `503 service_start_timeout`. The app has 100 seconds to send its first byte.
- Open HTTP requests, WebSockets and exec sessions keep it awake. **Background jobs do not**, so wrap them in `sprite-env keep-awake --for 15m` (1 hour maximum per lease).
- Sprites with a network policy, on hosts that can't suspend one, warm-stop instead of suspending, so memory is lost.
- **Fly publishes no wake-time figure in these docs (gap).** Observations: Airlock's author measured about 0.3 s. From this machine on 2026-12-26, single requests to two public entries took 2.4 s and 5.2 s in total; whether those Sprites were asleep is unknown.

**For the judging window (Jan 1 to 7):** default sleep-and-wake is enough if the app is a registered service. `--no-auto-idle` keeps it always on, billed the whole time. An automation can warm it on a schedule.

**Failure to avoid:** when a Sprite reaches its spend limit it cold-stops and visitors get a `503` with no explanation.

**Automations** (https://docs.fly.io/sprites/sprites-2/automations): cron schedule, any time zone, wakes the Sprite or runs a command in it. Good for a daily agent routine.

## 5. Cost
Sources: https://fly.io/pricing/ · https://docs.fly.io/about/free-plan · https://docs.fly.io/sprites/sprites-2/spend-limits

**Free plan**
| | |
|---|---|
| Without a card | $1 of credit, once, expires after 7 days |
| With a card | $5 of usage every month; a new $5 on the 1st. **December and January each get one** |
| Limits | **3 Sprites in total, running or not**; 3 Machines; 1 member; 10 Sprite creates a minute |
| Card rule | one card can put one organization on Free |

**When the $5 runs out:** Fly emails at $1 or less remaining, then the organization **moves to Developer automatically and nothing stops**. The month's $5 is removed and the **whole month is billed from the first cent**, not only the excess. Reaching $5.01 costs about $5.01, not $0.01. When the card-free $1 runs out or expires, new resources can't be created.

**Spend limits**
- Per Sprite, per month, Sprites 2 only: `fly sprites spend-limit set NAME 2` (dollars). Checked about every 5 minutes, so it can overshoot by a few cents.
- **Resets on the 1st, UTC.** Hack-mas spans two months, so the limit applies twice.
- **There is no organization-wide hard cap.** A spend alert emails admins at 90% and 100% of a chosen amount but stops nothing (https://docs.fly.io/about/cost-management). Set one as well as the per-Sprite limits.
- **It covers Sprite compute only.** Its list of what counts has no connector or model spend. Cap those at each provider and in the app.

**Rates:** CPU $0.0385 per CPU-hour of actual use; memory $0.021875 per GB-hour; hot disk $0.50 per GiB-month while awake; cold disk $0.02 per GiB-month. Fly's own example, 2 busy CPUs and 4 GB for 6 hours, comes to $1.03 (https://fly.io/blog/a-penny-for-your-bots/).

**Managed OpenRouter**
- One-click connector, no OpenRouter account needed, where enabled for the organization.
- **Docs conflict on payment.** The connectors doc says usage is billed with the Sprites plan. The catalog says to **buy prepaid credits before making requests**, and the API has a balance endpoint and refuses to delete a connector still holding credit, which supports the prepaid version. **Assume prepaid.**
- **Rate, markup and minimum purchase: not published (gap).** OpenRouter is also not on the list of things the Free plan's $5 covers. Read the price in the dashboard before enabling.

**Claude Linked Billing** (https://docs.fly.io/sprites/concepts/claude-linked-billing)
- Anthropic bills the user's own Claude organization. **No Fly.io charge, and Fly never pays for it.**
- Needs a Claude Platform organization that pays Anthropic directly (prepaid credits or invoice). **A Claude subscription alone cannot link**, and neither can one billed through AWS, Google Cloud or Azure.
- An Admin or Billing member approves it and can set a **monthly spend cap** there. At the cap, requests fail with an error the app must handle.
- Requests run inside Fly's Claude organization, so Fly's rate limits, retention and model access apply.
- Forwards only `POST /v1/messages` (streaming included), `POST /v1/messages/count_tokens` and `GET /v1/models`.
- Setup: `ANTHROPIC_BASE_URL=http://sprite.internal/v1/gateway/claude/<connection_id>` and any placeholder in `ANTHROPIC_API_KEY`.

**Does Linked Billing count as a connector for qualifying?** By the documents, yes: Fly's docs call it the Claude connector and the catalog lists it under Connectors, and the rule only asks for a Sprites connector. **No organizer has confirmed it explicitly.** The question disappears if the entry also uses Box.

## 6. Gotchas for the architect
- 3-Sprite cap: a two-Sprite design plus one spare is the ceiling on Free.
- Exec over SSH or the API stops at 30 seconds unless given a longer timeout (10 minutes maximum).
- Spend limit, URL settings and similar updates must each be sent alone, not combined with other changes.
- Mutating API calls stream NDJSON and return HTTP 200 even on failure. Read the last line for `"type":"error"`.
- A public demo lets strangers spend connector money. Use endpoint allowlists, app-side rate limits, provider caps, and a demo mode that does not reach private data.
- Preinstalled on every Sprite: Claude Code, Codex, Gemini CLI, Antigravity, Cursor, Copilot, Grok, Muse and Pi. Each needs its own subscription or key.
