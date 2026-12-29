'use strict';
// Обитатели лыжной трассы. У каждого: s — место на трассе, update(dt), dispose()
class SkiEnt {
  constructor(m, s, d) { this.m = m; this.s = s; this.t = U.rand(0, 5); this.x = m.W.cx(s) + (d || 0); this.z = -s; this.y = m.W.h(this.x, this.z); }
  get dx() { return this.m.P.x - this.x; } get dz() { return this.m.P.z - this.z; } get dist() { return Math.hypot(this.dx, this.dz); }
  // касается ли лыжник круга радиуса r
  touch(r, h = 1.7) { const m = this.m; return m.state === 'ski' && this.dist < r && m.P.y - this.y < h && m.P.y - this.y > -1.5; }
  gone() { this.dead = true; } dispose() { this.o && this.o.removeFromParent(); this.rig && this.rig.dispose(); this.doll && this.doll.dispose(); this.sgn && this.sgn.removeFromParent(); }
}

// Ворота слалома: между двумя флажками
class SkiGate extends SkiEnt {
  constructor(m, s, d, i) { super(m, s, d); this.i = i; this.w = 2.7; this.o = new THREE.Group(); const a = Math.atan(m.W.tan(s)); this.g = []; for (const S of [-1, 1]) { const g = mesh(Mdl.gate(i % 2 ? 0x2d6fae : 0xd8402b)), x = this.x + S * this.w; g.position.set(x, m.W.h(x, this.z) - .05, this.z); g.rotation.y = a * -1; this.o.add(g); this.g.push(g); } m.root.add(this.o); this.pz = m.P.z; }
  update(dt) {
    const m = this.m, P = m.P; if (!this.done && this.pz > this.z && P.z <= this.z) { this.done = 1; const d = Math.abs(P.x - this.x); if (m.state === 'ski' && d < this.w + .2) { m.gates++; m.gateRun++; const n = m.gateRun; m.add(25 * Math.min(n, 6), n > 1 ? _t('Ворота ×{0}', n) : _t('Ворота')); Snd.sfx('ding', { p: 1 + Math.min(n, 8) * .08 }); for (const g of this.g) FX.sparkle(T1.copy(g.position).setY(g.position.y + 1.6), i2c(this.i), 7); } else m.gateRun = 0; } this.pz = P.z;
    if (m.state === 'ski') for (const g of this.g) if (!g.hit && Math.hypot(P.x - g.position.x, P.z - g.position.z) < .8 && P.y - g.position.y < 1.8) { g.hit = 1; m.bits.add(g, g.position.clone(), g.quaternion, v3(m.V.x * .5 + U.rand(-3, 3), 6, m.V.z * .7), v3(7, 2, 3), .3, { life: 4 }); Snd.sfx('tick'); }
  }
}
const i2c = i => (i % 2 ? FX.c.blue : FX.c.red);

// Какао (плюс кости) и сыр (плюс стиль)
class SkiPick extends SkiEnt {
  constructor(m, s, d, k) { super(m, s, d); this.k = k; this.o = mesh(k === 'mug' ? Mdl.mug() : Mdl.cheese(), { s: k === 'mug' ? 1.9 : .85 }); m.root.add(this.o); }
  update(dt) {
    this.t += dt; const m = this.m, o = this.o; o.position.set(this.x, this.y + 1.05 + Math.sin(this.t * 3) * .12, this.z); o.rotation.set(this.k === 'mug' ? 0 : 1.2, this.t * 2, 0); if (Math.random() < .12) FX.p.emit(this.x + U.rand(-.4, .4), this.y + 1.2 + U.rand(-.3, .4), this.z, 0, this.k === 'mug' ? .8 : .1, 0, this.k === 'mug' ? { life: 1, s0: .1, s1: .35, a: .3 } : { life: .5, s0: .14, s1: .03, cell: 2, c: FX.c.gold });
    if (this.touch(1.5, 2.6)) { const p = T1.set(this.x, this.y + 1.1, this.z); if (this.k === 'mug') { const n = Math.min(25, 206 - m.bones); m.bones += n; UI.pop(n ? _t('+{0} костей. Какао!', n) : _t('Какао! Просто вкусно'), 'good', p); Snd.sfx('slurp'); FX.sparkle(p, FX.c.brown, 14); if (n) Snd.say('ski', 'cocoa', { prio: 1 }); } else { m.stats.cheese++; m.add(40, _t('Сыр')); Snd.sfx('coin'); FX.sparkle(p, FX.c.gold, 16); } this.gone(); }
  }
}

