'use strict';
// Новое на лыжных трассах: перила, труба, комбо, подъёмник, задания, ратрак, гейзеры, йети-боулинг, камни и судьи
Object.assign(SkiMode.prototype, {
  planMore(at) {
    const M = this.M, W = this.W; if (M.jump) this.planJump(at); for (const [s, S] of M.rolls || []) at(s, () => new SkiRoll(this, s, S)); for (const [s, S] of M.rocks || []) at(s, () => new SkiFall(this, s, S)); for (const [s, d] of M.geysers || []) at(s, () => new SkiGeyser(this, s, d)); for (const [s, d] of M.cats || []) at(s, () => new SkiCat(this, s, d)); for (const [s, d] of M.dj || []) at(s, () => new SkiDJ(this, s, d)); for (const [s, d] of M.judges || []) at(s, () => (this.judge = new SkiJudge(this, s, d)));
  },
  // ── Задания: одно и то же на всех трассах — что сделать и сколько осталось ──
  upTasks(dt) {
    if (this.free && this.comboT > 0 && this.state === 'ski' && !this.air && !this.grind) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; } if (this.state === 'intro' || this.state === 'over') return; const s = this.s;
    for (const t of this.tasks) {
      if (t.ok || t.bad || s < (t.q.from || 0)) continue; if (t.p0 == null) { t.p0 = this.peng; t.t0 = this.t; } if (t.q.bad && t.q.bad(this, t)) { t.bad = 1; t.at = this.t; continue; } const v = Math.min(t.q.n, t.q.v(this) || 0); if (v !== t.n) { t.n = v; t.at = this.t; }
      if (v >= t.q.n) { t.ok = 1; t.at = this.t; this.style += 200; Snd.sfx('quest'); UI.banner(_t('Задание выполнено'), t.q.t + ': +200'); FX.sparkle(T4.copy(this.P).setY(this.P.y + 1.8), null, 20); if (Math.random() < .6) Snd.say('kom', 'task', { prio: 1 }); if (this.free && this.tasks.every(q => q.ok)) Snd.say('kom', 'f_all', { prio: 4 }); }
    }
  },
  // комбо живёт, пока не упал и не задумался надолго
  chain(p, nm) { if (!this.free) return this.add(p, nm); this.combo++; this.comboT = 9; const k = Math.min(8, this.combo); this.stats.combo = Math.max(this.stats.combo, this.combo); this.add(p * k, nm + (k > 1 ? ` ×${k}` : '')); if (k > 1) Snd.sfx('ding', { p: 1 + k * .07 }); },

  // ── Оформление парка: флаги, краска на трамплинах и по краям трубы ──
  mkPark() {
    const W = this.W, M = this.M, C = [0xd8402b, 0xf2b134, 0x1f8f8a, 0x2d6fae, 0xf26aa0]; const flag = c => Mdl.geo('feather' + c, () => { const g = new Geo(); g.tube([[0, -.2, 0], [0, 2.4, 0], [.12, 3.3, 0], [.6, 3.7, 0]], t => .045 - .02 * t, 0x3a4250, { segs: 14, seg: 7 }); g.ext([[.04, .9], [.75, 1.1], [.86, 3.0], [.6, 3.66], [.16, 3.3], [.03, 2.4]], .03, c, { bevel: 0 }); g.ext([[.2, 1.7], [.62, 1.75], [.64, 2.3], [.22, 2.3]], .036, 0xfdf6e6, { at: [0, 0, 0], bevel: 0 }); return g.build(); });
    const strip = (P, w, c) => { const g = new Geo(); g.tube(P, () => w, c, { segs: P.length * 3, seg: 6, glo: .4, cap: false }); const o = mesh(g.build(), { cast: false }); o.geometry.userData.keep = false; this.root.add(o); }; M.kick.forEach(([s, d, w, h], i) => { const c = h > 3 ? 0xd8402b : h > 2.1 ? 0xf2b134 : h < 1.4 ? 0x1f8f8a : 0x7fae4a, big = h > 5, P = q => { const P = []; for (let u = -w / 2 + .3; u <= w / 2 - .25; u += .5) { const x = W.cx(s - q) + d + u; P.push([x, W.h(x, -(s - q)) + .03, -(s - q)]); } return P; }; strip(P(.12), .09, c); strip(P(2.2), .05, c); if (h > 2.1) strip(P(4.4), .05, c); for (const S of [-1, 1]) this.put(mesh(flag(c)), s - 1, d + S * (w / 2 + 1.1), { s: big ? 1.7 : 1.1, ry: S < 0 ? 0 : Math.PI }); });
    for (const [a, b, w] of M.pipes) for (const S of [-1, 1]) { const P = []; for (let s = a + 34; s <= b - 26; s += 4) { const x = W.cx(s) + S * (w + .1); P.push([x, W.h(x, -s) + .04, -s]); } strip(P, .1, 0x2d8fd6); for (let s = a + 30, i = 0; s < b; s += 46, i++) this.put(mesh(flag(C[i % 5])), s, S * (w + 2.6), { s: 1.2, ry: S < 0 ? 0 : Math.PI }); }
  },
  // ── Перила ──
  mkRails() {
    if (this.free) this.mkPark(); const W = this.W; this.rails = (this.M.rails || []).map(([s, d, l], i) => {
      const x = q => W.cx(q) + d, h = q => W.h(x(q), -q), a = h(s) + 1.25, b = h(s + l) + 1.05; let up = 0; const line = q => U.lerp(a, b, (q - s) / l); for (let q = s; q <= s + l; q += 1) up = Math.max(up, h(q) + .7 - line(q)); const y = q => line(q) + up;
      const g = new Geo(), P = [], c = [0xf2b134, 0xd8402b, 0x1f8f8a][i % 3], X = x(s), Y = y(s); for (let q = 0; q <= l + .01; q += 2) P.push([x(s + q) - X, y(s + q) - Y, -q]); g.tube(P, () => .085, c, { segs: P.length * 2, seg: 10, glo: .8 }); for (let q = 1; q < l; q += 4) g.rod([x(s + q) - X, h(s + q) - Y - .2, -q], [x(s + q) - X, y(s + q) - Y, -q], .05, .05, 0x3a4250, { seg: 8, glo: .5 });
      for (const q of [0, l]) g.sph(.15, 0xfdf6e6, { at: [x(s + q) - X, y(s + q) - Y, -q] }); const o = mesh(g.build()); o.geometry.userData.keep = false; o.position.set(X, Y, -s); this.root.add(o); return { s, l, d, x, y, o };
    });
  },
  railHit() {
    if (this.vy > 3 || this.inv > 1.6) return false; const P = this.P, s = -P.z; for (const r of this.rails) { if (s < r.s - .4 || s > r.s + r.l - 2) continue; const y = r.y(s); if (Math.abs(P.x - r.x(s)) > 1.3 || P.y > y + .2 || P.y < y - 1.1) continue;
      const wrap = a => Math.abs(a - Math.round(a / U.TAU) * U.TAU); if (wrap(this.rotX) > 1.2) { this.crash('trick', { v: .7 }); return true; } const F = Math.round(Math.abs(this.rotX) / U.TAU), R = Math.round(Math.abs(this.rotY) / U.TAU), T = this.air; this.air = 0; this.whoop = 0; if (F || R) this.tricks(F, R, this.rotX > 0, T); this.rotX = this.rotY = 0; this.grind = { r, t: 0, v: Math.max(13, Math.hypot(this.V.x, this.V.z)) }; Snd.sfx('axe', { p: 1.3 }); Snd.sfx('ding', { p: .7 }); return true; } return false;
  },
  st_grind(dt) {
    const G = this.grind, r = G.r, P = this.P; G.t += dt; const s = -P.z + G.v * dt; P.z = -s; P.x = U.damp(P.x, r.x(s), 16, dt); P.y = r.y(Math.min(s, r.s + r.l)); const k = (r.y(s + .5) - r.y(s - .5)) * G.v; this.vy = k; this.yaw = Math.atan(this.W.tan(s)); this.V.set((r.x(s + .5) - r.x(s - .5)) * G.v, 0, -G.v); this.crouch = .7 + .2 * Math.sin(this.t * 9); this.lean = .35 * Math.sin(this.t * 6);
    for (let i = 0; i < 2; i++) FX.p.emit(P.x + U.rand(-.3, .3), P.y + .05, P.z, U.rand(-2, 2), U.rand(1, 4), G.v * .4, { life: .5, s0: .13, s1: .02, cell: 2, g: 9, a: 1, c: FX.c.gold }); Snd.loop('carve', .7, 1.9); const end = s > r.s + r.l, j = Input.was('jump') && !this.auto; if (end || j) { this.grind = null; const full = s > r.s + r.l - 5; if (full) this.stats.rail++; this.chain(Math.round(40 + G.t * 60), full ? _t('Перила до конца') : _t('Перила')); this.vy = j ? 5.8 : Math.max(k, 1.2); this.takeoff(j); } this.place(dt);
  },
  // ── Труба: вылетел за край — вернёт обратно ──
  pipes(d, s, py) {
    const p = this.W.pipe(s); if (!p || s < p[0] + 30 || s > p[1] - 20) return false; const S = Math.sign(d) || 1, ax = this.W.tan(s) * -this.V.z, lat = (this.V.x - ax) * S; if (Math.abs(d) < p[2] * .86 || Math.abs(d) > p[2] + 2.5 || lat < 2.2) return false;
    this.vy = 7 + Math.min(lat, 12) * .5; this.V.x = ax - S * 2.6; this.V.z = Math.min(this.V.z, -7); this.takeoff(true); this.P.y += .1; this.yaw = py - S * .3; this.steerV = 0; this.stats.pipe++; this.chain(50, _t('Вылет из трубы')); FX.poof(this.P, 12, 5, .5); return true;
  },
  // ── Подъёмник: крюк за штаны и наверх ──
  startLift() {
    if (this.state === 'lift') return; for (const e of this.ents) e.dispose(); this.ents = []; this.judge = null; this.state = 'lift'; this.liftT = 0; this.grind = null; this.air = 0; const D = this.doll; D.limp = 1; D.spinAxis(1, 0, 0).fling(0, 5, 3, 5); this.tr.forEach(t => t.cut()); this.lap++; this.jp = null; if (this.M.jump && !this.tasks.find(q => q.q.id === 'boost').ok) this.stats.boost = 0; Snd.sfx('boing'); Snd.sfx('whistle'); Snd.say('ski', 'lift', { prio: 3 }); UI.banner(_t('Подъёмник'), _t('За штаны и наверх'));
    if (!this.hook) { const g = new Geo(); g.rod([0, .3, 0], [0, 9, 0], .035, .035, 0x3a4048, { seg: 6 }); g.tube([[0, .4, 0], [0, .05, 0], [.12, -.16, 0], [.3, -.08, 0], [.3, .12, 0]], t => .055 - .02 * t, 0xf2b134, { segs: 14, seg: 8, glo: .8 }); g.sph(.11, 0xd8402b, { at: [0, .42, 0], glo: .5 }); this.hook = mesh(g.build(), { s: 1.5 }); } this.root.add(this.hook);
  },
  st_lift(dt) {
    const W = this.W, D = this.doll, P = this.P, t = this.liftT += dt, T = 5, k = U.smooth(.35, T, t), s = U.lerp(W.finish + 2, 9, k), x = W.cx(s) + 5 * Math.sin(t * 1.1) * Math.sin(k * Math.PI), y = W.h(x, -s) + 2 + 15 * Math.sin(Math.min(1, k * 1.02) * Math.PI) ** .7; T4.set(x - P.x, y - P.y, -s - P.z); if (t > dt * 1.5) for (const p of D.p) p.add(T4); P.set(x, y, -s); this.V.set(0, 0, 0);
    D.face.mouth = 1.2; D.face.eyes = 1.3; D.step(dt, null); const c = D.p[0]; T5.set(P.x - c.x, P.y + 1.4 - c.y, P.z - c.z); const q = Math.min(1, dt * 16); for (const i of [0, 9, 12]) { D.p[i].addScaledVector(T5, q); } for (const v of D.v) v.multiplyScalar(1 - 1.4 * dt); this.hook.position.set(c.x, c.y + .1, c.z - .12); this.hook.rotation.set(.25 * Math.sin(t * 3), 1.3, .2 * Math.sin(t * 2.3)); Snd.loop('wind', .8, 1.3);
    if (t > .5 && !this.said.fl) { this.said.fl = 1; } if (t >= T) { this.hook.removeFromParent(); this.planI = 0; this.zoneI = -1; this.bigJ = 0; P.set(W.cx(9), 0, -9); P.y = W.h(P.x, P.z) + 3.5; this.state = 'ski'; this.V.set(0, 0, -7); this.vy = -1; this.yaw = 0; this.takeoff(false); this.inv = 1.2; this.rec = 1; D.limp = .9; this.gear(); this.place(0); D.snap(this.world); D.limp = .6; Snd.sfx('pop'); UI.banner(_t('Спуск ') + this.lap, U.pick([_t('Гора скучала'), _t('Коровы готовы'), _t('Судьи протёрли очки')])); D.face.eyes = 1; }
  },
  liftCam(tp, tl) { const P = this.P, C = this.cam, k = U.smooth(0, .8, this.liftT); tp.set(P.x + 3.4, P.y + 1.4, P.z - 7.2 * k - 1); const h = this.W.h(tp.x, tp.z) + 1.4; if (tp.y < h) tp.y = h; tl.set(P.x, P.y + 1.6, P.z + 2); C.p.copy(tp); C.l.copy(tl); C.yaw = 0; },
  // ── Прыжок века: стрелки, обручи, метры ──
  planJump(at) {
    const W = this.W, M = this.M; this.stats.dist = 0; this.stats.ring = 0; this.stats.boost = 0; this.stats.turns = 0; for (const [s, d] of M.boost) at(s, () => new SkiBoost(this, s, d)); M.rings.forEach((s, i) => at(s - 130, () => new SkiRing(this, s, i)));
    for (let q = 100; q <= 800; q += 50) { const s = M.lip + q, big = q % 100 === 0, c = q >= 600 ? 0xd8402b : q >= 400 ? 0xf2b134 : 0x1f8f8a, w = W.wd(s) - 3, P = []; for (let u = -w; u <= w; u += 2) { const x = W.cx(s) + u; P.push([x, W.h(x, -s) + .05, -s]); } const g = new Geo(); g.tube(P, () => (big ? .3 : .13), c, { segs: P.length * 2, seg: 5, glo: .3, cap: false }); const o = mesh(g.build(), { cast: false }); o.geometry.userData.keep = false; this.root.add(o); if (big) for (const S of [-1, 1]) { const b = Mdl.sign([q + _t(' М')], { w: 6, h: 3, y: 4.4, big: 1, bg: q >= 600 ? '#d8402b' : q >= 400 ? '#f2b134' : '#1f8f8a', fg: q >= 400 && q < 600 ? '#12333a' : '#fff7e6' }); this.put(b, s, S * (w + 5), { y: -.3 }); } }
  },
  jumpOff(s) { this.jp = { s, y: this.P.y, gl: 0 }; this.stats.ringN = 0; Snd.sfx('whistle'); Snd.sfx('gust', { v: .8 }); this.slowT = .35; const v = Math.round(Math.hypot(this.V.x, this.V.z) * 3.6); UI.banner(v + _t(' км/ч'), v > 215 ? _t('Гора машет платочком') : _t('Полетели!')); Snd.say('ski', 'j_fly', { prio: 3 }); },
  // Пробел в большом прыжке: руки в стороны, куртка как парус
  airG(dt) { const J = this.jp; if (!J) return 13.5; const on = Input.down('jump') && !this.auto && this.air > .5; J.gl = U.damp(J.gl, on ? 1 : 0, 6, dt); if (on) { this.spread = 1; if (Math.random() < .5) FX.p.emit(this.P.x + U.rand(-.8, .8), this.P.y + 1, this.P.z, 0, 0, 0, { life: .6, s0: .1, s1: .4, a: .35 }); if (!this.said.gl) { this.said.gl = 1; UI.pop(_t('Планирую!'), 'good', this.P); } } J.d = Math.round(-this.P.z - J.s); return 13.5 - 3.6 * J.gl; },
  jumpLand(F, R) {
    const S = this.stats, d = Math.round(-this.P.z - this.jp.s); this.jp = null; if (d < 40) return; const best = d > S.dist, b0 = S.dist; S.dist = Math.max(S.dist, d); S.turns = Math.max(S.turns, F + R); this.add(d, d + _t(' метров')); UI.banner(d + _t(' м'), d >= 600 ? _t('Гуси в шоке') : d >= 450 ? _t('Очень далеко!') : d >= 250 ? _t('Хороший полёт') : _t('Разгонись сильнее')); Snd.sfx(best ? 'fanfare' : 'quest', { v: .7 }); if (this.judge) this.judge.vote(F + R, d / 90); else Snd.say('kom', d >= 450 ? 'j_far' : 'j_land', { prio: 3 }); this.bigJ = 0;
  },
  finishRun() { Game.resume(); this.ents.forEach(e => e.dispose()); this.ents = []; this.judge = null; this.grind = null; this.air = 0; this.jp = null; if (this.hook) this.hook.removeFromParent(); UI.touchEl.hidden = true; this.finishDone(); },
  freeResult(t, med, ok, all) { const S = this.stats; UI.result({ mode: this.map, win: true, medal: med, ok: _t('Цел'), title: { gold: _t('Король парка'), silver: _t('Местная легенда'), bronze: _t('Уже не падает') }[med] || _t('Покатались'), text: this.M.jump ? { gold: _t('Вас видели с соседней горы. Просили повторить.'), silver: _t('Далеко! Ещё сотня метров, и дадут пилотские права.'), bronze: _t('Для медали посерьёзнее собери все стрелки и планируй на Пробеле.') }[med] || _t('Прыгни хотя бы на 250 метров, и дадут медаль. Разгоняйся по стрелкам.') : { gold: _t('Коровы просят автограф, судьи просят добавки.'), silver: _t('Ещё чуть-чуть, и перила назовут вашим именем.'), bronze: _t('Для медали посерьёзнее выполните больше заданий.') }[med] || _t('Выполните четыре задания, и дадут медаль. Список слева вверху.'), rows: [[_t('Задания'), _t('{0} из {1}', ok, all)], [_t('Спусков'), this.lap], ...(this.M.jump ? [[_t('Самый дальний прыжок'), S.dist + _t(' м')]] : []), [_t('Трюков'), S.trick], [_t('Лучшее комбо'), '×' + S.combo], [_t('Дольше всего в воздухе'), S.air.toFixed(1) + _t(' с')], [_t('Лучшая скорость'), Math.round(S.top * 3.6) + _t(' км/ч')]], score: this.style }); },
});

