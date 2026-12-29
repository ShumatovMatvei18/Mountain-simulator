'use strict';
// Графика: рендер, небо, рельеф, материалы, частицы, постобработка
const V3 = THREE.Vector3, V2 = THREE.Vector2, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);
const UP = v3(0, 1, 0);
const col = h => new THREE.Color(h);

// ── Общий код шейдеров ────────────────────────────────────────────────
const GLSL = {
  // небо; эта же функция красит дымку, поэтому дальние горы растворяются в горизонте
  sky: `
uniform vec3 uSunDir, uSunV, uSunCol, uSkyTop, uSkyMid, uSkyHor; uniform vec4 uFog, uFoc; uniform vec3 uFogTint;
vec3 skyCol(vec3 d){
  float h = max(d.y, 0.);
  vec3 c = mix(uSkyHor, uSkyMid, 1. - exp(-h * 5.5));
  c = mix(c, uSkyTop, smoothstep(.12, .85, h));
  float s = max(dot(d, uSunV), 0.);
  c += uSunCol * (pow(s, 6.) * .05 + pow(s, 40.) * .11);
  return c;
}
vec3 applyFog(vec3 c, vec3 vp){
  vec3 w = (vec4(vp, 0.) * viewMatrix).xyz; float d = length(w); vec3 dir = w / max(d, .001);
  float t = uFog.y * w.y, a = uFog.x * exp(-uFog.y * (cameraPosition.y - uFog.z));
  float f = a * d * (abs(t) > 1e-3 ? (1. - exp(-t)) / t : 1.);
  f = 1. - exp(-max(f, 0.));
  vec3 fc = skyCol(normalize(vec3(dir.x, max(dir.y, 0.) * .4 + .015, dir.z))) * uFogTint;
  return mix(c, fc, clamp(f, 0., 1.) * uFog.w);
}`,
  // тональная кривая: сочные цвета сохраняются, яркий снег не выгорает
  tone: `
vec3 toneMap(vec3 c){
  const float S = .76, D = .15; float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04;
  c -= o; float p = max(c.r, max(c.g, c.b)); if (p < S) return c;
  float d = 1. - S, n = 1. - d * d / (p + d - S); c *= n / p; float g = 1. - 1. / (D * (p - n) + 1.); return mix(c, vec3(n), g);
}
vec3 grade(vec3 c){
  float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.05);
  c = mix(c, c * c * (3. - 2. * c), .10); return clamp(c, 0., 1.);
}`,
};
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', GLSL.tone + '\nvec3 CustomToneMapping( vec3 color ) { return grade(toneMap(color * toneMappingExposure)); }');

