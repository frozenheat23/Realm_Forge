# UI ideas: showing every important matter clearly

Review of 2026-11-28 on the live site (seed `story`, 10 kingdoms, 1440×900, played to about year 730). Each important matter lists what the screen shows now, then what is wrong or unclear. The fixes are ranked at the end. Visual changes need mock-ups before they're built (see the Decision log).

## By matter

| Matter | Shown now | Wrong or unclear |
|---|---|---|
| **Time** | "in the Year 731" in small print inside the map's title cartouche | The most important number on screen is the hardest to read |
| **Power** | Greatest crowns: five bars with share and vassal count | A crown's share counts its vassals, but vassals keep their own colors on the map, so a 32% crown looks like a small patch |
| **Wars** | Wars tab: two portraits, goal, "year 5", troops, fallen, general, supply | "Year 5" means the war's fifth year but reads like the calendar year. One ruler's portrait was an empty box. The numbers run together in one grey line, so the other side's supply line is easy to read as belonging to the side with no army |
| **Past wars** | List of pairs with years and outcome | Doesn't use the war names from story pass 1 ("the Fifth Krash Rising") |
| **Empires and vassals** | Vassals' names in italics; vassal count in the crowns band | No way to see at a glance who serves whom |
| **Peoples** | Peoples band: realms and land per race | Fine. The Races layer (key R) has no legend |
| **Faiths** | Faith layer behind a key; the Holy See only in a map label | No band for faiths, no sign of a realm's faith or Holy See outside the hover line |
| **Rulers** | Ruler card over the map; portraits in war cards | The card covers part of the map and stays while paused |
| **Breakups and risings** | Headline banner, chronicle, red seams on the map | Chronicle lines are cut off with "…". "The High Court of Elothe is no more: it is a Court again" is hard to parse |
| **A single realm** | Hover line under the bands | Clicking a realm does nothing. The hover line mixes story facts with debug numbers (moisture 0.69, capacity 0.24, rival −1.00), and it keeps showing the last cell after the mouse leaves the map |
| **Map layers** | Keys listed in a two-line hint (C, N, R, A, M, T, H, E, W, P, V) | The layers are hard to discover and have no legend on screen |
| **Your realm (Play)** | Play tab: pick a people, then a realm | Not reviewed in depth this time |

## Ranked fixes

**A. Information that is wrong or misleading** (built 2026-11-29)
1. War cards say "Fifth year"; the war's name sits under the two faces. The empty portrait came from redrawing the list every year at speed before a new image could load, so drawn faces are now kept and reused (`drawnFaces`). The "Supplied" line was the other side's: the column layout made it hard to tell. Fixed 2026-12-01: each war is now a ledger with one column per side (SPEC §5.4w).
2. Past wars show the war names ("The Fifth Krash Rising").
3. Hover line: back to the key list when the mouse leaves the map. Unrest and devastation read as percentages; the raw numbers (development, moisture, capacity, pop, rival's opinion…) show only with the cells layer on (key C). A Holy See is named.
4. Title-change line: "Elothe shrinks from a High Court to a Court."

**B. The important things are hard to find** (built 2026-12-01 from mock-ups, SPEC §5.4v; the user's pick in brackets)
5. A large year [in the map's title panel, not the playback bar].
6. A row of layer buttons with a small legend for what's on, instead of the hint line. Keys still work; a "?" opens the key list [a "Color by / Show" row].
7. A crown's reach on the map [vassal land hatched in its overlord's color, not ringed].
8. Ruler card [moved into the side panel, with a note beside it; not docked small or faded]. The versus screen is unchanged: it already sits below the map when there's room.
9. Click a realm for its card [both: a note on the map and a Realm tab in the side panel].

**C. Layout** (mock-ups first)
10. A Faiths column beside Peoples: each faith's share of all people and its realms.
11. Chronicle lines wrap to a second line instead of being cut off. (Built 2026-12-01 with the atlas look, SPEC §5.4w.)
12. Use the side panel's empty space (Wars at peace is one line) for the realm card.

**D. One look** (built 2026-12-01, SPEC §5.4w; the user chose "Folio" from the archived [Folio mockup](https://github.com/frozenheat23/Realm_Forge/blob/4078897604004af8c3bf78be33ddf08da018cf6e/docs/mockups/ui-parchment.html))
13. Everything around the map as one open atlas: parchment pages in a leather binding, ink and red-ink colors, the map's own letters, a title rail with Atlas and View menus, wars as ledgers.

**E. Following the action at 5–10×** (review of 2026-12-20 at 5×, 10× and 20×; built the same day from mock-ups, the user's pick in brackets)
14. A 10× speed between 5× and 20×.
15. Armies hard to see at whole-map zoom: the parchment tents read as mountains [banners in the realm's color, about twice the size; battle swords bolder and red on parchment; no lingering battle marks].
16. War rows reordered every year, so clicks hit the wrong war [one compact row per war, oldest first, with its latest news; only the followed war opens its ledger; a war that just ended stays three seconds, marked *Over*].
17. Battles weren't named where they happened [a paper callout on the map for a capital or city taken, a rout, or a war's bloodiest battle so far; not a ticker under the map].
18. Playback paused without saying why: the reason now shows beside the speed buttons.
19. The versus screen covered the middle of the map: it now covers the ruler card at the top of the side panel.
Still open from that review: following a war frames both capitals rather than the fighting; wars that go years without a battle; casualty totals that look too high; the report's flat score line.
