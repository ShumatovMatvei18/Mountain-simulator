'use strict';
// Плакат за самолётом: админ вешает своё фото, видят все. Картинка сжимается на его устройстве, заодно из неё пропадают место и дата съёмки
const Ad = {
  W: 1024, H: 360, src: null, img: null, pick: null, fill: 1,
  init() { if (Net.db) FB.ref('live/banner').on('value', q => { const v = q.val(); this.set(typeof v === 'string' && v.startsWith('data:image/jpeg;base64,') ? v : null); }, () => { }); },
  set(v) { if (v === this.src) return; this.src = v; if (!v) { this.img = null; this.apply(); this.draw(); return; } const i = new Image(); i.onload = () => { if (this.src === v) { this.img = i; this.apply(); this.draw(); } }; i.src = v; },
  // текстура у всех самолётов общая: достаточно сменить в ней картинку
  apply() { const t = FM.adTex; if (!t || !FM.adReady) return; FM.adReady.then(() => { this.base ||= t.image; const n = this.img || this.base; if (n && t.image !== n) { t.dispose(); t.image = n; t.needsUpdate = true; } }); },
  html: () => `<section><h3>${_t('Плакат на самолёте')}</h3><canvas id="a-ad" width="1024" height="360" role="img" aria-label="${_t('Как выглядит плакат')}"></canvas><div class="a-g d" id="a-adf" hidden><button type="button" data-f="1">${_t('Заполнить')}</button><button type="button" data-f="0">${_t('Целиком')}</button></div><div class="row"><button class="btn" type="button" id="a-adp">${_t('Выбрать фото')}</button><button class="btn yel" type="button" id="a-ads" hidden>${_t('Повесить')}</button><button class="btn" type="button" id="a-adx">${_t('Вернуть обычный')}</button></div><p class="a-n" id="a-adm" role="status">${_t('Лучше всего подходит широкая картинка. Плакат увидят все игроки.')}</p></section>`,
  bind() {
    const c = UI.$('a-ad'); if (!c) return; this.pick = null; UI.$('a-adp').onclick = () => this.choose(); UI.$('a-ads').onclick = () => this.save(); UI.$('a-adx').onclick = () => this.reset(); UI.$('a-adf').querySelectorAll('button').forEach(b => { b.onclick = () => { this.fill = +b.dataset.f; this.draw(); }; }); this.draw();
  },
  say(t) { const e = UI.$('a-adm'); if (e) e.textContent = t; },
  choose() { document.querySelectorAll('#ad-in').forEach(e => e.remove()); const i = document.createElement('input'); i.type = 'file'; i.id = 'ad-in'; i.accept = 'image/*'; i.style.display = 'none'; i.onchange = () => { const f = i.files[0]; i.remove(); if (f) this.read(f); }; document.body.append(i); i.click(); },
  read(f) { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); this.pick = i; this.draw(); this.say(_t('Так будет выглядеть плакат. Если нравится, нажми «Повесить».')); }; i.onerror = () => { URL.revokeObjectURL(u); this.say(_t('Этот файл не открылся. Выбери фото JPG или PNG.')); }; i.src = u; },
  paint(c) { // выбранное фото на плакат: обрезать по краям или показать целиком на размытом фоне
    const x = c.getContext('2d'), i = this.pick, W = this.W, H = this.H, w = i.naturalWidth, h = i.naturalHeight, put = (s, g) => g.drawImage(i, (W - w * s) / 2, (H - h * s) / 2, w * s, h * s), big = Math.max(W / w, H / h); x.fillStyle = '#fdf6e6'; x.fillRect(0, 0, W, H); if (this.fill) return put(big, x); const t = document.createElement('canvas'); t.width = 32; t.height = 11; t.getContext('2d').drawImage(i, (32 - w * big / 32) / 2, (11 - h * big / 32) / 2, w * big / 32, h * big / 32); x.imageSmoothingQuality = 'high'; x.globalAlpha = .55; x.drawImage(t, 0, 0, W, H); x.globalAlpha = 1; put(Math.min(W / w, H / h), x);
  },
  draw() {
    const c = UI.$('a-ad'); if (!c) return; UI.$('a-ads').hidden = UI.$('a-adf').hidden = !this.pick; UI.$('a-adx').hidden = !!this.pick || !this.src; UI.$('a-adp').textContent = this.pick ? _t('Другое фото') : _t('Выбрать фото'); UI.$('a-adf').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.f === this.fill))); if (this.pick) return this.paint(c);
    const g = i => { const q = UI.$('a-ad'); if (q && !this.pick) q.getContext('2d').drawImage(i, 0, 0, this.W, this.H); }; if (this.img) return g(this.img); const i = new Image(); i.onload = () => { if (!this.img) g(i); }; i.src = 'img/banner.jpg';
  },
  async save() {
    if (!this.pick || this.busy) return; this.busy = 1; this.say(_t('Вешаю…')); try { const c = document.createElement('canvas'); c.width = this.W; c.height = this.H; this.paint(c); let d = ''; for (const q of [.86, .76, .64, .5, .35, .2]) { d = c.toDataURL('image/jpeg', q); if (d.length < 145000) break; } await Live.store('banner', d); this.pick = null; this.draw(); this.say(_t('Готово! Плакат уже висит у всех.')); } catch (e) { this.say(this.why(e)); } this.busy = 0;
  },
  async reset() { if (this.busy) return; this.busy = 1; try { await Live.store('banner', null); this.say(_t('Вернул обычный плакат.')); } catch (e) { this.say(this.why(e)); } this.busy = 0; },
  why: e => (/PERMISSION|denied/i.test(String(e && (e.code + e.message))) ? _t('База не пустила. В Firebase нужно вставить новые правила, или у аккаунта больше нет прав админа.') : _t('Не получилось. Проверь интернет и попробуй ещё раз.')),
};
