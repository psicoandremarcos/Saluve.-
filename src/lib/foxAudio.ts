import type { PetSpecies } from '../types/saluve';
/**
 * Motor leve de áudio sintetizado (Web Audio API) para a Raposa Exploradora.
 * - Zero arquivos externos pesados (funciona offline no Android WebView e navegador).
 * - Respeita volume, ativação/desativação e reduz intensidade automaticamente no Modo Calmo.
 * - Desbloqueado suavemente no primeiro toque da criança.
 */

export type FoxSoundKind =
  | 'step'
  | 'run'
  | 'jump'
  | 'sniff'
  | 'tail'
  | 'pet'
  | 'eat'
  | 'eat_happy'
  | 'water'
  | 'soap'
  | 'rinse'
  | 'dry'
  | 'play'
  | 'sleep'
  | 'wake'
  | 'chirp'
  | 'celebrate'
  | 'discover'
  | 'retry'
  | 'drink'
  | 'shake'
  | 'lamp'
  | 'closet'
  | 'star_pop'
  | 'memory_tone'
  | 'click'
  | 'yawn'
  | 'breathe'
  | 'laugh'
  | 'surprise'
  | 'sneeze'
  | 'sad'
  | 'scoop'
  | 'potion'
  | 'compress'
  | 'blanket'
  | 'pillow'
  | 'refuse'
  | 'coin'
  | 'clean_sparkle'
  | 'toilet_done'
  | 'vocal'
  | 'soft_drop'
  | 'squeak'
  | 'tug'
  | 'butterfly'
  | 'box_open'
  | 'splash_big'
  | 'closet_wear'
  | 'emotion_excited'
  | 'emotion_shy'
  | 'emotion_scared'
  | 'emotion_frustrated'
  | 'disc_whoosh'
  | 'rattle_shake'
  | 'bubble_pop'
  | 'sorter_fit'
  | 'plush_hug'
  | 'sensory_chime';

interface AudioSettings {
  enabled: boolean;
  ambientEnabled: boolean;
  volume: number; // 0..1
  calmMode: boolean;
}

class FoxAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private species: PetSpecies = 'fox';
  private settings: AudioSettings = {
    enabled: true,
    ambientEnabled: false,
    volume: 0.55,
    calmMode: false,
  };

  public setSpecies(species: PetSpecies) {
    this.species = species;
  }

  public getSpecies(): PetSpecies {
    return this.species;
  }

  public configure(partial: Partial<AudioSettings>) {
    this.settings = { ...this.settings, ...partial };
    this.syncAmbient();
  }

  public setMuted(muted: boolean) {
    this.settings = { ...this.settings, enabled: !muted };
    this.syncAmbient();
  }

  public isMuted(): boolean {
    return !this.settings.enabled;
  }

  public setVolume(volume: number) {
    this.settings = { ...this.settings, volume: Math.max(0, Math.min(1, volume)) };
    this.syncAmbient();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Soft pink-ish filtered noise for natural breeze/water/footsteps
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private effectiveVolume(): number {
    if (!this.settings.enabled) return 0;
    const v = Math.max(0, Math.min(1, this.settings.volume));
    return this.settings.calmMode ? v * 0.42 : v;
  }

  private syncAmbient() {
    if (!this.settings.enabled || !this.settings.ambientEnabled) {
      this.stopAmbient();
      return;
    }
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const targetGain = this.effectiveVolume() * 0.09;
    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.25);
      return;
    }

    try {
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = this.settings.calmMode ? 420 : 620;
      filter.Q.value = 0.7;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.4);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.ambientSource = src;
      this.ambientGain = gain;
    } catch {
      // Ignore autoplay errors silently
    }
  }

  public stopAmbient() {
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch {
        // Already stopped
      }
      this.ambientSource = null;
    }
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect();
      } catch {
        // Already disconnected
      }
      this.ambientGain = null;
    }
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (ctx && this.settings.ambientEnabled && this.settings.enabled) {
      this.syncAmbient();
    }
  }

  private tone(
    ctx: AudioContext,
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainPeak: number,
    type: OscillatorType = 'sine',
    delay = 0
  ) {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private noiseBurst(
    ctx: AudioContext,
    filterFreq: number,
    q: number,
    duration: number,
    gainPeak: number,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0
  ) {
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.ensureNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.015, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0, Math.random() * 1.2, duration + 0.05);
  }

  public play(kind: FoxSoundKind) {
    const vol = this.effectiveVolume();
    if (vol <= 0.001) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.settings.ambientEnabled && !this.ambientSource) {
      this.syncAmbient();
    }

    const soft = this.settings.calmMode ? 0.72 : 1;
    const isRabbit = this.species === 'rabbit';
    const isBird = this.species === 'bird';
    const isTurtle = this.species === 'turtle';
    const isCapybara = this.species === 'capybara';
    const isHedgehog = this.species === 'hedgehog';

    switch (kind) {
      case 'step':
        if (isRabbit) {
          // Soft cotton-paw hop thump
          this.tone(ctx, 180, 120, 0.08, vol * 0.14, 'sine', 0);
          this.noiseBurst(ctx, 320, 1.5, 0.055, vol * 0.16, 'lowpass', 0.02);
        } else {
          this.noiseBurst(ctx, 210, 1.4, 0.075, vol * 0.22, 'lowpass', 0);
        }
        break;
      case 'run':
        if (isRabbit) {
          this.tone(ctx, 210, 140, 0.07, vol * 0.14, 'sine', 0);
          this.tone(ctx, 240, 160, 0.07, vol * 0.12, 'sine', 0.11);
        } else {
          this.noiseBurst(ctx, 280, 1.2, 0.06, vol * 0.24, 'lowpass', 0);
          this.noiseBurst(ctx, 240, 1.2, 0.06, vol * 0.18, 'lowpass', 0.11);
        }
        break;
      case 'jump':
        if (isRabbit) {
          // Springy boing hop!
          this.tone(ctx, 320, 740 * soft, 0.19, vol * 0.17, 'sine', 0);
          this.tone(ctx, 520, 820 * soft, 0.12, vol * 0.08, 'triangle', 0.06);
          this.tone(ctx, 190, 120, 0.09, vol * 0.11, 'sine', 0.24);
        } else {
          this.tone(ctx, 290, 620 * soft, 0.18, vol * 0.16, 'sine', 0);
          this.tone(ctx, 440, 560 * soft, 0.12, vol * 0.08, 'triangle', 0.08);
        }
        break;
      case 'sniff':
        if (isRabbit) {
          // Fast adorable triple nose sniff
          this.noiseBurst(ctx, 1240, 2.8, 0.055, vol * 0.12, 'bandpass', 0);
          this.noiseBurst(ctx, 1380, 2.8, 0.05, vol * 0.11, 'bandpass', 0.075);
          this.noiseBurst(ctx, 1450, 2.8, 0.05, vol * 0.1, 'bandpass', 0.15);
        } else {
          this.noiseBurst(ctx, 980, 2.5, 0.08, vol * 0.14, 'bandpass', 0);
          this.noiseBurst(ctx, 1120, 2.5, 0.07, vol * 0.12, 'bandpass', 0.12);
        }
        break;
      case 'tail':
        if (isRabbit) {
          this.tone(ctx, 640, 860 * soft, 0.09, vol * 0.1, 'sine', 0);
          this.tone(ctx, 760, 960 * soft, 0.08, vol * 0.08, 'sine', 0.08);
        } else {
          this.tone(ctx, 420, 560 * soft, 0.11, vol * 0.1, 'sine', 0);
          this.tone(ctx, 500, 620 * soft, 0.1, vol * 0.09, 'sine', 0.12);
        }
        break;
      case 'pet':
        if (isRabbit) {
          // Soft gentle bunny tooth-purr & warm chirp
          this.tone(ctx, 460, 620 * soft, 0.12, vol * 0.1, 'sine', 0);
          this.tone(ctx, 580, 740 * soft, 0.12, vol * 0.09, 'sine', 0.1);
        } else {
          // Gentle happy fox purr-chirp
          this.tone(ctx, 360, 490 * soft, 0.16, vol * 0.12, 'sine', 0);
          this.tone(ctx, 460, 610 * soft, 0.18, vol * 0.1, 'sine', 0.11);
        }
        break;
      case 'eat':
        if (isRabbit) {
          // Crisp fast carrot nibble crunches!
          this.noiseBurst(ctx, 1650, 2.2, 0.05, vol * 0.18, 'bandpass', 0);
          this.noiseBurst(ctx, 1900, 2.2, 0.045, vol * 0.16, 'bandpass', 0.08);
          this.noiseBurst(ctx, 1750, 2.2, 0.045, vol * 0.16, 'bandpass', 0.16);
          this.noiseBurst(ctx, 1600, 2.0, 0.05, vol * 0.15, 'bandpass', 0.24);
        } else {
          this.noiseBurst(ctx, 1100, 1.8, 0.07, vol * 0.2, 'bandpass', 0);
          this.noiseBurst(ctx, 1300, 1.8, 0.06, vol * 0.18, 'bandpass', 0.12);
          this.noiseBurst(ctx, 1020, 1.8, 0.07, vol * 0.16, 'bandpass', 0.24);
        }
        break;
      case 'eat_happy':
        this.tone(ctx, 523, 523, 0.12, vol * 0.14, 'triangle', 0);
        this.tone(ctx, 659, 659, 0.14, vol * 0.14, 'triangle', 0.1);
        this.tone(ctx, 784, 784, 0.2, vol * 0.12, 'sine', 0.2);
        break;
      case 'water':
      case 'rinse':
        this.noiseBurst(ctx, 1400, 0.9, 0.24, vol * 0.22, 'bandpass', 0);
        this.tone(ctx, 420, 760 * soft, 0.09, vol * 0.08, 'sine', 0.04);
        this.tone(ctx, 520, 880 * soft, 0.09, vol * 0.07, 'sine', 0.12);
        break;
      case 'soap':
        this.tone(ctx, 680, 960 * soft, 0.07, vol * 0.1, 'sine', 0);
        this.tone(ctx, 820, 1120 * soft, 0.06, vol * 0.07, 'sine', 0.05);
        break;
      case 'dry':
        this.noiseBurst(ctx, 750, 0.8, 0.16, vol * 0.16, 'bandpass', 0);
        break;
      case 'play':
        this.tone(ctx, 380, 720 * soft, 0.13, vol * 0.15, 'triangle', 0);
        this.tone(ctx, 620, 840 * soft, 0.12, vol * 0.1, 'sine', 0.09);
        break;
      case 'sleep':
        this.tone(ctx, 340, 220, 0.36, vol * 0.1, 'sine', 0);
        this.noiseBurst(ctx, 360, 1.2, 0.32, vol * 0.08, 'lowpass', 0.06);
        break;
      case 'wake':
        this.tone(ctx, 320, 540 * soft, 0.18, vol * 0.12, 'sine', 0);
        this.tone(ctx, 480, 680 * soft, 0.16, vol * 0.1, 'sine', 0.12);
        break;
      case 'chirp':
        if (isBird) {
          // Bem-te-vi: assinatura curta, aguda e em duas notas ascendentes.
          this.tone(ctx, 880, 1320 * soft, 0.12, vol * 0.15, 'sine', 0);
          this.tone(ctx, 1040, 1560 * soft, 0.14, vol * 0.13, 'triangle', 0.13);
          this.tone(ctx, 1320, 1760 * soft, 0.1, vol * 0.11, 'sine', 0.29);
        } else if (isTurtle) {
          this.tone(ctx, 300, 390 * soft, 0.18, vol * 0.11, 'sine', 0);
          this.tone(ctx, 360, 430 * soft, 0.2, vol * 0.09, 'triangle', 0.16);
        } else if (isCapybara) {
          this.tone(ctx, 420, 510 * soft, 0.16, vol * 0.1, 'sine', 0);
          this.tone(ctx, 500, 590 * soft, 0.18, vol * 0.08, 'sine', 0.14);
        } else if (isHedgehog) {
          this.tone(ctx, 760, 620 * soft, 0.07, vol * 0.1, 'triangle', 0);
          this.tone(ctx, 920, 1120 * soft, 0.08, vol * 0.09, 'sine', 0.1);
        } else if (isRabbit) {
          this.tone(ctx, 620, 980 * soft, 0.09, vol * 0.12, 'sine', 0);
          this.tone(ctx, 860 * soft, 1080 * soft, 0.08, vol * 0.09, 'sine', 0.08);
        } else {
          this.tone(ctx, 520, 880 * soft, 0.11, vol * 0.14, 'sine', 0);
          this.tone(ctx, 780 * soft, 940 * soft, 0.09, vol * 0.1, 'sine', 0.09);
        }
        break;
      case 'discover':
        this.tone(ctx, 523, 523, 0.1, vol * 0.12, 'sine', 0);
        this.tone(ctx, 659, 659, 0.12, vol * 0.12, 'sine', 0.08);
        this.tone(ctx, 988, 988, 0.24, vol * 0.1, 'sine', 0.16);
        break;
      case 'celebrate':
        this.tone(ctx, 523, 523, 0.12, vol * 0.15, 'triangle', 0);
        this.tone(ctx, 659, 659, 0.12, vol * 0.15, 'triangle', 0.1);
        this.tone(ctx, 784, 784, 0.14, vol * 0.15, 'triangle', 0.2);
        this.tone(ctx, 1047, 1047, 0.32, vol * 0.16, 'sine', 0.31);
        break;
      case 'retry':
        this.tone(ctx, 392, 349, 0.14, vol * 0.1, 'sine', 0);
        this.tone(ctx, 349, 392, 0.16, vol * 0.09, 'sine', 0.13);
        break;
      case 'drink':
        this.tone(ctx, 320, 480 * soft, 0.09, vol * 0.12, 'sine', 0);
        this.tone(ctx, 380, 560 * soft, 0.09, vol * 0.11, 'sine', 0.16);
        this.tone(ctx, 440, 620 * soft, 0.11, vol * 0.1, 'sine', 0.32);
        break;
      case 'shake':
        this.noiseBurst(ctx, 900, 0.9, 0.12, vol * 0.18, 'bandpass', 0);
        this.noiseBurst(ctx, 1300, 1.0, 0.11, vol * 0.16, 'bandpass', 0.11);
        this.noiseBurst(ctx, 1100, 0.9, 0.12, vol * 0.14, 'bandpass', 0.22);
        break;
      case 'lamp':
        this.tone(ctx, 460, 620 * soft, 0.07, vol * 0.11, 'triangle', 0);
        break;
      case 'closet':
        this.tone(ctx, 500, 740 * soft, 0.1, vol * 0.1, 'sine', 0);
        this.tone(ctx, 740 * soft, 880 * soft, 0.12, vol * 0.09, 'sine', 0.07);
        break;
      case 'star_pop':
        this.tone(ctx, 587, 880 * soft, 0.09, vol * 0.13, 'triangle', 0);
        this.tone(ctx, 880 * soft, 1175 * soft, 0.12, vol * 0.09, 'sine', 0.05);
        break;
      case 'memory_tone':
        this.tone(ctx, 523, 523, 0.16, vol * 0.13, 'sine', 0);
        break;
      case 'yawn':
        this.tone(ctx, isBird ? 680 : isTurtle ? 280 : 420, isBird ? 440 : isTurtle ? 190 : 250, 0.55, vol * 0.11, 'sine', 0);
        this.noiseBurst(ctx, 520, 1.4, 0.42, vol * 0.08, 'bandpass', 0.06);
        break;
      case 'breathe':
        this.noiseBurst(ctx, 380, 0.8, 0.48, vol * 0.065, 'lowpass', 0);
        this.noiseBurst(ctx, 310, 0.8, 0.56, vol * 0.05, 'lowpass', 0.58);
        break;
      case 'laugh':
        if (isBird) {
          this.tone(ctx, 980, 1280 * soft, 0.08, vol * 0.13, 'sine', 0);
          this.tone(ctx, 1120, 1480 * soft, 0.08, vol * 0.12, 'sine', 0.09);
          this.tone(ctx, 1280, 1680 * soft, 0.11, vol * 0.13, 'triangle', 0.18);
        } else if (isTurtle) {
          this.tone(ctx, 320, 410 * soft, 0.11, vol * 0.11, 'sine', 0);
          this.tone(ctx, 360, 460 * soft, 0.12, vol * 0.1, 'sine', 0.13);
        } else {
          this.tone(ctx, isRabbit ? 680 : 520, isRabbit ? 920 : 720, 0.08, vol * 0.12, 'triangle', 0);
          this.tone(ctx, isRabbit ? 740 : 580, isRabbit ? 980 : 780, 0.08, vol * 0.12, 'triangle', 0.1);
          this.tone(ctx, isRabbit ? 820 : 640, isRabbit ? 1100 : 880, 0.1, vol * 0.12, 'sine', 0.2);
        }
        break;
      case 'surprise':
        this.tone(ctx, isBird ? 780 : 420, isBird ? 1560 : 960, 0.16, vol * 0.14, 'sine', 0);
        this.tone(ctx, isBird ? 1120 : 680, isBird ? 1760 : 1120, 0.12, vol * 0.09, 'triangle', 0.09);
        break;
      case 'sneeze':
        this.tone(ctx, 480, 820 * soft, 0.11, vol * 0.1, 'sine', 0);
        this.noiseBurst(ctx, 2100, 1.3, 0.13, vol * 0.22, 'bandpass', 0.12);
        this.tone(ctx, 340, 220, 0.09, vol * 0.07, 'sine', 0.24);
        break;
      case 'sad':
        this.tone(ctx, isBird ? 760 : 440, isBird ? 500 : 280, 0.28, vol * 0.11, 'sine', 0);
        this.tone(ctx, isBird ? 620 : 350, isBird ? 420 : 230, 0.34, vol * 0.09, 'sine', 0.2);
        break;
      case 'scoop':
        this.noiseBurst(ctx, 640, 1.5, 0.14, vol * 0.18, 'bandpass', 0);
        this.tone(ctx, 290, 540 * soft, 0.14, vol * 0.12, 'triangle', 0.08);
        break;
      case 'potion':
        this.tone(ctx, 523, 784 * soft, 0.12, vol * 0.11, 'sine', 0);
        this.tone(ctx, 659, 988 * soft, 0.14, vol * 0.1, 'sine', 0.09);
        this.tone(ctx, 784, 1175 * soft, 0.18, vol * 0.11, 'triangle', 0.18);
        break;
      case 'compress':
        this.noiseBurst(ctx, 880, 0.9, 0.18, vol * 0.11, 'lowpass', 0);
        this.tone(ctx, 380, 490 * soft, 0.16, vol * 0.09, 'sine', 0.04);
        break;
      case 'blanket':
        this.noiseBurst(ctx, 480, 0.7, 0.22, vol * 0.14, 'lowpass', 0);
        this.tone(ctx, 290, 220, 0.2, vol * 0.07, 'sine', 0.05);
        break;
      case 'pillow':
        this.noiseBurst(ctx, 360, 1.0, 0.11, vol * 0.15, 'lowpass', 0);
        this.tone(ctx, 210, 150, 0.09, vol * 0.11, 'sine', 0);
        break;
      case 'refuse':
        this.tone(ctx, 340, 260, 0.12, vol * 0.12, 'triangle', 0);
        this.tone(ctx, 290, 220, 0.15, vol * 0.1, 'triangle', 0.14);
        break;
      case 'coin':
        this.tone(ctx, 988, 988, 0.09, vol * 0.12, 'sine', 0);
        this.tone(ctx, 1319, 1319, 0.22, vol * 0.13, 'triangle', 0.08);
        break;
      case 'clean_sparkle':
        this.tone(ctx, 659, 988 * soft, 0.1, vol * 0.1, 'sine', 0);
        this.tone(ctx, 880, 1319 * soft, 0.12, vol * 0.1, 'sine', 0.08);
        this.tone(ctx, 1047, 1568 * soft, 0.22, vol * 0.11, 'triangle', 0.16);
        break;
      case 'toilet_done':
        this.tone(ctx, 523, 659 * soft, 0.11, vol * 0.11, 'sine', 0);
        this.tone(ctx, 659, 784 * soft, 0.15, vol * 0.11, 'sine', 0.11);
        break;
      case 'vocal':
        if (isBird) {
          this.tone(ctx, 920, 1460 * soft, 0.11, vol * 0.14, 'sine', 0);
          this.tone(ctx, 1180, 1680 * soft, 0.14, vol * 0.12, 'triangle', 0.12);
        } else if (isTurtle) {
          this.tone(ctx, 280, 360 * soft, 0.2, vol * 0.11, 'sine', 0);
          this.tone(ctx, 340, 410 * soft, 0.22, vol * 0.09, 'sine', 0.18);
        } else if (isCapybara) {
          this.tone(ctx, 360, 470 * soft, 0.18, vol * 0.11, 'sine', 0);
          this.tone(ctx, 430, 520 * soft, 0.2, vol * 0.09, 'sine', 0.16);
        } else if (isHedgehog) {
          this.noiseBurst(ctx, 1500, 3.0, 0.05, vol * 0.1, 'bandpass', 0);
          this.tone(ctx, 760, 1040 * soft, 0.09, vol * 0.11, 'triangle', 0.06);
        } else if (isRabbit) {
          this.tone(ctx, 640, 990 * soft, 0.1, vol * 0.12, 'sine', 0);
          this.tone(ctx, 880, 1220 * soft, 0.09, vol * 0.1, 'sine', 0.09);
        } else {
          // Raposa: yip-yip brilhante e curioso
          this.tone(ctx, 560, 980 * soft, 0.11, vol * 0.14, 'sine', 0);
          this.tone(ctx, 680, 1120 * soft, 0.12, vol * 0.11, 'triangle', 0.11);
        }
        break;
      case 'soft_drop':
        this.tone(ctx, 240, 120, 0.08, vol * 0.14, 'sine', 0);
        this.noiseBurst(ctx, 420, 1.3, 0.05, vol * 0.12, 'lowpass', 0.01);
        break;
      case 'squeak': {
        const notes = [523, 659, 784, 880, 1047];
        const note = notes[Math.floor(Math.random() * notes.length)];
        this.tone(ctx, note, note * 1.18 * soft, 0.12, vol * 0.15, 'triangle', 0);
        this.tone(ctx, note * 1.25, note * 1.5, 0.11, vol * 0.1, 'sine', 0.09);
        break;
      }
      case 'tug':
        this.noiseBurst(ctx, 620, 1.6, 0.09, vol * 0.16, 'bandpass', 0);
        this.tone(ctx, 220, 320, 0.12, vol * 0.12, 'triangle', 0.04);
        break;
      case 'butterfly':
        this.tone(ctx, 980, 1240 * soft, 0.06, vol * 0.06, 'sine', 0);
        this.tone(ctx, 1140, 1420 * soft, 0.07, vol * 0.05, 'sine', 0.09);
        break;
      case 'box_open':
        this.noiseBurst(ctx, 820, 1.2, 0.12, vol * 0.14, 'bandpass', 0);
        this.tone(ctx, 440, 740 * soft, 0.15, vol * 0.13, 'triangle', 0.1);
        this.tone(ctx, 660, 1040 * soft, 0.18, vol * 0.12, 'sine', 0.22);
        break;
      case 'splash_big':
        this.noiseBurst(ctx, 1200, 0.7, 0.36, vol * 0.28, 'bandpass', 0);
        this.noiseBurst(ctx, 520, 0.8, 0.28, vol * 0.2, 'lowpass', 0.04);
        this.tone(ctx, 260, 520 * soft, 0.14, vol * 0.12, 'sine', 0.06);
        break;
      case 'closet_wear':
        this.tone(ctx, 523, 740 * soft, 0.09, vol * 0.1, 'sine', 0);
        this.tone(ctx, 740, 988 * soft, 0.12, vol * 0.09, 'sine', 0.08);
        break;
      case 'emotion_excited':
        this.tone(ctx, 587, 880 * soft, 0.09, vol * 0.13, 'triangle', 0);
        this.tone(ctx, 784, 1175 * soft, 0.11, vol * 0.13, 'triangle', 0.09);
        this.tone(ctx, 1047, 1319 * soft, 0.18, vol * 0.14, 'sine', 0.19);
        break;
      case 'emotion_shy':
        this.tone(ctx, 480, 400, 0.16, vol * 0.09, 'sine', 0);
        this.tone(ctx, 420, 500, 0.18, vol * 0.08, 'sine', 0.14);
        break;
      case 'emotion_scared':
        this.tone(ctx, 560, 740 * soft, 0.08, vol * 0.1, 'sine', 0);
        this.tone(ctx, 640, 480, 0.14, vol * 0.09, 'sine', 0.09);
        break;
      case 'emotion_frustrated':
        this.tone(ctx, 340, 270, 0.12, vol * 0.11, 'triangle', 0);
        this.tone(ctx, 300, 240, 0.16, vol * 0.1, 'triangle', 0.14);
        break;
      case 'disc_whoosh':
        this.noiseBurst(ctx, 900, 1.1, 0.22, vol * 0.14, 'bandpass', 0);
        this.tone(ctx, 320, 620 * soft, 0.18, vol * 0.08, 'sine', 0.02);
        break;
      case 'rattle_shake':
        this.noiseBurst(ctx, 2600, 2.8, 0.05, vol * 0.11, 'bandpass', 0);
        this.noiseBurst(ctx, 3100, 3.0, 0.05, vol * 0.09, 'bandpass', 0.055);
        this.tone(ctx, 1180, 1480 * soft, 0.06, vol * 0.06, 'triangle', 0.01);
        break;
      case 'bubble_pop':
        this.tone(ctx, 480, 1120 * soft, 0.085, vol * 0.12, 'sine', 0);
        this.noiseBurst(ctx, 1800, 2.4, 0.03, vol * 0.08, 'highpass', 0.04);
        break;
      case 'sorter_fit':
        this.tone(ctx, 523, 659 * soft, 0.09, vol * 0.12, 'triangle', 0);
        this.tone(ctx, 784, 988 * soft, 0.16, vol * 0.12, 'sine', 0.08);
        break;
      case 'plush_hug':
        this.tone(ctx, 392, 494 * soft, 0.22, vol * 0.1, 'sine', 0);
        this.tone(ctx, 523, 659 * soft, 0.26, vol * 0.09, 'sine', 0.11);
        break;
      case 'sensory_chime':
        this.tone(ctx, 587, 587, 0.18, vol * 0.1, 'sine', 0);
        this.tone(ctx, 880, 1175 * soft, 0.24, vol * 0.09, 'triangle', 0.09);
        break;
      case 'click':
      default:
        this.tone(ctx, 540, 640 * soft, 0.05, vol * 0.09, 'sine', 0);
        break;
    }
  }
}

export const foxAudio = new FoxAudioEngine();

export function speakPtBr(text: string, species: PetSpecies, enabled: boolean, volume = 0.7): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const clean = text.replace(/[^\p{L}\p{N}\s.,!?…—-]/gu, '').trim();
    if (!clean) return;
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'pt-BR';
    utterance.volume = Math.max(0.1, Math.min(1, volume));
    utterance.rate = species === 'turtle' ? 0.88 : species === 'rabbit' ? 1.06 : 0.98;
    utterance.pitch =
      species === 'bird' ? 1.32 : species === 'rabbit' ? 1.18 : species === 'turtle' ? 0.88 : species === 'capybara' ? 0.92 : 1.08;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  } catch {
    // Graceful fallback if speechSynthesis is restricted
  }
}
