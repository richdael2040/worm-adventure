(function () {
  const SCALE = [0, 2, 4, 5, 7, 9, 11];

  function parseSong(chords, bars, counter = null) {
    const p = (arr) => arr.map((b) => b.split(' ').map((n) => (n === '.' ? null : Number(n))));
    return { chords, bars: p(bars), counter: counter ? p(counter) : null };
  }

  const TRACKS = {
    home: {
      style: 'town',
      stepsPerBar: 16,
      bpm: 108,
      key: 7,
      baseHz: 261.63,
      gain: 0.42,
      song: parseSong(
        [0, 4, 5, 2, 3, 0, 1, 4],
        [
          '7 . 6 7 9 . 7 .',
          '8 . 7 6 4 . . .',
          '5 . 4 5 7 . 5 .',
          '4 . 6 7 6 . . .',
          '5 . 7 8 10 . 8 .',
          '7 . 9 7 4 . 7 .',
          '8 . 7 5 6 . 8 .',
          '7 . . 6 7 . . .',
        ],
        [
          '4 . . 4 7 . 4 .',
          '6 . . 4 2 . . .',
          '2 . . 2 5 . 2 .',
          '2 . 4 4 4 . . .',
          '3 . . 5 7 . 5 .',
          '4 . . 4 2 . 4 .',
          '5 . . 3 4 . 6 .',
          '4 . . 4 4 . . .',
        ]
      ),
    },

    playA: {
      style: 'route',
      stepsPerBar: 16,
      bpm: 128,
      key: 0,
      baseHz: 523.25,
      gain: 0.56,
      song: parseSong(
        [0, 4, 5, 3, 0, 1, 4, 0],
        [
          '4 . 4 5 4 2 0 2',
          '4 . 6 . 8 . 6 .',
          '7 . 7 8 7 5 4 5',
          '3 . 5 . 7 . 5 .',
          '4 2 4 7 9 . 7 4',
          '5 3 5 8 10 . 8 5',
          '6 . 8 9 8 6 4 6',
          '7 . 4 . 7 . . .',
        ],
        [
          '2 . 2 3 2 0 -3 0',
          '2 . 4 . 6 . 4 .',
          '5 . 5 6 5 3 2 3',
          '0 . 3 . 5 . 3 .',
          '2 0 2 4 7 . 4 2',
          '3 1 3 5 8 . 5 3',
          '4 . 6 7 6 4 2 4',
          '4 . 2 . 4 . . .',
        ]
      ),
    },

    playB: {
      style: 'battle',
      stepsPerBar: 16,
      bpm: 142,
      key: 2,
      baseHz: 523.25,
      gain: 0.52,
      song: parseSong(
        [5, 5, 3, 4, 5, 3, 4, 5],
        [
          '5 5 7 9 10 9 7 5',
          '9 . 8 7 8 7 5 .',
          '3 3 5 7 8 7 5 3',
          '6 . 8 9 8 6 4 .',
          '5 7 9 10 12 . 10 9',
          '10 . 8 7 8 . 5 .',
          '6 8 9 11 9 8 6 4',
          '5 . 7 9 5 . . .',
        ]
      ),
    },

    time: {
      style: 'gym',
      stepsPerBar: 16,
      bpm: 146,
      key: 0,
      baseHz: 523.25,
      gain: 0.52,
      song: parseSong(
        [5, 4, 3, 4, 5, 1, 4, 4],
        [
          '5 . 5 7 9 7 5 4',
          '6 . 6 8 9 8 6 .',
          '3 5 7 8 7 5 3 .',
          '4 6 8 9 8 6 4 .',
          '9 . 10 9 7 . 5 7',
          '8 . 10 8 5 . 3 5',
          '6 8 9 11 10 9 8 6',
          '8 . 9 . 11 . . .',
        ]
      ),
    },

    hurry: {
      style: 'gymHurry',
      stepsPerBar: 16,
      bpm: 162,
      key: 1,
      baseHz: 523.25,
      gain: 0.54,
      song: parseSong(
        [5, 4, 3, 4, 5, 1, 4, 4],
        [
          '5 . 5 7 9 7 5 4',
          '6 . 6 8 9 8 6 .',
          '3 5 7 8 7 5 3 .',
          '4 6 8 9 8 6 4 .',
          '9 . 10 9 7 . 5 7',
          '8 . 10 8 5 . 3 5',
          '6 8 9 11 10 9 8 6',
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
          this.master.gain.value = 2.1;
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
        if (opts.slideTo) {
          filter.frequency.exponentialRampToValueAtTime(Math.max(80, opts.slideTo), now + dur);
        }
        filter.Q.setValueAtTime(opts.q || 1.0, now);
        const gain = ctx.createGain();
        const vol = opts.volume != null ? opts.volume : 0.1;
        gain.gain.setValueAtTime(opts.attack ? 0.0001 : vol, now);
        if (opts.attack) gain.gain.linearRampToValueAtTime(vol, now + opts.attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(isBgm ? this.musicBus : this.sfxBus);
        src.start(now, Math.random() * 0.4, dur + 0.02);
      } catch (e) {}
    }


    playPokeBrass(freq, len, at, vol = 0.17) {
      this.tone(freq, len, 'sawtooth', vol * 0.65, 0, null, {
        at,
        isBgm: true,
        attack: 0.008,
        lp: 3200,
        lpEnd: 1700,
      });
      this.tone(freq, len * 0.92, 'square', vol * 0.48, 0, null, {
        at,
        isBgm: true,
        attack: 0.006,
        lp: 2400,
      });
    }

    playTownLead(freq, len, at, vol = 0.2) {
      this.tone(freq, len, 'triangle', vol, 0, null, { at, isBgm: true, attack: 0.01 });
      this.tone(freq, len * 0.72, 'square', vol * 0.22, 0, null, { at, isBgm: true, attack: 0.008, lp: 2100 });
      this.tone(freq * 2, len * 0.35, 'sine', vol * 0.18, 0, null, { at, isBgm: true, attack: 0.006 });
    }

    playBattlePulse(freq, len, at, vol = 0.16) {
      this.tone(freq, len, 'square', vol, 0, null, { at, isBgm: true, attack: 0.004, lp: 3400 });
      this.tone(freq * 0.5, len * 0.85, 'triangle', vol * 0.6, 0, null, { at, isBgm: true, attack: 0.004 });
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
      const base = track.baseHz || 523.25;
      return base * Math.pow(2, (SCALE[idx] + track.key) / 12 + oct + octave);
    }

    scheduleBgmStep(track, at) {
      const spb = track.stepsPerBar || 16;
      const s = this.bgmStep % spb;
      const bar = Math.floor(this.bgmStep / spb) % track.song.bars.length;
      const chord = track.song.chords[bar];
      const eighth = 60 / track.bpm / 2;
      const line = track.song.bars[bar];

      if (track.style === 'town') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 3) hold += 1;
            this.playTownLead(this.pitch(line[i], track, 0), eighth * (hold + 0.35), at, 0.22);
          }
          if (track.song.counter && track.song.counter[bar][i] != null) {
            const cLine = track.song.counter[bar];
            let cHold = 1;
            while (i + cHold < cLine.length && cLine[i + cHold] == null && cHold < 3) cHold += 1;
            this.tone(this.pitch(cLine[i], track, 0), eighth * (cHold + 0.25), 'triangle', 0.1, 0, null, {
              at,
              isBgm: true,
              attack: 0.012,
            });
          }
        }
        const townArp = [0, 4, 2, 4, 0, 4, 2, 4];
        if (s % 2 === 0) {
          this.tone(this.pitch(chord + townArp[s / 2], track, -1), eighth * 1.1, 'triangle', 0.085, 0, null, {
            at,
            isBgm: true,
            attack: 0.006,
            lp: 1800,
          });
        }
        if (s === 0 || s === 8) {
          this.tone(this.pitch(chord, track, -1) * 0.5, eighth * 1.9, 'sine', 0.14, 0, null, {
            at,
            isBgm: true,
            attack: 0.01,
          });
        }
        return;
      }

      if (track.style === 'route') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 3) hold += 1;
            this.playPokeBrass(this.pitch(line[i], track, 0), eighth * (hold + 0.22), at, 0.17);
          }
          if (track.song.counter && track.song.counter[bar][i] != null) {
            this.tone(this.pitch(track.song.counter[bar][i], track, 0), eighth * 0.9, 'triangle', 0.09, 0, null, {
              at,
              isBgm: true,
              attack: 0.008,
            });
          }
        }
        if (s === 0 || s === 4 || s === 8 || s === 12) {
          const deg = s === 4 || s === 12 ? chord + 4 : chord;
          this.tone(this.pitch(deg, track, -2), eighth * 0.8, 'triangle', 0.17, 0, null, { at, isBgm: true, attack: 0.004 });
        }
        if (s === 0 || s === 8) {
          this.tone(155, 0.09, 'sine', 0.17, 0, 48, { at, isBgm: true, attack: 0.003 });
        }
        if (s === 4 || s === 12 || s === 14 || s === 15) {
          const ghost = s >= 14;
          this.noise(ghost ? 0.04 : 0.075, {
            at,
            filter: 'bandpass',
            freq: 2600,
            q: 1.0,
            volume: ghost ? 0.042 : 0.072,
            isBgm: true,
          });
        }
        return;
      }

      if (track.style === 'battle') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 3) hold += 1;
            this.playBattlePulse(this.pitch(line[i], track, 0), eighth * (hold + 0.16), at, 0.165);
          }
        }
        const bassJump = s % 4 === 2 ? 2 : 1;
        if (s % 2 === 0 || s === 7 || s === 15) {
          this.tone(this.pitch(chord, track, -2) * bassJump, eighth * 0.45, 'square', 0.068, 0, null, {
            at,
            isBgm: true,
            attack: 0.003,
            lp: 1100,
          });
          this.tone(this.pitch(chord, track, -2) * bassJump, eighth * 0.55, 'triangle', 0.13, 0, null, {
            at,
            isBgm: true,
            attack: 0.003,
          });
        }
        if (s === 2 || s === 6 || s === 10 || s === 14) {
          [0, 2, 4].forEach((n) => {
            this.tone(this.pitch(chord + n, track, -1), eighth * 0.42, 'sawtooth', 0.036, 0, null, {
              at,
              isBgm: true,
              attack: 0.003,
              lp: 2200,
            });
          });
        }
        if (s === 0 || s === 6 || s === 8 || s === 10) {
          this.tone(170, 0.085, 'sine', 0.18, 0, 46, { at, isBgm: true, attack: 0.002 });
        }
        if (s === 4 || s === 12) {
          this.noise(0.08, { at, filter: 'bandpass', freq: 2400, q: 0.9, volume: 0.08, isBgm: true });
        }
        if (s % 2 === 1) {
          this.noise(0.025, { at, filter: 'highpass', freq: 7800, q: 0.7, volume: 0.035, isBgm: true });
        }
        return;
      }

      const hurry = track.style === 'gymHurry';
      if (s % 2 === 0) {
        const i = s / 2;
        if (line[i] != null) {
          let hold = 1;
          while (i + hold < line.length && line[i + hold] == null && hold < 2) hold += 1;
          this.playBattlePulse(this.pitch(line[i], track, 0), eighth * (hold + 0.14), at, 0.175);
        }
      }
      const gymArp = [0, 2, 4, 7];
      this.tone(this.pitch(chord + gymArp[s % 4], track, -1), eighth * 0.36, 'square', hurry ? 0.052 : 0.04, 0, null, {
        at,
        isBgm: true,
        attack: 0.002,
        lp: 2500,
      });
      if (s % 4 === 0) {
        this.tone(this.pitch(chord, track, -2), eighth * 0.7, 'triangle', 0.16, 0, null, { at, isBgm: true, attack: 0.003 });
        this.tone(175, 0.08, 'sine', 0.18, 0, 46, { at, isBgm: true, attack: 0.002 });
      }
      if (s === 4 || s === 12) {
        this.noise(0.08, { at, filter: 'bandpass', freq: 2500, q: 0.9, volume: 0.082, isBgm: true });
      }
      if (hurry || s % 2 === 1) {
        this.noise(0.024, { at, filter: 'highpass', freq: 8000, q: 0.7, volume: hurry ? 0.048 : 0.032, isBgm: true });
      }
    }


    tap() {
      this.tone(987.77, 0.032, 'square', 0.075, 0, null, { attack: 0.002, lp: 3200 });
      this.tone(1318.51, 0.045, 'square', 0.08, 0.028, null, { attack: 0.002, lp: 3400 });
    }

    flip() {
      this.noise(0.042, { filter: 'bandpass', freq: 2800, slideTo: 5200, q: 1.2, volume: 0.085 });
      this.tone(440, 0.06, 'square', 0.075, 0.01, 784, { attack: 0.003, lp: 2800 });
    }

    close() {
      this.tone(360, 0.055, 'triangle', 0.085, 0, 220, { attack: 0.003 });
    }

    match(combo = 1, isNewDex = false) {
      this.duckMusic(combo >= 3 ? 0.34 : 0.44, 0.5);

      const semitones = Math.min(combo - 1, 7) * 2;
      const mul = Math.pow(2, semitones / 12);
      const base = 523.25 * mul;

      this.noise(0.055, { filter: 'highpass', freq: 3200, q: 0.9, volume: 0.1 });
      this.tone(280, 0.06, 'triangle', 0.17, 0, 620, { attack: 0.003 });

      this.tone(base, 0.11, 'square', 0.11, 0.02, null, { attack: 0.003, lp: 3400 });
      this.tone(base, 0.11, 'triangle', 0.14, 0.02);
      this.tone(base * 1.25, 0.12, 'square', 0.12, 0.08, null, { attack: 0.003, lp: 3600 });
      this.tone(base * 1.25, 0.12, 'triangle', 0.15, 0.08);
      this.tone(base * 1.5, 0.19, 'square', 0.12, 0.14, null, { attack: 0.003, lp: 3800 });
      this.tone(base * 1.5, 0.2, 'triangle', 0.15, 0.14);

      if (combo >= 2) {
        this.tone(base * 2, 0.25, 'square', 0.11, 0.2, null, { attack: 0.003, lp: 4000 });
        this.tone(base * 2, 0.26, 'sine', 0.15, 0.2);
      }
      if (combo >= 3 || isNewDex) {
        this.tone(base * 2.5, 0.18, 'sine', 0.12, 0.26);
        this.tone(base * 3, 0.26, 'sine', 0.11, 0.31);
      }
    }

    capturePop() {
      this.noise(0.022, { filter: 'bandpass', freq: 4200, q: 1.8, volume: 0.11 });
      this.tone(320, 0.032, 'triangle', 0.13, 0, 160, { attack: 0.002 });
      this.tone(1318.51, 0.09, 'sine', 0.11, 0.025);
      this.tone(1975.53, 0.16, 'sine', 0.1, 0.065);
    }

    mismatch() {
      this.tone(311.13, 0.09, 'square', 0.08, 0, 277, { attack: 0.004, lp: 1500 });
      this.tone(220.0, 0.14, 'square', 0.08, 0.085, 185, { attack: 0.004, lp: 1300 });
    }

    sparkle() {
      this.duckMusic(0.55, 0.42);
      const seq = [
        [783.99, 0.09, 0.00],
        [783.99, 0.09, 0.085],
        [987.77, 0.09, 0.17],
        [1174.66, 0.12, 0.255],
        [1567.98, 0.24, 0.34],
      ];
      seq.forEach(([f, d, t]) => {
        this.tone(f, d, 'triangle', 0.14, t);
        this.tone(f * 2, d * 0.5, 'sine', 0.06, t);
      });
    }

    tick() {
      this.tone(987.77, 0.045, 'square', 0.075, 0, null, { attack: 0.002, lp: 3000 });
      this.tone(783.99, 0.055, 'square', 0.065, 0.055, null, { attack: 0.002, lp: 2800 });
    }

    win() {
      this.stopBgm();
      const lead = [
        [523.25, 0.09, 0.00],
        [659.25, 0.09, 0.09],
        [783.99, 0.09, 0.18],
        [1046.5, 0.22, 0.27],
        [783.99, 0.09, 0.45],
        [987.77, 0.09, 0.54],
        [1046.5, 0.46, 0.64],
      ];
      const harm = [
        [392.0,  0.09, 0.00],
        [523.25, 0.09, 0.09],
        [659.25, 0.09, 0.18],
        [783.99, 0.22, 0.27],
        [659.25, 0.09, 0.45],
        [783.99, 0.09, 0.54],
        [783.99, 0.46, 0.64],
      ];
      lead.forEach(([f, d, t]) => {
        this.tone(f, d, 'square', 0.12, t, null, { attack: 0.004, lp: 3400 });
        this.tone(f, d, 'triangle', 0.15, t);
      });
      harm.forEach(([f, d, t]) => {
        this.tone(f, d, 'triangle', 0.11, t);
      });
      [0.25, 0.52, 0.63].forEach((t, i) => {
        this.noise(i === 2 ? 0.16 : 0.06, { delay: t, filter: 'bandpass', freq: 2600, q: 0.9, volume: 0.085 });
      });
    }

    fail() {
      this.stopBgm();
      const seq = [
        [392.0, 0.15, 0.00],
        [369.99, 0.15, 0.15],
        [349.23, 0.16, 0.30],
        [329.63, 0.38, 0.47],
      ];
      seq.forEach(([f, d, t]) => {
        this.tone(f, d, 'triangle', 0.16, t);
        this.tone(f, d * 0.7, 'square', 0.045, t, null, { lp: 1400 });
      });
    }
  }

  SoundEngine.TRACKS = TRACKS;
  window.SoundEngine = SoundEngine;
})();
