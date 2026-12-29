import { BARTENDERS, pickBartenderLine } from '../data/bartenders';
import { isDrinkAllowedForAgeMode } from '../data/drinks';
import type {
  AgeMode,
  BartenderDialogue,
  BartenderId,
  BartenderProfile,
  DrinkOrder,
  Rarity,
  RawDrink,
} from '../types/game';

export interface GenerateDrinkOrderParams {
  ageMode?: AgeMode;
  bartenderId: BartenderId;
  availableDrinks: RawDrink[];
  pityCounter: number;
  roundNumber: number;
  /** Optional recent order names from session history to prevent back-to-back repeats */
  recentOrderNames?: string[];
  rng?: () => number;
}

export interface RarityMeta {
  label: string;
  drinkKanji: string;
  punishmentLabel: string;
  punishmentKanji: string;
  stars: string;
}

const RARITY_META: Record<Rarity, RarityMeta> = {
  3: {
    label: 'CHILL',
    drinkKanji: '常連',
    punishmentLabel: 'CHILL',
    punishmentKanji: '軽罰',
    stars: '★★★',
  },
  4: {
    label: 'SPICY',
    drinkKanji: '特選',
    punishmentLabel: 'SPICY',
    punishmentKanji: '激辛',
    stars: '★★★★',
  },
  5: {
    label: 'LEGENDARY',
    drinkKanji: '極上',
    punishmentLabel: 'UNHINGED',
    punishmentKanji: '禁断',
    stars: '★★★★★',
  },
};

export function getRarityMeta(rarity: Rarity): RarityMeta {
  return RARITY_META[rarity];
}

export function shouldTriggerOnTheHouse(
  turnsCompleted: number,
  turnsSinceGroupToast: number,
  rng: () => number = Math.random,
): boolean {
  if (turnsCompleted < 3) {
    return false;
  }
  if (turnsSinceGroupToast < 6) {
    return false;
  }
  return rng() < 0.14;
}

// ============================================================================
// Internal helpers
// ============================================================================

function pickOne<T>(items: readonly T[], rng: () => number): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}

function hasTag(drink: RawDrink, tag: string): boolean {
  return drink.tags.includes(tag);
}

function hasAnyTag(drink: RawDrink, tags: readonly string[]): boolean {
  return tags.some((tag) => drink.tags.includes(tag));
}

const FRIENDLY_PAIRS: ReadonlyArray<readonly [string, string, number]> = [
  ['tonic-friendly', 'tonic', 6],
  ['cola-friendly', 'cola', 5],
  ['banana-friendly', 'banana', 6],
  ['elderflower-friendly', 'elderflower', 6],
  ['wildberry-friendly', 'wildberry', 6],
  ['sparkling-friendly', 'sparkling', 5],
  ['peach-friendly', 'peach', 5],
  ['malt-friendly', 'malt', 5],
  ['energy-friendly', 'energy', 5],
  ['ginger-friendly', 'ginger', 5],
  ['citrus-friendly', 'citrus', 4],
  ['lemon-lime-friendly', 'lemon-lime', 4],
  ['apple-friendly', 'apple', 4],
  ['berry-friendly', 'berry', 4],
  ['dairy-friendly', 'dairy', 3],
];

interface SignatureMixDef {
  ids: readonly [string, string];
  name: string;
  kanji: string;
  note: string;
  ratio3: string;
  ratio4: string;
  ratio5: string;
  nyxRatio4?: string;
}

