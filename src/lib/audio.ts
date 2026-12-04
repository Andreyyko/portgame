/**
 * Procedural sound engine built on WebAudio — no audio files required.
 * All sounds are synthesized, so nothing can 404 or require licensing.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfx: GainNode | null = null;
  private ambience: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private brownBuffer: AudioBuffer | null = null;
  private pinkBuffer: AudioBuffer | null = null;
  private drawNodes: {
    src: AudioBufferSourceNode;
    gain: GainNode;
    filter: BiquadFilterNode;
    creak: OscillatorNode;
    creakGain: GainNode;
  } | null = null;
  private birdTimer: ReturnType<typeof setTimeout> | null = null;
  private ambientStarted = false;
  private enabled = true;

  init() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.9 : 0;
      this.master.connect(this.ctx.destination);
      this.sfx = this.ctx.createGain();
      this.sfx.connect(this.master);
      this.ambience = this.ctx.createGain();
      this.ambience.gain.value = 0;
      this.ambience.connect(this.master);
      this.noiseBuffer = this.makeNoise("white");
      this.brownBuffer = this.makeNoise("brown");
      this.pinkBuffer = this.makeNoise("pink");
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.startAmbient();
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (!this.ctx || !this.master) return;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.15);
  }

  private makeNoise(type: "white" | "pink" | "brown") {
    const ctx = this.ctx!;
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === "white") {
        d[i] = w;
      } else if (type === "pink") {
        // Paul Kellet approximation — soft, natural foliage hiss.
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        d[i] = (b0 + b1 + b2 + w * 0.3) * 0.11;
      } else {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
    }
    return buf;
  }

  private get ready() {
    return !!(this.ctx && this.sfx && this.enabled);
  }

  private noiseSource(buffer = this.noiseBuffer) {
    const src = this.ctx!.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  }

  private startAmbient() {
    if (this.ambientStarted || !this.ctx || !this.ambience) return;
    this.ambientStarted = true;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Soft distant wind — quieter, airier, no musical drone.
    const wind = this.noiseSource(this.brownBuffer);
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.Q.value = 0.55;
    windFilter.frequency.value = 280;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.055;
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.05;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 90;
    windLfo.connect(windLfoGain).connect(windFilter.frequency);
    const windAmpLfo = ctx.createOscillator();
    windAmpLfo.frequency.value = 0.08;
    const windAmpDepth = ctx.createGain();
    windAmpDepth.gain.value = 0.018;
    windAmpLfo.connect(windAmpDepth).connect(windGain.gain);
    wind.connect(windFilter).connect(windGain).connect(this.ambience);
    wind.start();
    windLfo.start();
    windAmpLfo.start();

    // Light grass / leaf rustle.
    const grass = this.noiseSource(this.pinkBuffer);
    const grassFilter = ctx.createBiquadFilter();
    grassFilter.type = "bandpass";
    grassFilter.Q.value = 1.1;
    grassFilter.frequency.value = 2400;
    const grassGain = ctx.createGain();
    grassGain.gain.value = 0.028;
    const grassLfo = ctx.createOscillator();
    grassLfo.frequency.value = 0.14;
    const grassLfoGain = ctx.createGain();
    grassLfoGain.gain.value = 900;
    grassLfo.connect(grassLfoGain).connect(grassFilter.frequency);
    const grassAmp = ctx.createOscillator();
    grassAmp.frequency.value = 0.22;
    const grassAmpDepth = ctx.createGain();
    grassAmpDepth.gain.value = 0.012;
    grassAmp.connect(grassAmpDepth).connect(grassGain.gain);
    grass.connect(grassFilter).connect(grassGain).connect(this.ambience);
    grass.start();
    grassLfo.start();
    grassAmp.start();

    this.ambience.gain.setValueAtTime(0, t);
    this.ambience.gain.linearRampToValueAtTime(1, t + 3.5);
    this.scheduleBird();
  }

  private scheduleBird() {
    this.birdTimer = setTimeout(() => {
      this.playBird();
      this.scheduleBird();
    }, 6000 + Math.random() * 10000);
  }

  private playBird() {
    if (!this.ctx || !this.ambience || !this.enabled) return;
    const ctx = this.ctx;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(this.ambience);
    const base = 1800 + Math.random() * 1400;
    const notes = 1 + Math.floor(Math.random() * 3);
    let t = ctx.currentTime + 0.05;
    for (let i = 0; i < notes; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      const f = base * (1 + (Math.random() - 0.5) * 0.25);
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * (Math.random() > 0.5 ? 1.22 : 0.82), t + 0.1);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.01, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(g).connect(pan);
      o.start(t);
      o.stop(t + 0.16);
      t += 0.14 + Math.random() * 0.1;
    }
  }

  startDraw() {
    if (!this.ready) return;
    this.stopDraw(true);
    const ctx = this.ctx!;
    const t0 = ctx.currentTime;

    // Creeping string tension (filtered brown noise + rising tone).
    const src = this.noiseSource(this.brownBuffer);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 6.5;
    filter.frequency.setValueAtTime(180, t0);
    filter.frequency.exponentialRampToValueAtTime(920, t0 + 0.95);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.14, t0 + 0.16);
    gain.gain.linearRampToValueAtTime(0.055, t0 + 1.05);
    src.connect(filter).connect(gain).connect(this.sfx!);
    src.start();

    // Wooden creak undertone.
    const creak = ctx.createOscillator();
    creak.type = "sawtooth";
    creak.frequency.setValueAtTime(55, t0);
    creak.frequency.linearRampToValueAtTime(78, t0 + 0.9);
    const creakFilter = ctx.createBiquadFilter();
    creakFilter.type = "lowpass";
    creakFilter.frequency.value = 320;
    const creakGain = ctx.createGain();
    creakGain.gain.setValueAtTime(0, t0);
    creakGain.gain.linearRampToValueAtTime(0.028, t0 + 0.22);
    creakGain.gain.linearRampToValueAtTime(0.012, t0 + 1);
    creak.connect(creakFilter).connect(creakGain).connect(this.sfx!);
    creak.start(t0);

    this.drawNodes = { src, gain, filter, creak, creakGain };
  }

  stopDraw(immediate = false) {
    if (!this.drawNodes || !this.ctx) return;
    const { src, gain, creak, creakGain } = this.drawNodes;
    const t = this.ctx.currentTime;
    const tau = immediate ? 0.01 : 0.05;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0, t, tau);
    creakGain.gain.cancelScheduledValues(t);
    creakGain.gain.setTargetAtTime(0, t, tau);
    try {
      src.stop(t + 0.35);
    } catch {
      /* noop */
    }
    try {
      creak.stop(t + 0.35);
    } catch {
      /* noop */
    }
    this.drawNodes = null;
  }

  playRelease(power: number) {
    this.stopDraw(true);
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const p = 0.45 + power * 0.55;

    // String snap — short harsh transient.
    const snap = this.noiseSource();
    const sf = ctx.createBiquadFilter();
    sf.type = "bandpass";
    sf.frequency.value = 2400;
    sf.Q.value = 2.2;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.22 * p, t);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    snap.connect(sf).connect(sg).connect(this.sfx!);
    snap.start(t);
    snap.stop(t + 0.06);

    // Bow limb / string resonance.
    [190 + power * 40, 280 + power * 55, 410].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 0 ? "triangle" : "sine";
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.45, t + 0.28);
      const og = ctx.createGain();
      og.gain.setValueAtTime((0.14 - i * 0.035) * p, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      o.connect(og).connect(this.sfx!);
      o.start(t);
      o.stop(t + 0.34);
    });

    // Arrow air whoosh with pitch fall.
    const w = this.noiseSource();
    const wf = ctx.createBiquadFilter();
    wf.type = "bandpass";
    wf.Q.value = 1.1;
    wf.frequency.setValueAtTime(2200, t);
    wf.frequency.exponentialRampToValueAtTime(280, t + 0.5);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.0001, t);
    wg.gain.exponentialRampToValueAtTime(0.14 * p, t + 0.035);
    wg.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    w.connect(wf).connect(wg).connect(this.sfx!);
    w.start(t);
    w.stop(t + 0.58);

    // Soft body thump of the shot.
    const body = ctx.createOscillator();
    body.type = "sine";
    body.frequency.setValueAtTime(90, t);
    body.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.1 * p, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    body.connect(bg).connect(this.sfx!);
    body.start(t);
    body.stop(t + 0.15);
  }

  playHit(bullseye: boolean) {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const thump = ctx.createOscillator();
    thump.type = "sine";
    thump.frequency.setValueAtTime(140, t);
    thump.frequency.exponentialRampToValueAtTime(45, t + 0.18);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.38, t);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    thump.connect(tg).connect(this.sfx!);
    thump.start(t);
    thump.stop(t + 0.26);

    const knock = this.noiseSource();
    const kf = ctx.createBiquadFilter();
    kf.type = "bandpass";
    kf.frequency.value = 900;
    kf.Q.value = 3;
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(0.26, t);
    kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    knock.connect(kf).connect(kg).connect(this.sfx!);
    knock.start(t);
    knock.stop(t + 0.1);

    if (bullseye) this.playChime(0.04, [1318.5, 1975.5], 0.6);
  }

  playGroundHit() {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const n = this.noiseSource();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    n.connect(f).connect(g).connect(this.sfx!);
    n.start(t);
    n.stop(t + 0.14);
  }

  private playChime(delay: number, freqs: number[], level = 1) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      const g = ctx.createGain();
      const start = t + i * 0.09;
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(0.09 * level, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 2.2);
      o.connect(g).connect(this.sfx!);
      o.start(start);
      o.stop(start + 2.3);
    });
  }

  playDiscover() {
    if (!this.ready) return;
    this.playChime(0.15, [523.25, 659.25, 783.99, 1046.5], 1);
  }

  playUi(kind: "hover" | "click" | "open" = "click") {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "sine";
    const f = kind === "hover" ? 1400 : kind === "open" ? 520 : 880;
    o.frequency.setValueAtTime(f, t);
    if (kind === "open") o.frequency.exponentialRampToValueAtTime(1040, t + 0.35);
    const g = ctx.createGain();
    const level = kind === "hover" ? 0.015 : 0.045;
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "open" ? 0.6 : 0.12));
    o.connect(g).connect(this.sfx!);
    o.start(t);
    o.stop(t + 0.65);
  }

  playFootstep() {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    // Soft grass step: mid noise + tiny low thud.
    const n = this.noiseSource(this.pinkBuffer);
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 0.9;
    f.frequency.value = 700 + Math.random() * 500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    n.connect(f).connect(g).connect(this.sfx!);
    n.start(t, Math.random() * 2);
    n.stop(t + 0.11);

    const thud = ctx.createOscillator();
    thud.type = "sine";
    thud.frequency.setValueAtTime(70 + Math.random() * 20, t);
    thud.frequency.exponentialRampToValueAtTime(35, t + 0.08);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.035, t);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    thud.connect(tg).connect(this.sfx!);
    thud.start(t);
    thud.stop(t + 0.1);
  }

  dispose() {
    if (this.birdTimer) clearTimeout(this.birdTimer);
    void this.ctx?.close();
    this.ctx = null;
    this.ambientStarted = false;
  }
}

export const sound = new SoundEngine();
