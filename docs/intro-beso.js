/* Intro de la pantalla de inicio: el pato llega corriendo desde la izquierda, lanza el beso (el corazon crece lento y llena la pantalla de rosa),
   se voltea de espaldas, camina hacia el fondo (mas y mas pequeno), se voltea otra vez y queda como el pato del login; el rosa se desvanece suave. Una vez por sesion (con ?intro=1 se fuerza).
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
  var CX = 0.711, CY = 0.4645, CW = 0.2524, RATIO = 320 / 324;   // donde esta el corazon en el cuadro 8 (fracciones del dibujo)
  var N = 8, MS = 82, RUN = 820;                       // RUN: lo que tarda en llegar corriendo desde la izquierda
  var MIDB = { 1: 1, 5: 1, 6: 1, 7: 1 };              // cuadros intermedios h_0N (a medio camino entre N y N+1)
  function cuadro(i) { return './mascota/beso/c_0' + i + '.webp?v=3'; }
  function frente() { return './mascota/logo/l_01.webp'; }
  function medio(i) { return './mascota/beso/d_0' + i + '.webp?v=3'; }
  function azar(a, b) { return a + Math.random() * (b - a); }

  var capa = document.createElement('div');
  capa.style.cssText = 'position:fixed;inset:0;z-index:9000;overflow:hidden;touch-action:none;background:linear-gradient(160deg,#7a0a45,#3c0820)';
  document.body.appendChild(capa);

  var cargadas = 0, listo = false, fin = false, TOTAL = N + Object.keys(MIDB).length;
  var imgs = [], objetivo = null, capaPato = null;
  function alcargar() { cargadas++; if (cargadas === TOTAL && !listo) empezar(); }
  for (var i = 1; i <= N; i++) { var im = new Image(); im.onload = alcargar; im.onerror = alcargar; im.src = cuadro(i); imgs.push(im); if (MIDB[i]) { var hm = new Image(); hm.onload = alcargar; hm.onerror = alcargar; hm.src = medio(i); imgs.push(hm); } }
  var pre = []; (function () { var L = []; for (var q = 0; q <= 10; q++) L.push('g_' + (q < 10 ? '0' : '') + q + '.webp?v=2'); for (q = 0; q <= 9; q++) L.push('h_g0' + q + '.webp?v=2'); for (q = 0; q < 4; q++) L.push('w_' + q + '.webp?v=2'); L.push('l_01.webp'); L.forEach(function (nm) { var im2 = new Image(); im2.src = './mascota/logo/' + nm; pre.push(im2); }); })();
  setTimeout(function () { if (!listo) terminar(true); }, 3000);   // si los dibujos no llegan, no estorba

  function terminar(rapido) {
    if (fin) return; fin = true;
    liberar();                                     // el login aparece a la vez que el rosa se va (cruce suave)
    try { window.dispatchEvent(new Event('tiendita-intro-fin')); } catch (_) {}
    if (rapido && capaPato) { capaPato.remove(); capaPato = null; }
    var a = capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: rapido ? 250 : 1100, easing: 'ease-in-out', fill: 'forwards' });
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
    // El pato es el MISMO del login (mismo lugar, pies en el mismo suelo) pero 22% mas grande, completo, con patas y colita.
    // El dibujo compuesto mide 320x324 y el cuerpo del login (190x300) va dentro, en (70,24).
    var CANVW = 320, CANVH = 324, FX = 70 + 95, ESC = 1.5;      // el pato llega y lanza el beso mas cerca de la camara (1.5x) y despues se aleja hasta el tamano del login
    var tam = (r && r.width > 20) ? r.width / z : (window.innerWidth <= 400 ? 130 : 150);
    var hL = .79 * tam, sc = ESC * hL / 300;
    ancho = CANVW * sc; alto = CANVH * sc;
    var cxL = (r && r.width > 20) ? (r.left + r.width / 2) / z : W / 2, pie = (r && r.width > 20) ? r.bottom / z + 6 : H * .5;
    var pieK = Math.min(pie + H * .07, H - 12);                  // lugar del beso: un poco mas abajo (mas cerca)
    izq = cxL - FX * sc; arr = pieK - alto;
    objetivo = { pie: pie, pieK: pieK, cx: cxL, sL: hL / 300, k: sc / (hL / 300), izq: izq, ancho: ancho, alto: alto };
    // Todo el pato vive en un grupo: asi la "camara" se acerca al corazon junto con el pato (una sola escena)
    var grupo = document.createElement('div');
    grupo.style.cssText = 'position:absolute;inset:0;pointer-events:none;will-change:transform,opacity;transform-origin:' + cxL + 'px 0';
    capa.appendChild(grupo);
    var estilo = 'position:absolute;left:' + izq + 'px;top:' + arr + 'px;height:' + alto + 'px;width:auto;opacity:0;pointer-events:none;filter:drop-shadow(0 3px 6px rgba(40,0,20,.35))';
    var actuales = [];
    var vida = document.createElement('div');                 // respira y balancea la cabeza muy poquito mientras espera
    vida.style.cssText = 'position:absolute;inset:0;pointer-events:none;transform-origin:' + (izq + FX * sc) + 'px ' + (arr + alto) + 'px';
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
    var primero = mostrar(cuadro(1), 40);
    // llega corriendo desde la izquierda: saltitos al correr, frena suave en el centro
    var x0 = -(izq + ancho + 30), nk = 8, run = [];
    for (var q = 0; q <= nk; q++) {
      var pq = q / nk, ex = 1 - Math.pow(1 - pq, 2.2);
      run.push({ transform: 'translate(' + (x0 * (1 - ex)).toFixed(1) + 'px,' + (q === nk ? 0 : (q % 2 ? -9 : 0) * (1 - pq * .7)).toFixed(1) + 'px)', offset: pq });
    }
    grupo.animate(run, { duration: RUN, easing: 'linear', fill: 'backwards' });
    var t = RUN + 140;                                              // el primer cuadro se queda un momento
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
    var S = Math.hypot(W, H) / hw * 1.15, DUR = 2700;   // lento: dura lo mismo que el giro y la caminata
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
    setTimeout(function () { if (!fin) caminar(izq, arr, ancho, alto, grupo); }, 380);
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
  }

  // Fase 2: despues del beso el pato gira 180 grados con varios cuadros (primero la cabeza, luego el cuerpo) y queda de espaldas,
  // camina hacia el fondo (mas y mas pequeno, moviendo las patitas) hasta el lugar del pato del login, gira otra vez en el mismo sentido y queda de frente.
  function gq(n) { return './mascota/logo/g_' + (n < 10 ? '0' : '') + n + '.webp?v=2'; }
  function hq(n) { return './mascota/logo/h_g0' + n + '.webp?v=2'; }
  function wq(n) { return './mascota/logo/w_' + n + '.webp?v=2'; }
  function caminar(izq, arr, ancho, alto, grupo) {
    if (fin || !objetivo) return;
    var o = objetivo, sL = o.sL, k = o.k, dy = o.pieK - o.pie;
    capaPato = document.createElement('div');
    capaPato.style.cssText = 'position:fixed;inset:0;z-index:9001;overflow:hidden;pointer-events:none';
    document.body.appendChild(capaPato);
    var sp = document.createElement('div');                      // el pato: todos sus cuadros apilados, se ve uno a la vez
    sp.style.cssText = 'position:absolute;left:' + (o.cx - 95 * sL) + 'px;top:' + (o.pie - 300 * sL) + 'px;width:' + (190 * sL) + 'px;height:' + (300 * sL) + 'px;transform-origin:' + (95 * sL) + 'px ' + (300 * sL) + 'px;filter:drop-shadow(0 3px 6px rgba(40,0,20,.3));will-change:transform,opacity';
    capaPato.appendChild(sp);
    var todos = [], act = null;
    function crear(src, espejo) {
      var im = document.createElement('img');
      im.alt = ''; im.draggable = false; im.decoding = 'sync'; im.src = src;
      im.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;visibility:hidden' + (espejo ? ';transform:scaleX(-1)' : '');
      sp.appendChild(im); todos.push(im); return im;
    }
    function ver(im) { if (act === im) return; if (im) im.style.visibility = 'visible'; if (act) act.style.visibility = 'hidden'; act = im; }
    var G = [], GE = [], Wk = [], n;
    for (n = 0; n <= 10; n++) G.push(crear(gq(n), false));     // primer giro: 0 a 180 grados (de frente -> de espaldas)
    for (n = 0; n <= 9; n++) GE.push(crear(hq(n), false));     // segundo giro: 198 a 360 grados (sigue girando hacia el mismo lado hasta quedar de frente)
    for (n = 0; n < 4; n++) Wk.push(crear(wq(n), false));
    var frFinal = crear(frente(), false);
    function T(y, kx, ky, g) { return 'translate(0,' + y.toFixed(1) + 'px) scale(' + kx.toFixed(4) + ',' + ky.toFixed(4) + ')' + (g ? ' rotate(' + g.toFixed(1) + 'deg)' : ''); }
    sp.style.transform = T(dy, k, k);
    // 1) primer giro: 9 cuadros (de frente -> de espaldas)
    var PF = 56, t = 0;
    ver(G[0]);
    setTimeout(function () { grupo.style.display = 'none'; }, 50);
    for (n = 1; n <= 10; n++) (function (n) { setTimeout(function () { if (capaPato) ver(G[n]); }, n * PF); })(n);
    t = 10 * PF + PF;
    // 2) camina de espaldas hacia el fondo, alternando las patitas
    var WALK = 1750, pasos = 14, kf = [], PW = 120;
    function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
    for (var i = 0; i <= pasos; i++) {
      var p = i / pasos, e = ease(p), kk = k + (1 - k) * e;
      var bob = (i % 2 ? -1 : 1) * (1 - p * .7) * 3, giro = i === pasos ? 0 : (i % 2 ? 1 : -1) * 1.8 * (1 - p * .5);
      kf.push({ transform: T(dy * (1 - e) + bob, kk, kk, giro), offset: p, easing: 'linear' });
    }
    setTimeout(function () { if (capaPato) sp.animate(kf, { duration: WALK, easing: 'linear', fill: 'forwards' }); }, t);
    for (var w = 0; w * PW < WALK; w++) (function (w) { setTimeout(function () { if (capaPato) ver(Wk[w % 4]); }, t + w * PW); })(w);
    t += WALK;
    // 3) segundo giro (de espaldas -> de frente) y el login aparece debajo mientras el rosa se desvanece
    setTimeout(function () { terminar(false); }, t);
    for (n = 0; n <= 9; n++) (function (n) { setTimeout(function () { if (capaPato) ver(GE[n]); }, t + (n + 1) * PF); })(n);
    setTimeout(function () { if (capaPato) ver(frFinal); }, t + 11 * PF);
    setTimeout(function () {
      if (!capaPato) return;
      var f = capaPato.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-in-out', fill: 'forwards' });
      f.onfinish = function () { if (capaPato) { capaPato.remove(); capaPato = null; } };
    }, t + 11 * PF + 160);
  }

})();
