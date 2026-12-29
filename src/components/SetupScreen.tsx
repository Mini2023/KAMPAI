import { useId, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Flame,
  Image as ImageIcon,
  Plus,
  ShoppingCart,
  Sparkles,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AgeMode,
  BartenderId,
  BartenderPose,
  BartenderProfile,
  DrinkCategory,
  GameConfig,
  Punishment,
  RawDrink,
} from '../types/game';
import { BARTENDER_LIST } from '../data/bartenders';
import {
  DEFAULT_RAW_DRINKS,
  DEFAULT_SELECTED_DRINK_IDS_16,
  isDrinkAllowedForAgeMode,
} from '../data/drinks';
import { CURATED_PUNISHMENTS } from '../data/punishments';
import { getRarityMeta } from '../engine/mixology';
import { soundEngine } from '../engine/audio';
import type { AssetEntry } from '../hooks/useAssetLoader';
import { BartenderFallbackSvg } from './BartenderFallbackSvg';
import { CustomDrinkModal, CustomPunishmentModal } from './CustomItemModal';
import { AssetStatusModal } from './AssetStatusModal';
import { ShoppingListModal } from './ShoppingListModal';

export interface SetupScreenProps {
  config: GameConfig;
  onUpdateConfig: (updater: (prev: GameConfig) => GameConfig) => void;
  onStart: () => void;
  getSpriteUrl: (id: BartenderId, pose: BartenderPose) => string | null;
  assetEntries: AssetEntry[];
  loadedAssets: number;
  totalAssets: number;
  isScanningAssets: boolean;
  onRescanAssets: () => void;
}

const DRINK_SECTIONS: ReadonlyArray<{
  category: DrinkCategory;
  title18: string;
  title16: string;
  kanji: string;
}> = [
  { category: 'spirit', title18: 'Spirits (18+)', title16: 'Spirits (18+)', kanji: '蒸留酒' },
  { category: 'light', title18: 'Beer, Wine & Fermented', title16: '16+ Beer, Wine & Fermented', kanji: '醸造酒' },
  { category: 'mixer', title18: 'Mixers & Chasers', title16: 'Mixers & Juices', kanji: '割材' },
];

const METER_SLOTS = [1, 2, 3, 4, 5] as const;

function getBartenderMeterStats(profile: BartenderProfile): {
  strengthLevel: number;
  strengthText: string;
  weirdLevel: number;
  weirdText: string;
} {
  const rawStrength = Math.round(
    ((profile.intensityBias - 0.85) / 0.45) * 3 + (profile.rarityWeights[5] / 30) * 2,
  );
  const strengthLevel = Math.max(1, Math.min(5, rawStrength));
  const strengthLabels = ['Mild', 'Chill', 'Balanced', 'Strong', 'Ruthless'] as const;

  const avgWeird = (profile.weirdMixChance[4] + profile.weirdMixChance[5]) / 2;
  const weirdLevel = Math.max(1, Math.min(5, Math.round(avgWeird * 7.5)));
  const weirdLabels = ['Classic', 'Twisted', 'Quirky', 'Wild', 'Unhinged'] as const;

  return {
    strengthLevel,
    strengthText: strengthLabels[strengthLevel - 1] ?? 'Balanced',
    weirdLevel,
    weirdText: weirdLabels[weirdLevel - 1] ?? 'Classic',
  };
}

