/* Pato de la pantalla de inicio: el aro de TIENDITA queda fijo y el pato de adentro cambia de pose al azar.
   Se mueve "a cuadros" (12 por segundo), como dibujo animado: respira, se bambolea y a veces suelta corazones. */
(function () {
  'use strict';
  var logo = document.querySelector('.login__logo');
  if (!logo) return;
  var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (quieto) return;

  var POSES = ['corazones', 'saluda', 'pulgar', 'idea', 'abrazo', 'ofrece', 'senala', 'megafono', 'duda', 'cadera', 'lupa', 'laptop', 'lista'];
  var CON_CORAZONES = { corazones: 1, abrazo: 1 };
  POSES.forEach(function (n) { var i = new Image(); i.src = './mascota/' + n + '.webp'; });

  var CORAZON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.4 1.1 5.4 3.2 2-2.1 3.4-3.2 5.4-3.2 3.6 0 5.8 3.700 4.200 7.300C19.500 16.400 12 21 12 21z"/></svg>';
  var ARO = '<svg class="pato__aro" viewBox="0 0 200 200" aria-hidden="true">' +
    '<circle cx="100" cy="100" r="97" fill="#C9A24B"/><circle cx="100" cy="100" r="93" fill="#B5202B"/>' +
    '<circle cx="100" cy="100" r="65" fill="#C9A24B"/><circle cx="100" cy="100" r="63" fill="#fff"/>' +
    '<defs><path id="patoArco" d="M 22.500,100 A 77.500,77.500 0 0 1 177.500,100"/></defs>' +
    '<text font-family="Inter,Arial,sans-serif" font-weight="800" font-size="17" letter-spacing="2.500" fill="#fff" text-anchor="middle"><textPath href="#patoArco" startOffset="50%">TIENDITA</textPath></text>' +
    '<g fill="#C9A24B"><path transform="translate(15,94) scale(.5)" d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.4 1.1 5.4 3.2 2-2.1 3.4-3.2 5.4-3.2 3.6 0 5.800 3.700 4.200 7.300C19.500 16.400 12 21 12 21z"/>' +
    '<path transform="translate(173,94) scale(.5)" d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.400 1.100 5.400 3.200 2-2.100 3.400-3.200 5.400-3.200 3.600 0 5.800 3.700 4.200 7.300C19.500 16.400 12 21 12 21z"/></g></svg>';

  var marco = document.createElement('div');
  marco.className = 'pato';
  marco.innerHTML = ARO + '<img class="pato__duck" alt="" decoding="async">';
  logo.parentNode.insertBefore(marco, logo);
  logo.style.display = 'none';
  var duck = marco.querySelector('.pato__duck');
  var tam = window.innerWidth <= 400 ? 130 : 150;
  marco.style.cssText = 'position:relative;width:' + tam + 'px;height:' + tam + 'px;margin:34px auto 16px;';
  marco.firstChild.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;';
  duck.style.cssText = 'position:absolute;left:50%;bottom:-6px;max-height:' + Math.round(tam * .79) + 'px;max-width:' + Math.round(tam) + 'px;width:auto;height:auto;pointer-events:none;transform-origin:50% 90%;';
  var poseActual = '';

  function azar(a, b) { return a + Math.random() * (b - a); }
  function una(lista) { return lista[Math.floor(Math.random() * lista.length)]; }

  // Cambio de pose: se achata, cambia la imagen y rebota (3 cuadros)
  var cambio = 0;   // 0 = normal; 1..3 = animando
  var proxima = '';
  function cambiarPose() {
    do { proxima = una(POSES); } while (proxima === poseActual);
    cambio = 1; giroIni = 0;
    setTimeout(cambiarPose, azar(4500, 8500));
  }
  function ponerPose(n) {
    poseActual = n;
    duck.src = './mascota/' + n + '.webp';
    if (CON_CORAZONES[n]) setTimeout(corazones, 500);
  }

  function corazones() {
    var cuantos = Math.round(azar(3, 6));
    for (var i = 0; i < cuantos; i++) {
      (function (i) {
        setTimeout(function () {
          var h = document.createElement('span');
          h.className = 'pato__corazon';
          h.innerHTML = CORAZON;
          h.style.left = azar(12, 88) + '%';
          h.style.setProperty('--dx', Math.round(azar(-36, 36)) + 'px');
          h.style.setProperty('--tam', Math.round(azar(16, 28)) + 'px');
          h.style.animationDuration = azar(1.8, 2.6) + 's';
          marco.appendChild(h);
          setTimeout(function () { h.remove(); }, 2800);
        }, i * 200);
      })(i);
    }
  }

  // Respiracion suave y natural (sin temblores) + giro de papel al cambiar de pose, como en Paper Mario
  var t0 = performance.now();
  var giroIni = 0, giroHecho = false;
  var DUR_GIRO = 560;
  function facil(x) { return x * x * (3 - 2 * x); }
  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    var t = (ahora - t0) / 1000;
    var resp = Math.sin(t * 1.5);                 // respiracion lenta
    var y = resp * 2.2;
    var rot = Math.sin(t * 0.7) * 1.1;            // se recarga un poquito de lado a lado
    var sy = 1 + resp * 0.012, sx = 1 - resp * 0.006;
    var giro = 0;
    if (cambio) {
      if (!giroIni) { giroIni = ahora; giroHecho = false; }
      var p = (ahora - giroIni) / DUR_GIRO;
      if (p >= 1) { cambio = 0; giroIni = 0; }
      else if (p < .5) giro = 90 * facil(p * 2);
      else { if (!giroHecho) { ponerPose(proxima); giroHecho = true; } giro = -90 * (1 - facil((p - .5) * 2)); }
    }
    duck.style.transform = 'translate(-50%,' + y.toFixed(2) + 'px) perspective(520px) rotateY(' + giro.toFixed(1) + 'deg) rotate(' + rot.toFixed(2) + 'deg) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
    marco.firstChild.style.transform = 'rotate(' + (Math.sin(t * 0.5) * -0.8).toFixed(2) + 'deg)';
  }
  ponerPose('corazones');
  requestAnimationFrame(cuadro);
  setTimeout(cambiarPose, azar(3000, 5000));
})();
