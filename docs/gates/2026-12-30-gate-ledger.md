# Gate ledger: Just Merged, Hack-mas 2026

Every step that needs the user: who does it, with which tools, and what happened. One file for the whole campaign. Opened 2026-12-30 by the gate concierge (`claude-opus-5-6`, effort `high`), preflight pass.

**Rules.** A gate runs only after the user names it. A yes covers that gate and no other. No password, key or account name is written here, because this repo becomes public.

**Tiers.** A: the agent can run all of it. B: the agent runs it, except for one step only the user can do. C: the user does it, and the agent prepares.

**Tools granted.** Chrome (claude-in-chrome). The user signs in and types every password and key. No inbox and no wallet. The agent also uses this computer's shell, `gh` and, once installed, `flyctl`.

## Checked on 2026-12-30, before any gate ran

All of it was read-only, except for one temporary variable that was removed again.

| What | Result | Evidence |
|---|---|---|
| Chrome answers in this session (tollgate row 5) | PASS | opened the Fly dashboard, already signed in |
| Inbox, wallet (rows 7, 8) | N-A | not granted, and no gate needs them |
| Settings survive between sessions (row 15) | PASS | wrote, read and deleted `TOLLGATE_PROBE` |
| Fly account, card, spend alert (row C1) | PASS | Free Plan in good standing, a card on file, alert at $5, $0.00 so far |
| Connectors (row C3) | PASS | Box, Deepgram and Google Gemini are connected; each says "No sprites with access" |
| Sprites 2 | PASS | organization Settings: "Sprites 2 is on", and new Sprites use Sprites 2 |
| Existing Sprites | none | the dashboard offers "Create your first Sprite" |
| flyctl (row S5) | **missing** | neither `flyctl` nor the old `sprite` command is installed |
| GitHub | PASS | `gh` is signed in as the repo's owner; the repo is private |

No API key has to be stored on this computer. All three live in Fly's connectors.

## Preflight gates

| # | Gate | Tier | Tools | What the user does | Risk | Can run | Status |
|---|---|---|---|---|---|---|---|
| P1 | Install flyctl (`scaffold-proof:5` step 1) | A | PowerShell: `iwr https://fly.io/install.ps1 -useb \| iex` | nothing | Low. The script was read first: it downloads flyctl 0.5.44 from Fly's GitHub releases (`flyctl_0.5.44_Windows_x86_64.zip`, 55 MB), unpacks it into `.fly\bin` in the user's home folder and adds that folder to the user's PATH. No admin rights | n/a | **done** 12-30: `flyctl version` says 0.5.44, and it is on the user's PATH |
| P2 | Sign flyctl in (`scaffold-proof:5` step 1) | B | `flyctl auth login`, then `flyctl auth whoami` | signs in on the page that opens in the browser | Low. Leaves a sign-in token in `.fly` in the home folder, outside the repo | n/a | **done** 12-30: the user approved it in the browser, and `flyctl auth whoami` shows the user's own account |
| P3 | Set the organization (`scaffold-proof:5` step 2) | A | `flyctl orgs list`, then a line in `.env` | nothing | None. See note 1 | n/a | **done** 12-30: `.env` is written with the dashboard's short name, and git ignores it |
| P4 | Check that Sprites 2 is on (`scaffold-proof:5` step 3) | A | Chrome, looking only | nothing | None | n/a | **done** 12-30: it was already on, nothing was changed |
| P5 | Create the two Sprites (`scaffold-proof:5` step 4) | A | `npm run sprites` | nothing | Starts using the $5 monthly allowance. Limits of $3 and $1 are set on creation | n/a | **done** 12-30: both Sprites exist and are private, with their labels, limits of $3 and $1, Node 26.10.0 and the one grant |
| P6 | Give the Sprites their connectors (`scaffold-proof:5` steps 5 and 6) | B | Chrome on each connector's page, then `npm run sprites` | reviews each page and presses **Save**, three times | Medium: this decides who can reach Box. One label each: Box `registry`, Gemini `just-merged`, Deepgram `just-merged`. **Allow all sprites** off on all three | n/a | **done** 12-30: the user saved all three. Looked up from inside: `registry` has all three connectors; `chapel` has Gemini and Deepgram and is refused Box |
| P7 | Connector proof, the automatic checks (`scaffold-proof:6` step 1) | A | `npm run proof`, then `.env` | nothing | Low. Makes the chapel's test page public and leaves a small test folder in the Box demo account | n/a | **done** 12-30: automatic checks 1 to 5, 8 and 9 pass |
| P8 | Proof check 6: the owner page asks for a sign-in (`scaffold-proof:6` step 2) | B | Chrome for the signed-in half | opens the same address in a private window | None | n/a | **done** 12-30: check 6 passes |
| P9 | Proof check 7: the view-only Box link (`scaffold-proof:6` step 3) | B | Chrome to read the settings, then `.env` | signs in to Box, turns on the link and sets it to view only, then opens it in a private window | Medium: everything in the `Just Merged` folder becomes readable by anyone with the link. Demo files only | n/a | **done** 12-30: check 7 passes. `npm run proof -- check` says CONNECTOR PROOF: PASS |

