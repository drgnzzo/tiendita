/* Intro de la pantalla de inicio: el pato lanza un beso, el corazon crece como si viniera de lejos hasta llenar toda la
   pantalla de rosa, y el rosa se desvanece para mostrar el login. Una vez por sesion (con ?intro=1 se fuerza).
   Cuadros del beso: mascota/beso/b_01..b_08 (con fundido entre ellos; el corazon nace del ultimo y la camara se acerca con el pato). Tocar la pantalla lo salta. */
(function () {
  'use strict';
  function liberar() { document.documentElement.classList.remove('intro-pend'); }   // muestra el login (con fundido, ver index.html)
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { liberar(); return; }
  var forzar = /[?&]intro=1/.test(location.search);
  try { if (!forzar && sessionStorage.getItem('tiendita_intro_beso')) { liberar(); return; } } catch (_) {}
  if (!document.body || !document.body.animate) { liberar(); return; }
  window.__introBeso = true;                       // pato-inicio.js espera el final del intro para soltar sus corazones
  try { sessionStorage.setItem('tiendita_intro_beso', '1'); } catch (_) {}

  var CORAZON = '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="ibg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdbe8"/><stop offset="1" stop-color="#ff8fb5"/></linearGradient></defs><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2 0 3.4 1.1 5.4 3.2 2-2.1 3.4-3.2 5.4-3.2 3.6 0 5.800 3.700 4.200 7.300C19.500 16.400 12 21 12 21z" fill="url(#ibg)" stroke="#fff" stroke-width=".6" stroke-linejoin="round"/></svg>';
  var CX = 0.789, CY = 0.579, CW = 0.313, RATIO = 1.0727;   // donde esta el corazon en el cuadro 8 (fracciones del dibujo)
  var N = 8, MS = 82;
  var MIDB = { 1: 1, 5: 1, 6: 1, 7: 1 };              // cuadros intermedios h_0N (a medio camino entre N y N+1)
  function cuadro(i) { return './mascota/beso/b_0' + i + '.webp?v=2'; }
  function medio(i) { return './mascota/beso/h_0' + i + '.webp?v=2'; }
  function azar(a, b) { return a + Math.random() * (b - a); }

  var capa = document.createElement('div');
  capa.style.cssText = 'position:fixed;inset:0;z-index:9000;overflow:hidden;touch-action:none;background:linear-gradient(160deg,#7a0a45,#3c0820)';
  document.body.appendChild(capa);

  var cargadas = 0, listo = false, fin = false, TOTAL = N + Object.keys(MIDB).length;
  var imgs = [], objetivo = null, capaPato = null;
  function alcargar() { cargadas++; if (cargadas === TOTAL && !listo) empezar(); }
  for (var i = 1; i <= N; i++) { var im = new Image(); im.onload = alcargar; im.onerror = alcargar; im.src = cuadro(i); imgs.push(im); if (MIDB[i]) { var hm = new Image(); hm.onload = alcargar; hm.onerror = alcargar; hm.src = medio(i); imgs.push(hm); } }
  setTimeout(function () { if (!listo) terminar(true); }, 3000);   // si los dibujos no llegan, no estorba

  function terminar(rapido) {
    if (fin) return; fin = true;
    liberar();                                     // el login aparece a la vez que el rosa se va (cruce suave)
    try { window.dispatchEvent(new Event('tiendita-intro-fin')); } catch (_) {}
    if (rapido && capaPato) { capaPato.remove(); capaPato = null; }
    var a = capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: rapido ? 250 : 800, easing: 'ease-in-out', fill: 'forwards' });
    a.onfinish = function () { capa.remove(); };
  }
  // Nunca estorba: la capa deja pasar los clics y cualquier toque o tecla la quita al instante
  capa.style.pointerEvents = 'none';
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { terminar(true); }, { once: true, passive: true, capture: true }); });

  function empezar() {
    listo = true;
    var W = capa.offsetWidth || window.innerWidth, H = capa.offsetHeight || window.innerHeight;   // en el espacio de la capa (con zoom no es innerWidth)
    // El pato del beso aparece sobre el icono del logo (el circulo de TIENDITA), no en el centro de la pantalla
    var z = capa.offsetWidth ? capa.getBoundingClientRect().width / capa.offsetWidth : 1;   // el zoom de pantallas grandes
    var alto, ancho = 0, izq, arr;
    var ico = document.querySelector('.pato') || document.querySelector('.login__logo');
    var r = ico ? ico.getBoundingClientRect() : null;
    // Destino final: la cabeza del pato del login (para que el pato "aterrice" justo sobre el del logo)
    if (r && r.width > 20) {
      var tam = r.width / z, wL = .79 * tam * 190 / 300, hL = .79 * tam;
      objetivo = { x: (r.left + r.width / 2) / z - wL / 2 + .46 * wL, y: r.bottom / z + 6 - hL + .425 * hL, w: .415 * wL / .61 * (wL / (.79 * tam * 190 / 300)) };
      objetivo.w = .83 * wL / .61;                              // ancho del dibujo del beso cuando ya es pequeno (cabeza = cabeza del logo)
    }
    // El pato aparece grande y completo (el dibujo se sale un poco por abajo de la pantalla), con el corazon naciendo de su mano
    ancho = Math.min(W * 1.04, H * 0.66 * RATIO, 700); alto = ancho / RATIO;
    izq = (W - ancho) * 0.32; arr = H - alto * 0.9;
    // Todo el pato vive en un grupo: asi la "camara" se acerca al corazon junto con el pato (una sola escena)
    var grupo = document.createElement('div');
    grupo.style.cssText = 'position:absolute;inset:0;pointer-events:none;will-change:transform,opacity';
    capa.appendChild(grupo);
    var estilo = 'position:absolute;left:' + izq + 'px;top:' + arr + 'px;height:' + alto + 'px;width:auto;opacity:0;pointer-events:none;filter:drop-shadow(0 4px 10px rgba(40,0,20,.35));-webkit-mask-image:linear-gradient(to right,#000 90%,transparent 99%);mask-image:linear-gradient(to right,#000 90%,transparent 99%)';
    var actuales = [];
    var vida = document.createElement('div');                 // respira y balancea la cabeza muy poquito mientras espera
    vida.style.cssText = 'position:absolute;inset:0;pointer-events:none;transform-origin:' + (izq + ancho * .5) + 'px ' + (arr + alto) + 'px';
    grupo.appendChild(vida);
    if (vida.animate) vida.animate([
      { transform: 'rotate(-.6deg) scale(1,1)' },
      { transform: 'rotate(.5deg) scale(1.004,1.012)' }
    ], { duration: 1500, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    function mostrar(src, dur) {                     // cada cuadro entra con fundido sobre el anterior (el anterior sigue opaco debajo: sin huecos)
      var im = document.createElement('img');
      im.alt = ''; im.draggable = false; im.decoding = 'sync'; im.src = src; im.style.cssText = estilo;
      vida.appendChild(im);
      var an = im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: 'ease-out', fill: 'forwards' });
      an.onfinish = function () { while (actuales.length) { var v = actuales.shift(); if (v.parentNode) v.remove(); } actuales.push(im); };
      return im;
    }
    var primero = mostrar(cuadro(1), 200);
    primero.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out', fill: 'forwards' });

    var t = 140;                                              // el primer cuadro se queda un momento
    for (var k = 2; k <= N; k++) (function (k, c) {
      if (MIDB[k - 1]) {                                      // con cuadro intermedio: primero el medio, luego el siguiente
        setTimeout(function () { if (!fin) mostrar(medio(k - 1), MS * .5); }, c);
        setTimeout(function () { if (!fin) mostrar(cuadro(k), MS * .6); }, c + MS * .45);
      } else setTimeout(function () { if (!fin) mostrar(cuadro(k), MS * .8); }, c);
      t += MIDB[k - 1] ? MS * 1.2 : MS;
    })(k, t);
    var tCor = t - MS - 50;                                   // el corazon nace un poco antes de terminar el cuadro 8, para que no "aparezca" de golpe
    setTimeout(function () { if (!fin) crecer(izq, arr, ancho, alto, grupo); }, tCor);
  }

  function crecer(izq, arr, ancho, alto, grupo) {
    var W = capa.offsetWidth || window.innerWidth, H = capa.offsetHeight || window.innerHeight;   // en el espacio de la capa (con zoom no es innerWidth)
    var hw = ancho * CW * 1.12, cx = izq + ancho * CX, cy = arr + alto * CY;
    var S = Math.hypot(W, H) / hw * 1.15, DUR = 1350;
    var inundar = document.createElement('div');             // el rosa que llena las esquinas que el corazon no alcanza
    inundar.style.cssText = 'position:absolute;inset:0;opacity:0;background:radial-gradient(circle at ' + (cx / W * 100).toFixed(0) + '% ' + (cy / H * 100).toFixed(0) + '%,#ffffff 0%,#fff0f6 25%,#ffd3e3 65%,#ffb8d1 100%)';
    capa.appendChild(inundar);
    var h = document.createElement('div');
    h.innerHTML = CORAZON;
    h.style.cssText = 'position:absolute;left:' + (cx - hw / 2) + 'px;top:' + (cy - hw / 2) + 'px;width:' + hw + 'px;height:' + hw + 'px;pointer-events:none;will-change:transform';
    h.firstChild.style.cssText = 'width:100%;height:100%;display:block';
    capa.appendChild(h);
    var dx = W / 2 - cx, dy = H / 2 - cy;
    h.animate([
      { transform: 'translate(0,0) scale(.55)', opacity: 0 },
      { transform: 'translate(0,0) scale(1.08)', opacity: 1, offset: .07 },
      { transform: 'translate(0,0) scale(1)', opacity: 1, offset: .13 },
      { transform: 'translate(' + (dx * .35).toFixed(0) + 'px,' + (dy * .35).toFixed(0) + 'px) scale(' + (S * .12).toFixed(2) + ')', offset: .45 },
      { transform: 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(' + S.toFixed(2) + ')' }
    ], { duration: DUR, easing: 'cubic-bezier(.45,.02,.8,.5)', fill: 'forwards' });         // acelera: se acerca a la camara
    // el pato se queda donde esta (el corazon pasa por delante); luego reaparece sobre el rosa y camina hacia el logo
    setTimeout(function () { if (!fin) caminar(izq, arr, ancho, alto, grupo); }, DUR * .8);
    inundar.animate([{ opacity: 0 }, { opacity: .96 }], { duration: DUR * .5, delay: DUR * .5, easing: 'ease-in', fill: 'forwards' });
    // corazoncitos claros que flotan sobre el rosa (como el ultimo cuadro de la referencia)
    setTimeout(function () {
      if (fin) return;
      for (var i = 0; i < 8; i++) {
        var c = document.createElement('div'), t = Math.round(azar(18, 70));
        c.innerHTML = CORAZON; c.style.cssText = 'position:absolute;left:' + azar(2, 92).toFixed(0) + '%;top:' + azar(4, 88).toFixed(0) + '%;width:' + t + 'px;height:' + t + 'px;opacity:0;filter:saturate(.5) brightness(1.2)';
        c.firstChild.style.cssText = 'width:100%;height:100%;display:block';
        capa.appendChild(c);
        c.animate([{ opacity: 0, transform: 'scale(.3)' }, { opacity: .55, transform: 'scale(1)', offset: .4 }, { opacity: .45, transform: 'translateY(-14px) scale(1.05)' }], { duration: 900, delay: azar(0, 260), fill: 'forwards', easing: 'ease-out' });
      }
    }, DUR * .78);
    setTimeout(function () { terminar(false); }, DUR + 140);
  }

  // Fase 2: el pato (sonriendo, sin corazon) reaparece sobre el rosa y se aleja hacia el centro, mas y mas pequeno,
  // como hacia un punto de fuga, hasta quedar justo encima del pato del login (que ya esta ahi debajo) y desvanecerse en el.
  function caminar(izq, arr, ancho, alto, grupo) {
    if (fin || !objetivo) return;
    capaPato = document.createElement('div');
    capaPato.style.cssText = 'position:fixed;inset:0;z-index:9001;overflow:hidden;pointer-events:none';
    document.body.appendChild(capaPato);
    var im = document.createElement('img');
    im.alt = ''; im.draggable = false; im.decoding = 'sync'; im.src = cuadro(1);
    var hx = ancho * .516, hy = alto * .585;                  // la "banda de la cabeza" del dibujo: de aqui se mide todo
    im.style.cssText = 'position:absolute;left:' + izq + 'px;top:' + arr + 'px;width:' + ancho + 'px;height:' + alto + 'px;opacity:0;transform-origin:' + hx + 'px ' + hy + 'px;filter:drop-shadow(0 4px 10px rgba(40,0,20,.3));-webkit-mask-image:linear-gradient(to right,#000 90%,transparent 99%);mask-image:linear-gradient(to right,#000 90%,transparent 99%)';
    capaPato.appendChild(im);
    var s = objetivo.w / ancho;                               // escala final
    var dx = objetivo.x - (izq + hx), dy = objetivo.y - (arr + hy);
    var WALK = 1150, pasos = 7, kf = [], base;
    function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
    for (var i = 0; i <= pasos; i++) {
      var p = i / pasos, e = ease(p), sc = 1 + (s - 1) * e;
      var bob = (i % 2 ? -1 : 1) * (1 - p) * 7, giro = i === pasos ? 0 : (i % 2 ? 1 : -1) * 3.5 * (1 - p * .6);
      kf.push({ transform: 'translate(' + (dx * e).toFixed(1) + 'px,' + (dy * e + bob).toFixed(1) + 'px) scale(' + sc.toFixed(4) + ') rotate(' + giro.toFixed(1) + 'deg)', offset: p, easing: 'linear' });
    }
    im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: 'forwards', easing: 'ease-out' });
    setTimeout(function () { grupo.style.display = 'none'; }, 280);   // el pato del beso (con su corazon pintado) se retira: queda solo el que camina
    var mov = im.animate(kf, { duration: WALK, delay: 140, fill: 'both', easing: 'linear' });
    // al llegar, el pato pequeno se funde con el del login
    setTimeout(function () {
      var f = im.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards', easing: 'ease-in' });
      f.onfinish = function () { if (capaPato) { capaPato.remove(); capaPato = null; } };
    }, 140 + WALK - 120);
  }

})();
