import { CURATED_PUNISHMENTS } from '../data/punishments';
import type { AgeMode, CoasterOption, Punishment, Rarity } from '../types/game';

export interface GeneratePunishmentCoastersParams {
  ageMode?: AgeMode;
  allowMixedGroup: boolean;
  customPunishments: Punishment[];
  usedPunishmentIds: string[];
  rng?: () => number;
}

const COASTER_RARITY_WEIGHTS: Record<Rarity, number> = {
  3: 42,
  4: 36,
  5: 22,
};

function rollCoasterRarity(rng: () => number): Rarity {
  const total =
    COASTER_RARITY_WEIGHTS[3] + COASTER_RARITY_WEIGHTS[4] + COASTER_RARITY_WEIGHTS[5];
  const roll = rng() * total;
  if (roll < COASTER_RARITY_WEIGHTS[3]) return 3;
  if (roll < COASTER_RARITY_WEIGHTS[3] + COASTER_RARITY_WEIGHTS[4]) return 4;
  return 5;
}

function pickTargetRarities(rng: () => number): [Rarity, Rarity, Rarity] {
  const rarities: Rarity[] = [
    rollCoasterRarity(rng),
    rollCoasterRarity(rng),
    rollCoasterRarity(rng),
  ];

  // Guarantee at least 1 Chill (3★) or Spicy (4★) coaster (no triple-5★ trap)
  if (rarities[0] === 5 && rarities[1] === 5 && rarities[2] === 5) {
    const slot = Math.min(2, Math.floor(rng() * 3));
    rarities[slot] = rng() < 0.6 ? 3 : 4;
  }

  // Guarantee at least 1 Spicy (4★) or Unhinged (5★) coaster (keep refusing tense!)
  if (rarities[0] === 3 && rarities[1] === 3 && rarities[2] === 3) {
    const slot = Math.min(2, Math.floor(rng() * 3));
    rarities[slot] = rng() < 0.65 ? 4 : 5;
  }

  return [rarities[0], rarities[1], rarities[2]];
}

function pickWeightedPunishment(
  candidates: readonly Punishment[],
  usedSet: ReadonlySet<string>,
  rng: () => number,
): Punishment {
  // Give unused custom punishments a 2.5x weight so player-authored dares actually show up!
  let totalWeight = 0;
  const weights = candidates.map((p) => {
    const weight = p.isCustom && !usedSet.has(p.id) ? 2.5 : 1;
    totalWeight += weight;
    return weight;
  });

  let roll = rng() * totalWeight;
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) {
      return candidates[i];
    }
  }
  return candidates[candidates.length - 1];
}

function shuffleInPlace<T>(items: T[], rng: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

export function generatePunishmentCoasters(
  params: GeneratePunishmentCoastersParams,
): CoasterOption[] {
  const { ageMode = '18+', allowMixedGroup, customPunishments, usedPunishmentIds } = params;
  const rng = params.rng ?? Math.random;

  // Merge custom + curated punishments, deduplicating by ID (custom takes precedence)
  const mergedById = new Map<string, Punishment>();
  for (const punishment of CURATED_PUNISHMENTS) {
    mergedById.set(punishment.id, punishment);
  }
  for (const custom of customPunishments) {
    mergedById.set(custom.id, { ...custom, isCustom: true });
  }

  // Strictly filter out mixed-group dares when OFF, and 18+ clothing dares in 16+ mode
  const eligible = Array.from(mergedById.values()).filter((p) => {
    if (!allowMixedGroup && p.requiresMixedGroup) return false;
    if (ageMode === '16+' && p.minAge === 18) return false;
    return true;
  });

  const usedSet = new Set(usedPunishmentIds);
  const chosenIds = new Set<string>();
  const picked: Punishment[] = [];

  const targetRarities = pickTargetRarities(rng);

  for (const targetRarity of targetRarities) {
    const available = eligible.filter((p) => !chosenIds.has(p.id));
    if (available.length === 0) {
      break;
    }

    // Tiered fallback: prefer unused punishments matching the rolled rarity,
    // gracefully surfacing unused custom dares before recycling exhausted pools.
    const unusedMatching = available.filter(
      (p) => p.rarity === targetRarity && !usedSet.has(p.id),
    );
    const anyMatching = available.filter((p) => p.rarity === targetRarity);
    const unusedAny = available.filter((p) => !usedSet.has(p.id));

    let pool: Punishment[];
    if (unusedMatching.length > 0) {
      pool = unusedMatching;
    } else if (anyMatching.length > 0) {
      // If unused items exist in another rarity (e.g., an unused custom punishment when curated is exhausted),
      // let unused custom items still get surfaced cleanly before recycling used curated ones!
      const unusedCustom = unusedAny.filter((p) => p.isCustom);
      pool = unusedCustom.length > 0 ? unusedCustom : anyMatching;
    } else if (unusedAny.length > 0) {
      pool = unusedAny;
    } else {
      pool = available;
    }

    const selection = pickWeightedPunishment(pool, usedSet, rng);
    chosenIds.add(selection.id);
    picked.push(selection);
  }

  shuffleInPlace(picked, rng);

  const indices: readonly (0 | 1 | 2)[] = [0, 1, 2];
  return picked.slice(0, 3).map((punishment, i) => ({
    index: indices[i],
    punishment,
    flipped: false,
  }));
}
