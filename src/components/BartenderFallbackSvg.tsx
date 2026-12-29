import { useId } from 'react';
import type { BartenderId, BartenderPose } from '../types/game';

export interface BartenderFallbackSvgProps {
  bartenderId: BartenderId;
  pose: BartenderPose;
  className?: string;
}

const POSE_DESCRIPTIONS: Record<BartenderPose, string> = {
  idle: 'standing calmly behind the bar',
  mixing: 'energetically mixing a drink',
  serve_3star: 'serving a 3-star chill drink',
  serve_4star: 'serving a 4-star spicy drink',
  serve_5star: 'dramatically unveiling a 5-star SSR drink',
  refused: 'reacting to a refused drink',
};

const BARTENDER_NAMES: Record<BartenderId, string> = {
  aoi: 'Aoi, Cool Craft Bartender',
  vexy: 'Vexy, Quirky Neon Alchemist Bartender',
  nyx: 'Nyx, Ruthless Gothic Bartender',
};

function AoiPortrait({ pose, uid }: { pose: BartenderPose; uid: string }) {
  const is5Star = pose === 'serve_5star';
  const is4Star = pose === 'serve_4star';
  const isMixing = pose === 'mixing';
  const isRefused = pose === 'refused';

  const auraColor = is5Star
    ? '#fbbf24'
    : is4Star
      ? '#d946ef'
      : isRefused
        ? '#f43f5e'
        : '#38bdf8';

  return (
    <>
      <defs>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="42%" r="54%">
          <stop offset="0%" stopColor={auraColor} stopOpacity={is5Star ? '0.52' : '0.32'} />
          <stop offset="68%" stopColor={auraColor} stopOpacity="0.08" />
          <stop offset="100%" stopColor={auraColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-skin`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff3ec" />
          <stop offset="100%" stopColor="#f5d5c6" />
        </linearGradient>
        <linearGradient id={`${uid}-hair`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f4f9ff" />
          <stop offset="55%" stopColor="#d3e3f5" />
          <stop offset="100%" stopColor="#94b8db" />
        </linearGradient>
        <linearGradient id={`${uid}-vest`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1e40af" />
          <stop offset="100%" stopColor="#0f2352" />
        </linearGradient>
        <linearGradient id={`${uid}-iris`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0369a1" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
        <linearGradient id={`${uid}-shaker`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="48%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>

      {/* Atmospheric Aura */}
      <ellipse cx="180" cy="195" rx="158" ry="170" fill={`url(#${uid}-aura)`} />

      {/* 5-Star SSR Radiant Sparkles */}
      {is5Star && (
        <g fill="#fef08a" opacity="0.92">
          <path d="M58 92 L64 74 L70 92 L88 98 L70 104 L64 122 L58 104 L40 98 Z" />
          <path d="M294 76 L298 64 L302 76 L314 80 L302 84 L298 96 L294 84 L282 80 Z" />
          <path d="M306 206 L310 196 L314 206 L324 210 L314 214 L310 224 L306 214 L296 210 Z" />
          <circle cx="88" cy="60" r="3.5" />
          <circle cx="268" cy="54" r="4" />
        </g>
      )}

      {/* Back Hair Volume */}
      <path
        d="M95 156 C82 215, 86 276, 108 310 C134 295, 226 295, 252 310 C274 276, 278 215, 265 156 C255 82, 222 54, 180 54 C138 54, 105 82, 95 156 Z"
        fill={`url(#${uid}-hair)`}
        stroke="#18233d"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Sky-Blue Inner Hair Streaks */}
      <path d="M104 205 C98 242, 104 274, 120 298 L134 285 C120 264, 117 236, 121 206 Z" fill="#38bdf8" opacity="0.88" />
      <path d="M256 205 C262 242, 256 274, 240 298 L226 285 C240 264, 243 236, 239 206 Z" fill="#38bdf8" opacity="0.88" />

      {/* Torso / Bartender Shirt & Royal-Blue Waistcoat */}
      <g>
        {/* Shoulders / Sleeves */}
        <path
          d="M66 420 L82 322 C92 292, 130 278, 180 278 C230 278, 268 292, 278 322 L294 420 Z"
          fill="#f1f5f9"
          stroke="#18233d"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Royal-Blue Vest */}
        <path
          d="M104 420 L114 294 C134 282, 154 278, 180 278 C206 278, 226 282, 246 294 L256 420 Z"
          fill={`url(#${uid}-vest)`}
          stroke="#18233d"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Crisp White Shirt V-Front */}
        <path
          d="M148 278 L180 356 L212 278 Z"
          fill="#ffffff"
          stroke="#18233d"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Vest Lapel Trim */}
        <path d="M138 286 L176 364 M222 286 L184 364" stroke="#60a5fa" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
        {/* Silver Vest Buttons */}
        <circle cx="180" cy="378" r="4.5" fill="#e0f2fe" stroke="#18233d" strokeWidth="2" />
        <circle cx="180" cy="402" r="4.5" fill="#e0f2fe" stroke="#18233d" strokeWidth="2" />
        {/* Shirt Collar Flaps */}
        <path
          d="M152 266 L180 296 L142 302 Z M208 266 L180 296 L218 302 Z"
          fill="#ffffff"
          stroke="#18233d"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Navy Bowtie */}
        <path
          d="M154 288 L178 298 L154 309 Z M206 288 L182 298 L206 309 Z"
          fill="#0c2a54"
          stroke="#18233d"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <rect x="174" y="292" width="12" height="13" rx="4" fill="#38bdf8" stroke="#18233d" strokeWidth="2.4" />
      </g>

      {/* Neck & Chin Shadow */}
      <path d="M161 236 L161 280 C169 288, 191 288, 199 280 L199 236 Z" fill={`url(#${uid}-skin)`} stroke="#18233d" strokeWidth="3" />
      <path d="M162 246 C173 257, 187 257, 198 246 L198 258 C185 266, 175 266, 162 258 Z" fill="#e2b4a0" opacity="0.72" />

      {/* Ears */}
      <ellipse cx="115" cy="186" rx="10" ry="15" fill={`url(#${uid}-skin)`} stroke="#18233d" strokeWidth="3" />
      <ellipse cx="245" cy="186" rx="10" ry="15" fill={`url(#${uid}-skin)`} stroke="#18233d" strokeWidth="3" />

      {/* Head / Anime Face Shape */}
      <path
        d="M118 152 C118 104, 146 86, 180 86 C214 86, 242 104, 242 152 C242 198, 224 234, 186 248 C182 249.5, 178 249.5, 174 248 C136 234, 118 198, 118 152 Z"
        fill={`url(#${uid}-skin)`}
        stroke="#18233d"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />

      {/* Soft Anime Cheek Blush */}
      <ellipse cx="137" cy="204" rx="13" ry="6" fill="#fda4af" opacity={isRefused ? '0.2' : '0.42'} />
      <ellipse cx="223" cy="204" rx="13" ry="6" fill="#fda4af" opacity={isRefused ? '0.2' : '0.42'} />

      {/* Eyes (Pose-Reactive) */}
      <g>
        {/* Left Eye */}
        <path
          d={isRefused ? 'M131 177 Q148 182 164 176' : 'M130 175 Q148 164 165 174'}
          fill="none"
          stroke="#18233d"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <ellipse cx="148" cy="185" rx="13" ry={isRefused ? '9' : '14'} fill="#ffffff" />
        <ellipse cx="149" cy="186" rx="9.5" ry={isRefused ? '7' : '11.5'} fill={`url(#${uid}-iris)`} />
        <circle cx="149" cy="187" r={isRefused ? '3.2' : '4.6'} fill="#0c1d3d" />
        <circle cx="144" cy="180" r="3.4" fill="#ffffff" />
        <circle cx="154" cy="192" r="1.8" fill="#ffffff" />

        {/* Right Eye */}
        <path
          d={isRefused ? 'M196 176 Q212 182 229 177' : 'M195 174 Q212 164 230 175'}
          fill="none"
          stroke="#18233d"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <ellipse cx="212" cy="185" rx="13" ry={isRefused ? '9' : '14'} fill="#ffffff" />
        <ellipse cx="211" cy="186" rx="9.5" ry={isRefused ? '7' : '11.5'} fill={`url(#${uid}-iris)`} />
        <circle cx="211" cy="187" r={isRefused ? '3.2' : '4.6'} fill="#0c1d3d" />
        <circle cx="207" cy="180" r="3.4" fill="#ffffff" />
        <circle cx="217" cy="192" r="1.8" fill="#ffffff" />
      </g>

      {/* Eyebrows (Pose-Reactive) */}
      <g stroke="#293d66" strokeWidth="3" strokeLinecap="round" fill="none">
        {isRefused ? (
          <>
            <path d="M132 162 Q148 168 165 166" />
            <path d="M228 162 Q212 168 195 166" />
          </>
        ) : isMixing || is5Star ? (
          <>
            <path d="M132 158 Q149 156 164 164" />
            <path d="M228 158 Q211 156 196 164" />
          </>
        ) : is4Star ? (
          <>
            <path d="M132 157 Q148 151 164 159" />
            <path d="M228 161 Q212 158 196 162" />
          </>
        ) : (
          <>
            <path d="M132 160 Q148 154 164 160" />
            <path d="M228 160 Q212 154 196 160" />
          </>
        )}
      </g>

      {/* Nose */}
      <path d="M180 198 L178 206 L183 207" fill="none" stroke="#b98a77" strokeWidth="2.2" strokeLinecap="round" />

      {/* Mouth (Pose-Reactive) */}
      <g stroke="#18233d" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        {isRefused ? (
          <path d="M167 224 Q174 219 180 223 Q186 227 193 221" fill="none" />
        ) : isMixing ? (
          <path d="M167 219 Q180 233 194 219 Z" fill="#f472b6" />
        ) : is5Star ? (
          <path d="M167 221 Q182 229 196 216" fill="none" />
        ) : is4Star ? (
          <path d="M169 222 Q183 226 194 217" fill="none" />
        ) : (
          <path d="M170 221 Q180 228 190 221" fill="none" />
        )}
      </g>

      {/* Thin-Rimmed Glasses (with Dramatic White Anime Shine on 5★ and Tilt on Refused) */}
      <g transform={isRefused ? 'rotate(-5 180 185)' : undefined}>
        <rect
          x="126"
          y="170"
          width="44"
          height="29"
          rx="7"
          fill={is5Star ? '#ffffff' : 'rgb(224 242 254 / 0.22)'}
          fillOpacity={is5Star ? '0.94' : '1'}
          stroke="#93c5fd"
          strokeWidth="2.8"
        />
        <rect
          x="190"
          y="170"
          width="44"
          height="29"
          rx="7"
          fill={is5Star ? '#ffffff' : 'rgb(224 242 254 / 0.22)'}
          fillOpacity={is5Star ? '0.94' : '1'}
          stroke="#93c5fd"
          strokeWidth="2.8"
        />
        <line x1="170" y1="183" x2="190" y2="183" stroke="#93c5fd" strokeWidth="2.8" />
        {is5Star ? (
          <>
            <path d="M133 197 L149 172 L159 172 L143 197 Z" fill="#fef08a" opacity="0.95" />
            <path d="M197 197 L213 172 L223 172 L207 197 Z" fill="#fef08a" opacity="0.95" />
            <path d="M229 174 L235 156 L241 174 L259 180 L241 186 L235 204 L229 186 L211 180 Z" fill="#ffffff" />
          </>
        ) : (
          <>
            <line x1="133" y1="177" x2="141" y2="173" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
            <line x1="197" y1="177" x2="205" y2="173" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
          </>
        )}
      </g>

      {/* Front Layered Bangs & Hair Highlight */}
      <path
        d="M104 166 C100 105, 134 52, 180 52 C226 52, 260 105, 256 166 C248 136, 238 124, 228 118 C231 140, 224 156, 214 165 C212 140, 202 120, 186 112 C188 134, 178 158, 166 167 C162 144, 152 128, 140 120 C138 140, 130 156, 120 165 C115 148, 112 138, 104 166 Z"
        fill={`url(#${uid}-hair)`}
        stroke="#18233d"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      {/* Hair Halo Highlight */}
      <path d="M132 104 Q158 92 180 96 Q204 92 228 104" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.72" />

      {/* Cute Blue Shark-Fin Hairclip */}
      <g transform="translate(115 112) rotate(-18)">
        <path
          d="M0 16 C4 4, 16 -2, 26 2 C21 8, 20 14, 25 20 L4 22 Z"
          fill="#38bdf8"
          stroke="#0c2a54"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M8 15 L19 10" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* Manga Sweatdrop on Refused */}
      {isRefused && (
        <path
          d="M254 128 C254 128, 266 146, 266 156 C266 163, 261 169, 254 169 C247 169, 242 163, 242 156 C242 146, 254 128, 254 128 Z"
          fill="#38bdf8"
          stroke="#0c2a54"
          strokeWidth="2.8"
        />
      )}

      {/* Pose-Specific Drink / Shaker Prop */}
      {isMixing ? (
        <g transform="translate(248 278) rotate(22)">
          <path d="M-24 -30 L24 -30 L17 48 L-17 48 Z" fill={`url(#${uid}-shaker)`} stroke="#18233d" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M-20 -30 L-13 -48 L13 -48 L20 -30 Z" fill="#e2e8f0" stroke="#18233d" strokeWidth="3" />
          <rect x="-10" y="-60" width="20" height="12" rx="4" fill="#38bdf8" stroke="#18233d" strokeWidth="2.8" />
          <path d="M-38 -20 Q-46 0 -36 22 M36 -24 Q46 -4 38 18" fill="none" stroke="#7dd3fc" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      ) : isRefused ? null : (
        <g transform="translate(262 316)">
          {/* Cocktail Glass */}
          <path
            d="M-34 -34 L34 -34 L6 12 L-6 12 Z"
            fill={is5Star ? '#fbbf24' : is4Star ? '#d946ef' : '#38bdf8'}
            fillOpacity="0.82"
            stroke="#e0f2fe"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <line x1="0" y1="12" x2="0" y2="54" stroke="#e0f2fe" strokeWidth="3.5" />
          <ellipse cx="0" cy="54" rx="22" ry="5.5" fill="#bae6fd" stroke="#18233d" strokeWidth="2.2" />
          <circle cx="22" cy="-34" r="9" fill={is5Star ? '#fef08a' : '#86efac'} stroke="#18233d" strokeWidth="2.2" />
        </g>
      )}
    </>
  );
}

