import { useEffect, useRef, useState } from 'react';
import type { CoasterOption } from '../types/game';
import { getRarityMeta } from '../engine/mixology';
import { soundEngine } from '../engine/audio';

export interface CoasterPunishmentPickerProps {
  coasters: CoasterOption[];
  playerName: string;
  onPick: (index: 0 | 1 | 2) => void;
}

const COASTER_NUMERALS: ReadonlyArray<{ kanji: string; numberLabel: string }> = [
  { kanji: '壱', numberLabel: 'Coaster 1' },
  { kanji: '弐', numberLabel: 'Coaster 2' },
  { kanji: '参', numberLabel: 'Coaster 3' },
];

export function CoasterPunishmentPicker({
  coasters,
  playerName,
  onPick,
}: CoasterPunishmentPickerProps) {
  const [pickedIndex, setPickedIndex] = useState<0 | 1 | 2 | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCoasterTap = (coaster: CoasterOption) => {
    if (pickedIndex !== null) return;

    setPickedIndex(coaster.index);
    soundEngine.playCoasterFlip(coaster.punishment.rarity);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const revealDelayMs = prefersReducedMotion ? 120 : 460;
    timerRef.current = window.setTimeout(() => {
      onPick(coaster.index);
    }, revealDelayMs);
  };

  return (
    <section
      className="coaster-picker anim-card-rise"
      aria-label="Coaster punishment picker"
    >
      <header className="coaster-picker-header">
        <div className="refused-stamp-badge anim-stamp-slam">
          <span lang="ja">拒否!!</span>
          <span>REFUSED</span>
        </div>
        <h2 className="coaster-picker-prompt">
          Pick 1 coaster to pay your tab,{' '}
          <span className="coaster-player-name">{playerName}</span>
        </h2>
        <p className="coaster-odds-note">
          <span className="odds-pill rarity-3">★★★ Chill</span>
          <span aria-hidden="true">·</span>
          <span className="odds-pill rarity-4">★★★★ Spicy</span>
          <span aria-hidden="true">·</span>
          <span className="odds-pill rarity-5">★★★★★ Unhinged</span>
        </p>
      </header>

      <div className="coaster-grid">
        {coasters.map((coaster) => {
          const numeral = COASTER_NUMERALS[coaster.index] ?? COASTER_NUMERALS[0];
          const isFlipped = coaster.flipped || pickedIndex === coaster.index;
          const isDimmed = pickedIndex !== null && pickedIndex !== coaster.index;
          const meta = getRarityMeta(coaster.punishment.rarity);

          return (
            <button
              key={coaster.index}
              type="button"
              className={`coaster-card${isFlipped ? ' is-flipped' : ''}${isDimmed ? ' is-dimmed' : ''}`}
              data-flipped={isFlipped ? 'true' : 'false'}
              disabled={pickedIndex !== null}
              aria-label={`${numeral.numberLabel} (${numeral.kanji}) — tap to reveal punishment`}
              onClick={() => handleCoasterTap(coaster)}
            >
              <span className="coaster-inner">
                <span className="coaster-face coaster-front">
                  <span className="coaster-ring" aria-hidden="true" />
                  <span className="coaster-top-mark" lang="ja" aria-hidden="true">
                    罰
                  </span>
                  <span className="coaster-kanji" lang="ja">
                    {numeral.kanji}
                  </span>
                  <span className="coaster-tap-label">TAP TO FLIP</span>
                </span>

                <span
                  className={`coaster-face coaster-back rarity-${coaster.punishment.rarity}`}
                >
                  <span className="coaster-back-stars" aria-hidden="true">
                    {meta.stars}
                  </span>
                  <span className="coaster-back-kanji" lang="ja">
                    {coaster.punishment.kanjiTag || meta.punishmentKanji}
                  </span>
                  <span className="coaster-back-tier">{meta.punishmentLabel}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
