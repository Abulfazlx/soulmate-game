import {
  BossPattern,
  CapeNode,
  CombatEvent,
  EnemyEntity,
  EnemyKind,
  EnemySpawnDef,
  HudSnapshot,
  InputSnapshot,
  InteractableDef,
  PlayerState,
  Projectile,
  Rect,
  RoomDef,
  RoomId,
  SimulationState,
  TileKind,
} from './types';
import { getRoomPixelSize, ROOMS, TILE_SIZE } from './worldData';

const GRAVITY = 960;
const MAX_FALL_SPEED = 470;
const PLAYER_RUN_SPEED = 148;
const PLAYER_JUMP_SPEED = -345;
const PLAYER_DASH_SPEED = 335;
const PLUNGE_SPEED = 460;

export function createInitialCape(x: number, y: number): CapeNode[] {
  const nodes: CapeNode[] = [];
  for (let i = 0; i < 6; i++) {
    nodes.push({ x: x - i * 3, y: y - 28 + i * 4 });
  }
  return nodes;
}

export function createInitialPlayer(x = 150, y = 23 * TILE_SIZE): PlayerState {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    w: 18,
    h: 42,
    facing: 1,
    grounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    attackBufferTimer: 0,
    dashBufferTimer: 0,
    parryBufferTimer: 0,
    hp: 120,
    maxHp: 120,
    hpTrail: 120,
    stamina: 100,
    maxStamina: 100,
    staminaRegenDelay: 0,
    fervour: 45,
    maxFervour: 100,
    flasks: 3,
    maxFlasks: 3,
    tears: 0,
    bladeLevel: 1,
    vitalityLevel: 1,
    action: 'kneel',
    actionTimer: 0,
    actionDuration: 0,
    comboStep: 0,
    comboWindowTimer: 0,
    attackHitIds: [],
    dashCooldown: 0,
    parryCooldown: 0,
    invulnTimer: 0,
    hitFlashTimer: 0,
    riposteTargetId: null,
    riposteWindowTimer: 0,
    walkCycle: 0,
    squashX: 1,
    squashY: 1,
    cape: createInitialCape(x, y),
    deadTimer: 0,
  };
}

export function createEnemyFromSpawn(def: EnemySpawnDef): EnemyEntity {
  const configs: Record<
    EnemyKind,
    {
      name: string;
      w: number;
      h: number;
      hp: number;
      poise: number;
      tears: number;
      shielded: boolean;
      kbResist: number;
      isBoss: boolean;
    }
  > = {
    flagellant: {
      name: 'Flagellant Acolyte',
      w: 22,
      h: 42,
      hp: 85,
      poise: 45,
      tears: 45,
      shielded: false,
      kbResist: 0.25,
      isBoss: false,
    },
    inquisitor: {
      name: 'Shielded Inquisitor',
      w: 28,
      h: 50,
      hp: 155,
      poise: 85,
      tears: 90,
      shielded: true,
      kbResist: 0.65,
      isBoss: false,
    },
    bell_wraith: {
      name: 'Choir Bell-Wraith',
      w: 24,
      h: 42,
      hp: 75,
      poise: 35,
      tears: 75,
      shielded: false,
      kbResist: 0.15,
      isBoss: false,
    },
    wheel_penitent: {
      name: 'Wheel-Bound Penitent',
      w: 32,
      h: 40,
      hp: 115,
      poise: 65,
      tears: 85,
      shielded: false,
      kbResist: 0.5,
      isBoss: false,
    },
    archdeacon: {
      name: 'Malakor, the Weeping Archdeacon',
      w: 46,
      h: 82,
      hp: 720,
      poise: 150,
      tears: 1000,
      shielded: false,
      kbResist: 0.85,
      isBoss: true,
    },
  };

  const c = configs[def.kind];
  return {
    id: def.id,
    kind: def.kind,
    name: c.name,
    x: def.x,
    y: def.y,
    vx: 0,
    vy: 0,
    w: c.w,
    h: c.h,
    facing: def.facing ?? -1,
    grounded: def.kind !== 'bell_wraith',
    hp: c.hp,
    maxHp: c.hp,
    hpTrail: c.hp,
    poise: c.poise,
    maxPoise: c.poise,
    tearsReward: c.tears,
    state: def.kind === 'archdeacon' ? 'idle' : 'patrol',
    stateTimer: 0,
    stateDuration: 0,
    attackCooldown: def.kind === 'archdeacon' ? 1.1 : 0.65,
    hitFlashTimer: 0,
    walkCycle: 0,
    patrolMinX: def.patrolMinX,
    patrolMaxX: def.patrolMaxX,
    homeY: def.y,
    shieldedFront: c.shielded,
    parryable: false,
    didDealDamage: false,
    isBoss: c.isBoss,
    bossPhase: 1,
    bossPattern: 'cleave',
    bossComboCount: 0,
    squashX: 1,
    squashY: 1,
    knockbackResist: c.kbResist,
    staggeredByParry: false,
    deathAlpha: 1,
  };
}

export function spawnRoomEnemies(roomId: RoomId, bossDefeated: boolean): EnemyEntity[] {
  const room = ROOMS[roomId];
  return room.enemies
    .filter((e) => !(e.kind === 'archdeacon' && bossDefeated))
    .map((e) => createEnemyFromSpawn(e));
}

export function createInitialSimulation(autostart = false): SimulationState {
  const player = createInitialPlayer(150, 23 * TILE_SIZE);
  player.action = autostart ? 'idle' : 'kneel';
  return {
    phase: autostart ? 'playing' : 'title',
    currentRoomId: 'courtyard',
    player,
    enemies: spawnRoomEnemies('courtyard', false),
    projectiles: [],
    pillars: [],
    slashArcs: [],
    shockwaves: [],
    afterimages: [],
    floatingTexts: [],
    flags: {
      cloisterShortcutOpen: false,
      bossDefeated: false,
      discoveredRooms: ['courtyard'],
      collectedRelics: [],
      activatedShrines: ['courtyard'],
      lastShrineRoom: 'courtyard',
      lastShrineX: 150,
      lastShrineY: 23 * TILE_SIZE,
      kills: 0,
      parries: 0,
      deaths: 0,
      damageTaken: 0,
      runTime: 0,
    },
    guilt: null,
    hitstopTimer: 0,
    slowMoTimer: 0,
    slowMoScale: 1,
    screenFlashTimer: 0,
    screenFlashColor: '#f6d38b',
    trauma: 0,
    bossActive: false,
    bossIntroTimer: 0,
    roomTransitionAlpha: 0,
    roomBannerTimer: autostart ? 2.8 : 0,
    bannerAlert: null,
    pendingRoomTransition: null,
    activeModal: { kind: 'none' },
    comboCount: 0,
    comboResetTimer: 0,
    time: 0,
    events: [],
  };
}

export function getBladeBaseDamage(player: PlayerState): number {
  return Math.round(24 * (1 + (player.bladeLevel - 1) * 0.24));
}

export function getUpgradeCost(level: number): number {
  return 80 + (level - 1) * 75;
}

export function hasRelic(sim: SimulationState, relicId: string): boolean {
  return sim.flags.collectedRelics.includes(relicId);
}

export function getTileAt(room: RoomDef, tx: number, ty: number, flags: SimulationState['flags']): TileKind {
  if (ty < 0 || ty >= room.heightTiles) return 1;
  if (tx < 0 || tx >= room.widthTiles) return 0;
  const tile = room.grid[ty][tx];
  if (tile === 4 && flags.cloisterShortcutOpen) return 0;
  return tile;
}

