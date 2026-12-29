'use strict';
// Режим «Альпинист»: залезть на вершину, пока гора против. Герой, камера, правила; задания и беды — в climb-ents.js
Pose.jump = function (P, t) { this.base(P); const s = Math.sin(t * 12); P.pel.y = .9; P.tor.x = .16; P.fL.set(.13, .42, .24); P.fR.set(-.13, .24, -.2); P.ftL.x = -.3; P.ftR.x = .5; P.hL.set(.5, 1.36 + .06 * s, .12); P.hR.set(-.5, 1.3 - .06 * s, .16); P.eL.set(1, -.3, -.3); P.eR.set(-1, -.3, -.3); P.head.x = -.1; return P; };
// упёрся ледорубом в землю
Pose.brace = function (P, t, w = 0) { this.base(P); const s = Math.sin(t * 15) * w; P.pel.set(.02 * s, .56, -.2 - .06 * w); P.tor.set(.62, 0, .05 * s); P.head.set(-.5, .15 * s, 0); P.hL.set(.05, .56, .42); P.hR.set(-.05, .66, .42); P.fL.set(.17, .12, .16); P.fR.set(-.16, .13, -.46); P.ftR.x = .7; P.eL.set(1, .2, -.2); P.eR.set(-1, .2, -.2); return P; };
Pose.haul = function (P, ph, run) { this.walk(P, ph, run); P.hL.set(.24, 1.12, .36); P.hR.set(-.24, 1.12, .36); P.eL.set(1, -.7, 0); P.eR.set(-1, -.7, 0); P.tor.x = -.04; return P; };

class ClimbMode {
  constructor(map = 'climb') {
    this.map = map; setClimb(map); this.cold = 0; this.storm = 0;
    this.root = new THREE.Group(); Gfx.scene.add(this.root); this.t = this.time = 0; this.state = 'intro'; this.stT = 0; this.ents = []; this.timers = []; this.said = {}; this.slowT = 0;
    this.hp = this.hpMax = 5; this.sta = 100; this.inv = 0; this.res = 0; this.falls = 0; this.have = {}; this.Q = {}; this.P = v3(.6, 0, 7); this.V = v3(); this.N = v3(0, 1, 0); this.yaw = Math.PI; this.air = 0; this.ph = 0; this.dash = 0; this.glide = 0; this.hold = 0; this.zoneI = -1; this.fire = null; this.maxY = 0; this.rec = 0; this.mixT = 0; this.shakeT = 0;
    this.Tu = v3(0, 1, 0); this.Tr = v3(1, 0, 0); this.dq = new Q4(); this.w = v3(); this.wd = v3(1, 0, 0); this.wp = 0; this.wk = 0; this.gust = null; this.windT = 0; this.stats = { near: 0, pick: 0 };
  }
  later(t, f) { this.timers.push([this.t + t, f]); }
  get d() { return -this.P.z; }
  get live() { return this.state === 'walk' || this.state === 'climb' || this.state === 'air' || this.state === 'rag' || this.state === 'lie' || this.state === 'froz' || this.state === 'fly'; }

  async build(prog) {
    const root = this.root, W = this.W = this.map === 'north' ? new NorthWorld(root) : new ClimbWorld(root); Gfx.fogK = 1; Gfx.fogH = .6; Gfx.env('morning'); Gfx.u.uFog.value.z = 0; FX.init(root, [700, 1300, 2000][Gfx.quality]);
    this.world = { h: (x, z) => W.h(x, z), n: (x, z, o) => W.n(x, z, o), hit: (p, r, v) => !!W.push(p, r, v) }; await W.build(p => prog(p * .82)); this.bits = new Bits(root, this.world, 70); this.mkPlayer(); await prog(.86); this.map === 'north' ? NorthPlan(this) : ClimbPlan(this); await prog(.95);
    const P = this.P; P.y = W.ground(P.x, P.z); this.cam = { p: v3(), l: v3(), yaw: 0, pit: .2, dist: 6.4, hold: 0, f: 58, r: 6.4 }; this.place(0); this.D.snap(this.world); this.ents.forEach(e => e.step(.016)); this.cut = 1; this.frame(.016);
  }
  mkPlayer() {
    const D = this.D = MyFace.apply(new Doll(Mdl.person('climber'), this.root), 'climb'); D.grav = 15; D.attach('axL', Mdl.axe(1), B.haL); D.attach('axR', Mdl.axe(-1), B.haR); this.axes(false); this.scarf = new Ribbon(this.root, 0xd8402b, 9, .12, .07, 0xf6ecd8); this.um = mesh(CM.umb(), { s: 1.3 }); this.um.visible = false; this.root.add(this.um); this.tp = newPose(); this.tr = [0, 1].map(() => new Trail(this.root, 260, .075, 0x8fa9c8, .5)); this.umK = 0;
  }
  axes(on) { if (this.axOn === on) return; this.axOn = on; for (const k of ['axL', 'axR']) this.D.att[k].mesh.visible = on && this.D.vis; }

  // ── Шаг мира ──
  step(dt) {
    this.t += dt; this.stT += dt; if (this.live || this.state === 'talk') this.time += dt; if (this.inv > 0) this.inv -= dt; if (this.shakeT > 0) this.shakeT -= dt;
    for (let i = this.timers.length - 1; i >= 0; i--) if (this.t >= this.timers[i][0]) { const f = this.timers.splice(i, 1)[0][1]; f(); }
    this.D.tick(dt); this.upWind(dt); this.near = null; if (this.live) this.common(dt); this['st_' + this.state](dt); for (const e of this.ents) if (!e.dead) e.step(dt); if (this.ents.some(e => e.dead)) { this.ents.filter(e => e.dead).forEach(e => e.dispose()); this.ents = this.ents.filter(e => !e.dead); } this.bits.update(dt); this.zones();
  }
  set(s) { this.state = s; this.stT = 0; this.mixT = .28; }
  // то, что происходит в любом состоянии игрока
  common(dt) {
    const s = this.state; if (Input.was('spec')) this.drink(); this.hold = Input.down('hold') && (s === 'walk' || s === 'climb') && !this.carry && this.sta > 0 && !(this.rec > .3) ? U.damp(this.hold, 1, 16, dt) : U.damp(this.hold, 0, 18, dt); if (this.hold > .5) this.sta -= dt * (1.1 + this.wp * 6 + (this.swept ? 9 : 0)); else if (s === 'walk' && !(this.wp > .4)) this.sta = Math.min(100, this.sta + dt * (this.carry ? 14 : 34)); else if (s === 'rag' || s === 'lie' || s === 'froz') this.sta = Math.min(100, this.sta + dt * 16); if (this.sta <= 0) { this.sta = 0; if (this.hold > .5) this.hold = 0; } this.low = this.sta < 26; if (this.P.y > this.maxY) this.maxY = this.P.y; this.prompt(dt);
  }
  // куда хочет игрок: направление в мире с учётом камеры
  wish() { const x = Input.x, y = Input.y, l = Math.hypot(x, y), w = this.w; if (l < .06 || this.hold > .4) return w.set(0, 0, 0); const k = Math.min(1, l) / l, c = this.cam.yaw, s = Math.sin(c), q = Math.cos(c); return w.set((-s * y + q * x) * k, 0, (-q * y - s * x) * k); }

