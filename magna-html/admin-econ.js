'use strict';
// Panel de administración · módulo «econ»: se descarga solo al abrir su sección (lo carga admin.js).
ADMIN_MOD('econ', function (A) {
  var $ = A.$, S = A.S, ask = A.ask, btn = A.btn, by = A.by, closesDlg = A.closesDlg, commit = A.commit, confirmBox = A.confirmBox, fdate = A.fdate, h = A.h, table = A.table, toast = A.toast;
  function marketCard() {
    var ms = MAGNA.marketState(), c = h('div', 'mkt' + (ms.open ? ' on' : '')), tx = h('div');
    tx.appendChild(h('span', 'mkt-s', ms.open ? '● Mercado abierto' : ms.scheduled ? '● Mercado programado' : '● Mercado cerrado'));
    tx.appendChild(h('p', 'hint', 'Ábrelo, prográmalo o ciérralo en su propia sección.')); c.appendChild(tx);
    var bx = h('div', 'mkt-b'); bx.appendChild(btn('Ir a Mercado de fichajes →', function () { window.ADMIN_GO('mercado'); }, 'o')); c.appendChild(bx); return c;
  }
  // ---------- sección «Mercado de fichajes»: abrir, programar, extender y cerrar ----------
  function utc(ms) { return new Date(ms).toISOString().slice(0, 19).replace('T', ' '); }
  function tms(s) { return s ? Date.parse(String(s).replace(' ', 'T') + 'Z') : NaN; }
  function fmtN(n) { return String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function leftTxt(ms) { var s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60); return (d ? d + ' d ' : '') + (d || hh ? hh + ' h ' : '') + mm + ' min'; }
  function activeOf() { var ms = MAGNA.marketState(); return (S().offers || []).filter(function (o) { if (o.status !== 'pending' && o.status !== 'countered') return false; var e = tms(o.exp); if (isNaN(e)) e = tms(o.at) + 48 * 3600e3; return ms.open && e > Date.now(); }); }
  // Al cerrar, las ofertas activas vencen de una vez: así no reviven si el mercado se vuelve a abrir.
  function expireAll() { (S().offers || []).forEach(function (o) { if (o.status === 'pending' || o.status === 'countered') o.status = 'expired'; }); (S().auctions || []).forEach(function (a) { if (a.status === 'open') a.status = 'void'; }); }
  // La escala automática se congela al abrir cada ventana: así los precios no cambian mientras se negocia.
  function freezeScale() { if (typeof (S().mrules || {}).priceX !== 'number') S().mscale = MAGNA.mAutoScale(); }
  function openFor(hours, note) { if (!MAGNA.marketState().open) return startReg(Date.now(), hours); var now = Date.now(), cl = hours ? utc(now + hours * 3600e3) : null, was = MAGNA.marketState().open; if (!was) freezeScale();
    S().market = { open: true, since: was ? (S().market.since || MAGNA.now()) : MAGNA.now(), closes: cl };
    if (!was) MAGNA.addNews('market', '¡Se abre el mercado de fichajes!' + (cl ? ' Cierra el ' + fdate(cl) + '.' : ''));
    commit(note || (cl ? 'Mercado abierto hasta el ' + fdate(cl) : 'Mercado abierto sin fecha de cierre')); }
  // Antes de abrir hay 16 horas de registro: los coaches inscriben a quienes estarán disponibles.
  var REG_H = 16;
  function startReg(from, hours, close) { var op = utc(from + REG_H * 3600e3), cl = close || (hours ? utc(from + (REG_H + hours) * 3600e3) : null);
    expireAll(); freezeScale(); S().players.forEach(function (p) { p.sale = null; });
    S().market = { open: true, reg: utc(from), opens: op, since: op, closes: cl };
    var txt = 'Registro de fichajes desde el ' + fdate(utc(from)) + '. El mercado abre el ' + fdate(op) + (cl ? ' y cierra el ' + fdate(cl) : '') + '.';
    MAGNA.addNews('market', txt);
    try { var sb = window.MAGNA_ADMIN && MAGNA_ADMIN.sb; if (sb) sb.rpc('admin_notify_teams', { p_teams: S().teams.map(function (t) { return t.id; }), p_title: '📋 Registro de fichajes: 16 horas', p_body: txt + ' Inscribe en Mi equipo a los jugadores que estarán disponibles.' }).then(function () {}, function () {}); } catch (e) {}
    commit('Registro abierto: el mercado abre el ' + fdate(op)); }
  function scheduleDlg() { var ms = MAGNA.marketState();
    ask('Programar el mercado', [{ k: 'o', label: 'Empieza el registro el (hora de ' + ((window.MAGNA_TZ && MAGNA_TZ.label) || 'tu zona') + ')', type: 'datetime-local', value: ms.opens ? A.toLocal(ms.opens) : '' }, { k: 'c', label: 'Se cierra el (opcional)', type: 'datetime-local', value: ms.closes ? A.toLocal(ms.closes) : '' }], function (v) {
      var op = v.o ? A.toUtc(v.o) : null, cl = v.c ? A.toUtc(v.c) : null; if (!op) return 'Elige cuándo se abre.'; if (op === undefined || cl === undefined) return 'Fecha no válida.';
      if (tms(op) <= Date.now()) return 'El registro debe empezar en el futuro. Para empezarlo ya, usa los botones de abrir.'; if (cl && tms(cl) <= tms(op) + REG_H * 3600e3) return 'El cierre debe ser después de las 16 horas de registro.';
      startReg(tms(op), 0, cl); }, 'Programar', 'Desde esa fecha hay 16 horas de registro; después el mercado se abre solo.'); }
  function closeNow() { var n = activeOf().length;
    confirmBox('¿Cerrar el mercado de fichajes?', 'Nadie podrá fichar, comprar ni ofertar hasta que lo abras de nuevo.' + (n ? ' Las ' + n + ' ofertas activas vencen, las subastas abiertas se anulan y los Bucks apartados vuelven a estar libres.' : ''), 'Cerrar mercado', function () {
      expireAll(); S().market = { open: false }; MAGNA.addNews('market', 'Se cierra el mercado de fichajes.'); commit('Mercado cerrado'); }); }
  var mkTick = null;
  function mercadoV(b) {
    var ms = MAGNA.marketState(), st = ms.open ? 'on' : ms.scheduled ? 'sch' : 'off';
    var hero = h('section', 'amk ' + st), top = h('div', 'amk-t'), tx = h('div');
    tx.appendChild(h('span', 'amk-s', st === 'on' ? 'Mercado abierto' : st === 'sch' ? (ms.reg ? 'Registro de coaches' : 'Mercado programado') : 'Mercado cerrado'));
    tx.appendChild(h('p', 'hint', st === 'on' ? (ms.closes ? 'Los coaches pueden fichar, comprar, vender y negociar. Se cierra solo el ' + fdate(ms.closes) + '.' : 'Los coaches pueden fichar, comprar, vender y negociar. No tiene fecha de cierre: ciérralo tú cuando termine el periodo.')
      : st === 'sch' ? 'Se abre solo el ' + fdate(ms.opens) + (ms.closes ? ' y se cierra el ' + fdate(ms.closes) : '') + '. Antes hay 16 horas para que los coaches inscriban jugadores; nadie puede fichar todavía.'
      : ms.expired ? 'Se cerró solo en la fecha que pusiste. Ábrelo de nuevo cuando quieras.' : 'Nadie puede fichar, comprar ni ofertar. Al abrirlo empiezan 16 horas de registro de jugadores.'));
    top.appendChild(tx);
    var cd = h('div', 'amk-cd'); if ((st === 'on' && ms.closes) || st === 'sch') { cd.appendChild(h('small', null, st === 'on' ? 'Cierra en' : 'Abre en')); var cv = h('b'); cd.appendChild(cv); top.appendChild(cd); clearTimeout(mkTick);
      var tick = function () { if (!document.body.contains(cv)) return; var left = tms(st === 'on' ? ms.closes : ms.opens) - Date.now(); if (left <= 0) return A.render(); cv.textContent = leftTxt(left); mkTick = setTimeout(tick, 15000); }; mkTick = setTimeout(tick, 0); cv.textContent = leftTxt(tms(st === 'on' ? ms.closes : ms.opens) - Date.now()); }
    hero.appendChild(top);
    var acts = h('div', 'amk-a');
    if (st === 'off') { acts.appendChild(h('span', 'amk-l', 'Abrir ahora por')); [[24, '24 horas'], [72, '3 días'], [168, '1 semana'], [336, '2 semanas']].forEach(function (x) { acts.appendChild(btn(x[1], function () { openFor(x[0]); }, x[0] === 72 ? 'o' : '')); });
      acts.appendChild(btn('Sin fecha de cierre', function () { openFor(0); })); acts.appendChild(btn('📅 Programar apertura…', scheduleDlg, 'p')); }
    else if (st === 'on') { acts.appendChild(btn('+24 horas', function () { var base = ms.closes ? Math.max(Date.now(), tms(ms.closes)) : Date.now(); S().market.closes = utc(base + 24 * 3600e3); commit('Cierre extendido al ' + fdate(S().market.closes)); }));
      acts.appendChild(btn('Cambiar fecha de cierre…', function () { A.closesDlg(); })); if (ms.closes) acts.appendChild(btn('Quitar fecha de cierre', function () { S().market.closes = null; commit('El mercado ya no tiene fecha de cierre'); }));
      acts.appendChild(btn('Cerrar mercado ahora', closeNow, 'd')); }
    else { acts.appendChild(btn('Saltar registro y abrir ya', function () { var cl = ms.closes; freezeScale(); S().market = { open: true, since: MAGNA.now(), closes: cl }; MAGNA.addNews('market', '¡Se abre el mercado de fichajes!' + (cl ? ' Cierra el ' + fdate(cl) + '.' : '')); commit('Mercado abierto'); }, 'o'));
      acts.appendChild(btn('Cambiar fechas…', scheduleDlg)); acts.appendChild(btn('Cancelar apertura', function () { S().market = { open: false }; commit('Apertura cancelada'); }, 'd')); }
    hero.appendChild(acts); b.appendChild(hero);

    var off = activeOf(), sale = S().players.filter(function (p) { return p.sale && p.teamId; }), since = tms(ms.since), mv = (S().news || []).filter(function (n) { return n.kind === 'transfer' && (!ms.open || isNaN(since) || tms(n.at) >= since); }), free = S().players.filter(function (p) { return !p.teamId && MAGNA.plays(p); });
    var k = h('div', 'amk-k'); [[off.length, 'Ofertas activas'], [sale.length, 'Jugadores en venta'], [free.length, 'Agentes libres'], [mv.length, ms.open ? 'Movimientos en esta ventana' : 'Movimientos totales']].forEach(function (x) { var d = h('div'); d.appendChild(h('b', null, fmtN(x[0]))); d.appendChild(h('span', null, x[1])); k.appendChild(d); }); b.appendChild(k);
    var rules = h('p', 'hint amk-r'); rules.textContent = 'Cada equipo ficha hasta su nivel y tiene máximo 4 jugadores. Por los agentes libres se puja en subastas (o se fichan ya pagando más); los que están en venta se compran directo; por los demás se hace una oferta, se piden a préstamo o se paga su cláusula. '; var gl = h('a', null, 'Ver la guía completa →'); gl.href = 'guia-mercado.html'; gl.target = '_blank'; rules.appendChild(gl); b.appendChild(rules);

    // ---------- reglas del mercado ----------
    var R = MAGNA.mRules(), auto = typeof R.priceX !== 'number', avgB = S().teams.length ? S().teams.reduce(function (s0, t) { return s0 + (t.budget || 0); }, 0) / S().teams.length : 0, oro = MAGNA.mPrice(60), share = avgB ? Math.round(oro / avgB * 100) : 0;
    var rb = h('section', 'amk-rules'), rh = h('div', 'amk-rh'), rt = h('div'); rt.appendChild(h('h2', 'x', 'Reglas del mercado'));
    rt.appendChild(h('p', 'hint', 'Cambian en el momento para todos. Un Oro de media 60 vale de base ' + fmtN(oro) + ' Bucks: el ' + (share < 1 ? 'menos del 1' : share) + ' % de lo que tiene un equipo promedio (' + fmtN(avgB) + '). Cada jugador vale más o menos según su forma, rol, experiencia, prestigio, contrato y demanda.' + (auto ? ' La escala es automática: se calcula con la plata de la liga y se congela cada vez que abres el mercado (hoy ×' + fmtN(MAGNA.mScale()) + '). Los Bucks que paga cada partido se multiplican por la misma escala.' : ''))); rh.appendChild(rt);
    var rbx = h('div', 'mkt-b'); rbx.appendChild(btn('Editar reglas', rulesDlg, 'o')); rh.appendChild(rbx); rb.appendChild(rh);
    var sugX = MAGNA.mAutoScale();
    if (!auto && avgB && (share < 15 || share > 60)) { var wn = h('div', 'amk-w'); wn.appendChild(h('p', null, share < 15 ? '⚠️ Los Bucks sobran: cualquier equipo puede fichar a quien quiera. Con escala x' + fmtN(sugX) + ', un Oro costaría el 30 % de un presupuesto promedio.' : '⚠️ Los precios están muy altos para lo que tienen los equipos. Con escala x' + fmtN(sugX) + ', un Oro costaría el 30 % de un presupuesto promedio.'));
      wn.appendChild(btn('Volver a escala automática', function () { confirmBox('¿Usar la escala automática?', 'Los precios se ajustan solos a la plata de la liga (hoy ×' + fmtN(sugX) + ': un Oro de media 60 vale ' + fmtN(MAGNA.mNice(360 * sugX)) + ' Bucks) y los premios por partido se multiplican igual. Los Bucks de los equipos no cambian.', 'Usar automática', function () { var r = Object.assign({}, S().mrules || {}); r.priceX = 'auto'; S().mrules = r; S().mscale = sugX; commit('Escala de precios automática: x' + sugX); }); }, 'p')); rb.appendChild(wn); }
    var rg = h('div', 'amk-rg'); [[auto ? 'Auto ×' + fmtN(MAGNA.mScale()) : 'x' + String(R.priceX).replace('.', ','), 'Escala de precios'], ['x' + String(R.clauseX).replace('.', ','), 'Cláusula (veces su valor)'], [R.fee + ' %', 'Comisión por venta'], [R.maxSigns > 0 ? R.maxSigns : 'Sin límite', 'Fichajes por ventana'], [R.minSquad > 0 ? R.minSquad : 'Sin mínimo', 'Mínimo de plantilla'], [R.auctionH + ' h', 'Duración de subastas'], ['x' + String(R.buyNowX).replace('.', ','), 'Fichar ya (veces su precio)'], [R.offerH + ' h', 'Vencen las ofertas'], ['Siempre', 'El jugador decide']].forEach(function (x) { var d = h('div'); d.appendChild(h('b', null, String(x[0]))); d.appendChild(h('span', null, x[1])); rg.appendChild(d); });
    rb.appendChild(rg); b.appendChild(rb);
    function rulesDlg() { var r0 = MAGNA.mRules();
      ask('Reglas del mercado', [
        { k: 'priceX', label: 'Escala de precios: escribe «auto» (recomendado, hoy ×' + fmtN(sugX) + ') o un número fijo', type: 'text', value: typeof r0.priceX === 'number' ? r0.priceX : 'auto' },
        { k: 'clauseX', label: 'Cláusula de rescisión: veces el valor del jugador', type: 'number', value: r0.clauseX, min: 1 },
        { k: 'fee', label: 'Comisión del mercado en cada venta (%)', type: 'number', value: r0.fee, min: 0, max: 50 },
        { k: 'maxSigns', label: 'Fichajes por equipo en cada ventana (0 = sin límite)', type: 'number', value: r0.maxSigns, min: 0, max: 10 },
        { k: 'minSquad', label: 'Mínimo de jugadores para poder vender (0 = sin mínimo)', type: 'number', value: r0.minSquad, min: 0, max: 4 },
        { k: 'auctionH', label: 'Duración de cada subasta (horas)', type: 'number', value: r0.auctionH, min: 1, max: 168 },
        { k: 'buyNowX', label: 'Fichar ya a un agente libre: veces su precio', type: 'number', value: r0.buyNowX, min: 1 },
        { k: 'offerH', label: 'Las ofertas vencen a las (horas)', type: 'number', value: r0.offerH, min: 1, max: 336 }],
        function (v) { var o = {}, bad = null, px = String(v.priceX || '').trim().toLowerCase(); ['clauseX', 'fee', 'maxSigns', 'minSquad', 'auctionH', 'buyNowX', 'offerH'].forEach(function (k) { var n = Number(v[k]); if (!isFinite(n) || n < 0) bad = 'Revisa los números: deben ser 0 o más.'; o[k] = n; });
          if (bad) return bad; if (px === 'auto' || px === '') o.priceX = 'auto'; else { o.priceX = Number(px.replace(',', '.')); if (!(o.priceX > 0)) return 'La escala debe ser «auto» o un número mayor que 0.'; } if (o.clauseX < 1 || o.buyNowX < 1) return 'La cláusula y fichar ya deben ser al menos x1.'; if (o.fee > 50) return 'La comisión máxima es 50 %.'; if (o.minSquad > 4) return 'El mínimo no puede pasar de 4.';
          ['maxSigns', 'minSquad', 'auctionH', 'offerH', 'fee'].forEach(function (k) { o[k] = Math.round(o[k]); }); o.consent = true;
          S().mrules = o; if (o.priceX === 'auto' && !(S().mscale > 0)) S().mscale = MAGNA.mAutoScale(); commit('Reglas del mercado guardadas'); }, 'Guardar reglas', 'Estas reglas las aplica la base de datos en cada fichaje. Lo que ya está en curso sigue con su monto.'); }

    // ---------- subastas y traspasos que esperan al jugador ----------
    var AU = (S().auctions || []).filter(function (a) { return a.status === 'open'; });
    b.appendChild(h('h2', 'x', 'Subastas abiertas'));
    if (!AU.length) b.appendChild(h('p', 'hint', 'No hay subastas. Arrancan cuando un coach puja por un agente libre.'));
    else b.appendChild(table(['Jugador', 'Puja más alta', 'Equipo', 'Pujas', 'Termina', ''], AU.map(function (a) { var l = a.bids[a.bids.length - 1]; return [MAGNA.playerName(a.player) || '—', fmtN(l.amount) + ' Bucks', MAGNA.teamName(l.team), a.bids.length, tms(a.ends) <= Date.now() ? 'Terminó · por procesar' : 'en ' + leftTxt(tms(a.ends) - Date.now()), btn('Anular', function () { confirmBox('¿Anular esta subasta?', 'Nadie se lleva al jugador y los Bucks apartados quedan libres.', 'Anular', function () { a.status = 'void'; commit('Subasta anulada'); }); }, 'd sm')]; })));
    var DL = (S().deals || []).filter(function (d) { return d.status === 'awaiting'; });
    b.appendChild(h('h2', 'x', 'Esperando el sí del jugador'));
    if (!DL.length) b.appendChild(h('p', 'hint', R.consent ? 'No hay traspasos esperando respuesta.' : 'La regla está apagada: los traspasos se hacen de una vez.'));
    else b.appendChild(table(['Jugador', 'De', 'A', 'Bucks', 'Se acepta solo', ''], DL.map(function (d) { return [MAGNA.playerName(d.player) || '—', d.from ? MAGNA.teamName(d.from) : 'Agente libre', MAGNA.teamName(d.to), fmtN(d.amount), tms(d.exp) <= Date.now() ? 'Ya · por procesar' : 'en ' + leftTxt(tms(d.exp) - Date.now()), btn('Anular', function () { confirmBox('¿Anular este traspaso?', 'Le devolvemos ' + fmtN(d.amount) + ' Bucks a ' + MAGNA.teamName(d.to) + ' y el jugador se queda donde está.', 'Anular', function () { var tt = by(S().teams, d.to); if (tt) tt.budget = (tt.budget || 0) + (d.amount || 0); d.status = 'cancelled'; commit('Traspaso anulado'); }); }, 'd sm')]; })));
    if (MAGNA.mDue()) { var pr = h('div', 'bar2'); pr.appendChild(h('span', 'hint', 'Hay cosas vencidas que se procesan solas en unos minutos.')); pr.appendChild(btn('Procesar ahora', function () { window.MAGNA_SB().then(function (c) { return c.rpc('market_tick'); }).then(function (r) { if (r && r.error) throw r.error; return MAGNA.cloud.pull ? MAGNA.cloud.pull() : null; }).then(function () { toast('Mercado al día'); A.render(); }, function (e) { toast((e && e.message) || 'No se pudo', true); }); }, 'sm')); b.appendChild(pr); }
    b.appendChild(h('h2', 'x', 'Ofertas activas'));
    if (!off.length) b.appendChild(h('p', 'hint', ms.open ? 'No hay negociaciones en curso.' : 'Con el mercado cerrado no hay ofertas activas.'));
    else b.appendChild(table(['Jugador', 'Comprador', 'Vendedor', 'Bucks', 'Estado', 'Vence', ''], off.slice().reverse().map(function (o) { var e = tms(o.exp); if (isNaN(e)) e = tms(o.at) + 48 * 3600e3; return [(MAGNA.playerName(o.player) || '—') + (o.kind === 'loan' ? ' (préstamo ' + o.matches + ' p.)' : ''), MAGNA.teamName(o.buyer), MAGNA.teamName(o.seller), o.counter ? fmtN(o.amount) + ' → ' + fmtN(o.counter) : fmtN(o.amount), o.status === 'countered' ? 'Contraoferta' : 'Pendiente', 'en ' + leftTxt(e - Date.now()), btn('Anular', function () { confirmBox('¿Anular esta oferta?', 'Los Bucks apartados vuelven a quedar libres para ' + MAGNA.teamName(o.buyer) + '.', 'Anular', function () { o.status = 'cancelled'; commit('Oferta anulada'); }); }, 'd sm')]; })));

    b.appendChild(h('h2', 'x', 'Jugadores en venta'));
    if (!sale.length) b.appendChild(h('p', 'hint', 'Ningún coach tiene jugadores en venta. Los ponen desde Mi equipo → Plantilla.'));
    else b.appendChild(table(['Jugador', 'Equipo', 'Precio de venta', 'Valor', ''], sale.map(function (p) { var val = MAGNA.mValue(p); return [p.name, MAGNA.teamName(p.teamId), fmtN(p.sale) + ' Bucks', fmtN(val) + ' Bucks', btn('Quitar de la venta', function () { p.sale = null; commit(p.name + ' ya no está en venta'); }, 'sm')]; })));

    b.appendChild(h('h2', 'x', 'Últimos movimientos'));
    var ev = (S().news || []).filter(function (n) { return n.kind === 'transfer' || n.kind === 'market'; }).slice(0, 12);
    if (!ev.length) b.appendChild(h('p', 'hint', 'Todavía no hay movimientos.'));
    else b.appendChild(table(['Fecha', 'Movimiento'], ev.map(function (n) { return [fdate(n.at), n.text]; })));
  }
  function rpc(n, a) { return window.MAGNA_SB().then(function (c) { return c.rpc(n, a || {}); }).then(function (r) { if (r && r.error) throw r.error; return r.data; }); }
  var EO = null;
  function econBox(b) {
    var w = h('section', 'ec-box'), hd = h('div', 'ec-hd'), tx = h('div'); tx.appendChild(h('h2', 'x', '💰 Economía de los equipos'));
    tx.appendChild(h('p', 'hint', 'Cada partido oficial (no amistoso) paga al terminar: victoria 400 Bits y 300 Bucks, derrota 150 Bits y 100 Bucks, multiplicado por los puntos del ranking (x1 el de menos puntos, x3 el líder) y por la competición (torneo x1,2 · Champions x1,5 · Mundial x2). Con la caja de Bits se pagan solos los sueldos que fija cada coach a toda su plantilla. Los Bucks son para fichar.')); hd.appendChild(tx);
    var ac = h('div', 'bar2');
    ac.appendChild(btn('🎁 Fondos iniciales según puntos', function () { ask('Fondos iniciales', [{ k: 'b', label: 'Bits base para la caja (se multiplican x1 a x3)', type: 'number', value: 1000, min: 0 }, { k: 'u', label: 'Bucks base para fichajes (se multiplican x1 a x3)', type: 'number', value: 1000, min: 0 }], function (v) {
      var bi = Number(v.b), bu = Number(v.u); if (!Number.isInteger(bi) || !Number.isInteger(bu) || bi < 0 || bu < 0 || bi > 1e6 || bu > 1e6) return 'Escribe números enteros entre 0 y 1.000.000.';
      return rpc('admin_econ_seed', { p_bits: bi, p_bucks: bu }).then(function (n) { toast('💰 Fondos entregados a ' + n + ' equipos'); EO = null; return MAGNA.cloud.pull ? MAGNA.cloud.pull() : null; }).then(function () { A.render(); }, function (e) { return (e && e.message) || 'No se pudo'; }); }, 'Entregar', 'Cada equipo recibe la base multiplicada por sus puntos del ranking: el que más puntos tiene recibe el triple. Se suma a lo que ya tengan.'); }, 'o'));
    ac.appendChild(btn('Pagar partidos pendientes', function () { rpc('econ_settle').then(function (n) { toast(n ? '💰 Se pagaron ' + n + (n === 1 ? ' partido' : ' partidos') : 'Todo al día: no hay partidos por pagar'); EO = null; A.render(); }, function (e) { toast((e && e.message) || 'No se pudo', true); }); }));
    hd.appendChild(ac); w.appendChild(hd);
    var tb = h('div'); w.appendChild(tb); b.appendChild(w);
    if (!window.MAGNA_SB || MAGNA.cloud.source !== 'cloud') { tb.appendChild(h('p', 'hint', 'Conéctate a la nube para ver las cajas de los equipos.')); return; }
    if (EO === null) { tb.appendChild(M.skel(3)); EO = 'loading'; rpc('admin_econ_overview').then(function (d) { EO = d || []; if ($.tab === 'economia') A.render(); }, function (e) { EO = { err: (e && e.message) || 'No se pudo cargar' }; if ($.tab === 'economia') A.render(); }); return; }
    if (EO === 'loading') { tb.appendChild(M.skel(3)); return; }
    if (EO.err) { tb.appendChild(h('p', 'err', EO.err)); tb.appendChild(btn('Reintentar', function () { EO = null; A.render(); })); return; }
    var rows = S().teams.map(function (t) { var o = EO.filter(function (x) { return x.team_id === t.id; })[0] || { bits: 0, payroll: 0, mult: 1 }; return { t: t, o: o }; }).sort(function (x, y) { return y.o.mult - x.o.mult; });
    tb.appendChild(table(['Equipo', 'Multiplicador', 'Caja (Bits)', 'Sueldos por partido', 'Bucks', ''], rows.map(function (x) { var t = x.t, o = x.o, left = o.payroll ? Math.floor(o.bits / o.payroll) : null;
      return [h('b', null, t.name), h('span', 'ec-mu', 'x' + String(o.mult).replace('.', ',')), Number(o.bits).toLocaleString('es'), h('span', left != null && left < 1 ? 'ec-wn' : null, Number(o.payroll).toLocaleString('es') + (left == null ? '' : left < 1 ? ' · ⚠️ no alcanza' : ' · alcanza ' + left + ' p.')), Number(t.budget || 0).toLocaleString('es'),
        [btn('Caja ±', function () { ask('Caja de ' + t.name, [{ k: 'd', label: 'Bits a sumar (usa negativo para restar)', type: 'number', value: 500 }, { k: 'n', label: 'Motivo (opcional)', maxlength: 80 }], function (v) { var d = Number(v.d); if (!Number.isInteger(d) || d === 0 || Math.abs(d) > 1e7) return 'Escribe un número entero distinto de 0.';
          return rpc('admin_bank_adjust', { p_team: t.id, p_bits: d, p_note: v.n || null }).then(function (nb) { toast('Caja de ' + t.name + ': ' + Number(nb).toLocaleString('es') + ' Bits'); EO = null; A.render(); }, function (e) { return (e && e.message) || 'No se pudo'; }); }, 'Guardar'); }, 'sm')]]; })));
  }
  function econV(b) {
    b.appendChild(marketCard());
    econBox(b);
    b.appendChild(h('p', 'sub', 'Los Bits y los Bucks son monedas ficticias sin valor real.'));
    var today = MAGNA.now().slice(0, 10), act = function (c) { return !c.ends || c.ends >= today; };
    b.appendChild(h('h2', 'x', 'Bucks y nivel de fichajes'));
    b.appendChild(h('p', 'hint', 'Nivel de fichajes: cada equipo solo puede fichar jugadores de su nivel o inferior. Bronce (media menor a 40) · Plata (40+) · Oro (60+) · Élite (80+). Todos los jugadores empiezan en 10 (Bronce).'));
    b.appendChild(table(['Equipo', 'Nivel de fichajes', 'Bucks', 'Comprometido', 'Libre', ''], S().teams.map(function (t) { var lv = h('select', 'in'); lv.style.cssText = 'margin:0;padding:8px 12px;min-width:120px'; MAGNA.TIERS.forEach(function (x) { var o = h('option', null, x[1]); o.value = x[0]; if ((t.level || 'plata') === x[0]) o.selected = true; lv.appendChild(o); }); lv.onchange = function () { t.level = lv.value; commit('Nivel de ' + t.name + ': ' + lv.options[lv.selectedIndex].text); }; var cm = S().contracts.filter(function (c) { return c.teamId === t.id && act(c); }).reduce(function (s, c) { return s + c.salary; }, 0);
      return [h('b', null, t.name), lv, t.budget, cm, t.budget - cm, [btn('Ajustar', function () { ask('Bucks de ' + t.name, [{ k: 'b', label: 'Bucks disponibles', type: 'number', value: t.budget, min: 0 }], function (v) { var x = Number(v.b); if (!Number.isInteger(x) || x < 0 || x > 1e9) return 'Presupuesto no válido.'; t.budget = x; commit('Bucks actualizados'); }); })]]; })));
    var bar = h('div', 'bar2'); bar.appendChild(h('h2', 'x', 'Contratos')); bar.appendChild(h('div', 'sp')); bar.appendChild(btn('+ Nuevo contrato', function () {
      var ps = S().players.filter(function (p) { return p.teamId && !S().contracts.some(function (c) { return c.playerId === p.id && act(c); }); });
      if (!ps.length) return toast('No hay jugadores con equipo y sin contrato vigente.', true);
      ask('Nuevo contrato', [{ k: 'p', label: 'Jugador', type: 'select', options: ps.map(function (p) { return [p.id, p.name + ' (' + by(S().teams, p.teamId).name + ')']; }) }, { k: 's', label: 'Salario en Bucks (compromete el presupuesto de fichajes)', type: 'number', value: 0, min: 0 }, { k: 'e', label: 'Fin del contrato (opcional)', type: 'date' }], function (v) { var s = Number(v.s); if (!Number.isInteger(s) || s < 0 || s > 1e7) return 'Salario no válido.'; var p = by(S().players, Number(v.p));
        S().contracts.push({ id: MAGNA.id(), playerId: p.id, teamId: p.teamId, salary: s, ends: v.e || null }); commit('Contrato creado'); }, 'Crear'); }, 'o')); b.appendChild(bar);
    b.appendChild(table(['Jugador', 'Equipo', 'Salario', 'Vigencia', ''], S().contracts.map(function (c) { var p = by(S().players, c.playerId); return [p ? p.name : '—', MAGNA.teamName(c.teamId), c.salary, c.ends ? 'hasta ' + c.ends : 'indefinido', act(c) ? [btn('Terminar', function () { c.ends = today; commit('Contrato terminado'); }, 'd')] : 'terminado']; })));
  }
  return { econV: econV, mercadoV: mercadoV };
});
