'use strict';
// Общие помощники: математика, шум, случайность. Работает и в браузере, и в Node (для генератора рельефа).
const U = {
  TAU: Math.PI * 2,
  clamp: (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  lerp: (a, b, t) => a + (b - a) * t,
  inv: (a, b, x) => U.clamp((x - a) / (b - a)),
  smooth(a, b, x) { const t = U.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); },
  // плавное приближение, не зависящее от частоты кадров
  damp: (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)),
  angDelta(a, b) { let d = (b - a) % U.TAU; if (d > Math.PI) d -= U.TAU; if (d < -Math.PI) d += U.TAU; return d; },
  dampAng: (a, b, k, dt) => a + U.angDelta(a, b) * (1 - Math.exp(-k * dt)),
  sign: x => (x < 0 ? -1 : 1),

  // Генератор случайных чисел с зерном: одинаковое зерно — одинаковый мир
  rng(seed) {
    let a = seed >>> 0;
    const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.range = (lo, hi) => lo + (hi - lo) * f();
    f.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * f());
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    f.sign = () => (f() < .5 ? -1 : 1);
    return f;
  },
  rand: (lo = 0, hi = 1) => lo + (hi - lo) * Math.random(),
  pick: arr => arr[Math.floor(Math.random() * arr.length)],
  shuffle(a, r = Math.random) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
};

// Градиентный шум
{
  const perm = new Uint8Array(512), r = U.rng(4444), p = [];
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const GX = new Float32Array(256), GY = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const a = i / 256 * U.TAU; GX[i] = Math.cos(a); GY[i] = Math.sin(a); }
  U.perm = perm;
  // шум примерно от -1 до 1; period задаёт бесшовность (степень двойки не больше 256)
  U.noise = (x, y, period = 256) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, m = period - 1;
    const X = xi & m, Y = yi & m, X1 = (xi + 1) & m, Y1 = (yi + 1) & m;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = perm[perm[X & 255] + (Y & 255)], b = perm[perm[X1 & 255] + (Y & 255)];
    const c = perm[perm[X & 255] + (Y1 & 255)], d = perm[perm[X1 & 255] + (Y1 & 255)];
    const n00 = GX[a] * fx + GY[a] * fy, n10 = GX[b] * (fx - 1) + GY[b] * fy;
    const n01 = GX[c] * fx + GY[c] * (fy - 1), n11 = GX[d] * (fx - 1) + GY[d] * (fy - 1);
    return 1.5 * (n00 + (n10 - n00) * u + (n01 - n00) * v + (n00 - n10 - n01 + n11) * u * v);
  };
  U.fbm = (x, y, oct = 4, gain = .5, lac = 2) => {
    let s = 0, a = 1, n = 0;
    for (let i = 0; i < oct; i++) { s += a * U.noise(x, y); n += a; a *= gain; x = x * lac + 17.3; y = y * lac - 9.1; }
    return s / n;
  };
  // «Хребтовый» шум: острые гребни, как у настоящих вершин
  U.ridged = (x, y, oct = 5, gain = .5, lac = 2.05) => {
    let s = 0, a = 1, n = 0, w = 1;
    for (let i = 0; i < oct; i++) {
      let v = 1 - Math.abs(U.noise(x, y)); v *= v;
      s += a * v * w; n += a; w = U.clamp(v * 1.6); a *= gain; x = x * lac + 31.7; y = y * lac + 11.9;
    }
    return s / n;
  };
  U.hash = (x, y = 0, z = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
}

// Карта высот: интерполяция, нормали, упаковка
class HeightMap {
  // nx, nz — число узлов; x0,z0 — угол; step — шаг
  constructor(nx, nz, x0, z0, step, data) { this.nx = nx; this.nz = nz; this.x0 = x0; this.z0 = z0; this.step = step; this.h = data || new Float32Array(nx * nz); }
  at(i, j) { return this.h[U.clamp(j, 0, this.nz - 1) * this.nx + U.clamp(i, 0, this.nx - 1)]; }
  height(x, z) {
    const fx = U.clamp((x - this.x0) / this.step, 0, this.nx - 1.001), fz = U.clamp((z - this.z0) / this.step, 0, this.nz - 1.001);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * this.nx + i, h = this.h;
    const a = h[k], b = h[k + 1], c = h[k + this.nx], d = h[k + this.nx + 1];
    // та же диагональ, что у сетки: ноги не проваливаются
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  normal(x, z, out, e = this.step) {
    const hx = this.height(x + e, z) - this.height(x - e, z), hz = this.height(x, z + e) - this.height(x, z - e);
    const l = Math.hypot(hx, 2 * e, hz) || 1; out.x = -hx / l; out.y = 2 * e / l; out.z = -hz / l; return out;
  }
  inside(x, z, pad = 0) { return x > this.x0 + pad && z > this.z0 + pad && x < this.x0 + (this.nx - 1) * this.step - pad && z < this.z0 + (this.nz - 1) * this.step - pad; }
  static unpack(o) {
    const s = atob(o.data), n = o.nx * o.nz, h = new Float32Array(n), k = (o.hi - o.lo) / 65535;
    for (let i = 0; i < n; i++) h[i] = o.lo + (s.charCodeAt(i) | s.charCodeAt(i + n) << 8) * k;
    return new HeightMap(o.nx, o.nz, o.x0, o.z0, o.step, h);
  }
}
