/* Siesta (30-nov): si nadie toca nada por un rato, patitos se van quedando dormidos abajo de la pantalla, uno a uno.
   Al volver a tocar, se despiertan estirándose y se van. Fotogramas originales en mascota/siesta/. */
(function () {
  'use strict';
  return;   // apagado 1-dic: el usuario quiere solo el pato principal (SAM)
  if (/\/admin\//.test(location.pathname)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SRC = (document.currentScript && document.currentScript.src) || '';
  var DIR = (SRC ? SRC.replace(/[^\/]*$/, '') : './') + 'mascota/siesta/';
  var q = /[?&]siesta=(\d+)/.exec(location.search);
  var ESPERA = (q ? +q[1] : 20) * 1000;          // quieto cuanto tiempo antes de que el primero se duerma
  var ENTRE = q ? 2500 : 6000;                    // entre un pato y el siguiente
  var MAX = 4;
  function f(g, n, i) { return DIR + g + '_' + n + '_' + ('0' + i).slice(-2) + '.webp'; }
  function rango(g, n, a, b) { var r = [], i; if (a <= b) for (i = a; i <= b; i++) r.push(f(g, n, i)); else for (i = a; i >= b; i--) r.push(f(g, n, i)); return r; }
  // Cada tipo: entrar (una vez), vivir (se repite), despertar (una vez). h = alto en px.
  var TIPOS = {
    s: { h: 108, ratio: .7625, ms: [140, 190, 120],
         entrar: rango('s', 'duerme', 1, 10),
         vivir: rango('s', 'ronca', 6, 10).concat(rango('s', 'ronca', 9, 7)),
         despertar: rango('s', 'despierta', 4, 10) },
    t: { h: 84, ratio: 1.0818, ms: [120, 170, 120],
         entrar: rango('t', 'acuesta', 1, 8),
         vivir: rango('t', 'dormido', 1, 8).concat(rango('t', 'zzz', 1, 8), rango('t', 'burbuja', 1, 8), rango('t', 'dormido', 1, 4)),
         despertar: rango('t', 'despierta', 3, 8) },
    c: { h: 86, ratio: .9509, ms: [200, 230, 200],
         entrar: rango('c', 'ciclo', 1, 2),
         vivir: rango('c', 'ciclo', 2, 7).concat(rango('c', 'ciclo', 6, 3)),
         despertar: rango('c', 'ciclo', 7, 7).concat(rango('c', 'ciclo', 8, 8)) }
  };
  var capa = null, patos = [], tIdle = 0, tSig = 0, activo = false;
  var SLOTS = [6, 22, 38, 54, 70];               // % horizontal (se deja libre la esquina del chat)
  function capaOk() {
    if (capa && document.body.contains(capa)) return capa;
    capa = document.createElement('div');
    capa.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:0;z-index:11;pointer-events:none';
    document.body.appendChild(capa); return capa;
  }
  function precargar() { Object.keys(TIPOS).forEach(function (k) { var t = TIPOS[k]; t.entrar.concat(t.vivir, t.despertar).forEach(function (s) { var i = new Image(); i.src = s; }); }); }
  function nuevo() {
    var libres = SLOTS.filter(function (s) { return !patos.some(function (p) { return p.slot === s; }); });
    if (!libres.length) return;
    var slot = libres[Math.floor(Math.random() * libres.length)];
    var tipos = Object.keys(TIPOS), usados = patos.map(function (p) { return p.tipo; });
    var cand = tipos.filter(function (t) { return usados.indexOf(t) < 0; }); if (!cand.length) cand = tipos;
    var tipo = cand[Math.floor(Math.random() * cand.length)], T = TIPOS[tipo];
    var im = document.createElement('img'); im.alt = ''; im.decoding = 'async';
    im.style.cssText = 'position:absolute;bottom:-2px;left:' + (slot + (Math.random() * 4 - 2)) + '%;height:' + T.h + 'px;width:auto;opacity:0;transform:translateY(10px);transition:opacity .6s,transform .6s;' + (Math.random() < .5 ? '' : 'scale:-1 1;') +
      'filter:drop-shadow(1.4px 0 0 #fff) drop-shadow(-1.4px 0 0 #fff) drop-shadow(0 1.4px 0 #fff) drop-shadow(0 -1.4px 0 #fff) drop-shadow(0 3px 5px rgba(60,10,30,.28))';
    im.src = T.entrar[0]; capaOk().appendChild(im);
    var p = { im: im, tipo: tipo, slot: slot, fase: 'entrar', i: 0, t: 0, despierto: false };
    patos.push(p);
    requestAnimationFrame(function () { im.style.opacity = '.97'; im.style.transform = 'none'; });
    paso(p);
  }
  function paso(p) {
    var T = TIPOS[p.tipo], lista = p.fase === 'entrar' ? T.entrar : p.fase === 'vivir' ? T.vivir : T.despertar, ms = T.ms[p.fase === 'entrar' ? 0 : p.fase === 'vivir' ? 1 : 2];
    if (p.i >= lista.length) {
      if (p.fase === 'entrar') { p.fase = 'vivir'; p.i = 0; return paso(p); }
      if (p.fase === 'vivir') { p.i = 0; return paso(p); }
      return irse(p);
    }
    p.im.src = lista[p.i++];
    p.t = setTimeout(function () { paso(p); }, ms);
  }
  function despertar(p) {
    if (p.despierto) return; p.despierto = true; clearTimeout(p.t);
    p.fase = 'despertar'; p.i = 0; paso(p);
  }
  function irse(p) {
    p.im.style.transition = 'opacity .5s'; p.im.style.opacity = '0';
    setTimeout(function () { if (p.im.parentNode) p.im.parentNode.removeChild(p.im); patos = patos.filter(function (x) { return x !== p; }); }, 600);
  }
  function siguiente() {
    clearTimeout(tSig);
    if (!activo || document.hidden) return;
    if (patos.filter(function (p) { return !p.despierto; }).length < MAX) nuevo();
    if (patos.filter(function (p) { return !p.despierto; }).length < MAX) tSig = setTimeout(siguiente, ENTRE);
  }
  function actividad(e) {
    if (e && e.type === 'mousemove' && Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) < 3) return;
    clearTimeout(tIdle); clearTimeout(tSig); activo = false;
    patos.forEach(function (p, k) { if (!p.despierto) setTimeout(function () { despertar(p); }, k * 140); });
    tIdle = setTimeout(function () { activo = true; siguiente(); }, ESPERA);
  }
  function iniciar() {
    if (window.tiendita_extras && tiendita_extras.kioscoActivo && tiendita_extras.kioscoActivo()) return;
    setTimeout(precargar, 3000);
    ['mousemove', 'pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (n) { window.addEventListener(n, actividad, { passive: true, capture: true }); });
    window.addEventListener('scroll', actividad, { passive: true, capture: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { clearTimeout(tSig); } else { actividad(); } });
    tIdle = setTimeout(function () { activo = true; siguiente(); }, ESPERA);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
