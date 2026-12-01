export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover' | 'victory';

export type RoomId =
  | 'courtyard'
  | 'ossuary'
  | 'cloister'
  | 'bridge'
  | 'vestibule'
  | 'nave';

export type BiomeType = 'courtyard' | 'ossuary' | 'cloister' | 'bridge' | 'vestibule' | 'nave';

export type TileKind = 0 | 1 | 2 | 3 | 4;
// 0 = air, 1 = solid stone, 2 = one-way stone ledge/platform, 3 = iron spikes hazard, 4 = portcullis gate

export type PlayerAction =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'up_attack'
  | 'heavy_charge'
  | 'heavy_thrust'
  | 'plunge'
  | 'plunge_land'
  | 'parry'
  | 'parry_success'
  | 'riposte'
  | 'dash'
  | 'prayer_cast'
  | 'heal'
  | 'kneel'
  | 'hurt'
  | 'dead';

export type EnemyKind =
  | 'flagellant'
  | 'inquisitor'
  | 'bell_wraith'
  | 'wheel_penitent'
  | 'archdeacon';

export type EnemyState =
  | 'idle'
  | 'patrol'
  | 'chase'
  | 'retreat'
  | 'windup'
  | 'attack'
  | 'recover'
  | 'staggered'
  | 'phase_shift'
  | 'dying'
  | 'dead';

export type BossPattern =
  | 'cleave'
  | 'combo_cleave'
  | 'judgment_slam'
  | 'ember_choir'
  | 'sanctified_dash'
  | 'penance_pillars';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoomDoor {
  id: string;
  x: number; // tile x
  y: number; // tile y
  w: number; // tile width
  h: number; // tile height
  targetRoom: RoomId;
  spawnX: number; // pixel x in target room
  spawnY: number; // pixel y in target room
  facing: 1 | -1;
  requiresFlag?: string;
  label: string;
}

export interface InteractableDef {
  id: string;
  kind: 'shrine' | 'lore' | 'lever' | 'relic' | 'altar' | 'boss_gate';
  x: number; // pixel center x
  y: number; // pixel feet y
  title: string;
  subtitle?: string;
  loreText?: string;
  relicId?: string;
  relicEffect?: string;
  targetFlag?: string;
  shrineIndex?: number;
}

export interface PropDef {
  kind:
    | 'angel_statue'
    | 'hanging_cage'
    | 'brazier'
    | 'candelabra'
    | 'stained_glass'
    | 'rose_window'
    | 'skull_niche'
    | 'arch_pillar'
    | 'chain'
    | 'fallen_pilgrim'
    | 'blood_altar'
    | 'banner';
  x: number;
  y: number;
  h?: number;
  tint?: string;
}

export interface EnemySpawnDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
  facing?: 1 | -1;
}

export interface RoomDef {
  id: RoomId;
  name: string;
  subtitle: string;
  biome: BiomeType;
  widthTiles: number;
  heightTiles: number;
  grid: TileKind[][];
  doors: RoomDoor[];
  interactables: InteractableDef[];
  props: PropDef[];
  enemies: EnemySpawnDef[];
  mapPos: { x: number; y: number; w: number; h: number };
  mapConnections: { to: RoomId; requiresFlag?: string }[];
  isBossRoom?: boolean;
}

export interface CapeNode {
  x: number;
  y: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  attackBufferTimer: number;
  dashBufferTimer: number;
  parryBufferTimer: number;
  hp: number;
  maxHp: number;
  hpTrail: number;
  stamina: number;
  maxStamina: number;
  staminaRegenDelay: number;
  fervour: number;
  maxFervour: number;
  flasks: number;
  maxFlasks: number;
  tears: number;
  bladeLevel: number;
  vitalityLevel: number;
  action: PlayerAction;
  actionTimer: number;
  actionDuration: number;
  comboStep: 0 | 1 | 2 | 3;
  comboWindowTimer: number;
  attackHitIds: string[];
  dashCooldown: number;
  parryCooldown: number;
  invulnTimer: number;
  hitFlashTimer: number;
  riposteTargetId: string | null;
  riposteWindowTimer: number;
  walkCycle: number;
  squashX: number;
  squashY: number;
  cape: CapeNode[];
  deadTimer: number;
}

export interface EnemyEntity {
  id: string;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  hp: number;
  maxHp: number;
  hpTrail: number;
  poise: number;
  maxPoise: number;
  tearsReward: number;
  state: EnemyState;
  stateTimer: number;
  stateDuration: number;
  attackCooldown: number;
  hitFlashTimer: number;
  walkCycle: number;
  patrolMinX: number;
  patrolMaxX: number;
  homeY: number;
  shieldedFront: boolean;
  parryable: boolean;
  didDealDamage: boolean;
  isBoss: boolean;
  bossPhase: 1 | 2;
  bossPattern: BossPattern;
  bossComboCount: number;
  squashX: number;
  squashY: number;
  knockbackResist: number;
  staggeredByParry: boolean;
  deathAlpha: number;
}

