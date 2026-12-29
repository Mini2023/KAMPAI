import { describe, expect, it } from 'vitest';
import { BARTENDER_LIST, BARTENDERS, pickBartenderLine } from '../../data/bartenders';
import {
  DEFAULT_RAW_DRINKS,
  DEFAULT_SELECTED_DRINK_IDS,
  DEFAULT_SELECTED_DRINK_IDS_16,
  isDrinkAllowedForAgeMode,
} from '../../data/drinks';
import { CURATED_PUNISHMENTS } from '../../data/punishments';
import type {
  AgeMode,
  BartenderDialogue,
  BartenderId,
  Punishment,
  Rarity,
  RawDrink,
  ShoppingVibe,
} from '../../types/game';
import { soundEngine } from '../audio';
import {
  generateDrinkOrder,
  getRarityMeta,
  shouldTriggerOnTheHouse,
} from '../mixology';
import { generatePunishmentCoasters } from '../punishmentEngine';
import { formatShoppingListAsText, generateShoppingList } from '../shoppingList';

/** Deterministic seeded PRNG (Mulberry32) for reproducible tests */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getDrinksByIds(ids: string[]): RawDrink[] {
  const idSet = new Set(ids);
  return DEFAULT_RAW_DRINKS.filter((d) => idSet.has(d.id));
}

describe('Core Data Integrity', () => {
  it('exposes all three bartenders in order [aoi, vexy, nyx] with complete dialogue pools', () => {
    expect(BARTENDER_LIST.map((b) => b.id)).toEqual(['aoi', 'vexy', 'nyx']);

    const dialogueKeys: (keyof BartenderDialogue)[] = [
      'welcome',
      'mixing',
      'serve3',
      'serve4',
      'serve5',
      'weirdMix',
      'fakeOut',
      'refused',
      'drank',
      'punishmentDone',
      'chickenedOut',
      'onTheHouse',
    ];

    for (const bartender of BARTENDER_LIST) {
      const weightSum =
        bartender.rarityWeights[3] +
        bartender.rarityWeights[4] +
        bartender.rarityWeights[5];
      expect(weightSum).toBe(100);
      expect(BARTENDERS[bartender.id]).toBe(bartender);

      for (const key of dialogueKeys) {
        const lines = bartender.dialogue[key];
        expect(lines.length).toBeGreaterThanOrEqual(4);
        expect(lines.length).toBeLessThanOrEqual(6);
        for (const line of lines) {
          expect(line.trim().length).toBeGreaterThan(0);
        }
        const picked = pickBartenderLine(bartender.id, key);
        expect(lines).toContain(picked);
      }
    }
  });

  it('provides a valid raw drink catalog and default selected drink IDs', () => {
    const ids = new Set(DEFAULT_RAW_DRINKS.map((d) => d.id));
    expect(ids.size).toBe(DEFAULT_RAW_DRINKS.length);
    expect(DEFAULT_RAW_DRINKS.some((d) => d.category === 'spirit')).toBe(true);
    expect(DEFAULT_RAW_DRINKS.some((d) => d.category === 'light')).toBe(true);
    expect(DEFAULT_RAW_DRINKS.some((d) => d.category === 'mixer')).toBe(true);

    expect(DEFAULT_SELECTED_DRINK_IDS.length).toBeGreaterThanOrEqual(4);
    for (const id of DEFAULT_SELECTED_DRINK_IDS) {
      expect(ids.has(id)).toBe(true);
    }
  });

  it('provides 42+ unique curated punishments with >= 8 non-mixed punishments per rarity tier', () => {
    expect(CURATED_PUNISHMENTS.length).toBeGreaterThanOrEqual(42);
    const ids = new Set(CURATED_PUNISHMENTS.map((p) => p.id));
    expect(ids.size).toBe(CURATED_PUNISHMENTS.length);

    const rarities: Rarity[] = [3, 4, 5];
    for (const rarity of rarities) {
      const safeInTier = CURATED_PUNISHMENTS.filter(
        (p) => p.rarity === rarity && !p.requiresMixedGroup,
      );
      expect(safeInTier.length).toBeGreaterThanOrEqual(8);
    }

    const mixedItems = CURATED_PUNISHMENTS.filter((p) => p.category === 'mixed_group');
    expect(mixedItems.length).toBeGreaterThanOrEqual(8);
    for (const item of mixedItems) {
      expect(item.requiresMixedGroup).toBe(true);
    }
  });
});