export function isSolidTile(tile: TileKind): boolean {
  return tile === 1 || tile === 4;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function getEntityRect(e: { x: number; y: number; w: number; h: number }): Rect {
  return {
    x: e.x - e.w / 2,
    y: e.y - e.h,
    w: e.w,
    h: e.h,
  };
}

function addFloatingText(
  sim: SimulationState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1
): void {
  sim.floatingTexts.push({
    x,
    y,
    vy: -34,
    text,
    color,
    scale,
    life: 0.85,
    maxLife: 0.85,
  });
}

function addShockwave(
  sim: SimulationState,
  x: number,
  y: number,
  maxRadius: number,
  color: string,
  lineWidth = 2.5,
  life = 0.34
): void {
  sim.shockwaves.push({
    x,
    y,
    radius: 4,
    maxRadius,
    life,
    maxLife: life,
    color,
    lineWidth,
  });
}

function pushEvent(sim: SimulationState, ev: CombatEvent): void {
  sim.events.push(ev);
}

export function findNearbyInteractable(sim: SimulationState): InteractableDef | null {
  const room = ROOMS[sim.currentRoomId];
  const p = sim.player;
  let best: InteractableDef | null = null;
  let bestDist = 44;

  for (const item of room.interactables) {
    if (item.kind === 'relic' && item.relicId && sim.flags.collectedRelics.includes(item.relicId)) {
      continue;
    }
    if (item.kind === 'lever' && item.targetFlag === 'cloisterShortcutOpen' && sim.flags.cloisterShortcutOpen) {
      continue;
    }
    if (sim.bossActive) continue;
    const dx = Math.abs(p.x - item.x);
    const dy = Math.abs(p.y - item.y);
    if (dx < bestDist && dy < 48) {
      bestDist = dx;
      best = item;
    }
  }
  return best;
}

export function restAtShrine(sim: SimulationState, roomId: RoomId): void {
  const room = ROOMS[roomId];
  const shrine = room.interactables.find((i) => i.kind === 'shrine');
  sim.player.hp = sim.player.maxHp;
  sim.player.hpTrail = sim.player.maxHp;
  sim.player.stamina = sim.player.maxStamina;
  sim.player.flasks = sim.player.maxFlasks;
  sim.player.fervour = Math.max(sim.player.fervour, 40);
  if (!sim.flags.activatedShrines.includes(roomId)) {
    sim.flags.activatedShrines.push(roomId);
  }
  sim.flags.lastShrineRoom = roomId;
  if (shrine) {
    sim.flags.lastShrineX = shrine.x;
    sim.flags.lastShrineY = shrine.y;
  }
  sim.enemies = spawnRoomEnemies(sim.currentRoomId, sim.flags.bossDefeated);
  sim.projectiles = [];
  sim.pillars = [];
  addShockwave(sim, sim.player.x, sim.player.y - 20, 62, '#e8b95b', 2.5, 0.55);
  addFloatingText(sim, sim.player.x, sim.player.y - 52, 'SANCTUARY RESTORED', '#f1d08a', 1.1);
  pushEvent(sim, { type: 'shrine', x: sim.player.x, y: sim.player.y - 20 });
}

export function upgradeBlade(sim: SimulationState): boolean {
  const cost = getUpgradeCost(sim.player.bladeLevel);
  if (sim.player.tears < cost || sim.player.bladeLevel >= 6) return false;
  sim.player.tears -= cost;
  sim.player.bladeLevel += 1;
  addShockwave(sim, sim.player.x, sim.player.y - 22, 54, '#e04850', 2.5, 0.45);
  addFloatingText(sim, sim.player.x, sim.player.y - 54, `BLADE +${sim.player.bladeLevel - 1}`, '#f79c78', 1.15);
  pushEvent(sim, { type: 'shrine', x: sim.player.x, y: sim.player.y - 20 });
  return true;
}

export function upgradeVitality(sim: SimulationState): boolean {
  const cost = getUpgradeCost(sim.player.vitalityLevel);
  if (sim.player.tears < cost || sim.player.vitalityLevel >= 6) return false;
  sim.player.tears -= cost;
  sim.player.vitalityLevel += 1;
  sim.player.maxHp += 25;
  sim.player.hp = sim.player.maxHp;
  sim.player.hpTrail = sim.player.maxHp;
  addShockwave(sim, sim.player.x, sim.player.y - 22, 54, '#d93848', 2.5, 0.45);
  addFloatingText(sim, sim.player.x, sim.player.y - 54, 'VITALITY FORTIFIED', '#f27983', 1.15);
  pushEvent(sim, { type: 'shrine', x: sim.player.x, y: sim.player.y - 20 });
  return true;
}

export function fastTravelToRoom(sim: SimulationState, targetRoom: RoomId): void {
  const room = ROOMS[targetRoom];
  const shrine = room.interactables.find((i) => i.kind === 'shrine');
  const spawnX = shrine ? shrine.x : 120;
  const spawnY = shrine ? shrine.y : 23 * TILE_SIZE;
  transitionToRoomImmediate(sim, targetRoom, spawnX, spawnY, 1);
  sim.activeModal = { kind: 'none' };
  restAtShrine(sim, targetRoom);
}

export function respawnAtLastShrine(sim: SimulationState): void {
  const { lastShrineRoom, lastShrineX, lastShrineY } = sim.flags;
  sim.phase = 'playing';
  sim.bossActive = false;
  sim.activeModal = { kind: 'none' };
  sim.player.hp = sim.player.maxHp;
  sim.player.hpTrail = sim.player.maxHp;
  sim.player.stamina = sim.player.maxStamina;
  sim.player.flasks = sim.player.maxFlasks;
  sim.player.fervour = Math.max(35, sim.player.fervour);
  sim.player.action = 'idle';
  sim.player.actionTimer = 0;
  sim.player.deadTimer = 0;
  sim.player.invulnTimer = 1.0;
  sim.player.vx = 0;
  sim.player.vy = 0;
  transitionToRoomImmediate(sim, lastShrineRoom, lastShrineX, lastShrineY, 1);
  addShockwave(sim, sim.player.x, sim.player.y - 20, 64, '#e6b85c', 2.5, 0.55);
}

export function transitionToRoomImmediate(
  sim: SimulationState,
  roomId: RoomId,
  spawnX: number,
  spawnY: number,
  facing: 1 | -1
): void {
  sim.currentRoomId = roomId;
  sim.player.x = spawnX;
  sim.player.y = spawnY;
  sim.player.vx = 0;
  sim.player.vy = 0;
  sim.player.facing = facing;
  sim.player.cape = createInitialCape(spawnX, spawnY);
  sim.player.riposteTargetId = null;
  sim.player.riposteWindowTimer = 0;
  sim.enemies = spawnRoomEnemies(roomId, sim.flags.bossDefeated);
  sim.projectiles = [];
  sim.pillars = [];
  sim.slashArcs = [];
  sim.shockwaves = [];
  sim.afterimages = [];
  sim.bossActive = false;
  sim.bossIntroTimer = 0;
  sim.roomBannerTimer = 2.8;
  if (!sim.flags.discoveredRooms.includes(roomId)) {
    sim.flags.discoveredRooms.push(roomId);
  }
}

export function triggerInteraction(sim: SimulationState): boolean {
  const item = findNearbyInteractable(sim);
  if (!item) return false;

  if (item.kind === 'shrine') {
    restAtShrine(sim, sim.currentRoomId);
    sim.activeModal = {
      kind: 'shrine',
      title: item.title,
      subtitle: item.subtitle,
    };
    return true;
  }

  if (item.kind === 'altar') {
    sim.activeModal = {
      kind: 'shrine',
      title: item.title,
      subtitle: item.subtitle,
    };
    return true;
  }

  if (item.kind === 'lore') {
    sim.activeModal = {
      kind: 'lore',
      title: item.title,
      subtitle: item.subtitle,
      body: item.loreText,
    };
    return true;
  }

  if (item.kind === 'lever' && item.targetFlag === 'cloisterShortcutOpen') {
    sim.flags.cloisterShortcutOpen = true;
    sim.trauma = Math.min(1, sim.trauma + 0.55);
    addShockwave(sim, item.x, item.y - 16, 70, '#e6b85c', 3, 0.5);
    sim.bannerAlert = {
      title: 'PORTCULLIS RAISED',
      subtitle: 'Shortcut to the Courtyard of Silent Ash is now open',
      color: '#e6b85c',
      timer: 3.4,
    };
    pushEvent(sim, { type: 'lever', x: item.x, y: item.y - 16 });
    return true;
  }

  if (item.kind === 'relic' && item.relicId) {
    if (!sim.flags.collectedRelics.includes(item.relicId)) {
      sim.flags.collectedRelics.push(item.relicId);
      if (item.relicId === 'bile_vessel') {
        sim.player.maxFlasks += 2;
        sim.player.flasks = sim.player.maxFlasks;
        sim.player.maxHp += 20;
        sim.player.hp = sim.player.maxHp;
        sim.player.hpTrail = sim.player.maxHp;
      }
      addShockwave(sim, item.x, item.y - 16, 65, '#e85d75', 3, 0.55);
      pushEvent(sim, { type: 'relic', x: item.x, y: item.y - 16 });
      sim.activeModal = {
        kind: 'relic',
        title: item.title,
        subtitle: item.relicEffect,
        body: item.loreText,
      };
    }
    return true;
  }

  return false;
}

function resolveEntityTileCollision(
  entity: { x: number; y: number; vx: number; vy: number; w: number; h: number; grounded: boolean },
  room: RoomDef,
  flags: SimulationState['flags'],
  dt: number,
  dropThroughPlatforms = false
): { hitWall: boolean; landed: boolean; hitSpikes: boolean } {
  const wasGrounded = entity.grounded;
  let hitWall = false;
  let hitSpikes = false;

  // Horizontal pass
  entity.x += entity.vx * dt;
  const halfW = entity.w / 2;
  const topTile = Math.floor((entity.y - entity.h + 2) / TILE_SIZE);
  const bottomTile = Math.floor((entity.y - 2) / TILE_SIZE);

  if (entity.vx > 0) {
    const rightTile = Math.floor((entity.x + halfW) / TILE_SIZE);
    for (let ty = topTile; ty <= bottomTile; ty++) {
      if (isSolidTile(getTileAt(room, rightTile, ty, flags))) {
        entity.x = rightTile * TILE_SIZE - halfW - 0.01;
        entity.vx = 0;
        hitWall = true;
        break;
      }
    }
  } else if (entity.vx < 0) {
    const leftTile = Math.floor((entity.x - halfW) / TILE_SIZE);
    for (let ty = topTile; ty <= bottomTile; ty++) {
      if (isSolidTile(getTileAt(room, leftTile, ty, flags))) {
        entity.x = (leftTile + 1) * TILE_SIZE + halfW + 0.01;
        entity.vx = 0;
        hitWall = true;
        break;
      }
    }
  }

  // Clamp inside room X boundaries except at open doors
  const { width: roomW } = getRoomPixelSize(room);
  if (entity.x < halfW) entity.x = halfW;
  if (entity.x > roomW - halfW) entity.x = roomW - halfW;

  // Vertical pass
  const prevY = entity.y;
  entity.y += entity.vy * dt;
  entity.grounded = false;

  const leftCol = Math.floor((entity.x - halfW + 2) / TILE_SIZE);
  const rightCol = Math.floor((entity.x + halfW - 2) / TILE_SIZE);

  if (entity.vy >= 0) {
    const footTile = Math.floor(entity.y / TILE_SIZE);
    for (let tx = leftCol; tx <= rightCol; tx++) {
      const tile = getTileAt(room, tx, footTile, flags);
      if (tile === 3) {
        hitSpikes = true;
        entity.y = footTile * TILE_SIZE;
        entity.vy = 0;
        entity.grounded = true;
        break;
      }
      if (isSolidTile(tile)) {
        entity.y = footTile * TILE_SIZE;
        entity.vy = 0;
        entity.grounded = true;
        break;
      }
      if (tile === 2 && !dropThroughPlatforms) {
        const platTop = footTile * TILE_SIZE;
        if (prevY <= platTop + 5) {
          entity.y = platTop;
          entity.vy = 0;
          entity.grounded = true;
          break;
        }
      }
    }
  } else if (entity.vy < 0) {
    const headTile = Math.floor((entity.y - entity.h) / TILE_SIZE);
    for (let tx = leftCol; tx <= rightCol; tx++) {
      if (isSolidTile(getTileAt(room, tx, headTile, flags))) {
        entity.y = (headTile + 1) * TILE_SIZE + entity.h + 0.01;
        entity.vy = 0;
        break;
      }
    }
  }

  return { hitWall, landed: !wasGrounded && entity.grounded, hitSpikes };
}

function getPlayerAttackBox(p: PlayerState): Rect | null {
  const f = p.facing;
  if (p.action === 'attack1') {
    if (p.actionTimer < 0.05 || p.actionTimer > 0.17) return null;
    return {
      x: f > 0 ? p.x - 4 : p.x - 48,
      y: p.y - 38,
      w: 52,
      h: 30,
    };
  }
  if (p.action === 'attack2') {
    if (p.actionTimer < 0.05 || p.actionTimer > 0.19) return null;
    return {
      x: f > 0 ? p.x - 6 : p.x - 54,
      y: p.y - 44,
      w: 60,
      h: 36,
    };
  }
  if (p.action === 'attack3') {
    if (p.actionTimer < 0.09 || p.actionTimer > 0.24) return null;
    return {
      x: f > 0 ? p.x - 6 : p.x - 62,
      y: p.y - 48,
      w: 68,
      h: 46,
    };
  }
  if (p.action === 'up_attack') {
    if (p.actionTimer < 0.05 || p.actionTimer > 0.18) return null;
    return {
      x: p.x - 24,
      y: p.y - 68,
      w: 48,
      h: 44,
    };
  }
  if (p.action === 'heavy_thrust') {
    if (p.actionTimer < 0.03 || p.actionTimer > 0.22) return null;
    return {
      x: f > 0 ? p.x - 2 : p.x - 70,
      y: p.y - 34,
      w: 72,
      h: 24,
    };
  }
  if (p.action === 'plunge') {
    return {
      x: p.x - 16,
      y: p.y - 20,
      w: 32,
      h: 26,
    };
  }
  if (p.action === 'plunge_land') {
    if (p.actionTimer > 0.1) return null;
    return {
      x: p.x - 50,
      y: p.y - 26,
      w: 100,
      h: 28,
    };
  }
  if (p.action === 'riposte') {
    if (p.actionTimer < 0.04 || p.actionTimer > 0.22) return null;
    return {
      x: f > 0 ? p.x - 10 : p.x - 66,
      y: p.y - 48,
      w: 76,
      h: 46,
    };
  }
  return null;
}

export function applyDamageToEnemy(
  sim: SimulationState,
  enemy: EnemyEntity,
  damage: number,
  poiseDamage: number,
  knockDir: number,
  options: {
    guardBreak?: boolean;
    isRiposte?: boolean;
    isHeavy?: boolean;
    isSpell?: boolean;
  } = {}
): { dealt: number; blocked: boolean; staggered: boolean; killed: boolean } {
  if (enemy.state === 'dying' || enemy.state === 'dead' || enemy.state === 'phase_shift') {
    return { dealt: 0, blocked: false, staggered: false, killed: false };
  }

  // Frontal shield check (Inquisitor blocks light frontal attacks!)
  const attackingFromFront =
    (enemy.facing === 1 && knockDir < 0) || (enemy.facing === -1 && knockDir > 0);
  const shieldActive =
    enemy.shieldedFront &&
    enemy.state !== 'staggered' &&
    enemy.state !== 'recover' &&
    attackingFromFront &&
    !options.guardBreak &&
    !options.isRiposte &&
    !options.isSpell;

  if (shieldActive) {
    enemy.vx = knockDir * 35;
    sim.player.vx = -knockDir * 95;
    sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.04);
    sim.trauma = Math.min(1, sim.trauma + 0.18);
    addShockwave(sim, enemy.x + enemy.facing * 12, enemy.y - 26, 20, '#f2d084', 2, 0.22);
    addFloatingText(sim, enemy.x, enemy.y - enemy.h - 8, 'BLOCKED', '#c9b38c', 0.9);
    pushEvent(sim, { type: 'shield_block', x: enemy.x + enemy.facing * 12, y: enemy.y - 26, dir: -knockDir });
    return { dealt: 0, blocked: true, staggered: false, killed: false };
  }

  const finalDamage = Math.max(1, Math.round(damage));
  enemy.hp = Math.max(0, enemy.hp - finalDamage);
  enemy.poise = Math.max(0, enemy.poise - poiseDamage);
  enemy.hitFlashTimer = 0.085;
  enemy.squashX = 1.18;
  enemy.squashY = 0.84;

  // Fervour gain on melee hits
  if (!options.isSpell) {
    sim.player.fervour = Math.min(sim.player.maxFervour, sim.player.fervour + (options.isHeavy ? 14 : 9));
  }

  // Combo tracker
  sim.comboCount += 1;
  sim.comboResetTimer = 3.2;

  const kb = (options.isHeavy || options.isRiposte ? 175 : 105) * (1 - enemy.knockbackResist);
  enemy.vx = knockDir * kb;
  if (!enemy.isBoss && enemy.grounded && (options.isHeavy || options.isRiposte)) {
    enemy.vy = -70;
  }

  // Hitstop & screen juice
  sim.hitstopTimer = Math.max(
    sim.hitstopTimer,
    options.isRiposte ? 0.11 : options.isHeavy ? 0.065 : 0.032
  );
  sim.trauma = Math.min(1, sim.trauma + (options.isRiposte ? 0.58 : options.isHeavy ? 0.34 : 0.16));

  if (options.isRiposte) {
    sim.slowMoTimer = Math.max(sim.slowMoTimer, 0.26);
    sim.slowMoScale = 0.35;
    sim.screenFlashTimer = 0.14;
    sim.screenFlashColor = 'rgba(220, 44, 62, 0.32)';
    addShockwave(sim, enemy.x, enemy.y - enemy.h * 0.55, 68, '#e83b4a', 3.5, 0.38);
    addFloatingText(sim, enemy.x, enemy.y - enemy.h - 14, `RIPOSTE ${finalDamage}!`, '#ffcf70', 1.35);
    pushEvent(sim, { type: 'riposte', x: enemy.x, y: enemy.y - enemy.h * 0.55, dir: knockDir, heavy: true });
  } else {
    addFloatingText(
      sim,
      enemy.x + (Math.random() - 0.5) * 12,
      enemy.y - enemy.h - 6,
      `${finalDamage}`,
      options.isHeavy || options.guardBreak ? '#ffb86c' : '#f2e8da',
      options.isHeavy ? 1.15 : 0.95
    );
    pushEvent(sim, {
      type: options.isHeavy || options.guardBreak ? 'hit_heavy' : 'hit_light',
      x: enemy.x,
      y: enemy.y - enemy.h * 0.55,
      dir: knockDir,
      heavy: options.isHeavy,
    });
  }

  // Boss Phase 2 transition at <= 50% HP
  if (enemy.isBoss && enemy.bossPhase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
    enemy.bossPhase = 2;
    enemy.state = 'phase_shift';
    enemy.stateTimer = 0;
    enemy.stateDuration = 1.25;
    enemy.poise = enemy.maxPoise;
    enemy.vx = 0;
    sim.hitstopTimer = 0.12;
    sim.trauma = 0.85;
    sim.screenFlashTimer = 0.28;
    sim.screenFlashColor = 'rgba(232, 168, 56, 0.35)';
    addShockwave(sim, enemy.x, enemy.y - 45, 130, '#e8b048', 4, 0.65);
    sim.bannerAlert = {
      title: 'THE MIRACLE AWAKENS',
      subtitle: 'Archdeacon Malakor shatters his gilded mask',
      color: '#e85d5d',
      timer: 3.2,
    };
    pushEvent(sim, { type: 'boss_phase2', x: enemy.x, y: enemy.y - 44 });
    return { dealt: finalDamage, blocked: false, staggered: false, killed: false };
  }

  // Death check
  if (enemy.hp <= 0) {
    enemy.state = 'dying';
    enemy.stateTimer = 0;
    enemy.stateDuration = enemy.isBoss ? 1.7 : 0.45;
    enemy.vx = knockDir * (enemy.isBoss ? 30 : 120);
    enemy.vy = enemy.isBoss ? 0 : -110;
    sim.player.tears += enemy.tearsReward;
    sim.flags.kills += 1;

    if (enemy.isBoss) {
      sim.flags.bossDefeated = true;
      sim.bossActive = false;
      sim.hitstopTimer = 0.16;
      sim.slowMoTimer = 0.9;
      sim.slowMoScale = 0.28;
      sim.trauma = 1.0;
      sim.screenFlashTimer = 0.38;
      sim.screenFlashColor = 'rgba(255, 224, 150, 0.48)';
      addShockwave(sim, enemy.x, enemy.y - 44, 165, '#f2cc7e', 4.5, 0.85);
      sim.bannerAlert = {
        title: 'PENANCE ABSOLVED',
        subtitle: 'Malakor, the Weeping Archdeacon has fallen',
        color: '#f2cc7e',
        timer: 4.0,
      };
      pushEvent(sim, { type: 'boss_die', x: enemy.x, y: enemy.y - 44 });
    } else {
      addFloatingText(sim, enemy.x, enemy.y - enemy.h - 18, `+${enemy.tearsReward} TEARS`, '#d4af64', 0.9);
      pushEvent(sim, { type: 'enemy_die', x: enemy.x, y: enemy.y - enemy.h * 0.5, dir: knockDir });
    }
    return { dealt: finalDamage, blocked: false, staggered: false, killed: true };
  }

  // Poise break -> Stagger!
  let staggered = false;
  if (enemy.poise <= 0 && enemy.state !== 'staggered') {
    enemy.state = 'staggered';
    enemy.stateTimer = 0;
    enemy.stateDuration = enemy.isBoss ? 1.55 : 1.7;
    enemy.poise = enemy.maxPoise;
    enemy.parryable = false;
    enemy.staggeredByParry = false;
    staggered = true;
    addShockwave(sim, enemy.x, enemy.y - enemy.h * 0.5, 42, '#f2cc7e', 2.5, 0.32);
    addFloatingText(sim, enemy.x, enemy.y - enemy.h - 16, 'GUARD BROKEN!', '#f2cc7e', 1.1);
  }

  return { dealt: finalDamage, blocked: false, staggered, killed: false };
}

