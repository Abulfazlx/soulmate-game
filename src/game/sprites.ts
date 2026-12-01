import { EnemyEntity, PlayerAction, PlayerState, SlashArc } from './types';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawPixelLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  color: string
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rx = Math.round(x0 + dx * t - thickness / 2);
    const ry = Math.round(y0 + dy * t - thickness / 2);
    ctx.fillRect(rx, ry, thickness, thickness);
  }
}

// ============================================================================
// 1. THE PENITENT (PROTAGONIST) — Blasphemous / Dark Souls Gothic Warrior
//    Tall heroic proportions (~52px tall), iron capirote spire helm wrapped in
//    barbed golden thorns, metallic skull-visor, layered fluted pauldrons,
//    flowing multi-strand tattered crimson cloak, and ornate Mea Culpa greatsword.
// ============================================================================
export function drawPenitent(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  time: number,
  overrideTint?: string
): void {
  const flash = p.hitFlashTimer > 0 && !overrideTint;

  // 1) Dynamic Multi-Layer Physics-Driven Tattered Crimson Cloak (behind body)
  if (!overrideTint && p.cape.length >= 2) {
    ctx.save();
    for (let i = 0; i < p.cape.length - 1; i++) {
      const a = p.cape[i];
      const b = p.cape[i + 1];
      const w = Math.max(3, 12 - i * 1.4);
      // Dark obsidian silhouette border
      drawPixelLine(ctx, a.x, a.y + 1, b.x, b.y + 1, Math.round(w + 2), flash ? '#ffffff' : '#18060a');
      // Deep shadow burgundy underside
      drawPixelLine(ctx, a.x, a.y + 1, b.x, b.y + 1, Math.round(w), flash ? '#ffffff' : '#4a0b15');
      // Rich sunlit crimson velvet fold
      drawPixelLine(ctx, a.x, a.y - 1, b.x, b.y - 1, Math.max(2, Math.round(w * 0.62)), flash ? '#ffffff' : i % 2 === 0 ? '#9c1727' : '#b82032');
      // Frayed tattered cloak tails & tarnished gold trim at bottom
      if (i === p.cape.length - 2) {
        px(ctx, b.x - 3, b.y + 2, 2, 4, flash ? '#ffffff' : '#6e0f1c');
        px(ctx, b.x + 1, b.y + 3, 2, 3, flash ? '#ffffff' : '#9c1727');
        px(ctx, b.x - 1, b.y + 1, 3, 1, flash ? '#ffffff' : '#cfa048');
      }
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  ctx.scale(p.facing * p.squashX, p.squashY);

  const act = p.action;
  const t = p.actionTimer;
  const dur = Math.max(0.01, p.actionDuration);
  const progress = Math.min(1, t / dur);

  const C = overrideTint
    ? {
        out: overrideTint,
        dark: overrideTint,
        steel: overrideTint,
        hi: overrideTint,
        rim: overrideTint,
        gold: overrideTint,
        goldHi: overrideTint,
        crimson: overrideTint,
        crimsonHi: overrideTint,
        cloth: overrideTint,
        visor: overrideTint,
        bladeEdge: overrideTint,
        bladeMid: overrideTint,
      }
    : flash
      ? {
          out: '#ffffff',
          dark: '#ffffff',
          steel: '#ffffff',
          hi: '#ffffff',
          rim: '#ffffff',
          gold: '#ffffff',
          goldHi: '#ffffff',
          crimson: '#ffffff',
          crimsonHi: '#ffffff',
          cloth: '#ffffff',
          visor: '#ffffff',
          bladeEdge: '#ffffff',
          bladeMid: '#ffffff',
        }
      : {
          out: '#0b080a',
          dark: '#221f27',
          steel: '#46414f',
          hi: '#7a7487',
          rim: '#b8b2c4',
          gold: '#b88936',
          goldHi: '#ebd082',
          crimson: '#851422',
          crimsonHi: '#c42336',
          cloth: '#181216',
          visor: '#ffd573',
          bladeEdge: '#f2ece4',
          bladeMid: '#767082',
        };

  let bodyY = 0;
  let leanX = 0;
  let legL = 0;
  let legR = 0;
  let swordAngle = -2.35;
  let swordX = -3;
  let swordY = -30;
  let showBladeGlow = p.fervour >= 35 && !overrideTint;

  if (act === 'idle') {
    bodyY = Math.sin(time * 3.1) > 0.2 ? -1 : 0;
    swordAngle = -2.32 + Math.sin(time * 2.4) * 0.04;
    swordX = -2;
    swordY = -29 + bodyY;
  } else if (act === 'kneel' || act === 'heal') {
    bodyY = 8;
    leanX = 2;
    legL = -5;
    legR = 6;
    swordAngle = 1.56;
    swordX = 10;
    swordY = -26;
  } else if (act === 'run') {
    const stride = Math.sin(p.walkCycle * Math.PI);
    bodyY = Math.abs(stride) > 0.6 ? -2 : 0;
    leanX = 4;
    legL = Math.round(stride * 8);
    legR = Math.round(-stride * 8);
    swordAngle = -2.68 + stride * 0.14;
    swordX = -5;
    swordY = -24 + bodyY;
  } else if (act === 'jump') {
    bodyY = -2;
    leanX = 2;
    legL = -5;
    legR = 4;
    swordAngle = -2.42;
    swordX = -4;
    swordY = -28;
  } else if (act === 'fall') {
    bodyY = 0;
    leanX = 1;
    legL = -2;
    legR = 6;
    swordAngle = -1.92;
    swordX = -3;
    swordY = -32;
  } else if (act === 'dash') {
    bodyY = 6;
    leanX = 8;
    legL = -8;
    legR = 7;
    swordAngle = -2.95;
    swordX = -8;
    swordY = -19;
  } else if (act === 'attack1') {
    leanX = progress < 0.25 ? -3 : 7;
    swordAngle = progress < 0.22 ? -2.25 : progress < 0.65 ? 0.34 : 0.88;
    swordX = progress < 0.22 ? -4 : 11;
    swordY = -28;
    legL = -6;
    legR = 7;
  } else if (act === 'attack2') {
    leanX = progress < 0.2 ? 2 : 8;
    swordAngle = progress < 0.22 ? 1.15 : progress < 0.68 ? -1.15 : -1.72;
    swordX = 10;
    swordY = -29;
    legL = -7;
    legR = 8;
  } else if (act === 'attack3') {
    leanX = progress < 0.3 ? -5 : 9;
    bodyY = progress < 0.3 ? -3 : 2;
    swordAngle = progress < 0.32 ? -2.58 : progress < 0.72 ? 0.56 : 0.96;
    swordX = progress < 0.32 ? -2 : 13;
    swordY = progress < 0.32 ? -36 : -23;
    legL = -8;
    legR = 9;
    showBladeGlow = true;
  } else if (act === 'up_attack') {
    bodyY = -3;
    swordAngle = progress < 0.25 ? -0.4 : -1.58;
    swordX = 4;
    swordY = -38;
  } else if (act === 'heavy_charge') {
    leanX = -6;
    bodyY = 3;
    legL = -7;
    legR = 6;
    swordAngle = 0.03;
    swordX = -6;
    swordY = -25;
    showBladeGlow = true;
  } else if (act === 'heavy_thrust' || act === 'riposte') {
    leanX = 10;
    bodyY = 2;
    legL = -9;
    legR = 10;
    swordAngle = 0.0;
    swordX = 15;
    swordY = -25;
    showBladeGlow = true;
  } else if (act === 'plunge') {
    bodyY = -2;
    swordAngle = Math.PI * 0.5;
    swordX = 2;
    swordY = -13;
    showBladeGlow = true;
  } else if (act === 'plunge_land') {
    bodyY = 9;
    leanX = 3;
    swordAngle = Math.PI * 0.5;
    swordX = 8;
    swordY = -17;
  } else if (act === 'parry' || act === 'parry_success') {
    leanX = -2;
    legL = -6;
    legR = 6;
    swordAngle = -1.22;
    swordX = 10;
    swordY = -26;
  } else if (act === 'prayer_cast') {
    bodyY = -3;
    leanX = -2;
    swordAngle = -1.56;
    swordX = 9;
    swordY = -36;
    showBladeGlow = true;
  } else if (act === 'hurt') {
    leanX = -6;
    bodyY = 1;
    swordAngle = -2.0;
  } else if (act === 'dead') {
    ctx.rotate(-Math.PI * 0.47);
    ctx.translate(4, 11);
  }

  // Ground shadow
  if (!overrideTint && p.grounded && act !== 'dead') {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-12, -2, 24, 4);
  }

  // ---- ARTICULATED KNEE-GREAVES & SABATONS ----
  // Back Leg
  drawPixelLine(ctx, -3 + leanX * 0.3, -19 + bodyY, -4 + legL * 0.55, -10 + bodyY * 0.4, 4, C.cloth);
  drawPixelLine(ctx, -4 + legL * 0.55, -10 + bodyY * 0.4, -4 + legL, -2, 4, C.dark);
  px(ctx, -5 + legL * 0.55, -11 + bodyY * 0.4, 3, 3, C.hi); // Iron knee cop
  px(ctx, -6 + legL, -3, 7, 3, C.out);
  px(ctx, -5 + legL, -3, 5, 2, C.steel);

  // Front Leg
  drawPixelLine(ctx, 2 + leanX * 0.3, -19 + bodyY, 3 + legR * 0.55, -10 + bodyY * 0.4, 4, C.cloth);
  drawPixelLine(ctx, 3 + legR * 0.55, -10 + bodyY * 0.4, 3 + legR, -2, 4, C.steel);
  px(ctx, 3 + legR * 0.55, -11 + bodyY * 0.4, 3, 3, C.rim); // Gleaming iron knee cop
  px(ctx, 1 + legR, -3, 7, 3, C.out);
  px(ctx, 2 + legR, -3, 5, 2, C.hi);

  // ---- LAYERED PENITENT SURCOAT & TUNIC ----
  px(ctx, -7 + leanX * 0.45, -22 + bodyY, 14, 9, C.out);
  px(ctx, -6 + leanX * 0.45, -21 + bodyY, 12, 7, C.cloth);
  px(ctx, -3 + leanX * 0.45, -21 + bodyY, 6, 9, C.crimson);
  px(ctx, -1 + leanX * 0.45, -21 + bodyY, 2, 8, C.gold);
  // Metal hip tassets
  px(ctx, -8 + leanX * 0.45, -21 + bodyY, 4, 6, C.steel);
  px(ctx, 4 + leanX * 0.45, -21 + bodyY, 4, 6, C.hi);

  // ---- FLUTED GOTHIC CUIRASS & SPIKED PAULDRONS ----
  const tx = -7 + leanX;
  const ty = -35 + bodyY;
  px(ctx, tx - 1, ty - 1, 16, 15, C.out);
  px(ctx, tx, ty, 14, 14, C.dark);
  px(ctx, tx + 2, ty + 1, 10, 12, C.steel);
  px(ctx, tx + 8, ty + 1, 4, 11, C.hi);
  px(ctx, tx + 11, ty + 2, 1, 9, C.rim);
  // Crimson penitence baldric & gilded chest cross
  drawPixelLine(ctx, tx + 1, ty + 2, tx + 12, ty + 12, 2, C.crimsonHi);
  px(ctx, tx + 6, ty + 4, 2, 6, C.goldHi);
  px(ctx, tx + 4, ty + 6, 6, 2, C.gold);

  // High Crimson Velvet Gorget Collar
  px(ctx, tx - 2, ty - 2, 18, 4, C.out);
  px(ctx, tx - 1, ty - 1, 16, 3, C.crimson);
  px(ctx, tx + 2, ty - 1, 10, 1, C.crimsonHi);

  // Ornate Tiered Gothic Shoulder Pauldrons
  px(ctx, tx - 4, ty - 3, 7, 7, C.out);
  px(ctx, tx - 3, ty - 2, 5, 5, C.steel);
  px(ctx, tx - 2, ty - 2, 2, 3, C.hi);
  px(ctx, tx + 10, ty - 3, 7, 7, C.out);
  px(ctx, tx + 11, ty - 2, 5, 5, C.hi);
  px(ctx, tx + 13, ty - 2, 2, 3, C.rim);

  // ---- ICONIC TALL CONICAL IRON CAPIROTE HELM + BARBED THORN CROWN ----
  const hx = leanX;
  const hy = -36 + bodyY;
  // Sculpted Iron Penitence Mask
  px(ctx, hx - 5, hy - 9, 11, 10, C.out);
  px(ctx, hx - 4, hy - 8, 9, 8, C.dark);
  px(ctx, hx - 1, hy - 8, 6, 8, C.steel);
  px(ctx, hx + 2, hy - 8, 2, 7, C.hi);
  px(ctx, hx + 4, hy - 7, 1, 5, C.rim);
  // Piercing Glowing Visor Eye Slit
  px(ctx, hx + 1, hy - 5, 4, 2, C.out);
  px(ctx, hx + 2, hy - 5, 2, 1, C.visor);

  // Tall Tapered Gothic Conical Capirote Spire (17px tall!)
  const spireWidths = [9, 9, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1];
  for (let row = 0; row < spireWidths.length; row++) {
    const sw = spireWidths[row];
    const sx = Math.round(hx - sw / 2);
    const sy = hy - 9 - row;
    px(ctx, sx - 1, sy, sw + 2, 1, C.out);
    px(ctx, sx, sy, sw, 1, C.dark);
    if (sw >= 3) px(ctx, sx + Math.floor(sw / 2), sy, Math.ceil(sw / 2), 1, C.steel);
    if (sw >= 4) px(ctx, sx + sw - 2, sy, 1, 1, C.hi);
    if (sw >= 5 && row % 2 === 0) px(ctx, sx + sw - 1, sy, 1, 1, C.rim);
  }
  // Spiral Barbed Golden Thorn Crown around the Helm
  px(ctx, hx - 5, hy - 10, 11, 2, C.gold);
  px(ctx, hx - 2, hy - 10, 6, 1, C.goldHi);
  px(ctx, hx - 4, hy - 16, 8, 1, C.gold);
  px(ctx, hx - 6, hy - 11, 2, 1, C.goldHi);
  px(ctx, hx + 5, hy - 12, 2, 1, C.goldHi);
  px(ctx, hx - 5, hy - 17, 2, 1, C.goldHi);
  px(ctx, hx + 4, hy - 17, 2, 1, C.gold);

  // ---- ORNATE BARBED GREATSWORD ("MEA CULPA") ----
  ctx.save();
  ctx.translate(Math.round(swordX + leanX * 0.55), Math.round(swordY));
  px(ctx, -3, -2, 6, 5, C.out);
  px(ctx, -2, -1, 4, 3, C.hi);
  ctx.rotate(swordAngle);

  // Thorned Pommel & Crimson Hilt
  px(ctx, -8, -2, 4, 4, C.gold);
  px(ctx, -7, -1, 2, 2, C.goldHi);
  px(ctx, -4, -1, 6, 2, C.crimsonHi);
  // Sculpted Gothic Crossguard with Curved Quillons
  px(ctx, 1, -7, 4, 14, C.out);
  px(ctx, 2, -6, 2, 12, C.gold);
  px(ctx, 4, -8, 2, 3, C.goldHi);
  px(ctx, 4, 5, 2, 3, C.goldHi);
  px(ctx, 2, -1, 2, 2, C.crimsonHi);
  // Long Broad Tapered Greatsword Blade (38px!)
  px(ctx, 4, -3, 31, 6, C.out);
  px(ctx, 5, -2, 29, 4, C.bladeMid);
  px(ctx, 5, -2, 29, 2, C.bladeEdge);
  // Sharp Needle Tip
  px(ctx, 34, -2, 5, 4, C.out);
  px(ctx, 34, -1, 4, 2, C.bladeEdge);
  px(ctx, 38, -1, 2, 2, '#ffffff');
  // Glowing Blood-Rune Fuller when Fervour Ready or Heavy Strike
  if (showBladeGlow) {
    const pulse = 0.65 + Math.sin(time * 13) * 0.35;
    ctx.fillStyle = `rgba(235, 52, 72, ${pulse})`;
    ctx.fillRect(7, -1, 24, 2);
  } else {
    px(ctx, 7, 0, 21, 1, C.dark);
  }
  ctx.restore();

  // Parry Golden Guard Arc Glint
  if ((act === 'parry' || act === 'parry_success') && !overrideTint) {
    const glint = act === 'parry_success' ? 1 : Math.max(0, 1 - t / 0.24);
    ctx.save();
    ctx.globalAlpha = glint * 0.92;
    ctx.strokeStyle = '#ffe296';
    ctx.lineWidth = act === 'parry_success' ? 3 : 2;
    ctx.beginPath();
    ctx.arc(11, -26, 16 + (1 - glint) * 9, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  // Heavy Thrust Charge Glint
  if (act === 'heavy_charge' && !overrideTint) {
    px(ctx, -12, -26, 10, 2, '#e83b4a');
    px(ctx, -8, -31, 2, 12, '#e83b4a');
    px(ctx, -9, -27, 4, 4, '#fff0b3');
  }

  ctx.restore();
}

// ============================================================================
// 2. ENEMIES & EPIC BOSS — Articulated Gothic Dark-Fantasy Pixel Art
// ============================================================================
export function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyEntity, time: number): void {
  if (e.state === 'dead') return;

  ctx.save();
  ctx.globalAlpha = e.deathAlpha;

  if (e.kind === 'flagellant') {
    drawFlagellant(ctx, e, time);
  } else if (e.kind === 'inquisitor') {
    drawInquisitor(ctx, e, time);
  } else if (e.kind === 'bell_wraith') {
    drawBellWraith(ctx, e, time);
  } else if (e.kind === 'wheel_penitent') {
    drawWheelPenitent(ctx, e, time);
  } else if (e.kind === 'archdeacon') {
    drawArchdeaconBoss(ctx, e, time);
  }

  // High-Visibility Windup Telegraph Starburst Glint (Gold = Parryable, Crimson = Unparryable)
  if (e.state === 'windup' && e.stateTimer >= e.stateDuration * 0.32) {
    const pulse = Math.sin(time * 44) * 0.5 + 0.5;
    const gx = Math.round(e.x + e.facing * (e.isBoss ? 24 : 12));
    const gy = Math.round(e.y - e.h * 0.8);
    ctx.save();
    ctx.fillStyle = e.parryable ? '#ffe48f' : '#ff545e';
    const arm = Math.round((e.isBoss ? 15 : 10) + pulse * 5);
    ctx.fillRect(gx - arm, gy - 1, arm * 2, 2);
    ctx.fillRect(gx - 1, gy - arm, 2, arm * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx - 2, gy - 2, 4, 4);
    ctx.restore();
  }

  // Staggered Golden Halo (Riposte Opening!)
  if (e.state === 'staggered') {
    const gx = Math.round(e.x);
    const gy = Math.round(e.y - e.h - 10);
    ctx.save();
    ctx.strokeStyle = e.staggeredByParry ? '#ffe18c' : '#d4a654';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(gx, gy, 10 + Math.sin(time * 12) * 2, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Overhead HP & Poise Gauge for Engaged Regular Enemies
  if (!e.isBoss && e.hp < e.maxHp && e.state !== 'dying') {
    const bw = Math.max(30, e.w + 8);
    const bx = Math.round(e.x - bw / 2);
    const by = Math.round(e.y - e.h - 13);
    px(ctx, bx - 1, by - 1, bw + 2, 6, '#0b080a');
    px(ctx, bx, by, bw, 3, '#2b1318');
    px(ctx, bx, by, Math.round(bw * (e.hpTrail / e.maxHp)), 3, '#e8c47a');
    px(ctx, bx, by, Math.round(bw * (e.hp / e.maxHp)), 3, '#c72a38');
    px(ctx, bx, by + 3, bw, 1, '#1c1816');
    px(ctx, bx, by + 3, Math.round(bw * (e.poise / e.maxPoise)), 1, '#d9a441');
  }

  ctx.restore();
}

// ---- Archetype 1: FLAGELLANT ACOLYTE (Gaunt Hooded Zealot + Blazing Iron Censer Flail) ----
function drawFlagellant(ctx: CanvasRenderingContext2D, e: EnemyEntity, time: number): void {
  const flash = e.hitFlashTimer > 0;
  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y));
  ctx.scale(e.facing * e.squashX, e.squashY);

  const stride = e.state === 'chase' || e.state === 'patrol' ? Math.sin(e.walkCycle * 2.5) : 0;
  const hunch = e.state === 'windup' ? -5 : e.state === 'attack' ? 8 : e.state === 'staggered' ? -7 : 3;
  const cOut = flash ? '#ffffff' : '#0d090b';
  const cRobe = flash ? '#ffffff' : '#3d302c';
  const cRobeHi = flash ? '#ffffff' : '#69534b';
  const cRed = flash ? '#ffffff' : '#961a28';
  const cIron = flash ? '#ffffff' : '#7a7585';
  const cSkin = flash ? '#ffffff' : '#9c8678';

  ctx.fillStyle = 'rgba(0,0,0,0.46)';
  ctx.fillRect(-12, -2, 24, 4);

  // Bandaged Gaunt Legs
  drawPixelLine(ctx, -3, -16, -4 + stride * 6, -2, 4, cOut);
  drawPixelLine(ctx, -3, -16, -4 + stride * 6, -3, 2, cSkin);
  drawPixelLine(ctx, 2, -16, 3 - stride * 6, -2, 4, cOut);
  drawPixelLine(ctx, 2, -16, 3 - stride * 6, -3, 2, cRobeHi);

  // Layered Tattered Penitent Robe & Ragged Hem
  px(ctx, -9 + hunch * 0.4, -34, 18, 20, cOut);
  px(ctx, -8 + hunch * 0.4, -33, 16, 18, cRobe);
  px(ctx, 0 + hunch * 0.4, -32, 7, 16, cRobeHi);
  // Tattered cloth rags hanging down
  px(ctx, -8 + hunch * 0.4, -15, 3, 5, cRobe);
  px(ctx, -2 + hunch * 0.4, -15, 3, 6, cRed);
  px(ctx, 4 + hunch * 0.4, -15, 3, 4, cRobeHi);
  // Crimson rope belt & shoulder mantle
  px(ctx, -8 + hunch * 0.4, -22, 16, 3, cRed);
  px(ctx, -10 + hunch * 0.5, -34, 20, 5, cOut);
  px(ctx, -9 + hunch * 0.5, -33, 18, 3, cRobeHi);

  // Spiked Iron Penitence Yoke Collar
  px(ctx, -7 + hunch * 0.7, -36, 14, 3, cIron);
  px(ctx, -8 + hunch * 0.7, -38, 2, 3, cIron);
  px(ctx, 6 + hunch * 0.7, -38, 2, 3, cIron);

  // Pointed Draped Executioner Hood
  px(ctx, -6 + hunch * 0.85, -47, 13, 12, cOut);
  px(ctx, -5 + hunch * 0.85, -46, 11, 10, cRobe);
  px(ctx, -2 + hunch * 0.85, -50, 7, 5, cRobeHi);
  px(ctx, -7 + hunch * 0.85, -48, 5, 4, cRobe); // Trailing hood tip
  // Shadowed Face Void + Glowing Zealot Eyes
  px(ctx, 1 + hunch * 0.85, -42, 5, 4, '#080506');
  px(ctx, 3 + hunch * 0.85, -41, 2, 1, flash ? '#ffffff' : '#ff9f38');

  // Gaunt Arm + Swinging Iron Chain & Blazing Spiked Censer!
  const shX = 4 + hunch * 0.6;
  const shY = -30;
  const handX = e.state === 'windup' ? shX - 6 : e.state === 'attack' ? shX + 10 : shX + 5;
  const handY = e.state === 'windup' ? shY - 8 : shY + 5;
  drawPixelLine(ctx, shX, shY, handX, handY, 3, cRobeHi);

  let censerX = handX + 12;
  let censerY = handY + 13 + Math.sin(time * 6.5) * 3;
  if (e.state === 'windup') {
    censerX = handX - 20;
    censerY = handY - 18;
  } else if (e.state === 'attack') {
    censerX = handX + 28;
    censerY = handY - 4;
  }
  drawPixelLine(ctx, handX, handY, censerX, censerY, 2, cIron);
  // Spiked Glowing Censer Orb
  px(ctx, censerX - 6, censerY - 6, 12, 12, cOut);
  px(ctx, censerX - 5, censerY - 5, 10, 10, cIron);
  px(ctx, censerX - 7, censerY - 1, 14, 2, cIron);
  px(ctx, censerX - 1, censerY - 7, 2, 14, cIron);
  px(ctx, censerX - 3, censerY - 3, 6, 6, flash ? '#ffffff' : '#ff6f24');
  px(ctx, censerX - 1, censerY - 1, 3, 3, '#fff0b3');

  ctx.restore();
}

// ---- Archetype 2: SHIELDED INQUISITOR (Armored Cathedral Knight + Bronze Tower Shield + Halberd) ----
function drawInquisitor(ctx: CanvasRenderingContext2D, e: EnemyEntity, _time: number): void {
  const flash = e.hitFlashTimer > 0;
  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y));
  ctx.scale(e.facing * e.squashX, e.squashY);

  const stride = e.state === 'chase' || e.state === 'patrol' ? Math.sin(e.walkCycle * 2.2) : 0;
  const lean = e.state === 'windup' ? -5 : e.state === 'attack' ? 9 : e.state === 'staggered' ? -7 : 0;

  const cOut = flash ? '#ffffff' : '#0a0709';
  const cPlate = flash ? '#ffffff' : '#322f3b';
  const cPlateHi = flash ? '#ffffff' : '#6c677d';
  const cRim = flash ? '#ffffff' : '#b2acc2';
  const cBronze = flash ? '#ffffff' : '#b58435';
  const cBronzeHi = flash ? '#ffffff' : '#edd082';
  const cPlume = flash ? '#ffffff' : '#a81b2c';

  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.fillRect(-16, -2, 32, 4);

  // Heavy Plate Greaves
  px(ctx, -8 + stride * 5, -20, 6, 20, cOut);
  px(ctx, -7 + stride * 5, -19, 4, 17, cPlate);
  px(ctx, 2 - stride * 5, -20, 6, 20, cOut);
  px(ctx, 3 - stride * 5, -19, 4, 17, cPlateHi);
  px(ctx, 5 - stride * 5, -18, 1, 14, cRim);

  // Towering Gothic Breastplate & Crimson Tabard
  px(ctx, -12 + lean * 0.4, -41, 24, 24, cOut);
  px(ctx, -11 + lean * 0.4, -40, 22, 22, cPlate);
  px(ctx, -3 + lean * 0.4, -39, 13, 20, cPlateHi);
  px(ctx, 7 + lean * 0.4, -38, 2, 16, cRim);
  px(ctx, -3 + lean * 0.4, -24, 8, 13, cPlume);
  px(ctx, -1 + lean * 0.4, -24, 3, 12, cBronzeHi);

  // Fluted Gothic Sallet Helm & Flowing Crimson Plume
  px(ctx, -7 + lean * 0.6, -54, 15, 14, cOut);
  px(ctx, -6 + lean * 0.6, -53, 13, 12, cPlate);
  px(ctx, 0 + lean * 0.6, -53, 7, 11, cPlateHi);
  px(ctx, -3 + lean * 0.6, -58, 7, 5, cBronze);
  px(ctx, -1 + lean * 0.6, -58, 3, 4, cBronzeHi);
  // Flowing Crimson Horsehair Crest
  px(ctx, -14 + lean * 0.6, -55, 9, 4, cPlume);
  px(ctx, -18 + lean * 0.6, -51, 7, 6, cPlume);
  px(ctx, -20 + lean * 0.6, -46, 5, 5, '#70101b');
  px(ctx, 1 + lean * 0.6, -47, 6, 2, cOut);
  px(ctx, 3 + lean * 0.6, -47, 3, 1, '#ffd573');

  // Towering Crescent Halberd
  ctx.save();
  ctx.translate(lean, -34);
  const hAngle = e.state === 'windup' ? -2.4 : e.state === 'attack' ? 0.5 : -1.42;
  ctx.rotate(hAngle);
  px(ctx, -16, -2, 58, 4, cOut);
  px(ctx, -15, -1, 56, 2, '#59402e');
  px(ctx, 28, -12, 16, 15, cOut);
  px(ctx, 29, -11, 13, 12, cPlateHi);
  px(ctx, 39, -10, 4, 10, '#f2ece4');
  px(ctx, 42, -3, 11, 5, cRim);
  ctx.restore();

  // MASSIVE EMBOSSED BRONZE TOWER SHIELD
  const shieldOpen = e.state === 'staggered' || e.state === 'attack' || e.state === 'recover';
  const sx = shieldOpen ? -2 : 9;
  const sy = shieldOpen ? -35 : -42;
  px(ctx, sx, sy, 11, 35, cOut);
  px(ctx, sx + 1, sy + 1, 9, 33, cBronze);
  px(ctx, sx + 2, sy + 2, 7, 31, cPlate);
  px(ctx, sx + 4, sy + 4, 3, 27, cBronzeHi);
  px(ctx, sx + 2, sy + 13, 7, 3, cBronzeHi);

  ctx.restore();
}

