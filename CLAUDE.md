# Realm Forge — Project Guide for Claude

A browser-based fantasy world simulator. It generates a continent from a seed, then simulates nations rising, fighting, rebelling and collapsing over 1,000 years, played back as a timelapse. You can watch, play god in the Sandbox, or play one nation.

**Visual target:** an old printed chart: parchment, thin clear ink outlines, hand-drawn terrain and markers, pale nation colors. The older grand-strategy look stays as the "Classic map".

> Keep this file up to date. When a decision changes, update the relevant doc and add a short line to the **Decision log**.

---

## 1. Reference docs

| Doc | What's in it | When to read it |
|---|---|---|
| `CLAUDE.md` (this file) | Rules, learning mode, workflow, milestones, decisions | Every session |
| [`docs/SPEC.md`](docs/SPEC.md) | How it works: architecture, data model, generation, simulation rules, rendering | Before changing a system, read its section |
| [`docs/systems/`](docs/systems/) | One file per later system (rulers, controllers, War Room, start, sandbox, real war, play) | Before changing that system |
| [`docs/PARAMS.md`](docs/PARAMS.md) | Every tunable number: default, range, effect, tuning recipes | When adding, changing or tuning parameters |
| [`docs/GLOSSARY.md`](docs/GLOSSARY.md) | Plain-English definitions of coding concepts we've used | Update whenever a new concept comes up |
| [`docs/STORY-IDEAS.md`](docs/STORY-IDEAS.md) | Ranked ideas for making each run tell a story (tiers 1–3) | Before picking the next story feature |
| [`docs/UI-IDEAS.md`](docs/UI-IDEAS.md) | Screen review by matter, with ranked fixes | Before changing the screen |

**Keeping docs in sync**
- SPEC.md and PARAMS.md use the **same section headings**.
- New parameter or changed default → update PARAMS.md in the same commit as the code.
- New system → its own `docs/systems/<name>.md`, linked from SPEC (SPEC §9).
- If docs and code disagree, flag it to me rather than guessing.

---

## 2. Who I am and how to work with me

I'm new to coding and learning TypeScript through this project. Every session is **build + teach**.

- **Explain as you go.** After creating or changing a file, give 2–3 plain-English sentences: what it does, how it connects to other files, and one new concept it uses.
- **Readable over clever.** Clear names, short functions, a one-line comment above anything non-obvious.
- **Explain errors first.** When something breaks, say what the error means in plain words, then fix it.
- **One small exercise per milestone.** Something safe for me to change myself (often a parameter from PARAMS.md), what should happen, and how to undo it. Review my change afterwards.
- **Keep a glossary** in `docs/GLOSSARY.md`: 1–2 lines per concept and where it appears in our code.
- **Keep it short.** I'll ask if I want more detail.

---

## 3. What we're building

**Goals**
- Generate a believable fantasy continent from a seed.
- Simulate nations year by year: expansion, war, diplomacy, rebellion, collapse, new states, races, cultures, faiths, rulers.
- Show it as a good-looking map with playback controls, an event log, a War Room, a Sandbox and a Play tab.
- Same seed + same settings + same commands = same history (in the same browser).

**Not now:** directing armies yourself, fog of war, a score, economy, trade, multiplayer, servers or accounts. (Ideas are parked in SPEC.md §8 and PARAMS.md "Candidate parameters".)

---

## 4. Tech stack

| What | Choice |
|---|---|
| Language | TypeScript (strict mode) |
| Dev server / build | Vite |
| Drawing | Canvas 2D; `three` only for the optional 3D relief view (`src/render3d/`) |
| Terrain noise | `simplex-noise` |
| Map cells | `d3-delaunay` (Voronoi) |
| Randomness | Our own seeded random number generator. **Never use `Math.random()`.** |
| Tests | Vitest |

Pin exact versions in `package.json` (no `^` or `~`).

---

## 5. Key rules

