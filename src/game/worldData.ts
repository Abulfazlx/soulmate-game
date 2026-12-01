import { RoomDef, RoomId, TileKind } from './types';

export const TILE_SIZE = 16;
export const VIRTUAL_WIDTH = 640;
export const VIRTUAL_HEIGHT = 360;

// Helper to parse ASCII tilemap into TileKind[][]
// '#' = solid stone (1), '=' = one-way platform (2), '^' = spikes (3), 'G' = portcullis gate (4), '.' = air (0)
function parseGrid(rows: string[]): TileKind[][] {
  return rows.map((row) =>
    row.split('').map((ch): TileKind => {
      if (ch === '#') return 1;
      if (ch === '=') return 2;
      if (ch === '^') return 3;
      if (ch === 'G') return 4;
      return 0;
    })
  );
}

// Each room uses 16px tiles. Viewport is 40x22.5 tiles (640x360).
// Rooms range from 56 to 76 tiles wide and 24-30 tiles tall for genuine verticality and interconnected exploration.

const courtyardGrid = parseGrid([
  '############################################################', // 0
  '############################################################', // 1
  '##........................................................##', // 2
  '##........................................................##', // 3
  '##........................................................##', // 4
  '##........................................................##', // 5
  '##.............................................========...##', // 6
  '##........................................................##', // 7
  '##...................................=======..............##', // 8
  '##........................................................##', // 9
  '##.........................======.........................##', // 10
  '##........................................................##', // 11
  '##................................................GGGG....##', // 12 (shortcut portcullis up-right from Cloister)
  '##................................................GGGG....##', // 13
  '##.............................................#########..##', // 14
  '##.............................................#..........##', // 15
  '##.............................................#..........##', // 16
  '##........................=======.........................##', // 17
  '##........................................................##', // 18
  '##........................................................##', // 19
  '##......................................................... ', // 20 (right exit to Ossuary)
  '##......................................................... ', // 21
  '##......................................................... ', // 22
  '############################################################', // 23
  '############################################################', // 24
]);

const ossuaryGrid = parseGrid([
  '####################################################################', // 0
  '####################################################################', // 1
  '##................................................................##', // 2
  '##................................................................##', // 3
  '##................................................................##', // 4
  '##................................................................##', // 5
  '##............========............................................##', // 6
  '##................................................................##', // 7
  '##.....=====......................................................##', // 8
  '##.........................===========............................##', // 9
  '##................................................................##', // 10
  '##..........................................========..............##', // 11
  '##..............======............................................##', // 12
  '##................................................................##', // 13
  '##......................................................=======...##', // 14
  '##................................................................##', // 15
  '##.............................========...........................##', // 16
  '##................................................................. ', // 17 (right exit to Cloister)
  '##................................................................. ', // 18
  '##................................................................. ', // 19
  ' ..........................................................#########', // 20 (left exit back to Courtyard)
  ' ..........................................................#########', // 21
  ' ..........................................................#########', // 22
  '##################^^^^################^^^^##########################', // 23
  '####################################################################', // 24
]);

const cloisterGrid = parseGrid([
  '############################################################', // 0
  '############################################################', // 1
  '##........................................................##', // 2
  '##........................................................##', // 3
  '##........................................................##', // 4
  '##........................................................##', // 5
  ' .........................................................##', // 6 (upper-left shortcut back to Courtyard!)
  ' .........................................................##', // 7
  ' .........................................................##', // 8
  '###############..........========.........................##', // 9
  '##........................................................##', // 10
  '##...................................=========............##', // 11
  '##...................========.............................##', // 12
  '##........................................................##', // 13
  '##...............................................=========##', // 14
  '##...........========.....................................##', // 15
  '##........................................................##', // 16
  '##......................................................... ', // 17 (right exit to Bridge of Broken Vows)
  '##.........................=========....................... ', // 18
  '##......................................................... ', // 19
  ' ..................................................#########', // 20 (left exit back to Ossuary)
  ' ..................................................#########', // 21
  ' ..................................................#########', // 22
  '############################################################', // 23
  '############################################################', // 24
]);

