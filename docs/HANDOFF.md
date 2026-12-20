# Handoff for Opus

## Next iteration: who inherited the empire?

Start with the chronicle. A large crown can fall, but its fall alone tells the player little about who gained its former lands. Try one follow-up fifty years later that names the new rulers and distinguishes a single heir, several rival crowns, or a recovery by the original crown. This is a proposed storytelling change. The current simulation already produces all three outcomes.

**First case to replay.** In `chronicle-survey-05`, Zugrubash peaked at about 69% of all land in year 154 and fell below 12.5% in year 458. Fifty years later, Dval held 33% of Zugrubash’s peak territory, Mokkar 29%, and South Zugrubash 15%. South Zugrubash had also taken Zogrubash, a named city, from its parent in year 490. Those events give the entry a place and a history. The percentages here use the old empire’s land as their denominator.

**Where to start in code.** [The world report](../tests/worldReport.ts) already remembers peak territory and counts successor realms in the year of a breakup. The ten-world survey below instead inspected the actual year-end map fifty years later and grouped holders by independent crown, including vassal land. [The standings](../src/ui/worldBand.ts) already group realms this way. [The map’s breakup tracker](../src/render/ghosts.ts) follows individual realms, which can differ from crowns. [The screen news](../src/main.ts) and [headline selector](../src/ui/headlines.ts) feed the chronicle. Check which breakup the player actually saw before attaching a follow-up. A useful check is to replay the same seed and compare the chronicle entry with the ownership map.

## Balance since 2026-12-20

Armies advance as a front, beaten realms cede border country, and submissions are rarer. On the 24 validation worlds, `city-districts` → `front`:

| Measure | Before | After |
|---|---:|---:|
| Vassals made per century | 3.6 | 1.7 |
| Land held by vassals at year 1,000 | 41% | 18% |
| Cells changing hands at peace per century | 200 | 378 |
| Cells per partial conquest | 5.4 | 17.1 |
| Attacker wins | 52% | 62% |
| Worlds with a dominant crown | 10 | 10 |
| Realms alive at year 1,000 | 11.3 | 7.0 |
| Great empires that later break | 75% | 59% |
| Races ruling a realm at year 1,000 | 4.5 | 3.3 |

The last three are the price. If worlds feel too empty, lower `CESSION_CELLS` first (3–5 were tried on the tuning set). The story survey below predates this change, so its seeds now play out differently.

## Balance at the city release

At year 1,000 a dominant crown holds **strictly more than 60% of all land**, including its living vassals. The target is about 10 of 24 worlds. Only one of the 72 city-release worlds ended with every crown at or below 25%. Named noncapital cities can bring in connected, undefended countryside up to two land steps away. Occupation becomes legal ownership through peace. Small detached holdings have their own border rules in [SPEC §4.17](SPEC.md#417-tidy-borders).

| Worlds out of 24 | Tuning | Validation | Holdout |
|---|---:|---:|---:|
| Dominant crown at year 1,000 | 7 | 10 | 10 |
| Faith-backed realm independent for at least 50 years | 3 | 6 | 5 |
| At least one named-city treaty where the loser kept its capital and independence | 14 | 16 | 12 |

On the same validation seeds, the city rule increased those treaties from 32 to 42 and countryside cells occupied alongside captured cities from 631 to 905. Dominant endings held at 10. In year 692 Aervanor took Zeran and six other cells from Khandi, which kept its capital. [Replay Zeran](https://frozenheat23.github.io/Realm_Forge/?seed=world-validation-full-1&start=10) · [Reports and measurement commands](measurements/README.md)

## Ten-world story survey

Rules at `4078897`, 1,000 years each, default settings and controllers. Seeds are `chronicle-survey-01` through `chronicle-survey-10`. Use `createWorld` with 320×180 and ten settled kingdoms for 01–06, the default full-size map and ten settled kingdoms for 07–08, and 320×180 with an open start for 09–10. Map size matters when reproducing these results.

- Two dominant endings, seven between 25% and 60%, and one below 25%. Seven worlds changed leaders between years 500 and 1,000. Six had a limited city treaty. Six had faith-backed risings, and in two a claimant kept independence for fifty years.
- A crown qualified as a giant when it first reached 25%. At its first fall below 12.5%, track the land at its highest share before that fall. Of 34 such falls, 33 had fifty years of follow-up by year 1,000. A different crown held over half the old territory in 13 cases. Count each crown once, and use year-end cell ownership throughout.
- In seed 04, Matriarch Ithaliel founded South Urgazhul in 133 with backing from followers of the Hollow Mother. Rukhul took Elenelor in 144. Keth took the capital in 149 and South Urgazhul became its vassal. In seed 08, Morzundak ended at 77% of the world, with about 51 percentage points held through vassals. Both stories show why the ownership details matter.

Use these ten worlds to judge whether the prose is worth reading. For balance decisions, use the larger matched sets. The full earlier handoff contains the November experiments, older scorecards and outstanding questions. [Earlier handoff at the city release](https://github.com/frozenheat23/Realm_Forge/blob/4078897604004af8c3bf78be33ddf08da018cf6e/docs/HANDOFF.md)
