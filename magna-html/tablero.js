'use strict';
// Tablero del mercado (fases 2 a 4): solo los jugadores inscritos, con filtros en vivo y tickets para el coach.
window.TABLERO = (function () {
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function fmt(n) { return String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function media(p) { if (p.media != null) return p.media; var x = MAGNA.playerStats()[p.id]; return x && x.media != null ? x.media : 10; }
  function left(x) { var s = Math.max(0, Math.floor((MAGNA.mTs(x) - Date.now()) / 1000)), d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60); return (d ? d + ' d ' : '') + hh + ' h ' + mm + ' min'; }
  function mount(box, opt) { opt = opt || {};
    var me = null, MS = null, FH = {}, open = {}, st = { q: '', f: 'all', sort: 'media' }, busy = false, root = h('section', 'tbl'); box.innerHTML = ''; box.appendChild(root);
    function team() { return me && me.player_id ? MAGNA.S.teams.filter(function (t) { return t.coach === me.player_id; })[0] : null; }
    function parts() { var fr = (MAGNA.S.mrules || {}).freeIn || []; return MAGNA.S.players.filter(function (p) { return p.sale && (p.teamId || fr.indexOf(p.id) >= 0); }); }
    // jugadores con chat: los del coach (tickets enviados) y, si el usuario es jugador, él mismo
    function sentSet() { var s = {}; if (MS && MS.rooms) MS.rooms.forEach(function (r) { if ((MS.tid && r.team === MS.tid) || (MS.pid && r.player === MS.pid)) s[r.player] = 1; }); return s; }
    function toast(t) { var x = h('div', 'tb-toast', t); document.body.appendChild(x); setTimeout(function () { x.remove(); }, 3200); }
    function ask(title, text, label, cb) { var ov = h('div', 'tb-ov'), d = h('div', 'tb-dlg'); d.appendChild(h('h3', null, title)); d.appendChild(h('p', null, text)); var r = h('div', 'tb-dr'), no = h('button', 'tb-b', 'Cancelar'), go = h('button', 'tb-b go', label); no.type = go.type = 'button'; no.onclick = function () { ov.remove(); }; go.onclick = function () { ov.remove(); cb(); }; r.appendChild(no); r.appendChild(go); d.appendChild(r); ov.appendChild(d); ov.onclick = function (e) { if (e.target === ov) ov.remove(); }; document.body.appendChild(ov); }
    function reload() { if (!window.ACCOUNTS || !me) return draw(); return ACCOUNTS.coach('mk_state').then(function (d) { MS = d; draw(); }, function () { draw(); }); }
    function why(p, t, ph) { var tm = MAGNA.S.players.filter(function (x) { return x.teamId === t.id; }), cash = (t.budget || 0) + tm.reduce(function (s, x) { return s + (x.sale || 0); }, 0), lv = MAGNA.tierRank(t.level || 'plata');
      if (p.teamId === t.id) return 'Es tuyo'; if (((MS && MS.used) || 0) >= 5) return 'Sin tickets'; if (tm.length >= 4 && !tm.some(function (x) { return x.sale; })) return 'Plantilla llena';
      if (MAGNA.mIsLegend(p) ? lv < 3 : MAGNA.tierOf(media(p)).rank > lv) return 'Fuera de tu nivel'; if (cash < p.sale) return 'No te alcanza'; return ''; }
    function ticket(p) { ask('¿Enviar ticket por ' + p.name + '?', 'Gastas 1 de tus 5 tickets y reservas tu chat con él. Pagas ' + fmt(p.sale) + ' Bucks solo si te elige en la fase de decisión.', 'Enviar ticket', function () { if (busy) return; busy = true; ACCOUNTS.coach('coach_ticket', { p_player: p.id }).then(function (n) { busy = false; toast('🎟️ Ticket enviado · te quedan ' + n); window.dispatchEvent(new CustomEvent('magna:tk')); return reload(); }, function (e) { busy = false; toast(e.message || 'No se pudo'); }); }); }
    function card(p, mk, t, sent) { var tr = MAGNA.tierOf(media(p)), c = h('article', 'tb-c' + (sent[p.id] ? ' sent' : '')); c.style.setProperty('--kc', tr.color);
      var top = h('div', 'tb-t'); top.appendChild(M.tierAv(p.name, media(p), 52, p.id)); var nm = h('div', 'tb-n'); nm.appendChild(h('b', null, p.name)); nm.appendChild(h('small', null, p.teamId ? MAGNA.teamName(p.teamId) : 'Agente libre')); top.appendChild(nm); top.appendChild(h('span', 'tb-md', String(media(p)))); c.appendChild(top);
      var tg = h('div', 'tb-g'); tg.appendChild(h('span', null, tr.name)); tg.appendChild(h('span', null, MAGNA.roleName(p))); if (MAGNA.mIsLegend(p)) tg.appendChild(h('span', 'lg', 'Leyenda')); c.appendChild(tg);
      c.appendChild(h('div', 'tb-p', fmt(p.sale) + ' Bucks'));
      var a = h('div', 'tb-a'), fb = h('button', 'tb-b', open[p.id] ? 'Cerrar ficha' : '📋 Ficha'); fb.type = 'button'; fb.onclick = function () { open[p.id] = !open[p.id]; if (open[p.id] && !(p.id in FH) && window.FICHA) FICHA.load([p.id]).then(function (d) { FH[p.id] = d[String(p.id)] || null; draw(); }, function () { FH[p.id] = null; draw(); }); draw(); }; a.appendChild(fb);
      if (t && mk.phase === 2) { var w = sent[p.id] ? '' : why(p, t, mk.phase), tk = h('button', 'tb-b go', sent[p.id] ? '✓ Ticket enviado' : w || '🎟️ Enviar ticket'); tk.type = 'button'; tk.disabled = !!w || !!sent[p.id]; tk.onclick = function () { ticket(p); }; a.appendChild(tk); }
      else if (sent[p.id]) { var l = h('a', 'tb-b go', mk.phase === 3 ? '💬 Chatear' : mk.phase === 4 ? '✅ Decidir' : '✓ Tu ticket'); if (mk.phase >= 3) l.href = 'negociacion.html'; a.appendChild(l); }
      c.appendChild(a); if (open[p.id]) { var f = h('div', 'tb-f'); if (!(p.id in FH)) f.appendChild(h('small', null, 'Cargando…')); else f.appendChild(window.FICHA.card(FH[p.id])); c.appendChild(f); } return c; }
    function draw() { var mk = MAGNA.marketState(), t = team(), sent = sentSet(), act = document.activeElement, keep = act && act.className === 'tb-q'; root.innerHTML = '';
      var hd = h('div', 'tb-h'), tt = h('div'); tt.appendChild(h('small', null, 'Mercado de fichajes · Fase ' + mk.phase + ' de 5')); tt.appendChild(h('h2', null, mk.phase === 2 ? 'Tablero de ofertas' : mk.phase === 3 ? 'Negociaciones en curso' : 'Decisión de los jugadores')); hd.appendChild(tt);
      if (mk.ends) { var cd = h('div', 'tb-cd'); cd.appendChild(h('small', null, 'Termina en')); cd.appendChild(h('b', null, left(mk.ends))); hd.appendChild(cd); } root.appendChild(hd);
      // barra de progreso de las 5 fases
      var NM = ['Registro', 'Ofertas', 'Negociación', 'Decisión', 'Final'], sp = h('ol', 'tb-steps'); sp.style.cssText = 'display:flex;gap:6px;list-style:none;padding:0;margin:12px 0;flex-wrap:wrap';
      NM.forEach(function (n, i) { var k = i + 1, li = h('li', null, (k < mk.phase ? '✓ ' : '') + k + '. ' + n); li.style.cssText = 'flex:1 1 90px;text-align:center;padding:8px 6px;border-radius:10px;font-size:12px;font-weight:700;border:1px solid ' + (k === mk.phase ? '#c6ff1a' : 'rgba(255,255,255,.14)') + ';background:' + (k === mk.phase ? 'rgba(198,255,26,.14)' : 'transparent') + ';opacity:' + (k < mk.phase ? .6 : 1); sp.appendChild(li); }); root.appendChild(sp);
      // acceso directo a los chats (jugadores y coaches con chats) en fases 3 y 4
      if (mk.phase >= 3 && MS && MS.rooms && MS.rooms.length) { var cb = h('a', 'tb-b go', (mk.phase === 3 ? '💬 Abrir mis chats' : '✅ Ir a mi decisión') + ' · ' + MS.rooms.length); cb.href = 'negociacion.html'; cb.style.cssText = 'display:block;text-align:center;margin:12px 0;padding:14px'; root.appendChild(cb); }
      else if (mk.phase >= 3 && me && MS && MS.rooms) root.appendChild(h('p', 'tb-note', t ? 'Tu equipo no envió tickets a tiempo, así que no tienes chats.' : 'Ningún equipo te envió un ticket, así que no tienes chats.'));
      var all = parts(); if (t && mk.phase === 2) { var u = (MS && MS.used) || 0, w = h('div', 'tb-w'); for (var i = 0; i < 5; i++) w.appendChild(h('i', i < u ? 'on' : '', '🎟️')); w.appendChild(h('span', null, (5 - u) + ' tickets libres')); root.appendChild(w); }
      else if (!t && mk.phase === 2) root.appendChild(h('p', 'tb-note', 'Solo los coaches con sesión iniciada envían tickets. Aquí ves quién participa.'));
      var bar = h('div', 'tb-bar'), q = h('input', 'tb-q'); q.placeholder = 'Buscar jugador o equipo…'; q.value = st.q; q.oninput = function () { st.q = q.value; draw(); }; bar.appendChild(q);
      var so = h('select', 'tb-s'); [['media', 'Mejor media'], ['cheap', 'Más baratos'], ['price', 'Más caros'], ['name', 'Nombre']].forEach(function (x) { var o = h('option', null, x[1]); o.value = x[0]; so.appendChild(o); }); so.value = st.sort; so.onchange = function () { st.sort = so.value; draw(); }; bar.appendChild(so); root.appendChild(bar);
      var ch = h('div', 'tb-ch'); function chip(id, lb) { var b = h('button', st.f === id ? 'on' : '', lb); b.type = 'button'; b.onclick = function () { st.f = id; draw(); }; ch.appendChild(b); }
      chip('all', 'Todos · ' + all.length); chip('free', 'Agentes libres'); if (t) chip('ok', 'Puedo fichar'); if (Object.keys(sent).length) chip('mine', 'Mis tickets'); MAGNA.TIERS.slice().reverse().forEach(function (x) { if (all.some(function (p) { return !MAGNA.mIsLegend(p) && MAGNA.tierOf(media(p)).id === x[0]; })) chip('t' + x[0], x[1]); }); root.appendChild(ch);
      var k = st.q.trim().toLowerCase(), l = all.filter(function (p) { var tm = p.teamId ? MAGNA.teamName(p.teamId) : 'libre'; if (k && (p.name + ' ' + tm).toLowerCase().indexOf(k) < 0) return false;
        if (st.f === 'free') return !p.teamId; if (st.f === 'mine') return !!sent[p.id]; if (st.f === 'ok') return !why(p, t, mk.phase); if (st.f.charAt(0) === 't') return !MAGNA.mIsLegend(p) && MAGNA.tierOf(media(p)).id === st.f.slice(1); return true; });
      l.sort({ media: function (a, b) { return media(b) - media(a); }, cheap: function (a, b) { return a.sale - b.sale; }, price: function (a, b) { return b.sale - a.sale; }, name: function (a, b) { return a.name.localeCompare(b.name); } }[st.sort]);
      var g = h('div', 'tb-gr'); if (!l.length) g.appendChild(h('p', 'tb-note', all.length ? 'Ningún jugador coincide.' : 'Nadie se inscribió en este mercado.')); l.forEach(function (p) { g.appendChild(card(p, mk, t, sent)); }); root.appendChild(g);
      if (keep) { var nq = root.querySelector('.tb-q'); nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); } }
    draw();
    var boot = function () { if (!window.ACCOUNTS) return setTimeout(boot, 60); ACCOUNTS.me().then(function (a) { me = a; return a ? ACCOUNTS.coach('mk_state') : null; }).then(function (d) { MS = d; draw(); }, function () { draw(); }); }; boot();
    window.addEventListener('magna:update', function () { if (document.body.contains(root)) draw(); });
    var iv = setInterval(function () { if (!document.body.contains(root)) return clearInterval(iv); var a = document.activeElement; if (!(a && /INPUT|SELECT/.test(a.tagName)) && !document.querySelector('.tb-ov')) draw(); }, 30000);
  }
  return { mount: mount };
})();
