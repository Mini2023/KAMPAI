import { useEffect, useRef } from 'react';
import {
  CheckCircle2,
  Flame,
  FlaskConical,
  GlassWater,
  ReceiptText,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  Wine,
} from 'lucide-react';
import type {
  ActiveSession,
  BartenderId,
  BartenderPose,
  GameConfig,
  PunishmentCategory,
  Rarity,
} from '../types/game';
import { BARTENDERS } from '../data/bartenders';
import { getRarityMeta } from '../engine/mixology';
import { soundEngine } from '../engine/audio';
import { BartenderStage } from './BartenderStage';
import { GachaRevealOverlay } from './GachaRevealOverlay';
import { CoasterPunishmentPicker } from './CoasterPunishmentPicker';

export interface BarTableScreenProps {
  session: ActiveSession;
  config: GameConfig;
  getSpriteUrl: (id: BartenderId, pose: BartenderPose) => string | null;
  barBgUrl: string | null;
  onPour: () => void;
  onFinishMixing: () => void;
  onFinishGachaReveal: () => void;
  onAcceptDrink: () => void;
  onRefuseDrink: () => void;
  onPickCoaster: (index: 0 | 1 | 2) => void;
  onCompletePunishment: () => void;
  onChickenOut: () => void;
  onCompleteDoubleDown: () => void;
  onCompleteOnTheHouse: () => void;
  onToggleSound: () => void;
  onCloseBar: () => void;
}

const PITY_MAX_DISPLAY = 7;

function getPityHeatInfo(pityCounter: number): {
  percent: number;
  label: string;
  level: 'cool' | 'warm' | 'hot' | 'max';
} {
  const clamped = Math.max(0, Math.min(PITY_MAX_DISPLAY, pityCounter));
  const percent = Math.round((clamped / PITY_MAX_DISPLAY) * 100);
  if (pityCounter >= 7) {
    return { percent: 100, label: 'MAX HEAT · 5★ GUARANTEED!', level: 'max' };
  }
  if (pityCounter >= 4) {
    return { percent, label: 'SSR Surge Rising', level: 'hot' };
  }
  if (pityCounter >= 1) {
    return { percent, label: 'Building Heat', level: 'warm' };
  }
  return { percent: 8, label: 'Fresh Glass', level: 'cool' };
}

function getPunishmentCategoryBadge(category: PunishmentCategory): {
  emoji: string;
  label: string;
} {
  switch (category) {
    case 'digital':
      return { emoji: '📱', label: 'Digital Exposure' };
    case 'social':
      return { emoji: '🎭', label: 'Social Chaos' };
    case 'mixed_group':
      return { emoji: '🔥', label: 'Mixed-Group' };
  }
}

function getMixingCopy(bartenderId: BartenderId): string {
  switch (bartenderId) {
    case 'aoi':
      return 'Chilling the glass & balancing the pour…';
    case 'vexy':
      return 'Bubbling flasks & questionable flavor alchemy…';
    case 'nyx':
      return 'Pouring heavy with zero mercy…';
  }
}

