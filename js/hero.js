'use strict';
// Главная гора: рельеф, живое лицо, лес, деревня и дальние хребты. Её видно в меню
class HeroMountain {
  constructor(root, o = {}) { this.root = root; this.o = o; this.t = 0; this.hm = HeightMap.unpack(TERRAIN.hero); const R = HeightMap.unpack(TERRAIN.range), k = .3, v = .125; for (let i = 0; i < R.h.length; i++) R.h[i] *= v; this.rm = new HeightMap(R.nx, R.nz, R.x0 * k, R.z0 * k, R.step * k, R.h); this.top = v3(0, this.hm.height(0, -20), -20); this.trees = []; this.masks(); }
  h(x, z) { const b = this.rm.height(x, z); return this.hm.inside(x, z, 1) ? Math.max(b, this.hm.height(x, z)) : b; }
  n(x, z, o) { const e = .9, a = this.h(x + e, z) - this.h(x - e, z), b = this.h(x, z + e) - this.h(x, z - e), l = Math.hypot(a, 2 * e, b); o.x = -a / l; o.y = 2 * e / l; o.z = -b / l; return o; }
  // где тропы и где лицо
  masks() {
    const H = this.hm, p = this.path = new Float32Array(H.nx * H.nz), W = { left: 1.7, right: 1.7, face: 1.4, skiR: 3, skiL: 3 }; for (const k in TERRAIN.paths) for (const [x, z] of TERRAIN.paths[k]) for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const i = Math.round(x) + 160 + a, j = Math.round(z) + 160 + b, q = j * H.nx + i, d = Math.hypot(i - 160 - x, j - 160 - z), w = U.smooth(W[k] + .8, W[k] - .6, d) * (k.startsWith('ski') ? .5 : 1); if (w > p[q]) p[q] = w; }
  }
  onPath(x, z) { const i = Math.round(x + 160), j = Math.round(z + 160); return i < 0 || j < 0 || i > 320 || j > 320 ? 0 : this.path[j * 321 + i]; }
  faceK(x, z) { return U.smooth(1.1, .7, Math.hypot(x / 25, (z - 30) / 27)); }

  async build(prog = async () => { }) {
    const q = Gfx.quality, root = this.root, H = this.hm;
    this.mat = Gfx.terrainMat({ scale: 1, snowLine: 45, snowBand: 22, rockCut: .60, fade: 270, detail: 1.15, strata: .5 });
    const T = this.mesh = Gfx.terrainMesh(H, this.mat, { stride: q ? 1 : 2, mat: (x, z, y, ny) => { const p = this.onPath(x, z), f = this.faceK(x, z), wood = U.smooth(44, 26, y) * U.smooth(8, 14, y) * U.smooth(.55, .75, ny) * U.smooth(-.1, .2, U.noise(x * .03, z * .03) + .1); return [U.smooth(58, 100, y) * .8 - f * 1.6 + p * .25, f > .25 ? -f : p > .2 ? -p : wood * .55, 0]; } }); root.add(T); await prog(.35);
    this.rmat = Gfx.terrainMat({ scale: .46, snowLine: 44, snowBand: 12, rockCut: .72, fade: 60000, detail: 1.15, strata: .9 }); const G = Gfx.terrainMesh(this.rm, this.rmat, { stride: q ? 1 : 2, cast: false, mat: (x, z, y, ny) => { const f = U.smooth(52, 30, y + 14 * U.noise(x * .02, z * .02 + 4)) * U.smooth(1.5, 7, y) * U.smooth(-.12, .16, U.noise(x * .014, z * .014) + .1); return [U.smooth(24, 100, y) * .12, f, 0]; } }); G.receiveShadow = false; G.frustumCulled = false; root.add(G); await prog(.55);
    this.wood(); await prog(.7); this.village(); this.mkClouds(); this.mkFace(); await prog(.9);
  }
  wood() {
    const r = U.rng(12), S = this.o.trees || 6, n = {}, L = [[], [], [], [], []], N = [900, 1500, 1900][Gfx.quality], clear = this.o.clear || (() => false); let c = 0;
    for (let k = 0; k < N * 9 && c < N; k++) { // лес на склонах и в долине
      const far = k % 5 === 0, a = r() * U.TAU, R = 150 + r() * 130, x = far ? Math.cos(a) * R : (r() - .5) * 300, z = far ? Math.sin(a) * R : (r() - .5) * 300, y = this.h(x, z); if (y > 50 || (far && z > 175)) continue; this.n(x, z, n); if (n.y < .56 || this.onPath(x, z) > .05 || this.onPath(x + 3, z) > .05 || this.onPath(x - 3, z) > .05 || this.faceK(x, z) > .05 || Math.hypot(x / 56, (z - 121) / 24) < 1 || clear(x, z)) continue;
      const nz = U.noise(x * .035 + 3, z * .035) + .25; if (nz < (y < 9 ? .28 : .02) * (far ? .5 : 1) + r() * .25) continue; const h = S * (.7 + r() * .62) * (1 - U.smooth(30, 50, y) * .35), la = r() < .17 && y < 40; L[la ? 3 + (r() * 2 | 0) : r() * 3 | 0].push([x, y - .25, z, h, r() * 7, (r() - .5) * .08, (r() - .5) * .08, h * (.92 + r() * .2)]); this.trees.push({ x, z, y, h }); c++;
    }
    const lo = true; L.forEach((l, i) => { const snow = i < 3 ? l.filter(t => t[1] > 30) : [], green = i < 3 ? l.filter(t => t[1] <= 30) : l; if (snow.length) scatter(this.root, Mdl.spruce(i, 1, lo), Mat.tree, snow); if (green.length) scatter(this.root, i < 3 ? Mdl.spruce(i, 0, lo) : Mdl.larch(i - 3, lo), Mat.tree, green); });
    const rk = [[], [], []]; for (let k = 0; k < 420; k++) { const x = (r() - .5) * 280, z = (r() - .5) * 290, y = this.h(x, z); if (y < 12 || this.onPath(x, z) > .05 || this.faceK(x, z) > .02) continue; const s = .7 + r() * r() * 3.2; rk[k % 3].push([x, y - s * .2, z, s, r() * 7, (r() - .5) * .6, (r() - .5) * .6]); } rk.forEach((l, v) => scatter(this.root, Mdl.rock(v), this.mat, l));
  }
  village() {
    const S = this.o.house || 1.35, V = this.houses = [[-34, 120, .5, 0], [-22, 131, .2, 1], [-20, 111, .9, 2], [20, 132, -.3, 2], [23, 111, -.8, 0], [36, 122, -.6, 1], [-44, 110, .7, 1], [47, 113, -.9, 2]]; this.chim = [];
    for (const [x, z, ry, v] of V) { const m = mesh(Mdl.cottage(v, 0), { at: [x, this.h(x, z) - .3, z], ry, s: S }); this.root.add(m); m.updateMatrixWorld(); this.chim.push(m.localToWorld(v3(1.5, 8.7, -1.6))); } const c = mesh(Mdl.church(0), { at: [4, this.h(4, 137) - .2, 137], ry: .1, s: S * 1.05 }); this.root.add(c); this.bell = v3(4, this.h(4, 137) + 11 * S, 141);
    const g = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, x = Math.cos(a) * 52, z = 122 + Math.sin(a) * 21; if (z < 112 && Math.abs(x) < 24) continue; g.push([x, this.h(x, z) - .1, z, 1.5, -a + Math.PI / 2, 0, 0]); } scatter(this.root, Mdl.fence(), Mat.obj, g);
  }
  // кучерявые облака; list: [x, y, z, размер]
  static puffs(root, list) {
    const g = Mdl.geo('puff', () => { const q = new Geo(), r = U.rng(9); for (let i = 0; i < 13; i++) { const a = r() * 7, d = r() * .75; q.sph(.36 + r() * .3 * (1 - d), v => Mdl.mix(0xbfd2ea, 0xffffff, v.y * 1.3 + .62), { at: [Math.cos(a) * d * 1.5, r() * .36 * (1 - d), Math.sin(a) * d * .8], s: [1, .84, 1], seg: 14 }); } const e = q.build(), P = e.attributes.position, N = e.attributes.normal, v = v3(); for (let i = 0; i < P.count; i++) { v.set(P.getX(i) / 1.5, P.getY(i) - .1, P.getZ(i) / .8).normalize().multiplyScalar(1.5); v.x += N.getX(i) * .55; v.y += N.getY(i) * .55 + .25; v.z += N.getZ(i) * .55; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); } return e; }), m = Gfx.objMat(); m.emissive = col(0x5a6675); m.customProgramCacheKey = () => 'obj'; return list.map(([x, y, z, s], i) => { const c = new THREE.Mesh(g, m); c.scale.set(s, s * .8, s * .8); c.position.set(x, y, z); c.rotation.y = i * 1.3; c.x0 = x; c.k = i; root.add(c); return c; });
  }
  mkClouds() { this.clouds = HeroMountain.puffs(this.root, [[-96, 104, -40, 19], [104, 92, -30, 17], [-60, 74, -110, 22], [70, 122, -120, 24], [-150, 88, -90, 26], [170, 112, -110, 28], [-128, 60, 40, 11], [122, 58, 46, 10]]); }

  static lump(seg, amp, seed, bias = 0, y = -.95) { const g = SkiMode.lump(seg, amp, seed), a = g.attributes.aM; for (let i = 0; i < a.count; i++) { a.setX(i, bias); a.setY(i, y); a.setZ(i, 1); } return g; }
  mkFace() { this.face = new Face(this.root, this.hm, this.mat); }
  get look() { return this.face.look; } get mood() { return this.face.mood; } setMood(m, t) { this.face.setMood(m, t); } at(x, y, z, out) { return this.face.at(x, y, z, out); }
  frame(dt) {
    this.t += dt; const t = this.t; this.face.frame(dt);
    for (const c of this.clouds) { c.position.x = c.x0 + Math.sin(t * .05 + c.k) * 12; c.position.y += Math.sin(t * .4 + c.k) * .004; }
    if (dt && FX.p && Math.random() < dt * 5) { const c = U.pick(this.chim); FX.p.emit(c.x, c.y, c.z, .5, 1.6, 0, { life: 4.5, s0: .6, s1: 3, a: .3, c: FX.c.smoke }); }
  }
}

