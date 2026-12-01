import { ParticlePool } from './particles';
import { drawEnemy, drawPenitent, drawSlashArc } from './sprites';
import { PropDef, RoomDef, SimulationState } from './types';
import { getRoomPixelSize, ROOMS, TILE_SIZE, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './worldData';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// ============================================================================
// PRE-CACHED RADIAL GLOW SPRITES (Eliminates per-frame createRadialGradient
// overhead so software Chromium stays fast & silky smooth!)
// ============================================================================
const glowCache = new Map<string, HTMLCanvasElement>();

function getGlowCanvas(color: string): HTMLCanvasElement {
  let c = glowCache.get(color);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const gctx = c.getContext('2d');
  if (gctx) {
    const grad = gctx.createRadialGradient(48, 48, 2, 48, 48, 48);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 96, 96);
  }
  glowCache.set(color, c);
  return c;
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 1
): void {
  const sprite = getGlowCanvas(color);
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * alpha;
  ctx.drawImage(sprite, Math.round(x - radius), Math.round(y - radius), Math.round(radius * 2), Math.round(radius * 2));
  ctx.globalAlpha = prevAlpha;
}

// Pre-cached screen-space vignette canvas
let cachedVignette: HTMLCanvasElement | null = null;
function getVignetteCanvas(): HTMLCanvasElement {
  if (cachedVignette) return cachedVignette;
  const c = document.createElement('canvas');
  c.width = VIRTUAL_WIDTH;
  c.height = VIRTUAL_HEIGHT;
  const vctx = c.getContext('2d');
  if (vctx) {
    const vig = vctx.createRadialGradient(
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.5,
      VIRTUAL_WIDTH * 0.28,
      VIRTUAL_WIDTH * 0.5,
      VIRTUAL_HEIGHT * 0.5,
      VIRTUAL_WIDTH * 0.64
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(5, 3, 5, 0.56)');
    vctx.fillStyle = vig;
    vctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }
  cachedVignette = c;
  return c;
}

// ============================================================================
// PARALLAX GOTHIC BACKGROUNDS (Cathedral spires, flying buttresses, blood moon)
// ============================================================================
function drawParallaxBackdrop(
  ctx: CanvasRenderingContext2D,
  room: RoomDef,
  camX: number,
  time: number,
  isBossPhase2: boolean
): void {
  // 1. Deep Atmospheric Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
  if (isBossPhase2) {
    skyGrad.addColorStop(0, '#1e060b');
    skyGrad.addColorStop(0.55, '#3b0e18');
    skyGrad.addColorStop(1, '#120709');
  } else if (room.biome === 'bridge') {
    skyGrad.addColorStop(0, '#0d0811');
    skyGrad.addColorStop(0.52, '#29121c');
    skyGrad.addColorStop(1, '#120a0d');
  } else if (room.biome === 'ossuary') {
    skyGrad.addColorStop(0, '#0a0809');
    skyGrad.addColorStop(0.55, '#181214');
    skyGrad.addColorStop(1, '#0b080a');
  } else if (room.biome === 'cloister' || room.biome === 'vestibule' || room.biome === 'nave') {
    skyGrad.addColorStop(0, '#0c0910');
    skyGrad.addColorStop(0.52, '#1d131c');
    skyGrad.addColorStop(1, '#0f0a0d');
  } else {
    skyGrad.addColorStop(0, '#0c080f');
    skyGrad.addColorStop(0.5, '#24141c');
    skyGrad.addColorStop(1, '#110c0f');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  // 2. Eclipsed Blood-Gold Moon (Positioned in upper-right clear sky!)
  if (room.biome === 'courtyard' || room.biome === 'bridge' || isBossPhase2) {
    const mx = Math.round(520 - camX * 0.04);
    const my = room.biome === 'bridge' ? 74 : 76;
    const moonR = room.biome === 'bridge' ? 38 : 30;
    drawGlow(
      ctx,
      mx,
      my,
      moonR * 3.4,
      isBossPhase2 ? 'rgba(220, 42, 58, 0.36)' : 'rgba(196, 62, 74, 0.28)'
    );
    ctx.fillStyle = isBossPhase2 ? '#e84855' : '#cc4d48';
    ctx.beginPath();
    ctx.arc(mx, my, moonR + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d070b';
    ctx.beginPath();
    ctx.arc(mx - 2, my + 1, moonR - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5d98e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx, my, moonR + 1, -Math.PI * 0.42, Math.PI * 0.58);
    ctx.stroke();
  }

  // 3. Drifting Low Ash Clouds
  ctx.fillStyle = isBossPhase2 ? 'rgba(140, 26, 40, 0.16)' : 'rgba(98, 70, 78, 0.13)';
  for (let i = 0; i < 6; i++) {
    const cx =
      (((i * 155 - camX * 0.07 - time * 4) % (VIRTUAL_WIDTH + 180)) + VIRTUAL_WIDTH + 180) %
        (VIRTUAL_WIDTH + 180) -
      90;
    const cy = 54 + (i % 3) * 30;
    ctx.fillRect(Math.round(cx), cy, 118 + (i % 2) * 38, 10);
    ctx.fillRect(Math.round(cx + 20), cy - 5, 76, 6);
  }

  // 4. Far Parallax Jagged Gothic Cathedral Spires Silhouette (0.14x)
  const spireColor = isBossPhase2 ? '#1a080c' : '#130e14';
  const spireRim = isBossPhase2 ? '#361119' : '#241a24';
  const windowGlow = isBossPhase2 ? 'rgba(235, 72, 72, 0.3)' : 'rgba(220, 168, 86, 0.22)';
  const farOffset = -Math.floor(camX * 0.14) % 240;

  for (let bx = farOffset - 240; bx < VIRTUAL_WIDTH + 240; bx += 240) {
    // Tall Central Cathedral Belfry with stepped Gothic spire
    px(ctx, bx + 44, 152, 48, 210, spireColor);
    px(ctx, bx + 44, 152, 2, 210, spireRim);
    px(ctx, bx + 50, 120, 36, 34, spireColor);
    px(ctx, bx + 56, 94, 24, 28, spireColor);
    px(ctx, bx + 62, 68, 12, 28, spireColor);
    px(ctx, bx + 66, 42, 4, 28, spireColor);
    px(ctx, bx + 67, 26, 2, 18, spireColor);
    // Spire cross finial
    px(ctx, bx + 64, 32, 8, 2, spireColor);
    // Flying buttress side arches
    px(ctx, bx + 32, 186, 12, 174, spireColor);
    px(ctx, bx + 92, 186, 12, 174, spireColor);
    px(ctx, bx + 36, 172, 8, 16, spireColor);
    px(ctx, bx + 92, 172, 8, 16, spireColor);
    // Warm candlelight slit inside belfry lancet window
    px(ctx, bx + 65, 168, 6, 20, windowGlow);
    px(ctx, bx + 66, 164, 4, 4, windowGlow);

    // Secondary Twin-Spired Nave
    px(ctx, bx + 132, 178, 76, 184, spireColor);
    px(ctx, bx + 132, 178, 2, 184, spireRim);
    px(ctx, bx + 138, 140, 14, 40, spireColor);
    px(ctx, bx + 143, 114, 4, 28, spireColor);
    px(ctx, bx + 188, 140, 14, 40, spireColor);
    px(ctx, bx + 193, 114, 4, 28, spireColor);
    // Rose window dot silhouette
    px(ctx, bx + 164, 198, 12, 12, windowGlow);
  }

  // 5. Midground Gothic Ribbed Cloister Arcade (0.30x)
  const archColor = isBossPhase2 ? '#210c12' : '#191319';
  const archEdge = isBossPhase2 ? '#3d1520' : '#2a2029';
  const midOffset = -Math.floor(camX * 0.3) % 168;
  for (let mx = midOffset - 168; mx < VIRTUAL_WIDTH + 168; mx += 168) {
    // Column
    px(ctx, mx, 110, 22, 250, archColor);
    px(ctx, mx + 20, 110, 2, 250, archEdge);
    // Upper stone cornice
    px(ctx, mx, 96, 168, 16, archColor);
    px(ctx, mx, 111, 168, 2, archEdge);
    // Pointed gothic arch spandrel steps
    px(ctx, mx + 22, 112, 26, 10, archColor);
    px(ctx, mx + 142, 112, 26, 10, archColor);
    px(ctx, mx + 22, 122, 15, 12, archColor);
    px(ctx, mx + 153, 122, 15, 12, archColor);
    px(ctx, mx + 22, 134, 7, 14, archColor);
    px(ctx, mx + 161, 134, 7, 14, archColor);
  }

  // 6. Low Atmospheric Ground Mist Layer
  const mistGrad = ctx.createLinearGradient(0, VIRTUAL_HEIGHT - 110, 0, VIRTUAL_HEIGHT);
  mistGrad.addColorStop(0, 'rgba(20, 14, 18, 0)');
  mistGrad.addColorStop(1, isBossPhase2 ? 'rgba(84, 16, 26, 0.32)' : 'rgba(42, 30, 38, 0.35)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, VIRTUAL_HEIGHT - 110, VIRTUAL_WIDTH, 110);
}

// ============================================================================
// ENVIRONMENTAL STORYTELLING PROPS
// ============================================================================
function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: PropDef,
  time: number,
  isBossPhase2: boolean
): void {
  const x = Math.round(prop.x);
  const y = Math.round(prop.y);

  if (prop.kind === 'arch_pillar') {
    const h = prop.h ?? 180;
    px(ctx, x - 14, y - h, 28, h, '#1e181d');
    px(ctx, x - 11, y - h, 5, h, '#2f272e');
    px(ctx, x - 10, y - h, 2, h, '#423842');
    px(ctx, x + 6, y - h, 3, h, '#130f13');
    // Carved gothic capital & base plinth
    px(ctx, x - 19, y - h, 38, 7, '#3a3139');
    px(ctx, x - 17, y - h + 7, 34, 4, '#292228');
    px(ctx, x - 19, y - 10, 38, 10, '#302830');
    px(ctx, x - 16, y - 13, 32, 3, '#4a404a');
  } else if (prop.kind === 'stained_glass') {
    const h = prop.h ?? 150;
    const tint = prop.tint ?? '#a62639';
    const topY = Math.round(y - h / 2);
    // Embedded stone wall buttress framing the lancet window
    px(ctx, x - 34, topY - 14, 68, h + 115, '#191418');
    px(ctx, x - 32, topY - 14, 3, h + 115, '#2b2329');
    px(ctx, x + 29, topY - 14, 3, h + 115, '#110d10');

    // Pointed gothic lancet arch window opening
    px(ctx, x - 22, topY + 14, 44, h - 14, '#0f0a0d');
    px(ctx, x - 19, topY + 16, 38, h - 20, tint);
    // Pointed top arch steps
    px(ctx, x - 15, topY + 10, 30, 8, tint);
    px(ctx, x - 10, topY + 4, 20, 8, tint);
    px(ctx, x - 5, topY, 10, 6, tint);
    // Leadwork gothic mullions & diamond tracery
    px(ctx, x - 1, topY, 2, h, '#120d10');
    px(ctx, x - 11, topY + 14, 2, h - 18, '#120d10');
    px(ctx, x + 9, topY + 14, 2, h - 18, '#120d10');
    for (let gy = topY + 28; gy < topY + h - 8; gy += 24) {
      px(ctx, x - 19, gy, 38, 2, '#120d10');
    }
    // Volumetric diagonal stained-glass god-ray shaft
    ctx.save();
    ctx.globalAlpha = 0.085;
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(x - 18, topY + 18);
    ctx.lineTo(x + 18, topY + 18);
    ctx.lineTo(x + 92, topY + h + 120);
    ctx.lineTo(x + 14, topY + h + 120);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (prop.kind === 'rose_window') {
    const r = 68;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#140f14';
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isBossPhase2 ? '#9c1b2c' : '#5e1a28';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.strokeStyle = '#120c10';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? (isBossPhase2 ? '#ff5454' : '#d49d3b') : '#8f1b2e';
      ctx.beginPath();
      ctx.arc(Math.cos(a + 0.26) * (r * 0.68), Math.sin(a + 0.26) * (r * 0.68), 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#120c10';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = isBossPhase2 ? 0.14 : 0.085;
    ctx.fillStyle = isBossPhase2 ? '#ff4a4a' : '#e6b85c';
    ctx.beginPath();
    ctx.moveTo(x - 52, y + 20);
    ctx.lineTo(x + 52, y + 20);
    ctx.lineTo(x + 125, y + 230);
    ctx.lineTo(x - 125, y + 230);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (prop.kind === 'angel_statue') {
    // Detailed Weeping Gothic Seraph Statue with feathered wing steps & carved stone folds
    // Stepped stone pedestal
    px(ctx, x - 24, y - 8, 48, 8, '#2b2529');
    px(ctx, x - 20, y - 16, 40, 8, '#383136');
    px(ctx, x - 18, y - 19, 36, 3, '#544a50');
    // Left & Right carved feathered stone wings (layered pinions!)
    for (let f = 0; f < 5; f++) {
      px(ctx, x - 28 + f * 2, y - 68 + f * 7, 16 - f, 6, '#363036');
      px(ctx, x - 26 + f * 2, y - 68 + f * 7, 12 - f, 2, '#524952');
      px(ctx, x + 12 - f, y - 68 + f * 7, 16 - f, 6, '#363036');
      px(ctx, x + 14 - f, y - 68 + f * 7, 12 - f, 2, '#524952');
    }
    // Draped hooded marble robe with sculpted folds
    px(ctx, x - 12, y - 60, 24, 41, '#3d363c');
    px(ctx, x - 9, y - 58, 18, 38, '#544c54');
    px(ctx, x - 4, y - 56, 3, 36, '#332d33');
    px(ctx, x + 3, y - 56, 3, 36, '#6b626b');
    // Bowed veiled head & crimson tear tracks down marble chest
    px(ctx, x - 7, y - 74, 14, 15, '#474047');
    px(ctx, x - 5, y - 72, 10, 12, '#696069');
    px(ctx, x - 3, y - 65, 2, 22, '#8a1724');
    px(ctx, x + 2, y - 65, 2, 18, '#8a1724');
    // Cracked halo behind statue head
    ctx.strokeStyle = '#6e5c45';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y - 68, 11, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
  } else if (prop.kind === 'hanging_cage') {
    const h = prop.h ?? 95;
    const sway = Math.sin(time * 1.4 + x * 0.03) * 3.5;
    ctx.strokeStyle = '#3d3740';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sway, y + h - 32);
    ctx.stroke();
    const cx = Math.round(x + sway);
    const cy = Math.round(y + h - 32);
    px(ctx, cx - 10, cy, 20, 3, '#524b57');
    px(ctx, cx - 10, cy + 28, 20, 3, '#524b57');
    for (let bar = -9; bar <= 9; bar += 6) {
      px(ctx, cx + bar, cy, 2, 30, '#363138');
    }
    px(ctx, cx - 4, cy + 16, 8, 12, '#5c524b');
    px(ctx, cx - 3, cy + 10, 6, 6, '#8f8176');
  } else if (prop.kind === 'brazier') {
    px(ctx, x - 9, y - 4, 18, 4, '#2e292e');
    px(ctx, x - 3, y - 22, 6, 18, '#3d363d');
    px(ctx, x - 11, y - 28, 22, 7, '#4a424a');
    px(ctx, x - 9, y - 27, 18, 3, '#8f6c38');
    const flick = Math.sin(time * 14 + x) * 2.5;
    px(ctx, x - 6, y - 35 - flick * 0.5, 12, 8 + flick * 0.5, '#c93822');
    px(ctx, x - 4, y - 39 - flick, 8, 9 + flick, '#f08a24');
    px(ctx, x - 2, y - 36 - flick * 0.6, 4, 6, '#ffe599');
    drawGlow(ctx, x, y - 34, 56 + flick * 3, 'rgba(242, 134, 42, 0.24)');
  } else if (prop.kind === 'candelabra') {
    px(ctx, x - 6, y - 3, 12, 3, '#5c4627');
    px(ctx, x - 1, y - 36, 3, 34, '#8c6b36');
    px(ctx, x - 10, y - 28, 21, 2, '#8c6b36');
    const flick = Math.sin(time * 16 + x) * 1.5;
    for (const cx of [-9, 0, 9]) {
      px(ctx, x + cx - 1, y - 36, 3, 8, '#d9cfc1');
      px(ctx, x + cx - 1, y - 40 - flick * 0.4, 3, 4, '#ffbe4f');
    }
    drawGlow(ctx, x, y - 38, 44 + flick * 2, 'rgba(246, 190, 88, 0.2)');
  } else if (prop.kind === 'skull_niche') {
    px(ctx, x - 16, y - 44, 32, 34, '#120d0f');
    px(ctx, x - 18, y - 46, 36, 3, '#383033');
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const sx = x - 13 + col * 7;
        const sy = y - 18 - row * 9;
        px(ctx, sx, sy, 5, 6, '#8f8275');
        px(ctx, sx + 1, sy + 2, 1, 1, '#120d0f');
        px(ctx, sx + 3, sy + 2, 1, 1, '#120d0f');
      }
    }
  } else if (prop.kind === 'chain') {
    const h = prop.h ?? 70;
    for (let cy = y; cy < y + h; cy += 6) {
      px(ctx, x - 1, cy, 3, 4, '#47424a');
    }
  } else if (prop.kind === 'fallen_pilgrim') {
    px(ctx, x - 10, y - 10, 20, 10, '#36262a');
    px(ctx, x - 7, y - 15, 10, 8, '#543c42');
    px(ctx, x - 14, y - 6, 12, 3, '#635c66');
  } else if (prop.kind === 'blood_altar') {
    px(ctx, x - 24, y - 22, 48, 22, '#2b2429');
    px(ctx, x - 27, y - 25, 54, 4, '#4a3f46');
    px(ctx, x - 12, y - 25, 24, 14, '#7d1524');
    px(ctx, x - 2, y - 25, 4, 14, '#c89b3c');
    px(ctx, x - 4, y - 34, 8, 9, '#d4a44a');
    drawGlow(ctx, x, y - 34, 42, 'rgba(220, 44, 62, 0.24)');
  } else if (prop.kind === 'banner') {
    const h = prop.h ?? 90;
    const sway = Math.sin(time * 2.5 + x * 0.04) * 2.5;
    px(ctx, x - 13, y, 26, 3, '#8c6b36');
    px(ctx, x - 10, y + 3, 20, h - 18, '#5c121f');
    px(ctx, x - 10 + sway * 0.4, y + h - 16, 20, 14, '#4a0d18');
    px(ctx, x - 2, y + 10, 4, h - 34, '#c89b3c');
    px(ctx, x - 7, y + 26, 14, 3, '#c89b3c');
  }
}

// ============================================================================
// INTERACTABLES
// ============================================================================
function drawInteractables(
  ctx: CanvasRenderingContext2D,
  room: RoomDef,
  sim: SimulationState,
  time: number
): void {
  for (const item of room.interactables) {
    const x = Math.round(item.x);
    const y = Math.round(item.y);

    if (item.kind === 'shrine') {
      const lit = sim.flags.activatedShrines.includes(room.id);
      px(ctx, x - 18, y - 6, 36, 6, '#383036');
      px(ctx, x - 13, y - 14, 26, 8, '#262026');
      px(ctx, x - 2, y - 58, 5, 46, '#594e54');
      px(ctx, x - 14, y - 45, 29, 4, '#7d6742');
      px(ctx, x - 1, y - 57, 3, 44, '#cfa048');
      px(ctx, x - 14, y - 9, 14, 4, '#8f1b28');
      if (lit) {
        const flick = Math.sin(time * 12) * 2;
        px(ctx, x - 4, y - 64 - flick, 9, 9 + flick, '#e84848');
        px(ctx, x - 2, y - 66 - flick, 5, 7, '#ffe496');
        drawGlow(ctx, x, y - 50, 74 + flick * 3, 'rgba(232, 168, 72, 0.28)');
      }
    } else if (item.kind === 'lore') {
      px(ctx, x - 8, y - 26, 16, 26, '#3b3438');
      px(ctx, x - 6, y - 30, 12, 5, '#4d444a');
      px(ctx, x - 5, y - 22, 10, 2, '#9c8c7c');
      px(ctx, x - 5, y - 18, 8, 2, '#827366');
      px(ctx, x - 5, y - 14, 10, 2, '#9c8c7c');
    } else if (item.kind === 'lever') {
      const pulled = sim.flags.cloisterShortcutOpen;
      px(ctx, x - 9, y - 10, 18, 10, '#38333a');
      ctx.strokeStyle = '#cfa048';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y - 9);
      ctx.lineTo(x + (pulled ? 12 : -12), y - 28);
      ctx.stroke();
      px(ctx, x + (pulled ? 10 : -14), y - 30, 5, 5, '#e84855');
    } else if (item.kind === 'relic') {
      if (item.relicId && sim.flags.collectedRelics.includes(item.relicId)) continue;
      const bob = Math.sin(time * 4.5) * 4;
      drawGlow(ctx, x, y - 22 + bob, 32, 'rgba(232, 74, 95, 0.34)');
      px(ctx, x - 5, y - 27 + bob, 10, 10, '#0c080a');
      px(ctx, x - 4, y - 26 + bob, 8, 8, '#e83b4a');
      px(ctx, x - 2, y - 24 + bob, 4, 4, '#ffe599');
    }
  }

  // Guilt Effigy
  if (sim.guilt && sim.guilt.roomId === sim.currentRoomId) {
    const gx = Math.round(sim.guilt.x);
    const gy = Math.round(sim.guilt.y);
    const bob = Math.sin(time * 5) * 3;
    drawGlow(ctx, gx, gy - 26 + bob, 44, 'rgba(242, 200, 100, 0.35)');
    px(ctx, gx - 5, gy - 36 + bob, 10, 24, '#f2cc7e');
    px(ctx, gx - 3, gy - 34 + bob, 6, 18, '#fff4cc');
    px(ctx, gx - 8, gy - 28 + bob, 16, 3, '#cfa048');
  }

  // Only show floating [E] interact badge during active gameplay (never on Title Screen!)
  if (sim.phase === 'playing' && !sim.bossActive) {
    const p = sim.player;
    for (const item of room.interactables) {
      if (item.kind === 'relic' && item.relicId && sim.flags.collectedRelics.includes(item.relicId)) continue;
      if (item.kind === 'lever' && sim.flags.cloisterShortcutOpen) continue;
      if (Math.abs(p.x - item.x) < 44 && Math.abs(p.y - item.y) < 48) {
        const ix = Math.round(item.x);
        const iy = Math.round(item.y - (item.kind === 'shrine' ? 74 : 44) + Math.sin(time * 6) * 2);
        px(ctx, ix - 9, iy - 9, 18, 16, '#0e0a0d');
        ctx.strokeStyle = '#cfa048';
        ctx.lineWidth = 1;
        ctx.strokeRect(ix - 8.5, iy - 8.5, 17, 15);
        ctx.fillStyle = '#f5e4bc';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('E', ix, iy + 2);
        break;
      }
    }
  }
}

// ============================================================================
// WEATHERED GOTHIC STONE TILEMAP
// ============================================================================
function drawTilemap(
  ctx: CanvasRenderingContext2D,
  room: RoomDef,
  sim: SimulationState,
  camX: number,
  camY: number
): void {
  const startCol = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const endCol = Math.min(room.widthTiles - 1, Math.ceil((camX + VIRTUAL_WIDTH) / TILE_SIZE) + 1);
  const startRow = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const endRow = Math.min(room.heightTiles - 1, Math.ceil((camY + VIRTUAL_HEIGHT) / TILE_SIZE) + 1);

  for (let ty = startRow; ty <= endRow; ty++) {
    for (let tx = startCol; tx <= endCol; tx++) {
      let tile = room.grid[ty][tx];
      if (tile === 4 && sim.flags.cloisterShortcutOpen) tile = 0;
      if (tile === 0) continue;

      const x = tx * TILE_SIZE;
      const y = ty * TILE_SIZE;

      if (tile === 1) {
        const aboveAir = ty > 0 && room.grid[ty - 1][tx] === 0;
        const hash = (tx * 31 + ty * 17) & 7;
        px(ctx, x, y, TILE_SIZE, TILE_SIZE, hash < 3 ? '#221c20' : '#292227');
        px(ctx, x, y + TILE_SIZE - 1, TILE_SIZE, 1, '#110d10');
        px(ctx, x + (ty % 2 === 0 ? 7 : 13), y, 1, TILE_SIZE, '#110d10');
        if (aboveAir) {
          px(ctx, x, y, TILE_SIZE, 3, '#574d54');
          px(ctx, x, y + 3, TILE_SIZE, 2, '#3a3238');
          if (hash === 1 || hash === 5) {
            px(ctx, x + 3, y, 5, 1, '#80727a');
          }
          if (room.biome === 'courtyard' && hash === 2) {
            px(ctx, x + 2, y, 4, 2, '#42523d');
          }
        }
      } else if (tile === 2) {
        px(ctx, x, y, TILE_SIZE, 6, '#3d343a');
        px(ctx, x, y, TILE_SIZE, 2, '#6d6068');
        px(ctx, x + 2, y + 6, 4, 3, '#262024');
        px(ctx, x + 10, y + 6, 4, 3, '#262024');
      } else if (tile === 3) {
        px(ctx, x, y + 12, TILE_SIZE, 4, '#241e22');
        for (let sx = 1; sx < TILE_SIZE; sx += 5) {
          px(ctx, x + sx + 1, y + 2, 2, 10, '#858091');
          px(ctx, x + sx, y + 7, 4, 5, '#4a4552');
          px(ctx, x + sx + 1, y + 2, 2, 3, '#b82534');
        }
      } else if (tile === 4) {
        px(ctx, x, y, TILE_SIZE, TILE_SIZE, 'rgba(15, 10, 12, 0.55)');
        px(ctx, x + 3, y, 3, TILE_SIZE, '#544f5c');
        px(ctx, x + 10, y, 3, TILE_SIZE, '#544f5c');
        px(ctx, x, y + 6, TILE_SIZE, 3, '#7d6238');
      }
    }
  }

  if (sim.bossActive && room.isBossRoom) {
    const gx = 32;
    const gy = 19 * TILE_SIZE;
    const grad = ctx.createLinearGradient(gx - 8, gy, gx + 16, gy);
    grad.addColorStop(0, 'rgba(232, 180, 90, 0.55)');
    grad.addColorStop(0.5, 'rgba(200, 48, 62, 0.72)');
    grad.addColorStop(1, 'rgba(200, 48, 62, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(gx - 6, gy, 24, 4 * TILE_SIZE);
  }
}

// ============================================================================
// MAIN PIXEL-ART RENDER PIPELINE
// ============================================================================
export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  sim: SimulationState,
  particles: ParticlePool,
  camX: number,
  camY: number,
  shakeX: number,
  shakeY: number
): void {
  const room = ROOMS[sim.currentRoomId];
  const boss = sim.enemies.find((e) => e.isBoss && e.state !== 'dead');
  const isBossPhase2 = Boolean(boss && boss.bossPhase === 2);

  ctx.imageSmoothingEnabled = false;

  drawParallaxBackdrop(ctx, room, camX, sim.time, isBossPhase2);

  ctx.save();
  ctx.translate(Math.round(-camX + shakeX), Math.round(-camY + shakeY));

  for (const prop of room.props) {
    drawProp(ctx, prop, sim.time, isBossPhase2);
  }

  drawTilemap(ctx, room, sim, camX, camY);
  drawInteractables(ctx, room, sim, sim.time);

  // Boss Sacred Pillars of Penance
  for (const pil of sim.pillars) {
    if (pil.timer < pil.telegraphDuration) {
      const p = pil.timer / pil.telegraphDuration;
      ctx.fillStyle = `rgba(242, 184, 75, ${0.15 + p * 0.35})`;
      ctx.fillRect(Math.round(pil.x - pil.w / 2), Math.round(pil.y - pil.h), pil.w, pil.h);
      ctx.fillStyle = '#ffe599';
      ctx.fillRect(Math.round(pil.x - pil.w / 2), Math.round(pil.y - 4), pil.w, 4);
    } else {
      const a = Math.max(0, 1 - (pil.timer - pil.telegraphDuration) / pil.activeDuration);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#e83b4a';
      ctx.fillRect(Math.round(pil.x - pil.w / 2 - 4), Math.round(pil.y - pil.h), pil.w + 8, pil.h);
      ctx.fillStyle = '#ffdf8c';
      ctx.fillRect(Math.round(pil.x - pil.w * 0.32), Math.round(pil.y - pil.h), pil.w * 0.64, pil.h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(pil.x - 4), Math.round(pil.y - pil.h), 8, pil.h);
      ctx.restore();
    }
  }

  // Afterimages
  for (const img of sim.afterimages) {
    const alpha = Math.max(0, (img.life / img.maxLife) * 0.48);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (img.action === 'boss_dash') {
      px(ctx, img.x - 20, img.y - 78, 40, 76, img.tint);
    } else {
      const ghostPlayer = { ...sim.player, x: img.x, y: img.y, facing: img.facing, action: img.action };
      drawPenitent(ctx, ghostPlayer, sim.time, img.tint);
    }
    ctx.restore();
  }

  // Enemies & Boss
  for (const enemy of sim.enemies) {
    drawEnemy(ctx, enemy, sim.time);
  }

  // Player: The Penitent
  drawPenitent(ctx, sim.player, sim.time);

  // Slash Smear Arcs
  for (const arc of sim.slashArcs) {
    drawSlashArc(ctx, arc);
  }

  // Projectiles
  for (const pr of sim.projectiles) {
    const x = Math.round(pr.x);
    const y = Math.round(pr.y);
    if (pr.kind === 'blood_wave') {
      drawGlow(ctx, x, y, 36, 'rgba(232, 48, 66, 0.42)');
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pr.facing, 1);
      ctx.strokeStyle = '#e83446';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(-6, 0, 20, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.strokeStyle = '#ffe599';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-4, 0, 21, -Math.PI * 0.36, Math.PI * 0.36);
      ctx.stroke();
      ctx.restore();
    } else if (pr.kind === 'stone_spike') {
      px(ctx, x - 8, y - 14, 16, 26, '#383036');
      px(ctx, x - 5, y - 22, 10, 12, '#695c63');
      px(ctx, x - 2, y - 26, 4, 8, '#f0b85c');
    } else {
      const isBossOrb = pr.kind === 'boss_ember';
      drawGlow(ctx, x, y, isBossOrb ? 26 : 20, isBossOrb ? 'rgba(242, 164, 52, 0.4)' : 'rgba(196, 86, 210, 0.36)');
      px(ctx, x - pr.radius, y - pr.radius, pr.radius * 2, pr.radius * 2, isBossOrb ? '#e85d38' : '#8f2c7a');
      px(ctx, x - pr.radius * 0.5, y - pr.radius * 0.5, pr.radius, pr.radius, '#fff0c2');
    }
  }

  // Shockwave Rings
  for (const sw of sim.shockwaves) {
    const a = Math.max(0, sw.life / sw.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = sw.lineWidth * a;
    ctx.beginPath();
    ctx.arc(Math.round(sw.x), Math.round(sw.y), sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  particles.render(ctx);

  // Floating Combat Numbers & Parry Callouts
  for (const ft of sim.floatingTexts) {
    const a = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.4));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `bold ${Math.round(9 * ft.scale)}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090608';
    ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    ctx.restore();
  }

  if (!sim.bossActive) {
    for (const door of room.doors) {
      if (door.requiresFlag === 'cloisterShortcutOpen' && !sim.flags.cloisterShortcutOpen) continue;
      const dx = (door.x + door.w / 2) * TILE_SIZE;
      const dy = (door.y + door.h * 0.55) * TILE_SIZE;
      const pulse = 0.35 + Math.sin(sim.time * 4) * 0.25;
      drawGlow(ctx, dx, dy, 26, 'rgba(220, 178, 92, 0.38)', pulse);
    }
  }

  ctx.restore();

  // Cached screen-space gothic vignette
  ctx.drawImage(getVignetteCanvas(), 0, 0);

  // Low-HP Peripheral Crimson Pulse
  if (sim.phase === 'playing' && sim.player.hp > 0 && sim.player.hp / sim.player.maxHp < 0.28) {
    const pulse = 0.18 + Math.sin(sim.time * 7) * 0.1;
    ctx.strokeStyle = `rgba(180, 18, 32, ${pulse})`;
    ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }

  if (sim.screenFlashTimer > 0) {
    ctx.fillStyle = sim.screenFlashColor;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }

  if (sim.roomTransitionAlpha > 0) {
    ctx.fillStyle = `rgba(7, 5, 7, ${sim.roomTransitionAlpha})`;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  }
}

export function computeCameraTarget(
  sim: SimulationState,
  currentCamX: number,
  currentCamY: number,
  dt: number
): { camX: number; camY: number } {
  const room = ROOMS[sim.currentRoomId];
  const { width: roomW, height: roomH } = getRoomPixelSize(room);

  let targetX: number;
  let targetY: number;

  if (sim.phase === 'title') {
    targetX = 20;
    targetY = roomH - VIRTUAL_HEIGHT;
  } else {
    const lookAhead = sim.player.facing * 42;
    targetX = sim.player.x + lookAhead - VIRTUAL_WIDTH * 0.5;
    targetY = sim.player.y - 36 - VIRTUAL_HEIGHT * 0.54;
  }

  targetX = Math.max(0, Math.min(Math.max(0, roomW - VIRTUAL_WIDTH), targetX));
  targetY = Math.max(0, Math.min(Math.max(0, roomH - VIRTUAL_HEIGHT), targetY));

  const smooth = 1 - Math.exp(-dt * 8.5);
  return {
    camX: currentCamX + (targetX - currentCamX) * smooth,
    camY: currentCamY + (targetY - currentCamY) * smooth,
  };
}
