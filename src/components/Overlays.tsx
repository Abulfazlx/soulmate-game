import React from 'react';
import { getUpgradeCost } from '../game/combat';
import { HudSnapshot, RoomId } from '../game/types';
import { ROOMS } from '../game/worldData';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

interface OverlaysProps {
  hud: HudSnapshot;
  onDismissModal: () => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onRiseAtShrine: () => void;
  onShrineRest: () => void;
  onUpgradeBlade: () => void;
  onUpgradeVitality: () => void;
  onFastTravel: (roomId: RoomId) => void;
}

export const Overlays: React.FC<OverlaysProps> = ({
  hud,
  onDismissModal,
  onResume,
  onRestart,
  onReturnTitle,
  onRiseAtShrine,
  onShrineRest,
  onUpgradeBlade,
  onUpgradeVitality,
  onFastTravel,
}) => {
  // 1. LORE TABLET OR RELIC DISCOVERY PLAQUE
  if (hud.phase === 'playing' && (hud.activeModal.kind === 'lore' || hud.activeModal.kind === 'relic')) {
    const isRelic = hud.activeModal.kind === 'relic';
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#060406]/80 p-4 pointer-events-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lore-modal-title"
      >
        <div className="w-full max-w-[560px] bg-[#120d10] border border-[#8f6f39] shadow-[0_24px_60px_rgba(0,0,0,0.95)] p-7 text-center">
          <p className="font-display text-xs tracking-[0.24em] text-[#cfa048]">
            {isRelic ? 'RELIC OBTAINED' : 'INSCRIPTION'}
          </p>
          <h2
            id="lore-modal-title"
            className="mt-1.5 font-display text-2xl font-semibold tracking-[0.08em] text-[#f5ebdb]"
          >
            {hud.activeModal.title}
          </h2>
          {hud.activeModal.subtitle && (
            <p
              className={`mt-1 text-sm font-medium ${
                isRelic ? 'text-[#f27c88]' : 'text-[#b5a18a] italic'
              }`}
            >
              {hud.activeModal.subtitle}
            </p>
          )}
          <div className="my-5 h-[1px] bg-[#3d2f24]" />
          <p className="text-[15px] leading-relaxed italic text-[#dfd2be]">
            {hud.activeModal.body}
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onDismissModal();
            }}
            className="mt-6 px-7 py-2.5 bg-[#8f1826] hover:bg-[#a81e2f] border border-[#d4a550] font-display text-xs font-semibold tracking-[0.18em] text-[#f7eedd] cursor-pointer whitespace-nowrap"
          >
            CONTINUE
          </button>
        </div>
      </div>
    );
  }

  // 2. PRIE-DIEU SHRINE / BLOOD TEMPERING ALTAR MODAL
  if (hud.phase === 'playing' && hud.activeModal.kind === 'shrine') {
    const bladeCost = getUpgradeCost(hud.bladeLevel);
    const vitCost = getUpgradeCost(hud.vitalityLevel);
    const canBlade = hud.tears >= bladeCost && hud.bladeLevel < 6;
    const canVit = hud.tears >= vitCost && hud.vitalityLevel < 6;

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#060406]/82 p-4 pointer-events-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shrine-modal-title"
      >
        <div className="w-full max-w-[600px] bg-[#120d10] border border-[#8f6f39] shadow-[0_24px_64px_rgba(0,0,0,0.95)] p-6 md:p-7">
          <div className="flex items-start justify-between gap-4 border-b border-[#3d2f24] pb-4">
            <div>
              <p className="font-display text-xs tracking-[0.22em] text-[#cfa048]">SANCTUARY</p>
              <h2
                id="shrine-modal-title"
                className="mt-1 font-display text-2xl font-semibold tracking-[0.08em] text-[#f5ebdb]"
              >
                {hud.activeModal.title}
              </h2>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-display tracking-[0.14em] text-[#b5a18a]">TEARS HELD</div>
              <div className="font-mono-num text-xl font-semibold text-[#f2d388]">{hud.tears}</div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3">
            {/* Rest & Refill */}
            <div className="flex items-center justify-between gap-4 bg-[#1a1317] border border-[#34282b] p-4">
              <div>
                <div className="font-display text-sm font-semibold text-[#f4e8d6]">
                  Kneel &amp; Restore Penance
                </div>
                <div className="text-xs text-[#bfa98c] mt-0.5">
                  Refills Vitality and all Bile Flasks. Respawns non-boss foes.
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onShrineRest();
                }}
                className="px-4 py-2 bg-[#2a1c21] hover:bg-[#3d262e] border border-[#8f6f39] font-display text-xs tracking-[0.12em] text-[#f5e7cf] cursor-pointer whitespace-nowrap shrink-0"
              >
                REST
              </button>
            </div>

            {/* Temper Blade */}
            <div className="flex items-center justify-between gap-4 bg-[#1a1317] border border-[#34282b] p-4">
              <div>
                <div className="font-display text-sm font-semibold text-[#f4e8d6]">
                  Temper Mea Culpa · Lv.{hud.bladeLevel} → {hud.bladeLevel < 6 ? hud.bladeLevel + 1 : 'MAX'}
                </div>
                <div className="text-xs text-[#bfa98c] mt-0.5">
                  +24% Sword, Riposte &amp; Blood Prayer damage.
                </div>
              </div>
              <button
                type="button"
                disabled={!canBlade}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpgradeBlade();
                }}
                className="px-4 py-2 bg-[#8f1826] hover:bg-[#a81e2f] disabled:bg-[#241b1e] disabled:text-[#786a66] border border-[#d4a550] disabled:border-[#3d3230] font-mono-num text-xs font-semibold text-[#f7eedd] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                {hud.bladeLevel >= 6 ? 'MAXED' : `${bladeCost} TEARS`}
              </button>
            </div>

            {/* Fortify Vitality */}
            <div className="flex items-center justify-between gap-4 bg-[#1a1317] border border-[#34282b] p-4">
              <div>
                <div className="font-display text-sm font-semibold text-[#f4e8d6]">
                  Fortify Sacred Vitality · Lv.{hud.vitalityLevel} → {hud.vitalityLevel < 6 ? hud.vitalityLevel + 1 : 'MAX'}
                </div>
                <div className="text-xs text-[#bfa98c] mt-0.5">
                  +25 Maximum Vitality and full health restoration.
                </div>
              </div>
              <button
                type="button"
                disabled={!canVit}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpgradeVitality();
                }}
                className="px-4 py-2 bg-[#8f1826] hover:bg-[#a81e2f] disabled:bg-[#241b1e] disabled:text-[#786a66] border border-[#d4a550] disabled:border-[#3d3230] font-mono-num text-xs font-semibold text-[#f7eedd] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                {hud.vitalityLevel >= 6 ? 'MAXED' : `${vitCost} TEARS`}
              </button>
            </div>

            {/* Activated Shrine Fast Travel */}
            {hud.flags.activatedShrines.length > 1 && (
              <div className="bg-[#1a1317] border border-[#34282b] p-4 flex items-center justify-between gap-3">
                <div className="font-display text-xs tracking-[0.12em] text-[#d6be96]">
                  FAST TRAVEL BETWEEN SHRINES
                </div>
                <div className="flex items-center gap-2">
                  {hud.flags.activatedShrines.map((sRoom) => (
                    <button
                      key={sRoom}
                      type="button"
                      disabled={sRoom === hud.roomId}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onFastTravel(sRoom);
                      }}
                      className="px-3 py-1.5 bg-[#120d10] hover:bg-[#291e23] disabled:opacity-45 border border-[#7d6035] font-display text-xs text-[#f0dab0] cursor-pointer disabled:cursor-default whitespace-nowrap"
                    >
                      {ROOMS[sRoom].name.split(' of ')[0]}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onDismissModal();
              }}
              className="px-6 py-2.5 bg-[#1c1418] hover:bg-[#2b1f24] border border-[#7d6035] font-display text-xs tracking-[0.16em] text-[#f2e4cc] cursor-pointer whitespace-nowrap"
            >
              RISE FROM SHRINE
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. PAUSE MODAL
  if (hud.phase === 'paused') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#060406]/82 p-4 pointer-events-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-modal-title"
      >
        <div className="w-full max-w-[420px] bg-[#120d10] border border-[#8f6f39] shadow-[0_24px_64px_rgba(0,0,0,0.95)] p-7 text-center">
          <p className="font-display text-xs tracking-[0.24em] text-[#cfa048]">VIGIL SUSPENDED</p>
          <h2
            id="pause-modal-title"
            className="mt-1 font-display text-3xl font-semibold tracking-[0.14em] text-[#f5ebdb]"
          >
            PAUSED
          </h2>

          <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#342724] py-3.5 text-center">
            <div>
              <div className="text-[10px] font-display tracking-[0.14em] text-[#a3917c]">KILLS</div>
              <div className="font-mono-num text-lg font-semibold text-[#f2e6d3]">{hud.flags.kills}</div>
            </div>
            <div>
              <div className="text-[10px] font-display tracking-[0.14em] text-[#a3917c]">PARRIES</div>
              <div className="font-mono-num text-lg font-semibold text-[#f2cc7e]">{hud.flags.parries}</div>
            </div>
            <div>
              <div className="text-[10px] font-display tracking-[0.14em] text-[#a3917c]">TIME</div>
              <div className="font-mono-num text-lg font-semibold text-[#f2e6d3]">{formatTime(hud.flags.runTime)}</div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onResume();
              }}
              className="w-full py-3 bg-[#8f1826] hover:bg-[#a81e2f] border border-[#d4a550] font-display text-sm font-semibold tracking-[0.18em] text-[#f7eedd] cursor-pointer"
            >
              RESUME
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-full py-2.5 bg-[#1c1418] hover:bg-[#2b1f24] border border-[#695232] font-display text-xs font-semibold tracking-[0.16em] text-[#e6d5bc] cursor-pointer"
            >
              RESTART RUN
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onReturnTitle();
              }}
              className="w-full py-2.5 bg-transparent hover:bg-[#1c1418] border border-[#3d2f24] font-display text-xs tracking-[0.16em] text-[#b8a58f] cursor-pointer"
            >
              RETURN TO TITLE
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. GAME OVER (DEFEAT) MODAL — Progress-Toward-Goal Metrics + Rise at Shrine / Try Again
  if (hud.phase === 'gameover') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#080305]/86 p-4 pointer-events-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-modal-title"
      >
        <div className="w-full max-w-[490px] bg-[#130a0d] border border-[#9e2734] shadow-[0_24px_64px_rgba(0,0,0,0.96)] p-8 text-center">
          <p className="font-display text-xs tracking-[0.26em] text-[#d45764]">
            EXEMPLARIS EXCOMUNICATIONIS
          </p>
          <h2
            id="gameover-modal-title"
            className="mt-2 font-display text-3xl font-bold tracking-[0.14em] text-[#f2d5d8]"
          >
            YOU HAVE FALLEN
          </h2>
          <p className="mt-2 text-sm italic text-[#bfa6a9]">
            {hud.guilt
              ? `${hud.guilt.tears} Tears of Atonement linger as a Guilt Effigy in ${ROOMS[hud.guilt.roomId].name}.`
              : `Fell in ${hud.roomName}. Rise at the last Prie-Dieu Shrine to continue your penance.`}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 border-y border-[#3d1d24] py-4">
            <div>
              <div className="text-[10px] font-display tracking-[0.14em] text-[#b59499]">ROOMS</div>
              <div className="font-mono-num text-xl font-semibold text-[#f5e7e8]">
                {hud.flags.discoveredRooms.length}/6
              </div>
            </div>
            <div>
              <div className="text-[10px] font-display tracking-[0.14em] text-[#b59499]">FOES FELLED</div>
              <div className="font-mono-num text-xl font-semibold text-[#f5e7e8]">{hud.flags.kills}</div>
            </div>
            <div>
              <div className="text-[10px] font-display tracking-[0.14em] text-[#b59499]">PARRIES</div>
              <div className="font-mono-num text-xl font-semibold text-[#f2cc7e]">{hud.flags.parries}</div>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onRiseAtShrine();
              }}
              className="w-full sm:w-auto px-7 py-3 bg-[#8f1826] hover:bg-[#ad1f30] border border-[#d4a550] font-display text-xs font-semibold tracking-[0.16em] text-[#f7eedd] cursor-pointer whitespace-nowrap"
            >
              RISE AT SHRINE
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-full sm:w-auto px-6 py-3 bg-[#1c1216] hover:bg-[#2b1a20] border border-[#69484d] font-display text-xs tracking-[0.16em] text-[#dfc9cc] cursor-pointer whitespace-nowrap"
            >
              NEW PENANCE
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. VICTORY MODAL — Mastery Metrics + Play Again
  if (hud.phase === 'victory') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#080605]/86 p-4 pointer-events-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="victory-modal-title"
      >
        <div className="w-full max-w-[520px] bg-[#140f0c] border border-[#d4a550] shadow-[0_24px_64px_rgba(0,0,0,0.96)] p-8 text-center">
          <p className="font-display text-xs tracking-[0.26em] text-[#e8be68]">
            MALAKOR, THE WEEPING ARCHDEACON VANQUISHED
          </p>
          <h2
            id="victory-modal-title"
            className="mt-2 font-display text-3xl font-bold tracking-[0.14em] text-[#faefd8]"
          >
            PENANCE ABSOLVED
          </h2>
          <p className="mt-2 text-sm italic text-[#ccbba0]">
            The gilded mask shatters into silent ash, and the sunken bells finally fall still.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 border-y border-[#4a3924] py-4">
            <div>
              <div className="text-[10px] font-display tracking-[0.14em] text-[#bfa986]">CLEAR TIME</div>
              <div className="font-mono-num text-xl font-semibold text-[#faefd8]">
                {formatTime(hud.flags.runTime)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-display tracking-[0.14em] text-[#bfa986]">PARRIES</div>
              <div className="font-mono-num text-xl font-semibold text-[#f2cc7e]">{hud.flags.parries}</div>
            </div>
            <div>
              <div className="text-[10px] font-display tracking-[0.14em] text-[#bfa986]">DAMAGE TAKEN</div>
              <div className="font-mono-num text-xl font-semibold text-[#f28a94]">{hud.flags.damageTaken}</div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="px-8 py-3 bg-[#8f1826] hover:bg-[#ad1f30] border border-[#d4a550] font-display text-xs font-semibold tracking-[0.18em] text-[#f7eedd] cursor-pointer whitespace-nowrap"
            >
              PLAY AGAIN
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onReturnTitle();
              }}
              className="px-6 py-3 bg-[#1c1612] hover:bg-[#2b221b] border border-[#695232] font-display text-xs tracking-[0.16em] text-[#e6d5bc] cursor-pointer whitespace-nowrap"
            >
              TITLE
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
