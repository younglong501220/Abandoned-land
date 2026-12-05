export class FolkSoundManager {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private noiseBuffer: AudioBuffer | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private lastShotSound = 0;

  public init(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
      this.startAmbientWind();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    this.init();
    this.enabled = !this.enabled;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(this.enabled ? 0.16 : 0, this.ctx.currentTime, 0.08);
    }
    return this.enabled;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
    }
    this.noiseBuffer = buffer;
  }

  private startAmbientWind(): void {
    if (!this.ctx || !this.noiseBuffer || this.windSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 260;
    filter.Q.value = 1.6;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.18;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const gain = this.ctx.createGain();
    gain.gain.value = this.enabled ? 0.16 : 0;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();

    this.windSource = src;
    this.windGain = gain;
    this.windLfo = lfo;
  }

  /** 木魚敲擊聲：正弦波快速音高下墜 (820Hz -> 400Hz, 0.08s) + 清脆木腔泛音 */
  public playWoodenFish(): void {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.08);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(1240, now);
    osc2.frequency.exponentialRampToValueAtTime(610, now + 0.05);
    gain2.gain.setValueAtTime(0.12, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc2.connect(gain2);
    gain2.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.12);
    osc2.start(now);
    osc2.stop(now + 0.07);
  }

  /** 融合升星鐘磬音：古風五聲音階編鐘和弦 */
  public playMergeChime(starLevel = 2): void {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes =
      starLevel >= 3
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 587.33, 783.99, 880.0];

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.075;
      const dur = starLevel >= 3 ? 1.45 : 1.05;

      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overGain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      overtone.type = "sine";
      overtone.frequency.setValueAtTime(freq * 2.0, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);

      overGain.gain.setValueAtTime(0.001, start);
      overGain.gain.linearRampToValueAtTime(0.06, start + 0.01);
      overGain.gain.exponentialRampToValueAtTime(0.0008, start + dur * 0.55);

      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(this.ctx.destination);
      overGain.connect(this.ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + dur + 0.05);
      overtone.stop(start + dur * 0.6);
    });
  }

  /** 嗩吶登場警報：鋸齒波 + 帶通濾波器 + LFO 顫音 */
  public playSuonaAlert(isBoss = false): void {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const phrase = isBoss
      ? [
          { f: 587.33, t: 0.0, d: 0.22 },
          { f: 659.25, t: 0.22, d: 0.2 },
          { f: 880.0, t: 0.44, d: 0.52 },
          { f: 783.99, t: 0.98, d: 0.22 },
          { f: 659.25, t: 1.22, d: 0.45 },
        ]
      : [
          { f: 659.25, t: 0.0, d: 0.18 },
          { f: 783.99, t: 0.18, d: 0.2 },
          { f: 987.77, t: 0.4, d: 0.48 },
          { f: 783.99, t: 0.9, d: 0.35 },
        ];

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1450;
    filter.Q.value = 3.2;

    const master = this.ctx.createGain();
    master.gain.value = 0.22;
    filter.connect(master);
    master.connect(this.ctx.destination);

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 6.8;
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain);
    lfo.start(now);
    lfo.stop(now + 1.85);

    phrase.forEach((n) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(n.f * 0.94, now + n.t);
      osc.frequency.linearRampToValueAtTime(n.f, now + n.t + 0.05);

      lfoGain.connect(osc.frequency);

      g.gain.setValueAtTime(0.001, now + n.t);
      g.gain.linearRampToValueAtTime(0.75, now + n.t + 0.03);
      g.gain.setValueAtTime(0.7, now + n.t + n.d - 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);

      osc.connect(g);
      g.connect(filter);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    });
  }

  /** 五雷轟頂：判官大招低頻重擊 + 雷鳴白噪音 */
  public playThunderJudgment(): void {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.65);

    subGain.gain.setValueAtTime(0.55, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    sub.connect(subGain);
    subGain.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + 0.8);

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(3600, now);
      lp.frequency.exponentialRampToValueAtTime(280, now + 1.4);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.01, now);
      nGain.gain.linearRampToValueAtTime(0.8, now + 0.04);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

      noise.connect(lp);
      lp.connect(nGain);
      nGain.connect(this.ctx.destination);
      noise.start(now);
      noise.stop(now + 1.55);
    }
  }

  /** 輕量攻擊與銅錢聲（防過載節流） */
  public playLightFx(kind: "coin" | "slam"): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastShotSound < 0.09) return;
    this.lastShotSound = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (kind === "coin") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(1560, now);
      osc.frequency.setValueAtTime(2090, now + 0.045);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(170, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  }

  public dispose(): void {
    try {
      this.windSource?.stop();
      this.windLfo?.stop();
    } catch {
      // Ignore already-stopped audio nodes
    }
    this.windSource = null;
    this.windLfo = null;
    this.windGain = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