// ---- Archetype 3: CHOIR BELL-WRAITH ----
function drawBellWraith(ctx: CanvasRenderingContext2D, e: EnemyEntity, time: number): void {
  const flash = e.hitFlashTimer > 0;
  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y));
  ctx.scale(e.facing * e.squashX, e.squashY);

  const bob = Math.sin(time * 4.5) * 3;
  const cOut = flash ? '#ffffff' : '#0a060b';
  const cRobe = flash ? '#ffffff' : '#2e1933';
  const cRobeHi = flash ? '#ffffff' : '#5e315e';
  const cGold = flash ? '#ffffff' : '#d4a44a';

  for (let i = -2; i <= 2; i++) {
    const wave = Math.sin(time * 7 + i * 1.3) * 3;
    px(ctx, i * 4 - 2, -14 + bob + wave, 3, 11, cOut);
    px(ctx, i * 4 - 1, -14 + bob + wave, 2, 9, cRobe);
  }

  px(ctx, -11, -35 + bob, 22, 24, cOut);
  px(ctx, -10, -34 + bob, 20, 22, cRobe);
  px(ctx, -3, -34 + bob, 11, 20, cRobeHi);
  px(ctx, -2, -34 + bob, 4, 21, cGold);

  ctx.strokeStyle = flash ? '#ffffff' : 'rgba(235, 190, 96, 0.78)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -41 + bob, 12, 0, Math.PI * 2);
  ctx.stroke();

  px(ctx, -7, -47 + bob, 14, 13, cOut);
  px(ctx, -6, -46 + bob, 12, 11, cRobeHi);
  px(ctx, -2, -43 + bob, 7, 7, '#080509');
  px(ctx, 1, -40 + bob, 2, 2, '#ffe08a');

  const shake = e.state === 'windup' ? Math.sin(time * 48) * 3 : 0;
  const bx = 12 + shake;
  const by = -28 + bob;
  px(ctx, bx - 5, by - 5, 11, 12, cOut);
  px(ctx, bx - 4, by - 4, 9, 10, cGold);
  px(ctx, bx - 6, by + 4, 13, 3, '#f2d388');
  px(ctx, bx - 1, by + 7, 3, 3, '#ff6b4a');

  if (e.state === 'windup') {
    const r = 8 + (e.stateTimer / Math.max(0.01, e.stateDuration)) * 24;
    ctx.strokeStyle = 'rgba(242, 204, 120, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// ---- Archetype 4: WHEEL-BOUND PENITENT ----
function drawWheelPenitent(ctx: CanvasRenderingContext2D, e: EnemyEntity, _time: number): void {
  const flash = e.hitFlashTimer > 0;
  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y));
  ctx.scale(e.facing * e.squashX, e.squashY);

  const cOut = flash ? '#ffffff' : '#0b0809';
  const cWood = flash ? '#ffffff' : '#4f3524';
  const cIron = flash ? '#ffffff' : '#696673';
  const cSteelHi = flash ? '#ffffff' : '#c2bdd1';
  const cRed = flash ? '#ffffff' : '#9c1d2c';

  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(-17, -2, 34, 4);

  ctx.save();
  ctx.translate(0, -22);
  ctx.rotate(e.walkCycle * 0.45);

  const R = 20;
  ctx.strokeStyle = cOut;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = cWood;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    drawPixelLine(ctx, 0, 0, Math.cos(a) * R, Math.sin(a) * R, 2, cIron);
    const sx = Math.cos(a) * (R + 5);
    const sy = Math.sin(a) * (R + 5);
    px(ctx, sx - 2, sy - 2, 4, 4, cSteelHi);
  }

  px(ctx, -6, -9, 12, 18, cOut);
  px(ctx, -5, -8, 10, 16, cRed);
  px(ctx, -3, -13, 7, 7, '#a89c8e');
  px(ctx, 0, -10, 2, 2, '#ff684a');
  px(ctx, -8, -2, 16, 3, cIron);

  ctx.restore();

  if (e.state === 'windup' || e.state === 'attack') {
    px(ctx, -11, -4, 4, 2, '#ffe18c');
    px(ctx, -17, -6, 3, 2, '#ff8c38');
  }

  ctx.restore();
}

