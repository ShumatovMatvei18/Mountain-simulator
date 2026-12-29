'use strict';
// Кто летает навстречу парашютисту. У каждого: p — место, v — скорость, r — размер, near — на каком расстоянии считается «впритирку»
class FEnt {
  constructor(m, o = {}) { this.m = m; this.p = v3(); this.v = v3(); this.t = U.rand(0, 4); this.r = 1.2; this.nr = 9; this.min = 1e9; this.hot = 1; this.o = []; this.aim(o); }
  // место встречи: где игрок будет через T секунд, плюс небольшой промах
  aim(o) {
    const m = this.m, T = o.T ?? (m.open ? 6 : 4.2), V = m.V, k = Math.max(1, 58 / Math.max(8, V.length() * T)); this.T = T * k; const a = U.rand(0, U.TAU), d = o.off ?? U.rand(0, 7); this.meet = v3().copy(m.P).addScaledVector(V, this.T); this.meet.x += Math.cos(a) * d; this.meet.z += Math.sin(a) * d; const g = m.W.h(this.meet.x, this.meet.z) + (o.hi || 14); if (this.meet.y < g) this.meet.y = g; this.p.copy(this.meet); this.ov = v3(Math.cos(a) * d, U.rand(-.5, .5) * d, Math.sin(a) * d);
  }
  // пока далеко, подправляет курс: иначе после пике все встречные пролетали бы мимо
  steer(dt, t0) {
    const m = this.m; T1.subVectors(this.p, m.P); T2.subVectors(this.v, m.V); const q = T2.lengthSq(), t = -T1.dot(T2) / Math.max(1, q); if (t < t0 || t > 9 || q < 4) return; T3.copy(T2).multiplyScalar(t).add(T1); T4.copy(this.ov).addScaledVector(T2, -this.ov.dot(T2) / q).sub(T3); const l = T4.length(), k = Math.min(1, dt * 2.2, 30 * dt / Math.max(.01, l)); if (l < 170) this.p.addScaledVector(T4, k);
  }
  // лететь поперёк курса со скоростью s; side — с какой стороны
  cross(s, up = 0) { const m = this.m, S = Math.random() < .5 ? -1 : 1, a = m.yaw + S * U.rand(1.25, 1.9); this.S = S; this.v.set(Math.sin(a) * s, up, Math.cos(a) * s); this.p.copy(this.meet).addScaledVector(this.v, -this.T); this.yaw = a; return this; }
  add(o) { this.m.root.add(o); this.o.push(o); return o; }
  get dist() { return this.p.distanceTo(this.m.P); }
  hits() { return this.dist < this.r + .75; }
  step(dt) {
    this.t += dt; const m = this.m; if (this.hot && m.live && m.rag <= 0 && !m.over) this.steer(dt, this.good ? .7 : 1.3); this.p.addScaledVector(this.v, dt); this.move(dt); if (this.dead) return; const d = this.gap ? this.gap() : this.dist - this.r;
    if (this.hot && m.live) { if (m.inv <= 0 && this.hits()) { this.hot = 0; this.hit(); } else if (d < this.min) this.min = d; else if (d > this.min + 5 && this.min < this.nr) { this.hot = 0; this.passed(); } }
    if (this.p.y > m.P.y + (this.up || 70) || this.dist > 620 || m.over && this.dist > 200) this.gone();
  }
  move() { }
  passed() { this.m.close(this); if (this.say) this.say(); }
  hit() { this.m.bump(this); }
  gone() { this.dead = true; } dispose() { this.o.forEach(q => q.removeFromParent()); this.rigs && this.rigs.forEach(r => r.dispose()); }
}

