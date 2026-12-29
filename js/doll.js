'use strict';
// Физика и движения человечков.
// Кукла — 15 точек со связями. limp = 0: точки держат позу; limp = 1: полностью тряпичная.
// Мир W для столкновений: { h(x,z), n(x,z,out), hit(точка, радиус) → bool, ice }
const JN = ['pel', 'nek', 'hed', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'hiL', 'knL', 'foL', 'hiR', 'knR', 'foR'];
const JR = JN.map(k => v3(...J[k])); // позы покоя
const dist0 = (a, b) => JR[a].distanceTo(JR[b]);
const LINKS = [[0, 1], [0, 3], [0, 6], [1, 3], [1, 6], [3, 6], [0, 9], [0, 12], [9, 12], [1, 9], [1, 12], [3, 9], [6, 12], [3, 12], [6, 9], [1, 2], [2, 3], [2, 6], [3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11], [12, 13], [13, 14]].map(([a, b]) => [a, b, dist0(a, b), 0]);
// ограничения «не ближе, чем»: голова не проваливается в живот, колени не складываются насквозь
LINKS.push([2, 0, .66, 1], [5, 3, .2, 1], [8, 6, .2, 1], [11, 9, .26, 1], [14, 12, .26, 1], [10, 13, .17, 1], [11, 14, .17, 1], [5, 0, .24, 1], [8, 0, .24, 1], [5, 2, .24, 1], [8, 2, .24, 1], [10, 1, .34, 1], [13, 1, .34, 1]);
const PR = [.17, .13, .22, .1, .08, .09, .1, .08, .09, .13, .1, .11, .13, .1, .11]; // радиусы точек

const T1 = v3(), T2 = v3(), T3 = v3(), T4 = v3(), T5 = v3(), Tn = v3(), TQ = new Q4(), TQ2 = new Q4(), TM = new M4(), TE = new THREE.Euler();

const newPose = () => ({ pel: v3(), tor: new THREE.Euler(), tw: 0, head: new THREE.Euler(), hL: v3(), hR: v3(), fL: v3(), fR: v3(), ftL: new THREE.Euler(), ftR: new THREE.Euler(), eL: v3(), eR: v3(), kL: v3(), kR: v3() });
const blendPose = (a, b, t, out) => { for (const k in a) { if (a[k].isVector3) out[k].lerpVectors(a[k], b[k], t); else if (a[k].isEuler) out[k].set(U.lerp(a[k].x, b[k].x, t), U.lerp(a[k].y, b[k].y, t), U.lerp(a[k].z, b[k].z, t)); else out[k] = U.lerp(a[k], b[k], t); } return out; };

class Doll {
  constructor(geo, parent, scale = 1) {
    this.sk = new Skel(geo, 18, parent); this.parent = parent; this.scale = scale; this.pos = v3(); this.q = new Q4(); this.pose = newPose(); Pose.stand(this.pose, 0);
    this.p = JR.map(v => v.clone()); this.v = JR.map(() => v3()); this.t = JR.map(v => v.clone()); this.o = JR.map(() => v3()); this.w = new Float32Array(15);
    this.limp = 0; this.loose = 26; this.face = { mouth: 0, eyes: 1, brow: 0 }; this.blink = U.rand(1, 4); this.att = {}; this.footQL = new Q4(); this.footQR = new Q4(); this.groundFeet = null; this.hits = 0; this.grav = 13; this.bounce = .28; this.fric = .5; this.maxHit = 0; this.vis = true;
  }
  set visible(b) { this.vis = b; this.sk.mesh.visible = b; for (const k in this.att) this.att[k].mesh.visible = b; } get visible() { return this.vis; }
  attach(name, geo, bone, mat) { const m = geo.isObject3D ? geo : new THREE.Mesh(geo, mat || Mat.obj); m.castShadow = true; m.matrixAutoUpdate = false; this.parent.add(m); this.att[name] = { mesh: m, bone }; return m; }
  drop(name) { const a = this.att[name]; if (a) { a.mesh.removeFromParent(); delete this.att[name]; } }

