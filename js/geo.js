'use strict';
// Сборщик моделей: простые формы сливаются в одну сетку с цветом и привязкой к костям
class Geo {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; this.K = []; this.W = []; this.sk = 0; }
  static c(h) { return h instanceof THREE.Color ? h : (Geo._c[h] || (Geo._c[h] = new THREE.Color(h))); }

  // g — геометрия three.js, color — цвет или функция(точка, нормаль, uv) → Color
  // o: at, r (поворот), s (масштаб), glo (0..1 блеск, 2 свет), skin (кость или функция), m (матрица)
  add(g, color, o = {}) {
    const m = o.m || Geo.mat(o.at, o.r, o.s), nm = new THREE.Matrix3().getNormalMatrix(m), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, base = this.P.length / 3, v = v3(), w = v3(), flip = m.determinant() < 0;
    const sk = o.skin ?? this.sk, fn = typeof color === 'function', c0 = fn ? null : Geo.c(color), gl = o.glo ?? 0;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      this.P.push(v.x, v.y, v.z); this.N.push(w.x, w.y, w.z);
      const c = fn ? color(v, w, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0) : c0, k = Geo.c(c); this.C.push(k.r, k.g, k.b, gl);
      if (typeof sk === 'function') { const q = sk(v); this.K.push(q[0], q[2] ?? 0, 0, 0); this.W.push(q[1], 1 - q[1], 0, 0); } else { this.K.push(sk, 0, 0, 0); this.W.push(1, 0, 0, 0); }
    }
    const ix = g.index, L = ix ? ix.count : p.count;
    for (let i = 0; i < L; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; flip ? this.I.push(base + a, base + c, base + b) : this.I.push(base + a, base + b, base + c); }
    return this;
  }
  static mat(at, r, s) {
    const m = new M4(), q = new Q4(); if (r) q.setFromEuler(new THREE.Euler(r[0], r[1], r[2], r[3] || 'YXZ'));
    return m.compose(at ? v3(at[0], at[1], at[2]) : v3(), q, s == null ? v3(1, 1, 1) : typeof s === 'number' ? v3(s, s, s) : v3(s[0], s[1], s[2]));
  }
  static cache(k, f) { return Geo._g[k] || (Geo._g[k] = f()); }
  // построить модель с сеткой пореже: для толпы издалека
  static thin(k, f) { const l = Geo.lod; Geo.lod = k; try { return f(); } finally { Geo.lod = l; } }
  static sg(n, lo) { return Geo.lod === 1 ? n : Math.max(lo, Math.round(n * Geo.lod)); }

  sph(r, c, o = {}) { const a = Geo.sg(o.seg || 14, r < .03 ? 4 : 6), b = Math.max(Geo.lod < 1 ? r < .03 ? 3 : 4 : 6, Math.round(a * .7)); const s = o.s == null ? 1 : o.s; return this.add(Geo.cache('s' + a + ',' + b, () => new THREE.SphereGeometry(1, a, b)), c, { ...o, s: typeof s === 'number' ? r * s : s.map(q => q * r) }); }
  box(x, y, z, c, o = {}) { const g = Geo.cache('b', () => new THREE.BoxGeometry(1, 1, 1)); return o.m ? this.add(g, c, { ...o, m: o.m.clone().multiply(Geo.mat(null, null, [x, y, z])) }) : this.add(g, c, { ...o, s: [x, y, z] }); }
  // коробка со скруглёнными краями; seg 1–2 — лёгкая: вся сетка уходит в фаску, грани остаются плоскими
  rbox(x, y, z, r, c, o = {}) {
    const sg = Geo.lod < 1 ? Math.min(o.seg || 3, Geo.lod < .75 ? 1 : 2) : o.seg || 3, k = `rb${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)},${r},${sg}`; const g = Geo.cache(k, () => {
      const s = sg * 2 + 1, g = new THREE.BoxGeometry(x, y, z, s, s, s), p = g.attributes.position, n = g.attributes.normal, v = v3(), q = v3(), h = v3(x / 2 - r, y / 2 - r, z / 2 - r);
      const T = (t, H, R) => { const u = t / (H + R); if (sg < 3) { const i = Math.round((u * .5 + .5) * s); return i <= sg ? -(H + R * (1 - i / sg)) : H + R * ((i - sg - 1) / sg); } return Math.abs(u) > .999 ? Math.sign(u) * (H + R) : u * (H + R); };
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.set(T(v.x, h.x, r), T(v.y, h.y, r), T(v.z, h.z, r)); q.set(U.clamp(v.x, -h.x, h.x), U.clamp(v.y, -h.y, h.y), U.clamp(v.z, -h.z, h.z)); v.sub(q); const l = v.length() || 1; v.multiplyScalar(1 / l); n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r); }
      return g;
    }); return this.add(g, c, o);
  }
  cyl(r1, r2, h, c, o = {}) { const a = Geo.sg(o.seg || 12, 5), k = `c${r1.toFixed(3)},${r2.toFixed(3)},${h.toFixed(3)},${a},${o.open ? 1 : 0}`; return this.add(Geo.cache(k, () => new THREE.CylinderGeometry(r1, r2, h, a, 1, !!o.open)), c, o); }
  cone(r, h, c, o = {}) { return this.cyl(0.0001, r, h, c, o); }
  tor(R, r, c, o = {}) { const a = Geo.sg(o.seg || 18, 8), b = Geo.sg(o.rs || 8, 4), k = `t${R.toFixed(3)},${r.toFixed(3)},${o.arc || 0},${a},${b}`; return this.add(Geo.cache(k, () => new THREE.TorusGeometry(R, r, b, a, o.arc || U.TAU)), c, o); }
  lathe(pts, c, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new V2(p[0], p[1])), Geo.sg(o.seg || 16, 7)), c, o); }
  // цилиндр между двумя точками
  rod(a, b, r1, r2, c, o = {}) { const A = v3(...a), B = v3(...b), d = B.clone().sub(A), L = d.length(), q = new Q4().setFromUnitVectors(UP, d.normalize()), m = new M4().compose(A.add(B).multiplyScalar(.5), q, v3(1, 1, 1)); if (o.pre) m.premultiply(o.pre); return this.cyl(r2, r1, L, c, { ...o, m }); }
  // труба по точкам; rad(t, угол) → радиус или [rx, rz]; ref — куда смотрит «перёд»
  tube(pts, rad, c, o = {}) {
    const S = Geo.sg(o.segs || 14, 3), R = Geo.sg(o.seg || 12, 6), cu = pts.length > 2 ? new THREE.CatmullRomCurve3(pts.map(p => v3(...p)), false, 'centripetal') : new THREE.LineCurve3(v3(...pts[0]), v3(...pts[1]));
    const ref = v3(...(o.ref || [0, 0, 1])), P = [], uv = [], I = [], cap = o.cap ?? true, T = v3(), X = v3(), Z = v3(), O = v3();
    const ring = (t, k, tc) => { cu.getPoint(tc, O); cu.getTangent(tc, T); X.crossVectors(T, ref).normalize(); if (X.lengthSq() < .01) X.set(1, 0, 0); Z.crossVectors(X, T).normalize(); for (let i = 0; i <= R; i++) { const a = i / R * U.TAU, q = rad(t, a), rx = (q.length ? q[0] : q) * k, rz = (q.length ? q[1] : q) * k, cs = Math.cos(a) * rx, sn = Math.sin(a) * rz; P.push(O.x + X.x * cs + Z.x * sn, O.y + X.y * cs + Z.y * sn, O.z + X.z * cs + Z.z * sn); uv.push(i / R, t); } };
    const rows = []; if (cap) rows.push([0, .02, 0], [0, .7, 0]); for (let s = 0; s <= S; s++) rows.push([s / S, 1, s / S]); if (cap) rows.push([1, .7, 1], [1, .02, 1]);
    rows.forEach(r => ring(r[0], r[1], r[2]));
    for (let s = 0; s < rows.length - 1; s++) for (let i = 0; i < R; i++) { const a = s * (R + 1) + i, b = a + R + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
    const n = g.attributes.normal; for (let s = 0; s < rows.length; s++) { const a = s * (R + 1), b = a + R, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    // направление нормалей наружу
    const c0 = cu.getPoint(.5), k = Math.floor(rows.length / 2) * (R + 1), d = v3(P[k * 3] - c0.x, P[k * 3 + 1] - c0.y, P[k * 3 + 2] - c0.z), nn = v3(n.getX(k), n.getY(k), n.getZ(k)); if (d.dot(nn) < 0) { for (let i = 0; i < I.length; i += 3) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; } g.setIndex(I); for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
    return this.add(g, c, o);
  }
  // плоская фигура с толщиной
  ext(pts, depth, c, o = {}) { const s = new THREE.Shape(pts.map(p => new V2(p[0], p[1]))), b = o.bevel ?? .02, g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: Geo.lod < 1 ? 1 : 2, curveSegments: 8 }); g.translate(0, 0, -depth / 2); return this.add(g, c, o); }
  // пучки меха по эллипсоиду
  fur(center, rad, n, len, c, o = {}) {
    const r = U.rng(o.seed || 3), g = Geo.cache('fur', () => new THREE.ConeGeometry(1, 1, 5, 1).translate(0, .5, 0)), d = v3(), t = v3(), down = o.down ?? .8;
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + r() * .5, q = Math.sqrt(1 - y * y); d.set(Math.cos(a) * q, y, Math.sin(a) * q); if (o.keep && !o.keep(d)) continue;
      t.set(d.x / rad[0], d.y / rad[1], d.z / rad[2]).normalize(); t.y -= down; t.normalize(); const l = len * (.7 + r() * .6), w = l * (o.w || .42);
      this.add(g, c, { ...o, m: new M4().compose(v3(center[0] + d.x * rad[0] * .93, center[1] + d.y * rad[1] * .93, center[2] + d.z * rad[2] * .93), new Q4().setFromUnitVectors(UP, t), v3(w, l, w)) });
    } return this;
  }
  // затемнение снизу и в складках: f(x,y,z,nx,ny,nz) → множитель
  shade(f) { const { P, N, C } = this; for (let i = 0; i < P.length / 3; i++) { const k = f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); C[i * 4] *= k; C[i * 4 + 1] *= k; C[i * 4 + 2] *= k; } return this; }
  xf(f) { const { P } = this, v = v3(); for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]); f(v); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z; } return this; }
  build(skin = false) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 4));
    if (skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.K, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.W, 4)); }
    g.setIndex(this.P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1)); g.userData.keep = true; g.computeBoundingSphere(); return g;
  }
}
Geo._c = {}; Geo._g = {}; Geo.lod = 1;