export function BarTableScreen({
  session,
  config,
  getSpriteUrl,
  barBgUrl,
  onPour,
  onFinishMixing,
  onFinishGachaReveal,
  onAcceptDrink,
  onRefuseDrink,
  onPickCoaster,
  onCompletePunishment,
  onChickenOut,
  onCompleteDoubleDown,
  onCompleteOnTheHouse,
  onToggleSound,
  onCloseBar,
}: BarTableScreenProps) {
  const onFinishMixingRef = useRef(onFinishMixing);
  onFinishMixingRef.current = onFinishMixing;

  const activePillRef = useRef<HTMLLIElement | null>(null);

  // Mixing phase ~1050ms auto-transition (shaker SFX fires in useGameState.triggerPour on gesture)
  useEffect(() => {
    if (session.phase !== 'mixing') return;

    const timerId = window.setTimeout(() => {
      onFinishMixingRef.current();
    }, 1050);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [session.phase, session.turnsCompleted, session.currentPlayerIndex]);

  // Keep active player pill centered in the horizontal strip
  useEffect(() => {
    const node = activePillRef.current;
    if (!node || typeof node.scrollIntoView !== 'function') return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    node.scrollIntoView({
      inline: 'center',
      block: 'nearest',
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [session.currentPlayerIndex]);

  const bartender = BARTENDERS[session.bartenderId];
  const activePlayer =
    session.players[session.currentPlayerIndex] ?? session.players[0];
  const nextPlayerIndex =
    session.players.length > 1
      ? (session.currentPlayerIndex + 1) % session.players.length
      : -1;
  const nextPlayer =
    nextPlayerIndex >= 0 ? session.players[nextPlayerIndex] : null;

  const spriteUrl = getSpriteUrl(session.bartenderId, session.bartenderPose);
  const currentOrder = session.currentOrder;
  const selectedCoaster =
    session.selectedCoasterIndex !== null
      ? session.coasters[session.selectedCoasterIndex] ?? null
      : null;
  const activePunishment = selectedCoaster?.punishment ?? null;

  // Stage accent & dramatic kanji stamp based on active phase
  let stageRarityAccent: Rarity | null = null;
  let stageKanjiStamp: string | null = null;

  switch (session.phase) {
    case 'mixing':
      stageKanjiStamp = '調合中';
      break;
    case 'drink_card':
      stageRarityAccent = currentOrder?.rarity ?? null;
      if (currentOrder?.rarity === 5) {
        stageKanjiStamp = '極上!!';
      } else if (currentOrder?.isWeirdMix) {
        stageKanjiStamp = '実験!!';
      }
      break;
    case 'refused_pick':
      stageKanjiStamp = '拒否!!';
      break;
    case 'punishment':
      stageRarityAccent = activePunishment?.rarity ?? null;
      stageKanjiStamp = activePunishment?.kanjiTag ?? '罰!!';
      break;
    case 'double_down':
      stageRarityAccent = 5;
      stageKanjiStamp = '倍増!!';
      break;
    case 'on_the_house':
      stageRarityAccent = 5;
      stageKanjiStamp = '乾杯!!';
      break;
    case 'ready':
    case 'gacha_reveal':
      break;
  }

  const compactStage =
    session.phase === 'drink_card' ||
    session.phase === 'refused_pick' ||
    session.phase === 'punishment' ||
    session.phase === 'double_down';

  const pityHeat = getPityHeatInfo(session.pityCounter);

  const handlePourClick = () => {
    soundEngine.unlock();
    onPour();
  };

  const handleDrinkClick = () => {
    onAcceptDrink();
  };

  const handleRefuseClick = () => {
    onRefuseDrink();
  };

  const handlePunishmentDone = () => {
    onCompletePunishment();
  };

  const handleChickenOutClick = () => {
    onChickenOut();
  };

  const handleDoubleDownComplete = () => {
    onCompleteDoubleDown();
  };

  const handleOnTheHouseComplete = () => {
    onCompleteOnTheHouse();
  };

  return (
    <div
      className="bar-screen"
      data-bartender={session.bartenderId}
      data-phase={session.phase}
    >
      {/* Top Compact Table HUD */}
      <header className="bar-hud">
        <span className="round-badge" aria-label={`Round ${session.roundNumber}`}>
          R{session.roundNumber}
        </span>
        {session.ageMode === '16+' && (
          <span className="hud-age-badge" aria-label="16 plus fermented mode">
            16+
          </span>
        )}

        <ul className="player-strip" aria-label="Player turn order">
          {session.players.map((player, index) => {
            const isActive = index === session.currentPlayerIndex;
            const isNext = index === nextPlayerIndex;

            return (
              <li
                key={player.id}
                ref={isActive ? activePillRef : null}
                className={`player-pill${isActive ? ' is-active' : ''}${isNext ? ' is-next' : ''}`}
                aria-current={isActive ? 'step' : undefined}
              >
                {isActive && (
                  <span className="player-pill-arrow" aria-hidden="true">
                    ▶
                  </span>
                )}
                <span className="player-pill-name">{player.name}</span>
                {isActive && <span className="player-pill-tag">NOW</span>}
                {isNext && <span className="player-pill-tag is-next-tag">NEXT</span>}
              </li>
            );
          })}
        </ul>

        <div className="bar-hud-actions">
          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => {
              soundEngine.unlock();
              onToggleSound();
            }}
            aria-pressed={config.soundEnabled}
            aria-label={config.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {config.soundEnabled ? (
              <Volume2 size={18} aria-hidden="true" />
            ) : (
              <VolumeX size={18} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="hud-tab-btn"
            onClick={() => {
              soundEngine.playTap();
              onCloseBar();
            }}
            aria-label="Close bar and view receipt"
          >
            <ReceiptText size={16} aria-hidden="true" />
            <span>Close Bar</span>
          </button>
        </div>
      </header>

      {/* Upper Half: Anime Bartender Stage */}
      <BartenderStage
        bartenderId={session.bartenderId}
        pose={session.bartenderPose}
        spriteUrl={spriteUrl}
        barBgUrl={barBgUrl}
        speech={session.bartenderSpeech}
        rarityAccent={stageRarityAccent}
        kanjiStamp={stageKanjiStamp}
        compact={compactStage}
      />

      {/* Lower Half: Interactive Table Deck */}
      <main className="table-deck">
        {/* PHASE: READY */}
        {session.phase === 'ready' && activePlayer && (
          <section className="ready-deck anim-card-rise" aria-label="Ready to pour">
            <div className="turn-banner">
              <span className="turn-kicker">ACTIVE PLAYER</span>
              <h1 className="turn-player-heading">{activePlayer.name}&apos;s Turn</h1>
              {nextPlayer && (
                <p className="turn-next-hint">
                  Up next: <strong>{nextPlayer.name}</strong>
                </p>
              )}
            </div>

            {/* 5★ Pity Heat Meter */}
            <div
              className={`pity-meter-card is-${pityHeat.level}`}
              aria-label={`5-star SSR heat meter: ${pityHeat.label}`}
            >
              <div className="pity-meter-top">
                <span className="pity-meter-title">
                  <Flame size={15} aria-hidden="true" />
                  <span>5★ SSR Heat</span>
                </span>
                <span className="pity-meter-status">{pityHeat.label}</span>
              </div>
              <div className="pity-meter-track" aria-hidden="true">
                <div
                  className="pity-meter-fill"
                  style={{ width: `${pityHeat.percent}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              className="btn-primary btn-pour-giant"
              onClick={handlePourClick}
            >
              <Wine size={24} aria-hidden="true" />
              <span>POUR MY DRINK · </span>
              <span lang="ja">注ぐ</span>
            </button>
          </section>
        )}

        {/* PHASE: MIXING */}
        {session.phase === 'mixing' && activePlayer && (
          <section className="mixing-deck anim-card-rise" aria-label="Mixing drink">
            <div className="mixing-icon-wrap anim-shake" aria-hidden="true">
              {bartender.id === 'vexy' ? (
                <FlaskConical size={44} />
              ) : (
                <GlassWater size={44} />
              )}
            </div>
            <h1 className="mixing-title">
              {bartender.name} is pouring for {activePlayer.name}…
            </h1>
            <p className="mixing-sub">{getMixingCopy(bartender.id)}</p>
            <progress
              className="mixing-progress"
              aria-label="Mixing drink in progress"
            />
          </section>
        )}

        {/* PHASE: DRINK CARD */}
        {session.phase === 'drink_card' && currentOrder && activePlayer && (
          <section
            className={`drink-card rarity-${currentOrder.rarity} anim-card-rise`}
            aria-label={`${currentOrder.rarity}-star drink order for ${activePlayer.name}`}
          >
            <div className="card-rarity-bar">
              <div className="card-rarity-left">
                <span className="card-stars" aria-hidden="true">
                  {getRarityMeta(currentOrder.rarity).stars}
                </span>
                <span className="card-rarity-label">
                  {currentOrder.rarity === 3
                    ? 'CHILL'
                    : currentOrder.rarity === 4
                      ? 'SPICY MIX'
                      : 'SSR LEGENDARY'}
                </span>
                <span className="card-rarity-kanji" lang="ja">
                  {currentOrder.kanjiTag || getRarityMeta(currentOrder.rarity).drinkKanji}
                </span>
              </div>

              <div className="card-rarity-badges">
                {currentOrder.isWeirdMix && (
                  <span className="badge-weird-mix">🧪 WEIRD MIX!</span>
                )}
                {currentOrder.isFakeOut && (
                  <span className="badge-fakeout">⚡ FAKE-OUT</span>
                )}
              </div>
            </div>

            <div className="drink-card-body">
              <p className="card-for-player">FOR {activePlayer.name.toUpperCase()}</p>
              <h1 className="drink-title">{currentOrder.animeName}</h1>
              <p className="drink-instruction">{currentOrder.instruction}</p>

              {currentOrder.ingredients.length > 0 && (
                <ul className="ingredient-chips" aria-label="Ingredients used">
                  {currentOrder.ingredients.map((ingredient) => (
                    <li key={ingredient.id} className="ingredient-chip">
                      <span aria-hidden="true">{ingredient.emoji}</span>
                      <span>{ingredient.name}</span>
                    </li>
                  ))}
                </ul>
              )}

              {currentOrder.tastingNote && (
                <p className="tasting-note">“{currentOrder.tastingNote}”</p>
              )}
            </div>

            <div className="drink-card-actions">
              <button
                type="button"
                className="btn-primary btn-drink-accept"
                onClick={handleDrinkClick}
              >
                <CheckCircle2 size={21} aria-hidden="true" />
                <span className="btn-bilingual">
                  <span className="btn-bilingual-en">DRINK IT</span>
                  <span className="btn-bilingual-jp" lang="ja">
                    飲む
                  </span>
                </span>
              </button>

              <button
                type="button"
                className="btn-refuse"
                onClick={handleRefuseClick}
              >
                <ShieldAlert size={20} aria-hidden="true" />
                <span className="btn-bilingual">
                  <span className="btn-bilingual-en">REFUSE</span>
                  <span className="btn-bilingual-jp" lang="ja">
                    拒否
                  </span>
                </span>
              </button>
            </div>
          </section>
        )}

        {/* PHASE: REFUSED -> COASTER PICKER */}
        {session.phase === 'refused_pick' && activePlayer && (
          <CoasterPunishmentPicker
            coasters={session.coasters}
            playerName={activePlayer.name}
            onPick={onPickCoaster}
          />
        )}

        {/* PHASE: PUNISHMENT CARD */}
        {session.phase === 'punishment' && activePunishment && activePlayer && (
          <section
            className={`punishment-card rarity-${activePunishment.rarity} anim-card-rise`}
            aria-label={`${activePunishment.rarity}-star punishment for ${activePlayer.name}`}
          >
            <div className="card-rarity-bar">
              <div className="card-rarity-left">
                <span className="card-stars" aria-hidden="true">
                  {getRarityMeta(activePunishment.rarity).stars}
                </span>
                <span className="card-rarity-label">
                  {getRarityMeta(activePunishment.rarity).punishmentLabel.toUpperCase()}
                </span>
                <span className="card-rarity-kanji" lang="ja">
                  {activePunishment.kanjiTag ||
                    getRarityMeta(activePunishment.rarity).punishmentKanji}
                </span>
              </div>

              <span className="punishment-category-badge">
                <span aria-hidden="true">
                  {getPunishmentCategoryBadge(activePunishment.category).emoji}{' '}
                </span>
                {getPunishmentCategoryBadge(activePunishment.category).label}
              </span>
            </div>

            <div className="punishment-card-body">
              <p className="card-for-player">
                {activePlayer.name.toUpperCase()}&apos;S COASTER PENALTY
              </p>
              <h1 className="punishment-title">{activePunishment.title}</h1>
              <p className="punishment-text">{activePunishment.text}</p>
            </div>

            <div className="punishment-card-actions">
              <button
                type="button"
                className="btn-primary btn-punishment-done"
                onClick={handlePunishmentDone}
              >
                <CheckCircle2 size={22} aria-hidden="true" />
                <span>PUNISHMENT DONE · </span>
                <span lang="ja">完了</span>
              </button>

              <button
                type="button"
                className="btn-chicken"
                onClick={handleChickenOutClick}
              >
                <span>🐔 CHICKEN OUT → DOUBLE DRINK</span>
              </button>
            </div>
          </section>
        )}

        {/* PHASE: DOUBLE DOWN (CHICKENED OUT) */}
        {session.phase === 'double_down' && activePlayer && (
          <section
            className="double-down-card rarity-5 anim-card-rise"
            aria-label="Double down drink penalty"
          >
            <div className="double-down-header">
              <span className="double-down-stamp anim-stamp-slam">
                <span>CHICKENED OUT! </span>
                <span lang="ja">罰</span>
              </span>
            </div>

            <div className="double-down-body">
              <h1 className="double-down-title">
                {activePlayer.name} Pays Double!
              </h1>

              {currentOrder ? (
                <div className="double-down-order-box">
                  <span className="double-down-order-name">
                    {currentOrder.animeName}
                  </span>
                  <p className="double-down-instruction">{currentOrder.instruction}</p>
                </div>
              ) : (
                <p className="double-down-instruction">
                  Take the original drink you refused!
                </p>
              )}

              <div className="double-down-bonus-pill">
                <Flame size={18} aria-hidden="true" />
                <span>+ 1 EXTRA PENALTY SIP!</span>
              </div>
            </div>

            <button
              type="button"
              className="btn-primary btn-survived"
              onClick={handleDoubleDownComplete}
            >
              <CheckCircle2 size={22} aria-hidden="true" />
              <span>SURVIVED IT</span>
            </button>
          </section>
        )}

        {/* PHASE: ON THE HOUSE (GROUP TOAST) */}
        {session.phase === 'on_the_house' && (
          <section
            className="on-the-house-card rarity-5 anim-card-rise"
            aria-label="On the House group toast"
          >
            <div className="house-event-badge">
              <Sparkles size={16} aria-hidden="true" />
              <span>SPECIAL EVENT · </span>
              <span lang="ja">特別サービス</span>
            </div>

            <h1 className="house-title">
              ON THE HOUSE! <span lang="ja">乾杯!!</span>
            </h1>

            <p className="house-instruction">
              Everyone around the table — raise your glasses and take{' '}
              <strong>1 shared sip together!</strong>
            </p>

            <button
              type="button"
              className="btn-primary btn-cheers-gold"
              onClick={handleOnTheHouseComplete}
            >
              <span>🥂 CHEERS! · </span>
              <span lang="ja">乾杯</span>
            </button>
          </section>
        )}
      </main>

      {/* Full-Stage Dramatic Gacha Reveal Overlay */}
      {session.phase === 'gacha_reveal' && currentOrder && (
        <GachaRevealOverlay
          order={currentOrder}
          bartenderId={session.bartenderId}
          onComplete={onFinishGachaReveal}
        />
      )}
    </div>
  );
}
