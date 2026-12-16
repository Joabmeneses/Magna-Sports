'use strict';
// Panel del coach: alineación, plantilla, mercado (fichar, liberar, ofertas). Todo lo valida la base de datos.
(function () {
  var h = M.h, app = document.getElementById('app'), me = null, tab = 'alineacion', draft = null, busy = false, mq0 = { q: '', only: true };
  try { var hs = location.hash.slice(1); if (/^(alineacion|plantilla|mercado|ofertas|amistosos|economia)$/.test(hs)) tab = hs; } catch (e) {}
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
  // Préstamo: cuántos partidos y cuánto paga.
  function askLoan(p, tm, cb) { var ov = h('div', 'ov'), d = h('div', 'dlg'); ov.appendChild(d); d.appendChild(h('h3', 'x', 'Pedir a préstamo a ' + p.name));
    d.appendChild(h('p', 'em', 'Juega para ti los partidos oficiales que elijas y después vuelve solo a ' + (tm ? tm.name : 'su equipo') + '. Cuenta como uno de tus fichajes de la ventana y ocupa un cupo en las dos plantillas mientras dure.'));
    var l1 = h('label', 'dlg-l', 'Partidos oficiales (1 a 20)'), m = h('input'); m.type = 'number'; m.min = 1; m.max = 20; m.value = 3; l1.appendChild(m); d.appendChild(l1);
    var l2 = h('label', 'dlg-l', 'Bucks que pagas por el préstamo'), a = h('input'); a.type = 'number'; a.min = 0; a.value = Math.round(price(p) * 0.2); l2.appendChild(a); d.appendChild(l2);
    var er = h('p', 'dlg-er'); d.appendChild(er);
    var r = h('div', 'r'), no = h('button', 'btn', 'Cancelar'), go = h('button', 'btn o', 'Pedir préstamo'); no.onclick = function () { ov.remove(); };
    go.onclick = function () { var mv = Math.floor(Number(m.value)), av0 = Math.floor(Number(a.value)); if (!(mv >= 1 && mv <= 20)) { er.textContent = 'Elige de 1 a 20 partidos.'; return; } if (!(av0 >= 0)) { er.textContent = 'Escribe 0 o más Bucks.'; return; } ov.remove(); cb(mv, av0); };
    r.appendChild(no); r.appendChild(go); d.appendChild(r); ov.onclick = function (e) { if (e.target === ov) ov.remove(); }; document.body.appendChild(ov); m.focus(); }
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
    var offers = (S().offers || []).filter(function (o) { return o.buyer === t.id || o.seller === t.id; }), inbox = offers.filter(function (o) { return alive(o) && ((o.seller === t.id && o.status === 'pending') || (o.buyer === t.id && o.status === 'countered')); }), resv = reserved(t.id);
    app.innerHTML = ''; app.style.setProperty('--tc', MAGNA.teamColor(t.id));
    // cabecera
    var hero = h('div', 'ce-hero'), hid = h('div', 'ce-id'), cw = h('div', 'ce-cr'); hid.appendChild(h('span', 'ce-tag', 'Panel del coach · Eres el DT')); cw.appendChild(M.crest(t.id, t.name, 92)); hid.appendChild(cw); var tx = h('div', 'ce-tx'); tx.appendChild(h('h1', 'x', t.name)); tx.appendChild(h('p', 'sub', 'Puedes fichar jugadores hasta el nivel ' + MAGNA.TIERS[lv][1] + '.')); var lk = h('a', 'ce-lk', 'Ver página del equipo →'); lk.href = 'equipo.html?id=' + t.id; tx.appendChild(lk); hid.appendChild(tx); hero.appendChild(hid);
    var kp = h('div', 'ce-kp'); [[fmt(freeB(t)), resv ? 'Bucks libres · ' + fmt(resv) + ' apartados' : 'Bucks para fichar', 'gold'], [MAGNA.mSquad(t.id) + '/4', 'Plantilla', members.length < 3 ? 'warn' : ''], [inbox.length, inbox.length === 1 ? 'Oferta por responder' : 'Ofertas por responder', inbox.length ? 'hot' : ''], (function () { var mx = MAGNA.mRules().maxSigns; return mx > 0 ? [MAGNA.mSigns(t.id) + '/' + mx, 'Fichajes de esta ventana', MAGNA.mSigns(t.id) >= mx ? 'warn' : 'lvl'] : [MAGNA.TIERS[lv][1], 'Nivel de fichajes', 'lvl']; })()].forEach(function (x) { var d = h('div', x[2] || ''); d.appendChild(h('b', null, String(x[0]))); d.appendChild(h('small', null, x[1])); kp.appendChild(d); }); hero.appendChild(kp); app.appendChild(hero);
    var mb = h('div', 'mk' + (mk.open ? ' on' : '')); mb.appendChild(h('i')); var mt = h('span'); mt.appendChild(h('b', null, mk.open ? 'Mercado abierto' : mk.scheduled ? 'Mercado programado' : 'Mercado cerrado')); mt.appendChild(document.createTextNode(mk.open ? ' · Puedes fichar, comprar, vender y hacer ofertas' + (mk.closes ? ' hasta el ' + M.fdt(mk.closes) : '') + '.' : mk.scheduled ? ' · Abre el ' + M.fdt(mk.opens) + '. Ya puedes poner jugadores en venta.' : ' · Puedes armar tu alineación; los fichajes se habilitan cuando la administración abra el mercado.')); mb.appendChild(mt); app.appendChild(mb);
    // avisos antes del próximo partido: titulares incompletos o caja sin dinero para sueldos
    var nx0 = S().matches.filter(function (m) { return (m.status === 'live' || (m.status === 'scheduled' && (!m.at || Date.parse(String(m.at).replace(' ', 'T') + 'Z') > Date.now() - 3 * 3600e3))) && (m.home === t.id || m.away === t.id); }).sort(function (a, c) { return String(a.at || '9').localeCompare(String(c.at || '9')); })[0];
    if (nx0) { var stc = members.filter(function (p) { return p.slot !== 'reserve'; }).length, W0 = [];
      if (stc < 3) W0.push(['⚠️ Solo tienes ' + stc + ' de 3 titulares.', 'alineacion', 'Armar alineación']);
      if (!EC || ECT !== t.id) econLoad(t); else if (!EC.err && nx0.type !== 'friendly') { var roll0 = members.reduce(function (s, p) { return s + Number((EC.pay || {})[p.id] || 0); }, 0); if (roll0 > EC.bits) W0.push(['⚠️ Tu caja (' + fmt(EC.bits) + ' Bits) no alcanza para los sueldos (' + fmt(roll0) + ').', 'economia', 'Ver economía']); }
      var nb0 = h('div', 'ce-nx' + (W0.length ? ' warn' : '')), nt0 = h('div'); nt0.appendChild(h('b', null, (nx0.status === 'live' ? '● En juego: ' : '⏰ Próximo partido: ') + 'vs ' + MAGNA.teamName(nx0.home === t.id ? nx0.away : nx0.home))); nt0.appendChild(h('small', null, (nx0.at ? M.fdt(nx0.at) : 'Fecha por definir') + (W0.length ? '' : ' · ✅ Todo listo'))); nb0.appendChild(nt0);
      W0.forEach(function (w) { var r0 = h('div', 'ce-w'); r0.appendChild(h('span', null, w[0])); var bt0 = h('button', 'btn o', w[2]); bt0.type = 'button'; bt0.onclick = function () { tab = w[1]; try { history.replaceState(null, '', '#' + tab); } catch (e) {} render(); }; r0.appendChild(bt0); nb0.appendChild(r0); });
      var fl0 = h('a', 'ce-fl', 'Ficha del partido →'); fl0.href = 'partido.html?id=' + nx0.id; nb0.appendChild(fl0); app.appendChild(nb0); }
    // pestañas
    var tb = h('div', 'tabs'); [['alineacion', 'Alineación'], ['economia', 'Economía'], ['plantilla', 'Plantilla'], ['mercado', 'Mercado'], ['ofertas', 'Ofertas'], ['amistosos', 'Amistosos']].forEach(function (x) { var b = h('button', x[0] === tab ? 'on' : '', x[1]); b.type = 'button'; if (x[0] === 'ofertas' && inbox.length) b.appendChild(h('span', 'nb', String(inbox.length))); b.onclick = function () { tab = x[0]; try { history.replaceState(null, '', '#' + tab); } catch (e) {} render(); }; tb.appendChild(b); }); app.appendChild(tb);
    var body = h('div'); app.appendChild(body);
    if (tab === 'alineacion') lineupV(body, t, members); else if (tab === 'plantilla') squadV(body, t, members, mk); else if (tab === 'mercado') marketV(body, t, members, mk, lv); else if (tab === 'amistosos') friendlyV(body, t); else if (tab === 'economia') econV(body, t, members); else offersV(body, t, offers);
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
    if (mine.length) b.appendChild(h('p', 'em', canSell ? 'Pon en venta a un jugador con el precio que quieras: el primer coach que lo pague se lo lleva. Cada jugador tiene además una cláusula (' + String(R.clauseX).replace('.', ',') + ' veces su valor): si otro equipo la paga, se va aunque no quieras.' + (onSale ? ' Tienes ' + onSale + ' en venta.' : '') + (R.fee ? ' En cada venta el mercado se queda con el ' + R.fee + ' %.' : '')
      : 'Tu plantilla está en el mínimo (' + R.minSquad + ' jugadores): no puedes vender, liberar ni prestar a nadie, y tampoco pueden pagar sus cláusulas. Ficha primero para poder vender.'));
    function row(p, note) { var dt = t.coach === p.id, loanIn = MAGNA.mLoaned(p), deal = MAGNA.mDeal(p.id), r = h('div', 'row' + (p.sale ? ' onsale' : '')); r.style.setProperty('--kc', MAGNA.tierOf(media(p)).color); r.appendChild(av(p)); var tx = h('div', 'tx'); tx.appendChild(h('b', null, p.name + (dt ? ' (DT)' : ''))); tx.appendChild(h('small', null, (note || (p.slot === 'reserve' ? 'Suplente' : 'Titular')) + ' · media ' + media(p) + ' · ' + MAGNA.tierOf(media(p)).name + ' · ' + MAGNA.roleName(p))); r.appendChild(tx);
      r.appendChild(h('span', 'price', 'Valor ' + fmt(price(p)))); if (!dt && !loanIn) r.appendChild(h('span', 'price', 'Cláusula ' + fmt(MAGNA.mClause(p)))); if (p.sale) r.appendChild(h('span', 'price sale', 'En venta · ' + fmt(p.sale)));
      var a = h('div', 'act');
      if (deal) a.appendChild(h('span', 'wt', 'Se va a ' + MAGNA.teamName(deal.to) + ': espera su respuesta'));
      else if (loanIn) a.appendChild(h('span', 'wt', 'Prestado por ' + MAGNA.teamName(p.loan.from) + ' · vuelve en ' + MAGNA.mLoanLeft(p) + (MAGNA.mLoanLeft(p) === 1 ? ' partido' : ' partidos')));
      else if (!dt) {
        if (p.sale) { var ch = h('button', 'btn', 'Cambiar precio'), un = h('button', 'btn', 'Quitar de la venta'); ch.type = un.type = 'button'; ch.disabled = un.disabled = busy;
          ch.onclick = function () { ask('Precio de ' + p.name, 'Su valor es ' + fmt(price(p)) + ' Bucks. Ahora está en venta por ' + fmt(p.sale) + '.', p.sale, function (v) { act('coach_list', { p_player: p.id, p_price: v }, p.name + ' en venta por ' + fmt(v) + ' Bucks'); }, 'Guardar precio'); };
          un.onclick = function () { act('coach_list', { p_player: p.id, p_price: null }, p.name + ' ya no está en venta'); }; a.appendChild(ch); a.appendChild(un); }
        else { var sl = h('button', 'btn', 'Poner en venta'); sl.type = 'button'; sl.disabled = busy || !canSell; sl.title = canSell ? '' : 'Estás en el mínimo de ' + R.minSquad + ' jugadores'; sl.onclick = function () { ask('Poner en venta a ' + p.name, 'Su valor es ' + fmt(price(p)) + ' Bucks. Elige el precio: el primer coach que lo pague se lo lleva, sin esperar tu respuesta.' + (R.fee ? ' Recibes el precio menos el ' + R.fee + ' % de comisión.' : ''), price(p), function (v) { act('coach_list', { p_player: p.id, p_price: v }, p.name + ' en venta por ' + fmt(v) + ' Bucks'); }, 'Poner en venta'); }; a.appendChild(sl); }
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

  function marketV(b, t, members, mk, lv) {
    var R = MAGNA.mRules(), sq = MAGNA.mSquad(t.id), full = sq >= 4, free = freeB(t), resv = reserved(t.id), signs = MAGNA.mSigns(t.id), capped = R.maxSigns > 0 && signs >= R.maxSigns;
    var sum = h('div', 'mk-sum'); [[fmt(free), 'Bucks libres', 'l'], [fmt(resv), 'Apartados en ofertas y pujas'], [(4 - sq) + '', full ? 'Plantilla llena' : 'Cupos libres', full ? 'w' : ''], R.maxSigns > 0 ? [signs + '/' + R.maxSigns, 'Fichajes de esta ventana', capped ? 'w' : ''] : [MAGNA.TIERS[lv][1], 'Tu nivel máximo']].forEach(function (x) { var d = h('div', x[2] || ''); d.appendChild(h('b', null, x[0])); d.appendChild(h('small', null, x[1])); sum.appendChild(d); }); b.appendChild(sum);
    if (!mk.open) b.appendChild(h('p', 'em', (mk.scheduled ? 'El mercado abre el ' + M.fdt(mk.opens) + '. Mientras tanto' : 'El mercado está cerrado:') + ' puedes hojear el catálogo, pero no fichar, pujar, comprar ni ofertar.'));
    else if (full) b.appendChild(h('p', 'em', 'Tu plantilla está llena (4). Vende, libera o presta a alguien para poder fichar.'));
    else if (capped) b.appendChild(h('p', 'em', 'Ya hiciste tus ' + R.maxSigns + ' fichajes de esta ventana. Podrás fichar de nuevo cuando vuelva a abrir el mercado.'));
    var guide = h('a', 'ce-lk', '¿Cómo funciona el mercado? Lee la guía →'); guide.href = 'guia-mercado.html'; b.appendChild(guide);
    var bar = h('div', 'bar'), q = h('input', 'search'); q.placeholder = 'Buscar jugador o equipo en el catálogo…'; q.value = mq0.q; bar.appendChild(q); var mine = h('label', 'tg'), cb = h('input'); cb.type = 'checkbox'; cb.checked = mq0.only; mine.appendChild(cb); mine.appendChild(document.createTextNode(' Solo los que puedo fichar')); bar.appendChild(mine); b.appendChild(bar);
    var box = h('div'); b.appendChild(box);
    var blocked = !mk.open || full || capped || busy;
    function myOffer(p) { return (S().offers || []).filter(function (o) { return o.player === p.id && o.buyer === t.id && alive(o); })[0]; }
    var hasLegend = S().players.some(function (q) { return q.teamId === t.id && MAGNA.mIsLegend(q); }) || (S().deals || []).some(function (d) { return d.status === 'awaiting' && d.to === t.id && MAGNA.mIsLegend(by(S().players, d.player)); });
    function okFor(p) { return MAGNA.mIsLegend(p) ? lv >= 3 : MAGNA.tierOf(media(p)).rank <= lv; }
    function lockTxt(p) { return MAGNA.mIsLegend(p) ? (lv < 3 ? 'Solo equipos de nivel Élite' : 'Ya tienes una leyenda') : 'Tu equipo ficha hasta ' + MAGNA.TIERS[lv][1]; }
    function btn(label, cls, dis, tip, fn) { var x = h('button', 'lb-b' + (cls ? ' ' + cls : ''), label); x.type = 'button'; x.disabled = !!dis; if (tip) x.title = tip; x.onclick = fn; return x; }
    function why(cost, skip) { return !mk.open ? 'Mercado cerrado' : full ? 'Plantilla llena' : capped ? 'Ya hiciste tus fichajes de esta ventana' : cost != null && freeB(t, skip) < cost ? 'No te alcanzan los Bucks libres' : ''; }
    function toOffers() { tab = 'ofertas'; try { history.replaceState(null, '', '#ofertas'); } catch (e) {} render(); }
    function offerAct(a, p, tm) { var mo = myOffer(p);
      if (mo) { a.appendChild(h('span', 'lb-w' + (mo.status === 'countered' ? ' c' : ''), mo.status === 'countered' ? 'Te piden ' + fmt(mo.counter) : (mo.kind === 'loan' ? 'Pediste préstamo · ' : 'Ofertaste ') + fmt(mo.amount))); a.appendChild(btn('Ver oferta', '', false, '', toOffers)); return; }
      var sellOk = MAGNA.mCanSell(p.teamId);
      if (!sellOk) { a.appendChild(h('span', 'lb-w', (tm ? tm.name : 'Su equipo') + ' está en el mínimo de ' + R.minSquad)); return; }
      a.appendChild(btn('Ofertar', '', blocked || free < 1, why(), function () { ask('Oferta por ' + p.name, 'Su valor es ' + fmt(price(p)) + ' y su cláusula ' + fmt(MAGNA.mClause(p)) + ' Bucks' + (p.sale ? '. ' + (tm ? tm.name : 'Su equipo') + ' lo vende por ' + fmt(p.sale) : '') + '. Tienes ' + fmt(free) + ' Bucks libres. La oferta aparta esos Bucks y vence en ' + R.offerH + ' h; ' + (tm ? tm.name : 'el otro equipo') + ' la acepta, la rechaza o pide más.', Math.min(p.sale || price(p), free), function (v) { act('coach_offer', { p_player: p.id, p_amount: v }, 'Oferta enviada a ' + (tm ? tm.name : 'su equipo')); }); }));
      a.appendChild(btn('Préstamo', '', blocked, why(), function () { askLoan(p, tm, function (n, v) { act('coach_offer', { p_player: p.id, p_amount: v, p_kind: 'loan', p_matches: n }, 'Pediste a ' + p.name + ' a préstamo'); }); }));
      var cl = MAGNA.mClause(p); a.appendChild(btn('Cláusula ' + fmt(cl), 'g', blocked || freeB(t, p.id) < cl, why(cl, p.id), function () { confirmIt('¿Pagar la cláusula de ' + p.name + '?', 'Pagas ' + fmt(cl) + ' Bucks a ' + (tm ? tm.name : 'su equipo') + ' y se viene a tu equipo aunque su coach no quiera.' + (R.consent ? ' Si tiene cuenta, el jugador tiene ' + R.consentH + ' h para aceptar; si dice que no, te devolvemos todo.' : ''), 'Pagar cláusula', function () { act('coach_clause', { p_player: p.id }, function (v) { return 'Cláusula pagada · −' + fmt(v) + ' Bucks'; }); }); })); }
    function lot(p) { var tm = p.teamId ? by(S().teams, p.teamId) : null, tr = MAGNA.tierOf(media(p)), ok = okFor(p), a = h('div'), tags = [], pr, dl = p.sale ? Math.round((p.sale / price(p) - 1) * 100) : 0, st = MAGNA.playerStats()[p.id] || {}, auc = MAGNA.mAuction(p.id), deal = MAGNA.mDeal(p.id), lead = auc && auc.bids[auc.bids.length - 1];
      tags.push(deal ? ['Esperando su sí', 'hot'] : MAGNA.mLoaned(p) ? ['Prestado', ''] : p.sale ? ['En venta', 'sale'] : !tm ? [auc ? 'En subasta' : 'Agente libre', auc ? 'hot' : 'free'] : [p.slot === 'reserve' ? 'Suplente' : 'Titular', '']);
      if (MAGNA.mIsLegend(p)) tags.unshift(['Leyenda', 'legend']); if (p.sale && dl <= -10) tags.push(['Ganga', 'deal']); if (!ok) tags.push(['Fuera de tu nivel', 'lock']); if (tm && tm.coach === p.id) tags.push(['Es el DT', 'lock']);
      if (ok && MAGNA.mIsLegend(p) && hasLegend) { ok = false; tags.push(['Ya tienes una', 'lock']); }
      var tr0 = MAGNA.mTrend(p), trTxt = tr0 == null || tr0 === 0 ? '' : (tr0 > 0 ? '↑ ' : '↓ ') + Math.abs(tr0) + ' %';
      if (auc) pr = { label: 'Puja más alta · ' + MAGNA.teamName(lead.team), value: fmt(lead.amount), cls: 'sale', note: 'Termina en ' + leftMs(MAGNA.mTs(auc.ends) - Date.now()), noteCls: 'eq' };
      else if (p.sale) pr = { label: 'Precio de venta', value: fmt(p.sale), cls: 'sale', note: dl < -2 ? dl + '% de su valor' : dl > 2 ? '+' + dl + '% de su valor' : 'Precio justo', noteCls: dl < -2 ? 'lo' : dl > 2 ? 'hi' : 'eq' };
      else if (!tm) pr = { label: 'Puja inicial', value: fmt(price(p)), note: MAGNA.mBuyNow(p) ? 'Ya: ' + fmt(MAGNA.mBuyNow(p)) : 'Solo subasta', noteCls: 'eq' };
      else pr = { label: 'Valor de mercado' + (trTxt ? ' · ' + trTxt : ''), value: fmt(price(p)), note: tm.coach === p.id || MAGNA.mLoaned(p) ? '' : 'Cláusula ' + fmt(MAGNA.mClause(p)), noteCls: tr0 > 0 ? 'lo' : tr0 < 0 ? 'hi' : 'eq' };
      if ((S().deals || []).some(function (d) { return d.status === 'awaiting' && d.player === p.id && d.to === t.id; })) a.appendChild(h('span', 'lb-w c', 'Esperando su respuesta'));
      else if (!ok) a.appendChild(h('span', 'lb-w', lockTxt(p)));
      else if (MAGNA.mLoaned(p)) a.appendChild(h('span', 'lb-w', 'Vuelve a ' + MAGNA.teamName(p.loan.from) + ' en ' + MAGNA.mLoanLeft(p) + ' p.'));
      else if (tm && tm.coach === p.id) a.appendChild(h('span', 'lb-w', 'El DT no se vende'));
      else if (!tm) { var minb = lead ? Math.max(lead.amount + 1, Math.ceil(lead.amount * 1.05)) : price(p), win = lead && lead.team === t.id;
        if (win) a.appendChild(h('span', 'lb-w c', 'Vas ganando')); else a.appendChild(btn(lead ? 'Pujar ' + fmt(minb) + '+' : 'Pujar', '', blocked || freeB(t, p.id) < minb, why(minb, p.id), function () { ask((lead ? 'Subir la puja por ' : 'Abrir subasta por ') + p.name, (lead ? 'La puja más alta es ' + fmt(lead.amount) + ' de ' + MAGNA.teamName(lead.team) + '. Debes pujar al menos ' + fmt(minb) + '.' : 'Abres la subasta: dura ' + (MAGNA.mIsLegend(p) ? R.auctionH * 2 : R.auctionH) + ' h y gana la puja más alta. La mínima es su precio, ' + fmt(minb) + '.') + ' Tu puja aparta esos Bucks mientras vayas ganando. Si alguien puja en los últimos 10 minutos, la subasta se alarga 10 minutos.', minb, function (v) { act('coach_bid', { p_player: p.id, p_amount: v }, 'Pujaste ' + fmt(v) + ' por ' + p.name); }, 'Pujar', minb); }));
        var bn = MAGNA.mBuyNow(p); if (bn && (!lead || lead.amount < bn)) a.appendChild(btn('Ofertar ' + fmt(bn), 'g', blocked || freeB(t, p.id) < bn, why(bn, p.id), function () { confirmIt('¿Enviar oferta a ' + p.name + '?', 'Se apartan ' + fmt(bn) + ' Bucks. El jugador decide si acepta; si dice que no, se te devuelven.', 'Enviar oferta', function () { act('coach_sign', { p_player: p.id }, 'Oferta enviada: falta que ' + p.name + ' responda'); }); })); }
      else if (p.sale) { var bf = freeB(t, p.id); a.appendChild(btn('Comprar', 'g', blocked || bf < p.sale || !MAGNA.mCanSell(p.teamId), why(p.sale, p.id) || (!MAGNA.mCanSell(p.teamId) ? 'Su equipo está en el mínimo' : ''), function () { confirmIt('¿Comprar a ' + p.name + '?', 'Pagas ' + fmt(p.sale) + ' Bucks a ' + (tm ? tm.name : 'su equipo') + '.' + (R.consent ? ' Si el jugador tiene cuenta, tiene ' + R.consentH + ' h para aceptar.' : ''), 'Comprar', function () { act('coach_buy', { p_player: p.id }, function (v) { return 'Compraste a ' + p.name + ' · −' + fmt(v) + ' Bucks'; }); }); })); offerAct(a, p, tm); }
      else a.appendChild(h('span', 'lb-w', 'No está en venta'));
      return LIBRETO.card({ name: p.name, pid: p.id, media: media(p), tier: tr.name, color: tr.color, team: tm ? tm.name + (MAGNA.mLoaned(p) ? ' (prestado por ' + MAGNA.teamName(p.loan.from) + ')' : '') : 'Sin equipo', tags: tags, stats: [[st.pj || 0, 'PJ'], [st.g || 0, 'Goles'], [st.mvp || 0, 'MVP'], [st.nota == null ? '—' : String(st.nota).replace('.', ','), 'Nota']], price: pr, actions: a,
        open: function () { location.href = M.profileUrl(p.id); } }); }
    function build() { var s0 = mq0.q, only = mq0.only;
      function match(p) { var tm = p.teamId ? by(S().teams, p.teamId) : null; return MAGNA.plays(p) && p.teamId !== t.id && !(MAGNA.mLoaned(p) && p.loan.from === t.id) && (!only || okFor(p)) && (!s0 || p.name.toLowerCase().indexOf(s0) >= 0 || (tm && tm.name.toLowerCase().indexOf(s0) >= 0)); }
      var l = S().players.filter(match).sort(function (a, c) { return media(c) - media(a) || a.name.localeCompare(c.name); });
      var ch = [{ id: 'auc', title: 'En subasta', note: 'Agentes libres con subasta abierta: gana la puja más alta al terminar el tiempo.', color: '#ff7a2f', items: l.filter(function (p) { return !p.teamId && MAGNA.mAuction(p.id); }).sort(function (a, c) { return MAGNA.mTs(MAGNA.mAuction(a.id).ends) - MAGNA.mTs(MAGNA.mAuction(c.id).ends); }) },
        { id: 'sale', title: 'En venta', note: 'Compra directa al precio marcado, o haz una oferta y negocia.', color: '#ffd23f', items: l.filter(function (p) { return p.sale && p.teamId; }).sort(function (a, c) { return a.sale / price(a) - c.sale / price(c); }) },
        { id: 'free', title: 'Agentes libres', note: 'Sin equipo: abre una subasta con su precio o fíchalo ya por ' + String(R.buyNowX).replace('.', ',') + ' veces su precio.', color: '#2ee59d', items: l.filter(function (p) { return !p.teamId && !MAGNA.mAuction(p.id); }) }];
      // los que tienen equipo y no están en venta salen por nivel, solo para ver (sin botones de compra)
      MAGNA.TIERS.slice().reverse().forEach(function (x) { ch.push({ id: 't-' + x[0], title: 'Nivel ' + x[1], note: 'Tienen equipo y su coach no los vende: solo para ver.', color: x[3], items: l.filter(function (p) { return p.teamId && !p.sale && MAGNA.tierOf(media(p)).id === x[0]; }) }); });
      LIBRETO.mount(box, { key: 'coach' + (s0 ? ':' + s0 : '') + (only ? ':o' : ''), title: 'Catálogo de fichajes', kicker: 'Panel del coach · ' + t.name, coverTitle: 'Catálogo de fichajes', edition: 'Para ' + t.name + ' · nivel máximo ' + MAGNA.TIERS[lv][1] + (s0 ? ' · búsqueda: ' + s0 : ''),
        stamp: { on: mk.open, text: mk.open ? 'Mercado abierto' : mk.scheduled ? 'Abre el ' + M.fdt(mk.opens) : 'Mercado cerrado' },
        stats: [[fmt(free), 'Bucks libres'], [fmt(ch[0].items.length), 'En subasta'], [fmt(ch[1].items.length), 'En venta'], [R.maxSigns > 0 ? (Math.max(0, R.maxSigns - signs)) + '' : '∞', 'Fichajes que te quedan']],
        indexNote: 'Cada lote trae su precio y los botones para pujar, fichar, comprar, ofertar, pedir a préstamo o pagar la cláusula. Toca el nombre para ver el perfil del jugador.',
        empty: s0 ? 'Ningún jugador coincide con «' + s0 + '».' : only ? 'No hay jugadores de tu nivel en el mercado.' : 'No hay jugadores en el mercado.', chapters: ch, lot: lot }); }
    var tq = null; q.oninput = function () { clearTimeout(tq); tq = setTimeout(function () { mq0.q = q.value.trim().toLowerCase(); build(); }, 200); }; cb.onchange = function () { mq0.only = cb.checked; build(); }; build();
  }

  function offersV(b, t, offers) {
    var R = MAGNA.mRules(), ST = { pending: 'Pendiente', countered: 'Contraoferta', accepted: 'Aceptada', rejected: 'Rechazada', cancelled: 'Retirada', expired: 'Vencida' };
    // traspasos que esperan el sí del jugador
    var dl = (S().deals || []).filter(function (d) { return d.status === 'awaiting' && (d.to === t.id || d.from === t.id); });
    if (dl.length) { b.appendChild(h('h3', 'x', 'Esperando al jugador · ' + dl.length));
      dl.forEach(function (d) { var p = by(S().players, d.player), r = h('div', 'row of countered'); if (p) { r.style.setProperty('--kc', MAGNA.tierOf(media(p)).color); r.appendChild(av(p)); } var tx = h('div', 'tx'); tx.appendChild(h('b', null, p ? p.name : 'Jugador')); tx.appendChild(h('small', null, (d.to === t.id ? 'Llega' + (d.from ? ' de ' + MAGNA.teamName(d.from) : '') : 'Se va a ' + MAGNA.teamName(d.to)) + ' · ' + ({ auction: 'subasta', sign: 'fichaje directo', buy: 'compra', offer: 'oferta', clause: 'cláusula', loan: 'préstamo de ' + d.matches + ' partidos' }[d.kind] || d.kind))); r.appendChild(tx);
        var am = h('div', 'ofa'); am.appendChild(h('span', null, (d.to === t.id ? 'Pagaste ' : 'Recibes ') + fmt(d.to === t.id ? d.amount : d.amount - (d.fee || 0)))); r.appendChild(am);
        r.appendChild(h('span', 'st countered', 'Esperando su sí')); r.appendChild(h('span', 'tl', 'Se acepta solo en ' + leftMs(MAGNA.mTs(d.exp) - Date.now()))); b.appendChild(r); }); }
    // subastas en las que pujé
    var au = (S().auctions || []).filter(function (a) { return a.status === 'open' && MAGNA.mTs(a.ends) > Date.now() && a.bids.some(function (x) { return x.team === t.id; }); });
    if (au.length) { b.appendChild(h('h3', 'x', 'Mis subastas · ' + au.length));
      au.forEach(function (a) { var p = by(S().players, a.player), lead = a.bids[a.bids.length - 1], win = lead.team === t.id, mineB = a.bids.filter(function (x) { return x.team === t.id; }).pop(), r = h('div', 'row of ' + (win ? 'accepted' : 'expired')); if (p) { r.style.setProperty('--kc', MAGNA.tierOf(media(p)).color); r.appendChild(av(p)); }
        var tx = h('div', 'tx'); tx.appendChild(h('b', null, p ? p.name : 'Jugador')); tx.appendChild(h('small', null, a.bids.length + (a.bids.length === 1 ? ' puja' : ' pujas') + ' · valor ' + (p ? fmt(price(p)) : '—'))); r.appendChild(tx);
        var am = h('div', 'ofa'); am.appendChild(h('span', null, 'Tu puja ' + fmt(mineB.amount))); if (!win) am.appendChild(h('span', 'c', 'Gana ' + MAGNA.teamName(lead.team) + ' con ' + fmt(lead.amount))); r.appendChild(am);
        r.appendChild(h('span', 'st ' + (win ? 'accepted' : 'rejected'), win ? 'Vas ganando' : 'Te superaron')); r.appendChild(h('span', 'tl', 'Termina en ' + leftMs(MAGNA.mTs(a.ends) - Date.now())));
        var ac = h('div', 'act'); if (!win && p) { var minb = Math.max(lead.amount + 1, Math.ceil(lead.amount * 1.05)), up = h('button', 'btn o', 'Subir a ' + fmt(minb) + '+'); up.type = 'button'; up.disabled = busy || freeB(t, p.id) < minb; up.onclick = function () { ask('Subir la puja por ' + p.name, 'La puja más alta es ' + fmt(lead.amount) + ' de ' + MAGNA.teamName(lead.team) + '. Debes pujar al menos ' + fmt(minb) + '.', minb, function (v) { act('coach_bid', { p_player: p.id, p_amount: v }, 'Pujaste ' + fmt(v)); }, 'Pujar', minb); }; ac.appendChild(up); }
        r.appendChild(ac); b.appendChild(r); }); }
    function row(o, mine) { var p = by(S().players, o.player), other = by(S().teams, mine ? o.seller : o.buyer), st = ostat(o), loan = o.kind === 'loan', r = h('div', 'row of ' + st); if (p) { r.style.setProperty('--kc', MAGNA.tierOf(media(p)).color); r.appendChild(av(p)); }
      var tx = h('div', 'tx'); tx.appendChild(h('b', null, (p ? p.name : 'Jugador') + (loan ? ' · préstamo ' + o.matches + ' p.' : ''))); tx.appendChild(h('small', null, (mine ? 'A ' : 'De ') + (other ? other.name : '—') + (p ? ' · valor ' + fmt(price(p)) : '') + (o.at ? ' · ' + M.fdt(o.at) : ''))); r.appendChild(tx);
      var am = h('div', 'ofa'); am.appendChild(h('span', null, (mine ? 'Ofreciste ' : 'Ofrecen ') + fmt(o.amount))); if (o.counter) am.appendChild(h('span', 'c', (mine ? 'Te piden ' : 'Pediste ') + fmt(o.counter))); if (o.status === 'accepted' && o.final != null) am.appendChild(h('span', 'f', 'Cerrado en ' + fmt(o.final))); r.appendChild(am);
      r.appendChild(h('span', 'st ' + st, ST[st] || st)); if (alive(o)) r.appendChild(h('span', 'tl', 'Vence en ' + left(o)));
      var a = h('div', 'act');
      if (alive(o)) {
        if (mine && o.status === 'pending') { a.appendChild(h('span', 'wt', 'Esperando a ' + (other ? other.name : 'el vendedor'))); var c = h('button', 'btn d', 'Retirar'); c.type = 'button'; c.disabled = busy; c.onclick = function () { act('coach_offer_reply', { p_offer: o.id, p_action: 'cancel' }, 'Oferta retirada'); }; a.appendChild(c); }
        else if (mine && o.status === 'countered') { var y0 = h('button', 'btn g', 'Pagar ' + fmt(o.counter)), n0 = h('button', 'btn d', 'Retirarme'); y0.type = n0.type = 'button'; y0.disabled = busy || freeB(t, o.player) < o.counter; y0.title = freeB(t, o.player) < o.counter ? 'No te alcanzan los Bucks libres' : ''; n0.disabled = busy;
          y0.onclick = function () { confirmIt('¿Pagar ' + fmt(o.counter) + ' por ' + (p ? p.name : 'el jugador') + '?', (other ? other.name : 'El vendedor') + ' recibe ' + fmt(o.counter) + ' Bucks (menos la comisión del mercado).' + (R.consent ? ' Si el jugador tiene cuenta, tiene ' + R.consentH + ' h para aceptar.' : ''), 'Pagar', function () { act('coach_offer_reply', { p_offer: o.id, p_action: 'accept_counter' }, 'Trato cerrado · −' + fmt(o.counter) + ' Bucks'); }); };
          n0.onclick = function () { act('coach_offer_reply', { p_offer: o.id, p_action: 'cancel' }, 'Te retiraste de la negociación'); }; a.appendChild(y0); a.appendChild(n0); }
        else if (!mine && o.status === 'pending') { var net = Math.floor(o.amount * (1 - (R.fee || 0) / 100)), y = h('button', 'btn g', 'Aceptar'), k = h('button', 'btn', 'Pedir más'), n = h('button', 'btn d', 'Rechazar'); y.type = k.type = n.type = 'button'; y.disabled = k.disabled = n.disabled = busy;
          y.onclick = function () { confirmIt(loan ? '¿Prestar a ' + (p ? p.name : 'este jugador') + '?' : '¿Vender a ' + (p ? p.name : 'este jugador') + '?', (other ? other.name : 'El otro equipo') + ' paga ' + fmt(o.amount) + ' Bucks; tú recibes ' + fmt(net) + (R.fee ? ' (el mercado se queda con el ' + R.fee + ' %)' : '') + '.' + (loan ? ' Juega para ellos ' + o.matches + ' partidos oficiales y vuelve solo.' : ''), 'Aceptar', function () { act('coach_offer_reply', { p_offer: o.id, p_action: 'accept' }, 'Trato cerrado · +' + fmt(net) + ' Bucks'); }); };
          k.onclick = function () { var sug = Math.max(o.amount + 1, Math.round(o.amount * 1.2)); ask('Contraoferta por ' + (p ? p.name : 'el jugador'), (other ? other.name : 'El comprador') + ' ofrece ' + fmt(o.amount) + ' Bucks' + (p ? ' (su valor es ' + fmt(price(p)) + ')' : '') + '. Pide más: el comprador decide si paga o se retira. Solo hay una contraoferta por oferta.', sug, function (v) { act('coach_offer_reply', { p_offer: o.id, p_action: 'counter', p_amount: v }, 'Contraoferta enviada: pides ' + fmt(v) + ' Bucks'); }, 'Enviar contraoferta', o.amount + 1); };
          n.onclick = function () { act('coach_offer_reply', { p_offer: o.id, p_action: 'reject' }, 'Oferta rechazada'); }; a.appendChild(y); a.appendChild(k); a.appendChild(n); }
        else if (!mine && o.status === 'countered') { a.appendChild(h('span', 'wt', 'Esperando a ' + (other ? other.name : 'el comprador'))); var w = h('button', 'btn d', 'Cancelar'); w.type = 'button'; w.disabled = busy; w.onclick = function () { act('coach_offer_reply', { p_offer: o.id, p_action: 'reject' }, 'Negociación cerrada'); }; a.appendChild(w); } }
      r.appendChild(a); return r; }
    function block(title, l, mine, empty) { var act0 = l.filter(alive), old = l.filter(function (o) { return !alive(o); });
      b.appendChild(h('h3', 'x', title + (act0.length ? ' · ' + act0.length + ' activa' + (act0.length > 1 ? 's' : '') : '')));
      if (!l.length) { b.appendChild(h('p', 'em', empty)); return; }
      act0.forEach(function (o) { b.appendChild(row(o, mine)); });
      if (old.length) { var d = h('details', 'hist'), sm = h('summary', null, 'Historial (' + old.length + ')'); d.appendChild(sm); old.slice(0, 20).forEach(function (o) { d.appendChild(row(o, mine)); }); if (!act0.length) d.open = true; b.appendChild(d); } }
    b.appendChild(h('p', 'em', 'Las ofertas vencen a las ' + R.offerH + ' h o cuando cierra el mercado. Mientras siguen activas, los Bucks ofrecidos quedan apartados.' + (R.consent ? ' Cuando se cierra un trato, el jugador tiene ' + R.consentH + ' h para aceptar; si no responde, se acepta solo.' : '')));
    block('Recibidas', offers.filter(function (o) { return o.seller === t.id; }).reverse(), false, 'Nadie ha ofertado por tus jugadores todavía.');
    block('Enviadas', offers.filter(function (o) { return o.buyer === t.id; }).reverse(), true, 'No has hecho ofertas. Búscalas en la pestaña Mercado.');
  }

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
  var lastTick = 0; function tickIfDue() { if (!me || !MAGNA.mDue || !MAGNA.mDue() || Date.now() - lastTick < 60000) return; lastTick = Date.now(); ACCOUNTS.coach('market_tick').then(function (ch) { if (ch) return ACCOUNTS.pullState(); }).catch(function () {}); }
  window.addEventListener('magna:update', function () { render(); tickIfDue(); });
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
})();
