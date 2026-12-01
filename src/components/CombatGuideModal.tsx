import React from 'react';

interface CombatGuideModalProps {
  onClose: () => void;
}

const COMBAT_ARTS = [
  {
    keys: 'J  (×3)',
    title: '3-Hit Sword Combo & Air Arts',
    detail: 'Chain 3 sweeping steel strikes. Hold W + J for Up-Slash, or S + J midair for a shockwave Plunging Strike.',
    accent: '#e04855',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path d="M4 20 L19 5 M14 4 L20 4 L20 10 M7 13 L11 17" stroke="#f0d599" strokeWidth="2" fill="none" strokeLinecap="square" />
      </svg>
    ),
  },
  {
    keys: 'L',
    title: 'Heavy Guard-Break Thrust',
    detail: 'Lunging crimson piercing thrust. Shatters Shielded Inquisitor tower shields and breaks enemy poise.',
    accent: '#f09448',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path d="M3 12 L20 12 M15 7 L21 12 L15 17 M7 8 L7 16" stroke="#f09448" strokeWidth="2" fill="none" strokeLinecap="square" />
      </svg>
    ),
  },
  {
    keys: 'K  →  J',
    title: 'Timed Parry & Blood Riposte',
    detail: 'Tap K just before an enemy strike lands (watch for the golden glint) to stagger them & deflect projectiles. Press J immediately for a lethal Riposte!',
    accent: '#f2cc7e',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path d="M12 3 L20 6 V12 C20 16.5 16.5 20 12 21.5 C7.5 20 4 16.5 4 12 V6 Z" stroke="#f2cc7e" strokeWidth="1.8" fill="none" />
        <path d="M12 7 V16 M8.5 11.5 H15.5" stroke="#f2cc7e" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    keys: 'SHIFT',
    title: 'Shadow Dash',
    detail: 'Invulnerable slide-dodge through attacks, shields, and enemies to strike from behind.',
    accent: '#b87cd4',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path d="M3 15 H13 M6 10 H17 M13 6 L20 12 L13 18" stroke="#d4b3e8" strokeWidth="2" fill="none" strokeLinecap="square" />
      </svg>
    ),
  },
  {
    keys: 'F / U',
    title: 'Blood Prayer (Sanguine Wave)',
    detail: 'Build Fervour with melee hits & parries, then unleash a piercing crimson wave that tears through armor and shields.',
    accent: '#e83b4a',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path d="M12 3 C15 8 18 11 18 15 A6 6 0 0 1 6 15 C6 11 9 8 12 3 Z" stroke="#e84855" strokeWidth="1.8" fill="#5e111b" />
      </svg>
    ),
  },
  {
    keys: 'Q / E / TAB',
    title: 'Bile Flask · Shrines · World Map',
    detail: 'Drink a Bile Flask [Q] to heal. Interact [E] with Shrines to temper your Blade, pull Shortcut Levers, and read Lore. Open Map [Tab] anytime.',
    accent: '#cfa048',
    icon: (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path d="M9 3 H15 M10 3 V8 L6 15 V20 H18 V15 L14 8 V3" stroke="#cfa048" strokeWidth="1.8" fill="none" />
        <path d="M7.5 15 H16.5 V19 H7.5 Z" fill="#a81d2d" />
      </svg>
    ),
  },
];

export const CombatGuideModal: React.FC<CombatGuideModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060406]/82 p-4 md:p-6 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="combat-guide-title"
    >
      <div className="w-full max-w-[780px] bg-[#120d10] border border-[#8f6f39] shadow-[0_24px_64px_rgba(0,0,0,0.95)] p-6 md:p-8 text-[#ebe0cf]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#3d2f24] pb-4">
          <div>
            <p className="font-display text-xs tracking-[0.22em] text-[#cfa048]">
              CODEX OF PENANCE
            </p>
            <h2
              id="combat-guide-title"
              className="mt-1 font-display text-2xl md:text-3xl font-semibold tracking-[0.08em] text-[#f5ebdb]"
            >
              Combat Arts &amp; Survival Guide
            </h2>
          </div>
          <div className="text-right text-xs font-mono-num text-[#b5a38d] shrink-0">
            <div>MOVE: A / D</div>
            <div>JUMP: SPACE</div>
            <div>GUIDE: H</div>
          </div>
        </div>

        {/* 2-Column Combat Arts Grid */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {COMBAT_ARTS.map((art) => (
            <div
              key={art.title}
              className="bg-[#1a1317] border border-[#34282b] p-3.5 flex items-start gap-3.5"
            >
              <div className="mt-0.5 p-2 bg-[#110c0f] border border-[#4a392d] shrink-0">
                {art.icon}
              </div>
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold tracking-[0.04em] text-[#f4e8d6]">
                    {art.title}
                  </h3>
                  <span
                    className="font-mono-num text-[11px] font-semibold tracking-[0.06em] px-1.5 py-0.5 bg-[#0c080a] border border-[#5c4830] whitespace-nowrap shrink-0"
                    style={{ color: art.accent }}
                  >
                    {art.keys}
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#c9baa6]">
                  {art.detail}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Tactical Tip + Primary CTA */}
        <div className="mt-6 pt-4 border-t border-[#3d2f24] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs md:text-[13px] italic text-[#bfa98c] leading-snug">
            Seek the Cloister lever to unlock the Cathedral shortcut, temper your blade at Prie-Dieu Shrines, and confront Archdeacon Malakor in the High Nave.
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="px-7 py-3 bg-[#8f1826] hover:bg-[#ab1f30] text-[#f7eedd] font-display font-semibold text-sm tracking-[0.16em] border border-[#d4a550] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2cc7e]"
          >
            ENTER BATTLE
          </button>
        </div>
      </div>
    </div>
  );
};
