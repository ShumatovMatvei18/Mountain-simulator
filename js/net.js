'use strict';
// Онлайн: серверы, ники, друзья, таблица рекордов. Каждый пишет только своё, за этим следят правила базы
const SERVERS = [{ id: 'alps', n: 'Alps' }, { id: 'ararat', n: 'Ararat' }, { id: 'kailas', n: 'Kailas' }, { id: 'matterhorn', n: 'Matterhorn' }, { id: 'solo', n: _t('Одиночный режим') }];
const NICK = /^[A-Za-zА-Яа-яЁё0-9_]{3,16}$/;
const Net = {
  P: {}, F: {}, out: [], peersL: [], id: null, me: null, edit: false, srv: 'alps', okP: false, tab: 'srv', map: 'ski',
  sname: s => (SERVERS.find(q => q.id === s) || SERVERS[4]).n, get solo() { return this.srv === 'solo'; }, get nick() { return this.P[this.id] && this.P[this.id].n || ''; }, get on() { return !!this.id && this.up; },
  // на одном сервере у всех одинаковая трасса
  seed(L) { const i = SERVERS.findIndex(q => q.id === this.srv); return this.solo ? U.pick(L) : L[i % L.length]; },
  // похожие буквы считаются одинаковыми, чтобы ник нельзя было подделать
  fold: n => [...String(n).toLowerCase()].map(c => ({ 'а': 'a', 'в': 'b', 'е': 'e', 'ё': 'e', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p', 'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', '0': 'o' }[c] || c)).join(''),
  nkey(n) { return 'n' + [...this.fold(n)].map(c => c.codePointAt(0).toString(36)).join('-'); }, pair: (a, b) => (a < b ? a + '~' + b : b + '~' + a),
  taken(by, n) { const f = this.fold(n); for (const k in this.P) if (k !== by && this.fold(this.P[k].n) === f) return true; return false; },

  async init() {
    const s = Save.d; this.srv = SERVERS.some(q => q.id === s.srv) ? s.srv : 'alps'; this.db = FB.init(); if (!this.db) { this.fresh(); return; } this.key = FB.rnd(8);
    FB.ref('.info/connected').on('value', q => { this.up = !!q.val(); if (this.up) { this.ls = ''; this.watch(); this.lobby(); if (this.g) this.g.again(); } this.fresh(); });
    FB.ref('players').limitToLast(5000).on('value', q => { const o = Object.create(null), v = q.val() || {}; for (const k in v) { const x = v[k]; if (x && typeof x.n === 'string' && NICK.test(x.n) && x.k === this.nkey(x.n)) o[k] = { n: x.n, b: this.best(x.b) }; } this.P = o; this.okP = true; this.mine(); this.asks(); this.fresh(); }, () => { });
    FB.A.onAuthStateChanged(u => this.user(u)); this.fresh();
  },
  // вошёл или вышел: подписки только на своё
  async user(u) {
    const id = u ? u.uid : null; if (id === this.id) return; for (const f of this.offs || []) f(); this.offs = []; if (this.peerRef) { this.peerRef.onDisconnect().cancel().catch(() => { }); this.peerRef.remove().catch(() => { }); this.peerRef = null; } const back = this.want; this.exit(); this.want = back; this.id = id; this.F = {}; this.Fa = {}; this.Fb = {}; this.askS = {}; this.askN = 0; this.ls = ''; this.power(false);
    if (!id) { this.fresh(); this.draw(); return; } const s = Save.d; if (s.uid && s.uid !== id) { for (const k in s.best) delete s.best[k]; if (Game.state === 'menu' && UI.panel.hidden) UI.menu(); } s.uid = id; Save.put(1); this.peer = id + '_' + this.key;
    const on = (r, ev, f) => { const no = () => { }; r.on(ev, f, no); this.offs.push(() => r.off(ev, f)); }; for (const k of ['a', 'b']) on(FB.ref('friends').orderByChild(k).equalTo(id), 'value', q => { this['F' + k] = q.val() || {}; this.F = { ...this.Fa, ...this.Fb }; this.asks(); this.fresh(); });
    this.watch();
    let first = true; on(FB.ref('adm'), 'value', q => { const b = q.val(); if (!first && b) this.adm(b); first = false; }); this.mine(); this.lobby(); FB.check().then(ok => { if (this.id === id) this.power(ok); }); if (back && Game.kind) this.enter(); this.fresh(); this.draw();
  },
  // права админа
  power(ok) { this.edit = !!ok; if (ok) Admin.key = 1; else { if (Admin.key) Object.assign(Live.me, { fly: 0, god: 0, c: '', v: 0 }); Admin.key = null; } this.fresh(); },
  // достоверные рекорды: только известные карты и разумные числа
  best(b) { const o = {}; if (b && typeof b === 'object') for (const k in MAPS) { const v = b[k]; if (Array.isArray(v) && Number.isFinite(v[0]) && v[0] > 0 && v[0] < 1e6) o[k] = [Math.round(v[0]), ['gold', 'silver', 'bronze'].includes(v[1]) ? v[1] : '']; } return o; },
  own() { const o = {}; for (const k in MAPS) { const v = Save.d.best[k]; if (v) o[k] = [v.score, v.medal || '']; } return this.best(o); },
  // мои данные с сервера: лучший рекорд побеждает
  mine() { const p = this.P[this.id]; if (!p) return; let ch = false; for (const k in p.b) { const v = Save.d.best[k]; if (!v || v.score < p.b[k][0]) { Save.d.best[k] = { score: p.b[k][0], medal: p.b[k][1] }; ch = true; } } if (ch) Save.put(1); this.sync(); this.lobby(); },
  sync() { const p = this.P[this.id]; if (!p || !this.okP) return; const b = this.own(), d = {}; let n = 0; for (const k in b) if (!p.b[k] || p.b[k][0] < b[k][0]) { d[k] = b[k]; n++; } if (n) FB.ref(`players/${this.id}/b`).update(d).catch(() => { }); },
  // друзья: позвать, одобрить, убрать
  ask(o) { const a = this.id, b = o.to, r = FB.ref('friends/' + this.pair(a, b)), f = this.F[this.pair(a, b)]; const q = o.k === 'no' ? r.remove() : f && !f.ok && f.f === b ? r.child('ok').set(1) : r.set({ a: a < b ? a : b, b: a < b ? b : a, f: a, ok: 0 }); return q.catch(e => { this.err = FB.why(e); this.fresh(); }); },

  // ── Комната: кто где ──
  lobby() { if (!this.on || !this.P[this.id]) return; const v = { s: this.srv, m: Game.kind || null }, g = JSON.stringify(v); if (g === this.ls) return; this.ls = g; const r = this.peerRef = FB.ref('lobby/' + this.peer); r.onDisconnect().remove().catch(() => { }); r.set(v).catch(() => { this.ls = ''; }); },
  // кто сейчас в игре: считают все, даже без регистрации, если правила базы это разрешают
  watch() { if (this.wl) return; this.wl = 1; FB.ref('lobby').on('value', q => { const v = q.val() || {}, A = new Set(), S = {}; this.peersL = []; for (const p in v) { const by = p.split('_')[0], s = v[p] && v[p].s; if (!s) continue; A.add(by); (S[s] ||= new Set()).add(by); if (this.peersL.length < 200) this.peersL.push({ peer: p, by, get sameTab() { return p === Net.peer; }, kind: 'viewer', presence: v[p] }); } this.cnt = { all: A.size, s: S }; this.fresh(); }, () => { this.wl = 0; this.cnt = null; this.peersL = []; this.fresh(); }); },
  inn(s) { const c = this.cnt && this.cnt.s[s]; return c ? c.size : 0; },
  name(p) { const r = this.P[p.by]; return r ? r.n : _t('Гость'); },
  people() { return this.peersL.filter(p => p.kind === 'viewer' && !p.sameTab && p.presence.s).map(p => ({ peer: p.peer, by: p.by, n: this.name(p), s: SERVERS.some(q => q.id === p.presence.s) ? p.presence.s : 'solo', m: MAPS[p.presence.m] ? p.presence.m : null })); },
  where: q => (q.s === 'solo' ? _t('Одиночный режим') : Net.sname(q.s) + ', ' + (q.m ? MAPS[q.m].name : _t('в меню'))),
  // комната карты: позы игроков, которые сейчас на ней
  enter() {
    const k = Game.kind; this.want = k; this.lobby(); if (!this.id || !this.P[this.id] || this.solo || !k) return; if (this.g) this.leave(); const nm = this.srv + '-' + k, R = FB.ref('rooms/' + nm), my = R.child(this.peer), M = new Map(), t0 = Date.now(); let L = [], ready = false;
    const put = q => { const v = q.val(); if (!v || typeof v.p !== 'string') return; const o = M.get(q.key), n = !o; let p; try { p = this.unzip(v.p); } catch (_) { return; } M.set(q.key, { peer: q.key, by: q.key.split('_')[0], sameTab: q.key === this.peer, kind: 'viewer', at: performance.now(), presence: { p, c: v.c } }); L = [...M.values()]; if (n && ready && q.key !== this.peer) this.toast(_t('{0}: я тоже тут!', this.name(M.get(q.key)))); }, del = q => { M.delete(q.key); L = [...M.values()]; }, no = () => { };
    R.on('child_added', put, no); R.on('child_changed', put, no); R.on('child_removed', del, no); R.once('value', () => { ready = true; }, no); my.onDisconnect().remove().catch(no);
    this.g = { name: nm, peers: () => L.filter(q => performance.now() - q.at < 40000), send: v => my.set(v).catch(no), again: () => { my.onDisconnect().remove().catch(no); this.last = ''; }, off: () => { R.off('child_added', put); R.off('child_changed', put); R.off('child_removed', del); my.onDisconnect().cancel().catch(no); my.remove().catch(no); } };
  },
  leave() { if (this.g) { this.g.off(); this.g = null; this.last = ''; } },
  exit() { this.want = null; this.leave(); },
  // кадр позы: время, флаги и место — четыре больших числа, остальное короткие
  zip(a) { const b = new DataView(new ArrayBuffer(20 + (Crew.N - 5) * 2)); for (let i = 0; i < 5; i++) b.setInt32(i * 4, a[i]); for (let i = 5; i < Crew.N; i++) b.setInt16(20 + (i - 5) * 2, U.clamp(Math.round(a[i]), -32767, 32767)); return btoa(String.fromCharCode(...new Uint8Array(b.buffer))); },
  unzip(s) { const u = Uint8Array.from(atob(s), c => c.charCodeAt(0)); if (u.length !== 20 + (Crew.N - 5) * 2) throw 0; const b = new DataView(u.buffer), a = []; for (let i = 0; i < 5; i++) a.push(b.getInt32(i * 4)); for (let i = 5; i < Crew.N; i++) a.push(b.getInt16(20 + (i - 5) * 2)); return a; },
  // десять кадров в секунду, когда рядом кто-то есть, и один в пять секунд, когда никого: так меньше трафика
  frame(dt, m) { if (this.want && !this.g && this.on && this.P[this.id] && !this.solo) this.enter(); if (!this.g || !m || !this.on) return; this.st = (this.st || 0) - dt; if (this.st > 0) return; const al = this.g.peers().some(q => !q.sameTab); this.st = al ? .1 : 1; const p = Crew.pack(m); if (!p) return; const c = Live.me.c || Live.ord.c || null, n = performance.now(), sg = p.slice(1).join() + c; if (n - (this.lt || 0) < (al && sg !== this.last ? 0 : 5000) && this.last) return; this.last = sg; this.lt = n; this.g.send({ p: this.zip(p), c }); },
  go(s) { this.srv = s; Save.d.srv = s; Save.put(1); this.lobby(); },

  // ── Приказ админа: перенести игрока. Записать его правила дают только админу ──
  adm(b) { let o; try { o = JSON.parse(b); } catch (_) { return; } if (!o || o.by === this.peer || !(Math.abs(Date.now() - o.t) < 6e5) || this.solo || !(o.to === '*' || Array.isArray(o.to) && o.to.includes(this.peer))) return; if (!MAPS[o.m] || !SERVERS.some(q => q.id === o.s) || o.s === 'solo' || !['q', 'x', 'z'].every(k => Number.isFinite(o[k]))) return; this.pull(o); },
  order(o) { return FB.ref('adm').set(JSON.stringify({ ...o, by: this.peer })); },
  async pull(o) {
    const tk = this.pt = (this.pt || 0) + 1, w = t => new Promise(r => setTimeout(r, t)), T = Date.now() + 90000, busy = () => Game.state === 'load' || document.querySelector('#f-s, #f-pv, #a-root'); while (busy() && Date.now() < T) { await w(300); if (tk !== this.pt) return; } if (busy()) return;
    if (this.srv !== o.s || Game.kind !== o.m || !Game.mode || Game.state === 'over' || Dance.on) { if (this.srv !== o.s) { this.srv = o.s; } await Game.play(o.m); } else if (Game.state === 'pause') Game.resume();
    for (let e = 1; e && Date.now() < T && tk === this.pt && Game.kind === o.m;) { if (Game.state === 'play') { e = Live.tp(o.q, o.x + U.rand(-2.2, 2.2), o.z + U.rand(-2.2, 2.2), 1); if (!e) { UI.banner(_t('Тебя перенёс админ'), _t('Рекорд в этот раз не засчитается')); return; } } await w(350); }
  },

  // ── Друзья ──
  friends() { const L = []; for (const k in this.F) { const f = this.F[k], o = f.a === this.id ? f.b : f.b === this.id ? f.a : null; if (o && this.P[o]) L.push({ id: o, n: this.P[o].n, ok: f.ok, me: f.f === this.id }); } return L.sort((a, b) => a.n.localeCompare(b.n)); },
  asks() { const L = this.friends().filter(q => !q.ok && !q.me); this.askN = L.length; const s = this.askS ||= {}; for (const q of L) if (!s[q.id]) { s[q.id] = 1; this.toast(_t('{0} хочет дружить. Ответить можно в меню «Онлайн»', q.n)); } },
  toast(t) { const e = UI.$('net-msg'); if (!e) return; e.firstChild.textContent = t; e.hidden = false; clearTimeout(this.toT); this.toT = setTimeout(() => { e.hidden = true; }, 4200); },

  // ── Панель «Онлайн» ──
  open(tab, back) {
    this.back = back || this.back; this.tab = tab || (this.askN ? 'fr' : this.tab); UI.menuEl.hidden = true; const T = [['srv', _t('Серверы')], ['top', _t('Рекорды')], ['fr', _t('Друзья')], ['me', _t('Профиль')]]; UI.open(`<div id="n-root"><h2>${_t('Онлайн')}</h2><div class="seg n-t" role="group" aria-label="${_t('Раздел')}">${T.map(([k, n]) => `<button data-n="${k}">${n}</button>`).join('')}</div><div id="n-b"></div><p class="a-m" id="n-m" role="status"></p><div class="row"><button class="btn go" id="n-ok">${_t('Готово')}</button></div></div>`, () => this.close()); UI.$('n-ok').onclick = () => this.close(); UI.panel.querySelectorAll('[data-n]').forEach(e => { e.onclick = () => { this.tab = e.dataset.n; this.err = ''; this.draw(); }; }); this.draw();
  },
  close() { this.err = ''; const b = this.back; this.back = null; b ? b() : UI.menuPanelOff(); }, openBad() { return !this.db ? _t('Онлайн пока не подключён.') : !this.up && !this.okP ? _t('Нет связи с сервером. Проверь интернет.') : ''; },
  el(t, c, x) { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, btn(x, f, c = '') { const b = this.el('button', 'btn ' + c, x); b.type = 'button'; b.onclick = f; return b; },
  draw() {
    const B = UI.$('n-b'); if (!B) return; UI.panel.querySelectorAll('[data-n]').forEach(e => e.setAttribute('aria-pressed', String(e.dataset.n === this.tab))); B.textContent = ''; this.sg = null; const L = this.el('ul', 'n-l'); L.id = 'n-l';
    if (this.tab === 'top') { const s = this.el('select', 'a-i'); s.id = 'n-map'; s.setAttribute('aria-label', _t('Карта')); for (const k in MAPS) { const o = this.el('option', '', `${ROLES[MAPS[k].role].name}: ${MAPS[k].name}`); o.value = k; o.selected = k === this.map; s.append(o); } s.onchange = () => { this.map = s.value; this.fresh(); }; B.append(s); }
    if (this.tab === 'me') this.prof(B); if (this.tab === 'fr') { const fr = true, f = this.el('form', 'a-t'), i = this.el('input', 'a-i'), l = this.el('label', 'a-l', fr ? _t('Добавить друга по нику') : _t('Твой ник')); l.htmlFor = i.id = 'n-i'; i.maxLength = 16; i.autocomplete = 'off'; i.spellcheck = false; i.placeholder = fr ? _t('Ник друга') : _t('От 3 до 16 букв и цифр'); if (!fr) i.value = this.nick; f.append(i, this.el('button', 'btn', fr ? _t('Позвать') : this.nick ? _t('Сменить') : _t('Занять ник'))); f.onsubmit = e => { e.preventDefault(); this.err = fr ? this.add(i.value.trim()) : this.reg(i.value.trim()); if (fr && !this.err) i.value = ''; this.fresh(); }; B.append(l, f); }
    B.append(L); this.fresh();
  },
  
  // регистрация, вход и смена ника с паролем
  prof(B) {
    const p = this.P[this.id], inn = !p && this.lg, f = this.el('form', 'n-f'), fld = (id, t, ty, ph) => { const l = this.el('label', 'a-l', t), i = this.el('input', 'a-i'); l.htmlFor = i.id = id; i.type = ty; i.placeholder = ph; f.append(l, i); return i; };
    if (!p) { const g = this.el('div', 'seg'); for (const [v, t] of [[false, _t('Регистрация')], [true, _t('Вход')]]) { const b = this.el('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', String(!!inn === v)); b.onclick = () => { this.lg = v; this.err = ''; this.draw(); }; g.append(b); } B.append(g); }
    const n = fld('n-i', _t('Ник'), 'text', _t('От 3 до 16 букв и цифр')); n.maxLength = 16; n.spellcheck = false; n.autocomplete = 'username'; n.value = this.nick; const w = fld('n-p', p ? _t('Новый пароль') : _t('Пароль'), 'password', p ? _t('Пусто — оставить прежний') : inn ? '' : _t('Не меньше 6 знаков')); w.maxLength = 100; w.autocomplete = inn ? 'current-password' : 'new-password'; this.sl0 = p ? p.n : null;
    const b = this.el('button', 'btn yel', p ? _t('Сохранить') : inn ? _t('Войти') : _t('Зарегистрироваться')); f.append(b); f.onsubmit = async e => { e.preventDefault(); if (this.rb) return; this.rb = 1; b.disabled = true; this.err = _t('Секунду…'); this.fresh(); let ok = 0; try { this.err = await this.reg(n.value.trim(), w.value, inn); ok = !this.err; } catch (q) { console.warn(q); this.err = FB.why(q); } this.rb = 0; b.disabled = false; if (ok) w.value = ''; this.fresh(); if (ok && !p) this.draw(); }; if (p) { const o = this.btn(_t('Выйти'), () => { this.err = ''; Save.d.uid = this.id; FB.A.signOut(); }); f.append(o); } B.append(f);
  },
  async reg(n, w, inn) {
    if (!NICK.test(n)) return _t('Ник: от 3 до 16 букв, цифр или знаков _. Без пробелов.'); if (this.openBad()) return this.openBad(); const k = this.nkey(n), h = await FB.get('nicks/' + k), p = this.P[this.id];
    if (inn) { if (!w) return _t('Введи пароль.'); if (!h) return _t('Такого ника нет. Проверь по буквам или зарегистрируйся.'); await FB.A.signInWithEmailAndPassword(h.e, w); await this.grant(w); return ''; }
    if (h && h.u !== this.id) return _t('Ник «{0}» уже занят. Придумай другой.', n); if (w && w.length < 6 || !w && !p) return _t('Пароль короткий. Нужно не меньше 6 знаков.'); const u0 = FB.A.currentUser;
    if (!p) { // новый игрок. Почта выдуманная, она нужна Firebase и никому не показывается
      const c = u0 || (await FB.A.createUserWithEmailAndPassword(FB.rnd(20) + '@example.com', w)).user; try { await this.claim(c, n, k); } catch (e) { if (!u0) await c.delete().catch(() => { }); if (await FB.get('nicks/' + k)) return _t('Ник «{0}» уже занят. Придумай другой.', n); throw e; } await this.grant(w); return ''; }
    if (n !== p.n) await this.claim(u0, n, k, this.nkey(p.n)); if (w) { try { await u0.updatePassword(w); } catch (e) { if (/recent-login/.test(e.code)) return _t('Чтобы сменить пароль, выйди и войди снова со старым.'); throw e; } await this.grant(w); } return '';
  },
  claim(u, n, k, old) { const v = { [`nicks/${k}`]: { u: u.uid, n, e: u.email }, [`players/${u.uid}/n`]: n, [`players/${u.uid}/k`]: k }; if (old && old !== k) v['nicks/' + old] = null; return FB.D.ref().update(v); },
  // пароль совпал с админским — аккаунт админский
  async grant(w) { if (await FB.claim(w)) { this.power(true); this.toast(_t('Это аккаунт админа. Кнопка «Админ» — в меню и в игре')); } },
  add(n) { if (!n) return _t('Напиши ник друга.'); if (this.openBad()) return this.openBad(); if (!this.P[this.id]) return _t('Сначала зарегистрируйся во вкладке «Профиль».'); const f = this.fold(n), id = Object.keys(this.P).find(k => this.fold(this.P[k].n) === f); if (!id) return _t('Игрока «{0}» нет. Проверь ник по буквам.', n); if (id === this.id) return _t('Это ты. С собой ты уже дружишь.'); const q = this.F[this.pair(id, this.id)]; if (q && q.ok) return _t('Вы уже друзья.'); this.ask({ k: 'fr', to: id }); return ''; },
  // перерисовать список, только если он изменился
  fresh() {
    const b = UI.$('m-net'); if (b) { const t = this.nick ? _t('Онлайн') : _t('Вход и регистрация'), s = b.querySelector('span'), n = b.querySelector('b'); if (s.textContent !== t) s.textContent = t; n.hidden = !this.askN; n.textContent = this.askN || ''; } const sv = UI.$('m-srv'); if (sv) { const c = this.up && this.cnt, t = this.solo ? c ? _t('Одиночный режим · Всего онлайн: {0}', c.all) : _t('Одиночный режим') : c ? _t('Сервер {0}: {1} · Всего онлайн: {2}', this.sname(this.srv), this.inn(this.srv), c.all) : _t('Сервер {0}', this.sname(this.srv)); if (sv.textContent !== t) sv.textContent = t; }
    const L = UI.$('n-l'); if (!L) return; if (this.tab === 'me' && !this.rb && this.sl0 !== (this.P[this.id] ? this.P[this.id].n : null)) return this.draw(); const M = UI.$('n-m'); const mt = this.err || ''; if (M.textContent !== mt) M.textContent = mt; const R = this['l_' + this.tab](), sg = JSON.stringify(R.map(q => q.s)); if (sg === this.sg) return; this.sg = sg; L.textContent = ''; for (const q of R) L.append(q.e());
  },
  row(s, c, a, b, ...bt) { return { s: [c, a, b, bt.map(q => q[0])], e: () => { const li = this.el('li', c), d = this.el('div'); d.append(this.el('b', '', a), this.el('i', '', b)); li.append(d); for (const q of bt) li.append(this.btn(q[0], q[1], q[2])); return li; } }; },
  l_srv() { const P = this.people(), C = this.up && this.cnt; return (C ? [this.row(0, 'sum', _t('Всего онлайн: {0}', C.all), _t('Считаются игроки, которые вошли в свой профиль'))] : []).concat(SERVERS.map(s => { const L = P.filter(q => q.s === s.id), me = this.srv === s.id, so = s.id === 'solo'; return this.row(0, me ? 'me' : '', C ? _t('{0} · онлайн: {1}', s.n, this.inn(s.id)) : s.n, so ? _t('Играешь без других. Рекорды сохраняются') : L.length ? L.slice(0, 6).map(q => q.n).join(', ') + (L.length > 6 ? ` ${_t('и ещё {0}', L.length - 6)}` : '') : me ? _t('Пока только ты') : _t('Сейчас пусто'), me ? [_t('Ты здесь'), () => { }, 'on'] : [_t('Выбрать'), () => { this.go(s.id); if (Game.mode) return Game.play(Game.kind); this.fresh(); }]); })).concat(this.on ? [] : [this.row(0, 'no', '', this.openBad() || (this.id ? _t('Подключаюсь к серверам…') : _t('Чтобы видеть других игроков, зарегистрируйся во вкладке «Профиль». Одному можно играть и так.')))]); },
  l_top() { const k = this.map, L = Object.keys(this.P).filter(i => this.P[i].b[k]).map(i => [i, this.P[i].n, ...this.P[i].b[k]]).sort((a, b) => b[2] - a[2] || a[1].localeCompare(b[1])), W = this.openBad(); const R = L.map((q, i) => ({ s: [...q, i], e: () => { const li = this.el('li', 'tp' + (q[0] === this.id ? ' me' : '')); li.append(this.el('em', '', i + 1), this.el('u', 'medal ' + (q[3] || 'no')), this.el('b', '', q[1]), this.el('span', '', q[2])); return li; } })), mi = L.findIndex(q => q[0] === this.id), O = R.slice(0, 50); if (mi >= 50) O.push(R[mi]); return O.length ? O : [this.row(0, 'no', '', W || (this.okP ? _t('Тут ещё никто не ставил рекорд. Место свободно.') : _t('Загружаю таблицу…')))]; },
  l_fr() {
    const P = this.people(), L = this.friends(), R = []; for (const q of L.filter(q => !q.ok && !q.me)) R.push(this.row(0, 'ask', q.n, _t('Хочет дружить'), [_t('Одобрить'), () => this.ask({ k: 'ok', to: q.id }), 'yel'], [_t('Отклонить'), () => this.ask({ k: 'no', to: q.id })])); for (const q of L.filter(q => q.ok)) { const w = P.find(p => p.by === q.id); R.push(this.row(0, w ? 'up' : '', q.n, w ? this.where(w) : _t('Не в игре'), ...(w && w.s !== 'solo' && w.m ? [[_t('К другу'), () => { this.go(w.s); Game.play(w.m); }, 'yel']] : []), [_t('Убрать'), () => this.ask({ k: 'no', to: q.id })])); }
    for (const q of L.filter(q => !q.ok && q.me)) R.push(this.row(0, '', q.n, _t('Ждём, пока одобрит'), [_t('Отменить'), () => this.ask({ k: 'no', to: q.id })])); return R.length ? R : [this.row(0, 'no', '', _t('Друзей пока нет. Узнай ник и позови.'))];
  },
  l_me() { const p = this.P[this.id], c = Object.keys(this.own()).length; return [...(Admin.key ? [this.row(0, 'me', _t('Аккаунт админа'), _t('Админская открывается кнопкой «Админ»'))] : []), this.row(0, 'no', '', p ? _t('Рекорды и друзья сохраняются. На другом устройстве войди по нику и паролю. Пройдено карт: {0} из {1}.', c, Object.keys(MAPS).length) : this.openBad() || (this.lg ? _t('Рекорды и друзья загрузятся с сервера.') : _t('Рекорды попадут в таблицу, друзья смогут тебя найти, а на сервере ты увидишь других игроков. Пароль запиши: восстановить его нельзя.')))]; },
};
{ const p = Save.put; let t = 0; Save.put = function (q) { p.call(this); if (!q) { clearTimeout(t); t = setTimeout(() => Net.sync(), 800); } }; }