If proof check 1, 3, 4, 5 or 6 fails, everything stops and the user decides. The same goes for check 2, which has a fallback: captions and tapping.

## Closing gates

Times are WAT.

| # | Gate | Tier | Tools | What the user does | Risk | When | Status |
|---|---|---|---|---|---|---|---|
| C1 | First deploy, fill Box, record Dot's lines (`release:4`) | B | `npm run deploy`, `npm run job -- seed`, `npm run job -- rehearse`, `npm run live` | reads every line and listens to a few | Low. The chapel becomes public | n/a | **done** 12-30: LIVE CHECK: PASS; committed by the build session (be3ec69) |
| C2 | Measure the cost (`release:5`) | A | Chrome (Usage page), `flyctl` | nothing | None. The two limits stay at $4 or less in total | 3 hours or more after C1 | **done 12-30**: chapel $0.03, registry $0.02; the limits stay |
| C3 | Put the finished pages live (`release:6`) | B | `npm run deploy`, `npm run live` | tries it on a phone and a computer, with the microphone | Low | **by Thu Dec 31, 18:00** (cut gate) | **done 12-30**: LIVE CHECK: PASS, and the user's hands-on test passed on a phone and a computer, voice included. Follow-up for the architect: on a small phone screen the speak button starts below the visible part |
| C4 | Settle the gift swap couple (`release:7`) | B | Chrome, `npm run live -- settled` | signs in on the owner page, answers and pronounces | Low | Dec 31, after the 17:00 run | **done 12-30**: LIVE CHECK: PASS, No. 0008. The guide session did the clicking, at the user's request. Whether Dot was heard was not checked. See `owner-settled.md` |
| C5 | Drive-thru live (`drive-thru:4`), if not cut | B | `npm run deploy`, `npm run live` | tries it by voice | Low | before Jan 1, 16:00; from 09:00 that day the chapel only | **done 12-30**: the user's test passed, and LIVE CHECK: PASS |
| C6 | Wedding column live (`wedding-column:2`), if not cut | A | `npm run deploy`, `npm run live` | nothing | Low, but it redeploys the registry | before Jan 1, 09:00 | **done 12-30**: LIVE CHECK: PASS. No notice has been written live yet; look for the first one at C4 |
| C7 | Demo and post draft (`release:9`) | B | the demo-studio seat records; the agent drafts | approves the video, the post and the form text | None. Nothing is published | before Jan 1, 16:00 | **done 12-30**: the user approved `just-merged-demo-v2.mp4`, the X post, README and the form text |
| C8 | Check the scheduled run (`release:10`) | A | Chrome, `npm run live -- scheduled` | nothing | None. Never start this run by hand | Jan 1, from 17:10 | **done 12-30, one day changed**: today's 17:00 run is the proof instead of January 1. See `scheduled-run.md` |
| C9 | Make the repo public (`release:11`) | A, with its own yes | secret scan, `git push`, `gh repo edit` | answers the question in the plan | **Can't be fully undone.** The code, `docs/` and the history become visible | Jan 1, after C8 | **done 12-30**: the repo is public |
| C10 | Publish the post (`release:12`) | B, with its own yes | Chrome, or the user posts by hand | signs in to the network and says yes to the final text | **Public**, from the user's own account | after C9 | **done 12-31**: https://x.com/Heisbei02/status/2138415042353643705 |
| C11 | Fill in the form (`release:13` step 2) | B | Chrome | types their own name and email address | None until it is submitted | after C10 | **done 12-31** |
| C12 | Submit the form (`release:13` step 2) | C | none | presses **Submit** | Final | Jan 1, before 22:00. Deadline Jan 2, 08:59 | **done 12-31**: the form says "Your response has been recorded." |

