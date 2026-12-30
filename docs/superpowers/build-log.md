# Build log

One row per dispatch. The orchestrator re-runs every gate itself, compares each file with the plan, checks the scope, and only then commits. Opened 2026-12-30 by the orchestrator (`claude-opus-5-6`, effort `high` user-attested).

**Boot.** Stack rows S1 to S9 pass (flyctl 0.5.44 is installed and signed in). `CLAUDECODE=1`, and none of the settings that defeat routing is set. The manifest matches the plans: 48 tasks, no missing provider, no undeclared file.

**Routing.** Tiers and floors come from the tollgate report. The executor variants are installed in `.claude/agents/`, but a session only loads agent types when it starts, so this session dispatches `general-purpose` with a per-spawn `model` and `effort` instead. Executors are told not to spawn agents.

| Task | Tier | Requested | Resolved | Effort (authored, sent) | Result | Commit |
|---|---|---|---|---|---|---|
| scaffold-proof:1 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan | 684b324 |
| merge:1 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan | c411a62 |
| shared:1 | top | opus | claude-opus-5-6 | medium, medium | first try, matches the plan | dc0e74a |
| scaffold-proof:3 | top | opus | claude-opus-5-6 | medium, medium | first try, matches the plan | 1cecbc9 |
| scaffold-proof:2 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan (note 1) | a234ee9 |
| frontend-ui:1 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan and the reference | c30493e |
| merge:3 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan (note 2) | 6657c54 |
| shared:2 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan | 5e33b50 |
| merge:2 | standard | sonnet | claude-sonnet-5-6 | high, high | first try, matches the plan | afa28c9 |
| scaffold-proof:4 | top | opus | claude-opus-5-6 | high, high | first try, matches the plan (note 3) | 1253fef |
| merge:4 | standard | sonnet | claude-sonnet-5-6 | high, high | first try, matches the plan | a36a390 |
| shared:3 | standard | sonnet | claude-sonnet-5-6 | high, high | first try, matches the plan | 608ba80 |
| merge:5 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan | 04e393e |
| shared:4 | top | opus | claude-opus-5-6 | high, high | first try, matches the plan | 8d75fee |
| registry:1 | top | opus | claude-opus-5-6 | high, high | first try, matches the plan | c837cac |
| frontend-data:1 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan | b40a4d4 |
| chapel:1 | top | opus | claude-opus-5-6 | high, high | first try, matches the plan (note 4) | e013a15 |
| registry:2 | top | opus | claude-opus-5-6 | high, high | first try, matches the plan (note 5) | 3eda713 |
| chapel:2 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan | 6f9b80a |
| frontend-data:2 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan | f24d23b |
| frontend-data:3 | fast | haiku | claude-haiku-5-5 | low, low | first try, matches the plan | 7f66291 |
| release:1 | top | opus | claude-opus-5-6 | medium, medium | first try, matches the plan | 0c2f1b7 |
| frontend-ui:2 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan and the reference | ea40b1c |
| release:2 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan | 21f6c11 |
| frontend-ui:3 | standard | sonnet | claude-sonnet-5-6 | medium, high | first try, matches the plan and the reference | cc037cf |
| release:3 | top | opus | claude-opus-5-6 | high, high | first try, matches the plan (notes 6 to 8) | dcf34da |
| frontend-ui:4 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan and the reference | bb8abba |
| release:8 | standard | sonnet | claude-sonnet-5-6 | medium, high | second run, after the plan was corrected (note 9) | bf4ba8f |
| scaffold-proof:7 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan (note 10) | adbb7e6 |
| frontend-ui:8 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan (notes 12 and 13) | 112d107 |
| frontend-ui:5 | top | opus | claude-opus-5-6 | medium, medium | second run: the first stopped, correctly, on a layout fault (note 12) | 116d976 |
| scaffold-proof:5 | human gate | - | - | - | passed: gates P1 to P6 in the gate ledger | none, no files |
| scaffold-proof:6 | human gate | - | - | - | passed: gates P7 to P9; `npm run proof -- check` run again by the orchestrator | f094527 |
| release:4 | human gate | - | - | - | passed: gate C1, LIVE CHECK: PASS (note 14) | be3ec69 |
| release:6 | human gate | - | - | - | passed: gate C3, before the cut gate, so the drive-thru and the wedding column go ahead | 165b569 |
| wedding-column:1 | top | opus | claude-opus-5-6 | medium, medium | first try, matches the plan (note 15) | 6ddab29 |
| drive-thru:1 | top | opus | claude-opus-5-6 | high, high | first try, matches the plan (note 16) | dd18968 |
| drive-thru:3 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan | 0cd7dcc |
| drive-thru:2 | top | opus | claude-opus-5-6 | medium, medium | first try, matches the plan | e63a65b |
| drive-thru:5 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan | abbf81e |
| frontend-ui:6 | standard | sonnet | claude-sonnet-5-6 | low, high | first try, matches the plan and the reference | 56eb628 |
| wedding-column:2 | human gate | - | - | - | passed: gate C6, LIVE CHECK: PASS | a65d358 |
| frontend-ui:9 | standard | sonnet | claude-sonnet-5-6 | high | done | 2b8f196 |
| frontend-ui:7 | top | opus | claude-opus-5-6 | medium | second run, after the plan was corrected (note 18) | 9839b2c |
| drive-thru:4 | human gate | - | - | - | passed: gate C5, LIVE CHECK: PASS | 9e8f53c |

