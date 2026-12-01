# Faith with teeth

> Step 1 built 2026-11-28: the Holy See and faith-line revolts. Numbers are in `PARAMS.md` → "Culture and faith". Code: `sim/faith.ts` (`holySees`, `applyProclaimHolySee`), `sim/succession.ts`, `sim/rebellion.ts`. Builds on SPEC §4.14. Ideas list: `docs/STORY-IDEAS.md`, tier 2 item 5.

## Goal

Faith should change who rules and how realms break, not just tint the map. The first step lets a realm of one faith hand its throne to its priests. It is steadier at home, but harsher on other faiths. Revolts follow faith lines as well as peoples.

The tuning limit: giants already break more often than the target (SPEC Decision log), so this step changes *who* rules more than *how often* realms fall.

## Design rule: faith colors war, it doesn't drive it

Agreed 2026-11-28. Faith changes what wars mean more than how many there are.

- **Cap.** All of faith's pull on opinion together (same or different faith, sister faiths, schisms, holy places) stays below what race attitudes do: about ±0.3 at most. Today it is ±0.05 to ±0.16 (`FAITH_OPINION` × average fervor), against up to ±0.8 from race attitudes.
- **Holy war is a rare motive, not a general push.** It needs a particular grievance (a holy city held by unbelievers, a recent schism), never a war chance raised everywhere.
- **Faith's weight goes elsewhere:** alliances, how conquered peoples behave, how revolts split, and the words in the log.
- **Check.** The world report should measure the share of wars fought across faith lines, next to what that share would be if faith played no part. A new faith feature may move it only a little above that.

## The Holy See

**What's stored.** On `Nation`, both optional, so old saves load as realms ruled by a crown (no save version change):
- `holySee?: number`: the year its priests took the throne.
- `prophetDied?: number`: the last year a great Prophet's reign ended there.

**When it is offered.** A realm may become a Holy See while a great Prophet reigns, or for `HOLY_SEE_YEARS` after one dies. It also needs `HOLY_SEE_SHARE` of its people to hold its rulers' faith. Each year, in step 2 right after realm conversion (`holySees`, its own dice stream `holy`), the controller is asked `proclaimHolySee`:
- The AI says yes with chance `HOLY_SEE_CHANCE`.
- The player gives the "proclaimHolySee" order from the Play tab, and a dispatch tells them when it is on offer.

*"Prophet Selena proclaims Kethar a Holy See: from now on the priests of the Radiant Covenant choose its rulers."* (or, after the Prophet's death, *"the priests of the Radiant Covenant take the throne of Kethar, which becomes a Holy See."*)

**What it changes.**

| Rule | Change |
|---|---|
| Stability (§4.3) | Recovery × `HOLY_SEE_RECOVERY`: the faithful obey |
| Unrest (§4.11) | Unrest from people of another faith × `HOLY_SEE_HERESY` |
| Succession (rulers.md) | The priests choose: the throne always passes inside `TEMPLE_DYNASTY` ("the Temple"), so there is no lost-dynasty stability hit, and the crisis chance is × `HOLY_SEE_CRISIS` |
| Ruler titles | Not great rulers are "High Priest/Priestess", "Star-Speaker", "Hollow Priest/Priestess", "Ancestor-Speaker", "Shaman" (`PRIEST_TITLES`) |
| Map label | "Holy See of", "Hallowed Court of", "Hollow Temple of", "Temple-Hold of", "Spirit Horde of", unless it is a vassal (`labelWord`, screen only) |
| Revolts | Rebels of another faith rise "against the priests of Kethar" |

**How it ends.**
- Its faith falls below `HOLY_SEE_END_SHARE` of its people (usually through conquering other faiths): *"…the priests of Kethar lose the throne; it is ruled by a crown again."*
- The realm adopts another faith: *"Kethar casts off the priests of the Radiant Covenant."*

The priest on the throne reigns on. The next ruler founds a new house, with the usual stability hit.

## Faith-line revolts

A revolt (§4.6) now rises first among subject peoples **and the ruling people's heretics**: cells of another culture or another faith. The breakaway is one people *and one faith* (`floodFill(…, oneFaith)`), so it keeps that faith. If those are too few, the ruling people rise as before, across faiths. Pretenders in a civil war are unchanged. A heretic breakaway of the ruling race is told as such: *"Free Kethar breaks away from Kethar in the name of the Silver Choir."*

## As built (measured 2026-11-28)

On 7 tuning worlds, 0–4 Holy Sees rose per world. Two of them ended: one by conversion, one by its faith falling to a minority. A later census of the 24 validation worlds corrected a first impression from those 7: 11–15% of people (from year 250 on) hold a faith other than their own realm's while being of its ruling race, mostly where a race has two faiths (Light Elves, Dwarves, Orcs), and a breakaway of the ruling people "in the name of" another faith happens about 0.6 times per world.

24 worlds × 1,000 years (`world-*-holysee1.json`, against `world-*-crown-rivalries.json`):

| Measure | Tuning before → after | Validation before → after |
|---|---|---|
| Dominant endings (largest crown over 60%) | 9 → 10 of 24 | 9 → 11 of 24 |
| Giants breaking | 79% → 81% | 78% → 81% |
| Civil wars a century | 0.72 → 0.56 | 0.80 → 0.68 |
| Wars a century | 32.4 → 30.9 | 33.9 → 32.5 |
| Attacker wins | 53% → 53% | 54% → 54% |
| Rebellions a century | 1.31 → 1.26 | 1.47 → 1.42 |

All of these are within the spread of 24 worlds, except fewer civil wars, which follows from priests never fighting over heirs.

## Faith-backed claimants

Once during an existing large civil-war crisis, find the connected minority-faith region with the highest total restless population. Each cell contributes population times unrest. Adjacent cells can belong to different cultures. The capital and land within the usual rebel distance are excluded. An eligible region must be large enough to found a realm.

Its chance to back a claimant is `FAITH_CLAIM_SUPPORT × population-weighted local unrest × √(region population / directly ruled population)`. A succession without an heir multiplies this by `FAITH_CLAIM_DISPUTED`. The priests' normal handover counts as orderly. A calm minority stays out. One successful roll uses one of the existing pretender slots and takes at most the normal civil-war share, starting from the best local seat.

The coalition preserves each cell's people and culture. The seat supplies the new realm's ruling culture and race, the region supplies its faith, and the named claimant is crowned at the breakaway. The parent decides whether to try to retake the new state. Its rebel war and settlement remember the founder even if a later ruler signs the peace.

## What stays out (next steps)

- **Schism on conversion:** when a ruler takes up a new faith, the old faith's heartland may rise under a pretender.
- **Holy sites and holy wars:** one sacred place per faith, and a war motive to take it from unbelievers (needs a map-marker mock-up).
- Coalitions of one faith, faiths as runtime data (new faiths from schisms), and a secular revolt that overthrows the priests by force.
