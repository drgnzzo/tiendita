/* Pato de la pantalla de inicio: movimientos al azar, corazones y un sticker que se asoma de vez en cuando. */
(function () {
  'use strict';
  var logo = document.querySelector('.login__logo');
  if (!logo) return;
  var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (quieto) return;
  var marco = document.createElement('div');
  marco.className = 'pato';
  logo.parentNode.insertBefore(marco, logo);
  marco.appendChild(logo);

  function azar(a, b) { return a + Math.random() * (b - a); }
  function una(lista) { return lista[Math.floor(Math.random() * lista.length)]; }

  // 1) Movimientos al azar del logo (se reinicia la animacion con otra clase cada vez)
  var MOV = ['pato--ladea', 'pato--salta', 'pato--gira', 'pato--late', 'pato--mueve'];
  function mover() {
    var c = una(MOV);
    marco.classList.remove.apply(marco.classList, MOV);
    void marco.offsetWidth;
    marco.classList.add(c);
    setTimeout(mover, azar(2800, 6000));
  }
  setTimeout(mover, 1500);

  // 2) Corazones que salen de repente
  var HUECO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.4 1.1 5.4 3.2 2-2.100 3.400-3.200 5.400-3.200 3.600 0 5.800 3.700 4.200 7.300C19.500 16.400 12 21 12 21z"/></svg>';
  function corazones() {
    var n = Math.round(azar(2, 5));
    for (var i = 0; i < n; i++) {
      (function (i) {
        setTimeout(function () {
          var h = document.createElement('span');
          h.className = 'pato__corazon';
          h.innerHTML = HUECO;
          h.style.left = azar(15, 85) + '%';
          h.style.setProperty('--dx', Math.round(azar(-40, 40)) + 'px');
          h.style.setProperty('--tam', Math.round(azar(16, 30)) + 'px');
          h.style.animationDuration = azar(1.8, 2.8) + 's';
          marco.appendChild(h);
          setTimeout(function () { h.remove(); }, 3000);
        }, i * 220);
      })(i);
    }
    setTimeout(corazones, azar(3500, 8000));
  }
  setTimeout(corazones, 2200);

  // 3) Un sticker se asoma por la orilla de la pantalla, lado al azar
  var POSES = ['saluda', 'pulgar', 'idea', 'corazones', 'megafono', 'ofrece', 'senala'];
  function asomar() {
    var lado = Math.random() < 0.5 ? 'izq' : 'der';
    var im = document.createElement('img');
    im.src = './mascota/' + una(POSES) + '.webp';
    im.alt = '';
    im.className = 'pato__visita pato__visita--' + lado;
    im.onerror = function () { im.remove(); };
    document.body.appendChild(im);
    setTimeout(function () { im.remove(); }, 4200);
    setTimeout(asomar, azar(9000, 16000));
  }
  setTimeout(asomar, 6000);
})();
