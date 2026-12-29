'use strict';
// Время суток: восход, полдень, закат, ночь или «меняется» (сутки идут прямо во время игры). Солнце в тёмных очках, луна в ночном колпаке
const DAY = [
  // d — где светило относительно пути (z вперёд), y — высота; v — на какой высоте оно нарисовано, чтобы попадать в кадр; остальное как в Gfx.envs
  { k: 'dawn', n: _t('Восход'), d: [-.27, .20, .94], v: .165, sunC: 0xffc48c, si: 3.9, top: 0x3f74c4, mid: 0x9fb4e4, hor: 0xffc9b0, hs: 0xb4c0f0, hg: 0xe2b9b0, hi: 2.15, cloud: .5 },
  { k: 'noon', n: _t('Полдень'), d: [.34, .62, .70], v: .2, sunC: 0xfff0c8, si: 3.1, top: 0x0f56c4, mid: 0x4aa2f0, hor: 0xd6eeff, hs: 0xb4d6ff, hg: 0xd2d8c4, hi: 1.7, cloud: .2 },
  { k: 'sunset', n: _t('Закат'), d: [.36, .15, .92], sunC: 0xffa04e, si: 3.7, top: 0x3f66a4, mid: 0xc6a3a4, hor: 0xffb884, hs: 0xb8b4d4, hg: 0xe2ae8c, hi: 1.9, cloud: .66 },
  { k: 'night', n: _t('Ночь'), d: [-.30, .40, .86], v: .19, sunC: 0xd2e0ff, si: 2.3, top: 0x142849, mid: 0x2a4a70, hor: 0x58809e, hs: 0x93b0d2, hg: 0x7f95ae, hi: 1.4, cloud: .12 },
];
const Day = {
  on: 0, c1: new THREE.Color(), c2: new THREE.Color(), HOLD: 46, TURN: 16,
  // kind — ключ из DAY или 'move'; dir — куда смотрит игрок: −1 вдоль −z, +1 вдоль +z
  start(root, kind, dir, first = 0) { this.kind = kind; this.dir = dir; this.on = 1; this.i = kind === 'move' ? first : Math.max(0, DAY.findIndex(q => q.k === kind)); this.t = 0; this.k = 0; this.said = -1; this.wait = 9; this.root = root; this.make(root); },
  stop() { this.on = 0; this.sun = this.moon = this.st = null; },
  get now() { return DAY[this.k > .5 ? (this.i + 1) % 4 : this.i]; },
  step(dt) {
    if (!this.on) return; if (this.kind === 'move') { this.t += dt; this.k = U.smooth(this.HOLD, this.HOLD + this.TURN, this.t); if (this.t >= this.HOLD + this.TURN) { this.t = 0; this.k = 0; this.i = (this.i + 1) % 4; } }
    const id = DAY.indexOf(this.now); if (id !== this.said) { this.wait -= dt; if (this.wait <= 0 && !Snd.busy) { this.said = id; this.wait = 3; Snd.say(Math.random() < .6 ? 'gora' : 'kom', 't_' + DAY[id].k, { prio: 1 }); } }
  },
  // подмешать к настройкам света; storm 0..1 — метель на горе
  apply(u, storm, E) {
    const A = DAY[this.i], B = DAY[(this.i + 1) % 4], k = this.k, c = (o, n, s = 1) => { this.c1.setHex(A[n]); this.c2.setHex(B[n]); this.c1.lerp(this.c2, k); if (storm) this.c1.lerp(this.c2.setHex(E[n]).multiplyScalar(this.night ? .45 : 1), storm); o.copy(this.c1).multiplyScalar(s); }, L = n => U.lerp(U.lerp(A[n], B[n], k), E[n], storm);
    const nA = A.k === 'night', nB = B.k === 'night'; this.night = U.lerp(nA ? 1 : 0, nB ? 1 : 0, k); const swap = k > 0 && nA !== nB, D = T9.set(A.d[0], A.d[1], A.d[2]), W = swap ? Math.abs(1 - 2 * k) : 1; if (swap) { if (k > .5) D.set(B.d[0], B.d[1], B.d[2]); D.y = U.lerp(-.12, D.y, W); } else D.lerp(T9b.set(B.d[0], B.d[1], B.d[2]), k); D.x *= -this.dir; D.z *= this.dir; const cl = Game.role === 'climb'; if (cl) { D.z *= -.8; D.y = Math.max(D.y, .36 * W); } D.normalize(); /* на подъёме светит в спину: иначе гора закрывает солнце */ const vy = q => q.v ?? q.d[1], V = this.vis = D.clone(); if (D.y > 0) { V.y = swap ? D.y * (k > .5 ? vy(B) / B.d[1] : vy(A) / A.d[1]) : U.lerp(vy(A), vy(B), k); V.normalize(); } this.isMoon = (k > .5 ? nB : nA) ? 1 : 0;
    if (D.y < .07) { D.y = .07; D.normalize(); } u.uSunDir.value.copy(D); u.uSunV.value.copy(V); const si = L('si') * U.lerp(.25, 1, Math.min(1, W * 1.6)); c(u.uSunCol.value, 'sunC', si / Math.PI); c(Gfx.sun.color, 'sunC'); Gfx.sun.intensity = si; c(u.uSkyTop.value, 'top'); c(u.uSkyMid.value, 'mid'); c(u.uSkyHor.value, 'hor'); c(Gfx.hemi.color, 'hs'); c(Gfx.hemi.groundColor, 'hg'); Gfx.hemi.intensity = L('hi') * (cl ? 1.2 : 1); u.uPuff.value.copy(Gfx.hemi.color).multiplyScalar(this.night * .95); u.uCloud.value = L('cloud'); this.storm = storm;
  },
  make(root) { this.ro = 0;
    const M = (c, k = 1) => { const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, depthWrite: false }); m.color.multiplyScalar(k); return m; }, add = (g, geo, m, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); o.frustumCulled = false; o.renderOrder = -9 + (this.ro = (this.ro || 0) + .01) % 1; g.add(o); return o; }, disc = new THREE.CircleGeometry(1, 48), dark = M(0x1d2b45), arc = (r, w, a) => new THREE.RingGeometry(r - w, r + w, 28, 1, Math.PI + a, Math.PI - 2 * a), rect = new THREE.PlaneGeometry(1, 1);
    // солнце: лучи крутятся, лицо улыбается
    const S = this.sun = new THREE.Group(), R = this.rays = new THREE.Group(); S.add(R); const ray = new THREE.BufferGeometry(); ray.setAttribute('position', new THREE.Float32BufferAttribute([-.17, 1.2, 0, .17, 1.2, 0, 0, 1.75, 0], 3)); for (let i = 0; i < 14; i++) add(R, ray, M(0xffd23e, 1.7), [0, 0, 0], [0, 0, i / 14 * U.TAU], [1, i % 2 ? 1 : 1.12, 1]); add(S, disc, M(0xffe06a, 1.75), [0, 0, .01]); const gl = new THREE.Shape(); gl.moveTo(-.4, .13); gl.lineTo(.4, .13); gl.lineTo(.33, -.14); gl.quadraticCurveTo(0, -.32, -.33, -.14); const G = new THREE.ShapeGeometry(gl); for (const s of [1, -1]) { add(S, G, dark, [.41 * s, .2, .03]); add(S, rect, M(0x6f8fd0, 1.2), [.41 * s - .1, .24, .04], [0, 0, -.7], [.07, .22, 1]); add(S, disc, M(0xff9a5a, 1.2), [.62 * s, -.2, .02], [0, 0, 0], [.13, .1, 1]); } add(S, rect, dark, [0, .3, .03], [0, 0, 0], [1.75, .07, 1]); this.grin = add(S, arc(.42, .05, .25), dark, [0, -.08, .03]);
    // луна: спит в колпаке
    const N = this.moon = new THREE.Group(); add(N, disc, M(0xf3e8c6, 1.15), [0, 0, .01]); for (const [x, y, r] of [[-.5, .3, .13], [.45, -.5, .16], [-.2, -.68, .1], [.68, .12, .08]]) add(N, disc, M(0xdccb9c, 1.05), [x, y, .02], [0, 0, 0], [r, r, 1]); for (const s of [1, -1]) { add(N, arc(.17, .032, .15), dark, [.33 * s, .12, .03]); add(N, disc, M(0xf2b6a2), [.52 * s, -.14, .02], [0, 0, 0], [.13, .09, 1]); } this.snore = add(N, disc, M(0x7d4a52), [0, -.3, .03], [0, 0, 0], [.1, .1, 1]);
    const cap = new THREE.Shape(); cap.moveTo(-.86, .52); cap.quadraticCurveTo(0, 1.02, .86, .52); cap.quadraticCurveTo(.8, 1.5, 1.45, 1.35); cap.quadraticCurveTo(.5, 2.1, -.86, .52); add(N, new THREE.ShapeGeometry(cap), M(0xe0533f, .9), [0, 0, .035]); add(N, disc, M(0xffffff, .95), [1.47, 1.3, .045], [0, 0, 0], [.17, .17, 1]); const br = new THREE.RingGeometry(1.42, 1.62, 28, 1, Math.PI * .3, Math.PI * .4); add(N, br, M(0xffffff, .95), [0, -.72, .04]); N.rotation.order = 'YXZ';
    // звёзды
    const n = 1100, P = new Float32Array(n * 3), q = U.rng(8); for (let i = 0; i < n; i++) { const a = q() * U.TAU, y = Math.min(1, Math.pow(q(), .8) * .95 + .05), k = Math.sqrt(Math.max(0, 1 - y * y)); P[i * 3] = Math.cos(a) * k * 8300; P[i * 3 + 1] = y * 8300; P[i * 3 + 2] = Math.sin(a) * k * 8300; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.st = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff2cf, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false })); this.st.frustumCulled = false; this.st.renderOrder = -9.5; for (const o of [S, N, this.st]) root.add(o);
  },
  frame(dt) {
    if (!this.on || !this.vis || !this.sun) return; const c = Gfx.camera.position, t = Gfx.time; this.st.position.copy(c); this.st.material.opacity = this.night * .9 * (1 - (this.storm || 0)); this.st.visible = this.st.material.opacity > .02; const hide = (this.storm || 0) > .5;
    for (const [o, v, r] of [[this.sun, !this.isMoon, 330], [this.moon, this.isMoon, 380]]) { o.visible = v && !hide; if (!o.visible) continue; o.position.copy(c).addScaledVector(this.vis, 7900); o.lookAt(c); o.scale.setScalar(r * (1 + .02 * Math.sin(t * 2))); } this.rays.rotation.z = t * .12; const mo = Math.max(Snd.mouth('gora'), 0); this.grin.scale.setScalar(1 + .12 * Math.sin(t * 1.7) + mo * .1); const s = .09 + .05 * Math.sin(t * 1.4); this.snore.scale.set(s, s, 1); if (this.moon.visible) this.moon.rotateZ(.08 * Math.sin(t * .7) - .15);
  },
};
const T9 = v3(), T9b = v3();