const Gfx = {
  u: { // общие uniform-ы: одно значение на все материалы
    uTime: { value: 0 }, uSunDir: { value: v3(.4, .5, .6).normalize() }, uSunV: { value: v3(.4, .5, .6).normalize() }, uPuff: { value: col(0) }, uSunCol: { value: col(0xffffff) },
    uSkyTop: { value: col(0) }, uSkyMid: { value: col(0) }, uSkyHor: { value: col(0) }, uFogTint: { value: v3(1, 1, 1) },
    uFog: { value: new THREE.Vector4(.0004, .002, 0, 1) }, uFoc: { value: new THREE.Vector4(0, 0, 0, 0) }, uNoise: { value: null }, uRock: { value: null }, uSnow: { value: null },
    uWind: { value: v3(1, 0, 0) }, uCloud: { value: .5 },
  },
  quality: 2, exposure: 1, scale: 1, time: 0,

  init(canvas, q) {
    this.canvas = canvas; this.quality = q;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q < 1 || !this.wantPost, powerPreference: 'high-performance', stencil: false });
    this.post = q >= 1 && this.probe();
    r.shadowMap.enabled = true; r.shadowMap.type = q >= 1 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    r.toneMapping = THREE.CustomToneMapping; r.info.autoReset = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, .15, 9000);
    this.shakeAmt = 0; this.fx = { vignette: .34, frost: 0, flash: 0, blur: 0, sat: 1, tint: v3(1, 1, 1), shafts: .5 };
    this.makeTextures();
    const s = this.sun = new THREE.DirectionalLight(0xffffff, 3); s.castShadow = true;
    s.shadow.mapSize.setScalar([1024, 2048, 2048][q]); s.shadow.bias = -.0004; s.shadow.normalBias = .04; s.shadow.radius = 2.2;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
    this.scene.add(s, s.target, this.hemi);
    this.makeSky(); this.makeFlakes(); if (this.post) this.makePost();
    this.resize(); addEventListener('resize', () => this.resize());
  },

  // не всякая видеокарта умеет кадр с запасом яркости и со сглаживанием: пробуем заранее, иначе рисуем просто
  probe() {
    if (this.hdr !== undefined) return this.hdr; const r = this.renderer, gl = r.getContext();
    const ok = s => { const t = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: s }); let k = false; try { r.setRenderTarget(t); k = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; } catch (_) { } r.setRenderTarget(null); t.dispose(); return k; };
    this.hdr = (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')) && ok(0); this.msaa = this.hdr ? [4, 2].find(ok) || 0 : 0; for (let i = 0; i < 9 && gl.getError(); i++); return this.hdr;
  },

  resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), q = this.quality;
    const cap = [1.0e6, 1.9e6, 3.4e6][q]; let pr = Math.min(devicePixelRatio || 1, [1, 1.5, 2][q]); pr = Math.min(pr, Math.sqrt(cap / (w * h))) * this.scale;
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.portrait = w < h; this.camera.updateProjectionMatrix();
    if (this.post) this.sizePost(Math.round(w * pr), Math.round(h * pr));
    this.w = w; this.h = h;
  },

  // ── Текстуры шума, скалы и снега: считаются один раз при загрузке ──
  makeTextures() {
    const N = 256, mk = (f, srgb) => {
      const d = new Uint8Array(N * N * 4); f(d); const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
    };
    const tf = (x, y, p, o, off) => { let s = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { s += a * U.noise(x * p + off * 7 % 64, y * p + off * 3 % 64, p * 1); n += a; a *= .5; p *= 2; } return s / n; };
    const B = v => U.clamp(Math.round(v * 255), 0, 255);
    this.u.uNoise.value = mk(d => {
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = i / N, y = j / N, k = (j * N + i) * 4;
        d[k] = B(.5 + .62 * tf(x, y, 4, 5, 0)); d[k + 1] = B(.5 + .62 * tf(x, y, 8, 4, 0)); d[k + 2] = B(U.hash(i, j, 3)); d[k + 3] = B(1 - Math.min(1, 2.6 * Math.abs(tf(x, y, 4, 4, 0) - .05)));
      }
    });
    const grad = (H, k, amp) => mk(d => {
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = (j * N + i) * 4, gx = H[j * N + (i + 1) % N] - H[j * N + (i + N - 1) % N], gy = H[((j + 1) % N) * N + i] - H[((j + N - 1) % N) * N + i];
        d[a] = B(.5 + gx * amp); d[a + 1] = B(.5 + gy * amp); d[a + 2] = B(H[j * N + i]); d[a + 3] = k(i, j);
      }
    });
    const R = new Float32Array(N * N), S = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i / N, y = j / N, w = tf(x, y, 4, 4, 0), w2 = tf(y, x, 4, 3, 0);
      // пласты: ступеньки с резким нижним краем, местами стёртые
      const st = (f, a) => { let s = y * f + w * a; s -= Math.floor(s); return U.smooth(0, .12, s) * (1 - s * .75); };
      const lay = st(5, 2.1) * U.smooth(-.35, .3, w2) + .55 * st(13, 3.2) * U.smooth(.35, -.25, w2);
      // вертикальные трещины и мелкая зернистость
      const cr = Math.pow(1 - Math.min(1, Math.abs(U.noise(x * 8 + w * 1.5, y * 4, 8)) * 1.5), 7) * U.smooth(-.2, .35, w) + .6 * Math.pow(1 - Math.min(1, Math.abs(U.noise(x * 16 + w2 * 2, y * 16 + w * 2, 16)) * 1.6), 9);
      R[j * N + i] = U.clamp(.34 + .27 * lay + .30 * tf(x, y, 8, 5, 0) + .14 * w - .24 * cr);
      S[j * N + i] = .5 + .3 * tf(x, y, 4, 4, 0) + .06 * Math.sin((y * 9 + 1.1 * tf(x, y, 4, 2, 0)) * U.TAU);
    }
    this.u.uRock.value = grad(R, (i, j) => B(R[j * N + i]), 3.2); this.u.uSnow.value = grad(S, (i, j) => B(U.hash(i, j, 9)), 9);
  },

  // ── Материалы ──────────────────────────────────────────────────────
  patch(m, key, o = {}) { // дымка + общие uniform-ы + вставки кода
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u, o.uniforms || {});
      const rep = (src, map) => { for (const k in map) src = src.replace(k, map[k]); return src; };
      s.vertexShader = rep(s.vertexShader, { '#include <common>': '#include <common>\nvarying vec3 vVP;\n' + (o.vpars || ''), '#include <fog_vertex>': 'vVP = mvPosition.xyz;\n' + (o.vend || ''), ...(o.v || {}) });
      s.fragmentShader = rep(s.fragmentShader, { '#include <common>': '#include <common>\nvarying vec3 vVP;\n' + GLSL.sky + (o.fpars || ''), '#include <opaque_fragment>': (o.fend || '') + '\n#include <opaque_fragment>\n' + (o.fog === false ? '' : 'gl_FragColor.rgb = applyFog(gl_FragColor.rgb, vVP);\n') + (o.fpost || ''), '#include <fog_fragment>': '', ...(o.f || {}) });
    };
    m.customProgramCacheKey = () => key; return m;
  },

  // Персонажи и предметы. Альфа цвета вершины: 0..1 — блеск, 2 — светится
  objMat(o = {}) {
    const key = 'obj' + (o.sway ? 's' : '') + (o.side ? 'd' : '') + (o.trans ? 't' : '') + (o.snowy ? 'n' : '') + (o.near ? 'c' : '');
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: o.side ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.trans, opacity: o.opacity ?? 1 });
    return this.patch(m, key, {
      vpars: 'uniform float uTime; uniform vec3 uWind; varying vec3 vWN;', fpars: 'varying vec3 vWN;',
      vend: 'vWN = (vec4(transformedNormal, 0.) * viewMatrix).xyz;',
      v: o.sway ? { '#include <begin_vertex>': `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec3 iw = instanceMatrix[3].xyz; float sw = position.y * position.y * ${(o.sway).toFixed(4)};
        transformed.xz += (vec2(sin(uTime * 1.7 + iw.x * .31 + iw.z * .23), cos(uTime * 1.3 + iw.z * .37)) * .35 + uWind.xz * (.6 + .4 * sin(uTime * 5. + iw.x))) * sw;
        #endif` } : {},
      f: { '#include <color_fragment>': '#include <color_fragment>\nfloat glo = vColor.a;' + (o.trans ? '' : ' diffuseColor.a = 1.;') + (o.near ? ' { float nd = length(vVP), nz = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (nd < 1.4 + nz * 3.4) discard; if (uFoc.w > 0.) { vec3 fv = (viewMatrix * vec4(uFoc.xyz, 1.)).xyz; float ft = dot(vVP, fv) / max(dot(fv, fv), .01); if (ft > 0. && ft < .93 && length(vVP - fv * ft) < uFoc.w * (.5 + .5 * ft) * (.62 + .6 * nz)) discard; } }' : '') + (o.snowy ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .91, .98), smoothstep(.35, .7, normalize(vWN).y));' : '') },
      fend: `
        vec3 V = normalize(-vVP), Nv = normalize(normal); float fr = pow(1. - max(dot(V, Nv), 0.), 3.);
        vec3 Lv = (viewMatrix * vec4(uSunDir, 0.)).xyz;
        outgoingLight += diffuseColor.rgb * fr * (uSkyMid * .55 + uSunCol * .14 * max(dot(Nv, Lv) + .5, 0.));
        float g1 = clamp(glo, 0., 1.); vec3 Hv = normalize(V + Lv);
        outgoingLight += g1 * (uSunCol * pow(max(dot(Nv, Hv), 0.), 12. + 90. * g1) * (.25 + 1.1 * g1) + skyCol(normalize((vec4(reflect(-V, Nv), 0.) * viewMatrix).xyz + vec3(0., .12, 0.))) * (.06 + .5 * fr) * g1);
        outgoingLight += diffuseColor.rgb * (uSunCol * .10 * (dot(Nv, Lv) * .5 + .5) + uSkyMid * .05);
        if (glo > 1.5) outgoingLight = diffuseColor.rgb * 1.25;`,
    });
  },

  // Рельеф: снег, скала, лёд, трава смешиваются по крутизне, высоте и шуму.
  // Атрибут aM: x — добавка снега, y — трава/земля (1 луг, -1 тропа), z — затенение впадин, w — лёд
  terrainMat(o) {
    const m = new THREE.MeshLambertMaterial();
    const un = { uT: { value: new THREE.Vector4(o.scale ?? 1, o.snowLine ?? 0, o.snowBand ?? 20, o.rockCut ?? .7) }, uT2: { value: new THREE.Vector4(o.detail ?? 1, o.strata ?? .35, o.fade ?? 220, o.warm ?? 0) } };
    m.userData.u = un;
    return this.patch(m, o.local ? 'terrL' : 'terr', {
      uniforms: un, vpars: 'attribute vec4 aM; varying vec4 vM; varying vec3 vWP, vWN;',
      vend: `vM = aM; vec4 q4 = vec4(transformed, 1.); vec3 qn = normal;
#ifdef USE_INSTANCING
q4 = instanceMatrix * q4; qn = mat3(instanceMatrix) * qn;
#endif
${o.local ? 'vWP = q4.xyz * length(modelMatrix[0].xyz);' : 'vWP = (modelMatrix * q4).xyz;'} vWN = normalize(mat3(modelMatrix) * qn);`,
      fpars: `
varying vec4 vM; varying vec3 vWP, vWN; uniform vec4 uT, uT2; uniform sampler2D uNoise, uRock, uSnow; uniform float uTime;
float gSnow, gIce, gRock; vec3 gN; vec2 dec(vec2 a){ return a * 2. - 1.; }`,
      f: {
        '#include <color_fragment>': `
  vec3 p = vWP * uT.x, wn = normalize(vWN); float dist = length(vVP), nearK = 1. - smoothstep(uT2.z * .25, uT2.z, dist), midK = 1. - smoothstep(uT2.z, uT2.z * 5., dist);
  vec4 n1 = texture2D(uNoise, p.xz * .0065), n2 = texture2D(uNoise, p.xz * .037 + .3);
  vec3 bw = pow(abs(wn), vec3(5.)); bw /= bw.x + bw.y + bw.z;
  vec3 rp = (p + vec3(n1.g, n2.r, n1.r) * 5.) * vec3(.040, .046, .040) * uT2.x;
  vec4 rx = texture2D(uRock, rp.zy), ry = texture2D(uRock, rp.xz), rz = texture2D(uRock, rp.xy), rk = rx * bw.x + ry * bw.y + rz * bw.z;
  vec3 rg = vec3(0., dec(rx.xy).y, dec(rx.xy).x) * bw.x + vec3(dec(ry.xy).x, 0., dec(ry.xy).y) * bw.y + vec3(dec(rz.xy), 0.) * bw.z;
  vec3 rp2 = rp * 4.3; vec4 qx = texture2D(uRock, rp2.zy), qy = texture2D(uRock, rp2.xz), qz = texture2D(uRock, rp2.xy);
  vec3 rg2 = vec3(0., dec(qx.xy).y, dec(qx.xy).x) * bw.x + vec3(dec(qy.xy).x, 0., dec(qy.xy).y) * bw.y + vec3(dec(qz.xy), 0.) * bw.z; float q2 = qx.b * bw.x + qy.b * bw.y + qz.b * bw.z;
  // скала: серые и охристые пласты
  float band = sin((p.y * .9 + p.x * .22 + n1.r * 26.) * uT2.y) * .5 + .5, b2 = sin((p.y * 3.1 + p.z * .5 + n1.g * 20.) * uT2.y) * .5 + .5;
  vec3 rock = mix(vec3(.150, .150, .165), vec3(.40, .375, .345), rk.b * .85 + band * .28 - .12);
  rock = mix(rock, vec3(.43, .335, .25), smoothstep(.55, .95, b2 * n1.a + n1.g * .35) * (.42 + uT2.w));
  rock *= .62 + .62 * smoothstep(.2, .75, mix(rk.a, q2, .35 * midK)); rock *= mix(1., .8 + .4 * n2.r, .8);
  // трава, земля, тропа
  float hN = (n1.r - .5) * 26. + (n2.g - .5) * 9.;
  vec3 grass = mix(vec3(.060, .150, .045), vec3(.185, .285, .075), n2.r * .9 + n1.g * .5 - .2); grass = mix(grass, vec3(.30, .27, .11), smoothstep(.58, .8, n1.g) * .45);
  grass *= .82 + .36 * texture2D(uNoise, p.xz * .9).g * nearK + .18 * (1. - nearK);
  grass = mix(grass, mix(vec3(.018, .060, .040), vec3(.050, .115, .055), texture2D(uNoise, p.xz * .23).g), smoothstep(.2, .55, vM.y + (n2.r - .5) * .7)); // дальний лес
  vec3 dirt = mix(vec3(.30, .225, .15), vec3(.42, .34, .25), n2.g); float path = smoothstep(.15, .6, -vM.y + (n2.r - .5) * .5);
  // где что лежит
  float sl = wn.y + (n2.r - .5) * .16 + (rk.a - .5) * .22 * (1. - .4 * nearK);
  float alt = smoothstep(-1., 1., (p.y - uT.y * uT.x + hN) / uT.z * 2.);
  gSnow = smoothstep(uT.w - .07, uT.w + .05, sl + vM.x * .55 + (alt - 1.) * .9) * clamp(alt * 1.6 + vM.x, 0., 1.);
  float gr = smoothstep(uT.w - .02, uT.w + .1, sl) * (1. - gSnow); gIce = clamp(vM.w, 0., 1.) * smoothstep(.25, .6, vM.w + (n2.a - .5) * .7); gRock = 1. - max(gSnow, gr);
  vec3 snowC = mix(vec3(.80, .87, .955), vec3(.93, .955, .985), smoothstep(.25, .75, n2.r * .6 + n1.g * .5));
  vec3 alb = mix(rock, mix(mix(grass, dirt, smoothstep(.45, .2, sl - uT.w + .28) * .7), dirt, path), gr);
  alb = mix(alb, mix(snowC, snowC * vec3(.86, .87, .90), path * .55), gSnow);
  vec3 iceC = mix(vec3(.30, .60, .78), vec3(.70, .88, .96), n2.g * .8 + .25 * smoothstep(.72, .95, texture2D(uNoise, p.xz * .11).a)); alb = mix(alb, iceC, gIce * .85);
  diffuseColor.rgb = alb;
  // мелкий рельеф
  vec4 s1 = texture2D(uSnow, p.xz * .045), s2 = texture2D(uSnow, p.xz * .21 + .4);
  vec3 sg = vec3(dec(s1.xy).x, 0., dec(s1.xy).y) * .20 * midK + vec3(dec(s2.xy).x, 0., dec(s2.xy).y) * .13 * nearK;
  vec3 g = (rg * 1.3 * midK + rg2 * .8 * nearK) * gRock * (1. - gIce) + sg * max(gSnow, gIce) * (1. - .75 * gIce) + gr * (sg * 1.6 + rg2 * .12 * nearK);
  gN = normalize(wn - (g - dot(g, wn) * wn));`,
        '#include <normal_fragment_maps>': '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(gN, 0.)).xyz);',
        '#include <aomap_fragment>': `
  float ao = clamp(vM.z, 0., 1.); reflectedLight.indirectDiffuse *= mix(1., ao, .85) * mix(1., .75 + .4 * rk.a, gRock); reflectedLight.directDiffuse *= mix(1., .55 + .45 * ao, .7);`,
      },
      fend: `
  vec3 vd = normalize((vec4(-vVP, 0.) * viewMatrix).xyz), hv = normalize(vd + uSunDir); float ndl = max(dot(gN, uSunDir), 0.), lit = clamp(dot(reflectedLight.directDiffuse, vec3(.333)) * 2., 0., 1.);
  // искры на снегу
  float sp = texture2D(uSnow, p.xz * 1.9 + vd.xz * .35).a * texture2D(uSnow, p.xz * 1.37 - vd.xz * .5 + .37).a;
  outgoingLight += gSnow * smoothstep(.86, .97, sp) * lit * uSunCol * 1.5 * (1. - smoothstep(uT2.z * .06, uT2.z * .3, dist));
  outgoingLight += (gIce * pow(max(dot(gN, hv), 0.), 90.) * 1.3 + gSnow * pow(max(dot(gN, hv), 0.), 14.) * .055) * uSunCol * lit;
  outgoingLight += gIce * skyCol(reflect(-vd, gN)) * (.10 + .5 * pow(1. - max(dot(vd, gN), 0.), 4.));
  outgoingLight += gSnow * uSkyMid * .06;`,
    });
  },

  // Сетка рельефа из карты высот; mat(x,z,y,ny) может вернуть [снег, трава, лёд]
  terrainMesh(hm, material, o = {}) {
    const st = o.stride || 1, i0 = o.i0 || 0, j0 = o.j0 || 0, i1 = o.i1 ?? hm.nx - 1, j1 = o.j1 ?? hm.nz - 1;
    const nx = Math.floor((i1 - i0) / st) + 1, nz = Math.floor((j1 - j0) / st) + 1, P = new Float32Array(nx * nz * 3), Nn = new Float32Array(nx * nz * 3), A = new Float32Array(nx * nz * 4), n = {}, k = o.k || 1;
    for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
      const i = i0 + a * st, j = j0 + b * st, q = b * nx + a, x = hm.x0 + i * hm.step, z = hm.z0 + j * hm.step, y = hm.at(i, j);
      hm.normal(x, z, n, hm.step * st); P[q * 3] = x * k; P[q * 3 + 1] = y * k; P[q * 3 + 2] = z * k; Nn[q * 3] = n.x; Nn[q * 3 + 1] = n.y; Nn[q * 3 + 2] = n.z;
      let ao = 1; for (const r of [3, 8, 18]) { const d = r * st, av = (hm.at(i + d, j) + hm.at(i - d, j) + hm.at(i, j + d) + hm.at(i, j - d) + hm.at(i + d, j + d) + hm.at(i - d, j - d) + hm.at(i + d, j - d) + hm.at(i - d, j + d)) / 8 - y; ao -= U.clamp(av / (d * hm.step) * .75, -.12, .38); }
      A[q * 4 + 2] = U.clamp(ao, .25, 1); if (o.mat) { const m = o.mat(x, z, y, n.y); A[q * 4] = m[0]; A[q * 4 + 1] = m[1]; A[q * 4 + 3] = m[2] || 0; }
    }
    const I = new Uint32Array((nx - 1) * (nz - 1) * 6); let c = 0;
    for (let b = 0; b < nz - 1; b++) for (let a = 0; a < nx - 1; a++) { const q = b * nx + a; I[c++] = q; I[c++] = q + nx; I[c++] = q + 1; I[c++] = q + 1; I[c++] = q + nx; I[c++] = q + nx + 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('aM', new THREE.BufferAttribute(A, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.castShadow = o.cast ?? true; return m;
  },

  // ── Небо ───────────────────────────────────────────────────────────
  makeSky() {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `#include <common>
varying vec3 vD; uniform sampler2D uNoise; uniform float uTime, uCloud; ${GLSL.sky}
void main(){
  vec3 d = normalize(vD), c = skyCol(d); float s = max(dot(d, uSunV), 0.);
  c += uSunCol * (smoothstep(.99935, .99965, s) * 7. + pow(s, 900.) * .9);
  if (d.y > .0) {
    vec2 q = d.xz / (d.y + .16); vec2 w = vec2(uTime * .0021, uTime * .0008);
    float a = texture2D(uNoise, q * .085 + w).r * .55 + texture2D(uNoise, q * vec2(.19, .27) + w * 1.9).r * .3 + texture2D(uNoise, q * .71 + w * 3.).g * .15;
    float b = texture2D(uNoise, (q + uSunDir.xz * .16) * .085 + w).r;
    float k = smoothstep(.62 - uCloud * .2, .86 - uCloud * .12, a) * smoothstep(.0, .2, d.y);
    vec3 cc = mix(uSkyMid * .75 + .22, uSunCol * .34 + uSkyHor * .5, clamp(.55 + (a - b) * 3.2, 0., 1.)) + uSunCol * pow(s, 10.) * .35;
    c = mix(c, cc, k * .82);
  }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), m); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
  },
  envs: {
    golden: { sun: [-.62, .40, .52], sunC: 0xffc98a, si: 4.1, top: 0x2468b8, mid: 0x62a8e2, hor: 0xffdcb8, hs: 0xa9c8ee, hg: 0xdcc0a8, hi: 1.95, fog: [.00034, .0021, 0], cloud: .62 },
    morning: { sun: [-.52, .62, .42], sunC: 0xfff0d6, si: 3.75, top: 0x1f62bd, mid: 0x62a9ea, hor: 0xd3e8f8, hs: 0xadcdf6, hg: 0xc4cfe2, hi: 2.05, fog: [.00042, .0016, 0], cloud: .5 },
    noon: { sun: [.42, .78, .44], sunC: 0xfff6e6, si: 3.7, top: 0x1b5cba, mid: 0x5aa3e8, hor: 0xcfe6f8, hs: 0xafd0f6, hg: 0xbcc6ae, hi: 2.05, fog: [.0004, .0018, 0], cloud: .55 },
    storm: { sun: [.4, .6, .5], sunC: 0xdfe8f5, si: 1.7, top: 0x5f7c99, mid: 0x8fa9c0, hor: 0xc3d0dc, hs: 0xb4c8de, hg: 0xaebccc, hi: 2.3, fog: [.0042, .0004, 0], cloud: 1 },
    sunset: { sun: [-.72, .20, .40], sunC: 0xffa25e, si: 4.2, top: 0x2b4f97, mid: 0x8d9ccf, hor: 0xffbe8f, hs: 0xa3b4e8, hg: 0xd4a9a2, hi: 1.95, fog: [.0004, .0016, 0], cloud: .72 },
  },
  env(a, b, t = 0) {
    const A = this.envs[a], B = this.envs[b || a], c1 = col(0), c2 = col(0), mix = (o, k, s = 1) => { c1.setHex(A[k]); c2.setHex(B[k]); o.copy(c1.lerp(c2, t)).multiplyScalar(s); }, u = this.u, L = (k, i) => U.lerp(A[k][i], B[k][i], t);
    u.uSunDir.value.set(L('sun', 0), L('sun', 1), L('sun', 2)).normalize(); u.uSunV.value.copy(u.uSunDir.value); u.uPuff.value.setRGB(0, 0, 0);
    const si = U.lerp(A.si, B.si, t); mix(u.uSunCol.value, 'sunC', si / Math.PI); mix(this.sun.color, 'sunC'); this.sun.intensity = si;
    mix(u.uSkyTop.value, 'top'); mix(u.uSkyMid.value, 'mid'); mix(u.uSkyHor.value, 'hor'); mix(this.hemi.color, 'hs'); mix(this.hemi.groundColor, 'hg'); this.hemi.intensity = U.lerp(A.hi, B.hi, t);
    u.uFog.value.x = L('fog', 0) * (this.fogK ?? 1); u.uFog.value.y = L('fog', 1) * (this.fogH ?? 1); u.uCloud.value = U.lerp(A.cloud, B.cloud, t); if (typeof Day !== 'undefined' && Day.on) Day.apply(u, b === 'storm' ? t : 0, this.envs.storm);
  },
  // Тень следует за точкой интереса; r — радиус покрытия
  shadowAt(p, r, far = 4) {
    const s = this.sun, d = this.u.uSunDir.value, c = s.shadow.camera, tx = 2 * r / s.shadow.mapSize.x;
    if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = r * far * 2; c.updateProjectionMatrix(); s.shadow.normalBias = tx * 1.4; }
    // привязка к текселям, чтобы тени не дрожали
    const R = this._sr || (this._sr = v3()), W = this._su || (this._su = v3()); R.crossVectors(UP, d).normalize(); W.crossVectors(d, R);
    const a = Math.round(p.dot(R) / tx) * tx, b = Math.round(p.dot(W) / tx) * tx, e = p.dot(d);
    s.target.position.set(0, 0, 0).addScaledVector(R, a).addScaledVector(W, b).addScaledVector(d, e); s.position.copy(s.target.position).addScaledVector(d, r * far); s.target.updateMatrixWorld(); s.updateMatrixWorld();
  },

  // ── Снегопад: живёт целиком в шейдере, коробка едет за камерой ──
  makeFlakes() {
    const N = [700, 1600, 2600][this.quality], g = new THREE.InstancedBufferGeometry(), r = U.rng(5), o = new Float32Array(N * 4);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < N; i++) { o[i * 4] = r(); o[i * 4 + 1] = r(); o[i * 4 + 2] = r(); o[i * 4 + 3] = r(); } g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4));
    const u = this.flakeU = { uTime: this.u.uTime, uVel: { value: v3(1, -1.5, 0) }, uOff: { value: v3() }, uBox: { value: 26 }, uAmt: { value: 0 }, uSize: { value: .035 }, uStreak: { value: v3() } };
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: u,
      vertexShader: `attribute vec4 aO; uniform vec3 uOff, uStreak; uniform float uBox, uAmt, uSize, uTime; varying vec2 vU; varying float vA;
void main(){ vec3 b = vec3(uBox); vec3 p = aO.xyz * b + uOff + vec3(sin(uTime * 1.3 + aO.w * 40.), 0., cos(uTime * 1.1 + aO.w * 55.)) * .5; p = mod(p - cameraPosition, b) - b * .5;
 float d = length(p); vU = position.xy; vA = step(aO.w, uAmt) * smoothstep(uBox * .5, uBox * .28, d) * smoothstep(.6, 2., d);
 vec4 v = viewMatrix * vec4(p + cameraPosition, 1.); vec3 s = (viewMatrix * vec4(uStreak, 0.)).xyz; float sz = uSize * (.5 + aO.w); vec2 ax = s.xy; float L = length(ax); vec2 dir = L > .001 ? ax / L : vec2(0., 1.); vec2 per = vec2(-dir.y, dir.x);
 v.xy += per * position.x * sz + dir * position.y * (sz + L); gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying vec2 vU; varying float vA; void main(){ float a = smoothstep(1., .2, length(vU)) * vA; if (a < .01) discard; gl_FragColor = vec4(vec3(1.05), a * .85);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    });
    this.flakes = new THREE.Mesh(g, m); this.flakes.frustumCulled = false; this.flakes.renderOrder = 20; this.scene.add(this.flakes);
  },
  snowfall(amt, vx = 1, vy = -1.6, vz = 0, streak = 0) { const u = this.flakeU; u.uAmt.value = amt; u.uVel.value.set(vx, vy, vz); u.uStreak.value.set(vx, vy, vz).multiplyScalar(streak); this.flakes.visible = amt > .005; },

  // ── Постобработка: свечение, лучи солнца, тональная кривая, виньетка, иней ──
  makePost() {
    const vs = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    const mk = (fs, un) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
    const P = this.P = { q, sc: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; q.frustumCulled = false; P.sc.add(q);
    P.down = mk(`varying vec2 vU; uniform sampler2D t; uniform vec2 px; uniform float cut; void main(){
 vec3 c = vec3(0.); for (int i = 0; i < 4; i++){ vec2 o = vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.); vec3 s = texture2D(t, vU + o * px).rgb; if (cut > 0.) { s = min(s, vec3(9.)); float l = max(s.r, max(s.g, s.b)); s *= smoothstep(cut, cut + .55, l); s /= 1. + l * .35; } c += s; } gl_FragColor = vec4(c * .25, 1.); }`, { t: { value: null }, px: { value: new V2() }, cut: { value: 0 } });
    P.up = mk(`varying vec2 vU; uniform sampler2D t, b; uniform vec2 px; void main(){
 vec3 c = texture2D(t, vU).rgb * 4.; c += (texture2D(t, vU + vec2(px.x, 0.)).rgb + texture2D(t, vU - vec2(px.x, 0.)).rgb + texture2D(t, vU + vec2(0., px.y)).rgb + texture2D(t, vU - vec2(0., px.y)).rgb) * 2.;
 c += texture2D(t, vU + px).rgb + texture2D(t, vU - px).rgb + texture2D(t, vU + vec2(px.x, -px.y)).rgb + texture2D(t, vU + vec2(-px.x, px.y)).rgb; gl_FragColor = vec4(texture2D(b, vU).rgb + c / 16. * .9, 1.); }`, { t: { value: null }, b: { value: null }, px: { value: new V2() } });
    P.out = mk(`varying vec2 vU; uniform sampler2D t, b, uNoise; uniform vec4 uP, uQ; uniform vec3 uSunS, uTint, uSunCol; uniform float uExp, uTime, uAsp; ${GLSL.tone}
void main(){
  vec2 d = vU - .5; vec3 c;
  if (uQ.x > .001) { c = vec3(0.); float r = dot(d, d) * uQ.x; for (int i = 0; i < 6; i++) c += texture2D(t, vU - d * r * float(i) * .09).rgb; c /= 6.; } else c = texture2D(t, vU).rgb;
  c += texture2D(b, vU).rgb * .16;
  if (uSunS.z > .001) { vec3 s = vec3(0.); vec2 q = vU, st = (uSunS.xy - vU) / 14.; float w = 1.; for (int i = 0; i < 14; i++) { s += texture2D(b, q).rgb * w; q += st; w *= .9; } c += s * uSunS.z * .028; }
  float v = 1. - uP.x * smoothstep(.18, .95, dot(d, d) * 1.9); c *= v;
  c = grade(toneMap(c * uExp * uTint)); float l = dot(c, vec3(.3, .6, .1)); c = mix(vec3(l), c, uQ.y);
  float e = smoothstep(.62 - uP.y * .42, 1.02 - uP.y * .3, length(d * vec2(1., .92)) * 1.42 + (texture2D(uNoise, vU * vec2(uAsp, 1.) * 1.3).a - .5) * .34 + (texture2D(uNoise, vU * vec2(uAsp, 1.) * 3.7).r - .5) * .22);
  c = mix(c, vec3(.88, .95, 1.), e * min(uP.y * 1.5, 1.) * .9); c = mix(c, vec3(1.), uP.z);
  c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
  c += (fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 170.;
  gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, b: { value: null }, uNoise: this.u.uNoise, uP: { value: new THREE.Vector4() }, uQ: { value: new THREE.Vector4(0, 1, 0, 0) }, uSunS: { value: v3() }, uTint: { value: v3(1, 1, 1) }, uSunCol: this.u.uSunCol, uExp: { value: 1 }, uTime: this.u.uTime, uAsp: { value: 1 } });
  },
  sizePost(w, h) {
    const P = this.P, o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    (P.rts || []).forEach(r => r.dispose()); P.main?.dispose();
    P.main = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: Math.min(this.msaa, this.quality >= 2 ? 4 : 2) }); P.rts = []; P.ups = [];
    for (let i = 0; i < 5; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); P.rts.push(new THREE.WebGLRenderTarget(w, h, o)); }
    P.ups = P.rts.slice(0, 4).map(r => new THREE.WebGLRenderTarget(r.width, r.height, o)); P.rts.push(...[]);
  },
  pass(m, to) { this.P.q.material = m; this.renderer.setRenderTarget(to); this.renderer.render(this.P.sc, this.P.cam); },

  render(dt) {
    const r = this.renderer, c = this.camera, F = this.fx; this.time += dt; this.u.uTime.value = this.time; r.info.reset();
    const fu = this.flakeU; fu.uOff.value.addScaledVector(fu.uVel.value, dt);
    // тряска камеры: сдвиг добавляется только на время кадра
    const sk = this.shakeAmt; this.shakeAmt = Math.max(0, sk - dt * (1.2 + sk * 1.5)); const px = c.position.x, py = c.position.y, qz = c.quaternion.clone();
    if (sk > .001) { const t = this.time * 31, a = sk * sk * .5; c.position.x += U.noise(t, 1.3) * a; c.position.y += U.noise(2.7, t) * a; c.quaternion.multiply(this._q || (this._q = new Q4())); c.rotateZ(U.noise(t, 9) * a * .06); }
    c.updateMatrixWorld();
    if (!this.post) { r.toneMappingExposure = this.exposure; r.setRenderTarget(null); r.render(this.scene, c); }
    else {
      const P = this.P; r.setRenderTarget(P.main); r.render(this.scene, c);
      let src = P.main; P.rts.forEach((t, i) => { const u = P.down.uniforms; u.t.value = src.texture; u.px.value.set(.5 / src.width, .5 / src.height); u.cut.value = i ? 0 : .92; this.pass(P.down, t); src = t; });
      for (let i = 3; i >= 0; i--) { const u = P.up.uniforms; u.t.value = src.texture; u.b.value = P.rts[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.pass(P.up, P.ups[i]); src = P.ups[i]; }
      const u = P.out.uniforms, s = v3().copy(this.u.uSunV.value).multiplyScalar(1000).add(c.position).project(c), fwd = c.getWorldDirection(v3()).dot(this.u.uSunV.value);
      u.t.value = P.main.texture; u.b.value = src.texture; u.uP.value.set(F.vignette, F.frost, F.flash, 0); u.uQ.value.set(F.blur, F.sat, 0, 0); u.uTint.value.copy(F.tint); u.uExp.value = this.exposure; u.uAsp.value = c.aspect;
      u.uSunS.value.set(s.x * .5 + .5, s.y * .5 + .5, F.shafts * U.smooth(0, .5, fwd)); this.pass(P.out, null);
      if (this.mir && this.mir.on) this.drawMirror();
    }
    c.position.x = px; c.position.y = py; c.quaternion.copy(qz);
  },
  // деревья между камерой и героем становятся прозрачными
  focus(p, r) { this.u.uFoc.value.set(p.x, p.y, p.z, r); },
  shake(a) { this.shakeAmt = Math.min(2.2, Math.max(this.shakeAmt, a)); },

  // Зеркало заднего вида: at — откуда, to — куда, rect — место на экране в css-пикселях
  mirror(on, at, to, rect, fov = 33) { const M = this.mir || (this.mir = { cam: new THREE.PerspectiveCamera(33, 3, .3, 3000), n: 0 }); M.on = on && this.post; if (!M.on) return; M.cam.position.copy(at); M.cam.up.set(0, 1, 0); M.cam.lookAt(to); M.cam.fov = fov; M.r = rect; },
  drawMirror() {
    const M = this.mir, r = this.renderer, R = M.r, pr = r.getPixelRatio(), w = Math.round(R.w * Math.min(pr, 1.25)), h = Math.round(R.h * Math.min(pr, 1.25)); if (!M.rt || M.rt.width !== w || M.rt.height !== h) { M.rt && M.rt.dispose(); M.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: Math.min(this.msaa, 2) }); }
    if (!M.mat) M.mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vU; void main(){ vU = vec2(1. - uv.x, uv.y); gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vU; uniform sampler2D t; ${GLSL.tone} void main(){ vec3 c = grade(toneMap(texture2D(t, vU).rgb)); vec2 d = vU - .5; c *= 1. - .5 * smoothstep(.3, .75, length(d * vec2(.8, 1.))); c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); gl_FragColor = vec4(c, 1.); }`, uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, toneMapped: false });
    if (M.n++ % 2 === 0) { const c = M.cam; c.aspect = w / h; c.updateProjectionMatrix(); c.updateMatrixWorld(); const su = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(M.rt); r.render(this.scene, c); r.shadowMap.autoUpdate = su; }
    M.mat.uniforms.t.value = M.rt.texture; r.setRenderTarget(null); r.setViewport(R.x, this.h - R.y - R.h, R.w, R.h); r.setScissor(R.x, this.h - R.y - R.h, R.w, R.h); r.setScissorTest(true); this.P.q.material = M.mat; r.autoClear = false; r.render(this.P.sc, this.P.cam); r.autoClear = true; r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h);
  },

  // сменить качество на ходу
  setQuality(q) {
    if (q === this.quality) return; this.quality = q; const r = this.renderer, s = this.sun.shadow; s.mapSize.setScalar([1024, 2048, 2048][q]); if (s.map) { s.map.dispose(); s.map = null; }
    this.post = q >= 1 && this.probe(); if (this.post && !this.P) this.makePost(); this.resize();
  },
  // заранее собрать шейдеры, чтобы первый кадр не дёрнулся
  async warm() { const r = this.renderer; r.setRenderTarget(this.post ? this.P.main : null); try { await r.compileAsync(this.scene, this.camera); } catch (_) { } r.setRenderTarget(null); },

  // Освободить всё, что создал режим
  dispose(root) { this.u.uFoc.value.w = 0; root.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.skeleton) o.skeleton.dispose(); }); root.removeFromParent(); },
};

