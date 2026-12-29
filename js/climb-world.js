'use strict';
// Мир альпиниста: деревня, луг, лес, стена, приют, ледник, лицо горы, гребень и вершина.
// d — путь от деревни к вершине (d = −z), x — поперёк
// Настройки текущей стороны горы. Меняет setClimb: южная — ниже, северная — в climb-north.js
let CLIMB, CLIMB_ZONES, SHELTERS, FIRES, GUSTS;
const CLIMBS = {};
const setClimb = k => { CLIMB = CLIMBS[k]; CLIMB_ZONES = CLIMB.zones; SHELTERS = CLIMB.shelters; FIRES = CLIMB.fires; GUSTS = CLIMB.gusts; };
CLIMBS.climb = {
  top: 436, topY: 240, y0: 3.5, H: 4444, base: 1200, snowY: 58, quests: 7, rescues: 3, near: 425,
  zones: [
    { d: -60, n: _t('Нижние Сугробы'), s: _t('Последнее место, где чай горячий') },
    { d: 24, n: _t('Коровий луг'), s: _t('Смотрите под ноги. Очень внимательно') },
    { d: 62, n: _t('Медвежий лес'), s: _t('Медведь дома. Не шумите') },
    { d: 131, n: _t('Стена'), s: _t('Дальше на четвереньках') },
    { d: 163, n: _t('Приют «Тёплые носки»'), s: _t('Носки сдавать у входа') },
    { d: 203, n: _t('Ледник'), s: _t('Трещины настоящие, пингвины тоже') },
    { d: 283, n: _t('Лицо горы'), s: _t('Лезем по нему. Она в курсе') },
    { d: 342, n: _t('Гребень'), s: _t('Слева пропасть. Справа другая') },
    { d: 400, n: _t('Вершина'), s: _t('Ещё чуть-чуть. Все так говорят') },
  ],
  cx: d => 11 * Math.sin((d - 40) / 21) * U.smooth(38, 60, d) * U.smooth(132, 116, d) + 5.5 * Math.sin((d - 348) / 13.5) * U.smooth(350, 362, d) * U.smooth(400, 388, d),
  cracks: [[221, 0], [246, 2.1], [268, 4]],
  crackD: (c, x) => c[0] + 3.4 * Math.sin(x * .085 + c[1]) + .9 * Math.sin(x * .31 + c[1]),
  // Камни на леднике: за ними прячутся от лавины [x, d, размер]
  shelters: [[-13, 209, 2.7], [9, 211, 2.5], [-3, 233, 2.8], [18, 235, 2.5], [-17, 257, 2.8], [5, 258, 2.6], [-9, 279, 2.6], [12, 278, 2.7]],
  fires: [[3.6, 129.5, _t('Опушка')], [5, 171.5, _t('Приют')], [3, 200.5, _t('Край ледника')], [-1.5, 283.2, _t('Подбородок')], [0, 345, _t('Лоб')], [0, 401, _t('Плечо')]],
  // ветер по местам: [от, до, пауза от, пауза до, сила, откуда]
  gusts: [[135, 160, 12, 17, .8, 'side'], [206, 282, 15, 22, .8, 'side'], [288, 341, 9, 13, .95, 'face'], [351, 397, 6.5, 9.5, 1.15, 'side'], [406, 433, 9, 12, 1, 'side']],
  // лавины: [от, до, настройки, реплика, заголовок]
  avas: [[226.5, 246, { d0: 287, d1: 199, w: 36, v: 17.5, pre: 1.5, shel: 1 }, 'c_ava', _t('Лавина!')], [250.5, 263, { d0: 287, d1: 199, w: 36, v: 15, pre: 1.7, shel: 1 }, 'c_ava', _t('Опять лавина!')], [309, 330, { d0: 344, d1: 289, w: 22, v: 11, pre: 1.8, big: .75, dep: 9 }, 'c_dandruff', _t('Перхоть!')], [412, 440, { d0: 433.5, d1: 401, w: 11, v: 8, pre: 2.2, big: .85, dep: 9 }, 'c_lastava', _t('Последняя лавина!')]],
  // камнепады: [от, до, высота от, высота до, откуда сыплется]
  rocks: [[134, 158, 32, 60, 160]],
  rest: [[144, 150], [303, 334]], say: i => ['gora', 'c_zone' + i], start: [_t('Нижние Сугробы'), _t('До вершины 3244 метра вверх')],
  soft: d => d > 373 && d < 386, bound: d => (d < 40 ? 47 : d < 200 ? 52 : 44),
  // слишком низко сбоку от гребня — пора звать спасателей
  off: (d, y) => d > 342 && y < (d < 398 ? 163 : 176) || d > 288 && d <= 342 && y < 101 || y < -2 || d > 452 && y < 214,
  bars: [[4, 11, '#9cc46a'], [11, 31, '#2f6b4a'], [31, 62, '#8d867c'], [62, 65, '#d8402b'], [65, 107, '#8fd3e8'], [107, 174, '#e9b29c'], [174, 190, '#5fb0dc'], [190, 240, '#f2b134']],
};
const climbAlt = y => CLIMB.base + U.clamp((y - CLIMB.y0) / (CLIMB.topY - CLIMB.y0)) * (CLIMB.H - CLIMB.base);

