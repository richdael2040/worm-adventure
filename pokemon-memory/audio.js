(function () {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    setMuted(m) {
      this.muted = !!m;
    }

    ensureContext() {
      if (this.muted) return null;
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          this.ctx = new AC();
        }
        if (this.ctx.state !== 'running' && this.ctx.state !== 'closed' && !document.hidden) {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      } catch (e) {
        return null;
      }
    }

    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.01);
      } catch (e) {}
    }

    tone(freq, dur, type = 'triangle', vol = 0.14, delay = 0, freqEnd = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (freqEnd !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (e) {}
    }

    flip() {
      this.tone(360, 0.075, 'triangle', 0.12, 0, 560);
    }

    close() {
      this.tone(320, 0.06, 'sine', 0.07, 0, 210);
    }

    match(combo = 1) {
      const semitones = Math.min(combo - 1, 7) * 2;
      const mul = Math.pow(2, semitones / 12);
      const base = 523.25 * mul;
      this.tone(base, 0.11, 'triangle', 0.15, 0);
      this.tone(base * 1.25, 0.13, 'triangle', 0.16, 0.07);
      if (combo >= 2) {
        this.tone(base * 1.5, 0.18, 'sine', 0.15, 0.14);
      }
    }

    mismatch() {
      this.tone(250, 0.11, 'sine', 0.11, 0, 185);
      this.tone(185, 0.13, 'sine', 0.09, 0.09, 155);
    }

    sparkle() {
      const notes = [659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, i) => this.tone(n, 0.12, 'sine', 0.11, i * 0.055));
    }

    tick() {
      this.tone(880, 0.045, 'sine', 0.08, 0);
    }

    tap() {
      this.tone(520, 0.045, 'triangle', 0.08, 0, 640);
    }

    win() {
      const seq = [
        [523.25, 0.11, 0.00],
        [659.25, 0.11, 0.10],
        [783.99, 0.11, 0.20],
        [1046.5, 0.24, 0.31],
        [783.99, 0.10, 0.50],
        [1046.5, 0.36, 0.61],
      ];
      seq.forEach(([f, d, t]) => this.tone(f, d, 'triangle', 0.16, t));
    }

    fail() {
      const seq = [
        [392.0, 0.16, 0.00],
        [349.23, 0.16, 0.16],
        [329.63, 0.18, 0.32],
        [261.63, 0.34, 0.50],
      ];
      seq.forEach(([f, d, t]) => this.tone(f, d, 'sine', 0.13, t));
    }
  }

  window.SoundEngine = SoundEngine;
})();