export interface Projectile {
  id: string;
  fromPlayer: boolean;
  kind: 'bell_orb' | 'boss_ember' | 'blood_wave' | 'stone_spike';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  poiseDamage: number;
  life: number;
  maxLife: number;
  facing: 1 | -1;
  parryable: boolean;
  hitIds: string[];
}

export interface PenancePillar {
  x: number;
  y: number;
  w: number;
  h: number;
  timer: number;
  telegraphDuration: number;
  activeDuration: number;
  didHit: boolean;
}

export interface SlashArc {
  x: number;
  y: number;
  facing: 1 | -1;
  kind: 'light1' | 'light2' | 'light3' | 'up' | 'heavy' | 'plunge' | 'riposte' | 'enemy' | 'boss';
  life: number;
  maxLife: number;
  radiusX: number;
  radiusY: number;
  color: string;
  accentColor: string;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  action: PlayerAction | 'boss_dash';
  tint: string;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface GuiltEffigy {
  roomId: RoomId;
  x: number;
  y: number;
  tears: number;
}

export interface RelicItem {
  id: string;
  name: string;
  description: string;
}

export interface WorldFlags {
  cloisterShortcutOpen: boolean;
  bossDefeated: boolean;
  discoveredRooms: RoomId[];
  collectedRelics: string[];
  activatedShrines: RoomId[];
  lastShrineRoom: RoomId;
  lastShrineX: number;
  lastShrineY: number;
  kills: number;
  parries: number;
  deaths: number;
  damageTaken: number;
  runTime: number;
}

export interface InputSnapshot {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
  attackJustPressed: boolean;
  heavyJustPressed: boolean;
  parryJustPressed: boolean;
  dashJustPressed: boolean;
  prayerJustPressed: boolean;
  healJustPressed: boolean;
  interactJustPressed: boolean;
}

export interface ActiveModal {
  kind: 'none' | 'guide' | 'lore' | 'shrine' | 'map' | 'relic';
  title?: string;
  subtitle?: string;
  body?: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  roomId: RoomId;
  roomName: string;
  roomSubtitle: string;
  roomBannerTimer: number;
  hp: number;
  maxHp: number;
  hpTrail: number;
  stamina: number;
  maxStamina: number;
  fervour: number;
  maxFervour: number;
  flasks: number;
  maxFlasks: number;
  tears: number;
  bladeLevel: number;
  vitalityLevel: number;
  relics: string[];
  riposteReady: boolean;
  comboCount: number;
  nearbyInteractable: { title: string; kind: InteractableDef['kind'] } | null;
  boss: {
    name: string;
    subtitle: string;
    hp: number;
    maxHp: number;
    hpTrail: number;
    poise: number;
    maxPoise: number;
    phase: 1 | 2;
    active: boolean;
  } | null;
  activeModal: ActiveModal;
  flags: WorldFlags;
  guilt: GuiltEffigy | null;
  muted: boolean;
  bannerAlert: { title: string; subtitle: string; color: string; timer: number } | null;
}

export interface CombatEvent {
  type:
    | 'swing'
    | 'heavy_swing'
    | 'hit_light'
    | 'hit_heavy'
    | 'shield_block'
    | 'parry_swing'
    | 'parry_success'
    | 'riposte'
    | 'dash'
    | 'jump'
    | 'land'
    | 'plunge_slam'
    | 'prayer'
    | 'heal'
    | 'player_hurt'
    | 'enemy_die'
    | 'boss_phase2'
    | 'boss_slam'
    | 'boss_die'
    | 'shrine'
    | 'lever'
    | 'relic'
    | 'step'
    | 'player_die';
  x: number;
  y: number;
  dir?: number;
  heavy?: boolean;
}

export interface SimulationState {
  phase: GamePhase;
  currentRoomId: RoomId;
  player: PlayerState;
  enemies: EnemyEntity[];
  projectiles: Projectile[];
  pillars: PenancePillar[];
  slashArcs: SlashArc[];
  shockwaves: ShockwaveRing[];
  afterimages: Afterimage[];
  floatingTexts: FloatingText[];
  flags: WorldFlags;
  guilt: GuiltEffigy | null;
  hitstopTimer: number;
  slowMoTimer: number;
  slowMoScale: number;
  screenFlashTimer: number;
  screenFlashColor: string;
  trauma: number;
  bossActive: boolean;
  bossIntroTimer: number;
  roomTransitionAlpha: number;
  roomBannerTimer: number;
  bannerAlert: { title: string; subtitle: string; color: string; timer: number } | null;
  pendingRoomTransition: {
    roomId: RoomId;
    spawnX: number;
    spawnY: number;
    facing: 1 | -1;
  } | null;
  activeModal: ActiveModal;
  comboCount: number;
  comboResetTimer: number;
  time: number;
  events: CombatEvent[];
}
