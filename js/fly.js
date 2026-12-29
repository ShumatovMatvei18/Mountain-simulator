'use strict';
// Режим «Парашютист»: прыгнуть с горы, накрутить трюков в свободном падении, никого не задеть и попасть в мишень
const FLY_MAPS = {
  para: {
    env: ['sky1', 'sky2'], stars: 0, music: 'para',
    plan: [[1900, 'rings'], [1780, 'goose'], [1660, 'peng'], [1560, 'plane'], [1440, 'rings'], [1340, 'crow'], [1300, 'eagle'], [1200, 'heli'], [1080, 'rings'], [980, 'santa'], [830, 'goose'], [720, 'liner'], [610, 'peng'], [520, 'rings'], [440, 'goose'], [350, 'lift'], [280, 'peng'], [200, 'crow']],
    chute: ['goose', 'peng', 'rings', 'crow', 'plane', 'lift', 'eagle'],
    tasks: [
      { id: 'trick', t: _t('Трюки в падении'), d: _t('Держи Shift и крути стрелками'), dt: _t('Держи кнопку с круглой стрелкой и крути кругом'), n: 5, v: m => m.st.trick },
      { id: 'ring', t: _t('Обручи'), d: _t('Пролети сквозь обруч'), n: 5, v: m => m.st.ring },
      { id: 'bird', t: _t('Птицы'), d: _t('Пролети рядом с птицей и не задень'), n: 2, v: m => m.st.bird },
      { id: 'mach', t: _t('Самолёты и вертолёт'), d: _t('Облети самолёт или вертолёт вплотную'), n: 2, v: m => m.st.plane + m.st.heli },
      { id: 'gift', t: _t('Подарки Санты'), d: _t('Лови коробки, которые падают из саней'), n: 2, v: m => m.st.gift },
      { id: 'dive', t: _t('Пике'), d: _t('Держи ↑ и разгонись до 220 км/ч'), n: 220, v: m => Math.round(m.st.top * 3.6) },
      { id: 'land', t: _t('Мишень'), d: _t('Приземлись в красный круг'), n: 1, v: m => m.st.land },
    ],
  },
  stars: {
    env: ['dusk', 'dusk'], stars: 1, snow: 1, music: 'para',
    plan: [[1910, 'rings'], [1820, 'star3'], [1700, 'owl'], [1610, 'santa'], [1470, 'star3'], [1380, 'heli'], [1270, 'rings'], [1190, 'goose'], [1130, 'star3'], [1010, 'liner'], [900, 'star5'], [800, 'peng'], [710, 'santa'], [580, 'rocket3'], [500, 'rings'], [430, 'star3'], [350, 'rocket3'], [290, 'owl'], [220, 'rocket3']],
    chute: ['star3', 'owl', 'rocket3', 'rings', 'peng', 'star3', 'lift'],
    tasks: [
      { id: 'star', t: _t('Падающие звёзды'), d: _t('Пропусти звезду рядом с собой'), n: 5, v: m => m.st.star },
      { id: 'trick', t: _t('Трюки в падении'), d: _t('Держи Shift и крути стрелками'), dt: _t('Держи кнопку с круглой стрелкой и крути кругом'), n: 10, v: m => m.st.trick },
      { id: 'gift', t: _t('Подарки Санты'), d: _t('Лови коробки, которые падают из саней'), n: 5, v: m => m.st.gift },
      { id: 'santa', t: _t('Привет, Санта'), d: _t('Пролети рядом с санями и не задень'), n: 1, v: m => m.st.santa },
      { id: 'combo', t: _t('Комбо ×5'), d: _t('Пять трюков подряд, без пауз'), n: 5, v: m => m.st.combo },
      { id: 'mach', t: _t('Лайнер и вертолёт'), d: _t('Облети их вплотную'), n: 2, v: m => m.st.plane + m.st.heli },
      { id: 'whole', t: _t('Ни царапины'), d: _t('Приземлись с тремя сердцами'), n: 1, v: m => (m.st.down && m.hp >= 3 ? 1 : 0) },
      { id: 'land', t: _t('Яблочко'), d: _t('Приземлись в жёлтую середину'), n: 2, v: m => m.st.land },
    ],
  },
};
Object.assign(Gfx.envs, { sky1: { ...Gfx.envs.morning, si: 4.6, hi: 2.75, fog: [.00024, .0010, 0], cloud: .4 }, sky2: { ...Gfx.envs.noon, si: 4.7, hi: 2.8, fog: [.00024, .0010, 0], cloud: .4 } });
Gfx.envs.dusk = { sun: [.52, .34, .60], sunC: 0xffc7a6, si: 2.5, top: 0x1d3270, mid: 0x5a6cba, hor: 0xd99fc0, hs: 0x8ea4ec, hg: 0xa99bd0, hi: 1.9, fog: [.00022, .0008, 0], cloud: .25 };