// ── Птицы: клин гусей, ворона, орёл, сова ──
class FBirds extends FEnt {
  constructor(m, o) {
    super(m, o); const k = this.k = o.k || 'goose', n = o.n || (k === 'goose' ? 7 : 1); this.kind = 'bird'; this.nm = { goose: _t('Гуси'), crow: _t('Ворона'), eagle: _t('Орёл'), owl: _t('Сова') }[k]; this.S0 = k === 'eagle' ? 1.7 : k === 'crow' ? .95 : 1.25; this.r = .85 * this.S0; this.nr = 7; this.cross(k === 'eagle' ? 15 : 11); this.rigs = []; this.b = [];
    for (let i = 0; i < n; i++) { const S = i % 2 ? 1 : -1, j = Math.ceil(i / 2); const R = new Rig(FM.birdDef, FM.bird(k), m.root); R.scale = this.S0; this.rigs.push(R); this.b.push({ R, u: S * j * 2.5 * this.S0, w: -j * 2.2 * this.S0, ph: i * .7, p: v3(), v: v3(), off: 0 }); } this.fw = v3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); this.rt = v3(this.fw.z, 0, -this.fw.x);
  }
  move(dt) { const h = 1.3 * Math.sin(this.t * .8); for (const q of this.b) { if (q.loose) { q.v.y -= 2 * dt; q.p.addScaledVector(q.v, dt); q.sp += dt * 7; } else q.p.copy(this.p).addScaledVector(this.rt, q.u).addScaledVector(this.fw, q.w).setY(this.p.y + h + .3 * Math.sin(this.t * 2 + q.ph)); const R = q.R; R.pos.copy(q.p); R.q.setFromAxisAngle(UP, this.yaw + (q.loose ? q.sp : 0)); const gl = this.k === 'eagle' ? U.smooth(-.2, .5, Math.sin(this.t * .7)) : 0; FM.flap(R, this.t * (q.loose ? 24 : this.k === 'eagle' ? 5 : 8.5) + q.ph, q.loose ? 1.3 : 1, q.loose ? 0 : gl); R.update(); } }
  gap() { let d = 1e9; for (const q of this.b) d = Math.min(d, q.p.distanceTo(this.m.P) - this.r); return d; } hits() { return this.gap() < .75; }
  hit() { const m = this.m; for (const q of this.b) { q.loose = 1; q.sp = 0; T1.subVectors(q.p, m.P).normalize(); q.v.copy(m.V).multiplyScalar(.75).addScaledVector(T1, U.rand(6, 13)); q.v.y += 5; } this.v.copy(m.V).multiplyScalar(.7); const c = this.k === 'crow' ? 0x2c3038 : 0xf4efe4; for (let i = 0; i < 34; i++) FX.p.emit(m.P.x + U.rand(-1, 1), m.P.y + U.rand(-1, 1), m.P.z + U.rand(-1, 1), m.V.x * .6 + U.rand(-6, 6), m.V.y * .55 + U.rand(-4, 6), m.V.z * .6 + U.rand(-6, 6), { life: 1.8, s0: .2, s1: .12, cell: 1, a: 1, vr: 6, g: 1, drag: 1, c: col(c) }); m.bump(this, 'crash_bird'); m.later(.9, () => Snd.say('goo', this.k === 'goose' ? 'hit' : this.k === 'owl' ? 'owl' : 'hit', { prio: 2 })); this.up = 160; }
  say() { if (this.k === 'goose' && Math.random() < .6) Snd.say('goo', 'near', { prio: 1 }); }
}

// ── Пингвин на шариках ──
class FPeng extends FEnt {
  constructor(m, o) { super(m, o); this.kind = 'peng'; this.nm = _t('Пингвин'); this.r = 1.3; this.nr = 7; this.v.set(U.rand(-2, 2), 4.5, U.rand(-2, 2)); this.p.addScaledVector(this.v, -this.T); this.R = Beast.penguin(m.root, 1 + (Math.random() * 3 | 0)); this.R.scale = 2; this.rigs = [this.R]; this.B = this.add(mesh(FM.balloons(), { s: 1.5 })); this.lost = 0; }
  move(dt) { const R = this.R, m = this.m; if (this.lost) { this.v.y -= 9 * dt; this.v.y = Math.max(this.v.y, m.V.y * .9); this.sp += dt * 6; } R.pos.copy(this.p); R.q.setFromAxisAngle(UP, Math.atan2(m.P.x - this.p.x, m.P.z - this.p.z) + (this.sp || 0)); Beast.pengFlap(R, this.t, this.lost ? 1 : .35); R.update(); if (!this.lost) { this.B.position.copy(this.p).add(T1.set(0, .3, 0)); this.B.rotation.set(.1 * Math.sin(this.t * 1.7), this.t * .3, .12 * Math.sin(this.t * 1.2)); } }
  hits() { const P = this.m.P, y = U.clamp(P.y, this.p.y, this.p.y + 5); return Math.hypot(P.x - this.p.x, P.y - y, P.z - this.p.z) < this.r + .8; }
  hit() { this.lost = 1; this.sp = 0; this.B.visible = false; this.up = 120; const m = this.m, C = [FX.c.red, FX.c.gold, FX.c.blue, FX.c.pink, FX.c.green]; for (let i = 0; i < 30; i++) FX.p.emit(this.p.x + U.rand(-1, 1), this.p.y + U.rand(2, 5), this.p.z + U.rand(-1, 1), U.rand(-7, 7), m.V.y * .4 + U.rand(-4, 7), U.rand(-7, 7), { life: 1.2, s0: .2, s1: .05, cell: 1, a: 1, vr: 9, g: 6, c: U.pick(C) }); for (let i = 0; i < 4; i++) m.later(i * .09, () => Snd.sfx('pop', { p: 1 + i * .12 })); m.bump(this, 'crash_peng'); m.later(1, () => Snd.say('peng', 'fly_hit', { prio: 2 })); }
  say() { if (Math.random() < .7) Snd.say('peng', 'fly', { prio: 1 }); }
}

