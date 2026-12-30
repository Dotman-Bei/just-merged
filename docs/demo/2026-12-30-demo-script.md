<!-- demo-script-schema: v1 -->
# Just Merged — demo script

## 0 — Production card

| field | value |
|---|---|
| Project | Just Merged |
| Event | 12 Days of Hack-mas 2026 (Fly.io) |
| Target length | 0:59, never over 1:00 |
| Resolution / fps | 1920×1080 @ 30 |
| Voice | Kokoro: a male narrator (`am_michael` or `bm_george`, picked by ear at the storyboard) |
| Music | off |
| Wallet on camera | N/A: the app has no wallet |
| Upload target | none: not authorized; the user attaches the file to the post |
| Schema | v1 |

## 1 — Story & time budget

Prove: two files that disagree about dinner become one document when a visitor says the answer out loud, the result is in Box, and the agent has already married an easy couple with nobody there.
Money shot: scene S3.

The event publishes no weights (`docs/resources/2026-12-26-hackmas/event.md`). The criteria are quoted from it.

| criterion | weight | seconds |
|---|---|---|
| Ugliest Sweater, "judged across interface, design and concept" | not published | 19 |
| Grand Prize, the "best present" | not published | 26 |
| Partner prizes, "if your personal agent uses their connector" | not published | 14 |

## 2 — Pre-flight — set up before recording

| # | item | how to verify | ✓ |
|---|---|---|---|
| 1 | App running — the live chapel, https://chapel-caf67.sprites.app (nothing to start) | `/api/couples/potluck` and `/api/registry` answer 200 | ✓ |
| 2 | Demo data — the potluck couple with its recorded lines; the registry shows No. 0007 (agent) and No. 0008 (owner), none waiting | the potluck answer holds three objections; the registry answer holds both numbers; this address has a filing left today (10 a day, resets 09:00 WAT) | ✓ |
| 3 | Wallet state — N/A: no wallet | N/A | ✓ |
| 4 | Browser hygiene — a fresh, hidden Playwright Chromium context with no profile or extensions, 1920×1080 output, no loading screen at the start of any clip | a test frame is 1920×1080 and fully drawn | ✓ |
| 5 | Desktop hygiene — nothing from the desktop is captured: only the headless page is recorded | the frames show the page and nothing else | ✓ |
| 6 | Capture toolchain — Node 22, ffmpeg 9.0.2, Playwright 1.66.0 with its Chromium, Kokoro 0.9.4, the Remotion 4.0.487 already installed on this computer (`docs/tollgate/2026-12-26-tollgate.md`, rows 9, 10, 11, 19) | each answers its version; a short test clip has picture and the app's sound | ✓ |
| 7 | Assets — title cards in the app's own fonts, colours and drawings (`apps/web/assets`, `apps/web/src/ui/art.tsx`); no music file | the cards render and are readable at phone size | ✓ |

## 3 — Shot list

| id | seconds | visual (route/action/window) | narration cue | driver | wallet verbs | gate assertion | retakes | take |
|---|---|---|---|---|---|---|---|---|
| S1 | 6 | Title card: the "Just Merged" sign over the two files, "Potluck FINAL: Dinner is at 6:00 pm" and "Potluck FINAL (1): Dinner is at 7:30 pm", all on screen from the first frame | S1 "Two files, both…" | screencast | N/A | both times are readable in frame 1 | 3 | card |
| S2 | 8.5 | `/wedding/potluck`: the door, "Start the ceremony"; the organ; zoom on 57% and Dot | S2 "So we're marrying…" | screencast | N/A | "57%" on screen; organ and Dot's whole line audible | 3 | 1 |
| S3 | 16.5 | Objection 1, the one shown in full: zoom on 6:00 against 7:30 while Dot asks; hold to speak; "seven thirty"; the kept line, what Dot heard, her reply | S3 (no narration) | screencast | N/A | the page shows `Heard "seven thirty"` and "Keeping the newer line"; Dot's two lines are whole | 3 | 1 |
| S4 | 2 | Title card: "TWO MORE. TAPPED." with the two newer lines, "Headcount: 14" and "Marcus brings the ham" | S4 "Two more fights…" | screencast | N/A | the card is readable | 3 | card |
| S5 | 7.5 | "Pronounce them merged": the bells, the two files join, "Just merged!", Dot pronounces | S5 (no narration) | screencast | N/A | "Just merged!" on screen; bells and Dot's whole line audible | 3 | 1 |
| S6 | 5 | The "Filed" stamp, then the merged file in Box, zoomed on the text: the dinner time, then the nut allergy line. No account details in frame | S6 "One file, filed…" | screencast | N/A | "7:30" and the nut allergy line readable; no personal name in frame | 3 | 1 |
| S7 | 9 | Title card "WEDNESDAY, 8:00 AM", then `/registry` zoomed on the shopping list, "Married by the agent", with the gift swap, "Settled by the owner" | S7 "Wednesday at eight…" | screencast | N/A | both entries readable; the page is fully loaded when the clip starts | 3 | 1 |
| S8 | 4.5 | End card: "Just Merged", `chapel-caf67.sprites.app`, "Fly.io Sprites, Box, Gemini, Deepgram" | S8 "Just Merged. Two…" | screencast | N/A | the address is readable | 3 | card |

## 4 — Narration script