class ClimbWorld {
  constructor(root, key = 'climb', dz = -200) {
    this.root = root; this.hm = HeightMap.unpack(TERRAIN[key]); const R = HeightMap.unpack(TERRAIN.range), k = .42, v = .215; for (let i = 0; i < R.h.length; i++) R.h[i] *= v;
    this.rm = new HeightMap(R.nx, R.nz, R.x0 * k, R.z0 * k + dz, R.step * k, R.h); this.cols = new Map(); this.plats = []; this.t = 0; this.clouds = []; this.homes = [[17.5, -184, 5.6], [-19, 3, 5.4], [20, 8, 5.4]];
  }
  h(x, z) { return this.hm.inside(x, z, 1.3) ? Math.max(this.hm.height(x, z), this.rm.height(x, z)) : this.rm.height(x, z); }
  n(x, z, o, e = .8) { const a = this.h(x + e, z) - this.h(x - e, z), b = this.h(x, z + e) - this.h(x, z - e), l = Math.hypot(a, 2 * e, b); o.x = -a / l; o.y = 2 * e / l; o.z = -b / l; return o; }
  // мостики и лестницы поверх рельефа
  plat(p) { p.c = Math.cos(p.a); p.s = Math.sin(p.a); this.plats.push(p); return p; }
  platAt(x, z, y) { for (const p of this.plats) { if (p.off) continue; const dx = x - p.x, dz = z - p.z, u = dx * p.s + dz * p.c, w = dx * p.c - dz * p.s; if (Math.abs(u) < p.l / 2 && Math.abs(w) < p.w / 2) { const q = U.lerp(p.y0, p.y1, u / p.l + .5) + (p.sag ? p.sag(u) : 0); if (y > q - .9) return [q, p]; } } return null; }
  ground(x, z, y = 1e9) { const h = this.h(x, z), p = this.plats.length && this.platAt(x, z, y); return p && p[0] > h ? p[0] : h; }
  zone(d) { let i = CLIMB_ZONES.length - 1; while (i > 0 && CLIMB_ZONES[i].d > d) i--; return i; }
  crackAt(x, d, pad = 1.9) { for (const c of CLIMB.cracks) if (Math.abs(d - CLIMB.crackD(c, x)) < pad && Math.abs(x) < 34) return c; return null; }