- `gen/` and `sim/` never touch the screen (no DOM or Canvas code). They only work with data.
- `render/` only reads the world. It never changes it.
- All randomness comes from one seeded generator, split into named streams (e.g. `rng.fork("war")`).
- **Every nation choice goes through a controller** (`sim/ai/`) and comes back as a command the rules apply. God and player orders are logged commands, so a save's log replays to the same history.
- `render3d/` follows the same rule as `render/`, and is the only place three.js is used.
- **No magic numbers.** Tunable values live only in `gen/params.ts`, `sim/params.ts`, `render/palette.ts` or `ui/config.ts`, and are documented in PARAMS.md.
- **The core loop to protect:** grow → get too big → become unstable → break apart. If history looks frozen or chaotic, check the tuning recipes in PARAMS.md first.
- **Measuring:** tune on one set of seeds and report numbers from seeds never tuned on; compare old and new code on the same seeds. 5–10 seeds can't separate small changes.
- **Golden history:** `tests/golden.test.ts` holds fingerprints of fixed runs. A change that shouldn't alter history must pass it; one that should is re-recorded on purpose and noted here.
- Long test runs go through `runYears()` (`tests/longRun.ts`), or CI times out.

Full folder layout and design are in SPEC.md §1.

---

## 6. Milestones

All built. Each one's design is in the SPEC section or system doc listed.

| # | Milestone | Where |
|---|---|---|
| M0–M6 ✅ | Setup, terrain, cells & biomes, starting nations, growth, instability, war, polish (speed, settings, video, save/load) | SPEC §3–§6 |
| M7 ✅ | Races (Humans, Light Elves, Dark Elves, Dwarves, Orcs) | SPEC §4.10 |
| M8 ✅ | Diplomacy: opinion, alliances | SPEC §4.12 |
| M9 ✅ | Land and cell detail: resources, unrest, devastation, settlements, claims | SPEC §4.11 |
| M10 ✅ | War and unrest effects (key E) | SPEC §5.4g |
| M11 ✅ | Armies, battles, sieges, war goals | SPEC §4.13 |
| M12 ✅ | Culture and faith | SPEC §4.14 |
| M13 ✅ | Rulers and dynasties | `docs/systems/rulers.md` |
| M14 ✅ | Parchment map (default style) | SPEC §5.1b |
| M15 ✅ | Controllers and commands | `docs/systems/controllers.md` |
| M16 ✅ | War Room | `docs/systems/warroom.md` |
| M16b ✅ | Settled start (old kingdoms) | `docs/systems/start.md` |
| M17 ✅ | Sandbox: god commands and odds | `docs/systems/sandbox.md` |
| M18 ✅ | Real war: misjudgment, underdog defense, generals, suing for peace | `docs/systems/realwar.md` |
| M19 ✅ | Map zoom | SPEC §5.4l |
| M20 ✅ | Play as a nation | `docs/systems/play.md` |
| M21 ✅ | Vassalage v1: submission at peace, duties, independence at a new overlord ruler | `docs/systems/vassalage.md` |
| M22 ✅ | 3D relief view (switch beside the flat map) | SPEC §5.4n |
| Faith 1 ✅ | Holy See (priests take the throne after a Prophet) and faith-line revolts | `docs/systems/faith.md` |

At the end of each milestone: run tests, take a screenshot, give me my exercise, update the Decision log.

---

## 7. Environment and workflow

- **Play it:** https://frozenheat23.github.io/Realm_Forge/. Every push to `main` tests, builds and publishes the game (`.github/workflows/publish.yml`). If a test fails, the live site stays as it was.
- **Two PCs**, synced through a **public** GitHub repo (my personal account, not work). Never commit anything private.
- **Start of session:** `git pull`. **End of session:** commit and push. Nothing unpushed is safe.
- **Work PC (Windows, managed):**
  - Do **not** change PowerShell execution policy or any system or security settings.
  - Run commands in Command Prompt (`cmd`). In PowerShell, use `npm.cmd` / `npx.cmd`.
  - Don't install global tools or anything needing admin rights without asking me.
- **Cloud sessions** (e.g. Codespaces) are fine. Same rule: push before closing.
- Commit after each milestone or meaningful step, with a clear message.
- Art drafts live in `assets/` (not in git, ~100 MB); `scripts/portraits.py` makes the small files in `public/`. Prompts: `docs/art/portrait-prompts.md`.

---

## Decision log

Short and current. Earlier detail (tuning runs, measurements) is in git history and each system doc's "As built" notes.

