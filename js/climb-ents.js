'use strict';
// Кто живёт на горе альпиниста: задания, звери, костры
// t — название, s — что делать прямо сейчас, at — куда идти, who — подпись метки, gift — награда, done — что вышло, x — не идёт в счёт
const ACT = () => (Input.touch ? _t('облачко') : 'E');
const CQ = {
  umb: { x: 1, t: _t('Зонтик'), s: () => _t('Подойди к бабушке Зине и нажми {0}', ACT()), at: m => m.gran, who: () => _t('Бабушка Зина'), gift: _t('зонтик-парашют'), done: _t('Держи прыжок в воздухе, и он раскроется') },
  sock: { t: _t('Носки для Фёдора'), s: () => _t('Отнеси посылку Фёдору. Его приют за стеной'), at: m => m.keep, who: () => _t('Фёдор'), gift: _t('термос с какао'), done: _t('Фёдор отдал термос с какао') },
  cow: { t: _t('Корова Зорька'), s: m => (m.zor.mode === 'idle' ? _t('Найди Зорьку в лесу и нажми {0}', ACT()) : _t('Веди её к костру на опушке. Не отставай')), at: m => (m.zor.mode === 'idle' ? m.zor : m.zor.mode === 'home' ? null : { x: 3.6, z: -129.5, y: m.W.h(3.6, -129.5) + .6 }), who: m => (m.zor.mode === 'idle' ? _t('Зорька') : _t('Опушка')), gift: _t('ещё одно сердце'), done: _t('Парное молоко: плюс одно сердце') },
  edel: { t: _t('Букет для козла'), s: (m, q) => ((q.n || 0) < 3 ? _t('Собери эдельвейсы: {0} из 3. Растут в лесу и на лугу', q.n || 0) : _t('Отнеси букет Аркадию под стену')), at: (m, q) => ((q.n || 0) < 3 ? m.ents.filter(e => e instanceof CEdel).sort((a, b) => a.dist - b.dist)[0] || m.bear : m.goat), who: (m, q) => ((q.n || 0) < 3 ? _t('Эдельвейс') : _t('Аркадий')), gift: _t('лифт на стену'), done: _t('Аркадий съел букет и прослезился') },
  ant: { t: _t('Антенна на скале'), s: () => _t('Залезь на острую скалу у приюта и держи {0}', ACT()), at: m => m.ant, who: () => _t('Антенна'), gift: _t('кошки: лезть легче'), done: _t('Кошки ваши: силы тратятся медленнее') },
  egg: { t: _t('Яйцо по имени Яша'), s: m => (m.carry ? _t('Неси яйцо маме. Не лезь и не падай') : _t('Найди яйцо на леднике. Оно внизу, за трещиной')), at: m => (m.carry ? m.mama : m.egg), who: m => (m.carry ? _t('Мама Яши') : _t('Яша')), gift: _t('мост через трещину'), done: _t('Пингвины построили мост. Из себя') },
  nose: { t: _t('Блогер в носу'), s: () => _t('Залезь к ноздре и тяни Валеру за ноги'), at: m => m.val, who: () => _t('Валера'), gift: _t('полёт на лоб горы'), done: _t('Валера улетел. Эфир продолжается') },
  yeti: { t: _t('Замёрзший йети'), s: () => _t('Подойди к йети на гребне и поговори. Снежки не страшные'), at: m => m.yeti, who: () => _t('Йети'), gift: _t('бросок через провал'), done: _t('Йети согрелся и ищет, кого обнять') },
};
const CTIP = { // подсказки: клавиатура | касания
  climb: [_t('Вперёд — лезть, Пробел — рывок. Кончилась синяя полоска — упадёте'), _t('Круг вверх — лезть, стрелка — рывок. Кончилась синяя полоска — упадёте')], rest: [_t('Уступ! Постойте, силы вернутся'), _t('Уступ! Постойте, силы вернутся')],
  umb: [_t('Держите Пробел в прыжке — раскроется зонтик'), _t('Держите стрелку в прыжке — раскроется зонтик')], bear: [_t('X — притвориться мёртвым. Или бегом к костру'), _t('Кнопка с лежачим — притвориться мёртвым. Или бегом к костру')], sniff: [_t('Лежите. Не дышите'), _t('Лежите. Не дышите')],
  ava: [_t('Встаньте за большой камень. Не успели — держите Shift'), _t('Встаньте за большой камень. Не успели — держите ладонь')], froz: [_t('Вытряхивайтесь: жмите A и D'), _t('Вытряхивайтесь: дёргайте круг влево-вправо')], nose: [_t('Жмите E — тяните за ноги'), _t('Жмите облачко — тяните за ноги')], mug: [_t('Q — выпить какао и вернуть все сердца'), _t('Кружка слева вверху — выпить какао')],
  bridge: [_t('Мост рыхлый: бегом!'), _t('Мост рыхлый: бегом!')],
  egg: [_t('С яйцом нельзя лезть и падать. E — положить'), _t('С яйцом нельзя лезть и падать. Облачко — положить')], hold: [_t('Держите Shift — вцепиться'), _t('Держите ладонь — вцепиться')],
};

// ── Мелкие вещи ──
const CM = {
  umb: () => Mdl.geo('umb', () => { const g = new Geo(), cs = [0xd8402b, 0xfff3df]; const q = new THREE.SphereGeometry(.85, 24, 6, 0, U.TAU, 0, 1.12); q.translate(0, -.42, 0); g.add(q, v => cs[Math.floor((Math.atan2(v.z, v.x) + 3.1416) / U.TAU * 8) % 2]); g.rod([0, .5, 0], [0, -1, 0], .018, .018, 0x5a3e28, { seg: 6 }); g.tor(.07, .018, 0x5a3e28, { at: [.07, -1, 0], seg: 12 }); return g.build(); }),
  suit: () => Mdl.geo('snsuit', () => { const g = new Geo(), c = v => Mdl.mix(0xcfe0f2, 0xffffff, v.y * .8 + .5); g.sph(.62, c, { at: [0, .5, 0], s: [1, .92, 1], seg: 18 }); g.sph(.46, c, { at: [0, 1.16, 0], s: [1, .82, 1], seg: 16 }); for (let i = 0; i < 3; i++) g.sph(.05, 0x15161c, { at: [0, 1.0 + i * .16, .45 - Math.abs(i - 1) * .03], seg: 7 }); for (const S of [1, -1]) { g.rod([.4 * S, 1.25, 0], [.95 * S, 1.6, .1], .032, .02, 0x5a3e28, { seg: 5 }); g.rod([.78 * S, 1.49, .07], [.86 * S, 1.72, .02], .02, .014, 0x5a3e28, { seg: 5 }); } return g.build(); }),
  parcel: () => Mdl.geo('parcel', () => { const g = new Geo(), C = [0xd8432b, 0x1f8f8a]; g.rbox(.34, .2, .2, .04, 0xc99a5e, { at: [0, 1.58, -.36], skin: 0 }); g.rbox(.35, .035, .21, .01, 0xd8432b, { at: [0, 1.58, -.36] }); g.rbox(.035, .21, .21, .01, 0xd8432b, { at: [0, 1.58, -.36] }); for (const S of [1, -1]) { const c = C[S > 0 ? 0 : 1]; g.rbox(.09, .27, .05, .022, v => (Math.floor(v.y * 26) % 2 ? c : 0xfdf6e6), { at: [.21 * S, 1.45, -.36], r: [0, 0, .12 * S] }); g.rbox(.09, .07, .15, .03, c, { at: [.225 * S, 1.32, -.31], r: [0, 0, .12 * S] }); } return g.build(); }),
  spikes: s => Mdl.geo('spikes' + s, () => { const g = new Geo(), x = .115 * s; for (const z of [-.08, .02, .12, .2]) for (const S of [1, -1]) g.cone(.014, .075, 0xdfe6ea, { at: [x + .038 * S, -.02, z], r: [Math.PI, 0, 0], seg: 6, glo: .8 }); for (const S of [1, -1]) g.cone(.014, .1, 0xdfe6ea, { at: [x + .03 * S, .03, .26], r: [Math.PI / 2, 0, 0], seg: 6, glo: .8 }); g.rbox(.12, .02, .32, .008, 0xf2b134, { at: [x, .02, .06], glo: .6 }); return g.build(); }),
  ant: () => Mdl.geo('ant', () => { const g = new Geo(), c = 0xc9d3da; g.rod([0, 0, 0], [0, 2.7, 0], .05, .035, 0x6b7a86, { seg: 10, glo: .5 }); g.rod([-.2, 2.5, 0], [1.75, 2.5, 0], .025, .022, c, { seg: 8, glo: .7 }); for (let i = 0; i < 6; i++) { const x = -.12 + i * .34, l = .72 - i * .07; g.rod([x, 2.5, -l], [x, 2.5, l], .018, .018, c, { seg: 6, glo: .7 }); } g.tor(.16, .02, 0xd8432b, { at: [.4, 2.62, 0], s: [1, .6, 1], seg: 18 }); g.sph(.05, 0xd8432b, { at: [0, 2.74, 0] }); g.rbox(.2, .28, .12, .03, 0xf2b134, { at: [.1, 1.2, 0], glo: .3 }); for (let i = 0; i < 3; i++) { const a = i * 2.1; g.rod([0, 1.9, 0], [Math.cos(a) * 1.1, .02, Math.sin(a) * 1.1], .009, .009, 0x3a4250, { seg: 4 }); } return g.build(); }),
  egg: () => Mdl.geo('egg', () => { const g = new Geo(); g.lathe([[.001, -.42], [.2, -.38], [.31, -.22], [.34, -.02], [.3, .2], [.2, .36], [.1, .44], [.001, .46]], v => (U.noise(v.x * 6 + 3, v.y * 6 + v.z * 5) > .28 ? 0x7fb0d8 : 0xfdf8ea), { seg: 26, glo: .35 }); for (const S of [1, -1]) g.sph(.028, 0x15161c, { at: [.1 * S, .06, .325], glo: .8 }); g.tube([[-.07, -.05, .335], [0, -.08, .342], [.07, -.05, .335]], () => .012, 0x15161c, { segs: 6, seg: 5 }); return g.build(); }),
  mound: () => Mdl.geo('mound', () => { const g = new Geo(); g.sph(.62, (v, n) => Mdl.mix(0x5a3f28, 0x8a6848, .5 + .5 * U.noise(v.x * 7, v.z * 7 + v.y * 5)), { s: [1, .34, .9], seg: 16 }); g.cyl(.2, .2, .1, 0x1c120c, { at: [0, .17, .05], seg: 14 }); return g.build(); }),
  pie: () => Mdl.geo('pie', () => { const g = new Geo(); g.sph(.2, (v, n) => Mdl.mix(0xb8692c, 0xe8a850, .5 + n.y * .5), { s: [1.25, .55, .8], seg: 16, glo: .3 }); for (let i = 0; i < 4; i++) g.rbox(.02, .02, .16, .008, 0xf6d690, { at: [-.12 + i * .08, .1, 0], r: [0, .5, 0] }); return g.build(); }),
  ball: () => Geo.cache('snb', () => new Geo().sph(.42, 0xf4f8fd, { seg: 14 }).build()),
};

