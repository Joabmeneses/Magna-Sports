'use strict';
// Perfil del equipo (diseño nuevo): «la taquilla del equipo». A la izquierda, el pase de temporada del equipo
// (holográfico arriba, talón con sus números abajo); a la derecha, las secciones numeradas con aspecto de entradas:
// jugadores como talones, partidos como boletos, estadísticas y vitrina. Mueve los bloques que ya pinta
// equipo-perfil.js, así que seguir, compartir, abrir partidos y «ver más» funcionan igual.
(function () {
  var main = document.getElementById('eq'); if (!main) return;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var busy = false;
  function team() { var p = new URLSearchParams(location.search), id = Number(p.get('id')), n = p.get('n'), S = MAGNA.S, t = id ? MAGNA.by(S.teams, id) : null;
    if (!t && n) t = S.teams.filter(function (x) { return x.name.toLowerCase() === n.toLowerCase(); })[0]; return t || null; }
  function won(m, tid) { return m.home === tid ? m.hs > m.as : m.as > m.hs; }
  function fmt(n) { return String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  // ---------- el pase de temporada del equipo ----------
  function pass(t) {
    var S = MAGNA.S, PT = MAGNA.teamPoints(), PS = MAGNA.playerStats();
    var R = S.teams.map(function (x) { return { id: x.id, pts: (PT[x.id] || {}).pts || 0 }; }).sort(function (a, b) { return b.pts - a.pts; }), pos = R.map(function (x) { return x.id; }).indexOf(t.id) + 1;
    var mine = S.matches.filter(function (m) { return (m.home === t.id || m.away === t.id) && m.status === 'finished' && m.hs != null && m.as != null; });
    var w = mine.filter(function (m) { return won(m, t.id); }).length, l = mine.length - w, gf = 0, gc = 0; mine.forEach(function (m) { var hm = m.home === t.id; gf += hm ? m.hs : m.as; gc += hm ? m.as : m.hs; });
    var tro = MAGNA.teamTrophies(t.id), coach = MAGNA.by(S.players, t.coach), tierN = t.level ? ((MAGNA.TIERS[MAGNA.tierRank(t.level)] || [])[1] || t.level) : null;
    var squad = S.players.filter(function (p) { return p.teamId === t.id && MAGNA.plays(p); }), md = squad.map(function (p) { return (PS[p.id] || {}).media; }).filter(function (v) { return v != null; });
    var avg = md.length ? Math.round(md.reduce(function (a, b) { return a + b; }, 0) / md.length) : null;
    var tk = el('div', 'tk'), tt = el('div', 'tk-top'); tt.appendChild(el('i', 'tk-hole l')); tt.appendChild(el('i', 'tk-hole r'));
    if (window.TEAM_BANNER && t.banner) { try { TEAM_BANNER.cover(tt, t); tt.classList.add('tk-pl'); } catch (e) {} }
    var hd = el('div', 'tk-hd'); hd.appendChild(el('small', null, 'MAGNA ARENA · PASE DE TEMPORADA')); tt.appendChild(hd);
    var cw = el('div', 'tk-crest'); cw.appendChild(M.crest(t.id, t.name, 112)); tt.appendChild(cw);
    var nm = el('div', 'tk-nm'); nm.innerHTML = '<svg class="tk-orb" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="200" cy="60" rx="194" ry="40" transform="rotate(-8 200 60)"/></svg>';
    var n1 = el('b', 'tk-pn', t.name); nm.appendChild(n1); tt.appendChild(nm);
    tt.appendChild(el('div', 'tk-rl', '+ EQUIPO VERIFICADO +'));
    var sub = el('div', 'tk-tm'); sub.appendChild(el('span', null, (coach ? 'DT ' + coach.name : 'Sin DT') + (tierN ? ' · Fichajes ' + tierN : ''))); tt.appendChild(sub);
    tt.appendChild(el('i', 'tk-pill')); tk.appendChild(tt);
    // talón
    var sb = el('div', 'tk-stub'), r1 = el('div', 'tk-r1'), l1 = el('div', 'tk-l1');
    l1.appendChild(el('small', null, 'Director técnico · COACH')); l1.appendChild(el('b', null, coach ? coach.name : 'Sin DT'));
    var sl = el('div', 'tk-since'); sl.appendChild(el('small', null, 'Media del plantel · SQUAD')); sl.appendChild(el('b', null, avg == null ? '—' : String(avg))); l1.appendChild(sl); r1.appendChild(l1);
    var mdw = el('div', 'tk-mdw'), big = el('div', 'tk-big'); big.appendChild(el('b', null, pos ? '#' + pos : '—')); big.appendChild(el('small', null, 'RANKING')); mdw.appendChild(big);
    mdw.appendChild(el('span', 'tk-lv', fmt((PT[t.id] || {}).pts || 0) + ' PTS')); r1.appendChild(mdw); sb.appendChild(r1);
    var gr = el('div', 'tk-grid'); [['Victorias', 'WINS', w], ['Derrotas', 'LOSSES', l], ['Goles a favor', 'GOALS FOR', gf], ['Goles en contra', 'AGAINST', gc], ['Jugados', 'MATCHES', mine.length], ['Trofeos', 'TROPHIES', tro.length]].forEach(function (r) {
      var d = el('div'), lb = el('span'); lb.appendChild(el('small', null, r[0])); lb.appendChild(el('em', null, r[1])); d.appendChild(lb); d.appendChild(el('b', null, String(r[2]))); gr.appendChild(d); });
    sb.appendChild(gr);
    var ft = el('div', 'tk-ft'), fl = el('div', 'tk-fl'), num = ('000000' + t.id).slice(-6);
    fl.appendChild(el('small', null, 'Pase Nº ' + num + ' · ' + (squad.length || 0) + (squad.length === 1 ? ' jugador' : ' jugadores')));
    fl.appendChild(el('small', null, 'Temporada ' + new Date().getFullYear() + ' · ' + (mine.length ? Math.round(w / mine.length * 100) + '% de victorias' : 'Sin partidos')));
    fl.appendChild(el('i', 'tk-chk')); fl.appendChild(el('small', 'tk-np', 'Válido toda la temporada · Magna Sports'));
    var bc = el('div', 'tk-bc'), bars = '', xx = 0, sd = t.id * 7919 + 29; for (var q = 0; q < 34; q++) { sd = (sd * 16807) % 2147483647; var bw = 1 + (sd % 3); if (q % 2 === 0) bars += '<rect x="' + xx + '" y="0" width="' + bw + '" height="30"/>'; xx += bw + 1; }
    bc.innerHTML = '<svg viewBox="0 0 ' + xx + ' 30" preserveAspectRatio="none" aria-hidden="true">' + bars + '</svg>'; fl.appendChild(bc); ft.appendChild(fl);
    var stp = el('div', 'tk-stamp'); stp.appendChild(M.crest(t.id, t.name, 40)); ft.appendChild(stp); sb.appendChild(ft); tk.appendChild(sb);
    return tk;
  }

  // datos para la imagen del perfil del equipo (compartir-img.js)
  function teamImg(t) { var S = MAGNA.S, PT = MAGNA.teamPoints(), PS = MAGNA.playerStats();
    var R = S.teams.map(function (x) { return { id: x.id, pts: (PT[x.id] || {}).pts || 0 }; }).sort(function (a, b) { return b.pts - a.pts; }), pos = R.map(function (x) { return x.id; }).indexOf(t.id) + 1;
    var mine = S.matches.filter(function (m) { return (m.home === t.id || m.away === t.id) && m.status === 'finished' && m.hs != null && m.as != null; }).sort(function (a, b) { return String(b.ended || b.at || '').localeCompare(String(a.ended || a.at || '')); });
    var w = mine.filter(function (m) { return won(m, t.id); }).length, gf = 0, gc = 0; mine.forEach(function (m) { var hm = m.home === t.id; gf += hm ? m.hs : m.as; gc += hm ? m.as : m.hs; });
    var coach = MAGNA.by(S.players, t.coach), tierN = t.level ? ((MAGNA.TIERS[MAGNA.tierRank(t.level)] || [])[1] || t.level) : null;
    var squad = S.players.filter(function (p) { return p.teamId === t.id && MAGNA.plays(p); }).map(function (p) { var x = PS[p.id] || {}, md = x.media == null ? 10 : x.media; return { name: p.name, media: md, tier: MAGNA.tierOf(md).color, role: p.id === t.coach ? 'DT' : p.slot === 'reserve' ? 'Suplente' : 'Titular' }; }).sort(function (a, b) { return b.media - a.media; });
    return { kind: 'team', id: t.id, name: t.name, kicker: 'Perfil de equipo', color: MAGNA.teamColor(t.id), banner: t.banner && !t.bannerOff ? t.banner : null, coach: coach ? coach.name : null, level: tierN, pos: pos, pts: fmt((PT[t.id] || {}).pts || 0),
      stats: [['Victorias', w], ['Derrotas', mine.length - w], ['Jugados', mine.length], ['Goles a favor', gf], ['Goles en contra', gc], ['Trofeos', MAGNA.teamTrophies(t.id).length]],
      trophies: MAGNA.teamTrophies(t.id), squad: squad, form: mine.slice(0, 6).map(function (m) { return won(m, t.id) ? 'V' : 'D'; }).join('') }; }

  function lay() { if (busy) return; var secs = [].slice.call(main.querySelectorAll(':scope > section.tp-sc')); if (!secs.length) return; var t = team(); if (!t) return;
    busy = true;
    var old = main.querySelector(':scope > .ex-sp'); if (old) old.remove();
    var L = el('div', 'ex-sp tkx'), lc = el('div', 'ex-tk'), rc = el('div', 'ex-r'); L.appendChild(lc); L.appendChild(rc); main.appendChild(L);
    // columna izquierda: volver, el pase y los botones (seguir y compartir son los de siempre, movidos aquí)
    var bk = el('a', 'tk-bk', '‹ Todos los equipos'); bk.href = 'equipos.html'; lc.appendChild(bk); lc.appendChild(pass(t));
    var acts = el('div', 'tk-acts'), fol = main.querySelector('.tp-fl'), msg = main.querySelector('.tp-ms'), sh = [].slice.call(main.querySelectorAll('.tp-cvb .tp-ib')).filter(function (b) { return b.tagName === 'BUTTON'; })[0];
    if (fol) acts.appendChild(fol); if (sh) { sh.classList.add('tk-sh'); acts.appendChild(sh); }
    if (window.MAGNA_SHARE) acts.appendChild(MAGNA_SHARE.button('Descargar imagen', function () { return teamImg(t); })); lc.appendChild(acts); if (msg) lc.appendChild(msg);
    // columna derecha: competiciones arriba y las secciones numeradas
    var hl = main.querySelector(':scope > .tp-hl'); if (hl) { var hw = el('div', 'tk-comp'); hw.appendChild(el('b', 'tk-ix', 'Compite en')); hw.appendChild(hl); rc.appendChild(hw); }
    function title(s) { var h = s.querySelector('h2'); return h ? h.textContent.trim().toLowerCase() : ''; }
    var ORD = { jg: 1, pt: 2, es: 3, vt: 4, ot: 5 };
    secs.map(function (s) { var tl = title(s), k = tl.indexOf('jugador') >= 0 ? 'jg' : tl.indexOf('partido') >= 0 ? 'pt' : tl.indexOf('estad') >= 0 ? 'es' : tl.indexOf('vitrina') >= 0 ? 'vt' : 'ot'; s.classList.add('ex-' + k); return [ORD[k], s]; })
      .sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x, i) {
        // placas: cada talón de jugador lleva la placa que tenga equipada
        [].forEach.call(x[1].querySelectorAll('.tp-p'), function (a) { var m = /id=(\d+)/.exec(a.getAttribute('href') || ''); if (!m || !window.MAGNA_COS || !MAGNA_COS.card) return; a.dataset.plc = m[1]; MAGNA_COS.card(a); }); var s = x[1], sh2 = s.querySelector('.tp-sh'); if (sh2 && !sh2.querySelector('.tk-n')) sh2.insertBefore(el('span', 'tk-n', ('0' + (i + 1)).slice(-2)), sh2.firstChild); rc.appendChild(s); });
    busy = false; }
  new MutationObserver(function () { if (!busy) setTimeout(lay, 0); }).observe(main, { childList: true });
  lay();
})();