## Notes

1. **`.env` waits for `scaffold-proof:1`.** That task creates `.env.example`, which `.env` is copied from, and the `.gitignore` that keeps `.env` out of git. Until then git would offer to commit the file. The organization's name is looked up now and the file is written once that task is in. **Put the dashboard's short name in `FLY_ORG`, not the `personal` that `flyctl orgs list` shows.** It is the one in the dashboard's address and in its `fly sprites create -o` command. flyctl accepts both, but `scripts/fly.ts` also builds the clerk's web address from it, and Fly's pattern for that is `SERVICE--SPRITE--default--ORG.sprites.app`. With `personal`, the live check "A stranger can't call the clerk" would most likely ask an address that doesn't exist, and fail.
2. **Restart VS Code after P1.** Programs that are already open keep the old PATH, and so do their terminals. The deploy scripts start `flyctl` by name, so the session that runs them must start after the restart.
3. **The post goes on X** (the user, 12-30). This is a plan, not a yes to publish: C10 still asks. Before then, check that Chrome is signed in to the right X account.
4. **Before C9:** the runsheet names the Fly organization, which contains the user's name. The user already decided on 12-30 that the email address in the commit history stays.

## Log

| When (WAT) | Gate | What happened |
|---|---|---|
| 2026-12-30 11:55 | P4 | Looked at the organization's Settings in Chrome. Sprites 2 was already on. Nothing was clicked except navigation |
| 2026-12-30 12:00 | P1 | The user said yes to P1, P2 and the name lookup in P3. Ran Fly's install script. flyctl 0.5.44 is in `.fly\bin` in the home folder |
| 2026-12-30 12:08 | P2 | Started `flyctl auth login`; the user approved it in Chrome. It takes two buttons: **Continue as**, then **Send to terminal** |
| 2026-12-30 12:10 | P3 | Looked up the name with `flyctl orgs list` and tried both names with `flyctl sprites list`, which changes nothing. `.env` was not written |
| 2026-12-30 13:15 | P3 | The user named P3, P5, P6 and P7. Wrote `.env` from `.env.example` |
| 2026-12-30 13:16 | P5 | Ran `npm run sprites`, exit 0. Its three "not found" errors are the script looking before it creates. Limits, labels and the grant were then read back from Fly |
| 2026-12-30 13:20 | P6 | The agent filled in one label a page, and the user pressed **Save** on each. A second `npm run sprites` ended with the expected grant line |
| 2026-12-30 13:22 | P7 | Ran `npm run proof`. A wedding call from a cold stop took 6.7 s. Put `BOX_ROOT_ID` and `VISITOR_HEADER=fly-client-ip` in `.env`; two outside services agreed that the address it shows is this computer's, and a forged value was ignored. `GEMINI_API` stays `generateContent`. The chapel's address is now public and shows a test page until the first deploy |
| 2026-12-30 13:30 | P9 | The user created the link: people with the link, can view only, no expiry or password, downloads off. The agent read the settings in Chrome and put both Box links in `.env` |
| 2026-12-30 13:35 | P8 | Signed in, Chrome showed the owner page with a matching host. The user's Incognito window got Fly's sign-in page |
| 2026-12-30 13:35 | P9 | The user's screenshot looked like a signed-in Box window, so the agent opened the link in a fresh Playwright browser with no sign-ins. The file opened, with no edit or download button |
| 2026-12-30 13:40 | P8, P9 | The user said to mark both as passed and commit the report |
| 2026-12-30 13:39 | C1 | The user said yes to the deploy, the seeding and the rehearsal. `npm run deploy` exited 0; the daily run is scheduled for 08:00 Pacific. `npm run job -- seed` added 26 files. `npm run job -- rehearse` ended with `fallbacks: 0` on the first try: 26 recordings, no stock line |
| 2026-12-30 13:43 | C1 | `npm run live`: LIVE CHECK: PASS, and wedding No. 0001 was filed in 5.7 s. Build note 6: `flyctl` printed no errors. Both weak rows were also tested separately: on `chapel`, a call to the owner page was cut off while the clerk answered 200, and Box was refused for a missing label. Build note 7: the lines on the live page match the copies in `rehearsal/`. That folder and `live-check.md` are left for the build session to commit |
| 2026-12-30 13:48 | C1 | One new take of cabin / reply-1-both, at the user's request. No other line or recording changed |
| 2026-12-30 13:57 | C3 | The user named C3. `npm run deploy` exited 0 and served the same page files as before: the finished pages had been live since C1 |
| 2026-12-30 14:12 | C3 | The user reported that all four hands-on steps passed on a phone and a computer. `npm run live`: LIVE CHECK: PASS, wedding No. 0003, and `flyctl` printed no errors |
| 2026-12-30 14:15 | C3 | The Sprites' own counters show less: today they hold no spoken answer at all, and one filed wedding (No. 0002, 14:10) besides the two from the live checks. Tapping, finishing and filing are shown to work; speaking on the live page is not |
| 2026-12-30 14:22 | C3 | The user could not see the speak button at first. In a test browser it is fully visible at computer sizes, 60% visible at 390x844, and out of sight until you scroll at 390x660. The user then reported that the live page heard "seven thirty" on both a phone and a computer. The chapel counted 3 spoken answers: 2 from the user and 1 from the concierge's test with a simulated microphone. The counter does not show which device sent each one. C3 is done; `live-check.md` is left for the build session to commit |
| 2026-12-30 14:49 | C6 | The user named C6. The wedding column line was added to `README.md`, and `npm run deploy` (built from `24b6fa9`) exited 0 on both Sprites. `npm run live`: LIVE CHECK: PASS, 12 rows, wedding No. 0005 in 6.1 s, and `flyctl` printed no errors. The column's code is on the registry, but only booked couples get a notice, so none has been written live yet. The first is due when the owner settles the gift swap couple (C4). The daily run is still set for 17:00 WAT. The same deploy put the drive-thru's server side on the public chapel, with no page for it yet and without the later notice fix `abbf81e`; that goes out with C5. `README.md` and `live-check.md` are left for the build session to commit |
| 2026-12-30 15:16 | C5 | The user named C5. The two `README.md` edits were made as planned, and `npm run deploy` (built from `85a1eba`) exited 0 on both Sprites. The live page shows the corrected privacy notice beside the button on a computer and just below it on a phone |
| 2026-12-30 15:27 | C5 | The user reported that the test passed. Between the deploy and that report the chapel counted 1 drive-thru wedding and 3 spoken answers, so a second device in the drive-thru is not shown. `npm run live`: LIVE CHECK: PASS, 12 rows, wedding No. 0006 in 5.8 s, and `flyctl` printed no errors |
| 2026-12-30 15:28 | C5 | The concierge's own drive-thru wedding on the live page, at 390x660 with a simulated microphone: Dot's 7 lines were all written live and voiced, 14.0 s after the button was pressed (she uses standard lines until then); "seven thirty" was heard and kept; the merged file and certificate were right. The speak button was fully in view, which closes the C3 follow-up. A search of the chapel's data folder found none of the pasted text. `README.md` and `live-check.md` are left for the build session to commit |
| 2026-12-30 15:46 | plan | The user decided to submit today; today's 17:00 run replaces the January 1 check (C8). In Box, the gift swap folder was renamed from 2026-12-31 to 2026-12-30, and `2026-12-30 Holiday shopping list` was created with two files that have no conflict. Chrome's upload did not go through, so the files were added through the registry's own Box connector. The seed job was not run, and nobody starts the daily run by hand |
| 2026-12-30 15:47 | C9 | Early checks: no secrets in any commit and `.env` was never committed. `docs/design/ref` is deleted from the tree; its images stay in the history (421becc). README, the form text and the post draft are ready except for the run and the post's address |
| 2026-12-30 16:39 | C2 | `flyctl sprites spend-limit`: chapel $0.03 of $3 and registry $0.02 of $1 this month. The dashboard's Usage page leaves the current day out. The limits stay as they are. See `cost-check.md` |
| 2026-12-30 17:05 | C8 | The schedule started the daily run at 17:00:00 and it exited 0 at 17:01:40. Box answered 500 three times first, and the automation's own retries got through on the last try. Holiday shopping list: married, No. 0007, both documents in Box and one opened signed out. Secret gift swap rules: waiting, 1 objection, all 7 of Dot's lines voiced but all stock. README and the form text describe this run |
| 2026-12-30 17:09 | C4 | Pages on Fly load very slowly from the user's connection. The chapel answers in under 1 ms inside, another Sprite gets its 297 kB script from the public address in 0.05 s, and Fly's status page shows no problem, so the slow part is the route from here to Fly |
| 2026-12-30 20:12 | C4 | The guide session settled Secret gift swap rules on the owner page in the user's signed-in Chrome, at the user's request. Its pick was $20. Nobody checked whether Dot was heard on the owner page |
| 2026-12-30 20:20 | C4 | Checked by the concierge. `npm run live -- settled`: LIVE CHECK: PASS on the second try; the first could not connect to Fly in 10 seconds. No. 0008, filed 11:12 AM Pacific, both documents in Box; the merged file has 6 lines, with $20 and without $35. The public Registry page shows the couple, its notice (this one written by Gemini) and nobody waiting. Visitors can't settle a couple: that page has no buttons, the chapel has no route for it, and the owner page sends a signed-out visitor to Fly's sign-in. Pages still load at 3 to 6 KB/s here, so the page was rendered with the live data and a local copy of its script with the same checksum |
| 2026-12-30 20:32 | C7 | The concierge recorded the demo on the live chapel in a test browser: 58.9 seconds with sound, kept on this computer only. The wedding in it is real: No. 0009, both documents filed in Box, and "seven thirty" was heard by Deepgram. The spoken answer is the simulated voice from C3, not a person. Page files and Dot's recordings were served from local copies with the same checksums, because the route to Fly is slow. Waiting time is cut, objections 2 and 3 run at double speed without sound, the organ tune was added under the silent parts, and the owner's name is blurred in the Box shot. The plan's text check says PASS. C7 waits for the user to approve the video, the post, README and the form text |
| 2026-12-30 23:47 | C7 | The demo was redone in the demo studio (16f2804) and the user approved it: `just-merged-demo-v2.mp4`, 57.3 seconds, 1080p, on this computer only. It replaces the 20:32 video, which is not used. The registry's records show its wedding, No. 0010, filed 2:08 PM Pacific. The user also approved the X post, README and the form text as they are |
| 2026-12-30 23:47 | C9 | Secret scan rerun on every commit, `demo/` included: no keys, tokens or private keys, and `.env` was never committed. Waiting for the user's yes before the repo becomes public |
| 2026-12-30 23:58 | C9 | The user said yes, after two folders were taken out: `docs/guide` and `docs/idea-forge` were copied to a private folder on this computer, compared, removed and pushed (cde9f51). History was not rewritten, so older commits still hold them. The secret scan was rerun on all commits and found nothing. GitHub says PUBLIC, and the README and every link in it open in a signed-out browser. The post's address is still a placeholder until C10 |
| 2026-12-31 00:20 | C10 | The user asked for a longer, more technical post in place of the approved short one, had it shortened, and said yes to the final text, the video and the account @Heisbei02. The concierge typed the text into X; Chrome could not attach the video, so the user attached it and pressed Post. The published text was read back and matches, with a 57-second video and the handles of Fly.io, Box, Google AI Developers and Deepgram. X's public embed service returns the post without a sign-in |
| 2026-12-31 00:29 | C11, C12 | The concierge opened the chapel, the repo and the Box folder signed out and filled in the form from the approved text. The user typed the personal fields and pressed Submit. The confirmation page says "Your response has been recorded." The time is when it was recorded here, a little after the form was sent |
