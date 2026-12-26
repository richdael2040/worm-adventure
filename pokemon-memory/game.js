(function () {
  const STORAGE_KEY = 'pokemon_memory_v1';
  const POKEMON_LIST = window.POKEMON_LIST;
  const POKEMON_TYPES = window.POKEMON_TYPES;
  const POKEMON_SEASONS = window.POKEMON_SEASONS || [{ id: 'all', short: '전체', label: '전체 시즌', desc: '' }];
  const DIFFICULTIES = window.DIFFICULTIES;
  const GAME_MODES = window.GAME_MODES;

  const $ = (id) => document.getElementById(id);

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const muted = !!parsed.muted;
        const validSeason = POKEMON_SEASONS.some((s) => s.id === parsed.season) ? parsed.season : 's1';
        return {
          muted,
          bgmMuted: typeof parsed.bgmMuted === 'boolean' ? parsed.bgmMuted : muted,
          season: validSeason,
          caught: Array.isArray(parsed.caught) ? parsed.caught : [],
          records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
        };
      }
    } catch (e) {}
    return { muted: false, bgmMuted: false, season: 's1', caught: [], records: {} };
  }

  function writeSave(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (e) {}
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function bindTap(el, handler) {
    if (!el) return;
    let sx = 0;
    let sy = 0;
    let tracking = false;
    let lastTouchAt = 0;

    el.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) {
        tracking = false;
        return;
      }
      tracking = true;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    }, { passive: true });

    el.addEventListener('touchcancel', () => {
      tracking = false;
    }, { passive: true });

    el.addEventListener('touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      if (Math.hypot(t.clientX - sx, t.clientY - sy) > 28) return;
      if (el.disabled) return;
      lastTouchAt = performance.now();
      if (e.cancelable) e.preventDefault();
      handler(e);
    }, { passive: false });

    el.addEventListener('click', (e) => {
      if (performance.now() - lastTouchAt < 550) return;
      if (el.disabled) return;
      handler(e);
    });
  }

  function syncViewportHeight() {
    const vv = window.visualViewport;
    const h = vv ? Math.min(window.innerHeight, vv.height) : window.innerHeight;
    if (h > 200) {
      document.documentElement.style.setProperty('--app-h', `${Math.floor(h)}px`);
    }
  }

  class PokemonMemoryGame {
    constructor() {
      this.save = loadSave();
      this.sound = new window.SoundEngine();
      this.sound.setMuted(this.save.muted);
      this.sound.setBgmMuted(this.save.bgmMuted);
      this.sound.bgmTheme = 'home';
      this.sound.bgmWanted = true;

      this.selectedMode = 'solo';
      this.selectedDiff = 'normal';
      this.selectedSeason = this.save.season || 's1';
      this.dexSeason = 's1';
      this.dexFilter = 'all';
      this.dexRenderList = [];
      this.dexRenderPos = 0;

      this.state = {
        phase: 'home', // 'home' | 'peek' | 'playing' | 'ended'
        mode: 'solo',
        diff: 'normal',
        cards: [],
        firstIdx: null,
        secondIdx: null,
        mismatchTimer: null,
        peekTimer: null,
        itemPeekTimer: null,
        isItemPeeking: false,
        moves: 0,
        matchedPairs: 0,
        totalPairs: 8,
        combo: 0,
        maxCombo: 0,
        score: 0,
        elapsedSec: 0,
        timeLeftSec: 0,
        hintsLeft: 2,
        peeksLeft: 1,
        turn: 1,
        p1Score: 0,
        p2Score: 0,
        newlyCaught: [],
        paused: false,
      };

      this.tickInterval = null;
      this.cardEls = [];
      this.audioUnlocked = false;

      syncViewportHeight();
      window.addEventListener('resize', syncViewportHeight);
      window.addEventListener('orientationchange', () => setTimeout(syncViewportHeight, 150));
      window.addEventListener('pageshow', syncViewportHeight);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', syncViewportHeight);
      }

      this.buildSeasonTabs();
      this.bindUI();
      this.syncSoundButtons();
      this.renderHome();
      this.preloadSprites();
    }

    getSeasonPool(seasonId = this.selectedSeason, minNeeded = 18) {
      if (!seasonId || seasonId === 'all') return POKEMON_LIST;
      const list = POKEMON_LIST.filter((p) => p.season === seasonId);
      return list.length >= minNeeded ? list : POKEMON_LIST;
    }

    getSeasonMeta(seasonId = this.selectedSeason) {
      return POKEMON_SEASONS.find((s) => s.id === seasonId) || POKEMON_SEASONS[0];
    }

    getSeasonStats(seasonId = this.selectedSeason) {
      const list = seasonId === 'all' ? POKEMON_LIST : POKEMON_LIST.filter((p) => p.season === seasonId);
      const caughtSet = new Set(this.save.caught);
      let caught = 0;
      for (const p of list) if (caughtSet.has(p.id)) caught += 1;
      const total = list.length;
      const pct = total ? Math.round((caught / total) * 100) : 0;
      return { caught, total, remain: Math.max(0, total - caught), pct, complete: total > 0 && caught >= total };
    }

    buildSeasonTabs() {
      const wrap = $('season-tabs');
      if (!wrap) return;
      wrap.innerHTML = '';
      POKEMON_SEASONS.forEach((sec) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'season-pill';
        btn.dataset.season = sec.id;
        btn.setAttribute('role', 'tab');
        bindTap(btn, () => {
          this.unlockAudioOnce();
          this.sound.tap();
          this.selectedSeason = sec.id;
          this.save.season = sec.id;
          writeSave(this.save);
          this.renderHome();
        });
        wrap.appendChild(btn);
      });
    }

    preloadSprites() {
      const pool = this.getSeasonPool(this.selectedSeason).slice(0, 16);
      pool.forEach((p) => {
        const img = new Image();
        img.src = `sprites/${p.id}.webp`;
      });
    }

    unlockAudioOnce() {
      this.audioUnlocked = true;
      this.sound.unlock();
      if (this.state.phase === 'home') {
        this.sound.setBgmTheme('home');
      } else if (this.state.phase === 'peek' || this.state.phase === 'playing') {
        this.sound.setBgmTheme(this.getPlayBgmTheme());
      }
    }

    getPlayBgmTheme() {
      const s = this.state;
      if (s.mode === 'time') {
        return s.timeLeftSec <= 15 ? 'hurry' : 'time';
      }
      if (
        s.mode === 'versus' ||
        s.diff === 'hard' ||
        s.diff === 'master' ||
        s.diff === 'champion' ||
        s.diff === 'legend'
      ) {
        return 'playB';
      }
      return 'playA';
    }

    clearFx() {
      const layer = $('fx-layer');
      if (layer) layer.innerHTML = '';
      const board = $('card-board');
      if (board) board.classList.remove('board-kick');
    }

    pulseEl(el, cls = 'hud-pop', ms = 340) {
      if (!el) return;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      setTimeout(() => el.classList.remove(cls), ms);
    }

    bindUI() {
      document.addEventListener('touchend', () => this.unlockAudioOnce(), { passive: true });
      document.addEventListener('pointerup', () => this.unlockAudioOnce(), { passive: true });
      document.addEventListener('click', () => this.unlockAudioOnce(), { passive: true });

      document.querySelectorAll('.mode-tab').forEach((btn) => {
        bindTap(btn, () => {
          this.unlockAudioOnce();
          this.sound.tap();
          this.selectedMode = btn.dataset.mode;
          this.renderHome();
        });
      });

      document.querySelectorAll('.diff-card').forEach((btn) => {
        bindTap(btn, () => {
          this.unlockAudioOnce();
          this.sound.tap();
          this.selectedDiff = btn.dataset.diff;
          this.renderHome();
        });
      });

      bindTap($('btn-start-game'), () => {
        this.unlockAudioOnce();
        this.sound.tap();
        this.startGame(this.selectedMode, this.selectedDiff);
      });

      const toggleBgm = () => {
        this.save.bgmMuted = !this.save.bgmMuted;
        this.sound.setBgmMuted(this.save.bgmMuted);
        if (!this.save.bgmMuted) {
          this.unlockAudioOnce();
        }
        writeSave(this.save);
        this.syncSoundButtons();
        if (!this.save.muted) this.sound.tap();
      };
      bindTap($('btn-home-bgm'), toggleBgm);
      bindTap($('btn-play-bgm'), toggleBgm);

      const toggleMute = () => {
        this.save.muted = !this.save.muted;
        this.sound.setMuted(this.save.muted);
        this.unlockAudioOnce();
        writeSave(this.save);
        this.syncSoundButtons();
        if (!this.save.muted) this.sound.tap();
      };
      bindTap($('btn-home-sound'), toggleMute);
      bindTap($('btn-play-sound'), toggleMute);

      bindTap($('btn-open-dex'), () => {
        this.unlockAudioOnce();
        this.sound.tap();
        this.openDex();
      });
      bindTap($('btn-close-dex'), () => {
        this.sound.tap();
        $('modal-dex').classList.add('hidden');
      });
      $('modal-dex').addEventListener('click', (e) => {
        if (e.target === $('modal-dex')) {
          $('modal-dex').classList.add('hidden');
        }
      });
      document.querySelectorAll('#dex-filter-tabs .dex-f-btn').forEach((btn) => {
        bindTap(btn, () => {
          this.sound.tap();
          this.dexFilter = btn.dataset.filter || 'all';
          this.renderDex();
        });
      });
      const dexGrid = $('dex-grid');
      if (dexGrid) {
        dexGrid.addEventListener('scroll', () => {
          if (this.dexRenderPos < this.dexRenderList.length) {
            if (dexGrid.scrollTop + dexGrid.clientHeight >= dexGrid.scrollHeight - 260) {
              this.appendDexBatch();
            }
          }
        }, { passive: true });
      }

      bindTap($('btn-back-home'), () => {
        this.sound.tap();
        this.goHome();
      });
      bindTap($('btn-restart'), () => {
        this.sound.tap();
        this.startGame(this.state.mode, this.state.diff);
      });
      bindTap($('btn-hint'), () => this.useHint());
      bindTap($('btn-peek'), () => this.useItemPeek());

      bindTap($('btn-result-next'), () => {
        this.sound.tap();
        const cfg = DIFFICULTIES[this.state.diff];
        $('modal-result').classList.add('hidden');
        const nextDiff = this.state.mode === 'versus' ? this.state.diff : (cfg.next || this.state.diff);
        this.startGame(this.state.mode, nextDiff);
      });
      bindTap($('btn-result-retry'), () => {
        this.sound.tap();
        $('modal-result').classList.add('hidden');
        this.startGame(this.state.mode, this.state.diff);
      });
      bindTap($('btn-result-home'), () => {
        this.sound.tap();
        $('modal-result').classList.add('hidden');
        this.goHome();
      });

      document.addEventListener('visibilitychange', () => {
        this.state.paused = document.hidden;
        if (document.hidden) {
          this.sound.sleep();
        } else {
          this.sound.wake();
        }
      });
      window.addEventListener('pagehide', () => this.sound.sleep());
      window.addEventListener('pageshow', () => {
        if (!document.hidden) this.sound.wake();
      });
    }

    syncSoundButtons() {
      const sfxOff = this.save.muted;
      const bgmOff = this.save.bgmMuted;

      const sfxIcon = sfxOff ? '🔇' : '🔊';
      [$('btn-home-sound'), $('btn-play-sound')].forEach((btn) => {
        if (!btn) return;
        btn.textContent = sfxIcon;
        btn.classList.toggle('is-off', sfxOff);
        btn.setAttribute('aria-pressed', sfxOff ? 'false' : 'true');
      });

      [$('btn-home-bgm'), $('btn-play-bgm')].forEach((btn) => {
        if (!btn) return;
        btn.classList.toggle('is-off', bgmOff);
        btn.setAttribute('aria-pressed', bgmOff ? 'false' : 'true');
      });
    }

    renderHome() {
      $('home-dex-count').textContent = String(this.save.caught.length);
      const totalEl = $('home-dex-total');
      if (totalEl) totalEl.textContent = String(POKEMON_LIST.length);

      document.querySelectorAll('.mode-tab').forEach((btn) => {
        const active = btn.dataset.mode === this.selectedMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      document.querySelectorAll('#season-tabs .season-pill').forEach((btn) => {
        const secId = btn.dataset.season;
        const sec = this.getSeasonMeta(secId);
        const st = this.getSeasonStats(secId);
        const active = secId === this.selectedSeason;
        btn.classList.toggle('active', active);
        btn.classList.toggle('is-complete', st.complete);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
        const crown = st.complete ? '👑 ' : '';
        btn.innerHTML = `<span>${crown}${sec.short}</span><span class="s-cnt">${st.caught}/${st.total}</span>`;
      });

      const curMeta = this.getSeasonMeta(this.selectedSeason);
      const curSt = this.getSeasonStats(this.selectedSeason);
      const fillEl = $('sp-fill');
      const lblEl = $('sp-label');
      if (fillEl) fillEl.style.width = `${curSt.pct}%`;
      if (lblEl) {
        lblEl.classList.toggle('is-complete', curSt.complete);
        lblEl.textContent = curSt.complete
          ? `👑 ${curMeta.label} 완성! (${curSt.total}/${curSt.total})`
          : `${curMeta.label} ${curSt.caught}/${curSt.total} (${curSt.remain}마리 남음)`;
      }

      $('mode-desc').textContent = GAME_MODES[this.selectedMode].desc;

      Object.keys(DIFFICULTIES).forEach((diffId) => {
        const card = document.querySelector(`.diff-card[data-diff="${diffId}"]`);
        if (card) card.classList.toggle('active', diffId === this.selectedDiff);

        const recKey = `${this.selectedMode}_${diffId}`;
        const rec = this.save.records[recKey];
        const starsEl = $(`stars-${diffId}`);
        const bestEl = $(`best-${diffId}`);

        if (this.selectedMode === 'versus') {
          starsEl.textContent = '1P vs 2P';
          bestEl.textContent = rec ? `총 ${rec.plays || 0}판 대전` : '함께 대결!';
        } else if (rec) {
          const st = rec.stars || 0;
          starsEl.textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
          bestEl.textContent =
            this.selectedMode === 'time'
              ? `최고 ${rec.bestScore.toLocaleString()}점 · 남은 ${rec.bestLeft || 0}초`
              : `최소 ${rec.bestMoves}회 · ${formatTime(rec.bestTime)}`;
        } else {
          starsEl.textContent = '☆☆☆';
          bestEl.textContent = '기록 없음';
        }
      });
    }

    goHome() {
      this.clearAllTimers();
      this.clearFx();
      this.state.phase = 'home';
      $('modal-result').classList.add('hidden');
      $('screen-play').classList.add('hidden');
      $('screen-home').classList.remove('hidden');
      this.renderHome();
      this.sound.setBgmTheme('home');
    }

    clearAllTimers() {
      if (this.state.mismatchTimer) {
        clearTimeout(this.state.mismatchTimer);
        this.state.mismatchTimer = null;
      }
      if (this.state.peekTimer) {
        clearTimeout(this.state.peekTimer);
        this.state.peekTimer = null;
      }
      if (this.state.itemPeekTimer) {
        clearTimeout(this.state.itemPeekTimer);
        this.state.itemPeekTimer = null;
      }
      if (this.tickInterval) {
        clearInterval(this.tickInterval);
        this.tickInterval = null;
      }
    }

    pickPokemon(pairCount) {
      const pool = this.getSeasonPool(this.selectedSeason, pairCount);
      const caughtSet = new Set(this.save.caught);
      const uncaught = shuffle(pool.filter((p) => !caughtSet.has(p.id)));
      const caught = shuffle(pool.filter((p) => caughtSet.has(p.id)));
      const picked = uncaught.slice(0, pairCount);
      if (picked.length < pairCount) {
        picked.push(...caught.slice(0, pairCount - picked.length));
      }
      return shuffle(picked);
    }

    startGame(mode, diffId) {
      this.clearAllTimers();
      this.clearFx();
      const cfg = DIFFICULTIES[diffId] || DIFFICULTIES.normal;
      const beforeSeasonStats = this.getSeasonStats(this.selectedSeason);

      const chosen = this.pickPokemon(cfg.pairs);
      const deck = shuffle([...chosen, ...chosen]).map((poke, idx) => ({
        idx,
        id: poke.id,
        name: poke.name,
        type: poke.type,
        flipped: true,
        matched: false,
        owner: 0,
      }));

      this.state = {
        phase: 'peek',
        mode,
        diff: cfg.id,
        season: this.selectedSeason,
        seasonWasComplete: beforeSeasonStats.complete,
        cards: deck,
        firstIdx: null,
        secondIdx: null,
        mismatchTimer: null,
        peekTimer: null,
        itemPeekTimer: null,
        isItemPeeking: false,
        moves: 0,
        matchedPairs: 0,
        totalPairs: cfg.pairs,
        combo: 0,
        maxCombo: 0,
        score: 0,
        elapsedSec: 0,
        timeLeftSec: cfg.timeLimit,
        hintsLeft: cfg.hints,
        peeksLeft: cfg.peeks,
        turn: 1,
        p1Score: 0,
        p2Score: 0,
        newlyCaught: [],
        paused: false,
      };

      $('modal-result').classList.add('hidden');
      $('screen-home').classList.add('hidden');
      $('screen-play').classList.remove('hidden');

      this.buildBoard(cfg);
      this.updateHUD();
      this.sound.setBgmTheme(this.getPlayBgmTheme());
      this.startPreGamePeek(cfg.peekMs);
    }

    buildBoard(cfg) {
      const board = $('card-board');
      board.dataset.diff = cfg.id;
      board.style.setProperty('--cols', String(cfg.cols));
      board.style.setProperty('--rows', String(cfg.rows));
      board.innerHTML = '';
      this.cardEls = [];

      const frag = document.createDocumentFragment();
      this.state.cards.forEach((card, idx) => {
        const t = POKEMON_TYPES[card.type] || POKEMON_TYPES.normal;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'card is-flipped';
        btn.dataset.idx = String(idx);
        btn.setAttribute('aria-label', `포켓몬 카드 ${idx + 1}`);
        btn.style.setProperty('--type-color', t.color);
        btn.style.setProperty('--type-soft', t.soft);
        btn.style.setProperty('--type-border', t.border);

        btn.innerHTML = `
          <div class="card-inner">
            <div class="card-face card-back">
              <div class="card-back-ball"></div>
            </div>
            <div class="card-face card-front">
              <span class="card-type-dot" aria-hidden="true"></span>
              <span class="card-caught-badge" aria-hidden="true"></span>
              <div class="card-art">
                <img class="poke-img" src="sprites/${card.id}.webp" alt="${card.name}" draggable="false" />
              </div>
              <div class="poke-name">${card.name}</div>
            </div>
          </div>
        `;

        let pointerHandled = false;
        btn.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          pointerHandled = true;
          this.unlockAudioOnce();
          this.handleCardTap(idx);
        });
        btn.addEventListener('click', () => {
          if (pointerHandled) {
            pointerHandled = false;
            return;
          }
          this.handleCardTap(idx);
        });

        this.cardEls.push(btn);
        frag.appendChild(btn);
      });
      board.appendChild(frag);
    }

    startPreGamePeek(peekMs) {
      const track = $('peek-bar-track');
      const fill = $('peek-bar-fill');
      track.classList.remove('hidden');
      fill.style.transition = 'none';
      fill.style.transform = 'scaleX(1)';
      this.setStatus('👀 포켓몬 위치를 기억해요! (탭하면 바로 시작)', true);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fill.style.transition = `transform ${peekMs}ms linear`;
          fill.style.transform = 'scaleX(0)';
        });
      });

      this.state.peekTimer = setTimeout(() => {
        this.finishPreGamePeek();
      }, peekMs);
    }

    finishPreGamePeek() {
      if (this.state.phase !== 'peek') return;
      if (this.state.peekTimer) {
        clearTimeout(this.state.peekTimer);
        this.state.peekTimer = null;
      }
      $('peek-bar-track').classList.add('hidden');
      this.state.phase = 'playing';

      this.state.cards.forEach((c, i) => {
        c.flipped = false;
        this.cardEls[i].classList.remove('is-flipped');
      });
      this.sound.close();

      if (this.state.mode === 'versus') {
        this.setStatus('🔴 1P부터 시작! 같은 포켓몬을 찾아보세요!');
      } else if (this.state.mode === 'time') {
        this.setStatus('⏱ 짝을 맞출 때마다 +3초 보너스!');
      } else {
        this.setStatus('같은 포켓몬 카드를 찾아보세요!');
      }
      this.updateHUD();
      this.startClock();
    }

    startClock() {
      if (this.tickInterval) clearInterval(this.tickInterval);
      this.tickInterval = setInterval(() => {
        if (this.state.phase !== 'playing' || this.state.paused) return;
        this.state.elapsedSec += 1;

        if (this.state.mode === 'time') {
          this.state.timeLeftSec = Math.max(0, this.state.timeLeftSec - 1);
          if (this.state.timeLeftSec <= 15 && this.state.timeLeftSec > 0 && this.sound.bgmTheme !== 'hurry') {
            this.sound.setBgmTheme('hurry');
          }
          if (this.state.timeLeftSec <= 10 && this.state.timeLeftSec > 0) {
            this.sound.tick();
          }
          this.updateHUD();
          if (this.state.timeLeftSec <= 0) {
            this.finishGame(false);
          }
        } else {
          this.updateHUD();
        }
      }, 1000);
    }

    setStatus(msg, hideCombo = false) {
      $('status-text').textContent = msg;
      if (hideCombo) {
        $('combo-chip').classList.add('hidden');
      }
    }

    updateHUD() {
      const s = this.state;
      const isVs = s.mode === 'versus';

      $('hud-solo-stats').classList.toggle('hidden', isVs);
      $('hud-versus-stats').classList.toggle('hidden', !isVs);
      $('footer-solo').classList.toggle('hidden', isVs);
      $('footer-versus').classList.toggle('hidden', !isVs);

      if (isVs) {
        $('vs-score-1').textContent = String(s.p1Score);
        $('vs-score-2').textContent = String(s.p2Score);
        $('vs-p1').classList.toggle('active', s.turn === 1);
        $('vs-p2').classList.toggle('active', s.turn === 2);

        const banner = $('vs-turn-banner');
        banner.classList.toggle('turn-p1', s.turn === 1);
        banner.classList.toggle('turn-p2', s.turn === 2);
        banner.textContent =
          s.turn === 1
            ? '🔴 1P 차례 · 짝을 맞추면 한 번 더!'
            : '🔵 2P 차례 · 짝을 맞추면 한 번 더!';
        $('vs-remain').textContent = `남은 짝 ${s.totalPairs - s.matchedPairs}`;
      } else {
        const pillTime = $('pill-time');
        if (s.mode === 'time') {
          $('hud-time').textContent = formatTime(s.timeLeftSec);
          pillTime.classList.toggle('time-warn', s.timeLeftSec <= 15 && s.timeLeftSec > 8);
          pillTime.classList.toggle('time-danger', s.timeLeftSec <= 8);
        } else {
          $('hud-time').textContent = formatTime(s.elapsedSec);
          pillTime.classList.remove('time-warn', 'time-danger');
        }
        $('hud-moves').textContent = String(s.moves);
        $('hud-pairs').textContent = `${s.matchedPairs}/${s.totalPairs}`;
        $('hud-score').textContent = s.score.toLocaleString();

        $('hint-count').textContent = String(s.hintsLeft);
        $('peek-count').textContent = String(s.peeksLeft);

        const canUseTools = s.phase === 'playing' && !s.isItemPeeking;
        $('btn-hint').disabled = !canUseTools || s.hintsLeft <= 0;
        $('btn-peek').disabled = !canUseTools || s.peeksLeft <= 0;
      }

      const comboChip = $('combo-chip');
      if (s.combo >= 2 && s.phase === 'playing') {
        comboChip.textContent = `🔥 ${s.combo}콤보`;
        comboChip.classList.remove('hidden');
      } else {
        comboChip.classList.add('hidden');
      }
    }

    flushMismatchImmediately() {
      if (!this.state.mismatchTimer) return;
      clearTimeout(this.state.mismatchTimer);
      this.state.mismatchTimer = null;

      const i1 = this.state.firstIdx;
      const i2 = this.state.secondIdx;
      [i1, i2].forEach((i) => {
        if (i === null) return;
        const c = this.state.cards[i];
        if (!c.matched) {
          c.flipped = false;
          this.cardEls[i].classList.remove('is-flipped', 'is-mismatch');
        }
      });
      this.state.firstIdx = null;
      this.state.secondIdx = null;
    }

    handleCardTap(idx) {
      const s = this.state;

      if (s.phase === 'peek') {
        this.finishPreGamePeek();
        return;
      }

      if (s.phase !== 'playing' || s.isItemPeeking) return;

      if (s.mismatchTimer) {
        if (idx === s.firstIdx || idx === s.secondIdx) return;
        this.flushMismatchImmediately();
      }

      const card = s.cards[idx];
      if (!card || card.matched || card.flipped) return;

      this.cardEls[idx].classList.remove('is-hint');

      card.flipped = true;
      this.cardEls[idx].classList.add('is-flipped');
      this.sound.flip();

      if (s.firstIdx === null) {
        s.firstIdx = idx;
        return;
      }

      s.secondIdx = idx;
      s.moves += 1;

      const first = s.cards[s.firstIdx];
      const second = card;

      if (first.id === second.id) {
        this.onMatch(s.firstIdx, s.secondIdx);
      } else {
        this.onMismatch(s.firstIdx, s.secondIdx);
      }
    }

    onMatch(i1, i2) {
      const s = this.state;
      const c1 = s.cards[i1];
      const c2 = s.cards[i2];
      c1.matched = true;
      c2.matched = true;
      s.firstIdx = null;
      s.secondIdx = null;

      s.matchedPairs += 1;
      s.combo += 1;
      if (s.combo > s.maxCombo) s.maxCombo = s.combo;

      const gained = 100 + (s.combo - 1) * 50;
      s.score += gained;

      const ownerClass = s.mode === 'versus' ? (s.turn === 1 ? 'owner-p1' : 'owner-p2') : '';
      if (s.mode === 'versus') {
        c1.owner = s.turn;
        c2.owner = s.turn;
        if (s.turn === 1) s.p1Score += 1;
        else s.p2Score += 1;
      }

      let isNewDex = false;
      if (!this.save.caught.includes(c1.id)) {
        this.save.caught.push(c1.id);
        s.newlyCaught.push(c1);
        isNewDex = true;
        writeSave(this.save);
      }

      const matchedCombo = s.combo;
      const matchedTurn = s.turn;
      [i1, i2].forEach((i) => {
        const el = this.cardEls[i];
        el.classList.remove('is-hint', 'is-mismatch');
        el.classList.add('is-matched');
        if (ownerClass) el.classList.add(ownerClass);
      });

      setTimeout(() => {
        if (this.state !== s) return;
        [i1, i2].forEach((i) => this.cardEls[i].classList.add('just-matched'));
        this.spawnMatchImpact(i1, i2, c1, gained, isNewDex, ownerClass, matchedCombo, matchedTurn);
        this.sound.match(matchedCombo, isNewDex);
      }, 220);

      setTimeout(() => {
        if (this.state !== s) return;
        [i1, i2].forEach((i) => {
          const el = this.cardEls[i];
          el.classList.remove('just-matched');
          el.classList.add('is-vanishing');
        });
      }, 620);

      setTimeout(() => {
        if (this.state !== s) return;
        [i1, i2].forEach((i) => {
          const el = this.cardEls[i];
          el.classList.remove('is-vanishing');
          el.classList.add('is-vanished');
          el.setAttribute('aria-hidden', 'true');
          el.tabIndex = -1;
        });
      }, 900);

      if (s.mode === 'time') {
        s.timeLeftSec += 3;
        if (s.timeLeftSec > 15 && this.sound.bgmTheme === 'hurry') {
          this.sound.setBgmTheme('time');
        }
        const pt = $('pill-time');
        pt.classList.add('time-bonus');
        setTimeout(() => pt.classList.remove('time-bonus'), 450);
        this.setStatus(`✨ ${c1.name} 포획! +3초 보너스! (+${gained}점)`);
      } else if (s.mode === 'versus') {
        const who = s.turn === 1 ? '🔴 1P' : '🔵 2P';
        this.setStatus(`✨ ${who} ${c1.name} 포획! 한 번 더 기회!`);
      } else if (s.combo >= 3) {
        this.setStatus(`🔥 ${c1.name} 포획! 대단해요 ${s.combo}연속 콤보! (+${gained}점)`);
      } else {
        this.setStatus(`✨ ${c1.name} 포획 성공! (+${gained}점)`);
      }

      this.updateHUD();

      if (s.mode === 'versus') {
        this.pulseEl($(s.turn === 1 ? 'vs-p1' : 'vs-p2'));
      } else {
        this.pulseEl(document.querySelector('.score-pill'));
        this.pulseEl($('hud-pairs').parentElement);
      }

      if (s.matchedPairs >= s.totalPairs) {
        s.phase = 'ended';
        this.clearAllTimers();
        setTimeout(() => {
          if (this.state !== s) return;
          this.finishGame(true);
        }, 980);
      }
    }

    spawnMatchImpact(i1, i2, poke, gained, isNewDex, ownerClass, combo, turn) {
      const layer = $('fx-layer');
      const el1 = this.cardEls[i1];
      const el2 = this.cardEls[i2];
      if (!layer || !el1 || !el2) return;

      const s = this.state;
      const r1 = el1.getBoundingClientRect();
      const r2 = el2.getBoundingClientRect();
      if (r1.width <= 0 || r2.width <= 0) return;

      const x1 = r1.left + r1.width * 0.5;
      const y1 = r1.top + r1.height * 0.5;
      const x2 = r2.left + r2.width * 0.5;
      const y2 = r2.top + r2.height * 0.5;

      const typeInfo = POKEMON_TYPES[poke.type] || POKEMON_TYPES.normal;
      const fxColor =
        s.mode === 'versus'
          ? turn === 1
            ? '#ff5252'
            : '#40c4ff'
          : typeInfo.color;
      const palette = ['#ffe44d', fxColor, '#ffffff', typeInfo.border || '#ffd43b'];
      const frag = document.createDocumentFragment();
      const cleanup = [];

      const register = (node, ms) => {
        frag.appendChild(node);
        cleanup.push([node, ms]);
      };

      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      if (dist > 8) {
        const beam = document.createElement('span');
        beam.className = 'fx-beam';
        beam.style.left = `${x1}px`;
        beam.style.top = `${y1}px`;
        beam.style.width = `${dist}px`;
        beam.style.setProperty('--fx-angle', `${Math.atan2(dy, dx)}rad`);
        beam.style.setProperty('--fx-color', fxColor);
        register(beam, 460);
      }

      const cardSpan = Math.min(r1.width, r1.height);
      const sparkCount = Math.min(16, 10 + combo * 2);
      const shapes = ['fx-star', 'fx-star', 'fx-gem', 'fx-dot'];

      [
        [x1, y1],
        [x2, y2],
      ].forEach(([cx, cy]) => {
        const outerRing = document.createElement('span');
        outerRing.className = 'fx-ring';
        outerRing.style.left = `${cx}px`;
        outerRing.style.top = `${cy}px`;
        outerRing.style.setProperty('--fx-size', `${Math.round(cardSpan * 0.96)}px`);
        outerRing.style.setProperty('--fx-color', fxColor);
        register(outerRing, 520);

        const innerRing = document.createElement('span');
        innerRing.className = 'fx-ring fx-ring-inner';
        innerRing.style.left = `${cx}px`;
        innerRing.style.top = `${cy}px`;
        innerRing.style.setProperty('--fx-size', `${Math.round(cardSpan * 0.64)}px`);
        register(innerRing, 460);

        for (let k = 0; k < sparkCount; k++) {
          const sp = document.createElement('span');
          const shape = shapes[k % shapes.length];
          sp.className = `fx-spark ${shape}`;
          const angle = (Math.PI * 2 * k) / sparkCount + (Math.random() - 0.5) * 0.34;
          const radius = cardSpan * (0.9 + Math.random() * 0.72);
          const endX = Math.cos(angle) * radius;
          const endY = Math.sin(angle) * radius;
          const rot = Math.round((Math.random() - 0.5) * 260);
          const size = shape === 'fx-star' ? 18 + Math.random() * 9 : 11 + Math.random() * 6;
          const dur = 0.5 + Math.random() * 0.2;

          sp.style.left = `${cx}px`;
          sp.style.top = `${cy}px`;
          sp.style.setProperty('--mx', `${(endX * 0.54).toFixed(1)}px`);
          sp.style.setProperty('--my', `${(endY * 0.54).toFixed(1)}px`);
          sp.style.setProperty('--dx', `${endX.toFixed(1)}px`);
          sp.style.setProperty('--dy', `${endY.toFixed(1)}px`);
          sp.style.setProperty('--mrot', `${Math.round(rot * 0.45)}deg`);
          sp.style.setProperty('--rot', `${rot}deg`);
          sp.style.setProperty('--sp-size', `${size.toFixed(1)}px`);
          sp.style.setProperty('--sp-color', palette[k % palette.length]);
          sp.style.setProperty('--sp-dur', `${dur.toFixed(2)}s`);
          register(sp, Math.round(dur * 1000) + 60);
        }
      });

      const vw = window.innerWidth || 402;
      const vh = window.innerHeight || 874;
      const midX = Math.max(92, Math.min(vw - 92, (x1 + x2) * 0.5));
      const midY = Math.max(88, Math.min(vh - 96, Math.min(y1, y2) - 4));

      const callout = document.createElement('div');
      callout.className = 'fx-callout';
      callout.style.left = `${midX}px`;
      callout.style.top = `${midY}px`;
      callout.style.setProperty('--fx-color', fxColor);

      if (s.mode === 'versus') {
        callout.classList.add(turn === 1 ? 'is-p1' : 'is-p2');
        callout.textContent = `${turn === 1 ? '🔴 1P' : '🔵 2P'} ${poke.name} GET!`;
      } else if (combo >= 2) {
        callout.classList.add('is-combo');
        const bonus = s.mode === 'time' ? ' · +3초' : '';
        callout.textContent = `🔥 ${combo}콤보! +${gained}${bonus}`;
      } else if (isNewDex) {
        callout.textContent = `📖 NEW! ${poke.name} +${gained}`;
      } else {
        const bonus = s.mode === 'time' ? ' · +3초' : '';
        callout.textContent = `✨ ${poke.name}! +${gained}${bonus}`;
      }
      register(callout, 880);

      if (combo >= 2) {
        const flash = document.createElement('div');
        flash.className = 'fx-combo-flash';
        register(flash, 520);
      }
      if (combo >= 3) {
        this.pulseEl($('card-board'), 'board-kick', 240);
      }

      layer.appendChild(frag);
      cleanup.forEach(([node, ms]) => {
        setTimeout(() => {
          if (node.parentNode) node.remove();
        }, ms);
      });

      setTimeout(() => {
        if (this.state !== s) return;
        const capFrag = document.createDocumentFragment();
        const capCleanup = [];
        [
          [x1, y1],
          [x2, y2],
        ].forEach(([cx, cy]) => {
          const ball = document.createElement('span');
          ball.className = `fx-catch-ball${ownerClass ? ' ' + ownerClass : ''}`;
          ball.style.left = `${cx}px`;
          ball.style.top = `${cy}px`;
          capFrag.appendChild(ball);
          capCleanup.push([ball, 480]);

          [-36, 0, 36].forEach((spread, idx) => {
            const st = document.createElement('span');
            st.className = 'fx-spark fx-star';
            const endY = idx === 1 ? -48 : -36;
            st.style.left = `${cx}px`;
            st.style.top = `${cy}px`;
            st.style.setProperty('--mx', `${(spread * 0.55).toFixed(1)}px`);
            st.style.setProperty('--my', `${(endY * 0.55).toFixed(1)}px`);
            st.style.setProperty('--dx', `${spread}px`);
            st.style.setProperty('--dy', `${endY}px`);
            st.style.setProperty('--mrot', `${spread * 2}deg`);
            st.style.setProperty('--rot', `${spread * 4}deg`);
            st.style.setProperty('--sp-size', '18px');
            st.style.setProperty('--sp-color', '#ffe44d');
            st.style.setProperty('--sp-dur', '0.46s');
            capFrag.appendChild(st);
            capCleanup.push([st, 500]);
          });
        });
        layer.appendChild(capFrag);
        this.sound.capturePop();
        capCleanup.forEach(([node, ms]) => {
          setTimeout(() => {
            if (node.parentNode) node.remove();
          }, ms);
        });
      }, 400);
    }

    onMismatch(i1, i2) {
      const s = this.state;
      s.combo = 0;

      if (s.mode === 'versus') {
        s.turn = s.turn === 1 ? 2 : 1;
        this.setStatus(s.turn === 1 ? '아쉬워요! 🔴 1P 차례로 넘어갑니다' : '아쉬워요! 🔵 2P 차례로 넘어갑니다');
      } else {
        this.setStatus('어라, 다른 포켓몬이에요! 위치를 잘 기억해 보세요');
      }

      this.cardEls[i1].classList.add('is-mismatch');
      this.cardEls[i2].classList.add('is-mismatch');
      this.sound.mismatch();
      this.updateHUD();

      s.mismatchTimer = setTimeout(() => {
        s.mismatchTimer = null;
        [i1, i2].forEach((i) => {
          const c = s.cards[i];
          if (!c.matched) {
            c.flipped = false;
            this.cardEls[i].classList.remove('is-flipped', 'is-mismatch');
          }
        });
        s.firstIdx = null;
        s.secondIdx = null;
        this.sound.close();
      }, 760);
    }

    useHint() {
      const s = this.state;
      if (s.phase !== 'playing' || s.mode === 'versus' || s.hintsLeft <= 0 || s.isItemPeeking) return;

      if (s.mismatchTimer) this.flushMismatchImmediately();

      let targets = [];
      if (s.firstIdx !== null) {
        const firstCard = s.cards[s.firstIdx];
        const mate = s.cards.find((c) => !c.matched && c.idx !== firstCard.idx && c.id === firstCard.id);
        if (mate) targets = [mate.idx];
      } else {
        const unmatched = s.cards.filter((c) => !c.matched && !c.flipped);
        if (unmatched.length >= 2) {
          const pick = unmatched[Math.floor(Math.random() * unmatched.length)];
          const mate = unmatched.find((c) => c.id === pick.id && c.idx !== pick.idx);
          if (mate) targets = [pick.idx, mate.idx];
        }
      }

      if (!targets.length) return;

      s.hintsLeft -= 1;
      this.sound.sparkle();
      this.cardEls.forEach((el) => el.classList.remove('is-hint'));
      targets.forEach((i) => {
        const el = this.cardEls[i];
        void el.offsetWidth;
        el.classList.add('is-hint');
      });
      this.setStatus(
        targets.length === 1
          ? '💡 반짝이는 카드가 지금 뒤집은 포켓몬의 짝이에요!'
          : '💡 반짝이는 두 카드가 같은 포켓몬이에요!'
      );
      this.updateHUD();
    }

    useItemPeek() {
      const s = this.state;
      if (s.phase !== 'playing' || s.mode === 'versus' || s.peeksLeft <= 0 || s.isItemPeeking) return;

      if (s.mismatchTimer) this.flushMismatchImmediately();

      s.peeksLeft -= 1;
      s.isItemPeeking = true;
      this.sound.sparkle();

      const revealed = [];
      s.cards.forEach((c, i) => {
        if (!c.matched && !c.flipped) {
          revealed.push(i);
          this.cardEls[i].classList.add('is-flipped');
        }
      });

      this.setStatus('👀 잠깐 보기! 포켓몬 위치를 눈에 담아 보세요!');
      this.updateHUD();

      s.itemPeekTimer = setTimeout(() => {
        s.itemPeekTimer = null;
        revealed.forEach((i) => {
          if (!s.cards[i].matched && !s.cards[i].flipped) {
            this.cardEls[i].classList.remove('is-flipped');
          }
        });
        s.isItemPeeking = false;
        this.sound.close();
        this.setStatus('다시 짝을 찾아보세요!');
        this.updateHUD();
      }, 1600);
    }

    finishGame(won) {
      const s = this.state;
      s.phase = 'ended';
      this.clearAllTimers();

      const cfg = DIFFICULTIES[s.diff];
      const recKey = `${s.mode}_${s.diff}`;
      const prev = this.save.records[recKey];

      let stars = 0;
      let isNewBest = false;

      if (s.mode === 'versus') {
        this.save.records[recKey] = { plays: ((prev && prev.plays) || 0) + 1 };
        writeSave(this.save);
        this.sound.win();
      } else if (won) {
        if (s.moves <= cfg.star3Moves) stars = 3;
        else if (s.moves <= cfg.star2Moves) stars = 2;
        else stars = 1;

        if (s.mode === 'time') {
          s.score += s.timeLeftSec * 25;
        } else {
          const effBonus = Math.max(0, (cfg.star2Moves + 4 - s.moves) * 35);
          s.score += effBonus;
        }

        if (!prev) {
          isNewBest = true;
          this.save.records[recKey] = {
            stars,
            bestMoves: s.moves,
            bestTime: s.elapsedSec,
            bestScore: s.score,
            bestLeft: s.timeLeftSec,
          };
        } else {
          const betterMoves = s.moves < prev.bestMoves;
          const betterTime = s.elapsedSec < prev.bestTime;
          const betterScore = s.score > prev.bestScore;
          if (betterScore || (s.mode === 'solo' && betterMoves)) isNewBest = true;
          this.save.records[recKey] = {
            stars: Math.max(prev.stars || 0, stars),
            bestMoves: Math.min(prev.bestMoves, s.moves),
            bestTime: Math.min(prev.bestTime, s.elapsedSec),
            bestScore: Math.max(prev.bestScore, s.score),
            bestLeft: Math.max(prev.bestLeft || 0, s.timeLeftSec),
          };
        }
        writeSave(this.save);
        this.sound.win();
      } else {
        this.sound.fail();
      }

      this.showResultModal(won, stars, isNewBest);
    }

    showResultModal(won, stars, isNewBest) {
      const s = this.state;
      const cfg = DIFFICULTIES[s.diff];
      const starEls = Array.from(document.querySelectorAll('#result-stars .r-star'));
      starEls.forEach((el) => el.classList.remove('lit'));

      if (s.mode === 'versus') {
        $('result-stars').classList.add('hidden');
        $('result-score-row').classList.add('hidden');
        $('result-new-best').classList.add('hidden');

        let title = '무승부!';
        if (s.p1Score > s.p2Score) title = '🔴 1P 승리!';
        else if (s.p2Score > s.p1Score) title = '🔵 2P 승리!';

        $('result-badge').textContent = '2P VERSUS';
        $('result-title').textContent = title;
        $('r-lbl-1').textContent = '🔴 1P 점수';
        $('r-val-1').textContent = `${s.p1Score}쌍`;
        $('r-lbl-2').textContent = '🔵 2P 점수';
        $('r-val-2').textContent = `${s.p2Score}쌍`;
        $('r-lbl-3').textContent = '총 시간';
        $('r-val-3').textContent = formatTime(s.elapsedSec);
        const nextBtn = $('btn-result-next');
        nextBtn.textContent = '한 판 더 대결! ▶';
        nextBtn.classList.remove('hidden');
        this.spawnConfetti();
      } else {
        $('result-stars').classList.remove('hidden');
        $('result-score-row').classList.remove('hidden');
        $('result-new-best').classList.toggle('hidden', !isNewBest);

        if (won) {
          $('result-badge').textContent = `${cfg.label} CLEAR!`;
          $('result-title').textContent =
            stars === 3 ? '포켓몬 마스터 실력!' : '포켓몬 모두 포획!';
          starEls.forEach((el, i) => {
            if (i < stars) {
              setTimeout(() => el.classList.add('lit'), 180 + i * 190);
            }
          });
          this.spawnConfetti();
        } else {
          $('result-badge').textContent = 'TIME OVER';
          $('result-title').textContent = '아쉬워요, 시간이 끝났어요!';
        }

        $('r-lbl-1').textContent = s.mode === 'time' ? '남은 시간' : '걸린 시간';
        $('r-val-1').textContent =
          s.mode === 'time' ? `${s.timeLeftSec}초` : formatTime(s.elapsedSec);
        $('r-lbl-2').textContent = '시도 횟수';
        $('r-val-2').textContent = `${s.moves}회`;
        $('r-lbl-3').textContent = '최고 콤보';
        $('r-val-3').textContent = `${s.maxCombo}콤보`;
        $('r-score').textContent = `${s.score.toLocaleString()}점`;

        const nextBtn = $('btn-result-next');
        if (won && cfg.next) {
          nextBtn.textContent = `다음 단계 (${DIFFICULTIES[cfg.next].label}) ▶`;
          nextBtn.classList.remove('hidden');
        } else {
          nextBtn.classList.add('hidden');
        }
      }

      const rspWrap = $('result-season-progress');
      if (rspWrap) {
        const secId = s.season || this.selectedSeason || 's1';
        const secMeta = this.getSeasonMeta(secId);
        const st = this.getSeasonStats(secId);
        const justCompleted = st.complete && !s.seasonWasComplete;
        rspWrap.classList.remove('hidden');
        $('rsp-title').textContent = `${secMeta.label} 도감`;
        $('rsp-count').textContent = `${st.caught}/${st.total} (${st.pct}%)`;
        $('rsp-fill').style.width = `${st.pct}%`;
        const compEl = $('rsp-complete');
        compEl.classList.toggle('hidden', !justCompleted);
        if (justCompleted) {
          compEl.textContent = `👑 ${secMeta.label} 100% 완성! 축하해요!`;
        }
      }

      const dexWrap = $('result-new-dex');
      const dexList = $('result-new-dex-list');
      if (s.newlyCaught.length > 0) {
        dexWrap.classList.remove('hidden');
        const chips = s.newlyCaught
          .slice(0, 8)
          .map(
            (p) =>
              `<span class="new-dex-chip"><img src="sprites/${p.id}.webp" alt="${p.name}" />${p.name}</span>`
          );
        if (s.newlyCaught.length > 8) {
          chips.push(`<span class="new-dex-chip">+${s.newlyCaught.length - 8}마리 더!</span>`);
        }
        dexList.innerHTML = chips.join('');
      } else {
        dexWrap.classList.add('hidden');
      }

      $('modal-result').classList.remove('hidden');
    }

    spawnConfetti() {
      const layer = $('confetti-layer');
      layer.innerHTML = '';
      const colors = ['#ffe033', '#ff5252', '#40c4ff', '#69f0ae', '#f48fb1', '#ffffff'];
      for (let i = 0; i < 28; i++) {
        const dot = document.createElement('span');
        dot.className = 'confetti-dot';
        dot.style.left = `${Math.random() * 100}%`;
        dot.style.background = colors[i % colors.length];
        dot.style.animationDelay = `${Math.random() * 0.45}s`;
        dot.style.animationDuration = `${1.3 + Math.random() * 0.8}s`;
        layer.appendChild(dot);
      }
    }

    openDex() {
      this.dexSeason = this.selectedSeason || 's1';
      this.dexFilter = 'all';
      this.renderDex();
      $('modal-dex').classList.remove('hidden');
    }

    renderDex() {
      const caughtSet = new Set(this.save.caught);
      const baseList =
        this.dexSeason === 'all'
          ? POKEMON_LIST
          : POKEMON_LIST.filter((p) => p.season === this.dexSeason);
      const st = this.getSeasonStats(this.dexSeason);

      $('dex-modal-count').textContent = String(st.caught);
      const totalEl = $('dex-modal-total');
      if (totalEl) totalEl.textContent = String(st.total);
      const pctEl = $('dex-modal-pct');
      if (pctEl) pctEl.textContent = `${st.pct}%`;
      const progFill = $('dex-prog-fill');
      if (progFill) progFill.style.width = `${st.pct}%`;

      document.querySelectorAll('#dex-filter-tabs .dex-f-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.filter === this.dexFilter);
      });

      const tabsEl = $('dex-season-tabs');
      if (tabsEl) {
        tabsEl.innerHTML = '';
        POKEMON_SEASONS.forEach((sec) => {
          const sSt = this.getSeasonStats(sec.id);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `season-pill${sec.id === this.dexSeason ? ' active' : ''}${sSt.complete ? ' is-complete' : ''}`;
          btn.setAttribute('role', 'tab');
          btn.setAttribute('aria-selected', sec.id === this.dexSeason ? 'true' : 'false');
          const crown = sSt.complete ? '👑 ' : '';
          btn.innerHTML = `<span>${crown}${sec.short}</span><span class="s-cnt">${sSt.caught}/${sSt.total}</span>`;
          bindTap(btn, () => {
            this.sound.tap();
            this.dexSeason = sec.id;
            this.renderDex();
          });
          tabsEl.appendChild(btn);
        });
        const activeTab = tabsEl.querySelector('.season-pill.active');
        if (activeTab && activeTab.scrollIntoView) {
          activeTab.scrollIntoView({ inline: 'center', block: 'nearest' });
        }
      }

      this.dexRenderList =
        this.dexFilter === 'caught'
          ? baseList.filter((p) => caughtSet.has(p.id))
          : this.dexFilter === 'uncaught'
            ? baseList.filter((p) => !caughtSet.has(p.id))
            : baseList;
      this.dexRenderPos = 0;

      const grid = $('dex-grid');
      grid.scrollTop = 0;
      grid.innerHTML = '';

      if (!this.dexRenderList.length) {
        grid.innerHTML = `<div class="dex-empty">${
          this.dexFilter === 'uncaught'
            ? '👑 이 시즌의 모든 포켓몬을 다 모았어요!'
            : '아직 포획한 포켓몬이 없어요. 카드를 맞춰 모아 보세요!'
        }</div>`;
        return;
      }
      this.appendDexBatch();
    }

    appendDexBatch() {
      const grid = $('dex-grid');
      if (!grid || this.dexRenderPos >= this.dexRenderList.length) return;
      const caughtSet = new Set(this.save.caught);
      const end = Math.min(this.dexRenderList.length, this.dexRenderPos + 96);
      const html = [];
      for (let i = this.dexRenderPos; i < end; i++) {
        const p = this.dexRenderList[i];
        const unlocked = caughtSet.has(p.id);
        const t = POKEMON_TYPES[p.type] || POKEMON_TYPES.normal;
        html.push(`
          <div class="dex-item ${unlocked ? '' : 'locked'}"
               style="--type-color:${t.color};--type-border:${t.border};">
            <span class="dex-num">#${String(p.id).padStart(4, '0')}</span>
            <img src="sprites/${p.id}.webp" alt="${unlocked ? p.name : '미발견'}" loading="lazy" decoding="async" />
            <div class="dex-item-name">${unlocked ? p.name : '???'}</div>
            <span class="dex-item-type">${unlocked ? t.ko : '미발견'}</span>
          </div>
        `);
      }
      grid.insertAdjacentHTML('beforeend', html.join(''));
      this.dexRenderPos = end;
    }
  }

  window.pokeMemory = new PokemonMemoryGame();
})();