  // поза → 15 мировых точек-целей
  solve(W) {
    const P = this.pose, t = this.t, s = this.scale, qp = TQ.setFromEuler(TE.set(P.tor.x, P.tor.y, P.tor.z, 'YXZ')), qc = TQ2.copy(qp).multiply(Doll.qa.setFromAxisAngle(UP, P.tw));
    const set = (i, x, y, z, q, o) => t[i].set(x, y, z).applyQuaternion(q).add(o);
    t[0].copy(P.pel); set(9, .1, -.04, 0, qp, t[0]); set(12, -.1, -.04, 0, qp, t[0]); set(1, 0, .44, 0, qp, t[0]); set(3, .2, -.06, 0, qc, t[1]); set(6, -.2, -.06, 0, qc, t[1]);
    set(2, 0, .32, .02, Doll.qa.copy(qc).multiply(Doll.qb.setFromEuler(TE.set(P.head.x * .35, 0, P.head.z * .5))), t[1]);
    t[5].copy(P.hL); t[8].copy(P.hR); t[11].copy(P.fL); t[14].copy(P.fR);
    if (this.groundFeet && W) for (const i of [11, 14]) { T1.copy(t[i]).multiplyScalar(s).applyQuaternion(this.q).add(this.pos); const dy = W.h(T1.x, T1.z) - this.pos.y; t[i].y += U.clamp(dy / s, -.42, .42) * this.groundFeet; }
    this.ik(3, 4, 5, .277, .277, P.eL); this.ik(6, 7, 8, .277, .277, P.eR); this.ik(9, 10, 11, .351, .351, P.kL); this.ik(12, 13, 14, .351, .351, P.kR);
    for (let i = 0; i < 15; i++) t[i].multiplyScalar(s).applyQuaternion(this.q).add(this.pos);
  }
  ik(a, m, b, l1, l2, hint) {
    const t = this.t, d = T1.subVectors(t[b], t[a]); let D = d.length() || 1e-4; d.multiplyScalar(1 / D); const L = Math.min(D, (l1 + l2) * .998); if (D > L) t[b].copy(t[a]).addScaledVector(d, L); D = Math.max(L, Math.abs(l1 - l2) + .02);
    const c = U.clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), h = l1 * Math.sqrt(1 - c * c), pr = T2.copy(hint).addScaledVector(d, -hint.dot(d)); if (pr.lengthSq() < 1e-6) pr.set(0, 0, 1); pr.normalize(); t[m].copy(t[a]).addScaledVector(d, l1 * c).addScaledVector(pr, h);
  }
  // поставить куклу в позу мгновенно
  snap(W) { this.solve(W); for (let i = 0; i < 15; i++) { this.p[i].copy(this.t[i]); this.v[i].set(0, 0, 0); } this.sync(); }

  step(dt, W) {
    const { p, v, t, o, w } = this, s = this.scale, L = this.limp; if (L < 1) this.solve(W); this.maxHit = 0;
    const kb = L <= 0 ? 1 : L >= 1 ? 0 : 1 - Math.exp(-dt * (2 + 70 * Math.pow(1 - L, 2.2))), kh = L <= 0 ? (this.loose ? 1 - Math.exp(-dt * this.loose) : 1) : kb * .7;
    for (let i = 0; i < 15; i++) {
      const arm = i === 5 || i === 8 || i === 4 || i === 7, k = arm ? kh : kb; o[i].copy(p[i]);
      if (k >= 1) { p[i].copy(t[i]); w[i] = 0; continue; }
      w[i] = 1; v[i].y -= this.grav * s * dt * (arm && L <= 0 ? .25 : 1); const m = v[i].length(), lim = 60 * s; if (m > lim) v[i].multiplyScalar(lim / m); p[i].addScaledVector(v[i], dt); if (k > 0) p[i].lerp(t[i], k);
    }
    const N = L > 0 ? 7 : 3; for (let n = 0; n < N; n++) for (const c of LINKS) {
      const a = c[0], b = c[1], W2 = w[a] + w[b]; if (!W2) continue; const A = p[a], Bp = p[b], len = c[2] * s; let dx = Bp.x - A.x, dy = Bp.y - A.y, dz = Bp.z - A.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5; if (c[3] && d > len) continue; d = (d - len) / d / W2; dx *= d; dy *= d; dz *= d; A.x += dx * w[a]; A.y += dy * w[a]; A.z += dz * w[a]; Bp.x -= dx * w[b]; Bp.y -= dy * w[b]; Bp.z -= dz * w[b];
    }
    const id = 1 / dt; for (let i = 0; i < 15; i++) {
      v[i].subVectors(p[i], o[i]).multiplyScalar(id); if (!w[i]) continue;
      if (W) { // рельеф и предметы
        const r = PR[i] * s, h = W.h(p[i].x, p[i].z) + r * .9; if (W.hit && L > .2 && W.hit(p[i], r, v[i])) this.maxHit = Math.max(this.maxHit, 6);
        if (p[i].y < h) { W.n(p[i].x, p[i].z, Tn); const dp = (h - p[i].y) * Tn.y; p[i].addScaledVector(Tn, dp); const vn = v[i].dot(Tn); if (vn < 0) { this.maxHit = Math.max(this.maxHit, -vn / s); v[i].addScaledVector(Tn, -vn * (1 + this.bounce)); } const f = Math.exp(-dt * 60 * this.fric * .16); v[i].multiplyScalar(f); }
      }
      if (L > 0) v[i].multiplyScalar(Math.exp(-dt * .12));
    }
    this.hits = this.maxHit; this.sync();
  }

  // толчок всей куклы + закрутка
  fling(vx, vy, vz, spin = 0) { const c = this.p[0]; for (let i = 0; i < 15; i++) { const r = T1.subVectors(this.p[i], c); T2.set(U.rand(-1, 1), U.rand(-1, 1), U.rand(-1, 1)).multiplyScalar(spin * .25); this.v[i].set(vx, vy, vz).add(T2).add(T3.crossVectors(this._ax || (this._ax = v3(1, 0, 0)), r).multiplyScalar(spin)); } }
  addVel(x, y, z) { for (const v of this.v) { v.x += x; v.y += y; v.z += z; } }
  spinAxis(x, y, z) { this._ax = v3(x, y, z).normalize(); return this; }
  get center() { return this.p[0]; }
  speed() { let s = 0; for (const v of this.v) s += v.length(); return s / 15; }
  velocity(out = v3()) { out.set(0, 0, 0); for (const v of this.v) out.add(v); return out.multiplyScalar(1 / 15); }

  // точки → матрицы костей
  sync() {
    const { p } = this, m = this.sk.m, s = this.scale, R = Doll.R; const frame = (xa, xb, ya, yb, q) => { T1.subVectors(p[xa], p[xb]).normalize(); T2.subVectors(p[yb], p[ya]).normalize(); T3.crossVectors(T1, T2); if (T3.lengthSq() < 1e-6) T3.set(0, 0, 1); T3.normalize(); T2.crossVectors(T3, T1).normalize(); TM.makeBasis(T1, T2, T3); return q.setFromRotationMatrix(TM); };
    const put = (b, j, q, pj = p[j], r = JR[j], sx = s) => { T4.copy(r).multiplyScalar(sx).applyQuaternion(q); T5.copy(pj).sub(T4); m[b].compose(T5, q, T3.setScalar(sx)); };
    const limb = (b, j0, j1, par, out) => { T1.subVectors(p[j1], p[j0]).normalize().applyQuaternion(TQ.copy(par).invert()); TQ2.setFromUnitVectors(R[j1], T1); out.copy(par).multiply(TQ2); put(b, j0, out); return out; };
    const qp = frame(9, 12, 0, 1, Doll.q0), qc = frame(3, 6, 0, 1, Doll.q1); put(B.pel, 0, qp); put(B.che, 1, qc);
    limb(B.hed, 1, 2, qc, Doll.q2); const lk = Doll.q2.multiply(TQ.setFromEuler(TE.set(this.pose.head.x * .65 * (1 - this.limp), this.pose.head.y * (1 - this.limp), this.pose.head.z * .5 * (1 - this.limp), 'YXZ'))); put(B.hed, 2, lk);
    for (const S of [0, 1]) {
      const a = S ? 6 : 3, b = S ? B.uaR : B.uaL; limb(b, a, a + 1, qc, Doll.q3); limb(b + 1, a + 1, a + 2, Doll.q3, Doll.q4); put(b + 2, a + 2, Doll.q4);
      const l = S ? 12 : 9, c = S ? B.thR : B.thL; limb(c, l, l + 1, qp, Doll.q3); limb(c + 1, l + 1, l + 2, Doll.q3, Doll.q4); const e = S ? this.pose.ftR : this.pose.ftL, fq = Doll.q5.copy(this.q).multiply(TQ.setFromEuler(TE.set(e.x, e.y, e.z, 'YXZ'))); fq.slerp(Doll.q4, U.clamp(this.limp * 1.4)); put(c + 2, l + 2, fq);
    }
    // лицо
    const F = this.face, H = m[B.hed], part = (b, x, y, z, sx, sy, sz, dy) => { m[b].makeTranslation(x, y + dy, z).scale(T1.set(sx, sy, sz)); m[b].multiply(TM.makeTranslation(-x, -y, -z)).premultiply(H); };
    const mo = U.clamp(F.mouth, 0, 1.6); part(B.mou, 0, 1.53, .16, .75 + .35 * mo, .28 + 1.35 * mo, 1, -.02 * mo); const bl = this.blink < .12 ? .12 : 1; part(B.eye, 0, 1.668, .16, F.eyes, F.eyes * bl, F.eyes, 0); part(B.bro, 0, 1.747, .18, 1, 1, 1, .035 * F.brow); if (this.fm) this.fm.set(Math.max(0, mo - .1), 1 - Math.min(1, F.eyes * bl), F.eyes, F.brow);
    for (const k in this.att) { const a = this.att[k]; a.mesh.matrix.copy(m[a.bone]); if (a.off) a.mesh.matrix.multiply(a.off); a.mesh.matrixWorldNeedsUpdate = true; }
  }
  tick(dt) { this.blink -= dt; if (this.blink < 0) this.blink = U.rand(1.6, 5); }
  at(bone, x, y, z, out = v3()) { return out.set(x, y, z).applyMatrix4(this.sk.m[bone]); }
  dispose() { this.sk.dispose(); for (const k in this.att) this.att[k].mesh.removeFromParent(); }
}
for (const k of ['qa', 'qb', 'q0', 'q1', 'q2', 'q3', 'q4', 'q5']) Doll[k] = new Q4();
{ const par = [0, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 10, 0, 12, 13]; Doll.R = JR.map((v, i) => (i === par[i] ? v3(0, 1, 0) : v.clone().sub(JR[par[i]]).normalize())); }

