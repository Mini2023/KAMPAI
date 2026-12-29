import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, Zap } from 'lucide-react';
import type { BartenderId, DrinkOrder, Rarity } from '../types/game';
import { BARTENDERS } from '../data/bartenders';
import { getRarityMeta } from '../engine/mixology';
import { soundEngine } from '../engine/audio';

export interface GachaRevealOverlayProps {
  order: DrinkOrder;
  bartenderId: BartenderId;
  onComplete: () => void;
}

type RevealStage = 'normal' | 'fake_calm' | 'fake_shatter' | 'fake_ssr';

function getRarityStampText(rarity: Rarity): string {
  switch (rarity) {
    case 3:
      return '並 3★';
    case 4:
      return '希少 4★';
    case 5:
      return '極上 5★ SSR!!';
  }
}

export function GachaRevealOverlay({
  order,
  bartenderId,
  onComplete,
}: GachaRevealOverlayProps) {
  const [stage, setStage] = useState<RevealStage>(() =>
    order.isFakeOut ? 'fake_calm' : 'normal',
  );

  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const completeOnce = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  }, []);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    completedRef.current = false;
    const timers: number[] = [];

    if (!order.isFakeOut) {
      setStage('normal');
      soundEngine.playReveal(order.rarity);
      soundEngine.haptic(
        order.rarity === 5 ? 'celebration' : order.rarity === 4 ? 'medium' : 'light',
      );
      timers.push(
        window.setTimeout(() => {
          completeOnce();
        }, 1350),
      );
    } else {
      // Phase 1: Calm 3★ blue summon card (~850ms)
      setStage('fake_calm');
      soundEngine.playReveal(3);

      // Phase 2: Sudden crack + shatter + upgrade flash!
      timers.push(
        window.setTimeout(() => {
          setStage('fake_shatter');
          soundEngine.playFakeOutShatter();
          soundEngine.haptic('shatter');
        }, 850),
      );

      // Phase 3: Blazing 5★ GOLD/RAINBOW SSR explosion
      timers.push(
        window.setTimeout(() => {
          setStage('fake_ssr');
          soundEngine.playReveal(5);
        }, 1250),
      );

      // Auto-advance ~1500ms after SSR burst
      timers.push(
        window.setTimeout(() => {
          completeOnce();
        }, 2750),
      );
    }

    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, [order.id, order.isFakeOut, order.rarity, completeOnce]);

  const bartender = BARTENDERS[bartenderId];
  const displayedRarity: Rarity =
    stage === 'fake_calm'
      ? 3
      : stage === 'fake_shatter' || stage === 'fake_ssr'
        ? 5
        : order.rarity;

  const meta = getRarityMeta(displayedRarity);
  const rarityStamp = getRarityStampText(displayedRarity);
  const isShattering = stage === 'fake_shatter';
  const isSsrExplosion =
    stage === 'fake_ssr' || (stage === 'normal' && order.rarity === 5);
  const canTapToContinue = !order.isFakeOut || stage === 'fake_shatter' || stage === 'fake_ssr';

  const handleContinueTap = () => {
    if (!canTapToContinue) return;
    soundEngine.playTap();
    completeOnce();
  };

  const liveAnnouncement =
    stage === 'fake_calm'
      ? '3-star Chill pour summoned.'
      : stage === 'fake_shatter'
        ? 'Fake-out upgrade! Upgrading to 5-star SSR!'
        : `${displayedRarity}-star ${meta.label} pour: ${order.animeName}.`;

  return (
    <div
      className={`gacha-overlay rarity-${displayedRarity}${isShattering ? ' is-shattering' : ''}${isSsrExplosion ? ' is-ssr' : ''}${prefersReducedMotion ? ' is-reduced-motion' : ''}`}
      data-bartender={bartenderId}
      data-stage={stage}
      role="status"
      aria-live="polite"
    >
      {/* Background radial speedlines */}
      <div
        className={`gacha-speedlines${!prefersReducedMotion ? ' anim-speedlines' : ''}`}
        aria-hidden="true"
      />
      <div className="gacha-radial-glow" aria-hidden="true" />

      {/* Main tappable summon stage */}
      <button
        type="button"
        className={`gacha-tap-stage${isShattering && !prefersReducedMotion ? ' anim-fakeout-crack' : ''}`}
        onClick={handleContinueTap}
        disabled={!canTapToContinue}
        aria-label={
          canTapToContinue
            ? `${liveAnnouncement} Tap to view your drink.`
            : liveAnnouncement
        }
      >
        <div className={`gacha-summon-card rarity-${displayedRarity}`}>
          {isSsrExplosion && <div className="gacha-ssr-foil" aria-hidden="true" />}

          {/* Jagged glowing crack overlay during Fake-Out Shatter */}
          {isShattering && (
            <svg
              className="gacha-crack-svg"
              viewBox="0 0 320 420"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M160 0 L132 74 L178 128 L112 204 L188 262 L138 338 L172 420"
                fill="none"
                stroke="#fef08a"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M178 128 L254 96 L320 62 M112 204 L42 186 L0 218 M188 262 L274 294 L320 332 M138 338 L62 368 L18 420"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}

          {/* Fake-Out Upgrade Banner */}
          {(isShattering || stage === 'fake_ssr') && (
            <div className="gacha-fakeout-banner anim-stamp-slam">
              <Zap size={16} aria-hidden="true" />
              <span lang="ja">昇格!!</span>
              <span>FAKE-OUT UPGRADE!!</span>
            </div>
          )}

          {/* Bartender issuer pill */}
          <div className="gacha-bartender-pill">
            <span>{bartender.name.toUpperCase()}&apos;S POUR</span>
            <span lang="ja" aria-hidden="true">
              {bartender.kanji}
            </span>
          </div>

          {/* Central Meteor / Starburst Emblem */}
          <div className="gacha-emblem-wrap" aria-hidden="true">
            <div
              className={`gacha-orb${!prefersReducedMotion ? ' anim-gacha-meteor' : ''}`}
            />
            <Sparkles size={40} className="gacha-emblem-icon" />
          </div>

          {/* Japanese Rarity Stamp */}
          <div
            key={`stamp-${stage}`}
            className="gacha-rarity-stamp anim-stamp-slam"
            lang="ja"
          >
            {rarityStamp}
          </div>

          {/* Star Row */}
          <div
            className="gacha-stars-row"
            aria-label={`${displayedRarity} stars`}
          >
            {meta.stars}
          </div>

          {/* Rarity Label */}
          <p className="gacha-rarity-label">
            {displayedRarity === 3
              ? 'CHILL POUR'
              : displayedRarity === 4
                ? 'SPICY MIX'
                : 'SSR LEGENDARY!!'}
          </p>

          {/* Reveal Anime Drink Name once final tier is shown */}
          {stage !== 'fake_calm' && (
            <p className="gacha-drink-teaser">
              {order.isWeirdMix && <span className="gacha-weird-pill">🧪 WEIRD MIX</span>}
              <span className="gacha-teaser-name">{order.animeName}</span>
            </p>
          )}
        </div>

        <span className="gacha-tap-hint">
          {canTapToContinue ? 'Tap anywhere to continue' : 'Pouring…'}
        </span>
      </button>
    </div>
  );
}