export function applyDamageToPlayer(
  sim: SimulationState,
  damage: number,
  sourceX: number,
  parryable: boolean,
  attacker?: EnemyEntity
): { outcome: 'hit' | 'parried' | 'dodged' } {
  const p = sim.player;
  if (p.action === 'dead') return { outcome: 'dodged' };

  // Check timed Parry!
  if (p.action === 'parry' && p.actionTimer <= 0.24 && parryable) {
    const facingThreat = (p.facing === 1 && sourceX >= p.x - 12) || (p.facing === -1 && sourceX <= p.x + 12);
    if (facingThreat) {
      p.action = 'parry_success';
      p.actionTimer = 0;
      p.actionDuration = 0.24;
      p.invulnTimer = 0.55;
      p.stamina = Math.min(p.maxStamina, p.stamina + 35);
      const bonusFervour = hasRelic(sim, 'thorned_rosary') ? 26 : 18;
      p.fervour = Math.min(p.maxFervour, p.fervour + bonusFervour);
      sim.flags.parries += 1;

      sim.hitstopTimer = 0.11;
      sim.slowMoTimer = 0.34;
      sim.slowMoScale = 0.32;
      sim.trauma = Math.min(1, sim.trauma + 0.52);
      sim.screenFlashTimer = 0.16;
      sim.screenFlashColor = 'rgba(246, 211, 139, 0.38)';
      addShockwave(sim, p.x + p.facing * 14, p.y - 24, 64, '#f6d38b', 3.5, 0.38);
      addFloatingText(sim, p.x, p.y - 54, 'PARRY! [J] RIPOSTE', '#ffe194', 1.25);
      pushEvent(sim, { type: 'parry_success', x: p.x + p.facing * 14, y: p.y - 24, dir: p.facing });

      if (attacker && attacker.state !== 'dying' && attacker.state !== 'dead') {
        attacker.state = 'staggered';
        attacker.stateTimer = 0;
        attacker.stateDuration = attacker.isBoss ? 1.85 : 2.3;
        attacker.staggeredByParry = true;
        attacker.parryable = false;
        attacker.vx = p.facing * (attacker.isBoss ? 50 : 125);
        p.riposteTargetId = attacker.id;
        p.riposteWindowTimer = 1.65;
      }
      return { outcome: 'parried' };
    }
  }

  // Invulnerability (Dash i-frames, post-hurt i-frames, riposte i-frames)
  if (p.invulnTimer > 0 || p.action === 'dash' || p.action === 'riposte') {
    return { outcome: 'dodged' };
  }

  const dmg = Math.max(1, Math.round(damage));
  p.hp = Math.max(0, p.hp - dmg);
  sim.flags.damageTaken += dmg;
  p.invulnTimer = 0.72;
  p.hitFlashTimer = 0.12;
  p.squashX = 1.22;
  p.squashY = 0.8;
  sim.comboCount = 0;

  const knockDir = p.x >= sourceX ? 1 : -1;
  p.vx = knockDir * 155;
  p.vy = -145;

  sim.hitstopTimer = 0.065;
  sim.trauma = Math.min(1, sim.trauma + 0.48);
  sim.screenFlashTimer = 0.14;
  sim.screenFlashColor = 'rgba(185, 28, 38, 0.35)';
  addFloatingText(sim, p.x, p.y - 48, `-${dmg}`, '#f25c66', 1.15);
  pushEvent(sim, { type: 'player_hurt', x: p.x, y: p.y - 24, dir: knockDir });

  if (p.hp <= 0) {
    p.action = 'dead';
    p.actionTimer = 0;
    p.deadTimer = 0;
    sim.flags.deaths += 1;
    // Drop Tears of Atonement as Guilt Effigy
    if (p.tears > 0) {
      sim.guilt = {
        roomId: sim.currentRoomId,
        x: p.x,
        y: p.y,
        tears: p.tears,
      };
      p.tears = 0;
    }
    sim.slowMoTimer = 0.55;
    sim.slowMoScale = 0.35;
    sim.bannerAlert = {
      title: 'EXEMPLARIS EXCOMUNICATIONIS',
      subtitle: 'Your Tears linger where you fell',
      color: '#c93842',
      timer: 2.5,
    };
    pushEvent(sim, { type: 'player_die', x: p.x, y: p.y - 20 });
  } else {
    p.action = 'hurt';
    p.actionTimer = 0;
    p.actionDuration = 0.24;
  }

  return { outcome: 'hit' };
}