// ── Йети-боулинг: ком катится поперёк трассы ──
class SkiRoll extends SkiEnt {
  constructor(m, s, S) { super(m, s, S * (m.W.wd(s) + 2.5)); this.S = S; this.rig = Beast.yeti(m.root); this.rig.scale = 1.15; this.keep = 70; this.r = 1.35; this.b = mesh(SkiMode.lump(16, .12, 4), { mat: m.mat }); m.root.add(this.b); this.bq = new Q4(); this.p = v3(this.x - S * 2.2, 0, this.z - .6); this.p.y = m.W.h(this.p.x, this.p.z); this.v = v3(); this.th = 0; this.a0 = 0; }
  update(dt) {
    this.t += dt; const m = this.m, W = m.W, R = this.rig, p = this.p, gap = m.P.z - this.z, pv = Math.max(10, -m.V.z); if (!this.go && m.state === 'ski' && gap > 0 && gap < pv * 2.5 + 8) { this.go = 1; this.th = 1; this.v.set(-this.S * U.rand(9.5, 12), 0, -4); Snd.sfx('roll'); Snd.say('yeti', 'bowl', { prio: 2 }); UI.pop(_t('Ком! Объезжай'), 'bad', T1.copy(p).setY(p.y + 1.5)); }
    this.th = Math.max(0, this.th - dt * 1.6); Beast.yeti_(R, this.t, { wind: this.go ? 0 : .35 + .2 * Math.sin(this.t * 3), throw: this.th, wave: this.go && this.th <= 0 ? .5 + .5 * Math.sin(this.t * 2) : 0 }); this.y = W.h(this.x, this.z); orient(R.q, this.go ? Math.atan2(-this.S, .2) : Math.atan2(this.dx, this.dz), null); R.pos.set(this.x, this.y - .1, this.z); R.update();
    if (this.go && !this.bust) { this.r = Math.min(2.1, this.r + dt * .3); const d = p.x - W.cx(-p.z); this.v.z = U.damp(this.v.z, -6, .6, dt); p.x += this.v.x * dt; p.z += this.v.z * dt; const h = W.h(p.x, p.z); p.y = Math.max(h, p.y - 9 * dt); TQ.setFromAxisAngle(T1.set(this.v.z, 0, -this.v.x).normalize(), Math.hypot(this.v.x, this.v.z) / this.r * dt); this.bq.premultiply(TQ); if (Math.random() < .7) FX.p.emit(p.x, h + .2, p.z, -this.v.x * .2, 2, 1, { life: .8, s0: .3, s1: 1.1, a: .6, g: 4 }); if (Math.abs(d) > W.wd(-p.z) + 3 && d * this.v.x > 0) this.burst(); const a = Math.hypot(m.P.x - p.x, m.P.z - p.z), hi = m.P.y - h; if (m.state === 'ski' && a < this.r + .35) { if (hi > this.r * 1.75) { if (!this.ov) { this.ov = 1; m.chain(80, _t('Перепрыгнул ком')); } } else if (m.inv <= 0) { m.stats.roll++; this.burst(); Snd.sfx('pin'); m.crash('ball', { v: .9, up: 3 }); Snd.say('yeti', 'strike', { prio: 2 }); } } }
    this.b.visible = !this.bust; this.b.position.set(p.x, p.y + this.r * .82, p.z); this.b.quaternion.copy(this.bq); this.b.scale.setScalar(this.r);
  }
  burst() { if (this.bust) return; this.bust = 1; T1.copy(this.p).setY(this.p.y + 1); FX.poof(T1, 26, 7, 1); FX.chunks(T1, 16, 8, .26); Snd.sfx('burst', { v: U.clamp(1.2 - this.dist / 60, .1, .8) }); }
  dispose() { super.dispose(); this.b.removeFromParent(); }
}