// ── Основа: место, расстояние до игрока, далёких не считаем ──
class CEnt {
  constructor(m, x, d, y) { this.m = m; this.x = x; this.z = -d; this.y = y ?? m.W.ground(x, -d); this.t = U.rand(0, 5); this.yaw = 0; this.far = 120; this.sh = true; this.hgt = 1.5; }
  get d() { return -this.z; } get dist() { const P = this.m.P; return Math.hypot(P.x - this.x, P.z - this.z); } get dy() { return this.m.P.y - this.y; }
  turn(dt, k = 5, x = this.m.P.x, z = this.m.P.z) { this.yaw = U.dampAng(this.yaw, Math.atan2(x - this.x, z - this.z), k, dt); }
  step(dt) { this.t += dt; const s = this.always || this.dist < this.far; if (s !== this.sh) { this.sh = s; this.show(s); } if (s) this.live(dt); }
  show(s) { if (this.rig) { this.rig.vis = s; this.rig.update(); } if (this.doll) this.doll.visible = s; if (this.o) this.o.visible = s; }
  live() { } gone() { this.dead = true; }
  dispose() { if (this.o) this.o.removeFromParent(); if (this.rig) this.rig.dispose(); if (this.doll) this.doll.dispose(); }
}

// ── Костёр: место, куда возвращают спасатели ──
class CFire extends CEnt {
  constructor(m, x, d, n, i) { super(m, x, d); this.n = n; this.i = i; this.o = mesh(Mdl.campfire()); this.o.position.set(x, this.y - .04, this.z); m.root.add(this.o); m.W.col(x, -d, .5, .7, 'fire'); }
  live() {
    const m = this.m, a = this.dist; if (this.on) { FX.fire(T4.set(this.x, this.y + .05, this.z), 1.15); if (a < 16) m.fireV = Math.max(m.fireV || 0, 1 - a / 16); return; }
    if (m.live && m.state !== 'fly' && a < 5.5 && Math.abs(this.dy) < 3) { this.on = 1; if (m.fire && m.fire.i > this.i) return; m.fire = this; const h = m.hp < m.hpMax; if (h) m.hp++; Snd.sfx('fire'); FX.sparkle(T4.set(this.x, this.y + .6, this.z), FX.c.fire, 18); UI.pop(h ? _t('Привал: плюс сердце') : _t('Привал: место запомнили'), 'good', T4); m.sta = 100; }
  }
}

// ── Человек, который стоит на месте ──
class CNpc extends CEnt {
  constructor(m, x, d, kind, who, yaw = 0, o = {}) { super(m, x, d); this.who = who; this.o2 = o; this.yaw = this.y0 = yaw; const D = this.doll = new Doll(Mdl.person(kind), m.root); if (o.att) for (const [n, g, b] of o.att) D.attach(n, g, b); this.put(); D.snap(m.world); this.cl = m.W.col(x, -d, .42, 1.8, 'npc'); this.near = o.near || 1.7; }
  put() { const D = this.doll; D.pos.set(this.x, this.y, this.z); D.q.setFromAxisAngle(UP, this.yaw); D.groundFeet = 1; }
  live(dt) {
    const m = this.m, D = this.doll, tk = Snd.talking(this.who); if (this.dist < 8 && m.state !== 'done' && !this.fix) this.turn(dt, 4); else this.yaw = U.dampAng(this.yaw, this.y0, 2, dt); this.put(); if (this.o2.pose) this.o2.pose(D.pose, this.t, tk); else { Pose.stand(D.pose, this.t); if (tk) { D.pose.hR.set(-.34, 1.18 + .1 * Math.sin(this.t * 6), .3); D.pose.head.x = .07 * Math.sin(this.t * 9); } }
    D.face.mouth = tk ? Snd.mouth(this.who) : 0; D.tick(dt); D.step(dt, m.world); if (this.tick) this.tick(dt);
  }
  dispose() { super.dispose(); if (this.cl) this.cl.off = 1; }
}

// ── Бабушка Зина: зонтик и посылка ──
class CGran extends CNpc {
  constructor(m) {
    super(m, -2.6, 1.5, 'granny', 'gran', .5, { near: 1.6, pose: (P, t, tk) => { Pose.cane(P, 1.1 + .06 * Math.sin(t * 2)); if (this.um) { P.hL.set(.2, 1.36 + .02 * Math.sin(t * 2.3), .12); P.eL.set(1, -.5, -.2); } else if (tk) P.hL.set(.4, 1.2 + .12 * Math.sin(t * 7), .3); P.head.y = .1 * Math.sin(t); }, att: [['st', Mdl.pole(-1, 0x8a5a34), B.haR]] });
    this.um = mesh(CM.umb(), { s: 1.25 }); m.root.add(this.um); this.mark = 'ask'; this.act = { label: _t('Поговорить'), r: 3, f: () => this.talk() };
  }
  talk() { const m = this.m; this.act = null; this.mark = null; m.talk(this, [['gran', 'c_hi'], ['clm', 'c_gran'], ['gran', 'c_umb'], ['gran', 'c_umb2']], () => { m.have.umb = 1; m.have.sock = 1; m.quest('umb', 2); if (this.um) { FX.sparkle(this.um.position, FX.c.red, 14); this.um.removeFromParent(); this.um = null; } m.D.attach('par', CM.parcel(), B.che); Snd.sfx('umb'); m.later(2.4, () => m.quest('sock', 1)); m.later(5, () => m.tip('umb')); }); }
  tick() { const m = this.m, D = this.doll; if (this.um) { D.at(B.haL, .655, .85, .03, this.um.position); this.um.position.y += 1.12; this.um.rotation.set(.12, this.t * .1, -.14); } if (this.act && !this.cry && m.live && this.dist < 12) { this.cry = 1; Snd.say('gran', 'c_call', { prio: 2 }); } }
  show(s) { super.show(s); if (this.um) this.um.visible = s; } dispose() { super.dispose(); if (this.um) this.um.removeFromParent(); }
}
// Она же у вершины: пришла раньше и с пирожками
class CGranTop extends CNpc {
  constructor(m, d = 403) { super(m, 2.4, d, 'granny', 'gran', .2, { near: 1.6, pose: (P, t, tk) => { Pose.sit(P, t); if (tk) P.hR.set(-.34, .7 + .1 * Math.sin(t * 7), .3); } }); this.pie = mesh(CM.pie(), { s: 1.3 }); m.root.add(this.pie); this.act = { label: _t('Взять пирожок'), r: 3.2, f: () => this.eat() }; this.mark = 'ask'; }
  eat() { const m = this.m; this.act = null; this.mark = null; m.hp = m.hpMax; m.sta = 100; Snd.sfx('slurp'); UI.pop(_t('Пирожок с капустой. Все сердца на месте'), 'good', m.P); FX.sparkle(this.pie.position, FX.c.gold, 14); this.pie.removeFromParent(); this.pie = null; Snd.say('clm', 'c_pie', { prio: 2 }); }
  tick() { const m = this.m; if (this.pie) this.pie.position.set(this.x + Math.sin(this.yaw) * .75, this.y + .5 + .04 * Math.sin(this.t * 3), this.z + Math.cos(this.yaw) * .75); if (!this.cry && m.live && this.dist < 13) { this.cry = 1; Snd.say('gran', 'c_top', { prio: 4 }); } }
  show(s) { super.show(s); if (this.pie) this.pie.visible = s; } dispose() { super.dispose(); if (this.pie) this.pie.removeFromParent(); }
}

