# Connector proof

Last run 2026-12-30T12:36:13.941Z with `npm run proof`. Checks 6 and 7 are done by hand in a browser.

| # | Check | Result | What happened |
|---|---|---|---|
| 1 | Gemini answers through the connector on both Sprites | PASS | chapel: works with generateContent; registry: works with generateContent |
| 2 | Deepgram speaks and transcribes through the connector on both Sprites | PASS | chapel: heard "keep both of them please"; registry: heard "keep both of them please" |
| 3 | Box lists, downloads, makes a folder and uploads from registry, and refuses chapel | PASS | registry: all four worked; chapel: refused |
| 4 | chapel calls clerk, and a file lands in Box, from a cold stop | PASS | filed in 6.7 s, waking included |
| 5 | chapel can't reach the owner page | PASS | the page is up, and chapel was refused |
| 6 | By hand: the owner page opens after signing in to Fly, and turns away a signed-out browser | PASS | signed in, the page opened with a matching host; a private window got the Fly sign-in page |
| 7 | By hand: one view-only link opens the files in subfolders while signed out | PASS | one link opens files in subfolders, checked in a signed-out browser: no edit or download button |
| 8 | Box keeps the modified date we set | PASS | the date came back unchanged |
| 9 | Which request header carries a visitor's address | PASS | can't be forged: fly-client-ip |