  // ── Пешком ──
  st_walk(dt) {
    const W = this.W, P = this.P, V = this.V, N = this.N, D = this.D; if (this.rec > 0) { this.rec -= dt * 1.5; D.limp = Math.max(0, Math.min(.97, this.rec)); } const w = this.wish(); W.n(P.x, P.z, N, .85); const pl = W.platAt(P.x, P.z, P.y + .5); this.onPl = pl && pl[1]; let l = w.length();
    if (Input.was('limp') && !this.carry) return this.playDead(); if (this.onPl) { N.set(0, 1, 0); if (this.onPl.vx) P.x += this.onPl.vx * dt; } const up = -(w.x * N.x + w.z * N.z); let sp = 5.9 * Live.k * (this.carry ? .72 : 1) * (this.rec > .1 ? .25 : 1) * (1 - U.clamp(up * .95, -.12, .55));
    const k = this.ice && !this.have.boots ? 2.2 : 11; V.x = U.damp(V.x, w.x * sp, k, dt); V.z = U.damp(V.z, w.z * sp, k, dt); if (this.wp > .3 && this.hold < .5) { V.x += this.wd.x * this.wp * this.wk * 30 * dt; V.z += this.wd.z * this.wp * this.wk * 30 * dt; }
    const ox = P.x, oz = P.z, oy = P.y; P.x += V.x * dt; P.z += V.z * dt; this.bound(); const c = W.push(P, .34, V); if (c && c.on) c.on(c); if (this.faceHit) this.W.face && this.facePush();
    if (this.carry && !this.onPl) { W.n(P.x, P.z, Tn, .85); if (Tn.y < .62 && W.h(P.x, P.z) > oy + .02) { P.x = ox; P.z = oz; V.set(0, 0, 0); if (!(this.busyT > this.t)) { this.busyT = this.t + 3; UI.pop(_t('Руки заняты яйцом'), 'calm', P); } } }
    const g = W.ground(P.x, P.z, P.y + .5), crk = !this.onPl && W.crackAt(P.x, -P.z, 1.75) && g < oy - .3; if (crk || g < oy - .62) { this.jumpAir(0); return; } P.y = g > P.y ? U.damp(P.y, g, 26, dt) : Math.max(g, P.y - 9 * dt); if (P.y < g - .35) P.y = g - .35;
    if (!this.onPl && N.y < .635 && !this.carry && !(this.rec > .3)) return this.toClimb(); if (Input.was('jump') && this.hold < .5 && !(this.rec > .3)) { this.jumpAir(this.carry ? 5.6 : 7.3); Snd.sfx('hop'); return; }
    l = Math.hypot(V.x, V.z); if (l > .4) this.yaw = U.dampAng(this.yaw, Math.atan2(V.x, V.z), 11, dt); if (this.wp > .4 && this.hold > .5) this.yaw = U.dampAng(this.yaw, Math.atan2(-this.wd.x, -this.wd.z), 9, dt); this.spd = l; const run = U.smooth(1.5, 5.4, l), op = this.ph; this.ph += l * dt * U.lerp(4.4, 2.75, run); this.up = up * U.smooth(.5, 3, l); this.steps(op); this.place(dt);
  }
  steps(op) { // шаги: звук, следы, пыль
    const a = Math.floor(this.ph / Math.PI), b = Math.floor(op / Math.PI); if (a === b || this.spd < .8) return; const P = this.P, s = a % 2 ? 1 : -1, c = Math.cos(this.yaw), n = Math.sin(this.yaw), x = P.x + c * .12 * s, z = P.z - n * .12 * s, snow = P.y > CLIMB.snowY, y = this.W.h(x, z) + .02; Snd.sfx(snow ? 'step_snow' : 'step', { v: .35 }); if (snow && !this.onPl) { const t = this.tr[a & 1]; t.cut(); t.add(x - n * .13, y, z - c * .13, n, c); t.add(x + n * .13, y, z + c * .13, n, c); } if (this.spd > 3.5 && Math.random() < .7) FX.p.emit(x, y + .05, z, -this.V.x * .15, .7, -this.V.z * .15, { life: .55, s0: .08, s1: .34, a: snow ? .7 : .35, c: snow ? undefined : FX.c.brown });
  }
  jumpAir(v) { this.set('air'); this.air = 0; this.V.y = v; this.airY = this.P.y; this.glide = 0; this.D.groundFeet = 0; }

  // ── По стене ──
  toClimb() { if (this.state !== 'climb') { this.set('climb'); this.dash = 0; this.windT = 0; this.V.set(0, 0, 0); this.axes(true); Snd.sfx('axe', { v: .5 }); } this.basis(); this.place(0, 1); }
  basis() { const W = this.W, P = this.P, N = this.N, Tu = this.Tu, Tr = this.Tr; W.n(P.x, P.z, N, .9); Tu.copy(UP).addScaledVector(N, -N.y).normalize(); T1.copy(P).addScaledVector(Tu, .95); W.n(T1.x, T1.z, T2, .9); this.N2 = (this.N2 || v3()).copy(N).lerp(T2, .5).normalize(); Tr.crossVectors(Tu, N).normalize(); return N; }
  st_climb(dt) {
    const W = this.W, P = this.P, N = this.basis(), Tu = this.Tu, Tr = this.Tr; let x = Input.x, y = Input.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const held = this.hold > .5; if (held) x = y = 0; if (this.rec > 0) { this.rec -= dt * 1.5; this.D.limp = Math.max(0, Math.min(.9, this.rec)); x *= .3; y *= .3; }
    // влево-вправо — как видит камера
    const sd = Math.cos(this.cam.yaw) * Tr.x - Math.sin(this.cam.yaw) * Tr.z < 0 ? -1 : 1; x *= sd; const bt = this.have.boots ? .66 : 1; if (!held) this.sta -= dt * (y > .1 ? 5 : l > .1 ? 3 : .3) * bt * (this.wp > .4 ? 1.8 : 1);
    if (Input.was('limp')) return this.slip('jump'); if (Input.was('jump') && !held) { if (Input.y < -.4) { const n = N; this.set('air'); this.air = 0; this.V.set(n.x * 6.5, 4.2, n.z * 6.5); this.airY = P.y; this.glide = 0; this.axes(false); Snd.sfx('hop'); return; } if (this.sta > 9) { this.sta -= 10 * bt; this.dash = 8.4; Snd.sfx('hop'); Snd.sfx('axe', { v: .5 }); this.dT = .32; } else { Snd.sfx('tick', { p: .6 }); } }
    this.dash = Math.max(0, this.dash - dt * 24); if (this.dT > 0) this.dT -= dt; if (this.sta <= 0) return this.slip('tired');
    if (this.wp > .45 && !held) { this.windT += dt * this.wp * this.wk; if (this.windT > .85) return this.slip('wind'); } else this.windT = Math.max(0, this.windT - dt * 2); const wx = held ? 0 : this.wd.x * Tr.x + this.wd.z * Tr.z, vy = (y > 0 ? 2.7 : 3.4) * Live.k * y + this.dash, vx = 2.4 * Live.k * x + wx * this.wp * this.wk * 1.6; this.cv = Math.hypot(vx, vy); const ox = P.x, oz = P.z;
    P.x += (Tu.x * vy + Tr.x * vx) * dt; P.z += (Tu.z * vy + Tr.z * vx) * dt; this.bound(); W.push(P, .3); if (this.faceHit) this.facePush(); P.y = W.h(P.x, P.z); const op = this.ph; this.ph += (Math.abs(vy) + Math.abs(vx) * .8) * dt * 2.5; if (Math.floor(op / Math.PI) !== Math.floor(this.ph / Math.PI)) { Snd.sfx('axe', { v: .3 }); if (Math.random() < .4) FX.chunks(this.D.at(U.pick([B.haL, B.haR]), U.pick([-.65, .65]), 1.0, 0, T4), 2, 2, .05, P.y > 60 ? undefined : FX.c.grey); }
    if (W.crackAt(P.x, -P.z, 1.5) && P.y < this.W.h(P.x, -(Math.abs(-P.z) - 3)) - 2.4) return this.crack(); W.n(P.x, P.z, T3, .9); if (T3.y > .71 && this.stT > .15) { this.set('walk'); this.V.set(Tu.x * 2.4, 0, Tu.z * 2.4); this.axes(false); this.yaw = Math.atan2(-this.N.x, -this.N.z); this.spd = 0; } this.place(dt);
  }
  // лезть сквозь нос и глаза нельзя: отодвигаем по плоскости лица
  facePush() {
    const F = this.W.face, k = F.k, p = F.F.worldToLocal(T4.copy(this.P)); let h = 0; for (const [cx, cy, rx, ry, tag] of ClimbMode.features) { const dx = (p.x - cx) / rx, dy = (p.y - cy) / ry, d = Math.hypot(dx, dy); if (d < 1) { const q = 1 / Math.max(d, .05); p.x = cx + dx * q * rx; p.y = cy + dy * q * ry; h = tag; } } if (h) { F.at(p.x, p.y, 0, T5); this.P.x = T5.x; this.P.z = T5.z; this.touch = h; this.touchT = this.t; }
  }
  // камера не должна прятаться за глазом или носом
  camPush(p) { const F = this.W.face, q = F.F.worldToLocal(T4.copy(p)), l = q.z; let h = 0; if (l > 15) return; for (const [cx, cy, rx, ry, tag] of ClimbMode.features) { if (tag === 'brow') continue; const k = tag === 'eye' ? 1.3 : 1.2, dx = (q.x - cx) / rx / k, dy = (q.y - cy) / ry / k, d = Math.hypot(dx, dy); if (d < 1) { const w = 1 / Math.max(d, .05); q.x = cx + dx * w * rx * k; q.y = cy + dy * w * ry * k; h = 1; } } if (h) F.at(q.x, q.y, l, p); }
  bound() { const P = this.P, d = -P.z, x = P.x, X = CLIMB.bound(d); if (Math.abs(x) > X) { P.x = X * Math.sign(x); if (!(this.bT > this.t)) { this.bT = this.t + 9; UI.pop(_t('Там не интересно'), 'calm', P); } } if (d < -42) P.z = 42; }

