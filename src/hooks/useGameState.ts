import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveSession,
  AgeMode,
  AppScreen,
  BartenderId,
  BartenderPose,
  GameConfig,
  PlayerStats,
  Rarity,
  RawDrink,
  TurnLogEntry,
} from '../types/game';
import { BARTENDERS, pickBartenderLine } from '../data/bartenders';
import {
  DEFAULT_RAW_DRINKS,
  DEFAULT_SELECTED_DRINK_IDS,
  DEFAULT_SELECTED_DRINK_IDS_16,
  isDrinkAllowedForAgeMode,
} from '../data/drinks';
import { generateDrinkOrder, shouldTriggerOnTheHouse } from '../engine/mixology';
import { generatePunishmentCoasters } from '../engine/punishmentEngine';
import { soundEngine } from '../engine/audio';

const STORAGE_KEY = 'kampai_config_v1';

const DEFAULT_CONFIG: GameConfig = {
  ageMode: '18+',
  bartenderId: 'aoi',
  selectedDrinkIds: [...DEFAULT_SELECTED_DRINK_IDS],
  customDrinks: [],
  players: [
    { id: 'p1', name: 'Player 1' },
    { id: 'p2', name: 'Player 2' },
    { id: 'p3', name: 'Player 3' },
    { id: 'p4', name: 'Player 4' },
  ],
  allowMixedGroupPunishments: false,
  customPunishments: [],
  soundEnabled: true,
  hapticsEnabled: true,
};

function isValidBartenderId(value: unknown): value is BartenderId {
  return typeof value === 'string' && value in BARTENDERS;
}

function isValidAgeMode(value: unknown): value is AgeMode {
  return value === '16+' || value === '18+';
}