function updateCapePhysics(p: PlayerState, dt: number, time: number): void {
  const anchorX = p.x - p.facing * 4;
  const anchorY = p.y - 31;
  p.cape[0].x = anchorX;
  p.cape[0].y = anchorY;

  const windX = -p.facing * (18 + Math.abs(p.vx) * 0.22) + Math.sin(time * 5.2) * 8;
  const segLen = 5.5;

  for (let i = 1; i < p.cape.length; i++) {
    const prev = p.cape[i - 1];
    const curr = p.cape[i];
    curr.x += (windX - p.vx * 0.18) * dt * 2.1;
    curr.y += (58 - p.vy * 0.14 + Math.cos(time * 6.5 + i) * 10) * dt;

    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    if (dist > segLen) {
      curr.x = prev.x + (dx / dist) * segLen;
      curr.y = prev.y + (dy / dist) * segLen;
    }
  }
}

function updatePlayer(sim: SimulationState, input: InputSnapshot, dt: number): void {
  const p = sim.player;
  const room = ROOMS[sim.currentRoomId];

  // Timers
  p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  p.attackBufferTimer = Math.max(0, p.attackBufferTimer - dt);
  p.dashBufferTimer = Math.max(0, p.dashBufferTimer - dt);
  p.parryBufferTimer = Math.max(0, p.parryBufferTimer - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.parryCooldown = Math.max(0, p.parryCooldown - dt);
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
  p.comboWindowTimer = Math.max(0, p.comboWindowTimer - dt);
  p.staminaRegenDelay = Math.max(0, p.staminaRegenDelay - dt);
  p.riposteWindowTimer = Math.max(0, p.riposteWindowTimer - dt);
  if (p.riposteWindowTimer <= 0) p.riposteTargetId = null;

  // Smooth squash damping
  p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
  p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

  // Delayed HP ghost trail
  if (p.hpTrail > p.hp) {
    p.hpTrail = Math.max(p.hp, p.hpTrail - dt * 42);
  } else {
    p.hpTrail = p.hp;
  }

  // Buffer inputs
  if (input.jumpJustPressed) p.jumpBufferTimer = 0.13;
  if (input.attackJustPressed) p.attackBufferTimer = 0.13;
  if (input.dashJustPressed) p.dashBufferTimer = 0.12;
  if (input.parryJustPressed) p.parryBufferTimer = 0.12;

  // Dead state
  if (p.action === 'dead') {
    p.deadTimer += dt;
    p.vx *= Math.max(0, 1 - dt * 6);
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);
    resolveEntityTileCollision(p, room, sim.flags, dt);
    updateCapePhysics(p, dt, sim.time);
    if (p.deadTimer >= 0.85 && sim.phase === 'playing') {
      sim.phase = 'gameover';
    }
    return;
  }

  // Stamina regeneration
  if (p.staminaRegenDelay <= 0 && !['attack1', 'attack2', 'attack3', 'heavy_charge', 'heavy_thrust', 'dash'].includes(p.action)) {
    const rate = hasRelic(sim, 'silver_censer') ? 44 : 34;
    p.stamina = Math.min(p.maxStamina, p.stamina + rate * dt);
  }

  // Interact check
  if (input.interactJustPressed && p.grounded && (p.action === 'idle' || p.action === 'run' || p.action === 'kneel')) {
    if (triggerInteraction(sim)) {
      return;
    }
  }

  // Check Guilt Effigy reclaim
  if (sim.guilt && sim.guilt.roomId === sim.currentRoomId) {
    if (Math.hypot(p.x - sim.guilt.x, p.y - sim.guilt.y) < 34) {
      const recovered = sim.guilt.tears;
      p.tears += recovered;
      sim.guilt = null;
      addShockwave(sim, p.x, p.y - 24, 58, '#e8c468', 3, 0.48);
      addFloatingText(sim, p.x, p.y - 54, `GUILT RECLAIMED +${recovered}`, '#f5d78c', 1.15);
      pushEvent(sim, { type: 'shrine', x: p.x, y: p.y - 24 });
    }
  }

  // Determine whether player can initiate a new action
  const canAct =
    p.action === 'idle' ||
    p.action === 'run' ||
    p.action === 'jump' ||
    p.action === 'fall' ||
    p.action === 'kneel';

  const canCancelToDefense =
    canAct ||
    ((p.action === 'attack1' || p.action === 'attack2' || p.action === 'attack3') &&
      p.actionTimer > p.actionDuration * 0.6);

  // 1. Shadow Dash (highest priority evade)
  if (p.dashBufferTimer > 0 && p.dashCooldown <= 0 && canCancelToDefense && p.stamina >= 18) {
    p.dashBufferTimer = 0;
    p.dashCooldown = 0.42;
    p.stamina = Math.max(0, p.stamina - 18);
    p.staminaRegenDelay = 0.35;
    if (input.left && !input.right) p.facing = -1;
    else if (input.right && !input.left) p.facing = 1;
    p.action = 'dash';
    p.actionTimer = 0;
    p.actionDuration = 0.22;
    p.invulnTimer = Math.max(p.invulnTimer, 0.24);
    p.vx = p.facing * PLAYER_DASH_SPEED;
    p.vy = 0;
    p.squashX = 1.28;
    p.squashY = 0.78;
    pushEvent(sim, { type: 'dash', x: p.x, y: p.y - 20, dir: p.facing });
  }
  // 2. Timed Parry
  else if (p.parryBufferTimer > 0 && p.parryCooldown <= 0 && canCancelToDefense && p.grounded) {
    p.parryBufferTimer = 0;
    p.parryCooldown = 0.5;
    p.action = 'parry';
    p.actionTimer = 0;
    p.actionDuration = 0.34;
    p.vx *= 0.25;
    pushEvent(sim, { type: 'parry_swing', x: p.x + p.facing * 10, y: p.y - 26, dir: p.facing });
  }
  // 3. Bile Flask Heal
  else if (input.healJustPressed && canAct && p.grounded && p.flasks > 0 && p.hp < p.maxHp) {
    p.flasks -= 1;
    p.action = 'heal';
    p.actionTimer = 0;
    p.actionDuration = 0.42;
    p.vx = 0;
    const healAmt = Math.round(p.maxHp * 0.48);
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    addShockwave(sim, p.x, p.y - 20, 44, '#e04252', 2.5, 0.42);
    addFloatingText(sim, p.x, p.y - 48, `+${healAmt} HP`, '#f46d7a', 1.1);
    pushEvent(sim, { type: 'heal', x: p.x, y: p.y - 22 });
  }
  // 4. Blood Prayer Spell [F] / [U]
  else if (input.prayerJustPressed && canAct) {
    const cost = hasRelic(sim, 'silver_censer') ? 26 : 35;
    if (p.fervour >= cost) {
      p.fervour -= cost;
      p.action = 'prayer_cast';
      p.actionTimer = 0;
      p.actionDuration = 0.34;
      p.vx *= 0.2;
      sim.trauma = Math.min(1, sim.trauma + 0.25);
      addShockwave(sim, p.x + p.facing * 14, p.y - 24, 38, '#e83b4a', 2.5, 0.3);
      sim.projectiles.push({
        id: `wave_${sim.time}_${Math.random()}`,
        fromPlayer: true,
        kind: 'blood_wave',
        x: p.x + p.facing * 20,
        y: p.y - 24,
        vx: p.facing * 310,
        vy: 0,
        radius: 18,
        damage: Math.round(getBladeBaseDamage(p) * 1.95),
        poiseDamage: 48,
        life: 0.95,
        maxLife: 0.95,
        facing: p.facing,
        parryable: false,
        hitIds: [],
      });
      pushEvent(sim, { type: 'prayer', x: p.x + p.facing * 18, y: p.y - 24, dir: p.facing });
    } else {
      addFloatingText(sim, p.x, p.y - 48, 'NEED FERVOUR', '#a89a8c', 0.85);
    }
  }
  // 5. Heavy Guard-Breaker Thrust [L]
  else if (input.heavyJustPressed && canAct && p.stamina >= 24) {
    // Check Riposte first!
    const riposteEnemy = p.riposteTargetId
      ? sim.enemies.find((e) => e.id === p.riposteTargetId && e.state === 'staggered')
      : null;
    if (riposteEnemy && Math.abs(riposteEnemy.x - p.x) < 115) {
      startRiposte(sim, riposteEnemy);
    } else {
      p.stamina = Math.max(0, p.stamina - 24);
      p.staminaRegenDelay = 0.48;
      if (input.left && !input.right) p.facing = -1;
      else if (input.right && !input.left) p.facing = 1;
      p.action = 'heavy_charge';
      p.actionTimer = 0;
      p.actionDuration = 0.16;
      p.vx = -p.facing * 24;
      p.attackHitIds = [];
    }
  }
  // 6. Light Combo / Up-Slash / Plunging Strike / Riposte [J]
  else if (p.attackBufferTimer > 0 && (canAct || ((p.action === 'attack1' || p.action === 'attack2') && p.actionTimer >= p.actionDuration * 0.62))) {
    const riposteEnemy = p.riposteTargetId
      ? sim.enemies.find((e) => e.id === p.riposteTargetId && e.state === 'staggered')
      : null;

    if (riposteEnemy && Math.abs(riposteEnemy.x - p.x) < 115) {
      p.attackBufferTimer = 0;
      startRiposte(sim, riposteEnemy);
    } else if (!p.grounded && input.down) {
      // Plunging Down-Strike!
      p.attackBufferTimer = 0;
      p.action = 'plunge';
      p.actionTimer = 0;
      p.actionDuration = 1.5;
      p.vx = 0;
      p.vy = PLUNGE_SPEED;
      p.attackHitIds = [];
      pushEvent(sim, { type: 'heavy_swing', x: p.x, y: p.y - 16, dir: p.facing });
    } else if (input.up && canAct && p.stamina >= 10) {
      // Upward Sky-Slash!
      p.attackBufferTimer = 0;
      p.stamina = Math.max(0, p.stamina - 10);
      p.staminaRegenDelay = 0.3;
      p.action = 'up_attack';
      p.actionTimer = 0;
      p.actionDuration = 0.25;
      p.attackHitIds = [];
      sim.slashArcs.push({
        x: p.x,
        y: p.y - 38,
        facing: p.facing,
        kind: 'up',
        life: 0.18,
        maxLife: 0.18,
        radiusX: 28,
        radiusY: 32,
        color: '#d92b3a',
        accentColor: '#f8e6c8',
      });
      pushEvent(sim, { type: 'swing', x: p.x, y: p.y - 42, dir: p.facing });
    } else if (p.stamina >= 11) {
      // 3-Hit Combo Chain
      p.attackBufferTimer = 0;
      p.stamina = Math.max(0, p.stamina - 11);
      p.staminaRegenDelay = 0.34;
      if (input.left && !input.right) p.facing = -1;
      else if (input.right && !input.left) p.facing = 1;

      const nextStep: 1 | 2 | 3 =
        p.comboWindowTimer > 0 && p.comboStep === 1
          ? 2
          : p.comboWindowTimer > 0 && p.comboStep === 2
            ? 3
            : 1;
      p.comboStep = nextStep;
      p.comboWindowTimer = 0.56;
      p.action = nextStep === 1 ? 'attack1' : nextStep === 2 ? 'attack2' : 'attack3';
      p.actionTimer = 0;
      p.actionDuration = nextStep === 1 ? 0.27 : nextStep === 2 ? 0.29 : 0.38;
      p.attackHitIds = [];
      p.vx = p.facing * (nextStep === 3 ? 118 : 58);

      sim.slashArcs.push({
        x: p.x + p.facing * 12,
        y: p.y - 24,
        facing: p.facing,
        kind: nextStep === 1 ? 'light1' : nextStep === 2 ? 'light2' : 'light3',
        life: nextStep === 3 ? 0.24 : 0.18,
        maxLife: nextStep === 3 ? 0.24 : 0.18,
        radiusX: nextStep === 3 ? 48 : nextStep === 2 ? 40 : 36,
        radiusY: nextStep === 3 ? 28 : 22,
        color: nextStep === 3 ? '#e83446' : '#c72a38',
        accentColor: nextStep === 3 ? '#ffdf9e' : '#f2e8d8',
      });
      pushEvent(sim, {
        type: nextStep === 3 ? 'heavy_swing' : 'swing',
        x: p.x + p.facing * 18,
        y: p.y - 24,
        dir: p.facing,
      });
    }
  }

  // Active Action Updates
  p.actionTimer += dt;

  if (p.action === 'dash') {
    p.vx = p.facing * PLAYER_DASH_SPEED;
    p.vy = 0;
    if (Math.floor(p.actionTimer * 45) !== Math.floor((p.actionTimer - dt) * 45)) {
      sim.afterimages.push({
        x: p.x,
        y: p.y,
        facing: p.facing,
        action: 'dash',
        tint: '#c92a3e',
        life: 0.22,
        maxLife: 0.22,
      });
    }
    if (p.actionTimer >= p.actionDuration) {
      p.action = p.grounded ? 'idle' : 'fall';
      p.vx *= 0.45;
    }
  } else if (p.action === 'heavy_charge') {
    p.vx *= Math.max(0, 1 - dt * 10);
    if (p.actionTimer >= p.actionDuration) {
      p.action = 'heavy_thrust';
      p.actionTimer = 0;
      p.actionDuration = 0.34;
      p.vx = p.facing * 265;
      p.attackHitIds = [];
      sim.trauma = Math.min(1, sim.trauma + 0.16);
      sim.slashArcs.push({
        x: p.x + p.facing * 24,
        y: p.y - 23,
        facing: p.facing,
        kind: 'heavy',
        life: 0.24,
        maxLife: 0.24,
        radiusX: 54,
        radiusY: 14,
        color: '#e83b4a',
        accentColor: '#ffe099',
      });
      addShockwave(sim, p.x + p.facing * 14, p.y - 23, 28, '#f0b85c', 2, 0.22);
      pushEvent(sim, { type: 'heavy_swing', x: p.x + p.facing * 22, y: p.y - 24, dir: p.facing });
    }
  } else if (p.action === 'heavy_thrust' || p.action === 'attack1' || p.action === 'attack2' || p.action === 'attack3' || p.action === 'up_attack' || p.action === 'riposte') {
    p.vx *= Math.max(0, 1 - dt * 8.5);
    if (p.action === 'riposte' && Math.floor(p.actionTimer * 40) !== Math.floor((p.actionTimer - dt) * 40)) {
      sim.afterimages.push({
        x: p.x,
        y: p.y,
        facing: p.facing,
        action: 'riposte',
        tint: '#f2c15a',
        life: 0.24,
        maxLife: 0.24,
      });
    }
    // Check active melee hitbox
    const box = getPlayerAttackBox(p);
    if (box) {
      const base = getBladeBaseDamage(p);
      let mult = 1;
      let poise = 20;
      let guardBreak = false;
      let isRiposte = false;
      let isHeavy = false;

      if (p.action === 'attack2') {
        mult = 1.15;
        poise = 24;
      } else if (p.action === 'attack3') {
        mult = 1.5;
        poise = 38;
        isHeavy = true;
      } else if (p.action === 'heavy_thrust') {
        const rosary = hasRelic(sim, 'thorned_rosary') ? 1.35 : 1.0;
        mult = 1.95 * rosary;
        poise = 68;
        guardBreak = true;
        isHeavy = true;
      } else if (p.action === 'riposte') {
        const rosary = hasRelic(sim, 'thorned_rosary') ? 1.35 : 1.0;
        mult = 2.85 * rosary;
        poise = 90;
        guardBreak = true;
        isRiposte = true;
        isHeavy = true;
      }

      for (const enemy of sim.enemies) {
        if (enemy.state === 'dying' || enemy.state === 'dead') continue;
        if (p.attackHitIds.includes(enemy.id)) continue;
        if (rectsOverlap(box, getEntityRect(enemy))) {
          p.attackHitIds.push(enemy.id);
          applyDamageToEnemy(sim, enemy, base * mult, poise, p.facing, {
            guardBreak,
            isRiposte,
            isHeavy,
          });
        }
      }
    }

    if (p.actionTimer >= p.actionDuration) {
      p.action = p.grounded ? 'idle' : 'fall';
    }
  } else if (p.action === 'plunge') {
    p.vy = PLUNGE_SPEED;
    p.vx = 0;
    const box = getPlayerAttackBox(p);
    if (box) {
      for (const enemy of sim.enemies) {
        if (enemy.state === 'dying' || enemy.state === 'dead') continue;
        if (p.attackHitIds.includes(enemy.id)) continue;
        if (rectsOverlap(box, getEntityRect(enemy))) {
          p.attackHitIds.push(enemy.id);
          applyDamageToEnemy(sim, enemy, getBladeBaseDamage(p) * 1.65, 55, p.facing, {
            guardBreak: true,
            isHeavy: true,
          });
        }
      }
    }
  } else if (p.action === 'plunge_land') {
    p.vx = 0;
    const box = getPlayerAttackBox(p);
    if (box) {
      for (const enemy of sim.enemies) {
        if (enemy.state === 'dying' || enemy.state === 'dead') continue;
        if (p.attackHitIds.includes(enemy.id)) continue;
        if (rectsOverlap(box, getEntityRect(enemy))) {
          p.attackHitIds.push(enemy.id);
          const dir = enemy.x >= p.x ? 1 : -1;
          applyDamageToEnemy(sim, enemy, getBladeBaseDamage(p) * 1.45, 52, dir, {
            guardBreak: true,
            isHeavy: true,
          });
        }
      }
    }
    if (p.actionTimer >= p.actionDuration) {
      p.action = 'idle';
    }
  } else if (p.action === 'parry' || p.action === 'parry_success' || p.action === 'prayer_cast' || p.action === 'heal' || p.action === 'hurt') {
    p.vx *= Math.max(0, 1 - dt * 9);
    if (p.actionTimer >= p.actionDuration) {
      p.action = p.grounded ? 'idle' : 'fall';
    }
  } else {
    // Free horizontal movement
    let move = 0;
    if (input.left) move -= 1;
    if (input.right) move += 1;

    if (move !== 0) {
      p.facing = move > 0 ? 1 : -1;
      const targetVx = move * PLAYER_RUN_SPEED;
      p.vx += (targetVx - p.vx) * Math.min(1, dt * (p.grounded ? 18 : 11));
      if (p.grounded) {
        const prevStride = Math.floor(p.walkCycle);
        p.walkCycle += (Math.abs(p.vx) * dt) / 22;
        if (Math.floor(p.walkCycle) !== prevStride) {
          pushEvent(sim, { type: 'step', x: p.x, y: p.y });
        }
        p.action = 'run';
      }
    } else {
      p.vx *= Math.max(0, 1 - dt * (p.grounded ? 18 : 6));
      if (Math.abs(p.vx) < 4) p.vx = 0;
      if (p.grounded && p.action !== 'kneel') p.action = 'idle';
    }

    // Jump (with Coyote Time & Input Buffer)
    if (p.jumpBufferTimer > 0 && (p.grounded || p.coyoteTimer > 0)) {
      if (input.down && p.grounded) {
        // Drop through one-way platform
        p.y += 4;
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.action = 'fall';
      } else {
        p.vy = PLAYER_JUMP_SPEED;
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.action = 'jump';
        p.squashX = 0.84;
        p.squashY = 1.18;
        pushEvent(sim, { type: 'jump', x: p.x, y: p.y });
      }
    }

    // Variable jump height cut on release
    if (input.jumpJustReleased && p.vy < -85) {
      p.vy *= 0.48;
    }

    if (!p.grounded) {
      p.action = p.vy < 0 ? 'jump' : 'fall';
    }
  }

  // Gravity (suspended during horizontal dash)
  if (p.action !== 'dash') {
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);
  }

  const dropThrough = input.down && input.jumpJustPressed;
  const col = resolveEntityTileCollision(p, room, sim.flags, dt, dropThrough);

  if (p.grounded) {
    p.coyoteTimer = 0.1;
  }

  if (col.landed) {
    if (p.action === 'plunge') {
      p.action = 'plunge_land';
      p.actionTimer = 0;
      p.actionDuration = 0.28;
      p.squashX = 1.32;
      p.squashY = 0.72;
      sim.trauma = Math.min(1, sim.trauma + 0.45);
      addShockwave(sim, p.x, p.y - 4, 62, '#e85258', 3, 0.34);
      sim.slashArcs.push({
        x: p.x,
        y: p.y - 12,
        facing: p.facing,
        kind: 'plunge',
        life: 0.22,
        maxLife: 0.22,
        radiusX: 52,
        radiusY: 18,
        color: '#e83b4a',
        accentColor: '#ffe099',
      });
      pushEvent(sim, { type: 'plunge_slam', x: p.x, y: p.y });
    } else {
      p.squashX = 1.2;
      p.squashY = 0.82;
      pushEvent(sim, { type: 'land', x: p.x, y: p.y });
    }
  }

  // Spike hazard damage
  if (col.hitSpikes && p.invulnTimer <= 0) {
    applyDamageToPlayer(sim, 22, p.x, false);
    p.vy = -240;
  }

  // Room door transitions (disabled while boss battle is active)
  if (!sim.bossActive && !sim.pendingRoomTransition) {
    const pRect = getEntityRect(p);
    for (const door of room.doors) {
      if (door.requiresFlag === 'cloisterShortcutOpen' && !sim.flags.cloisterShortcutOpen) {
        continue;
      }
      const dRect: Rect = {
        x: door.x * TILE_SIZE,
        y: door.y * TILE_SIZE,
        w: door.w * TILE_SIZE,
        h: door.h * TILE_SIZE,
      };
      if (rectsOverlap(pRect, dRect)) {
        sim.pendingRoomTransition = {
          roomId: door.targetRoom,
          spawnX: door.spawnX,
          spawnY: door.spawnY,
          facing: door.facing,
        };
        break;
      }
    }
  }

  updateCapePhysics(p, dt, sim.time);
}

