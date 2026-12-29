'use strict';
// Мир парашютиста: высокая гора с уступом, долина с поляной, озером и деревней
const FLY = { top: 2000, lakeX: -190, lakeZ: 70, lakeR: 78 };
class FlyWorld {
  constructor(root, M) { this.root = root; this.M = M; this.t = 0; }
  // рельеф по формуле
  f(x, z) {
    const d = Math.hypot(x, z), n1 = U.noise(x * .0021 + 5, z * .0021), n2 = U.noise(x * .008, z * .008 + 9), rg = U.ridged(x * .0008 + 3, z * .0008 + 1, 4), fl = U.smooth(210, 420, d); let y = 9 * n1 * fl + 5 * n2 * fl + .8 * U.noise(x * .03, z * .03) * U.smooth(30, 60, d);
    y += U.smooth(430, 1750, d) * (170 + 700 * rg + 190 * n1 + 45 * n2) + U.smooth(420, 900, d) * 60 * (n2 + .6);
    const px = x * .72, pz = z + 1520, wb = 1 - .85 * U.smooth(260, 60, Math.abs(x)) * U.smooth(-1500, -1300, z), q = Math.hypot(px, pz) + (95 * U.noise(x * .0045 + 1, z * .0045 + 2) + 34 * U.noise(x * .016, z * .016)) * wb; // гора, с которой прыгают
    const top = FLY.top + 6 + Math.max(0, 330 - q) * .55, s1 = U.smooth(326, 392, q), m = U.lerp(top, 940 * Math.pow(U.clamp((1010 - q) / 620), 1.55), s1); if (q < 1010) y = Math.max(y * U.smooth(330, 1010, q), m + 14 * n2 * s1);
    const l = Math.hypot(x - FLY.lakeX, z - FLY.lakeZ); y = U.lerp(y, -7, U.smooth(FLY.lakeR + 26, FLY.lakeR - 14, l)); return y;
  }
  h(x, z) { return this.near.inside(x, z, 1) ? this.near.height(x, z) : this.cap.inside(x, z, 1) ? this.cap.height(x, z) : this.far.inside(x, z, 1) ? this.far.height(x, z) : 300; }
  n(x, z, o) { const e = 1.5, a = this.h(x + e, z) - this.h(x - e, z), b = this.h(x, z + e) - this.h(x, z - e), l = Math.hypot(a, 2 * e, b); o.x = -a / l; o.y = 2 * e / l; o.z = -b / l; return o; }
  wet(x, z) { return this.h(x, z) < -2.2 && Math.hypot(x - FLY.lakeX, z - FLY.lakeZ) < FLY.lakeR + 20; }
  mk(nx, step, dip) { const h = new Float32Array(nx * nx), o = -(nx - 1) / 2 * step; for (let j = 0; j < nx; j++) for (let i = 0; i < nx; i++) { const x = o + i * step, z = o + j * step; h[j * nx + i] = this.f(x, z) - (dip ? 9 * U.smooth(268, 232, Math.max(Math.abs(x), Math.abs(z))) : 0); } return new HeightMap(nx, nx, o, o, step, h); }
  async build(prog) {
    const q = Gfx.quality, root = this.root; this.near = this.mk(141, 4); await prog(.15); this.far = this.mk(q ? 301 : 201, q ? 14 : 21, 1); await prog(.4);
    // сосновые склоны, луга и тропинки
    const wi = this.M.snow; const wood = (x, z, y, ny) => U.smooth(760, 560, y + 130 * U.noise(x * .006, z * .006)) * U.smooth(16, 60, y + 40 * U.noise(x * .004 + 7, z * .004)) * U.smooth(.5, .66, ny) * U.smooth(-.02, .16, U.noise(x * .0052, z * .0052) + .02);
    this.mat = Gfx.terrainMat({ scale: .13, snowLine: wi ? -6000 : 520, snowBand: 22, rockCut: wi ? .62 : .55, fade: 1500, detail: 1.2, strata: .8 }); this.mat2 = Gfx.terrainMat({ scale: .5, snowLine: wi ? -6000 : 900, snowBand: 60, rockCut: .60, fade: 420, detail: 1.1, strata: .5 });
    const a = Gfx.terrainMesh(this.far, this.mat, { cast: false, mat: (x, z, y, ny) => { const f = wood(x, z, y, ny); return [wi ? .35 - f * 1.6 : U.smooth(500, 1100, y) * .3 - f * .8, f, 0]; } }); a.frustumCulled = false; root.add(a); await prog(.55);
    const b = Gfx.terrainMesh(this.near, this.mat2, { cast: false, mat: (x, z) => [wi ? .5 : -1.4, Math.hypot(x, z) < 33 ? -.12 : -.75 * U.smooth(3.4, 1.6, Math.abs(x - 26 * Math.sin(z * .017)) + (z < 34 ? 9 : 0)), 0] }); root.add(b); await prog(.62);
    // вершина вблизи: мелкая сетка и нормальный снег
    { const st = 2.5, nx = 81, nz = 89, x0 = -100, z0 = -1345, H = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * st, z = z0 + j * st; H[j * nx + i] = this.f(x, z) + (1.5 * U.noise(x * .05, z * .05) + .5 * U.noise(x * .16, z * .16)) * U.smooth(4, 12, Math.abs(x)) + 1.2; } this.cap = new HeightMap(nx, nz, x0, z0, st, H); this.mat3 = Gfx.terrainMat({ scale: 1, snowLine: -6000, snowBand: 10, rockCut: .62, fade: 160, detail: 1.1, strata: .5 }); const c = Gfx.terrainMesh(this.cap, this.mat3, { mat: () => [.5, 0, 0] }); this.root.add(c); }
    // дальние хребты кольцом
    const R = HeightMap.unpack(TERRAIN.range), K = 2.5; for (let j = 0; j < R.nz; j++) for (let i = 0; i < R.nx; i++) { const d = Math.hypot((R.x0 + i * R.step) * K, (R.z0 + j * R.step) * K), k = j * R.nx + i; R.h[k] = U.lerp(-700, R.h[k] * 1.75 + 60, U.smooth(1750, 2900, d)); } const F = new HeightMap(R.nx, R.nz, R.x0 * K, R.z0 * K, R.step * K, R.h); this.rm = Gfx.terrainMat({ scale: .055, snowLine: wi ? 200 : 600, snowBand: 12, rockCut: .60, fade: 60000, detail: 1.15, strata: .9 });
    const rg = Gfx.terrainMesh(F, this.rm, { stride: q ? 1 : 2, cast: false, mat: (x, z, y, ny) => { const f = U.smooth(720, 420, y + 150 * U.noise(x * .0026, z * .0026 + 4)) * U.smooth(.5, .7, ny) * U.smooth(-.1, .18, U.noise(x * .0018, z * .0018) + .12); return [U.smooth(600, 1500, y) * .15 - f, f, 0]; } }); rg.receiveShadow = false; rg.frustumCulled = false; root.add(rg); await prog(.72);
    this.wood(); this.lake(); await prog(.82); this.village(); this.target(); this.ledge(); this.sky(); await prog(.95);
  }
  wood() {
    const r = U.rng(17), L = [[], [], [], [], []], N = [900, 1700, 2400][Gfx.quality], n = {}; this.trees = []; let c = 0; for (let k = 0; k < N * 7 && c < N; k++) { const a = r() * U.TAU, d = 120 + Math.pow(r(), .7) * 520, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - FLY.lakeX, z - FLY.lakeZ) < FLY.lakeR + 26 || (z > 118 && z < 250 && Math.abs(x) < 105)) continue; const w = U.noise(x * .012 + 3, z * .012) + U.smooth(150, 420, d) * .75 - .42; if (r() > w * 1.8) continue; const y = this.h(x, z); this.n(x, z, n); if (n.y < .62) continue; const h = 8 + r() * 8; L[r() < .2 ? 3 + (r() * 2 | 0) : r() * 3 | 0].push([x, y - .3, z, h, r() * 7, (r() - .5) * .06, (r() - .5) * .06, h * (.95 + r() * .2)]); c++; }
    L.forEach((l, i) => scatter(this.root, i < 3 ? Mdl.spruce(i, this.M.snow ? 1 : 0, true) : Mdl.larch(i - 3, true), Mat.tree, l, { cast: Gfx.quality > 0 }));
  }
  lake() { const g = new THREE.CircleGeometry(FLY.lakeR + 24, 56).rotateX(-Math.PI / 2), m = new THREE.ShaderMaterial({ uniforms: Gfx.u, vertexShader: 'varying vec3 vW, vVP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 v = viewMatrix * w; vVP = v.xyz; gl_Position = projectionMatrix * v; }', fragmentShader: `#include <common>
varying vec3 vW, vVP; uniform sampler2D uNoise; uniform float uTime; ${GLSL.sky}
void main(){ vec2 a = texture2D(uNoise, vW.xz * .02 + uTime * .01).rg + texture2D(uNoise, vW.zx * .053 - uTime * .013).rg - 1.; vec3 n = normalize(vec3(a.x * .16, 1., a.y * .16)), v = normalize(cameraPosition - vW), r = reflect(-v, n); r.y = abs(r.y); float f = .06 + .94 * pow(1. - max(dot(v, n), 0.), 4.); vec3 c = mix(vec3(.03, .20, .24), skyCol(r), f * .85 + .1) + uSunCol * pow(max(dot(r, uSunDir), 0.), 240.) * 2.; gl_FragColor = vec4(applyFog(c, vVP), 1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` }); const o = this.water = new THREE.Mesh(g, m); o.position.set(FLY.lakeX, -2.4, FLY.lakeZ); this.root.add(o); }
  put(o, x, z, ry = 0, s = 1, y = 0) { o.position.set(x, this.h(x, z) + y, z); o.rotation.y = ry; o.scale.setScalar(s); this.root.add(o); return o; }
  village() { this.chim = []; const V = [[-48, 150, .4, 0], [-20, 168, .1, 1], [30, 156, -.4, 2], [62, 176, -.7, 0], [-72, 186, .8, 1], [4, 206, 2.9, 2], [-34, 224, 2.6, 0], [44, 224, -2.7, 1], [88, 210, -1.6, 2]]; for (const [x, z, ry, v] of V) { const m = this.put(mesh(Mdl.cottage(v, this.M.snow ? 1 : 0)), x, z, ry + Math.PI, 1.3, -.3); m.updateMatrixWorld(); this.chim.push(m.localToWorld(v3(1.5, 8.7, -1.6))); } this.put(mesh(Mdl.church(this.M.snow ? 1 : 0)), 6, 178, Math.PI, 1.35, -.3); for (let i = 0; i < 7; i++) this.put(mesh(Mdl.bale()), 48 + (i % 3) * 3.4, 62 + (i / 3 | 0) * 4, i, 1.2, .9); }
  // мишень на поляне
  target() {
    const g = new Geo(), R = [[3, 0xf2b134], [9, 0xfdf6e6], [15, 0xd8402b], [22, 0xfdf6e6], [30, 0xd8402b]]; this.rings = R.map(q => q[0]); const N = 96, P = [], C = [], NN = [], I = []; const add = (r0, r1, c) => { const k = Geo.c(c), b = P.length / 3; for (let i = 0; i <= N; i++) { const a = i / N * U.TAU; for (const r of [r0, r1]) { const x = Math.cos(a) * r, z = Math.sin(a) * r; P.push(x, this.h(x, z) + .14, z); NN.push(0, 1, 0); C.push(k.r, k.g, k.b, .1); } if (i < N) I.push(b + i * 2, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 3); } }; let p = .01; for (const [r, c] of R) { for (let a = p; a < r; a += 3) add(a, Math.min(r, a + 3), c); p = r; } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); q.setIndex(I); const m = mesh(q, { cast: false }); this.root.add(m);
    const C2 = [0xd8402b, 0xf2b134, 0x1f8f8a, 0x2d6fae]; for (let i = 0; i < 12; i++) { const a = i / 12 * U.TAU + .2; this.put(mesh(Mdl.flag(C2[i % 4])), Math.cos(a) * 33, Math.sin(a) * 33, a, 2.4); } this.put(Mdl.sign([_t('СЮДА'), _t('желательно ногами')], { w: 5.4, h: 2.3, y: 3 }), 0, 38, Math.PI, 1.3);
    this.crowd = []; const K = ['tourist', 'blogger', 'keeper', 'granny', 'porter', 'boss']; for (let i = 0; i < (Gfx.quality ? 14 : 8); i++) { const a = -1.35 + i / 13 * 2.7 + Math.PI / 2, r = 36 + (i % 3) * 1.6, x = Math.cos(a) * r, z = Math.sin(a) * r, y = this.h(x, z), ry = Math.atan2(-x, -z); if (i % 2) { const p = Beast.penguin(this.root, 1 + i % 4); p.scale = 1.5; p.pos.set(x, y, z); orient(p.q, ry); this.crowd.push({ p, i }); } else { const h = new Doll(Mdl.person(K[(i >> 1) % 6]), this.root); h.pos.set(x, y, z); h.q.setFromAxisAngle(UP, ry); h.snap(null); this.crowd.push({ h, i }); } }
  }
  // уступ на вершине, с которого прыгают
  ledge() {
    let z = -1520 + 300; while (z < -900 && this.h(0, z + 1) > FLY.top + 1) z += .5; this.edge = z; const y = this.h(0, z - 3) + .35, g = new Geo(); this.start = v3(0, y, z + 6.5); const L = 30; for (let i = 0; i < 9; i++) g.rbox(3, .16, .92 * L / 9.3, .04, i % 2 ? 0xa9794a : 0x96683c, { at: [0, 0, 6.8 - (i + .5) * L / 9] }); for (const S of [1, -1]) { g.rbox(.18, .3, L, .05, 0x6b4a30, { at: [1.35 * S, -.2, 6.8 - L / 2] }); for (const q of [5, -1, -7]) g.rod([1.3 * S, -.2, q], [1.0 * S, -16, q - 13], .12, .16, 0x6b4a30, { seg: 8 }); } g.rbox(3, .02, .5, .005, 0xd8402b, { at: [0, .09, 6.5] }); this.plank = mesh(g.build()); this.plank.position.set(0, y - .1, z); this.root.add(this.plank);
    const s = Mdl.sign([_t('ВЫХОД'), _t('только вперёд')], { w: 2.3, h: 1.15, bg: '#f2b134' }); s.position.set(2.7, y - .1, z - 1); s.rotation.y = Math.PI - .35; this.root.add(s); const c = mesh(Mdl.cabin(0xe0402c), { s: 1.3 }); c.position.set(-7, y + 1, z - 14); this.root.add(c); this.flag = mesh(Mdl.flag(0x1f8f8a), { s: 2 }); this.flag.position.set(-2.3, y - .2, z + 1); this.root.add(this.flag);
  }
  sky() {
    const L = [], r = U.rng(4); for (let i = 0; i < 26; i++) { const a = r() * U.TAU, d = 260 + r() * 1500, s = 60 + r() * 90; L.push([Math.cos(a) * d, 620 + r() * 1150, -500 + Math.sin(a) * d, s]); } for (let i = 0; i < 6; i++) L.push([(i % 2 ? 1 : -1) * (90 + r() * 160), 600 + i * 190, -260 - i * 120 + (r() - .5) * 200, 30 + r() * 22]); this.clouds = HeroMountain.puffs(this.root, L); this.clouds.forEach(c => { c.castShadow = c.receiveShadow = false; });
  }
  frame(dt, P) {
    this.t += dt; const t = this.t, near = P.y < 420; for (const c of this.clouds) c.position.x = c.x0 + Math.sin(t * .03 + c.k) * 26; for (const q of this.crowd) { const v = near; if (q.h) { q.h.visible = v; if (v) { Dance.on ? Dance.crowd(q.h.pose, q.i) : (this.party || q.i % 4 ? Pose.cheer : Pose.wave).call(Pose, q.h.pose, t + q.i); if (dt) q.h.step(dt, null); q.h.tick(dt); } } else { q.p.vis = v; if (v) { Beast.pengFlap(q.p, t + q.i, .4); q.p.p.body.y = .2 * Math.abs(Math.sin(t * 6 + q.i)); q.p.update(); } } }
    if (near && dt && Math.random() < .25) { const c = U.pick(this.chim); FX.p.emit(c.x, c.y, c.z, .8, 1.8, 0, { life: 5, s0: .6, s1: 3, a: .3, c: FX.c.smoke }); }
  }
  dispose() { this.crowd.forEach(q => (q.h || q.p).dispose()); }
}
