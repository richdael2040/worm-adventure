(function (global) {
  'use strict';

  const BGM_LEVELS = [
    { bpm: 126, kick: [0, 8], hat: [2, 6, 10, 14], chord: [4, 12], bass: [0, 6, 8, 14] },
    { bpm: 138, kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], chord: [2, 6, 10, 14], bass: [0, 3, 6, 8, 11, 14] },
    { bpm: 154, kick: [0, 4, 8, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], chord: [2, 6, 10, 14], bass: [0, 2, 4, 6, 8, 10, 12, 14] },
    { bpm: 150, kick: [0, 3, 6, 8, 11, 14], hat: [2, 6, 10, 14], chord: [4, 12], bass: [0, 2, 3, 6, 8, 10, 11, 14] },
    { bpm: 104, kick: [], hat: [], chord: [0, 8], bass: [0, 8] }
  ];

  const parseSong = (chords, bars) => ({ chords, bars: bars.map((b) => b.split(' ').map((n) => (n === '.' ? null : Number(n)))) });
  const SONGS = [
    parseSong([0, 4, 5, 3, 0, 4, 3, 0], ['4 . 2 4 7 . 4 .', '6 . 4 6 8 . 6 .', '7 . 5 7 9 . 7 .', '7 . 5 4 3 . 5 .', '4 . 2 4 7 . 9 .', '8 . 6 8 11 . 8 .', '10 9 8 7 5 . 6 .', '7 . 7 7 7 . . .']),
    parseSong([0, 5, 3, 4, 0, 5, 3, 0], ['2 4 . 4 5 4 2 .', '2 5 . 5 7 5 2 .', '3 5 . 5 7 5 3 .', '4 6 . 6 8 6 4 .', '2 4 . 4 7 . 9 .', '9 . 7 . 5 . 2 .', '3 4 5 . 8 . 7 .', '7 . 4 . 7 . . .']),
    parseSong([5, 3, 0, 4, 5, 3, 4, 0], ['5 . 5 7 9 . 7 .', '5 . 3 5 7 . 5 .', '4 . 4 7 9 . 7 .', '6 . 6 8 . 8 6 4', '5 . 5 7 9 . 9 .', '10 . 9 . 7 . 5 .', '6 . 8 . 6 4 6 .', '7 . 9 . 7 . . .']),
    parseSong([0, 3, 0, 4, 0, 3, 4, 0], ['0 2 4 . 7 . 4 .', '3 5 7 . 10 . 7 .', '4 . 2 4 7 . 9 .', '8 . 8 9 8 6 4 .', '0 2 4 . 7 . 4 .', '3 5 7 . 10 . 9 .', '8 9 8 . 6 . 4 .', '7 . 7 7 7 . . .'])
  ];
  const BOSS_SONG = parseSong([5, 5, 3, 4, 5, 3, 4, 5], ['5 5 . 5 7 . 8 .', '9 . 8 7 8 . 5 .', '3 3 . 3 5 . 7 .', '4 4 . 6 8 . 6 .', '5 5 . 7 9 . 9 .', '10 . 9 8 7 . 5 .', '6 . 8 . 9 . 8 .', '5 . 5 5 5 . . .']);
  const MUSIC_GAIN = 0.7;
  const SCALE = [0, 2, 4, 5, 7, 9, 11];
  const KEYS = [0, 2, -3, -1, 1, -2, 3];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.sfxEnabled = true;
      this.bgmEnabled = true;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmNextTime = 0;
      this.bgmLevel = 0;
      this.lastEatMs = 0;
      this.song = SONGS[0];
      this.key = 0;
    }

    ensureContext(byTouch = false) {
      if (!this.ctx) {
        if (!byTouch && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.16;
        this.master = this.ctx.createGain();
        this.master.gain.value = 1.15;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        this.music = this.ctx.createGain();
        this.music.gain.value = MUSIC_GAIN;
        this.music.connect(this.master);

        const len = this.ctx.sampleRate;
        this.noiseBuffer = this.ctx.createBuffer(1, len, len);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state !== 'running' && this.ctx.state !== 'closed' && !document.hidden) this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    unlock() {
      const now = performance.now();
      const last = this.lastUnlock;
      if (this.ctx && last && last.ctx === this.ctx && this.ctx.currentTime === last.time && now - last.at > 1200 && (this.rebuilt = (this.rebuilt || 0) + 1) <= 3) {
        const wasPlaying = Boolean(this.bgmTimer);
        this.stopBgm();
        this.ctx.close().catch(() => {});
        this.ctx = null;
        this.ensureContext(true);
        if (wasPlaying) this.startBgm();
      }
      const ctx = this.ensureContext(true);
      if (!ctx) return;
      if (!last || last.ctx !== ctx) {
        const src = ctx.createBufferSource();
        src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
        src.connect(ctx.destination);
        src.start(0);
      }
      if (!last || last.ctx !== ctx || last.time !== ctx.currentTime) this.lastUnlock = { ctx, time: ctx.currentTime, at: now };
    }

    sleep() {
      this.stopBgm();
      if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    }

    playTone(...args) {
      try { this.tone(...args); } catch (_) { /* 소리 하나를 못 내도 게임은 계속된다 */ }
    }

    playNoiseBurst(...args) {
      try { this.noise(...args); } catch (_) { /* 위와 같음 */ }
    }

    tone(freq, duration, opts = {}) {
      if (!this.sfxEnabled && !opts.isBgm) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = opts.at != null ? opts.at : ctx.currentTime + (opts.delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (opts.slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(28, opts.slideTo), now + duration);
      }
      const vol = opts.volume != null ? opts.volume : 0.16;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + (opts.attack || 0.012));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(opts.isBgm ? this.music : this.master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    noise(duration, opts = {}) {
      if (!this.sfxEnabled && !opts.isBgm) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = opts.at != null ? opts.at : ctx.currentTime + (opts.delay || 0);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = opts.filter || 'bandpass';
      filter.frequency.setValueAtTime(opts.freq || 950, now);
      if (opts.slideTo) filter.frequency.exponentialRampToValueAtTime(opts.slideTo, now + duration);
      filter.Q.setValueAtTime(opts.q || 1.4, now);
      const gain = ctx.createGain();
      const vol = opts.volume != null ? opts.volume : 0.22;
      gain.gain.setValueAtTime(opts.attack ? 0.0001 : vol, now);
      if (opts.attack) gain.gain.linearRampToValueAtTime(vol, now + opts.attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(opts.isBgm ? this.music : this.master);
      src.start(now, Math.random() * 0.4, duration + 0.02);
    }

    playNotes(notes, step, duration, type, volume) {
      notes.forEach((n, i) => this.playTone(n, duration, { type, delay: i * step, volume }));
    }

    playClick() {
      this.playTone(540, 0.07, { type: 'triangle', slideTo: 680, volume: 0.11 });
    }

    playEat(comboIndex = 0) {
      const now = performance.now();
      if (now - this.lastEatMs < 48) return;
      this.lastEatMs = now;
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const base = pentatonic[comboIndex % pentatonic.length];
      this.playTone(base * 0.85, 0.08, { type: 'triangle', slideTo: base * 1.2, volume: 0.13 });
      this.playTone(base * 1.5, 0.1, { type: 'sine', delay: 0.035, volume: 0.08 });
    }

    playPowerup() {
      this.playNotes([587.33, 739.99, 880.0, 1174.66], 0.055, 0.18, 'triangle', 0.15);
    }

    duckMusic(depth = 0.5, sec = 0.35) {
      if (!this.ctx || !this.bgmTimer || !this.sfxEnabled) return;
      const g = this.music.gain;
      const now = this.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(MUSIC_GAIN * depth, now);
      g.linearRampToValueAtTime(MUSIC_GAIN, now + sec);
    }

    playBite(power = 0.5) {
      this.duckMusic(0.62 - power * 0.27, 0.3 + power * 0.2);
      this.playNoiseBurst(0.045, { filter: 'highpass', freq: 2400, q: 0.8, volume: 0.16 + power * 0.14 });
      this.playNoiseBurst(0.08 + power * 0.05, { delay: 0.022, freq: 1100, q: 0.8, volume: 0.24 + power * 0.18 });
      this.playTone(210 - power * 70, 0.13 + power * 0.1, { type: 'sawtooth', slideTo: 44, volume: 0.15 + power * 0.12, attack: 0.003 });
      this.playTone(135 - power * 40, 0.18 + power * 0.18, { type: 'sine', slideTo: 32, volume: 0.32 + power * 0.22, attack: 0.003 });
    }

    playNom(step, power = 0.5) {
      const p = 1 + step * 0.11;
      this.playNoiseBurst(0.035, { freq: 1500 * p, q: 1, volume: 0.15 + power * 0.08 });
      this.playTone(300 * p, 0.06, { type: 'triangle', slideTo: 130 * p, volume: 0.17 + power * 0.06, attack: 0.003 });
      this.playTone(620 * p, 0.05, { type: 'sine', delay: 0.018, slideTo: 860 * p, volume: 0.07 });
    }

    playGulp(combo = 1, power = 0.5) {
      const pitch = 1 + (Math.min(9, Math.max(1, combo)) - 1) * 0.085;
      this.playTone(470, 0.085, { type: 'sine', slideTo: 105, volume: 0.3 + power * 0.12, attack: 0.003 });
      this.playTone(150, 0.1, { type: 'sine', delay: 0.085, slideTo: 460, volume: 0.24 + power * 0.1, attack: 0.004 });
      this.playTone(112 - power * 26, 0.24 + power * 0.2, { type: 'sine', delay: 0.02, slideTo: 28, volume: 0.28 + power * 0.26, attack: 0.004 });
      this.playTone(659.25 * pitch, 0.14, { type: 'triangle', delay: 0.12, slideTo: 987.77 * pitch, volume: 0.14 });
      if (combo >= 3) this.playTone(1318.5 * pitch, 0.2, { type: 'sine', delay: 0.18, volume: 0.12 });
      if (power > 0.7) this.playNoiseBurst(0.42, { filter: 'lowpass', freq: 460, slideTo: 55, q: 0.7, volume: 0.36 });
    }

    playBurp() {
      [104, 92, 110, 88, 96, 78, 66].forEach((f, i) => {
        this.playTone(f, 0.085, { type: 'sawtooth', delay: i * 0.062, slideTo: f * 0.82, volume: 0.13, attack: 0.006 });
        this.playTone(f * 2.02, 0.07, { type: 'square', delay: i * 0.062, slideTo: f * 1.6, volume: 0.035, attack: 0.006 });
      });
    }

    playTailPop() {
      this.playTone(520, 0.08, { type: 'sine', slideTo: 1240, volume: 0.13, attack: 0.004 });
    }

    playBossChomp() {
      this.playNoiseBurst(0.1, { freq: 920, q: 1.0, volume: 0.28 });
      this.playTone(140, 0.16, { type: 'sawtooth', slideTo: 46, volume: 0.2 });
      this.playTone(95, 0.2, { type: 'sine', slideTo: 34, volume: 0.32 });
      this.playTone(540, 0.14, { type: 'triangle', delay: 0.04, slideTo: 980, volume: 0.15 });
    }

    playExplosion(power = 1) {
      this.duckMusic(0.45, 0.45);
      this.playNoiseBurst(0.5 * power + 0.15, { filter: 'lowpass', freq: 1400, slideTo: 60, q: 0.6, volume: 0.42 * power });
      this.playTone(92, 0.45 * power + 0.1, { type: 'sine', slideTo: 28, volume: 0.42 * power });
    }

    playWhoosh() {
      this.playNoiseBurst(0.34, { freq: 420, slideTo: 2600, q: 0.8, volume: 0.2, attack: 0.05 });
      this.playTone(180, 0.22, { type: 'triangle', slideTo: 520, volume: 0.09 });
    }

    playAlert() {
      this.playTone(880, 0.09, { type: 'square', volume: 0.075 });
      this.playTone(1174.66, 0.13, { type: 'square', delay: 0.09, volume: 0.075 });
    }

    playHeartbeat(strength = 0.6) {
      this.playTone(72, 0.13, { type: 'sine', slideTo: 40, volume: 0.32 * strength });
      this.playTone(62, 0.15, { type: 'sine', delay: 0.15, slideTo: 36, volume: 0.22 * strength });
    }

    playNearMiss() {
      this.playNoiseBurst(0.22, { freq: 2600, slideTo: 700, q: 1.1, volume: 0.17 });
      this.playTone(987.77, 0.1, { type: 'triangle', delay: 0.05, slideTo: 1480, volume: 0.15 });
    }

    playFever() {
      this.playNotes([523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98], 0.05, 0.22, 'triangle', 0.17);
      this.playNoiseBurst(0.55, { freq: 500, slideTo: 5200, q: 0.7, volume: 0.18, attack: 0.2 });
      this.playExplosion(0.7);
    }

    playEvent() {
      this.playNotes([783.99, 987.77, 1174.66], 0.08, 0.16, 'square', 0.06);
    }

    playRoar() {
      this.playTone(130, 0.62, { type: 'sawtooth', slideTo: 52, volume: 0.2, attack: 0.05 });
      this.playTone(98, 0.66, { type: 'square', slideTo: 40, volume: 0.09, attack: 0.05 });
      this.playNoiseBurst(0.6, { filter: 'lowpass', freq: 700, slideTo: 160, q: 1.2, volume: 0.26, attack: 0.06 });
    }

    playHurt() {
      this.playNoiseBurst(0.16, { freq: 640, q: 0.8, volume: 0.3 });
      this.playTone(320, 0.26, { type: 'sawtooth', slideTo: 82, volume: 0.17 });
      this.playTone(110, 0.24, { type: 'sine', slideTo: 40, volume: 0.32 });
    }

    playBossWarning() {
      this.playNotes([196.0, 196.0, 261.63, 329.63], 0.13, 0.24, 'sawtooth', 0.12);
      this.playExplosion(0.8);
    }

    playTick(urgent = false) {
      this.playTone(urgent ? 1318.5 : 880, 0.07, { type: 'square', volume: 0.07 });
    }

    playCoin() {
      this.playTone(1046.5, 0.09, { type: 'sine', volume: 0.14 });
      this.playTone(1567.98, 0.18, { type: 'triangle', delay: 0.06, volume: 0.14 });
    }

    playIce() {
      this.playTone(1180, 0.14, { type: 'sine', slideTo: 1680, volume: 0.11 });
      this.playTone(880, 0.18, { type: 'triangle', delay: 0.04, slideTo: 1320, volume: 0.09 });
    }

    playFlame() {
      this.playTone(220, 0.16, { type: 'sawtooth', slideTo: 95, volume: 0.11 });
      this.playNoiseBurst(0.24, { freq: 800, slideTo: 260, q: 0.8, volume: 0.18 });
    }

    playStageClear() {
      const melody = [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.36], [880.0, 0.56], [1046.5, 0.7]];
      melody.forEach(([f, t]) => {
        this.playTone(f, 0.3, { type: 'triangle', delay: t, volume: 0.17 });
        this.playTone(f * 0.5, 0.3, { type: 'sine', delay: t, volume: 0.09 });
      });
    }

    playGrandClear() {
      const melody = [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.36], [987.77, 0.55], [1046.5, 0.68], [1174.66, 0.82], [1318.51, 0.98]];
      melody.forEach(([f, t]) => {
        this.playTone(f, 0.38, { type: 'triangle', delay: t, volume: 0.18 });
        this.playTone(f * 0.5, 0.38, { type: 'sine', delay: t, volume: 0.09 });
      });
    }

    setBgmWorld(worldId) {
      this.song = SONGS[(worldId - 1) % SONGS.length];
      this.key = KEYS[(worldId - 1) % KEYS.length];
    }

    setBgmLevel(level) {
      this.bgmLevel = Math.max(0, Math.min(BGM_LEVELS.length - 1, level));
    }

    startBgm() {
      this.stopBgm();
      if (!this.bgmEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.bgmStep = 0;
      this.bgmNextTime = ctx.currentTime + 0.06;
      const pump = () => {
        if (!this.bgmEnabled || ctx.state !== 'running') {
          this.bgmNextTime = ctx.currentTime + 0.06;
          return;
        }
        if (this.bgmNextTime < ctx.currentTime - 0.3) this.bgmNextTime = ctx.currentTime + 0.05;
        while (this.bgmNextTime < ctx.currentTime + 0.2) {
          this.scheduleBgmStep(this.bgmNextTime);
          this.bgmNextTime += 60 / BGM_LEVELS[this.bgmLevel].bpm / 4;
          this.bgmStep++;
        }
      };
      this.bgmTimer = window.setInterval(pump, 45);
      pump();
    }

    pitch(degree, octave = 0) {
      const oct = Math.floor(degree / 7);
      return 523.25 * 2 ** ((SCALE[degree - oct * 7] + this.key) / 12 + oct + octave);
    }

    scheduleBgmStep(at) {
      const lv = BGM_LEVELS[this.bgmLevel];
      const song = this.bgmLevel === 3 ? BOSS_SONG : this.song;
      const soft = this.bgmLevel === 4;
      const s = this.bgmStep % 16;
      const bar = Math.floor(this.bgmStep / 16) % 8;
      const chord = song.chords[bar];
      const eighth = 60 / lv.bpm / 2;
      const tone = (f, len, type, volume, attack = 0.006) => this.playTone(f, len, { at, type, volume, attack, isBgm: true });

      if (s % 2 === 0) {
        const line = song.bars[bar];
        const i = s / 2;
        if (line[i] != null) {
          let hold = 1;
          while (i + hold < 8 && line[i + hold] == null && hold < 3) hold++;
          const f = this.pitch(line[i]);
          const len = eighth * (hold + 0.35);
          tone(f, len, 'triangle', soft ? 0.2 : 0.27);
          tone(f, len * 0.7, 'square', soft ? 0.018 : 0.042);
          tone(f * 2, len * 0.45, 'sine', soft ? 0.05 : 0.07);
        }
      }
      if (lv.chord.includes(s)) {
        for (const n of [0, 2, 4]) tone(this.pitch(chord + n, -1), eighth * (soft ? 3 : 0.9), 'triangle', soft ? 0.05 : 0.07);
      }
      if (lv.bass.includes(s)) {
        const f = this.pitch(chord, -2) * (s % 8 === 6 ? 1.5 : 1);
        tone(f, eighth * 1.1, 'triangle', 0.15);
        tone(f * 2, eighth * 0.8, 'square', 0.022);
      }
      if (lv.kick.includes(s)) this.playTone(150, 0.13, { at, slideTo: 44, volume: 0.24, isBgm: true, attack: 0.004 });
      if (lv.hat.includes(s)) this.playNoiseBurst(0.04, { at, filter: 'highpass', freq: 6800, q: 0.7, volume: 0.05, isBgm: true });
      if (!soft && (s === 4 || s === 12)) this.playNoiseBurst(0.1, { at, freq: 1900, q: 0.8, volume: 0.09, isBgm: true });
    }

    stopBgm() {
      if (this.bgmTimer) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }

    keepBgm() {
      if (this.bgmEnabled && !this.bgmTimer) this.startBgm();
    }

    toggleSfx() {
      this.sfxEnabled = !this.sfxEnabled;
      if (this.sfxEnabled) this.playClick();
      return this.sfxEnabled;
    }

    toggleBgm(shouldPlay = true) {
      this.bgmEnabled = !this.bgmEnabled;
      if (this.bgmEnabled && shouldPlay) this.startBgm();
      else this.stopBgm();
      return this.bgmEnabled;
    }
  }

  global.WormGame = global.WormGame || {};
  global.WormGame.SoundEngine = SoundEngine;
})(window);