// Пингвин: стоит, переходит трассу, катится на пузе; от удара разлетается кеглей
class SkiPeng extends SkiEnt {
  constructor(m, s, d, mode, o = {}) { super(m, s, d); this.mode = mode; this.o2 = o; this.k = U.pick([0, 0, 1, 2, 3, 4]); this.rig = Beast.penguin(m.root, this.k); this.rig.scale = 1.35; this.r = .5; this.yaw = mode === 'walk' ? (o.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : U.rand(-.7, .7); this.ph = (o.conga || 0) * -.6; this.v = v3(); this.w = v3(); this.keep = 60; this.sp = mode === 'slide' ? 9 : o.sp || 0; }
  update(dt) {
    this.t += dt; const m = this.m, W = m.W, R = this.rig, near = this.dist;
    if (this.mode === 'fly') { this.v.y -= 14 * dt; this.x += this.v.x * dt; this.y += this.v.y * dt; this.z += this.v.z * dt; const h = W.h(this.x, this.z); this.ang += dt * 13; this.fl += dt; if (this.y < h) { this.y = h; if (this.v.y < -3) { Snd.sfx('squeak', { v: .5, p: U.rand(.9, 1.4) }); FX.poof(T1.set(this.x, h + .2, this.z), 7, 3, .3); } this.v.y *= -.45; this.v.x *= .75; this.v.z *= .75; if (this.fl > 1.4 && Math.abs(this.v.y) < 2.2) { this.mode = 'dizzy'; this.y = h; this.fl = 0; } } Beast.pengFlap(R, this.t); R.pos.set(this.x, this.y + .45, this.z); R.q.setFromAxisAngle(this.w, this.ang); T1.set(0, -.45, 0).applyQuaternion(R.q); R.pos.add(T1); this.s = -this.z; R.update(); return; }
    if (this.mode === 'dizzy') { this.fl += dt; Beast.pengIdle(R, this.t * 3); R.r.body.z = .22 * Math.sin(this.t * 7); FX.dizzy(R.at('head', 0, .72, 0, T3), this.t, .8); orient(R.q, this.yaw + this.t * .8, null); R.pos.set(this.x, this.y, this.z); R.update(); return; }
    if (this.mode === 'walk') { this.x += this.o2.dir * this.sp * dt; this.ph += dt * this.sp * 5.2; if (Math.abs(this.x - W.cx(this.s)) > W.wd(this.s) + 1) this.o2.dir *= -1; this.yaw = U.dampAng(this.yaw, this.o2.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 5, dt); this.y = W.h(this.x, this.z); Beast.pengWalk(R, this.ph); if (this.o2.conga != null) { R.r.wl.z = .2; R.r.wr.z = -.2; R.r.wl.x = -1.2; R.r.wr.x = -1.2; R.p.body.y += .1 * Math.abs(Math.sin(this.t * 7)); } }
    else if (this.mode === 'slide') { const go = m.P.z - this.z < 85; if (go) { this.s += this.sp * dt; this.z = -this.s; this.x += (W.tan(this.s) * this.sp + Math.sin(this.t * 1.4) * 1.6) * dt; } this.y = W.h(this.x, this.z); W.n(this.x, this.z, Tn); Beast.pengSlide(R, this.t); orient(R.q, Math.PI - Math.atan(W.tan(this.s)), Tn); R.q.multiply(TQ.setFromAxisAngle(T1.set(1, 0, 0), 1.42)); R.pos.set(this.x, this.y + .16, this.z); R.update(); if (go && Math.random() < .3) FX.p.emit(this.x, this.y + .1, this.z + .4, 0, 1, 2, { life: .5, s0: .1, s1: .5, a: .5, g: 3 }); this.hit(); return; }
    else Beast.pengIdle(R, this.t);
    const pn = m.state === 'ski' && near < 13 && m.P.z > this.z - 1; if (pn && this.mode !== 'conga') { Beast.pengFlap(R, this.t, 1); this.yaw = U.dampAng(this.yaw, Math.atan2(this.dx, this.dz), 6, dt); if (near < 6) { const S = this.dx > 0 ? -1 : 1; this.x += S * 1.5 * dt; this.y = W.h(this.x, this.z); R.p.body.y = .2 * Math.abs(Math.sin(this.t * 14)); } if (!this.eek) { this.eek = 1; if (Math.random() < .3) Snd.say('peng', 'fear', { prio: 0 }); } }
    W.n(this.x, this.z, Tn); orient(R.q, this.yaw, Tn, .4); R.pos.set(this.x, this.y, this.z); R.update(); this.hit();
  }
  hit() { const m = this.m; if (this.touch(.95, 1.2) && m.inv <= 0) { const sp = Math.hypot(m.V.x, m.V.z); m.style = Math.max(0, m.style - 50); m.hurt(4); m.V.multiplyScalar(.93); this.bowl(sp); } else if (!this.nm && m.state === 'ski' && this.dist < 2.3 && m.P.z < this.z && this.mode !== 'fly') { this.nm = 1; if (!m.nmT || m.t - m.nmT > 2) { m.nmT = m.t; m.stats.near++; m.add(20, _t('Впритирку')); } } }
  bowl(sp) { if (this.mode === 'fly') return; this.mode = 'fly'; this.fl = 0; this.ang = 0; const m = this.m, V = m.state === 'ball' ? m.ballV : m.V; this.y = Math.max(this.y, m.W.h(this.x, this.z)); this.v.set(V.x * .75 + U.rand(-4, 4), 6 + Math.min(sp, 25) * .2, V.z * .9 + U.rand(-3, 2)); this.w.set(U.rand(-1, 1), U.rand(-.4, .4), U.rand(-1, 1)).normalize(); FX.poof(T1.set(this.x, this.y + .5, this.z), 9, 4, .35); FX.p.burst(T1, 7, 3, { life: 1.4, s0: .06, s1: .05, cell: 1, g: 2.5, drag: 2, c: FX.c.grey, vr: 8 }); Snd.sfx('pin'); Snd.sfx('squeak', { p: U.rand(.9, 1.3) }); this.bowl = null; m.offend(1); }
}
// Пляж: шезлонг, зонтик, ведёрко
class SkiBeach extends SkiEnt {
  constructor(m, s, d) { super(m, s, d); this.o = mesh(SkiBeach.geo(U.pick([0xe8432b, 0x1f8f8a, 0xf2b134]))); this.o.position.set(this.x, this.y - .05, this.z); this.o.rotation.y = U.rand(-.5, .5); m.root.add(this.o); this.rig = Beast.penguin(m.root, 1); this.rig.scale = 1.35; }
  static geo(c) { return Mdl.geo('beach' + c, () => { const g = new Geo(), w = 0xfdf6e6, st = v => (Math.floor((Math.atan2(v.z, v.x) + 9) / (U.TAU / 10)) % 2 ? w : c); g.rod([-.9, 0, -.2], [-.72, 2.3, -.1], .035, .03, 0xe9dcc0, { seg: 8 }); g.lathe([[1.5, -.42], [1.1, -.16], [.6, 0], [.001, .08]], st, { at: [-.72, 2.28, -.1], r: [.1, 0, -.12], seg: 30 }); g.sph(.05, c, { at: [-.71, 2.4, -.1] }); g.rbox(.72, .07, 1.0, .03, (v) => (Math.floor(v.z * 6 + 50) % 2 ? w : c), { at: [.3, .34, .35] }); g.rbox(.72, .07, .9, .03, (v) => (Math.floor(v.y * 7 + 50) % 2 ? w : c), { at: [.3, .62, -.4], r: [-.85, 0, 0] }); for (const x of [0, .6]) for (const z of [-.1, .8]) g.rod([x, 0, z], [x, .34, z], .025, .025, 0xb98a56, { seg: 6 }); g.cyl(.17, .13, .26, 0xf2b134, { at: [-.55, .13, .7], seg: 16 }); g.tor(.16, .015, w, { at: [-.55, .26, .7], arc: Math.PI, r: [0, .4, 0] }); g.sph(.2, (v) => (Math.floor((Math.atan2(v.x, v.z) + 9) / (U.TAU / 6)) % 2 ? w : 0x2d6fae), { at: [1.05, .2, .8], seg: 16, glo: .3 }); g.cyl(.05, .035, .2, 0xffc93a, { at: [.85, .5, -.05], glo: .5 }); g.rod([.85, .56, -.05], [.92, .75, -.08], .008, .008, c, { seg: 5 }); return g.build(); }); }
  update(dt) {
    this.t += dt; const m = this.m, R = this.rig; if (this.off) return; Beast.pengIdle(R, this.t); R.r.body.set(-.8, 0, 0); R.r.head.set(.5, .3 * Math.sin(this.t), 0); R.pos.copy(T1.set(.3, .5, .1).applyEuler(this.o.rotation)).add(this.o.position); R.q.setFromEuler(this.o.rotation); R.update();
    if (this.touch(1.25, 1.5) && m.inv <= 0) { this.off = 1; m.bits.add(this.o, this.o.position.clone(), this.o.quaternion, v3(m.V.x * .7, 8, m.V.z * .7), v3(3, 4, 2), .5, { life: 6 }); R.dispose(); this.rig = null; const p = new SkiPeng(m, this.s, 0, 'stand'); p.x = this.x; p.z = this.z; m.ents.push(p); p.bowl(12); Snd.sfx('crack'); m.hurt(5); m.V.multiplyScalar(.8); Snd.say('peng', 'beach', { prio: 2 }); }
  }
}

// Снеговик: можно снести ради удовольствия
class SkiSnowman extends SkiEnt {
  constructor(m, s, d) { super(m, s, d); this.o = mesh(Mdl.snowman()); this.o.position.set(this.x, this.y - .08, this.z); this.o.rotation.y = U.rand(-.6, .6); m.root.add(this.o); }
  bowl() { const m = this.m, p = T1.set(this.x, this.y + 1, this.z); FX.poof(p, 26, 6, .8); FX.chunks(p, 16, 7, .22); Snd.sfx('burst', { v: .7 }); this.gone(); }
  update() { const m = this.m; if (this.touch(1, 1.9)) { m.add(30, _t('Снеговик против')); m.V.multiplyScalar(.9); if (Math.random() < .5) Snd.say('ski', 'snowman', { prio: 0 }); this.bowl(); } }
}

// Новичок: едет плугом поперёк трассы и машет руками
class SkiNovice extends SkiEnt {
  constructor(m, s, d) { super(m, s, d); this.doll = new Doll(Mdl.person('novice'), m.root); this.doll.attach('sL', Mdl.ski(0xf2b134, 0xd8402b, 1), B.foL); this.doll.attach('sR', Mdl.ski(0xf2b134, 0xd8402b, -1), B.foR); this.dir = U.pick([-1, 1]); this.sp = 5; this.keep = 60; this.yaw = this.dir * .9; this.r = .7; }
  bowl(sp) { const D = this.doll, m = this.m, V = m.state === 'ball' ? m.ballV : m.V; D.limp = 1; D.face.mouth = 1.2; D.spinAxis(1, 0, 0).fling(V.x * .7, 6, V.z * .8, 7); for (const k of ['sL', 'sR']) m.bits.tear(D, k, v3(U.rand(-5, 5), 7, V.z * .5), 10); this.off = 1; this.bowl = null; Snd.say('tour', 'fall', { prio: 1 }); Snd.sfx('thump'); FX.poof(D.center, 14, 5, .6); }
  update(dt) {
    this.t += dt; const m = this.m, W = m.W, D = this.doll; if (this.off) { D.step(dt, m.world); this.s = -D.center.z; return; } const go = m.P.z - this.z < 75; if (go) { const d = this.x - W.cx(this.s); if (Math.abs(d) > W.wd(this.s) * .62 && d * this.dir > 0) this.dir *= -1; this.yaw = U.damp(this.yaw, this.dir * .95 + Math.atan(W.tan(this.s)), 1.7, dt); this.x += Math.sin(this.yaw) * this.sp * dt; this.s += Math.cos(this.yaw) * this.sp * dt; this.z = -this.s; } const g = W.gapAt(this.x, this.s, 6); if (g) { this.s = g.s + g.w + 8; this.z = -this.s; } this.y = W.h(this.x, this.z); W.n(this.x, this.z, Tn); D.pos.set(this.x, this.y, this.z); orient(D.q, Math.PI - this.yaw, Tn); Pose.ski(D.pose, this.t, { plow: 1, lean: .3 * Math.sin(this.t * 3) }); D.pose.hL.set(.6, 1.35 + .25 * Math.sin(this.t * 9), .1); D.pose.hR.set(-.6, 1.35 - .25 * Math.sin(this.t * 8), .1); D.pose.tor.x = .15 + .2 * Math.sin(this.t * 4); D.face.mouth = .8; D.tick(dt); D.step(dt, m.world);
    if (go && !this.cry && this.dist < 40) { this.cry = 1; Snd.say('tour', 'novice', { prio: 1 }); } if (this.touch(1.05) && m.inv <= 0) { this.bowl(10); m.crash('novice'); }
  }
}

// Козёл: копытом — и на таран поперёк трассы
class SkiGoat extends SkiEnt {
  constructor(m, s, d) { super(m, s, d); this.rig = Beast.goat(m.root); this.rig.scale = 1.25; this.S = d > 0 ? -1 : 1; this.mode = 'idle'; this.ph = 0; this.sp = 0; this.yaw = this.S * Math.PI / 2; this.keep = 50; }
  update(dt) {
    this.t += dt; const m = this.m, W = m.W, R = this.rig, gap = m.P.z - this.z, pv = Math.max(8, -m.V.z); if (this.mode === 'idle') { Beast.goatIdle(R, this.t); if (gap < pv * 1.9 + 4 && gap > 0 && m.state === 'ski') { this.mode = 'charge'; Snd.say('goat', 'ram', { prio: 2 }); Snd.sfx('goat'); } } else { this.sp = U.damp(this.sp, this.mode === 'charge' ? 11.5 : 5, 4, dt); this.ph += dt * this.sp * 1.7; this.x += Math.sin(this.yaw) * this.sp * dt; const zt = m.P.z + m.V.z * U.clamp(gap / pv) * .2; if (this.mode === 'charge') this.z = U.damp(this.z, U.clamp(zt, this.z - 6, this.z + 6), .5, dt); this.s = -this.z; Beast.goatRun(R, this.ph, this.mode === 'charge' ? 1 : .2); if (Math.random() < .5) FX.p.emit(this.x, this.y + .2, this.z, 0, 1.5, 0, { life: .6, s0: .15, s1: .6, a: .6, g: 3 }); if (Math.abs(this.x - W.cx(this.s)) > W.wd(this.s) + 9 && (this.x - W.cx(this.s)) * this.S > 0) this.gone(); if (gap < -4 && this.mode === 'charge') this.mode = 'away'; }
    this.y = W.h(this.x, this.z); W.n(this.x, this.z, Tn); orient(R.q, this.yaw, Tn, .7); R.pos.set(this.x, this.y, this.z); R.update(); if (this.touch(1.25, 1.4) && m.inv <= 0 && this.mode !== 'away') { this.mode = 'away'; Snd.sfx('bonk'); m.V.x += this.S * 9; m.V.z *= .8; Snd.say('goat', 'hit', { prio: 2 }); m.crash('goat', { v: .9, up: 5 }); }
  }
}

// Корова: батут. Прыгнул сверху — полетел выше
class SkiCow extends SkiEnt {
  constructor(m, s, d) { super(m, s, d); this.rig = Beast.cow(m.root); this.rig.scale = 1.15; this.yaw = U.pick([-1.4, 1.5, 1.8, -1.7]); this.sq = 0; this.sv = 0; this.keep = 40; this.moo = 0; }
  update(dt) {
    this.t += dt; const m = this.m, R = this.rig, W = m.W; Beast.cowIdle(R, this.t, this.moo); this.moo = Math.max(0, this.moo - dt * .7); this.sv += (-this.sq * 260 - this.sv * 11) * dt; this.sq += this.sv * dt; W.n(this.x, this.z, Tn); orient(R.q, this.yaw, Tn, .7); R.pos.set(this.x, this.y, this.z); const k = U.clamp(1 + this.sq, .4, 1.6); R.s.body.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); R.update();
    if (m.state !== 'ski' || this.dist > 2.1 || this.cd > this.t) return; const h = m.P.y - this.y; if (h < 3.3 && h > -1) { this.cd = this.t + 1.2; this.sv = -9; this.moo = 1; Snd.sfx('moo'); Snd.sfx('boing'); m.stats.cow++; m.vy = m.air && h > 1 ? 13.5 : 10.5; m.V.multiplyScalar(.96); if (!m.air) m.takeoff(false); m.P.y = Math.max(m.P.y, this.y + 1.7); m.airY = m.P.y; m.chain(100, _t('Коровий батут')); if (Math.random() < .6) Snd.say('cow', 'bounce', { prio: 2 }); FX.stars(T1.set(this.x, this.y + 2, this.z), 8, 5); }
  }
}

