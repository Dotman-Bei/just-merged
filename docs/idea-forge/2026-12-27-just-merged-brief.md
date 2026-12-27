# Just Merged: a wedding chapel for two versions of the same file

Idea Forge brief, written 2026-12-27 for the architect (Step 1). It fixes what to build and why. How to build it is the architect's call.

- **Event:** 12 Days of Hack-mas 2026 (Fly.io Sprites agents), https://fly.io/hackmas/
- **Deadline:** 2027-01-01 23:59 US Pacific = 2027-01-02 08:59 WAT. Winners are announced Jan 4-7.
- **Builder:** solo plus the autonomous agent pool. TypeScript/React and Python.
- **The agent's character:** Reverend Dot Docx, a working name (the file extension, said aloud).

## Problem

Shared documents split in two. `potluck_FINAL.docx` and `potluck_FINAL (1).docx` both get edited, and each ends up holding something the other lacks: a new dinner time in one, a nut allergy in the other. Comparing them line by line is dull, so people keep one and lose the rest. Dropbox's own advice for a conflicted copy is to "compare both versions and merge them manually" (https://help.dropbox.com/organize/conflicted-copy).

## Solution (one line)

A personal agent that runs a 24-hour Vegas wedding chapel for your files: it finds two conflicting versions of a document in Box, marries them into one, and stops the ceremony only for the conflicts a person has to settle.

## Must-have demo features

1. **The ceremony (public page).** A visitor picks a couple (two versions of one document) from the lobby, or brings two versions of their own text to the drive-thru window. Reverend Dot then runs:
   - **Blood test:** are these versions of the same document? Identical files are refused. If one already contains everything in the other, she names the one to keep.
   - **Vows:** what each file has that the other lacks.
   - **Objections:** real conflicts between two lines. At most three are staged; any others go in a plain list to tap through.
   - **"Speak now":** the visitor holds a button and answers aloud, or taps a line. An answer can only choose one of the two lines, or keep both.
   - **Pronounced:** one file to download, with its certificate.

   It runs about a minute, can be skipped at any step, and is captioned so it works with the sound off.
2. **A merge you can check.** Code builds the merged file from the lines of the two originals and the visitor's choices. Gemini writes the ceremony and never writes in the file. The certificate accounts for every line of both files: shared, from one side only, or settled by the witness, with the losing line printed. If the count does not add up, the wedding is called off.
3. **The county registry (private Sprite, in Box).** A second Sprite holds the only Box grant, on a dedicated demo account.
   - Every morning it looks through the demo folder for couples. Those without conflicts it marries by itself, filing the merged file and certificate in Box. The rest wait at the altar for the owner.
   - When a visitor finishes a lobby wedding, the public Sprite sends only the couple's ID and the choices made, and the registry files that certificate too. The page shows a "filed" stamp only after Box returns a file ID, and links to the folder so a judge can open it.

**Lobby couples (fictional, holiday themed):** the potluck list (dinner time, headcount, who brings the ham; only one file has the nut allergy), the cabin trip (door code 4471 against 4417), an identical pair she refuses, and an older and newer pair where no wedding is needed. If the builder has a real split document of their own, lead with it: two of the last event's three winners came from the maker's own life or hobby.

## Demo money shot (about 15 seconds)

"If anyone knows why these two should not be one file, speak now." The organ stops. "FINAL says dinner is at six. FINAL (1) says seven thirty." The judge holds the heart-shaped button and says "seven thirty". Bells ring, two files become one, and the JUST MERGED certificate lands in a Box folder the judge can open. The nut allergy that only one file mentioned is still there.

## Where the tackiness lives

- **Concept:** quickie weddings for paperwork, open 24 hours. Ringing the bell at the desk wakes the Sprite.
- **Voice:** Dot gossips about files as if they were family. Every joke rests on a true fact about them (dates, sizes, fonts, folder names), and code checks the numbers and names before she says it.
- **What it makes:** vows, certificates, the JUST MERGED sign, and a morning wedding column.