## Notes

1. A Box reply that succeeds but isn't JSON throws a plain `SyntaxError`, not a `ServiceError`. Left as planned: Box replies never carry a visitor's words.
2. `readDocx` limits a file's packed size, not its unpacked size. Left as planned: it only reads files from the Box demo account. Visitors paste text and can't upload a file.
3. If proof check 4 fails, up to 200 characters of raw output go into `docs/gates/connector-proof.md`. Read the report before committing it. If a `flyctl` command fails partway, the run stops without writing a report, so keep the console output.
4. Vitest fails with "failed to find the runner" when the shell's folder starts with a lowercase `c:`. Change to the same folder with an uppercase `C:` and run it again.
5. If Gemini or Deepgram is down when the daily run prepares a waiting couple, its stock or silent lines are saved and never retried. Before the owner settles the gift swap couple (gate C4), check that Dot speaks. If she doesn't, delete that couple's folder in the registry's scripts folder and run the daily job again, but never between 09:00 and 17:00 WAT on January 1.
6. Two rows of `npm run live` can pass without proving anything: "chapel can't reach the owner page" and "chapel has no Box connector" also pass if the `flyctl` command itself fails. On the first real run (gate C1), check that `flyctl` printed no errors before trusting them.
7. `npm run job -- rehearse` doesn't check whether the rehearsal on the Sprite succeeded. If it crashes after an earlier good one, the old recordings are copied back and the command still exits 0. Read the output and look for `fallbacks: 0` at the end.
8. The first rehearsal must include `potluck`, because the copy back looks for its script. Running it with no couple named covers all of them.
9. The first README claimed more than the code does in five places. The architect corrected the plan (b95b4a7), and the README was built again from it.
10. The pages promise that recordings aren't kept, but Deepgram may store a request for training unless it says `mip_opt_out=true`. A new task, `scaffold-proof:7`, adds that to every request. Deepgram's documentation says opting out can affect the price, and gives no figure on the pages read. Visitors can send at most 400 clips of 6 seconds a day.
11. Before `drive-thru:4` runs, check the README line it adds, "Nothing you paste is kept or filed." The app keeps nothing, but the drive-thru notice says Google may use pasted text to improve its products.
12. The first page pictures showed that hold-to-speak and its notice ended below a 1440 by 900 window, which the design reference rules out. The architect added `frontend-ui:8` (761552c), and `npm run fits` and `npm run shots` now measure where things end.
13. Never run `npm run fits` or `npm run shots` beside the test suite. The suite deletes and rebuilds `dist/`, which the pretend chapel serves, so pages fail to load.
14. The cabin couple was recorded again after the live check ran. Before the commit, the orchestrator compared all 26 lines and recordings on the public site with the files in `rehearsal/`: every one is identical, and every line passes `checkLine`. Nothing was filed.
15. Writing an announcement can delay other weddings by about 35 seconds when Gemini is down, but it can't stop or change one: it starts only after both documents are in Box and the couple is saved as filed. Keep registry deploys well clear of 08:00 Pacific (17:00 WAT), because a deploy restarts it.
16. Some of a visitor's pasted text also reaches Deepgram: Dot's spoken lines can quote it, and the words that differ are sent as hints. The planned notice named only Google's Gemini, so the architect was asked to correct it before the drive-thru page is built.
17. The architect corrected the notice from note 16 in a new task, `drive-thru:5` (361e21c), along with the README lines from note 11. The page now also stops an over-long paste itself, because the server only says "unavailable" above 100,000 bytes.
18. The first run of `frontend-ui:7` stopped on `drive-thru-objection-mobile.png`: the hold-to-speak row, which sticks to the bottom of a phone screen, was drawn over "Keep both". The page is right, because a visitor who scrolls sees and can tap the button, so the architect changed only where the page sits when the picture is taken (8149e79). On small phones "Keep both" is still out of sight until the visitor scrolls.
