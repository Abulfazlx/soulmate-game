import { useEffect, useRef, useState } from 'react';
import { CombatGuideModal } from './components/CombatGuideModal';
import { GameHud } from './components/GameHud';
import { Overlays } from './components/Overlays';
import { TitleOverlay } from './components/TitleOverlay';
import { WorldMapModal } from './components/WorldMapModal';
import { AshPenanceEngine } from './game/engine';
import { HudSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<AshPenanceEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const skipGuide = params.get('skipguide') === '1';

    const engine = new AshPenanceEngine(canvas, (nextHud) => setHud(nextHud), {
      autostart,
      skipGuide,
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  return (
    <main className="relative w-screen h-screen bg-[#070507] overflow-hidden flex items-center justify-center">
      {/* Isolated Full-Viewport Pixel-Art Canvas */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="pixel-canvas w-full h-full object-cover block bg-[#090708]"
      />

      {/* Title Screen Overlay */}
      {hud && hud.phase === 'title' && (
        <TitleOverlay onStart={() => engineRef.current?.beginFromTitle()} />
      )}

      {/* Active Gameplay HUD */}
      {hud && hud.phase !== 'title' && (
        <GameHud
          hud={hud}
          onOpenGuide={() => engineRef.current?.openGuideModal()}
          onToggleMap={() => engineRef.current?.toggleMapModal()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onTogglePause={() => engineRef.current?.togglePause()}
        />
      )}

      {/* Combat Guide Note Modal (Opens automatically on run start & via [H]) */}
      {hud && hud.phase === 'playing' && hud.activeModal.kind === 'guide' && (
        <CombatGuideModal onClose={() => engineRef.current?.dismissModal()} />
      )}

      {/* Interconnected World Map Modal ([Tab]) */}
      {hud && hud.phase === 'playing' && hud.activeModal.kind === 'map' && (
        <WorldMapModal
          hud={hud}
          onClose={() => engineRef.current?.dismissModal()}
          onFastTravel={(roomId) => engineRef.current?.handleFastTravel(roomId)}
        />
      )}

      {/* Pause / Shrine / Lore / Relic / Game Over / Victory Modals */}
      {hud && (
        <Overlays
          hud={hud}
          onDismissModal={() => engineRef.current?.dismissModal()}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.startNewRun(true)}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
          onRiseAtShrine={() => engineRef.current?.riseAtShrine()}
          onShrineRest={() => engineRef.current?.handleShrineRest()}
          onUpgradeBlade={() => engineRef.current?.handleUpgradeBlade()}
          onUpgradeVitality={() => engineRef.current?.handleUpgradeVitality()}
          onFastTravel={(roomId) => engineRef.current?.handleFastTravel(roomId)}
        />
      )}
    </main>
  );
}
