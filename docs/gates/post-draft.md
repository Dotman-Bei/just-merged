# Post

Published by the user on December 31, 2026, from @Heisbei02, with the demo video attached: https://x.com/Heisbei02/status/2138415042353643705

This long version replaced the short draft before it was posted.

## X

Potluck FINAL.docx says dinner's at 6:00. Potluck FINAL (1).docx says 7:30, and only the older one mentions the nut allergy.

So I built them a wedding chapel. It's called Just Merged, it runs on @flydotio Sprites, and a reverend named Dot Docx does the ceremony. With an organ.

Put two versions of a Word file in a Box folder and the agent joins every line that agrees, then stops at the ones that don't. Tap your answer, or hold the button and say "seven thirty" out loud. "Both" works too, which is how you end up with two hams.

No AI touches the merge. It's plain TypeScript, and a second piece of code checks the result against both originals: every line has to appear on the wedding certificate exactly once. Off by one? No wedding. One of my tests marries 20,000 random couples, tampers with the results, and makes sure the recount catches every fake.

There are two Sprites. The public one runs the ceremony and can't reach @Box at all. The private one holds the Box connector and accepts only a couple's ID and your answers. It downloads the originals itself, repeats the entire merge, and the two sides compare SHA-256 hashes. One byte of difference and you don't get a stamp.

Gemini (@googleaidevs) writes Dot's jokes. That's its whole job, and code throws out any number that isn't in the files or counted from them. @DeepgramAI gives her a voice and ears. If your answer fits both lines or neither, she won't guess; you try again.

It also works without me. At 8:00 am Pacific every day, an automation marries whatever's booked in Box, as long as nothing conflicts. On the first scheduled run, December 30, Box answered with a 500 error three times. The automation kept retrying and its last attempt got through: one holiday shopping list, married with nobody at the keyboard. The gift swap rules had to wait, because one file said $20 and the other said $35, and that isn't the agent's call.

It still has gaps. Code can't tell a line you deleted from a line somebody added, so deleted lines come back. And it turns away Word files with tables or tracked changes.

Go marry something (keep private text out of the drive-thru, it goes to Gemini and Deepgram): https://chapel-caf67.sprites.app

Code: https://github.com/Dotman-Bei/just-merged

Built for Fly.io's 12 Days of Hack-mas. Two versions walk in. One walks out.