class FlyMode {
  constructor(map = 'para') {
    this.map = map; this.M = FLY_MAPS[map]; this.root = new THREE.Group(); Gfx.scene.add(this.root); this.t = this.time = 0; this.state = 'intro'; this.stT = 0; this.slowT = 0; this.ents = []; this.timers = []; this.said = {}; this.P = v3(); this.V = v3(); this.yaw = 0; this.hp = 5; this.inv = 0; this.open = 0; this.rx = this.ry = 0; this.vx = this.vy2 = 0; this.combo = 0; this.comboT = 0; this.style = 0; this.dive = this.brake = this.bank = 0; this.rag = 0; this.planI = 0; this.wob = 0; this.q = new Q4(); this.nextT = 6;
    this.st = { trick: 0, ring: 0, bird: 0, plane: 0, heli: 0, gift: 0, santa: 0, star: 0, near: 0, combo: 0, land: 0, top: 0, lift: 0, down: 0, hit: 0, free: 0 }; this.tasks = this.M.tasks.map(q => ({ q, n: 0, ok: 0, bad: 0 }));
  }
  get live() { return this.state === 'fly'; } get s() { return 0; }
  later(t, f) { this.timers.push([this.t + t, f]); }
  set(s) { this.state = s; this.stT = 0; }
  add(p, txt) { this.style += p; UI.pop(`+${p} ${txt}`, 'good', this.P); }
  agl() { return this.P.y - Math.max(-2.4, this.W.h(this.P.x, this.P.z)); }

  async build(prog) {
    const root = this.root; Gfx.fogK = 1; Gfx.fogH = 1; Gfx.env(this.M.env[0]); Gfx.u.uFog.value.z = 0; FX.init(root, [900, 1600, 2400][Gfx.quality]); const W = this.W = new FlyWorld(root, this.M); await W.build(p => prog(p * .92)); this.world = { h: (x, z) => W.h(x, z), n: (x, z, o) => W.n(x, z, o) };
    const D = this.D = MyFace.apply(new Doll(Mdl.person('para'), root), 'para'); D.grav = 0; this.scarf = new Ribbon(root, 0xd8402b, 10, .14, .08, 0xfdf6e6); this.can = mesh(FM.canopy()); this.can.visible = false; root.add(this.can); this.ck = 0; this.cq = new Q4(); this.P.copy(W.start).setY(W.start.y + .9); this.cam = { p: v3(), l: v3(), f: 55, yaw: 0 }; this.cut = 1; this.goal = v3(0, W.h(0, 0) + 2, 0); this.place(0); D.snap(null); this.frame(.016);
  }