Tone samples, not final copy:
- Blood test: "Eighty-four percent identical. In this chapel, that's a requirement."
- The same file twice: "Honey, that's not a couple. That's a mirror."
- Wedding column: "The couple wore Calibri. They will live in /Holidays."

House rules: no real performer's name or likeness (no Elvis), no jokes about religion or about people named in the files. Page layout follows the runsheet's frontend rule, which still has one open decision before Step 1.5.

## Target tracks

- **Grand Prize:** a personal agent with a real job, which acts on its own schedule and asks only when it must.
- **Ugliest Sweater Award:** the section above.
- **Box ($1,500):** Box is where the couples come from and where the result lands.

**Connectors:** Box, Gemini and Deepgram (her voice, and hearing "speak now").

**Pinecone is an add-on, first to be cut.** Its real job would be matchmaker: finding versions whose file names do not match, by content. Its judge has asked for unusual uses of hybrid search. Build it only once the core is deployed. It would be a fourth connector, and the runsheet caps them at two or three, so ask the user first.

## Judging criteria (published)

Fly publishes no weighted rubric. All it states:
- **Grand Prize:** "The best present under the tree."
- **Ugliest Sweater:** "the most gloriously tacky agent anyone builds: interface, design, concept."
- **Partner prizes:** the agent uses that partner's connector.
- A video does not affect the score.

Best proxy: each of the last event's winners could be explained in one sentence, two were a character or a place, and two said openly that the model does not make the final decision.

## Why it wins

**White space.** The document agents already entered check, file or quarantine what is in Box. None found takes two versions and leaves one, and no project found stages a merge as a wedding. (Searched 2026-12-27: the Fly forum, new GitHub repos and the web. Many entries are not public yet.)

