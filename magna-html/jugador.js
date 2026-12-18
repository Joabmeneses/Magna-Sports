'use strict';
// Perfil público de un jugador: cosméticos, estadísticas, vitrina, insignias, inventario y últimos partidos.
// Sin ?id= muestra el directorio de jugadores con buscador.
(function () {
  var h = M.h, root = document.getElementById('jp'), prof = null, items = null, meAcc = null, q = '';
  function S() { return MAGNA.S; }
  function qs(k) { var m = new RegExp('[?&]' + k + '=([^&#]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : null; }
  function sb() { return window.MAGNA_SB ? window.MAGNA_SB() : Promise.reject(new Error('Sin conexión')); }
  function fmt(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function pid() { var v = Number(qs('id')); return isFinite(v) && v > 0 ? v : null; }
  function teamIdx(id) { for (var i = 0; i < S().teams.length; i++) if (S().teams[i].id === id) return i; return 0; }
  function ntCls(r) { return r == null ? '' : r >= 8 ? ' hi' : r >= 6 ? ' md' : ' lo'; }

  // ---------- directorio: «el álbum de cromos» de Magna (por equipo o en ranking), con buscador ----------
  var DV = (function () { try { return localStorage.getItem('magna_jd_view') || 'team'; } catch (e) { return 'team'; } })(), DT = 'all';
  function directory() {
    document.title = 'Magna Arena · Jugadores'; document.body.classList.remove('pfp'); document.body.classList.add('jdx');
    root.innerHTML = ''; var PS = MAGNA.playerStats(), P = S().players.slice(), T = S().teams.slice();
    // número fijo de cromo: orden de alta de cada jugador
    var NO = {}; P.slice().sort(function (a, b) { return a.id - b.id; }).forEach(function (p, i) { NO[p.id] = i + 1; });
    var top = h('header', 'jd-top'), tl = h('div');
    tl.appendChild(h('span', 'jd-ey', 'Comunidad · Magna Arena')); var t1 = h('h1'); t1.appendChild(document.createTextNode('El ')); t1.appendChild(h('em', null, 'álbum')); tl.appendChild(t1);
    var owned = P.filter(function (p) { return p.teamId; }).length; tl.appendChild(h('p', null, P.length + ' cromos · ' + T.length + ' equipos · ' + (P.length - owned) + ' agentes libres. Toca un cromo para abrir el perfil del jugador.')); top.appendChild(tl);
    // líderes: los tres de mejor media
    var lead = P.slice().sort(function (a, b) { return ((PS[b.id] || {}).media || 0) - ((PS[a.id] || {}).media || 0); }).slice(0, 3), ld = h('div', 'jd-lead');
    lead.forEach(function (p, i) { var x = PS[p.id] || {}, a = h('a', 'jd-ld p' + (i + 1)); a.href = M.profileUrl(p.id); a.appendChild(h('b', 'n', String(i + 1))); a.appendChild(M.tierAv(p.name, x.media, 40, p.id)); var d = h('div'); d.appendChild(h('span', null, p.name)); d.appendChild(h('small', null, 'Media ' + (x.media == null ? '—' : x.media))); a.appendChild(d); ld.appendChild(a); });
    top.appendChild(ld); root.appendChild(top);
    // barra: buscador, vista y filtro por equipo
    var bar = h('div', 'jd-bar'), sw = h('label', 'jd-q'); sw.appendChild(h('span', null, '🔎')); var inp = h('input'); inp.type = 'search'; inp.placeholder = 'Buscar jugador o equipo…'; inp.value = q; inp.setAttribute('aria-label', 'Buscar jugador'); sw.appendChild(inp); bar.appendChild(sw);
    var vw = h('div', 'jd-vw'); [['team', '📒 Por equipo'], ['rank', '🏅 Ranking']].forEach(function (v) { var x = h('button', DV === v[0] ? 'on' : '', v[1]); x.type = 'button'; x.onclick = function () { DV = v[0]; try { localStorage.setItem('magna_jd_view', DV); } catch (e) {} [].forEach.call(vw.children, function (y) { y.classList.toggle('on', y === x); }); draw(); }; vw.appendChild(x); }); bar.appendChild(vw); root.appendChild(bar);
    var chips = h('div', 'jd-tm'); function chip(id, label, crest) { var c = h('button', DT === id ? 'on' : ''); c.type = 'button'; if (crest) c.appendChild(M.crest(id, label, 20)); c.appendChild(h('span', null, label)); c.onclick = function () { DT = DT === id && id !== 'all' ? 'all' : id; [].forEach.call(chips.children, function (y) { y.classList.toggle('on', y === c && DT !== 'all' || (DT === 'all' && y === chips.firstChild)); }); draw(); }; chips.appendChild(c); }
    chip('all', 'Todos'); T.forEach(function (t) { chip(t.id, t.name, true); }); chip('free', 'Agentes libres'); root.appendChild(chips);
    var out = h('div', 'jd-out'); root.appendChild(out);
    function cromo(p, i) { var x = PS[p.id] || {}, md = x.media == null ? null : x.media, tier = md == null ? 'b' : md >= 50 ? 'o' : md >= 35 ? 'p' : 'b', a = h('a', 'jd-c t-' + tier); a.href = M.profileUrl(p.id); a.style.setProperty('--i', Math.min(i, 20));
      if (p.teamId != null && MAGNA.teamColor) a.style.setProperty('--tc', MAGNA.teamColor(p.teamId));
      var hd = h('div', 'jd-ch'); hd.appendChild(h('span', 'no', 'Nº ' + ('00' + NO[p.id]).slice(-3))); var mb = h('span', 'jd-md'); mb.appendChild(h('b', null, md == null ? '—' : String(md))); mb.appendChild(h('small', null, 'MEDIA')); hd.appendChild(mb); a.appendChild(hd);
      var av = h('div', 'jd-av'); av.appendChild(M.tierAv(p.name, md, 86, p.id)); a.appendChild(av);
      var nm = h('div', 'jd-nm'); nm.appendChild(M.pn(p.name, p.id, { plain: true })); a.appendChild(nm);
      var ft = h('div', 'jd-ft'); if (p.teamId != null) ft.appendChild(M.crest(p.teamId, MAGNA.teamName(p.teamId), 16)); ft.appendChild(h('span', null, p.teamId != null ? MAGNA.teamName(p.teamId) : 'Agente libre')); if (MAGNA.roleOf(p) === 'coach') ft.appendChild(h('em', null, 'DT')); a.appendChild(ft);
      var st = h('div', 'jd-st'); [[x.g || 0, 'Goles'], [x.mvp || 0, 'MVP'], [x.pj || x.games || 0, 'PJ']].forEach(function (k) { var d = h('div'); d.appendChild(h('b', null, String(k[0]))); d.appendChild(h('small', null, k[1])); st.appendChild(d); }); a.appendChild(st);
      a.appendChild(h('i', 'jd-sh')); if (window.MAGNA_COS) { a.dataset.plh = p.id; try { MAGNA_COS.host(a); } catch (e) {} }
      a.onpointermove = function (e) { if (e.pointerType !== 'mouse') return; var r = a.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5; a.style.setProperty('--rx', (-py * 10) + 'deg'); a.style.setProperty('--ry', (px * 12) + 'deg'); a.style.setProperty('--mx', (px + .5) * 100 + '%'); };
      a.onpointerleave = function () { a.style.removeProperty('--rx'); a.style.removeProperty('--ry'); };
      return a; }
    function draw() { out.innerHTML = ''; var k = q.trim().toLowerCase();
      var L = P.filter(function (p) { var tn = p.teamId ? MAGNA.teamName(p.teamId) : ''; if (DT === 'free' && p.teamId) return false; if (DT !== 'all' && DT !== 'free' && p.teamId !== DT) return false; return !k || p.name.toLowerCase().indexOf(k) >= 0 || tn.toLowerCase().indexOf(k) >= 0; });
      function byMedia(a, b) { return ((PS[b.id] || {}).media || 0) - ((PS[a.id] || {}).media || 0) || a.name.localeCompare(b.name); }
      if (!L.length) { out.appendChild(h('div', 'jp-emp', 'No hay cromos con ese nombre.')); return; }
      if (DV === 'rank') { var g = h('div', 'jd-g'); L.sort(byMedia).forEach(function (p, i) { var c = cromo(p, i); c.appendChild(h('span', 'jd-rk', '#' + (i + 1))); g.appendChild(c); }); out.appendChild(g); return; }
      // por equipo: una página del álbum por equipo (y los agentes libres al final)
      var groups = T.map(function (t) { return { t: t, L: L.filter(function (p) { return p.teamId === t.id; }) }; }).filter(function (x) { return x.L.length; });
      var free = L.filter(function (p) { return !p.teamId; }); if (free.length) groups.push({ t: null, L: free });
      groups.forEach(function (G, gi) { var pg = h('section', 'jd-pg'); if (G.t && MAGNA.teamColor) pg.style.setProperty('--tc', MAGNA.teamColor(G.t.id));
        var ph = h('div', 'jd-ph'); if (G.t) ph.appendChild(M.crest(G.t.id, G.t.name, 44)); var tt = h('div'); tt.appendChild(h('small', null, 'Página ' + (gi + 1))); var hn = h(G.t ? 'a' : 'b', null, G.t ? G.t.name : 'Agentes libres'); if (G.t) hn.href = 'equipo.html?id=' + G.t.id; tt.appendChild(hn); ph.appendChild(tt);
        var avg = G.L.map(function (p) { return (PS[p.id] || {}).media; }).filter(function (v) { return v != null; }); ph.appendChild(h('span', 'jd-pc', G.L.length + (G.L.length === 1 ? ' cromo' : ' cromos') + (avg.length ? ' · media ' + Math.round(avg.reduce(function (a, b) { return a + b; }, 0) / avg.length) : ''))); pg.appendChild(ph);
        var g = h('div', 'jd-g'); G.L.sort(byMedia).forEach(function (p, i) { g.appendChild(cromo(p, i)); }); pg.appendChild(g); out.appendChild(pg); }); }
    inp.oninput = function () { q = inp.value; draw(); }; draw();
  }

  // ---------- perfil: tarjeta con portada, avatar, botones cuadrados y una caja con pestañas ----------
  var TAB = (/^#(resumen|vitrina|insignias|partidos|inventario)$/.exec(location.hash) || [])[1] || 'resumen';
  var MASC = ['celebrando', 'trofeo', 'salto', 'pulgar-arriba', 'dab', 'jugando', 'senalando', 'brazos-cruzados', 'de-pie'];
  var ICON = {
    card: '<path d="M4 5h16v14H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M4 15l4-4 4 4 3-3 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"/>',
    team: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    paint: '<path d="M12 3a9 9 0 100 18c1.5 0 2-1 2-2 0-1.5-1.5-1.5-1.5-3S14 14 15.5 14H18a3 3 0 003-3c0-4.4-4-8-9-8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7.5" cy="11" r="1.3" fill="currentColor"/><circle cx="10" cy="7" r="1.3" fill="currentColor"/><circle cx="15" cy="7" r="1.3" fill="currentColor"/>',
    back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' };
  function svg(k) { return '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' + ICON[k] + '</svg>'; }
  function sqBtn(icon, label, fn, href) { var b = h(href ? 'a' : 'button', 'pf-sq'); if (href) b.href = href; else b.type = 'button'; b.innerHTML = svg(icon); b.appendChild(h('span', 'tp', label)); b.setAttribute('aria-label', label); if (fn) b.onclick = fn; return b; }
  function render() {
    var id = pid(), p = id != null ? MAGNA.by(S().players, id) : null; if (!p) return directory();
    var PS = MAGNA.playerStats(), x = PS[p.id] || {}, t = p.teamId ? MAGNA.by(S().teams, p.teamId) : null, coachOf = S().teams.filter(function (tm) { return tm.coach === p.id; })[0];
    document.title = 'Magna Arena · ' + p.name; root.innerHTML = ''; document.body.classList.add('pfp'); document.body.classList.remove('jdx');
    var eq = (prof && prof.equipped) || M.eqOf(p.id), mine = meAcc && meAcc.player_id === p.id;
    var tr = MAGNA.tierOf(x.media), tm = t || coachOf, tcol = tm ? MAGNA.teamColor(tm.id) : '#ffb961', bo = MAGNA.ballonCount(p.id), cur = x.media == null ? 10 : x.media;
    var card = h('section', 'pf tkw'); card.style.setProperty('--tc', tcol); card.style.setProperty('--tr', tr.color);
    var role = MAGNA.roleOf(p), roleTx = role === 'coach' ? 'Director técnico' : role === 'both' ? 'Jugador y DT' : 'Jugador';
    var nota = x.rated ? String(Math.round(x.sum / x.rated * 10) / 10).replace('.', ',') : '—', nTit = (x.titles || []).length + bo, pct = x.pj ? Math.round(x.w / x.pj * 100) : 0;
    // ---------- el pase: parte de arriba holográfica ----------
    var tk = h('div', 'tk'), tt = h('div', 'tk-top'); tt.appendChild(h('i', 'tk-hole l')); tt.appendChild(h('i', 'tk-hole r'));
    var eqp = eq.plate && M.item(eq.plate); if (!(eqp && eqp.type === 'plate' && window.MAGNA_COS && MAGNA_COS.banner)) eqp = null;
    var hd = h('div', 'tk-hd'); hd.appendChild(h('small', null, 'MAGNA ARENA · PASE DE ' + (role === 'coach' ? 'DT' : 'JUGADOR'))); tt.appendChild(hd);
    // foto con su marco (cosmético)
    var av = h('div', 'pf-av tk-av'), pt = h('div', 'pf-pt'), img = M.pav(p.id) || (prof && prof.avatar && /^a\d\d$/.test(prof.avatar) ? 'avatars/' + prof.avatar + '.webp' : null);
    if (img) { var im = h('img'); im.src = img; im.alt = p.name; pt.appendChild(im); } else pt.appendChild(h('span', null, String(p.name).slice(0, 2).toUpperCase()));
    var ptw = h('div', 'pf-ptw'), eqf = eq.frame && M.item(eq.frame); if (eqf && eqf.type === 'frame') { ptw.classList.add('fr-' + eqf.style); if (eqf.lv) ptw.dataset.lvi = eqf.lv; } ptw.appendChild(pt); av.appendChild(ptw); tt.appendChild(av);
    if (eqf && eqf.type === 'frame' && window.MAGNA_COS && MAGNA_COS.MYF && MAGNA_COS.MYF[eqf.style]) { var ev2 = eqf.lv ? { lv: eqf.lv, next: null, buy: 1 } : MAGNA_COS.evo(p.id); if (ev2) { var fc = h('span', 'pf-myf tk-myf lv' + ev2.lv, '🧬 ' + eqf.name + ' · Nv.' + ev2.lv + (ev2.buy ? (ev2.lv >= 3 ? ' · MÁX' : '') : ev2.next ? ' (' + ev2.pts + '/' + ev2.next + ')' : ' · MÁX')); fc.title = 'Sube de nivel jugando: partido = 1 pt, MVP = 3 pts'; tt.appendChild(fc); } }
    // nombre gigante con la órbita
    var nm = h('div', 'tk-nm'); nm.innerHTML = '<svg class="tk-orb" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="200" cy="60" rx="194" ry="40" transform="rotate(-8 200 60)"/></svg>';
    var pn = M.pn(p.name, p.id, { plain: true, title: true });
    if (prof) { M.nameStyle(pn, eq); var ti = eq.title && M.item(eq.title), old = pn.querySelector('.mpn-t'); if (old) old.remove(); if (ti && ti.type === 'title') pn.appendChild(h('small', 'mpn-t tr-' + (ti.rarity || 'comun'), ti.name)); pn.removeAttribute('data-pn'); }
    // la placa ya es el fondo del pase: el nombre va sin su cajita de placa
    pn.className = pn.className.replace(/(^|\s)pl-\S+/g, ' ').trim(); pn.classList.add('in-plh'); delete pn.dataset.plv;
    pn.classList.add('tk-pn'); nm.appendChild(pn);
    // la placa es la tarjeta del nombre: una franja con su arte, como en el juego
    if (eqp) { var band = h('div', 'tk-plate'); MAGNA_COS.banner(band, eqp.style); if (eqp.lv) band.dataset.plv = eqp.lv; band.appendChild(nm); tt.appendChild(band); nm.classList.add('on-pl'); } else tt.appendChild(nm);
    tt.appendChild(h('div', 'tk-rl', '+ ' + roleTx.toUpperCase() + ' +'));
    var tmr = h('div', 'tk-tm'); if (tm) { tmr.appendChild(M.crest(tm.id, tm.name, 22)); tmr.appendChild(h('span', null, (coachOf && !t ? 'DT de ' : '') + tm.name)); } else tmr.appendChild(h('span', null, 'Agente libre')); tt.appendChild(tmr);
    tt.appendChild(h('i', 'tk-pill'));
    if (eqp && eqp.rarity === 'mitica') tt.appendChild(h('span', 'pf-myb tk-myb', '💎 Placa Mítica · ' + eqp.name));
    tk.appendChild(tt);
    // ---------- talón con los datos ----------
    var sb2 = h('div', 'tk-stub'), r1 = h('div', 'tk-r1'), l1 = h('div', 'tk-l1');
    l1.appendChild(h('small', null, 'Equipo · TEAM')); l1.appendChild(h('b', null, tm ? tm.name : 'Agente libre'));
    var since = prof && prof.member_since ? new Date(prof.member_since) : null, sl = h('div', 'tk-since'); sl.appendChild(h('small', null, 'En Magna desde · SINCE')); sl.appendChild(h('b', null, since ? since.toLocaleDateString('es', { month: 'short', year: 'numeric' }).replace('.', '').toUpperCase() : '—')); l1.appendChild(sl);
    r1.appendChild(l1);
    var T = [[0, 40, 'Plata'], [40, 60, 'Oro'], [60, 80, 'Élite'], [80, 100, 'Máximo']], seg = T.filter(function (z) { return cur >= z[0] && cur < z[1]; })[0] || T[3];
    var bdg = h('button', 'pf-bdg tk-md'); bdg.type = 'button'; bdg.setAttribute('aria-label', 'Media ' + cur + ', nivel ' + tr.name); bdg.appendChild(h('b', null, String(cur))); bdg.appendChild(h('small', null, 'MEDIA'));
    var pop = h('div', 'pf-pop'); pop.appendChild(h('b', null, 'Nivel ' + tr.name)); var xb = h('div', 'pf-xp'), xf = h('i'); xb.appendChild(xf); pop.appendChild(xb); pop.appendChild(h('small', null, cur >= 80 ? '¡Nivel máximo!' : 'Faltan ' + (seg[1] - cur) + ' pts para ' + seg[2]));
    bdg.onclick = function (e) { e.stopPropagation(); var on = !pop.classList.contains('on'); pop.classList.toggle('on', on); if (on) setTimeout(function () { xf.style.width = Math.max(5, Math.round((cur - seg[0]) / (seg[1] - seg[0]) * 100)) + '%'; }, 60); };
    var mdw = h('div', 'tk-mdw'); mdw.appendChild(bdg); var lvl = h('span', 'tk-lv', tr.name.toUpperCase()); lvl.style.setProperty('--c', tr.color); mdw.appendChild(lvl); mdw.appendChild(pop); r1.appendChild(mdw); sb2.appendChild(r1);
    var gr = h('div', 'tk-grid'); [['Partidos', 'MATCHES', x.pj || 0], ['Victorias', 'WINS', (x.w || 0) + (x.pj ? ' · ' + pct + '%' : '')], ['Goles', 'GOALS', x.g || 0], ['MVP', 'MVP', x.mvp || 0], ['Nota media', 'RATING', nota], ['Títulos', 'TITLES', nTit]].forEach(function (r) { var d = h('div'), lb = h('span'); lb.appendChild(h('small', null, r[0])); lb.appendChild(h('em', null, r[1])); d.appendChild(lb); d.appendChild(h('b', null, String(r[2]))); gr.appendChild(d); });
    sb2.appendChild(gr);
    var ft = h('div', 'tk-ft'), fl = h('div', 'tk-fl'), num = ('000000' + p.id).slice(-6);
    fl.appendChild(h('small', null, 'Pase Nº ' + num + ' · Nivel ' + tr.name)); fl.appendChild(h('small', null, 'Sesión ' + (new Date().getFullYear()) + ' · ' + roleTx));
    fl.appendChild(h('i', 'tk-chk')); fl.appendChild(h('small', 'tk-np', 'Intransferible · Magna Sports'));
    var bc = h('div', 'tk-bc'), bars = '', xx = 0, sd = p.id * 7919 + 17; for (var q2 = 0; q2 < 34; q2++) { sd = (sd * 16807) % 2147483647; var w = 1 + (sd % 3); if (q2 % 2 === 0) bars += '<rect x="' + xx + '" y="0" width="' + w + '" height="30"/>'; xx += w + 1; } bc.innerHTML = '<svg viewBox="0 0 ' + xx + ' 30" preserveAspectRatio="none" aria-hidden="true">' + bars + '</svg>'; fl.appendChild(bc);
    ft.appendChild(fl);
    var stamp = h('div', 'tk-stamp'); if (tm) stamp.appendChild(M.crest(tm.id, tm.name, 40)); else stamp.appendChild(h('b', null, 'MA')); ft.appendChild(stamp);
    sb2.appendChild(ft); tk.appendChild(sb2);
    // ---------- botones bajo el pase ----------
    var acts = h('div', 'pf-acts tk-acts');
    if (prof) { var bt = h('span', 'pf-cur tk-cur'); bt.title = 'Bits'; bt.appendChild(MAGNA_BIT(18)); bt.appendChild(h('b', null, fmt(prof.bits))); acts.appendChild(bt); }
    if (bo) { var bb = h('span', 'pf-cur tk-cur'); bb.title = bo > 1 ? bo + ' Balones de Oro' : 'Balón de Oro'; bb.appendChild(M.trophyImg('Balón de Oro', null, 18, '')); bb.appendChild(h('b', null, '×' + bo)); acts.appendChild(bb); }
    acts.appendChild(h('span', 'sp'));
    if (window.SHARE_CARD) acts.appendChild(sqBtn('card', 'Tarjeta para compartir', function () { SHARE_CARD.open('player', function () { var G2 = MAGNA.groupTrophies((x.titles || []).map(function (n2) { return { name: n2 }; })).sort(function (a, b) { return MAGNA.trophyOrd(a.name) - MAGNA.trophyOrd(b.name); });
      var TT = (bo ? [{ name: 'Balón de Oro', n: bo, art: MAGNA.trophyArt('Balón de Oro'), emoji: '🥇' }] : []).concat(G2.map(function (g) { return { name: g.name, n: g.n, art: MAGNA.trophyArt(g.name), emoji: '🏆' }; }));
      return { name: p.name, team: tm ? tm.name : null, role: role === 'coach' ? 'DT' : null, avatar: M.pav(p.id), media: x.media, tier: tr, ballon: bo, stats: [[x.media == null ? '—' : x.media, 'Media'], [x.pj || 0, 'Partidos'], [x.g || 0, 'Goles'], [x.mvp || 0, 'MVP'], [nTit, 'Títulos']], trophies: TT }; }); }));
    if (window.MAGNA_SHARE) acts.appendChild(MAGNA_SHARE.button('Descargar imagen', function () {
      var TT = (x.titles || []).map(function (q) { return q.name + (q.season ? ' ' + q.season : ''); }), fm = (MAGNA.playerGames ? MAGNA.playerGames(p.id) : []).slice(0, 6).map(function (g) { return g.res === 'W' ? 'V' : 'D'; }).join('');
      return { kind: 'player', name: p.name, kicker: 'Perfil de jugador', avatar: M.pav ? M.pav(p.id) : null, initials: p.name.slice(0, 2).toUpperCase(), color: tcol, tierName: tr.name, tierColor: tr.color, media: x.media == null ? 10 : x.media, role: roleTx,
        team: tm ? { id: tm.id, name: tm.name, color: tcol } : null, ballon: bo, form: fm, titles: TT,
        stats: [['Partidos', x.pj || 0], ['Victorias', x.w || 0], ['Derrotas', x.l || 0], ['Goles', x.g || 0], ['MVP', x.mvp || 0], ['Nota media', nota]] }; }));
    if (tm) acts.appendChild(sqBtn('team', 'Ver ' + tm.name, null, 'equipo.html?id=' + tm.id));
    acts.appendChild(sqBtn('link', 'Copiar enlace', function (e) { var b = e.currentTarget, u = location.href; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { b.classList.add('ok'); b.querySelector('.tp').textContent = '¡Copiado!'; setTimeout(function () { b.classList.remove('ok'); b.querySelector('.tp').textContent = 'Copiar enlace'; }, 1600); }, function () { prompt('Copia el enlace:', u); }); }));
    if (mine) acts.appendChild(sqBtn('paint', 'Personalizar', null, 'cuenta.html#inventario'));
    var colL = h('div', 'tk-col'), bk = h('a', 'pf-bk tk-bk'); bk.href = 'jugador.html'; bk.innerHTML = svg('back'); bk.appendChild(h('span', null, 'Todos los jugadores')); colL.appendChild(bk); colL.appendChild(tk); colL.appendChild(acts); card.appendChild(colL);
    // ---------- panel con pestañas ----------
    var pnl = h('div', 'pf-pn'), row = h('div', 'pf-row'), idb = h('div', 'pf-id');
    idb.appendChild(h('small', null, roleTx + (tm ? ' · ' + tm.name : ' · Agente libre'))); idb.appendChild(h('b', null, p.name));
    row.appendChild(idb); pnl.appendChild(row);
    var B = MAGNA.playerBadges(p.id), got = B.filter(function (b) { return b.ok; }).length, G = MAGNA.playerGames(p.id), nTro = (x.titles || []).length + bo;
    var TABS = [['resumen', 'Resumen', null], ['vitrina', 'Vitrina', nTro], ['insignias', 'Insignias', got + '/' + B.length], ['partidos', 'Partidos', G.length || null], ['inventario', 'Inventario', items ? items.length : null]];
    var tabs = h('div', 'pf-tabs'); tabs.setAttribute('role', 'tablist'); var box = h('div', 'pf-box'); box.id = TAB; box.setAttribute('role', 'tabpanel');
    if (tm) { var wm = h('div', 'pf-wm'); wm.appendChild(M.crest(tm.id, tm.name, 220)); box.appendChild(wm); }
    var body = h('div', 'pf-bd'); box.appendChild(body);
    TABS.forEach(function (tb) { var b = h('button', 'pf-tab' + (tb[0] === TAB ? ' on' : '')); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', tb[0] === TAB); b.appendChild(document.createTextNode(tb[1])); if (tb[2] != null && tb[2] !== 0) b.appendChild(h('small', null, String(tb[2])));
      b.onclick = function () { if (TAB === tb[0]) return; TAB = tb[0]; [].forEach.call(tabs.children, function (c) { c.classList.toggle('on', c === b); c.setAttribute('aria-selected', c === b); }); box.id = TAB; try { history.replaceState(null, '', '#' + TAB); } catch (e) {} fill(); }; tabs.appendChild(b); });
    function fill() { body.innerHTML = ''; body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
      if (TAB === 'resumen') resumen(body, p, x, eq, mine, G); else if (TAB === 'vitrina') vitrina(body, p, x); else if (TAB === 'insignias') insignias(body, B, got); else if (TAB === 'partidos') partidos(body, G); else inventario(body, p, eq, mine); }
    pnl.appendChild(tabs); pnl.appendChild(box); card.appendChild(pnl); root.appendChild(card); fill();
    if (window.FICHA) { var fx = h('section', 'fh-box'); fx.appendChild(h('h2', 'x', 'Ficha del jugador')); root.appendChild(fx); FICHA.load([p.id]).then(function (d) { fx.appendChild(FICHA.card(d[String(p.id)])); if (mine) { var ed = h('a', 'fh-go', 'Editar mi ficha'); ed.href = 'cuenta.html'; ed.style.cssText = 'display:inline-block;text-decoration:none;padding:10px 16px;margin-top:8px'; fx.appendChild(ed); } }, function () { fx.remove(); }); }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { av.addEventListener('mousemove', function (e) { var r2 = av.getBoundingClientRect(), dx = (e.clientX - r2.left) / r2.width - .5, dy = (e.clientY - r2.top) / r2.height - .5; pt.style.transform = 'rotateY(' + (dx * 16).toFixed(1) + 'deg) rotateX(' + (-dy * 16).toFixed(1) + 'deg) scale(1.03)'; }); av.addEventListener('mouseleave', function () { pt.style.transform = ''; }); }
  }
  function resumen(c, p, x, eq, mine, G) {
    var nota = x.rated ? String(Math.round(x.sum / x.rated * 10) / 10).replace('.', ',') : '—', pct = x.pj ? Math.round(x.w / x.pj * 100) : 0, bo = MAGNA.ballonCount(p.id);
    if (G.length) { var fm = h('div', 'pf-form'); fm.appendChild(h('small', null, 'Forma')); G.slice(0, 6).reverse().forEach(function (g) { var s = h('span', 'r ' + g.res, g.res === 'W' ? 'G' : g.res === 'L' ? 'P' : 'E'); s.title = g.score + ' vs ' + MAGNA.teamName(g.rival); fm.appendChild(s); }); c.appendChild(fm); }
    var cs = h('div', 'pf-cos'); cs.appendChild(h('small', null, 'Cosméticos'));
    var sl = h('div', 'pf-slots'); ['color', 'plate', 'frame', 'title'].forEach(function (k) { var it = eq[k] && M.item(eq[k]), b = h(mine ? 'a' : 'div', 'pf-slot' + (it ? ' on' : '')); if (mine) b.href = it ? 'cuenta.html#inventario' : 'tienda.html#' + k;
      if (it) { var pv = M.cosPreview(it, p.name, p.id); pv.classList.add('mini'); b.appendChild(pv); b.title = M.KIND[k] + ': ' + it.name; } else b.appendChild(h('span', 'pl', mine ? '+' : '—')); b.appendChild(h('small', null, M.KIND[k])); sl.appendChild(b); });
    cs.appendChild(sl); c.appendChild(cs);
    var lp = h('div', 'pf-cos'); lp.appendChild(h('small', null, 'Últimos partidos')); c.appendChild(lp); partidos(c, G.slice(0, 3));
  }
  function vitrina(c, p, x) { var vit = h('div', 'jp-vit'), n = 0;
    MAGNA.ballonList().filter(function (b) { return b.winner === p.id; }).forEach(function (b) { var d = h('div', 'jp-tr bo'); d.style.animationDelay = n++ * 50 + 'ms'; d.appendChild(M.trophyImg('Balón de Oro', null, 86, '🥇')); d.appendChild(h('b', null, 'Balón de Oro ' + b.ed)); d.appendChild(h('small', null, b.season ? 'Temporada ' + b.season : 'Palmarés')); vit.appendChild(d); });
    var tc = {}; (x.titles || []).forEach(function (k) { tc[k] = (tc[k] || 0) + 1; });
    Object.keys(tc).sort(function (a, b) { return MAGNA.trophyOrd(a) - MAGNA.trophyOrd(b); }).forEach(function (k) { var d = h('div', 'jp-tr'); d.style.animationDelay = n++ * 50 + 'ms'; d.appendChild(M.trophyImg(k, null, 86, '🏆')); d.appendChild(h('b', null, k)); d.appendChild(h('small', null, tc[k] > 1 ? '×' + tc[k] : 'Campeón')); vit.appendChild(d); });
    if (!vit.children.length) c.appendChild(h('div', 'jp-emp', 'Su vitrina está esperando el primer premio.')); else c.appendChild(vit); }
  function insignias(c, B, got) { var bh = h('div', 'jp-bdh'); bh.appendChild(h('span', 'cnt', got + ' / ' + B.length)); bh.appendChild(h('span', null, 'desbloqueadas · se ganan solas jugando')); c.appendChild(bh);
    var bg = h('div', 'jp-bd'); B.slice().sort(function (a, b) { return (b.ok ? 1 : 0) - (a.ok ? 1 : 0); }).forEach(function (b) { var d = h('div', 'bd ' + (b.ok ? 'ok' : 'lk')); d.title = b.d; d.appendChild(h('i', null, b.i)); d.appendChild(h('b', null, b.n)); d.appendChild(h('small', null, b.ok ? b.d : b.d + ' · ' + b.v + '/' + b.goal));
      if (!b.ok) { var pg = h('div', 'pg'), sp = h('span'); sp.style.width = Math.round(b.v / b.goal * 100) + '%'; pg.appendChild(sp); d.appendChild(pg); } bg.appendChild(d); }); c.appendChild(bg); }
  function partidos(c, G) { if (!G.length) { c.appendChild(h('div', 'jp-emp', 'Todavía no tiene partidos narrados.')); return; }
    var list = h('div', 'jp-gm'); G.slice(0, 8).forEach(function (g) { var r = h('div', 'gm'); r.appendChild(h('span', 'grs ' + g.res, g.res === 'W' ? 'G' : g.res === 'L' ? 'P' : 'E')); var vs2 = h('div', 'gvs'); vs2.appendChild(h('b', null, 'vs ' + MAGNA.teamName(g.rival))); vs2.appendChild(h('small', null, g.score + ' · ' + (g.m.hist ? g.m.hname : M.fdt(g.m.at)))); r.appendChild(vs2);
      var ex = h('div', 'gex'); if (g.g) ex.appendChild(h('span', null, g.g + (g.g > 1 ? ' goles' : ' gol'))); if (g.mvp) ex.appendChild(h('span', 'mv', 'MVP')); r.appendChild(ex); r.appendChild(h('span', 'gnt' + ntCls(g.r), g.r == null ? '—' : String(g.r))); list.appendChild(r); }); c.appendChild(list); }
  function inventario(c, p, eq, mine) {
    if (items == null) { c.appendChild(M.skel(2, 'card')); return; } if (!prof) { c.appendChild(h('div', 'jp-emp', 'Este jugador todavía no tiene cuenta en Magna Arena.')); return; }
    var known = items.map(function (r) { var it = M.item(r.item_id); return it ? { it: it, r: r } : null; }).filter(Boolean);
    if (!known.length) { c.appendChild(h('div', 'jp-emp', mine ? 'Tu inventario está vacío. ¡Pásate por la tienda!' : 'Su inventario está vacío por ahora.')); return; }
    var ig = h('div', 'jp-inv'); known.forEach(function (o, i) { var on = eq[o.it.type] === o.it.id, d = h('div', 'iv' + (on ? ' on' : '')); d.style.animationDelay = i * 40 + 'ms'; d.appendChild(M.cosPreview(o.it, p.name, p.id)); d.appendChild(h('b', null, o.it.name));
      var mt = h('div', 'mt'); mt.appendChild(h('span', 'rar rar-' + (o.it.rarity || 'comun'), M.RAR[o.it.rarity] || 'Común')); mt.appendChild(h('span', null, M.KIND[o.it.type])); if (on) mt.appendChild(h('span', 'eqd', 'EQUIPADO')); d.appendChild(mt); ig.appendChild(d); }); c.appendChild(ig); }
  function load() { var id = pid(); if (id == null) return;
    sb().then(function (c) { return Promise.all([c.rpc('player_profile', { p_player: id }), c.rpc('player_items', { p_player: id })]); }).then(function (r) { prof = r[0] && !r[0].error && r[0].data && r[0].data[0] || null; items = r[1] && !r[1].error ? (r[1].data || []) : []; render(); }, function () { items = []; render(); });
    if (window.ACCOUNTS) ACCOUNTS.me().then(function (a) { meAcc = a; if (a && a.player_id === id) render(); }, function () {}); }
  document.addEventListener('click', function () { var o = document.querySelector('.pf-pop.on'); if (o) o.classList.remove('on'); });
  window.addEventListener('magna:update', function () { render(); });
  window.addEventListener('magna:cosloaded', function () { if (pid() != null) render(); });
  function boot() { render(); load(); }
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
})();