  // ── Шаг ──
  step(dt) {
    this.t += dt; this.stT += dt; this.inv = Math.max(0, this.inv - dt); for (let i = this.timers.length - 1; i >= 0; i--) if (this.t >= this.timers[i][0]) { const f = this.timers.splice(i, 1)[0][1]; f(); }
    this['st_' + this.state](dt); for (const e of this.ents.slice()) { if (!e.dead) e.step(dt); if (e.dead) { e.dispose(); this.ents.splice(this.ents.indexOf(e), 1); } } this.upTasks(); FX.p.update(dt);
  }
  st_intro(dt) {
    const t = this.stT, W = this.W, D = this.D, P = this.P; if (t > .9 && !this.said.go) { this.said.go = 1; Snd.say('kom', 'p_start', { prio: 3 }); } if (!this.run && t > .5 && (Input.was('jump') || Input.was('act') || Input.was('u') || t > 7)) { this.run = this.t; Snd.sfx('whistle'); UI.hint(); }
    if (this.run) { const u = this.t - this.run, v = Math.min(8, u * 9); P.z += v * dt; this.ph = (this.ph || 0) + v * dt * 2.7; if (P.z > W.edge + 6.6) { this.set('fly'); this.V.set(0, 5.2, 10); this.planY = 0; Snd.sfx('hop'); Snd.sfx('gust'); this.slowT = .9; Snd.say('par', 'jump', { prio: 3 }); UI.banner(_t('Полетели!'), Input.touch ? _t('Круг — рулить. Кнопка справа — парашют') : _t('Стрелки — рулить. Пробел — парашют')); return; } }
    this.place(dt);
  }
  st_fly(dt) {
    const P = this.P, V = this.V, W = this.W, I = Input, trick = I.down('hold'); this.time += dt; if (this.rag > 0) return this.st_rag(dt); let x = I.x, y = I.y; const agl = this.agl(); if (!this.open) this.st.free += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    if (I.was('jump')) { if (!this.open) this.deploy(); else if (agl > 270) this.fold(); else UI.pop(_t('Поздно складывать'), 'calm', P); } if (!this.open && this.stT > 4 && agl < 135) this.deploy(1);
    // гора и края долины мягко разворачивают
    const d = Math.hypot(P.x, P.z), hh = Math.max(W.h(P.x + V.x * 2, P.z + V.z * 2), W.h(P.x + V.x, P.z + V.z)); if (this.stT > 3 && (d > 1450 || P.y - hh < 45 && d > 420)) { const a = U.angDelta(this.yaw, Math.atan2(-P.x, -P.z)); this.yaw += U.clamp(a * 2, -1.6, 1.6) * dt; x = 0; if (!(this.bT > this.t)) { this.bT = this.t + 8; UI.pop(_t('Поляна в другой стороне'), 'calm', P); } if (P.y - W.h(P.x, P.z) < 25) V.y = Math.max(V.y, -2); }
    this.open ? this.chute(dt, x, y, trick, agl) : this.fall(dt, x, y, trick, agl); P.addScaledVector(V, dt); this.st.top = Math.max(this.st.top, V.length()); if (this.wob > 0) this.wob = Math.max(0, this.wob - dt * .8);
    this.spawn(dt, agl); if (P.y - .95 <= Math.max(-2.4, W.h(P.x, P.z))) return this.land(); this.place(dt);
  }
  // ── Свободное падение ──
  fall(dt, x, y, trick, agl) {
    const V = this.V, u = Math.max(0, y) * (trick ? 0 : 1), b = Math.max(0, -y) * (trick ? 0 : 1); this.dive = U.damp(this.dive, u, 4, dt); this.brake = U.damp(this.brake, b, 4, dt); this.bank = U.damp(this.bank, trick ? 0 : x, 6, dt); if (!trick) this.yaw -= x * 1.55 * dt; this.spins(dt, x, y, trick);
    const kv = Live.k, vt = -(36 + 30 * this.dive - 9 * this.brake + (trick ? 3 : 0)) * kv, vf = (14 + 15 * this.dive - 9 * this.brake + Math.abs(this.bank) * 3) * kv; V.y = V.y > vt ? Math.max(vt, V.y - 11 * kv * dt) : U.damp(V.y, vt, 1.1, dt); const sx = Math.sin(this.yaw) * vf - Math.cos(this.yaw) * this.bank * 15, sz = Math.cos(this.yaw) * vf + Math.sin(this.yaw) * this.bank * 15; V.x = U.damp(V.x, sx, 2.1, dt); V.z = U.damp(V.z, sz, 2.1, dt); if (this.stT > 7 && agl < 330 && !this.said.low) { this.said.low = 1; UI.banner(_t('Пора!'), Input.touch ? _t('Кнопка с парашютом') : _t('Пробел — раскрыть парашют')); Snd.say(this.coach ? 'ins' : 'par', this.coach ? 'p_open' : 'low', { prio: 3 }); }
  }
  // трюк: держишь — крутит, отпустил — доводит до ровного
  spins(dt, x, y, on) {
    const go = (v, inp, r, m) => { if (on && Math.abs(inp) > .35) return U.damp(v, inp * m, 8, dt); const n = Math.round(r / U.TAU) * U.TAU; return U.damp(v, U.clamp((n - r) * 6, -m, m), 7, dt); }; this.vx = go(this.vx, y, this.rx, 7.6); this.vy2 = go(this.vy2, x, this.ry, 9); this.rx += this.vx * dt; this.ry += this.vy2 * dt; this.tk = U.damp(this.tk || 0, on && Math.abs(y) > .35 ? 1 : 0, 9, dt);
    for (const [k, nm] of [['rx', this.rx > 0 ? _t('Сальто вперёд') : _t('Сальто назад')], ['ry', _t('Бочка')]]) if (Math.abs(this[k]) >= U.TAU * .97) { this[k] -= Math.sign(this[k]) * U.TAU; this.combo++; this.comboT = 3.2; this.st.trick++; this.st.combo = Math.max(this.st.combo, this.combo); const c = Math.min(8, this.combo); this.add((k === 'rx' ? 100 : 80) * c, nm + (c > 1 ? ' ×' + c : '')); Snd.sfx('trick', { p: 1 + c * .05 }); if (this.combo === 1 || this.combo % 3 === 0) Snd.say(this.combo > 1 ? 'kom' : 'par', this.combo > 1 ? 'p_trick' : 'trick', { prio: 1 }); }
  }
  // ── Под куполом ──
  chute(dt, x, y, trick, agl) {
    const V = this.V, spiral = trick && Math.abs(x) > .35; this.dive = U.damp(this.dive, 0, 5, dt); this.brake = U.damp(this.brake, Math.max(0, -y), 4, dt); this.fast = U.damp(this.fast || 0, Math.max(0, y), 3, dt); this.bank = U.damp(this.bank, x * (spiral ? 1.9 : 1), 3.2, dt); this.yaw -= this.bank * (spiral ? 1.7 : 1.0) * dt; this.rx = U.damp(this.rx, 0, 5, dt); this.ry = U.damp(this.ry, 0, 5, dt);
    this.stall = this.brake > .8 ? (this.stall || 0) + dt : 0; const vs = -(5.6 + 4.6 * this.fast - 2.6 * this.brake + Math.abs(this.bank) * 1.5 + (spiral ? 6 : 0) + (this.stall > 3.2 ? 5 : 0)), vf = (12.5 + 5.5 * this.fast - 6 * this.brake) * Live.k; if (this.stall > 3.2) this.wob = .8; V.y = U.damp(V.y, vs, 1.7, dt); V.x = U.damp(V.x, Math.sin(this.yaw) * vf, 1.6, dt); V.z = U.damp(V.z, Math.cos(this.yaw) * vf, 1.6, dt);
    if (spiral) { this.spa = (this.spa || 0) + Math.abs(this.bank) * 1.7 * dt; if (this.spa > U.TAU) { this.spa -= U.TAU; this.combo++; this.comboT = 5; this.st.trick++; this.st.combo = Math.max(this.st.combo, this.combo); this.add(70 * Math.min(8, this.combo), _t('Спираль') + (this.combo > 1 ? ' ×' + this.combo : '')); Snd.sfx('trick'); } } else this.spa = 0; if (agl < 60 && !this.said.fl) { this.said.fl = 1; if (this.coach) Snd.say('ins', 'p_flare', { prio: 3 }); }
  }
  deploy(auto) {
    const w = a => Math.abs(a - Math.round(a / U.TAU) * U.TAU), tw = !auto && w(this.rx) > 1.3; this.open = 1; this.ck = 0; this.canT = 0; this.fast = 0; this.combo = 0; this.st.free0 = this.st.free; Snd.sfx('umb'); Snd.sfx('gust', { p: .8 }); Gfx.shake(.5); this.D.limp = .7; this.rec = 1; this.V.y = Math.max(this.V.y, -30); this.rx = this.ry = 0; if (tw) { this.wob = 2.2; UI.pop(_t('Запутался в стропах'), 'bad', this.P); Snd.say('par', 'tangle', { prio: 2 }); this.V.y -= 6; } else if (auto) { UI.banner(_t('Запаска!'), _t('Парашют устал ждать и открылся сам')); Snd.say('kom', 'p_auto', { prio: 3 }); } else Snd.say('par', 'open', { prio: 2 });
  }
  fold() { this.open = 0; this.brake = 0; Snd.sfx('umb', { p: 1.4 }); Snd.say('par', 'fold', { prio: 1 }); FX.poof(T1.copy(this.P).setY(this.P.y + 5), 16, 7, .7); }

