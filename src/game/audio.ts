import { CombatEvent } from './types';

export class GothicAudioEngine {
  private ctx: AudioContext | null = null;
  private droneGain: GainNode | null = null;
  private droneStarted = false;
  public muted = false;

  unlock(): void {
    if (this.muted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.droneStarted) {
      this.startLiturgicalDrone();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(muted ? 0 : 0.032, this.ctx.currentTime, 0.12);
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  pauseDrone(): void {
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }
  }

  resumeDrone(): void {
    if (!this.muted && this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(0.032, this.ctx.currentTime, 0.25);
    }
  }

  private startLiturgicalDrone(): void {
    if (!this.ctx) return;
    this.droneStarted = true;
    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(this.muted ? 0 : 0.032, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(210, now);

    gain.connect(filter);
    filter.connect(this.ctx.destination);

    // Somber D-minor cathedral fifth drone (D2 + A2)
    for (const freq of [73.42, 110.0, 146.83]) {
      const osc = this.ctx.createOscillator();
      osc.type = freq < 90 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const subGain = this.ctx.createGain();
      subGain.gain.value = freq < 90 ? 0.45 : 0.28;
      osc.connect(subGain);
      subGain.connect(gain);
      osc.start(now);
    }
    this.droneGain = gain;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, volume: number, q = 1.2): void {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  playEvent(ev: CombatEvent): void {
    if (this.muted || !this.ctx) return;
    const jitter = 0.93 + Math.random() * 0.14;

    switch (ev.type) {
      case 'swing':
        this.playNoise(0.11, 1300 * jitter, 0.09, 1.4);
        this.playTone(320 * jitter, 120, 0.1, 'triangle', 0.06);
        break;
      case 'heavy_swing':
        this.playNoise(0.18, 760 * jitter, 0.14, 1.1);
        this.playTone(220 * jitter, 68, 0.18, 'sawtooth', 0.1);
        break;
      case 'hit_light':
        this.playNoise(0.08, 620 * jitter, 0.15, 0.9);
        this.playTone(170 * jitter, 52, 0.11, 'square', 0.11);
        break;
      case 'hit_heavy':
        this.playNoise(0.14, 420 * jitter, 0.2, 0.8);
        this.playTone(140 * jitter, 38, 0.18, 'sawtooth', 0.16);
        break;
      case 'shield_block':
        this.playTone(980 * jitter, 640, 0.16, 'triangle', 0.14);
        this.playTone(1480 * jitter, 1120, 0.12, 'sine', 0.1);
        break;
      case 'parry_swing':
        this.playTone(620 * jitter, 420, 0.09, 'triangle', 0.07);
        break;
      case 'parry_success':
        // Iconic cathedral steel bell ring + bass drop!
        this.playTone(1180, 1140, 0.42, 'sine', 0.16);
        this.playTone(1760, 1720, 0.34, 'triangle', 0.12, 0.01);
        this.playTone(130, 42, 0.28, 'sawtooth', 0.15);
        break;
      case 'riposte':
        this.playNoise(0.18, 520, 0.22, 0.8);
        this.playTone(260, 45, 0.28, 'sawtooth', 0.18);
        this.playTone(880, 440, 0.22, 'triangle', 0.12, 0.03);
        break;
      case 'dash':
        this.playNoise(0.14, 900 * jitter, 0.09, 1.8);
        break;
      case 'jump':
        this.playTone(140 * jitter, 240, 0.09, 'triangle', 0.05);
        break;
      case 'land':
        this.playNoise(0.06, 260, 0.07, 1.0);
        break;
      case 'step':
        this.playNoise(0.035, 340 * jitter, 0.03, 1.5);
        break;
      case 'plunge_slam':
      case 'boss_slam':
        this.playNoise(0.24, 240, 0.24, 0.7);
        this.playTone(110, 32, 0.28, 'sawtooth', 0.2);
        break;
      case 'prayer':
        this.playTone(220, 440, 0.26, 'sawtooth', 0.11);
        this.playTone(330, 165, 0.32, 'triangle', 0.12, 0.04);
        this.playNoise(0.22, 1100, 0.11, 2.0);
        break;
      case 'heal':
        this.playTone(392, 587, 0.3, 'sine', 0.09);
        this.playTone(587, 784, 0.35, 'triangle', 0.07, 0.08);
        break;
      case 'player_hurt':
        this.playNoise(0.16, 360, 0.22, 0.8);
        this.playTone(150, 48, 0.22, 'sawtooth', 0.16);
        break;
      case 'enemy_die':
        this.playNoise(0.2, 320, 0.16, 0.9);
        this.playTone(190, 48, 0.32, 'sawtooth', 0.12);
        break;
      case 'boss_phase2':
        this.playTone(146.8, 73.4, 0.75, 'sawtooth', 0.18);
        this.playTone(293.6, 220, 0.65, 'triangle', 0.12, 0.05);
        this.playTone(587, 554, 0.55, 'sine', 0.1, 0.1);
        break;
      case 'boss_die':
        this.playTone(293.6, 440, 0.7, 'triangle', 0.14);
        this.playTone(440, 587.3, 0.95, 'sine', 0.13, 0.14);
        this.playTone(146.8, 73.4, 1.1, 'sawtooth', 0.14, 0.05);
        break;
      case 'shrine':
      case 'relic':
        this.playTone(440, 440, 0.5, 'sine', 0.1);
        this.playTone(659.2, 659.2, 0.55, 'triangle', 0.08, 0.08);
        break;
      case 'lever':
        this.playNoise(0.32, 300, 0.18, 0.9);
        this.playTone(120, 62, 0.34, 'square', 0.12);
        break;
      case 'player_die':
        this.playTone(164.8, 73.4, 0.85, 'sawtooth', 0.16);
        this.playTone(220, 110, 0.9, 'triangle', 0.12, 0.12);
        break;
    }
  }
}
