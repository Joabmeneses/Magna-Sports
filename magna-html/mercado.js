'use strict';
// Fichajes: estado del mercado, últimos movimientos, presupuestos, lista de transferibles, goleadores y jugadores.
(function () {
  var h = M.h, all = [], f = 'all', q = '', sort = 'media', feedN = 8, cdTimer = null;
  var app = document.getElementById('mk');
  function fmt(n) { return String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function S() { return MAGNA.S; }
  function ts(s) { return s ? Date.parse(String(s).replace(' ', 'T') + 'Z') : NaN; }
  function ago(s) { var d = (Date.now() - ts(s)) / 1000; if (!(d >= 0)) return M.fdt(s); if (d < 60) return 'Hace un momento'; if (d < 3600) return 'Hace ' + Math.floor(d / 60) + ' min'; if (d < 86400) return 'Hace ' + Math.floor(d / 3600) + ' h'; if (d < 86400 * 7) { var n = Math.floor(d / 86400); return 'Hace ' + n + (n === 1 ? ' día' : ' días'); } return M.fdt(s); }
  function ago2(s) { var d = Math.max(0, Math.floor((ts(s) - Date.now()) / 1000)); return d < 3600 ? 'en ' + Math.max(1, Math.floor(d / 60)) + ' min' : d < 86400 ? 'en ' + Math.floor(d / 3600) + ' h' : 'en ' + Math.floor(d / 86400) + ' d'; }
  function activeOffers() { var ms = MAGNA.marketState(); if (!ms.open) return []; return (S().offers || []).filter(function (o) { if (o.status !== 'pending' && o.status !== 'countered') return false; var e = ts(o.exp) || ts(o.at) + 48 * 3600e3; return e > Date.now(); }); }
  function sec(title, note) { var x = h('h2', 'mk-s', title); if (note) x.appendChild(h('small', null, note)); return x; }

  // ---------- cabecera con estado del mercado ----------
  function head() {
    var ms = MAGNA.marketState(), w = h('header', 'mk-h'), a = h('div');
    a.appendChild(h('h1', null, 'Fichajes'));
    a.appendChild(h('p', null, 'Quién se mueve, quién está en venta y cuánto vale cada jugador. El precio sale de su media: entre mejor juega, más cuesta.'));
    w.appendChild(a);
    var st = h('div', 'mk-st' + (ms.open ? ' on' : '')), b = h('b'); b.appendChild(h('i')); b.appendChild(document.createTextNode(ms.open ? 'Mercado abierto' : ms.scheduled ? 'Abre pronto' : 'Mercado cerrado')); st.appendChild(b);
    st.appendChild(h('span', null, ms.open ? (ms.closes ? 'Los equipos pueden fichar hasta el ' + M.fdt(ms.closes) + '.' : 'Los equipos pueden fichar, vender y negociar.') : ms.scheduled ? 'Se abre el ' + M.fdt(ms.opens) + '.' : 'Por ahora no hay fichajes. La administración avisará cuando se abra.'));
    if (ms.open && ms.closes) { var cd = h('span', 'cd'); st.appendChild(cd); clearTimeout(cdTimer);
      setTimeout(function tick() { if (!document.body.contains(cd)) return; var s = Math.max(0, Math.floor((ts(ms.closes) - Date.now()) / 1000)); if (!s) return draw(); var d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60; cd.textContent = 'Cierra en ' + (d ? d + 'd ' : '') + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0'); cdTimer = setTimeout(tick, 1000); }, 0); }
    w.appendChild(st); return w;
  }

  // ---------- cifras ----------
  function kpis() {
    var free = all.filter(function (p) { return !p.team; }).length, sale = all.filter(function (p) { return p.sale; }).length, wk = Date.now() - 7 * 86400e3;
    var moves = (S().news || []).filter(function (n) { return n.kind === 'transfer' && ts(n.at) >= wk; }).length;
    var k = h('div', 'mk-kp'); [[free, 'Agentes libres', 'l'], [sale, 'En venta'], [activeOffers().length, 'Ofertas en curso'], [moves, 'Movimientos · 7 días']].forEach(function (x) { var d = h('div', x[2] || ''); d.appendChild(h('b', null, fmt(x[0]))); d.appendChild(h('small', null, x[1])); k.appendChild(d); });
    return k;
  }

  // ---------- movimientos + presupuestos ----------
  function feed() {
    var s = h('section'); s.appendChild(sec('Últimos movimientos'));
    var ev = (S().news || []).filter(function (n) { return n.kind === 'transfer' || n.kind === 'market'; });
    if (!ev.length) { s.appendChild(h('p', 'mk-em', 'Todavía no hay movimientos. Aquí aparecerá cada fichaje, venta y salida.')); return s; }
    var l = h('div', 'mk-feed');
    ev.slice(0, feedN).forEach(function (n, i) { var t = n.text || '', k = n.kind === 'market' ? 'sale' : /agente libre|deja /.test(t) ? 'out' : /pasa de/.test(t) ? '' : 'buy';
      var r = h('div', 'mk-ev ' + k); r.style.animationDelay = i * 30 + 'ms'; r.appendChild(h('i', null, k === 'sale' ? '$' : k === 'out' ? '←' : k === 'buy' ? '+' : '⇄'));
      var p = h('p'), m = t.match(/^(.+?) (ficha por|pasa de|deja|pone en venta a)/); if (m && n.kind !== 'market') { p.appendChild(h('b', null, m[1])); p.appendChild(document.createTextNode(t.slice(m[1].length))); } else p.textContent = t;
      var w = h('div'); w.appendChild(p); w.appendChild(h('time', null, ago(n.at))); r.appendChild(w); l.appendChild(r); });
    s.appendChild(l);
    if (ev.length > feedN) { var mo = h('button', 'mk-more', 'Ver más movimientos'); mo.type = 'button'; mo.onclick = function () { feedN += 12; draw(); }; s.appendChild(mo); }
    return s;
  }
  function budgets() {
    var s = h('section'); s.appendChild(sec('Bucks por equipo'));
    var ts0 = S().teams.slice().sort(function (a, b) { return (b.budget || 0) - (a.budget || 0); }), mx = ts0[0] ? ts0[0].budget || 1 : 1, l = h('div', 'mk-bud');
    if (!ts0.length) { s.appendChild(h('p', 'mk-em', 'Todavía no hay equipos.')); return s; }
    ts0.slice(0, 10).forEach(function (t, i) { var r = h('a', 'mk-br'); r.href = 'equipo.html?id=' + t.id; r.appendChild(h('span', null, i + 1)); r.appendChild(M.crest(t.id, t.name, 34, t.crest));
      var nm = h('div', 'nm'); nm.appendChild(h('b', null, t.name)); var bar = h('em'), bi = h('i'); bi.style.width = Math.max(3, Math.round((t.budget || 0) / mx * 100)) + '%'; bar.appendChild(bi); nm.appendChild(bar); r.appendChild(nm); r.appendChild(h('strong', null, fmt(t.budget || 0))); l.appendChild(r); });
    s.appendChild(l); return s;
  }

  // ---------- catálogo tipo libreto ----------
  function catalog() {
    var ph0 = MAGNA.marketState(); if (window.TABLERO && ph0.phased && ph0.phase >= 2 && ph0.phase <= 4) { var tw = h('section', 'mk-cat'); TABLERO.mount(tw); return tw; }
    var s = h('section', 'mk-cat'); s.appendChild(sec('El catálogo', 'PASA LAS PÁGINAS'));
    var tools = h('div', 'mk-tools'), qi = h('input', 'mk-q'); qi.placeholder = 'Buscar jugador o equipo en el catálogo…'; qi.setAttribute('aria-label', 'Buscar en el catálogo'); qi.value = q; tools.appendChild(qi);
    var so = h('select', 'mk-sort'); so.setAttribute('aria-label', 'Ordenar'); [['media', 'Mejor media'], ['price', 'Más caros'], ['cheap', 'Más baratos'], ['goals', 'Más goles'], ['name', 'Nombre']].forEach(function (x) { var o = h('option', null, x[1]); o.value = x[0]; if (x[0] === sort) o.selected = true; so.appendChild(o); }); tools.appendChild(so); s.appendChild(tools);
    var box = h('div'); s.appendChild(box);
    function cost(p) { return p.sale || p.price; }
    function build() {
      var cmp = { media: function (a, b) { return (b.avg_rating || 0) - (a.avg_rating || 0); }, price: function (a, b) { return cost(b) - cost(a); }, cheap: function (a, b) { return cost(a) - cost(b); }, goals: function (a, b) { return b.goals - a.goals; }, name: function (a, b) { return a.name.localeCompare(b.name); } }[sort];
      var l = all.filter(function (p) { return (!q || p.name.toLowerCase().indexOf(q) >= 0 || (p.team || '').toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) { return cmp(a, b) || a.name.localeCompare(b.name); });
      var R = MAGNA.mRules(), ch = [{ id: 'auc', title: 'En subasta', note: 'Agentes libres con subasta abierta: gana la puja más alta al terminar el tiempo.', color: '#ff7a2f', items: l.filter(function (p) { return !p.team && p.auction; }).sort(function (a, b) { return MAGNA.mTs(a.auction.ends) - MAGNA.mTs(b.auction.ends); }) },
        { id: 'sale', title: 'En venta', note: 'Inscritos en el mercado: los coaches pueden pedir negociar con ellos en la fase de ofertas.', color: '#ffd23f', items: l.filter(function (p) { return p.sale; }) },
        { id: 'free', title: 'Agentes libres', note: 'Sin equipo: los coaches abren una subasta desde su precio o los fichan ya por ' + String(R.buyNowX).replace('.', ',') + ' veces su precio.', color: '#2ee59d', items: l.filter(function (p) { return !p.team && !p.auction; }) }];
      // los que tienen equipo y no están en venta salen por nivel, solo para ver (sin opción de compra)
      MAGNA.TIERS.slice().reverse().forEach(function (t) { ch.push({ id: 't-' + t[0], title: 'Nivel ' + t[1], note: 'Tienen equipo y su coach no los vende: aparecen solo para ver su valor. Media ' + (t[2] || 10) + '+.', color: t[3], items: l.filter(function (p) { return p.team && !p.sale && p.tier.id === t[0]; }) }); });
      var ms = MAGNA.marketState(), d = new Date();
      LIBRETO.mount(box, { key: 'pub' + (q ? ':' + q : ''), title: 'Catálogo de fichajes', kicker: 'Magna Arena · Mercado', coverTitle: 'Catálogo de fichajes', edition: 'Edición ' + d.toLocaleDateString('es', { month: 'long', year: 'numeric' }) + (q ? ' · búsqueda: ' + q : ''),
        stamp: { on: ms.open, text: ms.open ? 'Mercado abierto' : ms.scheduled ? 'Abre el ' + M.fdt(ms.opens) : 'Mercado cerrado' },
        stats: [[fmt(l.length), 'Jugadores'], [fmt(ch[0].items.length), 'En subasta'], [fmt(ch[1].items.length), 'En venta'], [fmt(activeOffers().length), 'Ofertas en curso']],
        indexNote: 'Cada lote trae la media del jugador, sus números y su precio. Toca el nombre para ver su ficha completa. Pasa las páginas con las flechas, el teclado o deslizando.',
        empty: q ? 'Ningún jugador coincide con «' + q + '».' : 'Todavía no hay jugadores registrados.', chapters: ch, lot: lot });
    }
    function lot(p) {
      var dl = p.sale ? Math.round((p.sale / p.price - 1) * 100) : 0, tags = [];
      tags.push(p.deal ? ['Esperando su sí', 'hot'] : p.loan ? ['Prestado', ''] : p.sale ? ['En venta', 'sale'] : !p.team ? [p.auction ? 'En subasta' : 'Agente libre', p.auction ? 'hot' : 'free'] : [p.slot === 'reserve' ? 'Suplente' : 'Titular', '']);
      if (p.legend) tags.unshift(['Leyenda', 'legend']); if (p.sale && dl <= -10) tags.push(['Ganga', 'deal']); if (p.titles.length) tags.push([p.titles.length + (p.titles.length === 1 ? ' trofeo' : ' trofeos'), 'hot']);
      return LIBRETO.card({ name: p.name, pid: p.id, media: p.avg_rating, tier: p.tier.name, color: p.tier.color, team: p.team || 'Sin equipo', tags: tags,
        stats: [[p.matches, 'PJ'], [p.goals, 'Goles'], [p.mvp, 'MVP'], [p.nota == null ? '—' : String(p.nota).replace('.', ','), 'Nota']],
        price: p.auction ? (function (a) { var ld = a.bids[a.bids.length - 1]; return { label: 'Puja más alta · ' + MAGNA.teamName(ld.team), value: fmt(ld.amount), cls: 'sale', note: 'Termina ' + ago2(a.ends), noteCls: 'eq' }; })(p.auction)
          : p.sale ? { label: 'Precio de venta', value: fmt(p.sale), cls: 'sale', note: dl < -2 ? dl + '% de su valor' : dl > 2 ? '+' + dl + '% de su valor' : 'Precio justo', noteCls: dl < -2 ? 'lo' : dl > 2 ? 'hi' : 'eq' }
          : { label: (p.team ? 'Valor de mercado' : 'Puja inicial') + (p.trend ? ' · ' + (p.trend > 0 ? '↑ ' : '↓ ') + Math.abs(p.trend) + ' %' : ''), value: MAGNA.mFmt(p.price), note: p.loan ? 'Vuelve a ' + MAGNA.teamName(p.loan.from) + ' en ' + p.loan.left + ' p.' : p.team ? 'No está en venta' : !p.team ? (p.legend ? 'Solo subasta' : 'Ya: ' + MAGNA.mFmt(MAGNA.mNice(p.price * MAGNA.mRules().buyNowX))) : '', noteCls: p.trend > 0 ? 'lo' : p.trend < 0 ? 'hi' : 'eq' },
        open: function () { profile(p); } });
    }
    var tq = null; qi.addEventListener('input', function () { clearTimeout(tq); tq = setTimeout(function () { q = qi.value.trim().toLowerCase(); build(); }, 200); });
    so.onchange = function () { sort = so.value; build(); };
    build(); return s;
  }

  // ---------- goleadores ----------
  function scorers() {
    var s = h('section'); s.appendChild(sec('Goleadores'));
    var l = all.filter(function (p) { return p.goals > 0; }).sort(function (a, b) { return b.goals - a.goals || a.matches - b.matches; }).slice(0, 10);
    if (!l.length) { s.appendChild(h('p', 'mk-em', 'Aún no hay goles registrados. Aparecerán cuando se narren partidos en vivo.')); return s; }
    var g = h('div', 'mk-gl'); l.forEach(function (p, i) { var r = h('button', 'mk-gr'); r.type = 'button'; r.style.animationDelay = i * 35 + 'ms'; r.appendChild(h('span', 'n', i + 1)); var tx = h('div', 'tx'); tx.appendChild(h('b', null, p.name)); tx.appendChild(h('small', null, (p.team || 'Agente libre') + ' · ' + p.matches + ' PJ · ' + p.tier.name)); r.appendChild(tx); var gg = h('div', 'g', p.goals); gg.appendChild(h('small', null, 'GOLES')); r.appendChild(gg); r.onclick = function () { profile(p); }; g.appendChild(r); });
    s.appendChild(g); return s;
  }

  function tiers() {
    var s = h('section'); s.appendChild(sec('Niveles y precios'));
    var w = h('div', 'mk-tiers'); MAGNA.TIERS.forEach(function (t, i) { var nx = MAGNA.TIERS[i + 1], lo = t[2] || 10, hi = nx ? nx[2] - 1 : 113, d = h('div'); d.style.setProperty('--c', t[3]); d.appendChild(h('b', null, t[1])); d.appendChild(h('span', null, 'Media ' + lo + ' a ' + hi));
      var p0 = MAGNA.mPrice(lo), p1 = MAGNA.mPrice(hi); d.appendChild(h('strong', null, (p0 === p1 ? MAGNA.mFmt(p0) : MAGNA.mFmt(p0) + ' – ' + MAGNA.mFmt(p1)) + ' Bucks')); w.appendChild(d); });
    s.appendChild(w); return s;
  }

  // ---------- ficha ----------
  function profile(p) {
    M.modal(function (b) {
      var hd = h('div', 'mk-fh'); hd.style.setProperty('--kc', p.tier.color); hd.appendChild(h('div', 'mk-fm', p.avg_rating == null ? '—' : p.avg_rating));
      var x = h('div'), h3 = h('h3', 'x'); h3.appendChild(M.pn(p.name, p.id, { plain: true, title: true })); x.appendChild(h3); x.appendChild(h('p', null, (p.team || 'Agente libre') + (p.slot === 'reserve' ? ' · Suplente' : p.team ? ' · Titular' : '') + ' · ' + p.tier.name)); hd.appendChild(x); b.appendChild(hd);
      var v = h('div', 'mk-fv'); [[MAGNA.mFmt(p.price), p.team ? 'Valor de mercado' : 'Puja inicial', ''], p.sale ? [MAGNA.mFmt(p.sale), 'En venta por', 's'] : null, p.clause ? [MAGNA.mFmt(p.clause), 'Cláusula de rescisión', 's'] : null, p.auction ? [fmt(p.auction.bids[p.auction.bids.length - 1].amount) + ' B', 'Puja más alta', 's'] : null].forEach(function (k) { if (!k) return; var d = h('div', k[2]); d.appendChild(h('b', null, k[0])); d.appendChild(h('span', null, k[1])); v.appendChild(d); }); b.appendChild(v);
      var pp = MAGNA.by(S().players, p.id), F = MAGNA.mFactors(pp), D = MAGNA.mDemand(p.id), wy = h('div', 'mk-why');
      function pc(v) { var d = Math.round((v - 1) * 100); return d === 0 ? null : (d > 0 ? '+' : '−') + Math.abs(d) + ' %'; }
      wy.appendChild(h('b', null, 'Por qué vale ' + MAGNA.mFmt(p.price) + ' Bucks'));
      var wl = h('ul'); [['Media ' + (p.avg_rating == null ? '—' : p.avg_rating) + (p.legend ? ' (zona Leyenda: cada punto sobre 100 vale ×1,15)' : ''), 'base ' + MAGNA.mFmt(p.base)], ['Forma (últimos 5 partidos)', pc(F.form)], ['Rol: ' + (!p.team ? 'agente libre' : p.slot === 'reserve' ? 'suplente' : 'titular'), pc(F.role)], ['Experiencia (' + p.matches + ' partidos)', pc(F.exp)], ['Prestigio (títulos, MVP, Balón de Oro)', pc(F.prest)], ['Contrato', pc(F.contract)], [D.n ? D.n + (D.n === 1 ? ' equipo lo busca' : ' equipos lo buscan') : 'Demanda', pc(D.f)]].forEach(function (k) { if (k[1] == null) return; var li = h('li'); li.appendChild(h('span', null, k[0])); li.appendChild(h('em', /^\+/.test(k[1]) ? 'up' : /^−/.test(k[1]) ? 'dn' : '', k[1])); wl.appendChild(li); });
      wy.appendChild(wl); if (p.trend) wy.appendChild(h('small', null, 'Tendencia de los últimos días: ' + (p.trend > 0 ? '↑ ' : '↓ ') + Math.abs(p.trend) + ' %')); b.appendChild(wy);
      b.appendChild(h('p', 'mk-fn', p.deal ? 'Ya cerraron su traspaso a ' + MAGNA.teamName(p.deal.to) + ': falta que el jugador acepte.' : p.loan ? 'Está prestado en ' + p.team + ' y vuelve a ' + MAGNA.teamName(p.loan.from) + ' en ' + p.loan.left + (p.loan.left === 1 ? ' partido.' : ' partidos.') : !p.team ? (p.auction ? 'Está en subasta: gana la puja más alta cuando termine el tiempo.' : p.legend ? 'Es una leyenda libre: solo equipos Élite pueden pujar por él, en una subasta de ' + (MAGNA.mRules().auctionH * 2) + ' h.' : 'Es agente libre: un coach de su nivel o superior abre una subasta desde su valor o lo ficha ya por ' + MAGNA.mFmt(MAGNA.mNice(p.price * MAGNA.mRules().buyNowX)) + ' Bucks.') : p.sale ? p.team + ' lo vende: un coach lo puede comprar directo por ese precio, o hacer una oferta y negociar.' : 'Tiene equipo: los coaches le pueden hacer una oferta a ' + p.team + ', pedirlo a préstamo o pagar su cláusula, y entonces se va aunque su coach no quiera.'));
      var st = h('div', 'mk-fs'); [[p.matches, 'Partidos'], [p.wins + '-' + p.losses, 'V-D'], [p.goals, 'Goles'], [p.mvp, 'MVP'], [p.nota == null ? '—' : String(p.nota).replace('.', ','), 'Nota'], [p.titles.length, p.titles.length === 1 ? 'Trofeo' : 'Trofeos']].forEach(function (k) { var d = h('div'); d.appendChild(h('b', null, k[0])); d.appendChild(h('span', null, k[1])); st.appendChild(d); }); b.appendChild(st);
      if (window.ACCOUNTS && ACCOUNTS.playerBits) ACCOUNTS.playerBits().then(function (o) { if (o[p.id] == null) return; var d = h('div'); d.appendChild(h('b', null, fmt(o[p.id]))); d.appendChild(h('span', null, 'Bits')); st.appendChild(d); }, function () {});
      var pl = h('a', 'mk-btn l', 'Ver perfil completo →'); pl.href = M.profileUrl(p.id); b.appendChild(pl);
      if (p.titles.length) b.appendChild(h('p', 'mk-fn', 'Campeón de ' + p.titles.join(', ') + '. Sus títulos le aseguran una media de al menos ' + p.floor + '.'));
      if (p.salary_bits != null) b.appendChild(h('p', 'mk-fn', 'Contrato: ' + fmt(p.salary_bits) + ' Bits'));
      var games = (MAGNA.playerStats()[p.id] || {}).games || [];
      b.appendChild(h('h3', 'x', 'Últimos partidos'));
      if (!games.length) { b.appendChild(h('p', 'mk-fn', 'Todavía no tiene partidos narrados en vivo.')); return; }
      var ml = h('div', 'mk-fl'); games.slice(-6).reverse().forEach(function (id) { var m = MAGNA.by(S().matches, id); if (!m) return; var gl = (m.live.ev || []).filter(function (e) { return e.k === 'goal' && e.player === p.id; }).length, r = h('div'); r.appendChild(h('b', null, MAGNA.teamName(m.home) + ' ' + m.hs + ' - ' + m.as + ' ' + MAGNA.teamName(m.away))); r.appendChild(h('time', null, (gl ? gl + (gl > 1 ? ' goles' : ' gol') + ' · ' : '') + (m.live.mvp === p.id ? 'MVP · ' : '') + (m.live.ratings && m.live.ratings[p.id] != null ? 'Nota ' + String(m.live.ratings[p.id]).replace('.', ',') + ' · ' : '') + M.fdt(m.at))); ml.appendChild(r); }); b.appendChild(ml);
    });
  }

  function draw() {
    app.innerHTML = '';
    app.appendChild(head()); app.appendChild(catalog());
    var two = h('div', 'mk-two'); two.appendChild(feed()); two.appendChild(budgets()); app.appendChild(two);
    app.appendChild(scorers()); app.appendChild(tiers());
    var n = h('p', 'note'); n.appendChild(h('b', null, 'Cómo funciona. ')); n.appendChild(document.createTextNode('El valor de cada jugador sale de su media (de 10 a 113), su forma, su rol, su experiencia, su prestigio, su contrato y cuántos equipos lo buscan. Por los agentes libres se puja en subastas de ' + MAGNA.mRules().auctionH + ' h; a los que tienen equipo solo se les puede comprar si su coach los pone en venta; los demás aparecen solo para ver. En cada venta el mercado se queda con el ' + MAGNA.mRules().fee + ' %, y si el jugador tiene cuenta, él también decide. ')); var gl = h('a', null, 'Lee la guía completa del mercado →'); gl.href = 'guia-mercado.html'; gl.style.color = 'var(--lime)'; n.appendChild(gl); app.appendChild(n);
    app.appendChild(h('p', 'foot', 'Magna Sports es una comunidad independiente y gratuita. No es una plataforma oficial de Supercell ni está afiliada a ella. Los Bits y los Bucks son monedas ficticias sin valor real.'));
  }
  var lastTick = 0;
  function tick() { if (!MAGNA.mDue || !MAGNA.mDue() || Date.now() - lastTick < 60000 || !window.MAGNA_SB) return; lastTick = Date.now(); MAGNA_SB().then(function (c) { return c.rpc('market_tick'); }).then(function (r) { if (r && r.data && window.ACCOUNTS && ACCOUNTS.pullState) ACCOUNTS.pullState(); }).catch(function () {}); }
  function load() { M.get('/api/public/market').then(function (d) { all = d.players || []; draw(); tick(); }); }
  app.appendChild(M.skel ? M.skel(4) : h('p', 'mk-em', 'Cargando…'));
  load(); var rt = null; window.addEventListener('magna:update', function () { clearTimeout(rt); rt = setTimeout(load, 300); });
})();