// ============================================================================
// 3. EPIC TWO-PHASE BOSS: MALAKOR, THE WEEPING ARCHDEACON
// ============================================================================
function drawArchdeaconBoss(ctx: CanvasRenderingContext2D, e: EnemyEntity, time: number): void {
  const flash = e.hitFlashTimer > 0;
  const p2 = e.bossPhase === 2;
  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y));
  ctx.scale(e.facing * e.squashX, e.squashY);

  const stride = e.state === 'chase' ? Math.sin(e.walkCycle * 2) : 0;
  const breathe = Math.sin(time * 2.8) * 1.5;
  let lean = 0;
  let bodyY = breathe;

  if (e.state === 'windup') {
    lean = -8;
    bodyY = 4;
  } else if (e.state === 'attack') {
    lean = e.bossPattern === 'sanctified_dash' ? 14 : 10;
    bodyY = 2;
  } else if (e.state === 'staggered' || e.state === 'phase_shift') {
    lean = -5;
    bodyY = 12;
  }

  const cOut = flash ? '#ffffff' : '#090608';
  const cObsidian = flash ? '#ffffff' : '#241e26';
  const cSteel = flash ? '#ffffff' : '#4f4859';
  const cGold = flash ? '#ffffff' : '#cfa042';
  const cGoldHi = flash ? '#ffffff' : '#fae096';
  const cCrimson = flash ? '#ffffff' : p2 ? '#b81a2c' : '#7a1220';
  const cCrimsonHi = flash ? '#ffffff' : p2 ? '#e8384a' : '#a81e30';

  ctx.fillStyle = p2 ? 'rgba(180, 26, 44, 0.34)' : 'rgba(0, 0, 0, 0.58)';
  ctx.fillRect(-30, -4, 60, 7);

  if (p2 && !flash) {
    ctx.save();
    ctx.translate(lean * 0.6, -68 + bodyY);
    ctx.strokeStyle = 'rgba(232, 74, 74, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 28 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + time * 0.45;
      drawPixelLine(ctx, Math.cos(a) * 25, Math.sin(a) * 25, Math.cos(a) * 36, Math.sin(a) * 36, 2, '#f2b84b');
    }
    ctx.restore();
  }

  const billow = Math.sin(time * 4.2) * 5;
  px(ctx, -28 - billow * 0.4, -56 + bodyY, 24, 54, cOut);
  px(ctx, -27 - billow * 0.4, -55 + bodyY, 22, 52, cCrimson);
  px(ctx, -26 - billow * 0.4, -5, 21, 3, cGold);

  px(ctx, -14 + stride * 7, -27, 10, 27, cOut);
  px(ctx, -13 + stride * 7, -26, 8, 24, cObsidian);
  px(ctx, -10 + stride * 7, -25, 3, 22, cGold);
  px(ctx, 4 - stride * 7, -27, 10, 27, cOut);
  px(ctx, 5 - stride * 7, -26, 8, 24, cSteel);
  px(ctx, 9 - stride * 7, -25, 3, 22, cGoldHi);

  const tx = -18 + lean * 0.4;
  const ty = -63 + bodyY;
  px(ctx, tx - 1, ty - 1, 38, 40, cOut);
  px(ctx, tx, ty, 36, 38, cObsidian);
  px(ctx, tx + 6, ty + 2, 24, 34, cSteel);
  px(ctx, tx + 15, ty + 3, 6, 32, cGold);
  px(ctx, tx + 8, ty + 9, 20, 3, cGoldHi);
  px(ctx, tx + 10, ty + 16, 16, 3, cGold);
  px(ctx, tx + 12, ty + 23, 12, 3, cGold);
  px(ctx, tx + 7, ty + 32, 22, 24, cOut);
  px(ctx, tx + 8, ty + 33, 20, 22, cCrimsonHi);
  px(ctx, tx + 16, ty + 33, 4, 21, cGoldHi);

  px(ctx, tx - 7, ty - 4, 15, 14, cOut);
  px(ctx, tx - 6, ty - 3, 13, 12, cGold);
  px(ctx, tx - 4, ty - 1, 9, 8, cObsidian);
  px(ctx, tx + 28, ty - 4, 15, 14, cOut);
  px(ctx, tx + 29, ty - 3, 13, 12, cGoldHi);
  px(ctx, tx + 31, ty - 1, 9, 8, cSteel);

  const hx = lean * 0.65;
  const hy = -65 + bodyY;
  px(ctx, hx - 9, hy - 14, 18, 15, cOut);
  px(ctx, hx - 8, hy - 13, 16, 13, p2 ? '#3d1620' : cGold);
  if (!p2) {
    px(ctx, hx - 4, hy - 12, 10, 11, cGoldHi);
    px(ctx, hx - 3, hy - 8, 3, 2, cOut);
    px(ctx, hx + 3, hy - 8, 3, 2, cOut);
    const tearLen = 5 + Math.floor((time * 8) % 5);
    px(ctx, hx - 2, hy - 6, 2, tearLen, '#fff2b3');
    px(ctx, hx + 4, hy - 6, 2, tearLen, '#fff2b3');
  } else {
    px(ctx, hx - 8, hy - 13, 5, 12, cGold);
    px(ctx, hx + 4, hy - 6, 4, 6, cGold);
    px(ctx, hx - 2, hy - 9, 4, 3, '#ff3344');
    px(ctx, hx + 4, hy - 9, 4, 3, '#ff3344');
    px(ctx, hx - 1, hy - 8, 2, 1, '#ffffff');
    px(ctx, hx + 5, hy - 8, 2, 1, '#ffffff');
  }

  px(ctx, hx - 10, hy - 22, 20, 9, cOut);
  px(ctx, hx - 9, hy - 21, 18, 7, cCrimson);
  px(ctx, hx - 8, hy - 29, 16, 8, cGold);
  px(ctx, hx - 5, hy - 35, 10, 7, cGoldHi);
  px(ctx, hx - 2, hy - 39, 4, 5, cGoldHi);
  drawPixelLine(ctx, hx - 9, hy - 20, hx - 17, hy - 32, 3, cGold);
  drawPixelLine(ctx, hx + 9, hy - 20, hx + 17, hy - 32, 3, cGoldHi);
  px(ctx, hx - 2, hy - 25, 4, 6, p2 ? '#ff4455' : '#b81d2b');

  ctx.save();
  ctx.translate(Math.round(8 + lean), Math.round(-45 + bodyY));
  let wAngle = -1.2;
  if (e.state === 'windup') {
    wAngle = e.bossPattern === 'sanctified_dash' ? 0.05 : -2.55;
  } else if (e.state === 'attack') {
    wAngle = e.bossPattern === 'sanctified_dash' ? 0.0 : e.bossPattern === 'judgment_slam' ? 1.0 : 0.45;
  } else if (e.state === 'recover') {
    wAngle = 0.85;
  } else if (e.state === 'staggered' || e.state === 'phase_shift') {
    wAngle = 1.45;
  }
  ctx.rotate(wAngle);

  px(ctx, -28, -3, 98, 6, cOut);
  px(ctx, -26, -2, 94, 4, '#47362b');
  px(ctx, 20, -2, 48, 3, cGold);
  px(ctx, 44, -20, 22, 24, cOut);
  px(ctx, 45, -18, 19, 20, cSteel);
  px(ctx, 59, -17, 5, 18, '#f5eee4');
  px(ctx, 48, -10, 8, 8, p2 ? '#ff3b4c' : cGoldHi);
  px(ctx, 66, -5, 18, 9, cOut);
  px(ctx, 66, -3, 15, 5, '#f5eee4');
  px(ctx, 48, 6, 8, 9, cGold);
  px(ctx, 50, 8, 4, 5, p2 ? '#ff4455' : '#ffaa38');

  ctx.restore();
  ctx.restore();
}

