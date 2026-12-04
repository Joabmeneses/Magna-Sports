'use strict';
// Libreto: catálogo de jugadores que se hojea como una revista (portada, índice y capítulos).
// Lo usan la página Fichajes y la pestaña Mercado del coach.
//   LIBRETO.mount(caja, { key, title, kicker, edition, stamp, stats, chapters: [{ id, title, note, items }], lot(item, n), empty })
// lot(item, n) devuelve el contenido de un lote; n es su número en el catálogo.
(function () {
  var pos = {}, PER = 4;
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function wide() { return window.matchMedia('(min-width: 900px)').matches; }
  function pad(n) { return String(n).padStart(3, '0'); }

  function mount(box, o) {
    var key = o.key || 'lb', chapters = (o.chapters || []).filter(function (c) { return c.items && c.items.length; });
    // Paginar: portada (0), índice (1) y luego cada capítulo empieza en página nueva.
    var pages = [{ k: 'cover' }, { k: 'index' }], n = 0;
    chapters.forEach(function (c, ci) { c.start = pages.length; for (var i = 0; i < c.items.length; i += PER) pages.push({ k: 'lots', c: c, ci: ci, items: c.items.slice(i, i + PER), first: i === 0, from: n + i + 1 }); n += c.items.length; });
    if (!chapters.length) pages.push({ k: 'empty' });
    var two = wide(), cur = Math.min(pos[key] || 0, pages.length - 1); if (two) cur -= cur % 2;
    box.innerHTML = ''; box.classList.add('lb');

    // pestañas tipo separador de libreto
    var tabs = h('nav', 'lb-tabs'); tabs.setAttribute('aria-label', 'Capítulos del catálogo');
    [{ t: 'Portada', p: 0 }, { t: 'Índice', p: 1 }].concat(chapters.map(function (c) { return { t: c.title, p: c.start, n: c.items.length, col: c.color }; })).forEach(function (x) { var b = h('button', 'lb-tab'); b.type = 'button'; if (x.col) b.style.setProperty('--kc', x.col); b.appendChild(document.createTextNode(x.t)); if (x.n != null) b.appendChild(h('small', null, x.n)); b.onclick = function () { go(x.p); }; b._p = x.p; tabs.appendChild(b); });
    box.appendChild(tabs);

    var book = h('div', 'lb-book' + (two ? ' lb-two' : '')), sheet = h('div', 'lb-sheet'); book.appendChild(sheet);
    var prev = h('button', 'lb-arr l'), next = h('button', 'lb-arr r'); prev.type = next.type = 'button'; prev.setAttribute('aria-label', 'Página anterior'); next.setAttribute('aria-label', 'Página siguiente'); prev.innerHTML = '<span aria-hidden="true">‹</span>'; next.innerHTML = '<span aria-hidden="true">›</span>';
    book.appendChild(prev); book.appendChild(next); box.appendChild(book);
    var bar = h('div', 'lb-bar'), pp = h('button', 'lb-nb', '‹ Anterior'), cnt = h('span', 'lb-cnt'), nn = h('button', 'lb-nb', 'Siguiente ›'); pp.type = nn.type = 'button'; bar.appendChild(pp); bar.appendChild(cnt); bar.appendChild(nn); box.appendChild(bar);

    function page(i) {
      var P = pages[i], pg = h('section', 'lb-page ' + (P ? P.k : 'blank') + (i % 2 ? ' odd' : ' even'));
      if (!P) { pg.appendChild(h('p', 'lb-end', 'Fin del catálogo')); return pg; }
      if (P.k === 'cover') { cover(pg); return pg; }
      var rh = h('header', 'lb-rh'); rh.appendChild(h('span', null, o.title || 'Catálogo de fichajes')); rh.appendChild(h('span', null, P.k === 'index' ? 'Índice' : P.c ? P.c.title : '')); pg.appendChild(rh);
      if (P.k === 'index') { pg.appendChild(h('h3', 'lb-ih', 'Índice'));
        var ol = h('ol', 'lb-idx'); chapters.forEach(function (c, ci) { var li = h('li'), b = h('button'); b.type = 'button'; if (c.color) b.style.setProperty('--kc', c.color); b.appendChild(h('i', null, String(ci + 1).padStart(2, '0'))); var tx = h('span', 'tx'); tx.appendChild(h('b', null, c.title)); if (c.note) tx.appendChild(h('small', null, c.note)); b.appendChild(tx); b.appendChild(h('em', 'dots')); b.appendChild(h('span', 'pg', 'pág. ' + (c.start + 1))); b.onclick = function () { go(c.start); }; li.appendChild(b); ol.appendChild(li); }); pg.appendChild(ol);
        if (o.indexNote) pg.appendChild(h('p', 'lb-inote', o.indexNote)); }
      else if (P.k === 'empty') { pg.appendChild(h('p', 'lb-end', o.empty || 'No hay jugadores que coincidan.')); }
      else {
        if (P.first) { var ch = h('div', 'lb-ch'); if (P.c.color) ch.style.setProperty('--kc', P.c.color); ch.appendChild(h('span', null, 'Capítulo ' + (P.ci + 1))); ch.appendChild(h('b', null, P.c.title)); if (P.c.note) ch.appendChild(h('small', null, P.c.note)); pg.appendChild(ch); }
        var g = h('div', 'lb-lots' + (P.first ? ' f' : '')); P.items.forEach(function (it, j) { var lot = h('article', 'lb-lot'); lot.style.animationDelay = j * 45 + 'ms'; var num = h('span', 'lb-no', 'Nº ' + pad(P.from + j)); lot.appendChild(num); var body = o.lot(it, P.from + j); if (body) lot.appendChild(body); if (body && body._kc) lot.style.setProperty('--kc', body._kc); g.appendChild(lot); });
        pg.appendChild(g);
      }
      var ft = h('footer', 'lb-ft', '— ' + (i + 1) + ' —'); pg.appendChild(ft);
      return pg;
    }
    function cover(pg) {
      var c = h('div', 'lb-cv');
      c.appendChild(h('span', 'lb-ck', o.kicker || 'Magna Arena · Mercado'));
      var t = h('h2', 'lb-ct'); (o.coverTitle || 'Catálogo de fichajes').split(' ').forEach(function (w, i) { if (i) t.appendChild(document.createTextNode(' ')); t.appendChild(h('span', null, w)); }); c.appendChild(t);
      if (o.edition) c.appendChild(h('p', 'lb-ed', o.edition));
      if (o.stamp) { var s = h('span', 'lb-stamp' + (o.stamp.on ? ' on' : ''), o.stamp.text); c.appendChild(s); }
      if (o.stats && o.stats.length) { var st = h('div', 'lb-cs'); o.stats.forEach(function (x) { var d = h('div'); d.appendChild(h('b', null, x[0])); d.appendChild(h('span', null, x[1])); st.appendChild(d); }); c.appendChild(st); }
      var go0 = h('button', 'lb-open', 'Abrir el catálogo ›'); go0.type = 'button'; go0.onclick = function () { go(two ? 2 : 1); }; c.appendChild(go0);
      pg.appendChild(c);
    }
    var dir = 0;
    function draw() {
      sheet.innerHTML = ''; sheet.className = 'lb-sheet' + (dir > 0 ? ' fw' : dir < 0 ? ' bw' : '');
      sheet.appendChild(page(cur)); if (two) sheet.appendChild(page(cur + 1));
      var step = two ? 2 : 1, last = pages.length - 1, atEnd = cur + step > last;
      prev.disabled = pp.disabled = cur <= 0; next.disabled = nn.disabled = atEnd;
      cnt.textContent = two ? 'Págs. ' + (cur + 1) + (cur + 1 <= last ? '–' + (cur + 2) : '') + ' de ' + pages.length : 'Pág. ' + (cur + 1) + ' de ' + pages.length;
      var vis = two ? [cur, cur + 1] : [cur]; [].forEach.call(tabs.children, function (b) { var tc = pages[b._p] && pages[b._p].c; b.classList.toggle('on', vis.some(function (k) { return k === b._p || (tc && pages[k] && pages[k].c === tc); })); });
      pos[key] = cur;
    }
    function go(i) { i = Math.max(0, Math.min(pages.length - 1, i)); if (two) i -= i % 2; if (i === cur) return; dir = i > cur ? 1 : -1; cur = i; draw(); if (book.getBoundingClientRect().top < 0) book.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    function step(d) { go(cur + d * (two ? 2 : 1)); }
    prev.onclick = pp.onclick = function () { step(-1); }; next.onclick = nn.onclick = function () { step(1); };
    // deslizar para pasar la hoja
    var sx = null, sy = 0;
    book.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    book.addEventListener('touchend', function (e) { if (sx == null) return; var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1); }, { passive: true });
    book.tabIndex = 0; book.setAttribute('role', 'region'); book.setAttribute('aria-label', o.title || 'Catálogo de fichajes');
    book.addEventListener('keydown', function (e) { if (e.target.closest('input,textarea,select')) return; if (e.key === 'ArrowRight') { step(1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); } });
    var mq = window.matchMedia('(min-width: 900px)');
    if (box._lbMq && mq.removeEventListener) mq.removeEventListener('change', box._lbMq);
    box._lbMq = function () { if (document.body.contains(box)) mount(box, o); else if (mq.removeEventListener) mq.removeEventListener('change', box._lbMq); };
    if (mq.addEventListener) mq.addEventListener('change', box._lbMq);
    draw();
    return { go: go, chapterStart: function (id) { var c = chapters.filter(function (x) { return x.id === id; })[0]; return c ? c.start : null; } };
  }
  // Ficha de un lote: c = { name, pid, media, tier, color, team, tags: [[texto, clase]], stats: [[valor, etiqueta]], price: { label, value, cls, note }, actions, open }
  function card(c) {
    var w = h('div', 'lb-cd'); w._kc = c.color;
    var top = h('div', 'lb-top'), av = window.M && M.tierAv ? M.tierAv(c.name, c.media, 58, c.pid) : h('span'); av.setAttribute('data-nolink', ''); top.appendChild(av);
    var nm = h(c.open ? 'button' : 'div', 'lb-nm'); if (c.open) { nm.type = 'button'; nm.onclick = c.open; nm.title = 'Ver ficha de ' + c.name; }
    nm.appendChild(h('b', null, c.name)); nm.appendChild(h('small', null, c.team || 'Sin equipo')); top.appendChild(nm);
    var md = h('div', 'lb-md'); md.appendChild(h('b', null, c.media == null ? '—' : String(c.media))); md.appendChild(h('small', null, c.tier || '')); top.appendChild(md); w.appendChild(top);
    if (c.tags && c.tags.length) { var tg = h('div', 'lb-tags'); c.tags.forEach(function (t) { tg.appendChild(h('span', t[1] || '', t[0])); }); w.appendChild(tg); }
    if (c.stats && c.stats.length) { var st = h('dl', 'lb-st'); c.stats.forEach(function (x) { var d = h('div'); d.appendChild(h('dt', null, x[1])); d.appendChild(h('dd', null, String(x[0]))); st.appendChild(d); }); w.appendChild(st); }
    if (c.price) { var pr = h('div', 'lb-pr ' + (c.price.cls || '')); pr.appendChild(h('span', null, c.price.label)); var b = h('b', null, c.price.value); b.appendChild(h('small', null, ' Bucks')); pr.appendChild(b); if (c.price.note) pr.appendChild(h('em', c.price.noteCls || '', c.price.note)); w.appendChild(pr); }
    if (c.actions) { c.actions.classList.add('lb-act'); w.appendChild(c.actions); }
    return w;
  }
  window.LIBRETO = { mount: mount, card: card, reset: function (key) { delete pos[key]; } };
})();