**Foundations (M0–M6)**
- Own generator and renderer; browser + TypeScript + Canvas 2D; sim on the main thread (no Web Worker needed; a year takes about 12 ms).
- Determinism guaranteed within the same browser only. `?seed=` picks the world, `?style=` the look, `?start=` the start.
- `tick()` changes the state in place and returns the year's events. `generateWorld()` returns the fixed map plus the year-0 state.
- Sim params are one mutable `SIM` object (with `SIM_DEFAULTS`) so Settings edits them live.
- Saves are JSON snapshots without the map (rebuilt from the seed). Current format v13; older versions say so when refused.

**Simulation design**
- Race traits are multipliers with Humans = 1.0. Cell people supply growth and fighting; the ruling race supplies aggression, cohesion and tolerance (M7).
- Diplomacy: one shared opinion per pair; alliances are defensive and offensive; only bordering allies join. Pacts fade without shared wars and new rulers may break them (`fickleness` race trait).
- Land: cells store causes (unrest, devastation, development, settlements, ownership); chances are worked out each year. `control` replaces distance from the capital. Every owner change goes through `setOwner`.
- Borders: a peace straightens the line between the two realms, and small pockets cut off from their realm join the realm around them (SPEC §4.17). The map has 7,000 cells.
- Armies: one per side per war, four seasons a year; land is occupied in war and changes owner only at peace, by war goal (conquer, reclaim, raid). Holding the enemy capital at peace makes the loser a vassal (M21).
- Campaigns: strength, morale and supply shape sieges; generals choose costly assaults and judge fights on imperfect scouting (`docs/systems/campaigns.md`).
- Vassals: a winner holding the loser's capital annexes it or makes it a vassal; far stronger winners demand submission. Vassals start no wars and join their overlord's. They may declare independence while their overlord is weak (new ruler, lost war, low stability, war elsewhere), and a rising the overlord cannot put down succeeds. Crowns count their vassals when weighing war (`docs/systems/vassalage.md`, `empire-cycle.md`).
- Culture stays inside a race, faith crosses races; nine faiths. After a great Prophet, a realm of one faith may become a Holy See: steadier, harsher on other faiths, rulers chosen by its priests (`docs/systems/faith.md`). Rebels are one culture; dead realms can return. Pretenders come only from the ruling people.
- Rulers: five great types, each race leaning to one; succession crises and civil wars. Golden ages left out (backlog).
- War is decided on estimates (race confidence × ruler boldness × yearly error); defenders who hold out score and can win; generals lead armies; losers can sue for peace.
- Tuning target: great empires can reach 25–50% of the land and still break apart; attackers win 55–75% of decided wars. Measure with `npm run report` (24 worlds × 1,000 years per set, `docs/measurements/README.md`). After the 2026-11-17 conquest pass (validation): every world reaches a 25% crown, 92% reach 40%, 25% reach 50%; 47% of giants break below 12.5% (target 60–80%) and a great empire lasts 301 years (target 100–250); 24% of vassals leave by revolt (target about half); a race loses its last realm 1.5 times per world; attackers win 74%.

**Known gaps and what is next**
- Attacker wins are high by design of the rules (only the confident attack; no alliances from fear of a giant), and vassal land adds no overextension, so under half of giants break. The user left these for the empire cycle.
- **Worlds that end differently** (agreed 2026-11-17, in progress). Snowballs and permanent extinction are allowed for all five peoples. The [handoff](docs/HANDOFF.md) has the 24-world validation scorecard, completed experiments and next investigation. It supersedes the older empire-cycle targets where they differ. Dominant endings (one crown over 60% at year 1,000): about 10 of 24 worlds, confirmed 2026-11-28. Now (27 Nov rules): 9/24 validation, 10/24 holdout; attackers win 54%, giants break 74–78%, no world ends divided (largest crown at or below 25%), and every people still lives somewhere in every world.
- The empire cycle (`docs/systems/empire-cycle.md`): step 1 built (vassals rise at moments of weakness). Next: vassal land strains the crown (item 3), then foreign subjects (item 4); rebelling together (item 2) is half-covered already. Scope agreed 2026-11-11: large empires that conquer and break, vassals that rebel, broken empires may reunite, Dwarves stay the stable survivors.
- Navies left out: on full-size worlds 95–99% of the land is one continent. A small "sea crossings" version is the candidate if wanted.
- Year-1000 saves are about 5.5 MB and Load passes them through `sessionStorage` (untested in Safari and Firefox).

