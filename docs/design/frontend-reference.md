# Frontend reference: Just Merged

This file decides the look. `docs/superpowers/plans/2026-12-30-frontend-ui.md` builds it. Where the two disagree on a value, the plan's CSS is right.

## Chosen

- **Yellowbird**, a hot sauce brand.
- Seesaw entry: <https://www.seesaw.website/websites/yellowbird>
- Live site: <https://www.yellowbirdfoods.com/>
- Why: fat black lettering on hot yellow, a pull-quote as big as a billboard, wavy buttons and starburst stickers. It is already as loud as a Vegas chapel, and its biggest element is somebody talking, which is what Reverend Dot Docx does.
- Screenshots: `docs/design/ref/yellowbird-desktop.png`, `docs/design/ref/yellowbird-mobile.png`

## Shortlist

| Entry | Why it lost |
|---|---|
| [Càphê Roasters](https://www.seesaw.website/websites/caphe-roasters), capheroasters.com | Good red, pink and green with wavy edges, but photographs and calm cream space carry it. We have no photographs and don't want calm. |
| [Bakers Studio](https://www.seesaw.website/websites/bakers-studio), bakers.studio | Loud only in its share image. The site itself is a quiet grey and white portfolio grid. |

Neither the chosen entry nor its archetype appears in the last three builds.

## Layout archetype

Packaging-label poster: a full-width fat wordmark over a mascot, then hot-yellow bands with 3px rules, label-shaped cards, one giant pull-quote band and one white band.

## Page anatomy

Everything sits in one full-width column with a 3px rule down each side of the window. Bands stack, each closed by a 3px rule. There is no sidebar and no centred page container; only forms, certificates and lists have a maximum width.

**Lobby, top to bottom**

1. Black strip with one line of small capitals: the sign.
2. Navigation bar, 76px.
3. Hero: Dot in the middle with a starburst behind her, one file on each side, and the wordmark "Just Merged" across the full width, overlapping her bow tie. Two stacked lines on a phone.
4. Statement in large grotesque, centred, with a sticker hanging off the right.
5. "Pick a couple": four label cards in a row, two under 1080px, one on a phone. Card, then the two file labels, then the action.
6. Giant pull-quote, with Dot leaning in from the right edge.
7. Moving strip of small capitals.
8. White band: "The *latest* weddings" with the tilted yellow word, three cards.
9. Yellow band: who is waiting, as ruled rows.
10. Footer in three columns.

**Ceremony, the main app view**

1. Strip and navigation, as above.
2. Step bar: five equal ruled cells and Mute. The current step is black, finished ones white. On a phone the others shrink to their numbers.
3. Stage: Dot's line as the pull-quote, centred, with Dot leaning in from the bottom right.
4. Booth: one thing at a time. For an objection that is a `1fr auto 1fr` row (older line, Keep both, newer line), a rule, then the hold-to-speak starburst with its notice beside it and the next button on the right. All of it fits in 1440 by 900. On a phone the older line, the newer line and Keep both stack, and the hold-to-speak row stays at the bottom of the window, whole, with its notice, at 390 by 660 and up.

## Navigation

Three parts: page links on the left, the badge in the centre (the two files, joined), links on the right. The current page and any hovered link switch from upper-case grotesque to the fat serif. There is no menu button, because three links fit at 360px.

## Typography

| Seesaw lists | We use (free) | For |
|---|---|---|
| Gooper | Caprasimo 400 | headings, Dot's lines, big numbers, the chosen words |
| ABC Monument Grotesk | Hanken Grotesk 400 and 500 | text, statements, buttons, navigation |
| Pitch Sans | Azeret Mono 700 | small capitals: labels, steps, stamps, line numbers |

All three are under the SIL Open Font License, and served by us from `apps/web/assets/fonts/`.

| Level | Size |
|---|---|
| Wordmark | 16.4vw, 26vw on a phone, line height 0.95, tracking -0.035em |
| Heading | 34 to 91px, line height 1.05, tracking -0.028em |
| Pull-quote | 32 to 91px in the lobby, 27 to 58px on stage |
| Statement | 24 to 56px, line height 1.18, tracking -0.045em |
| Large text | 19 to 27px |
| Text | 18px, line height 1.35 |
| Small capitals | 13px, tracking 0.02em |

## Colour

| Role | Value | Notes |
|---|---|---|
| Background | `#FFE845` | every page |
| Surface | `#FBFAF2` | cards, boxes to type in |
| White band, paper | `#FFFFFF` | one band a page, certificates |
| Text, rules, buttons | `#000000` | there is no grey, and muted text is just smaller |
| Text on black | `#FFE845` | |
| Older file | `#EF8C09` | always with cut corners |
| Newer file | `#DA59E1` | always with wavy edges |
| Stamp, bad news, recording | `#E93A05` | the stamp is also the sign of success |

The two files never differ by colour alone: shape and the words "older" and "newer" say it too.

## Spacing, radius, borders, shadows

- Bands: 40 to 84px above and below, 14 to 28px at the sides. Gaps between columns: 16 to 40px.
- Borders: 3px solid black, everywhere. A 1px rule appears only between certificate rows.
- Radius: 36px on cards, 30px on small frames, 14px on labels, 0 on cut and wavy shapes.
- Shadows: none, anywhere.
- Dense inside a card, generous between bands.

## Motion

- Wavy buttons: the wave runs along the edge on hover and focus, 0.9s, linear.
- Stickers: swing from -12° to 8° with a small overshoot, 0.5s.
- Cards: on hover, the two files slide together, 0.4s ease-in-out.
- Strip: one length in 40s.
- Ceremony: Dot's mouth moves while she speaks. The files slide in from both sides and overlap when married. The stamp lands with a thud, 0.35s.
- With reduced motion, none of this moves.
- Nothing animates on scroll.

## Signature details

1. **The full-width wordmark** in fat black serif, with the mascot standing on it.
2. **Three label shapes**: rounded, cut-cornered and wavy. Ours mean something: cut is the older file, wavy the newer, rounded is both or neither.
3. **Wavy-edged black buttons** whose edge ripples on hover.
4. **The pull-quote band**, with a character leaning in from the right.
5. **Starbursts**: stickers, Dot's halo, and the hold-to-speak button itself.

## Which page borrows what

| Page | From the reference |
|---|---|
| Public `/` | the whole home page: wordmark hero, statement, shaped cards, pull-quote, strip, white band with the tilted word |
| Public `/wedding/:coupleId` | the pull-quote band becomes the stage; the shaped label cards become the two answers; the starburst becomes hold-to-speak |
| Public `/registry` | the white band with the tilted word, then ruled rows like the reference's footer lists |
| Public `/registry/:id` | a white label with a double rule: big numbers in ruled columns, small capitals, the stamp |
| Public `/drive-thru` | two cards with a shaped label over the edge of each, one wavy button |
| Owner `/` | the card row, then the white band with ruled rows |
| Owner `/wedding/:id` | the same ceremony |

## What is ours

Only structure and style come from Yellowbird. Its bird, name, drawings, photographs and words are not used. Reverend Dot Docx (a sheet of paper with a beehive, cat-eye glasses and a bow tie), the two files with faces, and every line of copy are original. She is not based on a real performer, and there are no religious symbols. The tackiness belongs in what she says, the certificates and the small print.
