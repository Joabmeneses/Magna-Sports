'use strict';
// Ficha del jugador: datos que llena cada jugador y que ven los coaches en el mercado.
window.FICHA = (function () {
  var RANKS = ['Diamante', 'Mítico', 'Legendario', 'Master', 'Pro'], TIMES = ['Menos de 6 meses', '6 meses a 1 año', '1 a 2 años', '2 a 3 años', '3 a 5 años', 'Más de 5 años'],
    BR = ['Shelly', 'Nita', 'Colt', 'Bull', 'Brock', 'El Primo', 'Barley', 'Poco', 'Rosa', 'Jessie', 'Dynamike', 'Tick', '8-Bit', 'Rico', 'Darryl', 'Penny', 'Carl', 'Jacky', 'Gus', 'Bo', 'Emz', 'Stu', 'Piper', 'Pam', 'Frank', 'Bibi', 'Bea', 'Nani', 'Edgar', 'Griff', 'Grom', 'Bonnie', 'Gale', 'Colette', 'Belle', 'Ash', 'Lola', 'Sam', 'Mandy', 'Maisie', 'Hank', 'Pearl', 'Larry y Lawrie', 'Angelo', 'Berry', 'Shade', 'Mortis', 'Tara', 'Gene', 'Max', 'Mr. P', 'Sprout', 'Byron', 'Squeak', 'Lou', 'Ruffs', 'Buzz', 'Fang', 'Eve', 'Janet', 'Otis', 'Buster', 'Gray', 'R-T', 'Willow', 'Doug', 'Chuck', 'Charlie', 'Mico', 'Melodie', 'Lily', 'Clancy', 'Moe', 'Kenji', 'Juju', 'Spike', 'Crow', 'Leon', 'Sandy', 'Amber', 'Meg', 'Surge', 'Chester', 'Cordelius', 'Kit', 'Draco', 'Kaze', 'Rt', 'Finx', 'Lumi', 'Ollie', 'Meeple', 'Trunk'];
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function sb() { return window.MAGNA_SB(); }
  function load(ids) { return sb().then(function (c) { return c.rpc('profiles_get', { p_ids: ids }); }).then(function (r) { if (r.error) throw r.error; return r.data || {}; }); }
  function fmt(n) { return String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  // Etiqueta del juego: sin «#», en mayúsculas y con 0 en lugar de O. Letras válidas: 0289PYLQGRJCUV.
  function cleanTag(v) { return String(v || '').trim().replace(/^#/, '').toUpperCase().replace(/O/g, '0'); }
  function tagOk(t) { return /^[0289PYLQGRJCUV]{3,15}$/.test(t); }
  function tagUrl(t) { return 'https://brawltime.ninja/profile/' + encodeURIComponent(t); }
  // Tarjeta de solo lectura (para coaches y perfil público).
  function card(p) { var c = h('div', 'fh-card'); if (!p || (!p.rank && p.trophies == null && !p.country && !p.tag && !(p.brawlers || []).length)) { c.appendChild(h('p', 'fh-none', 'Este jugador todavía no llenó su ficha.')); return c; }
    [['🏅', 'Máximo en Ranked', p.rank], ['🏆', 'Copas', p.trophies != null ? fmt(p.trophies) : null], ['⏱️', 'Horas al día', p.hours != null ? String(p.hours).replace('.', ',') + ' h' : null], ['🟢', 'Activo', p.active == null ? null : p.active ? 'Sí' : 'No'], ['🌎', 'País', p.country], ['📅', 'Tiempo en el juego', p.time], ['⭐', 'Brawlers favoritos', (p.brawlers || []).join(', ')], ['🎮', 'Etiqueta del juego', p.tag ? '#' + p.tag : null]].forEach(function (x) { if (x[2] == null || x[2] === '') return; var r = h('div', 'fh-r'); r.appendChild(h('span', null, x[0] + ' ' + x[1])); r.appendChild(h('b', null, String(x[2]))); c.appendChild(r); });
    if (p.tag) { var a = h('a', 'fh-go', 'Ver sus estadísticas completas en Brawl Time Ninja ↗'); a.href = tagUrl(p.tag); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.style.cssText = 'display:inline-block;text-decoration:none;padding:10px 16px;margin-top:10px'; c.appendChild(a); }
    return c; }
  // Formulario del propio jugador.
  function form(cur, done) { cur = cur || {}; var w = h('div', 'fh-form'), br = (cur.brawlers || []).slice(0, 3), F = {};
    function fld(lbl, el) { var l = h('label', 'fh-f'); l.appendChild(h('span', null, lbl)); l.appendChild(el); w.appendChild(l); return el; }
    function sel(opts, v, ph) { var s = h('select'), o0 = h('option', null, ph); o0.value = ''; s.appendChild(o0); opts.forEach(function (o) { var e = h('option', null, o); e.value = o; s.appendChild(e); }); s.value = v || ''; return s; }
    F.tag = fld('Tu etiqueta del juego (la ves en tu perfil de Brawl Stars)', h('input')); F.tag.maxLength = 16; F.tag.placeholder = 'Ej.: #2PP0L8Q'; F.tag.value = cur.tag ? '#' + cur.tag : ''; F.tag.autocapitalize = 'characters'; F.tag.spellcheck = false;
    var th = h('small', 'fh-hint', 'Es opcional. Con ella, los demás pueden abrir tus estadísticas del juego (trofeos, brawlers y partidas) desde tu perfil.'); th.style.cssText = 'display:block;margin:-6px 0 10px;opacity:.75'; w.appendChild(th);
    F.rank = fld('Máximo en Ranked', sel(RANKS, cur.rank, 'Elige tu rango'));
    F.trophies = fld('Copas actuales', h('input')); F.trophies.type = 'number'; F.trophies.min = 0; F.trophies.max = 200000; F.trophies.value = cur.trophies != null ? cur.trophies : ''; F.trophies.setAttribute('inputmode', 'numeric');
    F.hours = fld('Cuántas horas juegas al día', h('input')); F.hours.type = 'number'; F.hours.min = 0; F.hours.max = 24; F.hours.step = 0.5; F.hours.value = cur.hours != null ? cur.hours : ''; F.hours.setAttribute('inputmode', 'decimal');
    F.active = fld('¿Estás activo?', sel(['Sí', 'No'], cur.active == null ? '' : cur.active ? 'Sí' : 'No', 'Elige'));
    F.country = fld('¿De qué país eres?', h('input')); F.country.maxLength = 40; F.country.value = cur.country || ''; F.country.placeholder = 'Ej.: Colombia';
    F.time = fld('Cuánto tiempo llevas en el juego', sel(TIMES, cur.time, 'Elige'));
    var bl = h('div', 'fh-b'), chips = h('div', 'fh-chips'), inp = h('input'), dl = h('datalist'); dl.id = 'fh-br'; BR.slice().sort().forEach(function (n) { var o = h('option'); o.value = n; dl.appendChild(o); }); inp.setAttribute('list', 'fh-br'); inp.placeholder = 'Escribe y elige un brawler'; inp.maxLength = 24;
    function paint() { chips.innerHTML = ''; br.forEach(function (n, i) { var c = h('button', 'fh-chip', n + ' ✕'); c.type = 'button'; c.onclick = function () { br.splice(i, 1); paint(); }; chips.appendChild(c); }); inp.disabled = br.length >= 3; inp.placeholder = br.length >= 3 ? 'Ya elegiste 3' : 'Escribe y elige un brawler'; }
    function add() { var v = inp.value.trim(); if (!v || br.length >= 3) return; var m = BR.filter(function (n) { return n.toLowerCase() === v.toLowerCase(); })[0] || v; if (br.indexOf(m) < 0) br.push(m); inp.value = ''; paint(); }
    inp.onchange = add; inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } };
    var bw = h('label', 'fh-f'); bw.appendChild(h('span', null, 'Brawlers favoritos (máximo 3)')); bw.appendChild(inp); bw.appendChild(dl); bl.appendChild(bw); bl.appendChild(chips); w.appendChild(bl); paint();
    var msg = h('p', 'fh-m'), go = h('button', 'fh-go', 'Guardar mi ficha'); go.type = 'button';
    go.onclick = function () { add(); var t = F.trophies.value === '' ? null : Math.round(Number(F.trophies.value)), hr = F.hours.value === '' ? null : Number(F.hours.value), tg = cleanTag(F.tag.value);
      if (t != null && !(t >= 0 && t <= 200000)) { msg.textContent = 'Las copas van de 0 a 200.000.'; msg.className = 'fh-m bad'; return; } if (hr != null && !(hr >= 0 && hr <= 24)) { msg.textContent = 'Las horas van de 0 a 24.'; msg.className = 'fh-m bad'; return; }
      if (tg && !tagOk(tg)) { msg.textContent = 'La etiqueta no es válida. Cópiala de tu perfil en Brawl Stars (ej.: #2PP0L8Q).'; msg.className = 'fh-m bad'; F.tag.focus(); return; }
      go.disabled = true; msg.textContent = 'Guardando…'; msg.className = 'fh-m';
      sb().then(function (c) { return c.rpc('my_profile_save', { p_rank: F.rank.value, p_trophies: t, p_hours: hr, p_active: F.active.value === '' ? null : F.active.value === 'Sí', p_country: F.country.value, p_time: F.time.value, p_brawlers: br, p_tag: tg }); })
        .then(function (r) { go.disabled = false; if (r && r.error) throw r.error; F.tag.value = tg ? '#' + tg : ''; msg.textContent = '¡Ficha guardada! Los coaches ya la pueden ver.'; msg.className = 'fh-m ok'; if (done) done(); }, function (e) { go.disabled = false; msg.textContent = (e && e.message) || 'No se pudo guardar'; msg.className = 'fh-m bad'; }); };
    w.appendChild(go); w.appendChild(msg); return w; }
  return { load: load, card: card, form: form };
})();
