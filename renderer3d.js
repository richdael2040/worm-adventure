(function (global) {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  const RAINBOW = ['#FF4D79', '#FFA94D', '#FFE066', '#40E84B', '#33B5FF', '#9775FA'];
  const SWIRLS = ['swirlRed', 'swirlBlue', 'swirlGold', 'swirlGreen', 'swirlPurple', 'dragonOrb'];
  const linearCache = new Map();

  function linearColor(css) {
    let c = linearCache.get(css);
    if (!c) {
      c = new global.THREE.Color(css).convertSRGBToLinear();
      linearCache.set(css, c);
    }
    return c;
  }

  function bake(geo, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], inflate = 1) {
    const THREE = global.THREE;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      new THREE.Vector3(...scale).multiplyScalar(inflate)
    );
    return geo.clone().applyMatrix4(m);
  }

  const FONT_NUM = '"Exo 2", "Jua", "Arial Black", sans-serif';
  const FONT_KO = '"Jua", "Exo 2", "Arial Black", sans-serif';
  const NUMBER_TEXT = /^(Lv|\+)?[\d,]+$/;
  const NUMBER_GLYPHS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '+', 'Lv'];
  const JAW_HINGE = { y: 0.04, z: -0.52 };
  const CROWN_AT = { y: 0.68, z: -0.34 };
  const MODELS = global.WormGame.models;
  const MAX_PLATES = 48;

  function starPath(ctx, x, y, r, points, inner) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / points;
      const d = i % 2 ? r * inner : r;
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
  }

  function heartPath(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.75, y - r * 1.15, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.75, y - r * 1.15, x + r * 1.5, y - r * 0.2, x, y + r * 0.9);
    ctx.closePath();
  }

  function mergeColored(parts) {
    const THREE = global.THREE;
    const out = mergeGeos(parts.map(([g]) => g));
    const color = new Float32Array(out.attributes.position.count * 3);
    let at = 0;
    for (const [g, hex] of parts) {
      const c = new THREE.Color(hex).convertSRGBToLinear();
      for (let i = 0; i < g.attributes.position.count; i++, at += 3) {
        color[at] = c.r;
        color[at + 1] = c.g;
        color[at + 2] = c.b;
      }
    }
    out.setAttribute('color', new THREE.BufferAttribute(color, 3));
    return out;
  }

  function mergeGeos(list) {
    const THREE = global.THREE;
    const valid = list.filter((g) => g && g.attributes && g.attributes.position && g.attributes.position.count > 0);
    const out = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const total = valid.reduce((n, g) => n + g.attributes[name].count, 0);
      const arr = new Float32Array(total * size);
      let at = 0;
      for (const g of valid) {
        arr.set(g.attributes[name].array, at);
        at += g.attributes[name].array.length;
      }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    const index = [];
    let base = 0;
    for (const g of valid) {
      for (let i = 0; i < g.index.count; i++) index.push(g.index.array[i] + base);
      base += g.attributes.position.count;
    }
    out.setIndex(index);
    return out;
  }

  class InstBatch {
    constructor(parent, geo, mat, cap, opts = {}) {
      const THREE = global.THREE;
      this.cap = cap;
      this.n = 0;
      this.mesh = new THREE.InstancedMesh(geo, mat, cap);
      this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.mesh.frustumCulled = false;
      this.mesh.castShadow = Boolean(opts.castShadow);
      this.mesh.receiveShadow = Boolean(opts.receiveShadow);
      if (opts.colored) {
        this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
        this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      }
      parent.add(this.mesh);
      if (opts.outlineGeo) {
        this.outline = new THREE.InstancedMesh(opts.outlineGeo, opts.outlineMat, 1);
        this.outline.instanceMatrix = this.mesh.instanceMatrix;
        this.outline.frustumCulled = false;
        parent.add(this.outline);
      }
      this.end();
    }

    shape(pair) {
      if (this.mesh.geometry === pair.geo) return;
      this.mesh.geometry = pair.geo;
      if (this.outline) this.outline.geometry = pair.line;
    }

    begin() {
      this.n = 0;
    }

    put(x, y, z, yaw, sx, sy, sz, color) {
      if (this.n >= this.cap) return;
      const a = this.mesh.instanceMatrix.array;
      const o = this.n * 16;
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      a[o] = c * sx; a[o + 1] = 0; a[o + 2] = -s * sx; a[o + 3] = 0;
      a[o + 4] = 0; a[o + 5] = sy; a[o + 6] = 0; a[o + 7] = 0;
      a[o + 8] = s * sz; a[o + 9] = 0; a[o + 10] = c * sz; a[o + 11] = 0;
      a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
      if (color) {
        const ca = this.mesh.instanceColor.array;
        ca[this.n * 3] = color.r;
        ca[this.n * 3 + 1] = color.g;
        ca[this.n * 3 + 2] = color.b;
        this.colorDirty = true;
      }
      this.n++;
    }

    end() {
      this.mesh.count = this.n;
      this.mesh.visible = this.n > 0;
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.colorDirty) {
        this.mesh.instanceColor.needsUpdate = true;
        this.colorDirty = false;
      }
      if (this.outline) {
        this.outline.count = this.n;
        this.outline.visible = this.n > 0;
      }
    }
  }

  const BASE_FOV = 44;

  class GameRenderer3D {
    constructor(canvas, fxCanvas) {
      this.canvas = canvas;
      this.fxCanvas = fxCanvas;
      this.fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
      this.width = 960;
      this.height = 640;
      this.cameraMode = 'overhead'; // 'overhead' (exact video ~78deg) | 'angled' (~62deg)

      const THREE = global.THREE;
      if (!THREE) throw new Error('THREE not loaded');

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = window.matchMedia?.('(pointer: coarse)').matches ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
      if ('outputEncoding' in this.renderer && THREE.sRGBEncoding) {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(BASE_FOV, 1.5, 0.5, 650);
      this.raycaster = new THREE.Raycaster();
      this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

      this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xc8d0de, 0.64);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xfffdf5, 0.56);
      this.sunLight.position.set(14, 42, 18);
      this.sunLight.castShadow = true;
      const phone = window.matchMedia?.('(pointer: coarse)').matches;
      this.sunLight.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
      this.sunLight.shadow.camera.near = 4;
      this.sunLight.shadow.camera.far = 130;
      this.sunLight.shadow.camera.left = -58;
      this.sunLight.shadow.camera.right = 58;
      this.sunLight.shadow.camera.top = 58;
      this.sunLight.shadow.camera.bottom = -58;
      this.sunLight.shadow.bias = -0.0005;
      this.scene.add(this.sunLight);
      this.scene.add(this.sunLight.target);

      this.stageGroup = new THREE.Group();
      this.splatterGroup = new THREE.Group();
      this.dynamicGroup = new THREE.Group();
      this.scene.add(this.stageGroup);
      this.scene.add(this.splatterGroup);
      this.scene.add(this.dynamicGroup);

      this.geo = {
        sphere: new THREE.SphereGeometry(0.5, 16, 12),
        sphereLow: new THREE.SphereGeometry(0.5, 10, 8),
        box: new THREE.BoxGeometry(1, 1, 1),
        cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
        cone: new THREE.ConeGeometry(0.5, 1, 10),
        plane: new THREE.PlaneGeometry(1, 1),
        torus: new THREE.TorusGeometry(0.48, 0.11, 10, 22),
        ring: new THREE.RingGeometry(0.55, 0.95, 24),
        pellet: new THREE.SphereGeometry(0.5, 9, 7)
      };
      const flatRot = [-Math.PI / 2, 0, 0];
      this.geo.floor = bake(this.geo.plane, [0, 0, 0], flatRot);
      this.geo.lane = bake(this.geo.plane, [0, 0, 0.5], flatRot);
      this.geo.orbOutline = bake(this.geo.sphereLow, [0, 0, 0], [0, 0, 0], [1.13, 1.13, 1.13]);
      this.segGeos = new Map(); // 몸통 마디 모양. `모양_가시단계` → { geo, line }
      this.tailGeos = new Map(); // 뾰족한 꼬리 끝 모양. `모양` → { geo, line }
      this.headParts = MODELS.buildHeadParts();
      this.headLines = {
        up: MODELS.inflate(this.headParts.skull, 0.048),
        bossUp: MODELS.inflate(this.headParts.bossSkull, 0.052),
        low: MODELS.inflate(this.headParts.chin, 0.042),
        horns: this.headParts.horns.map((g) => (g.attributes.position.count ? MODELS.inflate(g, 0.036) : g)),
        bossHorns: MODELS.inflate(this.headParts.bossHorns, 0.042),
        crown: MODELS.inflate(mergeGeos([this.headParts.crown, this.headParts.crownBand]), 0.044),
        hatHorns: MODELS.inflate(mergeGeos([this.headParts.hatHorns, this.headParts.hatHornsBand]), 0.042),
        hatHalo: MODELS.inflate(mergeGeos([this.headParts.hatHalo, this.headParts.hatHaloStar]), 0.038),
        hatRoyal: MODELS.inflate(mergeGeos([this.headParts.royalCrown, this.headParts.royalVelvet, this.headParts.royalGems]), 0.045),
        hatWing: MODELS.inflate(this.headParts.wing, 0.038)
      };

      this.outlineMat = new THREE.MeshBasicMaterial({ color: 0x121018, side: THREE.BackSide });
      this.outlineInst = this.outlineMat.clone();
      this.shieldMat = new THREE.MeshBasicMaterial({ color: 0x4de2ff, transparent: true, opacity: 0.17, depthWrite: false });
      this.whiteColor = new THREE.Color(1, 1, 1);
      this.ballTint = new THREE.Color(1.15, 1.15, 1.15);
      this.toonGradient = this.createToonGradientMap();
      this.matCache = new Map();
      this.texCache = new Map();

      this.plainInstMat = this.snakeMat(0xffffff, { map: this.createSnakeSkinTexture('plain', ['#FFFFFF', '#FFFFFF'], '#FFFFFF'), mapKey: 'plain_body' });
      this.targetMat = new THREE.MeshBasicMaterial({ map: this.createTargetTexture(), transparent: true, depthWrite: false });

      this.builtStageId = null;
      this.projectileMeshes = new Map();
      this.meteorMeshes = new Map();
      this.rivalVisuals = new Map();
      this.visPool = new Map();
      this.bossVisual = null;
      this.playerVisual = null;
      this.playerSkinKey = null;

      this.splatterMeshes = [];
      this.stamps = new Map();
      this.headCache = new Map();
      if (document.fonts) document.fonts.addEventListener?.('loadingdone', () => {
        this.stamps.clear();
        this.numAtlases.clear();
        this.sheet = null;
        this.sheetQueue = null;
      });
      this.splatterTextures = [0, 1, 2].map((v) => this.createSplatterTexture(v));

      this.camFocus = new THREE.Vector3(0, 0, 0);
      this.camPosSmooth = new THREE.Vector3(0, 34, 9);
      this.camLookSmooth = new THREE.Vector3(0, 0, 0);
      this.camTarget = new THREE.Vector3();
      this.lookTarget = new THREE.Vector3();
      this.projVec = new THREE.Vector3();
      this.axisX = new THREE.Vector3(1, 0, 0);
      this.axisY = new THREE.Vector3(0, 1, 0);
      this.leanX = new THREE.Quaternion();
      this.leanY = new THREE.Quaternion();
      this.smoothZoom = 1.0;
      this.smoothSizeZoom = 0.74;
      this.fov = BASE_FOV;
      this.viewR = 34;
      this.arenaR = 800;
      this.speedLine = 0;
      this.lastRenderMs = 0;
      this.autoQuality = true;
      this.qualityStep = 0;
      this.shadowsOn = true;
      this.punch = 0;
      this.sentMaps = new WeakSet();
      this.warm = [];
      this.sheet = null;
      this.sheetQueue = null;
      this.numAtlases = new Map();
      this.slowAt = [];
      this.frameAvg = 0.016;
      this.slowFrames = 0;
    }

    createToonGradientMap() {
      const THREE = global.THREE;
      const data = new Uint8Array([172, 225, 255]);
      const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      tex.needsUpdate = true;
      return tex;
    }

    snakeMat(color, opts = {}) {
      const key = `sk_${color}_${opts.emissive ?? 0}_${opts.emissiveIntensity ?? 0}_${opts.mapKey ?? ''}_${opts.vertexColors ? 1 : 0}_${opts.shininess ?? 66}`;
      if (!this.matCache.has(key)) {
        const THREE = global.THREE;
        const c = new THREE.Color(color);
        if (c.convertSRGBToLinear) c.convertSRGBToLinear();
        const em = new THREE.Color(opts.emissive ?? 0x000000);
        if (em.convertSRGBToLinear) em.convertSRGBToLinear();
        const spec = new THREE.Color(opts.specular ?? 0x5c6070);
        if (spec.convertSRGBToLinear) spec.convertSRGBToLinear();
        const mat = new THREE.MeshPhongMaterial({
          color: c,
          emissive: em,
          emissiveIntensity: opts.emissiveIntensity ?? 0,
          specular: spec,
          shininess: opts.shininess ?? 66,
          map: opts.map || null,
          vertexColors: Boolean(opts.vertexColors)
        });
        this.matCache.set(key, mat);
      }
      return this.matCache.get(key);
    }

    toonMat(color, opts = {}) {
      const key = `t_${color}_${opts.emissive ?? 0}_${opts.emissiveIntensity ?? 0.3}_${opts.opacity ?? 1}_${opts.mapKey ?? ''}_${opts.side ?? 0}`;
      if (!this.matCache.has(key)) {
        const THREE = global.THREE;
        const c = new THREE.Color(color);
        if (c.convertSRGBToLinear) c.convertSRGBToLinear();
        const em = new THREE.Color(opts.emissive ?? 0x000000);
        if (em.convertSRGBToLinear) em.convertSRGBToLinear();
        const mat = new THREE.MeshToonMaterial({
          color: c,
          emissive: em,
          emissiveIntensity: opts.emissiveIntensity ?? 0.3,
          gradientMap: this.toonGradient,
          map: opts.map || null,
          transparent: Boolean(opts.transparent),
          opacity: opts.opacity ?? 1,
          side: opts.side ?? THREE.FrontSide,
          vertexColors: Boolean(opts.vertexColors)
        });
        this.matCache.set(key, mat);
      }
      return this.matCache.get(key);
    }

    createArenaFloorTexture(world) {
      const key = `arena_v3_${world.id}`;
      if (this.texCache.has(key)) return this.texCache.get(key);
      const THREE = global.THREE;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      const base = world.groundColor;
      const lite = MODELS.mixHex(base, '#FFFFFF', world.dark ? 0.09 : 0.27);
      const deep = MODELS.mixHex(base, world.floorInk || '#8A5A20', 0.1);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 512);
      const N = 6;
      const S = 512 / N;
      const kind = world.floor || 'diamond';
      for (let ix = -1; ix <= N; ix++) {
        for (let iy = -1; iy <= N; iy++) {
          const x = (ix + 0.5) * S;
          const y = (iy + 0.5) * S;
          ctx.save();
          ctx.translate(x, y);
          if (kind === 'diamond') {
            for (const [r, col] of [[0.5, lite], [0.2, base]]) {
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.moveTo(0, -S * r); ctx.lineTo(S * r, 0); ctx.lineTo(0, S * r); ctx.lineTo(-S * r, 0);
              ctx.closePath();
              ctx.fill();
            }
          } else if (kind === 'marks') {
            ctx.strokeStyle = (ix + iy) % 2 ? lite : deep;
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-9, -5); ctx.lineTo(-3, 5); ctx.moveTo(9, -5); ctx.lineTo(3, 5);
            ctx.stroke();
          } else if (kind === 'waves') {
            ctx.strokeStyle = (ix + iy * 2) % 3 ? lite : deep;
            ctx.globalAlpha = 0.65;
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-26, (ix % 2) * 14);
            ctx.quadraticCurveTo(-13, -10 + (ix % 2) * 14, 0, (ix % 2) * 14);
            ctx.quadraticCurveTo(13, 10 + (ix % 2) * 14, 26, (ix % 2) * 14);
            ctx.stroke();
          } else if (kind === 'check') {
            ctx.fillStyle = (ix + iy) % 2 ? lite : base;
            ctx.fillRect(-S / 2, -S / 2, S + 1, S + 1);
          } else {
            ctx.fillStyle = (ix + iy) % 2 ? lite : deep;
            ctx.beginPath();
            ctx.arc(0, 0, S * 0.13, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 8;
      this.texCache.set(key, tex);
      return tex;
    }

    createSnakeSkinTexture(pattern, colors, spikeColor = '#FFFFFF') {
      const key = `skin_${pattern}_${colors.join('_')}_${spikeColor}`;
      if (this.texCache.has(key)) return this.texCache.get(key);
      const [shape] = MODELS.bodyOf(pattern);
      const noScale = ['cane', 'beach', 'cow', 'sprinkle', 'dots', 'watermelon', 'franky', 'capybara', 'pinkpig', 'shiba', 'husky', 'cheesecat', 'bananacat', 'shark', 'duck', 'frog', 'panda'].includes(pattern);
      const scalePower = pattern === 'boss' || pattern === 'scales' || pattern === 'diamondback' || pattern === 'imperial' ? 1.25
        : (pattern === 'spiky' || pattern === 'crystal' || pattern === 'angel' || pattern === 'rainbow' || pattern === 'inferno' || pattern === 'galaxy' || pattern === 'jade' ? 0.95 : 0.72);
      const forcedBelly = pattern === 'boss' ? '#EFE0BE'
        : pattern === 'imperial' ? '#FFF6EE'
        : pattern === 'sprinkle' ? '#F6C28B'
        : pattern === 'cow' ? '#FAF3EC'
        : pattern === 'capybara' ? '#C9935B'
        : pattern === 'pinkpig' ? '#FFC6D8'
        : pattern === 'shiba' ? '#FFF6E6'
        : pattern === 'husky' ? '#FFFFFF'
        : pattern === 'cheesecat' ? '#FFF0D8'
        : pattern === 'bananacat' ? '#FFE848'
        : pattern === 'shark' ? '#F4F8FC'
        : pattern === 'duck' ? '#FFE854'
        : pattern === 'frog' ? '#D2F894'
        : pattern === 'panda' ? '#FFFFFF'
        : pattern === 'diamondback' ? (colors[0] === '#F4F6FA' ? '#E6EAEF' : '#2A0810')
        : null;
      const c = MODELS.paintSkin((ctx) => this.paintPattern(ctx, pattern, colors), colors, spikeColor, {
        scales: noScale ? false : scalePower,
        full: shape === 'bead' || shape === 'tube',
        gloss: pattern === 'boss' || pattern === 'armor' || pattern === 'aztec' || pattern === 'jade' || pattern === 'galaxy' ? 1.3 : (noScale ? 0.72 : 1.0),
        belly: forcedBelly
      });
      const tex = new global.THREE.CanvasTexture(c);
      tex.encoding = global.THREE.sRGBEncoding;
      tex.anisotropy = 4;
      this.texCache.set(key, tex);
      return tex;
    }

    paintPattern(ctx, pattern, colors) {
      const c0 = colors[0] || '#E6192E';
      const c1 = colors[1] || '#FFFFFF';
      const c2 = colors[2] || c1;
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, 128, 128);
      if (pattern === 'diamondback') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        for (let y = 0; y < 128; y += 32) {
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(64, y);
          ctx.lineTo(116, y + 16);
          ctx.lineTo(64, y + 32);
          ctx.lineTo(12, y + 16);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = c0;
          ctx.beginPath();
          ctx.moveTo(64, y + 6);
          ctx.lineTo(94, y + 16);
          ctx.lineTo(64, y + 26);
          ctx.lineTo(34, y + 16);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = c2;
          ctx.fillRect(0, y + 13, 16, 6);
          ctx.fillRect(112, y + 13, 16, 6);
        }
      } else if (pattern === 'boss') {
        const grd = ctx.createLinearGradient(0, 0, 128, 0);
        grd.addColorStop(0, MODELS.mixHex(c0, '#2E1C04', 0.48));
        grd.addColorStop(0.28, c0);
        grd.addColorStop(0.5, c1);
        grd.addColorStop(0.72, c0);
        grd.addColorStop(1, MODELS.mixHex(c0, '#2E1C04', 0.48));
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        for (let y = -16; y < 144; y += 26) {
          ctx.strokeStyle = 'rgba(42, 24, 4, 0.58)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(4, y + 22);
          ctx.lineTo(64, y + 4);
          ctx.lineTo(124, y + 22);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 246, 200, 0.42)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(14, y + 25);
          ctx.lineTo(64, y + 9);
          ctx.lineTo(114, y + 25);
          ctx.stroke();
        }
      } else if (pattern === 'diamond') {
        ctx.fillStyle = c1;
        for (let row = -1; row < 4; row++) {
          for (let col = -1; col < 4; col++) {
            const cx = col * 42 + (row % 2) * 21;
            const cy = row * 42;
            ctx.beginPath();
            ctx.moveTo(cx, cy - 16);
            ctx.lineTo(cx + 16, cy);
            ctx.lineTo(cx, cy + 16);
            ctx.lineTo(cx - 16, cy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = c0;
            ctx.beginPath();
            ctx.arc(cx, cy, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = c1;
          }
        }
      } else if (pattern === 'tiger') {
        ctx.fillStyle = c1;
        for (let y = -8; y < 128; y += 32) {
          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(64 + s * 66, y);
            ctx.quadraticCurveTo(64 + s * 34, y + 6, 64 + s * 8, y + 22);
            ctx.quadraticCurveTo(64 + s * 36, y + 22, 64 + s * 66, y + 17);
            ctx.closePath();
            ctx.fill();
          }
        }
      } else if (pattern === 'watermelon') {
        ctx.strokeStyle = c1;
        ctx.lineWidth = 11;
        ctx.lineJoin = 'round';
        for (let x = 0; x <= 128; x += 32) {
          ctx.beginPath();
          for (let y = -8; y <= 136; y += 16) ctx.lineTo(x + ((y / 16) % 2 ? 5 : -5), y);
          ctx.stroke();
        }
      } else if (pattern === 'heart' || pattern === 'star' || pattern === 'dots') {
        ctx.fillStyle = c1;
        for (const [x, y, r] of [[32, 32, 17], [96, 32, 17], [0, 96, 17], [64, 96, 17], [128, 96, 17]]) {
          if (pattern === 'heart') heartPath(ctx, x, y, r);
          else if (pattern === 'star') starPath(ctx, x, y, r + 3, 5, 0.46);
          else { ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); }
          ctx.fill();
        }
      } else if (pattern === 'spotted') {
        const grd = ctx.createLinearGradient(0, 0, 128, 0);
        grd.addColorStop(0, c2);
        grd.addColorStop(0.28, c0);
        grd.addColorStop(0.5, MODELS.mixHex(c0, c1, 0.25));
        grd.addColorStop(0.72, c0);
        grd.addColorStop(1, c2);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        for (let y = 0; y < 128; y += 32) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
          ctx.beginPath();
          ctx.moveTo(64, y + 4); ctx.lineTo(98, y + 18); ctx.lineTo(64, y + 30); ctx.lineTo(30, y + 18);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = `${c1}44`;
          ctx.beginPath();
          ctx.moveTo(64, y + 8); ctx.lineTo(84, y + 18); ctx.lineTo(64, y + 26); ctx.lineTo(44, y + 18);
          ctx.closePath();
          ctx.fill();
        }
      } else if (pattern === 'crystal') {
        const grd = ctx.createLinearGradient(0, 0, 128, 0);
        grd.addColorStop(0, c1);
        grd.addColorStop(0.5, c0);
        grd.addColorStop(1, c1);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        for (let row = -1; row < 6; row++) {
          for (let col = -1; col < 6; col++) {
            const cx = col * 28 + (row % 2) * 14;
            const cy = row * 26;
            ctx.fillStyle = (row + col) % 2 === 0 ? c0 : c1;
            ctx.beginPath();
            ctx.moveTo(cx, cy - 13); ctx.lineTo(cx + 14, cy); ctx.lineTo(cx, cy + 13); ctx.lineTo(cx - 14, cy);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(20, 28, 48, 0.28)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
      } else if (pattern === 'armor') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        for (let y = 8; y < 128; y += 44) {
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(0, y + 16); ctx.lineTo(64, y); ctx.lineTo(128, y + 16);
          ctx.lineTo(128, y + 28); ctx.lineTo(64, y + 12); ctx.lineTo(0, y + 28);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = c2;
          ctx.fillRect(42, y + 26, 44, 8);
        }
      } else if (pattern === 'ribs') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = c2;
        ctx.fillRect(52, 0, 24, 128);
        ctx.fillStyle = c1;
        for (let y = 8; y < 128; y += 22) {
          ctx.fillRect(8, y, 112, 9);
        }
      } else if (pattern === 'spiky') {
        const grd = ctx.createLinearGradient(0, 0, 128, 0);
        grd.addColorStop(0, c1);
        grd.addColorStop(0.24, c0);
        grd.addColorStop(0.5, MODELS.mixHex(c0, '#FFFFFF', 0.08));
        grd.addColorStop(0.76, c0);
        grd.addColorStop(1, c1);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
      } else if (pattern === 'rainbow' || pattern === 'plain') {
      } else if (pattern === 'cane') {
        ctx.fillStyle = c1;
        for (let i = -2; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64 + 32, 0); ctx.lineTo(i * 64 + 96, 128); ctx.lineTo(i * 64 + 64, 128);
          ctx.closePath();
          ctx.fill();
        }
      } else if (pattern === 'beach') {
        colors.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.fillRect((i * 128) / colors.length, 0, 128 / colors.length + 1, 128);
        });
      } else if (pattern === 'python') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        for (let y = 0; y < 128; y += 32) {
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(14, y + 6); ctx.lineTo(64, y + 2); ctx.lineTo(114, y + 6);
          ctx.lineTo(100, y + 26); ctx.lineTo(64, y + 22); ctx.lineTo(28, y + 26);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = c0;
          ctx.beginPath();
          ctx.ellipse(64, y + 14, 24, 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (pattern === 'cow') {
        ctx.fillStyle = c1;
        for (const [x, y, w, h, a] of [[26, 30, 24, 15, 0.4], [88, 22, 18, 13, -0.5], [58, 74, 22, 17, 0.9], [112, 84, 17, 21, 0.2], [18, 104, 19, 14, -0.7], [78, 118, 15, 10, 0.3]]) {
          ctx.beginPath();
          ctx.ellipse(x, y, w, h, a, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (pattern === 'sprinkle') {
        for (let i = 0; i < 16; i++) {
          ctx.save();
          ctx.translate((i * 37 + 12) % 128, (i * 53 + 14) % 128);
          ctx.rotate(i * 1.3);
          ctx.fillStyle = ['#35D6E8', '#FFB020', '#8A35E8', '#FF2FA8'][i % 4];
          ctx.fillRect(-9, -4, 18, 8);
          ctx.restore();
        }
      } else if (pattern === 'aztec') {
        const grd = ctx.createLinearGradient(0, 0, 128, 0);
        grd.addColorStop(0, c2);
        grd.addColorStop(0.18, c0);
        grd.addColorStop(0.5, '#FFE052');
        grd.addColorStop(0.82, c0);
        grd.addColorStop(1, c2);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        for (let y = 0; y < 128; y += 32) {
          ctx.fillStyle = '#9E6208';
          ctx.fillRect(14, y + 2, 100, 4);
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(64, y + 6); ctx.lineTo(84, y + 18); ctx.lineTo(64, y + 30); ctx.lineTo(44, y + 18);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else if (pattern === 'jade') {
        const grd = ctx.createLinearGradient(0, 0, 128, 128);
        grd.addColorStop(0, c1);
        grd.addColorStop(0.45, c0);
        grd.addColorStop(0.8, c2);
        grd.addColorStop(1, c0);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        for (let y = 0; y < 128; y += 32) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.beginPath();
          ctx.moveTo(64, y + 2); ctx.lineTo(104, y + 16); ctx.lineTo(64, y + 30); ctx.lineTo(24, y + 16);
          ctx.closePath();
          ctx.fill();
        }
      } else if (pattern === 'sunset') {
        const grd = ctx.createLinearGradient(0, 0, 128, 0);
        grd.addColorStop(0, c2);
        grd.addColorStop(0.3, c0);
        grd.addColorStop(0.5, c1);
        grd.addColorStop(0.7, c0);
        grd.addColorStop(1, c2);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        for (let y = 6; y < 128; y += 32) {
          ctx.fillStyle = c1;
          ctx.fillRect(0, y, 128, 8);
          ctx.fillStyle = c2;
          ctx.fillRect(0, y + 10, 128, 6);
        }
      } else if (pattern === 'galaxy') {
        const grd = ctx.createLinearGradient(0, 0, 128, 128);
        grd.addColorStop(0, c0);
        grd.addColorStop(0.45, c1);
        grd.addColorStop(0.78, c2);
        grd.addColorStop(1, c0);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        for (const [x, y, r] of [[28, 22, 3], [88, 38, 4], [54, 72, 3], [102, 96, 4], [30, 108, 3]]) {
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
      } else if (pattern === 'inferno') {
        const grd = ctx.createLinearGradient(0, 0, 128, 0);
        grd.addColorStop(0, c0);
        grd.addColorStop(0.28, c2);
        grd.addColorStop(0.5, c1);
        grd.addColorStop(0.72, c2);
        grd.addColorStop(1, c0);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        for (let y = -12; y < 140; y += 28) {
          ctx.fillStyle = c0;
          ctx.beginPath();
          ctx.moveTo(0, y + 26); ctx.lineTo(36, y + 8); ctx.lineTo(64, y + 22); ctx.lineTo(92, y + 8); ctx.lineTo(128, y + 26);
          ctx.lineTo(128, y + 32); ctx.lineTo(0, y + 32);
          ctx.closePath();
          ctx.fill();
        }
      } else if (pattern === 'imperial') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = c1;
        ctx.fillRect(0, 0, 22, 128);
        ctx.fillRect(106, 0, 22, 128);
        for (let y = 16; y < 128; y += 36) {
          ctx.strokeStyle = c2;
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(64, y, 14, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = c2;
          ctx.beginPath(); ctx.arc(64, y, 5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (pattern === 'capybara') {
        const grd = ctx.createLinearGradient(0, 0, 128, 0);
        grd.addColorStop(0, c1);
        grd.addColorStop(0.5, c0);
        grd.addColorStop(1, c1);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        ctx.strokeStyle = 'rgba(72, 38, 14, 0.16)';
        ctx.lineWidth = 3;
        for (let y = 12; y < 128; y += 22) {
          for (let x = 10; x < 120; x += 26) {
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8, y + 7); ctx.stroke();
          }
        }
      } else if (pattern === 'pinkpig' || pattern === 'duck' || pattern === 'frog') {
        const grd = ctx.createLinearGradient(0, 0, 128, 0);
        grd.addColorStop(0, c1);
        grd.addColorStop(0.3, c0);
        grd.addColorStop(0.7, c0);
        grd.addColorStop(1, c1);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
      } else if (pattern === 'shiba' || pattern === 'husky' || pattern === 'shark') {
        const grd = ctx.createLinearGradient(0, 0, 128, 0);
        grd.addColorStop(0, c1);
        grd.addColorStop(0.2, c0);
        grd.addColorStop(0.5, MODELS.mixHex(c0, '#FFFFFF', 0.1));
        grd.addColorStop(0.8, c0);
        grd.addColorStop(1, c1);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
      } else if (pattern === 'cheesecat') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = c1;
        for (let y = 8; y < 128; y += 32) {
          ctx.beginPath();
          ctx.moveTo(14, y + 6); ctx.quadraticCurveTo(64, y - 4, 114, y + 6);
          ctx.lineTo(114, y + 18); ctx.quadraticCurveTo(64, y + 8, 14, y + 18);
          ctx.closePath();
          ctx.fill();
        }
      } else if (pattern === 'bananacat') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = 'rgba(210, 150, 10, 0.22)';
        ctx.fillRect(0, 0, 14, 128);
        ctx.fillRect(114, 0, 14, 128);
        ctx.fillStyle = 'rgba(255, 255, 220, 0.35)';
        ctx.fillRect(54, 0, 20, 128);
      } else if (pattern === 'panda') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = c1;
        ctx.fillRect(0, 22, 128, 34);
        ctx.fillRect(0, 88, 128, 28);
      } else if (pattern === 'franky') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = c1;
        ctx.beginPath(); ctx.ellipse(64, 64, 24, 34, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = c2;
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(128, 16); ctx.moveTo(0, 112); ctx.lineTo(128, 112); ctx.stroke();
      } else if (pattern === 'angel') {
        const grd = ctx.createLinearGradient(0, 0, 128, 128);
        grd.addColorStop(0, c0);
        grd.addColorStop(0.5, c1);
        grd.addColorStop(1, c2);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 64); ctx.lineTo(64, 22); ctx.lineTo(128, 64);
        ctx.stroke();
      } else {
        ctx.fillStyle = c1;
        for (let y = 0; y < 128; y += 32) {
          ctx.beginPath();
          ctx.moveTo(14, y + 28);
          ctx.lineTo(64, y + 4);
          ctx.lineTo(114, y + 28);
          ctx.lineTo(64, y + 19);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    createOrbTexture(kind) {
      if (this.texCache.has(kind)) return this.texCache.get(kind);
      const THREE = global.THREE;
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');

      if (kind === 'dragonOrb') {
        ctx.fillStyle = '#F03828';
        ctx.fillRect(0, 0, 128, 128);
        ctx.strokeStyle = '#6E0D08';
        ctx.lineWidth = 4;
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 22, 0);
          ctx.lineTo(i * 22 + 12, 46);
          ctx.lineTo(i * 22 - 8, 92);
          ctx.lineTo(i * 22 + 10, 128);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255, 225, 145, 0.38)';
        ctx.beginPath();
        ctx.arc(42, 40, 22, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const stripe =
          kind === 'swirlRed' ? '#E8264A' :
          kind === 'swirlBlue' ? '#2F7DF6' :
          kind === 'swirlGreen' ? '#2ECC71' :
          kind === 'swirlPurple' ? '#9B51E0' : '#FFAE00';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = stripe;
        for (let i = -2; i < 8; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 26, 0);
          ctx.lineTo(i * 26 + 14, 0);
          ctx.lineTo(i * 26 + 52, 128);
          ctx.lineTo(i * 26 + 38, 128);
          ctx.closePath();
          ctx.fill();
        }
      }

      const tex = new THREE.CanvasTexture(c);
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      this.texCache.set(kind, tex);
      return tex;
    }

    createBallTexture(kind) {
      return this.canvasTexture(`ball_${kind}`, 128, (ctx) => {
        const [body, seam, glow] = kind === 'orange' ? ['#FF8A1F', '#7A2E08', '#FFB25C'] : ['#A6E01B', '#F6FFE0', '#C8F54A'];
        ctx.fillStyle = body;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 128, 44);
        ctx.strokeStyle = seam;
        ctx.lineWidth = 7;
        for (const dx of [-128, 0, 128]) {
          ctx.beginPath();
          for (let x = 0; x <= 128; x += 4) ctx.lineTo(x + dx, 60 + Math.sin((x / 64) * Math.PI) * 34);
          ctx.stroke();
        }
      });
    }

    createSplatterTexture(variant) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      let seed = 91 + variant * 577;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#FFFFFF';
      ctx.translate(128, 128);
      const pts = [];
      const arms = 11 + variant * 2;
      for (let i = 0; i < arms; i++) {
        const a = (i / arms) * Math.PI * 2 + (rnd() - 0.5) * 0.28;
        const reach = 60 + rnd() * 50;
        const wide = 0.07 + rnd() * 0.07;
        const root = 44 + rnd() * 10;
        pts.push([a - wide * 2.4, root], [a - wide * 0.8, reach * 0.86], [a, reach], [a + wide * 0.8, reach * 0.86], [a + wide * 2.4, root]);
        if (rnd() > 0.35) {
          const d = reach + 7 + rnd() * 9;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, 4 + rnd() * 6, 3 + rnd() * 4, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const at = ([a, d]) => [Math.cos(a) * d, Math.sin(a) * d];
      const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const P = pts.map(at);
      ctx.beginPath();
      ctx.moveTo(...mid(P[P.length - 1], P[0]));
      P.forEach((p, i) => ctx.quadraticCurveTo(...p, ...mid(p, P[(i + 1) % P.length])));
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 12; i++) {
        const a = rnd() * Math.PI * 2;
        const d = 84 + rnd() * 38;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 2 + rnd() * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return new global.THREE.CanvasTexture(c);
    }

    createLilyPadTexture() {
      const key = 'lily_pad_smooth';
      if (this.texCache.has(key)) return this.texCache.get(key);
      const THREE = global.THREE;
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);

      ctx.save();
      ctx.fillStyle = 'rgba(14, 96, 86, 0.28)';
      ctx.beginPath();
      ctx.moveTo(132, 134);
      ctx.arc(132, 134, 108, 0.16, Math.PI * 2 - 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const g = ctx.createRadialGradient(110, 108, 12, 128, 128, 110);
      g.addColorStop(0, '#7CE052');
      g.addColorStop(0.62, '#4EB33A');
      g.addColorStop(1, '#318527');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.arc(128, 128, 106, 0.16, Math.PI * 2 - 0.16);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(182, 245, 132, 0.34)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 10; i++) {
        const a = 0.42 + (i / 9) * (Math.PI * 2 - 0.84);
        ctx.beginPath();
        ctx.moveTo(128, 128);
        ctx.lineTo(128 + Math.cos(a) * 94, 128 + Math.sin(a) * 94);
        ctx.stroke();
      }

      ctx.strokeStyle = '#256B1E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.arc(128, 128, 105, 0.16, Math.PI * 2 - 0.16);
      ctx.closePath();
      ctx.stroke();

      const tex = new THREE.CanvasTexture(c);
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      this.texCache.set(key, tex);
      return tex;
    }

    createBoostPadTexture() {
      const key = 'boost_pad_chevrons';
      if (this.texCache.has(key)) return this.texCache.get(key);
      const THREE = global.THREE;
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 128, 128);

      for (let i = 0; i < 3; i++) {
        const y = 26 + i * 32;
        ctx.beginPath();
        ctx.moveTo(22, y + 20);
        ctx.lineTo(64, y - 6);
        ctx.lineTo(106, y + 20);
        ctx.lineTo(106, y + 34);
        ctx.lineTo(64, y + 8);
        ctx.lineTo(22, y + 34);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? '#C8FF4D' : '#40E84B';
        ctx.fill();
        ctx.strokeStyle = '#104A14';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(c);
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      this.texCache.set(key, tex);
      return tex;
    }

    createPickupBadgeTexture(kind) {
      const key = `pickup_${kind}`;
      if (this.texCache.has(key)) return this.texCache.get(key);
      const THREE = global.THREE;
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 128, 128);

      if (kind === 'shield') {
        ctx.beginPath();
        ctx.arc(64, 64, 56, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(116, 224, 255, 0.35)';
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(64, 18);
        ctx.lineTo(104, 34);
        ctx.lineTo(98, 76);
        ctx.quadraticCurveTo(64, 114, 64, 114);
        ctx.quadraticCurveTo(64, 114, 30, 76);
        ctx.lineTo(24, 34);
        ctx.closePath();
        ctx.fillStyle = '#33B5FF';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 7;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(64, 62, 14, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(64, 64, 56, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
        ctx.fill();

        ctx.strokeStyle = '#E8264A';
        ctx.lineWidth = 22;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.arc(64, 66, 28, Math.PI, 0, false);
        ctx.lineTo(92, 96);
        ctx.moveTo(36, 66);
        ctx.lineTo(36, 96);
        ctx.stroke();

        ctx.fillStyle = '#E8EEF5';
        ctx.fillRect(25, 86, 22, 16);
        ctx.fillRect(81, 86, 22, 16);
      }

      const tex = new THREE.CanvasTexture(c);
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      this.texCache.set(key, tex);
      return tex;
    }

    createAuraTexture() {
      const key = 'vacuum_aura';
      if (this.texCache.has(key)) return this.texCache.get(key);
      const THREE = global.THREE;
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 120);
      g.addColorStop(0, 'rgba(255, 255, 230, 0.95)');
      g.addColorStop(0.4, 'rgba(255, 246, 120, 0.7)');
      g.addColorStop(1, 'rgba(255, 240, 90, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = 'rgba(255, 244, 120, 0.7)';
      for (let i = 0; i < 9; i++) {
        ctx.save();
        ctx.translate(128, 128);
        ctx.rotate((i / 9) * Math.PI * 2 + (i % 2) * 0.2);
        ctx.beginPath();
        ctx.moveTo(40, -5);
        ctx.lineTo(126 - (i % 3) * 14, 0);
        ctx.lineTo(40, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(c);
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      this.texCache.set(key, tex);
      return tex;
    }

    worldToScreen(wx, wz, wy = 0.8) {
      const v = this.projVec.set(wx, wy, wz).project(this.camera);
      return {
        x: (v.x * 0.5 + 0.5) * this.width,
        y: (-v.y * 0.5 + 0.5) * this.height
      };
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(new global.THREE.Vector2(ndcX, ndcY), this.camera);
      const hit = new global.THREE.Vector3();
      if (!this.raycaster.ray.intersectPlane(this.groundPlane, hit)) return null;
      return {
        wx: hit.x,
        wz: hit.z,
        localX: clientX - rect.left,
        localY: clientY - rect.top
      };
    }

    toggleCameraMode() {
      this.cameraMode = this.cameraMode === 'overhead' ? 'angled' : 'overhead';
      return this.cameraMode;
    }

    resizeForStage(stage, maxWidth, maxHeight) {
      this.width = Math.max(300, Math.floor(maxWidth));
      this.height = Math.max(240, Math.floor(maxHeight));
      this.renderer.setSize(this.width, this.height, false);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;

      if (this.fxCanvas && this.fxCtx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.fxCanvas.width = Math.round(this.width * dpr);
        this.fxCanvas.height = Math.round(this.height * dpr);
        this.fxCanvas.style.width = `${this.width}px`;
        this.fxCanvas.style.height = `${this.height}px`;
        this.fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!this.glowCanvas) {
          this.glowCanvas = document.createElement('canvas');
          this.glowCanvas.id = 'fx-glow';
          this.fxCanvas.parentNode.insertBefore(this.glowCanvas, this.fxCanvas);
          this.glowCtx = this.glowCanvas.getContext('2d');
        }
        this.glowCanvas.width = Math.ceil(this.width / 8);
        this.glowCanvas.height = Math.ceil(this.height / 8);
        this.glowCanvas.style.width = `${this.width}px`;
        this.glowCanvas.style.height = `${this.height}px`;
        this.glowCtx.setTransform(this.glowCanvas.width / this.width, 0, 0, this.glowCanvas.height / this.height, 0, 0);
        this.glowUsed = false;
      }

      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();

      if (this.builtStageId !== stage.id) {
        this.buildStageScene(stage);
      }
    }

    clearGroup(group) {
      while (group.children.length > 0) group.remove(group.children[0]);
    }

    canvasTexture(key, size, draw) {
      if (this.texCache.has(key)) return this.texCache.get(key);
      const THREE = global.THREE;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      draw(c.getContext('2d'), size);
      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      this.texCache.set(key, tex);
      return tex;
    }

    createDecorTexture(type) {
      if (type === 'lily') return this.createLilyPadTexture();
      return this.canvasTexture(`decor_${type}`, 128, (ctx) => {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const blob = (x, y, rx, ry, color, rot = 0) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
          ctx.fill();
        };
        if (type === 'dune') {
          for (let i = 0; i < 5; i++) {
            const y = 34 + i * 15;
            const w = 44 - Math.abs(i - 2) * 9;
            blob(64 + (i % 2) * 8, y, w, 3.4, i % 2 ? 'rgba(255, 246, 214, 0.34)' : 'rgba(158, 112, 44, 0.2)', 0.06);
          }
        } else if (type === 'grass') {
          for (let i = 0; i < 9; i++) {
            const x = 26 + ((i * 37) % 78);
            const y = 44 + ((i * 53) % 62);
            ctx.strokeStyle = i % 2 ? 'rgba(42, 124, 28, 0.6)' : 'rgba(196, 246, 128, 0.72)';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x - 3, y - 12, x - 9 + (i % 3) * 8, y - 22);
            ctx.stroke();
          }
          for (let p = 0; p < 5; p++) blob(88 + Math.cos(p * 1.257) * 9, 38 + Math.sin(p * 1.257) * 9, 7, 7, '#FFFFFF');
          blob(88, 38, 6, 6, '#FFD43B');
        } else if (type === 'ripple') {
          for (const [r, a] of [[52, 0.28], [36, 0.42], [20, 0.6]]) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${a})`;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.ellipse(64, 64, r, r * 0.72, 0.3, 0.4, 5.4);
            ctx.stroke();
          }
        } else if (type === 'lava') {
          const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
          g.addColorStop(0, 'rgba(255, 214, 92, 0.62)');
          g.addColorStop(0.45, 'rgba(255, 138, 40, 0.36)');
          g.addColorStop(1, 'rgba(255, 110, 30, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, 128, 128);
          for (let i = 0; i < 7; i++) blob(64 + Math.cos(i * 2.4) * (12 + i * 5), 64 + Math.sin(i * 2.4) * (12 + i * 5), 4.2 - i * 0.3, 4.2 - i * 0.3, 'rgba(255, 240, 170, 0.75)');
        } else if (type === 'sakura') {
          for (let i = 0; i < 6; i++) blob(24 + ((i * 47) % 84), 26 + ((i * 61) % 80), 13, 7, i % 2 ? '#FFF0F6' : '#FF9CC4', i * 1.1);
        } else if (type === 'crystal') {
          for (const [x, y, s] of [[48, 70, 34], [88, 46, 22]]) {
            ctx.fillStyle = 'rgba(240, 230, 255, 0.42)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.62, y - s * 0.2); ctx.lineTo(x + s * 0.36, y + s); ctx.lineTo(x - s * 0.36, y + s); ctx.lineTo(x - s * 0.62, y - s * 0.2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
            ctx.stroke();
          }
        } else if (type === 'candy') {
          blob(64, 64, 52, 52, '#FFFFFF');
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = i % 2 ? '#FF85B3' : '#FFD9E8';
            ctx.beginPath();
            ctx.moveTo(64, 64);
            ctx.arc(64, 64, 46, i * 1.047, (i + 1) * 1.047);
            ctx.closePath();
            ctx.fill();
          }
        } else if (type === 'sunflower') {
          for (let i = 0; i < 14; i++) blob(64 + Math.cos(i * 0.449) * 36, 64 + Math.sin(i * 0.449) * 36, 17, 8, i % 2 ? '#FFC107' : '#FFDD4A', i * 0.449);
          blob(64, 64, 25, 25, '#7A4A1C');
          for (let i = 0; i < 16; i++) blob(64 + Math.cos(i * 2.4) * (3 + i * 1.2), 64 + Math.sin(i * 2.4) * (3 + i * 1.2), 2.2, 2.2, '#A9713A');
        } else if (type === 'bubble') {
          for (const [x, y, r] of [[44, 74, 30], [88, 48, 20], [82, 96, 13], [34, 28, 10]]) {
            blob(x, y, r, r, 'rgba(255, 255, 255, 0.16)');
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.lineWidth = 3.5;
            ctx.stroke();
            blob(x - r * 0.36, y - r * 0.4, r * 0.24, r * 0.16, 'rgba(255, 255, 255, 0.85)', -0.7);
          }
        } else if (type === 'mushroom') {
          for (const [x, y, r, c] of [[50, 72, 34, '#E8443C'], [94, 42, 20, '#F59F3A'], [96, 98, 14, '#B06AD8']]) {
            blob(x, y + r * 0.16, r, r, 'rgba(60, 40, 20, 0.2)');
            blob(x, y, r, r, c);
            for (const [dx, dy, s] of [[0, 0, 0.24], [-0.52, -0.3, 0.17], [0.5, -0.36, 0.18], [-0.32, 0.52, 0.17], [0.46, 0.44, 0.15]]) blob(x + dx * r, y + dy * r, s * r, s * r, '#FFFFFF');
          }
        } else if (type === 'maple') {
          for (const [x, y, s, c, rot] of [[46, 50, 32, '#E8501E', 0.3], [90, 88, 25, '#D42F1C', 2.1], [96, 34, 17, '#FFC93C', 4]]) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rot);
            ctx.fillStyle = c;
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
              const a = -Math.PI / 2 + i * 0.628;
              const r = i === 5 ? s * 0.3 : (i % 2 ? s * 0.42 : s);
              ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(110, 36, 8, 0.55)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(0, -s * 0.6);
            ctx.lineTo(0, s);
            ctx.stroke();
            ctx.restore();
          }
        } else if (type === 'star') {
          for (const [x, y, s, a] of [[44, 48, 22, 0.8], [92, 84, 14, 0.62], [36, 98, 8, 0.7], [98, 32, 7, 0.75], [68, 112, 5, 0.6]]) {
            const g = ctx.createRadialGradient(x, y, 1, x, y, s * 1.5);
            g.addColorStop(0, `rgba(255, 246, 190, ${a * 0.55})`);
            g.addColorStop(1, 'rgba(255, 246, 190, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(x - s * 1.5, y - s * 1.5, s * 3, s * 3);
            ctx.fillStyle = `rgba(255, 250, 214, ${a})`;
            starPath(ctx, x, y, s, 4, 0.26);
            ctx.fill();
          }
        } else if (type === 'doodle') {
          ctx.lineWidth = 6;
          ctx.strokeStyle = 'rgba(255, 107, 107, 0.7)';
          heartPath(ctx, 38, 42, 21);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(51, 154, 240, 0.66)';
          ctx.beginPath();
          for (let a = 0; a < 15; a += 0.3) ctx.lineTo(90 + Math.cos(a) * a * 1.5, 92 + Math.sin(a) * a * 1.5);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(250, 176, 5, 0.8)';
          ctx.beginPath();
          ctx.arc(94, 32, 11, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < 8; i++) {
            const a = i * 0.785;
            ctx.beginPath();
            ctx.moveTo(94 + Math.cos(a) * 17, 32 + Math.sin(a) * 17);
            ctx.lineTo(94 + Math.cos(a) * 24, 32 + Math.sin(a) * 24);
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(55, 178, 77, 0.66)';
          starPath(ctx, 34, 98, 19, 5, 0.46);
          ctx.stroke();
        } else if (type === 'footprint') {
          const c = 'rgba(24, 82, 32, 0.42)';
          blob(64, 82, 21, 25, c);
          for (const rot of [-0.62, 0, 0.62]) {
            ctx.save();
            ctx.translate(64, 88);
            ctx.rotate(rot);
            ctx.beginPath();
            ctx.moveTo(-13, -20);
            ctx.quadraticCurveTo(-13, -52, 0, -78);
            ctx.quadraticCurveTo(13, -52, 13, -20);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        } else if (type === 'lemon') {
          for (const [x, y, r] of [[52, 66, 38], [102, 34, 18]]) {
            blob(x, y, r, r, '#F5B800');
            blob(x, y, r * 0.88, r * 0.88, '#FFFBE0');
            ctx.fillStyle = '#FFD21F';
            for (let i = 0; i < 8; i++) {
              const a = i * 0.785;
              ctx.beginPath();
              ctx.moveTo(x + Math.cos(a + 0.39) * r * 0.1, y + Math.sin(a + 0.39) * r * 0.1);
              ctx.arc(x, y, r * 0.78, a + 0.07, a + 0.715);
              ctx.closePath();
              ctx.fill();
            }
          }
        } else if (type === 'neon') {
          const glow = (color, path) => {
            for (const [w, a] of [[13, 0.14], [7, 0.3], [3, 0.95]]) {
              ctx.globalAlpha = a;
              ctx.strokeStyle = color;
              ctx.lineWidth = w;
              path();
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          };
          glow('#4DE2FF', () => { ctx.beginPath(); ctx.arc(42, 46, 23, 0, Math.PI * 2); });
          glow('#FF4FD8', () => heartPath(ctx, 92, 84, 21));
          glow('#8CFF66', () => starPath(ctx, 38, 100, 15, 5, 0.46));
          glow('#FFE03D', () => { ctx.beginPath(); ctx.arc(96, 32, 9, 0, Math.PI * 2); });
        } else if (type === 'planet') {
          for (let i = 0; i < 9; i++) blob(12 + ((i * 47) % 106), 10 + ((i * 71) % 108), 2, 2, 'rgba(255, 255, 255, 0.8)');
          blob(60, 64, 28, 28, '#FFB45C');
          blob(56, 55, 22, 5, 'rgba(255, 240, 200, 0.6)', -0.2);
          blob(63, 74, 21, 4, 'rgba(206, 92, 48, 0.45)', -0.2);
          ctx.strokeStyle = '#FFE9A8';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.ellipse(60, 64, 48, 13, -0.32, -0.45, Math.PI + 0.45);
          ctx.stroke();
          blob(108, 28, 10, 10, '#7CE0FF');
        } else {
          const col = type === 'snow' ? 'rgba(240, 251, 255, 0.8)' : 'rgba(255, 255, 255, 0.72)';
          blob(52, 70, 40, 27, col);
          blob(84, 60, 30, 24, col);
          blob(60, 50, 26, 21, col);
        }
      });
    }

    createZoneTexture(type) {
      const color = global.WormGame.ZONE_TYPES[type].color;
      return this.canvasTexture(`zone_${type}`, 512, (ctx) => {
        const g = ctx.createRadialGradient(256, 256, 40, 256, 256, 250);
        g.addColorStop(0, `${color}22`);
        g.addColorStop(0.82, `${color}5E`);
        g.addColorStop(1, `${color}00`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 512, 512);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 9;
        ctx.setLineDash([34, 22]);
        ctx.beginPath();
        ctx.arc(256, 256, 226, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(256, 256, 212, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    createTargetTexture() {
      return this.canvasTexture('meteor_target', 256, (ctx) => {
        ctx.fillStyle = 'rgba(255, 40, 40, 0.34)';
        ctx.beginPath();
        ctx.arc(128, 128, 118, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FF1E2D';
        ctx.lineWidth = 13;
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(128, 128, 66, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    createLaneTexture() {
      return this.canvasTexture('lunge_lane', 128, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, 128);
        g.addColorStop(0, 'rgba(255, 30, 45, 0.1)');
        g.addColorStop(1, 'rgba(255, 30, 45, 0.85)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(34, 128); ctx.lineTo(94, 128); ctx.lineTo(118, 6); ctx.lineTo(10, 6);
        ctx.closePath();
        ctx.fill();
      });
    }

    buildStageScene(stage) {
      const THREE = global.THREE;
      this.builtStageId = stage.id;
      const world = stage.world;
      const R = stage.radius;

      for (const g of [this.stageGroup, this.splatterGroup, this.dynamicGroup]) this.clearGroup(g);
      this.projectileMeshes.clear();
      this.meteorMeshes.clear();
      this.rivalVisuals.clear();
      this.visPool.clear();
      this.splatterMeshes = [];
      this.bossVisual = null;
      this.playerVisual = null;
      this.playerSkinKey = null;
      this.camFocus.set(0, 0, 0);
      this.smoothZoom = 1.0;
      this.smoothSizeZoom = 0.74;

      const tex = this.createArenaFloorTexture(world);
      const rep = Math.round(R * 0.14);
      tex.repeat.set(rep, rep);
      const flat = { transparent: true, depthWrite: false };
      const ground = new THREE.Mesh(new THREE.CircleGeometry(R + 3, 256), new THREE.MeshLambertMaterial({ map: tex }));
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      this.stageGroup.add(ground);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.9, 1.3, 8, 360), this.toonMat(world.borderColor));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.65;
      this.stageGroup.add(rim);

      this.decorType = world.decorType;
      this.decorSeed = stage.id * 7919;
      this.decorKey = '';
      this.decorBatch = new InstBatch(this.stageGroup, this.geo.floor, new THREE.MeshBasicMaterial({ map: this.createDecorTexture(world.decorType), opacity: 0.38, ...flat }), 420);

      this.zoneMeshes = [0, 1, 2, 3].map(() => {
        const m = new THREE.Mesh(this.geo.floor, new THREE.MeshBasicMaterial({ ...flat }));
        m.position.y = 0.026;
        m.visible = false;
        this.stageGroup.add(m);
        return m;
      });

      this.padBatch = new InstBatch(this.stageGroup, this.geo.floor, new THREE.MeshBasicMaterial({ map: this.createBoostPadTexture(), ...flat }), Math.max(1, stage.boostPads.length));
      this.padBatch.begin();
      for (const bp of stage.boostPads) this.padBatch.put(bp.x, 0.04, bp.z, -bp.angle - Math.PI / 2, 4.4, 1, 4.4);
      this.padBatch.end();

      for (let i = 0; i < 42; i++) {
        const m = new THREE.Mesh(this.geo.floor, new THREE.MeshBasicMaterial({ alphaMap: this.splatterTextures[i % 3], opacity: 0, ...flat }));
        m.position.y = 0.05 + (i % 5) * 0.003;
        m.visible = false;
        this.splatterGroup.add(m);
        this.splatterMeshes.push(m);
      }

      this.laneMeshes = [0, 1, 2].map(() => {
        const m = new THREE.Mesh(this.geo.lane, new THREE.MeshBasicMaterial({ map: this.createLaneTexture(), ...flat }));
        m.position.y = 0.08;
        m.visible = false;
        this.stageGroup.add(m);
        return m;
      });

      const orbOpts = { outlineGeo: this.geo.orbOutline, outlineMat: this.outlineInst, castShadow: true };
      this.foodBatches = {
        pellet: new InstBatch(this.dynamicGroup, this.geo.pellet, this.toonMat(0xffffff, { map: this.createBallTexture(world.ball || 'lime'), mapKey: `ball_${world.ball || 'lime'}` }), 560, { colored: true, outlineGeo: this.geo.orbOutline, outlineMat: this.outlineInst })
      };
      for (const kind of SWIRLS) {
        this.foodBatches[kind] = new InstBatch(this.dynamicGroup, this.geo.sphereLow, this.toonMat(0xffffff, { map: this.createOrbTexture(kind), mapKey: kind }), 260, orbOpts);
      }
      this.pickupBatches = {};
      for (const kind of ['shield', 'magnet']) {
        this.pickupBatches[kind] = new InstBatch(this.dynamicGroup, this.geo.floor, new THREE.MeshBasicMaterial({ map: this.createPickupBadgeTexture(kind), ...flat }), 16);
      }
      this.debrisBatch = new InstBatch(this.dynamicGroup, this.geo.box, this.toonMat(0xffffff, { mapKey: 'debris' }), 240, { colored: true, castShadow: true });
    }

    updateDecor(fx, fz, R) {
      const CELL = 11;
      const cx = Math.floor(fx / CELL);
      const cz = Math.floor(fz / CELL);
      const span = Math.ceil(R / CELL);
      const key = `${cx}_${cz}_${span}`;
      if (key === this.decorKey) return;
      this.decorKey = key;
      const type = this.decorType;
      const base = { lily: 6.6, snow: 7, clouds: 9, lava: 8, sakura: 4.4, crystal: 5, candy: 5, dune: 7.5, grass: 4.6, ripple: 6, sunflower: 5.2, bubble: 6, mushroom: 5, maple: 5.4, star: 6, doodle: 6, footprint: 5.4, lemon: 5, neon: 6, planet: 7 }[type];
      const chance = { lily: 0.72, clouds: 0.62, lava: 0.6, candy: 0.6, crystal: 0.6, sunflower: 0.62, mushroom: 0.6, lemon: 0.55, planet: 0.42, doodle: 0.6, neon: 0.55 }[type] || 0.6;
      const limit = this.arenaR - 6;
      this.decorBatch.begin();
      for (let ix = cx - span; ix <= cx + span; ix++) {
        for (let iz = cz - span; iz <= cz + span; iz++) {
          let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + this.decorSeed) | 0;
          const rnd = () => {
            h = Math.imul(h ^ (h >>> 13), 1274126177);
            h ^= h >>> 16;
            return (h >>> 0) / 4294967296;
          };
          if (rnd() > chance * 0.4) continue;
          const x = (ix + rnd()) * CELL;
          const z = (iz + rnd()) * CELL;
          if (Math.hypot(x, z) > limit) continue;
          const s = base * (0.7 + rnd() * 0.75);
          this.decorBatch.put(x, 0.018, z, rnd() * Math.PI * 2, s, 1, s);
        }
      }
      this.decorBatch.end();
    }

    segGeo(shape, spikes) {
      const key = `${shape}_${spikes}`;
      if (!this.segGeos.has(key)) {
        const geo = MODELS.buildSegment(shape, spikes);
        this.segGeos.set(key, { geo, line: MODELS.inflate(geo, 0.048) });
      }
      return this.segGeos.get(key);
    }

    tailGeo(shape) {
      if (!this.tailGeos.has(shape)) {
        const geo = MODELS.buildTail(shape);
        this.tailGeos.set(shape, { geo, line: MODELS.inflate(geo, 0.044) });
      }
      return this.tailGeos.get(shape);
    }

    headGeo(opts, wings) {
      const spike = opts.spikeColor || '#FFFFFF';
      const isBoss = Boolean(opts.isBoss);
      const headType = opts.headType || '';
      const key = headType
        ? `an_${headType}_${opts.hero ? 'me' : 'rv'}_${opts.colors[0] || ''}_${wings}`
        : `${opts.hero ? (isBoss ? 'me_boss' : 'me') : (isBoss ? 'boss' : opts.pattern)}_${opts.hero ? '' : opts.colors[0]}_${spike}_${wings}`;
      if (!this.headCache.has(key)) {
        const P = this.headParts;
        const tip = MODELS.mixHex(spike, '#FFFFFF', 0.65);
        const baseMouth = [{ g: P.palate, color: '#EE0A1E' }, { g: P.teeth, color: '#FFFFFF' }, { g: P.lip, color: '#8F0C24' }, { g: P.nose, color: '#240812' }];
        const wingPart = wings ? [{ g: P.wing, color: '#BDEBFF', tip: '#FFFFFF' }] : [];
        const low = [{ g: P.floor, color: '#EE0A1E' }, { g: P.lick, color: '#FF7096' }, { g: P.lowTeeth, color: '#FFFFFF' }, { g: P.gullet, color: '#7D0012' }];
        const at = (g) => g.translate(0, -JAW_HINGE.y, -JAW_HINGE.z);

        if (headType) {
          const an = MODELS.buildAnimalHead(headType, opts.colors);
          const skinUp = [{ g: an.skull, skin: true }];
          const skinLow = [{ g: an.chin, skin: true }];
          const tuck = (g) => (headType === 'shark' ? g : g.clone().scale(0.84, 0.86, 0.72));
          const anMouth = headType === 'shark'
            ? [{ g: P.palate, color: '#EE0A1E' }, { g: P.teeth, color: '#FFFFFF' }]
            : [{ g: tuck(P.palate), color: '#EE0A1E' }];
          const anLow = headType === 'shark'
            ? low
            : [{ g: tuck(P.floor), color: '#EE0A1E' }, { g: tuck(P.lick), color: '#FF7096' }, { g: tuck(P.gullet), color: '#7D0012' }];
          const upGeo = at(MODELS.paintMerge([...(opts.hero ? [] : skinUp), ...anMouth, ...an.parts, ...wingPart]));
          const lowGeo = at(MODELS.paintMerge([...(opts.hero ? [] : skinLow), ...anLow]));
          const upLine = at(MODELS.inflate(mergeGeos([an.skull, ...an.parts.map((p) => p.g)]), 0.042));
          const lowLine = at(MODELS.inflate(an.chin, 0.038));
          this.headCache.set(key, {
            skinUp: [at(MODELS.paintMerge(skinUp))],
            skinLow: at(MODELS.paintMerge(skinLow)),
            up: [upGeo, upGeo, upGeo, upGeo],
            low: lowGeo,
            upLine,
            lowLine
          });
          return this.headCache.get(key);
        }

        const skull = isBoss ? P.bossSkull : P.skull;
        const skinUpBaby = [{ g: skull, skin: true }];
        const skinUpFierce = [{ g: skull, skin: true }, { g: P.brow, skin: true }];
        const skinLow = [{ g: P.chin, skin: true }];
        const babyEyes = [{ g: P.eyeBaby, color: '#111018' }, { g: P.eyeBabyGlint, color: '#FFFFFF' }];
        const fierceEyes = [
          { g: P.eyeSocket, color: '#120D18' },
          { g: P.eyeIris, color: isBoss ? '#FFAE00' : '#FF9E00' },
          { g: P.eyePupil, color: '#09070D' },
          { g: P.eyeGlint, color: '#FFF6D6' }
        ];

        if (isBoss) {
          const bossUp = at(MODELS.paintMerge([...(opts.hero ? [] : skinUpFierce), ...baseMouth, ...fierceEyes, ...wingPart, { g: P.bossHorns, color: spike, tip }]));
          this.headCache.set(key, {
            skinUp: [at(MODELS.paintMerge(skinUpFierce))],
            skinLow: at(MODELS.paintMerge(skinLow)),
            up: [bossUp, bossUp, bossUp, bossUp],
            low: at(MODELS.paintMerge([...(opts.hero ? [] : skinLow), ...low]))
          });
        } else {
          const skinUpArr = [at(MODELS.paintMerge(skinUpBaby)), at(MODELS.paintMerge(skinUpFierce))];
          this.headCache.set(key, {
            skinUp: skinUpArr,
            skinLow: at(MODELS.paintMerge(skinLow)),
            up: P.horns.map((horn, k) => {
              const eyes = k === 0 ? babyEyes : fierceEyes;
              const sUp = k === 0 ? skinUpBaby : skinUpFierce;
              const hornParts = horn.attributes.position.count ? [{ g: horn, color: spike, tip }] : [];
              return at(MODELS.paintMerge([...(opts.hero ? [] : sUp), ...baseMouth, ...eyes, ...wingPart, ...hornParts]));
            }),
            low: at(MODELS.paintMerge([...(opts.hero ? [] : skinLow), ...low]))
          });
        }
      }
      return this.headCache.get(key);
    }

    createDragonSnakeVisual(opts, parent = this.dynamicGroup) {
      const THREE = global.THREE;
      const g = new THREE.Group();
      const head = new THREE.Group();
      const upperJaw = new THREE.Group();
      const lowerJaw = new THREE.Group();
      upperJaw.position.set(0, JAW_HINGE.y, JAW_HINGE.z);
      lowerJaw.position.set(0, JAW_HINGE.y, JAW_HINGE.z);
      head.rotation.order = 'YXZ';
      head.add(upperJaw, lowerJaw);
      const add = (to, geo, mat, shadow = false) => {
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = shadow;
        to.add(m);
        return m;
      };
      if (!this.jawLines) {
        const at = (geo) => geo.clone().translate(0, -JAW_HINGE.y, -JAW_HINGE.z);
        const P = this.headParts;
        const gold = MODELS.paintMerge([{ g: P.crown, color: '#FFD428' }, { g: P.crownBand, color: '#F5A600' }, { g: P.crownIn, color: '#C97A00' }]);
        const hatHornsGeo = MODELS.paintMerge([{ g: P.hatHorns, color: '#D81858', tip: '#36081E' }, { g: P.hatHornsBand, color: '#FFD428' }]);
        const hatHaloGeo = MODELS.paintMerge([{ g: P.hatHalo, color: '#FFE454' }, { g: P.hatHaloStar, color: '#74F0FF' }]);
        const hatRoyalGeo = MODELS.paintMerge([
          { g: P.royalCrown, color: '#FFD428' },
          { g: P.royalCrownIn, color: '#B86A00' },
          { g: P.royalVelvet, color: '#A81862' },
          { g: P.royalGems, color: '#5AE8FF', tip: '#FFFFFF' }
        ]);
        const hatWingGeo = at(MODELS.paintMerge([{ g: P.wing, color: '#BDEBFF', tip: '#FFFFFF' }]));
        this.jawLines = {
          up: this.headLines.horns.map((h) => at(mergeGeos([this.headLines.up, h]))),
          bossUp: at(mergeGeos([this.headLines.bossUp, this.headLines.bossHorns])),
          low: at(this.headLines.low),
          crown: gold.translate(0, -CROWN_AT.y, -CROWN_AT.z),
          crownLine: this.headLines.crown.clone().translate(0, -CROWN_AT.y, -CROWN_AT.z),
          hatHorns: hatHornsGeo,
          hatHornsLine: this.headLines.hatHorns.clone(),
          hatHalo: hatHaloGeo,
          hatHaloLine: this.headLines.hatHalo.clone(),
          hatRoyal: hatRoyalGeo,
          hatRoyalLine: this.headLines.hatRoyal.clone(),
          hatWing: hatWingGeo,
          hatWingLine: at(this.headLines.hatWing)
        };
      }
      const isBoss = Boolean(opts.isBoss);
      const pattern = opts.pattern || 'spiky';
      const [shape, maxEvo] = isBoss ? ['boss', 3] : MODELS.bodyOf(pattern);
      const wings = pattern === 'angel';
      const map = this.createSnakeSkinTexture(pattern, opts.colors, opts.spikeColor);
      const mapKey = `s_${pattern}_${opts.colors.join('_')}_${opts.spikeColor}`;
      const bodyMat = this.snakeMat(0xffffff, { map, mapKey, shininess: isBoss ? 88 : 66 });
      const geo = this.headGeo({ ...opts, pattern, isBoss }, wings);
      const paint = (mode) => this.paintMat(mode, map, mapKey, isBoss);
      const hero = Boolean(opts.hero);
      const upMesh = add(upperJaw, geo.up[0], hero ? this.paintMat('base', null, '', false) : paint('base'), true);
      const lowMesh = add(lowerJaw, geo.low, hero ? this.paintMat('base', null, '', false) : paint('base'));
      const heroSkinUp = hero ? add(upperJaw, geo.skinUp[0], paint('base'), true) : null;
      const heroSkinLow = hero ? add(upperJaw, geo.skinLow, paint('base')) : null;
      const skinMeshes = hero ? [heroSkinUp, heroSkinLow] : [upMesh, lowMesh];
      const upLine = add(upperJaw, geo.upLine || (isBoss ? this.jawLines.bossUp : this.jawLines.up[0]), this.outlineMat);
      add(lowerJaw, geo.lowLine || this.jawLines.low, this.outlineMat);

      const baseMat = this.paintMat('base', null, '', false);
      const hatLift = opts.headType ? 0.14 : 0;
      const hatPos = [0, CROWN_AT.y - JAW_HINGE.y + hatLift, CROWN_AT.z - JAW_HINGE.z];

      const crown = new THREE.Group();
      add(crown, this.jawLines.crown, baseMat, true);
      add(crown, this.jawLines.crownLine, this.outlineMat);
      crown.position.set(...hatPos);
      upperJaw.add(crown);

      let hats = null;
      if (hero || opts.withHats) {
        const mkHat = (gGeo, gLine, pos) => {
          const hg = new THREE.Group();
          add(hg, gGeo, baseMat, true);
          add(hg, gLine, this.outlineMat);
          if (pos) hg.position.set(...pos);
          hg.visible = false;
          upperJaw.add(hg);
          return hg;
        };
        hats = {
          horns: mkHat(this.jawLines.hatHorns, this.jawLines.hatHornsLine, [0, CROWN_AT.y - JAW_HINGE.y + hatLift * 0.7, CROWN_AT.z - JAW_HINGE.z + 0.18]),
          halo:  mkHat(this.jawLines.hatHalo, this.jawLines.hatHaloLine, [0, CROWN_AT.y - JAW_HINGE.y + hatLift, CROWN_AT.z - JAW_HINGE.z + 0.12]),
          royal: mkHat(this.jawLines.hatRoyal, this.jawLines.hatRoyalLine, hatPos),
          wings: mkHat(this.jawLines.hatWing, this.jawLines.hatWingLine, null)
        };
      }

      const auraPlane = add(head, this.geo.floor, new THREE.MeshBasicMaterial({ map: this.createAuraTexture(), transparent: true, opacity: 0.55, depthWrite: false }));
      auraPlane.position.set(0, 0.05, -0.18);
      auraPlane.visible = false;
      let shieldDome = null;
      if (hero) {
        shieldDome = add(head, this.geo.torus, new THREE.MeshBasicMaterial({ color: 0x4de2ff, transparent: true, opacity: 0.58, depthWrite: false }));
        shieldDome.rotation.x = Math.PI / 2;
        shieldDome.position.set(0, 0.14, 0.15);
        shieldDome.visible = false;
      }
      g.add(head);

      const first = this.segGeo(shape, isBoss ? 3 : 0);
      const body = new InstBatch(g, first.geo, bodyMat, MAX_PLATES, { colored: true, castShadow: true, receiveShadow: true, outlineGeo: first.line, outlineMat: this.outlineInst });

      let tail = null;
      if (shape !== 'bead' && shape !== 'tube') {
        const tg = this.tailGeo(shape);
        const tailGroup = new THREE.Group();
        const tMesh = add(tailGroup, tg.geo, bodyMat, Boolean(hero || isBoss));
        add(tailGroup, tg.line, this.outlineMat);
        tailGroup.visible = false;
        g.add(tailGroup);
        tail = { group: tailGroup, mesh: tMesh };
      }

      parent.add(g);
      return {
        group: g, head, upperJaw, lowerJaw, hero, isBoss, hasCustomHead: Boolean(opts.headType), skinMeshes, heroSkinUp, upMesh, upLine, geo,
        crown, hats, hatLift, auraPlane, shieldDome, bodyMat, body, tail, shape, maxEvo, paint, painted: 'white', evo: -1
      };
    }

    evolve(vis, scale) {
      if (vis.isBoss) {
        vis.body.shape(this.segGeo('boss', 3));
        return;
      }
      if (vis.hasCustomHead) {
        vis.body.shape(this.segGeo(vis.shape, 0));
        return;
      }
      const evo = MODELS.evoOf(scale);
      vis.body.shape(this.segGeo(vis.shape, Math.min(vis.maxEvo, evo)));
      if (vis.evo === evo) return;
      vis.evo = evo;
      const horn = Math.min(evo, vis.maxEvo);
      vis.upMesh.geometry = vis.geo.up[horn];
      vis.upLine.geometry = this.jawLines.up[horn];
      if (vis.heroSkinUp) vis.heroSkinUp.geometry = vis.geo.skinUp[horn === 0 ? 0 : 1];
    }

    createProjectileMesh(proj) {
      const THREE = global.THREE;
      const g = new THREE.Group();
      const isIce = proj.kind === 'ice';
      const core = new THREE.Mesh(this.geo.sphere, this.toonMat(isIce ? 0x74e8ff : 0xff6b2b, {
        emissive: isIce ? 0x38d9ff : 0xff3b00, emissiveIntensity: 0.75, transparent: true, opacity: 0.9
      }));
      core.scale.set(2.8, 0.9, 2.2);
      g.add(core);
      const wave = new THREE.Mesh(this.geo.ring, new THREE.MeshBasicMaterial({
        color: isIce ? 0xb8f5ff : 0xffe066, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false
      }));
      wave.rotation.x = -Math.PI / 2;
      wave.scale.set(2.6, 2.6, 1);
      g.add(wave);
      return g;
    }

    updateSnakeVisual(vis, data, look) {
      const { t, rainbow, crown, jaw, aura, shield, frozen, tremble } = look;
      const sc = data.bodyScale || 1.0;
      const swell = data.chompSwell || 0;
      const maw = data.maw || 0;
      const open = Math.max(0, Math.min(1.2, jaw));
      const puff = look.duel ? 0.3 : 1;
      const headScale = sc * (1 + swell * 0.6 * puff) * (1 + Math.min(maw, 1.2) * 0.5 * puff) * (tremble ? 1.12 : 1);
      vis.group.visible = true;
      const jitter = tremble ? Math.sin(t * 70) * 0.14 : 0;
      vis.head.position.set(data.x + jitter, (0.48 + open * 0.16) * headScale, data.z);
      const sq = data.squash || 0;
      vis.head.scale.set(headScale * (1 + sq * 0.5), headScale * (1 - sq * 0.3), headScale * (1 - sq * 0.42));
      vis.head.visible = true;
      const sideways = Math.cos(data.angle);
      const away = Math.max(0, -Math.sin(data.angle));
      const show = look.duel ? 0 : Math.max(0, open - 0.25);
      vis.head.rotation.y = Math.atan2(Math.cos(data.angle), Math.sin(data.angle)) - (sideways >= 0 ? -1 : 1) * away * show * 0.7;
      vis.head.rotation.z = -sideways * show * 0.75;

      this.evolve(vis, data.evoScale || sc);
      const shift = Math.floor(t * (look.fast ? 9 : 3));
      let skinMat;
      if (vis.hero && rainbow) skinMat = this.snakeMat(RAINBOW[(600 - (shift % 600)) % RAINBOW.length], { map: this.plainInstMat.map, mapKey: 'plain_head', vertexColors: true });
      else skinMat = vis.paint(frozen ? 'ice' : (tremble ? 'rage' : (look.hot ? 'hot' : (vis.hero && swell > 0.55 ? 'warm' : 'base'))));
      for (const m of vis.skinMeshes) m.material = skinMat;

      vis.upperJaw.rotation.x = -0.01 - open * (look.duel ? 0.85 : 1.15);
      vis.lowerJaw.rotation.x = 0.01 + open * 0.24;

      const hatId = look.hatId || '';
      const showGoldCrown = Boolean(crown) || hatId === 'crown';
      const lean = look.lean ?? 0.68;
      const uprightQuat = (target, extraSpin = 0) => {
        target.quaternion.copy(vis.head.quaternion).multiply(vis.upperJaw.quaternion).invert()
          .multiply(this.leanX.setFromAxisAngle(this.axisX, -lean))
          .multiply(this.leanY.setFromAxisAngle(this.axisY, vis.head.rotation.y + extraSpin));
      };
      vis.crown.visible = showGoldCrown && hatId !== 'royal';
      if (vis.crown.visible) uprightQuat(vis.crown);

      if (vis.hats) {
        const showRoyal = hatId === 'royal';
        const showHorns = hatId === 'horns';
        const showHalo = hatId === 'halo';
        const showWings = hatId === 'wings';
        vis.hats.royal.visible = showRoyal;
        if (showRoyal) uprightQuat(vis.hats.royal);
        vis.hats.horns.visible = showHorns;
        vis.hats.halo.visible = showHalo;
        if (showHalo) {
          uprightQuat(vis.hats.halo, t * 1.4);
          vis.hats.halo.position.y = CROWN_AT.y - JAW_HINGE.y + (vis.hatLift || 0) + Math.sin(t * 4.2) * 0.07;
        }
        vis.hats.wings.visible = showWings;
        if (showWings) {
          const flap = 1 + Math.sin(t * 7.5) * 0.1;
          vis.hats.wings.scale.set(flap, 1, 1);
        }
      }

      vis.auraPlane.visible = (aura > 0.12 || swell > 0.15) && open < 0.35;
      if (vis.auraPlane.visible) {
        const boostPulse = Math.max(aura, swell * 0.65);
        const pulse = (0.88 + Math.sin(t * 20) * 0.12) * (2.3 + boostPulse * 1.4);
        vis.auraPlane.scale.set(pulse, 1, pulse);
        vis.auraPlane.rotation.y = t * 3.6;
        vis.auraPlane.material.opacity = Math.min(0.55, 0.25 + boostPulse * 0.28);
      }
      if (vis.shieldDome) vis.shieldDome.visible = Boolean(shield);
      if (shield && vis.shieldDome) {
        const sp = 1 + Math.sin(t * 8) * 0.06;
        vis.shieldDome.scale.set(3.2 * sp, 3.2 * sp, 1.1);
      }

      const segs = data.segments || [];
      const gulps = data.gulpWaves || [];
      const paint = frozen ? 'ice' : (look.hot ? 'hot' : (rainbow ? 'rainbow' : 'white'));
      if (paint !== vis.painted || rainbow) {
        vis.body.mesh.material = paint === 'white' ? vis.bodyMat : this.plainInstMat;
      }
      const repaint = paint !== vis.painted || rainbow;
      vis.painted = paint;
      vis.body.begin();
      const step = look.dense ? 1 : 2;
      const count = Math.min(segs.length, MAX_PLATES * step);
      const hasTail = Boolean(vis.tail && count >= 2);
      const bodyLimit = hasTail ? count - step : count;
      let lastX = data.x, lastZ = data.z, lastYaw = vis.head.rotation.y, lastS = sc * 0.4;
      for (let i = 0; i < bodyLimit; i += step) {
        const p = segs[i];
        const prev = i === 0 ? data : segs[i - 1];
        const next = segs[i + 1] || p;
        const frac = i / Math.max(4, count - 1);
        const taperStart = look.lobby ? 0.18 : 0.54;
        const taper = frac > taperStart ? Math.max(0.26, 1 - ((frac - taperStart) / (1 - taperStart)) * 0.72) : 1;
        let bulge = 1;
        for (const gw of gulps) {
          const dist = i - gw.pos;
          if (Math.abs(dist) < 4.5) bulge += Math.exp(-dist * dist * 0.32) * 0.74 * gw.power;
        }
        const s = sc * taper;
        const yaw = Math.atan2(prev.x - next.x, prev.z - next.z);
        const y = 0.38 * s * (1 + (bulge - 1) * 0.4);
        const sy = s * (1 + (bulge - 1) * 0.75);
        const sz = sc * (look.lobby ? (0.98 + 0.16 * taper) : (look.dense ? 0.68 + 0.28 * taper : 0.72 + 0.36 * taper));
        let color = null;
        if (repaint) color = paint === 'white' || paint === 'hot' ? this.whiteColor : (paint === 'ice' ? linearColor('#74E8FF') : linearColor(RAINBOW[(Math.floor(i / step) + 600 - shift % 600) % RAINBOW.length]));
        vis.body.put(p.x, y, p.z, yaw, s * bulge, sy, sz, color);
        lastX = p.x; lastZ = p.z; lastYaw = yaw; lastS = s;
      }
      if (vis.tail) {
        if (hasTail) {
          const ti = Math.min(segs.length - 1, bodyLimit);
          const tp = segs[ti];
          const prev = segs[Math.max(0, ti - 1)] || data;
          const yaw = Math.atan2(prev.x - tp.x, prev.z - tp.z) || lastYaw;
          const ts = Math.max(sc * 0.28, lastS * 0.94);
          vis.tail.group.visible = true;
          vis.tail.group.position.set(tp.x, 0.34 * ts, tp.z);
          vis.tail.group.rotation.y = yaw;
          vis.tail.group.scale.set(ts, ts, sc * (look.lobby ? 1.15 : 0.95));
          vis.tail.mesh.material = paint === 'white' ? vis.bodyMat : (rainbow ? skinMat : this.plainInstMat);
        } else {
          vis.tail.group.visible = false;
        }
      }
      if (repaint && paint !== 'rainbow') {
        const c = paint === 'ice' ? linearColor('#74E8FF') : this.whiteColor;
        const arr = vis.body.mesh.instanceColor.array;
        for (let i = vis.body.n; i < MAX_PLATES; i++) {
          arr[i * 3] = c.r;
          arr[i * 3 + 1] = c.g;
          arr[i * 3 + 2] = c.b;
        }
      }
      vis.body.end();
    }

    paintMat(mode = 'base', map = null, mapKey = '', isBoss = false) {
      const [tint, glow, power] = { base: [0xffffff, 0x000000, 0], warm: [0xffffff, 0xffd0a0, 0.14], ice: [0x9ceeff, 0x33c2ff, 0.45], rage: [0xff8a8a, 0xff0000, 0.4], hot: [0xffffff, 0xffffff, 0.75] }[mode];
      return this.snakeMat(tint, { emissive: glow, emissiveIntensity: power, vertexColors: true, map, mapKey: `paint_${mode}_${mapKey}`, shininess: isBoss ? 88 : 66 });
    }

    drawSwallowed(vis, d, t) {
      if (!d.snapped) {
        this.updateSnakeVisual(vis, d, { colors: d.colors, t, rainbow: false, crown: false, jaw: 0.5, aura: 0, shield: false, frozen: false, tremble: false, hot: true });
        return;
      }
      vis.group.visible = true;
      vis.head.visible = false;
      if (vis.tail) vis.tail.group.visible = false;
      if (vis.painted !== 'white') {
        vis.body.mesh.material = vis.bodyMat;
        vis.body.mesh.instanceColor.array.fill(1);
        vis.painted = 'white';
      }
      vis.body.shape(this.segGeo('bead', 0));
      vis.body.begin();
      for (const b of d.balls) {
        if (b.gone) continue;
        const s = d.bodyScale * 1.3 * b.s;
        vis.body.put(b.x, 0.5 * s + b.y, b.z, b.yaw + t * 5, s, s, s, this.whiteColor);
      }
      vis.body.end();
    }

    acquireRivalVisual(rv) {
      const pool = this.visPool.get(rv.styleKey);
      if (pool && pool.length) return pool.pop();
      return this.createDragonSnakeVisual({ colors: rv.colors, pattern: rv.pattern, spikeColor: rv.spikeColor, headType: rv.headType });
    }

    releaseRivalVisual(id) {
      const held = this.rivalVisuals.get(id);
      held.vis.group.visible = false;
      this.rivalVisuals.delete(id);
      if (!this.visPool.has(held.key)) this.visPool.set(held.key, []);
      this.visPool.get(held.key).push(held.vis);
    }

    shiftCamera(dx, dz) {
      for (const v of [this.camFocus, this.camPosSmooth, this.camLookSmooth]) {
        v.x += dx;
        v.z += dz;
      }
    }

    watchPerformance(rawDt) {
      if (!this.autoQuality || rawDt > 0.25) return;
      this.frameAvg += (rawDt - this.frameAvg) * 0.03;
      this.slowFrames = this.frameAvg > 0.021 ? this.slowFrames + 1 : 0;
      if (this.slowFrames < 80) return;
      this.slowAt[this.qualityStep] = this.frameAvg;
      if (this.qualityStep === 2 && this.frameAvg > this.slowAt[0] * 0.93) {
        this.autoQuality = false;
        this.setQuality(0);
        return;
      }
      if (this.qualityStep >= 4) {
        this.autoQuality = false;
        return;
      }
      this.setQuality(this.qualityStep + 1);
    }

    setQuality(step) {
      this.qualityStep = step;
      this.slowFrames = 0;
      this.frameAvg = 0.016;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, [2, 1.5, 1.5, 1.2, 1][step]));
      this.renderer.setSize(this.width, this.height, false);
      this.shadowsOn = step < 2;
      this.renderer.shadowMap.autoUpdate = this.shadowsOn;
      this.renderer.shadowMap.needsUpdate = true;
    }

    render(state, nowMs) {
      const stage = state.stage;
      const t = nowMs * 0.001;
      const rawDt = this.lastRenderMs ? (nowMs - this.lastRenderMs) * 0.001 : 0.016;
      this.lastRenderMs = nowMs;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      if (state.mode === 'playing') this.watchPerformance(rawDt);
      if (this.builtStageId !== stage.id) this.buildStageScene(stage);
      if (this.warmState !== state) this.queueWarm(state);
      if (state.mode === 'lobby') this.warmStep();
      this.arenaR = stage.radius;

      const w = state.worm;
      const isBossDuel = Boolean(state.bossPhase);
      const isLobby = state.mode === 'lobby';
      const fever = (state.feverTimer || 0) > 0;
      const fx = this.camFocus.x;
      const fz = this.camFocus.z;
      const seeR = this.viewR * 1.22 + 6;
      const near = (o, r) => (o.x - fx) ** 2 + (o.z - fz) ** 2 < r * r;

      this.updateDecor(fx, fz, seeR);
      this.padBatch.mesh.visible = !isBossDuel && !isLobby;
      this.syncFloorMarks(state, t, fx, fz, seeR, isBossDuel || isLobby);
      this.syncItems(state, t, isLobby ? () => false : near, seeR);

      for (const rv of state.rivals) {
        const show = rv.alive && !rv.far && !isBossDuel && !isLobby && near(rv, seeR + 26);
        const held = this.rivalVisuals.get(rv.id);
        if (!show) {
          if (held) this.releaseRivalVisual(rv.id);
          continue;
        }
        const vis = held ? held.vis : this.acquireRivalVisual(rv);
        if (!held) this.rivalVisuals.set(rv.id, { vis, key: rv.styleKey });
        const attacking = rv.mode === 'windup' || rv.mode === 'lunge';
        this.updateSnakeVisual(vis, rv, {
          colors: rv.colors, t, rainbow: false, crown: rv.isLeader || rv.hunter,
          jaw: attacking || rv.biteTimer > 0 ? 0.95 : 0.04 + Math.abs(Math.sin(t * 3 + rv.id)) * 0.12,
          aura: rv.mode === 'lunge' ? 0.9 : (rv.biteTimer > 0 ? 0.5 : 0),
          shield: false, frozen: rv.frozenTimer > 0, tremble: rv.mode === 'windup'
        });
      }
      for (const d of state.devours) {
        if (d.boss) continue;
        const held = this.rivalVisuals.get(d.id);
        const vis = held ? held.vis : this.acquireRivalVisual(d);
        if (!held) this.rivalVisuals.set(d.id, { vis, key: d.styleKey });
        this.drawSwallowed(vis, d, t);
      }
      if (this.rivalVisuals.size > 0) {
        const ids = new Set([...state.rivals, ...state.devours].map((r) => r.id));
        for (const id of [...this.rivalVisuals.keys()]) if (!ids.has(id)) this.releaseRivalVisual(id);
      }

      const b = state.boss && state.boss.alive ? state.boss : state.devours.find((d) => d.boss);
      if (b && !isLobby && (isBossDuel || near(b, seeR + 48))) {
        this.makeBossVisual(b);
        if (b.boss) this.drawSwallowed(this.bossVisual, b, t);
        else this.updateSnakeVisual(this.bossVisual, b, {
          colors: b.colors, t, rainbow: false, crown: false,
          jaw: isBossDuel ? (state.duel.stage === 'charge' ? 0.28 : (state.duel.stage === 'bite' && !state.duel.win ? 0.95 : 0.05 + Math.abs(Math.sin(t * 2.4)) * 0.08)) : (b.biteTimer > 0 ? 0.85 : 0.1),
          aura: isBossDuel ? 0 : (b.biteTimer > 0 ? 0.85 : 0.35), shield: false, frozen: false, tremble: false, duel: isBossDuel
        });
        if (isBossDuel && (b.boss || (state.duel.stage === 'bite' && state.duel.win))) this.bossVisual.head.visible = false;
      } else if (this.bossVisual) {
        this.bossVisual.group.visible = false;
      }

      this.syncPlayer(state, t, isBossDuel, isLobby, fever);
      this.updateCamera(state, t, dt, nowMs, isBossDuel, isLobby, fever);
      this.renderer.render(this.scene, this.camera);
      this.renderFxOverlay(state, t);
    }

    makeBossVisual(b) {
      if (this.bossVisual) return;
      this.bossVisual = this.createDragonSnakeVisual({
        colors: b.colors, pattern: b.pattern || 'boss', spikeColor: b.colors[1] || '#FFE066',
        hasWings: b.pattern === 'angel', isBoss: true
      });
      this.bossVisual.group.visible = false;
    }

    queueWarm(state) {
      this.warmState = state;
      this.warm = [];
      const styles = new Set();
      for (const rv of state.rivals) {
        if (styles.has(rv.styleKey)) continue;
        styles.add(rv.styleKey);
        this.warm.push(() => {
          const pool = this.visPool.get(rv.styleKey) || [];
          if (pool.length || [...this.rivalVisuals.values()].some((h) => h.key === rv.styleKey)) return;
          const vis = this.createDragonSnakeVisual({ colors: rv.colors, pattern: rv.pattern, spikeColor: rv.spikeColor, headType: rv.headType });
          vis.group.visible = false;
          if (vis.bodyMat.map) this.renderer.initTexture(vis.bodyMat.map);
          this.visPool.set(rv.styleKey, [...pool, vis]);
        });
      }
      this.warm.push(() => this.makeBossVisual(state.boss));
      const shapes = new Map([['bead', 0], ['boss', 3]]);
      const skin = global.WormGame.SKINS.find((s) => s.id === state.skinId) || global.WormGame.SKINS[0];
      for (const o of [...state.rivals, state.boss, skin]) {
        const [shape, most] = MODELS.bodyOf(o.pattern || 'spiky');
        shapes.set(shape, Math.max(shapes.get(shape) || 0, most));
      }
      for (const [shape, most] of shapes) {
        for (let e = 0; e <= most; e++) this.warm.push(() => this.segGeo(shape, e));
        if (shape !== 'bead' && shape !== 'tube') this.warm.push(() => this.tailGeo(shape));
      }
      this.scene.traverse((o) => {
        const map = o.material && (o.material.map || o.material.alphaMap);
        if (map && !this.sentMaps.has(map)) {
          this.sentMaps.add(map);
          this.warm.push(() => this.renderer.initTexture(map));
        }
      });
      this.warm.push(() => this.renderer.compile(this.scene, this.camera));
      this.warm.push(() => {
        const all = [...this.stageGroup.children, ...this.splatterGroup.children.slice(0, 3), ...this.dynamicGroup.children];
        this.warm.push(...all.map((o) => () => this.predraw(o)));
      });
      if (this.warmScreen) this.warm.push(...this.warmScreen);
    }

    predraw(target) {
      const keep = [];
      const set = (o, key, value) => {
        keep.push([o, key, o[key]]);
        o[key] = value;
      };
      for (const g of [this.stageGroup, this.splatterGroup, this.dynamicGroup]) for (const o of g.children) set(o, 'visible', o === target);
      target.traverse((o) => {
        set(o, 'visible', true);
        set(o, 'frustumCulled', false);
        if (o.isInstancedMesh && o.count === 0) set(o, 'count', 1);
      });
      const R = this.renderer;
      R.setViewport(0, 0, 1, 1);
      R.render(this.scene, this.camera);
      R.setViewport(0, 0, this.width, this.height);
      for (const [o, key, value] of keep.reverse()) o[key] = value;
    }

    warmStep() {
      const end = performance.now() + 5;
      while (performance.now() < end) {
        if (this.warm.length) this.warm.shift()();
        else if (!this.sheetQueue && (!document.fonts || document.fonts.status === 'loaded')) this.planWordSheet();
        else if (this.sheetQueue && this.sheetQueue.length) this.sheetQueue.shift()();
        else break;
      }
    }

    planWordSheet() {
      const words = global.WormGame.WARM_WORDS;
      const list = [
        ...words.callouts.map(([s, c]) => [s, 28, FONT_NUM, c, 9, '#140C1C']),
        ...words.floats.map(([s, c]) => [s, 22, FONT_NUM, c, 5.4, '#141418']),
        ...words.banners.map(([s, c]) => [s, this.width < 460 ? 33 : 42, FONT_KO, c, 7, '#141018']),
        ...words.names.map((s) => [s, 20, FONT_NUM, '#0D0B10', 5, '#FFFFFF'])
      ];
      const c = document.createElement('canvas');
      const ctx = c.getContext('2d');
      const WIDE = 1000;
      let x = 0;
      let y = 0;
      let row = 0;
      const spots = [];
      for (const a of list) {
        const [text, size, family, , lineWidth] = a;
        ctx.font = `900 ${size}px ${family}`;
        const tw = ctx.measureText(text).width;
        const W = Math.ceil(tw + lineWidth * 2 + 6);
        const H = Math.ceil(size * 1.45 + lineWidth);
        if (x + W > WIDE) {
          x = 0;
          y += row + 1;
          row = 0;
        }
        spots.push({ c, sx: x * 2, sy: y * 2, W, H, tw, a });
        x += W + 1;
        row = Math.max(row, H);
      }
      c.width = WIDE * 2;
      c.height = (y + row) * 2;
      ctx.scale(2, 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      this.sheet = new Map();
      this.sheetQueue = [];
      for (const [size, lw, stroke, colors] of [[24, 6, '#FFFFFF', ['#0D0B10', '#E3122B']], [22, 5.4, '#141418', ['#FFFFFF', '#FFE066']]]) {
        for (const color of colors) this.sheetQueue.push(() => this.numberStamp('0', size, FONT_NUM, color, lw, stroke));
      }
      for (const s of spots) {
        this.sheetQueue.push(() => {
          const [text, size, family, fill, lineWidth, stroke] = s.a;
          this.outlinedText(ctx, text, s.sx / 2 + s.W / 2, s.sy / 2 + s.H / 2, `900 ${size}px ${family}`, fill, lineWidth, stroke);
          this.sheet.set(s.a.slice(0, 5).join('|'), s);
        });
      }
    }

    syncFloorMarks(state, t, fx, fz, seeR, hidden) {
      for (const m of this.zoneMeshes) m.visible = false;

      this.splatterMeshes.forEach((mesh, i) => {
        const sp = state.splatters[i];
        mesh.visible = Boolean(sp && sp.life > 0 && Math.hypot(sp.x - fx, sp.z - fz) < seeR + 12);
        if (!mesh.visible) return;
        mesh.position.x = sp.x;
        mesh.position.z = sp.z;
        mesh.rotation.y = sp.rot;
        const pop = sp.size * (sp.age < 0.14 ? 0.35 + (sp.age / 0.14) * 0.75 : 1);
        mesh.scale.set(pop, 1, pop);
        mesh.material.color.copy(linearColor(sp.color));
        mesh.material.opacity = Math.min(1, (sp.life / sp.maxLife) * 2.2);
      });

      const winding = hidden ? [] : state.rivals.filter((r) => r.alive && r.mode === 'windup');
      this.laneMeshes.forEach((m, i) => {
        const rv = winding[i];
        m.visible = Boolean(rv);
        if (!rv) return;
        m.position.x = rv.x;
        m.position.z = rv.z;
        m.rotation.y = Math.atan2(Math.cos(rv.angle), Math.sin(rv.angle));
        m.scale.set(2.6 * rv.bodyScale + 1, 1, 17);
        m.material.opacity = 0.55 + Math.sin(t * 34) * 0.35;
      });

      const live = new Set();
      for (const mt of state.meteors || []) {
        live.add(mt.id);
        let o = this.meteorMeshes.get(mt.id);
        if (!o) {
          const THREE = global.THREE;
          const ring = new THREE.Mesh(this.geo.floor, this.targetMat);
          const rock = new THREE.Mesh(this.geo.sphere, this.toonMat(0xff7a1e, { emissive: 0xff3b00, emissiveIntensity: 0.8 }));
          rock.scale.setScalar(3.2);
          rock.castShadow = true;
          this.dynamicGroup.add(ring, rock);
          o = { ring, rock };
          this.meteorMeshes.set(mt.id, o);
        }
        const k = 1 - mt.t / mt.max;
        const s = mt.r * 2 * (1.35 - k * 0.35);
        o.ring.position.set(mt.x, 0.09, mt.z);
        o.ring.scale.set(s, 1, s);
        const fall = Math.max(0, mt.t);
        o.rock.position.set(mt.x + fall * 9, 1 + fall * 30, mt.z - fall * 7);
        o.rock.rotation.set(t * 9, t * 7, 0);
      }
      for (const [id, o] of this.meteorMeshes) {
        if (live.has(id)) continue;
        this.dynamicGroup.remove(o.ring, o.rock);
        this.meteorMeshes.delete(id);
      }
    }

    syncItems(state, t, near, seeR) {
      for (const k of Object.keys(this.foodBatches)) this.foodBatches[k].begin();
      for (const f of state.foods) {
        if (!near(f, seeR)) continue;
        const y = (f.mega ? 0.65 : 0.38) + Math.sin(t * 4.2 + f.id) * 0.06;
        const yaw = t * 1.6 + f.id;
        if (f.kind === 'pellet') {
          this.foodBatches.pellet.put(f.x, y, f.z, f.id * 2.4, 0.84, 0.84, 0.84, this.ballTint);
        } else {
          const s = f.kind === 'dragonOrb' ? 0.92 : (f.mega ? 1.55 : 1.18) + Math.sin(t * 7 + f.id) * 0.06;
          this.foodBatches[f.kind].put(f.x, y, f.z, yaw, s, s, s);
        }
      }
      for (const k of Object.keys(this.foodBatches)) this.foodBatches[k].end();

      for (const k of Object.keys(this.pickupBatches)) this.pickupBatches[k].begin();
      if (!state.bossPhase && state.mode !== 'lobby') {
        for (const pk of state.pickups) {
          if (!near(pk, seeR)) continue;
          const s = 2.7 + Math.sin(t * 5 + pk.id) * 0.3;
          this.pickupBatches[pk.kind].put(pk.x, 0.4 + Math.sin(t * 4 + pk.id) * 0.12, pk.z, 0, s, 1, s);
        }
      }
      for (const k of Object.keys(this.pickupBatches)) this.pickupBatches[k].end();

      this.debrisBatch.begin();
      const debrisScale = state.bossPhase ? 0.55 : 1;
      for (const d of state.debris) {
        const s = d.size * debrisScale * Math.min(1, (d.life / d.maxLife) * 2.5);
        this.debrisBatch.put(d.x, d.y, d.z, d.rot, s, s, s, linearColor(d.color));
      }
      this.debrisBatch.end();

      const live = new Set();
      for (const pr of state.projectiles) {
        live.add(pr.id);
        let mesh = this.projectileMeshes.get(pr.id);
        if (!mesh) {
          mesh = this.createProjectileMesh(pr);
          this.dynamicGroup.add(mesh);
          this.projectileMeshes.set(pr.id, mesh);
        }
        mesh.position.set(pr.x, 0.55, pr.z);
        mesh.rotation.y = Math.atan2(Math.cos(pr.angle), Math.sin(pr.angle));
        mesh.scale.setScalar(1 + (1 - pr.life / pr.maxLife) * 1.1);
      }
      for (const [id, mesh] of this.projectileMeshes) {
        if (live.has(id)) continue;
        this.dynamicGroup.remove(mesh);
        this.projectileMeshes.delete(id);
      }
    }

    syncPlayer(state, t, isBossDuel, isLobby, fever) {
      const w = state.worm;
      const skin = global.WormGame.SKINS.find((s) => s.id === state.skinId) || global.WormGame.SKINS[0];
      const skinKey = `${skin.id}`;
      if (!this.playerVisual || this.playerSkinKey !== skinKey) {
        if (this.playerVisual) this.dynamicGroup.remove(this.playerVisual.group);
        this.playerSkinKey = skinKey;
        this.playerVisual = this.createDragonSnakeVisual({
          colors: skin.colors, pattern: skin.pattern, spikeColor: skin.spikeColor, hornColor: skin.hornColor,
          isBoss: skin.pattern === 'boss', headType: skin.headType, hero: true, withHats: true
        });
      }
      const fast = state.boosting || state.speedPadTimer > 0;
      const dead = state.mode === 'gameover';
      if (dead) {
        this.playerVisual.group.visible = false;
        return;
      }
      const hatId = state.hatId || 'crown';
      const showCrown = hatId === 'crown';
      const duelEvo = isBossDuel ? Math.max(1.36, w.bodyScale) : (isLobby ? 0.65 : w.bodyScale);
      this.updateSnakeVisual(this.playerVisual, { ...w, evoScale: duelEvo }, {
        colors: skin.colors, t, rainbow: Boolean(skin.rainbow),
        crown: showCrown,
        hatId,
        jaw: w.jaw || 0,
        duel: isBossDuel,
        lobby: isLobby,
        dense: isLobby,
        aura: isBossDuel || isLobby ? 0 : ((fast || state.magnetBoostTimer > 0) ? 0.85 : (w.eatGlowTimer > 0 ? 0.65 : 0.18)),
        shield: state.shieldTimer > 0 && !isLobby && !isBossDuel, frozen: false, tremble: false
      });
      if (isBossDuel && state.duel && state.duel.stage === 'bite' && !state.duel.win) {
        this.playerVisual.head.visible = false;
      }
      const blink = state.blinkInvincible && state.invincibleTimer > 0 && Math.floor(t * 14) % 2 === 0;
      this.playerVisual.group.visible = !blink;
    }

    updateCamera(state, t, dt, nowMs, isBossDuel, isLobby, fever) {
      const w = state.worm;
      const portrait = this.camera.aspect < 0.9;
      const ease = (rate) => 1 - Math.exp(-rate * dt);
      const punchGoal = state.camPunch || 0;
      this.punch += (punchGoal - this.punch) * ease(punchGoal > this.punch ? 38 : 60);
      this.smoothZoom += ((state.worldZoom || 1) - this.smoothZoom) * ease(3.4);
      const bossLv = Math.max(40, (state.stage && state.stage.bossLevel) || 180);
      const lvRatio = Math.max(0.001, (w.level || 1) / bossLv);
      const sizeGoal = Math.min(1.78, 0.62 + Math.pow(lvRatio, 0.38) * 0.76);
      this.smoothSizeZoom += (sizeGoal - this.smoothSizeZoom) * ease(2.8);
      const fast = state.boosting || state.speedPadTimer > 0;
      const pos = this.camTarget;
      const look = this.lookTarget;
      let rate = 16;

      if (isLobby) {
        this.camFocus.x += (0 - this.camFocus.x) * ease(9);
        this.camFocus.z += (0.8 - this.camFocus.z) * ease(9);
        const d = portrait ? 37 : 24;
        pos.set(this.camFocus.x, d * 0.94, this.camFocus.z + d * 0.34);
        look.set(this.camFocus.x, 0, this.camFocus.z);
      } else if (isBossDuel) {
        const D = (portrait ? 37 : 25) * (0.62 + w.bodyScale * 0.24) - this.punch * 2.2;
        const turn = 0.46;
        const tilt = 0.9;
        look.set(w.x * 0.3 - D * 0.065, 0.4, w.z - D * (portrait ? 0.24 : 0.2));
        pos.set(look.x + D * Math.cos(tilt) * Math.sin(turn), D * Math.sin(tilt), look.z + D * Math.cos(tilt) * Math.cos(turn));
        this.camFocus.set(look.x, 0, look.z);
        rate = this.duelSeen === state.duel ? 7 : 999;
        this.duelSeen = state.duel;
      } else {
        const angled = this.cameraMode === 'angled';
        const lead = Math.min(1.7, (w.speedNow || 0) / Math.max(1, state.stage.baseSpeed));
        const aheadX = Math.cos(w.angle) * lead * (portrait ? 1.5 : 3.4);
        const aheadZ = Math.sin(w.angle) * lead * (portrait ? (angled ? 3.2 : 4.2) : 2.4);
        this.camFocus.x += (w.x + aheadX - this.camFocus.x) * ease(9);
        this.camFocus.z += (w.z + aheadZ - this.camFocus.z) * ease(9);
        const base = (angled ? 24 : 36) * (portrait ? (angled ? 1.24 : 1.36) : 1.02);
        const dist = base * this.smoothSizeZoom * this.smoothZoom;
        const pitchDeg = angled ? 36 : 66;
        const pitch = (pitchDeg * Math.PI) / 180;
        const camFov = angled ? 50 : BASE_FOV;
        const halfH = dist * Math.tan((camFov * Math.PI) / 360);
        this.viewR = angled
          ? Math.min(115, Math.max(58, (dist * Math.sin(pitch)) / Math.tan(((pitchDeg - camFov * 0.5) * Math.PI) / 180) * 0.72))
          : Math.hypot(halfH * 1.1, halfH * this.camera.aspect) * 1.12 + 3;
        const d = dist * (1 - this.punch * 0.15 + (state.camKick || 0) * 0.03);
        pos.set(this.camFocus.x, d * Math.sin(pitch), this.camFocus.z + d * Math.cos(pitch));
        look.set(this.camFocus.x, angled ? 0.65 : 0, this.camFocus.z - (angled ? 2.2 : 0));
      }
      this.camPosSmooth.lerp(pos, ease(rate));
      this.camLookSmooth.lerp(look, ease(rate));

      const modeFov = !isLobby && !isBossDuel && this.cameraMode === 'angled' ? 50 : BASE_FOV;
      const fovGoal = modeFov + (isLobby ? 0 : (fast ? 8 : 0) + (fever ? 5 : 0) + (isBossDuel ? 4 : 0));
      this.fov += (fovGoal - this.fov) * ease(fovGoal > this.fov ? 9 : 4);
      const fov = this.fov - this.punch * 5.5 + (state.camKick || 0) * 3.5;
      if (Math.abs(this.camera.fov - fov) > 0.02) {
        this.camera.fov = fov;
        this.camera.updateProjectionMatrix();
      }

      const shake = (state.trauma || 0) ** 2;
      const k = nowMs * 0.001;
      this.camera.position.set(
        this.camPosSmooth.x + shake * 1.5 * Math.sin(k * 71 + 1.3),
        this.camPosSmooth.y + shake * 0.7 * Math.sin(k * 57),
        this.camPosSmooth.z + shake * 1.5 * Math.sin(k * 83 + 4.1)
      );
      this.camera.lookAt(this.camLookSmooth);
      this.camera.rotateZ(shake * 0.045 * Math.sin(k * 63 + 2.2));
      this.camera.updateMatrixWorld();

      const sunY = this.shadowsOn ? 0 : -900;
      this.sunLight.position.set(this.camFocus.x + 14, sunY + 42, this.camFocus.z + 18);
      this.sunLight.target.position.set(this.camFocus.x, sunY, this.camFocus.z);
      this.sunLight.target.updateMatrixWorld();
    }

    fillVignette(inner, color, alpha) {
      const ctx = this.glowCtx;
      this.glowUsed = true;
      const W = this.width;
      const H = this.height;
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * inner, W / 2, H / 2, Math.hypot(W, H) * 0.54);
      g.addColorStop(0, `rgba(${color}, 0)`);
      g.addColorStop(1, `rgba(${color}, ${alpha})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    drawSpeedLines(ctx, state, t) {
      const fast = state.speedPadTimer > 0;
      const goal = state.mode !== 'playing' || state.bossPhase ? 0 : (fast ? 0.85 : 0);
      this.speedLine += (goal - this.speedLine) * 0.16;
      if (this.speedLine < 0.04) return;
      const L = Math.hypot(this.width, this.height) * 0.58;
      const clear = Math.min(this.width, this.height) * 0.2;
      const frac = (v) => v - Math.floor(v);
      ctx.save();
      ctx.translate(this.width / 2, this.height / 2);
      ctx.rotate(state.worm.angle);
      const fever = state.feverTimer > 0;
      for (let i = 0; i < 26; i++) {
        const h1 = frac(Math.sin(i * 127.1 + 3) * 43758.5);
        const h2 = frac(Math.sin(i * 311.7 + 7) * 24634.6);
        const h3 = frac(Math.sin(i * 74.7 + 11) * 9631.2);
        const side = h1 < 0.5 ? -1 : 1;
        const lateral = side * (clear + Math.abs(h1 - 0.5) * 2 * (L - clear));
        const phase = frac(h2 + t * (1.5 + h3 * 1.4));
        const x = L - phase * 2 * L;
        const len = 70 + h3 * 170;
        ctx.globalAlpha = this.speedLine * Math.sin(phase * Math.PI) * (0.3 + h3 * 0.45);
        ctx.fillStyle = fever ? RAINBOW[i % RAINBOW.length] : '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(x, lateral - 1.6 - h3 * 1.8);
        ctx.lineTo(x + len, lateral);
        ctx.lineTo(x, lateral + 1.6 + h3 * 1.8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    stamp(text, size, family, fill, lineWidth, stroke = '#141018') {
      if (NUMBER_TEXT.test(text)) return this.numberStamp(text, size, family, fill, lineWidth, stroke);
      const key = `${text}|${size}|${family}|${fill}|${lineWidth}`;
      let s = this.sheet && this.sheet.get(key);
      if (s) return s;
      s = this.stamps.get(key);
      if (s) {
        this.stamps.delete(key);
        this.stamps.set(key, s);
        return s;
      }
      let c;
      if (this.stamps.size >= 120) {
        const [oldKey, old] = this.stamps.entries().next().value;
        this.stamps.delete(oldKey);
        c = old.c;
      } else {
        c = document.createElement('canvas');
      }
      const ctx = c.getContext('2d');
      ctx.font = `900 ${size}px ${family}`;
      const tw = ctx.measureText(text).width;
      const W = Math.ceil(tw + lineWidth * 2 + 6);
      const H = Math.ceil(size * 1.45 + lineWidth);
      c.width = W * 2;
      c.height = H * 2;
      ctx.scale(2, 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      this.outlinedText(ctx, text, W / 2, H / 2, `900 ${size}px ${family}`, fill, lineWidth, stroke);
      s = { c, W, H, tw };
      this.stamps.set(key, s);
      return s;
    }

    numberStamp(text, size, family, fill, lineWidth, stroke) {
      const key = `${size}|${family}|${fill}|${lineWidth}|${stroke}`;
      let a = this.numAtlases.get(key);
      if (!a) {
        const font = `900 ${size}px ${family}`;
        const c = document.createElement('canvas');
        const ctx = c.getContext('2d');
        ctx.font = font;
        const pad = Math.ceil(lineWidth / 2 + 2);
        const H = Math.ceil(size * 1.45 + lineWidth);
        const glyphs = new Map();
        let x = 0;
        for (const ch of NUMBER_GLYPHS) {
          const adv = ctx.measureText(ch).width;
          const w = Math.ceil(adv) + pad * 2;
          glyphs.set(ch, { x, w, adv });
          x += w + 1;
        }
        c.width = x * 2;
        c.height = H * 4;
        ctx.scale(2, 2);
        ctx.font = font;
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = lineWidth;
        ctx.strokeStyle = stroke;
        ctx.fillStyle = fill;
        for (const [ch, g] of glyphs) {
          ctx.strokeText(ch, g.x + pad, H / 2);
          ctx.fillText(ch, g.x + pad, H * 1.5);
        }
        a = { c, H, pad, glyphs };
        this.numAtlases.set(key, a);
      }
      const parts = [];
      let tw = 0;
      for (let i = 0; i < text.length; i++) {
        const g = a.glyphs.get(text[i] === 'L' ? 'Lv' : text[i]);
        if (text[i] === 'L') i++;
        parts.push(g);
        tw += g.adv;
      }
      return { digits: a, parts, tw };
    }

    drawStamp(ctx, s, x, y, scale = 1) {
      if (s.digits) {
        const { c, H, pad } = s.digits;
        for (let row = 0; row < 2; row++) {
          let at = x - (s.tw / 2) * scale;
          for (const g of s.parts) {
            ctx.drawImage(c, g.x * 2, row * H * 2, g.w * 2, H * 2, at - pad * scale, y - (H / 2) * scale, g.w * scale, H * scale);
            at += g.adv * scale;
          }
        }
        return;
      }
      ctx.drawImage(s.c, s.sx || 0, s.sy || 0, s.W * 2, s.H * 2, x - (s.W / 2) * scale, y - (s.H / 2) * scale, s.W * scale, s.H * scale);
    }

    outlinedText(ctx, text, x, y, font, fill, width, stroke = '#141018') {
      ctx.font = font;
      ctx.lineJoin = 'round';
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.strokeText(text, x, y);
      ctx.fillStyle = fill;
      ctx.fillText(text, x, y);
    }

    drawEventBanner(ctx, bn) {
      const age = bn.maxTimer - bn.timer;
      const slideIn = Math.min(1, age / 0.2);
      const slideOut = Math.min(1, bn.timer / 0.2);
      const inX = (1 - (1 - (1 - slideIn) ** 3)) * this.width;
      const outX = -((1 - slideOut) ** 2) * this.width;
      const small = this.width < 460;
      const half = Math.min(this.width * 0.47, 250);
      const shake = age < 0.35 ? Math.sin(age * 90) * (0.35 - age) * 14 : 0;
      ctx.save();
      ctx.translate(this.width / 2 + inX + outX, this.height * 0.27 + shake);
      ctx.rotate(-0.05);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const h = small ? 40 : 46;
      ctx.beginPath();
      ctx.moveTo(-half + 16, -h);
      ctx.lineTo(half, -h);
      ctx.lineTo(half - 16, h);
      ctx.lineTo(-half, h);
      ctx.closePath();
      ctx.fillStyle = 'rgba(18, 14, 26, 0.86)';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = bn.color;
      ctx.stroke();
      const size = small ? 33 : 42;
      this.drawStamp(ctx, this.stamp(`${bn.icon} ${bn.title}`, size, FONT_KO, bn.color, 7), 0, -10);
      ctx.font = `800 ${small ? 16 : 18}px "Jua", sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(bn.sub, 0, h - 17);
      ctx.restore();
    }

    drawThreatMarks(ctx, state, t) {
      const w = state.worm;
      const list = [];
      if (state.feverTimer <= 0) {
        for (const rv of state.rivals) {
          if (!rv.alive || rv.far || rv.frozenTimer > 0 || rv.level < w.level) continue;
          const d = Math.hypot(rv.x - w.x, rv.z - w.z);
          if (d < (rv.hunter ? 90 : 38)) list.push({ x: rv.x, z: rv.z, d, icon: rv.hunter ? '👹' : '!' });
        }
      }
      const b = state.boss;
      if (b.alive && w.level < b.level) {
        const d = Math.hypot(b.x - w.x, b.z - w.z);
        if (d < 60) list.push({ x: b.x, z: b.z, d, icon: '👹' });
      }
      list.sort((p, q) => p.d - q.d);
      for (const m of list.slice(0, 3)) {
        const sc = this.worldToScreen(m.x, m.z, 0.6);
        const pad = 30;
        const top = Math.min(176, this.height * 0.3);
        const bottom = this.height - Math.min(156, this.height * 0.28);
        if (sc.x > 8 && sc.x < this.width - 8 && sc.y > 30 && sc.y < this.height - 30) continue;
        const y = Math.max(top, Math.min(bottom, sc.y));
        const rightPad = y < 340 ? 88 : pad;
        const x = Math.max(pad, Math.min(this.width - rightPad, sc.x));
        const r = 18 + Math.sin(t * 13) * 2.5;
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = '#FF2B40';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = m.icon === '!' ? '900 24px "Exo 2", "Jua", sans-serif' : '21px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(m.icon, 0, 1);
        ctx.restore();
      }
    }

    drawBiteFocus(ctx, f) {
      if (!f) return;
      const a = Math.max(0, f.life / f.maxLife);
      const sc = this.worldToScreen(f.wx, f.wz, 0.7);
      const far = Math.hypot(this.width, this.height);
      const g = this.glowCtx.createRadialGradient(sc.x, sc.y, 70, sc.x, sc.y, far * 0.62);
      g.addColorStop(0, 'rgba(24, 8, 40, 0)');
      g.addColorStop(1, `rgba(24, 8, 40, ${0.5 * a * Math.min(1, f.power)})`);
      this.glowUsed = true;
      this.glowCtx.fillStyle = g;
      this.glowCtx.fillRect(0, 0, this.width, this.height);
      ctx.save();
      ctx.translate(sc.x, sc.y);
      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 22; i++) {
        const ang = f.rot + (i / 22) * Math.PI * 2 + Math.sin(i * 7.3) * 0.1;
        const inner = 105 + (Math.sin(i * 12.9) * 0.5 + 0.5) * 95 + (1 - a) * 90;
        const half = 0.012 + (Math.sin(i * 5.1) * 0.5 + 0.5) * 0.016;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        ctx.lineTo(Math.cos(ang - half) * far, Math.sin(ang - half) * far);
        ctx.lineTo(Math.cos(ang + half) * far, Math.sin(ang + half) * far);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    jawSprite() {
      if (this.jawImg) return this.jawImg;
      const c = document.createElement('canvas');
      c.width = 260;
      c.height = 150;
      const ctx = c.getContext('2d');
      const S = 118;
      ctx.translate(130, 100);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#141018';
      ctx.lineWidth = 6.5;
      ctx.fillStyle = '#FFFFFF';
      const fangs = [[-0.78, 0.42, 0.26], [-0.42, 0.26, 0.16], [-0.14, 0.22, 0.14], [0.14, 0.22, 0.14], [0.42, 0.26, 0.16], [0.78, 0.42, 0.26]];
      for (const [fx, len, w] of fangs) {
        ctx.beginPath();
        ctx.moveTo(S * (fx - w * 0.55), -S * 0.16);
        ctx.lineTo(S * (fx + w * 0.55), -S * 0.16);
        ctx.lineTo(S * fx, S * len);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      this.jawImg = c;
      return c;
    }

    drawJawSnap(ctx, j) {
      const p = 1 - Math.max(0, j.life / j.maxLife);
      const sc = this.worldToScreen(j.wx, j.wz, 0.7);
      const S = 26 + Math.min(1.7, j.power) * 27;
      const close = Math.min(1, p / 0.3);
      const gap = p < 0.3 ? 1 - close * close : (p > 0.5 ? ((p - 0.5) / 0.5) * 0.7 : 0);
      const pop = (p < 0.3 ? 1.25 - close * 0.25 : 1 + Math.max(0, 0.42 - p) * 0.9) * (S / 120);
      const img = this.jawSprite();
      ctx.save();
      ctx.globalAlpha = p > 0.4 ? Math.max(0, 1 - (p - 0.4) / 0.25) : 1;
      ctx.translate(sc.x, sc.y);
      ctx.rotate(j.rot);
      ctx.scale(pop, pop);
      for (const flip of [1, -1]) {
        ctx.save();
        ctx.scale(1, flip);
        ctx.drawImage(img, -130 + (flip < 0 ? 17 : 0), -104 - gap * 114);
        ctx.restore();
      }
      ctx.restore();
    }

    renderFxOverlay(state, t) {
      const ctx = this.fxCtx;
      if (!ctx) return;
      ctx.clearRect(0, 0, this.width, this.height);
      if (this.glowUsed) this.glowCtx.clearRect(0, 0, this.width, this.height);
      this.glowUsed = false;
      const isLobby = state.mode === 'lobby';
      const isBossDuel = Boolean(state.bossPhase);
      const fever = state.feverTimer > 0;

      if (!isLobby) {
        this.drawSpeedLines(ctx, state, t);
        if (state.threat > 0.12 && !fever) {
          this.fillVignette(0.3, '255, 24, 48', state.threat * (0.2 + Math.sin(t * (7 + state.threat * 8)) * 0.12));
        }
        if (fever) {
          const c = new global.THREE.Color(RAINBOW[Math.floor(t * 6) % RAINBOW.length]);
          this.fillVignette(0.36, `${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}`, 0.5 + Math.sin(t * 12) * 0.12);
        }
        if (state.impactFlash > 0) this.fillVignette(0.24, '255, 244, 175', Math.min(0.5, state.impactFlash * 1.5));
        if (state.hurtFlash > 0) this.fillVignette(0.05, '255, 16, 40', Math.min(0.72, state.hurtFlash * 1.3));
      }

      const tr = state.thumbRing;
      if (state.mode === 'playing' && !isBossDuel && tr && tr.active) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(tr.originX, tr.originY, tr.maxR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
        ctx.beginPath();
        ctx.arc(tr.knobX, tr.knobY, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const playerHeadSc = this.worldToScreen(state.worm.x, state.worm.z, 0.65 * state.worm.bodyScale);
      for (const sck of state.suckChunks || []) {
        const prog = 1 - Math.max(0, sck.life / sck.maxLife);
        const ease = prog * prog;
        const startSc = this.worldToScreen(sck.sx, sck.sz, 0.6);
        const cx = startSc.x + (playerHeadSc.x - startSc.x) * ease;
        const cy = startSc.y + (playerHeadSc.y - startSc.y) * ease;
        const prevEase = Math.max(0, (prog - 0.16) * (prog - 0.16));
        const px = startSc.x + (playerHeadSc.x - startSc.x) * prevEase;
        const py = startSc.y + (playerHeadSc.y - startSc.y) * prevEase;
        const rad = Math.max(3, sck.size * (1 - prog * 0.55));

        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = rad * 1.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(cx, cy);
        ctx.stroke();

        ctx.fillStyle = sck.color;
        ctx.strokeStyle = '#16141A';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      for (const sw of state.shockwaves || []) {
        const prog = 1 - Math.max(0, sw.life / sw.maxLife);
        const easeOut = 1 - Math.pow(1 - prog, 2.4);
        const alpha = Math.max(0, 1 - prog);
        const sc = this.worldToScreen(sw.wx, sw.wz, 0.7);
        const r = sw.startR + (sw.maxR - sw.startR) * easeOut;

        ctx.save();
        ctx.translate(sc.x, sc.y);
        ctx.globalAlpha = alpha;

        if (sw.starburst && prog < 0.55) {
          const sbAlpha = (1 - prog / 0.55) * 0.92;
          ctx.save();
          ctx.globalAlpha = sbAlpha;
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#FFE066';
          ctx.lineWidth = 2.5;
          const spikes = 10;
          ctx.beginPath();
          for (let k = 0; k < spikes * 2; k++) {
            const ang = (k / (spikes * 2)) * Math.PI * 2 + sw.rot;
            const rr = k % 2 === 0 ? r * 1.18 : r * 0.42;
            const sx = Math.cos(ang) * rr;
            const sy = Math.sin(ang) * rr;
            if (k === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        ctx.globalAlpha = alpha * 0.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1.5, sw.lineWidth * 0.5 * (1 - prog * 0.6));
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      this.drawBiteFocus(ctx, state.biteFocus);
      for (const j of state.jawSnaps) this.drawJawSnap(ctx, j);

      for (const p of state.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        const at = this.worldToScreen(p.wx, p.wz, 0.7);
        if (p.shape === 'puff' || p.shape === 'circle') {
          ctx.globalAlpha = Math.min(1, alpha);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(at.x + p.ox, at.y + p.oy, p.shape === 'puff' ? p.size * (1 + (1 - alpha) * 0.75) : p.size, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        if (p.shape === 'drop') {
          const s = p.size * Math.min(1, alpha * 2.6);
          const fast = Math.min(1.1, Math.hypot(p.vx, p.vy) / 260);
          ctx.globalAlpha = 1;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(at.x + p.ox, at.y + p.oy, s * (1 + fast * 0.4), s, Math.atan2(p.vy, p.vx), 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(at.x + p.ox, at.y + p.oy);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1);
        } else if (p.shape === 'star') {
          ctx.strokeStyle = '#141418';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            const rr = k % 2 === 0 ? p.size * 1.55 : p.size * 0.52;
            if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      const drawSnakeLabel = (sx, sy, lvText, nameText, color, scale = 1) => {
        const f1 = 17 * scale;
        const f2 = 15.5 * scale;
        const cx = Math.max(38, Math.min(this.width - 38, sx));
        const cy = Math.max(76, Math.min(this.height - 26, sy - 27 * scale));
        if (nameText) this.drawStamp(ctx, this.stamp(nameText, 20, FONT_NUM, '#0D0B10', 5, '#FFFFFF'), cx, cy + f1 * 0.5, f2 / 20);
        this.drawStamp(ctx, this.stamp(lvText, 24, FONT_NUM, color, 6, '#FFFFFF'), cx, cy - f2 * 0.54, f1 / 24);
      };

      const fx = this.camFocus.x;
      const fz = this.camFocus.z;

      if (!isLobby && !isBossDuel) {
        for (const rv of state.rivals) {
          if (!rv.alive || rv.far || rv.baby) continue;
          const sc = this.worldToScreen(rv.x, rv.z, 1.55 * (rv.bodyScale || 1));
          if (sc.x < 18 || sc.x > this.width - 18 || sc.y < 64 || sc.y > this.height - 16) continue;
          if (sc.x < 145 && sc.y < 115) continue;
          if (sc.x > this.width - 195 && sc.y < 138) continue;
          const edible = rv.frozenTimer > 0 || rv.level < state.worm.level * (fever ? 2.2 : 1);
          const lblScale = Math.max(0.72, Math.min(1.12, 0.68 + (rv.bodyScale || 1) * 0.28));
          drawSnakeLabel(sc.x, sc.y, `Lv${rv.level}`, rv.name, edible ? '#0D0B10' : '#E3122B', lblScale);
          if (rv.mode === 'windup') {
            const jump = Math.abs(Math.sin(t * 15)) * 9;
            this.drawStamp(ctx, this.stamp('!', 46, FONT_NUM, '#FF1E2D', 9, '#FFFFFF'), sc.x, sc.y - 74 - jump);
          }
        }
      }

      if (state.boss && state.boss.alive) {
        const b = state.boss;
        const bdx = b.x - fx;
        const bdz = b.z - fz;
        if (isBossDuel ? state.duel.stage !== 'bite' : (bdx * bdx + bdz * bdz < (this.viewR + 10) ** 2)) {
          const sc = this.worldToScreen(b.x, b.z, 2.3 * (b.bodyScale || 2.1));
          if (sc.x > 0 && sc.x < this.width && sc.y > 40 && sc.y < this.height - 10) {
            const canEat = state.worm.level >= b.level;
            drawSnakeLabel(sc.x, sc.y, `Lv${b.level}`, isBossDuel ? '' : 'BOSS', canEat ? '#0D0B10' : '#E3122B', 1.24);
          }
        }
      }

      const pSc = this.worldToScreen(state.worm.x, state.worm.z, 1.7 * state.worm.bodyScale);
      if (state.mode !== 'gameover') {
        const lvPop = state.worm.lvPop || 0;
        if (!isBossDuel || state.duel.stage !== 'bite' || (state.duel.win && state.duel.t < 0.5)) {
          drawSnakeLabel(pSc.x, pSc.y - lvPop * 8 - (isBossDuel ? 26 : 0), `Lv${state.worm.level}`, 'Player', '#0D0B10', (isBossDuel ? 1.3 : 1.08) + lvPop * 0.5);
        }
      }

      if (isLobby && state.lobbyBonusPreview > 0) {
        ctx.save();
        const bob = Math.sin(t * 5) * 4;
        const bx = Math.min(this.width - 92, pSc.x + 54);
        ctx.font = '900 26px "Exo 2", "Jua", sans-serif';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#6B3D00';
        ctx.fillStyle = '#FFE03D';
        ctx.strokeText(`+${state.lobbyBonusPreview}`, bx, pSc.y + 6 + bob);
        ctx.fillText(`+${state.lobbyBonusPreview}`, bx, pSc.y + 6 + bob);
        ctx.restore();
      }

      for (const ft of state.floatingTexts) {
        const age = ft.maxLife - ft.life;
        const popScale = age < 0.12 ? (0.45 + (age / 0.12) * 0.78) : (age < 0.22 ? (1.23 - ((age - 0.12) / 0.1) * 0.23) : 1.0);
        ctx.globalAlpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.9));
        this.drawStamp(ctx, this.stamp(ft.text, 22, FONT_NUM, ft.color || '#FFFFFF', 5.4, '#141418'), ft.x, ft.y, (popScale * (ft.size || 18)) / 22);
      }
      ctx.globalAlpha = 1;

      for (const cc of state.chompCallouts || []) {
        const age = cc.maxLife - cc.life;
        const pop = age < 0.11
          ? (0.35 + (age / 0.11) * 0.92)
          : (age < 0.22 ? (1.27 - ((age - 0.11) / 0.11) * 0.27) : 1.0);
        const alpha = Math.min(1, (cc.life / cc.maxLife) * 2.2);

        const fontSize = Math.min(cc.size || 26, this.width < 420 ? 25 : 30);
        const main = this.stamp(cc.text, 28, FONT_NUM, cc.color || '#FFE03D', 9, '#140C1C');
        const k = fontSize / 28;
        const halfW = Math.min(this.width * 0.44, main.tw * k * 0.56 + 18);
        const cx = Math.max(halfW, Math.min(this.width - halfW, cc.x));
        const cy = Math.max(96, Math.min(this.height - 64, cc.y));
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(cx, cy);
        ctx.rotate(cc.rot || -0.1);
        ctx.scale(pop, pop);
        if (cc.subText) this.drawStamp(ctx, this.stamp(cc.subText, 15, FONT_NUM, '#FFFFFF', 5, '#140C1C'), 0, fontSize * 0.86);
        this.drawStamp(ctx, main, 0, 0, k);
        ctx.restore();
      }

      if (!isLobby && !isBossDuel && state.banner) this.drawEventBanner(ctx, state.banner);

      if (!isBossDuel && state.milestoneBanner && state.milestoneBanner.timer > 0) {
        this.drawMilestoneBanner(ctx, state.milestoneBanner);
      }

      if (!isLobby && !isBossDuel && state.boostAlarmTimer > 0) {
        this.drawBoostAlarmClock(ctx, state.boostAlarmTimer, t);
      }

      if (!isLobby && !isBossDuel && state.huntTimeLeft > 0 && state.huntTimeLeft <= 3.95) {
        const secs = Math.max(1, Math.ceil(state.huntTimeLeft));
        const txt = `00:0${secs}`;
        const pulse = 1 + Math.sin(t * 16) * 0.08;
        ctx.save();
        ctx.translate(this.width / 2, this.height * 0.25);
        ctx.scale(pulse, pulse);
        ctx.font = `900 ${this.width < 460 ? 48 : 58}px "Exo 2", "Jua", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#220006';
        ctx.strokeText(txt, 0, 0);
        ctx.fillStyle = '#FF1E2D';
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      }

      if (state.bossBannerTimer > 0) {
        const prog = 1 - Math.min(1, state.bossBannerTimer / 1.4);
        const slide = isBossDuel ? Math.max(0, 1 - prog / 0.22) ** 3 - Math.max(0, (prog - 0.82) / 0.18) ** 3 : 0;
        ctx.save();
        ctx.translate(this.width / 2 - slide * this.width, this.height * 0.54);
        ctx.font = `900 ${this.width < 460 ? 50 : 64}px "Exo 2", "Jua", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = state.bossBannerText || 'BOSS FIGHT';
        ctx.fillStyle = 'rgba(60, 44, 40, 0.34)';
        ctx.fillText(label, 0, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(label, 0, 0);
        ctx.restore();
      }


      if (state.duel && state.duel.fade > 0) {
        state.duel.fade -= 1 / 60;
        ctx.fillStyle = `rgba(12, 10, 16, ${Math.min(1, state.duel.fade * 2.4)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      if (state.winFlash > 0) this.drawWinFlash(ctx, state);
    }

    drawWinFlash(ctx, state) {
      state.winFlash = Math.min(1, state.winFlash + 1 / 60);
      const k = state.winFlash;
      const cx = this.width / 2;
      const cy = this.height * 0.52;
      const wash = ctx.createLinearGradient(0, 0, 0, this.height);
      wash.addColorStop(0, '#6A5CA6');
      wash.addColorStop(1, '#7F93DC');
      ctx.globalAlpha = Math.min(0.82, k * 2);
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, this.width, this.height);
      const R = this.width * Math.min(0.62, 0.1 + k * 0.9);
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5);
      glow.addColorStop(0, 'rgba(84, 238, 255, 0.85)');
      glow.addColorStop(1, 'rgba(84, 238, 255, 0)');
      ctx.globalAlpha = Math.min(1, k * 4) * Math.min(1, (1.25 - k) * 2);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(k * 0.35);
      ctx.fillStyle = '#5CF2FF';
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(-R * 0.045, 0);
        ctx.lineTo(-R * 0.13, -R);
        ctx.lineTo(R * 0.13, -R);
        ctx.lineTo(R * 0.045, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    drawMilestoneBanner(ctx, banner) {
      const progress = 1 - Math.min(1, banner.timer / 1.55);
      const pop = progress < 0.16 ? 0.35 + (progress / 0.16) * 0.78 : (progress > 0.8 ? 1 - (progress - 0.8) * 1.6 : 1.0);
      const alpha = progress > 0.8 ? Math.max(0, (1 - progress) * 5) : 1;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(this.width / 2, this.height * 0.33);
      ctx.rotate(-0.11);
      ctx.scale(pop, pop);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';

      const sz = this.width < 460 ? 54 : 70;
      ctx.transform(1, 0, -0.14, 1, 0, 0);
      ctx.font = `900 ${sz}px ${FONT_NUM}`;
      const big = (text, y, top, bottom) => {
        const paint = ctx.createLinearGradient(0, y - sz * 0.4, 0, y + sz * 0.4);
        paint.addColorStop(0, top);
        paint.addColorStop(1, bottom);
        ctx.lineWidth = 15;
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeText(text, 0, y);
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#17131F';
        ctx.strokeText(text, 0, y);
        ctx.fillStyle = paint;
        ctx.fillText(text, 0, y);
      };
      big(banner.line1, -sz * 0.46, '#B8FF5A', '#1FC23A');
      big(banner.line2, sz * 0.46, ...(banner.line2Color === '#FF4FD8' ? ['#FF9BEB', '#E22BC0'] : ['#7CE4FF', '#1E78F0']));
      ctx.restore();
    }

    drawBoostAlarmClock(ctx, timer, t) {
      const cx = this.width / 2;
      const cy = this.width < 460 ? 118 : 96;
      const secs = Math.max(1, Math.ceil(timer));
      const shake = Math.sin(t * 36) * 0.14;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(shake);

      ctx.fillStyle = '#FF592B';
      ctx.strokeStyle = '#18141E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-18, -22, 9, 0, Math.PI * 2);
      ctx.arc(18, -22, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#18141E';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, -11);
      ctx.moveTo(0, 0); ctx.lineTo(9, 4);
      ctx.stroke();

      ctx.rotate(-shake);
      roundRect(ctx, -48, 28, 96, 30, 10);
      ctx.fillStyle = 'rgba(20, 24, 34, 0.88)';
      ctx.fill();
      ctx.fillStyle = '#FFE066';
      ctx.font = '900 10px "Exo 2", "Jua", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BOOST CHANCE', 0, 39);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 15px "Exo 2", "Jua", sans-serif';
      ctx.fillText(String(secs), 0, 53);
      ctx.restore();
    }

    drawPortrait(canvas, look, pose, t = 0) {
      const THREE = global.THREE;
      if (!this.studio) {
        this.studio = { group: new THREE.Group(), cam: new THREE.PerspectiveCamera(20, 1, 1, 80), vis: null, key: '' };
        this.scene.add(this.studio.group);
      }
      const s = this.studio;
      const hatId = look.hatId || '';
      const key = `${look.pattern}|${look.headType || ''}|${look.colors.join()}|${look.spikeColor}`;
      if (s.key !== key) {
        if (s.vis) {
          s.group.remove(s.vis.group);
          s.vis.body.mesh.dispose();
          s.vis.body.outline.dispose();
          s.vis.auraPlane.material.dispose();
        }
        s.vis = this.createDragonSnakeVisual({
          colors: look.colors, pattern: look.pattern, spikeColor: look.spikeColor,
          isBoss: look.pattern === 'boss', headType: look.headType, withHats: true
        }, s.group);
        s.key = key;
      }
      const lie = pose === 'lie';
      const segments = [];
      let x = lie ? 3.8 : 0.85;
      let z = lie ? 0.2 : 1.05;
      let a = lie ? Math.PI : Math.PI + 0.65;
      const angle = a - Math.PI;
      const head = { x, z };
      for (let i = 0; i < (lie ? 28 : 20); i++) {
        a += lie ? Math.cos(t * 2.4 - i * 0.28) * 0.055 : 0.16;
        x += Math.cos(a) * (i ? 0.29 : 0.56);
        z += Math.sin(a) * (i ? 0.29 : 0.56);
        segments.push({ x, z });
      }
      const closed = Boolean(look.headType && look.headType !== 'shark');
      this.updateSnakeVisual(s.vis, { ...head, angle, bodyScale: 1, evoScale: 1.4, segments }, {
        colors: look.colors, t, rainbow: Boolean(look.rainbow), crown: hatId === 'crown', hatId, jaw: closed ? 0.0 : (lie ? 0.10 + Math.max(0, Math.sin(t * 2)) * 0.16 : 0.08), aura: 0, shield: false, frozen: false, tremble: false, lean: 0.2, dense: true
      });
      const W = Math.min(canvas.width, this.canvas.width);
      const H = Math.min(canvas.height, this.canvas.height);
      s.cam.aspect = canvas.width / canvas.height;
      s.cam.position.set(lie ? 2.2 : 4.2, lie ? 11.8 : 7.0, lie ? 14.0 : 11.4);
      s.cam.lookAt(lie ? 0.1 : 0.25, lie ? 0.42 : 0.58, lie ? 0.2 : 0.55);
      s.cam.fov = lie ? 18 : 15.5;
      s.cam.updateProjectionMatrix();

      const hidden = [this.stageGroup, this.splatterGroup, this.dynamicGroup].filter((g) => g.visible);
      for (const g of hidden) g.visible = false;
      s.group.visible = true;
      const R = this.renderer;
      const k = R.getPixelRatio();
      R.setViewport(0, 0, W / k, H / k);
      R.setScissor(0, 0, W / k, H / k);
      R.setScissorTest(true);
      R.render(this.scene, s.cam);
      R.setScissorTest(false);
      R.setViewport(0, 0, this.width, this.height);
      s.group.visible = false;
      for (const g of hidden) g.visible = true;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(this.canvas, 0, this.canvas.height - H, W, H, 0, 0, canvas.width, canvas.height);
    }
  }

  global.WormGame = global.WormGame || {};
  global.WormGame.GameRenderer3D = GameRenderer3D;
})(window);
