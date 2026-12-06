'use strict';
// Imágenes para compartir (negro, morado y rojo suave): tabla de liga, grupos del Mundial y cuadros de eliminatoria.
// MAGNA_SHARE.button(etiqueta, function () { return { kind: 'table'|'groups'|'bracket', ... } }) → botón que crea la imagen
// y la descarga (en el celular abre «Compartir» si el teléfono lo permite).
window.MAGNA_SHARE = (function () {
  var C = { bg: '#0a090d', p1: '#14111c', p2: '#1b1726', ln: 'rgba(241,238,247,.12)', pu: '#7c4dff', pu2: '#a98bff', rd: '#ff5a6a', pap: '#f1eef7', mut: '#9a93b0', gold: '#ffd27a', gr: '#2ee59d', cy: '#5ad1ff' };
  var FH = '"Anton", Impact, "Arial Narrow", sans-serif', FM = '"JetBrains Mono", "Space Mono", monospace', FB = 'Archivo, "Helvetica Neue", Arial, sans-serif';
  var ZONE = { d: C.gr, p: C.cy, r: C.rd, q: C.gr, b: C.gold };
  function img(src) { return new Promise(function (res) { if (!src) return res(null); var i = new Image(); if (!/^data:|^blob:/.test(src)) i.crossOrigin = 'anonymous'; var t = setTimeout(function () { res(null); }, 4000); i.onload = function () { clearTimeout(t); res(i); }; i.onerror = function () { clearTimeout(t); res(null); }; i.src = src; }); }
  function rr(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
  function fit(x, t, max) { var s = String(t == null ? '' : t); if (x.measureText(s).width <= max) return s; while (s.length > 1 && x.measureText(s + '…').width > max) s = s.slice(0, -1); return s + '…'; }
  function size(x, font, t, max, big, small) { var f = big; x.font = font.replace('#', f); while (f > small && x.measureText(t).width > max) { f -= 2; x.font = font.replace('#', f); } return f; }
  function crestUrl(id) { try { return id != null && MAGNA.crestUrl ? MAGNA.crestUrl(id) : null; } catch (e) { return null; } }
  function tcolor(id) { try { return MAGNA.teamColor ? MAGNA.teamColor(id) : C.pu; } catch (e) { return C.pu; } }
  function tname(id) { return id == null ? '' : MAGNA.teamName(id); }

  // ---------- piezas comunes ----------
  function back(x, W, H, acc) {
    x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
    var g = x.createRadialGradient(W * .85, -40, 10, W * .85, -40, W * .9); g.addColorStop(0, hexA(acc || C.pu, .45)); g.addColorStop(1, 'rgba(10,9,13,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    var g2 = x.createRadialGradient(0, H, 10, 0, H, W * .7); g2.addColorStop(0, 'rgba(255,90,106,.14)'); g2.addColorStop(1, 'rgba(10,9,13,0)'); x.fillStyle = g2; x.fillRect(0, 0, W, H);
    x.save(); x.globalAlpha = .05; x.strokeStyle = '#fff'; x.lineWidth = 2; for (var k = -H; k < W; k += 26) { x.beginPath(); x.moveTo(k, H); x.lineTo(k + H * .55, 0); x.stroke(); } x.restore();
    x.strokeStyle = 'rgba(241,238,247,.14)'; x.lineWidth = 2; x.strokeRect(18, 18, W - 36, H - 36);
  }
  function hexA(h, a) { var m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); if (!m) return 'rgba(124,77,255,' + a + ')'; var n = parseInt(m[1], 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function head(x, W, o, logo, acc) {
    var L = 64; if (logo) x.drawImage(logo, W - 64 - 96, 56, 96, 96 * logo.height / logo.width);
    x.textAlign = 'left'; x.fillStyle = C.rd; x.font = '700 22px ' + FM; x.fillText(String(o.kicker || 'Magna Arena').toUpperCase().split('').join(String.fromCharCode(8202)), L, 86);
    var t = String(o.title || '').toUpperCase(), fs = size(x, '400 #px ' + FH, t, W - L - 200, 120, 54); x.fillStyle = C.pap; x.fillText(t, L, 86 + fs * .98);
    var y = 86 + fs * .98 + 18; x.fillStyle = acc || C.pu; x.fillRect(L, y, 90, 6);
    if (o.sub) { x.fillStyle = C.mut; x.font = '600 24px ' + FB; x.fillText(fit(x, o.sub, W - L * 2), L + 110, y + 9); }
    return y + 44;
  }
  function foot(x, W, H) {
    var y = H - 64; x.fillStyle = 'rgba(241,238,247,.14)'; x.fillRect(64, y - 44, W - 128, 2);
    x.textAlign = 'left'; x.fillStyle = C.pap; x.font = '400 36px ' + FH; x.fillText('MAGNA ARENA', 64, y);
    x.textAlign = 'right'; x.fillStyle = C.mut; x.font = '600 20px ' + FB; x.fillText(new Date().toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · Comunidad Magna Sports', W - 64, y - 4);
  }
  function crest(x, im, col, name, cx, cy, r) { x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.closePath(); x.fillStyle = im ? '#ffffff' : (col || C.pu); x.fill();
    if (im) { x.clip(); var s = r * 2 * .86; x.drawImage(im, cx - s / 2, cy - s / 2, s, s); } else { x.fillStyle = '#fff'; x.font = '700 ' + Math.round(r * .78) + 'px ' + FB; x.textAlign = 'center'; x.fillText(String(name || '?').slice(0, 2).toUpperCase(), cx, cy + r * .28); }
    x.restore(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.lineWidth = 2; x.strokeStyle = 'rgba(241,238,247,.5)'; x.stroke(); }

  // tabla (la de una liga o la de un grupo): columnas POS · EQUIPO · PJ · V · D · DG · PTS
  function tableAt(x, X, Y, Wd, rows, opt) {
    var rh = opt.rh, acc = opt.acc || C.pu, cols = opt.cols || [['PJ', 'pj'], ['V', 'g'], ['D', 'p'], ['DG', 'dg']], cw = opt.cw || Math.min(92, Math.round(rh * 1.05)), pw = Math.min(140, Math.round(rh * (opt.pw || 1.35))), nf = opt.nf || .5;
    var nameR = X + Wd - pw - cols.length * cw - 10;
    x.font = '700 ' + Math.round(rh * .3) + 'px ' + FM; x.fillStyle = C.mut; x.textAlign = 'left'; x.fillText('POS', X + 4, Y + rh * .45); x.fillText('EQUIPO', X + rh * 1.95, Y + rh * .45);
    x.textAlign = 'center'; cols.forEach(function (c, i) { x.fillText(c[0], nameR + 10 + cw * i + cw / 2, Y + rh * .45); }); x.fillText('PTS', X + Wd - pw / 2, Y + rh * .45);
    var y = Y + rh * .7;
    rows.forEach(function (r, i) { var ry = y + i * (rh + 4), z = (opt.zc || ZONE)[r.zone];
      x.fillStyle = i % 2 ? C.p2 : C.p1; x.fillRect(X, ry, Wd, rh);
      if (z) { x.fillStyle = z; x.fillRect(X, ry, 6, rh); }
      x.fillStyle = z || C.pap; x.font = '400 ' + Math.round(rh * .56) + 'px ' + FH; x.textAlign = 'center'; x.fillText(String(r.pos), X + rh * .62, ry + rh * .7);
      crest(x, r._img, r.color, r.name, X + rh * 1.42, ry + rh / 2, rh * .32);
      x.textAlign = 'left'; x.fillStyle = C.pap; var nfs = Math.min(46, Math.round(rh * nf)); x.font = '400 ' + nfs + 'px ' + FH; x.fillText(fit(x, String(r.name).toUpperCase(), nameR - X - rh * 1.95), X + rh * 1.95, ry + rh / 2 + nfs * .36);
      x.textAlign = 'center'; x.font = '700 ' + Math.round(rh * .36) + 'px ' + FM; cols.forEach(function (c, k) { var v = r[c[1]]; if (c[1] === 'dg') v = (v > 0 ? '+' : '') + v; x.fillStyle = c[1] === 'dg' ? (r.dg > 0 ? C.gr : r.dg < 0 ? C.rd : C.mut) : '#d8d3e6'; x.fillText(String(v == null ? 0 : v), nameR + 10 + cw * k + cw / 2, ry + rh * .63); });
      x.fillStyle = acc; x.fillRect(X + Wd - pw, ry, pw, rh); x.fillStyle = '#fff'; x.font = '400 ' + Math.round(rh * .58) + 'px ' + FH; x.fillText(String(r.pts), X + Wd - pw / 2, ry + rh * .72);
    });
    return y + rows.length * (rh + 4) - Y; }
  function legend(x, X, y, items) { x.textAlign = 'left'; x.font = '700 18px ' + FM; items.forEach(function (it) { x.fillStyle = it[0]; x.fillRect(X, y - 14, 18, 18); x.fillStyle = C.mut; x.fillText(String(it[1]).toUpperCase(), X + 28, y); X += 28 + x.measureText(String(it[1]).toUpperCase()).width + 34; }); }

  // ---------- 1) tabla de liga ----------
  function drawTable(o, logo) { var rows = o.rows, n = rows.length, rh = Math.max(40, Math.min(118, Math.floor((1350 - 330 - 250) / (n + .7)) - 4)), W = 1080;
    var H = Math.max(1350, 300 + rh * .7 + n * (rh + 4) + 230); var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    back(x, W, H, o.acc); var y = head(x, W, o, logo, o.acc) + 20; var ZC = Object.assign({}, ZONE, o.zc || {}), th = tableAt(x, 64, y, W - 128, rows, { rh: rh, acc: o.acc, zc: ZC });
    var lg = []; Object.keys(o.legend || {}).forEach(function (k) { if (o.legend[k] && rows.some(function (r) { return r.zone === k; })) lg.push([ZC[k], o.legend[k]]); }); if (lg.length) legend(x, 64, y + th + 48, lg);
    foot(x, W, H); return cv; }

  // ---------- 2) fase de grupos ----------
  function drawGroups(o, logo) { var G = o.groups, two = G.length > 2, W = 1080, colW = two ? (W - 128 - 32) / 2 : W - 128, maxN = Math.max.apply(null, G.map(function (g) { return g.rows.length; })), rowsN = Math.ceil(G.length / (two ? 2 : 1));
    var per = (1350 - 300 - 230) / rowsN - 26 - 90, rh = Math.max(32, Math.min(two ? 60 : 92, Math.floor(per / (maxN + .7)) - 4)), blockH = 70 + rh * .7 + maxN * (rh + 4) + 20;
    var H = Math.max(1350, 300 + rowsN * (blockH + 26) + 200); var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d');
    back(x, W, H, o.acc); var y0 = head(x, W, o, logo, o.acc) + 10, COLS = ['#7c4dff', '#ff5a6a', '#2ee59d', '#ffd27a', '#5ad1ff', '#ff8a3d', '#ff7ac8', '#a98bff'];
    G.forEach(function (g, i) { var cx = 64 + (two ? (i % 2) * (colW + 32) : 0), cy = y0 + Math.floor(i / (two ? 2 : 1)) * (blockH + 26), ac = COLS[i % COLS.length];
      x.fillStyle = 'rgba(20,17,28,.85)'; x.fillRect(cx, cy, colW, blockH); x.fillStyle = ac; x.fillRect(cx, cy, colW, 4);
      x.save(); x.globalAlpha = .08; x.fillStyle = ac; x.font = '400 ' + Math.round(blockH * .9) + 'px ' + FH; x.textAlign = 'right'; x.fillText(String(g.name), cx + colW - 10, cy + blockH * .86); x.restore();
      x.textAlign = 'left'; x.fillStyle = C.pap; x.font = '400 40px ' + FH; x.fillText('GRUPO ', cx + 18, cy + 52); var gw = x.measureText('GRUPO ').width; x.fillStyle = ac; x.fillText(String(g.name), cx + 18 + gw, cy + 52);
      var ZC = Object.assign({}, ZONE, o.zc || {}); tableAt(x, cx + 12, cy + 70, colW - 24, g.rows, two ? { rh: rh, acc: ac, zc: ZC, cols: [['PJ', 'pj'], ['DG', 'dg']], cw: Math.round(rh * .9), pw: 1.1, nf: .44 } : { rh: rh, acc: ac, zc: ZC }); });
    var ZL = Object.assign({}, ZONE, o.zc || {}), lg = o.legend ? Object.keys(o.legend).filter(function (k) { return o.legend[k]; }).map(function (k) { return [ZL[k], o.legend[k]]; }) : [[C.gr, o.qLabel || 'Clasifica']]; if (!o.legend) if (G.some(function (g) { return g.rows.some(function (r) { return r.zone === 'b'; }); })) lg.push([C.gold, o.bLabel || 'Mejor tercero']); legend(x, 64, y0 + rowsN * (blockH + 26) + 30, lg);
    foot(x, W, H); return cv; }

  // ---------- 3) cuadro de eliminatoria ----------
  function drawBracket(o, logo) { var R = o.rounds || [], n0 = Math.max(1, R[0] ? R[0].ties.length : 1), colW = 330, gapX = 64, boxH = 104, slot = boxH + 28, champW = 290;
    var W = Math.max(1350, 64 * 2 + R.length * colW + R.length * gapX + champW), bodyH = n0 * slot, H = Math.max(1080, 330 + 60 + bodyH + 190);
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d'); back(x, W, H, o.acc); var top = head(x, W, o, logo, o.acc) + 26;
    var bodyY = top + 56, pos = [];
    R.forEach(function (r, ri) { var X = 64 + ri * (colW + gapX), nt = r.ties.length, step = bodyH / Math.max(1, nt);
      x.textAlign = 'left'; x.fillStyle = C.pap; x.font = '400 34px ' + FH; x.fillText(String(r.name).toUpperCase(), X, top + 30); x.fillStyle = C.mut; x.font = '700 16px ' + FM; var real = r.ties.filter(function (t) { return !t.bye; }).length; x.fillText(real + (real === 1 ? ' SERIE' : ' SERIES'), X, top + 52);
      pos[ri] = r.ties.map(function (t, j) { var cy = bodyY + step * (j + .5), by = cy - boxH / 2; tie(x, t, X, by, colW, boxH, o.bo, ri, j, r.name); return { l: X, r: X + colW, y: cy, t: t }; }); });
    // líneas entre rondas
    for (var ri = 0; ri < R.length - 1; ri++) { var A = pos[ri], B = pos[ri + 1]; B.forEach(function (b, j) { [A[2 * j], A[2 * j + 1]].forEach(function (a) { if (!a) return; var mx = a.r + gapX / 2, adv = a.t.win != null || a.t.bye; x.strokeStyle = adv ? C.pu2 : 'rgba(241,238,247,.22)'; x.lineWidth = adv ? 4 : 2; x.beginPath(); x.moveTo(a.r, a.y); x.lineTo(mx, a.y); x.lineTo(mx, b.y); x.lineTo(b.l, b.y); x.stroke(); }); }); }
    // campeón
    var cx = 64 + R.length * (colW + gapX), cy = bodyY + bodyH / 2, chH = 300, last = pos[R.length - 1] && pos[R.length - 1][0];
    if (last) { x.strokeStyle = o.champion != null ? C.gold : 'rgba(241,238,247,.22)'; x.lineWidth = o.champion != null ? 4 : 2; x.beginPath(); x.moveTo(last.r, last.y); x.lineTo(cx, cy); x.stroke(); }
    var grd = x.createLinearGradient(cx, cy - chH / 2, cx, cy + chH / 2); grd.addColorStop(0, o.champion != null ? 'rgba(255,210,122,.28)' : 'rgba(124,77,255,.2)'); grd.addColorStop(1, 'rgba(20,17,28,.95)'); x.fillStyle = grd; rr(x, cx, cy - chH / 2, champW - 20, chH, 10); x.fill(); x.lineWidth = 3; x.strokeStyle = o.champion != null ? C.gold : 'rgba(169,139,255,.5)'; x.stroke();
    x.textAlign = 'center'; var mid = cx + (champW - 20) / 2;
    if (o.champion != null) { crest(x, o._champ, tcolor(o.champion), tname(o.champion), mid, cy - 40, 62); x.fillStyle = C.gold; x.font = '700 16px ' + FM; x.fillText('CAMPEÓN', mid, cy + 54); x.fillStyle = C.pap; x.font = '400 ' + size(x, '400 #px ' + FH, tname(o.champion).toUpperCase(), champW - 50, 44, 22) + 'px ' + FH; x.fillText(tname(o.champion).toUpperCase(), mid, cy + 100); }
    else { if (o._trophy) { var th = 150, tw = th * o._trophy.width / o._trophy.height; x.drawImage(o._trophy, mid - tw / 2, cy - 120, tw, th); } else { x.fillStyle = C.gold; x.font = '400 80px ' + FH; x.fillText('?', mid, cy - 20); } x.fillStyle = C.pap; x.font = '400 34px ' + FH; x.fillText('¿QUIÉN SERÁ?', mid, cy + 74); x.fillStyle = C.mut; x.font = '700 15px ' + FM; x.fillText('CAMPEÓN POR DEFINIR', mid, cy + 102); }
    foot(x, W, H); return cv; }
  var PRE = { 'Dieciseisavos de final': 'DS', 'Octavos de final': 'OC', 'Cuartos de final': 'C', 'Semifinales': 'S', 'Final': 'GF' };
  function tie(x, t, X, Y, w, h, bo, ri, j, rn) {
    x.fillStyle = C.p1; rr(x, X, Y, w, h, 8); x.fill(); x.lineWidth = 2; x.strokeStyle = t.live ? C.rd : t.win != null ? 'rgba(169,139,255,.55)' : 'rgba(241,238,247,.14)'; x.stroke();
    var lab = t.bye ? 'PASE DIRECTO' : (PRE[rn] === 'GF' ? 'GF' : (PRE[rn] || 'R') + (j + 1)) + (bo > 1 ? ' · BO' + bo : '') + (t.live ? ' · EN VIVO' : '');
    x.textAlign = 'left'; x.fillStyle = t.live ? C.rd : C.mut; x.font = '700 14px ' + FM; x.fillText(lab, X + 14, Y + 22);
    var rows = t.bye ? [[t.a, null]] : [[t.a, t.sa], [t.b, t.sb]];
    rows.forEach(function (rw, k) { var id = rw[0], ry = Y + 32 + k * 36, done = t.win != null, wn = done && t.win === id, al = done && !wn && id != null ? .5 : 1;
      x.globalAlpha = al; var tx = id == null ? (t.feed && t.feed[k]) || 'Por definir' : tname(id);
      x.fillStyle = wn ? C.pu : 'rgba(241,238,247,.08)'; x.fillRect(X + 12, ry, 40, 30); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '400 22px ' + FH; x.fillText(rw[1] == null || rw[1] === '' ? '–' : String(rw[1]), X + 32, ry + 24);
      if (id != null) crest(x, (t._img || {})[id], tcolor(id), tname(id), X + 76, ry + 15, 14);
      x.textAlign = 'left'; x.fillStyle = id == null ? C.mut : C.pap; x.font = (id == null ? '600 17px ' + FB : '400 24px ' + FH); x.fillText(fit(x, id == null ? tx : tx.toUpperCase(), w - 120), X + 100, ry + 23); x.globalAlpha = 1; });
  }


  // ---------- 4) perfil de jugador ----------
  function statGrid(x, X, Y, W, items, cols, acc) { var gw = (W - (cols - 1) * 12) / cols, gh = 130;
    items.forEach(function (it, i) { var cx = X + (i % cols) * (gw + 12), cy = Y + Math.floor(i / cols) * (gh + 12); x.fillStyle = 'rgba(20,17,28,.88)'; x.fillRect(cx, cy, gw, gh); x.fillStyle = i === 0 ? acc : 'rgba(241,238,247,.14)'; x.fillRect(cx, cy, gw, 4);
      x.textAlign = 'left'; x.fillStyle = C.pap; x.font = '400 ' + size(x, '400 #px ' + FH, String(it[1]), gw - 36, 64, 30) + 'px ' + FH; x.fillText(String(it[1]), cx + 18, cy + 78); x.fillStyle = C.mut; x.font = '700 16px ' + FM; x.fillText(String(it[0]).toUpperCase(), cx + 18, cy + 110); });
    return Math.ceil(items.length / cols) * (gh + 12); }
  function formRow(x, X, Y, f) { String(f || '').split('').slice(0, 8).forEach(function (r, i) { var w = r === 'V'; x.fillStyle = w ? C.gr : C.rd; x.fillRect(X + i * 52, Y, 44, 44); x.fillStyle = '#0a090d'; x.font = '400 28px ' + FH; x.textAlign = 'center'; x.fillText(r, X + i * 52 + 22, Y + 33); }); }
  function chips(x, X, Y, W, list) { x.font = '700 18px ' + FB; var cx = X, cy = Y; list.forEach(function (t) { var tw = x.measureText(t).width + 36; if (cx + tw > X + W) { cx = X; cy += 50; } x.fillStyle = 'rgba(255,210,122,.12)'; x.fillRect(cx, cy, tw, 40); x.strokeStyle = 'rgba(255,210,122,.5)'; x.lineWidth = 1.5; x.strokeRect(cx, cy, tw, 40); x.fillStyle = C.gold; x.textAlign = 'left'; x.fillText(t, cx + 18, cy + 27); cx += tw + 10; }); return cy + 40 - Y; }
  function drawPlayer(o, logo) { var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d'), acc = o.color || C.pu; back(x, W, H, acc);
    x.textAlign = 'left'; x.fillStyle = C.rd; x.font = '700 22px ' + FM; x.fillText((o.kicker || 'Perfil de jugador').toUpperCase(), 64, 86); if (logo) x.drawImage(logo, W - 160, 52, 96, 96 * logo.height / logo.width);
    var nm = String(o.name || '').toUpperCase(), fs = size(x, '400 #px ' + FH, nm, W - 128, 170, 70); x.fillStyle = C.pap; x.font = '400 ' + fs + 'px ' + FH; x.fillText(nm, 64, 100 + fs * .92);
    var y0 = 120 + fs, R = 170, cx = 64 + R, cy = y0 + R + 10;
    x.save(); x.beginPath(); x.arc(cx, cy, R + 12, 0, Math.PI * 2); x.fillStyle = o.tierColor || acc; x.shadowColor = o.tierColor || acc; x.shadowBlur = 40; x.fill(); x.restore();
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.clip(); x.fillStyle = acc; x.fillRect(cx - R, cy - R, R * 2, R * 2); if (o._av) x.drawImage(o._av, cx - R, cy - R, R * 2, R * 2); else { x.fillStyle = '#fff'; x.font = '400 150px ' + FH; x.textAlign = 'center'; x.fillText(o.initials || nm.slice(0, 2), cx, cy + 52); } x.restore();
    // media
    var mx = cx + R * .78, my = cy + R * .72; x.beginPath(); x.arc(mx, my, 74, 0, Math.PI * 2); x.fillStyle = '#0a090d'; x.fill(); x.lineWidth = 6; x.strokeStyle = o.tierColor || acc; x.stroke(); x.fillStyle = C.pap; x.textAlign = 'center'; x.font = '400 70px ' + FH; x.fillText(String(o.media == null ? '—' : o.media), mx, my + 20); x.fillStyle = C.mut; x.font = '700 14px ' + FM; x.fillText('MEDIA', mx, my + 46);
    // datos a la derecha
    var rx = 64 + R * 2 + 70, ry = y0 + 40; x.textAlign = 'left';
    if (o.team) { crest(x, o._crest, o.team.color, o.team.name, rx + 36, ry + 30, 36); x.fillStyle = C.pap; x.font = '400 44px ' + FH; x.fillText(fit(x, String(o.team.name).toUpperCase(), W - rx - 150), rx + 90, ry + 46); } else { x.fillStyle = C.mut; x.font = '400 40px ' + FH; x.fillText('AGENTE LIBRE', rx, ry + 46); }
    x.fillStyle = C.mut; x.font = '700 18px ' + FM; x.fillText(String(o.role || 'Jugador').toUpperCase(), rx, ry + 110); x.fillStyle = o.tierColor || acc; x.font = '400 40px ' + FH; x.fillText(String(o.tierName || '').toUpperCase(), rx, ry + 160);
    if (o.ballon) { x.fillStyle = C.gold; x.font = '700 22px ' + FB; x.fillText('🏆 ' + o.ballon + (o.ballon === 1 ? ' Balón de Oro' : ' Balones de Oro'), rx, ry + 210); }
    if (o.form) { x.fillStyle = C.mut; x.font = '700 15px ' + FM; x.fillText('ÚLTIMOS PARTIDOS', rx, ry + 262); formRow(x, rx, ry + 276, o.form); }
    var gy = cy + R + 60; gy += statGrid(x, 64, gy, W - 128, o.stats || [], 3, acc) + 20;
    if (o.titles && o.titles.length) { x.fillStyle = C.mut; x.font = '700 16px ' + FM; x.textAlign = 'left'; x.fillText('TÍTULOS', 64, gy + 10); chips(x, 64, gy + 24, W - 128, o.titles.slice(0, 8)); }
    foot(x, W, H); return cv; }

  // ---------- 5) perfil de equipo ----------
  function drawTeam(o, logo) { var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d'), acc = o.color || C.pu; back(x, W, H, acc);
    var bh = 470, oc = document.createElement('canvas'); oc.width = W; oc.height = bh; var ox = oc.getContext('2d');
    if (o._bn) { var ir = o._bn.width / o._bn.height, dw = W, dh = W / ir; if (dh < bh) { dh = bh; dw = bh * ir; } ox.drawImage(o._bn, (W - dw) / 2, (bh - dh) / 2, dw, dh); } else { var g = ox.createLinearGradient(0, 0, W, bh); g.addColorStop(0, acc); g.addColorStop(1, '#14111c'); ox.fillStyle = g; ox.fillRect(0, 0, W, bh); }
    var dk = ox.createLinearGradient(0, 0, 0, bh); dk.addColorStop(0, 'rgba(10,9,13,.2)'); dk.addColorStop(1, 'rgba(10,9,13,.55)'); ox.fillStyle = dk; ox.fillRect(0, 0, W, bh);
    ox.globalCompositeOperation = 'destination-in'; var mk = ox.createLinearGradient(0, 0, 0, bh); mk.addColorStop(0, '#000'); mk.addColorStop(.55, '#000'); mk.addColorStop(1, 'rgba(0,0,0,0)'); ox.fillStyle = mk; ox.fillRect(0, 0, W, bh); x.drawImage(oc, 0, 0);
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = '700 22px ' + FM; x.fillText((o.kicker || 'Perfil de equipo').toUpperCase(), 64, 86); if (logo) x.drawImage(logo, W - 160, 52, 96, 96 * logo.height / logo.width);
    // sellos de campeón
    var SC = { mundial: ['🌍', '#5ad1ff'], champions: ['⭐', '#a98bff'], liga: ['🥇', '#ffd27a'], torneo: ['🏆', '#ff8a3d'], otro: ['🏆', '#ff7ac8'] };
    (o.trophies || []).slice(0, 8).forEach(function (t, i) { var sd = SC[t.cat] || SC.torneo, sx = W - 64 - 30 - i * 66, sy = 200; x.beginPath(); x.arc(sx, sy, 28, 0, Math.PI * 2); x.fillStyle = sd[1]; x.fill(); x.lineWidth = 4; x.strokeStyle = '#0a090d'; x.stroke(); x.textAlign = 'center'; x.font = '28px sans-serif'; x.fillText(sd[0], sx, sy + 10); });
    crest(x, o._crest, acc, o.name, 64 + 100, bh - 40, 100);
    var nm = String(o.name || '').toUpperCase(), fs = size(x, '400 #px ' + FH, nm, W - 300 - 64, 150, 60); x.textAlign = 'left'; x.fillStyle = C.pap; x.font = '400 ' + fs + 'px ' + FH; x.fillText(nm, 300, bh - 10);
    x.fillStyle = C.mut; x.font = '700 20px ' + FM; x.fillText(('DT ' + (o.coach || '—') + (o.level ? ' · FICHAJES ' + o.level : '')).toUpperCase(), 300, bh + 30);
    // ranking
    var y = bh + 90; x.fillStyle = acc; x.fillRect(64, y, 300, 150); x.fillStyle = '#fff'; x.font = '400 96px ' + FH; x.textAlign = 'left'; x.fillText(o.pos ? '#' + o.pos : '—', 88, y + 102); x.font = '700 16px ' + FM; x.fillText('RANKING · ' + (o.pts || '0') + ' PTS', 88, y + 134);
    statGrid(x, 384, y, W - 384 - 64, o.stats || [], 3, acc);
    y += 300; if (o.form) { x.fillStyle = C.mut; x.font = '700 15px ' + FM; x.textAlign = 'left'; x.fillText('ÚLTIMOS PARTIDOS', 64, y); formRow(x, 64, y + 14, o.form); y += 120; }
    // plantel
    if (o.squad && o.squad.length) { x.fillStyle = C.pap; x.font = '400 40px ' + FH; x.textAlign = 'left'; x.fillText('PLANTEL', 64, y + 10); y += 30;
      o.squad.slice(0, 8).forEach(function (p, i) { var cx = 64 + (i % 2) * 484, cy = y + Math.floor(i / 2) * 64; x.fillStyle = 'rgba(20,17,28,.88)'; x.fillRect(cx, cy, 472, 54); x.fillStyle = p.tier || acc; x.fillRect(cx, cy, 5, 54);
        x.fillStyle = C.pap; x.font = '400 28px ' + FH; x.fillText(fit(x, String(p.name).toUpperCase(), 330), cx + 22, cy + 38); x.fillStyle = C.mut; x.font = '700 13px ' + FM; x.textAlign = 'right'; x.fillText(String(p.role || '').toUpperCase(), cx + 400, cy + 33); x.fillStyle = p.tier || acc; x.font = '400 30px ' + FH; x.fillText(p.media == null ? '—' : String(p.media), cx + 458, cy + 39); x.textAlign = 'left'; }); }
    foot(x, W, H); return cv; }
  // ---------- crear, guardar y botón ----------
  function fonts() { if (!document.fonts || !document.fonts.load) return Promise.resolve(); return Promise.all(['400 40px Anton', '700 16px "JetBrains Mono"', '600 16px Archivo'].map(function (f) { return document.fonts.load(f).catch(function () {}); })); }
  function make(o) {
    var jobs = [fonts(), img('logo.png').then(function (i) { o._logo = i; })], ids = {};
    (o.rows || []).forEach(function (r) { jobs.push(img(r.crest).then(function (i) { r._img = i; })); });
    (o.groups || []).forEach(function (g) { g.rows.forEach(function (r) { jobs.push(img(r.crest).then(function (i) { r._img = i; })); }); });
    (o.rounds || []).forEach(function (r) { r.ties.forEach(function (t) { [t.a, t.b].forEach(function (id) { if (id != null) ids[id] = 1; }); }); });
    var IM = {}; Object.keys(ids).forEach(function (id) { jobs.push(img(crestUrl(Number(id))).then(function (i) { IM[id] = i; })); });
    if (o.champion != null) jobs.push(img(crestUrl(o.champion)).then(function (i) { o._champ = i; }));
    if (o.trophy) jobs.push(img(o.trophy).then(function (i) { o._trophy = i; }));
    if (o.avatar) jobs.push(img(o.avatar).then(function (i) { o._av = i; })); if (o.banner) jobs.push(img(o.banner).then(function (i) { o._bn = i; }));
    if (o.kind === 'player' && o.team) jobs.push(img(crestUrl(o.team.id)).then(function (i) { o._crest = i; })); if (o.kind === 'team') jobs.push(img(crestUrl(o.id)).then(function (i) { o._crest = i; }));
    return Promise.all(jobs).then(function () { (o.rounds || []).forEach(function (r) { r.ties.forEach(function (t) { t._img = IM; }); });
      var D = o.kind === 'groups' ? drawGroups : o.kind === 'bracket' ? drawBracket : o.kind === 'player' ? drawPlayer : o.kind === 'team' ? drawTeam : drawTable, cv = D(o, o._logo);
      try { cv.toDataURL(); return cv; } catch (e) { // si alguna imagen no deja exportar, se rehace sin escudos
        (o.rows || []).forEach(function (r) { r._img = null; }); (o.groups || []).forEach(function (g) { g.rows.forEach(function (r) { r._img = null; }); }); (o.rounds || []).forEach(function (r) { r.ties.forEach(function (t) { t._img = {}; }); }); o._champ = null; o._trophy = null; o._logo = null; o._av = null; o._bn = null; o._crest = null; return D(o, null); } });
  }
  function save(cv, name) { return new Promise(function (res) { cv.toBlob(function (b) {
    var f = null; try { f = new File([b], name, { type: 'image/png' }); } catch (e) {}
    if (f && navigator.canShare && navigator.canShare({ files: [f] }) && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) { navigator.share({ files: [f], title: name }).then(res, res); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); res(); }, 'image/png'); }); }
  function slug(s) { return String(s || 'magna').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'magna'; }
  function css() { if (document.getElementById('shr-css')) return; var st = document.createElement('style'); st.id = 'shr-css'; st.textContent =
    '.shr-b{display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border:1px solid rgba(169,139,255,.55);background:rgba(124,77,255,.14);color:#f1eef7;font:700 11px "JetBrains Mono","Space Mono",monospace;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;border-radius:0;transition:background .15s,border-color .15s,transform .15s;white-space:nowrap}' +
    '.shr-b:hover:not(:disabled){background:#7c4dff;border-color:#7c4dff;transform:translateY(-1px)}.shr-b:disabled{opacity:.6;cursor:progress}.shr-b svg{width:14px;height:14px}';
    document.head.appendChild(st); }
  function button(label, get) { css(); var b = document.createElement('button'); b.type = 'button'; b.className = 'shr-b';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-5-5m5 5l5-5M4 19h16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'; var sp = document.createElement('span'); sp.textContent = label || 'Descargar imagen'; b.appendChild(sp);
    b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); var o = get(); if (!o) return; var t = sp.textContent; b.disabled = true; sp.textContent = 'Creando imagen…';
      make(o).then(function (cv) { return save(cv, slug((o.kicker ? o.kicker + ' ' : '') + (o.title || o.name)) + '.png'); }).catch(function () {}).then(function () { b.disabled = false; sp.textContent = t; }); };
    return b; }
  return { make: make, button: button, save: save };
})();
