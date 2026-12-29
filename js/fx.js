'use strict';
// Эффекты и ввод: снежные брызги, лыжня, звёздочки из глаз, клавиатура, касания
const FX = {
  c: { snow: null, red: col(0xe8432b), gold: col(0xffc93a), blue: col(0x7fc8f0), brown: col(0x8a5a34), grey: col(0x8f8a84), smoke: col(0xb8bcc4), pink: col(0xf28ab0), fire: col(0xff8a2a), green: col(0x7fae4a) },
  init(root, n) { this.p = new Particles(n, root); return this.p; },
  poof(p, n = 14, sp = 4, s = .5, o = {}) { this.p.burst(p, n, sp, { life: .9, s0: s * .5, s1: s * 1.9, a: .85, g: 3, drag: 2.4, ...o }, .5); },
  chunks(p, n = 10, sp = 6, s = .14, c) { this.p.burst(p, n, sp, { life: 1.1, s0: s, s1: s * .6, cell: 1, g: 15, a: 1, vr: 8, c, floor: p.y - .4 }, .7); },
  stars(p, n = 9, sp = 5, s = .3) { this.p.burst(p, n, sp, { life: .8, s0: s, s1: s * .3, cell: 2, g: 5, a: 1, vr: 7, c: this.c.gold }, .5); },
  sparkle(p, c = this.c.gold, n = 12) { this.p.burst(p, n, 4, { life: .7, s0: .16, s1: .03, cell: 2, g: 2, a: 1, vr: 6, c }, .4); },
  // звёзды кружат вокруг головы
  dizzy(p, t, s = 1) { const a = t * 6; for (let i = 0; i < 2; i++) this.p.emit(p.x + Math.cos(a + i * 3.14) * .42 * s, p.y + (.42 + .06 * Math.sin(a * 2)) * s, p.z + Math.sin(a + i * 3.14) * .42 * s, 0, 0, 0, { life: .22, s0: .12 * s, s1: .06 * s, cell: 2, a: 1, vr: 4, c: this.c.gold }); },
  fire(p, s = 1) { this.p.emit(p.x + U.rand(-.12, .12) * s, p.y + .18 * s, p.z + U.rand(-.12, .12) * s, 0, 1.5 * s, 0, { life: .55, s0: .30 * s, s1: .06 * s, cell: 3, a: .8, c: this.c.fire, vr: 2 }); if (Math.random() < .25) this.p.emit(p.x, p.y + .8 * s, p.z, U.rand(-.2, .2), 1.1 * s, U.rand(-.2, .2), { life: 2, s0: .2 * s, s1: .75 * s, a: .22, c: this.c.smoke }); },
};

// След на снегу: лента из четырёхугольников, старые звенья переписываются
class Trail {
  constructor(parent, n = 420, w = .055, color = 0x7d9cc2, a = .5) {
    this.n = n; this.w = w; this.i = 0; this.last = null; const g = this.g = new THREE.BufferGeometry(); this.P = new Float32Array(n * 12); const I = []; for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I); this.mesh = new THREE.Mesh(g, Trail.mat(color, a)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; parent.add(this.mesh);
  }
  static mat(c, a) { const k = c + '_' + a; return (Trail.m[k] ||= Gfx.patch(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide }), 'trail')); }
  add(x, y, z, dx, dz) { // dx,dz — направление движения
    const l = Math.hypot(dx, dz) || 1, px = -dz / l * this.w, pz = dx / l * this.w, c = [x - px, y, z - pz, x + px, y, z + pz]; if (this.last && Math.hypot(x - this.lx, z - this.lz) < 6) { this.P.set(this.last, this.i * 12); this.P.set(c, this.i * 12 + 6); this.i = (this.i + 1) % this.n; this.g.attributes.position.needsUpdate = true; } this.last = c; this.lx = x; this.lz = z;
  }
  cut() { this.last = null; }
}
Trail.m = {};

// Набор одинаковых предметов: деревья, камни, цветы
const scatter = (parent, geo, mat, list, o = {}) => { // list: [x,y,z,масштаб,поворот,наклонX,наклонZ,sy]
  if (!list.length) return null; const m = new THREE.InstancedMesh(geo, mat, list.length), q = new Q4(), e = new THREE.Euler(), M = new M4(), p = v3(), s = v3(); list.forEach((t, i) => { q.setFromEuler(e.set(t[5] || 0, t[4] || 0, t[6] || 0, 'YXZ')); M.compose(p.set(t[0], t[1], t[2]), q, s.set(t[3], t[7] || t[3], t[3])); m.setMatrixAt(i, M); if (o.tint) { const k = o.tint(t, i); m.setColorAt(i, k); } });
  m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; m.computeBoundingSphere(); parent.add(m); return m;
};