  // ── Столкновение: тряпкой кувыркается, потом собирается ──
  bump(e, key) {
    if (this.inv > 0 || this.over) return; const D = this.D; this.hp--; this.st.hit++; this.rag = this.open ? .9 : 1.25; this.inv = this.rag + 1.6; this.combo = 0; this.ringRow = 0; D.limp = 1; T1.subVectors(this.P, e.p).normalize(); this.kick = T1.clone().multiplyScalar(7); this.kick.y = Math.abs(this.kick.y) * .5; for (const v of D.v) v.set(0, 0, 0); D.spinAxis(U.rand(-1, 1), U.rand(-1, 1), U.rand(-1, 1)).fling(this.kick.x, 3, this.kick.z, 10); UI.hurt(); UI.pop(U.pick([_t('Бум!'), _t('Извините!'), _t('Куда прёшь!'), _t('Ой!')]), 'bad', this.P); FX.stars(this.P, 16, 9, .5); Snd.sfx('bonk'); Snd.sfx('thump'); Gfx.shake(.8); this.slowT = .45; Snd.say('par', key || 'crash', { prio: 2, alt: 'crash' }); this.wob = this.open ? 1.6 : 0; if (this.hp <= 0) this.lose();
  }
  st_rag(dt) {
    const D = this.D, P = this.P, V = this.V; this.rag -= dt; const vt = this.open ? -8 : -34; V.y = U.damp(V.y, vt, 1.2, dt); V.x = U.damp(V.x, this.kick.x * (this.open ? .5 : 1), 1, dt); V.z = U.damp(V.z, this.kick.z * (this.open ? .5 : 1), 1, dt); T4.copy(V).multiplyScalar(dt); P.add(T4); this.carry(T4); for (const v of D.v) v.multiplyScalar(1 - 1.2 * dt); D.face.mouth = 1.3; D.face.eyes = 1.3; D.step(dt, null); T5.copy(P).sub(D.p[0]).multiplyScalar(Math.min(1, dt * 7)); this.carry(T5); this.canUp(dt); this.dp = P.clone(); this.spawn(dt, this.agl()); if (P.y - .95 <= Math.max(-2.4, this.W.h(P.x, P.z))) return this.land(); if (this.agl() < 130 && !this.open) this.deploy(1);
    if (this.rag <= 0) { this.rec = 1; D.limp = .9; this.rx = this.ry = this.vx = this.vy2 = 0; if (this.over && !this.open) this.deploy(1); }
  }
  carry(d) { for (const p of this.D.p) p.add(d); }
  close(e) { const k = e.kind; this.st.near++; if (this.st[k] != null && k !== 'santa' && k !== 'star') this.st[k]++; const n = { bird: _t('Мимо птицы'), peng: _t('Мимо пингвина'), plane: _t('Мимо самолёта'), heli: _t('Мимо вертолёта'), santa: _t('Мимо Санты'), star: _t('Мимо звезды'), rocket: _t('Мимо салюта') }[k] || _t('Впритирку'); this.add(e.min < 3 ? 150 : 90, n + (e.min < 3 ? _t(', впритирку') : '')); Snd.sfx('ding', { p: 1.2 }); if (!Snd.busy && Math.random() < .5) this.later(.3, () => Snd.say('par', 'near', { prio: 1 })); }
  lose() { this.over = 1; this.set('fly'); UI.banner(_t('Хватит на сегодня'), _t('Парашют сам знает дорогу')); this.later(1.2, () => Snd.say('kom', 'p_over', { prio: 4 })); this.later(5.5, () => { if (!this.fin) { this.fin = 1; this.result(false); } }); }

