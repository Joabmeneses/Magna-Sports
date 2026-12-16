'use strict';
window.MAGNA_LIGAS = function () {
  var S = MAGNA.S, COL = ['#8b5cf6', '#2ee59d', '#ffd23f', '#f472b6', '#3b4bff', '#ff5a36'];
  var LS = S.leagues.filter(function (l) { return l.status !== 'draft'; }), last = {};
  // de cada división se muestra solo la edición más reciente
  LS.forEach(function (l) { var d = Number(l.div) || 0; if (d && (!last[d] || l.id > last[d].id)) last[d] = l; });
  LS = LS.filter(function (l) { var d = Number(l.div) || 0; return !d || last[d] === l; });
  return LS.map(function (l, k) {
    var ms = S.matches.filter(function (m) { return m.type === 'league' && m.cid === l.id && m.status === 'finished'; });
    var T = l.teamIds.map(function (id) {
      var mine = ms.filter(function (m) { return m.home === id || m.away === id; }).sort(function (a, b) { return String(b.ended || b.at || '').localeCompare(String(a.ended || a.at || '')); }), g = 0, p = 0, gf = 0, gc = 0;
      mine.forEach(function (m) { var h = m.home === id, f = h ? m.hs : m.as, c = h ? m.as : m.hs; gf += f; gc += c; f > c ? g++ : p++; });
      var u = MAGNA.crestUrl(id);
      return { id: id, n: MAGNA.teamName(id), i: u ? 'url:' + u : null, g: g, p: p, gf: gf, gc: gc, f: mine.slice(0, 4).map(function (m) { var h = m.home === id; return (h ? m.hs > m.as : m.as > m.hs) ? 'V' : 'D'; }).join(''),
        live: S.matches.some(function (m) { return m.status === 'live' && m.type === 'league' && m.cid === l.id && (m.home === id || m.away === id); }) ? 1 : 0 };
    });
    var cf = l.config && l.config.win != null ? l.config : { win: 3, loss: 0 };
    return { id: l.id, n: MAGNA.compName ? MAGNA.compName(l) : l.name, jw: Number(cf.win) || 0, jl: Number(cf.loss) || 0, jn: '', dv: Number(l.div) || 0, up: Number(l.div) > 1 ? (l.up == null ? 2 : Number(l.up)) : 0, dn: Number(l.div) && last[Number(l.div) + 1] ? (l.down == null ? 2 : Number(l.down)) : 0, c: COL[k % COL.length], z: Math.min(2, Math.max(1, T.length - 1)), T: T };
  }).filter(function (l) { return l.T.length; });
};