describe('Mixology Engine (generateDrinkOrder)', () => {
  const defaultBar = getDrinksByIds(DEFAULT_SELECTED_DRINK_IDS);

  it('never outputs an ingredient outside availableDrinks across 200+ runs with diverse bar subsets', () => {
    const rng = createSeededRng(20260401);
    const bartenders: BartenderId[] = ['aoi', 'vexy', 'nyx'];

    const customDrink: RawDrink = {
      id: 'custom_soju',
      name: 'Peach Soju',
      category: 'spirit',
      emoji: '🍑',
      minAge: 18,
      tags: [],
      strength: 2,
      isCustom: true,
    };

    const subsets: { name: string; drinks: RawDrink[] }[] = [
      { name: 'single-spirit', drinks: getDrinksByIds(['vodka']) },
      { name: 'single-light', drinks: getDrinksByIds(['beer']) },
      { name: 'single-mixer', drinks: getDrinksByIds(['cola']) },
      { name: 'light-only', drinks: getDrinksByIds(['beer', 'red_wine', 'cider']) },
      { name: 'spirit-only', drinks: getDrinksByIds(['vodka', 'whiskey', 'gin', 'tequila']) },
      { name: 'mixer-only', drinks: getDrinksByIds(['cola', 'orange_juice', 'energy', 'milk']) },
      { name: 'default-bar', drinks: defaultBar },
      { name: 'full-bar', drinks: DEFAULT_RAW_DRINKS },
      { name: 'custom-mix', drinks: [customDrink, ...getDrinksByIds(['sprite', 'beer'])] },
    ];

    let totalRuns = 0;
    for (const subset of subsets) {
      const allowedIds = new Set(subset.drinks.map((d) => d.id));
      for (let i = 0; i < 30; i++) {
        totalRuns++;
        const bartenderId = bartenders[i % bartenders.length];
        const order = generateDrinkOrder({
          bartenderId,
          availableDrinks: subset.drinks,
          pityCounter: i % 8,
          roundNumber: i + 1,
          rng,
        });

        expect(order.ingredients.length).toBeGreaterThanOrEqual(1);
        const ingredientIds = order.ingredients.map((d) => d.id);
        expect(new Set(ingredientIds).size).toBe(ingredientIds.length);
        for (const ing of order.ingredients) {
          expect(allowedIds.has(ing.id)).toBe(true);
        }

        expect(order.animeName.trim().length).toBeGreaterThan(0);
        expect(order.instruction.trim().length).toBeGreaterThan(0);
        expect(order.kanjiTag.trim().length).toBeGreaterThan(0);
        expect(order.bartenderLine.trim().length).toBeGreaterThan(0);

        if (order.rarity !== 5) {
          expect(order.isFakeOut).toBe(false);
        }
        if (subset.drinks.length === 1) {
          expect(order.isWeirdMix).toBe(false);
        }
      }
    }

    expect(totalRuns).toBeGreaterThanOrEqual(200);
  });

  it('handles an empty drink array safely without inventing ingredients', () => {
    const order = generateDrinkOrder({
      bartenderId: 'aoi',
      availableDrinks: [],
      pityCounter: 0,
      roundNumber: 1,
      rng: createSeededRng(7),
    });
    expect(order.ingredients).toEqual([]);
    expect(order.isWeirdMix).toBe(false);
    expect(order.instruction.length).toBeGreaterThan(0);
  });

  it('differentiates bartender personalities: Vexy makes far more weird mixes and Nyx pours far more 5★s than Aoi', () => {
    const runs = 300;
    const barWithMilk = getDrinksByIds([
      'beer',
      'red_wine',
      'vodka',
      'whiskey',
      'cola',
      'orange_juice',
      'energy',
      'milk',
    ]);

    const tally = (bartenderId: BartenderId, seed: number) => {
      const rng = createSeededRng(seed);
      let weirdCount = 0;
      let fiveStarCount = 0;
      let fakeOutCount = 0;

      for (let i = 0; i < runs; i++) {
        const order = generateDrinkOrder({
          bartenderId,
          availableDrinks: barWithMilk,
          pityCounter: 0,
          roundNumber: i + 1,
          rng,
        });
        if (order.isWeirdMix) weirdCount++;
        if (order.rarity === 5) fiveStarCount++;
        if (order.isFakeOut) fakeOutCount++;
      }

      return { weirdCount, fiveStarCount, fakeOutCount };
    };

    const aoi = tally('aoi', 1001);
    const vexy = tally('vexy', 2002);
    const nyx = tally('nyx', 3003);

    // Vexy's weird-mix rate (~31%) should massively beat Aoi (~4%)
    expect(vexy.weirdCount).toBeGreaterThan(aoi.weirdCount * 3);
    expect(vexy.weirdCount).toBeGreaterThan(60);

    // Nyx's 5★ rate (~30%) should clearly beat Aoi (~14%)
    expect(nyx.fiveStarCount).toBeGreaterThan(aoi.fiveStarCount * 1.5);
    expect(nyx.fiveStarCount).toBeGreaterThan(65);

    // All three bartenders can trigger dramatic fake-outs on 5★ rolls
    expect(aoi.fakeOutCount).toBeGreaterThan(0);
    expect(vexy.fakeOutCount).toBeGreaterThan(0);
    expect(nyx.fakeOutCount).toBeGreaterThan(0);
  });

  it('guarantees a 5★ pull when pityCounter >= 7 and boosts 5★ odds when pityCounter >= 3', () => {
    const rng = createSeededRng(999);
    const bartenders: BartenderId[] = ['aoi', 'vexy', 'nyx'];

    for (const bartenderId of bartenders) {
      for (let i = 0; i < 30; i++) {
        const order = generateDrinkOrder({
          bartenderId,
          availableDrinks: defaultBar,
          pityCounter: 7 + (i % 3),
          roundNumber: i + 1,
          rng,
        });
        expect(order.rarity).toBe(5);
      }
    }

    // Verify pityCounter=6 gives significantly higher 5★ rate than pityCounter=0 for Aoi
    const rngZero = createSeededRng(4242);
    const rngPity = createSeededRng(4242);
    let zeroFiveStars = 0;
    let pityFiveStars = 0;
    for (let i = 0; i < 200; i++) {
      if (
        generateDrinkOrder({
          bartenderId: 'aoi',
          availableDrinks: defaultBar,
          pityCounter: 0,
          roundNumber: i + 1,
          rng: rngZero,
        }).rarity === 5
      ) {
        zeroFiveStars++;
      }
      if (
        generateDrinkOrder({
          bartenderId: 'aoi',
          availableDrinks: defaultBar,
          pityCounter: 6,
          roundNumber: i + 1,
          rng: rngPity,
        }).rarity === 5
      ) {
        pityFiveStars++;
      }
    }
    expect(pityFiveStars).toBeGreaterThan(zeroFiveStars + 20);
  });

  it('handles shouldTriggerOnTheHouse cooldowns and getRarityMeta cleanly', () => {
    // Never during first 3 turns
    expect(shouldTriggerOnTheHouse(0, 10, () => 0)).toBe(false);
    expect(shouldTriggerOnTheHouse(1, 10, () => 0)).toBe(false);
    expect(shouldTriggerOnTheHouse(2, 10, () => 0)).toBe(false);

    // Never during 6-turn cooldown
    expect(shouldTriggerOnTheHouse(10, 0, () => 0)).toBe(false);
    expect(shouldTriggerOnTheHouse(10, 5, () => 0)).toBe(false);

    // Fires after cooldown based on ~14% chance
    expect(shouldTriggerOnTheHouse(6, 6, () => 0.05)).toBe(true);
    expect(shouldTriggerOnTheHouse(6, 6, () => 0.139)).toBe(true);
    expect(shouldTriggerOnTheHouse(6, 6, () => 0.15)).toBe(false);

    const rarities: Rarity[] = [3, 4, 5];
    for (const r of rarities) {
      const meta = getRarityMeta(r);
      expect(meta.label.length).toBeGreaterThan(0);
      expect(meta.drinkKanji.length).toBeGreaterThan(0);
      expect(meta.punishmentLabel.length).toBeGreaterThan(0);
      expect(meta.punishmentKanji.length).toBeGreaterThan(0);
      expect(meta.stars).toBe('★'.repeat(r));
    }
  });
});