const SIGNATURE_MIXES: readonly SignatureMixDef[] = [
  // Authentic German 16+ Fermented Classics
  {
    ids: ['weizen', 'banana_juice'],
    name: 'Bananenweizen',
    kanji: '麦蕉',
    note: 'Iconic German banana wheat beer — creamy, smooth, zero regret.',
    ratio3: '3 smooth sips: Wheat Beer + splash of Banana Nectar',
    ratio4: 'Half glass Bananenweizen (70% Weizen + 30% Banana Nectar) — 4 big sips!',
    ratio5: 'Tall glass Bananenweizen — finish half the glass in 2 clean pulls!',
  },
  {
    ids: ['red_wine', 'cola'],
    name: 'Kalte Muschi (Korea)',
    kanji: '赤黒',
    note: 'Legendary German Red Wine + Cola — sweet, dark, and dangerously drinkable.',
    ratio3: '3 easy sips: 50/50 Red Wine + Cola',
    ratio4: 'Half glass Kalte Muschi (Red Wine + Cola) — 4 big sips!',
    ratio5: 'Heavy Kalte Muschi (75% Red Wine + 25% Cola) — finish half the glass!',
    nyxRatio4: 'Stiff 70/30 Kalte Muschi (heavy Red Wine + splash of Cola) — 4 bold sips',
  },
  {
    ids: ['beer', 'cola'],
    name: 'Diesel (Cola-Bier)',
    kanji: '黒麦',
    note: 'Classic German Pils + Cola — crisp, fizzy, and built for rapid rounds.',
    ratio3: '3 crisp sips: 50/50 Pils + Cola',
    ratio4: 'Half glass Diesel (Pils + Cola) — 4 steady sips!',
    ratio5: 'Tall Diesel pour (70% Pils + 30% Cola) — chug half the glass!',
  },
  {
    ids: ['weizen', 'cola'],
    name: 'Colaweizen',
    kanji: '黒白',
    note: 'Bavarian bar staple — smooth wheat beer meets fizzy cola.',
    ratio3: '3 smooth sips: Wheat Beer + Cola',
    ratio4: 'Half glass Colaweizen — 4 big sips!',
    ratio5: 'Tall Colaweizen — finish half the glass clean!',
  },
  {
    ids: ['beer', 'sprite'],
    name: 'Fresh Alster / Radler',
    kanji: '涼麦',
    note: 'Crisp DIY Radler — refreshing citrus cut for marathon nights.',
    ratio3: '3 refreshing sips: Pils + Lemon-Lime Soda',
    ratio4: 'Half glass DIY Radler (60% Pils + 40% Sprite) — 4 big sips!',
    ratio5: 'Tall Radler chug — finish half the glass in one smooth pull!',
  },
  {
    ids: ['prosecco', 'orange_juice'],
    name: 'Sekt-O (Anime Mimosa)',
    kanji: '朝光',
    note: 'Sparkling golden Sekt + Orange Juice — classy until round four.',
    ratio3: '3 fizzy sips: Prosecco + Orange Juice',
    ratio4: 'Half glass Sekt-O (65% Prosecco + 35% Orange Juice) — 4 smooth sips!',
    ratio5: 'Royal Sekt-O (80% Prosecco + splash of OJ) — down half the glass!',
    nyxRatio4: 'Heavy Mimosa (80% Prosecco + tiny splash OJ) — finish in 3 quick sips',
  },
  {
    ids: ['prosecco', 'wild_berry'],
    name: 'Berry Royale Spritz',
    kanji: '紅泡',
    note: 'Neon pink bubbly spritz — tastes like a VIP Tokyo lounge.',
    ratio3: '3 bubbly sips: Prosecco + Wild Berry Soda',
    ratio4: 'Half glass Berry Royale (Prosecco + Wild Berry) — 4 big sips!',
    ratio5: 'Tall Berry Royale (heavy Prosecco + Wild Berry) — drink half clean!',
  },
  {
    ids: ['prosecco', 'elderflower'],
    name: '16+ Hugo Spritz',
    kanji: '花泡',
    note: 'Zero spirits, 100% crisp floral Prosecco elegance.',
    ratio3: '3 crisp sips: Prosecco + dash of Elderflower',
    ratio4: 'Half glass Hugo Spritz (Prosecco + Elderflower) — 4 smooth sips!',
    ratio5: 'Grand Hugo (tall Prosecco + Elderflower) — finish half the glass!',
  },
  {
    ids: ['white_wine', 'sparkling_water'],
    name: 'Classic Weinschorle',
    kanji: '白泡',
    note: 'The undisputed German classic — crisp, hydrated, and effortless.',
    ratio3: '3 crisp sips: White Wine + Sparkling Water',
    ratio4: 'Half glass Weinschorle (70% White Wine + 30% Sparkling Water) — 4 sips!',
    ratio5: 'Tall Pfälzer Schorle (heavy White Wine + splash of fizz) — down half!',
  },
  {
    ids: ['white_wine', 'sprite'],
    name: 'Süße Weinschorle',
    kanji: '甘白',
    note: 'Sweet lemon-lime white wine spritz — dangerously smooth.',
    ratio3: '3 bright sips: White Wine + Lemon-Lime Soda',
    ratio4: 'Half glass Süße Schorle (White Wine + Sprite) — 4 big sips!',
    ratio5: 'Heavy Süße Schorle (75% Wine + Sprite) — finish half the glass!',
  },
  {
    ids: ['white_wine', 'elderflower'],
    name: 'Garden Hugo Wine',
    kanji: '庭花',
    note: 'Floral white wine spritz straight out of a summer anime festival.',
    ratio3: '3 floral sips: White Wine + Elderflower',
    ratio4: 'Half glass White Wine + Elderflower — 4 smooth sips!',
    ratio5: 'Tall Garden Hugo — finish half the glass clean!',
  },
  {
    ids: ['white_wine', 'wild_berry'],
    name: 'Summer Berry Wine',
    kanji: '苺白',
    note: 'Sweet tart berry wine spritz that vanishes fast.',
    ratio3: '3 juicy sips: White Wine + Wild Berry',
    ratio4: 'Half glass White Wine + Wild Berry — 4 big sips!',
    ratio5: 'Heavy Berry Wine (75% Wine + Wild Berry) — finish half the glass!',
  },
  {
    ids: ['prosecco', 'iced_tea'],
    name: 'Peach Bellini Spritz',
    kanji: '桃泡',
    note: 'Chilled bubbly Prosecco meets smooth Peach Iced Tea.',
    ratio3: '3 velvety sips: Prosecco + Peach Iced Tea',
    ratio4: 'Half glass Peach Bellini Spritz — 4 big sips!',
    ratio5: 'Double-bubbly Bellini (heavy Prosecco + Peach Tea) — down half!',
  },
  {
    ids: ['prosecco', 'energy'],
    name: 'Turbo Sekt',
    kanji: '電泡',
    note: 'Bubbles on bubbles with caffeine — hits way faster than expected.',
    ratio3: '3 electric sips: Prosecco + Energy Drink',
    ratio4: 'Half glass Turbo Sekt (Prosecco + Energy) — 4 bold sips!',
    ratio5: 'Overclocked Turbo Sekt (70% Prosecco + 30% Energy) — down half clean!',
  },
  {
    ids: ['cider', 'sparkling_water'],
    name: 'Sauer Gespritzter',
    kanji: '林檎',
    note: 'Frankfurt Apfelwein tradition — sharp, crisp, zero sweetness.',
    ratio3: '3 sharp sips: Cider / Apfelwein + Sparkling Water',
    ratio4: 'Half glass Sauer Gespritzter — 4 crisp sips!',
    ratio5: 'Tall Cider Spritz — down half the glass clean!',
  },
  {
    ids: ['cider', 'cola'],
    name: 'Cider-Cola Dark',
    kanji: '黒林',
    note: 'Caramelized apple-cola combo — unexpectedly addictive.',
    ratio3: '3 sweet sips: Cider + Cola',
    ratio4: 'Half glass Cider + Cola — 4 steady sips!',
    ratio5: 'Tall Cider-Cola — finish half the glass in 2 pulls!',
  },
  {
    ids: ['mead', 'beer'],
    name: 'Wikinger-Blut (Viking Blood)',
    kanji: '覇蜜',
    note: 'Honey Mead + Beer — legendary festival brew with serious punch!',
    ratio3: '3 hearty sips: Beer + generous splash of Mead (Met)',
    ratio4: 'Half glass Viking Blood (60% Beer + 40% Mead) — 4 bold sips!',
    ratio5: 'Full Viking Chalice (50/50 Beer + Mead) — finish half without blinking!',
    nyxRatio4: 'Heavy Viking Blood (50/50 Mead + Beer) — 4 ruthless sips',
  },
  {
    ids: ['mead', 'apple_juice'],
    name: 'Golden Honey Cider',
    kanji: '金蜜',
    note: 'Sweet medieval honey-apple nectar — smooth 16+ magic.',
    ratio3: '3 golden sips: Mead (Met) + Apple Juice',
    ratio4: 'Half glass Mead + Apple Juice — 4 smooth sips!',
    ratio5: 'Heavy Honey Gold (75% Mead + Apple Juice) — down half the glass!',
  },
  {
    ids: ['mead', 'ginger_beer'],
    name: 'Spiced Mead Mule',
    kanji: '姜蜜',
    note: 'Sweet honey wine sliced cleanly by spicy ginger.',
    ratio3: '3 zesty sips: Mead + Ginger Ale/Beer',
    ratio4: 'Half glass Spiced Mead Mule — 4 bold sips!',
    ratio5: 'Heavy Mead Mule (70% Mead + Ginger) — finish half clean!',
  },
  {
    ids: ['red_wine', 'orange_juice'],
    name: 'Quick Table Sangria',
    kanji: '紅果',
    note: 'Instant backyard Sangria straight from two bottles.',
    ratio3: '3 fruity sips: Red Wine + Orange Juice',
    ratio4: 'Half glass Quick Sangria (Red Wine + OJ) — 4 big sips!',
    ratio5: 'Heavy Sangria (75% Red Wine + OJ) — finish half the glass!',
  },
  {
    ids: ['fruit_wine', 'sprite'],
    name: 'Festival Bowle Spritz',
    kanji: '祭果',
    note: 'Bright, fizzy German fruit-wine bowle — pure summer party energy.',
    ratio3: '3 sweet sips: Fruit Wine + Lemon-Lime Soda',
    ratio4: 'Half glass Festival Bowle — 4 easy sips!',
    ratio5: 'Tall Festival Bowle (heavy Fruit Wine + Sprite) — down half!',
  },
  {
    ids: ['sake', 'tonic'],
    name: 'Tokyo Sake Sonic',
    kanji: '酒響',
    note: 'Chilled fermented rice wine + crisp tonic — clean anime izakaya craft.',
    ratio3: '3 crisp sips: Sake + Tonic Water',
    ratio4: 'Half glass Tokyo Sake Sonic (50/50 Sake + Tonic) — 4 smooth sips!',
    ratio5: 'Heavy Izakaya Sake Sonic (75% Sake + Tonic) — down half!',
    nyxRatio4: 'Stiff 70/30 Sake + Tonic — sharp, clean, 4 sips',
  },
  {
    ids: ['sake', 'ginger_beer'],
    name: 'Shibuya Sake Mule',
    kanji: '渋谷',
    note: 'Crisp Japanese rice wine electrified by spicy ginger.',
    ratio3: '3 smooth sips: Sake + Ginger Beer',
    ratio4: 'Half glass Shibuya Sake Mule — 4 bold sips!',
    ratio5: 'Heavy Sake Mule (70% Sake + Ginger) — finish half clean!',
  },
  {
    ids: ['sake', 'orange_juice'],
    name: 'Sakura Sunrise',
    kanji: '桜陽',
    note: 'Bright citrus meets silky Japanese rice wine.',
    ratio3: '3 bright sips: Sake + Orange Juice',
    ratio4: 'Half glass Sakura Sunrise (Sake + OJ) — 4 smooth sips!',
    ratio5: 'Strong Sakura Sunrise (70% Sake + OJ) — down half!',
  },
  // Iconic 18+ Classics
  {
    ids: ['whiskey', 'cola'],
    name: 'Midnight Whiskey Cola',
    kanji: '琥珀',
    note: 'Timeless late-night classic — never misses.',
    ratio3: '3 smooth sips: light Whiskey + Cola',
    ratio4: 'Half glass Whiskey Cola (smooth craft ratio)',
    ratio5: 'Strong 50/50 Whiskey Cola — finish half the glass!',
  },
  {
    ids: ['gin', 'tonic'],
    name: 'Neon Gin & Tonic',
    kanji: '翠氷',
    note: 'Botanical, crisp, and ice-cold.',
    ratio3: '3 crisp sips: light Gin + Tonic Water',
    ratio4: 'Half glass Gin & Tonic — clean finish!',
    ratio5: 'Heavy Gin & Tonic (double pour) — finish half the glass!',
  },
  {
    ids: ['gin', 'wild_berry'],
    name: 'Tokyo Berry Gin',
    kanji: '紅翠',
    note: 'Sweet wild berry cutting through sharp botanicals.',
    ratio3: '3 juicy sips: light Gin + Wild Berry',
    ratio4: 'Half glass Gin Wild Berry — smooth & sweet!',
    ratio5: 'Strong Gin Wild Berry — finish half clean!',
  },
  {
    ids: ['vodka', 'energy'],
    name: 'Overdrive Vodka-E',
    kanji: '電撃',
    note: 'High-voltage club fuel — zero chill.',
    ratio3: '3 electric sips: light Vodka + Energy Drink',
    ratio4: 'Half glass Vodka-E — shaken crisp!',
    ratio5: 'Heavy 50/50 Vodka-E — finish half the glass!',
  },
  {
    ids: ['jager', 'energy'],
    name: 'Flying Hirsch',
    kanji: '飛鹿',
    note: 'Legendary German herbal bomb — Jägermeister meets Energy.',
    ratio3: '3 bold sips: light Jägermeister + Energy Drink',
    ratio4: 'Half glass Flying Hirsch (Jäger + Energy) — 4 big sips!',
    ratio5: 'Heavy Flying Hirsch (double Jäger + Energy) — down half clean!',
  },
  {
    ids: ['rum', 'cola'],
    name: 'Midnight Cuba Libre',
    kanji: '黒帆',
    note: 'Sweet spiced rum & crisp cola — effortless party fuel.',
    ratio3: '3 smooth sips: light Rum + Cola',
    ratio4: 'Half glass Cuba Libre (Rum + Cola)',
    ratio5: 'Strong Cuba Libre — finish half the glass!',
  },
];