// Материалы и мелкие удобства
const Mat = {
  get obj() { return this._o || (this._o = Gfx.objMat()); }, get two() { return this._d || (this._d = Gfx.objMat({ side: 1 })); },
  get tree() { return this._t || (this._t = Gfx.objMat({ sway: .0009, side: 1, near: 1 })); }, get grass() { return this._g || (this._g = Gfx.objMat({ sway: .25, side: 1 })); }, get glass() { return this._gl || (this._gl = Gfx.objMat({ trans: 1, opacity: .45 })); },
};
const mesh = (g, o = {}) => { const m = new THREE.Mesh(g, o.mat || Mat.obj); m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; if (o.at) m.position.set(...o.at); if (o.ry) m.rotation.y = o.ry; if (o.s) m.scale.setScalar(o.s); return m; };

// Одна сетка с набором матриц вместо костей: дёшево для видеокарты
class Skel {
  constructor(geo, n, parent, mat) {
    this.m = Array.from({ length: n }, () => new M4()); const sk = new THREE.Skeleton(this.m.map(matrixWorld => ({ matrixWorld })), this.m.map(() => new M4()));
    this.mesh = new THREE.SkinnedMesh(geo, mat || Mat.obj); this.mesh.bind(sk, new M4()); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.skeleton = sk; if (parent) parent.add(this.mesh);
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.skeleton.dispose(); }
}

