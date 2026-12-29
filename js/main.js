'use strict';
// Главный цикл: загрузка, меню, режимы, пауза
const Game = {
  state: 'load', mode: null, kind: null, ts: 1, q: new URLSearchParams(location.search), acc: 0,
  msgs: [_t('Будим гору. Осторожно.'), _t('Пересчитываем пингвинов…'), _t('Уговариваем медведя поспать…'), _t('Прячем мост…'), _t('Бабушка Зина смазывает лыжи…'), _t('Раскладываем снег ровным слоем…'), _t('Учим козла считать до трёх…'), _t('Проверяем 206 костей…')],
  next: () => new Promise(r => setTimeout(r, 0)),
  async boot() {
    Lang.page(); Save.load(); await MyFace.load(); UI.init(); this.test = this.q.has('test'); Gfx.canvas = document.getElementById('view'); Input.init(); Flat.init(); if (matchMedia('(pointer: coarse)').matches) Input.setTouch(true);
    // сначала вход, серверы и меню, и только потом тяжёлая графика: без неё всё это тоже работает
    for (const f of [() => Admin.init(), () => Net.init(), () => Live.init(), () => Ad.init(), () => { Snd.load(); }]) try { f(); } catch (e) { console.error(e); }
    const wake = () => { Snd.init(); }; for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true });
    let m = this.q.get('m'); try { m = sessionStorage.getItem('ms-again') || m; sessionStorage.removeItem('ms-again'); } catch (_) { }
    if (!m) this.menu(); window.MENU = true; if (!this.test) { this.last = performance.now(); requestAnimationFrame(t => this.loop(t)); } this.start3d();
    if (m) await this.play(m); else { await this.g3; try { if (!this.ok3) throw 0; const q = (sessionStorage.getItem('ms-face') || '').split(' '); sessionStorage.removeItem('ms-face'); if (FROLE[q[0]] && Date.now() - q[1] < 120000) { FaceUI.open(q[0], () => UI.menuPanelOff()); FaceUI.home(_t('Камера разрешена. Нажми «Сделать фото» ещё раз.')); } } catch (_) { } } window.READY = true;
  },
  // ── 3D-графика: проверка, загрузка в фоне, запасной вариант ──
  ok3: false, no3: '', p3: 0,
  can3d() { if (this.q.has('nogl') || !window.WebGLRenderingContext) return false; try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) return false; const e = g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); return true; } catch (_) { return false; } },
  start3d() {
    return this.g3 ||= (async () => {
      const up = p => { this.p3 = p; if (this.state === 'load') UI.loading(p, this.tip(p)); else UI.gl(); }; await this.next(); if (!this.can3d()) { this.no3 = 'gl'; this.end3d(); return false; }
      try {
        const s = Save.d.set; let q = this.q.has('q') ? +this.q.get('q') : s.q; if (!(q >= 0)) q = this.guess(); up(.05); await Promise.all([document.fonts.load('40px "Dela Gothic One"', 'НЕ'), document.fonts.load('40px "Dela Gothic One"', 'Mo'), document.fonts.load('16px Rubik', 'Рr')]).catch(() => { }); Gfx.wantPost = true; Gfx.init(Gfx.canvas, q); Gfx.canvas.addEventListener('webglcontextlost', () => this.lost()); await this.next();
        const S = new MenuScene(); await S.build(p => { up(.1 + p * .85); return this.next(); }); S.show(true); if (!this.test) await Gfx.warm(); this.scene = S; this.ok3 = true; if (this.state === 'brief') S.pick(this.bk); if (!this.q.has('q') && s.q >= 0 && s.q !== Gfx.quality) Gfx.setQuality(s.q);
      } catch (e) { console.error(e); this.no3 = 'err'; } this.end3d(); return this.ok3;
    })();
  },
  end3d() { Flat.show(!this.ok3); UI.gl(); if (this.no3 && this.state === 'brief') Flat.brief(this.bk); },
  // то, что без 3D не работает, ждёт загрузки
  async with3(f) { if (!this.ok3 && !this.no3) { const s = this.state; this.state = 'load'; UI.loading(this.p3, this.tip(this.p3)); await this.g3; this.state = s; UI.loaded(); } if (this.ok3) f(); },
  // видеокарта отвалилась: браузер часто возвращает её сам, поэтому немного ждём
  lost() { if (this.state === 'play') this.pause(); setTimeout(() => { try { if (Gfx.renderer.getContext().isContextLost()) this.fail(new Error('WebGL context lost'), this.kind); } catch (_) { } }, 3000); },
  again(k) { try { if (k) sessionStorage.setItem('ms-again', k); } catch (_) { } location.reload(); },
  fail(e, k) {
    console.error(e); if (this.state === 'fail') return; try { this.leave(); } catch (_) { } this.state = 'fail'; this.ok3 = false; this.no3 = 'err'; UI.clear(); UI.loaded(); UI.hud.hidden = UI.touchEl.hidden = UI.menuEl.hidden = true; Flat.show(true); Snd.hush();
    UI.open(`<h2>${_t('Гора не проснулась')}</h2><p class="lead">${_t('3D-графика не загрузилась. Попробуй ещё раз или играй в простом 2D.')}</p><p class="a-n" id="e-why"></p><div class="row" style="flex-direction:column"><button class="btn go" id="e-re">${_t('Повторить попытку')}</button><button class="btn" id="e-2d">${_t('Играть в 2D')}</button><button class="btn" id="e-out">${_t('{0}В меню', UI.ic('back'))}</button></div>`, null, true); UI.$('e-why').textContent = String(e && e.message || e).slice(0, 160); UI.$('e-re').onclick = () => this.again(k); UI.$('e-2d').onclick = () => (k ? this.play(k) : this.menu()); UI.$('e-out').onclick = () => this.menu();
  },
  // какая картинка потянет: видеокарта и размер экрана
  guess() { const sm = Math.min(screen.width, screen.height) < 700 || matchMedia('(pointer: coarse)').matches; try { const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'), n = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; if (g && g.getExtension('WEBGL_lose_context')) g.getExtension('WEBGL_lose_context').loseContext(); if (/swiftshader|llvmpipe|software|basic render/i.test(n)) return 0; if (/intel.*(hd|uhd) graphics [2-6]\d\d\b/i.test(n)) return 1; } catch (_) { } return sm ? 1 : 2; },
  quality(v) { if (!this.ok3) return; const q = v >= 0 ? v : this.guess(); Gfx.setQuality(q); },
  async menu() {
    this.pk = (this.pk || 0) + 1; this.leave(); this.kind = null; Net.lobby(); if (this.ok3) this.scene.show(true); Flat.show(!this.ok3); this.state = 'menu'; UI.clear(); UI.menu(); UI.loaded(); Snd.music('menu'); Input.reset();
  },
  tip(p) { const n = Math.floor(p * 3.4); if (n !== this._n) { this._n = n; this._m = U.pick(this.msgs); } return this._m; },
  hover(k) { if (this.scene && this.state === 'menu') this.scene.hover(k); },
  choose(k) { this.state = 'brief'; this.bk = k; if (this.scene) this.scene.pick(k); if (this.no3) Flat.brief(k); else UI.brief(k); Snd.say('gora', 'pick_' + k, { prio: 4 }); },
  async play(k) {
    if (!MAPS[k]) k = 'ski'; const tk = this.pk = (this.pk || 0) + 1; if (!this.ok3 && !this.no3) { this.leave(); this.state = 'load'; UI.clear(); UI.panel.hidden = UI.menuEl.hidden = true; UI.loading(this.p3, this.tip(this.p3)); await this.start3d(); if (tk !== this.pk) return; UI.loaded(); }
    if (this.no3) { this.leave(); Flat.play(k); return; } try { await this.play3d(k); } catch (e) { this.fail(e, k); }
  },
  async play3d(k) {
    this.leave(); this.state = 'load'; Flat.show(false); this.kind = k; const role = this.role = MAPS[k].role; if (Save.d.last !== k) { (Save.d.map ||= {})[role] = k; Save.put(); } UI.clear(); UI.hud.hidden = true; UI.panel.hidden = true; UI.menuEl.hidden = true; UI.loading(.02, U.pick(this.msgs)); await new Promise(r => setTimeout(r, 60)); if (this.scene) this.scene.show(false); Snd.hush(); const M = { ski: SkiMode, climb: ClimbMode, para: FlyMode }[role];
    const m = this.mode = new M(k); m.reduce = !Save.d.set.shake || matchMedia('(prefers-reduced-motion: reduce)').matches; Day.start(m.root, this.q.get('tod') || Save.d.tod || 'move', role === 'para' ? 1 : -1, k === 'stars' ? 3 : 0); Skit.reset(); SkyAds.start(m.root); await m.build(p => { UI.loading(.05 + p * .85, this.tip(p)); return this.next(); }); FM.adBanner(); await FM.adReady; if (Save.d.coach || this.q.has('ins')) new Coach(m, role, k); UI.setHud(role); if (!this.test) { await Gfx.warm(); } Input.reset(); this.state = 'play'; this.frames = 0; UI.loaded(); Net.enter(); Snd.music(k === 'free' || k === 'jump' ? 'park' : role === 'para' ? 'para' : role);
  },
  leave() { Flat.stop(); Net.exit(); Crew.clear(); this.kind = null; Live.clear(); Live.me.fly = Live.me.god = 0; if (Gfx.camera) Dance.stop(); SkyAds.stop(); Day.stop(); if (this.mode) { if (this.mode.coach) this.mode.coach.dispose(); this.mode.dispose(); this.mode = null; } if (this.ok3) this.calm(); this.ts = 1; if (Snd.paused) Snd.pause(false); Snd.quiet(); },
  calm() { Gfx.fogK = Gfx.fogH = 1; const f = Gfx.fx; f.blur = f.frost = f.flash = 0; f.sat = 1; f.tint.set(1, 1, 1); f.vignette = .34; Gfx.shakeAmt = 0; Gfx.snowfall(0); Gfx.camera.up.set(0, 1, 0); },
  pause() { if (this.state !== 'play') return; this.state = 'pause'; Snd.pause(true); UI.pause(); }, resume() { if (this.state !== 'pause') return; this.state = 'play'; UI.panel.hidden = true; Input.reset(); Snd.pause(false); },
  key(e) { if (e.code === 'Escape' || e.code === 'KeyP') { if (this.state === 'play') this.pause(); else if (this.state === 'flat') Flat.pause(); else if (this.state === 'fpause') Flat.resume(); else if (this.state === 'pause') Admin.open_ ? Admin.close() : this.resume(); else if (this.state === 'brief') this.menu(); } if (e.code === 'KeyM' && this.state !== 'load') { const s = Save.d.set; s.mute = !s.mute; Snd.volumes(); } if (this.mode && this.state === 'play' && this.mode.key) this.mode.key(e); if (Input.touch && this.map(e)) { Input.setTouch(false); if (this.mode) UI.touchEl.hidden = true; } }, map: e => Input.map[e.code],
  blur() { if (this.state === 'play' && !this.test) this.pause(); if (this.state === 'flat' && !this.test) Flat.pause(); }, pointer(t, e) { if (this.state === 'play' && this.mode && this.mode.pointer) this.mode.pointer(t, e); if (t === 'down' && this.state === 'play' && !Dance.on) UI.touchEl.hidden = !Input.touch; },

  loop(t) { requestAnimationFrame(q => this.loop(q)); const real = Math.min(.25, (t - this.last) / 1000); this.last = t; this.adapt(real); this.tick(Math.min(real, .05)); },
  tick(dt, draw = true) {
    const m = this.mode; if ((this.state === 'play' || this.state === 'over') && m) {
      Input.poll(dt); let k = 1; if (m.slowT > 0) { m.slowT -= dt; k = .32; } this.ts = U.damp(this.ts, k, k < 1 ? 30 : 7, dt); const T = dt * this.ts, n = Math.max(1, Math.ceil(T / .0168)); for (let i = 0; i < n; i++) { Live.step(m, T / n); m.step(T / n); if (m.coach) m.coach.step(T / n); if (!i) Dance.step(T); Input.hit.clear(); } Day.step(T); if (this.state === 'play' && !Dance.on) Skit.step(T, m, this.role); m.frame(T); SkyAds.step(T, m); Dance.frame(); Day.frame(T); Input.end();
    } else if (this.state === 'flat' || this.state === 'fover') { Input.poll(dt); const n = Math.ceil(dt / .034); for (let i = 0; i < n; i++) Flat.step(dt / n); if (draw) Flat.draw(); } else if (!this.ok3) { if (draw && this.state !== 'load' && this.state !== 'fpause') Flat.back(dt); } else if ((this.state === 'menu' || this.state === 'brief') && this.scene) this.scene.frame(dt);
    Live.frame(this.state === 'play' || this.state === 'over' ? dt * this.ts : dt); { const p = m && (this.state === 'play' || this.state === 'over' || this.state === 'pause') ? m : null; Crew.frame(dt, p); if (this.state !== 'pause') Net.frame(dt, p); } Admin.frame(); UI.frame(dt); Snd.frame(dt); if (draw && MyFace.live) MyFace.preview(dt); if (!this.ok3) Gfx.time += dt; else if (draw && this.state !== 'load' && !this.state.startsWith('f')) Gfx.render(this.state === 'pause' ? 0 : dt * this.ts); if (m && m.reduce) Gfx.shakeAmt = 0;
  },
  // если кадры не успевают — снижаем разрешение, если с запасом — возвращаем
  adapt(dt) { if (!this.ok3 || this.state !== 'play' && this.state !== 'menu') { this.frames = 0; return; } this.frames = (this.frames || 0) + 1; if (this.frames < 40) { this.sum = 0; this.cnt = 0; return; } this.sum += dt; this.cnt++; if (this.sum > 1.6) { const a = this.sum / this.cnt; this.sum = this.cnt = 0; const s = Gfx.scale; if (a > .0235 && s > .5) Gfx.scale = Math.max(.5, s * (a > .034 ? .76 : .87)); else if (a < .0125 && s < 1) Gfx.scale = Math.min(1, s * 1.1); if (s !== Gfx.scale) { Gfx.resize(); this.frames = 20; } else if (a > .034 && s <= .5 && Gfx.quality > 0 && Save.d.set.q < 0) { Gfx.setQuality(Gfx.quality - 1); Gfx.scale = .8; Gfx.resize(); this.frames = 0; } } },
};
addEventListener('DOMContentLoaded', () => { Game.boot().catch(e => { console.error(e); window.bootFail(e.message); }); });