  // ── Кто следующий ──
  spawn(dt, agl) {
    const L = this.M.plan, y = this.P.y; while (this.planI < L.length && L[this.planI][0] > y) { const q = L[this.planI++]; if (this.over || agl < 90) continue; if (this.ents.length < 14) this.mk(q[1]); this.nextT = 7; } if (this.open && !this.over && agl > 110) { this.nextT -= dt; if (this.nextT <= 0) { this.nextT = U.rand(7, 11); if (this.ents.length < 7) this.mk(U.pick(this.M.chute)); } }
  }
  mk(k) {
    const E = this.ents, one = e => (E.push(e), e); if (k === 'rings') { const T = this.open ? 4 : 2.6, dt = this.open ? 2.2 : 1.05, side = v3(-Math.cos(this.yaw), 0, Math.sin(this.yaw)), S = (Math.random() < .5 ? -1 : 1) * U.rand(4, 9); for (let i = 0; i < 3; i++) { T1.copy(this.P).addScaledVector(this.V, T + i * dt).addScaledVector(side, S * (1 + i * .8)); if (T1.y < this.W.h(T1.x, T1.z) + 25) return; const at = T1.clone(); one(new FRing(this, { at })); } return; }
    if (k === 'star3' || k === 'star5') { for (let i = 0; i < +k.slice(4); i++) this.later(i * .85, () => this.live && !this.over && one(new FStar(this, {}))); return; } if (k === 'rocket3') { for (let i = 0; i < 3; i++) this.later(i * .7, () => this.live && !this.over && one(new FRocket(this, {}))); return; }
    if (k === 'goose' || k === 'crow' || k === 'eagle' || k === 'owl') return one(new FBirds(this, { k })); const C = { peng: FPeng, plane: FPlane, liner: FLiner, heli: FHeli, santa: FSanta, lift: FLift }[k]; if (k === 'lift' && !this.open) return; if (C) return one(new C(this, {}));
  }
  upTasks() { for (const t of this.tasks) { if (t.ok || this.state === 'intro') continue; const v = Math.min(t.q.n, t.q.v(this) || 0); if (v !== t.n) { t.n = v; t.at = this.t; } if (v >= t.q.n) { t.ok = 1; t.at = this.t; this.style += 200; Snd.sfx('quest'); UI.banner(_t('Задание выполнено'), t.q.t + ': +200'); FX.sparkle(this.P, null, 20); if (Math.random() < .6) Snd.say('kom', 'task', { prio: 1 }); } } }

  // ── Приземление: ноги всегда целы ──
  land() {
    const P = this.P, W = this.W, d = Math.hypot(P.x, P.z), wet = W.wet(P.x, P.z), v = -this.V.y; this.set('land'); this.st.down = 1; this.landD = d; this.wet = wet; this.rag = 0; this.D.limp = 0; this.hits = 0; UI.hud.classList.add('end'); this.lyaw = this.yaw; this.lv = Math.hypot(this.V.x, this.V.z); P.y = Math.max(-2.4, W.h(P.x, P.z)) + .9; this.V.y = 0; const R = W.rings; if (!this.over) this.st.land = d < R[0] ? 3 : d < R[1] ? 2 : d < R[4] ? 1 : 0; const p = [0, 200, 350, 600][this.st.land] + (v < 4 ? 80 : 0); if (p) this.add(p, this.st.land === 3 ? _t('Яблочко!') : this.st.land ? _t('В мишень') : _t('Мягко сел')); if (wet) { Snd.sfx('splat'); Snd.sfx('burst'); for (let i = 0; i < 50; i++) FX.p.emit(P.x + U.rand(-1, 1), P.y - .6, P.z + U.rand(-1, 1), U.rand(-5, 5), U.rand(5, 13), U.rand(-5, 5), { life: 1.4, s0: .3, s1: .8, a: .7, g: 14 }); } else { Snd.sfx('land'); FX.poof(T1.copy(P).setY(P.y - .8), 18, 5, .5, { c: FX.c.brown }); }
    this.V.set(0, 0, 0); W.party = this.st.land > 0; Snd.music('win'); this.later(.5, () => Snd.say('par', wet ? 'wet' : this.st.land > 1 ? 'land_good' : this.st.land ? 'land' : 'land_far', { prio: 4 })); this.later(3.4, () => Snd.say(this.coach ? 'ins' : 'kom', this.coach ? 'p_done' : this.st.land ? 'p_land' : 'p_far', { prio: 4 })); this.ents.forEach(e => { e.hot = 0; });
  }
  st_land(dt) {
    const t = this.stT, P = this.P, D = this.D, W = this.W, k = Math.max(0, 1 - t / .9); T4.copy(P); P.x += Math.sin(this.lyaw) * this.lv * k * dt * .7; P.z += Math.cos(this.lyaw) * this.lv * k * dt * .7; const g = Math.max(-2.4, W.h(P.x, P.z)); P.y = g + .9 - (this.wet ? .75 : 0); this.ph = (this.ph || 0) + this.lv * k * dt * 2.6; const cover = U.smooth(.6, 1.7, t) * U.smooth(3.2, 2.7, t); this.yaw = U.dampAng(this.yaw, this.lyaw + (t > 2.6 ? 2.4 : 0), 5, dt);
    if (k > .02 && !this.wet) Pose.walk(D.pose, this.ph, .9 * k); else if (t < 2.9) { Pose.panic(D.pose, this.t, 0); } else if (!Dance.on) this.st.land || this.wet ? Pose.squat(D.pose, t) : Pose.cheer(D.pose, this.t); if (this.wet) Pose.panic(D.pose, this.t, .2); this.D.q.setFromAxisAngle(UP, this.yaw); if (Dance.on) Dance.pose(D.pose, dt, D); D.pos.set(P.x, P.y - .9, P.z); D.face.mouth = Math.max(.4, Snd.mouth('par')); this.carry(T4.subVectors(P, T4)); D.groundFeet = 0; D.tick(dt); D.step(dt, null);
    // купол накрывает героя, потом слетает
    const c = this.can, fl = U.smooth(0, 1.5, t); c.visible = t < 5.4; const off = U.smooth(2.7, 4.2, t); c.position.set(P.x - Math.sin(this.lyaw) * U.lerp(0, -.4, fl) + off * 5.5 * Math.cos(this.lyaw), g + U.lerp(1.2, -.5, fl) + 1.2 * Math.sin(off * Math.PI), P.z + off * -5.5 * Math.sin(this.lyaw)); c.quaternion.setFromAxisAngle(UP, this.lyaw); const w = .07 * Math.sin(this.t * 13) * cover; c.scale.set(U.lerp(1, .62, fl) + w, U.lerp(1, .33, fl) * (1 - .55 * off) + w, U.lerp(1, 1.1, fl)); if (t > 1.5 && !this.crw && !this.wet) { this.crw = 1; const C = W.crowd, a0 = this.lyaw - .45; C.forEach((q, i) => { const a = a0 + (i / (C.length - 1) - .5) * 3.4, r = 5.6 + (i % 3) * 1.3, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, o = q.h || q.p; o.pos.set(x, W.h(x, z), z); (q.h ? q.h.q : q.p.q).setFromAxisAngle(UP, Math.atan2(P.x - x, P.z - z)); if (q.h) { Pose.stand(q.h.pose, i); q.h.snap(null); } }); } if (t > 2.7 && !this.offS) { this.offS = 1; Snd.sfx('umb'); FX.poof(P, 14, 5, .5); }
    if (t > 7.2 && !this.fin) { this.fin = 1; this.result(!this.over); }
  }
  result(win) {
    const ok = this.tasks.filter(q => q.ok).length, all = this.tasks.length, S = this.st, med = !win ? null : ok >= all - 2 && S.land >= 1 ? 'gold' : ok >= 4 || S.land >= 2 && ok >= 3 ? 'silver' : 'bronze', at = S.land === 3 ? _t('в яблочко') : S.land ? _t('в мишень') : this.wet ? _t('в озеро') : Math.round(this.landD || 0) + _t(' м мимо');
    UI.result({ mode: this.map, win, medal: med, ok: _t('Сел'), stamp: _t('Сбит'), title: win ? { gold: _t('Повелитель неба'), silver: _t('Почти птица'), bronze: _t('Приземлился') }[med] : _t('Общипали'), text: win ? { gold: _t('Гуси предлагают место в клине. С испытательным сроком.'), silver: _t('Птицы смотрят с уважением. Кроме вороны.'), bronze: _t('Главное правило соблюдено: посадок столько же, сколько прыжков.') }[med] : _t('Пять столкновений — и небо попросило сделать перерыв. Парашют довёз сам.'), rows: [[_t('Задания'), _t('{0} из {1}', ok, all)], [_t('Трюков'), S.trick], [_t('Лучшее комбо'), '×' + S.combo], [_t('Обручей'), S.ring], [_t('Разминулся впритирку'), S.near], [_t('Лучшая скорость'), Math.round(S.top * 3.6) + _t(' км/ч')], ...(win ? [[_t('Посадка'), at]] : [])], score: Math.round(this.style * (win ? 1 : .5) + (win ? this.hp * 100 : 0)) });
  }

