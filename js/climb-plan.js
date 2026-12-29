'use strict';
// Чем гора отбивается от альпиниста: ветер, камни, сосульки, лавины, щекотка. И куда ему идти дальше
class CAva extends CEnt {
  constructor(m, o) {
    super(m, 0, o.d0); this.always = 1; Object.assign(this, { d0: o.d0, d1: o.d1, w: o.w, v: o.v, pre: o.pre, big: o.big || 1, cx: o.cx || (() => 0), shel: o.shel, dep: o.dep || 13, T: 0, f: o.d0, rum: 0 }); m.ava = this; const n = [60, 110, 160][Gfx.quality]; if (!CAva.mat) CAva.make();
    this.b = Array.from({ length: n }, (_, i) => { const b = Math.pow(Math.random(), 1.25) * this.dep; return { x: ((i * .618 % 1) * 2 - 1) * o.w, o: b, p: U.rand(0, 7), s: (U.rand(.45, 1.15) + U.rand(.5, 1.9) * U.smooth(1.5, 8, b)) * this.big, k: U.rand(1.6, 2.6) }; }); U.shuffle(this.b); this.o = new THREE.InstancedMesh(SkiMode.lump(11, .22, 3), CAva.mat, n); this.o.frustumCulled = false; this.o.castShadow = true; this.o.receiveShadow = true; m.root.add(this.o); this.M = new M4(); this.gT = 0; this.place(0);
  }
  static make() { CAva.mat = Gfx.terrainMat({ snowLine: -6000, snowBand: 10, rockCut: .69, detail: 1.1, strata: .55, fade: 110 }); CAva.mat.emissive = col(0x8fa6c4); }
  // камень на леднике прикрывает того, кто стоит сразу под ним
  cover(x, d) { for (const [sx, sd, s] of SHELTERS) if (d < sd + .3 && sd - d < s + 3.4 && Math.abs(x - sx) < s * 1.02) return true; return false; }
  place(sz) {
    const W = this.m.W, M = this.M; this.b.forEach((q, i) => { let d = this.f + q.o, x = q.x + this.cx(d) + 1.2 * Math.sin(q.p * .7); const on = d < this.d0 + 2; for (const [sx, sd, s] of SHELTERS) if (d < sd + 1 && d > sd - 6 && Math.abs(x - sx) < s * 1.25) x = sx + Math.sign(x - sx || 1) * s * 1.35; const j = Math.abs(Math.sin(q.p * q.k)), y = W.h(x, -d) + q.s * (.15 + 1.3 * j); TQ.setFromAxisAngle(T1.set(1, 0, q.x * .02).normalize(), q.p * 1.7); M.compose(T2.set(x, y, -d), TQ, T3.setScalar(on ? Math.max(.001, q.s * sz) : .001)); this.o.setMatrixAt(i, M); }); this.o.instanceMatrix.needsUpdate = true;
  }
  step(dt) {
    const m = this.m, W = m.W, P = m.P, run = (this.T += dt) - this.pre; if (run > 0) this.f -= this.v * U.smooth(0, .9, run) * dt; const fade = U.smooth(this.d1 - 16, this.d1 - 2, this.f), sz = U.smooth(-.2, .5, run) * fade; for (const q of this.b) q.p += dt * this.v * .26; this.place(sz);
    const gap = this.gap = this.f - m.d, nq = [2, 3, 4][Gfx.quality]; if (run < 0) { if (Math.random() < .6) { const x = U.rand(-1, 1) * this.w + this.cx(this.d0); FX.p.emit(x, W.h(x, -this.d0) + .5, -this.d0, U.rand(-1, 1), U.rand(1, 4), U.rand(1, 4), { life: 1.4, s0: .5, s1: 2.4, a: .6, g: 2 }); } } else for (let i = 0; i < nq; i++) { const near = Math.random() < .5, x = near ? P.x + U.rand(-9, 9) : U.rand(-1, 1) * this.w + this.cx(this.f), d = this.f + U.rand(-1.5, 9), hi = Math.random() < .35; if (Math.abs(x - this.cx(d)) < this.w) FX.p.emit(x, W.h(x, -d) + U.rand(.3, hi ? 6 : 1.6), -d - (hi ? 3 : 0), U.rand(-2, 2), U.rand(1, hi ? 6 : 3), this.v * U.rand(.4, .9), { life: U.rand(.8, 1.8), s0: (hi ? 2.2 : 1.1) * this.big, s1: (hi ? 7.5 : 3.2) * this.big, a: .7 * sz, g: 2, drag: 1 }); }
    this.rum = U.damp(this.rum, U.clamp(1.1 - Math.abs(gap) / 70) * (run < 0 ? .6 : 1) * fade, 5, dt); Snd.loop('rumble', this.rum, 1); if (Math.abs(gap) < 45 && fade > .3) Gfx.shake(U.clamp(.34 - Math.abs(gap) / 130, 0, .34));
    const k = m.d - this.f, in_ = run > 0 && k > -.6 && k < this.dep && fade > .25 && Math.abs(P.x - this.cx(m.d)) < this.w + 1; if (this.got) {
      this.gT += dt; if (m.state === 'rag') { m.swept = 1; m.pull = this.pv || (this.pv = v3()); m.pull.set(0, 7, this.v * 1.3); } if (m.state !== 'rag' && !this.out || this.gT > 2.1 || this.f < this.d1) { if (!this.out) { this.out = 1; m.pull = null; m.swept = 0; if (m.state === 'rag') m.freeze(); } }
    } else if (in_ && m.live && m.state !== 'froz' && m.state !== 'fly') { const hi = P.y - W.h(P.x, P.z); if (hi > 3.6 || m.state === 'air' && hi > 2.6) { this.over = 1; } else if (this.cover(P.x, m.d)) { this.hid = 1; Gfx.fx.frost = Math.max(Gfx.fx.frost, .5); } else if (m.hold > .5 && m.sta > .5) { m.swept = 1; this.held = 1; m.shakeT = .1; Gfx.fx.frost = Math.max(Gfx.fx.frost, .7); } else this.grab(); } else if (m.swept && !this.got) m.swept = 0;
    if (k > this.dep && !this.done && m.live) { this.done = 1; if (!this.got) { m.swept = 0; if (this.hid || this.held || this.over) { UI.pop(this.held ? _t('Удержался!') : this.hid ? _t('Пронесло!') : _t('Перелетел!'), 'good', P); m.stats.near++; m.later(.5, () => Snd.say('clm', 'c_safe', { prio: 3 })); } } } if (this.f < this.d1 - 16) { if (m.ava === this) { m.ava = null; m.swept = 0; } Snd.loop('rumble', 0); this.gone(); }
  }
  grab() { const m = this.m; this.got = 1; this.gT = 0; if (m.carry) m.dropEgg(T1.set(U.rand(-3, 3), 3, 6)); if (m.state !== 'rag') m.ragdoll(v3(U.rand(-2, 2), 6, this.v * .8), 8, 'ava'); FX.poof(m.P, 20, 6, 1); Snd.sfx('burst'); }
  dispose() { this.o.removeFromParent(); this.o.geometry.dispose(); this.o.dispose(); if (this.m.ava === this) this.m.ava = null; }
}

