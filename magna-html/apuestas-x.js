'use strict';
// Apuestas (diseño nuevo): portada con el partido destacado como ilustración anotada, números en cada partido
// y atajos. Solo lee lo que ya pintó la página: las apuestas, el boleto y el parley funcionan igual que antes.
(function () {
  var $ = function (s) { return document.querySelector(s); };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function team(n) { n = String(n || '').trim().toLowerCase(); try { return (MAGNA.S.teams || []).filter(function (t) { return String(t.name).toLowerCase() === n; })[0] || null; } catch (e) { return null; } }
  function crest(n, cls) { var t = team(n), c = el('span', cls), u = t && MAGNA.crestUrl ? MAGNA.crestUrl(t.id) : null; c.style.setProperty('--tc', t && MAGNA.teamColor ? MAGNA.teamColor(t.id) : '#7c4dff');
    if (u) { var im = el('img'); im.src = u; im.alt = ''; c.appendChild(im); } else c.textContent = String(n || '?').slice(0, 2).toUpperCase(); return c; }
  var cards = $('#cards'), ft = $('#ax-ft'); if (!cards || !ft) return;
  var lastKey = '';
  function paint() {
    var M = [].slice.call(cards.querySelectorAll('.mt')), cnt = $('#ax-cnt'); if (cnt) cnt.textContent = M.length ? String(M.length).padStart(2, '0') + (M.length === 1 ? ' partido' : ' partidos') : '';
    M.forEach(function (c, i) { if (!c.querySelector('.ax-no')) { var n = el('span', 'ax-no'); c.insertBefore(n, c.firstChild); var p = el('span', 'ax-pl', '+'); p.setAttribute('aria-hidden', 'true'); c.insertBefore(p, c.firstChild); } c.querySelector('.ax-no').textContent = String(i + 1).padStart(2, '0'); });
    // el destacado: el primero que todavía se puede apostar (si no, el primero)
    var f = M.filter(function (c) { return !c.classList.contains('live'); })[0] || M[0];
    if (!f) { ft.innerHTML = ''; ft.appendChild(el('p', 'ax-ft-e', 'No hay partidos abiertos ahora. Vuelve cuando el administrador programe la próxima jornada.')); return; }
    var nm = f.querySelectorAll('.tms .nm'), H = nm[0] ? nm[0].textContent : '', A = nm[1] ? nm[1].textContent : '', ob = f.querySelectorAll('.ob b'), p = f.querySelectorAll('.pl span'), lg = f.querySelector('.mt-top .lg'), st = f.querySelector('.mt-top .st'), idx = M.indexOf(f) + 1;
    var key = [H, A, ob[0] && ob[0].textContent, ob[1] && ob[1].textContent, st && st.textContent].join('|'); if (key === lastKey) return; lastKey = key;
    ft.innerHTML = ''; ft.style.setProperty('--hc', f.style.getPropertyValue('--hc') || '#7c4dff'); ft.style.setProperty('--ac', f.style.getPropertyValue('--ac') || '#ff5a6a');
    ft.appendChild(el('div', 'ax-ci')); ft.appendChild(el('div', 'ax-ring'));
    var a = crest(H, 'ax-c h'), b = crest(A, 'ax-c a'); ft.appendChild(a); ft.appendChild(b); ft.appendChild(el('span', 'ax-vs', 'VS'));
    function note(cls, k, v) { var d = el('div', 'ax-nt ' + cls); d.appendChild(el('small', null, k)); d.appendChild(el('b', null, v)); ft.appendChild(d); }
    note('n1', 'Local · ' + H, ob[0] ? ob[0].textContent : '—'); note('n2', 'Visitante · ' + A, ob[1] ? ob[1].textContent : '—');
    if (p.length >= 3) note('n3', 'Probabilidad', p[0].textContent + ' — ' + p[2].textContent);
    var tag = el('div', 'ax-tag'); tag.appendChild(el('b', null, String(idx).padStart(2, '0'))); var tx = el('span'); tx.appendChild(el('small', null, 'Partido destacado')); tx.appendChild(el('span', null, (lg ? lg.textContent.trim() : '') + (st ? ' · ' + st.textContent.trim() : ''))); tag.appendChild(tx); ft.appendChild(tag);
    ft.appendChild(el('span', 'ax-hand', 'mismo partido, otra historia'));
    var bc = el('span', 'ax-bc'); bc.appendChild(el('i')); bc.appendChild(el('small', null, 'MGN-' + String(idx).padStart(3, '0'))); ft.appendChild(bc);
    var go = el('button', 'ax-cta', 'Apostar a este partido ↗'); go.type = 'button'; go.onclick = function () { f.scrollIntoView({ behavior: 'smooth', block: 'center' }); f.classList.remove('ax-flash'); void f.offsetWidth; f.classList.add('ax-flash'); }; ft.appendChild(go); }
  var pend = 0; function later() { clearTimeout(pend); pend = setTimeout(paint, 80); }
  new MutationObserver(function (ms) { if (ms.some(function (m) { return !(m.target.classList && m.target.classList.contains('ax-no')); })) later(); }).observe(cards, { childList: true, subtree: true, characterData: true });
  paint();
  var g = $('#ax-go'); if (g) g.onclick = function () { var s = $('#surp'); if (s) s.click(); };
})();
