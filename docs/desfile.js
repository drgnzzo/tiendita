/* Pantalla de inicio: de vez en cuando cruza por abajo una familia de patos (mama y patitos). Discreto y rapido. */
(function () {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var chico = innerWidth < 700;
  var H_MAMA = chico ? 54 : 78, H_CRIA = chico ? 28 : 40, SEP = chico ? 36 : 54, NCRIAS = 4;
  var capa = document.createElement('div');
  capa.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:' + (H_MAMA + 14) + 'px;overflow:hidden;pointer-events:none;z-index:1';
  document.body.appendChild(capa);
  function cuadro(i) { return './mascota/sec/cam_' + (i < 10 ? '0' : '') + i + '.webp'; }
  for (var q = 2; q <= 11; q++) new Image().src = cuadro(q);

  // Ratón o dedo: si pasa cerca de un patito, se asusta, da un brinquito y se aparta
  var punt = { x: -999, y: -999, vivo: false };
  document.addEventListener('pointermove', function (e) { punt.x = e.clientX; punt.y = e.clientY; punt.vivo = true; }, { passive: true });
  document.addEventListener('pointerdown', function (e) { punt.x = e.clientX; punt.y = e.clientY; punt.vivo = true; }, { passive: true });
  new Image().src = './mascota/susto.webp';

  function azar(a, b) { return a + Math.random() * (b - a); }
  function cruzar() {
    if (document.hidden) return setTimeout(cruzar, 4000);
    var dir = Math.random() < .5 ? 1 : -1, ancho = innerWidth, largo = SEP * NCRIAS + H_MAMA;
    var dur = Math.max(5200, Math.min(9000, ancho / 0.30)), miembros = [];
    for (var i = 0; i <= NCRIAS; i++) {
      var im = document.createElement('img'); im.alt = ''; im.draggable = false; im.src = cuadro(2);
      var h = i === 0 ? H_MAMA : H_CRIA;
      im.style.cssText = 'position:absolute;left:0;bottom:2px;height:' + h + 'px;width:auto;opacity:.92;will-change:transform;filter:drop-shadow(1.4px 0 0 #fff) drop-shadow(-1.4px 0 0 #fff) drop-shadow(0 1.4px 0 #fff) drop-shadow(0 -1.4px 0 #fff) drop-shadow(0 2px 3px rgba(40,0,20,.3))';
      capa.appendChild(im);
      miembros.push({ h: h, im: im, atras: i === 0 ? 0 : 64 + (i - 1) * SEP + azar(-6, 6), fase: azar(0, 6), cria: i > 0, pose: '', off: 0, hop: 0, ult: 0 });
    }
    var t0 = performance.now();
    (function f(t) {
      var k = (t - t0) / dur;
      miembros.forEach(function (m) {
        // la mama va al frente; cada patito la sigue a su distancia
        var x = dir > 0 ? -largo + (ancho + largo * 2) * k - m.atras : ancho + largo - (ancho + largo * 2) * k + m.atras;
        // ciclo de caminata de 10 dibujos (ritmo parejo; cada patito arranca en un punto distinto)
        // el dibujo depende de lo que ha avanzado: los pies no patinan y cada patito va en su propio paso (no todos 'un-dos' a la vez)
        x += Math.sin(t / 900 + m.fase) * (m.cria ? 3 : 0);
        var paso = (dir > 0 ? x : -x) / (m.h * 3 / 10);
        var pose = 2 + (((Math.floor(paso + m.fase * 1.7)) % 10) + 10) % 10;
        // asustarse: el puntero se acerca
        var rc = m.im.getBoundingClientRect();
        if (punt.vivo && !m.hop && t - m.ult > 1400 && Math.abs(punt.x - (rc.left + rc.width / 2)) < rc.width * .9 && Math.abs(punt.y - (rc.top + rc.height / 2)) < rc.height * .9) {
          m.hop = t; m.ult = t; m.dx = (punt.x < rc.left + rc.width / 2 ? 1 : -1) * (m.cria ? 46 : 28);
        }
        var salto = 0;
        if (m.hop) {
          var kk = (t - m.hop) / 520;
          if (kk >= 1) { m.hop = 0; } else { salto = Math.sin(kk * Math.PI) * (m.cria ? 26 : 16); m.off += m.dx * .06 * (1 - kk); pose = 'susto'; }
        }
        m.off *= .995;   // los patitos vuelven poco a poco con su mama
        if (pose !== m.pose) { m.pose = pose; m.im.src = pose === 'susto' ? './mascota/susto.webp' : cuadro(pose); }
        // los dibujos miran a la derecha: se voltean si caminan a la izquierda
        m.im.style.transform = 'translate(' + (x + m.off).toFixed(1) + 'px,' + (-salto).toFixed(1) + 'px) scaleX(' + (dir > 0 ? 1 : -1) + ')';
      });
      if (k < 1) requestAnimationFrame(f);
      else { miembros.forEach(function (m) { m.im.remove(); }); setTimeout(cruzar, azar(9000, 22000)); }
    })(t0);
  }
  setTimeout(cruzar, 3500);
})();
