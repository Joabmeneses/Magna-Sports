'use strict';
// Cuadro de eliminatorias estilo «broadcast»: cada cruce con su número (C1, S2, GF), fecha y formato,
// marcador a la izquierda de cada equipo (el ganador en blanco), escudo y nombre, líneas que unen las rondas
// y un panel de campeón al final. Lo usan OmegaCup / Supernova (copa.js), Torneos (competiciones.js) y el Mundial.
//
// MAGNA_BRACKET({
//   title, sub, acc,            // título, subtítulo y color de acento (opcional)
//   bo,                         // partidas por serie (3 → «BO3»)
//   rounds: [{ name, ties: [{ a, b, sa, sb, win, live, bye, at, href, legs:[[nombre, texto, href]], note, feed:[txtA, txtB] }] }],
//   champion, trophy,           // id del campeón y foto del trofeo (opcional)
//   cup                         // nombre de la copa para el panel del campeón
// }) → elemento listo para insertar.
(function () {
  if (!document.getElementById('nbk-css')) { var l = document.createElement('link'); l.id = 'nbk-css'; l.rel = 'stylesheet'; l.href = 'bracket.css?v=2'; document.head.appendChild(l); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var NS = 'http://www.w3.org/2000/svg';
  var PRE = { 'Dieciseisavos de final': 'DS', 'Octavos de final': 'OC', 'Cuartos de final': 'C', 'Semifinales': 'S', 'Final': 'GF' };
  var SHORT = { 'Dieciseisavos de final': 'Dieciseisavos', 'Octavos de final': 'Octavos', 'Cuartos de final': 'Cuartos', 'Semifinales': 'Semifinales', 'Final': 'Gran final' };
  var DF = null; try { DF = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) {}
  function when(s) { if (!s) return 'Por programar'; var d = new Date(String(s).replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? '' : 'Z')); if (isNaN(d)) return String(s); return (DF ? DF.format(d) : d.toLocaleString('es')).replace(/\./g, '').replace(',', ' ·'); }
  function name(id) { return id == null ? '' : MAGNA.teamName(id); }
  function color(id) { try { return MAGNA.teamColor ? MAGNA.teamColor(id) : '#666'; } catch (e) { return '#666'; } }
  function crest(id, big) { var c = el('span', 'nbk-cr' + (big ? ' big' : '')); if (id == null) { c.classList.add('q'); c.textContent = '?'; return c; }
    c.style.setProperty('--tc', color(id)); var u = MAGNA.crestUrl ? MAGNA.crestUrl(id) : null, ini = String(name(id)).slice(0, 2).toUpperCase();
    if (u) { var im = el('img'); im.src = u; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.onerror = function () { im.remove(); c.textContent = ini; }; c.appendChild(im); } else c.textContent = ini; return c; }

  // Ordena las rondas como árbol: los dos cruces que alimentan al cruce j de la ronda siguiente quedan en 2j y 2j+1.
  function treeOrder(R) {
    for (var r = R.length - 1; r > 0; r--) { var nx = R[r].ties, pv = R[r - 1].ties.slice(), out = [];
      var adv = function (t) { return t.win != null ? [t.win] : t.bye ? [t.a] : [t.a, t.b]; };
      nx.forEach(function (t) { [t.a, t.b].forEach(function (id) { var k = -1; if (id != null) pv.forEach(function (p, i) { if (k < 0 && p && adv(p).indexOf(id) >= 0) k = i; }); if (k >= 0) { out.push(pv[k]); pv[k] = null; } else out.push(undefined); }); });
      var rest = pv.filter(function (p) { return p; }); out = out.map(function (p) { return p || rest.shift(); }).filter(function (p) { return p; }).concat(rest);
      R[r - 1].ties = out; }
    return R; }

  function row(t, side, k) {
    var id = side ? t.b : t.a, sc = side ? t.sb : t.sa, done = t.win != null, w = done && t.win === id, tbd = id == null;
    var r = el(tbd ? 'div' : 'a', 'nbk-row' + (w ? ' w' : done ? ' l' : '') + (tbd ? ' tbd' : '')); if (!tbd) { r.href = 'equipo.html?id=' + id; r.dataset.t = id; r.style.setProperty('--tc', color(id)); }
    r.appendChild(el('b', 'nbk-sc', sc == null || sc === '' ? (t.bye ? '' : '–') : String(sc)));
    r.appendChild(crest(id));
    r.appendChild(el('span', 'nbk-nm', tbd ? (t.feed && t.feed[side] || 'Por definir') : name(id)));
    if (w) r.appendChild(el('i', 'nbk-ok', '▸'));
    return r; }

  function card(t, label, bo, delay) {
    var c = el('div', 'nbk-m' + (t.live ? ' live' : '') + (t.win != null ? ' done' : '') + (t.bye ? ' bye' : '')); c.style.setProperty('--d', delay + 'ms');
    var box = el(t.href ? 'a' : 'div', 'nbk-box'); if (t.href) box.href = t.href;
    var top = el('div', 'nbk-top'), tl = el('span'); tl.appendChild(el('i', 'nbk-lb', label)); tl.appendChild(el('span', 'nbk-wh', t.top ? t.top : t.live ? '● En vivo' : t.bye ? 'Pase directo' : t.win != null ? (t.at ? when(t.at) : 'Finalizada') : when(t.at))); top.appendChild(tl); if (!t.bye) top.appendChild(el('em', null, bo)); box.appendChild(top);
    var rows = el('div', 'nbk-rows'); rows.appendChild(row(t, 0)); if (!t.bye) rows.appendChild(row(t, 1)); box.appendChild(rows);
    if ((t.legs && t.legs.length) || t.note) { var ft = el('div', 'nbk-ft'); (t.legs || []).forEach(function (g) { var x = el(g[2] ? 'a' : 'span', null); if (g[2]) x.href = g[2]; x.appendChild(el('small', null, g[0])); x.appendChild(document.createTextNode(' ' + g[1])); ft.appendChild(x); }); if (t.note) ft.appendChild(el('span', 'nbk-note', t.note)); box.appendChild(ft); }
    c.appendChild(box);
    // los enlaces de los equipos van dentro de la tarjeta: no anidar <a>
    if (t.href) { rows.querySelectorAll('a.nbk-row').forEach(function (a) { var d = el('div', a.className); d.dataset.t = a.dataset.t; d.style.cssText = a.style.cssText; while (a.firstChild) d.appendChild(a.firstChild); a.replaceWith(d); }); }
    return c; }

  window.MAGNA_BRACKET = function (o) {
    var R = treeOrder((o.rounds || []).map(function (r) { return { name: r.name, ties: r.ties.slice() }; })), bo = o.bo > 1 ? 'BO' + o.bo : 'BO1';
    var root = el('section', 'nbk' + (R.length >= 4 ? ' many' : '')); if (o.acc) root.style.setProperty('--acc', o.acc);
    var hd = el('header', 'nbk-hd'), lg = el('img', 'nbk-logo'); lg.src = 'logo-sm.webp'; lg.alt = ''; hd.appendChild(lg);
    var tt = el('div', 'nbk-tt'); tt.appendChild(el('b', null, o.title || 'Eliminatorias')); tt.appendChild(el('small', null, o.sub || 'Playoffs')); hd.appendChild(tt);
    var live = R.some(function (r) { return r.ties.some(function (t) { return t.live; }); });
    hd.appendChild(el('span', 'nbk-st' + (live ? ' live' : o.champion != null ? ' end' : o.prov ? ' prov' : ''), live ? '● En vivo' : o.champion != null ? '🏆 Terminado' : o.prov ? 'Provisional' : 'En juego')); if (o.prov) root.classList.add('prov');
    if (window.MAGNA_SHARE) hd.appendChild(MAGNA_SHARE.button('Imagen', function () { return { kind: 'bracket', title: o.title || 'Eliminatorias', kicker: o.cup && o.cup !== o.title ? o.cup : 'Eliminatoria', sub: o.sub, bo: o.bo, acc: o.acc, champion: o.champion, trophy: o.trophy,
      rounds: R.map(function (r) { return { name: r.name, ties: r.ties.map(function (t) { return { a: t.a, b: t.b, sa: t.sa, sb: t.sb, win: t.win, live: t.live, bye: t.bye, feed: t.feed }; }) }; }) }; }));
    root.appendChild(hd);
    var sc = el('div', 'nbk-scroll'), gr = el('div', 'nbk-grid'), svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'nbk-ln'); svg.setAttribute('aria-hidden', 'true'); gr.appendChild(svg);
    var cols = [];
    R.forEach(function (r, ri) { var col = el('div', 'nbk-col'), rh = el('div', 'nbk-rh'), pre = PRE[r.name] || 'R' + (ri + 1);
      rh.appendChild(el('b', null, SHORT[r.name] || r.name)); var real = r.ties.filter(function (t) { return !t.bye; }); rh.appendChild(el('small', null, real.length + (real.length === 1 ? ' serie' : ' series'))); col.appendChild(rh);
      var body = el('div', 'nbk-cb'), k = 0; r.ties.forEach(function (t, i) { var slot = el('div', 'nbk-slot'), lab = t.bye ? '—' : pre === 'GF' ? 'GF' : pre + (++k); slot.appendChild(card(t, lab, bo, ri * 160 + i * 55)); body.appendChild(slot); });
      col.appendChild(body); gr.appendChild(col); cols.push(body); });
    // campeón
    var cc = el('div', 'nbk-col nbk-chc'), ch = el('div', 'nbk-ch' + (o.champion != null ? ' has' : '')); ch.style.setProperty('--d', R.length * 160 + 120 + 'ms');
    if (o.champion != null) { ch.style.setProperty('--tc', color(o.champion)); ch.appendChild(el('i', 'nbk-shine')); ch.appendChild(crest(o.champion, true)); ch.appendChild(el('b', null, name(o.champion))); ch.appendChild(el('small', null, 'Campeón' + (o.cup ? ' · ' + o.cup : ''))); }
    else { if (o.trophy) { var ti = el('img', 'nbk-tro'); ti.src = o.trophy; ti.alt = ''; ch.appendChild(ti); } else ch.appendChild(el('span', 'nbk-q', '🏆')); ch.appendChild(el('b', null, '¿Quién será?')); ch.appendChild(el('small', null, 'Campeón por definir')); }
    cc.appendChild(ch); gr.appendChild(cc);
    sc.appendChild(gr); root.appendChild(sc);
    var ft = el('footer', 'nbk-fo'); ft.appendChild(el('span', null, 'Magna Arena')); ft.appendChild(el('span', null, 'Toca una serie para ver el partido · pasa el dedo sobre un equipo para ver su camino')); root.appendChild(ft);

    // líneas entre rondas (se redibujan si cambia el tamaño)
    function draw() { var gb = gr.getBoundingClientRect(); if (!gb.width) return; svg.setAttribute('width', gr.scrollWidth); svg.setAttribute('height', gr.scrollHeight); svg.innerHTML = '';
      var box = function (s) { var b = s.querySelector('.nbk-box').getBoundingClientRect(); return { l: b.left - gb.left, r: b.right - gb.left, y: b.top - gb.top + b.height / 2 }; };
      for (var r = 0; r < cols.length - 1; r++) { var A = cols[r].children, B = cols[r + 1].children;
        for (var j = 0; j < B.length; j++) { var to = box(B[j]); [A[2 * j], A[2 * j + 1]].forEach(function (s, k) { if (!s) return; var fr = box(s), mx = fr.r + (to.l - fr.r) / 2, t = R[r].ties[2 * j + k], adv = t && (t.win != null || t.bye);
          var p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M' + fr.r + ' ' + fr.y + ' H' + mx + ' V' + to.y + ' H' + to.l); p.setAttribute('class', adv ? 'w' : ''); p.style.setProperty('--d', (r * 160 + 300) + 'ms');
          if (adv) p.dataset.t = t.win != null ? t.win : t.a; svg.appendChild(p); }); } }
      if (cols.length) { var last = cols[cols.length - 1].children[0], chb = ch.getBoundingClientRect(); if (last) { var f = box(last), cy = chb.top - gb.top, y2 = f.y > cy + 20 && f.y < cy + chb.height - 20 ? f.y : cy + chb.height / 2, p2 = document.createElementNS(NS, 'path'); p2.setAttribute('d', 'M' + f.r + ' ' + f.y + ' H' + (f.r + (chb.left - gb.left - f.r) / 2) + ' V' + y2 + ' H' + (chb.left - gb.left)); p2.setAttribute('class', o.champion != null ? 'w' : ''); if (o.champion != null) p2.dataset.t = o.champion; p2.style.setProperty('--d', (cols.length * 160 + 300) + 'ms'); svg.appendChild(p2); } }
      svg.querySelectorAll('path').forEach(function (p) { var L = Math.ceil(p.getTotalLength ? p.getTotalLength() : 400); p.style.setProperty('--len', L); }); }
    var pend = 0; function later() { cancelAnimationFrame(pend); pend = requestAnimationFrame(draw); }
    if (window.ResizeObserver) new ResizeObserver(later).observe(gr); else addEventListener('resize', later);
    root.querySelectorAll('img').forEach(function (im) { if (!im.complete) im.addEventListener('load', later); });
    setTimeout(later, 30);
    // resaltar el camino de un equipo
    gr.addEventListener('mouseover', function (e) { var r = e.target.closest('[data-t]'); hl(r ? r.dataset.t : null); });
    gr.addEventListener('mouseleave', function () { hl(null); });
    function hl(id) { if (root._hl === id) return; root._hl = id; root.classList.toggle('hl', id != null); root.querySelectorAll('.on').forEach(function (x) { x.classList.remove('on'); }); if (id == null) return; root.querySelectorAll('[data-t="' + id + '"]').forEach(function (x) { x.classList.add('on'); }); }
    // en el celular, empezar por la ronda que se está jugando
    root.scrollToRound = function (i) { var c = gr.children[i + 1]; if (c) sc.scrollLeft = c.offsetLeft - 8; };
    return root; };
  window.MAGNA_BRACKET.when = when;
})();
