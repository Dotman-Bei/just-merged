# Updates since extraction

Added by the guide seat while reviewing the pack. Checked 2026-12-27, about 22:00 WAT. **Where this file and the others disagree, this file wins.**

## 1. Multiple entries are now allowed
The event page now says entrants can submit multiple projects, with a separate submission for each (https://fly.io/hackmas.md, Rules and FAQ). On 2026-12-26 it limited each person to one entry.
This supersedes "one entry per person" in `event.md` (qualifying rule 6 and the multiple-prizes section) and `tracks.md` (baseline).
Still not stated: whether **one project** can win more than one prize.

## 2. Pinecone is the first announced judge
- Fly's post (https://x.com/flydotio, 2026-12-27) says using the Pinecone connector can win AirPods in addition to cash prizes. This suggests a partner prize can stack with a cash prize, but it is not a written rule.
- Pinecone's video (https://youtu.be/Uo7tIQUFHnk, description only; not watched) asks for the most unusual or interesting use of Pinecone, especially newer features: the Documents API for hybrid search with hosted embedding models, and `pg_pinecone`. It floats multimodal (audio and image) search and many parallel agents sharing Pinecone as a store.
- Gap: `pg_pinecone` is not covered in this pack, and nothing checked says it works through the connector.

## 3. Still unpublished
No Box, Deepgram or WorkOS brief seen on the event page at this check. Re-check daily.

## 4. Unchanged
Deadline, qualifying connector rule, main prize amounts and partner prize list match `event.md` and `tracks.md`.

## 5. Runtime model: Gemini (user decision, 2026-12-27)
Checked 2026-12-27. Sources: https://fly.io/sprites/ecosystem.md (Google Gemini entry) · https://aistudio.google.com/docs/pricing · https://aistudio.google.com/docs/rate-limits

**Connector**
- Built in, uses the user's own Gemini API key; usage follows that project's billing and quotas.
- Forwards only generation, streaming, token counting, model listing and decision creation. Request bodies up to 32 MB.
- **Not forwarded:** the Files API. Embedding and Live (WebSocket) calls are not on the forwarded list, so plan without them. For Pinecone, use Pinecone's hosted embedding, not Gemini Embedding.

**Free tier**
- Free for text models including `gemini-3.8-flash` and `gemini-3.5-flash-lite`, and for TTS models including `gemini-3.8-flash-tts`.
- **Not free:** image generation (Nano Banana, about $0.034 per 1K image on paid), music (Lyria), and the top reasoning models.
- Content sent on the free tier is used to improve Google's products. The demo must say so if it accepts visitor input.
- Daily request limits exist per project and reset at midnight Pacific. Per-model text limits are shown only inside AI Studio (**gap**). Paid Tier 1 starts with a prepay, usually $5.

**Untested (check on a Sprite before designing around them):** TTS audio output and inline audio input through the gateway.

## 6. Gemini free-tier limits, measured (2026-12-30)
Read in AI Studio's Rate Limit page for the user's Default Gemini Project (free tier):

| Model | Requests per minute | Requests per day |
|---|---|---|
| `gemini-3.8-flash` | 5 | **20** |
| `gemini-3.5-flash-lite` | 15 | 500 |

20 a day cannot cover the rehearsal, the daily run and a 40-wedding drive-thru cap. **Use `gemini-3.5-flash-lite` as the configured model** (guide recommendation; this overrides the model name in the design spec, section 6). Pace the rehearsal under 15 requests a minute. Limits are per Google project and shared with anything else using that project; which project holds the Fly connector's key is not confirmed.