// ── Самолёт с пирожковой рекламой ──
class FPlane extends FEnt {
  constructor(m, o) { super(m, { off: U.rand(2, 9), ...o }); this.kind = 'plane'; this.nm = _t('Самолёт'); this.nr = 11; this.up = 110; this.cross(24); const g = this.add(new THREE.Group()); this.ad = FM.adPlane(); g.add(this.ad); this.g = g; }
  move(dt) { const g = this.g; g.position.copy(this.p); g.rotation.set(.04 * Math.sin(this.t), this.yaw, .1 * Math.sin(this.t * .9) + (this.wob || 0) * Math.sin(this.t * 14)); if (this.wob) this.wob *= 1 - dt; FM.adSpin(this.ad, this.t); if (Math.random() < .4) FX.p.emit(this.p.x, this.p.y - .3, this.p.z, 0, 0, 0, { life: 1.2, s0: .25, s1: .9, a: .3, c: FX.c.smoke }); }
  // ближайшее место: корпус, крылья или полотнище
  gap() { const q = this.g.worldToLocal(T4.copy(this.m.P)), cl = (x, a, b) => U.clamp(x, a, b), d = (x, y, z) => Math.hypot(q.x - x, q.y - y, q.z - z); return Math.min(d(0, cl(q.y, -1, 1), cl(q.z, -4, 2.4)), d(cl(q.x, -4.8, 4.8), 1.5, cl(q.z, -.3, 1.3)), d(0, cl(q.y, -2.45, 2.45), cl(q.z, -21.5, -7.5))) - .3; } hits() { return this.gap() < .7; }
  hit() { this.wob = .3; this.m.bump(this, 'crash_plane'); this.m.later(1, () => Snd.say('pil', 'hit', { prio: 2 })); } say() { Snd.say('pil', 'near', { prio: 1 }); }
}
// ── Большой лайнер: гудит, тянет белую полосу ──
class FLiner extends FEnt {
  constructor(m, o) { super(m, { off: U.rand(12, 18), T: m.open ? 7 : 5.2, ...o }); this.kind = 'plane'; this.nm = _t('Лайнер'); this.nr = 15; this.up = 160; this.cross(46); this.g = this.add(mesh(FM.liner())); this.g.rotation.y = this.yaw; Snd.sfx('avalanche', { v: .5, p: 1.3 }); }
  move(dt) { this.g.position.copy(this.p); this.g.updateMatrixWorld(); const f = 46 * dt; for (const S of [1, -1]) for (let i = 0; i < 2; i++) { T1.set(5.6 * S, -2, -2 - i * f * .5); this.g.localToWorld(T1); FX.p.emit(T1.x, T1.y, T1.z, 0, 0, 0, { life: 4, s0: 1.1, s1: 3.6, a: .55 }); } const d = this.dist; if (d < 90) Gfx.shake(.25 * (1 - d / 90)); }
  gap() { const q = this.g.worldToLocal(T4.copy(this.m.P)), cl = U.clamp, a = Math.abs(q.x); return Math.min(Math.hypot(q.x, q.y, q.z - cl(q.z, -17, 17)) - 2.1, Math.hypot(a - cl(a, 0, 16), q.y + .8, q.z - cl(q.z, 1 - a * .55, 3.6 - a * .55)) - .3, Math.hypot(q.x, q.y - cl(q.y, 0, 7), q.z - cl(q.z, -18, -13)) - .3); } hits() { return this.gap() < .7; }
  hit() { this.m.bump(this, 'crash_plane'); this.m.later(1, () => Snd.say('pil', 'liner', { prio: 2 })); }
}
// ── Вертолёт несёт корову; под винтом сильно дует вниз, рядом отталкивает ──
class FHeli extends FEnt {
  constructor(m, o) { super(m, { off: U.rand(3, 9), ...o }); this.kind = 'heli'; this.nm = _t('Вертолёт'); this.nr = 13; this.up = 90; this.cross(9); const g = this.g = this.add(new THREE.Group()); g.add(mesh(FM.heli())); this.ro = mesh(FM.rotor()); this.ro.position.y = 2.3; g.add(this.ro); this.tr = mesh(FM.prop(.75, 2, 0x3a4250)); this.tr.position.set(.2, 1.1, -6.1); this.tr.rotation.y = Math.PI / 2; g.add(this.tr); const q = new Geo(); for (const [x, z] of [[.6, .8], [-.6, .8], [.6, -.8], [-.6, -.8]]) q.rod([0, -1.5, 0], [x, -6.4, z], .03, .03, 0x3a4250, { seg: 4 }); q.rbox(.9, .1, 1.7, .04, 0xd8402b, { at: [0, -8.1, 0] }); g.add(mesh(q.build())); this.R = Beast.cow(m.root); this.R.scale = 1.25; this.rigs = [this.R]; }
  move(dt) { const g = this.g, m = this.m; g.position.copy(this.p); g.rotation.set(.12, this.yaw, .06 * Math.sin(this.t * 1.3) + (this.wob || 0) * Math.sin(this.t * 12), 'YXZ'); if (this.wob) this.wob *= 1 - dt; this.ro.rotation.y = this.t * 26; this.tr.rotation.x = this.t * 30; g.updateMatrixWorld(); T1.set(.4 * Math.sin(this.t * 1.1), -9.2, 0); g.localToWorld(T1); this.R.pos.copy(T1); this.R.q.setFromAxisAngle(UP, this.yaw + .5 * Math.sin(this.t * .7)); Beast.cowIdle(this.R, this.t, Math.max(0, Math.sin(this.t * .9))); this.R.update(); const d = this.dist, w = U.smooth(24, 8, d); if (w > 0 && m.live && !this.dead) { T1.subVectors(m.P, this.p).normalize(); m.V.addScaledVector(T1, w * 15 * dt); m.wob = Math.max(m.wob || 0, w * .6); if (!this.sd) { this.sd = 1; UI.pop(_t('Ветер от винта!'), 'bad', m.P); Snd.sfx('gust'); } } if (d < 90 && Math.random() < dt * 9) Snd.sfx('thump', { v: .25 * (1 - d / 90), p: 1.5 }); }
  gap() { const q = this.g.worldToLocal(T4.copy(this.m.P)), cl = U.clamp, r = Math.hypot(q.x, q.z); return Math.min(Math.hypot(q.x, q.y, q.z - cl(q.z, -6, .6)) - 1.4, Math.hypot(Math.max(0, r - 5.7), q.y - 2.3) - .15, Math.hypot(q.x, q.y + 7.8, q.z) - 1.5); } hits() { return this.gap() < .7; }
  hit() { this.wob = .4; Snd.sfx('moo'); this.m.bump(this, 'crash_heli'); this.m.later(1, () => Snd.say('pil', 'heli', { prio: 2 })); } say() { Snd.sfx('moo', { v: .7 }); Snd.say('pil', 'heli_near', { prio: 1 }); }
}
// ── Санта Клаус на козлах. Из мешка падают подарки ──
class FSanta extends FEnt {
  constructor(m, o) { super(m, { off: U.rand(3, 9), T: m.open ? 7 : 5, ...o }); this.kind = 'santa'; this.nm = _t('Санта Клаус'); this.nr = 13; this.up = 110; this.cross(17); const g = this.g = this.add(new THREE.Group()); g.add(mesh(FM.sleigh(), { s: 1.5 })); this.D = new Doll(Mdl.person('santa'), m.root, 1.5); this.rigs = [this.D]; this.G = [0, 1, 2, 3].map(i => { const R = Beast.goat(m.root); R.scale = 1.5; this.rigs.push(R); return R; }); const q = new Geo(); for (const S of [1, -1]) q.tube([[.7 * S, .6, 3], [1 * S, 1.2, 6], [1 * S, 1.3, 10.6]], () => .035, 0x8a4a2a, { segs: 14, seg: 5 }); q.sph(.1, 0xff4a30, { at: [.95, 1.62, 12.05], glo: 2 }); q.sph(.1, 0xff4a30, { at: [-.95, 1.62, 12.05], glo: 2 }); g.add(mesh(q.build())); this.gT = .4; this.n = 0; Snd.sfx('jingle'); if (!m.said.santa) { m.said.santa = 1; Snd.say('san', 'hi', { prio: 3 }); UI.banner(_t('Санта Клаус'), _t('Лови подарки, но в сани не врезайся')); } }
  move(dt) {
    const g = this.g, m = this.m, D = this.D; g.position.copy(this.p); g.rotation.set(.05 * Math.sin(this.t * 1.6), this.yaw, .07 * Math.sin(this.t * 1.1) + (this.wob || 0) * Math.sin(this.t * 13), 'YXZ'); if (this.wob) this.wob *= 1 - dt; g.updateMatrixWorld(); this.G.forEach((R, i) => { const S = i % 2 ? 1 : -1, z = i < 2 ? 6.6 : 10.6; T1.set(S * .95, -.1 + .25 * Math.sin(this.t * 7 + i * 1.3), z); g.localToWorld(T1); R.pos.copy(T1); R.q.copy(g.quaternion); Beast.goatRun(R, this.t * 11 + i, 0); R.update(); });
    T1.set(0, .1, -.15); g.localToWorld(T1); const dp = T2.subVectors(T1, D.pos).clone(); if (this.t0) for (const p of D.p) p.add(dp); else { this.t0 = 1; D.pos.copy(T1); D.q.copy(g.quaternion); D.snap(null); } D.pos.copy(T1); D.q.copy(g.quaternion); Pose.sit(D.pose, this.t); D.pose.hR.set(-.42 + .12 * Math.sin(this.t * 9), 1.05, .1); D.pose.hL.set(.24, .62, .5); D.pose.eR.set(-1, -.2, .1); D.face.mouth = Math.max(.1, Snd.mouth('san')); D.tick(dt); D.step(dt, null); if (Math.random() < .7) FX.p.emit(this.p.x + U.rand(-1, 1), this.p.y - .8, this.p.z + U.rand(-1, 1), 0, -1, 0, { life: 1.4, s0: .22, s1: .03, cell: 2, a: 1, vr: 5, c: Math.random() < .5 ? FX.c.gold : undefined });
    this.gT -= dt; if (this.gT <= 0 && this.n < 7 && this.dist < 190 && m.live) { this.gT = .75; this.n++; m.ents.push(new FGift(m, { at: this.p, i: this.n })); Snd.sfx('jingle', { v: .5 }); if (this.n === 2) Snd.say('san', 'gift', { prio: 1 }); }
  }
  gap() { const q = this.g.worldToLocal(T4.copy(this.m.P)); return Math.hypot(q.x, q.y - U.clamp(q.y, 0, 1.5), q.z - U.clamp(q.z, -2.4, 11.8)) - 1.3; } hits() { return this.gap() < .7; }
  hit() { this.wob = .4; this.m.bump(this, 'crash_santa'); this.m.later(.9, () => Snd.say('san', 'hit', { prio: 3 })); for (let i = 0; i < 3; i++) this.m.ents.push(new FGift(this.m, { at: this.p, i })); } say() { this.m.st.santa++; Snd.say('san', 'near', { prio: 2 }); }
}
// ── Подарок на своём парашютике ──
class FGift extends FEnt {
  constructor(m, o) { super(m, {}); this.kind = 'gift'; this.good = 1; this.nm = _t('Подарок'); this.r = 3; this.nr = -9; this.ov.multiplyScalar(.9); this.up = 60; this.p.copy(o.at).add(T1.set(U.rand(-2, 2), -3, U.rand(-2, 2))); T2.copy(m.P).addScaledVector(m.V, 2.6).sub(this.p); T2.y = 0; T2.multiplyScalar(1 / 2.6).clampLength(0, 17); this.v.set(T2.x + U.rand(-3, 3), m.open ? -3 : -13, T2.z + U.rand(-3, 3)); this.g = this.add(mesh(FM.gift(o.i), { s: 1.35 })); }
  move(dt) { this.v.x *= 1 - .3 * dt; this.v.z *= 1 - .3 * dt; this.g.position.copy(this.p); this.g.rotation.set(.18 * Math.sin(this.t * 3), this.t, .18 * Math.cos(this.t * 2.6)); if (Math.random() < .1) FX.p.emit(this.p.x + U.rand(-1, 1), this.p.y + U.rand(-1, 1), this.p.z, 0, 0, 0, { life: .6, s0: .2, s1: .04, cell: 2, c: FX.c.gold }); if (this.p.y < this.m.W.h(this.p.x, this.p.z) + 1) this.v.set(0, 0, 0); }
  hit() { const m = this.m; m.st.gift++; m.add(120, U.pick([_t('Подарок: носки'), _t('Подарок: ещё носки'), _t('Подарок: свитер с оленем'), _t('Подарок: пирожок'), _t('Подарок: шапка бабушки')])); if (m.st.gift % 3 === 0 && m.hp < 5) { m.hp++; UI.pop(_t('+1 сердце'), 'good', m.P); } Snd.sfx('coin'); Snd.sfx('jingle', { v: .6 }); FX.sparkle(m.P, FX.c.gold, 24); if (Math.random() < .5) Snd.say('par', 'gift', { prio: 1 }); this.gone(); }
}
// ── Падающая звезда: быстрая, наискосок, с хвостом ──
class FStar extends FEnt {
  constructor(m, o) { super(m, { off: U.rand(1, 8), T: m.open ? 4 : 3.2, ...o }); this.kind = 'star'; this.nm = _t('Звезда'); this.r = 1.5; this.nr = 9; this.up = -60; const a = m.yaw + U.rand(-2.4, 2.4), s = 34; this.v.set(Math.sin(a) * s, m.V.y - 26, Math.cos(a) * s); this.p.copy(this.meet).addScaledVector(this.v, -this.T); this.g = this.add(mesh(FM.star(U.pick([0xffd45a, 0xffb86a, 0xfff0b0])), { s: 1.5, cast: false })); Snd.sfx('whistle', { v: .4, p: 1.4 }); }
  step(dt) { this.up = this.m.P.y - this.p.y > 90 ? -1e9 : 1e9; super.step(dt); }
  move(dt) { this.g.position.copy(this.p); this.g.rotation.set(this.t * 3, this.t * 2, this.t * 5); for (let i = 0; i < 4; i++) FX.p.emit(this.p.x - this.v.x * dt * i / 4 + U.rand(-.4, .4), this.p.y - this.v.y * dt * i / 4 + U.rand(-.4, .4), this.p.z - this.v.z * dt * i / 4 + U.rand(-.4, .4), this.v.x * .15, this.v.y * .15, this.v.z * .15, { life: 1.1, s0: .75, s1: .08, cell: 2, a: 1, vr: 5, c: Math.random() < .6 ? FX.c.gold : FX.c.fire }); if (this.p.y < this.m.W.h(this.p.x, this.p.z)) { FX.stars(this.p, 24, 14, .8); Snd.sfx('boom', { v: .3 }); this.gone(); } }
  passed() { const m = this.m; m.st.star++; m.close(this); if (Math.random() < .6) Snd.say('par', 'wish', { prio: 2 }); }
  hit() { FX.stars(this.p, 40, 16, .8); this.m.bump(this, 'crash_star'); this.gone(); }
}
// ── Ракета из деревни: взлетает снизу и хлопает ──
class FRocket extends FEnt {
  constructor(m, o) { super(m, { off: U.rand(4, 10), T: 4.5, ...o }); this.kind = 'rocket'; this.nm = _t('Салют'); this.r = 1; this.nr = 10; this.up = 34; this.v.set(U.rand(-3, 3), 30, U.rand(-3, 3)); this.p.copy(this.meet).addScaledVector(this.v, -this.T); this.g = this.add(mesh(FM.rocket(), { s: 1.5 })); }
  move(dt) { this.g.position.copy(this.p); this.g.rotation.y = this.t * 6; for (let i = 0; i < 2; i++) FX.p.emit(this.p.x, this.p.y - 3, this.p.z, U.rand(-1, 1), -9, U.rand(-1, 1), { life: .8, s0: .4, s1: .05, cell: 2, a: 1, c: FX.c.fire }); if (this.p.y > this.m.P.y + 24) this.pop(); }
  pop() { if (this.dead) return; const c = U.pick([FX.c.gold, FX.c.red, FX.c.blue, FX.c.pink, FX.c.green]); for (let i = 0; i < 60; i++) { const y = 1 - 2 * i / 59, r = Math.sqrt(1 - y * y), a = i * 2.4; FX.p.emit(this.p.x, this.p.y, this.p.z, Math.cos(a) * r * 17, y * 17, Math.sin(a) * r * 17, { life: 1.8, s0: .8, s1: .1, cell: 2, g: 5, drag: 1, a: 1, vr: 4, c }); } Snd.sfx('boom', { v: .6, p: 1.3 }); Snd.sfx('pop'); this.gone(); }
  hit() { this.pop(); this.m.bump(this, 'crash_star'); }
}
// ── Обруч: пролетай насквозь ──
class FRing extends FEnt {
  constructor(m, o) { super(m, { off: o.off ?? 0, ...o }); this.kind = 'ring'; this.good = 1; this.nm = _t('Обруч'); if (o.at) this.p.copy(o.at); this.g = this.add(mesh(FM.ring(), { cast: false })); T1.copy(m.V).normalize(); this.ax = o.ax || T1.clone(); this.g.quaternion.setFromUnitVectors(T2.set(0, 0, 1), this.ax); this.q0 = this.g.quaternion.clone(); this.up = 45; this.last = null; }
  step(dt) { this.t += dt; const m = this.m; this.g.position.copy(this.p); this.g.quaternion.copy(this.q0).multiply(TQ.setFromAxisAngle(T1.set(0, 0, 1), this.t)); if (this.ok) { this.k += dt; this.g.scale.setScalar(1 + this.k * 3.5); if (this.k > .5) this.gone(); return; } const s = T1.subVectors(m.P, this.p).dot(this.ax); if (this.last != null && this.last < 0 && s >= 0 && m.live) { const d = T1.addScaledVector(this.ax, -s).length(); if (d < 4.9) { this.ok = 1; this.k = 0; m.st.ring++; m.ringRow = (m.ringRow || 0) + 1; m.add(60 + 20 * Math.min(6, m.ringRow), _t('Обруч') + (m.ringRow > 1 ? ' ×' + m.ringRow : '')); Snd.sfx('coin', { p: 1 + Math.min(8, m.ringRow) * .07 }); FX.sparkle(m.P, FX.c.gold, 26); } else m.ringRow = 0; } this.last = s; if (this.p.y > m.P.y + this.up || this.dist > 500) this.gone(); }
}
// ── Тёплый поток: под парашютом поднимает вверх ──
class FLift extends FEnt {
  constructor(m, o) { super(m, { off: 6, ...o }); this.kind = 'lift'; this.good = 1; this.nm = _t('Тёплый поток'); this.up = 130; this.p.y = Math.max(m.W.h(this.p.x, this.p.z), m.P.y - 130); this.hot = 0; }
  move(dt) { const m = this.m, P = m.P, d = Math.hypot(P.x - this.p.x, P.z - this.p.z), h = P.y - this.p.y; for (let i = 0; i < 3; i++) { const a = U.rand(0, 7), r = U.rand(3, 9), y = P.y + U.rand(-40, 24); FX.p.emit(this.p.x + Math.cos(a) * r, y, this.p.z + Math.sin(a) * r, -Math.sin(a) * 6, 13, Math.cos(a) * 6, { life: 1.5, s0: .28, s1: .1, cell: 2, a: .9, vr: 3, c: Math.random() < .5 ? FX.c.gold : FX.c.green }); } if (d < 11 && h > -20 && h < 170 && m.live && m.open) { m.V.y += 26 * dt; if (!this.in) { this.in = 1; m.st.lift++; m.add(80, _t('Тёплый поток')); Snd.sfx('gust', { p: 1.4 }); Snd.say('par', 'lift', { prio: 2 }); } } }
}