  // ── Препятствия: круги в клетках по 6 м ──
  key(x, z) { return Math.floor(-z / 6) * 4096 + Math.floor(x / 6) + 2048; }
  col(x, z, r, h, kind, ref, y) { const y0 = y ?? this.h(x, z), c = { x, z, r, y0: y0 - 1.5, y1: y0 + h, kind, ref }, R = Math.ceil(r / 6); for (let a = -R + 1; a < R; a++) for (let b = -R + 1; b < R; b++) { const k = this.key(x + a * 6, z + b * 6); (this.cols.get(k) || this.cols.set(k, []).get(k)).push(c); } return c; }
  near(x, z, f) { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const l = this.cols.get(this.key(x + a * 6, z + b * 6)); if (l) for (const c of l) if (!c.off) f(c); } }
  // вытолкнуть точку из предметов
  push(p, r, v) { let hit = null; this.near(p.x, p.z, c => { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = r + c.r; if (d < R && p.y < c.y1 && p.y > c.y0 - .5) { const k = (R - d) / (d || 1); p.x += dx * k; p.z += dz * k; if (v) { const nx = dx / (d || 1), nz = dz / (d || 1), q = v.x * nx + v.z * nz; if (q < 0) { v.x -= nx * q * 1.3; v.z -= nz * q * 1.3; } } hit = c; } }); return hit; }

  async build(prog = async () => { }) {
    const q = Gfx.quality, root = this.root, H = this.hm, r = U.rng(77), nn = {};
    const mat = this.mat = Gfx.terrainMat({ scale: 1, snowLine: 57, snowBand: 15, rockCut: .60, fade: 130, detail: 1.12, strata: .5 });
    const dPath = (x, d) => (d > -14 && d < 134 ? Math.abs(x - CLIMB.cx(d)) : 99), crack = (x, d) => { let m = 9; for (const c of CLIMB.cracks) m = Math.min(m, Math.abs(d - CLIMB.crackD(c, x))); return m; };
    this.dPath = dPath;
    this.mesh = Gfx.terrainMesh(H, mat, { stride: q ? 1 : 2, mat: (x, z, y, ny) => {
      const d = -z, p = U.smooth(2.2, .9, dPath(x, d) + .5 * U.noise(x * .4, z * .4)), v = U.smooth(1.05, .7, Math.hypot(x / 40, (d + 12) / 26)) * U.smooth(-.1, .5, U.noise(x * .09, z * .09)) * .6, f = U.smooth(1.1, .75, Math.hypot(x / 27, (d - 312) / 30)), c = d > 205 && d < 284 && Math.abs(x) < 42 ? U.smooth(3.5, 2.3, crack(x, d)) : 0, w = U.smooth(24, 34, d) * U.smooth(164, 154, d) * U.smooth(66, 52, y) * U.smooth(.55, .75, ny) * U.smooth(-.15, .2, U.noise(x * .03, z * .03) + .12);
      return [U.smooth(150, 240, y) * .3 + (d > 162 && d < 284 ? .3 : 0) - f * 1.35 + U.smooth(336, 346, d) * .3, f > .25 ? -f : p > .15 ? -p : v > .2 ? -v : w * .6, Math.max(c, d > 203 && d < 284 && Math.abs(x) < 40 ? U.smooth(.2, .42, U.noise(x * .07 + 9, z * .07)) * .75 : 0)];
    } }); root.add(this.mesh); await prog(.3);
    this.rmat = Gfx.terrainMat({ scale: .3, snowLine: 70, snowBand: 18, rockCut: .66, fade: 60000, detail: 1.15, strata: .9 });
    const G = this.range = Gfx.terrainMesh(this.rm, this.rmat, { stride: q ? 1 : 2, cast: false, mat: (x, z, y, ny) => { const f = U.smooth(76, 42, y + 18 * U.noise(x * .014, z * .014 + 4)) * U.smooth(2, 9, y) * U.smooth(-.12, .16, U.noise(x * .01, z * .01) + .1); return [U.smooth(34, 130, y) * .14, f, 0]; } }); G.receiveShadow = false; G.frustumCulled = false; root.add(G); await prog(.45);
    this.wood(r, nn); await prog(.6); this.rocks(r, nn); this.village(r); this.hut(); await prog(.75); this.meadow(r, nn); this.glacier(r); this.sea(); await prog(.85);
    this.face = new Face(root, H, mat, { z0: -312, k: 1.2 }); this.summit(); await prog(.95);
  }

  wood(r, nn) {
    const q = Gfx.quality, hi = [[], [], []], lo = [[], [], []], hs = [[], [], []], ls = [[], [], []], la = [[], []], used = [], N = [760, 1150, 1500][q]; let c = 0;
    const keep = [[CLIMB.cx(64) - 3.6, 64, 6], [CLIMB.cx(64) - 2, 58, 6], [-20, 98, 8], [-14, 92, 9.5], [CLIMB.cx(80) + 10, 80, 4], [-13, 130.5, 4], [CLIMB.cx(66) + 4, 67, 3.5]];
    const free = (x, d, m) => { for (const u of used) if (Math.abs(u[0] - x) < m && Math.abs(u[1] - d) < m && Math.hypot(u[0] - x, u[1] - d) < m) return false; return true; };
    for (let k = 0; k < N * 8 && c < N; k++) {
      const inF = k % 3 === 0, x = inF ? (r() - .5) * 78 : (r() - .5) * 292, d = inF ? 58 + r() * 74 : -58 + r() * 300, z = -d, y = this.h(x, z), pd = this.dPath(x, d); if (y > 82 || Math.hypot(x / 46, (d + 12) / 32) < 1) continue; this.n(x, z, nn, 1.2); if (nn.y < .68) continue;
      const lane = Math.abs(x - CLIMB.cx(d)) < 34; if (d < 62 && lane && Math.abs(x) < 38 && r() < .86) continue; if (d > 131 && d < 290 && Math.abs(x) < (d > 162 ? 36 : 44)) continue; if (lane && d > 118 && Math.abs(x - 3) < 8) continue; if (pd < 3.1 || keep.some(q => Math.hypot(x - q[0], d - q[1]) < q[2])) continue; if (lane && !free(x, d, 3.5)) continue; if (!lane && U.noise(x * .03 + 3, z * .03) + .3 < r() * .4) continue;
      const h = (lane ? 7 + r() * 5 : 5.5 + r() * 6) * (1 - U.smooth(50, 85, y) * .35), sn = y > 40, L = r() < .16 && !sn; if (lane && d < 134) { used.push([x, d]); this.col(x, z, .42, h * .7, 'tree', { h }); }
      (L ? la[r() * 2 | 0] : (lane && q ? (sn ? hs : hi) : sn ? ls : lo)[r() * 3 | 0]).push([x, y - .3, z, h, r() * 7, (r() - .5) * .07, (r() - .5) * .07, h * (.94 + r() * .2)]); c++;
    }
    for (let v = 0; v < 3; v++) { scatter(this.root, Mdl.spruce(v, 0), Mat.tree, hi[v]); scatter(this.root, Mdl.spruce(v, 1), Mat.tree, hs[v]); scatter(this.root, Mdl.spruce(v, 0, true), Mat.tree, lo[v]); scatter(this.root, Mdl.spruce(v, 1, true), Mat.tree, ls[v]); } la.forEach((l, v) => scatter(this.root, Mdl.larch(v, !q), Mat.tree, l));
    const ms = []; for (let i = 0; i < 46; i++) { const d = 64 + r() * 66, x = CLIMB.cx(d) + (r() - .5) * 26; if (this.dPath(x, d) < 1.6) continue; ms.push([x, this.h(x, -d) - .02, -d, .9 + r() * 1.1, r() * 7, (r() - .5) * .3, (r() - .5) * .3]); } scatter(this.root, Mdl.mushroom(), Mat.obj, ms); this.used = used;
  }
  rocks(r, nn) {
    const L = [[], [], []]; for (let k = 0; k < 900; k++) { const x = (r() - .5) * 250, d = 20 + r() * 440, z = -d, y = this.h(x, z), lane = Math.abs(x - CLIMB.cx(d)) < (d > 340 ? 9 : 30); if (y < 5 || d > 284 && d < 345 && Math.abs(x) < 32 || lane && r() < .84 || this.dPath(x, d) < 3 || Math.hypot(x - 15, d - 181) < 13 || lane && d > 160 && d < 345 || lane && d > 338) continue; this.n(x, z, nn); if (nn.y < .5) continue; const s = lane ? .4 + r() * .7 : .7 + r() * r() * 3.4; L[k % 3].push([x, y - s * .22, z, s, r() * 7, (r() - .5) * .6, (r() - .5) * .6]); if (lane) this.col(x, z, s * .85, s * .8, 'rock'); }
    for (const [x, d, s] of SHELTERS) { const y = this.h(x, -d); L[(x + 99 | 0) % 3].push([x, y + s * .28, -d, s, x, .1, .12, s * 1.35]); this.col(x, -d, s * .86, s * 1.5, 'shelter', { x, d, s }); } L.forEach((l, v) => scatter(this.root, Mdl.rock(v), this.mat, l));
  }
  put(o, x, d, y = 0, ry = 0, s) { o.position.set(x, this.h(x, -d) + y, -d); o.rotation.y = ry; if (s) o.scale.setScalar(s); this.root.add(o); o.updateMatrixWorld(); return o; }
  sign(x, d, lines, o = {}) { const g = Mdl.sign(lines, o); this.put(g, x, d, -.12, o.ry || 0, o.s); this.col(x, -d, .45, 2.4, 'sign'); return g; }
  village(r) {
    this.chim = []; for (const [x, d, ry, v] of [[-19, -3, .55, 0], [20, -8, -.6, 1], [-25, -23, .9, 2], [27, -26, -.9, 0], [-12, -36, 2.6, 1], [15, -38, -2.7, 2]]) { const m = this.put(mesh(Mdl.cottage(v, 0)), x, d, -.35, ry, .92); this.col(x, -d, 4.6, 8, 'house'); this.chim.push(m.localToWorld(v3(1.5, 8.8, -1.6))); }
    this.put(mesh(Mdl.church(0)), -34, 2, -.3, .8, .95); this.col(-34, -2, 4.2, 10, 'house'); const f = []; for (let i = 0; i < 26; i++) { const S = i % 2 ? 1 : -1, d = 12 + (i >> 1) * 3.4, x = CLIMB.cx(d) + S * (4.4 + .5 * Math.sin(d * .3)); if (d > 58 || (S < 0 && d > 30 && d < 40)) continue; f.push([x, this.h(x, -d) - .06, -d, .85, Math.PI / 2 + .06 * Math.sin(i * 3), 0, 0]); this.col(x, -d, .5, 1, 'fence'); this.col(x, -d - 1.1, .5, 1, 'fence'); this.col(x, -d + 1.1, .5, 1, 'fence'); } scatter(this.root, Mdl.fence(), Mat.obj, f);
    this.sign(3.6, 9.5, [_t('ВЕРШИНА'), _t('4444 м')], { w: 2.3, h: 1.1, bg: '#f2b134', ry: -.25 }); this.sign(CLIMB.cx(64) - 3.6, 64, [_t('МЕДВЕЖИЙ ЛЕС'), _t('не орать')], { w: 2.4, h: 1.1, bg: '#d8402b', fg: '#fff7e6', ry: .25 });
    for (const [x, d] of [[-8, 24], [13, 30], [-14, 47], [16, 19]]) { this.put(mesh(Mdl.bale()), x, d, 1.02, x); this.col(x, -d, 1.15, 2, 'hay'); }
  }
  meadow(r, nn) {
    const tf = [], F = [0xf2c14e, 0xffffff, 0xd0508a, 0x5a78d8], fl = F.map(() => []), n = [260, 640, 1100][Gfx.quality]; for (let i = 0; i < n; i++) { const d = -10 + r() * 134, x = CLIMB.cx(d) + (r() - .5) * 60; if (this.dPath(x, d) < 1.5 || Math.hypot(x / 26, (d + 14) / 18) < .6) continue; const y = this.h(x, -d); if (y > 40) continue; (i % 5 === 0 && d < 70 ? fl[r() * 4 | 0] : tf).push([x, y - .02, -d, 1.1 + r() * 1.2, r() * 7, 0, 0]); }
    scatter(this.root, Mdl.tuft(), Mat.grass, tf, { cast: false }); fl.forEach((l, i) => scatter(this.root, Mdl.flower(F[i]), Mat.grass, l, { cast: false }));
  }
  hut() {
    const m = this.hutM = this.put(mesh(Mdl.cottage(1, 1)), 17.5, 184, -.3, -.28, .95); this.col(17.5, -184, 4.5, 8, 'house'); this.chim.push(m.localToWorld(v3(1.5, 8.8, -1.6))); const s = Mdl.sign([_t('ПРИЮТ'), _t('ТЁПЛЫЕ НОСКИ')], { w: 3, h: 1.05, bg: '#d8402b', fg: '#fff7e6', posts: 1 }); this.put(s, 7.2, 175.5, -.1, -.1); this.col(7.2, -175.5, .6, 2, 'sign');
    this.put(mesh(Mdl.bench()), 9.4, 173.2, 0, .5); this.put(mesh(Mdl.tent()), 25, 172, -.05, -.7); this.col(25, -172, 1.7, 1.6, 'tent');
    // верёвка с носками перед приютом
    const g = new Geo(), C = [0xd8432b, 0xf2c14e, 0x1f8f8a, 0xffffff, 0x2d6fae, 0xf26aa0]; g.rod([-3, 0, 0], [-3, 2.3, 0], .06, .05, 0x6b4a33); g.rod([3, 0, 0], [3, 2.3, 0], .06, .05, 0x6b4a33); g.tube([[-3, 2.2, 0], [0, 1.95, 0], [3, 2.2, 0]], () => .015, 0xe9dcc0, { segs: 12, seg: 5, cap: false }); for (let i = 0; i < 9; i++) { const x = -2.6 + i * .65, y = 2.2 - .25 * (1 - (x / 3) ** 2), c = C[i % 6]; g.rbox(.15, .42, .06, .028, v => (Math.floor(v.y * 14) % 2 ? c : 0xfdf6e6), { at: [x, y - .22, 0] }); g.rbox(.15, .12, .24, .05, c, { at: [x, y - .43, .08] }); } this.socks = this.put(mesh(g.build()), 5.6, 180.5, 0, .12); this.socks.geometry.userData.keep = false;
  }
  glacier(r) {
    const ice = v => Mdl.geo('icer' + v, () => { const g = Mdl.rock(v).clone(), a = g.attributes.aM.clone(); for (let i = 0; i < a.count; i++) { a.setX(i, .3); a.setW(i, 1); } g.setAttribute('aM', a); g.userData.keep = true; return g; }), L = [[], [], []]; this.iceGeo = ice;
    for (let k = 0; k < 90; k++) { const c = CLIMB.cracks[k % 3], x = (r() - .5) * 66, d = CLIMB.crackD(c, x) + (r() < .5 ? -1 : 1) * (2.7 + r() * 1.4); if (Math.abs(x) < 24 && r() < .8) continue; const s = .5 + r() * 1.3; L[k % 3].push([x, this.h(x, -d) + s * .2, -d, s, r() * 7, (r() - .5) * .8, (r() - .5) * .8, s * (1 + r())]); if (Math.abs(x) < 34) this.col(x, -d, s * .8, s, 'ice'); } L.forEach((l, v) => scatter(this.root, ice(v), this.mat, l));
    // лестницы через первые две трещины
    const lad = Mdl.geo('ladder', () => { const g = new Geo(); for (const S of [1, -1]) g.rbox(.09, .11, 7.4, .03, 0xc9d3da, { at: [S * .42, 0, 0], glo: .7 }); for (let i = 0; i < 15; i++) g.rod([-.42, .02, -3.5 + i * .5], [.42, .02, -3.5 + i * .5], .035, .035, i % 5 === 2 ? 0xd8432b : 0xdfe6ea, { seg: 8, glo: .7 }); return g.build(); });
    this.lad = [[CLIMB.cracks[0], 5], [CLIMB.cracks[1], -9]].map(([c, x]) => { const d = CLIMB.crackD(c, x), y0 = this.h(x, -(d - 3.6)) + .1, y1 = this.h(x, -(d + 3.6)) + .1, o = mesh(lad); o.position.set(x, (y0 + y1) / 2, -d); o.rotation.x = Math.atan2(y1 - y0, 7.2); this.root.add(o); return this.plat({ x, z: -d, a: 0, l: 7.3, w: 1.15, y0: y1, y1: y0, o, ladder: 1, by: o.position.y }); });
    for (const p of this.lad) { this.put(mesh(Mdl.marker(0xe0402c)), p.x - 1.2, -p.z - 4.2, -.1); this.put(mesh(Mdl.marker(0xe0402c)), p.x + 1.2, -p.z - 4.2, -.1); } this.sign(-3.4, 204.5, [_t('ЛЕДНИК'), _t('трещины свежие')], { w: 2.5, h: 1.1, bg: '#2d6fae', fg: '#ffffff', ry: .15 });
  }
  summit() {
    const x = 5.2, d = 438; this.put(Mdl.sign([_t('ВЕРШИНА 4444'), _t('руками не трогать')], { w: 2.6, h: 1.1, bg: '#f2b134' }), 3.4, 438.4, -.15, -.5); this.sign(CLIMB.cx(388) - 2.9, 388.2, [_t('ДЫРКА')], { ry: .3, w: 1.5, h: .7, bg: '#d8402b', fg: '#fff7e6' });
  }
  // море облаков ниже приюта
  sea(y = 47) {
    this.seaY = y; const m = this.seaM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...Gfx.u, uC: { value: v3() } }, vertexShader: 'varying vec3 vW, vVP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 v = viewMatrix * w; vVP = v.xyz; gl_Position = projectionMatrix * v; }', fragmentShader: `#include <common>
varying vec3 vW, vVP; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uC; ${GLSL.sky}
void main(){ vec2 p = vW.xz * .0011, w = vec2(uTime * .0021, 0.); float a = texture2D(uNoise, p + w).r * .55 + texture2D(uNoise, p * 2.7 - w).r * .3 + texture2D(uNoise, p * 7.).g * .15, b = texture2D(uNoise, p + w + uSunDir.xz * .03).r; float d = length(vW.xz - uC.xz), up = cameraPosition.y - vW.y;
 float k = smoothstep(.34, .6, a) * smoothstep(3., 26., up) * smoothstep(40., 170., d) * smoothstep(1500., 900., d); if (k < .01) discard; vec3 c = mix(uSkyMid * .7 + .25, uSunCol * .62 + .3, clamp(.5 + (a - b) * 3., 0., 1.)); gl_FragColor = vec4(applyFog(c, vVP * .6), k * .95);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
    for (const o of [0, -9]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), m); c.position.set(0, this.seaY + o, -260); c.renderOrder = 3; this.root.add(c); this.clouds.push(c); }
    this.puffs = HeroMountain.puffs(this.root, [[-104, 150, -300, 20], [112, 128, -270, 19], [-86, 196, -420, 17], [96, 214, -440, 18], [-150, 96, -150, 24], [150, 104, -120, 25], [-60, 232, -520, 24], [66, 176, -345, 9], [-64, 160, -330, 9]]);
  }
  frame(dt, cam) { this.t += dt; this.seaM.uniforms.uC.value.copy(cam); this.face.frame(dt); for (const c of this.puffs) c.position.x = c.x0 + Math.sin(this.t * .05 + c.k) * 14; if (dt && Math.random() < dt * 3) { const c = U.pick(this.chim); if (Math.abs(c.z - cam.z) < 130) FX.p.emit(c.x, c.y, c.z, .5, 1.2, 0, { life: 4, s0: .4, s1: 2.2, a: .28, c: FX.c.smoke }); } }
}
