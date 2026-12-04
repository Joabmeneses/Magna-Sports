'use strict';
// Panel de administración · módulo «live»: se descarga solo al abrir su sección (lo carga admin.js).
ADMIN_MOD('live', function (A) {
  var $ = A.$, S = A.S, banner = A.banner, btn = A.btn, by = A.by, compName = A.compName, confirmBox = A.confirmBox, dialog = A.dialog, fdate = A.fdate, go = A.go, h = A.h, render = A.render, setsDlg = A.setsDlg, shareDlg = A.shareDlg, toast = A.toast;
  var CELE = null, LSC = {};
  // atajos de teclado en la consola en vivo: Q gol local · P gol visitante · S cambio · Z deshacer · N siguiente paso
  if (!window.__lvKeys) { window.__lvKeys = 1; document.addEventListener('keydown', function (e) { if ($.tab !== 'vivo' || e.ctrlKey || e.metaKey || e.altKey) return; var tg = e.target; if (tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable) || document.querySelector('.ov')) return;
    var k = String(e.key || '').toLowerCase(), b = document.querySelector('#view [data-k="' + k + '"]'); if (!b || b.disabled) return; e.preventDefault(); b.click(); }); }
  function kbd(el, k) { el.setAttribute('data-k', k); el.appendChild(h('kbd', 'lk-k', k.toUpperCase())); return el; }
  function ensureLive(m) { if (!m.live) m.live = { phase: 'pre', mode: null, clock: { acc: 0, since: null, run: false }, ev: [] }; return m.live; }
  function snap(m) { ($.UNDO[m.id] = $.UNDO[m.id] || []).push(JSON.stringify({ status: m.status, hs: m.hs, as: m.as, wo: m.wo || null, ended: m.ended || null, live: m.live || null })); if ($.UNDO[m.id].length > 40) $.UNDO[m.id].shift(); }
  function addEv(m, e) { var L = ensureLive(m); e.id = MAGNA.id(); e.at = MAGNA.now(); e.min = L.phase === 'pre' ? 0 : MAGNA.liveMinute(m); L.ev.push(e); }
  // Draft de un set: bloqueos y elecciones de brawlers; se ve en vivo en el marcador de OBS
  var BRAWLERS = ['8-Bit','Alli','Amber','Angelo','Ash','Barley','Bea','Belle','Berry','Bibi','Bo','Bonnie','Brock','Bull','Buster','Buzz','Byron','Carl','Charlie','Chester','Chuck','Clancy','Colette','Colt','Cordelius','Crow','Darryl','Doug','Draco','Dynamike','Edgar','El Primo','Emz','Eve','Fang','Finx','Frank','Gale','Gene','Gigi','Gray','Griff','Grom','Gus','Hank','Jacky','Jae-yong','Janet','Jessie','Juju','Kaze','Kenji','Kit','Larry & Lawrie','Leon','Lily','Lola','Lou','Lumi','Maisie','Mandy','Max','Meeple','Meg','Melodie','Mico','Mina','Moe','Mortis','Mr. P','Nani','Nita','Ollie','Otis','Pam','Pearl','Penny','Piper','Poco','R-T','Rico','Rosa','Ruffs','Sam','Sandy','Shade','Shelly','Spike','Sprout','Squeak','Stu','Surge','Tara','Tick','Trunk','Willow','Ziggy'];
  function draftDlg(m, i) { var x = m.sets[i];
    dialog('🎯 Draft · Set ' + (i + 1) + (x.mode ? ' · ' + x.mode : ''), function (b, close) {
      b.appendChild(h('p', 'sub', 'Escribe los brawlers a medida que los equipos bloquean y eligen. Con «Mostrar en la transmisión» activado, el marcador de OBS muestra el draft a pantalla completa y se actualiza solo. Orden de elección: 1 · 2-2 · 2-2 · 1.'));
      var dl = document.getElementById('brawl-dl'); if (!dl) { dl = h('datalist'); dl.id = 'brawl-dl'; BRAWLERS.forEach(function (n) { var o = h('option'); o.value = n; dl.appendChild(o); }); document.body.appendChild(dl); }
      var d = JSON.parse(JSON.stringify(x.draft || { first: 'h', bans: { h: [], a: [] }, picks: { h: [], a: [] } }));
      var fr = h('label', 'f', 'Primera elección'), fs = h('select', 'in'); ['h', 'a'].forEach(function (k) { var o = h('option', null, MAGNA.teamName(k === 'h' ? m.home : m.away)); o.value = k; if (d.first === k) o.selected = true; fs.appendChild(o); }); fr.appendChild(fs); b.appendChild(fr);
      var gr = h('div'); gr.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin-top:10px';
      var ins = { bans: { h: [], a: [] }, picks: { h: [], a: [] } };
      ['h', 'a'].forEach(function (k) { var col = h('div'); col.appendChild(h('h4', null, MAGNA.teamName(k === 'h' ? m.home : m.away)));
        [['bans', '⛔ Bloqueos'], ['picks', '✅ Elecciones']].forEach(function (t) { col.appendChild(h('small', 'hint', t[1])); for (var j = 0; j < 3; j++) { var inp = h('input', 'in'); inp.setAttribute('list', 'brawl-dl'); inp.maxLength = 24; inp.placeholder = t[0] === 'bans' ? 'Bloqueo ' + (j + 1) : 'Elección ' + (j + 1); inp.value = (d[t[0]][k] || [])[j] || ''; inp.style.marginBottom = '6px'; ins[t[0]][k].push(inp); col.appendChild(inp); } });
        gr.appendChild(col); });
      b.appendChild(gr);
      var sh = h('label', 'f'); var cb = h('input'); cb.type = 'checkbox'; cb.checked = (m.live && m.live.draft) === i + 1; sh.appendChild(cb); sh.appendChild(document.createTextNode(' Mostrar en la transmisión ahora')); sh.style.cssText = 'display:flex;align-items:center;gap:8px;margin-top:12px'; b.appendChild(sh);
      function read() { var o = { first: fs.value, bans: { h: [], a: [] }, picks: { h: [], a: [] } }; ['bans', 'picks'].forEach(function (t) { ['h', 'a'].forEach(function (k) { o[t][k] = ins[t][k].map(function (n) { return n.value.trim().slice(0, 24); }); }); }); return o; }
      function save(msg) { liveAct(m, function () { x.draft = read(); var L = ensureLive(m); L.draft = cb.checked ? i + 1 : 0; }, msg); }
      var tm = null; b.addEventListener('change', function () { clearTimeout(tm); tm = setTimeout(function () { save(); }, 250); });
      var r = h('div', 'row'); r.appendChild(btn('Vaciar', function () { ['bans', 'picks'].forEach(function (t) { ['h', 'a'].forEach(function (k) { ins[t][k].forEach(function (n) { n.value = ''; }); }); }); save('Draft vaciado'); }, 'sm'));
      r.appendChild(btn('Cerrar', function () { save(); close(); })); r.appendChild(btn('Guardar y ocultar del stream', function () { cb.checked = false; save('Draft guardado'); close(); }, 'o')); b.appendChild(r);
    }); }
  // redes sociales y organizadores (salen en las pantallas «Síguenos» y «Créditos» del marcador de OBS)
  var sxVwOff = null;
  function netDlg(m) { var B = S().broadcast = S().broadcast || {}, R = B.redes || {};
    dialog('🌐 Redes y créditos', function (b, close) {
      b.appendChild(h('p', 'sub', 'Escribe el usuario de cada red (por ejemplo @magnasports). Las que llenes salen en la pantalla «Síguenos» (la página web no sale ahí, solo en los créditos). Deja vacías las que no usen.'));
      var F = {}; [['discord', 'Discord'], ['whatsapp', 'WhatsApp'], ['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['twitch', 'Twitch'], ['x', 'X / Twitter'], ['web', 'Página web']].forEach(function (n) { var l = h('label', 'f', n[1]), i = h('input', 'in'); i.maxLength = 60; i.value = R[n[0]] || ''; l.appendChild(i); b.appendChild(l); F[n[0]] = i; });
      var lo = h('label', 'f', 'Organización (sale en los créditos)'), oi = h('input', 'in'); oi.maxLength = 80; oi.placeholder = 'Ej: Joab y el equipo de Magna'; oi.value = B.org || ''; lo.appendChild(oi); b.appendChild(lo);
      var r = h('div', 'row'); r.appendChild(btn('Cancelar', close)); r.appendChild(btn('Guardar', function () { liveAct(m, function () { var o = S().broadcast = S().broadcast || {}; o.redes = {}; Object.keys(F).forEach(function (k) { var v = F[k].value.trim().slice(0, 60); if (v) o.redes[k] = v; }); o.org = oi.value.trim().slice(0, 80); }, 'Redes y créditos guardados'); close(); }, 'o')); b.appendChild(r);
    }); }
  // Victoria por W (no se presentó / se retiró el rival): siempre cuenta 2-0 para la tabla (DG +2)
  function woDlg(m) { dialog('🏳️ Victoria por W', function (b, close) {
      b.appendChild(h('p', 'sub', 'Elige quién gana por W. El partido queda 2-0 para ese equipo (cuenta +2 de diferencia de goles) y se marca como W en todo el sitio.' + (m.status === 'finished' ? ' Este partido ya terminó: se reemplaza su resultado ' + (m.hs || 0) + '-' + (m.as || 0) + '.' : '')));
      var r = h('div', 'row'); ['h', 'a'].forEach(function (sd) { r.appendChild(btn('Gana ' + MAGNA.teamName(sd === 'h' ? m.home : m.away), function () { close(); liveAct(m, function () { var l = ensureLive(m), c = l.clock;
        if (!l.lineup || (!l.lineup.h && !l.lineup.a)) l.lineup = { h: lineup(m.home), a: lineup(m.away) }; if (!l.ev.some(function (e) { return e.k === 'start'; })) addEv(m, { k: 'start' });
        if (c && c.run) { c.acc += Date.now() - c.since; c.run = false; c.since = null; } l.ev = l.ev.filter(function (e) { return e.k !== 'goal' && e.k !== 'end'; });
        m.hs = sd === 'h' ? 2 : 0; m.as = sd === 'a' ? 2 : 0; m.wo = sd; var wn = MAGNA.teamName(sd === 'h' ? m.home : m.away);
        addEv(m, { k: 'note', text: '🏳️ Victoria por W para ' + wn + ' (cuenta 2-0)' }); addEv(m, { k: 'end', score: m.hs + '-' + m.as }); l.phase = 'FT'; var was = m.status === 'finished'; m.status = 'finished'; if (!was) m.ended = MAGNA.now();
        MAGNA.addNews('match_result', 'Final: ' + MAGNA.teamName(m.home) + ' ' + m.hs + ' - ' + m.as + ' ' + MAGNA.teamName(m.away) + ' · victoria por W de ' + wn + ' (' + compName(m) + ').'); }, '🏳️ W registrado: 2-0 para ' + MAGNA.teamName(sd === 'h' ? m.home : m.away)); }, 'o')); });
      r.appendChild(btn('Cancelar', close)); b.appendChild(r); }); }
  function liveAct(m, fn, msg) { snap(m); var e = fn(); if (e) { $.UNDO[m.id].pop(); return toast(e, true); } MAGNA.save(); if (msg) toast(msg); render(); banner(); }
  function lineup(tid) { var sq = squadOf(tid), st = sq.filter(function (p) { return p.slot === 'starter'; }); return (st.length ? st : sq).map(function (p) { return p.id; }); }
  function squadOf(tid) { return S().players.filter(function (p) { return p.teamId === tid; }).sort(function (a, b) { return (a.slot === 'starter' ? 0 : 1) - (b.slot === 'starter' ? 0 : 1); }); }
  function onField(m, side) { var L = m.live || {}, ids = ((L.lineup && L.lineup[side]) || []).slice(); (L.ev || []).forEach(function (e) { if (e.k === 'sub' && e.side === side) { if (e.in && ids.indexOf(e.in) < 0) ids.push(e.in); if (e.out) ids = ids.filter(function (x) { return x !== e.out; }); } }); return ids; }
  function scorerPick(m, side, cur, onPick, noneLabel) {
    var tid = side === 'a' ? m.away : m.home, sq = squadOf(tid), on = onField(m, side), L = m.live || {}, goals = {};
    (L.ev || []).forEach(function (e) { if (e.k === 'goal' && e.side === side && e.player) goals[e.player] = (goals[e.player] || 0) + 1; });
    var list = sq.slice().sort(function (a, b) { return (on.indexOf(b.id) >= 0) - (on.indexOf(a.id) >= 0); }), pk = h('div', 'pick gpick');
    if (!list.length) pk.appendChild(h('p', 'hint', MAGNA.teamName(tid) + ' no tiene jugadores registrados. Agrégalos en Jugadores para poder elegir goleador.'));
    list.forEach(function (p) { var x = h('button', cur === p.id ? 'on' : ''); x.type = 'button'; var av = h('span', 'gav', p.name.slice(0, 2).toUpperCase()); x.appendChild(av);
      var tx = h('span', 'gtx'); tx.appendChild(h('b', null, p.name)); tx.appendChild(h('em', null, on.indexOf(p.id) >= 0 ? 'En cancha' : p.slot === 'reserve' ? 'Suplente' : 'Plantilla')); x.appendChild(tx);
      if (goals[p.id]) x.appendChild(h('small', null, '⚽ ' + goals[p.id])); x.onclick = function () { onPick(p.id); }; pk.appendChild(x); });
    var nb = h('button', 'gnone' + (cur === null ? ' on' : '')); nb.type = 'button'; nb.textContent = noneLabel; nb.onclick = function () { onPick(null); }; pk.appendChild(nb);
    return pk;
  }
  function quickGoal(m, side, pid) { CELE = { id: m.id, side: side, who: pid ? MAGNA.playerName(pid) : null, t: Date.now() }; liveAct(m, function () { if (side === 'a') m.as = (m.as || 0) + 1; else m.hs = (m.hs || 0) + 1; addEv(m, { k: 'goal', side: side, player: pid || null, score: m.hs + '-' + m.as }); }, pid ? '¡Gol de ' + MAGNA.playerName(pid) + '!' : '¡Gol registrado!'); }
  var LTAB = {};
  function goalDlg(m, side) {
    var tid = side === 'a' ? m.away : m.home;
    dialog('⚽ Gol de ' + MAGNA.teamName(tid), function (b, close) {
      b.appendChild(h('p', 'sub', '¿Quién anotó? Toca al goleador: suma el gol al marcador y a sus estadísticas.'));
      b.appendChild(scorerPick(m, side, undefined, function (pid) { close(); quickGoal(m, side, pid); }, 'Gol sin goleador (lo eliges después)'));
    });
  }
  function scorerEdit(m, ev) {
    dialog('Cambiar goleador', function (b, close) {
      b.appendChild(h('p', 'sub', 'Gol de ' + MAGNA.teamName(ev.side === 'a' ? m.away : m.home) + (ev.min ? ' al ' + ev.min + "'" : '') + (ev.score ? ' (' + ev.score + ')' : '') + '. El marcador no cambia.'));
      b.appendChild(scorerPick(m, ev.side, ev.player || null, function (pid) { close(); liveAct(m, function () { ev.player = pid || null; }, 'Goleador actualizado'); }, 'Sin goleador'));
    });
  }
  function subDlg(m) {
    dialog('Sustitución', function (b, close) {
      var side = 'h', out = null, inn = null, box = h('div'); b.appendChild(box);
      function draw() { box.innerHTML = ''; var seg = h('div', 'modes'); [['h', m.home], ['a', m.away]].forEach(function (x) { var t = h('button', 'mo' + (side === x[0] ? ' on' : ''), MAGNA.teamName(x[1])); t.type = 'button'; t.onclick = function () { side = x[0]; out = inn = null; draw(); }; seg.appendChild(t); }); box.appendChild(seg);
        var sq = squadOf(side === 'a' ? m.away : m.home), two = h('div', 'two2');
        [['Sale', function (p) { return p.id === out; }, function (p) { out = p.id; if (inn === p.id) inn = null; }], ['Entra', function (p) { return p.id === inn; }, function (p) { inn = p.id; if (out === p.id) out = null; }]].forEach(function (col) { var c = h('div'); c.appendChild(h('h2', 'x', col[0])); var pk = h('div', 'pick'); sq.forEach(function (p) { var x = h('button', col[1](p) ? 'on' : ''); x.type = 'button'; x.appendChild(document.createTextNode(p.name)); x.appendChild(h('small', null, p.slot === 'starter' ? 'Titular' : 'Suplente')); x.onclick = function () { col[2](p); draw(); }; pk.appendChild(x); }); if (!sq.length) pk.appendChild(h('p', 'hint', 'Este equipo no tiene jugadores registrados.')); c.appendChild(pk); two.appendChild(c); });
        box.appendChild(two); var r = h('div', 'row'); r.appendChild(btn('Cancelar', close)); var ok = btn('Confirmar cambio', function () { if (!out || !inn) return toast('Elige quién sale y quién entra.', true); close(); liveAct(m, function () { addEv(m, { k: 'sub', side: side, out: out, in: inn }); }, 'Sustitución registrada'); }, 'o'); r.appendChild(ok); box.appendChild(r); }
      draw();
    });
  }
  function mvpDlg(m, thenShare) {
    dialog('MVP del partido', function (b, close) {
      b.appendChild(h('p', 'sub', 'Elige al mejor jugador. Suma para su media. Es opcional.'));
      var pk = h('div', 'pick'), L = m.live || {}, ids = ((L.lineup && L.lineup.h) || []).concat((L.lineup && L.lineup.a) || []); (L.ev || []).forEach(function (e) { if (e.k === 'sub' && e.in && ids.indexOf(e.in) < 0) ids.push(e.in); });
      if (!ids.length) ids = squadOf(m.home).concat(squadOf(m.away)).map(function (p) { return p.id; });
      function pick(id) { close(); liveAct(m, function () { ensureLive(m).mvp = id; if (id) MAGNA.addNews('mvp', 'MVP de ' + MAGNA.teamName(m.home) + ' vs ' + MAGNA.teamName(m.away) + ': ' + MAGNA.playerName(id) + '.'); }, id ? 'MVP guardado' : null); if (thenShare) shareDlg(m); }
      ids.forEach(function (id) { var p = by(S().players, id); if (!p) return; var x = h('button', L.mvp === id ? 'on' : ''); x.type = 'button'; x.appendChild(document.createTextNode('⭐ ' + p.name)); x.appendChild(h('small', null, MAGNA.teamName(p.teamId))); x.onclick = function () { pick(id); }; pk.appendChild(x); });
      var nb = h('button'); nb.type = 'button'; nb.appendChild(document.createTextNode('Sin MVP')); nb.onclick = function () { pick(null); }; pk.appendChild(nb); b.appendChild(pk);
    });
  }
  function liveV(b) {
    if ($.TICK) { clearInterval($.TICK); $.TICK = null; }
    var all = S().matches.filter(function (m) { return m.status === 'live' || m.status === 'scheduled'; }).sort(function (a, c) { return (c.status === 'live') - (a.status === 'live') || String(a.at || '9').localeCompare(String(c.at || '9')); });
    var recent = S().matches.filter(function (m) { return m.status === 'finished' && m.live; }).slice(-3).reverse();
    if (!all.length && !recent.length) { var e = h('div', 'box'); e.appendChild(h('h3', 'x', 'No hay partidos para manejar')); e.appendChild(h('p', 'hint', 'Programa un partido en "Partidos" y vuelve aquí para iniciarlo y narrarlo en vivo.')); e.appendChild(btn('+ Programar partido', function () { go('partidos'); }, 'o')); b.appendChild(e); return; }
    var m = by(S().matches, $.LIVE); if (!m || (m.status !== 'live' && m.status !== 'scheduled' && !(m.status === 'finished' && m.live))) { m = all[0] || recent[0]; $.LIVE = m.id; }
    var wrap = h('div', 'lv2'), ls = h('div', 'mlist');
    function item(x) { var it = h('button', 'mi mi-' + x.status + (x.id === m.id ? ' on' : '')); it.type = 'button'; it.style.setProperty('--hc', MAGNA.teamColor(x.home)); it.style.setProperty('--ac', MAGNA.teamColor(x.away));
      var rw = h('span', 'mi-r'); rw.appendChild(M.crest(x.home, MAGNA.teamName(x.home), 28)); rw.appendChild(h('span', 'sc', x.status === 'scheduled' ? 'vs' : (x.hs || 0) + '-' + (x.as || 0))); rw.appendChild(M.crest(x.away, MAGNA.teamName(x.away), 28)); it.appendChild(rw);
      it.appendChild(h('b', null, MAGNA.teamName(x.home) + ' vs ' + MAGNA.teamName(x.away))); it.appendChild(h('small', null, x.status === 'live' ? '● En vivo · ' + compName(x) : x.status === 'finished' ? 'Finalizado · ' + compName(x) : fdate(x.at) + ' · ' + compName(x))); it.onclick = function () { $.LIVE = x.id; render(); }; ls.appendChild(it); }
    var L1 = all.filter(function (x) { return x.status === 'live'; }), L2 = all.filter(function (x) { return x.status === 'scheduled'; });
    if (L1.length) { ls.appendChild(h('h4', null, 'En juego')); L1.forEach(item); }
    if (L2.length) { ls.appendChild(h('h4', null, 'Programados')); L2.slice(0, 12).forEach(item); }
    if (recent.length) { ls.appendChild(h('h4', null, 'Terminados hoy')); recent.forEach(item); }
    wrap.appendChild(ls);
    var L = m.live || { phase: 'pre', ev: [] }, live = m.status === 'live', fin = m.status === 'finished', con = h('div', 'con' + (live ? ' is-live' : '') + (fin ? ' is-fin' : '')); con.style.setProperty('--hc', MAGNA.teamColor(m.home)); con.style.setProperty('--ac', MAGNA.teamColor(m.away));
    var ch = h('div', 'ch'); ch.appendChild(h('span', null, compName(m) + (m.round ? ' · ' + m.round : ''))); var phc = { pre: '', '1T': ' l', HT: ' h', '2T': ' l', FT: ' f' }; ch.appendChild(h('span', 'ph' + (fin ? ' f' : phc[L.phase] || ''), fin ? 'Finalizado' : live ? (MAGNA.PHASES[L.phase] || 'En vivo') + (L.mode ? ' · ' + L.mode : '') : 'Por empezar')); con.appendChild(ch);
    var sb = h('div', 'sb'); [['h', m.home], null, ['a', m.away]].forEach(function (x) {
      if (!x) { var mid = h('div'), sc = h('div', 's'); sc.appendChild(document.createTextNode(m.status === 'scheduled' ? 0 : m.hs || 0)); sc.appendChild(h('i')); sc.appendChild(document.createTextNode(m.status === 'scheduled' ? 0 : m.as || 0)); mid.appendChild(sc); var ck = h('div', 'clk', live || fin ? MAGNA.liveClock(m) : '00:00'); ck.appendChild(h('small', null, live && L.clock && L.clock.run ? 'Minuto ' + MAGNA.liveMinute(m) : live ? 'Reloj detenido' : fin ? 'Tiempo jugado' : fdate(m.at))); mid.appendChild(ck); sb.appendChild(mid);
        if (live && L.clock && L.clock.run) $.TICK = setInterval(function () { if (!document.body.contains(ck)) { clearInterval($.TICK); $.TICK = null; return; } ck.firstChild.nodeValue = MAGNA.liveClock(m); ck.lastChild.textContent = 'Minuto ' + MAGNA.liveMinute(m); }, 1000);
        return; }
      var t = h('div', 't t-' + x[0]); t.appendChild(M.crest(x[1], MAGNA.teamName(x[1]), 80)); t.appendChild(h('b', null, MAGNA.teamName(x[1]))); var g = btn('⚽ Gol', function () { goalDlg(m, x[0]); }, 'g gb'); g.disabled = !live || L.phase === 'HT'; kbd(g, x[0] === 'h' ? 'q' : 'p'); t.appendChild(g); sb.appendChild(t); });
    var scs = (m.hs || 0) + '-' + (m.as || 0); if (LSC[m.id] != null && LSC[m.id] !== scs) { var se = sb.querySelector('.s'); if (se) se.classList.add('pop'); } LSC[m.id] = scs;
    if (live) con.appendChild(h('span', 'lv-onair', '● AL AIRE'));
    con.appendChild(sb);
    // pasos del partido: dónde vamos y qué sigue
    var PH = [['pre', 'Por empezar'], ['1T', '1.er tiempo'], ['HT', 'Entretiempo'], ['2T', '2.º tiempo'], ['FT', 'Final']], cur = fin ? 4 : !live ? 0 : Math.max(0, PH.map(function (x) { return x[0]; }).indexOf(L.phase)), stp = h('div', 'lv-steps');
    PH.forEach(function (x, k) { var d = h('span', k < cur ? 'ok' : k === cur ? 'on' : null); d.appendChild(h('i', null, k < cur ? '✓' : String(k + 1))); d.appendChild(h('em', null, x[1])); stp.appendChild(d); }); con.appendChild(stp);

    // modo de juego
    var cg = h('div', 'cg');
    if (m.sets && m.sets.length) {
      var ss = MAGNA.setScore(m), hd4 = h('h4', null, 'Sets · ' + MAGNA.teamName(m.home) + ' ' + ss.h + ' - ' + ss.a + ' ' + MAGNA.teamName(m.away)); cg.appendChild(hd4);
      var sl = h('div', 'live-sets');
      m.sets.forEach(function (x, i) { var cur = L.set === i + 1, r = h('div', 'lset' + (cur ? ' cur' : '') + (x.w ? ' done' : '')); r.style.setProperty('--mc', MAGNA.MODE_COLOR[x.mode] || 'var(--line)');
        var tx = h('div'); tx.appendChild(h('b', null, 'Set ' + (i + 1) + (cur ? ' · jugando' : ''))); tx.appendChild(h('small', null, MAGNA.setLabel(x))); r.appendChild(tx);
        var bx = h('div', 'lsb');
        if (!x.w) { var pl = btn(cur ? 'En juego' : '▶ Jugar', function () { if (!x.mode) return toast('Primero elige el modo de este set en "Editar sets".', true); liveAct(m, function () { var LL = ensureLive(m); LL.draft = 0; LL.set = i + 1; LL.mode = x.mode; LL.map = x.map || null; addEv(m, { k: 'mode', set: i + 1, mode: x.mode, map: x.map || null }); }, 'Set ' + (i + 1) + ': ' + x.mode); }, cur ? 'o sm' : 'sm'); pl.disabled = fin || cur; bx.appendChild(pl); var dft = x.draft && ['h', 'a'].some(function (k) { return (x.draft.picks[k] || []).some(Boolean); }), db = btn((L.draft === i + 1 ? '🔴 ' : '🎯 ') + 'Draft' + (dft ? ' ✓' : ''), function () { draftDlg(m, i); }, 'sm'); db.disabled = fin; db.title = 'Bloqueos y elecciones de brawlers (se ven en OBS)'; bx.appendChild(db);
          ['h', 'a'].forEach(function (sd) { var wb = btn('Ganó ' + MAGNA.teamName(sd === 'h' ? m.home : m.away), function () { liveAct(m, function () { x.w = sd; var sc = MAGNA.setScore(m); addEv(m, { k: 'set', set: i + 1, side: sd, score: sc.h + '-' + sc.a }); }, 'Set ' + (i + 1) + ' para ' + MAGNA.teamName(sd === 'h' ? m.home : m.away)); }, 'sm'); wb.disabled = fin || m.status !== 'live'; bx.appendChild(wb); }); }
        else { bx.appendChild(h('span', 'won', '✓ ' + MAGNA.teamName(x.w === 'h' ? m.home : m.away))); if (!fin) bx.appendChild(btn('Deshacer', function () { liveAct(m, function () { delete x.w; }, 'Set ' + (i + 1) + ' sin ganador'); }, 'sm')); }
        r.appendChild(bx); sl.appendChild(r); });
      cg.appendChild(sl); var eb = h('div', 'bar2'); eb.appendChild(btn('Editar sets', function () { setsDlg(m); }, 'sm')); cg.appendChild(eb);
    } else {
      cg.appendChild(h('h4', null, 'Modo de juego')); var md = h('div', 'modes');
      MAGNA.MODES.forEach(function (mo) { var x = h('button', 'mo' + (L.mode === mo ? ' on' : ''), mo); x.type = 'button'; x.style.setProperty('--mc', MAGNA.MODE_COLOR[mo] || '#8b5cf6'); x.disabled = fin; x.onclick = function () { if (L.mode === mo) return; liveAct(m, function () { ensureLive(m).mode = mo; ensureLive(m).map = null; addEv(m, { k: 'mode', mode: mo }); }, 'Modo: ' + mo); }; md.appendChild(x); });
      cg.appendChild(md); var eb2 = h('div', 'bar2'); eb2.appendChild(btn('Planear sets con modos y mapas', function () { setsDlg(m); }, 'sm')); cg.appendChild(eb2);
    }
    var cgM = cg; con.appendChild(cg);
    // controles
    var cc = h('div', 'cg'); cc.appendChild(h('h4', null, 'Control del partido')); var ct = h('div', 'ctrl');
    var NX = m.status === 'scheduled' ? 'Iniciar' : live && L.phase === '1T' ? 'Entretiempo' : live && L.phase === 'HT' ? '2.º tiempo' : live && L.phase === '2T' ? 'Finalizar' : fin && !L.mvp ? 'MVP' : '';
    function cbtn(txt, cls, dis, fn) { if (dis && !/Deshacer/.test(txt)) return; var x = h('button', 'cb ' + cls + (NX && txt.indexOf(NX) >= 0 ? ' nx' : ''), txt); x.type = 'button'; x.disabled = dis; x.onclick = fn; if (x.classList.contains('nx')) { x.title = 'Siguiente paso (tecla N)'; if (!dis) kbd(x, 'n'); } else if (/Sustituci/.test(txt) && !dis) kbd(x, 's'); else if (/Deshacer/.test(txt) && !dis) kbd(x, 'z'); ct.appendChild(x); }
    var comp = MAGNA.compOf(m);
    cbtn('▶ Iniciar partido', 'o', m.status !== 'scheduled', function () { if (comp && comp.status === 'finished') return toast('La competición ya finalizó.', true); liveAct(m, function () { var l = ensureLive(m); m.status = 'live'; m.hs = 0; m.as = 0; delete m.wo; l.phase = '1T'; l.lineup = { h: lineup(m.home), a: lineup(m.away) }; l.clock = { acc: 0, since: Date.now(), run: true }; addEv(m, { k: 'start' }); MAGNA.addNews('match_live', 'En vivo: ' + MAGNA.teamName(m.home) + ' vs ' + MAGNA.teamName(m.away) + '.'); }, '¡Partido en marcha!'); });
    cbtn('⏸ Entretiempo', 'y', !live || L.phase !== '1T', function () { liveAct(m, function () { var c = m.live.clock; c.acc += Date.now() - c.since; c.run = false; c.since = null; m.live.phase = 'HT'; addEv(m, { k: 'ht' }); }, 'Entretiempo'); });
    cbtn('▶ 2.º tiempo', 'g', !live || L.phase !== 'HT', function () { liveAct(m, function () { m.live.phase = '2T'; m.live.clock.since = Date.now(); m.live.clock.run = true; addEv(m, { k: 'resume' }); }, 'Comienza el 2.º tiempo'); });
    cbtn('⇄ Sustitución', '', !live, function () { subDlg(m); });
    cbtn('■ Finalizar', 'r', !live, function () { if ((m.hs || 0) === (m.as || 0)) return toast('No hay empates: registra el gol decisivo antes de finalizar.', true);
      confirmBox('¿Finalizar el partido?', MAGNA.teamName(m.home) + ' ' + m.hs + ' - ' + m.as + ' ' + MAGNA.teamName(m.away) + '. El resultado cuenta para la tabla.', 'Finalizar', function () { liveAct(m, function () { var c = m.live.clock; if (c.run) { c.acc += Date.now() - c.since; c.run = false; c.since = null; } addEv(m, { k: 'end', score: m.hs + '-' + m.as }); m.live.phase = 'FT'; m.status = 'finished'; m.ended = MAGNA.now(); MAGNA.addNews('match_result', 'Final: ' + MAGNA.teamName(m.home) + ' ' + m.hs + ' - ' + m.as + ' ' + MAGNA.teamName(m.away) + ' (' + compName(m) + ').'); }, 'Partido finalizado'); mvpDlg(m, true); }); });
    cbtn('🏳️ Ganar por W', 'w', false, function () { woDlg(m); });
    cbtn('↶ Deshacer', '', !($.UNDO[m.id] && $.UNDO[m.id].length), function () { var st = JSON.parse($.UNDO[m.id].pop()); m.status = st.status; m.hs = st.hs; m.as = st.as; if (st.wo) m.wo = st.wo; else delete m.wo; if (st.ended) m.ended = st.ended; if (st.live) m.live = st.live; else delete m.live; MAGNA.save(); toast('Último cambio deshecho'); render(); banner(); });
    if (fin) { cbtn('⭐ MVP' + (L.mvp ? ': ' + (MAGNA.playerName(L.mvp) || '') : ''), 'y', false, function () { mvpDlg(m, false); }); cbtn('📸 Imagen para compartir', 'o', false, function () { shareDlg(m); }); }
    cc.appendChild(ct); if (!live && !fin) cc.appendChild(h('p', 'hint', 'Inicia el partido para registrar goles, modos y sustituciones. El reloj corre solo y se detiene en el entretiempo.')); con.appendChild(cc); con.insertBefore(cc, cgM); if (live || fin) con.insertBefore(pulse(m), cgM); if (live) con.insertBefore(narr(m), cgM);
    // controles de la transmisión (OBS): casters, mensaje en pantalla y pausa técnica
    if (!fin) { var tvg = h('div', 'cg'); tvg.appendChild(h('h4', null, '📺 Transmisión (OBS)')); var LV = m.live || {};
      var r1 = h('div', 'row'); r1.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:flex-start'; var ci = h('input', 'in'); ci.placeholder = 'Casters: Juan y Ana'; ci.maxLength = 60; ci.value = (LV.cast && LV.cast.names) || ''; ci.style.flex = '1 1 220px'; r1.appendChild(ci);
      r1.appendChild(btn('🎙️ Mostrar casters', function () { var v = ci.value.trim(); if (!v) return toast('Escribe los nombres de los casters.', true); liveAct(m, function () { ensureLive(m).cast = { names: v.slice(0, 60), at: Date.now() }; }, 'Casters en pantalla'); }, 'sm')); tvg.appendChild(r1);
      var r2 = h('div', 'row'); r2.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:flex-start;margin-top:8px'; var ki = h('select', 'in'); [['💬 Mensaje', '💬 Mensaje'], ['❓ Pregunta del chat', '❓ Pregunta del chat'], ['📢 Aviso', '📢 Aviso']].forEach(function (o) { var op = h('option', null, o[1]); op.value = o[0]; if (LV.msg && LV.msg.k === o[0]) op.selected = true; ki.appendChild(op); }); ki.style.flex = '0 0 auto'; r2.appendChild(ki);
      var mi = h('input', 'in'); mi.placeholder = 'Texto que sale abajo en la transmisión'; mi.maxLength = 120; mi.value = (LV.msg && LV.msg.t) || ''; mi.style.flex = '1 1 260px'; r2.appendChild(mi);
      var on = !!(LV.msg && LV.msg.on); r2.appendChild(btn('Mostrar', function () { var v = mi.value.trim(); if (!v) return toast('Escribe el mensaje.', true); liveAct(m, function () { ensureLive(m).msg = { k: ki.value, t: v.slice(0, 120), on: true, at: Date.now() }; }, 'Mensaje en pantalla'); }, 'sm o'));
      if (on) r2.appendChild(btn('Quitar', function () { liveAct(m, function () { var l = ensureLive(m); if (l.msg) l.msg.on = false; }, 'Mensaje quitado'); }, 'sm')); tvg.appendChild(r2);
      var r3 = h('div', 'row'); r3.style.cssText = 'display:flex;gap:8px;align-items:center;justify-content:flex-start;margin-top:8px'; var pz = !!LV.pause;
      r3.appendChild(btn(pz ? '▶ Quitar pausa técnica' : '⏸ Pausa técnica', function () { liveAct(m, function () { ensureLive(m).pause = !pz; }, pz ? 'Seguimos con el partido' : 'Pausa técnica en pantalla'); }, pz ? 'sm o' : 'sm')); r3.appendChild(h('small', 'hint', pz ? 'La transmisión muestra «Volvemos enseguida».' : 'Muestra «Volvemos enseguida» a pantalla completa.')); tvg.appendChild(r3);
      var r4 = h('div', 'row'); r4.style.cssText = 'display:flex;gap:8px;align-items:center;justify-content:flex-start;margin-top:8px'; r4.appendChild(btn('🌐 Redes y créditos', function () { netDlg(m); }, 'sm')); r4.appendChild(h('small', 'hint', 'Redes de la comunidad y organizadores para las pantallas «Síguenos» y «Créditos».')); tvg.appendChild(r4);
      con.insertBefore(tvg, cgM); }
    // valoraciones de los jugadores (1 a 10)
    if (live || fin) {
      var vg = h('div', 'cg'); vg.appendChild(h('h4', null, 'Valoraciones de los jugadores (1 a 10)')); var vt = h('div', 'two2 vals'), R = (m.live && m.live.ratings) || {};
      [['h', m.home], ['a', m.away]].forEach(function (sd) {
        var col = h('div', 'vcol'); col.appendChild(h('b', 'vteam', MAGNA.teamName(sd[1])));
        var ids = ((L.lineup && L.lineup[sd[0]]) || []).slice(); (L.ev || []).forEach(function (e) { if (e.k === 'sub' && e.side === sd[0] && e.in && ids.indexOf(e.in) < 0) ids.push(e.in); });
        if (!ids.length) ids = squadOf(sd[1]).map(function (p) { return p.id; });
        if (!ids.length) col.appendChild(h('p', 'hint', 'Sin jugadores registrados.'));
        ids.forEach(function (pid) { var p = by(S().players, pid); if (!p) return; var r = h('div', 'vrow'), v = R[pid];
          r.appendChild(h('span', 'vn', p.name + (String(L.mvp) === String(pid) ? ' ⭐' : '')));
          function set(nv) { liveAct(m, function () { var l = ensureLive(m); l.ratings = l.ratings || {}; if (nv == null) delete l.ratings[pid]; else l.ratings[pid] = nv; }); }
          var minus = h('button', 'vb', '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'Bajar nota de ' + p.name); minus.onclick = function () { set(Math.max(1, (v == null ? 6 : v) - 0.5)); };
          var val = h('span', 'vv' + (v == null ? ' empty' : v >= 8 ? ' hi' : v < 5 ? ' lo' : ''), v == null ? '—' : String(v).replace('.', ','));
          var plus = h('button', 'vb', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'Subir nota de ' + p.name); plus.onclick = function () { set(Math.min(10, (v == null ? 6 : v) + 0.5)); };
          r.appendChild(minus); r.appendChild(val); r.appendChild(plus); col.appendChild(r); });
        vt.appendChild(col); });
      vg.appendChild(vt); vg.appendChild(h('p', 'hint', 'Empiezan en 6 al primer toque. La nota es lo que más pesa en la media del jugador; si no calificas a alguien, cuenta como 6. Puedes ajustarlas incluso después del final.'));
      con.appendChild(vg);
    }
    // línea de tiempo
    var tlw = h('div', 'cg'); tlw.appendChild(h('h4', null, 'Minuto a minuto')); var tl = h('div', 'tl');
    var ICO = { start: '▶', goal: '⚽', mode: '🎮', set: '✔', sub: '⇄', ht: '⏸', resume: '▶', end: '🏁', note: '💬' };
    (L.ev || []).slice().reverse().forEach(function (e) { var r = h('div', 'ev' + (e.k === 'goal' ? ' goal' : e.k === 'note' ? ' note' : '')); r.appendChild(h('span', 'mn', e.min ? e.min + "'" : '')); r.appendChild(h('span', 'ic', ICO[e.k] || '•')); var et = h('span', null, MAGNA.eventText(m, e)); r.appendChild(et); r.appendChild(h('time', null, (e.at || '').slice(11, 16))); if (e.k === 'goal') { var eb = h('button', 'evx', e.player ? '✎ Goleador' : '+ Elegir goleador'); eb.type = 'button'; eb.title = 'Elegir o cambiar quién anotó'; eb.onclick = function () { scorerEdit(m, e); }; et.appendChild(eb); } tl.appendChild(r); });
    if (!(L.ev || []).length) tl.appendChild(h('p', 'hint', 'Aquí aparecerá cada acción del partido.'));
    tlw.appendChild(tl); con.appendChild(tlw); wrap.appendChild(con);
    // panel nuevo: columna derecha con minuto a minuto, transmisión y valoraciones (sala de control)
    if (document.body.classList.contains('mn')) mnLayout(m, L, live, fin, con, wrap, tlw, typeof tvg !== 'undefined' ? tvg : null, typeof vg !== 'undefined' ? vg : null, cgM);
    b.appendChild(wrap);
    if (live) b.appendChild(h('p', 'lv-keys', '⌨️ Atajos: Q gol local · P gol visitante · S cambio · Z deshacer · N siguiente paso'));
    if (CELE && CELE.id === m.id && Date.now() - CELE.t < 4000) { var c0 = CELE; CELE = null; var ov = h('div', 'lv-cele'), tc = MAGNA.teamColor(c0.side === 'a' ? m.away : m.home); ov.style.setProperty('--tc', tc);
      for (var q = 0; q < 16; q++) { var cf = h('i'); cf.style.setProperty('--x', (Math.cos(q / 16 * 6.283) * (120 + (q % 3) * 40)).toFixed(0) + 'px'); cf.style.setProperty('--y', (Math.sin(q / 16 * 6.283) * (90 + (q % 4) * 25)).toFixed(0) + 'px'); cf.style.background = ['#ffc53d', '#ff6b2c', '#32d583', '#ff5fa2', '#4cc3ff', tc][q % 6]; ov.appendChild(cf); }
      var cb2 = h('div', 'lv-cb'); cb2.appendChild(h('b', null, '¡GOOOL!')); cb2.appendChild(h('span', null, MAGNA.teamName(c0.side === 'a' ? m.away : m.home) + (c0.who ? ' · ' + c0.who : ''))); cb2.appendChild(h('em', null, (m.hs || 0) + ' - ' + (m.as || 0))); ov.appendChild(cb2); con.appendChild(ov); setTimeout(function () { ov.remove(); }, 1900); }
  }
  // pulso del partido: goles, cambios, nota media y candidato a MVP
  // ---------- panel nuevo: gol en un toque, pestañas, barra del pulgar en el celular ----------
  // notas de los jugadores (panel nuevo): deslizador, color por nota, goles, MVP y sugerencia automática
  function rtColor(v) { return v == null ? 'var(--dim)' : v < 5 ? '#ff5d6c' : v < 6.5 ? '#f5b84a' : v < 8 ? '#9be15d' : '#c6ff1a'; }
  function rtWord(v) { return v == null ? 'Sin nota' : v < 4 ? 'Muy flojo' : v < 5.5 ? 'Flojo' : v < 6.5 ? 'Normal' : v < 7.5 ? 'Bien' : v < 8.5 ? 'Muy bien' : v < 9.5 ? 'Crack' : 'Leyenda'; }
  function ratingsMN(m, L, fin) {
    var R = (m.live && m.live.ratings) || {}, w = h('div', 'cg rt'), goals = {}, subIn = {};
    (L.ev || []).forEach(function (e) { if (e.k === 'goal' && e.player) goals[e.player] = (goals[e.player] || 0) + 1; if (e.k === 'sub' && e.in) subIn[e.in] = 1; });
    var hd = h('div', 'rt-h'), ht = h('div'); ht.appendChild(h('h4', null, 'Notas de los jugadores')); ht.appendChild(h('small', null, 'Desliza o usa − / +. Sin nota cuenta como 6. Toca ⭐ para elegir al MVP.')); hd.appendChild(ht);
    var acts = h('div', 'rt-acts'); acts.appendChild(btn('✨ Sugerir notas', function () { liveAct(m, function () { var l = ensureLive(m); l.ratings = l.ratings || {}; var won = (m.hs || 0) === (m.as || 0) ? null : (m.hs || 0) > (m.as || 0) ? 'h' : 'a';
        [['h', m.home], ['a', m.away]].forEach(function (sd) { ids(sd).forEach(function (pid) { if (l.ratings[pid] != null) return; var v = 6 + Math.min(3, (goals[pid] || 0) * 1.5) + (won ? (won === sd[0] ? 0.5 : -0.5) : 0); if (String(l.mvp) === String(pid)) v = Math.max(v, 8.5); l.ratings[pid] = Math.max(1, Math.min(10, Math.round(v * 2) / 2)); }); }); }, 'Notas sugeridas: ajústalas si quieres'); }, 'sm'));
    var anyR = Object.keys(R).length; if (anyR) acts.appendChild(btn('Borrar notas', function () { confirmBox('¿Borrar todas las notas?', 'Las notas de este partido vuelven a quedar vacías (cuentan como 6).', 'Borrar', function () { liveAct(m, function () { ensureLive(m).ratings = {}; }, 'Notas borradas'); }); }, 'sm d'));
    hd.appendChild(acts); w.appendChild(hd);
    function ids(sd) { var x = ((L.lineup && L.lineup[sd[0]]) || []).slice(); (L.ev || []).forEach(function (e) { if (e.k === 'sub' && e.side === sd[0] && e.in && x.indexOf(e.in) < 0) x.push(e.in); }); if (!x.length) x = squadOf(sd[1]).map(function (p) { return p.id; }); return x; }
    function set(pid, nv) { liveAct(m, function () { var l = ensureLive(m); l.ratings = l.ratings || {}; if (nv == null) delete l.ratings[pid]; else l.ratings[pid] = nv; }); }
    var grid = h('div', 'rt-g');
    [['h', m.home], ['a', m.away]].forEach(function (sd) { var col = h('div', 'rt-col'), tc = MAGNA.teamColor(sd[1]); col.style.setProperty('--tc', tc); var list = ids(sd).map(function (id) { return by(S().players, id); }).filter(Boolean);
      var avg = list.length ? list.reduce(function (a, p) { return a + (R[p.id] == null ? 6 : R[p.id]); }, 0) / list.length : null;
      var th = h('div', 'rt-th'); th.appendChild(M.crest(sd[1], MAGNA.teamName(sd[1]), 26)); th.appendChild(h('b', null, MAGNA.teamName(sd[1]))); var av = h('em', null, avg == null ? '—' : avg.toFixed(1).replace('.', ',')); av.style.color = rtColor(avg); av.title = 'Nota media del equipo'; th.appendChild(av); col.appendChild(th);
      if (!list.length) col.appendChild(h('p', 'hint', 'Sin jugadores registrados.'));
      list.forEach(function (p) { var v = R[p.id], c = h('div', 'rt-c' + (v == null ? ' empty' : '') + (String(L.mvp) === String(p.id) ? ' mvp' : '')); c.style.setProperty('--rc', rtColor(v));
        var top = h('div', 'rt-top'), avt = h('span', 'rt-av', p.name.slice(0, 2).toUpperCase()); top.appendChild(avt);
        var nm = h('div', 'rt-nm'); nm.appendChild(h('b', null, p.name)); var tags = h('span', 'rt-tags'); if (goals[p.id]) tags.appendChild(h('i', 'g', '⚽ ' + goals[p.id])); if (subIn[p.id]) tags.appendChild(h('i', null, '⇄ Entró')); var wd = h('i', 'w', rtWord(v)); tags.appendChild(wd); nm.appendChild(tags); top.appendChild(nm);
        var star = h('button', 'rt-star' + (String(L.mvp) === String(p.id) ? ' on' : ''), '★'); star.type = 'button'; star.title = String(L.mvp) === String(p.id) ? 'Quitar MVP' : 'Elegir MVP'; star.setAttribute('aria-label', star.title + ': ' + p.name);
        star.onclick = function () { var on = String(L.mvp) === String(p.id); liveAct(m, function () { ensureLive(m).mvp = on ? null : p.id; if (!on) MAGNA.addNews('mvp', 'MVP de ' + MAGNA.teamName(m.home) + ' vs ' + MAGNA.teamName(m.away) + ': ' + p.name + '.'); }, on ? 'MVP quitado' : '⭐ MVP: ' + p.name); }; top.appendChild(star);
        var val = h('strong', 'rt-v', v == null ? '—' : String(v).replace('.', ',')); top.appendChild(val); c.appendChild(top);
        var row = h('div', 'rt-row'), mi = h('button', 'rt-pm', '−'), pl = h('button', 'rt-pm', '+'), rg = h('input', 'rt-rg'); mi.type = pl.type = 'button'; mi.setAttribute('aria-label', 'Bajar nota de ' + p.name); pl.setAttribute('aria-label', 'Subir nota de ' + p.name);
        rg.type = 'range'; rg.min = 1; rg.max = 10; rg.step = 0.5; rg.value = v == null ? 6 : v; rg.setAttribute('aria-label', 'Nota de ' + p.name); rg.style.setProperty('--p', ((Number(rg.value) - 1) / 9 * 100) + '%');
        rg.oninput = function () { var x = Number(rg.value); val.textContent = String(x).replace('.', ','); wd.textContent = rtWord(x); c.style.setProperty('--rc', rtColor(x)); c.classList.remove('empty'); rg.style.setProperty('--p', ((x - 1) / 9 * 100) + '%'); };
        rg.onchange = function () { set(p.id, Number(rg.value)); };
        mi.onclick = function () { set(p.id, Math.max(1, (v == null ? 6 : v) - 0.5)); }; pl.onclick = function () { set(p.id, Math.min(10, (v == null ? 6 : v) + 0.5)); };
        row.appendChild(mi); row.appendChild(rg); row.appendChild(pl); c.appendChild(row); col.appendChild(c); });
      grid.appendChild(col); });
    w.appendChild(grid);
    return w;
  }
  function mnLayout(m, L, live, fin, con, wrap, tlw, tvg, vg, cgM) {
    var canGoal = live && L.phase !== 'HT';
    // gol en un toque: jugadores en cancha bajo cada equipo
    if (canGoal) [['h', m.home], ['a', m.away]].forEach(function (sd) { var t = con.querySelector('.sb .t-' + sd[0]); if (!t) return;
      var ids = onField(m, sd[0]); if (!ids.length) ids = squadOf(sd[1]).slice(0, 4).map(function (p) { return p.id; });
      var pad = h('div', 'lv-gp'); ids.slice(0, 5).forEach(function (pid) { var p = by(S().players, pid); if (!p) return; var b = h('button', 'lv-gpp'); b.type = 'button'; b.title = 'Gol de ' + p.name; b.appendChild(h('span', null, p.name.slice(0, 2).toUpperCase())); b.appendChild(h('em', null, p.name)); b.onclick = function () { quickGoal(m, sd[0], pid); }; pad.appendChild(b); });
      var nb = h('button', 'lv-gpp none'); nb.type = 'button'; nb.title = 'Gol sin goleador'; nb.appendChild(h('span', null, '?')); nb.appendChild(h('em', null, 'Luego')); nb.onclick = function () { quickGoal(m, sd[0], null); }; pad.appendChild(nb);
      var hd = h('small', 'lv-gph', 'Toca al goleador'); t.appendChild(hd); t.appendChild(pad); });
    if (vg && (live || fin)) { var nvg = ratingsMN(m, L, fin); if (vg.parentNode) vg.parentNode.removeChild(vg); vg = nvg; }
    // pestañas: lo secundario se agrupa
    var narN = con.querySelector('.lv-nar'), pulN = con.querySelector('.lv-pulse'), mob = window.matchMedia && matchMedia('(max-width: 1320px)').matches;
    var P = [];
    if (narN || cgM) P.push(['nar', live ? '🎙️ Narrar' : '🎮 Modo y sets', [narN, cgM]]);
    if (pulN) P.push(['pul', '📊 Pulso', [pulN]]);
    if (tvg) P.push(['tv', '📺 Transmisión', [tvg]]);
    if (vg) P.push(['val', '⭐ Notas', [vg]]);
    if (mob) P.push(['feed', '🕒 Minuto a minuto', [tlw]]);
    P = P.filter(function (x) { return x[2].some(Boolean); });
    var key = fin ? 'fin' : live ? 'live' : 'pre', def = fin ? (vg ? 'val' : 'feed') : live ? 'nar' : 'nar', cur = LTAB[key] && P.some(function (x) { return x[0] === LTAB[key]; }) ? LTAB[key] : (P.some(function (x) { return x[0] === def; }) ? def : (P[0] || [])[0]);
    if (P.length) { var tabs = h('div', 'lv-tabs'), panes = h('div', 'lv-panes'); tabs.setAttribute('role', 'tablist');
      P.forEach(function (x) { var b = h('button', x[0] === cur ? 'on' : null, x[1]); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', x[0] === cur ? 'true' : 'false');
        var pn = h('div', 'lv-pane'); pn.hidden = x[0] !== cur; x[2].forEach(function (n) { if (n) pn.appendChild(n); }); panes.appendChild(pn);
        b.onclick = function () { LTAB[key] = x[0]; [].forEach.call(tabs.children, function (y) { y.classList.toggle('on', y === b); y.setAttribute('aria-selected', y === b ? 'true' : 'false'); }); [].forEach.call(panes.children, function (y) { y.hidden = y !== pn; }); }; tabs.appendChild(b); });
      con.appendChild(tabs); con.appendChild(panes); setTimeout(function () { var o = tabs.querySelector('.on'); if (o && o.offsetLeft + o.offsetWidth > tabs.clientWidth) tabs.scrollLeft = o.offsetLeft - 8; }, 0); }
    if (!mob) { var sdc = h('div', 'lv-side'); tlw.classList.add('lv-feed'); sdc.appendChild(tlw); wrap.appendChild(sdc); wrap.classList.add('lv3'); } else tlw.classList.add('lv-feed');
    // celular: marcador fijo arriba y barra del pulgar abajo
    if (live) { var mini = h('div', 'lv-mini'); mini.style.setProperty('--hc', MAGNA.teamColor(m.home)); mini.style.setProperty('--ac', MAGNA.teamColor(m.away));
      mini.appendChild(h('b', null, MAGNA.teamName(m.home))); mini.appendChild(h('strong', null, (m.hs || 0) + '–' + (m.as || 0))); mini.appendChild(h('b', null, MAGNA.teamName(m.away)));
      var mc = h('em', null, MAGNA.liveClock(m)); mini.appendChild(mc); wrap.appendChild(mini);
      var it = setInterval(function () { if (!document.body.contains(mc)) return clearInterval(it); mc.textContent = MAGNA.liveClock(m); }, 1000);
      var th = h('div', 'lv-thumb'); th.style.setProperty('--hc', MAGNA.teamColor(m.home)); th.style.setProperty('--ac', MAGNA.teamColor(m.away));
      [['h', m.home], ['a', m.away]].forEach(function (sd) { var b = h('button', 'lv-tg lv-tg-' + sd[0]); b.type = 'button'; b.disabled = !canGoal; b.appendChild(h('span', null, '⚽')); b.appendChild(h('b', null, MAGNA.teamName(sd[1]))); b.onclick = function () { goalDlg(m, sd[0]); }; th.appendChild(b); });
      var sb2 = h('button', 'lv-ts'); sb2.type = 'button'; sb2.title = 'Sustitución'; sb2.setAttribute('aria-label', 'Sustitución'); sb2.textContent = '⇄'; sb2.onclick = function () { subDlg(m); }; th.appendChild(sb2);
      var ub = h('button', 'lv-ts'); ub.type = 'button'; ub.title = 'Deshacer'; ub.setAttribute('aria-label', 'Deshacer'); ub.textContent = '↶'; ub.disabled = !($.UNDO[m.id] && $.UNDO[m.id].length); ub.onclick = function () { var x = [].filter.call(con.querySelectorAll('.cb'), function (y) { return /Deshacer/.test(y.textContent); })[0]; if (x) x.click(); }; th.appendChild(ub);
      wrap.appendChild(th); }
  }
  function pulse(m) {
    var L = m.live || {}, R = L.ratings || {}, w = h('div', 'lv-pulse'), st = {};
    ['h', 'a'].forEach(function (sd) { var ids = onField(m, sd), rs = ids.map(function (id) { return R[id]; }).filter(function (v) { return v != null; });
      st[sd] = { g: sd === 'h' ? (m.hs || 0) : (m.as || 0), c: (L.ev || []).filter(function (e) { return e.k === 'sub' && e.side === sd; }).length, n: rs.length ? rs.reduce(function (a, b) { return a + b; }, 0) / rs.length : null }; });
    var sc = function (x) { return x.g * 2 + (x.n || 6); }, ph = Math.round(sc(st.h) / (sc(st.h) + sc(st.a)) * 100);
    var hd = h('div', 'lp-h'); hd.appendChild(h('h4', null, '📈 Pulso del partido')); var best = null; Object.keys(R).forEach(function (id) { if (best == null || R[id] > R[best]) best = id; });
    if (best != null && MAGNA.playerName(best)) hd.appendChild(h('span', 'lp-mvp', '⭐ Candidato a MVP: ' + MAGNA.playerName(best) + ' (' + String(R[best]).replace('.', ',') + ')')); w.appendChild(hd);
    var bar = h('div', 'lp-bar'); bar.style.setProperty('--p', ph + '%'); bar.appendChild(h('span', null, ph + '%')); bar.appendChild(h('i')); bar.appendChild(h('span', null, (100 - ph) + '%')); w.appendChild(bar);
    var g = h('div', 'lp-g'); [['Goles', 'g'], ['Cambios', 'c'], ['Nota media', 'n']].forEach(function (x) { var r = h('div', 'lp-r'), f = function (v) { return v == null ? '—' : x[1] === 'n' ? (Math.round(v * 10) / 10).toString().replace('.', ',') : String(v); }; r.appendChild(h('b', null, f(st.h[x[1]]))); r.appendChild(h('small', null, x[0])); r.appendChild(h('b', null, f(st.a[x[1]]))); g.appendChild(r); }); w.appendChild(g);
    return w;
  }
  // narración rápida: frases que aparecen en el minuto a minuto del sitio
  var NSIDE = 'h';
  function narr(m) {
    var w = h('div', 'cg lv-nar'); w.appendChild(h('h4', null, '🎙️ Narración rápida'));
    var sg = h('div', 'nr-sd'); [['h', MAGNA.teamName(m.home)], ['x', 'General'], ['a', MAGNA.teamName(m.away)]].forEach(function (x) { var b = h('button', NSIDE === x[0] ? 'on' : null, x[1]); b.type = 'button'; if (x[0] !== 'x') b.style.setProperty('--tc', MAGNA.teamColor(x[0] === 'a' ? m.away : m.home)); b.onclick = function () { NSIDE = x[0]; sg.querySelectorAll('button').forEach(function (y) { y.classList.toggle('on', y === b); }); }; sg.appendChild(b); }); w.appendChild(sg);
    function post(t) { t = String(t || '').replace(/[<>]/g, '').trim().slice(0, 120); if (!t) return toast('Escribe algo para narrar.', true); var tn = NSIDE === 'x' ? '' : MAGNA.teamName(NSIDE === 'a' ? m.away : m.home);
      liveAct(m, function () { var e = { k: 'note', text: t + (tn ? ' · ' + tn : '') }; if (NSIDE !== 'x') e.side = NSIDE; addEv(m, e); }, '💬 Publicado en el minuto a minuto'); }
    var ch = h('div', 'nr-ch'); ['🔥 ¡Casi gol!', '🧤 ¡Atajadón!', '💥 ¡Qué jugada!', '⚡ ¡Contraataque!', '😱 ¡Polémica!', '🛡️ ¡Defensa de muro!', '📣 ¡La afición enloquece!', '⏱️ ¡Último minuto!'].forEach(function (t) { var b = h('button', null, t); b.type = 'button'; b.onclick = function () { post(t); }; ch.appendChild(b); }); w.appendChild(ch);
    var f = h('form', 'nr-f'), i = h('input', 'in'); i.maxLength = 120; i.placeholder = 'Escribe tu propia narración…'; f.appendChild(i); var sb2 = h('button', 'b o', 'Publicar'); sb2.type = 'submit'; f.appendChild(sb2); f.onsubmit = function (e) { e.preventDefault(); post(i.value); }; w.appendChild(f);
    return w;
  }

  // ===================== CONSOLA DE STREAMING =====================
  var SX = { dur: 15, sec: 'escenas' };
  var SCENES = [
    ['Antes del partido', [['pt', '🏟️', 'Portada'], ['cd', '⏱️', 'Cuenta regresiva'], ['h', '🟣', 'Así llega el local'], ['a', '🟠', 'Así llega el visitante'], ['al', '⚽', 'Alineaciones'], ['hh', '⚔️', 'Cara a cara'], ['st', '🗺️', 'Sets del partido']]],
    ['Torneo', [['tb', '📊', 'Tabla'], ['cl', '✅', '¿Quién pasa?'], ['cu', '🏆', 'Cuadro'], ['gt', '🥇', 'Líderes'], ['js', '⭐', 'Jugadores a seguir'], ['ew', '🧩', 'Equipo de la semana'], ['pr', '🔮', 'Predicción del público']]],
    ['Comerciales', [['bt', '📈', 'Así van las apuestas'], ['ad', '🎰', 'Apuesta tus Bits'], ['td', '📅', 'Hoy juegan'], ['rd', '📲', 'Síguenos']]],
    ['Final', [['fe', '🏁', 'Final del encuentro'], ['mvp', '👑', 'MVP'], ['rj', '📋', 'Resultados de la jornada'], ['nx', '➡️', 'Próximos partidos'], ['cr', '🎬', 'Créditos']]]];
  var SNAME = { kz: 'Fase de liga', kn: 'Copa · qué necesita cada uno', kc: 'Camino al título', ke: 'Así llegó cada uno', kh: 'Cara a cara en la copa', kp: 'Campeones anteriores' }; SCENES.forEach(function (g) { g[1].forEach(function (x) { SNAME[x[0]] = x[2]; }); });
  function sxCss() { if (document.getElementById('sx-css')) return; var st = document.createElement('style'); st.id = 'sx-css'; st.textContent = [
    '.sx{--ink:#0c0716;--pan:#1a1030;--pan2:#231543;--ln:rgba(255,255,255,.09);--lime:#c6ff1a;--pur:#8b5cf6;--red:#ff3b5c;color:#f2eefc;font-family:Archivo,system-ui,sans-serif}',
    '.sx-top{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:14px 16px;background:linear-gradient(110deg,#6d3fe0,#3b1a8f);border-bottom:4px solid var(--lime);box-shadow:0 6px 0 var(--ink)}',
    '.sx-top h2{margin:0 auto 0 0;font:italic 400 26px/1 "Archivo Black",sans-serif;text-transform:uppercase;color:#fff}.sx-top h2 span{color:var(--lime)}',
    '.sx-top select{min-width:240px;padding:9px 10px;background:var(--ink);color:#fff;border:2px solid rgba(255,255,255,.2);font:700 14px Archivo,sans-serif}',
    '.sx-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;background:var(--ink);font:700 11px "Space Mono",monospace;letter-spacing:.1em;text-transform:uppercase}.sx-chip.lv{background:var(--red);color:#fff}.sx-chip.lv:before{content:"";width:7px;height:7px;border-radius:50%;background:#fff;animation:sxP 1.2s infinite}@keyframes sxP{50%{opacity:.25}}',
    '.sx-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:16px;margin-top:16px}@media(max-width:980px){.sx-grid{grid-template-columns:1fr}}',
    '.sx-card{background:var(--pan);border:1px solid var(--ln);box-shadow:5px 5px 0 var(--ink);padding:14px}',
    '.sx-card>h3{display:flex;align-items:center;gap:8px;margin:0 0 12px;font:400 17px "Archivo Black",sans-serif;text-transform:uppercase}.sx-card>h3 small{margin-left:auto;font:700 10px "Space Mono",monospace;letter-spacing:.1em;color:#b9aee0}',
    '.sx-mon{position:relative;aspect-ratio:16/9;overflow:hidden;background:repeating-linear-gradient(45deg,#14301f 0 14px,#163521 14px 28px);border:3px solid var(--ink)}.sx-mon iframe{position:absolute;left:0;top:0;width:1920px;height:1080px;border:0;transform-origin:0 0;pointer-events:none}',
    '.sx-mon .lab{position:absolute;left:8px;top:8px;z-index:2;padding:4px 8px;background:var(--red);font:700 10px "Space Mono",monospace;letter-spacing:.12em;text-transform:uppercase}',
    '.sx-now{display:flex;align-items:center;gap:10px;margin-top:10px;padding:10px 12px;background:var(--ink);border-left:5px solid var(--lime)}.sx-now small{font:700 10px "Space Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#b9aee0}.sx-now b{font:400 16px "Archivo Black",sans-serif;text-transform:uppercase}.sx-now .tm{margin-left:auto;font:700 12px "Space Mono",monospace;color:var(--lime)}',
    '.sx-big{display:grid;grid-template-columns:1.4fr 1fr;gap:10px;margin-top:10px}',
    '.sx-b{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:10px 12px;border:0;cursor:pointer;font:400 14px "Archivo Black",sans-serif;text-transform:uppercase;color:var(--ink);background:var(--lime);box-shadow:4px 4px 0 var(--ink);transition:transform .08s}.sx-b:active{transform:translate(3px,3px);box-shadow:1px 1px 0 var(--ink)}',
    '.sx-b.alt{background:#fff}.sx-b.dk{background:var(--pan2);color:#fff;border:1px solid var(--ln)}.sx-b.red{background:var(--red);color:#fff}.sx-b.on{outline:3px solid #fff;outline-offset:2px}.sx-b:disabled{opacity:.4;cursor:default}',
    '.sx-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}.sx-tabs button{padding:9px 12px;border:0;background:var(--ink);color:#fff;font:700 11px "Space Mono",monospace;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}.sx-tabs button.on{background:var(--lime);color:var(--ink)}',
    '.sx-g h4{margin:14px 0 8px;font:700 11px "Space Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--lime)}.sx-g h4:first-child{margin-top:0}',
    '.sx-sc{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}',
    '.sx-s{position:relative;display:flex;align-items:center;gap:8px;min-height:52px;padding:8px 10px;text-align:left;border:1px solid var(--ln);background:var(--pan2);color:#fff;cursor:pointer;font:800 13px Archivo,sans-serif;box-shadow:3px 3px 0 var(--ink);transition:transform .08s,background .15s}.sx-s:hover{background:#2f1c5a}.sx-s:active{transform:translate(2px,2px)}',
    '.sx-s i{font-style:normal;font-size:20px}.sx-s.on{background:var(--lime);color:var(--ink)}.sx-s.on:after{content:"AL AIRE";position:absolute;right:4px;top:-8px;padding:2px 5px;background:var(--red);color:#fff;font:700 9px "Space Mono",monospace}',
    '.sx-dur{display:flex;align-items:center;gap:6px;margin-bottom:10px;font:700 11px "Space Mono",monospace;text-transform:uppercase;color:#b9aee0}.sx-dur button{padding:6px 10px;border:0;background:var(--ink);color:#fff;font:inherit;cursor:pointer}.sx-dur button.on{background:#fff;color:var(--ink)}',
    '.sx-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.sx-row+.sx-row{margin-top:8px}.sx-in{flex:1 1 220px;min-width:0;padding:10px;background:var(--ink);color:#fff;border:2px solid rgba(255,255,255,.15);font:600 14px Archivo,sans-serif}.sx-in:focus{border-color:var(--lime);outline:0}',
    '.sx-pre{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.sx-pre button{padding:6px 9px;border:1px dashed rgba(255,255,255,.25);background:transparent;color:#d9d0f5;font:600 12px Archivo,sans-serif;cursor:pointer}.sx-pre button:hover{border-color:var(--lime);color:var(--lime)}',
    '.sx-fx{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}',
    '.sx-set{display:flex;align-items:center;gap:10px;padding:10px;background:var(--pan2);border-left:5px solid var(--mc,#8b5cf6)}.sx-set+.sx-set{margin-top:8px}.sx-set b{font:400 15px "Archivo Black",sans-serif;text-transform:uppercase}.sx-set small{display:block;font:700 10px "Space Mono",monospace;color:#b9aee0;text-transform:uppercase}.sx-set .sp{margin-left:auto;display:flex;gap:6px}',
    '.sx-hint{margin:8px 0 0;font-size:12px;color:#b9aee0;line-height:1.45}',
    '.sx-link{display:flex;gap:6px;align-items:center}.sx-link+.sx-link{margin-top:8px}.sx-link span{flex:none;width:150px;font:700 11px "Space Mono",monospace;text-transform:uppercase;color:#b9aee0}',
    '.sx-empty{padding:30px;text-align:center;border:2px dashed rgba(255,255,255,.2);font:700 13px "Space Mono",monospace;text-transform:uppercase;color:#b9aee0}'].join(''); document.head.appendChild(st); }
  function sxBtn(txt, fn, cls) { var b = h('button', 'sx-b ' + (cls || ''), txt); b.type = 'button'; b.onclick = fn; return b; }
  function streamV(b) { sxCss(); b.innerHTML = ''; var all = S().matches.filter(function (m) { return m.status === 'live' || m.status === 'scheduled' || (m.status === 'finished' && m.live); }).sort(function (a, c) { return (c.status === 'live') - (a.status === 'live') || String(a.at || '9').localeCompare(String(c.at || '9')); });
    var root = h('div', 'sx'); b.appendChild(root);
    if (!all.length) { root.appendChild(h('div', 'sx-empty', 'No hay partidos programados ni en vivo. Programa uno en «Partidos».')); return; }
    var m = by(S().matches, $.SXM) || all.filter(function (x) { return x.status === 'live'; })[0] || all[0]; $.SXM = m.id;
    var top = h('div', 'sx-top'), t = h('h2'); t.innerHTML = '🎬 Consola de <span>streaming</span>'; top.appendChild(t);
    var sel = h('select'); all.slice(0, 30).forEach(function (x) { var o = h('option', null, (x.status === 'live' ? '● ' : '') + MAGNA.teamName(x.home) + ' vs ' + MAGNA.teamName(x.away) + ' · ' + (x.status === 'live' ? 'En vivo' : x.status === 'finished' ? 'Terminado' : fdate(x.at))); o.value = x.id; if (x.id === m.id) o.selected = true; sel.appendChild(o); }); sel.onchange = function () { $.SXM = Number(sel.value); streamV(b); }; top.appendChild(sel);
    top.appendChild(h('span', 'sx-chip' + (m.status === 'live' ? ' lv' : ''), m.status === 'live' ? 'En vivo' : m.status === 'finished' ? 'Terminado' : 'Programado')); if (sxVwOff) { sxVwOff(); sxVwOff = null; } if (m.status === 'live' && window.MAGNA_VIEW) { var vc = h('span', 'sx-chip', '👁 0 viendo'); vc.title = 'Personas viendo este partido en la página ahora mismo'; top.appendChild(vc); sxVwOff = MAGNA_VIEW.watch(m.id, function (n) { vc.textContent = '👁 ' + MAGNA_VIEW.fmt(n) + ' viendo'; }); } root.appendChild(top);
    var grid = h('div', 'sx-grid'), left = h('div'), right = h('div'); grid.appendChild(left); grid.appendChild(right); root.appendChild(grid);
    // ---- monitor
    var mc = h('div', 'sx-card'), mh = h('h3', null, '📺 Lo que ve el público'); mh.appendChild(h('small', null, 'Vista previa de OBS')); mc.appendChild(mh);
    var mon = h('div', 'sx-mon'), ifr = h('iframe'); ifr.title = 'Vista previa del marcador'; ifr.src = 'overlay.html?m=' + m.id + '&anuncios=no'; mon.appendChild(h('span', 'lab', '● Programa')); mon.appendChild(ifr); mc.appendChild(mon);
    function fit() { if (mon.isConnected) ifr.style.transform = 'scale(' + mon.clientWidth / 1920 + ')'; } setTimeout(fit, 30); addEventListener('resize', fit);
    var now = h('div', 'sx-now'); mc.appendChild(now);
    var big = h('div', 'sx-big'); mc.appendChild(big); left.appendChild(mc);
    function sync() { var cp = JSON.parse(JSON.stringify(m)), bc = S().broadcast ? JSON.parse(JSON.stringify(S().broadcast)) : null; try { ifr.contentWindow.postMessage({ magnaSync: cp, bc: bc }, '*'); } catch (e) {} }
    function act(fn, msg) { var L = ensureLive(m); fn(L); MAGNA.save(); if (msg) toast(msg); paint(); sync(); }
    // ---- secciones
    var sc = h('div', 'sx-card'), tabs = h('div', 'sx-tabs'), body = h('div', 'sx-g'); sc.appendChild(tabs); sc.appendChild(body); right.appendChild(sc);
    var SECS = [['escenas', '🎞️ Escenas'], ['efectos', '✨ Efectos'], ['casters', '🎙️ Casters y mensajes'], ['draft', '🎯 Draft'], ['obs', '🔗 OBS y redes']];
    function nowTxt() { var L = m.live || {}, SCn = L.scene || {}; if (L.pause) return ['Pausa técnica', 'hasta que la quites']; if (L.draft) return ['Draft · Set ' + L.draft, 'hasta que lo ocultes'];
      if (SCn.v && (!SCn.dur || Date.now() - SCn.at < SCn.dur * 1000)) return [SNAME[SCn.v] || SCn.v, SCn.dur ? Math.max(0, Math.ceil(SCn.dur - (Date.now() - SCn.at) / 1000)) + ' s' : 'fija'];
      return [m.status === 'live' && (L.phase === '1T' || L.phase === '2T') ? 'Partido en juego (marcador)' : 'Rotación automática', 'automático']; }
    function paint() { var L = m.live || {}, n = nowTxt(); now.innerHTML = ''; now.appendChild(h('small', null, 'Al aire')); now.appendChild(h('b', null, n[0])); now.appendChild(h('span', 'tm', n[1]));
      big.innerHTML = ''; var back = sxBtn('◀ Volver al juego', function () { act(function (L) { L.scene = null; L.pause = false; L.draft = 0; }, 'Vuelve el juego'); }, ''); big.appendChild(back);
      big.appendChild(sxBtn(L.pause ? '▶ Quitar pausa' : '⏸ Pausa técnica', function () { act(function (L) { L.pause = !L.pause; }, L.pause ? 'Seguimos' : 'Pausa técnica al aire'); }, L.pause ? 'red on' : 'alt'));
      tabs.innerHTML = ''; SECS.forEach(function (x) { var tb = h('button', SX.sec === x[0] ? 'on' : '', x[1]); tb.type = 'button'; tb.onclick = function () { SX.sec = x[0]; paint(); }; tabs.appendChild(tb); });
      body.innerHTML = ''; ({ escenas: secScenes, efectos: secFx, casters: secCast, draft: secDraft, obs: secObs })[SX.sec](L); }
    function secScenes(L) { var d = h('div', 'sx-dur'); d.appendChild(document.createTextNode('Duración:')); [[10, '10 s'], [15, '15 s'], [30, '30 s'], [0, 'Fija']].forEach(function (x) { var bt = h('button', SX.dur === x[0] ? 'on' : '', x[1]); bt.type = 'button'; bt.onclick = function () { SX.dur = x[0]; paint(); }; d.appendChild(bt); }); body.appendChild(d);
      var cur = (L.scene || {}).v, live = L.scene && (!L.scene.dur || Date.now() - L.scene.at < L.scene.dur * 1000);
      var cc = MAGNA.compOf && m.type === 'tournament' ? MAGNA.compOf(m) : null, cn = cc ? cc.name || '' : '', ck = !cc ? null : (cc.format === 'champions' || /champions/i.test(cn)) ? 'ch' : /omega/i.test(cn) ? 'om' : /(super|star)\s*nova/i.test(cn) ? 'nv' : null;
      var CG = ck ? [[ck === 'ch' ? '⭐ Champions' : ck === 'om' ? '🔥 OmegaCup' : '✨ Supernova', [ck === 'ch' ? ['kz', '📊', 'Fase de liga'] : null, ['kn', ck === 'om' ? '➕' : ck === 'nv' ? '💥' : '🎯', ck === 'om' ? 'Marcador global' : ck === 'nv' ? 'Todo o nada' : 'Qué necesita cada uno'], ['kc', '🛤️', ck === 'om' ? 'Camino al trono' : ck === 'nv' ? 'Camino a la estrella' : 'Camino a la final'], ['ke', '📈', 'Así llegó cada uno'], ['kh', '⚔️', 'Cara a cara en la copa'], ['kp', '🏆', 'Campeones anteriores']].filter(Boolean)]] : [];
      CG.concat(SCENES).forEach(function (g) { body.appendChild(h('h4', null, g[0])); var gr = h('div', 'sx-sc'); g[1].forEach(function (x) { var bt = h('button', 'sx-s' + (live && cur === x[0] ? ' on' : '')); bt.type = 'button'; bt.appendChild(h('i', null, x[1])); bt.appendChild(document.createTextNode(x[2])); bt.onclick = function () { act(function (L) { L.scene = { v: x[0], at: Date.now(), dur: SX.dur }; L.pause = false; L.draft = 0; }, x[2] + ' al aire'); }; gr.appendChild(bt); }); body.appendChild(gr); });
      body.appendChild(h('p', 'sx-hint', 'Toca una escena y sale al instante en OBS. Con duración, vuelve sola al juego; con «Fija» se queda hasta que toques «Volver al juego». Si no tocas nada, antes del partido, en el entretiempo y al final las pantallas rotan solas.')); }
    function secFx(L) { body.appendChild(h('h4', null, 'Transiciones')); var g1 = h('div', 'sx-fx');
      [['magna', '✦ MAGNA ARENA', ''], ['omega', '🔥 Omega Cup', 'dk'], ['champions', '★ Champions', 'dk'], ['supernova', '✨ Supernova', 'dk']].forEach(function (x) { g1.appendChild(sxBtn(x[1], function () { act(function (L) { L.fx = { k: x[0], at: Date.now() }; }, 'Transición lanzada'); }, x[2])); }); body.appendChild(g1);
      body.appendChild(h('h4', null, 'Pantallas de jugada')); var g2 = h('div', 'sx-fx');
      g2.appendChild(sxBtn('⚽ Gol ' + MAGNA.teamName(m.home), function () { act(function (L) { L.fx = { k: 'gol', side: 'h', at: Date.now() }; }, 'Pantalla de gol'); }, 'alt'));
      g2.appendChild(sxBtn('⚽ Gol ' + MAGNA.teamName(m.away), function () { act(function (L) { L.fx = { k: 'gol', side: 'a', at: Date.now() }; }, 'Pantalla de gol'); }, 'alt'));
      g2.appendChild(sxBtn('🗺️ Presentar siguiente set', function () { act(function (L) { L.fx = { k: 'setstart', at: Date.now() }; }, 'Presentación del set'); }, 'dk'));
      g2.appendChild(sxBtn('🏆 Fin del último set', function () { act(function (L) { L.fx = { k: 'set', at: Date.now() }; }, 'Fin del set'); }, 'dk')); body.appendChild(g2);
      body.appendChild(h('p', 'sx-hint', 'Estas pantallas salen solas cuando registras goles y sets en «En vivo». Aquí puedes repetirlas cuando quieras, por ejemplo después de una repetición.')); }
    function secCast(L) { body.appendChild(h('h4', null, '🎙️ Casters')); var r1 = h('div', 'sx-row'), ci = h('input', 'sx-in'); ci.placeholder = 'Ej: Juan y Ana'; ci.maxLength = 60; ci.value = (L.cast && L.cast.names) || ''; r1.appendChild(ci);
      r1.appendChild(sxBtn('Presentar casters', function () { var v = ci.value.trim(); if (!v) return toast('Escribe los nombres de los casters.', true); act(function (L) { L.cast = { names: v.slice(0, 60), at: Date.now() }; }, 'Casters al aire'); })); body.appendChild(r1);
      body.appendChild(h('p', 'sx-hint', 'Sale «Hoy narran» a pantalla completa durante 12 segundos. Separa los nombres con «y», coma o «/».'));
      body.appendChild(h('h4', null, '💬 Mensaje en pantalla')); var M = L.msg || {}, r2 = h('div', 'sx-row'), ki = h('select', 'sx-in'); ki.style.flex = '0 0 180px'; ['💬 Mensaje', '❓ Pregunta del chat', '📢 Aviso'].forEach(function (k) { var o = h('option', null, k); o.value = k; if (M.k === k) o.selected = true; ki.appendChild(o); }); r2.appendChild(ki);
      var mi = h('input', 'sx-in'); mi.placeholder = 'Texto que sale abajo en la transmisión'; mi.maxLength = 120; mi.value = M.t || ''; r2.appendChild(mi); body.appendChild(r2);
      var r3 = h('div', 'sx-row'); r3.appendChild(sxBtn('Mostrar mensaje', function () { var v = mi.value.trim(); if (!v) return toast('Escribe el mensaje.', true); act(function (L) { L.msg = { k: ki.value, t: v.slice(0, 120), on: true, at: Date.now() }; }, 'Mensaje al aire'); }));
      if (M.on) r3.appendChild(sxBtn('Quitar mensaje', function () { act(function (L) { if (L.msg) L.msg.on = false; }, 'Mensaje quitado'); }, 'red')); body.appendChild(r3);
      var pr = h('div', 'sx-pre'); ['¡Bienvenidos a Magna Arena!', '¿Quién crees que gana? Escríbelo en el chat', 'Apuesta tus Bits en la página', 'Síguenos en nuestras redes', 'Volvemos en un momento'].forEach(function (t2) { var bt = h('button', null, t2); bt.type = 'button'; bt.onclick = function () { mi.value = t2; mi.focus(); }; pr.appendChild(bt); }); body.appendChild(pr); }
    function secDraft(L) { var sets = m.sets || []; if (!sets.length) { body.appendChild(h('div', 'sx-empty', 'Este partido no tiene sets. Agrégalos en «En vivo» con el botón de sets.')); return; }
      sets.forEach(function (z, i) { var r = h('div', 'sx-set'); r.style.setProperty('--mc', (MAGNA.MODE_COLOR || {})[z.mode] || '#8b5cf6'); var tx = h('div'); tx.appendChild(h('b', null, 'Set ' + (i + 1) + ' · ' + (z.mode || 'Modo por definir'))); var dft = z.draft && ['h', 'a'].some(function (k) { return ((z.draft.picks || {})[k] || []).some(Boolean); }); tx.appendChild(h('small', null, (z.map || 'Mapa por definir') + (z.w ? ' · ya jugado' : '') + (dft ? ' · draft guardado' : ''))); r.appendChild(tx);
        var sp = h('div', 'sp'), on = L.draft === i + 1; sp.appendChild(sxBtn('Editar', function () { draftDlg(m, i); }, 'dk'));
        sp.appendChild(sxBtn(on ? 'Ocultar' : 'Mostrar en OBS', function () { act(function (L) { L.draft = on ? 0 : i + 1; if (!on) { L.scene = null; L.pause = false; } }, on ? 'Draft oculto' : 'Draft al aire'); }, on ? 'red' : '')); r.appendChild(sp); body.appendChild(r); });
      body.appendChild(h('p', 'sx-hint', '1) Toca «Mostrar en OBS» del set que van a jugar. 2) Toca «Editar» y escribe cada bloqueo y elección a medida que los hacen: la pantalla se actualiza sola. 3) Al terminar, «Ocultar» o «Volver al juego».')); }
    function secObs() { var base = location.origin + location.pathname.replace(/[^/]*$/, ''); body.appendChild(h('h4', null, 'Fuentes de navegador para OBS (1920 × 1080)'));
      [['Marcador de este partido', 'overlay.html?m=' + m.id], ['Marcador automático', 'overlay.html'], ['Mascota animada', 'mascota.html']].forEach(function (x) { var r = h('div', 'sx-link'); r.appendChild(h('span', null, x[0])); var i2 = h('input', 'sx-in'); i2.readOnly = true; i2.value = base + x[1]; r.appendChild(i2); r.appendChild(sxBtn('Copiar', function () { i2.select(); try { navigator.clipboard.writeText(i2.value).then(function () { toast('Enlace copiado'); }, function () { document.execCommand('copy'); toast('Enlace copiado'); }); } catch (e) { document.execCommand('copy'); toast('Enlace copiado'); } }, 'alt')); body.appendChild(r); });
      body.appendChild(h('p', 'sx-hint', 'Usa el «Marcador automático» si solo transmites un partido a la vez: sigue solo al partido en vivo. Opciones al final del enlace: &pos=tl, tr o br para mover el marcador · &tam=mini para hacerlo más pequeño.'));
      body.appendChild(h('h4', null, 'Redes y créditos')); var r5 = h('div', 'sx-row'); r5.appendChild(sxBtn('🌐 Editar redes y organización', function () { netDlg(m); }, 'dk')); body.appendChild(r5); }
    paint(); clearInterval($.SXT); $.SXT = setInterval(function () { if (!root.isConnected) { clearInterval($.SXT); return; } var n = nowTxt(); var tm = now.querySelector('.tm'); if (tm) tm.textContent = n[1]; }, 1000);
    addEventListener('magna:update', function onU() { if (!root.isConnected) { removeEventListener('magna:update', onU); return; } var nm2 = by(S().matches, m.id); if (nm2) m = nm2; if (!document.querySelector('.ov')) paint(); }); }
  return { liveV: liveV, streamV: streamV };
});
