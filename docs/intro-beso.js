/* Intro de la pantalla de inicio: el pato llega corriendo desde la izquierda (poses corre/paso, las mismas de Sam), se planta, lanza el beso
   (cuadros mascota/beso/b_01..b_08 con fundido entre ellos), el corazon crece hasta llenar la pantalla de rosa y el rosa se desvanece suave para mostrar el login.
   Una vez por sesion (con ?intro=1 se fuerza). Tocar la pantalla lo salta. */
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
  var CX = 0.789, CY = 0.576, CW = 0.313;                          // donde esta el corazon en el cuadro 8 (fracciones del dibujo de 451x420)
  var N = 8, MS = 90, RUN = 1000;                      // RUN: lo que tarda en llegar corriendo desde la izquierda
  var MIDB = { 1: 1, 5: 1, 6: 1, 7: 1 };              // cuadros intermedios h_0N (a medio camino entre N y N+1)
  function cuadro(i) { return './mascota/beso/b_0' + i + '.webp?v=4'; }
  function medio(i) { return './mascota/beso/h_0' + i + '.webp?v=4'; }
  function pose(n) { return './mascota/' + n + '.webp'; }
  function azar(a, b) { return a + Math.random() * (b - a); }

  var capa = document.createElement('div');
  capa.style.cssText = 'position:fixed;inset:0;z-index:9000;overflow:hidden;touch-action:none;background:linear-gradient(160deg,#7a0a45,#3c0820)';
  document.body.appendChild(capa);

  var cargadas = 0, listo = false, fin = false, TOTAL = N + Object.keys(MIDB).length;
  var imgs = [];
  function alcargar() { cargadas++; if (cargadas === TOTAL && !listo) empezar(); }
  for (var i = 1; i <= N; i++) { var im = new Image(); im.onload = alcargar; im.onerror = alcargar; im.src = cuadro(i); imgs.push(im); if (MIDB[i]) { var hm = new Image(); hm.onload = alcargar; hm.onerror = alcargar; hm.src = medio(i); imgs.push(hm); } }
  var pre = []; ['corre', 'paso', 'posa'].forEach(function (nm) { var q = new Image(); q.src = pose(nm); pre.push(q); });
  setTimeout(function () { if (!listo) terminar(true); }, 3000);   // si los dibujos no llegan, no estorba

  function terminar(rapido) {
    if (fin) return; fin = true;
    liberar();                                     // el login aparece a la vez que el rosa se va (cruce suave)
    try { window.dispatchEvent(new Event('tiendita-intro-fin')); } catch (_) {}
    var a = capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: rapido ? 250 : 1100, easing: 'ease-in-out', fill: 'forwards' });
    a.onfinish = function () { capa.remove(); };
  }
  // Nunca estorba: la capa deja pasar los clics y cualquier toque o tecla la quita al instante
  capa.style.pointerEvents = 'none';
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { terminar(true); }, { once: true, passive: true, capture: true }); });

  function empezar() {
    listo = true;
    var W = capa.offsetWidth || window.innerWidth, H = capa.offsetHeight || window.innerHeight;   // en el espacio de la capa (con zoom no es innerWidth)
    var z = capa.offsetWidth ? capa.getBoundingClientRect().width / capa.offsetWidth : 1;         // el zoom de pantallas grandes
    var ico = document.querySelector('.pato') || document.querySelector('.login__logo');
    var r = ico ? ico.getBoundingClientRect() : null, ok = r && r.width > 20;
    // Tamano: el mismo del pato del login (alto hL), con la cabeza del beso un 22% mas grande
    var tam = ok ? r.width / z : (window.innerWidth <= 400 ? 130 : 150);
    var hL = .79 * tam, s = hL / 300;
    var cxL = ok ? (r.left + r.width / 2) / z : W / 2, pie = ok ? r.bottom / z + 6 : H * .5;
    var bw = 269 * s, bh = bw * 420 / 451;                          // busto del beso (451x420)
    var izq = cxL - .54 * bw, arr = (pie - 200 * s) - .55 * bh, ancho = bw, alto = bh;
    var hr = hL * 1.15, cw = hr * 1.15;                              // pato corriendo (poses de Sam)
    // 1) llega corriendo desde la izquierda
    var corredor = document.createElement('div');
    corredor.style.cssText = 'position:absolute;left:' + (cxL - cw / 2) + 'px;top:' + (pie - hr) + 'px;width:' + cw + 'px;height:' + hr + 'px;pointer-events:none;will-change:transform,opacity;filter:drop-shadow(0 3px 6px rgba(40,0,20,.35))';
    capa.appendChild(corredor);
    var pc = {};
    ['corre', 'paso', 'posa'].forEach(function (nm) {
      var im = document.createElement('img');
      im.alt = ''; im.draggable = false; im.decoding = 'sync'; im.src = pose(nm);
      im.style.cssText = 'position:absolute;left:50%;top:0;height:100%;width:auto;transform:translateX(-50%);visibility:hidden';
      corredor.appendChild(im); pc[nm] = im;
    });
    var act = null;
    function ver(nm) { if (act === pc[nm]) return; if (act) act.style.visibility = 'hidden'; act = pc[nm]; act.style.visibility = 'visible'; }
    ver('corre');
    var x0 = -(cxL + cw), PASO = 125, pasos = Math.floor(RUN / PASO), kf = [], q;
    for (q = 0; q <= pasos; q++) {
      var p = q / pasos, e = 1 - Math.pow(1 - p, 2.4);
      kf.push({ transform: 'translate(' + (x0 * (1 - e)).toFixed(1) + 'px,' + (q === pasos ? 0 : (q % 2 ? -8 : 0) * (1 - p * .8)).toFixed(1) + 'px)', offset: p, easing: 'linear' });
    }
    corredor.animate(kf, { duration: pasos * PASO, fill: 'both' });
    for (q = 1; q < pasos; q++) (function (q) { setTimeout(function () { if (!fin) ver(q % 2 ? 'paso' : 'corre'); }, q * PASO); })(q);
    var tPlanta = pasos * PASO;
    setTimeout(function () { if (!fin) ver('posa'); }, tPlanta);
    // 2) se queda un instante y lanza el beso (busto con los cuadros del beso, como antes)
    var tBeso = tPlanta + 240;
    var grupo = document.createElement('div');
    grupo.style.cssText = 'position:absolute;inset:0;pointer-events:none;will-change:transform,opacity';
    capa.appendChild(grupo);
    var estilo = 'position:absolute;left:' + izq + 'px;top:' + arr + 'px;height:' + alto + 'px;width:auto;opacity:0;pointer-events:none;filter:drop-shadow(0 3px 6px rgba(40,0,20,.35))';
    var actuales = [];
    var vida = document.createElement('div');                 // respira y balancea la cabeza muy poquito mientras espera
    vida.style.cssText = 'position:absolute;inset:0;pointer-events:none;transform-origin:' + (izq + .54 * bw) + 'px ' + (arr + alto) + 'px';
    grupo.appendChild(vida);
    if (vida.animate) vida.animate([{ transform: 'rotate(-.6deg) scale(1,1)' }, { transform: 'rotate(.5deg) scale(1.004,1.012)' }], { duration: 1500, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    function mostrar(src, dur) {                     // cada cuadro entra con fundido sobre el anterior (el anterior sigue opaco debajo: sin huecos)
      var im = document.createElement('img');
      im.alt = ''; im.draggable = false; im.decoding = 'sync'; im.src = src; im.style.cssText = estilo;
      vida.appendChild(im);
      var an = im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: 'ease-out', fill: 'forwards' });
      an.onfinish = function () { while (actuales.length) { var v = actuales.shift(); if (v.parentNode) v.remove(); } actuales.push(im); };
      return im;
    }
    setTimeout(function () {
      if (fin) return;
      mostrar(cuadro(1), 160);
      var f = corredor.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' });
      f.onfinish = function () { corredor.remove(); };
    }, tBeso);
    var t = tBeso + 220;                                              // el primer cuadro se queda un momento
    for (var k = 2; k <= N; k++) (function (k, c) {
      if (MIDB[k - 1]) {                                      // con cuadro intermedio: primero el medio, luego el siguiente
        setTimeout(function () { if (!fin) mostrar(medio(k - 1), MS * .5); }, c);
        setTimeout(function () { if (!fin) mostrar(cuadro(k), MS * .6); }, c + MS * .45);
      } else setTimeout(function () { if (!fin) mostrar(cuadro(k), MS * .8); }, c);
      t += MIDB[k - 1] ? MS * 1.2 : MS;
    })(k, t);
    var tCor = t - MS - 50;                                   // el corazon nace un poco antes de terminar el cuadro 8
    setTimeout(function () { if (!fin) crecer(izq, arr, ancho, alto, grupo); }, tCor);
  }

  function crecer(izq, arr, ancho, alto, grupo) {
    var W = capa.offsetWidth || window.innerWidth, H = capa.offsetHeight || window.innerHeight;   // en el espacio de la capa (con zoom no es innerWidth)
    var hw = ancho * CW * 1.12, cx = izq + ancho * CX, cy = arr + alto * CY;
    var S = Math.hypot(W, H) / hw * 1.15, DUR = 1500;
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
    // el pato se queda donde esta (el corazon pasa por delante) y todo se desvanece suave al final
    setTimeout(function () { terminar(false); }, DUR + 60);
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

})();