// ───────── Лицо горы: глаза, брови, нос, рот. Лепится на любой ровный склон ─────────
class Face {
  constructor(root, hm, mat, o = {}) {
    this.root = root; this.mat = mat; this.t = 0; const H = hm, k = this.k = o.k || 1, z0 = o.z0 ?? 31, F = this.F = new THREE.Group(), dz = H.height(0, z0 - 11 * k) - H.height(0, z0 + 13 * k), th = this.th = -Math.atan2(24 * k, dz), cs = Math.cos(th), sn = Math.sin(th); F.position.set(0, H.height(0, z0), z0); F.rotation.x = th; F.scale.setScalar(k); root.add(F); F.updateMatrixWorld();
    // высота склона над плоскостью лица
    const S = this.surf = new HeightMap(49, 69, -24, -34, 1); for (let j = 0; j < 69; j++) for (let i = 0; i < 49; i++) { const x = i - 24, y = j - 34; let z = 0; for (let n = 0; n < 5; n++) { const wy = F.position.y + k * (y * cs - z * sn), wz = F.position.z + k * (y * sn + z * cs); z += (H.height(x * k, wz) - wy) * -sn * .9 / k; } S.h[j * 49 + i] = z; }
    const at = (x, y, z) => v3(x, y, S.height(x, y) + z), rock = (v, n) => Mdl.mix(0x6f6a66, 0xa39b92, U.clamp(.5 + n.y * .3 + U.noise(v.x * .9, v.y * 1.3 + v.z) * .5));
    const E = 6.3; this.E = E; this.eyes = [1, -1].map(s => {
      const g = new THREE.Group(); g.position.copy(at(9.6 * s, 14.5, 1.1)); F.add(g);
      const ball = mesh(Mdl.geo('eyeB', () => { const q = new Geo(); q.sph(1, (v) => Mdl.mix(0xfdfdf8, 0xd8dde4, U.smooth(.2, -.9, v.y)), { seg: 30, glo: .4 }); q.sph(.56, v => Mdl.mix(0x35b0a8, 0x0d4f5c, U.smooth(.3, .56, Math.hypot(v.x, v.y))), { at: [0, 0, .52], s: [1, 1, .95], seg: 26, glo: .6 }); q.sph(.31, 0x0b1116, { at: [0, 0, .81], s: [1, 1, .86], seg: 20, glo: .9 }); q.sph(.1, 0xffffff, { at: [-.17, .2, 1.03], glo: 2 }); q.sph(.05, 0xffffff, { at: [.15, -.14, 1.06], glo: 2 }); return q.build(); })); ball.scale.setScalar(E); g.add(ball);
      const dome = Geo.cache('dome', () => new THREE.SphereGeometry(1, 30, 9, 0, U.TAU, 0, Math.PI / 2)), lidC = (v, n) => Mdl.mix(0x79bfe0, rock(v.clone().multiplyScalar(6), n), U.smooth(.12, .62, Math.abs(v.y)));
      const up = mesh(Mdl.geo('lidU', () => { const q = new Geo(); q.add(dome, lidC, { s: 1.09 }); q.tor(1.075, .055, 0x4a7f9c, { r: [Math.PI / 2, 0, 0], seg: 40 }); for (let i = 0; i < 6; i++) { const a = .55 + i / 5 * 2.05, d = v3(Math.cos(a), .42, Math.sin(a)).normalize(); q.cone(.085, .5, 0x1d4a30, { m: new M4().compose(v3(Math.cos(a) * 1.08, 0, Math.sin(a) * 1.08).addScaledVector(d, .22), new Q4().setFromUnitVectors(UP, d), v3(1, 1, 1)), seg: 7 }); q.cone(.06, .3, 0x2f6b43, { m: new M4().compose(v3(Math.cos(a) * 1.08, 0, Math.sin(a) * 1.08).addScaledVector(d, .4), new Q4().setFromUnitVectors(UP, d), v3(1, 1, 1)), seg: 7 }); } return q.build(); }), { mat: Mat.two }); up.scale.setScalar(E); g.add(up);
      const dn = mesh(Mdl.geo('lidD', () => { const q = new Geo(); q.add(dome, (v, n) => rock(v.clone().multiplyScalar(6), n), { s: [1.08, -1.08, 1.08] }); q.tor(1.07, .05, 0x7a746e, { r: [Math.PI / 2, 0, 0], seg: 40 }); return q.build(); }), { mat: Mat.two }); dn.scale.setScalar(E); g.add(dn);
      const br = mesh(Mdl.geo('hbrow', () => { const q = new Geo(); q.tube([[-7.2, -1.5, 0], [-3.6, .5, .9], [0, 1.1, 1.3], [3.8, .5, .9], [7.2, -1.2, 0]], t => [1.55 * (.45 + .75 * Math.sin(Math.PI * U.clamp(t * .86 + .1))), 1.35 * (.45 + .7 * Math.sin(Math.PI * t))], (v, n) => (n.y > .15 + .25 * U.noise(v.x * .8, v.z) ? 0xf2f7fd : rock(v, n)), { segs: 26, seg: 12 }); q.shade((x, y, z, a, b) => .8 + .2 * U.clamp(b + .5)); return q.build(); })); br.scale.x = s; const bp = at(10 * s, 25, 2.2); br.position.copy(bp); F.add(br); return { g, ball, up, dn, br, bp, s, yaw: 0, pit: 0 };
    });
    // нос и щёки — из той же скалы, снег ложится сам
    const lump = (a, sc, x, y, z, bias, rz = 0) => { const m = mesh(HeroMountain.lump(a[0], a[1], a[2], bias), { mat: this.mat }); m.scale.set(...sc); m.position.copy(at(x, y, z)); m.rotation.z = rz; F.add(m); return m; };
    this.nose = lump([26, .13, 3], [5.2, 7.2, 6.4], 0, 3.2, 1.2, .1); lump([18, .1, 5], [3, 2.9, 3.4], 3.7, -.6, .9, -.4); lump([18, .1, 6], [3, 2.9, 3.4], -3.7, -.6, .9, -.4); lump([22, .12, 8], [10.5, 7.6, 4.6], 16.5, -3, -3.1, -1.4, .35); lump([22, .12, 9], [10.5, 7.6, 4.6], -16.5, -3, -3.1, -1.4, -.35); lump([22, .12, 11], [12, 6.6, 5], 0, -27.5, -3.1, -1.2);
    for (const s of [1, -1]) { const n = mesh(Mdl.geo('nostr', () => new Geo().sph(1, 0x1c1416, { s: [1, .8, .5], seg: 12 }).build()), { cast: false }); n.position.copy(at(2.7 * s, -2.6, 3.4)); n.scale.setScalar(1.05); F.add(n); }
    this.mkMouth(at); this.mo = { lid: .3, low: .05, by: 0, ba: .05, smile: .3, open: 0, wide: 1 }; this.moT = { ...this.mo }; this.mood = 'calm'; this.blinkT = 2; this.look = v3(0, 60, 240); this.mth = 0; this.frame(0);
  }
  mkMouth(at) {
    const N = 48, M = 8, lg = new THREE.BufferGeometry(), I = [], C = []; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = ((i + 1) % N) * M + j, j1 = (j + 1) % M, c = i * M + j1, d = ((i + 1) % N) * M + j1; I.push(a, b, c, c, b, d); const k = .72 + .28 * Math.abs(Math.sin(i * 1.7)) * .6 + .1, q = Mdl.mix(0x8a3038, 0xb8585a, k + .15 * Math.sin(i * 5.1)); C.push(q.r, q.g, q.b, .25); }
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * M * 3), 3)); lg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * M * 3), 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); lg.setIndex(I); const lip = this.lip = new THREE.Mesh(lg, Mat.two); lip.castShadow = lip.receiveShadow = true; lip.frustumCulled = false; this.F.add(lip);
    const hg = new THREE.BufferGeometry(), HI = []; for (let i = 0; i < N; i++) { const n = (i + 1) % N; HI.push(2 * N, N + i, N + n, N + i, i, N + n, i, n, N + n); } hg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((2 * N + 1) * 3), 3)); hg.setIndex(HI); const hole = this.hole = new THREE.Mesh(hg, Gfx.patch(new THREE.MeshBasicMaterial({ color: 0x2c0c14, side: THREE.DoubleSide }), 'basic')); hole.frustumCulled = false; this.F.add(hole);
    this.teeth = []; for (let i = 0; i < 6; i++) { const t = mesh(Mdl.geo('tooth' + i % 3, () => new Geo().rbox(1, 1, 1, .22, [0xf3efe2, 0xe9e2d0, 0xf8f6ee][i % 3], { glo: .4 }).build())); this.F.add(t); this.teeth.push({ t, u: (i - 2.5) / 2.5, up: 1 }); } for (let i = 0; i < 4; i++) { const t = mesh(Mdl.geo('tooth' + i % 3, () => null)); this.F.add(t); this.teeth.push({ t, u: (i - 1.5) / 2.3, up: 0 }); }
    this.tongue = mesh(Mdl.geo('hton', () => new Geo().sph(1, 0xe0707a, { seg: 20, glo: .5 }).build())); this.F.add(this.tongue); this.mN = N; this.mM = M;
  }
  setMouth(open, wide, smile) {
    const N = this.mN, M = this.mM, S = this.surf, hw = 10.6 * wide * (1 - .2 * open), hu = .75 + 2.4 * open, hl = .8 + 6.2 * open, Y = -14.5, P = this.lip.geometry.attributes.position, Q = this.lip.geometry.attributes.normal, h = this.hole.geometry.attributes.position, bx = [], by = [];
    const yOf = (x, up) => { const u = U.clamp(x / hw, -1, 1), e = Math.sqrt(Math.max(0, 1 - u * u)); return Y + smile * 4.4 * u * u - smile * 1.5 + (up ? hu * (1 + .35 * Math.exp(-Math.pow((Math.abs(u) - .3) / .2, 2)) * (1 - open)) : -hl) * e; };
    for (let i = 0; i < N; i++) { const a = i / N * U.TAU, x = Math.cos(a) * hw; bx.push(x); by.push(yOf(x, Math.sin(a) >= 0)); }
    for (let i = 0; i < N; i++) {
      const p = (i + N - 1) % N, n = (i + 1) % N, tx = bx[n] - bx[p], ty = by[n] - by[p], l = Math.hypot(tx, ty) || 1, ox = ty / l, oy = -tx / l, s = Math.sin(i / N * U.TAU), r = (s > 0 ? 1.05 + .45 * U.smooth(.0, .45, Math.abs(Math.cos(i / N * U.TAU))) : 1.5) * (.42 + .58 * Math.pow(Math.abs(s), .55)), z = S.height(bx[i], by[i]) + .7;
      for (let j = 0; j < M; j++) { const f = j / M * U.TAU, c = Math.cos(f), g = Math.sin(f), k = i * M + j; P.setXYZ(k, bx[i] + ox * c * r, by[i] + oy * c * r, z + g * r); Q.setXYZ(k, ox * c, oy * c, g); }
      h.setXYZ(i, bx[i], by[i], z - .1); const mx = bx[i] * .55, my = Y + smile * .2 + (by[i] - Y) * .55; h.setXYZ(N + i, mx, my, S.height(mx, my) + .75);
    } h.setXYZ(2 * N, 0, Y - open * 1.8, S.height(0, Y) + .85); P.needsUpdate = Q.needsUpdate = h.needsUpdate = true;
    for (const q of this.teeth) { const x = q.u * hw * .66, y = yOf(x, q.up), k = U.smooth(.08, .4, open), H = (q.up ? 2.3 - Math.abs(q.u) * .6 : 1.7) * k; q.t.visible = k > .03; q.t.scale.set(hw * .235, Math.max(.05, H), 1.1); q.t.position.set(x, y + (q.up ? -H * .5 : H * .42), S.height(x, y) + 1); q.t.rotation.z = -q.u * .1; }
    const T = this.tongue; T.visible = open > .22; T.scale.set(hw * .5, 1.1 + open * 1.5, 1.3); T.position.set(0, yOf(0, 0) + 1.2 + open * .9, S.height(0, Y - 5) + .75);
  }
  static get moods() { return { // веки, нижнее веко, высота и наклон бровей, улыбка, рот, ширина
    calm: [.3, .08, 0, .05, .55, 0, .92], happy: [.2, .5, 1.6, -.12, 1.15, .1, 1.05], angry: [.34, .3, -2.4, .5, -.9, 0, .9], sly: [.5, .42, -.4, .22, .8, 0, .95], sleepy: [.72, .1, .3, -.12, 0, .04, .8], wow: [0, 0, 3.4, -.1, 0, .55, .62], bored: [.52, .1, -.3, 0, -.35, 0, .9], pre: [.82, .55, 2.6, -.35, -.3, .5, .55], boom: [1, .8, -1.6, .42, 0, 1, .72], sad: [.38, .2, 1.2, -.42, -1, 0, .8], laugh: [.62, .62, 1.8, -.15, 1.2, .55, 1.02],
  }; }
  setMood(m, t = 0) { this.mood = m; this.moodT = t; }
  frame(dt) {
    this.t += dt; const t = this.t, m = this.mo; if (this.moodT > 0 && (this.moodT -= dt) <= 0) this.mood = 'calm'; const M = Face.moods[this.mood] || Face.moods.calm, K = ['lid', 'low', 'by', 'ba', 'smile', 'open', 'wide'], sp = this.mood === 'boom' ? 26 : 9; K.forEach((k, i) => { m[k] = dt ? U.damp(m[k], M[i], sp, dt) : M[i]; });
    this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = U.rand(1.6, 5.2); const bl = this.blinkT < .14 ? 1 : 0; const talk = typeof Snd !== 'undefined' ? Snd.mouth('gora') : 0; this.mth = U.damp(this.mth, talk, talk > this.mth ? 38 : 24, dt || 1);
    for (const e of this.eyes) {
      const l = T1.copy(this.look); this.F.worldToLocal(l).sub(e.g.position); const yw = U.clamp(Math.atan2(l.x, Math.max(1, l.z)), -.62, .62), pt = U.clamp(Math.atan2(l.y, Math.hypot(l.x, l.z)), -.95, .5); e.yaw = U.damp(e.yaw, yw, 13, dt || 1); e.pit = U.damp(e.pit, pt, 13, dt || 1); e.ball.rotation.set(-e.pit, e.yaw, 0, 'YXZ');
      const lid = Math.max(m.lid, bl), lo = Math.max(m.low, bl * .5), dp = e.pit; e.up.rotation.set(U.lerp(-1.02, .52, lid) - dp * .75, 0, 0); e.dn.rotation.set(U.lerp(.72, -.18, lo) - dp * .75, 0, 0); e.br.position.set(e.bp.x, e.bp.y + m.by + this.mth * .8 + .15 * Math.sin(t * 1.3), e.bp.z); e.br.rotation.z = (m.ba + .02 * Math.sin(t * 1.7 + e.s)) * e.s;
    }
    const o = Math.max(m.open, this.mth * .85); this.setMouth(o, m.wide * (1 - this.mth * .14), m.smile); if (this.nose) { const s = 1 + (this.mood === 'pre' ? .1 * Math.sin(t * 26) : 0); this.nose.scale.set(5.2 * s, 7.2, 6.4 * s); }
  }
  // мировые точки лица
  at(x, y, z = 0, out = v3()) { return this.F.localToWorld(out.set(x, y, this.surf.height(x, y) + z)); }
}