// Йети кидается снежками с края трассы
class SkiYeti extends SkiEnt {
  constructor(m, s, d) { super(m, s, d); this.rig = Beast.yeti(m.root); this.rig.scale = 1.1; this.th = 0; this.cd = U.rand(.2, .8); this.balls = []; this.keep = 60; this.n = 0; }
  update(dt) {
    this.t += dt; const m = this.m, R = this.rig, g = m.P.z - this.z; this.cd -= dt; if (m.state === 'ski' && g < 72 && g > 7 && this.cd < 0 && !this.wind) { this.wind = .001; if (!this.n++) Snd.say('yeti', 'throw', { prio: 1 }); }
    if (this.wind) { this.wind += dt * 2.6; if (this.wind > 1) { this.wind = 0; this.th = 1; this.cd = 1.15; const a = R.at('ar2', -.8, 1.1, .5, v3()), T = U.clamp(Math.hypot(this.dx, this.dz) / 23, .35, 2.2), tx = m.P.x + m.V.x * T + U.rand(-1.7, 1.7), tz = m.P.z + m.V.z * T + U.rand(-1.5, 1.5), ty = m.W.h(tx, tz) + .8; const b = mesh(Geo.cache('snb', () => { const q = new Geo().sph(.42, 0xf4f8fd, { seg: 14 }).build(); return q; })); m.root.add(b); this.balls.push({ b, p: a, v: v3((tx - a.x) / T, (ty - a.y) / T + 4.9 * T, (tz - a.z) / T), t: 0 }); Snd.sfx('throw'); } } this.th = Math.max(0, this.th - dt * 2.4);
    Beast.yeti_(R, this.t, { wind: this.wind || 0, throw: this.th, talk: this.n === 1 ? .6 : 0 }); this.y = m.W.h(this.x, this.z); orient(R.q, Math.atan2(this.dx, this.dz), null); R.pos.set(this.x, this.y - .1, this.z); R.update();
    for (const q of this.balls.slice()) { q.t += dt; q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); q.b.position.copy(q.p); q.b.rotation.x += dt * 9; if (Math.random() < .4) FX.p.emit(q.p.x, q.p.y, q.p.z, 0, 0, 0, { life: .5, s0: .14, s1: .4, a: .4 }); const hit = m.state === 'ski' && m.inv <= 0 && T1.set(m.P.x, m.P.y + .9, m.P.z).distanceTo(q.p) < 1.15; if (hit || q.p.y < m.W.h(q.p.x, q.p.z) + .2) { FX.poof(q.p, 14, 4, .5); FX.chunks(q.p, 7, 5, .12); Snd.sfx('splat', { v: hit ? 1 : U.clamp(1 - this.dist / 60, .1, .5) }); q.b.removeFromParent(); this.balls.splice(this.balls.indexOf(q), 1); if (hit) { m.hurt(6); Gfx.fx.flash = .55; m.V.multiplyScalar(.82); m.yaw += U.rand(-.4, .4); if (Math.random() < .6) Snd.say('yeti', 'hit', { prio: 1 }); } } }
  }
  dispose() { super.dispose(); this.balls.forEach(q => q.b.removeFromParent()); }
}

