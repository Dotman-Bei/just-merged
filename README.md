<!-- readme-schema: R5-agent-ai v1 -->
# Just Merged

A 24-hour Las Vegas wedding chapel for files like `FINAL.docx` and `FINAL (1).docx`. The Reverend Dot Docx marries them into one document, and stops the ceremony only for the conflicts a person has to settle.

## Demo

- **Live chapel:** https://chapel-caf67.sprites.app
- **Short video, in our post:** https://x.com/Heisbei02/status/2138415042353643705
- **The agent's Box folder, view only:** https://app.box.com/s/c43vawntrs1qisocvedejtpaq81q1ron

All the files and people in the demo are made up.

## What it does

- **Marries two versions of a document.** Code compares them line by line and merges everything that agrees.
- **Asks when it matters.** If dinner is at 6:00 in one file and 7:30 in the other, Dot asks, "Speak now." You tap an answer or say it aloud, and "both" is always allowed.
- **Accounts for every line.** The certificate shows where each line of both files went, including the ones you turned down. If the count is off by one, there is no wedding.
- **Files the result in Box.** The page shows a stamp only after Box confirms both documents.
- **Works while nobody is watching.** Every morning at 08:00 Pacific the agent looks for couples booked in Box, turns away the ones that fail the blood test, marries the ones with no conflict, and leaves the ones with a conflict waiting for the owner. On December 30 the scheduled run married one couple and left another waiting: [the record](docs/gates/scheduled-run.md).
- **A wedding column.** The agent writes a one-line society notice for each couple it marries. Code refuses any name or number that isn't true.
- **A drive-thru window.** Paste two versions of a text and get the same ceremony. The chapel doesn't keep or file your text, but it does send it to Google and Deepgram: see "Your data" below.
- **Safe by construction.** The public server has no access to Box at all. It can only ask the private one for a health check, for the public wedding list, or to repeat a wedding, and the private one checks everything again from the originals before it files anything.

## Quickstart

You need Node 22.12 or later. No accounts and no keys: Box is simulated, and Dot speaks in captions.

```sh
git clone https://github.com/Dotman-Bei/just-merged.git
cd just-merged
npm install
npm run local
```

The chapel opens at `http://localhost:5180`, and the owner's private page at `http://localhost:5190`.

## Built at 12 Days of Hack-mas 2026

Made between December 26 and December 30, 2026 for Fly.io's agent contest, by one person working with Claude Code.

## How the agent works

Two Fly.io Sprites share the work:

| | `chapel` | `registry` |
|---|---|---|
| Who can open it | anyone | only the owner, signed in through Fly |
| Connectors | Gemini, Deepgram | Box, Gemini, Deepgram |
| Job | runs the ceremony for visitors | files weddings, runs every morning, holds couples that wait |

1. **Blood test.** Code checks that the two files are versions of the same document. Identical files and strangers are turned away.
2. **Vows.** Lines that match, or differ only in capitals, most punctuation, or "a", "an" or "the", are joined.
3. **Speak now.** Lines that clash go to a person. Deepgram turns a spoken answer into text, and code decides which side it means.
4. **Pronounced.** Code builds the merged document and the certificate, then recounts every line.
5. **Filed.** The chapel sends the registry only a couple's ID and the answers. The registry downloads the originals from Box, repeats the whole merge, and files the result. If the two results differ, there is no stamp.

One grant lets the chapel call a single service on the registry. The owner's page is a different service with no grant, so the platform itself keeps the chapel out.

**Gemini writes what Dot says, and nothing else.** It has no path into the merge. Dot's lobby lines were written by the agent on its Sprite and recorded with Deepgram. Where Gemini's line failed the check three times, a stock line stands in.

## Prompts & safety

- **What Gemini sees:** the lines of the two files, facts that code worked out, and house rules: no real performers, no religion, no jokes about people named in the files. File text is marked as material, never as instructions.
- **What happens to its answer:** code refuses a line that is too long, breaks the house rules, or has a number that isn't in the files. Names are checked too, a little less strictly at the start of a sentence. After two more tries, a stock line is used.
- **What the agent won't do:** delete, move, rename or re-share anything in Box, or settle a conflict by itself.
- **Your data:** recordings go to Deepgram to be turned into text and are not kept. Text pasted into the drive-thru goes to Gemini's free tier, and Google may use it to improve its products. Parts of it can also go to Deepgram, to voice Dot's lines and to help it recognize a spoken answer. The chapel itself keeps none of it.
- **Limits:** everything a visitor does that calls Deepgram or files into Box has a daily limit, and each Sprite has a monthly spend limit.

Known limits:

1. With only two versions, code can't tell a deleted line from a new one. A line removed on purpose comes back, and the certificate shows which file it came from.
2. Two conflicting lines that share few words, and don't both hold a number in the same spot, are both kept without a question.
3. The strict rules sometimes ask about lines that mean the same, such as `1,200` and `1200`.

## Run it

To put your own chapel on Fly.io, you need a Fly.io organization with Sprites 2, flyctl 0.5.39 or later, and Box, Gemini and Deepgram connected in Fly's dashboard. API keys stay in Fly's connectors and never touch this code. Use a Box account that holds demo files only.

```sh
cp .env.example .env      # then fill it in
npm run sprites           # two Sprites, one grant, spend limits
npm run proof             # checks every connector on the real Sprites
npm run deploy
npm run job -- seed       # puts the demo couples in Box
npm run job -- rehearse   # the agent writes and records Dot's lines
npm run live              # checks the deployed chapel
```

| Setting | What it is for |
|---|---|
| `FLY_ORG` | the Fly.io organization |
| `GEMINI_MODEL`, `GEMINI_API` | the model that writes Dot's lines, and which of Google's two APIs to call |
| `BOX_ROOT_ID` | the `Just Merged` folder |
| `BOX_FOLDER_LINK`, `BOX_FILE_LINK` | the view-only links shown on the page |
| `VISITOR_HEADER` | the request header used to count each visitor's requests |

`npm run gate` runs the type check and every test, including one that marries 20,000 random couples and recounts every line.

## Tech stack

TypeScript 7 on Node 22, Hono, React 19 with Vite, Vitest. Fly.io Sprites 2 with connectors, grants, private services and automations. Box for the files, Gemini for Dot's words, Deepgram for her voice and ears. The organ and bells are made in the browser.

## License

MIT. See [LICENSE](LICENSE).