// ── Движения. Координаты — от точки на земле между ступнями, вперёд = +z ──
const Pose = {
  base(P) { P.pel.set(0, .84, 0); P.tor.set(0, 0, 0); P.tw = 0; P.head.set(0, 0, 0); P.hL.set(.36, .76, .06); P.hR.set(-.36, .76, .06); P.fL.set(.115, .12, 0); P.fR.set(-.115, .12, 0); P.ftL.set(0, .12, 0); P.ftR.set(0, -.12, 0); P.eL.set(.5, -.2, -.8); P.eR.set(-.5, -.2, -.8); P.kL.set(.12, 0, 1); P.kR.set(-.12, 0, 1); return P; },
  stand(P, t) { this.base(P); const b = Math.sin(t * 2.1); P.pel.y += .006 * b; P.hL.y += .012 * b; P.hR.y += .012 * b; P.head.y = Math.sin(t * .7) * .3; P.head.x = Math.sin(t * 1.1) * .06; P.tor.z = Math.sin(t * .9) * .02; return P; },
  walk(P, ph, run = 0, up = 0) { // ph — фаза в радианах, run 0..1, up — уклон
    this.base(P); const st = U.lerp(.25, .46, run), lift = U.lerp(.13, .30, run), leg = (f, a, S) => { const s = Math.sin(a), c = Math.cos(a); f.set(.105 * S, .12 + Math.max(0, c) * lift, -s * -st * .5 * 1.6 - .02); return c; };
    const cL = leg(P.fL, ph, 1), cR = leg(P.fR, ph + Math.PI, -1); P.ftL.x = -.5 * Math.max(0, cL) + .35 * Math.max(0, -Math.sin(ph)); P.ftR.x = -.5 * Math.max(0, cR) + .35 * Math.max(0, Math.sin(ph)); P.pel.y = .83 + .035 * Math.cos(ph * 2) * (1 + run); P.tor.x = .08 + .24 * run + up * .3; P.tor.z = .05 * Math.sin(ph); P.tw = -.34 * Math.sin(ph) * (1 + run * .4); P.head.x = -P.tor.x * .7; P.head.z = -.05 * Math.sin(ph);
    const ar = U.lerp(.26, .42, run); P.hL.set(.33, .84 + run * .18 + .08 * Math.abs(Math.sin(ph)), .08 - Math.sin(ph) * ar); P.hR.set(-.33, .84 + run * .18 + .08 * Math.abs(Math.sin(ph)), .08 + Math.sin(ph) * ar); return P;
  },
  climb(P, ph, move = 1) { // тело прижато к склону: +y вдоль стены вверх, +z в стену
    this.base(P); const a = Math.sin(ph), b = -a, r = .23 * move; P.pel.set(.05 * a, .74, -.06); P.tor.set(.12, 0, -.08 * a); P.head.set(-.45, .22 * a, 0); P.hL.set(.27, 1.52 + a * r, .2 + .1 * Math.max(0, Math.cos(ph)) * -move); P.hR.set(-.27, 1.52 + b * r, .2 + .1 * Math.max(0, -Math.cos(ph)) * -move); P.fL.set(.19, .30 + b * r * .8, .12); P.fR.set(-.19, .30 + a * r * .8, .12); P.ftL.set(-.5, .3, 0); P.ftR.set(-.5, -.3, 0); P.eL.set(.9, -.4, -.3); P.eR.set(-.9, -.4, -.3); P.kL.set(.75, .2, .1); P.kR.set(-.75, .2, .1); return P;
  },
  cling(P, t, w = 1) { // держится за ледоруб, а ветер треплет тело, как флаг
    const f = Math.sin(t * 13), g = Math.sin(t * 17 + 1); this.base(P); P.pel.set(.0, .74 + .06 * w * f, -.38 * w); P.tor.set(1.05 * w + .1 * f, .1 * g, .12 * f); P.head.set(-.6, .2 * g, 0); P.hL.set(.1, .92, .34); P.hR.set(-.06, 1.0, .36); P.fL.set(.16, .55 * w + .12 + .18 * f, -.92 * w); P.fR.set(-.16, .55 * w + .12 + .18 * g, -.92 * w); P.ftL.set(1.1, 0, 0); P.ftR.set(1.1, 0, 0); P.kL.set(.2, -.6, .6); P.kR.set(-.2, -.6, .6); return P;
  },
  // лыжник: crouch 0..1, lean −1..1, plow — торможение плугом, tuck — стойка скоростного спуска
  ski(P, t, o) {
    this.base(P); const c = o.crouch || 0, L = o.lean || 0, tk = o.tuck || 0, pl = o.plow || 0, bump = o.bump || 0; const h = .84 - .20 * c - .16 * tk - bump * .1; P.pel.set(-L * .20, h, -.10 - .14 * tk - .08 * c); P.tor.set(.38 + .55 * tk + .16 * c - .22 * pl, L * .22, L * .22); P.head.set(-P.tor.x * .9, -L * .25, L * -.16); const w = .13 + pl * .17 + Math.abs(L) * .035;
    P.fL.set(w - L * .10, .12 + Math.max(0, L) * .07, .03 + L * .07); P.fR.set(-w - L * .10, .12 + Math.max(0, -L) * .07, .03 - L * .07); const e = -L * .42; P.ftL.set(0, -pl * .38 + .015, e + pl * .22); P.ftR.set(0, pl * .38 - .015, e - pl * .22);
    const by = .92 - .16 * tk - .1 * c; P.hL.set(.40 - .24 * tk + pl * .1, by + .05 * Math.sin(t * 9) * (1 - tk) - L * .09, .36 + .12 * tk); P.hR.set(-.40 + .24 * tk - pl * .1, by + .05 * Math.cos(t * 8) * (1 - tk) + L * .09, .36 + .12 * tk); P.eL.set(.8, -.3, -.5); P.eR.set(-.8, -.3, -.5); return P;
  },
  air(P, t, o) { // в прыжке: группировка или «звёздочка»
    this.ski(P, t, { crouch: .8 }); const s = o.spread || 0, f = Math.sin(t * 11); P.pel.z = -.02; P.tor.x = .5 - s * .4; P.fL.set(.14 + s * .34, .34 + s * .05, .05); P.fR.set(-.14 - s * .34, .34 + s * .05, .05); P.ftL.set(-.12, -s * .3, s * .6); P.ftR.set(-.12, s * .3, -s * .6); P.hL.set(.55, 1.12 + .22 * f + s * .3, .12); P.hR.set(-.55, 1.12 - .22 * f + s * .3, .12); return P;
  },
  board(P, t, o) { this.base(P); const L = o.lean || 0; P.pel.set(0, .62, 0); P.tor.set(.25, .5, L * .3); P.head.set(-.2, .9, 0); P.fL.set(.0, .12, .3); P.fR.set(0, .12, -.3); P.ftL.set(0, 1.3, 0); P.ftR.set(0, 1.5, 0); P.kL.set(1, 0, .4); P.kR.set(1, 0, -.4); P.hL.set(.3, .95 + .06 * Math.sin(t * 5), .55); P.hR.set(-.1, 1.0 + .06 * Math.cos(t * 6), -.55); return P; },
  panic(P, t, run = 1) { this.walk(P, t * 17, run); P.hL.set(.34 + .12 * Math.sin(t * 23), 1.72 + .16 * Math.sin(t * 19), .04); P.hR.set(-.34 + .12 * Math.cos(t * 21), 1.72 + .16 * Math.cos(t * 18), .04); P.eL.set(1, .1, 0); P.eR.set(-1, .1, 0); P.head.set(-.12, .35 * Math.sin(t * 7), 0); return P; },
  cheer(P, t) { this.base(P); const j = Math.abs(Math.sin(t * 5.2)); P.pel.y += j * .22 - .06; P.fL.y += j * .2; P.fR.y += j * .2; P.fL.x += .05 * j; P.fR.x -= .05 * j; P.hL.set(.36, 1.66 + .12 * Math.sin(t * 10.4), .06); P.hR.set(-.36, 1.66 - .12 * Math.sin(t * 10.4), .06); P.eL.set(1, 0, 0); P.eR.set(-1, 0, 0); P.head.set(-.25, .2 * Math.sin(t * 3), 0); return P; },
  squat(P, t) { // пляска вприсядку
    this.base(P); const b = t * 7.4, s = Math.sin(b), k = Math.floor(b / Math.PI) % 2; P.pel.set(0, .46 + .1 * Math.abs(s), -.04); P.tor.set(-.06, 0, .06 * s); const e = Math.abs(s), F = k ? P.fL : P.fR, G = k ? P.fR : P.fL, S = k ? 1 : -1; F.set(.14 * S, .12 + .2 * e, .1 + .46 * e); G.set(-.13 * S, .12, .04); (k ? P.ftL : P.ftR).x = -.5 * e; P.kL.set(.55, 0, 1); P.kR.set(-.55, 0, 1); P.hL.set(-.08, .98, .26); P.hR.set(.08, .94, .24); P.eL.set(1, .25, .3); P.eR.set(-1, .25, .3); P.head.set(-.08, .18 * s, .1 * s); return P;
  },
  wave(P, t) { this.stand(P, t); P.hR.set(-.42 + .12 * Math.sin(t * 9), 1.74, .08); P.eR.set(-1, -.2, .1); P.head.z = .1; P.tor.z = .06; return P; },
  selfie(P, t) { this.stand(P, t); P.hR.set(-.3, 1.42, .5); P.eR.set(-1, -.4, 0); P.head.set(-.14, -.35, .22); P.hL.set(.3 + .02 * Math.sin(t * 12), 1.42, .22); P.eL.set(1, -.6, 0); P.pel.x = .05; P.tor.z = -.12; return P; },
  sit(P, t) { this.base(P); P.pel.set(0, .16, 0); P.tor.set(-.12, 0, .03 * Math.sin(t * 2)); P.fL.set(.17, .1, .58); P.fR.set(-.17, .1, .58); P.ftL.set(-.9, .2, 0); P.ftR.set(-.9, -.2, 0); P.kL.set(.2, 1, .2); P.kR.set(-.2, 1, .2); P.hL.set(.32, .1, -.18); P.hR.set(-.3, .1, -.18); P.head.set(.1, .4 * Math.sin(t * 1.3), .05); return P; },
  carry(P, ph, run = 0) { this.walk(P, ph, run); P.hL.set(.3, 1.16, .34); P.hR.set(-.3, 1.16, .34); P.eL.set(1, -.7, 0); P.eR.set(-1, -.7, 0); P.tor.x -= .08; return P; },
  cane(P, ph) { this.walk(P, ph, .05); P.tor.x = .46; P.head.x = -.42; P.pel.z = -.1; P.hR.set(-.32, .78, .46 + .1 * Math.sin(ph)); P.hL.set(.24, .92, -.06); P.eL.set(1, .2, -.4); return P; },
  chute(P, t) { this.base(P); const s = Math.sin(t * 2.2); P.tor.set(.08, 0, .1 * s); P.hL.set(.2, 1.86, 0); P.hR.set(-.2, 1.86, 0); P.eL.set(1, 0, .2); P.eR.set(-1, 0, .2); P.fL.set(.15, .2 + .06 * s, .1); P.fR.set(-.15, .2 - .06 * s, -.04); P.head.x = .15; return P; },
};

