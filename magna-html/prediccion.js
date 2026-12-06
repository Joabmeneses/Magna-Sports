'use strict';
// Predicción de la llave: cada usuario elige su campeón y el ganador de cada cruce de la eliminatoria.
// Las elecciones se guardan en la base de datos (pred_save) y se cierran solas cuando empieza cada partido.
window.PRED = (function () {
  var CHAMP = 10;
  // puntos por acertar el ganador de un cruce según la ronda
  function roundPts(r) { r = String(r || ''); return /dieciseisavos/i.test(r) ? 1 : /tercer/i.test(r) ? 2 : /semi/i.test(r) ? 4 : /cuartos/i.test(r) ? 3 : /octavos/i.test(r) ? 2 : /play.?off/i.test(r) ? 1 : /final/i.test(r) ? 6 : 2; }
  function roundOrd(r) { r = String(r || ''); return /play.?off/i.test(r) ? 0 : /dieciseisavos/i.test(r) ? 1 : /tercer/i.test(r) ? 4.5 : /ronda de/i.test(r) ? 1 : /octavos/i.test(r) ? 2 : /cuartos/i.test(r) ? 3 : /semi/i.test(r) ? 4 : /final/i.test(r) ? 5 : 1; }
  function koMatches(c) { return MAGNA.S.matches.filter(function (m) { return m.type === 'tournament' && m.cid === c.id && !m.group; })
    .sort(function (a, b) { return roundOrd(a.round) - roundOrd(b.round) || String(a.at || '9').localeCompare(String(b.at || '9')) || a.id - b.id; }); }
  function winner(m) { if (m.status !== 'finished' || m.hs == null || m.as == null || m.hs === m.as) return null; return m.hs > m.as ? m.home : m.away; }
  function locked(m) { if (m.status !== 'scheduled') return true; if (!m.at) return false; var t = Date.parse(String(m.at).replace(' ', 'T') + 'Z'); return !isNaN(t) && t <= Date.now(); }
  function champOpen(c) { var ph = c.state && c.state.phase; return c.status !== 'done' && (!ph || ph === 'groups' || ph === 'league' || ph === 'playoff'); }
  // ---- fase de liga: quién pasa directo (1) y quién va al play-off (2) ----
  var ZP = { 1: 3, 2: 2 };
  function zLim(c) { var n = (c.teamIds || []).length, g = (c.groups || []).length; if (g <= 1 && c.zones && typeof c.zones === 'object') return { d: Number(c.zones.d) || 0, p: Number(c.zones.p) || 0 };
    if (n < 3) return { d: 1, p: 0 }; var k = 2; while (k * 2 <= n / 2) k *= 2; return { d: k / 2, p: k }; }
  function hasLeague(c) { return c.format === 'champions' || (c.groups && c.groups.length > 0); }
  function zoneOpen(c) { var ph = (c.state && c.state.phase) || ''; return hasLeague(c) && c.status !== 'done' && c.status !== 'finished' && (ph === '' || ph === 'groups' || ph === 'league') && !c.zpClosed; }
  function zoneDone(c) { var ph = (c.state && c.state.phase) || ''; return hasLeague(c) && ph !== '' && ph !== 'groups' && ph !== 'league'; }
  function leagueTable(c) { var r = {}; (c.teamIds || []).forEach(function (t) { r[t] = { id: t, n: MAGNA.teamName(t), pj: 0, pts: 0, gf: 0, gc: 0 }; });
    MAGNA.S.matches.forEach(function (m) { if (m.type !== 'tournament' || m.cid !== c.id || !m.group || m.status !== 'finished') return; var a = r[m.home], b = r[m.away]; if (!a || !b) return;
      a.pj++; b.pj++; a.gf += m.hs; a.gc += m.as; b.gf += m.as; b.gc += m.hs; (m.hs > m.as ? a : b).pts += 3; if (c.format === 'champions') (m.hs > m.as ? b : a).pts += 1; });
    return Object.keys(r).map(function (k) { r[k].dg = r[k].gf - r[k].gc; return r[k]; }).sort(function (x, y) { return y.pts - x.pts || y.dg - x.dg || y.gf - x.gf || x.n.localeCompare(y.n, 'es'); }).map(function (x, i) { x.pos = i + 1; return x; }); }
  function zoneOf(c) { var L = zLim(c), z = {}; leagueTable(c).forEach(function (x) { z[x.id] = x.pos <= L.d ? 1 : x.pos <= L.d + L.p ? 2 : 3; }); return z; }
  // picks: [{k:'match'|'champion'|'zone', r, p}] → { pts, hits, tries }
  function score(c, picks) { var pts = 0, hits = 0, tries = 0, ZF = null;
    (picks || []).forEach(function (x) {
      if (x.k === 'zone') { if (!zoneDone(c)) return; ZF = ZF || zoneOf(c); tries++; if (ZF[x.r] === x.p) { pts += ZP[x.p] || 0; hits++; } return; }
      if (x.k === 'champion') { if (c.state && c.state.phase === 'done') { tries++; if (c.state.champion === x.p) { pts += CHAMP; hits++; } } return; }
      if (x.k === 'ko') { var r0 = koResult(c, Math.floor(x.r / 100000), x.r % 100000); if (r0 == null) return; tries++; if (r0) { pts += koPts(Math.floor(x.r / 100000)); hits++; } return; }
      if (x.k === 'tie') { var t = tieAt(c, x.r); if (!t || t.win == null) return; tries++; if (t.win === x.p) { pts += roundPts(t.round); hits++; } return; }
      var m = MAGNA.by(MAGNA.S.matches, x.r), w = m && winner(m); if (!w) return; tries++; if (w === x.p) { pts += roundPts(m.round); hits++; } });
    return { pts: pts, hits: hits, tries: tries }; }
  // llave completa (eliminatoria a ida y vuelta): ref = tamaño de la ronda*100 + número de llave
  function isBracket(c) { return !!(c && c.format === 'knockout' && c.legs === 2 && MAGNA.koTies); }
  function bracket(c) { var R = isBracket(c) ? (MAGNA.koTies(c) || []) : [], n = 0; R.forEach(function (r) { var sz = r.ties.length * 2; r.size = sz; r.ties.forEach(function (t, i) { t.ref = sz * 100 + i; t.round = r.round; t.i = i; }); }); return R; }
  function tieAt(c, ref) { var B = bracket(c), sz = Math.floor(ref / 100), i = ref % 100, r = B.filter(function (x) { return x.size === sz; })[0]; return r ? r.ties[i] : null; }
  // ---- Champions: el cuadro completo se predice en cualquier momento (también en la fase de liga) ----
  // elección 'ko': ref = ronda * 100000 + equipo («este equipo pasa esta ronda»); ronda 1 = play-off, 2/4/8/16… = tamaño de la ronda
  function isChamp(c) { return !!(c && c.format === 'champions'); }
  function koRName(code) { return code === 1 ? 'Play-off' : MAGNA.koName(code); }
  function koPts(code) { return code === 1 ? 1 : roundPts(MAGNA.koName(code)); }
  function koRank(code) { return code === 1 ? 0 : 8 - Math.log2(code); }
  function rmatches(c, code) { var nm = koRName(code); return MAGNA.S.matches.filter(function (m) { return m.type === 'tournament' && m.cid === c.id && !m.group && m.status !== 'cancelled' && String(m.round || '').split(' · ')[0] === nm; }).sort(function (a, b) { return a.id - b.id; }); }
  function koLocked(c, code) { if (c.status === 'done' || c.status === 'finished' || (c.state && c.state.phase === 'done')) return true; return rmatches(c, code).some(locked); }
  function qualified(c) { var st = c.state || {}; if (!st.direct) return null; var q = {}; st.direct.forEach(function (t) { q[t] = 'd'; }); (st.pairs || []).forEach(function (p) { q[p[0]] = q[p[1]] = 'p'; }); return q; }
  // true = acertó, false = falló, null = todavía no se sabe
  function koResult(c, code, team) { var won = false, lostAt = null, Q = qualified(c);
    MAGNA.S.matches.forEach(function (m) { if (m.type !== 'tournament' || m.cid !== c.id || m.group || m.status !== 'finished') return; var w = winner(m); if (w == null || (m.home !== team && m.away !== team)) return;
      var nm = String(m.round || '').split(' · ')[0], cd = nm === 'Play-off' ? 1 : null; if (cd == null) for (var s = 2; s <= 64; s *= 2) if (MAGNA.koName(s) === nm) cd = s; if (cd == null) return;
      if (cd === code && w === team) won = true; if (w !== team && (lostAt == null || koRank(cd) < koRank(lostAt))) lostAt = cd; });
    if (won) return true; if (lostAt != null && koRank(lostAt) <= koRank(code)) return false;
    if (Q) { if (!Q[team]) return false; if (code === 1 && Q[team] === 'd') return null; }
    if (c.state && c.state.phase === 'done') return false; return null; }
  // arma el cuadro: lo real cuando ya se sabe, y si no, lo que el usuario fue eligiendo (pk(code, a, b) → equipo elegido o null)
  function champTree(c, pk) { var L = zLim(c), st = c.state || {}, R = [], prov = !st.direct, direct, pairs;
    if (st.direct) { direct = st.direct.slice(); pairs = (st.pairs || []).map(function (p) { return p.slice(); }); }
    else { var T = leagueTable(c).map(function (x) { return x.id; }); direct = T.slice(0, L.d); var pl = T.slice(L.d, L.d + L.p); pairs = []; for (var j = 0; j < Math.floor(pl.length / 2); j++) pairs.push([pl[j], pl[pl.length - 1 - j]]); }
    function slot(code, a, b, m) { var w = m ? winner(m) : null, p = pk(code, a, b); return { code: code, a: a, b: b, m: m || null, win: w, pick: p, adv: w != null ? w : p }; }
    var adv = [];
    if (pairs.length) { var rm = rmatches(c, 1), S0 = pairs.map(function (p) { var m = rm.filter(function (x) { return (x.home === p[0] && x.away === p[1]) || (x.home === p[1] && x.away === p[0]); })[0]; return slot(1, p[0], p[1], m); });
      R.push({ code: 1, name: 'Play-off', slots: S0, prov: prov }); adv = S0.map(function (s) { return s.adv; }); }
    var alive = direct.concat(adv), size = 1; while (size < alive.length) size *= 2;
    for (var guard = 0; size >= 2 && guard < 7; guard++) { var byes = alive.slice(0, size - alive.length), rest = alive.slice(size - alive.length), real = rmatches(c, size), SL = [];
      if (real.length) SL = real.map(function (m) { return slot(size, m.home, m.away, m); });
      else for (var i = 0; i < rest.length / 2; i++) SL.push(slot(size, rest[i], rest[rest.length - 1 - i], null));
      R.push({ code: size, name: MAGNA.koName(size), slots: SL, prov: prov && !real.length }); alive = byes.concat(SL.map(function (s) { return s.adv; })); size = size / 2; }
    return R; }
  function tours() { return (MAGNA.S.tournaments || []).filter(function (c) { return c.status !== 'draft' && c.teamIds && c.teamIds.length >= 4; })
    .sort(function (a, b) { return (a.status === 'active' ? 0 : 1) - (b.status === 'active' ? 0 : 1) || ((b.format === 'champions') - (a.format === 'champions')) || b.id - a.id; }); }
  return { isChamp: isChamp, champTree: champTree, koLocked: koLocked, koPts: koPts, koResult: koResult, isBracket: isBracket, bracket: bracket, tieAt: tieAt, roundPts: roundPts, koMatches: koMatches, winner: winner, locked: locked, champOpen: champOpen, score: score, tours: tours, CHAMP: CHAMP, ZP: ZP, zLim: zLim, hasLeague: hasLeague, zoneOpen: zoneOpen, zoneDone: zoneDone, leagueTable: leagueTable, zoneOf: zoneOf };
})();

