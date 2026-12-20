import type { SurfaceType, WeatherMode } from '../game/types';

/**
 * Procedural Web Audio soundscape for Raigad Fort.
 * Synthesizes Sahyadri wind, monsoon rain, rolling thunder, distant temple bells,
 * waterfall mist roar, stone/mud/wet footsteps, lake ambience, bird calls,
 * water sip/refill cues, and ceremonial discovery/relic chimes with zero external files.
 */
export class RaigadAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private waterGain: GainNode | null = null;
  private waterfallGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private started = false;
  private muted = false;
  private volume = 0.7;
  private weather: WeatherMode = 'mist';
  private nextBirdAt = 4;
  private nextBellAt = 11;

  unlock(): void {
    if (this.started) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Create reusable 2s white noise buffer
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        // Slightly warm brown/pink blend
        lastOut = (lastOut + 0.03 * white) / 1.03;
        data[i] = lastOut * 2.2 + white * 0.14;
      }
      this.noiseBuf = noiseBuf;

      // Wind bed (bandpass swept gently)
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 0.9;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.14;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSrc.start();
      this.windGain = windGain;

      // Monsoon rain bed
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'highpass';
      rainFilter.frequency.value = 1400;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(master);
      rainSrc.start();
      this.rainGain = rainGain;

      // Gangasagar water lapping bed
      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = noiseBuf;
      waterSrc.loop = true;
      const waterFilter = ctx.createBiquadFilter();
      waterFilter.type = 'lowpass';
      waterFilter.frequency.value = 620;
      const waterGain = ctx.createGain();
      waterGain.gain.value = 0;
      waterSrc.connect(waterFilter);
      waterFilter.connect(waterGain);
      waterGain.connect(master);
      waterSrc.start();
      this.waterGain = waterGain;

      // Monsoon cliff waterfall roar bed
      const fallSrc = ctx.createBufferSource();
      fallSrc.buffer = noiseBuf;
      fallSrc.loop = true;
      const fallFilter = ctx.createBiquadFilter();
      fallFilter.type = 'lowpass';
      fallFilter.frequency.value = 880;
      const fallGain = ctx.createGain();
      fallGain.gain.value = 0;
      fallSrc.connect(fallFilter);
      fallFilter.connect(fallGain);
      fallGain.connect(master);
      fallSrc.start();
      this.waterfallGain = fallGain;

      this.started = true;
      this.applyMix(0, 999, 999);
    } catch {
      // Audio unavailable in restricted sandbox
    }
  }

  setVolume(vol: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.08);
    }
  }

  setWeather(weather: WeatherMode): void {
    this.weather = weather;
  }

  update(
    elapsedSec: number,
    distToLake: number,
    isPaused: boolean,
    distToTemple = 80,
    distToWaterfall = 999,
  ): void {
    if (!this.started || !this.ctx) return;
    if (isPaused) {
      this.masterGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      return;
    }
    this.masterGain?.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.12);
    this.applyMix(distToLake, distToTemple, distToWaterfall);

    if (this.weather !== 'monsoon' && elapsedSec >= this.nextBirdAt) {
      this.playBirdChirp();
      this.nextBirdAt = elapsedSec + 5 + Math.random() * 8;
    }
    if (elapsedSec >= this.nextBellAt) {
      this.playDistantTempleBell(distToTemple);
      this.nextBellAt = elapsedSec + 14 + Math.random() * 14;
    }
  }

  private applyMix(distToLake: number, _distToTemple: number, distToWaterfall: number): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const targetWind = this.weather === 'monsoon' ? 0.24 : this.weather === 'mist' ? 0.16 : 0.09;
    const targetRain = this.weather === 'monsoon' ? 0.24 : 0;
    const lakeProx = Math.max(0, 1 - distToLake / 26);
    const targetWater = lakeProx * lakeProx * 0.24;
    const fallProx = this.weather === 'monsoon' ? Math.max(0, 1 - distToWaterfall / 56) : this.weather === 'mist' ? Math.max(0, 1 - distToWaterfall / 36) * 0.35 : 0;
    const targetFall = fallProx * fallProx * 0.2;

    this.windGain?.gain.setTargetAtTime(targetWind, t, 0.4);
    this.rainGain?.gain.setTargetAtTime(targetRain, t, 0.35);
    this.waterGain?.gain.setTargetAtTime(targetWater, t, 0.3);
    this.waterfallGain?.gain.setTargetAtTime(targetFall, t, 0.45);
  }

  playFootstep(running: boolean, surface: SurfaceType = 'stone'): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;

    if (surface === 'stone') {
      // Crisp basalt stone click + subtle heel body
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const pitch = (running ? 168 : 138) * (0.9 + Math.random() * 0.2);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.055);
      gain.gain.setValueAtTime(running ? 0.14 : 0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.07);
    } else if (surface === 'mud') {
      // Soft muffled earth / grass crunch
      if (this.noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.setValueAtTime(320 + Math.random() * 140, t);
        flt.Q.value = 1.1;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(running ? 0.16 : 0.095, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
        src.connect(flt);
        flt.connect(gain);
        gain.connect(this.masterGain);
        src.start(t, Math.random() * 1.2, 0.11);
      }
    } else {
      // Wet rain-slick stone splash + damp tap
      const osc = this.ctx.createOscillator();
      const gTap = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110 * (0.9 + Math.random() * 0.2), t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.055);
      gTap.gain.setValueAtTime(running ? 0.12 : 0.075, t);
      gTap.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(gTap);
      gTap.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.07);

      if (this.noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'highpass';
        flt.frequency.setValueAtTime(2100 + Math.random() * 800, t);
        const gSplash = this.ctx.createGain();
        gSplash.gain.setValueAtTime(running ? 0.1 : 0.055, t);
        gSplash.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        src.connect(flt);
        flt.connect(gSplash);
        gSplash.connect(this.masterGain);
        src.start(t, Math.random() * 1.4, 0.1);
      }
    }
  }

  /** Rolling distant Sahyadri thunderclap triggered right after a lightning flash */
  playThunder(intensity = 1): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(190, t);
    flt.frequency.exponentialRampToValueAtTime(58, t + 2.8);
    const gain = this.ctx.createGain();
    const peak = Math.min(0.45, 0.24 * intensity);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.16);
    gain.gain.exponentialRampToValueAtTime(peak * 0.45, t + 0.9);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 3.1);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(this.masterGain);
    src.start(t, Math.random() * 0.5, 3.2);
  }

  /** Refreshing water sip cue */
  playWaterSip(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [320, 480].forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const s = t + i * 0.085;
      osc.frequency.setValueAtTime(f, s);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, s + 0.09);
      gain.gain.setValueAtTime(0.001, s);
      gain.gain.linearRampToValueAtTime(0.09, s + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, s + 0.12);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(s);
      osc.stop(s + 0.13);
    });
  }

  /** Sparkling water bottle refill sound near Gangasagar / well */
  playWaterRefill(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [440, 554, 659].forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const s = t + i * 0.07;
      osc.frequency.setValueAtTime(f, s);
      gain.gain.setValueAtTime(0.001, s);
      gain.gain.linearRampToValueAtTime(0.065, s + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, s + 0.3);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(s);
      osc.stop(s + 0.32);
    });
  }

  /** Bright metallic coin/seal pickup chime */
  playCollectibleChime(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [587.33, 880, 1174.66].forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const s = t + i * 0.055;
      osc.frequency.setValueAtTime(f, s);
      gain.gain.setValueAtTime(0.001, s);
      gain.gain.linearRampToValueAtTime(0.09, s + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, s + 0.65);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(s);
      osc.stop(s + 0.7);
    });
  }

  /** Soft resonant distant temple bell carried across the fort plateau */
  private playDistantTempleBell(distToTemple: number): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const prox = Math.max(0.22, Math.min(1, 1 - distToTemple / 160));
    const t = this.ctx.currentTime;
    const partials = [
      { f: 261.63, amp: 0.055 * prox, dur: 2.8 },
      { f: 523.25, amp: 0.032 * prox, dur: 2.1 },
      { f: 783.99, amp: 0.016 * prox, dur: 1.4 },
    ];
    partials.forEach((p) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(p.amp, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + p.dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + p.dur + 0.05);
    });
  }

  playLand(strength: number): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(84, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.12);
    gain.gain.setValueAtTime(Math.min(0.24, 0.1 + strength * 0.1), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  /** Resonant Maratha temple bell / brass chime when discovering a landmark */
  playDiscoveryChime(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const freqs = [392, 587.33, 783.99];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.05);
      gain.gain.setValueAtTime(0.0001, t + idx * 0.05);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.18 : 0.08, t + idx * 0.05 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + idx * 0.05 + 1.8);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + idx * 0.05);
      osc.stop(t + idx * 0.05 + 1.9);
    });
  }

  private playBirdChirp(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const base = 1800 + Math.random() * 900;
    for (let i = 0; i < 2; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const s = t + i * 0.14;
      osc.frequency.setValueAtTime(base, s);
      osc.frequency.exponentialRampToValueAtTime(base * 1.28, s + 0.08);
      gain.gain.setValueAtTime(0.0001, s);
      gain.gain.linearRampToValueAtTime(0.024, s + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0005, s + 0.11);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(s);
      osc.stop(s + 0.12);
    }
  }

  dispose(): void {
    try {
      void this.ctx?.close();
    } catch {
      // Ignore
    }
    this.ctx = null;
    this.started = false;
  }
}
