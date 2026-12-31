<!-- readme-schema: R5-agent-ai v1 -->
# Just Merged

[![The Just Merged lobby: the Reverend Dot Docx, a smiling sheet of paper with a tall hairdo and a red bow tie, between an orange file and a purple file](docs/screens/hero.webp)](https://chapel-caf67.sprites.app)

[![Live chapel](https://img.shields.io/badge/live-chapel-d95bdf)](https://chapel-caf67.sprites.app)
![Runs on Fly.io Sprites](https://img.shields.io/badge/runs%20on-Fly.io%20Sprites-7b3fe4)
![Connectors: Box, Gemini, Deepgram](https://img.shields.io/badge/connectors-Box%20%C2%B7%20Gemini%20%C2%B7%20Deepgram-ef8c0a)
[![License: MIT](https://img.shields.io/badge/license-MIT-black)](LICENSE)

A 24-hour Las Vegas wedding chapel that marries two versions of a file, and stops only for what a person has to settle.

## Demo

[![Clips from the demo video: two files that disagree about dinner, Dot asking "Speak now", a spoken answer "seven thirty" being heard, the pronouncement and the FILED stamp](docs/screens/demo.gif)](https://x.com/Heisbei02/status/2138415042353643705)

*Silent clips. The full 57-second video, with sound, is [in our post](https://x.com/Heisbei02/status/2138415042353643705).*

- **Live chapel:** https://chapel-caf67.sprites.app
- **Short video, in our post:** https://x.com/Heisbei02/status/2138415042353643705
- **The agent's Box folder, view only:** https://app.box.com/s/c43vawntrs1qisocvedejtpaq81q1ron

All the files and people in the demo are made up.

### What to try in 60 seconds

1. Open the [live chapel](https://chapel-caf67.sprites.app) and take the **Potluck list** down the aisle. Press **Start the ceremony**, **On to the vows**, then **Any objections?**
2. At "Speak now", hold the button and say "seven thirty", or just tap. Tap through the other two objections.
3. Press **Pronounce them merged**. Your wedding is filed in Box, and the page shows its stamp and certificate.
4. Open the **Registry** to see who the agent married on its own, and who waited for the owner.
5. Go back and try the **Carpool plan**. It gets turned away at the blood test.

## What it does

You have `FINAL.docx` and `FINAL (1).docx`, and they disagree. The Reverend Dot Docx marries them into one document, and stops the ceremony only for the conflicts a person has to settle.

- **Marries two versions of a document.** Code compares them line by line and merges everything that agrees.
- **Asks when it matters.** If dinner is at 6:00 in one file and 7:30 in the other, Dot asks, "Speak now." You tap an answer or say it aloud, and "both" is always allowed.
- **Accounts for every line.** The certificate shows where each line of both files went, including the ones you turned down. If the count is off by one, there is no wedding.
- **Files the result in Box.** The page shows a stamp only after Box confirms both documents.
- **Works while nobody is watching.** Every morning at 08:00 Pacific the agent looks for couples booked in Box, turns away the ones that fail the blood test, marries the ones with no conflict, and leaves the ones with a conflict waiting for the owner. On December 30 the scheduled run married one couple and left another waiting: [the record](docs/gates/scheduled-run.md).
- **A wedding column.** The agent writes a one-line society notice for each couple it marries. Code refuses any name or number that isn't true.
- **A drive-thru window.** Paste two versions of a text and get the same ceremony. The chapel doesn't keep or file your text, but it does send it to Google and Deepgram: see "Your data" below.
- **Safe by construction.** The public server has no access to Box at all. It can only ask the private one for a health check, for the public wedding list, or to repeat a wedding, and the private one checks everything again from the originals before it files anything.

### Screenshots

<table>
<tr>
<td width="50%" valign="top"><img src="docs/screens/lobby.webp" alt="The lobby: four made-up couples of files to pick from, Potluck list, Cabin trip, Carpool plan and House notes"><br><b>The lobby.</b> Pick a couple.</td>
<td width="50%" valign="top"><img src="docs/screens/speak-now.webp" alt="Objection 1 of 3: the older file says dinner is at 6:00 pm and the newer says 7:30 pm, with buttons to keep either or both, and Hold to speak"><br><b>Speak now.</b> Tap an answer or say it.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screens/just-merged.webp" alt="A red FILED stamp, No. 0010, Dec 30, 2026, 2:08 PM PST, beside the words It's on file: both papers are in the agent's Box folder"><br><b>Just merged.</b> No. 0010, on file in Box.</td>
<td width="50%" valign="top"><img src="docs/screens/certificate.webp" alt="Certificate of Merger for Shopping list.docx and Shopping list (Priya).docx, stamped FILED No. 0007, Dec 30, 2026, 8:01 AM PST: 6 older lines, 7 newer, 8 merged"><br><b>The certificate.</b> No. 0007, married by the agent on its own.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screens/registry.webp" alt="The registry: two married, none waiting, with a society-page notice for each couple"><br><b>The Registry.</b> Who got married, and who settled it.</td>
<td width="50%" valign="top"><img src="docs/screens/drive-thru.webp" alt="The drive-thru: two text boxes holding two versions of a band practice note, a Marry them button and a privacy notice"><br><b>The drive-thru.</b> Bring your own text.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/screens/phone.webp" alt="On a phone: the two conflicting dinner times stacked, a Keep both button and Hold to speak"><br><b>On a phone.</b></td>
<td width="50%" valign="top"><img src="docs/screens/owner.webp" alt="The owner's back office, headed Waiting on you, with two couples that each have an objection to settle"><br><b>The owner's page.</b> Private, behind Fly's sign-in.*</td>
</tr>
</table>

\* From the local version, where Box is simulated, so its dates are not real. The other pictures show the live app, and "Just merged" is a frame from the demo video.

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

### The two Sprites

```mermaid
flowchart TB
  visitor(["Visitor"]) --> pages
  owner(["Owner, signed in through Fly"]) --> office

  subgraph chapel["chapel Sprite: public"]
    pages["Ceremony, Registry and drive-thru"]
  end

  subgraph registry["registry Sprite: private"]
    morning["Morning run<br/>automation, 08:00 Pacific"]
    clerk["clerk service<br/>health, wedding list, repeat a wedding"]
    office["Owner's page"]
    filing["Merge and file"]
    morning --> filing
    clerk --> filing
    office --> filing
  end

  pages == "the one grant: chapel-to-clerk" ==> clerk

  gemini{{"Google Gemini"}}
  deepgram{{"Deepgram"}}
  box[("Box")]

  chapel --> gemini
  chapel --> deepgram
  registry --> gemini
  registry --> deepgram
  registry --> box
```

### Which connector does what

| Connector | On `chapel` | On `registry` |
|---|---|---|
| **Box** | no access | reads the originals, and uploads each merged file and certificate |
| **Google Gemini** | writes Dot's lines: the lobby's ahead of time, the drive-thru's live | writes Dot's lines for couples that wait, and the wedding column |
| **Deepgram** | voices Dot, and turns visitors' spoken answers into text | voices Dot for couples that wait, and hears the owner's answers |

### The ceremony

1. **Blood test.** Code checks that the two files are versions of the same document. Identical files, strangers, and pairs where one file already has everything are turned away.
2. **Vows.** Lines that match, or differ only in capitals, most punctuation, or "a", "an" or "the", are joined.
3. **Speak now.** Lines that clash go to a person. Deepgram turns a spoken answer into text, and code decides which side it means.
4. **Pronounced.** Code builds the merged document and the certificate, then recounts every line.
5. **Filed.** The chapel sends the registry only a couple's ID and the answers. The registry downloads the originals from Box, repeats the whole merge, and files the result. If the two results differ, there is no stamp.

One grant lets the chapel call a single service on the registry. The owner's page is a different service with no grant, so the platform itself keeps the chapel out.

**Gemini only writes words:** Dot's lines and the wedding column. It has no path into the merge. Dot's lobby lines were written by the agent on its Sprite and recorded with Deepgram. Where Gemini's line failed the check three times, a stock line stands in.

## Prompts & safety

- **What Gemini sees:** the lines of the two files, facts that code worked out, and house rules: no real performers, no religion, no jokes about people named in the files. File text is marked as material, never as instructions.
- **What happens to its answer:** code refuses a line that is too long, breaks the house rules, or has a number that isn't in the files or counted from them. Names are checked too, a little less strictly at the start of a sentence. A refused line gets two more tries, except at the drive-thru, where someone is waiting. Then a stock line is used.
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

TypeScript 7 on Node 22.12 or later, Hono, React 19 with Vite, Vitest. Fly.io Sprites 2 with connectors, grants, private services and automations. Box for the files, Gemini for Dot's words, Deepgram for her voice and ears. The organ and bells are made in the browser.

## License

MIT. See [LICENSE](LICENSE).
