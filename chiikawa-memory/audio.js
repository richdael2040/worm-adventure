(function () {
  const SCALE = [0, 2, 4, 5, 7, 9, 11];

  function parseSong(chords, bars) {
    return {
      chords,
      bars: bars.map((b) => b.split(' ').map((n) => (n === '.' ? null : Number(n)))),
    };
  }

  const TRACKS = {
    home: {
      style: 'lullaby',
      stepsPerBar: 16,
      bpm: 96,
      key: 0,
      gain: 0.34,
      song: parseSong(
        [0, 3, 4, 0, 5, 1, 4, 0],
        [
          '2 . 4 . 5 . 4 .',
          '3 . 5 . 7 . 5 .',
          '4 . 2 . 1 . 4 .',
          '2 . . . . . . .',
          '5 . 7 . 9 . 7 .',
          '8 . 5 . 3 . 5 .',
          '6 . 4 . 2 . 4 .',
          '7 . . . 4 . . .',
        ]
      ),
    },

    playA: {
      style: 'picnic',
      stepsPerBar: 16,
      bpm: 124,
      key: 3,
      gain: 0.35,
      song: parseSong(
        [0, 5, 3, 4, 0, 5, 1, 4],
        [
          '4 4 7 . 5 4 2 .',
          '5 5 9 . 7 5 4 .',
          '3 5 7 . 8 7 5 .',
          '6 . 4 . 6 . 8 .',
          '7 7 9 . 7 5 4 .',
          '5 7 9 . 10 9 7 .',
          '8 . 5 3 5 . 8 .',
          '6 4 6 8 7 . . .',
        ]
      ),
    },

    playB: {
      style: 'march',
      stepsPerBar: 16,
      bpm: 132,
      key: 5,
      gain: 0.34,
      song: parseSong(
        [0, 4, 5, 3, 0, 3, 4, 0],
        [
          '0 0 2 4 7 . 5 .',
          '6 . 4 2 4 . . .',
          '5 5 7 9 7 . 5 .',
          '8 . 7 5 3 . 5 .',
          '7 4 2 4 7 . 9 .',
          '10 . 8 7 8 . 5 .',
          '6 6 8 6 4 . 6 .',
          '7 . 4 . 7 . . .',
        ]
      ),
    },

    time: {
      style: 'rush',
      stepsPerBar: 16,
      bpm: 140,
      key: 2,
      gain: 0.35,
      song: parseSong(
        [0, 3, 4, 5, 1, 4, 2, 4],
        [
          '7 9 7 4 2 4 7 .',
          '8 10 8 5 3 5 8 .',
          '6 8 6 4 6 . 8 .',
          '9 . 7 5 7 . . .',
          '8 8 10 8 5 3 5 .',
          '6 6 8 6 4 2 4 .',
          '9 7 6 4 6 7 9 .',
          '8 . 9 . 11 . . .',
        ]
      ),
    },

    hurry: {
      style: 'rushHurry',
      stepsPerBar: 16,
      bpm: 156,
      key: 3,
      gain: 0.37,
      song: parseSong(
        [0, 3, 4, 5, 1, 4, 2, 4],
        [
          '7 9 7 4 2 4 7 .',
          '8 10 8 5 3 5 8 .',
          '6 8 6 4 6 . 8 .',
          '9 . 7 5 7 . . .',
          '8 8 10 8 5 3 5 .',
          '6 6 8 6 4 2 4 .',
          '9 7 6 4 6 7 9 .',
          '8 . 9 . 11 . . .',
        ]
      ),
    },
  };

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.sfxBus = null;
      this.musicBus = null;
      this.noiseBuffer = null;

      this.muted = false;
      this.bgmMuted = false;

      this.bgmTheme = 'home';
      this.bgmWanted = false;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmNextTime = 0;

      this.lastUnlock = null;
      this.rebuilt = 0;
    }

    setMuted(m) {
      this.muted = !!m;
    }

    setBgmMuted(m) {
      this.bgmMuted = !!m;
      if (this.bgmMuted) {
        this.stopBgmTimer();
        if (this.musicBus && this.ctx) {
          try {
            const now = this.ctx.currentTime;
            this.musicBus.gain.cancelScheduledValues(now);
            this.musicBus.gain.setTargetAtTime(0.0001, now, 0.03);
          } catch (e) {}
        }
      } else if (this.bgmWanted && !document.hidden) {
        this.startBgm(this.bgmTheme);
      }
    }

    ensureContext(byTouch = false) {
      try {
        if (!this.ctx) {
          if (!byTouch && navigator.userActivation && !navigator.userActivation.hasBeenActive) {
            return null;
          }
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          this.ctx = new AC();

          const comp = this.ctx.createDynamicsCompressor();
          comp.threshold.value = -14;
          comp.ratio.value = 5;
          comp.attack.value = 0.004;
          comp.release.value = 0.16;

          this.master = this.ctx.createGain();
          this.master.gain.value = 2.15;
          this.master.connect(comp);
          comp.connect(this.ctx.destination);

          this.sfxBus = this.ctx.createGain();
          this.sfxBus.gain.value = 1.45;
          this.sfxBus.connect(this.master);

          this.musicBus = this.ctx.createGain();
          this.musicBus.gain.value = this.bgmMuted ? 0.0001 : TRACKS[this.bgmTheme].gain;
          this.musicBus.connect(this.master);

          const len = this.ctx.sampleRate;
          this.noiseBuffer = this.ctx.createBuffer(1, len, len);
          const data = this.noiseBuffer.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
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
      try {
        const now = performance.now();
        const last = this.lastUnlock;
        if (
          this.ctx &&
          last &&
          last.ctx === this.ctx &&
          this.ctx.currentTime === last.time &&
          now - last.at > 1200 &&
          this.rebuilt < 3
        ) {
          this.rebuilt += 1;
          const wasWanted = this.bgmWanted;
          this.stopBgmTimer();
          this.ctx.close().catch(() => {});
          this.ctx = null;
          this.ensureContext(true);
          if (wasWanted && !this.bgmMuted) this.startBgm(this.bgmTheme);
        }

        const ctx = this.ensureContext(true);
        if (!ctx) return;

        if (!last || last.ctx !== ctx) {
          const src = ctx.createBufferSource();
          src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
          src.connect(ctx.destination);
          src.start(0);
        }
        if (!last || last.ctx !== ctx || last.time !== ctx.currentTime) {
          this.lastUnlock = { ctx, time: ctx.currentTime, at: now };
        }

        if (this.bgmWanted && !this.bgmMuted && !this.bgmTimer && !document.hidden) {
          this.startBgm(this.bgmTheme);
        }
      } catch (e) {}
    }

    sleep() {
      this.stopBgmTimer();
      try {
        if (this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } catch (e) {}
    }

    wake() {
      if (document.hidden) return;
      try {
        if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
          this.ctx.resume().catch(() => {});
        }
        if (this.bgmWanted && !this.bgmMuted && !this.bgmTimer) {
          this.startBgm(this.bgmTheme);
        }
      } catch (e) {}
    }

    duckMusic(depth = 0.45, sec = 0.44) {
      if (!this.ctx || !this.musicBus || this.bgmMuted || !this.bgmTimer) return;
      try {
        const track = TRACKS[this.bgmTheme] || TRACKS.playA;
        const g = this.musicBus.gain;
        const now = this.ctx.currentTime;
        g.cancelScheduledValues(now);
        g.setValueAtTime(Math.max(0.001, track.gain * depth), now);
        g.linearRampToValueAtTime(track.gain, now + sec);
      } catch (e) {}
    }

    tone(freq, dur, type = 'triangle', vol = 0.14, delay = 0, freqEnd = null, opts = null) {
      const isBgm = Boolean(opts && opts.isBgm);
      if (!isBgm && this.muted) return;
      if (isBgm && this.bgmMuted) return;

      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        const now = opts && opts.at != null ? opts.at : ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (freqEnd !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(32, freqEnd), now + dur);
        }

        const attack = (opts && opts.attack) || 0.009;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        let lastNode = osc;
        if (opts && opts.lp) {
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(opts.lp, now);
          osc.connect(lp);
          lastNode = lp;
        }
        lastNode.connect(gain);
        gain.connect(isBgm ? this.musicBus : this.sfxBus);
        osc.start(now);
        osc.stop(now + dur + 0.025);
      } catch (e) {}
    }

    noise(dur, opts = {}) {
      const isBgm = Boolean(opts.isBgm);
      if (!isBgm && this.muted) return;
      if (isBgm && this.bgmMuted) return;

      const ctx = this.ensureContext();
      if (!ctx || !this.noiseBuffer) return;
      try {
        const now = opts.at != null ? opts.at : ctx.currentTime + (opts.delay || 0);
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = opts.filter || 'bandpass';
        filter.frequency.setValueAtTime(opts.freq || 1800, now);
        filter.Q.setValueAtTime(opts.q || 1.0, now);
        const gain = ctx.createGain();
        const vol = opts.volume != null ? opts.volume : 0.08;
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(isBgm ? this.musicBus : this.sfxBus);
        src.start(now, Math.random() * 0.4, dur + 0.02);
      } catch (e) {}
    }


    playToyPiano(freq, len, at, vol = 0.24) {
      this.tone(freq, len * 0.9, 'sine', vol, 0, null, { at, isBgm: true, attack: 0.003 });
      this.tone(freq * 2.01, len * 0.38, 'triangle', vol * 0.34, 0, null, { at, isBgm: true, attack: 0.002 });
      this.tone(freq * 4, len * 0.14, 'sine', vol * 0.12, 0, null, { at, isBgm: true, attack: 0.002 });
    }

    playUkeStrum(chord, key, at, len, vol = 0.085) {
      [0, 2, 4].forEach((n, idx) => {
        this.tone(this.pitch(chord + n, key, -1), len, 'triangle', vol, 0, null, {
          at: at + idx * 0.016,
          isBgm: true,
          attack: 0.004,
          lp: 2200,
        });
      });
    }

    playXylo(freq, len, at, vol = 0.26) {
      this.tone(freq, Math.min(len, 0.22), 'sine', vol, 0, null, { at, isBgm: true, attack: 0.002 });
      this.tone(freq * 3, Math.min(len * 0.3, 0.07), 'sine', vol * 0.28, 0, null, { at, isBgm: true, attack: 0.002 });
    }

    playGlock(freq, len, at, vol = 0.24) {
      this.tone(freq, len * 0.85, 'sine', vol, 0, null, { at, isBgm: true, attack: 0.002 });
      this.tone(freq * 2, len * 0.45, 'sine', vol * 0.36, 0, null, { at, isBgm: true, attack: 0.002 });
      this.tone(freq * 2.75, len * 0.18, 'sine', vol * 0.1, 0, null, { at, isBgm: true, attack: 0.002 });
    }

    setBgmTheme(theme) {
      if (!TRACKS[theme]) return;
      const changed = this.bgmTheme !== theme;
      const prevTheme = this.bgmTheme;
      this.bgmTheme = theme;
      this.bgmWanted = true;

      if (this.bgmMuted || document.hidden) return;

      const ctx = this.ensureContext();
      if (!ctx) return;

      const smoothTempoShift =
        (prevTheme === 'time' && theme === 'hurry') ||
        (prevTheme === 'hurry' && theme === 'time');

      if (this.musicBus) {
        try {
          const now = ctx.currentTime;
          this.musicBus.gain.cancelScheduledValues(now);
          this.musicBus.gain.setTargetAtTime(TRACKS[theme].gain, now, 0.08);
        } catch (e) {}
      }

      if (!this.bgmTimer) {
        this.startBgm(theme);
      } else if (changed && !smoothTempoShift) {
        this.bgmStep = 0;
        this.bgmNextTime = ctx.currentTime + 0.04;
      }
    }

    startBgm(theme = this.bgmTheme) {
      if (TRACKS[theme]) this.bgmTheme = theme;
      this.bgmWanted = true;
      this.stopBgmTimer();
      if (this.bgmMuted || document.hidden) return;

      const ctx = this.ensureContext();
      if (!ctx) return;

      try {
        const track = TRACKS[this.bgmTheme];
        if (this.musicBus) {
          const now = ctx.currentTime;
          this.musicBus.gain.cancelScheduledValues(now);
          this.musicBus.gain.setValueAtTime(Math.max(0.02, track.gain * 0.2), now);
          this.musicBus.gain.linearRampToValueAtTime(track.gain, now + 0.12);
        }
      } catch (e) {}

      this.bgmStep = 0;
      this.bgmNextTime = ctx.currentTime + 0.03;

      const pump = () => {
        if (this.bgmMuted || !this.bgmWanted || !this.ctx || this.ctx.state !== 'running') {
          if (this.ctx) this.bgmNextTime = this.ctx.currentTime + 0.05;
          return;
        }
        if (this.bgmNextTime < this.ctx.currentTime - 0.3) {
          this.bgmNextTime = this.ctx.currentTime + 0.04;
        }
        while (this.bgmNextTime < this.ctx.currentTime + 0.2) {
          const track = TRACKS[this.bgmTheme] || TRACKS.playA;
          this.scheduleBgmStep(track, this.bgmNextTime);
          this.bgmNextTime += 60 / track.bpm / 4;
          this.bgmStep += 1;
        }
      };

      this.bgmTimer = window.setInterval(pump, 45);
      pump();
    }

    stopBgm() {
      this.bgmWanted = false;
      this.stopBgmTimer();
      if (this.musicBus && this.ctx) {
        try {
          const now = this.ctx.currentTime;
          this.musicBus.gain.cancelScheduledValues(now);
          this.musicBus.gain.setTargetAtTime(0.0001, now, 0.05);
        } catch (e) {}
      }
    }

    stopBgmTimer() {
      if (this.bgmTimer) {
        window.clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }

    pitch(degree, key, octave = 0) {
      const oct = Math.floor(degree / 7);
      const idx = degree - oct * 7;
      return 523.25 * Math.pow(2, (SCALE[idx] + key) / 12 + oct + octave);
    }

    scheduleBgmStep(track, at) {
      const spb = track.stepsPerBar || 16;
      const s = this.bgmStep % spb;
      const bar = Math.floor(this.bgmStep / spb) % track.song.bars.length;
      const chord = track.song.chords[bar];
      const eighth = 60 / track.bpm / 2;
      const key = track.key;
      const line = track.song.bars[bar];

      if (track.style === 'lullaby') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 4) hold += 1;
            this.playToyPiano(this.pitch(line[i], key, 0), eighth * (hold + 0.5), at, 0.25);
          }
        }
        if (s === 0 || s === 8) {
          this.playUkeStrum(chord, key, at, eighth * 2.2, 0.078);
        }
        if (s === 0) {
          this.tone(this.pitch(chord, key, -2), eighth * 2.8, 'sine', 0.14, 0, null, { at, isBgm: true, attack: 0.015 });
        }
        return;
      }

      if (track.style === 'picnic') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 3) hold += 1;
            const f = this.pitch(line[i], key, 0);
            this.playXylo(f, eighth * (hold + 0.2), at, 0.27);
            this.playToyPiano(f, eighth * 0.65, at, 0.09);
          }
        }
        if (s === 4 || s === 10 || s === 12) {
          this.playUkeStrum(chord, key, at, eighth * 0.75, 0.085);
        }
        if (s === 0 || s === 8) {
          const bf = this.pitch(s === 8 ? chord + 4 : chord, key, -2);
          this.tone(bf, eighth * 1.1, 'sine', 0.17, 0, null, { at, isBgm: true, attack: 0.005 });
          this.tone(bf * 2, eighth * 0.8, 'triangle', 0.07, 0, null, { at, isBgm: true, attack: 0.005, lp: 1100 });
        }
        if (s === 4 || s === 12) {
          this.tone(740, 0.032, 'sine', 0.08, 0, 1120, { at, isBgm: true, attack: 0.002 });
        }
        if (s % 4 === 2) {
          this.noise(0.025, { at, filter: 'highpass', freq: 7800, q: 0.8, volume: 0.03, isBgm: true });
        }
        return;
      }

      if (track.style === 'march') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 3) hold += 1;
            this.playGlock(this.pitch(line[i], key, 0), eighth * (hold + 0.2), at, 0.25);
          }
        }
        if (s === 2 || s === 6 || s === 10 || s === 14) {
          this.playUkeStrum(chord, key, at, eighth * 0.55, 0.078);
        }
        if (s === 0 || s === 4 || s === 8 || s === 12) {
          const deg = s === 4 || s === 12 ? chord + 4 : chord;
          const bf = this.pitch(deg, key, -2);
          this.tone(bf, eighth * 0.72, 'triangle', 0.16, 0, null, { at, isBgm: true, attack: 0.004 });
        }
        if (s === 0 || s === 8) {
          this.tone(170, 0.08, 'sine', 0.16, 0, 58, { at, isBgm: true, attack: 0.003 });
        }
        if (s === 4 || s === 12 || s === 14) {
          this.noise(0.055, { at, filter: 'bandpass', freq: 2900, q: 1.2, volume: s === 14 ? 0.035 : 0.06, isBgm: true });
        }
        return;
      }

      const hurry = track.style === 'rushHurry';
      if (s % 2 === 0) {
        const i = s / 2;
        if (line[i] != null) {
          const f = this.pitch(line[i], key, 0);
          this.playXylo(f, eighth * 0.9, at, 0.27);
          if (hurry) this.playGlock(f, eighth * 0.65, at, 0.12);
        }
      }
      const arp = [0, 2, 4, 2];
      if (hurry || s % 2 === 1) {
        this.tone(this.pitch(chord + arp[s % 4], key, -1), eighth * 0.42, 'triangle', 0.08, 0, null, {
          at,
          isBgm: true,
          attack: 0.003,
        });
      }
      if (s === 0 || s === 4 || s === 8 || s === 12) {
        this.tone(this.pitch(chord, key, -2), eighth * 0.65, 'triangle', 0.16, 0, null, { at, isBgm: true, attack: 0.003 });
        this.tone(175, 0.07, 'sine', 0.15, 0, 56, { at, isBgm: true, attack: 0.003 });
      }
      if (s % 2 === 1) {
        this.noise(0.024, { at, filter: 'highpass', freq: 7600, q: 0.8, volume: hurry ? 0.048 : 0.032, isBgm: true });
      }
    }


    flip() {
      this.tone(420, 0.07, 'sine', 0.15, 0, 680);
    }

    close() {
      this.tone(350, 0.055, 'sine', 0.08, 0, 240);
    }

    match(combo = 1, isNewDex = false) {
      this.duckMusic(combo >= 3 ? 0.35 : 0.45, 0.46);

      const semitones = Math.min(combo - 1, 7) * 2;
      const mul = Math.pow(2, semitones / 12);
      const base = 587.33 * mul;

      this.tone(310, 0.06, 'sine', 0.18, 0, 680, { attack: 0.004 });
      this.tone(base, 0.11, 'sine', 0.19, 0.015);
      this.tone(base * 1.25, 0.13, 'triangle', 0.18, 0.07);
      this.tone(base * 1.5, 0.2, 'sine', 0.18, 0.13);

      if (combo >= 2) {
        this.tone(base * 2, 0.24, 'sine', 0.17, 0.185);
        this.tone(base * 2.5, 0.22, 'sine', 0.11, 0.235);
      }
      if (combo >= 3 || isNewDex) {
        this.tone(base * 3, 0.26, 'sine', 0.11, 0.27);
      }
    }

    capturePop() {
      this.tone(660, 0.085, 'sine', 0.1, 0, 1320, { attack: 0.004 });
    }

    mismatch() {
      this.tone(290, 0.095, 'sine', 0.11, 0, 210);
      this.tone(220, 0.11, 'sine', 0.09, 0.085, 175);
    }

    sparkle() {
      this.duckMusic(0.58, 0.35);
      const notes = [783.99, 987.77, 1174.66, 1567.98];
      notes.forEach((n, i) => this.tone(n, 0.12, 'sine', 0.12, i * 0.052));
    }

    tick() {
      this.tone(980, 0.045, 'sine', 0.09, 0);
    }

    tap() {
      this.tone(580, 0.045, 'sine', 0.085, 0, 760);
    }

    win() {
      this.stopBgm();
      const seq = [
        [587.33, 0.11, 0.00],
        [739.99, 0.11, 0.10],
        [880.0,  0.11, 0.20],
        [1174.66, 0.25, 0.31],
        [987.77, 0.10, 0.49],
        [1174.66, 0.42, 0.60],
      ];
      seq.forEach(([f, d, t]) => {
        this.tone(f, d, 'sine', 0.2, t);
        this.tone(f * 2, d * 0.45, 'sine', 0.08, t);
      });
    }

    fail() {
      this.stopBgm();
      const seq = [
        [440.0, 0.16, 0.00],
        [392.0, 0.16, 0.16],
        [349.23, 0.18, 0.32],
        [293.66, 0.36, 0.50],
      ];
      seq.forEach(([f, d, t]) => this.tone(f, d, 'sine', 0.15, t));
    }
  }

  SoundEngine.TRACKS = TRACKS;
  window.SoundEngine = SoundEngine;
})();