  // ── В воздухе и под зонтиком ──
  st_air(dt) {
    const W = this.W, P = this.P, V = this.V, w = this.wish(); this.air += dt; const open = this.have.umb && Input.down('jump') && V.y < .5 && this.air > .22 && !this.carry; if (open && !this.glide) { this.glide = 1; Snd.sfx('umb'); if (!this.said.umb) { this.said.umb = 1; Snd.say('clm', 'c_umb', { prio: 1 }); } } if (!open) this.glide = 0;
    V.y -= 18 * dt; if (this.glide) { V.y = U.damp(V.y, -2.5, 6, dt); V.x = U.damp(V.x, w.x * 7 * Live.k, 2.4, dt); V.z = U.damp(V.z, w.z * 7 * Live.k, 2.4, dt); this.airY = Math.min(this.airY, P.y + 2.5); } else { V.x = U.damp(V.x, w.x * 5.9 * Live.k, 1.6, dt); V.z = U.damp(V.z, w.z * 5.9 * Live.k, 1.6, dt); } if (this.wp > .2) { const k = (this.glide ? 17 : 8) * this.wp * this.wk * dt; V.x += this.wd.x * k; V.z += this.wd.z * k; if (this.glide) V.y += 5 * k * .3; }
    P.addScaledVector(V, dt); this.bound(); W.push(P, .34, V); if (this.faceHit) this.facePush(); if (this.off(P)) return this.rescue('off'); const cr = W.crackAt(P.x, -P.z, 1.7); if (cr && P.y < Math.max(W.h(P.x, P.z - 3.6), W.h(P.x, P.z + 3.6)) - 2.6) return this.crack();
    const sp = Math.hypot(V.x, V.z); if (sp > .5) this.yaw = U.dampAng(this.yaw, Math.atan2(V.x, V.z), 6, dt); const g = W.ground(P.x, P.z, P.y + .9); if (P.y <= g) { P.y = g; W.n(P.x, P.z, T3, .9); const drop = this.airY - P.y, pl = W.platAt(P.x, P.z, P.y + .5), hit = this.onLand && this.onLand(P); if (hit) return; this.umK && FX.poof(P, 4, 2, .25); if (T3.y < .62 && !pl) { if (V.y < -15.5) this.hardFeet(-V.y); this.toClimb(); return; }
      const soft = CLIMB.soft(this.d) && P.y < CLIMB.topY - 59; if (soft && V.y < -12) { UI.pop(_t('Мягкий сугроб'), 'good', P); FX.poof(P, 26, 5, .6); this.land = 1; } else if (V.y < -16) this.hardFeet(-V.y); this.set('walk'); this.land = U.clamp(-V.y / 13); this.D.groundFeet = 1; V.y = 0; if (drop > 2.2) { FX.poof(P, 8, 3, .35, { c: P.y > 58 ? undefined : FX.c.brown }); Snd.sfx('land', { v: .7 }); } else Snd.sfx('land', { v: .35 }); }
    this.place(dt);
  }
  // приземлился на ноги с высоты: присел, спружинил, сердца целы
  hardFeet(v) { const P = this.P; FX.poof(P, 26, 6, .6, { c: P.y > 58 ? undefined : FX.c.brown }); Snd.sfx('boing', { v: .7 }); Gfx.shake(.35); this.rec = .5; this.dizT = Math.max(this.dizT || 0, .8); UI.pop(U.pick([_t('На ноги!'), _t('Спружинил'), _t('Как кошка'), _t('Колени скрипнули, но целы')]), 'good', P); if (v > 18) Snd.say('clm', 'c_feet', { prio: 2 }); }
  off(P) { return CLIMB.off(-P.z, P.y); }

  // ── Тряпичное падение ──
  slip(why) {
    const N = this.N; if (why === 'tired') { UI.pop(_t('Силы кончились'), 'bad', this.P); Snd.say('clm', 'c_tired', { prio: 2 }); } else if (why === 'wind') { UI.pop(_t('Сдуло!'), 'bad', this.P); Snd.say('clm', 'c_wind', { prio: 2 }); } this.ragdoll(T1.set(N.x * 4.5 + this.wd.x * this.wp * 6, 2.5, N.z * 4.5 + this.wd.z * this.wp * 6), 4, why);
  }
  ragdoll(v, spin, why, y0) {
    if (this.state === 'rag' || !this.live) return; const D = this.D; this.axes(false); this.set('rag'); this.why = why; this.y0 = y0 ?? this.P.y; this.still = 0; D.limp = 1; D.groundFeet = 0; D.face.mouth = 1.3; D.face.eyes = 1.3; D.face.brow = 1; this.glide = 0; this.hold = 0; this.falls++; if (this.carry) this.dropEgg(v); D.spinAxis(-v.z || 1, 0, v.x || 0).fling(v.x, v.y, v.z, spin); Snd.sfx('slide_down', { v: .5 }); if (why !== 'tired' && why !== 'wind' && why !== 'jump' && why !== 'scr') Snd.say('clm', 'c_fall', { prio: 2 });
  }
  st_rag(dt) {
    const D = this.D, W = this.W, c = D.center; if (this.wp > .4) D.addVel(this.wd.x * this.wp * 8 * dt, 0, this.wd.z * this.wp * 8 * dt); if (this.pull) D.addVel(this.pull.x * dt, this.pull.y * dt, this.pull.z * dt); D.step(dt, this.world); this.P.set(c.x, c.y - .3, c.z); const h = W.h(c.x, c.z); if (D.hits > 7 && !(this.bk > this.t)) { this.bk = this.t + .22; Snd.sfx(U.pick(['thump', 'bonk', 'thump', 'squeak']), { v: U.clamp(D.hits / 16) }); FX.poof(c, 7, 3, .4, { c: c.y > 58 ? undefined : FX.c.brown }); if (D.hits > 12) FX.stars(D.p[2], 6, 4); }
    if (this.off(this.P)) return this.rescue('off'); const cr = W.crackAt(c.x, -c.z, 1.6); if (cr && c.y < Math.max(W.h(c.x, c.z - 3.6), W.h(c.x, c.z + 3.6)) - 2.6) return this.crack();
    if (this.have.umb && Input.was('jump') && this.stT > .3 && c.y - h > 2.4) { D.limp = 0; this.P.y = c.y - .84; this.V.copy(D.velocity(T1)).multiplyScalar(.5); this.V.y = Math.max(this.V.y, -9); this.set('air'); this.air = 1; this.airY = this.P.y; this.rec = 0; UI.pop(_t('Зонтик!'), 'good', this.P); return; }
    const s = D.speed(); this.still = s < 1.7 ? this.still + dt : 0; if (!this.swept && (this.stT > .8 && this.still > .3 || this.stT > 6.5)) this.getUp();
  }
  getUp() {
    const D = this.D, W = this.W, c = D.center, P = this.P; P.set(c.x, 0, c.z); W.push(P, .36); P.y = W.ground(P.x, P.z, c.y + 1); const drop = this.y0 - P.y, n = ['jump', 'scr', 'peng', 'goat'].includes(this.why) && drop < 14 ? 0 : drop > 24 ? 2 : drop > 6.5 ? 1 : 0; D.face.mouth = .1; D.face.eyes = 1; D.face.brow = 0; this.rec = 1; W.n(P.x, P.z, T3, .9); this.V.set(0, 0, 0); this.yaw = Math.atan2(-T3.x, -T3.z) || Math.PI; this.dizT = 1.8; if (T3.y < .62) { this.set('climb'); this.basis(); this.axes(true); } else { this.set('walk'); D.groundFeet = 1; } this.sta = Math.max(this.sta, 45); this.inv = Math.max(this.inv, 1); if (n) this.hurt(n);
  }
  hurt(n, txt) {
    if (this.hp <= 0) return; this.hp = Math.max(0, this.hp - n); this.inv = 1.6; UI.hurt(); Snd.sfx('crack', { v: .8 }); UI.pop(txt || U.pick([_t('Больно!'), _t('Ай!'), _t('Копчик!'), _t('Мамочки!')]), 'bad', this.P); Gfx.shake(.35); if (this.hp > 0) Snd.say('clm', 'c_hurt', { prio: 2 }); else this.later(.7, () => this.live && this.rescue('hp'));
  }
  drink() { if (!this.have.mug || this.hp >= this.hpMax) { if (this.have.mug) UI.pop(_t('Пока не холодно'), 'calm', this.P); return; } this.have.mug = 0; this.hp = this.hpMax; this.sta = 100; Snd.sfx('slurp'); UI.pop(_t('Какао! Все сердца на месте'), 'good', this.P); FX.sparkle(this.D.at(B.hed, 0, 1.6, .2, T4), FX.c.brown, 14); Snd.say('clm', 'c_cocoa', { prio: 2 }); }

