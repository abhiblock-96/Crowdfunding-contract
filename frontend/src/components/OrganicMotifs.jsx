import React from 'react';

const PALETTE_SWATCHES = [
  ['#536B83', '#A5B5A5', '#FAF9F6'],
  ['#A5B5A5', '#536B83', '#FAF9F6'],
  ['#6D8296', '#B9C6B9', '#F3F2EC'],
  ['#536B83', '#8CA08C', '#FAF9F6'],
  ['#7A8D9E', '#A5B5A5', '#FAF9F6'],
];

function hashString(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Deterministic, warm organic avatar for any Ethereum address.
 */
export function CreatorAvatar({ address = '0x0', size = 28 }) {
  const h = hashString(address.toLowerCase());
  const swatch = PALETTE_SWATCHES[h % PALETTE_SWATCHES.length];
  const offsetX = (h % 7) - 3;
  const offsetY = ((h >> 3) % 7) - 3;
  const rotate = h % 360;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className="shrink-0 rounded-full border border-[#242C35]/12 bg-[#FAF9F6]"
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="16" fill={swatch[2]} />
      <g transform={`rotate(${rotate} 16 16)`}>
        <circle cx={12 + offsetX} cy={12 + offsetY} r="10" fill={swatch[0]} opacity="0.82" />
        <circle cx={21 - offsetX} cy={20 - offsetY} r="8" fill={swatch[1]} opacity="0.88" />
      </g>
    </svg>
  );
}

/**
 * Subtle, editorial botanical & landscape header art for campaign cards.
 */
export function CampaignCoverArt({ id = 1, title = '' }) {
  const seed = hashString(`${id}-${title}`);
  const variant = seed % 4;
  const sunX = 48 + (seed % 180);

  return (
    <div className="relative h-24 w-full overflow-hidden rounded-t-[18px] border-b border-[#D6D4CA] bg-[#FAF9F6]">
      <svg
        viewBox="0 0 400 110"
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <rect width="400" height="110" fill="#FAF9F6" />

        {variant === 0 && (
          <>
            <circle cx={sunX} cy="34" r="22" fill="#A5B5A5" opacity="0.32" />
            <path
              d="M0 86 Q 95 48, 195 76 T 400 66 L 400 110 L 0 110 Z"
              fill="#A5B5A5"
              opacity="0.38"
            />
            <path
              d="M0 96 Q 130 66, 260 90 T 400 82 L 400 110 L 0 110 Z"
              fill="#536B83"
              opacity="0.22"
            />
          </>
        )}

        {variant === 1 && (
          <>
            <circle cx={sunX} cy="40" r="28" fill="#536B83" opacity="0.14" />
            <path
              d="M-10 92 C 70 42, 160 100, 250 58 C 320 26, 360 72, 410 56 L 410 110 L -10 110 Z"
              fill="#536B83"
              opacity="0.20"
            />
            <path
              d="M0 102 C 110 74, 230 96, 400 74 L 400 110 L 0 110 Z"
              fill="#A5B5A5"
              opacity="0.40"
            />
          </>
        )}

        {variant === 2 && (
          <>
            <circle cx={sunX} cy="38" r="18" fill="#A5B5A5" opacity="0.45" />
            <path
              d="M0 78 Q 100 94, 210 68 T 400 78 L 400 110 L 0 110 Z"
              fill="#E9E8E2"
            />
            <path
              d="M0 90 Q 140 58, 280 86 T 400 76"
              fill="none"
              stroke="#536B83"
              strokeWidth="2"
              opacity="0.38"
            />
            <path
              d="M0 98 Q 160 72, 320 96 T 400 90"
              fill="none"
              stroke="#A5B5A5"
              strokeWidth="2"
              opacity="0.6"
            />
          </>
        )}

        {variant === 3 && (
          <>
            <rect x="0" y="0" width="400" height="110" fill="#F3F2EC" />
            <circle cx={sunX} cy="52" r="34" fill="#A5B5A5" opacity="0.28" />
            <circle cx={sunX + 26} cy="58" r="22" fill="#536B83" opacity="0.18" />
            <path
              d="M0 84 Q 130 62, 240 86 T 400 72 L 400 110 L 0 110 Z"
              fill="#536B83"
              opacity="0.18"
            />
          </>
        )}
      </svg>
    </div>
  );
}

/**
 * Calm editorial line-art illustration for empty states & hero accent.
 */
export function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 260 200"
      className="h-44 w-full max-w-[260px] select-none"
      aria-hidden="true"
    >
      <rect x="14" y="18" width="232" height="164" rx="22" fill="#E9E8E2" />
      <circle cx="175" cy="68" r="28" fill="#A5B5A5" opacity="0.55" />
      <path
        d="M14 140 Q 75 96, 138 126 T 246 112 L 246 160 Q 246 182, 224 182 L 36 182 Q 14 182, 14 160 Z"
        fill="#536B83"
        opacity="0.88"
      />
      <path
        d="M14 152 Q 95 128, 175 150 T 246 142 L 246 160 Q 246 182, 224 182 L 36 182 Q 14 182, 14 160 Z"
        fill="#A5B5A5"
        opacity="0.55"
      />
      {/* Stylized sprout / stewardship motif */}
      <path
        d="M84 118 L84 74"
        stroke="#242C35"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M84 96 C 64 94, 58 78, 70 70 C 80 72, 84 84, 84 96 Z"
        fill="#A5B5A5"
        stroke="#242C35"
        strokeWidth="1.8"
      />
      <path
        d="M84 86 C 104 84, 112 68, 98 60 C 88 62, 84 74, 84 86 Z"
        fill="#FAF9F6"
        stroke="#242C35"
        strokeWidth="1.8"
      />
    </svg>
  );
}

/**
 * Hearth Arch brand mark for CrowdFi.
 */
export function HearthLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 19V11.5C5 7.63 8.13 4.5 12 4.5C15.87 4.5 19 7.63 19 11.5V19"
        stroke="#536B83"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M8.5 19V12.5C8.5 10.57 10.07 9 12 9C13.93 9 15.5 10.57 15.5 12.5V19"
        stroke="#242C35"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="12" cy="14.5" r="2.2" fill="#A5B5A5" />
    </svg>
  );
}