// Снежный мост: держит две секунды, потом передумывает. Через десять секунд наметает новый
class CBridge extends CEnt {
  constructor(m, c, x) {
    const d = CLIMB.crackD(c, x), W = m.W; super(m, x, d); this.far = 80; this.pl = W.plat({ x, z: -d, a: 0, l: 8.4, w: 1.9, y0: W.h(x, -(d + 4.2)) + .06, y1: W.h(x, -(d - 4.2)) + .06, sag: u => -.26 * Math.cos(u / 8.4 * Math.PI) }); this.T = -1; this.g = 1; if (!CAva.mat) CAva.make();
    const r = U.rng(5); this.b = Array.from({ length: 36 }, (_, i) => { const u = (i / 35 - .5) * 8, w = (i % 3 - 1) * .52 + r.range(-.1, .1), pl = this.pl; return { x: x + w, z: -d + u, y: U.lerp(pl.y0, pl.y1, u / pl.l + .5) + pl.sag(u) - .4, s: r.range(.72, .98), q: new Q4().setFromEuler(new THREE.Euler(r() * .5, r() * 7, r() * .5)), dl: r() * .25 + Math.abs(u) * .06 }; });
    this.o = new THREE.InstancedMesh(SkiMode.lump(9, .16, 8), CAva.mat, this.b.length); this.o.castShadow = this.o.receiveShadow = true; this.o.frustumCulled = false; m.root.add(this.o); this.M = new M4(); this.lay(1); for (const s of [-1.5, 1.5]) W.put(mesh(Mdl.marker(0x2d8fd6)), x + s, d - 4.8, -.1); W.sign(x + 3.3, d - 6.2, [_t('СНЕЖНЫЙ МОСТ'), _t('бегом и не дышать')], { w: 2.7, h: 1.05, bg: '#fff7e6', ry: -.25 });
  }
  lay(k) { const f = this.T > 1.9 ? this.T - 1.9 : 0; this.b.forEach((q, i) => { const t = Math.max(0, f - q.dl), sh = this.T > .5 && !f ? .035 * Math.sin(this.T * 60 + i * 2) : 0; this.M.compose(T1.set(q.x + sh, q.y - 9 * t * t + .02 * sh, q.z), q.q, T2.set(q.s * 1.05 * k, q.s * .52 * k, q.s * .86 * k)); this.o.setMatrixAt(i, this.M); }); this.o.instanceMatrix.needsUpdate = true; }
  show(s) { super.show(s); this.o.visible = s; }
  live(dt) {
    const m = this.m, P = m.P, pl = this.pl; this.y = pl.y1; if (this.gt != null) { this.gt += dt; const k = U.smooth(0, .6, this.gt); this.lay(k); if (k >= 1) this.gt = null; } if (this.T < 0) { if (m.live && m.onPl === pl && Math.abs(P.y - pl.y0) < 9) { this.T = 0; Snd.sfx('crack', { v: .7 }); m.tip('bridge'); } return; }
    const o = this.T; this.T += dt; if (this.T < 1.9) { if (Math.random() < .5) { const q = U.pick(this.b); FX.p.emit(q.x, q.y - .3, q.z, 0, -1, 0, { life: 1, s0: .16, s1: .1, cell: 1, g: 12, a: .9 }); } } else if (o < 1.9) { pl.off = 1; Snd.sfx('slide_down', { v: .8 }); Snd.sfx('burst', { v: .5 }); FX.poof(T4.set(this.x, this.pl.y1, this.z), 16, 4, .7); }
    if (this.T > 11) { this.T = -1; pl.off = 0; this.gt = 0; Snd.sfx('pop', { v: .4 }); } this.lay(this.T < 0 || this.T > 6 ? .001 : 1);
  }
  dispose() { this.o.removeFromParent(); this.o.geometry.dispose(); this.o.dispose(); }
}

