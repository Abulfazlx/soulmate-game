import React from 'react';

interface TitleOverlayProps {
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ onStart }) => {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none px-8 py-8 md:px-14 md:py-11">
      {/* Upper-Left Negative Space Anchor — Keeps kneeling Penitent & Shrine visible in lower/right world */}
      <div className="max-w-2xl mt-2 md:mt-6 pointer-events-auto">
        {/* Bespoke Inline SVG Gothic Wrought-Iron Crest & Title Lockup */}
        <svg
          viewBox="0 0 660 165"
          className="w-full max-w-[590px] h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.92)]"
          role="img"
          aria-label="Ash and Penance"
        >
          {/* Thorned Greatsword Cross Crest */}
          <g transform="translate(24, 12)">
            <path
              d="M22 0 L26 6 L24 92 L22 104 L20 92 L18 6 Z"
              fill="#d9d1c5"
              stroke="#0a0709"
              strokeWidth="2"
            />
            <path
              d="M4 28 L40 28 L35 34 L9 34 Z"
              fill="#cfa048"
              stroke="#0a0709"
              strokeWidth="2"
            />
            <circle cx="22" cy="31" r="4.5" fill="#9e1c2b" stroke="#0a0709" strokeWidth="1.5" />
            {/* Barbed Thorn Halo */}
            <ellipse
              cx="22"
              cy="44"
              rx="18"
              ry="26"
              fill="none"
              stroke="#b8893b"
              strokeWidth="2"
              strokeDasharray="6 3"
            />
            <path d="M2 38 L9 41 M42 38 L35 41 M5 55 L11 52 M39 55 L33 52" stroke="#cfa048" strokeWidth="1.8" />
          </g>

          {/* Horizontal Ornamental Hairline Filigree */}
          <path d="M84 42 L610 42" stroke="#7d5f2d" strokeWidth="1.5" opacity="0.82" />
          <path d="M84 122 L548 122" stroke="#7d5f2d" strokeWidth="1.5" opacity="0.82" />
          <polygon points="84,42 90,38 96,42 90,46" fill="#cfa048" />
          <polygon points="610,42 604,38 598,42 604,46" fill="#cfa048" />

          {/* Main Engraved Title Typography */}
          <text
            x="92"
            y="95"
            fill="#f2e7d5"
            stroke="#0a0709"
            strokeWidth="5"
            paintOrder="stroke fill"
            fontFamily="Cinzel, Georgia, serif"
            fontWeight="700"
            fontSize="48"
            letterSpacing="4"
          >
            ASH &amp; PENANCE
          </text>

          {/* Subtle Engraved Crimson Subtitle */}
          <text
            x="95"
            y="144"
            fill="#c9a56b"
            stroke="#0a0709"
            strokeWidth="3"
            paintOrder="stroke fill"
            fontFamily="Cinzel, Georgia, serif"
            fontWeight="500"
            fontSize="14"
            letterSpacing="5"
          >
            CHRONICLES OF THE SUNKEN NAVE
          </text>
        </svg>

        <div className="mt-6 flex items-center gap-5 pl-2">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="group relative px-8 py-3.5 bg-[#8f1826] hover:bg-[#a81e2f] active:bg-[#73121d] text-[#f7eedd] font-display font-semibold text-base tracking-[0.18em] border border-[#d4a550] shadow-[0_8px_28px_rgba(0,0,0,0.85)] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2cc7e] whitespace-nowrap shrink-0"
          >
            BEGIN PENANCE
          </button>
          <span className="text-xs tracking-[0.16em] text-[#cbbca6] font-display text-stroke-dark">
            PRESS ENTER OR SPACE
          </span>
        </div>
      </div>

      {/* Bottom Safe Margin: Flat Borderless Control Hint */}
      <div className="w-full flex justify-center md:justify-start pl-2 pb-1">
        <p className="text-xs tracking-[0.09em] text-[#d6c8b4] font-mono-num text-stroke-dark">
          A / D Move · Space Jump · J Combo · L Heavy · K Parry · Shift Dash · F Prayer · Q Flask · E Interact · Tab Map
        </p>
      </div>
    </div>
  );
};