// ── Камень со стены кулуара ──
class SkiFall extends SkiEnt {
  constructor(m, s, S) { super(m, s, S * (m.W.wd(s) + 13)); this.S = S; this.o = mesh(Mdl.rock(s % 3 | 0), { mat: m.mat, s: 1.5 }); this.o.position.set(this.x, this.y + .6, this.z); m.root.add(this.o); this.v = v3(); this.q = new Q4(); this.keep = 60; this.r = 1.35; }
  update(dt) {
    this.t += dt; const m = this.m, W = m.W, gap = m.P.z - this.z, pv = Math.max(10, -m.V.z); if (!this.go) { this.o.rotation.z = gap < pv * 3.4 && gap > 0 ? .06 * Math.sin(this.t * 40) : 0; if (m.state === 'ski' && gap > 0 && gap < pv * 2.3 + 6) { this.go = 1; this.v.set(-this.S * 8.5, 2, -3); Snd.sfx('rocks'); UI.pop(_t('Камень!'), 'bad', T1.copy(this.o.position)); } return; }
    const v = this.v; v.y -= 17 * dt; this.x += v.x * dt; this.y += v.y * dt; this.z += v.z * dt; const h = W.h(this.x, this.z); if (this.y < h) { this.y = h; if (v.y < -4) { Snd.sfx('thump', { v: U.clamp(1 - this.dist / 50, 0, .7) }); FX.poof(T1.set(this.x, h + .3, this.z), 8, 3, .5); } v.y = Math.max(-v.y * .38, 1.5); v.x = -this.S * U.damp(Math.abs(v.x), 7, 1, dt); }
    TQ.setFromAxisAngle(T1.set(v.z, 0, -v.x).normalize(), 6 * dt); this.q.premultiply(TQ); this.o.quaternion.copy(this.q); this.o.position.set(this.x, this.y + .75, this.z); const d = (this.x - W.cx(-this.z)) * -this.S; if (d > W.wd(-this.z) + 6) { FX.chunks(this.o.position, 10, 5, .2, FX.c.grey); this.gone(); return; }
    if (this.touch(this.r + .4, 1.9) && m.inv <= 0 && m.P.y > this.y - 1) { m.crash('rock', { v: .6, up: 3 }); }
  }
}

