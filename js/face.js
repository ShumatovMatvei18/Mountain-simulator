'use strict';
// Своё лицо у героев. Фото → рисованное лицо 256×256 → накладка на голову с живым ртом, глазами и бровями.
// Всё считается на устройстве и лежит в localStorage: фото никуда не уходит.
const FC = { x: .083, eye: 1.662, mou: 1.502, x0: -.2, y0: 1.4, w: .4, N: 256, key: 'mountain-simulator-faces' }; // место глаз и рта на голове, метры
const FROLE = { climb: ['climber', _t('Альпинист')], ski: ['skier', _t('Лыжник')], para: ['para', _t('Парашютист')] };

// ── Обработка фото ──
const FacePix = {
  lum: (r, g, b) => .299 * r + .587 * g + .114 * b,
  blur(a, w, h, s) { // три прохода скользящим средним ≈ гаусс
    const r = Math.max(1, Math.round(s * .95)), n = r * 2 + 1; let p = a, q = new Float32Array(a.length);
    for (let k = 0; k < 3; k++) { for (let y = 0; y < h; y++) { let t = 0; const o = y * w; for (let i = -r; i <= r; i++) t += p[o + U.clamp(i, 0, w - 1)]; for (let x = 0; x < w; x++) { q[o + x] = t / n; t += p[o + Math.min(w - 1, x + r + 1)] - p[o + Math.max(0, x - r)]; } } const z = new Float32Array(a.length); for (let x = 0; x < w; x++) { let t = 0; for (let i = -r; i <= r; i++) t += q[U.clamp(i, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { z[y * w + x] = t / n; t += q[Math.min(h - 1, y + r + 1) * w + x] - q[Math.max(0, y - r) * w + x]; } } p = z; }
    return p;
  },
  // мазки кистью: каждый пиксель берёт цвет самого ровного из четырёх соседних квадратов
  paint(C, w, h, r) {
    const O = C.map(c => new Float32Array(c.length)); const S = C.map(c => { const s = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let t = 0; for (let x = 0; x < w; x++) { t += c[y * w + x]; s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + t; } } return s; }), L = C[0].map((v, i) => this.lum(v, C[1][i], C[2][i])), S1 = new Float64Array((w + 1) * (h + 1)), S2 = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let t = 0, u = 0; for (let x = 0; x < w; x++) { const l = L[y * w + x]; t += l; u += l * l; const i = (y + 1) * (w + 1) + x + 1, j = i - w - 1; S1[i] = S1[j] + t; S2[i] = S2[j] + u; } }
    const box = (s, a, b, c, d) => s[d * (w + 1) + c] - s[b * (w + 1) + c] - s[d * (w + 1) + a] + s[b * (w + 1) + a];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let R = 0, G = 0, B0 = 0, W = 0; for (let k = 0; k < 4; k++) { const a = Math.max(0, k & 1 ? x : x - r), c = Math.min(w, (k & 1 ? x + r : x) + 1), b = Math.max(0, k & 2 ? y : y - r), d = Math.min(h, (k & 2 ? y + r : y) + 1), n = (c - a) * (d - b), m = box(S1, a, b, c, d) / n, v = Math.max(0, box(S2, a, b, c, d) / n - m * m), q = 1 / Math.pow(v + 1e-5, 2); W += q; R += q * box(S[0], a, b, c, d) / n; G += q * box(S[1], a, b, c, d) / n; B0 += q * box(S[2], a, b, c, d) / n; } const i = y * w + x; O[0][i] = R / W; O[1][i] = G / W; O[2][i] = B0 / W; }
    return O;
  },
  // src — картинка, p — точки {l, r, m} в её пикселях (l — левый глаз на снимке), o.light −1..1
  make(src, p, o = {}) {
    const N = FC.N, M = 384, mx = (p.l.x + p.r.x) / 2, my = (p.l.y + p.r.y) / 2, ex = p.r.x - p.l.x, ey = p.r.y - p.l.y, d = Math.max(4, Math.hypot(ex, ey)), ux = ex / d, uy = ey / d, dm = U.clamp(((p.m.x - mx) * -uy + (p.m.y - my) * ux) / d, .55, 1.7), lm = U.clamp(((p.m.x - mx) * ux + (p.m.y - my) * uy) / d, -.5, .5);
    // рабочий снимок: глаза на горизонтали, расстояние между ними M/3.4, запас по краям
    const K = M / 3.4, k = K / d, cv = this.cv || (this.cv = document.createElement('canvas')); cv.width = cv.height = M; const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#c99'; g.fillRect(0, 0, M, M); g.imageSmoothingQuality = 'high'; g.setTransform(ux * k, -uy * k, uy * k, ux * k, M / 2 - (mx * ux + my * uy) * k, M * .38 - (-mx * uy + my * ux) * k); g.drawImage(src, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    const D = g.getImageData(0, 0, M, M).data, HL = [], C = [0, 1, 2].map(() => new Float32Array(N * N)), E = FC.eye - FC.mou, px = FC.w / N;
    // тёмный снимок светлее: смотрим на самые светлые места кадра (белки, зубы, фон), а не на кожу
    for (let i = 0; i < M * M; i += 7) HL.push(this.lum(D[i * 4], D[i * 4 + 1], D[i * 4 + 2]) / 255); HL.sort((a, b) => a - b); const ex0 = U.clamp(.86 / Math.max(.1, HL[HL.length * .975 | 0]), 1, 2.6);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { // мультяшные глаза побольше, рот чуть шире
      let X = FC.x0 + (i + .5) * px, Y = FC.y0 + FC.w - (j + .5) * px; for (const S of [1, -1]) { const x = X - FC.x * S, y = Y - FC.eye, q = Math.hypot(x, y * 1.2) / .062; if (q < 1) { const z = 1 - .27 * Math.pow(1 - q * q, 1.5); X = FC.x * S + x * z; Y = FC.eye + y * z; } } { const x = X, y = Y - FC.mou, q = Math.hypot(x * .8, y * 1.3) / .06; if (q < 1) { const z = 1 - .12 * (1 - q * q); X = x * z; Y = FC.mou + y * z; } }
      const t = (FC.eye - Y) / E, sx = X / (2 * FC.x) + lm * U.clamp(t, 0, 1.4), sy = t > 0 ? t * dm : t * E / (2 * FC.x), u = U.clamp(M / 2 + sx * K, 0, M - 1.01), v = U.clamp(M * .38 + sy * K, 0, M - 1.01), x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, a = (y0 * M + x0) * 4, b = a + M * 4, n = j * N + i;
      for (let c = 0; c < 3; c++) C[c][n] = ((D[a + c] * (1 - fx) + D[a + 4 + c] * fx) * (1 - fy) + (D[b + c] * (1 - fx) + D[b + 4 + c] * fx) * fy) / 255 * ex0;
    }
    const at = (x, y) => [Math.round((x - FC.x0) / px), Math.round((FC.y0 + FC.w - y) / px)], med = L => { L.sort((a, b) => a[3] - b[3]); const m = L.slice(L.length * .4 | 0, Math.max(1, L.length * .75 | 0)); return [0, 1, 2].map(c => m.reduce((s, q) => s + q[c], 0) / m.length); }, pick = B => { const L = []; for (const [x0, y0, x1, y1] of B) { const [a, d0] = at(x0, y0), [b, c0] = at(x1, y1); for (let j = c0; j < d0; j += 2) for (let i = a; i < b; i += 2) { const n = j * N + i, q = [C[0][n], C[1][n], C[2][n]]; q[3] = this.lum(...q); L.push(q); } } return L; };
    // выравниваем свет, но оттенок кожи оставляем как на снимке
    let L = C[0].map((v, i) => this.lum(v, C[1][i], C[2][i])); let sk = med(pick([[-.1, 1.56, -.05, 1.62], [.05, 1.56, .1, 1.62], [-.03, 1.7, .03, 1.73]])); const sl = this.lum(...sk), big = this.blur(L, N, N, 30), li = 1 + .45 * (o.light || 0);
    for (let i = 0; i < N * N; i++) { const q = Math.pow(U.clamp(sl / Math.max(.05, big[i]), .6, 1.7), .6) * li; for (const c of C) c[i] = Math.min(1, c[i] * q); } L = C[0].map((v, i) => this.lum(v, C[1][i], C[2][i]));
    // контуры: тёмные тонкие места снимка
    const a = this.blur(L, N, N, 1.1), b = this.blur(L, N, N, 4.2), ink = L.map((_, i) => U.smooth(.035, .16, (b[i] - a[i]) / (b[i] + .12)));
    let O = this.paint(C, N, N, 4); O = this.paint(O, N, N, 3); sk = med(pick([[-.1, 1.56, -.05, 1.62], [.05, 1.56, .1, 1.62]]).map(q => [...q])); const s0 = this.lum(...sk);
    const sat = (c, k) => { const l = this.lum(...c); return c.map(v => U.clamp(l + (v - l) * k)); }; const S = sat(sk, 1.18), out = new ImageData(N, N), q = [0, 0, 0];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const n = j * N + i, X = FC.x0 + (i + .5) * px, Y = FC.y0 + FC.w - (j + .5) * px; for (let c = 0; c < 3; c++) q[c] = O[c][n]; let l = this.lum(...q); const v = l * 7, f = Math.floor(v), l2 = (f + U.smooth(.32, .68, v - f)) / 7, kk = l > .02 ? U.lerp(1, l2 / l, .55) : 1; let R = sat([q[0] * kk, q[1] * kk, q[2] * kk], 1.28);
      const e = ink[n] * .78, y = Y - 1.56, rr = Math.hypot(X / .17, y / (y > 0 ? .3 : .176)), ed = U.smooth(.8, 1, rr), blush = .16 * Math.exp(-(Math.pow(Math.abs(X) - .1, 2) + Math.pow(Y - 1.575, 2)) / .0012); // к краю лицо переходит в ровный цвет кожи
      for (let c = 0; c < 3; c++) { let z = R[c] * (1 - e) + e * [.2, .1, .08][c] * U.clamp(s0 * 1.6, .3, 1); z = U.lerp(z, z * [1.12, .82, .8][c], blush); out.data[n * 4 + c] = 255 * U.lerp(z, S[c], ed); } out.data[n * 4 + 3] = 255;
    }
    // цвет волос: над лбом и у висков, самое тёмное из непохожего на кожу
    const cs = (x, y) => { const u = U.clamp(M / 2 + x * K, 0, M - 1) | 0, v = U.clamp(M * .38 + y * K, 0, M - 1) | 0, a = (v * M + u) * 4; const c = [D[a], D[a + 1], D[a + 2]].map(v => Math.min(1, v / 255 * ex0)); c[3] = this.lum(...c); return c; }, H = []; for (let x = -.55; x <= .56; x += .06) for (let y = -1.12; y <= -.78; y += .05) H.push(cs(x, y)); H.sort((a, b) => a[3] - b[3]); const hq = H.slice(H.length * .1 | 0, H.length * .5 | 0); let hr = [0, 1, 2].map(c => hq.reduce((s, q) => s + q[c], 0) / hq.length); if (Math.hypot(hr[0] - sk[0] / li, hr[1] - sk[1] / li, hr[2] - sk[2] / li) < .16) hr = sk.map(v => v * .4); hr = hr.map(v => U.clamp(v, .06, .85));
    const r = document.createElement('canvas'); r.width = r.height = N; r.getContext('2d').putImageData(out, 0, 0); const hex = c => (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255); return { cv: r, skin: hex(S), hair: hex(hr) };
  },

  // ── Поиск лица: рамка каскадом, глаза — каскадом и по тёмным пятнам внутри рамки ──
  lib() { return this._lib || (this._lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/tracking.min.js'; s.onload = () => ok(self.tracking); s.onerror = no; document.head.append(s); })); },
  async find(src) {
    const T = await this.lib(), W0 = src.width, H0 = src.height, k = Math.min(1, 300 / Math.max(W0, H0)), w = Math.round(W0 * k), h = Math.round(H0 * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, w, h); const im = g.getImageData(0, 0, w, h), V = T.ViolaJones, C = V.classifiers, sc = U.clamp(Math.min(w, h) / 20 / 5, 1, 3);
    let F = V.detect(im.data, w, h, sc, 1.15, 1.6, .1, C.face); if (!F.length) F = V.detect(im.data, w, h, 1, 1.12, 1.3, 0, C.face); if (!F.length) return null; F.sort((a, b) => (b.total || 1) * b.width - (a.total || 1) * a.width); const f = F[0], L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = this.lum(im.data[i * 4], im.data[i * 4 + 1], im.data[i * 4 + 2]) / 255;
    // лицо вырезаем крупно: глаза ищем уже в нём
    const s = f.width, A = this.blur(L, w, h, Math.max(1, s * .028)), Bg = this.blur(L, w, h, Math.max(2, s * .11)), eye = (cx, cy) => { let b = -9, r = null; for (let y = f.y + s * .27; y < f.y + s * .52; y++) for (let x = f.x + s * (cx - .13); x < f.x + s * (cx + .13); x++) { const i = (y | 0) * w + (x | 0), v = (Bg[i] - A[i]) / (Bg[i] + .1) - 2.2 * Math.pow((x - f.x) / s - cx, 2) - 5 * Math.pow((y - f.y) / s - cy, 2); if (v > b) { b = v; r = { x, y }; } } return r; };
    let l = eye(.31, .41), r = eye(.69, .41); if (Math.abs(l.y - r.y) > s * .13) { l = { x: f.x + s * .31, y: f.y + s * .4 }; r = { x: f.x + s * .69, y: f.y + s * .4 }; }
    const mx = (l.x + r.x) / 2, my = (l.y + r.y) / 2, e = Math.hypot(r.x - l.x, r.y - l.y), a = Math.atan2(r.y - l.y, r.x - l.x), pt = (u, v) => ({ x: mx + (u * Math.cos(a) - v * Math.sin(a)) * e, y: my + (u * Math.sin(a) + v * Math.cos(a)) * e }); let bm = -9, m = pt(0, 1.02); for (let v = .82; v < 1.28; v += .02) { let q = 0; for (let u = -.24; u <= .24; u += .06) { const p = pt(u, v), i = U.clamp(p.y | 0, 0, h - 1) * w + U.clamp(p.x | 0, 0, w - 1); q += (Bg[i] - A[i]) / (Bg[i] + .1); } q = q / 9 - 1.1 * Math.pow(v - 1.03, 2); if (q > bm) { bm = q; m = pt(0, v); } }
    const up = p => ({ x: p.x / k, y: p.y / k }); return { l: up(l), r: up(r), m: up(m) };
  },
};

const MyFace = {
  d: {}, tex: {}, live: null,
  async load() { try { this.d = JSON.parse(localStorage.getItem(FC.key) || '{}') || {}; } catch (_) { this.d = {}; } await Promise.all(Object.keys(this.d).map(k => (FROLE[k] && this.d[k] && this.d[k].img ? new Promise(ok => { const i = new Image(); i.onload = () => { this.tex[k] = this.mkTex(i); ok(); }; i.onerror = () => { delete this.d[k]; ok(); }; i.src = this.d[k].img; }) : delete this.d[k]))); },
  put() { try { localStorage.setItem(FC.key, JSON.stringify(this.d)); return true; } catch (_) { return false; } },
  mkTex(i) { const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.keep = true; t.needsUpdate = true; return t; },
  set(k, f) { const o = this.tex[k]; if (o) o.dispose(); if (f) { this.d[k] = { img: f.cv.toDataURL('image/jpeg', .92), skin: f.skin, hair: f.hair }; this.tex[k] = this.mkTex(f.cv); } else { delete this.d[k]; delete this.tex[k]; } return this.put(); },

  // накладка на лицо: передняя половина головы с носом, uv — вид спереди
  geo() { return Mdl.geo('faceMask', () => {
    const g = new Geo(); g.add(new THREE.SphereGeometry(.2, 48, 40, 0, Math.PI, 0, Math.PI), 0xffffff, { at: [0, 1.62, .02], s: [1.012, 1.072, .995] }); const bp = (x, y, a, b) => Math.exp(-(x * x) / (a * a) - (y * y) / (b * b));
    g.xf(v => { const x = v.x, y = v.y, f = U.smooth(.02, .1, v.z); v.z += f * (.040 * bp(x, y - 1.583, .021, y > 1.583 ? .042 : .017) + .010 * bp(x, y - 1.577, .042, .018) + .008 * bp(x, y - 1.5, .055, .02) + .012 * bp(x, y - 1.435, .05, .025) - .007 * (bp(x - FC.x, y - FC.eye, .034, .022) + bp(x + FC.x, y - FC.eye, .034, .022))); });
    const q = g.build(); q.computeVertexNormals(); const p = q.attributes.position, n = q.attributes.normal, c = q.attributes.color, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getY(i); const k = .86 + .14 * U.clamp(n.getY(i) * .5 + .7); c.setXYZW(i, k, k, k, 0); } q.setAttribute('fuv', new THREE.BufferAttribute(uv, 2)); return q;
  }); },
  mat(tex, skin) {
    const m = Gfx.objMat(), u = m.userData.f = { fMap: { value: tex }, fSt: { value: new THREE.Vector4(0, 0, 1, 0) }, fSk: { value: new THREE.Color(skin) } }, b = m.onBeforeCompile;
    m.onBeforeCompile = s => {
      b(s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 fuv; varying vec2 vFu;\nvoid main() { vFu = fuv;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D fMap; uniform vec4 fSt; uniform vec3 fSk; varying vec2 vFu;
vec3 faceCol(vec2 p) {
  const vec2 E = vec2(${FC.x}, ${FC.eye}); const float my = ${FC.mou}; vec2 d = vec2(abs(p.x) - E.x, p.y - E.y); float sg = p.x < 0. ? -1. : 1.;
  // рот: нижняя губа и подбородок уезжают вниз, внутри темно, зубы и язык
  float mw = .046 + .006 * fSt.x, o = .043 * fSt.x, g = o * sqrt(max(0., 1. - p.x * p.x / (mw * mw)));
  if (g > .001 && p.y < my && p.y > my - g) { float dy = my - p.y; vec3 c = mix(vec3(.16, .012, .016), vec3(.03, .003, .005), dy / g); if (g > .012 && dy < .0105 && abs(p.x) < mw * .78) c = vec3(.86, .84, .78); vec2 t = vec2(p.x / (mw * .62), (p.y - (my - o)) / (o * .5 + .001)); if (o > .02 && dot(t, t) < 1.) c = vec3(.62, .11, .13); return c; }
  if (p.y < my) p.y += g * (1. - smoothstep(0., .1, my - g - p.y));
  // глаза: удивился — больше, моргнул — веко сверху
  float rr = length(d * vec2(1., 1.2)), k = 1. - smoothstep(.02, .052, rr), wd = max(fSt.z, 1.) - 1.; vec2 q = d / (1. + wd * k * 1.1);
  float br = exp(-d.x * d.x / .0016 - (d.y - .036) * (d.y - .036) / .00042); q.y -= fSt.w * .011 * br;
  vec2 pe = vec2(sg * (E.x + q.x), E.y + q.y); float wt = max(k, clamp(br * 1.4, 0., 1.)); p = mix(p, pe, step(.001, wt));
  vec2 uv = (p - vec2(${FC.x0}, ${FC.y0.toFixed(2)})) / ${FC.w}; vec3 c = texture2D(fMap, uv).rgb;
  float hh = .0175 * (1. - pow(abs(d.x) / .037, 2.)); if (fSt.y > .02 && hh > 0. && abs(d.y) < hh) { float lid = mix(hh, -hh, fSt.y); if (d.y > lid) { c = fSk * .9; if (d.y < lid + .0042) c = vec3(.05, .025, .02); } }
  return c;
}
void main() {`).replace('float glo = vColor.a;', 'float glo = 0.; diffuseColor.rgb *= faceCol(vFu);');
    };
    m.customProgramCacheKey = () => 'objFace'; return m;
  },
  // надеть лицо роли k на куклу D (или снять, если лица нет)
  apply(D, k, f = this.d[k], tex = this.tex[k]) {
    D.drop('face'); D.fm = null; const c = Mdl.cast[FROLE[k][0]]; if (!f || !tex) { D.sk.mesh.geometry = Mdl.human(c); return D; }
    D.sk.mesh.geometry = Mdl.human({ ...c, face: 1, skin: f.skin, hair: f.hair }); const m = this.mat(tex, f.skin), a = D.attach('face', this.geo(), B.hed, m); a.castShadow = false; a.receiveShadow = true; a.frustumCulled = false; a.visible = D.vis; D.fm = m.userData.f.fSt.value; return D;
  },

  // ── Примерка: герой крупно, рисуем в уголке основного холста и копируем ──
  stage() {
    if (this.st) return this.st; const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20); s.background = new THREE.Color(0x9fcbe6); s.add(new THREE.HemisphereLight(0xe4efff, 0xc9b9a4, 2.2)); const l = new THREE.DirectionalLight(0xfff0d8, 1.7); l.position.set(1.6, 3, 3); s.add(l); return (this.st = { s, cam, D: {}, t: 0 });
  },
  preview(dt) {
    const L = this.live, cv = L && L.cv; if (!cv || !cv.isConnected || cv.offsetWidth < 2) return; const S = this.stage(), r = Gfx.renderer, k = L.k, D = S.D[k] || (S.D[k] = this.apply(new Doll(Mdl.person(FROLE[k][0]), S.s), k)); for (const q in S.D) S.D[q].visible = q === k; if (L.dirty) { L.dirty = 0; L.f ? this.apply(D, k, L.f, L.tex) : this.apply(D, k); } const t = S.t += dt, sh = (Math.sin(t * .55) > .55) ? U.smooth(.55, .8, Math.sin(t * .55)) : 0; Pose.stand(D.pose, t); D.pose.head.set(.03 * Math.sin(t * 1.3), .32 * Math.sin(t * .8), .05 * Math.sin(t)); if (L.wave > 0) { L.wave -= dt; Pose.cheer(D.pose, t); }
    D.pos.set(0, 0, 0); D.q.identity(); D.face.mouth = L.wave > 0 ? .9 : sh * (.45 + .4 * Math.sin(t * 13)); D.face.eyes = 1 + .3 * sh; D.face.brow = L.wave > 0 ? 1 : sh; D.step(dt, null); D.tick(dt);
    const pr = r.getPixelRatio(), W = Math.min(cv.width, r.domElement.width), H = Math.min(cv.height, r.domElement.height); S.cam.aspect = W / H; S.cam.updateProjectionMatrix(); S.cam.position.set(0, 1.66, 2.15); S.cam.lookAt(0, 1.62, 0); const e = r.toneMappingExposure, sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.toneMappingExposure = .8; r.setRenderTarget(null); r.setViewport(0, 0, W / pr, H / pr); r.setScissor(0, 0, W / pr, H / pr); r.setScissorTest(true); r.render(S.s, S.cam); cv.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - H, W, H, 0, 0, cv.width, cv.height); r.setScissorTest(false); r.setViewport(0, 0, Gfx.w, Gfx.h); r.shadowMap.autoUpdate = sm; r.toneMappingExposure = e;
  },
  refresh() { const s = Game.scene; if (s && s.C) { this.apply(s.C, 'climb'); this.apply(s.K, 'ski'); this.apply(s.Z, 'para'); } },
};

// ── Окно «Моё лицо» ──
const FaceUI = {
  open(k, back) { this.k = k || 'climb'; this.back = back; UI.menuEl.hidden = true; UI.open(`<h2>${_t('Моё лицо')}</h2><div class="seg f-r" role="group" aria-label="${_t('Герой')}">${Object.keys(FROLE).map(q => `<button data-r="${q}">${FROLE[q][1]}</button>`).join('')}</div><div class="f-g"><canvas id="f-pv" width="300" height="340" aria-label="${_t('Герой крупно')}"></canvas><div id="f-s"></div></div>`, null); this.$ = i => document.getElementById(i); const dp = Math.min(2, devicePixelRatio || 1), cv = this.$('f-pv'); cv.width = 260 * dp; cv.height = 300 * dp; MyFace.live = { cv, k: this.k, dirty: 1, wave: 0 }; UI.panel.querySelectorAll('[data-r]').forEach(e => { e.onclick = () => { this.stopCam(); this.k = e.dataset.r; this.home(); }; }); this.home(); },
  close() { this.stopCam(); this.src = null; MyFace.live = null; MyFace.refresh(); this.back(); },
  tab(lock) { UI.panel.querySelectorAll('[data-r]').forEach(e => { e.setAttribute('aria-pressed', String(e.dataset.r === this.k)); e.disabled = !!lock; }); },
  get touch() { return matchMedia('(pointer: coarse)').matches; },
  home(msg) {
    this.src = null; this.tab(); const L = MyFace.live, f = MyFace.d[this.k], n = FROLE[this.k][1]; L.k = this.k; L.f = null; L.dirty = 1; const o = Object.keys(FROLE).filter(q => q !== this.k);
    this.$('f-s').innerHTML = `<p class="lead">${msg || (f ? _t('{0} уже с твоим лицом. Можно заменить или убрать.', n) : _t('Сними себя или выбери фото, и герой станет похож на тебя. У каждого героя может быть своё лицо.'))}</p><div class="f-b"><button class="btn go" id="f-cam">${_t('{0}Сделать фото', UI.ic('cam'))}</button><button class="btn" id="f-file">${_t('Выбрать фото')}</button>${f ? `<button class="btn" id="f-all">${_t('Поставить всем троим')}</button><button class="btn" id="f-del">${_t('Убрать лицо')}</button>` : ''}</div><p class="f-n">${_t('Фото остаётся на этом устройстве и никуда не отправляется.')}</p><div class="row"><button class="btn" id="f-ok">${_t('Готово')}</button></div>`;
    this.$('f-cam').onclick = () => (this.touch ? this.file(true) : this.cam()); this.$('f-file').onclick = () => this.file(false); this.$('f-ok').onclick = () => this.close(); if (f) { this.$('f-del').onclick = () => { MyFace.set(this.k, null); this.home(); }; this.$('f-all').onclick = () => { for (const q of o) { MyFace.d[q] = { ...f }; if (MyFace.tex[q]) MyFace.tex[q].dispose(); MyFace.tex[q] = MyFace.mkTex(MyFace.tex[this.k].image); } const S = MyFace.st; if (S) for (const q of o) if (S.D[q]) MyFace.apply(S.D[q], q); MyFace.put(); L.wave = 1.6; this.home(_t('Готово: теперь у всех троих твоё лицо.')); }; }
  },
  file(selfie) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (selfie) i.setAttribute('capture', 'user'); i.style.display = 'none'; document.body.append(i); i.id = 'f-in'; i.onchange = () => { const f = i.files[0]; i.remove(); if (f) this.read(f); }; i.oncancel = () => i.remove(); const old = document.querySelectorAll('#f-in'); if (old.length > 1) old[0].remove(); i.click(); },
  read(f) { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); this.take(i, i.naturalWidth, i.naturalHeight); }; i.onerror = () => { URL.revokeObjectURL(u); this.home(_t('Это фото не открылось. Попробуй другое, лучше JPEG или PNG.')); }; i.src = u; },
  // уменьшить снимок и найти лицо
  async take(i, w, h) {
    const k = Math.min(1, 1400 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w * k)); c.height = Math.max(2, Math.round(h * k)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); this.src = c; this.$('f-s').innerHTML = `<p class="lead">${_t('Ищу лицо…')}</p>`; this.tab(1); await new Promise(r => setTimeout(r, 60)); let p = null; try { p = await FacePix.find(c); } catch (_) { } if (this.src !== c || !MyFace.live) return; this.edit(c, p);
  },
  async cam() {
    const E = this.$('f-s'); let s; try { sessionStorage.setItem('ms-face', this.k + ' ' + Date.now()); } catch (_) { }
    try { if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw 0; s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } } }); } catch (_) { if (MyFace.live) this.home(_t('Камера сейчас недоступна. Если браузер спросил разрешение, разреши и нажми ещё раз. Или выбери готовое фото.')); return; } finally { try { sessionStorage.removeItem('ms-face'); } catch (_) { } }
    if (!MyFace.live) { s.getTracks().forEach(t => t.stop()); return; } this.stopCam(); this.str = s; this.tab(1); E.innerHTML = `<div class="f-v"><video id="f-vid" autoplay muted playsinline></video><i></i></div><p class="lead">${_t('Камера включена. Лицо в овал, смотри прямо.')}</p><div class="f-b h"><button class="btn go" id="f-shot">${_t('Снять')}</button><button class="btn" id="f-x">${_t('Отмена')}</button></div>`; const v = this.$('f-vid'); v.srcObject = s; v.play().catch(() => { });
    this.$('f-x').onclick = () => { this.stopCam(); this.home(); }; this.$('f-shot').onclick = () => { if (!v.videoWidth) return; const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); this.stopCam(); this.take(c, c.width, c.height); };
  },
  stopCam() { if (this.str) { this.str.getTracks().forEach(t => t.stop()); this.str = null; } },
  // точки на глаза и рот; картинку можно двигать и приближать
  edit(c, p) {
    const found = !!p, W = c.width, H = c.height; if (!p) { const e = Math.min(W, H) * .16; p = { l: { x: W / 2 - e / 2, y: H * .42 }, r: { x: W / 2 + e / 2, y: H * .42 }, m: { x: W / 2, y: H * .42 + e } }; }
    this.$('f-s').innerHTML = `<p class="lead">${found ? _t('Проверь точки: две на глазах, одна на губах.') : _t('Лицо само не нашлось. Поставь две точки на глаза и одну на губы.')}</p><div class="f-e"><canvas id="f-ph" aria-label="${_t('Фото с точками')}"></canvas><div><label class="f-l">${_t('Крупнее')}<input type="range" id="f-z" min="0" max="100"></label><label class="f-l">${_t('Светлее')}<input type="range" id="f-li" min="-100" max="100" value="0"></label><div class="f-b h"><button class="btn go" id="f-sv">${_t('Сохранить')}</button><button class="btn" id="f-x">${_t('Другое фото')}</button></div></div></div>`;
    const cv = this.$('f-ph'), g = cv.getContext('2d'), dp = Math.min(2, devicePixelRatio || 1); cv.width = cv.height = 300 * dp; const V = { x: (p.l.x + p.r.x + p.m.x) / 3, y: (p.l.y + p.r.y + p.m.y) / 3, z: 1 }, zmin = Math.max(cv.width / Math.max(W, H), .02), e0 = Math.max(6, Math.hypot(p.r.x - p.l.x, p.r.y - p.l.y)), zmax = Math.max(zmin * 1.5, cv.width / (e0 * 1.6)), zs = this.$('f-z'), li = this.$('f-li'); V.z = U.clamp(cv.width / (e0 * 2.9), zmin, zmax); const z2 = z => Math.log(z / zmin) / Math.log(zmax / zmin) * 100, track = e => e.style.setProperty('--v', (e.value - e.min) / (e.max - e.min) * 100 + '%'); zs.value = z2(V.z); track(zs); track(li);
    const sc = q => [(q.x - V.x) * V.z + cv.width / 2, (q.y - V.y) * V.z + cv.height / 2]; let act = null, tm = 0; const L = MyFace.live;
    const draw = () => { g.fillStyle = '#12333a'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; const a = sc({ x: 0, y: 0 }); g.drawImage(c, a[0], a[1], W * V.z, H * V.z); for (const k of ['l', 'r', 'm']) { const [x, y] = sc(p[k]), R = (act === k ? 17 : 14) * dp; g.beginPath(); k === 'm' ? g.ellipse(x, y, R * 1.6, R * .8, 0, 0, U.TAU) : g.arc(x, y, R, 0, U.TAU); g.lineWidth = 5 * dp; g.strokeStyle = 'rgba(18,51,58,.75)'; g.stroke(); g.lineWidth = 2.5 * dp; g.strokeStyle = k === 'm' ? '#ff6a52' : '#ffd34d'; g.stroke(); g.beginPath(); g.arc(x, y, 2.4 * dp, 0, U.TAU); g.fillStyle = g.strokeStyle; g.fill(); } };
    const calc = () => { tm = 0; if (this.src !== c || !MyFace.live) return; const a = p.l.x <= p.r.x ? p : { l: p.r, r: p.l, m: p.m }, f = FacePix.make(c, a, { light: li.value / 100 }); if (L.tex) L.tex.dispose(); L.f = f; L.tex = MyFace.mkTex(f.cv); L.k = this.k; L.dirty = 1; }, later = () => { draw(); if (!tm) tm = setTimeout(calc, 140); };
    const P = new Map(), loc = e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }; let pin = 0;
    cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); const q = loc(e); P.set(e.pointerId, q); if (P.size === 1) { act = null; let b = 46 * dp; for (const k of ['l', 'r', 'm']) { const a = sc(p[k]), d = Math.hypot(a[0] - q[0], a[1] - q[1]); if (d < b) { b = d; act = k; } } } else act = null; pin = 0; draw(); };
    cv.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; const q = loc(e); if (P.size === 1) { const dx = (q[0] - o[0]) / V.z, dy = (q[1] - o[1]) / V.z; if (act) { p[act].x = U.clamp(p[act].x + dx, 0, W); p[act].y = U.clamp(p[act].y + dy, 0, H); } else { V.x = U.clamp(V.x - dx, 0, W); V.y = U.clamp(V.y - dy, 0, H); } } P.set(e.pointerId, q); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) { V.z = U.clamp(V.z * d / pin, zmin, zmax); zs.value = z2(V.z); track(zs); } pin = d; } act ? later() : draw(); };
    cv.onpointerup = cv.onpointercancel = e => { P.delete(e.pointerId); pin = 0; act = null; draw(); }; cv.onwheel = e => { e.preventDefault(); V.z = U.clamp(V.z * Math.exp(-e.deltaY * .0015), zmin, zmax); zs.value = z2(V.z); track(zs); draw(); };
    zs.oninput = () => { V.z = zmin * Math.pow(zmax / zmin, zs.value / 100); track(zs); draw(); }; li.oninput = () => { track(li); later(); }; this.pts = p; draw(); calc();
    this.$('f-x').onclick = () => this.home(); this.$('f-sv').onclick = () => { clearTimeout(tm); calc(); const ok = MyFace.set(this.k, L.f); L.wave = 1.8; Snd.sfx('quest'); Snd.say(U.pick(['gora', 'kom']), 'face', { prio: 5 }); const rest = Object.keys(FROLE).filter(q => !MyFace.d[q]).map(q => FROLE[q][1]); this.home(!ok ? _t('Лицо стоит, но браузер не дал его сохранить: после закрытия страницы оно пропадёт.') : rest.length ? _t('Готово! Без своего лица ещё: {0}. Выбери героя сверху.', rest.join(', ').toLowerCase()) : _t('Готово! Теперь у всех троих свои лица.')); };
  },
};
