'use strict';
// Torneos (diseño nuevo): pantalla de «elige tu copa» al estilo de un videojuego.
// Escenario con el trofeo, nombre gigante, lo que pasa ahora en esa copa y un carrusel con todas.
// Debajo: en vivo, próximos partidos con cuenta regresiva y últimos resultados. Usa los mismos datos y enlaces de siempre.
(function () {
  var $ = function (s) { return document.querySelector(s); };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function S() { return MAGNA.S; }
  var NOVA = /super\s*nova|star\s*nova/i, OMEGA = /omega/i, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ACC = { champions: '#8f6bff', omega: '#ff5a6a', nova: '#b79cff', mundial: '#7c4dff', ligas: '#a98bff', todos: '#ff8a96', hist: '#d8ccff' };
  var cur = -1, L = [], tickT = null;
  try { var sv = sessionStorage.getItem('tx_cur'); if (sv != null) cur = Number(sv) || 0; } catch (e) {}

  // ---------- utilidades ----------
  function crest(id, sz) { var c = el('span', 'tx-cr'); if (sz) c.style.setProperty('--s', sz + 'px'); if (id == null) { c.textContent = '?'; return c; } var u = MAGNA.crestUrl(id); c.style.setProperty('--tc', MAGNA.teamColor ? MAGNA.teamColor(id) : '#5a5080');
    if (u) { var im = el('img'); im.src = u; im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.remove(); c.textContent = String(MAGNA.teamName(id)).slice(0, 2).toUpperCase(); }; c.appendChild(im); } else c.textContent = String(MAGNA.teamName(id)).slice(0, 2).toUpperCase(); return c; }
  function when(at) { return at ? new Date(String(at).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(at) ? '' : 'Z')).getTime() : NaN; }
  function left(at) { var d = when(at) - Date.now(); if (isNaN(d)) return ''; if (d <= 0) return 'por empezar'; var m = Math.floor(d / 60000), h = Math.floor(m / 60), dd = Math.floor(h / 24);
    return dd > 0 ? dd + 'd ' + (h % 24) + 'h' : h > 0 ? h + 'h ' + (m % 60) + 'm' : Math.max(1, m) + ' min'; }
  var DF = null; try { DF = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) {}
  function fdt(at) { var t = when(at); return isNaN(t) ? 'Sin fecha' : DF ? DF.format(new Date(t)).replace(/\./g, '') : new Date(t).toLocaleString('es'); }
  function latest(A) { return A.filter(function (c) { return c.status === 'active'; }).slice(-1)[0] || A[A.length - 1] || null; }
  function tms(c, type) { return (S().matches || []).filter(function (m) { return m.type === (type || 'tournament') && m.cid === c.id && m.status !== 'cancelled'; }); }
  function champ(c) { var st = c.state || {}; if (st.champion != null) return st.champion; if (c.format === 'knockout' && c.legs === 2 && MAGNA.koTies) { var R = MAGNA.koTies(c), f = R && R[R.length - 1]; if (f && f.ties[0] && f.ties[0].win != null) return f.ties[0].win; } return null; }
  function phase(c) { var st = c.state || {}; if (champ(c) != null || st.phase === 'done') return 'Terminado'; if (!st.phase) return c.status === 'active' ? 'Por sortear' : 'Próximamente';
    if (st.phase === 'groups') return c.format === 'champions' ? 'Fase de liga' : 'Fase de grupos'; if (st.phase === 'playoff') return 'Play-off'; if (st.phase === 'league') return 'Todos contra todos'; return st.round || 'Eliminatoria'; }
  function kindOf(c) { return c.format === 'champions' ? 'champions' : c.format === 'groups_knockout' ? 'mundial' : c.format === 'knockout' && NOVA.test(c.name) ? 'nova' : c.format === 'knockout' && (c.legs === 2 || OMEGA.test(c.name)) ? 'omega' : 'todos'; }
  function link(c) { var k = kindOf(c); return k === 'mundial' ? 'mundial.html' : k === 'champions' ? 'champions.html?t=' + c.id : k === 'nova' ? 'supernova.html?t=' + c.id : k === 'omega' ? 'copa.html?t=' + c.id : 'competiciones.html'; }
  function nextOf(ms) { return ms.filter(function (m) { return m.status === 'scheduled' && m.at; }).sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); })[0]; }
  function tableOf(c) { var ids = c.groups && c.groups.length ? c.groups.reduce(function (a, g) { return a.concat(g.teamIds || []); }, []) : (c.teamIds || []), r = {};
    ids.forEach(function (t) { r[t] = { id: t, pj: 0, pts: 0, dg: 0, gf: 0 }; });
    (S().matches || []).forEach(function (m) { if (m.type !== 'tournament' || m.cid !== c.id || !m.group || m.status !== 'finished') return; var a = r[m.home], b = r[m.away]; if (!a || !b) return;
      var hs = Number(m.hs) || 0, as = Number(m.as) || 0; a.pj++; b.pj++; a.dg += hs - as; b.dg += as - hs; a.gf += hs; b.gf += as; if (hs > as) { a.pts += 3; b.pts += 1; } else { b.pts += 3; a.pts += 1; } });
    return Object.keys(r).map(function (k) { return r[k]; }).sort(function (x, y) { return y.pts - x.pts || y.dg - x.dg || y.gf - x.gf; }); }
  function tiesNow(c) {
    if (c.format === 'knockout' && c.legs === 2 && MAGNA.koTies) { var R = MAGNA.koTies(c) || [], k = R.filter(function (r) { return r.ties.some(function (t) { return t.win == null && (t.a != null || t.b != null); }); })[0] || R[R.length - 1]; return k ? { round: k.round, ties: k.ties } : null; }
    var st = c.state || {}, rn = st.round, ms = tms(c).filter(function (m) { return !m.group && (!rn || m.round === rn); }); if (!ms.length) return null;
    return { round: rn || String(ms[0].round || '').split(' · ')[0], ties: ms.map(function (m) { var f = m.status === 'finished' && m.hs !== m.as; return { a: m.home, b: m.away, ga: m.hs, gb: m.as, win: f ? (m.hs > m.as ? m.home : m.away) : null, live: m.status === 'live', m: m }; }) }; }
  function goalsOf(ms) { var g = 0; ms.forEach(function (m) { if (m.status === 'finished' || m.status === 'live') g += (Number(m.hs) || 0) + (Number(m.as) || 0); }); return g; }

  // ---------- las copas ----------
  function build() {
    var T = S().tournaments || [], Lg = S().leagues || [], M0 = S().matches || [], out = [];
    function cup(key, title, tro, empty, list) { var c = latest(list), o = { key: key, title: title, tro: tro, acc: ACC[key], href: { champions: 'champions.html', omega: 'copa.html', nova: 'supernova.html', mundial: 'mundial.html' }[key], cta: { champions: 'Tabla y cuadro', omega: 'Ver el cuadro', nova: 'Ver el cuadro', mundial: 'Grupos y cuadro' }[key] };
      if (!c) { o.state = 'soon'; o.tag = 'Próxima edición'; o.sub = empty; o.ms = []; o.teams = 0; return o; }
      var ms = tms(c), ch = champ(c); o.c = c; o.href = link(c); o.ed = c.name; o.ms = ms; o.teams = (c.teamIds || []).length; o.ph = phase(c);
      o.live = ms.some(function (m) { return m.status === 'live'; }); o.champ = ch; o.state = o.live ? 'live' : ch != null ? 'done' : c.status === 'active' ? 'on' : 'soon';
      o.tag = o.live ? 'En vivo' : ch != null ? 'Terminado' : c.status === 'active' ? 'En juego' : 'Próximamente'; o.sub = c.description || o.ph; return o; }
    out.push(cup('champions', 'Champions', 'trofeos/champions.webp', 'La próxima Champions se anunciará pronto.', T.filter(function (c) { return kindOf(c) === 'champions'; })));
    out.push(cup('omega', 'OmegaCup', 'trofeos/omegacup.webp', 'Llaves a ida y vuelta. Próxima edición, muy pronto.', T.filter(function (c) { return kindOf(c) === 'omega'; })));
    out.push(cup('nova', 'Supernova', 'trofeos/supernova.webp', 'Cruces a partido único. Próxima edición, muy pronto.', T.filter(function (c) { return kindOf(c) === 'nova'; })));
    out.push(cup('mundial', 'Mundial', 'trofeos/mundial.webp', 'Grupos y eliminatoria. Próxima edición, muy pronto.', T.filter(function (c) { return kindOf(c) === 'mundial'; })));
    var act = Lg.filter(function (l) { return l.status === 'active'; }), lm = M0.filter(function (m) { return m.type === 'league' && m.status !== 'cancelled'; }), lLive = lm.some(function (m) { return m.status === 'live'; });
    out.push({ key: 'ligas', title: 'Ligas', tro: 'trofeos/liga.webp', acc: ACC.ligas, href: 'ligas.html', cta: 'Ver las tablas', leagues: act, ms: lm, live: lLive, state: lLive ? 'live' : act.length ? 'on' : 'soon', tag: lLive ? 'En vivo' : act.length ? act.length + (act.length === 1 ? ' división en juego' : ' divisiones en juego') : 'Sin ligas activas', ed: 'Primera, Segunda y Tercera', sub: 'Todos contra todos, jornada a jornada.', teams: act.reduce(function (a, l) { return a + (l.teamIds || []).length; }, 0) });
    var others = T.filter(function (c) { return kindOf(c) === 'todos'; }), om = []; others.forEach(function (c) { om = om.concat(tms(c)); });
    out.push({ key: 'todos', title: 'Más torneos', tro: 'trofeos/copa-de-oro.webp', acc: ACC.todos, href: 'competiciones.html', cta: 'Ver todos', list: others, ms: om, live: om.some(function (m) { return m.status === 'live'; }), state: others.some(function (c) { return c.status === 'active'; }) ? 'on' : 'soon', tag: others.length + (others.length === 1 ? ' torneo' : ' torneos'), ed: 'Copas relámpago y especiales', sub: 'Todas las demás copas de la comunidad.', teams: 0 });
    var done = T.filter(function (c) { return champ(c) != null; });
    out.push({ key: 'hist', title: 'Historial', tro: 'trofeos/copa-del-rey.webp', acc: ACC.hist, href: 'competiciones.html#historial', cta: 'Ver el palmarés', list: done, ms: [], state: 'done', tag: 'Palmarés', ed: done.length + (done.length === 1 ? ' campeón' : ' campeones'), sub: 'Todos los que ya levantaron un trofeo.', teams: 0 });
    return out; }

  // ---------- lo que pasa ahora en la copa elegida ----------
  function now(o) { var w = el('div', 'tx-now'), hd = el('div', 'tx-now-h'), body = el('div', 'tx-now-b'); w.appendChild(hd); w.appendChild(body);
    function row(n, id, val, sub) { var r = el('div', 'tx-r'); r.appendChild(el('span', 'n', String(n))); r.appendChild(crest(id, 26)); var t = el('span', 't'); t.appendChild(el('b', null, MAGNA.teamName(id))); if (sub) t.appendChild(el('small', null, sub)); r.appendChild(t); r.appendChild(el('em', null, val)); return r; }
    function tie(t) { var r = el('div', 'tx-k' + (t.live ? ' live' : '')); [[t.a, 'a'], [t.b, 'b']].forEach(function (x, i) { var s = el('span', 'tm ' + x[1] + (t.win == null ? '' : t.win === x[0] ? ' w' : ' l')); s.appendChild(crest(x[0], 24)); s.appendChild(el('b', null, x[0] != null ? MAGNA.teamName(x[0]) : 'Por definir')); r.appendChild(s); if (!i) { var played = t.live || t.win != null || (t.m && t.m.status === 'finished') || (t.ida && t.ida.status === 'finished'); r.appendChild(el('span', 'sc', played ? (t.ga || 0) + '–' + (t.gb || 0) : 'VS')); } }); return r; }
    var c = o.c;
    if (o.champ != null) { hd.textContent = '🏆 Campeón'; var cw = el('div', 'tx-ch'); cw.appendChild(crest(o.champ, 72)); var tt = el('div'); tt.appendChild(el('b', null, MAGNA.teamName(o.champ))); tt.appendChild(el('small', null, 'levantó la ' + (o.ed || o.title))); cw.appendChild(tt); body.appendChild(cw); }
    else if (o.key === 'ligas') { hd.textContent = 'Líderes'; o.leagues.forEach(function (l) { var st = MAGNA.standings ? MAGNA.standings(l) : [], t = st[0]; if (t) body.appendChild(row(String(l.name).replace(/división/i, '').trim().slice(0, 3).toUpperCase(), t.team_id, t.pts + ' pts', l.name)); }); }
    else if (o.key === 'todos') { hd.textContent = 'Torneos'; o.list.slice(-4).reverse().forEach(function (t) { var r = el('a', 'tx-r'); r.href = 'competiciones.html'; r.appendChild(el('span', 'n', t.status === 'active' ? '●' : '·')); var x = el('span', 't'); x.appendChild(el('b', null, t.name)); x.appendChild(el('small', null, phase(t))); r.appendChild(x); r.appendChild(el('em', null, (t.teamIds || []).length + ' eq.')); body.appendChild(r); }); }
    else if (o.key === 'hist') { hd.textContent = 'Últimos campeones'; o.list.slice(-4).reverse().forEach(function (t) { body.appendChild(row('🏆', champ(t), '', t.name)); }); }
    else if (c && c.format === 'champions' && (c.state || {}).phase === 'groups') { hd.textContent = 'Tabla · top 5'; tableOf(c).slice(0, 5).forEach(function (r, i) { body.appendChild(row(i + 1, r.id, r.pts + ' pts', r.pj + ' PJ · ' + (r.dg > 0 ? '+' : '') + r.dg)); }); }
    else if (c && c.groups && c.groups.length && MAGNA.groupTable && (c.state || {}).phase === 'groups') { hd.textContent = 'Líderes de grupo'; c.groups.slice(0, 5).forEach(function (g) { var t = MAGNA.groupTable(c, g)[0]; if (t) body.appendChild(row(g.name, t.team_id, t.pts + ' pts', 'Grupo ' + g.name)); }); }
    else if (c) { var tn = tiesNow(c); if (tn) { hd.textContent = tn.round || 'Cruces'; tn.ties.slice(0, 4).forEach(function (t) { body.appendChild(tie(t)); }); } }
    if (!body.children.length) { hd.textContent = o.state === 'soon' ? 'Muy pronto' : 'Por sortear'; body.appendChild(el('p', 'tx-e', o.sub || 'El cuadro aparece al sortear.')); }
    var nx = nextOf(o.ms || []); if (nx) { var n = el('a', 'tx-nx'); n.href = 'partido.html?id=' + nx.id; n.appendChild(el('small', null, 'Próximo partido')); n.appendChild(el('b', null, MAGNA.teamName(nx.home) + ' vs ' + MAGNA.teamName(nx.away))); var cd = el('span', 'cd'); cd.dataset.at = nx.at; cd.textContent = left(nx.at); n.appendChild(cd); w.appendChild(n); }
    return w; }

  // ---------- escenario ----------
  function stage() { var o = L[cur], st = $('#tx-st'); st.style.setProperty('--acc', o.acc); st.dataset.k = o.key;
    var bgw = $('#tx-bgw'); bgw.innerHTML = ''; var line = el('div', 'tx-bgl'), t = (o.title + ' · ').repeat(6); line.appendChild(el('span', null, t)); line.appendChild(el('span', null, t)); bgw.appendChild(line); var line2 = line.cloneNode(true); line2.className = 'tx-bgl r'; bgw.appendChild(line2);
    var tro = $('#tx-tro'); tro.classList.remove('in'); void tro.offsetWidth; tro.src = o.tro; tro.classList.add('in');
    $('#tx-n').textContent = String(cur + 1).padStart(2, '0') + ' / ' + String(L.length).padStart(2, '0');
    var tg = $('#tx-tag'); tg.textContent = o.tag; tg.className = 'tx-tag ' + o.state;
    var h = $('#tx-h'); h.innerHTML = ''; h.appendChild(el('span', null, o.title)); h.classList.remove('in'); void h.offsetWidth; h.classList.add('in');
    $('#tx-ed').textContent = [o.ed, o.ph && o.ph !== o.tag ? o.ph : null].filter(Boolean).join(' · ') || '';
    $('#tx-sub').textContent = o.sub || '';
    var ms = o.ms || [], fin = ms.filter(function (m) { return m.status === 'finished'; }).length, ks = $('#tx-ks'); ks.innerHTML = '';
    [[o.teams || '—', 'Equipos'], [ms.length ? fin + '/' + ms.length : '—', 'Jugados'], [ms.length ? goalsOf(ms) : '—', 'Goles']].forEach(function (x) { var d = el('div'); d.appendChild(el('b', null, String(x[0]))); d.appendChild(el('small', null, x[1])); ks.appendChild(d); });
    var p = ms.length ? Math.round(fin / ms.length * 100) : 0, bar = $('#tx-bar'); bar.style.setProperty('--p', p + '%'); bar.title = p + '% jugado'; bar.hidden = !ms.length;
    var go = $('#tx-go'); go.href = o.href; go.firstChild.textContent = o.cta + ' ';
    var side = $('#tx-side'); side.innerHTML = ''; side.appendChild(now(o)); side.classList.remove('in'); void side.offsetWidth; side.classList.add('in');
    [].forEach.call(document.querySelectorAll('.tx-th'), function (b, i) { b.classList.toggle('on', i === cur); b.setAttribute('aria-selected', i === cur); });
    var on = document.querySelectorAll('.tx-th')[cur]; if (on && on.scrollIntoView) { var row = on.parentNode; row.scrollTo({ left: on.offsetLeft - row.clientWidth / 2 + on.clientWidth / 2, behavior: RM ? 'auto' : 'smooth' }); }
    try { sessionStorage.setItem('tx_cur', cur); } catch (e) {} }
  function pick(i) { cur = (i + L.length) % L.length; stage(); }

  // ---------- en vivo, próximos y resultados ----------
  function compName(m) { if (m.type === 'league') { var l = MAGNA.by(S().leagues || [], m.cid); return l ? l.name : 'Liga'; } var c = MAGNA.by(S().tournaments || [], m.cid); return c ? c.name : 'Torneo'; }
  function feed() { var M0 = (S().matches || []).filter(function (m) { return m.type === 'tournament' || m.type === 'league'; });
    var lv = M0.filter(function (m) { return m.status === 'live'; }), nx = M0.filter(function (m) { return m.status === 'scheduled' && m.at && when(m.at) > Date.now() - 36e5; }).sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); }).slice(0, 6),
      rs = M0.filter(function (m) { return m.status === 'finished'; }).sort(function (a, b) { return String(b.ended || b.at || '').localeCompare(String(a.ended || a.at || '')); }).slice(0, 8);
    var W = $('#tx-feed'); W.innerHTML = '';
    if (lv.length) { var s0 = el('section', 'tx-sec lv'); s0.appendChild(head('En vivo', 'Está pasando ahora')); var g0 = el('div', 'tx-lv'); lv.forEach(function (m) { g0.appendChild(liveCard(m)); }); s0.appendChild(g0); W.appendChild(s0); }
    if (nx.length) { var s1 = el('section', 'tx-sec'); s1.appendChild(head('Próximos', 'Cuenta regresiva')); var g1 = el('div', 'tx-up'); nx.forEach(function (m, i) { var a = el('a', 'tx-u'); a.href = 'partido.html?id=' + m.id; a.style.animationDelay = i * 60 + 'ms';
        a.appendChild(el('small', null, compName(m))); var vs = el('div', 'vs'); vs.appendChild(crest(m.home, 30)); vs.appendChild(el('b', null, MAGNA.teamName(m.home))); vs.appendChild(el('i', null, 'vs')); vs.appendChild(el('b', null, MAGNA.teamName(m.away))); vs.appendChild(crest(m.away, 30)); a.appendChild(vs);
        var f = el('div', 'f'); var cd = el('span', 'cd'); cd.dataset.at = m.at; cd.textContent = left(m.at); f.appendChild(cd); f.appendChild(el('span', null, fdt(m.at))); a.appendChild(f); g1.appendChild(a); }); s1.appendChild(g1); W.appendChild(s1); }
    if (rs.length) { var s2 = el('section', 'tx-sec'); s2.appendChild(head('Resultados', 'Lo último que se jugó')); var g2 = el('div', 'tx-rs'); rs.forEach(function (m, i) { var a = el('a', 'tx-res'); a.href = 'partido.html?id=' + m.id; a.style.animationDelay = i * 50 + 'ms'; var hw = Number(m.hs) > Number(m.as);
        a.appendChild(el('small', null, compName(m))); [[m.home, m.hs, hw], [m.away, m.as, !hw]].forEach(function (x) { var r = el('div', 'r' + (x[2] ? ' w' : '')); r.appendChild(crest(x[0], 26)); r.appendChild(el('b', null, MAGNA.teamName(x[0]))); r.appendChild(el('em', null, String(x[1]))); a.appendChild(r); }); g2.appendChild(a); }); s2.appendChild(g2); W.appendChild(s2); } }
  function head(t, s) { var h = el('div', 'tx-sh'); h.appendChild(el('small', null, s)); var b = el('h2', null, t); h.appendChild(b); return h; }
  function liveCard(m) { var a = el('a', 'tx-live'); a.href = 'partido.html?id=' + m.id; a.style.setProperty('--hc', MAGNA.teamColor(m.home)); a.style.setProperty('--ac', MAGNA.teamColor(m.away));
    a.appendChild(el('span', 'tg', '● En vivo · ' + compName(m)));
    var b = el('div', 'b'), A = el('div', 'tm'), B = el('div', 'tm r'); A.appendChild(crest(m.home, 56)); A.appendChild(el('b', null, MAGNA.teamName(m.home))); B.appendChild(crest(m.away, 56)); B.appendChild(el('b', null, MAGNA.teamName(m.away)));
    b.appendChild(A); b.appendChild(el('span', 'sc', (m.hs || 0) + '–' + (m.as || 0))); b.appendChild(B); a.appendChild(b); a.appendChild(el('span', 'go', 'Ver en vivo ↗')); return a; }

  // ---------- armado ----------
  function shell() { var R = $('#tx'); R.innerHTML = '';
    var st = el('section', 'tx-st'); st.id = 'tx-st';
    var bgw = el('div', 'tx-bgw'); bgw.id = 'tx-bgw'; bgw.setAttribute('aria-hidden', 'true'); st.appendChild(bgw);
    var info = el('div', 'tx-info'); info.appendChild(el('div', 'tx-n', '')).id = 'tx-n';
    var tg = el('span', 'tx-tag'); tg.id = 'tx-tag'; info.appendChild(tg);
    var h = el('h1', 'tx-h'); h.id = 'tx-h'; info.appendChild(h);
    var ed = el('div', 'tx-ed'); ed.id = 'tx-ed'; info.appendChild(ed);
    var sub = el('p', 'tx-sub'); sub.id = 'tx-sub'; info.appendChild(sub);
    var ks = el('div', 'tx-ks'); ks.id = 'tx-ks'; info.appendChild(ks);
    var bar = el('div', 'tx-bar'); bar.id = 'tx-bar'; bar.appendChild(el('i')); info.appendChild(bar);
    var go = el('a', 'tx-go'); go.id = 'tx-go'; go.appendChild(document.createTextNode('Entrar ')); go.appendChild(el('i', null, '↗')); info.appendChild(go);
    st.appendChild(info);
    var mid = el('div', 'tx-mid'), ped = el('div', 'tx-ped'), tro = el('img', 'tx-tro'); tro.id = 'tx-tro'; tro.alt = ''; mid.appendChild(el('div', 'tx-ray')); mid.appendChild(ped); mid.appendChild(tro);
    var pv = el('button', 'tx-arw l', '←'), nx = el('button', 'tx-arw r', '→'); pv.type = nx.type = 'button'; pv.setAttribute('aria-label', 'Copa anterior'); nx.setAttribute('aria-label', 'Copa siguiente'); pv.onclick = function () { pick(cur - 1); }; nx.onclick = function () { pick(cur + 1); }; mid.appendChild(pv); mid.appendChild(nx);
    st.appendChild(mid);
    var side = el('aside', 'tx-side'); side.id = 'tx-side'; st.appendChild(side);
    // carrusel de copas
    var rail = el('div', 'tx-rail'); rail.setAttribute('role', 'tablist'); rail.setAttribute('aria-label', 'Elige una copa');
    L.forEach(function (o, i) { var b = el('button', 'tx-th ' + o.state); b.type = 'button'; b.setAttribute('role', 'tab'); b.style.setProperty('--acc', o.acc);
      var im = el('img'); im.src = o.tro; im.alt = ''; im.loading = 'lazy'; b.appendChild(im); b.appendChild(el('b', null, o.title)); b.appendChild(el('small', null, o.tag)); b.onclick = function () { pick(i); }; rail.appendChild(b); });
    st.appendChild(rail); R.appendChild(st);
    var hint = el('p', 'tx-hint', innerWidth < 760 ? 'Desliza el trofeo para cambiar de copa' : 'Usa ← → del teclado o toca una copa'); R.appendChild(hint);
    var fd = el('div', 'tx-feed'); fd.id = 'tx-feed'; R.appendChild(fd);
    // deslizar en el celular
    var x0 = null; mid.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true }); mid.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) pick(cur + (dx < 0 ? 1 : -1)); }, { passive: true }); }
  document.addEventListener('keydown', function (e) { if (/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return; if (e.key === 'ArrowRight') pick(cur + 1); if (e.key === 'ArrowLeft') pick(cur - 1); });
  function tick() { document.querySelectorAll('[data-at]').forEach(function (x) { x.textContent = left(x.dataset.at); }); }
  function render() { L = build(); if (cur < 0) { cur = L.findIndex(function (o) { return o.state === 'live'; }); if (cur < 0) cur = L.findIndex(function (o) { return o.state === 'on'; }); if (cur < 0) cur = 0; } if (cur >= L.length) cur = 0;
    if (!document.querySelector('.tx-st') || document.querySelectorAll('.tx-th').length !== L.length) shell();
    else L.forEach(function (o, i) { var b = document.querySelectorAll('.tx-th')[i]; b.className = 'tx-th ' + o.state; b.querySelector('small').textContent = o.tag; });
    stage(); feed(); clearInterval(tickT); tickT = setInterval(tick, 30000); }
  render(); window.addEventListener('magna:update', render);
})();
