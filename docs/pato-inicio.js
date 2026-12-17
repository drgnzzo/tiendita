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
  // Cuadros intermedios (h_NN = a medio camino entre NN y NN+1): mas cuadros = movimiento mas natural
  var MIDS = {};
  [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 22, 23].forEach(function (n) { MIDS[n] = 1; });
  function medio(n) { return './mascota/logo/h_' + (n < 10 ? '0' : '') + n + '.webp'; }

  var CORAZON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.4 1.1 5.4 3.2 2-2.1 3.4-3.2 5.4-3.2 3.6 0 5.8 3.700 4.200 7.300C19.500 16.400 12 21 12 21z"/></svg>';
  var ARO = '<svg class="pato__aro" viewBox="0 0 200 200" aria-hidden="true">' +
    '<circle cx="100" cy="100" r="95" fill="none" stroke="#C9A24B" stroke-width="4"/><circle cx="100" cy="100" r="79" fill="none" stroke="#B5202B" stroke-width="28"/>' +
    '<circle cx="100" cy="100" r="64" fill="none" stroke="#C9A24B" stroke-width="2"/>' +   // el centro queda transparente: lo que hay detras se ve, sin huecos blancos

    '<defs><path id="patoArco" d="M 22.500,100 A 77.500,77.500 0 0 1 177.500,100"/></defs>' +
    '<text font-family="Inter,Arial,sans-serif" font-weight="800" font-size="17" letter-spacing="2.500" fill="#fff" text-anchor="middle"><textPath href="#patoArco" startOffset="50%">TIENDITA</textPath></text>' +
    '<g fill="#C9A24B"><path transform="translate(15,94) scale(.5)" d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.4 1.1 5.4 3.2 2-2.1 3.4-3.2 5.4-3.2 3.6 0 5.800 3.700 4.200 7.300C19.500 16.400 12 21 12 21z"/>' +
    '<path transform="translate(173,94) scale(.5)" d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.400 1.100 5.400 3.200 2-2.100 3.400-3.200 5.400-3.200 3.600 0 5.800 3.700 4.200 7.300C19.500 16.400 12 21 12 21z"/></g></svg>';

  var marco = document.createElement('div');
  marco.className = 'pato';
  marco.innerHTML = ARO;
  // Capa de "vida": una respiracion y un balanceo de cabeza casi invisibles, solo con transform (casi no cuesta fps)
  var vida = document.createElement('div');
  vida.style.cssText = 'position:absolute;inset:0;pointer-events:none;transform-origin:50% 96%;will-change:transform';
  marco.appendChild(vida);
  if (!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) && vida.animate) {
    vida.animate([
      { transform: 'rotate(-.7deg) scale(1,1)' },
      { transform: 'rotate(.2deg) scale(1.004,1.013)', offset: .5 },
      { transform: 'rotate(.7deg) scale(1,1)' }
    ], { duration: 5200, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }
  logo.parentNode.insertBefore(marco, logo);
  logo.style.display = 'none';
  // Un <img> por cada cuadro, todos apilados y ya cargados: se cambia de cuadro solo con visibility. Asi nunca hay un instante en blanco.
  var pila = {}, duck = null, espejoAct = false;
  function crear(src) {
    var im = document.createElement('img');
    im.className = 'pato__duck'; im.alt = ''; im.draggable = false; im.decoding = 'sync'; im.src = src;
    im.style.visibility = 'hidden';
    vida.appendChild(im); pila[src] = im; return im;
  }
  for (var k = 1; k <= 30; k++) { crear(cuadro(k)); if (MIDS[k]) crear(medio(k)); }
  function mostrar(src, espejo) {
    var nuevo = pila[src]; if (!nuevo) return;
    nuevo.style.transform = espejo ? 'translate(-50%, 0) scaleX(-1)' : '';
    nuevo.style.visibility = 'visible';
    if (duck && duck !== nuevo) { duck.style.visibility = 'hidden'; duck.style.transform = ''; }
    duck = nuevo;
  }
  var tam = window.innerWidth <= 400 ? 130 : 150;
  marco.style.cssText = 'position:relative;width:' + tam + 'px;height:' + tam + 'px;margin:34px auto 16px;';
  marco.firstChild.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;';
  var estiloDuck = 'max-height:' + Math.round(tam * .79) + 'px;max-width:' + Math.round(tam) + 'px;';
  Object.keys(pila).forEach(function (k) { pila[k].style.cssText = 'position:absolute;left:50%;bottom:-6px;' + estiloDuck + 'width:auto;height:auto;pointer-events:none;transform-origin:50% 90%;visibility:hidden;'; });

  function azar(a, b) { return a + Math.random() * (b - a); }

  // Los corazones salen del centro del pato hacia toda la pantalla y se desvanecen (como un mini intro).
  // Cada vez cambia el estilo, el rumbo, el tamano y la distancia: nunca sale igual dos veces.
  var COLORES = ['#ff4f8b', '#ff7aa8', '#ffffff', '#ffc2d6', '#e8305f', '#f6c453'];
  var capaCor = document.createElement('div');
  capaCor.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:5;overflow:hidden';
  document.body.appendChild(capaCor);
  var ultimoEstilo = '';
  // modo 'click': al tocar al patito salen mas despacio y duran mas; solo transform y opacity (fluido, no traba la pagina)
  function corazones(modo) {
    if (!capaCor.animate) return;
    // Tantos clicks como quiera: si ya hay muchos corazones, se retiran los mas viejos en vez de ignorar el toque
    if (capaCor.children.length > (modo === 'click' ? 150 : 40)) { if (modo !== 'click') return; for (var q = 0; q < 24 && capaCor.firstChild; q++) capaCor.removeChild(capaCor.firstChild); }
    var largo = modo === 'click';
    var z = capaCor.offsetWidth ? capaCor.getBoundingClientRect().width / capaCor.offsetWidth : 1;   // zoom de pantallas grandes
    var r = duck.getBoundingClientRect(), W = capaCor.offsetWidth || window.innerWidth, H = capaCor.offsetHeight || window.innerHeight;
    var ox = (r.left + r.width / 2) / z, oy = (r.top + r.height * 0.35) / z;
    var estilos = ['anillo', 'abanico', 'rafaga', 'lluvia'].filter(function (e) { return e !== ultimoEstilo; });
    var estilo = estilos[Math.floor(Math.random() * estilos.length)]; ultimoEstilo = estilo;
    var n = Math.round(largo ? azar(9, 13) * (capaCor.children.length > 70 ? .6 : 1) : azar(10, 17)), alcance = Math.max(W, H) * azar(.55, .85);   // llegan hasta las orillas
    var a0 = azar(0, Math.PI * 2), abre = azar(Math.PI * .7, Math.PI * 1.3);
    for (var i = 0; i < n; i++) {
      var ang, dist = alcance * azar(.45, 1);
      if (estilo === 'anillo') ang = a0 + i / n * Math.PI * 2 + azar(-.25, .25);
      else if (estilo === 'abanico') { ang = a0 + (i / (n - 1) - .5) * abre + azar(-.12, .12); }
      else if (estilo === 'rafaga') { ang = a0 + azar(-.35, .35) + (Math.random() < .5 ? 0 : Math.PI); dist *= azar(.7, 1.15); }
      else { ang = -Math.PI / 2 + azar(-1.2, 1.2); dist *= azar(.5, 1); }
      var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist * (estilo === 'lluvia' ? 1 : .8);
      if (estilo === 'lluvia') dy -= azar(20, 80);
      var tam = Math.round(azar(14, 26)), dur = largo ? azar(2600, 4200) : azar(1800, 3000), esp = azar(0, largo ? 700 : 500), giro = azar(-30, 30), crece = azar(3, 6.5);   // empiezan diminutos y crecen: parecen venir de lejos
      var h = document.createElement('span');
      h.innerHTML = CORAZON;
      h.style.cssText = 'position:absolute;left:' + (ox - tam / 2).toFixed(0) + 'px;top:' + (oy - tam / 2).toFixed(0) + 'px;width:' + tam + 'px;height:' + tam + 'px;color:' + COLORES[Math.floor(Math.random() * COLORES.length)] + ';opacity:0;will-change:transform,opacity';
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

  // Repertorio: cada movimiento es una lista de pasos [primer cuadro, ultimo cuadro, opciones]. Se combinan los mismos 30 cuadros:
  // parpadeo doble, ladear con pausa, ladear al otro lado (espejo), sonrisa con corazones, respirar y parpadear, etc.
  // pausa: se queda quieto en el ultimo cuadro (ms); espejo: voltea el dibujo; cor: suelta corazones.
  var REP = {
    respirar:        { p: 2,   s: [[1, 8]] },
    parpadeo:        { p: 3,   s: [[9, 16]] },
    parpadeoDoble:   { p: 1.6, s: [[9, 16, { pausa: 220 }], [9, 16]] },
    ladear:          { p: 2,   s: [[17, 24]] },
    ladearPausa:     { p: 1.6, s: [[17, 21, { pausa: 1100 }], [22, 24]] },
    ladearEspejo:    { p: 2,   s: [[17, 24, { espejo: 1 }]] },
    ladearAmbos:     { p: 1.2, s: [[17, 24, { pausa: 350 }], [17, 24, { espejo: 1 }]] },
    sonrisa:         { p: 1.6, s: [[25, 30, { cor: 1 }]] },
    sonrisaPausa:    { p: 1.2, s: [[25, 27, { pausa: 900, cor: 1 }], [28, 30]] },
    respirarParpadeo:{ p: 1.5, s: [[1, 8, { pausa: 250 }], [9, 16]] },
    parpadeoSonrisa: { p: 1.2, s: [[9, 16, { pausa: 300 }], [25, 30, { cor: 1 }]] }
  };
  var ultimo = '', ocupado = false, tDesc = 0;
  function elegir() {
    var tot = 0, n;
    for (n in REP) if (n !== ultimo) tot += REP[n].p;
    var r = Math.random() * tot;
    for (n in REP) { if (n === ultimo) continue; r -= REP[n].p; if (r <= 0) return n; }
    return 'respirar';
  }
  // Quieto varios segundos -> un movimiento rapido cuadro por cuadro -> quieto otra vez. Nunca repite el mismo dos veces seguidas.
  function reproducir(nombre) {
    var pasos = REP[nombre].s, k = 0, fps = azar(11, 14);
    ultimo = nombre; ocupado = true; clearTimeout(tDesc);
    (function tramo() {
      var t = pasos[k], op = t[2] || {}, i = t[0];
      var esp = !!op.espejo;
      if (op.cor) setTimeout(corazones, 350);
      (function paso() {
        mostrar(cuadro(i), esp);
        if (i < t[1]) {
          var d = 1000 / fps, sig = i; i++;
          if (MIDS[sig]) { setTimeout(function () { mostrar(medio(sig), esp); }, d / 2); }   // cuadro intermedio a media espera
          setTimeout(paso, d);
        }
        else if (++k < pasos.length) setTimeout(tramo, (op.pausa || 0) + 1000 / fps);
        else setTimeout(function () { mostrar(cuadro(REPOSO), false); ocupado = false; descansar(); }, (op.pausa || 0) + 1000 / fps);
      })();
    })();
  }
  function descansar() { clearTimeout(tDesc); tDesc = setTimeout(function () { reproducir(elegir()); }, azar(3200, 6500)); }

  // Reacciona al raton (pasar por encima) y al toque en celular o tablet. Si esta en medio de un movimiento, espera; no se amontona.
  var ultimaReaccion = 0;
  function reaccionar(toque) {
    var ahora = performance.now();
    if (ocupado || ahora - ultimaReaccion < (toque ? 700 : 1800)) return;
    ultimaReaccion = ahora;
    var lista = toque ? ['sonrisa', 'sonrisaPausa', 'ladearAmbos'] : ['ladear', 'ladearEspejo', 'parpadeo', 'sonrisa'];
    reproducir(lista[Math.floor(Math.random() * lista.length)]);
  }
  marco.style.cursor = 'pointer';
  marco.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') reaccionar(false); });
  var ultimoClick = 0;
  marco.addEventListener('pointerdown', function (e) {
    var ahora = performance.now();
    if (ahora - ultimoClick > 60) { ultimoClick = ahora; corazones('click'); }   // corazones en cada toque (con un respiro para no amontonar)
    reaccionar(e.pointerType !== 'mouse');
  });

  mostrar(cuadro(REPOSO), false);
  // con el intro del beso, los corazones salen justo cuando el rosa se desvanece
  if (window.__introBeso) window.addEventListener('tiendita-intro-fin', function () { setTimeout(corazones, 150); }, { once: true });
  else setTimeout(corazones, 700);
  descansar();
  var t0 = performance.now();
  (function aro(ahora) { requestAnimationFrame(aro); marco.firstChild.style.transform = 'rotate(' + (Math.sin((ahora - t0) / 1000 * 0.5) * -0.8).toFixed(2) + 'deg)'; })(t0);
})();
