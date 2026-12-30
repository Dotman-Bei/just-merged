<!-- demo-script-schema: v1 -->
# Just Merged — demo script

## 0 — Production card

| field | value |
|---|---|
| Project | Just Merged |
| Event | 12 Days of Hack-mas 2026 (Fly.io) |
| Target length | 1:00 |
| Resolution / fps | 1920×1080 @ 30 |
| Voice | Kokoro |
| Music | off |
| Wallet on camera | N/A: the app has no wallet |
| Upload target | none: the video stays on this computer until the user posts it |
| Schema | v1 |

## 1 — Story & time budget

Prove: on the live page, two conflicting files become one document, a visitor settles a conflict by saying the answer, and every morning the agent does the easy ones by itself.
Money shot: scene S5.

The event publishes no weights (`docs/resources/2026-12-26-hackmas/event.md`). The criteria are quoted from it.

| criterion | weight | seconds |
|---|---|---|
| Grand Prize, the "best present" | not published | 20 |
| Ugliest Sweater, "judged across interface, design and concept" | not published | 22 |
| Partner prizes, "if your personal agent uses their connector" | not published | 18 |

## 2 — Pre-flight — set up before recording

| # | item | how to verify | ✓ |
|---|---|---|---|
| 1 | App running — the live chapel, https://chapel-caf67.sprites.app (nothing to start) | `/api/couples` and `/api/registry` answer 200 | |
| 2 | Demo data — the potluck couple with its recorded lines; the registry holds No. 0007 (agent) and No. 0008 (owner), none waiting | `/api/couples/potluck` returns three objections; `/api/registry` shows both numbers; this address has a filing left today (10 a day) | |
| 3 | Wallet state — N/A: no wallet | N/A | |
| 4 | Browser hygiene — a fresh Playwright Chromium context with no profile or extensions, 1920×1080, 100% zoom | a test frame is 1920×1080 and the text is readable | |
| 5 | Desktop hygiene — nothing from the desktop is captured: only the browser page is recorded, headless | the frames show the page and nothing else | |
| 6 | Capture toolchain — Playwright screencast and ffmpeg (`docs/tollgate/2026-12-26-tollgate.md`, rows 10 and 19) | the rows read PASS; a short test clip has picture and the app's sound | |
| 7 | Assets — outro card text "Just Merged · chapel-caf67.sprites.app · Fly.io Sprites · Box · Gemini · Deepgram"; no logo file, no music track | the outro renders and is readable | |

## 3 — Shot list

| id | seconds | visual (route/action/window) | narration cue | driver | wallet verbs | gate assertion | retakes | take |
|---|---|---|---|---|---|---|---|---|
| S1 | 5 | `/`: the lobby sign, then scroll to the couples and the potluck tile | S1 "Your folder has…" | screencast | N/A | both potluck file names are readable | 3 | |
| S2 | 7.5 | `/wedding/potluck`: Start the ceremony; the organ; the blood test | S2 (no narration) | screencast | N/A | "57%" on screen, organ and Dot audible | 3 | |
| S3 | 3 | On to the vows: what each file brings | S3 "Only one file…" | screencast | N/A | the nut allergy line is readable | 3 | |
| S4 | 10.5 | Any objections?: objection 1, "Speak now", the organ stops | S4 (no narration) | screencast | N/A | 6:00 pm and 7:30 pm both readable, Dot's full line audible | 3 | |
| S5 | 7.5 | Hold to speak; the answer "seven thirty"; what Dot heard and her reply | S5 "Just say your…" | screencast | N/A | the page shows what it heard and "Keeping the newer line" | 3 | |
| S6 | 2.5 | Objections 2 and 3, answered by tapping | S6 "Two more taps…" | screencast | N/A | "That settles it" pressed | 3 | |
| S7 | 8 | Pronounce them merged: the count, the bells, "Just merged!" | S7 "Every line gets…" | screencast | N/A | "Just merged!" on screen, bells and Dot audible | 3 | |
| S8 | 7.5 | The stamp, then "the merged file" opened in Box | S8 "A second, private…" | screencast | N/A | the stamp with its number; the Box document shows the nut allergy line | 3 | |
| S9 | 6 | `/registry`: the weddings by the agent and by the owner | S9 "Every morning it…" | screencast | N/A | the shopping list reads "married by the agent" | 3 | |
| S10 | 2.5 | Outro card | S10 "Just Merged, on…" | screencast | N/A | the address is readable | 3 | |

