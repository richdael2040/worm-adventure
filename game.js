(function (global) {
  'use strict';

  const STORAGE_KEY = 'worm_save_v5';

  const SPEED_PRESETS = {
    slow:   { icon: '🐢', label: '천천히', mult: 0.84 },
    normal: { icon: '🐰', label: '보통',   mult: 1.00 },
    fast:   { icon: '🐆', label: '빠르게', mult: 1.24 }
  };

  const RIVAL_STYLES = [
    { colors: ['#2B63F0', '#7FD4FF', '#122E8C'], pattern: 'spotted', spike: '#D9ECFF', splatter: '#1E6BFF' },
    { colors: ['#E8F1F8', '#B9CDE4', '#FFFFFF'], pattern: 'crystal', spike: '#FFFFFF', splatter: '#FFFFFF' },
    { colors: ['#FFFFFF', '#E8203A'], pattern: 'cane', spike: '#E8203A', splatter: '#FF2E45' },
    { colors: ['#FF8A1F', '#FFD25C', '#FFF3BF'], pattern: 'spiky', spike: '#FFE9B8', splatter: '#FF8000' },
    { colors: ['#5A2FD0', '#A98BFF', '#DFE6E9'], pattern: 'crystal', spike: '#1E1440', splatter: '#8A2BFF' },
    { colors: ['#C9C22A', '#3A3A10', '#F3EE8A'], pattern: 'python', spike: '#FFF6A0', splatter: '#FFE900' },
    { colors: ['#2B9E44', '#9BE03A', '#D8F5A2'], pattern: 'spotted', spike: '#F4FFC8', splatter: '#1EDB1E' },
    { colors: ['#232634', '#FFC91F', '#3E435A'], pattern: 'armor', spike: '#FFC91F', splatter: '#343A40' },
    { colors: ['#FF5A7A', '#FFFFFF', '#3FA9FF', '#FFFFFF', '#FFD43B', '#FFFFFF', '#58C94A', '#FFFFFF'], pattern: 'beach', spike: '#FFFFFF', splatter: '#FF3FA0' },
    { colors: ['#FF9FD0', '#FFFFFF'], pattern: 'sprinkle', spike: '#FFFFFF', splatter: '#FF4FC0' },
    { colors: ['#E63B7A', '#FFFFFF', '#FF9EC4'], pattern: 'diamond', spike: '#FFFFFF', splatter: '#FF3F8F' },
    { colors: ['#F5EDE6', '#4A3730'], pattern: 'cow', spike: '#4A3730', splatter: '#FFFFFF' },
    { colors: ['#2FB344', '#0F5B25', '#FF4D67'], pattern: 'watermelon', spike: '#FF4D67', splatter: '#FF2E45' },
    { colors: ['#A44A2A', '#D98A4A', '#F5C48A'], pattern: 'armor', spike: '#F5C48A', splatter: '#FF8000' },
    { colors: ['#FFB703', '#FFF3B0', '#74C0FC'], pattern: 'angel', spike: '#FFFFFF', splatter: '#FFD000' },
    { colors: ['#FF922B', '#2B1B12', '#FFF3E0'], pattern: 'tiger', spike: '#FFFFFF', splatter: '#FF8000' },
    { colors: ['#22C3DD', '#FFFFFF', '#C5F6FA'], pattern: 'heart', spike: '#FFFFFF', splatter: '#00B8E8' },
    { colors: ['#1FAF7A', '#D8202E', '#FFFFFF'], pattern: 'cane', spike: '#FFFFFF', splatter: '#12C04A' }
  ];

  const RIVAL_NAMES = [
    'HYPER', 'Cookie', 'Jelly', 'Lemon', 'Shadow', 'HaPPi', 'Mango', 'TOXIC',
    'Pixel', 'Rocket', 'KickDrum', 'Bubble', 'Quick', 'Comet', 'GHOST', 'ELE',
    'Zeus', 'Tiger', 'Panda', 'Choco', 'Bolt', 'Toy', 'Pepper', 'Rain',
    'Drago', 'Kobra', 'Mamba', 'Spark', 'Turbo', 'Luna', 'Rex', 'Nova', 'Kai', 'Ace'
  ];

  const PELLET_COLORS = ['#6CE83C', '#6CE83C', '#6CE83C', '#6CE83C', '#FFE03D', '#3FD8FF', '#FF6B9D', '#FF9F43'];
  const SWIRL_KINDS = ['swirlRed', 'swirlBlue', 'swirlGreen', 'swirlPurple', 'swirlGold'];

  const RAINBOW = ['#FF4D79', '#FFA94D', '#FFE066', '#40E84B', '#33B5FF', '#9775FA'];
  const BITE_WORDS = ['꿀꺽!', '와구와구!', '냠냠 꿀꺽!', 'GULP!!'];

  global.WormGame.WARM_WORDS = {
    callouts: [
      ...[...BITE_WORDS, '돌진 꿀꺽!'].map((s) => [s, '#FFE03D']),
      ['2x CHOMP!', '#40E84B'], ['3x MEGA!', '#FF4FD8'],
      ...[4, 5, 6].map((n) => [`${n}x ULTRA!`, '#FF4FD8']), ...[7, 8, 9].map((n) => [`${n}x RAMPAGE!`, '#FF3B5C']),
      ['GODLIKE!', '#FF3B5C'], ['거물 사냥!', '#FFB703'], ['으악!', '#74E8FF'], ['아슬아슬!', '#4DE2FF'], ['쾅!', '#FF922B'], ['크아아앙!!', '#FF3B5C'], ['보스 꿀꺽!!', '#FFE03D']
    ],
    floats: [
      ['🛡️ 방어막 회복!', '#74E8FF'], ['🛡️ +1', '#74E8FF'], ['🛡️ 방어막 +1', '#74E8FF'], ['꺼억~ 💨', '#C8F7A6'],
      ['🧲 자석 흡입!', '#FFE066'], ['🧲 슈퍼 흡입!', '#FFE066'], ['⚡ 터보 가속!', '#40E84B']
    ],
    names: [...RIVAL_NAMES, '아기뱀', '왕뱀', '파수꾼', 'Player', 'BOSS'],
    banners: [
      ['🔥 FEVER!!', '#FF4FD8'], ['🧚 요정이 구해줬어!', '#74E8FF'], ['🪙 골드 러시!', '#FFB703'], ['👹 왕뱀 습격!', '#FF3B5C'], ['🐣 아기뱀 떼!', '#40E84B'],
      ['☄️ 별똥별!', '#FF922B'], ['👑 왕뱀을 삼켰다!', '#FFB703'], ['💨 살아남았다!', '#4DE2FF'], ['⏰ 마지막 10초!', '#FF3B5C'],
      ...[['feast', '사탕밭 발견!'], ['swarm', '아기뱀 둥지!'], ['nest', '왕뱀 둥지!']].map(([k, s]) => [`${global.WormGame.ZONE_TYPES[k].icon} ${s}`, global.WormGame.ZONE_TYPES[k].color])
    ]
  };

  const GROWTH = { pellet: 0.0008, killShare: 0.05, orbShare: 0.055 };
  const FEVER = { seconds: 7, eatRatio: 2.2, perKill: 9, perNearMiss: 18 };
  function easeFor(stageId) {
    const t = Math.min(1, (stageId - 1) / 49);
    return {
      hunters: stageId <= 5 ? 0 : (stageId <= 35 ? 1 : 2),
      windup: 1.0 - t * 0.25,
      lungeSpeed: 1.55 + t * 0.25,
      preyShare: 0.8 - t * 0.12,
      shieldRegen: 7 + t * 4
    };
  }

  const BODY_GAP = 0.55;
  const DUEL_GAP = 19;

  function vividPaint(colors) {
    let best = null;
    for (const c of colors) {
      const h = new global.THREE.Color(c).getHSL({});
      const score = h.s * (1 - Math.abs(h.l - 0.5));
      if (!best || score > best.score) best = { score, h };
    }
    if (best.h.s < 0.35) return '#FFFFFF';
    if (best.h.h < 0.045 || best.h.h > 0.95) return '#FF4A7A';
    return `#${new global.THREE.Color().setHSL(best.h.h > 0.08 && best.h.h < 0.19 ? 0.165 : best.h.h, 1, 0.52).getHexString()}`;
  }
  const COMBO_SECONDS = 3.2;
  const FOOD_DENSITY = 0.024;
  const DEBRIS_CAP = 240;
  const PARTICLE_CAP = 220;

  const TOTAL_STAGES = (global.WormGame && global.WormGame.TOTAL_STAGES) || 100;
  const MAX_STARS = TOTAL_STAGES * 3;

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        let unlockedStage = Math.max(1, Math.min(TOTAL_STAGES, p.unlockedStage || 1));
        while (unlockedStage < TOTAL_STAGES && p.stars?.[String(unlockedStage)]) unlockedStage++;
        return {
          unlockedStage,
          stars: p.stars || {},
          coins: Number(p.coins) || 0,
          upgrades: {
            startLevel: Math.max(1, Number(p.upgrades?.startLevel) || 1),
            speed: Math.max(1, Number(p.upgrades?.speed) || 1),
            magnet: Math.max(1, Number(p.upgrades?.magnet) || 1)
          },
          skinId: p.skinId || 'crimson',
          hatId: p.hatId || 'crown',
          speedMode: SPEED_PRESETS[p.speedMode] ? p.speedMode : 'normal',
          unlockAll: Boolean(p.unlockAll),
          bgmOn: p.bgmOn !== false,
          sfxOn: p.sfxOn !== false
        };
      }
    } catch (_) {}
    return {
      unlockedStage: 1,
      stars: {},
      coins: 200,
      upgrades: { startLevel: 1, speed: 1, magnet: 1 },
      skinId: 'crimson',
      hatId: 'crown',
      speedMode: 'normal',
      unlockAll: false,
      bgmOn: true,
      sfxOn: true
    };
  }

  function saveProgress(prog) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
    } catch (_) {}
  }

  function getTotalStars(prog) {
    return Object.values(prog.stars).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }

  function isStageUnlocked(prog, stageId) {
    return prog.unlockAll || stageId <= prog.unlockedStage;
  }

  function isSkinUnlocked(prog, skin) {
    if (prog.unlockAll || skin.unlockStage <= 0) return true;
    return prog.unlockedStage > skin.unlockStage || Boolean(prog.stars[String(skin.unlockStage)]);
  }

  function isHatUnlocked(prog, hat) {
    if (prog.unlockAll || hat.unlockStars <= 0) return true;
    if (hat.id === 'royal' && prog.stars['50']) return true;
    return getTotalStars(prog) >= hat.unlockStars;
  }

  function getUpgradeCost(upDef, curLv) {
    return upDef.baseCost + (curLv - 1) * upDef.stepCost;
  }

  function wrapAngleDiff(target, current) {
    let diff = (target - current) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  function levelToVisuals(level, bossLevel) {
    const ratio = Math.min(1.5, Math.pow(Math.max(0.012, level / Math.max(40, bossLevel)), 0.52));
    return {
      segCount: Math.min(48, Math.max(12, Math.round(11 + ratio * 30))),
      longSegs: Math.min(74, Math.max(16, Math.round(13 + ratio * 44))),
      bodyScale: Math.min(1.98, 0.56 + ratio * 1.12)
    };
  }

  function sampleTrailSegments(trail, count, spacing, out = [], head = null) {
    let n = 0;
    const put = (x, z) => {
      if (out[n]) {
        out[n].x = x;
        out[n].z = z;
      } else {
        out[n] = { x, z };
      }
      n++;
    };
    let need = spacing;
    let accum = 0;
    for (let i = head ? -1 : 0; i < trail.length - 1 && n < count; i++) {
      const a = i < 0 ? head : trail[i];
      const b = trail[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 0.0001) continue;
      while (accum + len >= need && n < count) {
        const frac = (need - accum) / len;
        put(a.x + (b.x - a.x) * frac, a.z + (b.z - a.z) * frac);
        need += spacing;
      }
      accum += len;
    }
    const last = trail[trail.length - 1];
    while (last && n < count) put(last.x, last.z);
    out.length = n;
    return out;
  }

  function straightTrail(x, z, angle, length) {
    const pts = [];
    for (let d = 0; d <= length + 1; d += 0.5) pts.push({ x: x - Math.cos(angle) * d, z: z - Math.sin(angle) * d });
    return pts;
  }

  function touches(head, segments, reach) {
    for (const s of segments) {
      const dx = head.x - s.x;
      if (dx > reach || dx < -reach) continue;
      const dz = head.z - s.z;
      if (dx * dx + dz * dz < reach * reach) return true;
    }
    return false;
  }

  class WormApp {
    constructor() {
      this.WG = global.WormGame;
      this.sound = new this.WG.SoundEngine();
      this.progress = loadProgress();
      this.sound.sfxEnabled = this.progress.sfxOn;
      this.sound.bgmEnabled = this.progress.bgmOn;
      this.currentView = 'lobby'; // 'lobby' | 'play' | 'map' | 'wardrobe'
      this.state = null;
      this.lastFrameMs = 0;
      this.nextEntityId = 1;
      this.pendingSpecialSkin = null;

      this.lobbyOverlay = document.getElementById('lobby-overlay');
      this.playHud = document.getElementById('play-hud');
      this.mapScreen = document.getElementById('screen-map');
      this.wardrobeScreen = document.getElementById('screen-wardrobe');

      this.canvas = document.getElementById('game-canvas');
      this.fxCanvas = document.getElementById('fx-overlay');
      this.previewCanvas = document.getElementById('wardrobe-preview');
      this.photos = new Map();
      this.photoQueue = [];
      this.is3D = false;

      try {
        if (this.WG.GameRenderer3D && global.THREE) {
          this.renderer = new this.WG.GameRenderer3D(this.canvas, this.fxCanvas);
          this.renderer.warmScreen = [() => this.warmPlayScreen()];
          this.is3D = true;
        }
      } catch (err) {
        console.warn('3D WebGL init failed:', err);
      }

      this.bindUI();
      this.bindTouchSteering();
      this.syncAudioButtons();
      this.syncSpeedButtons();

      this.enterLobby(Math.min(TOTAL_STAGES, this.progress.unlockedStage));

      this.lastFrameMs = performance.now();
      this.loop(this.lastFrameMs);
    }

    bindUI() {
      const startNow = () => {
        this.sound.playClick();
        if (this.state && this.state.mode === 'lobby') {
          this.beginPlayFromLobby();
        } else {
          this.startStage(Math.min(TOTAL_STAGES, this.progress.unlockedStage));
        }
      };

      document.getElementById('btn-start-adventure').addEventListener('click', startNow);

      const openMap = () => { this.sound.playClick(); this.showOverlayView('map'); };
      const openWardrobe = () => { this.sound.playClick(); this.showOverlayView('wardrobe'); };

      document.getElementById('btn-open-map').addEventListener('click', openMap);
      document.getElementById('btn-side-map').addEventListener('click', openMap);
      document.getElementById('btn-open-wardrobe').addEventListener('click', openWardrobe);
      document.getElementById('btn-lobby-skin-top').addEventListener('click', openWardrobe);
      document.getElementById('btn-map-wardrobe').addEventListener('click', openWardrobe);

      document.getElementById('btn-side-speed').addEventListener('click', () => {
        this.sound.playClick();
        const order = ['slow', 'normal', 'fast'];
        const next = order[(order.indexOf(this.progress.speedMode) + 1) % order.length];
        this.progress.speedMode = next;
        saveProgress(this.progress);
        this.syncSpeedButtons();
      });

      document.getElementById('btn-map-back').addEventListener('click', () => {
        this.sound.playClick();
        this.showOverlayView('lobby');
      });
      document.getElementById('btn-wardrobe-back').addEventListener('click', () => {
        this.sound.playClick();
        this.showOverlayView(this.prevViewBeforeWardrobe || 'lobby');
      });
      document.getElementById('btn-unlock-all').addEventListener('click', () => {
        this.sound.playClick();
        this.progress.unlockAll = !this.progress.unlockAll;
        saveProgress(this.progress);
        this.renderMapScreen();
      });

      document.getElementById('btn-play-pause').addEventListener('click', () => {
        this.sound.playClick();
        this.toggleSettingsSheet();
      });

      document.querySelectorAll('[data-booster]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!this.state || this.state.mode !== 'playing' || this.state.bossPhase) return;
          const kind = btn.dataset.booster;
          this.sound.playPowerup();
          if (kind === 'lv') {
            this.addPlayerLevel(Math.max(8, this.state.stage.bossLevel * 0.06), true);
          } else if (kind === 'magnet') {
            this.state.magnetBoostTimer = 14;
            this.addFloatingWordAtWorld(this.state.worm.x, this.state.worm.z, '🧲 슈퍼 흡입!', '#FFE066', 22);
          } else if (kind === 'speed') {
            this.state.speedPadTimer = 7;
            this.addFloatingWordAtWorld(this.state.worm.x, this.state.worm.z, '⚡ 터보 가속!', '#40E84B', 22);
          }
          btn.classList.add('hidden');
        });
      });

      document.getElementById('btn-claim-boost').addEventListener('click', () => {
        if (!this.state) return;
        this.sound.playPowerup();
        document.getElementById('modal-boost-chance').classList.add('hidden');
        this.state.activeSkill = {
          kind: this.state.pendingSkillKind || 'ice',
          shotsLeft: 6,
          cooldown: 0.25
        };
        this.state.mode = 'playing';
        this.updatePlayHUD();
      });

      document.getElementById('btn-skip-boost').addEventListener('click', () => {
        if (!this.state) return;
        document.getElementById('modal-boost-chance').classList.add('hidden');
        this.state.mode = 'playing';
      });

      const bossNowBtn = document.getElementById('btn-boss-now');
      bossNowBtn.addEventListener('click', () => {
        if (this.state && !this.state.bossPhase && this.state.mode === 'playing') {
          this.state.huntTimeLeft = Math.min(this.state.huntTimeLeft, 3.2);
          bossNowBtn.classList.add('hidden');
        }
      });

      const dashBtn = document.getElementById('btn-dash');
      const setDash = (on) => (e) => {
        e.preventDefault();
        if (this.state) this.state.dashButton = on;
        if (on) this.sound.ensureContext();
      };
      dashBtn.addEventListener('pointerdown', setDash(true));
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) dashBtn.addEventListener(ev, setDash(false));
      window.addEventListener('touchend', (e) => { if (!e.touches.length && this.state) this.state.dashButton = false; }, { passive: true });
      window.addEventListener('blur', () => { if (this.state) this.state.dashButton = false; });
      dashBtn.addEventListener('contextmenu', (e) => e.preventDefault());

      document.getElementById('btn-pause-resume').addEventListener('click', () => {
        this.sound.playClick();
        this.toggleSettingsSheet(false);
      });
      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        this.sound.playClick();
        this.hideModals();
        if (this.state) this.startStage(this.state.stage.id);
      });
      document.getElementById('btn-pause-map').addEventListener('click', () => {
        this.sound.playClick();
        this.hideModals();
        this.sound.stopBgm();
        this.enterLobby(this.state ? this.state.stage.id : this.progress.unlockedStage);
      });

      const camBtn = document.getElementById('btn-sheet-cam');
      camBtn.addEventListener('click', () => {
        this.sound.playClick();
        if (this.renderer && this.renderer.toggleCameraMode) {
          const m = this.renderer.toggleCameraMode();
          camBtn.textContent = m === 'overhead' ? '📷 기본 시점 (영상 각도)' : '📷 3D 입체 각도';
        }
      });

      const fsBtn = document.getElementById('btn-sheet-fullscreen');
      fsBtn.addEventListener('click', () => {
        this.sound.playClick();
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
      });
      const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const asApp = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
      fsBtn.classList.toggle('hidden', !document.documentElement.requestFullscreen || asApp);
      document.getElementById('home-screen-tip').classList.toggle('hidden', !isApple || asApp);

      document.querySelectorAll('[data-action="toggle-sfx"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.progress.sfxOn = this.sound.toggleSfx();
          saveProgress(this.progress);
          this.syncAudioButtons();
        });
      });
      document.querySelectorAll('[data-action="toggle-bgm"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.progress.bgmOn = this.sound.toggleBgm(this.wantsMusic());
          saveProgress(this.progress);
          this.syncAudioButtons();
        });
      });
      document.querySelectorAll('[data-speed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
          this.progress.speedMode = btn.dataset.speed;
          saveProgress(this.progress);
          this.syncSpeedButtons();
        });
      });

      document.getElementById('btn-modal-next').addEventListener('click', () => {
        this.sound.playClick();
        this.hideModals();
        if (this.state && this.state.stage.id < TOTAL_STAGES) this.startStage(this.state.stage.id + 1);
        else this.enterLobby(TOTAL_STAGES);
      });
      document.getElementById('btn-modal-replay').addEventListener('click', () => {
        this.sound.playClick();
        this.hideModals();
        if (this.state) this.startStage(this.state.stage.id);
      });
      document.getElementById('btn-modal-map').addEventListener('click', () => {
        this.sound.playClick();
        this.hideModals();
        this.sound.stopBgm();
        this.enterLobby(Math.min(TOTAL_STAGES, this.progress.unlockedStage));
      });

      document.getElementById('btn-special-claim').addEventListener('click', () => {
        this.sound.playPowerup();
        if (this.pendingSpecialSkin) {
          this.progress.skinId = this.pendingSpecialSkin.id;
          saveProgress(this.progress);
          if (this.state) this.state.skinId = this.pendingSpecialSkin.id;
          this.pendingSpecialSkin = null;
        }
        document.getElementById('modal-special').classList.add('hidden');
        document.getElementById('modal-clear').classList.remove('hidden');
      });
      document.getElementById('btn-special-close').addEventListener('click', () => {
        this.sound.playClick();
        this.pendingSpecialSkin = null;
        document.getElementById('modal-special').classList.add('hidden');
        document.getElementById('modal-clear').classList.remove('hidden');
      });

      const refit = () => { if (this.state) this.fitBoardCanvas(); };
      window.addEventListener('resize', refit);
      window.addEventListener('orientationchange', () => [120, 400, 900].forEach((ms) => setTimeout(refit, ms)));

      for (const type of ['touchend', 'pointerup', 'click', 'keydown']) {
        document.addEventListener(type, () => {
          this.sound.unlock();
          setTimeout(() => { if (this.wantsMusic()) this.sound.keepBgm(); }, 0);
        }, { capture: true, passive: true });
      }
      for (const type of ['gesturestart', 'gesturechange', 'contextmenu', 'selectstart']) {
        document.addEventListener(type, (e) => e.preventDefault());
      }
      document.getElementById('canvas-stage-wrap').addEventListener('touchstart', (e) => {
        if (e.cancelable && !(e.target.closest && e.target.closest('button'))) e.preventDefault();
      }, { passive: false });

      const rest = () => {
        if (this.state && this.state.mode === 'playing') this.toggleSettingsSheet(true);
        this.sound.sleep();
      };
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) rest();
        else {
          this.lastFrameMs = performance.now();
          this.sound.ensureContext();
        }
      });
      window.addEventListener('pagehide', rest);
      let lostTimer = 0;
      this.canvas.addEventListener('webglcontextlost', () => {
        if (this.state && this.state.mode === 'playing') this.toggleSettingsSheet(true);
        clearInterval(lostTimer);
        let waited = 0;
        lostTimer = setInterval(() => {
          if (!document.hidden && ++waited >= 4) window.location.reload();
        }, 1000);
      });
      this.canvas.addEventListener('webglcontextrestored', () => clearInterval(lostTimer));

      window.addEventListener('keydown', (e) => {
        if (!this.state) return;
        if (e.code === 'Escape' && (this.state.mode === 'playing' || this.state.mode === 'paused')) {
          e.preventDefault();
          this.toggleSettingsSheet();
        } else if (e.code === 'Space') {
          e.preventDefault();
          if (this.state.mode === 'lobby') this.beginPlayFromLobby();
          else if (this.state.mode === 'playing') {
            this.state.boostHeld = true;
            if (this.state.bossPhase) this.triggerBossTapSurge();
          }
        }
      });
      window.addEventListener('keyup', (e) => {
        if (e.code === 'Space' && this.state) this.state.boostHeld = false;
      });
    }

    bindTouchSteering() {
      const area = document.getElementById('screen-play');
      const stageWrap = document.getElementById('canvas-stage-wrap');
      const RING = 52;
      const fingers = new Map();
      let driver = null;
      let lastTapMs = 0;

      const letGo = () => {
        driver = null;
        const st = this.state;
        if (!st) return;
        st.touchActive = false;
        if (st.thumbRing) st.thumbRing.active = false;
      };
      const forgetAll = () => {
        fingers.clear();
        letGo();
        if (this.state) this.state.dashActive = false;
      };

      const aimAtScreen = (clientX, clientY) => {
        const st = this.state;
        if (!st || !this.renderer || !this.renderer.screenToWorld) return;
        const hit = this.renderer.screenToWorld(clientX, clientY);
        if (!hit) return;
        const dx = hit.wx - st.worm.x;
        const dz = hit.wz - st.worm.z;
        if (Math.hypot(dx, dz) > 0.25) st.worm.targetAngle = Math.atan2(dz, dx);
        st.touchTarget = { x: hit.wx, z: hit.wz };
      };

      area.addEventListener('pointerdown', (e) => {
        const st = this.state;
        if (!st) return;
        if (e.isPrimary) forgetAll();
        const button = Boolean(e.target.closest && e.target.closest('button'));
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, need: button ? 16 : 10, button, dragged: false });
        if (button || !stageWrap.contains(e.target)) return;
        e.preventDefault();
        this.sound.ensureContext();

        if (st.mode === 'lobby' && this.currentView === 'lobby') {
          this.beginPlayFromLobby();
          return;
        }
        if (st.mode !== 'playing') return;
        if (st.bossPhase) {
          this.triggerBossTapSurge();
          return;
        }
        if (driver !== null && fingers.get(driver)?.dragged) {
          st.dashActive = true;
          fingers.get(e.pointerId).need = 28;
          return;
        }
        driver = e.pointerId;
        const now = performance.now();
        st.dashActive = (now - lastTapMs) < 320;
        lastTapMs = now;
        st.touchActive = true;
        aimAtScreen(e.clientX, e.clientY);
      });

      window.addEventListener('pointermove', (e) => {
        const st = this.state;
        const f = fingers.get(e.pointerId);
        if (!f || !st || st.mode !== 'playing' || st.bossPhase) return;
        if (e.pointerType === 'mouse' && !e.buttons) {
          endFinger(e);
          return;
        }
        let dx = e.clientX - f.x;
        let dy = e.clientY - f.y;
        let dist = Math.hypot(dx, dy);
        if (!f.dragged) {
          if (dist < f.need) return;
          const before = driver !== e.pointerId && fingers.get(driver);
          if (before) Object.assign(before, { x: before.lastX ?? before.x, y: before.lastY ?? before.y, dragged: false, need: 26 });
          f.dragged = true;
          driver = e.pointerId;
          st.dashActive = false;
        }
        f.lastX = e.clientX;
        f.lastY = e.clientY;
        if (driver !== e.pointerId) return;
        if (e.cancelable) e.preventDefault();
        const ang = Math.atan2(dy, dx);
        if (dist > RING) {
          f.x = e.clientX - Math.cos(ang) * RING;
          f.y = e.clientY - Math.sin(ang) * RING;
          dist = RING;
        }
        if (dist < 9) return;
        const rect = this.canvas.getBoundingClientRect();
        st.touchActive = true;
        st.thumbRing = { active: true, originX: f.x - rect.left, originY: f.y - rect.top, knobX: e.clientX - rect.left, knobY: e.clientY - rect.top, maxR: RING };
        st.worm.targetAngle = ang;
        st.touchTarget = null;
      }, { passive: false });

      const endFinger = (e) => {
        const f = fingers.get(e.pointerId);
        if (!f) return;
        fingers.delete(e.pointerId);
        const st = this.state;
        if (st) st.dashActive = false;
        if (driver !== e.pointerId) return;
        letGo();
        for (const rest of fingers.values()) rest.need = Math.min(rest.need, 10);
        if (st && e.type === 'pointerup' && !f.dragged && !f.button && st.mode === 'playing' && !st.bossPhase) aimAtScreen(e.clientX, e.clientY);
      };
      window.addEventListener('pointerup', endFinger);
      window.addEventListener('pointercancel', endFinger);
      for (const type of ['touchend', 'touchcancel']) {
        window.addEventListener(type, (e) => { if (!e.touches.length && fingers.size) forgetAll(); }, { passive: true });
      }
      window.addEventListener('blur', forgetAll);
      document.addEventListener('visibilitychange', forgetAll);
    }

    syncAudioButtons() {
      document.querySelectorAll('[data-action="toggle-sfx"]').forEach((btn) => {
        if (btn.id === 'btn-lobby-sound') btn.textContent = this.sound.sfxEnabled ? '🔊' : '🔇';
        else btn.textContent = this.sound.sfxEnabled ? '🔊 효과음 ON' : '🔇 음소거';
        btn.classList.toggle('is-off', !this.sound.sfxEnabled);
      });
      document.querySelectorAll('[data-action="toggle-bgm"]').forEach((btn) => {
        if (btn.classList.contains('side-fab')) {
          const lbl = document.getElementById('lobby-bgm-lbl');
          if (lbl) lbl.textContent = this.sound.bgmEnabled ? 'ON' : 'OFF';
        } else {
          btn.textContent = this.sound.bgmEnabled ? '🎵 음악 ON' : '🎵 음악 OFF';
        }
        btn.classList.toggle('is-off', !this.sound.bgmEnabled);
      });
    }

    syncSpeedButtons() {
      const p = SPEED_PRESETS[this.progress.speedMode] || SPEED_PRESETS.normal;
      const ico = document.getElementById('lobby-speed-ico');
      const lbl = document.getElementById('lobby-speed-lbl');
      if (ico) ico.textContent = p.icon;
      if (lbl) lbl.textContent = p.label;
      document.querySelectorAll('[data-speed]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.speed === this.progress.speedMode);
      });
    }

    warmPlayScreen() {
      const hud = this.playHud;
      if (!hud.classList.contains('hidden')) return;
      hud.style.visibility = 'hidden';
      hud.classList.remove('hidden');
      this.updatePlayHUD();
      void hud.offsetHeight;
      this.lastRadarMs = 0;
      this.drawRadar(performance.now());
      hud.classList.add('hidden');
      hud.style.visibility = '';
    }

    showOverlayView(view) {
      if (view === 'wardrobe' && this.currentView !== 'wardrobe') {
        this.prevViewBeforeWardrobe = this.currentView;
      }
      this.currentView = view;
      this.lobbyOverlay.classList.toggle('hidden', view !== 'lobby');
      this.playHud.classList.toggle('hidden', view !== 'play');
      this.mapScreen.classList.toggle('hidden', view !== 'map');
      this.wardrobeScreen.classList.toggle('hidden', view !== 'wardrobe');

      if (view === 'lobby') {
        this.renderLobbyUI();
      } else if (view === 'map') {
        this.renderMapScreen();
      } else if (view === 'wardrobe') {
        this.renderWardrobeScreen();
      }
    }

    hideModals() {
      document.getElementById('modal-clear').classList.add('hidden');
      document.getElementById('modal-special').classList.add('hidden');
      document.getElementById('modal-boost-chance').classList.add('hidden');
      document.getElementById('modal-pause').classList.add('hidden');
    }

    toggleSettingsSheet(forceOpen) {
      if (!this.state) return;
      const modal = document.getElementById('modal-pause');
      const shouldOpen = forceOpen !== undefined ? forceOpen : this.state.mode === 'playing';
      if (shouldOpen && this.state.mode === 'playing') {
        this.state.mode = 'paused';
        this.sound.stopBgm();
        modal.classList.remove('hidden');
      } else if (!shouldOpen && this.state.mode === 'paused') {
        this.state.mode = 'playing';
        modal.classList.add('hidden');
        if (this.sound.bgmEnabled) this.sound.startBgm();
      }
    }

    renderLobbyUI() {
      const stage = this.state ? this.state.stage : this.WG.STAGES[Math.min(TOTAL_STAGES - 1, this.progress.unlockedStage - 1)];
      document.getElementById('title-coin-count').textContent = this.progress.coins.toLocaleString();
      document.getElementById('lobby-star-count').textContent = getTotalStars(this.progress);
      document.getElementById('title-progress-badge').textContent = `${stage.id}. ${stage.world.name}`;
      document.getElementById('title-boss-badge').textContent = `BOSS Lv.${stage.bossLevel.toLocaleString()}`;
      document.getElementById('milestone-track').innerHTML = this.WG.STAGES.slice(stage.id - 1, stage.id + 2)
        .map((s, i) => `<span class="ms-chest ${i === 0 ? 'current' : ''}"><svg class="ic"><use href="#i-chest"/></svg><b>Lv.${s.bossLevel.toLocaleString()}</b></span>`).join('<span class="ms-line"></span>');

      this.takePhoto(document.getElementById('lobby-skin-face'), this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0]);
      const grid = document.getElementById('upgrade-grid');
      grid.innerHTML = '';
      for (const up of Object.values(this.WG.UPGRADES)) {
        const curLv = this.progress.upgrades[up.id] || 1;
        const isMax = curLv >= up.maxLv;
        const cost = getUpgradeCost(up, curLv);
        const canBuy = !isMax && this.progress.coins >= cost;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'upgrade-card';
        btn.disabled = !canBuy;
        btn.innerHTML = `
          <svg class="ic up-emoji"><use href="#i-${{ startLevel: 'lv', speed: 'speed', magnet: 'magnet' }[up.id]}"/></svg>
          <span class="up-name">${up.name}</span>
          <span class="up-lv">Lv.${curLv}</span>
          <span class="up-cost">${isMax ? 'MAX' : `<svg class="ic"><use href="#i-coin"/></svg>${cost}`}</span>
        `;
        if (canBuy) {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.progress.coins -= cost;
            this.progress.upgrades[up.id] = curLv + 1;
            saveProgress(this.progress);
            this.sound.playCoin();
            if (this.state && this.state.mode === 'lobby') {
              const upBoost = 1 + ((this.progress.upgrades.startLevel || 1) - 1) * 0.28;
              const newLv = Math.round(this.state.stage.startLv * upBoost);
              const bonus = Math.max(0, newLv - this.state.stage.startLv);
              this.state.worm.level = newLv;
              this.state.lobbyBonusPreview = bonus;
              const vis = levelToVisuals(newLv, this.state.stage.bossLevel);
              this.state.worm.segmentCount = vis.longSegs;
              this.state.worm.bodyScale = vis.bodyScale;
            }
            this.renderLobbyUI();
          });
        }
        grid.appendChild(btn);
      }
    }

    renderMapScreen() {
      const totalStars = getTotalStars(this.progress);
      document.getElementById('map-star-count').textContent = `${totalStars} / ${MAX_STARS}`;
      const unlockBtn = document.getElementById('btn-unlock-all');
      unlockBtn.textContent = this.progress.unlockAll ? '🔓 모두 열림' : '🔑 모두 열기';
      unlockBtn.classList.toggle('active', this.progress.unlockAll);

      const container = document.getElementById('worlds-container');
      container.innerHTML = '';

      for (const world of this.WG.WORLDS) {
        const worldCard = document.createElement('section');
        worldCard.className = `world-card${world.dark ? ' is-dark' : ''}`;
        worldCard.style.background = `linear-gradient(135deg, ${world.bgGradient[0]}, ${world.bgGradient[1]})`;

        const header = document.createElement('div');
        header.innerHTML = `
          <div class="world-title-row">
            <span class="world-emoji">${world.emoji}</span>
            <div>
              <h3>월드 ${world.id} · ${world.name} (${world.enName})</h3>
              <p>${world.subtitle}</p>
            </div>
          </div>
        `;
        worldCard.appendChild(header);

        const grid = document.createElement('div');
        grid.className = 'stage-grid';

        const stages = this.WG.STAGES.filter((s) => s.worldId === world.id);
        for (const st of stages) {
          const unlocked = isStageUnlocked(this.progress, st.id);
          const earned = this.progress.stars[String(st.id)] || 0;
          const isNext = st.id === this.progress.unlockedStage && !earned;

          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `stage-node ${unlocked ? 'unlocked' : 'locked'} ${isNext ? 'is-next' : ''}`;
          btn.disabled = !unlocked;
          btn.style.setProperty('--accent', world.accentColor);

          const starsHtml = [1, 2, 3].map((n) => `<span class="mini-star ${n <= earned ? 'on' : ''}">★</span>`).join('');
          btn.innerHTML = `
            <span class="stage-num">${unlocked ? st.id : '🔒'}</span>
            <span class="stage-name">${st.title}</span>
            <span class="stage-boss-tag">👹 Lv${st.bossLevel.toLocaleString()}</span>
            <span class="stage-stars">${starsHtml}</span>
          `;
          if (unlocked) {
            btn.addEventListener('click', () => {
              this.sound.playClick();
              this.startStage(st.id);
            });
          }
          grid.appendChild(btn);
        }
        worldCard.appendChild(grid);
        container.appendChild(worldCard);
      }
      const open = container.querySelectorAll('.stage-node.unlocked');
      (container.querySelector('.is-next') || open[open.length - 1])?.scrollIntoView({ block: 'center' });
    }

    renderWardrobeScreen() {
      const skinGrid = document.getElementById('skin-grid');
      const hatGrid = document.getElementById('hat-grid');
      skinGrid.innerHTML = '';
      hatGrid.innerHTML = '';

      for (const skin of this.WG.SKINS) {
        const unlocked = isSkinUnlocked(this.progress, skin);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `wardrobe-item ${this.progress.skinId === skin.id ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
        btn.disabled = !unlocked;
        btn.innerHTML = `
          <canvas class="item-pic" width="264" height="198"></canvas>
          <span class="item-name">${skin.name}</span>
          <span class="item-status">${unlocked ? (this.progress.skinId === skin.id ? '장착 중 ✓' : '선택') : `🔒 ${skin.unlockStage}단계`}</span>
        `;
        if (unlocked) {
          btn.addEventListener('click', () => {
            this.sound.playClick();
            this.progress.skinId = skin.id;
            saveProgress(this.progress);
            if (this.state) this.state.skinId = skin.id;
            this.renderWardrobeScreen();
          });
        }
        this.takePhoto(btn.querySelector('canvas'), skin);
        skinGrid.appendChild(btn);
      }

      const totalStars = getTotalStars(this.progress);
      for (const hat of this.WG.HATS) {
        const unlocked = isHatUnlocked(this.progress, hat);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `wardrobe-item ${this.progress.hatId === hat.id ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
        btn.disabled = !unlocked;
        btn.innerHTML = `
          <span class="item-emoji">${hat.emoji}</span>
          <span class="item-name">${hat.name}</span>
          <span class="item-status">${unlocked ? (this.progress.hatId === hat.id ? '장착 ✓' : '선택') : `🔒 ⭐ ${totalStars}/${hat.unlockStars}`}</span>
        `;
        if (unlocked) {
          btn.addEventListener('click', () => {
            this.sound.playClick();
            this.progress.hatId = hat.id;
            saveProgress(this.progress);
            if (this.state) this.state.hatId = hat.id;
            this.renderWardrobeScreen();
          });
        }
        hatGrid.appendChild(btn);
      }
    }

    takePhoto(canvas, look) {
      const key = `${look.pattern}|${look.colors.join()}|${look.spikeColor}`;
      const put = (pic) => {
        const ctx = canvas.getContext('2d');
        const k = Math.max(canvas.width / pic.width, canvas.height / pic.height);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(pic, (canvas.width - pic.width * k) / 2, (canvas.height - pic.height * k) / 2, pic.width * k, pic.height * k);
      };
      if (this.photos.has(key)) return put(this.photos.get(key));
      this.photoQueue.push(() => {
        if (!this.photos.has(key)) {
          const pic = document.createElement('canvas');
          pic.width = 264;
          pic.height = 198;
          this.renderer.drawPortrait(pic, look, 'photo');
          this.photos.set(key, pic);
        }
        put(this.photos.get(key));
      });
    }

    buildStageState(stageId, initialMode) {
      const stage = this.WG.ensureStageLayout(this.WG.STAGES.find((s) => s.id === stageId) || this.WG.STAGES[0]);
      const world = stage.world;
      document.body.style.background = world.groundColor;

      const upBoost = 1 + ((this.progress.upgrades.startLevel || 1) - 1) * 0.28;
      const startLv = Math.round(stage.startLv * upBoost);
      const vis = levelToVisuals(startLv, stage.bossLevel);
      const initTrail = [];
      for (let i = 0; i <= 420; i++) initTrail.push({ x: -i * 0.11, z: Math.sin(i * 0.16) * 0.35 });

      const bossAngle = Math.random() * Math.PI * 2;
      const bossDist = 150;
      const bossScale = 2.15;
      const bossSegs = 36;
      const boss = {
        name: world.bossName,
        colors: world.bossColors,
        pattern: world.bossPattern,
        alive: true,
        level: stage.bossLevel,
        x: Math.cos(bossAngle) * bossDist,
        z: Math.sin(bossAngle) * bossDist,
        angle: bossAngle + Math.PI / 2,
        targetAngle: bossAngle + Math.PI / 2,
        speed: stage.baseSpeed * 0.62,
        bodyScale: bossScale,
        segCount: bossSegs,
        maxSegCount: bossSegs,
        aiTimer: 0.4,
        roarTimer: 0,
        trail: [],
        segments: []
      };
      boss.trail = straightTrail(boss.x, boss.z, boss.angle, bossSegs * 0.54 * bossScale + 3);
      sampleTrailSegments(boss.trail, bossSegs, 0.54 * bossScale, boss.segments);

      const st = {
        stage,
        ease: easeFor(stage.id),
        shieldRegenTimer: 0,
        skinId: this.progress.skinId,
        hatId: this.progress.hatId,
        mode: initialMode, // 'lobby' | 'playing' | 'paused' | 'boostModal' | 'clear'
        bossPhase: false,
        bossClashProgress: 0,
        bossClashTimer: 0,
        bossBannerTimer: 0,
        bossBannerText: '',
        huntTimeLeft: stage.huntSeconds,
        elapsedPlayTime: 0,
        lastSpurt: false,
        boostChanceDone: false,
        boostAlarmTimer: 0,
        pendingSkillKind: 'ice',
        activeSkill: null, // { kind: 'ice' | 'flame', shotsLeft, cooldown }
        boss,
        worldZoom: 1.0,
        milestoneStep: 0,
        nextMilestoneLv: Math.round(startLv * 1.9),
        milestoneBanner: null,
        lobbyBonusPreview: Math.max(0, startLv - stage.startLv),
        worm: {
          x: 0,
          z: 0,
          angle: 0,
          targetAngle: 0,
          speedNow: 0,
          level: startLv,
          segmentCount: vis.longSegs,
          bodyScale: vis.bodyScale,
          biteTimer: 0,
          chompSwell: 0,
          gulpWaves: [],
          maw: 0,
          jaw: 0,
          jawLock: 0,
          foodNear: 0,
          squash: 0,
          squashV: 0,
          lvPop: 0,
          eatGlowTimer: 0,
          trail: initTrail,
          segments: sampleTrailSegments(initTrail, vis.longSegs, BODY_GAP * vis.bodyScale)
        },
        gainAcc: 0,
        floatAcc: 0,
        floatBig: false,
        floatTimer: 0,
        shieldCharges: 3,
        shieldTimer: 6.0,
        magnetBoostTimer: 0,
        speedPadTimer: 0,
        kills: 0,
        comboCount: 0,
        comboTimer: 0,
        feverGauge: 0,
        feverTimer: 0,
        hitStopTimer: 0,
        pace: 1,
        hitStopCooldown: 0,
        slowTimer: 0,
        slowScale: 1,
        slowCooldown: 0,
        trauma: 0,
        camPunch: 0,
        impactFlash: 0,
        hurtFlash: 0,
        threat: 0,
        heartbeatTimer: 0,
        chaseMusicTimer: 0,
        knockTimer: 0,
        knockX: 0,
        knockZ: 0,
        earnedCoins: 0,
        foods: [],
        pickups: [],
        projectiles: [],
        meteors: [],
        debris: [],
        splatters: [],
        shockwaves: [],
        suckChunks: [],
        chompCallouts: [],
        fxQueue: [],
        devours: [],
        jawSnaps: [],
        biteFocus: null,
        focusCooldown: 0,
        burpCooldown: 6,
        camKick: 0,
        event: null,
        eventCooldown: 16.5,
        eventOrder: (stage.id > 3 ? ['gold', 'giant', 'swarm', 'meteor'] : ['gold', 'swarm']).sort(() => Math.random() - 0.5),
        banner: null,
        zoneUsed: new Map(),
        zoneTimer: 0,
        boostEnergy: 100,
        boostLocked: false,
        boostHeld: false,
        dashActive: false,
        dashButton: false,
        boosting: false,
        boostPuffTimer: 0,
        invincibleTimer: 0,
        blinkInvincible: false,
        rankUpdateTimer: 0,
        foodTimer: 0,
        rivalStreamTimer: 0,
        rankInfo: { rank: 1, total: stage.rivalCount + 1, top3: [] },
        touchActive: false,
        touchTarget: null,
        thumbRing: { active: false, originX: 0, originY: 0, knobX: 0, knobY: 0, maxR: 52 },
        rivals: [],
        particles: [],
        floatingTexts: [],
        stats: { maxCombo: 0, nearMiss: 0, fevers: 0, events: 0, hits: 0, rescues: 0, zones: 0 }
      };

      this.state = st;
      for (let i = 0; i < stage.rivalCount; i++) st.rivals.push(this.createRival(i));
      this.streamFoods(true);
      this.streamPickups();
      this.updateLeaderboard();
      this.fitBoardCanvas();
    }

    wantsMusic() {
      return Boolean(this.state) && ['lobby', 'playing', 'boostModal'].includes(this.state.mode);
    }

    enterLobby(stageId) {
      this.hideModals();
      this.sound.stopBgm();
      this.buildStageState(stageId, 'lobby');
      this.sound.setBgmWorld(this.state.stage.world.id);
      this.sound.setBgmLevel(4);
      if (this.sound.ctx) this.sound.keepBgm();
      this.showOverlayView('lobby');
    }

    beginPlayFromLobby() {
      if (!this.state) return;
      this.state.mode = 'playing';
      this.state.elapsedPlayTime = 0;
      this.state.invincibleTimer = 1.6;
      this.state.shieldTimer = 8.0;
      this.hudCache = {};
      this.playHud.classList.remove('boss-cinema');
      document.getElementById('start-boosters').classList.remove('hidden');
      document.querySelectorAll('[data-booster]').forEach((b) => b.classList.remove('hidden'));
      this.sound.setBgmWorld(this.state.stage.world.id);
      this.sound.setBgmLevel(0);
      if (this.sound.bgmEnabled) this.sound.startBgm();
      this.showOverlayView('play');
      this.updatePlayHUD();
      this.updateActionHUD();
    }

    startStage(stageId) {
      this.hideModals();
      this.buildStageState(stageId, 'playing');
      this.beginPlayFromLobby();
    }

    fitBoardCanvas() {
      if (!this.state || !this.renderer) return;
      this.renderer.resizeForStage(this.state.stage, Math.max(300, window.innerWidth), Math.max(260, window.innerHeight));
    }

    viewRadius() {
      return (this.renderer && this.renderer.viewR) || 30;
    }

    activeRadius() {
      return this.viewRadius() * 1.2 + 50;
    }

    clampToArena(x, z, margin) {
      const maxR = this.state.stage.radius - margin;
      const d = Math.hypot(x, z);
      return d > maxR ? { x: (x / d) * maxR, z: (z / d) * maxR } : { x, z };
    }

    pointAhead(minD, maxD, spread = 2.2) {
      const w = this.state.worm;
      const a = w.angle + (Math.random() + Math.random() - 1) * spread;
      const d = minD + Math.random() * (maxD - minD);
      return this.clampToArena(w.x + Math.cos(a) * d, w.z + Math.sin(a) * d, 8 + Math.random() * 14);
    }

    streamFoods(initial = false) {
      const st = this.state;
      if (st.bossPhase) return;
      const w = st.worm;
      const viewR = this.viewRadius();
      const R = Math.min(98, Math.max(62, viewR * 1.3 + 8));
      const want = Math.min(540, Math.round(FOOD_DENSITY * Math.PI * R * R));
      const farSq = (R + 10) ** 2;
      let count = 0;
      for (let i = st.foods.length - 1; i >= 0; i--) {
        const f = st.foods[i];
        const dSq = (f.x - w.x) ** 2 + (f.z - w.z) ** 2;
        if (f.stream) {
          if (dSq > farSq) this.placeStreamFood(f, viewR * 1.05, R, false);
          count++;
        } else if (dSq > 135 * 135 || st.elapsedPlayTime - f.born > 18) {
          st.foods.splice(i, 1);
        }
      }
      while (count < want) {
        st.foods.push(this.placeStreamFood({ id: this.nextEntityId++, stream: true }, viewR * 1.05, R, initial));
        count++;
      }
    }

    placeStreamFood(f, minD, maxD, anywhere) {
      const st = this.state;
      let pt;
      if (anywhere) {
        const a = Math.random() * Math.PI * 2;
        const d = 4 + Math.sqrt(Math.random()) * (maxD - 4);
        pt = this.clampToArena(st.worm.x + Math.cos(a) * d, st.worm.z + Math.sin(a) * d, 8);
      } else {
        pt = this.pointAhead(minD, maxD);
      }
      const inFeast = st.stage.zones.some((zn) => zn.type === 'feast' && Math.hypot(zn.x - pt.x, zn.z - pt.z) < zn.r);
      const base = st.stage.bossLevel * GROWTH.pellet;
      const r = Math.random();
      f.x = pt.x;
      f.z = pt.z;
      f.color = PELLET_COLORS[Math.floor(Math.random() * PELLET_COLORS.length)];
      if (r < (inFeast ? 0.36 : 0.03)) {
        f.kind = SWIRL_KINDS[Math.floor(Math.random() * SWIRL_KINDS.length)];
        f.mega = true;
        f.value = base * 5;
      } else if (r < (inFeast ? 0.5 : 0.13)) {
        f.kind = 'dragonOrb';
        f.mega = false;
        f.value = base * 3;
      } else {
        f.kind = 'pellet';
        f.mega = false;
        f.value = base;
      }
      return f;
    }

    dropOrb(x, z, kind, value, mega = false) {
      const st = this.state;
      if (st.foods.length > 900) return;
      const pt = this.clampToArena(x, z, 4);
      st.foods.push({ id: this.nextEntityId++, x: pt.x, z: pt.z, kind, mega, value, born: st.elapsedPlayTime });
    }

    streamPickups() {
      const st = this.state;
      if (st.bossPhase) return;
      const w = st.worm;
      for (let i = st.pickups.length - 1; i >= 0; i--) {
        if (Math.hypot(st.pickups[i].x - w.x, st.pickups[i].z - w.z) > 125) st.pickups.splice(i, 1);
      }
      while (st.pickups.length < 5) {
        const pt = this.pointAhead(36, 105, 3.1);
        st.pickups.push({ id: this.nextEntityId++, x: pt.x, z: pt.z, kind: Math.random() < 0.55 ? 'shield' : 'magnet' });
      }
    }

    rollRivalLevel() {
      const st = this.state;
      const p = st.worm.level;
      const r = Math.random();
      let mult;
      const prey = st.ease.preyShare;
      if (r < prey) mult = 0.2 + Math.random() * 0.6;
      else if (r < prey + (1 - prey) * 0.7) mult = 1.1 + Math.random() * 0.5;
      else mult = 1.75 + Math.random() * 0.9;
      return Math.max(2, Math.min(Math.round(st.stage.bossLevel * 0.95), Math.round(p * mult)));
    }

    createRival(index) {
      const st = this.state;
      const stage = st.stage;
      const style = RIVAL_STYLES[index % RIVAL_STYLES.length];
      const rv = {
        id: this.nextEntityId++,
        name: RIVAL_NAMES[index % RIVAL_NAMES.length],
        styleKey: index % RIVAL_STYLES.length,
        colors: style.colors,
        pattern: style.pattern,
        spikeColor: style.spike,
        splatterColor: style.splatter,
        speed: stage.baseSpeed * (0.68 + (index % 4) * 0.05),
        segments: []
      };
      const near = index < 15;
      const a = (index / 15) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const d = near ? 19 + (index % 5) * 11 + Math.random() * 6 : 110 + Math.sqrt(Math.random()) * (stage.radius - 130);
      const level = near && index % 5 < 3
        ? Math.max(2, Math.round(st.worm.level * (0.25 + Math.random() * 0.45)))
        : this.rollRivalLevel();
      this.placeRival(rv, Math.cos(a) * d, Math.sin(a) * d, Math.random() * Math.PI * 2, level);
      return rv;
    }

    placeRival(rv, x, z, angle, level) {
      const vis = levelToVisuals(level, this.state.stage.bossLevel);
      Object.assign(rv, {
        alive: true, isLeader: false, respawnTimer: 0, biteTimer: 0, frozenTimer: 0,
        x, z, angle, targetAngle: angle, aiTimer: Math.random() * 0.3, level,
        segCount: vis.segCount, bodyScale: vis.bodyScale,
        mode: 'roam', modeTimer: 0, lungeCd: 1 + Math.random() * 2.5, fleeCd: Math.random() * 2,
        lungeMin: 99, lungeHit: false, hunter: false, far: false
      });
      rv.trail = straightTrail(x, z, angle, (vis.segCount + 4) * 0.46 * vis.bodyScale);
      sampleTrailSegments(rv.trail, vis.segCount, 0.46 * vis.bodyScale, rv.segments);
    }

    growRival(rv, amount) {
      const cap = this.state.stage.bossLevel * 0.95;
      if (rv.level >= cap) return;
      rv.level = Math.round(Math.min(cap, rv.level + Math.max(1, amount)));
      const vis = levelToVisuals(rv.level, this.state.stage.bossLevel);
      rv.segCount = vis.segCount;
      rv.bodyScale = vis.bodyScale;
    }

    streamRivals() {
      const st = this.state;
      const w = st.worm;
      const ringMin = Math.max(44, this.viewRadius() * 1.15);
      const ringMax = ringMin + 32;
      const target = 15 + Math.round(Math.min(1, st.stage.id / 50) * 5);
      const spare = [];
      let near = 0;
      for (let i = st.rivals.length - 1; i >= 0; i--) {
        const rv = st.rivals[i];
        const d = Math.hypot(rv.x - w.x, rv.z - w.z);
        if (rv.temp) {
          if (!rv.alive || d > 150) st.rivals.splice(i, 1);
        } else if (!rv.alive) {
          if (rv.respawnTimer <= 0) spare.push(rv);
        } else if (d < ringMax + 8) {
          near++;
        } else if (d > ringMax + 45 && !rv.hunter) {
          spare.push(rv);
        }
      }
      while (near < target && spare.length > 0) {
        const rv = spare.splice(Math.floor(Math.random() * spare.length), 1)[0];
        const pt = this.pointAhead(ringMin, ringMax, 2.6);
        const face = Math.atan2(w.z - pt.z, w.x - pt.x) + (Math.random() - 0.5) * 1.6;
        this.placeRival(rv, pt.x, pt.z, face, this.rollRivalLevel());
        near++;
      }
    }

    spawnTempRival(x, z, angle, level, extra = {}) {
      const st = this.state;
      const idx = Math.floor(Math.random() * RIVAL_STYLES.length);
      const style = RIVAL_STYLES[idx];
      const rv = {
        id: this.nextEntityId++, temp: true, name: extra.name || RIVAL_NAMES[Math.floor(Math.random() * RIVAL_NAMES.length)],
        styleKey: idx, colors: style.colors, pattern: style.pattern, spikeColor: style.spike,
        splatterColor: style.splatter,
        speed: st.stage.baseSpeed * (extra.speedMul || 0.62), segments: []
      };
      const pt = this.clampToArena(x, z, 6);
      this.placeRival(rv, pt.x, pt.z, angle, Math.max(1, Math.round(level)));
      if (extra.hunter) rv.hunter = true;
      if (extra.baby) rv.baby = true;
      st.rivals.push(rv);
      return rv;
    }

    addTrauma(v) {
      this.state.trauma = Math.min(1, this.state.trauma + v);
    }

    hitStop(sec) {
      const st = this.state;
      if (st.hitStopCooldown > 0) return;
      st.hitStopTimer = sec;
      st.hitStopCooldown = st.bossPhase ? 0.24 : 0.9;
    }

    flowPace(realDt) {
      const st = this.state;
      let goal = 1;
      if (st.slowTimer > 0) goal = st.slowScale;
      if (st.hitStopTimer > 0) goal = Math.min(goal, 0.55);
      st.slowTimer = Math.max(0, st.slowTimer - realDt);
      st.hitStopTimer = Math.max(0, st.hitStopTimer - realDt);
      st.pace += (goal - st.pace) * (1 - Math.exp(-realDt * (goal < st.pace ? 30 : 13)));
      if (Math.abs(goal - st.pace) < 0.01) st.pace = goal;
      return st.pace;
    }

    slowMo(sec, scale) {
      const st = this.state;
      if (st.slowCooldown > 0 && st.mode === 'playing') return;
      st.slowTimer = sec;
      st.slowScale = scale;
      st.slowCooldown = sec + 2.6;
    }

    haptic(ms) {
      if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(ms);
    }

    showBanner(icon, title, sub, color, sec = 1.9) {
      this.state.banner = { icon, title, sub, color, timer: sec, maxTimer: sec };
      this.state.milestoneBanner = null;
    }

    addCallout(wx, wz, text, subText, color, size = 26, life = 0.9) {
      const st = this.state;
      if (!this.renderer) return;
      const sc = this.renderer.worldToScreen(wx, wz, 1.4);
      const head = this.renderer.worldToScreen(st.worm.x, st.worm.z, 1.7 * st.worm.bodyScale);
      let y = sc.y - 34;
      if (Math.abs(sc.x - head.x) < 130 && y > head.y - 112 && y < head.y + 50) y = head.y - 112;
      st.chompCallouts.push({ x: sc.x, y, text, subText, color, size, rot: (Math.random() - 0.5) * 0.18, life, maxLife: life });
      if (st.chompCallouts.length > 3) st.chompCallouts.shift();
    }

    addShockwave(wx, wz, startR, maxR, color, lineWidth, life, starburst = false) {
      const st = this.state;
      st.shockwaves.push({ wx, wz, startR, maxR, color, lineWidth, starburst, rot: Math.random() * Math.PI, life, maxLife: life });
      if (st.shockwaves.length > 14) st.shockwaves.shift();
    }

    spawnDebris(wx, wz, colors, count, power = 1, dir = null) {
      const st = this.state;
      const n = Math.min(count, DEBRIS_CAP - st.debris.length);
      for (let i = 0; i < n; i++) {
        const a = dir == null ? Math.random() * Math.PI * 2 : dir + (Math.random() - 0.5) * 2;
        const spd = (4 + Math.random() * 13) * power;
        const life = 0.75 + Math.random() * 0.6;
        st.debris.push({
          x: wx + (Math.random() - 0.5), y: 0.6 + Math.random() * 0.8, z: wz + (Math.random() - 0.5),
          vx: Math.cos(a) * spd, vy: (6 + Math.random() * 11) * Math.sqrt(power), vz: Math.sin(a) * spd,
          size: (0.24 + Math.random() * 0.42) * (0.7 + power * 0.4),
          rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 16,
          color: colors[i % colors.length], life, maxLife: life
        });
      }
    }

    spawnSplatter(wx, wz, color, scale = 1.0) {
      const st = this.state;
      st.splatters.unshift({
        x: wx + (Math.random() - 0.5) * 1.2,
        z: wz + (Math.random() - 0.5) * 1.2,
        color,
        size: (5.2 + Math.random() * 3.8) * Math.max(0.75, scale),
        rot: Math.random() * Math.PI * 2,
        age: 0,
        life: 14,
        maxLife: 14
      });
      if (st.splatters.length > 42) st.splatters.length = 42;
    }

    spawnBurstAtWorld(wx, wz, color, count, shape = 'circle', out = 0) {
      const st = this.state;
      const n = Math.min(count, PARTICLE_CAP - st.particles.length);
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const spd = shape === 'puff' ? (40 + Math.random() * 110) : (70 + Math.random() * (shape === 'drop' ? 330 : 190));
        st.particles.push({
          wx, wz, ox: Math.cos(a) * out * 14, oy: Math.sin(a) * out * 14,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - (shape === 'puff' ? 12 : 24),
          size: shape === 'puff' ? (9 + Math.random() * 13) : (shape === 'drop' ? 5 + Math.random() ** 2 * 15 : 4 + Math.random() * 4.5),
          color, shape,
          rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 8,
          life: shape === 'puff' ? (0.35 + Math.random() * 0.3) : (shape === 'drop' ? 0.5 + Math.random() * 0.4 : 0.45 + Math.random() * 0.35),
          maxLife: 0.8
        });
      }
    }

    addFloatingWordAtWorld(wx, wz, text, color, size = 18) {
      if (!this.renderer) return;
      const sc = this.renderer.worldToScreen(wx, wz, 1.15);
      this.state.floatingTexts.push({ x: sc.x, y: sc.y, text, color, size, life: 0.75, maxLife: 0.75 });
      if (this.state.floatingTexts.length > 9) this.state.floatingTexts.shift();
    }

    addPlayerLevel(amount, big = false) {
      const st = this.state;
      const w = st.worm;
      const boss = st.stage.bossLevel;
      let v = amount * (st.lastSpurt ? 1.6 : 1);
      if (!st.bossPhase && w.level > boss) v *= Math.pow(boss / w.level, 5);
      st.gainAcc += v;
      const gain = Math.floor(st.gainAcc);
      w.eatGlowTimer = 0.35;
      if (gain < 1) return;
      st.gainAcc -= gain;
      this.setPlayerLevel(w.level + gain);
      st.floatAcc += gain;
      st.floatBig = st.floatBig || big;

      if (!st.bossPhase && w.level >= st.nextMilestoneLv) {
        st.milestoneStep++;
        const isWorld = st.milestoneStep % 2 === 1;
        if (!st.banner) {
          st.milestoneBanner = { line1: 'BIGGER', line2: isWorld ? 'WORLD!' : 'SNAKE!', line2Color: isWorld ? '#FF4FD8' : '#33B5FF', timer: 1.55 };
        }
        if (isWorld) st.worldZoom = Math.min(1.36, st.worldZoom + 0.12);
        st.nextMilestoneLv = Math.round(w.level * 1.7);
        w.chompSwell = 1;
        this.addTrauma(0.25);
        this.sound.playPowerup();
        this.addShockwave(w.x, w.z, 20, 170, '#FFFFFF', 7, 0.5);
        this.spawnBurstAtWorld(w.x, w.z, '#40E84B', 12, 'rect');
        this.spawnBurstAtWorld(w.x, w.z, isWorld ? '#FF4FD8' : '#33B5FF', 12, 'rect');
      }
    }

    setPlayerLevel(level) {
      const st = this.state;
      const w = st.worm;
      w.level = Math.max(1, Math.round(level));
      const vis = levelToVisuals(w.level, st.stage.bossLevel);
      w.segmentCount = vis.longSegs;
      w.bodyScale = vis.bodyScale;
    }

    addFever(v) {
      const st = this.state;
      if (st.feverTimer > 0 || st.bossPhase) return;
      st.feverGauge = Math.min(100, st.feverGauge + v);
      if (st.feverGauge >= 100) this.startFever();
    }

    startFever() {
      const st = this.state;
      const w = st.worm;
      st.feverGauge = 0;
      st.feverTimer = FEVER.seconds;
      st.feverMax = FEVER.seconds;
      st.stats.fevers++;
      st.boostEnergy = 100;
      st.boostLocked = false;
      this.showBanner('🔥', 'FEVER!!', '큰 뱀도 전부 삼킨다!', '#FF4FD8', 1.7);
      this.slowMo(0.3, 0.6);
      this.addTrauma(0.6);
      st.camPunch = 1;
      w.chompSwell = 1;
      this.sound.playFever();
      this.haptic(60);
      this.addShockwave(w.x, w.z, 20, 260, '#FFE03D', 14, 0.6, true);
      this.addShockwave(w.x, w.z, 10, 190, '#FF4FD8', 9, 0.5);
      this.spawnDebris(w.x, w.z, RAINBOW, 34, 1.3);
    }

    canEat(rv) {
      const st = this.state;
      return rv.frozenTimer > 0 || rv.level < st.worm.level * (st.feverTimer > 0 ? FEVER.eatRatio : 1);
    }

    devourEnemy(victim, killer, isPlayerKill) {
      const st = this.state;
      const w = st.worm;
      victim.alive = false;
      victim.isLeader = false;
      victim.respawnTimer = 1.5 + Math.random() * 1.5;
      const color = victim.splatterColor || '#FF2E55';
      const nearPlayer = Math.hypot(victim.x - w.x, victim.z - w.z) < this.viewRadius() + 24;
      if (nearPlayer) {
        if (!isPlayerKill) this.spawnSplatter(victim.x, victim.z, color, victim.bodyScale * 1.25);
        const mid = victim.segments[Math.floor(victim.segments.length * 0.45)];
        if (mid) this.spawnSplatter(mid.x, mid.z, color, victim.bodyScale * 0.9);
      }

      const worth = isPlayerKill ? Math.min(victim.level, w.level * 1.5) : victim.level;
      const swirlKind = SWIRL_KINDS[victim.id % SWIRL_KINDS.length];
      const victimBody = [{ x: victim.x, z: victim.z }, ...victim.segments.map((p) => ({ x: p.x, z: p.z }))];
      const orbCount = Math.min(14, Math.max(4, Math.ceil(victim.segCount * 0.4)));
      const dropOrbs = () => {
        for (let k = 0; k < orbCount; k++) {
          const seg = victimBody[Math.floor((k / orbCount) * victimBody.length)];
          this.dropOrb(seg.x + (Math.random() - 0.5) * 0.8, seg.z + (Math.random() - 0.5) * 0.8, swirlKind, (worth * GROWTH.orbShare) / orbCount, k % 3 === 0);
        }
      };
      if (nearPlayer && !isPlayerKill) dropOrbs();

      if (!isPlayerKill) {
        if (killer) {
          killer.biteTimer = 0.42;
          this.growRival(killer, victim.level * 0.22);
        }
        if (nearPlayer) this.spawnDebris(victim.x, victim.z, victim.colors, 8, 0.7);
        return;
      }

      st.kills++;
      st.comboCount = st.comboTimer > 0 ? st.comboCount + 1 : 1;
      st.comboTimer = COMBO_SECONDS;
      st.stats.maxCombo = Math.max(st.stats.maxCombo, st.comboCount);
      const fever = st.feverTimer > 0;
      const dashing = st.boosting || st.speedPadTimer > 0;
      const power = Math.min(1, Math.max(0.15, worth / w.level) + (dashing ? 0.12 : 0));
      const heading = Math.atan2(victim.z - w.z, victim.x - w.x);

      const hold = 0.05 + power * 0.06;
      if (power > 0.45) this.hitStop(hold);
      st.camPunch = Math.max(st.camPunch, 0.35 + power * 0.65);
      w.jaw = Math.max(w.jaw, 0.95);
      w.jawLock = 0;
      w.eatGlowTimer = 0.72;
      if (power > 0.22) this.snapJaws(victim.x, victim.z, power, hold / 0.3 + 0.08);

      const c = st.comboCount;
      const giant = victim.level > w.level;
      const text = giant ? '거물 사냥!'
        : c >= 10 ? 'GODLIKE!'
          : c >= 7 ? `${c}x RAMPAGE!`
            : c >= 4 ? `${c}x ULTRA!`
              : c === 3 ? '3x MEGA!'
                : c === 2 ? '2x CHOMP!'
                  : dashing ? '돌진 꿀꺽!' : BITE_WORDS[st.kills % BITE_WORDS.length];
      const textColor = giant ? '#FFB703' : (c >= 7 ? '#FF3B5C' : (c >= 3 ? '#FF4FD8' : (c === 2 ? '#40E84B' : '#FFE03D')));

      st.earnedCoins += Math.max(12, Math.min(95, Math.round(victim.level * 0.06) + 12));
      const gain = worth * GROWTH.killShare * (1 + 0.08 * Math.min(6, c - 1)) * (giant ? 1.4 : 1);
      st.boostEnergy = Math.min(100, st.boostEnergy + 14);
      if (fever) st.feverTimer = Math.min(st.feverMax, st.feverTimer + 0.45);
      else this.addFever(FEVER.perKill + power * 8 + Math.min(4, c - 1) * 2);
      if (st.kills % 8 === 0 && st.shieldCharges < 3) {
        st.shieldCharges++;
        st.shieldTimer = 6;
        this.addFloatingWordAtWorld(w.x, w.z, '🛡️ 방어막 회복!', '#74E8FF', 21);
      }

      this.startSwallow(victim, victimBody, power, hold, {
        onSnap: () => {
          this.addPlayerLevel(gain, true);
          this.addTrauma(0.2 + power * 0.42);
          if (giant || c % 5 === 0) this.slowMo(0.2, 0.62);
          this.haptic(Math.round(12 + power * 40));
          this.spawnSplatter(victim.x, victim.z, color, victim.bodyScale * 1.5);
          this.addShockwave(victim.x, victim.z, 10, 50 + power * 80, '#FFFFFF', 4 + power * 5, 0.24, power > 0.4);
          this.spawnDebris(victim.x, victim.z, [...victim.colors, '#FFFFFF'], Math.round(5 + power * 11), 0.8 + power * 0.5, heading);
          this.spawnBurstAtWorld(victim.x, victim.z, '#FFFFFF', Math.round(4 + power * 5), 'puff', 2.6);
          this.spawnBurstAtWorld(victim.x, victim.z, color, Math.round(6 + power * 8), 'circle', 2.4);
          this.sound.playBite(power);
        },
        onBall: (n) => this.addPlayerLevel((worth * GROWTH.orbShare * 0.85) / n, true),
        onGulp: () => {
          if (c >= 3 || giant) this.addCallout(w.x, w.z, text, '', textColor, 24 + Math.min(8, c) + power * 3);
          this.finishGulp(color, victim.colors, power, c);
        }
      });
    }

    snapJaws(wx, wz, power, life) {
      const st = this.state;
      st.jawSnaps.push({ wx, wz, power, rot: (Math.random() - 0.5) * 0.4, life, maxLife: life });
      if (st.jawSnaps.length > 3) st.jawSnaps.shift();
      if (power > 0.45 && st.focusCooldown <= 0) {
        st.biteFocus = { wx, wz, power, rot: Math.random() * 6, life: 0.24, maxLife: 0.24 };
        st.focusCooldown = 0.55;
      }
    }

    startSwallow(victim, body, power, hold, acts, opts = {}) {
      const st = this.state;
      const w = st.worm;
      if (st.devours.length >= 6) {
        acts.onSnap();
        if (acts.onBall) acts.onBall(1);
        acts.onGulp();
        return;
      }
      const n = opts.boss ? 8 : Math.max(3, Math.min(7, Math.round(body.length / 3.2)));
      const balls = [];
      for (let i = 0; i < n; i++) {
        const p = body[Math.min(body.length - 1, Math.round(((i + 0.5) / n) * (body.length - 1)))];
        balls.push({ hx: p.x, hz: p.z, x: p.x, z: p.z, y: 0, s: 0, yaw: Math.random() * 6 });
      }
      balls.sort((a, b) => Math.hypot(a.hx - w.x, a.hz - w.z) - Math.hypot(b.hx - w.x, b.hz - w.z));
      const beat = opts.beat || 0.062 + power * 0.016;
      balls.forEach((b, i) => { b.at = hold + 0.13 + i * beat; });
      st.devours.push({
        id: `swallow_${this.nextEntityId++}`, boss: Boolean(opts.boss), realTime: Boolean(opts.boss),
        styleKey: victim.styleKey, colors: victim.colors, pattern: victim.pattern, spikeColor: victim.spikeColor,
        x: victim.x, z: victim.z, angle: victim.angle, bodyScale: victim.bodyScale, chompSwell: 0, gulpWaves: [],
        segments: body.slice(1), balls, count: n, eaten: 0, snapped: false, t: 0, hold, power, acts
      });
    }

    snapShut(sec, swell, squash) {
      const w = this.state.worm;
      w.jaw = 0;
      w.jawLock = sec;
      w.chompSwell = Math.max(w.chompSwell, swell);
      w.squashV += squash;
    }

    updateSwallows(dt, realDt) {
      const st = this.state;
      const w = st.worm;
      const FLY = 0.15;
      for (let n = st.devours.length - 1; n >= 0; n--) {
        const d = st.devours[n];
        d.t += d.realTime ? realDt : dt;
        if (d.t < d.hold) continue;
        if (!d.snapped) {
          d.snapped = true;
          this.snapShut(0.06, 0.75 + d.power * 0.25, 9 + d.power * 9);
          d.acts.onSnap();
        }
        const mx = w.x + Math.cos(w.angle) * 1.1 * w.bodyScale;
        const mz = w.z + Math.sin(w.angle) * 1.1 * w.bodyScale;
        for (const b of d.balls) {
          if (b.gone) continue;
          const born = Math.min(1, (d.t - d.hold) / 0.11);
          const fly = Math.max(0, Math.min(1, (d.t - b.at + FLY) / FLY));
          b.s = (born < 0.7 ? (born / 0.7) * 1.3 : 1.3 - ((born - 0.7) / 0.3) * 0.3) * (1 - fly * 0.35);
          b.x = b.hx + (mx - b.hx) * fly * fly;
          b.z = b.hz + (mz - b.hz) * fly * fly;
          b.y = Math.sin(born * Math.PI) * 0.7 + Math.sin(fly * Math.PI) * 0.9;
          if (fly < 1) continue;
          b.gone = true;
          d.eaten++;
          this.snapShut(0.022, 0.4 + d.power * 0.25, 5 + d.power * 4);
          w.lvPop = Math.max(w.lvPop, 0.75);
          w.gulpWaves.push({ pos: -0.3, power: 0.4 + d.power * 0.3 });
          this.addTrauma(0.03 + d.power * 0.05);
          this.spawnBurstAtWorld(mx, mz, d.colors[d.eaten % d.colors.length], 2, 'circle');
          this.sound.playNom(d.eaten, d.power);
          if (d.acts.onBall) d.acts.onBall(d.count);
        }
        if (d.eaten >= d.count) {
          st.devours.splice(n, 1);
          d.acts.onGulp();
        }
      }
      while (w.gulpWaves.length > 8) w.gulpWaves.shift();
    }

    updateJaw(realDt) {
      const st = this.state;
      const w = st.worm;
      let goal = 0.03;
      let big = 0;
      if (st.devours.length > 0) {
        big = st.devours.some((d) => d.boss) ? 2.2 : 1;
        goal = st.devours.some((d) => d.t < d.hold) ? 1.15 : 0.85;
      } else if (st.bossPhase) {
        goal = st.mode === 'playing' ? 0.95 : 0.03;
        big = 0.3;
      } else if (st.mode === 'playing') {
        if (st.boosting || st.feverTimer > 0) goal = 0.25;
        if (w.foodNear > 0) goal = 0.42;
        for (const rv of st.rivals) {
          if (!rv.alive || rv.far || !this.canEat(rv)) continue;
          const gap = Math.hypot(rv.x - w.x, rv.z - w.z) - 0.88 * (w.bodyScale + rv.bodyScale);
          if (gap > 6.5 || Math.abs(wrapAngleDiff(Math.atan2(rv.z - w.z, rv.x - w.x), w.angle)) > 1.15) continue;
          const wide = 1 - Math.max(0, gap) / 6.5;
          goal = Math.max(goal, 0.4 + wide * 0.7);
          big = Math.max(big, (rv.baby ? 0.5 : 0.95) * Math.min(1, 0.35 + wide));
        }
      }
      if (w.foodNear > 0) w.foodNear -= realDt;
      if (w.jawLock > 0) w.jawLock -= realDt;
      else w.jaw += (goal - w.jaw) * Math.min(1, realDt * (goal > w.jaw ? 27 : 15));
      w.maw += (big - w.maw) * Math.min(1, realDt * (big > w.maw ? 16 : 9));
    }

    finishGulp(color, colors, power, combo) {
      const st = this.state;
      const w = st.worm;
      this.addTrauma(0.14 + power * 0.34);
      st.camKick = Math.max(st.camKick, 0.3 + power * 0.7);
      st.impactFlash = Math.max(st.impactFlash, 0.08 + power * 0.16);
      w.chompSwell = Math.max(w.chompSwell, 0.7 + power * 0.3);
      w.squashV += 10 + power * 12;
      w.lvPop = 1;
      w.eatGlowTimer = 0.72;
      w.gulpWaves.push({ pos: -0.5, power: 0.9 + power * 0.8, pop: true });
      this.addShockwave(w.x, w.z, 16, 80 + power * 130, color, 6 + power * 8, 0.32 + power * 0.18);
      if (power > 0.35) this.addShockwave(w.x, w.z, 10, 60 + power * 80, '#FFFFFF', 5, 0.28);
      this.spawnDebris(w.x + Math.cos(w.angle) * w.bodyScale, w.z + Math.sin(w.angle) * w.bodyScale, [...colors, '#FFFFFF'], Math.round(6 + power * 20), 0.8 + power * 0.6);
      this.spawnBurstAtWorld(w.x, w.z, color, Math.round(5 + power * 8), 'circle', 2.2);
      if (power > 0.4) this.spawnBurstAtWorld(w.x, w.z, '#FFE03D', 8, 'star', 2.8);
      this.sound.playGulp(combo, power);
      this.haptic(Math.round(10 + power * 30));
      if (st.burpCooldown <= 0 && (power > 0.8 || combo % 5 === 0)) this.burp(0.55);
    }

    burp(delay) {
      const st = this.state;
      const w = st.worm;
      st.burpCooldown = 9;
      st.fxQueue.push({ t: delay, run: () => {
        const mx = w.x + Math.cos(w.angle) * 1.8 * w.bodyScale;
        const mz = w.z + Math.sin(w.angle) * 1.8 * w.bodyScale;
        w.jaw = 0.9;
        w.jawLock = 0.4;
        w.squashV += 8;
        this.spawnBurstAtWorld(mx, mz, '#C8F7A6', 9, 'puff');
        this.addFloatingWordAtWorld(mx, mz, '꺼억~ 💨', '#C8F7A6', 24);
        this.sound.playBurp();
      } });
    }

    takeHit(attacker) {
      const st = this.state;
      const w = st.worm;
      if (st.invincibleTimer > 0 || st.feverTimer > 0) return;
      st.stats.hits++;
      if (attacker.mode) {
        attacker.lungeHit = true;
        attacker.mode = 'tired';
        attacker.modeTimer = 2.4;
        attacker.lungeCd = 7;
        attacker.biteTimer = 0.5;
      }
      const away = Math.atan2(w.z - attacker.z, w.x - attacker.x);
      st.knockTimer = 0.3;
      st.knockX = Math.cos(away) * 26;
      st.knockZ = Math.sin(away) * 26;
      w.angle = away;
      w.targetAngle = away;
      st.touchTarget = null;
      st.hurtFlash = 0.45;
      st.invincibleTimer = 3;
      st.blinkInvincible = true;
      st.shieldRegenTimer = 0;
      this.addTrauma(0.75);
      this.hitStop(0.08);
      this.haptic(90);
      this.sound.playHurt();
      this.addShockwave(w.x, w.z, 14, 150, '#FF3B5C', 9, 0.4);
      this.spawnDebris(w.x, w.z, ['#4DE2FF', '#FFFFFF', '#FFB3C6'], 22, 1);

      st.shieldCharges--;
      if (st.shieldCharges > 0) {
        this.addCallout(w.x, w.z, '으악!', `방어막 ${st.shieldCharges}개 남음`, '#74E8FF', 25);
        return;
      }
      st.stats.rescues++;
      st.shieldCharges = 3;
      st.shieldTimer = 5;
      st.invincibleTimer = 5;
      st.magnetBoostTimer = Math.max(st.magnetBoostTimer, 5);
      st.boostEnergy = 100;
      st.boostLocked = false;
      this.showBanner('🧚', '요정이 구해줬어!', '방어막 가득! 다시 힘내자!', '#74E8FF');
      this.sound.playPowerup();
      this.spawnBurstAtWorld(w.x, w.z, '#FFE03D', 16, 'star');
      this.addShockwave(w.x, w.z, 20, 220, '#74E8FF', 10, 0.6);
    }

    onNearMiss(rv) {
      const st = this.state;
      const w = st.worm;
      st.stats.nearMiss++;
      this.slowMo(0.2, 0.6);
      st.boostEnergy = Math.min(100, st.boostEnergy + 35);
      st.boostLocked = false;
      this.addFever(FEVER.perNearMiss);
      this.addPlayerLevel(w.level * 0.02, true);
      this.sound.playNearMiss();
      this.addCallout(w.x, w.z, '아슬아슬!', '', '#4DE2FF', 26);
      this.addShockwave(w.x, w.z, 10, 90, '#4DE2FF', 6, 0.35);
    }

    updateEvents(dt) {
      const st = this.state;
      if (st.event) {
        st.event.timer -= dt;
        if (st.event.kind === 'giant') this.updateGiantEvent();
        if (st.event && st.event.timer <= 0) st.event = null;
        return;
      }
      if (st.huntTimeLeft < 13 || st.boostAlarmTimer > 0) return;
      st.eventCooldown -= dt;
      if (st.eventCooldown <= 0) {
        st.eventCooldown = 7 + Math.random() * 3;
        const kind = st.eventOrder.shift();
        st.eventOrder.push(kind);
        this.startEvent(kind);
      }
    }

    startEvent(kind) {
      const st = this.state;
      const w = st.worm;
      const boss = st.stage.bossLevel;
      const ahead = (dist) => this.clampToArena(w.x + Math.cos(w.angle) * dist, w.z + Math.sin(w.angle) * dist, 20);
      st.stats.events++;
      st.event = { kind, timer: 8 };
      this.sound.playEvent();

      if (kind === 'gold') {
        const c = ahead(24);
        this.showBanner('🪙', '골드 러시!', '황금 구슬이 쏟아진다!', '#FFB703');
        for (let i = 0; i < 38; i++) {
          const a = i * 0.62;
          const r = 1.5 + i * 0.36;
          this.dropOrb(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, 'swirlGold', boss * 0.0045, i % 4 === 0);
        }
        this.spawnBurstAtWorld(c.x, c.z, '#FFE03D', 20, 'star');
      } else if (kind === 'giant') {
        const pt = this.pointAhead(this.viewRadius() * 1.1, this.viewRadius() * 1.1 + 8, 3.1);
        const level = Math.min(boss * 1.5, w.level * 1.9);
        st.event.timer = 8;
        st.event.rival = this.spawnTempRival(pt.x, pt.z, Math.atan2(w.z - pt.z, w.x - pt.x), level, { hunter: true, name: '왕뱀', speedMul: 0.8 });
        this.showBanner('👹', '왕뱀 습격!', '8초만 도망치면 선물!', '#FF3B5C');
        this.sound.playRoar();
        this.addTrauma(0.5);
      } else if (kind === 'swarm') {
        const c = ahead(this.viewRadius() * 1.1);
        this.showBanner('🐣', '아기뱀 떼!', '한입에 몰아 먹어라!', '#40E84B');
        this.spawnBabies(c.x, c.z, 14, w.angle + Math.PI);
      } else if (kind === 'meteor') {
        this.showBanner('☄️', '별똥별!', '빨간 원을 피해라!', '#FF922B');
        for (let i = 0; i < 7; i++) {
          st.fxQueue.push({ t: 0.9 + i * 0.7, run: () => this.spawnMeteor() });
        }
        st.event.timer = 7;
      }
    }

    updateGiantEvent() {
      const st = this.state;
      const ev = st.event;
      if (ev.rival && !ev.rival.alive) {
        st.event = null;
        this.showBanner('👑', '왕뱀을 삼켰다!', '코인 +150', '#FFB703');
        st.earnedCoins += 150;
      } else if (ev.timer <= 0 && ev.rival) {
        ev.rival.hunter = false;
        st.earnedCoins += 60;
        this.addFever(35);
        this.showBanner('💨', '살아남았다!', '코인 +60 · 피버 충전', '#4DE2FF', 1.6);
        this.sound.playPowerup();
      }
    }

    spawnBabies(x, z, count, angle) {
      const w = this.state.worm;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = 2 + Math.sqrt(Math.random()) * 12;
        this.spawnTempRival(x + Math.cos(a) * d, z + Math.sin(a) * d, angle + (Math.random() - 0.5) * 0.9, w.level * (0.1 + Math.random() * 0.16), { name: '아기뱀', baby: true });
      }
    }

    spawnMeteor() {
      const st = this.state;
      if (st.bossPhase || st.mode !== 'playing') return;
      const w = st.worm;
      const lead = Math.random() < 0.5 ? 1.0 : 0;
      const a = Math.random() * Math.PI * 2;
      const d = 3 + Math.random() * 13;
      const pt = this.clampToArena(
        w.x + Math.cos(w.angle) * w.speedNow * lead + Math.cos(a) * d,
        w.z + Math.sin(w.angle) * w.speedNow * lead + Math.sin(a) * d, 6
      );
      st.meteors.push({ id: this.nextEntityId++, x: pt.x, z: pt.z, r: 4.4, t: 1.6, max: 1.6 });
    }

    updateMeteors(dt) {
      const st = this.state;
      const w = st.worm;
      for (let i = st.meteors.length - 1; i >= 0; i--) {
        const m = st.meteors[i];
        m.t -= dt;
        if (m.t > 0) continue;
        st.meteors.splice(i, 1);
        const dist = Math.hypot(m.x - w.x, m.z - w.z);
        this.sound.playExplosion(dist < 22 ? 0.85 : 0.45);
        this.addTrauma(Math.max(0.12, 0.6 - dist * 0.022));
        this.addShockwave(m.x, m.z, 18, 170, '#FF922B', 12, 0.45, true);
        this.spawnDebris(m.x, m.z, ['#FF922B', '#FFE03D', '#6B4A3A', '#FF5E3A'], 22, 1.25);
        this.spawnBurstAtWorld(m.x, m.z, '#FFFFFF', 9, 'puff');
        this.spawnSplatter(m.x, m.z, '#5A3A2A', 1.5);
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          this.dropOrb(m.x + Math.cos(a) * 3, m.z + Math.sin(a) * 3, 'swirlPurple', st.stage.bossLevel * 0.0045);
        }
        for (const rv of st.rivals) {
          if (rv.alive && !rv.far && Math.hypot(rv.x - m.x, rv.z - m.z) < m.r) this.devourEnemy(rv, null, false);
        }
        if (dist < m.r && st.invincibleTimer <= 0 && st.feverTimer <= 0) {
          const away = Math.atan2(w.z - m.z, w.x - m.x);
          st.knockTimer = 0.4;
          st.knockX = Math.cos(away) * 30;
          st.knockZ = Math.sin(away) * 30;
          st.invincibleTimer = 1.2;
          st.blinkInvincible = true;
          st.hurtFlash = 0.35;
          this.addCallout(w.x, w.z, '쾅!', '', '#FF922B', 28);
        }
      }
    }

    updateZones() {
      const st = this.state;
      const w = st.worm;
      const boss = st.stage.bossLevel;
      const viewR = this.viewRadius();
      for (const zn of st.stage.zones) {
        const d = Math.hypot(zn.x - w.x, zn.z - w.z);
        if (d > zn.r + viewR + 12) continue;
        const used = st.zoneUsed.get(zn.id);
        if (used != null && st.elapsedPlayTime - used < 40) continue;
        const reach = zn.type === 'feast' ? zn.r * 0.9 : zn.r * 0.4 + viewR;
        if (d > reach) continue;
        st.zoneUsed.set(zn.id, st.elapsedPlayTime);
        st.stats.zones++;
        const info = this.WG.ZONE_TYPES[zn.type];
        if (zn.type === 'feast') {
          for (let i = 0; i < 26; i++) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random()) * zn.r * 0.9;
            this.dropOrb(zn.x + Math.cos(a) * r, zn.z + Math.sin(a) * r, SWIRL_KINDS[i % 4], boss * 0.004, i % 3 === 0);
          }
          if (!st.banner) this.showBanner(info.icon, '사탕밭 발견!', '회오리 사탕이 가득!', info.color, 1.5);
        } else if (zn.type === 'swarm') {
          this.spawnBabies(zn.x, zn.z, 10, Math.random() * Math.PI * 2);
          if (!st.banner) this.showBanner(info.icon, '아기뱀 둥지!', '콤보를 이어가자!', info.color, 1.5);
        } else {
          for (let i = 0; i < 2; i++) {
            const a = Math.random() * Math.PI * 2;
            this.spawnTempRival(zn.x + Math.cos(a) * 12, zn.z + Math.sin(a) * 12, a + Math.PI / 2, Math.min(boss * 1.2, w.level * (1.25 + Math.random() * 0.5)), { name: '파수꾼', speedMul: 0.78 });
          }
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            const r = i % 2 ? 7 : 4;
            this.dropOrb(zn.x + Math.cos(a) * r, zn.z + Math.sin(a) * r, 'swirlGold', boss * 0.0075, true);
          }
          if (!st.banner) this.showBanner(info.icon, '왕뱀 둥지!', '보물을 훔쳐 달아나라!', info.color, 1.6);
          this.sound.playRoar();
        }
      }
    }

    enterBossPhase() {
      const st = this.state;
      if (!st || st.bossPhase) return;
      st.bossPhase = true;
      st.huntTimeLeft = 0;
      st.invincibleTimer = 2.0;
      st.touchTarget = null;
      st.milestoneBanner = null;
      st.banner = null;
      st.event = null;
      st.fxQueue = [];
      st.devours = [];
      st.jawSnaps = [];
      st.biteFocus = null;
      st.boostAlarmTimer = 0;
      st.feverTimer = 0;
      st.threat = 0;
      st.knockTimer = 0;
      st.boosting = false;
      st.speedPadTimer = 0;
      st.bossBannerText = 'BOSS FIGHT';
      st.bossBannerTimer = 1.4;
      st.duel = { stage: 'stare', t: 0, fade: 0.5, hurry: false, bites: 0 };
      st.bossClashProgress = st.worm.level >= st.stage.bossLevel ? 0.25 : 0.14;
      st.bossClashTimer = 0;

      document.getElementById('start-boosters').classList.add('hidden');
      document.getElementById('btn-boss-now').classList.add('hidden');
      this.playHud.classList.add('boss-cinema');

      const w = st.worm;
      w.x = 0;
      w.z = 9;
      w.angle = -Math.PI / 2;
      w.targetAngle = -Math.PI / 2;
      w.trail = [];
      for (let i = 0; i <= 330; i++) w.trail.push({ x: Math.sin(i * 0.06) * 0.16, z: w.z + i * 0.14 });
      sampleTrailSegments(w.trail, w.segmentCount, BODY_GAP * w.bodyScale, w.segments);

      const b = st.boss;
      b.alive = true;
      b.evoScale = b.bodyScale;
      b.bodyScale = w.bodyScale * (w.level >= st.stage.bossLevel ? 1.06 : 1.28);
      b.paint = vividPaint(b.colors);
      b.x = 0;
      b.z = w.z - DUEL_GAP;
      b.angle = Math.PI / 2;
      b.targetAngle = Math.PI / 2;
      b.segCount = b.maxSegCount;
      b.roarTimer = 3;
      this.layBossBody(0);

      st.foods = [];
      st.pickups = [];
      st.projectiles = [];
      st.meteors = [];
      st.particles = [];
      st.debris = [];
      st.splatters = [];
      for (const rv of st.rivals) rv.alive = false;

      this.sound.setBgmLevel(3);
      this.sound.playBossWarning();
      this.updatePlayHUD();
    }

    layBossBody(wave) {
      const st = this.state;
      const b = st.boss;
      b.trail.length = 0;
      for (let i = 0; i <= 190; i++) b.trail.push({ x: b.x + Math.sin(i * 0.12 - st.bossClashTimer * 13) * wave * Math.min(1, i / 24), z: b.z - i * 0.26 });
      sampleTrailSegments(b.trail, b.segCount, 0.56 * b.bodyScale, b.segments);
    }

    triggerBossTapSurge() {
      const st = this.state;
      if (!st || !st.bossPhase || st.mode !== 'playing' || !st.boss || !st.boss.alive) return;
      if (st.duel.stage !== 'bite') {
        st.duel.hurry = true;
        return;
      }
      const ratio = st.worm.level / Math.max(1, st.stage.bossLevel);
      const since = st.bossClashTimer - (st.lastBossTap == null ? -1 : st.lastBossTap);
      st.lastBossTap = st.bossClashTimer;
      const gain = (ratio >= 1.0 ? 0.045 : (ratio >= 0.6 ? 0.041 : 0.037)) * Math.max(0.42, Math.min(1, since / 0.3));
      st.bossClashProgress = Math.min(1, st.bossClashProgress + gain);
      const heat = st.bossClashProgress;
      this.addTrauma(0.2 + heat * 0.24);
      this.hitStop(0.03 + heat * 0.03);
      st.camPunch = Math.max(st.camPunch, 0.4 + heat * 0.4);
      this.haptic(25);
      this.biteBoss(0.6 + heat * 0.5);
    }

    biteBoss(power) {
      const st = this.state;
      const w = st.worm;
      const b = st.boss;
      w.biteTimer = 0.45;
      this.snapShut(0.07, 0.7, 7 + power * 6);
      w.gulpWaves.push({ pos: -0.4, power: 1.2 });
      if (w.gulpWaves.length > 6) w.gulpWaves.shift();
      this.sound.playBossChomp();
      this.spawnBurstAtWorld(b.x, b.z, b.paint, Math.round(7 + power * 9), 'drop');
      this.spawnDebris(b.x, b.z, [...b.colors, '#FFFFFF'], Math.round(4 + power * 5), 1);
      st.duel.bites++;
      this.spawnSplatter(w.x + (Math.random() - 0.5) * 7, w.z - 3 + Math.random() * 13, b.paint, 1.3 + power * 0.7);
    }

    clashWithBoss() {
      const st = this.state;
      const w = st.worm;
      const b = st.boss;
      st.duel.stage = 'bite';
      st.duel.t = 0;
      st.bossClashTimer = 0;
      this.addTrauma(1);
      this.haptic(90);
      this.hitStop(0.09);
      st.camPunch = 1;
      this.snapJaws(b.x, b.z, 1.2, 0.34);
      this.sound.playBite(1);
      for (const [dx, dz, size] of [[0, 0.5, 2.3], [-3.6, 3.4, 2.1], [3.4, 4.2, 1.9], [-1.5, 8, 2.4], [2.6, -3.4, 1.4], [-4.4, -1.6, 1.3]]) this.spawnSplatter(w.x + dx, w.z + dz, b.paint, size);
      this.spawnBurstAtWorld(b.x, b.z, b.paint, 26, 'drop');
      this.biteBoss(1);
    }

    updateBossDuel(dt) {
      const st = this.state;
      const w = st.worm;
      const b = st.boss;
      const d = st.duel;
      const stage = st.stage;
      st.bossClashTimer += dt;
      d.t += dt;
      w.angle = -Math.PI / 2;
      const mouth = 0.95 * w.bodyScale;

      if (d.stage !== 'bite') {
        if (d.stage === 'stare' && d.t > (d.hurry ? 0.35 : 1.75)) {
          d.stage = 'charge';
          d.t = 0;
          this.sound.playRoar();
        }
        const go = d.stage === 'charge' ? Math.min(1, d.t / 0.42) : 0;
        w.z = 9 + Math.sin(st.bossClashTimer * 5) * 0.12;
        b.x = Math.sin(st.bossClashTimer * 2.6) * 0.55 * (1 - go);
        b.z = w.z - DUEL_GAP - Math.sin(st.bossClashTimer * 3.1) * 0.5 * (1 - go) + (DUEL_GAP - mouth) * go * go;
        this.layBossBody(0.5 * (1 - go));
        this.layMyBody();
        if (go >= 1) this.clashWithBoss();
        return;
      }

      const ratio = w.level / Math.max(1, stage.bossLevel);
      const drift = ratio >= 1.0 || st.bossClashTimer > 9 ? 0.09 : (ratio >= 0.6 ? -0.01 : -0.02);
      st.bossClashProgress = Math.max(0.02, Math.min(1, st.bossClashProgress + drift * dt));
      if ((d.chew = (d.chew || 0) - dt) <= 0) {
        d.chew = 0.42;
        if (st.bossClashTimer - (st.lastBossTap ?? -1) > 0.3) this.biteBoss(0.35);
      }

      b.roarTimer -= dt;
      if (ratio < 1 && b.roarTimer <= 0 && st.bossClashProgress < 0.9) {
        b.roarTimer = 3.2 + Math.random();
        st.bossClashProgress = Math.max(0.05, st.bossClashProgress - 0.04);
        this.addTrauma(0.7);
        st.hurtFlash = 0.28;
        this.sound.playRoar();
        this.addCallout(b.x, b.z, '크아아앙!!', '더 빨리 톡톡!', '#FF3B5C', 30);
        this.addShockwave(b.x, b.z, 30, 260, '#FFFFFF', 12, 0.55);
      }

      const heat = st.bossClashProgress;
      const targetZ = 9 - heat * 3.4;
      w.z += (targetZ - w.z) * Math.min(1, dt * 8);
      w.x = Math.sin(st.bossClashTimer * 19) * (0.1 + heat * 0.16);
      this.layMyBody();
      b.x = w.x;
      b.z = w.z - mouth;
      const left = Math.max(3, Math.round(b.maxSegCount * (1 - heat * 0.9)));
      if (left < b.segCount) {
        b.segCount = left;
        this.addPlayerLevel(Math.max(5, stage.bossLevel * 0.02), true);
        st.floatAcc = 0;
      }
      this.layBossBody(0.35 + heat * 0.5);

      if (st.bossClashProgress >= 0.99) {
        this.handleBossVictory();
      }
    }

    layMyBody() {
      const w = this.state.worm;
      w.trail.length = 0;
      for (let i = 0; i <= 330; i++) w.trail.push({ x: w.x * Math.max(0, 1 - i / 40) + Math.sin(i * 0.06) * 0.16, z: w.z + i * 0.14 });
      sampleTrailSegments(w.trail, w.segmentCount, BODY_GAP * w.bodyScale, w.segments);
    }

    handleBossVictory() {
      const st = this.state;
      const b = st.boss;
      st.mode = 'clear';
      b.alive = false;

      const stageId = st.stage.id;
      const isFinal = stageId === TOTAL_STAGES;
      const earnedStars = Math.max(1, 3 - st.stats.rescues);
      const totalCoins = st.stage.coinReward + st.earnedCoins;

      const prevSkins = new Set(this.WG.SKINS.filter((s) => isSkinUnlocked(this.progress, s)).map((s) => s.id));
      this.progress.coins += totalCoins;
      this.progress.stars[String(stageId)] = Math.max(this.progress.stars[String(stageId)] || 0, earnedStars);
      if (stageId >= this.progress.unlockedStage && stageId < TOTAL_STAGES) this.progress.unlockedStage = stageId + 1;
      saveProgress(this.progress);

      const unlockedSkin = this.WG.SKINS.find((s) => !prevSkins.has(s.id) && isSkinUnlocked(this.progress, s));
      this.pendingSpecialSkin = unlockedSkin || null;

      const w = st.worm;
      const bossBody = [{ x: b.x, z: b.z }, ...b.segments.map((p) => ({ x: p.x, z: p.z }))];
      this.slowMo(0.45, 0.3);
      this.addTrauma(0.9);
      st.camPunch = 1;
      st.jawSnaps = [];
      this.snapJaws(b.x, b.z, 1.6, 0.9);
      w.jaw = 1;
      w.jawLock = 0;
      this.startSwallow(b, bossBody, 1, 0.27, {
        onSnap: () => {
          this.addTrauma(1);
          this.haptic(120);
          this.sound.playBite(1);
          this.spawnSplatter(b.x, b.z, b.paint, 2.6);
          this.spawnBurstAtWorld(b.x, b.z, b.paint, 26, 'drop');
          this.addShockwave(b.x, b.z, 24, 260, '#FFFFFF', 12, 0.4);
          this.spawnDebris(b.x, b.z, [...b.colors, '#FFFFFF'], 30, 1.4);
        },
        onGulp: () => {
          this.addCallout(w.x, w.z, '보스 꿀꺽!!', `${b.name} 격파!`, '#FFE03D', 34, 1.7);
          this.finishGulp('#FFE03D', b.colors, 1, 6);
          this.addTrauma(1);
          this.haptic(200);
          this.sound.playExplosion(1);
          this.burp(0.95);
          for (let i = 0; i < 4; i++) {
            st.fxQueue.push({ t: i * 0.1, run: () => {
              const ex = w.x + (Math.random() - 0.5) * 9;
              const ez = w.z - 1 - Math.random() * 7;
              this.addTrauma(0.4);
              this.sound.playExplosion(0.5);
              this.spawnSplatter(ex, ez, b.paint, 1.8);
              this.spawnBurstAtWorld(ex, ez, i % 2 ? '#FFFFFF' : b.paint, 14, 'drop');
              this.spawnBurstAtWorld(ex, ez, RAINBOW[i], 12, 'rect');
            } });
          }
          st.fxQueue.push({ t: 0.42, run: () => { st.winFlash = 0.001; } });
        }
      }, { boss: true, beat: 0.085 });
      this.sound.stopBgm();
      window.setTimeout(() => {
        if (isFinal) this.sound.playGrandClear();
        else this.sound.playStageClear();
      }, 1500);

      window.setTimeout(() => {
        if (this.state !== st || st.mode !== 'clear') return;

        document.getElementById('clear-badge').textContent = isFinal ? `ALL ${TOTAL_STAGES} CLEAR!` : 'MY SCORE';
        
        document.getElementById('ms-kills-text').textContent = st.kills;
        document.getElementById('clear-stars').innerHTML = [1, 2, 3]
          .map((n) => `<span class="big-star ${n <= earnedStars ? 'earned' : ''}">★</span>`)
          .join('');

        const skin = this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0];
        const rows = [
          { name: 'Player', look: skin, score: st.worm.level, isMe: true },
          ...st.rivals.filter((r) => !r.temp).slice(0, 5).map((r) => ({
            name: r.name,
            look: r,
            score: Math.min(Math.max(1, st.worm.level - 5), r.level),
            isMe: false
          }))
        ].sort((x, y) => y.score - x.score);

        const ords = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
        document.getElementById('ms-board-list').innerHTML = rows.map((row, idx) => `
          <div class="ms-row ${row.isMe ? 'is-me' : ''}">
            <span class="ms-rank-badge r${idx + 1}">${ords[idx]}</span>
            <canvas class="ms-avatar" width="96" height="72"></canvas>
            <span class="ms-name">${row.name}</span>
            <span class="ms-score"><svg class="ic"><use href="#i-coin"/></svg>${row.score.toLocaleString()}</span>
          </div>
        `).join('');
        document.getElementById('ms-rank-text').textContent = ords[rows.findIndex((row) => row.isMe)];
        document.querySelectorAll('#ms-board-list canvas').forEach((cv, i) => this.takePhoto(cv, rows[i].look));

        document.getElementById('clear-rewards').innerHTML =
          `<div class="reward-pill"><svg class="ic"><use href="#i-coin"/></svg>+${totalCoins.toLocaleString()} · ${st.stage.world.bossName} 격파!</div>`;
        document.getElementById('btn-modal-next').textContent = isFinal ? '홈으로' : `NEXT STAGE ${stageId + 1}`;

        if (unlockedSkin) {
          document.getElementById('special-skin-emoji').textContent = unlockedSkin.emoji;
          document.getElementById('special-skin-name').textContent = unlockedSkin.name;
          document.getElementById('modal-special').classList.remove('hidden');
        } else {
          document.getElementById('modal-clear').classList.remove('hidden');
        }
      }, 2700);
    }

    openBoostChanceModal() {
      const st = this.state;
      if (!st || st.mode !== 'playing' || st.bossPhase) return;
      st.mode = 'boostModal';
      const isIce = Math.random() < 0.55;
      st.pendingSkillKind = isIce ? 'ice' : 'flame';

      document.getElementById('bc-elem-badge').textContent = isIce ? '❄️' : '🔥';
      document.getElementById('bc-glow-icon').classList.toggle('is-flame', !isIce);
      document.getElementById('bc-desc').textContent = isIce ? '얼음 파동으로 적 뱀을 꽁꽁 얼려요!' : '불꽃 탄환으로 적 뱀을 터뜨려요!';
      document.getElementById('bc-claim-text').textContent = isIce ? '❄️ ICE 6 Shots' : '🔥 FLAME 6 Shots';
      document.getElementById('modal-boost-chance').classList.remove('hidden');
      this.sound.playPowerup();
    }

    fireSkillShot() {
      const st = this.state;
      const sk = st.activeSkill;
      if (!sk || sk.shotsLeft <= 0) return;
      sk.shotsLeft--;
      const w = st.worm;
      st.projectiles.push({
        id: this.nextEntityId++,
        kind: sk.kind,
        x: w.x + Math.cos(w.angle) * (1.8 * w.bodyScale),
        z: w.z + Math.sin(w.angle) * (1.8 * w.bodyScale),
        angle: w.angle,
        speed: 34,
        life: 1.05,
        maxLife: 1.05
      });
      this.addTrauma(0.1);
      if (sk.kind === 'ice') this.sound.playIce();
      else this.sound.playFlame();
      if (sk.shotsLeft <= 0) st.activeSkill = null;
      this.updatePlayHUD();
    }

    updateProjectiles(dt) {
      const st = this.state;
      for (let i = st.projectiles.length - 1; i >= 0; i--) {
        const pr = st.projectiles[i];
        pr.x += Math.cos(pr.angle) * pr.speed * dt;
        pr.z += Math.sin(pr.angle) * pr.speed * dt;
        pr.life -= dt;
        if (pr.life <= 0) {
          st.projectiles.splice(i, 1);
          continue;
        }
        for (const rv of st.rivals) {
          if (!rv.alive || rv.far || rv.shotBy === pr.id) continue;
          if (Math.hypot(rv.x - pr.x, rv.z - pr.z) > 3.6 + rv.bodyScale) continue;
          rv.shotBy = pr.id;
          if (pr.kind === 'flame' && rv.level <= st.worm.level * 1.4) {
            this.devourEnemy(rv, null, true);
            continue;
          }
          rv.level = Math.max(1, Math.round(rv.level * 0.65));
          const vis = levelToVisuals(rv.level, st.stage.bossLevel);
          rv.segCount = vis.segCount;
          rv.bodyScale = vis.bodyScale;
          const col = pr.kind === 'ice' ? '#4DE2FF' : '#FF6B2B';
          if (pr.kind === 'ice') rv.frozenTimer = 4.0;
          this.spawnSplatter(rv.x, rv.z, col, 1.3);
          this.spawnBurstAtWorld(rv.x, rv.z, col, 12, 'circle');
          this.spawnDebris(rv.x, rv.z, [col, '#FFFFFF'], 10, 0.8);
        }
      }
    }

    updateLeaderboard() {
      const st = this.state;
      if (!st) return;
      const entries = [{ name: 'Player', level: st.worm.level, isPlayer: true }];
      for (const rv of st.rivals) {
        rv.isLeader = false;
        if (rv.alive && !rv.temp) entries.push({ name: rv.name, level: rv.level, isPlayer: false, ref: rv });
      }
      entries.sort((a, b) => b.level - a.level);
      if (entries[0].ref) entries[0].ref.isLeader = true;
      st.rankInfo = {
        rank: entries.findIndex((e) => e.isPlayer) + 1,
        total: entries.length,
        top3: entries.slice(0, 3)
      };
    }

    updatePlayHUD() {
      const st = this.state;
      if (!st) return;
      const timerEl = document.getElementById('hud-timer');
      const secs = Math.max(0, Math.ceil(st.huntTimeLeft));
      this.setText('hud-timer', st.bossPhase ? 'BOSS!' : `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`);
      timerEl.classList.toggle('is-boss', st.bossPhase);
      timerEl.classList.toggle('is-hurry', !st.bossPhase && secs <= 10);

      this.setText('hud-kills', `x${st.kills}`);
      this.setText('hud-boss-lv', st.stage.bossLevel.toLocaleString());

      const skillPill = document.getElementById('hud-skill-pill');
      const hasSkill = Boolean(st.activeSkill && st.activeSkill.shotsLeft > 0);
      if (hasSkill) {
        const ice = st.activeSkill.kind === 'ice';
        skillPill.textContent = `${ice ? '❄️ ICE' : '🔥 FLAME'} x${st.activeSkill.shotsLeft}`;
        skillPill.classList.toggle('is-flame', !ice);
      }
      skillPill.classList.toggle('hidden', !hasSkill);

      const ordinals = ['1st', '2nd', '3rd'];
      this.setText('hud-leaderboard', st.rankInfo.top3.map((row, idx) => `
        <div class="lb-row ${row.isPlayer ? 'is-me' : ''}">
          ${idx === 0 ? '<svg class="ic lb-crown"><use href="#i-crown"/></svg>' : ''}
          <span class="lb-pos">${ordinals[idx]}</span>
          <span class="lb-name">${row.name}</span>
          <span class="lb-lv">${row.level >= 1e5 ? `${(row.level / 1000).toFixed(1)}K` : row.level.toLocaleString()}</span>
        </div>
      `).join(''), true);

      const ready = !st.bossPhase && st.worm.level >= st.stage.bossLevel && st.huntTimeLeft > 5 && st.mode === 'playing';
      document.getElementById('btn-boss-now').classList.toggle('hidden', !ready);
    }

    setText(id, text, asHtml = false) {
      const m = this.hudText || (this.hudText = new Map());
      if (m.get(id) === text) return;
      m.set(id, text);
      const el = document.getElementById(id);
      if (asHtml) el.innerHTML = text;
      else el.textContent = text;
    }

    updateActionHUD() {
      const st = this.state;
      const c = this.hudCache || (this.hudCache = {});
      const fever = st.feverTimer > 0;
      const energy = Math.round(st.boostEnergy / 5) * 5;
      const gauge = Math.round(fever ? (st.feverTimer / st.feverMax) * 100 : st.feverGauge);
      const key = `${energy}|${gauge}|${fever}|${st.shieldCharges}|${st.boostLocked}|${st.boosting}`;
      if (c.key === key) return;
      c.key = key;
      const dash = document.getElementById('btn-dash');
      if (c.energy !== energy) dash.style.setProperty('--energy', `${(c.energy = energy)}%`);
      dash.classList.toggle('is-empty', st.boostLocked);
      dash.classList.toggle('is-on', st.boosting);
      const bar = document.getElementById('fever-bar');
      bar.classList.toggle('is-fever', fever);
      document.getElementById('fever-fill').style.transform = `scaleX(${gauge / 100})`;
      this.setText('fever-label', fever ? 'FEVER!!' : (gauge >= 70 ? '피버 곧 폭발!' : '피버'));
      const guards = Math.max(3, st.shieldCharges);
      this.setText('hud-shields', Array.from({ length: guards }, (_, i) => `<svg class="ic ${i < st.shieldCharges ? '' : 'is-out'}"><use href="#i-guard"/></svg>`).join(''), true);
      document.getElementById('hud-shields').classList.toggle('is-last', st.shieldCharges === 1);
    }

    updateLobbyIdle(dt, nowMs) {
      const w = this.state.worm;
      const t = nowMs * 0.001;
      const len = 4.9;
      w.x = -2.3 + Math.sin(t * 1.4) * 0.12;
      w.z = 0.8 + Math.sin(t * 2.4) * 0.12;
      w.angle = Math.PI + Math.cos(t * 2.4) * 0.08;
      w.trail = [];
      for (let i = 0; i * 0.095 < len + 1; i++) {
        w.trail.push({ x: w.x + i * 0.095, z: w.z + Math.sin(t * 2.6 - i * 0.085) * 0.24 * Math.min(1, i / 30) });
      }
      sampleTrailSegments(w.trail, Math.min(w.segmentCount, Math.floor(len / (BODY_GAP * w.bodyScale))), BODY_GAP * w.bodyScale, w.segments);
    }

    updateFx(dt, realDt) {
      const st = this.state;
      const w = st.worm;
      const decay = (list, step) => {
        for (let i = list.length - 1; i >= 0; i--) {
          const o = list[i];
          if (step) step(o);
          o.life -= dt;
          if (o.life <= 0) list.splice(i, 1);
        }
      };
      decay(st.particles, (p) => {
        p.ox += p.vx * dt;
        p.oy += p.vy * dt;
        p.vy += (p.shape === 'puff' ? 40 : 170) * dt;
        p.rot += p.vrot * dt;
      });
      decay(st.debris, (d) => {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        d.vy -= 34 * dt;
        d.rot += d.vrot * dt;
        if (d.y < d.size * 0.5 && d.vy < 0) {
          d.y = d.size * 0.5;
          d.vy *= -0.42;
          d.vx *= 0.62;
          d.vz *= 0.62;
        }
      });
      decay(st.floatingTexts, (ft) => { ft.y -= 48 * dt; });
      decay(st.splatters, (sp) => { sp.age += dt; });
      decay(st.shockwaves);
      decay(st.suckChunks);
      this.updateSwallows(dt, realDt);
      decay(st.chompCallouts, (cc) => { cc.y -= 26 * dt; });
      for (let i = st.fxQueue.length - 1; i >= 0; i--) {
        const q = st.fxQueue[i];
        q.t -= dt;
        if (q.t <= 0) {
          st.fxQueue.splice(i, 1);
          q.run();
        }
      }

      const cool = (key, rate = 1) => { if (st[key] > 0) st[key] = Math.max(0, st[key] - realDt * rate); };
      cool('trauma', 1.7);
      cool('camPunch', 4.2);
      cool('camKick', 3.4);
      cool('impactFlash');
      cool('focusCooldown');
      cool('burpCooldown');
      for (let i = st.jawSnaps.length - 1; i >= 0; i--) if ((st.jawSnaps[i].life -= realDt) <= 0) st.jawSnaps.splice(i, 1);
      if (st.biteFocus && (st.biteFocus.life -= realDt) <= 0) st.biteFocus = null;
      cool('hurtFlash');
      cool('hitStopCooldown');
      cool('slowCooldown');
      cool('bossBannerTimer');
      if (st.comboTimer > 0 && st.mode === 'playing') {
        st.comboTimer = Math.max(0, st.comboTimer - dt);
        if (st.comboTimer <= 0) st.comboCount = 0;
      }
      if (st.banner && (st.banner.timer -= realDt) <= 0) st.banner = null;
      if (st.milestoneBanner && (st.milestoneBanner.timer -= realDt) <= 0) st.milestoneBanner = null;

      st.floatTimer -= realDt;
      if (st.floatAcc > 0 && st.floatTimer <= 0 && this.renderer) {
        st.floatTimer = 0.24;
        const sc = this.renderer.worldToScreen(w.x, w.z, 1.2);
        const text = `+${st.floatAcc.toLocaleString()}`;
        const size = st.floatBig ? 23 : 16;
        const half = text.length * size * 0.33;
        const x = sc.x + 18 + String(w.level).length * 6 + half + Math.random() * 10;
        st.floatingTexts.push({
          x: Math.min(this.renderer.width - half - 4, x), y: sc.y - 8 - Math.random() * 12, text,
          color: st.floatBig ? '#FFE066' : '#FFFFFF', size, life: 0.7, maxLife: 0.7
        });
        if (st.floatingTexts.length > 9) st.floatingTexts.shift();
        st.floatAcc = 0;
        st.floatBig = false;
      }

      if (w.biteTimer > 0) w.biteTimer = Math.max(0, w.biteTimer - dt);
      if (w.chompSwell > 0) w.chompSwell = Math.max(0, w.chompSwell - dt * 3.1);
      if (w.eatGlowTimer > 0) w.eatGlowTimer = Math.max(0, w.eatGlowTimer - dt);
      for (let i = w.gulpWaves.length - 1; i >= 0; i--) {
        const gw = w.gulpWaves[i];
        gw.pos += dt * 38;
        if (gw.pop && gw.pos >= w.segmentCount) {
          gw.pop = false;
          const tail = w.segments[w.segments.length - 1];
          if (tail && st.mode === 'playing' && !st.bossPhase) {
            this.spawnBurstAtWorld(tail.x, tail.z, '#FFE066', 5, 'star');
            this.spawnBurstAtWorld(tail.x, tail.z, '#FFFFFF', 3, 'puff');
            this.sound.playTailPop();
          }
        }
        if (gw.pos > w.segmentCount + 4) w.gulpWaves.splice(i, 1);
      }
      if (w.lvPop > 0) w.lvPop = Math.max(0, w.lvPop - realDt * 3);
      const h = Math.min(realDt, 0.033);
      w.squashV += (-420 * w.squash - 17 * w.squashV) * h;
      w.squash = Math.max(-0.8, Math.min(0.8, w.squash + w.squashV * h));
      this.updateJaw(realDt);
    }

    updatePlayFrame(realDt) {
      const st = this.state;
      if (st.mode === 'paused' || st.mode === 'boostModal') return;
      const dt = realDt * this.flowPace(realDt);
      this.updateFx(st.mode === 'playing' ? Math.max(dt, realDt * 0.75) : dt, realDt);
      if (st.mode !== 'playing') return;
      this.updateActionHUD();

      for (const key of ['invincibleTimer', 'shieldTimer', 'magnetBoostTimer', 'speedPadTimer', 'feverTimer']) {
        if (st[key] > 0) st[key] = Math.max(0, st[key] - dt);
      }
      if (st.bossPhase) {
        if (st.boss.alive) this.updateBossDuel(dt);
        return;
      }

      st.elapsedPlayTime += dt;
      if (st.shieldCharges < 3 && (st.shieldRegenTimer += dt) >= st.ease.shieldRegen) {
        st.shieldRegenTimer = 0;
        st.shieldCharges++;
        this.addFloatingWordAtWorld(st.worm.x, st.worm.z, '🛡️ +1', '#74E8FF', 21);
      }
      if (st.elapsedPlayTime > 16) document.getElementById('start-boosters').classList.add('hidden');
      if (this.updateHuntClock(dt)) return;

      if (st.activeSkill && st.activeSkill.shotsLeft > 0) {
        st.activeSkill.cooldown -= dt;
        if (st.activeSkill.cooldown <= 0) {
          st.activeSkill.cooldown = 0.7;
          this.fireSkillShot();
        }
      }
      this.updateProjectiles(dt);
      this.updateMeteors(dt);
      this.updateEvents(dt);
      this.movePlayer(dt);
      this.eatPickupsAndFood(dt);
      if (this.updateRoamingBoss(dt)) return;
      this.updateRivals(dt);
      this.updateThreat(dt);

      if ((st.zoneTimer -= dt) <= 0) {
        st.zoneTimer = 0.25;
        this.updateZones();
      }
      if ((st.foodTimer -= dt) <= 0) {
        st.foodTimer = 0.2;
        this.streamFoods();
        this.streamPickups();
      }
      if ((st.rivalStreamTimer -= dt) <= 0) {
        st.rivalStreamTimer = 0.3;
        this.streamRivals();
      }
      if ((st.rankUpdateTimer -= dt) <= 0) {
        st.rankUpdateTimer = 0.3;
        this.updateLeaderboard();
        this.updatePlayHUD();
      }
    }

    updateHuntClock(dt) {
      const st = this.state;
      const prevSec = Math.ceil(st.huntTimeLeft);
      st.huntTimeLeft = Math.max(0, st.huntTimeLeft - dt);
      const sec = Math.ceil(st.huntTimeLeft);
      if (sec !== prevSec) {
        if (sec === 10) {
          st.lastSpurt = true;
          this.showBanner('⏰', '마지막 10초!', '성장 속도 업! 몰아 먹어라!', '#FF3B5C');
          this.sound.playEvent();
        }
        if (sec <= 10 && sec >= 1) this.sound.playTick(sec <= 3);
        if (sec <= 3) this.addTrauma(0.18);
        this.updatePlayHUD();
      }
      if (st.huntTimeLeft <= 0) {
        this.enterBossPhase();
        return true;
      }
      if (!st.boostChanceDone && !st.event && st.elapsedPlayTime >= st.stage.huntSeconds * 0.42 && st.huntTimeLeft > 14) {
        if (st.boostAlarmTimer <= 0) {
          st.boostAlarmTimer = 3.0;
          this.sound.playClick();
        } else {
          st.boostAlarmTimer -= dt;
          if (st.boostAlarmTimer <= 0) {
            st.boostChanceDone = true;
            this.openBoostChanceModal();
            return true;
          }
        }
      }
      return false;
    }

    movePlayer(dt) {
      const st = this.state;
      const w = st.worm;
      const stage = st.stage;
      const fever = st.feverTimer > 0;

      const wants = st.boostHeld || st.dashActive || st.dashButton;
      if (st.boostEnergy <= 1) st.boostLocked = true;
      else if (st.boostEnergy >= 30) st.boostLocked = false;
      const wasBoosting = st.boosting;
      st.boosting = wants && !st.boostLocked;
      if (st.boosting) {
        if (!wasBoosting) {
          this.sound.playWhoosh();
          this.addTrauma(0.14);
          this.addShockwave(w.x, w.z, 10, 84, '#FFFFFF', 6, 0.3);
        }
        st.boostEnergy = Math.max(0, st.boostEnergy - (fever ? 10 : 34) * dt);
      } else {
        st.boostEnergy = Math.min(100, st.boostEnergy + 22 * dt);
      }

      if (st.touchTarget && !st.thumbRing.active) {
        const tdx = st.touchTarget.x - w.x;
        const tdz = st.touchTarget.z - w.z;
        if (Math.hypot(tdx, tdz) > 0.7) w.targetAngle = Math.atan2(tdz, tdx);
        else if (!st.touchActive) st.touchTarget = null;
      }
      const turn = 8.2 * dt;
      w.angle += Math.max(-turn, Math.min(turn, wrapAngleDiff(w.targetAngle, w.angle)));

      const preset = SPEED_PRESETS[this.progress.speedMode] || SPEED_PRESETS.normal;
      let spd = stage.baseSpeed * preset.mult * (1 + ((this.progress.upgrades.speed || 1) - 1) * 0.03);
      if (st.boosting && st.speedPadTimer > 0) spd *= 1.95;
      else if (st.boosting || st.speedPadTimer > 0) spd *= 1.6;
      if (fever) spd *= 1.22;
      w.speedNow += (spd - w.speedNow) * Math.min(1, dt * (spd > w.speedNow ? 14 : 5));
      w.x += Math.cos(w.angle) * w.speedNow * dt;
      w.z += Math.sin(w.angle) * w.speedNow * dt;
      if (st.knockTimer > 0) {
        st.knockTimer -= dt;
        w.x += st.knockX * dt;
        w.z += st.knockZ * dt;
      }

      if (w.speedNow > stage.baseSpeed * 1.35 && (st.boostPuffTimer -= dt) <= 0) {
        st.boostPuffTimer = 0.055;
        const seg = w.segments[Math.min(3, w.segments.length - 1)] || w;
        this.spawnBurstAtWorld(seg.x, seg.z, fever ? RAINBOW[Math.floor(st.elapsedPlayTime * 12) % 6] : '#FFFFFF', 1, 'puff');
      }

      for (const bp of stage.boostPads) {
        if (Math.abs(w.x - bp.x) < 2.8 && Math.abs(w.z - bp.z) < 2.8 && st.speedPadTimer < 1.0) {
          st.speedPadTimer = 1.7;
          st.boostEnergy = Math.min(100, st.boostEnergy + 10);
          this.sound.playWhoosh();
          this.addTrauma(0.1);
          this.addShockwave(bp.x, bp.z, 10, 78, '#40E84B', 6, 0.3);
        }
      }

      const maxR = stage.radius - 1.5 * w.bodyScale;
      const rr = Math.hypot(w.x, w.z);
      if (rr > maxR) {
        const out = Math.atan2(w.z, w.x);
        w.x = Math.cos(out) * maxR;
        w.z = Math.sin(out) * maxR;
        const off = wrapAngleDiff(w.angle, out);
        if (Math.abs(off) < Math.PI / 2) w.angle = out + (off >= 0 ? 1 : -1) * (Math.PI / 2 + 0.12);
      }

      const prev = w.trail[0];
      if (!prev || Math.hypot(w.x - prev.x, w.z - prev.z) >= 0.14) w.trail.unshift({ x: w.x, z: w.z });
      const spacing = BODY_GAP * w.bodyScale;
      const maxPts = Math.ceil(((w.segmentCount + 6) * spacing) / 0.14);
      if (w.trail.length > maxPts) w.trail.length = maxPts;
      sampleTrailSegments(w.trail, w.segmentCount, spacing, w.segments, w);
    }

    eatPickupsAndFood(dt) {
      const st = this.state;
      const w = st.worm;
      const fever = st.feverTimer > 0;
      for (let i = st.pickups.length - 1; i >= 0; i--) {
        const pk = st.pickups[i];
        if (Math.hypot(pk.x - w.x, pk.z - w.z) > 2.2 + w.bodyScale * 0.6) continue;
        st.pickups.splice(i, 1);
        this.sound.playPowerup();
        this.addShockwave(pk.x, pk.z, 8, 80, pk.kind === 'shield' ? '#4DE2FF' : '#FFE066', 6, 0.32);
        if (pk.kind === 'shield') {
          st.shieldCharges = Math.min(3, st.shieldCharges + 1);
          st.shieldTimer = 10;
          this.addFloatingWordAtWorld(pk.x, pk.z, '🛡️ 방어막 +1', '#74E8FF', 21);
        } else {
          st.magnetBoostTimer = 9;
          this.addFloatingWordAtWorld(pk.x, pk.z, '🧲 자석 흡입!', '#FFE066', 21);
        }
      }

      const eatR = 1.35 * w.bodyScale;
      const magUp = (this.progress.upgrades.magnet || 1) - 1;
      const strong = st.magnetBoostTimer > 0 || fever;
      const magnetR = Math.min(18, (3.4 + w.bodyScale + magUp * 0.35) * (strong ? 2.1 : 1));
      const pullSpeed = (strong ? 34 : 22) + w.speedNow * 0.5;
      for (let i = st.foods.length - 1; i >= 0; i--) {
        const f = st.foods[i];
        const dx = w.x - f.x;
        const dz = w.z - f.z;
        if (Math.abs(dx) > magnetR + 1.2 || Math.abs(dz) > magnetR + 1.2) continue;
        let d = Math.hypot(dx, dz);
        if (d < eatR + 1.6 && f.kind !== 'pellet') w.foodNear = 0.08;
        if (d < magnetR && d > 0.15) {
          const pull = Math.min(d, pullSpeed * (1.2 - (d / magnetR) * 0.6) * dt);
          f.x += (dx / d) * pull;
          f.z += (dz / d) * pull;
          d -= pull;
        }
        if (d > eatR + (f.mega ? 0.55 : 0)) continue;
        st.foods.splice(i, 1);
        const isSwirl = f.kind.startsWith('swirl');
        this.addPlayerLevel(f.value, isSwirl);
        this.addFever(isSwirl ? 0.9 : 0.22);
        st.eatStreak = (st.eatStreak || 0) + 1;
        this.sound.playEat(st.eatStreak);
        if (isSwirl) {
          st.earnedCoins += f.kind === 'swirlGold' ? 5 : 2;
          w.chompSwell = Math.max(w.chompSwell, 0.32);
          if (st.devours.length === 0) this.snapShut(0.03, 0.32, 3);
          if (f.mega) {
            w.gulpWaves.push({ pos: -0.3, power: 0.5 });
            if (w.gulpWaves.length > 6) w.gulpWaves.shift();
            this.spawnBurstAtWorld(f.x, f.z, '#FFE066', 5, 'star');
          }
        }
      }
    }

    updateRoamingBoss(dt) {
      const st = this.state;
      const w = st.worm;
      const b = st.boss;
      if (!b.alive) return false;
      const pd = Math.hypot(w.x - b.x, w.z - b.z);
      b.aiTimer -= dt;
      if (b.aiTimer <= 0) {
        b.aiTimer = 0.6;
        if (pd > 150) b.targetAngle = Math.atan2(w.z - b.z, w.x - b.x) + (Math.random() - 0.5) * 0.6;
        else if (Math.hypot(b.x, b.z) > st.stage.radius - 20) b.targetAngle = Math.atan2(-b.z, -b.x);
        else b.targetAngle = b.angle + (Math.random() - 0.5) * 0.9;
      }
      const catchUp = pd > 190 ? 2.4 : 1;
      b.angle += Math.max(-1.8 * dt, Math.min(1.8 * dt, wrapAngleDiff(b.targetAngle, b.angle)));
      b.x += Math.cos(b.angle) * b.speed * catchUp * dt;
      b.z += Math.sin(b.angle) * b.speed * catchUp * dt;
      const bp = b.trail[0];
      if (!bp || Math.hypot(b.x - bp.x, b.z - bp.z) >= 0.2) b.trail.unshift({ x: b.x, z: b.z });
      if (b.trail.length > 240) b.trail.length = 240;
      if (pd < this.activeRadius() + 20) sampleTrailSegments(b.trail, b.segCount, 0.54 * b.bodyScale, b.segments);

      if (pd < 0.9 * (w.bodyScale + b.bodyScale)) {
        if (w.level >= b.level) {
          this.enterBossPhase();
          return true;
        }
        this.takeHit(b);
      }
      return false;
    }

    updateRivals(dt) {
      const st = this.state;
      const w = st.worm;
      const stage = st.stage;
      const activeR = this.activeRadius();
      const active = [];
      let hunters = 0;
      for (const rv of st.rivals) if (rv.alive && (rv.mode === 'windup' || rv.mode === 'lunge')) hunters++;

      for (const rv of st.rivals) {
        if (!rv.alive) {
          rv.respawnTimer -= dt;
          continue;
        }
        const pd = Math.hypot(w.x - rv.x, w.z - rv.z);
        if (pd > activeR + (rv.far ? 0 : 14)) {
          rv.far = true;
          rv.mode = 'roam';
          if (Math.random() < dt * 0.5) rv.angle += (Math.random() - 0.5) * 1.4;
          if (Math.hypot(rv.x, rv.z) > stage.radius - 20) rv.angle = Math.atan2(-rv.z, -rv.x);
          rv.x += Math.cos(rv.angle) * rv.speed * dt;
          rv.z += Math.sin(rv.angle) * rv.speed * dt;
          continue;
        }
        if (rv.far) {
          rv.far = false;
          rv.targetAngle = rv.angle;
          rv.trail = straightTrail(rv.x, rv.z, rv.angle, (rv.segCount + 4) * 0.46 * rv.bodyScale);
        }
        active.push(rv);
        if (rv.biteTimer > 0) rv.biteTimer = Math.max(0, rv.biteTimer - dt);
        if (rv.frozenTimer > 0) rv.frozenTimer = Math.max(0, rv.frozenTimer - dt);
        rv.pd = pd;
      }

      for (const rv of active) {
        const edible = this.canEat(rv);
        if (rv.mode === 'roam' && !edible && rv.frozenTimer <= 0 && rv.lungeCd <= 0 && rv.pd < (rv.hunter ? 20 : 17) + rv.bodyScale * 2
          && hunters < st.ease.hunters && st.invincibleTimer <= 0 && st.elapsedPlayTime > 8) {
          rv.mode = 'windup';
          rv.modeTimer = st.ease.windup;
          hunters++;
          this.sound.playAlert();
        }
        this.moveRival(rv, dt, edible, active);
        this.rivalEatFood(rv);
      }

      for (let i = 0; i < active.length; i++) {
        const a = active[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < active.length; j++) {
          const b = active[j];
          if (!b.alive || a.level === b.level || (a.baby && b.baby)) continue;
          if (Math.abs(a.x - b.x) > 24 || Math.abs(a.z - b.z) > 24) continue;
          const reach = 0.56 * (a.bodyScale + b.bodyScale);
          const touch = Math.hypot(a.x - b.x, a.z - b.z) < reach * 1.4 || touches(a, b.segments, reach) || touches(b, a.segments, reach);
          if (!touch) continue;
          if (a.level > b.level) this.devourEnemy(b, a, false);
          else {
            this.devourEnemy(a, b, false);
            break;
          }
        }
      }

      for (const rv of active) {
        if (!rv.alive || Math.abs(w.x - rv.x) > 50 || Math.abs(w.z - rv.z) > 50) continue;
        const sum = w.bodyScale + rv.bodyScale;
        const headTouch = Math.hypot(w.x - rv.x, w.z - rv.z) < 0.88 * sum;
        const iBite = headTouch || touches(w, rv.segments, 0.64 * sum);
        if (this.canEat(rv)) {
          if (!iBite && !touches(rv, w.segments, 0.6 * sum)) continue;
          this.devourEnemy(rv, null, true);
        } else if (iBite) this.takeHit(rv);
      }
    }

    moveRival(rv, dt, edible, active) {
      const st = this.state;
      const w = st.worm;
      const stage = st.stage;
      rv.modeTimer -= dt;
      rv.lungeCd -= dt;
      rv.fleeCd -= dt;
      const toPlayer = Math.atan2(w.z - rv.z, w.x - rv.x);
      let speedMul = 1;
      let turn = 4.2;

      if (rv.frozenTimer > 0) {
        speedMul = 0.15;
        rv.mode = 'roam';
      } else if (rv.mode === 'windup') {
        speedMul = 0.25;
        turn = 8;
        rv.targetAngle = Math.atan2(
          w.z + Math.sin(w.angle) * w.speedNow * 0.32 - rv.z,
          w.x + Math.cos(w.angle) * w.speedNow * 0.32 - rv.x
        );
        if (edible) rv.mode = 'roam';
        else if (rv.modeTimer <= 0) {
          rv.mode = 'lunge';
          rv.modeTimer = 0.8;
          rv.lungeMin = 99;
          rv.lungeHit = false;
          this.sound.playWhoosh();
        }
      } else if (rv.mode === 'lunge') {
        speedMul = (stage.baseSpeed * st.ease.lungeSpeed) / rv.speed;
        turn = 0.7;
        rv.targetAngle = toPlayer;
        rv.biteTimer = Math.max(rv.biteTimer, 0.1);
        rv.lungeMin = Math.min(rv.lungeMin, rv.pd - 0.88 * (w.bodyScale + rv.bodyScale));
        if (rv.modeTimer <= 0) {
          if (!rv.lungeHit && rv.lungeMin < 5 && st.invincibleTimer <= 0) this.onNearMiss(rv);
          rv.mode = 'tired';
          rv.modeTimer = 1.8;
          rv.lungeCd = (rv.hunter ? 3 : 6) + Math.random() * 3;
        }
      } else if (rv.mode === 'flee') {
        speedMul = 1.22;
        rv.targetAngle = toPlayer + Math.PI + Math.sin(st.elapsedPlayTime * 6 + rv.id) * 0.5;
        if (rv.modeTimer <= 0) {
          rv.mode = 'tired';
          rv.modeTimer = 1.2;
        }
      } else if (rv.mode === 'tired') {
        speedMul = 0.58;
        turn = 2.4;
        if (rv.modeTimer <= 0) rv.mode = 'roam';
      } else {
        if (edible && rv.pd < 11 && rv.fleeCd <= 0) {
          rv.mode = 'flee';
          rv.modeTimer = 0.7;
          rv.fleeCd = 5 + Math.random() * 2;
        } else if (!edible && (rv.hunter || (rv.pd < 15 && st.ease.hunters > 0))) {
          rv.targetAngle = toPlayer;
        } else if ((rv.aiTimer -= dt) <= 0) {
          rv.aiTimer = 0.28 + Math.random() * 0.24;
          this.steerRoaming(rv, active);
        }
      }
      if (Math.hypot(rv.x, rv.z) > stage.radius - 12) rv.targetAngle = Math.atan2(-rv.z, -rv.x);

      const diff = wrapAngleDiff(rv.targetAngle, rv.angle);
      rv.angle += Math.max(-turn * dt, Math.min(turn * dt, diff)) * (rv.frozenTimer > 0 ? 0.2 : 1);
      rv.x += Math.cos(rv.angle) * rv.speed * speedMul * dt;
      rv.z += Math.sin(rv.angle) * rv.speed * speedMul * dt;
      const pt = this.clampToArena(rv.x, rv.z, 2.5);
      rv.x = pt.x;
      rv.z = pt.z;

      const spacing = 0.46 * rv.bodyScale;
      const head = rv.trail[0];
      if (!head || Math.hypot(rv.x - head.x, rv.z - head.z) >= 0.18) rv.trail.unshift({ x: rv.x, z: rv.z });
      const maxPts = Math.ceil(((rv.segCount + 4) * spacing) / 0.18);
      if (rv.trail.length > maxPts) rv.trail.length = maxPts;
      sampleTrailSegments(rv.trail, rv.segCount, spacing, rv.segments, rv);
    }

    steerRoaming(rv, active) {
      for (const other of active) {
        if (!other.alive || other === rv) continue;
        const d = Math.hypot(other.x - rv.x, other.z - rv.z);
        if (d < 12 && other.level > rv.level) {
          rv.targetAngle = Math.atan2(rv.z - other.z, rv.x - other.x);
          return;
        }
        if (d < 17 && rv.level > other.level && !other.baby) {
          rv.targetAngle = Math.atan2(other.z - rv.z, other.x - rv.x);
          return;
        }
      }
      let best = null;
      let bestDist = 22;
      for (const f of this.state.foods) {
        if (Math.abs(f.x - rv.x) > 22 || Math.abs(f.z - rv.z) > 22) continue;
        const d = Math.hypot(f.x - rv.x, f.z - rv.z);
        if (d < bestDist) {
          bestDist = d;
          best = f;
        }
      }
      rv.targetAngle = best ? Math.atan2(best.z - rv.z, best.x - rv.x) : rv.angle + (Math.random() - 0.5) * 1.4;
    }

    rivalEatFood(rv) {
      const foods = this.state.foods;
      const reach = 1.2 * rv.bodyScale;
      for (let i = foods.length - 1; i >= 0; i--) {
        const f = foods[i];
        if (Math.abs(f.x - rv.x) > reach || Math.abs(f.z - rv.z) > reach) continue;
        foods.splice(i, 1);
        if (!rv.baby) this.growRival(rv, f.value * 0.5);
        return;
      }
    }

    updateThreat(dt) {
      const st = this.state;
      const w = st.worm;
      let level = 0;
      if (st.feverTimer <= 0) {
        for (const rv of st.rivals) {
          if (!rv.alive || rv.far || rv.pd > 40 || this.canEat(rv)) continue;
          const reach = rv.hunter ? 38 : 21;
          let v = Math.max(0, 1 - rv.pd / reach);
          if (rv.mode === 'windup' || rv.mode === 'lunge') v = Math.max(v, 0.75);
          level = Math.max(level, v);
        }
        if (st.boss.alive && w.level < st.boss.level) {
          level = Math.max(level, 1 - Math.hypot(st.boss.x - w.x, st.boss.z - w.z) / 28);
        }
      }
      st.threat += (level - st.threat) * Math.min(1, dt * (level > st.threat ? 9 : 3));
      if (st.threat > 0.28) {
        st.chaseMusicTimer = 2.5;
        if ((st.heartbeatTimer -= dt) <= 0) {
          st.heartbeatTimer = 1.0 - st.threat * 0.55;
          this.sound.playHeartbeat(st.threat);
        }
      } else if (st.chaseMusicTimer > 0) {
        st.chaseMusicTimer -= dt;
      }
      this.sound.setBgmLevel(st.feverTimer > 0 || st.lastSpurt ? 2 : (st.chaseMusicTimer > 0 || st.event ? 1 : 0));
    }

    drawRadar(nowMs) {
      const st = this.state;
      if (nowMs - (this.lastRadarMs || 0) < 90 || st.bossPhase) return;
      this.lastRadarMs = nowMs;
      const cv = document.getElementById('hud-radar');
      const ctx = cv.getContext('2d');
      const size = cv.width;
      const c = size / 2;
      const RANGE = 230;
      const k = (c - 12) / RANGE;
      const w = st.worm;
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(c, c, c - 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(16, 22, 34, 0.62)';
      ctx.fill();
      ctx.clip();

      ctx.beginPath();
      ctx.rect(0, 0, size, size);
      ctx.arc(c - w.x * k, c - w.z * k, st.stage.radius * k, 0, Math.PI * 2, true);
      ctx.fillStyle = 'rgba(255, 59, 92, 0.42)';
      ctx.fill();

      const plot = (x, z, edge) => {
        let dx = (x - w.x) * k;
        let dz = (z - w.z) * k;
        const d = Math.hypot(dx, dz);
        const lim = c - 16;
        if (d > lim) {
          if (!edge) return null;
          dx *= lim / d;
          dz *= lim / d;
        }
        return { x: c + dx, y: c + dz };
      };
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${Math.round(size * 0.115)}px sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      for (const zn of st.stage.zones) {
        const used = st.zoneUsed.get(zn.id);
        const p = plot(zn.x, zn.z, false);
        if (!p) continue;
        ctx.globalAlpha = used != null && st.elapsedPlayTime - used < 40 ? 0.3 : 1;
        ctx.fillText(this.WG.ZONE_TYPES[zn.type].icon, p.x, p.y);
      }
      ctx.globalAlpha = 1;
      for (const rv of st.rivals) {
        if (!rv.alive || rv.baby) continue;
        const p = plot(rv.x, rv.z, Boolean(rv.hunter));
        if (!p) continue;
        const safe = this.canEat(rv);
        ctx.fillStyle = safe ? '#6BFF78' : '#FF4757';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rv.hunter ? 7 : (safe ? 2.6 : 3.8), 0, Math.PI * 2);
        ctx.fill();
      }
      const bp = plot(st.boss.x, st.boss.z, true);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('👹', bp.x, bp.y);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#2D7CFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(c, c, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.lineWidth = 4;
      ctx.strokeStyle = st.threat > 0.3 ? '#FF4757' : 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(c, c, c - 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    loop(nowMs) {
      window.requestAnimationFrame((t) => this.loop(t));
      for (const step of ['updateFrame', 'drawFrame']) {
        try {
          this[step](nowMs);
        } catch (err) {
          this.frameErrors = (this.frameErrors || 0) + 1;
          if (this.frameErrors <= 5) console.warn('장면 오류', step, err);
        }
      }
    }

    updateFrame(nowMs) {
      const raw = Math.min(0.05, Math.max(0, (nowMs - this.lastFrameMs) * 0.001));
      this.lastFrameMs = nowMs;
      this.frameGap = this.frameGap || raw || 0.016;
      const steady = Math.abs(raw - this.frameGap) < this.frameGap * 0.3;
      this.frameGap += (raw - this.frameGap) * (steady ? 0.12 : 0.3);
      const dt = steady ? this.frameGap : raw;
      if (!this.state || !this.renderer) return;
      if (this.state.mode === 'lobby') this.updateLobbyIdle(dt, nowMs);
      else this.updatePlayFrame(dt);
    }

    drawFrame(nowMs) {
      if (!this.renderer) return;
      if (this.currentView === 'wardrobe' && this.previewCanvas) {
        const skin = this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0];
        this.renderer.drawPortrait(this.previewCanvas, skin, 'lie', nowMs * 0.001);
      }
      if (this.pendingSpecialSkin) {
        const spCanvas = document.getElementById('special-skin-canvas');
        if (spCanvas && !document.getElementById('modal-special').classList.contains('hidden')) {
          this.renderer.drawPortrait(spCanvas, this.pendingSpecialSkin, 'photo', nowMs * 0.001);
        }
      }
      if (!this.state) return;
      if (this.photoQueue.length && this.state.mode !== 'playing') this.photoQueue.shift()();
      if (this.state.mode !== 'lobby') this.drawRadar(nowMs);
      this.renderer.render(this.state, nowMs);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.wormApp = new WormApp();
  });
})(window);
