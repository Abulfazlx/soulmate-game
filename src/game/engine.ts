import { GothicAudioEngine } from './audio';
import {
  buildHudSnapshot,
  createInitialSimulation,
  fastTravelToRoom,
  respawnAtLastShrine,
  restAtShrine,
  stepSimulation,
  transitionToRoomImmediate,
  upgradeBlade,
  upgradeVitality,
} from './combat';
import { ParticlePool } from './particles';
import { computeCameraTarget, renderGameWorld } from './renderer';
import { CombatEvent, HudSnapshot, InputSnapshot, RoomId, SimulationState } from './types';
import { TILE_SIZE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './worldData';

export class AshPenanceEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sim: SimulationState;
  private particles = new ParticlePool();
  private audio = new GothicAudioEngine();
  private onHudUpdate: (hud: HudSnapshot) => void;

  private rafId = 0;
  private lastTime = 0;
  private camX = 20;
  private camY = 40;
  private hudEmitAccum = 0;
  private lastHudSignature = '';
  private hasShownInitialGuide = false;

  // Unified Input Hub (held + single-frame justPressed edges)
  private heldKeys = new Set<string>();
  private justPressedKeys = new Set<string>();
  private justReleasedKeys = new Set<string>();

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    options: { autostart?: boolean; skipGuide?: boolean } = {}
  ) {
    this.canvas = canvas;
    this.canvas.width = VIRTUAL_WIDTH;
    this.canvas.height = VIRTUAL_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.onHudUpdate = onHudUpdate;

    this.sim = createInitialSimulation(Boolean(options.autostart));
    if (options.autostart) {
      this.hasShownInitialGuide = Boolean(options.skipGuide);
      if (!options.skipGuide) {
        this.sim.activeModal = { kind: 'guide' };
        this.hasShownInitialGuide = true;
      }
    }

    this.syncBodyState();
    this.bindEvents();
    this.emitHud(true);

    // Expose non-visual test/inspection handle for verification scripts
    (window as unknown as Record<string, unknown>).__ashGame = {
      getState: () => ({
        phase: this.sim.phase,
        roomId: this.sim.currentRoomId,
        modal: this.sim.activeModal.kind,
        hp: this.sim.player.hp,
        maxHp: this.sim.player.maxHp,
        tears: this.sim.player.tears,
        x: Math.round(this.sim.player.x),
        y: Math.round(this.sim.player.y),
        action: this.sim.player.action,
        bossActive: this.sim.bossActive,
        enemiesAlive: this.sim.enemies.filter((e) => e.state !== 'dead').length,
      }),
      warpToBoss: () => {
        if (this.sim.phase === 'title') this.startNewRun(true);
        this.sim.activeModal = { kind: 'none' };
        transitionToRoomImmediate(this.sim, 'nave', 160, 23 * TILE_SIZE, 1);
        this.emitHud(true);
      },
      warpToRoom: (roomId: RoomId) => {
        if (this.sim.phase === 'title') this.startNewRun(true);
        this.sim.activeModal = { kind: 'none' };
        transitionToRoomImmediate(this.sim, roomId, 140, 23 * TILE_SIZE, 1);
        this.emitHud(true);
      },
    };
  }

  start(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(rawDt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.unbindEvents();
    this.audio.pauseDrone();
  }

  // ---- Public Game Actions Wired to React Controls ----
  startNewRun(skipGuide = false): void {
    this.audio.unlock();
    this.clearInputs();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.sim = createInitialSimulation(true);
    this.particles.clear();
    if (!skipGuide) {
      this.sim.activeModal = { kind: 'guide' };
      this.hasShownInitialGuide = true;
    } else {
      this.hasShownInitialGuide = true;
    }
    this.audio.resumeDrone();
    this.syncBodyState();
    this.emitHud(true);
  }

  beginFromTitle(): void {
    this.audio.unlock();
    this.clearInputs();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.sim.phase = 'playing';
    this.sim.player.action = 'idle';
    this.sim.roomBannerTimer = 3.0;
    if (!this.hasShownInitialGuide) {
      this.sim.activeModal = { kind: 'guide' };
      this.hasShownInitialGuide = true;
    }
    this.audio.resumeDrone();
    this.syncBodyState();
    this.emitHud(true);
  }

  dismissModal(): void {
    this.clearInputs();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.sim.activeModal = { kind: 'none' };
    this.emitHud(true);
  }

  openGuideModal(): void {
    if (this.sim.phase !== 'playing') return;
    this.clearInputs();
    this.sim.activeModal =
      this.sim.activeModal.kind === 'guide' ? { kind: 'none' } : { kind: 'guide' };
    this.emitHud(true);
  }

  toggleMapModal(): void {
    if (this.sim.phase !== 'playing') return;
    this.clearInputs();
    this.sim.activeModal =
      this.sim.activeModal.kind === 'map' ? { kind: 'none' } : { kind: 'map' };
    this.emitHud(true);
  }

  togglePause(): void {
    if (this.sim.phase === 'playing') {
      if (this.sim.activeModal.kind !== 'none') {
        this.dismissModal();
        return;
      }
      this.clearInputs();
      this.sim.phase = 'paused';
      this.audio.pauseDrone();
      this.syncBodyState();
      this.emitHud(true);
    } else if (this.sim.phase === 'paused') {
      this.clearInputs();
      this.sim.phase = 'playing';
      this.audio.resumeDrone();
      this.syncBodyState();
      this.emitHud(true);
    }
  }

  returnToTitle(): void {
    this.clearInputs();
    this.sim = createInitialSimulation(false);
    this.hasShownInitialGuide = false;
    this.particles.clear();
    this.audio.pauseDrone();
    this.syncBodyState();
    this.emitHud(true);
  }

  riseAtShrine(): void {
    this.audio.unlock();
    this.clearInputs();
    respawnAtLastShrine(this.sim);
    this.audio.resumeDrone();
    this.syncBodyState();
    this.emitHud(true);
  }

  handleShrineRest(): void {
    restAtShrine(this.sim, this.sim.currentRoomId);
    this.emitHud(true);
  }

  handleUpgradeBlade(): void {
    upgradeBlade(this.sim);
    this.emitHud(true);
  }

  handleUpgradeVitality(): void {
    upgradeVitality(this.sim);
    this.emitHud(true);
  }

  handleFastTravel(roomId: RoomId): void {
    fastTravelToRoom(this.sim, roomId);
    this.emitHud(true);
  }

  toggleMute(): void {
    this.audio.toggleMute();
    this.emitHud(true);
  }

  // ---- Input Handling ----
  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    // Prevent scrolling on game keys
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }

    // Title screen Enter / Space handshake
    if (this.sim.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.beginFromTitle();
      }
      return;
    }

    // Combat Guide / Lore / Relic quick dismiss with Space, Enter, or Escape
    if (this.sim.phase === 'playing' && this.sim.activeModal.kind !== 'none') {
      if (
        code === 'Escape' ||
        (this.sim.activeModal.kind === 'map' && code === 'Tab') ||
        (this.sim.activeModal.kind === 'guide' && (code === 'Space' || code === 'Enter' || code === 'KeyH')) ||
        ((this.sim.activeModal.kind === 'lore' || this.sim.activeModal.kind === 'relic') && (code === 'Space' || code === 'Enter' || code === 'KeyE'))
      ) {
        this.dismissModal();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (!e.repeat) this.togglePause();
      return;
    }
    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }
    if (code === 'Tab' && !e.repeat && this.sim.phase === 'playing') {
      this.toggleMapModal();
      return;
    }
    if (code === 'KeyH' && !e.repeat && this.sim.phase === 'playing') {
      this.openGuideModal();
      return;
    }

    if (!this.heldKeys.has(code)) {
      this.justPressedKeys.add(code);
    }
    this.heldKeys.add(code);
    this.audio.unlock();
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
    this.justReleasedKeys.add(e.code);
  };

  private handleBlur = (): void => {
    this.clearInputs();
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private clearInputs(): void {
    this.heldKeys.clear();
    this.justPressedKeys.clear();
    this.justReleasedKeys.clear();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
  }

  private consumeInputSnapshot(): InputSnapshot {
    const snap: InputSnapshot = {
      left: this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft'),
      right: this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight'),
      up: this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp'),
      down: this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown'),
      jumpHeld: this.heldKeys.has('Space') || this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp'),
      jumpJustPressed: this.justPressedKeys.has('Space'),
      jumpJustReleased: this.justReleasedKeys.has('Space'),
      attackJustPressed: this.justPressedKeys.has('KeyJ') || this.justPressedKeys.has('KeyZ'),
      heavyJustPressed: this.justPressedKeys.has('KeyL') || this.justPressedKeys.has('KeyX'),
      parryJustPressed: this.justPressedKeys.has('KeyK') || this.justPressedKeys.has('KeyC'),
      dashJustPressed:
        this.justPressedKeys.has('ShiftLeft') ||
        this.justPressedKeys.has('ShiftRight') ||
        this.justPressedKeys.has('KeyV'),
      prayerJustPressed: this.justPressedKeys.has('KeyF') || this.justPressedKeys.has('KeyU'),
      healJustPressed: this.justPressedKeys.has('KeyQ'),
      interactJustPressed: this.justPressedKeys.has('KeyE'),
    };
    this.justPressedKeys.clear();
    this.justReleasedKeys.clear();
    return snap;
  }

  private handleCombatEvents(events: CombatEvent[]): void {
    for (const ev of events) {
      this.audio.playEvent(ev);

      if (ev.type === 'hit_light') {
        this.particles.burstBlood(ev.x, ev.y, ev.dir ?? 1, 16, false);
        this.particles.burstSparks(ev.x, ev.y, -(ev.dir ?? 1), 8, false);
      } else if (ev.type === 'hit_heavy') {
        this.particles.burstBlood(ev.x, ev.y, ev.dir ?? 1, 26, true);
        this.particles.burstSparks(ev.x, ev.y, -(ev.dir ?? 1), 16, true);
      } else if (ev.type === 'riposte') {
        this.particles.burstBlood(ev.x, ev.y, ev.dir ?? 1, 36, true);
        this.particles.burstSparks(ev.x, ev.y, 0, 26, true);
      } else if (ev.type === 'shield_block') {
        this.particles.burstSparks(ev.x, ev.y, ev.dir ?? 1, 18, true);
      } else if (ev.type === 'parry_success') {
        this.particles.burstSparks(ev.x, ev.y, 0, 28, true);
      } else if (ev.type === 'dash' || ev.type === 'jump' || ev.type === 'land') {
        this.particles.burstDust(ev.x, ev.y, ev.type === 'dash' ? 10 : 6);
      } else if (ev.type === 'plunge_slam' || ev.type === 'boss_slam') {
        this.particles.burstStone(ev.x, ev.y, 20);
        this.particles.burstDust(ev.x, ev.y, 14, 1.8);
      } else if (ev.type === 'prayer' || ev.type === 'heal') {
        this.particles.burstCrimsonMist(ev.x, ev.y, 24);
      } else if (ev.type === 'player_hurt') {
        this.particles.burstBlood(ev.x, ev.y, ev.dir ?? 1, 20, true);
      } else if (ev.type === 'enemy_die') {
        this.particles.burstBlood(ev.x, ev.y, ev.dir ?? 1, 28, true);
        this.particles.burstDust(ev.x, ev.y, 12, 1.3);
      } else if (ev.type === 'boss_phase2' || ev.type === 'boss_die') {
        this.particles.burstSparks(ev.x, ev.y, 0, 42, true);
        this.particles.burstCrimsonMist(ev.x, ev.y, 32);
      } else if (ev.type === 'shrine' || ev.type === 'relic') {
        this.particles.burstSparks(ev.x, ev.y, 0, 22, true);
      }
    }
  }

  private syncBodyState(): void {
    const mapped = this.sim.phase === 'victory' ? 'gameover' : this.sim.phase;
    document.body.dataset.state = mapped;
  }

  private update(dt: number): void {
    const prevPhase = this.sim.phase;
    const input = this.consumeInputSnapshot();
    const events = stepSimulation(this.sim, input, dt);

    this.handleCombatEvents(events);

    // Camera smooth tracking
    const nextCam = computeCameraTarget(this.sim, this.camX, this.camY, dt);
    this.camX = nextCam.camX;
    this.camY = nextCam.camY;

    // Ambient ash & embers (ticks on title + playing)
    if (this.sim.phase === 'title' || (this.sim.phase === 'playing' && this.sim.activeModal.kind === 'none')) {
      const boss = this.sim.enemies.find((e) => e.isBoss && e.state !== 'dead');
      this.particles.spawnAmbientAsh(this.camX, this.camY, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, Boolean(boss && boss.bossPhase === 2));
      this.particles.update(dt);
    }

    if (prevPhase !== this.sim.phase) {
      this.syncBodyState();
      this.emitHud(true);
      return;
    }

    // Throttle React HUD updates (emit at most ~15Hz or immediately on discrete changes)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.065) {
      this.hudEmitAccum = 0;
      this.emitHud(false);
    }
  }

  private emitHud(force: boolean): void {
    const snap = buildHudSnapshot(this.sim, this.audio.muted);
    const sig = `${snap.phase}|${snap.roomId}|${snap.hp}|${snap.hpTrail}|${snap.stamina}|${snap.fervour}|${snap.flasks}|${snap.tears}|${snap.riposteReady}|${snap.comboCount}|${snap.nearbyInteractable?.title ?? ''}|${snap.boss?.hp ?? -1}|${snap.boss?.active ?? false}|${snap.activeModal.kind}|${snap.bannerAlert?.title ?? ''}|${snap.roomBannerTimer > 0}|${snap.muted}`;
    if (force || sig !== this.lastHudSignature) {
      this.lastHudSignature = sig;
      this.onHudUpdate(snap);
    }
  }

  private render(): void {
    const shakeMag = this.sim.trauma * this.sim.trauma * 8.5;
    const shakeX = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    renderGameWorld(this.ctx, this.sim, this.particles, this.camX, this.camY, shakeX, shakeY);
  }
}
