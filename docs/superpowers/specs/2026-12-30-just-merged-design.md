# Just Merged: design spec

- **Status:** design approved section by section, Dec 28 to 30. The written spec was approved on Dec 30.
- **What it is:** a personal agent that runs a 24-hour Vegas wedding chapel for your files. It finds two conflicting versions of a document in Box, marries them into one, and stops the ceremony only for the conflicts a person has to settle.
- **Target:** two Fly.io Sprites (Sprites 2, free plan), with the Box, Gemini and Deepgram connectors
- **Runtime:** TypeScript and React on Node 22 or later
- **Deadline:** 2027-01-01 23:59 US Pacific = 2027-01-02 08:59 WAT
- **Prizes aimed at:** Grand Prize, Ugliest Sweater Award, Box. The event page gives no judging dates, only that prizes are announced daily Jan 4 to 7. Do not write judging dates into any copy.
- **Sources:** `docs/idea-forge/2026-12-27-just-merged-brief.md`, `docs/resources/2026-12-26-hackmas/` (`updates.md` first). Where this spec and the brief differ, this spec wins (see §14).

## 1. Demo money shot

It must work on the deployed page, by voice and by tap:

> "If anyone knows why these two should not be one file, speak now." The organ stops. "FINAL says dinner is at six. FINAL (1) says seven thirty." The visitor holds the button and says "seven thirty". Bells ring, two files become one, and the certificate lands in a Box folder the visitor can open. The nut allergy that only one file mentioned is still there.

## 2. Architecture