function findMatchingSignatures(drinks: readonly RawDrink[]): Array<{
  def: SignatureMixDef;
  a: RawDrink;
  b: RawDrink;
}> {
  const byId = new Map<string, RawDrink>(drinks.map((d) => [d.id, d]));
  const matches: Array<{ def: SignatureMixDef; a: RawDrink; b: RawDrink }> = [];
  for (const def of SIGNATURE_MIXES) {
    const a = byId.get(def.ids[0]);
    const b = byId.get(def.ids[1]);
    if (a && b) {
      matches.push({ def, a, b });
    }
  }
  return matches;
}

/**
 * Scores how genuinely tasty (positive) vs hilariously cursed (negative)
 * a pair of raw drinks is.
 */
function pairCompatibilityScore(a: RawDrink, b: RawDrink): number {
  let score = 0;

  // Explicit craft-friendly tag pairings
  for (const [friendlyTag, mixerTag, bonus] of FRIENDLY_PAIRS) {
    if (
      (hasTag(a, friendlyTag) && hasTag(b, mixerTag)) ||
      (hasTag(b, friendlyTag) && hasTag(a, mixerTag))
    ) {
      score += bonus;
    }
  }

  // Versatile/neutral spirit + standard non-dairy mixer
  const aIsSpirit = a.category === 'spirit';
  const bIsSpirit = b.category === 'spirit';
  const aIsLight = a.category === 'light';
  const bIsLight = b.category === 'light';
  const aIsMixer = a.category === 'mixer';
  const bIsMixer = b.category === 'mixer';

  const eitherDairy = hasTag(a, 'dairy') || hasTag(b, 'dairy');
  const eitherWater = a.id === 'water' || b.id === 'water' || hasTag(a, 'hydration') || hasTag(b, 'hydration');

  if ((aIsSpirit && bIsMixer) || (bIsSpirit && aIsMixer)) {
    const spirit = aIsSpirit ? a : b;
    const mixer = aIsMixer ? a : b;
    if (hasAnyTag(spirit, ['versatile', 'neutral']) && !hasTag(mixer, 'dairy') && !hasTag(mixer, 'chaos')) {
      score += 3;
    } else if (!hasTag(mixer, 'dairy') && !hasTag(mixer, 'chaos') && score === 0) {
      // Custom or untagged spirit + normal mixer is decent by default
      score += 1;
    }
  }

  // Tasty mocktail pairings (two normal non-water, non-dairy mixers)
  if (aIsMixer && bIsMixer && !eitherDairy && !eitherWater) {
    score += 2;
  }

  // Cursed / weird penalties
  if (eitherDairy) {
    const other = hasTag(a, 'dairy') ? b : a;
    if (hasAnyTag(other, ['carbonated', 'citrus', 'malt', 'wine', 'energy', 'herbal', 'tonic', 'bitter'])) {
      score -= 8;
    } else if (other.category === 'spirit' && !hasTag(other, 'dairy-friendly')) {
      score -= 5;
    }
  }

  // Beer/Malt + Spirit (Submariner / Boiler chaos)
  if ((hasTag(a, 'malt') && bIsSpirit) || (hasTag(b, 'malt') && aIsSpirit)) {
    score -= 5;
  }

  // Wine + Energy / Malt / Herbal
  if (
    (hasTag(a, 'wine') && hasAnyTag(b, ['energy', 'malt', 'herbal'])) ||
    (hasTag(b, 'wine') && hasAnyTag(a, ['energy', 'malt', 'herbal']))
  ) {
    score -= 6;
  }

  // Beer/Malt + Fruit Juice or Energy (EXCEPT Banana Nectar + Wheat Beer = Bananenweizen!)
  const isBananenweizen =
    (hasTag(a, 'banana-friendly') && hasTag(b, 'banana')) ||
    (hasTag(b, 'banana-friendly') && hasTag(a, 'banana'));

  if (
    !isBananenweizen &&
    ((hasTag(a, 'malt') && hasAnyTag(b, ['juice', 'energy'])) ||
      (hasTag(b, 'malt') && hasAnyTag(a, ['juice', 'energy'])))
  ) {
    score -= 5;
  }

  // Spirit + Spirit fusion
  if (aIsSpirit && bIsSpirit) {
    score -= 5;
  }

  // Two clashing light drinks (e.g. Beer + Wine), EXCEPT Mead + Beer (Wikinger-Blut!)
  const isVikingBlood =
    (hasTag(a, 'malt-friendly') && hasTag(b, 'malt')) ||
    (hasTag(b, 'malt-friendly') && hasTag(a, 'malt'));

  if (aIsLight && bIsLight && !isVikingBlood) {
    score -= 6;
  }

  // Herbal spirit + citrus / berry / tonic / wine
  if (
    (hasTag(a, 'herbal') && hasAnyTag(b, ['citrus', 'berry', 'tonic', 'wine'])) ||
    (hasTag(b, 'herbal') && hasAnyTag(a, ['citrus', 'berry', 'tonic', 'wine']))
  ) {
    score -= 4;
  }

  // Dark spirit + tonic
  if (
    (hasTag(a, 'dark') && hasTag(b, 'tonic')) ||
    (hasTag(b, 'dark') && hasTag(a, 'tonic'))
  ) {
    score -= 3;
  }

  // Water diluting beer or dairy
  if (eitherWater && (hasTag(a, 'malt') || hasTag(b, 'malt') || eitherDairy)) {
    score -= 4;
  }

  return score;
}