const F0 = m => !!m.W.face.F; // лицо есть только с южной стороны

class CPlan extends CEnt {
  constructor(m) {
    super(m, 0, 0); this.always = 1; this.wT = 5; this.wi = -1; this.rT = 3; this.rk = []; this.sT = 5; this.iT = 24; this.stage = 0; this.marks = []; const F = m.W.face; m.alarm = null;
    this.ic = !F.F ? [] : [[0, -4.8], [3.4, -4.0], [-3.5, -4.1], [8.2, 7.4], [11.2, 7.5], [-8.4, 7.3], [-11.3, 7.6]].map(([x, y]) => { const o = mesh(Mdl.icicle(), { s: 2.1 }), p = F.at(x, y, y < 0 ? 2.1 : 1.3); o.position.copy(p); m.root.add(o); return { o, p, st: 0, t: 0, v: 0 }; });
  }
  live(dt) {
    const m = this.m, P = m.P, d = m.d; m.fireV = (m.fireV || 0); Snd.loop('fire', m.fireV * .6); m.fireV = 0; this.rocks(dt); this.icicles(dt); m.alarm = this.alarm(); this.goal(); if (!m.live) return; const s = m.state, cl = s === 'climb', walk = s === 'walk', go = walk || cl || s === 'air';
    // ветер
    const S = !!m.W.face.F, nd = S && Math.hypot(P.x + 27, d - 185) < 13 && P.y > 67; let g = nd ? 9 : GUSTS.findIndex(q => d > q[0] && d < q[1]); if (S && d > 372 && d < 386 && P.y < 183 + Math.max(0, d - 380) * .9) g = -1; if (m.storm > .3) g = -1; if (g !== this.wi) { this.wi = g; this.wT = U.rand(3.5, 5.5); } if (g >= 0 && !m.gust && !m.ava && !m.carry && go) { this.wT -= dt; if (this.wT < 0) { const q = nd ? [0, 0, 6.5, 9, 1, 'side'] : GUSTS[g]; this.wT = U.rand(q[2], q[3]); this.gust(q); } } if (m.gust && m.gust.t < 0 && !this.f1) { this.f1 = 1; m.tip('hold'); }
    // камнепад на стене
    const K = CLIMB.rocks.find(q => d > q[0] && d < q[1] && P.y > q[2] && P.y < q[3]); if (K && (cl || walk)) { this.rT -= dt; if (this.rT < 0 && !m.gust) { this.rT = U.rand(6.5, 9.5); this.rw = { x: P.x + U.rand(-1.4, 1.4), t: 1.25, d: K[4] }; Snd.sfx('rocks', { v: .8 }); if (Math.random() < .55) Snd.say('gora', 'c_rock', { prio: 2 }); } } if (cl) m.tip('climb'); if (walk && m.sta < 92 && CLIMB.rest.some(q => d > q[0] && d < q[1]) && m.stT > .5) m.tip('rest');
    // лавины: две на леднике, перхоть на лице, последняя — у самой вершины
    if (go && !m.ava && !m.gust) { CLIMB.avas.forEach((q, i) => { if (this.stage <= i && d > q[0] && d < q[1] && !m.ava) { this.stage = i + 1; this.ava({ ...q[2] }, q[3], q[4]); } }); }
    // пингвины на льду
    if (S && d > 206 && d < 272 && go && !m.ava) { this.sT -= dt; if (this.sT < 0) { this.sT = U.rand(10, 15); const n = 2 + (Math.random() * 3 | 0); m.ents.push(new CSlide(m, P.x + U.rand(-2.5, 2.5), Math.min(284, d + 40), n)); } }
    // нельзя наступать в глаз и на губу
    if (m.touch && m.t - m.touchT < .1 && !(this.eT > m.t) && !m.gust && !m.ava) { this.eT = m.t + 9; const e = m.touch === 'eye'; if (e || m.touch === 'lip') { m.W.face.setMood(e ? 'angry' : 'laugh', 3.4); Snd.say('gora', e ? 'c_eye' : 'c_tickle', { prio: 3 }); m.later(.9, () => { if (m.live) { m.blow(v3(U.rand(-.6, .6), 0, 1), .95, 1.7, 1.1); m.shakeT = e ? 0 : 2.6; } }); } }
    // болтовня, пока ничего не происходит
    if (go && !Snd.busy) { this.iT -= dt; if (this.iT < 0 && !m.ava && !m.gust) { this.iT = U.rand(26, 44); if (Math.random() < .68) Snd.say('gora', 'c_idle', { prio: 1 }); else Snd.say('clm', 'c_talk', { prio: 1 }); } } if (s === 'rag' && m.stT > 1.6 && this.lf !== m.falls && m.y0 - P.y > 9) { this.lf = m.falls; if (Math.random() < .6) Snd.say('gora', 'c_fall', { prio: 2 }); }
    if (go && Math.hypot(P.x, d - CLIMB.top) < 2.3 && P.y > CLIMB.topY - 4) { m.finish(); m.ents.push(m.party = new CParty(m)); }
  }
  gust(q) { const m = this.m, F = m.W.face, s = Math.random() < .5 ? -1 : 1; if (q[5] === 'face') { F.setMood('pre', 1.4); m.later(1.35, () => F.setMood('boom', 2)); m.blow(v3(s * .7, 0, 1), q[4], 2.1, 1.4); } else m.blow(v3(s, 0, U.rand(.05, .4)), q[4], 2.2, 1.4); if (Math.random() < .5) Snd.say('gora', 'c_wind', { prio: 2 }); }
  ava(o, key, title) { const m = this.m; m.ents.push(new CAva(m, o)); UI.banner(title, o.shel ? _t('За камень!') : Input.touch ? _t('Держите ладонь') : _t('Держите Shift')); Snd.say('gora', key, { prio: 5, now: 1 }); Snd.sfx('avalanche', { v: .8 }); m.tip(o.shel ? 'ava' : 'hold'); if (F0(m) && o.d0 < 345) { m.W.face.setMood('pre', 1); m.later(1, () => m.W.face.setMood('boom', 1.2)); } }
  alarm() { const m = this.m, a = m.ava; if (a && !a.done && a.gap > -3 && (a.T < a.pre || a.f > m.d - 2)) { const g = Math.max(0, Math.round(a.gap)); return [_t('Лавина'), g + _t(' м'), g < 16]; } if (m.gust && m.gust.t < m.gust.dur - .4 && m.live) return [_t('Ветер'), m.gust.t < 0 ? _t('сейчас') : _t('держись'), m.gust.t >= 0]; if (this.rw || this.rk.some(b => !b.dead && b.p.y > m.P.y + 1 && b.p.y < m.P.y + 24)) return [_t('Камни'), _t('в сторону'), true]; if (m.cold > .3 && m.storm > .1) return [_t('Холод'), Math.round(m.cold * 100) + '%', m.cold > .7]; const b = m.bears.find(q => q.mode === 'chase' || q.mode === 'wake'); if (b) return [_t('Медведь'), Math.max(1, Math.round(b.dist)) + _t(' м'), b.dist < 6]; return null; }