| | `chapel` (public) | `registry` (private) |
|---|---|---|
| Labels | `chapel`, `just-merged` | `registry`, `just-merged` |
| Services | `http` on 8080: the public web app and its API | `http` on 8080: the owner page and its API. `clerk` on 8081: the API the chapel calls |
| URL | public | private (Fly's default: browser sign-in, organization admins only) |
| Connectors | Gemini, Deepgram | Box, Gemini, Deepgram |
| On a schedule | nothing | daily run at 08:00 America/Los_Angeles |
| On disk | daily counters, rehearsed lines and audio, last copy of the wedding list | wedding records, daily counters, lines and audio for waiting couples |
| Monthly spend limit | $3 | $1 |
| Idle timeout | 30 s (default) | 15 s |

- **One grant:** label `chapel` may call service `clerk` on label `registry`. The chapel's address for it is `http://clerk--registry.sprite.internal/`. The owner page is a different service with no grant, so the platform itself stops the chapel reaching it.
- **Connector access** is granted by label, never by name prefix. Box goes to `registry` only. Gemini and Deepgram go to `just-merged`, the label both Sprites carry. Each connector lists exactly one label, because Fly admits only Sprites that carry every label listed.
- **Same merge code on both sides.** The chapel carries copies of the lobby couples and runs their ceremony at once. It then sends the registry the couple's ID and the choices. The registry downloads the originals from Box, repeats the merge and files the result.
- **Memory can vanish.** A Sprite may stop cold and lose memory, but its disk is kept. Counters and records therefore live on disk and are written atomically (temporary file, then rename).
- **One registry process** listens on 8080, 8081 and a loopback-only port, 8082, that the daily run calls. One process owns the records, and it handles filings one at a time.
- **Measure, then adjust:** after the first deploy, compare real cost with the $3 and $1 limits. Their total stays at $4 or less, because passing $5 bills the whole month from the first cent.

**Protecting the registry's $1.** If the registry hits its limit, the daily run and the owner page stop too, so the chapel rations its calls:
- It refreshes the wedding list at most once every 5 minutes, and otherwise serves its last copy.
- It wakes the registry when a lobby ceremony starts, at most once every 5 minutes.
- Refreshes and wake-ups together stop at 150 a day. Filing requests stop at 10 per visitor and 200 overall a day.

## 3. Code layout

One npm-workspaces repo, strict TypeScript, ESM:

| Path | Holds |
|---|---|
| `packages/merge` | reading and writing documents, merge, certificate, recount. No network, clock or randomness. |
| `packages/shared` | types used across the network, connector clients (Gemini, Deepgram, Box), Dot's line checker, stock lines, disk store |
| `packages/content` | the 13 couples: text, which file is newer, dates |
| `apps/chapel` | public server |
| `apps/registry` | clerk, owner API, daily run |
| `apps/web` | one React app with two entries: public and owner |
| `scripts` | connector proof, seeding Box, rehearsal, deploy, live checks, and a local version with a pretend Box |

Tools: Hono on Node, React with Vite, Vitest, `fflate` for the Word container, `@xmldom/xmldom` for its XML. Plans pin the versions.

## 4. The merge

### 4.1 Lines
A line is a heading, a paragraph or a list item. Blank lines are not counted. A document is a list of `{ kind: "heading" | "paragraph" | "item", level, text }`.

- **Word files:** the reader accepts only those three kinds. If the file holds anything else (table, image, text box, comment, tracked change, footnote, field, header or footer that holds anything), it is refused with the reason. Nothing is dropped quietly. Bold, italics and fonts are not carried over.
- **Pasted text:** `#` starts a heading, `-`, `*` or `1.` starts a list item, and anything else is a paragraph.

### 4.2 Comparing two lines
Lines are compared as a sequence of words:
- Case and extra spaces are ignored.
- Only "a", "an" and "the" are ignored.
- A full stop or comma at the very end of a line is ignored, even after a number.
- Any other punctuation inside or touching a number is part of that number: `$1.50`, `$150`, `1,200` and `1200` are all different.
- Elsewhere, punctuation is ignored except `?` and currency, percent, `+`, `#`, `@` and `&` signs.
- Order matters: "Dana drives Marcus" is not "Marcus drives Dana".

### 4.3 Sorting every line into one of five groups
Every couple records which file is newer. For lobby couples it is stored with the couple, for booked couples it comes from Box's modified date (the later name alphabetically breaks a tie), and in the drive-thru it is the second box.

1. **Shared:** identical text, matched in order first, then wherever it moved. Kept once.
2. **Reworded:** the same word sequence under §4.2. The newer wording is kept, and both are printed on the certificate.
3. **Objection, similar lines:** at least half their words in common (Dice score of 0.5 or more), but not the same sequence. Best score pairs first, then the nearest position.
4. **Objection, same spot:** of the lines still unpaired, one from each file that sit directly under the same matched line and both contain a number or time. Digits, number words, weekdays, months, "noon", "midnight", "dozen" and "half" all count. Several in one spot pair up in order.
5. **One side only:** everything left. Kept, and marked with its file.

**Answers to an objection:** older, newer, or both. "Both" puts the older line first, then the newer.

**Order of the result:** the newer file's order. Each older-only line goes after the line it used to follow.

**Staging:** at most three objections are staged. Those where a number differs come first, then document order. The rest go in the tap list. Every objection needs an answer before "Pronounced".

### 4.4 Blood test
No wedding if:
- **Identical:** every line of both files is shared or reworded and neither has anything extra. Refused.
- **One contains the other:** there are no objections and only one file has extra lines. Dot names the file to keep.
- **Not the same document:** fewer than a third of the shorter file's lines are in groups 1 to 4.

The percentage Dot quotes is shared plus reworded lines, counted in both files, over all lines in both files, rounded down.

### 4.5 Certificate and recount
The certificate lists every line of both files: its group, its line number in each file, both wordings, what was kept, and the choice made. It ends with totals per group.

A separate recount function takes the two originals, the merged document and the certificate, and trusts nothing from the merge. It passes only if every line of both files appears exactly once, every quoted text matches its original, and the merged document is exactly the kept lines in order. If it fails, the wedding is called off and nothing is filed or offered for download.

### 4.6 Identical output everywhere
The same originals and choices must give byte-identical merged Word files and the same certificate body on any machine. The writer uses a fixed timestamp and fixed IDs. The filing number, date and time are a separate stamp that the registry adds to the filed certificate, outside the compared part.

**No AI in the merge.** There are no wave-offs of any kind, live or stored. `packages/merge` takes no input from Gemini and imports no connector code. Anything the code can't settle is asked.

## 5. The ceremony

Steps: **Blood test → Vows → Objections → Pronounced → Filed** (lobby and owner only).
- **Vows:** what each file has that the other lacks.
- It lasts about a minute, can be skipped step by step, and always shows captions.
- Any answer can be changed until "Pronounced", which is final.
- The organ and bells are made in the browser with Web Audio. There are no sound files to license.

| | Lobby | Drive-thru | Owner page |
|---|---|---|---|
| Merge, objections, certificate | code, live | code, live | code, live |
| Dot's lines | rehearsed ahead (§6) | one live Gemini call | written by the daily run |
| Dot's voice | rehearsed ahead | live Deepgram | recorded by the daily run |
| Hearing "speak now" | live Deepgram | live Deepgram | live Deepgram |
| Result | Word file, filed in Box | text file to download, stored nowhere | Word file, filed in Box |

### 5.1 "Speak now"
- Hold to record for up to 6 seconds, or tap a line. Tapping always works.
- The clip goes to Deepgram `nova-3` with the words that differ as repeated `keyterm` parameters, `redact_usage=true` because those words can come from a visitor's text, and `mip_opt_out=true` because without it Deepgram may store the clip to train its models.
- Code, not Gemini, matches the transcript to older, newer or both, using only words that appear in one of the two lines and not the other. Number words match digits, so "seven thirty" is 7:30 and "six" is 6:00.
- The page shows what was heard and what it chose. If the words fit neither line, or both lines, it asks again or offers a tap. It never guesses.

### 5.2 Daily limits
All are configuration values, counted per Pacific day and kept on disk.

| | Per visitor | Everyone |
|---|---|---|
| Drive-thru weddings with live Gemini and voice | 3 | 40 |
| Spoken answers | 20 | 400 |
| Drive-thru text | 5,000 characters and 100 lines per box | same |
| Dot's live speech | 1,500 characters per wedding | (covered above) |

A visitor is counted by a keyed hash of their network address, with a key that changes daily. The connector proof finds which request header carries that address. If none can be trusted, only the "everyone" limits apply.

### 5.3 When something fails
| Failure | What the visitor gets |
|---|---|
| Over a limit; Gemini errors or takes over 8 s | stock lines. In the drive-thru, one that quotes the visitor's own text is shown but not spoken |
| Deepgram voice down | captions; organ and bells still play |
| Deepgram hearing down, or microphone refused | tapping |
| Registry or Box down | the wedding and download still work; the page says it isn't on file yet and offers a retry; no stamp |
| Recount fails | the wedding is called off, with the reason |
| Chapel reaches $3 | the page is down until the limit is raised or the month ends |

## 6. Dot's words and voice

Reverend Dot Docx gossips about files as if they were family. Every joke rests on a true fact about them. House rules: no real performer's name or likeness, no religion, no jokes about people named in the files.

- **Models:** Gemini `gemini-3.5-flash-lite` (name in configuration), JSON output with a schema. Voice: Deepgram `aura-2-janus-en`, MP3.
- **Gemini's free limits:** 15 requests a minute and 500 a day for this model, shared by both Sprites (`updates.md` section 6; 3.8 Flash gets only 20 a day). The rehearsal and the morning run keep requests 5 seconds apart, 12 a minute at most. The drive-thru makes one request per wedding and uses stock lines if Gemini refuses.
- **Rehearsal (lobby):** the agent writes Dot's lobby lines itself, on the `chapel` Sprite, through the Gemini connector, then records them with Deepgram. Nobody types them in. It saves text and audio with the model name and date, and a copy goes in the repo. It runs once after deploy, not daily. A disliked line gets another take, never a hand edit. The page labels these lines as recorded.
- **Lines needed per couple:** blood test, vows, one question per staged objection, one reply per answer (older, newer, both), pronounced. Couples with no wedding need only the blood test and the refusal.
- **Line check (code):** at most 240 characters. Every number and every name must appear in the two files or in the facts code worked out (percentages, counts, dates, file names). "One", "two" and "both" are always allowed, because every wedding joins two files into one. Words on the house-rules list are refused. A sentence's first word always has a capital, so there the name check only refuses common first and stage names.
- **Fallback:** a line that fails gets up to two more takes, except in the drive-thru, where there is one call. After that, code uses a stock line for that slot.

## 7. The registry

### 7.1 Box folders
```
Just Merged/                      shared once by view-only link, by hand
  Couples/                        one folder per booking
  Lobby couples/                  the four lobby pairs
  Morning and owner weddings/     married by the agent or settled by the owner
  Visitor weddings/2027-01-04/    visitors' lobby weddings, by Pacific day
```
The agent never deletes, moves, renames or re-shares anything. Originals stay where they are.

### 7.2 Booking
Put two versions of a document in a folder inside `Couples`. A date at the start of the folder name (`2027-01-03 Taking down the decorations`) is the wedding day. With no date, it is the next morning. A folder that doesn't hold exactly two `.docx` files is skipped, with the reason recorded.

### 7.3 Daily run, 08:00 Pacific
1. List `Couples`. Take every couple that is due and has no result yet, including earlier days that were missed.
2. Read both files and run the blood test. If there is no wedding, record why.
3. No objections: merge, recount, file the merged document and certificate.
4. Objections: mark the couple as waiting since today, and prepare Dot's lines and voice for the owner page.
5. Write the column announcement, if the wedding column is built.

It is safe to repeat. Before filing, it checks its own records and the Box folder, and treats "name already exists" as already filed. If one couple fails, the others still run, and the command exits with an error so the automation shows it.

### 7.4 Filing
- **Morning and owner weddings:** `2027-01-02 Leftovers list - merged.docx` and `… - certificate.docx`.
- **Visitor weddings:** `0012 Potluck list - merged.docx` and `… - certificate.docx`, numbered by the registry.
- **Limit:** 40 fresh visitor weddings a day. After that, if this exact result (same couple, same choices) is already on file, the page links to it and says so. If it isn't, it is still filed.
- **Stamp:** shown only after Box returns IDs for both files, and only if the registry's hashes match the ones the chapel worked out.
- **Changed originals:** if a lobby original in Box differs from the copy in the build, the registry refuses to file.

### 7.5 The clerk's API (all the chapel can reach)
| Call | Takes | Returns |
|---|---|---|
| `GET /health` | nothing | `{ ok: true }` |
| `GET /weddings` | nothing | finished morning and owner weddings with certificates and links, waiting couples with "since" dates, today's visitor count, folder link |
| `POST /file` | `{ coupleId, choices: [{ objection, choice }] }` | `filed` or `already_on_file`, with number, links, hashes and time; or `refused` with a reason code |

`POST /file` accepts only the ID of a lobby couple that can be married, and exactly one of `older`, `newer` or `both` for each of its objections. Unknown fields are refused. No call can settle a waiting couple, and no field can carry free text.

### 7.6 Owner page
Private URL, signed in through Fly. It lists waiting couples and runs the same ceremony. "Pronounced" files both documents, and the public page shows the certificate and stamp within about five minutes. Requests that change anything must be JSON and come from the page's own origin.

If browser sign-in fails in the connector proof, the build stops and the user decides. The documented alternative is `fly sprites proxy` from the user's own machine. The page is never made public.

## 8. The couples

All are fictional, with the names Dana, Marcus, Priya, Theo and Lena. The pages say so. Their text is written in the plans.

| When | Couple | Result |
|---|---|---|
| Lobby | Potluck list: dinner 6:00 or 7:30, headcount, who brings the ham; a nut allergy in one file only | 3 objections |
| Lobby | Cabin trip: door code 4471 or 4417 | 1 objection |
| Lobby | Identical pair | refused |
| Lobby | Older and newer pair | no wedding needed |
| Thu, Dec 31 | Secret gift swap rules | the owner settles it before submission |
| **Fri, Jan 1** | New Year's Day brunch | **marries itself in the real scheduled run, with no manual trigger, before submission** |
| Sat, Jan 2 | Leftovers list | marries itself |
| Sun, Jan 3 | Taking down the decorations | waits for the owner |
| Mon, Jan 4 | Thank-you cards | marries itself |
| Tue, Jan 5 | Gift returns | marries itself |
| Wed, Jan 6 | Resolutions | marries itself |
| Thu, Jan 7 | Cookie recipe | marries itself |
| Fri, Jan 8 | Next year's gift ideas | marries itself |

A test proves that the seven self-marrying couples raise no objections and that the two owner couples raise at least one.

**Proof for Jan 1:** 08:00 Pacific is 16:00 UTC and 17:00 WAT. A couple is due from midnight Pacific, so nobody runs the daily job by hand between 09:00 WAT on Jan 1 and that run. A manual run on Dec 31, if the gift swap couple needs one, leaves the Jan 1 couple alone because it isn't due yet. The evidence is the automation's `last_triggered_at` and `last_scheduled_at` at about 16:00 UTC with `last_exit_code` 0, plus both file IDs in Box.

## 9. Frontend contract

Contents, data and states only. Layout, colours, fonts and component looks, including the hold-to-speak button's shape, are decided at Step 1.5 from seesaw.website.

### 9.1 Pages
| App | Route | Shows | Data |
|---|---|---|---|
| Public | `/` Lobby | four couples; the latest finished weddings (name, date, who settled it); who is waiting and since when; links to the drive-thru, the Registry page and the Box folder | `GET /api/couples`, `GET /api/registry` |
| Public | `/wedding/:coupleId` Ceremony | the five steps for a lobby couple | `GET /api/couples/:id`, `POST /api/answer`, `POST /api/finish`, `POST /api/file` |
| Public | `/registry` Registry | every wedding the agent ran or the owner settled, newest first, **with the wedding column: each wedding's announcement appears here and nowhere else**; waiting couples; today's visitor weddings as a count only | `GET /api/registry` |
| Public | `/registry/:id` Certificate | one certificate: every line, choices, stamp, Box links | `GET /api/registry` |
| Public | `/drive-thru` Drive-thru | two text boxes, the second labelled as the newer version; the privacy notice; then the same ceremony without "Filed" | `POST /api/drive-thru`, `POST /api/drive-thru/lines`, `POST /api/drive-thru/answer`, `POST /api/drive-thru/finish` |
| Owner | `/` | waiting couples, and what is already settled | `GET /api/waiting` |
| Owner | `/wedding/:id` | the same ceremony, ending in "Filed" | `GET /api/waiting/:id`, `POST /api/answer`, `POST /api/waiting/:id/settle` |

If the wedding column is cut, `/registry` still lists every wedding and certificate, without announcements. If the drive-thru is cut, its route and links are not built.

### 9.2 Actions
Choose a couple, start, skip a step, hold to speak, tap an answer, change an answer, pronounce, download the merged file, download the certificate, retry filing, open Box, mute and unmute.

### 9.3 States
| Where | Loading | Empty | Error |
|---|---|---|---|
| Lobby | couples appear without waiting for the registry | no finished weddings yet | wedding list unavailable: show the last copy with its time, or say it is unavailable |
| Ceremony | Dot's lines may arrive after the merge | no objections: go straight to Pronounced | §5.3 |
| Hold to speak | listening, then working it out | nothing heard: try again or tap | microphone refused or service down: tap |
| Filed | "filing", up to 60 s if the registry was asleep | none | not on file yet, with retry. Over the limit: already on file, or not filed today |
| Drive-thru | checking the text | both boxes needed | too long, identical, or not the same document, each with its reason |
| Owner page | loading | nobody is waiting | Box down: choices are kept, with retry |

### 9.4 Notices
- **Recording notice:** wherever hold-to-speak appears (lobby ceremony, drive-thru ceremony, owner page), visible beside the control before the first press and for as long as the control is shown: "Your recording goes to Deepgram to be turned into text. We don't keep it. You can tap instead."
- **Drive-thru notice,** beside the submit action: "Your text goes to Google's Gemini on its free tier, and Google may use it to improve its products. Parts of it can also go to Deepgram, the voice service. We don't keep any of it ourselves. Please don't paste anything private."
- **Recorded label** on lobby lines, and **"These files and people are made up"** wherever the couples appear.

### 9.5 Needs
- **Accounts:** none on the public site. Fly's sign-in is the only one for the owner page.
- **Screens:** works from a 360 px phone to a desktop. Hold-to-speak works by touch, mouse and keyboard.
- **Sound:** starts only after the visitor's first action, with mute always available.
- **Reduced motion** is respected, and captions do not depend on sound.

## 10. Privacy and safety

- Keys for Gemini and Deepgram, and the Box sign-in, live only in Fly's connectors. The repo holds names of settings, never values.
- Box is a dedicated account with demo files only, because the connector reads and writes the whole account.
- Drive-thru text, recordings and transcripts are never written to disk or logged, and never leave the chapel except to Gemini and Deepgram. Error logs carry an error code and a request ID only.
- No public call speaks text a visitor supplies directly. Dot's voice is made only for lines the server produced and checked.
- All text is shown as plain text, never as HTML.

## 11. Connector proof (first task on real Sprites)

Each item is recorded as pass or fail, with its output, in `docs/gates/connector-proof.md`. Items 1 to 6 must pass before anything that depends on them is built.

| # | Check | If it fails |
|---|---|---|
| 1 | Gemini answers through the connector on both Sprites, and which path works: `generateContent` or `interactions` | stop; stock lines only, user decides |
| 2 | Deepgram speaks and transcribes through the connector on both Sprites | captions and tapping |
| 3 | Box lists, downloads, creates a folder and uploads from `registry`; `chapel` is refused | stop |
| 4 | `chapel` calls `clerk`, and a file lands in Box, from a cold stop. Time it. | stop |
| 5 | `chapel` cannot reach the owner page or any connector it lacks | stop |
| 6 | The user signs in to the registry's private URL in a browser; a signed-out browser is turned away | stop, user decides (§7.6) |
| 7 | One view-only link on `Just Merged` opens the files in its subfolders while signed out | link per folder, or per file |
| 8 | Box keeps the modified date we set on upload | store which file is newer in the booking |
| 9 | Which request header carries a visitor's address | "everyone" limits only |

## 12. Tests

- **Merge:** a table of every rule in §4, including the traps ("Dana drives Marcus"; `$1.50` and `$150`; same spot with few shared words; line-end full stop and comma). **20,000 seeded random couples: every line accounted for, and every tampered copy caught.**
- **Identical output:** build all lobby results in two separate processes and compare hashes. Repeat between the two live Sprites after deploy.
- **Merge stays free of AI:** a test fails if `packages/merge` imports anything outside its own list.
- **Clerk:** refuses unknown IDs, unknown choices, missing or extra answers, extra fields and waiting couples.
- **Limits:** survive a restart, and reset at midnight Pacific.
- **Resilience:** a full wedding completes with Gemini, Deepgram, Box and the registry each switched off in turn.
- **Daily run:** running it twice files nothing twice, and a stop between the two uploads recovers.
- **Live:** the money shot on the deployed page by tap and by voice, `chapel` refused by the owner service, and the Jan 1 scheduled run (§8).

## 13. Subsystems, order and cut gate

Each row is its own plan. The first seven are the core.

| Order | Plan | Needs |
|---|---|---|
| 1 | `scaffold-proof`: repo setup, connector proof | the user's three connectors |
| 1, alongside | `merge`: §4 and the couples' text | nothing |
| 1, alongside | `shared`: limits, hearing answers, the ceremony, Dot's lines and their check | merge |
| 2 | `registry`: Box, clerk, filing; then the daily run and owner API | proof, merge |
| 2 | `chapel`: lobby API, hearing, limits, rehearsal | proof, merge |
| 2 | `frontend-data`: types, clients, hooks, ceremony state, sound | the API shapes above |
| 3 | `release`: deploy, seed Box, rehearsal, cost check, live checks, README, submission | the above, plus `frontend-ui` from Step 1.5 |
| 4 | `drive-thru` | core live |
| 5 | `wedding-column` | core live |

| When (WAT) | What |
|---|---|
| Wed, Dec 30 | plans, Step 1.5, connector proof, merge |
| **Thu, Dec 31, 18:00** | **Cut gate: if the lobby wedding isn't live and filing to Box, the drive-thru and the wedding column are both cut** |
| Thu, Dec 31, evening | the owner settles the gift swap couple; the automation is live |
| **Fri, Jan 1, before 16:00** | **the short demo is recorded and the post tagging @flydotio is drafted** |
| Fri, Jan 1, 17:00 | the scheduled run marries the brunch couple |
| Fri, Jan 1, 17:00 to 22:00 | only: check the evidence, make the repo public, post, submit |
| Sat, Jan 2, 08:59 | deadline |

**The entry form needs** a public GitHub repo, a public demo URL, and a post tagging @flydotio with a short demo. The README and the rest of the form text are also finished before 16:00 on Jan 1. Making the repo public and publishing the post are two separate steps, and each waits for the user's explicit yes.

If the Jan 1 run fails, fix what can be fixed and submit by 22:00 anyway, without claiming the run worked.

Never cut: the merge and its recount, speak-now with tapping, and filing into Box. Pinecone is not planned. It needs the core deployed and the user's approval.

## 14. Decisions that differ from the brief or kickoff

| Topic | Decision |
|---|---|
| Gemini wave-offs | None. The kickoff allowed them with a guard; the user removed them. |
| Silent merging | The brief matched words in any order. Now the order must match, and only "a", "an" and "the" are ignored. |
| Same-spot conflicts | Added: two lines in one spot that both hold a number raise an objection. |
| Settling waiting couples | Private owner page. The brief gave no method. |
| Lobby lines | Written and recorded by the agent on the Sprite, not typed in. |
| What visitors file | Merged document and certificate. The brief filed the certificate only. |
| Real document | None was clearly safe to publish, so all couples are fictional. |
| Submission time | After the Jan 1 scheduled run. The runsheet had Dec 31. |

## 15. Known limits, stated in the README

1. With only two versions, code can't tell a deleted line from a new one. A line removed on purpose comes back, and the certificate shows which file it came from.
2. Two conflicting lines that share few words, and don't both hold a number in the same spot, are both kept without a question.
3. The strict rules sometimes ask about lines that mean the same, such as `1,200` and `1200`.

## 16. Out of scope

More than two files per wedding; spreadsheets, slides, PDFs and rich formatting; deleting, moving, renaming or re-sharing files in Box; connecting a visitor's own Box; live conversation, singing, generated images or music; visitor accounts, WorkOS, GitHub, email; any sweater generator.
