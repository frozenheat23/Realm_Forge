# Story ideas: making each run tell a story

Brainstorm of 2026-11-28. Six read-only agents each looked at one angle (a reader of real runs, motive and memory, characters and intrigue, breakups and rebirth, faith and theocracy, telling it on screen). This file merges their findings into one ranked list. Tier 1 is being built first (see the Decision log in `CLAUDE.md`).

## What a reader of three real worlds found

Three worlds were run for 1,000 years (`world-validation-full-2` and `-full-3` with ten kingdoms, and one small world) and the log was read like a story.

- **Battles drown the log.** 70–85% of the 7,000–10,000 lines per world are battles, with no stakes and no link to their war.
- **The chronicle is mostly deaths.** In two worlds about 40% of the chronicle was "X dies after N years", with no cause or heir.
- **Nothing remembers.** One vassal's "refuses to bow / fails to break free" cycle appeared 31 times in one world, and nothing says it is the same feud. "Ormsa declares war on Dolgrim to reclaim its lost lands" five times in 150 years, with no "again".
- **Great falls go unnamed.** Thil shrank from 272 to 84 provinces and the log never says an empire fell; it says "civil war tears Thil apart" and a dozen risings.
- **The good stories are buried.** "Mezran is reborn, 262 years after its fall" and three pretenders in one year are there, but the arc takes about 80 lines to find.
- **Numbers mean little.** "798 provinces" and "27,400 fell" need a comparison (share of the land, largest ever).
- **Faith is decoration.** "The Old Gods stir" appears 12–22 times per world and nothing follows. Faith never enters stability, war declarations, peace or vassalage; about 5 realms a world convert.
- **The Schemer does not scheme.** It silently takes 0.01 a year from the stability of its least-liked neighbor. No log line, no named victim.

## Tier 1: the log tells a story (built 2026-11-28, SPEC §5.4u)

Cheap, and no rule changes. Event text is part of the golden-history fingerprint, so the golden histories are re-recorded once, but who wins and loses stays the same.

1. **Named wars with memory.** "The Third Ormsa–Dolgrim War." A declaration says when the two have fought before and what the attacker lost last time ("for the third time in a century, to avenge the fall of Karth"). Built from war records the rules already keep.
2. **Battles grouped under their war.** One line per war in the log, with its battles folded inside; a closing line says who won and what changed. Plain deaths leave the chronicle unless the ruler was great or the realm is large.
3. **Breakups read as breakups.** "Thil, once 31% of the land, breaks into 7 realms." Successor states take names tied to their parent: "East Sylvathe", "Free Sylvathe".
4. **The Schemer shows its work.** A log line names the realm it works against.

As built: the on-screen log already hid battles by default (the reader saw the raw log), so item 2 became a cost line on every peace rather than a new layout. History was checked unchanged on three worlds (owners, peoples, faiths, every event's year, kind and realms).

## Tier 2: new rules (more story, needs measuring)

Each changes history: measure on 24 worlds (`npm run report`), tune on one set and report on unused seeds.

5. **Faith with teeth.** *Step 1 built 2026-11-28 ([faith.md](systems/faith.md)): the Holy See and faith-line revolts. Schisms, holy sites and holy wars are next.* Heresy revolts that tear multi-faith empires apart; a ruler who converts can spark a civil war; holy cities and holy wars; and **theocracy**. Sketch: a realm becomes a theocracy when its faith is held by about 80% of its people and a great Prophet reigned recently, or it holds its faith's holy city (a controller choice, so the player can pick it). Believers hold together better, other faiths are much harder to rule, holy wars become a motive, and the next ruler is chosen from the priesthood instead of by blood (no dynasty crises, a small chance of schism). It ends when its faith falls to a minority, or a heresy revolt or secular revolt topples it. Title: "Holy See of…". Needs `government` on `Nation` and save format v14; schisms would also need faiths to become runtime data.
6. **Grudges and long homeland claims.** A directed memory of wrongs (land lost, capital taken, betrayal) that fades over 80–150 years and makes revenge wars likelier; a realm keeps a claim on its founding core while it lives.
7. **People who carry a story.** Named claimants who lose the throne and flee abroad; exiled houses that return decades later; famous generals who seize the crown (the marshal's coup); a Schemer whose plots cause crises or assassinations; regencies for child rulers. Personal unions (two crowns, one ruler) are possible later but make giants easier to build. Note: rulers.md lists marriages and family trees under "stays out", so this is a scope change.
8. **Rival heirs.** A broken empire's successors each claim the whole; the one that takes the old capital may restore the old name.
9. **Coalitions against a giant.** Realms band together out of fear, or out of shared faith (crusades). Also the backlog's lever on attacker wins.

**Tuning warning.** Ideas that change *who* rules (7, the theocracy succession) carry little risk to the targets. Ideas that make empires break *more often* (5, 9, vassals rising together) push the wrong way: giants already break 74–78% of the time, above the 40–60% target, and they threaten the about-10-of-24 dominant endings.

## Tier 3: bigger screen features

After tier 1, since they reuse its war names and memory.

- A timeline strip of the 1,000 years (largest crown's color by decade, ticks for great events).
- Named ages: "The Age of Morzun (412–538)".
- Realm biographies: click a realm to see its founding, peak, wars, rulers and fall.
- Director mode: slow playback and pan the camera for great events.
- Map marks where news happened (battles, sacked capitals), fading over decades. Mock-up first.
- An end-of-run history in a few paragraphs.

Recording a realm's peak share and a war's capital cell in the sim (history-safe) would let these survive Load.