// ── Гейзер: булькает, ждёт и выстреливает ──
class SkiGeyser extends SkiEnt {
  constructor(m, s, d) { super(m, s, d); this.o = mesh(SkiGeyser.geo()); this.o.position.set(this.x, this.y - .12, this.z); m.W.n(this.x, this.z, Tn); orient(this.o.quaternion, 0, Tn, .8); m.root.add(this.o); this.e = 0; this.cd = U.rand(1, 3); }
  static geo() { return Mdl.geo('geyser', () => { const g = new Geo(); g.lathe([[2.5, -.1], [2.3, .08], [1.8, .2], [1.35, .24], [1.1, .1], [.9, -.05], [.001, -.08]], v => { const r = Math.hypot(v.x, v.z); return r < 1.15 ? 0x4fc3d8 : r < 1.5 ? 0xf2d58a : Mdl.mix(0xe9b29c, 0xf7efe2, U.clamp((r - 1.5) + .4 * U.noise(v.x * 3, v.z * 3))); }, { seg: 30, glo: .4 }); for (let i = 0; i < 9; i++) { const a = i * .7 + .2, r = 1.9 + .3 * Math.sin(i * 5); g.sph(.16 + .1 * (i % 3) / 2, 0xf7efe2, { at: [Math.cos(a) * r, .16, Math.sin(a) * r], s: [1.3, .7, 1], seg: 8 }); } return g.build(); }); }
  update(dt) {
    this.t += dt; const m = this.m, x = this.x, y = this.y, z = this.z, gap = m.P.z - z, pv = Math.max(8, -m.V.z); this.cd -= dt; if (this.dist > 170) return; if (Math.random() < .35) FX.p.emit(x + U.rand(-.8, .8), y + .2, z + U.rand(-.8, .8), U.rand(-.3, .3), U.rand(1, 2.4), U.rand(-.3, .3), { life: 1.8, s0: .3, s1: 1.5, a: .35 });
    if (!this.e && gap > -2 && (gap < pv * .55 + 1 && !this.near || this.cd < 0 && gap > pv * 1.6)) { if (gap < pv * .55 + 1) this.near = 1; this.e = .001; Snd.sfx('geyser', { v: U.clamp(1.1 - this.dist / 80, .05, .9) }); }
    if (this.e) { this.e += dt; const k = U.smooth(0, .15, this.e) * U.smooth(1.5, 1, this.e); for (let i = 0; i < 4; i++) FX.p.emit(x + U.rand(-.5, .5), y + .3, z + U.rand(-.5, .5), U.rand(-1.4, 1.4), U.rand(10, 21) * k, U.rand(-1.4, 1.4), { life: 1.2, s0: .5, s1: 2, a: .75, g: 15 }); if (this.e > 1.5) { this.e = 0; this.cd = U.rand(2.5, 4.5); } }
    if (this.e > .02 && this.e < 1.25 && this.touch(2.1, 3) && !(this.used > this.t)) { this.used = this.t + 2; m.vy = 14.5; if (!m.air) m.takeoff(false); m.P.y = Math.max(m.P.y, y + .8); m.V.multiplyScalar(.94); m.stats.gey++; m.chain(150, _t('Лифт из гейзера')); Snd.sfx('boing'); Snd.say('ski', 'gey', { prio: 2 }); Gfx.shake(.4); }
  }
}