// ── Сценки: пока спокойно, герои болтают между собой ──
const SKITS = {
  ski: [['kom:s1a', 'gora:s1b', 'kom:s1c'], ['bear:s2a', 'peng:s2b', 'bear:s2c'], ['gran:s3a', 'kom:s3b', 'gran:s3c'], ['ski:s4a', 'gora:s4b', 'ski:s4c'], ['peng:s5a', 'kom:s5b', 'peng:s5c'], ['kom:s6a', 'cow:s6b', 'kom:s6c'], ['gora:s13a', 'kom:s13b', 'gora:s13c']],
  climb: [['clm:s7a', 'gora:s7b', 'clm:s7c'], ['goat:s8a', 'cow:s8b', 'goat:s8c'], ['clm:s9a', 'gran:s9b', 'clm:s9c'], ['gora:s10a', 'clm:s10b', 'gora:s10c'], ['bear:s11a', 'marm:s11b', 'bear:s11c'], ['yeti:s12a', 'clm:s12b', 'yeti:s12c'], ['gora:s13a', 'kom:s13b', 'gora:s13c']],
  para: [['pil:s14a', 'goo:s14b', 'pil:s14c'], ['par:s15a', 'gora:s15b', 'par:s15c'], ['goo:s16a', 'peng:s16b', 'goo:s16c'], ['san:s17a', 'pil:s17b', 'san:s17c'], ['kom:s18a', 'par:s18b', 'kom:s18c']],
};
const Skit = {
  t: 24, reset() { this.t = U.rand(16, 24); },
  step(dt, m, role) { const st = m.state; if (!(st === 'ski' && m.state2 !== 'fin' && !m.jp || st === 'walk' || st === 'climb' || st === 'fly' && !(m.rag > 0) && !m.over) || m.avaGap != null || m.ava || m.chase || m.gust) return; if (Snd.busy) return; this.t -= dt; if (this.t > 0) return; this.t = U.rand(24, 38); const L = SKITS[role], B = Save.d.sk ||= {}; let b = B[role]; if (!Array.isArray(b) || !b.length || b.some(i => i >= L.length)) b = B[role] = U.shuffle(L.map((_, i) => i)); Snd.talk([...L[b.pop()].map(s => { const [w, k] = s.split(':'); return [w, k, { prio: 1, skit: 1 }]; }), ['sfx', 'badum', { skit: 1 }]]); },
};