**Look and screen**
- Parchment is the default style (M14); Classic map keeps the cel-shaded look. `MapLook` carries a style's choices to the overlay, labels and markers.
- Everything around the map is one open atlas (SPEC §5.4w): parchment pages in a leather binding, ink and red ink, the map's own letters. All colors and fonts are CSS variables in `src/ui/style.css`; the pages stay parchment with the Classic map too.
- Drawing: a still base canvas plus per-frame effects; overlays repaint only changed cells. Zoom redraws sharp 150 ms after it settles; markers grow as zoom^0.5.
- Side panel beside the map from 900 px, on one page (Wars, Past wars, Log, Sandbox, Play).
- Ruler portraits: 48 Octopath-style placeholders on parchment frames; only the seal takes the nation's color.
- Realm colors follow the ruling race: Humans blue, Light Elves green, Dark Elves violet, Dwarves amber, Orcs red (`RACE_HUES`). Families are narrow and far apart because parchment washes colors toward brown.
- Realm titles and split marks (SPEC §5.4r–s): a title above each name by size and ruling race, vassals in italics; red seams, founding years and a fading ghost name when a realm breaks. Screen only: nothing stored, history unchanged.
- Peoples (SPEC §5.4t): the band lists each race's realms and land, and a headline tells when a race's last realm falls or a fallen race rules again. Screen only.
- Telling the story (SPEC §5.4o–q): a headline on the map for each year's biggest news (kind weight × size of the biggest realm involved); a versus screen for conquered realms only; fallen rulers' cards burn; a band below the map with the five greatest crowns and a chronicle, taking only leftover height; ruler faces on wars going on now. Wars are named in series with memory and cost; successors keep their parent's name; the chronicle leaves out ordinary deaths (SPEC §5.4u). Still open: tiers 2–3 of `docs/STORY-IDEAS.md` (marks where news happened, a timeline, director mode, an end chronicle, faith with teeth, grudges, claimants).
- 3D relief view (M22): optional, three.js loaded on demand, the 2D canvas is the terrain's texture, names stand as signs. Paused 2026-11-13 because it lags; parked plan: draw 3D and 2D separately. `RELIEF_SKIN_SCALE` is 1 meanwhile (2 gives a sharp skin).

**Playing (M15–M20)**
- Controllers: the AI and the player answer the same questions under the same rules and information. History = seed + non-AI commands.
- Per-decision dice streams so one nation's choice can't shift another's rolls.
- War records are written by the rules and never read by them (history unchanged).
- Settled start (default, 10 kingdoms) wraps generation in `createWorld`; the open start is unchanged.
- The player plays by orders while paused plus standing policies; armies march on their own. When your realm falls you carry on as a realm of your people. No score.
- Dispatches pause on what happens to your realm; "Pause for…" switches are kept in the browser, not in saves. Only your first rout per war pauses, and ordinary successions are off by default.
- A realm on default policies never starts wars, so playing well means giving orders.