Narrator: a male Kokoro voice, dry and deadpan. The Reverend Dot Docx speaks in the app's own recorded voice. The visitor's answer is a second computer voice, not the narrator's. The narrator never talks over Dot or the visitor.

**S1** — Two files, both FINAL. One says dinner's at six. The other says seven thirty.
words: 14 · planned: 6s @ ~2.4 w/s · tone: dry · gloss: FINAL → "final"

**S2** — So we're marrying them.
words: 4 · planned: 1.5s on the door, then Dot's 7s line · tone: flat, as if obvious · gloss: N/A

**S3** — (no narration; Dot and the visitor carry it). Visitor's line: seven thirty.
words: 0 · planned: 16.5s: Dot 10.2s, the visitor 2s, Dot 3.9s · tone: the visitor is plain and clear · gloss: N/A

**S4** — Two more fights. Two taps.
words: 5 · planned: 2s @ ~2.4 w/s · tone: brisk · gloss: N/A

**S5** — (no narration; the bells and Dot carry it)
words: 0 · planned: 7.5s: bells 1.8s, then Dot 5.7s · tone: N/A · gloss: N/A

**S6** — One file, filed in Box. The nut allergy survived.
words: 9 · planned: 5s @ ~2.4 w/s · tone: relieved, barely · gloss: N/A

**S7** — Wednesday at eight, it married a shopping list on its own. The gift swap argued about money, so it waited for its owner.
words: 23 · planned: 9s, at a slightly quicker pace · tone: pleased, understated · gloss: N/A

**S8** — Just Merged. Two walk in. One walks out.
words: 8 · planned: 4.5s including a beat of silence · tone: sign-off · gloss: N/A

## 5 — Assembly plan

Order: S1 → S2 → S3 → S4 → S5 → S6 → S7 → S8. Transitions: hard cuts. Zoom: each shot is framed on the thing to read, sharp at 1080p. Waiting time (page loads, voice recognition, counting, filing) is cut out; nothing is sped up. Captions: on, word-timed, large black lettering on a clean band, for the narrator, the visitor ("You") and Dot wherever the shot is zoomed past her words on screen. Title cards: hot yellow, fat black lettering, the app's own fonts. Music: off; the organ and bells are the app's own, recorded from the page. Loudness: −14 LUFS. Export: 1080p h264 to `C:\Users\bamig\Videos\just-merged-demo-v2.mp4`; the old video stays. Mechanics: `build-system/references/demo-stack.md`.

What is real and what is made: the ceremony, the spoken answer's recognition, the filing and the Box document are the live app's. The visitor's voice is a computer voice fed to the browser as its microphone. The S1, S4 and S8 cards and the S7 heading are title cards, not app screens. Rehearsal passes block the filing request, so only real takes file a wedding.

## 6 — QC record

| check | scene(s) | pass/fail | note |
|---|---|---|---|
| money shot visible | S3 | pass | the kept line, what Dot heard and her reply |
| text legible at 1080p | all | pass | titles, times and captions are large; the Registry body text and the app's small print are secondary and small on a phone |
| captions present + synced | all | pass | narrator and visitor from word timings; Dot by phrase where zoomed |
| no capture yellow border | all | pass | headless page recording; the yellow is the app's own |
| no secret / no address that shouldn't be on screen | all | pass | Box pictures hold document text only; no personal name in any checked frame |
| per-scene duration within budget | all | pass | S8 is 0.8s under, to cut a silent tail |
| total duration within ±10% | all | pass | 57.3s against 59s |
| audio present, loudness sane | all | pass | -14.0 LUFS, true peak -1.5; no narration over Dot or the visitor |

## 7 — Publish block

| field | value |
|---|---|
| Upload target + account | none from demo-studio; the user attaches the file to the post |
| Title | Just Merged — a wedding chapel for your files |
| Description | the text in `docs/gates/post-draft.md`; music: Wagner's Bridal Chorus (public domain), synthesized by the app |
| Tags | @flydotio |
| Visibility | unlisted: not applicable until posted |
| URL | https://x.com/Heisbei02/status/2138415042353643705 |
| Verified logged-out | yes, through X's public embed service: X blocks the signed-out test browser |
| Resolves | submission-draft demo video URL |

## 8 — Status ledger

| date | event | by |
|---|---|---|
| 2026-12-30 | scripted | demo-studio |
| 2026-12-30 | superseded-edit (the whole script rewritten from scratch at the user's request: new story order, shot list, narration and length; the earlier script was never approved, and the video made from it is kept but not reused) | demo-studio |
| 2026-12-30 | scripted | demo-studio |
| 2026-12-30 | approved (the script as written, Dot's blood test joke kept) | user |
| 2026-12-30 | approved (storyboard stills, with the page border framed out of the objection and "Just merged" shots; narrator am_michael, visitor bm_george) and consent to record | user |
| 2026-12-30 | pre-flight verified (one rehearsal with filing blocked; both gates passed) | demo-studio |
| 2026-12-30 | recorded (8/8 scenes; take 1 passed every gate and filed No. 0010; S1, S4, S8 are title cards) | demo-studio |
| 2026-12-30 | assembled (just-merged-demo-v2.mp4, 1920×1080, 57.3s; the old video kept) | demo-studio |
| 2026-12-30 | QC passed (after fixing a cut-off reply shot, small Box text and a one-frame early cut) | demo-studio |
| 2026-12-30 | watched (final cut approved as it is; not uploaded, the user attaches the file to the post) | user |
