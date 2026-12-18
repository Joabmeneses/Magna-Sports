'use strict';
// Panel del coach: resumen, alineación, plantilla y mercado por fases. Todo lo valida la base de datos.
(function () {
  var h = M.h, app = document.getElementById('app'), me = null, tab = 'resumen', draft = null, busy = false, mq0 = { q: '', only: true }, MS = null, MSK = null, MSL = 0;
  try { var hs = location.hash.slice(1); if (/^(resumen|alineacion|plantilla|mercado|amistosos|economia)$/.test(hs)) tab = hs; } catch (e) {}
  function S() { return MAGNA.S; }
  function by(l, id) { return MAGNA.by(l, id); }
  function fmt(n) { return String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function media(p) { if (p.media != null) return p.media; var x = MAGNA.playerStats()[p.id]; return x && x.media != null ? x.media : 10; }
  function price(p) { return MAGNA.mValue(p); }
  function ts(x) { return x ? Date.parse(String(x).replace(' ', 'T') + 'Z') : NaN; }
  function expAt(o) { var e = ts(o.exp); return isNaN(e) ? ts(o.at) + 48 * 3600e3 : e; }
  // Una oferta sigue viva si está pendiente o contraofertada, no venció y el mercado está abierto (igual que la base de datos).
  function alive(o) { return MAGNA.mOfferAlive(o); }
  function ostat(o) { return (o.status === 'pending' || o.status === 'countered') && !alive(o) ? 'expired' : o.status; }
  function left(o) { var s = Math.max(0, Math.floor((expAt(o) - Date.now()) / 1000)), d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60); return d ? d + ' d ' + hh + ' h' : hh ? hh + ' h ' + mm + ' min' : mm + ' min'; }
  function reserved(tid, skip) { return MAGNA.mReserved(tid, skip); }
  function freeB(t, skip) { return MAGNA.mFree(t.id, skip); }
  function leftMs(ms) { var s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60); return d ? d + ' d ' + hh + ' h' : hh ? hh + ' h ' + mm + ' min' : mm + ' min'; }
  function toast(t, k) { var x = h('div', 'toast' + (k ? ' ' + k : ''), t); document.body.appendChild(x); setTimeout(function () { x.remove(); }, k === 'bad' ? 4500 : 2600); }
  function myTeam() { return me && me.player_id ? S().teams.filter(function (t) { return t.coach === me.player_id; })[0] : null; }
  function act(fn, args, okMsg) { if (busy) return; busy = true; render();
    return ACCOUNTS.coach(fn, args).then(function (r) { busy = false; draft = null; toast(typeof okMsg === 'function' ? okMsg(r) : okMsg, 'ok'); return ACCOUNTS.pullState(); }, function (e) { busy = false; toast(e.message || 'No se pudo', 'bad'); render(); }); }
  function ask(title, sub, val, cb, label, min) { var ov = h('div', 'ov'), d = h('div', 'dlg'); ov.appendChild(d); d.appendChild(h('h3', 'x', title)); d.appendChild(h('p', 'em', sub)); var i = h('input'); i.type = 'number'; i.min = min || 1; i.value = val; i.setAttribute('inputmode', 'numeric'); d.appendChild(i); var er = h('p', 'dlg-er'); d.appendChild(er);
    var r = h('div', 'r'), no = h('button', 'btn', 'Cancelar'), go = h('button', 'btn o', label || 'Enviar oferta'); no.onclick = function () { ov.remove(); }; go.onclick = function () { var v = Math.floor(Number(i.value)); if (!(v >= (min || 1))) { er.textContent = 'Escribe un número desde ' + fmt(min || 1) + '.'; return; } ov.remove(); cb(v); }; i.onkeydown = function (e) { if (e.key === 'Enter') go.click(); }; r.appendChild(no); r.appendChild(go); d.appendChild(r);
    ov.onclick = function (e) { if (e.target === ov) ov.remove(); }; document.body.appendChild(ov); i.focus(); i.select(); }
  function confirmIt(title, sub, label, cb) { var ov = h('div', 'ov'), d = h('div', 'dlg'); ov.appendChild(d); d.appendChild(h('h3', 'x', title)); d.appendChild(h('p', 'em', sub));
    var r = h('div', 'r'), no = h('button', 'btn', 'Cancelar'), go = h('button', 'btn o', label); no.onclick = function () { ov.remove(); }; go.onclick = function () { ov.remove(); cb(); }; r.appendChild(no); r.appendChild(go); d.appendChild(r); ov.onclick = function (e) { if (e.target === ov) ov.remove(); }; document.body.appendChild(ov); }
  function av(p) { return M.tierAv(p.name, media(p), 46, p.id); }

  function gate(title, text, href, label) { app.innerHTML = ''; var g = h('div', 'gate'); g.appendChild(h('h1', 'x', title)); g.appendChild(h('p', 'sub', text)); g.querySelector('p').style.margin = '12px auto 0'; if (href) { var a = h('a', 'btn o', label); a.href = href; g.appendChild(a); } app.appendChild(g); }

  function render() {
    if (!me) return gate('Mi equipo', 'Entra con tu usuario y código para gestionar tu equipo.', 'cuenta.html', 'Entrar');
    var t = myTeam();
    if (!t) return gate('Esta sección es para los coaches', 'Tu cuenta no es DT de ningún equipo. Si eres coach, pídele a la administración que te asigne como DT con el rol "Solo coach" o "Coach y jugador".', 'cuenta.html', 'Ir a Mi cuenta');
    var mk = MAGNA.marketState(), lv = MAGNA.tierRank(t.level || 'plata'), members = S().players.filter(function (p) { return p.teamId === t.id; });
    if (mk.phase >= 2) msLoad(mk);
    app.innerHTML = ''; app.style.setProperty('--tc', MAGNA.teamColor(t.id));
    // cabecera
    var hero = h('div', 'ce-hero'), hid = h('div', 'ce-id'), cw = h('div', 'ce-cr'); hid.appendChild(h('span', 'ce-tag', 'Panel del coach · Eres el DT')); cw.appendChild(M.crest(t.id, t.name, 92)); hid.appendChild(cw); var tx = h('div', 'ce-tx'); tx.appendChild(h('h1', 'x', t.name)); tx.appendChild(h('p', 'sub', 'Puedes fichar jugadores hasta el nivel ' + MAGNA.TIERS[lv][1] + '.')); var lk = h('a', 'ce-lk', 'Ver página del equipo →'); lk.href = 'equipo.html?id=' + t.id; tx.appendChild(lk); hid.appendChild(tx); hero.appendChild(hid);
    var kp = h('div', 'ce-kp'); [[fmt(t.budget || 0), 'Bucks para fichar', 'gold'], [members.length + '/4', 'Plantilla', members.length < 3 ? 'warn' : ''], [mk.phase ? mk.phase + '/5' : '—', mk.phase ? 'Fase: ' + PH[mk.phase][0] : 'Mercado cerrado', mk.phase ? 'hot' : ''], [MAGNA.TIERS[lv][1], 'Nivel de fichajes', 'lvl']].forEach(function (x) { var d = h('div', x[2] || ''); d.appendChild(h('b', null, String(x[0]))); d.appendChild(h('small', null, x[1])); kp.appendChild(d); }); hero.appendChild(kp); app.appendChild(hero);
    // avisos antes del próximo partido: titulares incompletos o caja sin dinero para sueldos
    var nx0 = S().matches.filter(function (m) { return (m.status === 'live' || (m.status === 'scheduled' && (!m.at || Date.parse(String(m.at).replace(' ', 'T') + 'Z') > Date.now() - 3 * 3600e3))) && (m.home === t.id || m.away === t.id); }).sort(function (a, c) { return String(a.at || '9').localeCompare(String(c.at || '9')); })[0];
    if (nx0) { var stc = members.filter(function (p) { return p.slot !== 'reserve'; }).length, W0 = [];
      if (stc < 3) W0.push(['⚠️ Solo tienes ' + stc + ' de 3 titulares.', 'alineacion', 'Armar alineación']);
      if (!EC || ECT !== t.id) econLoad(t); else if (!EC.err && nx0.type !== 'friendly') { var roll0 = members.reduce(function (s, p) { return s + Number((EC.pay || {})[p.id] || 0); }, 0); if (roll0 > EC.bits) W0.push(['⚠️ Tu caja (' + fmt(EC.bits) + ' Bits) no alcanza para los sueldos (' + fmt(roll0) + ').', 'economia', 'Ver economía']); }
      var nb0 = h('div', 'ce-nx' + (W0.length ? ' warn' : '')), nt0 = h('div'); nt0.appendChild(h('b', null, (nx0.status === 'live' ? '● En juego: ' : '⏰ Próximo partido: ') + 'vs ' + MAGNA.teamName(nx0.home === t.id ? nx0.away : nx0.home))); nt0.appendChild(h('small', null, (nx0.at ? M.fdt(nx0.at) : 'Fecha por definir') + (W0.length ? '' : ' · ✅ Todo listo'))); nb0.appendChild(nt0);
      W0.forEach(function (w) { var r0 = h('div', 'ce-w'); r0.appendChild(h('span', null, w[0])); var bt0 = h('button', 'btn o', w[2]); bt0.type = 'button'; bt0.onclick = function () { tab = w[1]; try { history.replaceState(null, '', '#' + tab); } catch (e) {} render(); }; r0.appendChild(bt0); nb0.appendChild(r0); });
      var fl0 = h('a', 'ce-fl', 'Ficha del partido →'); fl0.href = 'partido.html?id=' + nx0.id; nb0.appendChild(fl0); app.appendChild(nb0); }
    // pestañas
    var tb = h('div', 'tabs'); [['resumen', 'Resumen'], ['alineacion', 'Alineación'], ['plantilla', 'Plantilla'], ['mercado', 'Mercado'], ['economia', 'Economía'], ['amistosos', 'Amistosos']].forEach(function (x) { var b = h('button', x[0] === tab ? 'on' : '', x[1]); b.type = 'button'; if (x[0] === 'mercado' && mk.phase) b.appendChild(h('span', 'nb', String(mk.phase))); b.onclick = function () { go(x[0]); }; tb.appendChild(b); }); app.appendChild(tb);
    var body = h('div'); app.appendChild(body);
    if (tab === 'resumen') homeV(body, t, members, mk); else if (tab === 'alineacion') lineupV(body, t, members); else if (tab === 'plantilla') squadV(body, t, members, mk); else if (tab === 'mercado') marketV(body, t, members, mk, lv); else if (tab === 'amistosos') friendlyV(body, t); else econV(body, t, members);
  }

  function go(x) { tab = x; try { history.replaceState(null, '', '#' + tab); } catch (e) {} render(); }
  var PH = [null,
    ['Registro', 'Inscribe a los jugadores que quieres vender.'],
    ['Ofertas', 'Tienes 5 tickets para pedir negociar con jugadores en venta.'],
    ['Negociaciones', 'Chatea con los jugadores de tus tickets.'],
    ['Decisión', 'Los jugadores están eligiendo equipo.'],
    ['Finalización', 'Traspasos hechos y resumen del mercado.']];
  function until(x) { return x ? leftMs(MAGNA.mTs(x) - Date.now()) : ''; }
  function msLoad(mk) { if (MSL && Date.now() - MSL < 15000 && MSK === mk.key + mk.phase) return; MSL = Date.now(); MSK = mk.key + mk.phase;
    ACCOUNTS.coach('mk_state').then(function (d) { var j = JSON.stringify(d); if (JSON.stringify(MS) !== j) { MS = d; render(); } }).catch(function () {}); }
  function myTickets() { return MS && MS.tid ? MS.rooms.filter(function (r) { return r.team === MS.tid; }) : []; }
  // jugadores que pueden recibir tickets: en venta y de otro equipo (o libres incluidos en el mercado)
  function listed(t) { var fr = (S().mrules || {}).freeIn || []; return S().players.filter(function (p) { return p.sale && p.teamId !== t.id && (p.teamId || fr.indexOf(p.id) >= 0); }); }
  function canList(members) { var on = members.filter(function (p) { return p.sale; }).length; return members.length - on - 1 >= MAGNA.mRules().minSquad; }
  function toggleSale(p, on) { var v = price(p); if (!on) return act('coach_list', { p_player: p.id, p_price: null }, p.name + ' ya no está en venta');
    confirmIt('¿Poner en venta a ' + p.name + '?', 'Se publica al valor de la página: ' + fmt(v) + ' Bucks. Otros equipos podrán pedir negociar y él decide a dónde va. Puedes quitarlo mientras dure el registro.', 'Poner en venta', function () { act('coach_list', { p_player: p.id, p_price: v }, p.name + ' en venta'); }); }

  function stepper(mk) { var w = h('div', 'ph'); PH.slice(1).forEach(function (x, i) { var n = i + 1, d = h('div', n === mk.phase ? 'on' : n < mk.phase ? 'done' : ''); d.appendChild(h('i', null, n < mk.phase ? '✓' : String(n))); d.appendChild(h('b', null, x[0])); if (n === mk.phase && mk.ends) d.appendChild(h('small', null, 'quedan ' + until(mk.ends))); w.appendChild(d); }); return w; }

  // Resumen: lo que el coach tiene que hacer ahora.
  function homeV(b, t, members, mk) {
    var todo = [], st = members.filter(function (p) { return p.slot !== 'reserve'; }).length, onSale = members.filter(function (p) { return p.sale; }).length;
    if (mk.phase === 1) todo.push(['📋', 'Inscribe a quién quieres vender', (onSale ? onSale + ' en venta' : 'Aún no inscribes a nadie') + ' · quedan ' + until(mk.ends), 'Elegir jugadores', 'mercado']);
    if (mk.phase === 2) todo.push(['🎟️', 'Envía tus tickets', 'Te quedan ' + (5 - ((MS && MS.used) || 0)) + ' de 5 · ' + until(mk.ends), 'Ver jugadores', 'mercado']);
    if (mk.phase === 3) todo.push(['💬', 'Negocia con los jugadores', myTickets().length + ' chats · quedan ' + until(mk.ends), 'Abrir chats', 'chat']);
    if (mk.phase === 4) todo.push(['⏳', 'Los jugadores están decidiendo', 'Se sabrá en ' + until(mk.ends), 'Ver mis tickets', 'mercado']);
    if (mk.phase === 5) todo.push(['🔁', 'El mercado terminó', 'Revisa quién llegó y quién se fue.', 'Ver resumen', 'mercado']);
    if (st < 3) todo.push(['⚠️', 'Alineación incompleta', 'Tienes ' + st + ' de 3 titulares.', 'Armar alineación', 'alineacion']);
    if (!EC || ECT !== t.id) econLoad(t); else if (!EC.err) { var roll = members.reduce(function (s, p) { return s + Number((EC.pay || {})[p.id] || 0); }, 0); if (roll > EC.bits) todo.push(['🪙', 'La caja no alcanza para los sueldos', fmt(EC.bits) + ' Bits en caja, ' + fmt(roll) + ' por partido.', 'Ver economía', 'economia']); }
    b.appendChild(h('h3', 'x', 'Para hacer ahora'));
    if (!todo.length) b.appendChild(h('p', 'em', '✅ Todo al día.'));
    todo.forEach(function (x) { var r = h('div', 'td'); r.appendChild(h('span', 'td-i', x[0])); var tx = h('div', 'tx'); tx.appendChild(h('b', null, x[1])); tx.appendChild(h('small', null, x[2])); r.appendChild(tx); var bt = h('button', 'btn o', x[3]); bt.type = 'button'; bt.onclick = function () { if (x[4] === 'chat') location.href = 'negociacion.html'; else go(x[4]); }; r.appendChild(bt); b.appendChild(r); });
    b.appendChild(h('h3', 'x', 'Tu equipo'));
    if (!members.length) b.appendChild(h('p', 'em', 'Tu plantilla está vacía.'));
    var g = h('div', 'sq'); members.forEach(function (p) { var c = h('div', 'sq-c'); c.appendChild(av(p)); c.appendChild(h('b', null, p.name)); c.appendChild(h('small', null, (t.coach === p.id ? 'DT · ' : '') + (p.slot === 'reserve' ? 'Suplente' : 'Titular') + ' · ' + media(p))); if (p.sale) c.appendChild(h('em', null, 'En venta')); g.appendChild(c); }); b.appendChild(g);
    var last = S().matches.filter(function (m) { return m.status === 'finished' && (m.home === t.id || m.away === t.id) && m.hs != null && m.as != null; }).sort(function (a, c) { return String(c.ended || c.at || '').localeCompare(String(a.ended || a.at || '')); }).slice(0, 5);
    if (last.length) { b.appendChild(h('h3', 'x', 'Últimos resultados')); last.forEach(function (m) { var home = m.home === t.id, mine = home ? m.hs : m.as, their = home ? m.as : m.hs, a = h('a', 'res ' + (mine > their ? 'w' : mine < their ? 'l' : '')); a.href = 'partido.html?id=' + m.id; a.appendChild(h('i', null, mine > their ? 'V' : mine < their ? 'D' : 'E')); a.appendChild(h('b', null, 'vs ' + MAGNA.teamName(home ? m.away : m.home))); a.appendChild(h('span', null, mine + ' - ' + their)); b.appendChild(a); }); }
  }

  // ---------- economía: caja de Bits (sueldos), Bucks (fichajes) y sueldo por partido de cada jugador ----------
  var EC = null, ECT = null, ECL = false, PD = {};
  function econLoad(t) { if (ECL) return; ECL = true; ECT = t.id;
    ACCOUNTS.coach('econ_settle').then(function (n) { if (n && ACCOUNTS.pullState) return ACCOUNTS.pullState(); }).catch(function () {}).then(function () { return ACCOUNTS.coach('econ_team', { p_team: t.id }); })
      .then(function (d) { ECL = false; EC = d || { err: 'Sin datos' }; PD = {}; render(); }, function (e) { ECL = false; EC = { err: e.message || 'No se pudo cargar' }; render(); }); }
  function econV(b, t, members) {
    if (!EC || ECT !== t.id) { econLoad(t); b.appendChild(h('p', 'em', 'Cargando la economía del equipo…')); return; }
    if (EC.err) { b.appendChild(h('p', 'em', '⚠️ ' + EC.err)); var rt = h('button', 'btn', 'Reintentar'); rt.type = 'button'; rt.onclick = function () { EC = null; render(); }; b.appendChild(rt); return; }
    var pay = function (p) { return PD[p.id] != null ? PD[p.id] : Number((EC.pay || {})[p.id] || 0); }, roll = members.reduce(function (s, p) { return s + pay(p); }, 0), left = roll ? Math.floor(EC.bits / roll) : null;
    var kp = h('div', 'ec-kp');
    [['🪙', fmt(EC.bits), 'Caja del equipo', 'Bits para pagar sueldos', 'b'], ['💵', fmt(t.budget || 0), 'Bucks', 'Para fichar en el mercado', 'u'], ['📈', 'x' + String(EC.mult).replace('.', ','), 'Multiplicador', 'Más puntos de ranking = más dinero', 'm'],
     ['🧾', fmt(roll), 'Sueldos por partido', left == null ? 'Aún no pagas sueldos' : left >= 1 ? 'Te alcanza para ' + left + (left === 1 ? ' partido' : ' partidos') : '⚠️ No te alcanza para un partido', left != null && left < 1 ? 'w' : 's']].forEach(function (x) {
      var d = h('div', 'ec-c ' + x[4]); d.appendChild(h('span', 'ec-e', x[0])); d.appendChild(h('b', null, x[1])); d.appendChild(h('small', null, x[2])); d.appendChild(h('em', null, x[3])); kp.appendChild(d); });
    b.appendChild(kp);
    var inc = h('div', 'ec-in'); inc.appendChild(h('h3', 'x', 'Cuánto gana tu equipo por partido oficial'));
    var ig = h('div', 'ec-ig'); [['🏆 Victoria', EC.win], ['💪 Derrota', EC.loss]].forEach(function (x) { var d = h('div'); d.appendChild(h('b', null, x[0])); d.appendChild(h('span', null, '+' + fmt(x[1].bits) + ' Bits')); d.appendChild(h('span', 'u', '+' + fmt(x[1].bucks) + ' Bucks')); ig.appendChild(d); }); inc.appendChild(ig);
    inc.appendChild(h('p', 'em', 'Valores de liga. Torneos x1,2 · Champions x1,5 · Mundial x2. Los amistosos no pagan. Al terminar cada partido oficial entra el dinero y se paga solo el sueldo de toda la plantilla.'));
    b.appendChild(inc);
    b.appendChild(h('h3', 'x', 'Sueldo por partido'));
    b.appendChild(h('p', 'em', 'Lo que recibe cada jugador de tu plantilla en su cuenta (Bits) después de cada partido oficial, juegue o no. Máximo 1.000 por jugador. Si la caja no alcanza, se paga lo que haya.'));
    if (!members.length) b.appendChild(h('p', 'em', 'Tu plantilla está vacía.'));
    var L = h('div', 'ec-pl');
    members.forEach(function (p) { var r = h('div', 'ec-r'), v = pay(p), sv = Number((EC.pay || {})[p.id] || 0); r.appendChild(av(p)); var tx = h('div', 'tx'); tx.appendChild(h('b', null, p.name)); tx.appendChild(h('small', null, v ? fmt(v) + ' Bits por partido' : 'Sin sueldo')); r.appendChild(tx);
      var st = h('div', 'ec-st'), mi = h('button', null, '−'), inp = h('input'), pl = h('button', null, '+'); mi.type = pl.type = 'button'; inp.type = 'number'; inp.min = 0; inp.max = 1000; inp.step = 10; inp.value = v; inp.setAttribute('aria-label', 'Sueldo de ' + p.name);
      function set(x) { x = Math.max(0, Math.min(1000, Math.round(Number(x) || 0))); PD[p.id] = x; render(); }
      mi.onclick = function () { set(v - 10); }; pl.onclick = function () { set(v + 10); }; inp.onchange = function () { set(inp.value); };
      st.appendChild(mi); st.appendChild(inp); st.appendChild(pl); r.appendChild(st);
      var qk = h('div', 'ec-q'); [0, 50, 100, 200].forEach(function (n) { var q = h('button', v === n ? 'on' : null, String(n)); q.type = 'button'; q.onclick = function () { set(n); }; qk.appendChild(q); }); r.appendChild(qk);
      if (v !== sv) r.classList.add('ch'); L.appendChild(r); });
    b.appendChild(L);
    var ch = members.filter(function (p) { return PD[p.id] != null && PD[p.id] !== Number((EC.pay || {})[p.id] || 0); });
    var bar = h('div', 'lineup'); bar.appendChild(h('div', 'cnt', ch.length ? ch.length + (ch.length === 1 ? ' cambio sin guardar' : ' cambios sin guardar') : 'Todo guardado'));
    var sv2 = h('button', 'btn o', busy ? 'Guardando…' : 'Guardar sueldos'); sv2.type = 'button'; sv2.disabled = !ch.length || busy;
    sv2.onclick = function () { busy = true; render(); ch.reduce(function (pr, p) { return pr.then(function () { return ACCOUNTS.coach('coach_set_pay', { p_player: p.id, p_bits: PD[p.id] }); }); }, Promise.resolve())
      .then(function () { busy = false; toast('💰 Sueldos guardados', 'ok'); EC = null; render(); }, function (e) { busy = false; toast(e.message || 'No se pudo', 'bad'); EC = null; render(); }); };
    bar.appendChild(sv2); b.appendChild(bar);
    b.appendChild(h('h3', 'x', 'Movimientos'));
    var lg = h('div', 'ec-lg'); if (!(EC.log || []).length) lg.appendChild(h('p', 'em', 'Todavía no hay movimientos. El dinero llega cuando tu equipo juegue un partido oficial.'));
    (EC.log || []).forEach(function (x) { var r = h('div', 'ec-lr ' + x.kind); r.appendChild(h('span', 'ec-li', x.kind === 'income' ? '💰' : x.kind === 'salary' ? '🧾' : '🛠️')); var tx = h('div'); tx.appendChild(h('b', null, x.note || '')); tx.appendChild(h('small', null, new Date(x.at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))); r.appendChild(tx);
      var am = h('div', 'ec-la'); if (x.bits) am.appendChild(h('span', x.bits > 0 ? 'p' : 'n', (x.bits > 0 ? '+' : '') + fmt(x.bits) + ' Bits')); if (x.bucks) am.appendChild(h('span', 'u', (x.bucks > 0 ? '+' : '') + fmt(x.bucks) + ' Bucks')); r.appendChild(am); lg.appendChild(r); });
    b.appendChild(lg);
  }
  function lineupV(b, t, members) {
    if (!members.length) { b.appendChild(h('p', 'em', 'Tu plantilla está vacía. Ficha jugadores en la pestaña Mercado cuando el mercado esté abierto.')); return; }
    if (!draft || draft.team !== t.id) { draft = { team: t.id, s: {} }; members.forEach(function (p) { draft.s[p.id] = p.slot === 'reserve' ? 'reserve' : 'starter'; }); }
    members.forEach(function (p) { if (!draft.s[p.id]) draft.s[p.id] = 'reserve'; });
    var st = members.filter(function (p) { return draft.s[p.id] === 'starter'; }), rs = members.filter(function (p) { return draft.s[p.id] === 'reserve'; });
    // cancha horizontal: tus 3 titulares en tu mitad y la banca al lado. Tocar a un titular lo manda a la banca (y sube el suplente).
    var nxp = S().matches.filter(function (m) { return (m.status === 'scheduled' || m.status === 'live') && (m.home === t.id || m.away === t.id); }).sort(function (a, c) { return String(a.at || '9').localeCompare(String(c.at || '9')); })[0];
    var cp = h('div', 'lu'), pitch = h('div', 'lu-pitch'); ['lu-half', 'lu-mid', 'lu-ring', 'lu-box l', 'lu-box r'].forEach(function (c) { pitch.appendChild(h('i', c)); });
    pitch.appendChild(h('span', 'lu-lab', t.name)); pitch.appendChild(h('span', 'lu-rv', nxp ? 'vs ' + MAGNA.teamName(nxp.home === t.id ? nxp.away : nxp.home) : 'Rival'));
    function token(p, cls, tip) { var k = h('button', 'lu-tk ' + cls); k.type = 'button'; k.title = tip; var a0 = M.tierAv(p.name, media(p), 52, p.id); a0.setAttribute('data-nolink', ''); k.appendChild(a0); k.appendChild(h('span', 'lu-md', String(media(p)))); k.appendChild(h('b', 'lu-nm', p.name)); return k; }
    [[22, 50], [46, 24], [46, 76]].forEach(function (pos, i) { var p = st[i], k; if (p) { k = token(p, 'on', 'Mandar a ' + p.name + ' a la banca'); k.onclick = function () { draft.s[p.id] = 'reserve'; rs.forEach(function (r) { draft.s[r.id] = 'starter'; }); render(); }; }
      else { k = h('span', 'lu-tk empty'); k.appendChild(h('i', null, '+')); k.appendChild(h('b', 'lu-nm', 'Titular ' + (i + 1))); } k.style.left = pos[0] + '%'; k.style.top = pos[1] + '%'; pitch.appendChild(k); });
    cp.appendChild(pitch); var bn = h('div', 'lu-bench'); bn.appendChild(h('span', 'lu-bl', 'Banca'));
    if (rs.length) rs.forEach(function (r) { var k = token(r, 'bn', st.length < 3 ? 'Subir a ' + r.name + ' a titular' : 'Toca un titular en la cancha para cambiarlo por ' + r.name); k.onclick = function () { if (st.filter(function (x) { return x.id !== r.id; }).length < 3) { draft.s[r.id] = 'starter'; render(); } else toast('Toca en la cancha al titular que sale; ' + r.name + ' entra por él.'); }; bn.appendChild(k); });
    else { var e0 = h('span', 'lu-tk empty'); e0.appendChild(h('i', null, '+')); e0.appendChild(h('b', 'lu-nm', 'Suplente')); bn.appendChild(e0); }
    bn.appendChild(h('small', 'lu-hint', 'Toca a un titular para mandarlo a la banca; el suplente entra por él.')); cp.appendChild(bn); b.appendChild(cp);
    var g = h('div', 'grid2');
    members.forEach(function (p) { var c = h('div', 'pcard'), tp = h('div', 'tp'), tr = MAGNA.tierOf(media(p)); c.style.setProperty('--kc', tr.color); tp.appendChild(av(p)); var n = h('div'); n.appendChild(h('b', 'n', p.name)); n.appendChild(h('small', null, tr.name + (t.coach === p.id ? ' · DT' : ''))); tp.appendChild(n); var md = h('div', 'pmd'); md.appendChild(h('b', null, String(media(p)))); tp.appendChild(md); c.appendChild(tp);
      var sg = h('div', 'seg'); [['starter', 'Titular'], ['reserve', 'Suplente']].forEach(function (x) { var bt = h('button', (draft.s[p.id] === x[0] ? 'on' : '') + (x[0] === 'reserve' ? ' r' : ''), x[1]); bt.type = 'button'; bt.onclick = function () { draft.s[p.id] = x[0]; render(); }; sg.appendChild(bt); }); c.appendChild(sg); g.appendChild(c); });
    b.appendChild(g);
    var ok = st.length <= 3 && rs.length <= 1, changed = members.some(function (p) { return (p.slot === 'reserve' ? 'reserve' : 'starter') !== draft.s[p.id]; });
    var bar = h('div', 'lineup'), cn = h('div', 'cnt'); cn.innerHTML = ''; cn.appendChild(document.createTextNode('Titulares: ')); cn.appendChild(h('b', null, st.length + '/3')); cn.appendChild(document.createTextNode(' · Suplente: ')); cn.appendChild(h('b', null, rs.length + '/1')); if (!ok) cn.appendChild(h('span', null, ' · Máximo 3 titulares y 1 suplente')); bar.appendChild(cn);
    var sv = h('button', 'btn o', busy ? 'Guardando…' : 'Guardar alineación'); sv.type = 'button'; sv.disabled = !ok || !changed || busy; sv.onclick = function () { act('coach_lineup', { p_starters: st.map(function (p) { return p.id; }), p_reserve: rs[0] ? rs[0].id : null }, 'Alineación guardada'); }; bar.appendChild(sv); b.appendChild(bar);
    var nx = S().matches.filter(function (m) { return (m.status === 'scheduled' || m.status === 'live') && (m.home === t.id || m.away === t.id); }).sort(function (a, c) { return String(a.at || '9').localeCompare(String(c.at || '9')); })[0];
    if (nx) b.appendChild(h('p', 'em', 'Próximo partido: vs ' + MAGNA.teamName(nx.home === t.id ? nx.away : nx.home) + (nx.at ? ' · ' + M.fdt(nx.at) : '') + '. La alineación que guardes es la que entra cuando empiece.'));
  }

  function squadV(b, t, members, mk) {
    var R = MAGNA.mRules(), canSell = MAGNA.mCanSell(t.id), mine = members.filter(function (p) { return !MAGNA.mLoaned(p); }), inLoan = members.filter(function (p) { return MAGNA.mLoaned(p); }),
      outLoan = S().players.filter(function (p) { return MAGNA.mLoaned(p) && p.loan.from === t.id; });
    if (!members.length) b.appendChild(h('p', 'em', 'Todavía no tienes jugadores.'));
    var onSale = mine.filter(function (p) { return p.sale; }).length;
    if (mine.length) b.appendChild(h('p', 'em', (mk.phase === 1 ? 'Registro abierto (quedan ' + until(mk.ends) + '): pon en venta a quien quieras negociar. ' : 'Solo puedes poner en venta durante la fase de registro. ') + 'El precio es el valor de la página y tu equipo debe quedarse con mínimo ' + R.minSquad + ' jugadores.' + (R.fee ? ' De cada venta el mercado se queda con el ' + R.fee + ' %.' : '')));
    function row(p, note) { var dt = t.coach === p.id, loanIn = MAGNA.mLoaned(p), deal = MAGNA.mDeal(p.id), r = h('div', 'row' + (p.sale ? ' onsale' : '')); r.style.setProperty('--kc', MAGNA.tierOf(media(p)).color); r.appendChild(av(p)); var tx = h('div', 'tx'); tx.appendChild(h('b', null, p.name + (dt ? ' (DT)' : ''))); tx.appendChild(h('small', null, (note || (p.slot === 'reserve' ? 'Suplente' : 'Titular')) + ' · media ' + media(p) + ' · ' + MAGNA.tierOf(media(p)).name + ' · ' + MAGNA.roleName(p))); r.appendChild(tx);
      r.appendChild(h('span', 'price', 'Valor ' + fmt(price(p)))); if (p.sale) r.appendChild(h('span', 'price sale', 'En venta · ' + fmt(p.sale)));
      var a = h('div', 'act');
      if (deal) a.appendChild(h('span', 'wt', 'Se va a ' + MAGNA.teamName(deal.to) + ': espera su respuesta'));
      else if (loanIn) a.appendChild(h('span', 'wt', 'Prestado por ' + MAGNA.teamName(p.loan.from) + ' · vuelve en ' + MAGNA.mLoanLeft(p) + (MAGNA.mLoanLeft(p) === 1 ? ' partido' : ' partidos')));
      else if (!dt) {
        if (mk.phase === 1) { var sl = h('button', 'btn' + (p.sale ? '' : ' o'), p.sale ? 'Quitar de la venta' : 'Poner en venta'); sl.type = 'button'; sl.disabled = busy || (!p.sale && !canList(members)); sl.title = !p.sale && !canList(members) ? 'Tu equipo quedaría con menos de ' + R.minSquad : ''; sl.onclick = function () { toggleSale(p, !p.sale); }; a.appendChild(sl); }
        var rl = h('button', 'btn d', 'Liberar (+' + fmt(Math.floor(price(p) / 2)) + ')'); rl.type = 'button'; rl.disabled = !mk.open || busy || !canSell; rl.title = !mk.open ? 'El mercado está cerrado' : !canSell ? 'Estás en el mínimo de ' + R.minSquad + ' jugadores' : 'Queda como agente libre y recuperas la mitad de su valor';
        rl.onclick = function () { confirmIt('¿Liberar a ' + p.name + '?', 'Queda como agente libre y tu equipo recupera ' + fmt(Math.floor(price(p) / 2)) + ' Bucks (la mitad de su valor).', 'Liberar', function () { act('coach_release', { p_player: p.id }, function (v) { return p.name + ' liberado · +' + fmt(v) + ' Bucks'; }); }); }; a.appendChild(rl); }
      if (!loanIn && p.teamId === t.id) { var dz = h('button', 'btn', p.num ? 'Dorsal ' + p.num : 'Dorsal'); dz.type = 'button'; dz.disabled = busy; dz.title = 'El número de su camiseta en el casillero';
        dz.onclick = function () { ask('Dorsal de ' + p.name, 'Elige el número de su camiseta (del 1 al 99). Se ve en el casillero de tu equipo y no puede repetirse dentro de tu plantilla.' + (p.num ? ' Ahora lleva el ' + p.num + '.' : ''), p.num || '', function (v) { if (v > 99) { toast('El dorsal va del 1 al 99', 'bad'); return; } act('coach_set_dorsal', { p_player: p.id, p_num: v }, p.name + ' ahora lleva el ' + v); }, 'Guardar dorsal'); }; a.appendChild(dz);
        if (p.num) { var dq = h('button', 'btn', 'Quitar dorsal'); dq.type = 'button'; dq.disabled = busy; dq.onclick = function () { act('coach_set_dorsal', { p_player: p.id, p_num: null }, 'Dorsal de ' + p.name + ' quitado: vuelve al automático'); }; a.appendChild(dq); } }
      r.appendChild(a); return r; }
    mine.forEach(function (p) { b.appendChild(row(p)); });
    if (inLoan.length) { b.appendChild(h('h3', 'x', 'Llegaron a préstamo')); inLoan.forEach(function (p) { b.appendChild(row(p)); }); }
    if (outLoan.length) { b.appendChild(h('h3', 'x', 'Prestados a otros equipos')); outLoan.forEach(function (p) { var r = row(p, 'En ' + MAGNA.teamName(p.teamId)); b.appendChild(r); }); }
    var coach = by(S().players, t.coach); if (coach && MAGNA.roleOf(coach) === 'coach') b.appendChild(h('p', 'em', 'Cuerpo técnico: ' + coach.name + ' (Solo coach).'));
  }

  var FH = {}, FHQ = {};
  function fichaBtn(p, r) { var x = h('button', 'btn', '📋 Ficha'); x.type = 'button'; x.onclick = function () { var old = r.nextSibling; if (old && old.className === 'fh-wrap') { old.remove(); return; } var w = h('div', 'fh-wrap'); w.appendChild(h('p', 'fh-none', 'Cargando…')); r.parentNode.insertBefore(w, r.nextSibling);
      var show = function () { w.innerHTML = ''; w.appendChild(window.FICHA.card(FH[p.id])); }; if (p.id in FH) return show(); window.FICHA.load([p.id]).then(function (d) { FH[p.id] = d[String(p.id)] || null; show(); }, function () { w.innerHTML = ''; w.appendChild(h('p', 'fh-none', 'No se pudo cargar.')); }); }; return x; }
  function prow(p, sub) { var r = h('div', 'row'); r.style.setProperty('--kc', MAGNA.tierOf(media(p)).color); r.appendChild(av(p)); var tx = h('div', 'tx'); tx.appendChild(h('b', null, p.name)); tx.appendChild(h('small', null, sub || (p.teamId ? MAGNA.teamName(p.teamId) : 'Agente libre') + ' · media ' + media(p) + ' · ' + MAGNA.roleName(p))); r.appendChild(tx); return r; }
  // Los 5 tickets del equipo, como boletos: los usados muestran al jugador; los libres esperan.
  function wallet(mk, mineT) { var w = h('div', 'tks'); for (var i = 0; i < 5; i++) { var k = mineT[i], p = k && by(S().players, k.player), c = h(p && mk.phase === 3 ? 'a' : 'div', 'tk' + (p ? ' used' : '')); if (p && mk.phase === 3) c.href = 'negociacion.html';
      var m = h('div', 'tk-m'); m.appendChild(h('small', null, 'Magna Arena · Ticket de fichaje')); m.appendChild(h('b', null, p ? p.name : mk.phase === 2 ? 'Libre' : 'Sin usar'));
      m.appendChild(h('span', null, p ? (p.teamId ? MAGNA.teamName(p.teamId) : 'Agente libre') + (p.sale ? ' · ' + fmt(p.sale) + ' Bucks' : '') : mk.phase === 2 ? 'Elige un jugador en venta' : 'No se envió a tiempo')); c.appendChild(m);
      var st = h('div', 'tk-s'); st.appendChild(h('b', null, '0' + (i + 1))); st.appendChild(h('small', null, !p ? (mk.phase === 2 ? 'Libre' : '—') : mk.phase === 3 ? 'Chatear' : mk.phase === 4 ? 'Decidiendo' : 'Enviado')); c.appendChild(st); w.appendChild(c); } return w; }
  function sendTicket(p) { confirmIt('¿Enviar ticket por ' + p.name + '?', 'Gastas 1 de tus 5 tickets y podrás chatear con él en la fase de negociaciones. Si te elige, pagas ' + fmt(p.sale) + ' Bucks. El ticket no se puede recuperar.', 'Enviar ticket', function () { MSL = 0; act('coach_ticket', { p_player: p.id }, function (n) { return 'Ticket enviado · te quedan ' + n; }); }); }
  function marketV(b, t, members, mk, lv) {
    if (!mk.phase) { b.appendChild(h('p', 'em', mk.open ? 'El registro terminó. Las compras directas ya no existen: el mercado ahora funciona por fases.' : 'El mercado está cerrado. Cuando la administración lo abra tendrá 5 fases.')); }
    b.appendChild(stepper(mk));
    if (!mk.phase) { PH.slice(1).forEach(function (x, i) { b.appendChild(h('p', 'em', (i + 1) + '. ' + x[0] + ': ' + x[1])); }); summaryV(b, mk); return; }
    b.appendChild(h('p', 'em', PH[mk.phase][1]));
    if (mk.phase === 1) { members.forEach(function (p) { var r = prow(p, 'Valor ' + fmt(price(p)) + ' Bucks'), a = h('div', 'act');
        if (p.id === t.coach) a.appendChild(h('span', 'wt', 'El DT no se vende'));
        else { var x = h('button', 'btn' + (p.sale ? '' : ' o'), p.sale ? '✓ En venta · quitar' : 'Poner en venta'); x.type = 'button'; x.disabled = busy || (!p.sale && !canList(members)); x.onclick = function () { toggleSale(p, !p.sale); }; a.appendChild(x); }
        r.appendChild(a); b.appendChild(r); });
      if (!canList(members)) b.appendChild(h('p', 'em', 'No puedes inscribir más: tu equipo debe quedarse con mínimo ' + MAGNA.mRules().minSquad + ' jugadores.')); return; }
    if (mk.phase === 5) return summaryV(b, mk);
    var mineT = myTickets(), sent = {}; mineT.forEach(function (r) { sent[r.player] = 1; });
    var used = (MS && MS.used) || 0;
    b.appendChild(h('h3', 'x', 'Mis tickets · ' + mineT.length + ' de 5 usados')); b.appendChild(wallet(mk, mineT));
    if (mk.phase !== 2) return;
    b.appendChild(h('h3', 'x', 'Jugadores en venta'));
    var q = h('input', 'search'); q.placeholder = 'Buscar jugador o equipo…'; q.value = mq0.q; b.appendChild(q); var box = h('div'); b.appendChild(box);
    var all = listed(t), full = members.length >= 4 && !members.some(function (p) { return p.sale; }), cash = (t.budget || 0) + members.reduce(function (s, p) { return s + (p.sale || 0); }, 0);
    function draw() { box.innerHTML = ''; var k = q.value.trim().toLowerCase(), l = all.filter(function (p) { return !sent[p.id] && (!k || (p.name + ' ' + (p.teamId ? MAGNA.teamName(p.teamId) : 'libre')).toLowerCase().indexOf(k) >= 0); });
      if (!l.length) box.appendChild(h('p', 'em', all.length ? 'No hay más jugadores con esa búsqueda.' : 'Ningún equipo puso jugadores en venta.'));
      l.forEach(function (p) { var r = prow(p), a = h('div', 'act'), why = used >= 5 ? 'Sin tickets' : full ? 'Plantilla llena' : (MAGNA.mIsLegend(p) ? lv < 3 : MAGNA.tierOf(media(p)).rank > lv) ? 'Fuera de tu nivel' : cash < p.sale ? 'No te alcanza' : ''; r.appendChild(h('span', 'price sale', fmt(p.sale) + ' Bucks'));
        var x = h('button', 'btn o', why || 'Enviar ticket'); x.type = 'button'; x.disabled = busy || !!why; x.onclick = function () { sendTicket(p); }; if (window.FICHA) a.appendChild(fichaBtn(p, r)); a.appendChild(x); r.appendChild(a); box.appendChild(r); }); }
    q.oninput = function () { mq0.q = q.value; draw(); }; draw();
  }
  function summaryV(b, mk) { if (!mk.summary.length) { if (mk.phase === 5) b.appendChild(h('p', 'em', 'No hubo traspasos.')); return; } b.appendChild(h('h3', 'x', 'Resumen del último mercado')); mk.summary.forEach(function (x) { var r = h('div', 'row'), tx = h('div', 'tx'); tx.appendChild(h('b', null, x.player)); tx.appendChild(h('small', null, (x.from || 'Agente libre') + ' → ' + x.to)); r.appendChild(tx); r.appendChild(h('span', 'price', fmt(x.price) + ' Bucks')); b.appendChild(r); }); }

  // Proponer un amistoso al administrador.
  function friendlyV(b, t) {
    var reqs = (S().friendlyReqs || []).filter(function (r) { return r.from === t.id || r.rival === t.id; }).slice().reverse(), pend = reqs.filter(function (r) { return r.from === t.id && r.status === 'pending'; }).length;
    var card = h('div', 'fq'); card.appendChild(h('h3', 'x', 'Proponer un amistoso')); card.appendChild(h('p', 'em', 'Elige el rival y, si quieres, una fecha. La propuesta le llega al administrador, que la aprueba y programa el partido. Cada amistoso da 5.000 pts de ranking a los dos equipos.'));
    var f = h('div', 'fq-f'), l1 = h('label', null, 'Rival'), rs = h('select'); S().teams.filter(function (x) { return x.id !== t.id; }).sort(function (a, c) { return a.name.localeCompare(c.name); }).forEach(function (x) { var o = h('option', null, x.name); o.value = x.id; rs.appendChild(o); }); l1.appendChild(rs);
    var l2 = h('label', null, 'Fecha y hora (opcional)'), dt = h('input'); dt.type = 'datetime-local'; l2.appendChild(dt);
    var l3 = h('label', 'w', 'Mensaje para el administrador (opcional)'), nt = h('textarea'); nt.rows = 2; nt.maxLength = 200; nt.placeholder = 'Ej.: Podemos jugar el sábado en la tarde.'; l3.appendChild(nt);
    f.appendChild(l1); f.appendChild(l2); f.appendChild(l3); card.appendChild(f);
    var go = h('button', 'btn o', busy ? 'Enviando…' : 'Enviar propuesta'); go.type = 'button'; go.disabled = busy || !rs.options.length || pend >= 3;
    if (pend >= 3) card.appendChild(h('p', 'em', 'Tienes 3 propuestas pendientes. Espera a que el administrador responda.'));
    go.onclick = function () { var at = null; if (dt.value) { var d = new Date(dt.value); if (isNaN(d)) return toast('Fecha no válida', 'bad'); if (d < new Date()) return toast('La fecha debe ser en el futuro', 'bad'); at = d.toISOString().slice(0, 19).replace('T', ' '); }
      var rv = by(S().teams, Number(rs.value)); act('coach_friendly_request', { p_rival: Number(rs.value), p_at: at, p_note: nt.value.trim() || null }, 'Propuesta enviada: ' + t.name + ' vs ' + (rv ? rv.name : 'rival')); };
    card.appendChild(go); b.appendChild(card);
    var ST = { pending: ['Pendiente', 'pending'], approved: ['Aprobado', 'ok'], rejected: ['Rechazado', 'no'], cancelled: ['Cancelado', 'no'] };
    b.appendChild(h('h3', 'x', 'Propuestas'));
    if (!reqs.length) b.appendChild(h('p', 'em', 'Todavía no hay propuestas de amistoso con tu equipo.'));
    reqs.slice(0, 20).forEach(function (r) { var mine = r.from === t.id, other = mine ? r.rival : r.from, row = h('div', 'row'); var tx = h('div', 'tx');
      tx.appendChild(h('b', null, (mine ? 'Contra ' : 'Te propone ') + MAGNA.teamName(other)));
      var m = r.match ? by(S().matches, r.match) : null, when = m && m.at ? m.at : r.at;
      tx.appendChild(h('small', null, (when ? M.fdt(when) : 'Sin fecha') + (r.note ? ' · “' + r.note + '”' : '') + (r.status === 'rejected' && r.reason ? ' · Motivo: ' + r.reason : '')));
      row.appendChild(tx); var a = h('div', 'act'), sc = ST[r.status] || [r.status, '']; a.appendChild(h('span', 'st ' + sc[1], sc[0]));
      if (mine && r.status === 'pending') { var c = h('button', 'btn d', 'Cancelar'); c.type = 'button'; c.disabled = busy; c.onclick = function () { act('coach_friendly_cancel', { p_req: r.id }, 'Propuesta cancelada'); }; a.appendChild(c); }
      row.appendChild(a); b.appendChild(row); });
    var up = S().matches.filter(function (m) { return m.type === 'friendly' && m.status !== 'cancelled' && m.status !== 'finished' && (m.home === t.id || m.away === t.id); });
    if (up.length) { b.appendChild(h('h3', 'x', 'Amistosos programados')); up.forEach(function (m) { var row = h('div', 'row'), tx = h('div', 'tx'); tx.appendChild(h('b', null, MAGNA.teamName(m.home) + ' vs ' + MAGNA.teamName(m.away))); tx.appendChild(h('small', null, (m.at ? M.fdt(m.at) : 'Fecha por confirmar') + (m.status === 'live' ? ' · En vivo' : ''))); row.appendChild(tx); b.appendChild(row); }); }
  }

  function boot() { if (!window.ACCOUNTS) return setTimeout(boot, 50); ACCOUNTS.me().then(function (a) { me = a; render(); tickIfDue(); }, function () { me = null; render(); }); }
  // Si algo del mercado ya venció (subasta, trato sin respuesta, préstamo cumplido), se procesa al entrar.
  var lastTick = 0; function tickIfDue() { if (!me) return; var k = MAGNA.marketState(); if (!(k.phased && k.phase > k.tick) && !(MAGNA.mDue && MAGNA.mDue()) || Date.now() - lastTick < 60000) return; lastTick = Date.now(); ACCOUNTS.coach('market_tick').then(function (ch) { if (ch) return ACCOUNTS.pullState(); }).catch(function () {}); }
  window.addEventListener('magna:update', function () { render(); tickIfDue(); });
  // cuenta atrás y cambios de fase (sin redibujar mientras escribes)
  setInterval(function () { if (me && myTeam() && (tab === 'resumen' || tab === 'mercado') && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '') && !document.querySelector('.ov')) { render(); tickIfDue(); } }, 30000);
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
})();