// Зверь: части с шарнирами. def: {имя: [родитель, [x,y,z]]}
class Rig {
  constructor(def, geo, parent, mat) {
    this.names = Object.keys(def); this.ix = {}; this.names.forEach((n, i) => (this.ix[n] = i)); this.piv = this.names.map(n => v3(...def[n][1])); this.par = this.names.map(n => (def[n][0] == null ? -1 : this.ix[def[n][0]]));
    this.r = {}; this.p = {}; this.s = {}; this.names.forEach(n => { this.r[n] = new THREE.Euler(0, 0, 0, 'YXZ'); this.p[n] = v3(); this.s[n] = v3(1, 1, 1); });
    this.sk = new Skel(geo, this.names.length, parent, mat); this.w = this.names.map(() => new M4()); this.root = new M4(); this.pos = v3(); this.q = new Q4(); this.scale = 1; this.vis = true;
  }
  update() {
    const q = Rig.q, a = Rig.a, b = Rig.b, o = Rig.o; this.root.compose(this.pos, this.q, a.setScalar(this.scale));
    for (let i = 0; i < this.names.length; i++) {
      const n = this.names[i], pi = this.par[i], pv = this.piv[i]; q.setFromEuler(this.r[n]); a.copy(pv); if (pi >= 0) a.sub(this.piv[pi]); a.add(this.p[n]); o.compose(a, q, this.s[n]); this.w[i].multiplyMatrices(pi >= 0 ? this.w[pi] : this.root, o); this.sk.m[i].multiplyMatrices(this.w[i], o.makeTranslation(-pv.x, -pv.y, -pv.z));
    }
    this.sk.mesh.visible = this.vis;
  }
  // мировая точка на части
  at(n, x, y, z, out = v3()) { return out.set(x, y, z).applyMatrix4(this.sk.m[this.ix[n]]); }
  dispose() { this.sk.dispose(); }
}
Rig.q = new Q4(); Rig.a = v3(); Rig.b = v3(); Rig.o = new M4();
