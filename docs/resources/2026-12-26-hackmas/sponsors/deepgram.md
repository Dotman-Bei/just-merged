# Deepgram (admission to the Startup Program)

Fetched 2026-12-26. Sources: catalog https://fly.io/sprites/ecosystem/ (Deepgram entry) · https://developers.deepgram.com/llms.txt · https://deepgram.com/pricing · https://deepgram.com/startup-program

## What they reward
Stated condition: the agent uses the Deepgram connector. No further criteria published (gap).

**What the prize is worth:** the program's direct-applicant offer starts at $1,000 in credits, with tiers up to $100,000, expiring after 12 months. Which tier Hack-mas winners get is not stated. The program is open to anyone by application and targets builders in production or launching within 6 months.

## The connector: REST only
| Forwarded | Use |
|---|---|
| `POST /v1/listen` | prerecorded speech to text |
| `POST /v1/speak` | Aura text to speech over HTTP |
| `POST /v2/speak` | v2 HTTP synthesis |

- **No WebSocket realtime speech and no Voice Agent.** Live audio cannot go through this connector.
- **Audio responses are buffered until complete**, so replies start only after full synthesis. Keep spoken lines short.
- Request body limit 32 MB; upstream timeout 120 seconds. For larger audio pass a public URL.
- Saving the key, and every connection test, transcribes a sample of about 18 seconds, charged to the Deepgram account.
- Availability varies by organization during rollout. Check the dashboard first.

Base: `http://sprite.internal/v1/gateway/deepgram/<connection_id>/`. Slug seen in another entrant's README, not in Fly's docs; confirm with `sprite-env connectors find deepgram`.

## Speech facts
- STT: `nova-3` is the general model for batch or streaming. Flux STT, with built-in turn detection, is a streaming model, so it is out of reach here.
- TTS `POST /v1/speak`: JSON `{"text": "..."}`; **2,000 characters per request**, more returns `413`; default model `aura-asteria-en`; Aura-2 voices are named `aura-2-<name>-en`; default encoding `mp3`.
- Direct API auth uses `Authorization: Token <key>`, not `Bearer`. This matters only outside the native connector.

## If live audio is essential (untested ideas, not documented by Fly)
- `POST /v1/auth/grant` mints a short-lived token, 30 seconds by default, for the voice APIs (https://developers.deepgram.com/reference/auth/tokens/grant). A browser could then connect straight to Deepgram.
- That endpoint is **not** on the native connector's list. It would need a second Custom API connector with header prefix `Token`. Needs a key with Member rights or higher.
- Simpler and safe: push-to-talk through the native connector.

## Cost
- $200 credit on sign-up, no card, no expiry (pricing page).
- Aura-2 listed at $0.030 per 1,000 characters; Flux TTS at $0.0450. Both are the first price shown; volume tiers are lower.
- Through 2026-12-31, Flux TTS spend earns matching credits, up to $500.