// ── Фёдор: какао за носки, кошки за антенну ──
class CKeep extends CNpc {
  constructor(m) { super(m, 8.4, 171.8, 'keeper', 'keep', -1.2, { near: 1.8 }); this.mark = 'ask'; this.act = { label: _t('Поговорить'), r: 3.2, f: () => this.talk() }; }
  talk() {
    const m = this.m, H = m.have, L = [], s = H.sock, a = !m.Q.ant; this.mark = null; if (s) L.push(['clm', 'c_fed'], ['keep', 'c_sock'], ['keep', 'c_mug']); else if (!this.hi) L.push(['keep', 'c_nosock']); this.hi = 1; if (a) L.push(['keep', 'c_ant'], ['clm', 'c_ant'], ['keep', 'c_ant2']); if (!L.length) L.push(['keep', 'c_bye']);
    m.talk(this, L, () => { if (s) { H.sock = 0; H.mug = 1; m.D.drop('par'); m.quest('sock', 2); this.warm = 1; m.later(3.2, () => m.tip('mug')); } if (a) m.later(s ? 3.4 : 0, () => m.quest('ant', 1)); });
  }
  tick() { const m = this.m; if (m.have.sock && !this.mark) this.mark = 'ask'; if (!this.cry && m.live && this.dist < 13) { this.cry = 1; Snd.say('keep', 'c_call', { prio: 2 }); } }
}
class CAnt extends CEnt {
  constructor(m) { super(m, -27, 185.4); this.o = mesh(CM.ant()); this.o.position.set(this.x, this.y - .1, this.z); this.o.rotation.set(.1, 2.2, .5); m.root.add(this.o); this.sp = [1, -1].map(s => { const q = mesh(CM.spikes(s), { s: 1.5 }); q.position.set(this.x + 1, this.y + .06, this.z + .7); m.root.add(q); return q; }); this.k = 0; this.act = { label: _t('Повернуть антенну'), hold: 2.2, r: 2.6, tick: k => { this.k = k; if (Math.random() < .12) { Snd.sfx('tick', { p: .7 + k }); FX.sparkle(T4.set(this.x, this.y + 2.6, this.z), FX.c.blue, 2); } }, f: () => this.fix() }; }
  live() { const m = this.m; this.mark = this.act && m.Q.ant ? 'go' : null; const k = this.done ? 1 : this.k, w = .06 * Math.sin(this.t * 9) * (this.done ? .1 : 1); this.o.rotation.set(U.lerp(.1, 0, k) + w, U.lerp(2.2, -.6, k), U.lerp(.5, 0, k)); if (!this.done) this.k = Math.max(0, this.k - .004); }
  fix() { const m = this.m; this.act = null; this.done = 1; m.have.boots = 1; this.sp.forEach(q => q.removeFromParent()); m.D.attach('crL', CM.spikes(1), B.foL); m.D.attach('crR', CM.spikes(-1), B.foR); m.quest('ant', 2); FX.stars(T4.set(this.x, this.y + 2.6, this.z), 14, 6, .3); Snd.sfx('ding'); m.later(1.2, () => Snd.say('keep', 'c_ant3', { prio: 4 })); }
  dispose() { super.dispose(); this.sp.forEach(q => q.removeFromParent()); }
}

// ── Сурок: высунулся, подсказал, спрятался ──
class CMarm extends CEnt {
  constructor(m, x, d, key, f) { super(m, x, d); this.key = key; this.f = f; this.up = 0; this.rig = Beast.marmot(m.root); this.rig.scale = 1.7; this.o = mesh(CM.mound()); this.o.position.set(x, this.y - .04, this.z); m.root.add(this.o); }
  live(dt) {
    const m = this.m, R = this.rig, a = this.dist, tk = this.said && Snd.talking('marm'); if (!this.said && a < 7.5 && m.live && m.state !== 'rag' && !m.ava && !(Snd.cur && Snd.cur.prio > 2)) { this.said = 1; this.sT = 4.5; Snd.sfx('pop'); FX.poof(T4.set(this.x, this.y + .3, this.z), 6, 2, .2, { c: this.y > 58 ? undefined : FX.c.brown }); Snd.say('marm', this.key, { prio: 3 }); if (this.f) m.later(3, this.f); } if (this.sT > 0) this.sT -= dt; const up = this.said && (this.sT > 0 || tk) && a > 1.1 || a < 14 && a > 9 && Math.sin(this.t) > .6; this.up = U.damp(this.up, up ? 1 : 0, 10, dt); this.turn(dt, 6);
    R.pos.set(this.x, this.y + .1 - (1 - this.up) * 1.15, this.z); R.q.setFromAxisAngle(UP, this.yaw); const s = Math.sin(this.t * 10); R.r.head.set((tk ? .16 * s : 0) - .1, .25 * Math.sin(this.t * 1.7), 0); R.r.al.set(tk ? -.8 + .5 * s : -.2, 0, 0); R.r.ar.set(tk ? -.8 - .5 * s : -.2, 0, 0); R.r.body.set(0, 0, .05 * Math.sin(this.t * 3)); R.update();
  }
}

// ── Коровы: можно прыгать как на батуте. Зорьку надо увести ──
class CCow extends CEnt {
  constructor(m, x, d, yaw, zor) { super(m, x, d); this.rig = Beast.cow(m.root); this.rig.scale = 1.12; this.yaw = yaw; this.y0 = yaw; this.sq = this.sv = this.moo = 0; this.mode = 'idle'; this.mt = 0; this.ph = 0; this.tr = []; this.zor = zor; this.hgt = 1.6; this.near = 2.3; if (zor) { this.far = 200; this.act = { label: _t('Позвать Зорьку'), r: 4, ok: () => this.mode === 'idle', f: () => this.call() }; } this.bT = 0; }
  call() { const m = this.m; this.mode = 'go'; this.act = null; this.moo = 1; m.quest('cow', 1); Snd.sfx('moo'); m.talk(this, [['clm', 'c_cow'], ['cow', 'c_go']], () => { this.tr = []; m.bear.wake('cow', 2.2); }); }
  live(dt) {
    const m = this.m, R = this.rig, W = m.W, P = m.P; this.mt += dt; this.moo = Math.max(0, this.moo - dt * .7); if (this.zor) this.mark = this.mode === 'idle' && m.Q.cow ? 'go' : null; let v = 0;
    if (this.mode === 'go') { const T = this.tr, l = T[T.length - 1]; if (m.live && (!l || Math.hypot(P.x - l[0], P.z - l[1]) > .6) && P.y < 34) T.push([P.x, P.z]); const L = T.length * .6; v = U.clamp((L - 2.8) * 1.8, 0, 8); if (v > .1 && T.length) { const q = T[0], dx = q[0] - this.x, dz = q[1] - this.z, a = Math.hypot(dx, dz) || 1; this.yaw = U.dampAng(this.yaw, Math.atan2(dx, dz), 6, dt); const s = Math.min(v * dt, a); this.x += dx / a * s; this.z += dz / a * s; if (a < .8) T.shift(); } if (this.d > 122 && Math.hypot(this.x - 3.6, this.z + 129.5) < 12 || this.d > 128) this.home(); }
    else if (this.mode === 'home') { const dx = 8.6 - this.x, dz = -127.6 - this.z, a = Math.hypot(dx, dz); if (a > .5) { v = 2.4; this.yaw = U.dampAng(this.yaw, Math.atan2(dx, dz), 4, dt); this.x += dx / a * v * dt; this.z += dz / a * v * dt; } }
    else if (this.mode === 'kick') { if (this.mt > .9) { this.mode = 'go'; this.mt = 0; } }
    if (v > .5) { this.ph += dt * v * 2.1; if ((this.bT -= dt) < 0) { this.bT = .62; Snd.sfx('bell', { v: .35, at: T4.set(this.x, this.y + 1, this.z) }); } Beast.cowWalk(R, this.ph); if (v > 4) R.p.body.y = .1 * Math.abs(Math.sin(this.ph)); } else { Beast.cowIdle(R, this.t, Math.max(this.moo, Snd.mouth('cow'))); for (const k of ['fl', 'fr', 'bl', 'br']) R.r[k].set(0, 0, 0); R.p.body.y = 0; if ((this.bT -= dt) < 0 && this.dist < 45) { this.bT = U.rand(2.4, 5); Snd.sfx('bell', { v: this.zor ? .55 : .25, at: T4.set(this.x, this.y + 1, this.z) }); } }
    if (this.mode === 'kick') { const k = Math.sin(U.clamp(this.mt / .5) * Math.PI); R.r.body.x = .5 * k; R.r.bl.x = 1.7 * k; R.r.br.x = 1.5 * k; } else R.r.body.x = 0;
    this.sv += (-this.sq * 260 - this.sv * 11) * dt; this.sq += this.sv * dt; const k = U.clamp(1 + this.sq, .4, 1.6); R.s.body.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); this.y = W.h(this.x, this.z); W.n(this.x, this.z, Tn); orient(R.q, this.yaw, Tn, .7); R.pos.set(this.x, this.y, this.z); R.update();
    const a = this.dist, h = P.y - this.y; if (m.state === 'air' && m.V.y < 0 && a < 1.5 && h > .7 && h < 2) { this.sv = -9; this.moo = 1; m.V.y = 12.5; m.air = 0; m.airY = P.y; Snd.sfx('boing'); Snd.sfx('moo'); UI.pop(_t('Коровий батут'), 'good', P); FX.stars(T1.set(this.x, this.y + 2, this.z), 8, 5); if (Math.random() < .5) Snd.say('cow', 'bounce', { prio: 1 }); } else if (a < 1.15 && h < 1.2 && m.state === 'walk') { const q = 1.15 / Math.max(a, .1); P.x = this.x + (P.x - this.x) * q; P.z = this.z + (P.z - this.z) * q; }
  }
  home() { const m = this.m; this.mode = 'home'; m.hpMax = 6; m.hp = 6; m.quest('cow', 2); Snd.sfx('moo'); this.moo = 1; m.later(.8, () => Snd.say('cow', 'c_home', { prio: 3 })); }
  kick(b) { this.mode = 'kick'; this.mt = 0; this.moo = 1; this.yaw = Math.atan2(this.x - b.x, this.z - b.z); Snd.sfx('moo'); Snd.sfx('boing'); UI.pop(_t('Зорька лягается!'), 'good', T4.set(this.x, this.y + 1, this.z)); }
}