// ── Ратрак: едет в гору, за рулём пингвин ──
class SkiCat extends SkiEnt {
  constructor(m, s, d) { super(m, s, m.W.safe(s) + d); this.off = d; this.keep = 50; this.o = mesh(SkiCat.geo()); m.root.add(this.o); this.rig = Beast.penguin(m.root, 1); this.rig.scale = 1.5; this.put(); }
  static geo() { return Mdl.geo('cat', () => {
    const g = new Geo(), R = 0xd8402b, D = 0x2a3340, W = 0xfdf6e6; for (const S of [1, -1]) { g.rbox(.85, .95, 4.7, .42, v => (Math.floor(v.z * 3.2 + 40) % 2 ? 0x1c232d : 0x3a4452), { at: [S * 1.45, .5, 0] }); for (let i = 0; i < 4; i++) g.cyl(.3, .3, .9, 0x8b98a5, { at: [S * 1.45, .46, -1.5 + i], r: [0, 0, Math.PI / 2], seg: 14, glo: .5 }); }
    g.rbox(2.3, .8, 4.2, .2, R, { at: [0, 1.15, -.1], glo: .5 }); g.rbox(2.2, .5, 1.5, .16, R, { at: [0, 1.6, -1.5], glo: .5 }); g.rbox(2.1, .12, 1.8, .05, W, { at: [0, 2.95, .35], glo: .4 }); for (const S of [1, -1]) for (const z of [-.4, 1.1]) g.rod([S * .95, 1.5, z], [S * .93, 2.95, z * .92], .055, .055, D, { seg: 7 }); g.rbox(2.0, .5, .08, .03, R, { at: [0, 1.7, 1.16] });
    g.rbox(4.4, 1.05, .14, .05, 0xf2b134, { at: [0, .62, 3.05], r: [-.22, 0, 0], glo: .5 }); for (const S of [1, -1]) { g.rbox(.8, 1.05, .14, .05, 0xf2b134, { at: [S * 2.45, .62, 3.3], r: [-.22, -S * .7, 0], glo: .5 }); g.rod([S * .8, .8, 1.9], [S * .9, .6, 3], .09, .09, D, { seg: 8 }); g.sph(.17, 0xfff3b0, { at: [S * .72, 1.45, 2.02], glo: 1 }); } g.rbox(3.9, .3, .9, .1, D, { at: [0, .3, -2.75] }); g.cyl(.14, .14, .2, 0xff9d2e, { at: [0, 3.1, .35], glo: 1, seg: 12 }); g.rod([.7, 1.8, -1.3], [.7, 2.7, -1.35], .09, .09, 0x8b98a5, { seg: 8 }); return g.build();
  }); }
  put() { const W = this.m.W; this.x = W.cx(this.s) + U.clamp(W.safe(this.s) + this.off, -W.wd(this.s) + 3, W.wd(this.s) - 3); this.z = -this.s; this.y = W.h(this.x, this.z); }
  update(dt) {
    this.t += dt; const m = this.m, W = m.W, P = m.P, o = this.o, gap = P.z - this.z; if (gap < 130 && !this.stop) { if (!W.gapAt(W.cx(this.s), this.s - 8, 4)) this.s -= 4.6 * dt; const ox = this.x; this.put(); this.vx = U.damp(this.vx || 0, (this.x - ox) / Math.max(dt, .001), 5, dt); if (!this.cry && gap < 85 && m.state === 'ski') { this.cry = 1; Snd.sfx('bell'); Snd.say('peng', 'cat', { prio: 2 }); UI.pop(_t('Ратрак! Прыгай через него'), 'bad', T1.set(this.x, this.y + 3, this.z)); } if (Math.random() < .6) FX.p.emit(this.x + U.rand(-2, 2), this.y + .3, this.z - 2.8, U.rand(-1, 1), U.rand(1, 3), -3, { life: .9, s0: .2, s1: .9, a: .6, g: 4 }); if (Math.random() < .3) FX.p.emit(this.x, this.y + 2.8, this.z - 1.4, 0, 1.2, -.5, { life: 1.6, s0: .2, s1: .9, a: .4, c: FX.c.grey }); }
    W.n(this.x, this.z, Tn); orient(o.quaternion, Math.atan2(this.vx || 0, 6), Tn); o.position.set(this.x, this.y + .03 * Math.sin(this.t * 24), this.z); const R = this.rig; Beast.pengFlap(R, this.t, .35); R.pos.copy(T1.set(0, 1.45, .2).applyQuaternion(o.quaternion)).add(o.position); R.q.copy(o.quaternion); R.update();
    if (m.state !== 'ski' || this.cd > this.t) return; const dx = Math.abs(P.x - this.x), dz = P.z - this.z, hi = P.y - this.y; if (dx > 2.5 || dz > 3.9 || dz < -3) return; if (hi > 2.1 || m.air && hi > .2) { if (hi > 4.6) { this.win(); return; } this.win(); m.vy = 9.5; if (!m.air) m.takeoff(false); P.y = Math.max(P.y, this.y + 3.1); Snd.sfx('boing'); FX.stars(T1.copy(P), 10, 5); } else if (m.inv <= 0) { this.cd = this.t + 4; this.stop = 1; Snd.sfx('crack'); m.crash('cat', { v: -.35, up: 6 }); }
  }
  win() { this.cd = this.t + 5; this.m.stats.cat++; this.m.chain(150, _t('Через ратрак')); }
}

