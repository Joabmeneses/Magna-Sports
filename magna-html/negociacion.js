'use strict';
// Chat de negociación de contratos (MAQUETA con datos de prueba: todavía no guarda nada).
// Funciona como una app de mensajería: a la izquierda los chats, a la derecha la conversación.
// Las ofertas se mandan por el chat (📎 → Oferta de contrato) y llegan como un mensaje especial
// que el jugador puede firmar, contraofertar o rechazar. Hay 2 días para negociar.
(function () {
  var root = document.getElementById('ng'); if (!root) return;
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function fmt(n) { return String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function hm(d) { return d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }); }
  function dayLbl(d) { var a = new Date(); a.setHours(0, 0, 0, 0); var b = new Date(d); b.setHours(0, 0, 0, 0); var k = Math.round((a - b) / 864e5); return k === 0 ? 'Hoy' : k === 1 ? 'Ayer' : b.toLocaleDateString('es', { day: 'numeric', month: 'short' }); }
  var M = window.MAGNA, S = M && M.S, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function crest(id, name, n) { try { return window.M && window.M.crest ? window.M.crest(id, name, n) : null; } catch (e) { return null; } }
  function av(id, name, n, kind) { var w = h('span', 'ng-av' + (kind ? ' ' + kind : '')); w.style.width = w.style.height = n + 'px'; var c = kind ? null : crest(id, name, n); w.appendChild(c || h('span', 'ng-ini', String(name || '?').slice(0, 2).toUpperCase())); return w; }
  function tcol(id) { try { return M.teamColor(id); } catch (e) { return '#7c4dff'; } }

  // ---------- datos de prueba ----------
  var T = (S && S.teams || []).slice(0, 4), PS = M && M.playerStats ? M.playerStats() : {};
  function md(p) { var x = PS[p.id]; return x && x.media != null ? x.media : 0; }
  var PL = (S && S.players || []).slice().sort(function (a, b) { return md(b) - md(a); }), P = PL.filter(function (p) { return !p.teamId; })[0] || PL[0] || { id: 0, name: 'Leo' };
  if (T.length < 3) T = [{ id: 901, name: 'Galaxy' }, { id: 902, name: 'Realty' }, { id: 903, name: 'Vendetta' }];
  var media = md(P) || 72, valor = (M && M.mValue ? M.mValue(P) : 0) || Math.round(Math.max(50, media * media / 10));
  var now = Date.now(), t0 = now - 7 * 3600e3, END = t0 + 48 * 3600e3;
  function at(min) { return new Date(t0 + min * 60e3); }
  var MKT = Math.max(40, Math.round(media * 2.6 / 10) * 10);
  var seq = 1; function O(o) { o.id = seq++; o.status = o.status || 'pending'; return o; }
  function msg(from, min, x) { var m = { from: from, t: at(min), read: true }; if (typeof x === 'string') m.text = x; else m.offer = O(x); return m; }
  var rooms = [
    { team: T[0], status: 'open', unread: 0, msgs: [
      { from: 'sys', t: at(0), text: T[0].name + ' quiere negociar contigo' },
      msg('team', 2, '¡Hola ' + P.name + '! 👋 Te vimos en la última jornada.'),
      msg('team', 2.5, 'Queremos que seas nuestro titular. Te mandamos la oferta 👇'),
      msg('team', 4, { by: 'team', role: 'starter', salary: MKT, weeks: 8, clause: valor * 2, prime: 150, bonus: { goal: 10, mvp: 25, title: 300 } }),
      msg('player', 30, 'Gracias, me interesa 🙌'),
      msg('player', 30.5, '¿Pueden subir un poco el sueldo?') ] },
    { team: T[1], status: 'open', unread: 2, msgs: [
      { from: 'sys', t: at(40), text: T[1].name + ' quiere negociar contigo' },
      msg('team', 41, { by: 'team', role: 'reserve', salary: Math.round(MKT * 1.3 / 10) * 10, weeks: 4, clause: valor * 1.5, prime: 300, bonus: { goal: 5, mvp: 15, title: 200 } }),
      msg('team', 42, 'Empiezas de suplente, pero con el mejor sueldo de la liga 💸') ] },
    { team: T[2], status: 'open', unread: 1, msgs: [
      { from: 'sys', t: at(120), text: T[2].name + ' quiere negociar contigo' },
      msg('team', 121, 'Estamos armando la oferta, en un rato te la mandamos 🔧') ] } ];
  var view = 'player', coachIdx = 0, sel = 0, signed = null, q = '';
  function me(m) { return (view === 'player') === (m.from === 'player'); }
  function others() { return view === 'player' ? 'team' : 'player'; }

  // ---------- estructura: barra de demo + app de chat ----------
  var demo = h('div', 'ng-demo'); demo.appendChild(h('span', null, '👀 Maqueta · ver como')); root.appendChild(demo);
  var app = h('div', 'ng-app'), list = h('aside', 'ng-ls'), chat = h('section', 'ng-ch'); app.appendChild(list); app.appendChild(chat); root.appendChild(app);
  function views() { [].slice.call(demo.querySelectorAll('button')).forEach(function (b) { b.remove(); });
    [['player', '🧑 ' + P.name + ' (jugador)']].concat(rooms.map(function (r, i) { return ['c' + i, '🧢 DT de ' + r.team.name]; })).forEach(function (v) {
      var on = view === 'player' ? v[0] === 'player' : v[0] === 'c' + coachIdx, b = h('button', on ? 'on' : '', v[1]); b.type = 'button';
      b.onclick = function () { if (v[0] === 'player') view = 'player'; else { view = 'coach'; coachIdx = Number(v[0].slice(1)); sel = coachIdx; } views(); draw(); }; demo.appendChild(b); }); }
  function left() { var l = Math.max(0, END - Date.now()), hh = Math.floor(l / 3600e3), mm = Math.floor(l % 3600e3 / 60e3), ss = Math.floor(l % 60e3 / 1000); return signed ? 'cerrada' : hh + 'h ' + String(mm).padStart(2, '0') + 'm ' + String(ss).padStart(2, '0') + 's'; }
  setInterval(function () { [].forEach.call(document.querySelectorAll('.ng-left'), function (e) { e.textContent = left(); }); }, 1000);

  // ---------- lista de chats ----------
  function pend(r) { for (var i = r.msgs.length - 1; i >= 0; i--) if (r.msgs[i].offer) return r.msgs[i].offer.status === 'pending' ? r.msgs[i].offer : null; return null; }
  function preview(r) { var m = r.msgs[r.msgs.length - 1]; if (!m) return ''; if (r.typing) return 'escribiendo…';
    var who = m.from !== 'sys' && me(m) ? 'Tú: ' : ''; if (m.offer) return who + '📄 ' + (m.offer.by === 'player' ? 'Contraoferta' : 'Oferta') + ' · ' + fmt(m.offer.salary) + ' Bits'; return who + m.text; }
  function drawList() { list.innerHTML = '';
    var hd = h('div', 'ng-lh'); hd.appendChild(h('b', null, 'Chats')); var ck = h('span', 'ng-clk'); ck.appendChild(document.createTextNode('⏳ ')); ck.appendChild(h('span', 'ng-left', left())); hd.appendChild(ck); list.appendChild(hd);
    var sr = h('input', 'ng-q'); sr.placeholder = '🔍 Buscar equipo'; sr.value = q; sr.setAttribute('aria-label', 'Buscar'); sr.oninput = function () { q = sr.value; items(); }; list.appendChild(sr);
    var box = h('div', 'ng-its'); list.appendChild(box);
    function items() { box.innerHTML = '';
      if (view === 'player' && !signed) { var bn = h('div', 'ng-ban'); bn.appendChild(h('b', null, '🔥 ' + rooms.length + ' equipos te quieren')); bn.appendChild(h('small', null, 'Firma con uno antes de que se acabe el tiempo. Los demás chats se cierran solos.')); box.appendChild(bn); }
      rooms.forEach(function (r, i) { if (view === 'coach' && i !== coachIdx) return; var nm = view === 'player' ? r.team.name : P.name; if (q && nm.toLowerCase().indexOf(q.toLowerCase()) < 0) return;
        var a = h('button', 'ng-it' + (i === sel ? ' on' : '') + (r.status !== 'open' ? ' off' : '')); a.type = 'button';
        a.appendChild(view === 'player' ? av(r.team.id, r.team.name, 48) : av(0, P.name, 48, 'pl'));
        var tx = h('div', 'ng-itx'), l1 = h('div', 'l1'); l1.appendChild(h('b', null, nm)); var lm = r.msgs[r.msgs.length - 1]; l1.appendChild(h('time', r.unread && view === 'player' ? 'new' : '', lm ? hm(lm.t) : '')); tx.appendChild(l1);
        var l2 = h('div', 'l2'); l2.appendChild(h('small', r.typing ? 'ty' : '', preview(r)));
        if (r.status === 'signed') l2.appendChild(h('i', 'ng-tag ok', '✍️ Firmó')); else if (r.status !== 'open') l2.appendChild(h('i', 'ng-tag', 'Cerrado')); else if (r.unread && view === 'player') l2.appendChild(h('i', 'ng-un', String(r.unread))); else if (pend(r)) l2.appendChild(h('i', 'ng-tag wait', '📄'));
        tx.appendChild(l2); a.appendChild(tx);
        a.onclick = function () { sel = i; r.unread = 0; app.classList.add('in'); draw(); }; box.appendChild(a); });
      if (view === 'coach') box.appendChild(h('p', 'ng-note', '🔒 Otros ' + (rooms.length - 1) + ' equipos también hablan con ' + P.name + '. Sus chats y ofertas son privados.')); }
    items(); }

  // ---------- el mensaje de contrato ----------
  var ROLE = { starter: '⭐ Titular', reserve: '🪑 Suplente' };
  function contract(o, r, live) { var c = h('div', 'ng-ct st-' + o.status);
    var hd = h('div', 'ng-cth'); hd.appendChild(h('i', null, '📄')); var ht = h('div'); ht.appendChild(h('b', null, o.by === 'player' ? 'Contraoferta' : 'Oferta de contrato')); ht.appendChild(h('small', null, 'Nº ' + String(o.id).padStart(3, '0') + ' · ' + (o.by === 'player' ? P.name : r.team.name))); hd.appendChild(ht); c.appendChild(hd);
    var k = h('div', 'ng-ck'); [['1', 'Rol', ROLE[o.role]], ['2', 'Sueldo', fmt(o.salary) + ' Bits/partido'], ['3', 'Duración', o.weeks ? o.weeks + ' semanas' : 'Toda la temporada']].forEach(function (x) { var row = h('div'); row.appendChild(h('em', null, x[0])); row.appendChild(h('span', null, x[1])); row.appendChild(h('b', null, x[2])); k.appendChild(row); }); c.appendChild(k);
    var ex = h('div', 'ng-cx'); [['🔒 Cláusula', fmt(o.clause) + ' Bucks'], ['🎁 Prima', o.prime ? fmt(o.prime) + ' Bits' : '—'], ['⚽ Por gol', o.bonus.goal ? '+' + o.bonus.goal : '—'], ['🏅 Por MVP', o.bonus.mvp ? '+' + o.bonus.mvp : '—'], ['🏆 Por título', o.bonus.title ? '+' + o.bonus.title : '—']].forEach(function (x) { var s = h('span'); s.appendChild(h('small', null, x[0])); s.appendChild(h('b', null, x[1])); ex.appendChild(s); }); c.appendChild(ex);
    var d = o.salary - MKT; c.appendChild(h('p', 'ng-cm ' + (d >= 0 ? 'up' : 'dn'), (d >= 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(d / MKT * 100)) + ' % ' + (d >= 0 ? 'sobre' : 'bajo') + ' el sueldo normal para media ' + media));
    if (live && o.status !== 'pending') c.appendChild(h('span', 'ng-stamp', { accepted: 'FIRMADO', rejected: 'RECHAZADO', countered: 'CONTRAOFERTA', closed: 'CERRADO' }[o.status]));
    return c; }
  function keys(o, r) { var k = h('div', 'ng-keys');
    if (view === 'player') k.appendChild(btn('✍️ Firmar', 'go', function () { sheetSign(r, o); }));
    else k.appendChild(btn('✓ Aceptar', 'go', function () { o.status = 'accepted'; finish(r, o); }));
    k.appendChild(btn('↩ Contraoferta', '', function () { builder(r, o); }));
    k.appendChild(btn('✕ Rechazar', 'no', function () { o.status = 'rejected'; sys(r, (view === 'player' ? P.name : r.team.name) + ' rechazó la oferta'); draw(); }));
    return k; }
  function btn(t, c, f) { var b = h('button', 'ng-b ' + c, t); b.type = 'button'; b.onclick = f; return b; }
  function sys(r, t) { r.msgs.push({ from: 'sys', t: new Date(), text: t }); }

  // ---------- conversación ----------
  function drawChat() { chat.innerHTML = ''; var r = rooms[sel]; if (!r) return; chat.style.setProperty('--tc', tcol(r.team.id));
    var hd = h('header', 'ng-chh'), bk = h('button', 'ng-bk', '‹'); bk.type = 'button'; bk.setAttribute('aria-label', 'Volver a los chats'); bk.onclick = function () { app.classList.remove('in'); }; hd.appendChild(bk);
    hd.appendChild(view === 'player' ? av(r.team.id, r.team.name, 42) : av(0, P.name, 42, 'pl'));
    var tx = h('div', 'ng-who'); tx.appendChild(h('b', null, view === 'player' ? r.team.name : P.name));
    var st = h('small', r.typing ? 'ty' : ''); if (r.typing) st.textContent = 'escribiendo…'; else if (r.status !== 'open') st.textContent = r.status === 'signed' ? '✍️ contrato firmado' : 'negociación cerrada'; else { st.appendChild(h('i', 'dot')); st.appendChild(document.createTextNode((view === 'player' ? 'DT en línea' : 'en línea') + ' · cierra en ')); st.appendChild(h('span', 'ng-left', left())); }
    tx.appendChild(st); hd.appendChild(tx);
    if (view === 'player') { var cb = h('button', 'ng-hb', '⚖️'); cb.type = 'button'; cb.title = 'Comparar ofertas'; cb.setAttribute('aria-label', 'Comparar ofertas'); cb.onclick = compare; hd.appendChild(cb); }
    chat.appendChild(hd);
    var th = h('div', 'ng-th'), lastDay = '', prev = null;
    r.msgs.forEach(function (m) { var dl = dayLbl(m.t); if (dl !== lastDay) { th.appendChild(h('div', 'ng-day', dl)); lastDay = dl; prev = null; }
      if (m.from === 'sys') { th.appendChild(h('div', 'ng-sys', m.text)); prev = null; return; }
      var mine = me(m), cont = prev && prev.from === m.from && m.t - prev.t < 5 * 60e3, w = h('div', 'ng-m ' + (mine ? 'me' : 'them') + (cont ? ' cont' : '') + (m.offer ? ' of' : ''));
      var bu = h('div', 'ng-bu'); if (m.offer) bu.appendChild(contract(m.offer, r, true)); else bu.appendChild(h('span', 'tx', m.text));
      var meta = h('span', 'ng-meta'); meta.appendChild(document.createTextNode(hm(m.t))); if (mine) meta.appendChild(h('i', 'tk' + (m.read ? ' rd' : ''), m.read ? '✓✓' : '✓')); bu.appendChild(meta); w.appendChild(bu);
      if (m.offer && m.offer.status === 'pending' && !mine && r.status === 'open') w.appendChild(keys(m.offer, r));
      th.appendChild(w); prev = m; });
    if (r.typing) { var ty = h('div', 'ng-m them'), b = h('div', 'ng-bu ng-ty'); b.innerHTML = '<i></i><i></i><i></i>'; ty.appendChild(b); th.appendChild(ty); }
    chat.appendChild(th); requestAnimationFrame(function () { th.scrollTop = th.scrollHeight; });
    var ft = h('footer', 'ng-ft');
    if (r.status !== 'open') { ft.appendChild(h('p', 'ng-cl', r.status === 'signed' ? '✍️ ' + P.name + ' firmó con ' + r.team.name + '. El chat quedó cerrado.' : '🔒 Esta negociación está cerrada.')); chat.appendChild(ft); return; }
    var qs = h('div', 'ng-qr'); (view === 'player' ? ['¿Pueden subir el sueldo?', 'Quiero ser titular ⭐', 'Lo pienso y les digo 🤔', '¡Trato hecho! 🤝'] : ['¿Qué te parece? 👀', 'Es nuestra mejor oferta', 'Podemos mejorar los bonos ⚽', 'Te queremos en el equipo 💪']).forEach(function (t) { var b = h('button', null, t); b.type = 'button'; b.onclick = function () { send(r, t); }; qs.appendChild(b); }); ft.appendChild(qs);
    var row = h('form', 'ng-row'), clip = h('button', 'ng-clip', '📎'); clip.type = 'button'; clip.setAttribute('aria-label', 'Adjuntar'); row.appendChild(clip);
    var pop = h('div', 'ng-pop'); pop.hidden = true; var po = view === 'coach' || (pend(r) && pend(r).by === 'team');
    var p1 = h('button', null); p1.type = 'button'; p1.appendChild(h('i', null, '📄')); var pt = h('span'); pt.appendChild(h('b', null, view === 'coach' ? 'Oferta de contrato' : 'Contraoferta')); pt.appendChild(h('small', null, po ? 'Rol, sueldo y condiciones' : 'Espera una oferta del equipo')); p1.appendChild(pt); p1.disabled = !po; p1.onclick = function () { pop.hidden = true; builder(r, view === 'coach' ? null : pend(r)); }; pop.appendChild(p1);
    var inp = h('input');
    var em = h('div', 'ng-emo'); ['👍', '🔥', '🤝', '💸', '😂', '🙏', '⭐', '🏆'].forEach(function (e) { var b = h('button', null, e); b.type = 'button'; b.onclick = function () { inp.value += e; inp.focus(); }; em.appendChild(b); }); pop.appendChild(em);
    ft.appendChild(pop); clip.onclick = function () { pop.hidden = !pop.hidden; };
    inp.placeholder = 'Mensaje'; inp.maxLength = 300; inp.setAttribute('aria-label', 'Mensaje'); row.appendChild(inp);
    var sd = h('button', 'ng-snd', '➤'); sd.type = 'submit'; sd.setAttribute('aria-label', 'Enviar'); row.appendChild(sd);
    row.onsubmit = function (e) { e.preventDefault(); var v = inp.value.trim(); if (v) send(r, v); };
    ft.appendChild(row); chat.appendChild(ft); }
  function send(r, text) { r.msgs.push({ from: view === 'player' ? 'player' : 'team', t: new Date(), text: text, read: false }); draw(); var f = chat.querySelector('.ng-row input'); if (f) f.focus(); autoReply(r); }
  // en la maqueta, el otro lado lee y contesta solo
  var REPLY = { player: ['Déjame pensarlo 🤔', 'Me gusta, pero quiero ser titular.', '¿Y si suben la prima por firmar?', 'Trato justo 👌', 'Tengo otra oferta mejor, eh 👀'], team: ['Es nuestra mejor oferta.', 'Podemos mejorar los bonos por gol ⚽', 'Te queremos en el equipo 💪', 'Lo hablo con la directiva y te digo.', '¿Qué necesitas para firmar hoy?'] };
  function autoReply(r) { if (r.status !== 'open' || r.typing) return; var w = others();
    setTimeout(function () { r.msgs.forEach(function (m) { if (m.from !== w) m.read = true; }); r.typing = true; draw();
      setTimeout(function () { r.typing = false; if (r.status === 'open') { var L = REPLY[w]; r.msgs.push({ from: w, t: new Date(), text: L[Math.floor(Math.random() * L.length)], read: false }); if (rooms[sel] !== r) r.unread++; } draw(); }, RM ? 300 : 1700); }, RM ? 100 : 700); }

  // ---------- hojas que suben desde abajo (dentro del chat) ----------
  function sheet(cls) { var ov = h('div', 'ng-ov'), sh = h('div', 'ng-sh ' + (cls || '')); ov.appendChild(sh); chat.appendChild(ov); ov.onclick = function (e) { if (e.target === ov) ov.remove(); }; sh.appendChild(h('i', 'ng-grip')); return { ov: ov, sh: sh, close: function () { ov.remove(); } }; }
  function compare() { var s = sheet(), L = rooms.map(function (r) { var o = null; r.msgs.forEach(function (m) { if (m.offer && m.offer.by === 'team') o = m.offer; }); return { r: r, o: o }; }).filter(function (x) { return x.o; });
    var hd = h('div', 'ng-shh'); hd.appendChild(h('small', null, 'La última oferta de cada equipo')); hd.appendChild(h('b', null, '⚖️ Comparar ofertas')); s.sh.appendChild(hd);
    if (!L.length) { s.sh.appendChild(h('p', 'ng-note', 'Todavía no hay ofertas.')); return; }
    var best = Math.max.apply(null, L.map(function (x) { return x.o.salary; })), tb = h('div', 'ng-cmpT'); tb.style.setProperty('--n', L.length);
    var hr = h('div', 'ng-cmpR hd'); hr.appendChild(h('span')); L.forEach(function (x) { var c = h('span'); c.appendChild(av(x.r.team.id, x.r.team.name, 30)); c.appendChild(h('small', null, x.r.team.name)); hr.appendChild(c); }); tb.appendChild(hr);
    [['Rol', function (o) { return ROLE[o.role]; }], ['Sueldo', function (o) { return fmt(o.salary); }, function (o) { return o.salary === best; }], ['Duración', function (o) { return o.weeks ? o.weeks + ' sem.' : 'Temp.'; }], ['Prima', function (o) { return fmt(o.prime); }], ['Gol / MVP', function (o) { return o.bonus.goal + ' / ' + o.bonus.mvp; }], ['Título', function (o) { return fmt(o.bonus.title); }]].forEach(function (k) {
      var row = h('div', 'ng-cmpR'); row.appendChild(h('span', 'k', k[0])); L.forEach(function (x) { row.appendChild(h('span', k[2] && k[2](x.o) ? 'best' : '', String(k[1](x.o)))); }); tb.appendChild(row); });
    s.sh.appendChild(tb); }
  function builder(r, base) { var by = view === 'player' ? 'player' : 'team', o = base ? JSON.parse(JSON.stringify(base)) : { role: 'starter', salary: MKT, weeks: 8, clause: Math.round(valor * 2), prime: 0, bonus: { goal: 0, mvp: 0, title: 0 } }, step = 0, s = sheet('tall');
    function paint() { [].slice.call(s.sh.children).slice(1).forEach(function (e) { e.remove(); });
      var hd = h('div', 'ng-shh'); hd.appendChild(h('small', null, by === 'player' ? '↩ Contraoferta para ' + r.team.name : '📄 Oferta para ' + P.name)); hd.appendChild(h('b', null, ['1 · ¿Titular o suplente?', '2 · ¿Cuánto cobrará?', '3 · Condiciones', 'Revisa y envía'][step])); s.sh.appendChild(hd);
      var pr = h('div', 'ng-pr'); for (var i = 0; i < 4; i++) pr.appendChild(h('i', i < step ? 'ok' : i === step ? 'on' : '')); s.sh.appendChild(pr);
      var bd = h('div', 'ng-shb'); s.sh.appendChild(bd);
      if (step === 0) { var g = h('div', 'ng-roles'); [['starter', '⭐', 'Titular', 'Juega de entrada en los partidos oficiales.'], ['reserve', '🪑', 'Suplente', 'Entra desde el banco; suele cobrar menos.']].forEach(function (x) { var b = h('button', 'ng-role' + (o.role === x[0] ? ' on' : '')); b.type = 'button'; b.appendChild(h('i', null, x[1])); b.appendChild(h('b', null, x[2])); b.appendChild(h('small', null, x[3])); b.onclick = function () { o.role = x[0]; paint(); }; g.appendChild(b); }); bd.appendChild(g); }
      if (step === 1) { var big = h('div', 'ng-sal'), v = h('b', null, fmt(o.salary)); big.appendChild(v); big.appendChild(h('small', null, 'Bits por partido')); bd.appendChild(big);
        var rg = h('input', 'ng-rg'); rg.type = 'range'; rg.min = 0; rg.max = 1000; rg.step = 10; rg.value = o.salary; rg.setAttribute('aria-label', 'Sueldo'); rg.oninput = function () { o.salary = Number(rg.value); v.textContent = fmt(o.salary); ref(); }; bd.appendChild(rg);
        var rf = h('p', 'ng-ref'); bd.appendChild(rf); function ref() { var d = o.salary - MKT; rf.textContent = 'Normal para media ' + media + ': ' + MKT + ' Bits · ' + (d >= 0 ? '+' : '−') + Math.abs(Math.round(d / MKT * 100)) + ' %'; rf.className = 'ng-ref ' + (d >= 0 ? 'up' : 'dn'); } ref();
        bd.appendChild(h('p', 'ng-note', 'Se paga de la caja del equipo después de cada partido oficial. Máximo 1.000 Bits.')); }
      if (step === 2) { bd.appendChild(h('span', 'ng-lb', '📅 Duración')); var sg = h('div', 'ng-seg'); [[2, '2 sem.'], [4, '4 sem.'], [8, '8 sem.'], [12, '12 sem.'], [0, 'Temporada']].forEach(function (x) { var b = h('button', o.weeks === x[0] ? 'on' : '', x[1]); b.type = 'button'; b.onclick = function () { o.weeks = x[0]; paint(); }; sg.appendChild(b); }); bd.appendChild(sg);
        var num = function (lbl, val, set, unit) { var l = h('label', 'ng-f'); l.appendChild(h('span', null, lbl)); var w = h('div', 'ng-in'), i = h('input'); i.type = 'number'; i.min = 0; i.inputMode = 'numeric'; i.value = val; i.oninput = function () { set(Math.max(0, Math.round(Number(i.value) || 0))); }; w.appendChild(i); w.appendChild(h('em', null, unit)); l.appendChild(w); return l; };
        var two = h('div', 'ng-grid2'); two.appendChild(num('🔒 Cláusula', o.clause, function (x) { o.clause = x; }, 'Bucks')); two.appendChild(num('🎁 Prima por firmar', o.prime, function (x) { o.prime = x; }, 'Bits')); bd.appendChild(two);
        bd.appendChild(h('span', 'ng-lb', '🎯 Bonos por rendimiento')); var thr = h('div', 'ng-grid3'); thr.appendChild(num('⚽ Gol', o.bonus.goal, function (x) { o.bonus.goal = x; }, 'Bits')); thr.appendChild(num('🏅 MVP', o.bonus.mvp, function (x) { o.bonus.mvp = x; }, 'Bits')); thr.appendChild(num('🏆 Título', o.bonus.title, function (x) { o.bonus.title = x; }, 'Bits')); bd.appendChild(thr); }
      if (step === 3) { bd.appendChild(h('p', 'ng-note', 'Así le va a llegar en el chat:')); var wrap = h('div', 'ng-m me of pv'), bu = h('div', 'ng-bu'); bu.appendChild(contract(Object.assign({ id: seq, status: 'pending', by: by }, o), r, false)); wrap.appendChild(bu); bd.appendChild(wrap); }
      var nv = h('div', 'ng-shn'); nv.appendChild(step ? btn('← Atrás', '', function () { step--; paint(); }) : btn('Cancelar', '', s.close)); nv.appendChild(h('span', 'sp'));
      nv.appendChild(step < 3 ? btn('Siguiente →', 'go', function () { step++; paint(); }) : btn('Enviar ➤', 'go', function () {
        if (base) base.status = 'countered'; r.msgs.push({ from: by === 'player' ? 'player' : 'team', t: new Date(), offer: O(Object.assign({ by: by }, o)), read: false }); s.close(); draw(); autoReply(r); }));
      s.sh.appendChild(nv); }
    paint(); }
  function sheetSign(r, o) { var s = sheet(), hd = h('div', 'ng-shh'); hd.appendChild(h('small', null, 'Firmar con ' + r.team.name)); hd.appendChild(h('b', null, '✍️ ¿Firmas este contrato?')); s.sh.appendChild(hd);
    var bd = h('div', 'ng-shb'); bd.appendChild(h('p', null, ROLE[o.role] + ' · ' + fmt(o.salary) + ' Bits por partido · ' + (o.weeks ? o.weeks + ' semanas' : 'toda la temporada') + (o.prime ? ' · prima de ' + fmt(o.prime) + ' Bits' : '') + '.'));
    bd.appendChild(h('p', 'ng-note', 'Al firmar, los otros ' + (rooms.length - 1) + ' chats se cierran. No se puede deshacer.')); s.sh.appendChild(bd);
    var nv = h('div', 'ng-shn'); nv.appendChild(btn('Cancelar', '', s.close)); nv.appendChild(h('span', 'sp')); nv.appendChild(btn('✍️ Firmar contrato', 'go', function () { s.close(); o.status = 'accepted'; finish(r, o); })); s.sh.appendChild(nv); }
  function finish(r, o) { signed = r; r.status = 'signed'; sys(r, '✍️ ' + P.name + ' firmó con ' + r.team.name + ' · ¡Bienvenido!');
    rooms.forEach(function (x) { if (x === r) return; x.status = 'closed'; x.msgs.forEach(function (m) { if (m.offer && m.offer.status === 'pending') m.offer.status = 'closed'; }); sys(x, P.name + ' firmó con otro equipo · chat cerrado'); });
    draw(); confetti(); }
  function confetti() { if (RM) return; var C = ['#7c4dff', '#ff5a6a', '#2ee59d', '#ffd27a', '#fff']; for (var i = 0; i < 70; i++) { var f = h('i', 'ng-cf'); f.style.left = Math.random() * 100 + 'vw'; f.style.background = C[i % 5]; f.style.setProperty('--x', (Math.random() * 200 - 100) + 'px'); f.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg'); f.style.animationDelay = Math.random() * .5 + 's'; document.body.appendChild(f); (function (x) { setTimeout(function () { x.remove(); }, 3200); })(f); } }
  function draw() { drawList(); drawChat(); }
  views(); draw();
})();
