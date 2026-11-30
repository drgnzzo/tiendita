/* Pato de la pantalla de inicio: el aro de TIENDITA queda fijo y el pato de adentro se mueve cuadro por cuadro
   (12 por segundo, sin desvanecer): se queda quieto unos segundos, hace un movimiento y vuelve a quedarse quieto.
   Los 30 cuadros estan en mascota/logo/ (l_01 a l_30): 1-8 respirar, 9-16 parpadeo, 17-24 ladear la cabeza, 25-30 sonrisa. */
(function () {
  'use strict';
  var logo = document.querySelector('.login__logo');
  if (!logo) return;
  var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (quieto) return;

  var CLIPS = {
    respirar: [1, 8, 0], parpadeo: [9, 16, 0], ladear: [17, 24, 0], sonrisa: [25, 30, 1]   // [primero, ultimo, suelta corazones]
  };
  var FPS = 12, REPOSO = 1;
  function cuadro(n) { return './mascota/logo/l_' + (n < 10 ? '0' : '') + n + '.webp'; }
  for (var k = 1; k <= 30; k++) { var pre = new Image(); pre.src = cuadro(k); }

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

  function azar(a, b) { return a + Math.random() * (b - a); }

  // Los corazones salen del centro del pato hacia toda la pantalla y se desvanecen (como un mini intro).
  // Cada vez cambia el estilo, el rumbo, el tamano y la distancia: nunca sale igual dos veces.
  var COLORES = ['#ff4f8b', '#ff7aa8', '#ffffff', '#ffc2d6', '#e8305f', '#f6c453'];
  var capaCor = document.createElement('div');
  capaCor.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:5;overflow:hidden';
  document.body.appendChild(capaCor);
  var ultimoEstilo = '';
  function corazones() {
    if (!capaCor.animate) return;
    var r = duck.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
    var ox = r.left + r.width / 2, oy = r.top + r.height * 0.35;
    var estilos = ['anillo', 'abanico', 'rafaga', 'lluvia'].filter(function (e) { return e !== ultimoEstilo; });
    var estilo = estilos[Math.floor(Math.random() * estilos.length)]; ultimoEstilo = estilo;
    var n = Math.round(azar(10, 17)), alcance = Math.max(W, H) * azar(.55, .85);   // llegan hasta las orillas
    var a0 = azar(0, Math.PI * 2), abre = azar(Math.PI * .7, Math.PI * 1.3);
    for (var i = 0; i < n; i++) {
      var ang, dist = alcance * azar(.45, 1);
      if (estilo === 'anillo') ang = a0 + i / n * Math.PI * 2 + azar(-.25, .25);
      else if (estilo === 'abanico') { ang = a0 + (i / (n - 1) - .5) * abre + azar(-.12, .12); }
      else if (estilo === 'rafaga') { ang = a0 + azar(-.35, .35) + (Math.random() < .5 ? 0 : Math.PI); dist *= azar(.7, 1.15); }
      else { ang = -Math.PI / 2 + azar(-1.2, 1.2); dist *= azar(.5, 1); }
      var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist * (estilo === 'lluvia' ? 1 : .8);
      if (estilo === 'lluvia') dy -= azar(20, 80);
      var tam = Math.round(azar(14, 26)), dur = azar(1800, 3000), esp = azar(0, 500), giro = azar(-30, 30), crece = azar(3, 6.5);   // empiezan diminutos y crecen: parecen venir de lejos
      var h = document.createElement('span');
      h.innerHTML = CORAZON;
      h.style.cssText = 'position:absolute;left:' + (ox - tam / 2).toFixed(0) + 'px;top:' + (oy - tam / 2).toFixed(0) + 'px;width:' + tam + 'px;height:' + tam + 'px;color:' + COLORES[Math.floor(Math.random() * COLORES.length)] + ';opacity:0;filter:drop-shadow(0 2px 3px rgba(0,0,0,.25))';
      h.firstChild.style.cssText = 'width:100%;height:100%;fill:currentColor;display:block';
      capaCor.appendChild(h);
      var an = h.animate([
        { transform: 'translate(0,0) scale(.08) rotate(0deg)', opacity: 0 },
        { transform: 'translate(' + (dx * .1).toFixed(0) + 'px,' + (dy * .1).toFixed(0) + 'px) scale(.3) rotate(' + (giro * .2).toFixed(0) + 'deg)', opacity: .9, offset: .18 },
        { transform: 'translate(' + (dx * .6).toFixed(0) + 'px,' + (dy * .6).toFixed(0) + 'px) scale(' + (crece * .55).toFixed(2) + ') rotate(' + (giro * .7).toFixed(0) + 'deg)', opacity: .9, offset: .7 },
        { transform: 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(' + crece.toFixed(2) + ') rotate(' + giro.toFixed(0) + 'deg)', opacity: 0 }
      ], { duration: dur, delay: esp, easing: 'cubic-bezier(.45,.05,.85,.55)', fill: 'both' });   // acelera hacia afuera, como si se acercaran
      an.onfinish = (function (el) { return function () { el.remove(); }; })(h);
    }
  }

  // Quieto varios segundos -> un movimiento rapido cuadro por cuadro -> quieto otra vez. Nunca repite el mismo dos veces seguidas.
  var ultimo = '';
  function elegir() {
    var peso = { respirar: 2, parpadeo: 3, ladear: 2, sonrisa: 1.5 }, tot = 0, n;
    for (n in peso) if (n !== ultimo) tot += peso[n];
    var r = Math.random() * tot;
    for (n in peso) { if (n === ultimo) continue; r -= peso[n]; if (r <= 0) return n; }
    return 'respirar';
  }
  function reproducir(nombre) {
    var c = CLIPS[nombre], i = c[0];
    ultimo = nombre;
    if (c[2]) setTimeout(corazones, 350);
    (function paso() {
      duck.src = cuadro(i);
      if (i < c[1]) { i++; setTimeout(paso, 1000 / FPS); }
      else setTimeout(function () { duck.src = cuadro(REPOSO); descansar(); }, 1000 / FPS);
    })();
  }
  function descansar() { setTimeout(function () { reproducir(elegir()); }, azar(3500, 7000)); }

  duck.src = cuadro(REPOSO);
  // con el intro del beso, los corazones salen justo cuando el rosa se desvanece
  if (window.__introBeso) window.addEventListener('tiendita-intro-fin', function () { setTimeout(corazones, 150); }, { once: true });
  else setTimeout(corazones, 700);
  descansar();
  var t0 = performance.now();
  (function aro(ahora) { requestAnimationFrame(aro); marco.firstChild.style.transform = 'rotate(' + (Math.sin((ahora - t0) / 1000 * 0.5) * -0.8).toFixed(2) + 'deg)'; })(t0);
})();