describe('Punishment Coaster Engine (generatePunishmentCoasters)', () => {
  it('deals 3 distinct face-down coasters and NEVER returns requiresMixedGroup: true when allowMixedGroup is false', () => {
    const rng = createSeededRng(7777);
    const customMixed: Punishment = {
      id: 'custom_flirty_test',
      rarity: 4,
      category: 'mixed_group',
      title: 'Custom Mixed Test',
      text: 'Should never appear when toggle is OFF',
      kanjiTag: '禁恋',
      requiresMixedGroup: true,
      isCustom: true,
    };

    const usedIds: string[] = [];

    for (let run = 0; run < 100; run++) {
      const coasters = generatePunishmentCoasters({
        allowMixedGroup: false,
        customPunishments: [customMixed],
        usedPunishmentIds: usedIds,
        rng,
      });

      expect(coasters).toHaveLength(3);
      expect(coasters.map((c) => c.index)).toEqual([0, 1, 2]);
      expect(coasters.every((c) => c.flipped === false)).toBe(true);

      const ids = coasters.map((c) => c.punishment.id);
      expect(new Set(ids).size).toBe(3);

      for (const coaster of coasters) {
        expect(coaster.punishment.requiresMixedGroup).toBe(false);
        expect(coaster.punishment.id).not.toBe(customMixed.id);
      }

      // Accumulate used IDs to also test graceful pool recycling under allowMixedGroup: false
      usedIds.push(coasters[0].punishment.id);
    }
  });

  it('includes mixed-group punishments when allowMixedGroup is true', () => {
    const rng = createSeededRng(8888);
    let sawMixed = false;

    for (let run = 0; run < 60; run++) {
      const coasters = generatePunishmentCoasters({
        allowMixedGroup: true,
        customPunishments: [],
        usedPunishmentIds: [],
        rng,
      });
      if (coasters.some((c) => c.punishment.requiresMixedGroup)) {
        sawMixed = true;
        break;
      }
    }

    expect(sawMixed).toBe(true);
  });

  it('surfaces custom punishments properly when provided', () => {
    const rng = createSeededRng(5555);
    const customDare: Punishment = {
      id: 'custom_karaoke_dare',
      rarity: 4,
      category: 'social',
      title: 'Table Karaoke Solo',
      text: 'Sing the chorus of the last song you listened to right now.',
      kanjiTag: '独唱',
      requiresMixedGroup: false,
      isCustom: true,
    };

    // 1) Surfaces naturally within normal draws
    let surfacedNaturally = false;
    for (let run = 0; run < 40; run++) {
      const coasters = generatePunishmentCoasters({
        allowMixedGroup: false,
        customPunishments: [customDare],
        usedPunishmentIds: [],
        rng,
      });
      if (coasters.some((c) => c.punishment.id === customDare.id)) {
        surfacedNaturally = true;
        break;
      }
    }
    expect(surfacedNaturally).toBe(true);

    // 2) Surfaces immediately when all curated punishments have already been used
    const allCuratedIds = CURATED_PUNISHMENTS.map((p) => p.id);
    const immediateCoasters = generatePunishmentCoasters({
      allowMixedGroup: false,
      customPunishments: [customDare],
      usedPunishmentIds: allCuratedIds,
      rng,
    });
    expect(immediateCoasters).toHaveLength(3);
    expect(immediateCoasters.some((c) => c.punishment.id === customDare.id)).toBe(true);
  });
});

