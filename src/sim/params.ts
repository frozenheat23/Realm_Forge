// Tunable numbers for the yearly simulation. See docs/PARAMS.md for what each one does.
// They live in one object (not separate constants) so the settings panel can change them live.

export const SIM = {
  // --- Population ---
  POP_GROWTH: 0.02,
  /** Population a newly claimed cell starts with, as a share of its capacity. */
  NEW_CELL_POP_FRACTION: 0.05,

  // --- Totals ---
  STRENGTH_POP_EXP: 0.8,

  // --- Stability ---
  STAB_RECOVERY: 0.02,
  ADMIN_CAP_BASE: 120,
  OVEREXT_K: 0.000012,
  /** Extra land a brand-new nation can rule, as a multiple of its normal cap. */
  VIGOR_BONUS: 120,
  /** Years for that extra to fade to ~37%. */
  VIGOR_YEARS: 250,
  WEARINESS_STAB_K: 0.01,
  /** Travel cost from the capital at which control falls to ~37%. */
  CONTROL_RANGE: 50,
  /** Control of cells the capital can't reach over its own land. */
  CONTROL_ISLAND: 0.2,
  /** Average control below which stability suffers. */
  CONTROL_FREE: 0.5,
  /** Stability lost per year per point of average control below CONTROL_FREE. */
  CONTROL_STAB_K: 0.02,
  WEARINESS_GAIN: 0.02,
  WEARINESS_DECAY: 0.05,
  /** Share of foreign-race population a nation can hold before it hurts stability. */
  FOREIGN_FREE: 0.2,
  /** Stability lost per year at 100% foreign population (divided by the ruler's tolerance). */
  FOREIGN_K: 0.02,

  // --- Land (unrest, devastation, ownership) ---
  /** Unrest a cell jumps to (at least) when captured. */
  UNREST_CONQUEST: 0.2,
  /** Unrest gained per year × (1 − control). Must beat UNREST_DECAY for weak control to matter. */
  UNREST_CONTROL_K: 0.05,
  /** Unrest gained per year when ruled by another race (÷ ruler's tolerance). */
  UNREST_FOREIGN_K: 0.01,
  /** Unrest gained per year under rulers of your race but another culture (÷ ruler's tolerance). */
  UNREST_KIN_K: 0.004,
  /** Unrest gained per year × fervor among people of a faith not the ruler's (÷ ruler's tolerance). */
  UNREST_FAITH_K: 0.004,
  /** Unrest gained per year × devastation. */
  UNREST_DEVASTATION_K: 0.02,
  /** Unrest gained per year while occupied by an enemy. */
  UNREST_OCCUPIED: 0.05,
  /** Unrest gained per year in a nation at zero stability (fades to 0 at REBEL_THRESHOLD). */
  UNREST_CRISIS_K: 0.04,
  /** Unrest lost per year (doubled in core land). */
  UNREST_DECAY: 0.02,
  /** Years of ownership before a cell counts as core land. */
  CORE_YEARS: 50,
  /** Devastation added when a cell changes hands in war. */
  DEVASTATION_CAPTURE: 0.5,
  /** Share of devastation healed per year. */
  DEVASTATION_HEAL: 0.05,
  /** Capacity lost at full devastation. */
  DEVASTATION_CAP_LOSS: 0.5,
  /** Yearly development gain in ideal conditions (full, fully controlled, undamaged land). */
  DEV_GROWTH: 0.005,
  /** Development lost per year × devastation. */
  DEV_DEVASTATION_LOSS: 0.05,
  /** Development a cell needs to become a village, town and city. */
  SETTLE_VILLAGE: 0.15,
  SETTLE_TOWN: 0.4,
  SETTLE_CITY: 0.7,
  /** Pop / capacity a town or city also needs. */
  SETTLE_MIN_POP_FRACTION: 0.6,
  /** A settlement only shrinks once development falls below its threshold × this (stops flicker). */
  SETTLE_DOWN_FACTOR: 0.8,
  /** Fewest cell-steps between two cities. */
  CITY_MIN_SPACING: 6,
  /** Total richness of one resource a nation needs for its full bonus. */
  RESOURCE_SATURATION: 2.0,
  /** How much more a race values a deposit of a resource it favors. */
  FAVORED_RESOURCE_VALUE: 2,

  // --- Culture and faith (SPEC §4.14) ---
  /** Yearly chance a cell copies its ruler's culture from a neighbor (× assimilation × control). */
  CULTURE_RATE: 0.05,
  /** Yearly chance the ruling people become the local majority on calm foreign core land, scaled by control. */
  PEOPLE_SETTLEMENT_RATE: 0.02,
  /** Cells this restless or worse keep their culture. */
  ASSIMILATE_MAX_UNREST: 0.3,
  /** Yearly chance a cell copies a neighbor's faith (× reach × conversion). */
  FAITH_RATE: 0.03,
  /** × that chance when the faith isn't the cell owner's. */
  FAITH_FOREIGN_SPREAD: 0.6,
  /** Unrest at which land can turn to the Old Gods by itself. */
  OLD_GODS_MIN_UNREST: 0.8,
  /** Yearly chance of that, per cell. */
  OLD_GODS_SPARK: 0.0005,
  /** Old Gods reach × (1 + this × the cell's unrest). */
  OLD_GODS_UNREST_REACH: 3,
  /** × Old Gods spread into elf cells. */
  OLD_GODS_ELF_SPREAD: 0.2,
  /** A rival faith must be the realm's biggest and hold this share of its people before the realm may adopt it. */
  FAITH_MAJORITY: 0.35,
  /** Yearly chance of adopting it. */
  FAITH_ADOPT: 0.05,
  /** Opinion ± between nations of one or different faiths (× their average fervor). */
  FAITH_OPINION: 0.1,
  /** Holy See (docs/systems/faith.md): share of a realm's people who must hold its faith before its priests may take the throne. */
  HOLY_SEE_SHARE: 0.8,
  /** Years after a great Prophet's reign ends that the priests may still take the throne. */
  HOLY_SEE_YEARS: 30,
  /** Yearly chance the AI hands the throne to the priests while it may. */
  HOLY_SEE_CHANCE: 0.03,
  /** A Holy See whose faith falls below this share of its people is ruled by a crown again. */
  HOLY_SEE_END_SHARE: 0.5,
  /** × a Holy See's stability recovery: the faithful obey. */
  HOLY_SEE_RECOVERY: 1.3,
  /** × unrest from people of another faith in a Holy See: heretics are not tolerated. */
  HOLY_SEE_HERESY: 2,
  /** × the chance a Holy See's succession turns into a crisis: the priests choose, so there is no heir to fight over. */
  HOLY_SEE_CRISIS: 0.3,

  // --- Expansion ---
  EXPANSION_RATE: 0.1,

  // --- War ---
  WAR_BASE_PROB: 0.006,
  /** Misjudgment (M18): each year a nation's estimate of its strength against a rival is off by up to × e^±INTEL_ERROR. */
  INTEL_ERROR: 0.7,
  /** × INTEL_ERROR when the rival is of another race: strangers are harder to judge. */
  INTEL_FOREIGN: 1.5,
  WAR_STRENGTH_EXP: 2.25,
  /** Ceiling on the yearly chance a pair goes to war, however lopsided they are. */
  WAR_MAX_PROB: 0.3,
  MAX_WARS_PER_NATION: 2,
  DEFENDER_BONUS: 1.2,
  PEACE_SCORE: 400,
  /** Score a war must reach to have a winner when it ends. Below this it is a white peace. */
  WIN_SCORE: 30,
  WEARINESS_PEACE: 0.9,
  /** Underdog defense (M18): score to the defender for each year the attacker holds none of what it came for. */
  HOLD_SCORE: 10,
  /** × WEARINESS_GAIN for a nation that is only defending: people tire slower fighting for their homes. */
  DEFEND_WEARINESS: 0.25,
  MAX_WAR_YEARS: 25,
  /** Peace offers (M18 part 3): yearly chance a side losing by WIN_SCORE or more sues for peace (× 1 + its weariness). */
  SUE_PROB: 0.05,
  /** Chance the winning side accepts terms, + its war weariness. */
  ACCEPT_PROB: 0.2,
  /** Playing a nation (M20): war weariness at which the player's "when war-weary" policies take effect. */
  PLAYER_WEARY: 0.6,
  TRUCE_YEARS: 10,
  /** War chance × (1 + this × value of the best enemy cell on the border). */
  WAR_VALUE_K: 0.5,
  /** How long land lost to another nation can be claimed back. */
  CLAIM_YEARS: 100,
  /** × war chance against a nation holding land you lost within CLAIM_YEARS. */
  CLAIM_WAR_BONUS: 2.0,

  // --- Armies (SPEC §4.13) ---
  /** Most soldiers a nation can keep, as a share of its militaryPop. */
  LEVY_SHARE: 0.08,
  /** Share of the gap to the cap refilled per year (× 0.5 + stability). */
  LEVY_REFILL: 0.25,
  /** × LEVY_REFILL for a nation defending in a war: the invaded rally to the banners. */
  RALLY_REFILL: 2,
  /** War weariness gained per share of the cap lost in battle. */
  WEARINESS_LOSS_K: 0.25,
  /** Share of the reserve raised into a new army (split between wars still without one). */
  MOBILIZE_SHARE: 0.8,
  /** Share of the reserve sent each year to armies in supply. */
  REINFORCE_RATE: 0.3,
  /** Smallest army worth raising; smaller ones go home. */
  MIN_ARMY_SIZE: 0.03,
  /** War steps (seasons) per year. */
  CAMPAIGN_STEPS: 4,
  /** Move points per step. Grassland costs 1; an army can always enter one cell per step. */
  ARMY_MOVE: 4,
  /** How far past the border armies look for rich cells to march on. */
  RAID_RANGE: 5,
  /** Steps within which an army goes after an enemy army. */
  ENGAGE_RANGE: 6,
  /** Estimated power ratio, including enemy ground and the general's confidence, required to seek battle. */
  ENGAGE_RATIO: 0.8,
  /** Error in scouting enemy effective power: a multiplier between e^-this and e^+this, stable within a year. */
  ENGAGE_INTEL_ERROR: 0.4,
  /** Below this morale an army falls back to its own settlement. */
  RETREAT_MORALE: 0.4,
  /** Size lost per season outside supply (× 2 in desert, tundra, ice and mountains). */
  ARMY_ATTRITION: 0.03,
  /** Maximum controlled-cell links from a campaign position to unoccupied friendly land. */
  SUPPLY_RANGE: 6,
  /** Maximum share of food needs met by local population on undamaged land. */
  FORAGE_SHARE: 0.5,
  /** Morale lost per season at complete shortage (scaled by foraging). */
  SUPPLY_MORALE_LOSS: 0.06,
  /** Defender's power per settlement level. */
  FORT_BONUS: 0.15,
  MORALE_LOSS: 0.25,
  MORALE_GAIN: 0.1,
  /** Morale regained per season on supplied, unoccupied home/allied land. */
  MORALE_RECOVERY: 0.15,
  /** Below this morale an army is destroyed. */
  ROUT_MORALE: 0.15,
  /** Share of a routed army's soldiers who get back to the reserve. */
  ROUT_RETURN: 0.75,
  /** People lost at a battle site. */
  BATTLE_POP_LOSS: 0.1,
  DEVASTATION_BATTLE: 0.3,
  /** Devastation per enemy cell an army marches through. */
  DEVASTATION_MARCH: 0.05,
  /** Seasons to occupy an empty cell (× defensibility). */
  SIEGE_STEPS: 0.5,
  /** Open land beside a captured open cell that falls with it, in steps: how wide an advancing front is. 0 = only the cell itself. */
  FRONT_SWEEP_STEPS: 2,
  /** Open land that follows a besieged city, in steps inside its district. Zero uses the old town rule. */
  CITY_SURRENDER_STEPS: 2,
  /** Extra siege time per settlement level. */
  SIEGE_SETTLEMENT_K: 1.5,
  CAPITAL_SIEGE_MULT: 2,
  /** Local population standing for a settlement's resistance; not a second field army. */
  SIEGE_GARRISON_SHARE: 0.1,
  /** Progress repaired per season when no unopposed besieger maintains pressure. */
  SIEGE_RECOVERY: 0.2,
  /** Estimated advantage needed before a general chooses a costly assault. */
  SIEGE_ASSAULT_RATIO: 3,
  /** Share of the attacking army lost in an assault, successful or not. */
  SIEGE_ASSAULT_LOSS: 0.12,
  /** Generals (M18 part 3): a new general's skill is between e^-this and e^+this. */
  GENERAL_SPREAD: 0.3,
  /** Each battle a general wins adds this share to their skill, up to GENERAL_MAX_WINS wins. */
  GENERAL_WIN_BONUS: 0.05,
  GENERAL_MAX_WINS: 10,
  /** Wins that make a general famous (their deeds reach the log). */
  GENERAL_FAMOUS: 30,
  /** Chance the losing army's general dies in a battle, and when the army is destroyed. */
  GENERAL_DEATH: 0.05,
  GENERAL_DEATH_ROUT: 0.3,
  /** Years a general serves before retiring. */
  GENERAL_CAREER: 30,
  /** Score for winning a battle, and extra for destroying the enemy army. */
  BATTLE_SCORE: 4,
  ROUT_SCORE: 6,
  /** Score per enemy cell occupied. */
  SCORE_PER_OCCUPIED: 3,
  /** Score for holding the enemy capital. */
  CAPITAL_SCORE: 20,
  /** Goal cells count this many times over in the score. */
  GOAL_SCORE_MULT: 2,
  /** Chance a war without a claim is a raid (× ruling race aggression). */
  RAID_CHANCE: 0.15,
  /** Most provinces one conquest aims for. A war aims for one per whole time the attacker outmatches the defender. */
  CONQUEST_MAX_PROVINCES: 8,
  /** How many times stronger an attacker must be to march on the enemy capital and make the nation its vassal. */
  SUBJUGATE_RATIO: 1,
  /** Vassals (docs/systems/vassalage.md): × the AI's chance to declare independence when its overlord's ruler is crowned. */
  INDEPENDENCE_CHANCE: 4,
  /** Empire cycle (docs/systems/empire-cycle.md): the same, for each year its overlord is weak (lost a war lately, unstable, or at war elsewhere). */
  INDEPENDENCE_WEAK_CHANCE: 0.3,
  /**
   * How a rising ends when neither side clearly won: the vassal goes free if the war's score (positive = the vassal ahead)
   * is above minus this. 30 (= WIN_SCORE): free unless the overlord clearly won. 0: free only if ahead. -30: free only by a clear win.
   */
  RISING_HOLD_SCORE: 30,
  /** An overlord counts as weak for this many years after losing a war. */
  HUMBLED_YEARS: 5,
  /** An overlord with stability below this counts as weak. */
  WEAK_STABILITY: 0.35,
  /** Chance the AI takes a whole realm whose capital it holds, rather than making it a vassal (× the race's aggression²). */
  ANNEX_CHANCE: 0.8,
  /** How many times stronger (its crown against the loser's) a winner must be to demand submission without the capital. */
  VASSAL_DEMAND_RATIO: 2,
  /** Chance the AI then demands it (÷ the race's aggression: gentle races prefer vassals to land). */
  VASSAL_DEMAND_CHANCE: 0.15,
  /** Occupied non-goal cells a winner may also keep. */
  PEACE_EXTRA_CELLS: 150,
  /** Open country a beaten realm cedes beside the land it lost, in cells × how many times stronger the winner is. 0 = only what was conquered. */
  CESSION_CELLS: 6,
  /** The most that strength counts for when land is ceded. */
  CESSION_MAX_RATIO: 5,
  /** Tidy borders (SPEC §4.17): passes in which a peace straightens the line between the two realms. 0 = off. */
  BORDER_ROUNDS: 3,
  /** Biggest piece of cut-off land that joins the realm around it. 0 = off. */
  POCKET_MAX_CELLS: 12,
  /** Minimum age of every cell’s current ownership for year-end pocket absorption. */
  POCKET_YEARS: 10,
  /** Stability the loser of a raid loses and the winner gains. */
  RAID_TRIBUTE: 0.1,
  /** Rebel army size as a share of the rebel region's people × martial. The old nation loses this share of its reserve. */
  REBEL_LEVY: 0.1,
  /** Chance the old nation fights at once to take the rebels back. */
  REBEL_WAR_PROB: 0.5,
  /** A battle is named after a city at most this many steps away. Only changes the log text. */
  BATTLE_NAME_RANGE: 3,
  /** Base share of the loser's soldiers lost in a battle (× power ratio). */
  BATTLE_LOSS: 0.25,
  /** Most of an army one battle can kill. */
  BATTLE_MAX_LOSS: 0.6,
  /** Winner's losses relative to the loser's (÷ power ratio). */
  WINNER_LOSS_SHARE: 0.4,

  // --- Diplomacy ---
  /** Share of the gap to its target that opinion closes each year. */
  OPINION_DRIFT: 0.05,
  /** Opinion lost for sharing a border. */
  BORDER_FRICTION: 0.1,
  /** Opinion gained while both fight the same enemy. */
  SHARED_ENEMY_BONUS: 0.5,
  /** Opinion lost while at war with each other. */
  WAR_OPINION_PENALTY: 0.5,
  /** Instant opinion drop when war is declared (a grudge that fades). */
  WAR_OPINION_HIT: 0.3,
  /** Opinion between rebels and the nation they broke from. */
  REBEL_OPINION: -0.6,
  /** War chance × (1 − opinion × this): hatred raises it, friendship lowers it. */
  OPINION_WAR_K: 1.0,
  ALLIANCE_MIN_OPINION: 0.15,
  ALLIANCE_BREAK_OPINION: 0.05,
  ALLIANCE_PROB: 0.05,
  MAX_ALLIES: 2,
  /** Each side's yearly chance of letting a pact lapse grows by this much for every year without a shared enemy (× race `fickleness`). */
  PACT_FADE: 0.00005,
  /** Chance a new ruler breaks each of the realm's pacts on taking the throne (× race `fickleness`). */
  NEW_RULER_BREAK: 0.03,
  /** A great Schemer is this many times as likely to break a pact on taking the throne. */
  GREAT_SCHEMER_BREAK: 2,
  /** Opinion falls to at most this when a pact is broken, so the pair doesn't ally again at once. */
  PACT_BROKEN_OPINION: 0,
  /** Chance an ally bordering the attacker joins to defend its partner. */
  ALLY_DEFEND_PROB: 0.8,
  /** Chance an ally bordering the target joins its partner's attack. */
  ALLY_ATTACK_PROB: 0.4,

  // --- Rebellion ---
  REBEL_THRESHOLD: 0.15,
  REBEL_PROB: 0.03,
  /** Total unrest of a nation's land at which the yearly revolt chance equals REBEL_PROB. */
  REBEL_RESTLESS_CELLS: 300,
  /** Chance each revolt sets off another in the same nation that year. */
  REBEL_SPREAD: 0.3,
  /** Most revolts one nation can have in a year. */
  REBEL_MAX_SPREAD: 5,
  REBEL_MIN_CAPITAL_DIST: 5,
  REBEL_MAX_CELLS: 40,
  REBEL_START_STABILITY: 0.6,

  // --- Rulers and dynasties ---
  /** Chance a ruler is great (× the race's odds for the type). */
  GREAT_RULER_CHANCE: 0.05,
  /** A realm this many cells big is twice as likely to have a great ruler. */
  GREAT_AREA: 200,
  GREAT_CONQUEROR_POWER: 1.5,
  GREAT_CONQUEROR_WAR: 2,
  /** × the land a Conqueror's realm can rule well: size strains it less while the Conqueror reigns, and the strain returns at the death. */
  GREAT_CONQUEROR_CAP: 2,
  /** × the chance a Conqueror holding the enemy capital swallows the whole realm instead of taking a vassal. */
  GREAT_CONQUEROR_ANNEX: 4,
  /** 1: a Conqueror's war of conquest has one goal, the enemy capital, so its army marches for the throne. 0: it picks provinces like anyone. */
  GREAT_CONQUEROR_THRONE: 1,
  GREAT_LAWGIVER_CAP: 2,
  GREAT_LAWGIVER_CALM: 1.5,
  GREAT_BUILDER_DEV: 2,
  GREAT_PROPHET_SPREAD: 3,
  /** Stability a Schemer's most hated neighbor loses each year. */
  GREAT_SCHEMER_STAB: 0.01,
  /** Chance the same dynasty keeps the throne when a reign ends. */
  HEIR_CHANCE: 0.75,
  /** Stability lost when a dynasty ends. */
  DYNASTY_STAB_HIT: 0.05,
  /** Chance of a crisis at any handover of power (× the race's `succession`). */
  CRISIS_BASE: 0.01,
  /** A nation this many cells big has twice the crisis chance. */
  CRISIS_AREA: 400,
  /** × crisis chance when the ruler who died was great. */
  CRISIS_GREAT: 3,
  CRISIS_STAB_HIT: 0.3,
  /** Cells a nation needs for a crisis to become a civil war. */
  CIVIL_WAR_MIN_AREA: 100,
  /** One pretender for every this many cells. */
  CIVIL_WAR_CELLS_PER_SPLIT: 150,
  CIVIL_WAR_MAX_SPLITS: 4,
  /** Largest share of the land one pretender can take. */
  CIVIL_WAR_SHARE: 0.25,
  /** Multiplier on local unrest times the square root of the heartland's population share. */
  FAITH_CLAIM_SUPPORT: 1.05,
  /** Multiplier at a succession with no heir. */
  FAITH_CLAIM_DISPUTED: 2,

  // --- Collapse ---
  MIN_AREA: 6,
  CAPITAL_LOSS_STAB_HIT: 0.3,

  // --- Emergence ---
  EMERGENCE_PROB: 0.01,
  EMERGENCE_MIN_REGION: 30,
  /** Cells a newly emerged nation starts with (keep it at least MIN_AREA so it survives). */
  EMERGENCE_CORE_SIZE: 8,
};

/** Men shown per soldier unit, on banners and in the log. Only changes the text. */
export const ARMY_MEN_PER_UNIT = 20000;

// Odds (M17, docs/systems/sandbox.md). They never change history, so they stay out of SIM and saves.
/** Possible futures run for one odds question. 20 can tell 90% from 50%, not 55% from 50%. */
export const ODDS_RUNS = 20;
/** Years each future runs, unless the question is only about a war that ends sooner. */
export const ODDS_YEARS = 50;

export type SimParams = typeof SIM;
export type SimParamName = keyof SimParams;

/** The starting values, kept so the settings panel can reset. */
export const SIM_DEFAULTS: Readonly<SimParams> = { ...SIM };