// ── Медведь ──
class CBear extends CEnt {
  constructor(m, b = { x: -20, d: 98, a: .7, p0: 103, p1: 121, lo: 64, hi: 125.5, top: 36, sign: [-12.5, 96.5, .5] }) {
    super(m, b.x, b.d); this.b = b; (m.bears ||= []).push(this); this.far = 170; this.hgt = 1.9; const o = this.o = mesh(Mdl.den()), a = this.a0 = b.a; o.position.set(this.x, this.y - .3, this.z); o.rotation.y = a; m.root.add(o); this.ox = this.x; this.oz = this.z; m.W.col(this.x - Math.sin(a) * 2, this.z - Math.cos(a) * 2, 2.1, 2.6, 'den'); for (const S of [1, -1]) m.W.col(this.x + Math.cos(a) * 1.95 * S, this.z - Math.sin(a) * 1.95 * S, .7, 2, 'den'); this.hx = this.x + Math.sin(a) * .2; this.hz = this.z + Math.cos(a) * .2; this.x = this.hx; this.z = this.hz; this.yaw = a; this.rig = Beast.bear(m.root); this.mode = 'sleep'; this.mt = 0; this.ph = 0; this.n = 0; this.zz = 0; this.q = new Q4();
    m.W.sign(b.sign[0], b.sign[1], b.txt || [_t('БЕРЛОГА'), _t('не стучать')], { w: 1.9, h: .95, bg: '#f2b134', ry: b.sign[2] });
  }
  go(s) { this.mode = s; this.mt = 0; }
  wake(why, wait = 0) { if (this.mode !== 'sleep' || this.kind) return; if (wait) { this.m.later(wait, () => this.wake(why)); return; } this.n++; this.go('wake'); Snd.sfx('roar'); Snd.say('bear', 'c_wake', { prio: 4, now: 1 }); UI.banner(_t('Медведь проснулся!'), _t('Он хочет обсудить шум')); this.m.later(.5, () => this.m.tip('bear')); FX.poof(T4.set(this.x, this.y + 1, this.z), 18, 5, .7); }
  show(s) { this.rig.vis = s; this.rig.update(); this.o.visible = s; }
  live(dt) {
    const m = this.m, R = this.rig, W = m.W, P = m.P, a = this.dist; this.mt += dt; const t = this.mt; let v = 0;
    switch (this.mode) {
      case 'sleep': Beast.bearSleep(R, this.t); if ((this.zz -= dt) < 0) { this.zz = 1.2; if (a < 40) { FX.p.emit(this.x + Math.sin(this.yaw) * 1.8, this.y + 1.5, this.z + Math.cos(this.yaw) * 1.8, .3, .8, .3, { life: 1.6, s0: .1, s1: .34, cell: 3, a: .5 }); Snd.sfx('snore', { v: .9, at: T4.set(this.x, this.y, this.z) }); } }
        if (m.live && this.t > 3) { if (a < 3 || a < 6 && m.spd > 3.4 && m.state === 'walk') this.wake('near'); else if (!this.n && m.d > this.b.p0 && m.d < this.b.p1 && m.state === 'walk') this.wake('path'); } break;
      case 'wake': Beast.bearStand(R, this.t, { up: U.smooth(0, .3, t), roar: 1 }); this.turn(dt, 7); if (t > 1.15) this.go('chase'); break;
      case 'chase': {
        const cow = m.zor && m.zor.mode === 'go' && m.zor; if (cow && (Math.hypot(cow.x - this.x, cow.z - this.z) < 4.6 || a < 4.2 && Math.hypot(cow.x - P.x, cow.z - P.z) < 9)) { cow.kick(this); this.fly(cow); break; }
        if (m.state === 'lie' && m.stT > .35) { if (a < 2) { this.go('sniff'); m.sniffed = 1; m.tip('sniff'); break; } v = 4.2; } else if (!m.live || m.state === 'fly' || m.state === 'rag' || m.state === 'froz') v = a > 4 ? 4 : 0; else v = 7.35;
        if (m.d > this.b.hi || P.y > this.b.top || this.kind) { Snd.say('bear', 'c_fire', { prio: 3 }); this.go('leave'); break; } if (m.d < this.b.lo || t > 24) { Snd.say('bear', 'c_lost', { prio: 3 }); this.go('leave'); break; }
        if (a < 2.1 && m.inv <= 0 && (m.state === 'walk' || m.state === 'climb' || m.state === 'air' && this.dy < 1.6)) { this.go('slap'); break; } this.run(dt, v, P.x, P.z); break;
      }
      case 'slap': Beast.bearStand(R, this.t, { up: U.smooth(0, .24, t), slap: Math.sin(U.clamp(t / .6) * Math.PI), roar: 1 }); if (t < .3) this.turn(dt, 9); if (t > .3 && !this.hit) { this.hit = 1; if (a < 3.4 && m.state !== 'lie' && this.dy < 2.6) { Snd.sfx('slap'); if (m.knock(Math.sin(this.yaw) * 8.5, 6.6, Math.cos(this.yaw) * 8.5, 8, 'bear')) { m.hurt(1, _t('Оплеуха!')); FX.stars(T4.copy(P).setY(P.y + 1.2), 12, 6, .35); } } } if (t > 1.1) { this.hit = 0; Snd.say('bear', 'c_slap', { prio: 3 }); this.go('leave'); } break;
      case 'sniff': Beast.bearRun(R, 0); R.r.head.set(.62 + .1 * Math.sin(t * 7), .12 * Math.sin(t * 3), 0); R.r.jaw.x = Snd.mouth('bear') * .5; this.turn(dt, 4); if (!this.s1 && t > .5) { this.s1 = 1; Snd.sfx('sniff'); } if (this.s1 < 2 && t > 1.3) { this.s1 = 2; Snd.say('bear', 'c_sniff', { prio: 4, now: 1 }); } if (this.s1 < 3 && t > 4.4) { this.s1 = 3; m.addEdel(_t('Медведь скорбит. И дарит цветок')); } if (t > 5.6) { m.sniffed = 0; this.s1 = 0; this.go('leave'); } break;
      case 'leave': { const d = Math.hypot(this.hx - this.x, this.hz - this.z); m.sniffed = 0; if (d < 1) { this.x = this.hx; this.z = this.hz; this.yaw = U.dampAng(this.yaw, this.a0, 9, dt); if (t > .4 && Math.abs(U.angDelta(this.yaw, this.a0)) < .2) this.go('sleep'); Beast.bearRun(R, 0); } else this.run(dt, 4.4, this.hx, this.hz, d < 9); break; }
      case 'fly': { const k = t / 2.1, F = this.f; this.x = F[0] + F[2] * k; this.z = F[1] + F[3] * k; this.y = F[4] + 62 * k - 26 * k * k; Beast.bearStand(R, this.t * 3, { roar: 1 }); R.q.setFromAxisAngle(T1.set(.7, .3, .5).normalize(), t * 11); R.pos.set(this.x, this.y, this.z); R.scale = Math.max(.02, 1 - U.smooth(.55, 1, k)); if (Math.random() < .5) FX.p.emit(this.x, this.y + 1, this.z, 0, 0, 0, { life: .9, s0: .3, s1: 1, a: .5 }); if (k >= 1) { FX.p.emit(this.x, this.y, this.z, 0, 0, 0, { life: .7, s0: 2.6, s1: .1, cell: 2, a: 1, vr: 5, c: FX.c.gold }); Snd.sfx('ding', { p: 1.4 }); this.go('out'); R.vis = false; } R.update(); return; }
      case 'out': return;
    }
    const h = W.h(this.x, this.z); this.y = U.damp(this.y, h, 16, dt); if (this.y < h - .4) this.y = h - .4; W.n(this.x, this.z, Tn); orient(TQ, this.yaw, Tn, this.mode === 'sleep' ? .5 : .75); this.q.slerp(TQ, 1 - Math.exp(-dt * 11)); R.q.copy(this.q); R.pos.set(this.x, this.y - (this.mode === 'sleep' ? .05 : 0), this.z); R.update();
  }
  run(dt, v, x, z, thru) { const R = this.rig, W = this.m.W; this.turn(dt, 7, x, z); if (v > .1) { T5.set(this.x + Math.sin(this.yaw) * v * dt, this.y, this.z + Math.cos(this.yaw) * v * dt); if (!thru) W.push(T5, .75); this.x = T5.x; this.z = T5.z; this.ph += dt * v * 1.62; Beast.bearRun(R, this.ph); if (v > 5 && Math.random() < .3) FX.p.emit(this.x, this.y + .15, this.z, 0, 1.2, 0, { life: .6, s0: .15, s1: .6, a: .35, c: FX.c.brown }); } else Beast.bearStand(R, this.t, { up: .15, roar: .3 }); }
  fly(cow) { const m = this.m; this.f = [this.x, this.z, (this.x > cow.x ? 1 : -1) * 34, 46, this.y]; this.go('fly'); FX.stars(T4.set(this.x, this.y + 1, this.z), 16, 8, .4); Snd.sfx('whistle', { p: .8 }); Snd.say('bear', 'c_kick', { prio: 5, now: 1 }); Gfx.shake(.3); m.slowT = .5; m.later(3, () => Snd.say('clm', 'c_kick', { prio: 3 })); }
}

// ── Эдельвейс ──
class CEdel extends CEnt {
  constructor(m, x, d) { super(m, x, d); this.o = mesh(Mdl.edelweiss(), { s: 2 }); this.o.position.set(x, this.y - .03, this.z); m.root.add(this.o); this.far = 70; }
  live() { const m = this.m; this.o.rotation.z = .08 * Math.sin(this.t * 2); this.mark = m.Q.edel && m.Q.edel.s === 1 && this.dist < 55 ? 'pick' : null; if (Math.random() < .05) FX.sparkle(T4.set(this.x, this.y + 1, this.z), undefined, 1); if (m.live && this.dist < 1.25 && Math.abs(this.dy) < 1.4 && m.state !== 'fly') { m.addEdel(); this.gone(); } }
}