// ── Отлетевшие вещи: лыжи, шапки, камни ──
class Bits {
  constructor(parent, W, max = 60) { this.parent = parent; this.W = W; this.list = []; this.max = max; }
  add(obj, pos, q, vel, ang, r, o = {}) { const b = { obj, p: pos.clone(), q: q ? q.clone() : new Q4(), v: vel.clone(), w: ang.clone(), r, t: 0, life: o.life ?? 9, e: o.bounce ?? .38, f: o.fric ?? .72, g: o.g ?? 15, roll: o.roll || 0, on: null, keep: o.keep, hits: 0, flat: o.flat }; if (!obj.parent) this.parent.add(obj); obj.matrixAutoUpdate = true; obj.position.copy(b.p); obj.quaternion.copy(b.q); this.list.push(b); if (this.list.length > this.max) this.kill(this.list.find(x => !x.keep) || this.list[0]); return b; }
  // сорвать вещь с куклы и бросить
  tear(doll, name, vel, spin = 9) { const a = doll.att[name]; if (!a) return null; const m = a.mesh; doll.drop(name); m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere.center, g = new THREE.Group(), p = c.clone().applyMatrix4(m.matrix), q = new Q4(), s = v3(); m.matrix.decompose(T1, q, s); m.matrixAutoUpdate = true; m.position.copy(c).multiplyScalar(-s.x); m.quaternion.identity(); m.scale.copy(s); g.add(m); return this.add(g, p, q, vel, v3(U.rand(-1, 1), U.rand(-1, 1), U.rand(-1, 1)).multiplyScalar(spin), .12 * s.x); }
  kill(b) { const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); b.obj.removeFromParent(); b.dead = true; }
  update(dt) {
    for (const b of this.list.slice()) {
      b.t += dt; if (b.t > b.life && !b.keep) { this.kill(b); continue; } b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); const W = this.W, h = W.h(b.p.x, b.p.z) + b.r; let hit = 0;
      if (W.hit && !b.ghost && W.hit(b.p, b.r, b.v)) hit = 3;
      if (b.p.y < h) { W.n(b.p.x, b.p.z, Tn); const vn = b.v.dot(Tn); b.p.y = h; if (vn < 0) { hit = Math.max(hit, -vn); b.v.addScaledVector(Tn, -vn * (1 + (vn < -1.2 ? b.e : 0))); } const k = b.roll ? Math.exp(-dt * b.roll) : Math.exp(-dt * (1 - b.f) * 14); b.v.multiplyScalar(k); T1.crossVectors(Tn, b.v).multiplyScalar(1 / Math.max(b.r, .1)); b.w.lerp(T1, b.flat ? .06 : .22); if (b.flat) b.w.multiplyScalar(Math.exp(-dt * 3)); }
      const a = b.w.length(); if (a > .001) { TQ.setFromAxisAngle(T1.copy(b.w).multiplyScalar(1 / a), a * dt); b.q.premultiply(TQ); } b.obj.position.copy(b.p); b.obj.quaternion.copy(b.q); if (b.t > b.life - .6 && !b.keep) b.obj.scale.setScalar(Math.max(.01, (b.life - b.t) / .6)); if (hit && b.on) b.on(b, hit);
    }
  }
  clear() { for (const b of this.list.slice()) this.kill(b); }
}