(function () {
  if (!document.getElementById('pd')) return;
  var h = M.h, root = document.getElementById('pd'), P = window.PRED, me = null, mine = {}, board = null, cur = null, busy = {}, loadedFor = null, sent = null, out = null;
  function sb() { return window.MAGNA_SB ? window.MAGNA_SB() : Promise.reject(new Error('Sin conexión')); }
  function toast(t, bad) { var x = h('div', null, t); x.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:90;background:#131833;border:1px solid ' + (bad ? 'var(--red)' : 'var(--green)') + ';color:var(--fg);padding:12px 18px;border-radius:14px;font:600 14px Archivo,sans-serif;max-width:calc(100vw - 24px)'; document.body.appendChild(x); setTimeout(function () { x.remove(); }, 3200); }
  function key(k, r) { return k + ':' + (r || 0); }
  function myPicks() { return Object.keys(mine).map(function (k) { var a = k.split(':'); return { k: a[0], r: Number(a[1]), p: mine[k] }; }); }
  function tmBtn(tid, cls) { var b = h('button', 'pd-tm' + (cls ? ' ' + cls : '')); b.type = 'button'; b.appendChild(M.crest(tid, MAGNA.teamName(tid), 28)); b.appendChild(h('span', null, MAGNA.teamName(tid))); return b; }
  function qsTour() { var m = /[?&]t=(\d+)/.exec(location.search); return m ? Number(m[1]) : null; }

  function save(kind, ref, pick, label) {
    if (!me) { toast('Entra con tu cuenta para jugar', true); return; } if (sent) { toast('Ya enviaste tu predicción: no se puede cambiar', true); return; }
    var k = key(kind, ref); if (busy[k]) return; busy[k] = 1; var old = mine[k]; if (pick === 0) delete mine[k]; else mine[k] = pick; render();
    sb().then(function (c) { return c.rpc('pred_save', { p_tour: cur.id, p_kind: kind, p_ref: ref || 0, p_pick: pick }); }).then(function (r) { delete busy[k]; if (r && r.error) throw r.error; toast(kind === 'champion' ? '🏆 Tu campeón: ' + label : kind === 'zone' ? label : '✔ Elegiste a ' + label); },
      function (e) { delete busy[k]; if (old == null) delete mine[k]; else mine[k] = old; render(); toast((e && e.message) || 'No se pudo guardar', true); })
      .catch(function (e) { delete busy[k]; if (old == null) delete mine[k]; else mine[k] = old; render(); toast((e && e.message) || 'No se pudo guardar', true); });
  }
  function load() { if (!cur) return; var id = cur.id; loadedFor = id;
    sb().then(function (c) { return Promise.all([me ? c.rpc('pred_mine', { p_tour: id }) : Promise.resolve({ data: [] }), c.rpc('pred_board', { p_tour: id }), me ? c.rpc('pred_status', { p_tour: id }) : Promise.resolve({ data: null })]); }).then(function (r) { if (loadedFor !== id) return; sent = (r[2] && !r[2].error && r[2].data) || null;
      mine = {}; ((r[0] && r[0].data) || []).forEach(function (x) { mine[key(x.kind, x.ref)] = x.pick; }); board = (r[1] && !r[1].error && r[1].data) || []; render(); }, function () { board = []; render(); }); }

  function render() {
    var L = P.tours(); root.innerHTML = '';
    if (!L.length) { root.appendChild(hero(null)); root.appendChild(h('div', 'pd-emp', 'Todavía no hay torneos con eliminatoria. Cuando empiece la próxima Champions podrás jugar aquí.')); return; }
    if (!cur || !MAGNA.by(L, cur.id)) { var q = qsTour(); cur = (q && MAGNA.by(L, q)) || L[0]; } else cur = MAGNA.by(L, cur.id);
    if (loadedFor !== cur.id) { board = null; load(); }
    root.appendChild(hero(cur));
    if (L.length > 1) { var tb = h('div', 'pd-tabs'); L.slice(0, 6).forEach(function (c) { var b = h('button', c.id === cur.id ? 'on' : null, c.name); b.type = 'button'; b.onclick = function () { cur = c; mine = {}; sent = null; askSend = false; history.replaceState(null, '', '?t=' + c.id); render(); }; tb.appendChild(b); }); root.appendChild(tb); }
    var rl = h('div', 'pd-rules'); (P.hasLeague(cur) ? [['Pasa directo', P.ZP[1]], ['Va al play-off', P.ZP[2]]] : []).concat([['Campeón', P.CHAMP], ['Play-off', 1], ['Octavos', 2], ['Cuartos', 3], ['Semis', 4], ['Final', 6]]).forEach(function (x) { var s = h('span'); s.appendChild(document.createTextNode(x[0] + ' ')); s.appendChild(h('b', null, '+' + x[1])); rl.appendChild(s); }); root.appendChild(rl);
    if (!me) { var lg = h('div', 'pd-login'); lg.appendChild(h('span', null, '🔒 Entra con tu cuenta para guardar tus predicciones y competir por premios en Bits.')); var a = h('a', null, 'Entrar'); a.href = 'cuenta.html'; lg.appendChild(a); root.appendChild(lg); }
    root.classList.toggle('pd-sent', !!sent); var grid = h('div', 'pd-grid'), mc = h('div', 'pd-main'), sc = h('div', 'pd-side'); grid.appendChild(mc); grid.appendChild(sc); root.appendChild(grid); out = mc;
    if (P.hasLeague(cur)) zones(); if (P.isChamp(cur)) champView(); else if (P.isBracket(cur)) bracketView(); else { champion(); rounds(); }
    sc.appendChild(boleto()); var pr0 = progress(); if (!sent && pr0.tot) { var fb = h('a', 'pd-fab'); fb.href = '#pd-bol'; fb.appendChild(h('span', null, '🎟️ Tu boleto')); fb.appendChild(h('b', null, pr0.done + '/' + pr0.tot)); root.appendChild(fb); }
    out = root; table();
  }
  function hero(c) { var s = h('section', 'pd-h'), l = h('div'); l.appendChild(h('div', 'ey', 'Juega gratis · ' + (c ? c.name : 'Magna Sports'))); l.appendChild(h('h1', 'x', 'Predicción de la llave'));
    l.appendChild(h('p', null, (c && P.hasLeague(c) ? 'Adivina quién pasa directo y quién va al play-off, elige' : 'Elige') + ' a tu campeón y al ganador de cada cruce antes de que empiece. Suma puntos con cada acierto y pelea por los premios en Bits.')); s.appendChild(l);
    if (c) { var sc = h('div', 'pd-sc'), r = P.score(c, myPicks()); sc.appendChild(h('b', null, String(r.pts))); sc.appendChild(h('small', null, me ? 'Tus puntos' : 'Puntos'));
      var pos = rankOf(); sc.appendChild(h('em', null, me ? (pos ? '#' + pos + ' de ' + board.length : Object.keys(mine).length ? 'Ya estás jugando' : 'Aún no juegas') : 'Entra para jugar')); s.appendChild(sc); }
    return s; }
  function ranked() { if (!board) return []; var myName = me && me.display_name; return board.map(function (x) { var r = P.score(cur, x.picks); return { n: x.display_name, pid: x.player_id, pts: r.pts, hits: r.hits, tot: x.total, me: !!(me && ((me.player_id && x.player_id === me.player_id) || (!me.player_id && x.display_name === myName))) }; })
    .sort(function (a, b) { return b.pts - a.pts || b.hits - a.hits || a.n.localeCompare(b.n); }); }
  function rankOf() { var R = ranked(), i = -1; R.forEach(function (x, k) { if (x.me && i < 0) i = k; }); return i >= 0 ? i + 1 : null; }

  function champion() { var c = cur, open = P.champOpen(c), pick = mine[key('champion')], s = h('section', 'pd-s pd-paper'), t = h('h2', 'x', '🏆 Tu campeón');
    t.appendChild(h('span', 'pd-tag' + (open ? '' : ' cl'), open ? 'Abierta' : 'Cerrada')); s.appendChild(t);
    var done = c.state && c.state.phase === 'done';
    s.appendChild(h('p', null, open ? 'Vale ' + P.CHAMP + ' puntos. Puedes cambiarlo hasta que empiece la eliminatoria.' : done ? 'Campeón: ' + MAGNA.teamName(c.state.champion) + (pick != null ? (pick === c.state.champion ? ' · ¡Acertaste! +' + P.CHAMP : ' · Esta vez no') : '') : 'La eliminatoria ya empezó. ' + (pick != null ? 'Tu elección: ' + MAGNA.teamName(pick) + '.' : 'No elegiste campeón.')));
    var g = h('div', 'pd-ch'); c.teamIds.slice().sort(function (a, b) { return MAGNA.teamName(a).localeCompare(MAGNA.teamName(b)); }).forEach(function (tid) {
      var on = pick === tid, cls = on ? 'on' : ''; if (done && on) cls += tid === c.state.champion ? ' ok' : ' ko'; var b = tmBtn(tid, cls); b.disabled = !open || !me; b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (open && me) b.onclick = function () { if (mine[key('champion')] !== tid) save('champion', 0, tid, MAGNA.teamName(tid)); }; if (!open && !on) b.style.display = pick != null ? 'none' : ''; g.appendChild(b); });
    s.appendChild(g); out.appendChild(s); }

  function zones() { var c = cur, open = P.zoneOpen(c), done = P.zoneDone(c), L = P.zLim(c), T = P.leagueTable(c), ZF = done ? P.zoneOf(c) : null, s = h('section', 'pd-s pd-z pd-paper');
    var t = h('h2', 'x', '📋 Fase de liga: ¿quién clasifica?'); t.appendChild(h('span', 'pd-tag' + (open ? '' : ' cl'), open ? 'Abierta' : 'Cerrada')); s.appendChild(t);
    var cnt = { 1: 0, 2: 0 }; c.teamIds.forEach(function (tid) { var v = mine[key('zone', tid)]; if (v) cnt[v]++; });
    s.appendChild(h('p', null, open ? 'Marca a los ' + L.d + ' que crees que pasan directo (+' + P.ZP[1] + ' c/u) y a los ' + L.p + ' que van al play-off (+' + P.ZP[2] + ' c/u). Los que no marques son tus eliminados. Puedes cambiarlo hasta que la administración cierre la predicción o termine la fase de liga.'
      : done ? 'La fase de liga terminó. Así te fue:' : 'La predicción ya cerró. Los puntos llegan cuando termine la fase de liga.'));
    var bar = h('div', 'pd-zb'); [[1, 'Directo', L.d], [2, 'Play-off', L.p]].forEach(function (x) { var b = h('div', 'pd-zc z' + x[0] + (cnt[x[0]] >= x[2] ? ' full' : '')); b.appendChild(h('b', null, cnt[x[0]] + '/' + x[2])); b.appendChild(h('small', null, x[1])); var pr = h('i'); pr.style.width = (x[2] ? Math.min(100, cnt[x[0]] / x[2] * 100) : 0) + '%'; b.appendChild(pr); bar.appendChild(b); });
    if (open && me) { var cp = h('button', 'pd-cp', '🪄 Copiar la tabla actual'); cp.type = 'button'; cp.title = 'Marca a los equipos según cómo van ahora en la tabla'; cp.onclick = function () { copyTable(T, L); }; bar.appendChild(cp); }
    s.appendChild(bar);
    // tabla de cada grupo de la fase, para decidir con datos
    var G = (c.groups && c.groups.length ? c.groups : [{ name: '', teamIds: c.teamIds }]);
    function gtab(g) { var r = {}; g.teamIds.forEach(function (t) { r[t] = { id: t, n: MAGNA.teamName(t), pj: 0, g: 0, p: 0, gf: 0, gc: 0, pts: 0, f: [] }; });
      MAGNA.S.matches.filter(function (m) { return m.type === 'tournament' && m.cid === c.id && m.group != null && (!g.name || String(m.group) === String(g.name)) && m.status === 'finished'; })
        .sort(function (x, y) { return String(x.at || '').localeCompare(String(y.at || '')); }).forEach(function (m) { var A = r[m.home], B = r[m.away]; if (!A || !B) return;
          A.pj++; B.pj++; A.gf += m.hs; A.gc += m.as; B.gf += m.as; B.gc += m.hs; var hw = m.hs > m.as; (hw ? A : B).g++; (hw ? B : A).p++; (hw ? A : B).pts += 3; if (c.format === 'champions') (hw ? B : A).pts += 1; A.f.push(hw ? 'V' : 'D'); B.f.push(hw ? 'D' : 'V'); });
      return Object.keys(r).map(function (k) { r[k].dg = r[k].gf - r[k].gc; return r[k]; }).sort(function (x, y) { return y.pts - x.pts || y.dg - x.dg || y.gf - x.gf || x.n.localeCompare(y.n, 'es'); }); }
    var gw = h('div', 'pd-gw');
    G.forEach(function (g) { var box = h('div', 'pd-gb'); box.appendChild(h('div', 'pd-gh', g.name ? 'GRUPO ' + String(g.name).toUpperCase() : 'FASE DE LIGA'));
      var hdr = h('div', 'pd-gr pd-gcol'); ['#', 'Equipo', 'PJ', 'G', 'P', 'DG', 'PTS', 'Racha', 'Tu predicción'].forEach(function (t) { hdr.appendChild(h('span', null, t)); }); box.appendChild(hdr);
      gtab(g).forEach(function (x, i) { var tid = x.id, v = mine[key('zone', tid)] || 0, real = ZF && ZF[tid], r = h('div', 'pd-gr' + (v ? ' z' + v : ''));
        r.appendChild(h('span', 'pd-gp', String(i + 1))); var tm = h('span', 'pd-gt'); tm.appendChild(M.crest(tid, x.n, 26)); tm.appendChild(h('b', null, x.n)); r.appendChild(tm);
        [x.pj, x.g, x.p, (x.dg > 0 ? '+' : '') + x.dg].forEach(function (val) { r.appendChild(h('span', 'pd-gn', String(val))); }); r.appendChild(h('span', 'pd-gn pts', String(x.pts)));
        var fm = h('span', 'pd-gf'); x.f.slice(-4).forEach(function (q) { fm.appendChild(h('i', q === 'V' ? 'w' : 'l', q)); }); if (!x.f.length) fm.appendChild(h('small', null, '—')); r.appendChild(fm);
        var sg = h('div', 'pd-zs'); [[1, 'Directo'], [2, 'Play-off']].forEach(function (o) { var on = v === o[0], b = h('button', on ? 'on' : null, o[1]); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false');
          var full = !on && cnt[o[0]] >= (o[0] === 1 ? L.d : L.p); b.disabled = !open || !me || full; if (full && open) b.title = 'Ya llenaste estos cupos: quita a otro equipo primero';
          if (open && me) b.onclick = function () { save('zone', tid, on ? 0 : o[0], on ? x.n + ': eliminado en tu predicción' : '✔ ' + x.n + ' → ' + o[1]); }; sg.appendChild(b); });
        if (real) { var mp = v || 3, ok = mp === real; sg.appendChild(h('em', 'pd-zres ' + (ok ? 'ok' : 'ko'), ok ? (v ? '✔ +' + P.ZP[v] : '✔ Fuera') : '✘ ' + ['', 'Directo', 'Play-off', 'Fuera'][real])); }
        r.appendChild(sg); box.appendChild(r); });
      gw.appendChild(box); });
    s.appendChild(gw);
    out.appendChild(s); }
  function copyTable(T, L) { if (sent) return toast('Ya enviaste tu predicción: no se puede cambiar', true); var steps = [], fill = [];
    T.forEach(function (x) { var w = x.pos <= L.d ? 1 : x.pos <= L.d + L.p ? 2 : 0, cu = mine[key('zone', x.id)] || 0; if (cu === w) return; if (cu) steps.push([x.id, 0]); if (w) fill.push([x.id, w]); });
    steps = steps.concat(fill); if (!steps.length) return toast('Tu predicción ya es igual a la tabla actual');
    toast('Copiando la tabla…'); sb().then(function (c) { return steps.reduce(function (pr, st) { return pr.then(function () { return c.rpc('pred_save', { p_tour: cur.id, p_kind: 'zone', p_ref: st[0], p_pick: st[1] }).then(function (r) { if (r && r.error) throw r.error; if (st[1]) mine[key('zone', st[0])] = st[1]; else delete mine[key('zone', st[0])]; }); }); }, Promise.resolve()); })
      .then(function () { render(); toast('🪄 Listo: tu predicción copia la tabla actual. Ajusta lo que quieras.'); }, function (e) { load(); toast((e && e.message) || 'No se pudo copiar', true); }); }
  function rounds() { var s = h('section', 'pd-s pd-paper'); s.appendChild(h('h2', 'x', '⚔️ Cruces')); var K = P.koMatches(cur);
    if (!K.length) { s.appendChild(h('p', null, 'Elige el ganador de cada cruce antes de que empiece.')); s.appendChild(h('div', 'pd-emp', 'La eliminatoria todavía no está armada. Cuando se definan los cruces aparecerán aquí para que elijas. Mientras tanto, ¡elige a tu campeón!')); out.appendChild(s); return; }
    s.appendChild(h('p', null, 'Toca el equipo que crees que gana: queda marcado como tu ELECCIÓN. Cada cruce se cierra cuando empieza el partido.'));
    var by = {}; K.forEach(function (m) { var r = m.round || 'Eliminatoria'; (by[r] = by[r] || []).push(m); });
    function short(n) { n = String(n || ''); var w = n.trim().split(/\s+/); return w.length > 1 ? w.map(function (x) { return x[0]; }).join('').slice(0, 4).toUpperCase() : n.slice(0, 5).toUpperCase(); }
    Object.keys(by).forEach(function (r) { var rd = h('div', 'pd-rd'), hh = h('h3', 'pd-rt', r.toUpperCase()); hh.appendChild(h('small', null, '+' + P.roundPts(r) + ' pts por acierto')); rd.appendChild(hh); var xs = h('div', 'pd-xs');
      by[r].forEach(function (m, mi) { var lk = P.locked(m), w = P.winner(m), pick = mine[key('match', m.id)], x = h('div', 'pd-x2' + (lk ? ' lk' : '') + (pick != null ? ' has' : ''));
        x.style.setProperty('--i', mi);
        var hd = h('div', 'pd-xh'); hd.appendChild(h('b', null, r)); x.appendChild(hd);
        var two = h('div', 'pd-two');
        [m.home, m.away].forEach(function (tid, i) { var on = pick === tid, nm = MAGNA.teamName(tid), b = h('button', 'pd-sd ' + (i ? 'a' : 'h') + (on ? ' on' : '') + (pick != null && !on ? ' off' : '') + (w && on ? (w === tid ? ' ok' : ' ko') : '') + (w === tid ? ' win' : ''));
          b.type = 'button'; b.disabled = lk || !me; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', 'Elegir a ' + nm);
          var cw = h('span', 'pd-cw'); cw.appendChild(M.crest(tid, nm, 96)); b.appendChild(cw);
          b.appendChild(h('span', 'pd-nm', nm.length > 9 ? short(nm) : nm.toUpperCase())); b.title = nm;
          b.appendChild(h('span', 'pd-el', w && on ? (w === tid ? '✔ ACIERTO' : '✘ FALLASTE') : 'ELECCIÓN'));
          if (!lk && me) b.onclick = function () { if (mine[key('match', m.id)] !== tid) save('match', m.id, tid, nm); };
          two.appendChild(b); });
        x.appendChild(two);
        if (w && pick != null) x.appendChild(h('div', 'pd-res ' + (w === pick ? 'ok' : 'ko'), w === pick ? '✔ Acertaste · +' + P.roundPts(m.round) + ' pts' : '✘ Ganó ' + MAGNA.teamName(w)));
        else if (lk && pick == null && me) x.appendChild(h('div', 'pd-res', 'No elegiste en este cruce'));
        else if (!lk && pick == null) x.appendChild(h('div', 'pd-res hint', me ? '👆 Toca un equipo para elegir' : '🔒 Entra para elegir'));
        var wr = h('div', 'pd-xwr'); wr.appendChild(x); wr.appendChild(h('div', 'pd-inf', (m.status === 'finished' ? 'Final · ' + m.hs + '-' + m.as : m.status === 'live' ? '● En juego' : m.at ? M.fdt(m.at) : 'Sin fecha') + ' · ' + (lk ? '🔒 Cerrado' : '✏️ Abierto')));
        xs.appendChild(wr); }); rd.appendChild(xs); s.appendChild(rd); });
    out.appendChild(s); }

  // ---------- llave completa: lo que eliges en una ronda pasa a la siguiente con su rival ----------
  function bracketView() { var c = cur, B = P.bracket(c), s = h('section', 'pd-s pd-paper'); s.appendChild(h('h2', 'x', '⚔️ Arma tu llave'));
    if (!B.length || !B[0].ties.some(function (t) { return t.a != null; })) { s.appendChild(h('p', null, 'Elige quién pasa en cada llave y tu elección avanza a la siguiente ronda.')); s.appendChild(h('div', 'pd-emp', 'La administración todavía no arma las llaves. Cuando estén listas podrás predecir todo el cuadro hasta la final.')); out.appendChild(s); return; }
    s.appendChild(h('p', null, 'Toca el equipo que crees que pasa en cada llave (ida y vuelta). Tu ELECCIÓN avanza sola a la siguiente ronda contra el rival que elegiste en la otra llave, hasta la final. Cada llave se cierra cuando empieza su partido de ida.'));
    var prev = null;
    B.forEach(function (r, ri) { var rd = h('div', 'pd-rd'), hh = h('h3', 'pd-rt', r.round.toUpperCase()); hh.appendChild(h('small', null, '+' + P.roundPts(r.round) + ' pts por acierto')); rd.appendChild(hh); var xs = h('div', 'pd-xs');
      r.ties.forEach(function (t, i) {
        var feed = prev ? [prev[2 * i], prev[2 * i + 1]] : [null, null];
        // equipos de la llave: los reales si ya se saben; si no, los que tú hiciste pasar en las llaves anteriores
        var tm = [t.a, t.b].map(function (real, k) { if (real != null) return { id: real, real: true }; var f = feed[k], pk = f && mine[key('tie', f.ref)]; return pk != null ? { id: pk, real: false } : null; });
        t.shown = tm;
        var lk = !!(t.ida && P.locked(t.ida)) || (c.state && c.state.phase === 'done'), pick = mine[key('tie', t.ref)], w = t.win;
        var valid = pick != null && tm.some(function (x) { return x && x.id === pick; });
        var x = h('div', 'pd-x2' + (lk ? ' lk' : '') + (valid ? ' has' : '')); var hd = h('div', 'pd-xh'); hd.appendChild(h('b', null, r.round)); x.appendChild(hd);
        var two = h('div', 'pd-two');
        tm.forEach(function (T, k) { var b = h('button', 'pd-sd ' + (k ? 'a' : 'h')); b.type = 'button';
          if (!T) { b.className += ' tbd'; b.disabled = true; b.appendChild(h('span', 'pd-cw', '?')); b.appendChild(h('span', 'pd-nm', 'POR DEFINIR')); b.appendChild(h('span', 'pd-el', 'ELECCIÓN')); two.appendChild(b); return; }
          var nm = MAGNA.teamName(T.id), on = valid && pick === T.id;
          if (on) b.className += ' on'; else if (valid) b.className += ' off'; if (w != null && on) b.className += w === T.id ? ' ok' : ' ko'; if (w === T.id) b.className += ' win'; if (!T.real) b.className += ' guess';
          b.disabled = lk || !me || !tm[0] || !tm[1]; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = nm + (T.real ? '' : ' (según tu predicción)');
          var cw = h('span', 'pd-cw'); cw.appendChild(M.crest(T.id, nm, 96)); b.appendChild(cw); b.appendChild(h('span', 'pd-nm', nm.toUpperCase()));
          if (!T.real) b.appendChild(h('span', 'pd-gs', 'TU PREDICCIÓN'));
          b.appendChild(h('span', 'pd-el', w != null && on ? (w === T.id ? '✔ ACIERTO' : '✘ FALLASTE') : 'ELECCIÓN'));
          if (!b.disabled) b.onclick = function () { if (mine[key('tie', t.ref)] !== T.id) pickTie(B, ri, i, T.id, nm); };
          two.appendChild(b); });
        x.appendChild(two);
        if (w != null && pick != null) x.appendChild(h('div', 'pd-res ' + (w === pick ? 'ok' : 'ko'), w === pick ? '✔ Acertaste · +' + P.roundPts(r.round) + ' pts' : '✘ Pasó ' + MAGNA.teamName(w)));
        else if (pick != null && !valid) x.appendChild(h('div', 'pd-res ko', '✘ Tu equipo ya no está en esta llave'));
        else if (!tm[0] || !tm[1]) x.appendChild(h('div', 'pd-res', 'Elige primero en las llaves anteriores'));
        else if (lk && pick == null && me) x.appendChild(h('div', 'pd-res', 'No elegiste en esta llave'));
        else if (!lk && pick == null) x.appendChild(h('div', 'pd-res hint', me ? '👆 Toca quién pasa' : '🔒 Entra para elegir'));
        var inf = []; if (t.ida) inf.push('Ida ' + (t.ida.status === 'finished' ? t.ida.hs + '-' + t.ida.as : t.ida.at ? M.fdt(t.ida.at) : 'sin fecha')); if (t.vta) inf.push('Vuelta ' + (t.vta.status === 'finished' ? t.vta.hs + '-' + t.vta.as : t.vta.at ? M.fdt(t.vta.at) : 'sin fecha'));
        if (t.ida && t.ida.status === 'finished' && t.vta && t.vta.status === 'finished') inf.push('Global ' + t.ga + '-' + t.gb); if (!inf.length) inf.push('Llave ' + (i + 1)); inf.push(lk ? '🔒 Cerrada' : '✏️ Abierta');
        var wr = h('div', 'pd-xwr'); wr.style.animationDelay = i * 80 + 'ms'; wr.appendChild(x); wr.appendChild(h('div', 'pd-inf', inf.join(' · '))); xs.appendChild(wr); });
      rd.appendChild(xs); s.appendChild(rd); prev = r.ties; });
    // el cuadro dibujado con tus elecciones
    var TRw = B.map(function (r) { return { name: r.round, pts: P.roundPts(r.round), lk: r.ties.every(function (t) { return !!(t.ida && P.locked(t.ida)); }), slots: r.ties.map(function (t) { var sh = t.shown || [null, null], pk = mine[key('tie', t.ref)]; return { a: sh[0] && sh[0].id, b: sh[1] && sh[1].id, ta: sh[0] && sh[0].real, tb: sh[1] && sh[1].real, pick: sh.some(function (x) { return x && x.id === pk; }) ? pk : null, win: t.win }; }) }; });
    var fin0 = B[B.length - 1].ties[0], tv = treeView(TRw, [], function (ri, si, team) { pickTie(B, ri, si, team, MAGNA.teamName(team)); }, fin0 && mine[key('tie', fin0.ref)]); s.insertBefore(tv, s.children[2] || null);
    // tu campeón = quien hiciste ganar la final
    var fin = B[B.length - 1].ties[0], ch = fin && mine[key('tie', fin.ref)], cb = h('div', 'pd-champ'); cb.appendChild(h('small', null, '🏆 TU CAMPEÓN'));
    if (ch != null) { cb.appendChild(M.crest(ch, MAGNA.teamName(ch), 84)); cb.appendChild(h('b', null, MAGNA.teamName(ch).toUpperCase())); } else cb.appendChild(h('b', null, 'COMPLETA LA LLAVE HASTA LA FINAL'));
    s.appendChild(cb); out.appendChild(s); }
  // elegir en una llave: si cambias de equipo, se borra en las rondas siguientes donde lo habías hecho avanzar
  function pickTie(B, ri, i, team, label) { if (!me) return toast('Entra con tu cuenta para jugar', true); if (sent) return toast('Ya enviaste tu predicción: no se puede cambiar', true);
    var steps = [[B[ri].ties[i].ref, team]], old = mine[key('tie', B[ri].ties[i].ref)];
    if (old != null) for (var r = ri + 1, j = i >> 1; r < B.length; r++, j >>= 1) { var rf = B[r].ties[j].ref; if (mine[key('tie', rf)] === old) steps.push([rf, 0]); else break; }
    steps.forEach(function (st) { if (st[1]) mine[key('tie', st[0])] = st[1]; else delete mine[key('tie', st[0])]; }); render();
    sb().then(function (c) { return steps.reduce(function (pr, st) { return pr.then(function () { return c.rpc('pred_save', { p_tour: cur.id, p_kind: 'tie', p_ref: st[0], p_pick: st[1] }).then(function (r) { if (r && r.error) throw r.error; }); }); }, Promise.resolve()); })
      .then(function () { toast('✔ ' + label + ' pasa' + (steps.length > 1 ? ' · se borró ' + (steps.length - 1 === 1 ? '1 elección' : (steps.length - 1) + ' elecciones') + ' que dependían del equipo anterior' : '')); }, function (e) { load(); toast((e && e.message) || 'No se pudo guardar', true); }); }


  // ---------- el cuadro dibujado: se va formando con cada elección ----------
  // rounds: [{name, pts, lk, slots:[{a, b, pick, win, ta, tb}]}], ord: orden de cada columna para que las parejas queden juntas
  function short(n) { n = String(n || ''); return n.length > 11 ? n.slice(0, 10) + '…' : n; }
  function treeView(rounds, ord, onPick, champ) {
    var wrap = h('div', 'pd-trw'), tr = h('div', 'pd-tree'), n0 = rounds.length ? rounds[0].slots.length : 0; tr.style.setProperty('--n', Math.max(1, n0));
    rounds.forEach(function (r, ri) { var col = h('div', 'pd-tcol'), hd = h('div', 'pd-tch'); hd.appendChild(h('b', null, r.name)); hd.appendChild(h('small', null, (r.lk ? '🔒 ' : '+' + r.pts + ' · ') + (r.lk ? 'Cerrada' : 'abierta'))); col.appendChild(hd);
      var body = h('div', 'pd-tbd'), O = ord[ri] || r.slots.map(function (_, i) { return i; }), grp = null;
      O.forEach(function (si, k) { var s = r.slots[si]; if (!s) return; if (ri < rounds.length - 1 && k % 2 === 0) { grp = h('div', 'pd-tpr'); body.appendChild(grp); } else if (ri === rounds.length - 1) { grp = h('div', 'pd-tpr one'); body.appendChild(grp); }
        var box = h('div', 'pd-tsl' + (s.pick != null ? ' has' : ''));
        [[s.a, s.ta], [s.b, s.tb]].forEach(function (x) { var tid = x[0], b = h('button', 'pd-tt'); b.type = 'button';
          if (tid == null) { b.className += ' tbd'; b.disabled = true; b.appendChild(h('i', null, '?')); b.appendChild(h('span', null, 'Por definir')); box.appendChild(b); return; }
          var on = s.pick === tid; if (on) b.className += ' on'; if (s.win != null && s.win === tid) b.className += ' win'; if (on && s.win != null) b.className += s.win === tid ? ' ok' : ' ko'; if (x[1] === false) b.className += ' guess';
          b.appendChild(M.crest(tid, MAGNA.teamName(tid), 22)); b.appendChild(h('span', null, short(MAGNA.teamName(tid)))); b.title = MAGNA.teamName(tid) + (x[1] === false ? ' (según tu predicción)' : '');
          b.disabled = !onPick || r.lk || s.a == null || s.b == null || !!sent || !me; if (!b.disabled) b.onclick = function () { onPick(ri, si, tid); }; box.appendChild(b); });
        grp.appendChild(box); });
      col.appendChild(body); tr.appendChild(col); });
    var cc = h('div', 'pd-tcol pd-tfin'), ch = h('div', 'pd-tch'); ch.appendChild(h('b', null, 'Campeón')); ch.appendChild(h('small', null, 'tu elección')); cc.appendChild(ch);
    var cb = h('div', 'pd-tbd'), cx = h('div', 'pd-tcup' + (champ != null ? ' on' : '')); cx.appendChild(h('span', 'pd-tcupi', '🏆'));
    if (champ != null) { cx.appendChild(M.crest(champ, MAGNA.teamName(champ), 54)); cx.appendChild(h('b', null, MAGNA.teamName(champ))); } else cx.appendChild(h('small', null, 'Elige hasta la final'));
    cb.appendChild(cx); cc.appendChild(cb); tr.appendChild(cc); wrap.appendChild(tr); return wrap; }
  // orden de pantalla para cuadros que se vuelven a emparejar por puesto (1º contra último…), de la final hacia atrás
  function seedOrder(R) { var ord = new Array(R.length), last = R.length - 1; if (last < 0) return ord; ord[last] = R[last].slots.map(function (_, i) { return i; });
    for (var r = last - 1; r >= 0; r--) { var m = R[r].slots.length, o = []; ord[r + 1].forEach(function (j) { o.push(j, m - 1 - j); }); ord[r] = o.filter(function (x) { return x >= 0 && x < m; }); if (o.length !== m) ord[r] = null; }
    return ord; }

  // ---------- Champions: arma todo el cuadro cuando quieras ----------
  function koKey(code, t) { return key('ko', code * 100000 + t); }
  function koTree() { return P.champTree(cur, function (code, a, b) { if (a != null && mine[koKey(code, a)]) return a; if (b != null && mine[koKey(code, b)]) return b; return null; }); }
  function champView() { var c = cur, R = koTree(), s = h('section', 'pd-s pd-paper pd-cv'); s.appendChild(h('h2', 'x', '⚔️ Arma tu cuadro'));
    var prov = R.some(function (r) { return r.prov; });
    s.appendChild(h('p', null, (prov ? 'La fase de liga sigue en juego: el cuadro sale de la tabla de hoy y se acomoda solo si cambian los puestos. ' : '') + 'Toca quién pasa en cada cruce: tu elección avanza sola a la siguiente ronda hasta la final. Cada ronda se cierra cuando empieza su primer partido.'));
    var TR = R.map(function (r) { var lk = P.koLocked(c, r.code); return { name: r.name, pts: P.koPts(r.code), lk: lk, slots: r.slots.map(function (x) { return { a: x.a, b: x.b, pick: x.pick, win: x.win, ta: !r.prov || x.m ? true : null, tb: !r.prov || x.m ? true : null }; }) }; });
    // el play-off va aparte: sus ganadores se suman a los que pasaron directo
    var po = R.length && R[0].code === 1 ? TR.shift() : null, R2 = po ? R.slice(1) : R;
    if (po) { var pw = h('div', 'pd-po'); pw.appendChild(h('b', 'pd-poh', 'Play-off · +' + po.pts + (po.lk ? ' · 🔒 Cerrado' : ''))); pw.appendChild(h('small', 'pd-pos', 'Los que ganen se suman a los que pasan directo.')); pw.appendChild(treeView([Object.assign({}, po, { name: 'Play-off' })], [null], function (ri, si, team) { pickKo(R, 0, si, team); }, null).querySelector('.pd-tcol .pd-tbd')); s.appendChild(pw); }
    var fin = R2.length ? R2[R2.length - 1].slots[0] : null, champ = fin ? fin.pick : null;
    s.appendChild(treeView(TR, seedOrder(R2), function (ri, si, team) { pickKo(R, ri + (po ? 1 : 0), si, team); }, champ));
    if (!R2.length) s.appendChild(h('div', 'pd-emp', 'Todavía no hay suficientes equipos para armar el cuadro.'));
    out.appendChild(s); }
  function pickKo(R, ri, si, team) { if (!me) return toast('Entra con tu cuenta para jugar', true); if (sent) return toast('Ya enviaste tu predicción: no se puede cambiar', true);
    var r = R[ri], s = r.slots[si], other = s.a === team ? s.b : s.a, steps = [], seen = {};
    function del(code, t) { var k = koKey(code, t); if (mine[k] && !seen[k]) { seen[k] = 1; steps.push([code * 100000 + t, 0]); } }
    if (other != null) R.slice(ri).forEach(function (x) { del(x.code, other); });
    var inRound = {}; r.slots.forEach(function (x) { if (x.a != null) inRound[x.a] = 1; if (x.b != null) inRound[x.b] = 1; });
    Object.keys(mine).forEach(function (k) { var a = k.split(':'); if (a[0] !== 'ko') return; var ref = Number(a[1]), cd = Math.floor(ref / 100000), tm = ref % 100000; if (cd === r.code && !inRound[tm]) del(cd, tm); });
    if (!mine[koKey(r.code, team)]) steps.push([r.code * 100000 + team, team]);
    var champSave = r.code === 2 && P.champOpen(cur) && mine[key('champion')] !== team;
    steps.forEach(function (st) { if (st[1]) mine[key('ko', st[0])] = st[1]; else delete mine[key('ko', st[0])]; }); if (champSave) mine[key('champion')] = team; render();
    sb().then(function (c) { return steps.reduce(function (pr, st) { return pr.then(function () { return c.rpc('pred_save', { p_tour: cur.id, p_kind: 'ko', p_ref: st[0], p_pick: st[1] }).then(function (x) { if (x && x.error) throw x.error; }); }); }, Promise.resolve())
      .then(function () { if (champSave) return c.rpc('pred_save', { p_tour: cur.id, p_kind: 'champion', p_ref: 0, p_pick: team }).then(function (x) { if (x && x.error) throw x.error; }); }); })
      .then(function () { toast('✔ ' + MAGNA.teamName(team) + ' pasa ' + (r.code === 2 ? '· ¡es tu campeón!' : 'de ' + r.name.toLowerCase())); }, function (e) { load(); toast((e && e.message) || 'No se pudo guardar', true); }); }

  // ---------- enviar: una vez enviada, ya no se puede cambiar ----------
  function progress() { var c = cur, done = 0, tot = 0;
    if (P.hasLeague(c) && P.zoneOpen(c)) { var L = P.zLim(c), n1 = 0, n2 = 0; c.teamIds.forEach(function (t) { var v = mine[key('zone', t)]; if (v === 1) n1++; if (v === 2) n2++; }); tot += L.d + L.p; done += Math.min(n1, L.d) + Math.min(n2, L.p); }
    if (P.isChamp(c)) koTree().forEach(function (r) { if (P.koLocked(c, r.code)) return; r.slots.forEach(function (s) { tot++; if (s.pick != null) done++; }); });
    else if (P.isBracket(c)) P.bracket(c).forEach(function (r) { r.ties.forEach(function (t) { var lk = !!(t.ida && P.locked(t.ida)); if (lk) return; tot++; var sh = t.shown || []; if (mine[key('tie', t.ref)] != null && sh.some(function (x) { return x && x.id === mine[key('tie', t.ref)]; })) done++; }); });
    else { if (P.champOpen(c)) { tot++; if (mine[key('champion')] != null) done++; } P.koMatches(c).forEach(function (m) { if (P.locked(m)) return; tot++; if (mine[key('match', m.id)] != null) done++; }); }
    return { done: done, tot: tot }; }
  var askSend = false;
  function sendBox() { var s = h('section', 'pd-s pd-paper pd-send');
    if (sent) { s.classList.add('ok'); s.appendChild(h('h2', 'x', '📨 Predicción enviada')); s.appendChild(h('p', null, 'La enviaste el ' + new Date(sent).toLocaleString('es', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '. Ya no se puede cambiar: ahora a esperar los resultados.')); out.appendChild(s); return; }
    var pr = progress(), full = pr.tot > 0 && pr.done >= pr.tot; s.appendChild(h('h2', 'x', '📨 Envía tu predicción'));
    if (!pr.tot) { s.classList.add('cl'); s.appendChild(h('p', null, 'Ya no quedan elecciones abiertas en este torneo: la predicción está cerrada.')); out.appendChild(s); return; }
    s.appendChild(h('p', null, full ? '¡Completa! Revísala bien: cuando la envíes ya no podrás cambiar nada.' : 'Completa todas las elecciones abiertas para poder enviarla. Cuando la envíes ya no podrás cambiarla.'));
    var bar = h('div', 'pd-pg'), fi = h('i'); fi.style.width = (pr.tot ? Math.round(pr.done / pr.tot * 100) : 0) + '%'; bar.appendChild(fi); var row = h('div', 'pd-sr'); row.appendChild(bar); row.appendChild(h('b', null, pr.done + ' / ' + pr.tot)); s.appendChild(row);
    var act = h('div', 'pd-sa');
    if (!me) { var a = h('a', 'pd-sbt', 'Entrar para jugar'); a.href = 'cuenta.html'; act.appendChild(a); }
    else if (!askSend) { var b = h('button', 'pd-sbt', 'Enviar predicción'); b.type = 'button'; b.disabled = !full; b.onclick = function () { askSend = true; render(); }; act.appendChild(b); }
    else { act.appendChild(h('span', 'pd-sq', '¿Seguro? Después ya no se puede editar.')); var no = h('button', 'pd-sbt o', 'Revisar otra vez'); no.type = 'button'; no.onclick = function () { askSend = false; render(); }; var yes = h('button', 'pd-sbt', '✔ Sí, enviar'); yes.type = 'button';
      yes.onclick = function () { yes.disabled = true; sb().then(function (c) { return c.rpc('pred_send', { p_tour: cur.id }); }).then(function (r) { if (r && r.error) throw r.error; sent = (r && r.data) || new Date().toISOString(); askSend = false; render(); toast('📨 ¡Predicción enviada!'); }, function (e) { yes.disabled = false; toast((e && e.message) || 'No se pudo enviar', true); }); };
      act.appendChild(no); act.appendChild(yes); }
    s.appendChild(act); out.appendChild(s); }
  // ---------- la quiniela: un boleto que se va imprimiendo con cada elección ----------
  var printed = {}, tearing = false;
  function bolLines() { var c = cur, TN = MAGNA.teamName, G = [];
    function grp(t) { var g = { t: t, rows: [] }; G.push(g); return g; }
    if (P.hasLeague(c)) { var d = [], pl = []; c.teamIds.forEach(function (t) { var v = mine[key('zone', t)]; if (v === 1) d.push(t); if (v === 2) pl.push(t); });
      if (d.length || pl.length) { var g1 = grp('Fase de liga'); if (d.length) g1.rows.push(['Directo', d]); if (pl.length) g1.rows.push(['Play-off', pl]); } }
    if (P.isChamp(c)) { var g2 = null; koTree().forEach(function (r) { var tt = r.slots.map(function (s) { return s.pick; }).filter(function (x) { return x != null; }); if (!tt.length) return; g2 = g2 || grp('Cuadro · pasan'); g2.rows.push([r.code === 2 ? 'Final' : r.name, tt]); }); }
    else if (P.isBracket(c)) { var g3 = null; P.bracket(c).forEach(function (r) { var tt = r.ties.map(function (t) { return mine[key('tie', t.ref)]; }).filter(function (x) { return x != null; }); if (!tt.length) return; g3 = g3 || grp('Llaves · pasan'); g3.rows.push([r.round, tt]); }); }
    else { var g4 = null; P.koMatches(c).forEach(function (m) { var p = mine[key('match', m.id)]; if (p == null) return; g4 = g4 || grp('Cruces'); g4.rows.push([TN(m.home) + ' vs ' + TN(m.away), [p]]); }); }
    return G; }
  function bolChamp() { var c = cur;
    if (P.isChamp(c)) { var R = koTree(), f = R.length ? R[R.length - 1] : null; return f && f.code === 2 && f.slots[0] ? f.slots[0].pick : null; }
    if (P.isBracket(c)) { var B = P.bracket(c), fin = B.length ? B[B.length - 1].ties[0] : null; return fin ? mine[key('tie', fin.ref)] : null; }
    return mine[key('champion')]; }
  function boleto() { var c = cur, s = h('aside', 'pd-bol' + (sent ? ' sent' : '') + (tearing ? ' tear' : '')); s.id = 'pd-bol'; var pap = h('div', 'pd-bp'), TN = MAGNA.teamName;
    var nm = me ? me.display_name : 'Invitado', num = ('000000' + ((c.id * 131 + String(nm).split('').reduce(function (a, ch) { return a + ch.charCodeAt(0); }, 0) * 7) % 999999)).slice(-6);
    var hd = h('div', 'pd-bh'); hd.appendChild(h('small', null, 'MAGNA ARENA · QUINIELA')); hd.appendChild(h('b', null, c.name)); var mt = h('div', 'pd-bm'); mt.appendChild(h('span', null, 'Boleto Nº ' + num)); mt.appendChild(h('span', null, nm)); hd.appendChild(mt); pap.appendChild(hd);
    pap.appendChild(h('div', 'pd-bcut'));
    var G = bolLines(), body = h('div', 'pd-bb'), now = {};
    if (!G.length) body.appendChild(h('p', 'pd-bemp', me ? 'Tu boleto está en blanco. Cada elección que hagas se imprime aquí.' : 'Entra con tu cuenta y cada elección se imprimirá en tu boleto.'));
    G.forEach(function (g) { body.appendChild(h('div', 'pd-bg', g.t)); g.rows.forEach(function (r) { var k = g.t + '|' + r[0] + '|' + r[1].join(','), row = h('div', 'pd-br' + (printed[k] ? '' : ' new')); now[k] = 1;
      row.appendChild(h('span', 'l', r[0])); var tv = h('span', 'v'); r[1].forEach(function (t, i) { if (i) tv.appendChild(document.createTextNode(' · ')); tv.appendChild(h('b', null, TN(t))); }); row.appendChild(tv); body.appendChild(row); }); });
    printed = now; pap.appendChild(body);
    var ch = bolChamp(), cw = h('div', 'pd-bc' + (ch != null ? ' on' : '')); cw.appendChild(h('small', null, '🏆 Tu campeón'));
    if (ch != null) { var cr = h('div', 'pd-bcr'); cr.appendChild(M.crest(ch, TN(ch), 34)); cr.appendChild(h('b', null, TN(ch))); cw.appendChild(cr); } else cw.appendChild(h('b', 'pd-bq', '¿ ? ?'));
    pap.appendChild(cw);
    var pr = progress(), bc = h('div', 'pd-bbar'), bars = '', xx = 0, sd = Number(num) + 11; for (var q = 0; q < 40; q++) { sd = (sd * 16807) % 2147483647; var w = 1 + (sd % 3); if (q % 2 === 0) bars += '<rect x="' + xx + '" y="0" width="' + w + '" height="30"/>'; xx += w + 1; }
    bc.innerHTML = '<svg viewBox="0 0 ' + xx + ' 30" preserveAspectRatio="none" aria-hidden="true">' + bars + '</svg>'; pap.appendChild(bc);
    if (sent) { var st = h('div', 'pd-stamp'); st.appendChild(h('b', null, 'ENVIADO')); st.appendChild(h('small', null, new Date(sent).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))); pap.appendChild(st); }
    s.appendChild(pap);
    // talón: progreso y enviar (se arranca al enviar)
    if (!sent || tearing) { var stb = h('div', 'pd-bst');
      if (!pr.tot) { stb.appendChild(h('p', 'pd-bx', 'La predicción de este torneo ya está cerrada.')); }
      else { var row2 = h('div', 'pd-sr'), bar = h('div', 'pd-pg'), fi = h('i'); fi.style.width = Math.round(pr.done / pr.tot * 100) + '%'; bar.appendChild(fi); row2.appendChild(bar); row2.appendChild(h('b', null, pr.done + '/' + pr.tot)); stb.appendChild(row2);
        var full = pr.done >= pr.tot, act = h('div', 'pd-sa');
        if (!me) { var a = h('a', 'pd-sbt', 'Entrar para jugar'); a.href = 'cuenta.html'; act.appendChild(a); }
        else if (!askSend) { stb.appendChild(h('p', 'pd-bx', full ? '¡Boleto completo! Revísalo: al enviarlo ya no se puede cambiar.' : 'Completa todas las elecciones abiertas para poder enviarlo.')); var b = h('button', 'pd-sbt', '📨 Enviar boleto'); b.type = 'button'; b.disabled = !full; b.onclick = function () { askSend = true; render(); }; act.appendChild(b); }
        else { stb.appendChild(h('p', 'pd-bx warn', '¿Seguro? Después ya no se puede editar.')); var no = h('button', 'pd-sbt o', 'Revisar'); no.type = 'button'; no.onclick = function () { askSend = false; render(); }; var yes = h('button', 'pd-sbt', '✔ Sí, enviar'); yes.type = 'button';
          yes.onclick = function () { yes.disabled = true; sb().then(function (cl) { return cl.rpc('pred_send', { p_tour: cur.id }); }).then(function (r) { if (r && r.error) throw r.error; sent = (r && r.data) || new Date().toISOString(); askSend = false; tearing = true; render(); toast('📨 ¡Boleto enviado!'); setTimeout(function () { tearing = false; render(); }, 1100); }, function (e) { yes.disabled = false; toast((e && e.message) || 'No se pudo enviar', true); }); };
          act.appendChild(no); act.appendChild(yes); }
        stb.appendChild(act); }
      s.appendChild(stb); }
    return s; }
  function table() { var s = h('section', 'pd-s pd-paper'); s.appendChild(h('h2', 'x', '📊 Tabla de predicciones'));
    if (board == null) { s.appendChild(M.skel(3)); out.appendChild(s); return; }
    var R = ranked(); s.appendChild(h('p', null, R.length ? R.length + (R.length === 1 ? ' persona juega' : ' personas juegan') + '. Las elecciones de los demás se ven cuando cada cruce se cierra.' : 'Nadie ha jugado todavía. ¡Sé el primero!'));
    if (R.length) { var bd = h('div', 'pd-bd'); R.slice(0, 50).forEach(function (x, i) { var r = h('div', 'pd-row' + (x.me ? ' me' : '')); r.appendChild(h('span', 'ps', String(i + 1))); var nm = h('div', 'nm'); if (x.pid) nm.appendChild(M.pn(x.n, x.pid)); else nm.appendChild(document.createTextNode(x.n)); nm.appendChild(h('small', null, x.hits + (x.hits === 1 ? ' acierto' : ' aciertos') + (x.me ? ' · Tú' : ''))); r.appendChild(nm); r.appendChild(h('span', 'pt', String(x.pts))); bd.appendChild(r); }); s.appendChild(bd); }
    out.appendChild(s); }

  window.addEventListener('magna:update', function () { render(); });
  function boot() { render(); if (window.ACCOUNTS) ACCOUNTS.me().then(function (a) { me = a || null; loadedFor = null; render(); }, function () {}); }
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
})();