// ── Козёл Аркадий: без букета бодается, с букетом подаёт лифт ──
class CGoat extends CEnt {
  constructor(m) { super(m, -3.4, 132.4); this.rig = Beast.goat(m.root); this.rig.scale = 1.35; this.mode = 'idle'; this.mt = 0; this.hx = this.x; this.hz = this.z; this.ph = 0; this.sp = 0; this.cd = 0; this.hits = 0; this.hgt = 1.35; this.near = 1.9; this.mark = 'ask'; this.far = 90; this.act = { label: _t('Поговорить'), r: 3.4, ok: () => this.mode === 'idle', f: () => this.talk() }; }
  go(s) { this.mode = s; this.mt = 0; }
  talk() {
    const m = this.m, n = m.have.edel || 0; this.hi2 = 1; this.mark = null; if (n >= 3) return m.talk(this, (this.hi ? [] : [['goat', 'c_hi']]).concat([['clm', 'c_edel'], ['goat', 'c_take']]), () => { this.hi = 1; m.have.edel = 0; m.quest('edel', 2, 3); this.lift(); });
    const L = this.hi ? [['goat', 'c_wait']] : [['goat', 'c_hi'], ['clm', 'c_goat'], ['goat', 'c_hi2']]; this.hi = 1; m.talk(this, L, () => { m.quest('edel', 1, n); });
  }
  lift() { const m = this.m; this.act = null; m.set('wait'); m.yaw = Math.PI; this.go('back'); }
  live(dt) {
    const m = this.m, R = this.rig, W = m.W, P = m.P, a = this.dist; this.mt += dt; if (this.cd > 0) this.cd -= dt; const ok = m.state === 'walk' || m.state === 'climb'; if (this.act && !this.mark && (m.have.edel || 0) >= 3) this.mark = 'ask'; if (!this.hi2 && m.live && a < 11 && this.mode === 'idle' && !this.cry) { this.cry = 1; Snd.say('goat', 'c_call', { prio: 3 }); }
    if (this.mode === 'idle') {
      Beast.goatIdle(R, this.t); if (a < 12) this.turn(dt, 4); if (this.act && this.hits < 2 && ok && m.d > 133 && m.d < 143 && P.y > 30 && P.y < 38.5 && a < 17 && this.cd <= 0 && m.inv <= 0 && m.stT > .7) { this.go('charge'); this.sp = 0; Snd.sfx('goat'); Snd.say('goat', 'c_ram', { prio: 3 }); UI.pop(_t('Козёл разгоняется!'), 'bad', T4.set(this.x, this.y + 1, this.z)); }
    } else if (this.mode === 'charge') {
      if (this.mt < .55) { this.turn(dt, 10); Beast.goatRun(R, this.t * 9, .8); this.go2 = Math.atan2(P.x - this.x, P.z - this.z); } else { this.sp = U.damp(this.sp, 11, 5, dt); this.turn(dt, 1.7); this.move(dt); if (a < 1.55 && Math.abs(this.dy) < 1.5 && m.inv <= 0 && ok) { this.hits++; Snd.sfx('bonk'); m.knock(Math.sin(this.yaw) * 5 + U.rand(-2, 2), 9.5, 7.5, 10, 'goat'); m.inv = 1.2; this.go('home'); this.cd = 3.5; UI.pop(_t('Забодали'), 'bad', P); if (this.hits > 1) m.later(2.6, () => Snd.say('goat', 'c_ok', { prio: 3 })); } else if (this.mt > 2.6) { this.go('home'); this.cd = 2.5; } }
    } else if (this.mode === 'home') { const d = Math.hypot(this.hx - this.x, this.hz - this.z); if (d < .7) { this.go('idle'); } else { this.sp = 5; this.turn(dt, 6, this.hx, this.hz); this.move(dt, .1); } }
    else if (this.mode === 'back') { const tx = P.x + .4, tz = P.z + 7.5; if (Math.hypot(tx - this.x, tz - this.z) < .8 || this.mt > 4) { this.go('run'); this.sp = 0; Snd.sfx('goat'); } else { this.sp = 5.5; this.turn(dt, 8, tx, tz); this.move(dt, .1); } }
    else if (this.mode === 'run') { if (this.mt < .8) { this.turn(dt, 12); Beast.goatRun(R, this.t * 12, 1); if (Math.random() < .5) FX.p.emit(this.x, this.y + .1, this.z, 0, 1, 1, { life: .5, s0: .1, s1: .5, a: .5, c: FX.c.brown }); } else { this.sp = U.damp(this.sp, 13, 6, dt); this.turn(dt, 14); this.move(dt); if (a < 1.6 || this.mt > 4) { this.go('home'); Snd.sfx('bonk'); Snd.sfx('boing'); FX.stars(T4.copy(P).setY(P.y + .8), 16, 7, .35); Gfx.shake(.4); m.launch(v3(3.2, 0, -167.5), 3.1, 24, { say: 'c_lift' }); } } }
    this.y = W.h(this.x, this.z); W.n(this.x, this.z, Tn); orient(R.q, this.yaw, Tn, .85); R.pos.set(this.x, this.y, this.z); if (Snd.talking('goat')) R.r.jaw.x = .1 + .5 * Snd.mouth('goat'); R.update();
  }
  move(dt, ram = 1) { this.x += Math.sin(this.yaw) * this.sp * dt; this.z += Math.cos(this.yaw) * this.sp * dt; this.ph += dt * this.sp * 1.6; Beast.goatRun(this.rig, this.ph, ram); if (Math.random() < .4) FX.p.emit(this.x, this.y + .15, this.z, 0, 1.2, 0, { life: .6, s0: .12, s1: .5, a: .5, c: FX.c.brown }); }
}