describe('Web Audio Sound Engine (soundEngine)', () => {
  it('runs every SFX and haptic method safely in Node/Vitest without throwing', () => {
    const runAllMethods = () => {
      soundEngine.unlock();
      soundEngine.playTap();
      soundEngine.playIceClink();
      soundEngine.playShaker();
      soundEngine.playGachaSpin();
      soundEngine.playReveal(3);
      soundEngine.playReveal(4);
      soundEngine.playReveal(5);
      soundEngine.playFakeOutShatter();
      soundEngine.playRefuseSlam();
      soundEngine.playCoasterFlip(3);
      soundEngine.playCoasterFlip(4);
      soundEngine.playCoasterFlip(5);
      soundEngine.playCheers();
      soundEngine.playChickenOut();
      soundEngine.playReceiptPrint();
      soundEngine.haptic('light');
      soundEngine.haptic('medium');
      soundEngine.haptic('heavy');
      soundEngine.haptic('success');
      soundEngine.haptic('error');
      soundEngine.haptic('shatter');
      soundEngine.haptic('custom_unknown');
    };

    expect(() => {
      soundEngine.setEnabled(true);
      soundEngine.setHapticsEnabled(true);
      runAllMethods();

      soundEngine.setEnabled(false);
      soundEngine.setHapticsEnabled(false);
      runAllMethods();

      soundEngine.setEnabled(true);
      soundEngine.setHapticsEnabled(true);
    }).not.toThrow();
  });
});

