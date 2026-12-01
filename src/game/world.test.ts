import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialSimulation,
  respawnAtLastShrine,
  restAtShrine,
  stepSimulation,
  transitionToRoomImmediate,
  triggerInteraction,
  upgradeBlade,
} from './combat';
import { InputSnapshot, RoomId } from './types';
import { ROOMS, TILE_SIZE } from './worldData';

const EMPTY_INPUT: InputSnapshot = {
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
};

test('all 6 cathedral rooms have rectangular grids and valid door targets', () => {
  const roomIds = Object.keys(ROOMS) as RoomId[];
  assert.equal(roomIds.length, 6);

  for (const rid of roomIds) {
    const room = ROOMS[rid];
    assert.equal(room.grid.length, room.heightTiles);
    for (const row of room.grid) {
      assert.equal(row.length, room.widthTiles);
    }
    for (const door of room.doors) {
      assert.ok(ROOMS[door.targetRoom], `Door ${door.id} points to invalid room ${door.targetRoom}`);
    }
  }
});

test('Cloister lever unlocks Courtyard shortcut and persists across Shrine rests', () => {
  const sim = createInitialSimulation(true);
  assert.equal(sim.flags.cloisterShortcutOpen, false);

  transitionToRoomImmediate(sim, 'cloister', 170, 9 * TILE_SIZE, 1);
  const interacted = triggerInteraction(sim);
  assert.equal(interacted, true);
  assert.equal(sim.flags.cloisterShortcutOpen, true);

  // Rest at Courtyard shrine — shortcut must stay open!
  transitionToRoomImmediate(sim, 'courtyard', 150, 23 * TILE_SIZE, 1);
  restAtShrine(sim, 'courtyard');
  assert.equal(sim.flags.cloisterShortcutOpen, true);
});

test('Shrine rest refills HP & Flasks and Blade Tempering upgrades blade level', () => {
  const sim = createInitialSimulation(true);
  sim.player.hp = 40;
  sim.player.flasks = 0;
  sim.player.tears = 120;

  restAtShrine(sim, 'courtyard');
  assert.equal(sim.player.hp, sim.player.maxHp);
  assert.equal(sim.player.flasks, sim.player.maxFlasks);

  const ok = upgradeBlade(sim);
  assert.equal(ok, true);
  assert.equal(sim.player.bladeLevel, 2);
  assert.equal(sim.player.tears, 40);
});

test('Guilt Effigy is reclaimed when player returns to their death spot after rising at Shrine', () => {
  const sim = createInitialSimulation(true);
  sim.guilt = {
    roomId: 'ossuary',
    x: 220,
    y: 23 * TILE_SIZE,
    tears: 210,
  };
  sim.player.tears = 0;

  respawnAtLastShrine(sim);
  assert.equal(sim.currentRoomId, 'courtyard');
  assert.equal(sim.player.tears, 0);

  transitionToRoomImmediate(sim, 'ossuary', 215, 23 * TILE_SIZE, 1);
  stepSimulation(sim, EMPTY_INPUT, 0.016);
  assert.equal(sim.guilt, null);
  assert.equal(sim.player.tears, 210);
});
