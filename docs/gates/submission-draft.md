# Submission draft: 12 Days of Hack-mas 2026

Form: https://docs.google.com/forms/d/e/1FAIpQLSfyfa0GMCBakU0rt54H54aFKYaVroS7R0yL96fNtbItREuRxg/viewform
Submit on Wednesday, December 30, 2026, after the 17:00 WAT run. The form closes at 08:59 WAT on January 2.

The form has no field for choosing a prize. We aim for the Grand Prize, the Ugliest Sweater Award and Box, and signal Box in the connectors field and the last field.

| Field | Answer |
|---|---|
| Your name | typed in by the user on the form, not kept here because this repo becomes public |
| Email address | typed in by the user on the form |
| Fly.io account email, if different | typed in by the user, only if it differs |
| Agent name | Just Merged |
| What it does, one or two sentences | Just Merged is a 24-hour Vegas wedding chapel for your files: it finds two conflicting versions of a document in Box, marries them into one, and stops the ceremony only for the conflicts a person has to settle. Every morning, by itself, it marries the couples booked in Box that have no conflict, and every line of both files is accounted for on the certificate. |
| Which Sprites connector(s) it uses | Box, Google Gemini and Deepgram |
| Link to code | https://github.com/Dotman-Bei/just-merged |
| Link to demo | https://chapel-caf67.sprites.app |
| Link to a post that tags @flydotio | https://x.com/Heisbei02/status/2138415042353643705 |

## Anything else for the judges

> Two Sprites share the work. The public one, chapel, has Gemini and Deepgram but no Box. The private one, registry, holds Box and can only be asked to repeat a wedding: it downloads the originals, merges them again itself and files its own result. The page shows a stamp only if both Sprites got identical documents. One service grant connects them, and the owner's private page is outside that grant.
>
> The merge is plain code, so no model can lose or change a line. Gemini writes what the Reverend Dot Docx says, Deepgram gives her a voice and ears, and an automation runs the morning weddings at 08:00 Pacific.
>
> On December 30 the scheduled run married the holiday shopping list couple by itself: No. 0007, filed at 8:01 AM Pacific. It left the gift swap couple, whose files disagree on how much to spend, waiting for the owner. That couple was settled later from the owner's private page: No. 0008, filed at 11:12 AM Pacific.
>
> See what the agent filed, view only: https://app.box.com/s/c43vawntrs1qisocvedejtpaq81q1ron
>
> All the files and people in the demo are made up.

## Resolved from

| Marker | Comes from |
|---|---|
| live-url | release plan, Task 4 |
| box-folder | connector proof, check 7 (`BOX_FOLDER_LINK`) |
| scheduled-run | `docs/gates/scheduled-run.md`: the December 30 run, which replaced the planned January 1 check |
| post-url | release plan, Task 12 |

Submitted: 2026-12-31 00:29 WAT