  // ── «Я умер» ──
  playDead() { this.ragdoll(T1.set(Math.sin(this.yaw) * .6, .8, Math.cos(this.yaw) * .6), .6, 'scr'); this.falls--; this.state = 'lie'; this.D.face.eyes = .25; this.D.face.mouth = .6; Snd.say('clm', 'c_dead', { prio: 1 }); }
  st_lie(dt) { const D = this.D, c = D.center; D.step(dt, this.world); D.face.eyes = .25; D.face.mouth = .35; this.P.set(c.x, c.y - .3, c.z); if (this.off(this.P)) return this.rescue('off'); if (this.stT > .8 && (Math.hypot(Input.x, Input.y) > .3 || Input.was('jump') || Input.was('limp')) && !this.sniffed) this.getUp(); }

  // ── Снеговик после лавины: вытряхнуться ──
  freeze() { const D = this.D, P = this.P, c = D.center; this.set('froz'); this.swept = 0; P.set(c.x, 0, c.z); P.y = this.W.h(P.x, P.z); D.limp = 0; D.groundFeet = 0; this.fz = 0; this.yaw = Math.atan2(this.cam.p.x - P.x, this.cam.p.z - P.z); if (!this.suit) { this.suit = mesh(CM.suit()); this.root.add(this.suit); } this.suit.visible = true; FX.poof(P, 22, 4, .8); Snd.sfx('freeze'); Snd.say('clm', 'c_froz', { prio: 3 }); this.hurt(1, _t('Засыпало')); this.lx = 0; }
  st_froz(dt) {
    const D = this.D, P = this.P, s = Math.sign(Math.round(Input.x)); if (Input.was('jump') || Input.was('act') || (s && s !== this.lx)) { if (s) this.lx = s; this.fz += .125; this.shk = .22; Snd.sfx('tick', { p: 1 + this.fz }); FX.chunks(T4.copy(P).setY(P.y + 1), 4, 3, .1); } this.fz = Math.max(0, this.fz - dt * .05); if (this.shk > 0) this.shk -= dt; D.pos.copy(P); D.pos.x += this.shk > 0 ? Math.sin(this.t * 60) * .06 : 0; D.q.setFromAxisAngle(UP, this.yaw); Pose.base(D.pose); D.pose.head.y = .5 * Math.sin(this.t * 5); D.pose.hL.set(.2, 1, .05); D.pose.hR.set(-.2, 1, .05); D.face.mouth = .6 + .3 * Math.sin(this.t * 9); D.face.eyes = 1.2; D.loose = 0; D.step(dt, this.world); this.suit.position.copy(D.pos); this.suit.quaternion.copy(D.q); this.suit.scale.setScalar(U.smooth(0, .25, this.stT));
    if (this.fz >= 1 || this.stT > 9) { this.suit.visible = false; FX.poof(T4.copy(P).setY(P.y + .9), 20, 6, .7); FX.chunks(T4, 14, 7, .16); Snd.sfx('burst'); this.set('walk'); D.groundFeet = 1; D.face.eyes = 1; this.V.set(0, 0, 0); UI.pop(_t('Оттаял'), 'good', P); }
  }

  // ── Полёт по дуге: корова, козёл, чих, йети ──
  launch(to, T, hgt, o = {}) { const D = this.D; this.axes(false); if (this.carry) this.dropEgg(T1.set(0, 3, 0)); this.set('fly'); D.limp = 0; D.groundFeet = 0; this.fl = { a: this.P.clone(), b: to.clone().setY(this.W.ground(to.x, to.z)), T, h: hgt, spin: o.spin ?? 9, f: o.f }; this.V.set(to.x - this.P.x, 0, to.z - this.P.z); this.yaw = Math.atan2(this.V.x, this.V.z); Snd.sfx('whistle', { v: .6 }); Snd.say('clm', o.say || 'c_fly', { prio: 2 }); }
  st_fly(dt) {
    const F = this.fl, D = this.D, k = U.clamp(this.stT / F.T), P = this.P; P.lerpVectors(F.a, F.b, k); P.y += 4 * k * (1 - k) * F.h; const um = this.have.umb && k > .62; this.glide = um ? 1 : 0; const sp = um ? 0 : F.spin * this.stT; if (um) Pose.chute(D.pose, this.t); else Pose.panic(D.pose, this.t); TQ.setFromAxisAngle(UP, this.yaw); this.dq.copy(TQ); D.q.copy(TQ).multiply(TQ2.setFromAxisAngle(T1.set(1, 0, 0), sp)); T1.set(0, .84, 0).applyQuaternion(D.q); D.pos.copy(P).add(T2.set(0, .84, 0)).sub(T1); D.face.mouth = 1.3; D.face.eyes = 1.3; D.loose = 14; D.step(dt, null); if (Math.random() < .6) FX.p.emit(P.x, P.y + .8, P.z, 0, 0, 0, { life: .8, s0: .15, s1: .5, a: .4 });
    if (k >= 1) { P.y = this.W.ground(P.x, P.z); this.set('walk'); D.groundFeet = 1; D.face.mouth = .1; D.face.eyes = 1; this.V.set(0, 0, 0); this.glide = 0; FX.poof(P, 12, 4, .45); Snd.sfx('land'); this.land = 1; this.airY = P.y; if (F.f) F.f(); }
  }

  // ── Разговор ──
  talk(npc, lines, after) { this.gust = null; this.axes(false); this.hold = 0; this.set('talk'); this.V.set(0, 0, 0); this.D.groundFeet = 1; this.tk = { npc, lines, i: -1, end: 0, after }; if (npc) { const dx = this.P.x - npc.x, dz = this.P.z - npc.z, l = Math.hypot(dx, dz) || 1, r = npc.near || 1.7; if (l < r) { this.P.x = npc.x + dx / l * r; this.P.z = npc.z + dz / l * r; this.P.y = this.W.ground(this.P.x, this.P.z, this.P.y + 1); } } UI.hud.classList.add('end'); this.nextLine(); }
  nextLine() { const T = this.tk; T.i++; if (T.i >= T.lines.length) { this.tk = null; UI.hud.classList.remove('end'); this.set('walk'); UI.subOff(); if (T.after) T.after(); return; } const [w, k] = T.lines[T.i]; T.who = w; T.t0 = this.t; const d = Snd.say(w, k, { prio: 6, now: 1 }) || 1.4; T.end = this.t + d + .3; }
  st_talk(dt) { const T = this.tk, n = T.npc, D = this.D; if (n) this.yaw = U.dampAng(this.yaw, Math.atan2(n.x - this.P.x, n.z - this.P.z), 9, dt); this.spd = 0; this.talking = T.who === 'clm'; this.place(dt); if (this.t > T.end || this.t - T.t0 > .3 && (Input.was('act') || Input.was('jump'))) this.nextLine(); }

