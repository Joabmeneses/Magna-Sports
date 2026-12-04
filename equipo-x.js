'use strict';
// Perfil del equipo (diseño nuevo): lo acomoda como una revista abierta. Página 01 (ficha, jugadores, vitrina) y
// página 02 (partidos, estadísticas, competiciones), con el escudo grande en el pliegue. Mueve los bloques que ya
// pinta equipo-perfil.js, así que seguir, compartir, partidos y enlaces funcionan igual.
(function () {
  var main = document.getElementById('eq'); if (!main) return;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var busy = false;
  function teamId() { var q = Number(new URLSearchParams(location.search).get('id')); return q || null; }
  function lay() { if (busy) return; var secs = [].slice.call(main.children).filter(function (x) { return x.matches && (x.matches('section.tp-sc') || x.matches('.tp-st') || x.matches('.tp-hl')); }); if (!secs.length) return;
    busy = true;
    var L = main.querySelector(':scope > .ex-sp') || el('div', 'ex-sp'), l = L.querySelector('.ex-l') || el('div', 'ex-l'), r = L.querySelector('.ex-r') || el('div', 'ex-r');
    if (!L.parentNode) { L.appendChild(l); L.appendChild(r); main.appendChild(L); var tl = el('span', 'ex-pg l', 'Equipo | 01'), tr = el('span', 'ex-pg r', 'Equipo | 02'); l.appendChild(tl); r.appendChild(tr); }
    var st = main.querySelector(':scope > .tp-st'), hl = main.querySelector(':scope > .tp-hl'), S = [].slice.call(main.querySelectorAll(':scope > section.tp-sc'));
    function title(s) { var h = s.querySelector('h2'); return h ? h.textContent.trim().toLowerCase() : ''; }
    if (st) { var box = l.querySelector('.ex-fi') || el('div', 'ex-fi'); if (!box.parentNode) { box.appendChild(el('b', 'ex-lb', 'Ficha')); l.insertBefore(box, l.children[1] || null); } box.appendChild(st); }
    if (hl) l.insertBefore(hl, (l.querySelector('.ex-fi') || {}).nextSibling || null);
    S.forEach(function (s) { var t = title(s); s.classList.add('ex-' + (t.indexOf('jugador') >= 0 ? 'jg' : t.indexOf('partido') >= 0 ? 'pt' : t.indexOf('estad') >= 0 ? 'es' : t.indexOf('vitrina') >= 0 ? 'vt' : 'ot'));
      (/jugador|vitrina/.test(t) ? l : r).appendChild(s); });
    // escudo grande en el pliegue de la revista
    if (!L.querySelector('.ex-big')) { var av = main.querySelector('.tp-av'), big = el('div', 'ex-big'); if (av) { var c = av.cloneNode(true); c.className = 'ex-bc'; big.appendChild(c); } L.insertBefore(big, r); }
    busy = false; }
  new MutationObserver(function () { if (!busy) setTimeout(lay, 0); }).observe(main, { childList: true });
  lay();
})();
