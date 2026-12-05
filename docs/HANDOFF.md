# Handoff: worlds that end differently

A note for Astra, picking up from Fable's sessions of 2026-11-15 to 2026-11-17. The user will start you from here. Read `CLAUDE.md` first (rules, how the user likes to work), then this note.

## December 5 iteration

The Cities layer gives named cities districts inside their original provinces. Select a city to see its district and ownership history. When a noncapital city falls in a siege, its connected, undefended countryside can yield up to two land steps away. A garrison or another town on the route can hold the line. The peace treaty decides ownership.

In [Zeran’s seed](https://frozenheat23.github.io/Realm_Forge/?seed=world-validation-full-1&start=10), Aervanor defeated Khandi in year 692. The settlement transferred seven land cells, including Zeran. Khandi retained its capital and independence. Zeran’s geographic district comprised 24 cells that year.

| Across 24 worlds, each run for 1,000 years | Previous validation rules | City tuning | City validation | City holdout |
|---|---:|---:|---:|---:|
| Dominant endings (one crown above 60%) | 10 | 7 | 10 | 10 |
| Worlds with a faith-backed claimant independent for 50 years | 5 | 3 | 6 | 5 |
| Named-city treaties where the loser kept its capital and independence | 32 | 24 | 42 | 17 |
| Worlds with at least one such treaty | 16 | 14 | 16 | 12 |
| Countryside cells occupied alongside city captures | 631 | 841 | 905 | 822 |

On tuning, surrender distances of two, three and four steps each gave seven dominant endings. We kept two so a single successful siege could shift a frontier while leaving more distant countryside to contest. The holdout was reserved until this rule was fixed. The validation gain was in repeat treaties within worlds. The number of worlds with at least one stayed at 16.

**Try it.** Open the Zeran seed with ten kingdoms, advance to year 692, and click Zeran. Compare its highlighted district with the realm colors and the seven cells in the treaty. Press Escape to dismiss the note and T to toggle Cities.

## December 1 iteration

Large succession crises can produce a named faith-backed claimant. A connected, restless religious minority can now unite across cultures. Try the full-size, ten-kingdom seed [world-validation-full-3](https://frozenheat23.github.io/Realm_Forge/?seed=world-validation-full-3&start=10). In year 26 the Radiant Covenant rallied to Queen Ysolda of House Khan in North Urkhul. Urkhul annexed its 123 remaining provinces in year 105.

| Across 24 worlds at year 1,000 | Tuning | Validation | Previously unused claimant seeds |
|---|---:|---:|---:|
| Worlds with at least one faith-backed rising | 14 | 18 | 18 |
| Worlds with a claimant realm independent for 50 consecutive years | 4 | 5 | 5 |
| Independent for 50 years, out of all faith-backed risings | 4/19 | 8/29 | 5/29 |
| Worlds with a crown above 60% at the end | 11 | 10 | 9 |

On tuning, a support multiplier of 0.8 produced lasting successors in two worlds. At 1.4 there were six on tuning and nine on validation. We settled on 1.05, then checked the previously unused set. The earlier Holy See defaults had 10 dominant worlds on tuning and 11 on validation.

**Try it.** Replay Queen Ysolda’s seed with `FAITH_CLAIM_SUPPORT` set to 0 in Settings before pressing Play. Watch who takes the breakaway land during the same succession crisis. Reset to defaults and restart the seed to restore the faith-backed claim.

## November 27 iteration

The current target is about 10 dominant endings per 24 worlds at year 1,000 (confirmed by the user on 2026-11-28; it replaces the earlier 6–7/24, or 25–30%). A crown includes its living vassals and must hold strictly more than 60% of all land. We tested several combinations on the familiar sets, froze the defaults, then ran a third set of 24 previously unused seeds with the same mix of map sizes and starts.

| At year 1,000 | Previous validation | New validation | Fresh holdout |
|---|---:|---:|---:|
| Dominant endings | 1/24 | 9/24 | 10/24 |
| Largest crown at or below 25% | 1/24 | 0/24 | 0/24 |
| Average living realms | 11.3 | 10.4 | 10.0 |
| Worlds where a people lacks a realm | 11/24 | 13/24 | 13/24 |
| Large realms conquered whole per world | 3.75 | 3.83 | 4.33 |
| Giants that later broke | 43% | 78% (82/105) | 74% (68/92) |
| Wars started in the final century, average | — | 30.9 | 30.8 |
| Worlds with a successful final-century independence war | — | 18/24 | 20/24 |

**What changed.** The base chance to start a war rose from 0.001 to 0.006. Motive, relative strength, truces and weariness still govern each declaration. A victorious independent crown can demand submission without holding the enemy capital at 1.5× strength, previously 3×. The AI's base chance to demand it rose from 0.15 to 0.65, adjusted for the victor's aggression. Annual stability recovery rose from 0.01 to 0.02. The original hundred-year claims and opportunities for vassals to rise are part of these defaults. All 24 tuning worlds together yielded nine dominant endings.

**Which numbers mattered.** In a nearby four-setting trial, stability recovery was 0.015 and the other three values matched the new defaults. Running the same 24 tuning seeds with one setting restored at a time gave the following counts. They estimate each setting's effect in this combination.

| Setting restored | Dominant endings |
|---|---:|
| Four-setting trial | 9/24 |
| Old base war chance | 1/24 |
| Old submission strength requirement | 2/24 |
| Old chance to demand submission | 4/24 |
| Old stability recovery | 6/24 |

**Two histories to replay.** On full-size maps with ten starting kingdoms, Morzun accepted Thrash as a vassal in 921. Thrash won independence in 967 and submitted again in 982. Morzun ended with 72% of the land and all five peoples still ruled realms. In another world, Zogrubash won independence from Aelevris in 912. Aelevris took its capital and annexed all 101 remaining provinces in 966, yet ended with just 35% of the map. Use [Morzun's seed](https://frozenheat23.github.io/Realm_Forge/?seed=world-validation-full-2&start=10) or [Aelevris's seed](https://frozenheat23.github.io/Realm_Forge/?seed=world-validation-full-3&start=10).

**Remaining gap.** No world in the three final sets ended with every crown at or below 25%. Many giants fall, often leaving another large crown in place. If working next on divided endings, count how often a rival inherits the top spot immediately after a giant breaks.

**Try it.** On a fresh Morzun replay, open Settings before pressing Play. Change only `VASSAL_DEMAND_RATIO` from 1.5 to 3 and watch which kingdoms keep their independence. Reset to defaults and start the seed again to replay the original history.

## November 20 iteration

The report now describes each world's ending in one sentence. In `world-validation-small-12`, Arzir held 76% of all land in year 1,000. Six realms survived and the Orcs had lost their last realm. In `world-validation-full-0`, Krak held just under a quarter and all five peoples still had realms.

| At year 1,000 on the same 24 validation seeds | November 17 rules, remeasured | November 20 rules | Target |
|---|---:|---:|---:|
| Crown above 60% | 0/24 | 1/24 | 6–7/24 (now about 10/24) |
| Largest crown at or below 25% | 5/24 | 1/24 | 5–8/24 |
| Races ruling | 4.67 | 4.50 (range 3–5) | About 3 (range 1–5) |
| Worlds where a race lacks a realm | 6/24 | 11/24 | At least 17/24 |
| Large realms conquered whole per world | 4.00 | 3.75 | 3–6 |
| Realms alive | 16.04 | 11.33 | 6–14 |
| Giants that broke | 47% | 43% | 40–60% |

**Experiments and decisions**

1. **War fatigue.** Of decided conquest wars, 59% on tuning and 61% on validation ended in exhaustion. On six tuning seeds, in 246 of 472 such endings a side that exhausted had already been at least 60% weary before declaration. Halving casualty weariness on the tuning set reduced exhaustion endings to 45% and increased cells per partial victory from 6.56 to 7.65. Both versions produced one dominant ending. Keep the original weariness rules.
2. **Peoples after conquest.** A populated, calm cell under one foreign ruler for 50 years can gain a new majority. Its annual chance is 2% at full control, lower elsewhere. A race without any surviving realm or cell stays extinct when old homelands generate new realms. Settlement alone took the tuning set from 2 to 7 worlds missing a ruling race.
3. **Cost of size.** Lowering `OVEREXT_K` from 0.00003 to 0.000012, alongside settlement, brought the tuning average from 15.6 living realms to 12.8. Half of tuning giants still broke. The table above gives the held-out result for these defaults. All five peoples survived as residents in every validation world. Each of the five was the largest resident population by land in at least one world.

**Where to pick up.** Twenty-two validation endings now have a leading crown between 25% and 60%. Measure how the final century differs for crowns that hold their gains and those that lose them, including how much land goes to vassals, annexations and breakaways. Also count cells of the last subject people by control, unrest and habitability to learn what keeps an enclave alive.

**Code and exercise.** `sim/culture.ts` uses a separate seeded stream for settlement. It changes race and culture together because a culture belongs to one people. `sim/emergence.ts` consults the existing realm and cell records before founding a new kingdom in an old homeland. In Settings → Culture and faith, try `PEOPLE_SETTLEMENT_RATE` at 0 on a fresh run of the same seed and watch the Races layer. Foreign majorities can then survive centuries of calm rule. Restore 0.02 to undo the experiment.

## Before this iteration (November 17)

Everything below is committed and on `main` (`3154cbb`). All 461 tests and the build pass.

Built in those sessions:

- **Realm titles and split marks** (SPEC §5.4r–s): screen only.
- **Peoples list and headlines** (SPEC §5.4t, `src/ui/peoples.ts`): the band shows each race's realms and land, and a headline tells when a race's last realm falls or a fallen race rules again. Screen only.
- **Empire cycle step 1** (`docs/systems/empire-cycle.md`): vassals rise when their overlord is weak.
- **Conquest pass** (`docs/systems/rulers.md`, last bullet): Conquerors march for the enemy throne, swallow realms more often and feel less strain while they reign. `PEACE_EXTRA_CELLS` 40 → 150 and `ANNEX_CHANCE` 0.25 → 0.6. The user chose to keep these for now.
- **Era report** (`tests/eraReport.test.ts`): opt-in runs of up to 5,000 years, measured in 500-year eras.

## The November 17 goal

**Every world ends differently, and you can say how in one sentence.** Snowballs are welcome; races and kingdoms can be wiped out for good. "If in 1000 years there is only humans with a small orc enclave as vassal then so be it" (the user's words).

The user's decisions:

- A race may be **ruled out** (no realm) or **wiped out** (its people fade from land others hold). Extinction can be permanent.
- One crown should hold **over 60% of the land in 25–30% of worlds**. Raised on 2026-11-28 to **about 10 of 24 worlds (about 40%)**.
- **Dwarves are no longer protected.** This overrides the 2026-11-11 empire-cycle scope ("Dwarves stay the stable survivors").

The current figures and targets are in the November 20 table above.

The report now records all seven targets. It counts land held through vassals in a crown, and counts a large annexation by the cells the loser still held at peace. Losing the last ruling realm and losing the last resident cell are separate measures.

## What holds history back (the four brakes)

These were the four hypotheses on November 17. See the November 20 results above for the experiments so far.

1. **Wars take little.** An ordinary war of conquest moves about 7.5 cells, and in a breakdown of 6 tuning worlds over half of won wars ended in exhaustion (`WEARINESS_PEACE`), not by reaching their goal.
2. **Size is punished, winning is not rewarded.** Overextension, control and foreign-people penalties all grow with size (`src/sim/stability.ts`); nothing pays a realm for winning.
3. **The map refills.** About 6 new realms a century from rebellions and reborn realms.
4. **Peoples persisted under conquest.** Before this iteration a cell kept its residents throughout foreign rule, allowing fallen peoples to rise again indefinitely.

## Original build order

1. Add the missing measures; record the baseline on both sets.
2. Investigate brake 1 first. Measure why wars end where they do before touching numbers.
3. Then brake 4 (peoples fading), which is the only way to make extinction permanent. It is the riskiest: watch that one race doesn't win every world (`biggestRaceShare`).
4. Then brakes 2 and 3 as needed to hit the targets.

## Lessons from the last pass

- **Measure before guessing.** Four Conqueror levers (refusing peace, slower weariness, war chance × 4, army power × 2.5) changed nothing measurable. The breakdown that showed why took one small throwaway test.
- **The tuning set over-promised.** Giants breaking went 40% → 54% on tuning worlds but stayed 47% on validation. Always confirm on the validation set and report those numbers.
- **The 1,000-year cut-off matters.** Years 500–1,000 are the age of empires in most worlds; over 5,000 years nearly every giant breaks. Judge "giants break" with that in mind.
- **Unexplained:** a Conqueror starts only about 2 wars in a 23-year reign. Not looked into.

## How to measure

- `npm run report -- tuning --tag <name>` and `npm run report -- validation --tag <name>`, about 1 minute each.
- `npm run report -- show <new.json> <old.json>` compares two runs.
- Try a value without editing code: `--params '{"ANNEX_CHANCE":0.8}'`.
- Long runs: see "The era report" in `docs/measurements/README.md`.
- Pre-change baseline: `docs/measurements/world-*-endings-base.json`. November 20 rules: `docs/measurements/world-*-settlement-strain.json`. The November 27 defaults appear in `docs/measurements/world-*-crown-rivalries.json`.

## Loose ends (small, unrelated to the goal)

- `HEADLINE_WEIGHTS.succession` is 8 in `src/ui/config.ts` but 4 in `docs/PARAMS.md`. The user hasn't said which is right.
- The Settings slider for `RISING_HOLD_SCORE` was never checked with negative values.
- Titles, split marks and the Peoples list were not checked in the 3D view.
- Ghost-name and title thresholds are first guesses, not measured.

## Working with the user

They are learning TypeScript: explain each changed file in 2–3 plain sentences with one new concept, keep the glossary current, give one small exercise per step, and keep messages short. For anything visual, show mock-ups and let them pick before building. Golden histories (`tests/golden.test.ts`) will change with any rule change; re-record them on purpose and note it in the Decision log.