  // ── Трещина ──
  crack() { const D = this.D; this.falls++; this.axes(false); if (this.carry) this.dropEgg(T1.set(0, 0, 4)); this.set('crack'); this.swept = 0; this.pull = null; D.limp = 1; D.groundFeet = 0; this.glide = 0; const c = this.W.crackAt(this.P.x, this.d, 5) || CLIMB.cracks[0]; this.ck = { x: this.P.x, d: CLIMB.crackD(c, this.P.x), y: this.W.h(this.P.x, -(CLIMB.crackD(c, this.P.x) - 4)) }; D.fling(0, -4, 0, 4); Snd.say('clm', 'c_crack', { prio: 3 }); Snd.sfx('whistle'); }
  st_crack(dt) {
    const D = this.D, K = this.ck, t = this.stT; if (t < 1.5) { if (D.center.y > K.y - 9) D.step(dt, null); return; } if (!K.b) { K.b = 1; const o = v3(K.x, K.y - 5, -K.d); for (let i = 0; i < 15; i++) { D.p[i].copy(JR[i]).add(o); D.v[i].set(0, 0, 0); } D.fling(U.rand(-1, 1), 21, K.vz || 2.5, 7); Snd.sfx('geyser'); Snd.say('gora', 'c_spit', { prio: 3 }); for (let i = 0; i < 30; i++) FX.p.emit(K.x + U.rand(-1, 1), K.y - 2, -K.d + U.rand(-.6, .6), U.rand(-2, 2), U.rand(10, 22), U.rand(-1, 3), { life: 1.3, s0: .5, s1: 2, a: .8, g: 9 }); }
    D.step(dt, this.world); this.P.set(D.center.x, D.center.y - .3, D.center.z); if (t > 2.6 && D.speed() < 1.6 || t > 6) { this.y0 = this.W.h(this.P.x, this.P.z); this.why = 'crack'; if (K.vz && this.d > K.d - 10) { const dz = this.P.z + K.d - 14; D.p.forEach(p => { p.z -= dz; p.y = this.W.h(p.x, p.z) + 1; }); this.P.z = 14 - K.d; } const c = this.W.crackAt(this.P.x, this.d, 2.6); if (c) { D.p.forEach(p => { p.z = -(CLIMB.crackD(c, p.x) - 4.4); p.y = this.W.h(p.x, p.z) + 1; }); } this.set('rag'); this.getUp(); this.hurt(1, _t('Выплюнуло')); }
  }

  // ── Спасатели ──
  rescue(why) { if (this.state === 'rescue' || this.state === 'over') return; this.axes(false); this.set('rescue'); this.res++; this.rw = why; this.gust = null; this.wp = 0; this.pull = null; this.swept = 0; this.sniffed = 0; this.liftP = 0; this.nz = null; if (this.carry) this.dropEgg(T1.set(0, 0, 0)); if (this.suit) this.suit.visible = false; Snd.sfx('sad'); }
  st_rescue(dt) {
    const D = this.D, t = this.stT; if (t < .9) { D.limp = 1; D.step(dt, this.world); Gfx.fx.flash = U.smooth(.3, .85, t) * 1.1; return; } if (!this.rs) {
      this.rs = 1; if (this.res > CLIMB.rescues) { this.rs = 0; return this.lose(); } const F = this.fire, P = this.P; P.set(F ? F.x + 1.5 : .6, 0, F ? F.z + .9 : 7); P.y = this.W.ground(P.x, P.z); this.hp = this.hpMax; this.sta = 100; D.limp = 0; D.visible = true; this.axOn = null; this.axes(false); this.yaw = F ? Math.atan2(F.x - P.x, F.z - P.z) : Math.PI; this.dq.setFromAxisAngle(UP, this.yaw); Pose.sit(D.pose, this.t); D.pos.copy(P); D.q.copy(this.dq); D.snap(this.world); D.face.mouth = .1; D.face.eyes = 1; D.face.brow = 0; this.cam.yaw = 0; this.cut = 1; UI.banner(U.pick([_t('Спасли'), _t('Вас нашли'), _t('Второе рождение')]), U.pick([_t('Бабушка Зина принесла вас в авоське'), _t('Козёл приволок за штаны'), _t('Нашли по бороде'), _t('Пингвины докатили как мячик')]) + _t('. Осталось спасений: {0}', CLIMB.rescues - this.res)); }
    Gfx.fx.flash = Math.max(0, 1.1 - (t - .9) * 1.5); D.pos.copy(this.P); D.groundFeet = 0; if (t < 2.4) Pose.sit(D.pose, this.t); else { this.rs = 0; Gfx.fx.flash = 0; this.set('walk'); D.groundFeet = 1; this.inv = 2; this.V.set(0, 0, 0); this.airY = this.P.y; Snd.say('clm', 'c_again', { prio: 2 }); } D.step(dt, this.world);
  }
  lose() { this.set('over'); Gfx.fx.flash = 0; this.win = 0; Snd.music('menu'); this.result(); }
  st_over(dt) { this.D.step(dt, this.world); }

  // ── Поза куклы ──
  place(dt, now) {
    const D = this.D, P = this.P, s = this.state, T = this.tp; let rate = this.mixT > 0 ? 11 : 30; if (this.mixT > 0) this.mixT -= dt; const wl = this.t; D.loose = 26;
    if (s === 'climb') {
      const N = this.N2, z = T1.copy(N).negate(), y = T2.copy(UP).addScaledVector(N, -N.y).normalize(), x = T3.crossVectors(y, z); TM.makeBasis(x, y, z); TQ.setFromRotationMatrix(TM); this.dq.slerp(TQ, now ? .4 : 1 - Math.exp(-dt * 10)); D.pos.copy(P).addScaledVector(N, .27).addScaledVector(y, -.05); D.groundFeet = 0; const h = this.hold > .5; if (h && this.wp > .3) { Pose.cling(T, wl, U.smooth(.3, .9, this.wp)); D.pos.addScaledVector(N, -.1); } else Pose.climb(T, this.ph, U.clamp((this.cv || 0) / 1.2) * .85 + .15); if (this.dT > 0) { const k = Math.sin(U.clamp(this.dT / .32) * Math.PI); T.hL.y += .3 * k; T.hR.y += .3 * k; T.pel.y += .16 * k; } if (this.low && !h) { const q = Math.sin(wl * 38) * .012; T.pel.x += q; T.hL.x += q; T.hR.x -= q; } D.loose = 34;
    } else {
      this.dq.slerp(TQ.setFromAxisAngle(UP, this.yaw), now || !dt ? 1 : 1 - Math.exp(-dt * 16)); D.pos.copy(P); if (s === 'air') { D.groundFeet = 0; if (this.glide) Pose.chute(T, wl); else if (this.air > .9 && this.V.y < -9) Pose.panic(T, wl); else Pose.jump(T, wl); if (this.glide) { TQ2.setFromAxisAngle(T1.set(1, 0, 0), .18 * Math.sin(wl * 2)); this.dq.multiply(TQ2); } }
      else if (this.hold > .5) { D.groundFeet = 1; if (this.wp > .45) Pose.cling(T, wl, U.smooth(.4, 1, this.wp) * .9); else Pose.brace(T, wl, this.wp); this.axes(true); }
      else { this.axes(false); D.groundFeet = this.onPl ? 0 : 1; const l = this.spd || 0, run = U.smooth(1.5, 5.4, l), k = U.smooth(.15, .9, l); if (this.liftP) Pose.panic(T, wl, .6); else if (k < 1) { if (s === 'talk' && this.talking) { Pose.stand(T, wl); T.hR.set(-.34, 1.16 + .1 * Math.sin(wl * 6), .3 + .06 * Math.sin(wl * 4)); T.hL.set(.36, .95 + .05 * Math.cos(wl * 5), .2); T.head.x = .06 * Math.sin(wl * 9); T.head.y = 0; } else { Pose.stand(T, wl); if (s === 'talk') T.head.y = 0; } } if (k > 0) { const Q = this._pw || (this._pw = newPose()); this.carry ? Pose.haul(Q, this.ph, run) : Pose.walk(Q, this.ph, run, U.clamp(this.up || 0, -.3, .9)); blendPose(T, Q, k, T); } if (this.carry && k < 1) { T.hL.set(.24, 1.1, .36); T.hR.set(-.24, 1.1, .36); T.eL.set(1, -.7, 0); T.eR.set(-1, -.7, 0); } if (this.wp > .35 && this.hold < .5 && s === 'walk') { T.tor.x += .2 * this.wp; T.hL.y += .25 * this.wp * Math.abs(Math.sin(wl * 14)); T.hR.y += .25 * this.wp * Math.abs(Math.cos(wl * 13)); } if (this.land > 0) { this.land = Math.max(0, this.land - dt * 3.4); const q = Math.sin(this.land * Math.PI) * .26; T.pel.y -= q; T.tor.x += q * 1.3; } if (this.wp < .2 && l < .1 && s === 'walk' && this.stT > 9) { const q = (this.stT - 9) % 13; if (q > 6 && q < 9.4) Pose.selfie(T, wl); } }
    }
    if (dt) blendPose(D.pose, T, 1 - Math.exp(-dt * rate), D.pose); else blendPose(T, T, 1, D.pose); D.q.copy(this.dq); const F = D.face, mth = Snd.mouth('clm'); F.mouth = U.damp(F.mouth, Math.max(mth * .9, s === 'air' && this.V.y < -10 ? 1.1 : 0, this.low && s === 'climb' ? .35 + .2 * Math.sin(wl * 9) : 0, this.wp > .5 ? .5 : 0), 22, dt || 1); F.brow = this.low || this.wp > .5 || s === 'air' ? 1 : 0; F.eyes = 1; if (dt) D.step(dt, this.world); if (this.dizT > 0) { this.dizT -= dt; FX.dizzy(D.p[2], wl); }
  }