// ── Яйцо Яша ──
class CEgg extends CEnt {
  constructor(m, x, d) { super(m, x, d); this.hx = x; this.hz = -d; this.o = mesh(CM.egg()); m.root.add(this.o); this.v = v3(); this.q = new Q4(); this.mode = 'idle'; this.rt = 0; this.act = { label: _t('Взять яйцо'), r: 2.1, ok: () => this.mode === 'idle' && !m.carry && m.state === 'walk', f: () => this.take() }; }
  take() { const m = this.m; m.carry = this; this.mode = 'hands'; this.t0 = m.t; Snd.sfx('pop'); Snd.say('peng', 'c_yasha', { prio: 3 }); if (!m.Q.egg) m.quest('egg', 1); m.later(2.4, () => m.tip('egg')); }
  drop(v) { this.mode = 'roll'; this.v.set(v.x * .6, 2.6, v.z * .6); this.rt = 0; Snd.sfx('squeak'); }
  back() { this.x = this.hx; this.z = this.hz; this.y = this.m.W.h(this.x, this.z); this.mode = 'idle'; this.v.set(0, 0, 0); FX.poof(T4.set(this.x, this.y + .4, this.z), 12, 4, .4); }
  live(dt) {
    const m = this.m, W = m.W, o = this.o, D = m.D; this.mark = this.mode === 'idle' && (m.Q.egg || this.dist < 30) && !(m.Q.egg && m.Q.egg.s > 1) ? 'go' : null; if (this.mode === 'hands') { D.at(B.haL, .655, .85, .03, T1); D.at(B.haR, -.655, .85, .03, T2); o.position.copy(T1).lerp(T2, .5).addScaledVector(T3.set(Math.sin(m.yaw), 0, Math.cos(m.yaw)), .16); o.position.y += .1; o.rotation.set(.05 * Math.sin(this.t * 9), m.yaw + .3 * Math.sin(this.t * 1.7), .12 * Math.sin(this.t * 7)); this.x = o.position.x; this.y = o.position.y; this.z = o.position.z; if (Input.was('act') && m.t - this.t0 > .3 && !m.near && m.state === 'walk') { Input.hit.delete('act'); m.dropEgg(T1.set(Math.sin(m.yaw), 0, Math.cos(m.yaw))); } return; }
    if (this.mode === 'roll') { this.rt += dt; const v = this.v; v.y -= 15 * dt; this.x += v.x * dt; this.y += v.y * dt; this.z += v.z * dt; const h = W.h(this.x, this.z); if (this.y < h) { this.y = h; W.n(this.x, this.z, Tn); const n = v.dot(Tn); if (n < 0) v.addScaledVector(Tn, -n * 1.3); v.multiplyScalar(Math.exp(-dt * 2.6)); } T1.set(v.z, 0, -v.x); const s = T1.length(); if (s > .01) { TQ.setFromAxisAngle(T1.multiplyScalar(1 / s), s * dt / .36); this.q.premultiply(TQ); } o.quaternion.copy(this.q); o.position.set(this.x, this.y + .36, this.z); const c = W.crackAt(this.x, this.d, 1.8); if (c || this.d < 206 || this.d > 283) { if (this.rt > .6) { Snd.sfx('geyser', { v: .5 }); UI.pop(_t('Яйцо выплюнуло обратно'), 'calm', o.position); this.back(); } } else if (this.rt > .8 && v.length() < .5 || this.rt > 5) { this.mode = 'idle'; this.q.identity(); } return; }
    this.y = W.h(this.x, this.z); const j = Math.max(0, Math.sin(this.t * 2.2) - .7) * 1.4; o.position.set(this.x, this.y + .42 + j * .3, this.z); o.rotation.set(0, .4 * Math.sin(this.t * .9), .12 * Math.sin(this.t * 8) * (j > 0 ? 1 : .2)); if (!this.cry && this.dist < 11 && m.live && m.Q.egg == null) { this.cry = 1; Snd.say('peng', 'c_yasha', { prio: 2 }); }
  }
}
// ── Мама Яши и бригада мостостроителей ──
class CMama extends CEnt {
  constructor(m) {
    super(m, -3.4, 258.8); this.rig = Beast.penguin(m.root, 1); this.rig.scale = 1.6; this.hgt = 1.15; this.near = 1.7; this.mark = 'ask'; this.L = Array.from({ length: 7 }, (_, i) => { const a = i * .9 + .4, r = Beast.penguin(m.root, [0, 2, 3, 0, 4, 2, 0][i]); r.scale = 1.35; const x = this.x + Math.cos(a) * (1.7 + i % 3 * .5) - 1.4, z = this.z + Math.sin(a) * (1.5 + i % 2 * .6); return { r, x, z, y: m.W.h(x, z), ph: i, st: 0 }; }); this.act = { label: _t('Что случилось?'), r: 3.4, ok: () => !m.carry && !m.ava, f: () => this.talk() };
    const x = -1, d = this.bd = CLIMB.crackD(CLIMB.cracks[2], x), W = m.W; this.pl = W.plat({ x, z: -d, a: 0, l: 8, w: 1.3, y0: W.h(x, -(d + 4)) + .15, y1: W.h(x, -(d - 4)) + .15, sag: u => -.35 * Math.cos(u / 8 * Math.PI) * 0 + .28, off: 1 });
  }
  talk() { const m = this.m; if (m.Q.egg && m.Q.egg.s > 1) return; const f = !this.hi; this.hi = 1; this.mark = null; m.talk(this, f ? [['peng', 'c_egg'], ['clm', 'c_egg'], ['peng', 'c_egg2']] : [['peng', 'c_egg2']], () => m.quest('egg', 1)); }
  give() { const m = this.m, e = m.carry; m.carry = null; this.act = null; this.mark = null; m.talk(this, [['peng', 'c_egg3'], ['peng', 'c_bridge']], () => { m.quest('egg', 2); this.bT = 0; this.build = 1; }); e.mode = 'home'; e.gone(); FX.poof(T4.set(e.x, e.y, e.z), 14, 4, .4); FX.stars(T4, 10, 5); Snd.sfx('crack'); this.kid = Beast.penguin(m.root, 3); this.kid.scale = .8; }
  show(s) { super.show(s); this.L.forEach(q => { q.r.vis = s; q.r.update(); }); if (this.kid) { this.kid.vis = s; this.kid.update(); } }
  live(dt) {
    const m = this.m, W = m.W, R = this.rig, tk = Snd.talking('peng'), a = this.dist; if (m.carry && m.state === 'walk' && a < 4.2 && Math.abs(this.dy) < 3) this.give(); if (!this.cry && m.live && a < 16) { this.cry = 1; if (!m.carry && !(m.Q.egg && m.Q.egg.s > 1)) Snd.say('peng', 'c_cry', { prio: 2 }); }
    this.turn(dt, 4); if (tk || !this.build && Math.sin(this.t * .7) > .3) Beast.pengFlap(R, this.t, tk ? .6 : 1); else Beast.pengIdle(R, this.t); if (tk) R.r.beak.x = .5 * Snd.mouth('peng'); R.q.setFromAxisAngle(UP, this.yaw); R.pos.set(this.x, this.y, this.z); R.update(); if (this.kid) { const K = this.kid; Beast.pengWalk(K, this.t * 9); const b = this.t * 1.5, x = this.x + Math.cos(b) * 1.1, z = this.z + Math.sin(b) * 1.1; K.pos.set(x, W.h(x, z), z); K.q.setFromAxisAngle(UP, -b); K.update(); }
    if (this.build && this.bT < 9) this.bT += dt; this.L.forEach((q, i) => {
      const r = q.r; if (!this.build) { q.ph += dt; const y = Math.atan2(m.P.x - q.x, m.P.z - q.z); q.w = U.dampAng(q.w ?? y, a < 12 ? y : Math.sin(q.ph * .3 + i) * 2, 3, dt); if (Math.sin(q.ph * .9 + i * 2) > .8) Beast.pengFlap(r, q.ph, .7); else Beast.pengIdle(r, q.ph); r.q.setFromAxisAngle(UP, q.w); r.pos.set(q.x, q.y, q.z); r.update(); return; }
      const t = this.bT - i * .34, k = U.clamp(t / .75), z = this.pl.z + (3.1 - i * 1.03), y = U.lerp(this.pl.y0, this.pl.y1, (z - this.pl.z) / this.pl.l + .5); if (t < 0) { Beast.pengFlap(r, this.t, 1); r.update(); return; } if (k < 1) { Beast.pengFlap(r, this.t, 1); r.pos.set(U.lerp(q.x, this.pl.x, k), U.lerp(q.y, y, k) + 5 * k * (1 - k) * 2, U.lerp(q.z, z, k)); r.q.setFromAxisAngle(UP, Math.PI); r.update(); return; } if (!q.on) { q.on = 1; Snd.sfx('squeak', { p: .9 + i * .07 }); Snd.sfx('land', { v: .4 }); if (i === 6) { this.pl.off = 0; UI.pop(_t('Мост готов'), 'good', T4.set(this.pl.x, y + 1, this.pl.z)); } }
      const on = Math.hypot(m.P.x - this.pl.x, m.P.z - z) < .7 && Math.abs(m.P.y - y) < 1.2; q.dn = U.damp(q.dn || 0, on ? 1 : 0, 10, dt); if (on && !q.sq) { q.sq = 1; Snd.sfx('squeak', { p: U.rand(.9, 1.4), v: .7 }); if (Math.random() < .3) Snd.say('peng', 'c_step', { prio: 0 }); } if (!on) q.sq = 0; Beast.pengSlide(r, this.t + i); r.r.wl.z = .3; r.r.wr.z = -.3; r.r.head.x = -.7; r.pos.set(this.pl.x, y - .02 - q.dn * .16 + .02 * Math.sin(this.t * 3 + i), z + .5); r.q.setFromAxisAngle(UP, Math.PI).multiply(TQ.setFromAxisAngle(T1.set(1, 0, 0), 1.5)); r.update();
    });
  }
  dispose() { super.dispose(); this.L.forEach(q => q.r.dispose()); if (this.kid) this.kid.dispose(); }
}
// ── Пингвины катаются по леднику ──
class CSlide extends CEnt {
  constructor(m, x, d, n) { super(m, x, d); this.always = 1; this.L = Array.from({ length: n }, (_, i) => { const r = Beast.penguin(m.root, U.pick([0, 0, 2, 3, 4])); r.scale = 1.35; return { r, x: x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.35, d: d + Math.ceil(i / 2) * 1.5, v: U.rand(10.5, 12), y: 0, s: 1, w: U.rand(-.5, .5) }; }); Snd.say('peng', 'c_slide', { prio: 1 }); Snd.sfx('squeak'); }
  live(dt) {
    const m = this.m, W = m.W, P = m.P; let n = 0; for (const q of this.L) { if (q.s <= 0) continue; n++; q.d -= q.v * dt; q.x += (q.w + Math.sin(this.t * 1.3 + q.d * .1) * .8) * dt; const z = -q.d; let h = W.h(q.x, z); if (W.crackAt(q.x, q.d, 3)) h = Math.max(h, (W.h(q.x, z + 5) + W.h(q.x, z - 5)) / 2 + .5); q.y = q.y ? U.damp(q.y, h, h > q.y ? 30 : 9, dt) : h; if (q.y < h) q.y = h; const dx = P.x - q.x, dz = P.z - z, a = Math.hypot(dx, dz); if (m.carry && a < 7 && dz > 0) q.x -= Math.sign(dx || 1) * 5 * dt; if (a < .95 && Math.abs(P.y - q.y) < 1 && m.inv <= 0 && (m.state === 'walk' || m.state === 'climb') && !m.carry) { if (m.knock(dx * 3 + U.rand(-2, 2), 7.5, 8.5, 9, 'peng')) { m.falls++; m.falls--; UI.pop(_t('Страйк!'), 'bad', P); Snd.sfx('pin'); Snd.say('peng', 'c_strike', { prio: 3 }); m.inv = 1; } }
      if (q.d < 203) { q.v = Math.max(3, q.v - dt * 9); q.s -= dt * 1.6; } const r = q.r; r.scale = 1.35 * Math.max(.01, Math.min(1, q.s)); Beast.pengSlide(r, this.t + q.w * 9); W.n(q.x, z, Tn, 2); orient(r.q, .1 * Math.sin(this.t * 3 + q.w * 9), Tn); r.q.multiply(TQ.setFromAxisAngle(T1.set(1, 0, 0), 1.42)); r.pos.set(q.x, q.y + .16, z); if (q.s <= 0) r.vis = false; r.update(); if (Math.random() < .3) FX.p.emit(q.x, q.y + .1, z - .5, 0, 1, -1, { life: .5, s0: .1, s1: .5, a: .5, g: 3 }); }
    if (!n) this.gone();
  }
  dispose() { this.L.forEach(q => q.r.dispose()); }
}