// ── Судьи у большого трамплина ──
class SkiJudge extends SkiEnt {
  constructor(m, s, d) {
    super(m, s, d); this.keep = 110; const W = m.W, yaw = this.yaw = -Math.sign(d) * 1.25, c = Math.cos(yaw), n = Math.sin(yaw), at = (u, v) => { const x = this.x + u * c + v * n, z = this.z - u * n + v * c; return v3(x, W.h(x, z), z); }; const g = new Geo(); g.rbox(4.6, .12, 1, .04, 0xd8402b, { at: [0, 1, 0] }); for (let i = 0; i < 9; i++) g.rbox(.5, .8, .06, .02, i % 2 ? 0xfdf6e6 : 0xd8402b, { at: [-2 + i * .5, .6, .48] }); for (const x of [-2.1, 2.1]) for (const z of [-.4, .4]) g.rod([x, -.6, z], [x, 1, z], .05, .05, 0x6b4a33, { seg: 6 }); this.o = mesh(g.build()); this.o.geometry.userData.keep = false; this.o.position.copy(at(0, 0)); this.o.position.y += .1; this.o.rotation.y = yaw; m.root.add(this.o);
    this.L = [-1.5, 0, 1.5].map((u, i) => { const p = at(u, -1); if (i === 1) { const r = Beast.penguin(m.root, 1); r.scale = 1.9; return { r, p }; } const D = new Doll(Mdl.person(i ? 'boss' : 'keeper'), m.root); D.pos.copy(p); D.q.setFromAxisAngle(UP, yaw); D.snap(m.world); return { D, p }; }); this.cards = []; this.vt = 0;
  }
  vote(n, T) { this.cards.forEach(c => c.removeFromParent()); this.cards = this.L.map((q, i) => { const v = U.clamp(Math.round(3.2 + n * 1.7 + T * .7 + U.rand(-1.2, 1.2)), 2, 10), o = Mdl.sign([String(v)], { w: 1, h: 1, y: .5, nopost: 1, big: 1, bg: ['#fff7e6', '#f2b134', '#7fd0e6'][i] }); this.m.root.add(o); return o; }); this.vt = 5; this.m.stats.judge++; Snd.sfx('fanfare', { v: .6 }); Snd.say('kom', 'f_judge', { prio: 3 }); }
  update(dt) {
    this.t += dt; const m = this.m; this.vt = Math.max(0, this.vt - dt); const k = U.smooth(0, .35, this.vt); this.L.forEach((q, i) => { if (q.r) { k > .1 ? Beast.pengFlap(q.r, this.t, .6) : Beast.pengIdle(q.r, this.t); q.r.pos.copy(q.p); q.r.q.setFromAxisAngle(UP, this.yaw); q.r.update(); } else { const D = q.D; D.pos.copy(q.p); D.q.setFromAxisAngle(UP, this.yaw); D.groundFeet = 1; k > .1 ? Pose.cheer(D.pose, this.t + i) : Pose.stand(D.pose, this.t + i); D.tick(dt); D.step(dt, m.world); } const c = this.cards[i]; if (c) { c.visible = k > .02; c.scale.setScalar(Math.max(.01, k)); c.position.copy(q.p).setY(q.p.y + 2 + .1 * Math.sin(this.t * 8 + i)); c.rotation.set(0, this.yaw, .08 * Math.sin(this.t * 9 + i)); } });
  }
  dispose() { this.o.removeFromParent(); this.L.forEach(q => (q.r || q.D).dispose()); this.cards.forEach(c => c.removeFromParent()); if (this.m.judge === this) this.m.judge = null; }
}

