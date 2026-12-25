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

  const FONT_NUM = '"Arial Black", "Archivo Black", "Jua", Impact, sans-serif';
  const FONT_KO = '"Jua", "Arial Black", "Archivo Black", sans-serif';
  const NUMBER_TEXT = /^(Lv|\+)?[\d,]+$/;
  const NUMBER_GLYPHS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '+', 'Lv'];
  const JAW_HINGE = { y: 0.06, z: -0.42 };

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
    const out = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const total = list.reduce((n, g) => n + g.attributes[name].count, 0);
      const arr = new Float32Array(total * size);
      let at = 0;
      for (const g of list) {
        arr.set(g.attributes[name].array, at);
        at += g.attributes[name].array.length;
      }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    const index = [];
    let base = 0;
    for (const g of list) {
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

      this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xc4ccd8, 0.58);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xfffcf2, 0.52);
      this.sunLight.position.set(14, 42, 18);
      this.sunLight.castShadow = true;
      const phone = window.matchMedia?.('(pointer: coarse)').matches;
      this.sunLight.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
      this.sunLight.shadow.camera.near = 4;
      this.sunLight.shadow.camera.far = 110;
      this.sunLight.shadow.camera.left = -46;
      this.sunLight.shadow.camera.right = 46;
      this.sunLight.shadow.camera.top = 46;
      this.sunLight.shadow.camera.bottom = -46;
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
      const link = new THREE.SphereGeometry(0.5, 14, 10);
      this.geo.seg = bake(link, [0, 0, 0], [0, 0, 0], [1.16, 0.84, 1.38]);
      this.geo.segOutline = bake(link, [0, 0, 0], [0, 0, 0], [1.16, 0.84, 1.38], 1.085);
      const spike = (side, inflate) => bake(this.geo.cone, [0.36 * side, 0.34, -0.05], [-0.55, 0, -0.62 * side], [0.22, 0.52, 0.24], inflate);
      this.geo.spikes = mergeGeos([spike(-1, 1), spike(1, 1)]);
      this.geo.spikesOutline = mergeGeos([spike(-1, 1.12), spike(1, 1.12)]);
      this.headGeos = this.buildHeadGeos();

      this.outlineMat = new THREE.MeshBasicMaterial({ color: 0x16141d, side: THREE.BackSide });
      this.outlineInst = this.outlineMat.clone();
      this.shieldMat = new THREE.MeshBasicMaterial({ color: 0x4de2ff, transparent: true, opacity: 0.26, depthWrite: false });
      this.whiteColor = new THREE.Color(1, 1, 1);
      this.toonGradient = this.createToonGradientMap();
      this.matCache = new Map();
      this.texCache = new Map();

      this.plainInstMat = this.toonMat(0xffffff, { mapKey: 'plain_body' });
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
      this.smoothZoom = 1.0;
      this.fov = BASE_FOV;
      this.viewR = 34;
      this.arenaR = 800;
      this.speedLine = 0;
      this.lastRenderMs = 0;
      this.autoQuality = true;
      this.qualityStep = 0;
      this.shadowsOn = true;
      this.punch = 0;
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
      const key = `arena_v2_${world.id}`;
      if (this.texCache.has(key)) return this.texCache.get(key);
      const THREE = global.THREE;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');

      ctx.fillStyle = world.groundColor;
      ctx.fillRect(0, 0, 512, 512);

      if (world.water) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        for (let i = 0; i < 36; i++) {
          const sx = (i * 89 + 23) % 512;
          const sy = (i * 137 + 41) % 512;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 28 + (i % 4) * 9, 10 + (i % 3) * 4, (i % 5) * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.032)';
        for (let i = 0; i < 65; i++) {
          const sx = (i * 73 + 17) % 512;
          const sy = (i * 119 + 31) % 512;
          ctx.beginPath();
          ctx.arc(sx, sy, 3 + (i % 5) * 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
        for (let i = 0; i < 35; i++) {
          const sx = (i * 101 + 43) % 512;
          const sy = (i * 151 + 19) % 512;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.strokeStyle = world.gridLineColor || 'rgba(0, 0, 0, 0.07)';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, 509, 509);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(256, 0); ctx.lineTo(256, 512);
      ctx.moveTo(0, 256); ctx.lineTo(512, 256);
      ctx.stroke();

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 8;
      this.texCache.set(key, tex);
      return tex;
    }

    createSnakeSkinTexture(pattern, colors) {
      const key = `skin_${pattern}_${colors.join('_')}`;
      if (this.texCache.has(key)) return this.texCache.get(key);
      const THREE = global.THREE;
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');

      const c0 = colors[0] || '#E82348';
      const c1 = colors[1] || '#FFFFFF';
      const c2 = colors[2] || c1;

      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, 128, 128);

      if (pattern === 'diamond') {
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
        ctx.fillStyle = c2;
        for (let i = 0; i < 12; i++) {
          const sx = (i * 37 + 16) % 128;
          const sy = (i * 53 + 12) % 128;
          ctx.beginPath();
          ctx.arc(sx, sy, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = c1;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      } else if (pattern === 'crystal') {
        ctx.strokeStyle = c1;
        ctx.lineWidth = 4;
        for (let y = 0; y < 128; y += 32) {
          for (let x = 0; x < 128; x += 32) {
            ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? c0 : c1;
            ctx.beginPath();
            ctx.moveTo(x + 16, y);
            ctx.lineTo(x + 32, y + 16);
            ctx.lineTo(x + 16, y + 32);
            ctx.lineTo(x, y + 16);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(0, 14, 128, 18);
      } else if (pattern === 'armor') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = c1;
        ctx.fillRect(0, 12, 128, 16);
        ctx.fillRect(0, 76, 128, 16);
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 34, 120, 34);
      } else if (pattern === 'ribs') {
        ctx.fillStyle = c0;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = c2;
        ctx.fillRect(50, 0, 28, 128);
        ctx.fillStyle = c1;
        for (let y = 8; y < 128; y += 22) {
          ctx.fillRect(8, y, 112, 9);
        }
      } else if (pattern === 'angel') {
        const grd = ctx.createLinearGradient(0, 0, 128, 128);
        grd.addColorStop(0, c0);
        grd.addColorStop(0.5, c1);
        grd.addColorStop(1, c2);
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, 64); ctx.lineTo(64, 24); ctx.lineTo(128, 64);
        ctx.stroke();
      } else {
        ctx.fillStyle = c1;
        for (let y = 0; y < 128; y += 32) {
          ctx.beginPath();
          ctx.moveTo(16, y + 28);
          ctx.lineTo(64, y + 4);
          ctx.lineTo(112, y + 28);
          ctx.lineTo(64, y + 20);
          ctx.closePath();
          ctx.fill();
        }
      }

      const tex = new THREE.CanvasTexture(c);
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      this.texCache.set(key, tex);
      return tex;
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

    createSplatterTexture(variant) {
      const THREE = global.THREE;
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);

      ctx.fillStyle = '#FFFFFF';
      const cx = 128;
      const cy = 128;

      const blobCount = 7 + variant * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 46, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < blobCount; i++) {
        const a = (i / blobCount) * Math.PI * 2 + variant * 0.7;
        const dist = 22 + ((i * 19 + variant * 13) % 24);
        const r = 20 + ((i * 11 + variant * 7) % 18);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, r, 0, Math.PI * 2);
        ctx.fill();
      }

      const fingers = 5 + variant;
      for (let f = 0; f < fingers; f++) {
        const a = (f / fingers) * Math.PI * 2 + variant * 1.15;
        const reach = 64 + ((f * 23 + variant * 11) % 28);
        const tipR = 9 + ((f * 7) % 8);
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 10 + (f % 3) * 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
        ctx.lineTo(cx + Math.cos(a) * reach, cy + Math.sin(a) * reach);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * reach, cy + Math.sin(a) * reach, tipR, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let d = 0; d < 11; d++) {
        const a = (d / 11) * Math.PI * 2 + variant * 0.55;
        const dist = 84 + ((d * 29 + variant * 17) % 30);
        const dr = 4.5 + ((d * 9) % 8);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, dr, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(c);
      return tex;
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
      const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(0.35, 'rgba(255, 248, 195, 0.72)');
      g.addColorStop(0.68, 'rgba(130, 238, 255, 0.32)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      for (let i = 0; i < 10; i++) {
        ctx.save();
        ctx.translate(128, 128);
        ctx.rotate((i / 10) * Math.PI * 2);
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(118, 0);
        ctx.lineTo(0, 14);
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
      this.decorBatch = new InstBatch(this.stageGroup, this.geo.floor, new THREE.MeshBasicMaterial({ map: this.createDecorTexture(world.decorType), ...flat }), 420);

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
        const m = new THREE.Mesh(this.geo.floor, new THREE.MeshBasicMaterial({ map: this.splatterTextures[i % 3], opacity: 0, ...flat }));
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
        pellet: new InstBatch(this.dynamicGroup, this.geo.pellet, this.toonMat(0xffffff, { mapKey: 'inst' }), 560, { colored: true, outlineGeo: this.geo.orbOutline, outlineMat: this.outlineInst })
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
      const chance = { lily: 0.72, clouds: 0.62, lava: 0.6, candy: 0.6, crystal: 0.6, sunflower: 0.62, mushroom: 0.6, lemon: 0.55, planet: 0.42, doodle: 0.6, neon: 0.55 }[type] || 0.82;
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
          if (rnd() > chance) continue;
          const x = (ix + rnd()) * CELL;
          const z = (iz + rnd()) * CELL;
          if (Math.hypot(x, z) > limit) continue;
          const s = base * (0.7 + rnd() * 0.75);
          this.decorBatch.put(x, 0.018, z, rnd() * Math.PI * 2, s, 1, s);
        }
      }
      this.decorBatch.end();
    }

    buildHeadGeos() {
      const G = this.geo;
      const parts = { upSkin: [], upLine: [], white: [], roof: [], eye: [], pupil: [], fin: [], crown: [], crownLine: [], wing: [], gum: [], lowSkin: [], lowLine: [], tongue: [], throat: [], lick: [], lowTeeth: [] };
      const add = (key, line, thick, ...args) => {
        parts[key].push(bake(...args));
        if (line) parts[line].push(bake(...args, thick));
      };
      add('upSkin', 'upLine', 1.09, G.sphere, [0, 0.26, 0.1], [0, 0, 0], [1.24, 0.78, 1.54]);
      add('upSkin', 'upLine', 1.09, G.sphere, [0, 0.22, 0.85], [0, 0, 0], [0.96, 0.56, 1.15]);
      add('gum', null, 1, G.sphereLow, [0, -0.02, 0.6], [0, 0, 0], [1.06, 0.3, 1.66]);
      add('roof', null, 1, G.sphereLow, [0, -0.08, 0.6], [0, 0, 0], [0.88, 0.28, 1.44]);
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.42;
        const fang = Math.abs(i) === 2 ? 1.45 : 1;
        add('white', null, 1, G.cone, [Math.sin(a) * 0.44, -0.2 - (fang - 1) * 0.1, 0.62 + Math.cos(a) * 0.66], [Math.PI, 0, 0], [0.15 * fang, 0.28 * fang, 0.15 * fang]);
      }
      for (const s of [-1, 1]) {
        add('eye', 'upLine', 1.12, G.sphereLow, [0.44 * s, 0.44, 0.34], [0, 0.18 * s, 0], [0.32, 0.26, 0.42]);
        add('pupil', null, 1, G.sphereLow, [0.466 * s, 0.48, 0.44], [0, 0, 0], [0.18, 0.2, 0.24]);
        add('white', null, 1, G.sphereLow, [0.43 * s, 0.56, 0.46], [0, 0, 0], [0.08, 0.08, 0.08]);
        add('fin', 'upLine', 1.12, G.cone, [0.56 * s, 0.4, -0.42], [-0.95, 0, -0.58 * s], [0.36, 1.15, 0.24]);
        for (let f = 0; f < 3; f++) {
          add('wing', null, 1, G.cone, [s * (0.96 + f * 0.24), 0.5 - f * 0.03, -0.4 - f * 0.24], [-0.45, 0, -s * (1.2 + f * 0.16)], [0.32, 1.15 - f * 0.2, 0.14]);
        }
      }
      add('crown', 'crownLine', 1.1, G.cyl, [0, 0.62, -0.05], [0, 0, 0], [0.68, 0.24, 0.68]);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        add('crown', 'crownLine', 1.12, G.cone, [Math.cos(a) * 0.25, 0.87, -0.05 + Math.sin(a) * 0.25], [0, 0, 0], [0.2, 0.38, 0.2]);
      }
      add('lowSkin', 'lowLine', 1.08, G.sphere, [0, -0.16, 0.58], [0, 0, 0], [1.14, 0.36, 1.86]);
      add('tongue', null, 1, G.sphere, [0, -0.07, 0.58], [0, 0, 0], [0.96, 0.26, 1.62]);
      add('throat', null, 1, G.sphereLow, [0, 0.1, -0.06], [0, 0, 0], [0.84, 0.62, 0.62]);
      add('lick', null, 1, G.sphereLow, [0, 0.04, 0.62], [0, 0, 0], [0.4, 0.12, 1.02]);
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.4;
        add('lowTeeth', null, 1, G.cone, [Math.sin(a) * 0.45, 0.08, 0.6 + Math.cos(a) * 0.72], [0, 0, 0], [0.12, 0.22, 0.12]);
      }
      const out = {};
      for (const k of Object.keys(parts)) out[k] = mergeGeos(parts[k]).translate(0, -JAW_HINGE.y, -JAW_HINGE.z);
      return out;
    }

    createDragonSnakeVisual(opts) {
      const THREE = global.THREE;
      const H = this.headGeos;
      const g = new THREE.Group();
      const head = new THREE.Group();
      const upperJaw = new THREE.Group();
      const lowerJaw = new THREE.Group();
      upperJaw.position.set(0, JAW_HINGE.y, JAW_HINGE.z);
      lowerJaw.position.set(0, JAW_HINGE.y, JAW_HINGE.z);
      head.rotation.order = 'YXZ';
      head.add(upperJaw, lowerJaw);
      const add = (parent, geo, mat, shadow = false) => {
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = shadow;
        parent.add(m);
        return m;
      };
      const pattern = opts.pattern || 'spiky';
      const skinTex = this.createSnakeSkinTexture(pattern, opts.colors);
      const bodyMat = this.toonMat(0xffffff, { map: skinTex, mapKey: `s_${pattern}_${opts.colors.join('_')}` });
      const primaryMat = this.toonMat(opts.colors[0]);
      const mouthMat = this.toonMat(0xe81730, { emissive: 0x990014, emissiveIntensity: 0.28 });
      const whiteMat = this.toonMat(0xffffff);
      const hornMat = this.toonMat(opts.hornColor || '#FFD43B');

      let skinMeshes;
      let inner = [];
      const wings = pattern === 'angel' || opts.hasWings;
      const crown = new THREE.Group();
      if (opts.hero) {
        skinMeshes = [add(upperJaw, H.upSkin, primaryMat, true), add(lowerJaw, H.lowSkin, primaryMat)];
        add(upperJaw, H.roof, mouthMat);
        add(upperJaw, H.gum, this.toonMat(0xf06bb0));
        add(upperJaw, H.white, whiteMat);
        add(upperJaw, H.eye, this.toonMat(0xffe45e));
        add(upperJaw, H.pupil, this.toonMat(0x14131c));
        add(upperJaw, H.fin, this.toonMat(opts.spikeColor || '#FFFFFF'));
        if (wings) add(upperJaw, H.wing, this.toonMat(0xe8f9ff, { emissive: 0x99dcff, emissiveIntensity: 0.28 }));
        add(lowerJaw, H.tongue, mouthMat);
        inner = [add(lowerJaw, H.throat, this.toonMat(0x5c0010)), add(lowerJaw, H.lick, this.toonMat(0xff8fb8))];
        add(lowerJaw, H.lowTeeth, whiteMat);
      } else {
        const key = `${opts.colors[0]}_${opts.spikeColor}_${wings}`;
        if (!this.headCache.has(key)) {
          const fin = opts.spikeColor || '#FFFFFF';
          const up = [[H.upSkin, opts.colors[0]], [H.roof, '#F0223A'], [H.white, '#FFFFFF'], [H.eye, '#FFE45E'], [H.pupil, '#14131C'], [H.fin, fin]];
          if (wings) up.push([H.wing, '#E8F9FF']);
          this.headCache.set(key, {
            up: mergeColored(up),
            low: mergeColored([[H.lowSkin, opts.colors[0]], [H.tongue, '#F0223A'], [H.throat, '#5C0010'], [H.lick, '#FF8FB8'], [H.lowTeeth, '#FFFFFF']])
          });
        }
        const geo = this.headCache.get(key);
        skinMeshes = [add(upperJaw, geo.up, this.paintMat(), true), add(lowerJaw, geo.low, this.paintMat())];
      }
      add(upperJaw, H.upLine, this.outlineMat);
      add(lowerJaw, H.lowLine, this.outlineMat);
      add(crown, H.crown, hornMat);
      add(crown, H.crownLine, this.outlineMat);
      upperJaw.add(crown);

      const auraPlane = add(head, this.geo.floor, new THREE.MeshBasicMaterial({ map: this.createAuraTexture(), transparent: true, opacity: 0.9, depthWrite: false }));
      auraPlane.position.set(0, 0.08, 0.32);
      auraPlane.visible = false;
      let shieldDome = null;
      if (opts.hero) {
        shieldDome = add(head, this.geo.sphere, this.shieldMat);
        shieldDome.position.set(0, 0.3, 0.15);
        shieldDome.visible = false;
      }
      g.add(head);

      const body = new InstBatch(g, this.geo.seg, bodyMat, 48, { colored: true, castShadow: true, receiveShadow: true, outlineGeo: this.geo.segOutline, outlineMat: this.outlineInst });
      const spiky = pattern === 'spiky' || pattern === 'angel' || pattern === 'rainbow';
      const spikes = spiky ? new InstBatch(g, this.geo.spikes, this.toonMat(opts.spikeColor || '#FFFFFF', { mapKey: 'inst' }), 24, { outlineGeo: this.geo.spikesOutline, outlineMat: this.outlineInst }) : null;
      this.dynamicGroup.add(g);
      return { group: g, head, upperJaw, lowerJaw, inner, hero: Boolean(opts.hero), skinMeshes, crown, auraPlane, shieldDome, bodyMat, body, spikes, painted: 'white' };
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
      const { colors, t, rainbow, crown, jaw, aura, shield, frozen, tremble } = look;
      const sc = data.bodyScale || 1.0;
      const swell = data.chompSwell || 0;
      const maw = data.maw || 0;
      const open = Math.max(0, Math.min(1.2, jaw));
      const puff = data.duel ? 0.3 : 1;
      const headScale = sc * (1 + swell * 0.6 * puff) * (1 + Math.min(maw, 1.2) * 0.5 * puff) * (tremble ? 1.12 : 1);
      vis.group.visible = true;
      const jitter = tremble ? Math.sin(t * 70) * 0.14 : 0;
      vis.head.position.set(data.x + jitter, (0.48 + open * 0.16) * headScale, data.z);
      const sq = data.squash || 0;
      vis.head.scale.set(headScale * (1 + sq * 0.5), headScale * (1 - sq * 0.3), headScale * (1 - sq * 0.42));
      vis.head.visible = true;
      const sideways = Math.cos(data.angle);
      const away = Math.max(0, -Math.sin(data.angle));
      const show = Math.max(0, open - 0.25);
      vis.head.rotation.y = Math.atan2(Math.cos(data.angle), Math.sin(data.angle)) - (sideways >= 0 ? -1 : 1) * away * show * 0.7;
      vis.head.rotation.z = -sideways * show * 0.75;

      let skinMat;
      if (!vis.hero) skinMat = this.paintMat(frozen ? 'ice' : (tremble ? 'rage' : (look.hot ? 'hot' : 'base')));
      else if (frozen) skinMat = this.toonMat(0x74e8ff, { emissive: 0x33c2ff, emissiveIntensity: 0.45 });
      else if (tremble) skinMat = this.toonMat(0xff3b3b, { emissive: 0xff0000, emissiveIntensity: 0.35 });
      else if (look.hot) skinMat = this.toonMat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
      else if (swell > 0.55) skinMat = this.toonMat(colors[0], { emissive: 0xffd0a0, emissiveIntensity: 0.14 });
      else if (rainbow) skinMat = this.toonMat(RAINBOW[Math.floor(t * 7) % RAINBOW.length]);
      else skinMat = this.toonMat(colors[0]);
      for (const m of vis.skinMeshes) m.material = skinMat;

      vis.upperJaw.rotation.x = -0.02 - open * (data.duel ? 0.8 : 1.18);
      vis.lowerJaw.rotation.x = 0.02 + open * 0.2;
      for (const m of vis.inner) m.visible = open > 0.12;
      vis.crown.visible = Boolean(crown);

      vis.auraPlane.visible = aura > 0.05 || swell > 0.08;
      if (vis.auraPlane.visible) {
        const boostPulse = maw > 0.5 ? Math.min(0.3, aura) : Math.max(aura, swell * 0.8);
        const pulse = (0.88 + Math.sin(t * 20) * 0.14) * (2.6 + boostPulse * 1.85);
        vis.auraPlane.scale.set(pulse, 1, pulse);
        vis.auraPlane.rotation.y = t * 3.6;
        vis.auraPlane.material.opacity = Math.min(0.96, 0.45 + boostPulse * 0.5) * (maw > 0.5 ? 0.45 : 1);
      }
      if (vis.shieldDome) vis.shieldDome.visible = Boolean(shield);
      if (shield && vis.shieldDome) {
        const sp = 1 + Math.sin(t * 8) * 0.05;
        vis.shieldDome.scale.set(2.35 * sp, 1.5 * sp, 2.55 * sp);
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
      if (vis.spikes) vis.spikes.begin();
      const shift = Math.floor(t * 9);
      for (let i = 0; i < segs.length && i < 48; i++) {
        const p = segs[i];
        const prev = i === 0 ? data : segs[i - 1];
        const frac = i / Math.max(8, segs.length);
        const taper = frac > 0.72 ? Math.max(0.28, 1 - ((frac - 0.72) / 0.28) * 0.72) : 0.98 - frac * 0.12;
        let bulge = 1;
        for (const gw of gulps) {
          const dist = i - gw.pos;
          if (Math.abs(dist) < 4.5) bulge += Math.exp(-dist * dist * 0.32) * 0.74 * gw.power;
        }
        const s = sc * taper;
        const yaw = Math.atan2(prev.x - p.x, prev.z - p.z);
        const y = 0.36 * s * (1 + (bulge - 1) * 0.4);
        const sy = s * (1 + (bulge - 1) * 0.75);
        let color = null;
        if (repaint) color = paint === 'white' || paint === 'hot' ? this.whiteColor : (paint === 'ice' ? linearColor('#74E8FF') : linearColor(RAINBOW[(i + 600 - shift % 600) % RAINBOW.length]));
        vis.body.put(p.x, y, p.z, yaw, s * bulge, sy, s, color);
        if (vis.spikes && i % 2 === 0) vis.spikes.put(p.x, y, p.z, yaw, s * bulge, sy, s);
      }
      if (repaint && paint !== 'rainbow') {
        const c = paint === 'ice' ? linearColor('#74E8FF') : this.whiteColor;
        const arr = vis.body.mesh.instanceColor.array;
        for (let i = vis.body.n; i < 48; i++) {
          arr[i * 3] = c.r;
          arr[i * 3 + 1] = c.g;
          arr[i * 3 + 2] = c.b;
        }
      }
      vis.body.end();
      if (vis.spikes) vis.spikes.end();
    }

    paintMat(mode = 'base') {
      const [tint, glow, power] = { base: [0xffffff, 0x000000, 0], ice: [0x9ceeff, 0x33c2ff, 0.45], rage: [0xff8a8a, 0xff0000, 0.4], hot: [0xffffff, 0xffffff, 0.75] }[mode];
      return this.toonMat(tint, { emissive: glow, emissiveIntensity: power, vertexColors: true, mapKey: `paint_${mode}` });
    }

    drawSwallowed(vis, d, t) {
      if (!d.snapped) {
        this.updateSnakeVisual(vis, d, { colors: d.colors, t, rainbow: false, crown: false, jaw: 0.5, aura: 0, shield: false, frozen: false, tremble: false, hot: true });
        return;
      }
      vis.group.visible = true;
      vis.head.visible = false;
      if (vis.painted !== 'white') {
        vis.body.mesh.material = vis.bodyMat;
        vis.body.mesh.instanceColor.array.fill(1);
        vis.painted = 'white';
      }
      vis.body.begin();
      for (const b of d.balls) {
        if (b.gone) continue;
        const s = d.bodyScale * 1.42 * b.s;
        vis.body.put(b.x, 0.45 * s + b.y, b.z, b.yaw + t * 5, s * 0.96, s * 1.25, s * 0.84, this.whiteColor);
      }
      vis.body.end();
      if (vis.spikes) {
        vis.spikes.begin();
        vis.spikes.end();
      }
    }

    acquireRivalVisual(rv) {
      const pool = this.visPool.get(rv.styleKey);
      if (pool && pool.length) return pool.pop();
      return this.createDragonSnakeVisual({ colors: rv.colors, pattern: rv.pattern, spikeColor: rv.spikeColor });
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
      this.syncItems(state, t, near, seeR);

      for (const rv of state.rivals) {
        const show = rv.alive && !rv.far && !isBossDuel && near(rv, seeR + 26);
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
      if (b && (isBossDuel || near(b, seeR + 48))) {
        if (!this.bossVisual) {
          this.bossVisual = this.createDragonSnakeVisual({ colors: b.colors, pattern: b.pattern, spikeColor: b.colors[2], hasWings: b.pattern === 'angel' });
        }
        if (b.boss) this.drawSwallowed(this.bossVisual, b, t);
        else this.updateSnakeVisual(this.bossVisual, b, {
          colors: b.colors, t, rainbow: false, crown: true,
          jaw: isBossDuel ? 0.4 + Math.abs(Math.sin(t * 7)) * 0.4 : 0.2,
          aura: isBossDuel ? 0.95 : 0.35, shield: false, frozen: false, tremble: isBossDuel && b.roarTimer < 0.35
        });
      } else if (this.bossVisual) {
        this.bossVisual.group.visible = false;
      }

      this.syncPlayer(state, t, isBossDuel, isLobby, fever);
      this.updateCamera(state, t, dt, nowMs, isBossDuel, isLobby, fever);
      this.renderer.render(this.scene, this.camera);
      this.renderFxOverlay(state, t);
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
          const vis = this.createDragonSnakeVisual({ colors: rv.colors, pattern: rv.pattern, spikeColor: rv.spikeColor });
          vis.group.visible = false;
          if (vis.bodyMat.map) this.renderer.initTexture(vis.bodyMat.map);
          this.visPool.set(rv.styleKey, [...pool, vis]);
        });
      }
      this.warm.push(() => this.renderer.compile(this.scene, this.camera));
      if (this.warmScreen) this.warm.push(...this.warmScreen);
    }

    warmStep() {
      if (this.warm.length) this.warm.shift()();
      else if (!this.sheetQueue && (!document.fonts || document.fonts.status === 'loaded')) this.planWordSheet();
      else if (this.sheetQueue && this.sheetQueue.length) this.sheetQueue.shift()();
    }

    planWordSheet() {
      const words = global.WormGame.WARM_WORDS;
      const list = [
        ...words.callouts.map(([s, c]) => [s, 28, FONT_NUM, c, 9, '#140C1C']),
        ...words.floats.map(([s, c]) => [s, 22, FONT_NUM, c, 5.4, '#141418']),
        ...words.banners.map(([s, c]) => [s, this.width < 460 ? 33 : 42, FONT_KO, c, 7, '#141018']),
        ...words.names.map((s) => [s, 20, FONT_KO, '#FFFFFF', 6, '#111116']),
        ...words.names.map((s) => [`${s} 삼킴!`, 15, FONT_NUM, '#FFFFFF', 5, '#140C1C']),
        ...[3, 2, 1, 0].map((n) => [`방어막 ${n}개 남음`, 15, FONT_NUM, '#FFFFFF', 5, '#140C1C']),
        ['!', 46, FONT_NUM, '#FF1E2D', 9, '#FFFFFF'], ['콤보', 21, FONT_KO, '#FFFFFF', 6, '#141018']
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
      for (const [size, lw, stroke, colors] of [[24, 7, '#111116', ['#8DFF7A', '#FF5E74', '#FFFFFF', '#FFE03D']], [22, 5.4, '#141418', ['#FFFFFF', '#FFE066']], [54, 11, '#141018', ['#40E84B', '#FFB703', '#FF4FD8', '#FF3B5C']]]) {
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
      const stage = state.stage;
      const close = hidden ? [] : stage.zones.filter((zn) => Math.hypot(zn.x - fx, zn.z - fz) < zn.r + seeR).slice(0, this.zoneMeshes.length);
      this.zoneMeshes.forEach((m, i) => {
        const zn = close[i];
        m.visible = Boolean(zn);
        if (!zn) return;
        const tex = this.createZoneTexture(zn.type);
        if (m.material.map !== tex) {
          m.material.map = tex;
          m.material.needsUpdate = true;
        }
        const s = zn.r * 2.2 * (1 + Math.sin(t * 2.4) * 0.015);
        m.position.x = zn.x;
        m.position.z = zn.z;
        m.scale.set(s, 1, s);
        m.rotation.y = t * 0.12;
      });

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
        mesh.material.opacity = Math.min(0.84, (sp.life / sp.maxLife) * 1.4);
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

    pelletColor(css) {
      const key = `bright_${css}`;
      if (!linearCache.has(key)) linearCache.set(key, linearColor(css).clone().multiplyScalar(1.75));
      return linearCache.get(key);
    }

    syncItems(state, t, near, seeR) {
      for (const k of Object.keys(this.foodBatches)) this.foodBatches[k].begin();
      for (const f of state.foods) {
        if (!near(f, seeR)) continue;
        const y = (f.mega ? 0.65 : 0.38) + Math.sin(t * 4.2 + f.id) * 0.06;
        const yaw = t * 1.6 + f.id;
        if (f.kind === 'pellet') {
          this.foodBatches.pellet.put(f.x, y, f.z, 0, 0.72, 0.72, 0.72, this.pelletColor(f.color));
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
      const skinKey = `${skin.id}_${state.hatId}`;
      if (!this.playerVisual || this.playerSkinKey !== skinKey) {
        if (this.playerVisual) this.dynamicGroup.remove(this.playerVisual.group);
        this.playerSkinKey = skinKey;
        this.playerVisual = this.createDragonSnakeVisual({
          colors: skin.colors, pattern: skin.pattern, spikeColor: skin.spikeColor, hornColor: skin.hornColor, hasWings: state.hatId === 'wings', hero: true
        });
      }
      const fast = state.boosting || state.speedPadTimer > 0;
      this.updateSnakeVisual(this.playerVisual, w, {
        colors: skin.colors, t, rainbow: Boolean(skin.rainbow) || fever,
        crown: state.hatId === 'crown' || state.hatId === 'royal' || state.rankInfo.rank === 1,
        jaw: w.jaw || 0,
        duel: isBossDuel,
        aura: fever ? 1.5 : (isBossDuel ? 1 : ((fast || state.magnetBoostTimer > 0) ? 0.95 : (w.eatGlowTimer > 0 ? 0.78 : 0.25))),
        shield: state.shieldTimer > 0 && !isLobby && !isBossDuel, frozen: false, tremble: false
      });
      const blink = state.blinkInvincible && state.invincibleTimer > 0 && Math.floor(t * 14) % 2 === 0;
      this.playerVisual.group.visible = !blink;
    }

    updateCamera(state, t, dt, nowMs, isBossDuel, isLobby, fever) {
      const w = state.worm;
      const portrait = this.camera.aspect < 0.9;
      const ease = (rate) => 1 - Math.exp(-rate * dt);
      const punchGoal = state.camPunch || 0;
      this.punch += (punchGoal - this.punch) * ease(punchGoal > this.punch ? 38 : 60);
      this.smoothZoom += ((state.worldZoom || 1) - this.smoothZoom) * ease(3.7);
      const fast = state.boosting || state.speedPadTimer > 0;
      const pos = this.camTarget;
      const look = this.lookTarget;
      let rate = 16;

      if (isLobby) {
        this.camFocus.x += (0 - this.camFocus.x) * ease(9);
        this.camFocus.z += (0.8 - this.camFocus.z) * ease(9);
        const d = portrait ? 23 : 17.5;
        pos.set(this.camFocus.x, d * 0.94, this.camFocus.z + d * 0.34);
        look.set(this.camFocus.x, 0, this.camFocus.z);
      } else if (isBossDuel) {
        const b = state.boss;
        const push = (state.bossClashProgress || 0) * 3.5 + this.punch * 1.6;
        const sway = Math.sin(t * 0.8) * 2.2;
        const back = state.mode === 'playing' ? 0 : 1;
        pos.set(w.x + sway + back * 6, (portrait ? 10.2 : 8.4) - push * 0.35 + back * 9, w.z + (portrait ? 19.5 : 16.5) - push + back * 8);
        look.set(w.x * 0.42 + b.x * 0.58, 1.1, w.z * 0.42 + b.z * 0.58);
        this.camFocus.set(look.x, 0, look.z);
        rate = 5.5;
      } else {
        const lead = Math.min(1.7, (w.speedNow || 0) / Math.max(1, state.stage.baseSpeed));
        const aheadX = Math.cos(w.angle) * lead * (portrait ? 1.5 : 3.4);
        const aheadZ = Math.sin(w.angle) * lead * (portrait ? 4.2 : 2.4);
        this.camFocus.x += (w.x + aheadX - this.camFocus.x) * ease(9);
        this.camFocus.z += (w.z + aheadZ - this.camFocus.z) * ease(9);
        const base = (this.cameraMode === 'angled' ? 31 : 36) * (portrait ? 1.36 : 1.02);
        const dist = base * this.smoothZoom * (1 + Math.max(0, w.bodyScale - 1) * 0.34);
        const halfH = dist * Math.tan((BASE_FOV * Math.PI) / 360);
        this.viewR = Math.hypot(halfH * 1.1, halfH * this.camera.aspect) * 1.12 + 3;
        const d = dist * (1 - this.punch * 0.15 + (state.camKick || 0) * 0.03);
        const pitch = ((this.cameraMode === 'angled' ? 62 : 78) * Math.PI) / 180;
        pos.set(this.camFocus.x, d * Math.sin(pitch), this.camFocus.z + d * Math.cos(pitch));
        look.set(this.camFocus.x, 0, this.camFocus.z);
      }
      this.camPosSmooth.lerp(pos, ease(rate));
      this.camLookSmooth.lerp(look, ease(rate));

      const fovGoal = BASE_FOV + (isLobby ? 0 : (fast ? 8 : 0) + (fever ? 5 : 0) + (isBossDuel ? 4 : 0));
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
      const fast = state.boosting || state.speedPadTimer > 0;
      const goal = state.mode !== 'playing' || state.bossPhase ? 0 : (fast ? 1 : (state.feverTimer > 0 ? 0.55 : 0));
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

    drawCombo(ctx, state, t) {
      if (state.comboCount < 2) return;
      const c = state.comboCount;
      const color = c >= 7 ? '#FF3B5C' : (c >= 4 ? '#FF4FD8' : (c >= 3 ? '#FFB703' : '#40E84B'));
      const k = Math.max(0, state.comboTimer / 3.2);
      const pop = 1 + Math.max(0, k - 0.88) * 4.5;
      const wob = c >= 4 ? Math.sin(t * 24) * 0.03 : 0;
      ctx.save();
      ctx.translate(16, 196);
      ctx.rotate(-0.08 + wob);
      ctx.scale(pop, pop);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const size = Math.min(54, 36 + c * 2);
      const num = this.stamp(String(c), 54, FONT_NUM, color, 11);
      const nk = size / 54;
      this.drawStamp(ctx, num, (num.tw / 2) * nk, 0, nk);
      const ko = this.stamp('콤보', 21, FONT_KO, '#FFFFFF', 6);
      this.drawStamp(ctx, ko, num.tw * nk + 6 + ko.tw / 2, 5);
      roundRect(ctx, 0, size * 0.56, 92, 8, 4);
      ctx.fillStyle = 'rgba(16, 12, 22, 0.7)';
      ctx.fill();
      roundRect(ctx, 1.5, size * 0.56 + 1.5, Math.max(4, 89 * k), 5, 2.5);
      ctx.fillStyle = color;
      ctx.fill();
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
        ctx.font = m.icon === '!' ? '900 24px "Arial Black", "Archivo Black", sans-serif' : '21px sans-serif';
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
      const S = 120;
      ctx.translate(130, 104);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#16141A';
      ctx.lineWidth = 7;
      ctx.fillStyle = '#FFFFFF';
      const tw = (S * 1.8) / 6;
      for (let i = 0; i < 6; i++) {
        const x = -S * 0.9 + i * tw;
        ctx.beginPath();
        ctx.moveTo(x, -S * 0.2);
        ctx.lineTo(x + tw, -S * 0.2);
        ctx.lineTo(x + tw / 2, S * 0.24 * (i === 0 || i === 5 ? 1.35 : 1));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#FF3355';
      ctx.beginPath();
      ctx.moveTo(-S, -S * 0.16);
      ctx.quadraticCurveTo(-S * 0.95, -S * 0.72, 0, -S * 0.74);
      ctx.quadraticCurveTo(S * 0.95, -S * 0.72, S, -S * 0.16);
      ctx.quadraticCurveTo(0, -S * 0.3, -S, -S * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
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
          this.fillVignette(0.3, '255, 24, 48', state.threat * (0.42 + Math.sin(t * (7 + state.threat * 8)) * 0.12));
        }
        if (fever) {
          const c = new global.THREE.Color(RAINBOW[Math.floor(t * 6) % RAINBOW.length]);
          this.fillVignette(0.36, `${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}`, 0.5 + Math.sin(t * 12) * 0.12);
        }
        if (isBossDuel && state.mode === 'playing') this.fillVignette(0.4, '40, 0, 24', 0.34 + state.bossClashProgress * 0.2);
        if (state.impactFlash > 0) this.fillVignette(0.24, '255, 244, 175', Math.min(0.5, state.impactFlash * 1.5));
        if (state.hurtFlash > 0) this.fillVignette(0.05, '255, 16, 40', Math.min(0.72, state.hurtFlash * 1.3));
      }

      const tr = state.thumbRing;
      if (state.mode === 'playing' && !isBossDuel && tr && tr.active) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(tr.originX, tr.originY, tr.maxR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(tr.knobX, tr.knobY, 15, 0, Math.PI * 2);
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

        ctx.strokeStyle = sw.color || '#FFFFFF';
        ctx.lineWidth = Math.max(2, sw.lineWidth * (1 - prog * 0.65));
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1.5, sw.lineWidth * 0.45 * (1 - prog * 0.6));
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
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
        const f2 = 14 * scale;
        const cx = Math.max(38, Math.min(this.width - 38, sx));
        const cy = Math.max(76, Math.min(this.height - 26, sy - 27 * scale));
        if (nameText) this.drawStamp(ctx, this.stamp(nameText, 20, FONT_KO, '#FFFFFF', 6, '#111116'), cx, cy + f1 * 0.44, f2 / 20);
        this.drawStamp(ctx, this.stamp(lvText, 24, FONT_NUM, color, 7, '#111116'), cx, cy - f2 * 0.52, f1 / 24);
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
          drawSnakeLabel(sc.x, sc.y, `Lv${rv.level}`, rv.name, edible ? '#8DFF7A' : '#FF5E74', lblScale);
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
        if (isBossDuel || (bdx * bdx + bdz * bdz < (this.viewR + 10) ** 2)) {
          const sc = this.worldToScreen(b.x, b.z, 2.3 * (b.bodyScale || 2.1));
          if (sc.x > 0 && sc.x < this.width && sc.y > 40 && sc.y < this.height - 10) {
            const canEat = state.worm.level >= b.level;
            drawSnakeLabel(sc.x, sc.y, `Lv${b.level}`, isBossDuel ? b.name : 'BOSS', canEat ? '#8DFF7A' : '#FF5E74', 1.24);
          }
        }
      }

      if (!isLobby && !isBossDuel && state.mode === 'playing') this.drawThreatMarks(ctx, state, t);

      const pSc = this.worldToScreen(state.worm.x, state.worm.z, 1.7 * state.worm.bodyScale);
      const lvPop = state.worm.lvPop || 0;
      drawSnakeLabel(pSc.x, pSc.y - lvPop * 8, `Lv${state.worm.level}`, 'Player', lvPop > 0.35 ? '#FFE03D' : '#FFFFFF', 1.08 + lvPop * 0.5);

      if (isLobby && state.lobbyBonusPreview > 0) {
        ctx.save();
        const bob = Math.sin(t * 5) * 4;
        const bx = Math.min(this.width - 92, pSc.x + 54);
        ctx.font = '900 26px "Arial Black", "Archivo Black", "Jua", sans-serif';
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

      if (!isLobby && !isBossDuel && state.mode === 'playing') this.drawCombo(ctx, state, t);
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
        ctx.font = `900 ${this.width < 460 ? 48 : 58}px "Arial Black", "Archivo Black", Impact, sans-serif`;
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
        ctx.save();
        const prog = 1 - Math.min(1, state.bossBannerTimer / 1.4);
        const sc = prog < 0.2 ? 0.5 + (prog / 0.2) * 0.6 : 1.0;
        ctx.translate(this.width / 2, this.height * 0.44);
        ctx.scale(sc, sc);
        ctx.font = `900 ${this.width < 460 ? 38 : 52}px "Arial Black", "Archivo Black", Impact, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#141418';
        const label = state.bossBannerText || 'BOSS FIGHT';
        ctx.strokeText(label, 0, 0);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(label, 0, 0);
        ctx.restore();
      }

      if (isBossDuel && state.boss && state.boss.alive && state.mode === 'playing') {
        const bw = Math.min(280, this.width - 48);
        const bx = (this.width - bw) / 2;
        const by = this.height - 92;
        ctx.save();
        roundRect(ctx, bx, by, bw, 20, 10);
        ctx.fillStyle = 'rgba(20, 24, 34, 0.78)';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const pct = Math.max(0.05, Math.min(1, state.bossClashProgress || 0));
        roundRect(ctx, bx + 3, by + 3, (bw - 6) * pct, 14, 7);
        ctx.fillStyle = pct > 0.75 ? RAINBOW[Math.floor(t * 12) % RAINBOW.length] : (pct > 0.4 ? '#FFD43B' : '#40E84B');
        ctx.fill();

        const pulse = Math.sin(t * 14) * 3;
        ctx.font = '900 18px "Jua", "Arial Black", "Archivo Black", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#121216';
        const hint = pct > 0.75 ? '마지막 한 입!! 🔥🔥' : '화면을 연타해서 보스를 삼키세요! 💥';
        ctx.strokeText(hint, this.width / 2, by - 16 + pulse);
        ctx.fillStyle = '#FFE066';
        ctx.fillText(hint, this.width / 2, by - 16 + pulse);
        ctx.restore();
      }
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

      ctx.fillStyle = 'rgba(255, 224, 102, 0.48)';
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(135, 0);
        ctx.lineTo(0, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const sz = this.width < 460 ? 42 : 56;
      ctx.font = `900 ${sz}px "Arial Black", "Archivo Black", Impact, "Jua", sans-serif`;

      ctx.lineWidth = 10;
      ctx.strokeStyle = '#101812';
      ctx.strokeText(banner.line1, 0, -sz * 0.46);
      ctx.fillStyle = '#40E84B';
      ctx.fillText(banner.line1, 0, -sz * 0.46);

      ctx.strokeStyle = '#140B24';
      ctx.strokeText(banner.line2, 0, sz * 0.46);
      ctx.fillStyle = banner.line2Color || '#33B5FF';
      ctx.fillText(banner.line2, 0, sz * 0.46);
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
      ctx.font = '900 10px "Arial Black", "Archivo Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BOOST CHANCE', 0, 39);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 15px "Arial Black", "Archivo Black", sans-serif';
      ctx.fillText(String(secs), 0, 53);
      ctx.restore();
    }

    drawDragonPreview2D(ctx, w, h, skin, t) {
      ctx.clearRect(0, 0, w, h);
      const count = 9;
      for (let i = count - 1; i >= 0; i--) {
        const px = w * 0.66 - i * 20;
        const py = h * 0.56 + Math.sin(t * 4.5 - i * 0.65) * 7;
        const r = i === 0 ? 24 : 20 * (1 - i * 0.055);

        const col = skin.rainbow
          ? skin.colors[(i + Math.floor(t * 3.5)) % skin.colors.length]
          : skin.colors[i % Math.min(2, skin.colors.length)];

        ctx.fillStyle = skin.spikeColor || '#FFFFFF';
        ctx.strokeStyle = '#16141A';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px - 6, py - r * 0.7);
        ctx.lineTo(px - 10, py - r * 1.3);
        ctx.lineTo(px + 5, py - r * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col;
        roundRect(ctx, px - r, py - r * 0.8, r * 2, r * 1.6, r * 0.55);
        ctx.fill();
        ctx.stroke();

        if (i === 0) {
          ctx.fillStyle = '#E81730';
          ctx.beginPath();
          ctx.moveTo(px + 6, py - 2);
          ctx.lineTo(px + r + 14, py - 8);
          ctx.lineTo(px + r + 10, py + 14);
          ctx.lineTo(px + 4, py + 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          [px + 14, px + 23, px + 31].forEach((tx) => {
            ctx.beginPath();
            ctx.moveTo(tx - 3, py - 4);
            ctx.lineTo(tx, py + 4);
            ctx.lineTo(tx + 3, py - 4);
            ctx.closePath();
            ctx.fill();
          });

          ctx.fillStyle = '#FFE45E';
          ctx.beginPath();
          ctx.arc(px + 6, py - 8, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#16141A';
          ctx.beginPath();
          ctx.arc(px + 8, py - 8, 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFD43B';
          ctx.beginPath();
          ctx.moveTo(px - 10, py - r * 0.8);
          ctx.lineTo(px - 14, py - r * 1.45);
          ctx.lineTo(px - 4, py - r * 1.05);
          ctx.lineTo(px + 2, py - r * 1.55);
          ctx.lineTo(px + 8, py - r * 1.05);
          ctx.lineTo(px + 16, py - r * 1.42);
          ctx.lineTo(px + 12, py - r * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }
  }

  global.WormGame = global.WormGame || {};
  global.WormGame.GameRenderer3D = GameRenderer3D;
})(window);