// ───────────────────────── Сцена меню ─────────────────────────
class MenuScene {
  constructor() { this.root = new THREE.Group(); Gfx.scene.add(this.root); this.t = 0; this.k = null; this.mx = this.my = 0; this.act = {}; this.nextSn = 11; }
  async build(prog) {
    const H = this.H = new HeroMountain(this.root, { trees: 6 }); FX.init(this.root, [300, 600, 900][Gfx.quality]); this.p = FX.p; await H.build(p => prog(p * .9)); const S = this.S = 10, r = U.rng(3);
    // бугор на переднем плане: всё крупнее в десять раз, зато и дальше от камеры
    const nx = 71, nz = 41, K = 2.2, G = this.G = new HeightMap(nx, nz, -(nx - 1) / 2 * K, -(nz - 1) / 2 * K, K); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = G.x0 + i * K, z = G.z0 + j * K, d = Math.hypot(x / 76, z / 42); G.h[j * nx + i] = 2.6 * U.noise(x * .035 + 4, z * .05) + .7 * U.noise(x * .13, z * .13) - 60 * U.smooth(.5, 1, d); }
    this.gm = Gfx.terrainMat({ scale: .11, snowLine: -400, snowBand: 9, rockCut: .72, fade: 900, detail: 1.1 }); const g = this.fg = new THREE.Group(); this.root.add(g); g.add(Gfx.terrainMesh(G, this.gm, { mat: (x, z) => { const s = U.smooth(-.12, .12, U.noise(x * .045 + 9, z * .06)); return [s ? .2 : -1.6 + s * 2, 0, 0]; } }));
    const pt = (n, s0, s1, w = 60, d = 26) => Array.from({ length: n }, () => { const x = (r() - .5) * w * 2, z = (r() - .5) * d * 2; return [x, G.height(x, z) - .1, z, s0 + r() * (s1 - s0), r() * 7, 0, 0]; }).filter(q => U.noise(q[0] * .045 + 9, q[2] * .06) < -.03); scatter(g, Mdl.tuft(), Mat.grass, pt(500, 9, 15), { cast: false }); for (const c of [0xf3f0ea, 0xf2c14e, 0x6f7fd6]) scatter(g, Mdl.flower(c), Mat.obj, pt(40, 9, 13)); scatter(g, Mdl.edelweiss(), Mat.obj, pt(14, 8, 11)); scatter(g, Mdl.rock(1), this.gm, [[-46, G.height(-46, -6) - 1, -6, 5.5, 1, .1, 0], [15, G.height(15, 3) - 1, 3, 3.4, 3, 0, .1], [20, G.height(20, -2) - 1, -2, 5, 5, 0, 0]]);
    const C = this.C = MyFace.apply(new Doll(Mdl.person('climber'), this.root, S), 'climb'), K2 = this.K = MyFace.apply(new Doll(Mdl.person('skier'), this.root, S), 'ski'); C.attach('ax', Mdl.axe(-1), B.haR); K2.attach('sL', Mdl.ski(0x1f8f8a, 0xf2b134, 1), B.foL); K2.attach('sR', Mdl.ski(0x1f8f8a, 0xf2b134, -1), B.foR); K2.attach('pL', Mdl.pole(1, 0xd8432b), B.haL); K2.attach('pR', Mdl.pole(-1, 0xd8432b), B.haR); this.Z = MyFace.apply(new Doll(Mdl.person('para'), this.root, S), 'para'); this.PG = Beast.penguin(this.root, 1); this.PG.scale = S * 1.25; this.PG2 = Beast.penguin(this.root, 0); this.PG2.scale = S * 1.05; this.MM = Beast.marmot(this.root); this.MM.scale = S * 1.35; this.case = mesh(Mdl.suitcase(), { s: S * 1.5 }); this.root.add(this.case);
    addEventListener('pointermove', e => { this.mx = e.clientX / innerWidth * 2 - 1; this.my = 1 - e.clientY / innerHeight * 2; this.mt = this.t; }, { passive: true }); this.cam = { p: v3(), l: v3(), f: 34 }; this.lay = null; this.layout(); this.frame(.016, true);
  }
  // расстановка под форму экрана
  layout() {
    const por = Gfx.w / Gfx.h < .95, key = por + '_' + (Gfx.w / Gfx.h).toFixed(2); if (this.lay === key) return; this.lay = key; this.por = por; const a = Gfx.w / Gfx.h, c = this.base = por ? { p: v3(0, 66, 268), l: v3(0, 34, 0), f: 47 } : { p: v3(0, 60, 236), l: v3(Math.min(9, 2 + a * 2.2), 55, 0), f: 35 };
    const f = v3().subVectors(c.l, c.p).normalize(), R = v3().crossVectors(f, UP).normalize(), Up = v3().crossVectors(R, f), D = por ? 92 : 84, hh = Math.tan(c.f * Math.PI / 360) * D, hw = hh * a, P = (x, y) => v3().copy(c.p).addScaledVector(f, D).addScaledVector(R, x * hw).addScaledVector(Up, y * hh); this.spot = por ? { C: P(-.66, -.16), K: P(.56, -.16), Z: P(-.03, -.16), G: P(.29, -.19), G2: P(-.17, -.17), M: P(-.36, -.19) } : { C: P(-.53, -.79), K: P(-.23, -.82), Z: P(.02, -.80), G: P(.20, -.86), G2: P(-.375, -.77), M: P(-.115, -.9) };
    const b = P(por ? 0 : -.2, por ? -.16 : -.78); this.fg.position.set(b.x, b.y - 1, b.z); const hG = (x, z) => this.G.height(x - this.fg.position.x, z - this.fg.position.z) + this.fg.position.y; this.gh = hG; for (const k in this.spot) this.spot[k].y = hG(this.spot[k].x, this.spot[k].z); this.sceneW = { h: hG, n: (x, z, o) => { o.x = 0; o.y = 1; o.z = 0; return o; } }; this.C.pos.copy(this.spot.C); this.K.pos.copy(this.spot.K); this.Z.pos.copy(this.spot.Z); Pose.stand(this.Z.pose, 0); this.Z.snap(); Pose.stand(this.C.pose, 0); Pose.ski(this.K.pose, 0, {}); this.C.q.setFromAxisAngle(UP, .5); this.K.q.setFromAxisAngle(UP, .3); this.C.snap(); this.K.snap();
  }
  show(on) { this.root.visible = on; this.on = on; if (on) { FX.p = this.p; Gfx.fogK = 1; Gfx.fogH = 1; Gfx.env('golden'); Gfx.u.uFog.value.z = 0; Gfx.snowfall(0); this.k = null; this.lay = null; this.layout(); this.cam.f = 0; this.lastSay = this.t; } }
  hover(k) { this.k = k; if (k && !this.saidH?.[k]) { (this.saidH ||= {})[k] = 1; Snd.say('gora', 'hover_' + k, { prio: 1 }); } if (k === 'ski' || k === 'para') this.act[k === 'ski' ? 'hop' : 'zop'] = this.t; }
  pick(k) { this.k = k; this.H.setMood('angry', 5); }
  frame(dt, first) {
    if (!this.root.visible) return; this.t += dt; const t = this.t, H = this.H, k = this.k, c = Gfx.camera, S = this.S; this.layout(); const b = this.base, C = this.cam;
    // чих раз в четверть минуты
    if (Game.state === 'menu' && t > this.nextSn && !this.sn) { this.sn = t; H.setMood('pre', 9); } let blow = 0; if (this.sn) { const q = t - this.sn; if (q > 1.15 && !this.sn1) { this.sn1 = 1; H.setMood('boom', .5); Snd.sfx('sneeze'); Gfx.shake(.55); const n = H.at(0, -3, 6), cam = c.position; for (let i = 0; i < 46; i++) { const T = U.rand(.9, 1.5); FX.p.emit(n.x + U.rand(-2, 2), n.y, n.z, (cam.x + U.rand(-46, 46) - n.x) / T, (cam.y + U.rand(-34, 20) - n.y) / T, (cam.z - n.z) / T, { life: T, s0: 1.5, s1: U.rand(7, 14), a: .8, drag: .2 }); } } blow = U.smooth(1.5, 1.8, q) * U.smooth(3.3, 2.4, q); if (q > 3.4) { this.sn = 0; this.sn1 = 0; this.nextSn = t + U.rand(14, 22); H.setMood('happy', 2); } }
    else { const m = { climb: 'angry', ski: 'sly', para: 'wow' }[k]; if (m) H.setMood(m, .4); else if (H.mood === 'calm' && Math.random() < dt * .06) H.setMood(U.pick(['bored', 'sly', 'happy', 'wow']), 2.2); }
    // взгляд за курсором
    const look = H.look; if (k === 'climb') look.copy(this.spot.C); else if (k === 'ski') look.copy(this.spot.K); else if (k === 'para') look.copy(this.spot.Z); else if (this.mt && t - this.mt < 5 && !k) look.set(this.mx * 100, 62 + this.my * 62, 190); else look.set(c.position.x + 30 * Math.sin(t * .37) * (k ? 0 : 1), c.position.y - 8, c.position.z);
    H.frame(dt); this.people(dt, t, k, blow);
    const z = this.zoom = U.damp(this.zoom || 0, k ? 1 : 0, 3, dt), T = k === 'climb' ? this.spot.C : k === 'ski' ? this.spot.K : k === 'para' ? this.spot.Z : null; T1.copy(b.p); T2.copy(b.l); let f = b.f; const por = this.por; if (T) { T1.lerp(T, .16 * z); T2.lerp(T, por ? .05 * z : .10 * z); f -= 2.5 * z; } if (Game.state === 'brief') f -= 2;
    T1.x += Math.sin(t * .13) * 3.2 + (this.mt && !Input.touch ? this.mx * 2.4 : 0); T1.y += Math.sin(t * .19) * 1.3; if (first || !C.f) { C.p.copy(T1); C.l.copy(T2); C.f = f; } C.p.x = U.damp(C.p.x, T1.x, 2.6, dt); C.p.y = U.damp(C.p.y, T1.y, 2.6, dt); C.p.z = U.damp(C.p.z, T1.z, 2.6, dt); C.l.x = U.damp(C.l.x, T2.x, 2.6, dt); C.l.y = U.damp(C.l.y, T2.y, 2.6, dt); C.l.z = U.damp(C.l.z, T2.z, 2.6, dt); C.f = U.damp(C.f, f, 2.6, dt);
    c.position.copy(C.p); c.up.set(0, 1, 0); c.lookAt(C.l); if (Math.abs(c.fov - C.f) > .01) { c.fov = C.f; c.updateProjectionMatrix(); } Gfx.shadowAt(T3.set(0, 40, 70), 150, 3); this.p.update(dt); Gfx.fx.frost = U.damp(Gfx.fx.frost, blow * .75, 4, dt);
    if (Game.state === 'menu' && !k && t - this.lastSay > 9 && !Snd.busy) { this.lastSay = t + U.rand(4, 9); Snd.say('gora', 'menu', { prio: 1 }); }
  }
  people(dt, t, k, blow) {
    const s = this.spot, { C, K, S } = this, por = this.por; dt = Math.min(dt, .033); // альпинист
    const P = C.pose, up = k === 'climb'; if (blow > .1) { Pose.panic(P, t, 0); P.tor.x = -.4 * blow; } else if (up) Pose.cheer(P, t); else { Pose.stand(P, t); const w = U.smooth(.6, 1, Math.sin(t * .5)); if (w > .02) { P.hR.lerp(T1.set(-.3 + .1 * Math.sin(t * 9), 1.72, .12), w); P.head.z = .12 * w; } P.hL.set(.24, 1.0, .1); P.eL.set(1, 0, -.4); } C.pos.copy(s.C); C.q.setFromAxisAngle(UP, (por ? .5 : .55) + Math.sin(t * .4) * .25 + (up ? 0 : -1.9 * U.smooth(.55, .95, Math.sin(t * .31 + 2)))); C.face.mouth = up ? .8 : blow > .1 ? 1.3 : Math.max(0, Math.sin(t * 7)) * .12; C.face.brow = up || blow > .1 ? 1 : 0; C.loose = 16; C.step(dt, null); C.tick(dt);
    const Q = K.pose, ho = t - (this.act.hop ?? -9), j = ho < .9 ? Math.sin(ho / .9 * Math.PI) : 0; if (blow > .1) { Pose.ski(Q, t, { plow: 1 }); Q.hL.set(.4, 1.6 + .1 * Math.sin(t * 20), 0); Q.hR.set(-.4, 1.6 + .1 * Math.cos(t * 19), 0); } else if (j > .02) Pose.air(Q, t, { spread: j }); else Pose.ski(Q, t, { crouch: .25 + .25 * Math.sin(t * 2.2), lean: .35 * Math.sin(t * 1.1), tuck: k === 'ski' ? .5 + .5 * Math.sin(t * 3) : 0 }); K.pos.copy(s.K); K.pos.y += j * 9 + .9; K.q.setFromAxisAngle(UP, .35 + .18 * Math.sin(t * .6) + (j ? ho / .9 * U.TAU : 0)); K.face.mouth = j || blow > .1 ? 1.2 : k === 'ski' ? .5 : .05; K.loose = 18; K.step(dt, null); K.tick(dt); if (k === 'ski' && ho > 2.2) this.act.hop = t;
    const Z = this.Z, zq = Z.pose, zo = t - (this.act.zop ?? -9), zj = zo < 1.1 ? Math.sin(zo / 1.1 * Math.PI) : 0; if (blow > .1) Pose.panic(zq, t + 2, .3); else if (zj > .02) Pose.fall(zq, t, { tuck: zj }); else if (k === 'para') Pose.cheer(zq, t + 1); else Pose.stand(zq, t + 5); Z.pos.copy(s.Z); Z.pos.y += zj * 10; Z.q.setFromAxisAngle(UP, .05 + .3 * Math.sin(t * .45 + 1)); if (zj > .02) { TQ.setFromAxisAngle(T5.set(1, 0, 0), zo / 1.1 * U.TAU); const h = 9; T5.set(0, h, 0); T4.set(0, -h, 0).applyQuaternion(TQ2.copy(Z.q).multiply(TQ)); Z.pos.add(T5).add(T4); Z.q.copy(TQ2); } Z.face.mouth = zj ? 1.2 : k === 'para' ? .7 : .06; Z.loose = 18; Z.step(dt, null); Z.tick(dt); if (k === 'para' && zo > 2.6) this.act.zop = t;
    const G = this.PG, G2 = this.PG2, M = this.MM; G.pos.copy(s.G); G.q.setFromAxisAngle(UP, -.35); if (blow > .1 || k === 'ski') Beast.pengFlap(G, t, .5); else Beast.pengIdle(G, t); G.update(); G2.pos.copy(s.G2); G2.q.setFromAxisAngle(UP, .6 + .3 * Math.sin(t * .3)); if (blow > .1) Beast.pengFlap(G2, t + 1, .5); else Beast.pengIdle(G2, t + 4); G2.update(); this.case.position.set(s.G.x + 7.4, this.gh(s.G.x + 7.4, s.G.z + 1), s.G.z + 1); this.case.rotation.y = -.5;
    const hide = blow > .02 || Math.sin(t * .43) > .55 ? 1 : 0; this.mh = U.damp(this.mh ?? 1, hide, hide ? 16 : 7, dt); M.pos.copy(s.M); M.pos.y -= this.mh * S * .95; M.q.setFromAxisAngle(UP, .3 + Math.sin(t * .9) * .5); M.r.head.set(.1 * Math.sin(t * 3), .5 * Math.sin(t * 1.3), 0); M.r.al.x = -.4 + .3 * Math.sin(t * 12); M.r.ar.x = -.4 + .3 * Math.cos(t * 11); M.update();
  }
}
window.MenuScene = MenuScene;