// ── Диджей: пингвин с колонками ──
class SkiDJ extends SkiEnt {
  constructor(m, s, d) { super(m, s, d); this.yaw = -Math.sign(d) * 1.1; this.o = mesh(SkiDJ.geo()); this.o.position.set(this.x, this.y - .1, this.z); this.o.rotation.y = this.yaw; m.root.add(this.o); this.rig = Beast.penguin(m.root, 1); this.rig.scale = 1.7; this.L = [-1, 1].map(S => { const r = Beast.penguin(m.root, S < 0 ? 2 : 3); r.scale = 1.3; const x = this.x + S * 2.2 * Math.cos(this.yaw) + 3.2 * Math.sin(this.yaw), z = this.z - S * 2.2 * Math.sin(this.yaw) + 3.2 * Math.cos(this.yaw); return { r, x, z, y: m.W.h(x, z) }; }); this.keep = 80; }
  static geo() { return Mdl.geo('dj', () => { const g = new Geo(), D = 0x232b36; for (const S of [1, -1]) for (const y of [.75, 2.15]) { g.rbox(1.3, 1.35, 1, .08, D, { at: [S * 2.3, y, 0] }); g.cyl(.45, .45, .08, 0x5a6673, { at: [S * 2.3, y - .12, .5], r: [Math.PI / 2, 0, 0], seg: 22 }); g.sph(.22, 0xf2b134, { at: [S * 2.3, y - .12, .5], s: [1, 1, .5], glo: .5 }); g.cyl(.17, .17, .08, 0x5a6673, { at: [S * 2.3, y + .43, .5], r: [Math.PI / 2, 0, 0], seg: 14 }); } g.rbox(2.6, 1, .9, .08, 0xd8402b, { at: [0, .5, .5] }); g.rbox(2.7, .1, 1, .03, D, { at: [0, 1.03, .5] }); for (const S of [1, -1]) { g.cyl(.4, .4, .05, 0x111418, { at: [S * .7, 1.11, .5], seg: 24, glo: .8 }); g.cyl(.13, .13, .06, 0xf2b134, { at: [S * .7, 1.12, .5], seg: 14 }); } return g.build(); }); }
  update(dt) { this.t += dt; const b = this.t * Math.PI * 4, k = Math.abs(Math.sin(b / 2)); this.o.scale.set(1 + .012 * k, 1 + .03 * k, 1); const P = (R, x, y, z, w) => { Beast.pengFlap(R, this.t * 1.4 + x, .7); R.p.body.y = .18 * k; R.pos.set(x, y, z); R.q.setFromAxisAngle(UP, w); R.update(); }; P(this.rig, this.x - Math.sin(this.yaw) * .4, this.y + .25, this.z - Math.cos(this.yaw) * .4, this.yaw + .3 * Math.sin(b / 4)); this.L.forEach((q, i) => P(q.r, q.x, q.y, q.z, this.yaw + this.t * 3 * (i ? 1 : -1))); if (this.dist < 60 && Math.random() < .08) FX.p.emit(this.x + U.rand(-2, 2), this.y + 3, this.z, U.rand(-.5, .5), 1.4, 0, { life: 1.6, s0: .2, s1: .3, cell: 2, a: .9, c: U.pick([FX.c.gold, FX.c.pink, FX.c.blue]) }); }
  dispose() { super.dispose(); this.L.forEach(q => q.r.dispose()); }
}

