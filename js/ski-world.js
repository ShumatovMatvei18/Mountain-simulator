'use strict';
// Трасса лыжника: длинный склон, заданный формулой. s — метры вниз по трассе (z = -s), d — отступ от оси
class SkiWorld {
  constructor(seed, M) {
    this.M = M; this.zones = M.zones; const Z = M.zones; this.L = M.L; this.finish = M.finish; this.seed = seed; const n = this.L + 400, r = this.r = U.rng(seed);
    this.Y = new Float32Array(n); this.C = new Float32Array(n); this.Wd = new Float32Array(n); this.K = new Float32Array(n); this.F = new Float32Array(n);
    const lerpZ = (s, k) => { let i = Z.length - 1; while (i > 0 && Z[i].s > s) i--; const a = Z[i], b = Z[i + 1]; return b ? U.lerp(a[k], b[k], U.smooth(b.s - 60, b.s + 10, s)) : a[k]; };
    let y = 0; const ph = r() * 7, p2 = r() * 7;
    for (let s = 0; s < n; s++) {
      let g = lerpZ(s, 'g') * (1 + (.34 * Math.sin(s / 61 + ph) + .16 * Math.sin(s / 23 + 2)) * (M.wave ?? 1)); g *= U.smooth(-60, 40, s); if (s > this.finish - 90) g *= U.smooth(this.finish + 40, this.finish - 90, s); if (s > this.finish + 40) g = -.10;
      y -= g; this.Y[s] = y; const e = U.smooth(30, 240, s) * (1 - .62 * M.damp(s)) * U.smooth(this.finish + 30, this.finish - 170, s);
      this.C[s] = e * (M.curve[0] * Math.sin(s / 158 + ph * .3) + M.curve[1] * Math.sin(s / 71 + p2)); this.Wd[s] = lerpZ(s, 'w') + 2.4 * Math.sin(s / 47);
      this.K[s] = M.canyon(s); this.F[s] = M.forest(s) * (1 - .75 * this.K[s]); // каньон и густота леса
    }
    // особенности рельефа
    this.gaps = M.gaps.map(g => ({ ...g, lip: g.big ? 3.6 : .9, run: g.big ? 34 : 12 })); this.kick = M.kick.map(([s, d, w, h, l]) => ({ s, d, w, h, l })); this.mog = M.mog; this.pipes = M.pipes;
    this.buildLine();
  }
  t(A, s) { s = U.clamp(s, 0, A.length - 1.01); const i = s | 0; return A[i] + (A[i + 1] - A[i]) * (s - i); }
  cx(s) { return this.t(this.C, s); } wd(s) { return this.t(this.Wd, s); } yb(s) { return s < 0 ? this.Y[0] - s * .12 : this.t(this.Y, s); }
  tan(s) { return (this.cx(s + 3) - this.cx(s - 3)) / 6; } // боковой уклон оси
  // безопасная линия: на ней препятствий не бывает
  buildLine() { const a = this.seed; this.safe = s => { const w = this.wd(s) * .52; return w * Math.sin(s / 53 + a) * .72 + w * .28 * Math.sin(s / 21 + a * 2); }; }
  zone(s) { const Z = this.zones; let i = Z.length - 1; while (i > 0 && Z[i].s > s) i--; return i; }

  h(x, z) {
    const s = -z, d = x - this.cx(s), ad = Math.abs(d), w = this.wd(s), cn = this.t(this.K, s); let y = this.yb(s);
    // сама трасса: лёгкая чаша, плавные волны
    y += .0022 * Math.min(ad, w) ** 2 + .85 * U.noise(x * .028 + 3, z * .024) * (this.M.wave ?? 1) + .30 * U.noise(x * .085, z * .075 + 7) * (this.M.wave ?? 1) * (1 - .5 * U.smooth(this.finish - 60, this.finish, s));
    for (const m of this.mog) if (s > m[0] - 8 && s < m[1] + 8) y += .42 * Math.sin(s * .86) * Math.sin(d * .8 + (Math.floor(s / 3.65) % 2) * 1.57) * U.smooth(m[0] - 8, m[0], s) * U.smooth(m[1] + 8, m[1], s) * U.smooth(w, w - 4, ad);
    if (ad > w - 3) {
      const o = ad - w, sd = d < 0 ? 0 : 50, nz = U.noise(x * .035 + sd, z * .03), rg = U.ridged(x * .021 + sd, z * .019, 4);
      const open = U.smooth(-2, 16, o) * (2.6 + nz * 2.2) + U.smooth(14, 62, o) * (13 + 16 * rg) + U.smooth(55, 80, o) * 9;
      const cany = U.smooth(-1, 13, o) * (13 + 7 * rg) + U.smooth(9, 44, o) * (26 + 22 * rg);
      y += U.lerp(open, cany, cn);
    }
    if (s > this.finish - 190) y = U.lerp(y, this.yb(s) + .3 * U.noise(x * .03, z * .03) + U.smooth(34, 90, ad) * 9, U.smooth(this.finish - 190, this.finish - 90, s));
    for (const [a, b, pw, ph] of this.pipes) if (s > a && s < b) y += ph * U.smooth(a, a + 34, s) * U.smooth(b, b - 26, s) * Math.pow(U.clamp((ad - 4) / (pw - 4)), 2.2) * U.smooth(w + 9, w, ad);
    for (const k of this.kick) { const q = s - (k.s - k.l); if (q > 0 && q < k.l + 1.2) { const e = U.smooth(k.w * .5 + 1.4, k.w * .5 - .2, Math.abs(d - k.d)); if (e > 0) { const t = q / k.l; y += e * k.h * (t <= 1 ? t * t * (1.35 - .35 * t) : Math.max(0, 1 - (q - k.l) / 1.0)); } } }
    for (const g of this.gaps) {
      if (s < g.s - g.run - 2 || s > g.s + g.w + 26) continue; const j = g.big ? 0 : 2.2 * Math.sin(d * .21 + g.s) + .8 * Math.sin(d * .6), a = g.s + j, b = a + g.w;
      const lt = U.smooth(g.s - g.run, g.s, s); if (s < a + .3) y += g.lip * lt * lt * U.smooth(w + 6, w - 2, ad); if (g.big && s > b) y -= 7 * U.smooth(b + 60, b, s);
      if (s > a && s < b) { const e = Math.min(s - a, b - s); y -= g.dp * U.smooth(0, g.big ? 3 : 1.1, e) * U.smooth(w + (g.big ? 75 : 8), w + (g.big ? 50 : 1), ad); }
    }
    return y;
  }
  n(x, z, o, e = .6) { const a = this.h(x + e, z) - this.h(x - e, z), b = this.h(x, z + e) - this.h(x, z - e), l = Math.hypot(a, 2 * e, b); o.x = -a / l; o.y = 2 * e / l; o.z = -b / l; return o; }
  gapAt(x, s, pad = 0) { for (const g of this.gaps) { const d = x - this.cx(s), j = g.big ? 0 : 2.2 * Math.sin(d * .21 + g.s) + .8 * Math.sin(d * .6); if (s > g.s + j - pad && s < g.s + j + g.w + pad) return g; } return null; }
  ice(x, s) { const z = this.zones[this.zone(s)].ice; return z === 'patch' ? U.smooth(.12, .3, U.noise(x * .03 + 9, s * .022)) : z || 0; }
  pipe(s) { for (const p of this.pipes) if (s > p[0] && s < p[1]) return p; return null; }