function rollRarity(bartender: BartenderProfile, pityCounter: number, rng: () => number): Rarity {
  if (pityCounter >= 7) {
    return 5;
  }

  let w3 = bartender.rarityWeights[3];
  let w4 = bartender.rarityWeights[4];
  let w5 = bartender.rarityWeights[5];

  if (pityCounter >= 3) {
    const bonus = (pityCounter - 2) * 5;
    const shiftFrom3 = Math.min(w3, bonus);
    w3 -= shiftFrom3;
    const remaining = bonus - shiftFrom3;
    if (remaining > 0) {
      const shiftFrom4 = Math.min(w4, remaining);
      w4 -= shiftFrom4;
    }
    w5 += bonus;
  }

  const total = w3 + w4 + w5;
  const roll = rng() * total;
  if (roll < w3) return 3;
  if (roll < w3 + w4) return 4;
  return 5;
}

// ============================================================================
// Name, Kanji & Tasting Note Pools
// ============================================================================

const WEIRD_NAMES_4: readonly string[] = [
  'Lab Sample #09',
  'Radioactive Submariner',
  'Questionable Catalyst',
  'Goblin Fuel Prototype',
  'Unlicensed Tonic',
  'Glitch in the Shaker',
  'Alchemist’s Typo',
  'Mystery Beaker B',
  'Curse of the Back Bar',
  'Neon Hazard Fizz',
];

const WEIRD_NAMES_5: readonly string[] = [
  'Forbidden Lab Sample #09',
  'Goblin Fuel Mk. II',
  'Chernobyl Shandy',
  'Cursed Mana Elixir',
  'Liquid Plot Twist',
  'Midnight Biohazard',
  'Chaos Catalyst Zero',
  'Mad Alchemist’s Gambit',
  'Illegal Resonance X',
  'Toxic Slime Reserve',
];

const WEIRD_TASTING_NOTES: readonly string[] = [
  'Smells illegal, hits unforgettable.',
  'Zero bartending schools endorse this.',
  'Peer-reviewed by absolutely nobody.',
  'Tastes like a dare with a glow-up.',
  'Do not sniff — just believe.',
  'Side effects include hilarious facial expressions.',
  'Definitely violates at least two flavor laws.',
  'Rated 10/10 for pure chaotic energy.',
];

const ANIME_NAMES: Record<BartenderId, Record<Rarity, readonly string[]>> = {
  aoi: {
    3: ['Blue Tide Breeze', 'Shibuya Ice Drift', 'Azure Chill', 'Ocean Glass Fizz', 'Crisp Wave Sip'],
    4: ['Sapphire Highball', 'Glacier Craft', 'Cobalt Mirage', 'Deep Blue Collins', 'Shark Fin Spritz'],
    5: ['Grand Shark’s Reserve', 'Abyssal Blue Crown', 'Midnight Wave Special', 'Arctic Gold Craft', 'Crystal Leviathan'],
  },
  vexy: {
    3: ['Control Sample #01', 'Baseline Fizz', 'Sparkplug Sip', 'Neon Warmup', 'Beaker Zero'],
    4: ['Overclocked Elixir', 'Hyper-Lime Reaction', 'Electric Catalyst', 'Turbo Flask', 'Synthwave Splash'],
    5: ['Critical Reaction X', 'Supernova Beaker', 'Alchemist’s Magnum Opus', 'Plasma Gold Brew', 'Eureka Overload'],
  },
  nyx: {
    3: ['Velvet Opening', 'Moonlit Warmup', 'Dusk Cut', 'Twilight Measure', 'Shadow Sip'],
    4: ['Crimson Judgment', 'Amethyst Execution', 'Midnight Edge', 'Obsidian Pour', 'Nightshade Neat'],
    5: ['Midnight Dragon’s Breath', 'Night Queen’s Decree', 'No-Mercy Eclipse', 'Obsidian Guillotine', 'Royal Velvet Finale'],
  },
};

const MOCKTAIL_NAMES: Record<Rarity, readonly string[]> = {
  3: ['Crystal Mana Sip', 'Hydration Drift', 'Zero-Proof Breeze', 'Chilled Mirage'],
  4: ['Overdrive Spritz', 'Arcade Fizz', 'Hyper-Refresh Blend', 'Neon Mocktail'],
  5: ['Full-Gauge Chug', 'Legendary Hydro-Blade', 'Turbo Elixir Zero', 'Boss-Tier Chug'],
};

const KANJI_BY_TYPE: Record<'weird' | 'aoi' | 'vexy' | 'nyx', Record<Rarity, readonly string[]>> = {
  weird: {
    3: ['怪液', '実験'],
    4: ['禁薬', '混沌', '怪合'],
    5: ['禁断', '劇薬', '暴走'],
  },
  aoi: {
    3: ['涼風', '氷結', '常連'],
    4: ['特選', '蒼波', '洗練'],
    5: ['極上', '蒼穹', '秘蔵'],
  },
  vexy: {
    3: ['試作', '実験', '微泡'],
    4: ['反応', '電撃', '調合'],
    5: ['覚醒', '臨界', '秘薬'],
  },
  nyx: {
    3: ['序章', '夜風', '微酔'],
    4: ['一閃', '紅月', '重厚'],
    5: ['必殺', '夜姫', '極刑'],
  },
};

const TASTING_NOTES: Record<BartenderId, Record<Rarity, readonly string[]>> = {
  aoi: {
    3: ['Crisp, clean, and dangerously easy to drink.', 'Balanced right down to the ice cube.'],
    4: ['Smooth craft flavor with a real kick.', 'Tastes way too good to be harmless.'],
    5: ['Top-shelf house masterpiece — savor the glory.', 'Cold, bold, and worthy of a standing ovation.'],
  },
  vexy: {
    3: ['Surprisingly stable! Enjoy the calm.', 'Zero mutations — for now.'],
    4: ['Fizzy, loud, and slightly electric.', 'Shaken until the laws of physics blinked.'],
    5: ['Maximum potency! Glows metaphorically.', 'Guaranteed to wake up the entire table.'],
  },
  nyx: {
    3: ['A brief moment of grace. Drink cleanly.', 'Merely the opening act.'],
    4: ['Sharp, heavy, and unapologetic.', 'No watered-down shortcuts here.'],
    5: ['Pure, ruthless authority in a glass.', 'Finish without blinking to earn respect.'],
  },
};

// ============================================================================
// Recipe Selection Helpers
// ============================================================================

interface ScoredPair {
  a: RawDrink;
  b: RawDrink;
  score: number;
}

function getAllScoredPairs(drinks: readonly RawDrink[]): ScoredPair[] {
  const pairs: ScoredPair[] = [];
  for (let i = 0; i < drinks.length; i++) {
    for (let j = i + 1; j < drinks.length; j++) {
      pairs.push({
        a: drinks[i],
        b: drinks[j],
        score: pairCompatibilityScore(drinks[i], drinks[j]),
      });
    }
  }
  return pairs;
}

function pickBestSpiritMixerPair(
  spirits: readonly RawDrink[],
  mixers: readonly RawDrink[],
  rng: () => number,
  preferHighEnergy = false,
): { spirit: RawDrink; mixer: RawDrink; score: number } {
  const candidates: Array<{ spirit: RawDrink; mixer: RawDrink; score: number }> = [];
  for (const spirit of spirits) {
    for (const mixer of mixers) {
      let score = pairCompatibilityScore(spirit, mixer);
      if (preferHighEnergy && hasAnyTag(mixer, ['energy', 'ginger', 'citrus', 'cola'])) {
        score += 2;
      }
      candidates.push({ spirit, mixer, score });
    }
  }

  candidates.sort((x, y) => y.score - x.score);
  const bestScore = candidates[0].score;
  // Pick among pairs within 2 points of the best score for lively variety while staying tasty
  const topTier = candidates.filter((c) => c.score >= bestScore - 2 && c.score > 0);
  if (topTier.length > 0) {
    return pickOne(topTier, rng);
  }
  return candidates[0];
}

function pickBestLightMixerPair(
  lights: readonly RawDrink[],
  mixers: readonly RawDrink[],
  rng: () => number,
): { light: RawDrink; mixer: RawDrink; score: number } | null {
  const candidates: Array<{ light: RawDrink; mixer: RawDrink; score: number }> = [];
  for (const light of lights) {
    for (const mixer of mixers) {
      const score = pairCompatibilityScore(light, mixer);
      if (score >= 2) {
        candidates.push({ light, mixer, score });
      }
    }
  }
  if (candidates.length === 0) {
    return null;
  }
  candidates.sort((x, y) => y.score - x.score);
  const top = candidates.slice(0, Math.min(4, candidates.length));
  return pickOne(top, rng);
}

