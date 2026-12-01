import React from 'react';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onOpenGuide: () => void;
  onToggleMap: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onOpenGuide,
  onToggleMap,
  onToggleMute,
  onTogglePause,
}) => {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const hpTrailPct = Math.max(0, Math.min(100, (hud.hpTrail / Math.max(1, hud.maxHp)) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const fervPct = Math.max(0, Math.min(100, (hud.fervour / Math.max(1, hud.maxFervour)) * 100));
  const prayerReady = hud.fervour >= (hud.relics.includes('silver_censer') ? 26 : 35);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 md:p-5">
      {/* Top Row: Left Vitality/Flasks/Tears Cluster + Right Room & Utility Icons */}
      <div className="flex items-start justify-between gap-4">
        {/* TOP-LEFT WROUGHT-IRON VITALS CLUSTER */}
        <div className="flex items-start gap-3">
          {/* Ornate Iron Crest Emblem */}
          <svg
            viewBox="0 0 44 54"
            className="w-10 h-12 shrink-0 drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)]"
            aria-hidden="true"
          >
            <path
              d="M22 2 L40 12 V34 L22 52 L4 34 V12 Z"
              fill="#151013"
              stroke="#b88c3e"
              strokeWidth="2.2"
            />
            <path d="M22 8 L25 38 L22 44 L19 38 Z" fill="#d9d0c4" />
            <path d="M13 19 H31" stroke="#cfa048" strokeWidth="2.5" />
            <circle cx="22" cy="19" r="3" fill="#a81d2d" />
          </svg>

          <div className="flex flex-col gap-1.5 min-w-[230px] md:min-w-[265px]">
            {/* VITALITY BAR (with trailing damage ghost bar & integer readout) */}
            <div className="flex items-center gap-2.5">
              <div className="relative flex-1 h-4 bg-[#140c0f] border border-[#7d5f32] shadow-[0_3px_10px_rgba(0,0,0,0.88)] overflow-hidden">
                {/* Trailing damage drain bar */}
                <div
                  className="absolute inset-y-0 left-0 bg-[#e6be70] transition-[width] duration-150"
                  style={{ width: `${hpTrailPct}%` }}
                />
                {/* Live crimson vitality fill */}
                <div
                  className="absolute inset-y-0 left-0 bg-[#b31b2c]"
                  style={{ width: `${hpPct}%` }}
                />
                {/* Top specular highlight */}
                <div className="absolute inset-x-0 top-0 h-[2px] bg-[#f28a94]/35" />
              </div>
              <span
                className="font-mono-num text-xs font-semibold text-[#f2e7d5] text-stroke-dark min-w-[54px] text-right"
                data-testid="hud-hp"
              >
                {hud.hp}/{hud.maxHp}
              </span>
            </div>

            {/* STAMINA & FERVOUR BARS */}
            <div className="flex items-center gap-2">
              {/* Stamina */}
              <div className="relative flex-1 h-2 bg-[#120e10] border border-[#594b3b] overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-[#9c8452]"
                  style={{ width: `${stamPct}%` }}
                />
              </div>
              {/* Fervour (Spell Energy) */}
              <div
                className={`relative w-24 h-2 bg-[#140c14] border overflow-hidden ${
                  prayerReady ? 'border-[#e84a5f]' : 'border-[#543448]'
                }`}
              >
                <div
                  className="absolute inset-y-0 left-0 bg-[#c93456]"
                  style={{ width: `${fervPct}%` }}
                />
              </div>
              <span
                className={`font-mono-num text-[10px] tracking-[0.06em] text-stroke-dark whitespace-nowrap ${
                  prayerReady ? 'text-[#ff9ba8]' : 'text-[#8c7a82]'
                }`}
              >
                [F] {prayerReady ? 'READY' : `${hud.fervour}%`}
              </span>
            </div>

            {/* BILE FLASKS (Discrete SVG Vessels) & TEARS OF ATONEMENT */}
            <div className="mt-1 flex items-center gap-4">
              {/* Discrete Bile Flasks */}
              <div className="flex items-center gap-1" aria-label={`Bile Flasks: ${hud.flasks} of ${hud.maxFlasks}`}>
                {Array.from({ length: hud.maxFlasks }).map((_, idx) => {
                  const full = idx < hud.flasks;
                  return (
                    <svg
                      key={idx}
                      viewBox="0 0 18 24"
                      className="w-4 h-5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                      aria-hidden="true"
                    >
                      <path
                        d="M6 2 H12 M7 2 V7 L3 14 V21 H15 V14 L11 7 V2"
                        fill={full ? '#3d0c14' : '#120d0f'}
                        stroke={full ? '#d4a550' : '#574a44'}
                        strokeWidth="1.7"
                      />
                      {full && <path d="M4.5 14 H13.5 V19.5 H4.5 Z" fill="#d9293b" />}
                      {full && <rect x="6" y="15" width="2" height="3.5" fill="#ff9ca6" opacity="0.7" />}
                    </svg>
                  );
                })}
                <span className="ml-1 font-mono-num text-[11px] text-[#d6c5ad] text-stroke-dark">
                  [Q]
                </span>
              </div>

              {/* Tears of Atonement Currency */}
              <div className="flex items-center gap-1.5" data-testid="hud-tears">
                <svg viewBox="0 0 16 20" className="w-3.5 h-4" aria-hidden="true">
                  <path
                    d="M8 1 C11 6 14 9.5 14 13 A6 6 0 0 1 2 13 C2 9.5 5 6 8 1 Z"
                    fill="#d9ad54"
                    stroke="#0a0709"
                    strokeWidth="1.5"
                  />
                  <circle cx="6.5" cy="12" r="1.5" fill="#fff2c4" />
                </svg>
                <span className="font-mono-num text-sm font-semibold text-[#f2d694] text-stroke-dark">
                  {hud.tears}
                </span>
              </div>

              {/* Active Combo Readout */}
              {hud.comboCount >= 2 && (
                <span className="font-display text-xs font-bold tracking-[0.12em] text-[#ffcf70] text-stroke-dark">
                  {hud.comboCount} HIT
                </span>
              )}
            </div>

            {/* RIPOSTE READY Golden Callout */}
            {hud.riposteReady && (
              <div className="mt-1 font-display text-xs font-bold tracking-[0.18em] text-[#ffe18c] text-stroke-dark">
                PARRIED · PRESS [J] FOR BLOOD RIPOSTE
              </div>
            )}
          </div>
        </div>

        {/* TOP-RIGHT ROOM LABEL & SQUARE WROUGHT-IRON UTILITY BUTTONS */}
        <div className="flex items-start gap-2.5">
          <div className="hidden sm:block text-right mr-2 pt-0.5">
            <div className="font-display text-xs font-semibold tracking-[0.14em] text-[#e6d7c0] text-stroke-dark">
              {hud.roomName}
            </div>
            <div className="text-[11px] text-[#b09f89] text-stroke-dark">
              Blade +{hud.bladeLevel - 1} · {hud.relics.length}/3 Relics
            </div>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Combat Guide (H)"
              title="Combat Guide [H]"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenGuide();
              }}
              className="w-9 h-9 flex items-center justify-center bg-[#140f12] hover:bg-[#241a1f] border border-[#7d6035] text-[#e6cfa0] transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 5 H11 C13 5 14 6 14 8 V19 C14 18 12.5 17 11 17 H4 Z" />
                <path d="M20 5 H13 C11 5 10 6 10 8 V19 C10 18 11.5 17 13 17 H20 Z" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="World Map (Tab)"
              title="World Map [Tab]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMap();
              }}
              className="w-9 h-9 flex items-center justify-center bg-[#140f12] hover:bg-[#241a1f] border border-[#7d6035] text-[#e6cfa0] transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6 L9 4 L15 6 L21 4 V18 L15 20 L9 18 L3 20 Z" />
                <path d="M9 4 V18 M15 6 V20" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}
              title="Mute / Unmute [M]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-9 h-9 flex items-center justify-center bg-[#140f12] hover:bg-[#241a1f] border border-[#7d6035] text-[#e6cfa0] transition-colors cursor-pointer"
            >
              {hud.muted ? (
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5 L6 9 H2 V15 H6 L11 19 Z" />
                  <path d="M22 9 L16 15 M16 9 L22 15" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5 L6 9 H2 V15 H6 L11 19 Z" />
                  <path d="M15.5 8.5 A5 5 0 0 1 15.5 15.5 M18.5 5.5 A9 9 0 0 1 18.5 18.5" />
                </svg>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause Game (Escape)"
              title="Pause [Esc / P]"
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className="w-9 h-9 flex items-center justify-center bg-[#140f12] hover:bg-[#241a1f] border border-[#7d6035] text-[#e6cfa0] transition-colors cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" />
                <rect x="14" y="5" width="4" height="14" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* CENTER-TOP TRANSIENT EVENT / ROOM ENTRY BANNER */}
      {(hud.bannerAlert || hud.roomBannerTimer > 0) && (
        <div className="self-center -mt-4 text-center px-6 py-2">
          {hud.bannerAlert ? (
            <>
              <div
                className="font-display text-xl md:text-2xl font-bold tracking-[0.22em] text-stroke-dark"
                style={{ color: hud.bannerAlert.color }}
              >
                {hud.bannerAlert.title}
              </div>
              <div className="mt-0.5 text-xs md:text-sm italic text-[#dfd0bc] text-stroke-dark">
                {hud.bannerAlert.subtitle}
              </div>
            </>
          ) : (
            <>
              <div className="font-display text-lg md:text-xl font-semibold tracking-[0.2em] text-[#efe2cc] text-stroke-dark">
                {hud.roomName}
              </div>
              <div className="text-xs italic text-[#c4b199] text-stroke-dark">
                {hud.roomSubtitle}
              </div>
            </>
          )}
        </div>
      )}

      {/* BOTTOM CLUSTER: Interact Prompt OR Monumental Boss Health Bar */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {hud.nearbyInteractable && !hud.boss?.active && (
          <div className="bg-[#120d10]/92 border border-[#7d5f32] px-4 py-1.5 text-xs tracking-[0.1em] text-[#f0e2ca]">
            <span className="font-mono-num font-semibold text-[#f2cc7e] mr-2">[E]</span>
            <span className="font-display">{hud.nearbyInteractable.title}</span>
          </div>
        )}

        {hud.boss && hud.boss.active && (
          <div className="w-full max-w-[680px] px-2" data-testid="boss-hud">
            <div className="flex items-baseline justify-between mb-1">
              <div className="flex items-center gap-2.5">
                <span className="font-display text-sm md:text-base font-bold tracking-[0.14em] text-[#f5e7cf] text-stroke-dark">
                  {hud.boss.name}
                </span>
                {hud.boss.phase === 2 && (
                  <span className="font-display text-[11px] font-semibold tracking-[0.18em] text-[#ff6670] text-stroke-dark">
                    · PHASE II
                  </span>
                )}
              </div>
              <span className="font-mono-num text-xs text-[#dfc9a2] text-stroke-dark">
                {hud.boss.hp} / {hud.boss.maxHp}
              </span>
            </div>

            {/* Monumental Gilded Boss Health Frame */}
            <div className="relative h-4 bg-[#12090c] border-2 border-[#a8813e] shadow-[0_6px_22px_rgba(0,0,0,0.92)] overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-[#f0c878] transition-[width] duration-150"
                style={{ width: `${(hud.boss.hpTrail / Math.max(1, hud.boss.maxHp)) * 100}%` }}
              />
              <div
                className={`absolute inset-y-0 left-0 ${
                  hud.boss.phase === 2 ? 'bg-[#d92338]' : 'bg-[#a81b2c]'
                }`}
                style={{ width: `${(hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100}%` }}
              />
              {/* 50% Phase Threshold Notch */}
              <div className="absolute top-0 bottom-0 left-1/2 w-[2px] bg-[#0d080a]" />
            </div>

            {/* Boss Poise / Stagger Gauge */}
            <div className="mt-1 h-1.5 bg-[#120d10] border border-[#4a3a28] overflow-hidden">
              <div
                className="h-full bg-[#d4a546]"
                style={{ width: `${(hud.boss.poise / Math.max(1, hud.boss.maxPoise)) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
