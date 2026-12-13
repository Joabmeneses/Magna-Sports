'use strict';
// Dorsales en el casillero: la camiseta de cada jugador del "perchero del plantel" lleva el número
// que le puso su DT (jugador.num). Si no tiene, se le da el primer número libre del equipo.
(function () {
  function players() { return (window.MAGNA && MAGNA.S && MAGNA.S.players) || []; }
  function patch(root) {
    [].slice.call((root || document).querySelectorAll('.lk-rail')).forEach(function (rail) {
      var js = [].slice.call(rail.querySelectorAll('.lk-j')), P = players(), items = [];
      js.forEach(function (a) { var m = /[?&]id=([^&]+)/.exec(a.getAttribute('href') || ''), id = m ? decodeURIComponent(m[1]) : null, p = null;
        for (var i = 0; i < P.length; i++) if (String(P[i].id) === id) { p = P[i]; break; } items.push({ a: a, p: p }); });
      var used = {}; items.forEach(function (x) { var n = x.p && Number(x.p.num); if (n >= 1 && n <= 99 && n === Math.floor(n) && !used[n]) { used[n] = 1; x.n = n; } });
      var next = 1; items.forEach(function (x) { if (x.n) return; while (used[next]) next++; x.n = next; used[next] = 1; });
      items.forEach(function (x) { var tx = [].slice.call(x.a.querySelectorAll('svg text')).filter(function (t) { return t.getAttribute('font-size') === '42'; })[0]; if (tx) tx.textContent = String(x.n); });
    });
  }
  new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) { var n = ms[i].addedNodes[j]; if (n.nodeType === 1 && (n.classList.contains('lk-ov') || n.querySelector && n.querySelector('.lk-rail'))) { patch(n); return; } } }).observe(document.body, { childList: true });
  patch();
})();