// ── Частицы: облачка снега, комья, искры ────────────────────────────────
class Particles {
  constructor(max, parent, o = {}) {
    this.max = max; this.n = 0; this.head = 0; this.a = new Float32Array(max * 4); this.b = new Float32Array(max * 4); this.c = new Float32Array(max * 3); this.d = [];
    for (let i = 0; i < max; i++) this.d.push({ life: 0, t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, rot: 0, vr: 0, al: 1, g: 0, dr: 0, cell: 0, r: 1, gg: 1, bb: 1 });
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, arr, k) => { const q = new THREE.InstancedBufferAttribute(arr, k); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); return q; };
    this.qa = at('aA', this.a, 4); this.qb = at('aB', this.b, 4); this.qc = at('aC', this.c, 3);
    this.mesh = new THREE.Mesh(g, Particles.material()); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; parent.add(this.mesh); g.instanceCount = 0;
  }
  static texture() {
    if (this.tex) return this.tex; const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S * 2; const x = cv.getContext('2d'), r = U.rng(8);
    const blob = (cx, cy, rad, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.5, `rgba(255,255,255,${a * .55})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill(); };
    const clip = (i, j, f) => { x.save(); x.beginPath(); x.rect(i * S, j * S, S, S); x.clip(); x.translate(i * S + S / 2, j * S + S / 2); f(); x.restore(); };
    clip(0, 0, () => { for (let i = 0; i < 46; i++) { const a = r() * 7, d = Math.sqrt(r()) * 34; blob(Math.cos(a) * d, Math.sin(a) * d, 12 + r() * 16, .2); } });            // клуб
    clip(1, 0, () => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, d = 40 + r() * 14; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); x.fill(); }); // ком
    clip(0, 1, () => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57, d = i % 2 ? 22 : 56; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); x.fill(); }); // звезда
    clip(1, 1, () => { blob(0, 0, 60, 1); }); // мягкая точка
    const t = this.tex = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; return t;
  }
  static material() {
    return this.mat || (this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...Gfx.u, t: { value: this.texture() } },
      vertexShader: `attribute vec4 aA, aB; attribute vec3 aC; varying vec2 vU, vP; varying vec4 vC; varying vec3 vVP; varying float vK;
void main(){ vec4 v = viewMatrix * vec4(aA.xyz, 1.); float c = cos(aB.x), s = sin(aB.x); vP = position.xy; vec2 q = vec2(position.x * c - position.y * s, position.x * s + position.y * c); v.xy += q * aA.w; vVP = v.xyz; vK = aB.z;
 vec2 cell = vec2(mod(aB.z, 2.), 1. - floor(aB.z * .5)); vU = (cell + position.xy * .5 + .5) * .5; vP = q; vC = vec4(aC, aB.y); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `#include <common>
varying vec2 vU, vP; varying vec4 vC; varying vec3 vVP; varying float vK; uniform sampler2D t; uniform vec3 uPuff; ${GLSL.sky}
void main(){ float a = texture2D(t, vU).a * vC.a; if (a < .004) discard; vec3 L = (viewMatrix * vec4(uSunDir, 0.)).xyz; float l = dot(normalize(vec3(vP, .75)), L) * .5 + .5; vec3 c = vC.rgb;
 if (vK < 1.5) { vec3 sk = max(uSkyMid, uPuff); c *= mix(sk * .62 + .2, uSunCol * .62 + sk * .3 + .2, l * l); } else if (vK < 2.5) c *= 1.6; c = applyFog(c, vVP); gl_FragColor = vec4(c, a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
    }));
  }
  // cell: 0 клуб, 1 ком, 2 звезда, 3 точка
  emit(x, y, z, vx, vy, vz, o) {
    const p = this.d[this.head]; this.head = (this.head + 1) % this.max;
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.t = o.life ?? 1; p.s0 = o.s0 ?? .2; p.s1 = o.s1 ?? p.s0; p.rot = U.rand(0, 6.28); p.vr = o.vr ?? U.rand(-1, 1); p.al = o.a ?? 1; p.g = o.g ?? 0; p.dr = o.drag ?? 0; p.cell = o.cell ?? 0; const c = o.c; p.r = c ? c.r : 1; p.gg = c ? c.g : 1; p.bb = c ? c.b : 1; p.floor = o.floor ?? -1e9; return p;
  }
  burst(p, n, sp, o, up = .5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.random(), s = sp * (.35 + .65 * Math.random()); this.emit(p.x, p.y, p.z, Math.cos(a) * s * (1 - e * .4), s * (up + e * .6), Math.sin(a) * s * (1 - e * .4), o); } }
  update(dt) {
    let n = 0; const { a, b, c } = this;
    for (const p of this.d) {
      if (p.t <= 0) continue; p.t -= dt; if (p.t <= 0) continue;
      const k = 1 - p.t / p.life, dr = Math.exp(-p.dr * dt); p.vx *= dr; p.vy = p.vy * dr - p.g * dt; p.vz *= dr; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; if (p.y < p.floor) { p.y = p.floor; p.vy *= -.3; p.vx *= .6; p.vz *= .6; }
      const i = n * 4; a[i] = p.x; a[i + 1] = p.y; a[i + 2] = p.z; a[i + 3] = p.s0 + (p.s1 - p.s0) * (1 - (1 - k) * (1 - k)); b[i] = p.rot; b[i + 1] = p.al * Math.min(1, k * 12) * (1 - k * k); b[i + 2] = p.cell; c[n * 3] = p.r; c[n * 3 + 1] = p.gg; c[n * 3 + 2] = p.bb; n++;
    }
    this.g.instanceCount = this.n = n; this.qa.needsUpdate = this.qb.needsUpdate = this.qc.needsUpdate = true;
  }
}
