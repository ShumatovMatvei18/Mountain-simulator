'use strict';
// Язык игры. Русский текст в коде служит ключом, переводы лежат в text-*.json.js, реплики в lines-*.js, голоса в voice/<язык>
const Lang = {
  list: { en: 'English', es: 'Español', ru: 'Русский' }, cur: 'en', T: {},
  init() {
    let c = new URLSearchParams(location.search).get('lang'); try { const s = JSON.parse(localStorage.getItem('mountain-simulator') || '{}'); if (this.has(c)) { (s.set ||= {}).lang = c; localStorage.setItem('mountain-simulator', JSON.stringify(s)); } else c = s.set && s.set.lang; } catch (_) { }
    this.cur = this.has(c) ? c : 'en'; document.documentElement.lang = this.cur; const l = this.cur, v = (document.currentScript && document.currentScript.src.split('?')[1]) || ''; for (const f of [l === 'ru' ? '' : 'text-' + l, l === 'ru' ? 'lines' : 'lines-' + l, 'sounds-' + l]) if (f) document.write(`<script src="js/${f}.js?${v}"><\/script>`);
  },
  has(l) { return typeof l === 'string' && Object.hasOwn(this.list, l); },
  // подписи, которые уже есть в index.html
  page() { for (const e of document.querySelectorAll('[data-t]')) e.textContent = _t(e.dataset.t); for (const e of document.querySelectorAll('[data-ta]')) e.setAttribute('aria-label', _t(e.dataset.ta)); },
  // тексты и голоса грузятся при запуске, поэтому страница открывается заново
  set(l) { if (!this.has(l) || l === this.cur) return; Save.d.set.lang = l; Save.put(); try { sessionStorage.setItem('ms-lang', '1'); } catch (_) { } const u = new URL(location.href); u.searchParams.delete('lang'); if (u.href === location.href) location.reload(); else location.replace(u.href); },
};
function _t(k, ...a) { const s = Lang.T[k] ?? k; return a.length ? s.replace(/\{(\d)\}/g, (m, i) => a[i] ?? '') : s; }
Lang.init();
