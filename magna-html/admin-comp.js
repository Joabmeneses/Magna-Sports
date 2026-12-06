'use strict';
// Panel de administración · módulo «comp»: se descarga solo al abrir su sección (lo carga admin.js).
ADMIN_MOD('comp', function (A) {
  var resultDlg = A.resultDlg, matchDlg = A.matchDlg, streamDlg = A.streamDlg;
  var $ = A.$, ibtn = A.ibtn, ppSum = A.ppSum, stack = A.stack, S = A.S, ask = A.ask, banner = A.banner, btn = A.btn, by = A.by, commit = A.commit, confirmBox = A.confirmBox, dialog = A.dialog, evRpc = A.evRpc, go = A.go, h = A.h, nk = A.nk, okName = A.okName, render = A.render, rr = A.rr, table = A.table, toast = A.toast;
  function predDlg(c) {
    dialog('🔮 Predicciones · ' + c.name, function (b, close) {
      b.appendChild(h('p', 'sub', 'Puntos: campeón +' + PRED.CHAMP + ', play-off +1, octavos +2, cuartos +3, semis +4, final +6. Los premios se entregan como regalo de Bits con notificación.'));
      var list = h('div', 'up'); list.appendChild(M.skel(3)); b.appendChild(list); var R = [];
      var pz = h('div', 'two2'), amt = [1000, 500, 250].map(function (v, i) { var f = h('label', 'f'); f.appendChild(h('span', null, (i + 1) + 'º lugar (Bits)')); var inp = h('input', 'in'); inp.type = 'number'; inp.min = 0; inp.max = 100000; inp.value = v; f.appendChild(inp); pz.appendChild(f); return inp; });
      var err = h('p', 'err'), row = h('div', 'row'), pay; row.appendChild(btn('Cerrar', close));
      row.appendChild(pay = btn('🎁 Entregar premios', function () {
        var top = R.filter(function (x) { return x.pts > 0; }).slice(0, 3); if (!top.length) return err.textContent = 'Nadie tiene puntos todavía.';
        var done = c.state && c.state.phase === 'done';
        confirmBox('¿Entregar los premios?', (done ? '' : '⚠ El torneo todavía no termina. ') + top.map(function (x, i) { return (i + 1) + 'º ' + x.n + ' (' + x.pts + ' pts): ' + (Number(amt[i].value) || 0) + ' Bits'; }).join(' · ') + '. Si hay empate en puntos, gana quien tenga más aciertos.', 'Entregar', function () {
          pay.disabled = true; var chain = Promise.resolve();
          top.forEach(function (x, i) { var v = Math.round(Number(amt[i].value) || 0); if (v <= 0) return; chain = chain.then(function () { return ACCOUNTS.gift([x.id], v, '🔮 Predicción de la llave · ' + c.name + ': ' + (i + 1) + 'º lugar con ' + x.pts + ' puntos'); }); });
          chain.then(function () { c.predPaid = MAGNA.now(); commit('Premios entregados'); close(); }, function (e) { pay.disabled = false; err.textContent = (e && e.message) || 'No se pudo entregar'; }); }); }, 'o'));
      b.appendChild(h('h3', 'x', 'Premios')); b.appendChild(pz); if (c.predPaid) b.appendChild(h('p', 'hint', '✔ Ya entregaste premios el ' + new Date(c.predPaid.replace(' ', 'T') + 'Z').toLocaleString('es') + '.')); b.appendChild(err); b.appendChild(row);
      evRpc('admin_pred_board', { p_tour: c.id }).then(function (L) { list.innerHTML = '';
        R = (L || []).map(function (x) { var s2 = PRED.score(c, x.picks); return { id: x.account_id, n: x.display_name, pts: s2.pts, hits: s2.hits, picks: (x.picks || []).length, raw: x.picks || [], sent: x.sent_at || null }; }).sort(function (a, z) { return z.pts - a.pts || z.hits - a.hits || (z.sent ? 1 : 0) - (a.sent ? 1 : 0) || a.n.localeCompare(z.n); });
        if (!R.length) { list.appendChild(h('p', 'sub', 'Nadie ha jugado todavía.')); return; }
        var nS = R.filter(function (x) { return x.sent; }).length; list.appendChild(h('p', 'sub', nS + ' de ' + R.length + (R.length === 1 ? ' persona envió' : ' personas enviaron') + ' su predicción. Toca una fila para revisarla.'));
        R.slice(0, 60).forEach(function (x, i) { var r = h('button', 'ur'); r.type = 'button'; r.style.cssText = 'width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit;background:none;border:0'; r.appendChild(h('b', null, '#' + (i + 1))); var w = h('div', 'w'); w.appendChild(h('b', null, x.n));
          w.appendChild(h('small', null, (x.sent ? '📨 Enviada ' + new Date(x.sent).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '✏️ Sin enviar') + ' · ' + x.hits + ' aciertos · ' + x.picks + ' elecciones')); r.appendChild(w); r.appendChild(h('b', null, x.pts + ' pts'));
          r.onclick = function () { predReview(c, x); }; list.appendChild(r); });
      }, function (e) { list.innerHTML = ''; list.appendChild(h('p', 'err', /function|does not exist|schema/i.test((e && e.message) || '') ? 'Falta activar las predicciones en Supabase (archivo predicciones.sql).' : (e && e.message) || 'No se pudo cargar')); });
    });
  }
  // revisar la predicción de una persona: campeón, fase de liga, cuadro y cruces, con lo que acertó
  function predReview(c, x) { var TN = MAGNA.teamName;
    dialog('🔮 ' + x.n, function (b) {
      b.appendChild(h('p', 'sub', (x.sent ? '📨 Enviada el ' + new Date(x.sent).toLocaleString('es') + ' · ya no la puede cambiar.' : '✏️ Todavía no la envía: puede seguir cambiándola.') + ' ' + x.pts + ' pts · ' + x.hits + ' aciertos.'));
      function sec(tt) { b.appendChild(h('h3', 'x', tt)); var d = h('div'); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px'; b.appendChild(d); return d; }
      function chip(d, txt, ok) { var s = h('span', null, txt); s.style.cssText = 'padding:6px 10px;border:1px solid ' + (ok === true ? 'rgba(46,229,157,.6)' : ok === false ? 'rgba(255,90,106,.6)' : 'rgba(255,255,255,.18)') + ';background:' + (ok === true ? 'rgba(46,229,157,.12)' : ok === false ? 'rgba(255,90,106,.1)' : 'rgba(255,255,255,.04)') + ';font:600 12.5px Archivo,sans-serif'; d.appendChild(s); }
      var P = x.raw, ch = P.filter(function (p) { return p.k === 'champion'; })[0], done = c.state && c.state.phase === 'done';
      if (ch) chip(sec('🏆 Campeón'), TN(ch.p), done ? c.state.champion === ch.p : null);
      var zz = P.filter(function (p) { return p.k === 'zone'; }); if (zz.length) { var ZF = PRED.zoneDone(c) ? PRED.zoneOf(c) : null, d1 = sec('📋 Fase de liga'); zz.sort(function (a, z) { return a.p - z.p; }).forEach(function (p) { chip(d1, (p.p === 1 ? 'Directo: ' : 'Play-off: ') + TN(p.r), ZF ? ZF[p.r] === p.p : null); }); }
      var ko = P.filter(function (p) { return p.k === 'ko'; }); if (ko.length) { var by = {}; ko.forEach(function (p) { var cd = Math.floor(p.r / 100000); (by[cd] = by[cd] || []).push(p.r % 100000); });
        Object.keys(by).map(Number).sort(function (a, z) { return (a === 1 ? 99 : a) < (z === 1 ? 99 : z) ? 1 : -1; }).forEach(function (cd) { var d2 = sec('⚔️ Pasan ' + (cd === 1 ? 'el play-off' : cd === 2 ? 'la final (campeón)' : MAGNA.koName(cd).toLowerCase())); by[cd].forEach(function (tm) { chip(d2, TN(tm), PRED.koResult(c, cd, tm)); }); }); }
      var ti = P.filter(function (p) { return p.k === 'tie'; }); if (ti.length) { var d3 = sec('⚔️ Llaves'); ti.sort(function (a, z) { return z.r - a.r; }).forEach(function (p) { var tt = PRED.tieAt(c, p.r); chip(d3, (tt ? tt.round : 'Llave') + ' ' + (p.r % 100 + 1) + ': ' + TN(p.p), tt && tt.win != null ? tt.win === p.p : null); }); }
      var mm = P.filter(function (p) { return p.k === 'match'; }); if (mm.length) { var d4 = sec('⚔️ Cruces'); mm.forEach(function (p) { var m = MAGNA.by(S().matches, p.r), w = m && PRED.winner(m); chip(d4, (m ? TN(m.home) + ' vs ' + TN(m.away) + ' → ' : '') + TN(p.p), w != null ? w === p.p : null); }); }
    });
  }
  function compV(b, kind) {
    var L = kind === 'leagues', list = S()[kind], word = L ? 'liga' : 'torneo', typ = L ? 'league' : 'tournament';
    var SC = { draft: '#8c8c9c', active: '#2ee59d', paused: '#ffd23f', finished: '#8b5cf6' };
    var MS = function (c) { return S().matches.filter(function (m) { return m.type === typ && m.cid === c.id && m.status !== 'cancelled'; }); };
    var act = list.filter(function (c) { return c.status === 'active'; }).length, done = list.filter(function (c) { return c.status === 'finished'; }).length, pend = 0, fin0 = 0;
    list.forEach(function (c) { MS(c).forEach(function (m) { if (m.status === 'finished') fin0++; else pend++; }); });
    ppSum(b, [[list.length, L ? 'Ligas' : 'Torneos', '#8b5cf6'], [act, 'En curso', '#2ee59d'], [pend, 'Partidos por jugar', '#22d3ee'], [done, 'Finalizad' + (L ? 'as' : 'os'), '#ffd23f']]);
    var bar = h('div', 'pp-bar'); bar.appendChild(h('p', 'cp-hint', L ? 'Cada liga suma puntos por victoria y derrota. Entra a «Gestionar» para equipos, calendario y estado.' : 'Elige el formato y los equipos: el calendario y los cruces se generan solos.')); var acts = h('div', 'pp-acts'); acts.appendChild(btn('+ Crear ' + word, function () { L ? newLeague() : newTour(); }, 'o')); if (L && list.some(function (c) { return Number(c.div) > 0; })) acts.appendChild(btn('🔁 Nueva temporada', newSeason)); bar.appendChild(acts); b.appendChild(bar);
    if (!list.length) { var em = h('div', 'mc-empty'); em.appendChild(h('b', null, L ? 'Aún no hay ligas' : 'Aún no hay torneos')); em.appendChild(h('small', null, L ? 'Crea la primera y añade los equipos.' : 'Pulsa «Crear torneo»: eliges el formato (Champions, Mundial, eliminatoria o todos contra todos), los equipos y el calendario se genera solo.')); em.appendChild(btn('+ Crear ' + word, function () { L ? newLeague() : newTour(); }, 'o')); b.appendChild(em); return; }
    var grid = h('div', 'cp-grid');
    list.slice().sort(function (x, y) { var o = { active: 0, paused: 1, draft: 2, finished: 3 }; return (o[x.status] - o[y.status]) || x.name.localeCompare(y.name); }).forEach(function (c, i) {
      var F = !L && ($.TF[c.format] || $.TF.knockout), ms = MS(c), f = ms.filter(function (m) { return m.status === 'finished'; }).length, lv = ms.filter(function (m) { return m.status === 'live'; }).length, pc = ms.length ? Math.round(f / ms.length * 100) : 0;
      var col = L ? '#8b5cf6' : c.format === 'champions' ? '#22d3ee' : c.format === 'groups_knockout' ? '#2ee59d' : c.format === 'round_robin' ? '#ff4fa3' : '#ffd23f';
      var cd = h('div', 'cp-c cp-' + c.status); cd.style.setProperty('--cc', col); cd.style.setProperty('--sc', SC[c.status] || '#8c8c9c'); cd.style.animationDelay = i * 40 + 'ms';
      var hd = h('div', 'cp-hd'); hd.appendChild(h('span', 'cp-ic', L ? '🏅' : F.i)); var nm = h('div', 'cp-nm'); nm.appendChild(h('b', null, c.name)); nm.appendChild(h('small', null, L ? (c.edition ? c.edition + ' · ' : '') + (Number(c.div) ? divName(c.div) + ' · ' : '') + 'Liga · victoria ' + c.config.win + ' pts · derrota ' + c.config.loss : F.n + (c.best_of > 1 ? ' · al mejor de ' + c.best_of : ''))); hd.appendChild(nm);
      hd.appendChild(h('span', 'cp-st', (lv ? '● ' : '') + ($.ST[c.status] || c.status))); cd.appendChild(hd);
      var mid = h('div', 'cp-mid'); mid.appendChild(stack(c.teamIds, 7)); mid.appendChild(h('small', null, c.teamIds.length + (c.teamIds.length === 1 ? ' equipo' : ' equipos'))); cd.appendChild(mid);
      if (!L) { var sp = steps(c), ix = stepIx(c), stw = h('div', 'cp-steps'); sp.forEach(function (x, k) { var d = h('span', k < ix ? 'ok' : k === ix ? 'on' : null); d.title = x; d.appendChild(h('i')); d.appendChild(h('em', null, x)); stw.appendChild(d); }); cd.appendChild(stw); }
      var pr = h('div', 'cp-pr'), pb = h('div', 'cp-bar'), pf = h('i'); pb.appendChild(pf); pr.appendChild(pb); pr.appendChild(h('small', null, ms.length ? f + ' de ' + ms.length + ' partidos jugados' + (lv ? ' · ' + lv + ' en vivo' : '') : 'Sin calendario todavía')); cd.appendChild(pr);
      requestAnimationFrame(function () { requestAnimationFrame(function () { pf.style.width = pc + '%'; }); });
      var lead = null; if (L && f) { var tb = MAGNA.standings(Object.assign({ kind: 'league' }, c))[0]; if (tb) lead = [tb.team_id, tb.pts + ' pts · ' + tb.g + 'V ' + tb.p + 'D', c.status === 'finished' ? 'Campeón' : 'Líder']; }
      if (!L && c.state && c.state.phase === 'done' && c.state.champion) lead = [c.state.champion, 'Ganó el torneo', 'Campeón'];
      var ph = h('div', 'cp-ld'); if (lead) { ph.appendChild(M.crest(lead[0], MAGNA.teamName(lead[0]), 34)); var lt = h('div'); lt.appendChild(h('small', null, lead[2] === 'Campeón' ? '🏆 ' + lead[2] : '👑 ' + lead[2])); lt.appendChild(h('b', null, MAGNA.teamName(lead[0]))); ph.appendChild(lt); ph.appendChild(h('em', null, lead[1])); } else ph.appendChild(h('small', null, L ? (c.status === 'draft' ? 'Borrador: añade equipos y actívala' : 'Aún no hay resultados') : 'Fase: ' + phaseLabel(c))); cd.appendChild(ph);
      if (!L) { var lp1 = legsPanel(c); if (lp1) { var lgL = lp1.querySelector('.lg-l'); if (lgL) { lgL.classList.add('lg-card'); cd.appendChild(lgL); } } }
      var ft = h('div', 'cp-ft'), g = btn(c.status === 'draft' ? '⚙ Configurar' : '⚙ Gestionar', function () { L ? compDlg(kind, c.id) : tourDlg(c.id); }, 'o'); ft.appendChild(g);
      if (!L && F.p) { var pg = ibtn('open', 'Ver página', function () { window.open(F.p, '_blank'); }); ft.appendChild(pg); }
      if (L) ft.appendChild(ibtn('open', 'Ver tabla', function () { window.open('ligas.html', '_blank'); }));
      cd.appendChild(ft); cd.onclick = function (e) { if (e.target.closest('button')) return; L ? compDlg(kind, c.id) : tourDlg(c.id); };
      grid.appendChild(cd); });
    b.appendChild(grid);
  }
  function newComp(kind) {
    var L = kind === 'leagues', f = [{ k: 'n', label: 'Nombre', maxlength: 40 }, { k: 'd', label: 'Descripción (opcional)', type: 'textarea' }];
    if (L) f.push({ k: 'w', label: 'Puntos por victoria', type: 'number', value: 3, min: 1, max: 10 }, { k: 'l', label: 'Puntos por derrota', type: 'number', value: 0, min: 0, max: 9 });
    else f.push({ k: 'f', label: 'Formato', type: 'select', value: 'knockout', options: [['knockout', 'Eliminatoria directa'], ['round_robin', 'Todos contra todos'], ['groups_knockout', 'Mundial: fase de grupos + eliminatoria'], ['champions', 'Champions: liga ida y vuelta + play-off + eliminatoria']] }, { k: 'g', label: 'Número de grupos (solo formato Mundial)', type: 'select', value: 4, options: [[1, '1 grupo'], [2, '2 grupos'], [3, '3 grupos'], [4, '4 grupos'], [5, '5 grupos'], [6, '6 grupos'], [7, '7 grupos'], [8, '8 grupos']] }, { k: 'q', label: 'Clasifican por grupo (solo formato Mundial)', type: 'select', value: 2, options: [[1, 'El 1.º'], [2, 'Los 2 primeros'], [3, 'Los 3 primeros'], [4, 'Los 4 primeros']] }, { k: 'b', label: 'Series (sin empates)', type: 'select', value: 3, options: [[1, 'A 1 partida'], [3, 'Al mejor de 3'], [5, 'Al mejor de 5'], [7, 'Al mejor de 7']] }, { k: 'r', label: 'Reglas (opcional)', type: 'textarea' });
    ask('Crear ' + (L ? 'liga' : 'torneo'), f, function (v) {
      var n = okName(v.n, 2, 40); if (!n) return 'Nombre no válido (2 a 40 caracteres).'; if (S()[kind].some(function (c) { return nk(c.name) === nk(n); })) return 'Ya existe uno con ese nombre.';
      var c = { id: MAGNA.id(), name: n, description: (v.d || '').slice(0, 500), status: 'draft', teamIds: [] };
      if (L) { var w = Number(v.w), l = Number(v.l); if (!(Number.isInteger(w) && Number.isInteger(l) && w > l && l >= 0)) return 'Los puntos por victoria deben ser mayores que por derrota (no hay empates).'; c.config = { win: w, loss: l }; }
      else { c.format = v.f; c.best_of = Number(v.b); c.rules = (v.r || '').slice(0, 2000); c.state = null; if (v.f === 'groups_knockout') { c.gcfg = { n: Number(v.g), q: Number(v.q) }; if (c.gcfg.n * c.gcfg.q < 2) return 'Con 1 grupo deben clasificar al menos 2 equipos.'; } }
      S()[kind].push(c); MAGNA.addNews((L ? 'league' : 'tournament') + '_created', 'Se crea ' + (L ? 'la liga' : 'el torneo') + ': ' + n + '.'); commit('Creado'); }, 'Crear');
  }
  // ---------- crear liga: asistente (nombre, equipos, puntos y calendario automático) ----------
  function leagueCal(c, legs) { var R = rr(c.teamIds), n = R.length, out = 0;
    R.forEach(function (ps, i) { ps.forEach(function (p) { S().matches.push({ id: MAGNA.id(), type: 'league', cid: c.id, round: 'Jornada ' + (i + 1), home: p[0], away: p[1], at: null, status: 'scheduled', hs: null, as: null }); out++; }); });
    if (legs === 2) R.forEach(function (ps, i) { ps.forEach(function (p) { S().matches.push({ id: MAGNA.id(), type: 'league', cid: c.id, round: 'Jornada ' + (n + i + 1), home: p[1], away: p[0], at: null, status: 'scheduled', hs: null, as: null }); out++; }); });
    return out; }
  // ---------- crear liga: «Arma tu liga», como el menú de un videojuego ----------
  var LG_COL = ['#7c4dff', '#ff5a6a', '#22d3ee', '#2ee59d', '#ffc400', '#ff8a3d', '#ff6ad5', '#e9e6f2'];
  var LG_IC = [['shield', 'Escudo'], ['star', 'Estrella'], ['crown', 'Corona'], ['bolt', 'Rayo'], ['flame', 'Llama']];
  var DIVS = [[0, 'Sin división'], [1, 'Primera'], [2, 'Segunda'], [3, 'Tercera'], [4, 'Cuarta'], [5, 'Quinta']];
  function divName(d) { var x = DIVS.filter(function (z) { return z[0] === Number(d); })[0]; return x && x[0] ? x[1] + ' división' : ''; }
  function fullName(n, e) { e = String(e || '').trim(); return n + (e ? ' · ' + e : ''); }
  function nameTaken(n, e, skip) { var k = nk(fullName(n, e)); return S().leagues.some(function (c) { return c !== skip && nk(MAGNA.compName(c)) === k; }); }
  var LG_SUG = ['Liga Magna', 'Superliga', 'Liga Élite', 'Liga Relámpago', 'Liga de Invierno', 'Primera División'];
  function lgEmblem(name, col, ic, size) { var NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 100 112'); sv.setAttribute('width', size); sv.setAttribute('height', Math.round(size * 1.12)); sv.setAttribute('aria-hidden', 'true');
    var ini = String(name || '?').replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9 ]/g, '').split(/\s+/).filter(Boolean).map(function (w) { return w[0]; }).join('').slice(0, 3).toUpperCase() || '?';
    var sym = { shield: '', star: '<path d="M50 14l5 10 11 1.6-8 7.8 1.9 11L50 39.2 40.1 44.4 42 33.4l-8-7.8L45 24z" fill="#fff" opacity=".9"/>', crown: '<path d="M33 40l4-17 8 9 5-12 5 12 8-9 4 17z" fill="#fff" opacity=".9"/>', bolt: '<path d="M54 12L38 36h10l-4 16 16-25H50z" fill="#fff" opacity=".9"/>', flame: '<path d="M50 12c6 9 12 13 12 22a12 12 0 0 1-24 0c0-5 3-8 5-11 1 4 3 6 5 6-1-6 0-11 2-17z" fill="#fff" opacity=".9"/>' }[ic] || '';
    sv.innerHTML = '<defs><linearGradient id="lgg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>' +
      '<path d="M50 4l40 12v34c0 28-18 47-40 58C28 97 10 78 10 50V16z" fill="' + col + '" stroke="#fff" stroke-width="4"/><path d="M50 4l40 12v34c0 28-18 47-40 58C28 97 10 78 10 50V16z" fill="url(#lgg)"/>' +
      '<path d="M18 58h64" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>' + sym +
      '<text x="50" y="' + (sym ? 86 : 72) + '" text-anchor="middle" font-family="Anton,Impact,Archivo,sans-serif" font-weight="900" font-size="' + (ini.length > 2 ? 22 : 28) + '" fill="#fff" letter-spacing="1">' + ini + '</text>';
    return sv; }
  function lgCss() { if (document.getElementById('lg-css')) return; var st = document.createElement('style'); st.id = 'lg-css'; st.textContent =
    '.md:has(.lgw){width:min(980px,96vw)!important;max-width:none!important;padding:0!important;overflow:hidden;background:#0d0c12!important;border:1px solid rgba(241,238,247,.12)!important}.md:has(.lgw)>h3{display:none}.md:has(.lgw)>.close{position:absolute;top:14px;right:14px;z-index:5}' +
    '.lgw{--lc:#7c4dff;color:#f1eef7;display:grid;grid-template-columns:280px minmax(0,1fr);grid-template-rows:minmax(0,1fr);height:min(720px,calc(100vh - 90px));height:min(720px,calc(100dvh - 90px));min-height:0;max-height:none}' +
    '.lg-side{position:relative;padding:26px 22px;background:radial-gradient(120% 70% at 50% 0%,color-mix(in srgb,var(--lc) 45%,transparent),transparent 70%),#121019;border-right:1px solid rgba(241,238,247,.1);display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;overflow:hidden}' +
    '.lg-side:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.03) 0 2px,transparent 2px 16px);pointer-events:none}' +
    '.lg-k{font:700 10px/1 "JetBrains Mono",monospace;letter-spacing:.24em;text-transform:uppercase;color:#b9b1d4}.lg-em{filter:drop-shadow(0 16px 26px rgba(0,0,0,.6));animation:lgFl 4s ease-in-out infinite}.lg-em.pop{animation:lgPop .5s cubic-bezier(.3,1.6,.5,1)}' +
    '@keyframes lgFl{50%{transform:translateY(-6px) rotate(-2deg)}}@keyframes lgPop{0%{transform:scale(.8) rotate(-8deg)}100%{transform:none}}' +
    '.lg-nm{font:900 26px/1 Anton,Impact,Archivo,sans-serif;text-transform:uppercase;letter-spacing:.01em;word-break:break-word}.lg-st{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;margin-top:4px}.lg-st div{padding:10px 6px;border:1px solid rgba(241,238,247,.12);background:rgba(0,0,0,.25)}.lg-st b{display:block;font:900 24px Anton,Impact,sans-serif}.lg-st small{font:600 9px "JetBrains Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:#a49dbb}' +
    '.lg-roster{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin-top:auto;min-height:30px}.lg-roster .cr{animation:lgIn .35s cubic-bezier(.3,1.6,.5,1)}@keyframes lgIn{from{transform:translateY(-30px) scale(.4);opacity:0}}' +
    '.lg-main{display:flex;flex-direction:column;min-width:0;min-height:0}.lg-steps{display:flex;gap:0;border-bottom:1px solid rgba(241,238,247,.1);padding:0 60px 0 18px;overflow-x:auto}.lg-steps span{flex:none;padding:16px 12px 13px;font:700 10.5px "JetBrains Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#7d7692;border-bottom:3px solid transparent}.lg-steps span.on{color:#fff;border-color:var(--lc)}.lg-steps span.ok{color:#2ee59d}' +
    '.lg-body{flex:1;overflow-y:auto;padding:22px 24px}.lg-q{margin:0 0 6px!important;font:900 34px/1 Anton,Impact,Archivo,sans-serif!important;text-transform:uppercase!important;letter-spacing:.01em!important;color:#fff!important}.lg-sub{margin:0 0 18px;color:#a49dbb;font-size:13.5px}' +
    '.lg-in{width:100%;box-sizing:border-box;padding:14px 16px;font:900 26px Anton,Impact,Archivo,sans-serif;text-transform:uppercase;color:#fff;background:#17151e;border:2px solid rgba(241,238,247,.14);outline:0}.lg-in:focus{border-color:var(--lc)}' +
    '.lg-chips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 18px}.lg-chips button{all:unset;cursor:pointer;padding:7px 11px;font:600 12px Archivo,sans-serif;border:1px solid rgba(241,238,247,.16);color:#d9d4e6}.lg-chips button:hover{border-color:var(--lc);color:#fff}' +
    '.lg-lb{display:block;margin:16px 0 8px;font:700 10px "JetBrains Mono",monospace;letter-spacing:.18em;text-transform:uppercase;color:#a49dbb}.lg-cols{display:flex;gap:8px;flex-wrap:wrap}.lg-cols button{all:unset;cursor:pointer;width:36px;height:36px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 3px rgba(0,0,0,.25);transition:transform .15s}.lg-cols button.on{box-shadow:0 0 0 3px #0d0c12,0 0 0 6px #fff;transform:scale(1.08)}' +
    '.lg-ics{display:flex;gap:8px;flex-wrap:wrap}.lg-ics button{all:unset;cursor:pointer;display:grid;justify-items:center;gap:4px;padding:8px 10px;border:1px solid rgba(241,238,247,.14);font:600 10px "JetBrains Mono",monospace;color:#cfc9de}.lg-ics button.on{border-color:var(--lc);background:color-mix(in srgb,var(--lc) 18%,transparent);color:#fff}' +
    '.lg-tb{display:flex;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap}.lg-tb .n{font:900 30px Anton,Impact,sans-serif;color:var(--lc)}.lg-tb .sp{flex:1}' +
    '.lg-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}.lg-c{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:grid;justify-items:center;gap:8px;padding:16px 8px 12px;background:linear-gradient(170deg,#1c1a25,#121019);border:2px solid rgba(241,238,247,.08);text-align:center;transition:transform .2s,border-color .2s;overflow:hidden}' +
    '.lg-c:hover{transform:translateY(-3px);border-color:rgba(241,238,247,.25)}.lg-c b{font:800 13px Archivo,sans-serif;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lg-c small{font:600 9.5px "JetBrains Mono",monospace;color:#a49dbb}' +
    '.lg-c.on{border-color:var(--lc);background:linear-gradient(170deg,color-mix(in srgb,var(--lc) 28%,#1c1a25),#121019)}.lg-c.on:after{content:"FICHADO";position:absolute;top:12px;right:-26px;transform:rotate(35deg);padding:3px 30px;font:900 10px Anton,Impact,sans-serif;letter-spacing:.12em;color:#0d0c12;background:#2ee59d;animation:lgSt .3s cubic-bezier(.3,1.8,.5,1)}@keyframes lgSt{from{transform:rotate(35deg) scale(2);opacity:0}}' +
    '.lg-c[disabled]{opacity:.4;cursor:not-allowed}.lg-c[disabled]:hover{transform:none}' +
    '.lg-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.lg-o{all:unset;box-sizing:border-box;cursor:pointer;display:grid;gap:6px;padding:16px 14px;border:2px solid rgba(241,238,247,.1);background:#15131c;transition:border-color .2s,transform .2s}.lg-o:hover{transform:translateY(-2px)}.lg-o i{font-style:normal;font-size:24px}.lg-o b{font:900 20px/1 Anton,Impact,Archivo,sans-serif;text-transform:uppercase}.lg-o small{font:500 12px/1.35 Archivo,sans-serif;color:#a49dbb}.lg-o.on{border-color:var(--lc);background:color-mix(in srgb,var(--lc) 16%,#15131c)}' +
    '.lg-plan{margin-top:16px;padding:12px 14px;border-left:4px solid var(--lc);background:rgba(124,77,255,.08);font-size:13.5px;line-height:1.5}.lg-plan.bad{border-color:#ff5a6a;background:rgba(255,90,106,.08)}' +
    '.lg-draw{display:grid;gap:8px}.lg-m{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;padding:10px 12px;background:#15131c;border:1px solid rgba(241,238,247,.1);opacity:0;transform:rotateX(90deg);transform-origin:50% 0;animation:lgFlip .5s cubic-bezier(.3,1.4,.5,1) forwards}@keyframes lgFlip{to{opacity:1;transform:none}}' +
    '.lg-m .t{display:flex;align-items:center;gap:8px;font:800 14px Archivo,sans-serif;min-width:0}.lg-m .t span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lg-m .t.r{justify-content:flex-end;text-align:right}.lg-m .vs{font:900 16px Anton,Impact,sans-serif;color:var(--lc)}.lg-rest{font:600 12px "JetBrains Mono",monospace;color:#a49dbb;margin-top:4px}' +
    '.lg-nav{display:flex;align-items:center;gap:8px;padding:14px 24px;border-top:1px solid rgba(241,238,247,.1);background:#0f0e14}.lg-nav .sp{flex:1}.lg-nav .err{margin:0;color:#ff8a96;font-size:13px}' +
    '.lg-go{all:unset;cursor:pointer;padding:12px 20px;font:900 17px Anton,Impact,Archivo,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#fff;background:linear-gradient(90deg,var(--lc),#ff5a6a);box-shadow:0 10px 24px -10px var(--lc)}.lg-go:hover{filter:brightness(1.1)}.lg-sec{all:unset;cursor:pointer;padding:11px 14px;font:700 11px "JetBrains Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:#cfc9de;border:1px solid rgba(241,238,247,.2)}' +
    '.lg-cf{position:fixed;top:-10px;width:9px;height:14px;z-index:9999;animation:lgCf 2.6s linear forwards}@keyframes lgCf{to{transform:translate(var(--x),105vh) rotate(var(--r))}}' +
    '.lg-ed{font:700 11px "JetBrains Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--lc,#a78bfa);text-align:center}.lg-div button.on{background:var(--lc,#7c4dff)!important;color:#fff!important;border-color:transparent!important}.ns-pv{display:grid;gap:10px;margin:12px 0}.ns-d{padding:12px;border:1px solid rgba(241,238,247,.12);background:#14121b}.ns-d>b{display:block;margin-bottom:8px;font:400 20px Anton,Impact,Archivo,sans-serif;text-transform:uppercase}.ns-t{display:flex;flex-wrap:wrap;gap:6px}.ns-t span{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;font:700 12.5px Archivo,sans-serif;background:rgba(255,255,255,.05);border:1px solid rgba(241,238,247,.1)}.ns-t span.up{color:#2ee59d;border-color:rgba(46,229,157,.5);background:rgba(46,229,157,.1)}.ns-t span.dn{color:#ff8b98;border-color:rgba(255,90,106,.5);background:rgba(255,90,106,.1)}.ns-t small{color:#9a93b0}' +
    '@media(max-width:760px){.lgw{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr);height:calc(100vh - 70px);height:calc(100dvh - 70px);max-height:none}.lg-side{flex-direction:row;flex-wrap:wrap;justify-content:center;padding:16px;border-right:0;border-bottom:1px solid rgba(241,238,247,.1)}.lg-side .lg-em svg{width:70px;height:78px}.lg-st,.lg-roster{display:none}.lg-nm{font-size:20px}.lg-q{font-size:26px}.lg-body{padding:16px}.lg-cards{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}}' +
    '@media(prefers-reduced-motion:reduce){.lg-em,.lg-m,.lg-c.on:after{animation:none!important;opacity:1;transform:none}}';
    document.head.appendChild(st); }
  function newLeague() {
    lgCss();
    dialog('Nueva liga', function (b, close) {
      var step = 0, sel = {}, pts = '3-0', cal = 2, dv = 0, up = 2, dn = 2, fake = { id: -1 }, col = LG_COL[(S().leagues || []).length % LG_COL.length], ic = 'shield';
      S().teams.forEach(function (t) { if (!otherLeague(fake, t.id)) sel[t.id] = true; });
      var n0 = 'Liga Magna', k0 = 1; while (nameTaken(n0, '')) n0 = 'Liga Magna ' + (++k0);
      var name = h('input', 'lg-in'); name.maxLength = 40; name.value = n0; name.setAttribute('aria-label', 'Nombre de la liga'); var de = h('textarea', 'in'); de.rows = 2; de.placeholder = 'Descripción (opcional)'; var ed = h('input', 'in'); ed.maxLength = 30; ed.placeholder = 'Ej.: Temporada 2026, Apertura, Edición 3'; ed.setAttribute('aria-label', 'Nombre de la edición');
      var W = h('div', 'lgw'), side = h('aside', 'lg-side'), main = h('div', 'lg-main'), stp = h('div', 'lg-steps'), body = h('div', 'lg-body'), nav = h('div', 'lg-nav'); main.appendChild(stp); main.appendChild(body); main.appendChild(nav); W.appendChild(side); W.appendChild(main); b.appendChild(W);
      function ids() { return S().teams.filter(function (t) { return sel[t.id]; }).map(function (t) { return t.id; }); }
      function info() { var n = ids().length; if (n < 2) return { ok: false, t: 'Ficha al menos 2 equipos.' }; var jr = rrRounds(n), m = n * (n - 1) / 2;
        return { ok: true, jr: cal ? jr * cal : 0, m: cal ? m * cal : 0, t: '<b>' + n + ' equipos</b> · ' + (cal ? '<b>' + jr * cal + ' jornadas, ' + m * cal + ' partidos</b>' + (cal === 2 ? ' (ida y vuelta)' : ' (solo ida)') + ', creados solos y sin fecha: se la pones después en Partidos.' + (n % 2 ? ' En cada jornada descansa un equipo.' : '') : 'Sin calendario: tú programas cada partido.') }; }
      function sidebar(pop) { side.innerHTML = ''; W.style.setProperty('--lc', col); side.appendChild(h('span', 'lg-k', 'Tu liga'));
        var em = h('div', 'lg-em' + (pop ? ' pop' : '')); em.appendChild(lgEmblem(name.value, col, ic, 130)); side.appendChild(em); side.appendChild(h('b', 'lg-nm', (name.value || '').trim() || 'Sin nombre')); if (ed.value.trim() || dv) side.appendChild(h('small', 'lg-ed', [ed.value.trim(), dv ? divName(dv) : ''].filter(Boolean).join(' · ')));
        var p = info(), st = h('div', 'lg-st'); [[ids().length, 'Equipos'], [cal ? p.jr || 0 : '—', 'Jornadas'], [cal ? p.m || 0 : '—', 'Partidos'], [pts.replace('-', '·'), 'Pts V·D']].forEach(function (x) { var d = h('div'); d.appendChild(h('b', null, String(x[0]))); d.appendChild(h('small', null, x[1])); st.appendChild(d); }); side.appendChild(st);
        var ro = h('div', 'lg-roster'); ids().forEach(function (id) { ro.appendChild(M.crest(id, MAGNA.teamName(id), 26)); }); side.appendChild(ro); }
      function opt(wrap, val, cur, ico, title, sub, set) { var o = h('button', 'lg-o' + (val === cur ? ' on' : '')); o.type = 'button'; o.appendChild(h('i', null, ico)); o.appendChild(h('b', null, title)); o.appendChild(h('small', null, sub)); o.onclick = function () { set(val); draw(); }; wrap.appendChild(o); }
      function confetti() { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; var C = [col, '#ff5a6a', '#2ee59d', '#ffc400', '#22d3ee', '#fff']; for (var i = 0; i < 80; i++) { var f = h('i', 'lg-cf'); f.style.left = Math.random() * 100 + 'vw'; f.style.background = C[i % C.length]; f.style.setProperty('--x', (Math.random() * 200 - 100) + 'px'); f.style.setProperty('--r', (Math.random() * 1000 - 500) + 'deg'); f.style.animationDelay = Math.random() * .6 + 's'; document.body.appendChild(f); (function (x) { setTimeout(function () { x.remove(); }, 3400); })(f); } }
      function draw(pop) {
        sidebar(pop); stp.innerHTML = ''; ['1 · Nombre y escudo', '2 · Fichajes', '3 · Reglas', '4 · El sorteo'].forEach(function (t, i) { stp.appendChild(h('span', i < step ? 'ok' : i === step ? 'on' : '', (i < step ? '✓ ' : '') + t)); });
        body.innerHTML = ''; nav.innerHTML = ''; var err = h('p', 'err');
        if (step === 0) { body.appendChild(h('h4', 'lg-q', 'Nombra tu liga')); body.appendChild(h('p', 'lg-sub', 'El escudo se arma solo con las iniciales. Elige su color y su símbolo.')); body.appendChild(name);
          var ch = h('div', 'lg-chips'); LG_SUG.forEach(function (sg) { var b2 = h('button', null, sg); b2.type = 'button'; b2.onclick = function () { var v = sg, k = 1; while (nameTaken(v, ed.value)) v = sg + ' ' + (++k); name.value = v; draw(true); }; ch.appendChild(b2); }); body.appendChild(ch);
          body.appendChild(h('span', 'lg-lb', 'Edición')); body.appendChild(ed); body.appendChild(h('p', 'lg-sub', 'Opcional. El nombre es la liga (por ejemplo «PREMIER») y la edición la distingue en el historial, por ejemplo «Temporada 2026».'));
          body.appendChild(h('span', 'lg-lb', 'División')); var dw0 = h('div', 'lg-chips lg-div'); DIVS.forEach(function (d) { var x = h('button', d[0] === dv ? 'on' : '', d[0] ? d[0] + ' · ' + d[1] : d[1]); x.type = 'button'; x.onclick = function () { dv = d[0]; draw(); }; dw0.appendChild(x); }); body.appendChild(dw0);
          if (dv) body.appendChild(h('p', 'lg-sub', 'Al terminar la temporada, «🔁 Nueva temporada» sube a los primeros a la división de arriba y baja a los últimos a la de abajo. Cuántos suben y bajan lo eliges en «Reglas».'));
          body.appendChild(h('span', 'lg-lb', 'Color')); var cw = h('div', 'lg-cols'); LG_COL.forEach(function (c) { var x = h('button', c === col ? 'on' : ''); x.type = 'button'; x.style.setProperty('--c', c); x.setAttribute('aria-label', 'Color ' + c); x.onclick = function () { col = c; draw(true); }; cw.appendChild(x); }); body.appendChild(cw);
          body.appendChild(h('span', 'lg-lb', 'Símbolo')); var iw = h('div', 'lg-ics'); LG_IC.forEach(function (x) { var bt = h('button', x[0] === ic ? 'on' : ''); bt.type = 'button'; bt.appendChild(lgEmblem(name.value, col, x[0], 34)); bt.appendChild(h('span', null, x[1])); bt.onclick = function () { ic = x[0]; draw(true); }; iw.appendChild(bt); }); body.appendChild(iw);
          var dl = h('details', 'tf-more'); dl.style.marginTop = '16px'; dl.appendChild(h('summary', null, 'Descripción (opcional)')); dl.appendChild(de); body.appendChild(dl);
          name.oninput = function () { sidebar(); }; ed.oninput = function () { sidebar(); }; setTimeout(function () { name.focus(); name.select(); }, 30); }
        else if (step === 1) { body.appendChild(h('h4', 'lg-q', 'Ficha a los equipos')); body.appendChild(h('p', 'lg-sub', 'Toca cada carta para ficharla o soltarla. Los que ya juegan otra liga activa aparecen bloqueados.'));
          var tb = h('div', 'lg-tb'); tb.appendChild(h('span', 'n', String(ids().length))); tb.appendChild(h('span', null, 'fichados de ' + S().teams.length)); tb.appendChild(h('span', 'sp'));
          var bA = h('button', 'lg-sec', 'Fichar a todos'); bA.type = 'button'; bA.onclick = function () { S().teams.forEach(function (t) { if (!otherLeague(fake, t.id)) sel[t.id] = true; }); draw(); }; tb.appendChild(bA);
          var bN = h('button', 'lg-sec', 'Soltar a todos'); bN.type = 'button'; bN.onclick = function () { sel = {}; draw(); }; tb.appendChild(bN); body.appendChild(tb);
          if (!S().teams.length) body.appendChild(h('p', 'lg-sub', 'Primero registra equipos en la sección Equipos.'));
          var gg = h('div', 'lg-cards'); S().teams.forEach(function (t) { var ol = otherLeague(fake, t.id), x = h('button', 'lg-c' + (sel[t.id] ? ' on' : '')); x.type = 'button'; x.setAttribute('aria-pressed', !!sel[t.id]); x.appendChild(M.crest(t.id, t.name, 54)); x.appendChild(h('b', null, t.name)); if (ol) { x.disabled = true; x.title = 'Ya juega ' + ol.name; x.appendChild(h('small', null, 'En ' + ol.name)); } else x.appendChild(h('small', null, sel[t.id] ? '✓ En la liga' : 'Tocar para fichar'));
            x.onclick = function () { if (sel[t.id]) delete sel[t.id]; else sel[t.id] = true; draw(); }; gg.appendChild(x); }); body.appendChild(gg);
          var p = info(), pl = h('div', 'lg-plan' + (p.ok ? '' : ' bad')); pl.innerHTML = p.t; body.appendChild(pl); }
        else if (step === 2) { body.appendChild(h('h4', 'lg-q', 'Las reglas')); body.appendChild(h('p', 'lg-sub', 'No hay empates: cada serie la gana alguien.'));
          body.appendChild(h('span', 'lg-lb', 'Puntos')); var pw = h('div', 'lg-opts'); [['3-0', '🏆', '3 · 0', 'Victoria 3, derrota 0. Clásico.'], ['3-1', '🤝', '3 · 1', 'Perder también suma 1.'], ['2-1', '⚖️', '2 · 1', 'Tabla más apretada.'], ['1-0', '☝️', '1 · 0', 'Solo cuentan las victorias.']].forEach(function (x) { opt(pw, x[0], pts, x[1], x[2], x[3], function (v) { pts = v; }); }); body.appendChild(pw);
          body.appendChild(h('span', 'lg-lb', 'Calendario')); var cw2 = h('div', 'lg-opts'); [[2, '🔁', 'Ida y vuelta', 'Cada equipo juega dos veces contra cada rival.'], [1, '➡️', 'Solo ida', 'Una vez contra cada rival. Más corta.'], [0, '✍️', 'Lo armo yo', 'No se crea ningún partido.']].forEach(function (x) { opt(cw2, x[0], cal, x[1], x[2], x[3], function (v) { cal = v; }); }); body.appendChild(cw2);
          if (dv) { if (dv > 1) { body.appendChild(h('span', 'lg-lb', 'Ascienden a ' + divName(dv - 1))); var uw = h('div', 'lg-opts'); [[1, '⬆️', '1 equipo', 'Solo el campeón sube.'], [2, '⏫', '2 equipos', 'Suben los dos primeros.'], [3, '🚀', '3 equipos', 'Suben los tres primeros.']].forEach(function (x) { opt(uw, x[0], up, x[1], x[2], x[3], function (v) { up = v; }); }); body.appendChild(uw); }
            body.appendChild(h('span', 'lg-lb', 'Descienden a ' + (divName(dv + 1) || 'la división de abajo'))); var dw2 = h('div', 'lg-opts'); [[1, '⬇️', '1 equipo', 'Baja el último.'], [2, '⏬', '2 equipos', 'Bajan los dos últimos.'], [3, '🧯', '3 equipos', 'Bajan los tres últimos.']].forEach(function (x) { opt(dw2, x[0], dn, x[1], x[2], x[3], function (v) { dn = v; }); }); body.appendChild(dw2);
            body.appendChild(h('p', 'lg-sub', 'Si no hay una división más abajo, nadie desciende; la Primera no tiene ascensos.')); }
          var p2 = info(), pl2 = h('div', 'lg-plan' + (p2.ok ? '' : ' bad')); pl2.innerHTML = p2.t; body.appendChild(pl2); }
        else { body.appendChild(h('h4', 'lg-q', cal ? 'El sorteo' : 'Todo listo'));
          var L = ids(); if (cal) { body.appendChild(h('p', 'lg-sub', 'Así arranca la Jornada 1. El resto del calendario se crea al confirmar.')); var R0 = rr(L)[0] || [], dw = h('div', 'lg-draw');
            R0.forEach(function (pr, i) { var m = h('div', 'lg-m'); m.style.animationDelay = (250 + i * 220) + 'ms'; var a = h('div', 't'); a.appendChild(M.crest(pr[0], MAGNA.teamName(pr[0]), 30)); a.appendChild(h('span', null, MAGNA.teamName(pr[0]))); var bb = h('div', 't r'); bb.appendChild(h('span', null, MAGNA.teamName(pr[1]))); bb.appendChild(M.crest(pr[1], MAGNA.teamName(pr[1]), 30)); m.appendChild(a); m.appendChild(h('span', 'vs', 'VS')); m.appendChild(bb); dw.appendChild(m); });
            body.appendChild(dw); var playing = {}; R0.forEach(function (pr) { playing[pr[0]] = playing[pr[1]] = 1; }); var rest = L.filter(function (id) { return !playing[id]; }); if (rest.length) body.appendChild(h('p', 'lg-rest', 'Descansa: ' + rest.map(MAGNA.teamName).join(', '))); }
          else body.appendChild(h('p', 'lg-sub', 'La liga se crea sin partidos. Los programas tú desde Partidos.'));
          var p3 = info(), pl3 = h('div', 'lg-plan'); pl3.innerHTML = p3.t + '<br>Puntos: victoria ' + pts.split('-')[0] + ', derrota ' + pts.split('-')[1] + '.'; body.appendChild(pl3); }
        var bk = h('button', 'lg-sec', step ? '← Atrás' : 'Cancelar'); bk.type = 'button'; bk.onclick = function () { if (step) { step--; draw(); } else close(); }; nav.appendChild(bk); nav.appendChild(err); nav.appendChild(h('span', 'sp'));
        if (step < 3) { var nx = h('button', 'lg-go', step === 2 ? 'Ir al sorteo →' : 'Siguiente →'); nx.type = 'button'; nx.onclick = function () {
            if (step === 0) { var n = okName(name.value, 2, 40); if (!n) { err.textContent = 'Escribe un nombre de 2 a 40 caracteres.'; return; } if (nameTaken(n, ed.value)) { err.textContent = 'Ya existe una liga con ese nombre y esa edición. Cambia la edición (por ejemplo «Temporada 2027»).'; return; } }
            if (step === 1) { var p = info(); if (!p.ok) { err.textContent = p.t; return; } }
            step++; draw(); }; nav.appendChild(nx); }
        else { var dr = h('button', 'lg-sec', 'Guardar borrador'); dr.type = 'button'; dr.onclick = function () { create(false); }; nav.appendChild(dr); var gb = h('button', 'lg-go', '🚀 ¡Que empiece la liga!'); gb.type = 'button'; gb.onclick = function () { create(true); }; nav.appendChild(gb); }
        function create(go) { var n = okName(name.value, 2, 40); if (!n) { err.textContent = 'Escribe un nombre.'; return; } var pp = pts.split('-').map(Number), e = (ed.value || '').trim().replace(/\s+/g, ' ').slice(0, 30);
          if (nameTaken(n, e)) { err.textContent = 'Ya existe una liga con ese nombre y esa edición.'; return; }
          if (dv && S().leagues.some(function (x) { return Number(x.div) === dv && x.status !== 'finished'; })) { err.textContent = 'La ' + divName(dv) + ' ya tiene una liga en juego. Termínala antes o elige otra división.'; return; }
          var dup = ids().filter(function (t) { return otherLeague(fake, t); }); if (dup.length) { err.textContent = 'Ya juegan en otra liga: ' + dup.map(MAGNA.teamName).join(', ') + '. Un equipo no puede estar en dos ligas a la vez.'; return; }
          var c = { id: MAGNA.id(), name: n, edition: e || null, description: (de.value || '').slice(0, 500), status: go ? 'active' : 'draft', teamIds: ids(), config: { win: pp[0], loss: pp[1] }, look: { col: col, ic: ic } };
          if (dv) { c.div = dv; c.up = dv > 1 ? up : 0; c.down = dn; }
          var fn = MAGNA.compName(c); S().leagues.push(c); MAGNA.addNews('league_created', 'Se crea la liga: ' + fn + '.'); var nm = go && cal ? leagueCal(c, cal) : 0;
          if (go) { MAGNA.addNews('league_active', 'Arranca ' + fn + (nm ? ': ya está el calendario.' : '.')); confetti(); }
          close(); commit(nm ? 'Liga creada con ' + nm + ' partidos' : go ? 'Liga creada' : 'Borrador guardado'); compDlg('leagues', c.id); }
      }
      draw();
    });
  }
  function compMatches(kind, c) { var ty = kind === 'leagues' ? 'league' : 'tournament'; return S().matches.filter(function (m) { return m.type === ty && m.cid === c.id; }); }
  function compDlg(kind, cid) {
    if (kind === 'tournaments') return tourDlg(cid);
    var c = by(S()[kind], cid), L = kind === 'leagues', ty = L ? 'league' : 'tournament';
    dialog(MAGNA.compName(c), function (b, close) {
      var box = h('div'); b.appendChild(box);
      function draw() {
        box.innerHTML = ''; box.appendChild(h('p', 'sub', (L ? MAGNA.compName(c) + ' · ' : '') + $.ST[c.status] + ' · ' + c.teamIds.length + ' equipos' + (Number(c.div) ? ' · ' + divName(c.div) + (c.up ? ' · suben ' + c.up : '') + (c.down ? ' · bajan ' + c.down : '') : '')));
        var a = h('div', 'bar2'); $.NEXT[c.status].forEach(function (x) { a.appendChild(btn(x[1], function () {
          if (x[0] === 'active' && c.status === 'draft' && c.teamIds.length < 2) return toast('Inscribe al menos 2 equipos antes de activar.', true);
          if (L && c.status === 'finished' && x[0] !== 'finished') { var cl = leagueClash(c); if (cl.length) return toast('No se puede reabrir: ' + cl.join(', ') + ' ya juega en otra liga.', true); }
          var go = function () { c.status = x[0]; MAGNA.addNews(ty + '_' + x[0], (x[0] === 'active' ? 'Arranca ' : x[0] === 'paused' ? 'En pausa: ' : x[0] === 'finished' ? 'Finaliza ' : 'Se reanuda: ') + MAGNA.compName(c) + '.'); MAGNA.save(); draw(); render(); };
          x[0] === 'finished' ? confirmBox('¿Finalizar ' + c.name + '?', 'Ya no se podrá modificar.', 'Finalizar', go) : go(); }, x[0] === 'active' ? 'o' : '')); });
        if (c.status !== 'finished') a.appendChild(btn('Elegir equipos', function () { pickTeams(c, ty, draw); }));
        if (L && c.status !== 'finished' && c.teamIds.length >= 2 && !compMatches(kind, c).length) { a.appendChild(btn('✨ Generar calendario', function () { ask('Generar calendario de ' + c.name, [{ k: 'l', label: 'Cada equipo juega contra los demás', type: 'select', value: 2, options: [[2, 'Ida y vuelta'], [1, 'Solo ida']] }], function (v) { var nm = leagueCal(c, Number(v.l)); if (c.status === 'draft') c.status = 'active'; MAGNA.addNews('league_active', c.name + ': ya está el calendario.'); commit(nm + ' partidos creados. Ponles fecha en Partidos.'); draw(); }, 'Generar', 'Se crean todas las jornadas sin fecha. Después les pones día y hora en Partidos.'); }, 'o')); }
        if (L) a.appendChild(btn('✎ Nombre, edición y división', function () { editLeague(c, function () { draw(); render(); }); }));
        if (c.status === 'draft' || L) a.appendChild(btn(L ? '🗑 Eliminar liga' : 'Eliminar', function () { L ? delLeague(c, close) : confirmBox('¿Eliminar ' + c.name + '?', 'Se borra con sus partidos.', 'Eliminar', function () { S().matches = S().matches.filter(function (m) { return !(m.type === ty && m.cid === c.id); }); S()[kind] = S()[kind].filter(function (x) { return x.id !== c.id; }); close(); commit('Eliminado'); }); }, 'd'));
        box.appendChild(a);
        if (L) { var rows = MAGNA.standings(Object.assign({ kind: 'league' }, c)); box.appendChild(h('h2', 'x', 'Clasificación')); box.appendChild(table(['#', 'Equipo', 'PJ', 'G', 'P', 'DG', 'Pts'], rows.map(function (r) { return [r.pos, r.team, r.pj, r.g, r.p, r.dg, r.pts]; }))); }
        else {
          var st = c.state, CH = c.format === 'champions'; box.appendChild(h('h2', 'x', 'Calendario automático'));
          if (CH && !st) { var sp0 = MAGNA.champSplit(c.teamIds.length); box.appendChild(h('p', 'sub', sp0 ? 'Con ' + c.teamIds.length + ' equipos: liga de ida y vuelta (' + (c.teamIds.length - 1) * 2 + ' jornadas) · ' + chTxt(c) + '. Eliminatoria a partido único.' : 'El formato Champions necesita al menos 3 equipos.')); }
          if (!st) { box.appendChild(h('p', 'sub', c.status === 'active' ? 'Genera los cruces según el formato.' : 'Activa el torneo con al menos 2 equipos para generar los cruces.')); var g = btn('Generar calendario', function () { var e = generate(c); if (e) toast(e, true); else { MAGNA.addNews('tournament_bracket', 'Se genera el calendario de ' + c.name + '.'); MAGNA.save(); draw(); render(); } }, 'o'); g.disabled = c.status !== 'active'; box.appendChild(g); }
          if (st && window.PRED && !c.manual) { var pdb = h('div', 'bar2'); pdb.appendChild(btn('🔮 Predicciones de la llave', function () { predDlg(c); })); var pl = h('a', 'lk', 'Ver página ↗'); pl.href = 'prediccion.html?t=' + c.id; pl.target = '_blank'; pl.rel = 'noopener'; pdb.appendChild(pl); box.appendChild(pdb); }
          else { box.appendChild(h('p', 'sub', st.phase === 'done' ? 'Campeón: ' + MAGNA.teamName(st.champion) : st.phase === 'league' ? 'Todos contra todos en curso' : st.phase === 'groups' ? (CH ? 'Fase de liga (ida y vuelta) en curso · ' + chTxt(c) : 'Fase de grupos en curso · clasifican ' + c.gcfg.q + ' por grupo') : st.phase === 'playoff' ? 'Play-off en curso · ' + st.direct.length + ' equipos esperan en ' + MAGNA.koName(st.direct.length * 2) : 'Ronda actual: ' + st.round));
            if (CH && c.groups) { var sp = MAGNA.champSplit(c.groups[0].teamIds.length); box.appendChild(h('h2', 'x', 'Fase de liga')); box.appendChild(table(['#', 'Equipo', 'PJ', 'G', 'P', 'DG', 'Pts'], MAGNA.groupTable(c, c.groups[0]).map(function (r) { return [r.pos <= sp.direct ? r.pos + ' ✓' : r.pos <= sp.direct + sp.playoff ? r.pos + ' ▶' : r.pos, r.team, r.pj, r.g, r.p, r.dg, r.pts]; }))); box.appendChild(h('p', 'sub', '✓ directo a ' + (sp.direct === 1 ? 'la final' : MAGNA.koName(sp.direct * 2).toLowerCase()) + ' · ▶ juega el play-off' + (sp.out ? ' · sin marca: eliminado' : ''))); }
            else if (c.groups) c.groups.forEach(function (g) { var q = c.gcfg.q; box.appendChild(h('h2', 'x', 'Grupo ' + g.name)); box.appendChild(table(['#', 'Equipo', 'PJ', 'G', 'P', 'DG', 'Pts'], MAGNA.groupTable(c, g).map(function (r) { return [r.pos <= q ? r.pos + ' ✓' : r.pos, r.team, r.pj, r.g, r.p, r.dg, r.pts]; }))); });
            if (st.phase === 'groups') { var gb = h('div', 'bar2');
              gb.appendChild(btn(CH ? 'Pasar al play-off' : 'Pasar a la eliminatoria', function () { var e = toKnockout(c); if (e) toast(e, true); else { MAGNA.save(); draw(); render(); } }, 'o'));
              if (!CH && !compMatches(kind, c).some(function (m) { return m.status === 'finished'; })) gb.appendChild(btn('Repetir sorteo de grupos', function () { confirmBox('¿Repetir el sorteo?', 'Se borran los partidos de grupos (ninguno se ha jugado) y se reparten los equipos de nuevo.', 'Repetir', function () { S().matches = S().matches.filter(function (m) { return !(m.type === 'tournament' && m.cid === c.id); }); c.state = null; c.groups = null; var e = generate(c); if (e) toast(e, true); MAGNA.save(); draw(); render(); }); }));
              box.appendChild(gb); }
            if (st.phase === 'knockout' || st.phase === 'playoff') box.appendChild(btn(st.phase === 'playoff' ? 'Pasar a ' + MAGNA.koName(st.direct.length * 2) : 'Avanzar a la siguiente ronda', function () { var e = advance(c); if (e) toast(e, true); else { MAGNA.save(); draw(); render(); } }, 'o')); }
        }
        var ms = compMatches(kind, c); box.appendChild(h('h2', 'x', 'Partidos (' + ms.length + ')'));
        box.appendChild(table(['Ronda', 'Partido', 'Resultado'], ms.map(function (m) { return [m.round, MAGNA.teamName(m.home) + ' vs ' + MAGNA.teamName(m.away), m.status === 'finished' ? m.hs + ' - ' + m.as : m.status === 'cancelled' ? 'Cancelado' : 'Pendiente']; })));
      }
      draw(); var r = h('div', 'row'); r.appendChild(btn('Cerrar', function () { close(); render(); banner(); })); b.appendChild(r);
      var onC = function () { if (!document.body.contains(box)) { document.removeEventListener('adm:commit', onC); return; } setTimeout(draw, 0); }; document.addEventListener('adm:commit', onC);
    });
  }
  // Editar nombre, edición, división, ascensos y descensos de una liga
  function editLeague(c, done) {
    ask('Nombre, edición y división', [{ k: 'n', label: 'Nombre de la liga', value: c.name, maxlength: 40 }, { k: 'e', label: 'Edición (opcional, ej.: Temporada 2026)', value: c.edition || '', maxlength: 30 },
      { k: 'd', label: 'División', type: 'select', value: Number(c.div) || 0, options: DIVS.map(function (d) { return [d[0], d[0] ? d[0] + ' · ' + d[1] : d[1]]; }) },
      { k: 'u', label: 'Ascienden (los primeros)', type: 'select', value: c.up == null ? 2 : c.up, options: [[0, 'Ninguno'], [1, '1'], [2, '2'], [3, '3']] },
      { k: 'w', label: 'Descienden (los últimos)', type: 'select', value: c.down == null ? 2 : c.down, options: [[0, 'Ninguno'], [1, '1'], [2, '2'], [3, '3']] }], function (v) {
      var n = okName(v.n, 2, 40); if (!n) return 'Nombre no válido (2 a 40 caracteres).'; var e = String(v.e || '').trim().replace(/\s+/g, ' ').slice(0, 30);
      if (nameTaken(n, e, c)) return 'Ya existe una liga con ese nombre y esa edición.';
      var d = Number(v.d) || 0; if (d && c.status !== 'finished') { var same = S().leagues.filter(function (x) { return x !== c && Number(x.div) === d && x.status !== 'finished'; })[0]; if (same) return 'La ' + divName(d) + ' ya está en juego con ' + MAGNA.compName(same) + '. Termínala antes o elige otra división.'; }
      var t = c.teamIds.length, u = d > 1 ? Number(v.u) : 0, w = d ? Number(v.w) : 0; if (t && u + w > t) return 'Con ' + t + ' equipos no pueden subir ' + u + ' y bajar ' + w + '.';
      c.name = n; c.edition = e || null; if (d) { c.div = d; c.up = u; c.down = w; } else { delete c.div; delete c.up; delete c.down; }
      MAGNA.save(); toast('Guardado'); done(); }, 'Guardar', 'La edición distingue cada temporada en el historial, por ejemplo «' + c.name + ' · Temporada 2026». Con división, «🔁 Nueva temporada» hace los ascensos y descensos solos.');
  }
  // Borrar una liga por completo (por ejemplo, si se creó por error): sus partidos y sus noticias
  function delLeague(c, closeDlg) {
    var ms = S().matches.filter(function (m) { return m.type === 'league' && m.cid === c.id; }), fin = ms.filter(function (m) { return m.status === 'finished'; }).length, lv = ms.filter(function (m) { return m.status === 'live'; }).length;
    if (lv) return toast('Hay un partido en vivo de esta liga. Termínalo o cancélalo antes de eliminarla.', true);
    var fn = MAGNA.compName(c), keys = [fn.toLowerCase()]; if (!S().leagues.some(function (x) { return x !== c && x.name.toLowerCase() === c.name.toLowerCase(); })) keys.push(c.name.toLowerCase());
    var nw = (S().news || []).filter(function (x) { if (!/^league_/.test(x.kind || '')) return false; var tx = String(x.text || '').toLowerCase(); return keys.some(function (k) { return tx.indexOf(' ' + k + '.') >= 0 || tx.indexOf(' ' + k + ':') >= 0; }); });
    var txt = 'Se borra para siempre: la liga, ' + ms.length + (ms.length === 1 ? ' partido' : ' partidos') + (fin ? ' (' + fin + ' ya jugados: sus goles, MVP y notas dejan de contar en las estadísticas)' : '') + ' y ' + nw.length + (nw.length === 1 ? ' noticia' : ' noticias') + ' sobre ella. Desaparece del historial y de la página de Ligas. No se puede deshacer.';
    dialog('¿Eliminar ' + fn + '?', function (b, close) { b.appendChild(h('p', 'sub', txt)); var lb = h('label', 'f', 'Escribe ELIMINAR para confirmar'), inp = h('input', 'in'); inp.autocomplete = 'off'; lb.appendChild(inp); b.appendChild(lb); var er = h('p', 'err'); b.appendChild(er);
      var r = h('div', 'row'); r.appendChild(btn('Cancelar', close)); r.appendChild(btn('Eliminar para siempre', function () { if (inp.value.trim().toUpperCase() !== 'ELIMINAR') { er.textContent = 'Escribe ELIMINAR.'; return; }
        var mid = {}; ms.forEach(function (m) { mid[m.id] = 1; }); S().matches = S().matches.filter(function (m) { return !mid[m.id]; }); S().leagues = S().leagues.filter(function (x) { return x !== c; });
        var nid = {}; nw.forEach(function (x) { nid[x.id] = 1; }); S().news = (S().news || []).filter(function (x) { return !nid[x.id]; });
        close(); if (closeDlg) closeDlg(); commit('Liga eliminada'); }, 'd')); b.appendChild(r); setTimeout(function () { inp.focus(); }, 30); });
  }
  // Nueva temporada: la edición siguiente de cada división, con ascensos y descensos automáticos
  function seasonPlan() {
    var cur = {}; S().leagues.forEach(function (l) { var d = Number(l.div) || 0; if (d && (!cur[d] || l.id > cur[d].id)) cur[d] = l; });
    var ds = Object.keys(cur).map(Number).sort(function (a, b) { return a - b; }), open = ds.filter(function (d) { return cur[d].status !== 'finished'; });
    if (!ds.length) return { err: 'Ninguna liga tiene división. Asígnala en «✎ Nombre, edición y división».' };
    if (open.length) return { err: 'Primero finaliza: ' + open.map(function (d) { return MAGNA.compName(cur[d]); }).join(', ') + '.' };
    var tb = {}, dest = {}, mv = [];
    ds.forEach(function (d) { var seen = {}; tb[d] = MAGNA.standings(Object.assign({ kind: 'league' }, cur[d])).map(function (r) { return r.team_id; }).concat(cur[d].teamIds).filter(function (t) { if (seen[t] || !MAGNA.by(S().teams, t)) return false; seen[t] = 1; return true; }); dest[d] = []; });
    ds.forEach(function (d, i) { var L = tb[d], up = i > 0 && ds[i - 1] === d - 1 ? Math.min(Number(cur[d].up == null ? 2 : cur[d].up), L.length) : 0, dn = i < ds.length - 1 && ds[i + 1] === d + 1 ? Math.min(Number(cur[d].down == null ? 2 : cur[d].down), L.length - up) : 0;
      L.forEach(function (t, k) { if (k < up) { dest[d - 1].push(t); mv.push([t, d, d - 1]); } else if (k >= L.length - dn) { dest[d + 1].push(t); mv.push([t, d, d + 1]); } else dest[d].push(t); }); });
    return { cur: cur, ds: ds, dest: dest, mv: mv };
  }
  function newSeason() {
    var P = seasonPlan(); if (P.err) return toast(P.err, true); lgCss();
    dialog('🔁 Nueva temporada', function (b, close) {
      var ed = h('input', 'in'); ed.maxLength = 30; ed.value = 'Temporada ' + (new Date().getFullYear() + 1);
      b.appendChild(h('p', 'sub', 'Se crea la edición siguiente de cada división con los mismos nombres, colores y reglas. Los primeros suben y los últimos bajan solos.'));
      var l1 = h('label', 'f', 'Nombre de la nueva edición'); l1.appendChild(ed); b.appendChild(l1);
      var cl = h('label', 'f', 'Calendario'), cs = h('select', 'in'); [[2, 'Ida y vuelta (se crea solo)'], [1, 'Solo ida (se crea solo)'], [0, 'Sin calendario, lo armo yo']].forEach(function (o) { var op = h('option', null, o[1]); op.value = o[0]; cs.appendChild(op); }); cl.appendChild(cs); b.appendChild(cl);
      var pv = h('div', 'ns-pv'); P.ds.forEach(function (d) { var bx = h('div', 'ns-d'); bx.appendChild(h('b', null, divName(d) + ' · ' + P.cur[d].name)); var ul = h('div', 'ns-t');
        P.dest[d].forEach(function (t) { var m = P.mv.filter(function (x) { return x[0] === t; })[0], s = h('span', m ? (m[2] < m[1] ? 'up' : 'dn') : ''); s.appendChild(M.crest(t, MAGNA.teamName(t), 20)); s.appendChild(document.createTextNode((m ? (m[2] < m[1] ? '▲ ' : '▼ ') : '') + MAGNA.teamName(t))); ul.appendChild(s); });
        if (P.dest[d].length < 2) ul.appendChild(h('small', null, 'Menos de 2 equipos: esta división no se crea.')); bx.appendChild(ul); pv.appendChild(bx); }); b.appendChild(pv);
      if (!P.mv.length) b.appendChild(h('p', 'sub', 'Con una sola división no hay ascensos ni descensos: se repiten los mismos equipos.'));
      var er = h('p', 'err'); b.appendChild(er); var r = h('div', 'row'); r.appendChild(btn('Cancelar', close));
      r.appendChild(btn('🚀 Empezar la temporada', function () { var e = String(ed.value || '').trim().replace(/\s+/g, ' ').slice(0, 30); if (!e) { er.textContent = 'Ponle nombre a la edición.'; return; }
        var bad = P.ds.filter(function (d) { return nameTaken(P.cur[d].name, e); }); if (bad.length) { er.textContent = 'Ya existe ' + fullName(P.cur[bad[0]].name, e) + '. Usa otro nombre de edición.'; return; }
        var busy = []; P.ds.forEach(function (d) { P.dest[d].forEach(function (t) { var o = otherLeague({ id: -1 }, t); if (o) busy.push(MAGNA.teamName(t) + ' (' + MAGNA.compName(o) + ')'); }); }); if (busy.length) { er.textContent = 'Estos equipos ya juegan otra liga: ' + busy.join(', ') + '.'; return; }
        var cal = Number(cs.value), tot = 0; P.ds.forEach(function (d) { var o = P.cur[d]; if (P.dest[d].length < 2) return; var c = { id: MAGNA.id(), name: o.name, edition: e, description: o.description || '', status: 'active', teamIds: P.dest[d].slice(), config: { win: o.config.win, loss: o.config.loss }, look: o.look || null, div: d, up: o.up, down: o.down };
          S().leagues.push(c); tot += cal ? leagueCal(c, cal) : 0; MAGNA.addNews('league_active', 'Arranca ' + MAGNA.compName(c) + '.'); });
        P.mv.forEach(function (m) { MAGNA.addNews('league_move', (m[2] < m[1] ? '⬆️ ' + MAGNA.teamName(m[0]) + ' asciende a ' : '⬇️ ' + MAGNA.teamName(m[0]) + ' desciende a ') + divName(m[2]) + '.'); });
        close(); commit('Nueva temporada' + (tot ? ' con ' + tot + ' partidos' : '')); }, 'o')); b.appendChild(r);
    });
  }
  // Un equipo solo puede estar en una liga a la vez (cuentan las ligas que no han terminado)
  function otherLeague(c, tid) { return (S().leagues || []).filter(function (l) { return l.id !== c.id && l.status !== 'finished' && (l.teamIds || []).indexOf(tid) >= 0; })[0] || null; }
  function leagueClash(c) { var out = []; (c.teamIds || []).forEach(function (t) { var o = otherLeague(c, t); if (o) out.push(MAGNA.teamName(t) + ' (' + o.name + ')'); }); return out; }
  function pickTeams(c, ty, done) {
    dialog('Participantes de ' + c.name, function (b, close) {
      var chk = h('div', 'chk'), boxes = [];
      S().teams.forEach(function (t) { var l = h('label'), i = h('input'), ol = ty === 'league' ? otherLeague(c, t.id) : null; i.type = 'checkbox'; i.checked = c.teamIds.indexOf(t.id) >= 0; i.value = t.id; boxes.push(i); l.appendChild(i); l.appendChild(document.createTextNode(t.name));
        if (ol && !i.checked) { i.disabled = true; l.style.opacity = '.45'; l.title = 'Ya juega en ' + ol.name; l.appendChild(h('small', null, ' · ya está en ' + ol.name)); } chk.appendChild(l); });
      if (ty === 'league') b.appendChild(h('p', 'sub', 'Un equipo solo puede estar en una liga a la vez. Los que ya juegan en otra liga aparecen bloqueados.'));
      if (!S().teams.length) b.appendChild(h('p', 'sub', 'Primero crea equipos.')); b.appendChild(chk); var err = h('p', 'err'); b.appendChild(err);
      var r = h('div', 'row'); r.appendChild(btn('Cancelar', close)); r.appendChild(btn('Guardar', function () {
        var ids = boxes.filter(function (i) { return i.checked; }).map(function (i) { return Number(i.value); });
        var removed = c.teamIds.filter(function (i) { return ids.indexOf(i) < 0; });
        if (removed.some(function (t) { return S().matches.some(function (m) { return m.type === ty && m.cid === c.id && m.status !== 'cancelled' && (m.home === t || m.away === t); }); })) { err.textContent = 'No puedes retirar a un equipo con partidos. Cancélalos antes.'; return; }
        if (ty === 'league') { var dup = ids.filter(function (t) { return otherLeague(c, t); }); if (dup.length) { err.textContent = 'Estos equipos ya están en otra liga: ' + dup.map(function (t) { return MAGNA.teamName(t) + ' (' + otherLeague(c, t).name + ')'; }).join(', ') + '. Un equipo solo puede estar en una liga.'; return; } }
        c.teamIds = ids; MAGNA.save(); close(); done(); }, 'o')); b.appendChild(r);
    });
  }
  function rrRounds(n) { return n % 2 ? n : n - 1; }
  function chTxtN(n) { var sp = MAGNA.champSplit(n); if (!sp) return ''; var D = sp.direct, K = sp.playoff;
    return (D === 1 ? '1.º' : '1.º–' + D + '.º') + ' directo a ' + (D === 1 ? 'la final' : MAGNA.koName(D * 2).toLowerCase()) + ', ' + (D + 1) + '.º–' + (D + K) + '.º play-off' + (sp.out ? ', ' + (D + K + 1) + '.º en adelante eliminados' : ''); }
  function chTxt(c) { return chTxtN((c.groups ? c.groups[0].teamIds : c.teamIds).length); }
  // cuántos (q+1).º hacen falta para completar una llave exacta (2, 4, 8, 16) cuando los grupos son impares
  var BEST = 'best';
  function bestOf(g, q, lo) { var k = g * q, size = 1; while (size < k) size *= 2; if (size === k || g < 2) return 0; var need = size - k; return need <= g && lo > q ? need : 0; }
  function plan(f, n, g, q, legs) {
    if (n < $.TF[f].min) return { ok: false, t: 'Elige al menos ' + $.TF[f].min + ' equipos.' };
    if (f === 'champions') { if (!q) return { ok: true, t: '<b>' + n + ' equipos</b> en ' + (g > 1 ? g + ' grupos' : 'una sola tabla') + '. <b>No se genera ningún partido:</b> tú creas cada jornada y después cada cruce de la eliminatoria.' };
      if (n < g * 3) return { ok: false, t: 'Con ' + g + ' grupos necesitas al menos ' + g * 3 + ' equipos (3 por grupo).' };
      var sz = []; for (var i = 0; i < g; i++) sz.push(Math.floor(n / g) + (i < n % g ? 1 : 0)); var L2 = legs === 2 ? 2 : 1, mt = sz.reduce(function (a, x) { return a + x * (x - 1) / 2 * L2; }, 0), jr = rrRounds(sz[0]) * L2;
      return { ok: true, t: '<b>' + n + ' equipos</b> en ' + (g > 1 ? g + ' grupos de ' + (sz[0] === sz[g - 1] ? sz[0] : sz[g - 1] + '–' + sz[0]) + ' (sorteo automático)' : 'una sola tabla') + ' · <b>' + jr + ' jornadas, ' + mt + ' partidos</b>' + (L2 === 2 ? ' (ida y vuelta)' : '') + ' creados solos.' + (sz[0] % 2 ? ' Como los grupos son impares, en cada jornada un equipo descansa.' : '') + ' Después tú armas los cruces.' }; }
    if (f === 'groups_knockout') { if (n < g * 2) return { ok: false, t: 'Con ' + g + ' grupos necesitas al menos ' + g * 2 + ' equipos.' }; if (Math.floor(n / g) < q) return { ok: false, t: 'Con ' + n + ' equipos en ' + g + ' grupos no pueden clasificar ' + q + ' por grupo.' }; if (g * q < 2) return { ok: false, t: 'Con 1 grupo deben clasificar al menos 2.' };
      var lo = Math.floor(n / g), hi = Math.ceil(n / g), size = 1; while (size < g * q) size *= 2; var bx = bestOf(g, q, lo); if (BEST === 'byes') bx = 0;
      if (bx) { var tot = g * q + bx; return { ok: true, t: '<b>' + n + ' equipos</b> en ' + g + ' grupos de ' + (lo === hi ? lo : lo + '–' + hi) + ' (sorteo automático). Pasan ' + (q === 1 ? 'los ' + g + ' primeros' : 'los ' + q + ' primeros de cada grupo') + ' + <b>los ' + bx + ' mejores ' + (q + 1) + '.º</b> = ' + tot + ' equipos → <b>' + MAGNA.koName(tot).toLowerCase() + '</b>. Los mejores se eligen por puntos, luego diferencia de goles y goles a favor.' }; }
      return { ok: true, t: '<b>' + n + ' equipos</b> en ' + g + ' grupo' + (g > 1 ? 's' : '') + ' de ' + (lo === hi ? lo : lo + '–' + hi) + ' (sorteo automático). Pasan ' + q + ' por grupo → ' + MAGNA.koName(size).toLowerCase() + (size > g * q ? ' (' + (size - g * q) + ' pasan directo a la siguiente ronda)' : '') + '.' }; }
    if (f === 'knockout' && legs === 2) { if (n & (n - 1)) return { ok: false, t: 'Con ida y vuelta el número de equipos tiene que ser 2, 4, 8 o 16 (llevas ' + n + ').' }; return { ok: true, t: '<b>' + n + ' equipos</b> · ' + (n / 2) + (n === 2 ? ' llave' : ' llaves') + ' de ' + MAGNA.koName(n).toLowerCase() + ' a <b>ida y vuelta</b> (tú eliges los cruces). Pasa quien meta más goles en el global; si queda igual, se juega un partido de desempate.' }; }
    if (f === 'knockout') { var s = 1; while (s < n) s *= 2; return { ok: true, t: '<b>' + n + ' equipos</b> · primera ronda: ' + MAGNA.koName(s).toLowerCase() + (s > n ? ' (' + (s - n) + ' pasan directo a la siguiente ronda)' : '') + '.' }; }
    return { ok: true, t: '<b>' + n + ' equipos</b> · ' + rrRounds(n) + ' jornadas (' + n * (n - 1) / 2 + ' partidos). Al terminar, el líder es campeón.' };
  }
  function edInfo(raw) { var base = MAGNA.baseName(raw), k = nk(base), same = S().tournaments.filter(function (c) { return nk(MAGNA.baseName(c.name)) === k; }).sort(function (a, b) { return a.id - b.id; }),
      hist = (S().history || []).filter(function (e) { return nk(MAGNA.baseName(e.name)) === k; }), manual = 0;
    // ediciones ya registradas como trofeos con temporada en romano (OmegaCup IV, V…)
    S().teams.forEach(function (t) { (t.trophies || []).forEach(function (x) { if (nk(MAGNA.baseName(x.name)) === k) { var r = MAGNA.romanNo(x.season); if (r && r > manual) manual = r; if (!same.length && !hist.length) base = MAGNA.baseName(x.name); } }); });
    if (same.length) base = MAGNA.baseName(same[0].name); else if (hist.length) base = MAGNA.baseName(hist[0].name); // se respeta cómo se escribió la primera edición
    var start = Math.max(manual, hist.length), last = start;
    same.forEach(function (c) { var e = MAGNA.editionNo(c.name); last = e ? Math.max(last, e) : last + 1; });
    var n = (same.length || start) ? last + 1 : 1;
    return { base: base, n: n, prev: n - 1, name: n > 1 ? MAGNA.editionName(base, n) : base, number: function () { var x = start; same.forEach(function (c) { if (MAGNA.editionNo(c.name) == null) c.name = MAGNA.editionName(base, ++x); else x = Math.max(x, MAGNA.editionNo(c.name)); }); } }; }
  function webLink(c) { return $.TF[c.format] ? $.TF[c.format].p + (c.format === 'champions' ? '?t=' + c.id : '') : 'competiciones.html'; }
  // ---------- crear torneo: asistente paso a paso (elige el tipo, los equipos, los ajustes y listo) ----------
  var PRE = [
    { k: 'champions', f: 'champions', legs: 2, n: 'Champions', nm: 'Champions Magna', img: 'img/bn-champions-sm.webp', c: '#22d3ee', d: 'Fase de liga con jornadas que armas tú y después cruces.' },
    { k: 'omega', f: 'knockout', legs: 2, n: 'OmegaCup', nm: 'OmegaCup', img: 'img/bn-omega-sm.webp', c: '#ff8a3d', d: 'Eliminatoria a ida y vuelta: gana el global.' },
    { k: 'nova', f: 'knockout', legs: 1, n: 'Supernova', nm: 'Supernova', img: 'img/bn-starnova-sm.webp', c: '#9f8bff', d: 'Eliminatoria a partido único: el que pierde se va.' },
    { k: 'mundial', f: 'groups_knockout', n: 'Mundial', nm: 'Mundial Magna', img: 'img/bn-mundial-sm.webp', c: '#2ee59d', d: 'Grupos y después eliminatoria con los mejores.' },
    { k: 'rr', f: 'round_robin', n: 'Todos contra todos', nm: 'Copa Magna', img: 'img/bn-liga-sm.webp', c: '#ffd23f', d: 'Una vuelta: gana quien más puntos sume.' },
    { k: 'ko', f: 'knockout', legs: 1, n: 'Otro torneo', nm: '', img: 'img/bn-amistoso-sm.webp', c: '#ff4fa3', d: 'Eliminatoria con el nombre que quieras.' }
  ];
  function wzCss() { if (document.getElementById('wz-css')) return; var st = document.createElement('style'); st.id = 'wz-css'; st.textContent =
    '.wz{--wc:#c6ff1a}.wz-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:4px 0 16px}.wz-steps span{padding:8px 6px;background:rgba(255,255,255,.06);font:700 10px "Space Mono",monospace;letter-spacing:.1em;text-transform:uppercase;text-align:center;color:#9a90c0;border-top:3px solid transparent}.wz-steps span.on{background:#c6ff1a;color:#0c0716;border-top-color:#0c0716}.wz-steps span.ok{color:#c6ff1a;border-top-color:#c6ff1a}' +
    '.wz-q{margin:0 0 12px;font:400 clamp(20px,3vw,26px)/1.1 "Archivo Black",Archivo,sans-serif;text-transform:uppercase}' +
    '.wz-pre{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}.wz-p{position:relative;isolation:isolate;overflow:hidden;min-height:132px;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;padding:12px;border:0;border-top:5px solid var(--pc);background:#0c0716;color:#fff;text-align:left;cursor:pointer;font:inherit;box-shadow:5px 5px 0 #000;transition:transform .15s}' +
    '.wz-p:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,rgba(12,7,22,.95) 15%,rgba(12,7,22,.35)),var(--pi) center/cover}.wz-p:hover{transform:translate(-2px,-3px)}.wz-p.on{box-shadow:0 0 0 3px var(--pc),5px 5px 0 #000}' +
    '.wz-p b{font:400 19px "Archivo Black",Archivo,sans-serif;text-transform:uppercase}.wz-p small{color:#d8d0f5;font-size:12px;line-height:1.3}.wz-p em{position:absolute;top:8px;right:8px;padding:3px 7px;background:var(--pc);color:#0c0716;font:700 10px "Space Mono",monospace;font-style:normal;text-transform:uppercase}' +
    '.wz-tm{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}.wz-t{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;border:2px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);color:#fff;cursor:pointer;font:700 12px Archivo,sans-serif;transition:transform .12s}' +
    '.wz-t .cr,.wz-t>span:first-child{filter:grayscale(1);opacity:.45;transition:.15s}.wz-t.on{border-color:#c6ff1a;background:rgba(198,255,26,.08)}.wz-t.on .cr,.wz-t.on>span:first-child{filter:none;opacity:1}.wz-t:hover{transform:translateY(-2px)}' +
    '.wz-tb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px}.wz-n{font:400 34px/1 "Archivo Black",Archivo,sans-serif;color:#c6ff1a}.wz-tb .sp{flex:1}' +
    '.wz-seg{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 12px}.wz-seg button{padding:10px 14px;border:2px solid rgba(255,255,255,.14);background:transparent;color:#fff;font:700 12px "Space Mono",monospace;cursor:pointer}.wz-seg button.on{background:#c6ff1a;border-color:#c6ff1a;color:#0c0716}' +
    '.wz-lb{display:block;margin:12px 0 4px;font:700 10px "Space Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:#9a90c0}' +
    '.wz-sum{position:relative;isolation:isolate;overflow:hidden;padding:18px;border-left:6px solid var(--pc);background:#0c0716;box-shadow:5px 5px 0 #000}.wz-sum:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(12,7,22,.97) 40%,rgba(12,7,22,.6)),var(--pi) center/cover}' +
    '.wz-sum h4{margin:6px 0 4px!important;font:400 28px/1 "Archivo Black",Archivo,sans-serif!important;letter-spacing:0!important;color:#fff!important;text-transform:uppercase}.wz-sum .tf-plan{margin:10px 0 0}.wz-cr{display:flex;flex-wrap:wrap;gap:4px;margin-top:10px}' +
    '.wz-nav{display:flex;gap:8px;justify-content:space-between;align-items:center;margin-top:16px;flex-wrap:wrap}.wz-nav .sp{flex:1}' +
    '@media(max-width:560px){.wz-steps span{font-size:8px;padding:6px 2px}.wz-pre{grid-template-columns:1fr 1fr}.wz-p{min-height:110px}.wz-p b{font-size:15px}}';
    document.head.appendChild(st); }
  // estilo «elige tu copa» para el asistente de torneos (va por encima del estilo plano del panel)
  function wzxCss() { if (document.getElementById('wzx-css')) return; var st = document.createElement('style'); st.id = 'wzx-css'; st.textContent =
    '.md:has(.wzx){width:min(1040px,96vw)!important;max-width:none!important;max-height:calc(100vh - 32px)!important;max-height:calc(100dvh - 32px)!important;overflow-y:auto!important;background:#0d0c12!important;border:1px solid rgba(241,238,247,.12)!important}' +
    '.wzx{--wc:#7c4dff;color:#f1eef7}' +
    '.wzx .wz-steps{display:grid;gap:6px;margin:2px 0 18px}.wzx .wz-steps span{position:relative;padding:10px 8px 8px!important;background:#15121d!important;border:0!important;border-radius:0!important;border-top:3px solid #2a2438!important;color:#7d7692!important;font:700 10px "JetBrains Mono",monospace!important;letter-spacing:.12em;text-transform:uppercase;text-align:left}' +
    '.wzx .wz-steps span.ok{border-top-color:#2ee59d!important;color:#2ee59d!important}.wzx .wz-steps span.on{border-top-color:var(--wc)!important;color:#fff!important;background:color-mix(in srgb,#7c4dff 18%,#15121d)!important}' +
    '.wzx .wz-q{margin:0 0 14px!important;font:400 clamp(30px,4.4vw,48px)/.95 Anton,Impact,"Arial Narrow",sans-serif!important;letter-spacing:.01em!important;text-transform:uppercase!important;color:#f1eef7!important}' +
    '.wzx .wz-pre{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))!important;gap:12px!important}' +
    '.wzx .wz-p{position:relative!important;isolation:isolate;overflow:hidden!important;min-height:170px!important;display:flex!important;flex-direction:column!important;justify-content:flex-end!important;gap:4px!important;padding:14px!important;border:1px solid rgba(241,238,247,.12)!important;border-radius:0!important;background:#100e16!important;box-shadow:none!important;color:#fff!important;text-align:left!important;cursor:pointer;transition:transform .25s cubic-bezier(.2,1.4,.4,1),border-color .2s,box-shadow .2s!important}' +
    '.wzx .wz-p:before{content:""!important;display:block!important;position:absolute!important;inset:0!important;z-index:-2;background:var(--pi) center/cover no-repeat!important;opacity:.55;transition:transform .5s,opacity .3s}' +
    '.wzx .wz-p:after{content:""!important;position:absolute!important;left:0!important;top:0!important;width:auto!important;height:auto!important;inset:0!important;border-radius:0!important;z-index:-1;background:linear-gradient(180deg,transparent 20%,rgba(10,9,13,.92) 78%),linear-gradient(90deg,color-mix(in srgb,var(--pc) 40%,transparent),transparent 60%)!important}' +
    '.wzx .wz-p:hover{transform:translateY(-4px) rotate(-.6deg);border-color:var(--pc)!important;box-shadow:0 20px 40px -20px var(--pc)!important}.wzx .wz-p:hover:before{transform:scale(1.07);opacity:.8}' +
    '.wzx .wz-p.on{border-color:var(--pc)!important;box-shadow:0 0 0 2px var(--pc)!important}' +
    '.wzx .wz-p b{padding:0!important;font:400 30px/1 Anton,Impact,sans-serif!important;letter-spacing:.02em!important;text-transform:uppercase}' +
    '.wzx .wz-p small{padding:0!important;color:#d8d3e6!important;font-size:12.5px!important}' +
    '.wzx .wz-p em{position:absolute!important;top:12px;right:12px;left:auto!important;padding:4px 8px!important;background:rgba(10,9,13,.75)!important;border:1px solid var(--pc)!important;border-radius:0!important;color:#fff!important;font:700 9px "JetBrains Mono",monospace!important;font-style:normal!important;letter-spacing:.1em;text-transform:uppercase}' +
    '.wzx .wz-tb{display:flex;align-items:center;gap:8px;margin-bottom:12px}.wzx .wz-n{font:400 40px/1 Anton,Impact,sans-serif;color:var(--wc)}' +
    '.wzx .wz-tm{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(120px,1fr))!important;gap:8px!important}' +
    '.wzx .wz-t{position:relative;display:flex!important;flex-direction:column!important;align-items:center!important;gap:8px!important;padding:14px 8px!important;border:1px solid rgba(241,238,247,.12)!important;border-radius:0!important;background:#15121d!important;color:#c9c3d9!important;font:600 12.5px Archivo,sans-serif!important;cursor:pointer;opacity:.55;transition:transform .2s,opacity .2s,border-color .2s!important}' +
    '.wzx .wz-t.on{opacity:1;border-color:var(--wc)!important;background:color-mix(in srgb,#7c4dff 14%,#15121d)!important;color:#fff!important}' +
    '.wzx .wz-t.on:after{content:"✓";position:absolute;top:6px;right:8px;color:#2ee59d;font-weight:800}.wzx .wz-t:hover{transform:translateY(-2px)}' +
    '.wzx .wz-lb{display:block;margin:16px 0 6px!important;font:700 10px "JetBrains Mono",monospace!important;letter-spacing:.14em;text-transform:uppercase;color:#9a93b0!important}' +
    '.wzx .wz-seg{display:flex!important;flex-wrap:wrap;gap:6px!important;padding:0!important;background:none!important;border:0!important}' +
    '.wzx .wz-seg button{padding:10px 14px!important;border:1px solid rgba(241,238,247,.14)!important;border-radius:0!important;background:#15121d!important;color:#c9c3d9!important;font:600 13px Archivo,sans-serif!important;cursor:pointer}' +
    '.wzx .wz-seg button.on{border-color:var(--wc)!important;background:var(--wc)!important;color:#fff!important}' +
    '.wzx .tf-plan{margin-top:14px;padding:12px 14px;background:#15121d;border-left:3px solid var(--wc);border-radius:0;color:#d8d3e6}.wzx .tf-plan.bad{border-left-color:#ff5a6a}' +
    '.wzx .wz-sum{position:relative;isolation:isolate;overflow:hidden;padding:22px!important;border:1px solid var(--pc)!important;border-radius:0!important;background:#100e16!important;box-shadow:0 30px 60px -30px var(--pc)!important}' +
    '.wzx .wz-sum:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(10,9,13,.95) 35%,rgba(10,9,13,.4)),var(--pi) right center/cover no-repeat}' +
    '.wzx .wz-sum h4{margin:8px 0 10px!important;font:400 clamp(40px,6vw,72px)/.9 Anton,Impact,sans-serif!important;text-transform:uppercase}' +
    '.wzx .wz-sum .tf-badge{display:inline-block;padding:5px 9px;background:var(--pc);color:#0a090d;font:700 10px "JetBrains Mono",monospace;letter-spacing:.12em;text-transform:uppercase;border-radius:0}' +
    '.wzx .wz-nav{display:flex;align-items:center;gap:8px;margin-top:16px;padding-top:14px;border-top:1px solid rgba(241,238,247,.1)}.wzx .wz-nav .sp{flex:1}' +
    '.wzx .wz-nav .b.o{background:linear-gradient(90deg,#7c4dff,#ff5a6a)!important;border:0!important;color:#fff!important;font:400 17px Anton,Impact,sans-serif!important;letter-spacing:.06em;text-transform:uppercase;padding:12px 20px!important;border-radius:0!important}' +
    '.wz-cf{position:fixed;top:-12px;z-index:9999;width:9px;height:14px;pointer-events:none;animation:wzCf 2.6s cubic-bezier(.3,.6,.5,1) forwards}@keyframes wzCf{to{transform:translate(var(--x),105vh) rotate(var(--r));opacity:.85}}';
    document.head.appendChild(st); }
  function wzConfetti() { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; var C = ['#7c4dff', '#ff5a6a', '#2ee59d', '#ffd27a', '#5ad1ff', '#fff']; for (var i = 0; i < 80; i++) { var f = h('i', 'wz-cf'); f.style.left = Math.random() * 100 + 'vw'; f.style.background = C[i % C.length]; f.style.setProperty('--x', (Math.random() * 200 - 100) + 'px'); f.style.setProperty('--r', (Math.random() * 1000 - 500) + 'deg'); f.style.animationDelay = Math.random() * .6 + 's'; document.body.appendChild(f); (function (x) { setTimeout(function () { x.remove(); }, 3400); })(f); } }
  function newTour() {
    wzCss(); wzxCss();
    dialog('Nuevo torneo', function (b, close) {
      var pre = null, step = 0, sel = {}, legs = 2, bo = 3, koBo = 5, gN = 4, gQ = 2, chG = 1, chAuto = 1, nameTouched = false, DRAW = null, DKEY = '', board = null;
      S().teams.forEach(function (t) { sel[t.id] = true; });
      var wz = h('div', 'wz wzx'), stp = h('div', 'wz-steps'), body = h('div'), nav = h('div', 'wz-nav'), err = h('p', 'err'); wz.appendChild(stp); wz.appendChild(body); wz.appendChild(err); wz.appendChild(nav); b.appendChild(wz);
      var name = h('input', 'in'); name.maxLength = 40; name.oninput = function () { nameTouched = true; edHint(); }; var edh = h('p', 'hint');
      var de = h('textarea', 'in'); de.rows = 2; de.placeholder = 'Descripción (opcional)'; var ru = h('textarea', 'in'); ru.rows = 3; ru.placeholder = 'Reglas (opcional)';
      function edHint() { var v = (name.value || '').trim(); if (v.length < 2) { edh.textContent = ''; return; } var e = edInfo(v); edh.textContent = e.n > 1 ? '📚 Será la edición ' + MAGNA.toRoman(e.n) + ' de "' + e.base + '": ' + e.name : 'Primera edición de este torneo.'; }
      function ids() { return S().teams.filter(function (t) { return sel[t.id]; }).map(function (t) { return t.id; }); }
      function f() { return pre ? pre.f : 'knockout'; }
      function lg() { return f() === 'knockout' || f() === 'champions' ? legs : undefined; }
      function P() { return f() === 'champions' ? plan(f(), ids().length, chG, chAuto, lg()) : plan(f(), ids().length, gN, gQ, lg()); }
      // ¿este formato tiene sorteo? grupos (Mundial, Champions con grupos) o llaves de eliminatoria (2, 4, 8, 16 equipos)
      function drawKind() { var n = ids().length; if (f() === 'groups_knockout') return 'groups'; if (f() === 'champions' && chG > 1) return 'groups'; if (f() === 'knockout' && n >= 2 && !(n & (n - 1))) return 'pairs'; return null; }
      function drawN() { return f() === 'groups_knockout' ? gN : f() === 'champions' ? chG : ids().length / 2; }
      function LAST() { return drawKind() ? 4 : 3; }
      function seg(label, opts, cur, set) { body.appendChild(h('span', 'wz-lb', label)); var w = h('div', 'wz-seg'); opts.forEach(function (o) { var x = h('button', o[0] === cur ? 'on' : '', o[1]); x.type = 'button'; x.onclick = function () { set(o[0]); draw(); }; w.appendChild(x); }); body.appendChild(w); }
      function draw() {
        var key = f() + '|' + drawN() + '|' + ids().join(','); if (key !== DKEY) { DKEY = key; DRAW = null; }
        stp.innerHTML = ''; var SL = drawKind() ? ['Tipo', 'Equipos', 'Ajustes', '🎲 Sorteo', 'Listo'] : ['Tipo', 'Equipos', 'Ajustes', 'Listo']; stp.style.gridTemplateColumns = 'repeat(' + SL.length + ',1fr)'; SL.forEach(function (t, i) { stp.appendChild(h('span', i < step ? 'ok' : i === step ? 'on' : '', (i < step ? '✓ ' : (i + 1) + '. ') + t)); });
        body.innerHTML = ''; nav.innerHTML = ''; err.textContent = '';
        if (step === 0) {
          body.appendChild(h('h4', 'wz-q', 'Elige tu copa')); var g = h('div', 'wz-pre');
          PRE.forEach(function (x) { var c = h('button', 'wz-p' + (pre === x ? ' on' : '')); c.type = 'button'; c.style.setProperty('--pc', x.c); c.style.setProperty('--pi', 'url("' + x.img + '")'); if (x.legs === 2) c.appendChild(h('em', null, 'Ida y vuelta')); else if (x.f === 'knockout') c.appendChild(h('em', null, 'Partido único'));
            c.appendChild(h('b', null, x.n)); c.appendChild(h('small', null, x.d)); c.onclick = function () { pre = x; legs = x.legs || 2; if (!nameTouched) name.value = x.nm ? edInfo(x.nm).name : ''; step = 1; draw(); }; g.appendChild(c); });
          body.appendChild(g);
        } else if (step === 1) {
          var n = ids().length, tb = h('div', 'wz-tb'); tb.appendChild(h('span', 'wz-n', String(n))); tb.appendChild(h('span', null, 'equipos de ' + S().teams.length)); tb.appendChild(h('span', 'sp'));
          tb.appendChild(btn('Todos', function () { S().teams.forEach(function (t) { sel[t.id] = true; }); draw(); })); tb.appendChild(btn('Ninguno', function () { sel = {}; draw(); }));
          body.appendChild(h('h4', 'wz-q', 'Convoca a los equipos')); body.appendChild(tb);
          if (!S().teams.length) body.appendChild(h('p', 'sub', 'Primero registra equipos en la sección Equipos.'));
          var gg = h('div', 'wz-tm'); S().teams.forEach(function (t) { var x = h('button', 'wz-t' + (sel[t.id] ? ' on' : '')); x.type = 'button'; x.appendChild(M.crest(t.id, t.name, 44)); x.appendChild(h('span', null, t.name)); x.onclick = function () { if (sel[t.id]) delete sel[t.id]; else sel[t.id] = true; draw(); }; gg.appendChild(x); }); body.appendChild(gg);
          var p = P(), pl = h('div', 'tf-plan' + (p.ok ? '' : ' bad')); pl.innerHTML = p.t; body.appendChild(pl);
        } else if (step === 2) {
          body.appendChild(h('h4', 'wz-q', 'Las reglas del juego'));
          var ln = h('label', 'f', 'Nombre'); ln.appendChild(name); ln.appendChild(edh); body.appendChild(ln); edHint();
          if (f() === 'knockout') seg('Cada llave se juega', [[2, 'Ida y vuelta'], [1, 'Partido único']], legs, function (v) { legs = v; });
          if (f() === 'champions') { seg('Fase de liga', [[2, 'Ida y vuelta'], [1, 'Solo ida']], legs, function (v) { legs = v; }); seg('Equipos repartidos en', [[1, 'Una sola tabla'], [2, '2 grupos'], [3, '3 grupos'], [4, '4 grupos']], chG, function (v) { chG = v; }); seg('Las jornadas', [[1, '✨ Se crean solas'], [0, 'Las armo yo']], chAuto, function (v) { chAuto = v; }); }
          if (f() === 'groups_knockout') { seg('Grupos', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7'], [8, '8']], gN, function (v) { gN = v; }); seg('Clasifican por grupo', [[1, 'El 1.º'], [2, 'Los 2 primeros'], [3, 'Los 3'], [4, 'Los 4']], gQ, function (v) { gQ = v; });
            var bxn = bestOf(gN, gQ, Math.floor(ids().length / gN)); if (bxn) seg('Para que la llave cuadre', [['best', '✨ + los ' + bxn + ' mejores ' + (gQ + 1) + '.º'], ['byes', 'Pases directos']], BEST, function (v) { BEST = v; }); }
          seg(f() === 'champions' ? 'Fase de liga: cada partido' : 'Cada partido se juega', [[1, 'A 1 partida'], [3, 'Al mejor de 3'], [5, 'Al mejor de 5'], [7, 'Al mejor de 7']], bo, function (v) { bo = v; });
          if (f() === 'champions') seg('Play-off y eliminatoria (cuadro)', [[3, 'Al mejor de 3'], [5, 'Al mejor de 5 · BO5'], [7, 'Al mejor de 7']], koBo, function (v) { koBo = v; });
          var more = h('details', 'tf-more'); more.appendChild(h('summary', null, 'Descripción y reglas (opcional)')); more.appendChild(de); more.appendChild(ru); body.appendChild(more);
          var p2 = P(), pl2 = h('div', 'tf-plan' + (p2.ok ? '' : ' bad')); pl2.innerHTML = p2.t; body.appendChild(pl2);
        } else if (step === 3 && drawKind()) {
          var dk = drawKind(); body.appendChild(h('h4', 'wz-q', dk === 'groups' ? '🎲 El sorteo de grupos' : '🎲 El sorteo de las llaves'));
          body.appendChild(h('p', 'sub', dk === 'groups' ? 'Saca los equipos del bombo y repártelos en ' + drawN() + ' grupos. Pulsa «Sorteo en vivo» para verlo como en un Mundial, o arrástralos tú.' : 'Arma quién juega contra quién en ' + MAGNA.koName(ids().length).toLowerCase() + '. Las llaves 1 y 2 se cruzan después, la 3 y la 4 también, y así.'));
          var bw = h('div'); body.appendChild(bw); board = drawBoard(bw, { teams: ids(), mode: dk, n: drawN(), init: DRAW || [], onChange: function (v) { DRAW = v; } });
          body.appendChild(h('p', 'hint', '¿Prefieres que lo haga el sistema? Deja el bombo lleno y pulsa «Que lo sortee el sistema».'));
        } else {
          var sm = h('div', 'wz-sum'); sm.style.setProperty('--pc', pre.c); sm.style.setProperty('--pi', 'url("' + pre.img + '")'); var nm2 = (name.value || '').trim(), e2 = nm2.length >= 2 ? edInfo(nm2) : null;
          sm.appendChild(h('span', 'tf-badge', pre.n + (f() === 'knockout' || f() === 'champions' ? ' · ' + (legs === 2 ? 'ida y vuelta' : f() === 'champions' ? 'solo ida' : 'partido único') : ''))); sm.appendChild(h('h4', null, e2 ? e2.name : 'Sin nombre')); body.appendChild(h('h4', 'wz-q', '¡Todo listo!'));
          var cr = h('div', 'wz-cr'); ids().forEach(function (id) { cr.appendChild(M.crest(id, MAGNA.teamName(id), 28)); }); sm.appendChild(cr);
          if (DRAW && drawKind()) { var dv2 = h('div', 'wz-dr'); DRAW.forEach(function (L, k) { var d = h('div'); d.appendChild(h('b', null, drawKind() === 'groups' ? 'Grupo ' + GN[k] : 'Llave ' + (k + 1))); d.appendChild(h('small', null, L.map(MAGNA.teamName).join(drawKind() === 'groups' ? ', ' : ' vs '))); dv2.appendChild(d); }); sm.appendChild(dv2); }
          var p3 = P(), pl3 = h('div', 'tf-plan' + (p3.ok ? '' : ' bad')); pl3.innerHTML = p3.t.replace(' (sorteo automático)', DRAW && drawKind() === 'groups' ? ' (sorteo hecho por ti)' : ' (sorteo automático)'); sm.appendChild(pl3); body.appendChild(sm);
        }
        if (step > 0) nav.appendChild(btn('← Atrás', function () { step--; draw(); })); else nav.appendChild(btn('Cancelar', close));
        nav.appendChild(h('span', 'sp'));
        if (step === 1) nav.appendChild(btn('Siguiente →', function () { var p = P(); if (!p.ok) { err.textContent = p.t.replace(/<[^>]+>/g, ''); return; } step = 2; draw(); }, 'o'));
        if (step === 2) nav.appendChild(btn(drawKind() ? '🎲 Ir al sorteo →' : 'Revisar →', function () { if (!okName(name.value, 2, 40)) { err.textContent = 'Escribe un nombre (2 a 40 caracteres).'; name.focus(); return; } var p = P(); if (!p.ok) { err.textContent = p.t.replace(/<[^>]+>/g, ''); return; } step = 3; draw(); }, 'o'));
        if (step === 3 && drawKind()) { nav.appendChild(btn('Que lo sortee el sistema', function () { DRAW = null; step = 4; draw(); }));
          nav.appendChild(btn('Revisar →', function () { if (board && board.busy()) { err.textContent = 'Espera a que termine el sorteo.'; return; } var v = board ? board.get() : DRAW, left = board ? board.pot().length : 0;
            if (left) { err.textContent = 'Quedan ' + left + ' equipos en el bombo. Sortéalos o pulsa «Que lo sortee el sistema».'; return; }
            if (drawKind() === 'groups') { var mn = f() === 'groups_knockout' ? Math.max(2, gQ) : 3, sm0 = v.filter(function (L) { return L.length < mn; })[0]; if (sm0) { err.textContent = 'Cada grupo necesita al menos ' + mn + ' equipos.'; return; } }
            DRAW = v; step = 4; draw(); }, 'o')); }
        if (step === LAST()) { nav.appendChild(btn('Guardar borrador', function () { create(false); })); nav.appendChild(btn(f() === 'champions' ? '🚀 Crear y empezar fase de liga' : '🚀 Crear y generar calendario', function () { create(true); }, 'o')); }
      }
      function create(gen) {
        var n = okName(name.value, 2, 40); if (!n) { err.textContent = 'Escribe un nombre (2 a 40 caracteres).'; return; }
        var ed = edInfo(n); n = ed.name; var p = P(); if (gen && !p.ok) { err.textContent = p.t.replace(/<[^>]+>/g, ''); return; }
        var c = { id: MAGNA.id(), name: n, description: (de.value || '').slice(0, 500), status: gen ? 'active' : 'draft', teamIds: ids(), format: f(), best_of: bo, legs: lg(), rules: (ru.value || '').slice(0, 2000), state: null };
        if (f() === 'groups_knockout') { c.gcfg = { n: gN, q: gQ }; var bk = BEST === 'byes' ? 0 : bestOf(gN, gQ, Math.floor(ids().length / gN)); if (bk) c.gcfg.best = bk; }
        if (f() === 'champions') { c.gcfg = { n: chG, auto: !!chAuto }; c.ko_bo = koBo; }
        var DK = drawKind(); if (DRAW && DK === 'groups') c.groups = DRAW.map(function (L, k) { return { name: GN[k], teamIds: L.slice() }; });
        ed.number(); S().tournaments.push(c); MAGNA.addNews('tournament_created', ed.n > 1 ? 'Arranca ' + ed.name + ', la edición ' + MAGNA.toRoman(ed.n) + ' de ' + ed.base + '.' : 'Se crea el torneo: ' + n + '.');
        if (gen) { var e = generate(c); if (e) { c.status = 'draft'; err.textContent = e; MAGNA.save(); return; }
          if (DRAW && DK === 'pairs' && c.state && c.state.phase === 'knockout') { if (c.legs === 2) legs2(c, c.state.round, DRAW.map(function (p) { return [p[0], p[1]]; })); else { var km = mms(c).filter(function (m) { return m.round === c.state.round; }); km.forEach(function (m, i) { if (DRAW[i]) { m.home = DRAW[i][0]; m.away = DRAW[i][1]; } }); } }
          MAGNA.addNews('tournament_bracket', 'Arranca ' + n + ': ya está el calendario.'); }
        if (gen) wzConfetti(); close(); commit(gen ? 'Torneo creado y calendario generado' : 'Borrador guardado'); tourDlg(c.id);
      }
      draw();
    });
  }
  // ---------- indicador de ida y vuelta: ○○ sin jugar · ●○ jugaron uno · ●● jugaron los dos ----------
  function legsPanel(c) {
    var ms = S().matches.filter(function (m) { return m.type === 'tournament' && m.cid === c.id && m.status !== 'cancelled'; }); if (!ms.length) return null;
    var two = c.legs === 2 || ms.some(function (m) { return m.leg; }); if (!two) return null;
    var G = {}, order = [];
    ms.forEach(function (m) { var ko = m.tie != null || /ida|vuelta/i.test(m.round || ''), stage = ko ? String(m.round || '').replace(/\s*·\s*(ida|vuelta)\s*$/i, '') : (c.format === 'champions' ? 'Fase de liga' : 'Partidos');
      if (/desempate/i.test(m.round || '')) return; var a = Math.min(m.home, m.away), bb = Math.max(m.home, m.away), k = stage + '|' + a + '|' + bb;
      if (!G[k]) { G[k] = { stage: stage, a: a, b: bb, ms: [] }; order.push(k); } G[k].ms.push(m); });
    var w = h('div', 'lg-w'), stages = {}; order.forEach(function (k) { var g = G[k]; (stages[g.stage] = stages[g.stage] || []).push(g); });
    var tot = { 0: 0, 1: 0, 2: 0 };
    Object.keys(stages).forEach(function (st) { var L = stages[st]; w.appendChild(h('h4', 'lg-h', st)); var gr = h('div', 'lg-g');
      L.forEach(function (g) { var fin = g.ms.filter(function (m) { return m.status === 'finished'; }), live = g.ms.some(function (m) { return m.status === 'live'; }), n = Math.min(2, fin.length); tot[n]++;
        var r = h('div', 'lg-r s' + n + (live ? ' lv' : '')), dots = h('span', 'lg-d'); for (var i = 0; i < 2; i++) dots.appendChild(h('i', i < n ? 'on' : (live && i === n ? 'lv' : '')));
        r.appendChild(M.crest(g.a, MAGNA.teamName(g.a), 22)); r.appendChild(h('b', null, MAGNA.teamName(g.a) + ' – ' + MAGNA.teamName(g.b))); r.appendChild(M.crest(g.b, MAGNA.teamName(g.b), 22));
        var ga = 0, gb2 = 0; fin.forEach(function (m) { ga += m.home === g.a ? m.hs : m.as; gb2 += m.home === g.b ? m.hs : m.as; });
        r.appendChild(h('small', null, n ? fin.map(function (m) { return (m.home === g.a ? m.hs + '-' + m.as : m.as + '-' + m.hs); }).join(' · ') + (n === 2 ? ' · global ' + ga + '-' + gb2 : '') : (g.ms.length < 2 ? 'falta crear la vuelta' : 'sin jugar')));
        r.appendChild(dots); r.title = n === 2 ? 'Ya jugaron ida y vuelta' : n === 1 ? 'Jugaron 1 de 2 partidos' : 'Todavía no juegan'; gr.appendChild(r); });
      w.appendChild(gr); });
    var lgd = h('p', 'lg-l'); lgd.innerHTML = '<span class="lg-d"><i class="on"></i><i class="on"></i></span> ' + tot[2] + ' jugaron los dos · <span class="lg-d"><i class="on"></i><i></i></span> ' + tot[1] + ' solo uno · <span class="lg-d"><i></i><i></i></span> ' + tot[0] + ' sin jugar';
    w.insertBefore(lgd, w.firstChild); var lgh = h('div', 'gm-h'); lgh.appendChild(h('b', null, '↔ Ida y vuelta')); lgh.appendChild(h('small', null, 'quién ya jugó sus dos partidos')); w.insertBefore(lgh, w.firstChild);
    if (!document.getElementById('lg-css')) { var stl = document.createElement('style'); stl.id = 'lg-css'; stl.textContent = '.lg-w{margin-top:14px}.lg-h{margin:12px 0 6px;font:700 11px "Space Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#9a90c0}.lg-g{display:grid;grid-template-columns:1fr;gap:6px}.lg-l.lg-card{margin:10px 0 0;padding:8px 10px;background:rgba(255,255,255,.04);border-left:3px solid #c6ff1a;font-size:12px}.lg-r{display:grid;grid-template-columns:22px minmax(0,1fr) 22px auto auto;align-items:center;gap:8px;padding:8px 10px;background:rgba(255,255,255,.04);border-left:4px solid #555}.lg-r.s1{border-left-color:#ffd23f}.lg-r.s2{border-left-color:#2ee59d}.lg-r.lv{border-left-color:#ff3b30}.lg-r b{color:#fff!important;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lg-r small{color:#9a90c0;font:700 10px "Space Mono",monospace;white-space:nowrap}.lg-d{display:inline-flex;gap:3px;vertical-align:middle}.lg-d i{width:11px;height:11px;border-radius:50%;border:2px solid #6b6290}.lg-d i.on{background:#2ee59d;border-color:#2ee59d}.lg-d i.lv{background:#ff3b30;border-color:#ff3b30;animation:lgP 1s infinite}@keyframes lgP{50%{opacity:.3}}.lg-l{margin:4px 0 0;font-size:13px;color:#9a90c0}@media(max-width:560px){.lg-r{grid-template-columns:22px minmax(0,1fr) 22px auto}.lg-r small{grid-column:2/4}}'; document.head.appendChild(stl); }
    return w; }
  function steps(c) { var f = c.format; if (manual(c)) return ['Equipos', 'Fase de liga', 'Eliminatoria', 'Campeón']; return f === 'champions' ? ['Equipos', 'Calendario', 'Fase de liga', 'Play-off', 'Eliminatoria', 'Campeón'] : f === 'groups_knockout' ? ['Equipos', 'Calendario', 'Fase de grupos', 'Eliminatoria', 'Campeón'] : f === 'knockout' ? ['Equipos', 'Calendario', 'Eliminatoria', 'Campeón'] : ['Equipos', 'Calendario', 'Liga', 'Campeón']; }
  function manual(c) { return c.format === 'champions' && (c.manual || !c.state); }
  function stepIx(c) { var st = c.state, s = steps(c); if (manual(c)) return !st ? 0 : st.phase === 'groups' ? 1 : st.phase === 'done' ? 3 : 2; if (!st) return c.teamIds.length < ($.TF[c.format] || $.TF.knockout).min ? 0 : 1; if (st.phase === 'done') return s.length - 1;
    if (st.phase === 'groups' || st.phase === 'league') return 2; if (st.phase === 'playoff') return 3; return s.length - 2; }
  function phaseLabel(c) { if (c.state && c.state.phase === 'done') return '🏆 ' + MAGNA.teamName(c.state.champion); if (c.state && c.state.round && c.state.phase !== 'groups') return c.state.round; return steps(c)[stepIx(c)]; }
  function phaseMatches(c) { var st = c.state, ms = S().matches.filter(function (m) { return m.type === 'tournament' && m.cid === c.id && m.status !== 'cancelled'; });
    if (st.phase === 'groups') return ms.filter(function (m) { return m.group; }); if (st.phase === 'league') return ms; if (st.phase === 'ko') return ms.filter(function (m) { return !m.group; }); return ms.filter(function (m) { return m.round === st.round || String(m.round || '').indexOf(st.round + ' · ') === 0; }); }
  function proclaim(c) { var ms = phaseMatches(c); if (ms.some(function (m) { return m.status !== 'finished'; })) return 'Aún hay partidos sin terminar.'; var t = MAGNA.groupTable(c, { teamIds: c.teamIds })[0]; if (!t) return 'No hay equipos.';
    c.state = { phase: 'done', champion: t.team_id }; MAGNA.addNews('tournament_bracket', t.team + ' es campeón de ' + c.name + '.'); return null; }
  // ---------- Gestionar: piezas visuales (portada, tabla con escudos y tablero de partidos) ----------
  function kindOf(c) { var n = c.name || ''; if (c.format === 'champions' || /champions/i.test(n)) return PRE[0]; if (c.format === 'groups_knockout' || /mundial/i.test(n)) return PRE[3]; if (/(super|star)\s*nova/i.test(n)) return PRE[2]; if (/omega/i.test(n) || (c.format === 'knockout' && c.legs === 2)) return PRE[1]; if (c.format === 'round_robin') return PRE[4]; return PRE[5]; }
  function gmCss() { wzCss(); if (document.getElementById('gm-css')) return; var st = document.createElement('style'); st.id = 'gm-css'; st.textContent =
    '.gm-hero{position:relative;isolation:isolate;overflow:hidden;margin:-4px 0 14px;padding:18px 18px 16px;border-top:5px solid var(--pc);background:#0c0716;box-shadow:5px 5px 0 #000}.gm-hero:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(12,7,22,.96) 35%,rgba(12,7,22,.45)),var(--pi) center/cover}' +
    '.gm-hero h2{margin:6px 0 8px!important;font:400 clamp(24px,4vw,36px)/1 "Archivo Black",Archivo,sans-serif!important;text-transform:uppercase;color:#fff}.gm-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.gm-chips span{padding:5px 9px;background:rgba(255,255,255,.1);font:700 10px "Space Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:#fff}.gm-chips span.on{background:#2ee59d;color:#0c0716}.gm-chips span.k{background:var(--pc);color:#0c0716}.gm-chips a{margin-left:auto;color:#c6ff1a;font:700 11px "Space Mono",monospace;text-transform:uppercase;text-decoration:none}' +
    '.gm-stats{display:flex;gap:0;margin-top:12px;width:fit-content;max-width:100%;border:2px solid #000}.gm-stats div{padding:8px 14px;background:rgba(12,7,22,.8);border-top:3px solid #c6ff1a}.gm-stats div+div{border-left:2px solid #000}.gm-stats div:nth-child(2){border-top-color:#ffd23f}.gm-stats div:nth-child(3){border-top-color:#ff3b30}.gm-stats b{display:block;font:400 22px/1 "Archivo Black",Archivo,sans-serif;color:#fff}.gm-stats small{font:700 9px "Space Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#b9aee0}' +
    '.tf-steps{display:grid!important;grid-template-columns:repeat(var(--n,4),1fr);gap:4px!important}.tf-steps span{border-radius:0!important;text-align:center;font:700 10px "Space Mono",monospace!important;letter-spacing:.08em;text-transform:uppercase;padding:8px 4px!important;border:0!important;border-top:3px solid transparent!important;background:rgba(255,255,255,.05)!important;color:#9a90c0!important}.tf-steps span.ok{border-top-color:#2ee59d!important;color:#2ee59d!important}.tf-steps span.on{background:#c6ff1a!important;color:#0c0716!important}' +
    '.tf-next{border-radius:0!important;border:0!important;border-left:6px solid #c6ff1a!important;background:linear-gradient(90deg,rgba(198,255,26,.08),transparent 70%),rgba(255,255,255,.03)!important;box-shadow:5px 5px 0 #000}.tf-next h4{font:400 18px "Archivo Black",Archivo,sans-serif!important;text-transform:uppercase;letter-spacing:0!important;color:#fff!important}' +
    '.gm-h{display:flex;align-items:baseline;gap:10px;margin:20px 0 8px}.gm-h b{font:400 20px "Archivo Black",Archivo,sans-serif;text-transform:uppercase}.gm-h small{color:#9a90c0;font:700 10px "Space Mono",monospace;letter-spacing:.1em;text-transform:uppercase}' +
    '.gm-tb{display:flex;flex-direction:column;gap:2px;background:#000}.gm-tr{display:grid;grid-template-columns:34px 26px minmax(0,1fr) repeat(4,38px) 46px;align-items:center;gap:6px;padding:7px 10px;background:#1a1130;font-size:13px}.gm-tr.hd{background:#0c0716;color:#9a90c0;font:700 9px "Space Mono",monospace;letter-spacing:.1em;text-transform:uppercase}.gm-tr>span{text-align:center}.gm-tr b{font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gm-tr .p{font:400 15px "Archivo Black",Archivo,sans-serif;color:#c6ff1a}.gm-tr .n{font:400 14px "Archivo Black",Archivo,sans-serif}.gm-tr.q{border-left:4px solid #2ee59d}.gm-tr.po{border-left:4px solid #ffd23f}.gm-tr.out{opacity:.6}' +
    '.gm-rd{margin:12px 0 6px;font:700 10px "Space Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:#c6ff1a}.gm-ms{display:grid;grid-template-columns:1fr;gap:6px}' +
    '.gm-m{display:grid;grid-template-columns:minmax(0,1fr) 74px minmax(0,1fr) auto;align-items:center;gap:8px;padding:8px 10px;background:#1a1130;border-left:4px solid #4a3f6b}.gm-m.fin{border-left-color:#2ee59d}.gm-m.lv{border-left-color:#ff3b30}.gm-m .t{display:flex;align-items:center;gap:8px;min-width:0}.gm-m .t.a{flex-direction:row-reverse;text-align:right}.gm-m .t b{color:#fff!important;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gm-m .t.w b{color:#c6ff1a!important}' +
    '.gm-sc{text-align:center}.gm-sc strong{display:block;font:400 18px/1 "Archivo Black",Archivo,sans-serif;color:#fff}.gm-sc small{display:block;margin-top:3px;font:700 9px "Space Mono",monospace;color:#9a90c0;white-space:nowrap}.gm-m.lv .gm-sc small{color:#ff3b30}' +
    '.md .tf-more>summary,.tf-more>summary{padding:10px 12px;background:rgba(255,255,255,.04);font:700 11px "Space Mono",monospace;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}.gm-ac{display:flex;gap:4px}.gm-ac button{min-height:0!important;padding:6px 9px!important;font-size:12px!important}' +
    '@media(max-width:600px){.gm-m{grid-template-columns:minmax(0,1fr) 60px minmax(0,1fr)}.gm-ac{grid-column:1/-1;justify-content:flex-end}.gm-tr{grid-template-columns:26px 22px minmax(0,1fr) 30px 30px 40px}.gm-tr>:nth-child(5),.gm-tr>:nth-child(6){display:none}}';
    document.head.appendChild(st); }
  function gmHero(c, box) { gmCss(); var K = kindOf(c), F = $.TF[c.format] || $.TF.knockout, hr = h('div', 'gm-hero'); hr.style.setProperty('--pc', K.c); hr.style.setProperty('--pi', 'url("' + K.img + '")');
    var ch = h('div', 'gm-chips'); ch.appendChild(h('span', 'k', F.i + ' ' + (K.k === 'ko' ? F.n : K.n))); if (c.format === 'knockout' || c.format === 'champions') ch.appendChild(h('span', null, c.legs === 2 ? '↔ Ida y vuelta' : '1 partido')); if (c.best_of) ch.appendChild(h('span', null, (c.format === 'champions' ? 'Liga: al mejor de ' : 'Al mejor de ') + c.best_of)); if (c.format === 'champions') ch.appendChild(h('span', null, 'Cuadro: BO' + (c.ko_bo || 5)));
    ch.appendChild(h('span', c.status === 'active' ? 'on' : '', $.ST[c.status] || c.status)); var wl = h('a', null, 'Ver en la web ↗'); wl.href = webLink(c); wl.target = '_blank'; wl.rel = 'noopener'; ch.appendChild(wl); hr.appendChild(ch);
    hr.appendChild(h('h2', null, c.name)); var cr = h('div', 'wz-cr'); (c.teamIds || []).forEach(function (id) { cr.appendChild(M.crest(id, MAGNA.teamName(id), 24)); }); hr.appendChild(cr);
    var ms = mms(c), fin = ms.filter(function (m) { return m.status === 'finished'; }).length, lv = ms.filter(function (m) { return m.status === 'live'; }).length, sts = h('div', 'gm-stats');
    [[c.teamIds.length, 'Equipos'], [fin + '/' + ms.length, 'Jugados'], [lv, 'En vivo']].forEach(function (x) { var d = h('div'); d.appendChild(h('b', null, String(x[0]))); d.appendChild(h('small', null, x[1])); sts.appendChild(d); }); hr.appendChild(sts);
    box.appendChild(hr); }
  function gmTable(c, g, title, mark) { var d = h('div'); var hd = h('div', 'gm-h'); hd.appendChild(h('b', null, title)); d.appendChild(hd); var tb = h('div', 'gm-tb'), r0 = h('div', 'gm-tr hd'); ['#', '', 'Equipo', 'PJ', 'G', 'P', 'DG', 'Pts'].forEach(function (x) { r0.appendChild(h('span', null, x)); }); tb.appendChild(r0);
    MAGNA.groupTable(c, g).forEach(function (r) { var k = mark ? mark(r) : ''; var x = h('div', 'gm-tr ' + k); x.appendChild(h('span', 'n', String(r.pos))); x.appendChild(M.crest(r.team_id, r.team, 22)); x.appendChild(h('b', null, r.team)); [r.pj, r.g, r.p, (r.dg > 0 ? '+' : '') + r.dg].forEach(function (v) { x.appendChild(h('span', null, String(v))); }); x.appendChild(h('span', 'p', String(r.pts))); tb.appendChild(x); });
    d.appendChild(tb); return d; }
  function gmBoard(c, ms, title, key, canDel, done) { if (!ms.length) return null; var d = h('div'), hd = h('div', 'gm-h'); hd.appendChild(h('b', null, title)); var fin = ms.filter(function (m) { return m.status === 'finished'; }).length; hd.appendChild(h('small', null, fin + ' de ' + ms.length + ' con resultado')); d.appendChild(hd);
    var G = {}, O = []; ms.slice().sort(function (a, b) { return (key ? key(a) - key(b) : 0) || String(a.at || '9').localeCompare(String(b.at || '9')) || a.id - b.id; }).forEach(function (m) { var k = String(m.round || '—').replace(/^Liga · /, ''); if (!G[k]) { G[k] = []; O.push(k); } G[k].push(m); });
    O.forEach(function (k) { d.appendChild(h('div', 'gm-rd', k)); var L = h('div', 'gm-ms');
      G[k].forEach(function (m) { var f = m.status === 'finished', lv = m.status === 'live', r = h('div', 'gm-m' + (f ? ' fin' : lv ? ' lv' : ''));
        [['h', m.home], null, ['a', m.away]].forEach(function (x) { if (!x) { var sc = h('div', 'gm-sc'); sc.appendChild(h('strong', null, f || lv ? (m.hs || 0) + ' - ' + (m.as || 0) : 'vs')); sc.appendChild(h('small', null, lv ? '● En vivo' : f ? 'Final' : m.at ? A.fdate(m.at) : 'Sin fecha')); r.appendChild(sc); return; }
          var w = f && ((x[0] === 'h' && m.hs > m.as) || (x[0] === 'a' && m.as > m.hs)), t = h('div', 't ' + x[0] + (w ? ' w' : '')); t.appendChild(M.crest(x[1], MAGNA.teamName(x[1]), 26)); t.appendChild(h('b', null, MAGNA.teamName(x[1]))); r.appendChild(t); });
        var ac = h('div', 'gm-ac'); if (!lv && resultDlg) { var rb = btn(f ? '✎' : 'Resultado', function () { resultDlg(m); }, f ? '' : 'o'); rb.title = f ? 'Corregir resultado' : 'Cargar resultado'; ac.appendChild(rb); }
        if (streamDlg) { var sb2 = btn(m.stream ? '📺✓' : '📺', function () { streamDlg(m); }, m.stream ? 'o' : ''); sb2.title = m.stream ? 'Cambiar transmisión' : 'Poner enlace de transmisión'; ac.appendChild(sb2); }
        if (!f && matchDlg) { var fb = btn('📅', function () { matchDlg(m); }); fb.title = m.at ? 'Cambiar fecha' : 'Poner fecha'; ac.appendChild(fb); }
        if (canDel && m.status === 'scheduled') { var xb = btn('✕', function () { confirmBox('¿Borrar este partido?', MAGNA.teamName(m.home) + ' vs ' + MAGNA.teamName(m.away) + ' (' + k + '). Aún no se ha jugado.', 'Borrar', function () { S().matches = S().matches.filter(function (z) { return z.id !== m.id; }); done(null, 'Partido borrado'); }); }, 'd'); xb.title = 'Borrar partido'; ac.appendChild(xb); }
        r.appendChild(ac); L.appendChild(r); });
      d.appendChild(L); }); return d; }
  function tourDlg(cid) {
    var c = by(S().tournaments, cid);
    dialog(c.name, function (b, close) {
      var box = h('div'); b.appendChild(box);
      function done(e, msg) { if (e) return toast(e, true); MAGNA.save(); if (msg) toast(msg); draw(); render(); }
      function regen() { c.status = 'active'; var e = generate(c); if (!e) MAGNA.addNews('tournament_bracket', 'Arranca ' + c.name + ': ya está el calendario.'); done(e, 'Calendario generado'); }
      function draw() {
        box.innerHTML = ''; var st = c.state, F = $.TF[c.format] || $.TF.knockout, sx = stepIx(c);
        gmHero(c, box);
        var sw = h('div', 'tf-steps'); sw.style.setProperty('--n', steps(c).length); steps(c).forEach(function (s, i) { sw.appendChild(h('span', i < sx ? 'ok' : i === sx ? 'on' : '', (i < sx ? '✓ ' : (i + 1) + '. ') + s)); }); box.appendChild(sw);
        var nx = h('div', 'tf-next'), act = h('div', 'bar2'); box.appendChild(nx);
        function card(t, p, pg) { nx.appendChild(h('h4', null, t)); if (p) nx.appendChild(h('p', null, p)); if (pg != null) { var g = h('div', 'tf-pg'), i = h('i'); i.style.width = Math.round(pg * 100) + '%'; g.appendChild(i); nx.appendChild(g); } nx.appendChild(act); }
        if (manual(c) && c.status !== 'paused') { manualUI(c, box, nx, act, card, draw, done, close); var lp0 = legsPanel(c); if (lp0) box.appendChild(lp0); return; }
        if (c.status === 'paused') { card('Torneo en pausa', 'Reanúdalo para seguir cargando resultados.'); act.appendChild(btn('Reanudar', function () { c.status = 'active'; done(null, 'Reanudado'); }, 'o')); }
        else if (!st) {
          var p = plan(c.format, c.teamIds.length, c.gcfg ? c.gcfg.n : 1, c.gcfg ? c.gcfg.q : 1, c.legs);
          if (sx === 0) { card('Paso 1: elige los equipos', 'Inscribe al menos ' + F.min + ' equipos para poder generar el calendario.'); act.appendChild(btn('Elegir equipos', function () { pickTeams(c, 'tournament', draw); }, 'o')); }
          else { card(c.status === 'finished' ? 'Este torneo se cerró sin calendario' : 'Paso 2: genera el calendario', (c.status === 'finished' ? 'Se marcó como finalizado antes de crear los partidos, por eso no aparece en la web. ' : '') + p.t.replace(/<[^>]+>/g, ''));
            if (c.format === 'champions') { var lsel = h('select', 'in'); lsel.style.cssText = 'margin:0;max-width:340px'; [[2, 'Fase de liga: ida y vuelta'], [1, 'Fase de liga: solo ida']].forEach(function (x) { var o = h('option', null, x[1]); o.value = x[0]; if ((c.legs || 2) === x[0]) o.selected = true; lsel.appendChild(o); }); lsel.onchange = function () { c.legs = Number(lsel.value); MAGNA.save(); draw(); }; act.appendChild(lsel); }
            if (c.format === 'groups_knockout') { if (c.groups && c.groups.length) { syncGroups(c); nx.insertBefore(h('p', 'sub', '👥 Grupos armados por ti: ' + c.groups.map(function (g) { return g.name + ' (' + g.teamIds.map(MAGNA.teamName).join(', ') + ')'; }).join(' · ')), act); }
              act.appendChild(btn(c.groups && c.groups.length ? '👥 Editar grupos' : '👥 Armar grupos', function () { if (!c.groups || !c.groups.length) { var n0 = c.gcfg ? c.gcfg.n : 2; c.groups = []; for (var g = 0; g < n0; g++) c.groups.push({ name: GN[g], teamIds: [] }); c.teamIds.forEach(function (t, i) { c.groups[i % n0].teamIds.push(t); }); } groupsDlg(c, function () { MAGNA.save(); draw(); }); })); }
            var gb = btn(c.status === 'finished' ? 'Reabrir y generar calendario' : 'Generar calendario', regen, 'o'); gb.disabled = !p.ok; act.appendChild(gb); act.appendChild(btn('Cambiar equipos', function () { pickTeams(c, 'tournament', draw); })); }
        } else if (st.phase === 'knockout' && c.legs === 2 && !st.ties) { pickTies(c, nx, act, card, done);
        } else if (st.phase === 'done') {
          card('🏆 Campeón: ' + MAGNA.teamName(st.champion), c.status === 'finished' ? 'Torneo cerrado. El título ya cuenta en la vitrina del equipo.' : 'El título ya cuenta en la vitrina del equipo. Cierra el torneo cuando quieras archivarlo.');
          if (c.status !== 'finished') act.appendChild(btn('Cerrar torneo', function () { c.status = 'finished'; MAGNA.addNews('tournament_finished', 'Finaliza ' + c.name + '.'); done(null, 'Torneo cerrado'); }, 'o'));
        } else {
          var pm = phaseMatches(c), fin = pm.filter(function (m) { return m.status === 'finished'; }).length, left = pm.length - fin, ph = st.phase === 'groups' ? (c.format === 'champions' ? 'la fase de liga' : 'la fase de grupos') : st.phase === 'league' ? 'la liga' : st.round;
          if (left) { card('Juega ' + ph, 'Van ' + fin + ' de ' + pm.length + ' partidos con resultado. Cárgalos en Partidos (o desde la consola en vivo); cuando estén todos, aquí aparece el siguiente paso.', fin / (pm.length || 1));
            act.appendChild(btn('Cargar resultados', function () { $.MF = 'tournament:' + c.id; close(); go('partidos'); }, 'o')); }
          else {
            var nl = st.phase === 'groups' ? (c.format === 'champions' ? 'Pasar al play-off' : 'Pasar a la eliminatoria') : st.phase === 'league' ? 'Proclamar campeón' : st.phase === 'playoff' ? 'Pasar a ' + MAGNA.koName(st.direct.length * 2).toLowerCase() : (st.round === 'Final' ? 'Proclamar campeón' : 'Pasar a la siguiente ronda');
            card('✓ Resultados completos: ' + ph.replace(/^la /, ''), st.phase === 'groups' && c.format === 'champions' ? chTxt(c) + '.' : (c.legs === 2 && c.format === 'knockout' ? 'Ida y vuelta completas. Pasa quien tenga más goles en el global; si alguna llave queda igual, se crea su partido de desempate.' : 'Todos los partidos tienen resultado. Los cruces siguientes se arman solos.'), 1);
            act.appendChild(btn(nl, function () { var r = st.phase === 'groups' ? toKnockout(c) : st.phase === 'league' ? proclaim(c) : advance(c); if (r && r.info) done(null, r.info); else done(r); }, 'o'));
          }
        }
        if (st && st.phase === 'groups' && c.format === 'groups_knockout' && !mms(c).some(function (m) { return m.group && (m.status !== 'scheduled' || m.hs != null); })) act.appendChild(btn('👥 Editar grupos', function () { groupsDlg(c, function () { S().matches = S().matches.filter(function (m) { return !(m.type === 'tournament' && m.cid === c.id && m.group); }); groupMatches(c); MAGNA.addNews('tournament_bracket', c.name + ': así quedan los grupos · ' + c.groups.map(function (g) { return 'Grupo ' + g.name + ': ' + g.teamIds.map(MAGNA.teamName).join(', '); }).join(' · ') + '.'); done(null, 'Grupos guardados y partidos de grupo rehechos'); }); }));
        if (st && tiesEditable(c)) act.appendChild(btn('✏️ Elegir cruces', function () { tiesDlg(c, function () { done(null, 'Cruces guardados'); }); }));
        if (st && c.format === 'champions' && c.groups) { var sp = MAGNA.champSplit(c.groups[0].teamIds.length); var tt = gmTable(c, c.groups[0], 'Fase de liga', function (r) { return r.pos <= sp.direct ? 'q' : r.pos <= sp.direct + sp.playoff ? 'po' : 'out'; }); tt.appendChild(h('p', 'sub', '🟩 directo a ' + (sp.direct === 1 ? 'la final' : MAGNA.koName(sp.direct * 2).toLowerCase()) + ' · 🟨 play-off' + (sp.out ? ' · sin color: eliminado' : ''))); box.appendChild(tt); }
        else if (st && c.groups) c.groups.forEach(function (g) { var q = c.gcfg.q; box.appendChild(gmTable(c, g, 'Grupo ' + g.name, function (r) { return r.pos <= q ? 'q' : ''; })); });
        else if (st && c.format === 'round_robin') box.appendChild(gmTable(c, { teamIds: c.teamIds }, 'Tabla'));
        var ms = compMatches('tournaments', c).filter(function (m) { return !m.group || !st || st.phase === 'groups'; });
        var bd = gmBoard(c, ms, st && st.phase !== 'groups' && st.phase !== 'league' && c.groups ? 'Eliminatoria' : 'Partidos', null, false, done); if (bd) box.appendChild(bd);
        var lp = legsPanel(c); if (lp) box.appendChild(lp);
        var mo = h('details', 'tf-more'); mo.appendChild(h('summary', null, 'Más opciones')); var ma = h('div', 'bar2'); mo.appendChild(ma); box.appendChild(mo);
        if (c.status !== 'finished') ma.appendChild(btn('Elegir equipos', function () { pickTeams(c, 'tournament', draw); }));
        if (c.status === 'active') ma.appendChild(btn('Pausar', function () { c.status = 'paused'; done(null, 'En pausa'); }));
        if (c.status === 'finished') ma.appendChild(btn('Reabrir', function () { c.status = 'active'; done(null, 'Reabierto'); }));
        ma.appendChild(btn('Editar nombre y reglas', function () { ask('Editar ' + c.name, [{ k: 'n', label: 'Nombre', value: c.name, maxlength: 60 }, { k: 'd', label: 'Descripción', type: 'textarea', value: c.description || '' }, { k: 'r', label: 'Reglas', type: 'textarea', value: c.rules || '' }], function (v) { var n = okName(v.n, 2, 60); if (!n) return 'Nombre no válido.'; if (S().tournaments.some(function (x) { return x !== c && nk(x.name) === nk(n); })) return 'Ya existe uno con ese nombre (si es otra edición, añade "· 2.ª edición").'; c.name = n; c.description = (v.d || '').slice(0, 500); c.rules = (v.r || '').slice(0, 2000); MAGNA.save(); draw(); render(); }); }));
        if (st) ma.appendChild(btn('Reiniciar calendario', function () { var pl = compMatches('tournaments', c).filter(function (m) { return m.status === 'finished'; }).length; confirmBox('¿Reiniciar el calendario de ' + c.name + '?', 'Se borran todos sus partidos' + (pl ? ' (incluidos ' + pl + ' con resultado)' : '') + ' y vuelve al paso "Generar calendario".', 'Reiniciar', function () { S().matches = S().matches.filter(function (m) { return !(m.type === 'tournament' && m.cid === c.id); }); c.state = null; c.groups = null; done(null, 'Calendario borrado'); }); }, 'd'));
        ma.appendChild(btn('Eliminar torneo', function () { confirmBox('¿Eliminar ' + c.name + '?', 'Se borra con todos sus partidos. No se puede deshacer.', 'Eliminar', function () { S().matches = S().matches.filter(function (m) { return !(m.type === 'tournament' && m.cid === c.id); }); S().tournaments = S().tournaments.filter(function (x) { return x.id !== c.id; }); close(); commit('Torneo eliminado'); }); }, 'd'));
      }
      draw(); var r = h('div', 'row'); r.appendChild(btn('Cerrar', function () { close(); render(); banner(); })); b.appendChild(r);
    });
  }
  // ---------- Champions a mano: jornadas y cruces creados por la administración ----------
  var KO_ROUNDS = ['Play-off', 'Dieciseisavos de final', 'Octavos de final', 'Cuartos de final', 'Semifinales', 'Tercer puesto', 'Final'];
  function mms(c) { return S().matches.filter(function (m) { return m.type === 'tournament' && m.cid === c.id && m.status !== 'cancelled'; }); }
  function jNo(m) { var x = /Jornada (\d+)/.exec(m.round || ''); return x ? Number(x[1]) : 0; }
  function manualUI(c, box, nx, act, card, draw, done, close) {
    var st = c.state, all = mms(c), lg = all.filter(function (m) { return m.group; }), ko = all.filter(function (m) { return !m.group; });
    function prog(l) { var f = l.filter(function (m) { return m.status === 'finished'; }).length; return [f, l.length]; }
    if (!st) {
      if (c.teamIds.length < 3) { card('Paso 1: elige los equipos', 'Inscribe al menos 3 equipos para empezar la fase de liga.'); act.appendChild(btn('Elegir equipos', function () { pickTeams(c, 'tournament', draw); }, 'o')); }
      else { card('Paso 2: arma los grupos', c.teamIds.length + ' equipos. Elige cuántos grupos quieres (o una sola tabla) y en qué grupo va cada equipo. No se genera ningún partido: después creas tú cada jornada.');
        act.appendChild(btn('Armar grupos y empezar', function () { groupsDlg(c, function () { c.status = 'active'; var e = generate(c); if (!e) MAGNA.addNews('tournament_bracket', 'Arranca la fase de grupos de ' + c.name + '.'); done(e, 'Fase de grupos abierta'); }); }, 'o'));
        act.appendChild(btn('Cambiar equipos', function () { pickTeams(c, 'tournament', draw); })); }
    } else if (st.phase === 'groups') {
      var pg = prog(lg), nj = lg.reduce(function (a, m) { return Math.max(a, jNo(m)); }, 0);
      card((c.groups && c.groups.length > 1 ? 'Fase de grupos' : 'Fase de liga') + (c.gcfg && c.gcfg.auto ? ' · jornadas creadas' : ' · tú armas las jornadas'), lg.length ? 'Hay ' + nj + (nj === 1 ? ' jornada' : ' jornadas') + ' con ' + lg.length + ' partidos (' + pg[0] + ' con resultado). Añade más partidos o, cuando quieras, termina la fase de ' + (c.groups && c.groups.length > 1 ? 'grupos' : 'liga') + '.' : 'Todavía no hay partidos. Crea la jornada 1 con el botón «＋ Añadir partido».', lg.length ? pg[0] / pg[1] : 0);
      act.appendChild(btn('＋ Añadir partido', function () { addDlg(c, false, draw); }, 'o')); act.appendChild(btn('👥 Editar grupos', function () { groupsDlg(c, function () { MAGNA.save(); draw(); render(); }); }));
      if (pg[0] < pg[1]) act.appendChild(btn('Cargar resultados', function () { $.MF = 'tournament:' + c.id; close(); go('partidos'); }));
      var tb = btn(c.groups && c.groups.length > 1 ? 'Terminar fase de grupos →' : 'Terminar fase de liga →', function () {
        if (!lg.length) return toast('Primero crea y juega al menos un partido.', true);
        if (pg[0] < pg[1]) return toast('Aún hay partidos de la fase de liga sin resultado. Cárgalos o bórralos.', true);
        confirmBox('¿Terminar la fase de ' + (c.groups && c.groups.length > 1 ? 'grupos' : 'liga') + '?', 'Las tablas quedan cerradas y pasas a la eliminatoria, donde tú eliges cada cruce.', 'Terminar', function () { c.state = { phase: 'ko' }; MAGNA.addNews('tournament_bracket', c.name + ': termina la fase de liga y comienza la eliminatoria.'); done(null, 'Fase de liga terminada'); }); });
      act.appendChild(tb);
    } else if (st.phase === 'ko') {
      var pk = prog(ko), last = ko.filter(function (m) { return m.round === 'Final' && m.status === 'finished'; }).pop();
      card('Eliminatoria · tú eliges los cruces', ko.length ? ko.length + ' cruces creados (' + pk[0] + ' con resultado). Añade la siguiente ronda cuando quieras y, al final, proclama al campeón.' : 'Crea los cruces de la primera ronda (por ejemplo, el play-off o los cuartos) con «＋ Añadir cruce».', ko.length ? pk[0] / pk[1] : 0);
      act.appendChild(btn('＋ Añadir cruce', function () { addDlg(c, true, draw); }, 'o'));
      if (pk[0] < pk[1]) act.appendChild(btn('Cargar resultados', function () { $.MF = 'tournament:' + c.id; close(); go('partidos'); }));
      act.appendChild(btn('🏆 Proclamar campeón', function () {
        var def = last ? (last.hs > last.as ? last.home : last.away) : c.teamIds[0];
        ask('Proclamar campeón de ' + c.name, [{ k: 't', label: 'Campeón', type: 'select', value: def, options: c.teamIds.map(function (id) { return [id, MAGNA.teamName(id)]; }) }], function (v) {
          var t = Number(v.t); c.state = { phase: 'done', champion: t }; MAGNA.addNews('tournament_bracket', MAGNA.teamName(t) + ' es campeón de ' + c.name + '.'); MAGNA.save(); draw(); render(); }, 'Proclamar', last ? 'Por defecto, el ganador de la final.' : 'Elige el equipo campeón.'); }));
      act.appendChild(btn(c.groups && c.groups.length > 1 ? '← Volver a la fase de grupos' : '← Volver a la fase de liga', function () { confirmBox('¿Volver a la fase de liga?', 'Los cruces creados se mantienen; solo reabres la fase de liga para añadir o corregir jornadas.', 'Volver', function () { c.state = { phase: 'groups' }; done(null, 'Fase de liga reabierta'); }); }));
    } else if (st.phase === 'done') {
      card('🏆 Campeón: ' + MAGNA.teamName(st.champion), c.status === 'finished' ? 'Torneo cerrado. El título ya cuenta en la vitrina del equipo.' : 'El título ya cuenta en la vitrina del equipo. Cierra el torneo cuando quieras archivarlo.');
      if (c.status !== 'finished') act.appendChild(btn('Cerrar torneo', function () { c.status = 'finished'; MAGNA.addNews('tournament_finished', 'Finaliza ' + c.name + '.'); done(null, 'Torneo cerrado'); }, 'o'));
      act.appendChild(btn('Cambiar campeón', function () { c.state = { phase: 'ko' }; done(null, 'Vuelve a la eliminatoria'); }));
    }
    if (st && c.groups) c.groups.forEach(function (g) { box.appendChild(gmTable(c, g, c.groups.length > 1 ? 'Grupo ' + g.name : 'Tabla de la fase de liga')); });
    // lista de partidos por jornada / ronda, con borrar los que aún no se jugaron
    function list(title, ms, key) { var bd = gmBoard(c, ms, title, key, true, done); if (bd) box.appendChild(bd); }
    if (st && window.PRED) { var pdb = h('div', 'bar2'); pdb.appendChild(btn('🔮 Predicciones · premios', function () { predDlg(c); })); if (PRED.hasLeague(c) && (!c.state || !c.state.phase || c.state.phase === 'groups' || c.state.phase === 'league')) pdb.appendChild(btn(c.zpClosed ? '🔓 Reabrir predicción de clasificados' : '🔒 Cerrar predicción de clasificados', function () { c.zpClosed = !c.zpClosed; commit(c.zpClosed ? 'Predicción de clasificados cerrada: ya nadie puede cambiarla' : 'Predicción de clasificados abierta otra vez'); }, c.zpClosed ? 'o' : '')); var pl2 = h('a', 'lk', 'Ver página de predicciones ↗'); pl2.href = 'prediccion.html?t=' + c.id; pl2.target = '_blank'; pl2.rel = 'noopener'; pdb.appendChild(pl2); box.appendChild(pdb); }
    list('Jornadas de la fase de grupos', lg, function (m) { return jNo(m) * 100 + String(m.group || '').charCodeAt(0); }); list('Eliminatoria', ko, function (m) { var i = KO_ROUNDS.indexOf(m.round); return i < 0 ? 99 : i; });
    var mo = h('details', 'tf-more'); mo.appendChild(h('summary', null, 'Más opciones')); var ma = h('div', 'bar2'); mo.appendChild(ma); box.appendChild(mo);
    if (c.status !== 'finished') ma.appendChild(btn('Elegir equipos', function () { pickTeams(c, 'tournament', function () { syncGroups(c); MAGNA.save(); draw(); }); }));
    if (c.status === 'active') ma.appendChild(btn('Pausar', function () { c.status = 'paused'; done(null, 'En pausa'); }));
    if (c.status === 'finished') ma.appendChild(btn('Reabrir', function () { c.status = 'active'; done(null, 'Reabierto'); }));
    if (st) ma.appendChild(btn('Borrar todos los partidos', function () { var pl = all.filter(function (m) { return m.status === 'finished'; }).length; confirmBox('¿Empezar de cero ' + c.name + '?', 'Se borran todos sus partidos' + (pl ? ' (incluidos ' + pl + ' con resultado)' : '') + ' y vuelve al paso «Empezar fase de liga».', 'Borrar todo', function () { S().matches = S().matches.filter(function (m) { return !(m.type === 'tournament' && m.cid === c.id); }); c.state = null; c.groups = null; done(null, 'Partidos borrados'); }); }, 'd'));
    ma.appendChild(btn('Eliminar torneo', function () { confirmBox('¿Eliminar ' + c.name + '?', 'Se borra con todos sus partidos. No se puede deshacer.', 'Eliminar', function () { S().matches = S().matches.filter(function (m) { return !(m.type === 'tournament' && m.cid === c.id); }); S().tournaments = S().tournaments.filter(function (x) { return x.id !== c.id; }); close(); commit('Torneo eliminado'); }); }, 'd'));
  }
  var GN = 'ABCDEFGH';
  function syncGroups(c) { if (!c.groups) return; c.groups.forEach(function (g) { g.teamIds = g.teamIds.filter(function (id) { return c.teamIds.indexOf(id) >= 0; }); });
    c.teamIds.forEach(function (id) { if (c.groups.some(function (g) { return g.teamIds.indexOf(id) >= 0; })) return; c.groups.slice().sort(function (a, b) { return a.teamIds.length - b.teamIds.length; })[0].teamIds.push(id); }); }
  // ---------- EL SORTEO EN VIVO: tablero para armar grupos o cruces ----------
  // Bombo con los escudos a la izquierda y grupos (o llaves) a la derecha. Se arrastran los escudos, o se toca uno y luego su destino.
  // «🎲 Sorteo en vivo» los saca del bombo uno por uno, como en la ceremonia de un Mundial.
  function dbCss() { if (document.getElementById('db-css')) return; var st = document.createElement('style'); st.id = 'db-css'; st.textContent =
    '.md:has(.db){width:min(1040px,96vw)!important;max-width:none!important;max-height:calc(100vh - 32px)!important;max-height:calc(100dvh - 32px)!important;overflow-y:auto!important}' +
    '.db{--dc:#7c4dff;display:grid;grid-template-columns:minmax(0,250px) minmax(0,1fr);gap:16px;margin:10px 0;color:#f1eef7}' +
    '.db-pot{position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px 12px;background:radial-gradient(circle at 50% 30%,rgba(124,77,255,.28),transparent 65%),#121019;border:1px solid rgba(241,238,247,.12);min-height:220px}' +
    '.db-pot h5,.db-g h5{margin:0;font:400 22px/1 Anton,"Archivo Black",Impact,sans-serif;letter-spacing:.04em;text-transform:uppercase}' +
    '.db-pot small,.db-g small{font:700 10px "JetBrains Mono","Space Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#9a93b0}' +
    '.db-bowl{position:relative;width:180px;height:180px;border-radius:50%;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:4px;padding:22px;background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.18),transparent 24%),radial-gradient(circle,rgba(124,77,255,.18),rgba(10,9,13,.85) 70%);box-shadow:inset 0 0 0 2px rgba(241,238,247,.18),0 20px 40px -20px rgba(124,77,255,.8)}' +
    '.db-bowl.spin{animation:dbSpin .5s ease-in-out}@keyframes dbSpin{25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}' +
    '.db-t{position:relative;display:inline-flex;align-items:center;gap:6px;padding:4px 8px 4px 4px;border:1px solid rgba(241,238,247,.14);background:#1b1726;color:#f1eef7;font:600 12px Archivo,sans-serif;cursor:grab;user-select:none;touch-action:manipulation;transition:transform .15s,border-color .15s,background .15s}' +
    '.db-t:hover{border-color:var(--dc)}.db-t.sel{border-color:#ffd27a;background:#2a2140;box-shadow:0 0 0 2px #ffd27a}.db-t.lk{opacity:.55;cursor:not-allowed}.db-t.drag{opacity:.35}' +
    '.db-bowl .db-t{padding:2px;border-radius:50%;background:#0d0b13}.db-bowl .db-t span{display:none}' +
    '.db-t.in{animation:dbIn .45s cubic-bezier(.2,1.5,.4,1)}@keyframes dbIn{from{transform:scale(.2) translateY(-30px);opacity:0}}' +
    '.db-gs{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;align-content:start}' +
    '.db-g{display:flex;flex-direction:column;gap:6px;padding:12px;background:#121019;border:1px solid rgba(241,238,247,.12);border-top:3px solid var(--gc,#7c4dff);min-height:120px;transition:border-color .15s,background .15s}' +
    '.db-g.ov,.db-g.tg{background:color-mix(in srgb,var(--gc,#7c4dff) 14%,#121019);border-color:var(--gc,#7c4dff)}' +
    '.db-g{text-align:left;align-items:stretch!important}.db-g.pr{min-height:0!important;height:auto!important;align-self:start}.db-gs{align-items:start}.db-g .hd>*{text-align:left}.db-g h5{white-space:nowrap}.db-g .hd{display:flex;align-items:baseline;justify-content:space-between;gap:6px}.db-g .ls{display:flex;flex-direction:column;align-items:stretch;gap:5px}.db-g .ls .db-t{justify-content:flex-start}' +
    '.db-g.pr .ls{flex-direction:row;align-items:center;flex-wrap:wrap}.db-g.pr .vs{font:700 10px "JetBrains Mono",monospace;color:#9a93b0}' +
    '.db-slot{flex:1;min-width:90px;min-height:34px;border:1px dashed rgba(241,238,247,.2);display:grid;place-items:center;font:700 10px "JetBrains Mono",monospace;color:#6f6884}' +
    '.db-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}.db-bar .sp{flex:1}.db-ann{min-height:22px;font:400 18px Anton,Impact,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#ffd27a;text-align:center}' +
    '.db-hint{margin:4px 0 0;font-size:12px;color:#9a93b0}' +
    '.wz-dr{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px;margin:10px 0}.wz-dr>div{padding:8px 10px;background:rgba(255,255,255,.05);border-left:3px solid #7c4dff}.wz-dr b{display:block;font:400 16px Anton,Impact,sans-serif;letter-spacing:.04em;text-transform:uppercase}.wz-dr small{color:#c9c3d9;font-size:12px}' +
    '@media(max-width:720px){.db{grid-template-columns:1fr}.db-bowl{width:150px;height:150px}.db-gs{grid-template-columns:repeat(2,minmax(0,1fr))}}';
    document.head.appendChild(st); }
  var DBC = ['#7c4dff', '#ff5a6a', '#2ee59d', '#ffd27a', '#5ad1ff', '#ff8a3d', '#ff7ac8', '#a98bff'];
  // o: { teams:[ids], mode:'groups'|'pairs', n: grupos o llaves, init:[[ids]...], lock:{id:1}, names:[...], bye: cuántos pasan directo }
  function drawBoard(box, o) {
    dbCss(); var slots = [], pot = [], sel = null, busy = false, lock = o.lock || {}, pairs = o.mode === 'pairs', nBye = o.bye || 0;
    function reset(init) { slots = []; for (var k = 0; k < o.n; k++) slots.push([]); var used = {}; (init || []).forEach(function (L, k) { if (k < o.n) (L || []).forEach(function (t) { if (t != null && o.teams.indexOf(t) >= 0 && !used[t] && (!pairs || slots[k].length < 2)) { slots[k].push(t); used[t] = 1; } }); });
      pot = o.teams.filter(function (t) { return !used[t]; }); }
    reset(o.init);
    var bar = h('div', 'db-bar'), ann = h('div', 'db-ann'), W = h('div', 'db'), potW = h('div', 'db-pot'), bowl = h('div', 'db-bowl'), gs = h('div', 'db-gs');
    potW.appendChild(h('h5', null, 'El bombo')); var pc = h('small'); potW.appendChild(pc); potW.appendChild(bowl); W.appendChild(potW); W.appendChild(gs);
    box.appendChild(bar); box.appendChild(ann); box.appendChild(W); var hint = h('p', 'db-hint', 'Arrastra cada escudo a su ' + (pairs ? 'llave' : 'grupo') + ', o tócalo y después toca el destino. Toca uno ya colocado para devolverlo al bombo.' + (nBye ? ' Los que queden en el bombo pasan directo a la siguiente ronda.' : '')); box.appendChild(hint);
    function where(t) { for (var k = 0; k < slots.length; k++) if (slots[k].indexOf(t) >= 0) return k; return -1; }
    function take(t) { var k = where(t); if (k >= 0) slots[k].splice(slots[k].indexOf(t), 1); var i = pot.indexOf(t); if (i >= 0) pot.splice(i, 1); }
    function put(t, k) { if (lock[t] || busy) return; if (k < 0) { take(t); pot.push(t); sel = null; paint(t); fire(); return; }
      if (pairs && slots[k].length >= 2 && slots[k].indexOf(t) < 0) { var out = slots[k][1]; take(t); slots[k].splice(1, 1, t); pot.push(out); } else { take(t); slots[k].push(t); }
      sel = null; paint(t); fire(); }
    function fire() { if (o.onChange) o.onChange(get()); }
    function chip(t, fresh) { var c = h('div', 'db-t' + (sel === t ? ' sel' : '') + (lock[t] ? ' lk' : '') + (fresh ? ' in' : '')); c.appendChild(M.crest(t, MAGNA.teamName(t), 24)); c.appendChild(h('span', null, MAGNA.teamName(t))); c.title = MAGNA.teamName(t) + (lock[t] ? ' · ya jugó: no se puede mover' : '');
      c.draggable = !lock[t]; c.ondragstart = function (e) { try { e.dataTransfer.setData('text/plain', String(t)); e.dataTransfer.effectAllowed = 'move'; } catch (x) {} c.classList.add('drag'); }; c.ondragend = function () { c.classList.remove('drag'); };
      c.onclick = function (e) { e.stopPropagation(); if (lock[t] || busy) return; if (sel === t) { sel = null; paint(); return; } if (where(t) >= 0 && sel == null) { put(t, -1); return; } sel = t; paint(); }; return c; }
    function drop(el, k) { el.ondragover = function (e) { e.preventDefault(); el.classList.add('ov'); }; el.ondragleave = function () { el.classList.remove('ov'); }; el.ondrop = function (e) { e.preventDefault(); el.classList.remove('ov'); var t = Number(e.dataTransfer.getData('text/plain')); if (t) put(t, k); };
      el.onclick = function () { if (sel != null) put(sel, k); }; }
    function paint(fresh) { bowl.innerHTML = ''; pot.forEach(function (t) { bowl.appendChild(chip(t, false)); }); pc.textContent = pot.length ? pot.length + (pot.length === 1 ? ' equipo' : ' equipos') + (nBye ? ' · pasan directo' : ' por sortear') : '¡Bombo vacío!'; drop(potW, -1);
      gs.innerHTML = ''; slots.forEach(function (L, k) { var g = h('div', 'db-g' + (pairs ? ' pr' : '') + (sel != null ? ' tg' : '')); g.style.setProperty('--gc', DBC[k % DBC.length]); var hd = h('div', 'hd'); hd.appendChild(h('h5', null, (o.names && o.names[k]) || (pairs ? 'Llave ' + (k + 1) : 'Grupo ' + GN[k]))); hd.appendChild(h('small', null, pairs ? (L.length === 2 ? 'Lista' : L.length + '/2') : L.length + (L.length === 1 ? ' equipo' : ' equipos'))); g.appendChild(hd);
        var ls = h('div', 'ls'); if (pairs) { [0, 1].forEach(function (j) { if (j) ls.appendChild(h('span', 'vs', 'VS')); ls.appendChild(L[j] != null ? chip(L[j], L[j] === fresh) : h('span', 'db-slot', j ? 'Visitante' : 'Local')); }); }
        else { L.forEach(function (t) { ls.appendChild(chip(t, t === fresh)); }); if (!L.length) ls.appendChild(h('span', 'db-slot', 'Suelta aquí')); }
        g.appendChild(ls); drop(g, k); gs.appendChild(g); }); }
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
    function target(k0) { // siguiente destino con sitio (los grupos se llenan parejos; las llaves hasta 2)
      var best = -1; for (var q = 0; q < slots.length; q++) { var k = (k0 + q) % slots.length; if (pairs) { if (slots[k].length < 2) return k; } else if (best < 0 || slots[k].length < slots[best].length) best = k; } return best; }
    function live() { if (busy) return; var free = pot.filter(function (t) { return !lock[t]; }); var keep = pairs ? Math.max(0, free.length - (slots.length * 2 - slots.reduce(function (a, L) { return a + L.length; }, 0))) : 0; if (pairs && nBye) keep = Math.max(keep, 0);
      var go = shuffle(free.slice()).slice(0, free.length - (pairs ? Math.max(0, free.length - (slots.length * 2 - slots.reduce(function (a, L) { return a + L.length; }, 0))) : 0)); if (!go.length) { ann.textContent = pot.length ? 'No hay sitio libre: vacía primero.' : 'El bombo está vacío'; return; }
      busy = true; sel = null; var k = 0, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      (function next() { if (!go.length) { busy = false; ann.textContent = '✓ ¡Sorteo terminado!'; fire(); return; } var t = go.shift(), d = target(k); if (d < 0) { busy = false; fire(); return; } k = d + 1;
        bowl.classList.remove('spin'); void bowl.offsetWidth; bowl.classList.add('spin'); ann.textContent = ((o.names && o.names[d]) || (pairs ? 'Llave ' + (d + 1) : 'Grupo ' + GN[d])) + ' · ' + MAGNA.teamName(t);
        take(t); slots[d].push(t); paint(t); setTimeout(next, reduce ? 60 : 520); })(); }
    bar.appendChild(btn('🎲 Sorteo en vivo', live, 'o'));
    bar.appendChild(btn('⚡ Al instante', function () { if (busy) return; var free = shuffle(o.teams.filter(function (t) { return !lock[t]; })); var keepL = o.teams.filter(function (t) { return lock[t]; }); var init = slots.map(function (L) { return L.filter(function (t) { return lock[t]; }); }); reset(init); free.forEach(function (t, i) { var d = target(i); if (d >= 0 && (!pairs || slots[d].length < 2)) { take(t); slots[d].push(t); } }); ann.textContent = '⚡ Repartidos'; paint(); fire(); }));
    bar.appendChild(btn('↺ Vaciar', function () { if (busy) return; reset(slots.map(function (L) { return L.filter(function (t) { return lock[t]; }); })); ann.textContent = ''; paint(); fire(); }));
    paint();
    function get() { return slots.map(function (L) { return L.slice(); }); }
    return { get: get, pot: function () { return pot.slice(); }, busy: function () { return busy; } };
  }
  function groupsDlg(c, onSave) {
    wzCss(); dialog('🎲 Sorteo de grupos · ' + c.name, function (b, close) {
      var MW = c.format === 'groups_knockout', n = c.groups && c.groups.length ? c.groups.length : (MW && c.gcfg ? c.gcfg.n : 1), cur = (c.groups || []).map(function (g) { return g.teamIds.slice(); });
      var played = {}; mms(c).forEach(function (m) { if (m.group && (c.format !== 'groups_knockout' || m.status !== 'scheduled' || m.hs != null)) { played[m.home] = 1; played[m.away] = 1; } });
      b.appendChild(h('p', 'sub', MW ? 'Arma los grupos de tu Mundial. Clasifican ' + (c.gcfg ? c.gcfg.q : 2) + ' por grupo. La gente verá los grupos en la página del torneo.' : 'Arma los grupos (o una sola tabla). La gente verá los grupos en la página de Champions.'));
      b.appendChild(h('span', 'wz-lb', 'Número de grupos')); var seg = h('div', 'wz-seg'); b.appendChild(seg);
      // zonas de la tabla (solo Champions: directo · play-off · eliminados)
      var z0 = c.zones || {}, zd = h('input', 'in'), zp = h('input', 'in'); [zd, zp].forEach(function (x) { x.type = 'number'; x.min = 0; x.max = 36; });
      var zw = h('div', 'tf-two'), l1 = h('label', 'f', 'Pasan directo (por grupo)'), l2 = h('label', 'f', 'Van al play-off (por grupo)'); l1.appendChild(zd); l2.appendChild(zp); zw.appendChild(l1); zw.appendChild(l2);
      function zdef() { var per = Math.max(2, Math.ceil(c.teamIds.length / n)); if (n === 1) { var sp = MAGNA.champSplit(c.teamIds.length) || { direct: 1, playoff: 0 }; return [sp.direct, sp.playoff]; } return [Math.min(2, per), 0]; }
      function zset(force) { var d = zdef(); zd.value = force || z0.d == null ? d[0] : z0.d; zp.value = force || z0.p == null ? d[1] : z0.p; }
      var bx = h('div'); b.appendChild(bx); var board = null;
      function build() { seg.innerHTML = ''; for (var k = 1; k <= 8; k++) (function (k) { var x = h('button', k === n ? 'on' : '', k === 1 ? (MW ? '1' : 'Una tabla') : String(k)); x.type = 'button'; x.onclick = function () { if (k === n) return; if (Object.keys(played).length && c.groups && k !== c.groups.length) { err.textContent = 'Ya hay partidos de grupo jugados: no puedes cambiar el número de grupos.'; return; } cur = board ? board.get() : cur; var all = []; cur.forEach(function (L) { all = all.concat(L); }); n = k; cur = []; for (var q = 0; q < n; q++) cur.push([]); all.forEach(function (t, i) { if (played[t]) cur[i % n].push(t); }); zset(true); build(); }; seg.appendChild(x); })(k);
        bx.innerHTML = ''; board = drawBoard(bx, { teams: c.teamIds.slice(), mode: 'groups', n: n, init: cur, lock: played, names: n === 1 && !MW ? ['Tabla única'] : null }); }
      var err = h('p', 'err');
      build(); if (!MW) { b.appendChild(zw); b.appendChild(h('p', 'hint', 'Solo colorea la tabla pública (azul = directo, celeste = play-off, blanco = eliminado). Los cruces los sigues armando tú.')); zset(false); }
      b.appendChild(err);
      var r = h('div', 'row'); r.appendChild(btn('Cancelar', close)); r.appendChild(btn('✓ Guardar grupos', function () {
        if (board.busy()) { err.textContent = 'Espera a que termine el sorteo.'; return; }
        if (board.pot().length) { err.textContent = 'Quedan ' + board.pot().length + ' equipos en el bombo: sortéalos o ponlos en un grupo.'; return; }
        var L = board.get(), gs = L.map(function (ids, k) { return { name: n === 1 && !MW ? 'Liga' : GN[k], teamIds: ids }; });
        if (gs.some(function (g) { return g.teamIds.length < 2; })) { err.textContent = 'Cada grupo necesita al menos 2 equipos.'; return; }
        if (MW) { var q0 = c.gcfg ? c.gcfg.q : 1, sm = gs.filter(function (g) { return g.teamIds.length < q0; })[0]; if (sm) { err.textContent = 'El grupo ' + sm.name + ' tiene menos de ' + q0 + ' equipos y clasifican ' + q0 + ' por grupo.'; return; } c.gcfg = Object.assign({}, c.gcfg || {}, { n: gs.length }); delete c.zones; }
        else c.zones = { d: Math.max(0, Math.round(Number(zd.value) || 0)), p: Math.max(0, Math.round(Number(zp.value) || 0)) };
        c.groups = gs; close(); onSave(); }, 'o')); b.appendChild(r);
    });
  }
  function addDlg(c, isKo, draw) {
    var G = c.groups || [{ name: 'Liga', teamIds: c.teamIds }], multi = !isKo && G.length > 1, gOf = function (id) { return (G.filter(function (g) { return g.teamIds.indexOf(id) >= 0; })[0] || {}).name; };
    var ids = isKo ? c.teamIds.slice() : G.reduce(function (a, g) { return a.concat(g.teamIds); }, []), opts = ids.map(function (id) { return [id, MAGNA.teamName(id) + (multi ? ' · Grupo ' + gOf(id) : '')]; });
    var lg = mms(c).filter(function (m) { return m.group; }), nj = lg.reduce(function (a, m) { return Math.max(a, jNo(m)); }, 0) || 1;
    var ko = mms(c).filter(function (m) { return !m.group; }), lastR = ko.length ? ko[ko.length - 1].round : 'Play-off';
    var tz = (window.MAGNA_TZ && MAGNA_TZ.label) || 'tu zona', f = [];
    if (isKo) f.push({ k: 'r', label: 'Ronda', type: 'select', value: KO_ROUNDS.indexOf(lastR) >= 0 ? lastR : 'Play-off', options: KO_ROUNDS.map(function (r) { return [r, r]; }) });
    else f.push({ k: 'j', label: 'Jornada', type: 'number', value: nj, min: 1, max: 99 });
    f.push({ k: 'h', label: 'Local', type: 'select', value: ids[0], options: opts }, { k: 'a', label: 'Visitante', type: 'select', value: ids[1], options: opts }, { k: 't', label: 'Fecha y hora (opcional, hora de ' + tz + ')', type: 'datetime-local', value: '' }, { k: 'more', label: 'Seguir añadiendo después de guardar', type: 'checkbox' });
    ask(isKo ? 'Nuevo cruce · ' + c.name : 'Nuevo partido · ' + c.name, f, function (v) {
      var hm = Number(v.h), aw = Number(v.a); if (hm === aw) return 'Elige dos equipos distintos.';
      var gn = isKo ? null : gOf(hm); if (!isKo && gn !== gOf(aw)) return 'Los dos equipos deben ser del mismo grupo.'; if (!isKo && !gn) return 'Ese equipo no está en ningún grupo. Revisa «Editar grupos».';
      var jn = Math.max(1, Math.min(99, Math.round(Number(v.j) || 1))), round = isKo ? v.r : (multi ? 'Grupo ' + gn + ' · Jornada ' + jn : 'Liga · Jornada ' + jn);
      if (mms(c).some(function (m) { return m.round === round && [m.home, m.away].some(function (x) { return x === hm || x === aw; }); })) return 'Uno de esos equipos ya juega en ' + round.replace(/^Liga · /, '') + '.';
      var at = A.toUtc ? A.toUtc(v.t) : null; if (at === undefined) return 'Fecha no válida.';
      var m = { id: MAGNA.id(), type: 'tournament', cid: c.id, round: round, home: hm, away: aw, at: at || null, status: 'scheduled', hs: null, as: null }; if (!isKo) m.group = gn;
      S().matches.push(m); MAGNA.save(); draw(); render(); toast((isKo ? 'Cruce' : 'Partido') + ' añadido: ' + MAGNA.teamName(hm) + ' vs ' + MAGNA.teamName(aw));
      if (v.more) setTimeout(function () { addDlg(c, isKo, draw); }, 50); }, 'Añadir', isKo ? 'Elige la ronda y los dos equipos del cruce.' : 'Elige la jornada y los dos equipos' + (multi ? ' (del mismo grupo)' : '') + '. Puedes poner la fecha ahora o después en Partidos.');
  }
  function rname(n) { return n === 2 ? 'Final' : n === 4 ? 'Semifinales' : n === 8 ? 'Cuartos de final' : n === 16 ? 'Octavos de final' : 'Ronda de ' + n; }
  function addM(c, round, a, b) { S().matches.push({ id: MAGNA.id(), type: 'tournament', cid: c.id, round: round, home: a, away: b, at: null, status: 'scheduled', hs: null, as: null }); }
  function koRound(c, alive) { var size = 1; while (size < alive.length) size *= 2; var byes = alive.slice(0, size - alive.length), rest = alive.slice(size - alive.length), round = rname(size);
    for (var i = 0; i < rest.length / 2; i++) addM(c, round, rest[i], rest[rest.length - 1 - i]); c.state = { phase: 'knockout', byes: byes, round: round }; }
  // partidos de la fase de grupos (Mundial): todos contra todos dentro de cada grupo
  function groupMatches(c) { c.groups.forEach(function (gr) { rr(gr.teamIds).forEach(function (ps, i) { ps.forEach(function (p) { addM(c, 'Grupo ' + gr.name + ' · Jornada ' + (i + 1), p[0], p[1]); S().matches[S().matches.length - 1].group = gr.name; }); }); }); }
  // ---------- elegir los cruces de la ronda actual (mientras no se haya jugado ningún partido de esa ronda) ----------
  function roundMs(c) { var st = c.state; if (!st || !st.round || (st.phase !== 'knockout' && st.phase !== 'playoff')) return [];
    return mms(c).filter(function (m) { return !m.group && (m.round === st.round || String(m.round || '').indexOf(st.round + ' · ') === 0); }); }
  function tiesEditable(c) { var st = c.state; if (!st || (st.phase !== 'knockout' && st.phase !== 'playoff')) return false; if (c.legs === 2 && st.phase === 'knockout' && !st.ties) return false;
    var ms = roundMs(c); return ms.length > 0 && ms.every(function (m) { return m.status === 'scheduled' && m.hs == null; }); }
  function tiesDlg(c, onSave) {
    var st = c.state, ms = roundMs(c), two = c.legs === 2 && st.phase === 'knockout' && st.ties, pairs;
    if (two) pairs = st.ties.map(function (t) { return [t[0], t[1]]; });
    else pairs = ms.map(function (m) { return [m.home, m.away]; });
    var pool = []; pairs.forEach(function (p) { pool.push(p[0], p[1]); }); var byes = (st.phase === 'playoff' ? [] : (st.byes || [])).slice(); pool = pool.concat(byes);
    wzCss(); dialog('🎲 Cruces · ' + st.round, function (b, close) {
      b.appendChild(h('p', 'sub', (two ? 'Arma las llaves: el de la izquierda es local en la ida y el de la derecha en la vuelta. ' : 'Arma los cruces: el de la izquierda es local. ') + 'El ganador de la llave 1 se mide con el de la 2, el de la 3 con el de la 4, y así. Solo se puede cambiar mientras no se haya jugado ningún partido de esta ronda.'));
      var bx = h('div'); b.appendChild(bx); var board = drawBoard(bx, { teams: pool.slice(), mode: 'pairs', n: pairs.length, init: pairs, bye: byes.length });
      var er = h('p', 'err'); b.appendChild(er);
      var r2 = h('div', 'row'); r2.appendChild(btn('Cancelar', close));
      r2.appendChild(btn('✓ Guardar cruces', function () { if (board.busy()) { er.textContent = 'Espera a que termine el sorteo.'; return; } var np = board.get();
        if (np.some(function (p) { return p.length < 2; })) { er.textContent = 'Completa todas las llaves (dos equipos en cada una).'; return; }
        if (!tiesEditable(c)) { er.textContent = 'Ya se empezó a jugar esta ronda: no se pueden cambiar los cruces.'; return; }
        var v = []; np.forEach(function (p) { v.push(p[0], p[1]); });
        if (two) { ms.forEach(function (m) { var p = np[m.tie]; if (!p) return; if (m.leg === 2) { m.home = p[1]; m.away = p[0]; } else { m.home = p[0]; m.away = p[1]; } }); st.ties = np; }
        else { ms.forEach(function (m, i) { m.home = np[i][0]; m.away = np[i][1]; }); if (st.phase === 'playoff') st.pairs = np; else st.byes = pool.filter(function (t) { return v.indexOf(t) < 0; }); }
        MAGNA.addNews('tournament_bracket', c.name + ': cruces de ' + st.round.toLowerCase() + ' · ' + np.map(function (p) { return MAGNA.teamName(p[0]) + ' vs ' + MAGNA.teamName(p[1]); }).join(' · ') + '.');
        close(); onSave(); }, 'o'));
      b.appendChild(r2);
    });
  }
  function generate(c) {
    if (c.status !== 'active') return 'Activa el torneo antes.'; if (c.teamIds.length < 2) return 'Inscribe al menos 2 equipos.'; if (c.state) return 'Ya tiene calendario.';
    if (c.format === 'round_robin') { rr(c.teamIds).forEach(function (ps, i) { ps.forEach(function (p) { addM(c, 'Jornada ' + (i + 1), p[0], p[1]); }); }); c.state = { phase: 'league' }; }
    else if (c.format === 'groups_knockout') {
      var n = c.gcfg.n, q = c.gcfg.q, ids = c.teamIds.slice();
      if (ids.length < n * 2) return 'Con ' + n + ' grupos necesitas al menos ' + n * 2 + ' equipos (2 por grupo).';
      if (Math.floor(ids.length / n) < q) return 'Cada grupo debe tener al menos ' + q + ' equipos para que clasifiquen ' + q + '. Inscribe más equipos o reduce los clasificados por grupo.';
      if (c.groups && c.groups.length === n) { syncGroups(c); var bad = c.groups.filter(function (gr) { return gr.teamIds.length < Math.max(2, q); })[0]; if (bad) return 'El grupo ' + bad.name + ' tiene ' + bad.teamIds.length + ' equipos: cada grupo necesita al menos ' + Math.max(2, q) + '. Revisa «Armar grupos».'; }
      else { for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp; }
        c.groups = []; for (var g = 0; g < n; g++) c.groups.push({ name: 'ABCDEFGH'[g], teamIds: [] });
        ids.forEach(function (t, i) { c.groups[i % n].teamIds.push(t); }); }
      groupMatches(c); c.state = { phase: 'groups' };
    }
    else if (c.format === 'champions') {
      // Champions a mano: no se crea ningún partido. La administración arma cada jornada y luego los cruces.
      if (c.teamIds.length < 3) return 'El formato Champions necesita al menos 3 equipos.';
      var cg = c.gcfg || {}, gn = Math.max(1, Math.min(8, cg.n || 1));
      if (!c.groups || !c.groups.length) { if (gn > 1) { if (c.teamIds.length < gn * 3) return 'Con ' + gn + ' grupos necesitas al menos ' + gn * 3 + ' equipos.'; var sh = c.teamIds.slice(); for (var k = sh.length - 1; k > 0; k--) { var r2 = Math.floor(Math.random() * (k + 1)), t2 = sh[k]; sh[k] = sh[r2]; sh[r2] = t2; } c.groups = []; for (var g2 = 0; g2 < gn; g2++) c.groups.push({ name: 'ABCDEFGH'[g2], teamIds: [] }); sh.forEach(function (t, i) { c.groups[i % gn].teamIds.push(t); }); } else c.groups = [{ name: 'Liga', teamIds: c.teamIds.slice() }]; }
      c.manual = true; c.state = { phase: 'groups' };
      if (cg.auto) { var multi = c.groups.length > 1; c.groups.forEach(function (gr) { var R = rr(gr.teamIds), nR = R.length, pre2 = multi ? 'Grupo ' + gr.name + ' · Jornada ' : 'Liga · Jornada ';
        R.forEach(function (ps, i) { ps.forEach(function (p) { addM(c, pre2 + (i + 1), p[0], p[1]); S().matches[S().matches.length - 1].group = gr.name; }); });
        if (c.legs === 2) R.forEach(function (ps, i) { ps.forEach(function (p) { addM(c, pre2 + (nR + i + 1), p[1], p[0]); S().matches[S().matches.length - 1].group = gr.name; }); }); }); }
    }
    else if (c.legs === 2) { var nt = c.teamIds.length; if (nt & (nt - 1)) return 'Con ida y vuelta necesitas 2, 4, 8 o 16 equipos.'; c.state = { phase: 'knockout', round: rname(nt), byes: [], ties: null }; }
    else koRound(c, c.teamIds.slice()); return null;
  }
  // ---------- eliminatoria a ida y vuelta ----------
  // cada llave: ida (local el 1.º) y vuelta (local el 2.º). Los ganadores de las llaves 1 y 2 se cruzan en la ronda siguiente, y así.
  function addLeg(c, round, a, b, tie, leg) { addM(c, round, a, b); var m = S().matches[S().matches.length - 1]; m.tie = tie; m.leg = leg; }
  function legs2(c, rn, pairs) { c.state = { phase: 'knockout', round: rn, byes: [], ties: pairs }; pairs.forEach(function (p, i) { addLeg(c, rn + ' · Ida', p[0], p[1], i, 1); addLeg(c, rn + ' · Vuelta', p[1], p[0], i, 2); }); }
  function advance2(c) {
    var st = c.state; if (!st.ties) return 'Primero arma las llaves de ' + st.round.toLowerCase() + '.';
    if (phaseMatches(c).some(function (m) { return m.status !== 'finished'; })) return 'Aún hay partidos de esta ronda sin terminar.';
    var R = (MAGNA.koTies(c) || []).filter(function (r) { return r.round === st.round; })[0]; if (!R) return 'No encuentro las llaves de esta ronda.';
    var win = [], extra = [];
    R.ties.forEach(function (t, i) { if (!t.ida || !t.vta) return win.push(undefined); if (t.win != null) return win.push(t.win);
      if (!t.des) { addLeg(c, st.round + ' · Desempate', t.a, t.b, i, 3); extra.push(MAGNA.teamName(t.a) + ' vs ' + MAGNA.teamName(t.b) + ' (' + t.ga + '-' + t.gb + ')'); } win.push(null); });
    if (win.some(function (w) { return w === undefined; })) return 'Falta la ida o la vuelta de alguna llave (¿se canceló?). Prográmala de nuevo desde Reiniciar o pide ayuda.';
    if (extra.length) { MAGNA.addNews('tournament_bracket', c.name + ': global empatado en ' + extra.join(', ') + '. Se juega partido de desempate.'); return { info: '⚖ Global empatado: se ' + (extra.length === 1 ? 'creó 1 partido' : 'crearon ' + extra.length + ' partidos') + ' de desempate. Ponle fecha en Partidos.' }; }
    if (win.some(function (w) { return w == null; })) return 'Un partido de desempate quedó empatado: corrige el resultado (alguien tiene que ganar).';
    if (win.length === 1) { c.state = { phase: 'done', champion: win[0] }; MAGNA.addNews('tournament_bracket', MAGNA.teamName(win[0]) + ' es campeón de ' + c.name + '.'); return null; }
    var pairs = []; for (var i = 0; i < win.length; i += 2) pairs.push([win[i], win[i + 1]]);
    var rn = rname(win.length); legs2(c, rn, pairs); MAGNA.addNews('tournament_bracket', c.name + ': comienzan ' + rn.toLowerCase() + ' · ' + pairs.map(function (p) { return MAGNA.teamName(p[0]) + ' vs ' + MAGNA.teamName(p[1]); }).join(' · ') + '.'); return null;
  }
  // la administración elige los cruces de la primera ronda (o los sortea)
  function pickTies(c, nx, act, card, done) {
    var st = c.state, k = c.teamIds.length / 2, sels = [];
    card('🎲 Paso 3: el sorteo de ' + st.round.toLowerCase(), 'Saca los equipos del bombo y arma las llaves. El de la izquierda es local en la ida y el de la derecha en la vuelta. Los ganadores de las llaves 1 y 2 se cruzan en la siguiente ronda; los de la 3 y 4, también, y así.');
    var gw = h('div'); nx.insertBefore(gw, act); var board = drawBoard(gw, { teams: c.teamIds.slice(), mode: 'pairs', n: k, init: [] }); var er = h('p', 'err'); nx.insertBefore(er, act);
    act.appendChild(btn('✓ Crear llaves (ida y vuelta)', function () { if (board.busy()) { er.textContent = 'Espera a que termine el sorteo.'; return; } var pairs = board.get();
      if (pairs.some(function (p) { return p.length < 2; })) return er.textContent = 'Completa todas las llaves: saca a todos del bombo.'; legs2(c, st.round, pairs);
      MAGNA.addNews('tournament_bracket', 'Arranca ' + c.name + ': ' + st.round.toLowerCase() + ' a ida y vuelta · ' + pairs.map(function (p) { return MAGNA.teamName(p[0]) + ' vs ' + MAGNA.teamName(p[1]); }).join(' · ') + '.');
      done(null, 'Llaves creadas: ' + pairs.length * 2 + ' partidos. Ponles fecha en Partidos.'); }, 'o'));
  }
  function toPlayoff(c) {
    var gm = S().matches.filter(function (m) { return m.type === 'tournament' && m.cid === c.id && m.group && m.status !== 'cancelled'; });
    if (gm.some(function (m) { return m.status !== 'finished'; })) return 'Aún hay partidos de la fase de liga sin terminar.';
    var tab = MAGNA.groupTable(c, c.groups[0]).map(function (r) { return r.team_id; }), sp = MAGNA.champSplit(tab.length); if (!sp) return 'Faltan equipos.';
    var D = sp.direct, K = sp.playoff, pairs = [];
    for (var j = 0; j < K / 2; j++) { pairs.push([tab[D + j], tab[D + K - 1 - j]]); addM(c, 'Play-off', tab[D + j], tab[D + K - 1 - j]); }
    c.state = { phase: 'playoff', round: 'Play-off', direct: tab.slice(0, D), pairs: pairs };
    MAGNA.addNews('tournament_bracket', c.name + ': termina la fase de liga. ' + tab.slice(0, D).map(MAGNA.teamName).join(', ') + (D === 1 ? ' pasa' : ' pasan') + ' directo y comienza el play-off.'); return null;
  }
  function toKnockout(c) {
    if (c.format === 'champions' && c.state && c.state.phase === 'groups') return toPlayoff(c);
    if (!c.state || c.state.phase !== 'groups') return 'El torneo no está en fase de grupos.';
    var gm = S().matches.filter(function (m) { return m.type === 'tournament' && m.cid === c.id && m.group && m.status !== 'cancelled'; });
    if (gm.some(function (m) { return m.status !== 'finished'; })) return 'Aún hay partidos de grupos sin terminar.';
    var seeds = MAGNA.groupSeeds(c).map(function (x) { return x.t; }).filter(function (t) { return t != null; });
    if (seeds.length < 2) return 'No hay suficientes clasificados.';
    if (seeds.length === 1) { c.state = { phase: 'done', champion: seeds[0] }; return null; }
    koRound(c, seeds); MAGNA.addNews('tournament_bracket', c.name + ': termina la fase de grupos y comienza ' + c.state.round + '.'); return null;
  }
  function advance(c) {
    var st = c.state;
    if (st && st.phase === 'playoff') {
      var pm = S().matches.filter(function (m) { return m.type === 'tournament' && m.cid === c.id && m.round === 'Play-off' && m.status !== 'cancelled'; });
      if (pm.some(function (m) { return m.status !== 'finished'; })) return 'Aún hay partidos del play-off sin terminar.';
      var win = st.pairs.map(function (p) { var m = pm.filter(function (x) { return (x.home === p[0] && x.away === p[1]) || (x.home === p[1] && x.away === p[0]); })[0]; return m ? (m.hs > m.as ? m.home : m.away) : null; });
      if (win.some(function (w) { return w == null; })) return 'Falta el partido de algún cruce del play-off (¿se canceló?). Prográmalo de nuevo con los mismos equipos.';
      koRound(c, st.direct.concat(win)); MAGNA.addNews('tournament_bracket', c.name + ': termina el play-off y comienzan ' + c.state.round.toLowerCase() + '.'); return null;
    }
    if (!st || st.phase !== 'knockout') return 'No hay ronda que avanzar.';
    if (c.legs === 2) return advance2(c);
    var ms = S().matches.filter(function (m) { return m.type === 'tournament' && m.cid === c.id && m.round === st.round && m.status !== 'cancelled'; });
    if (ms.some(function (m) { return m.status !== 'finished'; })) return 'Aún hay partidos de esta ronda sin terminar.';
    var alive = st.byes.concat(ms.map(function (m) { return m.hs > m.as ? m.home : m.away; }));
    if (alive.length === 1) { c.state = { phase: 'done', champion: alive[0] }; MAGNA.addNews('tournament_bracket', MAGNA.teamName(alive[0]) + ' es campeón de ' + c.name + '.'); return null; }
    koRound(c, alive); MAGNA.addNews('tournament_bracket', c.name + ': comienza ' + c.state.round + '.'); return null;
  }
  return { compV: compV, newTour: newTour, newLeague: newLeague };
});
