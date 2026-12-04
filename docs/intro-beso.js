/* Intro de la pantalla de inicio: el pato lanza un beso, el corazon crece como si viniera de lejos hasta llenar toda la
   pantalla de rosa, y el rosa se desvanece para mostrar el login. Una vez por sesion (con ?intro=1 se fuerza).
   Cuadros del beso: mascota/beso/b_01..b_08. Tocar la pantalla lo salta. */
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
  var N = 8, MS = 105;
  function cuadro(i) { return './mascota/beso/b_0' + i + '.webp'; }
  function azar(a, b) { return a + Math.random() * (b - a); }

  var capa = document.createElement('div');
  capa.style.cssText = 'position:fixed;inset:0;z-index:9000;overflow:hidden;touch-action:none;background:linear-gradient(160deg,#7a0a45,#3c0820)';
  document.body.appendChild(capa);

  var cargadas = 0, listo = false, fin = false;
  var imgs = [];
  for (var i = 1; i <= N; i++) { var im = new Image(); im.onload = function () { cargadas++; if (cargadas === N && !listo) empezar(); }; im.src = cuadro(i); imgs.push(im); }
  setTimeout(function () { if (!listo) terminar(true); }, 3000);   // si los dibujos no llegan, no estorba

  function terminar(rapido) {
    if (fin) return; fin = true;
    liberar();                                     // el login aparece a la vez que el rosa se va (cruce suave)
    try { window.dispatchEvent(new Event('tiendita-intro-fin')); } catch (_) {}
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
    var ico = document.querySelector('.pato') || document.querySelector('.login__logo');
    var r = ico ? ico.getBoundingClientRect() : null;
    var alto, ancho = 0, izq, arr;
    if (r && r.width > 20) {
      var icx = (r.left + r.width / 2) / z, icy = (r.top + r.height / 2) / z;
      alto = Math.max(110, Math.min(r.height / z * 1.05, 190)); ancho = alto * RATIO;
      izq = icx - ancho * 0.48; arr = icy - alto * 0.50;
    } else {
      alto = Math.max(120, Math.min(H * 0.26, 190)); ancho = alto * RATIO;
      izq = (W - ancho) / 2; arr = (H - alto) / 2 - H * 0.03;
    }
    var duck = document.createElement('img');
    duck.alt = ''; duck.draggable = false; duck.src = cuadro(1);
    duck.style.cssText = 'position:absolute;left:' + izq + 'px;top:' + arr + 'px;height:' + alto + 'px;width:auto;opacity:0;pointer-events:none;filter:drop-shadow(0 4px 10px rgba(40,0,20,.35));-webkit-mask-image:linear-gradient(to right,#000 90%,transparent 99%);mask-image:linear-gradient(to right,#000 90%,transparent 99%)';
    capa.appendChild(duck);
    duck.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 320, easing: 'ease-out', fill: 'forwards' });

    var t = 380;                                              // el primer cuadro se queda un momento
    for (var k = 2; k <= N; k++) (function (k) { setTimeout(function () { if (!fin) duck.src = cuadro(k); }, t + (k - 2) * MS); })(k);
    var tCor = t + (N - 2) * MS + 60;                         // cuando aparece el corazon grande del cuadro 8
    setTimeout(function () { if (!fin) crecer(izq, arr, ancho, alto); }, tCor);
  }

  function crecer(izq, arr, ancho, alto) {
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
      { transform: 'translate(0,0) scale(1)' },
      { transform: 'translate(' + (dx * .35).toFixed(0) + 'px,' + (dy * .35).toFixed(0) + 'px) scale(' + (S * .12).toFixed(2) + ')', offset: .45 },
      { transform: 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(' + S.toFixed(2) + ')' }
    ], { duration: DUR, easing: 'cubic-bezier(.45,.02,.8,.5)', fill: 'forwards' });         // acelera: se acerca a la camara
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
    setTimeout(function () { terminar(false); }, DUR + 120);
  }
})();
