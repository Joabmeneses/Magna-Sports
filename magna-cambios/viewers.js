'use strict';
// Cuántas personas están viendo un partido en vivo ahora mismo (presencia en tiempo real de Supabase).
// Cuenta a quien tiene abierta la página de Partidos o la del partido mientras está EN VIVO.
// El marcador de OBS y la consola solo miran el número (no se cuentan a sí mismos).
window.MAGNA_VIEW = (function () {
  var ch = {}, subs = {};
  function key() { try { var k = sessionStorage.getItem('magna_vid'); if (!k) { k = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('magna_vid', k); } return k; } catch (e) { return Math.random().toString(36).slice(2); } }
  function emit(mid, n) { (subs[mid] || []).forEach(function (f) { try { f(n); } catch (e) {} }); }
  function open(mid, track) {
    var c = ch[mid]; if (c) { if (track && !c.tr) { c.tr = true; if (c.ok) c.ch.track({ t: Date.now() }); } return; }
    c = ch[mid] = { tr: !!track, ok: false, n: 0 };
    if (!window.MAGNA_SB || !window.MAGNA || !MAGNA.cloud || MAGNA.cloud.source !== 'cloud') return;
    MAGNA_SB().then(function (sb) {
      var x = sb.channel('ver-' + mid, { config: { presence: { key: key() } } }); c.ch = x;
      x.on('presence', { event: 'sync' }, function () { c.n = Object.keys(x.presenceState()).length; emit(mid, c.n); })
        .subscribe(function (st) { if (st === 'SUBSCRIBED') { c.ok = true; if (c.tr) x.track({ t: Date.now() }); } });
    }).catch(function () {});
  }
  var api = {
    join: function (mid) { if (mid != null) open(mid, true); },
    leave: function (mid) { var c = ch[mid]; if (c && c.tr) { c.tr = false; if (c.ok) c.ch.untrack(); } },
    watch: function (mid, f) { if (mid == null) return function () {}; (subs[mid] = subs[mid] || []).push(f); open(mid, false); f(ch[mid] ? ch[mid].n : 0); return function () { subs[mid] = (subs[mid] || []).filter(function (g) { return g !== f; }); }; },
    count: function (mid) { return ch[mid] ? ch[mid].n : 0; },
    fmt: function (n) { return n >= 1000 ? String(Math.round(n / 100) / 10).replace('.', ',') + ' mil' : String(n); },
    _emit: emit, _ch: ch
  };
  // página de un partido (partido.html?id=N): si está en vivo, cuenta como espectador
  if (/partido\.html$/.test(location.pathname)) addEventListener('load', function () { var id = Number((/[?&]id=(\d+)/.exec(location.search) || [])[1]), m = id && window.MAGNA && MAGNA.by ? MAGNA.by(MAGNA.S.matches, id) : null; if (m && m.status === 'live') api.join(id); });
  return api;
})();