const bridgeGrid = parseGrid([
  '########################################################################', // 0
  '##....................................................................##', // 1
  '##....................................................................##', // 2
  '##....................................................................##', // 3
  '##....................................................................##', // 4
  '##....................................................................##', // 5
  '##....................................................................##', // 6
  '##....................................................................##', // 7
  '##....................................................................##', // 8
  '##....................................................................##', // 9
  '##....................................................................##', // 10
  '##....................................................................##', // 11
  '##.......................=======......................................##', // 12
  '##....................................................................##', // 13
  '##.............................................========...............##', // 14
  '##..............======................................................##', // 15
  '##....................................................................##', // 16
  '##..................................========..........................##', // 17
  '##....................................................................##', // 18
  '##....................................................................##', // 19
  ' ...................................................................... ', // 20 (left to Cloister, right to Vestibule)
  ' ...................................................................... ', // 21
  ' ...................................................................... ', // 22
  '################^^^^###################^^^^#############################', // 23
  '########################################################################', // 24
]);

const vestibuleGrid = parseGrid([
  '######################################################', // 0
  '######################################################', // 1
  '##..................................................##', // 2
  '##..................................................##', // 3
  '##..................................................##', // 4
  '##..................................................##', // 5
  '##..................................................##', // 6
  '##..................................................##', // 7
  '##..................................................##', // 8
  '##..................................................##', // 9
  '##..................................................##', // 10
  '##..................................................##', // 11
  '##..................................................##', // 12
  '##.................================.................##', // 13
  '##..................................................##', // 14
  '##..................................................##', // 15
  '##..........======..................======..........##', // 16
  '##..................................................##', // 17
  '##..................................................##', // 18
  '##................................................... ', // 19
  ' .................................................... ', // 20 (left to Bridge, right to Boss Nave)
  ' .................................................... ', // 21
  ' .................................................... ', // 22
  '######################################################', // 23
  '######################################################', // 24
]);

const naveGrid = parseGrid([
  '########################################################', // 0
  '########################################################', // 1
  '##....................................................##', // 2
  '##....................................................##', // 3
  '##....................................................##', // 4
  '##....................................................##', // 5
  '##....................................................##', // 6
  '##....................................................##', // 7
  '##....................................................##', // 8
  '##....................................................##', // 9
  '##....................................................##', // 10
  '##....................................................##', // 11
  '##....................................................##', // 12
  '##....................................................##', // 13
  '##....................................................##', // 14
  '##.............========..........========.............##', // 15
  '##....................................................##', // 16
  '##....................................................##', // 17
  '##....................................................##', // 18
  '##....................................................##', // 19
  ' .....................................................##', // 20 (left exit back to Vestibule when boss not active)
  ' .....................................................##', // 21
  ' .....................................................##', // 22
  '########################################################', // 23
  '########################################################', // 24
]);