// ── Блогер Валера в ноздре ──
class CVal extends CEnt {
  constructor(m) {
    super(m, 0, 312); const F = this.F = m.W.face, n = F.at(2.75, -2.75, 3.5), e = F.at(2.75, -5.2, 6.2); this.n = n; this.o3 = e.sub(n).normalize(); this.x = n.x; this.y = n.y - 1; this.z = n.z; this.doll = new Doll(Mdl.person('blogger'), m.root); this.doll.attach('st', Mdl.selfie(-1), B.haR); this.L = 1.05; this.k = 0; this.far = 90; this.hgt = 1; this.mark = 'ask'; this.act = { label: _t('Тянуть за ноги'), r: 5.8, ok: () => this.mode === 'in', f: () => this.grab() }; this.mode = 'in'; this.mt = 0;
  }
  grab() { const m = this.m; this.act = null; this.mark = null; this.mode = 'pull'; m.axes(false); m.set('nose'); m.nz = this; m.hold = 0; m.gust = null; if (!m.Q.nose) m.quest('nose', 1); Snd.say('clm', 'c_nose', { prio: 4, now: 1 }); m.later(1.6, () => Snd.say('blog', 'c_pull', { prio: 4 })); m.tip('nose'); }
  // середина между ступнями: за неё держится игрок
  foot(o) { const D = this.doll; return D.at(B.foL, .1, .1, 0, o).add(D.at(B.foR, -.1, .1, 0, T5)).multiplyScalar(.5); }
  pull(d) { this.k = Math.min(1, this.k + d); this.tug = 1; Snd.sfx('squeak', { p: .8 + this.k * .6 }); if (this.k >= 1) this.pop(); }
  pop() { const m = this.m; if (this.mode !== 'pull') return; this.mode = 'out'; this.mt = 0; Snd.sfx('pop'); Snd.sfx('boing'); this.F.setMood('pre', 9); Snd.say('gora', 'c_ach', { prio: 6, now: 1 }); }
  live(dt) {
    const m = this.m, D = this.doll, t = this.t; this.mt += dt; if (this.mode === 'in' && m.live && this.dist < 22 && Math.abs(this.dy) < 16 && !(this.cT > t)) { this.cT = t + 11; Snd.say('blog', 'c_help', { prio: 2 }); if (!m.Q.nose) m.quest('nose', 1); } this.tug = Math.max(0, (this.tug || 0) - dt * 3.2);
    if (this.mode === 'in' || this.mode === 'pull') { const L = this.L + this.k * .5 + this.tug * .12, o = this.o3; TQ.setFromUnitVectors(UP, T1.copy(o).negate()); D.q.copy(TQ); D.pos.copy(this.n).addScaledVector(o, L); D.groundFeet = 0; const P = D.pose; Pose.base(P); const w = this.mode === 'pull' ? .3 : 1; P.fL.set(.16, .2 + .16 * w * Math.sin(t * 9), .22 * w * Math.sin(t * 7)); P.fR.set(-.16, .2 - .16 * w * Math.sin(t * 9), .22 * w * Math.cos(t * 8)); P.hR.set(-.2, 1.5, .1); P.hL.set(.2, 1.5, .1); D.loose = 20; D.tick(dt); D.step(dt, null); return; }
    if (this.mode === 'out') { D.pos.copy(this.n).addScaledVector(this.o3, 2.3 + .1 * Math.sin(t * 30)); Pose.panic(D.pose, t); D.step(dt, null); if (this.mt > 1.7 && !this.bm) { this.bm = 1; this.F.setMood('boom', .8); Snd.sfx('sneeze'); Gfx.shake(1); m.slowT = .4; for (let i = 0; i < 46; i++) FX.p.emit(this.n.x + U.rand(-1, 1), this.n.y, this.n.z + U.rand(0, 2), U.rand(-9, 9), U.rand(4, 24), U.rand(4, 18), { life: 1.6, s0: .5, s1: 3, a: .8, g: 5, drag: 1 }); m.quest('nose', 2); m.nz = null; m.launch(v3(1.4, 0, -346.5), 3.3, 26, { spin: 7 }); this.mode = 'fly'; this.mt = 0; this.a = D.center.clone(); this.b = v3(2.2, 0, -434.6); this.b.y = m.W.h(2.2, -434.6); D.limp = 0; Snd.say('blog', 'c_fly', { prio: 6 }); } return; }
    if (this.mode === 'fly') { const k = U.clamp(this.mt / 5.2); this.always = 1; T1.lerpVectors(this.a, this.b, k); T1.y += 4 * k * (1 - k) * 70; D.q.setFromAxisAngle(T2.set(.9, .2, .3).normalize(), this.mt * 8); D.pos.copy(T1).sub(T3.set(0, .84, 0).applyQuaternion(D.q)); Pose.panic(D.pose, t); D.loose = 14; D.step(dt, null); if (Math.random() < .5) FX.p.emit(T1.x, T1.y, T1.z, 0, 0, 0, { life: 1.2, s0: .3, s1: 1, a: .5 }); if (k >= 1) { this.mode = 'top'; this.always = 0; this.far = 80; this.x = this.b.x; this.y = this.b.y; this.z = this.b.z; this.yaw = .6; } return; }
    // уже на вершине, снимает
    D.pos.set(this.x, this.y, this.z); if (this.dist < 14) this.turn(dt, 4); D.q.setFromAxisAngle(UP, this.yaw); D.groundFeet = 1; m.state === 'done' ? Pose.cheer(D.pose, t) : Pose.selfie(D.pose, t); D.face.mouth = Math.max(.25, Snd.mouth('blog')); D.loose = 26; D.tick(dt); D.step(dt, m.world); if (!this.f1 && m.live && this.dist < 13) { this.f1 = 1; Snd.say('blog', 'c_first', { prio: 4 }); }
  }
}
// игрок упёрся ногами в губу и тянет
ClimbMode.prototype.st_nose = function (dt) {
  const V = this.nz, D = this.D, t = this.t; if (!V) { this.set('climb'); return; } if (V.mode === 'pull') { if (Input.was('act') || Input.was('jump')) V.pull(.13); else if (Input.down('act')) V.pull(dt * .3); if (this.stT > 7) V.pull(dt * .5); } const tg = V.tug || 0, out = V.mode === 'out', ft = V.foot(this.ftp || (this.ftp = v3())), sw = out ? .1 * Math.sin(t * 21) : .13 * Math.sin(t * 2.3) + tg * .3;
  this.yaw = Math.PI - .35; this.dq.slerp(TQ.setFromAxisAngle(UP, this.yaw).multiply(TQ2.setFromAxisAngle(T1.set(1, 0, 0), sw)), 1 - Math.exp(-dt * 12)); D.q.copy(this.dq); T1.set(0, 1.92 + tg * .1, .08).applyQuaternion(D.q); T2.copy(ft).sub(T1); const k = this.stT < .5 ? 1 - Math.exp(-dt * 9) : 1; D.pos.lerp(T2, k); this.P.copy(D.pos); D.groundFeet = 0;
  const Q = this.tp, up = U.clamp(tg * 1.3); Pose.base(Q); Q.hL.set(.13, 1.92, .08); Q.hR.set(-.13, 1.92, .08); Q.eL.set(1, .2, -.3); Q.eR.set(-1, .2, -.3); Q.fL.set(.13, .12 + .1 * Math.sin(t * 7) + up * .5, .12 * Math.cos(t * 6) + up * .42); Q.fR.set(-.13, .12 - .1 * Math.sin(t * 7) + up * .5, -.12 * Math.cos(t * 6) + up * .42); Q.tor.x = up * .25; Q.head.x = -.45; blendPose(D.pose, Q, 1 - Math.exp(-dt * 16), D.pose); D.face.mouth = out && V.mt > .2 ? 1.2 : Math.max(.2 + tg * .8, Snd.mouth('clm')); D.face.eyes = out ? 1.3 : 1; D.face.brow = 1; D.loose = 22; D.step(dt, null);
};
ClimbMode.prototype.noseCam = function (tp, tl) { const V = this.nz || this.val, k = Gfx.portrait ? 1.45 : 1; tp.copy(V.n).add(T3.set(5.4 * k, -1.5, 4.9 * k)); tl.copy(V.n).add(T3.set(.2, -1.2, 1.5 + V.k * .6)); };
ClimbMode.prototype.st_wait = function (dt) { this.spd = 0; this.V.set(0, 0, 0); this.place(dt); if (this.stT > 9) this.set('walk'); };

// ── Йети на гребне ──
class CYeti extends CEnt {
  constructor(m, x = CLIMB.cx(366) - 9.5, d = 366) { super(m, x, d); this.rig = Beast.yeti(m.root); this.rig.scale = 1.12; this.hgt = 2.9; this.near = 3; this.mark = 'ask'; this.wd = 0; this.th = 0; this.cd = 2; this.balls = []; this.mode = 'cold'; this.mt = 0; this.yaw = .8; this.act = { label: _t('Поговорить'), r: 5, ok: () => this.mode === 'cold', f: () => this.talk() }; this.zone = [346, 376]; this.to = [CLIMB.cx(389), 389.5]; }
  cryQ() { if (!this.m.Q.yeti) this.m.quest('yeti', 1); }
  talk() { const m = this.m; this.act = null; this.mark = null; this.wd = 0; m.talk(this, [['yeti', 'c_hi'], ['clm', 'c_yeti'], ['yeti', 'c_hi2'], ['clm', 'c_yeti2'], ['yeti', 'c_ok']], () => { this.warm = 1; m.scarfOff = 1; m.scarf.mesh.visible = false; m.quest('yeti', 2); FX.sparkle(this.rig.at('body', 0, 2.2, .4, T4), FX.c.pink, 20); m.set('wait'); this.mode = 'lift'; this.mt = 0; }); }
  live(dt) {
    const m = this.m, R = this.rig, P = m.P, a = this.dist; this.mt += dt; this.cd -= dt; if (a < 30) this.turn(dt, 4); const near = m.live && a < 17 && a > 4 && this.mode === 'cold' && m.d > this.zone[0] && m.d < this.zone[1]; if (near && !this.cry) { this.cry = 1; Snd.say('yeti', 'c_cold', { prio: 3 }); this.cryQ(); }
    if (near && this.cd < 0 && !this.wd && (m.state === 'walk' || m.state === 'climb')) this.wd = .001; if (this.wd && this.mode === 'cold') { this.wd += dt * 1.9; if (this.wd > 1) { this.wd = 0; this.th = 1; this.cd = 2.3; const p = R.at('ar2', -.8, 1.1, .5, v3()), T = U.clamp(a / 15, .4, 1.4), b = mesh(CM.ball()); m.root.add(b); this.balls.push({ b, p, v: v3((P.x + m.V.x * T * .6 - p.x) / T, (P.y + .8 - p.y) / T + 4.9 * T, (P.z + m.V.z * T * .6 - p.z) / T) }); Snd.sfx('throw'); } } this.th = Math.max(0, this.th - dt * 2.4);
    if (this.mode === 'lift') { // взял за шиворот, прицелился, метнул
      const t = this.mt, k = U.smooth(0, .5, t); this.wd = U.smooth(.4, 1.3, t); T1.copy(R.at('ar2', -.8, 1.0, .3, T2)); if (t > .15) { P.lerp(T1.setY(T1.y - .9), 1 - Math.exp(-dt * 12 * k)); m.liftP = 1; } if (t > 1.75) { this.mode = 'warm'; this.th = 1; this.wd = 0; m.liftP = 0; m.launch(v3(this.to[0], 0, -this.to[1]), 2.5, 12, { spin: 8, say: 'c_throw' }); Snd.sfx('throw'); Gfx.shake(.3); m.later(1.2, () => Snd.say('yeti', 'c_bye', { prio: 3 })); } }
    const tk = Snd.mouth('yeti'), cold = this.mode === 'cold' ? .03 * Math.sin(this.t * 42) : 0; Beast.yeti_(R, this.t, { wind: this.wd, throw: this.th, talk: tk, wave: this.mode === 'warm' && this.mt < 6 ? .5 + .5 * Math.sin(this.t * 2) : 0, sad: this.mode === 'cold' }); R.r.body.z += cold; this.y = m.W.h(this.x, this.z); R.q.setFromAxisAngle(UP, this.yaw); R.pos.set(this.x, this.y - .05, this.z); R.update(); R.scarf.visible = !!this.warm && R.vis;
    for (const q of this.balls.slice()) { q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); q.b.position.copy(q.p); q.b.rotation.x += dt * 9; const hit = m.live && m.inv <= 0 && m.state !== 'fly' && T1.copy(P).setY(P.y + .9).distanceTo(q.p) < 1.15; if (hit || q.p.y < m.W.h(q.p.x, q.p.z) + .2) { FX.poof(q.p, 14, 4, .5); FX.chunks(q.p, 7, 5, .12); Snd.sfx('splat', { v: hit ? 1 : .4 }); q.b.removeFromParent(); this.balls.splice(this.balls.indexOf(q), 1); if (hit) { m.sta = Math.max(4, m.sta - 18); Gfx.fx.flash = .55; if (m.hold < .5) { m.V.x += q.v.x * .3; m.V.z += q.v.z * .3; } UI.pop(_t('Снежок!'), 'bad', P); if (Math.random() < .6) Snd.say('yeti', 'hit', { prio: 1 }); } } }
  }
  dispose() { super.dispose(); this.balls.forEach(q => q.b.removeFromParent()); }
}

