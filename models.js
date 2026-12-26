(function (global) {
  'use strict';

  const EVO_AT = [0.78, 1.02, 1.32];
  const evoOf = (scale) => (scale < EVO_AT[0] ? 0 : scale < EVO_AT[1] ? 1 : scale < EVO_AT[2] ? 2 : 3);

  const BODY = {
    spiky: ['plate', 3], rainbow: ['plate', 3], angel: ['plate', 3], scales: ['plate', 3],
    inferno: ['plate', 3], imperial: ['plate', 3],
    diamondback: ['plate', 2], tiger: ['plate', 2], spotted: ['plate', 2],
    diamond: ['plate', 1], heart: ['plate', 1], star: ['plate', 1], franky: ['plate', 0],
    cow: ['plate', 0], sprinkle: ['plate', 0],
    capybara: ['plate', 0], pinkpig: ['plate', 0], shiba: ['plate', 0], husky: ['plate', 0],
    cheesecat: ['plate', 0], bananacat: ['plate', 0], shark: ['plate', 0], duck: ['plate', 0],
    frog: ['plate', 0], panda: ['plate', 0],
    crystal: ['crystal', 3], jade: ['crystal', 3], galaxy: ['crystal', 3],
    armor: ['armor', 3], aztec: ['armor', 3], sunset: ['armor', 3], ribs: ['armor', 2], boss: ['boss', 3],
    dots: ['bead', 0], watermelon: ['bead', 0], python: ['plate', 1], beach: ['bead', 0], cane: ['tube', 0]
  };
  const bodyOf = (pattern) => BODY[pattern] || BODY.scales;

  const U_SPIKE = 0.945;
  const U_WHITE = 0.985;

  class MeshBuilder {
    constructor() {
      this.pos = [];
      this.nor = [];
      this.uv = [];
      this.idx = [];
    }

    flatTri(a, b, c, ua, ub, uc, inside) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const len = Math.hypot(...n);
      if (len < 1e-9) return;
      n = [n[0] / len, n[1] / len, n[2] / len];
      const mid = [(a[0] + b[0] + c[0]) / 3 - inside[0], (a[1] + b[1] + c[1]) / 3 - inside[1], (a[2] + b[2] + c[2]) / 3 - inside[2]];
      const flip = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0;
      const order = flip ? [[a, ua], [c, uc], [b, ub]] : [[a, ua], [b, ub], [c, uc]];
      if (flip) n = [-n[0], -n[1], -n[2]];
      const base = this.pos.length / 3;
      for (const [p, t] of order) {
        this.pos.push(p[0], p[1], p[2]);
        this.nor.push(n[0], n[1], n[2]);
        this.uv.push(t[0], t[1]);
      }
      this.idx.push(base, base + 1, base + 2);
    }

    flatQuad(a, b, c, d, ua, ub, uc, ud, inside) {
      this.flatTri(a, b, c, ua, ub, uc, inside);
      this.flatTri(a, c, d, ua, uc, ud, inside);
    }

    smoothLoft(rows, opts = {}) {
      const { w = 0.62, h = 0.46, zMin = -0.68, zMax = 0.62, cy = 0, uFixed = null, vFixed = null, caps = true, sharp = false } = opts;
      const full = rows.map(([z, half]) => {
        const right = half.map(([x, y]) => [x, y, z]);
        const left = half.slice().reverse().filter(([x]) => x > 0.001).map(([x, y]) => [-x, y, z]);
        return [...right, ...left];
      });
      const R = full.length;
      const N = full[0].length;
      const uvOf = (p, rowIdx) => {
        if (uFixed != null) return [uFixed, vFixed != null ? vFixed(rowIdx, R) : (p[2] - zMin) / Math.max(1e-5, zMax - zMin)];
        return [skinU(p[0], p[1] - cy, w, h), Math.max(0, Math.min(1, (p[2] - zMin) / Math.max(1e-5, zMax - zMin)))];
      };
      const ringCenter = (ring) => [0, ring.reduce((s, p) => s + p[1], 0) / N, ring[0][2]];

      if (sharp) {
        for (let r = 0; r < R - 1; r++) {
          const A = full[r];
          const B = full[r + 1];
          const ca = ringCenter(A);
          const cb = ringCenter(B);
          const inside = [0, (ca[1] + cb[1]) / 2, (ca[2] + cb[2]) / 2];
          for (let i = 0; i < N; i++) {
            const j = (i + 1) % N;
            const t = [uvOf(A[i], r), uvOf(A[j], r), uvOf(B[j], r + 1), uvOf(B[i], r + 1)];
            if (uFixed == null && Math.max(...t.map((k) => k[0])) - Math.min(...t.map((k) => k[0])) > 0.5) t.forEach((k) => { k[0] = 0.02; });
            this.flatQuad(A[i], A[j], B[j], B[i], ...t, inside);
          }
        }
      } else {
        const base = this.pos.length / 3;
        const gridPos = [];
        const gridNor = [];
        for (let r = 0; r < R; r++) {
          for (let i = 0; i <= N; i++) {
            const p = full[r][i % N];
            let [u, v] = uvOf(p, r);
            if (uFixed == null) {
              if (i === 0 && p[0] <= 0.002 && p[1] < cy) u = 0.9;
              else if (i === N && p[0] <= 0.002 && p[1] < cy) u = 0.0;
              else if (i === N) u = u > 0.45 ? u - 0.9 : u;
            }
            this.pos.push(p[0], p[1], p[2]);
            this.uv.push(u, v);
            gridPos.push(p);
            gridNor.push([0, 0, 0]);
          }
        }
        const stride = N + 1;
        for (let r = 0; r < R - 1; r++) {
          const ca = ringCenter(full[r]);
          const cb = ringCenter(full[r + 1]);
          const inside = [0, (ca[1] + cb[1]) / 2, (ca[2] + cb[2]) / 2];
          for (let i = 0; i < N; i++) {
            const i00 = r * stride + i;
            const i01 = r * stride + i + 1;
            const i11 = (r + 1) * stride + i + 1;
            const i10 = (r + 1) * stride + i;
            const a = gridPos[i00], b = gridPos[i01], c = gridPos[i11], d = gridPos[i10];
            const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
            const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
            let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
            let len = Math.hypot(...n);
            if (len < 1e-9) {
              const f1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
              const f2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
              n = [f1[1] * f2[2] - f1[2] * f2[1], f1[2] * f2[0] - f1[0] * f2[2], f1[0] * f2[1] - f1[1] * f2[0]];
              len = Math.hypot(...n) || 1;
            }
            n = [n[0] / len, n[1] / len, n[2] / len];
            const mid = [(a[0] + b[0] + c[0] + d[0]) / 4 - inside[0], (a[1] + b[1] + c[1] + d[1]) / 4 - inside[1], (a[2] + b[2] + c[2] + d[2]) / 4 - inside[2]];
            const flip = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0;
            if (flip) n = [-n[0], -n[1], -n[2]];
            for (const id of [i00, i01, i11, i10]) {
              gridNor[id][0] += n[0];
              gridNor[id][1] += n[1];
              gridNor[id][2] += n[2];
            }
            if (flip) {
              this.idx.push(base + i00, base + i11, base + i01, base + i00, base + i10, base + i11);
            } else {
              this.idx.push(base + i00, base + i01, base + i11, base + i00, base + i11, base + i10);
            }
          }
        }
        for (let r = 0; r < R; r++) {
          const a = gridNor[r * stride];
          const b = gridNor[r * stride + N];
          const sx = a[0] + b[0], sy = a[1] + b[1], sz = a[2] + b[2];
          a[0] = b[0] = sx; a[1] = b[1] = sy; a[2] = b[2] = sz;
        }
        for (const n of gridNor) {
          const l = Math.hypot(n[0], n[1], n[2]) || 1;
          this.nor.push(n[0] / l, n[1] / l, n[2] / l);
        }
      }

      if (caps) {
        const dirSign = full[0][0][2] < full[R - 1][0][2] ? 1 : -1;
        for (const [ring, side, rIdx] of [[full[0], 1, 0], [full[R - 1], -1, R - 1]]) {
          const c = ringCenter(ring);
          const inside = [0, c[1], c[2] + side * dirSign];
          const uc = uvOf(c, rIdx);
          for (let i = 0; i < N; i++) {
            const j = (i + 1) % N;
            let u1 = uvOf(ring[i], rIdx);
            let u2 = uvOf(ring[j], rIdx);
            if (uFixed == null && Math.abs(u1[0] - u2[0]) > 0.5) { u1 = [0.02, u1[1]]; u2 = [0.02, u2[1]]; }
            this.flatTri(c, ring[i], ring[j], uc, u1, u2, inside);
          }
        }
      }
      return this;
    }

    build() {
      const THREE = global.THREE;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setIndex(this.idx);
      return g;
    }
  }

  function skinU(x, y, w, h) {
    return 0.45 + (Math.atan2(x / w, y / h) / Math.PI) * 0.45;
  }

  function curvedHorn(out, pts, v0 = 0.55, v1 = 1.0, uVal = U_SPIKE) {
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const rings = [];
    for (let k = 0; k < pts.length; k++) {
      const p = pts[k];
      const prev = pts[Math.max(0, k - 1)];
      const next = pts[Math.min(pts.length - 1, k + 1)];
      const tan = norm([next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]]);
      const ref = Math.abs(tan[1]) < 0.88 ? [0, 1, 0] : [1, 0, 0];
      const side = norm(cross(tan, ref));
      const up = norm(cross(side, tan));
      const ra = p[3];
      const rs = p[4];
      const ring = [];
      const sides = 6;
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        ring.push([
          p[0] + up[0] * ca * ra + side[0] * sa * rs,
          p[1] + up[1] * ca * ra + side[1] * sa * rs,
          p[2] + up[2] * ca * ra + side[2] * sa * rs
        ]);
      }
      rings.push(ring);
    }
    const M = pts.length;
    for (let k = 0; k < M - 1; k++) {
      const A = rings[k];
      const B = rings[k + 1];
      const va = v0 + (v1 - v0) * (k / (M - 1));
      const vb = v0 + (v1 - v0) * ((k + 1) / (M - 1));
      const inside = [
        (pts[k][0] + pts[k + 1][0]) * 0.5,
        (pts[k][1] + pts[k + 1][1]) * 0.5,
        (pts[k][2] + pts[k + 1][2]) * 0.5
      ];
      const last = k === M - 2 && pts[M - 1][3] < 0.015;
      const tip = [pts[M - 1][0], pts[M - 1][1], pts[M - 1][2]];
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        if (last) {
          out.flatTri(A[i], A[j], tip, [uVal, va], [uVal, va], [uVal, v1], inside);
        } else {
          out.flatQuad(A[i], A[j], B[j], B[i], [uVal, va], [uVal, va], [uVal, vb], [uVal, vb], inside);
        }
      }
    }
  }

  function ridgeBlade(out, base, dir, length, wide, thick, v0, v1, uVal = U_SPIKE) {
    const L = Math.hypot(...dir) || 1;
    const d = [dir[0] / L, dir[1] / L, dir[2] / L];
    const mid = [base[0] + d[0] * length * 0.45, base[1] + d[1] * length * 0.45, base[2] + d[2] * length * 0.45];
    const tip = [base[0] + d[0] * length, base[1] + d[1] * length, base[2] + d[2] * length];
    let along = [0, 0, 1];
    const dot = d[2];
    along = [along[0] - d[0] * dot, along[1] - d[1] * dot, along[2] - d[2] * dot];
    const al = Math.hypot(...along) || 1;
    along = [along[0] / al, along[1] / al, along[2] / al];
    const side = [d[1] * along[2] - d[2] * along[1], d[2] * along[0] - d[0] * along[2], d[0] * along[1] - d[1] * along[0]];
    const ringAt = (c, w, th) => [
      [c[0] + along[0] * w, c[1] + along[1] * w, c[2] + along[2] * w],
      [c[0] + side[0] * th, c[1] + side[1] * th, c[2] + side[2] * th],
      [c[0] - along[0] * w * 0.72, c[1] - along[1] * w * 0.72, c[2] - along[2] * w * 0.72],
      [c[0] - side[0] * th, c[1] - side[1] * th, c[2] - side[2] * th]
    ];
    const r0 = ringAt(base, wide, thick);
    const r1 = ringAt(mid, wide * 0.56, thick * 0.62);
    const vm = (v0 + v1) * 0.5;
    const in0 = [base[0] + d[0] * length * 0.22, base[1] + d[1] * length * 0.22, base[2] + d[2] * length * 0.22];
    const in1 = [base[0] + d[0] * length * 0.66, base[1] + d[1] * length * 0.66, base[2] + d[2] * length * 0.66];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      out.flatQuad(r0[i], r0[j], r1[j], r1[i], [uVal, v0], [uVal, v0], [uVal, vm], [uVal, vm], in0);
      out.flatTri(r1[i], r1[j], tip, [uVal, vm], [uVal, vm], [uVal, v1], in1);
    }
  }

  function inflate(geo, d) {
    const g = geo.clone();
    const p = g.attributes.position;
    const nor = geo.attributes.normal;
    const sum = new Map();
    const key = (i) => `${Math.round(p.getX(i) * 400)}_${Math.round(p.getY(i) * 400)}_${Math.round(p.getZ(i) * 400)}`;
    for (let i = 0; i < p.count; i++) {
      const k = key(i);
      const s = sum.get(k) || [0, 0, 0, new Set()];
      const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
      const nk = `${Math.round(nx * 16)},${Math.round(ny * 16)},${Math.round(nz * 16)}`;
      if (!s[3].has(nk)) {
        s[3].add(nk);
        s[0] += nx;
        s[1] += ny;
        s[2] += nz;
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
    plate: [
      [0.0, -0.34], [0.34, -0.31], [0.60, -0.10], [0.62, 0.14],
      [0.46, 0.35], [0.22, 0.47], [0.0, 0.50]
    ],
    crystal: [
      [0.0, -0.34], [0.32, -0.30], [0.64, 0.0],
      [0.46, 0.32], [0.0, 0.55]
    ],
    armor: [
      [0.0, -0.34], [0.40, -0.33], [0.67, -0.06],
      [0.64, 0.24], [0.38, 0.44], [0.0, 0.46]
    ],
    boss: [
      [0.0, -0.35], [0.36, -0.32], [0.68, -0.04],
      [0.64, 0.22], [0.42, 0.42], [0.0, 0.54]
    ]
  };

  const STATIONS = {
    plate:   [[-0.68, 0.90, 0.96], [-0.46, 1.05, 1.04], [0.24, 0.98, 0.98], [0.66, 0.78, 0.80]],
    crystal: [[-0.68, 0.86, 0.94], [-0.42, 1.08, 1.06], [0.26, 0.94, 0.95], [0.66, 0.72, 0.76]],
    armor:   [[-0.64, 0.92, 0.96], [-0.44, 1.08, 1.06], [0.28, 1.00, 1.00], [0.66, 0.74, 0.78]],
    boss:    [[-0.70, 0.92, 0.96], [-0.46, 1.08, 1.06], [0.26, 0.98, 0.99], [0.68, 0.78, 0.82]]
  };

  function buildSegment(shape, spikes) {
    const THREE = global.THREE;
    if (shape === 'bead' || shape === 'tube') {
      const g = shape === 'bead'
        ? new THREE.SphereGeometry(0.6, 16, 12)
        : new THREE.CylinderGeometry(0.56, 0.56, 1.12, 16, 1).rotateX(Math.PI / 2);
      if (shape === 'bead') g.rotateX(Math.PI / 2);
      g.translate(0, 0.1, 0);
      const p = g.attributes.position;
      const uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, skinU(p.getX(i), p.getY(i) - 0.1, 0.6, 0.6), Math.max(0, Math.min(1, (p.getZ(i) + 0.6) / 1.2)));
      return g;
    }
    const out = new MeshBuilder();
    const half = SECTION[shape] || SECTION.plate;
    const st = STATIONS[shape] || STATIONS.plate;
    out.smoothLoft(
      st.map(([z, kw, kh]) => [z, half.map(([x, y]) => [x * kw, y < 0 ? y * (0.65 + 0.35 * kh) : y * kh])]),
      { w: 0.64, h: 0.50, zMin: -0.7, zMax: 0.68, sharp: shape === 'crystal' }
    );

    if (shape === 'boss') {
      for (const s of [-1, 1]) {
        ridgeBlade(out, [0.34 * s, 0.42, 0.08], [0.16 * s, 0.28, -0.96], 0.48, 0.22, 0.095, 0.55, 1.0);
        ridgeBlade(out, [0.60 * s, 0.08, 0.04], [0.54 * s, 0.10, -0.84], 0.36, 0.19, 0.08, 0.05, 0.48);
      }
      ridgeBlade(out, [0, 0.52, 0.06], [0, 0.26, -0.96], 0.42, 0.21, 0.085, 0.55, 1.0);
      return out.build();
    }

    if (shape === 'armor') {
      const sz = [0.22, 0.36, 0.50, 0.64][spikes];
      for (const s of [-1, 1]) {
        ridgeBlade(out, [0.36 * s, 0.40, 0.08], [0.20 * s, 0.54, -0.82], sz, 0.22, 0.11, 0.55, 1.0);
        if (spikes >= 2) ridgeBlade(out, [0.60 * s, 0.06, 0.02], [0.62 * s, 0.10, -0.78], 0.28 + spikes * 0.06, 0.18, 0.09, 0.55, 1.0);
      }
      return out.build();
    }

    if (spikes === 0) {
      return out.build();
    }

    const [topLen, topW, topTh, finLen, finW] = [
      [0, 0, 0, 0, 0],
      [0.34, 0.14, 0.072, 0, 0],
      [0.52, 0.18, 0.09, 0.34, 0.15],
      [0.70, 0.21, 0.105, 0.48, 0.18]
    ][spikes];

    for (const s of [-1, 1]) {
      ridgeBlade(out, [0.33 * s, 0.41, 0.08], [0.18 * s, 0.30, -0.95], topLen, topW, topTh, 0.55, 1.0);
      if (finLen > 0) {
        ridgeBlade(out, [0.58 * s, 0.06, 0.04], [0.60 * s, 0.06, -0.82], finLen, finW, 0.075, 0.04, 0.46);
      }
    }
    if (shape === 'crystal' && spikes >= 2) {
      ridgeBlade(out, [0, 0.52, 0.02], [0, 0.42, -0.90], topLen * 0.78, topW * 0.92, 0.085, 0.55, 1.0);
    }
    return out.build();
  }

  function buildTail(shape) {
    const out = new MeshBuilder();
    const half = SECTION[shape] || SECTION.plate;
    const rows = [
      [-1.78, half.map(([x, y]) => [x * 0.04, Math.max(-0.18, y * 0.05) - 0.06])],
      [-1.18, half.map(([x, y]) => [x * 0.32, y < 0 ? y * 0.5 : y * 0.32])],
      [-0.55, half.map(([x, y]) => [x * 0.64, y < 0 ? y * 0.72 : y * 0.64])],
      [0.08,  half.map(([x, y]) => [x * 0.90, y < 0 ? y * 0.88 : y * 0.90])],
      [0.56,  half.map(([x, y]) => [x * 0.82, y < 0 ? y * 0.84 : y * 0.84])]
    ];
    out.smoothLoft(rows, { w: 0.62, h: 0.48, zMin: -1.8, zMax: 0.58, sharp: shape === 'crystal' });
    return out.build();
  }

  function viperRing(w, h, opts = {}) {
    const { drop = -0.03, brow = 0, tuck = 0, ridge = 0.05 } = opts;
    return [
      [w * 0.86, drop],
      [w * 0.98, h * 0.16],
      [w * (0.96 - tuck), h * 0.40],
      [w * (0.92 + brow), h * 0.66],
      [w * 0.70, h * 0.86],
      [w * 0.38, h * (0.96 + ridge)],
      [0.0, h * (1.0 + ridge)]
    ];
  }

  function buildHeadParts() {
    const T = {};
    const make = (name, fill) => {
      const m = new MeshBuilder();
      fill(m);
      T[name] = m.build();
    };

    make('skull', (m) => m.smoothLoft([
      [-0.80, viperRing(0.58, 0.46, { drop: -0.04, ridge: 0.03 })],
      [-0.42, viperRing(0.84, 0.60, { drop: -0.05, brow: 0.04, ridge: 0.06 })],
      [-0.04, viperRing(0.82, 0.64, { drop: -0.04, brow: 0.09, tuck: 0.05, ridge: 0.07 })],
      [0.36,  viperRing(0.70, 0.54, { drop: -0.03, brow: 0.10, tuck: 0.09, ridge: 0.06 })],
      [0.74,  viperRing(0.56, 0.43, { drop: -0.02, brow: 0.04, tuck: 0.04, ridge: 0.05 })],
      [1.08,  viperRing(0.43, 0.34, { drop: -0.01, ridge: 0.04 })],
      [1.34,  viperRing(0.30, 0.24, { drop: 0.0, ridge: 0.02 })],
      [1.46,  viperRing(0.18, 0.14, { drop: 0.02, ridge: 0.0 })]
    ], { w: 0.84, h: 0.64, zMin: -0.82, zMax: 1.48 }));

    make('bossSkull', (m) => m.smoothLoft([
      [-0.86, viperRing(0.66, 0.52, { drop: -0.04, ridge: 0.06 })],
      [-0.40, viperRing(0.94, 0.68, { drop: -0.06, brow: 0.08, ridge: 0.10 })],
      [0.02,  viperRing(0.88, 0.72, { drop: -0.05, brow: 0.14, tuck: 0.08, ridge: 0.11 })],
      [0.44,  viperRing(0.74, 0.58, { drop: -0.04, brow: 0.14, tuck: 0.11, ridge: 0.09 })],
      [0.86,  viperRing(0.58, 0.45, { drop: -0.02, brow: 0.05, ridge: 0.07 })],
      [1.22,  viperRing(0.45, 0.34, { drop: -0.01, ridge: 0.05 })],
      [1.48,  viperRing(0.31, 0.23, { drop: 0.0, ridge: 0.03 })],
      [1.60,  viperRing(0.19, 0.14, { drop: 0.02, ridge: 0.0 })]
    ], { w: 0.92, h: 0.70, zMin: -0.88, zMax: 1.62, sharp: true }));

    const chinRing = (w, d) => [[0.0, -d], [w * 0.42, -d * 0.94], [w * 0.76, -d * 0.65], [w * 0.92, -d * 0.22], [w * 0.88, 0.02]];
    make('chin', (m) => m.smoothLoft([
      [-0.68, chinRing(0.54, 0.22)],
      [-0.22, chinRing(0.76, 0.28)],
      [0.28,  chinRing(0.68, 0.26)],
      [0.80,  chinRing(0.50, 0.21)],
      [1.18,  chinRing(0.34, 0.15)],
      [1.38,  chinRing(0.20, 0.09)]
    ], { w: 0.78, h: 0.28, zMin: -0.70, zMax: 1.40, cy: 0.45 }));

    make('lip', (m) => {
      const u = [U_WHITE, 0.5];
      for (const s of [-1, 1]) {
        const pts = [
          [0.72 * s, -0.015, 0.05], [0.60 * s, -0.015, 0.48],
          [0.44 * s, -0.010, 0.92], [0.24 * s, -0.002, 1.30]
        ];
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1];
          const a2 = [a[0] * 1.02, a[1] - 0.036, a[2]];
          const b2 = [b[0] * 1.02, b[1] - 0.036, b[2]];
          m.flatQuad(a, b, b2, a2, u, u, u, u, [0, 0, (a[2] + b[2]) * 0.5]);
        }
      }
    });

    make('palate', (m) => m.smoothLoft([
      [-0.56, [[0.0, -0.04], [0.46, -0.04], [0.48, 0.04]]],
      [0.34,  [[0.0, -0.04], [0.56, -0.04], [0.58, 0.04]]],
      [0.88,  [[0.0, -0.03], [0.38, -0.03], [0.40, 0.03]]],
      [1.30,  [[0.0, -0.02], [0.18, -0.02], [0.20, 0.02]]]
    ], { uFixed: U_WHITE, sharp: true }));

    make('floor', (m) => m.smoothLoft([
      [-0.52, [[0.0, -0.01], [0.44, -0.01], [0.44, 0.05]]],
      [0.32,  [[0.0, -0.01], [0.54, -0.01], [0.54, 0.05]]],
      [0.86,  [[0.0, -0.01], [0.36, -0.01], [0.36, 0.04]]],
      [1.24,  [[0.0, 0.0],   [0.16, 0.0],   [0.16, 0.03]]]
    ], { uFixed: U_WHITE, sharp: true }));

    make('gullet', (m) => m.smoothLoft([
      [-0.56, [[0.0, -0.04], [0.42, -0.04], [0.46, 0.18], [0.32, 0.42], [0.0, 0.46]]],
      [0.02,  [[0.0, -0.02], [0.52, -0.02], [0.54, 0.18], [0.36, 0.40], [0.0, 0.44]]]
    ], { uFixed: U_WHITE, sharp: true }));

    make('lick', (m) => m.smoothLoft([
      [-0.24, [[0.0, 0.03], [0.14, 0.03], [0.14, 0.08], [0.0, 0.09]]],
      [0.52,  [[0.0, 0.03], [0.16, 0.03], [0.15, 0.08], [0.0, 0.09]]],
      [0.98,  [[0.0, 0.03], [0.07, 0.03], [0.06, 0.06], [0.0, 0.06]]]
    ], { uFixed: U_WHITE, sharp: true }));

    const fang = (m, x, y, z, r, len, up, curveZ = -0.08) => {
      const s = up ? 1 : -1;
      curvedHorn(m, [
        [x, y, z, r, r],
        [x, y + s * len * 0.52, z + curveZ * 0.4, r * 0.52, r * 0.52],
        [x, y + s * len, z + curveZ, 0.004, 0.004]
      ], 0.5, 0.5, U_WHITE);
    };
    make('teeth', (m) => {
      for (const s of [-1, 1]) {
        fang(m, 0.16 * s, -0.02, 1.24, 0.068, 0.34, false, -0.06);
        fang(m, 0.34 * s, -0.02, 0.94, 0.052, 0.21, false, -0.04);
        fang(m, 0.48 * s, -0.02, 0.62, 0.046, 0.17, false, -0.03);
        fang(m, 0.56 * s, -0.02, 0.32, 0.040, 0.13, false, -0.02);
      }
    });
    make('lowTeeth', (m) => {
      for (const s of [-1, 1]) {
        fang(m, 0.15 * s, 0.02, 1.16, 0.050, 0.22, true, -0.05);
        fang(m, 0.34 * s, 0.02, 0.84, 0.042, 0.15, true, -0.03);
        fang(m, 0.46 * s, 0.02, 0.52, 0.038, 0.12, true, -0.02);
      }
    });

    const slitEye = (m, s, center, normalDir, lift, lenZ, heightY, slant, bulge) => {
      const n = normalDir;
      const nl = Math.hypot(...n) || 1;
      const nx = n[0] / nl, ny = n[1] / nl, nz = n[2] / nl;
      const fwd = [0, slant, 1];
      const fl = Math.hypot(...fwd);
      const fx = fwd[0] / fl, fy = fwd[1] / fl, fz = fwd[2] / fl;
      let ux = ny * fz - nz * fy, uy = nz * fx - nx * fz, uz = nx * fy - ny * fx;
      if (uy < 0) { ux = -ux; uy = -uy; uz = -uz; }
      const ul = Math.hypot(ux, uy, uz) || 1;
      ux /= ul; uy /= ul; uz /= ul;

      const N = 12;
      const pts = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const pinch = Math.pow(Math.abs(sa), 0.78) * Math.sign(sa);
        const dz = ca * lenZ;
        const dy = pinch * heightY * (1 - 0.22 * ca * ca);
        pts.push([
          center[0] + nx * lift + fx * dz + ux * dy,
          center[1] + ny * lift + fy * dz + uy * dy,
          center[2] + nz * lift + fz * dz + uz * dy
        ]);
      }
      const peak = [center[0] + nx * (lift + bulge), center[1] + ny * (lift + bulge), center[2] + nz * (lift + bulge)];
      const inside = [center[0] - nx * 0.5, center[1] - ny * 0.5, center[2] - nz * 0.5];
      const u = [U_WHITE, 0.5];
      for (let i = 0; i < N; i++) m.flatTri(peak, pts[i], pts[(i + 1) % N], u, u, u, inside);
    };

    make('eyeBaby', (m) => {
      for (const s of [-1, 1]) {
        slitEye(m, s, [0.49 * s, 0.27, 0.72], [0.80 * s, 0.48, 0.34], 0.02, 0.135, 0.092, -0.08, 0.078);
      }
    });
    make('eyeBabyGlint', (m) => {
      for (const s of [-1, 1]) {
        slitEye(m, s, [0.49 * s, 0.30, 0.75], [0.80 * s, 0.48, 0.34], 0.094, 0.036, 0.028, -0.04, 0.015);
      }
    });

    make('eyeSocket', (m) => {
      for (const s of [-1, 1]) {
        slitEye(m, s, [0.56 * s, 0.27, 0.52], [0.86 * s, 0.40, 0.32], 0.005, 0.205, 0.095, -0.24, 0.04);
      }
    });
    make('eyeIris', (m) => {
      for (const s of [-1, 1]) {
        slitEye(m, s, [0.56 * s, 0.265, 0.53], [0.86 * s, 0.40, 0.32], 0.034, 0.165, 0.072, -0.24, 0.035);
      }
    });
    make('eyePupil', (m) => {
      for (const s of [-1, 1]) {
        slitEye(m, s, [0.56 * s, 0.265, 0.55], [0.86 * s, 0.40, 0.32], 0.062, 0.036, 0.068, -0.24, 0.022);
      }
    });
    make('eyeGlint', (m) => {
      for (const s of [-1, 1]) {
        slitEye(m, s, [0.56 * s, 0.282, 0.59], [0.86 * s, 0.40, 0.32], 0.080, 0.024, 0.018, -0.1, 0.008);
      }
    });

    make('brow', (m) => {
      for (const s of [-1, 1]) {
        curvedHorn(m, [
          [0.34 * s, 0.38, 0.90, 0.06, 0.05],
          [0.54 * s, 0.43, 0.54, 0.11, 0.09],
          [0.64 * s, 0.52, 0.06, 0.13, 0.10],
          [0.54 * s, 0.54, -0.34, 0.08, 0.07]
        ], 0.35, 0.55, 0.45);
      }
    });

    make('nose', (m) => {
      const u = [U_WHITE, 0.5];
      for (const s of [-1, 1]) {
        m.flatQuad(
          [0.10 * s, 0.23, 1.24], [0.17 * s, 0.21, 1.24],
          [0.14 * s, 0.17, 1.36], [0.09 * s, 0.18, 1.36],
          u, u, u, u, [0, 0, 1.1]
        );
      }
    });

    T.horns = [0, 1, 2, 3].map((k) => {
      const m = new MeshBuilder();
      if (k === 0) {
        return m.build();
      }
      for (const s of [-1, 1]) {
        if (k === 1) {
          curvedHorn(m, [
            [0.44 * s, 0.48, -0.22, 0.11, 0.08],
            [0.56 * s, 0.56, -0.58, 0.07, 0.05],
            [0.64 * s, 0.60, -0.94, 0.006, 0.006]
          ], 0.55, 1.0);
          curvedHorn(m, [
            [0.74 * s, 0.16, -0.28, 0.09, 0.07],
            [0.90 * s, 0.20, -0.68, 0.006, 0.006]
          ], 0.55, 1.0);
        } else if (k === 2) {
          curvedHorn(m, [
            [0.42 * s, 0.50, -0.14, 0.17, 0.13],
            [0.64 * s, 0.64, -0.66, 0.12, 0.09],
            [0.80 * s, 0.74, -1.24, 0.06, 0.05],
            [0.86 * s, 0.78, -1.62, 0.006, 0.006]
          ], 0.55, 1.0);
          curvedHorn(m, [
            [0.74 * s, 0.18, -0.24, 0.13, 0.09],
            [0.98 * s, 0.24, -0.68, 0.08, 0.055],
            [1.14 * s, 0.28, -1.10, 0.006, 0.006]
          ], 0.55, 1.0);
          curvedHorn(m, [
            [0.70 * s, 0.26, 0.08, 0.09, 0.06],
            [0.94 * s, 0.32, -0.34, 0.006, 0.006]
          ], 0.55, 1.0);
        } else {
          curvedHorn(m, [
            [0.38 * s, 0.50, -0.04, 0.27, 0.21],
            [0.68 * s, 0.66, -0.44, 0.22, 0.17],
            [0.88 * s, 0.76, -0.96, 0.15, 0.11],
            [0.86 * s, 0.80, -1.42, 0.07, 0.05],
            [0.74 * s, 0.78, -1.68, 0.008, 0.008]
          ], 0.55, 1.0);
          curvedHorn(m, [
            [0.72 * s, 0.18, -0.18, 0.18, 0.13],
            [0.98 * s, 0.26, -0.60, 0.12, 0.085],
            [1.08 * s, 0.30, -1.06, 0.008, 0.008]
          ], 0.55, 1.0);
          curvedHorn(m, [
            [0.62 * s, 0.38, 0.16, 0.12, 0.085],
            [0.88 * s, 0.46, -0.24, 0.065, 0.048],
            [0.96 * s, 0.48, -0.54, 0.006, 0.006]
          ], 0.55, 1.0);
        }
      }
      return m.build();
    });

    make('bossHorns', (m) => {
      for (const s of [-1, 1]) {
        curvedHorn(m, [
          [0.34 * s, 0.56, 0.18, 0.28, 0.19],
          [0.50 * s, 0.86, -0.46, 0.22, 0.15],
          [0.62 * s, 1.12, -1.26, 0.15, 0.10],
          [0.66 * s, 1.26, -2.02, 0.07, 0.05],
          [0.60 * s, 1.30, -2.48, 0.008, 0.008]
        ], 0.55, 1.0);
        curvedHorn(m, [
          [0.76 * s, 0.22, -0.10, 0.18, 0.12],
          [1.00 * s, 0.38, -0.72, 0.11, 0.075],
          [1.10 * s, 0.46, -1.32, 0.008, 0.008]
        ], 0.55, 1.0);
        curvedHorn(m, [
          [0.66 * s, 0.42, 0.26, 0.11, 0.075],
          [0.88 * s, 0.54, -0.24, 0.006, 0.006]
        ], 0.55, 1.0);
      }
      curvedHorn(m, [
        [0, 0.64, 0.14, 0.14, 0.075],
        [0, 0.82, -0.50, 0.095, 0.055],
        [0, 0.86, -1.04, 0.006, 0.006]
      ], 0.55, 1.0);
    });

    make('wing', (m) => {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          ridgeBlade(m, [s * 0.64, 0.40 - i * 0.06, -0.36 - i * 0.16], [s, 0.40 - i * 0.18, -0.52 - i * 0.22], 1.5 - i * 0.26, 0.24, 0.06, 0.55, 1.0);
        }
      }
    });

    const crownWall = (m, inner) => {
      const N = 10;
      const R0 = inner ? 0.40 : 0.48;
      const at = (i, y, r) => [Math.cos((i / N) * Math.PI * 2 - Math.PI / 2) * r, y, Math.sin((i / N) * Math.PI * 2 - Math.PI / 2) * r];
      const u = [U_WHITE, 0.5];
      for (let i = 0; i < N; i++) {
        const hi = i % 2 ? 0.78 : 0.36;
        const hj = i % 2 ? 0.36 : 0.78;
        const ri = R0 + hi * 0.22;
        const rj = R0 + hj * 0.22;
        const mid = at(i + 0.5, 0.25, inner ? 4 : 0);
        m.flatQuad(at(i, 0, R0), at(i + 1, 0, R0), at(i + 1, hj, rj), at(i, hi, ri), u, u, u, u, mid);
      }
    };
    make('crown', (m) => crownWall(m, false));
    make('crownIn', (m) => crownWall(m, true));
    make('crownBand', (m) => {
      const N = 10;
      const at = (i, y, r) => [Math.cos((i / N) * Math.PI * 2 - Math.PI / 2) * r, y, Math.sin((i / N) * Math.PI * 2 - Math.PI / 2) * r];
      const u = [U_WHITE, 0.5];
      for (let i = 0; i < N; i++) {
        m.flatQuad(at(i, -0.02, 0.50), at(i + 1, -0.02, 0.50), at(i + 1, 0.16, 0.53), at(i, 0.16, 0.53), u, u, u, u, [0, 0, 0]);
      }
    });
    for (const k of ['crown', 'crownIn', 'crownBand']) T[k].scale(1.16, 1.08, 1.16).translate(0, 0.68, -0.34);

    make('hatHorns', (m) => {
      for (const s of [-1, 1]) {
        curvedHorn(m, [
          [0.34 * s, 0.02, 0.04, 0.16, 0.15],
          [0.54 * s, 0.34, -0.08, 0.13, 0.12],
          [0.72 * s, 0.68, -0.26, 0.085, 0.08],
          [0.64 * s, 0.96, -0.44, 0.014, 0.014]
        ], 0.55, 1.0);
      }
    });
    make('hatHornsBand', (m) => {
      for (const s of [-1, 1]) {
        addEllipsoid(m, 0.36 * s, 0.05, 0.04, 0.19, 0.075, 0.18, 10, 6);
      }
    });

    make('hatHalo', (m) => {
      const N = 22;
      const R = 0.58;
      const r = 0.085;
      const ringPts = (a, b) => [
        (R + Math.cos(b) * r) * Math.cos(a),
        0.54 + Math.sin(b) * r,
        (R + Math.cos(b) * r) * Math.sin(a)
      ];
      const segB = 8;
      const u = [U_WHITE, 0.5];
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2;
        const a1 = ((i + 1) / N) * Math.PI * 2;
        for (let j = 0; j < segB; j++) {
          const b0 = (j / segB) * Math.PI * 2;
          const b1 = ((j + 1) / segB) * Math.PI * 2;
          const c = [R * Math.cos((a0 + a1) * 0.5), 0.54, R * Math.sin((a0 + a1) * 0.5)];
          m.flatQuad(ringPts(a0, b0), ringPts(a1, b0), ringPts(a1, b1), ringPts(a0, b1), u, u, u, u, c);
        }
      }
    });
    make('hatHaloStar', (m) => {
      addEllipsoid(m, 0, 0.56, 0.62, 0.16, 0.24, 0.10, 8, 6);
      addEllipsoid(m, 0, 0.56, 0.62, 0.24, 0.12, 0.10, 8, 6);
    });

    const royalWall = (m, inner) => {
      const N = 14;
      const R0 = inner ? 0.50 : 0.60;
      const at = (i, y, r) => [Math.cos((i / N) * Math.PI * 2 - Math.PI / 2) * r, y, Math.sin((i / N) * Math.PI * 2 - Math.PI / 2) * r];
      const u = [U_WHITE, 0.5];
      for (let i = 0; i < N; i++) {
        const hi = i % 2 ? 1.05 : 0.48;
        const hj = i % 2 ? 0.48 : 1.05;
        const ri = R0 + hi * 0.24;
        const rj = R0 + hj * 0.24;
        const mid = at(i + 0.5, 0.35, inner ? 4 : 0);
        m.flatQuad(at(i, 0, R0), at(i + 1, 0, R0), at(i + 1, hj, rj), at(i, hi, ri), u, u, u, u, mid);
      }
    };
    make('royalCrown', (m) => royalWall(m, false));
    make('royalCrownIn', (m) => royalWall(m, true));
    make('royalVelvet', (m) => {
      addEllipsoid(m, 0, 0.54, 0, 0.50, 0.38, 0.50, 12, 8);
    });
    make('royalGems', (m) => {
      addEllipsoid(m, 0, 1.06, 0.0, 0.19, 0.28, 0.19, 6, 4);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addEllipsoid(m, Math.cos(a) * 0.64, 0.26, Math.sin(a) * 0.64, 0.11, 0.13, 0.11, 6, 4);
      }
    });
    return T;
  }

  function addEllipsoid(out, cx, cy, cz, rx, ry, rz, segU = 12, segV = 8, rot = [0, 0, 0], uVal = U_WHITE) {
    const [ax, ay, az] = rot;
    const cxr = Math.cos(ax), sxr = Math.sin(ax);
    const cyr = Math.cos(ay), syr = Math.sin(ay);
    const czr = Math.cos(az), szr = Math.sin(az);
    const xform = (x, y, z) => {
      let x1 = x, y1 = y * cxr - z * sxr, z1 = y * sxr + z * cxr;
      let x2 = x1 * cyr + z1 * syr, y2 = y1, z2 = -x1 * syr + z1 * cyr;
      return [x2 * czr - y2 * szr, x2 * szr + y2 * czr, z2];
    };
    const base = out.pos.length / 3;
    for (let iv = 0; iv <= segV; iv++) {
      const phi = (iv / segV) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      for (let iu = 0; iu <= segU; iu++) {
        const theta = (iu / segU) * Math.PI * 2;
        const ct = Math.cos(theta), st = Math.sin(theta);
        const lx = sp * ct * rx, ly = cp * ry, lz = sp * st * rz;
        const [px, py, pz] = xform(lx, ly, lz);
        const [nx, ny, nz] = xform(sp * ct / Math.max(1e-4, rx), cp / Math.max(1e-4, ry), sp * st / Math.max(1e-4, rz));
        const nl = Math.hypot(nx, ny, nz) || 1;
        out.pos.push(cx + px, cy + py, cz + pz);
        out.nor.push(nx / nl, ny / nl, nz / nl);
        out.uv.push(uVal, 0.5);
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = base + iv * stride + iu;
        const b = a + 1;
        const c = a + stride + 1;
        const d = a + stride;
        if (iv > 0) out.idx.push(a, b, d);
        if (iv < segV - 1) out.idx.push(b, c, d);
      }
    }
  }

  function cuteRing(w, h, flatTop = 0, drop = -0.02) {
    return [
      [w * 0.86, drop],
      [w * 1.00, h * 0.22],
      [w * 0.96, h * 0.56],
      [w * 0.78, h * (0.84 + flatTop * 0.08)],
      [w * 0.44, h * (0.97 + flatTop * 0.03)],
      [0.0, h]
    ];
  }

  function buildAnimalHead(type, colors = []) {
    const coat = colors[0] || '#C8844A';
    const sub = colors[1] || '#FFFFFF';
    const mk = (fn) => { const m = new MeshBuilder(); fn(m); return m.build(); };
    const skullOf = (rows, w = 0.86, h = 0.72, zMin = -0.78, zMax = 1.32) => mk((m) => m.smoothLoft(rows, { w, h, zMin, zMax }));
    const chinRing = (w, d) => [[0.0, -d], [w * 0.46, -d * 0.94], [w * 0.80, -d * 0.62], [w * 0.92, -d * 0.18], [0.86 * w, 0.02]];
    const defaultChin = (zMax = 1.24, wMax = 0.78) => mk((m) => m.smoothLoft([
      [-0.66, chinRing(wMax * 0.72, 0.20)],
      [-0.18, chinRing(wMax, 0.26)],
      [0.36,  chinRing(wMax * 0.88, 0.24)],
      [0.86,  chinRing(wMax * 0.64, 0.19)],
      [zMax,  chinRing(wMax * 0.30, 0.10)]
    ], { w: wMax, h: 0.26, zMin: -0.68, zMax: zMax + 0.04, cy: 0.45 }));

    let skull;
    let chin = defaultChin(1.18, 0.78);
    const parts = [];
    const addBall = (color, cx, cy, cz, rx, ry, rz, rot = [0, 0, 0], u = 12, v = 8) => {
      parts.push({ g: mk((m) => addEllipsoid(m, cx, cy, cz, rx, ry, rz, u, v, rot)), color });
    };
    const addPair = (color, cx, cy, cz, rx, ry, rz, rot = [0, 0, 0], u = 10, v = 8) => {
      for (const s of [-1, 1]) addBall(color, cx * s, cy, cz, rx, ry, rz, [rot[0], rot[1] * s, rot[2] * s], u, v);
    };
    const addEarHorn = (color, pts, tip) => {
      parts.push({
        g: mk((m) => {
          for (const s of [-1, 1]) curvedHorn(m, pts.map(([x, y, z, ra, rs]) => [x * s, y, z, ra, rs]), 0.55, 1.0);
        }),
        color, tip
      });
    };

    if (type === 'capybara') {
      skull = skullOf([
        [-0.76, cuteRing(0.62, 0.54, 0.4)],
        [-0.30, cuteRing(0.84, 0.72, 0.5)],
        [0.24,  cuteRing(0.80, 0.74, 0.6)],
        [0.74,  cuteRing(0.68, 0.68, 0.7)],
        [1.14,  cuteRing(0.58, 0.58, 0.6)],
        [1.32,  cuteRing(0.42, 0.42, 0.3)],
        [1.40,  cuteRing(0.22, 0.22, 0.0)]
      ], 0.84, 0.74, -0.78, 1.42);
      chin = defaultChin(1.30, 0.76);
      addPair('#6E4222', 0.62, 0.68, -0.26, 0.16, 0.19, 0.12, [0, 0.25, -0.35]);
      addPair('#3E2210', 0.63, 0.67, -0.20, 0.09, 0.11, 0.07, [0, 0.25, -0.35]);
      addBall('#543018', 0, 0.34, 1.24, 0.40, 0.24, 0.22);
      addPair('#1E1008', 0.16, 0.38, 1.41, 0.065, 0.055, 0.045);
      addPair('#161018', 0.62, 0.48, 0.46, 0.11, 0.09, 0.13);
      addPair('#FFFFFF', 0.69, 0.51, 0.52, 0.036, 0.034, 0.036);
      addPair('#8A5830', 0.60, 0.56, 0.46, 0.13, 0.055, 0.16, [0, 0, -0.18]);
      addBall('#FF8A14', 0, 0.90, 0.18, 0.28, 0.21, 0.28, [0, 0, 0], 14, 10);
      addBall('#FFA834', -0.06, 0.96, 0.24, 0.10, 0.07, 0.10);
      addBall('#2EC438', 0.12, 1.12, 0.14, 0.14, 0.045, 0.07, [0.15, 0.3, 0.38]);
      addBall('#5C3818', 0, 1.10, 0.18, 0.035, 0.05, 0.035);
      addPair('#623A1C', 0.66, -0.06, 0.24, 0.18, 0.13, 0.22, [0, 0.2, 0]);
    } else if (type === 'pig') {
      const isSpotted = coat === '#FAF3EC';
      skull = skullOf([
        [-0.74, cuteRing(0.62, 0.56, 0.1)],
        [-0.24, cuteRing(0.88, 0.76, 0.2)],
        [0.30,  cuteRing(0.84, 0.72, 0.1)],
        [0.78,  cuteRing(0.68, 0.58, 0.0)],
        [1.12,  cuteRing(0.46, 0.42, 0.0)],
        [1.24,  cuteRing(0.24, 0.24, 0.0)]
      ], 0.88, 0.76, -0.76, 1.26);
      chin = defaultChin(1.16, 0.80);
      addBall('#FF85A8', 0, 0.26, 1.22, 0.38, 0.25, 0.20, [0, 0, 0], 14, 10);
      addPair('#5A182C', 0.14, 0.27, 1.38, 0.065, 0.095, 0.045);
      addEarHorn(isSpotted ? '#F2D2C8' : '#FFA6C0', [
        [0.52, 0.62, -0.14, 0.22, 0.13],
        [0.74, 0.84, 0.02, 0.14, 0.09],
        [0.86, 0.94, 0.18, 0.01, 0.01]
      ], isSpotted ? '#6E463A' : '#FF7EA4');
      addEarHorn('#FF6B94', [
        [0.54, 0.62, -0.06, 0.14, 0.08],
        [0.78, 0.86, 0.12, 0.01, 0.01]
      ]);
      if (isSpotted) addPair('#4A342B', 0.52, 0.48, 0.56, 0.17, 0.15, 0.18);
      addPair('#14101A', 0.50, 0.46, 0.66, 0.12, 0.13, 0.12);
      addPair('#FFFFFF', 0.54, 0.51, 0.74, 0.044, 0.048, 0.044);
      addPair('#FF7A9E', 0.66, 0.24, 0.68, 0.14, 0.09, 0.13);
      addPair(isSpotted ? '#543A30' : '#FF6F98', 0.72, -0.08, 0.38, 0.18, 0.14, 0.22, [0, 0.25, 0]);
    } else if (type === 'dog') {
      skull = skullOf([
        [-0.74, cuteRing(0.60, 0.54, 0.1)],
        [-0.24, cuteRing(0.86, 0.74, 0.2)],
        [0.28,  cuteRing(0.80, 0.68, 0.1)],
        [0.74,  cuteRing(0.58, 0.50, 0.0)],
        [1.12,  cuteRing(0.40, 0.36, 0.0)],
        [1.34,  cuteRing(0.22, 0.22, 0.0)]
      ], 0.86, 0.74, -0.76, 1.36);
      chin = defaultChin(1.26, 0.76);
      addEarHorn(coat, [
        [0.44, 0.62, -0.16, 0.24, 0.14],
        [0.58, 0.94, -0.10, 0.14, 0.09],
        [0.64, 1.18, -0.02, 0.01, 0.01]
      ], coat);
      addEarHorn('#FFF0E6', [
        [0.46, 0.64, -0.08, 0.15, 0.08],
        [0.60, 1.06, 0.00, 0.01, 0.01]
      ]);
      addPair('#FFFFFF', 0.30, 0.20, 0.94, 0.24, 0.18, 0.28);
      addBall('#FFFFFF', 0, 0.24, 1.12, 0.30, 0.22, 0.24);
      addBall('#18141E', 0, 0.34, 1.34, 0.14, 0.11, 0.11);
      addBall('#FFFFFF', -0.04, 0.38, 1.42, 0.035, 0.025, 0.025);
      addPair('#14101C', 0.48, 0.48, 0.58, 0.12, 0.13, 0.12);
      addPair('#FFFFFF', 0.52, 0.53, 0.66, 0.045, 0.048, 0.045);
      addPair('#FFF7E6', 0.34, 0.62, 0.64, 0.085, 0.055, 0.065);
    } else if (type === 'cat' || type === 'bananacat') {
      const isBanana = type === 'bananacat';
      skull = skullOf([
        [-0.72, cuteRing(0.58, 0.52, 0.1)],
        [-0.22, cuteRing(0.84, 0.72, 0.15)],
        [0.32,  cuteRing(0.80, 0.68, 0.1)],
        [0.82,  cuteRing(0.58, 0.50, 0.0)],
        [1.14,  cuteRing(0.34, 0.30, 0.0)],
        [1.22,  cuteRing(0.18, 0.18, 0.0)]
      ], 0.84, 0.72, -0.74, 1.24);
      chin = defaultChin(1.14, 0.74);
      if (isBanana) {
        addBall('#FFFFFF', 0, 0.34, 0.58, 0.64, 0.54, 0.58, [0, 0, 0], 14, 10);
        const peel = (pts) => parts.push({ g: mk((m) => curvedHorn(m, pts, 0.55, 1.0)), color: '#FFE024', tip: '#9A6414' });
        peel([[0, 0.66, -0.05, 0.24, 0.42], [0, 1.06, -0.52, 0.18, 0.34], [0, 1.18, -1.12, 0.04, 0.10]]);
        for (const s of [-1, 1]) {
          peel([[0.64 * s, 0.36, -0.05, 0.28, 0.18], [1.08 * s, 0.44, -0.50, 0.22, 0.14], [1.26 * s, 0.34, -1.04, 0.05, 0.04]]);
        }
        addEarHorn('#FFFFFF', [[0.34, 0.66, 0.32, 0.16, 0.10], [0.46, 0.94, 0.38, 0.01, 0.01]]);
        addEarHorn('#FF98B8', [[0.35, 0.67, 0.38, 0.09, 0.06], [0.44, 0.88, 0.42, 0.01, 0.01]]);
      } else {
        addEarHorn(coat, [[0.42, 0.60, -0.08, 0.24, 0.13], [0.58, 0.98, 0.02, 0.12, 0.07], [0.64, 1.16, 0.08, 0.01, 0.01]], coat);
        addEarHorn('#FF94B4', [[0.44, 0.62, 0.00, 0.14, 0.07], [0.58, 1.02, 0.08, 0.01, 0.01]]);
      }
      addPair('#FFFFFF', 0.18, 0.18, 1.04, 0.18, 0.13, 0.16);
      addBall('#FF6B94', 0, 0.28, 1.19, 0.11, 0.08, 0.09);
      addPair('#14101C', 0.44, 0.45, 0.68, 0.13, 0.14, 0.12);
      addPair('#FFFFFF', 0.48, 0.50, 0.76, 0.05, 0.055, 0.048);
      addPair('#FF88AA', 0.56, 0.26, 0.78, 0.11, 0.065, 0.09);
      for (const s of [-1, 1]) {
        for (const dy of [-0.04, 0.06]) {
          parts.push({
            g: mk((m) => curvedHorn(m, [[0.46 * s, 0.22 + dy, 0.92, 0.024, 0.024], [0.88 * s, 0.20 + dy * 1.6, 0.86, 0.008, 0.008]], 0.5, 0.5)),
            color: '#2A202C'
          });
        }
      }
    } else if (type === 'shark') {
      skull = skullOf([
        [-0.80, cuteRing(0.60, 0.54, 0.1)],
        [-0.32, cuteRing(0.84, 0.68, 0.1)],
        [0.24,  cuteRing(0.76, 0.62, 0.0)],
        [0.76,  cuteRing(0.58, 0.46, 0.0)],
        [1.22,  cuteRing(0.38, 0.30, 0.0)],
        [1.54,  cuteRing(0.16, 0.14, 0.0)]
      ], 0.84, 0.68, -0.82, 1.56);
      chin = defaultChin(1.36, 0.72);
      parts.push({
        g: mk((m) => ridgeBlade(m, [0, 0.56, -0.22], [0, 0.86, -0.52], 1.24, 0.42, 0.11, 0.55, 1.0)),
        color: '#3B74A8', tip: '#244C74'
      });
      parts.push({
        g: mk((m) => {
          for (const s of [-1, 1]) ridgeBlade(m, [0.68 * s, 0.06, -0.34], [0.82 * s, -0.06, -0.58], 1.02, 0.34, 0.08, 0.55, 1.0);
        }),
        color: '#4C86BA', tip: '#2A5884'
      });
      addPair('#10141C', 0.58, 0.36, 0.58, 0.10, 0.09, 0.14);
      addPair('#FFFFFF', 0.64, 0.40, 0.64, 0.032, 0.032, 0.032);
      for (const s of [-1, 1]) {
        for (let g = 0; g < 3; g++) {
          addBall('#1C344C', 0.78 * s, 0.24, -0.02 - g * 0.16, 0.03, 0.15, 0.035);
        }
      }
    } else if (type === 'duck') {
      skull = skullOf([
        [-0.70, cuteRing(0.58, 0.54, 0.1)],
        [-0.20, cuteRing(0.84, 0.74, 0.1)],
        [0.32,  cuteRing(0.78, 0.70, 0.0)],
        [0.76,  cuteRing(0.56, 0.50, 0.0)],
        [1.00,  cuteRing(0.28, 0.26, 0.0)]
      ], 0.84, 0.74, -0.72, 1.02);
      chin = defaultChin(1.06, 0.70);
      addBall('#FF8A14', 0, 0.22, 1.14, 0.44, 0.15, 0.42, [0, 0, 0], 14, 10);
      addBall('#E06808', 0, 0.28, 1.08, 0.26, 0.09, 0.22);
      parts.push({
        g: mk((m) => {
          curvedHorn(m, [[0, 0.70, 0.04, 0.10, 0.08], [0, 0.98, -0.14, 0.05, 0.04], [0, 1.08, -0.34, 0.01, 0.01]], 0.55, 1.0);
          curvedHorn(m, [[0, 0.68, -0.12, 0.08, 0.06], [0, 0.88, -0.34, 0.01, 0.01]], 0.55, 1.0);
        }),
        color: '#FFE034', tip: '#FFF4A8'
      });
      addPair('#14101A', 0.52, 0.48, 0.50, 0.13, 0.14, 0.13);
      addPair('#FFFFFF', 0.56, 0.53, 0.58, 0.05, 0.054, 0.05);
      addPair('#FF7C9C', 0.66, 0.28, 0.54, 0.13, 0.08, 0.12);
      addPair('#FFD422', 0.76, 0.16, -0.22, 0.16, 0.12, 0.34, [0, 0.35, -0.2]);
    } else if (type === 'frog') {
      skull = skullOf([
        [-0.72, cuteRing(0.60, 0.46, 0.3)],
        [-0.20, cuteRing(0.88, 0.58, 0.35)],
        [0.34,  cuteRing(0.84, 0.54, 0.25)],
        [0.82,  cuteRing(0.64, 0.42, 0.1)],
        [1.14,  cuteRing(0.38, 0.26, 0.0)],
        [1.24,  cuteRing(0.18, 0.14, 0.0)]
      ], 0.88, 0.58, -0.74, 1.26);
      chin = defaultChin(1.16, 0.80);
      addPair('#2EC428', 0.44, 0.66, 0.34, 0.26, 0.26, 0.24, [0, 0, 0], 14, 10);
      addPair('#FFFFFF', 0.46, 0.68, 0.48, 0.19, 0.20, 0.15, [0, 0, 0], 12, 8);
      addPair('#101018', 0.47, 0.68, 0.58, 0.12, 0.13, 0.09);
      addPair('#FFFFFF', 0.50, 0.74, 0.64, 0.045, 0.048, 0.04);
      addPair('#FF789C', 0.68, 0.24, 0.62, 0.15, 0.09, 0.14);
      addPair('#165A18', 0.16, 0.32, 1.12, 0.045, 0.035, 0.04);
    } else if (type === 'panda') {
      skull = skullOf([
        [-0.74, cuteRing(0.62, 0.56, 0.1)],
        [-0.24, cuteRing(0.88, 0.76, 0.15)],
        [0.32,  cuteRing(0.84, 0.72, 0.1)],
        [0.80,  cuteRing(0.62, 0.54, 0.0)],
        [1.12,  cuteRing(0.38, 0.34, 0.0)],
        [1.22,  cuteRing(0.20, 0.20, 0.0)]
      ], 0.88, 0.76, -0.76, 1.24);
      chin = defaultChin(1.14, 0.78);
      addPair('#181620', 0.58, 0.74, -0.14, 0.24, 0.24, 0.15, [0, 0.2, -0.25], 12, 10);
      addPair('#181620', 0.48, 0.44, 0.62, 0.20, 0.17, 0.16, [0, 0, -0.25]);
      addPair('#FFFFFF', 0.50, 0.46, 0.74, 0.075, 0.08, 0.06);
      addPair('#101018', 0.51, 0.46, 0.78, 0.045, 0.05, 0.04);
      addBall('#181620', 0, 0.28, 1.22, 0.16, 0.11, 0.11);
      addPair('#181620', 0.70, -0.06, 0.34, 0.19, 0.14, 0.22, [0, 0.25, 0]);
    } else {
      skull = skullOf([
        [-0.74, cuteRing(0.60, 0.54, 0.3)],
        [-0.24, cuteRing(0.86, 0.70, 0.35)],
        [0.32,  cuteRing(0.82, 0.66, 0.25)],
        [0.80,  cuteRing(0.62, 0.52, 0.1)],
        [1.14,  cuteRing(0.38, 0.34, 0.0)],
        [1.24,  cuteRing(0.20, 0.20, 0.0)]
      ], 0.86, 0.70, -0.76, 1.26);
      chin = defaultChin(1.16, 0.78);
      addBall('#3C6E18', 0, 0.64, 0.16, 0.46, 0.12, 0.50);
      for (const [bx, by, bz, rx, ry, rz] of [
        [-0.16, 0.74, 0.36, 0.20, 0.18, 0.22], [0.16, 0.74, 0.36, 0.20, 0.18, 0.22],
        [-0.18, 0.78, 0.12, 0.21, 0.20, 0.22], [0.18, 0.78, 0.12, 0.21, 0.20, 0.22],
        [-0.14, 0.74, -0.12, 0.18, 0.17, 0.20], [0.14, 0.74, -0.12, 0.18, 0.17, 0.20]
      ]) {
        addBall('#FF54C0', bx, by, bz, rx, ry, rz, [0, 0, 0], 10, 8);
      }
      addBall('#B81C78', 0, 0.79, 0.14, 0.04, 0.16, 0.42);
      addPair('#C8D4E4', 0.82, 0.22, -0.06, 0.14, 0.07, 0.07);
      addPair('#FFE054', 0.96, 0.22, -0.06, 0.09, 0.14, 0.14);
      addPair('#16280C', 0.52, 0.42, 0.64, 0.15, 0.12, 0.13);
      addPair('#FFF268', 0.54, 0.42, 0.70, 0.11, 0.09, 0.09);
      addPair('#101018', 0.56, 0.42, 0.76, 0.045, 0.06, 0.045);
    }

    return { skull, chin, parts };
  }

  function paintMerge(parts) {
    const THREE = global.THREE;
    const pos = [];
    const nor = [];
    const uv = [];
    const col = [];
    const idx = [];
    for (const { g, color = '#FFFFFF', tip, skin } of parts) {
      if (!g || !g.attributes.position || g.attributes.position.count === 0) continue;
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

  function bellyColor(colors, opts = {}) {
    if (opts.belly) return opts.belly;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(colors[0].slice(i, i + 2), 16));
    if (r > 180 && g < 85 && b < 100) return '#FF56B0';
    if (g > 150 && r < 110 && b < 110) return '#CCE052';
    if (b > 170 && r < 90 && g < 140) return '#70DAFF';
    if (r > 170 && g > 130 && b < 70) return '#EFE0BE';
    return mixHex(mixHex(colors[0], colors[1] || '#FFFFFF', 0.48), '#FFFFFF', 0.16);
  }

  function drawReptileScales(ctx, x0, x1, strength = 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, 0, x1 - x0, 256);
    ctx.clip();
    const sw = 24;
    const sh = 24;
    for (let row = -1; row < 12; row++) {
      for (let col = -1; col < 16; col++) {
        const cx = x0 + col * sw + (row % 2) * (sw * 0.5);
        const cy = row * sh;
        ctx.strokeStyle = `rgba(14, 4, 22, ${0.24 * strength})`;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(cx - sw * 0.5, cy);
        ctx.quadraticCurveTo(cx, cy + sh * 0.64, cx + sw * 0.5, cy);
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 255, 255, ${0.13 * strength})`;
        ctx.beginPath();
        ctx.moveTo(cx, cy - sh * 0.36);
        ctx.lineTo(cx + sw * 0.28, cy - sh * 0.06);
        ctx.lineTo(cx, cy + sh * 0.14);
        ctx.lineTo(cx - sw * 0.28, cy - sh * 0.06);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function paintSkin(drawPattern, colors, spikeColor, opts = {}) {
    const { scales = true, full = false, gloss = 1, belly: forcedBelly = null } = opts;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    const belly = bellyColor(colors, { belly: forcedBelly });
    ctx.fillStyle = belly;
    ctx.fillRect(0, 0, 512, 256);

    const tile = document.createElement('canvas');
    tile.width = 128;
    tile.height = 128;
    drawPattern(tile.getContext('2d'));
    ctx.imageSmoothingEnabled = true;
    if (full) {
      ctx.drawImage(tile, 0, 0, 231, 256);
      ctx.drawImage(tile, 231, 0, 231, 256);
    } else {
      ctx.drawImage(tile, 92, 0, 278, 256);
    }

    if (scales) drawReptileScales(ctx, full ? 0 : 76, full ? 462 : 386, typeof scales === 'number' ? scales : 1);

    if (!full) {
      for (const [x0, x1] of [[72, 134], [390, 328]]) {
        const g = ctx.createLinearGradient(x0, 0, x1, 0);
        g.addColorStop(0, belly);
        g.addColorStop(1, `${belly}00`);
        ctx.fillStyle = g;
        ctx.fillRect(Math.min(x0, x1), 0, 62, 256);
      }
    }

    if (gloss > 0) {
      const shine = ctx.createLinearGradient(166, 0, 296, 0);
      shine.addColorStop(0, 'rgba(255,255,255,0)');
      shine.addColorStop(0.32, `rgba(255,255,255,${0.10 * gloss})`);
      shine.addColorStop(0.50, `rgba(255,255,255,${0.26 * gloss})`);
      shine.addColorStop(0.68, `rgba(255,255,255,${0.10 * gloss})`);
      shine.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = shine;
      ctx.fillRect(166, 0, 130, 256);

      for (const sx of [136, 326]) {
        const sub = ctx.createLinearGradient(sx - 20, 0, sx + 20, 0);
        sub.addColorStop(0, 'rgba(255,255,255,0)');
        sub.addColorStop(0.5, `rgba(255,255,255,${0.14 * gloss})`);
        sub.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sub;
        ctx.fillRect(sx - 20, 0, 40, 256);
      }
    }

    const rim = ctx.createLinearGradient(0, 0, 0, 256);
    rim.addColorStop(0, 'rgba(24, 6, 30, 0.34)');
    rim.addColorStop(0.14, 'rgba(24, 6, 30, 0.08)');
    rim.addColorStop(0.24, 'rgba(24, 6, 30, 0)');
    rim.addColorStop(0.84, 'rgba(255, 255, 255, 0)');
    rim.addColorStop(0.94, 'rgba(255, 255, 255, 0.14)');
    rim.addColorStop(1, 'rgba(20, 6, 26, 0.18)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, 462, 256);

    const sp = ctx.createLinearGradient(0, 128, 0, 0);
    sp.addColorStop(0, spikeColor);
    sp.addColorStop(0.55, mixHex(spikeColor, '#FFFFFF', 0.42));
    sp.addColorStop(1, mixHex(spikeColor, '#FFFFFF', 0.78));
    ctx.fillStyle = sp;
    ctx.fillRect(462, 0, 32, 128);
    const fin = ctx.createLinearGradient(0, 256, 0, 128);
    fin.addColorStop(0, belly);
    fin.addColorStop(0.6, mixHex(belly, spikeColor, 0.55));
    fin.addColorStop(1, mixHex(spikeColor, '#FFFFFF', 0.45));
    ctx.fillStyle = fin;
    ctx.fillRect(462, 128, 32, 128);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(494, 0, 18, 256);
    return c;
  }

  global.WormGame = global.WormGame || {};
  global.WormGame.models = {
    evoOf, bodyOf, buildSegment, buildTail, buildHeadParts, buildAnimalHead, inflate, paintMerge, paintSkin, mixHex, bellyColor
  };
})(window);
