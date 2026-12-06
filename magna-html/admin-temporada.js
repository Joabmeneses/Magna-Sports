'use strict';
// Panel de administración · módulo «temporada»: finalizar la temporada. Guarda la foto final (ranking, goleadores, MVP)
// en S.seasons y el ranking vuelve a empezar desde cero; lo de siempre queda en las categorías «históricas» del Ranking.
ADMIN_MOD('temporada', function (A) {
  var S = A.S, btn = A.btn, commit = A.commit, dialog = A.dialog, h = A.h, toast = A.toast;
  function fmt(n) { return String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function fd(s) { return s ? new Date(String(s).replace(' ', 'T') + 'Z').toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'; }
  // foto de la temporada actual: top 10 equipos y top 5 de goleadores y MVP
  function snap() { var PT = MAGNA.teamPoints(), PSn = S().seasonStart ? MAGNA.playerSeason() : null, PS = MAGNA.playerStats();
    var teams = S().teams.map(function (t) { return { id: t.id, n: t.name, v: (PT[t.id] || {}).pts || 0 }; }).filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v || a.n.localeCompare(b.n); }).slice(0, 10);
    function top(k) { return S().players.map(function (p) { var x = (PSn || PS)[p.id] || {}; return { id: p.id, n: p.name, v: x[k] || 0 }; }).filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v || a.n.localeCompare(b.n); }).slice(0, 5); }
    return { teams: teams, gol: top('g'), mvp: top('mvp') }; }
  function nextName(cur) { var m = /^(.*?)(\d+)\s*$/.exec(cur || ''); return m ? m[1] + (Number(m[2]) + 1) : 'Temporada ' + ((S().seasons || []).length + 2); }
  function temporadaV(b) {
    var cur = MAGNA.seasonName(), F = snap();
    var hd = h('div', 'card'); hd.appendChild(h('h3', 'x', '📅 ' + cur)); hd.appendChild(h('p', 'sub', S().seasonStart ? 'Empezó el ' + fd(S().seasonStart) + '. El ranking, los goleadores y los MVP de la página Ranking cuentan desde ese día.' : 'Es la primera temporada: el ranking cuenta todo lo jugado hasta hoy.'));
    var g = h('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:12px 0';
    [['🏆 Ranking de equipos', F.teams, 'pts'], ['⚽ Goleadores', F.gol, 'goles'], ['🌟 MVP', F.mvp, 'MVP']].forEach(function (x) { var c = h('div'); c.style.cssText = 'padding:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03)'; c.appendChild(h('b', null, x[0]));
      if (!x[1].length) c.appendChild(h('p', 'sub', 'Todavía nadie.')); x[1].slice(0, 3).forEach(function (r, i) { var d = h('div'); d.style.cssText = 'display:flex;justify-content:space-between;gap:8px;margin-top:6px'; d.appendChild(h('span', null, (i + 1) + 'º ' + r.n)); d.appendChild(h('b', null, fmt(r.v) + ' ' + x[2])); c.appendChild(d); }); g.appendChild(c); });
    hd.appendChild(g);
    hd.appendChild(h('p', 'sub', 'Al finalizar: se guarda esta foto en el historial de temporadas, el ranking de equipos, los goleadores y los MVP vuelven a cero y empieza la siguiente. Nada se borra: los partidos, la media de los jugadores, los trofeos y el mercado siguen igual, y en el Ranking quedan las categorías «Equipos históricos», «Goleador histórico» y «MVP histórico».'));
    hd.appendChild(btn('🏁 Finalizar temporada', function () { endDlg(cur, F); }, 'd'));
    b.appendChild(hd);
    var L = (S().seasons || []).slice().reverse(), ar = h('div', 'card'); ar.appendChild(h('h3', 'x', 'Temporadas pasadas'));
    if (!L.length) ar.appendChild(h('p', 'sub', 'Todavía no has finalizado ninguna temporada.'));
    L.forEach(function (z) { var r = h('div'); r.style.cssText = 'padding:10px 0;border-top:1px solid rgba(255,255,255,.08)'; r.appendChild(h('b', null, z.n)); r.appendChild(h('small', null, ' · ' + fd(z.from) + ' → ' + fd(z.to)));
      var p = h('p', 'sub', [z.teams && z.teams[0] ? '🏆 ' + z.teams[0].n + ' (' + fmt(z.teams[0].v) + ' pts)' : null, z.gol && z.gol[0] ? '⚽ ' + z.gol[0].n + ' (' + z.gol[0].v + ')' : null, z.mvp && z.mvp[0] ? '🌟 ' + z.mvp[0].n + ' (' + z.mvp[0].v + ')' : null].filter(Boolean).join(' · ') || 'Sin datos'); r.appendChild(p); ar.appendChild(r); });
    b.appendChild(ar);
  }
  function endDlg(cur, F) {
    dialog('🏁 ¿Finalizar la ' + cur + '?', function (b, close) {
      b.appendChild(h('p', 'sub', 'Se guarda la foto final y el ranking de la temporada vuelve a cero. ' + (F.teams[0] ? 'Campeón del ranking: ' + F.teams[0].n + '. ' : '') + (F.gol[0] ? 'Goleador: ' + F.gol[0].n + '. ' : '') + 'No se puede deshacer desde el panel.'));
      var l1 = h('label', 'f', 'Nombre de la temporada que termina'), n1 = h('input', 'in'); n1.value = cur; n1.maxLength = 40; l1.appendChild(n1); b.appendChild(l1);
      var l2 = h('label', 'f', 'Nombre de la nueva temporada'), n2 = h('input', 'in'); n2.value = nextName(cur); n2.maxLength = 40; l2.appendChild(n2); b.appendChild(l2);
      var l3 = h('label', 'f', 'Escribe FINALIZAR para confirmar'), cf = h('input', 'in'); cf.autocomplete = 'off'; l3.appendChild(cf); b.appendChild(l3); var er = h('p', 'err'); b.appendChild(er);
      var r = h('div', 'row'); r.appendChild(btn('Cancelar', close));
      r.appendChild(btn('Finalizar temporada', function () { var a = n1.value.trim(), z = n2.value.trim(); if (!a || !z) { er.textContent = 'Pon los dos nombres.'; return; } if (a === z) { er.textContent = 'La nueva temporada necesita otro nombre.'; return; } if (cf.value.trim().toUpperCase() !== 'FINALIZAR') { er.textContent = 'Escribe FINALIZAR.'; return; }
        var st = S(), now = MAGNA.now(), F2 = snap(); st.seasons = st.seasons || []; st.seasons.push({ n: a, from: st.seasonStart || null, to: now, teams: F2.teams, gol: F2.gol, mvp: F2.mvp });
        st.seasonStart = now; st.seasonName = z; st.teams.forEach(function (t) { delete t.sBase; });
        MAGNA.addNews('season', '🏁 Termina la ' + a + '.' + (F2.teams[0] ? ' ' + F2.teams[0].n + ' acaba primero en el ranking.' : '') + (F2.gol[0] ? ' Goleador: ' + F2.gol[0].n + ' (' + F2.gol[0].v + ').' : '') + (F2.mvp[0] ? ' MVP: ' + F2.mvp[0].n + '.' : '') + ' Empieza la ' + z + '.');
        close(); commit('🏁 ' + a + ' finalizada · empieza la ' + z); }, 'd'));
      b.appendChild(r);
    });
  }
  return { temporadaV: temporadaV };
});
