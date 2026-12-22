'use strict';
// Panel de fases del mercado (administración): ver la línea de tiempo, pasar a la siguiente fase,
// volver a la anterior y extender la fase actual. Se engancha al módulo «econ» sin tocarlo.
(function () {
  var NAMES = ['Registro', 'Ofertas', 'Negociaciones', 'Decisión', 'Finalización'];
  var ICONS = ['📋', '🎟️', '💬', '✅', '🏁'];
  var HRS = [16, 18, 12, 16];            // duración estándar de las fases 1 a 4
  var K = ['t2', 't3', 't4', 't5'];      // la fase i (1 a 4) termina en K[i-1]
  var SUB = [
    'Los coaches inscriben a los jugadores que quieren vender.',
    'Cada equipo usa sus 5 tickets para pedir negociar con un jugador.',
    'El jugador chatea con los equipos que le enviaron ticket.',
    'Cada jugador elige su equipo o se queda donde está.',
    'Se ejecutan los traspasos y se publica el resumen.'
  ];
  var stats = null, statsAt = 0, statsBusy = false;

  function utc(ms) { return new Date(ms).toISOString().slice(0, 19).replace('T', ' '); }
  function tms(s) { return s ? Date.parse(String(s).replace(' ', 'T') + 'Z') : NaN; }
  function leftTxt(ms) { var s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60); return (d ? d + ' d ' : '') + (d || hh ? hh + ' h ' : '') + mm + ' min'; }

  function install(A) {
    var h = A.h, S = A.S, btn = A.btn, confirmBox = A.confirmBox, commit = A.commit, fdate = A.fdate, toast = A.toast;

    function market() { return Object.assign({}, S().market || {}); }
    // recalcula los fines de fase desde la fase i (índice 0 = fase 1) a partir de startMs
    function cascade(m, i, startMs) { var t = startMs; for (var j = i; j < 4; j++) { t += HRS[j] * 3600e3; m[K[j]] = utc(t); } m.opens = m.t5; }
    function fixCloses(m) { if (m.closes && tms(m.closes) <= tms(m.t5) + 3600e3) m.closes = utc(tms(m.t5) + 24 * 3600e3); }
    function save(m, msg, tick) {
      S().market = m; commit(msg);
      if (!tick) return;
      Promise.resolve(MAGNA.cloud && MAGNA.cloud.flush && MAGNA.cloud.flush()).then(function () { return new Promise(function (ok) { setTimeout(ok, 900); }); })
        .then(function () { return window.MAGNA_SB(); }).then(function (c) { return c.rpc('market_tick'); })
        .then(function (r) { if (r && r.error) throw r.error; return MAGNA.cloud && MAGNA.cloud.pull ? MAGNA.cloud.pull() : null; })
        .then(function () { stats = null; A.render(); }, function (e) { toast((e && e.message) || 'No se pudo avisar a los jugadores', true); });
    }
    function next(ms) { var N = ms.phase, m = market();
      var body = N === 4 ? 'Se cierra la decisión y se ejecutan los traspasos de una vez: los jugadores que no hayan elegido se quedan donde están. Esto no se puede deshacer.' : 'Empieza ya la fase ' + (N + 1) + ' (' + NAMES[N] + ') y se avisa a los participantes. Las fases siguientes recuperan su duración normal.';
      confirmBox('¿Pasar a la fase ' + (N + 1) + ': ' + NAMES[N] + '?', body, 'Pasar de fase', function () {
        var now = Date.now(); m[K[N - 1]] = utc(now); cascade(m, N, now); m.ph = N; fixCloses(m); save(m, 'Mercado: pasó a la fase ' + (N + 1) + ' (' + NAMES[N] + ')', true); }); }
    function back(ms) { var N = ms.phase, m = market();
      confirmBox('¿Volver a la fase ' + (N - 1) + ': ' + NAMES[N - 2] + '?', 'Se reabre esa fase con su tiempo completo (' + HRS[N - 2] + ' h). Lo ya enviado (tickets, mensajes y elecciones) se conserva.', 'Volver', function () {
        // la fase N-1 se reabre con su tiempo completo y las siguientes se recalculan desde su final
        var end = Date.now() + HRS[N - 2] * 3600e3; m[K[N - 2]] = utc(end); for (var j = N - 1; j < 4; j++) { end += HRS[j] * 3600e3; m[K[j]] = utc(end); } m.opens = m.t5;
        m.ph = N - 1; fixCloses(m); save(m, 'Mercado: volvió a la fase ' + (N - 1) + ' (' + NAMES[N - 2] + ')', false); }); }
    function extend(ms, hrs) { var N = ms.phase, m = market(); for (var j = N - 1; j < 4; j++) m[K[j]] = utc(tms(m[K[j]]) + hrs * 3600e3); m.opens = m.t5; if (m.closes) m.closes = utc(tms(m.closes) + hrs * 3600e3); save(m, 'La fase ' + N + ' se extendió ' + hrs + ' h', false); }
    function extendDlg(ms) { A.ask('Extender la fase ' + ms.phase, [{ k: 'h', label: 'Horas a sumar', type: 'number', value: 12, min: 1, max: 720 }], function (v) { var n = Number(v.h); if (!Number.isInteger(n) || n < 1 || n > 720) return 'Escribe horas enteras entre 1 y 720.'; extend(ms, n); }, 'Extender', 'El tiempo se suma a esta fase y se corren las siguientes.'); }

    function loadStats() { if (statsBusy || (stats && Date.now() - statsAt < 20000)) return; statsBusy = true;
      window.MAGNA_SB().then(function (c) { return c.rpc('admin_market_stats'); }).then(function (r) { statsBusy = false; if (r && r.data) { stats = r.data; statsAt = Date.now(); A.render(); } }, function () { statsBusy = false; }); }

    function panel() {
      var ms = MAGNA.marketState(), m = S().market || {}, N = ms.phased ? ms.phase : 0;
      var w = h('section', 'amk-ph'); w.style.cssText = 'margin:18px 0;padding:18px;border-radius:16px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03)';
      var hd = h('div'); hd.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:baseline;justify-content:space-between';
      hd.appendChild(h('h2', 'x', 'Fases del mercado')); var st0 = h('span', 'hint', !ms.open ? 'El mercado está cerrado.' : !N ? 'Todavía no empieza la fase 1.' : N === 5 ? 'Estás en la finalización.' : 'Fase ' + N + ' de 5 · termina en ' + leftTxt(tms(ms.ends) - Date.now())); hd.appendChild(st0); w.appendChild(hd);
      var row = h('div'); row.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:14px 0';
      for (var i = 1; i <= 5; i++) { var on = i === N, done = N > i, c = h('div'); c.style.cssText = 'padding:12px;border-radius:12px;border:1px solid ' + (on ? '#c6ff1a' : 'rgba(255,255,255,.12)') + ';background:' + (on ? 'rgba(198,255,26,.10)' : done ? 'rgba(255,255,255,.06)' : 'transparent') + ';opacity:' + (done ? .65 : 1);
        var t = h('b', null, ICONS[i - 1] + ' ' + i + '. ' + NAMES[i - 1] + (done ? ' ✓' : on ? ' · ahora' : '')); t.style.display = 'block'; c.appendChild(t);
        var s = h('small', 'hint', SUB[i - 1]); s.style.cssText = 'display:block;margin:4px 0'; c.appendChild(s);
        var when = i === 1 ? m.reg : K[i - 2] && m[K[i - 2]], end = i <= 4 ? m[K[i - 1]] : m.closes;
        if (m.reg) { var d = h('small', 'hint', (when ? fdate(when) : '—') + ' → ' + (end ? fdate(end) : 'sin cierre')); d.style.display = 'block'; c.appendChild(d); }
        if (stats && ((i === 2 && N >= 2) || (i === 3 && N >= 3) || (i === 4 && N >= 4))) { var x = h('b', null, i === 2 ? stats.tickets + ' tickets · ' + stats.teams + ' equipos' : i === 3 ? stats.msgs + ' mensajes · ' + stats.rooms + ' chats' : stats.chosen + ' elegidos · ' + stats.stay + ' se quedan'); x.style.cssText = 'display:block;margin-top:6px;color:#c6ff1a;font-size:13px'; c.appendChild(x); }
        row.appendChild(c); }
      w.appendChild(row);
      if (ms.open && N >= 1 && N <= 4) {
        var acts = h('div', 'amk-a'); acts.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
        acts.appendChild(btn('⏭ Pasar a la fase ' + (N + 1) + ': ' + NAMES[N], function () { next(ms); }, 'o'));
        if (N >= 2) acts.appendChild(btn('⏮ Volver a la fase ' + (N - 1), function () { back(ms); }));
        acts.appendChild(btn('+6 h', function () { extend(ms, 6); })); acts.appendChild(btn('+24 h', function () { extend(ms, 24); })); acts.appendChild(btn('Extender…', function () { extendDlg(ms); }));
        w.appendChild(acts);
        var hn = h('p', 'hint', 'Al pasar de fase se avisa solo a los coaches y jugadores. En la fase 4 los jugadores pueden cambiar su decisión hasta que termine.'); hn.style.marginTop = '10px'; w.appendChild(hn);
        loadStats();
      } else if (ms.open && N === 5) w.appendChild(h('p', 'hint', 'Los traspasos ya se hicieron. Cierra el mercado cuando quieras con «Cerrar mercado ahora».'));
      else if (!ms.open) w.appendChild(h('p', 'hint', 'Abre o programa el mercado arriba para controlar sus fases desde aquí.'));
      return w;
    }
    return function (orig) { return function (b) { orig.apply(null, arguments); try { var ph = panel(); if (b.children.length > 1) b.insertBefore(ph, b.children[1]); else b.appendChild(ph); } catch (e) { if (window.console) console.error(e); } }; };
  }

  // engancha ADMIN_MOD (lo define admin.js cuando el administrador entra al panel)
  var wrapped = false;
  function hook() {
    if (wrapped) return; if (typeof window.ADMIN_MOD !== 'function') return setTimeout(hook, 150);
    wrapped = true; var orig = window.ADMIN_MOD;
    window.ADMIN_MOD = function (n, f) { if (n !== 'econ') return orig(n, f);
      return orig(n, function (A) { var api = f(A), deco = install(A); if (api && api.mercadoV) api.mercadoV = deco(api.mercadoV); return api; }); };
  }
  hook();
})();