// ── Друзья на вершине: пришли все, кому помогли. Как — неизвестно ──
class CParty extends CEnt {
  constructor(m) {
    super(m, 0, CLIMB.top); this.always = 1; const L = this.L = [], Q = m.Q, ok = k => Q[k] && Q[k].s === 2, add = (f, x, z, o = {}) => L.push({ f, dx: x, dz: z, ...o }); // места как на общем фото: высокие сзади, пингвины спереди
    if (ok('sock') || ok('ant') || ok('lamp')) add('keep', -1.35, -.75); if (ok('cub')) add('bear', 2.2, -1.9, { s: .55 }); if (ok('race')) add('goat', .75, -2.35); if (ok('ham')) add('pro', -3.1, -.6); if (ok('hat')) add('blog', 3, -.4); if (ok('post')) add('yeti', -2.1, -2.15); if (ok('choir')) { add('peng', -1.75, .7, { k: 0 }); add('peng', 1.85, .85, { k: 2 }); add('peng', -.85, 1.15, { k: 3 }); } if (ok('cow')) add('cow', 2.35, -1.75); if (ok('edel')) add('goat', .75, -2.35); if (ok('yeti')) add('yeti', -2.1, -2.15); if (L.length || ok('egg') || ok('lamp')) add('gran', 1.3, -.35); if (ok('egg')) { add('peng', -1.75, .7, { k: 1 }); add('peng', 1.85, .85, { k: 0 }); add('peng', -.85, 1.15, { k: 3, s: .8 }); }
    const a = m.yaw + .55, s = Math.sin(a), c = Math.cos(a); L.forEach((q, i) => { q.t = 1.8 + i * .5; q.x = m.P.x * 0 + q.dx * c + q.dz * s; q.z = -CLIMB.top - q.dx * s + q.dz * c; q.y = m.W.h(q.x, q.z); q.w = a - q.dx * .07; }); this.t = 0;
  }
  live(dt) {
    const m = this.m, t = this.t; for (const q of this.L) { if (t < q.t) continue; if (!q.o) { FX.poof(T4.set(q.x, q.y + .8, q.z), 14, 4, .6); Snd.sfx('pop', { p: U.rand(.8, 1.3) }); const s = q.f; const pn = { keep: 'keeper', gran: 'granny', pro: 'pro', blog: 'blogger' }[s]; if (pn) { q.o = new Doll(Mdl.person(pn), m.root); q.D = 1; } else q.o = s === 'peng' ? Beast.penguin(m.root, q.k) : Beast[s](m.root); q.s0 = q.s ? 1.35 * q.s : { cow: 1, goat: 1.25, peng: 1.35, yeti: 1.05, bear: .5 }[s]; } const R = q.o, u = t + q.t * 3, j = Math.abs(Math.sin(u * 5));
      if (q.D) { R.pos.set(q.x, q.y, q.z); R.q.setFromAxisAngle(UP, q.w); R.groundFeet = 1; Pose.cheer(R.pose, u); R.face.mouth = .6; R.tick(dt); R.step(dt, m.world); continue; } if (q.f === 'cow') { Beast.cowIdle(R, u, .4 + .4 * Math.sin(u * 2)); R.p.body.y = j * .2; } else if (q.f === 'goat') { Beast.goatIdle(R, u * 2); R.p.body.y = j * .35; } else if (q.f === 'bear') { Beast.bearStand(R, u, { up: 1, roar: .4 }); } else if (q.f === 'peng') { Beast.pengFlap(R, u, 1); R.p.body.y = j * .3; } else Beast.yeti_(R, u, { wave: 1, talk: .4 }); R.scale = q.s0; R.q.setFromAxisAngle(UP, q.w + (q.f === 'cow' ? -.55 : 0)); R.pos.set(q.x, q.y, q.z); R.update(); }
  }
  dispose() { this.L.forEach(q => q.o && q.o.dispose()); }
}

// ── Добавки к режиму ──
Object.assign(ClimbMode.prototype, {
  knock(x, y, z, spin, why) { if (!this.live || this.inv > 0 || this.state === 'fly' || this.state === 'rag' || this.state === 'froz') return false; this.ragdoll(v3(x, y, z), spin, why); return true; },
  tip(k) { if (this.said['t_' + k]) return; this.said['t_' + k] = 1; UI.tip(CTIP[k][Input.touch ? 1 : 0]); },
  addEdel(txt) { const n = this.have.edel = (this.have.edel || 0) + 1, q = this.Q.edel; if (q && q.s === 2) return; Snd.sfx('coin'); FX.sparkle(T4.copy(this.P).setY(this.P.y + 1), FX.c.gold, 16); UI.pop(txt || (n > 3 ? _t('Ещё эдельвейс') : _t('Эдельвейс {0} из 3', n)), 'good', this.P); this.quest('edel', 1, Math.min(3, n)); },
});

// ── Расстановка ──
const ClimbPlan = m => {
  const E = m.ents, cx = CLIMB.cx; FIRES.forEach(([x, d, n], i) => E.push(new CFire(m, x, d, n, i))); E.push(m.gran = new CGran(m), m.keep = new CKeep(m), m.ant = new CAnt(m), m.goat = new CGoat(m), m.mama = new CMama(m), m.egg = new CEgg(m, -16, 231), m.val = new CVal(m), m.yeti = new CYeti(m), new CGranTop(m), m.bear = new CBear(m), m.zor = new CCow(m, -11.5, 90.5, 1.1, 1), new CCow(m, -13, 36, 1.9), new CCow(m, 12, 45, -.7), new CCow(m, 16.5, 39, 2.6));
  E.push(new CEdel(m, cx(50) + 13, 50.5), new CEdel(m, cx(80) + 10, 80), new CEdel(m, -13, 130.5)); E.push(new CMarm(m, cx(29) + 4.2, 29, 'c_cow', () => m.quest('cow', 1)), new CMarm(m, cx(66) + 4, 67, 'c_bear'), new CMarm(m, -2.6, 201.6, 'c_ava'), new CMarm(m, 3.4, 346.8, 'c_wind'));
  E.push(new CNpc(m, 6.4, -1.5, 'tourist', 'tour', -.8, { att: [['st', Mdl.selfie(-1), B.haR]], pose: (P, t, tk) => (tk ? Pose.wave(P, t) : Pose.selfie(P, t)) })); const T = E[E.length - 1]; T.tick = () => { if (!T.cry && m.live && T.dist < 9 && !Snd.busy && m.have.umb) { T.cry = 1; Snd.say('tour', 'c_vill', { prio: 1 }); } };
  const pro = new CNpc(m, -5.5, 147.2, 'pro', 'pro', .3, { pose: (P, t, tk) => { Pose.sit(P, t); if (tk) P.hR.set(-.34, .7 + .1 * Math.sin(t * 7), .3); } }); pro.tick = () => { if (!pro.cry && m.live && pro.dist < 8 && Math.abs(pro.dy) < 3) { pro.cry = 1; Snd.say('pro', 'c_ledge', { prio: 3 }); } }; E.push(pro);
  m.W.sign(3.4, 419, [_t('ПОЧТИ')], { w: 1.4, h: .7, bg: '#fff7e6', ry: -.35 }); m.W.sign(-7.5, 206.5, [_t('ПРОПАЛО ЯЙЦО'), _t('зовут Яша')], { w: 2.3, h: 1.05, bg: '#fff7e6', ry: .3 }); E.push(new CBridge(m, CLIMB.cracks[2], 12), m.plan = new CPlan(m));
};
