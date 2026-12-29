'use strict';
// Связь с Firebase: вход по нику и паролю, база и список тех, кто сейчас в игре. Кому что можно писать, решают правила базы
const FB = {
  up: false, admin: false,
  init() {
    const c = window.FIREBASE; if (!c || !window.firebase) return false;
    try { firebase.initializeApp(c); this.A = firebase.auth(); this.D = firebase.database(); if (c.emu) { this.A.useEmulator('http://127.0.0.1:' + c.emu[0], { disableWarnings: true }); this.D.useEmulator('127.0.0.1', c.emu[1]); } } catch (e) { console.warn('Firebase', e); return false; } return true;
  },
  ref(p) { return this.D.ref(p); }, async get(p) { return (await this.D.ref(p).get()).val(); }, T: () => firebase.database.ServerValue.TIMESTAMP,
  rnd: n => [...crypto.getRandomValues(new Uint8Array(n))].map(v => (v % 36).toString(36)).join(''),
  // отпечаток пароля для замка админа: 600 тысяч кругов, чтобы подбирать было долго
  async mark(p) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(p.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('mountain-simulator-admin'), iterations: 600000 }, k, 256); return [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''); },
  // подошёл пароль — правила базы дадут записать отпечаток, и аккаунт станет админским
  async claim(p) { const u = this.A.currentUser; if (!u || p.length < 10) return false; try { await this.ref('admins/' + u.uid).set(await this.mark(p)); return await this.check(); } catch (_) { return false; } },
  async check() { let ok = false; try { await this.ref('adminok').get(); ok = !!this.A.currentUser; } catch (_) { } this.admin = ok; return ok; },
  async create(p) { const u = this.A.currentUser, h = await this.mark(p); await this.D.ref().update({ secret: h, ['admins/' + u.uid]: h }); return this.check(); },
  async free() { try { await this.ref('nosecret').get(); return true; } catch (_) { return false; } },
  why(e) { const c = String(e && e.code || ''); return /wrong-password|invalid-credential|invalid-login/.test(c) ? _t('Пароль не подошёл.') : /too-many/.test(c) ? _t('Слишком много попыток. Подожди несколько минут.') : /network/.test(c) ? _t('Нет связи. Проверь интернет и попробуй ещё раз.') : /weak-password/.test(c) ? _t('Пароль слишком простой. Придумай другой.') : /operation-not-allowed|configuration-not-found/.test(c) ? _t('В Firebase не включён вход Email/Password.') : /PERMISSION|denied/i.test(c + (e && e.message)) ? _t('База не пустила. Проверь правила в Firebase.') : _t('Не получилось. Попробуй ещё раз.'); },
};
