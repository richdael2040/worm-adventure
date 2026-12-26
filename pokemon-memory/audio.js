(function () {
  const SCALE = [0, 2, 4, 5, 7, 9, 11];

  function parseSong(chords, bars, harmony = null) {
    const parseLines = (arr) =>
      arr.map((b) => b.split(' ').map((n) => (n === '.' ? null : Number(n))));
    return {
      chords,
      bars: parseLines(bars),
      harmony: harmony ? parseLines(harmony) : null,
    };
  }

  const TRACKS = {
    home: {
      style: 'waltz',
      stepsPerBar: 12,
      bpm: 108,
      key: 5,
      gain: 0.34,
      song: parseSong(
        [0, 4, 5, 2, 3, 0, 1, 4],
        [
          '2 . 4 7 . 6',
          '4 . 2 4 . .',
          '5 . 4 2 . 0',
          '2 . . . . .',
          '3 . 5 8 . 7',
          '7 . 4 2 . 4',
          '5 . 3 1 . 3',
          '4 . . 6 . .',
        ]
      ),
    },

    playA: {
      style: 'meadow',
      stepsPerBar: 16,
      bpm: 118,
      key: -5,
      gain: 0.36,
      song: parseSong(
        [0, 1, 2, 3, 4, 2, 5, 4],
        [
          '7 8 9 . 7 . 4 .',
          '8 . 7 5 8 . . .',
          '9 . 8 7 6 . 4 .',
          '5 7 8 . 7 . 5 .',
          '4 . 6 8 10 . 8 .',
          '9 . 7 6 9 . 7 .',
          '5 . 7 9 8 . 7 5',
          '6 . 8 . 10 . 8 .',
        ]
      ),
    },

    playB: {
      style: 'tcg',
      stepsPerBar: 16,
      bpm: 130,
      key: -2,
      gain: 0.34,
      song: parseSong(
        [0, 4, 3, 4, 5, 2, 3, 4],
        [
          '7 . 7 4 5 7 . 9',
          '. 8 7 6 4 . . .',
          '5 . 5 3 4 5 . 7',
          '. 6 8 6 4 . 6 .',
          '7 . 9 10 9 . 7 5',
          '6 . 8 9 8 . 6 4',
          '5 7 8 7 5 . 3 5',
          '8 . 6 . 8 9 8 6',
        ],
        [
          '4 . 4 2 3 4 . 7',
          '. 6 4 4 2 . . .',
          '3 . 3 0 2 3 . 5',
          '. 4 6 4 2 . 4 .',
          '5 . 7 8 7 . 5 3',
          '4 . 6 7 6 . 4 2',
          '3 5 6 5 3 . 0 3',
          '6 . 4 . 6 7 6 4',
        ]
      ),
    },

    time: {
      style: 'dash',
      stepsPerBar: 16,
      bpm: 138,
      key: -5,
      gain: 0.36,
      song: parseSong(
        [5, 3, 4, 5, 1, 4, 2, 4],
        [
          '5 7 9 . 12 . 9 7',
          '10 . 9 7 8 . 5 .',
          '6 8 10 . 11 . 10 8',
          '9 . 7 5 9 . . .',
          '8 10 12 . 10 . 8 7',
          '8 . 6 4 8 . 6 .',
          '7 9 11 . 9 . 7 6',
          '8 . 8 9 10 . 11 .',
        ]
      ),
    },

    hurry: {
      style: 'dashHurry',
      stepsPerBar: 16,
      bpm: 154,
      key: -4,
      gain: 0.38,
      song: parseSong(
        [5, 3, 4, 5, 1, 4, 2, 4],
        [
          '5 7 9 . 12 . 9 7',
          '10 . 9 7 8 . 5 .',
          '6 8 10 . 11 . 10 8',
          '9 . 7 5 9 . . .',
          '8 10 12 . 10 . 8 7',
          '8 . 6 4 8 . 6 .',
          '7 9 11 . 9 . 7 6',
          '8 . 8 9 10 . 11 .',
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

        const attack = (opts && opts.attack) || 0.01;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        let lastNode = osc;
        if (opts && opts.lp) {
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(opts.lp, now);
          lp.Q.setValueAtTime(opts.lpQ || 0.8, now);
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


    playCelesta(freq, len, at, vol = 0.24) {
      this.tone(freq, len * 1.15, 'sine', vol, 0, null, { at, isBgm: true, attack: 0.004 });
      this.tone(freq * 2, len * 0.48, 'sine', vol * 0.34, 0, null, { at, isBgm: true, attack: 0.003 });
      this.tone(freq * 3, len * 0.22, 'sine', vol * 0.14, 0, null, { at, isBgm: true, attack: 0.002 });
    }

    playHarp(freq, len, at, vol = 0.13) {
      this.tone(freq, len, 'triangle', vol, 0, null, { at, isBgm: true, attack: 0.004, lp: 2400 });
      this.tone(freq * 2, len * 0.32, 'sine', vol * 0.26, 0, null, { at, isBgm: true, attack: 0.003 });
    }

    playFlute(freq, len, at, vol = 0.26) {
      this.tone(freq, len, 'sine', vol, 0, null, { at, isBgm: true, attack: 0.022 });
      this.tone(freq, len * 0.9, 'sawtooth', vol * 0.26, 0, null, { at, isBgm: true, attack: 0.026, lp: 1950 });
      this.tone(freq * 2, len * 0.65, 'sine', vol * 0.14, 0, null, { at, isBgm: true, attack: 0.028 });
    }

    playChip(freq, len, at, vol = 0.17) {
      this.tone(freq, len, 'square', vol, 0, null, { at, isBgm: true, attack: 0.004, lp: 2900 });
      this.tone(freq, len * 0.85, 'triangle', vol * 0.65, 0, null, { at, isBgm: true, attack: 0.004 });
    }

    playMarimba(freq, len, at, vol = 0.28) {
      this.tone(freq, Math.min(len, 0.24), 'sine', vol, 0, null, { at, isBgm: true, attack: 0.003 });
      this.tone(freq * 4, Math.min(len * 0.25, 0.07), 'sine', vol * 0.22, 0, null, { at, isBgm: true, attack: 0.002 });
      this.tone(freq * 2, Math.min(len * 0.45, 0.12), 'triangle', vol * 0.24, 0, null, { at, isBgm: true, attack: 0.003 });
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

      if (track.style === 'waltz') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 4) hold += 1;
            this.playCelesta(this.pitch(line[i], key, 0), eighth * (hold + 0.45), at, 0.25);
          }
        }
        if (s === 0) {
          const b = this.pitch(chord, key, -2);
          this.tone(b, eighth * 2.2, 'sine', 0.16, 0, null, { at, isBgm: true, attack: 0.01 });
          this.tone(b * 2, eighth * 1.4, 'triangle', 0.07, 0, null, { at, isBgm: true, attack: 0.008, lp: 1200 });
        } else if (s === 4 || s === 8) {
          this.playHarp(this.pitch(chord + 2, key, -1), eighth * 1.6, at, 0.1);
          this.playHarp(this.pitch(chord + 4, key, -1), eighth * 1.5, at + 0.032, 0.095);
        } else if (s === 6 || s === 10) {
          this.playHarp(this.pitch(chord + 7, key, -1), eighth * 1.2, at, 0.065);
        }
        return;
      }

      if (track.style === 'meadow') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 3) hold += 1;
            this.playFlute(this.pitch(line[i], key, 0), eighth * (hold + 0.22), at, 0.27);
          }
        }
        const arpOffsets = [0, 2, 4, 7, 4, 2, 4, 7];
        if (s % 2 === 0) {
          const deg = chord + arpOffsets[s / 2];
          this.playHarp(this.pitch(deg, key, -1), eighth * 0.92, at, 0.095);
        }
        if (s === 0 || s === 6 || s === 8 || s === 12) {
          const deg = s === 6 || s === 12 ? chord + 4 : chord;
          const bf = this.pitch(deg, key, -1) * 0.5;
          this.tone(bf, eighth * 0.85, 'triangle', 0.14, 0, null, { at, isBgm: true, attack: 0.005, lp: 900 });
        }
        if (s === 4 || s === 12) {
          this.tone(860, 0.035, 'triangle', 0.065, 0, 520, { at, isBgm: true, attack: 0.002 });
        }
        if (s % 4 === 2) {
          this.noise(0.028, { at, filter: 'highpass', freq: 7600, q: 0.8, volume: 0.03, isBgm: true });
        }
        return;
      }

      if (track.style === 'tcg') {
        if (s % 2 === 0) {
          const i = s / 2;
          if (line[i] != null) {
            let hold = 1;
            while (i + hold < line.length && line[i + hold] == null && hold < 3) hold += 1;
            this.playChip(this.pitch(line[i], key, 0), eighth * (hold + 0.18), at, 0.16);
          }
          if (track.song.harmony && track.song.harmony[bar][i] != null) {
            const hLine = track.song.harmony[bar];
            let hHold = 1;
            while (i + hHold < hLine.length && hLine[i + hHold] == null && hHold < 2) hHold += 1;
            this.tone(this.pitch(hLine[i], key, 0), eighth * (hHold + 0.12), 'square', 0.065, 0, null, {
              at,
              isBgm: true,
              attack: 0.004,
              lp: 2200,
            });
          }
        }
        const chipArp = [0, 2, 4, 7];
        if (s % 2 === 1) {
          const deg = chord + chipArp[Math.floor(s / 2) % 4];
          this.tone(this.pitch(deg, key, -1), eighth * 0.45, 'square', 0.045, 0, null, {
            at,
            isBgm: true,
            attack: 0.002,
            lp: 2600,
          });
        }
        if (s % 2 === 0) {
          const octJump = s % 4 === 2 ? 2 : 1;
          const bf = this.pitch(chord, key, -2) * octJump;
          this.tone(bf, eighth * 0.72, 'triangle', 0.16, 0, null, { at, isBgm: true, attack: 0.003 });
        }
        if (s === 0 || s === 10) {
          this.tone(180, 0.085, 'triangle', 0.18, 0, 52, { at, isBgm: true, attack: 0.003 });
        }
        if (s === 4 || s === 12) {
          this.noise(0.07, { at, filter: 'bandpass', freq: 2800, q: 1.1, volume: 0.065, isBgm: true });
        }
        if (s % 4 === 2) {
          this.noise(0.025, { at, filter: 'highpass', freq: 8200, q: 0.7, volume: 0.032, isBgm: true });
        }
        return;
      }

      const hurry = track.style === 'dashHurry';
      if (s % 2 === 0) {
        const i = s / 2;
        if (line[i] != null) {
          let hold = 1;
          while (i + hold < line.length && line[i + hold] == null && hold < 2) hold += 1;
          const f = this.pitch(line[i], key, 0);
          this.playMarimba(f, eighth * (hold + 0.15), at, 0.28);
          this.playCelesta(f, eighth * 0.65, at, hurry ? 0.13 : 0.09);
        }
      }
      const arpSeq = [0, 4, 2, 4];
      const deg = chord + arpSeq[s % 4];
      if (hurry || s % 2 === 0) {
        this.tone(this.pitch(deg, key, -1), eighth * 0.42, 'triangle', 0.085, 0, null, {
          at,
          isBgm: true,
          attack: 0.003,
        });
      }
      if (s === 0 || s === 4 || s === 8 || s === 12) {
        const bf = this.pitch(s === 12 ? chord + 4 : chord, key, -2);
        this.tone(bf, eighth * 0.75, 'triangle', 0.17, 0, null, { at, isBgm: true, attack: 0.003 });
        this.tone(165, 0.075, 'sine', 0.16, 0, 52, { at, isBgm: true, attack: 0.003 });
      }
      if (s % 2 === 1) {
        this.noise(0.026, { at, filter: 'highpass', freq: 7200, q: 0.8, volume: hurry ? 0.05 : 0.034, isBgm: true });
      }
      if (s === 4 || s === 12) {
        this.tone(980, 0.035, 'triangle', 0.075, 0, 640, { at, isBgm: true, attack: 0.002 });
      }
    }


    flip() {
      this.tone(370, 0.075, 'triangle', 0.14, 0, 580);
    }

    close() {
      this.tone(320, 0.06, 'sine', 0.08, 0, 210);
    }

    match(combo = 1, isNewDex = false) {
      this.duckMusic(combo >= 3 ? 0.35 : 0.45, 0.46);

      const semitones = Math.min(combo - 1, 7) * 2;
      const mul = Math.pow(2, semitones / 12);
      const base = 523.25 * mul;

      this.tone(240, 0.065, 'sine', 0.19, 0, 540, { attack: 0.004 });
      this.noise(0.045, { filter: 'highpass', freq: 3400, q: 0.8, volume: 0.085 });

      this.tone(base, 0.12, 'triangle', 0.18, 0.015);
      this.tone(base * 1.25, 0.14, 'triangle', 0.19, 0.075);
      this.tone(base * 1.5, 0.19, 'sine', 0.17, 0.135);

      if (combo >= 2) {
        this.tone(base * 2, 0.24, 'triangle', 0.16, 0.19);
        this.tone(base * 2.5, 0.22, 'sine', 0.11, 0.235);
      }

      if (combo >= 3 || isNewDex) {
        this.tone(base * 3, 0.26, 'sine', 0.11, 0.27);
      }
    }

    capturePop() {
      this.tone(600, 0.08, 'sine', 0.095, 0, 1220, { attack: 0.005 });
    }

    mismatch() {
      this.tone(250, 0.11, 'sine', 0.11, 0, 185);
      this.tone(185, 0.13, 'sine', 0.09, 0.09, 155);
    }

    sparkle() {
      this.duckMusic(0.58, 0.35);
      const notes = [659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, i) => this.tone(n, 0.12, 'sine', 0.12, i * 0.055));
    }

    tick() {
      this.tone(920, 0.045, 'sine', 0.09, 0);
    }

    tap() {
      this.tone(520, 0.045, 'triangle', 0.085, 0, 660);
    }

    win() {
      this.stopBgm();
      const seq = [
        [523.25, 0.12, 0.00],
        [659.25, 0.12, 0.10],
        [783.99, 0.12, 0.20],
        [1046.5, 0.26, 0.31],
        [783.99, 0.11, 0.50],
        [1046.5, 0.42, 0.61],
      ];
      seq.forEach(([f, d, t]) => {
        this.tone(f, d, 'triangle', 0.19, t);
        this.tone(f * 0.5, d, 'sine', 0.09, t);
      });
    }

    fail() {
      this.stopBgm();
      const seq = [
        [392.0, 0.16, 0.00],
        [349.23, 0.16, 0.16],
        [329.63, 0.18, 0.32],
        [261.63, 0.36, 0.50],
      ];
      seq.forEach(([f, d, t]) => this.tone(f, d, 'sine', 0.15, t));
    }
  }

  SoundEngine.TRACKS = TRACKS;
  window.SoundEngine = SoundEngine;
})();
