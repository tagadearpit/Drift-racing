// Web Audio API Synthesizer for Italian Supercar (V10/V12 Engine, Turbo, Drift & SFX)
// Pure procedural synthesis - no external audio files required!

class SupercarAudioEngine {
  private ctx: AudioContext | null = null;
  private isInitialized = false;
  private isMuted = false;
  private masterGain: GainNode | null = null;

  // Engine sound nodes
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private distortionNode: WaveShaperNode | null = null;

  // Tire screech nodes
  private tireNoiseNode: AudioBufferSourceNode | null = null;
  private tireFilter: BiquadFilterNode | null = null;
  private tireGain: GainNode | null = null;

  // Nitro sound
  private nitroGain: GainNode | null = null;
  private nitroFilter: BiquadFilterNode | null = null;

  // Wind / Speed sound
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private currentRpm = 900;
  private targetRpm = 900;
  private lastThrottle = false;

  public init() {
    if (this.isInitialized) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master output
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Distortion curve for exotic engine rasp
      this.distortionNode = this.ctx.createWaveShaper();
      this.distortionNode.curve = this.makeDistortionCurve(18) as any;
      this.distortionNode.oversample = '2x';

      // Engine filter
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.setValueAtTime(450, this.ctx.currentTime);
      this.engineFilter.Q.setValueAtTime(3.5, this.ctx.currentTime);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.setValueAtTime(0.0, this.ctx.currentTime);

      // Osc 1: Primary firing frequency (Sawtooth for raw supercar bite)
      this.osc1 = this.ctx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc1.frequency.setValueAtTime(35, this.ctx.currentTime);

      // Osc 2: Harmonic order (Triangle / Square combo)
      this.osc2 = this.ctx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.setValueAtTime(70, this.ctx.currentTime);

      // Sub bass rumble
      this.oscSub = this.ctx.createOscillator();
      this.oscSub.type = 'sine';
      this.oscSub.frequency.setValueAtTime(17.5, this.ctx.currentTime);

      // Connect engine graph
      this.osc1.connect(this.distortionNode);
      this.osc2.connect(this.distortionNode);
      this.oscSub.connect(this.engineGain);
      this.distortionNode.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.osc1.start();
      this.osc2.start();
      this.oscSub.start();

      // Tire screech setup (Looping noise buffer)
      this.initTireNoise();

      // Wind rush setup
      this.initWindNoise();

      // Nitro burn setup
      this.initNitroNoise();

      this.isInitialized = true;
    } catch {
      // Audio context might fail before user interaction
    }
  }

  private makeDistortionCurve(amount: number): Float32Array {
    const k = amount;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  private initTireNoise() {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.tireFilter = this.ctx.createBiquadFilter();
    this.tireFilter.type = 'bandpass';
    this.tireFilter.frequency.setValueAtTime(1200, this.ctx.currentTime);
    this.tireFilter.Q.setValueAtTime(4.0, this.ctx.currentTime);

    this.tireGain = this.ctx.createGain();
    this.tireGain.gain.setValueAtTime(0, this.ctx.currentTime);

    noise.connect(this.tireFilter);
    this.tireFilter.connect(this.tireGain);
    this.tireGain.connect(this.masterGain);

    noise.start();
    this.tireNoiseNode = noise;
  }

  private initWindNoise() {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const wind = this.ctx.createBufferSource();
    wind.buffer = buffer;
    wind.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.setValueAtTime(200, this.ctx.currentTime);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0, this.ctx.currentTime);

    wind.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);

    wind.start();
  }

  private initNitroNoise() {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const nitroSource = this.ctx.createBufferSource();
    nitroSource.buffer = buffer;
    nitroSource.loop = true;

    this.nitroFilter = this.ctx.createBiquadFilter();
    this.nitroFilter.type = 'bandpass';
    this.nitroFilter.frequency.setValueAtTime(800, this.ctx.currentTime);
    this.nitroFilter.Q.setValueAtTime(1.5, this.ctx.currentTime);

    this.nitroGain = this.ctx.createGain();
    this.nitroGain.gain.setValueAtTime(0, this.ctx.currentTime);

    nitroSource.connect(this.nitroFilter);
    this.nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.masterGain);

    nitroSource.start();
  }

  public update(rpm: number, throttle: boolean, speedMph: number, isDrifting: boolean, nitroActive: boolean) {
    if (!this.isInitialized || !this.ctx || this.isMuted) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.targetRpm = Math.max(900, Math.min(8800, rpm));
    // Smooth RPM interpolation
    this.currentRpm += (this.targetRpm - this.currentRpm) * 0.25;

    const t = this.ctx.currentTime;

    // Throttle lift-off pop / crackle
    if (this.lastThrottle && !throttle && this.currentRpm > 4500) {
      this.playExhaustBackfire();
    }
    this.lastThrottle = throttle;

    // V12 Engine firing fundamental frequency:
    // (RPM / 60) * (Cylinders / 2) -> for 12 cylinders: RPM * 0.1
    const baseFreq = (this.currentRpm / 60) * 6; // 900 rpm => 90Hz, 8000 rpm => 800Hz
    const pitch1 = Math.max(25, baseFreq * 0.45);
    const pitch2 = Math.max(50, baseFreq * 0.9);
    const pitchSub = Math.max(15, baseFreq * 0.22);

    if (this.osc1 && this.osc2 && this.oscSub) {
      this.osc1.frequency.setTargetAtTime(pitch1, t, 0.05);
      this.osc2.frequency.setTargetAtTime(pitch2, t, 0.05);
      this.oscSub.frequency.setTargetAtTime(pitchSub, t, 0.05);
    }

    // Engine Filter cutoff shifts with throttle load & RPM
    if (this.engineFilter) {
      const loadBoost = throttle ? 1200 : 0;
      const nitroBoost = nitroActive ? 1500 : 0;
      const targetCutoff = 350 + (this.currentRpm / 8800) * 3200 + loadBoost + nitroBoost;
      this.engineFilter.frequency.setTargetAtTime(targetCutoff, t, 0.05);
    }

    // Engine volume
    if (this.engineGain) {
      const idleGain = 0.14;
      const throttleGain = throttle ? 0.35 : 0.18;
      const nitroGain = nitroActive ? 0.15 : 0;
      this.engineGain.gain.setTargetAtTime(idleGain + throttleGain + nitroGain, t, 0.08);
    }

    // Tire screech on drift
    const absSpeed = Math.abs(speedMph);
    if (this.tireGain && this.tireFilter) {
      if (isDrifting && absSpeed > 15) {
        const driftIntensity = Math.min(1.0, absSpeed / 80);
        this.tireGain.gain.setTargetAtTime(0.28 * driftIntensity, t, 0.06);
        this.tireFilter.frequency.setTargetAtTime(1100 + (absSpeed / 120) * 700, t, 0.06);
      } else {
        this.tireGain.gain.setTargetAtTime(0, t, 0.12);
      }
    }

    // Wind rush at high speed
    if (this.windGain && this.windFilter) {
      if (absSpeed > 40) {
        const windVolume = Math.min(0.25, ((absSpeed - 40) / 160) * 0.25);
        this.windGain.gain.setTargetAtTime(windVolume, t, 0.1);
        this.windFilter.frequency.setTargetAtTime(300 + (absSpeed / 200) * 1200, t, 0.1);
      } else {
        this.windGain.gain.setTargetAtTime(0, t, 0.15);
      }
    }

    // Nitro sound
    if (this.nitroGain && this.nitroFilter) {
      if (nitroActive) {
        this.nitroGain.gain.setTargetAtTime(0.32, t, 0.05);
        this.nitroFilter.frequency.setTargetAtTime(1200 + Math.random() * 300, t, 0.05);
      } else {
        this.nitroGain.gain.setTargetAtTime(0, t, 0.1);
      }
    }
  }

  // Collectible Coin Chime
  public playCoinChime() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6 arpeggio

    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.05);

      gain.gain.setValueAtTime(0.2, t + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.05 + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t + idx * 0.05);
      osc.stop(t + idx * 0.05 + 0.36);
    });
  }

  // Speed trap flash shutter sound
  public playSpeedTrapSound() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(1800, t);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.12);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.15);
  }

  // Triumphant ascending fanfare chime for new speed record
  public playNewRecordChime() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.08);

      gain.gain.setValueAtTime(0.001, t + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.25, t + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.36);
    });
  }

  // Downshift high-RPM exhaust backfire crackles & pops
  public playExhaustBackfire(intensity: number = 1.0) {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const t = this.ctx.currentTime;
    const popCount = 2 + Math.floor(Math.random() * 3);

    for (let i = 0; i < popCount; i++) {
      const popTime = t + i * (0.05 + Math.random() * 0.04);

      // 1. Sharp explosive pop (White noise blast through resonant filter)
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.08);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let j = 0; j < bufferSize; j++) {
        data[j] = (Math.random() * 2 - 1) * Math.exp(-j / (bufferSize * 0.25));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(600 + Math.random() * 800, popTime);
      filter.Q.setValueAtTime(2.5, popTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.4 * intensity, popTime);
      gain.gain.exponentialRampToValueAtTime(0.001, popTime + 0.07);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      noise.start(popTime);
      noise.stop(popTime + 0.08);

      // 2. Low-frequency exhaust cylinder thump
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();

      sub.type = 'triangle';
      sub.frequency.setValueAtTime(110 + Math.random() * 40, popTime);
      sub.frequency.exponentialRampToValueAtTime(35, popTime + 0.09);

      subGain.gain.setValueAtTime(0.45 * intensity, popTime);
      subGain.gain.exponentialRampToValueAtTime(0.001, popTime + 0.09);

      sub.connect(subGain);
      subGain.connect(this.masterGain);

      sub.start(popTime);
      sub.stop(popTime + 0.1);
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.35, this.ctx.currentTime, 0.05);
    }
  }

  public setVolume(volume: number) {
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume * 0.45)), this.ctx.currentTime, 0.05);
    }
  }
}

export const carAudio = new SupercarAudioEngine();