interface RecipePlan {
  ingredients: RawDrink[];
  instruction: string;
  isWeirdMix: boolean;
  isMocktail: boolean;
  customName?: string;
  customKanji?: string;
  customNote?: string;
}

function buildWeirdRecipe(
  drinks: readonly RawDrink[],
  rarity: Rarity,
  rng: () => number,
): RecipePlan {
  const allPairs = getAllScoredPairs(drinks);
  allPairs.sort((x, y) => x.score - y.score);

  const cursedPairs = allPairs.filter((p) => p.score <= 0);
  const pool =
    cursedPairs.length > 0
      ? cursedPairs.slice(0, Math.min(5, cursedPairs.length))
      : allPairs.slice(0, Math.min(3, allPairs.length));

  const chosenPair = pickOne(pool, rng);
  const ingredients: RawDrink[] = [chosenPair.a, chosenPair.b];

  // On 5★ weird mixes, optionally brew a 3-ingredient chaotic potion
  if (rarity === 5 && drinks.length >= 3 && rng() < 0.52) {
    const remaining = drinks.filter((d) => d.id !== chosenPair.a.id && d.id !== chosenPair.b.id);
    const currentSpiritCount = ingredients.filter((d) => d.category === 'spirit').length;
    // Keep alcohol safe/hilarious by preferring non-spirit as 3rd ingredient if we already have 2 spirits
    const safeThirds =
      currentSpiritCount >= 2
        ? remaining.filter((d) => d.category !== 'spirit')
        : remaining;
    const thirdPool = safeThirds.length > 0 ? safeThirds : remaining;
    const third = pickOne(thirdPool, rng);
    ingredients.push(third);
  }

  const isMocktail = ingredients.every((d) => d.category === 'mixer');

  // Build crisp, readable instruction
  if (ingredients.length === 3) {
    const [d1, d2, d3] = ingredients;
    const instruction = isMocktail
      ? `Lab Potion: equal splash of ${d1.name} + ${d2.name} + ${d3.name} — chug half the glass!`
      : `Lab Potion: small glass of ${d1.name} + ${d2.name} + splash of ${d3.name} — take 3 fearless sips!`;
    return { ingredients, instruction, isWeirdMix: true, isMocktail };
  }

  const [a, b] = ingredients;
  const dairyDrink = hasTag(a, 'dairy') ? a : hasTag(b, 'dairy') ? b : null;
  if (dairyDrink) {
    const other = dairyDrink.id === a.id ? b : a;
    const instruction =
      rarity === 5
        ? `Small glass: ${other.name} + splash of ${dairyDrink.name} — 3 bold sips & rate it /10!`
        : `Small glass: ${other.name} + splash of ${dairyDrink.name} — 2 brave sips!`;
    return { ingredients, instruction, isWeirdMix: true, isMocktail };
  }

  if ((a.category === 'light' && b.category === 'spirit') || (b.category === 'light' && a.category === 'spirit')) {
    const light = a.category === 'light' ? a : b;
    const spirit = a.category === 'spirit' ? a : b;
    const instruction =
      rarity === 5
        ? `Half glass of ${light.name} + half shot of ${spirit.name} dropped in — take 3 big sips!`
        : `Half glass of ${light.name} with a splash of ${spirit.name} — taste-test 2 big sips!`;
    return { ingredients: [light, spirit], instruction, isWeirdMix: true, isMocktail: false };
  }

  if (a.category === 'spirit' && b.category === 'spirit') {
    const instruction =
      rarity === 5
        ? `1 full fusion shot: 50/50 ${a.name} + ${b.name} — down it clean!`
        : `1 mini fusion shot: half ${a.name} + half ${b.name} — bottoms up!`;
    return { ingredients, instruction, isWeirdMix: true, isMocktail: false };
  }

  if (chosenPair.score > 0) {
    // Only compatible bottles were available (e.g., only Whiskey + Cola), give it a quirky experimental spin
    const instruction =
      rarity === 5
        ? `Inverted Lab Blend: heavy ${a.name} + splash of ${b.name}, swirled twice — 3 big sips!`
        : `Quirky Ratio Test: ${a.name} + ${b.name} layered in a small glass — 2 big sips!`;
    return { ingredients, instruction, isWeirdMix: true, isMocktail };
  }

  const instruction =
    rarity === 5
      ? `Half glass: ${a.name} + ${b.name} — finish 3 big gulps and score the flavor /10!`
      : `Half glass: ${a.name} + ${b.name} — 2 bold sips, no sniffing first!`;

  return { ingredients, instruction, isWeirdMix: true, isMocktail };
}

function buildSingleDrinkRecipe(
  drink: RawDrink,
  bartenderId: BartenderId,
  rarity: Rarity,
): RecipePlan {
  if (drink.category === 'spirit') {
    if (rarity === 3) {
      const instruction =
        bartenderId === 'nyx'
          ? `Half shot of straight ${drink.name} — clean finish`
          : `Half shot of ${drink.name} — take it smooth`;
      return { ingredients: [drink], instruction, isWeirdMix: false, isMocktail: false };
    }
    if (rarity === 4) {
      const instruction =
        bartenderId === 'nyx'
          ? `1 tall shot of straight ${drink.name} — no flinching`
          : `1 neat shot of ${drink.name}`;
      return { ingredients: [drink], instruction, isWeirdMix: false, isMocktail: false };
    }
    const instruction =
      bartenderId === 'nyx'
        ? `1 BIG straight shot of ${drink.name} — no chaser, finish clean`
        : `1 generous shot of ${drink.name} — bottoms up!`;
    return { ingredients: [drink], instruction, isWeirdMix: false, isMocktail: false };
  }

  if (drink.category === 'light') {
    if (rarity === 3) {
      const instruction =
        bartenderId === 'nyx' ? `3 steady sips of ${drink.name}` : `2 easy sips of ${drink.name}`;
      return { ingredients: [drink], instruction, isWeirdMix: false, isMocktail: false };
    }
    if (rarity === 4) {
      const instruction =
        bartenderId === 'nyx'
          ? `Half a glass of ${drink.name} in one pull`
          : `4 big sips of ${drink.name}`;
      return { ingredients: [drink], instruction, isWeirdMix: false, isMocktail: false };
    }
    const instruction =
      bartenderId === 'nyx'
        ? `Two-thirds glass of ${drink.name} — down it without pausing`
        : `Half a glass of ${drink.name} — finish it clean!`;
    return { ingredients: [drink], instruction, isWeirdMix: false, isMocktail: false };
  }

  // Single mixer only
  if (rarity === 3) {
    return {
      ingredients: [drink],
      instruction: `3 crisp sips of ${drink.name}`,
      isWeirdMix: false,
      isMocktail: true,
    };
  }
  if (rarity === 4) {
    return {
      ingredients: [drink],
      instruction: `Half a glass of ${drink.name} in one pull`,
      isWeirdMix: false,
      isMocktail: true,
    };
  }
  return {
    ingredients: [drink],
    instruction: `Full glass of ${drink.name} — chug it with zero hesitation!`,
    isWeirdMix: false,
    isMocktail: true,
  };
}

