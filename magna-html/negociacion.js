'use strict';
// Negociaciones del mercado: chat jugador ↔ DT (fase 3), decisión del jugador (fase 4) y resumen (fase 5).
(function () {
  var root = document.getElementById('ng'); if (!root) return;
  var me = null, ST = null, sel = null, busy = false, last = '', drafts = {};
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function S() { return MAGNA.S; } function by(l, id) { return MAGNA.by(l, id); }
  function toast(t) { var x = document.getElementById('toast'); x.textContent = t; x.className = 'ng-toast on'; setTimeout(function () { x.className = 'ng-toast'; }, 3200); }
  function note(title, text, href, label) { root.innerHTML = ''; var g = h('div', 'ng-note-big'); g.appendChild(h('h1', null, title)); g.appendChild(h('p', null, text)); if (href) { var a = h('a', 'ng-b go', label); a.href = href; g.appendChild(a); } root.appendChild(g); return g; }
  function left(x) { var s = Math.max(0, Math.floor((MAGNA.mTs(x) - Date.now()) / 1000)); return Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min'; }
  function key(r) { return r.player + ':' + r.team; }
  function other(r) { return r.player === ST.pid ? MAGNA.teamName(r.team) : ((by(S().players, r.player) || {}).name || 'Jugador'); }
  function call(fn, args, ok) { if (busy) return; busy = true; return ACCOUNTS.coach(fn, args).then(function () { busy = false; if (ok) ok(); load(true); }, function (e) { busy = false; toast(e.message || 'No se pudo'); }); }
  function load(force) { if (!me) return render(); var k = MAGNA.marketState();
    if (k.phased && k.phase > k.tick) ACCOUNTS.coach('market_tick').then(function (c) { if (c) return ACCOUNTS.pullState(); }).catch(function () {});
    ACCOUNTS.coach('mk_state').then(function (d) { ST = d; var j = JSON.stringify([d, k.phase]); if (force || j !== last) { last = j; render(); } }, function () { if (force) note('No se pudo cargar', 'Revisa tu conexión y recarga la página.'); }); }
  function render() {
    var mk = MAGNA.marketState();
    if (!me) return note('Negociaciones', 'Entra con tu usuario y código para ver tus chats.', 'cuenta.html', 'Entrar');
    if (mk.phase === 5 || !mk.phase) { var g = note(mk.phase === 5 ? 'Mercado finalizado' : 'No hay negociaciones abiertas', mk.summary.length ? 'Así quedaron los traspasos:' : 'Los chats se abren en la fase 3 del mercado de fichajes.'); mk.summary.forEach(function (x) { g.appendChild(h('p', 'ng-sum', x.player + ': ' + (x.from || 'Agente libre') + ' → ' + x.to)); }); return; }
    if (!ST) return note('Cargando…', '');
    if (mk.phase < 3) return note(mk.phase === 1 ? 'Fase 1: registro' : 'Fase 2: ofertas', 'El chat se abre en ' + (mk.phase === 1 ? 'la fase 3' : left(mk.ends)) + '.', ST.tid ? 'mi-equipo.html#mercado' : null, 'Ir a mi panel');
    if (!ST.rooms.length) return note('No tienes chats', ST.tid ? 'Tu equipo no envió tickets a tiempo.' : 'Ningún equipo te envió un ticket en este mercado.');
    var th0 = root.querySelector('.ng-th'), atEnd = !th0 || th0.scrollHeight - th0.scrollTop - th0.clientHeight < 40, focus = document.activeElement && document.activeElement.tagName === 'INPUT';
    var cur = ST.rooms.filter(function (r) { return key(r) === sel; })[0];
    root.innerHTML = '';
    var top = h('div', 'ng-top'); top.appendChild(h('b', null, mk.phase === 3 ? 'Fase 3: negociaciones' : 'Fase 4: decisión')); top.appendChild(h('span', 'ng-clk', 'quedan ' + left(mk.ends))); root.appendChild(top);
    var app = h('div', 'ng-app' + (cur ? ' in' : '')), ls = h('div', 'ng-ls'), its = h('div', 'ng-its');
    ST.rooms.forEach(function (r) { var b = h('button', 'ng-it' + (key(r) === sel ? ' on' : '')), x = h('div', 'ng-itx'), m = r.msgs[r.msgs.length - 1]; b.type = 'button'; x.appendChild(h('b', null, other(r) + (r.chosen ? ' ✓' : ''))); x.appendChild(h('small', null, m ? m.text : 'Sin mensajes todavía')); b.appendChild(x); b.onclick = function () { sel = key(r); render(); }; its.appendChild(b); });
    if (mk.phase === 4 && ST.rooms.some(function (r) { return r.player === ST.pid; })) { var st = h('button', 'ng-b' + (ST.stay ? ' go' : ''), ST.stay ? '✓ Te quedas donde estás' : 'Quedarme donde estoy'); st.type = 'button'; st.onclick = function () { call('player_choose', { p_team: null }, function () { toast('Decisión guardada. Puedes cambiarla mientras dure la fase.'); }); }; its.appendChild(st); }
    ls.appendChild(its); app.appendChild(ls);
    var ch = h('div', 'ng-ch'); app.appendChild(ch); root.appendChild(app);
    if (!cur) { ch.appendChild(h('p', 'ng-cl', 'Elige un chat.')); return; }
    var mine = cur.player === ST.pid ? 'player' : 'team', hd = h('div', 'ng-chh'), bk = h('button', 'ng-bk', '‹'); bk.type = 'button'; bk.onclick = function () { sel = null; render(); }; hd.appendChild(bk);
    var who = h('div', 'ng-who'), pl = by(S().players, cur.player); who.appendChild(h('b', null, other(cur))); who.appendChild(h('small', null, pl && pl.sale ? 'Precio: ' + pl.sale + ' Bucks' : '')); hd.appendChild(who);
    if (mk.phase === 4 && mine === 'player') { var go = h('button', 'ng-b go', cur.chosen ? '✓ Elegido' : 'Elegir'); go.type = 'button'; go.onclick = function () { if (confirm('¿Quieres ir a ' + MAGNA.teamName(cur.team) + '? Puedes cambiar mientras dure la fase.')) call('player_choose', { p_team: cur.team }, function () { toast('Elegiste ' + MAGNA.teamName(cur.team)); }); }; hd.appendChild(go); }
    ch.appendChild(hd);
    if (mine === 'team' && window.FICHA) { var fw = h('div', 'ng-fh'), fb = h('button', 'ng-b', '📋 Ficha del jugador'); fb.type = 'button'; fb.onclick = function () { if (fw.firstChild) { fw.innerHTML = ''; return; } FICHA.load([cur.player]).then(function (d) { fw.innerHTML = ''; fw.appendChild(FICHA.card(d[String(cur.player)])); }); }; ch.appendChild(fb); ch.appendChild(fw); }
    var th = h('div', 'ng-th'); cur.msgs.forEach(function (m) { var w = h('div', 'ng-m ' + (m.from === mine ? 'me' : 'them')), bu = h('div', 'ng-bu'); bu.appendChild(h('span', 'tx', m.text)); bu.appendChild(h('span', 'ng-meta', new Date(m.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }))); w.appendChild(bu); th.appendChild(w); }); if (!cur.msgs.length) th.appendChild(h('div', 'ng-sys', 'Aún no hay mensajes.')); ch.appendChild(th);
    var ft = h('div', 'ng-ft');
    if (mk.phase === 3) { var row = h('form', 'ng-row'), i = h('input'), sn = h('button', 'ng-snd', '➤'); i.maxLength = 300; i.placeholder = 'Escribe un mensaje…'; i.value = drafts[sel] || ''; i.oninput = function () { drafts[sel] = i.value; }; sn.type = 'submit';
      row.onsubmit = function (e) { e.preventDefault(); var k = sel, v = i.value.trim(); if (v) call('mk_send', { p_player: cur.player, p_team: cur.team, p_body: v }, function () { drafts[k] = ''; }); }; row.appendChild(i); row.appendChild(sn); ft.appendChild(row); ch.appendChild(ft); if (focus) i.focus(); }
    else { ft.appendChild(h('p', 'ng-cl', mine === 'player' ? 'El chat se cerró. Elige tu equipo.' : 'El chat se cerró. El jugador está decidiendo.')); ch.appendChild(ft); }
    if (atEnd) th.scrollTop = th.scrollHeight;
  }
  function boot() { if (!window.ACCOUNTS) return setTimeout(boot, 50); ACCOUNTS.me().then(function (a) { me = a; load(true); }, function () { me = null; render(); }); }
  setInterval(function () { if (me && !document.hidden) load(false); }, 5000);
  window.addEventListener('magna:update', function () { if (me) load(true); });
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
})();
