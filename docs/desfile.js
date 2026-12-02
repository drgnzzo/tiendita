/* Pantalla de inicio: de vez en cuando cruza una familia de patos (mama y patitos) por un camino distinto cada vez:
   por el suelo, en ola, en diagonal por los lados, trepando una pared o colgando del techo. Siempre dentro de la pantalla y discreto. */
(function () {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var chico = innerWidth < 700;
  var H_MAMA = chico ? 54 : 78, H_CRIA = chico ? 28 : 40, SEP = chico ? 36 : 54, NCRIAS = 4, RATIO = 199 / 300;
  var capa = document.createElement('div');
  capa.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;overflow:hidden;pointer-events:none;z-index:1';
  document.body.appendChild(capa);
  function cuadro(i) { return './mascota/sec/cam_' + (i < 10 ? '0' : '') + i + '.webp'; }
  for (var q = 2; q <= 11; q++) new Image().src = cuadro(q);

  // Ratón o dedo: si pasa cerca de un patito, se asusta y da un brinquito
  var punt = { x: -999, y: -999, vivo: false };
  document.addEventListener('pointermove', function (e) { punt.x = e.clientX; punt.y = e.clientY; punt.vivo = true; }, { passive: true });
  document.addEventListener('pointerdown', function (e) { punt.x = e.clientX; punt.y = e.clientY; punt.vivo = true; }, { passive: true });
  new Image().src = './mascota/susto.webp';

  function azar(a, b) { return a + Math.random() * (b - a); }
  var ultimo = '';
  // Cada camino: len (px), at(s) -> [x, y (donde pisan los pies), angulo de los pies hacia abajo en grados, voltear]
  function camino(W, H, margen) {
    var tipos = { suelo: 36, ola: 16, diagonal: 16, pared: 20, techo: 12 }, r = Math.random() * 100, t = 'suelo', ac = 0;
    for (var n in tipos) { if (n === ultimo) continue; ac += tipos[n]; if (r <= ac) { t = n; break; } }
    ultimo = t;
    var dir = Math.random() < .5 ? 1 : -1, f = dir > 0 ? 1 : -1;
    if (t === 'suelo') {
      var y0 = H - 2;
      return { t: t, len: W + margen * 2, at: function (s) { var x = dir > 0 ? -margen + s : W + margen - s; return [x, y0, 0, f]; } };
    }
    if (t === 'ola') {   // por el tercio de abajo, subiendo y bajando suave; los pies siguen la curva
      var base = H - H_MAMA * 1.25, A = Math.min(H * .05, 36), ciclos = azar(1.2, 2.2), L = W + margen * 2;
      return { t: t, len: L, at: function (s) {
        var u = s / L, x = dir > 0 ? -margen + s : W + margen - s, ph = u * ciclos * Math.PI * 2;
        var y = base + Math.sin(ph) * A, dydx = Math.cos(ph) * A * ciclos * Math.PI * 2 / L * (dir > 0 ? 1 : -1);
        var ang = Math.atan(dydx) * 180 / Math.PI * (dir > 0 ? 1 : 1);
        return [x, y, dir > 0 ? ang : -ang, f];
      } };
    }
    if (t === 'diagonal') {   // sube o baja por un costado (nunca cruza el centro)
      var izq = Math.random() < .5, x0 = izq ? -margen * .2 : W + margen * .2, x1 = izq ? W * .3 : W * .7, y0d = H - 4, y1d = -H_MAMA * 1.4;
      var dx = x1 - x0, dy = y1d - y0d, L = Math.hypot(dx, dy) + margen * 2, ang = Math.atan2(dy, dx) * 180 / Math.PI, sube = Math.random() < .5;
      return { t: t, len: L, at: function (s) {
        var u = (s - margen) / (L - margen * 2); if (!sube) u = 1 - u;
        var x = x0 + dx * u, y = y0d + dy * u;
        var avanza = sube ? (dx >= 0 ? 1 : -1) : (dx >= 0 ? -1 : 1);
        var g = avanza > 0 ? (Math.atan2(dy, dx) * 180 / Math.PI) : (Math.atan2(-dy, -dx) * 180 / Math.PI);
        return [x, y, Math.max(-40, Math.min(40, g)), avanza];
      } };
    }
    if (t === 'pared') {   // trepa o baja una pared lateral con los pies pegados al borde
      var izq2 = Math.random() < .5, L2 = H + margen * 2, sube2 = Math.random() < .5;
      return { t: t, len: L2, at: function (s) {
        var y = sube2 ? H + margen - s : -margen + s;
        // pared izquierda: pies hacia la izquierda (giro 90°); pared derecha: giro -90°
        var ang = izq2 ? 90 : -90, avanza = izq2 ? (sube2 ? -1 : 1) : (sube2 ? 1 : -1);
        return [izq2 ? 2 : W - 2, y, ang, avanza];
      } };
    }
    // techo: caminan colgados, con los pies en el borde de arriba
    return { t: t, len: W + margen * 2, at: function (s) { var x = dir > 0 ? -margen + s : W + margen - s; return [x, 2, 180, -f]; } };
  }
  // Arrastrar y soltar: se puede agarrar un patito, moverlo por la pantalla y soltarlo; vuelve al camino y sigue
  function agarrable(m) {
    function aCapa(e) { var r = capa.getBoundingClientRect(), z = (r.width / (capa.offsetWidth || 1)) || 1; m.px = (e.clientX - r.left) / z; m.py = (e.clientY - r.top) / z; }
    m.im.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { m.im.setPointerCapture(e.pointerId); } catch (_) {}
      m.drag = true; m.hop = 0; m.im.style.cursor = 'grabbing'; aCapa(e);
    });
    m.im.addEventListener('pointermove', function (e) { if (m.drag) aCapa(e); });
    function suelta() { if (!m.drag) return; m.drag = false; m.vuelta = performance.now(); m.sx = m.lx; m.sy = m.ly; m.im.style.cursor = 'grab'; }
    m.im.addEventListener('pointerup', suelta); m.im.addEventListener('pointercancel', suelta);
  }
  function cruzar() {
    if (document.hidden) return setTimeout(cruzar, 4000);
    var W = capa.offsetWidth || innerWidth, H = capa.offsetHeight || innerHeight, largo = SEP * NCRIAS + H_MAMA;
    var cam = camino(W, H, largo + 20), vel = cam.t === 'pared' ? 150 : 215, dur = cam.len / vel * 1000, miembros = [];
    for (var i = 0; i <= NCRIAS; i++) {
      var im = document.createElement('img'); im.alt = ''; im.draggable = false; im.src = cuadro(2);
      var h = i === 0 ? H_MAMA : H_CRIA;
      im.style.cssText = 'pointer-events:auto;cursor:grab;touch-action:none;position:absolute;left:0;top:0;height:' + h + 'px;width:auto;opacity:.92;will-change:transform;transform-origin:50% 100%;filter:drop-shadow(1.4px 0 0 #fff) drop-shadow(-1.4px 0 0 #fff) drop-shadow(0 1.4px 0 #fff) drop-shadow(0 -1.4px 0 #fff) drop-shadow(0 2px 3px rgba(40,0,20,.3))';
      im.style.visibility = 'hidden';
      capa.appendChild(im);
      var mm = { h: h, w: h * RATIO, im: im, atras: i === 0 ? 0 : 64 + (i - 1) * SEP + azar(-6, 6), fase: azar(0, 6), cria: i > 0, pose: '', off: 0, hop: 0, ult: 0, drag: false, vuelta: 0, px: 0, py: 0, lx: 0, ly: 0 };
      miembros.push(mm); agarrable(mm);
    }
    var t0 = performance.now();
    (function f(t) {
      var k = (t - t0) / dur, sLider = cam.len * k;
      miembros.forEach(function (m) {
        var s = Math.max(0, Math.min(cam.len, sLider - m.atras + m.off));
        var p = cam.at(s), x = p[0], y = p[1], ang = p[2], flip = p[3];
        // el dibujo depende de lo recorrido: los pies no patinan y cada patito lleva su propio paso
        var paso = s / (m.h * 3 / 10);
        var pose = 2 + (((Math.floor(paso + m.fase * 1.7)) % 10) + 10) % 10;
        var rc = m.im.getBoundingClientRect();
        if (punt.vivo && !m.drag && !m.vuelta && !m.hop && t - m.ult > 1400 && Math.abs(punt.x - (rc.left + rc.width / 2)) < rc.width * .9 && Math.abs(punt.y - (rc.top + rc.height / 2)) < rc.height * .9) { m.hop = t; m.ult = t; }
        var salto = 0;
        if (m.hop) { var kk = (t - m.hop) / 520; if (kk >= 1) m.hop = 0; else { salto = Math.sin(kk * Math.PI) * (m.cria ? 26 : 16); pose = 'susto'; } }
        if (m.drag) { x = m.px; y = m.py + m.h * .5; ang = 0; salto = 0; pose = 'susto'; m.ult = t; }
        else if (m.vuelta) {
          var kv = (t - m.vuelta) / 450;
          if (kv >= 1) m.vuelta = 0;
          else { var e2 = 1 - (1 - kv) * (1 - kv); x = m.sx + (x - m.sx) * e2; y = m.sy + (y - m.sy) * e2; ang *= e2; salto = Math.sin(kv * Math.PI) * 24; pose = 'susto'; }
        }
        m.lx = x; m.ly = y;
        if (pose !== m.pose) { m.pose = pose; m.im.src = pose === 'susto' ? './mascota/susto.webp' : cuadro(pose); }
        var dentro = m.drag || m.vuelta || (sLider - m.atras > 0 && sLider - m.atras < cam.len);
        m.im.style.visibility = dentro ? 'visible' : 'hidden';
        // los dibujos miran a la derecha: se voltean si caminan hacia el otro lado; el giro deja los pies en el borde o en la curva
        m.im.style.transform = 'translate(' + (x - m.w / 2).toFixed(1) + 'px,' + (y - m.h).toFixed(1) + 'px) rotate(' + ang.toFixed(1) + 'deg) translateY(' + (-salto).toFixed(1) + 'px) scaleX(' + flip + ')';
      });
      if (k < 1) requestAnimationFrame(f);
      else { miembros.forEach(function (m) { m.im.remove(); }); setTimeout(cruzar, azar(8000, 18000)); }
    })(t0);
  }
  setTimeout(cruzar, 3500);
  window.__desfileProbar = function (tipo) { ultimo = ''; var ant = Math.random; var v = { suelo: 5, ola: 45, diagonal: 60, pared: 80, techo: 95 }[tipo]; Math.random = function () { Math.random = ant; return v / 100; }; cruzar(); };
})();
