import React from 'react';
import { HudSnapshot, RoomId } from '../game/types';
import { ROOMS } from '../game/worldData';

interface WorldMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onFastTravel: (roomId: RoomId) => void;
}

const ROOM_LIST: RoomId[] = ['courtyard', 'ossuary', 'cloister', 'bridge', 'vestibule', 'nave'];

export const WorldMapModal: React.FC<WorldMapModalProps> = ({ hud, onClose, onFastTravel }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060406]/82 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="world-map-title"
    >
      <div className="w-full max-w-[860px] bg-[#120d10] border border-[#8f6f39] shadow-[0_24px_64px_rgba(0,0,0,0.95)] p-6 text-[#ebe0cf]">
        <div className="flex items-center justify-between border-b border-[#3d2f24] pb-3">
          <div>
            <p className="font-display text-xs tracking-[0.22em] text-[#cfa048]">
              CARTOGRAPHY OF CVSTODIA
            </p>
            <h2
              id="world-map-title"
              className="font-display text-2xl font-semibold tracking-[0.1em] text-[#f5ebdb]"
            >
              Sunken Cathedral Interconnected Map
            </h2>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="px-4 py-2 bg-[#1c1418] hover:bg-[#2b1f24] border border-[#7d6035] font-display text-xs tracking-[0.14em] text-[#ebd8b5] cursor-pointer whitespace-nowrap"
          >
            CLOSE [TAB]
          </button>
        </div>

        {/* Interactive Architectural SVG Map */}
        <div className="mt-4 bg-[#0b080a] border border-[#342724] p-3">
          <svg viewBox="0 0 870 310" className="w-full h-auto" role="img" aria-label="Cathedral interconnected room map">
            {/* Subtle parchment/stone grid lines */}
            <defs>
              <pattern id="mapGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1e171b" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="870" height="310" fill="url(#mapGrid)" />

            {/* Interconnected Room Passage Lines */}
            {ROOM_LIST.map((rid) => {
              const room = ROOMS[rid];
              const cx1 = room.mapPos.x + room.mapPos.w / 2;
              const cy1 = room.mapPos.y + room.mapPos.h / 2;
              return room.mapConnections.map((conn) => {
                if (rid > conn.to) return null; // draw once per pair
                const target = ROOMS[conn.to];
                const cx2 = target.mapPos.x + target.mapPos.w / 2;
                const cy2 = target.mapPos.y + target.mapPos.h / 2;
                const isLocked =
                  conn.requiresFlag === 'cloisterShortcutOpen' && !hud.flags.cloisterShortcutOpen;
                return (
                  <g key={`${rid}_${conn.to}`}>
                    <line
                      x1={cx1}
                      y1={cy1}
                      x2={cx2}
                      y2={cy2}
                      stroke={isLocked ? '#8c2330' : '#b88f46'}
                      strokeWidth={isLocked ? 2 : 3}
                      strokeDasharray={isLocked ? '6 5' : undefined}
                    />
                    {isLocked && (
                      <text
                        x={(cx1 + cx2) / 2}
                        y={(cy1 + cy2) / 2 - 8}
                        fill="#e06570"
                        fontSize="10"
                        textAnchor="middle"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        PORTCULLIS LOCKED
                      </text>
                    )}
                  </g>
                );
              });
            })}

            {/* Room Chambers */}
            {ROOM_LIST.map((rid) => {
              const room = ROOMS[rid];
              const discovered = hud.flags.discoveredRooms.includes(rid);
              const isCurrent = hud.roomId === rid;
              const hasShrine = room.interactables.some((i) => i.kind === 'shrine');
              const hasGuilt = hud.guilt?.roomId === rid;
              const { x, y, w, h } = room.mapPos;

              return (
                <g key={rid}>
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    fill={
                      isCurrent
                        ? '#381620'
                        : discovered
                          ? room.isBossRoom
                            ? '#291217'
                            : '#1c171b'
                          : '#110e10'
                    }
                    stroke={
                      isCurrent
                        ? '#f2cc7e'
                        : room.isBossRoom
                          ? '#b82534'
                          : discovered
                            ? '#7d6238'
                            : '#382f33'
                    }
                    strokeWidth={isCurrent ? 2.5 : 1.5}
                  />
                  <text
                    x={x + w / 2}
                    y={y + h / 2 - 4}
                    fill={discovered || isCurrent ? '#f2e6d3' : '#695d57'}
                    fontSize="10.5"
                    fontWeight="600"
                    textAnchor="middle"
                    fontFamily="Cinzel, Georgia, serif"
                  >
                    {discovered || room.isBossRoom ? room.name.split(' of ')[0] : 'Uncharted'}
                  </text>
                  <text
                    x={x + w / 2}
                    y={y + h / 2 + 12}
                    fill={isCurrent ? '#f2cc7e' : '#9c8b78'}
                    fontSize="9"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {isCurrent
                      ? 'YOU ARE HERE'
                      : room.isBossRoom
                        ? hud.flags.bossDefeated
                          ? 'ABSOLVED'
                          : 'ARCHDEACON BOSS'
                        : hasShrine
                          ? 'PRIE-DIEU SHRINE'
                          : discovered
                            ? 'EXPLORED'
                            : '???'}
                  </text>
                  {hasGuilt && (
                    <circle cx={x + w - 12} cy={y + 12} r="5" fill="#f2cc7e" stroke="#090608" strokeWidth="1.5" />
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Footer Legend & Activated Shrine Fast-Travel */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#bfa98c]">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              Rooms Explored: <strong className="font-mono-num text-[#f2e6d3]">{hud.flags.discoveredRooms.length}/6</strong>
            </span>
            <span>·</span>
            <span>
              Shortcut Gate:{' '}
              <strong className={hud.flags.cloisterShortcutOpen ? 'text-[#e8c468]' : 'text-[#d95965]'}>
                {hud.flags.cloisterShortcutOpen ? 'Open' : 'Sealed from Cloister'}
              </strong>
            </span>
            <span>·</span>
            <span>
              Relics: <strong className="font-mono-num text-[#f2e6d3]">{hud.relics.length}/3</strong>
            </span>
          </div>

          {!hud.boss?.active && hud.flags.activatedShrines.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-[#a89680]">Shrine Travel:</span>
              {hud.flags.activatedShrines.map((sRoom) => (
                <button
                  key={sRoom}
                  type="button"
                  disabled={sRoom === hud.roomId}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onFastTravel(sRoom);
                  }}
                  className="px-3 py-1 bg-[#1e1519] hover:bg-[#2e1f26] disabled:opacity-45 border border-[#7d6035] font-display text-[11px] text-[#f0dab0] cursor-pointer disabled:cursor-default whitespace-nowrap"
                >
                  {ROOMS[sRoom].name.split(' of ')[0]}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
