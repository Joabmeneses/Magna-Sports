'use strict';
// Resumen del panel (diseño nuevo): la misma información que el Resumen anterior, con el estilo lima y minimalista.
// Solo lo carga admin.html; el panel clásico sigue usando admin-dash.js tal cual.
(function () {
  if (!document.body.classList.contains('mn')) return;
  window.ADMIN_DASH = function (b, A) {
    var h = A.h, S = MAGNA.S, DAY = 864e5, NOW = Date.now(), NS = 'http://www.w3.org/2000/svg';
    b.classList.add('rs');
    function T(at) { var t = Date.parse(String(at || '').replace(' ', 'T') + 'Z'); return isNaN(t) ? null : t; }
    function endT(m) { return T(m.ended) || T(m.at); }
    function fmt(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
    function svg(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }
    function ago(t) { var m = Math.round((NOW - t) / 6e4); return m < 1 ? 'ahora' : m < 60 ? 'hace ' + m + ' min' : m < 1440 ? 'hace ' + Math.round(m / 60) + ' h' : m < 2880 ? 'ayer' : new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' }); }
    function card(title, more, fn, cls) { var c = h('section', 'rs-c' + (cls ? ' ' + cls : '')), hd = h('div', 'rs-ch'); hd.appendChild(h('h2', null, title)); if (more) { if (typeof more === 'string') { var a = h('button', 'rs-more', more + ' →'); a.type = 'button'; a.onclick = fn; hd.appendChild(a); } else hd.appendChild(more); } c.appendChild(hd); return c; }
    function seg(opts, cur, on) { var w = h('div', 'rs-seg'); opts.forEach(function (o) { var x = h('button', o[0] === cur ? 'on' : null, o[1]); x.type = 'button'; x.onclick = function () { [].forEach.call(w.children, function (y) { y.classList.toggle('on', y === x); }); on(o[0]); }; w.appendChild(x); }); return w; }
    var fin = S.matches.filter(function (m) { return m.status === 'finished' && m.hs != null; }), live = S.matches.filter(function (m) { return m.status === 'live'; }),
      sch = S.matches.filter(function (m) { return m.status === 'scheduled'; }).sort(function (a, c) { return String(a.at || '9').localeCompare(String(c.at || '9')); });
    function weekly(fn, n) { var out = []; for (var i = n - 1; i >= 0; i--) out.push(fn(NOW - (i + 1) * 7 * DAY, NOW - i * 7 * DAY)); return out; }
    function finIn(a, z) { return fin.filter(function (m) { var t = endT(m); return t != null && t > a && t <= z; }); }
    function goals(L) { return L.reduce(function (s, m) { return s + (Number(m.hs) || 0) + (Number(m.as) || 0); }, 0); }
    function bars(vals, cls) { var w = h('div', 'rs-sp' + (cls ? ' ' + cls : '')), mx = Math.max.apply(null, vals.concat([1])); vals.forEach(function (v, i) { var x = h('i', i === vals.length - 1 ? 'now' : null); x.style.height = Math.max(6, v / mx * 100) + '%'; x.title = String(v); w.appendChild(x); }); return w; }

    // ---------- saludo y acciones ----------
    var hr = new Date().getHours(), who = (window.MAGNA_ADMIN && MAGNA_ADMIN.email || 'admin').split('@')[0]; who = who.charAt(0).toUpperCase() + who.slice(1);
    var top = h('header', 'rs-top'), tl = h('div');
    tl.appendChild(h('span', 'rs-date', new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })));
    tl.appendChild(h('h1', null, (hr < 12 ? 'Buenos días, ' : hr < 19 ? 'Buenas tardes, ' : 'Buenas noches, ') + who));
    tl.appendChild(h('p', null, live.length ? (live.length === 1 ? 'Hay un partido en vivo ahora mismo.' : 'Hay ' + live.length + ' partidos en vivo ahora mismo.') : sch.length ? 'Tienes ' + sch.length + (sch.length === 1 ? ' partido programado.' : ' partidos programados.') : 'Todo tranquilo. ¿Programamos el próximo partido?'));
    top.appendChild(tl);
    var ga = h('div', 'rs-acts'), ms = MAGNA.marketState ? MAGNA.marketState() : {};
    [['plus', 'Programar partido', function () { A.form('match'); }, 'o'], ['news', 'Noticia', function () { window.__newsOpenEditor = true; A.go('noticias'); }], ['gift', 'Regalar', function () { A.go('regalos'); }], ['bag', ms.open ? 'Mercado abierto' : 'Abrir mercado', function () { A.go('mercado'); }, ms.open ? 'g' : '']].forEach(function (x) {
      var bt = h('button', 'rs-btn' + (x[3] ? ' ' + x[3] : '')); bt.type = 'button'; bt.appendChild(A.icon(x[0])); bt.appendChild(h('span', null, x[1])); bt.onclick = x[2]; ga.appendChild(bt); });
    top.appendChild(ga); b.appendChild(top);

    // ---------- partido destacado + temporada ----------
    var row0 = h('div', 'rs-hero');
    var fm = live[0] || sch.filter(function (m) { var t = T(m.at); return t != null && t > NOW - 3 * 3600e3; })[0] || sch[0] || null, mc = h('section', 'rs-match' + (fm && fm.status === 'live' ? ' live' : ''));
    if (fm) { mc.style.setProperty('--hc', MAGNA.teamColor(fm.home)); mc.style.setProperty('--ac', MAGNA.teamColor(fm.away));
      var mh = h('div', 'rs-mh'); mh.appendChild(h('span', 'rs-tag' + (fm.status === 'live' ? ' live' : ''), fm.status === 'live' ? 'En vivo' : 'Próximo partido')); mh.appendChild(h('small', null, A.compName(fm) + (fm.round ? ' · ' + fm.round.replace(/^Grupo\s+\S+\s*·\s*/, '') : ''))); mc.appendChild(mh);
      var vs = h('div', 'rs-vs'); [fm.home, null, fm.away].forEach(function (tid) {
        if (tid == null) { var mid = h('div', 'rs-sc'); if (fm.status === 'live') { mid.appendChild(h('b', null, (fm.hs || 0) + '–' + (fm.as || 0))); var ck = h('small', null, MAGNA.liveClock ? MAGNA.liveClock(fm) : ''); mid.appendChild(ck); var it = setInterval(function () { if (!document.body.contains(ck)) return clearInterval(it); ck.textContent = MAGNA.liveClock(fm); }, 1000); }
          else { var t = T(fm.at); mid.appendChild(h('b', 'tm', t ? new Date(t).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) : 'VS')); mid.appendChild(h('small', null, t ? new Date(t).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' }) : 'Sin fecha')); }
          vs.appendChild(mid); return; }
        var tw = h('div', 'rs-t'); tw.appendChild(M.crest(tid, MAGNA.teamName(tid), 56)); tw.appendChild(h('b', null, MAGNA.teamName(tid))); vs.appendChild(tw); });
      mc.appendChild(vs);
      var mb = h('button', 'rs-btn o rs-go'); mb.type = 'button'; mb.appendChild(A.icon(fm.status === 'live' ? 'live' : 'play')); mb.appendChild(h('span', null, fm.status === 'live' ? 'Narrar partido' : 'Preparar partido')); mb.onclick = function () { A.setLive(fm.id); A.go('vivo'); }; mc.appendChild(mb);
    } else { mc.classList.add('empty'); mc.appendChild(h('b', 'rs-em', 'No hay partidos en vivo ni programados')); var pb = h('button', 'rs-btn o'); pb.type = 'button'; pb.appendChild(A.icon('plus')); pb.appendChild(h('span', null, 'Programar partido')); pb.onclick = function () { A.form('match'); }; mc.appendChild(pb); }
    row0.appendChild(mc);
    var nd = sch.filter(function (m) { return !m.at; }).length, SEG = [['Jugados', fin.length, 'var(--acc)'], ['En vivo', live.length, '#ff4d6d'], ['Programados', sch.length - nd, '#e7e7ea'], ['Sin fecha', nd, '#3a3b44']], TOT = SEG.reduce(function (s, x) { return s + x[1]; }, 0), PC = TOT ? Math.round(fin.length / TOT * 100) : 0;
    var sc = card('Avance de la temporada', 'Ver partidos', function () { A.go('partidos'); }, 'rs-season'), big = h('div', 'rs-pc'), pcb = h('b', null, '0%'); big.appendChild(pcb); big.appendChild(h('span', null, fin.length + ' de ' + TOT + ' partidos jugados')); sc.appendChild(big);
    var sb = h('div', 'rs-stack'); SEG.forEach(function (x) { if (!x[1]) return; var s = h('i'); s.style.flexGrow = x[1]; s.style.background = x[2]; s.title = x[0] + ': ' + x[1]; sb.appendChild(s); }); if (!TOT) sb.appendChild(h('i')); sc.appendChild(sb);
    var lg = h('div', 'rs-lg'); SEG.forEach(function (x) { var it = h('span'), d = h('i'); d.style.background = x[2]; it.appendChild(d); it.appendChild(document.createTextNode(x[0])); it.appendChild(h('b', null, String(x[1]))); lg.appendChild(it); }); sc.appendChild(lg);
    (function () { var t0 = null; function step(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 700); pcb.textContent = Math.round(PC * (1 - Math.pow(1 - p, 3))) + '%'; if (p < 1) requestAnimationFrame(step); } requestAnimationFrame(step); })();
    row0.appendChild(sc); b.appendChild(row0);

    // ---------- cifras clave ----------
    var wk = weekly(finIn, 8), wN = wk.map(function (L) { return L.length; }), wG = wk.map(goals), plays = S.players.filter(function (p) { return MAGNA.plays ? MAGNA.plays(p) : true; }),
      d7 = sch.filter(function (m) { var t = T(m.at); return t != null && t > NOW && t < NOW + 7 * DAY; }), daily = [];
    for (var dd = 0; dd < 7; dd++) daily.push(sch.filter(function (m) { var t = T(m.at); return t != null && t >= NOW + dd * DAY && t < NOW + (dd + 1) * DAY; }).length);
    var kp = h('div', 'rs-kpis');
    function kpi(label, val, delta, sub, vals, go) { var k = h('button', 'rs-k'); k.type = 'button'; k.appendChild(h('span', 'rs-kl', label)); var vb = h('b', null, '0'); k.appendChild(vb); A.countUp(vb, val);
      var f = h('div', 'rs-kf'); if (delta != null) f.appendChild(h('em', delta > 0 ? 'up' : delta < 0 ? 'dn' : null, (delta > 0 ? '+' : '') + delta)); f.appendChild(h('small', null, sub)); k.appendChild(f); k.appendChild(bars(vals)); k.onclick = function () { A.go(go); }; kp.appendChild(k); return k; }
    var kP = kpi('Jugadores', plays.length, null, S.teams.length + ' equipos', wN.map(function () { return plays.length; }), 'jugadores');
    kpi('Partidos jugados', fin.length, wN[7] - wN[6], 'vs. semana pasada', wN, 'partidos');
    kpi('Goles marcados', goals(fin), wG[7] - wG[6], 'vs. semana pasada', wG, 'partidos');
    kpi('Próximos 7 días', d7.length, live.length || null, live.length ? 'en vivo ahora' : sch.length + ' programados en total', daily, 'partidos');
    b.appendChild(kp);

    // ---------- noticias ----------
    var NW = (S.news || []).slice(0, 10), tk = h('div', 'rs-tick'), tb = h('span', 'rs-tl'); tb.appendChild(h('i')); tb.appendChild(document.createTextNode('Últimas noticias')); tk.appendChild(tb);
    var vp = h('div', 'rs-tv'), rail = h('div', 'rs-tr'); vp.appendChild(rail); tk.appendChild(vp);
    if (!NW.length) rail.appendChild(h('span', 'rs-ti', 'Todavía no hay actividad. ¡Programa el primer partido!'));
    NW.forEach(function (n) { var it = h('button', 'rs-ti'); it.type = 'button'; var t = T(n.at); if (t && NOW - t < DAY) it.appendChild(h('em', null, 'Nuevo')); it.appendChild(h('span', null, n.text)); if (t) it.appendChild(h('small', null, ago(t))); it.onclick = function () { A.go('actividad'); }; rail.appendChild(it); });
    var tn = h('div', 'rs-tn'); [['‹', -1], ['›', 1]].forEach(function (x) { var bt = h('button', null, x[0]); bt.type = 'button'; bt.setAttribute('aria-label', x[1] < 0 ? 'Anterior' : 'Siguiente'); bt.onclick = function () { vp.scrollBy({ left: x[1] * vp.clientWidth * .7, behavior: 'smooth' }); }; tn.appendChild(bt); }); tk.appendChild(tn); b.appendChild(tk);
    var auto = setInterval(function () { if (!document.body.contains(vp)) return clearInterval(auto); if (tk.matches(':hover')) return; if (vp.scrollLeft + vp.clientWidth >= vp.scrollWidth - 4) vp.scrollTo({ left: 0, behavior: 'smooth' }); else vp.scrollBy({ left: 260, behavior: 'smooth' }); }, 4000);

    // ---------- fila 1: próximos · goles por semana · competiciones ----------
    var r1 = h('div', 'rs-row');
    var up = card('Próximos', 'Ver todo', function () { A.go('partidos'); }), ul = h('div', 'rs-up');
    var EVT = { torneo: 'Torneo', amistoso: 'Amistoso', especial: 'Especial', stream: 'Stream', premio: 'Premiación', comunidad: 'Comunidad' };
    var items = sch.filter(function (m) { var t = T(m.at); return t != null && t > NOW - 3 * 3600e3; }).map(function (m) { return { t: T(m.at), m: m }; }).concat((S.events || []).filter(function (e) { var t = T(e.at); return t && t > NOW - 3 * 3600e3; }).map(function (e) { return { t: T(e.at), e: e }; })).sort(function (a, c) { return a.t - c.t; }).slice(0, 5);
    items.forEach(function (x) { var r = h('button', 'rs-ur'); r.type = 'button'; var d = new Date(x.t), dt = h('div', 'rs-ud'); dt.appendChild(h('b', null, String(d.getDate()))); dt.appendChild(h('small', null, d.toLocaleDateString('es', { month: 'short' }).replace('.', ''))); r.appendChild(dt);
      var w = h('div', 'rs-uw'); if (x.m) { var tt = h('span', 'rs-ut'); tt.appendChild(M.crest(x.m.home, MAGNA.teamName(x.m.home), 20)); tt.appendChild(h('b', null, MAGNA.teamName(x.m.home) + ' vs ' + MAGNA.teamName(x.m.away))); w.appendChild(tt); w.appendChild(h('small', null, d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) + ' · ' + A.compName(x.m))); }
      else { w.appendChild(h('b', null, x.e.title || x.e.name || 'Evento')); w.appendChild(h('small', null, d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) + ' · ' + (EVT[x.e.kind] || 'Evento'))); }
      r.appendChild(w); r.onclick = function () { if (x.m) { A.setLive(x.m.id); A.go('vivo'); } else A.go('eventos'); }; ul.appendChild(r); });
    if (!items.length) { ul.appendChild(h('p', 'rs-e', nd ? 'Ningún partido tiene fecha todavía. Hay ' + nd + ' sin fecha: dales día en Partidos → Agenda.' : 'No hay nada programado.')); }
    up.appendChild(ul); r1.appendChild(up);
    var gc = card('Goles por semana', 'Ver partidos', function () { A.go('partidos'); }), gw = h('div', 'rs-cols'), mxg = Math.max.apply(null, wG.concat([1]));
    wG.forEach(function (v, i) { var c = h('div', 'rs-col' + (i === 7 ? ' now' : '')), bx = h('span', 'rs-cb'); bx.style.height = Math.max(3, v / mxg * 100) + '%'; bx.appendChild(h('b', null, String(v))); c.appendChild(bx); c.appendChild(h('small', null, i === 7 ? 'Esta' : i === 6 ? 'Pasada' : '-' + (7 - i))); gw.appendChild(c); });
    var gd = wG[7] - wG[6]; gc.appendChild(h('p', 'rs-note', wG[7] + ' goles esta semana · ' + (gd > 0 ? '+' + gd : gd) + ' vs. la anterior')); gc.appendChild(gw); r1.appendChild(gc);
    var KC = [['league', 'Ligas'], ['champions', 'Champions'], ['mundial', 'Mundial'], ['tournament', 'Torneos'], ['friendly', 'Amistosos']], cc = card('Partidos por competición', null, null), cb = h('div', 'rs-hb');
    cc.querySelector('.rs-ch').appendChild(seg([['m', 'Mes'], ['q', '3 meses'], ['a', 'Todo']], 'a', drawComp));
    function drawComp(per) { cb.innerHTML = ''; var from = per === 'm' ? NOW - 30 * DAY : per === 'q' ? NOW - 90 * DAY : 0, cnt = {}, tot = 0;
      fin.forEach(function (m) { var t = endT(m); if (from && (t == null || t < from)) return; var k = MAGNA.compKind ? MAGNA.compKind(m) : m.type; cnt[k] = (cnt[k] || 0) + 1; tot++; });
      var mx = Math.max.apply(null, KC.map(function (k) { return cnt[k[0]] || 0; }).concat([1]));
      KC.forEach(function (k) { var v = cnt[k[0]] || 0, r = h('div', 'rs-hr' + (v ? '' : ' z')); r.appendChild(h('span', null, k[1])); var tr = h('i'), f = h('em'); f.style.width = (v / mx * 100) + '%'; tr.appendChild(f); r.appendChild(tr); r.appendChild(h('b', null, String(v))); cb.appendChild(r); });
      cb.appendChild(h('p', 'rs-note', tot ? tot + ' partidos jugados en el periodo' : 'Sin partidos en este periodo.')); }
    drawComp('a'); cc.appendChild(cb); r1.appendChild(cc); b.appendChild(r1);

    // ---------- fila 2: equipos · tendencia · actividad ----------
    var r2 = h('div', 'rs-row'), PT = MAGNA.teamPoints(), eq = card('Equipos', null, null), eb = h('div', 'rs-hb');
    eq.querySelector('.rs-ch').appendChild(seg([['pts', 'Ranking'], ['w', 'Victorias'], ['pl', 'Plantilla']], 'pts', drawTeams));
    function drawTeams(k) { eb.innerHTML = ''; var L = S.teams.map(function (t) { var v = k === 'pts' ? ((PT[t.id] || {}).pts || 0) : k === 'w' ? fin.filter(function (m) { return (m.home === t.id && m.hs > m.as) || (m.away === t.id && m.as > m.hs); }).length : S.players.filter(function (p) { return p.teamId === t.id; }).length; return { t: t, v: v }; }).sort(function (a, c) { return c.v - a.v; }).slice(0, 6), mx = Math.max.apply(null, L.map(function (x) { return x.v; }).concat([1]));
      if (!L.length) { eb.appendChild(h('p', 'rs-e', 'Todavía no hay equipos.')); return; }
      L.forEach(function (x, i) { var r = h('a', 'rs-hr tm'); r.href = 'equipo.html?id=' + x.t.id; r.target = '_blank'; r.rel = 'noopener'; r.style.setProperty('--tc', MAGNA.teamColor(x.t.id)); r.appendChild(h('small', null, String(i + 1))); r.appendChild(M.crest(x.t.id, x.t.name, 20)); r.appendChild(h('span', null, x.t.name)); var tr = h('i'), f = h('em'); f.style.width = (x.v / mx * 100) + '%'; tr.appendChild(f); r.appendChild(tr); r.appendChild(h('b', null, k === 'pts' && x.v >= 1000 ? (x.v / 1000).toFixed(x.v >= 10000 ? 0 : 1).replace('.', ',') + 'k' : fmt(x.v))); eb.appendChild(r); }); }
    drawTeams('pts'); eq.appendChild(eb); r2.appendChild(eq);
    var tc = card('Tendencia · 6 meses', null, null), tb2 = h('div', 'rs-ln'), ACC = null;
    tc.querySelector('.rs-ch').appendChild(seg([['mg', 'Partidos y goles'], ['ac', 'Cuentas']], 'mg', drawLine));
    function months() { var L = [], d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); for (var i = 5; i >= 0; i--) { var a = new Date(d.getFullYear(), d.getMonth() - i, 1), z = new Date(d.getFullYear(), d.getMonth() - i + 1, 1); L.push({ a: +a, z: +z, n: a.toLocaleDateString('es', { month: 'short' }).replace('.', '') }); } return L; }
    function drawLine(mode) { tb2.innerHTML = ''; var MS = months(), SR;
      if (mode === 'ac') { if (!ACC) { tb2.appendChild(h('p', 'rs-e', ACC === false ? 'No se pudieron cargar las cuentas.' : 'Cargando cuentas…')); return; } SR = [{ n: 'Cuentas nuevas', c: 'var(--acc)', v: MS.map(function (m) { return ACC.filter(function (x) { var t = Date.parse(x.created_at); return t >= m.a && t < m.z; }).length; }) }]; }
      else SR = [{ n: 'Partidos', c: '#e7e7ea', v: MS.map(function (m) { return finIn(m.a, m.z).length; }) }, { n: 'Goles', c: 'var(--acc)', v: MS.map(function (m) { return goals(finIn(m.a, m.z)); }) }];
      var W = 320, H = 140, P = { l: 26, r: 10, t: 10, b: 22 }, mx = Math.max.apply(null, [].concat.apply([4], SR.map(function (s) { return s.v; }))), st = Math.ceil(mx / 4), tp = st * 4, s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'rs-lns' });
      function X(i) { return P.l + i * (W - P.l - P.r) / (MS.length - 1); } function Y(v) { return H - P.b - v / tp * (H - P.t - P.b); }
      for (var g = 0; g <= 4; g++) { var y = Y(g * st); s.appendChild(svg('line', { x1: P.l, x2: W - P.r, y1: y, y2: y, stroke: 'rgba(255,255,255,.07)' })); var tx = svg('text', { x: P.l - 6, y: y + 3, 'text-anchor': 'end', class: 'rs-lt' }); tx.textContent = g * st; s.appendChild(tx); }
      MS.forEach(function (m, i) { var tx = svg('text', { x: X(i), y: H - 6, 'text-anchor': 'middle', class: 'rs-lt' }); tx.textContent = m.n; s.appendChild(tx); });
      SR.forEach(function (sr) { var d = sr.v.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join(' '); s.appendChild(svg('path', { d: d, fill: 'none', stroke: sr.c, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        sr.v.forEach(function (v, i) { var c = svg('circle', { cx: X(i), cy: Y(v), r: i === MS.length - 1 ? 4 : 2.6, fill: '#0e0f11', stroke: sr.c, 'stroke-width': 2 }); var tt = svg('title', {}); tt.textContent = sr.n + ' · ' + MS[i].n + ': ' + v; c.appendChild(tt); s.appendChild(c); }); });
      tb2.appendChild(s); var lg2 = h('div', 'rs-lg'); SR.forEach(function (sr) { var x = h('span'), d2 = h('i'); d2.style.background = sr.c; x.appendChild(d2); x.appendChild(document.createTextNode(sr.n)); x.appendChild(h('b', null, String(sr.v.reduce(function (a, c) { return a + c; }, 0)))); lg2.appendChild(x); }); tb2.appendChild(lg2); }
    drawLine('mg'); tc.appendChild(tb2); r2.appendChild(tc);
    var ac = card('Actividad reciente', 'Ver todo', function () { A.go('actividad'); }), fl = h('div', 'rs-act');
    var IKN = { match_result: '✔', result: '✔', goal: '⚽', transfer: '⇄', announcement: '📢', tournament_bracket: '🏆', mvp: '⭐', gift: '🎁', market: '🛒' };
    (S.news || []).slice(0, 6).forEach(function (n) { var r = h('div', 'rs-ar'); r.appendChild(h('span', 'rs-ai', IKN[n.kind] || '•')); var w = h('div'); w.appendChild(h('span', null, n.text)); var t = T(n.at); if (t) w.appendChild(h('small', null, ago(t))); r.appendChild(w); fl.appendChild(r); });
    if (!fl.children.length) fl.appendChild(h('p', 'rs-e', 'Todavía no hay actividad.'));
    ac.appendChild(fl); r2.appendChild(ac); b.appendChild(r2);

    // ---------- acciones rápidas y tu sitio ----------
    var r3 = h('div', 'rs-row two'), qa = card('Acciones rápidas'), qg = h('div', 'rs-qa');
    [['user', 'Registrar jugador', 'form:player'], ['cal', 'Programar partido', 'form:match'], ['shield', 'Registrar equipo', 'form:team'], ['live', 'Narrar en vivo', 'vivo'], ['news', 'Crear noticia', 'noticias'], ['cup', 'Crear torneo', 'torneos'], ['gift', 'Regalar Bits', 'regalos'], ['db', 'Respaldos', 'respaldo']].forEach(function (x) {
      var a = h('button', 'rs-q'); a.type = 'button'; a.appendChild(A.icon(x[0])); a.appendChild(h('span', null, x[1])); a.onclick = function () { if (/^form:/.test(x[2])) A.form(x[2].slice(5)); else { if (x[2] === 'noticias') window.__newsOpenEditor = true; A.go(x[2]); } }; qg.appendChild(a); });
    qa.appendChild(qg); r3.appendChild(qa);
    var pw = card('Tu sitio'), pg = h('div', 'rs-pg');
    [['index.html', 'Inicio'], ['calendario.html', 'Partidos'], ['noticias.html', 'Noticias'], ['ligas.html', 'Ligas'], ['champions.html', 'Champions'], ['mundial.html', 'Mundial'], ['ranking.html', 'Ranking'], ['equipos.html', 'Equipos'], ['mercado.html', 'Fichajes'], ['tienda.html', 'Tienda']].forEach(function (p) {
      var a = h('a', 'rs-p'); a.href = p[0]; a.target = '_blank'; a.rel = 'noopener'; a.appendChild(h('span', null, p[1])); a.appendChild(h('em', null, '↗')); pg.appendChild(a); });
    pw.appendChild(pg); r3.appendChild(pw); b.appendChild(r3);

    // cuentas: completan Jugadores y la tendencia de cuentas
    if (window.ACCOUNTS && window.MAGNA_ADMIN) ACCOUNTS.list().then(function (L) { ACC = L || [];
      var mo = ACC.filter(function (x) { return Date.parse(x.created_at) > NOW - 30 * DAY; }).length, f = kP.querySelector('.rs-kf'); f.innerHTML = ''; f.appendChild(h('em', mo ? 'up' : null, (mo ? '+' : '') + mo)); f.appendChild(h('small', null, 'cuentas este mes · ' + fmt(ACC.reduce(function (s, x) { return s + (Number(x.bits) || 0); }, 0)) + ' Bits'));
      var cur = tc.querySelector('.rs-seg .on'); if (cur && /Cuentas/.test(cur.textContent)) drawLine('ac'); }, function () { ACC = false; });
    else ACC = false;
  };
})();