  // ── Кукла и купол ──
  place(dt) {
    const D = this.D, P = this.P, S = this.state; if (!this.dp) this.dp = P.clone(); this.carry(T4.subVectors(P, this.dp)); this.dp.copy(P); if (this.rec) { D.limp = Math.max(0, D.limp - dt * 1.9); if (D.limp <= 0) this.rec = 0; }
    if (S === 'intro') { this.run ? Pose.walk(D.pose, this.ph || 0, U.clamp((this.t - this.run) * 1.2)) : this.stT < 3.2 ? Pose.wave(D.pose, this.t) : Pose.stand(D.pose, this.t); this.q.setFromAxisAngle(UP, this.yaw + (this.run ? 0 : -.5 * U.smooth(3.4, 2.4, this.stT))); D.face.mouth = this.run ? 1 : .1; }
    else if (this.open) { const k = U.smooth(.1, .7, this.canT || 0); Pose.rider(D.pose, this.t, { lean: this.bank, brake: this.brake }); const sw = this.wob * .5 * Math.sin(this.t * 9); TQ.setFromAxisAngle(UP, this.yaw); TQ2.setFromEuler(TE.set(U.lerp(1.3, .1 - .14 * (this.fast || 0) + .18 * this.brake, k) + sw * .4, 0, this.bank * .42 + sw, 'YXZ')); this.q.copy(TQ).multiply(TQ2); D.face.mouth = this.V.y < -9 ? .8 : .12; }
    else { Pose.fall(D.pose, this.t, { dive: this.dive, tuck: this.tk }); const pt = 1.38 + 1.15 * this.dive - .45 * this.brake; TQ.setFromAxisAngle(UP, this.yaw); TQ2.setFromEuler(TE.set(U.lerp(.35, pt, U.smooth(0, 1.1, this.stT)), 0, 0, 'YXZ')); this.q.copy(TQ).multiply(TQ2); this.q.multiply(TQ.setFromEuler(TE.set(this.rx, this.ry + this.bank * .55, 0, 'XYZ'))); D.face.mouth = .7 + .3 * Math.sin(this.t * 5); D.face.brow = 1; }
    D.face.mouth = Math.max(D.face.mouth * .8, Snd.mouth('par')); D.face.eyes = this.dive > .5 ? 1.25 : 1; D.q.copy(this.q); T1.set(0, .9, 0).applyQuaternion(this.q); D.pos.copy(P).sub(T1); D.loose = 22; D.groundFeet = 0; D.tick(dt); if (dt) D.step(dt, null); this.canUp(dt);
  }
  canUp(dt) {
    const c = this.can; if (this.state === 'land') return; this.ck = U.damp(this.ck, this.open ? 1 : 0, this.open ? 5.5 : 9, dt || 0); this.canT = this.open ? (this.canT || 0) + dt : 0; c.visible = this.ck > .03; if (!c.visible) return; TQ.setFromAxisAngle(UP, this.yaw); TQ2.setFromEuler(TE.set(U.lerp(-1.1, -.10 + .2 * (this.fast || 0) - .12 * this.brake, U.smooth(0, .6, this.canT)), 0, this.bank * .5 + this.wob * .35 * Math.sin(this.t * 8), 'YXZ')); TQ.multiply(TQ2); this.cq.slerp(TQ, 1 - Math.exp(-(dt || 1) * 9)); c.quaternion.copy(this.cq); this.D.at(B.che, 0, 1.18, 0, T1); c.position.copy(T1); const k = this.ck, br = 1 + .035 * Math.sin(this.t * 9) * (1 + this.wob); c.scale.set(k * br, .45 + .55 * k, (.4 + .6 * k) / br);
  }

