'use strict';
// Banner animado de un equipo (página de equipo y vista previa del panel).
// Datos en el equipo: banner (URL pública en Supabase Storage), bannerFx (brillo | flotar | neon | ninguno), bannerC (color del brillo).
window.TEAM_BANNER = (function () {
  var FX = { brillo: '✨ Brillo', flotar: '🌟 Flotar con destellos', neon: '💡 Neón parpadeante', fuego: '🔥 Fuego y humo', rayos: '⚡ Rayos y glitch', holo: '🌈 Holográfico', lluvia: '🌧️ Lluvia', nieve: '❄️ Nieve', confeti: '🎉 Confeti', aurora: '🌌 Aurora boreal', galaxia: '🌠 Galaxia y estrellas fugaces', niebla: '🌫️ Niebla', chispas: '✴️ Chispas', burbujas: '🫧 Burbujas', petalos: '🌸 Pétalos', matrix: '💻 Código Matrix', fuegos: '🎆 Fuegos artificiales', laser: '🔦 Escáner láser', latido: '💓 Latido', ninguno: 'Sin animación' };
  var FIT = { fundir: 'Fundir los bordes con el fondo', completo: 'Mostrar la imagen completa' };
  function rgb(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return [139, 92, 246]; var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function h(t, c) { var e = document.createElement(t); if (c) e.className = c; return e; }
  function render(t, opt) { if (!t || !t.banner) return null; opt = opt || {};
    var fx = fxOf(t), fit = FIT[t.bannerFit] ? t.bannerFit : 'fundir', w = h('section', 'tb tb-' + fx + ' tb-' + fit), c = rgb(t.bannerC), L = c.map(function (v) { return Math.round(v + (255 - v) * .45); });
    w.style.setProperty('--tb', 'rgb(' + c.join(',') + ')'); w.style.setProperty('--tb-s', 'rgba(' + c.join(',') + ',.55)'); w.style.setProperty('--tb-f', 'rgba(' + c.join(',') + ',.16)'); w.style.setProperty('--tb-l', 'rgb(' + L.join(',') + ')'); w.setAttribute('aria-label', 'Banner de ' + (t.name || 'equipo'));
    var bg = h('div', 'tb-bg'); bg.style.backgroundImage = 'url("' + t.banner + '")'; w.appendChild(bg); w.appendChild(h('div', 'tb-rays'));
    var sp = h('div', 'tb-sp'); for (var i = 0; i < 14; i++) { var s = h('i'); s.style.left = (5 + (i * 37) % 90) + '%'; s.style.top = (8 + (i * 53) % 84) + '%'; s.style.animationDelay = (i * .37 % 3).toFixed(2) + 's'; s.style.setProperty('--z', (0.6 + (i % 4) * 0.25).toFixed(2)); sp.appendChild(s); } w.appendChild(sp);
    var art = h('div', 'tb-art'), im = h('img', 'tb-img'); im.src = t.banner; im.alt = 'Banner de ' + (t.name || 'equipo'); im.decoding = 'async'; if (!opt.eager) im.loading = 'lazy'; art.appendChild(im); w.appendChild(art);
    w.appendChild(h('div', 'tb-shine')); var fl2 = fxLayer(fx, t); if (fl2) w.appendChild(fl2); deco(w, t); return w; }
  // portada: la imagen va de fondo dentro del contenedor (la portada del equipo), detrás del escudo y el nombre
  var POS = { center: 'Centro', top: 'Arriba', bottom: 'Abajo' };
  function cover(box, t) { if (!box || !t) return box; if (t.bannerOff) return box; if (!t.banner) return auto(box, t); var fx = fxOf(t), c = rgb(t.bannerC), L = c.map(function (v) { return Math.round(v + (255 - v) * .45); });
    box.classList.add('tbh', 'tbh-' + fx); box.style.setProperty('--tb', 'rgb(' + c.join(',') + ')'); box.style.setProperty('--tb-s', 'rgba(' + c.join(',') + ',.55)'); box.style.setProperty('--tb-f', 'rgba(' + c.join(',') + ',.18)'); box.style.setProperty('--tb-l', 'rgb(' + L.join(',') + ')');
    var lay = h('div', 'tbh-l'), bl = h('div', 'tbh-blur'), im = h('div', 'tbh-img'); bl.style.backgroundImage = 'url("' + t.banner + '")'; lay.appendChild(bl);
    var probe = new Image(); probe.onload = function () { var ar = probe.naturalWidth / Math.max(1, probe.naturalHeight); box.style.setProperty('--tbar', ar.toFixed(3)); box.classList.toggle('tbh-side', ar < 1.7); }; probe.src = t.banner; box.classList.add('tbh-side'); im.style.backgroundImage = 'url("' + t.banner + '")'; im.style.backgroundPosition = 'center ' + (POS[t.bannerPos] ? t.bannerPos : 'center'); lay.appendChild(im); lay.appendChild(h('div', 'tbh-glow')); lay.appendChild(h('div', 'tbh-shade')); lay.appendChild(h('div', 'tb-shine'));
    var sp = h('div', 'tb-sp'); for (var i = 0; i < 12; i++) { var s = h('i'); s.style.left = (52 + (i * 31) % 46) + '%'; s.style.top = (6 + (i * 53) % 80) + '%'; s.style.animationDelay = (i * .41 % 3).toFixed(2) + 's'; s.style.setProperty('--z', (0.6 + (i % 4) * 0.25).toFixed(2)); sp.appendChild(s); } lay.appendChild(sp); var fl0 = fxLayer(fx, t); if (fl0) lay.appendChild(fl0); deco(box, t);
    box.insertBefore(lay, box.firstChild); return box; }
  // ---------- banner automático estilo grafiti con el nombre del equipo (sin subir imágenes) ----------
  function hsl(c) { var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, s2 = 0, hh = 0; if (mx !== mn) { var d = mx - mn; s2 = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; } return [hh, s2, l]; }
  function vivid(hex) { var c = rgb(hex), x = hsl(c); return 'hsl(' + Math.round(x[0]) + ',' + Math.max(75, Math.round(x[1] * 100)) + '%,' + Math.min(62, Math.max(52, Math.round(x[2] * 100))) + '%)'; }
  function seed(str) { var x = 0; for (var i = 0; i < str.length; i++) x = (x * 31 + str.charCodeAt(i)) % 9973; return function () { x = (x * 7919 + 13) % 9973; return x / 9973; }; }
  function graffiti(t) { var name = String(t.name || 'Equipo').toUpperCase().replace(/\s+/g, ' ').slice(0, 14), r = seed(name), w = h('div', 'gfx'), word = h('div', 'gfx-w'); word.setAttribute('aria-hidden', 'true');
    var n = name.replace(/ /g, '').length || 1; w.style.setProperty('--n', n);
    name.split('').forEach(function (ch, i) { if (ch === ' ') { word.appendChild(h('span', 'gfx-sp')); return; } var l = h('span', 'gfx-l'); l.textContent = ch; l.dataset.c = ch;
      l.style.setProperty('--r', ((r() - .5) * 14).toFixed(1) + 'deg'); l.style.setProperty('--y', ((r() - .5) * 18).toFixed(0) + 'px'); l.style.setProperty('--k', (0.9 + r() * .22).toFixed(2)); l.style.setProperty('--d', (i * .09).toFixed(2) + 's'); word.appendChild(l); });
    var st = h('i', 'gfx-star'); st.innerHTML = '<svg viewBox="0 0 40 40"><path d="M20 0C21.5 13 27 18.5 40 20 27 21.5 21.5 27 20 40 18.5 27 13 21.5 0 20 13 18.5 18.5 13 20 0Z"/></svg>'; w.appendChild(h('div', 'gfx-dots')); w.appendChild(word); w.appendChild(st);
    var st2 = st.cloneNode(true); st2.className = 'gfx-star s2'; w.appendChild(st2); var tk = h('i', 'gfx-tick'); w.appendChild(tk); return w; }
  function auto(box, t) { var base = t.bannerC || (window.MAGNA && MAGNA.teamColor ? MAGNA.teamColor(t.id) : '#8b5cf6'), col = /^#/.test(base) ? vivid(base) : base, fx = fxOf(t), c = rgb(/^#/.test(base) ? base : '#8b5cf6');
    box.classList.add('tbh', 'tbh-auto', 'tbh-' + fx); box.style.setProperty('--tb', col); box.style.setProperty('--tb-s', 'rgba(' + c.join(',') + ',.5)'); box.style.setProperty('--tb-f', 'rgba(' + c.join(',') + ',.2)'); box.style.setProperty('--tb-l', '#fff');
    var lay = h('div', 'tbh-l'); lay.appendChild(h('div', 'gfx-bg')); lay.appendChild(graffiti(t)); lay.appendChild(h('div', 'tbh-shade')); lay.appendChild(h('div', 'tb-shine'));
    var sp = h('div', 'tb-sp'); for (var i = 0; i < 12; i++) { var s2 = h('i'); s2.style.left = (50 + (i * 31) % 48) + '%'; s2.style.top = (6 + (i * 53) % 84) + '%'; s2.style.animationDelay = (i * .41 % 3).toFixed(2) + 's'; s2.style.setProperty('--z', (0.6 + (i % 4) * 0.25).toFixed(2)); sp.appendChild(s2); } lay.appendChild(sp);
    box.insertBefore(lay, box.firstChild); return box; }


  // ---------- ánimo automático: el banner reacciona a cómo le va al equipo ----------
  // en vivo → latido · campeón hace menos de 7 días → fuegos artificiales · 3+ victorias seguidas → fuego · 3+ derrotas seguidas → lluvia
  function mood(t) { var M = window.MAGNA; if (!M || !M.S || !t || t.id == null || t.bannerMood === false) return null; var S = M.S, id = t.id;
    if (S.matches.some(function (m) { return m.status === 'live' && (m.home === id || m.away === id); })) return { fx: 'latido', tag: '● EN VIVO', k: 'live' };
    var now = Date.now(), wk = 7 * 864e5, ts = function (a) { var x = a ? Date.parse(String(a).replace(' ', 'T') + 'Z') : NaN; return isNaN(x) ? 0 : x; };
    var ch = S.tournaments.filter(function (c) { if (!c.state || c.state.phase !== 'done' || c.state.champion !== id) return false; var last = 0; S.matches.forEach(function (m) { if (m.type === 'tournament' && m.cid === c.id) last = Math.max(last, ts(m.at)); }); return last && now - last < wk; })[0];
    if (ch) return { fx: 'fuegos', tag: '🏆 ¡CAMPEÓN! · ' + ch.name, k: 'champ' };
    var ms = S.matches.filter(function (m) { return m.status === 'finished' && m.hs != null && m.as != null && m.hs !== m.as && (m.home === id || m.away === id); }).sort(function (a, b) { return String(b.ended || b.at || '').localeCompare(String(a.ended || a.at || '')); });
    var n = 0, first = null; for (var i = 0; i < ms.length; i++) { var m = ms[i], won = m.home === id ? m.hs > m.as : m.as > m.hs; if (first == null) first = won; if (won !== first) break; n++; }
    if (n >= 3 && first) return { fx: 'fuego', tag: '🔥 EN RACHA · ' + n + ' VICTORIAS', k: 'hot' };
    if (n >= 3 && !first) return { fx: 'lluvia', tag: '🌧️ ' + n + ' DERROTAS SEGUIDAS', k: 'cold' };
    return null; }
  function fxOf(t) { var md = mood(t); return md ? md.fx : (FX[t.bannerFx] ? t.bannerFx : 'brillo'); }
  // ---------- sellos de campeón: uno por cada título, en la esquina del banner ----------
  var SEAL = { mundial: ['🌍', '#5ad1ff'], champions: ['⭐', '#a98bff'], liga: ['🥇', '#ffd27a'], torneo: ['🏆', '#ff8a3d'], otro: ['🏆', '#ff7ac8'] };
  function seals(t, o) { var M = window.MAGNA; if (!M || !M.teamTrophies || !t || t.id == null) return null; var T = M.teamTrophies(t.id); if (!T.length) return null; fxCss(); o = o || {};
    var w = h('div', 'tbs' + (o.sm ? ' sm' : '')), max = o.sm ? 4 : 6; T.slice(0, max).forEach(function (x, i) { var sd = SEAL[x.cat] || SEAL.torneo, e = h('span', 'tbs-s'); e.style.setProperty('--sc', sd[1]); e.style.setProperty('--i', i); e.title = x.name + (x.season ? ' · ' + x.season : ''); e.appendChild(h('b')).textContent = sd[0]; w.appendChild(e); });
    if (T.length > max) { var more = h('span', 'tbs-s tbs-m'); more.textContent = '+' + (T.length - max); w.appendChild(more); }
    w.setAttribute('aria-label', T.length + (T.length === 1 ? ' título' : ' títulos')); return w; }
  function deco(box, t) { if (t.bannerMood === false && t.noSeals) return; [].forEach.call(box.querySelectorAll(':scope > .tbm, :scope > .tbs'), function (x) { x.remove(); }); var b = badge(mood(t)); if (b) box.appendChild(b); if (!t.noSeals) { var sl = seals(t); if (sl) box.appendChild(sl); } }
  function badge(md) { if (!md) return null; fxCss(); var b = h('span', 'tbm tbm-' + md.k); b.textContent = md.tag; return b; }
  // ---------- animaciones extra: capa encima del banner (fuego, rayos, holográfico, lluvia, nieve y confeti) ----------
  function fxCss() { if (document.getElementById('tbx-css')) return; var st = document.createElement('style'); st.id = 'tbx-css'; st.textContent =
    '.tbx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}.tbx i{position:absolute;display:block}' +
    // fuego y humo
    '.tbx-fuego:after{content:"";position:absolute;left:0;right:0;bottom:0;height:45%;background:linear-gradient(0deg,rgba(255,110,20,.55),rgba(255,60,0,.18) 50%,transparent);mix-blend-mode:screen;animation:tbxGlow 1.6s ease-in-out infinite alternate}' +
    '.tbx-fuego i.f{bottom:-14%;width:var(--w);height:calc(var(--w)*1.7);border-radius:50% 50% 45% 45%/60% 60% 40% 40%;background:radial-gradient(circle at 50% 70%,#fff6b0 0,#ffb020 30%,#ff5a10 60%,rgba(255,40,0,0) 72%);filter:blur(2px);mix-blend-mode:screen;transform-origin:50% 100%;animation:tbxFlame var(--d) ease-in infinite;animation-delay:var(--dl)}' +
    '.tbx-fuego i.s{bottom:10%;width:var(--w);height:var(--w);border-radius:50%;background:radial-gradient(circle,rgba(160,150,170,.35),rgba(120,110,130,0) 70%);filter:blur(6px);animation:tbxSmoke var(--d) linear infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxFlame{0%{transform:translateY(0) scale(1);opacity:.95}60%{opacity:.8}100%{transform:translateY(-120%) scale(.25) rotate(var(--r));opacity:0}}' +
    '@keyframes tbxSmoke{0%{transform:translate(0,0) scale(.6);opacity:0}20%{opacity:.8}100%{transform:translate(var(--x),-260%) scale(2.2);opacity:0}}@keyframes tbxGlow{to{opacity:.55}}' +
    // rayos y glitch
    '.tbx-rayos:before{content:"";position:absolute;inset:0;background:#fff;opacity:0;mix-blend-mode:overlay;animation:tbxFlash 5.5s infinite}' +
    '.tbx-rayos svg{position:absolute;top:-4%;width:22%;height:90%;opacity:0;filter:drop-shadow(0 0 6px #b9a6ff) drop-shadow(0 0 16px #7c4dff);animation:tbxBolt 5.5s infinite}' +
    '.tbx-rayos svg.b2{left:62%;animation-delay:2.7s;transform:scaleX(-1)}.tbx-rayos svg.b1{left:14%}' +
    '.tbx-rayos i.g{left:0;right:0;height:var(--h);top:var(--t);background-image:var(--img);background-size:cover;background-position:center;opacity:0;mix-blend-mode:screen;animation:tbxGlitch 4s steps(1) infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxFlash{0%,62%,66%,70%,100%{opacity:0}63%,68%{opacity:.55}}@keyframes tbxBolt{0%,61%,72%,100%{opacity:0}62%,64%,67%,69%{opacity:1}65%{opacity:.2}}' +
    '@keyframes tbxGlitch{0%,86%,100%{opacity:0;transform:none}87%{opacity:.85;transform:translateX(-14px);filter:hue-rotate(90deg)}90%{opacity:.85;transform:translateX(10px);filter:hue-rotate(200deg)}93%{opacity:0}}' +
    // holográfico
    '.tbx-holo{background:linear-gradient(115deg,transparent 20%,rgba(255,0,170,.28) 35%,rgba(0,220,255,.3) 47%,rgba(140,255,90,.26) 58%,rgba(255,220,0,.24) 68%,transparent 80%);background-size:250% 250%;background-position:var(--hx,0%) var(--hy,50%);mix-blend-mode:color-dodge;animation:tbxHolo 6s ease-in-out infinite alternate}' +
    '.tbx-holo.mv{animation:none}.tbx-holo:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.07) 0 2px,transparent 2px 6px);mix-blend-mode:overlay}' +
    '@keyframes tbxHolo{to{background-position:100% 50%}}' +
    // lluvia, nieve y confeti
    '.tbx-lluvia{background:linear-gradient(rgba(10,20,40,.25),rgba(10,20,40,.1))}.tbx-lluvia i{top:-20%;left:var(--l);width:1.5px;height:var(--h);background:linear-gradient(transparent,rgba(200,225,255,.85));transform:rotate(14deg);animation:tbxRain var(--d) linear infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxRain{to{transform:translate(-30%,560%) rotate(14deg)}}' +
    '.tbx-nieve i{top:-6%;left:var(--l);width:var(--w);height:var(--w);border-radius:50%;background:#fff;opacity:.9;box-shadow:0 0 6px rgba(255,255,255,.8);animation:tbxSnow var(--d) linear infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxSnow{0%{transform:translate(0,0)}50%{transform:translate(var(--x),55vh)}100%{transform:translate(0,110vh)}}' +
    '.tbx-confeti i{top:-8%;left:var(--l);width:var(--w);height:calc(var(--w)*.45);background:var(--c);animation:tbxConf var(--d) linear infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxConf{0%{transform:translate(0,0) rotate(0) rotateY(0)}100%{transform:translate(var(--x),120vh) rotate(720deg) rotateY(540deg)}}' +
    // aurora, galaxia, niebla, chispas, burbujas, pétalos, matrix, fuegos artificiales, láser y latido
    '.tbx-aurora i{inset:-30% -20% auto;height:80%;border-radius:50%;filter:blur(28px);mix-blend-mode:screen;opacity:.55;background:linear-gradient(90deg,transparent,var(--c),transparent);animation:tbxAur var(--d) ease-in-out infinite alternate;animation-delay:var(--dl)}' +
    '@keyframes tbxAur{0%{transform:translateX(-18%) skewX(-12deg) scaleY(.8)}100%{transform:translateX(18%) skewX(12deg) scaleY(1.15)}}' +
    '.tbx-galaxia{background:radial-gradient(circle at 20% 30%,rgba(124,77,255,.18),transparent 40%),radial-gradient(circle at 80% 60%,rgba(90,209,255,.14),transparent 40%)}' +
    '.tbx-galaxia i.st{left:var(--l);top:var(--t);width:var(--w);height:var(--w);border-radius:50%;background:#fff;animation:tbTw 2.6s ease-in-out infinite;animation-delay:var(--dl)}' +
    '.tbx-galaxia i.sh{top:var(--t);left:-10%;width:110px;height:2px;background:linear-gradient(90deg,transparent,#fff);filter:drop-shadow(0 0 4px #fff);transform:rotate(-18deg);opacity:0;animation:tbxShoot var(--d) linear infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxShoot{0%{transform:translate(0,0) rotate(-18deg);opacity:0}5%{opacity:1}22%{transform:translate(110vw,-36vh) rotate(-18deg);opacity:0}100%{opacity:0;transform:translate(110vw,-36vh) rotate(-18deg)}}' +
    '.tbx-niebla i{bottom:var(--t);left:-50%;width:200%;height:55%;background:radial-gradient(ellipse at center,rgba(220,215,235,.32),transparent 65%);filter:blur(14px);animation:tbxFog var(--d) linear infinite alternate;animation-delay:var(--dl)}' +
    '@keyframes tbxFog{from{transform:translateX(-12%)}to{transform:translateX(12%)}}' +
    '.tbx-chispas i{bottom:-4%;left:var(--l);width:3px;height:3px;border-radius:50%;background:#ffd27a;box-shadow:0 0 6px 2px #ff9a3d;animation:tbxSpark var(--d) ease-out infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxSpark{0%{transform:translate(0,0);opacity:1}100%{transform:translate(var(--x),-120%);opacity:0}}' +
    '.tbx-burbujas i{bottom:-10%;left:var(--l);width:var(--w);height:var(--w);border-radius:50%;border:1.5px solid rgba(255,255,255,.6);background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.5),rgba(255,255,255,.05) 45%,transparent 60%);animation:tbxBub var(--d) ease-in infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxBub{0%{transform:translate(0,0);opacity:0}10%{opacity:1}50%{transform:translate(var(--x),-60vh)}100%{transform:translate(0,-130vh);opacity:.2}}' +
    '.tbx-petalos i{top:-8%;left:var(--l);width:var(--w);height:calc(var(--w)*.7);border-radius:80% 0 80% 0;background:linear-gradient(135deg,#ffd1e6,#ff7ac8);animation:tbxPet var(--d) linear infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxPet{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(var(--x),115vh) rotate(540deg)}}' +
    '.tbx-matrix{background:rgba(0,20,8,.25)}.tbx-matrix i{top:-60%;left:var(--l);font:700 13px/1.05 "JetBrains Mono",monospace;color:#3dff8a;text-shadow:0 0 6px #2ee59d;white-space:pre;opacity:.75;writing-mode:vertical-rl;text-orientation:upright;animation:tbxMx var(--d) linear infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxMx{to{transform:translateY(260%)}}' +
    '.tbx-fuegos i{left:var(--l);top:var(--t);width:6px;height:6px;border-radius:50%;color:var(--c);box-shadow:0 -34px 0 0 currentColor,0 34px 0 0 currentColor,34px 0 0 0 currentColor,-34px 0 0 0 currentColor,24px 24px 0 0 currentColor,-24px 24px 0 0 currentColor,24px -24px 0 0 currentColor,-24px -24px 0 0 currentColor;transform:scale(.1);opacity:0;animation:tbxFw var(--d) ease-out infinite;animation-delay:var(--dl)}' +
    '@keyframes tbxFw{0%{transform:scale(.1);opacity:0}8%{opacity:1}45%{transform:scale(1.4);opacity:.9}70%,100%{transform:scale(1.7) translateY(10px);opacity:0}}' +
    '.tbx-laser i{left:0;right:0;height:3px;top:0;background:linear-gradient(90deg,transparent,var(--tb,#ff5a6a),#fff,var(--tb,#ff5a6a),transparent);box-shadow:0 0 18px 4px var(--tb,#ff5a6a);animation:tbxScan 3.2s ease-in-out infinite alternate}' +
    '.tbx-laser:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.12) 0 2px,transparent 2px 4px)}@keyframes tbxScan{to{top:calc(100% - 3px)}}' +
    '.tbx-latido{animation:tbxBeat 1.3s ease-in-out infinite;background:radial-gradient(circle at 50% 50%,var(--tb,#ff5a6a),transparent 65%);mix-blend-mode:screen;opacity:0}' +
    '@keyframes tbxBeat{0%,40%,100%{opacity:0;transform:scale(.9)}10%{opacity:.45;transform:scale(1.04)}25%{opacity:.3;transform:scale(1.08)}}' +
    '.tbk .tbx-fuego i.f{width:20px!important;height:34px!important;bottom:-10px}.tbk .tbx-fuego i.s{width:30px!important;height:30px!important}.tbk .tbx-fuegos i{transform:scale(.5)}.tbk .tbx-burbujas i{max-width:16px;max-height:16px}' +
    '.tbs{position:absolute;top:10px;right:12px;z-index:3;display:flex;gap:5px;pointer-events:auto}.tbs.sm{top:6px;right:8px;gap:3px}' +
    '.tbs-s{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff8,transparent 45%),var(--sc);box-shadow:0 0 0 2px rgba(10,9,13,.85),0 0 0 3.5px var(--sc),0 6px 14px -4px #000;font-size:15px;transform:rotate(calc((var(--i) - 2) * 6deg));animation:tbsIn .5s calc(var(--i) * 90ms) both cubic-bezier(.2,1.6,.4,1)}' +
    '.tbs.sm .tbs-s{width:20px;height:20px;font-size:10px;box-shadow:0 0 0 1.5px rgba(10,9,13,.85),0 0 0 2.5px var(--sc)}.tbs-m{--sc:#2a2536;color:#fff;font:700 11px "JetBrains Mono",monospace}' +
    '@keyframes tbsIn{from{transform:scale(0) rotate(-40deg);opacity:0}}' +
    '.tbm{position:absolute;left:12px;top:10px;z-index:3;padding:5px 9px;font:700 10px "JetBrains Mono",monospace;letter-spacing:.1em;color:#fff;background:rgba(10,9,13,.75);border:1px solid rgba(255,255,255,.25);white-space:nowrap;max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis}' +
    '.tbm-live{border-color:#ff5a6a;color:#ff9aa6;animation:tbmBlink 1.3s infinite}.tbm-hot{border-color:#ff8a3d;color:#ffc48a}.tbm-cold{border-color:#5ad1ff;color:#a9e6ff}.tbm-champ{border-color:#ffd27a;color:#ffd27a}' +
    '.tbh>.tbm{top:auto;bottom:12px}.tbh>.tbs{top:30px;right:16px}@keyframes tbmBlink{50%{opacity:.55}}.tbk .tbm{top:auto;bottom:6px;left:auto;right:8px;font-size:8.5px;padding:3px 6px}' +
    '@media(prefers-reduced-motion:reduce){.tbx,.tbx *,.tbx:before,.tbx:after{animation:none!important}.tbx-lluvia i,.tbx-nieve i,.tbx-confeti i,.tbx-fuego i{display:none}}' +
    // banner como placa o fondo de cualquier tarjeta (ranking, camisetas…)
    '.tbk{position:relative;isolation:isolate}.tbk-l{position:absolute;inset:0;z-index:-1;overflow:hidden;border-radius:inherit;pointer-events:none}' +
    '.tbk-img{position:absolute;inset:0;background-size:cover;background-repeat:no-repeat;background-position:center}.tbk-sh{position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,7,12,.88) 0%,rgba(8,7,12,.55) 45%,rgba(8,7,12,.15) 100%)}' +
    '.tbk.tbk-v .tbk-sh{background:linear-gradient(0deg,rgba(8,7,12,.92) 0%,rgba(8,7,12,.45) 55%,rgba(8,7,12,.1) 100%)}' +
    '.tbk.tbh-brillo .tbk-img{animation:tbhZoom 14s ease-in-out infinite alternate}.tbk.tbh-flotar .tbk-img{animation:tbhFloat 6s ease-in-out infinite}';
    document.head.appendChild(st); }
  var CONF = ['#7c4dff', '#ff5a6a', '#2ee59d', '#ffd27a', '#5ad1ff', '#fff'];
  function fxLayer(fx, t) { if (!/^(fuego|rayos|holo|lluvia|nieve|confeti|aurora|galaxia|niebla|chispas|burbujas|petalos|matrix|fuegos|laser|latido)$/.test(fx)) return null; fxCss(); var L = h('div', 'tbx tbx-' + fx), i, x;
    function P(n, f) { for (i = 0; i < n; i++) { x = h('i'); f(x, i); L.appendChild(x); } }
    if (fx === 'fuego') { P(16, function (e, k) { e.className = 'f'; e.style.left = (k * 6.4 - 3) + '%'; e.style.setProperty('--w', (40 + (k * 37) % 50) + 'px'); e.style.setProperty('--d', (1.1 + (k % 5) * .22).toFixed(2) + 's'); e.style.setProperty('--dl', (-(k * .31) % 1.6).toFixed(2) + 's'); e.style.setProperty('--r', ((k % 2 ? 1 : -1) * 12) + 'deg'); });
      P(6, function (e, k) { e.className = 's'; e.style.left = (8 + k * 16) + '%'; e.style.setProperty('--w', (60 + k * 9) + 'px'); e.style.setProperty('--d', (5 + k * .7).toFixed(1) + 's'); e.style.setProperty('--dl', (-k * 1.1).toFixed(1) + 's'); e.style.setProperty('--x', ((k % 2 ? 1 : -1) * (20 + k * 6)) + 'px'); }); }
    if (fx === 'rayos') { var B = '<path d="M60 0 L22 92 L50 92 L30 200 L82 70 L52 70 L74 0 Z" fill="#efe8ff"/>'; L.insertAdjacentHTML('beforeend', '<svg class="b1" viewBox="0 0 100 200" preserveAspectRatio="none">' + B + '</svg><svg class="b2" viewBox="0 0 100 200" preserveAspectRatio="none">' + B + '</svg>');
      if (t && t.banner) P(4, function (e, k) { e.className = 'g'; e.style.setProperty('--img', 'url("' + t.banner + '")'); e.style.setProperty('--t', (k * 24 + 6) + '%'); e.style.setProperty('--h', (8 + k * 3) + '%'); e.style.setProperty('--dl', (k * .23).toFixed(2) + 's'); }); }
    if (fx === 'holo') { var mv = function (ev) { var r = L.getBoundingClientRect(); if (!r.width) return; L.classList.add('mv'); L.style.setProperty('--hx', ((ev.clientX - r.left) / r.width * 100).toFixed(1) + '%'); L.style.setProperty('--hy', ((ev.clientY - r.top) / r.height * 100).toFixed(1) + '%'); };
      setTimeout(function () { var host = L.parentNode && L.parentNode.parentNode || L.parentNode; if (host) { host.addEventListener('pointermove', mv); host.addEventListener('pointerleave', function () { L.classList.remove('mv'); }); } }, 0); }
    if (fx === 'lluvia') P(46, function (e, k) { e.style.setProperty('--l', ((k * 61) % 104 - 2) + '%'); e.style.setProperty('--h', (14 + (k * 7) % 16) + '%'); e.style.setProperty('--d', (.55 + (k % 5) * .09).toFixed(2) + 's'); e.style.setProperty('--dl', (-(k * .17) % 1).toFixed(2) + 's'); });
    if (fx === 'nieve') P(40, function (e, k) { e.style.setProperty('--l', ((k * 47) % 100) + '%'); e.style.setProperty('--w', (2 + (k % 4) * 1.4) + 'px'); e.style.setProperty('--d', (6 + (k % 7)).toFixed(1) + 's'); e.style.setProperty('--dl', (-(k * .9) % 7).toFixed(1) + 's'); e.style.setProperty('--x', ((k % 2 ? 1 : -1) * (10 + k % 20)) + 'px'); });
    if (fx === 'confeti') P(40, function (e, k) { e.style.setProperty('--l', ((k * 53) % 100) + '%'); e.style.setProperty('--w', (6 + (k % 4) * 2) + 'px'); e.style.setProperty('--c', CONF[k % CONF.length]); e.style.setProperty('--d', (4 + (k % 6) * .6).toFixed(1) + 's'); e.style.setProperty('--dl', (-(k * .53) % 5).toFixed(2) + 's'); e.style.setProperty('--x', ((k % 2 ? 1 : -1) * (20 + k % 30)) + 'px'); });
    if (fx === 'aurora') P(3, function (e, k) { e.style.setProperty('--c', ['rgba(46,229,157,.9)', 'rgba(124,77,255,.9)', 'rgba(90,209,255,.8)'][k]); e.style.top = (-30 + k * 14) + '%'; e.style.setProperty('--d', (7 + k * 2) + 's'); e.style.setProperty('--dl', (-k * 2.5) + 's'); });
    if (fx === 'galaxia') { P(34, function (e, k) { e.className = 'st'; e.style.setProperty('--l', ((k * 37) % 100) + '%'); e.style.setProperty('--t', ((k * 59) % 100) + '%'); e.style.setProperty('--w', (1 + k % 3) + 'px'); e.style.setProperty('--dl', ((k * .29) % 2.6).toFixed(2) + 's'); });
      P(3, function (e, k) { e.className = 'sh'; e.style.setProperty('--t', (30 + k * 22) + '%'); e.style.setProperty('--d', (5 + k * 1.7) + 's'); e.style.setProperty('--dl', (k * 1.9) + 's'); }); }
    if (fx === 'niebla') P(3, function (e, k) { e.style.setProperty('--t', (-12 + k * 22) + '%'); e.style.setProperty('--d', (9 + k * 3) + 's'); e.style.setProperty('--dl', (-k * 3) + 's'); });
    if (fx === 'chispas') P(30, function (e, k) { e.style.setProperty('--l', ((k * 41) % 100) + '%'); e.style.setProperty('--x', ((k % 2 ? 1 : -1) * (10 + k % 40)) + 'px'); e.style.setProperty('--d', (1.4 + (k % 5) * .35).toFixed(2) + 's'); e.style.setProperty('--dl', (-(k * .21) % 2).toFixed(2) + 's'); });
    if (fx === 'burbujas') P(18, function (e, k) { e.style.setProperty('--l', ((k * 43) % 100) + '%'); e.style.setProperty('--w', (8 + (k % 5) * 6) + 'px'); e.style.setProperty('--x', ((k % 2 ? 1 : -1) * (12 + k % 20)) + 'px'); e.style.setProperty('--d', (5 + (k % 6)) + 's'); e.style.setProperty('--dl', (-(k * .8) % 6).toFixed(1) + 's'); });
    if (fx === 'petalos') P(22, function (e, k) { e.style.setProperty('--l', ((k * 47) % 100) + '%'); e.style.setProperty('--w', (9 + (k % 4) * 3) + 'px'); e.style.setProperty('--x', ((k % 2 ? 1 : -1) * (40 + k % 50)) + 'px'); e.style.setProperty('--d', (6 + (k % 5)) + 's'); e.style.setProperty('--dl', (-(k * .7) % 7).toFixed(1) + 's'); });
    if (fx === 'matrix') { var G = 'アイウエオカキクケコ01ﾊﾋﾌﾍﾎMAGNA'; P(16, function (e, k) { var tx = ''; for (var q = 0; q < 14; q++) tx += G[(k * 7 + q * 3) % G.length]; e.textContent = tx; e.style.setProperty('--l', (k * 6.3) + '%'); e.style.setProperty('--d', (2.6 + (k % 5) * .6).toFixed(1) + 's'); e.style.setProperty('--dl', (-(k * .47) % 3).toFixed(2) + 's'); }); }
    if (fx === 'fuegos') P(6, function (e, k) { e.style.setProperty('--l', (12 + (k * 29) % 76) + '%'); e.style.setProperty('--t', (18 + (k * 23) % 50) + '%'); e.style.setProperty('--c', CONF[k % 5]); e.style.setProperty('--d', (2.4 + (k % 3) * .5) + 's'); e.style.setProperty('--dl', (k * .55) + 's'); });
    if (fx === 'laser') P(1, function () {});
    return L; }
  // el banner como placa: fondo de una tarjeta (ranking de equipos…) con su animación
  function skin(el, t, o) { o = o || {}; if (!el || !t || !t.banner || t.bannerOff) return false; var fx = fxOf(t), c = rgb(t.bannerC); fxCss();
    el.classList.add('tbk', 'tbh-' + fx); if (o.v) el.classList.add('tbk-v'); el.style.setProperty('--tb', 'rgb(' + c.join(',') + ')');
    var lay = h('div', 'tbk-l'), im = h('div', 'tbk-img'); im.style.backgroundImage = 'url("' + t.banner + '")'; if (POS[t.bannerPos]) im.style.backgroundPosition = 'center ' + t.bannerPos; lay.appendChild(im); lay.appendChild(h('div', 'tbk-sh'));
    var fl = fxLayer(fx, t); if (fl) lay.appendChild(fl); el.insertBefore(lay, el.firstChild); if (o.seals !== false) { var sl = seals(t, { sm: true }); if (sl) el.appendChild(sl); } return true; }
  // color llamativo dominante de una imagen (para el brillo)
  function accent(img) { try { var c = document.createElement('canvas'), n = 48; c.width = c.height = n; var x = c.getContext('2d'); x.drawImage(img, 0, 0, n, n); var d = x.getImageData(0, 0, n, n).data, r = 0, g = 0, b = 0, wt = 0;
      for (var i = 0; i < d.length; i += 4) { var R = d[i], G = d[i + 1], B = d[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B), s = mx ? (mx - mn) / mx : 0, v = mx / 255, k = s * s * v * v * (d[i + 3] / 255); r += R * k; g += G * k; b += B * k; wt += k; }
      if (wt < 1) return '#8b5cf6'; var hx = function (v) { return ('0' + Math.round(v / wt).toString(16)).slice(-2); }; return '#' + hx(r) + hx(g) + hx(b); } catch (e) { return '#8b5cf6'; } }
  // reduce la imagen a webp (máx. 1600 px) para subirla
  function shrink(file) { return new Promise(function (ok, bad) { if (!file || !/^image\/(png|jpe?g|webp)$/.test(file.type)) return bad(new Error('Elige una imagen PNG, JPG o WEBP.')); if (file.size > 12 * 1048576) return bad(new Error('La imagen pesa más de 12 MB.'));
      var u = URL.createObjectURL(file), img = new Image(); img.onload = function () { var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var col = accent(img); URL.revokeObjectURL(u); c.toBlob(function (bl) { if (!bl) return bad(new Error('No se pudo procesar la imagen.')); ok({ blob: bl, color: col, w: c.width, h: c.height, preview: c.toDataURL('image/webp', .8) }); }, 'image/webp', .86); };
      img.onerror = function () { URL.revokeObjectURL(u); bad(new Error('No se pudo leer la imagen.')); }; img.src = u; }); }
  return { render: render, cover: cover, skin: skin, mood: mood, fxOf: fxOf, seals: seals, fxLayer: fxLayer, shrink: shrink, FX: FX, FIT: FIT, POS: POS };
})();
