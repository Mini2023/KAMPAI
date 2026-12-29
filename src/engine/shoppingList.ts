import { DEFAULT_RAW_DRINKS } from '../data/drinks';
import type {
  AgeMode,
  RawDrink,
  ShoppingListItem,
  ShoppingListPlan,
  ShoppingVibe,
} from '../types/game';

interface TemplateItemSpec {
  drinkId: string;
  role: 'base' | 'mixer' | 'bonus';
  aisleHint: string;
  reason: string;
  unitType: 'sixpack' | 'wine_bottle' | 'spirit_bottle' | 'soda_large' | 'juice_liter' | 'energy_can' | 'syrup' | 'milk_small';
}

interface ShoppingTemplate {
  id: string;
  ageMode: AgeMode;
  vibe: ShoppingVibe;
  title: string;
  kanji: string;
  subtitle: string;
  budgetHint: string;
  items: TemplateItemSpec[];
  unlockedMixes: { name: string; ingredientsText: string; vibeTag: string }[];
}

const DRINK_BY_ID = new Map<string, RawDrink>(DEFAULT_RAW_DRINKS.map((d) => [d.id, d]));

function formatQuantity(unitType: TemplateItemSpec['unitType'], groupSize: number): string {
  const n = Math.max(2, Math.min(16, groupSize));
  switch (unitType) {
    case 'sixpack': {
      const packs = Math.max(1, Math.ceil(n / 4));
      return packs === 1 ? '1× 6-pack (or 4–6 bottles)' : `${packs}× 6-packs`;
    }
    case 'wine_bottle': {
      const bottles = Math.max(1, Math.ceil(n / 4));
      return bottles === 1 ? '1× bottle (0.75L)' : `${bottles}× bottles (0.75L)`;
    }
    case 'spirit_bottle': {
      const bottles = n >= 7 ? 2 : 1;
      return bottles === 1 ? '1× bottle (0.7L)' : `${bottles}× bottles (0.7L)`;
    }
    case 'soda_large': {
      const bottles = Math.max(1, Math.ceil(n / 5));
      return bottles === 1 ? '1× 1.5L bottle' : `${bottles}× 1.5L bottles`;
    }
    case 'juice_liter': {
      const cartons = Math.max(1, Math.ceil(n / 5));
      return cartons === 1 ? '1× 1L carton' : `${cartons}× 1L cartons`;
    }
    case 'energy_can': {
      const cans = Math.max(2, Math.ceil(n * 0.75));
      return `${cans}× cans (0.25L–0.5L)`;
    }
    case 'syrup':
      return '1× bottle syrup (or premix)';
    case 'milk_small':
      return '1× mini carton (0.5L, optional)';
  }
}

