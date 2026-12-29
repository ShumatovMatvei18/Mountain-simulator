'use strict';
// Звук: голоса, эффекты, музыка. Файлы — склеенные MP3, указатель лежит в sounds.js
const WHO = {
  gora: [_t('Гора'), '#ffb59e'], kom: [_t('Геннадий'), '#ffd069'], ski: [_t('Лыжник'), '#8fd8ff'], clm: [_t('Альпинист'), '#ffb27a'], gran: [_t('Бабушка Зина'), '#ffa8c8'], bear: [_t('Медведь'), '#e0b088'], peng: [_t('Пингвин'), '#c4e6ff'], yeti: [_t('Йети'), '#b8d4ff'], goat: [_t('Козёл Аркадий'), '#f0dcae'], cow: [_t('Корова Зорька'), '#ffcfa8'], marm: [_t('Сурок'), '#e6c08a'], blog: [_t('Валера, блогер'), '#ff9fd0'], tour: [_t('Турист'), '#ffe08a'], keep: [_t('Смотритель Фёдор'), '#bfe3b0'], pro: [_t('Мастер спорта'), '#c8f0c0'], cub: [_t('Медвежонок'), '#f0c8a0'], mum: [_t('Медведица'), '#e0b088'], ins: [_t('Палыч'), '#a8ecb8'], par: [_t('Парашютист'), '#ffd98a'], san: [_t('Санта Клаус'), '#ffb0a8'], goo: [_t('Гусь'), '#e8dcc0'], pil: [_t('Пилот'), '#c8dcff'],
};
const Snd = {
  ctx: null, raw: {}, dec: new Map(), loops: {}, vol: {}, last: {}, cur: null, tracks: {}, q: [],
  // сначала эффекты и гора, потом остальные; игра их не ждёт
  async load() {
    if (typeof SOUNDS === 'undefined') return; const get = async k => { for (let i = 0; i < 2; i++) try { const r = await fetch((k === 'sfx' ? SOUNDS.dir : VOICE.dir) + k + '.mp3'); if (!r.ok) throw 0; this.raw[k] = await r.arrayBuffer(); return; } catch (_) { } }; const [a, b, ...c] = ['sfx', 'gora', ...SOUNDS.packs.filter(k => k !== 'sfx' && k !== 'gora')]; await Promise.all([get(a), get(b)]); if (this.ctx) this.warm(); await Promise.all(c.map(get));
  },
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.paused) this.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.ctx = new C({ latencyHint: 'interactive' }); const cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.knee.value = 10; cp.ratio.value = 5; cp.attack.value = .004; cp.release.value = .16; this.out = c.createGain(); this.out.connect(cp); cp.connect(c.destination); for (const k of ['music', 'voice', 'sfx']) { const g = this.vol[k] = c.createGain(); if (k !== 'sfx') g.connect(this.out); } this.duck = c.createGain(); this.duck.connect(this.vol.music); this.duckS = c.createGain(); this.vol.sfx.connect(this.duckS); this.duckS.connect(this.out); this.volumes(); this.noise = this.mkNoise(); this.warm(); if (this.want !== undefined) this.music(this.want);
  },
  volumes() { if (!this.ctx) return; const s = Save.d.set, m = s.mute ? 0 : 1, t = this.ctx.currentTime; this.vol.music.gain.setTargetAtTime(s.music * s.music * .9 * m, t, .05); this.vol.voice.gain.setTargetAtTime(s.voice * 1.15 * m, t, .05); this.vol.sfx.gain.setTargetAtTime(s.sfx * s.sfx * 1.1 * m, t, .05); },
  mkNoise() { const c = this.ctx, b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = l * .86 + w * .14; d[i] = w * .35 + l * 1.7; } const f = 2000; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[d.length - f + i] * (1 - k); } return b; },
  // короткие звуки раскодируются заранее, реплики — по запросу
  warm() { if (typeof SOUNDS === 'undefined') return; for (const n in SOUNDS.sfx) SOUNDS.sfx[n].forEach(e => this.decode('sfx', e)); },
  decode(pack, e) { const k = pack + e[0], h = this.dec.get(k); if (h) return h; const r = this.raw[pack]; if (!r || !this.ctx) return null; const p = new Promise((ok, no) => this.ctx.decodeAudioData(r.slice(e[0], e[0] + e[1]), ok, no)).then(b => (p.b = b)).catch(() => null); this.dec.set(k, p); if (this.dec.size > 260) { for (const [q] of this.dec) if (!q.startsWith('sfx')) { this.dec.delete(q); break; } } return p; },
  pan(at) { const c = Gfx.camera, d = this._d || (this._d = v3()); d.subVectors(at, c.position); const l = d.length(), r = this._r || (this._r = v3()); r.setFromMatrixColumn(c.matrixWorld, 0); return [U.clamp(d.dot(r) / (l + 2), -.8, .8), 1 / (1 + Math.pow(l / 26, 1.6))]; },
  sfx(n, o = {}) {
    if (!this.ctx || typeof SOUNDS === 'undefined' || this.paused) return; const L = SOUNDS.sfx[n]; if (!L) return; const t = this.ctx.currentTime, lk = 's' + n; if (this.last[lk] && t - this.last[lk] < .045) return; this.last[lk] = t; const e = U.pick(L), p = this.decode('sfx', e); if (!p) return; let v = o.v ?? 1, pn = 0; if (o.at) { const [a, b] = this.pan(o.at); pn = a; v *= b; } if (v < .01) return;
    const go = b => { if (!b) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = (o.p ?? 1) * U.rand(.96, 1.04) * (Game.ts < .8 ? .78 : 1); g.gain.value = v; s.connect(g); if (pn && this.ctx.createStereoPanner) { const q = this.ctx.createStereoPanner(); q.pan.value = pn; g.connect(q); q.connect(this.vol.sfx); } else g.connect(this.vol.sfx); s.start(0, SOUNDS.skip); }; p.b ? go(p.b) : p.then(go);
  },
  // непрерывные шумы: ветер, скольжение, гул лавины
  loop(n, v, rate = 1) {
    if (!this.ctx) return; let L = this.loops[n]; if (!L) { if (v < .01) return; const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const f = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain(); g.gain.value = 0; const P = { wind: ['bandpass', 420, .7, 1.0], carve: ['bandpass', 2300, .5, .55], rumble: ['lowpass', 150, .4, 2.6], fire: ['bandpass', 900, .4, .4], storm: ['bandpass', 640, 1.6, 1.3] }[n] || ['lowpass', 800, .5, 1]; f.type = P[0]; f.frequency.value = P[1]; f.Q.value = P[2]; f2.type = 'lowpass'; f2.frequency.value = 6500; s.connect(f); f.connect(f2); f2.connect(g); g.connect(this.vol.sfx); s.start(0, Math.random() * 2); L = this.loops[n] = { s, f, g, P }; }
    const t = this.ctx.currentTime, w = n === 'wind' || n === 'storm' ? 1 + .35 * Math.sin(t * .9) * Math.sin(t * .37 + 1) : 1; L.g.gain.setTargetAtTime(v * L.P[3] * w * .6, t, .06); L.f.frequency.setTargetAtTime(L.P[1] * rate * w, t, .08); L.s.playbackRate.setTargetAtTime(.8 + rate * .2, t, .1);
  },
  quiet() { for (const k in this.loops) this.loop(k, 0); }, hush() { this.stopVoice(); this.q = []; },

  // ── Реплики: одна за раз, важная перебивает ──
  say(who, key, o = {}) {
    let L = LINES[who]?.[key]; if (!L && o.alt) { key = o.alt; L = LINES[who]?.[key]; } if (!L || !L.length) { if (Game.test) (this.missing ||= new Set()).add(who + '.' + key); return 0; } const now = Gfx.time, pr = o.prio ?? 1, k = who + key, c = this.cur; if (c && now < c.end) { if (pr <= c.prio && !o.now) { if (pr >= 3 || o.wait) this.q.push([who, key, { ...o, prio: pr }, now + 4]); return 0; } } if (!o.skit && this.q.length) this.q = this.q.filter(e => !e[2].skit); if (pr < 2 && this.last[k] && now - this.last[k] < 7) return 0; this.last[k] = now;
    // не повторяться: перебираем варианты по кругу в случайном порядке
    const B = Save.d.heard ||= {}, z = (this.lastI ||= {}); let b = B[k] = (Array.isArray(B[k]) ? B[k] : []).filter(i => i < L.length); if (!b.length) { b = B[k] = U.shuffle(L.map((_, i) => i)); if (L.length > 1 && b[b.length - 1] === z[k]) b.unshift(b.pop()); } const i = z[k] = b.pop(), txt = L[i].split('|')[0], e = typeof SOUNDS !== 'undefined' && VOICE.v[who]?.[key]?.[i], d = e ? e[2] : .7 + txt.length * .062; this.stopVoice(); const me = this.cur = { who, key, t0: now, end: now + d, prio: pr, env: e ? e[3] : null, d }; const w = WHO[who]; UI.sub(w[0], w[1], txt, d);
    if (this.ctx && e) { const p = this.decode(who, e); if (p) p.then(b2 => { if (!b2 || this.cur !== me || this.paused) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b2; g.gain.value = o.v ?? 1; s.connect(g); g.connect(this.vol.voice); s.start(0, SOUNDS.skip); me.s = s; me.g = g; me.t0 = Gfx.time; me.end = Gfx.time + d; }); this.hushFor(true); } return d;
  },
  // пока кто-то говорит, музыка и шум отступают
  hushFor(on) { if (!this.ctx) return; const t = this.ctx.currentTime; this.duck.gain.setTargetAtTime(on ? .4 : 1, t, on ? .06 : .3); this.duckS.gain.setTargetAtTime(on ? .55 : 1, t, on ? .05 : .22); },
  // разговор по ролям
  talk(a) { this.q = a.map(([w, k, o]) => [w, k, { prio: 3, ...o }, Infinity]); },
  stopVoice() { const c = this.cur; if (c && c.s) { try { c.g.gain.setTargetAtTime(0, this.ctx.currentTime, .025); c.s.stop(this.ctx.currentTime + .12); } catch (_) { } } this.cur = null; },
  // насколько открыт рот говорящего
  mouth(who) { const c = this.cur; if (!c || c.who !== who) return 0; const t = Gfx.time - c.t0; if (t < 0 || t > c.d) return 0; if (c.env) { const f = t * 20, i = f | 0, a = c.env.charCodeAt(i) - 48 || 0, b = c.env.charCodeAt(i + 1) - 48 || 0; return U.clamp((a + (b - a) * (f - i)) / 9); } return .25 + .6 * Math.abs(Math.sin(t * 11) * Math.sin(t * 5.3)); },
  talking(who) { return !!this.cur && this.cur.who === who && Gfx.time < this.cur.end; }, get busy() { return !!this.cur && Gfx.time < this.cur.end; },
  frame() { const c = this.cur; if (c && Gfx.time > c.end + .05) { this.cur = null; this.hushFor(false); } if (!this.cur && this.q.length) { const [w, k, o, till] = this.q.shift(); if (w === 'sfx') this.sfx(k, { v: .8 }); else if (Gfx.time < till) this.say(w, k, o); } },

  // ── Музыка ──
  async music(n) {
    this.want = n; if (!this.ctx) return; const now = this.ctx.currentTime, P = this.playing; if (P && P.n === n) return; if (P) { P.g.gain.setTargetAtTime(0, now, .35); try { P.s.stop(now + 2); } catch (_) { } this.playing = null; } const M = n && typeof SOUNDS !== 'undefined' && SOUNDS.music[n]; if (!M) return; let b = this.tracks[n]; if (!b) { try { const r = await fetch('music/' + M[0] + '.mp3'); b = await this.ctx.decodeAudioData(await r.arrayBuffer()); } catch (_) { return; } const ks = Object.keys(this.tracks); if (ks.length > 1) delete this.tracks[ks[0]]; this.tracks[n] = b; } if (this.want !== n || (this.playing && this.playing.n === n)) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; if (M[1]) { s.loop = true; s.loopStart = M[2]; s.loopEnd = M[3]; } g.gain.value = 0; g.gain.setTargetAtTime(M[4] ?? 1, this.ctx.currentTime, .12); s.connect(g); g.connect(this.duck); s.start(0, M[2] || 0); const Q = this.playing = { n, s, g, t0: this.ctx.currentTime }; if (!M[1]) s.onended = () => { if (this.playing === Q) { this.playing = null; if (this.want === n) this.music('menu'); } };
  },
  pause(on) { this.paused = on; if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); },
  // вкладку спрятали — молчим, даже в меню
  tab(off) { if (this.ctx) off ? this.ctx.suspend() : this.paused || this.ctx.resume(); },
};