function buildMixersOnlyRecipe(
  mixers: readonly RawDrink[],
  rarity: Rarity,
  rng: () => number,
): RecipePlan {
  const funMixers = mixers.filter((m) => !hasTag(m, 'dairy') && m.id !== 'water');
  const pool = funMixers.length >= 2 ? funMixers : mixers;

  if (rarity === 3) {
    const m = pickOne(pool, rng);
    return {
      ingredients: [m],
      instruction: `3 big refreshing sips of ${m.name}`,
      isWeirdMix: false,
      isMocktail: true,
    };
  }

  const m1 = pickOne(pool, rng);
  const others = pool.filter((m) => m.id !== m1.id);
  const m2 = others.length > 0 ? pickOne(others, rng) : pickOne(mixers.filter((m) => m.id !== m1.id), rng);

  if (rarity === 4) {
    return {
      ingredients: [m1, m2],
      instruction: `Mocktail Spritz: half glass of ${m1.name} + ${m2.name} — finish in 2 gulps!`,
      isWeirdMix: false,
      isMocktail: true,
    };
  }

  const remaining = pool.filter((m) => m.id !== m1.id && m.id !== m2.id);
  if (remaining.length > 0 && rng() < 0.45) {
    const m3 = pickOne(remaining, rng);
    return {
      ingredients: [m1, m2, m3],
      instruction: `Triple Mocktail Boss: full glass of ${m1.name} + ${m2.name} + ${m3.name} — chug it!`,
      isWeirdMix: false,
      isMocktail: true,
    };
  }

  return {
    ingredients: [m1, m2],
    instruction: `Full glass mocktail: ${m1.name} + ${m2.name} — chug the whole thing!`,
    isWeirdMix: false,
    isMocktail: true,
  };
}

function buildLightsOnlyRecipe(
  lights: readonly RawDrink[],
  mixers: readonly RawDrink[],
  bartenderId: BartenderId,
  rarity: Rarity,
  rng: () => number,
  recentNames: ReadonlySet<string>,
): RecipePlan {
  const allPool = [...lights, ...mixers];
  const allSignatures = findMatchingSignatures(allPool);
  const freshSignatures = allSignatures.filter(
    (s) => !recentNames.has(s.def.name) && !recentNames.has(`Ruthless ${s.def.name}`),
  );
  const signatures = freshSignatures.length > 0 ? freshSignatures : allSignatures;
  const cleanMixers = mixers.filter((m) => !hasTag(m, 'dairy') && m.id !== 'water');
  const bestPair = cleanMixers.length > 0 ? pickBestLightMixerPair(lights, cleanMixers, rng) : null;

  // Prefer higher-ABV 16+ fermented bottles (Sake, Mead, Red/White Wine, Prosecco, Fruit Wine) for Nyx & 5★s
  const strongFermented = lights.filter((d) => d.strength >= 2);
  const pickStrongOrAnyLight = () =>
    strongFermented.length > 0 ? pickOne(strongFermented, rng) : pickOne(lights, rng);

  // -------------------------------------------------------------------------
  // 3★ CHILL (16+ / Fermented Bar) — High variety, never stuck on bare beer!
  // -------------------------------------------------------------------------
  if (rarity === 3) {
    if (signatures.length > 0 && rng() < (bartenderId === 'nyx' ? 0.55 : 0.72)) {
      const sig = pickOne(signatures, rng);
      return {
        ingredients: [sig.a, sig.b],
        instruction: sig.def.ratio3,
        isWeirdMix: false,
        isMocktail: false,
        customName: sig.def.name,
        customKanji: sig.def.kanji,
        customNote: sig.def.note,
      };
    }

    if (bestPair && rng() < 0.65) {
      return {
        ingredients: [bestPair.light, bestPair.mixer],
        instruction: `3 crisp sips: ${bestPair.light.name} + ${bestPair.mixer.name}`,
        isWeirdMix: false,
        isMocktail: false,
      };
    }

    const light = bartenderId === 'nyx' ? pickStrongOrAnyLight() : pickOne(lights, rng);
    const instruction =
      light.strength >= 2
        ? bartenderId === 'nyx'
          ? `3 steady sips of chilled ${light.name}`
          : `2 smooth sips of ${light.name}`
        : bartenderId === 'nyx'
          ? `3 solid gulps of ${light.name}`
          : `3 easy sips of ${light.name}`;
    return { ingredients: [light], instruction, isWeirdMix: false, isMocktail: false };
  }

  // -------------------------------------------------------------------------
  // 4★ SPICY (16+ / Fermented Bar)
  // -------------------------------------------------------------------------
  if (rarity === 4) {
    if (bartenderId === 'nyx') {
      const roll = rng();
      if (signatures.length > 0 && roll < 0.52) {
        const sig = pickOne(signatures, rng);
        return {
          ingredients: [sig.a, sig.b],
          instruction: sig.def.nyxRatio4 ?? sig.def.ratio4,
          isWeirdMix: false,
          isMocktail: false,
          customName: sig.def.name,
          customKanji: sig.def.kanji,
          customNote: sig.def.note,
        };
      }
      if (strongFermented.length > 0 && roll < 0.85) {
        const heavy = pickOne(strongFermented, rng);
        return {
          ingredients: [heavy],
          instruction: `1 tall shot-glass pour of straight ${heavy.name} — down in one clean gulp!`,
          isWeirdMix: false,
          isMocktail: false,
        };
      }
      const light = pickOne(lights, rng);
      return {
        ingredients: [light],
        instruction: `Half a glass of ${light.name} — 3-second steady pull, no pausing!`,
        isWeirdMix: false,
        isMocktail: false,
      };
    }

    if (signatures.length > 0 && rng() < 0.78) {
      const sig = pickOne(signatures, rng);
      return {
        ingredients: [sig.a, sig.b],
        instruction: sig.def.ratio4,
        isWeirdMix: false,
        isMocktail: false,
        customName: sig.def.name,
        customKanji: sig.def.kanji,
        customNote: sig.def.note,
      };
    }

    if (bestPair) {
      return {
        ingredients: [bestPair.light, bestPair.mixer],
        instruction: `Half glass: ${bestPair.light.name} + ${bestPair.mixer.name} — 4 smooth sips!`,
        isWeirdMix: false,
        isMocktail: false,
      };
    }

    const light = pickStrongOrAnyLight();
    const instruction =
      light.strength >= 2
        ? `1 generous shot-glass of straight ${light.name} — smooth finish!`
        : `4 big gulps of ${light.name} — no breathing between sips!`;
    return { ingredients: [light], instruction, isWeirdMix: false, isMocktail: false };
  }

  // -------------------------------------------------------------------------
  // 5★ SSR LEGENDARY (16+ / Fermented Bar) — Exciting Boss-Tier Pours!
  // -------------------------------------------------------------------------
  if (bartenderId === 'nyx') {
    const roll = rng();

    // Boss Trial 1: Back-to-back 2-bottle fermented combo (e.g. Beer + Prosecco/Wine/Sake)
    if (lights.length >= 2 && roll < 0.35) {
      const base = pickOne(lights, rng);
      const strongerOthers = lights.filter((d) => d.id !== base.id && d.strength >= 2);
      const finisher =
        strongerOthers.length > 0
          ? pickOne(strongerOthers, rng)
          : pickOne(lights.filter((d) => d.id !== base.id), rng);
      return {
        ingredients: [base, finisher],
        instruction: `Back-to-Back Trial: 2 big gulps of ${base.name}, immediately followed by a shot-glass of ${finisher.name}!`,
        isWeirdMix: false,
        isMocktail: false,
        customName: 'Velvet Double-Pour',
        customKanji: '二連撃',
        customNote: 'Zero spirits needed when Nyx chains two glasses.',
      };
    }

    // Boss Trial 2: Double shot-glass of strongest 16+ fermented bottle (Sake / Mead / Wine / Prosecco)
    if (strongFermented.length > 0 && roll < 0.68) {
      const heavy = pickOne(strongFermented, rng);
      return {
        ingredients: [heavy],
        instruction: `Double shot-glass pour of straight ${heavy.name} — finish cleanly in 2 gulps!`,
        isWeirdMix: false,
        isMocktail: false,
        customKanji: '極刑',
      };
    }

    // Boss Trial 3: Heavy signature mix
    if (signatures.length > 0 && roll < 0.85) {
      const sig = pickOne(signatures, rng);
      return {
        ingredients: [sig.a, sig.b],
        instruction: sig.def.ratio5,
        isWeirdMix: false,
        isMocktail: false,
        customName: `Ruthless ${sig.def.name}`,
        customKanji: '必殺',
        customNote: sig.def.note,
      };
    }

    // Boss Trial 4: Timed 5-second chug challenge
    const chugDrink = pickOne(lights, rng);
    return {
      ingredients: [chugDrink],
      instruction: `Timed 5-Second Chug: drink ${chugDrink.name} while the table counts 1… 2… 3… 4… 5 out loud!`,
      isWeirdMix: false,
      isMocktail: false,
      customName: '5-Second Countdown',
      customKanji: '五秒斬',
      customNote: 'Stop before 5 and the table gets to judge you.',
    };
  }

  // Aoi & Vexy 5★ (16+ Bar): 3-Ingredient Party Bowle / Layered Craft / Tall Signature
  if (cleanMixers.length >= 2 && rng() < 0.45) {
    const base = pickStrongOrAnyLight();
    const compatibleMixers = cleanMixers.filter((m) => pairCompatibilityScore(base, m) >= 2);
    const mixerPool = compatibleMixers.length >= 2 ? compatibleMixers : cleanMixers;
    const m1 = pickOne(mixerPool, rng);
    const m2 = pickOne(mixerPool.filter((m) => m.id !== m1.id), rng);
    return {
      ingredients: [base, m1, m2],
      instruction: `House Party Bowle: half glass ${base.name} + ${m1.name} + splash of ${m2.name} — drink it clean!`,
      isWeirdMix: false,
      isMocktail: false,
      customName: bartenderId === 'aoi' ? 'Midnight Anime Bowle' : 'Triple-Layer Fizz Boss',
      customKanji: '極上',
      customNote: 'Layered 3-bottle 16+ house special — tastes unreal!',
    };
  }

  if (signatures.length > 0 && rng() < 0.72) {
    const sig = pickOne(signatures, rng);
    return {
      ingredients: [sig.a, sig.b],
      instruction: sig.def.ratio5,
      isWeirdMix: false,
      isMocktail: false,
      customName: sig.def.name,
      customKanji: sig.def.kanji,
      customNote: sig.def.note,
    };
  }

  if (lights.length >= 2 && rng() < 0.5) {
    const base = pickOne(lights, rng);
    const top = pickOne(lights.filter((d) => d.id !== base.id), rng);
    return {
      ingredients: [base, top],
      instruction: `Fermented Fusion: half glass ${base.name} topped with a bold splash of ${top.name} — 3 big gulps!`,
      isWeirdMix: false,
      isMocktail: false,
      customName: 'Sekt-Bombe Royale',
      customKanji: '爆泡',
    };
  }

  const hero = pickStrongOrAnyLight();
  return {
    ingredients: [hero],
    instruction:
      hero.strength >= 2
        ? `Double shot-glass pour of straight ${hero.name} — bottoms up!`
        : `Timed 4-Second Pull of ${hero.name} — table counts you down!`,
    isWeirdMix: false,
    isMocktail: false,
  };
}

