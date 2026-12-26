# Tracks and prizes

Fetched 2026-12-26. Sources: https://fly.io/hackmas/ · judges thread https://x.com/flydotio/status/2135801102008205576 · connector catalog https://fly.io/sprites/ecosystem/

## Baseline for every prize
Agent runs on a Sprite + at least one Sprites connector + built Dec 26 to Jan 1 + one entry per person.

| Prize | Value | Minimum bar | Target? |
|---|---|---|---|
| **Grand Prize** | $2,500 | baseline | **yes** |
| Second Place | $1,500 | baseline | follows from Grand |
| **Ugliest Sweater Award** | $1,000 | baseline; most tacky in interface, design, concept | **yes** |
| **Box** | $1,500 cash | agent uses the Box connector | **yes** |
| Pinecone | Apple AirPods Pro 3 | agent uses the Pinecone connector | secondary |
| Deepgram | admission to the Deepgram Startup Program | agent uses the Deepgram connector | secondary |
| WorkOS | M5Stack StopWatch (sold at $55.00 in the WorkOS shop, https://shop.workos.com/product/m5stack-stopwatch) | "uses their connector", but **no WorkOS connector is in the public catalog** (see below) | light |
| Special challenges | credits and more | revealed daily | watch |
| Stickers | top 100 entries | baseline | |

## Partner challenge rules as of 2026-12-26
**No partner has published a challenge brief, problem statement or judging criteria that this session could find.** What exists is one line of condition (use their connector) and a prize each. Fly says new partners and challenges are revealed daily from Dec 26. At fetch time the page still showed a mystery-present placeholder, with no partner of the day named.

**Action: re-check https://fly.io/hackmas/ and @flydotio every day until submission.**

## What each partner says its connector is for (judges thread)
- **Box:** read, download and upload files in the user's Box account; the Sprite never sees the token.
- **Pinecone:** search vectors and documents; mentions new extensions to help.
- **Deepgram:** transcription and text-to-speech, with the key held for you.
- **WorkOS:** auth and user management, for building things for a team. The post describes the product and, unlike the other three, names no connector.

## The WorkOS problem
The public catalog lists 140 connectors and has zero mentions of WorkOS. Options, none confirmed as qualifying for the WorkOS prize:
1. Wire the WorkOS REST API through a **Custom API** connector (static bearer key, so it fits technically).
2. Use AuthKit for sign-in in the app, with no connector.
3. The dashboard may show more connectors than the public page. That needs the user's login to check.
