'use strict';
// Северная сторона: вторая гора альпиниста. Здесь её настройки, мир, жители и беды; механика общая — climb.js
CLIMBS.north = {
  top: 516, topY: 247, y0: 3, H: 4444, base: 700, snowY: 37, quests: 7, rescues: 4, near: 505, hello: 'n_start',
  zones: [
    { d: -60, n: _t('Дно долины'), s: _t('Ниже только погреб') },
    { d: 46, n: _t('Речка Простуда'), s: _t('Прыгай по льдинам. Они уплывают') },
    { d: 82, n: _t('Тёмный лес'), s: _t('Две берлоги. Обе жилые') },
    { d: 163, n: _t('Горячие ступени'), s: _t('Гейзер подбросит, если попросить') },
    { d: 210, n: _t('Чёрная стена'), s: _t('Два уступа, потом небо') },
    { d: 260, n: _t('Приют «Холодные уши»'), s: _t('Дальше метель. Грейтесь впрок') },
    { d: 280, n: _t('Белая пустота'), s: _t('Иди от фонаря к фонарю') },
    { d: 358, n: _t('Честное слово'), s: _t('Мост висит на нём') },
    { d: 396, n: _t('Ледопад'), s: _t('Он падает. Вы лезете. Кто кого') },
    { d: 434, n: _t('Пила'), s: _t('Гребень с двумя дырками') },
    { d: 482, n: _t('Вершина'), s: _t('Та же самая. Но теперь заслуженная') },
  ],
  cx: d => 13 * Math.sin((d - 84) / 17) * U.smooth(84, 102, d) * U.smooth(164, 146, d) + 5 * Math.sin((d - 436) / 11) * U.smooth(436, 446, d) * U.smooth(478, 468, d),
  cracks: [[326, 1]], crackD: (c, x) => c[0] + 3.4 * Math.sin(x * .085 + c[1]) + .9 * Math.sin(x * .31 + c[1]),
  river: x => 60 + 2.4 * Math.sin(x * .05), waterY: 3.1,
  shelters: [],
  fires: [[4, 42, _t('Берег речки')], [3, 81, _t('Опушка')], [5, 164.5, _t('Горячие ступени')], [-3, 207.5, _t('Под стеной')], [7, 263.5, _t('Приют')], [-4, 354.5, _t('У моста')], [4, 394.5, _t('Под ледопадом')], [2.4, 433, _t('Пила')], [-2.7, 486.5, _t('Плечо')]],
  gusts: [[213, 256, 11, 15, .85, 'side'], [365, 387, 5.5, 8, .8, 'side'], [402, 430, 15, 20, .8, 'side'], [441, 479, 6, 9, 1.15, 'side'], [490, 513, 8, 11, 1.05, 'side']],
  avas: [[404, 411, { d0: 434, d1: 397, w: 24, v: 11, pre: 2, big: .75, dep: 9 }, 'n_ava', _t('Лавина!')], [494, 520, { d0: 512, d1: 482, w: 11, v: 8, pre: 2.2, big: .85, dep: 9 }, 'c_lastava', _t('Последняя лавина!')]],
  rocks: [[213, 226, 54, 78, 236], [231, 243, 79, 101, 254], [249, 257, 101, 116, 259], [402, 411, 133, 156, 430]],
  rest: [[226, 232], [244, 249.5], [412, 418], [499, 505]], say: i => ['gora', 'n_zone' + i], start: [_t('Дно долины'), _t('До вершины 3744 метра вверх')],
  soft: d => d > 444.5 && d < 455.5 || d > 458.5 && d < 469.5, bound: d => (d < 74 ? 58 : d < 262 ? 50 : d < 362 ? 50 : d < 432 ? 34 : 44),
  off: (d, y) => d > 434 && y < (d < 486 ? U.lerp(166, 182, U.clamp((d - 434) / 40)) : 184) || d > 362 && d < 391 && y < 78 || y < -4 || d > 534 && y < 220,
  bars: [[3, 6, '#9cc46a'], [6, 9, '#2d8fd6'], [9, 40, '#2f6b4a'], [40, 53, '#f2b134'], [53, 118, '#5a5f6b'], [118, 128, '#dfeaf5'], [128, 131, '#d8402b'], [131, 184, '#8fd3e8'], [184, 204, '#5fb0dc'], [204, 247, '#e9b29c']],
};
// Задания северной стороны
Object.assign(CQ, {
  mail: { x: 1, t: _t('Зонтик'), s: () => _t('Подойди к бабушке Зине и нажми {0}', ACT()), at: m => m.gran, who: () => _t('Бабушка Зина'), gift: _t('зонтик-парашют'), done: _t('Держи прыжок в воздухе, и он раскроется') },
  post: { t: _t('Письмо для йети'), s: m => (m.have.post ? _t('Отнеси письмо йети. Он живёт на Пиле, за ледопадом') : _t('Возьми письмо у бабушки Зины в долине')), at: m => (m.have.post ? m.yeti : m.gran), who: m => (m.have.post ? _t('Йети') : _t('Бабушка Зина')), gift: _t('бросок через обе дырки'), done: _t('Ему написала мама. Йети рыдает от счастья') },
  hat: { t: _t('Валера на острове'), s: () => _t('Допрыгай по льдинам до островка справа и поговори'), at: m => m.val, who: () => _t('Валера'), gift: _t('тёплые наушники: в метели мёрзнешь вдвое медленнее'), done: _t('Наушники на месте. Метель не страшна') },
  cub: { t: _t('Потерянный медвежонок'), s: m => (m.cub.mode === 'idle' ? _t('Найди медвежонка в лесу слева и нажми {0}', ACT()) : _t('Веди его к маме, к дальней берлоге. Не отставай')), at: m => (m.cub.mode === 'idle' ? m.cub : m.mum), who: m => (m.cub.mode === 'idle' ? _t('Медвежонок') : _t('Мама')), gift: _t('ещё одно сердце, и медведи больше не дерутся'), done: _t('Семья в сборе. Медведи теперь за тебя') },
  race: { t: _t('Наперегонки с козлом'), s: m => (m.goat.mode === 'race' ? _t('Беги к флагам под стеной! Гейзер подбросит на ступень') : _t('Поговори с Аркадием и обгони его')), at: m => (m.goat.mode === 'race' ? { x: 0, z: -205.5, y: m.W.h(0, -205.5) } : m.goat), who: m => (m.goat.mode === 'race' ? _t('Финиш') : _t('Аркадий')), gift: _t('кошки: лезть легче'), done: _t('Кошки ваши: силы тратятся медленнее') },
  ham: { t: _t('Молоток Игоря'), s: m => (m.have.ham ? _t('Верни молоток Игорю, он сидит на том же уступе') : _t('Молоток лежит на первом уступе стены, слева')), at: m => (m.have.ham ? m.igor : m.ham), who: m => (m.have.ham ? _t('Игорь') : _t('Молоток')), gift: _t('верёвка на ледопаде: у неё силы не тратятся'), done: _t('Игорь повесил верёвку на ледопад') },
  lamp: { t: _t('Четыре фонаря'), s: (m, q) => _t('Зажги фонари в метели: {0} из 4. Держи {1}. У фонаря тепло', q.n || 0, ACT()), at: m => m.lamps.filter(e => !e.on).sort((a, b) => a.d - b.d)[0], who: () => _t('Фонарь'), gift: _t('метель утихнет'), done: _t('Метель увидела свет и смутилась') },
  choir: { t: _t('Пингвиний хор'), s: (m, q) => ((q.n || 0) < 3 ? _t('Собери певцов в метели: {0} из 3. Просто подойди', q.n || 0) : _t('Отведи певцов к дирижёру у моста')), at: (m, q) => ((q.n || 0) < 3 ? m.sing.filter(e => !e.on).sort((a, b) => a.d - b.d)[0] : m.cond), who: (m, q) => ((q.n || 0) < 3 ? _t('Певец') : _t('Дирижёр')), gift: _t('мост починят и придержат'), done: _t('Хор держит мост. И ноту') },
});
Object.assign(CTIP, {
  river: [_t('Прыгайте с льдины на льдину. Пробел — прыжок'), _t('Прыгайте с льдины на льдину. Стрелка — прыжок')], cold: [_t('В метели холодно. Грейтесь у костров и фонарей'), _t('В метели холодно. Грейтесь у костров и фонарей')], gey: [_t('Встаньте на гейзер: он подбросит на ступень'), _t('Встаньте на гейзер: он подбросит на ступень')],
  rope: [_t('Красная верёвка держит: у неё силы не тратятся'), _t('Красная верёвка держит: у неё силы не тратятся')], plank: [_t('Тёмные доски гнилые. Дырки перепрыгивайте'), _t('Тёмные доски гнилые. Дырки перепрыгивайте')],
});
Object.assign(CM, {
  muffs: () => Mdl.geo('muffs', () => { const g = new Geo(); for (const S of [1, -1]) { g.sph(.1, 0xf26aa0, { at: [.25 * S, 1.66, 0], s: [.7, 1.1, 1.1], seg: 14 }); g.sph(.06, 0xfdf6e6, { at: [.3 * S, 1.66, 0], s: [.5, 1, 1], seg: 10 }); } g.tube([[.26, 1.7, 0], [.24, 1.92, -.01], [0, 2.04, -.02], [-.24, 1.92, -.01], [-.26, 1.7, 0]], () => .02, 0xfdf6e6, { segs: 18, seg: 7, cap: false }); return g.build(); }),
  mail: () => Mdl.geo('mail', () => { const g = new Geo(); g.rbox(.42, .3, .1, .03, 0xfdf6e6, { at: [0, 1.52, -.34] }); for (const S of [1, -1]) g.rod([.19 * S, 1.65, -.4], [0, 1.52, -.4], .011, .011, 0xd8432b, { seg: 5 }); g.sph(.045, 0xd8432b, { at: [0, 1.51, -.4], s: [1, 1, .5] }); return g.build(); }),
  hammer: () => Mdl.geo('hammer', () => { const g = new Geo(); g.rod([0, 0, 0], [0, .62, 0], .03, .036, 0xb0703a, { seg: 9 }); g.rbox(.13, .13, .36, .03, 0xc9d3da, { at: [0, .64, .02], glo: .7 }); g.cone(.06, .18, 0xc9d3da, { at: [0, .64, -.24], r: [-Math.PI / 2, 0, 0], seg: 8, glo: .7 }); g.rbox(.075, .2, .075, .02, 0xd8432b, { at: [0, .1, 0] }); return g.build(); }),
  floe: v => Mdl.geo('floe' + v, () => { const g = new Geo(), r = U.rng(7 + v), P = []; for (let i = 0; i < 11; i++) { const a = i / 11 * U.TAU, k = .86 + r() * .16, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.pow(Math.pow(Math.abs(c), 3.4) + Math.pow(Math.abs(s), 3.4), 1 / 3.4); P.push([c * q * k * 3.05, s * q * k * 1.72]); } const e = o => new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, o, 0); g.ext(P, .5, 0x9fd6ea, { m: e(-.42), bevel: .06, glo: .5 }); g.ext(P.map(p => [p[0] * .97, p[1] * .96]), .2, 0xf6faff, { m: e(-.1), bevel: .07 }); return g.build(); }),
  lamp: () => Mdl.geo('lamp', () => { const g = new Geo(), D = 0x2b323d; g.cyl(.3, .36, .3, 0x5a5f6b, { at: [0, .1, 0], seg: 12 }); g.rod([0, .1, 0], [0, 3.1, 0], .085, .06, D, { seg: 10, glo: .3 }); g.tube([[0, 3.05, 0], [.1, 3.5, 0], [.55, 3.62, 0], [.85, 3.4, 0]], () => .035, D, { segs: 12, seg: 7 }); g.cone(.36, .3, 0xd8432b, { at: [.85, 3.3, 0], seg: 10 }); for (let i = 0; i < 6; i++) { const a = i / 6 * U.TAU; g.rod([.85 + .23 * Math.cos(a), 2.68, .23 * Math.sin(a)], [.85 + .26 * Math.cos(a), 3.18, .26 * Math.sin(a)], .015, .015, D, { seg: 4 }); } g.cyl(.24, .2, .07, D, { at: [.85, 2.65, 0], seg: 12 }); return g.build(); }),
  plank: () => Mdl.geo('plank', () => { const g = new Geo(); g.rbox(1.75, .09, .36, .025, v => Mdl.mix(0xb98556, 0x8a5c36, .5 + .5 * U.noise(v.x * 3, v.z * 14)), {}); return g.build(); }),
  baton: () => Mdl.geo('baton', () => { const g = new Geo(); g.rod([0, 0, 0], [0, .5, .1], .014, .008, 0xfdf6e6, { seg: 6 }); return g.build(); }),
});