function startRiposte(sim: SimulationState, enemy: EnemyEntity): void {
  const p = sim.player;
  p.facing = enemy.x >= p.x ? 1 : -1;
  p.x = enemy.x - p.facing * 28;
  p.action = 'riposte';
  p.actionTimer = 0;
  p.actionDuration = 0.38;
  p.invulnTimer = 0.45;
  p.attackHitIds = [];
  p.riposteTargetId = null;
  p.riposteWindowTimer = 0;
  p.vx = p.facing * 180;
  sim.slashArcs.push({
    x: enemy.x,
    y: enemy.y - enemy.h * 0.5,
    facing: p.facing,
    kind: 'riposte',
    life: 0.28,
    maxLife: 0.28,
    radiusX: 58,
    radiusY: 36,
    color: '#f2384c',
    accentColor: '#ffe399',
  });
}

function updateEnemies(sim: SimulationState, dt: number): void {
  const p = sim.player;
  const room = ROOMS[sim.currentRoomId];

  // Crowd attack token pool (max 2 regular enemies attacking concurrently so combat stays readable)
  let activeRegularAttackers = sim.enemies.filter(
    (e) => !e.isBoss && (e.state === 'windup' || e.state === 'attack')
  ).length;

  for (const e of sim.enemies) {
    if (e.state === 'dead') continue;

    e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
    e.attackCooldown = Math.max(0, e.attackCooldown - dt);
    e.squashX += (1 - e.squashX) * Math.min(1, dt * 12);
    e.squashY += (1 - e.squashY) * Math.min(1, dt * 12);
    if (e.hpTrail > e.hp) {
      e.hpTrail = Math.max(e.hp, e.hpTrail - dt * (e.isBoss ? 120 : 55));
    } else {
      e.hpTrail = e.hp;
    }

    if (e.state === 'dying') {
      e.stateTimer += dt;
      e.deathAlpha = Math.max(0, 1 - e.stateTimer / e.stateDuration);
      e.vx *= Math.max(0, 1 - dt * 5);
      if (e.kind !== 'bell_wraith') {
        e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
        resolveEntityTileCollision(e, room, sim.flags, dt);
      }
      if (e.stateTimer >= e.stateDuration) {
        e.state = 'dead';
        if (e.isBoss && sim.phase === 'playing') {
          sim.phase = 'victory';
        }
      }
      continue;
    }

    e.stateTimer += dt;

    if (e.state === 'phase_shift') {
      e.vx = 0;
      if (e.stateTimer >= e.stateDuration) {
        e.state = 'chase';
        e.stateTimer = 0;
        e.attackCooldown = 0.45;
      }
      continue;
    }

    if (e.state === 'staggered') {
      e.vx *= Math.max(0, 1 - dt * 7);
      if (e.kind !== 'bell_wraith') {
        e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
        resolveEntityTileCollision(e, room, sim.flags, dt);
      }
      if (e.stateTimer >= e.stateDuration) {
        e.state = 'chase';
        e.stateTimer = 0;
        e.staggeredByParry = false;
        e.attackCooldown = 0.5;
      }
      continue;
    }

    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy);

    // Boss activation check
    if (e.isBoss) {
      if (!sim.bossActive) {
        if (p.x > 135 && p.action !== 'dead') {
          sim.bossActive = true;
          sim.bossIntroTimer = 1.0;
          sim.bannerAlert = {
            title: 'MALAKOR, THE WEEPING ARCHDEACON',
            subtitle: 'Guardian of the Sunken Reliquary',
            color: '#e8b95b',
            timer: 2.8,
          };
          e.state = 'chase';
          e.stateTimer = 0;
          pushEvent(sim, { type: 'boss_phase2', x: e.x, y: e.y - 44 });
        } else {
          continue;
        }
      }
      updateBossAI(sim, e, dt, dx, dist);
      e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
      resolveEntityTileCollision(e, room, sim.flags, dt);
      continue;
    }

    // ---- 4 Distinct Non-Boss Enemy Policies ----
    if (e.kind === 'flagellant') {
      // Policy 1: Relentless Chaser & Censer Lunge
      if (e.state === 'patrol' || e.state === 'idle') {
        e.vx = e.facing * 42;
        e.walkCycle += dt * 3.5;
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        if (dist < 220 && Math.abs(dy) < 75 && p.action !== 'dead') {
          e.state = 'chase';
          e.stateTimer = 0;
        }
      } else if (e.state === 'chase') {
        e.facing = dx >= 0 ? 1 : -1;
        e.vx = e.facing * 78;
        e.walkCycle += dt * 5.8;
        if (Math.abs(dx) < 52 && Math.abs(dy) < 42 && e.attackCooldown <= 0 && activeRegularAttackers < 2) {
          e.state = 'windup';
          e.stateTimer = 0;
          e.stateDuration = 0.42;
          e.vx = -e.facing * 18;
          e.didDealDamage = false;
          activeRegularAttackers++;
        } else if (dist > 340) {
          e.state = 'patrol';
        }
      } else if (e.state === 'windup') {
        e.vx *= Math.max(0, 1 - dt * 8);
        e.parryable = e.stateTimer >= e.stateDuration * 0.45;
        if (e.stateTimer >= e.stateDuration) {
          e.state = 'attack';
          e.stateTimer = 0;
          e.stateDuration = 0.24;
          e.vx = e.facing * 175;
          e.parryable = true;
          sim.slashArcs.push({
            x: e.x + e.facing * 18,
            y: e.y - 22,
            facing: e.facing,
            kind: 'enemy',
            life: 0.2,
            maxLife: 0.2,
            radiusX: 34,
            radiusY: 20,
            color: '#e89342',
            accentColor: '#fff0c8',
          });
        }
      } else if (e.state === 'attack') {
        e.vx *= Math.max(0, 1 - dt * 6);
        if (!e.didDealDamage && e.stateTimer >= 0.03 && e.stateTimer <= 0.17) {
          const hitBox: Rect = {
            x: e.facing > 0 ? e.x - 4 : e.x - 46,
            y: e.y - 36,
            w: 50,
            h: 32,
          };
          if (rectsOverlap(hitBox, getEntityRect(p))) {
            e.didDealDamage = true;
            applyDamageToPlayer(sim, 18, e.x, true, e);
          }
        }
        if (e.stateTimer >= e.stateDuration) {
          e.state = 'recover';
          e.stateTimer = 0;
          e.stateDuration = 0.46;
          e.parryable = false;
          e.attackCooldown = 0.85;
        }
      } else if (e.state === 'recover') {
        e.vx *= Math.max(0, 1 - dt * 9);
        if (e.stateTimer >= e.stateDuration) {
          e.state = 'chase';
          e.stateTimer = 0;
        }
      }
    } else if (e.kind === 'inquisitor') {
      // Policy 2: Shielded Front & Heavy Overhead Cleave
      if (e.state === 'patrol' || e.state === 'idle') {
        e.vx = e.facing * 32;
        e.walkCycle += dt * 2.6;
        if (e.x <= e.patrolMinX) e.facing = 1;
        if (e.x >= e.patrolMaxX) e.facing = -1;
        if (dist < 240 && Math.abs(dy) < 80 && p.action !== 'dead') {
          e.state = 'chase';
          e.stateTimer = 0;
        }
      } else if (e.state === 'chase') {
        if (Math.abs(dx) > 12) e.facing = dx >= 0 ? 1 : -1;
        e.vx = e.facing * 48;
        e.walkCycle += dt * 3.6;
        if (Math.abs(dx) < 62 && Math.abs(dy) < 48 && e.attackCooldown <= 0 && activeRegularAttackers < 2) {
          e.state = 'windup';
          e.stateTimer = 0;
          e.stateDuration = 0.56;
          e.vx = 0;
          e.didDealDamage = false;
          activeRegularAttackers++;
        } else if (dist > 360) {
          e.state = 'patrol';
        }
      } else if (e.state === 'windup') {
        e.vx = 0;
        e.parryable = e.stateTimer >= e.stateDuration * 0.5;
        if (e.stateTimer >= e.stateDuration) {
          e.state = 'attack';
          e.stateTimer = 0;
          e.stateDuration = 0.28;
          e.vx = e.facing * 125;
          e.parryable = true;
          sim.slashArcs.push({
            x: e.x + e.facing * 22,
            y: e.y - 26,
            facing: e.facing,
            kind: 'enemy',
            life: 0.24,
            maxLife: 0.24,
            radiusX: 46,
            radiusY: 28,
            color: '#e8a246',
            accentColor: '#fff2cc',
          });
        }
      } else if (e.state === 'attack') {
        e.vx *= Math.max(0, 1 - dt * 7);
        if (!e.didDealDamage && e.stateTimer >= 0.04 && e.stateTimer <= 0.2) {
          const hitBox: Rect = {
            x: e.facing > 0 ? e.x - 4 : e.x - 58,
            y: e.y - 48,
            w: 62,
            h: 44,
          };
          if (rectsOverlap(hitBox, getEntityRect(p))) {
            e.didDealDamage = true;
            applyDamageToPlayer(sim, 26, e.x, true, e);
          }
        }
        if (e.stateTimer >= e.stateDuration) {
          e.state = 'recover';
          e.stateTimer = 0;
          e.stateDuration = 0.65;
          e.parryable = false;
          e.attackCooldown = 1.1;
        }
      } else if (e.state === 'recover') {
        e.vx *= Math.max(0, 1 - dt * 10);
        if (e.stateTimer >= e.stateDuration) {
          e.state = 'chase';
          e.stateTimer = 0;
        }
      }
    } else if (e.kind === 'bell_wraith') {
      // Policy 3: Floating Ranged Orbiter / Kiter
      e.walkCycle += dt * 4;
      const hoverY = e.homeY + Math.sin(sim.time * 2.8 + e.x * 0.02) * 14;
      e.y += (hoverY - e.y) * Math.min(1, dt * 4);
      e.facing = dx >= 0 ? 1 : -1;

      if (e.state === 'patrol' || e.state === 'idle') {
        e.vx = Math.sin(sim.time * 1.1) * 28;
        if (dist < 280 && p.action !== 'dead') {
          e.state = 'chase';
          e.stateTimer = 0;
        }
      } else if (e.state === 'chase' || e.state === 'retreat') {
        if (dist < 105) {
          // Kite away from player!
          e.state = 'retreat';
          e.vx = -e.facing * 72;
        } else if (dist > 205) {
          e.state = 'chase';
          e.vx = e.facing * 56;
        } else {
          e.vx *= Math.max(0, 1 - dt * 6);
        }
        if (dist < 260 && e.attackCooldown <= 0 && activeRegularAttackers < 2) {
          e.state = 'windup';
          e.stateTimer = 0;
          e.stateDuration = 0.62;
          e.vx = 0;
          activeRegularAttackers++;
        }
      } else if (e.state === 'windup') {
        e.vx *= 0.9;
        if (e.stateTimer >= e.stateDuration) {
          e.state = 'attack';
          e.stateTimer = 0;
          e.stateDuration = 0.26;
          // Fire 2 cursed bell-choir orbs toward player
          const angle = Math.atan2(p.y - 22 - (e.y - 22), p.x - e.x);
          for (const spread of [-0.14, 0.14]) {
            const a = angle + spread;
            sim.projectiles.push({
              id: `orb_${sim.time}_${spread}_${Math.random()}`,
              fromPlayer: false,
              kind: 'bell_orb',
              x: e.x + e.facing * 12,
              y: e.y - 24,
              vx: Math.cos(a) * 168,
              vy: Math.sin(a) * 168,
              radius: 7,
              damage: 16,
              poiseDamage: 12,
              life: 2.2,
              maxLife: 2.2,
              facing: e.facing,
              parryable: true,
              hitIds: [],
            });
          }
          addShockwave(sim, e.x, e.y - 24, 34, '#e8b95b', 2, 0.28);
        }
      } else if (e.state === 'attack') {
        if (e.stateTimer >= e.stateDuration) {
          e.state = 'chase';
          e.stateTimer = 0;
          e.attackCooldown = 1.65;
        }
      }
      e.x += e.vx * dt;
      e.x = Math.max(e.patrolMinX, Math.min(e.patrolMaxX, e.x));
      continue; // Bell-Wraith floats, skips ground gravity
    } else if (e.kind === 'wheel_penitent') {
      // Policy 4: Line-of-Sight High-Speed Wheel Charger
      if (e.state === 'patrol' || e.state === 'idle') {
        e.vx = 0;
        if (Math.abs(dx) < 275 && Math.abs(dy) < 42 && p.action !== 'dead' && e.attackCooldown <= 0) {
          e.facing = dx >= 0 ? 1 : -1;
          e.state = 'windup';
          e.stateTimer = 0;
          e.stateDuration = 0.56;
          e.didDealDamage = false;
        }
      } else if (e.state === 'windup') {
        e.vx = 0;
        e.walkCycle += dt * 16; // Revving wheel spin!
        e.parryable = true;
        if (e.stateTimer >= e.stateDuration) {
          e.state = 'attack';
          e.stateTimer = 0;
          e.stateDuration = 1.05;
          e.vx = e.facing * 245;
          e.parryable = true;
          addShockwave(sim, e.x, e.y - 18, 28, '#e88b42', 2, 0.24);
        }
      } else if (e.state === 'attack') {
        e.vx = e.facing * 245;
        e.walkCycle += dt * 22;
        if (!e.didDealDamage && rectsOverlap(getEntityRect(e), getEntityRect(p))) {
          e.didDealDamage = true;
          const res = applyDamageToPlayer(sim, 24, e.x, true, e);
          if (res.outcome === 'parried') continue;
        }
        if (e.x <= e.patrolMinX + 4 || e.x >= e.patrolMaxX - 4 || e.stateTimer >= e.stateDuration) {
          e.state = 'recover';
          e.stateTimer = 0;
          e.stateDuration = 0.85;
          e.vx = -e.facing * 50;
          e.parryable = false;
          e.attackCooldown = 1.25;
          sim.trauma = Math.min(1, sim.trauma + 0.18);
        }
      } else if (e.state === 'recover') {
        e.vx *= Math.max(0, 1 - dt * 6);
        if (e.stateTimer >= e.stateDuration) {
          e.state = 'patrol';
          e.stateTimer = 0;
        }
      } else if (e.state === 'chase') {
        e.state = 'patrol';
      }
    }

    // Apply gravity & collision for grounded enemies
    e.vy = Math.min(MAX_FALL_SPEED, e.vy + GRAVITY * dt);
    const col = resolveEntityTileCollision(e, room, sim.flags, dt);
    if (col.hitWall && e.kind === 'wheel_penitent' && e.state === 'attack') {
      e.state = 'recover';
      e.stateTimer = 0;
      e.stateDuration = 0.9;
      e.parryable = false;
      e.attackCooldown = 1.2;
      sim.trauma = Math.min(1, sim.trauma + 0.22);
    }
  }
}