**Head to head.** The strongest current rival is But Wait (https://github.com/egbujor-emmanuel/but-wait), a home-shopping channel on the same Gemini and Deepgram connectors.
- **Box: win.** Our files start and end in Box. But Wait's README lists Box as optional.
- **Demo: win.** The judge's own spoken answer changes a file they can open in Box a moment later.
- **Tackiness: level** with But Wait and Auntie Acrylic. The voice and the certificates have to earn that award.
- **Breadth:** But Wait takes any task you are avoiding. This does one job and finishes it.

## Must hold while nobody is watching (Jan 4-7)

- **Lobby weddings keep running when a provider is down.** Scripts and audio are made by the agent ahead of time and labelled as recorded. The objections, the merge and the certificate run live, in code. Tapping always works in place of speaking.
- **Drive-thru weddings are capped** per visitor and per day, because they use live Gemini and Deepgram. Over the cap, or on any error, code runs the wedding alone with stock lines.
- **Something new happens every day.** Preload one couple in Box for each morning from Jan 2 to Jan 8, so every judging day shows a wedding that took place with nobody there.
- **No stranger's words reach Box or the public page.** The registry accepts only known couple IDs and listed choices, with a daily cap. Visitors' text and recordings are never stored.
- **The page says where text goes:** drive-thru text to Google's free tier, which uses it to improve Google's products, and recordings to Deepgram.

## Three ways this fails

1. **It reads as a diff tool in a costume.** Guard: jokes come only from true facts about the files, and the agent marries couples by itself every morning.
2. **A line goes missing.** Guard: the count rule in feature 2.
3. **Dead air.** Deepgram returns a clip only when it is complete. Keep lines short and fetch the next one while the current one plays.

## Out of scope

- More than two files per wedding
- Spreadsheets, slides, PDFs, and formatting beyond text, headings and lists
- Deleting, moving, renaming or re-sharing files in Box; the originals always stay
- Connecting a visitor's own Box, or any real personal account
- Live conversation, sung vocals, generated images or music
- Visitor accounts, WorkOS, GitHub, sending email
- Any sweater generator

## Feasibility notes for the architect (primitives, not design)

Marked **[pack]** where the resource pack has the detail and **[new]** where checked today. Nothing here has been run on a Sprite yet.

### Sprites 2

Two Sprites, which leaves one of the free plan's three as a spare. Names are suggestions.

| | `chapel` (public) | `registry` (private) |
|---|---|---|
| Serves | the page, to strangers | one internal service, `clerk` |
| Connectors | Gemini, Deepgram | Box, Gemini, Deepgram |

```
# chapel: the public page. Only registered services come back after sleep [pack]
sprite-env service register http --port 8080 --protocol http -- npm start
fly sprites config update -o ORG chapel --url-auth public

# let the chapel call one service on the registry. The call wakes the registry [new]
fly sprites grants create -o ORG chapel-to-clerk --service clerk --source-label chapel --target-label registry
# then, from the chapel: http://clerk--registry.sprite.internal/

# registry: the daily wedding [new]
fly sprites automations create -o ORG registry daily-wedding \
  --cron '0 8 * * *' --timezone America/Los_Angeles \
  --exec --after sleep_if_woken --timeout 10m -- COMMAND

# compute cap per Sprite, dollars a month [pack]
fly sprites spend-limit set chapel 2
```

- Sources for [new]: https://docs.fly.io/sprites/sprites-2/internal-network and https://docs.fly.io/sprites/sprites-2/automations
- The registry's URL stays private, which is the default. Organization admins can sign in to it, so the owner can settle waiting couples there without any auth work.
- Connector calls run only from inside a Sprite, with no Authorization header: `http://sprite.internal/v1/gateway/<provider>/<connection_id>/<path>`. Confirm each slug with `sprite-env connectors list`. [pack]
- Spend limits reset on the 1st, UTC, and a Sprite that hits its limit answers visitors with a bare `503`. [pack]

### Box [pack, except where marked]

```
GET  2.0/folders/{id}/items        list a folder
GET  2.0/files/{id}/content        download
POST 2.0/folders                   create a folder
POST upload/files/content          upload (multipart, `attributes` before `file`)
POST upload/files/{id}/content     upload a new version
```

- Box's file object includes `sha1` and `content_modified_at`, and folder listing takes a `fields` parameter, so identical files can be spotted without downloading them. Not yet tried through the gateway. [new] https://developer.box.com/reference/get-folders-id-items
- Delete and sharing changes are not forwarded, so the user must make the registry folder viewable by link, by hand, in Box.

### Deepgram

- Voice: `POST /v1/speak?model=aura-2-janus-en`, JSON `{"text": "..."}`, 2,000 characters at most, MP3 by default. [pack] Deepgram lists this voice as American, "Southern, Smooth, Trustworthy". [new] https://developers.deepgram.com/docs/tts-models
- Hearing the answer: `POST /v1/listen?model=nova-3` with a short recorded clip. Add the words in conflict as repeated `keyterm=` parameters to help it hear them. [new] https://developers.deepgram.com/docs/keyterm

### Gemini [pack, `updates.md` section 5]

- `gemini-3.8-flash` and `gemini-3.5-flash-lite` are free for text. The daily limit is unknown until the user reads it in AI Studio.
- Its two jobs: write the ceremony and the wedding column, and wave off objections where both lines mean the same thing. Waved-off wordings are still printed on the certificate.

### Pinecone, only if the add-on is approved

- A schema field can declare both `full_text_search` and `embed`, so Pinecone does the embedding. Combining the two in one search needs a `fusion` block. Send `X-Pinecone-Api-Version: 2026-10`. [new] https://docs.pinecone.io/guides/get-started/documents-api

### Finding conflicts without a model: tested

A throwaway script (plain Python, not in this repo) ran on three hand-made couples with six planted conflicts:

| Rule for merging two similar lines silently | Conflicts found | False objections |
|---|---|---|
| Unless a number or name looks different | 5 of 6 | 0 |
| Only when their content words and numbers are identical | 6 of 6 | 1 |

The first rule dropped "Dana brings the ham" against "Marcus brings the ham" without a word. Use the second: when Gemini is down, the cost is an extra question now and then, never a lost line. Its limit: two conflicting lines that share few words are not paired, so both stay in the merged file and nobody is asked. Gemini can help pair those. Across 4,000 random couples, every line of both files was accounted for.

### Needed from the user on day 1

1. Fly.io account with a card and a spend alert (tollgate row C1, open; blocks everything on a Sprite)
2. A dedicated Box account with demo files only, connected in the Fly dashboard
3. Deepgram and Gemini keys, entered only in the Fly connectors

### Check first on a real Sprite

1. Gemini, Box and Deepgram all appear in `sprite-env connectors list`. Deepgram's availability varies by organization.
2. A click on the public page wakes the registry and a certificate appears in Box. Time it.
3. A free Box account can share one folder by view-only link.

## Why this one won (for the record)

Forty candidates, six knocked out at the buildability gate. Weights were buildability 30, demo 25, track fit 20, novelty 25 (the `novel-wow` setting moves 5 from buildability to novelty). Just Merged scored 484 of 500, and the same at the default 35/25/20/20. Scores are this session's judgment: the lead held in about 80% of runs when every score moved by up to half a point, and about half when it moved by a full point.

- **Second, 462:** a paternity-test show that reveals the latest version. Two edited copies often have no single latest, so it ends up needing this merge.
- **Third, 459:** robot carolers who sing unpaid invoices. Lighter use of Box, and a home-made singing voice nobody has tested.

## Architect kickoff

Paste into a new session.

```
SESSION SETTINGS: tier top · effort xhigh, or high for a one-task plan-bug fix
(references/model-routing.md §Seat settings). Start by stating the exact model id you are running
as. If it is below this campaign's top-tier binding, warn me and wait for my go before anything
else.

You are the ARCHITECT for this build. Load and follow
C:\Users\bamig\Documents\VIBE CODE\Hackathons\build-system\architect\SKILL.md (and its references/).
Use only that kit copy; do not pull, merge or switch it. Do not write product code. Your only
deliverables are: an approved spec, executor-ready plan documents, docs/superpowers/manifest.json,
the pre-filled docs/gates/submission-draft.md (build-time facts marked TBD-post-build), and the
Stack requirements section appended to docs/tollgate/2026-12-26-tollgate.md.

PROJECT: Just Merged, a personal agent that runs a 24-hour Vegas wedding chapel for your files: it
finds two conflicting versions of a document in Box, marries them into one, and stops the ceremony
only for the conflicts a person has to settle.

REPO: Dotman-Bei/just-merged, the project repo (canonical; sync it before reading anything), cloned at
C:\Users\bamig\Documents\VIBE CODE\Hackathons\flyio-hackmas-2026

DOCS: docs/idea-forge/2026-12-27-just-merged-brief.md, docs/resources/2026-12-26-hackmas/ (start with
updates.md, which overrides the other files), docs/guide/2026-12-26-hackmas-runsheet.md,
https://fly.io/hackmas/

CONSTRAINTS: Fly.io Sprites 2 on the free plan (3 Sprites in total, $5 of compute a month).
TypeScript and React on Node 22 or later. Gemini through the Sprites connector on the free tier: no
embeddings, file uploads, live audio, image or music generation. Deepgram through its connector:
push-to-talk only. Box granted only to the private Sprite, on a dedicated demo account. The public
page must work unattended Jan 4-7 and stop strangers running up costs. Hard deadline 2027-01-01 23:59
US Pacific (2027-01-02 08:59 WAT); runsheet target is to deploy on Dec 31. Team = solo + AI. Target
tracks: Grand Prize, Ugliest Sweater Award, Box. Must land the demo money shot. Out of scope: more
than two files per wedding; spreadsheets, slides, PDFs and rich formatting; deleting, moving, renaming
or re-sharing files in Box; connecting a visitor's own Box; live conversation, singing, generated
images or music; visitor accounts, WorkOS, GitHub, email; any sweater generator. Pinecone only as an
add-on after the core is deployed, and only if I approve it.

EXECUTION TARGET: built in Claude Code by the orchestrator: the main session dispatches a fresh
subagent per task (orchestrator/SKILL.md). Every task must be self-contained per
references/task-contract.md: paste upstream signatures into each task, declare Provides/Requires, and
give exactly one gate command per task. Hand off at the reviewed plan + manifest and the orchestrator
builds it.

Start with Stage 1 (Ingest): read every doc above, then confirm the target, runtime and deadline back
to me before asking your first brainstorming question.
```