  // ── Камера и небо ──
  frame(dt) {
    const C = this.cam, c = Gfx.camera, P = this.P, W = this.W, V = this.V, por = Gfx.portrait ? 1.3 : 1, tp = T1, tl = T2; let f = 60, kp = 9, cut = this.cut; this.cut = 0; const S = this.state, fx = Math.sin(C.yaw), fz = Math.cos(C.yaw);
    if (S === 'intro') { const k = U.smooth(2.2, 4.4, this.stT + (this.run ? 3 : 0)); tp.set(P.x + U.lerp(2.9, .5, k), P.y + U.lerp(.7, 1.9, k), P.z + U.lerp(3.6, -5.2 * por, k)); if (k > .02 && k < .98) tp.x += Math.sin(k * Math.PI) * 4.5; tl.set(P.x, P.y + U.lerp(.45, .25, k), P.z + k * 7); f = 52 + 8 * k; C.yaw = 0; }
    else if (S === 'land') { const a = this.lyaw + 2.7 - Math.min(this.stT, 7) * .1, R = (this.stT < 2.7 ? 8.5 : 6) * por; tp.set(P.x + Math.sin(a) * R, P.y + 1.9, P.z + Math.cos(a) * R); tl.set(P.x, P.y + .2, P.z); f = 50; kp = 3; }
    else { C.yaw = U.dampAng(C.yaw, this.yaw, this.open ? 2.8 : 3.6, dt); const v = V.length(); if (this.open) { const R = 15 * por, hi = U.smooth(50, 260, this.agl()); tp.set(P.x - fx * R, P.y + 5.4 + 2.2 * hi, P.z - fz * R); tl.set(P.x + fx * 7, P.y + U.lerp(2.2, .6, hi), P.z + fz * 7); f = 60; } else { const d = this.dive, R = U.lerp(5.6, 4.4, d) * por, H = U.lerp(5.2, 7.2, d) * por; tp.set(P.x - fx * R, P.y + H, P.z - fz * R); tl.set(P.x + fx * 6.5, P.y - 4.5 - 2 * d, P.z + fz * 6.5); f = 62 + v * .24; } kp = 8; f += Gfx.portrait ? 9 : 0; }
    // камера едет вместе с прыгуном, поэтому не отстаёт на скорости
    const L = this.lp || (this.lp = P.clone()); T3.subVectors(P, L); L.copy(P); C.p.add(T3); C.l.add(T3); const mode = S === 'land' ? 'l' : 'x'; if (this.cm !== mode) { this.cm = mode; } if (cut) { C.p.copy(tp); C.l.copy(tl); C.f = f; } else { C.p.lerp(tp, 1 - Math.exp(-kp * dt)); C.l.lerp(tl, 1 - Math.exp(-kp * 1.2 * dt)); C.f = U.damp(C.f, f, 3, dt); } c.position.copy(C.p); const h = Math.max(-2, W.h(C.p.x, C.p.z)) + .6; if (c.position.y < h) c.position.y = h; if (S === 'intro') c.position.y = Math.max(c.position.y, FLY.top + 2.2); c.up.set(Math.cos(C.yaw) * -.05 * this.bank * (this.reduce ? 0 : 1), 1, Math.sin(C.yaw) * .05 * this.bank * (this.reduce ? 0 : 1)); c.lookAt(C.l); if (Math.abs(c.fov - C.f) > .02) { c.fov = C.f; c.updateProjectionMatrix(); }
    W.frame(dt, P); const k = U.smooth(1700, 500, P.y); Gfx.env(this.M.env[0], this.M.env[1], k); let cl = 0; for (const q of W.clouds) { const s = q.scale.x * 1.15, d = q.position.distanceTo(c.position); if (d < s) cl = Math.max(cl, 1 - d / s); } Gfx.u.uFog.value.x += U.smooth(0, .5, cl) * .016; Gfx.snowfall(S === 'intro' ? .25 : U.smooth(0, .4, cl) * .7 + (this.M.snow ? .16 : 0), 0, V.y * -.5 - 1, 0, .02 + Math.abs(V.y) * .0006); Gfx.shadowAt(T3.copy(P), this.agl() > 60 ? 16 : 34); Gfx.focus(P, 2.2); const v = V.length(), F = Gfx.fx; F.blur = this.reduce || this.open || !this.live ? 0 : U.smooth(44, 70, v) * .5; Snd.loop('wind', S === 'intro' ? .2 : S === 'land' ? .05 : U.clamp(.12 + v / 62), .65 + v / 55);
    this.scarfUp(dt); UI.para(this, v);
  }
  scarfUp(dt) { if (dt <= 0) return; const D = this.D, a = D.at(B.che, 0, 1.36, -.1, v3()), v = this.V, d = this.lsc ? T5.subVectors(a, this.lsc) : T5.set(0, 0, 0); if (d.length() < 4) for (const p of this.scarf.p) p.add(d); (this.lsc ||= v3()).copy(a); this.scarf.update(Math.min(dt, .033), a, v3(-v.x * .12, U.clamp(-v.y * .16, 0, 7) + .3, -v.z * .12), v3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), null); }
  dispose() { this.D.dispose(); this.ents.forEach(e => e.dispose()); this.W.dispose && this.W.dispose(); Gfx.dispose(this.root); this.root.removeFromParent(); Snd.loop('wind', 0); }
}