function buildSpiritsOnlyRecipe(
  spirits: readonly RawDrink[],
  bartenderId: BartenderId,
  rarity: Rarity,
  rng: () => number,
): RecipePlan {
  const spirit = pickOne(spirits, rng);

  if (rarity === 3) {
    const instruction =
      bartenderId === 'nyx'
        ? `Half shot of straight ${spirit.name} — warm-up`
        : `Half shot of ${spirit.name} — sip slow`;
    return { ingredients: [spirit], instruction, isWeirdMix: false, isMocktail: false };
  }

  if (rarity === 4) {
    const instruction =
      bartenderId === 'nyx'
        ? `1 full straight shot of ${spirit.name} — no hesitation`
        : `1 full shot of ${spirit.name}`;
    return { ingredients: [spirit], instruction, isWeirdMix: false, isMocktail: false };
  }

  // 5★ spirits only
  if (bartenderId === 'nyx' && spirits.length >= 2 && rng() < 0.45) {
    const second = pickOne(
      spirits.filter((s) => s.id !== spirit.id),
      rng,
    );
    return {
      ingredients: [spirit, second],
      instruction: `Double trial: half shot ${spirit.name}, then half shot ${second.name} — no chaser`,
      isWeirdMix: false,
      isMocktail: false,
    };
  }

  const instruction =
    bartenderId === 'nyx'
      ? `1 BIG straight shot of ${spirit.name} — no chaser`
      : `1 generous shot of ${spirit.name} — bottoms up!`;
  return { ingredients: [spirit], instruction, isWeirdMix: false, isMocktail: false };
}

function buildFullBarRecipe(
  spirits: readonly RawDrink[],
  lights: readonly RawDrink[],
  mixers: readonly RawDrink[],
  bartenderId: BartenderId,
  rarity: Rarity,
  rng: () => number,
): RecipePlan {
  const nonDairyMixers = mixers.filter((m) => !hasTag(m, 'dairy'));
  const cleanMixers = nonDairyMixers.length > 0 ? nonDairyMixers : mixers;

  // 3★ CHILL
  if (rarity === 3) {
    if (lights.length > 0 && rng() < (bartenderId === 'nyx' ? 0.45 : 0.65)) {
      const light = pickOne(lights, rng);
      const instruction =
        bartenderId === 'nyx' ? `3 crisp sips of ${light.name}` : `2–3 easy sips of ${light.name}`;
      return { ingredients: [light], instruction, isWeirdMix: false, isMocktail: false };
    }

    if (cleanMixers.length > 0 && (bartenderId !== 'nyx' || rng() < 0.45)) {
      const pair = pickBestSpiritMixerPair(spirits, cleanMixers, rng, bartenderId === 'vexy');
      return {
        ingredients: [pair.spirit, pair.mixer],
        instruction: `3 smooth sips: light ${pair.spirit.name} + ${pair.mixer.name}`,
        isWeirdMix: false,
        isMocktail: false,
      };
    }

    const spirit = pickOne(spirits, rng);
    return {
      ingredients: [spirit],
      instruction: `Half shot of straight ${spirit.name}`,
      isWeirdMix: false,
      isMocktail: false,
    };
  }

  // 4★ SPICY
  if (rarity === 4) {
    if (bartenderId === 'nyx') {
      if (cleanMixers.length > 0 && rng() < 0.45) {
        const pair = pickBestSpiritMixerPair(spirits, cleanMixers, rng);
        return {
          ingredients: [pair.spirit, pair.mixer],
          instruction: `Stiff 50/50 pour: ${pair.spirit.name} + ${pair.mixer.name} — 3 big sips`,
          isWeirdMix: false,
          isMocktail: false,
        };
      }
      const spirit = pickOne(spirits, rng);
      return {
        ingredients: [spirit],
        instruction: `1 full straight shot of ${spirit.name} — no chaser`,
        isWeirdMix: false,
        isMocktail: false,
      };
    }

    if (cleanMixers.length > 0) {
      const pair = pickBestSpiritMixerPair(spirits, cleanMixers, rng, bartenderId === 'vexy');
      if (bartenderId === 'aoi') {
        const instruction =
          rng() < 0.72
            ? `Half glass: ${pair.spirit.name} + ${pair.mixer.name} (smooth craft ratio)`
            : `1 neat shot of ${pair.spirit.name} with a ${pair.mixer.name} chaser`;
        return { ingredients: [pair.spirit, pair.mixer], instruction, isWeirdMix: false, isMocktail: false };
      }
      return {
        ingredients: [pair.spirit, pair.mixer],
        instruction: `Half glass: ${pair.spirit.name} + ${pair.mixer.name} — shaken crisp!`,
        isWeirdMix: false,
        isMocktail: false,
      };
    }

    // Spirits + lights, no mixers
    const spirit = pickOne(spirits, rng);
    return {
      ingredients: [spirit],
      instruction: `1 full shot of ${spirit.name}`,
      isWeirdMix: false,
      isMocktail: false,
    };
  }

  // 5★ LEGENDARY
  if (bartenderId === 'nyx') {
    const roll = rng();
    if (roll < 0.55) {
      const spirit = pickOne(spirits, rng);
      const instruction =
        rng() < 0.55
          ? `1 BIG straight shot of ${spirit.name} — no chaser`
          : `Double-pour ${spirit.name} neat — finish in 2 clean sips`;
      return { ingredients: [spirit], instruction, isWeirdMix: false, isMocktail: false };
    }
    if (roll < 0.8 && spirits.length >= 2) {
      const s1 = pickOne(spirits, rng);
      const s2 = pickOne(
        spirits.filter((s) => s.id !== s1.id),
        rng,
      );
      return {
        ingredients: [s1, s2],
        instruction: `Double-spirit trial: half shot ${s1.name} + half shot ${s2.name} — no chaser`,
        isWeirdMix: false,
        isMocktail: false,
      };
    }
    if (cleanMixers.length > 0) {
      const pair = pickBestSpiritMixerPair(spirits, cleanMixers, rng);
      return {
        ingredients: [pair.spirit, pair.mixer],
        instruction: `Heavy 50/50 ${pair.spirit.name} + ${pair.mixer.name} — down half the glass`,
        isWeirdMix: false,
        isMocktail: false,
      };
    }
    const spirit = pickOne(spirits, rng);
    return {
      ingredients: [spirit],
      instruction: `1 BIG straight shot of ${spirit.name} — no chaser`,
      isWeirdMix: false,
      isMocktail: false,
    };
  }

  if (bartenderId === 'aoi') {
    if (cleanMixers.length > 0) {
      const pair = pickBestSpiritMixerPair(spirits, cleanMixers, rng);
      // Optional signature 2-mixer craft cocktail if another compatible mixer is available
      const secondMixers = cleanMixers.filter(
        (m) => m.id !== pair.mixer.id && pairCompatibilityScore(pair.spirit, m) >= 2 && m.id !== 'water',
      );
      if (secondMixers.length > 0 && rng() < 0.35) {
        const m2 = pickOne(secondMixers, rng);
        return {
          ingredients: [pair.spirit, pair.mixer, m2],
          instruction: `House Craft Boss: ${pair.spirit.name} + ${pair.mixer.name} + splash of ${m2.name} — drink half!`,
          isWeirdMix: false,
          isMocktail: false,
        };
      }
      const instruction =
        rng() < 0.6
          ? `Strong craft pour: ${pair.spirit.name} + ${pair.mixer.name} — finish half the glass!`
          : `1 generous shot of ${pair.spirit.name} with a ${pair.mixer.name} chaser`;
      return { ingredients: [pair.spirit, pair.mixer], instruction, isWeirdMix: false, isMocktail: false };
    }
    const spirit = pickOne(spirits, rng);
    return {
      ingredients: [spirit],
      instruction: `1 generous shot of ${spirit.name} — clean finish!`,
      isWeirdMix: false,
      isMocktail: false,
    };
  }

  // Vexy non-weird 5★ — high-voltage elixir!
  if (cleanMixers.length > 0) {
    const pair = pickBestSpiritMixerPair(spirits, cleanMixers, rng, true);
    return {
      ingredients: [pair.spirit, pair.mixer],
      instruction: `High-Voltage Pour: strong ${pair.spirit.name} + ${pair.mixer.name} — down half the glass!`,
      isWeirdMix: false,
      isMocktail: false,
    };
  }

  const spirit = pickOne(spirits, rng);
  return {
    ingredients: [spirit],
    instruction: `1 BIG shot of ${spirit.name} — pure potion mode!`,
    isWeirdMix: false,
    isMocktail: false,
  };
}