function chooseBossPattern(e: EnemyEntity, dist: number): BossPattern {
  const roll = Math.random();
  if (e.bossPhase === 2) {
    if (dist < 110) {
      return roll < 0.55 ? 'combo_cleave' : 'judgment_slam';
    }
    if (roll < 0.34) return 'sanctified_dash';
    if (roll < 0.68) return 'penance_pillars';
    return 'ember_choir';
  }
  if (dist < 105) {
    return roll < 0.65 ? 'cleave' : 'judgment_slam';
  }
  if (roll < 0.48) return 'judgment_slam';
  return 'ember_choir';
}

function updateBossAI(
  sim: SimulationState,
  e: EnemyEntity,
  dt: number,
  dx: number,
  dist: number
): void {
  const p = sim.player;
  const phaseSpeed = e.bossPhase === 2 ? 1.22 : 1.0;

  if (e.state === 'chase' || e.state === 'idle') {
    e.facing = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) > 78) {
      e.vx = e.facing * 72 * phaseSpeed;
      e.walkCycle += dt * 4.2 * phaseSpeed;
    } else {
      e.vx *= Math.max(0, 1 - dt * 8);
    }

    if (e.attackCooldown <= 0 && p.action !== 'dead') {
      e.bossPattern = chooseBossPattern(e, dist);
      e.bossComboCount = e.bossPattern === 'combo_cleave' ? 2 : 1;
      e.state = 'windup';
      e.stateTimer = 0;
      e.didDealDamage = false;

      if (e.bossPattern === 'cleave' || e.bossPattern === 'combo_cleave') {
        e.stateDuration = 0.58 / phaseSpeed;
      } else if (e.bossPattern === 'judgment_slam') {
        e.stateDuration = 0.55 / phaseSpeed;
      } else if (e.bossPattern === 'ember_choir') {
        e.stateDuration = 0.62 / phaseSpeed;
      } else if (e.bossPattern === 'sanctified_dash') {
        e.stateDuration = 0.52;
      } else if (e.bossPattern === 'penance_pillars') {
        e.stateDuration = 0.68;
        // Spawn 4 telegraphed sacred pillars across arena!
        const baseSpots = [
          p.x,
          Math.max(110, Math.min(770, p.x - 125)),
          Math.max(110, Math.min(770, p.x + 125)),
          Math.max(110, Math.min(770, e.x + e.facing * 210)),
        ];
        for (const px of baseSpots) {
          sim.pillars.push({
            x: px,
            y: 23 * TILE_SIZE,
            w: 36,
            h: 260,
            timer: 0,
            telegraphDuration: 0.78,
            activeDuration: 0.34,
            didHit: false,
          });
        }
      }
      e.vx = 0;
    }
  } else if (e.state === 'windup') {
    e.vx *= Math.max(0, 1 - dt * 8);
    e.parryable =
      (e.bossPattern === 'cleave' ||
        e.bossPattern === 'combo_cleave' ||
        e.bossPattern === 'sanctified_dash') &&
      e.stateTimer >= e.stateDuration * 0.45;

    if (e.stateTimer >= e.stateDuration) {
      e.state = 'attack';
      e.stateTimer = 0;
      e.didDealDamage = false;

      if (e.bossPattern === 'cleave' || e.bossPattern === 'combo_cleave') {
        e.stateDuration = 0.3;
        e.vx = e.facing * 175;
        e.parryable = true;
        sim.slashArcs.push({
          x: e.x + e.facing * 32,
          y: e.y - 42,
          facing: e.facing,
          kind: 'boss',
          life: 0.28,
          maxLife: 0.28,
          radiusX: 78,
          radiusY: 44,
          color: e.bossPhase === 2 ? '#e83b4a' : '#e8a848',
          accentColor: '#fff2cc',
        });
        pushEvent(sim, { type: 'heavy_swing', x: e.x + e.facing * 30, y: e.y - 42, dir: e.facing });
      } else if (e.bossPattern === 'judgment_slam') {
        e.stateDuration = 0.62;
        e.vy = -275;
        e.vx = Math.max(-180, Math.min(180, dx * 1.1));
        e.parryable = false;
      } else if (e.bossPattern === 'sanctified_dash') {
        e.stateDuration = 0.36;
        e.vx = e.facing * 380;
        e.parryable = true;
        addShockwave(sim, e.x, e.y - 40, 48, '#e85258', 3, 0.3);
        pushEvent(sim, { type: 'dash', x: e.x, y: e.y - 40, dir: e.facing });
      } else if (e.bossPattern === 'ember_choir') {
        e.stateDuration = 0.34;
        const count = e.bossPhase === 2 ? 4 : 3;
        const baseAngle = Math.atan2(p.y - 24 - (e.y - 54), p.x - e.x);
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) / 2) * 0.22;
          const a = baseAngle + offset;
          sim.projectiles.push({
            id: `boss_orb_${sim.time}_${i}_${Math.random()}`,
            fromPlayer: false,
            kind: 'boss_ember',
            x: e.x + e.facing * 20,
            y: e.y - 56,
            vx: Math.cos(a) * 195,
            vy: Math.sin(a) * 195,
            radius: 9,
            damage: 20,
            poiseDamage: 18,
            life: 2.5,
            maxLife: 2.5,
            facing: e.facing,
            parryable: true,
            hitIds: [],
          });
        }
        addShockwave(sim, e.x, e.y - 56, 56, '#f2b84b', 3, 0.36);
      } else if (e.bossPattern === 'penance_pillars') {
        e.stateDuration = 0.55;
        addShockwave(sim, e.x, e.y - 44, 72, '#e84855', 3, 0.42);
      }
    }
  } else if (e.state === 'attack') {
    if (e.bossPattern === 'cleave' || e.bossPattern === 'combo_cleave') {
      e.vx *= Math.max(0, 1 - dt * 6.5);
      if (!e.didDealDamage && e.stateTimer >= 0.04 && e.stateTimer <= 0.22) {
        const box: Rect = {
          x: e.facing > 0 ? e.x - 10 : e.x - 92,
          y: e.y - 76,
          w: 102,
          h: 68,
        };
        if (rectsOverlap(box, getEntityRect(p))) {
          e.didDealDamage = true;
          const res = applyDamageToPlayer(sim, e.bossPhase === 2 ? 28 : 24, e.x, true, e);
          if (res.outcome === 'parried') return;
        }
      }
      if (e.stateTimer >= e.stateDuration) {
        if (e.bossPattern === 'combo_cleave' && e.bossComboCount > 1) {
          e.bossComboCount -= 1;
          e.facing = dx >= 0 ? 1 : -1;
          e.state = 'windup';
          e.stateTimer = 0;
          e.stateDuration = 0.34;
          e.didDealDamage = false;
        } else {
          enterBossRecovery(e, 0.65 / phaseSpeed);
        }
      }
    } else if (e.bossPattern === 'judgment_slam') {
      if (e.grounded && e.stateTimer > 0.14) {
        if (!e.didDealDamage) {
          e.didDealDamage = true;
          sim.trauma = Math.min(1, sim.trauma + 0.62);
          addShockwave(sim, e.x, e.y - 8, 95, '#f0b85c', 3.5, 0.44);
          pushEvent(sim, { type: 'boss_slam', x: e.x, y: e.y });
          // Direct slam check
          if (Math.abs(p.x - e.x) < 62 && Math.abs(p.y - e.y) < 38) {
            applyDamageToPlayer(sim, 30, e.x, false, e);
          }
          // Dual creeping ground shockwave spikes!
          for (const dir of [-1, 1] as const) {
            sim.projectiles.push({
              id: `spike_${sim.time}_${dir}_${Math.random()}`,
              fromPlayer: false,
              kind: 'stone_spike',
              x: e.x + dir * 24,
              y: e.y - 12,
              vx: dir * (e.bossPhase === 2 ? 230 : 185),
              vy: 0,
              radius: 14,
              damage: 20,
              poiseDamage: 20,
              life: 1.5,
              maxLife: 1.5,
              facing: dir,
              parryable: false,
              hitIds: [],
            });
          }
        }
        enterBossRecovery(e, 0.72 / phaseSpeed);
      } else if (e.stateTimer >= e.stateDuration + 0.4) {
        enterBossRecovery(e, 0.6);
      }
    } else if (e.bossPattern === 'sanctified_dash') {
      e.vx = e.facing * 380;
      if (Math.floor(e.stateTimer * 38) !== Math.floor((e.stateTimer - dt) * 38)) {
        sim.afterimages.push({
          x: e.x,
          y: e.y,
          facing: e.facing,
          action: 'boss_dash',
          tint: '#e8a848',
          life: 0.28,
          maxLife: 0.28,
        });
      }
      if (!e.didDealDamage && rectsOverlap(getEntityRect(e), getEntityRect(p))) {
        e.didDealDamage = true;
        const res = applyDamageToPlayer(sim, 26, e.x, true, e);
        if (res.outcome === 'parried') return;
      }
      if (e.stateTimer >= e.stateDuration) {
        enterBossRecovery(e, 0.62);
      }
    } else {
      if (e.stateTimer >= e.stateDuration) {
        enterBossRecovery(e, 0.75 / phaseSpeed);
      }
    }
  } else if (e.state === 'recover') {
    e.vx *= Math.max(0, 1 - dt * 8);
    if (e.stateTimer >= e.stateDuration) {
      e.state = 'chase';
      e.stateTimer = 0;
      e.attackCooldown = e.bossPhase === 2 ? 0.65 : 1.05;
    }
  }
}

