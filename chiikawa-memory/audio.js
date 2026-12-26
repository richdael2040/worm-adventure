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
      style: 'guitar',
      stepsPerBar: 16,
      bpm: 100,
      key: 7,
      baseHz: 261.63,
      gain: 0.40,
      song: parseSong(
        [0, 4, 5, 2, 3, 0, 1, 4],
        [
          '4 . 7 . 9 . 7 .',
          '6 . 4 . 2 . . .',
          '5 . 7 . 8 . 7 .',
          '6 . 4 . . . . .',
          '5 . 8 . 10 . 8 .',
          '7 . 4 . 7 . . .',
          '8 . 7 5 6 . 8 .',
          '7 . . . . . . .',
        ]
      ),
    },

    playA: {
      style: 'pajama',
      stepsPerBar: 16,
      bpm: 126,
      key: 5,
      baseHz: 261.63,
      gain: 0.50,
      song: parseSong(
        [0, 3, 4, 0, 5, 1, 4, 0],
        [
          '7 7 9 . 7 5 4 .',
          '8 8 10 . 8 7 5 .',
          '6 . 8 . 9 . 8 6',
          '7 . 4 7 7 . . .',
          '9 9 12 . 10 9 7 .',
          '8 8 10 . 8 7 5 .',
          '6 . 8 6 4 . 6 .',
          '7 . 9 . 7 . . .',
        ]
      ),
    },

    playB: {
      style: 'usagi',
      stepsPerBar: 16,
      bpm: 134,
      key: 10,
      baseHz: 261.63,
      gain: 0.54,
      song: parseSong(
        [0, 4, 5, 3, 0, 3, 4, 0],
        [
          '4 7 9 7 4 . 7 .',
          '6 8 10 8 6 . 4 .',
          '5 7 9 7 5 . 7 9',
          '8 . 7 5 3 . 5 .',
          '4 7 9 11 9 . 7 4',
          '5 8 10 8 5 . 8 .',
          '6 8 9 8 6 4 6 8',
          '7 . 7 9 7 . . .',
        ]
      ),
    },

    time: {
      style: 'scurry',
      stepsPerBar: 16,
      bpm: 142,
      key: 0,
      baseHz: 523.25,
      gain: 0.44,
      song: parseSong(
        [0, 5, 3, 4, 0, 1, 4, 0],
        [
          '4 2 0 2 4 5 7 .',
          '5 4 2 4 5 7 9 .',
          '8 7 5 3 5 7 8 .',
          '6 4 6 8 6 . 4 .',
          '7 4 2 4 7 9 11 .',
          '10 8 5 3 5 8 10 .',
          '8 6 4 6 8 9 8 6',
          '7 . 9 . 7 . . .',
        ]
      ),
    },

    hurry: {
      style: 'scurryHurry',
      stepsPerBar: 16,
      bpm: 158,
      key: 1,
      baseHz: 523.25,
      gain: 0.46,
      song: parseSong(
        [0, 5, 3, 4, 0, 1, 4, 0],
        [
          '4 2 0 2 4 5 7 .',
          '5 4 2 4 5 7 9 .',
          '8 7 5 3 5 7 8 .',
          '6 4 6 8 6 . 4 .',
          '7 4 2 4 7 9 11 .',
          '10 8 5 3 5 8 10 .',
          '8 6 4 6 8 9 8 6',
          '7 . 9 . 7 . . .',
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
      this.tickAlt = false;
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
          this.sfxBus.gain.value = 1.48;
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

    duckMusic(depth = 0.42, sec = 0.48) {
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

    tone(freq, dur, type = 'sine', vol = 0.14, delay = 0, freqEnd = null, opts = null) {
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

        const attack = (opts && opts.attack) || 0.008;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        let lastNode = osc;
        if (opts && opts.lp) {
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(opts.lp, now);
          if (opts.lpEnd) lp.frequency.exponentialRampToValueAtTime(Math.max(200, opts.lpEnd), now + dur);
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


    playNylonGuitar(freq, len, at, vol = 0.14) {
      this.tone(freq, len, 'triangle', vol, 0, null, { at, isBgm: true, attack: 0.005, lp: 1850, lpEnd: 650 });
      this.tone(freq * 2, len * 0.38, 'sine', vol * 0.34, 0, null, { at, isBgm: true, attack: 0.004 });
    }

    playRecorder(freq, len, at, vol = 0.24) {
      this.tone(freq, len, 'sine', vol, 0, null, { at, isBgm: true, attack: 0.028 });
      this.tone(freq * 2, len * 0.72, 'sine', vol * 0.16, 0, null, { at, isBgm: true, attack: 0.032 });
    }

    playMarimba(freq, len, at, vol = 0.27) {
      this.tone(freq, Math.min(len, 0.24), 'sine', vol, 0, null, { at, isBgm: true, attack: 0.002 });
      this.tone(freq * 4, Math.min(len * 0.22, 0.06), 'sine', vol * 0.22, 0, null, { at, isBgm: true, attack: 0.002 });
    }

    playMelodica(freq, len, at, vol = 0.18) {
      this.tone(freq, len, 'sawtooth', vol * 0.55, 0, null, { at, isBgm: true, attack: 0.015, lp: 2100 });
      this.tone(freq, len * 0.95, 'triangle', vol * 0.72, 0, null, { at, isBgm: true, attack: 0.014 });
    }

    playClap(at, vol = 0.075, isBgm = true) {
      this.noise(0.035, { at, filter: 'bandpass', freq: 1850, q: 1.1, volume: vol, isBgm });
      this.noise(0.055, { at: at + 0.011, filter: 'bandpass', freq: 2300, q: 1.0, volume: vol * 0.85, isBgm });
    }

    playPizz(freq, len, at, vol = 0.22) {
      this.tone(freq, Math.min(len, 0.16), 'triangle', vol, 0, null, { at, isBgm: true, attack: 0.003, lp: 2600, lpEnd: 900 });
      this.tone(freq * 2, Math.min(len * 0.35, 0.07), 'sine', vol * 0.26, 0, null, { at, isBgm: true, attack: 0.002 });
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

    pitch(degree, track, octave = 0) {
      const oct = Math.floor(degree / 7);
      const idx = degree - oct * 7;
      const base = track.baseHz || 261.63;
      return base * Math.pow(2, (SCALE[idx] + track.key) / 12 + oct + octave);
    }

    scheduleBgmStep(track, at) {
      const spb = track.stepsPerBar || 16;
      const s = this.bgmStep % spb;
      const bar = Math.floor(this.bgmStep / spb) % track.song.bars.length;
      const chord = track.song.chords[bar];
      const eighth = 60 / track.bpm / 2;
      const line = track.song.bars[bar];

      if (track.style === 'guitar') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 4) hold += 1;
            this.playRecorder(this.pitch(line[i], track, 0), eighth * (hold + 0.35), at, 0.24);
          }
        }
        const pick = [0, 4, 7, 4, 2, 4, 7, 4];
        if (s % 2 === 0) {
          const deg = chord + pick[s / 2];
          this.playNylonGuitar(this.pitch(deg, track, -1), eighth * 1.45, at, s === 0 || s === 8 ? 0.16 : 0.11);
        }
        return;
      }

      if (track.style === 'pajama') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 3) hold += 1;
            const f = this.pitch(line[i], track, 0);
            this.playMarimba(f, eighth * (hold + 0.15), at, 0.27);
            if (hold >= 2) this.playRecorder(f * 2, eighth * 0.9, at, 0.085);
          }
        }
        if (s === 2 || s === 6 || s === 10 || s === 14) {
          [0, 2, 4].forEach((n, idx) => {
            this.playNylonGuitar(this.pitch(chord + n, track, -1), eighth * 0.72, at + idx * 0.014, 0.078);
          });
        }
        if (s === 0 || s === 8) {
          const bf = this.pitch(s === 8 ? chord + 4 : chord, track, -1) * 0.5;
          this.tone(bf, eighth * 0.95, 'sine', 0.18, 0, null, { at, isBgm: true, attack: 0.005 });
        }
        if (s === 4 || s === 12) {
          this.playClap(at, 0.072, true);
        }
        if (s % 4 === 2) {
          this.noise(0.032, { at, filter: 'highpass', freq: 7400, q: 0.8, volume: 0.034, isBgm: true });
        }
        return;
      }

      if (track.style === 'usagi') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 3) hold += 1;
            this.playMelodica(this.pitch(line[i], track, 0), eighth * (hold + 0.18), at, 0.19);
          }
        }
        if (s % 4 === 2) {
          [0, 2, 4].forEach((n) => {
            this.playPizz(this.pitch(chord + n, track, -1), eighth * 0.55, at, 0.068);
          });
        }
        if (s === 0 || s === 4 || s === 8 || s === 12) {
          const deg = s === 4 || s === 12 ? chord + 4 : chord;
          this.tone(this.pitch(deg, track, -1) * 0.5, eighth * 0.75, 'triangle', 0.16, 0, null, { at, isBgm: true, attack: 0.004, lp: 900 });
        }
        if (s === 4 || s === 12) {
          this.playClap(at, 0.07, true);
        }
        if (s === 0 || s === 10) {
          this.tone(240, 0.06, 'sine', 0.14, 0, 82, { at, isBgm: true, attack: 0.003 });
        }
        return;
      }

      const hurry = track.style === 'scurryHurry';
      if (s % 2 === 0) {
        const i = s / 2;
        if (line[i] != null) {
          const f = this.pitch(line[i], track, 0);
          this.playPizz(f, eighth * 0.85, at, 0.23);
          this.playMarimba(f, eighth * 0.75, at, 0.18);
          if (hurry) this.playRecorder(f, eighth * 0.55, at, 0.11);
        }
      }
      const scurryArp = [0, 4, 2, 4];
      if (hurry || s % 2 === 1) {
        this.playPizz(this.pitch(chord + scurryArp[s % 4], track, -1), eighth * 0.45, at, 0.085);
      }
      if (s % 4 === 0) {
        this.tone(this.pitch(chord, track, -2), eighth * 0.65, 'sine', 0.16, 0, null, { at, isBgm: true, attack: 0.003 });
      }
      if (s === 4 || s === 12) {
        this.playClap(at, 0.068, true);
      }
      if (s % 2 === 1) {
        this.noise(0.022, { at, filter: 'highpass', freq: 7600, q: 0.8, volume: hurry ? 0.048 : 0.032, isBgm: true });
      }
    }


    tap() {
      this.tone(480, 0.048, 'sine', 0.11, 0, 790, { attack: 0.003 });
    }

    flip() {
      this.tone(330, 0.075, 'sine', 0.16, 0, 680, { attack: 0.004 });
      this.tone(680, 0.045, 'sine', 0.07, 0.045, 860, { attack: 0.003 });
    }

    close() {
      this.tone(420, 0.055, 'sine', 0.085, 0, 250, { attack: 0.003 });
    }

    match(combo = 1, isNewDex = false) {
      this.duckMusic(combo >= 3 ? 0.34 : 0.44, 0.5);

      const semitones = Math.min(combo - 1, 7) * 2;
      const mul = Math.pow(2, semitones / 12);
      const base = 587.33 * mul;

      this.tone(420, 0.068, 'sine', 0.19, 0, 960, { attack: 0.003 });
      if (this.ctx) this.playClap(this.ctx.currentTime + 0.02, 0.085, false);

      this.tone(base, 0.12, 'sine', 0.18, 0.025);
      this.tone(base * 1.25, 0.14, 'sine', 0.18, 0.08);
      this.tone(base * 1.5, 0.22, 'sine', 0.18, 0.14);
      this.tone(base * 3, 0.14, 'sine', 0.07, 0.14);

      if (combo >= 2) {
        this.tone(base * 2, 0.26, 'sine', 0.16, 0.195);
        this.tone(base * 2.5, 0.22, 'sine', 0.11, 0.245);
      }
      if (combo >= 3 || isNewDex) {
        this.tone(base * 3, 0.24, 'sine', 0.11, 0.28);
        this.tone(base * 3.75, 0.22, 'sine', 0.08, 0.33);
      }
    }

    capturePop() {
      this.tone(520, 0.055, 'sine', 0.13, 0, 1240, { attack: 0.003 });
      this.tone(1567.98, 0.14, 'sine', 0.1, 0.035);
      this.tone(2093.0, 0.16, 'sine', 0.08, 0.07);
    }

    mismatch() {
      this.tone(390, 0.075, 'sine', 0.12, 0, 310, { attack: 0.004 });
      this.tone(310, 0.095, 'sine', 0.11, 0.085, 240, { attack: 0.004 });
    }

    sparkle() {
      this.duckMusic(0.55, 0.42);
      const notes = [783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
      notes.forEach((n, i) => this.tone(n, 0.14, 'sine', 0.11, i * 0.044));
    }

    tick() {
      this.tickAlt = !this.tickAlt;
      const f = this.tickAlt ? 940 : 740;
      this.tone(f, 0.038, 'triangle', 0.12, 0, f * 0.72, { attack: 0.002 });
    }

    win() {
      this.stopBgm();
      const seq = [
        [587.33, 0.10, 0.00],
        [739.99, 0.10, 0.09],
        [880.0,  0.10, 0.18],
        [1174.66, 0.22, 0.27],
        [987.77, 0.09, 0.45],
        [1174.66, 0.42, 0.56],
      ];
      seq.forEach(([f, d, t]) => {
        this.tone(f, d, 'sine', 0.19, t);
        this.tone(f * 2, d * 0.45, 'sine', 0.09, t);
      });
      if (this.ctx) {
        [0.27, 0.45, 0.56].forEach((t) => this.playClap(this.ctx.currentTime + t, 0.09, false));
      }
    }

    fail() {
      this.stopBgm();
      const seq = [
        [493.88, 0.14, 0.00, 440],
        [440.0,  0.14, 0.15, 392],
        [392.0,  0.16, 0.30, 349],
        [329.63, 0.34, 0.47, 293],
      ];
      seq.forEach(([f, d, t, end]) => this.tone(f, d, 'sine', 0.14, t, end));
    }
  }

  SoundEngine.TRACKS = TRACKS;
  window.SoundEngine = SoundEngine;
})();