  // ── Ветер ──
  blow(dir, k, dur = 2.2, pre = 1.4, o = {}) { if (this.gust || !this.live) return false; this.gust = { t: -pre, dur, k, pre, src: o.src }; this.wd.copy(dir).setY(0).normalize(); this.wy = dir.y; this.wk = k * (this.have.kind ? .72 : 1); Snd.sfx('gust', { v: .8 }); if (!this.said.wind) { this.said.wind = 1; UI.banner(_t('Ветер!'), Input.touch ? _t('Держите кнопку с ладонью') : _t('Держите Shift')); } return true; }
  upWind(dt) { const g = this.gust; if (!g) { this.wp = U.damp(this.wp, 0, 5, dt); return; } g.t += dt; this.wp = U.damp(this.wp, g.t > 0 && g.t < g.dur ? 1 : 0, g.t > 0 ? 6 : 8, dt); if (g.t > g.dur + .7) { this.gust = null; if (this.live && this.hold > .4) this.stats.near++; } }

  // ── Что рядом можно сделать ──
  drinkTap() { Input.hit.add('spec'); }
  prompt(dt) {
    let b = null, m = 1e9; if (this.state === 'walk' || this.state === 'climb') for (const e of this.ents) { const a = e.act; if (!a || e.dead || a.ok && !a.ok()) continue; const d = Math.hypot(this.P.x - e.x, this.P.z - e.z, (this.P.y - e.y) * .8); if (d < (a.r || 2.6) && d < m) { m = d; b = e; } } this.near = b; if (!b) { this.hk = 0; return; } const a = b.act; if (a.hold) { if (Input.down('act')) { this.hk = (this.hk || 0) + dt / a.hold; if (a.tick) a.tick(this.hk); if (this.hk >= 1) { this.hk = 0; a.f(); } } else this.hk = Math.max(0, (this.hk || 0) - dt * 2); } else if (Input.was('act')) { Input.hit.delete('act'); a.f(); } if (!b.act) this.near = null;
  }
  // ── Задания ──
  quest(k, s, n) { const q = this.Q[k] || (this.Q[k] = { s: 0, n: 0 }), was = q.s; if (n != null) q.n = n; if (s) q.s = s; q.at = this.t; if (s === 1 && was < 1) { UI.banner(CQ[k].t, CQ[k].s(this, q)); Snd.sfx('quest'); } if (s === 2 && was < 2) { UI.tipOff(); UI.banner(_t('Готово: ') + CQ[k].t, CQ[k].done); Snd.sfx('fanfare', { v: .7 }); FX.sparkle(T4.copy(this.P).setY(this.P.y + 1.8), null, 22); } this.qd = 1; }
  get done() { return Object.keys(this.Q).filter(k => this.Q[k].s === 2 && !CQ[k].x).length; }
  dropEgg(v) { const e = this.carry; if (!e) return; this.carry = null; e.drop(v); }

  zones() { const d = this.d, z = this.W.zone(d); if (this.live && z > this.zoneI) { this.zoneI = z; if (z > 0) { const q = CLIMB_ZONES[z]; UI.banner(q.n, q.s); Snd.say(...CLIMB.say(z), { prio: 2, wait: 1 }); } } this.ice = this.map === 'north' ? this.W.icy(this.P.x, d) : d > 203 && d < 284 && this.P.y > 60 && U.noise(this.P.x * .07 + 9, this.P.z * .07) > .3; this.faceHit = this.W.face.F && d > 284 && d < 345; }

  // ── Вступление ──
  st_intro(dt) {
    const t = this.stT, D = this.D; if (!this.said.i0) { this.said.i0 = 1; UI.hud.classList.add('end'); } this.spd = 0; this.place(dt); if (t < 4.6) { this.W.face.setMood('sly'); if (!this.said.i1) { this.said.i1 = 1; Snd.say('gora', CLIMB.hello || 'c_start', { prio: 4 }); } } else if (!this.said.i2) { this.said.i2 = 1; this.W.face.setMood('calm'); this.later(2.4, () => Snd.say('clm', CLIMB.hello || 'c_start', { prio: 4 })); } if (t > 5.2) { const k = U.smooth(5.2, 5.8, t) * U.smooth(9, 8.4, t); Pose.wave(this.tp, this.t); blendPose(D.pose, this.tp, k, D.pose); } if (t > 7.8 || t > .6 && (Input.was('jump') || Input.was('act'))) { this.set('walk'); UI.hud.classList.remove('end'); if (t < 7) { Snd.hush(); UI.subOff(); this.cut = 1; } UI.hint('climb'); UI.banner(...CLIMB.start); this.zoneI = 0; }
  }
  // ── Флаг на вершине ──
  finish() { this.set('done'); this.win = 1; this.axes(false); this.V.set(0, 0, 0); this.gust = null; this.yaw = Math.PI; Snd.music('win'); this.W.face.setMood('happy', 99); UI.hud.classList.add('end'); this.later(1.6, () => Snd.say('clm', 'c_top', { prio: 5 })); this.later(5.4, () => Snd.say('gora', 'c_top', { prio: 5 })); }
  plant() { Snd.sfx('stamp'); Snd.sfx('fanfare'); const a = this.yaw + .55, g = this.fg = mesh(Mdl.flag(0xd8402b), { s: 1.75 }); g.position.set(this.P.x + Math.cos(a) * -.55 - Math.sin(a) * .35, this.P.y - .05, this.P.z + Math.sin(a) * .55 - Math.cos(a) * .35); this.root.add(g); FX.poof(g.position, 8, 3, .3); }
  st_done(dt) {
    const t = this.stT - 1, D = this.D, T = this.tp, P = this.P, a = this.yaw + .55; if (t < 0) { // последние шаги к середине
      P.x = U.damp(P.x, 0, 4, dt); P.z = U.damp(P.z, -CLIMB.top, 4, dt); P.y = this.W.h(P.x, P.z); this.spd = 2.4 * -t; this.ph += dt * 7 * -t; this.place(dt); return; }
    if (!this.fg) this.plant(); this.fg.rotation.y = this.cam.a - .35 + .12 * Math.sin(this.t * 2.1); this.dq.slerp(TQ.setFromAxisAngle(UP, a), 1 - Math.exp(-dt * 6)); D.pos.copy(P); D.q.copy(this.dq); D.groundFeet = 1; if (Dance.on) Dance.pose(T, dt, D); else if (t < .9) { Pose.stand(T, this.t); T.hR.set(-.3, 1.4 - .4 * U.smooth(.1, .5, t), .3); } else if (t < 7.6) Pose.squat(T, t - .9); else Pose.cheer(T, this.t); blendPose(D.pose, T, 1 - Math.exp(-dt * 26), D.pose); D.face.mouth = U.damp(D.face.mouth, Math.max(Snd.mouth('clm'), .45), 12, dt); D.step(dt, this.world);
    if (t > 1 && Math.random() < dt * 5) { const e0 = U.rand(0, 6.3), r = U.rand(9, 26), x = P.x + Math.cos(e0) * r, y = P.y + U.rand(4, 14), z = P.z + Math.sin(e0) * r, c = U.pick([FX.c.gold, FX.c.red, FX.c.blue, FX.c.pink, FX.c.green]); if (Math.hypot(x - Gfx.camera.position.x, z - Gfx.camera.position.z) > 9) { for (let i = 0; i < 22; i++) { const e = i / 22 * 6.28, q = U.rand(3, 5); FX.p.emit(x, y, z, Math.cos(e) * q, Math.sin(e) * q, U.rand(-1.5, 1.5), { life: 1.3, s0: .4, s1: .06, cell: 2, g: 2.5, drag: 1, c, a: 1, vr: 4 }); } Snd.sfx('pop', { v: .5 }); } }
    if (t > 9 && !this.ph1) { this.ph1 = 1; Gfx.fx.flash = 1.1; Snd.sfx('click'); UI.pop(_t('Снято!'), 'good', P); } if (t > 11 && !this.fin) { this.fin = 1; this.result(); }
  }
  result() {
    const n = this.done, w = this.win, t = this.time, med = !w ? null : n >= CLIMB.quests - 2 && this.res === 0 ? 'gold' : n >= 3 || this.res === 0 ? 'silver' : 'bronze', alt = Math.round(climbAlt(w ? 999 : this.maxY)), score = Math.max(0, Math.round((alt - CLIMB.base) + n * 500 + (w ? 1500 + this.hp * 120 + Math.max(0, (this.map === 'north' ? 1600 : 1100) - t) * 2 : 0) - this.res * 400));
    UI.result({ mode: this.map, win: w, medal: med, title: w ? { gold: _t('Легенда гор'), silver: _t('Вершина взята'), bronze: _t('Залез, и ладно') }[med] : _t('Гора устояла'), text: w ? { gold: _t('Помог всем, кого встретил, и ни разу не попался спасателям. Гора просила передать привет.'), silver: _t('Флаг стоит, борода в инее, ноги гудят.'), bronze: _t('Половину пути вас несли, но на фото этого не видно.') }[med] : _t('Спасатели сказали, что больше за вами не пойдут. У них обед.'), stamp: _t('Снят'), rows: [[_t('Высота'), alt + _t(' м')], [_t('Добрых дел'), _t('{0} из {1}', n, CLIMB.quests)], [_t('Падений'), this.falls], [_t('Спасателей вызывали'), this.res + (this.res === 1 ? _t(' раз') : this.res > 1 && this.res < 5 ? _t(' раза') : _t(' раз'))], [_t('Время'), UI.time(t)]], score });
  }