// Берлога. Провалился — обнимашки; проехал рядом с шумом — погоня
class SkiDen extends SkiEnt {
  constructor(m, s, d, wake) { super(m, s, d); this.o = mesh(Mdl.den()); this.o.position.set(this.x, this.y - .25, this.z); m.W.n(this.x, this.z, Tn); orient(this.o.quaternion, 0, Tn, .6); m.root.add(this.o); this.wk = wake; this.keep = 70; this.bear = { rig: Beast.bear(m.root), mode: 'sleep', pos: v3(this.x, this.y - .1, this.z - .3), yaw: 0, t: 0, shakeX: 0 }; this.zz = 0; }
  wake() { this.awake = 1; }
  update(dt) {
    this.t += dt; const m = this.m, b = this.bear, R = b.rig; if (b.mode === 'sleep') { Beast.bearSleep(R, this.t); R.vis = this.dist < 90; if ((this.zz -= dt) < 0 && !this.awake) { this.zz = 1.1; FX.p.emit(this.x + .5, this.y + 1.6, this.z + 2, .3, .8, .3, { life: 1.6, s0: .1, s1: .32, cell: 3, a: .5 }); if (this.dist < 34 && this.dz > 0) Snd.sfx('snore', { v: U.clamp(1 - this.dist / 36) * .8 }); } }
    else if (b.mode === 'hug') Beast.bearStand(R, this.t, { hug: 1, roar: .7 + .3 * Math.sin(this.t * 14), kind: 1 }); else if (b.mode === 'slap') { b.slapT += dt; Beast.bearStand(R, this.t, { slap: Math.max(0, 1 - b.slapT * 3), roar: Math.max(0, 1 - b.slapT) }); } R.pos.copy(b.pos); R.pos.x += b.shakeX * .15; if (b.mode === 'sleep') { R.pos.y = this.y - .05; } R.q.setFromAxisAngle(UP, b.yaw + b.shakeX * .3); R.update();
    if (m.state === 'ski' && !this.leave && this.dist < 2.7 && m.inv <= 0 && m.P.y - this.y < 2.2) return m.startScene('den', this); if (this.wk && !this.awake && m.state === 'ski' && m.P.z < this.z - 5 && this.dist < 26) { this.awake = 1; if (m.startChase('bear', this.x, this.s)) { R.vis = false; b.mode = 'gone'; b.pos.y -= 50; Snd.sfx('roar'); Snd.say('bear', 'wake2', { prio: 3 }); FX.poof(T1.set(this.x, this.y + 1, this.z + 2), 18, 6, .8); } }
  }
  dispose() { super.dispose(); this.bear.rig.dispose(); }
}