  // сетка куска трассы [i*CH, (i+1)*CH]
  chunk(i, mat, q) {
    const CH = SkiWorld.CH, s0 = i * CH, rows = [], cols = [], rs = q ? 1.6 : 2.3, cs = q ? 1.35 : 2; for (let s = 0; s < CH - .01; s += CH / Math.round(CH / rs)) rows.push(s0 + s); rows.push(s0 + CH);
    const add = s => { if (s > s0 + .05 && s < s0 + CH - .05) rows.push(s); }; for (const g of this.gaps) if (g.big) for (const e of [0, .35, 1.2, 2.4, g.w - 2.4, g.w - 1.2, g.w - .35, g.w]) add(g.s + e); for (const g of this.gaps) if (!g.big) for (let e = -3.4; e < g.w + 3.6; e += .55) add(g.s + e); for (const k of this.kick) for (const e of [-.02, .25, .6, 1.05]) add(k.s + e); rows.sort((a, b) => a - b);
    for (let u = 0; u <= 34; u += cs) cols.push(u); for (const u of [37, 40.5, 44.5, 49, 54, 60, 67, 75, 84, 95]) cols.push(u); const full = [...cols.slice(1).reverse().map(u => -u), ...cols], nx = full.length + 4, nz = rows.length;
    const P = new Float32Array(nx * nz * 3), N = new Float32Array(nx * nz * 3), A = new Float32Array(nx * nz * 4), nf = full.length, R = [s0 - rs, ...rows, s0 + CH + rs], H = new Float32Array(nf * R.length), X = new Float32Array(R.length);
    R.forEach((s, b) => { X[b] = this.cx(s); for (let a = 0; a < nf; a++) H[b * nf + a] = this.h(X[b] + full[a], -s); });
    const at = (b, a) => H[U.clamp(b, 0, R.length - 1) * nf + U.clamp(a, 0, nf - 1)];
    for (let b = 0; b < nz; b++) { const s = rows[b], B = b + 1, cx = X[B], w = this.wd(s), cn = this.t(this.K, s), ds = R[B + 1] - R[B - 1], sk = (X[B + 1] - X[B - 1]) / ds; for (let a = 0; a < nx; a++) {
      const e = a < 2 || a >= nx - 2, q = U.clamp(a - 2, 0, nf - 1), u = e ? [-420, -190][a] ?? [190, 420][a - nx + 2] : full[q], k = b * nx + a, x = cx + u, y0 = at(B, q); let y = y0, gx, gs;
      if (e) { y -= (Math.abs(u) - 95) * .62; gx = -Math.sign(u) * .62; gs = -.3; } else { const l = Math.max(0, q - 1), r = Math.min(nf - 1, q + 1); gx = (at(B, r) - at(B, l)) / (full[r] - full[l]); gs = (at(B + 1, q) - at(B - 1, q)) / ds - gx * sk; }
      const nl = Math.hypot(gx, 1, gs); P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = -s; N[k * 3] = -gx / nl; N[k * 3 + 1] = 1 / nl; N[k * 3 + 2] = gs / nl;
      const g = e ? null : this.gapAt(x, s, .3), o = Math.abs(u) - w, ao = e ? 1 : U.clamp(1 - ((at(B + 3, q) + at(B - 3, q) + at(B, q + 3) + at(B, q - 3)) / 4 - y0) * .16, .35, 1);
      A[k * 4] = g ? -.6 : o > 10 ? U.lerp(.45, .25, cn) : .8; A[k * 4 + 2] = ao; A[k * 4 + 3] = g ? 1 : this.ice(x, s) * U.smooth(2, -3, o); } }
    const I = []; for (let b = 0; b < nz - 1; b++) for (let a = 0; a < nx - 1; a++) { const k = b * nx + a; I.push(k, k + 1, k + nx, k + 1, k + nx + 1, k + nx); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aM', new THREE.BufferAttribute(A, 4)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.receiveShadow = m.castShadow = true; return m;
  }
}
SkiWorld.CH = 64;