function enterBossRecovery(e: EnemyEntity, duration: number): void {
  e.state = 'recover';
  e.stateTimer = 0;
  e.stateDuration = duration;
  e.parryable = false;
  e.vx *= 0.25;
}

function updateProjectilesAndPillars(sim: SimulationState, dt: number): void {
  const room = ROOMS[sim.currentRoomId];
  const pRect = getEntityRect(sim.player);

  for (let i = sim.projectiles.length - 1; i >= 0; i--) {
    const pr = sim.projectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;

    // Wall check for non-piercing projectiles
    const tx = Math.floor(pr.x / TILE_SIZE);
    const ty = Math.floor(pr.y / TILE_SIZE);
    if (pr.kind !== 'blood_wave' && pr.kind !== 'stone_spike' && isSolidTile(getTileAt(room, tx, ty, sim.flags))) {
      pr.life = 0;
    }

    const box: Rect = {
      x: pr.x - pr.radius,
      y: pr.y - pr.radius,
      w: pr.radius * 2,
      h: pr.radius * 2,
    };

    if (pr.fromPlayer) {
      for (const e of sim.enemies) {
        if (e.state === 'dying' || e.state === 'dead') continue;
        if (pr.hitIds.includes(e.id)) continue;
        if (rectsOverlap(box, getEntityRect(e))) {
          pr.hitIds.push(e.id);
          applyDamageToEnemy(sim, e, pr.damage, pr.poiseDamage, pr.facing, {
            guardBreak: true,
            isHeavy: true,
            isSpell: true,
          });
        }
      }
    } else {
      if (rectsOverlap(box, pRect)) {
        const res = applyDamageToPlayer(sim, pr.damage, pr.x, pr.parryable);
        if (res.outcome === 'parried') {
          // Deflect projectile back at enemies!
          pr.fromPlayer = true;
          pr.vx = -pr.vx * 1.45;
          pr.vy = -pr.vy * 1.45;
          pr.facing = (pr.vx >= 0 ? 1 : -1) as 1 | -1;
          pr.damage = Math.round(pr.damage * 2.2);
          pr.life = 1.6;
        } else if (res.outcome === 'hit') {
          pr.life = 0;
        }
      }
    }

    if (pr.life <= 0) {
      sim.projectiles.splice(i, 1);
    }
  }

  // Boss Sacred Pillars of Penance
  for (let i = sim.pillars.length - 1; i >= 0; i--) {
    const pil = sim.pillars[i];
    pil.timer += dt;
    if (pil.timer >= pil.telegraphDuration && pil.timer < pil.telegraphDuration + pil.activeDuration) {
      if (pil.timer - dt < pil.telegraphDuration) {
        sim.trauma = Math.min(1, sim.trauma + 0.28);
        addShockwave(sim, pil.x, pil.y - 6, 42, '#f2c15a', 2.5, 0.3);
        pushEvent(sim, { type: 'boss_slam', x: pil.x, y: pil.y });
      }
      if (!pil.didHit) {
        const box: Rect = {
          x: pil.x - pil.w / 2,
          y: pil.y - pil.h,
          w: pil.w,
          h: pil.h,
        };
        if (rectsOverlap(box, pRect)) {
          pil.didHit = true;
          applyDamageToPlayer(sim, 24, pil.x, false);
        }
      }
    }
    if (pil.timer >= pil.telegraphDuration + pil.activeDuration) {
      sim.pillars.splice(i, 1);
    }
  }
}

