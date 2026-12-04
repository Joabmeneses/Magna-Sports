'use strict';
// Detalles del estilo editorial (body.tv). Solo agrega piezas visuales: no cambia lo que hace cada página.
(function () {
  var B = document.body; if (!B.classList.contains('tv')) return;
  function ready(f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function S() { return window.MAGNA && MAGNA.S; }

  // ---------- barra fina sobre el menú: edición, hora local y partidos en vivo ----------
  var DF = null; try { DF = new Intl.DateTimeFormat('es', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) {}
  function micro() { var hd = document.querySelector('header.mn'); if (!hd || hd.querySelector('.tvx-mb')) return;
    var mb = el('div', 'tvx-mb'), a = el('span', 'l', 'Magna Arena — Ed. 2026'), c = el('span', 'c'), r = el('a', 'r'); r.href = 'index.html';
    mb.appendChild(a); mb.appendChild(c); mb.appendChild(r); hd.insertBefore(mb, hd.firstChild);
    function tick() { c.textContent = DF ? DF.format(new Date()).replace(/\./g, '').replace(',', ' ·') + ' · hora local' : '';
      var n = 0; try { n = (S().matches || []).filter(function (m) { return m.status === 'live'; }).length; } catch (e) {}
      r.textContent = n ? '● ' + n + (n === 1 ? ' partido en vivo' : ' partidos en vivo') : 'Sin partidos en vivo'; r.classList.toggle('on', !!n); }
    tick(); setInterval(tick, 30000); addEventListener('magna:update', tick); }

  // ---------- franja morada que corre (inicio) ----------
  function strip() { var m = document.querySelector('main'); if (!m || document.querySelector('.tvq')) return;
    var words = ['Partidos', 'Torneos', 'Champions', 'Mundial', 'Ranking', 'Fichajes', 'Eventos', 'Comunidad'], one = words.map(function (w, i) { return (i % 3 === 1 ? '<em>' + w + '</em>' : w) + '<i>/</i>'; }).join('');
    var q = el('div', 'tvq'); q.setAttribute('aria-hidden', 'true'); q.innerHTML = '<span>' + one + one + one + one + '</span>';
    var tz = m.querySelector('.mn-tz'); if (tz) tz.after(q); else m.insertBefore(q, m.firstChild); }

  // ---------- apuestas: cifras de la cartelera y colores de cada equipo ----------
  function byName(n) { var t = null; try { n = String(n || '').trim().toLowerCase(); t = (S().teams || []).filter(function (x) { return String(x.name).toLowerCase() === n; })[0]; } catch (e) {} return t; }
  function col(n) { var t = byName(n); try { return t ? MAGNA.teamColor(t.id) : '#7c4dff'; } catch (e) { return '#7c4dff'; } }
  function bets() { var cards = document.getElementById('cards'), top = document.querySelector('main section.top'); if (!cards || !top) return;
    var hs = top.querySelector('.tvx-hs'); if (!hs) { hs = el('aside', 'tvx-hs'); hs.setAttribute('aria-label', 'La cartelera de hoy'); top.appendChild(hs); }
    function paint() { var M = [].slice.call(cards.querySelectorAll('.mt')), live = 0, best = 0, bestT = '';
      M.forEach(function (c, i) { var n = c.querySelectorAll('.tms .nm'); if (n.length === 2) { c.style.setProperty('--hc', col(n[0].textContent)); c.style.setProperty('--ac', col(n[1].textContent)); }
        if (c.classList.contains('live')) live++;
        c.querySelectorAll('.ob').forEach(function (o) { var v = parseFloat(String((o.querySelector('b') || {}).textContent || '').replace(',', '.')); if (v > best) { best = v; bestT = (o.classList.contains('h') ? n[0] : n[1] || n[0] || {}).textContent || ''; } });
        c.classList.toggle('tvx-ft', i === 0); });
      hs.innerHTML = '';
      [[String(M.length).padStart(2, '0'), M.length === 1 ? 'Partido en cartelera' : 'Partidos en cartelera'], [best ? best.toFixed(2).replace('.', ',') : '—', best ? 'Cuota más alta · ' + bestT : 'Cuota más alta'], [String(live).padStart(2, '0'), live === 1 ? 'Partido en vivo' : 'Partidos en vivo']].forEach(function (x, k) {
        var d = el('div', 'k' + k); d.appendChild(el('b', null, x[0])); d.appendChild(el('small', null, x[1])); hs.appendChild(d); }); }
    paint(); var pend = 0; new MutationObserver(function () { clearTimeout(pend); pend = setTimeout(paint, 60); }).observe(cards, { childList: true, subtree: true, characterData: true }); }

  // agenda: la foto de cada franja según la competición
  function agenda() { var L = document.getElementById('list'); if (!L) return;
    function paint() { [].forEach.call(L.querySelectorAll('.ev'), function (e) { var c = ((e.querySelector('.cat') || {}).textContent || '').toLowerCase(), b = /champions/.test(c) ? 'champions' : /mundial/.test(c) ? 'mundial' : /omega/.test(c) ? 'omega' : /nova/.test(c) ? 'starnova' : /amistos/.test(c) ? 'amistoso' : 'liga'; e.style.setProperty('--img', 'url("img/bn-' + b + '-sm.webp")'); }); }
    paint(); new MutationObserver(function () { paint(); }).observe(L, { childList: true }); }
  ready(function () { micro(); if (B.classList.contains('es')) strip(); if (B.classList.contains('apx')) bets(); if (B.classList.contains('agx')) agenda(); });
})();