// Стрелки-ускорители на снегу
class SkiBoost extends SkiEnt {
  constructor(m, s, d) {
    super(m, s, d); const W = m.W, g = new Geo(); for (let i = 0; i < 3; i++) for (const S of [-1, 1]) { const P = []; for (let k = 0; k <= 4; k++) { const u = S * (1.9 - k * .475), q = i * 1.7 + k * .42; const x = this.x + u; P.push([u, W.h(x, this.z - q) - this.y + .07, -q]); } g.tube(P, () => .2, i === 1 ? 0xfdf0c8 : 0xf28a1e, { segs: 10, seg: 6, glo: 1.6 }); } this.o = mesh(g.build(), { cast: false }); this.o.geometry.userData.keep = false; this.o.position.set(this.x, this.y, this.z); m.root.add(this.o);
  }
  update(dt) {
    this.t += dt; const m = this.m, P = m.P; this.o.position.y = this.y + .05 + .05 * Math.sin(this.t * 9); if (this.done || m.state !== 'ski' || m.air > .25) return; if (P.z < this.z + 1.5 && P.z > this.z - 6.5 && Math.abs(P.x - this.x) < 2.7) { this.done = 1; m.stats.boost = (m.stats.boost || 0) + 1; const v = Math.hypot(m.V.x, m.V.z), k = Math.min(92, v + 12) / Math.max(1, v); if (k > 1) { m.V.x *= k; m.V.z *= k; } m.boostT = .7; Snd.sfx('gust', { p: 1.1 + m.stats.boost * .05 }); Snd.sfx('ding', { p: .8 + m.stats.boost * .06 }); Gfx.shake(.35); m.add(20, _t('Ускорение')); for (let i = 0; i < 16; i++) FX.p.emit(P.x + U.rand(-1, 1), P.y + U.rand(.1, 1.4), P.z, m.V.x * .7 + U.rand(-3, 3), U.rand(0, 3), m.V.z * .7, { life: .7, s0: .3, s1: .05, cell: 2, a: 1, c: FX.c.gold }); if (m.stats.boost === 4) Snd.say('ski', 'j_fast', { prio: 1 }); }
  }
}
// Обруч в небе: сам подстраивается под полёт, но чуть в стороне — надо подрулить
class SkiRing extends SkiEnt {
  constructor(m, s, i) { super(m, s, 0); this.i = i; this.keep = 30; this.x = m.W.cx(s) + (i % 2 ? 1 : -1) * U.rand(0, 4); const g = new Geo(); g.tor(3.6, .24, 0xf2b134, { seg: 40, glo: 1.4 }); for (let k = 0; k < 8; k++) { const a = k / 8 * U.TAU; g.sph(.36, k % 2 ? 0xd8402b : 0xfdf6e6, { at: [Math.cos(a) * 3.6, Math.sin(a) * 3.6, 0], glo: .8 }); } this.o = mesh(g.build(), { cast: false }); this.o.geometry.userData.keep = false; this.o.visible = false; m.root.add(this.o); }
  update(dt) {
    this.t += dt; const m = this.m, P = m.P, o = this.o, gap = P.z - this.z; if (m.jp && gap > 0) { const v = Math.max(8, -m.V.z), t = gap / v, y = P.y + m.vy * t - 6.1 * t * t + 1, h = m.W.h(this.x, this.z) + 6; if (!this.fix || gap > 95) { this.y = Math.max(h, y); this.fix = 1; } o.visible = true; this.pz = P.z; } o.position.set(this.x, this.y, this.z); o.rotation.z = this.t * .8; if (this.done) { this.k = (this.k || 0) + dt; o.scale.setScalar(1 + this.k * 3); if (this.k > .5) this.gone(); return; }
    if (this.fix && m.jp && gap <= 0) { this.done = 1; const d = Math.hypot(P.x - this.x, P.y + 1 - this.y); if (d < 4.4) { m.stats.ring++; m.add(80, _t('В обруч')); Snd.sfx('coin', { p: 1 + this.i * .1 }); FX.sparkle(P, FX.c.gold, 26); } else { this.o.visible = false; this.gone(); } }
  }
}
