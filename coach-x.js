'use strict';
// Panel del coach (diseño nuevo): lomo del «manual» y título de capítulo sobre el contenido. Solo decora lo que pinta mi-equipo.js.
(function () {
  var app = document.getElementById('app'), main = app && app.parentNode; if (!app) return;
  var SUB = { 'alineación': 'Quién sale a la cancha', 'economía': 'Caja, sueldos y premios', 'plantilla': 'Tu equipo, jugador por jugador', 'mercado': 'Fichajes y préstamos', 'ofertas': 'Lo que te ofrecen y lo que ofreces', 'amistosos': 'Partidos para probar' };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var busy = false;
  function deco() { if (busy) return; busy = true;
    var h1 = app.querySelector('.ce-tx h1'), name = h1 ? h1.textContent.trim() : 'Mi equipo';
    var sp = main.querySelector('.cx-sp'); if (!sp) { sp = el('div', 'cx-sp'); sp.setAttribute('aria-hidden', 'true'); main.insertBefore(sp, main.firstChild); }
    sp.innerHTML = ''; sp.appendChild(el('em', null, 'DT')); sp.appendChild(el('b', null, name)); sp.appendChild(el('small', null, 'Manual del coach · Ed. 2026')); sp.appendChild(el('i')); sp.appendChild(el('u'));
    var tabs = app.querySelector(':scope > .tabs'), on = tabs && tabs.querySelector('button.on'), body = tabs && tabs.nextElementSibling;
    if (on && body && !body.querySelector(':scope > .cx-ch')) { var t = on.childNodes[0] ? on.childNodes[0].textContent.trim() : on.textContent.trim(), k = t.toLowerCase(), n = [].indexOf.call(tabs.querySelectorAll('button'), on) + 1;
      var ch = el('div', 'cx-ch'), w = el('div'); w.appendChild(el('small', null, 'Capítulo ' + String(n).padStart(2, '0') + ' — ' + (SUB[k] || name))); w.appendChild(el('h2', null, t)); ch.appendChild(w); body.insertBefore(ch, body.firstChild); }
    busy = false; }
  new MutationObserver(function () { if (!busy) setTimeout(deco, 0); }).observe(app, { childList: true, subtree: false });
  deco();
})();