const SHOPPING_TEMPLATES: readonly ShoppingTemplate[] = [
  // =========================================================================
  // 16+ MODE TEMPLATES (100% Fermented — JuSchG § 9 German Supermarket Friendly)
  // =========================================================================
  {
    id: '16_balanced_classic',
    ageMode: '16+',
    vibe: 'balanced',
    title: 'Aoi’s Smooth 16+ Classic Run',
    kanji: '定番',
    subtitle: 'German 16+ favorites that actually taste awesome — zero boring beer loops.',
    budgetHint: '~€18–26 total (REWE / Edeka / Lidl)',
    items: [
      { drinkId: 'weizen', role: 'base', aisleHint: 'Beer Aisle', reason: 'Unlocks Bananenweizen & Colaweizen', unitType: 'sixpack' },
      { drinkId: 'red_wine', role: 'base', aisleHint: 'Wine Aisle', reason: 'Sweet/semi-dry red for Kalte Muschi & Sangria', unitType: 'wine_bottle' },
      { drinkId: 'prosecco', role: 'base', aisleHint: 'Sekt & Sparkling', reason: 'Dry or semi-dry Sekt for Sekt-O & Berry Spritz', unitType: 'wine_bottle' },
      { drinkId: 'cola', role: 'mixer', aisleHint: 'Soda Aisle', reason: 'Pairs with Red Wine & Weizen', unitType: 'soda_large' },
      { drinkId: 'banana_juice', role: 'mixer', aisleHint: 'Juice Aisle', reason: 'Key ingredient for real Bananenweizen', unitType: 'juice_liter' },
      { drinkId: 'orange_juice', role: 'mixer', aisleHint: 'Juice Aisle', reason: 'Sekt-O (Mimosa) & Quick Sangria', unitType: 'juice_liter' },
    ],
    unlockedMixes: [
      { name: 'Bananenweizen', ingredientsText: 'Wheat Beer + Banana Nectar', vibeTag: 'Classic' },
      { name: 'Kalte Muschi (Korea)', ingredientsText: 'Red Wine + Cola', vibeTag: 'Party Hit' },
      { name: 'Sekt-O / Mimosa', ingredientsText: 'Prosecco + Orange Juice', vibeTag: 'Smooth' },
      { name: 'Colaweizen', ingredientsText: 'Wheat Beer + Cola', vibeTag: 'Crisp' },
    ],
  },
  {
    id: '16_balanced_summer',
    ageMode: '16+',
    vibe: 'balanced',
    title: 'Tokyo Garden Spritz 16+ Pack',
    kanji: '涼風',
    subtitle: 'Light, sparkling, fruit-forward 16+ bar with Hugo, Berry Royale & Weinschorle.',
    budgetHint: '~€20–28 total',
    items: [
      { drinkId: 'white_wine', role: 'base', aisleHint: 'Wine Aisle', reason: 'Crisp White or Rosé for Schorle & Hugo', unitType: 'wine_bottle' },
      { drinkId: 'prosecco', role: 'base', aisleHint: 'Sekt & Sparkling', reason: 'Bubbly base for Berry Royale & Bellini', unitType: 'wine_bottle' },
      { drinkId: 'cider', role: 'base', aisleHint: 'Beer / Cider Aisle', reason: 'Crisp Apfelwein or Apple Cider', unitType: 'sixpack' },
      { drinkId: 'wild_berry', role: 'mixer', aisleHint: 'Soda / Tonic Aisle', reason: 'Makes instant Berry Royale with Prosecco', unitType: 'soda_large' },
      { drinkId: 'elderflower', role: 'mixer', aisleHint: 'Syrup / Juice Aisle', reason: 'Authentic 16+ Hugo Spritz (zero spirits!)', unitType: 'syrup' },
      { drinkId: 'sprite', role: 'mixer', aisleHint: 'Soda Aisle', reason: 'Süße Weinschorle & Cider Spritz', unitType: 'soda_large' },
    ],
    unlockedMixes: [
      { name: '16+ Hugo Spritz', ingredientsText: 'Prosecco + Elderflower', vibeTag: 'Fresh' },
      { name: 'Berry Royale', ingredientsText: 'Prosecco + Wild Berry', vibeTag: 'Top Pick' },
      { name: 'Süße Weinschorle', ingredientsText: 'White Wine + Sprite', vibeTag: 'Easy Sip' },
      { name: 'Cider Spritz', ingredientsText: 'Cider + Sprite', vibeTag: 'Crisp' },
    ],
  },
  {
    id: '16_budget_run',
    ageMode: '16+',
    vibe: 'budget',
    title: 'Supermarket Saver 16+ Pack',
    kanji: '節約',
    subtitle: 'Just 5 cheap bottles from Aldi/Lidl that still unlock 6+ real party mixes!',
    budgetHint: '~€11–16 total (Super Budget)',
    items: [
      { drinkId: 'beer', role: 'base', aisleHint: 'Beer Aisle', reason: 'Classic Pils 6-pack for Diesel & Radler', unitType: 'sixpack' },
      { drinkId: 'red_wine', role: 'base', aisleHint: 'Wine Aisle', reason: 'Affordable semi-dry Red Wine for Kalte Muschi', unitType: 'wine_bottle' },
      { drinkId: 'prosecco', role: 'base', aisleHint: 'Sekt Aisle', reason: 'Budget Sekt (~€3–4) unlocks 4★/5★ hits', unitType: 'wine_bottle' },
      { drinkId: 'cola', role: 'mixer', aisleHint: 'Soda Aisle', reason: 'Pairs with BOTH Beer & Red Wine', unitType: 'soda_large' },
      { drinkId: 'orange_juice', role: 'mixer', aisleHint: 'Juice Aisle', reason: 'Unlocks Sekt-O & Quick Sangria', unitType: 'juice_liter' },
    ],
    unlockedMixes: [
      { name: 'Diesel (Cola-Bier)', ingredientsText: 'Pils + Cola', vibeTag: 'Budget King' },
      { name: 'Kalte Muschi', ingredientsText: 'Red Wine + Cola', vibeTag: 'Crowd Fav' },
      { name: 'Sekt-O', ingredientsText: 'Sekt + Orange Juice', vibeTag: 'Classic' },
      { name: 'Quick Sangria', ingredientsText: 'Red Wine + Orange Juice', vibeTag: 'Fruity' },
    ],
  },
  {
    id: '16_alchemy_vexy',
    ageMode: '16+',
    vibe: 'alchemy',
    title: 'Vexy’s 16+ Chaos Alchemy Basket',
    kanji: '実験',
    subtitle: 'Wild colors, Viking Mead, Fruit Wine & Energy combos for peak Vexy madness!',
    budgetHint: '~€18–26 total',
    items: [
      { drinkId: 'weizen', role: 'base', aisleHint: 'Beer Aisle', reason: 'Base for Bananenweizen & cursed lab brews', unitType: 'sixpack' },
      { drinkId: 'fruit_wine', role: 'base', aisleHint: 'Wine Aisle', reason: 'Katlenburger Fruit Wine or Sangria', unitType: 'wine_bottle' },
      { drinkId: 'mead', role: 'base', aisleHint: 'Wine / Specialty', reason: 'Honey Mead (Met) for Viking Blood mixes', unitType: 'wine_bottle' },
      { drinkId: 'energy', role: 'mixer', aisleHint: 'Energy Drinks', reason: 'High-voltage Turbo mixes & chaos fuel', unitType: 'energy_can' },
      { drinkId: 'banana_juice', role: 'mixer', aisleHint: 'Juice Aisle', reason: 'Delicious in Weizen, unhinged in Fruit Wine', unitType: 'juice_liter' },
      { drinkId: 'cranberry_juice', role: 'mixer', aisleHint: 'Juice Aisle', reason: 'Cherry/Cranberry for KiBa & Vampire potions', unitType: 'juice_liter' },
    ],
    unlockedMixes: [
      { name: 'Wikinger-Blut', ingredientsText: 'Mead (Met) + Beer', vibeTag: 'Legendary' },
      { name: 'KiBa-Weizen', ingredientsText: 'Weizen + Banana + Cherry', vibeTag: '3-Layer' },
      { name: 'Vampire Turbo', ingredientsText: 'Fruit Wine + Energy', vibeTag: 'Vexy Special' },
      { name: 'Bananenweizen', ingredientsText: 'Weizen + Banana Nectar', vibeTag: 'Safe Pull' },
    ],
  },
  {
    id: '16_ruthless_nyx',
    ageMode: '16+',
    vibe: 'ruthless',
    title: 'Nyx’s High-ABV 16+ Legal Vault',
    kanji: '夜姫',
    subtitle: 'Zero spirits, maximum legal punch: Sake (~15%), Mead (~12%), Red Wine & Brut Sekt.',
    budgetHint: '~€22–32 total',
    items: [
      { drinkId: 'sake', role: 'base', aisleHint: 'Asia / Wine Aisle', reason: 'Fermented rice wine (~15% ABV) — 16+ & peak anime!', unitType: 'wine_bottle' },
      { drinkId: 'mead', role: 'base', aisleHint: 'Wine Aisle', reason: 'Strong Honey Mead (Met, ~11–12% ABV)', unitType: 'wine_bottle' },
      { drinkId: 'red_wine', role: 'base', aisleHint: 'Wine Aisle', reason: 'Dry Red Wine (~13% ABV) for heavy pours', unitType: 'wine_bottle' },
      { drinkId: 'prosecco', role: 'base', aisleHint: 'Sekt Aisle', reason: 'Brut Sekt hits fast with bubbles', unitType: 'wine_bottle' },
      { drinkId: 'cola', role: 'mixer', aisleHint: 'Soda Aisle', reason: 'Heavy 70/30 Kalte Muschi mixes', unitType: 'soda_large' },
      { drinkId: 'ginger_beer', role: 'mixer', aisleHint: 'Tonic / Soda Aisle', reason: 'Sake Mule & Spicy Mead pours', unitType: 'soda_large' },
    ],
    unlockedMixes: [
      { name: 'Shibuya Sake Mule', ingredientsText: 'Sake + Ginger Beer', vibeTag: 'Sharp' },
      { name: 'Heavy Kalte Muschi', ingredientsText: '70% Red Wine + Cola', vibeTag: 'Nyx Style' },
      { name: 'Sake Double-Shot', ingredientsText: 'Straight Chilled Sake', vibeTag: '5★ Boss' },
      { name: 'Mead Ginger Fire', ingredientsText: 'Mead + Ginger Beer', vibeTag: 'Bold' },
    ],
  },

  // =========================================================================
  // 18+ MODE TEMPLATES (Full Bar with Spirits)
  // =========================================================================
  {
    id: '18_balanced_house',
    ageMode: '18+',
    vibe: 'balanced',
    title: 'Aoi’s Full-Bar Party Essentials',
    kanji: '定番',
    subtitle: 'Clean, versatile bottles that unlock 10+ bar-quality cocktails with zero wasted bottles.',
    budgetHint: '~€30–42 total',
    items: [
      { drinkId: 'vodka', role: 'base', aisleHint: 'Spirits Shelf', reason: 'Mixes cleanly with almost every juice & soda', unitType: 'spirit_bottle' },
      { drinkId: 'whiskey', role: 'base', aisleHint: 'Spirits Shelf', reason: 'Unlocks Whiskey Cola & Ginger Highballs', unitType: 'spirit_bottle' },
      { drinkId: 'beer', role: 'base', aisleHint: 'Beer Aisle', reason: 'Keeps 3★ pulls chill and paced', unitType: 'sixpack' },
      { drinkId: 'cola', role: 'mixer', aisleHint: 'Soda Aisle', reason: 'Whiskey Cola & Diesel', unitType: 'soda_large' },
      { drinkId: 'orange_juice', role: 'mixer', aisleHint: 'Juice Aisle', reason: 'Classic Screwdriver & smooth sips', unitType: 'juice_liter' },
      { drinkId: 'energy', role: 'mixer', aisleHint: 'Energy Drinks', reason: 'Vodka-E & late-night boosts', unitType: 'energy_can' },
    ],
    unlockedMixes: [
      { name: 'Whiskey Cola', ingredientsText: 'Whiskey + Cola', vibeTag: 'Classic' },
      { name: 'Vodka-E', ingredientsText: 'Vodka + Energy Drink', vibeTag: 'Party Hit' },
      { name: 'Screwdriver', ingredientsText: 'Vodka + Orange Juice', vibeTag: 'Smooth' },
      { name: 'Submariner (5★)', ingredientsText: 'Beer + Vodka Drop', vibeTag: 'Chaos' },
    ],
  },
  {
    id: '18_balanced_craft',
    ageMode: '18+',
    vibe: 'balanced',
    title: 'Neon Lounge Cocktail Pack',
    kanji: '蒼波',
    subtitle: 'Gin, Rum & Prosecco for crisp highballs, Cuba Libre, and Berry Gin Fizz.',
    budgetHint: '~€34–48 total',
    items: [
      { drinkId: 'gin', role: 'base', aisleHint: 'Spirits Shelf', reason: 'Gin Tonic & Gin Wild Berry', unitType: 'spirit_bottle' },
      { drinkId: 'rum', role: 'base', aisleHint: 'Spirits Shelf', reason: 'Cuba Libre & Dark-n-Stormy', unitType: 'spirit_bottle' },
      { drinkId: 'prosecco', role: 'base', aisleHint: 'Sekt Aisle', reason: 'Chill 3★s & sparkling upgrades', unitType: 'wine_bottle' },
      { drinkId: 'tonic', role: 'mixer', aisleHint: 'Tonic Aisle', reason: 'Crisp Gin & Tonic', unitType: 'soda_large' },
      { drinkId: 'wild_berry', role: 'mixer', aisleHint: 'Soda Aisle', reason: 'Gin Wild Berry & Berry Prosecco', unitType: 'soda_large' },
      { drinkId: 'cola', role: 'mixer', aisleHint: 'Soda Aisle', reason: 'Rum Cola / Cuba Libre', unitType: 'soda_large' },
    ],
    unlockedMixes: [
      { name: 'Gin & Tonic', ingredientsText: 'Gin + Tonic Water', vibeTag: 'Crisp' },
      { name: 'Gin Wild Berry', ingredientsText: 'Gin + Wild Berry', vibeTag: 'Sweet Hit' },
      { name: 'Cuba Libre', ingredientsText: 'Rum + Cola', vibeTag: 'Classic' },
      { name: 'Berry Royale', ingredientsText: 'Prosecco + Wild Berry', vibeTag: '3★ Chill' },
    ],
  },
  {
    id: '18_budget_party',
    ageMode: '18+',
    vibe: 'budget',
    title: 'Budget 18+ Pre-Game Pack',
    kanji: '節約',
    subtitle: 'One versatile spirit + Beer + 3 cheap mixers — maximum value per Euro.',
    budgetHint: '~€16–22 total',
    items: [
      { drinkId: 'vodka', role: 'base', aisleHint: 'Spirits Shelf', reason: 'One bottle covers shots + every mixer', unitType: 'spirit_bottle' },
      { drinkId: 'beer', role: 'base', aisleHint: 'Beer Aisle', reason: 'Affordable 6-pack for chill rounds', unitType: 'sixpack' },
      { drinkId: 'cola', role: 'mixer', aisleHint: 'Soda Aisle', reason: 'Diesel & Vodka-Cola', unitType: 'soda_large' },
      { drinkId: 'orange_juice', role: 'mixer', aisleHint: 'Juice Aisle', reason: 'Screwdriver chasers & mixes', unitType: 'juice_liter' },
      { drinkId: 'energy', role: 'mixer', aisleHint: 'Energy Drinks', reason: 'Vodka-E 4★/5★ pulls', unitType: 'energy_can' },
    ],
    unlockedMixes: [
      { name: 'Vodka-E', ingredientsText: 'Vodka + Energy', vibeTag: 'Staple' },
      { name: 'Screwdriver', ingredientsText: 'Vodka + Orange Juice', vibeTag: 'Easy' },
      { name: 'Diesel', ingredientsText: 'Beer + Cola', vibeTag: '3★ Chill' },
      { name: 'Straight Vodka Shot', ingredientsText: 'Vodka (Neat)', vibeTag: '5★ SSR' },
    ],
  },
  {
    id: '18_alchemy_vexy',
    ageMode: '18+',
    vibe: 'alchemy',
    title: 'Vexy’s Unhinged 18+ Lab Run',
    kanji: '実験',
    subtitle: 'Herbal Jäger, Pfeffi/Peach Liqueur, Beer & Energy for legendary Flying Hirsch & cursed mixes.',
    budgetHint: '~€32–45 total',
    items: [
      { drinkId: 'jager', role: 'base', aisleHint: 'Spirits Shelf', reason: 'Flying Hirsch & dark herbal chaos', unitType: 'spirit_bottle' },
      { drinkId: 'liqueur', role: 'base', aisleHint: 'Liqueur Shelf', reason: 'Pfeffi / Peach Liqueur for wild green/pink potions', unitType: 'spirit_bottle' },
      { drinkId: 'beer', role: 'base', aisleHint: 'Beer Aisle', reason: 'Essential for Vexy’s Submariner potions', unitType: 'sixpack' },
      { drinkId: 'energy', role: 'mixer', aisleHint: 'Energy Drinks', reason: 'Flying Hirsch (Jäger + Energy)', unitType: 'energy_can' },
      { drinkId: 'sprite', role: 'mixer', aisleHint: 'Soda Aisle', reason: 'Bright fizzy mixes & Radler', unitType: 'soda_large' },
      { drinkId: 'milk', role: 'bonus', aisleHint: 'Dairy Chiller', reason: 'Optional chaos bottle for cursed 5★ pulls!', unitType: 'milk_small' },
    ],
    unlockedMixes: [
      { name: 'Flying Hirsch', ingredientsText: 'Jägermeister + Energy', vibeTag: 'Iconic' },
      { name: 'Mint Glitch Fizz', ingredientsText: 'Pfeffi Liqueur + Sprite', vibeTag: 'Weird Good' },
      { name: 'Submariner Drop', ingredientsText: 'Beer + Jäger/Liqueur', vibeTag: 'Vexy Chaos' },
      { name: 'Cursed Dairy Lab', ingredientsText: 'Liqueur + Milk', vibeTag: '5★ Dare' },
    ],
  },
  {
    id: '18_ruthless_nyx',
    ageMode: '18+',
    vibe: 'ruthless',
    title: 'Nyx’s No-Mercy 18+ Vault',
    kanji: '必殺',
    subtitle: 'Heavy shots, stiff 50/50 pours, and double-spirit trials — bring chasers if you dare.',
    budgetHint: '~€38–52 total',
    items: [
      { drinkId: 'vodka', role: 'base', aisleHint: 'Spirits Shelf', reason: 'Clean brutal 5★ straight shots', unitType: 'spirit_bottle' },
      { drinkId: 'tequila', role: 'base', aisleHint: 'Spirits Shelf', reason: 'Sharp shots & double-spirit trials', unitType: 'spirit_bottle' },
      { drinkId: 'jager', role: 'base', aisleHint: 'Spirits Shelf', reason: 'Ice-cold herbal shots & Flying Hirsch', unitType: 'spirit_bottle' },
      { drinkId: 'energy', role: 'mixer', aisleHint: 'Energy Drinks', reason: 'Stiff 50/50 mixes', unitType: 'energy_can' },
      { drinkId: 'orange_juice', role: 'mixer', aisleHint: 'Juice Aisle', reason: 'Emergency chaser & citrus cuts', unitType: 'juice_liter' },
      { drinkId: 'cola', role: 'mixer', aisleHint: 'Soda Aisle', reason: 'Dark heavy highballs', unitType: 'soda_large' },
    ],
    unlockedMixes: [
      { name: 'Double-Spirit Trial', ingredientsText: 'Vodka + Tequila Shots', vibeTag: '5★ Boss' },
      { name: 'Flying Hirsch 50/50', ingredientsText: 'Jägermeister + Energy', vibeTag: 'Heavy' },
      { name: 'No-Chaser Vodka', ingredientsText: 'Straight Big Shot', vibeTag: 'Nyx Decree' },
      { name: 'Tequila Sunrise Cut', ingredientsText: 'Tequila + Orange Juice', vibeTag: '4★ Spicy' },
    ],
  },
];

