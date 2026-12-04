'use strict';
// Fondo de las páginas de inicio de sesión: estadio de noche ilustrado (gradas, reflectores, pantalla y cancha).
// Uso: MAGNA_STADIUM(contenedor) → agrega <div class="lgx-scene"> con el dibujo (se puede quitar con .remove()).
window.MAGNA_STADIUM = function (host) {
  var seed = 7; function rnd() { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; }
  var W = 1600, H = 900, s = [];
  s.push('<defs>',
    '<linearGradient id="lgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05040b"/><stop offset=".55" stop-color="#140c2a"/><stop offset="1" stop-color="#2a1650"/></linearGradient>',
    '<radialGradient id="lgMoon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f4ffd6"/><stop offset=".7" stop-color="#e2f7a8"/><stop offset="1" stop-color="#c6ff1a" stop-opacity="0"/></radialGradient>',
    '<radialGradient id="lgHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c6ff1a" stop-opacity=".28"/><stop offset="1" stop-color="#c6ff1a" stop-opacity="0"/></radialGradient>',
    '<linearGradient id="lgBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaffb0" stop-opacity=".55"/><stop offset="1" stop-color="#c6ff1a" stop-opacity="0"/></linearGradient>',
    '<radialGradient id="lgField" cx=".5" cy=".35" r=".6"><stop offset="0" stop-color="#4c8f0c"/><stop offset=".55" stop-color="#1f4a0d"/><stop offset="1" stop-color="#0a1806"/></radialGradient>',
    '<linearGradient id="lgStand1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2468"/><stop offset="1" stop-color="#1c1238"/></linearGradient>',
    '<linearGradient id="lgStand2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22163f"/><stop offset="1" stop-color="#0d0919"/></linearGradient>',
    '<linearGradient id="lgScr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b1430"/><stop offset="1" stop-color="#0b0818"/></linearGradient>',
    '</defs>');
  s.push('<rect width="' + W + '" height="' + H + '" fill="url(#lgSky)"/>');
  // estrellas
  s.push('<g class="lgx-stars">'); for (var i = 0; i < 140; i++) { var x = rnd() * W, y = rnd() * 420, r = rnd() < .1 ? 1.8 : .5 + rnd() * .9; s.push('<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + r.toFixed(2) + '" fill="#fff" opacity="' + (.3 + rnd() * .6).toFixed(2) + '"' + (i % 7 === 0 ? ' class="tw" style="animation-delay:' + (rnd() * 4).toFixed(2) + 's"' : '') + '/>'); } s.push('</g>');
  // luna con halo (como el sol de la referencia)
  s.push('<circle cx="1180" cy="130" r="210" fill="url(#lgHalo)"/><circle cx="1180" cy="130" r="78" fill="url(#lgMoon)" opacity=".95"/>');
  // nubes de niebla
  s.push('<g fill="#3b2a6a" opacity=".35"><ellipse cx="300" cy="330" rx="320" ry="44"/><ellipse cx="1260" cy="300" rx="360" ry="50"/><ellipse cx="820" cy="380" rx="420" ry="40"/></g>');
  // haces de los reflectores
  function tower(x, dir) { var top = 170, o = [];
    o.push('<g class="lgx-beam ' + (dir < 0 ? 'l' : 'r') + '" style="transform-origin:' + x + 'px ' + (top + 18) + 'px">');
    [[-1, 1], [0, .8], [1, .65]].forEach(function (b) { var tx = x + dir * (420 + b[0] * 120), o2 = x + (b[0] * 18); o.push('<polygon points="' + (o2 - 14) + ',' + (top + 22) + ' ' + (o2 + 14) + ',' + (top + 22) + ' ' + (tx + 170) + ',' + (H - 140) + ' ' + (tx - 170) + ',' + (H - 140) + '" fill="url(#lgBeam)" opacity="' + b[1] * .55 + '"/>'); });
    o.push('</g>');
    o.push('<rect x="' + (x - 4) + '" y="' + (top + 30) + '" width="8" height="' + (H - top - 200) + '" fill="#0a0714"/>');
    o.push('<rect x="' + (x - 46) + '" y="' + top + '" width="92" height="40" rx="5" fill="#120c22" stroke="#2c2050"/>');
    for (var r2 = 0; r2 < 2; r2++) for (var c = 0; c < 5; c++) o.push('<circle cx="' + (x - 34 + c * 17) + '" cy="' + (top + 11 + r2 * 18) + '" r="6" fill="#f2ffc8"/><circle cx="' + (x - 34 + c * 17) + '" cy="' + (top + 11 + r2 * 18) + '" r="12" fill="#c6ff1a" opacity=".18"/>');
    return o.join(''); }
  s.push(tower(150, 1), tower(1450, -1));
  // gradas lejanas con luces del público
  s.push('<path d="M0 470 Q800 380 1600 470 L1600 640 L0 640 Z" fill="url(#lgStand1)"/>');
  s.push('<g class="lgx-crowd">'); for (var j = 0; j < 520; j++) { var px = rnd() * W, t = px / W, base = 470 - Math.sin(t * Math.PI) * 88, py = base + 14 + rnd() * 140; if (py > 630) continue; var cl = rnd(); s.push('<rect x="' + px.toFixed(0) + '" y="' + py.toFixed(0) + '" width="3" height="3" rx="1" fill="' + (cl < .08 ? '#c6ff1a' : cl < .16 ? '#ff6b2c' : cl < .22 ? '#b07cff' : '#8f7fc4') + '" opacity="' + (.25 + rnd() * .55).toFixed(2) + '"' + (cl < .05 ? ' class="fl" style="animation-delay:' + (rnd() * 3).toFixed(2) + 's"' : '') + '/>'); } s.push('</g>');
  // techo del estadio
  s.push('<path d="M0 452 Q800 360 1600 452 L1600 470 Q800 380 0 470 Z" fill="#0d0919"/><path d="M0 468 Q800 378 1600 468" stroke="#c6ff1a" stroke-opacity=".35" stroke-width="2" fill="none"/>');
  // pantalla gigante
  s.push('<g><rect x="660" y="330" width="280" height="96" rx="8" fill="url(#lgScr)" stroke="#c6ff1a" stroke-opacity=".5" stroke-width="2"/><rect x="666" y="336" width="268" height="84" rx="5" fill="none" stroke="#2c2050"/>',
    '<text x="800" y="372" text-anchor="middle" fill="#c6ff1a" font-family="Inter,Archivo,sans-serif" font-weight="900" font-size="26" letter-spacing="3">MAGNA ARENA</text>',
    '<text x="800" y="402" text-anchor="middle" fill="#ffffff" fill-opacity=".75" font-family="Inter,Archivo,sans-serif" font-weight="600" font-size="14" letter-spacing="4">COMUNIDAD · BRAWL</text>',
    '<rect x="796" y="426" width="8" height="40" fill="#0a0714"/></g>');
  // cancha iluminada
  s.push('<ellipse cx="800" cy="760" rx="760" ry="170" fill="url(#lgField)"/>');
  s.push('<g fill="none" stroke="#eaffc0" stroke-opacity=".32" stroke-width="2"><ellipse cx="800" cy="760" rx="600" ry="120"/><line x1="800" y1="640" x2="800" y2="880"/><ellipse cx="800" cy="760" rx="90" ry="22"/><path d="M230 720 Q260 760 230 800"/><path d="M1370 720 Q1340 760 1370 800"/></g>');
  s.push('<ellipse cx="800" cy="760" rx="760" ry="170" fill="#c6ff1a" opacity=".06" class="lgx-glow"/>');
  // gradas cercanas en silueta
  s.push('<path d="M0 660 Q120 640 260 700 L360 900 L0 900 Z" fill="url(#lgStand2)"/><path d="M1600 660 Q1480 640 1340 700 L1240 900 L1600 900 Z" fill="url(#lgStand2)"/>');
  s.push('<g fill="#07050d">'); for (var k = 0; k < 26; k++) { var hx = k < 13 ? 10 + k * 26 + rnd() * 8 : 1290 + (k - 13) * 26 + rnd() * 8, hy = 820 + rnd() * 30; s.push('<circle cx="' + hx.toFixed(0) + '" cy="' + hy.toFixed(0) + '" r="' + (10 + rnd() * 4).toFixed(1) + '"/><rect x="' + (hx - 13).toFixed(0) + '" y="' + (hy + 8).toFixed(0) + '" width="26" height="80" rx="10"/>'); } s.push('</g>');
  // confeti lima y morado que cae despacio
  s.push('<g class="lgx-conf">'); for (var q = 0; q < 26; q++) s.push('<rect x="' + (rnd() * W).toFixed(0) + '" y="-20" width="6" height="10" rx="1.5" fill="' + (q % 3 ? '#c6ff1a' : '#b07cff') + '" style="animation-delay:-' + (rnd() * 14).toFixed(1) + 's;animation-duration:' + (10 + rnd() * 8).toFixed(1) + 's"/>'); s.push('</g>');
  // fondo: ilustración de la arena (castillo flotante y estandartes). El dibujo de arriba queda solo como respaldo.
  var art = '<picture class="lgx-art"><source media="(max-width:640px)" srcset="img/login-arena-m.webp"><source media="(max-width:1200px)" srcset="img/login-arena-sm.webp"><img src="img/login-arena.webp" alt="" decoding="async" fetchpriority="high"></picture>';
  var conf = []; for (var q2 = 0; q2 < 22; q2++) conf.push('<rect x="' + (rnd() * W).toFixed(0) + '" y="-20" width="6" height="10" rx="1.5" fill="' + (q2 % 3 ? '#ffd76a' : '#b07cff') + '" style="animation-delay:-' + (rnd() * 14).toFixed(1) + 's;animation-duration:' + (10 + rnd() * 8).toFixed(1) + 's"/>');
  var w = document.createElement('div'); w.className = 'lgx-scene'; w.setAttribute('aria-hidden', 'true');
  var sp = []; for (var k3 = 0; k3 < 26; k3++) sp.push('<i style="left:' + (rnd() * 100).toFixed(1) + '%;top:' + (40 + rnd() * 55).toFixed(1) + '%;animation-delay:-' + (rnd() * 8).toFixed(1) + 's;animation-duration:' + (6 + rnd() * 6).toFixed(1) + 's;--s:' + (2 + rnd() * 4).toFixed(1) + 'px"></i>');
  var hero = '<div class="lgx-hero"><small>Magna Arena · Temporada 2026</small><b>La arena<br>te <em>espera</em></b><p>Partidos en vivo, torneos, fichajes y tus Bits, todo en un lugar.</p><ul><li>⚔️ Torneos</li><li>👑 Ranking</li><li>🪙 Bits</li></ul></div>';
  w.innerHTML = art + '<div class="lgx-ray"></div><div class="lgx-sp">' + sp.join('') + '</div>' + hero + '<svg class="lgx-cf" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMax slice"><g class="lgx-conf">' + conf.join('') + '</g></svg>';
  host.insertBefore(w, host.firstChild);
  // un poco de profundidad: el fondo sigue al mouse (o al giro del celular, si lo hay)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { var im = w.querySelector('.lgx-art img'), raf = 0;
    addEventListener('pointermove', function (e) { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; var x = (e.clientX / innerWidth - .5), y = (e.clientY / innerHeight - .5); w.style.setProperty('--px', (-x * 18).toFixed(1) + 'px'); w.style.setProperty('--py', (-y * 12).toFixed(1) + 'px'); }); }, { passive: true }); }
  return w;
};
