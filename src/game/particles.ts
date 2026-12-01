export type ParticleKind = 'blood' | 'spark' | 'ash' | 'ember' | 'dust' | 'crimson' | 'gold' | 'stone';

interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  color: string;
}

const POOL_SIZE = 540;

export class ParticlePool {
  private pool: Particle[];
  private cursor = 0;

  constructor() {
    this.pool = [];
    for (let i = 0; i < POOL_SIZE; i++) {
      this.pool.push({
        active: false,
        kind: 'ash',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 2,
        life: 0,
        maxLife: 1,
        gravity: 0,
        drag: 1,
        color: '#c4b8a8',
      });
    }
  }

  clear(): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      this.pool[i].active = false;
    }
  }

  spawn(
    kind: ParticleKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    gravity: number,
    drag: number,
    color: string
  ): void {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_SIZE;
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.gravity = gravity;
    p.drag = drag;
    p.color = color;
  }

  burstBlood(x: number, y: number, dir: number, count = 18, heavy = false): void {
    const palette = ['#8f111c', '#b81d2b', '#e03140', '#5e0a12'];
    for (let i = 0; i < count; i++) {
      const speed = (heavy ? 75 : 48) + Math.random() * (heavy ? 185 : 125);
      const angle = (dir >= 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.45 - 0.25;
      this.spawn(
        'blood',
        x + (Math.random() - 0.5) * 8,
        y + (Math.random() - 0.5) * 10,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - Math.random() * 45,
        heavy && i % 3 === 0 ? 3 : 2,
        0.32 + Math.random() * 0.42,
        460,
        0.96,
        palette[i % palette.length]
      );
    }
  }

  burstSparks(x: number, y: number, dir: number, count = 16, golden = true): void {
    const palette = golden
      ? ['#fff5cf', '#f6d38b', '#e8a848', '#d97828']
      : ['#ffffff', '#dce4f0', '#a9b8cc', '#e8c47a'];
    for (let i = 0; i < count; i++) {
      const speed = 70 + Math.random() * 190;
      const angle =
        dir === 0
          ? Math.random() * Math.PI * 2
          : (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.9;
      this.spawn(
        'spark',
        x + (Math.random() - 0.5) * 6,
        y + (Math.random() - 0.5) * 6,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 35,
        i % 3 === 0 ? 2.5 : 1.5,
        0.22 + Math.random() * 0.34,
        240,
        0.94,
        palette[i % palette.length]
      );
    }
  }

  burstDust(x: number, y: number, count = 8, spread = 1): void {
    const palette = ['#7a6e65', '#9c8f84', '#59504a'];
    for (let i = 0; i < count; i++) {
      this.spawn(
        'dust',
        x + (Math.random() - 0.5) * 14 * spread,
        y - Math.random() * 4,
        (Math.random() - 0.5) * 85 * spread,
        -15 - Math.random() * 48,
        2 + Math.random() * 2,
        0.26 + Math.random() * 0.3,
        65,
        0.92,
        palette[i % palette.length]
      );
    }
  }

  burstCrimsonMist(x: number, y: number, count = 20): void {
    const palette = ['#e83b4a', '#b81d2b', '#ff8c94', '#f2c15a'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 22 + Math.random() * 88;
      this.spawn(
        'crimson',
        x + (Math.random() - 0.5) * 12,
        y + (Math.random() - 0.5) * 16,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 35,
        2 + Math.random() * 2,
        0.35 + Math.random() * 0.48,
        -45,
        0.95,
        palette[i % palette.length]
      );
    }
  }

  burstStone(x: number, y: number, count = 16): void {
    const palette = ['#574e4a', '#736760', '#3d3633', '#9c8b7e'];
    for (let i = 0; i < count; i++) {
      this.spawn(
        'stone',
        x + (Math.random() - 0.5) * 24,
        y - 4,
        (Math.random() - 0.5) * 180,
        -90 - Math.random() * 140,
        2 + Math.floor(Math.random() * 3),
        0.4 + Math.random() * 0.4,
        520,
        0.97,
        palette[i % palette.length]
      );
    }
  }

  spawnAmbientAsh(camX: number, camY: number, viewW: number, viewH: number, isBossPhase2: boolean): void {
    if (Math.random() > (isBossPhase2 ? 0.55 : 0.3)) return;
    const isEmber = isBossPhase2 ? Math.random() < 0.65 : Math.random() < 0.16;
    this.spawn(
      isEmber ? 'ember' : 'ash',
      camX + Math.random() * (viewW + 40),
      isEmber ? camY + viewH + 4 : camY - 6,
      -12 - Math.random() * 18,
      isEmber ? -24 - Math.random() * 32 : 12 + Math.random() * 18,
      isEmber ? 2 : 1.5,
      3.5 + Math.random() * 3.0,
      0,
      1,
      isEmber ? (Math.random() < 0.5 ? '#f29f38' : '#e84848') : '#9c928c'
    );
  }

  update(dt: number): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      const damp = Math.pow(p.drag, dt * 60);
      p.vx *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = p.kind === 'ash' ? alpha * 0.52 : alpha;
      ctx.fillStyle = p.color;
      const sz = Math.max(1, Math.round(p.size));
      if (p.kind === 'spark') {
        // Directional pixel streak for sparks
        ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
        ctx.fillRect(Math.round(p.x - p.vx * 0.015), Math.round(p.y - p.vy * 0.015), Math.max(1, sz - 1), Math.max(1, sz - 1));
      } else {
        ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
      }
    }
    ctx.globalAlpha = 1;
  }
}
