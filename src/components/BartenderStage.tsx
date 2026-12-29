import type { BartenderId, BartenderPose, Rarity } from '../types/game';
import { BartenderFallbackSvg } from './BartenderFallbackSvg';

export interface BartenderStageProps {
  bartenderId: BartenderId;
  pose: BartenderPose;
  spriteUrl: string | null;
  barBgUrl: string | null;
  speech: string;
  rarityAccent?: Rarity | null;
  kanjiStamp?: string | null;
  compact?: boolean;
}

const BARTENDER_LABELS: Record<BartenderId, { name: string; kanji: string }> = {
  aoi: { name: 'AOI', kanji: '葵' },
  vexy: { name: 'VEXY', kanji: '実験' },
  nyx: { name: 'NYX', kanji: '夜姫' },
};

export function BartenderStage({
  bartenderId,
  pose,
  spriteUrl,
  barBgUrl,
  speech,
  rarityAccent = null,
  kanjiStamp = null,
  compact = false,
}: BartenderStageProps) {
  const showSpeedlines = rarityAccent === 5 || pose === 'refused';
  const speedlinesTone = pose === 'refused' ? 'refused' : 'ssr';
  const motionClass = pose === 'mixing' ? 'anim-shake' : 'anim-breathe';
  const badge = BARTENDER_LABELS[bartenderId];

  return (
    <section
      className={`bartender-stage ${compact ? 'is-compact' : ''}`.trim()}
      data-bartender={bartenderId}
      data-pose={pose}
      data-rarity={rarityAccent ?? undefined}
      aria-label={`${badge.name} behind the bar`}
    >
      {/* Atmospheric Midnight Bar Background */}
      <div className="stage-backdrop" aria-hidden="true">
        {barBgUrl ? (
          <>
            <img
              src={barBgUrl}
              alt=""
              className="stage-bg-img"
              decoding="async"
            />
            <div className="stage-bg-tint" />
          </>
        ) : (
          <div className="stage-bg-css">
            <div className="stage-neon-sign">
              <span className="stage-neon-kanji">{badge.kanji}</span>
              <span className="stage-neon-sub">BAR KAMPAI</span>
            </div>
            <div className="stage-shelves">
              <div className="stage-shelf stage-shelf-top" />
              <div className="stage-shelf stage-shelf-mid" />
            </div>
            <div className="stage-lantern stage-lantern-left" />
            <div className="stage-lantern stage-lantern-right" />
            <div className="stage-bokeh" />
          </div>
        )}
        <div className="stage-halftone" />
        <div className="stage-vignette" />
      </div>

      {/* Manga Speedlines Burst for 5★ SSR & Refused Drama */}
      {showSpeedlines && (
        <div
          className={`stage-speedlines stage-speedlines--${speedlinesTone} anim-speedlines`}
          aria-hidden="true"
        />
      )}

      {/* Character Sprite (Custom PNG or Expressive SVG Fallback) */}
      <div className={`stage-character-wrap ${motionClass}`}>
        <div key={`${bartenderId}-${pose}`} className="stage-character-pop anim-bartender-pop">
          {spriteUrl ? (
            <div className="bartender-sprite-frame">
              <img
                src={spriteUrl}
                alt={`${badge.name} (${pose.replace('_', ' ')})`}
                className="bartender-sprite-img"
                width={768}
                height={768}
                decoding="async"
              />
            </div>
          ) : (
            <BartenderFallbackSvg
              bartenderId={bartenderId}
              pose={pose}
              className="bartender-sprite-svg"
            />
          )}
        </div>
      </div>

      {/* Slamming Anime Kanji Stamp */}
      {kanjiStamp && (
        <div
          key={`${kanjiStamp}-${pose}`}
          className={`stage-kanji-stamp ${pose === 'refused' ? 'is-crimson' : 'is-gold'} anim-stamp-slam`}
          aria-hidden="true"
        >
          <span>{kanjiStamp}</span>
        </div>
      )}

      {/* Anime Speech Bubble Anchored Above the Wooden Counter */}
      {speech && (
        <div className="stage-speech-wrap">
          <div
            key={speech}
            className="stage-speech-bubble anim-bubble-pop"
            role="status"
            aria-live="polite"
          >
            <span className="stage-speaker-pill">
              {badge.name}
              <span className="stage-speaker-kanji" aria-hidden="true">
                {badge.kanji}
              </span>
            </span>
            <p className="stage-speech-text">{speech}</p>
          </div>
        </div>
      )}

      {/* Wooden Izakaya Bar Counter Edge */}
      <div className="stage-bar-counter" aria-hidden="true">
        <div className="stage-bar-counter-shine" />
      </div>
    </section>
  );
}
