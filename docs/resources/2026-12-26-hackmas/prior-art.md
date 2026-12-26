# Prior art

Fetched 2026-12-26.

## 1. Fly's previous event: Hacksgiving, Nov 23-29 2026
The closest evidence of what these judges like: same organizer, same two qualifying rules, same $2,500 / $1,500 / $1,000 structure. More than 300 entries. The $1,000 oddity prize was the Weird Uncle Award; Hack-mas replaces it with the Ugliest Sweater.
Event: https://fly.io/hacksgiving/ · Winners, from Fly itself: https://x.com/flydotio/status/2127958114662314462

| Prize | Project | What it is | Links |
|---|---|---|---|
| **Grand** | **Airlock**, @fgalli2001 | Files bills, paystubs and contracts. Untrusted documents open in a Sprite with no keys and no network, which is restored to a clean checkpoint after each one. A second Sprite holds the connectors (Ollama, Box, Pinecone). The AI proposes, plain code decides, the user approves risky items. About 1,700 lines of Python. Judges could press a public red-team button and watch hostile code get caught | https://github.com/FilippoGalli001/airlock · https://x.com/fgalli2001/status/2126016738789605400 |
| **Second** | **Commander Commander Commander**, @eliseworthy | Commander Riker plays Magic against you: you play paper cards, he plays a real decklist, talks across the table, cites the rulebook and remembers your bad habits between games | https://x.com/eliseworthy/status/2127244158264086872 |
| **Weird Uncle** | **ONE, 1.0 FM**, @tarikmoody | A radio station with one listener, its maker. Hourly newscast from about 1,300 public posts a day. The model writes, a classifier gives probabilities, code decides what airs. Scores its own past picks in public. Eleven connectors, including Box (archives every decision), Pinecone (finds duplicate stories) and Deepgram (times captions) | https://x.com/tarikmoody/status/2126754705741148467 |

**Observed in the winners (facts for ideation, not a rubric):**
- All three have a strong single identity explainable in one sentence.
- Two are characters or a place; two come from the maker's own life or hobby.
- Two state openly that the model does not make the final decision.
- Airlock is the only one built around Sprite-specific features (isolation, checkpoints, egress, two Sprites).
- Two of the three used Box and Pinecone in small, specific jobs.
- The Box judge at that event replied publicly and warmly to the second-place post.

**Other notable Hacksgiving entries (no prize):**
| Project | One line | Link |
|---|---|---|
| Hearth | Do-everything personal agent across many connectors, with approve, edit or decline before acting | https://community.fly.io/t/29175 |
| Uncle Vern | A 78-year-old character who wastes email scammers' time; asleep until mail arrives | https://community.fly.io/t/29193 |
| Swap-O-Matic | Regift matchmaker that finds three-way swaps; model judges taste, code picks swaps | https://community.fly.io/t/29198 |
| Break Glass | A computer that can open the family medical binder (Box) exists only during an emergency | https://github.com/OoJae/break-glass |
| Codicil | Carries out your written instructions if you go silent, holding no key | https://github.com/memeshee/codicil |
| Uncle Randy's America | Reads the news and gets it completely wrong | https://github.com/dmhalejr/uncle-randys-america |

## 2. Current Hack-mas entries (day one)
A GitHub search on 2026-12-26 for "hackmas", "hack-mas" and "sprites connector" returned **dozens of repositories**, a few of them for other events. Descriptions are the authors' own claims; nothing here was tested.

### Crowded: avoid
| Pattern | Examples |
|---|---|
| **GitHub repos turned into an ugly sweater** | [Ugly Sweater Oracle](https://github.com/projunyoung0-dev/hackmas-ugly-sweater-oracle), [SweaterDuty](https://github.com/Yulius03/sweater-duty), [GRANDMA.EXE](https://github.com/engkusgood/grandma-exe), [SweaterBot 99](https://github.com/wildanhabibie/sweaterbot-99), [Samb Sprite Brief](https://community.fly.io/t/29429) |
| **GitHub triage or briefing elf** | [Repo Elf](https://github.com/kekee0724/repo-elf), [Sir Tinsel](https://github.com/liliu7115-beep/sir-tinsel-repo-butler), [hackmas-helper](https://github.com/DigitalDystopia-369/hackmas-helper), [Scam-proof GitHub Elf](https://github.com/jiumeng55/scamproof-github-elf) |
| **Bounty, deadline or opportunity scout** | [Sweater Dalang](https://github.com/backburner036-prog/sweater-dalang), [Bounty Elf](https://github.com/RicardoMing888/bounty-elf), [Deadline Scout](https://github.com/Chaly-87/deadline-scout), [Cancel-By](https://github.com/CBHodges/cancel-by) |
| **Receipts and spending** | [Grandma Knits Your Receipts](https://github.com/zymphotography/grandma-knits-your-receipts), [Cabai Receipt Guard](https://github.com/wangteaatuhoke-ctrl/cabai-receipt-guard), [Kotakstruk](https://github.com/ramadan1398/kotakstruk) |
| **"No receipt, no claim" evidence checkers** | [Receipt Agent](https://github.com/ZyeL13/receipt-agent), [Promise Keeper](https://github.com/builtbysolo/promise-keeper) |
| **Airlock-style document quarantine on Box** | [QuarantineDesk](https://github.com/AZERINVEST/quarantinedesk-fly), [Forkline](https://github.com/janitestkr-collab/forkline), [ElfVault](https://github.com/baijl9924/elfvault-fly-hackmas), [SpriteGuard](https://github.com/its-bash33r-here/spriteguard-hackmas-2026), [SpriteGate](https://github.com/zuhalsicim/spritegate-fly-hackmas) |

### Rivals for our three targets
| Entry | Why it matters | Link |
|---|---|---|
| **Auntie Acrylic** | **Strongest direct rival found.** Writes a thank-you note for a terrible present without one lie, and knits the present onto a sweater. Code removes any word the user did not supply. Two Sprites, Box connector on the private one, daily automation, no sign-up | https://community.fly.io/t/29428 |
| **Checked Twice** | Santa lists promises you made in 2026 from GitHub and sent mail, and drops any charge it can't quote exactly. The sweater gets uglier as you pull a thread | https://github.com/mevlanayalcin/checked-twice |
| **Shelf Elf** | Talks you warmer and colder to a real book on a real shelf; audio first | https://github.com/AlchemistGold/shelf-elf |
| **QuarantineDesk** | Targets Grand + Box; live isolation proof page | https://github.com/AZERINVEST/quarantinedesk-fly |
| **ElfVault** | Targets Grand + Box + Sweater; switches between ugly and clean interfaces | https://github.com/baijl9924/elfvault-fly-hackmas |
| **SpriteGate** | Targets the same three with an ugly-theme toggle | https://github.com/zuhalsicim/spritegate-fly-hackmas |
| **Cocoa** | Cozy companion with memory and reminders; video already made | https://github.com/galuh1300d/hackmas-cocoa |
| **TapGate** | Approval-gated voice career agent using Deepgram | https://github.com/princeflexzy0/tapgate-hackmas |

### Less crowded in what was found
Observation only, from day-one public descriptions: physical-world or household tasks, games and play, several people sharing one agent, spoken or sung output as the main product, and Deepgram generally (few entries name it). Many entrants will not be public yet.