  // ── Камера ──
  camera(dt) {
    const C = this.cam, c = Gfx.camera, P = this.P, W = this.W, s = this.state, por = Gfx.portrait ? 1.22 : 1, tp = T1, tl = T2; let f = 58 + (Gfx.portrait ? 10 : 0), kp = 13, cut = this.cut; this.cut = 0;
    if (Input.drag.x || Input.drag.y) { C.yaw -= Input.drag.x * .0052; C.pit = U.clamp(C.pit + Input.drag.y * .0042, -.62, 1.2); C.hold = 1.7; } if (Input.wheel) C.dist = U.clamp(C.dist + Input.wheel * .004, 3.6, 11); C.hold -= dt; const mode = s === 'intro' || s === 'talk' || s === 'done' || s === 'nose' || s === 'crack' ? s : 'x'; if (this.cm !== mode) { cut = cut || !(this.cm === 'intro' && mode === 'x'); this.cm = mode; }
    if (s === 'intro' && !W.face.F) { cut = W.introCam(this, tp, tl); f = 52; C.yaw = Math.atan2(1.8, 5.6); } else if (s === 'intro') { const t = this.stT, F = W.face, k = U.smooth(4.4, 7.7, t), a = F.at(-15 + t * 4.4, 9 - t * 1.4, (Gfx.portrait ? 92 : 62) - t * 1.6, T3), y = W.h(P.x, P.z); tl.copy(F.at(0, -1, 4, T4)).lerp(T5.set(P.x, y + 1.35, P.z), U.smooth(4.7, 7, t)); tp.set(P.x + 1.8, y + 2.3, P.z + 5.6); const q = 1 - k; tp.multiplyScalar(k * k).addScaledVector(a, q * q); T5.set(26, 170, -190); tp.addScaledVector(T5, 2 * k * q); f = 50 + 6 * k; cut = 1; C.yaw = Math.atan2(1.8, 5.6); }
    else if (s === 'talk') { const n = this.tk.npc || this.W.top, dx = n.x - P.x, dz = n.z - P.z, l = Math.hypot(dx, dz) || 1, h = n.hgt || 1.5, S = this.tkS ||= (() => { const g = q => W.h(P.x + dx / 2 + q * dz / l * 4, P.z + dz / 2 - q * dx / l * 4); return g(1) <= g(-1) + .3 ? 1 : -1; })(), mx = P.x + dx * .5, mz = P.z + dz * .5, w = this.talking ? -.55 : .55, R = (3 + l * .55 + (h > 2 ? 1.6 : 0)) * (Gfx.portrait ? 1.5 : 1); tl.set(mx + dx / l * w, (P.y + n.y) / 2 + Math.min(1.45, h * .75), mz + dz / l * w); tp.set(mx + S * dz / l * R - dx / l * w * 1.4, (P.y + n.y) / 2 + 1.75, mz - S * dx / l * R - dz / l * w * 1.4); f = 42; kp = 5; }
    else if (s === 'done') { const t = Math.max(0, this.stT - 1), n = this.party ? this.party.L.length : 0, w = n ? U.smooth(1, 4.5, t) : 0, a = C.a = this.yaw + .55 + .45 * Math.cos(Math.min(t, 9) / 9 * Math.PI), R = (U.lerp(4.4, 5.6, U.smooth(0, 9, t)) + w * 2.4) * (Gfx.portrait ? 1.55 : 1); tp.set(P.x + Math.sin(a) * R, P.y + 1.3 + w * .8, P.z + Math.cos(a) * R); tl.set(P.x, P.y + 1.2, P.z); f = 50; kp = 6; }
    else if (s === 'nose') { this.noseCam(tp, tl); f = 46; kp = 6; }
    else if (s === 'crack') { const K = this.ck; tp.set(K.x + 3.4, K.y + 4.6, -K.d + 8.5); tl.copy(this.D.center); tl.y = Math.max(tl.y, K.y - 7); f = 60; kp = 9; }
    else {
      const cl = s === 'climb', v = Math.hypot(this.V.x, this.V.z), gl = this.glide; if (C.hold < 0) { let ty = null, r = 1; if (cl) { ty = Math.atan2(this.N2.x, this.N2.z); r = 2.4; } else if ((s === 'walk' || s === 'air' || s === 'fly') && v > 1) { ty = Math.atan2(-this.V.x, -this.V.z); const a = Math.abs(U.angDelta(C.yaw, ty)); r = s === 'fly' ? 1.6 : a > 2.3 ? 0 : 1.05 * U.clamp(v / 5) * U.smooth(0, .5, a); } const av = this.ava, look = av && !av.done && av.T < 2.6 && !cl && s !== 'rag'; if (look) { ty = 0; r = 3.2; } if (ty != null) C.yaw = U.dampAng(C.yaw, ty, r, dt); const h1 = W.h(P.x - Math.sin(C.yaw) * 7, P.z - Math.cos(C.yaw) * 7) - W.h(P.x, P.z), pt = cl ? -.02 : gl ? .2 : look ? .06 : Math.max(U.clamp(.26 - h1 * .045, -.12, .5), this.clear()); C.pit = U.damp(C.pit, pt, cl ? 1.8 : 1.1, dt); }
      const R = (C.dist + (cl ? .6 : 0) + (gl ? 2.4 : 0) + (s === 'rag' || s === 'fly' ? 2 : 0) + (this.camFar || 0)) * por, o = s === 'rag' || s === 'lie' || s === 'fly' ? this.D.center : null; tl.set(o ? o.x : P.x, (o ? o.y + .3 : P.y + 1.38), o ? o.z : P.z); if (cl) tl.addScaledVector(this.Tu, .9); const cp = Math.cos(C.pit), dx = Math.sin(C.yaw) * cp, dy = Math.sin(C.pit), dz = Math.cos(C.yaw) * cp; let best = R; for (let i = 2; i <= 9; i++) { const q = R * i / 9, x = tl.x + dx * q, y = tl.y + dy * q, z = tl.z + dz * q; if (y < W.h(x, z) + .3) { best = Math.max(2.2, R * (i - 1) / 9); break; } } C.r = best < C.r ? U.damp(C.r, best, 14, dt) : U.damp(C.r, best, 2.6, dt); if (cut) C.r = best; tp.set(tl.x + dx * C.r, tl.y + dy * C.r, tl.z + dz * C.r); f += U.clamp((v - 5) * .8, 0, 8) + (s === 'rag' ? 5 : 0);
    }
    if (s !== 'talk') this.tkS = 0; if (this.faceHit && s !== 'nose' && s !== 'intro' && s !== 'talk') this.camPush(tp); const h = W.h(tp.x, tp.z) + .55; if (tp.y < h) tp.y = h; for (const b of W.homes) { const x = tp.x - b[0], z = tp.z - b[1], l = Math.hypot(x, z); if (l < b[2] && s !== 'intro') { tp.x = b[0] + x / l * b[2]; tp.z = b[1] + z / l * b[2]; } }
    if (cut) { C.p.copy(tp); C.l.copy(tl); C.f = f; } else { C.p.x = U.damp(C.p.x, tp.x, kp, dt); C.p.y = U.damp(C.p.y, tp.y, kp * .8, dt); C.p.z = U.damp(C.p.z, tp.z, kp, dt); C.l.x = U.damp(C.l.x, tl.x, kp * 1.3, dt); C.l.y = U.damp(C.l.y, tl.y, kp * .9, dt); C.l.z = U.damp(C.l.z, tl.z, kp * 1.3, dt); C.f = U.damp(C.f, f, 4, dt); } c.position.copy(C.p); const hh = W.h(C.p.x, C.p.z) + .4; if (c.position.y < hh) c.position.y = hh; c.up.set(0, 1, 0); c.lookAt(C.l); if (Math.abs(c.fov - C.f) > .02) { c.fov = C.f; c.updateProjectionMatrix(); }
  }