export const ROOMS: Record<RoomId, RoomDef> = {
  courtyard: {
    id: 'courtyard',
    name: 'Courtyard of Silent Ash',
    subtitle: 'Outer Precinct of the Sunken Cathedral',
    biome: 'courtyard',
    widthTiles: courtyardGrid[0].length,
    heightTiles: courtyardGrid.length,
    grid: courtyardGrid,
    mapPos: { x: 40, y: 155, w: 120, h: 60 },
    mapConnections: [
      { to: 'ossuary' },
      { to: 'cloister', requiresFlag: 'cloisterShortcutOpen' },
    ],
    doors: [
      {
        id: 'courtyard_to_ossuary',
        x: 58,
        y: 19,
        w: 2,
        h: 4,
        targetRoom: 'ossuary',
        spawnX: 48,
        spawnY: 23 * TILE_SIZE,
        facing: 1,
        label: 'Ossuary Catacombs',
      },
      {
        id: 'courtyard_shortcut_cloister',
        x: 49,
        y: 10,
        w: 3,
        h: 4,
        targetRoom: 'cloister',
        spawnX: 54,
        spawnY: 9 * TILE_SIZE,
        facing: 1,
        requiresFlag: 'cloisterShortcutOpen',
        label: 'Cloister Shortcut',
      },
    ],
    interactables: [
      {
        id: 'shrine_courtyard',
        kind: 'shrine',
        x: 150,
        y: 23 * TILE_SIZE,
        title: 'Prie-Dieu of Silent Ash',
        subtitle: 'Kneel to restore Vitality, refill Bile Flasks, or Temper your Blade',
        shrineIndex: 1,
      },
      {
        id: 'lore_courtyard_angel',
        kind: 'lore',
        x: 340,
        y: 23 * TILE_SIZE,
        title: 'Weeping Seraph Inscription',
        subtitle: 'Carved into ash-stained marble',
        loreText:
          '"When the Archdeacon wept molten gold, the bells of Cvstodia rang until every tongue turned to cinder. Only one who bears the Thorned Iron may parry the Miracle\'s wrath and absolve the Nave."',
      },
      {
        id: 'lore_courtyard_gate',
        kind: 'lore',
        x: 755,
        y: 14 * TILE_SIZE,
        title: 'Iron Portcullis Mechanism',
        subtitle: 'Sealed from the Cloister side',
        loreText:
          '"Heavy iron bars lock this upper archway from the Bell Cloister beyond. A counter-weight lever on the eastern nave will draw it open, forging a swift passage back to the Sanctuary."',
      },
    ],
    props: [
      { kind: 'arch_pillar', x: 96, y: 23 * TILE_SIZE, h: 170 },
      { kind: 'brazier', x: 205, y: 23 * TILE_SIZE },
      { kind: 'angel_statue', x: 340, y: 23 * TILE_SIZE },
      { kind: 'hanging_cage', x: 270, y: 46, h: 95 },
      { kind: 'hanging_cage', x: 440, y: 36, h: 110 },
      { kind: 'stained_glass', x: 720, y: 120, h: 140, tint: '#a62639' },
      { kind: 'brazier', x: 560, y: 23 * TILE_SIZE },
      { kind: 'arch_pillar', x: 640, y: 23 * TILE_SIZE, h: 170 },
      { kind: 'fallen_pilgrim', x: 690, y: 23 * TILE_SIZE },
      { kind: 'candelabra', x: 840, y: 23 * TILE_SIZE },
    ],
    enemies: [
      {
        id: 'cy_flag_1',
        kind: 'flagellant',
        x: 560,
        y: 23 * TILE_SIZE,
        patrolMinX: 460,
        patrolMaxX: 660,
        facing: -1,
      },
      {
        id: 'cy_flag_2',
        kind: 'flagellant',
        x: 790,
        y: 23 * TILE_SIZE,
        patrolMinX: 710,
        patrolMaxX: 880,
        facing: -1,
      },
    ],
  },

  ossuary: {
    id: 'ossuary',
    name: 'Ossuary Catacombs',
    subtitle: 'Vault of the Unforgiven Choir',
    biome: 'ossuary',
    widthTiles: ossuaryGrid[0].length,
    heightTiles: ossuaryGrid.length,
    grid: ossuaryGrid,
    mapPos: { x: 195, y: 205, w: 135, h: 55 },
    mapConnections: [{ to: 'courtyard' }, { to: 'cloister' }],
    doors: [
      {
        id: 'ossuary_to_courtyard',
        x: 0,
        y: 19,
        w: 2,
        h: 4,
        targetRoom: 'courtyard',
        spawnX: 55 * TILE_SIZE,
        spawnY: 23 * TILE_SIZE,
        facing: -1,
        label: 'Courtyard of Silent Ash',
      },
      {
        id: 'ossuary_to_cloister',
        x: 66,
        y: 16,
        w: 2,
        h: 4,
        targetRoom: 'cloister',
        spawnX: 48,
        spawnY: 23 * TILE_SIZE,
        facing: 1,
        label: 'Cloister of Weeping Bells',
      },
    ],
    interactables: [
      {
        id: 'relic_thorned_rosary',
        kind: 'relic',
        x: 245,
        y: 6 * TILE_SIZE,
        title: 'Thorned Rosary Bead',
        subtitle: 'Relic of Crimson Retribution',
        relicId: 'thorned_rosary',
        relicEffect: '+35% Riposte & Heavy Thrust Damage · +8 Fervour on Parry',
        loreText:
          '"Wound tightly around the knuckles of the First Confessor. Each drop of blood drawn in defiance hardens steel against heresy."',
      },
      {
        id: 'lore_ossuary_skulls',
        kind: 'lore',
        x: 520,
        y: 23 * TILE_SIZE,
        title: 'Charnel Reliquary Plaque',
        subtitle: 'Bone-inlaid bronze tablet',
        loreText:
          '"Here lie the wheel-bound penitents who marched three days without water. Beware the iron-shielded Inquisitors above — light blades glance off bronze; shatter their guard with a Heavy Thrust [L] or timed Parry [K]."',
      },
    ],
    props: [
      { kind: 'skull_niche', x: 130, y: 23 * TILE_SIZE },
      { kind: 'brazier', x: 190, y: 23 * TILE_SIZE },
      { kind: 'chain', x: 250, y: 34, h: 72 },
      { kind: 'skull_niche', x: 420, y: 23 * TILE_SIZE },
      { kind: 'brazier', x: 490, y: 23 * TILE_SIZE },
      { kind: 'hanging_cage', x: 560, y: 40, h: 120 },
      { kind: 'skull_niche', x: 740, y: 23 * TILE_SIZE },
      { kind: 'candelabra', x: 860, y: 23 * TILE_SIZE },
      { kind: 'arch_pillar', x: 960, y: 20 * TILE_SIZE, h: 150 },
    ],
    enemies: [
      {
        id: 'oss_flag_1',
        kind: 'flagellant',
        x: 220,
        y: 23 * TILE_SIZE,
        patrolMinX: 110,
        patrolMaxX: 270,
        facing: -1,
      },
      {
        id: 'oss_wheel_1',
        kind: 'wheel_penitent',
        x: 470,
        y: 23 * TILE_SIZE,
        patrolMinX: 370,
        patrolMaxX: 590,
        facing: -1,
      },
      {
        id: 'oss_wraith_1',
        kind: 'bell_wraith',
        x: 510,
        y: 12 * TILE_SIZE,
        patrolMinX: 400,
        patrolMaxX: 650,
        facing: -1,
      },
      {
        id: 'oss_inq_1',
        kind: 'inquisitor',
        x: 800,
        y: 23 * TILE_SIZE,
        patrolMinX: 700,
        patrolMaxX: 900,
        facing: -1,
      },
    ],
  },

  cloister: {
    id: 'cloister',
    name: 'Cloister of the Weeping Bells',
    subtitle: 'Bell-Tower Ascent & Upper Nave',
    biome: 'cloister',
    widthTiles: cloisterGrid[0].length,
    heightTiles: cloisterGrid.length,
    grid: cloisterGrid,
    mapPos: { x: 195, y: 120, w: 135, h: 65 },
    mapConnections: [
      { to: 'ossuary' },
      { to: 'courtyard', requiresFlag: 'cloisterShortcutOpen' },
      { to: 'bridge' },
    ],
    doors: [
      {
        id: 'cloister_to_ossuary',
        x: 0,
        y: 19,
        w: 2,
        h: 4,
        targetRoom: 'ossuary',
        spawnX: 63 * TILE_SIZE,
        spawnY: 20 * TILE_SIZE,
        facing: -1,
        label: 'Ossuary Catacombs',
      },
      {
        id: 'cloister_shortcut_courtyard',
        x: 0,
        y: 5,
        w: 2,
        h: 4,
        targetRoom: 'courtyard',
        spawnX: 46 * TILE_SIZE,
        spawnY: 14 * TILE_SIZE,
        facing: -1,
        requiresFlag: 'cloisterShortcutOpen',
        label: 'Courtyard Shortcut',
      },
      {
        id: 'cloister_to_bridge',
        x: 58,
        y: 16,
        w: 2,
        h: 4,
        targetRoom: 'bridge',
        spawnX: 48,
        spawnY: 23 * TILE_SIZE,
        facing: 1,
        label: 'Bridge of Broken Vows',
      },
    ],
    interactables: [
      {
        id: 'lever_cloister_shortcut',
        kind: 'lever',
        x: 170,
        y: 9 * TILE_SIZE,
        title: 'Portcullis Counterweight Lever',
        subtitle: 'Unlocks the shortcut to the Courtyard of Silent Ash',
        targetFlag: 'cloisterShortcutOpen',
      },
      {
        id: 'relic_censer_bead',
        kind: 'relic',
        x: 825,
        y: 14 * TILE_SIZE,
        title: 'Silver Censer Bead',
        subtitle: 'Relic of Unending Fervour',
        relicId: 'silver_censer',
        relicEffect: '+30% Faster Stamina Recovery · Blood Prayer costs 25% less Fervour',
        loreText:
          '"An unquenched ember still smolders inside this perforated silver bead. Its smoke clears the lungs of exhaustion."',
      },
      {
        id: 'lore_cloister_bell',
        kind: 'lore',
        x: 420,
        y: 23 * TILE_SIZE,
        title: 'Fractured Bell Clapper',
        subtitle: 'Engraved liturgical hymn',
        loreText:
          '"Three choirs ascended the Belfry to silence the weeping. Their robes still drift between the lancet windows, tolling curses upon trespassers."',
      },
    ],
    props: [
      { kind: 'stained_glass', x: 240, y: 120, h: 160, tint: '#c28b2c' },
      { kind: 'stained_glass', x: 480, y: 120, h: 160, tint: '#a62639' },
      { kind: 'stained_glass', x: 720, y: 120, h: 160, tint: '#7b2a4a' },
      { kind: 'arch_pillar', x: 350, y: 23 * TILE_SIZE, h: 210 },
      { kind: 'arch_pillar', x: 610, y: 23 * TILE_SIZE, h: 210 },
      { kind: 'brazier', x: 140, y: 23 * TILE_SIZE },
      { kind: 'banner', x: 460, y: 42, h: 90 },
      { kind: 'banner', x: 700, y: 42, h: 90 },
      { kind: 'candelabra', x: 520, y: 23 * TILE_SIZE },
    ],
    enemies: [
      {
        id: 'cl_inq_1',
        kind: 'inquisitor',
        x: 370,
        y: 23 * TILE_SIZE,
        patrolMinX: 250,
        patrolMaxX: 500,
        facing: -1,
      },
      {
        id: 'cl_wraith_1',
        kind: 'bell_wraith',
        x: 340,
        y: 11 * TILE_SIZE,
        patrolMinX: 200,
        patrolMaxX: 480,
        facing: -1,
      },
      {
        id: 'cl_wraith_2',
        kind: 'bell_wraith',
        x: 680,
        y: 10 * TILE_SIZE,
        patrolMinX: 540,
        patrolMaxX: 820,
        facing: -1,
      },
      {
        id: 'cl_flag_1',
        kind: 'flagellant',
        x: 690,
        y: 23 * TILE_SIZE,
        patrolMinX: 560,
        patrolMaxX: 780,
        facing: -1,
      },
    ],
  },

  bridge: {
    id: 'bridge',
    name: 'Bridge of Broken Vows',
    subtitle: 'Eclipse-Lit Aqueduct',
    biome: 'bridge',
    widthTiles: bridgeGrid[0].length,
    heightTiles: bridgeGrid.length,
    grid: bridgeGrid,
    mapPos: { x: 365, y: 140, w: 140, h: 52 },
    mapConnections: [{ to: 'cloister' }, { to: 'vestibule' }],
    doors: [
      {
        id: 'bridge_to_cloister',
        x: 0,
        y: 19,
        w: 2,
        h: 4,
        targetRoom: 'cloister',
        spawnX: 55 * TILE_SIZE,
        spawnY: 20 * TILE_SIZE,
        facing: -1,
        label: 'Cloister of Weeping Bells',
      },
      {
        id: 'bridge_to_vestibule',
        x: 70,
        y: 19,
        w: 2,
        h: 4,
        targetRoom: 'vestibule',
        spawnX: 48,
        spawnY: 23 * TILE_SIZE,
        facing: 1,
        label: 'Vestibule of the Reliquary',
      },
    ],
    interactables: [
      {
        id: 'relic_bile_vessel',
        kind: 'relic',
        x: 424,
        y: 12 * TILE_SIZE,
        title: 'Sanctified Bile Vessel',
        subtitle: 'Relic of Crimson Endurance',
        relicId: 'bile_vessel',
        relicEffect: '+2 Max Bile Flasks (Immediately Refilled) · +20 Max Vitality',
        loreText:
          '"Clutched by a pilgrim who crawled half the aqueduct under a bleeding eclipse. Still warm with consecrated mercury."',
      },
      {
        id: 'lore_bridge_vow',
        kind: 'lore',
        x: 920,
        y: 23 * TILE_SIZE,
        title: 'Shattered Milestone',
        subtitle: 'Last warning before the Reliquary',
        loreText:
          '"Beyond the Vestibule waits Archdeacon Malakor. His golden mitre shields his sorrow, yet when his mask shatters at half-blood, the cathedral roof itself splits open in judgment."',
      },
    ],
    props: [
      { kind: 'brazier', x: 130, y: 23 * TILE_SIZE },
      { kind: 'fallen_pilgrim', x: 424, y: 12 * TILE_SIZE },
      { kind: 'hanging_cage', x: 270, y: 50, h: 125 },
      { kind: 'brazier', x: 520, y: 23 * TILE_SIZE },
      { kind: 'angel_statue', x: 640, y: 23 * TILE_SIZE },
      { kind: 'brazier', x: 860, y: 23 * TILE_SIZE },
      { kind: 'candelabra', x: 1020, y: 23 * TILE_SIZE },
    ],
    enemies: [
      {
        id: 'br_wheel_1',
        kind: 'wheel_penitent',
        x: 450,
        y: 23 * TILE_SIZE,
        patrolMinX: 340,
        patrolMaxX: 570,
        facing: -1,
      },
      {
        id: 'br_wraith_1',
        kind: 'bell_wraith',
        x: 580,
        y: 11 * TILE_SIZE,
        patrolMinX: 430,
        patrolMaxX: 730,
        facing: -1,
      },
      {
        id: 'br_inq_1',
        kind: 'inquisitor',
        x: 840,
        y: 23 * TILE_SIZE,
        patrolMinX: 720,
        patrolMaxX: 980,
        facing: -1,
      },
      {
        id: 'br_flag_1',
        kind: 'flagellant',
        x: 960,
        y: 23 * TILE_SIZE,
        patrolMinX: 830,
        patrolMaxX: 1050,
        facing: -1,
      },
    ],
  },

  vestibule: {
    id: 'vestibule',
    name: 'Vestibule of the Reliquary',
    subtitle: 'Threshold of the Weeping Archdeacon',
    biome: 'vestibule',
    widthTiles: vestibuleGrid[0].length,
    heightTiles: vestibuleGrid.length,
    grid: vestibuleGrid,
    mapPos: { x: 535, y: 138, w: 115, h: 56 },
    mapConnections: [{ to: 'bridge' }, { to: 'nave' }],
    doors: [
      {
        id: 'vestibule_to_bridge',
        x: 0,
        y: 19,
        w: 2,
        h: 4,
        targetRoom: 'bridge',
        spawnX: 67 * TILE_SIZE,
        spawnY: 23 * TILE_SIZE,
        facing: -1,
        label: 'Bridge of Broken Vows',
      },
      {
        id: 'vestibule_to_nave',
        x: 52,
        y: 19,
        w: 2,
        h: 4,
        targetRoom: 'nave',
        spawnX: 70,
        spawnY: 23 * TILE_SIZE,
        facing: 1,
        label: 'Nave of the Weeping Archdeacon',
      },
    ],
    interactables: [
      {
        id: 'shrine_vestibule',
        kind: 'shrine',
        x: 240,
        y: 23 * TILE_SIZE,
        title: 'Prie-Dieu of the Reliquary',
        subtitle: 'Rest, refill Bile Flasks, and Temper your Blade before the Boss',
        shrineIndex: 2,
      },
      {
        id: 'lore_vestibule_mural',
        kind: 'lore',
        x: 430,
        y: 13 * TILE_SIZE,
        title: 'Gilded Fresco of Malakor',
        subtitle: 'Reliquary Chronicle',
        loreText:
          '"Archdeacon Malakor bound his own eyes with molten filigree so he would never look away from suffering. His sweeping halberd can be Parried [K] — seize the opening to drive a Riposte through his gilded breastplate."',
      },
      {
        id: 'altar_vestibule',
        kind: 'altar',
        x: 575,
        y: 23 * TILE_SIZE,
        title: 'Altar of Blood Tempering',
        subtitle: 'Offer Tears of Atonement to strengthen Sword & Vitality',
      },
    ],
    props: [
      { kind: 'stained_glass', x: 240, y: 120, h: 155, tint: '#a62639' },
      { kind: 'stained_glass', x: 430, y: 110, h: 170, tint: '#c89b3c' },
      { kind: 'stained_glass', x: 620, y: 120, h: 155, tint: '#a62639' },
      { kind: 'blood_altar', x: 575, y: 23 * TILE_SIZE },
      { kind: 'brazier', x: 160, y: 23 * TILE_SIZE },
      { kind: 'brazier', x: 320, y: 23 * TILE_SIZE },
      { kind: 'candelabra', x: 700, y: 23 * TILE_SIZE },
      { kind: 'banner', x: 760, y: 45, h: 105 },
    ],
    enemies: [],
  },

  nave: {
    id: 'nave',
    name: 'Nave of the Weeping Archdeacon',
    subtitle: 'High Sanctum of the Sunken Cathedral',
    biome: 'nave',
    widthTiles: naveGrid[0].length,
    heightTiles: naveGrid.length,
    grid: naveGrid,
    isBossRoom: true,
    mapPos: { x: 685, y: 126, w: 145, h: 80 },
    mapConnections: [{ to: 'vestibule' }],
    doors: [
      {
        id: 'nave_to_vestibule',
        x: 0,
        y: 19,
        w: 2,
        h: 4,
        targetRoom: 'vestibule',
        spawnX: 49 * TILE_SIZE,
        spawnY: 23 * TILE_SIZE,
        facing: -1,
        label: 'Vestibule of the Reliquary',
      },
    ],
    interactables: [
      {
        id: 'lore_nave_altar',
        kind: 'lore',
        x: 448,
        y: 23 * TILE_SIZE,
        title: 'High Altar of Absolution',
        subtitle: 'Stained with molten gold and ash',
        loreText:
          '"The silent crown rests broken upon the altar. Where once the Miracle wept endlessly, now only cold wind moves through the shattered rose glass."',
      },
    ],
    props: [
      { kind: 'rose_window', x: 448, y: 138, h: 170 },
      { kind: 'arch_pillar', x: 140, y: 23 * TILE_SIZE, h: 240 },
      { kind: 'arch_pillar', x: 310, y: 23 * TILE_SIZE, h: 240 },
      { kind: 'arch_pillar', x: 586, y: 23 * TILE_SIZE, h: 240 },
      { kind: 'arch_pillar', x: 756, y: 23 * TILE_SIZE, h: 240 },
      { kind: 'brazier', x: 185, y: 23 * TILE_SIZE },
      { kind: 'brazier', x: 710, y: 23 * TILE_SIZE },
      { kind: 'candelabra', x: 380, y: 23 * TILE_SIZE },
      { kind: 'candelabra', x: 516, y: 23 * TILE_SIZE },
      { kind: 'banner', x: 225, y: 38, h: 110 },
      { kind: 'banner', x: 670, y: 38, h: 110 },
    ],
    enemies: [
      {
        id: 'boss_malakor',
        kind: 'archdeacon',
        x: 640,
        y: 23 * TILE_SIZE,
        patrolMinX: 96,
        patrolMaxX: 790,
        facing: -1,
      },
    ],
  },
};

export const RELIC_CATALOG: Record<string, { name: string; description: string }> = {
  thorned_rosary: {
    name: 'Thorned Rosary Bead',
    description: '+35% Riposte & Heavy Thrust damage; gain +8 Fervour on successful Parry.',
  },
  silver_censer: {
    name: 'Silver Censer Bead',
    description: '+30% Stamina regeneration speed; Blood Prayer costs 25% less Fervour.',
  },
  bile_vessel: {
    name: 'Sanctified Bile Vessel',
    description: '+2 Max Bile Flasks and +20 Max Vitality.',
  },
};

export function getRoomPixelSize(room: RoomDef): { width: number; height: number } {
  return {
    width: room.widthTiles * TILE_SIZE,
    height: room.heightTiles * TILE_SIZE,
  };
}
