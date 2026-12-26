(function (global) {
  'use strict';

  const STORAGE_KEY = 'worm_save_v5';

  const SPEED_PRESETS = {
    slow:   { icon: '🐢', label: '느림', mult: 0.84 },
    normal: { icon: '🐰', label: '표준', mult: 1.00 },
    fast:   { icon: '🐆', label: '빠름', mult: 1.24 }
  };

  const DIFFICULTY_PRESETS = {
    easy: {
      icon: '😊', label: '쉬움',
      bossMult: 1.00, preyShare: 0.72, rivalSpeed: 1.00, turnRate: 4.2,
      chaseDist: 11, chaseSpeed: 0.94, leadSec: 0, maxPlayerChasers: 1,
      lungeDist: 0, lungeSpeed: 1.00, lungeSec: 0, lungeCd: 5.0,
      fleeSpeed: 1.05, bossChaseDist: 0, bossSpeed: 0.62, bossDist: 145,
      extraRivals: 0, rivalCapMult: 0.95, matchPlayerSpeed: 0,
      growthMult: 1.00, startLvBonus: 0.06, startSpeedSec: 14, startMagnetSec: 14,
      pickupCount: 5, shieldShare: 0.55, shieldSec: 10, spawnGrace: 2.0, bodyHitSegs: 4,
      skillShots: 6, coinMult: 1.0
    },
    normal: {
      icon: '🔥', label: '보통',
      bossMult: 1.25, preyShare: 0.56, rivalSpeed: 1.02, turnRate: 5.4,
      chaseDist: 18, chaseSpeed: 0.96, leadSec: 0.26, maxPlayerChasers: 2,
      lungeDist: 11, lungeSpeed: 1.14, lungeSec: 0.55, lungeCd: 4.6,
      fleeSpeed: 1.10, bossChaseDist: 28, bossSpeed: 0.80, bossDist: 112,
      extraRivals: 5, rivalCapMult: 1.05, matchPlayerSpeed: 0.02,
      growthMult: 0.88, startLvBonus: 0.02, startSpeedSec: 5, startMagnetSec: 6,
      pickupCount: 2, shieldShare: 0.40, shieldSec: 7, spawnGrace: 1.6, bodyHitSegs: 8,
      skillShots: 4, coinMult: 1.4
    },
    hard: {
      icon: '💀', label: '어려움',
      bossMult: 1.50, preyShare: 0.46, rivalSpeed: 1.06, turnRate: 6.4,
      chaseDist: 22, chaseSpeed: 0.99, leadSec: 0.38, maxPlayerChasers: 3,
      lungeDist: 13, lungeSpeed: 1.18, lungeSec: 0.65, lungeCd: 3.5,
      fleeSpeed: 1.15, bossChaseDist: 38, bossSpeed: 0.90, bossDist: 94,
      extraRivals: 10, rivalCapMult: 1.20, matchPlayerSpeed: 0.025,
      growthMult: 0.78, startLvBonus: 0, startSpeedSec: 0, startMagnetSec: 0,
      pickupCount: 1, shieldShare: 0.30, shieldSec: 5, spawnGrace: 1.4, bodyHitSegs: 14,
      skillShots: 2, coinMult: 2.0
    }
  };

  const RIVAL_STYLES = [
    { colors: ['#E21B2D', '#18141C', '#FF8A9A'], pattern: 'diamondback', spike: '#FFB3C2', splatter: '#FF3A6A' },
    { colors: ['#1E5CF2', '#74D4FF', '#0E2472'], pattern: 'spotted', spike: '#E4F4FF', splatter: '#1E6BFF' },
    { colors: ['#EDF3FA', '#AEBFCF', '#FFFFFF'], pattern: 'crystal', spike: '#FFFFFF', splatter: '#FFFFFF' },
    { colors: ['#30BE22', '#A6F042', '#146618'], pattern: 'spotted', spike: '#C4F6FF', splatter: '#1EDB1E' },
    { colors: ['#1E202C', '#FFD028', '#3A4CE0'], pattern: 'armor', spike: '#FFD43B', splatter: '#FFD000' },
    { colors: ['#A66E3E', '#7A4C24', '#C9935B'], pattern: 'capybara', headType: 'capybara', spike: '#FF8A14', splatter: '#FF9828' },
    { colors: ['#FFA4C0', '#FF789E', '#FFD4E2'], pattern: 'pinkpig', headType: 'pig', spike: '#FF789E', splatter: '#FF72A4' },
    { colors: ['#3B7CFF', '#1E4ECC', '#FFFFFF'], pattern: 'husky', headType: 'dog', spike: '#9CD8FF', splatter: '#3890FF' },
    { colors: ['#F5AE18', '#22E6FF', '#1CA64C'], pattern: 'aztec', spike: '#7CEEFF', splatter: '#FFD000' },
    { colors: ['#FF2A14', '#FFD028', '#FF7B14'], pattern: 'inferno', spike: '#FFE04A', splatter: '#FF681E' },
    { colors: ['#4C86BA', '#26527C', '#F4F8FC'], pattern: 'shark', headType: 'shark', spike: '#76B0DE', splatter: '#48A8F8' },
    { colors: ['#FFE028', '#F2C010', '#FFFFFF'], pattern: 'bananacat', headType: 'bananacat', spike: '#FFE028', splatter: '#FFE830' },
    { colors: ['#42E0C8', '#143266', '#B2FFF4'], pattern: 'jade', spike: '#9CFFF2', splatter: '#28E8D0' },
    { colors: ['#F02678', '#FF9F28', '#6B28D9'], pattern: 'sunset', spike: '#FFBC42', splatter: '#FF428E' },
    { colors: ['#224CFF', '#FF2ED6', '#FFD43B'], pattern: 'galaxy', spike: '#7CE4FF', splatter: '#9838FF' },
    { colors: ['#DC142C', '#FFF8F0', '#FFD238'], pattern: 'imperial', spike: '#FFF6E0', splatter: '#FF3E6C' },
    { colors: ['#7848F2', '#B69EFF', '#2C1468'], pattern: 'crystal', spike: '#FFFFFF', splatter: '#8A3FFC' },
    { colors: ['#7CE824', '#FF54C0', '#2F7A14'], pattern: 'franky', headType: 'franky', spike: '#FF6BD6', splatter: '#66E818' },
    { colors: ['#F8FAFC', '#1A1822', '#E2E8F0'], pattern: 'panda', headType: 'panda', spike: '#1A1822', splatter: '#FFFFFF' },
    { colors: ['#FAF3EC', '#4A342B'], pattern: 'cow', headType: 'pig', spike: '#FF85A8', splatter: '#FFFFFF' },
    { colors: ['#FFE034', '#F0B810', '#FFF6A8'], pattern: 'duck', headType: 'duck', spike: '#FF8A14', splatter: '#FFE230' },
    { colors: ['#32C82C', '#1D941C', '#D2F894'], pattern: 'frog', headType: 'frog', spike: '#88F468', splatter: '#40E84B' },
    { colors: ['#FF92CC', '#F6C28B'], pattern: 'sprinkle', spike: '#FFE066', splatter: '#FF66C4' },
    { colors: ['#FFFFFF', '#E8203A'], pattern: 'cane', spike: '#E8203A', splatter: '#FF3F70' }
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

  global.WormGame.WARM_WORDS = {
    callouts: [],
    floats: [
      ['🛡️ 방어막!', '#74E8FF'], ['🛡️ 방어막 방어!', '#74E8FF'],
      ['🧲 자석 흡입!', '#FFE066'], ['⚡ 부스터 자동 적용!', '#FFE066']
    ],
    names: [...RIVAL_NAMES, 'Player', 'BOSS'],
    banners: [
      ['❄️ ICE 부스터!', '#4DE2FF'], ['🔥 FLAME 부스터!', '#FF7034']
    ]
  };

  const GROWTH = { pellet: 0.0014, killShare: 0.11, orbShare: 0.14 };

  const BODY_GAP = 0.55;
  const DUEL_GAP = 19;
  const FOOD_DENSITY = 0.025;
  const DEBRIS_CAP = 200;
  const PARTICLE_CAP = 200;

  const TOTAL_STAGES = (global.WormGame && global.WormGame.TOTAL_STAGES) || 100;
  const MAX_STARS = TOTAL_STAGES * 3;

  function vividPaint(colors) {
    let best = null;
    for (const c of colors) {
      const h = new global.THREE.Color(c).getHSL({});
      const score = h.s * (1 - Math.abs(h.l - 0.5));
      if (!best || score > best.score) best = { score, h };
    }
    if (!best || best.h.s < 0.35) return '#FFFFFF';
    if (best.h.h < 0.045 || best.h.h > 0.95) return '#FF4A7A';
    return `#${new global.THREE.Color().setHSL(best.h.h > 0.08 && best.h.h < 0.19 ? 0.165 : best.h.h, 1, 0.52).getHexString()}`;
  }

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
          ownedSkins: Array.isArray(p.ownedSkins) ? p.ownedSkins : [],
          speedMode: SPEED_PRESETS[p.speedMode] ? p.speedMode : 'normal',
          difficulty: DIFFICULTY_PRESETS[p.difficulty] ? p.difficulty : 'normal',
          cameraMode: p.cameraMode === 'angled' ? 'angled' : 'overhead',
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
      ownedSkins: [],
      speedMode: 'normal',
      difficulty: 'normal',
      cameraMode: 'overhead',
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
    if (Array.isArray(prog.ownedSkins) && prog.ownedSkins.includes(skin.id)) return true;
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
    return findTouchIndex(head, segments, reach) >= 0;
  }

  function findTouchIndex(head, segments, reach) {
    const r2 = reach * reach;
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      const dx = head.x - s.x;
      if (dx > reach || dx < -reach) continue;
      const dz = head.z - s.z;
      if (dx * dx + dz * dz < r2) return i;
    }
    return -1;
  }

  class WormApp {
    constructor() {
      this.WG = global.WormGame;
      this.sound = new this.WG.SoundEngine();
      this.progress = loadProgress();
      this.sound.sfxEnabled = this.progress.sfxOn;
      this.sound.bgmEnabled = this.progress.bgmOn;
      this.currentView = 'lobby';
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
      this.syncDifficultyButtons();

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
      const syncCamBtn = () => {
        const m = this.progress.cameraMode === 'angled' ? 'angled' : 'overhead';
        if (this.renderer) this.renderer.cameraMode = m;
        camBtn.textContent = m === 'overhead' ? '📷 기본 시점 (위에서 보기)' : '📷 3D 입체 각도 (낮게 보기)';
      };
      syncCamBtn();
      camBtn.addEventListener('click', () => {
        this.sound.playClick();
        if (this.renderer && this.renderer.toggleCameraMode) {
          this.progress.cameraMode = this.renderer.toggleCameraMode();
          saveProgress(this.progress);
          syncCamBtn();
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
      document.querySelectorAll('[data-diff]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
          this.progress.difficulty = btn.dataset.diff;
          saveProgress(this.progress);
          this.syncDifficultyButtons();
          this.applyDifficultyToState(Boolean(this.state && this.state.mode === 'lobby'));
          if (this.currentView === 'lobby') this.renderLobbyUI();
          else if (this.currentView === 'map') this.renderMapScreen();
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
        } else if (e.code === 'Space' && this.state.mode === 'lobby') {
          e.preventDefault();
          this.beginPlayFromLobby();
        }
      });
    }

    bindTouchSteering() {
      const area = document.getElementById('screen-play');
      const stageWrap = document.getElementById('canvas-stage-wrap');
      const RING = 52;
      const fingers = new Map();
      let driver = null;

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
        if (st.mode !== 'playing' || st.bossPhase) return;
        if (driver !== null && fingers.get(driver)?.dragged) {
          fingers.get(e.pointerId).need = 28;
          return;
        }
        driver = e.pointerId;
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
        const dx = e.clientX - f.x;
        const dy = e.clientY - f.y;
        let dist = Math.hypot(dx, dy);
        if (!f.dragged) {
          if (dist < f.need) return;
          const before = driver !== e.pointerId && fingers.get(driver);
          if (before) Object.assign(before, { x: before.lastX ?? before.x, y: before.lastY ?? before.y, dragged: false, need: 26 });
          f.dragged = true;
          driver = e.pointerId;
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

    getDiff() {
      return DIFFICULTY_PRESETS[this.progress.difficulty] || DIFFICULTY_PRESETS.normal;
    }

    getBossLevel(stage, diff = this.getDiff()) {
      const base = stage.baseBossLevel || stage.bossLevel;
      return Math.round(base * (diff.bossMult || 1));
    }

    calcStartLevel(stage) {
      const up = (this.progress.upgrades && this.progress.upgrades.startLevel) || 1;
      if (up <= 1) return stage.startLv;
      const mulLv = Math.round(stage.startLv * (1 + (up - 1) * 0.28));
      const addLv = stage.startLv + (up - 1) * Math.max(1, Math.round(stage.startLv * 0.25));
      return Math.max(mulLv, addLv);
    }

    rivalSpeedScale(diff = this.getDiff()) {
      const upLv = (this.progress.upgrades && this.progress.upgrades.speed) || 1;
      return (diff.rivalSpeed || 1) * (1 + (upLv - 1) * (diff.matchPlayerSpeed || 0));
    }

    syncDifficultyButtons() {
      const mode = DIFFICULTY_PRESETS[this.progress.difficulty] ? this.progress.difficulty : 'normal';
      document.querySelectorAll('[data-diff]').forEach((el) => {
        el.classList.toggle('active', el.dataset.diff === mode);
      });
    }

    applyDifficultyToState(rebuildLobby = false) {
      const st = this.state;
      if (!st) return;
      const d = this.getDiff();
      const changed = st.diff !== d;
      st.diff = d;
      const newBossLv = this.getBossLevel(st.stage, d);
      st.stage.bossLevel = newBossLv;
      st.stage.rivalCount = (st.stage.baseRivalCount || st.stage.rivalCount) + (d.extraRivals || 0);
      if (st.boss) {
        st.boss.level = newBossLv;
        st.boss.speed = st.stage.baseSpeed * (d.bossSpeed || 0.62) * (1 + ((this.progress.upgrades.speed || 1) - 1) * (d.matchPlayerSpeed || 0));
      }
      if (rebuildLobby) {
        st.rivals = [];
        for (let i = 0; i < st.stage.rivalCount; i++) st.rivals.push(this.createRival(i));
        st.pickups = [];
        this.streamPickups();
        this.updateLeaderboard();
        return;
      }
      const rScale = this.rivalSpeedScale(d);
      for (const rv of st.rivals) {
        const factor = rv.speedFactor || 0.75;
        rv.speed = st.stage.baseSpeed * factor * rScale;
      }
      while (st.rivals.length < st.stage.rivalCount) st.rivals.push(this.createRival(st.rivals.length));
      if (st.pickups.length > d.pickupCount) st.pickups.length = d.pickupCount;
      else this.streamPickups();
      if (changed && st.mode === 'playing') this.updatePlayHUD();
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

      if (view === 'lobby') this.renderLobbyUI();
      else if (view === 'map') this.renderMapScreen();
      else if (view === 'wardrobe') this.renderWardrobeScreen();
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
      const curBossLv = this.getBossLevel(stage);
      document.getElementById('title-coin-count').textContent = this.progress.coins.toLocaleString();
      document.getElementById('lobby-star-count').textContent = getTotalStars(this.progress);
      document.getElementById('title-progress-badge').textContent = `${stage.id}. ${stage.world.name}`;
      document.getElementById('title-boss-badge').textContent = `BOSS Lv.${curBossLv.toLocaleString()}`;
      document.getElementById('milestone-track').innerHTML = this.WG.STAGES.slice(stage.id - 1, stage.id + 2)
        .map((s, i) => `<span class="ms-chest ${i === 0 ? 'current' : ''}"><svg class="ic"><use href="#i-chest"/></svg><b>Lv.${this.getBossLevel(s).toLocaleString()}</b></span>`).join('<span class="ms-line"></span>');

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
              const newLv = this.calcStartLevel(this.state.stage);
              this.state.worm.level = newLv;
              this.state.lobbyBonusPreview = Math.max(0, newLv - this.state.stage.startLv);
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
            <span class="stage-boss-tag">👹 Lv${this.getBossLevel(st).toLocaleString()}</span>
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
      const focusNode = container.querySelector('.is-next') || open[open.length - 1];
      if (this.progress.unlockedStage > 5 && focusNode) {
        focusNode.scrollIntoView({ block: 'center' });
      } else {
        const mapEl = document.getElementById('screen-map');
        if (mapEl) mapEl.scrollTop = 0;
      }
    }

    renderWardrobeScreen() {
      const skinGrid = document.getElementById('skin-grid');
      const hatGrid = document.getElementById('hat-grid');
      const tabBar = document.getElementById('skin-tier-tabs');
      skinGrid.innerHTML = '';
      hatGrid.innerHTML = '';
      this.wardrobeTier = this.wardrobeTier || 'all';

      const coinEl = document.getElementById('wardrobe-coin-count');
      if (coinEl) coinEl.textContent = this.progress.coins.toLocaleString();

      const curSkin = this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0];
      const tierBadge = document.getElementById('wardrobe-preview-tier');
      const nameBadge = document.getElementById('wardrobe-preview-name');
      if (tierBadge) {
        const tier = curSkin.tier || 'common';
        tierBadge.className = `tier-pill t-${tier}`;
        tierBadge.textContent = tier.toUpperCase();
      }
      if (nameBadge) nameBadge.textContent = curSkin.name;

      if (tabBar) {
        tabBar.innerHTML = '';
        const topRow = document.createElement('div');
        topRow.className = 'skin-filter-row';
        const tierRow = document.createElement('div');
        tierRow.className = 'skin-tier-row';
        const animalTotal = this.WG.SKINS.filter((s) => s.animal).length;
        for (const t of (this.WG.SKIN_TIERS || [{ id: 'all', label: '전체' }])) {
          const tb = document.createElement('button');
          tb.type = 'button';
          tb.className = `tier-tab t-${t.id}${this.wardrobeTier === t.id ? ' active' : ''}`;
          tb.textContent = t.id === 'all' ? `전체 (${this.WG.SKINS.length}종)`
            : t.id === 'animal' ? `🐾 동물·캐릭터 (${animalTotal}종)`
            : t.id === 'vip' ? '👑 VIP' : t.label;
          tb.addEventListener('click', () => {
            this.sound.playClick();
            this.wardrobeTier = t.id;
            this.renderWardrobeScreen();
          });
          (t.id === 'all' || t.id === 'animal' ? topRow : tierRow).appendChild(tb);
        }
        tabBar.appendChild(topRow);
        tabBar.appendChild(tierRow);
      }

      const list = this.wardrobeTier === 'all'
        ? this.WG.SKINS
        : this.wardrobeTier === 'animal'
          ? this.WG.SKINS.filter((s) => s.animal)
          : this.WG.SKINS.filter((s) => s.tier === this.wardrobeTier);
      const secTitle = document.getElementById('skin-section-title');
      const ownedCount = list.filter((s) => isSkinUnlocked(this.progress, s)).length;
      if (secTitle) {
        const tLabel = this.wardrobeTier === 'all' ? '전체 스킨'
          : this.wardrobeTier === 'animal' ? '3D 동물·캐릭터 스킨'
          : `${this.wardrobeTier.toUpperCase()} 스킨`;
        secTitle.textContent = `🐉 ${tLabel} (${ownedCount}/${list.length}종)`;
      }

      for (const skin of list) {
        const unlocked = isSkinUnlocked(this.progress, skin);
        const price = Number(skin.price) || 0;
        const canBuy = !unlocked && price > 0 && this.progress.coins >= price;
        const tier = skin.tier || 'common';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `wardrobe-item t-${tier} ${this.progress.skinId === skin.id ? 'selected' : ''} ${unlocked ? '' : 'locked'} ${canBuy ? 'can-buy' : ''}`;
        btn.disabled = !unlocked && !canBuy;
        const statusHtml = unlocked
          ? (this.progress.skinId === skin.id ? '장착 중 ✓' : '선택')
          : (canBuy
            ? `<svg class="ic"><use href="#i-coin"/></svg>${price.toLocaleString()}`
            : `🔒 ${skin.unlockStage}단계 · ${price.toLocaleString()}`);
        btn.innerHTML = `
          <span class="item-tier-dot">${tier === 'vip' ? 'VIP' : tier[0].toUpperCase()}</span>
          <canvas class="item-pic" width="264" height="198"></canvas>
          <span class="item-name">${skin.name}</span>
          <span class="item-status">${statusHtml}</span>
        `;
        if (unlocked) {
          btn.addEventListener('click', () => {
            this.sound.playClick();
            this.progress.skinId = skin.id;
            saveProgress(this.progress);
            if (this.state) this.state.skinId = skin.id;
            this.renderWardrobeScreen();
          });
        } else if (canBuy) {
          btn.addEventListener('click', () => {
            this.progress.coins -= price;
            if (!Array.isArray(this.progress.ownedSkins)) this.progress.ownedSkins = [];
            if (!this.progress.ownedSkins.includes(skin.id)) this.progress.ownedSkins.push(skin.id);
            this.progress.skinId = skin.id;
            saveProgress(this.progress);
            this.sound.playCoin();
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
      const key = `${look.pattern}|${look.headType || ''}|${look.colors.join()}|${look.spikeColor}`;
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
      const rawStage = this.WG.ensureStageLayout(this.WG.STAGES.find((s) => s.id === stageId) || this.WG.STAGES[0]);
      const diff = this.getDiff();
      const stage = {
        ...rawStage,
        baseBossLevel: rawStage.bossLevel,
        baseRivalCount: rawStage.rivalCount,
        bossLevel: this.getBossLevel(rawStage, diff),
        rivalCount: rawStage.rivalCount + (diff.extraRivals || 0)
      };
      const world = stage.world;
      document.body.style.background = world.groundColor;

      const startLv = this.calcStartLevel(stage);
      const vis = levelToVisuals(startLv, stage.bossLevel);
      const initTrail = [];
      for (let i = 0; i <= 420; i++) initTrail.push({ x: -i * 0.11, z: Math.sin(i * 0.16) * 0.35 });

      const bossAngle = Math.random() * Math.PI * 2;
      const bossDist = diff.bossDist || 145;
      const bossScale = 2.15;
      const bossSegs = 36;
      const bossUpSpd = 1 + ((this.progress.upgrades.speed || 1) - 1) * (diff.matchPlayerSpeed || 0);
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
        speed: stage.baseSpeed * (diff.bossSpeed || 0.62) * bossUpSpd,
        bodyScale: bossScale,
        segCount: bossSegs,
        maxSegCount: bossSegs,
        aiTimer: 0.4,
        biteTimer: 0,
        roarTimer: 0,
        trail: [],
        segments: []
      };
      boss.trail = straightTrail(boss.x, boss.z, boss.angle, bossSegs * 0.54 * bossScale + 3);
      sampleTrailSegments(boss.trail, bossSegs, 0.54 * bossScale, boss.segments);

      const skin = this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0];

      const st = {
        stage,
        diff,
        skinId: this.progress.skinId,
        hatId: this.progress.hatId,
        mode: initialMode, // 'lobby' | 'playing' | 'paused' | 'clear' | 'gameover'
        bossPhase: false,
        timeOverTimer: 0,
        bossClashProgress: 0,
        bossClashTimer: 0,
        bossBannerTimer: 0,
        bossBannerText: '',
        duel: null,
        winFlash: 0,
        huntTimeLeft: stage.huntSeconds,
        elapsedPlayTime: 0,
        boostChanceDone: false,
        boostAlarmTimer: 0,
        pendingSkillKind: 'ice',
        activeSkill: null,
        boss,
        worldZoom: 1.0,
        milestoneStep: 0,
        nextMilestoneLv: Math.max(Math.round(stage.bossLevel * 0.16), Math.round(startLv * 1.9)),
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
          maxDuelSegs: vis.longSegs,
          bodyScale: vis.bodyScale,
          paint: skin.splatterColor || vividPaint(skin.colors),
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
        shieldTimer: 0,
        magnetBoostTimer: 0,
        speedBoostTimer: 0,
        speedPadTimer: 0,
        invincibleTimer: 0,
        blinkInvincible: false,
        tailBiteCd: 0,
        tailFleeTimer: 0,
        bodyBounceCd: 0,
        kills: 0,
        pace: 1,
        slowTimer: 0,
        slowScale: 1,
        slowCooldown: 0,
        trauma: 0,
        camPunch: 0,
        camKick: 0,
        impactFlash: 0,
        hurtFlash: 0,
        threat: 0,
        knockTimer: 0,
        knockX: 0,
        knockZ: 0,
        earnedCoins: 0,
        boosting: false,
        feverTimer: 0,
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
        banner: null,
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
        stats: { kills: 0, hits: 0, shieldBlocks: 0, deaths: 0, rescues: 0 }
      };

      this.state = st;
      for (let i = 0; i < stage.rivalCount; i++) st.rivals.push(this.createRival(i));
      this.streamFoods(true);
      this.streamPickups();
      this.updateLeaderboard();
      this.fitBoardCanvas();
    }

    wantsMusic() {
      return Boolean(this.state) && (this.state.mode === 'lobby' || this.state.mode === 'playing');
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
      const st = this.state;
      this.applyDifficultyToState(true);
      const d = st.diff;
      st.mode = 'playing';
      st.elapsedPlayTime = 0;
      st.invincibleTimer = d.spawnGrace;
      st.blinkInvincible = false;
      st.shieldTimer = 0;
      if (this.renderer) {
        const r = Math.max(0.001, st.worm.level / Math.max(40, st.stage.bossLevel || 180));
        this.renderer.smoothSizeZoom = Math.min(1.78, 0.62 + Math.pow(r, 0.38) * 0.76);
      }
      this.hudText = new Map();
      this.playHud.classList.remove('boss-cinema');
      document.getElementById('start-boosters').classList.add('hidden');

      if (d.startLvBonus > 0 || d.startSpeedSec > 0 || d.startMagnetSec > 0) {
        if (d.startLvBonus > 0 && st.stage.startLv > 1) {
          const lvBonus = Math.max(3, Math.round(st.stage.bossLevel * d.startLvBonus));
          this.addPlayerLevel(lvBonus, true);
        }
        st.speedBoostTimer = d.startSpeedSec;
        st.magnetBoostTimer = d.startMagnetSec;
        this.addFloatingWordAtWorld(st.worm.x, st.worm.z, '⚡ 부스터 자동 적용!', '#FFE066', 22);
      }

      this.sound.setBgmWorld(st.stage.world.id);
      this.sound.setBgmLevel(0);
      if (this.sound.bgmEnabled) this.sound.startBgm();
      this.showOverlayView('play');
      this.updateLeaderboard();
      this.updatePlayHUD();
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
      const R = Math.min(118, Math.max(62, viewR * 1.35 + 10));
      const want = Math.min(640, Math.round(FOOD_DENSITY * Math.PI * R * R));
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
      const base = Math.max(1, Math.round(st.stage.bossLevel * GROWTH.pellet));
      const r = Math.random();
      f.x = pt.x;
      f.z = pt.z;
      f.color = PELLET_COLORS[Math.floor(Math.random() * PELLET_COLORS.length)];
      if (r < 0.035) {
        f.kind = SWIRL_KINDS[Math.floor(Math.random() * SWIRL_KINDS.length)];
        f.mega = true;
        f.value = base * 5;
      } else if (r < 0.14) {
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
      const d = st.diff || this.getDiff();
      const w = st.worm;
      for (let i = st.pickups.length - 1; i >= 0; i--) {
        if (Math.hypot(st.pickups[i].x - w.x, st.pickups[i].z - w.z) > 125) st.pickups.splice(i, 1);
      }
      while (st.pickups.length < d.pickupCount) {
        const pt = this.pointAhead(34, 102, 3.1);
        st.pickups.push({ id: this.nextEntityId++, x: pt.x, z: pt.z, kind: Math.random() < d.shieldShare ? 'shield' : 'magnet' });
      }
    }

    rollRivalLevel() {
      const st = this.state;
      const d = st.diff || this.getDiff();
      const p = st.worm.level;
      const r = Math.random();
      if (r < d.preyShare) {
        const lo = Math.max(1, Math.floor(p * 0.25));
        const hi = Math.max(1, Math.min(p - 1, Math.round(p * 0.85)));
        return lo >= hi ? hi : lo + Math.floor(Math.random() * (hi - lo + 1));
      }
      const mult = r < d.preyShare + (1 - d.preyShare) * 0.68
        ? 1.15 + Math.random() * 0.55
        : 1.75 + Math.random() * 1.05;
      const minBig = p < 5 ? p + 1 + Math.floor(Math.random() * 3) : p + 1;
      const cap = Math.round(st.stage.bossLevel * (d.rivalCapMult || 0.95));
      return Math.min(cap, Math.max(minBig, Math.round(p * mult)));
    }

    createRival(index) {
      const st = this.state;
      const stage = st.stage;
      const diff = st.diff || this.getDiff();
      const style = RIVAL_STYLES[index % RIVAL_STYLES.length];
      const speedFactor = 0.72 + (index % 4) * 0.05;
      const rv = {
        id: this.nextEntityId++,
        name: RIVAL_NAMES[index % RIVAL_NAMES.length],
        styleKey: index % RIVAL_STYLES.length,
        colors: style.colors,
        pattern: style.pattern,
        headType: style.headType || null,
        spikeColor: style.spike,
        splatterColor: style.splatter,
        speedFactor,
        speed: stage.baseSpeed * speedFactor * this.rivalSpeedScale(diff),
        lungeTimer: 0,
        lungeCd: 1.5 + Math.random() * 2.5,
        segments: []
      };
      const near = index < 15 + (diff.extraRivals || 0);
      const a = (index / Math.max(15, 15 + (diff.extraRivals || 0))) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const preySlots = diff.preyShare >= 0.7 ? 4 : (diff.preyShare >= 0.5 ? 2 : 1);
      const preyMax = Math.max(1, Math.min(st.worm.level - 1, Math.round(st.worm.level * 0.76)));
      const level = near && index % 5 < preySlots
        ? Math.max(1, Math.min(preyMax, Math.round(st.worm.level * (0.28 + Math.random() * 0.48))))
        : this.rollRivalLevel();
      const d = near
        ? (level > st.worm.level ? 44 + Math.random() * 22 : 20 + (index % 5) * 11 + Math.random() * 6)
        : 105 + Math.sqrt(Math.random()) * (stage.radius - 125);
      this.placeRival(rv, Math.cos(a) * d, Math.sin(a) * d, Math.random() * Math.PI * 2, level);
      return rv;
    }

    placeRival(rv, x, z, angle, level) {
      const vis = levelToVisuals(level, this.state.stage.bossLevel);
      Object.assign(rv, {
        alive: true, isLeader: false, respawnTimer: 0, biteTimer: 0, biteCd: 0, biteSlowTimer: 0, frozenTimer: 0,
        lungeTimer: 0, lungeCd: 1.2 + Math.random() * 2.0,
        x, z, angle, targetAngle: angle, aiTimer: Math.random() * 0.3, level,
        segCount: vis.segCount, bodyScale: vis.bodyScale,
        mode: 'roam', far: false
      });
      rv.trail = straightTrail(x, z, angle, (vis.segCount + 4) * 0.46 * vis.bodyScale);
      sampleTrailSegments(rv.trail, vis.segCount, 0.46 * vis.bodyScale, rv.segments);
    }

    growRival(rv, amount) {
      const d = this.state.diff || this.getDiff();
      const cap = this.state.stage.bossLevel * (d.rivalCapMult || 0.95);
      if (rv.level >= cap) return;
      rv.level = Math.round(Math.min(cap, rv.level + Math.max(1, amount)));
      const vis = levelToVisuals(rv.level, this.state.stage.bossLevel);
      rv.segCount = vis.segCount;
      rv.bodyScale = vis.bodyScale;
    }

    streamRivals() {
      const st = this.state;
      const w = st.worm;
      const d = st.diff || this.getDiff();
      const ringMin = Math.max(40, this.viewRadius() * 1.1);
      const ringMax = ringMin + 30;
      const target = 15 + (d.extraRivals || 0) + Math.round(Math.min(1, st.stage.id / 50) * 5);
      const spare = [];
      let near = 0;
      for (let i = st.rivals.length - 1; i >= 0; i--) {
        const rv = st.rivals[i];
        const d = Math.hypot(rv.x - w.x, rv.z - w.z);
        if (!rv.alive) {
          if (rv.respawnTimer <= 0) spare.push(rv);
        } else if (d < ringMax + 8) {
          near++;
        } else if (d > ringMax + 45) {
          spare.push(rv);
        }
      }
      while (near < target && spare.length > 0) {
        const rv = spare.splice(Math.floor(Math.random() * spare.length), 1)[0];
        const pt = this.pointAhead(ringMin, ringMax, 2.6);
        const face = Math.atan2(w.z - pt.z, w.x - pt.x) + (Math.random() - 0.5) * 2.8;
        this.placeRival(rv, pt.x, pt.z, face, this.rollRivalLevel());
        near++;
      }
    }

    addTrauma(v) {
      this.state.trauma = Math.min(1, this.state.trauma + v);
    }

    flowPace(realDt) {
      const st = this.state;
      const goal = st.slowTimer > 0 ? st.slowScale : 1;
      st.slowTimer = Math.max(0, st.slowTimer - realDt);
      st.pace += (goal - st.pace) * (1 - Math.exp(-realDt * (goal < st.pace ? 28 : 13)));
      if (Math.abs(goal - st.pace) < 0.01) st.pace = goal;
      return st.pace;
    }

    slowMo(sec, scale) {
      const st = this.state;
      if (st.slowCooldown > 0 && st.mode === 'playing') return;
      st.slowTimer = sec;
      st.slowScale = scale;
      st.slowCooldown = sec + 2.4;
    }

    haptic(ms) {
      if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(ms);
    }

    showBanner(icon, title, sub, color, sec = 1.7) {
      this.state.banner = { icon, title, sub, color, timer: sec, maxTimer: sec };
      this.state.milestoneBanner = null;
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

    addPlayerLevel(amount, big = false, minGain = 0) {
      const st = this.state;
      const w = st.worm;
      const boss = st.stage.bossLevel;
      const gMul = st.diff && !st.bossPhase ? st.diff.growthMult : 1;
      const highSoft = !st.bossPhase && w.level > boss
        ? Math.max(0.28, 1 / (1 + ((w.level - boss) / Math.max(40, boss)) * 1.4))
        : 1;
      let v = amount * gMul * highSoft;
      st.gainAcc += v;
      let gain = Math.floor(st.gainAcc);
      if (minGain > 0 && gain < minGain) {
        gain = minGain;
        st.gainAcc = 0;
      } else {
        st.gainAcc -= gain;
      }
      w.eatGlowTimer = 0.35;
      if (gain < 1) return;
      this.setPlayerLevel(w.level + gain);
      st.floatAcc += gain;
      st.floatBig = st.floatBig || big;

      if (!st.bossPhase && w.level >= st.nextMilestoneLv) {
        st.milestoneStep++;
        const isWorld = st.milestoneStep % 2 === 1;
        if (!st.banner) {
          st.milestoneBanner = { line1: 'BIGGER', line2: isWorld ? 'WORLD!' : 'SNAKE!', line2Color: isWorld ? '#FF4FD8' : '#33B5FF', timer: 1.55 };
        }
        if (isWorld) st.worldZoom = Math.min(1.08, st.worldZoom + 0.03);
        st.nextMilestoneLv = Math.round(w.level * 1.7);
        w.chompSwell = 0.85;
        this.addTrauma(0.2);
        this.sound.playPowerup();
        this.addShockwave(w.x, w.z, 20, 160, '#FFFFFF', 7, 0.45);
        this.spawnBurstAtWorld(w.x, w.z, '#40E84B', 10, 'rect');
        this.spawnBurstAtWorld(w.x, w.z, isWorld ? '#FF4FD8' : '#33B5FF', 10, 'rect');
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

    canEat(rv) {
      return rv.frozenTimer > 0 || rv.level < this.state.worm.level;
    }

    snapShut(sec, swell, squash) {
      const w = this.state.worm;
      w.jaw = 0;
      w.jawLock = sec;
      w.chompSwell = Math.max(w.chompSwell, swell);
      w.squashV += squash;
    }

    biteRivalBody(victim, hitIdx, killer, isPlayerBite) {
      const st = this.state;
      const w = st.worm;
      if (!victim.alive || victim.biteCd > 0) return;
      if (hitIdx <= 0 || victim.level <= 2 || victim.segCount <= 4) {
        this.devourEnemy(victim, killer, isPlayerBite);
        return;
      }

      victim.biteCd = 0.095;
      const seg = victim.segments[hitIdx] || { x: victim.x, z: victim.z };
      const tailRatio = Math.max(0.16, Math.min(0.36, (victim.segments.length - hitIdx) / Math.max(4, victim.segments.length) * 0.5));
      const taken = Math.max(1, Math.min(victim.level - 1, Math.round(victim.level * tailRatio)));
      const xpBase = Math.min(taken, Math.max(2, Math.round(st.stage.bossLevel * 0.14)));
      victim.level = Math.max(1, victim.level - taken);
      const vis = levelToVisuals(victim.level, st.stage.bossLevel);
      victim.segCount = Math.max(3, Math.min(victim.segCount - 2, vis.segCount));
      victim.bodyScale = vis.bodyScale;
      if (victim.segments.length > victim.segCount) victim.segments.length = victim.segCount;

      const color = victim.splatterColor || vividPaint(victim.colors);
      const nearPlayer = Math.hypot(seg.x - w.x, seg.z - w.z) < this.viewRadius() + 24;
      const swirlKind = SWIRL_KINDS[victim.id % SWIRL_KINDS.length];
      if (nearPlayer) {
        this.spawnSplatter(seg.x, seg.z, color, victim.bodyScale * 0.85);
        for (let k = 0; k < 2; k++) {
          this.dropOrb(
            seg.x + (Math.random() - 0.5) * 1.1,
            seg.z + (Math.random() - 0.5) * 1.1,
            swirlKind,
            Math.max(1, xpBase * 0.12),
            false
          );
        }
      }

      if (!isPlayerBite) {
        if (killer) {
          killer.biteTimer = 0.28;
          if (killer !== st.boss) this.growRival(killer, Math.max(1, taken * 0.35));
        }
        if (nearPlayer) this.spawnDebris(seg.x, seg.z, victim.colors, 4, 0.55);
        return;
      }

      const gain = Math.max(1, Math.round(xpBase * 0.26));
      st.earnedCoins += Math.max(2, Math.min(18, Math.round(taken * 0.05) + 2));
      this.addPlayerLevel(gain, true, 1);
      this.snapShut(0.035, 0.38, 4.2);
      w.lvPop = 0.55;
      w.eatGlowTimer = 0.4;
      w.gulpWaves.push({ pos: -0.3, power: 0.62 });
      if (w.gulpWaves.length > 6) w.gulpWaves.shift();
      this.addTrauma(0.1);
      this.haptic(14);
      this.addShockwave(seg.x, seg.z, 8, 44, color, 4, 0.2);
      this.spawnDebris(seg.x, seg.z, [...victim.colors, '#FFFFFF'], 6, 0.68);
      this.spawnBurstAtWorld(seg.x, seg.z, color, 6, 'drop', 0.9);
      this.sound.playBite(0.42);
    }

    bitePlayerTail(attacker, hitIdx) {
      const st = this.state;
      const w = st.worm;
      if (st.mode !== 'playing' || st.invincibleTimer > 0) return;
      if (st.shieldTimer > 0) {
        this.takeHit(attacker);
        return;
      }
      if (hitIdx <= 0 || w.level <= 2) {
        this.takeHit(attacker);
        return;
      }
      if (st.tailBiteCd > 0) return;

      st.tailBiteCd = 0.72;
      st.tailFleeTimer = 0.72;
      st.stats.hits++;
      st.stats.tailBites = (st.stats.tailBites || 0) + 1;
      const seg = w.segments[hitIdx] || { x: w.x, z: w.z };
      const frac = hitIdx <= 3 ? 0.16 : 0.10;
      const loss = Math.max(1, Math.round(w.level * frac));
      const nextLv = Math.max(1, w.level - loss);
      this.setPlayerLevel(nextLv);
      if (w.segments.length > w.segmentCount) w.segments.length = w.segmentCount;

      if (attacker) {
        attacker.biteTimer = 0.45;
        attacker.biteSlowTimer = 0.85;
        attacker.lungeTimer = 0;
        if (attacker !== st.boss) this.growRival(attacker, Math.max(1, loss * 0.35));
      }

      const skin = this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0];
      const paint = w.paint || skin.splatterColor || vividPaint(skin.colors);
      this.spawnSplatter(seg.x, seg.z, paint, w.bodyScale * 1.15);
      for (let k = 0; k < 3; k++) {
        this.dropOrb(
          seg.x + (Math.random() - 0.5) * 1.2,
          seg.z + (Math.random() - 0.5) * 1.2,
          SWIRL_KINDS[k % SWIRL_KINDS.length],
          Math.max(1, loss * 0.22),
          k === 0
        );
      }
      this.spawnDebris(seg.x, seg.z, [...skin.colors, '#FFFFFF'], 10, 0.85);
      this.addShockwave(seg.x, seg.z, 10, 88, '#FF3B5C', 7, 0.3);
      this.addFloatingWordAtWorld(seg.x, seg.z, `-${loss.toLocaleString()}`, '#FF4D6D', 22);
      st.hurtFlash = 0.38;
      this.addTrauma(0.45);
      this.haptic(45);
      this.sound.playHurt();

      if (nextLv <= 1 && loss >= 2) {
        this.handlePlayerDeath(attacker);
      }
    }

    bounceFromBody(entity, seg, pushDist) {
      const dx = entity.x - seg.x;
      const dz = entity.z - seg.z;
      const d = Math.hypot(dx, dz) || 0.001;
      const nx = dx / d;
      const nz = dz / d;
      const step = Math.max(0.35, pushDist - d + 0.35);
      entity.x += nx * step;
      entity.z += nz * step;
      const away = Math.atan2(nz, nx);
      if (entity === this.state.worm) {
        if (this.state.bodyBounceCd <= 0) {
          this.state.bodyBounceCd = 0.22;
          this.state.knockTimer = 0.12;
          this.state.knockX = nx * 13;
          this.state.knockZ = nz * 13;
          this.addTrauma(0.12);
          this.haptic(16);
          this.sound.playClick();
        }
      } else {
        entity.angle = away;
        entity.targetAngle = away;
      }
    }

    devourEnemy(victim, killer, isPlayerKill) {
      const st = this.state;
      const w = st.worm;
      victim.alive = false;
      victim.isLeader = false;
      victim.respawnTimer = 1.6 + Math.random() * 1.4;
      const color = victim.splatterColor || vividPaint(victim.colors);
      const nearPlayer = Math.hypot(victim.x - w.x, victim.z - w.z) < this.viewRadius() + 24;

      if (nearPlayer) {
        this.spawnSplatter(victim.x, victim.z, color, victim.bodyScale * (isPlayerKill ? 1.45 : 1.2));
        const mid = victim.segments[Math.floor(victim.segments.length * 0.45)];
        if (mid) this.spawnSplatter(mid.x, mid.z, color, victim.bodyScale * 0.95);
      }

      const worth = isPlayerKill ? Math.min(victim.level, st.stage.bossLevel * 0.65) : victim.level;
      const swirlKind = SWIRL_KINDS[victim.id % SWIRL_KINDS.length];
      const victimBody = [{ x: victim.x, z: victim.z }, ...victim.segments.map((p) => ({ x: p.x, z: p.z }))];
      const orbCount = Math.min(12, Math.max(4, Math.ceil(victim.segCount * 0.35)));
      if (nearPlayer) {
        for (let k = 0; k < orbCount; k++) {
          const seg = victimBody[Math.floor((k / orbCount) * victimBody.length)];
          this.dropOrb(
            seg.x + (Math.random() - 0.5) * 0.7,
            seg.z + (Math.random() - 0.5) * 0.7,
            swirlKind,
            Math.max(1, (worth * GROWTH.orbShare) / orbCount),
            k % 3 === 0
          );
        }
      }

      if (!isPlayerKill) {
        if (killer) {
          killer.biteTimer = 0.42;
          if (killer !== st.boss) this.growRival(killer, victim.level * 0.22);
        }
        if (nearPlayer) this.spawnDebris(victim.x, victim.z, victim.colors, 7, 0.7);
        return;
      }

      st.kills++;
      st.stats.kills = st.kills;
      const power = Math.min(1, Math.max(0.22, worth / Math.max(1, w.level)));
      const heading = Math.atan2(victim.z - w.z, victim.x - w.x);

      st.earnedCoins += Math.max(12, Math.min(95, Math.round(victim.level * 0.06) + 12));
      this.addPlayerLevel(Math.max(1, worth * GROWTH.killShare), true, 1);

      this.snapShut(0.055, 0.6 + power * 0.3, 7 + power * 7);
      w.lvPop = 0.9;
      w.eatGlowTimer = 0.65;
      w.gulpWaves.push({ pos: -0.4, power: 0.75 + power * 0.55 });
      if (w.gulpWaves.length > 6) w.gulpWaves.shift();
      st.camPunch = Math.max(st.camPunch, 0.25 + power * 0.4);
      this.addTrauma(0.18 + power * 0.26);
      this.haptic(Math.round(14 + power * 28));
      this.addShockwave(victim.x, victim.z, 12, 60 + power * 75, color, 5 + power * 4, 0.26);
      this.spawnDebris(victim.x, victim.z, [...victim.colors, '#FFFFFF'], Math.round(6 + power * 10), 0.8 + power * 0.45, heading);
      this.spawnBurstAtWorld(victim.x, victim.z, color, Math.round(8 + power * 10), 'drop', 1.2);
      this.sound.playBite(power);
    }

    updateJaw(realDt) {
      const st = this.state;
      const w = st.worm;
      let goal = 0.03;
      let big = 0;
      if (st.bossPhase) {
        const winningBite = st.duel && st.duel.stage === 'bite' && st.duel.win;
        goal = st.mode === 'playing' ? (winningBite ? 0.95 : (st.duel && st.duel.stage === 'charge' ? 0.75 : 0.08)) : 0.03;
        big = winningBite ? 0.35 : 0;
      } else if (st.mode === 'playing') {
        if (w.foodNear > 0) goal = 0.36;
        for (const rv of st.rivals) {
          if (!rv.alive || rv.far || !this.canEat(rv)) continue;
          const gap = Math.hypot(rv.x - w.x, rv.z - w.z) - 0.88 * (w.bodyScale + rv.bodyScale);
          if (gap > 6.0 || Math.abs(wrapAngleDiff(Math.atan2(rv.z - w.z, rv.x - w.x), w.angle)) > 1.15) continue;
          const wide = 1 - Math.max(0, gap) / 6.0;
          goal = Math.max(goal, 0.38 + wide * 0.68);
          big = Math.max(big, 0.75 * Math.min(1, 0.35 + wide));
        }
      }
      if (w.foodNear > 0) w.foodNear -= realDt;
      if (w.jawLock > 0) w.jawLock -= realDt;
      else w.jaw += (goal - w.jaw) * Math.min(1, realDt * (goal > w.jaw ? 26 : 15));
      w.maw += (big - w.maw) * Math.min(1, realDt * (big > w.maw ? 16 : 9));
    }

    takeHit(attacker) {
      const st = this.state;
      const w = st.worm;
      if (st.mode !== 'playing' || st.invincibleTimer > 0) return;
      st.stats.hits++;

      if (st.shieldTimer > 0) {
        st.stats.shieldBlocks++;
        st.shieldTimer = 0;
        st.invincibleTimer = 2.0;
        st.blinkInvincible = true;
        const away = Math.atan2(w.z - attacker.z, w.x - attacker.x);
        st.knockTimer = 0.28;
        st.knockX = Math.cos(away) * 24;
        st.knockZ = Math.sin(away) * 24;
        w.angle = away;
        w.targetAngle = away;
        st.touchTarget = null;
        this.addTrauma(0.55);
        this.haptic(60);
        this.sound.playHurt();
        this.addShockwave(w.x, w.z, 14, 140, '#4DE2FF', 9, 0.38);
        this.spawnDebris(w.x, w.z, ['#4DE2FF', '#FFFFFF', '#A5F3FF'], 18, 1);
        this.addFloatingWordAtWorld(w.x, w.z, '🛡️ 방어막 방어!', '#74E8FF', 22);
        return;
      }

      this.handlePlayerDeath(attacker);
    }

    handlePlayerDeath(attacker) {
      const st = this.state;
      const w = st.worm;
      if (st.mode !== 'playing') return;
      st.mode = 'gameover';
      st.stats.deaths++;
      st.touchActive = false;
      st.touchTarget = null;
      if (st.thumbRing) st.thumbRing.active = false;
      if (attacker) attacker.biteTimer = 0.55;

      const skin = this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0];
      const paint = w.paint || skin.splatterColor || vividPaint(skin.colors);
      this.spawnSplatter(w.x, w.z, paint, w.bodyScale * 1.9);
      const mid = w.segments[Math.floor(w.segments.length * 0.4)];
      if (mid) this.spawnSplatter(mid.x, mid.z, paint, w.bodyScale * 1.4);
      this.spawnBurstAtWorld(w.x, w.z, paint, 24, 'drop');
      this.spawnDebris(w.x, w.z, [...skin.colors, '#FFFFFF'], 24, 1.25);
      this.addShockwave(w.x, w.z, 16, 180, '#FF3B5C', 10, 0.45);
      st.hurtFlash = 0.6;
      this.addTrauma(0.95);
      this.haptic(140);
      this.sound.stopBgm();
      this.sound.playHurt();
      this.sound.playExplosion(0.75);
      this.sound.playNotes([392.0, 349.23, 311.13, 261.63], 0.13, 0.26, 'triangle', 0.14);

      const totalCoins = st.earnedCoins;
      if (totalCoins > 0) {
        this.progress.coins += totalCoins;
        saveProgress(this.progress);
      }

      const killerLabel = attacker ? `${attacker.name} (Lv.${attacker.level.toLocaleString()})` : '큰 뱀';
      window.setTimeout(() => {
        if (this.state !== st || st.mode !== 'gameover') return;
        this.showResultModal({
          won: false,
          badge: 'GAME OVER',
          earnedStars: 0,
          totalCoins,
          rewardText: `${killerLabel}에게 먹혔어요!`,
          unlockedSkin: null
        });
      }, 1150);
    }

    enterBossPhase() {
      const st = this.state;
      if (!st || st.bossPhase || st.mode === 'gameover' || st.mode === 'clear') return;
      st.bossPhase = true;
      st.timeOverTimer = 0;
      st.huntTimeLeft = 0;
      st.invincibleTimer = 0;
      st.touchActive = false;
      st.touchTarget = null;
      if (st.thumbRing) st.thumbRing.active = false;
      st.milestoneBanner = null;
      st.banner = null;
      st.fxQueue = [];
      st.boostAlarmTimer = 0;
      st.threat = 0;
      st.knockTimer = 0;
      st.speedPadTimer = 0;
      st.bossBannerText = 'BOSS FIGHT';
      st.bossBannerTimer = 1.4;

      const w = st.worm;
      const b = st.boss;
      const playerWins = w.level >= b.level;
      st.duel = { stage: 'stare', t: 0, fade: 0.5, win: playerWins, bites: 0, chew: 0 };
      st.bossClashProgress = 0;
      st.bossClashTimer = 0;

      document.getElementById('start-boosters').classList.add('hidden');
      this.playHud.classList.add('boss-cinema');

      const skin = this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0];
      w.paint = skin.splatterColor || vividPaint(skin.colors);
      w.maxDuelSegs = w.segmentCount;
      w.x = 0;
      w.z = 9;
      w.angle = -Math.PI / 2;
      w.targetAngle = -Math.PI / 2;
      this.layMyBody();

      b.alive = true;
      b.evoScale = b.bodyScale;
      b.bodyScale = w.bodyScale * (playerWins ? 1.06 : 1.28);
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

    layMyBody(wave = 0) {
      const st = this.state;
      const w = st.worm;
      w.trail.length = 0;
      for (let i = 0; i <= 330; i++) {
        const wob = wave > 0
          ? Math.sin(i * 0.14 - st.bossClashTimer * 14) * wave * Math.min(1, i / 22)
          : Math.sin(i * 0.06) * 0.16;
        w.trail.push({ x: w.x * Math.max(0, 1 - i / 40) + wob, z: w.z + i * 0.14 });
      }
      sampleTrailSegments(w.trail, w.segmentCount, BODY_GAP * w.bodyScale, w.segments);
    }

    triggerBossTapSurge() {
    }

    biteInDuel(power) {
      const st = this.state;
      const w = st.worm;
      const b = st.boss;
      const win = st.duel.win;
      const paint = win ? b.paint : w.paint;
      const skin = this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0];
      const colors = win ? b.colors : skin.colors;
      const hx = win ? b.x : w.x;
      const hz = win ? b.z : w.z;

      if (win) {
        w.biteTimer = 0.45;
        this.snapShut(0.06, 0.65, 6 + power * 5);
        w.gulpWaves.push({ pos: -0.4, power: 1.1 });
        if (w.gulpWaves.length > 6) w.gulpWaves.shift();
      } else {
        b.biteTimer = 0.45;
      }
      this.sound.playBossChomp();
      this.spawnBurstAtWorld(hx, hz, paint, Math.round(10 + power * 10), 'drop');
      this.spawnDebris(hx, hz, [...colors, '#FFFFFF'], Math.round(4 + power * 5), 1);
      st.duel.bites++;
      this.spawnSplatter(hx + (Math.random() - 0.5) * 7.5, hz + (win ? 2 : -2) + (Math.random() - 0.5) * 9, paint, 1.45 + power * 0.7);
    }

    clashWithBoss() {
      const st = this.state;
      const w = st.worm;
      const b = st.boss;
      const win = st.duel.win;
      const paint = win ? b.paint : w.paint;
      st.duel.stage = 'bite';
      st.duel.t = 0;
      st.duel.chew = 0.2;
      st.bossClashTimer = 0;
      this.addTrauma(0.95);
      this.haptic(90);
      st.camPunch = 0.9;
      if (!win) st.hurtFlash = 0.45;
      this.sound.playBite(1);
      for (const [dx, dz, size] of [[0, 0.5, 2.5], [-3.6, 3.4, 2.2], [3.4, 4.2, 2.0], [-1.5, 8, 2.4], [2.6, -3.4, 1.6], [-4.4, -1.6, 1.5]]) {
        this.spawnSplatter(w.x + dx, w.z + dz, paint, size);
      }
      this.spawnBurstAtWorld(b.x, b.z, paint, 28, 'drop');
      this.biteInDuel(1);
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
      const mouth = 0.95 * (d.win ? w.bodyScale : b.bodyScale);

      if (d.stage !== 'bite') {
        if (d.stage === 'stare' && d.t > 1.2) {
          d.stage = 'charge';
          d.t = 0;
          this.sound.playRoar();
        }
        const go = d.stage === 'charge' ? Math.min(1, d.t / 0.36) : 0;
        w.z = 9 + Math.sin(st.bossClashTimer * 5) * 0.12 - go * go * 2.2;
        b.x = Math.sin(st.bossClashTimer * 2.6) * 0.55 * (1 - go);
        b.z = (9 - DUEL_GAP) - Math.sin(st.bossClashTimer * 3.1) * 0.45 * (1 - go) + (DUEL_GAP - mouth - 2.2) * go * go;
        this.layBossBody(0.45 * (1 - go));
        this.layMyBody();
        if (go >= 1) this.clashWithBoss();
        return;
      }

      st.bossClashProgress = Math.min(1, st.bossClashProgress + 0.48 * dt);
      if ((d.chew = (d.chew || 0) - dt) <= 0) {
        d.chew = 0.22;
        this.biteInDuel(0.65 + st.bossClashProgress * 0.45);
      }

      const heat = st.bossClashProgress;
      if (d.win) {
        const targetZ = 6.8 - heat * 6.8;
        w.z += (targetZ - w.z) * Math.min(1, dt * 10);
        w.x = Math.sin(st.bossClashTimer * 22) * (0.12 + heat * 0.16);
        this.layMyBody();
        b.x = w.x;
        b.z = w.z - mouth;
        const left = Math.max(2, Math.round(b.maxSegCount * (1 - heat * 0.94)));
        if (left < b.segCount) {
          b.segCount = left;
          this.addPlayerLevel(Math.max(5, stage.bossLevel * 0.025), true);
          st.floatAcc = 0;
        }
        this.layBossBody(0.35 + heat * 0.55);

        if (st.bossClashProgress >= 0.99) this.handleBossVictory();
      } else {
        const targetBossZ = (6.8 - mouth) + heat * 7.6;
        b.z += (targetBossZ - b.z) * Math.min(1, dt * 10);
        b.x = Math.sin(st.bossClashTimer * 22) * (0.14 + heat * 0.18);
        this.layBossBody(0.2);
        w.x = b.x;
        w.z = b.z + mouth;
        w.segmentCount = Math.max(2, Math.round(w.maxDuelSegs * (1 - heat * 0.94)));
        this.layMyBody(0.4 + heat * 0.55);

        if (st.bossClashProgress >= 0.99) this.handleBossDefeat();
      }
    }

    handleBossVictory() {
      const st = this.state;
      const b = st.boss;
      const w = st.worm;
      st.mode = 'clear';
      b.alive = false;

      const stageId = st.stage.id;
      const isFinal = stageId === TOTAL_STAGES;
      const ratio = w.level / Math.max(1, st.stage.bossLevel);
      const earnedStars = (st.kills >= 5 || ratio >= 1.15 || st.rankInfo.rank === 1) ? 3 : (st.kills >= 2 || ratio >= 1.05 ? 2 : 1);
      const totalCoins = Math.round((st.stage.coinReward + st.earnedCoins) * ((st.diff && st.diff.coinMult) || 1));

      const prevSkins = new Set(this.WG.SKINS.filter((s) => isSkinUnlocked(this.progress, s)).map((s) => s.id));
      this.progress.coins += totalCoins;
      this.progress.stars[String(stageId)] = Math.max(this.progress.stars[String(stageId)] || 0, earnedStars);
      if (stageId >= this.progress.unlockedStage && stageId < TOTAL_STAGES) this.progress.unlockedStage = stageId + 1;
      saveProgress(this.progress);

      const unlockedSkin = this.WG.SKINS.find((s) => !prevSkins.has(s.id) && isSkinUnlocked(this.progress, s));
      this.pendingSpecialSkin = unlockedSkin || null;

      this.addTrauma(1);
      st.camPunch = 1;
      w.chompSwell = 0.9;
      w.lvPop = 1;
      this.haptic(160);
      this.sound.playBite(1);
      this.sound.playExplosion(1);
      this.spawnSplatter(b.x, b.z, b.paint, 2.8);
      this.spawnBurstAtWorld(b.x, b.z, b.paint, 32, 'drop');
      this.addShockwave(b.x, b.z, 24, 260, '#FFFFFF', 12, 0.45, true);
      this.spawnDebris(b.x, b.z, [...b.colors, '#FFFFFF'], 32, 1.4);

      for (let i = 0; i < 3; i++) {
        st.fxQueue.push({
          t: 0.14 + i * 0.12,
          run: () => {
            const ex = w.x + (Math.random() - 0.5) * 9;
            const ez = w.z - 1 - Math.random() * 7;
            this.addTrauma(0.35);
            this.sound.playExplosion(0.45);
            this.spawnSplatter(ex, ez, b.paint, 1.8);
            this.spawnBurstAtWorld(ex, ez, i % 2 ? '#FFFFFF' : b.paint, 14, 'drop');
            this.spawnBurstAtWorld(ex, ez, RAINBOW[i], 10, 'rect');
          }
        });
      }
      st.fxQueue.push({ t: 0.55, run: () => { st.winFlash = 0.001; } });

      this.sound.stopBgm();
      window.setTimeout(() => {
        if (isFinal) this.sound.playGrandClear();
        else this.sound.playStageClear();
      }, 650);

      window.setTimeout(() => {
        if (this.state !== st || st.mode !== 'clear') return;
        this.showResultModal({
          won: true,
          badge: isFinal ? `ALL ${TOTAL_STAGES} CLEAR!` : 'MY SCORE',
          earnedStars,
          totalCoins,
          rewardText: `${st.stage.world.bossName} 격파!`,
          unlockedSkin
        });
      }, 1550);
    }

    handleBossDefeat() {
      const st = this.state;
      const w = st.worm;
      const b = st.boss;
      st.mode = 'gameover';
      st.stats.deaths++;

      const skin = this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0];
      const paint = w.paint || skin.splatterColor || vividPaint(skin.colors);
      const totalCoins = Math.round(st.stage.coinReward * 0.25) + st.earnedCoins;
      this.progress.coins += totalCoins;
      saveProgress(this.progress);

      this.addTrauma(1);
      st.hurtFlash = 0.65;
      this.haptic(160);
      this.spawnSplatter(w.x, w.z, paint, 2.5);
      this.spawnBurstAtWorld(w.x, w.z, paint, 28, 'drop');
      this.spawnDebris(w.x, w.z, [...skin.colors, '#FFFFFF'], 28, 1.35);
      this.addShockwave(w.x, w.z, 20, 220, '#FF3B5C', 11, 0.45);
      this.sound.stopBgm();
      this.sound.playRoar();
      this.sound.playExplosion(0.85);
      this.sound.playNotes([392.0, 349.23, 311.13, 261.63], 0.13, 0.26, 'triangle', 0.15);

      window.setTimeout(() => {
        if (this.state !== st || st.mode !== 'gameover') return;
        this.showResultModal({
          won: false,
          badge: 'BOSS DEFEAT',
          earnedStars: 0,
          totalCoins,
          rewardText: `보스 Lv.${b.level.toLocaleString()}보다 레벨이 낮았어요!`,
          unlockedSkin: null
        });
      }, 1150);
    }

    showResultModal({ won, badge, earnedStars, totalCoins, rewardText, unlockedSkin }) {
      const st = this.state;
      const stageId = st.stage.id;
      const isFinal = stageId === TOTAL_STAGES;
      const card = document.getElementById('my-score-card');
      card.classList.toggle('is-defeat', !won);

      document.getElementById('clear-badge').textContent = badge;
      document.getElementById('ms-kills-text').textContent = st.kills;
      const starsEl = document.getElementById('clear-stars');
      if (won) {
        starsEl.classList.remove('hidden');
        starsEl.innerHTML = [1, 2, 3].map((n) => `<span class="big-star ${n <= earnedStars ? 'earned' : ''}">★</span>`).join('');
      } else {
        starsEl.classList.add('hidden');
        starsEl.innerHTML = '';
      }

      const skin = this.WG.SKINS.find((s) => s.id === this.progress.skinId) || this.WG.SKINS[0];
      const rows = [
        { name: 'Player', look: skin, score: st.worm.level, isMe: true },
        ...st.rivals.slice(0, 5).map((r) => ({
          name: r.name,
          look: r,
          score: won ? Math.min(Math.max(1, st.worm.level - 5), r.level) : r.level,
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
      document.getElementById('ms-rank-text').textContent = ords[rows.findIndex((row) => row.isMe)] || '1st';
      document.querySelectorAll('#ms-board-list canvas').forEach((cv, i) => this.takePhoto(cv, rows[i].look));

      document.getElementById('clear-rewards').innerHTML =
        `<div class="reward-pill"><svg class="ic"><use href="#i-coin"/></svg>+${totalCoins.toLocaleString()} · ${rewardText}</div>`;

      const nextBtn = document.getElementById('btn-modal-next');
      const replayBtn = document.getElementById('btn-modal-replay');
      if (won) {
        nextBtn.classList.remove('hidden');
        nextBtn.textContent = isFinal ? '홈으로' : `NEXT STAGE ${stageId + 1}`;
        replayBtn.textContent = '🔄 다시 하기';
      } else {
        nextBtn.classList.add('hidden');
        replayBtn.textContent = '🔄 다시 도전';
      }

      if (won && unlockedSkin) {
        document.getElementById('special-skin-emoji').textContent = unlockedSkin.emoji;
        document.getElementById('special-skin-name').textContent = unlockedSkin.name;
        document.getElementById('modal-special').classList.remove('hidden');
      } else {
        document.getElementById('modal-clear').classList.remove('hidden');
      }
    }

    openBoostChanceModal() {
      const st = this.state;
      if (!st || st.mode !== 'playing' || st.bossPhase) return;
      const isIce = Math.random() < 0.55;
      const shots = (st.diff && st.diff.skillShots) || 6;
      st.pendingSkillKind = isIce ? 'ice' : 'flame';
      st.activeSkill = { kind: st.pendingSkillKind, shotsLeft: shots, cooldown: 0.25 };
      this.sound.playPowerup();
      this.showBanner(
        isIce ? '❄️' : '🔥',
        isIce ? 'ICE 부스터!' : 'FLAME 부스터!',
        isIce ? `얼음 파동 ${shots}발 자동 발사!` : `불꽃 탄환 ${shots}발 자동 발사!`,
        isIce ? '#4DE2FF' : '#FF7034'
      );
      this.updatePlayHUD();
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
      this.addTrauma(0.08);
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
        if (rv.alive) entries.push({ name: rv.name, level: rv.level, isPlayer: false, ref: rv });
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
    }

    setText(id, text, asHtml = false) {
      const m = this.hudText || (this.hudText = new Map());
      if (m.get(id) === text) return;
      m.set(id, text);
      const el = document.getElementById(id);
      if (!el) return;
      if (asHtml) el.innerHTML = text;
      else el.textContent = text;
    }

    updateLobbyIdle(dt, nowMs) {
      const w = this.state.worm;
      const t = nowMs * 0.001;
      const len = 4.6;
      w.bodyScale = 1.02;
      w.x = -2.25 + Math.sin(t * 1.4) * 0.08;
      w.z = 0.95 + Math.sin(t * 2.2) * 0.08;
      w.angle = Math.PI + Math.cos(t * 2.2) * 0.06;
      w.trail = [];
      for (let i = 0; i * 0.085 < len + 1.2; i++) {
        w.trail.push({ x: w.x + i * 0.085, z: w.z + Math.sin(t * 2.4 - i * 0.095) * 0.16 * Math.min(1, i / 22) });
      }
      sampleTrailSegments(w.trail, 7, 0.66 * w.bodyScale, w.segments);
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
      cool('hurtFlash');
      cool('slowCooldown');
      cool('bossBannerTimer');
      if (st.banner && (st.banner.timer -= realDt) <= 0) st.banner = null;
      if (st.milestoneBanner && (st.milestoneBanner.timer -= realDt) <= 0) st.milestoneBanner = null;

      st.floatTimer -= realDt;
      if (st.floatAcc > 0 && st.floatTimer <= 0 && this.renderer) {
        st.floatTimer = 0.22;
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
      if (st.mode === 'paused') return;
      const dt = realDt * this.flowPace(realDt);
      this.updateFx(st.mode === 'playing' ? Math.max(dt, realDt * 0.75) : dt, realDt);
      if (st.mode !== 'playing') return;

      for (const key of ['invincibleTimer', 'shieldTimer', 'magnetBoostTimer', 'speedBoostTimer', 'speedPadTimer', 'tailBiteCd', 'tailFleeTimer', 'bodyBounceCd']) {
        if (st[key] > 0) st[key] = Math.max(0, st[key] - dt);
      }
      if (st.bossPhase) {
        if (st.boss.alive) this.updateBossDuel(dt);
        return;
      }

      st.elapsedPlayTime += dt;
      if (this.updateHuntClock(dt)) return;

      if (st.activeSkill && st.activeSkill.shotsLeft > 0) {
        st.activeSkill.cooldown -= dt;
        if (st.activeSkill.cooldown <= 0) {
          st.activeSkill.cooldown = 0.7;
          this.fireSkillShot();
        }
      }
      this.updateProjectiles(dt);
      this.movePlayer(dt);
      this.eatPickupsAndFood(dt);
      if (this.updateRoamingBoss(dt)) return;
      if (st.mode !== 'playing') return;
      this.updateRivals(dt);
      if (st.mode !== 'playing') return;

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
      if (st.timeOverTimer > 0) {
        st.timeOverTimer -= dt;
        if (st.timeOverTimer <= 0) {
          this.enterBossPhase();
          return true;
        }
        return false;
      }
      const prevSec = Math.ceil(st.huntTimeLeft);
      st.huntTimeLeft = Math.max(0, st.huntTimeLeft - dt);
      const sec = Math.ceil(st.huntTimeLeft);
      if (sec !== prevSec) {
        if (sec <= 10 && sec >= 1) this.sound.playTick(sec <= 3);
        if (sec <= 3) this.addTrauma(0.14);
        this.sound.setBgmLevel(sec <= 10 ? 2 : 0);
        this.updatePlayHUD();
      }
      if (st.huntTimeLeft <= 0) {
        st.bossBannerText = 'TIME OVER';
        st.bossBannerTimer = 0.65;
        st.timeOverTimer = 0.6;
        this.sound.playTick(true);
        return false;
      }
      if (!st.boostChanceDone && st.elapsedPlayTime >= st.stage.huntSeconds * 0.42 && st.huntTimeLeft > 14) {
        if (st.boostAlarmTimer <= 0) {
          st.boostAlarmTimer = 3.0;
          this.sound.playClick();
        } else {
          st.boostAlarmTimer -= dt;
          if (st.boostAlarmTimer <= 0) {
            st.boostChanceDone = true;
            this.openBoostChanceModal();
          }
        }
      }
      return false;
    }

    movePlayer(dt) {
      const st = this.state;
      const w = st.worm;
      const stage = st.stage;

      if (st.touchTarget && !st.thumbRing.active) {
        const tdx = st.touchTarget.x - w.x;
        const tdz = st.touchTarget.z - w.z;
        if (Math.hypot(tdx, tdz) > 0.7) w.targetAngle = Math.atan2(tdz, tdx);
        else if (!st.touchActive) st.touchTarget = null;
      }
      const turn = 8.4 * dt;
      w.angle += Math.max(-turn, Math.min(turn, wrapAngleDiff(w.targetAngle, w.angle)));

      const preset = SPEED_PRESETS[this.progress.speedMode] || SPEED_PRESETS.normal;
      let spd = stage.baseSpeed * preset.mult * (1 + ((this.progress.upgrades.speed || 1) - 1) * 0.03);
      if (st.speedBoostTimer > 0) spd *= 1.14;
      if (st.tailFleeTimer > 0) spd *= 1.2;
      if (st.speedPadTimer > 0) spd *= 1.52;
      w.speedNow += (spd - w.speedNow) * Math.min(1, dt * (spd > w.speedNow ? 14 : 5));
      w.x += Math.cos(w.angle) * w.speedNow * dt;
      w.z += Math.sin(w.angle) * w.speedNow * dt;
      if (st.knockTimer > 0) {
        st.knockTimer -= dt;
        w.x += st.knockX * dt;
        w.z += st.knockZ * dt;
      }

      for (const bp of stage.boostPads) {
        if (Math.abs(w.x - bp.x) < 2.8 && Math.abs(w.z - bp.z) < 2.8 && st.speedPadTimer < 1.0) {
          st.speedPadTimer = 1.7;
          this.sound.playWhoosh();
          this.addTrauma(0.08);
          this.addShockwave(bp.x, bp.z, 10, 74, '#40E84B', 6, 0.28);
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
      for (let i = st.pickups.length - 1; i >= 0; i--) {
        const pk = st.pickups[i];
        if (Math.hypot(pk.x - w.x, pk.z - w.z) > 2.2 + w.bodyScale * 0.6) continue;
        st.pickups.splice(i, 1);
        this.sound.playPowerup();
        this.addShockwave(pk.x, pk.z, 8, 80, pk.kind === 'shield' ? '#4DE2FF' : '#FFE066', 6, 0.32);
        if (pk.kind === 'shield') {
          st.shieldTimer = (st.diff && st.diff.shieldSec) || 10;
          this.addFloatingWordAtWorld(pk.x, pk.z, '🛡️ 방어막!', '#74E8FF', 21);
        } else {
          st.magnetBoostTimer = 10;
          this.addFloatingWordAtWorld(pk.x, pk.z, '🧲 자석 흡입!', '#FFE066', 21);
        }
      }

      const eatR = 1.35 * w.bodyScale;
      const magUp = (this.progress.upgrades.magnet || 1) - 1;
      const strong = st.magnetBoostTimer > 0;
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
        this.addPlayerLevel(f.value, isSwirl, 1);
        st.eatStreak = (st.eatStreak || 0) + 1;
        this.sound.playEat(st.eatStreak);
        if (isSwirl) {
          st.earnedCoins += f.kind === 'swirlGold' ? 5 : 2;
          w.chompSwell = Math.max(w.chompSwell, 0.28);
          this.snapShut(0.025, 0.28, 2.5);
          if (f.mega) {
            w.gulpWaves.push({ pos: -0.3, power: 0.45 });
            if (w.gulpWaves.length > 6) w.gulpWaves.shift();
            this.spawnBurstAtWorld(f.x, f.z, '#FFE066', 4, 'star');
          }
        }
      }
    }

    updateRoamingBoss(dt) {
      const st = this.state;
      const w = st.worm;
      const b = st.boss;
      if (!b.alive) return false;
      const diffCfg = st.diff || this.getDiff();
      const pd = Math.hypot(w.x - b.x, w.z - b.z);
      if (b.biteTimer > 0) b.biteTimer = Math.max(0, b.biteTimer - dt);
      if (b.biteSlowTimer > 0) b.biteSlowTimer = Math.max(0, b.biteSlowTimer - dt);

      let bossTarget = null;
      let bossTargetDist = diffCfg.bossChaseDist || 0;
      if (bossTargetDist > 0) {
        if (w.level < b.level && st.invincibleTimer <= 0 && pd < bossTargetDist) {
          bossTarget = w;
          bossTargetDist = pd;
        }
        for (const rv of st.rivals) {
          if (!rv.alive || rv.far || rv.level >= b.level) continue;
          const rd = Math.hypot(rv.x - b.x, rv.z - b.z);
          if (rd < bossTargetDist * 0.92) {
            bossTarget = rv;
            bossTargetDist = rd;
          }
        }
      }
      const bossHunting = Boolean(bossTarget);
      if (bossHunting) {
        const tgtSpd = bossTarget === w ? w.speedNow : bossTarget.speed;
        const lead = Math.min(0.35, bossTargetDist / Math.max(10, b.speed * 1.6));
        const tx = bossTarget.x + Math.cos(bossTarget.angle) * tgtSpd * lead;
        const tz = bossTarget.z + Math.sin(bossTarget.angle) * tgtSpd * lead;
        b.targetAngle = Math.atan2(tz - b.z, tx - b.x);
        if (bossTargetDist < 18) b.biteTimer = Math.max(b.biteTimer, 0.25);
      } else {
        b.aiTimer -= dt;
        if (b.aiTimer <= 0) {
          b.aiTimer = 0.6;
          if (pd > 135) b.targetAngle = Math.atan2(w.z - b.z, w.x - b.x) + (Math.random() - 0.5) * 1.1;
          else if (Math.hypot(b.x, b.z) > st.stage.radius - 20) b.targetAngle = Math.atan2(-b.z, -b.x);
          else b.targetAngle = b.angle + (Math.random() - 0.5) * 0.9;
        }
      }
      const catchUp = (pd > 175 ? 2.4 : (bossHunting ? 1.08 : 1)) * (b.biteSlowTimer > 0 ? 0.58 : 1);
      const bossTurn = bossHunting ? (diffCfg.turnRate ? diffCfg.turnRate * 0.48 : 2.6) : 1.8;
      b.angle += Math.max(-bossTurn * dt, Math.min(bossTurn * dt, wrapAngleDiff(b.targetAngle, b.angle)));
      b.x += Math.cos(b.angle) * b.speed * catchUp * dt;
      b.z += Math.sin(b.angle) * b.speed * catchUp * dt;
      const bp = b.trail[0];
      if (!bp || Math.hypot(b.x - bp.x, b.z - bp.z) >= 0.2) b.trail.unshift({ x: b.x, z: b.z });
      if (b.trail.length > 240) b.trail.length = 240;
      if (pd < this.activeRadius() + 20) sampleTrailSegments(b.trail, b.segCount, 0.54 * b.bodyScale, b.segments);

      for (const rv of st.rivals) {
        if (!rv.alive || rv.far || rv.level >= b.level) continue;
        if (Math.abs(rv.x - b.x) > 28 || Math.abs(rv.z - b.z) > 28) continue;
        const rsum = b.bodyScale + rv.bodyScale;
        if (Math.hypot(rv.x - b.x, rv.z - b.z) < 0.82 * rsum) {
          this.devourEnemy(rv, b, false);
        } else {
          const bIdx = findTouchIndex(b, rv.segments, 0.54 * rsum);
          if (bIdx >= 0) this.biteRivalBody(rv, bIdx, b, false);
        }
      }

      const sum = w.bodyScale + b.bodyScale;
      const headTouch = pd < 0.86 * sum;
      if (w.level < b.level) {
        if (headTouch) {
          this.takeHit(b);
          return false;
        }
        const tailHit = findTouchIndex(b, w.segments, 0.48 * sum);
        if (tailHit >= 0) {
          this.bitePlayerTail(b, tailHit);
          return false;
        }
        const bossBodyIdx = findTouchIndex(w, b.segments, 0.52 * sum);
        if (bossBodyIdx >= 0) {
          this.bounceFromBody(w, b.segments[bossBodyIdx], 0.56 * sum);
        }
      } else if (headTouch) {
        this.bounceFromBody(w, b, 0.92 * sum);
      }
      return false;
    }

    updateRivals(dt) {
      const st = this.state;
      const w = st.worm;
      const stage = st.stage;
      const activeR = this.activeRadius();
      const active = [];

      for (const rv of st.rivals) {
        if (!rv.alive) {
          rv.respawnTimer -= dt;
          continue;
        }
        const pd = Math.hypot(w.x - rv.x, w.z - rv.z);
        if (pd > activeR + (rv.far ? 0 : 14)) {
          rv.far = true;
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
        if (rv.biteCd > 0) rv.biteCd = Math.max(0, rv.biteCd - dt);
        if (rv.biteSlowTimer > 0) rv.biteSlowTimer = Math.max(0, rv.biteSlowTimer - dt);
        if (rv.frozenTimer > 0) rv.frozenTimer = Math.max(0, rv.frozenTimer - dt);
        rv.pd = pd;
      }

      const diffCfg = st.diff || this.getDiff();
      active.sort((a, b) => a.pd - b.pd);
      const chaserBudget = { left: diffCfg.maxPlayerChasers || 1 };
      for (const rv of active) {
        const edible = this.canEat(rv);
        this.moveRival(rv, dt, edible, active, chaserBudget);
        this.rivalEatFood(rv);
      }

      for (let i = 0; i < active.length; i++) {
        const a = active[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < active.length; j++) {
          const b = active[j];
          if (!b.alive || a.level === b.level) continue;
          if (Math.abs(a.x - b.x) > 26 || Math.abs(a.z - b.z) > 26) continue;
          const sum = a.bodyScale + b.bodyScale;
          const big = a.level > b.level ? a : b;
          const small = a.level > b.level ? b : a;
          if (Math.hypot(big.x - small.x, big.z - small.z) < 0.82 * sum) {
            this.devourEnemy(small, big, false);
            if (!a.alive) break;
            continue;
          }
          const bodyIdx = findTouchIndex(big, small.segments, 0.56 * sum);
          if (bodyIdx >= 0) {
            this.biteRivalBody(small, bodyIdx, big, false);
            if (!a.alive) break;
          }
        }
      }

      for (const rv of active) {
        if (!rv.alive || Math.abs(w.x - rv.x) > 50 || Math.abs(w.z - rv.z) > 50) continue;
        const sum = w.bodyScale + rv.bodyScale;
        const headTouch = Math.hypot(w.x - rv.x, w.z - rv.z) < 0.88 * sum;
        if (this.canEat(rv)) {
          if (headTouch) {
            this.devourEnemy(rv, null, true);
          } else {
            const bodyIdx = findTouchIndex(w, rv.segments, 0.62 * sum);
            if (bodyIdx >= 0) {
              this.biteRivalBody(rv, bodyIdx, null, true);
            } else {
              const bumpIdx = findTouchIndex(rv, w.segments, 0.52 * sum);
              if (bumpIdx >= 0) this.bounceFromBody(rv, w.segments[bumpIdx], 0.56 * sum);
            }
          }
        } else if (rv.level > w.level) {
          if (headTouch) {
            this.takeHit(rv);
            if (st.mode !== 'playing') break;
          } else {
            const tailHit = findTouchIndex(rv, w.segments, 0.52 * sum);
            if (tailHit >= 0) {
              this.bitePlayerTail(rv, tailHit);
              if (st.mode !== 'playing') break;
            } else {
              const bigBodyIdx = findTouchIndex(w, rv.segments, 0.52 * sum);
              if (bigBodyIdx >= 0) this.bounceFromBody(w, rv.segments[bigBodyIdx], 0.56 * sum);
            }
          }
        }
      }
    }

    moveRival(rv, dt, edible, active, chaserBudget) {
      const st = this.state;
      const w = st.worm;
      const stage = st.stage;
      let speedMul = 1;
      const diffCfg = st.diff || this.getDiff();
      const turn = diffCfg.turnRate || 4.2;
      rv.targetIsPlayer = false;

      if (rv.lungeTimer > 0) rv.lungeTimer = Math.max(0, rv.lungeTimer - dt);
      if (rv.lungeCd > 0) rv.lungeCd = Math.max(0, rv.lungeCd - dt);

      if (rv.frozenTimer > 0) {
        speedMul = 0.15;
        rv.lungeTimer = 0;
        rv.mode = 'roam';
      } else {
        let threat = null;
        let threatDist = 14.5;
        if (edible && rv.pd < threatDist) {
          threat = w;
          threatDist = rv.pd;
        }
        const b = st.boss;
        if (b && b.alive && b.level > rv.level) {
          const bd = Math.hypot(b.x - rv.x, b.z - rv.z);
          if (bd < Math.min(18, threatDist + 3)) {
            threat = b;
            threatDist = bd;
          }
        }
        for (const other of active) {
          if (!other.alive || other === rv || other.level <= rv.level) continue;
          const d = Math.hypot(other.x - rv.x, other.z - rv.z);
          if (d < threatDist) {
            threat = other;
            threatDist = d;
          }
        }

        if (threat) {
          rv.mode = 'roam';
          rv.lungeTimer = 0;
          speedMul = diffCfg.fleeSpeed || 1.05;
          const fromThreat = Math.atan2(rv.z - threat.z, rv.x - threat.x);
          rv.targetAngle = fromThreat + Math.sin(st.elapsedPlayTime * 5 + rv.id) * 0.42;
        } else {
          const aiHuntR = Math.max(20, diffCfg.chaseDist + 4);
          let prey = null;
          let preyDist = aiHuntR;
          for (const other of active) {
            if (!other.alive || other === rv || other.level >= rv.level) continue;
            const d = Math.hypot(other.x - rv.x, other.z - rv.z);
            if (d < preyDist) {
              prey = other;
              preyDist = d;
            }
          }

          const playerHuntR = Math.min(diffCfg.chaseDist, this.viewRadius() * 0.88 + 3);
          const canChasePlayer = !edible && rv.level > w.level && st.invincibleTimer <= 0
            && rv.pd < playerHuntR && (!chaserBudget || chaserBudget.left > 0);
          if (canChasePlayer && (!prey || rv.pd < preyDist * 0.85)) {
            prey = w;
            preyDist = rv.pd;
            if (chaserBudget) chaserBudget.left--;
            rv.targetIsPlayer = true;
          }

          if (prey) {
            const preySpd = prey === w ? w.speedNow : prey.speed;
            const lead = diffCfg.leadSec ? Math.min(diffCfg.leadSec, preyDist / Math.max(8, rv.speed * 1.4)) : 0;
            const tx = prey.x + Math.cos(prey.angle) * preySpd * lead;
            const tz = prey.z + Math.sin(prey.angle) * preySpd * lead;
            rv.targetAngle = Math.atan2(tz - rv.z, tx - rv.x);
            if (diffCfg.lungeDist > 0 && preyDist < diffCfg.lungeDist && rv.lungeCd <= 0 && Math.abs(wrapAngleDiff(rv.targetAngle, rv.angle)) < 0.85) {
              rv.lungeTimer = diffCfg.lungeSec || 0.65;
              rv.lungeCd = diffCfg.lungeCd || 4.0;
              rv.biteTimer = Math.max(rv.biteTimer, rv.lungeTimer + 0.18);
            }
            rv.mode = rv.lungeTimer > 0 ? 'lunge' : 'roam';
            speedMul = rv.lungeTimer > 0 ? (diffCfg.lungeSpeed || 1.15) : diffCfg.chaseSpeed;
          } else {
            rv.mode = 'roam';
            if ((rv.aiTimer -= dt) <= 0) {
              rv.aiTimer = 0.3 + Math.random() * 0.25;
              this.steerRoaming(rv);
            }
          }
        }
      }

      if (Math.hypot(rv.x, rv.z) > stage.radius - 12) rv.targetAngle = Math.atan2(-rv.z, -rv.x);

      if (rv.biteSlowTimer > 0) speedMul *= 0.56;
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

    steerRoaming(rv) {
      let best = null;
      let bestScore = 24;
      for (const f of this.state.foods) {
        if (Math.abs(f.x - rv.x) > 24 || Math.abs(f.z - rv.z) > 24) continue;
        const d = Math.hypot(f.x - rv.x, f.z - rv.z);
        const score = f.kind === 'pellet' ? d : d * 0.55;
        if (score < bestScore) {
          bestScore = score;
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
        this.growRival(rv, f.value * 0.45);
        return;
      }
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
        this.renderer.drawPortrait(this.previewCanvas, { ...skin, hatId: this.progress.hatId }, 'lie', nowMs * 0.001);
      }
      if (this.pendingSpecialSkin) {
        const spCanvas = document.getElementById('special-skin-canvas');
        if (spCanvas && !document.getElementById('modal-special').classList.contains('hidden')) {
          this.renderer.drawPortrait(spCanvas, this.pendingSpecialSkin, 'photo', nowMs * 0.001);
        }
      }
      if (!this.state) return;
      if (this.photoQueue.length && this.state.mode !== 'playing') {
        const batch = this.currentView === 'wardrobe' ? 3 : 1;
        for (let i = 0; i < batch && this.photoQueue.length; i++) this.photoQueue.shift()();
      }
      this.renderer.render(this.state, nowMs);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.wormApp = new WormApp();
  });
})(window);