class NorthWorld extends ClimbWorld {
  constructor(root) { super(root, 'north', -258); this.homes = [[21.5, -274, 5.6], [-22, 6, 5.4], [23, 12, 5.4]]; this.chim = []; }
  icy(x, d) { return this.h(x, -d) > 100 && (d > 392 && d < 401 || d > 285 && d < 350 && U.noise(x * .07 + 9, -d * .07) > .34); }
  crackAt(x, d, pad = 1.9) { const c = CLIMB.cracks[0]; return Math.abs(x) < 46 && Math.abs(d - CLIMB.crackD(c, x)) < pad ? c : null; }
  async build(prog = async () => { }) {
    const q = Gfx.quality, root = this.root, H = this.hm, r = U.rng(41), nn = {}, C0 = CLIMB.cracks[0];
    const mat = this.mat = Gfx.terrainMat({ scale: 1, snowLine: 38, snowBand: 13, rockCut: .60, fade: 130, detail: 1.12, strata: .5 });
    this.dPath = (x, d) => (d > -14 && d < 46 || d > 74 && d < 164 ? Math.abs(x - CLIMB.cx(d)) : 99);
    this.mesh = Gfx.terrainMesh(H, mat, { stride: q ? 1 : 2, mat: (x, z, y, ny) => {
      const d = -z, p = U.smooth(2.2, .9, this.dPath(x, d) + .5 * U.noise(x * .4, z * .4)), v = U.smooth(1.05, .7, Math.hypot(x / 42, (d + 12) / 28)) * U.smooth(-.1, .5, U.noise(x * .09, z * .09)) * .6, rv = U.smooth(9.5, 7.6, Math.abs(d - CLIMB.river(x))) * (d < 74 ? 1 : 0), th = U.smooth(166, 172, d) * U.smooth(212, 204, d) * U.smooth(.05, .4, U.noise(x * .11, z * .11) + .12), blk = U.smooth(212, 217, d) * U.smooth(260, 254, d) * U.smooth(48, 36, Math.abs(x)) * U.smooth(.8, .62, ny), w = U.smooth(70, 82, d) * U.smooth(172, 160, d) * U.smooth(48, 34, y) * U.smooth(.55, .75, ny) * U.smooth(-.15, .2, U.noise(x * .03, z * .03) + .12);
      const ice = Math.max(d > 316 && d < 336 && Math.abs(x) < 50 ? U.smooth(3.5, 2.3, Math.abs(d - CLIMB.crackD(C0, x))) : 0, U.smooth(397, 402, d) * U.smooth(434, 429, d) * U.smooth(32, 24, Math.abs(x)) * (.72 + .28 * U.noise(x * .3, d * .06)), d > 285 && d < 350 && Math.abs(x) < 44 ? U.smooth(.24, .46, U.noise(x * .07 + 9, z * .07)) * .75 : 0, Math.abs(d - 376) < 15 && ny < .6 ? .35 : 0);
      return [U.smooth(150, 247, y) * .3 + (d > 260 && d < 398 ? .35 : 0) - blk * .75 - th * 1.2, rv > .1 ? -rv : th > .3 ? -th * .8 : p > .15 ? -p : v > .2 ? -v : w * .7, ice];
    } }); root.add(this.mesh); await prog(.3);
    this.rmat = Gfx.terrainMat({ scale: .3, snowLine: 58, snowBand: 18, rockCut: .66, fade: 60000, detail: 1.15, strata: .9 });
    const G = this.range = Gfx.terrainMesh(this.rm, this.rmat, { stride: q ? 1 : 2, cast: false, mat: (x, z, y, ny) => { const f = U.smooth(70, 36, y + 18 * U.noise(x * .014, z * .014 + 4)) * U.smooth(2, 9, y) * U.smooth(-.12, .16, U.noise(x * .01, z * .01) + .1); return [U.smooth(34, 130, y) * .14, f, 0]; } }); G.receiveShadow = false; G.frustumCulled = false; root.add(G); await prog(.45);
    this.wood(r, nn); await prog(.6); this.rocks(r, nn); this.camp(r); await prog(.7); this.meadow(r, nn); this.river(); this.shelter(); this.ices(r); this.sea(66); await prog(.9);
    this.face = { F: null, k: 1, look: v3(), setMood() { }, frame() { } }; await prog(.95);
  }
  wood(r, nn) {
    const q = Gfx.quality, hi = [[], [], []], lo = [[], [], []], hs = [[], [], []], ls = [[], [], []], used = [], N = [760, 1150, 1500][q]; let c = 0, cx = CLIMB.cx;
    const keep = [[-23, 106, 9], [-18, 99, 8], [23, 143, 9], [17, 137, 8], [-27, 131, 7.5], [-15, 128, 5.5], [cx(96) + 4, 96, 3.5], [-4, 79, 5]], free = (x, d, m) => { for (const u of used) if (Math.abs(u[0] - x) < m && Math.abs(u[1] - d) < m && Math.hypot(u[0] - x, u[1] - d) < m) return false; return true; };
    for (let k = 0; k < N * 9 && c < N; k++) {
      const inF = k % 3 === 0, x = inF ? (r() - .5) * 86 : (r() - .5) * 292, d = inF ? 80 + r() * 80 : -58 + r() * 300, z = -d, y = this.h(x, z), pd = this.dPath(x, d); if (y > 66 || Math.hypot(x / 50, (d + 12) / 34) < 1 || Math.abs(d - CLIMB.river(x)) < 14) continue; this.n(x, z, nn, 1.2); if (nn.y < .68) continue;
      const lane = Math.abs(x - cx(d)) < 38; if (d < 84 && lane && r() < .88) continue; if (d > 158 && Math.abs(x) < 46) continue; if (pd < 3 || keep.some(q => Math.hypot(x - q[0], d - q[1]) < q[2])) continue; if (lane && !free(x, d, 3.2)) continue; if (!lane && U.noise(x * .03 + 3, z * .03) + .3 < r() * .4) continue;
      const h = (lane ? 8 + r() * 6 : 5.5 + r() * 6) * (1 - U.smooth(44, 70, y) * .35), sn = y > 25 + 6 * r(); if (lane) { used.push([x, d]); this.col(x, z, .42, h * .7, 'tree', { h }); } (lane && q ? (sn ? hs : hi) : sn ? ls : lo)[r() * 3 | 0].push([x, y - .3, z, h, r() * 7, (r() - .5) * .07, (r() - .5) * .07, h * (1 + r() * .22)]); c++;
    }
    for (let v = 0; v < 3; v++) { scatter(this.root, Mdl.spruce(v, 0), Mat.tree, hi[v]); scatter(this.root, Mdl.spruce(v, 1), Mat.tree, hs[v]); scatter(this.root, Mdl.spruce(v, 0, true), Mat.tree, lo[v]); scatter(this.root, Mdl.spruce(v, 1, true), Mat.tree, ls[v]); }
    const ms = []; for (let i = 0; i < 40; i++) { const d = 84 + r() * 60, x = cx(d) + (r() - .5) * 26; if (this.dPath(x, d) < 1.6) continue; ms.push([x, this.h(x, -d) - .02, -d, .9 + r() * 1.1, r() * 7, (r() - .5) * .3, (r() - .5) * .3]); } scatter(this.root, Mdl.mushroom(), Mat.obj, ms);
  }
  rocks(r, nn) {
    const L = [[], [], []], cx = CLIMB.cx; for (let k = 0; k < 1100; k++) { const x = (r() - .5) * 250, d = 10 + r() * 540, z = -d, y = this.h(x, z), lane = Math.abs(x - cx(d)) < (d > 432 ? 9 : 34); if (y < 4 || Math.abs(d - CLIMB.river(x)) < 11 || lane && r() < .84 || this.dPath(x, d) < 3 || Math.hypot(x - 17, d - 271) < 13 || lane && d > 166 && d < 264 || lane && d > 352 || lane && Math.abs(d - 326) < 12) continue; this.n(x, z, nn); if (nn.y < .5) continue; const s = lane ? .4 + r() * .7 : .7 + r() * r() * 3.4; L[k % 3].push([x, y - s * .22, z, s, r() * 7, (r() - .5) * .6, (r() - .5) * .6]); if (lane) this.col(x, z, s * .85, s * .8, 'rock'); }
    for (const [x, d, s] of [[-22, 57, 1.1], [-35, 61, 1.5], [38, 58, 1.4], [-48, 62, 1.8]]) L[0].push([x, 2.6, -d, s, x, 0, 0]); L.forEach((l, v) => scatter(this.root, Mdl.rock(v), this.mat, l));
  }
  camp(r) {
    for (const [x, d, ry, v] of [[-22, -6, .6, 1], [23, -12, -.7, 0], [-14, -34, 2.6, 2]]) { const m = this.put(mesh(Mdl.cottage(v, 0)), x, d, -.35, ry, .92); this.col(x, -d, 4.6, 8, 'house'); this.chim.push(m.localToWorld(v3(1.5, 8.8, -1.6))); }
    for (const [x, d, ry, c] of [[11, 5, -1.1, 0x1f8f8a], [15, 13, -1.9, 0xf0782c]]) { this.put(mesh(Mdl.tent(c)), x, d, -.05, ry); this.col(x, -d, 1.7, 1.6, 'tent'); }
    this.sign(3.8, 9.5, [_t('ВЕРШИНА'), _t('с этой стороны хуже')], { w: 2.6, h: 1.1, bg: '#f2b134', ry: -.25 }); this.sign(-4.2, 45, [_t('РЕЧКА'), _t('мост уплыл')], { w: 2.1, h: 1.05, bg: '#2d6fae', fg: '#ffffff', ry: .25 }); this.sign(CLIMB.cx(88) - 3.6, 87, [_t('ТЁМНЫЙ ЛЕС'), _t('медведей: 2')], { w: 2.4, h: 1.1, bg: '#d8402b', fg: '#fff7e6', ry: .25 });
    this.sign(-7.5, 168.5, [_t('ГЕЙЗЕРЫ'), _t('не садиться')], { w: 2.1, h: 1.05, bg: '#f2b134', ry: .3 }); this.sign(5, 209, [_t('СТЕНА'), _t('чёрная. высокая.')], { w: 2.3, h: 1.05, bg: '#5a5f6b', fg: '#ffffff', ry: -.2 }); for (const [x, d] of [[-9, 22], [12, 28], [-14, 36]]) { this.put(mesh(Mdl.bale()), x, d, 1.02, x); this.col(x, -d, 1.15, 2, 'hay'); }
  }
  meadow(r, nn) {
    const tf = [], F = [0xf2c14e, 0xffffff, 0xd0508a, 0x5a78d8], fl = F.map(() => []), n = [260, 640, 1100][Gfx.quality]; for (let i = 0; i < n; i++) { const d = -10 + r() * 125, x = CLIMB.cx(d) + (r() - .5) * 64; if (this.dPath(x, d) < 1.5 || Math.abs(d - CLIMB.river(x)) < 10 || Math.hypot(x / 26, (d + 14) / 18) < .6) continue; const y = this.h(x, -d); if (y > 26) continue; (i % 5 === 0 && d < 84 ? fl[r() * 4 | 0] : tf).push([x, y - .02, -d, 1.1 + r() * 1.2, r() * 7, 0, 0]); }
    scatter(this.root, Mdl.tuft(), Mat.grass, tf, { cast: false }); fl.forEach((l, i) => scatter(this.root, Mdl.flower(F[i]), Mat.grass, l, { cast: false }));
  }
  river() {
    const n = 90, V = [], I = []; for (let i = 0; i <= n; i++) { const x = -149 + i * 298 / n, c = -CLIMB.river(x); V.push(x, CLIMB.waterY, c - 10.5, x, CLIMB.waterY, c + 10.5); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...Gfx.u }, vertexShader: 'varying vec3 vW, vVP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 v = viewMatrix * w; vVP = v.xyz; gl_Position = projectionMatrix * v; }', fragmentShader: `#include <common>
varying vec3 vW, vVP; uniform sampler2D uNoise; uniform float uTime; ${GLSL.sky}
void main(){ vec2 p = vW.xz * vec2(.03, .075) - vec2(uTime * .055, 0.); float a = texture2D(uNoise, p).r, b = texture2D(uNoise, p * 2.6 - vec2(uTime * .03, .3)).r, h = a * .6 + b * .4, c0 = -(60. + 2.4 * sin(vW.x * .05)), e = abs(vW.z - c0);
 vec3 V = normalize(cameraPosition - vW), N = normalize(vec3((a - .5) * .7, 1., (b - .5) * .7)); float fr = pow(1. - max(dot(V, N), 0.), 4.); vec3 c = mix(vec3(.035, .24, .30), vec3(.10, .46, .50), smoothstep(.3, .75, h)); c = mix(c, uSkyMid * .9 + .1, .18 + fr * .6); c += uSunCol * pow(max(dot(reflect(-V, N), uSunDir), 0.), 90.) * .8;
 float foam = smoothstep(.6, .68, h + smoothstep(6.6, 8.6, e) * .22); c = mix(c, vec3(.93, .97, 1.), foam * .8); gl_FragColor = vec4(applyFog(c, vVP), .93);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1; this.root.add(o);
  }
  shelter() {
    const m = this.put(mesh(Mdl.cottage(2, 1)), 21.5, 274, -.3, -.5, .95); this.col(21.5, -274, 4.5, 8, 'house'); this.chim.push(m.localToWorld(v3(1.5, 8.8, -1.6))); this.sign(10.5, 262.6, [_t('ПРИЮТ'), _t('ХОЛОДНЫЕ УШИ')], { w: 3, h: 1.05, bg: '#d8402b', fg: '#fff7e6', ry: -.15 }); this.put(mesh(Mdl.bench()), 12, 268.2, 0, .6);
    this.sign(-4, 279, [_t('МЕТЕЛЬ'), _t('с 1974 года')], { w: 2.1, h: 1.05, bg: '#2d6fae', fg: '#ffffff', ry: .3 }); this.sign(4.6, 360, [_t('МОСТ'), _t('по одному. по полу')], { w: 2.4, h: 1.05, bg: '#fff7e6', ry: -.3 }); this.sign(-5, 397, [_t('ЛЕДОПАД')], { w: 2, h: .8, bg: '#2d6fae', fg: '#ffffff', ry: .25 });
    this.sign(CLIMB.cx(443) + 2.6, 442.6, [_t('ДЫРКА №1')], { ry: -.3, w: 1.6, h: .7, bg: '#d8402b', fg: '#fff7e6' }); this.sign(CLIMB.cx(457) - 2.6, 457, [_t('ДЫРКА №2')], { ry: .3, w: 1.6, h: .7, bg: '#d8402b', fg: '#fff7e6' }); this.sign(3.6, 503.4, [_t('ТЕПЕРЬ ТОЧНО'), _t('почти')], { w: 2, h: 1, bg: '#fff7e6', ry: -.35 }); this.put(Mdl.sign([_t('ВЕРШИНА 4444'), _t('вы с чёрного хода')], { w: 2.7, h: 1.1, bg: '#f2b134' }), 3.4, 518.4, -.15, -.5);
    // лестница через трещину — подальше, снежный мост — поближе
    const c = CLIMB.cracks[0], x = -17, d = CLIMB.crackD(c, x), lad = Mdl.geo('ladder', () => { const g = new Geo(); for (const S of [1, -1]) g.rbox(.09, .11, 7.4, .03, 0xc9d3da, { at: [S * .42, 0, 0], glo: .7 }); for (let i = 0; i < 15; i++) g.rod([-.42, .02, -3.5 + i * .5], [.42, .02, -3.5 + i * .5], .035, .035, i % 5 === 2 ? 0xd8432b : 0xdfe6ea, { seg: 8, glo: .7 }); return g.build(); }), y0 = this.h(x, -(d - 3.6)) + .1, y1 = this.h(x, -(d + 3.6)) + .1, o = mesh(lad); o.position.set(x, (y0 + y1) / 2, -d); o.rotation.x = Math.atan2(y1 - y0, 7.2); this.root.add(o); this.lad = [this.plat({ x, z: -d, a: 0, l: 7.3, w: 1.15, y0: y1, y1: y0, o, ladder: 1 })]; for (const S of [1, -1]) this.put(mesh(Mdl.marker(0xe0402c)), x + 1.2 * S, d - 4.2, -.1);
  }
  ices(r) { // глыбы у трещины, под ледопадом и на ступенях
    const ice = v => Mdl.geo('icer' + v, () => { const g = Mdl.rock(v).clone(), a = g.attributes.aM.clone(); for (let i = 0; i < a.count; i++) { a.setX(i, .3); a.setW(i, 1); } g.setAttribute('aM', a); g.userData.keep = true; return g; }), L = [[], [], []], c = CLIMB.cracks[0]; for (let k = 0; k < 40; k++) { const x = (r() - .5) * 84, d = CLIMB.crackD(c, x) + (r() < .5 ? -1 : 1) * (2.8 + r() * 1.4); if (Math.abs(x) < 26 && r() < .8 || Math.abs(x + 17) < 3 || Math.abs(x - 7) < 4) continue; const s = .5 + r() * 1.3; L[k % 3].push([x, this.h(x, -d) + s * .2, -d, s, r() * 7, (r() - .5) * .8, (r() - .5) * .8, s * (1 + r())]); this.col(x, -d, s * .8, s, 'ice'); }
    for (let k = 0; k < 26; k++) { const x = (r() - .5) * 50, d = 397 + r() * 4; if (Math.abs(x) < 9) continue; const s = .6 + r() * 1.5; L[k % 3].push([x, this.h(x, -d) + s * .3, -d, s, r() * 7, (r() - .5) * .8, (r() - .5) * .8, s * (1.2 + r())]); this.col(x, -d, s * .8, s, 'ice'); } L.forEach((l, v) => scatter(this.root, ice(v), this.mat, l));
  }
  sea(y) { super.sea(y); for (const c of this.puffs) { c.removeFromParent(); } this.puffs = HeroMountain.puffs(this.root, [[-108, 150, -350, 20], [116, 132, -330, 19], [-90, 200, -500, 17], [100, 220, -520, 18], [-150, 100, -190, 24], [150, 108, -160, 25], [-64, 240, -600, 24]]); }
  // облёт: от вершины вниз, к реке и лагерю
  introCam(m, tp, tl) { const t = m.stT, P = m.P, y = this.h(P.x, P.z), k = U.smooth(3.6, 7.6, t), a = T3.set(64 - t * 5, 168 - t * 15, -250 + t * 27), q = 1 - k; tl.set(0, 196 - t * 22, -430 + t * 40).lerp(T4.set(P.x, y + 1.35, P.z), U.smooth(3.8, 6.8, t)); tp.set(P.x + 1.8, y + 2.3, P.z + 5.6).multiplyScalar(k * k).addScaledVector(a, q * q).addScaledVector(T5.set(34, 44, -40), 2 * k * q); return 1; }
}

// ── Льдины на реке ──
class CFloes extends CEnt {
  constructor(m) {
    super(m, 0, 60); this.far = 90; this.hgt = 1; const W = m.W; this.L = []; const add = (row, x, v, a, b, i) => { const o = mesh(CM.floe(i % 3)); m.root.add(o); this.L.push({ row, o, v, a, b, x, p: W.plat({ x, z: 0, a: 0, l: 3.3, w: 5.8, y0: 3.55, y1: 3.55, vx: v }), s: 0, k: i * 1.7 }); };
    for (let i = 0; i < 7; i++) add(-5.6, -42 + i * 12.4, 2.1, -44, 43, i); for (let i = 0; i < 6; i++) add(0, -38 + i * 10.6, i % 2 ? 1.6 : -1.6, -41 + i * 10.6, -35.4 + i * 10.6, i + 7); for (let i = 0; i < 7; i++) add(5.6, -40 + i * 12.4, -2.5, -44, 43, i + 11);
  }
  live(dt) {
    const m = this.m, P = m.P; if (m.live && m.d > 40 && m.d < 56) m.tip('river'); for (const q of this.L) {
      const p = q.p; q.x += q.v * dt; if (q.row) { if (q.x > q.b) q.x = q.a; else if (q.x < q.a) q.x = q.b; } else if (q.x > q.b && q.v > 0 || q.x < q.a && q.v < 0) q.v *= -1; const on = m.onPl === p && m.state === 'walk'; q.s = U.damp(q.s, on ? 1 : 0, 5, dt); p.vx = q.v; p.x = q.x; p.z = -(CLIMB.river(q.x) + q.row); const e = q.row ? U.smooth(q.a, q.a + 5, q.x) * U.smooth(q.b, q.b - 5, q.x) : 1; p.off = e < .8; p.y0 = p.y1 = 3.55 - q.s * .16 + .05 * Math.sin(this.t * 1.7 + q.k); q.o.position.set(p.x, p.y0 - .16 - (1 - e) * 1.4, p.z); q.o.rotation.set(.03 * Math.sin(this.t * 1.3 + q.k) + (on ? U.clamp((P.z - p.z) * .05, -.09, .09) : 0), 0, .03 * Math.cos(this.t * 1.1 + q.k) - (on ? U.clamp((P.x - p.x) * .03, -.09, .09) : 0));
    }
    // мокро: щука выплёвывает на ближний берег
    if (m.live && m.state !== 'fly' && P.y < 2.5 && Math.abs(m.d - CLIMB.river(P.x)) < 9.4) { const back = m.d < CLIMB.river(P.x) + 6; Snd.sfx('splat'); Snd.sfx('geyser', { v: .5 }); for (let i = 0; i < 40; i++) FX.p.emit(P.x + U.rand(-.8, .8), 3.2, P.z + U.rand(-.8, .8), U.rand(-4, 4), U.rand(4, 11), U.rand(-4, 4), { life: 1, s0: .2, s1: .5, a: .8, g: 16, c: FX.c.blue }); if (m.state === 'rag') m.D.limp = 0; m.set('walk'); if (m.hp > 1) m.hurt(1, _t('Холодно!')); const x = U.clamp(P.x, -16, 14); m.launch(v3(x, 0, -(back ? CLIMB.river(x) - 13.5 : CLIMB.river(x) + 12)), 1.9, 6, { spin: 7, say: 'n_pike' }); UI.pop(_t('Щука выплюнула'), 'bad', P); }
  }
  dispose() { this.L.forEach(q => q.o.removeFromParent()); }
}
// ── Валера на островке: отдаёт наушники ──
class CIsle extends CNpc {
  constructor(m) { super(m, 27, CLIMB.river(27), 'blogger', 'blog', 0, { near: 1.4, att: [['st', Mdl.selfie(-1), B.haR]], pose: (P, t, tk) => (this.act && !tk ? Pose.wave(P, t) : Pose.selfie(P, t)) }); this.mark = 'ask'; this.far = 90; this.act = { label: _t('Поговорить'), r: 3.4, f: () => { const m = this.m; this.act = null; this.mark = null; m.talk(this, [['blog', 'n_isle'], ['clm', 'n_isle'], ['blog', 'n_isle2']], () => { m.have.hat = 1; m.D.attach('muf', CM.muffs(), B.hed); FX.sparkle(T4.copy(m.P).setY(m.P.y + 1.8), FX.c.pink, 16); if (!m.Q.hat) m.quest('hat', 1); m.quest('hat', 2); }); } }; }
  tick() { const m = this.m; if (this.act && m.live && this.dist < 46 && m.d > 30 && !(this.cT > this.t)) { this.cT = this.t + 14; Snd.say('blog', 'n_help', { prio: 2 }); if (!m.Q.hat) m.quest('hat', 1); } }
}
// ── Бабушка с письмом ──
class CGranN extends CGran {
  talk() { const m = this.m; this.act = null; this.mark = null; m.talk(this, [['gran', 'n_hi'], ['clm', 'n_gran'], ['gran', 'n_umb']], () => { m.have.umb = 1; m.have.post = 1; m.quest('mail', 2); if (this.um) { FX.sparkle(this.um.position, FX.c.red, 14); this.um.removeFromParent(); this.um = null; } m.D.attach('par', CM.mail(), B.che); Snd.sfx('umb'); m.later(2.4, () => m.quest('post', 1)); m.later(5, () => m.tip('umb')); }); }
}
// ── Медвежонок: идёт следом, как корова, и сердит чужого медведя ──
class CCub extends CEnt {
  constructor(m, x, d) { super(m, x, d); this.rig = Beast.bear(m.root); this.rig.scale = .46; this.hgt = 1; this.near = 1.7; this.far = 200; this.mode = 'idle'; this.ph = 0; this.tr = []; this.act = { label: _t('Позвать медвежонка'), r: 3.8, ok: () => this.mode === 'idle', f: () => this.call() }; }
  call() { const m = this.m; this.mode = 'go'; this.act = null; this.mark = null; m.mum.kind = 1; m.quest('cub', 1); m.talk(this, [['clm', 'n_cub'], ['cub', 'go']], () => { this.tr = []; m.bear.wake('cub', 2.5); }); }
  live(dt) {
    const m = this.m, R = this.rig, W = m.W, P = m.P, a = this.dist; let v = 0; if (this.mode === 'idle') { this.mark = m.Q.cub ? 'go' : 'ask'; if (m.live && a < 26 && !(this.cT > this.t)) { this.cT = this.t + 9; Snd.say('cub', 'cry', { prio: 2, at: T4.set(this.x, this.y, this.z) }); if (!m.Q.cub) m.quest('cub', 1); } }
    if (this.mode === 'go') { const T = this.tr, l = T[T.length - 1]; if (m.live && (!l || Math.hypot(P.x - l[0], P.z - l[1]) > .6) && m.d > 78 && m.d < 164) T.push([P.x, P.z]); v = U.clamp((T.length * .6 - 2.2) * 1.8, 0, 8); if (v > .1 && T.length) { const q = T[0], dx = q[0] - this.x, dz = q[1] - this.z, L = Math.hypot(dx, dz) || 1, s = Math.min(v * dt, L); this.yaw = U.dampAng(this.yaw, Math.atan2(dx, dz), 7, dt); this.x += dx / L * s; this.z += dz / L * s; if (L < .8) T.shift(); } if (Math.hypot(this.x - m.mum.x, this.z - m.mum.z) < 12) this.home(); }
    else if (this.mode === 'home') { const dx = m.mum.x + 1.9 - this.x, dz = m.mum.z + 1.9 - this.z, L = Math.hypot(dx, dz); if (L > .4) { v = 3; this.yaw = U.dampAng(this.yaw, Math.atan2(dx, dz), 5, dt); this.x += dx / L * v * dt; this.z += dz / L * v * dt; } }
    if (v > .3) { this.ph += dt * v * 2.6; Beast.bearRun(R, this.ph); } else { if (a < 14) this.turn(dt, 4); Beast.bearStand(R, this.t * 1.3, { up: this.mode === 'idle' ? .35 + .3 * Math.max(0, Math.sin(this.t * 2)) : .8, roar: Snd.mouth('cub') }); } this.y = W.h(this.x, this.z); W.n(this.x, this.z, Tn); orient(R.q, this.yaw, Tn, .7); R.pos.set(this.x, this.y, this.z); R.update();
  }
  home() { const m = this.m; this.mode = 'home'; m.bears.forEach(b => { b.kind = 1; }); m.mum.happy = 1; m.hpMax = 6; m.hp = 6; m.quest('cub', 2); Snd.sfx('roar', { p: 1.3, v: .6 }); FX.sparkle(T4.set(m.mum.x, m.mum.y + 1.6, m.mum.z), FX.c.pink, 24); m.later(.9, () => Snd.say('mum', 'home', { prio: 5 })); }
}
class CMum extends CBear {
  live(dt) { if (!this.happy) { super.live(dt); return; } const R = this.rig, W = this.m.W; this.mode = 'home'; this.turn(dt, 4); Beast.bearStand(R, this.t, { up: .55 + .2 * Math.sin(this.t * 2), roar: Snd.mouth('mum') }); this.y = W.h(this.x, this.z); W.n(this.x, this.z, Tn); orient(R.q, this.yaw, Tn, .5); R.pos.set(this.x, this.y, this.z); R.update(); if (Math.random() < .03) FX.p.emit(this.x, this.y + 2.4, this.z, 0, .8, 0, { life: 1.4, s0: .2, s1: .3, cell: 2, c: FX.c.pink }); }
}
// ── Гейзер: подбрасывает ──
class CGey extends CEnt {
  constructor(m, x, d, s = .8) { super(m, x, d); this.o = mesh(SkiGeyser.geo(), { s }); this.o.position.set(x, this.y - .1, this.z); m.W.n(x, -d, Tn); orient(this.o.quaternion, 0, Tn, .8); m.root.add(this.o); this.e = -U.rand(1, 5); this.s = s; }
  live(dt) {
    const m = this.m, x = this.x, y = this.y, z = this.z, P = m.P, a = this.dist, o = this.e; this.e += dt * (a < 1.7 * this.s + .4 && this.e < -1.1 ? 3 : 1); const e = this.e; if (Math.random() < .3) FX.p.emit(x + U.rand(-.6, .6), y + .2, z + U.rand(-.6, .6), U.rand(-.3, .3), U.rand(1, 2), U.rand(-.3, .3), { life: 1.6, s0: .25, s1: 1.2, a: .32 }); if (m.live && a < 9) m.tip('gey');
    if (e > -1 && e < 0 && Math.random() < .7) { FX.p.emit(x + U.rand(-.5, .5), y + .2, z + U.rand(-.5, .5), U.rand(-1, 1), U.rand(2, 4), U.rand(-1, 1), { life: .6, s0: .1, s1: .3, a: .8, g: 9 }); this.o.position.x = x + .03 * Math.sin(this.t * 70); } if (o < 0 && e >= 0) Snd.sfx('geyser', { v: U.clamp(1 - a / 45, .05, .8) });
    if (e > 0) { const k = U.smooth(0, .15, e) * U.smooth(1.4, .9, e); for (let i = 0; i < 4; i++) FX.p.emit(x + U.rand(-.4, .4), y + .3, z + U.rand(-.4, .4), U.rand(-1, 1), U.rand(8, 16) * k, U.rand(-1, 1), { life: 1, s0: .4, s1: 1.6, a: .72, g: 15 }); if (e < 1.05 && a < 1.55 * this.s + .5 && P.y - y < 3 && P.y - y > -1 && (m.state === 'walk' || m.state === 'air' || m.state === 'climb') && !(this.used > this.t)) { this.used = this.t + 1.4; m.axes(false); const w = m.wish(); m.jumpAir(15.4); m.V.x = w.x * 5; m.V.z = w.z * 5; Snd.sfx('boing'); Snd.say('clm', 'n_gey', { prio: 1 }); Gfx.shake(.25); m.lifts = (m.lifts || 0) + 1; } if (e > 1.4) this.e = -U.rand(3, 5.5); }
  }
}
// ── Аркадий бежит наперегонки ──
class CRacer extends CEnt {
  constructor(m) { super(m, -4, 166.5); this.rig = Beast.goat(m.root); this.rig.scale = 1.35; this.hgt = 1.35; this.near = 1.9; this.far = 130; this.mode = 'idle'; this.ph = 0; this.mt = 0; this.mark = 'ask'; this.hx = this.x; this.hz = this.z; this.act = { label: _t('Поговорить'), r: 3.4, ok: () => this.mode === 'idle', f: () => this.talk() }; this.fl = [-6, 6].map(x => m.W.put(mesh(Mdl.gate(0xd8402b)), x, 205.5, -.1)); }
  talk() { const m = this.m, f = !this.hi; this.hi = 1; m.talk(this, f ? [['goat', 'n_race'], ['clm', 'n_race'], ['goat', 'n_ready']] : [['goat', 'n_ready']], () => { this.mark = null; m.quest('race', 1); this.mode = 'race'; this.mt = -1.6; this.x = -3; this.z = -168; m.P.set(.2, 0, -168); m.P.y = m.W.ground(.2, -168); m.yaw = Math.PI; m.cam.yaw = 0; UI.banner(_t('На старт!'), _t('До флагов под стеной')); Snd.sfx('quest'); m.set('wait'); }); }
  live(dt) {
    const m = this.m, R = this.rig, W = m.W; let v = 0; this.mt += dt; if (this.mode === 'idle') { Beast.goatIdle(R, this.t); if (this.dist < 12) this.turn(dt, 4); if (!this.cry && m.live && this.dist < 14) { this.cry = 1; Snd.say('goat', 'n_call', { prio: 3 }); } }
    else if (this.mode === 'race') {
      if (this.mt > 0 && !this.go) { this.go = 1; if (m.state === 'wait') m.set('walk'); UI.banner(_t('Марш!')); Snd.sfx('whistle'); } if (this.mt > 0) { const d = this.d; v = d > 176 && d < 182 ? 1.5 : 4.5 + .7 * Math.sin(this.t * 1.3); if (this.mt > 4 && this.mt < 5.4) { v = 0; if (!this.eat) { this.eat = 1; UI.pop(_t('Аркадий нашёл травинку'), 'calm', T4.set(this.x, this.y + 1.6, this.z)); } } this.yaw = U.dampAng(this.yaw, Math.PI, 6, dt); this.z -= v * dt; } else { this.yaw = U.dampAng(this.yaw, Math.PI, 9, dt); Beast.goatRun(R, this.t * 12, .6); }
      if (m.live && m.d > 205 && m.P.y > 48) this.over(1); else if (this.d > 205.4) this.over(0);
    } else if (this.mode === 'home') { const dx = this.hx - this.x, dz = this.hz - this.z, L = Math.hypot(dx, dz); if (L < .7) this.mode = 'idle'; else { v = 6.5; this.yaw = U.dampAng(this.yaw, Math.atan2(dx, dz), 6, dt); this.x += dx / L * v * dt; this.z += dz / L * v * dt; } } else { Beast.goatIdle(R, this.t * 2); this.turn(dt, 4); }
    if (v > .1) { this.ph += dt * v * 1.6; Beast.goatRun(R, this.ph, this.mode === 'race' ? .3 : 0); if (Math.random() < .3) FX.p.emit(this.x, this.y + .15, this.z, 0, 1.2, 0, { life: .6, s0: .12, s1: .5, a: .5 }); } else if (this.mode === 'race' && this.mt > 0) Beast.goatIdle(R, this.t * 3); const h = W.h(this.x, this.z); this.y = U.damp(this.y, h, 14, dt); W.n(this.x, this.z, Tn); orient(R.q, this.yaw, Tn, .8); R.pos.set(this.x, this.y, this.z); if (Snd.talking('goat')) R.r.jaw.x = .1 + .5 * Snd.mouth('goat'); R.update();
  }
  over(w) { const m = this.m; this.go = this.eat = 0; if (w) { this.mode = 'lost'; this.act = null; m.have.boots = 1; m.D.attach('crL', CM.spikes(1), B.foL); m.D.attach('crR', CM.spikes(-1), B.foR); m.quest('race', 2); m.later(.8, () => Snd.say('goat', 'n_lost', { prio: 4 })); } else { this.mode = 'home'; this.mark = 'ask'; UI.banner(_t('Аркадий первый'), _t('Поговорите с ним ещё раз')); Snd.sfx('sad'); Snd.say('goat', 'n_won', { prio: 4 }); } }
}
// ── Молоток и Игорь ──
class CHam extends CEnt {
  constructor(m) { super(m, -24, 229); this.o = mesh(CM.hammer(), { s: 1.6 }); this.o.position.set(this.x, this.y + .1, this.z); m.root.add(this.o); this.act = { label: _t('Взять молоток'), r: 2.4, f: () => { this.act = null; m.have.ham = 1; Snd.sfx('coin'); FX.sparkle(T4.set(this.x, this.y + .6, this.z), FX.c.gold, 14); this.o.removeFromParent(); this.mark = null; m.quest('ham', 1); UI.pop(_t('Молоток у вас'), 'good', m.P); this.gone(); } }; }
  live() { this.mark = this.m.Q.ham || this.dist < 12 ? 'go' : null; this.o.rotation.set(.5, this.t * 1.2, .3); this.o.position.y = this.y + .25 + .08 * Math.sin(this.t * 2.4); if (Math.random() < .06) FX.sparkle(this.o.position, FX.c.gold, 1); }
}
class CIgor extends CNpc {
  constructor(m) { super(m, 9, 230.4, 'pro', 'pro', .3, { pose: (P, t, tk) => { Pose.sit(P, t); if (tk) P.hR.set(-.34, .7 + .1 * Math.sin(t * 7), .3); } }); this.mark = 'ask'; this.act = { label: _t('Поговорить'), r: 3.2, f: () => { if (m.have.ham) { this.act = null; this.mark = null; m.talk(this, [['clm', 'n_ham'], ['pro', 'n_ham3']], () => { m.have.ham = 0; m.have.rope = 1; m.quest('ham', 2); }); } else { this.mark = null; m.talk(this, this.hi ? [['pro', 'n_ham2']] : [['pro', 'n_ham'], ['pro', 'n_ham2']], () => m.quest('ham', 1)); this.hi = 1; } } }; }
  tick() { const m = this.m; if (m.have.ham && this.act) this.mark = 'ask'; if (!this.cry && m.live && this.dist < 14 && Math.abs(this.dy) < 5) { this.cry = 1; Snd.say('pro', 'n_call', { prio: 3 }); } }
}
class CRopeUp extends CEnt { // верёвка на ледопаде
  constructor(m) { super(m, 3, 414); this.far = 80; const W = m.W, P = []; for (let d = 399; d <= 433; d += 1) P.push([3 + .25 * Math.sin(d * .8), W.h(3, -d) + .16, -d]); const g = new Geo(); g.tube(P, () => .05, 0xd8402b, { segs: 90, seg: 6 }); for (let i = 3; i < P.length; i += 5) { g.tor(.12, .025, 0xc9d3da, { at: P[i], seg: 10, glo: .7 }); } this.o = mesh(g.build()); this.o.geometry.userData.keep = false; this.o.visible = false; m.root.add(this.o); }
  show() { } live(dt) { const m = this.m, on = !!m.have.rope; this.o.visible = on; if (!on) return; if (m.live && m.d > 396) m.tip('rope'); if (m.state === 'climb' && m.d > 399 && m.d < 434 && Math.abs(m.P.x - 3) < 1.9) { m.sta = Math.min(100, m.sta + 9 * dt); this.used = 1; } }
}
// ── Фёдор на северном приюте ──
class CKeepN extends CNpc {
  constructor(m) { super(m, 9.6, 266.4, 'keeper', 'keep', -1, { near: 1.8 }); this.mark = 'ask'; this.act = { label: _t('Поговорить'), r: 3.4, f: () => { const f = !this.hi; this.hi = 1; this.mark = null; m.talk(this, f ? [['keep', 'n_hi'], ['clm', 'n_fed'], ['keep', 'n_lamp']] : [['keep', m.Q.lamp && m.Q.lamp.s === 2 ? 'n_thx' : 'n_lamp']], () => { if (f) { m.have.mug = 1; UI.pop(_t('Термос с какао'), 'good', m.P); m.later(3, () => m.tip('mug')); } m.quest('lamp', 1, m.lamps.filter(e => e.on).length); }); } }; }
  tick() { const m = this.m; if (!this.cry && m.live && this.dist < 14) { this.cry = 1; Snd.say('keep', 'n_call', { prio: 2 }); } }
}
class CLamp extends CEnt {
  constructor(m, x, d) { super(m, x, d); this.far = 150; this.hgt = 3.2; this.o = mesh(CM.lamp()); this.o.position.set(x, this.y - .1, this.z); m.root.add(this.o); m.W.col(x, -d, .35, 3, 'lamp'); this.gl = mesh(Geo.cache('lampgl', () => new Geo().sph(.2, 0xffe7a0, { seg: 12 }).build()), { mat: CLamp.mat ||= new THREE.MeshBasicMaterial({ color: 0xffd98a }), cast: false }); this.gl.position.set(x + .85, this.y + 2.8, this.z); this.gl.visible = false; m.root.add(this.gl); this.act = { label: _t('Зажечь фонарь'), hold: 1.1, r: 2.7, tick: () => { if (Math.random() < .2) { Snd.sfx('tick', { p: 1.3 }); FX.sparkle(this.gl.position, FX.c.fire, 1); } }, f: () => { this.on = 1; this.act = null; this.gl.visible = true; Snd.sfx('fire'); FX.sparkle(this.gl.position, FX.c.gold, 26); const n = m.lamps.filter(e => e.on).length; m.quest('lamp', n > 3 ? 2 : 1, n); if (n < 4) UI.pop(_t('Фонарь {0} из 4', n), 'good', m.P); else m.later(1.4, () => Snd.say('gora', 'n_calm', { prio: 4 })); } }; }
  live() { this.mark = !this.on ? (this.m.Q.lamp ? 'go' : null) : null; if (this.on) { const g = this.gl.position; this.gl.scale.setScalar(1 + .06 * Math.sin(this.t * 9)); FX.p.emit(g.x, g.y, g.z, 0, 0, 0, { life: .12, s0: 2.6, s1: 2.6, cell: 0, a: .2, c: FX.c.gold }); } }
  dispose() { super.dispose(); this.gl.removeFromParent(); }
}
// ── Метель: холод копится, у огня уходит ──
class CStorm extends CEnt {
  constructor(m) { super(m, 0, 310); this.always = 1; }
  live(dt) {
    const m = this.m, P = m.P, d = m.d, calm = m.Q.lamp && m.Q.lamp.s === 2, in_ = d > 274 && d < 352 && P.y > 100; m.storm = U.damp(m.storm, in_ ? (calm ? .18 : .55 + .45 * U.smooth(274, 292, d) * U.smooth(352, 338, d)) : 0, .8, dt); Snd.loop('storm', m.storm * .7); if (in_ && !this.said && m.live) { this.said = 1; m.tip('cold'); }
    let warm = 1e9; for (const e of m.ents) if (e.on && (e instanceof CFire || e instanceof CLamp)) warm = Math.min(warm, e.dist); const w = warm < 6.5; if (!m.live) return; if (in_ && m.storm > .4 && !w) m.cold = Math.min(1, m.cold + dt / (m.have.hat ? 46 : 23)); else m.cold = Math.max(0, m.cold - dt * (w ? .34 : .12)); if (m.cold > .55 && !this.brr) { this.brr = 1; Snd.say('clm', 'n_cold', { prio: 2 }); } if (m.cold < .2) this.brr = 0;
    if (m.cold >= 1 && (m.state === 'walk' || m.state === 'climb')) { m.cold = .35; m.D.center.copy(P).setY(P.y + .84); m.axes(false); m.freeze(); }
  }
}
// ── Хор ──
class CSing extends CEnt {
  constructor(m, x, d, i) { super(m, x, d); this.i = i; this.rig = Beast.penguin(m.root, [0, 2, 3][i]); this.rig.scale = 1.4; this.hgt = 1.2; this.ph = 0; this.tr = []; this.far = 160; }
  note() { Snd.sfx('squeak', { p: [.7, .9, 1.15][this.i], v: .8, at: T4.set(this.x, this.y + 1, this.z) }); FX.p.emit(this.x, this.y + 1.5, this.z, U.rand(-.4, .4), 1.3, 0, { life: 1.5, s0: .22, s1: .34, cell: 2, a: 1, c: U.pick([FX.c.gold, FX.c.pink, FX.c.blue]) }); }
  live(dt) {
    const m = this.m, R = this.rig, W = m.W, P = m.P, a = this.dist, q = m.Q.choir; let v = 0; if (!this.on) { this.mark = q ? 'go' : null; if (a < 1.9 && Math.abs(this.dy) < 2 && m.live && m.state !== 'fly') { this.on = 1; this.mark = null; const n = m.sing.filter(e => e.on).length; m.quest('choir', 1, n); this.note(); UI.pop(_t('Певец {0} из 3', n), 'good', P); if (n < 3) Snd.say('peng', 'n_sing', { prio: 3 }); else Snd.say('peng', 'n_all', { prio: 3 }); } }
    else if (!this.set) { const T = this.tr, l = T[T.length - 1]; if ((m.state === 'walk' || m.state === 'air') && (!l || Math.hypot(P.x - l[0], P.z - l[1]) > .6) && m.d < 362) T.push([P.x, P.z]); const L = T.length * .6 - 1.8 - this.i * 1.3; v = U.clamp(L * 2, 0, 9); if (v > .1 && T.length) { const p = T[0], dx = p[0] - this.x, dz = p[1] - this.z, D = Math.hypot(dx, dz) || 1, s = Math.min(v * dt, D); this.yaw = U.dampAng(this.yaw, Math.atan2(dx, dz), 8, dt); this.x += dx / D * s; this.z += dz / D * s; if (D < .8) T.shift(); } }
    else { const dx = this.set[0] - this.x, dz = this.set[1] - this.z, D = Math.hypot(dx, dz); if (D > .2) { v = 4; this.yaw = Math.atan2(dx, dz); this.x += dx / D * Math.min(D, v * dt); this.z += dz / D * Math.min(D, v * dt); } else this.yaw = U.dampAng(this.yaw, .2, 5, dt); }
    if (v > .3) { this.ph += dt * v * 2.4; Beast.pengWalk(R, this.ph); } else if (this.set || !this.on && Math.sin(this.t * .8 + this.i) > .2) Beast.pengFlap(R, this.t, .8); else Beast.pengIdle(R, this.t); if (Math.random() < dt * (this.set ? 1.6 : .35) && a < 40 && !m.gust) this.note(); this.y = Math.max(W.ground(this.x, this.z), W.crackAt(this.x, this.d, 3) ? 122.6 : -9); R.q.setFromAxisAngle(UP, this.yaw); R.pos.set(this.x, this.y, this.z); R.update();
  }
}
class CCond extends CEnt {
  constructor(m) { super(m, 5.4, 357); this.rig = Beast.penguin(m.root, 1); this.rig.scale = 1.75; this.hgt = 1.3; this.near = 1.7; this.mark = 'ask'; this.act = { label: _t('Поговорить'), r: 3.4, f: () => this.talk() }; }
  get ok() { return this.m.sing.every(e => e.on && e.dist < 22); }
  talk() { const m = this.m, f = !this.hi; this.hi = 1; if (this.ok) { this.act = null; this.mark = null; m.sing.forEach((e, i) => { e.set = [this.x - 3.4 + i * 1.3, this.z - 1.7 - (i === 1 ? .5 : 0)]; }); m.talk(this, (f ? [['peng', 'n_choir']] : []).concat([['peng', 'n_song'], ['peng', 'n_bridge']]), () => { m.quest('choir', 2); m.rope.fix(); }); } else { this.mark = null; m.talk(this, [['peng', 'n_choir'], ['peng', 'n_choir2']], () => m.quest('choir', 1, m.sing.filter(e => e.on).length)); } }
  live(dt) { const m = this.m, R = this.rig; this.turn(dt, 4); if (this.act && this.ok) this.mark = 'ask'; if (!this.cry && m.live && this.dist < 15) { this.cry = 1; Snd.say('peng', this.ok ? 'n_all' : 'n_cond', { prio: 3 }); } Snd.talking('peng') || !this.act ? Beast.pengFlap(R, this.t, 1) : Beast.pengIdle(R, this.t); if (Snd.talking('peng')) R.r.beak.x = .5 * Snd.mouth('peng'); R.q.setFromAxisAngle(UP, this.yaw); R.pos.set(this.x, this.y, this.z); R.update(); }
}
// ── Канатный мост: качается, доски гнилые, двух пролётов нет ──
class CRope extends CEnt {
  constructor(m) {
    super(m, 0, 376); this.far = 110; const W = m.W, n = this.n = 13, a = this.a = -359.3, b = this.b = -393.2, l = (b - a) / n; this.ya = W.h(0, -358.6) + .05; this.yb = W.h(0, -394) + .05; this.sw = 0; this.sv = 0; this.S = [];
    for (let i = 0; i < n; i++) { const gap = i === 4 || i === 8, z0 = a + l * i, z1 = z0 + l, Lz = gap ? .001 : Math.abs(l) + .08; this.S.push({ gap, bad: i === 3 || i === 6 || i === 10, T: -1, dy: 0, z: (z0 + z1) / 2, p: W.plat({ x: 0, z: (z0 + z1) / 2, a: 0, l: Lz, w: 1.8, y0: 0, y1: 0, vx: 0, off: gap ? 1 : 0 }) }); }
    this.k = Math.abs(l); this.o = new THREE.InstancedMesh(CM.plank(), Mat.obj, n * 6); this.o.castShadow = this.o.receiveShadow = true; this.o.frustumCulled = false; m.root.add(this.o); const N = this.rn = 26; this.R = new THREE.InstancedMesh(Geo.cache('rope1', () => new Geo().rod([0, 0, 0], [0, 1, 0], .035, .035, 0xe2c48c, { seg: 6 }).build()), Mat.obj, N * 4 + N); this.R.castShadow = true; this.R.frustumCulled = false; m.root.add(this.R); this.M = new M4();
    this.post = [a + .5, b - .5].flatMap(z => [-1, 1].map(s => { const o = mesh(Geo.cache('rpost', () => { const g = new Geo(); g.rod([0, -.6, 0], [0, 1.7, 0], .14, .11, 0x6b4a33, { seg: 9 }); g.tor(.15, .035, 0xe2c48c, { at: [0, 1.15, 0], seg: 12 }); return g.build(); })); o.position.set(s * 1.05, W.h(s * 1.05, z), z); m.root.add(o); return o; })); this.live(.001);
  }
  u(z) { return U.clamp((z - this.a) / (this.b - this.a)); } Y(z) { const u = this.u(z); return U.lerp(this.ya, this.yb, u) - 2.1 * 4 * u * (1 - u) * .6; } X(z) { const u = this.u(z); return this.sw * Math.sin(u * Math.PI); }
  fix() { this.ok = 1; const m = this.m; this.S.forEach(q => { q.bad = 0; q.T = -1; if (q.gap) q.p.l = this.k + .08; q.p.off = 0; }); Snd.sfx('fanfare', { v: .6 }); FX.stars(T4.set(0, this.Y(-376) + 1, -372), 16, 7); this.pg = this.S.filter(q => q.gap).flatMap(q => [-.5, .5].map(s => { const r = Beast.penguin(m.root, s < 0 ? 0 : 2); r.scale = 1.3; return { r, z: q.z + s * 1.1 }; })); }
  show(s) { this.o.visible = this.R.visible = s; if (this.pg) this.pg.forEach(q => { q.r.vis = s; q.r.update(); }); }
  live(dt) {
    const m = this.m, P = m.P, w = m.wp * (m.wk || 0), on = m.onPl && this.S.some(q => q.p === m.onPl) && m.state === 'walk', amp = this.ok ? .15 : on ? 1 : .5, o0 = this.sw; this.sv += (-this.sw * 5 - this.sv * .9 + Math.sin(this.t * 1.4) * 1.9 * amp + m.wd.x * w * (this.ok ? 2 : 6)) * dt; this.sw += this.sv * dt; if (on) { m.tip('plank'); if (!this.cry) { this.cry = 1; Snd.say('clm', 'n_rope', { prio: 3 }); } } if (this.cry && !this.c2 && m.live && m.d > 393) { this.c2 = 1; Snd.say('clm', 'c_safe', { prio: 3 }); }
    let k = 0; const vx = dt ? (this.sw - o0) / dt : 0; this.S.forEach((q, i) => {
      const p = q.p; p.x = this.X(q.z); p.vx = vx * Math.sin(this.u(q.z) * Math.PI); const hl = p.l / 2; p.y0 = this.Y(q.z - hl); p.y1 = this.Y(q.z + hl); if (q.bad) { if (q.T < 0) { if (m.onPl === p && on) { q.T = 0; Snd.sfx('crack', { v: .6 }); } } else { const o = q.T; q.T += dt; if (o < .75 && q.T >= .75) { p.off = 1; Snd.sfx('branches', { v: .7 }); FX.chunks(T4.set(p.x, p.y0, q.z), 10, 4, .14, FX.c.brown); } if (q.T > 9) { q.T = -1; p.off = 0; Snd.sfx('pop', { v: .3 }); } } }
      for (let j = 0; j < 6; j++) { const z = q.z + (j - 2.5) * this.k / 6, f = q.bad && q.T > .75 ? q.T - .75 : 0, sh = q.bad && q.T >= 0 && !f ? .04 * Math.sin(this.t * 60 + j) : 0, hide = q.gap && !(j === 0 || j === 5) || q.T > 3; const e = this.X(z); TQ.setFromAxisAngle(T1.set(0, 0, 1), -vx * .06 + f * (j % 2 ? 1 : -1) * 2); this.M.compose(T2.set(e + sh, this.Y(z) - .05 - 9 * f * f, z), TQ, T3.setScalar(hide ? .001 : 1)); this.o.setMatrixAt(k, this.M); if (!this.cl) this.o.setColorAt(k, CRope.c.set(q.bad ? 0x6d5a4c : 0xffffff)); k++; }
    }); if (!this.cl || this.ok && this.cl < 2) { if (this.cl) { for (let i = 0; i < k; i++) this.o.setColorAt(i, CRope.c.set(0xffffff)); this.cl = 2; } else this.cl = 1; this.o.instanceColor.needsUpdate = true; } this.o.instanceMatrix.needsUpdate = true;
    const N = this.rn; k = 0; const seg = (x0, y0, z0, x1, y1, z1) => { T1.set(x1 - x0, y1 - y0, z1 - z0); const L = T1.length(); TQ.setFromUnitVectors(UP, T1.multiplyScalar(1 / L)); this.M.compose(T2.set(x0, y0, z0), TQ, T3.set(1, L, 1)); this.R.setMatrixAt(k++, this.M); }; const zz = i => U.lerp(this.a + .5, this.b - .5, i / N); for (let i = 0; i < N; i++) { const a = zz(i), b = zz(i + 1); for (const s of [-1, 1]) { const f = z => this.X(z) + s * (.95 + .1 * Math.abs(this.u(z) - .5)); seg(f(a), this.Y(a) - .06, a, f(b), this.Y(b) - .06, b); seg(f(a), this.Y(a) + 1.05, a, f(b), this.Y(b) + 1.05, b); } const s = i % 2 ? 1 : -1, x = this.X(a) + s; seg(x, this.Y(a) - .06, a, x, this.Y(a) + 1.05, a); } this.R.instanceMatrix.needsUpdate = true;
    if (this.pg) this.pg.forEach((q, i) => { const r = q.r; Beast.pengFlap(r, this.t + i, .5); r.pos.set(this.X(q.z), this.Y(q.z) - 1.72, q.z); r.q.setFromAxisAngle(UP, i % 2 ? 1.5 : -1.5); r.update(); });
    // сорвался — ущелье выплёвывает на ближний край
    if (m.live && m.state !== 'fly' && m.d > 361.5 && m.d < 390.8 && P.y < 112) { m.crack(); m.ck = { x: U.clamp(P.x, -8, 8), d: 368, y: 128, vz: 7 }; m.D.p.forEach(p => { p.y = Math.max(p.y, 119); }); }
  }
  dispose() { this.o.removeFromParent(); this.R.removeFromParent(); this.o.dispose(); this.R.dispose(); this.post.forEach(o => o.removeFromParent()); if (this.pg) this.pg.forEach(q => q.r.dispose()); }
}
CRope.c = new THREE.Color();
// ── Йети-адресат ──
class CYetiN extends CYeti {
  constructor(m) { super(m, CLIMB.cx(439) - 9, 438.6); this.zone = [434, 445]; this.to = [CLIMB.cx(473), 473.5]; }
  cryQ() { if (!this.m.Q.post) this.m.quest('post', 1); }
  talk() { const m = this.m; this.wd = 0; if (!m.have.post) { m.talk(this, [['yeti', 'n_nopost']], () => m.quest('post', 1)); return; } this.act = null; this.mark = null; m.talk(this, [['yeti', 'n_hi'], ['clm', 'n_yeti'], ['yeti', 'n_read'], ['yeti', 'n_ok']], () => { this.warm = 1; m.have.post = 0; m.D.drop('par'); m.quest('post', 2); FX.sparkle(this.rig.at('body', 0, 2.2, .4, T4), FX.c.pink, 20); m.set('wait'); this.mode = 'lift'; this.mt = 0; }); }
}

const NorthPlan = m => {
  const E = m.ents, cx = CLIMB.cx, W = m.W; FIRES.forEach(([x, d, n], i) => E.push(new CFire(m, x, d, n, i)));
  E.push(m.gran = new CGranN(m), new CFloes(m), m.val = new CIsle(m)); E.push(m.bear = new CBear(m, { x: -23, d: 106, a: .75, p0: 108, p1: 122, lo: 78, hi: 162, top: 41, sign: [-15.5, 103.5, .5] }), m.mum = new CMum(m, { x: 23, d: 143, a: -.8, p0: 134, p1: 152, lo: 78, hi: 162, top: 41, sign: [16.5, 139, -.5], txt: [_t('БЕРЛОГА'), _t('мама дома')] }), m.cub = new CCub(m, -27, 131));
  for (const [x, d, s] of [[-7, 174.6, .85], [1.5, 175.4, .95], [10, 174.8, .85], [-12, 190, .8], [4, 193, .8], [13, 199, .8], [-4, 201, .75]]) E.push(new CGey(m, x, d, s)); E.push(m.goat = new CRacer(m), m.ham = new CHam(m), m.igor = new CIgor(m), new CRopeUp(m), m.keep = new CKeepN(m));
  m.lamps = [[-7, 287], [9, 303], [-4, 319.5], [6, 341]].map(([x, d]) => new CLamp(m, x, d)); m.sing = [[-20, 295], [22, 313], [-18, 344]].map(([x, d], i) => new CSing(m, x, d, i)); E.push(...m.lamps, ...m.sing, m.cond = new CCond(m), new CStorm(m), m.rope = new CRope(m), new CBridge(m, CLIMB.cracks[0], 7), m.yeti = new CYetiN(m), new CGranTop(m, 488));
  E.push(new CMarm(m, 3.4, 47, 'n_river'), new CMarm(m, cx(96) + 4, 96, 'n_bear'), new CMarm(m, -3.4, 211, 'n_wall'), new CMarm(m, 3.4, 280, 'n_storm'), new CMarm(m, -4.4, 359, 'n_rope')); E.push(m.plan = new CPlan(m)); void W;
};