| Date | Recent decisions |
|---|---|
| 2026-11-15 | Messy endgame fixed (user's observation, confirmed on five worlds): `CELL_COUNT` 10000 → 7000 (other numbers not rescaled) and tidy borders (SPEC §4.17; `BORDER_ROUNDS` 3, `POCKET_MAX_CELLS` 12, `POCKET_YEARS` 10). Fewer cells alone tidied nothing; the rules did: stray pieces at year 1000 went from 147–208 to 3–7 per world, land on a border from 51–58% to 20–27%. Side effects on the validation set, mostly from the cell count: crowns peak at 50% of the land (was 38%), wars a century 69 → 42, rebellions 9 → 5, attacker wins 81% → 74%, giants breaking 38% → 47%. Golden histories re-recorded |
| 2026-11-15 | Notes cleaned up: this log condensed to current decisions (dated rows from 2026-11-07 to 2026-11-14 folded into the lists above; full history in git); seven superseded measurement files removed, keeping `world-*-tidy7000.json` (current) and `world-*-cycle-baseline.json` (before); the report's time corrected to about 1 minute per set. Fixed: the band's standings showed 0% before the first year |
| 2026-11-15 | Realm shades widened (user: same-race kingdoms looked alike): `NATION_SHADES`, five (vivid, bright) pairs from deep to pale, replaces `NATION_SATURATION` and `NATION_LIGHTNESS_STEPS`. Clear on the Classic map; on Parchment the difference is smaller because colors are laid on thinly. Shade still follows realm number, so two neighbors can share one. Colors only, history unchanged |
| 2026-11-15 | Parchment realm colors laid on more thickly so shades read (user): `LOOK_ATLAS.overlayAlpha` 0.38 → 0.5, `overlayEdgeAlpha` 0.54 → 0.62, `tintShare` 0.32 → 0.22. The map is a little less pale. Drawing only |
| 2026-11-15 | Parchment markers redrawn as ink engravings (user chose "ink engraving" over tinted pictures and heraldic seals, from mock-ups): castles are a battlemented keep and two towers behind a gated wall; cities a spire between gabled houses; armies a camp of tents under a pennant with the size beneath (`MapLook.armyMarker`; Classic keeps shields). Ink line, paper fill, hatched east faces; only pennants carry realm color. `ATLAS_CASTLE_SCALE` 1 → 1.15, `ATLAS_CITY_SCALE` 1 → 1.1, new `MARKER_SHADE`. Drawing only. Show mock-ups before building visual changes |
| 2026-11-16 | Realm titles and split marks built (user asked for "Kingdom of…" labels and a way to see splits). Display-only by choice, so golden histories are untouched. Left out because they need simulation changes: Theocracy and other government kinds, successor names ("East Sylvathe"). Thresholds are first guesses, not measured |
| 2026-11-16 | Empire cycle step 1. Vassals may rise in four moments of weakness; measuring showed more risings but no more victories, so a rising with no clear winner now frees the vassal (`RISING_HOLD_SCORE` 30). Validation: revolts 8% → 16% of vassals, giants breaking unchanged at 47%. Golden histories re-recorded. Rivers were checked first: they already make land richer (`RIVER_CAP_MULT` 1.5), cheaper to cross and easier to defend, so nothing was added |
| 2026-11-17 | Long runs: 24 validation worlds × 5,000 years (`tests/eraReport.test.ts`, opt-in). History does not freeze; from year 1,500 wars, new realms and the largest crown (about 24%) stay level, and giants rise and break about once per 500 years. Years 500–1,000 are the age of empires, so the 1,000-year "giants breaking" figure is partly a cut-off effect |
| 2026-11-17 | Conquest pass (user wants stronger empires that keep conquering, and races and kingdoms wiped out). Built: Peoples list and headlines (screen only); Conquerors march for the throne, swallow realms and feel less strain while they reign. Conqueror rules changed single wars but not world numbers (under one war of conquest per reign), so two general numbers were raised: `PEACE_EXTRA_CELLS` 40 → 150, `ANNEX_CHANCE` 0.25 → 0.6. Validation: land changing hands 288 → 350 a century, races falling 1.0 → 1.5 per world, realms at year 1000 19.7 → 16.0, largest single realm 32% → 37%; giants breaking unchanged (47%) and they last longer (251 → 301 years). The tuning set had promised more (races falling 0.3 → 1.5, giants breaking 40% → 54%); it did not hold. Golden histories re-recorded |
| 2026-11-17 | New goal agreed with the user: worlds that end differently, with snowballs and permanent extinction allowed (targets under "Known gaps and what is next"). The conquest pass is kept for now. Work starts in a later session |
| 2026-11-20 | Worlds that end differently, first iteration. Measured both baselines before changing rules. Kept the original war fatigue after a tuning trial. Added settlement under long foreign rule and reduced overextension strain. Validation went from 16.0 to 11.3 realms, 6 to 11 worlds missing a ruling race and 0 to 1 ending above 60%. Only 1 world now ends at or below 25%, down from 5. Golden histories re-recorded. The [handoff](docs/HANDOFF.md) has the full scorecard and next investigation. |
| 2026-11-27 | Aim for about 10/24 dominant endings. Increased the base war chance, eased demands for submission and raised stability recovery. On the previous validation seeds 9/24 ended above 60%, and on a fresh holdout 10/24 did. Corrected submission headlines that reported an untaken capital and named a resource when land was ceded. Re-recorded golden histories for the intentional changes. The [handoff](docs/HANDOFF.md) includes settings, histories and remaining gaps. |
| 2026-12-01 | The atlas look (user: everything should feel like one parchment record of the world's history). From a mock-up the user chose "Folio" (one open book) over "Desk" (sheets on a desk). Built: styles moved out of `index.html` into `src/ui/style.css` with CSS variables; EB Garamond added for reading; a title rail with Atlas and View menus replaces the button row; wars are ledgers with one column per side; Past wars → Annals, Log → Chronicle; chronicle lines wrap. Screen only, golden histories unchanged |
| 2026-11-28 | Story brainstorm (six read-only agents) saved as `docs/STORY-IDEAS.md`; tier 1 built (SPEC §5.4u): wars named in series ("the Third Ormsa–Dolgrim War", "the Dolgrim Rising") with how the last ended and what each cost, breakups with the realm's peak share, successors named "East Urkhul" / "Free Kethar", a Schemer's first victim logged, and the chronicle without ordinary deaths (`CHRONICLE_LEAVES_OUT`). Words only: a wordless fingerprint of three worlds is unchanged; golden histories re-recorded for the new text |
| 2026-11-28 | Reviewed Astra's 20 and 27 Nov work (code sound; 467 tests, types and build pass). User confirmed the dominant-ending target of about 10/24 (was 6–7/24). Open from the review: no people is ever wiped out (5 of 5 live on in all 48 measured worlds), divided endings fell to 0/24, rebellions fell from 5.8 to 1.3–1.5 a century, attacker wins 54% sit just under 55–75%, giants breaking 74–78% sit above 40–60% |
| 2026-11-28 | Faith with teeth, step 1 (user chose it from three options): the Holy See and faith-line revolts (`docs/systems/faith.md`). History changes on purpose; golden histories re-recorded. 0–4 Holy Sees per world. Validation: dominant endings 9 → 11 of 24, giants breaking 78% → 81%, civil wars 0.80 → 0.68 a century, attacker wins unchanged at 54%. A later census: 11–15% of a realm's own people hold another faith, and faith-line breakaways of the ruling people happen about 0.6 times per world. Schisms, holy sites and holy wars are next |
| 2026-11-28 | Faith census of the 24 validation worlds: the Radiant Covenant grows from 18% to 34% of all people (80% in one world), the two elf faiths each die out in 5 of 24 worlds, and the Old Gods reach 5%. Design rule agreed: faith colors war, it doesn't drive it (cap and check in `docs/systems/faith.md`) |
| 2026-11-29 | UI review (`docs/UI-IDEAS.md`), tier A built: war names on war cards and in Past wars, "Fifth year" for a war's age, faces kept between redraws (they stayed empty at speed), a hover line without debug numbers (key C shows them) that clears when the mouse leaves, and "Elothe shrinks from a High Court to a Court". Screen only; golden histories unchanged. Preview server pinned to port 5174 (`.claude/launch.json`), since another checkout often holds 5173 |
| 2026-11-29 | Burning cards (user: 20× is the sweet spot). Measured on 24 worlds: at 20× a run takes 50 s, 17 realms fall and 48 great rulers rise, and only 9% of card burns finished, mostly cut off by a great ruler's card. Now a burn is never cut short (the next fall or rise waits), and the fire takes the whole card: `RULER_CARD_BURN_REACH` 0.42 → 1.02, `RULER_CARD_BURN_SECONDS` 2.2 → 3.5, `VERSUS_SECONDS` 5 → 6. The user chose this over holding the year for big falls. Screen only |
| 2026-12-01 | UI tier B built from mock-ups (user's picks, SPEC §5.4v): the year large in the map's title panel; a layer bar ("Color by" Realms/Peoples/Faiths/Cultures, "Show" Armies…Heatmap, "?" for keys) with a legend, built from one table shared with the keys; vassal land hatched in its overlord's color; the ruler card moved to the top of the side panel with a note beside it; click a realm for a note on the map and a new Realm tab. Screen only; golden histories unchanged. Tier C (faiths column, wrapping chronicle) is next in `docs/UI-IDEAS.md` |
| 2026-12-01 | A named claimant can unite a connected faith minority across cultures during a succession crisis. The full-size golden history changed. Lasting claimant realms appeared in 5/24 validation and 5/24 fresh worlds, with 10 and 9 dominant endings respectively. See the [handoff](docs/HANDOFF.md). |
| 2026-12-05 | Cities have geographic districts inside provinces. A siege of a noncapital city can carry two steps into its open countryside, and treaties name the cities ceded. Re-recorded the three golden histories. Dominant endings were 7/24 on tuning, 10/24 on validation and 10/24 on holdout. The [handoff](docs/HANDOFF.md) records the Zeran replay and measurements. |