// ── Лента: шарф, флажки ──
class Ribbon {
  constructor(parent, color, n = 8, len = .13, w = .085, c2) {
    this.n = n; this.len = len; this.w = w; this.p = Array.from({ length: n }, () => v3()); this.v = Array.from({ length: n }, () => v3()); const g = this.g = new THREE.BufferGeometry(), I = [], C = [], a = Geo.c(color), b = Geo.c(c2 ?? color);
    this.P = new Float32Array(n * 6); this.N = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const c = i % 3 === 2 || i === n - 1 ? b : a; C.push(c.r, c.g, c.b, 0, c.r, c.g, c.b, 0); if (i < n - 1) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); this.mesh = new THREE.Mesh(g, Mat.two); this.mesh.frustumCulled = false; this.mesh.castShadow = true; parent.add(this.mesh); this.first = true;
  }
  update(dt, x, wind, side, floor) { // x — точка крепления, wind — вектор ветра относительно ленты
    const { p, v, n, len } = this, t = Gfx.time; if (this.first || p[0].distanceTo(x) > 6) { p.forEach((q, i) => q.copy(x).add(v3(0, -i * len, 0))); v.forEach(q => q.set(0, 0, 0)); this.first = false; } p[0].copy(x);
    for (let i = 1; i < n; i++) { const o = T1.copy(p[i]), f = Math.sin(t * 14 - i * 1.1) * wind.length() * .22; v[i].x += (wind.x * 5 - v[i].x * 3.5) * dt; v[i].y += (wind.y * 5 - 9 - v[i].y * 3 + f * 6) * dt; v[i].z += (wind.z * 5 - v[i].z * 3.5) * dt; v[i].addScaledVector(side, f * dt * 9); p[i].addScaledVector(v[i], dt); T2.subVectors(p[i], p[i - 1]); const d = T2.length() || 1e-4; p[i].copy(p[i - 1]).addScaledVector(T2, len / d); if (floor) { const h = floor(p[i].x, p[i].z) + .04; if (p[i].y < h) p[i].y = h; } v[i].subVectors(p[i], o).multiplyScalar(1 / dt).clampLength(0, 40); }
    for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; T1.subVectors(b, a).normalize(); T2.copy(side).addScaledVector(T1, -side.dot(T1)).normalize(); T3.crossVectors(T1, T2); const w = this.w * (i ? 1 : .6), k = i * 6; for (const S of [0, 1]) { const q = S ? 1 : -1; this.P[k + S * 3] = p[i].x + T2.x * w * q; this.P[k + S * 3 + 1] = p[i].y + T2.y * w * q; this.P[k + S * 3 + 2] = p[i].z + T2.z * w * q; this.N[k + S * 3] = T3.x; this.N[k + S * 3 + 1] = T3.y; this.N[k + S * 3 + 2] = T3.z; } }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}