  // чтобы край уступа не закрывал ноги: насколько надо поднять камеру
  clear() { const P = this.P, W = this.W, C = this.cam, s = Math.sin(C.yaw), c = Math.cos(C.yaw), R = C.dist; let m = -1; for (let i = 1; i <= 6; i++) { const q = R * i / 6; m = Math.max(m, (W.h(P.x + s * q, P.z + c * q) + .2 - P.y) / q); } return U.clamp(Math.asin(U.clamp(m - 1.1 / R, -.9, .9)), -.2, .9); }

  // ── Картинка: каждый кадр ──
  frame(dt) {
    this.camera(dt); const P = this.P, d = this.d, y = P.y, c = Gfx.camera.position, W = this.W, F = Gfx.fx, wp = this.wp * (this.wk || 0); W.face.look.lerp(T3.copy(P).setY(P.y + 1), 1 - Math.exp(-dt * 5)); W.frame(dt, c);
    const k = this.day = U.damp(this.day ?? 0, U.clamp((y - 4) / (CLIMB.topY - 4)), 1.2, dt || 1); if (k < .3) Gfx.env('morning', 'noon', U.smooth(0, .3, k)); else if (k < .74) Gfx.env('noon', 'golden', U.smooth(.42, .74, k)); else Gfx.env('golden', 'sunset', U.smooth(.78, 1, k)); if (this.storm > .01) Gfx.env('noon', 'storm', this.storm); const cl = Math.exp(-(((c.y - W.seaY) / 8) ** 2)) * (Math.abs(c.x) < 60 ? .8 : 1); Gfx.u.uFog.value.x += cl * .0045 + wp * .004 + this.storm * this.storm * .03; const sn = U.smooth(40, 64, c.y) * .3 + U.smooth(175, 200, c.y) * .25; Gfx.snowfall(Math.min(1, sn + wp * .6 + this.storm), 1 + this.wd.x * wp * 26 - this.storm * 15, -1.5 - wp * 2, this.wd.z * wp * 26 + this.storm * 4, .015 + wp * .02 + this.storm * .02); Gfx.u.uWind.value.set(this.wd.x * wp * 1.3, 0, this.wd.z * wp * 1.3); Gfx.shadowAt(T3.set(P.x, P.y, P.z - 5), Gfx.quality ? 34 : 26);
    Gfx.focus(this.state === 'rag' || this.state === 'lie' || this.state === 'fly' ? this.D.center : T3.set(P.x, P.y + 1, P.z), this.state === 'talk' || this.state === 'done' ? 3.4 : 2.1); F.flash = this.state === 'rescue' ? F.flash : Math.max(0, F.flash - dt * 1.6); F.frost = U.damp(F.frost, Math.max(this.state === 'froz' ? .55 : 0, wp * .3, this.cold * .62), 4, dt); if (wp > .2 || this.shakeT > 0) Gfx.shake(Math.max(wp * .12, this.shakeT > 0 ? .3 : 0)); Snd.loop('wind', U.clamp(.05 + U.smooth(20, 200, y) * .16 + wp * .8 + (this.state === 'air' || this.state === 'fly' ? .2 : 0)), .7 + wp * .8); this.scarfUp(dt); FX.p.update(dt); this.umbUp(dt); UI.climb(this, dt);
  }
  scarfUp(dt) { const D = this.D; this.scarf.mesh.visible = D.visible && this.state !== 'froz' && !this.scarfOff; if (dt <= 0 || !this.scarf.mesh.visible) return; const v = D.velocity(T5), w = this.wp * (this.wk || 0); this.scarf.update(Math.min(dt, .033), D.at(B.che, .05, 1.34, -.1, v3()), v3(this.wd.x * w * 5 - v.x * .5 + .5, .4 - v.y * .3, this.wd.z * w * 5 - v.z * .5 + .3), v3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), this.W.h.bind(this.W)); }
  umbUp(dt) { this.umK = U.damp(this.umK, this.glide ? 1 : 0, this.glide ? 16 : 22, dt); const u = this.um; u.visible = this.umK > .03; if (!u.visible) return; const D = this.D; D.at(B.haR, -.655, .85, .03, T1); D.at(B.haL, .655, .85, .03, T2); u.position.copy(T1).lerp(T2, .5).addScaledVector(T3.set(0, 1, 0).applyQuaternion(D.q), 1.12); u.quaternion.copy(D.q); const k = this.umK, b = 1 + .05 * Math.sin(this.t * 11); u.scale.set(1.45 * k * b, 1.3 * (.6 + .4 * k), 1.45 * k * b); }
  dispose() { this.D.dispose(); this.ents.forEach(e => e.dispose()); this.bits.clear(); Gfx.u.uWind.value.set(0, 0, 0); Gfx.dispose(this.root); this.root.removeFromParent(); ['wind', 'rumble', 'fire', 'storm'].forEach(k => Snd.loop(k, 0)); }
}
// нос, глаза, брови и рот на плоскости лица: [x, y, радиус x, радиус y, что это]
ClimbMode.features = [[0, 3, 4.9, 6.9, 'nose'], [3.7, -.8, 2.8, 2.7, 'nose'], [-3.7, -.8, 2.8, 2.7, 'nose'], [9.6, 14.3, 7.5, 7.7, 'eye'], [-9.6, 14.3, 7.5, 7.7, 'eye'], [0, -14.8, 11.6, 3.4, 'lip'], [5.2, 24, 1.9, 1.7, 'brow'], [9.8, 25.4, 3.2, 2, 'brow'], [14.6, 24.4, 2.4, 1.8, 'brow'], [-5.2, 24, 1.9, 1.7, 'brow'], [-9.8, 25.4, 3.2, 2, 'brow'], [-14.6, 24.4, 2.4, 1.8, 'brow']];
