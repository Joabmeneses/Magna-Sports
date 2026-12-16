'use strict';
// Equipos como vestuario: cada equipo tiene su casillero. Al tocarlo se abre la puerta
// y se ve por dentro su camiseta, su plantel, su DT y sus trofeos. Las categorías y el
// orden (tabla de cada liga o torneo) son los mismos de antes.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var grid = $('#lkGrid'), tabs = $('#tabs'), cat = 0, CATS = [], SIG = '', OPEN = null, VIEW = store('magna_eqview') || '3d', CUR = 0, STEP = 22, RAD = 0, DRAG = null;
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  function build() {
    var M = window.MAGNA, S = M && M.S; if (!S) return [];
    var done = S.matches.filter(function (m) { return m.status === 'finished'; }), live = {};
    S.matches.forEach(function (m) { if (m.status === 'live') { live[m.home] = 1; live[m.away] = 1; } });
    function table(ids, ms, win) {
      var r = {}; ids.forEach(function (id) { r[id] = { pts: 0, dg: 0, gf: 0 }; });
      ms.forEach(function (m) { if (!r[m.home] || !r[m.away]) return; var a = r[m.home], b = r[m.away]; a.gf += m.hs; b.gf += m.as; a.dg += m.hs - m.as; b.dg += m.as - m.hs; if (m.hs > m.as) a.pts += win; else if (m.as > m.hs) b.pts += win; });
      return ids.slice().sort(function (x, y) { return r[y].pts - r[x].pts || r[y].dg - r[x].dg || r[y].gf - r[x].gf; });
    }
    function rec(id) { var w = 0, l = 0; done.forEach(function (m) { if (m.home !== id && m.away !== id) return; if ((m.home === id ? m.hs > m.as : m.as > m.hs)) w++; else if (m.hs !== m.as) l++; }); return [w, l]; }
    function form(id) { return done.filter(function (m) { return m.home === id || m.away === id; }).sort(function (a, b) { return String(b.ended || b.at || '').localeCompare(String(a.ended || a.at || '')); }).slice(0, 5).map(function (m) { return (m.home === id ? m.hs > m.as : m.as > m.hs) ? 'w' : 'l'; }); }
    var all = S.teams.map(function (t) { return t.id; }), cats = [{ id: 'all', name: 'Todos', ty: 'Todos los equipos', ids: table(all, done, 3) }];
    S.leagues.concat(S.tournaments).forEach(function (c) {
      var ids = (c.teamIds || []).filter(function (id) { return all.indexOf(id) >= 0; }); if (!ids.length) return;
      var isL = S.leagues.indexOf(c) >= 0, win = c.config && c.config.win ? c.config.win : 3;
      cats.push({ id: String(c.id), name: c.name, ty: isL ? 'Liga' : 'Torneo', ids: table(ids, done.filter(function (m) { return m.cid === c.id; }), win) });
    });
    cats.forEach(function (c) { c.teams = c.ids.map(function (id, k) { var t = M.by ? M.by(S.teams, id) : S.teams.filter(function (x) { return x.id === id; })[0];
      var pl = S.players.filter(function (p) { return p.teamId === id && (!M.plays || M.plays(p)); }), coach = t && t.coach != null ? (M.by ? M.by(S.players, t.coach) : null) : null;
      return { id: id, n: t ? t.name : '?', pos: k + 1, col: M.teamColor ? M.teamColor(id) : '#7c4dff', bn: t && t.banner && !t.bannerOff ? t.banner : null, bfx: t && t.bannerFx || '', crest: M.crestUrl ? M.crestUrl(id) : null, tro: M.teamTrophies ? M.teamTrophies(id) : [], live: !!live[id], f: form(id), rc: rec(id),
        lvl: t && t.level || '', info: t && t.info || '', coach: coach ? coach.name : null, st: pl.filter(function (p) { return p.slot !== 'reserve'; }), rs: pl.filter(function (p) { return p.slot === 'reserve'; }) }; }); });
    return cats;
  }
  function ini(n) { return String(n || '?').replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9 ]/g, '').trim().slice(0, 2).toUpperCase(); }
  function crestEl(t, cls) { var c = h('span', cls); if (t.crest) { var im = h('img'); im.src = t.crest; im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.remove(); c.textContent = ini(t.n); }; c.appendChild(im); } else c.textContent = ini(t.n); return c; }
  // camiseta colgada (dibujada aquí, sin imágenes de nadie)
  // camiseta (vista de espalda) colgada en su gancho: patrón según el equipo, cuello y puños de contraste, nombre y número
  var SHN = 0; function RMo() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function hexRGB(c) { c = String(c || '#7c4dff').replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&'); var n = parseInt(c, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function lum(c) { var r = hexRGB(c); return (r[0] * 299 + r[1] * 587 + r[2] * 114) / 255000; }
  function mix(c, w, k) { var a = hexRGB(c), b = hexRGB(w); return 'rgb(' + a.map(function (x, i) { return Math.round(x + (b[i] - x) * k); }).join(',') + ')'; }
  function shirt(t, big, lbl, num, o) { o = o || {}; lbl = lbl == null ? t.n : lbl; num = num == null ? t.pos : num; var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 120 136'); s.setAttribute('class', 'lk-sh' + (big ? ' big' : '')); s.setAttribute('aria-hidden', 'true');
    var k = 'lkS' + (++SHN), col = t.col || '#7c4dff', light = lum(col) > .62, tr = light ? '#16131f' : '#f4f1fa', dk = mix(col, '#000', .38), lt = mix(col, '#fff', .28), ink = light ? '#16131f' : '#ffffff', pat = (Number(t.id) || 0) % 6;
    var body = 'M40 24 L14 34 Q9 36 8 41 L4 60 Q3 64 7 65 L22 69 L25 58 L26 120 Q26 125 31 125.5 Q60 128 89 125.5 Q94 125 94 120 L95 58 L98 69 L113 65 Q117 64 116 60 L112 41 Q111 36 106 34 L80 24 Q74 29 60 29 Q46 29 40 24 Z';
    var P = { 0: '', // liso
      1: [36, 52, 68, 84].map(function (x) { return '<rect x="' + (x - 4) + '" y="0" width="8" height="140" fill="' + dk + '"/>'; }).join(''), // rayas
      2: '<path d="M-10 70 L70 0 L92 0 L-10 92 Z" transform="translate(16 36)" fill="' + tr + '" opacity=".9"/>', // banda diagonal
      3: [56, 76, 96, 116].map(function (y) { return '<rect x="0" y="' + y + '" width="120" height="9" fill="' + dk + '"/>'; }).join(''), // aros
      4: '<rect x="60" y="0" width="60" height="140" fill="' + dk + '"/>', // mitades
      5: '<path d="M26 52 L60 80 L94 52 L94 64 L60 92 L26 64 Z" fill="' + tr + '" opacity=".9"/>' }[pat]; // chevron
    var nl = String(lbl).toUpperCase().slice(0, 12), fs = nl.length > 9 ? 8.6 : nl.length > 6 ? 10 : 11.5;
    s.innerHTML = '<defs>' +
        '<clipPath id="' + k + 'c"><path d="' + body + '"/></clipPath>' +
        '<linearGradient id="' + k + 'g" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".22" stop-color="#000" stop-opacity=".05"/><stop offset=".5" stop-color="#fff" stop-opacity=".14"/><stop offset=".78" stop-color="#000" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>' +
        '<linearGradient id="' + k + 'v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>' +
        '<pattern id="' + k + 'm" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".5" fill="#000" opacity=".07"/></pattern>' +
        (o.wave ? '<filter id="' + k + 'w" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.014 0.032" numOctaves="1" seed="' + (Number(t.id) || 3) + '" result="n">' + (RMo() ? '' : '<animate attributeName="baseFrequency" values="0.014 0.032;0.018 0.026;0.012 0.036;0.014 0.032" dur="7s" repeatCount="indefinite"/>') + '</feTurbulence><feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>' : '') +
      '</defs>' + (o.wave ? '<g filter="url(#' + k + 'w)">' : '') +
      // gancho y percha
      '<path d="M60 3 q-5 0 -5 5 q0 4 4 5 l1 3" fill="none" stroke="#b9b5c6" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M60 16 L22 31 Q19 32.5 21 33.5 L99 33.5 Q101 32.5 98 31 Z" fill="#8a6a4a" stroke="#5c4530" stroke-width="1"/>' +
      // tela
      '<g clip-path="url(#' + k + 'c)"><rect width="120" height="136" fill="' + col + '"/>' + (t.bn ? '<image href="' + String(t.bn).replace(/"/g, '&quot;') + '" x="-8" y="20" width="136" height="116" preserveAspectRatio="xMidYMid slice"/><rect width="120" height="136" fill="' + col + '" opacity=".12"/>' : P) +
        '<rect width="120" height="136" fill="url(#' + k + 'm)"/><rect width="120" height="136" fill="url(#' + k + 'g)"/><rect width="120" height="136" fill="url(#' + k + 'v)"/>' +
        // pliegues
        '<path d="M34 72 Q38 96 33 124 M86 72 Q82 98 88 124" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="3"/>' +
        '<path d="M44 40 Q60 46 76 40" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>' +
        // costuras y puños
        '<path d="M25 58 L22 69 M95 58 L98 69" stroke="#000" stroke-opacity=".25" stroke-width="1"/>' +
        '<path d="M5 59 L21 64 M115 59 L99 64" stroke="' + tr + '" stroke-width="4"/>' +
        '<path d="M27 121 Q60 124.5 93 121" fill="none" stroke="' + tr + '" stroke-width="2.4" opacity=".85"/>' +
        '<path d="M26 58 L26 118 M94 58 L94 118" stroke="#fff" stroke-opacity=".18" stroke-width=".8" stroke-dasharray="2 2"/>' +
      '</g>' +
      '<path d="' + body + '" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1"/>' +
      (o.front ?
        // cuello en V, escudo en el pecho y patrocinador
        '<path d="M40 24 Q46 29 60 29 Q74 29 80 24 L60 46 Z" fill="' + dk + '"/><path d="M40 24 L60 46 L80 24" fill="none" stroke="' + tr + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        (t.crest ? '<image href="' + esc(t.crest) + '" x="69" y="46" width="15" height="15" preserveAspectRatio="xMidYMid meet"/>' : '<circle cx="76.5" cy="53.5" r="7" fill="' + tr + '"/><text x="76.5" y="56.5" text-anchor="middle" font-family="Anton,Impact,Arial Narrow,sans-serif" font-weight="400" font-size="7.5" fill="' + col + '">' + esc(String(t.n).slice(0, 2).toUpperCase()) + '</text>') +
        '<path d="M40 50 l3 -3 l3 3 l-3 4 z" fill="' + tr + '" opacity=".9"/>' +
        '<text x="60" y="80" text-anchor="middle" font-family="Anton,Impact,Arial Narrow,sans-serif" font-weight="400" font-size="12" font-style="italic" fill="' + ink + '" letter-spacing=".5">MAGNA</text>' +
        '<text x="60" y="89" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="5" fill="' + ink + '" opacity=".8" letter-spacing="2.6">ARENA · 2026</text>'
      :
      // cuello de espalda
      '<path d="M40 24 Q46 29 60 29 Q74 29 80 24 Q74 33 60 33 Q46 33 40 24 Z" fill="' + tr + '"/>' +
      '<path d="M52 30.5 h16" stroke="' + col + '" stroke-width="1.4" opacity=".8"/>' +
      // nombre y número
      '<text x="60" y="51" text-anchor="middle" font-family="Anton,Impact,Arial Narrow,sans-serif" font-weight="400" font-size="' + fs + '" fill="' + ink + '" letter-spacing=".9" opacity=".95">' + esc(nl) + '</text>' +
      '<text x="60" y="98" text-anchor="middle" font-family="Anton,Impact,Arial Narrow,sans-serif" font-weight="400" font-size="42" fill="' + ink + '" stroke="' + (light ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)') + '" stroke-width="2" paint-order="stroke">' + esc(num) + '</text>' +
      '<rect x="54" y="106" width="12" height="5" rx="1" fill="' + tr + '" opacity=".85"/><text x="60" y="110" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="3.6" fill="' + col + '">MAGNA</text>') +
      (o.wave ? '</g>' : '');
    return s; }
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // sellos de forma: V relleno, D solo el contorno tachado
  function stamps(f, cls) { var w = h('span', 'lk-stp' + (cls ? ' ' + cls : '')); if (!f.length) { w.appendChild(h('em', null, 'Sin partidos')); return w; } f.forEach(function (z) { var i = h('i', z === 'w' ? 'w' : 'l', z === 'w' ? 'V' : 'D'); i.title = z === 'w' ? 'Victoria' : 'Derrota'; w.appendChild(i); }); return w; }
  function locker(t, i) {
    var L = h('div', 'lk'), b = h('button', 'lk-b'); b.type = 'button'; L.style.setProperty('--tc', t.col); L.style.setProperty('--d', Math.min(i, 14) * 55 + 'ms'); L.dataset.id = t.id;
    b.setAttribute('aria-label', 'Casillero de ' + t.n + ', puesto ' + t.pos + '. Abrir'); b.setAttribute('aria-expanded', 'false');
    // por dentro
    var bx = h('div', 'lk-box'); bx.appendChild(h('i', 'lk-shelf')); var tr = h('div', 'lk-tr'); t.tro.slice(0, 4).forEach(function (x) { tr.appendChild(h('span', null, (window.MAGNA && MAGNA.TROPHY_ICON && MAGNA.TROPHY_ICON[x.cat]) || '🏆')); }); if (!t.tro.length) tr.appendChild(h('small', null, 'Estante vacío')); bx.appendChild(tr);
    bx.appendChild(h('i', 'lk-hook')); bx.appendChild(shirt(t)); bx.appendChild(h('i', 'lk-boots')); b.appendChild(bx);
    // la puerta
    var dr = h('div', 'lk-door'), df = h('div', 'lk-df'), db = h('div', 'lk-db'); var np = h('span', 'lk-np', t.n); L.appendChild(np);
    df.appendChild(h('i', 'lk-vent')); var no = h('span', 'lk-no'); no.appendChild(h('small', null, 'N.º')); no.appendChild(h('b', null, String(t.pos).padStart(2, '0'))); df.appendChild(no);
    if (t.live) df.appendChild(h('span', 'lk-live', 'En vivo'));
    // afiche de papel pegado con cinta: escudo, nombre, récord y sellos de forma
    var po = h('div', 'lk-po'); po.style.setProperty('--rt', ((Number(t.id) || 1) % 2 ? -1 : 1) * (1.5 + (Number(t.id) || 0) % 3 * .7) + 'deg');
    po.appendChild(h('i', 'lk-tp a')); po.appendChild(h('i', 'lk-tp b')); po.appendChild(crestEl(t, 'lk-pc'));
    var pnm = h('b', 'lk-pn2', t.n); pnm.style.fontSize = 'min(30px,' + Math.min(14, 66 / Math.max(1, String(t.n).length * .6)).toFixed(1) + 'cqw)'; po.appendChild(pnm); po.appendChild(h('span', 'lk-prc', t.rc[0] + t.rc[1] ? t.rc[0] + 'V · ' + t.rc[1] + 'D' : 'Sin partidos'));
    po.appendChild(stamps(t.f.slice(-5), 'lk-sp'));
    po.appendChild(h('small', 'lk-pt', t.tro.length ? t.tro.length + (t.tro.length === 1 ? ' trofeo' : ' trofeos') : 'Temporada 2026'));
    df.appendChild(po); df.appendChild(h('i', 'lk-vent lo'));
    ['tl', 'tr', 'bl', 'br'].forEach(function (c) { df.appendChild(h('i', 'lk-rv ' + c)); });
    df.appendChild(h('i', 'lk-hd')); df.appendChild(h('i', 'lk-lock'));
    db.appendChild(crestEl(t, 'lk-pst')); db.appendChild(h('small', null, '¡Vamos ' + t.n + '!'));
    dr.appendChild(df); dr.appendChild(db); b.appendChild(dr);
    L.dataset.i = i; b.onclick = function () { if (DRAG && DRAG.moved) return; if (VIEW === '3d' && i !== CUR) { go3(i); return; } if (L.classList.contains('open')) { closeAll(); return; } openL(L, t); };
    L.appendChild(b); L.appendChild(h('i', 'lk-bn')); if (t.live) L.appendChild(h('i', 'lk-beacon')); return L;
  }
  function closeAll() { $$('.lk.open').forEach(function (x) { x.classList.remove('open'); var bb = x.querySelector('.lk-b'); if (bb) bb.setAttribute('aria-expanded', 'false'); }); var o = $('.lk-ov'); if (o) { o.classList.remove('on'); setTimeout(function () { o.remove(); }, 300); } OPEN = null; }
  function openL(L, t) { closeAll(); L.classList.add('open'); L.querySelector('.lk-b').setAttribute('aria-expanded', 'true'); OPEN = t.id;
    setTimeout(function () { if (OPEN === t.id) inside(t, L); }, RM ? 0 : 520); }
  // la camiseta grande: escenario con foco, polvo en el aire, tela que ondea y giro 3D (frente y espalda)
  function jersey(t) { var jx = h('div', 'jx'), rig = h('div', 'jx-rig'), sw = h('div', 'jx-sw'), fr = h('div', 'jx-f jx-front'), bk = h('div', 'jx-f jx-back');
    jx.style.setProperty('--tc', t.col); jx.appendChild(h('i', 'jx-beam')); var du = h('div', 'jx-dust'); for (var i = 0; i < 16; i++) { var d = h('i'); d.style.left = (8 + Math.random() * 84) + '%'; d.style.setProperty('--dd', (5 + Math.random() * 6).toFixed(1) + 's'); d.style.animationDelay = (-Math.random() * 8).toFixed(1) + 's'; d.style.setProperty('--dx', (Math.random() * 30 - 15).toFixed(0) + 'px'); du.appendChild(d); } jx.appendChild(du);
    if (t.bn && window.TEAM_BANNER && TEAM_BANNER.fxLayer) { var tt0 = window.MAGNA && MAGNA.by ? MAGNA.by(MAGNA.S.teams, t.id) : null, fxl = TEAM_BANNER.fxLayer(TEAM_BANNER.fxOf && tt0 ? TEAM_BANNER.fxOf(tt0) : t.bfx, { banner: t.bn }); if (fxl) { fxl.classList.add('jx-fx'); jx.appendChild(fxl); } } fr.appendChild(shirt(t, true, null, null, { front: true, wave: true })); bk.appendChild(shirt(t, true, null, null, { wave: true })); fr.appendChild(h('i', 'jx-gl')); bk.appendChild(h('i', 'jx-gl'));
    rig.appendChild(fr); rig.appendChild(bk); sw.appendChild(rig); jx.appendChild(sw); jx.appendChild(h('i', 'jx-shd'));
    var ui = h('div', 'jx-ui'), lab = h('span', 'jx-lab', 'Frente'), turn = h('button', 'jx-turn', '↻ Girar'); turn.type = 'button'; ui.appendChild(lab); ui.appendChild(turn); ui.appendChild(h('small', null, 'o arrástrala')); jx.appendChild(ui);
    var ang = 0, vel = 0, drag = null, raf = 0;
    function paint() { rig.style.transform = 'rotateY(' + ang.toFixed(1) + 'deg)'; var a = ((ang % 360) + 360) % 360, back = a > 90 && a < 270; lab.textContent = back ? 'Espalda · ' + t.n : 'Frente · ' + t.n; jx.style.setProperty('--sd', Math.abs(Math.sin(ang * Math.PI / 180)).toFixed(2)); }
    function settle() { cancelAnimationFrame(raf); var step = function () { if (drag) return; vel *= .94; ang += vel; if (Math.abs(vel) < .25) { var tg = Math.round(ang / 180) * 180, df = tg - ang; ang += df * .12; if (Math.abs(df) < .2) { ang = tg; paint(); return; } } paint(); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
    function spin(to, ms) { cancelAnimationFrame(raf); var a0 = ang, t0 = null; var f = function (ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / ms), e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); ang = a0 + (to - a0) * e; paint(); if (k < 1) raf = requestAnimationFrame(f); else { ang = to; paint(); } }; raf = requestAnimationFrame(f); }
    turn.onclick = function () { spin(Math.round(ang / 180) * 180 + 180, 1100); };
    sw.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, a: ang, lx: e.clientX, lt: performance.now() }; vel = 0; cancelAnimationFrame(raf); sw.setPointerCapture(e.pointerId); jx.classList.add('grab'); });
    sw.addEventListener('pointermove', function (e) { var b = jx.getBoundingClientRect(); jx.style.setProperty('--sx', ((e.clientX - b.left) / b.width * 100).toFixed(1) + '%'); jx.style.setProperty('--sy', ((e.clientY - b.top) / b.height * 100).toFixed(1) + '%'); if (!drag) return; var now = performance.now(); ang = drag.a + (e.clientX - drag.x) * .7; vel = (e.clientX - drag.lx) * .7 / Math.max(8, now - drag.lt) * 16; drag.lx = e.clientX; drag.lt = now; paint(); });
    function up() { if (!drag) return; drag = null; jx.classList.remove('grab'); settle(); } sw.addEventListener('pointerup', up); sw.addEventListener('pointercancel', up);
    paint(); if (!RMo()) setTimeout(function () { jx.classList.add('in'); spin(180, 1800); }, 420); else { jx.classList.add('in'); ang = 180; paint(); }
    return jx; }
  function inside(t, L) {
    var ov = h('div', 'lk-ov'), pn = h('section', 'lk-pn'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Casillero de ' + t.n); pn.style.setProperty('--tc', t.col);
    var x = h('button', 'lk-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar el casillero'); x.onclick = closeAll; pn.appendChild(x);
    var lft = h('div', 'lk-pl'); lft.appendChild(jersey(t)); pn.appendChild(lft);
    var r = h('div', 'lk-pr'); r.appendChild(h('small', 'lk-k', 'Casillero N.º ' + String(t.pos).padStart(2, '0') + ' · ' + CATS[cat].name)); r.appendChild(h('h2', null, t.n));
    if (t.info) r.appendChild(h('p', 'lk-info', t.info));
    var ch = h('div', 'lk-ch'); [['#' + t.pos, 'Puesto'], [String(t.tro.length), 'Trofeos'], [t.f.filter(function (z) { return z === 'w'; }).length + '/' + t.f.length, 'Últimos'], [t.lvl ? t.lvl.charAt(0).toUpperCase() + t.lvl.slice(1) : '—', 'Nivel']].forEach(function (z) { var d = h('div'); d.appendChild(h('b', null, z[0])); d.appendChild(h('small', null, z[1])); ch.appendChild(d); }); r.appendChild(ch);
    var fm = h('div', 'lk-fm'); fm.appendChild(h('small', null, 'Forma')); fm.appendChild(stamps(t.f)); r.appendChild(fm);
    var ros = h('div', 'lk-ros'); ros.appendChild(h('h3', null, 'El perchero del plantel')); var rail = h('div', 'lk-rail'), n0 = 0;
    function hang(p, tag) { n0++; var a = h('a', 'lk-j' + (tag === 'Suplente' ? ' rs' : '')); a.href = 'jugador.html?id=' + encodeURIComponent(p.id); a.style.setProperty('--sw', (n0 % 2 ? 1 : -1) * (2 + n0 % 3) + 'deg'); a.style.animationDelay = (200 + n0 * 90) + 'ms';
      a.appendChild(shirt(t, false, p.name, n0)); var c = h('span', 'lk-jt'); c.appendChild(h('b', null, p.name)); c.appendChild(h('small', null, tag)); a.appendChild(c); rail.appendChild(a); }
    t.st.forEach(function (p) { hang(p, 'Titular'); }); t.rs.forEach(function (p) { hang(p, 'Suplente'); });
    if (n0) ros.appendChild(rail); else ros.appendChild(h('p', 'lk-emp', 'Todavía no tiene jugadores inscritos.'));
    if (t.coach) { var nt = h('div', 'lk-note'); nt.appendChild(h('small', null, 'Director técnico')); nt.appendChild(h('b', null, t.coach)); ros.appendChild(nt); }
    r.appendChild(ros);
    if (t.tro.length) { var sh = h('div', 'lk-tro'); sh.appendChild(h('h3', null, 'Estante de trofeos')); var ul = h('div', 'lk-trl'); t.tro.forEach(function (z) { var d = h('span'); d.appendChild(h('i', null, (window.MAGNA && MAGNA.TROPHY_ICON && MAGNA.TROPHY_ICON[z.cat]) || '🏆')); d.appendChild(h('b', null, z.name)); if (z.season) d.appendChild(h('small', null, z.season)); ul.appendChild(d); }); sh.appendChild(ul); r.appendChild(sh); }
    var go = h('a', 'lk-go', 'Entrar a la página del equipo →'); go.href = 'equipo.html?id=' + encodeURIComponent(t.id); r.appendChild(go);
    pn.appendChild(r); ov.appendChild(pn); ov.onclick = function (e) { if (e.target === ov) closeAll(); };
    document.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add('on'); }); x.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && OPEN != null) closeAll(); });

  function tabsUI() { tabs.innerHTML = ''; CATS.forEach(function (c, k) { var b = h('button', 'lk-tab' + (k === cat ? ' on' : '')); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === cat); b.appendChild(h('small', null, c.ty)); b.appendChild(h('b', null, c.name)); b.appendChild(h('em', null, String(c.teams.length))); b.onclick = function () { pick(k); }; tabs.appendChild(b); }); }
  function pick(k) { if (k !== cat) CUR = 0; cat = k; store('magna_eqcat', CATS[k].id); closeAll(); $$('.lk-tab', tabs).forEach(function (b, j) { b.classList.toggle('on', j === k); b.setAttribute('aria-selected', j === k); if (j === k && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    var c = CATS[k]; grid.innerHTML = ''; $('#lkCt').textContent = c.teams.length + (c.teams.length === 1 ? ' casillero' : ' casilleros');
    if (!c.teams.length) { grid.appendChild(h('div', 'lk-emp', 'Todavía no hay equipos en esta categoría.')); return; }
    if (VIEW === '3d') return stage(c); c.teams.forEach(function (t, i) { grid.appendChild(locker(t, i)); }); }
  // ---------- recorrido en 3D: los casilleros forman una pared curva y la cámara gira hasta el que eliges ----------
  function stage(c) { var mob = innerWidth < 700, W = mob ? 132 : 214; STEP = mob ? 34 : 28; RAD = Math.round((W / 2 + 6) / Math.tan(STEP / 2 * Math.PI / 180)); CUR = Math.min(CUR, c.teams.length - 1);
    var st = h('div', 'lk3'), cam = h('div', 'lk3-cam'), ring = h('div', 'lk3-ring'); st.style.setProperty('--w', W + 'px'); st.style.setProperty('--r', RAD + 'px');
    c.teams.forEach(function (t, i) { var sl = h('div', 'lk3-s'); sl.style.transform = 'rotateY(' + (i * STEP) + 'deg) translateZ(' + RAD + 'px)'; sl.appendChild(locker(t, i)); ring.appendChild(sl); });
    cam.appendChild(ring); st.appendChild(h('i', 'lk3-lamp')); st.appendChild(cam); st.appendChild(h('i', 'lk3-floor'));
    var pv = h('button', 'lk3-ar l', '‹'), nx = h('button', 'lk3-ar r', '›'); pv.type = nx.type = 'button'; pv.setAttribute('aria-label', 'Casillero anterior'); nx.setAttribute('aria-label', 'Casillero siguiente'); pv.onclick = function () { go3(CUR - 1); }; nx.onclick = function () { go3(CUR + 1); }; st.appendChild(pv); st.appendChild(nx);
    grid.appendChild(st); var inf = h('div', 'lk3-info'); inf.id = 'lk3Info'; grid.appendChild(inf); var dk = h('div', 'lk3-dock'); dk.id = 'lk3Dock';
    c.teams.forEach(function (t, i) { var d = h('button', 'lk3-d'); d.type = 'button'; d.style.setProperty('--tc', t.col); d.setAttribute('aria-label', t.n); d.appendChild(crestEl(t, 'lk3-dc')); d.onclick = function () { go3(i); }; dk.appendChild(d); }); grid.appendChild(dk);
    // arrastrar para girar
    st.addEventListener('pointerdown', function (e) { if (e.button) return; DRAG = { x: e.clientX, a: CUR * STEP, moved: false }; });
    st.addEventListener('pointermove', function (e) { if (!DRAG) return; var dx = e.clientX - DRAG.x; if (Math.abs(dx) > 6) DRAG.moved = true; if (DRAG.moved) { ring.style.transition = 'none'; ring.style.transform = 'translateZ(' + (-RAD) + 'px) rotateY(' + (-(DRAG.a - dx * .28)) + 'deg)'; } });
    function up(e) { if (!DRAG) return; var d = DRAG; if (d.moved) { ring.style.transition = ''; var dx = e.clientX - d.x; go3(Math.round((d.a - dx * .28) / STEP)); } setTimeout(function () { DRAG = null; }, 30); }
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up); st.addEventListener('pointerleave', function (e) { if (DRAG && DRAG.moved) up(e); });
    go3(CUR, true); }
  function go3(i, quiet) { var c = CATS[cat], ring = $('.lk3-ring'); if (!c || !ring) return; i = Math.max(0, Math.min(c.teams.length - 1, i)); if (i !== CUR) closeAll(); CUR = i;
    ring.style.transform = 'translateZ(' + (-RAD) + 'px) rotateY(' + (-i * STEP) + 'deg)';
    $$('.lk3-s', ring).forEach(function (sl, k) { var d = Math.abs(k - i) * STEP; sl.classList.toggle('on', k === i); sl.style.setProperty('--fade', Math.max(0, 1 - d / 95).toFixed(2)); sl.style.visibility = d > 100 ? 'hidden' : ''; sl.querySelector('.lk-b').tabIndex = k === i ? 0 : -1; });
    $$('.lk3-d').forEach(function (d, k) { d.classList.toggle('on', k === i); if (k === i && !quiet && d.scrollIntoView) d.scrollIntoView({ block: 'nearest', inline: 'center', behavior: RM ? 'auto' : 'smooth' }); });
    var pv = $('.lk3-ar.l'), nx = $('.lk3-ar.r'); if (pv) pv.disabled = i <= 0; if (nx) nx.disabled = i >= c.teams.length - 1;
    var t = c.teams[i], inf = $('#lk3Info'); if (!inf) return; inf.innerHTML = ''; inf.style.setProperty('--tc', t.col);
    var l = h('div', 'lk3-il'); l.appendChild(h('small', null, 'Casillero ' + (i + 1) + ' de ' + c.teams.length + ' · ' + c.name)); l.appendChild(h('b', null, t.n));
    var m = h('div', 'lk3-im'); [[t.pos + '.º', 'Puesto'], [t.rc[0] + '-' + t.rc[1], 'V-D'], [String(t.tro.length), 'Trofeos'], [String(t.st.length + t.rs.length), 'Jugadores']].forEach(function (z) { var d = h('span'); d.appendChild(h('b', null, z[0])); d.appendChild(h('small', null, z[1])); m.appendChild(d); }); l.appendChild(m);
    var fm = h('div', 'lk-fm'); fm.appendChild(stamps(t.f)); if (t.live) fm.appendChild(h('span', 'lk3-live', 'Jugando ahora')); l.appendChild(fm); inf.appendChild(l);
    var ac = h('div', 'lk3-ac'), ob = h('button', 'lk3-open', '🔑 Abrir casillero'); ob.type = 'button'; ob.onclick = function () { var L = $('.lk3-s.on .lk'); if (L) openL(L, t); }; ac.appendChild(ob); var go = h('a', 'lk3-go', 'Página del equipo →'); go.href = 'equipo.html?id=' + encodeURIComponent(t.id); ac.appendChild(go); inf.appendChild(ac); }
  function viewUI() { var w = $('#lkView'); if (!w) return; w.innerHTML = ''; [['3d', '🎥 Recorrer el vestuario'], ['grid', '▦ Ver todos']].forEach(function (v) { var b = h('button', VIEW === v[0] ? 'on' : '', v[1]); b.type = 'button'; b.setAttribute('aria-pressed', VIEW === v[0]); b.onclick = function () { if (VIEW === v[0]) return; VIEW = v[0]; store('magna_eqview', VIEW); document.body.classList.toggle('lk-3d', VIEW === '3d'); viewUI(); pick(cat); }; w.appendChild(b); }); document.body.classList.toggle('lk-3d', VIEW === '3d'); }
  document.addEventListener('keydown', function (e) { if (VIEW !== '3d' || OPEN != null || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (e.key === 'ArrowRight') { e.preventDefault(); go3(CUR + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go3(CUR - 1); } });
  var rz = null; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (VIEW === '3d' && OPEN == null && CATS[cat]) pick(cat); }, 250); });
  function render(force) { var nc = build(), sig = JSON.stringify(nc.map(function (c) { return [c.id, c.name, c.teams.map(function (t) { return [t.id, t.pos, t.live, t.f, t.tro.length, t.st.length]; })]; })); if (!force && sig === SIG) return; SIG = sig;
    var was = CATS[cat] && CATS[cat].id; CATS = nc;
    if (!CATS.length) { grid.innerHTML = ''; grid.appendChild(h('div', 'lk-emp', 'Todavía no hay equipos registrados.')); return; }
    var want = force ? store('magna_eqcat') : was, k = CATS.findIndex(function (c) { return c.id === want; }); cat = k < 0 ? 0 : k; tabsUI(); if (OPEN == null || force) pick(cat); }
  viewUI(); render(true);
  // los nombres del afiche se achican solos hasta caber
  function fitNames() { document.querySelectorAll('.lk-pn2').forEach(function (el) { if (!el.clientWidth) return; var fs = parseFloat(getComputedStyle(el).fontSize), n = 0; while (el.scrollWidth > el.clientWidth + 1 && fs > 8 && n++ < 30) { fs -= 1; el.style.fontSize = fs + 'px'; } }); }
  var fr0 = 0; function fitSoon() { cancelAnimationFrame(fr0); fr0 = requestAnimationFrame(fitNames); }
  try { new MutationObserver(fitSoon).observe(grid, { childList: true, subtree: true }); } catch (e) {} fitSoon(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSoon);
  var rt = null; addEventListener('magna:update', function () { clearTimeout(rt); rt = setTimeout(function () { render(false); }, 300); });
})();