// ── Ввод ──
const Input = {
  k: new Set(), hit: new Set(), x: 0, y: 0, tx: 0, ty: 0, btn: {}, drag: { x: 0, y: 0 }, wheel: 0, touch: false,
  map: { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'jump', ShiftLeft: 'hold', ShiftRight: 'hold', KeyE: 'act', Enter: 'act', KeyX: 'limp', KeyF: 'cam', KeyQ: 'spec' },
  init() {
    addEventListener('keydown', e => { if (e.target.closest?.('input,select')) return; const a = this.map[e.code]; if (a && (Game.state === 'play' || Game.state === 'flat')) { e.preventDefault(); if (!this.k.has(a)) this.hit.add(a); this.k.add(a); } if (!e.repeat) Game.key(e); });
    addEventListener('keyup', e => { const a = this.map[e.code]; if (a) this.k.delete(a); }); addEventListener('blur', () => { this.k.clear(); this.btn = {}; Game.blur(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) Game.blur(); Snd.tab(document.hidden); });
    this.noZoom(); const c = Gfx.canvas; let id = null, px = 0, py = 0; const pts = new Map(); let pd = 0;
    c.addEventListener('pointerdown', e => { this.setTouch(e.pointerType === 'touch'); pts.set(e.pointerId, [e.clientX, e.clientY]); if (id === null) { id = e.pointerId; px = e.clientX; py = e.clientY; } Game.pointer('down', e); try { c.setPointerCapture(e.pointerId); } catch (_) { } });
    c.addEventListener('pointermove', e => { if (pts.has(e.pointerId)) { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) this.wheel += (pd - d) * 2; pd = d; } } if (e.pointerId === id && pts.size < 2) { this.drag.x += e.clientX - px; this.drag.y += e.clientY - py; px = e.clientX; py = e.clientY; } Game.pointer('move', e); });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pd = 0; if (e.pointerId === id) id = null; Game.pointer('up', e); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', e => { this.wheel += e.deltaY; e.preventDefault(); }, { passive: false }); c.addEventListener('contextmenu', e => e.preventDefault());
  },
  // браузер не должен приближать страницу; если всё-таки приблизил, возвращаем как было
  noZoom() {
    const no = e => { if (e.cancelable) e.preventDefault(); }, o = { passive: false }; for (const n of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(n, no, o); document.addEventListener('touchmove', e => { if (e.touches.length > 1) no(e); }, o); addEventListener('wheel', e => { if (e.ctrlKey) no(e); }, o); document.addEventListener('dblclick', no);
    const v = window.visualViewport, m = document.querySelector('meta[name=viewport]'), base = m.content; let t = 0, n = 0; if (!v) return; const back = () => { clearTimeout(t); t = setTimeout(() => { if (v.scale > 1.01) { m.content = base + (++n % 2 ? ', interactive-widget=resizes-visual' : ''); scrollTo(0, 0); } }, 250); }; v.addEventListener('resize', back); document.addEventListener('touchend', back, { passive: true });
  },
  setTouch(t) { if (t !== this.touch) { this.touch = t; document.body.classList.toggle('touch', t); } },
  down(a) { return this.k.has(a) || !!this.btn[a]; }, was(a) { const h = this.hit.has(a); return h; },
  press(a, on) { if (on && !this.btn[a]) this.hit.add(a); this.btn[a] = on; },
  poll(dt) { const X = (this.down('r') ? 1 : 0) - (this.down('l') ? 1 : 0), Y = (this.down('u') ? 1 : 0) - (this.down('d') ? 1 : 0); const x = Math.abs(this.tx) > .08 ? this.tx : X, y = Math.abs(this.ty) > .08 ? this.ty : Y; this.x = U.damp(this.x, x, Math.abs(x) > .01 ? 11 : 16, dt); this.y = U.damp(this.y, y, 14, dt); if (Math.abs(this.x) < .01) this.x = 0; if (Math.abs(this.y) < .01) this.y = 0; },
  end() { this.hit.clear(); this.drag.x = this.drag.y = 0; this.wheel = 0; }, reset() { this.k.clear(); this.hit.clear(); this.btn = {}; this.tx = this.ty = this.x = this.y = 0; },
};