// ============================================================================
// Main Export
// ============================================================================

export function generateDrinkOrder(params: GenerateDrinkOrderParams): DrinkOrder {
  const { ageMode = '18+', bartenderId, availableDrinks, pityCounter, roundNumber } = params;
  const recentNames = new Set(params.recentOrderNames ?? []);
  const rng = params.rng ?? Math.random;
  const bartender = BARTENDERS[bartenderId];

  // Deduplicate available drinks while strictly enforcing ageMode (no 18+ spirits in 16+ mode!)
  const seenIds = new Set<string>();
  const drinks: RawDrink[] = [];
  for (const drink of availableDrinks) {
    if (!isDrinkAllowedForAgeMode(drink, ageMode)) {
      continue;
    }
    if (!seenIds.has(drink.id)) {
      seenIds.add(drink.id);
      drinks.push(drink);
    }
  }

  const rarity = rollRarity(bartender, pityCounter, rng);
  const isFakeOut = rarity === 5 && rng() < bartender.fakeOutChance;
  const orderId = `order_${roundNumber}_${Math.floor(rng() * 1_000_000_000).toString(36)}`;

  // Defensive guard for empty drink list — never invents non-existent ingredients
  if (drinks.length === 0) {
    const lineKey: keyof BartenderDialogue = isFakeOut
      ? 'fakeOut'
      : rarity === 5
        ? 'serve5'
        : rarity === 4
          ? 'serve4'
          : 'serve3';
    return {
      id: orderId,
      rarity,
      isFakeOut,
      isWeirdMix: false,
      animeName: 'Empty Glass Mirage',
      kanjiTag: '乾杯',
      instruction: 'Take a celebratory sip of whatever is in front of you!',
      ingredients: [],
      bartenderLine: pickBartenderLine(bartenderId, lineKey, rng),
    };
  }

  const wantsWeirdMix =
    rarity >= 4 &&
    drinks.length >= 2 &&
    rng() < bartender.weirdMixChance[rarity as 4 | 5];

  const spirits = drinks.filter((d) => d.category === 'spirit');
  const lights = drinks.filter((d) => d.category === 'light');
  const mixers = drinks.filter((d) => d.category === 'mixer');

  let plan: RecipePlan;
  if (wantsWeirdMix) {
    plan = buildWeirdRecipe(drinks, rarity, rng);
  } else if (drinks.length === 1) {
    plan = buildSingleDrinkRecipe(drinks[0], bartenderId, rarity);
  } else if (spirits.length === 0 && lights.length === 0) {
    plan = buildMixersOnlyRecipe(mixers, rarity, rng);
  } else if (spirits.length === 0) {
    plan = buildLightsOnlyRecipe(lights, mixers, bartenderId, rarity, rng, recentNames);
  } else if (lights.length === 0 && mixers.length === 0) {
    plan = buildSpiritsOnlyRecipe(spirits, bartenderId, rarity, rng);
  } else {
    plan = buildFullBarRecipe(spirits, lights, mixers, bartenderId, rarity, rng);
  }

  const namePool = plan.isWeirdMix
    ? rarity === 5
      ? WEIRD_NAMES_5
      : WEIRD_NAMES_4
    : plan.isMocktail
      ? MOCKTAIL_NAMES[rarity]
      : ANIME_NAMES[bartenderId][rarity];
  const freshNames = namePool.filter((n) => !recentNames.has(n));
  const animeName =
    plan.customName ?? pickOne(freshNames.length > 0 ? freshNames : namePool, rng);

  const kanjiTag =
    plan.customKanji ??
    (plan.isWeirdMix
      ? pickOne(KANJI_BY_TYPE.weird[rarity], rng)
      : pickOne(KANJI_BY_TYPE[bartenderId][rarity], rng));

  const lineKey: keyof BartenderDialogue = isFakeOut
    ? 'fakeOut'
    : plan.isWeirdMix
      ? 'weirdMix'
      : rarity === 5
        ? 'serve5'
        : rarity === 4
          ? 'serve4'
          : 'serve3';

  const tastingNote =
    plan.customNote ??
    (plan.isWeirdMix
      ? pickOne(WEIRD_TASTING_NOTES, rng)
      : rarity >= 4
        ? pickOne(TASTING_NOTES[bartenderId][rarity], rng)
        : undefined);

  return {
    id: orderId,
    rarity,
    isFakeOut,
    isWeirdMix: plan.isWeirdMix,
    animeName,
    kanjiTag,
    instruction: plan.instruction,
    ingredients: plan.ingredients,
    bartenderLine: pickBartenderLine(bartenderId, lineKey, rng),
    ...(tastingNote ? { tastingNote } : {}),
  };
}
