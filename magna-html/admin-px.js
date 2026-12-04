'use strict';
// Panel nuevo: estructura por áreas, inicio «Hoy» con lo que falta hacer y carga rápida de resultados.
// Las secciones por dentro son las mismas del panel (admin.js y sus módulos): aquí solo cambia cómo se llega a ellas.
window.ADMIN_PX_INIT = function (A, O) {
  var LIGHT = !!(O && O.light);
  var h = A.h, S = function () { return MAGNA.S; }, TABS = A.TABS;
  var AREAS = [
    { id: 'hoy', l: 'Hoy', i: 'home', c: '#ff7a2f', tabs: ['resumen'] },
    { id: 'partidos', l: 'Partidos', i: 'cal', c: '#32d583', tabs: ['partidos', 'vivo', 'stream'] },
    { id: 'compe', l: 'Competiciones', s: 'Torneos', i: 'cup', c: '#ffc53d', tabs: ['torneos', 'ligas', 'balon', 'historial'] },
    { id: 'comu', l: 'Comunidad', i: 'shield', c: '#b07cff', tabs: ['equipos', 'jugadores', 'roles', 'eventos'] },
    { id: 'eco', l: 'Economía', s: 'Economía', i: 'coin', c: '#c6ff1a', tabs: ['mercado', 'economia', 'tienda', 'regalos'] },
    { id: 'mas', l: 'Noticias y sistema', s: 'Noticias', i: 'news', c: '#4cc3ff', tabs: ['noticias', 'actividad', 'registro', 'respaldo'] }
  ];
  var SHORT = { resumen: 'Hoy', partidos: 'Partidos', vivo: 'En vivo', stream: 'Streaming', torneos: 'Torneos', ligas: 'Ligas', balon: 'Balón de Oro', historial: 'Historial', equipos: 'Equipos', jugadores: 'Jugadores', roles: 'Accesos', eventos: 'Planes', mercado: 'Mercado', economia: 'Bits y Bucks', tienda: 'Tienda', regalos: 'Regalos', noticias: 'Noticias', actividad: 'Actividad', registro: 'Registro', respaldo: 'Respaldos' };
  var XI = {
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    score: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14M7 10v4M17 10v4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    warn: '<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18h.01"/>',
    layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>'
  };
  function ico(k) { if (!XI[k]) return A.icon(k); var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = XI[k]; return s; }
  function tabOf(id) { return TABS.filter(function (t) { return t.id === id; })[0]; }
  function areaOf(id) { return AREAS.filter(function (a) { return a.tabs.indexOf(id) >= 0; })[0] || AREAS[0]; }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function cnt(t) { try { return t && t.ct ? t.ct() : 0; } catch (e) { return 0; } }
  function T(m) { return m.at ? Date.parse(m.at.replace(' ', 'T') + 'Z') : Infinity; }
  function pending(m) { return m.status === 'scheduled' || m.status === 'live'; }
  function compName(m) { var c = MAGNA.compOf(m); return c ? c.name : 'Amistoso'; }
  function el(id) { return document.getElementById(id); }

  // ---------- estructura ----------
  var rail = el('pxrail'), head = el('pxhead'), dock = el('pxdock'), sheet = el('pxsheet'), fab = el('pxfab');
  function goTab(id) { closeSheet(); A.go(id); }
  function remember(id) { if (id === 'resumen') return; var r = lsGet('px_recent', []).filter(function (x) { return x !== id; }); r.unshift(id); lsSet('px_recent', r.slice(0, 4)); }
  function brand() { var b = h('button', 'px-brand'); b.type = 'button'; b.onclick = function () { goTab('resumen'); }; var im = h('img'); im.src = 'logo-sm.webp'; im.alt = ''; b.appendChild(im); var tx = h('span'); tx.appendChild(h('b', null, 'Magna Arena')); tx.appendChild(h('small', null, 'Panel de control')); b.appendChild(tx); return b; }
  function railDraw(cur) {
    if (!rail) return; rail.innerHTML = '';
    var br = h('button', 'px-logo-b'); br.type = 'button'; br.setAttribute('data-tip', 'Magna Arena · Hoy'); br.setAttribute('aria-label', 'Magna Arena, ir a Hoy'); var im = h('img'); im.src = 'logo-sm.webp'; im.alt = ''; br.appendChild(im); br.onclick = function () { goTab('resumen'); }; rail.appendChild(br);
    var nav = h('nav', 'px-areas'); nav.setAttribute('aria-label', 'Áreas del panel');
    AREAS.forEach(function (a) {
      var on = a.tabs.indexOf(cur) >= 0, b = h('button', 'px-at' + (on ? ' on' : '')); b.type = 'button'; b.setAttribute('data-tip', a.l); b.setAttribute('aria-label', a.l); if (on) b.setAttribute('aria-current', 'page'); b.appendChild(ico(a.i));
      var n = a.tabs.reduce(function (s, id) { var v = cnt(tabOf(id)); return s + (typeof v === 'number' ? v : 0); }, 0), live = a.tabs.some(function (id) { return String(cnt(tabOf(id))) === '●'; }) || (a.id === 'partidos' && A.liveMatches().length);
      if (a.id !== 'hoy' && live) b.appendChild(h('i', 'px-live')); else if (a.id !== 'hoy' && n) b.appendChild(h('em', null, n > 99 ? '99+' : String(n)));
      b.onclick = function () { goTab(on ? cur : a.tabs[0]); }; b.onmouseenter = function () { A.prefetch(a.tabs[0]); }; nav.appendChild(b); });
    rail.appendChild(nav);
    var ft = h('div', 'px-rf'), site = h('a', 'px-at'); site.href = 'index.html'; site.target = '_blank'; site.rel = 'noopener'; site.setAttribute('data-tip', 'Ver el sitio'); site.setAttribute('aria-label', 'Ver el sitio'); site.appendChild(A.icon('ext')); ft.appendChild(site);
    var old = h('a', 'px-at'); old.href = 'admin-clasico.html'; old.setAttribute('data-tip', 'Panel clásico'); old.setAttribute('aria-label', 'Panel clásico'); old.appendChild(ico('layout')); ft.appendChild(old); rail.appendChild(ft);
  }
  function headDraw(t) {
    if (!head) return; head.innerHTML = ''; var a = areaOf(t.id); head.hidden = t.id === 'resumen'; if (head.hidden) return;
    var r = h('div', 'px-h1'), tx = h('div'), cr = h('div', 'px-crumb'); cr.appendChild(h('span', null, a.l)); cr.appendChild(h('i', null, '/')); cr.appendChild(h('b', null, SHORT[t.id] || t.l)); tx.appendChild(cr);
    tx.appendChild(h('h1', null, t.l)); tx.appendChild(h('p', null, t.d)); r.appendChild(tx);
    if (t.p) { var lk = h('a', 'px-lk'); lk.href = t.p; lk.target = '_blank'; lk.rel = 'noopener'; lk.appendChild(h('span', null, 'Ver en el sitio')); lk.appendChild(A.icon('ext')); r.appendChild(lk); }
    head.appendChild(r);
    if (a.tabs.length > 1) { var tb = h('div', 'px-tabs'); tb.setAttribute('role', 'tablist'); a.tabs.forEach(function (id) { var x = tabOf(id); if (!x) return; var b = h('button', id === t.id ? 'on' : null); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', id === t.id ? 'true' : 'false'); b.appendChild(h('span', null, SHORT[id] || x.l)); var k = cnt(x); if (k) b.appendChild(h('em', null, String(k))); b.onclick = function () { goTab(id); }; tb.appendChild(b); }); head.appendChild(tb); }
  }
  function dockDraw(cur) {
    if (!dock) return; dock.innerHTML = ''; var ar = areaOf(cur).id;
    [['hoy', 'Hoy', 'home', 'resumen'], ['partidos', 'Partidos', 'cal', 'partidos'], ['__r', 'Resultado', 'score'], ['comu', 'Comunidad', 'shield', 'equipos'], ['__m', 'Más', 'grid']].forEach(function (x) {
      var b = h('button', 'px-di' + (x[0] === '__r' ? ' fab' : '') + (x[0] === ar || (x[0] === '__m' && ['compe', 'eco', 'mas'].indexOf(ar) >= 0) ? ' on' : '')); b.type = 'button';
      var ic = h('span', 'px-dic'); ic.appendChild(ico(x[2])); b.appendChild(ic); b.appendChild(h('span', 'px-dl', x[1]));
      if (x[0] === 'partidos' && A.liveMatches().length) b.appendChild(h('i', 'px-dot'));
      b.onclick = function () { if (x[0] === '__r') quick(); else if (x[0] === '__m') openSheet(); else goTab(x[3]); }; dock.appendChild(b); });
  }
  function openSheet() {
    if (!sheet) return; sheet.innerHTML = ''; var cur = A.tab();
    var pn = h('div', 'px-sp'); pn.setAttribute('role', 'dialog'); pn.setAttribute('aria-label', 'Todas las secciones');
    var hd = h('div', 'px-sph'); hd.appendChild(h('b', null, 'Todas las secciones')); var x = h('button', 'px-spx'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar'); x.appendChild(ico('x')); x.onclick = closeSheet; hd.appendChild(x); pn.appendChild(hd);
    var cnw = h('button', 'px-spnew'); cnw.type = 'button'; cnw.appendChild(A.icon('plus')); cnw.appendChild(h('span', null, 'Crear algo nuevo')); cnw.onclick = function () { closeSheet(); create(); }; pn.appendChild(cnw);
    var rec = lsGet('px_recent', []).filter(tabOf);
    if (rec.length) { pn.appendChild(h('h4', null, 'Recientes')); var rr = h('div', 'px-rec'); rec.forEach(function (id) { var b = h('button'); b.type = 'button'; b.textContent = SHORT[id] || tabOf(id).l; b.onclick = function () { goTab(id); }; rr.appendChild(b); }); pn.appendChild(rr); }
    AREAS.forEach(function (a) { if (a.id === 'hoy') return; var g = h('div', 'px-sg'); g.style.setProperty('--c', a.c); var gh = h('h4'); gh.appendChild(ico(a.i)); gh.appendChild(document.createTextNode(a.l)); g.appendChild(gh); var gr = h('div', 'px-sgr');
      a.tabs.forEach(function (id) { var t = tabOf(id); if (!t) return; var b = h('button', id === cur ? 'on' : null); b.type = 'button'; b.appendChild(h('b', null, SHORT[id] || t.l)); var k = cnt(t); if (k) b.appendChild(h('em', null, String(k))); b.onclick = function () { goTab(id); }; gr.appendChild(b); });
      g.appendChild(gr); pn.appendChild(g); });
    var ft = h('div', 'px-spf'), site = h('a'); site.href = 'index.html'; site.target = '_blank'; site.rel = 'noopener'; site.textContent = 'Ver el sitio ↗'; ft.appendChild(site); var old = h('a'); old.href = 'admin-clasico.html'; old.textContent = 'Panel clásico'; ft.appendChild(old); pn.appendChild(ft);
    sheet.appendChild(pn); sheet.hidden = false; document.body.classList.add('px-sheet-on'); setTimeout(function () { sheet.classList.add('in'); }, 10);
  }
  function closeSheet() { if (!sheet || sheet.hidden) return; sheet.classList.remove('in'); document.body.classList.remove('px-sheet-on'); sheet.hidden = true; }
  if (sheet) sheet.onclick = function (e) { if (e.target === sheet) closeSheet(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  if (fab) { fab.innerHTML = ''; fab.appendChild(ico('score')); fab.appendChild(h('span', null, 'Cargar resultado')); fab.onclick = function () { quick(); }; }

  // ---------- crear: un solo lugar para crear cualquier cosa ----------
  var CREATE = [
    ['cup', 'Torneo', 'Champions, Mundial, eliminatoria… con calendario automático', '#ffc53d', function () { A.go('torneos'); A.comp('newTour'); }],
    ['league', 'Liga', 'Elige equipos y se crean todas las jornadas', '#4cc3ff', function () { A.go('ligas'); A.comp('newLeague'); }],
    ['cal', 'Partido', 'Un partido suelto o un amistoso', '#32d583', function () { A.matchDlg(null); }],
    ['shield', 'Equipo', 'Nombre, escudo y descripción', '#b07cff', function () { A.form('team'); }],
    ['user', 'Jugador', 'Con su cuenta y código de acceso', '#4cc3ff', function () { A.form('player'); }],
    ['news', 'Noticia', 'Escríbela o pídesela al redactor IA', '#ff5fa2', function () { window.__newsOpenEditor = true; A.go('noticias'); }],
    ['cal', 'Plan', 'Torneo relámpago, transmisión o premiación', '#32d583', function () { A.go('eventos'); }],
    ['gift', 'Regalo de Bits', 'Premia a jugadores o a toda la comunidad', '#ff7a2f', function () { A.giftDlg(); }],
    ['bag', 'Mercado de fichajes', 'Ábrelo ahora o prográmalo', '#c6ff1a', function () { if (MAGNA.marketState && MAGNA.marketState().open) A.go('mercado'); else A.closesDlg(true); }],
    ['star', 'Artículo de tienda', 'Colores, marcos, placas o títulos', '#ff5fa2', function () { A.go('tienda'); }]
  ];
  function create() {
    A.dialog('¿Qué quieres crear?', function (b, close) {
      b.classList.add('px-cr'); var g = h('div', 'px-crg');
      CREATE.forEach(function (x) { var it = h('button', 'px-ci'); it.type = 'button'; it.style.setProperty('--c', x[3]); var ic = h('span', 'px-cic'); ic.appendChild(ico(x[0])); it.appendChild(ic); var tx = h('span'); tx.appendChild(h('b', null, x[1])); tx.appendChild(h('small', null, x[2])); it.appendChild(tx);
        it.onclick = function () { close(); setTimeout(x[4], 30); }; g.appendChild(it); });
      b.appendChild(g);
    });
  }
  var bar = document.querySelector('.px-bar') || document.querySelector('.ntop');
  var resB = null; if (bar && !bar.querySelector('.px-res')) { resB = h('button', 'px-res'); resB.type = 'button'; resB.appendChild(ico('score')); resB.appendChild(h('span', null, 'Resultado')); resB.onclick = function () { quick(); }; var sr0 = document.getElementById('nsrch'); bar.insertBefore(resB, sr0 ? sr0.nextSibling : null); }
  function resCount() { if (!resB) return; var n = S().matches.filter(pending).length, e = resB.querySelector('em'); if (!e) { e = h('em'); resB.appendChild(e); } e.textContent = n; e.hidden = !n; }
  if (bar && !bar.querySelector('.px-new')) { var nb = h('button', 'px-new'); nb.type = 'button'; nb.setAttribute('aria-label', 'Crear'); nb.appendChild(A.icon('plus')); nb.appendChild(h('span', null, 'Crear')); nb.onclick = create; var sr = document.getElementById('nsrch'); bar.insertBefore(nb, resB ? resB.nextSibling : sr ? sr.nextSibling : null); }

  // ---------- carga rápida de resultados ----------
  function sortPend(L) { var now = Date.now(); return L.slice().sort(function (a, b) { var la = a.status === 'live' ? 0 : T(a) < now ? 1 : a.at ? 2 : 3, lb = b.status === 'live' ? 0 : T(b) < now ? 1 : b.at ? 2 : 3; if (la !== lb) return la - lb; if (la < 3) return T(a) - T(b); return rk(a) - rk(b) || a.id - b.id; }); }
  function rk(m) { var r = m.round || '', n = Number((r.match(/(\d+)\s*$/) || [])[1] || 0); return (/pendiente/i.test(r) ? 0 : /vuelta/i.test(r) ? 200 : 100) + n; }
  function quick(pre) {
    A.dialog('Cargar resultado', function (b, close) {
      b.classList.add('px-q'); var box = h('div'); b.appendChild(box);
      function list(q0) {
        box.innerHTML = ''; var all = sortPend(S().matches.filter(pending));
        if (!all.length) { box.appendChild(h('p', 'sub', 'No hay partidos por jugar. Programa uno en Partidos.')); return; }
        var sr = h('label', 'px-qs'); sr.appendChild(A.icon('search')); var inp = h('input'); inp.type = 'search'; inp.placeholder = 'Buscar equipo…'; inp.value = q0 || ''; sr.appendChild(inp); box.appendChild(sr);
        var ul = h('div', 'px-ql'), now = Date.now(), lastK = null; box.appendChild(ul);
        function draw() { ul.innerHTML = ''; lastK = null; var q = A.nk(inp.value), n = 0;
          all.forEach(function (m) { var nm = MAGNA.teamName(m.home) + ' ' + MAGNA.teamName(m.away); if (q && A.nk(nm + ' ' + compName(m)).indexOf(q) < 0) return; if (++n > 60) return;
            var k = m.status === 'live' ? '● En vivo' : T(m) < now ? 'Atrasados · ya pasó la hora' : m.at ? 'Con fecha' : compName(m) + ' · ' + String(m.round || 'Sin ronda').replace(/^Grupo\s+\S+\s*·\s*/, '');
            if (k !== lastK) { lastK = k; ul.appendChild(h('h5', m.status === 'live' ? 'lv' : T(m) < now ? 'late' : null, k)); }
            var r = h('button', 'px-qr'); r.type = 'button'; var tm = h('span', 'px-qt'); tm.appendChild(M.crest(m.home, MAGNA.teamName(m.home), 26)); tm.appendChild(h('b', null, MAGNA.teamName(m.home))); tm.appendChild(h('i', null, m.status === 'live' ? (m.hs || 0) + '-' + (m.as || 0) : 'vs')); tm.appendChild(h('b', null, MAGNA.teamName(m.away))); tm.appendChild(M.crest(m.away, MAGNA.teamName(m.away), 26)); r.appendChild(tm);
            r.appendChild(h('small', null, (m.group ? 'Grupo ' + m.group + ' · ' : '') + (m.at ? A.fdate(m.at) : compName(m)))); r.appendChild(ico('chev')); r.onclick = function () { score(m, inp.value); }; ul.appendChild(r); });
          if (!n) ul.appendChild(h('p', 'sub', 'Ningún partido con «' + inp.value + '».')); }
        inp.oninput = draw; draw(); setTimeout(function () { if (window.matchMedia('(min-width: 760px)').matches) inp.focus(); }, 50);
      }
      function score(m, q0) {
        box.innerHTML = ''; var v = { h: m.hs == null ? 0 : m.hs, a: m.as == null ? 0 : m.as, wo: null }, c = MAGNA.compOf(m);
        var bk = h('button', 'px-back'); bk.type = 'button'; bk.textContent = '‹ Otro partido'; bk.onclick = function () { list(q0); }; box.appendChild(bk);
        box.appendChild(h('p', 'px-qm', compName(m) + (m.round ? ' · ' + m.round : '')));
        var sb = h('div', 'px-sb'), err = h('p', 'err');
        function side(k, tid) { var w = h('div', 'px-sd'); w.style.setProperty('--tc', MAGNA.teamColor(tid)); w.appendChild(M.crest(tid, MAGNA.teamName(tid), 52)); w.appendChild(h('b', 'px-tn', MAGNA.teamName(tid)));
          var st = h('div', 'px-st'), mi = h('button', 'px-pm', '−'), nu = h('output', 'px-n', String(v[k])), pl = h('button', 'px-pm', '+'); mi.type = pl.type = 'button'; mi.setAttribute('aria-label', 'Restar a ' + MAGNA.teamName(tid)); pl.setAttribute('aria-label', 'Sumar a ' + MAGNA.teamName(tid));
          mi.onclick = function () { v[k] = Math.max(0, v[k] - 1); v.wo = null; paint(); }; pl.onclick = function () { v[k] = Math.min(99, v[k] + 1); v.wo = null; paint(); }; st.appendChild(mi); st.appendChild(nu); st.appendChild(pl); w.appendChild(st);
          var wb = h('button', 'px-wo', 'Ganó por W'); wb.type = 'button'; wb.title = 'El rival no se presentó: 2-0'; wb.onclick = function () { v.wo = k; v[k] = 2; v[k === 'h' ? 'a' : 'h'] = 0; paint(); }; w.appendChild(wb); w._n = nu; w._wo = wb; return w; }
        var hs = side('h', m.home), as = side('a', m.away); sb.appendChild(hs); sb.appendChild(h('span', 'px-vs', '–')); sb.appendChild(as); box.appendChild(sb); box.appendChild(err);
        function paint() { hs._n.textContent = v.h; as._n.textContent = v.a; hs._wo.classList.toggle('on', v.wo === 'h'); as._wo.classList.toggle('on', v.wo === 'a'); hs.classList.toggle('win', v.h > v.a); as.classList.toggle('win', v.a > v.h); err.textContent = ''; }
        paint();
        var r = h('div', 'row px-qa');
        if (m.status !== 'finished') r.appendChild(A.btn('Narrar en vivo', function () { close(); A.setLive(m.id); A.go('vivo'); }));
        var sv = A.btn('Guardar resultado', function () {
          if (v.h === v.a) { err.textContent = 'No existen los empates: un equipo debe ganar.'; return; }
          if (c && c.status === 'finished') { err.textContent = 'La competición ya finalizó.'; return; }
          var corr = m.status === 'finished'; m.hs = v.h; m.as = v.a; m.status = 'finished'; if (v.wo) m.wo = v.wo; else delete m.wo; if (!corr) m.ended = MAGNA.now();
          MAGNA.addNews('match_result', (corr ? 'Resultado corregido: ' : 'Final: ') + MAGNA.teamName(m.home) + ' ' + v.h + ' - ' + v.a + ' ' + MAGNA.teamName(m.away) + (v.wo ? ' (por W)' : '') + ' (' + compName(m) + ').');
          A.commit('Resultado guardado: ' + MAGNA.teamName(m.home) + ' ' + v.h + '-' + v.a + ' ' + MAGNA.teamName(m.away));
          if (S().matches.some(pending)) list(q0); else close(); }, 'o');
        r.appendChild(sv); box.appendChild(r);
      }
      if (pre) score(pre); else list();
    });
  }

  // ---------- Hoy: lo que falta hacer ----------
  function home(b) {
    b.classList.add('px-home'); var s = S(), now = Date.now(), lv = A.liveMatches(), pend = s.matches.filter(function (m) { return m.status === 'scheduled'; });
    var late = pend.filter(function (m) { return m.at && T(m) < now; }), nod = pend.filter(function (m) { return !m.at; }), reqs = A.pendingReqs();
    var ms = MAGNA.marketState ? MAGNA.marketState() : {}, deals = (s.deals || []).filter(function (d) { return d.status === 'awaiting'; }), auc = (s.auctions || []).filter(function (a) { return a.status === 'open'; }), offs = (s.offers || []).filter(function (o) { return o.status === 'pending' || o.status === 'countered'; });
    var noDt = s.teams.filter(function (t) { return !t.coach; }), inc = s.teams.filter(function (t) { return s.players.filter(function (p) { return p.teamId === t.id; }).length < 4; });
    var hr = new Date().getHours(), who = window.MAGNA_ADMIN ? String(MAGNA_ADMIN.email || '').split('@')[0] : '';
    var hero = h('section', 'px-hero'), ht = h('div');
    ht.appendChild(h('span', 'px-eb', new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })));
    ht.appendChild(h('h1', null, (hr < 12 ? 'Buenos días' : hr < 19 ? 'Buenas tardes' : 'Buenas noches') + (who ? ', ' + who.charAt(0).toUpperCase() + who.slice(1) : '')));
    var todo = [];
    if (lv.length) todo.push({ c: '#ff4d6d', i: 'live', n: lv.length, t: lv.length === 1 ? 'Partido en vivo' : 'Partidos en vivo', d: lv.map(function (m) { return MAGNA.teamName(m.home) + ' ' + (m.hs || 0) + '-' + (m.as || 0) + ' ' + MAGNA.teamName(m.away); }).join(' · '), a: 'Abrir consola', f: function () { A.setLive(lv[0].id); A.go('vivo'); }, hot: 1 });
    if (late.length) todo.push({ c: '#ff7a2f', i: 'score', n: late.length, t: 'Resultados por cargar', d: 'Ya pasó su hora y no tienen marcador.', a: 'Cargar', f: function () { quick(); }, hot: 1 });
    if (reqs.length) todo.push({ c: '#ffd23f', i: 'cal', n: reqs.length, t: reqs.length === 1 ? 'Amistoso propuesto' : 'Amistosos propuestos', d: 'Los DT esperan tu respuesta.', a: 'Responder', f: function () { A.setMView('cards'); A.go('partidos'); } });
    if (deals.length) todo.push({ c: '#c6ff1a', i: 'bag', n: deals.length, t: 'Traspasos esperando al jugador', d: 'Se aceptan solos al vencer el plazo.', a: 'Ver', f: function () { A.go('mercado'); } });
    if (MAGNA.mDue && MAGNA.mDue()) todo.push({ c: '#c6ff1a', i: 'clock', n: '!', t: 'Mercado con cosas vencidas', d: 'Subastas u ofertas que ya terminaron.', a: 'Procesar', f: function () { A.go('mercado'); } });
    if (s.ballonVote) todo.push({ c: '#ffd23f', i: 'ball', n: '●', t: 'Votación del Balón de Oro abierta', d: 'Cuando quieras, elige al ganador.', a: 'Ver', f: function () { A.go('balon'); } });
    if (noDt.length) todo.push({ c: '#b07cff', i: 'shield', n: noDt.length, t: noDt.length === 1 ? 'Equipo sin DT' : 'Equipos sin DT', d: noDt.slice(0, 4).map(function (t) { return t.name; }).join(', ') + (noDt.length > 4 ? '…' : ''), a: 'Asignar', f: function () { A.go('equipos'); } });
    if (inc.length) todo.push({ c: '#8c8c9c', i: 'user', n: inc.length, t: 'Plantillas incompletas', d: 'Con menos de 4 jugadores.', a: 'Ver', f: function () { A.go('equipos'); } });
    ht.appendChild(h('p', null, todo.length ? 'Tienes ' + todo.length + (todo.length === 1 ? ' cosa pendiente.' : ' cosas pendientes.') : 'Todo está al día. 🎉'));
    var stt = h('div', 'px-stats'); [[lv.length, 'en vivo', lv.length ? 'live' : ''], [s.matches.filter(pending).length, 'por jugar'], [s.teams.length, 'equipos'], [s.players.length, 'jugadores']].forEach(function (x) { var sp = h('span', x[2] || null); sp.appendChild(h('b', null, String(x[0]))); sp.appendChild(document.createTextNode(x[1])); stt.appendChild(sp); }); ht.appendChild(stt);
    hero.appendChild(ht);
    var big = h('button', 'px-big'); big.type = 'button'; big.appendChild(ico('score')); var bt = h('span'); bt.appendChild(h('b', null, 'Cargar resultado')); var np = s.matches.filter(pending).length; bt.appendChild(h('small', null, np + (np === 1 ? ' partido por jugar' : ' partidos por jugar'))); big.appendChild(bt); big.onclick = function () { quick(); }; var hb = h('div', 'px-hb'); hb.appendChild(big); var cb2 = h('button', 'px-big2'); cb2.type = 'button'; cb2.appendChild(A.icon('plus')); cb2.appendChild(h('span', null, 'Crear')); cb2.onclick = create; hb.appendChild(cb2); hero.appendChild(hb);
    b.appendChild(hero);

    var grid = h('div', 'px-hg'), col1 = h('div', 'px-col'), col2 = h('div', 'px-col'); grid.appendChild(col1); grid.appendChild(col2); b.appendChild(grid);
    // pendientes
    var tb = card(col1, 'Qué falta hacer');
    if (!todo.length) { var ok = h('div', 'px-ok'); ok.appendChild(ico('check')); ok.appendChild(h('b', null, '¡Todo al día!')); ok.appendChild(h('small', null, 'No hay resultados atrasados ni solicitudes esperando.')); tb.appendChild(ok); }
    todo.forEach(function (x) { var r = h('button', 'px-td' + (x.hot ? ' hot' : '')); r.type = 'button'; r.style.setProperty('--c', x.c); var ic = h('span', 'px-ti'); ic.appendChild(ico(x.i)); r.appendChild(ic);
      var tx = h('span', 'px-tt'); tx.appendChild(h('b', null, x.t)); tx.appendChild(h('small', null, x.d)); r.appendChild(tx); r.appendChild(h('em', null, String(x.n))); r.appendChild(h('span', 'px-ta', x.a)); r.onclick = x.f; tb.appendChild(r); });
    // competiciones en curso
    var cb = card(col1, 'Competiciones en curso', 'Ver partidos', function () { A.setMView('falta'); A.setMF(''); A.go('partidos'); });
    var comps = s.tournaments.map(function (c) { return ['tournament', c]; }).concat(s.leagues.map(function (c) { return ['league', c]; })).map(function (x) { var L = s.matches.filter(function (m) { return m.type === x[0] && m.cid === x[1].id && m.status !== 'cancelled'; }); return { ty: x[0], c: x[1], all: L.length, fin: L.filter(function (m) { return m.status === 'finished'; }).length, nod: L.filter(function (m) { return m.status === 'scheduled' && !m.at; }).length }; }).filter(function (x) { return x.c.status === 'active' && x.all > x.fin; });
    if (!comps.length) cb.appendChild(h('p', 'px-mt', 'No hay competiciones con partidos por jugar.'));
    comps.forEach(function (x) { var r = h('button', 'px-cp'); r.type = 'button'; var tx = h('span'); tx.appendChild(h('b', null, x.c.name)); tx.appendChild(h('small', null, 'Faltan ' + (x.all - x.fin) + ' de ' + x.all + ' partidos' + (x.nod ? ' · ' + x.nod + ' sin fecha' : ''))); r.appendChild(tx);
      var pb = h('span', 'px-pb'), pf = h('i'); pf.style.width = Math.round(x.fin / x.all * 100) + '%'; pb.appendChild(pf); r.appendChild(pb); r.appendChild(h('em', null, Math.round(x.fin / x.all * 100) + '%'));
      r.onclick = function () { A.setMView('falta'); A.setMF(x.ty + ':' + x.c.id); A.go('partidos'); }; cb.appendChild(r); });
    // próximos
    var ub = card(col2, 'Próximos partidos', 'Ver todos', function () { A.setMView('cards'); A.go('partidos'); });
    var up = pend.filter(function (m) { return m.at && T(m) >= now; }).sort(function (a, c) { return T(a) - T(c); }).slice(0, 5);
    if (!up.length) ub.appendChild(h('p', 'px-mt', nod.length ? 'Ningún partido tiene fecha. Hay ' + nod.length + ' por jugar sin fecha.' : 'No hay partidos programados.'));
    up.forEach(function (m) { var r = h('div', 'px-up'); var tm = h('span', 'px-qt'); tm.appendChild(M.crest(m.home, MAGNA.teamName(m.home), 24)); tm.appendChild(h('b', null, MAGNA.teamName(m.home))); tm.appendChild(h('i', null, 'vs')); tm.appendChild(h('b', null, MAGNA.teamName(m.away))); tm.appendChild(M.crest(m.away, MAGNA.teamName(m.away), 24)); r.appendChild(tm);
      r.appendChild(h('small', null, A.fdate(m.at) + ' · ' + compName(m))); var pl = A.ibtn('play', null, function () { A.setLive(m.id); A.go('vivo'); }); pl.title = 'Narrar en vivo'; r.appendChild(pl); ub.appendChild(r); });
    // atajos
    var ab = card(col2, 'Atajos'), ag = h('div', 'px-acts'); ab.appendChild(ag);
    [['score', 'Cargar resultado', function () { quick(); }], ['cal', 'Programar partido', function () { A.matchDlg(null); }], ['news', 'Nueva noticia', function () { window.__newsOpenEditor = true; A.go('noticias'); }], ['gift', 'Regalar Bits', function () { A.giftDlg(); }], ['user', 'Registrar jugador', function () { A.form('player'); }], ['shield', 'Registrar equipo', function () { A.form('team'); }], ['bag', ms.open ? 'Mercado abierto' : 'Abrir mercado', function () { if (ms.open) A.go('mercado'); else A.closesDlg(true); }], ['db', 'Respaldo', function () { A.go('respaldo'); }]].forEach(function (x) {
      var q = h('button', 'px-act'); q.type = 'button'; q.appendChild(ico(x[0])); q.appendChild(h('span', null, x[1])); q.onclick = x[2]; ag.appendChild(q); });
    // actividad
    var fb = card(col2, 'Actividad reciente', 'Ver todo', function () { A.go('actividad'); });
    if (!s.news.length) fb.appendChild(h('p', 'px-mt', 'Todavía no hay actividad.'));
    s.news.slice(0, 6).forEach(function (n) { var r = h('div', 'px-fd'); r.appendChild(h('time', null, A.fdate(n.at).replace(/,.*$/, ''))); r.appendChild(h('span', null, n.text)); fb.appendChild(r); });
  }
  function card(par, title, more, fn) { var c = h('section', 'px-card'), hd = h('div', 'px-ch'); hd.appendChild(h('h2', null, title)); if (more) { var m = h('button', 'px-more', more + ' ›'); m.type = 'button'; m.onclick = fn; hd.appendChild(m); } c.appendChild(hd); par.appendChild(c); return c; }

  var lastT = null;
  function render(t) { var vw = document.getElementById('view'); if (vw && t.id !== lastT) { vw.classList.add('px-enter'); clearTimeout(render._t); render._t = setTimeout(function () { vw.classList.remove('px-enter'); }, 450); } lastT = t.id; resCount(); remember(t.id); railDraw(t.id); headDraw(t); dockDraw(t.id); closeSheet(); document.body.classList.toggle('px-on-home', t.id === 'resumen'); document.title = (t.id === 'resumen' ? 'Hoy' : t.l) + ' · Panel Magna Arena'; }
  if (LIGHT) {
    // estructura clásica: solo se añaden los botones de Resultado y Crear, y el botón para plegar el menú
    resCount(); document.addEventListener('adm:commit', resCount); window.addEventListener('magna:update', resCount);
    var nt = document.querySelector('.ntop'); if (nt && !nt.querySelector('.mn-fold')) { var fb = h('button', 'mn-fold'); fb.type = 'button'; fb.setAttribute('aria-label', 'Mostrar u ocultar los nombres del menú'); fb.title = 'Mostrar u ocultar los nombres del menú'; fb.appendChild(ico('layout')); nt.insertBefore(fb, nt.firstChild);
      var mini = lsGet('mn_mini', true); document.body.classList.toggle('mn-mini', mini); fb.onclick = function () { mini = !mini; lsSet('mn_mini', mini); document.body.classList.toggle('mn-mini', mini); }; }
    return { light: true, quick: quick, create: create };
  }
  return { render: render, home: home, quick: quick, create: create };
};
