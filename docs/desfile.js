/* Pantalla de inicio: de vez en cuando cruza por abajo una familia de patos (mama y patitos). Discreto y rapido. */
(function () {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var chico = innerWidth < 700;
  var H_MAMA = chico ? 54 : 78, H_CRIA = chico ? 28 : 40, SEP = chico ? 36 : 54, NCRIAS = 4;
  var capa = document.createElement('div');
  capa.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:' + (H_MAMA + 14) + 'px;overflow:hidden;pointer-events:none;z-index:1';
  document.body.appendChild(capa);
  ['camina1', 'camina2'].forEach(function (n) { new Image().src = './mascota/' + n + '.webp'; });

  function azar(a, b) { return a + Math.random() * (b - a); }
  function cruzar() {
    if (document.hidden) return setTimeout(cruzar, 4000);
    var dir = Math.random() < .5 ? 1 : -1, ancho = innerWidth, largo = SEP * NCRIAS + H_MAMA;
    var dur = Math.max(5200, Math.min(9000, ancho / 0.30)), miembros = [];
    for (var i = 0; i <= NCRIAS; i++) {
      var im = document.createElement('img'); im.alt = ''; im.draggable = false; im.src = './mascota/camina1.webp';
      var h = i === 0 ? H_MAMA : H_CRIA;
      im.style.cssText = 'position:absolute;left:0;bottom:2px;height:' + h + 'px;width:auto;opacity:.92;will-change:transform;filter:drop-shadow(0 2px 3px rgba(40,0,20,.3))';
      capa.appendChild(im);
      miembros.push({ im: im, atras: i === 0 ? 0 : 64 + (i - 1) * SEP + azar(-6, 6), fase: azar(0, 6), cria: i > 0, pose: '' });
    }
    var t0 = performance.now();
    (function f(t) {
      var k = (t - t0) / dur;
      miembros.forEach(function (m) {
        // la mama va al frente; cada patito la sigue a su distancia
        var x = dir > 0 ? -largo + (ancho + largo * 2) * k - m.atras : ancho + largo - (ancho + largo * 2) * k + m.atras;
        var paso = Math.floor((t / 170) + m.fase) % 2;
        var pose = paso ? 'camina1' : 'camina2';
        if (pose !== m.pose) { m.pose = pose; m.im.src = './mascota/' + pose + '.webp'; }
        var bote = Math.abs(Math.sin(t / 170 * Math.PI + m.fase)) * (m.cria ? 5 : 3);
        // los sprites miran a la izquierda: se voltean si caminan a la derecha
        m.im.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (-bote).toFixed(1) + 'px) scaleX(' + (dir > 0 ? -1 : 1) + ')';
      });
      if (k < 1) requestAnimationFrame(f);
      else { miembros.forEach(function (m) { m.im.remove(); }); setTimeout(cruzar, azar(9000, 22000)); }
    })(t0);
  }
  setTimeout(cruzar, 3500);
})();
