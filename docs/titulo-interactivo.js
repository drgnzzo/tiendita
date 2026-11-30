/* Título interactivo (30-nov), al estilo de la pantalla de inicio de Mario Paint: cada letra de TIENDITA hace algo distinto al tocarla.
   Solo transform / opacity / filter (WAAPI). */
(function () {
  'use strict';
  var el = document.querySelector('.login__name');
  if (!el || !el.animate) return;
  var reducir = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var texto = el.textContent.trim(), letras = [];
  el.textContent = ''; el.setAttribute('aria-label', texto);
  texto.split('').forEach(function (c, i) {
    var s = document.createElement('span');
    s.textContent = c; s.setAttribute('aria-hidden', 'true');
    s.style.cssText = 'display:inline-block;cursor:pointer;transform-origin:50% 70%;will-change:transform';
    s.dataset.i = i; el.appendChild(s); letras.push(s);
  });
  function lin(d) { return '<svg viewBox="0 0 48 48" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; }
  var PRODUCTOS = [
    lin('<path d="M5 24h38c0 9-7.5 16-19 16S5 33 5 24z"/><path d="M14 40h20"/><path d="M17 8c-2 2.5 2 4 0 6.5M24 7c-2 2.5 2 4 0 6.5M31 8c-2 2.5 2 4 0 6.5"/><path d="M33 22l8-12"/>'),
    lin('<path d="M13 9h22l3 31H10z"/><path d="M13 9c2 2 3.5-2 5.5 0s3.5-2 5.5 0 3.5-2 5.5 0 3-2 4.5-.5"/><circle cx="24" cy="25" r="6"/>'),
    lin('<circle cx="24" cy="24" r="8"/><path d="M16.5 20L8 14v20l8.5-6M31.5 20L40 14v20l-8.5-6"/><path d="M21 21c2 2 4 2 6 0"/>'),
    lin('<path d="M20 5h8v8l4.5 6.5V41a3 3 0 0 1-3 3h-15a3 3 0 0 1-3-3V19.5L20 13z"/><path d="M15.5 27h17"/><path d="M15.5 35h17"/>')
  ];
  var MONEDA = '<svg viewBox="0 0 24 24" width="100%" height="100%"><circle cx="12" cy="12" r="10" fill="#f6c453" stroke="#c98f1a" stroke-width="1.5"/><text x="12" y="16.5" text-anchor="middle" font-size="12" font-weight="800" font-family="system-ui,sans-serif" fill="#8a5a0b">$</text></svg>';
  var CARRITO = lin('<path d="M4 8h6l5 22h20l4-15H13"/><circle cx="18" cy="38" r="3"/><circle cx="33" cy="38" r="3"/>');
  var ESTRELLA = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor"><path d="M12 1.8l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.1l7.1-.7z"/></svg>';
  function chispas(s, n, colores, simbolo) {
    var r = s.getBoundingClientRect(), z = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
    for (var k = 0; k < n; k++) {
      var p = document.createElement('span'), t = 10 + Math.random() * 10, a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      p.innerHTML = Array.isArray(simbolo) ? simbolo[Math.floor(Math.random() * simbolo.length)] : simbolo; p.style.cssText = 'position:fixed;z-index:50;pointer-events:none;width:' + t + 'px;height:' + t + 'px;left:' + ((r.left + r.width / 2) / z - t / 2) + 'px;top:' + ((r.top + r.height / 2) / z - t / 2) + 'px;color:' + colores[k % colores.length];
      document.body.appendChild(p);
      p.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d - 20) + 'px) scale(1.2) rotate(' + (Math.random() * 180) + 'deg)', opacity: 0 }], { duration: 700 + Math.random() * 400, easing: 'ease-out' }).onfinish = (function (q) { return function () { q.remove(); }; })(p);
    }
  }
  var CORAZON = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.5 4.5c2 0 3.9 1.1 5.5 3.2 1.6-2.100 3.500-3.200 5.500-3.200 3.800 0 5.600 3.900 4.100 7.300C19.500 16.400 12 21 12 21z"/></svg>';
  // Una acción por letra (T I E N D I T A): cada una distinta, como en Mario Paint
  var ACC = [
    function (s) { return s.animate([{ transform: 'scale(1)' }, { transform: 'scale(.35)', offset: .3 }, { transform: 'scale(1.35)', offset: .7 }, { transform: 'scale(1)' }], { duration: 900, easing: 'ease-in-out' }); },                                  // encoge y crece
    function (s) { return el.animate([{ filter: 'none' }, { filter: 'invert(1) hue-rotate(180deg)', offset: .15 }, { filter: 'invert(1) hue-rotate(180deg)', offset: .85 }, { filter: 'none' }], { duration: 1400 }); },                // invierte los colores
    function (s) { return s.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.12)', offset: .15 }, { transform: 'scaleY(1)', offset: .3 }, { transform: 'scaleY(.12)', offset: .5 }, { transform: 'scaleY(1)', offset: .65 }, { transform: 'scale(1.25) translateY(-4px)', offset: .85 }, { transform: 'scale(1)' }], { duration: 1100 }); },   // parpadea
    function (s) { return s.animate([{ transform: 'perspective(400px) rotateY(0)' }, { transform: 'perspective(400px) rotateY(360deg)' }], { duration: 900, easing: 'ease-in-out' }); },                                                    // gira
    function (s) { chispas(s, 9, ['#ff4f8b', '#ff7aa8', '#f6c453', '#fff'], CORAZON); return s.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-34px)', offset: .35 }, { transform: 'translateY(0)', offset: .6 }, { transform: 'translateY(-12px)', offset: .8 }, { transform: 'translateY(0)' }], { duration: 800, easing: 'ease-out' }); },   // brinca y suelta corazones
    function (s) { return s.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-16deg)', offset: .2 }, { transform: 'rotate(14deg)', offset: .45 }, { transform: 'rotate(-8deg)', offset: .7 }, { transform: 'rotate(0)' }], { duration: 900 }); },   // se bambolea
    function (s) { var a = s.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-3px,2px)', offset: .1 }, { transform: 'translate(3px,-2px)', offset: .2 }, { transform: 'translate(-3px,-2px)', offset: .3 }, { transform: 'translate(3px,2px)', offset: .4 }, { transform: 'translate(0,0) scale(1.5)', opacity: 0, offset: .55 }, { transform: 'scale(.2)', opacity: 0, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 1300 });
      setTimeout(function () { chispas(s, 9, ['#fff', '#ffd3e3'], PRODUCTOS); }, 700); return a; },                                                                                                                                  // estalla como bomba y vuelve
    function (s) { return s.animate([{ transform: 'scale(1)', filter: 'none' }, { transform: 'scale(1.4) translateY(-6px)', filter: 'drop-shadow(0 0 10px #f6c453) brightness(1.3)', offset: .4 }, { transform: 'scale(1)', filter: 'none' }], { duration: 1000 }); }   // brilla
  ];
  var vivas = {};
  el.addEventListener('pointerdown', function (e) {
    var s = e.target.closest && e.target.closest('[data-i]'); if (!s || reducir) return;
    var i = +s.dataset.i; if (vivas[i]) { try { vivas[i].cancel(); } catch (_) {} }
    var a = ACC[i % ACC.length](s); vivas[i] = a; a.onfinish = function () { vivas[i] = null; };
  });
})();