export function SetupScreen({
  config,
  onUpdateConfig,
  onStart,
  getSpriteUrl,
  assetEntries,
  loadedAssets,
  totalAssets,
  isScanningAssets,
  onRescanAssets,
}: SetupScreenProps) {
  const [drinkModalOpen, setDrinkModalOpen] = useState(false);
  const [punishmentModalOpen, setPunishmentModalOpen] = useState(false);
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [shoppingModalOpen, setShoppingModalOpen] = useState(false);

  const mixedSwitchId = useId();
  const mixedDescId = useId();
  const validationId = useId();

  const allDrinks = useMemo(
    () =>
      [...DEFAULT_RAW_DRINKS, ...config.customDrinks].filter((drink) =>
        isDrinkAllowedForAgeMode(drink, config.ageMode),
      ),
    [config.customDrinks, config.ageMode],
  );

  const selectedDrinkSet = useMemo(
    () => new Set(config.selectedDrinkIds),
    [config.selectedDrinkIds],
  );

  const validSelectedCount = useMemo(
    () => allDrinks.filter((drink) => selectedDrinkSet.has(drink.id)).length,
    [allDrinks, selectedDrinkSet],
  );

  const namedPlayersCount = useMemo(
    () => config.players.filter((player) => player.name.trim().length > 0).length,
    [config.players],
  );

  const activeCuratedPunishmentCount = useMemo(
    () =>
      CURATED_PUNISHMENTS.filter((item) => {
        if (!config.allowMixedGroupPunishments && item.requiresMixedGroup) return false;
        if (config.ageMode === '16+' && item.minAge === 18) return false;
        return true;
      }).length,
    [config.allowMixedGroupPunishments, config.ageMode],
  );

  const validationIssues: string[] = [];
  if (validSelectedCount < 1) {
    validationIssues.push('Select at least 1 drink on your table');
  }
  if (namedPlayersCount < 2) {
    validationIssues.push('Enter names for at least 2 players');
  }
  const canStart = validationIssues.length === 0;

  const handleToggleSound = () => {
    soundEngine.unlock();
    const nextEnabled = !config.soundEnabled;
    onUpdateConfig((prev) => ({
      ...prev,
      soundEnabled: nextEnabled,
    }));
    if (nextEnabled) {
      soundEngine.playTap();
    }
  };

  const handleSelectAgeMode = (nextMode: AgeMode) => {
    if (nextMode === config.ageMode) return;
    soundEngine.unlock();
    soundEngine.playTap();
    onUpdateConfig((prev) => {
      if (nextMode === '16+') {
        const combined = [...DEFAULT_RAW_DRINKS, ...prev.customDrinks];
        const byId = new Map(combined.map((d) => [d.id, d]));
        const allowedSelected = prev.selectedDrinkIds.filter((id) => {
          const drink = byId.get(id);
          return drink ? isDrinkAllowedForAgeMode(drink, '16+') : false;
        });
        const hasEnoughLightBases =
          allowedSelected.filter((id) => byId.get(id)?.category === 'light').length >= 2;
        const nextIds = hasEnoughLightBases
          ? allowedSelected
          : Array.from(new Set([...allowedSelected, ...DEFAULT_SELECTED_DRINK_IDS_16]));
        return {
          ...prev,
          ageMode: '16+',
          selectedDrinkIds: nextIds,
        };
      }
      return {
        ...prev,
        ageMode: '18+',
      };
    });
  };

  const handleApplyShoppingList = (nextAgeMode: AgeMode, drinkIds: string[]) => {
    onUpdateConfig((prev) => ({
      ...prev,
      ageMode: nextAgeMode,
      selectedDrinkIds: Array.from(new Set(drinkIds)),
    }));
  };

  const handleSelectBartender = (bartenderId: BartenderId) => {
    soundEngine.unlock();
    soundEngine.playTap();
    onUpdateConfig((prev) => ({
      ...prev,
      bartenderId,
    }));
  };

  const handleToggleDrink = (drinkId: string) => {
    soundEngine.unlock();
    soundEngine.playIceClink();
    onUpdateConfig((prev) => {
      const exists = prev.selectedDrinkIds.includes(drinkId);
      return {
        ...prev,
        selectedDrinkIds: exists
          ? prev.selectedDrinkIds.filter((id) => id !== drinkId)
          : [...prev.selectedDrinkIds, drinkId],
      };
    });
  };

  const handleAddCustomDrink = (drink: RawDrink) => {
    onUpdateConfig((prev) => ({
      ...prev,
      customDrinks: [...prev.customDrinks, drink],
      selectedDrinkIds: [...prev.selectedDrinkIds, drink.id],
    }));
  };

  const handleDeleteCustomDrink = (drinkId: string) => {
    soundEngine.playTap();
    onUpdateConfig((prev) => ({
      ...prev,
      customDrinks: prev.customDrinks.filter((drink) => drink.id !== drinkId),
      selectedDrinkIds: prev.selectedDrinkIds.filter((id) => id !== drinkId),
    }));
  };

  const handlePlayerNameChange = (playerId: string, name: string) => {
    onUpdateConfig((prev) => ({
      ...prev,
      players: prev.players.map((player) =>
        player.id === playerId ? { ...player, name } : player,
      ),
    }));
  };

  const handleAddPlayer = () => {
    if (config.players.length >= 12) return;
    soundEngine.playTap();
    onUpdateConfig((prev) => ({
      ...prev,
      players: [
        ...prev.players,
        {
          id: `player-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: `Player ${prev.players.length + 1}`,
        },
      ],
    }));
  };

  const handleRemovePlayer = (playerId: string) => {
    if (config.players.length <= 2) return;
    soundEngine.playTap();
    onUpdateConfig((prev) => ({
      ...prev,
      players: prev.players.filter((player) => player.id !== playerId),
    }));
  };

  const handleMovePlayer = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= config.players.length) return;
    soundEngine.playTap();
    onUpdateConfig((prev) => {
      const nextPlayers = [...prev.players];
      const [moved] = nextPlayers.splice(index, 1);
      if (!moved) return prev;
      nextPlayers.splice(targetIndex, 0, moved);
      return {
        ...prev,
        players: nextPlayers,
      };
    });
  };

  const handleToggleMixedGroup = (checked: boolean) => {
    soundEngine.playTap();
    onUpdateConfig((prev) => ({
      ...prev,
      allowMixedGroupPunishments: checked,
    }));
  };

  const handleAddCustomPunishment = (punishment: Punishment) => {
    onUpdateConfig((prev) => ({
      ...prev,
      customPunishments: [...prev.customPunishments, punishment],
    }));
  };

  const handleRemoveCustomPunishment = (punishmentId: string) => {
    soundEngine.playTap();
    onUpdateConfig((prev) => ({
      ...prev,
      customPunishments: prev.customPunishments.filter((item) => item.id !== punishmentId),
    }));
  };

  const handleStartClick = () => {
    soundEngine.unlock();
    if (!canStart) {
      soundEngine.playTap();
      return;
    }
    soundEngine.playCheers();
    onStart();
  };

  return (
    <div className="setup-screen" data-bartender={config.bartenderId}>
      <header className="setup-header">
        <div className="brand-lockup">
          <span className="jp-badge" lang="ja">
            乾杯！AFTER HOURS
          </span>
          <h1 className="brand-logo">KAMPAI!</h1>
          <p className="brand-subtitle">One phone in the center. Zero boring pours.</p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className={`icon-pill-btn${config.soundEnabled ? ' is-active' : ''}`}
            onClick={handleToggleSound}
            aria-pressed={config.soundEnabled}
            aria-label={config.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {config.soundEnabled ? (
              <Volume2 size={18} aria-hidden="true" />
            ) : (
              <VolumeX size={18} aria-hidden="true" />
            )}
            <span className="icon-pill-text">{config.soundEnabled ? 'SFX' : 'MUTE'}</span>
          </button>

          <button
            type="button"
            className="icon-pill-btn"
            onClick={() => {
              soundEngine.playTap();
              setAssetModalOpen(true);
            }}
            aria-label={`Custom art status: ${loadedAssets} of ${totalAssets} loaded`}
          >
            <ImageIcon size={18} aria-hidden="true" />
            <span className="icon-pill-text">
              Art {loadedAssets}/{totalAssets}
            </span>
          </button>
        </div>
      </header>

      <main className="setup-main">
        {/* Bar Age Mode (16+ German Fermented vs 18+ Full Bar) + Store List Quick Action */}
        <section className="age-mode-banner" aria-label="Bar age mode and store shopping list">
          <div className="age-mode-top">
            <div className="age-pill-switch" role="group" aria-label="Bar age mode">
              <button
                type="button"
                className={`age-pill-btn${config.ageMode === '16+' ? ' is-active' : ''}`}
                aria-pressed={config.ageMode === '16+'}
                onClick={() => handleSelectAgeMode('16+')}
              >
                <span>16+</span>
                <span className="age-pill-sub">Beer &amp; Wine</span>
              </button>
              <button
                type="button"
                className={`age-pill-btn${config.ageMode === '18+' ? ' is-active' : ''}`}
                aria-pressed={config.ageMode === '18+'}
                onClick={() => handleSelectAgeMode('18+')}
              >
                <span>18+</span>
                <span className="age-pill-sub">Full Bar</span>
              </button>
            </div>

            <button
              type="button"
              className="store-list-trigger"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playTap();
                setShoppingModalOpen(true);
              }}
            >
              <ShoppingCart size={16} aria-hidden="true" />
              <span>Store List</span>
            </button>
          </div>

          <p className="age-mode-helper">
            {config.ageMode === '16+'
              ? '16+ Mode (JuSchG): Beer, Weizen, Wine, Prosecco, Cider, Mead, Sake & real German 16+ mixes — zero distilled spirits.'
              : '18+ Mode: Full bar with Vodka, Whiskey, Rum, Gin, Tequila, Jägermeister, liqueurs & straight shots.'}
          </p>
        </section>

        {/* Section 1: Choose Your Bartender */}
        <section className="setup-section">
          <div className="section-heading-row">
            <div>
              <span className="section-jp" lang="ja">
                バーテンダー選択
              </span>
              <h2 className="section-title">1. Choose Your Bartender</h2>
            </div>
            <span className="section-chip">3 Styles</span>
          </div>

          <div className="bartender-grid">
            {BARTENDER_LIST.map((bartender) => {
              const isSelected = config.bartenderId === bartender.id;
              const spriteUrl = getSpriteUrl(bartender.id, 'idle');
              const meters = getBartenderMeterStats(bartender);

              return (
                <button
                  key={bartender.id}
                  type="button"
                  data-bartender={bartender.id}
                  className={`bartender-card${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectBartender(bartender.id)}
                >
                  <div className="bartender-portrait-frame">
                    {spriteUrl ? (
                      <img
                        src={spriteUrl}
                        alt={`${bartender.name}, ${bartender.title}`}
                        className="bartender-card-img"
                        decoding="async"
                      />
                    ) : (
                      <BartenderFallbackSvg
                        bartenderId={bartender.id}
                        pose="idle"
                        className="bartender-card-svg"
                      />
                    )}
                    <span className="bartender-kanji-tag" lang="ja" aria-hidden="true">
                      {bartender.kanji}
                    </span>
                    {isSelected && (
                      <span className="bartender-selected-badge">
                        <Check size={14} aria-hidden="true" />
                        <span>ACTIVE</span>
                      </span>
                    )}
                  </div>

                  <div className="bartender-card-body">
                    <div className="bartender-card-header">
                      <strong className="bartender-card-name">{bartender.name}</strong>
                      <span className="bartender-style-badge">{bartender.styleBadge}</span>
                    </div>
                    <p className="bartender-card-title">{bartender.title}</p>
                    <p className="bartender-card-tagline">{bartender.tagline}</p>

                    <div className="bartender-meters">
                      <div className="meter-row">
                        <span className="meter-label">
                          <Flame size={13} aria-hidden="true" />
                          <span>Strength</span>
                        </span>
                        <div className="meter-bars" aria-hidden="true">
                          {METER_SLOTS.map((slot) => (
                            <span
                              key={slot}
                              className={`meter-pip${slot <= meters.strengthLevel ? ' is-filled' : ''}`}
                            />
                          ))}
                        </div>
                        <span className="meter-value">
                          {meters.strengthText}
                        </span>
                      </div>

                      <div className="meter-row">
                        <span className="meter-label">
                          <Sparkles size={13} aria-hidden="true" />
                          <span>Weird Mix</span>
                        </span>
                        <div className="meter-bars" aria-hidden="true">
                          {METER_SLOTS.map((slot) => (
                            <span
                              key={slot}
                              className={`meter-pip${slot <= meters.weirdLevel ? ' is-filled' : ''}`}
                            />
                          ))}
                        </div>
                        <span className="meter-value">
                          {meters.weirdText}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 2: Raw Drinks on Your Table */}
        <section className="setup-section">
          <div className="section-heading-row">
            <div>
              <span className="section-jp" lang="ja">
                テーブルのお酒
              </span>
              <h2 className="section-title">2. Drinks On Your Table</h2>
            </div>
            <span
              className={`section-chip${validSelectedCount === 0 ? ' is-warning' : ''}`}
            >
              {validSelectedCount} selected
            </span>
          </div>

          <p className="section-helper">
            {config.ageMode === '16+'
              ? 'Tap the 16+ beers, wines, Prosecco & mixers on your table. Your bartender unlocks real German mixes like Bananenweizen, Kalte Muschi, Sekt-O & Hugo!'
              : 'Tap every raw bottle, can, or mixer sitting on your table. Your bartender invents real combos & dares using only what you pick!'}
          </p>

          <div className="drink-utility-row">
            <button
              type="button"
              className="btn-store-banner"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playTap();
                setShoppingModalOpen(true);
              }}
            >
              <ShoppingCart size={17} aria-hidden="true" />
              <span>At the store? Generate a {config.ageMode} Shopping List</span>
            </button>

            <button
              type="button"
              className="btn-add-outline"
              onClick={() => {
                soundEngine.playTap();
                setDrinkModalOpen(true);
              }}
            >
              <Plus size={18} aria-hidden="true" />
              <span>
                {config.ageMode === '16+'
                  ? 'Add Custom 16+ Drink (Spezi, Club-Mate, Glühwein…)'
                  : 'Add Custom Drink (Korn, Pfeffi, Spezi, Club-Mate…)'}
              </span>
            </button>
          </div>

          <div className="drink-groups">
            {DRINK_SECTIONS.map((group) => {
              const drinksInGroup = allDrinks.filter(
                (drink) => drink.category === group.category,
              );
              if (drinksInGroup.length === 0) return null;

              return (
                <div key={group.category} className="drink-group">
                  <h3 className="drink-group-heading">
                    <span>{config.ageMode === '16+' ? group.title16 : group.title18}</span>
                    <span className="drink-group-jp" lang="ja">
                      {group.kanji}
                    </span>
                  </h3>

                  <div className="drink-tile-grid">
                    {drinksInGroup.map((drink) => {
                      const isSelected = selectedDrinkSet.has(drink.id);
                      return (
                        <div
                          key={drink.id}
                          className={`drink-tile-wrap${isSelected ? ' is-selected' : ''}`}
                        >
                          <button
                            type="button"
                            className={`drink-tile${isSelected ? ' is-selected' : ''}`}
                            aria-pressed={isSelected}
                            onClick={() => handleToggleDrink(drink.id)}
                          >
                            <span className="drink-tile-emoji" aria-hidden="true">
                              {drink.emoji}
                            </span>
                            <span className="drink-tile-name">{drink.name}</span>
                            <span className="drink-tile-check" aria-hidden="true">
                              {isSelected ? <Check size={14} /> : '+'}
                            </span>
                          </button>

                          {drink.isCustom && (
                            <button
                              type="button"
                              className="drink-tile-delete"
                              onClick={() => handleDeleteCustomDrink(drink.id)}
                              aria-label={`Remove custom drink ${drink.name}`}
                            >
                              <X size={14} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 3: Players (Circular Turn Order) */}
        <section className="setup-section">
          <div className="section-heading-row">
            <div>
              <span className="section-jp" lang="ja">
                参加メンバー
              </span>
              <h2 className="section-title">3. Players (Circular Order)</h2>
            </div>
            <span className="section-chip">{config.players.length} seated</span>
          </div>

          <p className="section-helper">
            Order players clockwise around the phone so turns naturally flow around the table.
          </p>

          <ol className="player-setup-list">
            {config.players.map((player, index) => {
              const inputId = `player-name-${player.id}`;
              const displayLabel = player.name.trim() || `Player ${index + 1}`;
              return (
                <li key={player.id} className="player-setup-row">
                  <span className="player-seat-badge" aria-hidden="true">
                    #{index + 1}
                  </span>
                  <label htmlFor={inputId} className="visually-hidden">
                    Player {index + 1} name
                  </label>
                  <input
                    id={inputId}
                    type="text"
                    className="player-name-input"
                    value={player.name}
                    onChange={(e) => handlePlayerNameChange(player.id, e.target.value)}
                    placeholder={`Player ${index + 1}`}
                    maxLength={20}
                    enterKeyHint={index === config.players.length - 1 ? 'done' : 'next'}
                  />
                  <div className="player-row-controls">
                    <button
                      type="button"
                      className="player-icon-btn"
                      onClick={() => handleMovePlayer(index, -1)}
                      disabled={index === 0}
                      aria-label={`Move ${displayLabel} earlier in turn order`}
                    >
                      <ArrowUp size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="player-icon-btn"
                      onClick={() => handleMovePlayer(index, 1)}
                      disabled={index === config.players.length - 1}
                      aria-label={`Move ${displayLabel} later in turn order`}
                    >
                      <ArrowDown size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="player-icon-btn is-danger"
                      onClick={() => handleRemovePlayer(player.id)}
                      disabled={config.players.length <= 2}
                      aria-label={`Remove ${displayLabel}`}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="player-order-preview" aria-label="Turn rotation preview">
            {config.players.map((player, index) => (
              <span key={player.id} className="order-preview-item">
                <span className="order-preview-num">#{index + 1}</span>
                <span>{player.name.trim() || `Player ${index + 1}`}</span>
                <span className="order-preview-arrow" aria-hidden="true">
                  {index < config.players.length - 1 ? '→' : '↻'}
                </span>
              </span>
            ))}
          </div>

          <button
            type="button"
            className="btn-add-outline"
            onClick={handleAddPlayer}
            disabled={config.players.length >= 12}
          >
            <UserPlus size={18} aria-hidden="true" />
            <span>
              {config.players.length >= 12 ? 'Maximum 12 Players Reached' : 'Add Player'}
            </span>
          </button>
        </section>

        {/* Section 4: Punishment Rules */}
        <section className="setup-section">
          <div className="section-heading-row">
            <div>
              <span className="section-jp" lang="ja">
                罰ゲーム設定
              </span>
              <h2 className="section-title">4. Punishment Rules</h2>
            </div>
            <span className="section-chip">
              {activeCuratedPunishmentCount + config.customPunishments.length} dares ready
            </span>
          </div>

          <div className="toggle-rule-card">
            <div className="toggle-rule-header">
              <label htmlFor={mixedSwitchId} className="toggle-rule-label">
                <span className="toggle-rule-title">Mixed-Group / Clothing Dares</span>
                <span
                  className={`toggle-status-pill${config.allowMixedGroupPunishments ? ' is-on' : ' is-off'}`}
                >
                  {config.allowMixedGroupPunishments
                    ? 'ON · Clothing & Flirty Included'
                    : "OFF · Boys' Night Safe"}
                </span>
              </label>

              <span className="switch-control-wrap">
                <input
                  id={mixedSwitchId}
                  type="checkbox"
                  role="switch"
                  className="kampai-switch-input"
                  checked={config.allowMixedGroupPunishments}
                  onChange={(e) => handleToggleMixedGroup(e.target.checked)}
                  aria-describedby={mixedDescId}
                />
              </span>
            </div>

            <p id={mixedDescId} className="toggle-rule-desc">
              OFF = Boys&apos; night / Digital &amp; Social chaos only. ON = Adds clothing &amp;
              flirty dares.
            </p>
          </div>

          <div className="custom-punishments-box">
            <div className="custom-punishments-row">
              <div className="custom-punishments-copy">
                <strong className="custom-punishments-title">
                  Custom Punishments (Optional — {config.customPunishments.length} added)
                </strong>
                <span className="custom-punishments-hint">
                  Skip if you want! {activeCuratedPunishmentCount} curated coaster dares are
                  already loaded.
                </span>
              </div>
              <button
                type="button"
                className="btn-secondary btn-compact"
                onClick={() => {
                  soundEngine.playTap();
                  setPunishmentModalOpen(true);
                }}
              >
                <Plus size={16} aria-hidden="true" />
                <span>Add Custom</span>
              </button>
            </div>

            {config.customPunishments.length > 0 && (
              <ul className="custom-punishment-chips" aria-label="Custom punishments added">
                {config.customPunishments.map((punishment) => {
                  const meta = getRarityMeta(punishment.rarity);
                  return (
                    <li
                      key={punishment.id}
                      className={`custom-punishment-chip rarity-${punishment.rarity}`}
                    >
                      <span className="chip-stars" aria-hidden="true">
                        {meta.stars}
                      </span>
                      <span className="chip-title">{punishment.title}</span>
                      {punishment.requiresMixedGroup && (
                        <span className="chip-mixed-tag">Mixed</span>
                      )}
                      <button
                        type="button"
                        className="chip-remove-btn"
                        onClick={() => handleRemoveCustomPunishment(punishment.id)}
                        aria-label={`Remove custom punishment ${punishment.title}`}
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </main>

      {/* Sticky Bottom CTA */}
      <footer className="setup-cta-bar">
        {!canStart && (
          <p id={validationId} className="setup-validation-hint" role="status" aria-live="polite">
            {validationIssues.join(' · ')}
          </p>
        )}

        <button
          type="button"
          className={`btn-primary btn-open-bar${!canStart ? ' is-blocked' : ''}`}
          aria-disabled={!canStart}
          aria-describedby={!canStart ? validationId : undefined}
          onClick={handleStartClick}
        >
          <span>OPEN THE BAR · </span>
          <span lang="ja">乾杯!</span>
        </button>
      </footer>

      <CustomDrinkModal
        open={drinkModalOpen}
        ageMode={config.ageMode}
        onClose={() => setDrinkModalOpen(false)}
        onAdd={handleAddCustomDrink}
      />

      <ShoppingListModal
        open={shoppingModalOpen}
        initialAgeMode={config.ageMode}
        initialGroupSize={config.players.length}
        onClose={() => setShoppingModalOpen(false)}
        onApplyToTable={handleApplyShoppingList}
      />

      <CustomPunishmentModal
        open={punishmentModalOpen}
        onClose={() => setPunishmentModalOpen(false)}
        onAdd={handleAddCustomPunishment}
      />

      <AssetStatusModal
        open={assetModalOpen}
        onClose={() => setAssetModalOpen(false)}
        entries={assetEntries}
        loadedCount={loadedAssets}
        totalCount={totalAssets}
        isScanning={isScanningAssets}
        onRescan={onRescanAssets}
      />
    </div>
  );
}