export function generateShoppingList(params: {
  ageMode: AgeMode;
  vibe: ShoppingVibe;
  groupSize: number;
  variantIndex?: number;
}): ShoppingListPlan {
  const { ageMode, vibe, groupSize, variantIndex = 0 } = params;
  const safeGroup = Math.max(2, Math.min(16, Math.round(groupSize)));

  const matching = SHOPPING_TEMPLATES.filter((t) => t.ageMode === ageMode && t.vibe === vibe);
  const pool =
    matching.length > 0
      ? matching
      : SHOPPING_TEMPLATES.filter((t) => t.ageMode === ageMode);

  const chosen = pool[Math.abs(variantIndex) % pool.length];

  const items: ShoppingListItem[] = [];
  for (const spec of chosen.items) {
    const drink = DRINK_BY_ID.get(spec.drinkId);
    if (!drink) continue;
    // Strict safety guard: never suggest an 18+ drink in 16+ mode
    if (ageMode === '16+' && (drink.minAge > 16 || drink.category === 'spirit')) {
      continue;
    }
    items.push({
      drink,
      quantityLabel: formatQuantity(spec.unitType, safeGroup),
      aisleHint: spec.aisleHint,
      role: spec.role,
      reason: spec.reason,
    });
  }

  const waterBottles = Math.max(1, Math.ceil(safeGroup / 3));

  return {
    id: `${chosen.id}_${safeGroup}_${variantIndex}`,
    ageMode,
    vibe: chosen.vibe,
    title: chosen.title,
    kanji: chosen.kanji,
    subtitle: chosen.subtitle,
    groupSize: safeGroup,
    budgetHint: chosen.budgetHint,
    items,
    unlockedMixes: chosen.unlockedMixes,
    hydrationTip: `Don’t forget ${waterBottles}× 1.5L still or sparkling water + snacks for ${safeGroup} friends!`,
  };
}

export function formatShoppingListAsText(plan: ShoppingListPlan): string {
  const lines: string[] = [
    `KAMPAI! Shopping List (${plan.ageMode} · ${plan.groupSize} friends)`,
    `${plan.title} — ${plan.budgetHint}`,
    '',
    ...plan.items.map(
      (item) => `[ ] ${item.drink.emoji} ${item.drink.name} — ${item.quantityLabel} (${item.aisleHint})`,
    ),
    '',
    `💧 ${plan.hydrationTip}`,
    '',
    `Mixes unlocked: ${plan.unlockedMixes.map((m) => m.name).join(', ')}`,
  ];
  return lines.join('\n');
}