function VexyPortrait({ pose, uid }: { pose: BartenderPose; uid: string }) {
  const is5Star = pose === 'serve_5star';
  const is4Star = pose === 'serve_4star';
  const isMixing = pose === 'mixing';
  const isRefused = pose === 'refused';
  const is3Star = pose === 'serve_3star';

  const auraColor = is5Star ? '#fbbf24' : is4Star ? '#f43f8e' : isRefused ? '#f43f5e' : '#a3e635';

  return (
    <>
      <defs>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="44%" r="54%">
          <stop offset="0%" stopColor={auraColor} stopOpacity={is5Star ? '0.52' : '0.32'} />
          <stop offset="68%" stopColor="#f43f8e" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#f43f8e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-skin`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff4ed" />
          <stop offset="100%" stopColor="#f5d1be" />
        </linearGradient>
        <linearGradient id={`${uid}-hair-lime`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d9f99d" />
          <stop offset="55%" stopColor="#a3e635" />
          <stop offset="100%" stopColor="#4d7c0f" />
        </linearGradient>
        <linearGradient id={`${uid}-hair-pink`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
        <linearGradient id={`${uid}-potion`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={is5Star ? '#fef08a' : is4Star ? '#f472b6' : '#bef264'} />
          <stop offset="50%" stopColor={is5Star ? '#f43f8e' : is4Star ? '#c026d3' : '#a3e635'} />
          <stop offset="100%" stopColor={is5Star ? '#38bdf8' : '#16a34a'} />
        </linearGradient>
      </defs>

      <ellipse cx="180" cy="200" rx="160" ry="172" fill={`url(#${uid}-aura)`} />

      {/* Messy Twin Buns */}
      <g stroke="#1b1026" strokeWidth="3.5" strokeLinejoin="round">
        <circle cx="96" cy="96" r="36" fill={`url(#${uid}-hair-lime)`} />
        <path d="M72 78 L58 60 L82 68 Z M66 108 L46 112 L68 120 Z" fill={`url(#${uid}-hair-pink)`} />
        <circle cx="264" cy="96" r="36" fill={`url(#${uid}-hair-pink)`} />
        <path d="M288 78 L302 60 L278 68 Z M294 108 L314 112 L292 120 Z" fill={`url(#${uid}-hair-lime)`} />
        {/* Hair Ties */}
        <ellipse cx="118" cy="116" rx="10" ry="18" transform="rotate(-38 118 116)" fill="#f43f8e" />
        <ellipse cx="242" cy="116" rx="10" ry="18" transform="rotate(38 242 116)" fill="#a3e635" />
      </g>

      {/* Spiky Back Hair */}
      <path
        d="M84 176 L68 232 L98 228 L88 286 L124 270 L236 270 L272 286 L262 228 L292 232 L276 176 C266 104, 228 66, 180 66 C132 66, 94 104, 84 176 Z"
        fill={`url(#${uid}-hair-lime)`}
        stroke="#1b1026"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Neon Magenta Back Tips */}
      <path d="M84 218 L68 232 L98 228 L88 286 L116 266 Z" fill={`url(#${uid}-hair-pink)`} stroke="#1b1026" strokeWidth="2.8" />
      <path d="M276 218 L292 232 L262 228 L272 286 L244 266 Z" fill={`url(#${uid}-hair-pink)`} stroke="#1b1026" strokeWidth="2.8" />

      {/* Punk Alchemist Jacket + Leather Chemistry Bandolier */}
      <g>
        <path
          d="M68 420 L88 320 C102 292, 136 280, 180 280 C224 280, 258 292, 272 320 L292 420 Z"
          fill="#221733"
          stroke="#1b1026"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Neon Magenta Inner Shirt & Collar */}
        <path d="M142 282 L180 356 L218 282 Z" fill="#3a194d" stroke="#f43f8e" strokeWidth="3" />
        {/* Leather Bandolier Strap */}
        <path d="M108 294 L250 420 L224 420 L92 308 Z" fill="#7c2d12" stroke="#1b1026" strokeWidth="3" />
        {/* 3 Glowing Mini Chemistry Vials */}
        <g transform="translate(132 324) rotate(42)">
          <rect x="-7" y="-14" width="14" height="28" rx="6" fill="#38bdf8" stroke="#1b1026" strokeWidth="2.4" />
          <rect x="-5" y="-19" width="10" height="6" rx="2" fill="#e2e8f0" stroke="#1b1026" strokeWidth="2" />
        </g>
        <g transform="translate(166 355) rotate(42)">
          <rect x="-7" y="-14" width="14" height="28" rx="6" fill="#f43f8e" stroke="#1b1026" strokeWidth="2.4" />
          <rect x="-5" y="-19" width="10" height="6" rx="2" fill="#e2e8f0" stroke="#1b1026" strokeWidth="2" />
        </g>
        <g transform="translate(200 385) rotate(42)">
          <rect x="-7" y="-14" width="14" height="28" rx="6" fill="#fbbf24" stroke="#1b1026" strokeWidth="2.4" />
          <rect x="-5" y="-19" width="10" height="6" rx="2" fill="#e2e8f0" stroke="#1b1026" strokeWidth="2" />
        </g>
      </g>

      {/* Neck */}
      <path d="M163 238 L163 284 C172 292, 188 292, 197 284 L197 238 Z" fill={`url(#${uid}-skin)`} stroke="#1b1026" strokeWidth="3" />

      {/* Face */}
      <path
        d="M118 158 C118 112, 146 94, 180 94 C214 94, 242 112, 242 158 C242 204, 222 238, 185 250 C181 251, 179 251, 175 250 C138 238, 118 204, 118 158 Z"
        fill={`url(#${uid}-skin)`}
        stroke="#1b1026"
        strokeWidth="3.4"
      />
      <ellipse cx="136" cy="208" rx="13" ry="6.5" fill="#fb7185" opacity="0.45" />
      <ellipse cx="224" cy="208" rx="13" ry="6.5" fill="#fb7185" opacity="0.45" />

      {/* Expressive Pose-Reactive Eyes */}
      {isMixing ? (
        <g fill="none" stroke="#1b1026" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M132 178 L158 189 L132 199" />
          <path d="M228 178 L202 189 L228 199" />
        </g>
      ) : (
        <g>
          {/* Left Eye */}
          {is3Star ? (
            <path d="M132 186 Q148 174 164 186" fill="none" stroke="#1b1026" strokeWidth="4.4" strokeLinecap="round" />
          ) : (
            <>
              <ellipse cx="148" cy="188" rx="15" ry="16" fill="#ffffff" stroke="#1b1026" strokeWidth="3.2" />
              {isRefused ? (
                <circle cx="148" cy="188" r="3.5" fill="#1b1026" />
              ) : (
                <>
                  <circle cx="148" cy="189" r="11" fill={is4Star ? '#f43f8e' : '#84cc16'} />
                  <circle cx="148" cy="189" r="5" fill="#1b1026" />
                  {is5Star ? (
                    <path d="M148 178 L151 186 L159 189 L151 192 L148 200 L145 192 L137 189 L145 186 Z" fill="#fef08a" />
                  ) : (
                    <circle cx="143" cy="183" r="3.6" fill="#ffffff" />
                  )}
                </>
              )}
            </>
          )}

          {/* Right Eye */}
          <ellipse cx="212" cy="188" rx="15" ry="16" fill="#ffffff" stroke="#1b1026" strokeWidth="3.2" />
          {isRefused ? (
            <circle cx="212" cy="188" r="3.5" fill="#1b1026" />
          ) : (
            <>
              <circle cx="212" cy="189" r="11" fill={is4Star ? '#f43f8e' : '#84cc16'} />
              <circle cx="212" cy="189" r="5" fill="#1b1026" />
              {is5Star ? (
                <path d="M212 178 L215 186 L223 189 L215 192 L212 200 L209 192 L201 189 L209 186 Z" fill="#fef08a" />
              ) : (
                <circle cx="207" cy="183" r="3.6" fill="#ffffff" />
              )}
            </>
          )}
        </g>
      )}

      {/* Mouth (Cat Grin :3 / Fang Laugh / Wide Shock) */}
      <g stroke="#1b1026" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        {isRefused ? (
          <path d="M164 226 Q172 214 180 220 Q188 214 196 226 Q188 238 180 232 Q172 238 164 226 Z" fill="#7f1d1d" />
        ) : is5Star || isMixing ? (
          <>
            <path d="M161 217 Q180 242 199 217 Z" fill="#be123c" />
            <path d="M166 218 L171 226 L175 218 M194 218 L189 226 L185 218" fill="#ffffff" strokeWidth="1.8" />
          </>
        ) : (
          <>
            {/* Iconic :3 Cat Grin + Tiny Fang */}
            <path d="M166 220 Q173 229 180 221 Q187 229 194 220" fill="none" />
            <path d="M188 224 L191 230 L193 223" fill="#ffffff" strokeWidth="1.8" />
          </>
        )}
      </g>

      {/* Jagged Bangs + Ahoge */}
      <path
        d="M174 68 C178 44, 198 34, 210 46 C195 48, 190 58, 190 70 Z"
        fill={`url(#${uid}-hair-pink)`}
        stroke="#1b1026"
        strokeWidth="3"
      />
      <path
        d="M108 166 C108 106, 138 70, 180 70 C222 70, 252 106, 252 166 L236 138 L228 168 L208 134 L194 166 L178 128 L164 168 L146 134 L132 166 L122 140 Z"
        fill={`url(#${uid}-hair-lime)`}
        stroke="#1b1026"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Forehead Brass Goggles */}
      <g transform="translate(0 -4)">
        <rect x="108" y="102" width="144" height="18" rx="8" fill="#5c2d16" stroke="#1b1026" strokeWidth="2.8" />
        <circle cx="146" cy="112" r="22" fill="#d97706" stroke="#1b1026" strokeWidth="3.2" />
        <circle cx="146" cy="112" r="14" fill="#38bdf8" stroke="#fef08a" strokeWidth="2.2" />
        <circle cx="141" cy="107" r="4" fill="#ffffff" opacity="0.85" />
        <circle cx="214" cy="112" r="22" fill="#d97706" stroke="#1b1026" strokeWidth="3.2" />
        <circle cx="214" cy="112" r="14" fill="#f43f8e" stroke="#fef08a" strokeWidth="2.2" />
        <circle cx="209" cy="107" r="4" fill="#ffffff" opacity="0.85" />
        <rect x="168" y="107" width="24" height="10" rx="4" fill="#fbbf24" stroke="#1b1026" strokeWidth="2.6" />
      </g>

      {/* Bubbling Erlenmeyer Chemistry Flask */}
      <g transform={isMixing ? 'translate(268 296) rotate(-18)' : 'translate(268 320)'}>
        {/* Rising Neon Bubbles */}
        <circle cx="-6" cy="-58" r="7" fill="#a3e635" opacity="0.88" />
        <circle cx="12" cy="-74" r="5" fill="#f43f8e" opacity="0.9" />
        <circle cx="2" cy="-90" r="3.5" fill="#fef08a" opacity="0.95" />
        {/* Flask Outline */}
        <path
          d="M-11 -44 L11 -44 L11 -18 L38 38 C42 46, 36 54, 27 54 L-27 54 C-36 54, -42 46, -38 38 L-11 -18 Z"
          fill="rgb(248 250 252 / 0.16)"
          stroke="#e2e8f0"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Glowing Liquid Inside */}
        <path
          d="M-24 12 L24 12 L34 36 C37 42, 32 48, 25 48 L-25 48 C-32 48, -37 42, -34 36 Z"
          fill={`url(#${uid}-potion)`}
        />
        <circle cx="-8" cy="34" r="4" fill="#ffffff" opacity="0.7" />
        <circle cx="10" cy="26" r="3" fill="#ffffff" opacity="0.75" />
      </g>
    </>
  );
}