describe('16+ Fermented Mode & German Classics', () => {
  it('strictly blocks all 18+ spirits and seltzers in 16+ mode even if passed in availableDrinks', () => {
    const rng = createSeededRng(161616);
    const bartenders: BartenderId[] = ['aoi', 'vexy', 'nyx'];

    for (let i = 0; i < 120; i++) {
      const order = generateDrinkOrder({
        ageMode: '16+',
        bartenderId: bartenders[i % 3],
        availableDrinks: DEFAULT_RAW_DRINKS,
        pityCounter: i % 8,
        roundNumber: i + 1,
        rng,
      });

      expect(order.ingredients.length).toBeGreaterThanOrEqual(1);
      for (const ing of order.ingredients) {
        expect(ing.minAge).toBe(16);
        expect(ing.category).not.toBe('spirit');
        expect(isDrinkAllowedForAgeMode(ing, '16+')).toBe(true);
      }
    }
  });

  it('produces varied real 16+ German mixes (not repetitive bare beer sips) across Aoi, Vexy, and Nyx', () => {
    const rng = createSeededRng(202616);
    const bar16 = getDrinksByIds(DEFAULT_SELECTED_DRINK_IDS_16);
    const bartenders: BartenderId[] = ['aoi', 'vexy', 'nyx'];

    const uniqueNames = new Set<string>();
    let multiIngredientCount = 0;

    for (let i = 0; i < 120; i++) {
      const order = generateDrinkOrder({
        ageMode: '16+',
        bartenderId: bartenders[i % 3],
        availableDrinks: bar16,
        pityCounter: i % 8,
        roundNumber: i + 1,
        rng,
      });

      uniqueNames.add(order.animeName);
      if (order.ingredients.length >= 2) {
        multiIngredientCount++;
      }
    }

    // Over 60% of 16+ pours should be actual mixes/combos rather than plain single-bottle sips
    expect(multiIngredientCount).toBeGreaterThan(70);
    // Rich name variety across 120 pours
    expect(uniqueNames.size).toBeGreaterThanOrEqual(12);
  });

  it('blocks minAge: 18 clothing punishments in 16+ mode even when allowMixedGroup is true', () => {
    const rng = createSeededRng(9191);
    for (let run = 0; run < 100; run++) {
      const coasters = generatePunishmentCoasters({
        ageMode: '16+',
        allowMixedGroup: true,
        customPunishments: [],
        usedPunishmentIds: [],
        rng,
      });
      expect(coasters).toHaveLength(3);
      for (const c of coasters) {
        expect(c.punishment.minAge ?? 16).toBe(16);
      }
    }
  });
});

describe('Recommended Shopping List Generator', () => {
  const modes: AgeMode[] = ['16+', '18+'];
  const vibes: ShoppingVibe[] = ['balanced', 'budget', 'alchemy', 'ruthless'];

  it('generates valid, age-compliant supermarket shopping lists for all modes and vibes', () => {
    for (const ageMode of modes) {
      for (const vibe of vibes) {
        const planSmall = generateShoppingList({ ageMode, vibe, groupSize: 3, variantIndex: 0 });
        const planLarge = generateShoppingList({ ageMode, vibe, groupSize: 10, variantIndex: 1 });

        expect(planSmall.items.length).toBeGreaterThanOrEqual(4);
        expect(planSmall.unlockedMixes.length).toBeGreaterThanOrEqual(3);
        expect(planSmall.hydrationTip.length).toBeGreaterThan(0);

        for (const item of planSmall.items) {
          if (ageMode === '16+') {
            expect(item.drink.minAge).toBe(16);
            expect(item.drink.category).not.toBe('spirit');
          }
          expect(item.quantityLabel.length).toBeGreaterThan(0);
          expect(item.aisleHint.length).toBeGreaterThan(0);
        }

        // Larger groups scale up quantities cleanly
        const smallText = formatShoppingListAsText(planSmall);
        const largeText = formatShoppingListAsText(planLarge);
        expect(smallText).toContain(ageMode);
        expect(smallText).toContain('3 friends');
        expect(largeText).toContain('10 friends');
      }
    }
  });
});