// ── Приборы парашютиста ──
Object.assign(UI, {
  hud_para(pz) {
    const mk = i => `<div class="mk" id="h-mk${i}" hidden><svg class="i" aria-hidden="true"><use href="#i-flag"/></svg><b></b><em></em></div>`; return `<div class="h-l"><div class="vit plate"><span class="hp" id="h-hp" role="img" aria-label="${_t('Сердца')}">${this.ic('heart').repeat(5)}</span></div><div class="chip plate t" title="${_t('Очки')}">${this.ic('star')}<span id="h-style">0</span></div></div><ul class="qs sq" id="h-sq"></ul><div class="h-r">${pz}</div>
<div class="altm" role="img" aria-label="${_t('Высота')}"><span style="bottom:0;height:17%;background:#9cc46a"></span><span style="bottom:17%;height:83%;background:#8fd3e8"></span><u id="h-ap"></u><b class="plate" id="h-alt"></b></div><div id="h-mks">${[0, 1, 2, 3, 4].map(mk).join('')}</div><div class="alarm" id="h-al" hidden><span id="h-alt2"></span><b id="h-ald"></b></div><div class="speed plate"><b id="h-sp">0</b><span>${_t('км/ч')}</span></div>${this.keyHint([[['←', '→'], _t('рулить')], [['↑'], _t('пике')], [['Shift'], _t('+ стрелки: крутиться')], [[_t('Пробел')], _t('парашют')]])}`;
  },
  hudInit_para() { this.mkE = [0, 1, 2, 3, 4].map(i => { const e = this.$('h-mk' + i); return { e, u: e.querySelector('use'), n: e.querySelector('b'), d: e.querySelector('em') }; }); },
  para(m, sp) {
    if (this.hud.hidden || !this.mkE) return; this.skiTasks(m); this.put('h-style', m.style); this.put('h-sp', Math.round(sp * 3.6)); if (this.c.hp !== m.hp) { this.c.hp = m.hp; [...this.$('h-hp').children].forEach((e, i) => e.classList.toggle('on', i < m.hp)); } const P = m.P, agl = m.agl(); this.put('h-alt', Math.max(0, Math.round((P.y - m.goal.y) / 5) * 5) + _t(' м')); this.sty('h-ap', 'bottom', (U.clamp(P.y / FLY.top) * 100).toFixed(1) + '%'); const low = m.live && !m.open && m.stT > 7 && agl < 360; this.hide('h-al', !low); if (low) { this.put('h-alt2', _t('Раскрывай!')); this.put('h-ald', Math.round(agl) + _t(' м')); this.cls('h-al', 'hot', agl < 230); } if (Input.touch) this.cls('t-jump', 'hot', low); this.cls('h-mks', 'dim', this.banEl.classList.contains('on'));
    const L = m.live ? m.ents.filter(e => e.nm && !e.dead && !e.ok && (e.hot || e.good) && e.kind !== 'ring' && e.p.y < P.y + 25).map(e => [e.dist, e]).filter(q => q[0] < 230).sort((a, b) => a[0] - b[0]).slice(0, 3) : [], v = this._v || (this._v = v3()), W = Gfx.w, H = Gfx.h, T = Input.touch;
    this.mkE.forEach((q, i) => {
      const it = i ? L[i - 1] : m.live && [Math.hypot(P.x, P.z), null], off = () => { if (!q.off) { q.off = 1; q.e.hidden = true; } }; if (!it) return off(); const e = it[1]; if (e) v.copy(e.p).setY(e.p.y + e.r + 1); else v.copy(m.goal); v.project(Gfx.camera); let x = (v.x * .5 + .5) * W, y = (.5 - v.y * .5) * H; if (v.z > 1) { if (e) return off(); x = x < W / 2 ? W - 40 : 40; y = H * .5; } if (e && (x < 10 || x > W - 10 || y < 60 || y > H - 20)) return off(); x = U.clamp(x, 62, W - 112); y = U.clamp(y, T ? 128 : 84, H - (T ? 230 : 96)); if (x < 280 && y < 330 && W > 700) x = Math.max(x, 280); if (q.off !== 0) { q.off = 0; q.e.hidden = false; }
      const k = e ? (e.good ? 'pick' : 'ask') : 'goal', ic = e ? (e.kind === 'gift' ? 'star' : e.kind === 'lift' ? 'wind' : 'alert') : 'flag'; if (q.k !== k + ic) { q.k = k + ic; q.u.setAttribute('href', '#i-' + ic); q.e.className = 'mk ' + k + (e && !e.good ? ' bad' : ''); } const nm = e ? e.nm : _t('Мишень'), d = Math.round(it[0]) + _t(' м'); if (q.t !== nm + d) { q.t = nm + d; q.n.textContent = nm; q.d.textContent = d; } q.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; q.e.style.opacity = e ? U.clamp((it[0] - 10) / 14) : 1;
    });
  },
});