// Бабушка Зина: обгоняет всех без палок
class SkiGranny extends SkiEnt {
  constructor(m, s) { super(m, s, m.W.safe(s)); const D = this.doll = new Doll(Mdl.person('granny'), m.root); D.attach('sL', Mdl.ski(0x8a5a34, 0xf6ecd8, 1), B.foL); D.attach('sR', Mdl.ski(0x8a5a34, 0xf6ecd8, -1), B.foR); this.sp = 26; this.keep = 90; this.off = 2.6; this.scarf = new Ribbon(m.root, 0xf2b134, 9, .14, .08, 0xf6ecd8); this.life = 0; }
  update(dt) {
    this.t += dt; this.life += dt; const m = this.m, W = m.W, D = this.doll, gap = this.s - m.s, pv = Math.hypot(m.V.x, m.V.z); if (gap > -14 && !this.cry) { this.cry = 1; Snd.sfx('bell'); Snd.say('gran', 'pass', { prio: 3 }); } this.sp = U.damp(this.sp, gap > 34 ? pv + 15 : gap > 8 ? pv + 4.5 : pv + 9, 2, dt); this.s += this.sp * dt; const g = W.gapAt(W.cx(this.s), this.s, 3); if (g) this.jump = .6; this.jump = Math.max(0, (this.jump || 0) - dt); this.off = U.damp(this.off, 3.4 * Math.sin(this.t * .5), 1, dt); const x = W.cx(this.s) + W.safe(this.s) + 3.2; this.vx = (x - this.x) / dt; this.x = U.damp(this.x, x, 4, dt); this.z = -this.s; const h = W.h(this.x, this.z), gy = g ? W.yb(this.s) + 2.4 : h; this.y = this.y == null ? h : Math.max(gy, U.damp(this.y, gy, 9, dt)); W.n(this.x, this.z, Tn); D.pos.set(this.x, this.y, this.z); orient(D.q, Math.PI - Math.atan(W.tan(this.s)), g ? null : Tn);
    const l = Math.sin(this.t * 1.7); Pose.ski(D.pose, this.t, { tuck: .55, lean: l * .5 }); if (gap > -3 && gap < 26 && this.life > 1) { D.pose.hR.set(-.42 + .12 * Math.sin(this.t * 10), 1.72, .1); D.pose.head.y = .9; } D.face.mouth = this.cry && this.life < 5 ? .3 + .4 * Math.abs(Math.sin(this.t * 11)) : 0; D.tick(dt); D.step(dt, m.world); this.scarf.update(Math.min(dt, .033), D.at(B.che, .06, 1.33, -.1, v3()), v3(0, .4, this.sp * .5), v3(1, 0, 0), W.h.bind(W)); if (Math.random() < .8) FX.p.emit(this.x, this.y + .1, this.z + .4, l * 2, 2, -this.sp * .3, { life: .8, s0: .15, s1: .8, a: .6, g: 4 }); if (gap > 230 || this.life > 16) this.gone();
  }
  dispose() { super.dispose(); this.scarf.mesh.removeFromParent(); this.scarf.g.dispose(); }
}