  rocks(dt) {
    const m = this.m, W = m.W, P = m.P, w = this.rw; if (w) { w.t -= dt; for (let i = 0; i < 2; i++) { const d = U.lerp(m.d + 1, w.d, Math.random()), x = w.x + U.rand(-.7, .7); FX.p.emit(x, W.h(x, -d) + .35, -d, U.rand(-.6, .6), U.rand(-3, 0), 1.6, { life: .7, s0: .09, s1: .06, cell: 1, g: 12, a: 1, vr: 9, c: FX.c.grey }); } if (w.t < 0) { this.rw = null; const n = 2 + (Math.random() * 2 | 0); for (let i = 0; i < n; i++) m.later(i * .28, () => { const r = U.rand(.34, .58), x = w.x + U.rand(-.9, .9), z = -w.d - .5; this.rk.push(m.bits.add(mesh(Mdl.rock(i % 3), { mat: CPlan.rmat ||= Gfx.terrainMat({ scale: 1, snowLine: 1e5, rockCut: 1.6, detail: 5, strata: 1.4, fade: 90, local: 1 }), s: r }), v3(x, W.h(x, z) + r + .3, z), new Q4(), v3(U.rand(-.8, .8), 0, 5), v3(5, 0, 0), r * .9, { life: 5.5, bounce: .42, fric: .9, g: 16 })); }); } }
    for (const b of this.rk) if (!b.dead && !b.hz && m.live && m.state !== 'fly' && Math.hypot(b.p.x - P.x, b.p.y - P.y - .85, b.p.z - P.z) < b.r + .48) { b.hz = 1; b.v.x *= -.6; b.v.y = 5; b.v.z += 3; FX.stars(b.p, 9, 5, .3); Snd.sfx('bonk'); if (m.hold > .5) { m.sta = Math.max(5, m.sta - 20); UI.pop(_t('Каска держит!'), 'good', P); } else if (m.inv <= 0) { m.knock(b.v.x * .4, 3, 6, 7, 'rock'); UI.pop(_t('Камнем по каске'), 'bad', P); } } if (this.rk.length && this.rk[0].dead) this.rk.shift();
  }
  icicles(dt) {
    const m = this.m, P = m.P, W = m.W; if (Math.abs(m.d - 312) > 60) return; for (const q of this.ic) { const p = q.o.position; q.t += dt; if (q.st === 0) { q.o.rotation.z = 0; if (m.live && m.state !== 'fly' && Math.abs(P.x - q.p.x) < 1.9 && q.p.y > P.y + 1 && q.p.y < P.y + 14 && q.t > 3) { q.st = 1; q.t = 0; Snd.sfx('jingle', { v: .5, at: q.p }); } } else if (q.st === 1) { q.o.rotation.z = .16 * Math.sin(q.t * 46); if (q.t > .85) { q.st = 2; q.v = 2; } } else if (q.st === 2) { q.v += 17 * dt; p.z += q.v * .52 * dt; p.y = Math.max(p.y - q.v * dt, W.h(p.x, p.z) + 1.1); if (Math.hypot(P.x - p.x, P.y + 1 - p.y, P.z - p.z) < 1.25 && m.live) { FX.chunks(p, 12, 6, .16); Snd.sfx('crack'); if (m.hold > .5) { m.sta = Math.max(5, m.sta - 14); UI.pop(_t('Каска держит!'), 'good', P); } else if (m.knock(U.rand(-2, 2), 2.5, 5, 6, 'ice')) UI.pop(_t('Сосулька!'), 'bad', P); q.st = 3; q.t = 0; q.o.visible = false; } else if (q.t > 3.4 || p.y < 108) { FX.chunks(p, 9, 5, .14); q.st = 3; q.t = 0; q.o.visible = false; } } else if (q.t > 12) { q.st = 0; q.t = 0; p.copy(q.p); q.o.visible = true; } if (q.st === 0) q.o.scale.setScalar(2.1 * U.smooth(0, 3, q.t)); }
  }
  // цель и метки над головами
  goal() { const m = this.m, i = m.fire ? m.fire.i + 1 : 0, F = FIRES[i], d = F ? F[1] : CLIMB.top, x = F ? F[0] : 0; m.goal = { x, z: -d, y: m.W.h(x, -d) + (F ? 1.7 : 2.6), n: F ? F[2] : _t('Вершина'), top: !F }; const L = this.marks; L.length = 0; for (const e of m.ents) if (e.mark && !e.dead && e.dist < (e.mark === 'go' ? 80 : 45)) L.push(e); this.track(L);
    const a = m.ava; if (a && a.shel && !a.done && !a.got) { let b = null, bm = 26; for (const q of SHELTERS) { const sd = q[1] - q[2] - 1, l = Math.hypot(q[0] - m.P.x, sd - m.d) + (sd > m.d + 9 ? 9 : 0); if (l < bm && a.f > sd + 3) { bm = l; b = q; } } if (b) { const s = this.safe || (this.safe = { mark: 'safe', hgt: 0 }), sd = b[1] - b[2] - 1; s.x = b[0]; s.z = -sd; s.y = m.W.h(s.x, s.z) + .3; L.unshift(s); } } }
  // ближайшее взятое задание ведёт к цели издалека, с именем и расстоянием
  track(L) {
    const m = this.m; let b = null, bm = 1e9; for (const k in m.Q) { const q = m.Q[k], c = CQ[k]; if (q.s !== 1 || !c.at) continue; const e = c.at(m, q); if (!e) continue; q.left = -e.z < m.d - 60; if (q.left) continue; const l = Math.hypot(e.x - m.P.x, e.z - m.P.z); if (l < bm) { bm = l; b = { x: e.x, y: e.y, z: e.z, hgt: e.hgt || 1.5, mark: 'go', nm: c.who ? c.who(m, q) : c.t, far: 1, e, k }; } }
    m.trackK = b && b.k; if (!b) return; const i = L.indexOf(b.e); if (i >= 0) L.splice(i, 1); L.unshift(b); if (L.length > 6) L.length = 6;
  }
  dispose() { this.ic.forEach(q => q.o.removeFromParent()); }
}