function NyxPortrait({ pose, uid }: { pose: BartenderPose; uid: string }) {
  const is5Star = pose === 'serve_5star';
  const is4Star = pose === 'serve_4star';
  const isMixing = pose === 'mixing';
  const isRefused = pose === 'refused';

  const auraColor = is5Star ? '#fbbf24' : isRefused ? '#f43f5e' : '#a855f7';

  return (
    <>
      <defs>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor={auraColor} stopOpacity={is5Star ? '0.52' : '0.35'} />
          <stop offset="68%" stopColor="#a855f7" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-skin`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fcf2f4" />
          <stop offset="100%" stopColor="#ebd0db" />
        </linearGradient>
        <linearGradient id={`${uid}-hair`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#261742" />
          <stop offset="45%" stopColor="#140c26" />
          <stop offset="100%" stopColor="#090512" />
        </linearGradient>
        <linearGradient id={`${uid}-corset`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3b1254" />
          <stop offset="100%" stopColor="#170624" />
        </linearGradient>
        <linearGradient id={`${uid}-iris`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#581c87" />
          <stop offset="52%" stopColor="#c084fc" />
          <stop offset="100%" stopColor={is5Star ? '#fef08a' : '#f5d0fe'} />
        </linearGradient>
        <linearGradient id={`${uid}-shadow`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#120624" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#120624" stopOpacity="0" />
        </linearGradient>
      </defs>

      <ellipse cx="180" cy="196" rx="160" ry="175" fill={`url(#${uid}-aura)`} />

      {/* 5★ Gothic Violet/Gold Sparkles */}
      {is5Star && (
        <g fill="#fef08a" opacity="0.92">
          <path d="M56 100 L61 84 L66 100 L82 105 L66 110 L61 126 L56 110 L40 105 Z" />
          <path d="M294 94 L298 80 L302 94 L316 98 L302 102 L298 116 L294 102 L280 98 Z" />
        </g>
      )}

      {/* Long Cascading Midnight-Black Hair */}
      <path
        d="M84 150 C66 238, 62 332, 74 420 L286 420 C298 332, 294 238, 276 150 C266 78, 228 48, 180 48 C132 48, 94 78, 84 150 Z"
        fill={`url(#${uid}-hair)`}
        stroke="#090512"
        strokeWidth="3.5"
      />
      {/* Violet Sheen Curves */}
      <path d="M98 220 C90 285, 92 346, 102 406 M262 220 C270 285, 268 346, 258 406" fill="none" stroke="#9333ea" strokeWidth="3.5" opacity="0.45" />

      {/* Tall Poised Gothic Corset Vest + Lace Collar */}
      <g>
        <path
          d="M78 420 L96 318 C110 290, 140 278, 180 278 C220 278, 250 290, 264 318 L282 420 Z"
          fill="#160a24"
          stroke="#090512"
          strokeWidth="3.5"
        />
        <path
          d="M114 420 L122 296 C140 285, 158 282, 180 282 C202 282, 220 285, 238 296 L246 420 Z"
          fill={`url(#${uid}-corset)`}
          stroke="#c084fc"
          strokeWidth="2.4"
        />
        {/* Corset Crimson-Gold Lacing */}
        <path
          d="M162 326 L198 344 M198 326 L162 344 M162 354 L198 372 M198 354 L162 372 M162 382 L198 400 M198 382 L162 400"
          stroke="#f43f5e"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Lace Collar Trim */}
        <path
          d="M142 284 Q152 302 162 288 Q171 304 180 290 Q189 304 198 288 Q208 302 218 284"
          fill="none"
          stroke="#e9d5ff"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>

      {/* Slender Neck + Silver Gothic Choker */}
      <path d="M164 236 L164 282 C173 289, 187 289, 196 282 L196 236 Z" fill={`url(#${uid}-skin)`} stroke="#140c26" strokeWidth="3" />
      <rect x="162" y="256" width="36" height="9" rx="3" fill="#0f071c" stroke="#e2e8f0" strokeWidth="1.8" />
      <polygon points="180,261 186,271 180,281 174,271" fill="#c084fc" stroke="#f8fafc" strokeWidth="1.6" />

      {/* Face (Sharp Mature Anime Proportions) */}
      <path
        d="M122 152 C122 104, 148 86, 180 86 C212 86, 238 104, 238 152 C238 198, 218 234, 184 248 C181 249.5, 179 249.5, 176 248 C142 234, 122 198, 122 152 Z"
        fill={`url(#${uid}-skin)`}
        stroke="#140c26"
        strokeWidth="3.2"
      />

      {/* Cold Menacing Forehead Shadow on Refused */}
      {isRefused && (
        <path
          d="M123 145 C124 102, 149 87, 180 87 C211 87, 236 102, 237 145 L235 196 L125 196 Z"
          fill={`url(#${uid}-shadow)`}
        />
      )}

      {/* Sharp Cat-Like Amethyst Eyes */}
      <g>
        {/* Left Eye */}
        <path d="M130 176 Q148 168 166 179 L161 185 Q148 179 134 183 Z" fill="#140c26" />
        <ellipse cx="148" cy="186" rx="13" ry={isRefused ? '8.5' : '11.5'} fill="#ffffff" />
        <ellipse cx="149" cy="186" rx="9" ry={isRefused ? '6.8' : '9.5'} fill={`url(#${uid}-iris)`} />
        <circle cx="149" cy="186" r={isRefused ? '3' : '4.2'} fill={is5Star ? '#fef08a' : '#1a0633'} />
        <circle cx="145" cy="182" r="2.6" fill="#ffffff" />

        {/* Right Eye */}
        <path d="M230 176 Q212 168 194 179 L199 185 Q212 179 226 183 Z" fill="#140c26" />
        <ellipse cx="212" cy="186" rx="13" ry={isRefused ? '8.5' : '11.5'} fill="#ffffff" />
        <ellipse cx="211" cy="186" rx="9" ry={isRefused ? '6.8' : '9.5'} fill={`url(#${uid}-iris)`} />
        <circle cx="211" cy="186" r={isRefused ? '3' : '4.2'} fill={is5Star ? '#fef08a' : '#1a0633'} />
        <circle cx="207" cy="182" r="2.6" fill="#ffffff" />
      </g>

      {/* Signature Beauty Mark Under Right Eye */}
      <circle cx="219" cy="203" r="2.2" fill="#2e1042" />

      {/* Sleek Eyebrows */}
      <g stroke="#140c26" strokeWidth="2.6" strokeLinecap="round" fill="none">
        {isRefused ? (
          <>
            <path d="M133 162 L166 171" />
            <path d="M227 162 L194 171" />
          </>
        ) : (
          <>
            <path d="M133 165 Q149 158 166 167" />
            <path d="M227 165 Q211 158 194 167" />
          </>
        )}
      </g>

      {/* Nose & Composed Smirk */}
      <path d="M180 198 L178.5 206" fill="none" stroke="#c09cad" strokeWidth="2" strokeLinecap="round" />
      <path
        d={
          isRefused
            ? 'M169 223 Q182 222 193 217'
            : is5Star || is4Star
              ? 'M166 221 Q182 229 197 215'
              : 'M170 221 Q181 226 192 218'
        }
        fill="none"
        stroke="#4c0519"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Sweeping Asymmetrical Gothic Bangs + Violet Halo */}
      <path
        d="M104 178 C102 104, 134 52, 180 52 C226 52, 258 104, 256 178 C246 138, 232 114, 206 106 C214 134, 204 162, 188 182 C188 148, 174 120, 152 110 C152 138, 136 168, 114 186 C112 166, 110 156, 104 178 Z"
        fill={`url(#${uid}-hair)`}
        stroke="#090512"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M134 94 Q180 78 226 94" fill="none" stroke="#c084fc" strokeWidth="4.2" strokeLinecap="round" opacity="0.6" />

      {/* Menacing Katakana Aura on Refused */}
      {isRefused && (
        <g fill="#c084fc" fontFamily="var(--font-jp)" fontWeight="900" fontSize="22" opacity="0.9">
          <text x="48" y="138" transform="rotate(-12 48 138)">ゴ</text>
          <text x="292" y="164" transform="rotate(10 292 164)">ゴ</text>
        </g>
      )}

      {/* Dark Bottle or Smoked Shot/Chalice Prop */}
      {isMixing ? (
        <g transform="translate(274 282) rotate(-26)">
          <rect x="-15" y="-12" width="30" height="72" rx="8" fill="#1e0b36" stroke="#c084fc" strokeWidth="2.8" />
          <rect x="-7" y="-44" width="14" height="34" rx="4" fill="#1e0b36" stroke="#c084fc" strokeWidth="2.6" />
          <rect x="-11" y="10" width="22" height="24" rx="3" fill="#f43f5e" opacity="0.85" />
        </g>
      ) : isRefused ? null : (
        <g transform="translate(268 326)">
          <path
            d="M-20 -26 L20 -26 L14 26 L-14 26 Z"
            fill="rgb(192 132 252 / 0.22)"
            stroke="#e9d5ff"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M-16 -2 L16 -2 L12 22 L-12 22 Z"
            fill={is5Star ? '#fbbf24' : is4Star ? '#f43f5e' : '#a855f7'}
            opacity="0.9"
          />
        </g>
      )}
    </>
  );
}

export function BartenderFallbackSvg({
  bartenderId,
  pose,
  className = '',
}: BartenderFallbackSvgProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const ariaLabel = `${BARTENDER_NAMES[bartenderId]} ${POSE_DESCRIPTIONS[pose]}`;

  return (
    <svg
      viewBox="0 0 360 420"
      className={`bartender-fallback-svg ${className}`.trim()}
      role="img"
      aria-label={ariaLabel}
      preserveAspectRatio="xMidYMax meet"
    >
      {bartenderId === 'aoi' && <AoiPortrait pose={pose} uid={uid} />}
      {bartenderId === 'vexy' && <VexyPortrait pose={pose} uid={uid} />}
      {bartenderId === 'nyx' && <NyxPortrait pose={pose} uid={uid} />}
    </svg>
  );
}
