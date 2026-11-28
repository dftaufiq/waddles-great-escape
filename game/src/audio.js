// Waddles' Great Escape — synthesized sound.
// One file, one job: every sound is a few WebAudio oscillators, generated
// at run time. No audio files ship with the game, so nothing loads over
// the network and the game stays silent until the player presses a key
// (browsers only allow audio after a gesture).
export function createSfx() {
  const sfx = {
    muted: false,
    _ctx: null,
    _ensure() {
      if (this._ctx) return this._ctx;
      if (typeof window === 'undefined') return null; // Node harness: silent
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this._ctx = new AC();
      } catch {
        return null;
      }
      return this._ctx;
    },
    _tone(freq, dur, type, vol, when = 0, slideTo = null) {
      if (this.muted) return;
      const ctx = this._ensure();
      if (!ctx || ctx.state === 'suspended') return;
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    click() {
      this._tone(660, 0.07, 'square', 0.05);
    },
    pickup() {
      this._tone(880, 0.09, 'sine', 0.09);
      this._tone(1320, 0.12, 'sine', 0.07, 0.06);
    },
    corn() {
      this._tone(523, 0.1, 'triangle', 0.1);
      this._tone(784, 0.1, 'triangle', 0.1, 0.08);
      this._tone(1046, 0.16, 'triangle', 0.09, 0.16);
    },
    gobble() {
      // A turkey gobble: five fast descending clucks.
      for (let i = 0; i < 5; i += 1) {
        this._tone(420 - i * 55, 0.07, 'square', 0.08, i * 0.07, 240 - i * 30);
      }
    },
    alert() {
      // The farmer spots you: two-note sting.
      this._tone(220, 0.14, 'sawtooth', 0.09, 0, 330);
      this._tone(330, 0.2, 'sawtooth', 0.09, 0.13, 440);
    },
    bark() {
      this._tone(300, 0.06, 'square', 0.1, 0, 180);
      this._tone(300, 0.06, 'square', 0.1, 0.09, 180);
    },
    hurt() {
      this._tone(300, 0.25, 'sawtooth', 0.11, 0, 110);
    },
    caught() {
      // Descending sad trombone for the end of the run.
      const notes = [392, 370, 349, 311];
      notes.forEach((f, i) => this._tone(f, 0.28, 'sawtooth', 0.09, i * 0.22));
    },
    fanfare() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach((f, i) => this._tone(f, 0.18, 'triangle', 0.1, i * 0.11));
    },
    levelClear() {
      const notes = [523, 659, 784];
      notes.forEach((f, i) => this._tone(f, 0.14, 'triangle', 0.09, i * 0.09));
    },
    disguise() {
      this._tone(500, 0.12, 'sine', 0.07, 0, 900);
    },
  };
  return sfx;
}
