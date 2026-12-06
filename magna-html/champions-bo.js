'use strict';
// Champions: muestra que las llaves (play-off y eliminatoria) se juegan al mejor de 5, o el BO elegido en el panel.
(function () {
  var CFG = window.MAGNA_CH_CFG, T = CFG && MAGNA.S.tournaments.filter(function (t) { return t.id === CFG.id; })[0], KB = (T && T.ko_bo) || 5;
  function run() { var sb = document.querySelector('.top .sub'); if (sb && /partido único/i.test(sb.textContent)) sb.textContent = sb.textContent.replace(/a partido único/i, 'en series al mejor de ' + KB + ' (BO' + KB + ')').replace(/partido único/i, 'series BO' + KB);
    var lk = document.querySelector('.lockko .lk-s'); if (lk) [].forEach.call(lk.querySelectorAll('span'), function (s) { if (/Partido único/.test(s.innerHTML)) s.innerHTML = s.innerHTML.replace('Partido único', 'Serie BO' + KB); });
    var bar = document.querySelector('#p2 .bar2'); if (bar && !document.querySelector('.ch-bo')) { var b = document.createElement('span'); b.className = 'ch-bo'; b.textContent = 'Llaves al mejor de ' + KB + ' · BO' + KB; b.style.cssText = 'display:inline-flex;align-items:center;padding:6px 12px;margin-right:10px;border-radius:999px;border:2px solid #0d0d10;background:#c6ff1a;color:#0d0d10;font:800 11px "JetBrains Mono",monospace;letter-spacing:.08em;text-transform:uppercase'; bar.insertBefore(b, bar.firstChild); } }
  run(); var rt = null; addEventListener('magna:update', function () { clearTimeout(rt); rt = setTimeout(run, 700); });
})();