## 4 — Narration script

Narrator: a Kokoro voice. The Reverend Dot Docx speaks for herself, in the app's own recorded voice, and the narrator never talks over her.

**S1** — Your folder has a FINAL, and a FINAL one. Which is right?
words: 12 · planned: 5s @ ~2.4 w/s · tone: dry · gloss: FINAL (1) → "final one"

**S2** — (no narration; the organ and Dot carry it)
words: 0 · planned: 7.5s · tone: N/A · gloss: N/A

**S3** — Only one file remembers the nut allergy.
words: 7 · planned: 3s @ ~2.4 w/s · tone: warm · gloss: N/A

**S4** — (no narration; Dot's "Speak now" line carries it)
words: 0 · planned: 10.5s · tone: N/A · gloss: N/A

**S5** — Just say your answer.
words: 4 · planned: 2s, then the visitor's "seven thirty" and Dot's reply · tone: inviting · gloss: N/A

**S6** — Two more taps settle the rest.
words: 6 · planned: 2.5s @ ~2.4 w/s · tone: brisk · gloss: N/A

**S7** — Every line gets counted.
words: 4 · planned: 1.7s before Dot speaks · tone: proud · gloss: N/A

**S8** — A second, private Sprite repeats the merge and files it in Box. A stamp means both matched.
words: 18 · planned: 7.5s @ ~2.4 w/s · tone: plain · gloss: Sprite → as written

**S9** — Every morning it works alone. Today it married a shopping list by itself.
words: 14 · planned: 6s @ ~2.4 w/s · tone: pleased · gloss: N/A

**S10** — Just Merged, on Fly Sprites.
words: 5 · planned: 2.5s @ ~2.4 w/s · tone: sign-off · gloss: Fly.io → "Fly"

## 5 — Assembly plan

Order: S1 → S2 → S3 → S4 → S5 → S6 → S7 → S8 → S9 → S10. Transitions: hard cuts. Waiting time (voice recognition, counting, filing, page loads) is cut; nothing else is sped up or staged. Captions: on, word-timed, for the narrator and the visitor; Dot's words are already on screen. Music: off (the organ and bells are the app's own, recorded from the page). Loudness: −14 LUFS. Export: 1080p h264. Mechanics: `build-system/references/demo-stack.md`.

The app's sound is recorded from the page itself. The visitor's "seven thirty" is a synthetic voice fed to the browser as its microphone; the app sends it to Deepgram and handles the answer as it would anyone's. A recording of the user's own voice can replace it.

## 6 — QC record

| check | scene(s) | pass/fail | note |
|---|---|---|---|
| money shot visible | S5 | | |
| text legible at 1080p | all | | |
| captions present + synced | all | | |
| no capture yellow border | all | | |
| no secret / no address that shouldn't be on screen | all | | |
| per-scene duration within budget | all | | |
| total duration within ±10% | all | | |
| audio present, loudness sane | all | | |

## 7 — Publish block

| field | value |
|---|---|
| Upload target + account | none from demo-studio; the user attaches the file to the X post |
| Title | Just Merged — a wedding chapel for your files |
| Description | the text in `docs/gates/post-draft.md`; music: Wagner's Bridal Chorus (public domain), synthesized by the app |
| Tags | @flydotio |
| Visibility | unlisted: not applicable until posted |
| URL | TBD |
| Verified logged-out | TBD |
| Resolves | submission-draft demo video URL |

## 8 — Status ledger

| date | event | by |
|---|---|---|
| 2026-12-30 | scripted | demo-studio |
