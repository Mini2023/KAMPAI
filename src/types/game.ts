export type BartenderId = 'aoi' | 'vexy' | 'nyx';

export type BartenderPose =
  | 'idle'
  | 'mixing'
  | 'serve_3star'
  | 'serve_4star'
  | 'serve_5star'
  | 'refused';

export type Rarity = 3 | 4 | 5;

export type AgeMode = '16+' | '18+';

export type DrinkCategory = 'spirit' | 'light' | 'mixer';

export interface RawDrink {
  id: string;
  name: string;
  category: DrinkCategory;
  emoji: string;
  /** Minimum legal purchase age in Germany (JuSchG § 9): 16 for fermented/mixers, 18 for distilled spirits */
  minAge: 16 | 18;
  /** Flavor tags used by the mixology brain to know what pairs well vs what's cursed */
  tags: string[];
  /** Approximate alcohol strength: 0 (mixer), 1 (light), 2 (wine/mead/sake/liqueur), 3 (spirit) */
  strength: 0 | 1 | 2 | 3;
  isCustom?: boolean;
}

export interface BartenderDialogue {
  welcome: string[];
  mixing: string[];
  serve3: string[];
  serve4: string[];
  serve5: string[];
  weirdMix: string[];
  fakeOut: string[];
  refused: string[];
  drank: string[];
  punishmentDone: string[];
  chickenedOut: string[];
  onTheHouse: string[];
}

export interface BartenderProfile {
  id: BartenderId;
  name: string;
  kanji: string;
  title: string;
  tagline: string;
  styleBadge: string;
  /** Rarity weights summing to 100 (base before pity) */
  rarityWeights: Record<Rarity, number>;
  /** Probability [0..1] of rolling a weird/experimental mix on 4★ and 5★ pours */
  weirdMixChance: {
    4: number;
    5: number;
  };
  /** Multiplier for pour intensity/boldness (1.0 = normal, 1.25 = ruthless) */
  intensityBias: number;
  /** Probability [0..1] of turning a rolled 5★ into a dramatic 3★ -> SHATTER -> 5★ fake-out */
  fakeOutChance: number;
  theme: {
    accent: string;
    accentSoft: string;
    secondary: string;
    glow: string;
    bgTop: string;
    bgBottom: string;
  };
  dialogue: BartenderDialogue;
}

export interface DrinkOrder {
  id: string;
  rarity: Rarity;
  /** If true, animate as 3★ first, then crack & shatter into 5★! */
  isFakeOut: boolean;
  /** True when the bartender brewed a chaotic/cursed combo like Beer + Vodka */
  isWeirdMix: boolean;
  /** Dramatic anime drink name, e.g. "Midnight Dragon's Breath" */
  animeName: string;
  /** Short Japanese stamp accent */
  kanjiTag: string;
  /** Ultra-clear instruction readable from across a table */
  instruction: string;
  /** Ingredient list from player's raw bottles */
  ingredients: RawDrink[];
  /** Bartender quip for this pour */
  bartenderLine: string;
  /** Optional funny subtitle / tasting note */
  tastingNote?: string;
}

export type PunishmentCategory = 'digital' | 'social' | 'mixed_group';

export interface Punishment {
  id: string;
  rarity: Rarity; // 3 = Chill, 4 = Spicy, 5 = Unhinged
  category: PunishmentCategory;
  title: string;
  text: string;
  kanjiTag: string;
  /** True if this punishment requires mixed gender / clothing / flirty context */
  requiresMixedGroup: boolean;
  /** Optional minimum age gate (e.g. 18 for clothing-removal dares) */
  minAge?: 16 | 18;
  isCustom?: boolean;
}

export interface CoasterOption {
  index: 0 | 1 | 2;
  punishment: Punishment;
  flipped: boolean;
}

export interface PlayerStats {
  id: string;
  name: string;
  turnsTaken: number;
  drinksAccepted: number;
  fiveStarsSurvived: number;
  weirdMixesSurvived: number;
  refusals: number;
  punishmentsCompleted: number;
  chickenedOut: number;
  /** Rough drink points for fun awards (3★=1, 4★=2, 5★=3, double=4) */
  courageScore: number;
}

export interface GameConfig {
  ageMode: AgeMode;
  bartenderId: BartenderId;
  selectedDrinkIds: string[];
  customDrinks: RawDrink[];
  players: { id: string; name: string }[];
  allowMixedGroupPunishments: boolean;
  customPunishments: Punishment[];
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

export type TurnPhase =
  | 'ready'          // Waiting for current player to tap POUR
  | 'mixing'         // Bartender shaking / brewing animation
  | 'gacha_reveal'   // Dramatic 3★ / 4★ / 5★ reveal (+ optional fake-out shatter!)
  | 'drink_card'     // Showing the huge drink card with DRINK / REFUSE buttons
  | 'refused_pick'   // Player refused -> 3 face-down anime coasters to choose from
  | 'punishment'     // Flipped coaster punishment with DONE / CHICKEN OUT buttons
  | 'double_down'    // Player chickened out of punishment -> must take original drink + extra sip!
  | 'on_the_house';  // Rare group toast event — everyone raises their glass!

export type AppScreen = 'setup' | 'playing' | 'receipt';

export interface TurnLogEntry {
  round: number;
  playerId: string;
  playerName: string;
  orderName: string;
  rarity: Rarity;
  isWeirdMix: boolean;
  outcome: 'drank' | 'punished' | 'chickened_out' | 'on_the_house';
  punishmentTitle?: string;
  punishmentRarity?: Rarity;
}

export interface ActiveSession {
  ageMode: AgeMode;
  bartenderId: BartenderId;
  drinks: RawDrink[];
  players: PlayerStats[];
  currentPlayerIndex: number;
  roundNumber: number;
  turnsCompleted: number;
  /** Consecutive turns without a 5★ pull — increases 5★ pity odds! */
  pityCounter: number;
  /** Cooldown turns until next "On the House" group event can occur */
  turnsSinceGroupToast: number;
  phase: TurnPhase;
  currentOrder: DrinkOrder | null;
  coasters: CoasterOption[];
  selectedCoasterIndex: number | null;
  bartenderSpeech: string;
  bartenderPose: BartenderPose;
  usedPunishmentIds: string[];
  history: TurnLogEntry[];
  startedAt: number;
}

export type ShoppingVibe = 'balanced' | 'budget' | 'alchemy' | 'ruthless';

export interface ShoppingListItem {
  drink: RawDrink;
  quantityLabel: string;
  aisleHint: string;
  role: 'base' | 'mixer' | 'bonus';
  reason: string;
}

export interface ShoppingListPlan {
  id: string;
  ageMode: AgeMode;
  vibe: ShoppingVibe;
  title: string;
  kanji: string;
  subtitle: string;
  groupSize: number;
  budgetHint: string;
  items: ShoppingListItem[];
  unlockedMixes: { name: string; ingredientsText: string; vibeTag: string }[];
  hydrationTip: string;
}
