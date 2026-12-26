(function (global) {
  'use strict';

  const EVO_AT = [0.8, 1.04, 1.36];
  const evoOf = (scale) => (scale < EVO_AT[0] ? 0 : scale < EVO_AT[1] ? 1 : scale < EVO_AT[2] ? 2 : 3);

  const BODY = {
    spiky: ['plate', 3], rainbow: ['plate', 3], angel: ['plate', 3], tiger: ['plate', 2], scales: ['plate', 2],
    diamond: ['plate', 1], heart: ['plate', 1], star: ['plate', 1], cow: ['plate', 0], sprinkle: ['plate', 0],
    spotted: ['plate', 2], crystal: ['crystal', 3], armor: ['armor', 2], ribs: ['armor', 1],
    dots: ['bead', 0], watermelon: ['bead', 0], python: ['bead', 0], beach: ['bead', 0], cane: ['tube', 0]
  };
  const bodyOf = (pattern) => BODY[pattern] || BODY.scales;

  const U_SPIKE = 0.945;
  const U_WHITE = 0.985;

  class Facets {
    constructor() {
      this.pos = [];
      this.nor = [];
      this.uv = [];
    }

    tri(a, b, c, ua, ub, uc, inside) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const len = Math.hypot(...n);
      if (len < 1e-9) return;
      n = n.map((k) => k / len);
      const mid = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3 - inside[k]);
      const flip = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0;
      const order = flip ? [[a, ua], [c, uc], [b, ub]] : [[a, ua], [b, ub], [c, uc]];
      if (flip) n = n.map((k) => -k);
      for (const [p, t] of order) {
        this.pos.push(...p);
        this.nor.push(...n);
        this.uv.push(...t);
      }
    }

    quad(a, b, c, d, ua, ub, uc, ud, inside) {
      this.tri(a, b, c, ua, ub, uc, inside);
      this.tri(a, c, d, ua, uc, ud, inside);
    }

    build() {
      const THREE = global.THREE;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setIndex(Array.from({ length: this.pos.length / 3 }, (_, i) => i));
      return g;
    }
  }

  function skinU(x, y, w, h) {
    return 0.45 + (Math.atan2(x / w, y / h) / Math.PI) * 0.45;
  }

  function loft(out, rows, opts = {}) {
    const { w = 0.62, h = 0.46, zMin = -0.6, zMax = 0.6, cy = 0 } = opts;
    const full = rows.map(([z, half]) => {
      const right = half.map(([x, y]) => [x, y, z]);
      const left = half.slice().reverse().filter(([x]) => x > 0.001).map(([x, y]) => [-x, y, z]);
      return [...right, ...left];
    });
    const n = full[0].length;
    const uv = (p) => [skinU(p[0], p[1] - cy, w, h), (p[2] - zMin) / (zMax - zMin)];
    const center = (ring) => [0, ring.reduce((s, p) => s + p[1], 0) / n, ring[0][2]];
    for (let r = 0; r < full.length - 1; r++) {
      const A = full[r];
      const B = full[r + 1];
      const ca = center(A);
      const cb = center(B);
      const inside = [0, (ca[1] + cb[1]) / 2, (ca[2] + cb[2]) / 2];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const t = [A[i], A[j], B[j], B[i]].map(uv);
        if (Math.max(...t.map((k) => k[0])) - Math.min(...t.map((k) => k[0])) > 0.5) t.forEach((k) => { k[0] = 0.02; });
        out.quad(A[i], A[j], B[j], B[i], ...t, inside);
      }
    }
    if (opts.caps !== false) {
      for (const [ring, side] of [[full[0], 1], [full[full.length - 1], -1]]) {
        const c = center(ring);
        const inside = [0, c[1], c[2] + side * (full[0][0][2] < full[full.length - 1][0][2] ? 1 : -1)];
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          out.tri(c, ring[i], ring[j], uv(c), uv(ring[i]), uv(ring[j]), inside);
        }
      }
    }
    return out;
  }

  function thorn(out, base, dir, length, wide, thick, v0, v1) {
    const L = Math.hypot(...dir);
    const d = dir.map((k) => k / L);
    const tip = base.map((k, i) => k + d[i] * length);
    let along = [0, 0, 1];
    const dot = d[2];
    along = along.map((k, i) => k - d[i] * dot);
    const al = Math.hypot(...along) || 1;
    along = along.map((k) => k / al);
    const side = [d[1] * along[2] - d[2] * along[1], d[2] * along[0] - d[0] * along[2], d[0] * along[1] - d[1] * along[0]];
    const at = (p, q) => base.map((k, i) => k + along[i] * wide * p + side[i] * thick * q);
    const ring = [at(1, 0), at(0, 1), at(-1, 0), at(0, -1)];
    const inside = base.map((k, i) => k + d[i] * length * 0.3);
    for (let i = 0; i < 4; i++) out.tri(ring[i], ring[(i + 1) % 4], tip, [U_SPIKE, v0], [U_SPIKE, v0], [U_SPIKE, v1], inside);
  }

  function inflate(geo, d) {
    const g = geo.clone();
    const p = g.attributes.position;
    const nor = geo.attributes.normal;
    const sum = new Map();
    const key = (i) => `${Math.round(p.getX(i) * 500)}_${Math.round(p.getY(i) * 500)}_${Math.round(p.getZ(i) * 500)}`;
    for (let i = 0; i < p.count; i++) {
      const k = key(i);
      const s = sum.get(k) || [0, 0, 0, new Set()];
      const n = [nor.getX(i), nor.getY(i), nor.getZ(i)];
      const nk = n.map((v) => Math.round(v * 20)).join();
      if (!s[3].has(nk)) {
        s[3].add(nk);
        s[0] += n[0];
        s[1] += n[1];
        s[2] += n[2];
      }
      sum.set(k, s);
    }
    const keys = Array.from({ length: p.count }, (_, i) => key(i));
    for (let i = 0; i < p.count; i++) {
      const s = sum.get(keys[i]);
      const l = Math.hypot(s[0], s[1], s[2]) || 1;
      p.setXYZ(i, p.getX(i) + (s[0] / l) * d, p.getY(i) + (s[1] / l) * d, p.getZ(i) + (s[2] / l) * d);
    }
    return g;
  }

  const SECTION = {
    plate: [[0.3, -0.38], [0.57, -0.2], [0.63, 0.1], [0.45, 0.37], [0.2, 0.46]],
    crystal: [[0.28, -0.38], [0.6, -0.1], [0.5, 0.26], [0, 0.54]],
    armor: [[0.46, -0.38], [0.64, -0.24], [0.66, 0.2], [0.5, 0.42], [0.24, 0.45]]
  };
  const STATIONS = {
    plate: [[-0.62, 1.03], [-0.36, 1.05], [0.3, 0.93], [0.6, 0.78]],
    crystal: [[-0.64, 0.94], [-0.42, 1.1], [0.2, 0.92], [0.6, 0.7]],
    armor: [[-0.54, 0.98], [-0.44, 1.06], [0.28, 1.04], [0.4, 0.9], [0.62, 0.72]]
  };

  function buildSegment(shape, spikes) {
    const out = new Facets();
    if (shape === 'bead' || shape === 'tube') {
      const THREE = global.THREE;
      const g = shape === 'bead'
        ? new THREE.SphereGeometry(0.6, 14, 10)
        : new THREE.CylinderGeometry(0.56, 0.56, 1.02, 14, 1).rotateX(Math.PI / 2);
      if (shape === 'bead') g.rotateX(Math.PI / 2);
      g.translate(0, 0.08, 0);
      const p = g.attributes.position;
      const uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, skinU(p.getX(i), p.getY(i) - 0.08, 0.6, 0.6), Math.max(0, Math.min(1, (p.getZ(i) + 0.6) / 1.2)));
      return g;
    }
    const half = SECTION[shape];
    loft(out, STATIONS[shape].map(([z, k]) => [z, half.map(([x, y]) => [x * k, y < 0 ? y * (0.6 + 0.4 * k) : y * k])]));
    const [top, topW, fin, finW] = [[0.2, 0.085, 0, 0], [0.4, 0.1, 0, 0], [0.68, 0.14, 0.36, 0.13], [0.98, 0.18, 0.56, 0.17]][spikes];
    if (shape === 'armor') {
      for (const s of [-1, 1]) {
        if (spikes > 0) thorn(out, [0.4 * s, 0.4, 0.02], [0.35 * s, 0.75, -0.6], 0.36 + spikes * 0.16, 0.2, 0.12, 0.55, 1);
        if (spikes > 1) thorn(out, [0.62 * s, 0.02, 0], [0.9 * s, 0.05, -0.5], 0.42, 0.2, 0.1, 0.55, 1);
      }
      return out.build();
    }
    for (const s of [-1, 1]) {
      thorn(out, [0.38 * s, 0.38, shape === 'crystal' ? 0 : -0.06], [0.24 * s, 0.4, -0.9], top, topW, 0.06, 0.55, 1);
      if (fin) thorn(out, [0.58 * s, 0.02, -0.08], [0.85 * s, 0.02, -0.62], fin, finW, 0.05, 0.02, 0.45);
    }
    if (shape === 'crystal' && spikes > 1) thorn(out, [0, 0.48, -0.1], [0, 0.6, -0.75], top * 0.9, topW, 0.07, 0.55, 1);
    return out.build();
  }

  function skullRing(w, h, drop = -0.06) {
    return [[w * 0.9, drop], [w, h * 0.32], [w * 0.84, h * 0.72], [w * 0.46, h]];
  }

  function buildHeadParts() {
    const T = {};
    const make = (name, fill) => {
      const f = new Facets();
      fill(f);
      T[name] = f.build();
    };
    make('skull', (f) => loft(f, [
      [-0.86, skullRing(0.52, 0.5)], [-0.5, skullRing(0.76, 0.68)], [-0.05, skullRing(0.8, 0.76)], [0.38, skullRing(0.7, 0.66)],
      [0.86, skullRing(0.58, 0.46)], [1.2, skullRing(0.5, 0.36)], [1.4, skullRing(0.36, 0.2, 0)]
    ], { w: 0.76, h: 0.7, zMin: -0.9, zMax: 1.4 }));
    make('chin', (f) => loft(f, [
      [-0.62, [[0.5, 0.02], [0.44, -0.14], [0.2, -0.24]].reverse()], [-0.1, [[0.72, 0.02], [0.66, -0.18], [0.34, -0.32]].reverse()],
      [0.5, [[0.64, 0.02], [0.56, -0.18], [0.3, -0.31]].reverse()], [1.02, [[0.5, 0.02], [0.42, -0.14], [0.22, -0.24]].reverse()],
      [1.28, [[0.34, 0.02], [0.28, -0.08], [0.14, -0.14]].reverse()]
    ], { w: 0.7, h: 0.3, zMin: -0.7, zMax: 1.3, cy: 0.5 }));
    make('palate', (f) => loft(f, [
      [-0.55, [[0.5, -0.08], [0.5, 0.02]]], [0.4, [[0.6, -0.08], [0.6, 0.02]]], [0.9, [[0.5, -0.08], [0.5, 0.02]]], [1.26, [[0.34, -0.06], [0.34, 0.02]]]
    ]));
    make('floor', (f) => loft(f, [
      [-0.5, [[0.46, 0], [0.46, 0.06]]], [0.4, [[0.57, 0], [0.57, 0.06]]], [0.9, [[0.44, 0], [0.44, 0.06]]], [1.18, [[0.28, 0], [0.28, 0.05]]]
    ]));
    make('gullet', (f) => loft(f, [[-0.5, [[0.44, -0.04], [0.5, 0.2], [0.36, 0.5]]], [0.02, [[0.56, -0.02], [0.6, 0.18], [0.44, 0.46]]]]));
    make('lick', (f) => loft(f, [[-0.2, [[0.15, 0.04], [0.15, 0.1]]], [0.55, [[0.2, 0.04], [0.2, 0.11]]], [0.92, [[0.1, 0.04], [0.1, 0.08]]]]));

    const tooth = (f, x, y, z, w, l, up) => {
      const s = up ? 1 : -1;
      const a = [[x - w, y, z - w * 0.7], [x + w, y, z - w * 0.7], [x + w, y, z + w * 0.7], [x - w, y, z + w * 0.7]];
      const k = 0.42;
      const b = a.map((p) => [x + (p[0] - x) * k, y + s * l, z + (p[2] - z) * k]);
      const inside = [x, y + s * l * 0.4, z];
      const u = [U_WHITE, 0.5];
      for (let i = 0; i < 4; i++) f.quad(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i], u, u, u, u, inside);
      f.quad(...b, u, u, u, u, inside);
    };
    make('teeth', (f) => {
      for (const s of [-1, 1]) {
        tooth(f, 0.2 * s, -0.04, 1.2, 0.085, 0.36, false);
        tooth(f, 0.43 * s, -0.04, 0.94, 0.07, 0.24, false);
        tooth(f, 0.53 * s, -0.04, 0.62, 0.06, 0.18, false);
      }
    });
    make('lowTeeth', (f) => {
      for (const s of [-1, 1]) {
        tooth(f, 0.22 * s, 0.03, 1.12, 0.06, 0.22, true);
        tooth(f, 0.42 * s, 0.03, 0.84, 0.055, 0.17, true);
      }
    });
    const eyeAt = (f, s, grow, lift, w, h) => {
      const c = [0.5 * s, 0.535, 0.42];
      const nx = 0.62 * s;
      const ny = 0.785;
      const up = [-ny * s * 1, Math.abs(nx), 0];
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const zz = Math.cos(a) * w;
        const yy = Math.sin(a) * h;
        pts.push([c[0] + nx * lift + up[0] * yy, c[1] + ny * lift + up[1] * yy, c[2] + zz + yy * -0.25]);
      }
      const top = [c[0] + nx * (lift + grow), c[1] + ny * (lift + grow), c[2]];
      const inside = [c[0] - nx, c[1] - ny, c[2]];
      const u = [U_WHITE, 0.5];
      for (let i = 0; i < 10; i++) f.tri(top, pts[i], pts[(i + 1) % 10], u, u, u, inside);
    };
    make('eye', (f) => { for (const s of [-1, 1]) eyeAt(f, s, 0.09, 0.04, 0.23, 0.165); });
    make('pupil', (f) => { for (const s of [-1, 1]) eyeAt(f, s, 0.05, 0.105, 0.075, 0.14); });
    make('glint', (f) => {
      for (const s of [-1, 1]) {
        const u = [U_WHITE, 0.5];
        const c = [0.6 * s, 0.665, 0.5];
        f.quad([c[0], c[1], c[2] - 0.05], [c[0] - 0.05 * s, c[1] + 0.06, c[2] - 0.02], [c[0] - 0.02 * s, c[1] + 0.05, c[2] + 0.06], [c[0] + 0.02 * s, c[1], c[2] + 0.04], u, u, u, u, [0, 0, 0.4]);
      }
    });
    make('brow', (f) => {
      for (const s of [-1, 1]) {
        const inside = [0.4 * s, 0.5, 0.35];
        const a = [0.6 * s, 0.6, 0.06];
        const b = [0.26 * s, 0.7, 0.04];
        const c = [0.27 * s, 0.6, 0.78];
        const d = [0.42 * s, 0.6, 0.58];
        const e = [0.4 * s, 0.8, 0.24];
        const uv = (p) => [skinU(p[0] * 0.5, p[1], 0.76, 0.7), 0.4];
        for (const [p, q, r] of [[a, b, e], [b, c, e], [c, d, e], [d, a, e]]) f.tri(p, q, r, uv(p), uv(q), uv(r), inside);
      }
    });
    make('nose', (f) => {
      const u = [U_WHITE, 0.5];
      for (const s of [-1, 1]) f.quad([0.12 * s, 0.355, 1.14], [0.2 * s, 0.33, 1.14], [0.19 * s, 0.29, 1.26], [0.12 * s, 0.31, 1.26], u, u, u, u, [0, 0, 1]);
    });
    T.horns = [0, 1, 2, 3].map((k) => {
      const f = new Facets();
      const [top, topW, side, sideW] = [[0.22, 0.1, 0, 0], [0.5, 0.15, 0.26, 0.12], [0.98, 0.22, 0.62, 0.2], [1.32, 0.26, 0.86, 0.25]][k];
      for (const s of [-1, 1]) {
        thorn(f, [0.46 * s, 0.62, -0.3], [0.3 * s, 0.5, -1], top, topW, 0.1, 0.55, 1);
        if (side) thorn(f, [0.72 * s, 0.2, -0.34], [0.95 * s, 0.12, -0.75], side, sideW, 0.08, 0.55, 1);
        if (k > 1) thorn(f, [0.76 * s, 0.24, 0.02], [0.95 * s, 0.25, -0.55], side * 0.62, sideW * 0.7, 0.07, 0.55, 1);
        if (k > 2) thorn(f, [0.3 * s, 0.7, -0.1], [0.12 * s, 0.75, -0.8], 0.62, 0.17, 0.08, 0.55, 1);
      }
      return f.build();
    });
    make('wing', (f) => {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) thorn(f, [s * 0.62, 0.42 - i * 0.06, -0.42 - i * 0.16], [s, 0.42 - i * 0.2, -0.5 - i * 0.24], 1.5 - i * 0.28, 0.24, 0.05, 0.55, 1);
    });
    const crownFace = (f, inner) => {
      const N = 14;
      const R = inner ? 0.48 : 0.56;
      const at = (i, y, r) => [Math.cos((i / N) * Math.PI * 2) * r, y, Math.sin((i / N) * Math.PI * 2) * r];
      const u = [U_WHITE, 0.5];
      for (let i = 0; i < N; i++) {
        const hi = i % 2 ? 0.66 : 0.34;
        const hj = i % 2 ? 0.34 : 0.66;
        const ri = R + hi * 0.16;
        const rj = R + hj * 0.16;
        const mid = at(i + 0.5, 0.2, inner ? 3 : 0);
        f.quad(at(i, 0, R), at(i + 1, 0, R), at(i + 1, hj, rj), at(i, hi, ri), u, u, u, u, mid);
      }
    };
    make('crown', (f) => crownFace(f, false));
    make('crownIn', (f) => crownFace(f, true));
    make('crownBand', (f) => {
      const N = 14;
      const at = (i, y, r) => [Math.cos((i / N) * Math.PI * 2) * r, y, Math.sin((i / N) * Math.PI * 2) * r];
      const u = [U_WHITE, 0.5];
      for (let i = 0; i < N; i++) f.quad(at(i, -0.02, 0.6), at(i + 1, -0.02, 0.6), at(i + 1, 0.14, 0.62), at(i, 0.14, 0.62), u, u, u, u, [0, 0, 0]);
    });
    for (const k of ['crown', 'crownIn', 'crownBand']) T[k].rotateX(-0.12).scale(1.12, 1.05, 1.12).translate(0, 0.52, -0.62);
    return T;
  }

  function paintMerge(parts) {
    const THREE = global.THREE;
    const pos = [];
    const nor = [];
    const uv = [];
    const col = [];
    const idx = [];
    for (const { g, color = '#FFFFFF', tip, skin } of parts) {
      const base = pos.length / 3;
      const a = new THREE.Color(color).convertSRGBToLinear();
      const b = tip ? new THREE.Color(tip).convertSRGBToLinear() : a;
      const P = g.attributes.position;
      const N = g.attributes.normal;
      const U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) {
        pos.push(P.getX(i), P.getY(i), P.getZ(i));
        nor.push(N.getX(i), N.getY(i), N.getZ(i));
        const k = tip ? Math.max(0, Math.min(1, (U.getY(i) - 0.55) / 0.45)) : 0;
        if (skin) {
          uv.push(U.getX(i), U.getY(i));
          col.push(1, 1, 1);
        } else {
          uv.push(U_WHITE, 0.5);
          col.push(a.r + (b.r - a.r) * k, a.g + (b.g - a.g) * k, a.b + (b.b - a.b) * k);
        }
      }
      for (let i = 0; i < g.index.count; i++) idx.push(g.index.array[i] + base);
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    out.setIndex(idx);
    return out;
  }

  const mixHex = (a, b, k) => {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const [x, y] = [p(a), p(b)];
    return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
  };

  function bellyColor(colors) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(colors[0].slice(i, i + 2), 16));
    if (r > 170 && g < 110 && b < 130) return '#D65CC6';
    return mixHex(mixHex(colors[0], colors[1] || '#FFFFFF', 0.45), '#FFFFFF', 0.12);
  }

  function paintSkin(drawPattern, colors, spikeColor, { gem = false, full = false } = {}) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    const belly = bellyColor(colors);
    ctx.fillStyle = belly;
    ctx.fillRect(0, 0, 512, 256);
    const tile = document.createElement('canvas');
    tile.width = 128;
    tile.height = 128;
    drawPattern(tile.getContext('2d'));
    ctx.imageSmoothingEnabled = true;
    if (full) for (const x of [0, 231]) ctx.drawImage(tile, x, 0, 231, 256);
    else ctx.drawImage(tile, 102, 0, 258, 256);
    if (gem) {
      for (let i = 0; i < 34; i++) {
        const x = 96 + ((i * 97 + 31) % 270);
        const y = (i * 61 + 17) % 256;
        const r = 14 + (i % 5) * 6;
        ctx.fillStyle = i % 3 ? 'rgba(90, 0, 40, 0.085)' : 'rgba(255, 255, 255, 0.10)';
        ctx.beginPath();
        for (let k = 0; k < 6; k++) ctx.lineTo(x + Math.cos(k * 1.047 + i) * r, y + Math.sin(k * 1.047 + i) * r * 0.8);
        ctx.closePath();
        ctx.fill();
      }
    }
    for (const [x0, x1] of full ? [] : [[78, 138], [384, 324]]) {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, belly);
      g.addColorStop(1, `${belly}00`);
      ctx.fillStyle = g;
      ctx.fillRect(Math.min(x0, x1), 0, 60, 256);
    }
    const shine = ctx.createLinearGradient(170, 0, 292, 0);
    shine.addColorStop(0, 'rgba(255,255,255,0)');
    shine.addColorStop(0.5, 'rgba(255,255,255,0.14)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(170, 0, 122, 256);
    const rim = ctx.createLinearGradient(0, 0, 0, 256);
    rim.addColorStop(0, 'rgba(40,0,40,0.26)');
    rim.addColorStop(0.2, 'rgba(40,0,40,0)');
    rim.addColorStop(0.86, 'rgba(255,255,255,0)');
    rim.addColorStop(1, 'rgba(255,255,255,0.16)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, 462, 256);
    const sp = ctx.createLinearGradient(0, 115, 0, 0);
    sp.addColorStop(0, spikeColor);
    sp.addColorStop(1, mixHex(spikeColor, '#FFFFFF', 0.55));
    ctx.fillStyle = sp;
    ctx.fillRect(462, 0, 32, 128);
    const fin = ctx.createLinearGradient(0, 252, 0, 140);
    fin.addColorStop(0, belly);
    fin.addColorStop(1, mixHex(belly, spikeColor, 0.5));
    ctx.fillStyle = fin;
    ctx.fillRect(462, 128, 32, 128);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(494, 0, 18, 256);
    return c;
  }

  global.WormGame = global.WormGame || {};
  global.WormGame.models = { evoOf, bodyOf, buildSegment, buildHeadParts, inflate, paintMerge, paintSkin, mixHex, bellyColor };
})(window);