function loadSavedConfig(): GameConfig {
  if (typeof window === 'undefined') {
    return DEFAULT_CONFIG;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;

    const parsed = JSON.parse(raw) as Partial<GameConfig>;
    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_CONFIG;
    }

    const ageMode: AgeMode = isValidAgeMode(parsed.ageMode)
      ? parsed.ageMode
      : DEFAULT_CONFIG.ageMode;

    const bartenderId: BartenderId = isValidBartenderId(parsed.bartenderId)
      ? parsed.bartenderId
      : DEFAULT_CONFIG.bartenderId;

    const selectedDrinkIds = Array.isArray(parsed.selectedDrinkIds)
      ? parsed.selectedDrinkIds
          .filter((id): id is string => typeof id === 'string')
          .map((id) => (id === 'wine' ? 'red_wine' : id))
      : [...DEFAULT_CONFIG.selectedDrinkIds];

    const customDrinks = Array.isArray(parsed.customDrinks)
      ? parsed.customDrinks
          .filter(
            (item): item is RawDrink =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.name === 'string',
          )
          .map((item) => ({
            ...item,
            minAge:
              item.minAge === 16 || item.minAge === 18
                ? item.minAge
                : item.category === 'spirit'
                  ? 18
                  : 16,
          }))
      : [];

    const players =
      Array.isArray(parsed.players) && parsed.players.length >= 2
        ? parsed.players
            .filter(
              (p): p is { id: string; name: string } =>
                Boolean(p) && typeof p.id === 'string' && typeof p.name === 'string',
            )
            .slice(0, 12)
        : DEFAULT_CONFIG.players.map((p) => ({ ...p }));

    const customPunishments = Array.isArray(parsed.customPunishments)
      ? parsed.customPunishments.filter(
          (item) =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            typeof item.text === 'string',
        )
      : [];

    return {
      ageMode,
      bartenderId,
      selectedDrinkIds,
      customDrinks,
      players: players.length >= 2 ? players : DEFAULT_CONFIG.players.map((p) => ({ ...p })),
      allowMixedGroupPunishments:
        typeof parsed.allowMixedGroupPunishments === 'boolean'
          ? parsed.allowMixedGroupPunishments
          : DEFAULT_CONFIG.allowMixedGroupPunishments,
      customPunishments,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_CONFIG.soundEnabled,
      hapticsEnabled:
        typeof parsed.hapticsEnabled === 'boolean'
          ? parsed.hapticsEnabled
          : DEFAULT_CONFIG.hapticsEnabled,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

function saveConfig(config: GameConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota or private browsing restrictions
  }
}

function rarityToServePose(rarity: Rarity): BartenderPose {
  if (rarity === 5) return 'serve_5star';
  if (rarity === 4) return 'serve_4star';
  return 'serve_3star';
}

function rarityToCouragePoints(rarity: Rarity): number {
  if (rarity === 5) return 3;
  if (rarity === 4) return 2;
  return 1;
}

function createInitialSession(config: GameConfig): ActiveSession {
  const allDrinks = [...DEFAULT_RAW_DRINKS, ...config.customDrinks].filter((drink) =>
    isDrinkAllowedForAgeMode(drink, config.ageMode),
  );
  const selectedSet = new Set(config.selectedDrinkIds);
  const chosenDrinks = allDrinks.filter((drink) => selectedSet.has(drink.id));
  const fallbackPool =
    config.ageMode === '16+'
      ? DEFAULT_RAW_DRINKS.filter((d) => DEFAULT_SELECTED_DRINK_IDS_16.includes(d.id))
      : DEFAULT_RAW_DRINKS.slice(0, 1);
  const sessionDrinks = chosenDrinks.length > 0 ? chosenDrinks : fallbackPool;

  const namedPlayers = config.players
    .map((player) => ({ id: player.id, name: player.name.trim() }))
    .filter((player) => player.name.length > 0);

  const resolvedPlayers =
    namedPlayers.length >= 2
      ? namedPlayers
      : config.players.map((player, index) => ({
          id: player.id,
          name: player.name.trim() || `Player ${index + 1}`,
        }));

  const playerStats: PlayerStats[] = resolvedPlayers.map((player) => ({
    id: player.id,
    name: player.name,
    turnsTaken: 0,
    drinksAccepted: 0,
    fiveStarsSurvived: 0,
    weirdMixesSurvived: 0,
    refusals: 0,
    punishmentsCompleted: 0,
    chickenedOut: 0,
    courageScore: 0,
  }));

  const profile = BARTENDERS[config.bartenderId];

  return {
    ageMode: config.ageMode,
    bartenderId: profile.id,
    drinks: sessionDrinks,
    players: playerStats,
    currentPlayerIndex: 0,
    roundNumber: 1,
    turnsCompleted: 0,
    pityCounter: 0,
    turnsSinceGroupToast: 0,
    phase: 'ready',
    currentOrder: null,
    coasters: [],
    selectedCoasterIndex: null,
    bartenderSpeech: pickBartenderLine(profile.id, 'welcome'),
    bartenderPose: 'idle',
    usedPunishmentIds: [],
    history: [],
    startedAt: Date.now(),
  };
}

function advanceTurn(
  prev: ActiveSession,
  params: {
    updatePlayer: (player: PlayerStats) => PlayerStats;
    logEntry: TurnLogEntry;
    defaultSpeech: string;
  },
): ActiveSession {
  const updatedPlayers = prev.players.map((player, idx) =>
    idx === prev.currentPlayerIndex ? params.updatePlayer(player) : player,
  );

  const nextTurnsCompleted = prev.turnsCompleted + 1;
  const nextTurnsSinceGroupToast = prev.turnsSinceGroupToast + 1;
  const nextPityCounter = prev.currentOrder?.rarity === 5 ? 0 : prev.pityCounter + 1;

  const playerCount = Math.max(1, updatedPlayers.length);
  const nextPlayerIndex = (prev.currentPlayerIndex + 1) % playerCount;
  const nextRoundNumber = nextPlayerIndex === 0 ? prev.roundNumber + 1 : prev.roundNumber;

  const triggerGroupToast = shouldTriggerOnTheHouse(
    nextTurnsCompleted,
    nextTurnsSinceGroupToast,
  );

  return {
    ...prev,
    players: updatedPlayers,
    currentPlayerIndex: nextPlayerIndex,
    roundNumber: nextRoundNumber,
    turnsCompleted: nextTurnsCompleted,
    pityCounter: nextPityCounter,
    turnsSinceGroupToast: triggerGroupToast ? 0 : nextTurnsSinceGroupToast,
    phase: triggerGroupToast ? 'on_the_house' : 'ready',
    currentOrder: null,
    coasters: [],
    selectedCoasterIndex: null,
    bartenderPose: triggerGroupToast ? 'serve_5star' : 'idle',
    bartenderSpeech: triggerGroupToast
      ? pickBartenderLine(prev.bartenderId, 'onTheHouse')
      : params.defaultSpeech,
    history: [...prev.history, params.logEntry],
  };
}

export type ConfigUpdater = Partial<GameConfig> | ((prev: GameConfig) => GameConfig);

export function useGameState() {
  const [screen, setScreen] = useState<AppScreen>('setup');
  const [config, setConfig] = useState<GameConfig>(() => loadSavedConfig());
  const [session, setSession] = useState<ActiveSession | null>(null);

  const configRef = useRef<GameConfig>(config);
  const sessionRef = useRef<ActiveSession | null>(session);
  configRef.current = config;
  sessionRef.current = session;

  // Persist config safely
  useEffect(() => {
    saveConfig(config);
  }, [config]);

  // Keep Web Audio & Haptics synchronized with user settings
  useEffect(() => {
    soundEngine.setEnabled(config.soundEnabled);
    soundEngine.setHapticsEnabled(config.hapticsEnabled);
  }, [config.soundEnabled, config.hapticsEnabled]);

  const updateConfig = useCallback((updater: ConfigUpdater) => {
    setConfig((prev) =>
      typeof updater === 'function' ? updater(prev) : { ...prev, ...updater },
    );
  }, []);

  const startSession = useCallback(() => {
    soundEngine.unlock();
    const nextSession = createInitialSession(configRef.current);
    setSession(nextSession);
    setScreen('playing');
  }, []);

  const triggerPour = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== 'ready') return;

    soundEngine.unlock();
    soundEngine.playShaker();
    soundEngine.haptic('medium');

    const recentOrderNames = current.history
      .slice(-3)
      .map((entry) => entry.orderName);

    const order = generateDrinkOrder({
      ageMode: current.ageMode,
      bartenderId: current.bartenderId,
      availableDrinks: current.drinks,
      pityCounter: current.pityCounter,
      roundNumber: current.roundNumber,
      recentOrderNames,
    });

    const mixingSpeech = pickBartenderLine(current.bartenderId, 'mixing');

    setSession((prev) => {
      if (!prev || prev.phase !== 'ready') return prev;
      return {
        ...prev,
        phase: 'mixing',
        bartenderPose: 'mixing',
        currentOrder: order,
        coasters: [],
        selectedCoasterIndex: null,
        bartenderSpeech: mixingSpeech,
      };
    });
  }, []);

  const finishMixing = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== 'mixing') return;

    soundEngine.playGachaSpin();

    setSession((prev) => {
      if (!prev || prev.phase !== 'mixing') return prev;
      return {
        ...prev,
        phase: 'gacha_reveal',
      };
    });
  }, []);

  const finishGachaReveal = useCallback(() => {
    setSession((prev) => {
      if (!prev || prev.phase !== 'gacha_reveal' || !prev.currentOrder) return prev;
      return {
        ...prev,
        phase: 'drink_card',
        bartenderPose: rarityToServePose(prev.currentOrder.rarity),
        bartenderSpeech: prev.currentOrder.bartenderLine,
      };
    });
  }, []);

  const acceptDrink = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== 'drink_card' || !current.currentOrder) return;

    soundEngine.playCheers();
    soundEngine.haptic('success');

    setSession((prev) => {
      if (!prev || prev.phase !== 'drink_card' || !prev.currentOrder) return prev;
      const order = prev.currentOrder;
      const activePlayer = prev.players[prev.currentPlayerIndex];
      if (!activePlayer) return prev;

      return advanceTurn(prev, {
        updatePlayer: (player) => ({
          ...player,
          turnsTaken: player.turnsTaken + 1,
          drinksAccepted: player.drinksAccepted + 1,
          fiveStarsSurvived: player.fiveStarsSurvived + (order.rarity === 5 ? 1 : 0),
          weirdMixesSurvived: player.weirdMixesSurvived + (order.isWeirdMix ? 1 : 0),
          courageScore: player.courageScore + rarityToCouragePoints(order.rarity),
        }),
        logEntry: {
          round: prev.roundNumber,
          playerId: activePlayer.id,
          playerName: activePlayer.name,
          orderName: order.animeName,
          rarity: order.rarity,
          isWeirdMix: order.isWeirdMix,
          outcome: 'drank',
        },
        defaultSpeech: pickBartenderLine(prev.bartenderId, 'drank'),
      });
    });
  }, []);

  const refuseDrink = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== 'drink_card') return;

    soundEngine.playRefuseSlam();
    soundEngine.haptic('refuse');

    const latestConfig = configRef.current;
    const coasters = generatePunishmentCoasters({
      ageMode: current.ageMode,
      allowMixedGroup: latestConfig.allowMixedGroupPunishments,
      customPunishments: latestConfig.customPunishments,
      usedPunishmentIds: current.usedPunishmentIds,
    });
    const refusedSpeech = pickBartenderLine(current.bartenderId, 'refused');

    setSession((prev) => {
      if (!prev || prev.phase !== 'drink_card') return prev;
      return {
        ...prev,
        phase: 'refused_pick',
        bartenderPose: 'refused',
        bartenderSpeech: refusedSpeech,
        coasters,
        selectedCoasterIndex: null,
      };
    });
  }, []);

  const pickCoaster = useCallback((index: number) => {
    const current = sessionRef.current;
    if (!current || current.phase !== 'refused_pick') return;

    const chosen = current.coasters[index];
    if (!chosen) return;

    // Coaster flip audio already played immediately on tap in CoasterPunishmentPicker
    soundEngine.haptic(chosen.punishment.rarity === 5 ? 'heavy' : 'flip');

    setSession((prev) => {
      if (!prev || prev.phase !== 'refused_pick') return prev;
      const target = prev.coasters[index];
      if (!target) return prev;

      const updatedCoasters = prev.coasters.map((coaster, i) =>
        i === index ? { ...coaster, flipped: true } : coaster,
      );

      const usedIds = prev.usedPunishmentIds.includes(target.punishment.id)
        ? prev.usedPunishmentIds
        : [...prev.usedPunishmentIds, target.punishment.id];

      const coasterSpeech =
        target.punishment.rarity === 5
          ? '5★ UNHINGED coaster!! The whole table is watching — pay your tab!'
          : target.punishment.rarity === 4
            ? '4★ Spicy coaster! Should have just taken the drink.'
            : '3★ Chill coaster — you got lucky this time!';

      return {
        ...prev,
        coasters: updatedCoasters,
        selectedCoasterIndex: index,
        usedPunishmentIds: usedIds,
        bartenderSpeech: coasterSpeech,
        phase: 'punishment',
      };
    });
  }, []);

  const completePunishment = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== 'punishment') return;

    soundEngine.playCheers();
    soundEngine.haptic('success');

    setSession((prev) => {
      if (!prev || prev.phase !== 'punishment') return prev;
      const activePlayer = prev.players[prev.currentPlayerIndex];
      if (!activePlayer) return prev;

      const chosenCoaster =
        prev.selectedCoasterIndex !== null
          ? prev.coasters[prev.selectedCoasterIndex] ?? null
          : null;
      const punishment = chosenCoaster?.punishment ?? null;
      const order = prev.currentOrder;

      return advanceTurn(prev, {
        updatePlayer: (player) => ({
          ...player,
          turnsTaken: player.turnsTaken + 1,
          refusals: player.refusals + 1,
          punishmentsCompleted: player.punishmentsCompleted + 1,
          courageScore: player.courageScore + 1,
        }),
        logEntry: {
          round: prev.roundNumber,
          playerId: activePlayer.id,
          playerName: activePlayer.name,
          orderName: order?.animeName ?? 'Refused Pour',
          rarity: order?.rarity ?? 3,
          isWeirdMix: order?.isWeirdMix ?? false,
          outcome: 'punished',
          punishmentTitle: punishment?.title,
          punishmentRarity: punishment?.rarity,
        },
        defaultSpeech: pickBartenderLine(prev.bartenderId, 'punishmentDone'),
      });
    });
  }, []);

  const chickenOutOfPunishment = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== 'punishment') return;

    soundEngine.playChickenOut();
    soundEngine.haptic('chicken');

    const speech = pickBartenderLine(current.bartenderId, 'chickenedOut');

    setSession((prev) => {
      if (!prev || prev.phase !== 'punishment') return prev;
      return {
        ...prev,
        phase: 'double_down',
        bartenderPose: 'refused',
        bartenderSpeech: speech,
      };
    });
  }, []);

  const completeDoubleDown = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== 'double_down') return;

    soundEngine.playCheers();
    soundEngine.haptic('cheers');

    setSession((prev) => {
      if (!prev || prev.phase !== 'double_down') return prev;
      const activePlayer = prev.players[prev.currentPlayerIndex];
      if (!activePlayer) return prev;

      const order = prev.currentOrder;
      const chosenCoaster =
        prev.selectedCoasterIndex !== null
          ? prev.coasters[prev.selectedCoasterIndex] ?? null
          : null;
      const punishment = chosenCoaster?.punishment ?? null;

      return advanceTurn(prev, {
        updatePlayer: (player) => ({
          ...player,
          turnsTaken: player.turnsTaken + 1,
          refusals: player.refusals + 1,
          chickenedOut: player.chickenedOut + 1,
          fiveStarsSurvived: player.fiveStarsSurvived + (order?.rarity === 5 ? 1 : 0),
          weirdMixesSurvived: player.weirdMixesSurvived + (order?.isWeirdMix ? 1 : 0),
          courageScore: player.courageScore + 2,
        }),
        logEntry: {
          round: prev.roundNumber,
          playerId: activePlayer.id,
          playerName: activePlayer.name,
          orderName: order?.animeName ?? 'Double Down',
          rarity: order?.rarity ?? 4,
          isWeirdMix: order?.isWeirdMix ?? false,
          outcome: 'chickened_out',
          punishmentTitle: punishment?.title,
          punishmentRarity: punishment?.rarity,
        },
        defaultSpeech: pickBartenderLine(prev.bartenderId, 'drank'),
      });
    });
  }, []);

  const completeOnTheHouse = useCallback(() => {
    const current = sessionRef.current;
    if (!current || current.phase !== 'on_the_house') return;

    soundEngine.playCheers();
    soundEngine.haptic('cheers');

    setSession((prev) => {
      if (!prev || prev.phase !== 'on_the_house') return prev;
      const activePlayer = prev.players[prev.currentPlayerIndex];
      const nextHistory: TurnLogEntry[] = activePlayer
        ? [
            ...prev.history,
            {
              round: prev.roundNumber,
              playerId: activePlayer.id,
              playerName: 'Everyone',
              orderName: 'On the House Toast',
              rarity: 5,
              isWeirdMix: false,
              outcome: 'on_the_house',
            },
          ]
        : prev.history;

      return {
        ...prev,
        turnsSinceGroupToast: 0,
        phase: 'ready',
        bartenderPose: 'idle',
        bartenderSpeech: pickBartenderLine(prev.bartenderId, 'drank'),
        history: nextHistory,
      };
    });
  }, []);

  const closeBar = useCallback(() => {
    setScreen('receipt');
  }, []);

  const restartWithSameSetup = useCallback(() => {
    soundEngine.unlock();
    const nextSession = createInitialSession(configRef.current);
    setSession(nextSession);
    setScreen('playing');
  }, []);

  const returnToSetup = useCallback(() => {
    setScreen('setup');
  }, []);

  return {
    screen,
    config,
    session,
    updateConfig,
    startSession,
    triggerPour,
    finishMixing,
    finishGachaReveal,
    acceptDrink,
    refuseDrink,
    pickCoaster,
    completePunishment,
    chickenOutOfPunishment,
    completeDoubleDown,
    completeOnTheHouse,
    closeBar,
    restartWithSameSetup,
    returnToSetup,
  };
}
