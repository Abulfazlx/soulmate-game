import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyDamageToEnemy,
  applyDamageToPlayer,
  createEnemyFromSpawn,
  createInitialSimulation,
  stepSimulation,
  transitionToRoomImmediate,
} from './combat';
import { InputSnapshot } from './types';
import { TILE_SIZE } from './worldData';

function idleInput(overrides: Partial<InputSnapshot> = {}): InputSnapshot {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    jumpJustPressed: false,
    jumpJustReleased: false,
    attackJustPressed: false,
    heavyJustPressed: false,
    parryJustPressed: false,
    dashJustPressed: false,
    prayerJustPressed: false,
    healJustPressed: false,
    interactJustPressed: false,
    ...overrides,
  };
}

test('player 3-hit light combo chains attack1 -> attack2 -> attack3', () => {
  const sim = createInitialSimulation(true);
  // First swing
  stepSimulation(sim, idleInput({ attackJustPressed: true }), 0.016);
  assert.equal(sim.player.action, 'attack1');
  assert.equal(sim.player.comboStep, 1);

  // Advance past cancel window (62% of 0.27s = 0.168s)
  for (let i = 0; i < 12; i++) stepSimulation(sim, idleInput(), 0.016);
  stepSimulation(sim, idleInput({ attackJustPressed: true }), 0.016);
  assert.equal(sim.player.action, 'attack2');
  assert.equal(sim.player.comboStep, 2);

  for (let i = 0; i < 13; i++) stepSimulation(sim, idleInput(), 0.016);
  stepSimulation(sim, idleInput({ attackJustPressed: true }), 0.016);
  assert.equal(sim.player.action, 'attack3');
  assert.equal(sim.player.comboStep, 3);
});

test('Shielded Inquisitor blocks frontal light hits, but Heavy Guard-Break Thrust pierces shield', () => {
  const sim = createInitialSimulation(true);
  const inq = createEnemyFromSpawn({
    id: 'test_inq',
    kind: 'inquisitor',
    x: 220,
    y: 23 * TILE_SIZE,
    patrolMinX: 180,
    patrolMaxX: 300,
    facing: -1, // facing left toward player
  });
  sim.enemies = [inq];

  // Frontal light attack (knockDir = +1 hitting enemy facing -1)
  const blocked = applyDamageToEnemy(sim, inq, 24, 20, 1, { guardBreak: false });
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.dealt, 0);
  assert.equal(inq.hp, inq.maxHp);

  // Heavy guard-breaking thrust pierces shield!
  const pierced = applyDamageToEnemy(sim, inq, 48, 68, 1, { guardBreak: true, isHeavy: true });
  assert.equal(pierced.blocked, false);
  assert.ok(pierced.dealt > 0);
  assert.ok(inq.hp < inq.maxHp);
});

test('timed Parry deflects parryable strike, staggers attacker, and opens Riposte window', () => {
  const sim = createInitialSimulation(true);
  const flag = createEnemyFromSpawn({
    id: 'test_flag',
    kind: 'flagellant',
    x: sim.player.x + 28,
    y: sim.player.y,
    patrolMinX: 100,
    patrolMaxX: 300,
    facing: -1,
  });
  sim.enemies = [flag];

  // Trigger Parry
  stepSimulation(sim, idleInput({ parryJustPressed: true }), 0.016);
  assert.equal(sim.player.action, 'parry');

  // Incoming parryable attack from the right while player faces right
  const res = applyDamageToPlayer(sim, 20, flag.x, true, flag);
  assert.equal(res.outcome, 'parried');
  assert.equal(sim.player.action, 'parry_success');
  assert.equal(flag.state, 'staggered');
  assert.equal(flag.staggeredByParry, true);
  assert.equal(sim.player.riposteTargetId, flag.id);
  assert.equal(sim.flags.parries, 1);
});

test('Blood Prayer consumes Fervour and spawns piercing blood_wave projectile', () => {
  const sim = createInitialSimulation(true);
  sim.player.fervour = 50;
  stepSimulation(sim, idleInput({ prayerJustPressed: true }), 0.016);
  assert.equal(sim.player.action, 'prayer_cast');
  assert.equal(sim.player.fervour, 15);
  assert.equal(sim.projectiles.length, 1);
  assert.equal(sim.projectiles[0].kind, 'blood_wave');
  assert.equal(sim.projectiles[0].fromPlayer, true);
});

test('lethal damage reaches 0 HP, drops Guilt Effigy, and transitions to gameover', () => {
  const sim = createInitialSimulation(true);
  sim.player.tears = 175;
  sim.player.hp = 15;

  const res = applyDamageToPlayer(sim, 30, sim.player.x + 20, false);
  assert.equal(res.outcome, 'hit');
  assert.equal(sim.player.hp, 0);
  assert.equal(sim.player.action, 'dead');
  assert.equal(sim.player.tears, 0);
  assert.ok(sim.guilt !== null);
  assert.equal(sim.guilt?.tears, 175);

  // Advance dead timer past 0.85s beat -> gameover state
  for (let i = 0; i < 65; i++) {
    stepSimulation(sim, idleInput(), 0.03);
  }
  assert.equal(sim.phase, 'gameover');
});

test('Archdeacon Malakor shifts from Phase 1 to Phase 2 at <= 50% HP and triggers victory when defeated', () => {
  const sim = createInitialSimulation(true);
  transitionToRoomImmediate(sim, 'nave', 180, 23 * TILE_SIZE, 1);
  const boss = sim.enemies.find((e) => e.isBoss);
  assert.ok(boss);
  assert.equal(boss.bossPhase, 1);

  // Drop boss below 50% HP
  applyDamageToEnemy(sim, boss, boss.maxHp * 0.55, 20, 1, { isHeavy: true });
  assert.equal(boss.bossPhase, 2);
  assert.equal(boss.state, 'phase_shift');

  // Finish phase shift
  for (let i = 0; i < 40; i++) stepSimulation(sim, idleInput(), 0.04);
  assert.notEqual(boss.state, 'phase_shift');

  // Deal lethal damage to boss
  applyDamageToEnemy(sim, boss, boss.hp + 50, 50, 1, { isHeavy: true });
  assert.equal(boss.state, 'dying');
  assert.equal(sim.flags.bossDefeated, true);

  // Let dying transition finish -> victory phase
  for (let i = 0; i < 120; i++) stepSimulation(sim, idleInput(), 0.04);
  assert.equal(sim.phase, 'victory');
});
