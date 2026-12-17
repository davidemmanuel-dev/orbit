class SpaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private isPlaying = false;

  start() {
    if (this.isPlaying || typeof window === "undefined") return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = this.ctx ?? new AudioCtx();
    this.ctx = ctx;

    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + 1.4);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(190, ctx.currentTime);

    const oscPrimary = ctx.createOscillator();
    oscPrimary.type = "sine";
    oscPrimary.frequency.setValueAtTime(55, ctx.currentTime); // A1 deep orbital drone

    const oscHarmonic = ctx.createOscillator();
    oscHarmonic.type = "triangle";
    oscHarmonic.frequency.setValueAtTime(82.41, ctx.currentTime); // E2 fifth

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.28, ctx.currentTime);

    oscPrimary.connect(filter);
    oscHarmonic.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    oscPrimary.start();
    oscHarmonic.start();

    this.masterGain = masterGain;
    this.oscPrimary = oscPrimary;
    this.oscHarmonic = oscHarmonic;
    this.isPlaying = true;
  }

  stop() {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(0.0001, this.masterGain.gain.value),
      now,
    );
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    const primary = this.oscPrimary;
    const harmonic = this.oscHarmonic;

    window.setTimeout(() => {
      try {
        primary?.stop();
        harmonic?.stop();
        primary?.disconnect();
        harmonic?.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }, 500);

    this.oscPrimary = null;
    this.oscHarmonic = null;
    this.isPlaying = false;
  }

  playChime() {
    if (!this.isPlaying || !this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(528, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.04, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.38);
  }
}

export const spaceAudio = new SpaceAudioEngine();
