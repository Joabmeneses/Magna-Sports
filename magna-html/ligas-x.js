'use strict';
// Ligas · la pirámide: las divisiones se apilan como pisos (Primera arriba). Cada piso tiene su color y su tabla.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, LG = [], cur = 0, J = null;
  var LTH = { pri: { b1: '#6a3df0', b2: '#3e1aa8', b3: '#1d0b5c', th: '#7c4dff', pt: '#e0a300', pr: '#d99a00', ac: '#ffd84d', ln: '#d9ccff', ink: '#1d0b5c', ps: '#efe9ff', nm: 'Primera' },
    seg: { b1: '#e2475a', b2: '#a8213a', b3: '#5c0d1f', th: '#ff5a6a', pt: '#7c4dff', pr: '#8f63ff', ac: '#ffd1d6', ln: '#ffd0d6', ink: '#5c0d1f', ps: '#ffeef0', nm: 'Segunda' },
    ter: { b1: '#129e86', b2: '#0b6b5c', b3: '#053a33', th: '#19b394', pt: '#ff5a6a', pr: '#ff6f7d', ac: '#9ff5e1', ln: '#c4f2e8', ink: '#053a33', ps: '#e8fbf6', nm: 'Tercera' } };
  function lth(L, i) { if (L.dv) return [LTH.pri, LTH.seg, LTH.ter][(L.dv - 1) % 3]; var n = L.n || ''; return /primera/i.test(n) ? LTH.pri : /segunda/i.test(n) ? LTH.seg : /tercera/i.test(n) ? LTH.ter : [LTH.pri, LTH.seg, LTH.ter][i % 3]; }
  function tier(L) { if (L.dv) return L.dv; return /primera/i.test(L.n) ? 1 : /segunda/i.test(L.n) ? 2 : /tercera/i.test(L.n) ? 3 : 9; }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function crest(id, name, sz) { var c = el('span', 'lgx-cr'), u = MAGNA.crestUrl(id); c.style.setProperty('--s', (sz || 30) + 'px'); try { c.style.setProperty('--tc', MAGNA.teamColor(id)); } catch (e) {} if (u) { var im = el('img'); im.src = u; im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.remove(); c.textContent = String(name).slice(0, 2).toUpperCase(); }; c.appendChild(im); } else c.textContent = String(name || '?').slice(0, 2).toUpperCase(); return c; }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function rnum(r) { var m = /(\d+)/.exec(r || ''); return m ? Number(m[1]) : 0; }
  function when(m) { if (m.status === 'live') return 'EN VIVO'; if (!m.at) return 'Por programar'; var d = new Date(String(m.at).replace(' ', 'T') + 'Z'); if (isNaN(d)) return 'Por programar'; return d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }); }
  function matches(L) { return MAGNA.S.matches.filter(function (m) { return m.type === 'league' && m.cid === L.id && m.status !== 'cancelled'; }); }
  function prep(L, i) { L.th = lth(L, i); L.c = L.th.th; L.T.forEach(function (t) { t.pj = t.g + t.p; t.dg = t.gf - t.gc; t.pts = (L.jw != null ? L.jw : 3) * t.g + (L.jl || 0) * t.p; });
    L.T.slice().sort(function (a, b) { return b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || a.n.localeCompare(b.n); }).forEach(function (t, k) { t.rk = k + 1; });
    var ms = matches(L), rs = {}; ms.forEach(function (m) { var n = rnum(m.round); (rs[n] = rs[n] || []).push(m); }); L.R = Object.keys(rs).map(Number).sort(function (a, b) { return a - b; }).map(function (n) { return { n: n, ms: rs[n] }; });
    var c = L.R.filter(function (r) { return r.ms.some(function (m) { return m.status !== 'finished'; }); })[0]; L.cj = c ? c.n : (L.R.length ? L.R[L.R.length - 1].n : 0);
    L.done = ms.filter(function (m) { return m.status === 'finished'; }).length; L.tot = ms.length; L.live = L.T.some(function (t) { return t.live; }); }
  // el ascensor: botones de piso; las puertas se cierran, el indicador cuenta los pisos y se abren con la tabla
  var MOV = false, AC = null;
  function ding() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); var t = AC.currentTime; [[1318.5, 0], [1046.5, .16]].forEach(function (n) { var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = n[0]; g.gain.setValueAtTime(0, t + n[1]); g.gain.linearRampToValueAtTime(.08, t + n[1] + .01); g.gain.exponentialRampToValueAtTime(.0001, t + n[1] + .9); o.connect(g); g.connect(AC.destination); o.start(t + n[1]); o.stop(t + n[1] + 1); }); } catch (e) {} }
  // indicador de aguja: media luna con los pisos marcados
  function dial() { var g = $('#evTicks'); if (!g) return; var n = LG.length, NS = 'http://www.w3.org/2000/svg'; g.innerHTML = '';
    LG.forEach(function (L, k) { var a = ang(k), r = a * Math.PI / 180, x = 100 + Math.sin(r) * 74, y = 104 - Math.cos(r) * 74, t = document.createElementNS(NS, 'text'); t.setAttribute('x', x.toFixed(1)); t.setAttribute('y', (y + 6).toFixed(1)); t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'ev-tn'); t.textContent = String(tier(L) < 9 ? tier(L) : k + 1); t.style.setProperty('--c', L.th.th); g.appendChild(t);
      var l = document.createElementNS(NS, 'line'), x1 = 100 + Math.sin(r) * 88, y1 = 104 - Math.cos(r) * 88, x2 = 100 + Math.sin(r) * 96, y2 = 104 - Math.cos(r) * 96; l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); l.setAttribute('stroke', L.th.th); l.setAttribute('stroke-width', '3'); l.setAttribute('stroke-linecap', 'round'); g.appendChild(l); }); }
  function ang(k) { var n = LG.length; return n < 2 ? 0 : -62 + k * 124 / (n - 1); }
  function indicator(i, dir, ms) { var L = LG[i], nd = $('#evNeedle'); $('#evN').textContent = String(tier(L) < 9 ? tier(L) : i + 1); $('#evL').textContent = L.n; var ind = $('.ev-ind'); ind.classList.toggle('up', dir < 0); ind.classList.toggle('dn', dir > 0); ind.style.setProperty('--c', L.th.th);
    if (nd) { nd.style.transitionDuration = (ms || 0) + 'ms'; nd.style.transform = 'rotate(' + ang(i) + 'deg)'; }
    [].forEach.call(document.querySelectorAll('.ev-tn'), function (t, k) { t.classList.toggle('on', k === i && !dir); }); }
  function pyramid() { var w = $('#ch'); w.innerHTML = '';
    LG.forEach(function (L, i) { var b = el('button', 'ev-b' + (i === cur ? ' on' : '')); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === cur); b.setAttribute('aria-label', 'Ir a ' + L.n); b.style.setProperty('--c', L.th.th);
      var k = el('span', 'ev-k', String(tier(L) < 9 ? tier(L) : i + 1)); b.appendChild(k); var tx = el('span', 'ev-bt'); tx.appendChild(el('b', null, L.n)); var top = L.T.slice().sort(function (a, c) { return a.rk - c.rk; })[0]; tx.appendChild(el('small', null, top ? 'Líder: ' + top.n + ' · ' + top.pts + ' pts' : pl(L.T.length, 'equipo', 'equipos'))); b.appendChild(tx); if (L.live) b.appendChild(el('i', 'lv', 'EN VIVO'));
      b.onclick = function () { travel(i); }; w.appendChild(b); }); }
  // altura fija: la cabina toma la altura de la tabla más alta, así nada salta al cambiar
  function measureAll() { var c = $('.ev-cab'); if (!c) return; var sv = cur; CABH = 0; LG.forEach(function (L, k) { cur = k; table(false); lockH(); }); cur = sv; table(false); lockH(); }
  var rzT = null; addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(function () { if (!MOV) measureAll(); }, 250); });
  var CABH = 0; function lockH() { var c = $('.ev-cab'), t = $('#tab'); if (!c || !t) return; var cs = getComputedStyle(c), nat = t.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom); CABH = Math.max(CABH, Math.ceil(nat)); c.style.minHeight = CABH + 'px'; }
  function travel(i) { if (MOV || i === cur) return; MOV = true; var from = cur, dir = i > from ? 1 : -1, F = $('#evF'), cab = $('.ev-cab'), steps = Math.abs(i - from);
    [].forEach.call(document.querySelectorAll('.ev-b'), function (b, k) { b.classList.toggle('on', k === i); b.classList.toggle('call', k === i); b.setAttribute('aria-selected', k === i); });
    function unCall() { [].forEach.call(document.querySelectorAll('.ev-b'), function (b) { b.classList.remove('call'); }); }
    if (RM) { cur = i; J = null; indicator(i, 0); show(false); lockH(); unCall(); MOV = false; return; }
    F.classList.add('closed'); setTimeout(function () { cab.classList.add('dim'); }, 400);
    setTimeout(function () { cur = i; J = null; show(false, true); lockH(); indicator(i, dir, steps * 1100); setTimeout(arrive, steps * 1100 + 150); }, 950);
    function arrive() { indicator(i, 0, 0); ding(); unCall(); setTimeout(function () { F.classList.remove('closed'); setTimeout(function () { cab.classList.remove('dim'); }, 250); setTimeout(function () { MOV = false; var go = function () { ticker(); fixtures(); }; if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 600 }); else setTimeout(go, 50); }, 950); }, 350); } }
  function table(anim) { var L = LG[cur], host = $('#tab'); host.innerHTML = ''; if (!window.tntCard) return;
    var LV = {}, rows = L.T.slice().sort(function (a, b) { return a.rk - b.rk; }).map(function (t) { if (t.live) LV[t.id] = 1; return { pos: t.rk, team: t.n, team_id: t.id, pj: t.pj, g: t.g, p: t.p, dg: t.dg, pts: t.pts, zone: L.dv ? (t.rk <= L.up ? 'd' : t.rk > L.T.length - L.dn ? 'r' : 'e') : t.rk <= L.z ? 'd' : 'e' }; });
    var w = tntCard({ theme: L.th, title: L.n, kicker: (L.cj ? 'Jornada ' + L.cj + ' · ' : '') + pl(L.T.length, 'equipo', 'equipos'), rows: rows, legend: L.dv ? { d: 'Ascienden', r: 'Descienden' } : { d: 'Clasifican' }, live: LV }); w.id = 'ucl'; host.appendChild(w);
    if (anim && !RM) w.animate([{ opacity: 0, transform: 'translateY(18px) rotate(-.6deg)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1.2)' }); }
  function ticker() { var L = LG[cur], tk = $('#tk'), ms = matches(L), its = [];
    ms.filter(function (m) { return m.status === 'live'; }).forEach(function (m) { its.push(['lv', '● EN VIVO  ' + MAGNA.teamName(m.home) + ' ' + (m.hs || 0) + '-' + (m.as || 0) + ' ' + MAGNA.teamName(m.away)]); });
    ms.filter(function (m) { return m.status === 'finished'; }).sort(function (a, b) { return rnum(b.round) - rnum(a.round); }).slice(0, 6).forEach(function (m) { its.push(['', 'Final · ' + MAGNA.teamName(m.home) + ' ' + m.hs + '-' + m.as + ' ' + MAGNA.teamName(m.away)]); });
    ms.filter(function (m) { return m.status === 'scheduled'; }).sort(function (a, b) { return rnum(a.round) - rnum(b.round); }).slice(0, 4).forEach(function (m) { its.push(['nx', 'Próximo · ' + MAGNA.teamName(m.home) + ' vs ' + MAGNA.teamName(m.away)]); });
    if (!its.length) its.push(['', L.n + ' · ' + pl(L.T.length, 'equipo', 'equipos') + ' · ¡que ruede la pelota!']);
    tk.innerHTML = ''; [0, 1].forEach(function () { its.forEach(function (x) { tk.appendChild(el('span', x[0], x[1])); }); }); tk.style.animationDuration = Math.max(20, its.length * 7) + 's'; }
  function now() { var w = $('#now'); w.innerHTML = ''; var lv = MAGNA.S.matches.filter(function (m) { return m.type === 'league' && m.status === 'live'; }); var tot = LG.reduce(function (s, L) { return s + L.T.length; }, 0);
    [[String(LG.length), LG.length === 1 ? 'división' : 'divisiones'], [String(tot), 'equipos'], [String(lv.length), lv.length === 1 ? 'partido en vivo' : 'partidos en vivo']].forEach(function (x, i) { var d = el('div', i === 2 && lv.length ? 'lv' : ''); d.appendChild(el('b', null, x[0])); d.appendChild(el('small', null, x[1])); w.appendChild(d); }); }
  function fixtures() { var L = LG[cur], js = $('#js'), fx = $('#fx'); js.innerHTML = ''; fx.innerHTML = '';
    if (!L.R.length) { fx.appendChild(el('p', 'lgx-emp', 'Todavía no hay jornadas en esta liga.')); return; } if (J == null) J = L.cj;
    L.R.forEach(function (r) { var done = r.ms.every(function (m) { return m.status === 'finished'; }), live = r.ms.some(function (m) { return m.status === 'live'; }), b = el('button', 'lgx-jb' + (r.n === J ? ' on' : '') + (done ? ' dn' : '') + (live ? ' lv' : ''), 'J' + r.n); b.type = 'button'; b.title = 'Jornada ' + r.n + (done ? ' · terminada' : live ? ' · en juego' : ''); b.onclick = function () { J = r.n; fixtures(); }; js.appendChild(b); });
    var R = L.R.filter(function (r) { return r.n === J; })[0] || L.R[0], hd = el('div', 'lgx-jh'); hd.appendChild(el('b', null, 'Jornada ' + R.n)); hd.appendChild(el('span', null, R.ms.filter(function (m) { return m.status === 'finished'; }).length + ' de ' + R.ms.length + ' jugados')); fx.appendChild(hd);
    var inR = {}; R.ms.forEach(function (m) { inR[m.home] = inR[m.away] = 1; }); var g = el('div', 'lgx-ms');
    R.ms.forEach(function (m, i) { var a = el('a', 'lgx-m ' + m.status); a.href = 'partido.html?id=' + encodeURIComponent(m.id); a.style.animationDelay = i * 60 + 'ms';
      var h = el('span', 'tm'); h.appendChild(crest(m.home, MAGNA.teamName(m.home), 34)); h.appendChild(el('b', null, MAGNA.teamName(m.home))); a.appendChild(h);
      var sc = el('span', 'sc'); if (m.status === 'finished' || m.status === 'live') { var w = Number(m.hs) > Number(m.as); sc.appendChild(el('strong', w ? 'w' : '', String(m.hs || 0))); sc.appendChild(el('i', null, '-')); sc.appendChild(el('strong', !w ? 'w' : '', String(m.as || 0))); } else sc.appendChild(el('em', null, 'VS')); sc.appendChild(el('small', null, m.status === 'finished' ? 'Final' : when(m))); a.appendChild(sc);
      var aw = el('span', 'tm r'); aw.appendChild(el('b', null, MAGNA.teamName(m.away))); aw.appendChild(crest(m.away, MAGNA.teamName(m.away), 34)); a.appendChild(aw); g.appendChild(a); });
    fx.appendChild(g); var rest = L.T.filter(function (t) { return !inR[t.id]; }); if (rest.length) fx.appendChild(el('p', 'lgx-rest', 'Descansa: ' + rest.map(function (t) { return t.n; }).join(', '))); }
  function show(anim, lazy) { var L = LG[cur]; document.body.style.setProperty('--lc', L.th.th); document.body.style.setProperty('--lc2', L.th.b3); table(false); var rest = function () { ticker(); fixtures(); }; if (!lazy) rest(); }
  function boot(first) { var keep = LG[cur] && LG[cur].id; LG = window.MAGNA_LIGAS(); if (!LG.length) { $('.lgx-main').innerHTML = '<p class="lgx-emp">Todavía no hay ligas. Créalas desde el panel de administración.</p>'; $('.lgx-fx').hidden = true; return; }
    LG.forEach(prep); LG.sort(function (a, b) { return tier(a) - tier(b); }); var k = LG.map(function (l) { return l.id; }).indexOf(keep); cur = k < 0 ? 0 : k; now(); pyramid(); dial(); indicator(cur, 0); show(first); measureAll(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!MOV) measureAll(); }); if (first && !RM) { var F = $('#evF'); F.classList.add('closed'); setTimeout(function () { F.classList.remove('closed'); }, 650); } }
  boot(true);
  try { var tkw = document.querySelector('.lgx-tk'); new IntersectionObserver(function (es) { es.forEach(function (e) { tkw.classList.toggle('off', !e.isIntersecting); }); }).observe(tkw); } catch (e) {}
  var rt = null; addEventListener('magna:update', function () { clearTimeout(rt); rt = setTimeout(function () { boot(false); }, 400); });
})();