// ============================================================================
// 4. MULTI-LAYERED WEAPON SLASH SMEAR ARCS
// ============================================================================
export function drawSlashArc(ctx: CanvasRenderingContext2D, arc: SlashArc): void {
  const t = Math.max(0, arc.life / arc.maxLife);
  ctx.save();
  ctx.translate(Math.round(arc.x), Math.round(arc.y));
  ctx.scale(arc.facing, 1);
  ctx.globalAlpha = Math.pow(t, 0.72);

  if (arc.kind === 'heavy') {
    ctx.fillStyle = arc.color;
    ctx.beginPath();
    ctx.moveTo(-18, -arc.radiusY * t);
    ctx.lineTo(arc.radiusX + 4, 0);
    ctx.lineTo(-18, arc.radiusY * t);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = arc.accentColor;
    ctx.beginPath();
    ctx.moveTo(-6, -arc.radiusY * 0.45 * t);
    ctx.lineTo(arc.radiusX + 12, 0);
    ctx.lineTo(-6, arc.radiusY * 0.45 * t);
    ctx.closePath();
    ctx.fill();
  } else if (arc.kind === 'up') {
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = Math.max(2, 12 * t);
    ctx.beginPath();
    ctx.ellipse(0, 6, arc.radiusX, arc.radiusY, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    ctx.strokeStyle = arc.accentColor;
    ctx.lineWidth = Math.max(1, 4.5 * t);
    ctx.beginPath();
    ctx.ellipse(0, 4, arc.radiusX + 2, arc.radiusY + 2, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (arc.kind === 'plunge') {
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = Math.max(2, 10 * t);
    ctx.beginPath();
    ctx.ellipse(0, 0, arc.radiusX * (1.2 - t * 0.2), arc.radiusY, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = arc.accentColor;
    ctx.lineWidth = Math.max(1, 3.5 * t);
    ctx.beginPath();
    ctx.ellipse(0, -2, arc.radiusX * (1.25 - t * 0.2), arc.radiusY, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  } else {
    const startA = arc.kind === 'light2' ? 0.55 : -1.25;
    const endA = arc.kind === 'light2' ? -1.15 : 0.78;
    const anticlockwise = arc.kind === 'light2';

    ctx.strokeStyle = arc.color;
    ctx.lineWidth = Math.max(2, (arc.kind === 'boss' || arc.kind === 'riposte' ? 18 : 13) * t);
    ctx.beginPath();
    ctx.ellipse(0, 0, arc.radiusX, arc.radiusY, 0, startA, endA, anticlockwise);
    ctx.stroke();

    ctx.strokeStyle = arc.accentColor;
    ctx.lineWidth = Math.max(1, (arc.kind === 'boss' || arc.kind === 'riposte' ? 6.5 : 4.5) * t);
    ctx.beginPath();
    ctx.ellipse(2, 0, arc.radiusX + 3, arc.radiusY + 1, 0, startA, endA, anticlockwise);
    ctx.stroke();

    if (arc.kind === 'riposte') {
      ctx.strokeStyle = '#ffe599';
      ctx.lineWidth = Math.max(1, 5 * t);
      ctx.beginPath();
      ctx.moveTo(-24, -22);
      ctx.lineTo(38, 22);
      ctx.moveTo(-24, 22);
      ctx.lineTo(38, -22);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export type { PlayerAction };
