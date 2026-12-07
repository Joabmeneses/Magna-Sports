'use strict';
// Ranking de Magna Arena: equipos por puntos, jugadores por media, goleadores, MVP y miembros por Bits.
// Podio animado, cambios de puesto de la última semana, tu lugar, buscador, filas que se abren y comparador.
(function () {
  var h = M.h, root = document.getElementById('rk'), tab = 'equipos', bitsRows = null, bitsErr = null, richRows = null, richErr = null, me = null, q = '', tf = '', open = {}, shown = 15, cmp = null, lastTab = null;
  var TABS = [
    { k: 'equipos', l: 'Equipos', e: '🛡️', c: '#8b5cf6', unit: 'puntos', hint: 'Puntos de la temporada actual: cada victoria suma según la competición. Toca un equipo para ver de dónde salen sus puntos.' },
    { k: 'ricos', l: 'Equipos ricos', e: '💰', c: '#ffd23f', unit: 'Bits + Bucks', hint: 'Riqueza de cada equipo: su caja de Bits (para pagar sueldos) más sus Bucks (para fichar). Ganan dinero en cada partido oficial, y más cuantos más puntos tengan.' },
    { k: 'jugadores', l: 'Jugadores', e: '⭐', c: '#22d3ee', unit: 'media', hint: 'La media va de 10 a 113: sale de los resultados contra rivales de distinto nivel y de la nota de cada partido. Los títulos aseguran un mínimo. Desde 95, los logros (títulos, Balón de Oro, MVP, rachas) llevan a la zona Leyenda (101 a 113).' },
    { k: 'goleadores', l: 'Goleadores', e: '⚽', c: '#2ee59d', unit: 'goles', hint: 'Goles de la temporada actual en partidos narrados en vivo. Si empatan, va primero quien jugó menos partidos.' },
    { k: 'mvp', l: 'MVP', e: '🌟', c: '#ffc400', unit: 'MVP', hint: 'Veces elegido el mejor del partido en la temporada actual. Si empatan, desempata la nota media.' },
    { k: 'rachas', l: 'Rachas', e: '🔥', c: '#ff5a6a', unit: 'victorias seguidas', hint: 'La racha de victorias seguidas más larga de cada equipo en toda su historia. Debajo, cuándo fue y cómo va su racha actual.' },
    { k: 'heq', l: 'Equipos históricos', e: '🏛️', c: '#a78bfa', unit: 'puntos', hint: 'Ranking de siempre: suma los puntos de todas las temporadas y del historial anterior al sitio.' },
    { k: 'hgol', l: 'Goleador histórico', e: '🥇', c: '#2ee59d', unit: 'goles', hint: 'Todos los goles de siempre, de todas las temporadas. Si empatan, va primero quien jugó menos partidos.' },
    { k: 'hmvp', l: 'MVP histórico', e: '👑', c: '#ffd23f', unit: 'MVP', hint: 'Todas las veces que fue el mejor del partido, en todas las temporadas.' },
    { k: 'bits', l: 'Bits', e: '🪙', c: '#ff8a3d', unit: 'Bits', hint: 'Saldo de Bits de cada miembro con cuenta. Se ganan acertando pronósticos en Apuestas; son una moneda ficticia sin valor real.' }];
  var WEEK = 7 * 864e5, view = 'cards'; try { view = localStorage.getItem('rk_view') || 'cards'; } catch (e) {}
  function fmt(n) { return String(Math.round(Number(n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function S() { return MAGNA.S; }
  function T() { return TABS.filter(function (x) { return x.k === tab; })[0]; }
  function team(id) { return MAGNA.by(S().teams, id); }
  function RM() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function tms(at) { return at ? new Date(String(at).replace(' ', 'T') + 'Z').getTime() : 0; }

  // ---------- datos ----------
  function isBig() { return tab === 'equipos' || tab === 'heq' || tab === 'bits' || tab === 'ricos'; }
  function teamRows(all) {
    var rec = {};
    S().teams.forEach(function (t) { rec[t.id] = { pj: 0, w: 0, l: 0, gf: 0, gc: 0 }; });
    S().matches.filter(function (m) { return m.status === 'finished' && m.hs != null && m.as != null && (all || !MAGNA.inSeason || MAGNA.inSeason(m)); }).concat(all || !S().seasonStart ? (MAGNA.histMatches ? MAGNA.histMatches() : []) : []).forEach(function (m) {
      [[m.home, m.hs, m.as], [m.away, m.as, m.hs]].forEach(function (x) { var r = rec[x[0]]; if (!r) return; r.pj++; r.gf += x[1]; r.gc += x[2]; if (x[1] > x[2]) r.w++; else r.l++; }); });
    var PT = MAGNA.teamPoints(all);
    return S().teams.map(function (t) { var r = rec[t.id], p = PT[t.id] || { pts: 0 }; return { id: 't' + t.id, t: t, v: p.pts, bd: p, pj: r.pj, w: r.w, l: r.l, dg: r.gf - r.gc, tro: MAGNA.teamTrophies(t.id).length }; })
      .sort(function (a, b) { return b.v - a.v || b.w - a.w || b.dg - a.dg || a.t.name.localeCompare(b.t.name); });
  }
  function playerBase() { var P = MAGNA.playerStats(); return S().players.map(function (p) { var x = P[p.id] || {}; return { id: 'p' + p.id, p: p, media: x.media == null ? 10 : x.media, pj: x.pj || 0, w: x.w || 0, l: x.l || 0, g: x.g || 0, mvp: x.mvp || 0, nota: x.rated ? Math.round(x.sum / x.rated * 10) / 10 : null, titles: (x.titles || []).length, plays: MAGNA.plays(p) }; }); }
  function richFor() { return (richRows || []).map(function (x) { var t = team(x.team_id); if (!t) return null; var bk = Math.max(0, Number(t.budget) || 0); return { id: 't' + t.id, t: t, rich: 1, bits: Number(x.bits) || 0, bucks: bk, pay: Number(x.payroll) || 0, mult: Number(x.mult) || 1, v: (Number(x.bits) || 0) + bk }; }).filter(Boolean)
    .sort(function (a, b) { return b.v - a.v || b.mult - a.mult || a.t.name.localeCompare(b.t.name); }); }
  // ---------- goles y MVP por competición ----------
  var COMP = ''; try { COMP = sessionStorage.getItem('rk_comp') || ''; } catch (e) {}
  function ckey(m) { return m.type === 'friendly' ? 'friendly' : m.type + ':' + m.cid; }
  function cname(m) { if (m.type === 'friendly') return 'Amistosos'; var c = MAGNA.compOf(m); return c && c.name ? c.name : 'Competición'; }
  function compList() { var L = {}; S().matches.forEach(function (m) { if (m.status !== 'finished' || !m.live) return; var ev = m.live.ev || [], has = m.live.mvp || ev.some(function (e) { return e.k === 'goal' && e.player; }); if (!has) return; var k = ckey(m), x = L[k] = L[k] || { k: k, n: cname(m), t: 0, g: 0 }; x.t = Math.max(x.t, tms(m.at) || 0); ev.forEach(function (e) { if (e.k === 'goal' && e.player) x.g++; }); });
    return Object.keys(L).map(function (k) { return L[k]; }).sort(function (a, b) { return b.t - a.t; }); }
  function compStats(key) { var st = {}; S().matches.forEach(function (m) { if (m.status !== 'finished' || !m.live || ckey(m) !== key) return; var L = m.live, seen = {}, R = L.ratings || {};
      ['h', 'a'].forEach(function (sd) { ((L.lineup && L.lineup[sd]) || []).forEach(function (id) { seen[id] = 1; }); }); (L.ev || []).forEach(function (e) { if (e.k === 'sub' && e.in) seen[e.in] = 1; if (e.k === 'goal' && e.player) seen[e.player] = 1; });
      var X = function (id) { return st[id] = st[id] || { pj: 0, g: 0, mvp: 0, sum: 0, rated: 0 }; };
      Object.keys(seen).forEach(function (id) { var x = X(id); x.pj++; if (R[id] != null) { x.rated++; x.sum += R[id]; } });
      (L.ev || []).forEach(function (e) { if (e.k === 'goal' && e.player) X(e.player).g++; }); if (L.mvp) X(L.mvp).mvp++; });
    return st; }
  function rowsFor(k) {
    if (k === 'equipos') return teamRows();
    if (k === 'heq') return teamRows(true);
    if (k === 'rachas') { var SR = MAGNA.streaks(), fd = function (s) { return s ? new Date(String(s).replace(' ', 'T') + 'Z').toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
      var TR = {}; teamRows(true).forEach(function (r) { if (r.t) TR[r.t.id] = r; });
      return S().teams.map(function (t) { var x = SR[t.id] || {}, q = TR[t.id] || {}; return { id: 't' + t.id, t: t, v: x.best || 0, cur: x.cur || 0, pj: q.pj || 0, w: q.w || 0, l: q.l || 0, tro: q.tro || 0, sub: (x.rec ? 'Récord histórico · ' : '') + (x.from ? fd(x.from) + (x.to && x.to !== x.from ? ' → ' + fd(x.to) : '') + ' · ' : '') + (x.best ? (x.cur ? 'Racha actual: ' + x.cur + (x.cur === 1 ? ' victoria' : ' victorias') + (x.cur === x.best ? ' 🔥' : '') : 'Sin racha ahora') : 'Todavía sin victorias') }; })
        .sort(function (a, b) { return b.v - a.v || b.cur - a.cur || a.t.name.localeCompare(b.t.name); }); }
    if (k === 'ricos') return richFor();
    var B = playerBase();
    var hist = k === 'hgol' || k === 'hmvp'; if (hist) k = k === 'hgol' ? 'goleadores' : 'mvp';
    else if (!COMP && (k === 'goleadores' || k === 'mvp') && MAGNA.playerSeason) { var PSn = MAGNA.playerSeason(); B.forEach(function (r) { var x = PSn[r.p.id] || { pj: 0, g: 0, mvp: 0, rated: 0 }; r.pj = x.pj; r.g = x.g; r.mvp = x.mvp; r.nota = x.rated ? Math.round(x.sum / x.rated * 10) / 10 : null; }); }
    if (COMP && !hist && (k === 'goleadores' || k === 'mvp')) { var CS = compStats(COMP); B.forEach(function (r) { var x = CS[r.p.id] || { pj: 0, g: 0, mvp: 0, rated: 0 }; r.pj = x.pj; r.g = x.g; r.mvp = x.mvp; r.nota = x.rated ? Math.round(x.sum / x.rated * 10) / 10 : null; }); }
    if (k === 'jugadores') return B.filter(function (r) { return r.plays || r.pj > 0 || r.titles > 0; }).map(function (r) { r.v = r.media; return r; }).sort(function (a, b) { return b.media - a.media || b.titles - a.titles || b.w - a.w || a.p.name.localeCompare(b.p.name); });
    if (k === 'goleadores') return B.filter(function (r) { return r.g > 0; }).map(function (r) { r.v = r.g; return r; }).sort(function (a, b) { return b.g - a.g || a.pj - b.pj || a.p.name.localeCompare(b.p.name); });
    if (k === 'mvp') return B.filter(function (r) { return r.mvp > 0; }).map(function (r) { r.v = r.mvp; return r; }).sort(function (a, b) { return b.mvp - a.mvp || (b.nota || 0) - (a.nota || 0) || a.p.name.localeCompare(b.p.name); });
    return (bitsRows || []).map(function (r, i) { return { id: r.player_id ? 'p' + r.player_id : 'b' + i, b: r, p: r.player_id ? MAGNA.by(S().players, r.player_id) : null, v: Number(r.bits) || 0 }; });
  }
  // puestos de hace una semana (sin los partidos de los últimos 7 días) para mostrar ▲ ▼
  var pastCache = {};
  function past(k) { if (k === 'bits' || k === 'ricos' || k === 'rachas') return null; if (pastCache[k]) return pastCache[k]; var cut = Date.now() - WEEK, all = S().matches;
    if (!all.some(function (m) { return m.status === 'finished' && tms(m.at) > cut; })) return (pastCache[k] = null);
    var pos = {}; S().matches = all.filter(function (m) { return !(m.status === 'finished' && tms(m.at) > cut); });
    try { rowsFor(k).forEach(function (r, i) { pos[r.id] = i; }); } catch (e) { pos = null; } finally { S().matches = all; }
    return (pastCache[k] = pos); }

  // ---------- piezas ----------
  function avOf(r, size) { if (r.t) return M.crest(r.t.id, r.t.name, size); if (r.b && !r.p) return bitsAv(r.b, size); return M.tierAv(r.p.name, r.media != null ? r.media : (MAGNA.playerStats()[r.p.id] || {}).media, size, r.p.id); }
  function bitsAv(b, size) { var a = h('div', 'av'), fr = b.equipped && b.equipped.frame && M.item(b.equipped.frame), u = window.MAGNA_AVATAR_URL && MAGNA_AVATAR_URL(b.avatar); if (fr && fr.type === 'frame') { a.classList.add('fr-' + fr.style); if (fr.lv) a.dataset.lvi = fr.lv; } a.style.width = a.style.height = size + 'px';
    if (u) { var im = h('img'); im.src = u; im.alt = ''; a.appendChild(im); } else a.textContent = String(b.display_name || '?').slice(0, 2).toUpperCase(); return a; }
  function nameOf(r, plain) { if (r.t) return h('span', null, r.t.name); if (r.p) return M.pn(r.b ? r.b.display_name : r.p.name, r.p.id, { plain: plain }); return M.nameStyle(M.pn(r.b.display_name), r.b.equipped || {}); }
  function subOf(r) { if (r.sub) return r.sub; if (r.rich) return r.pay ? 'Paga ' + fmt(r.pay) + ' Bits de sueldo por partido' : 'Aún no paga sueldos'; if (r.t) return r.pj ? r.w + 'V · ' + r.l + 'D' + (r.tro ? ' · ' + r.tro + ' 🏆' : '') : 'Sin partidos'; var p = r.p; if (!p) return 'Miembro';
    if (!MAGNA.plays(p)) { var dt = S().teams.filter(function (x) { return x.coach === p.id; })[0]; return dt ? 'DT de ' + dt.name : 'Coach'; } var t = team(p.teamId); return t ? t.name + (p.slot === 'reserve' ? ' · suplente' : '') : 'Agente libre'; }
  function hrefOf(r) { return r.t ? 'equipo.html?id=' + r.t.id : r.p ? M.profileUrl(r.p.id) : null; }
  function valTxt(r) { return isBig() ? fmt(r.v) : String(r.v); }
  function isMe(r) { if (!me) return false; if (r.p && me.player_id != null) return r.p.id === me.player_id; if (r.b) return r.b.display_name === me.display_name && !r.p; if (r.t && me.player_id != null) { var p = MAGNA.by(S().players, me.player_id); return !!p && (p.teamId === r.t.id || r.t.coach === p.id); } return false; }
  function countUp(el, to, isBig) { if (RM()) { el.textContent = isBig ? fmt(to) : String(to); return; } var t0 = null, d = 900; function f(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / d), e = 1 - Math.pow(1 - k, 3), v = to * e; el.textContent = isBig ? fmt(v) : (Number.isInteger(to) ? String(Math.round(v)) : v.toFixed(1)); if (k < 1) requestAnimationFrame(f); } requestAnimationFrame(f); }
  function confetti() { if (RM()) return; var C = ['#ffc400', '#ff5a36', '#22d3ee', '#2ee59d', '#a78bfa', '#ff6ad5']; for (var i = 0; i < 70; i++) { var s = h('i', 'rk-cf'); s.style.left = Math.random() * 100 + 'vw'; s.style.background = C[i % C.length]; s.style.setProperty('--x', (Math.random() * 160 - 80) + 'px'); s.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg'); s.style.setProperty('--d', (1.8 + Math.random() * 1.6) + 's'); s.style.animationDelay = Math.random() * .5 + 's'; document.body.appendChild(s); (function (x) { setTimeout(function () { x.remove(); }, 4200); })(s); } }

  // datos para la cinta: líderes de cada categoría y la mayor subida de la semana
  function facts() { var out = [], E = rowsFor('equipos'), J = rowsFor('jugadores'), G = rowsFor('goleadores'), V = rowsFor('mvp');
    if (E[0]) out.push(['Equipo líder', E[0].t.name + ' · ' + fmt(E[0].v) + ' pts']); if (J[0]) out.push(['Mejor media', J[0].p.name + ' · ' + J[0].v]);
    if (G[0]) out.push(['Máximo goleador', G[0].p.name + ' · ' + G[0].v + ' ⚽']); if (V[0]) out.push(['Más MVP', V[0].p.name + ' · ' + V[0].v + ' ⭐']);
    var P = past('jugadores'); if (P) { var best = null; J.forEach(function (r, i) { var d = P[r.id] == null ? null : P[r.id] - i; if (d > 0 && (!best || d > best.d)) best = { r: r, d: d }; }); if (best) out.push(['Mayor subida', best.r.p.name + ' ▲' + best.d]); }
    var RR = richRows && richFor(); if (RR && RR[0] && RR[0].v) out.push(['Equipo más rico', RR[0].t.name + ' · ' + fmt(RR[0].v)]);
    if (bitsRows && bitsRows[0]) out.push(['Más Bits', bitsRows[0].display_name + ' · ' + fmt(bitsRows[0].bits)]);
    var gt = G.reduce(function (s, r) { return s + r.g; }, 0); if (gt) out.push(['Goles en la temporada', fmt(gt)]); return out; }
  // ---------- render ----------
  // ---------- interfaz (versión limpia, sin cómic) ----------
  var SEC = { equipos: [['PJ', function (r) { return r.pj; }], ['V-D', function (r) { return r.w + '-' + r.l; }], ['DG', function (r) { return (r.dg > 0 ? '+' : '') + r.dg; }], ['🏆', function (r) { return r.tro || 0; }]],
    jugadores: [['PJ', function (r) { return r.pj; }], ['Goles', function (r) { return r.g; }], ['MVP', function (r) { return r.mvp; }], ['Nota', function (r) { return r.nota == null ? '—' : String(r.nota).replace('.', ','); }]],
    goleadores: [['PJ', function (r) { return r.pj; }], ['Por partido', function (r) { return r.pj ? (r.g / r.pj).toFixed(2).replace('.', ',') : '0'; }]],
    mvp: [['PJ', function (r) { return r.pj; }], ['Nota', function (r) { return r.nota == null ? '—' : String(r.nota).replace('.', ','); }]], bits: [], ricos: [['Caja', function (r) { return fmt(r.bits); }], ['Bucks', function (r) { return fmt(r.bucks); }], ['Sueldos', function (r) { return fmt(r.pay); }], ['Multipl.', function (r) { return 'x' + String(r.mult).replace('.', ','); }]] };
  var SHORT = { rachas: 'Victorias seguidas', heq: 'Puntos de siempre', hgol: 'Goles de siempre', hmvp: 'MVP de siempre', equipos: 'Puntos de la temporada', jugadores: 'Media de 10 a 113', goleadores: 'Goles marcados', mvp: 'Veces el mejor', bits: 'Saldo de Bits', ricos: 'Caja + Bucks' };
  function go(k) { if (tab === k) return; var from = TABS.findIndex(function (x) { return x.k === tab; }), to = TABS.findIndex(function (x) { return x.k === k; }); tab = k; q = ''; tf = ''; open = {}; shown = 15; cmp = null; dir = to > from ? 1 : -1;
    try { history.replaceState(null, '', '#' + tab); } catch (e) {} if (tab === 'bits' && bitsRows === null && !bitsErr) loadBits(); if (tab === 'ricos' && richRows === null && !richErr) loadRich(); render(); var c = document.querySelector('.r2-cats'); if (c && c.getBoundingClientRect().top < 0) c.scrollIntoView({ block: 'start', behavior: RM() ? 'auto' : 'smooth' }); }
  var dir = 0;
  function render() { try { var tc = T(); if (tc) document.body.style.setProperty('--c', tc.c); } catch (e) {} setTimeout(function () { var on = document.querySelector('.r2-pill.on'), bx = on && on.parentNode; if (on && bx && bx.scrollWidth > bx.clientWidth) bx.scrollTo({ left: on.offsetLeft - (bx.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' }); }, 60);
    var t = T(); document.body.style.setProperty('--ac', t.c); root.innerHTML = '';
    var PW = document.body.classList.contains('rpw');
    if (PW) { var ph0 = h('section', 'pw-h'), tt0 = h('h1'); tt0.appendChild(h('span', null, 'Power')); tt0.appendChild(h('span', null, 'Ranking')); ph0.appendChild(tt0);
      var dd = new Date().toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }); ph0.appendChild(h('p', 'pw-dt', t.l + ' · ' + dd)); root.appendChild(ph0); }
    var hd = h('section', 'r2-h'), tx = h('div'); tx.appendChild(h('h1', null, 'Ranking')); tx.appendChild(h('p', null, 'Elige una categoría para ver quién va primero. Toca cualquier fila para ver sus números o compararlo con otro.')); hd.appendChild(tx);
    var dl = h('a', 'r2-dir', 'Ver todos los jugadores →'); dl.href = 'jugador.html'; hd.appendChild(dl); if (!PW) root.appendChild(hd);
    if (!PW) try { var F = facts(); if (F.length) { var tk = h('div', 'r2-tk'), tr0 = h('div', 'r2-tkt'); [0, 1].forEach(function () { F.forEach(function (f) { var it = h('span', 'r2-tki'); it.appendChild(h('small', null, f[0])); it.appendChild(h('b', null, f[1])); tr0.appendChild(it); }); }); tk.appendChild(tr0); root.appendChild(tk); } } catch (e) {}
    // categorías
    // categorías: primero «Esta temporada» o «Histórico», después una fila de pastillas
    var HIST = { heq: 1, hgol: 1, hmvp: 1, rachas: 1 }, isH = !!HIST[tab], nav = h('div', 'r2-nav'), md = h('div', 'r2-mode'); md.setAttribute('role', 'tablist'); md.setAttribute('aria-label', 'Periodo');
    [[0, '📅 ' + (MAGNA.seasonName ? MAGNA.seasonName() : 'Esta temporada'), 'equipos'], [1, '🏛️ Histórico', 'heq']].forEach(function (x) { var b = h('button', (x[0] ? isH : !isH) ? 'on' : null, x[1]); b.type = 'button'; b.setAttribute('aria-selected', (x[0] ? isH : !isH) ? 'true' : 'false');
      b.onclick = function () { if ((x[0] ? isH : !isH)) return; go(x[2]); }; md.appendChild(b); }); nav.appendChild(md);
    var cats = h('div', 'r2-pills'); cats.setAttribute('role', 'tablist'); cats.setAttribute('aria-label', 'Categorías del ranking');
    TABS.filter(function (x) { return !!HIST[x.k] === isH; }).forEach(function (x) { var b = h('button', 'r2-pill' + (x.k === tab ? ' on' : '')); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', x.k === tab); b.style.setProperty('--c', x.c);
      var ic = h('span', 'ic'); if (x.k === 'bits' && window.MAGNA_BIT) ic.appendChild(MAGNA_BIT('1em')); else ic.textContent = x.e; b.appendChild(ic); b.appendChild(h('b', null, isH ? x.l.replace(/ históricos?/i, '').replace(/^Goleador$/, 'Goleadores') : x.l)); b.title = SHORT[x.k] || '';
      b.onclick = function () { go(x.k); }; cats.appendChild(b); }); nav.appendChild(cats); root.appendChild(nav);
    var pn = h('section', 'r2-pn' + (dir ? (dir > 0 ? ' in-r' : ' in-l') : '')); dir = 0; root.appendChild(pn); swipe(pn);
    var ph = h('div', 'r2-ph'), pt = h('div'); var h2 = h('h2'); h2.appendChild(h('span', 'ic', t.e)); h2.appendChild(document.createTextNode(t.l)); pt.appendChild(h2); pt.appendChild(h('p', null, t.hint)); ph.appendChild(pt); pn.appendChild(ph);
    if (tab === 'goleadores' || tab === 'mvp') { var CL = compList(); if (COMP && !CL.some(function (x) { return x.k === COMP; })) COMP = '';
      if (CL.length) { var cf = h('div', 'r2-cf'); cf.setAttribute('role', 'group'); cf.setAttribute('aria-label', 'Competición');
        [{ k: '', n: tab === 'mvp' ? '🌍 MVP general' : '🌍 Goleador general' }].concat(CL).forEach(function (x) { var b = h('button', 'r2-cfb' + (x.k === COMP ? ' on' : ''), x.n); b.type = 'button'; b.onclick = function () { if (COMP === x.k) return; COMP = x.k; try { sessionStorage.setItem('rk_comp', COMP); } catch (e) {} pastCache = {}; shown = 15; open = {}; render(); }; cf.appendChild(b); });
        pn.appendChild(cf); if (COMP) { var cn = CL.filter(function (x) { return x.k === COMP; })[0]; pn.appendChild(h('p', 'r2-cfn', (tab === 'mvp' ? 'MVP de ' : 'Máximos goleadores de ') + cn.n + ' · solo cuentan sus partidos narrados')); } } }
    if (tab === 'ricos' && richErr) { pn.appendChild(h('div', 'r2-emp', richErr)); return; }
    if (tab === 'ricos' && richRows === null) { pn.appendChild(M.skel(6)); return; }
    if (tab === 'bits' && bitsErr) { pn.appendChild(h('div', 'r2-emp', bitsErr)); return; }
    if (tab === 'bits' && bitsRows === null) { pn.appendChild(M.skel(6)); return; }
    var R = rowsFor(tab), P = past(tab);
    if (!R.length) { pn.appendChild(h('div', 'r2-emp', { equipos: 'Todavía no hay equipos.', jugadores: 'Todavía no hay jugadores.', goleadores: '⚽ Aún no hay goles esta temporada. Aparecerán cuando se narren partidos.', hgol: '⚽ Aún no hay goles.', hmvp: '⭐ Aún no hay MVP.', heq: 'Todavía no hay equipos.', rachas: '🔥 Todavía ningún equipo ha ganado un partido.', mvp: '⭐ Aún no hay MVP. Se eligen en cada partido.', bits: 'Todavía no hay cuentas de miembros.' }[tab])); return; }
    R.forEach(function (r, i) { r.pos = i + 1; r.d = P ? (P[r.id] == null ? 'new' : P[r.id] - i) : null; });
    if (PW) { tools(pn, R); powerX(pn, R); cmpBar(); } else {
    (document.body.classList.contains('rhx') ? cardsX : document.body.classList.contains('rdx') ? roadX : document.body.classList.contains('rcx') ? raceX : podiumX)(pn, R); summary(pn, R, P); movers(pn, R, P); tools(pn, R); if (view === 'table') list(pn, R); else gridX(pn, R); cmpBar(); }
    if ((tab === 'heq' || tab === 'hgol' || tab === 'hmvp') && (S().seasons || []).length) { var sw = h('div', 'r2-ssn'); sw.appendChild(h('h3', null, '🏁 Temporadas pasadas'));
      S().seasons.slice().reverse().forEach(function (z) { var c = h('div', 'r2-ssc'); c.appendChild(h('b', null, z.n)); var dd = function (s) { return s ? new Date(String(s).replace(' ', 'T') + 'Z').toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }) : '…'; }; c.appendChild(h('small', null, dd(z.from) + ' → ' + dd(z.to)));
        [['🏆 Campeón del ranking', z.teams && z.teams[0]], ['⚽ Goleador', z.gol && z.gol[0]], ['🌟 MVP', z.mvp && z.mvp[0]]].forEach(function (x) { if (!x[1]) return; var r = h('div', 'r2-ssr'); r.appendChild(h('span', null, x[0])); r.appendChild(h('strong', null, x[1].n + ' · ' + fmt(x[1].v))); c.appendChild(r); }); sw.appendChild(c); });
      pn.appendChild(sw); }
    if (tab === 'equipos' && S().seasonStart) pn.appendChild(h('p', 'r2-cfn', '📅 ' + MAGNA.seasonName() + ' · cuenta desde el ' + new Date(String(S().seasonStart).replace(' ', 'T') + 'Z').toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) + '. El ranking de siempre está en «Equipos históricos».'));
    if (tab === 'equipos') { var leg = h('div', 'r2-leg'); leg.appendChild(h('b', null, 'Cómo se suman los puntos:')); [['Liga', 'league'], ['Champions', 'champions'], ['Mundial', 'mundial'], ['Otros torneos', 'tournament'], ['Amistoso', 'friendly']].forEach(function (x) { var s2 = h('span'); s2.appendChild(h('em', null, fmt(MAGNA.PTS[x[1]]))); s2.appendChild(document.createTextNode(' ' + x[0].toLowerCase())); leg.appendChild(s2); }); pn.appendChild(leg); }
  }
  function swipe(el) { var x0 = null, y0 = 0; el.addEventListener('touchstart', function (e) { if (e.target.closest('input,select,.r2-tbl')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx)) return; var i = TABS.findIndex(function (x) { return x.k === tab; }) + (dx < 0 ? 1 : -1); if (TABS[i]) go(TABS[i].k); }, { passive: true }); }
  function summary(pn, R, P) { var t = T(), sm = h('div', 'r2-sum');
    function card(lbl, main, sub, cls, on) { var c = h(on ? 'button' : 'div', 'r2-sc' + (cls ? ' ' + cls : '')); if (on) { c.type = 'button'; c.onclick = on; } c.appendChild(h('small', null, lbl)); var b = h('b'); if (typeof main === 'string') b.textContent = main; else b.appendChild(main); c.appendChild(b); if (sub) c.appendChild(h('span', null, sub)); sm.appendChild(c); }
    
    var mi = R.filter(isMe)[0];
    if (mi) { var above = R[mi.pos - 2], gap = above ? (isBig() ? fmt(above.v - mi.v) : Math.max(0, Math.round((above.v - mi.v) * 10) / 10)) : null;
      card(tab === 'equipos' || tab === 'ricos' ? '🛡️ Tu equipo' : '📍 Tu puesto', '#' + mi.pos + ' de ' + R.length, mi.pos === 1 ? '¡Vas primero!' : 'A ' + gap + ' ' + t.unit + ' del #' + (mi.pos - 1), 'me', function () { jump(mi); }); }
    else card('📍 Tu puesto', me ? 'Sin puesto' : 'Entra', me ? 'Aún no apareces aquí' : 'para ver dónde vas', 'me', me ? null : function () { location.href = 'cuenta.html'; });
    card('👥 En la tabla', String(R.length), tab === 'equipos' || tab === 'ricos' ? 'equipos' : tab === 'bits' ? 'miembros' : 'jugadores');
    pn.appendChild(sm); }
  function jump(mi) { if (q || tf) { q = ''; tf = ''; } if (mi.pos > shown) shown = mi.pos + 5; render(); setTimeout(function () { var el = document.getElementById('rk-' + mi.id); if (el) { if (el.classList.contains('r3-card')) { el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); return; } el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } }, 60); }
  function podium(pn, top) { if (top.length < 2) return; var pod = h('div', 'r2-pod'), order = top.length === 3 ? [1, 0, 2] : [1, 0];
    order.forEach(function (i, k) { var r = top[i], href = hrefOf(r), c = h(href ? 'a' : 'div', 'r2-pc p' + (i + 1)); if (href) c.href = href; c.style.animationDelay = k * 90 + 'ms';
      var md = h('span', 'mdl', ['🥇', '🥈', '🥉'][i]); if (i === 0) { md.title = '¡Celebrar!'; md.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); confetti(); }; } c.appendChild(md); var mob = innerWidth < 600, av = avOf(r, i === 0 ? (mob ? 70 : 96) : (mob ? 54 : 74)); av.setAttribute('data-nolink', ''); c.appendChild(av);
      var nb = h('b', 'nm'); nb.appendChild(nameOf(r, true)); c.appendChild(nb); c.appendChild(h('small', null, subOf(r)));
      var v = h('div', 'val'), vn = h('span', null, '0'); v.appendChild(vn); v.appendChild(h('small', null, T().unit)); c.appendChild(v); countUp(vn, r.v, isBig());
      var st = h('div', 'st'); st.appendChild(h('span', null, String(i + 1))); c.appendChild(st); pod.appendChild(c); });
    pn.appendChild(pod); }


  // ---------- escenario: el campeón y quienes lo persiguen ----------
  function stage(pn, R) { var t = T(), big = isBig(), L = R[0], st = h('div', 'r3-stage');
    var ch = h('div', 'r3-champ'), hrefL = hrefOf(L);
    ch.appendChild(h('span', 'r3-crown', '👑'));
    ch.appendChild(h('span', 'r3-tag', '#1 · ' + { equipos: 'Equipo líder', ricos: 'El más rico', jugadores: 'Mejor media', goleadores: 'Bota de oro', mvp: 'Rey del MVP', bits: 'Más Bits' }[tab]));
    var avw = h('div', 'r3-cav'), av = avOf(L, innerWidth < 600 ? 104 : 132); av.setAttribute('data-nolink', ''); avw.appendChild(av); ch.appendChild(avw);
    var nm = h('h3', 'r3-cn'); nm.appendChild(nameOf(L, true)); ch.appendChild(nm); ch.appendChild(h('small', 'r3-cs', subOf(L)));
    var vl = valTxt(L).length, vv = h('div', 'r3-cv' + (vl > 6 ? ' xl' : vl > 3 ? ' lg' : '')), vn = h('b', null, '0'); vv.appendChild(vn); vv.appendChild(h('span', null, t.unit)); ch.appendChild(vv); countUp(vn, L.v, big);
    var cps = h('div', 'r3-chips'); chips(L).forEach(function (c) { cps.appendChild(h('span', null, c)); }); ch.appendChild(cps);
    var ac = h('div', 'r3-cact'); if (hrefL) { var a = h('a', 'pr', L.t ? 'Ver equipo' : 'Ver perfil'); a.href = hrefL; ac.appendChild(a); }
    var cf = h('button', null, '🎉'); cf.type = 'button'; cf.title = '¡Celebrar!'; cf.onclick = confetti; ac.appendChild(cf); ch.appendChild(ac); st.appendChild(ch); if (L && L.p && window.MAGNA_COS && MAGNA_COS.card) { ch.dataset.plc = L.p.id; MAGNA_COS.card(ch); }
    // los perseguidores (#2 a #5)
    var pk = h('div', 'r3-pack'); pk.appendChild(h('div', 'r3-ph', '🏁 Lo persiguen'));
    R.slice(1, 5).forEach(function (r, i) { var href = hrefOf(r), c = h(href ? 'a' : 'div', 'r3-pr p' + (i + 2)); if (href) c.href = href; c.style.animationDelay = (i + 1) * 80 + 'ms';
      c.appendChild(h('span', 'r3-pn', String(i + 2))); var a2 = avOf(r, 46); a2.setAttribute('data-nolink', ''); c.appendChild(a2);
      var w = h('span', 'r3-pw'), nb = h('b'); nb.appendChild(nameOf(r, true)); w.appendChild(nb); var gap = Math.round((L.v - r.v) * 10) / 10;
      w.appendChild(h('small', null, gap > 0 ? 'a ' + (big ? fmt(gap) : String(gap).replace('.', ',')) + ' del líder' : '¡empatado con el líder!'));
      var br = h('span', 'r3-pb'), bi = h('i'); br.appendChild(bi); w.appendChild(br); c.appendChild(w); c.appendChild(h('span', 'r3-pv', valTxt(r)));
      requestAnimationFrame(function () { requestAnimationFrame(function () { bi.style.width = Math.max(4, Math.min(100, L.v ? r.v / L.v * 100 : 0)) + '%'; }); });
      pk.appendChild(c); if (r.p && window.MAGNA_COS && MAGNA_COS.card) { c.dataset.plc = r.p.id; MAGNA_COS.card(c); } });
    if (R.length >= 2 && tab !== 'bits') { var dz = h('button', 'r3-duelb', '⚔️ Duelo por el trono: ' + (R[0].t ? R[0].t.name : R[0].p ? R[0].p.name : R[0].b.display_name) + ' vs ' + (R[1].t ? R[1].t.name : R[1].p ? R[1].p.name : R[1].b.display_name)); dz.type = 'button'; dz.onclick = function () { compare(R[0], R[1]); }; pk.appendChild(dz); }
    st.appendChild(pk); pn.appendChild(st); }
  // ---------- podio estilo parrilla (2 · 1 · 3) y tarjetas numeradas ----------
  function colOf(r) { try { if (r.t) return MAGNA.teamColor(r.t.id); if (r.p && r.p.teamId != null) return MAGNA.teamColor(r.p.teamId); } catch (e) {} return T().c; }
  function nmTxt(r) { return r.t ? r.t.name : r.b && r.b.display_name ? r.b.display_name : r.p ? r.p.name : '—'; }
  function portrait(r, cls) { var d = h('div', cls), ini = String(nmTxt(r)).slice(0, 2).toUpperCase();
    if (r.t) { d.classList.add('crest'); var u = MAGNA.crestUrl(r.t.id); if (u) { var im = h('img'); im.src = u; im.alt = ''; d.appendChild(im); } else d.appendChild(h('span', 'ini', ini)); return d; }
    d.appendChild(h('span', 'ini', ini)); if (r.p) M.photo(d, r.p.id); else if (r.b && window.MAGNA_AVATAR_URL) { var u2 = MAGNA_AVATAR_URL(r.b.avatar); if (u2) { d.style.backgroundImage = 'url("' + u2 + '")'; d.classList.add('has-pav'); } } return d; }
  function teamMini(r) { var w = h('span', 'rkx-tm'), tid = r.t ? null : r.p && r.p.teamId; if (tid != null && team(tid)) w.appendChild(M.crest(tid, team(tid).name, 18)); w.appendChild(h('span', null, r.t ? (r.pj ? r.w + 'V · ' + r.l + 'D' : 'Sin partidos') : subOf(r))); return w; }
  function podiumX(pn, R) { var top = R.slice(0, 3); if (!top.length) return; var big = isBig(), pod = h('div', 'rkx-pod n' + top.length), order = top.length === 3 ? [1, 0, 2] : top.length === 2 ? [1, 0] : [0];
    var lbl = { equipos: 'Equipo líder', ricos: 'El más rico', jugadores: 'Mejor media', goleadores: 'Bota de oro', mvp: 'Rey del MVP', bits: 'Más Bits' }[tab];
    order.forEach(function (i, k) { var r = top[i], href = hrefOf(r), c = h(href ? 'a' : 'div', 'rkx-pc p' + (i + 1)); if (href) c.href = href; c.style.setProperty('--tc', colOf(r)); c.style.animationDelay = (i === 0 ? 260 : k * 120) + 'ms';
      c.appendChild(h('span', 'rkx-big', String(i + 1))); c.appendChild(h('i', 'rkx-dots'));
      if (i === 0) { var tg = h('span', 'rkx-tag', '👑 ' + lbl); tg.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); confetti(); }; tg.title = '¡Celebrar!'; c.appendChild(tg); }
      c.appendChild(portrait(r, 'rkx-ph'));
      var pl = h('div', 'rkx-pl'); pl.dataset.pos = i + 1; var nm = h('b', 'rkx-nm'); nm.appendChild(nameOf(r, true)); pl.appendChild(nm); pl.appendChild(teamMini(r));
      var v = h('div', 'rkx-v'), vn = h('b', null, '0'); v.appendChild(vn); v.appendChild(h('small', null, T().unit)); pl.appendChild(v); countUp(vn, r.v, big); c.appendChild(pl);
      if (isMe(r)) c.classList.add('me'); pod.appendChild(c); if (r.p && window.MAGNA_COS && MAGNA_COS.card) { c.dataset.plc = r.p.id; } });
    pn.appendChild(pod);
    if (R.length >= 2 && tab !== 'bits') { var dz = h('button', 'r3-duelb rkx-duel', '⚔️ Duelo por el trono: ' + nmTxt(R[0]) + ' vs ' + nmTxt(R[1])); dz.type = 'button'; dz.onclick = function () { compare(R[0], R[1]); }; pn.appendChild(dz); } }
  function gridX(pn, R) { var k = q.trim().toLowerCase(), F = R.filter(function (r) { if (tf === 'free' && (!r.p || r.p.teamId)) return false; if (tf && tf !== 'free' && (!r.p || String(r.p.teamId) !== tf)) return false; if (!k) return true; return (nmTxt(r) + ' ' + subOf(r)).toLowerCase().indexOf(k) >= 0; });
    if (!k && !tf) F = F.filter(function (r) { return r.pos > (document.body.classList.contains('rcx') || document.body.classList.contains('rdx') || document.body.classList.contains('rhx') ? LANES : 3); });
    var g = h('div', 'rkx-grid'); if (!F.length) { if (k || tf) g.appendChild(h('div', 'r2-emp', 'Nadie coincide con tu búsqueda.')); pn.appendChild(g); return; }
    var big = isBig(), L = R[0], lastZ = null, zoned = tab === 'jugadores' && !k && !tf;
    F.slice(0, shown).forEach(function (r, i) {
      if (zoned) { var tz = MAGNA.tierOf(r.media); if (tz.id !== lastZ) { lastZ = tz.id; var zd = h('div', 'r2-zone r3-zone rkx-zone'); zd.style.setProperty('--zc', tz.color); zd.appendChild(h('b', null, { elite: '💎 Zona Élite', oro: '🥇 Zona Oro', plata: '🥈 Zona Plata', bronce: '🥉 Zona Bronce' }[tz.id] || tz.name)); zd.appendChild(h('small', null, { elite: 'media 80 o más', oro: 'media 60 a 79', plata: 'media 40 a 59', bronce: 'menos de 40' }[tz.id] || '')); g.appendChild(zd); } }
      var c = h('button', 'rkx-c' + (isMe(r) ? ' me' : '') + (cmp && cmp.id === r.id ? ' cmp' : '')); c.type = 'button'; c.id = 'rk-' + r.id; c.style.setProperty('--tc', colOf(r)); c.style.animationDelay = Math.min(i, 18) * 40 + 'ms'; c.style.setProperty('--p', Math.max(4, Math.min(100, L.v ? r.v / L.v * 100 : 0)).toFixed(1) + '%');
      c.appendChild(h('span', 'rkx-n', (r.pos < 10 ? '0' : '') + r.pos));
      var tx = h('span', 'rkx-tx'); tx.appendChild(h('small', null, r.t ? (r.tro ? r.tro + ' 🏆' : 'Equipo') : subOf(r))); var nb = h('b'); nb.appendChild(nameOf(r, true)); tx.appendChild(nb);
      var gp = Math.round((L.v - r.v) * 10) / 10, vl = h('em'); vl.appendChild(h('strong', null, valTxt(r) + ' ' + (r.v === 1 && T().unit === 'goles' ? 'gol' : T().unit))); vl.appendChild(document.createTextNode(gp > 0 ? '  −' + (big ? fmt(gp) : String(gp).replace('.', ',')) : '  = líder')); tx.appendChild(vl); c.appendChild(tx);
      var mv = r.d === 'new' ? ['nw', 'nuevo'] : r.d > 0 ? ['up', '▲' + r.d] : r.d < 0 ? ['dn', '▼' + (-r.d)] : null; if (mv) c.appendChild(h('i', 'rkx-mv ' + mv[0], mv[1]));
      c.appendChild(portrait(r, 'rkx-cp')); c.appendChild(h('i', 'rkx-ln'));
      c.onclick = function () { detail(r); }; g.appendChild(c); });
    pn.appendChild(g);
    if (F.length > shown) { var more = h('button', 'r2-more', 'Mostrar ' + Math.min(20, F.length - shown) + ' más (' + (F.length - shown) + ' restantes)'); more.type = 'button'; more.onclick = function () { shown += 20; render(); }; pn.appendChild(more); } }
  // ---------- la carrera: cada uno corre en su carril hasta donde le alcanzan sus números ----------
  var LANES = 10;
  function raceX(pn, R) { var top = R.slice(0, LANES), L = R[0]; if (!top.length) return; var big = isBig();
    var w = h('section', 'rc'), hd = h('div', 'rc-hd'), tt = h('div'); tt.appendChild(h('small', null, 'La carrera por la corona · ' + T().unit));
    var gap = R[1] ? Math.round((L.v - R[1].v) * 10) / 10 : 0; tt.appendChild(h('b', null, R[1] ? (gap > 0 ? nmTxt(L) + ' saca ' + (big ? fmt(gap) : String(gap).replace('.', ',')) + ' de ventaja' : '¡Empate en la punta!') : nmTxt(L) + ' corre solo')); hd.appendChild(tt);
    var rp = h('button', 'rc-rp', '🏁 Repetir carrera'); rp.type = 'button'; hd.appendChild(rp); w.appendChild(hd);
    var tr = h('div', 'rc-tr'); tr.appendChild(h('div', 'rc-st', 'Salida')); var fin = h('div', 'rc-fin'); fin.appendChild(h('span', 'cr', '👑')); tr.appendChild(fin);
    top.forEach(function (r, i) { var p = L.v > 0 ? Math.max(6, Math.min(100, r.v / L.v * 100)) : 6, ln = h('button', 'rc-ln' + (i === 0 ? ' lead' : '') + (isMe(r) ? ' me' : '')); ln.type = 'button'; ln.style.setProperty('--tc', colOf(r)); ln.style.setProperty('--p', p.toFixed(1)); ln.style.setProperty('--i', i);
      ln.appendChild(h('span', 'no', String(r.pos).padStart(2, '0')));
      var run = h('span', 'run'); run.appendChild(h('i', 'trail')); var who = h('span', 'who'); var du = h('span', 'dust'); for (var d = 0; d < 5; d++) du.appendChild(h('i')); who.appendChild(du); var av = portrait(r, 'av'); who.appendChild(av); var tx = h('span', 'tx'); tx.appendChild(h('b', null, nmTxt(r))); tx.appendChild(h('em', null, valTxt(r) + ' ' + (r.v === 1 && T().unit === 'goles' ? 'gol' : T().unit))); who.appendChild(tx); if (i === 0) who.appendChild(h('span', 'crown', '👑')); run.appendChild(who); ln.appendChild(run);
      var g = i ? Math.round((L.v - r.v) * 10) / 10 : 0; ln.appendChild(h('span', 'gp', i ? (g > 0 ? '−' + (big ? fmt(g) : String(g).replace('.', ',')) : '=') : 'Líder'));
      ln.onclick = function () { detail(r); }; tr.appendChild(ln); });
    w.appendChild(tr);
    if (R.length > LANES) w.appendChild(h('p', 'rc-more', 'Y ' + (R.length - LANES) + ' más en la tabla de abajo ↓'));
    pn.appendChild(w);
    // efectos: cuenta regresiva, polvo al correr, llegada con rebote, foto finish y confeti cuando el líder cruza la meta
    var cd = h('div', 'rc-cd'); tr.appendChild(cd); var fl = h('div', 'rc-flash'); tr.appendChild(fl);
    var close = R[1] && L.v > 0 && (L.v - R[1].v) / L.v < .1, T0 = [];
    function clr() { T0.forEach(clearTimeout); T0 = []; }
    function at(ms, f) { T0.push(setTimeout(f, ms)); }
    function go() { clr(); w.classList.remove('on', 'done', 'fin'); [].forEach.call(tr.querySelectorAll('.rc-ln'), function (x) { x.classList.remove('in'); }); void w.offsetWidth;
      var quick = RM(), steps = quick ? [] : ['3', '2', '1', '¡YA!'];
      steps.forEach(function (n, k) { at(k * 520, function () { cd.textContent = n; cd.className = 'rc-cd show' + (k === 3 ? ' go' : ''); }); });
      var t0 = steps.length * 520; at(t0, function () { cd.className = 'rc-cd'; w.classList.add('on'); });
      [].forEach.call(tr.querySelectorAll('.rc-ln'), function (x, i) { at(t0 + 1500 + i * 90, function () { x.classList.add('in'); }); });
      at(t0 + 1500, function () { w.classList.add('fin'); fl.className = 'rc-flash show'; if (close) { var pf = h('span', 'rc-pf', '📸 Foto finish'); tr.appendChild(pf); at(1800, function () { pf.remove(); }); } if (tab !== 'bits') confetti(); });
      at(t0 + 2600, function () { w.classList.add('done'); fl.className = 'rc-flash'; }); }
    rp.onclick = go;
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); go(); } }, { threshold: .35 }); io.observe(w); } else setTimeout(go, 60); }
  // ---------- camino de trofeos: un camino que sube hacia el castillo; cada uno parado a la altura de sus números ----------
  function roadX(pn, R) { var top = R.slice(0, LANES), L = R[0]; if (!top.length) return; var n = top.length, big = isBig(), NS = 'http://www.w3.org/2000/svg';
    var w = h('section', 'rd'), sky = h('div', 'rd-sky'); w.appendChild(sky);
    var hd = h('div', 'rd-hd'); hd.appendChild(h('small', null, 'Camino de trofeos · ' + T().unit)); var gap = R[1] ? Math.round((L.v - R[1].v) * 10) / 10 : 0;
    hd.appendChild(h('b', null, R[1] ? (gap > 0 ? nmTxt(L) + ' está en la cima' : '¡Empate en la cima!') : nmTxt(L) + ' está en la cima')); if (R[1] && gap > 0) hd.appendChild(h('span', null, nmTxt(R[1]) + ' sube a ' + (big ? fmt(gap) : String(gap).replace('.', ',')) + ' ' + T().unit + ' de alcanzarlo')); w.appendChild(hd);
    var mob = innerWidth < 700, H = (mob ? 150 : 175) * (n + 1) + 120, W = 1000, svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('class', 'rd-svg'); svg.setAttribute('preserveAspectRatio', 'none');
    var box = h('div', 'rd-box'); box.style.height = H + 'px'; box.appendChild(svg); w.appendChild(box); pn.appendChild(w);
    // el camino: zigzag suave de abajo (salida) hacia arriba (castillo)
    var turns = Math.max(3, Math.ceil(n / 2)), amp = mob ? 260 : 300, pts = []; for (var k = 0; k <= turns; k++) { var y = H - 60 - (H - 160) * k / turns; pts.push([W / 2 + (k % 2 ? amp : -amp) * (k === turns ? 0 : 1), y]); }
    var d = 'M' + W / 2 + ' ' + (H - 20) + ' L' + pts[0][0] + ' ' + pts[0][1]; for (var k2 = 1; k2 < pts.length; k2++) { var a0 = pts[k2 - 1], a1 = pts[k2], my = (a0[1] + a1[1]) / 2; d += ' C' + a0[0] + ' ' + my + ' ' + a1[0] + ' ' + my + ' ' + a1[0] + ' ' + a1[1]; }
    function path(cls) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); svg.appendChild(p); return p; }
    path('rd-p0'); path('rd-p1'); var lit = path('rd-p2'); path('rd-p3');
    var len = lit.getTotalLength ? lit.getTotalLength() : 3000; lit.style.strokeDasharray = len; lit.style.strokeDashoffset = len;
    // dónde va cada uno: según su valor, pero sin encimarse
    var tt = [], gapMin = .82 / n; top.forEach(function (r, i) { var f = L.v > 0 ? r.v / L.v : 0, t = .1 + .86 * Math.max(0, Math.min(1, f)); if (i) t = Math.min(t, tt[i - 1] - gapMin); tt.push(Math.max(.04, t)); });
    // hitos del camino
    [.25, .5, .75].forEach(function (f) { var pt = lit.getPointAtLength(len * (.1 + .86 * f)), m = h('span', 'rd-ms'); m.style.left = pt.x / W * 100 + '%'; m.style.top = pt.y + 'px'; m.appendChild(h('i', null, '🏆')); m.appendChild(h('small', null, big ? fmt(L.v * f) : String(Math.round(L.v * f * 10) / 10).replace('.', ','))); box.appendChild(m); });
    var gate = h('div', 'rd-gate'); gate.appendChild(h('span', null, '👑')); gate.appendChild(h('b', null, 'La cima')); box.appendChild(gate);
    var start = h('div', 'rd-start', 'Salida'); box.appendChild(start);
    var nodes = top.map(function (r, i) { var pt = lit.getPointAtLength(len * tt[i]), side = pt.x < W / 2 ? 'r' : 'l', nd = h('button', 'rd-n ' + side + (i === 0 ? ' lead' : '') + (isMe(r) ? ' me' : '')); nd.type = 'button'; nd.style.left = pt.x / W * 100 + '%'; nd.style.top = pt.y + 'px'; nd.style.setProperty('--tc', colOf(r)); nd.dataset.t = tt[i];
      var md = h('span', 'md'); md.appendChild(portrait(r, 'av')); md.appendChild(h('em', 'ps', String(r.pos))); nd.appendChild(md);
      var cd = h('span', 'cd'); cd.appendChild(h('b', null, nmTxt(r))); var vv = h('strong', null, valTxt(r)); cd.appendChild(vv); cd.appendChild(h('small', null, (r.v === 1 && T().unit === 'goles' ? 'gol' : T().unit) + (i ? ' · −' + (big ? fmt(L.v - r.v) : String(Math.round((L.v - r.v) * 10) / 10).replace('.', ',')) : ' · líder'))); nd.appendChild(cd);
      if (i === 0) nd.appendChild(h('span', 'crown', '👑'));
      nd.onclick = function () { detail(r); }; box.appendChild(nd); return nd; });
    if (R.length > LANES) w.appendChild(h('p', 'rd-more', 'Y ' + (R.length - LANES) + ' más en la tabla de abajo ↓'));
    // cuando el camino aparece en pantalla, la luz sube desde la salida y cada uno aparece cuando la luz lo alcanza
    var f = 0, t0 = 0, run = false;
    function paint() { lit.style.strokeDashoffset = (len * (1 - f)).toFixed(0); sky.style.setProperty('--sy', (f * 60).toFixed(1) + 'px');
      nodes.forEach(function (nd) { nd.classList.toggle('in', f >= Number(nd.dataset.t) - .01); }); gate.classList.toggle('in', f > .97);
      if (f >= 1 && !w.classList.contains('top')) { w.classList.add('top'); if (!RM() && tab !== 'bits') confetti(); } }
    function step(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / 2800); f = 1 - Math.pow(1 - k, 2.2); paint(); if (k < 1 && document.body.contains(w)) requestAnimationFrame(step); else run = false; }
    function play() { if (run) return; run = true; f = 0; t0 = 0; w.classList.remove('top'); if (RM()) { f = 1; paint(); run = false; return; } requestAnimationFrame(step); }
    paint();
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .15 }); io.observe(box); } else play();
    var sk = h('button', 'rd-skip', '↻ Subir otra vez'); sk.type = 'button'; sk.onclick = function () { box.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); setTimeout(play, 350); }; hd.appendChild(sk); }
  // ---------- movimientos de la semana ----------
  function movers(pn, R, P) { if (!P) return; var up = R.filter(function (r) { return typeof r.d === 'number' && r.d > 0; }).sort(function (a, b) { return b.d - a.d; }).slice(0, 3), dn = R.filter(function (r) { return typeof r.d === 'number' && r.d < 0; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 3), nw = R.filter(function (r) { return r.d === 'new'; }).slice(0, 3);
    if (!up.length && !dn.length && !nw.length) return; var w = h('div', 'r3-mv');
    [['🚀 Suben', up, 'up', function (r) { return '▲' + r.d; }], ['📉 Bajan', dn, 'dn', function (r) { return '▼' + (-r.d); }], ['🆕 Nuevos', nw, 'nw', function () { return 'nuevo'; }]].forEach(function (g) { if (!g[1].length) return; var c = h('div', 'r3-mvc ' + g[2]); c.appendChild(h('b', null, g[0]));
      g[1].forEach(function (r) { var it = h('span', 'r3-mvi'), a = avOf(r, 26); a.setAttribute('data-nolink', ''); it.appendChild(a); var nb = h('span'); nb.appendChild(nameOf(r, true)); it.appendChild(nb); it.appendChild(h('em', null, g[3](r) + ' · #' + r.pos)); it.onclick = function () { jump(r); }; c.appendChild(it); }); w.appendChild(c); });
    pn.appendChild(w); }
  // ---------- vista de tarjetas ----------
  function cards(pn, R) { var k = q.trim().toLowerCase(), F = R.filter(function (r) { if (tf === 'free' && (!r.p || r.p.teamId)) return false; if (tf && tf !== 'free' && (!r.p || String(r.p.teamId) !== tf)) return false; if (!k) return true; var n = (r.t ? r.t.name : r.b ? r.b.display_name : r.p.name) + ' ' + subOf(r); return n.toLowerCase().indexOf(k) >= 0; });
    var g = h('div', 'r3-grid'); if (!F.length) { g.appendChild(h('div', 'r2-emp', 'Nadie coincide con tu búsqueda.')); pn.appendChild(g); return; }
    var big = isBig(), mx = Math.max.apply(null, R.map(function (r) { return r.v; }).concat([1])), lastZ = null, zoned = tab === 'jugadores' && !k && !tf, bars = [];
    F.slice(0, shown).forEach(function (r, i) {
      if (zoned) { var tz = MAGNA.tierOf(r.media); if (tz.id !== lastZ) { lastZ = tz.id; var zd = h('div', 'r2-zone r3-zone'); zd.style.setProperty('--zc', tz.color); zd.appendChild(h('b', null, { elite: '💎 Zona Élite', oro: '🥇 Zona Oro', plata: '🥈 Zona Plata', bronce: '🥉 Zona Bronce' }[tz.id] || tz.name)); zd.appendChild(h('small', null, { elite: 'media 80 o más', oro: 'media 60 a 79', plata: 'media 40 a 59', bronce: 'menos de 40' }[tz.id] || '')); g.appendChild(zd); } }
      var c = h('button', 'r3-card' + (r.pos <= 3 ? ' t' + r.pos : '') + (isMe(r) ? ' me' : '') + (cmp && cmp.id === r.id ? ' cmp' : '')); c.type = 'button'; c.id = 'rk-' + r.id; c.style.animationDelay = Math.min(i, 16) * 30 + 'ms';
      var top = h('div', 'r3-ct'); top.appendChild(h('span', 'r3-rk', '#' + r.pos)); var mv = r.d === 'new' ? ['nw', 'nuevo'] : r.d > 0 ? ['up', '▲' + r.d] : r.d < 0 ? ['dn', '▼' + (-r.d)] : null; if (mv) top.appendChild(h('i', 'r3-mvb ' + mv[0], mv[1])); c.appendChild(top);
      var mid = h('div', 'r3-cm'), a = avOf(r, 48); a.setAttribute('data-nolink', ''); mid.appendChild(a); var tx = h('span', 'r3-ctx'), nb = h('b'); nb.appendChild(nameOf(r, true)); tx.appendChild(nb); tx.appendChild(h('small', null, subOf(r))); mid.appendChild(tx); c.appendChild(mid);
      var bt = h('div', 'r3-cb'), vb = h('b', null, valTxt(r)); bt.appendChild(vb); bt.appendChild(h('span', null, T().unit)); var up0 = R[r.pos - 2]; if (up0 && up0.v > r.v) { var gp = Math.round((up0.v - r.v) * 10) / 10; bt.appendChild(h('em', 'r2-gap', '−' + (big ? fmt(gp) : String(gp).replace('.', ',')) + ' del #' + (r.pos - 1))); }
      c.appendChild(bt); var br = h('span', 'r3-bar'), bi = h('i'); br.appendChild(bi); c.appendChild(br); bars.push([bi, tab === 'jugadores' ? r.v : r.v / mx * 100]);
      c.onclick = function () { detail(r); }; g.appendChild(c); if (r.p && window.MAGNA_COS && MAGNA_COS.card) { c.dataset.plc = r.p.id; MAGNA_COS.card(c); } });
    pn.appendChild(g);
    if (F.length > shown) { var more = h('button', 'r2-more', 'Mostrar ' + Math.min(20, F.length - shown) + ' más (' + (F.length - shown) + ' restantes)'); more.type = 'button'; more.onclick = function () { shown += 20; render(); }; pn.appendChild(more); }
    requestAnimationFrame(function () { requestAnimationFrame(function () { bars.forEach(function (x) { x[0].style.width = Math.max(2, Math.min(100, x[1])) + '%'; }); }); }); }
  // ficha de un jugador/equipo (al tocar una tarjeta)
  // ---------- cartas holográficas: cada uno es una carta coleccionable; el top brilla más ----------
  function cmpV(v) { if (isBig()) { if (v >= 1e6) return (v / 1e6).toFixed(v >= 1e7 ? 0 : 1).replace('.', ',') + 'M'; if (v >= 1e4) return Math.round(v / 1e3) + 'K'; return fmt(v); } return String(v); }
  function gapTxt(d) { return isBig() ? fmt(d) : String(Math.round(d * 10) / 10); }
  function statsOf(r) { if (r.rich) return [['BITS', cmpV(r.bits)], ['BUCKS', cmpV(r.bucks)], ['×', r.mult]];
    if (r.t) return [['V', r.w], ['D', r.l], ['PJ', r.pj], ['TRO', r.tro || 0]];
    if (r.p && tab !== 'bits') return [['PJ', r.pj], ['GOL', r.g], ['MVP', r.mvp], ['MED', r.media]];
    return [['BITS', cmpV(r.v)]]; }
  function tilt(c, f, inn) { if (RM()) return; var raf = 0;
    c.addEventListener('pointermove', function (e) { if (c.classList.contains('flip')) return; var b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () { c.classList.add('hov'); f.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); f.style.setProperty('--my', (y * 100).toFixed(1) + '%'); f.style.setProperty('--ho', (Math.hypot(x - .5, y - .5) * 1.6 + .25).toFixed(2)); inn.style.setProperty('--rx', ((.5 - y) * 16).toFixed(1) + 'deg'); inn.style.setProperty('--ry', ((x - .5) * 20).toFixed(1) + 'deg'); }); });
    c.addEventListener('pointerleave', function () { cancelAnimationFrame(raf); c.classList.remove('hov'); f.style.removeProperty('--mx'); f.style.removeProperty('--my'); f.style.removeProperty('--ho'); inn.style.removeProperty('--rx'); inn.style.removeProperty('--ry'); }); }
  function hcard(r, R, i) { var tier = r.pos === 1 ? 'leg' : r.pos <= 3 ? 'epi' : 'rar', c = h('div', 'hc-c ' + tier + ' p' + r.pos); c.style.setProperty('--tc', colOf(r)); c.style.setProperty('--dl', (r.pos === 1 ? 900 : r.pos <= 3 ? 450 + (r.pos - 2) * 180 : 100 + (r.pos - 4) * 70) + 'ms'); c.style.setProperty('--id', (-(i * 1.7) % 6).toFixed(1) + 's');
    c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', '#' + r.pos + ' ' + nmTxt(r) + ', ' + valTxt(r) + ' ' + T().unit + '. Toca para voltear la carta');
    var inn = h('div', 'hc-in'), fr = h('div', 'hc-f'); c.appendChild(inn); inn.appendChild(fr);
    fr.appendChild(h('i', 'hc-pat')); fr.appendChild(h('span', 'hc-rar', { leg: 'Leyenda', epi: 'Épica', rar: 'Rara' }[tier]));
    var top = h('div', 'hc-top'), rt = h('b', 'hc-rt', cmpV(r.v)); top.appendChild(rt); top.appendChild(h('small', 'hc-un', T().unit)); top.appendChild(h('span', 'hc-pos', '#' + r.pos));
    var tid = r.t ? null : r.p && r.p.teamId; if (tid != null && team(tid)) { var cr = M.crest(tid, team(tid).name, 26); cr.classList.add('hc-cr'); top.appendChild(cr); } fr.appendChild(top);
    fr.appendChild(portrait(r, 'hc-ph'));
    var nm = h('div', 'hc-nm'); nm.appendChild(h('b', null, nmTxt(r))); nm.appendChild(h('small', null, subOf(r))); fr.appendChild(nm);
    var st = h('div', 'hc-st'); statsOf(r).forEach(function (x) { var sp = h('span'); sp.appendChild(h('b', null, x[1] == null ? '—' : String(x[1]))); sp.appendChild(h('small', null, x[0])); st.appendChild(sp); }); fr.appendChild(st);
    if (r.d != null && r.d !== 0) fr.appendChild(h('span', 'hc-mv ' + (r.d === 'new' ? 'nw' : r.d > 0 ? 'up' : 'dn'), r.d === 'new' ? 'NUEVA' : (r.d > 0 ? '▲' : '▼') + Math.abs(r.d)));
    fr.appendChild(h('i', 'hc-holo')); fr.appendChild(h('i', 'hc-spk')); fr.appendChild(h('i', 'hc-glare'));
    var bk = h('div', 'hc-b'); bk.appendChild(h('small', 'hc-bk', T().l + ' · carta #' + r.pos)); bk.appendChild(h('b', 'hc-bn', nmTxt(r)));
    var bv = h('div', 'hc-bv'); bv.appendChild(h('strong', null, valTxt(r))); bv.appendChild(h('small', null, T().unit)); bk.appendChild(bv);
    var ul = h('ul', 'hc-bl'), L = R[0], nx = R[r.pos]; if (r.pos > 1 && L) ul.appendChild(h('li', null, L.v === r.v ? 'Empatado con el 1.º' : 'A ' + gapTxt(L.v - r.v) + ' ' + T().unit + ' del 1.º')); else ul.appendChild(h('li', null, '👑 Es el número uno'));
    if (nx) ul.appendChild(h('li', null, r.v === nx.v ? 'Empatado con el ' + (r.pos + 1) + '.º' : 'Le saca ' + gapTxt(r.v - nx.v) + ' al ' + (r.pos + 1) + '.º'));
    if (r.d === 'new') ul.appendChild(h('li', null, '✨ Nuevo en el ranking esta semana')); else if (r.d > 0) ul.appendChild(h('li', null, '▲ Subió ' + r.d + (r.d === 1 ? ' puesto' : ' puestos') + ' esta semana')); else if (r.d < 0) ul.appendChild(h('li', null, '▼ Bajó ' + (-r.d) + (r.d === -1 ? ' puesto' : ' puestos') + ' esta semana'));
    ul.appendChild(h('li', null, subOf(r))); bk.appendChild(ul);
    var ac = h('div', 'hc-ac'), b1 = h('button', null, 'Ver sus números'); b1.type = 'button'; b1.onclick = function (e) { e.stopPropagation(); detail(r); }; ac.appendChild(b1);
    if (r.pos > 1 && tab !== 'bits' && L) { var b2 = h('button', null, '⚔️ Duelo con el 1.º'); b2.type = 'button'; b2.onclick = function (e) { e.stopPropagation(); compare(r, L); }; ac.appendChild(b2); }
    var href = hrefOf(r); if (href) { var a = h('a', null, 'Ir al perfil →'); a.href = href; a.onclick = function (e) { e.stopPropagation(); }; ac.appendChild(a); }
    bk.appendChild(ac); bk.appendChild(h('span', 'hc-turn', '↺ Toca para voltear')); inn.appendChild(bk);
    if (isMe(r)) c.classList.add('me');
    tilt(c, fr, inn); function flip() { c.classList.toggle('flip'); c.classList.remove('hov'); inn.style.removeProperty('--rx'); inn.style.removeProperty('--ry'); }
    c.onclick = function (e) { if (e.target.closest('button,a')) return; flip(); }; c.onkeydown = function (e) { if (e.target !== c) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } };
    return c; }
  var HCG = false;
  function cardsX(pn, R) { var top = R.slice(0, LANES); if (!top.length) return; var w = h('section', 'hc');
    var hd = h('div', 'hc-hd'), ht = h('div'); ht.appendChild(h('small', null, 'Colección · ' + T().l)); ht.appendChild(h('b', null, 'Las ' + top.length + ' cartas de la temporada')); hd.appendChild(ht);
    hd.appendChild(h('p', null, innerWidth < 700 ? 'Toca una carta para voltearla. Inclina el celular y mira cómo brillan.' : 'Pasa el mouse por encima para verlas brillar. Haz clic para voltearlas.')); w.appendChild(hd);
    var t3 = h('div', 'hc-t3 n' + Math.min(3, top.length)); [1, 0, 2].forEach(function (k) { if (top[k]) t3.appendChild(hcard(top[k], R, k)); }); w.appendChild(t3);
    if (top.length > 3) { var rs = h('div', 'hc-rs'); top.slice(3).forEach(function (r, k) { rs.appendChild(hcard(r, R, k + 3)); }); w.appendChild(rs); }
    if (R.length > LANES) w.appendChild(h('p', 'hc-more', 'Y ' + (R.length - LANES) + ' más en la tabla de abajo ↓'));
    pn.appendChild(w);
    if (!RM() && tab !== 'bits') setTimeout(function () { var lg = w.querySelector('.hc-c.leg'); if (lg && document.body.contains(lg)) { lg.classList.add('burst'); confetti(); } }, 1500);
    if (!HCG && window.DeviceOrientationEvent) { HCG = true; addEventListener('deviceorientation', function (e) { if (e.gamma == null) return; var x = Math.max(0, Math.min(100, 50 + e.gamma * 2.2)), y = Math.max(0, Math.min(100, 50 + (e.beta - 45) * 1.6)); document.documentElement.style.setProperty('--gx', x.toFixed(0) + '%'); document.documentElement.style.setProperty('--gy', y.toFixed(0) + '%'); document.documentElement.classList.add('hc-gyro'); }); } }
  // la placa del jugador (la de su perfil) como piel de su franja y de su tarjeta del podio, con sus efectos
  function unskin(el) { [].slice.call(el.classList).forEach(function (c) { if (/^(pbn|pbn-my|pbn-lite|plb|tbk|tbk-v|has-bn|has-pl)$|^(pl|tbh)-/.test(c)) el.classList.remove(c); }); el.style.removeProperty('--tb'); delete el.dataset.plb; delete el.dataset.plv; el.onplb = null; }
  function plateSkin(el, r, mark) { if (!r.p || !window.MAGNA_COS || !MAGNA_COS.big) return; el.dataset.plb = r.p.id; el.onplb = function (on) { mark.classList.toggle('has-pl', on); }; MAGNA_COS.big(el); }
  // los 3 primeros, destacados como las fotos del póster: escudo enorme, número gigante y su color
  function podiumPW(pn, top) { var unit = T().unit, wr = h('section', 'pt'), lb = ['Líder', 'Segundo', 'Tercero'];
    top.forEach(function (r, i) { var href = hrefOf(r), c = h(href ? 'a' : 'div', 'pt-c p' + (i + 1)); if (href) c.href = href; c.style.setProperty('--tc', colOf(r)); c.style.animationDelay = i * 110 + 'ms';
      var tid = r.t ? r.t.id : r.p && r.p.teamId != null ? r.p.teamId : null, cu = tid != null ? MAGNA.crestUrl(tid) : null, tnm = tid != null ? (team(tid) || {}).name || '' : '';
      var art = h('div', 'pt-art');
      if (r.t) { if (cu) { var im = h('img', 'pt-cr'); im.src = cu; im.alt = r.t.name; art.appendChild(im); } else art.appendChild(h('b', 'pt-ini', r.t.name.slice(0, 2).toUpperCase())); }
      else { var a = avOf(r, i === 0 ? 150 : 110); a.setAttribute('data-nolink', ''); a.classList.add('pt-av'); art.appendChild(a); if (cu) { var bi = h('img', 'pt-bd'); bi.src = cu; bi.alt = tnm; art.appendChild(bi); } }
      if (cu) { var wm = h('img', 'pt-wm'); wm.src = cu; wm.alt = ''; c.appendChild(wm); }
      if (r.t && window.TEAM_BANNER && TEAM_BANNER.skin && TEAM_BANNER.skin(c, r.t, { v: true })) c.classList.add('has-bn');
      c.appendChild(h('span', 'pt-n', '0' + (i + 1))); c.appendChild(art);
      var tx = h('div', 'pt-tx'); tx.appendChild(h('small', null, (i === 0 ? '👑 ' : '') + lb[i] + (r.t ? '' : tnm ? ' · ' + tnm : ''))); var nb = h('b'); nb.appendChild(nameOf(r, true)); tx.appendChild(nb);
      var vv = h('span', 'pt-v'); vv.appendChild(h('strong', null, valTxt(r))); vv.appendChild(document.createTextNode(' ' + (r.v === 1 && unit === 'goles' ? 'gol' : unit))); tx.appendChild(vv);
      if (i > 0) { var gp = Math.round((top[0].v - r.v) * 10) / 10; tx.appendChild(h('em', null, gp > 0 ? 'a ' + gapTxt(gp).replace('.', tab === 'jugadores' ? ',' : '.') + ' del líder' : 'empatado con el líder')); }
      c.appendChild(tx); if (!r.t) plateSkin(c, r, c); wr.appendChild(c); });
    pn.appendChild(wr); }
  // ---------- power ranking: una franja por puesto con el color de cada uno, y el elegido en grande al lado ----------
  function powerX(pn, R) { var k = q.trim().toLowerCase(), F = R.filter(function (r) { if (tf === 'free' && (!r.p || r.p.teamId)) return false; if (tf && tf !== 'free' && (!r.p || String(r.p.teamId) !== tf)) return false; if (!k) return true; return (nmTxt(r) + ' ' + subOf(r)).toLowerCase().indexOf(k) >= 0; });
    var w = h('section', 'pw'), ls = h('ol', 'pw-ls'), sp = h('aside', 'pw-sp'); w.appendChild(ls); w.appendChild(sp);
    if (!k && !tf && R.length >= 3) { podiumPW(pn, R.slice(0, 3)); F = F.filter(function (r) { return r.pos > 3; }); }
    if (!F.length) { ls.appendChild(h('li', 'r2-emp', 'Nadie coincide con tu búsqueda.')); pn.appendChild(w); return; }
    var unit = T().unit;
    function spot(r) { sp.innerHTML = ''; unskin(sp); sp.style.setProperty('--tc', colOf(r)); var ab = h('div', 'pw-sa'), stid = r.t ? r.t.id : r.p && r.p.teamId != null ? r.p.teamId : null, scu = stid != null ? MAGNA.crestUrl(stid) : null;
      if (r.t && scu) { var si = h('img', 'pw-sc'); si.src = scu; si.alt = r.t.name; ab.appendChild(si); } else { var a = avOf(r, innerWidth < 1100 ? 150 : 190); a.setAttribute('data-nolink', ''); ab.appendChild(a); if (scu) { var sb = h('img', 'pw-sb'); sb.src = scu; sb.alt = ''; ab.appendChild(sb); } } sp.appendChild(ab);
      sp.appendChild(h('span', 'pw-sn', '#' + r.pos)); var nb = h('b', 'pw-snm'); nb.appendChild(nameOf(r, true)); sp.appendChild(nb);
      var vv = h('p', 'pw-sv'); vv.appendChild(h('strong', null, valTxt(r))); vv.appendChild(document.createTextNode(' ' + (r.v === 1 && unit === 'goles' ? 'gol' : unit))); sp.appendChild(vv);
      var st = h('div', 'pw-st'); statsOf(r).forEach(function (x) { var d = h('div'); d.appendChild(h('b', null, String(x[1]))); d.appendChild(h('small', null, x[0])); st.appendChild(d); }); sp.appendChild(st);
      var ac = h('div', 'pw-sx'), href = hrefOf(r); if (href) { var l = h('a', null, (r.t ? 'Ver equipo' : 'Ver perfil') + ' →'); l.href = href; ac.appendChild(l); }
      var db = h('button', null, 'Más números'); db.type = 'button'; db.onclick = function () { detail(r); }; ac.appendChild(db); sp.appendChild(ac);
      if (r.t) { if (window.TEAM_BANNER && TEAM_BANNER.skin && TEAM_BANNER.skin(sp, r.t, { v: true })) sp.classList.add('has-bn'); } else plateSkin(sp, r, sp); }
    var cur = null; function pick(r, li) { if (cur) cur.classList.remove('on'); cur = li; li.classList.add('on'); spot(r); }
    if (!F.length) spot(R[0]);
    F.slice(0, shown).forEach(function (r, i) { var li = h('li', 'pw-r' + (isMe(r) ? ' me' : '') + (r.pos <= 3 ? ' top' : '')), b = h('button', 'pw-b'); b.type = 'button'; li.id = 'rk-' + r.id; li.style.setProperty('--tc', colOf(r)); li.style.animationDelay = Math.min(i, 14) * 45 + 'ms';
      b.appendChild(h('span', 'pw-n', String(r.pos)));
      var bd = h('span', 'pw-bd'), tx = h('span', 'pw-tx'); tx.appendChild(h('small', null, r.t ? subOf(r) : subOf(r))); var nb = h('b'); nb.appendChild(nameOf(r, true)); tx.appendChild(nb); bd.appendChild(tx);
      var vl = h('span', 'pw-v'); vl.appendChild(h('strong', null, valTxt(r))); vl.appendChild(h('small', null, r.v === 1 && unit === 'goles' ? 'gol' : unit)); bd.appendChild(vl);
      var mv = r.d === 'new' ? ['nw', 'nuevo'] : r.d > 0 ? ['up', '▲ ' + r.d] : r.d < 0 ? ['dn', '▼ ' + (-r.d)] : null; if (mv) bd.appendChild(h('i', 'pw-mv ' + mv[0], mv[1]));
      var tid = r.t ? r.t.id : r.p && r.p.teamId != null ? r.p.teamId : null, cu = tid != null ? MAGNA.crestUrl(tid) : null, tnm = tid != null ? (team(tid) || {}).name || '' : '';
      if (cu) { var wm = h('img', 'pw-wm'); wm.src = cu; wm.alt = ''; wm.loading = 'lazy'; wm.onerror = function () { wm.remove(); }; bd.insertBefore(wm, bd.firstChild); }
      if (r.t && window.TEAM_BANNER && TEAM_BANNER.skin && TEAM_BANNER.skin(bd, r.t)) li.classList.add('has-bn');
      else plateSkin(bd, r, li);
      b.appendChild(bd); var cr = h('span', 'pw-cr' + (tid != null ? ' tm' : ''));
      if (cu) { var ci = h('img'); ci.src = cu; ci.alt = tnm; ci.loading = 'lazy'; ci.onerror = function () { ci.remove(); cr.appendChild(h('b', null, tnm.slice(0, 2).toUpperCase())); }; cr.appendChild(ci); }
      else if (tid != null) cr.appendChild(h('b', null, tnm.slice(0, 2).toUpperCase()));
      else { var a = avOf(r, innerWidth < 600 ? 46 : 62); a.setAttribute('data-nolink', ''); cr.appendChild(a); }
      b.appendChild(cr);
      b.onmouseenter = function () { if (matchMedia('(hover:hover)').matches) pick(r, li); };
      b.onclick = function () { if (getComputedStyle(sp).display === 'none') { detail(r); return; } pick(r, li); };
      li.appendChild(b); ls.appendChild(li); if (i === 0) pick(r, li); });
    sp.parentNode.appendChild(h('div', 'pw-vt', ('Power Ranking · Magna Arena · ').repeat(6)));
    pn.appendChild(w);
    if (F.length > shown) { var more = h('button', 'r2-more', 'Mostrar ' + Math.min(20, F.length - shown) + ' más (' + (F.length - shown) + ' restantes)'); more.type = 'button'; more.onclick = function () { shown += 20; render(); }; pn.appendChild(more); } }
  function detail(r) { M.modal(function (b, close) { var hd = h('div', 'r3-dh'), a = avOf(r, 72); a.setAttribute('data-nolink', ''); hd.appendChild(a); var w = h('div'), nb = h('h3', 'x'); nb.appendChild(nameOf(r, true)); w.appendChild(nb); w.appendChild(h('p', 'sub', '#' + r.pos + ' en ' + T().l + ' · ' + subOf(r))); hd.appendChild(w); b.appendChild(hd);
    var sts = h('div', 'r2-sts'); stats(r).forEach(function (s2) { var d = h('div'); d.appendChild(h('b', null, String(s2[0]))); d.appendChild(h('small', null, s2[1])); sts.appendChild(d); }); b.appendChild(sts);
    var ac = h('div', 'r2-acts'), href = hrefOf(r); if (href) { var l = h('a', 'pr', r.t ? 'Ver equipo' : 'Ver perfil'); l.href = href; ac.appendChild(l); }
    if (r.t && !r.rich && r.bd) { var bd = h('button', null, '📊 De dónde salen sus puntos'); bd.type = 'button'; bd.onclick = function () { close(); breakdown(r); }; ac.appendChild(bd); }
    if (tab !== 'bits') { var cb = h('button', 'cm', cmp && cmp.id !== r.id ? '⚔️ Comparar con ' + (cmp.t ? cmp.t.name : cmp.p.name) : cmp && cmp.id === r.id ? 'Quitar de la comparación' : '⚔️ Comparar con otro'); cb.type = 'button';
      cb.onclick = function () { close(); if (!cmp) { cmp = r; render(); return; } if (cmp.id === r.id) { cmp = null; render(); return; } compare(cmp, r); }; ac.appendChild(cb); }
    b.appendChild(ac); }); }
  // duelo por el trono: el #1 contra el #2, con la ventaja y un botón para compararlos cara a cara
  function duel(pn, R) { if (R.length < 2) return; var a = R[0], b = R[1], t = T(), big = isBig(), gap = Math.round((a.v - b.v) * 10) / 10;
    var d = h('div', 'r2-duel'), hd = h('div', 'r2-dh'); hd.appendChild(h('span', 'r2-dk', gap === 0 ? '🔥 ¡Empate en la cima!' : gap <= Math.max(1, a.v * .05) ? '🔥 ¡Se pelean el trono!' : '👑 Duelo por el trono')); d.appendChild(hd);
    var row = h('div', 'r2-dr'); [a, b].forEach(function (r, i) { var s = h('div', 'r2-ds' + (i ? ' b' : '')), av = avOf(r, 46); av.setAttribute('data-nolink', ''); s.appendChild(av); var nb = h('b'); nb.appendChild(nameOf(r, true)); var w = h('span'); w.appendChild(nb); w.appendChild(h('small', null, valTxt(r) + ' ' + t.unit)); s.appendChild(w); row.appendChild(s); if (!i) row.appendChild(h('span', 'r2-vs', 'VS')); }); d.appendChild(row);
    var tot = Math.max(1e-9, Math.abs(a.v) + Math.abs(b.v)), br = h('div', 'r2-dbar'), ba = h('i', 'a'), bb = h('i', 'b'); br.appendChild(ba); br.appendChild(bb); d.appendChild(br);
    requestAnimationFrame(function () { requestAnimationFrame(function () { ba.style.width = (Math.abs(a.v) / tot * 100) + '%'; bb.style.width = (Math.abs(b.v) / tot * 100) + '%'; }); });
    var ft = h('div', 'r2-df'); ft.appendChild(h('span', null, gap === 0 ? 'Mismo número: cualquier partido decide quién reina.' : (b.t ? b.t.name : b.p ? b.p.name : b.b.display_name) + ' está a ' + (big ? fmt(gap) : String(gap).replace('.', ',')) + ' ' + (tab === 'jugadores' ? 'puntos de media' : t.unit) + ' del primer puesto.'));
    if (tab !== 'bits') { var cb = h('button', null, '⚔️ Cara a cara'); cb.type = 'button'; cb.onclick = function () { compare(a, b); }; ft.appendChild(cb); } d.appendChild(ft); pn.appendChild(d); }
  function tools(pn, R) { var bar = h('div', 'r2-tools'), sw = h('label', 'r2-q'), inp = h('input'); sw.appendChild(h('span', null, '🔎')); inp.type = 'search'; inp.placeholder = tab === 'equipos' || tab === 'ricos' ? 'Buscar equipo…' : 'Buscar por nombre o equipo…'; inp.value = q; inp.setAttribute('aria-label', 'Buscar'); sw.appendChild(inp);
    var tmr; inp.oninput = function () { clearTimeout(tmr); tmr = setTimeout(function () { q = inp.value; shown = 15; var pos = inp.selectionStart; render(); var n = document.querySelector('.r2-q input'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }, 180); }; bar.appendChild(sw);
    if (tab !== 'equipos' && tab !== 'bits' && tab !== 'ricos') { var sel = h('select', 'r2-sel'); sel.setAttribute('aria-label', 'Filtrar por equipo'); var o0 = h('option', null, 'Todos los equipos'); o0.value = ''; sel.appendChild(o0); var of = h('option', null, 'Agentes libres'); of.value = 'free'; sel.appendChild(of);
      S().teams.forEach(function (t) { var o = h('option', null, t.name); o.value = String(t.id); sel.appendChild(o); }); sel.value = tf; sel.onchange = function () { tf = sel.value; shown = 15; render(); }; bar.appendChild(sel); }
    var vw = h('div', 'r3-vw'); [['cards', '▦ Tarjetas'], ['table', '☰ Tabla']].forEach(function (x) { var b = h('button', view === x[0] ? 'on' : '', x[1]); b.type = 'button'; b.onclick = function () { view = x[0]; try { localStorage.setItem('rk_view', view); } catch (e) {} render(); }; vw.appendChild(b); }); bar.appendChild(vw);
    pn.appendChild(bar); }
  function list(pn, R) { var k = q.trim().toLowerCase(), F = R.filter(function (r) { if (tf === 'free' && (!r.p || r.p.teamId)) return false; if (tf && tf !== 'free' && (!r.p || String(r.p.teamId) !== tf)) return false; if (!k) return true; var n = (r.t ? r.t.name : r.b ? r.b.display_name : r.p.name) + ' ' + subOf(r); return n.toLowerCase().indexOf(k) >= 0; });
    var cols = SEC[tab], tb = h('div', 'r2-tbl'); tb.style.setProperty('--nc', cols.length);
    var th = h('div', 'r2-th'); th.appendChild(h('span', 'n', '#')); th.appendChild(h('span', 'w', tab === 'equipos' || tab === 'ricos' ? 'Equipo' : tab === 'bits' ? 'Miembro' : 'Jugador')); th.appendChild(h('span', 'v', T().unit)); cols.forEach(function (c) { th.appendChild(h('span', 'x', c[0])); }); th.appendChild(h('span')); tb.appendChild(th);
    if (!F.length) { tb.appendChild(h('div', 'r2-emp', 'Nadie coincide con tu búsqueda.')); pn.appendChild(tb); return; }
    var mx = Math.max.apply(null, R.map(function (r) { return r.v; }).concat([1])), bars = [];
    var lastZ = null, zoned = tab === 'jugadores' && !k && !tf;
    F.slice(0, shown).forEach(function (r, i) { if (zoned) { var tz = MAGNA.tierOf(r.media); if (tz.id !== lastZ) { lastZ = tz.id; var zd = h('div', 'r2-zone'); zd.style.setProperty('--zc', tz.color); zd.appendChild(h('b', null, { elite: '💎 Zona Élite', oro: '🥇 Zona Oro', plata: '🥈 Zona Plata', bronce: '🥉 Zona Bronce' }[tz.id] || tz.name)); zd.appendChild(h('small', null, { elite: 'media 80 o más', oro: 'media 60 a 79', plata: 'media 40 a 59', bronce: 'menos de 40' }[tz.id] || '')); tb.appendChild(zd); } }
      var c = h('div', 'r2-r' + (r.pos <= 3 ? ' t' + r.pos : '') + (isMe(r) ? ' me' : '') + (open[r.id] ? ' open' : '') + (cmp && cmp.id === r.id ? ' cmp' : '')); c.id = 'rk-' + r.id; c.style.animationDelay = Math.min(i, 14) * 25 + 'ms';
      var row = h('button', 'r2-row'); row.type = 'button'; row.setAttribute('aria-expanded', !!open[r.id]);
      var n = h('span', 'n'); n.appendChild(h('b', null, String(r.pos))); var mv = r.d === 'new' ? ['nw', 'nuevo'] : r.d > 0 ? ['up', '▲' + r.d] : r.d < 0 ? ['dn', '▼' + (-r.d)] : null; if (mv) n.appendChild(h('i', mv[0], mv[1])); row.appendChild(n);
      var w = h('span', 'w'), av = avOf(r, 38); av.setAttribute('data-nolink', ''); w.appendChild(av); var tx = h('span', 'tx'), b = h('b'); b.appendChild(nameOf(r, true)); tx.appendChild(b); tx.appendChild(h('small', null, subOf(r))); w.appendChild(tx); row.appendChild(w);
      var v = h('span', 'v'), vb0 = h('b', null, valTxt(r)); v.appendChild(vb0); var up0 = R[r.pos - 2]; if (up0 && up0.v > r.v) { var gp = Math.round((up0.v - r.v) * 10) / 10; vb0.appendChild(h('em', 'r2-gap', '−' + (isBig() ? fmt(gp) : String(gp).replace('.', ',')))); } else if (r.pos === 1) vb0.appendChild(h('em', 'r2-gap top', '👑')); var tr = h('span', 'bar'), fi = h('i'); tr.appendChild(fi); v.appendChild(tr); bars.push([fi, tab === 'jugadores' ? r.v : r.v / mx * 100]); row.appendChild(v);
      cols.forEach(function (cc) { row.appendChild(h('span', 'x', String(cc[1](r)))); }); row.appendChild(h('span', 'chev', '›'));
      row.onclick = function () { open[r.id] = !open[r.id]; c.classList.toggle('open', !!open[r.id]); row.setAttribute('aria-expanded', !!open[r.id]); };
      c.appendChild(row); if (r.p && window.MAGNA_COS) { row.dataset.plh = r.p.id; MAGNA_COS.host(row); }
      var x = h('div', 'r2-x'), xi = h('div'), inn = h('div', 'r2-xi'), sts = h('div', 'r2-sts'); stats(r).forEach(function (s2) { var d = h('div'); d.appendChild(h('b', null, String(s2[0]))); d.appendChild(h('small', null, s2[1])); sts.appendChild(d); }); inn.appendChild(sts);
      var ac = h('div', 'r2-acts'), href = hrefOf(r); if (href) { var a = h('a', 'pr', r.t ? 'Ver equipo' : 'Ver perfil'); a.href = href; ac.appendChild(a); }
      if (r.t && !r.rich && r.bd) { var bd = h('button', null, '📊 De dónde salen sus puntos'); bd.type = 'button'; bd.onclick = function () { breakdown(r); }; ac.appendChild(bd); }
      if (tab !== 'bits') { var cb = h('button', 'cm', cmp && cmp.id === r.id ? 'Quitar de la comparación' : cmp ? '⚔️ Comparar con ' + (cmp.t ? cmp.t.name : cmp.p.name) : '⚔️ Comparar'); cb.type = 'button';
        cb.onclick = function () { if (!cmp) { cmp = r; open = {}; render(); return; } if (cmp.id === r.id) { cmp = null; render(); return; } compare(cmp, r); }; ac.appendChild(cb); }
      inn.appendChild(ac); xi.appendChild(inn); x.appendChild(xi); c.appendChild(x); tb.appendChild(c); });
    pn.appendChild(tb);
    if (F.length > shown) { var more = h('button', 'r2-more', 'Mostrar ' + Math.min(20, F.length - shown) + ' más (' + (F.length - shown) + ' restantes)'); more.type = 'button'; more.onclick = function () { shown += 20; render(); }; pn.appendChild(more); }
    requestAnimationFrame(function () { requestAnimationFrame(function () { bars.forEach(function (x2) { x2[0].style.width = Math.max(2, Math.min(100, x2[1])) + '%'; }); }); });
  }
  function cmpBar() { var old = document.querySelector('.r2-cb'); if (old) old.remove(); if (!cmp) return; var b = h('div', 'r2-cb'), av = avOf(cmp, 32); av.setAttribute('data-nolink', ''); b.appendChild(av);
    var tx = h('span'); tx.appendChild(document.createTextNode('Comparando a ')); tx.appendChild(h('b', null, cmp.t ? cmp.t.name : cmp.p.name)); tx.appendChild(h('small', null, 'Toca otra fila y pulsa «Comparar con…»')); b.appendChild(tx);
    var x = h('button', null, 'Cancelar'); x.type = 'button'; x.onclick = function () { cmp = null; render(); }; b.appendChild(x); document.body.appendChild(b); }
  addEventListener('keydown', function (e) { if (e.target.closest && e.target.closest('input,select,textarea') || document.querySelector('.ov')) return; var i = TABS.findIndex(function (x) { return x.k === tab; }); if (e.key === 'ArrowRight' && TABS[i + 1]) go(TABS[i + 1].k); else if (e.key === 'ArrowLeft' && TABS[i - 1]) go(TABS[i - 1].k); });
  function chips(r) { if (r.rich) return ['🪙 ' + fmt(r.bits) + ' Bits', '💵 ' + fmt(r.bucks) + ' Bucks', 'x' + String(r.mult).replace('.', ',')]; if (tab === 'equipos') return [r.pj + ' PJ', (r.dg > 0 ? '+' : '') + r.dg + ' DG'].concat(r.tro ? [r.tro + ' 🏆'] : []);
    if (tab === 'jugadores') { var tr = MAGNA.tierOf(r.media); return [tr.name, r.pj + ' PJ', r.g + ' ⚽', r.mvp + ' ⭐'].concat(r.titles ? [r.titles + ' 🏆'] : []); }
    if (tab === 'goleadores') return [r.pj + ' PJ', (r.pj ? (r.g / r.pj).toFixed(2).replace('.', ',') : '0') + ' por partido'];
    if (tab === 'mvp') return [r.pj + ' PJ', 'Nota ' + (r.nota == null ? '—' : String(r.nota).replace('.', ','))];
    return []; }
  function stats(r) { if (r.rich) return [[fmt(r.v), 'Riqueza'], [fmt(r.bits), 'Caja (Bits)'], [fmt(r.bucks), 'Bucks'], [fmt(r.pay), 'Sueldos'], ['x' + String(r.mult).replace('.', ','), 'Multiplicador']]; if (r.t && r.sub) return [[r.v, 'Mejor racha'], [r.cur, 'Racha actual']]; if (r.t) return [[fmt(r.v), 'Puntos'], [r.pj, 'Partidos'], [r.w + '-' + r.l, 'V-D'], [(r.dg > 0 ? '+' : '') + r.dg, 'Dif. goles'], [r.tro || 0, 'Trofeos']];
    if (r.b && !r.p) return [[fmt(r.v), 'Bits']]; var x = r.media != null ? r : playerBase().filter(function (y) { return y.p.id === r.p.id; })[0] || {};
    return [[x.media, 'Media'], [x.pj, 'Partidos'], [x.w + '-' + x.l, 'V-D'], [x.g, 'Goles'], [x.mvp, 'MVP'], [x.nota == null ? '—' : String(x.nota).replace('.', ','), 'Nota'], [x.titles, 'Títulos']].concat(MAGNA.ballonCount(r.p.id) ? [[MAGNA.ballonCount(r.p.id), 'Balón de Oro']] : []).concat(r.b ? [[fmt(r.v), 'Bits']] : []); }
  function breakdown(r) {
    M.modal(function (b) { var d = r.bd;
      b.appendChild(h('h3', 'x', r.t.name)); b.appendChild(h('p', 'sub', fmt(r.v) + ' puntos en el ranking'));
      var w = h('div', 'pn tw'), tb = h('table'), th = h('tr'); ['De dónde salen', 'Detalle', 'Puntos'].forEach(function (c) { th.appendChild(h('th', null, c)); }); tb.appendChild(th);
      function row(a, c, v) { if (!v) return; var tr = h('tr'); tr.appendChild(h('td', null, a)); tr.appendChild(h('td', 'n', c)); tr.appendChild(h('td', 'n', (v < 0 ? '−' : '') + fmt(Math.abs(v)))); tb.appendChild(tr); }
      row('Victorias en Mundial', 'Por partido: grupos 600.000 · eliminatoria 1.000.000', d.mundial);
      row('Victorias en Champions', 'Por partido: fase de grupos 600.000 · eliminatoria 800.000', d.champions);
      row('Victorias en otros torneos', 'Por partido (no son títulos): OmegaCup 600.000 · Supernova 400.000…', d.tournament);
      row('Victorias en liga', 'Por partido de liga: Primera 400.000 · otras 200.000', d.league);
      row('Amistosos ganados', '100.000 por victoria', d.friendly);
      var bt = [d.gole ? d.gole + ' goleadas' : '', d.mvp ? d.mvp + ' MVP' : '', d.cero ? d.cero + ' porterías a cero' : '', d.upset ? d.upset + ' a rivales mejores' : '', d.racha ? d.racha + ' en racha' : ''].filter(Boolean).join(' · ');
      row('Bonos de partido', bt + ' (200.000 c/u)', d.bonus);
      row('Pasar de fase', 'Mundial y Champions', d.qual);
      row('Premios por puesto', 'Al terminar cada torneo o liga', d.place);
      row('Derrotas', (d.l || 0) + ' × 200.000', d.loss);
      row('Puntos anteriores', 'De tus registros', d.base);
      row('Trofeos de la vitrina', (d.ntro || 0) + ' títulos · Mundial 7 M, Champions 6 M, OmegaCup 5 M, Liga 4 M…', d.tro);
      row('Historial cargado', 'Partidos ganados en torneos viejos del historial', d.hist);
      w.appendChild(tb); b.appendChild(w);
      b.appendChild(h('p', 'sub', 'En la eliminatoria, cuartos suma +200.000, semifinal +400.000 y la final +600.000 a la victoria. El total nunca baja de 0.'));
    });
  }
  // cara a cara entre dos equipos o dos jugadores
  function compare(a, b) {
    var A = stats(a), B = stats(b), win = { a: 0, b: 0 };
    M.modal(function (bx, close) {
      bx.appendChild(h('h3', 'x cmp-t', '⚔️ Cara a cara'));
      var hd = h('div', 'cmp-h'); [a, b].forEach(function (r, i) { var s = h('div', 's'); s.appendChild(avOf(r, 64)); var nb = h('b'); nb.appendChild(nameOf(r, true)); s.appendChild(nb); s.appendChild(h('small', null, '#' + r.pos + ' en ' + T().l)); hd.appendChild(s); if (i === 0) hd.appendChild(h('span', 'vs', 'VS')); }); bx.appendChild(hd);
      var fills = [];
      A.forEach(function (sa, i) { var sb = B[i]; if (!sb) return; var na = parseFloat(String(sa[0]).replace(/\./g, '').replace(',', '.')), nb2 = parseFloat(String(sb[0]).replace(/\./g, '').replace(',', '.'));
        if (/-/.test(String(sa[0])) && /V-D/.test(sa[1])) { var pa = String(sa[0]).split('-'), pb = String(sb[0]).split('-'); na = Number(pa[0]) / Math.max(1, Number(pa[0]) + Number(pa[1])) * 100; nb2 = Number(pb[0]) / Math.max(1, Number(pb[0]) + Number(pb[1])) * 100; }
        if (isNaN(na)) na = 0; if (isNaN(nb2)) nb2 = 0; var mx = Math.max(na, nb2, 1), r = h('div', 'cmp-r'), va = h('span', 'v' + (na > nb2 ? ' w' : ''), String(sa[0])), vb = h('span', 'v' + (nb2 > na ? ' w' : ''), String(sb[0])); if (na > nb2) win.a++; else if (nb2 > na) win.b++;
        var mid = h('div', 'cmp-b'); mid.appendChild(h('small', null, sa[1])); var tr = h('div', 'tr'), l = h('span'), li = h('i'), rr = h('span'), ri = h('i'); l.appendChild(li); rr.appendChild(ri); tr.appendChild(l); tr.appendChild(rr); mid.appendChild(tr); fills.push([li, na / mx * 100], [ri, nb2 / mx * 100]);
        r.appendChild(va); r.appendChild(mid); r.appendChild(vb); bx.appendChild(r); });
      var nmA = a.t ? a.t.name : a.p.name, nmB = b.t ? b.t.name : b.p.name;
      bx.appendChild(h('p', 'cmp-win', win.a === win.b ? '🤝 Empate técnico: ' + win.a + ' a ' + win.b + ' en estadísticas.' : '🏆 ' + (win.a > win.b ? nmA : nmB) + ' gana ' + Math.max(win.a, win.b) + ' de ' + (win.a + win.b) + ' estadísticas.'));
      requestAnimationFrame(function () { requestAnimationFrame(function () { fills.forEach(function (f) { f[0].style.width = Math.max(0, Math.min(100, f[1])) + '%'; }); }); });
    });
    cmp = null; render();
  }
  function loadBits() {
    if (!window.MAGNA_SB || MAGNA.cloud.source !== 'cloud') { bitsErr = 'El ranking de Bits necesita conexión con la base de datos.'; return render(); }
    window.MAGNA_SB().then(function (sb) { return sb.rpc('bits_ranking'); }).then(function (r) { if (r.error) throw r.error; bitsRows = r.data || []; if (tab === 'bits') render(); }, function () { bitsErr = 'No se pudo cargar el ranking de Bits. Recarga la página.'; if (tab === 'bits') render(); });
  }
  function loadRich() { if (!window.MAGNA_SB) { richErr = 'No hay conexión con la base de datos.'; return; }
    window.MAGNA_SB().then(function (sb) { return sb.rpc('econ_public'); }).then(function (r) { if (r.error) throw r.error; richRows = r.data || []; if (tab === 'ricos') render(); }, function () { richErr = 'No se pudo cargar la riqueza de los equipos. Recarga la página.'; if (tab === 'ricos') render(); }); }
  var hs = location.hash.slice(1); if (TABS.some(function (k) { return k.k === hs; })) tab = hs;
  function boot() { render(); if (tab === 'bits') loadBits(); if (tab === 'ricos') loadRich(); if (window.ACCOUNTS) ACCOUNTS.me().then(function (a) { me = a; if (a) render(); }, function () {}); }
  window.addEventListener('magna:update', function () { pastCache = {}; if (tab !== 'bits' && !document.querySelector('.ov')) render(); });
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
})();