function updateVfxLists(sim: SimulationState, dt: number): void {
  for (let i = sim.slashArcs.length - 1; i >= 0; i--) {
    sim.slashArcs[i].life -= dt;
    if (sim.slashArcs[i].life <= 0) sim.slashArcs.splice(i, 1);
  }
  for (let i = sim.shockwaves.length - 1; i >= 0; i--) {
    const s = sim.shockwaves[i];
    s.life -= dt;
    const t = 1 - Math.max(0, s.life / s.maxLife);
    s.radius = 4 + (s.maxRadius - 4) * (1 - Math.pow(1 - t, 3));
    if (s.life <= 0) sim.shockwaves.splice(i, 1);
  }
  for (let i = sim.afterimages.length - 1; i >= 0; i--) {
    sim.afterimages[i].life -= dt;
    if (sim.afterimages[i].life <= 0) sim.afterimages.splice(i, 1);
  }
  for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
    const ft = sim.floatingTexts[i];
    ft.life -= dt;
    ft.y += ft.vy * dt;
    ft.vy *= Math.max(0, 1 - dt * 3.5);
    if (ft.life <= 0) sim.floatingTexts.splice(i, 1);
  }
}

export function stepSimulation(
  sim: SimulationState,
  input: InputSnapshot,
  rawDt: number
): CombatEvent[] {
  sim.events = [];
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  // Real-time visual timers tick even during hitstop
  sim.time += dt;
  sim.trauma = Math.max(0, sim.trauma - dt * 1.85);
  sim.screenFlashTimer = Math.max(0, sim.screenFlashTimer - dt);
  sim.roomBannerTimer = Math.max(0, sim.roomBannerTimer - dt);
  if (sim.bannerAlert) {
    sim.bannerAlert.timer -= dt;
    if (sim.bannerAlert.timer <= 0) sim.bannerAlert = null;
  }

  // Title screen ambient world animation (Penitent kneeling in Courtyard)
  if (sim.phase === 'title') {
    updateCapePhysics(sim.player, dt, sim.time);
    return sim.events;
  }

  if (sim.phase !== 'playing' || sim.activeModal.kind !== 'none') {
    return sim.events;
  }

  // Pending room transition fade
  if (sim.pendingRoomTransition) {
    sim.roomTransitionAlpha = Math.min(1, sim.roomTransitionAlpha + dt * 5.2);
    if (sim.roomTransitionAlpha >= 1) {
      const tr = sim.pendingRoomTransition;
      sim.pendingRoomTransition = null;
      transitionToRoomImmediate(sim, tr.roomId, tr.spawnX, tr.spawnY, tr.facing);
    }
    return sim.events;
  } else if (sim.roomTransitionAlpha > 0) {
    sim.roomTransitionAlpha = Math.max(0, sim.roomTransitionAlpha - dt * 4.5);
  }

  // Sim-level hitstop freezes actors while camera shake & flash keep ticking
  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    return sim.events;
  }

  let timeScale = 1;
  if (sim.slowMoTimer > 0) {
    sim.slowMoTimer = Math.max(0, sim.slowMoTimer - dt);
    timeScale = sim.slowMoScale;
  }

  const simDt = dt * timeScale;
  sim.flags.runTime += simDt;

  if (sim.comboResetTimer > 0) {
    sim.comboResetTimer -= simDt;
    if (sim.comboResetTimer <= 0) sim.comboCount = 0;
  }

  updatePlayer(sim, input, simDt);
  updateEnemies(sim, simDt);
  updateProjectilesAndPillars(sim, simDt);
  updateVfxLists(sim, simDt);

  return sim.events;
}

export function buildHudSnapshot(sim: SimulationState, muted: boolean): HudSnapshot {
  const room = ROOMS[sim.currentRoomId];
  const boss = sim.enemies.find((e) => e.isBoss && e.state !== 'dead') ?? null;
  const nearby = findNearbyInteractable(sim);
  return {
    phase: sim.phase,
    roomId: sim.currentRoomId,
    roomName: room.name,
    roomSubtitle: room.subtitle,
    roomBannerTimer: sim.roomBannerTimer,
    hp: Math.round(sim.player.hp),
    maxHp: Math.round(sim.player.maxHp),
    hpTrail: Math.round(sim.player.hpTrail),
    stamina: Math.round(sim.player.stamina),
    maxStamina: Math.round(sim.player.maxStamina),
    fervour: Math.round(sim.player.fervour),
    maxFervour: Math.round(sim.player.maxFervour),
    flasks: sim.player.flasks,
    maxFlasks: sim.player.maxFlasks,
    tears: Math.round(sim.player.tears),
    bladeLevel: sim.player.bladeLevel,
    vitalityLevel: sim.player.vitalityLevel,
    relics: [...sim.flags.collectedRelics],
    riposteReady: sim.player.riposteTargetId !== null && sim.player.riposteWindowTimer > 0,
    comboCount: sim.comboCount,
    nearbyInteractable: nearby ? { title: nearby.title, kind: nearby.kind } : null,
    boss: boss
      ? {
          name: boss.name,
          subtitle: boss.bossPhase === 2 ? 'The Miracle Awakened' : 'Warden of the Sunken Reliquary',
          hp: Math.round(boss.hp),
          maxHp: Math.round(boss.maxHp),
          hpTrail: Math.round(boss.hpTrail),
          poise: Math.round(boss.poise),
          maxPoise: Math.round(boss.maxPoise),
          phase: boss.bossPhase,
          active: sim.bossActive,
        }
      : null,
    activeModal: { ...sim.activeModal },
    flags: {
      ...sim.flags,
      discoveredRooms: [...sim.flags.discoveredRooms],
      collectedRelics: [...sim.flags.collectedRelics],
      activatedShrines: [...sim.flags.activatedShrines],
    },
    guilt: sim.guilt ? { ...sim.guilt } : null,
    muted,
    bannerAlert: sim.bannerAlert ? { ...sim.bannerAlert } : null,
  };
}
