/* SAM: la mascota de la tienda, viva. Camina, corre, salta entre tarjetas, se asoma, se cuelga,
   reacciona al mouse/dedo, se puede arrastrar y lleva al cliente a lo que pregunta en el chat.
   Usa los stickers de docs/mascota/*.webp. Se apaga solo con "reducir movimiento" o en modo kiosco. */
(function () {
  'use strict';
  if (window.tiendita_sam) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Hacia donde mira cada sticker sin voltear: 1 derecha, -1 izquierda, 0 de frente
  var CARA = { 'sec/cam_02': 1, 'sec/cam_03': 1, 'sec/cam_04': 1, 'sec/cam_05': 1, 'sec/cam_06': 1, 'sec/cam_07': 1, 'sec/cam_08': 1, 'sec/cam_09': 1, 'sec/cam_10': 1, 'sec/cam_11': 1, camina1: -1, camina2: -1, paso: 1, corre: 1, salta1: 1, salta2: 1, agazapa: 1, agachado: 1, desliza: 1,
    susto: 1, mareo: 0, ladea: 0, piensa: 1, borde: 0, pared: -1, cuelga: 0, trepa: 1, sentado_ok: 1, sentado: 1,
    escalera1: 1, escalera2: 1, cuerda1: 1, cuerda2: 1, caja1: 0, caja2: 0, posa: 0, muestra: -1, ok: 0, enamora: 0,
    rasca: 0, atento1: -1, atento2: 1, busca: 0, arriba: 1, anota: 0 };
  // Donde esta la orilla de apoyo (fraccion desde arriba del dibujo): ahi se alinea con el borde real de la tarjeta
  var APOYO = {"borde": 0.984, "cuelga": 0.093, "trepa": 0.417, "sentado": 0.69, "sentado_ok": 0.76, "dormido": 0.9};
  // La carpeta de dibujos se calcula desde donde se cargo este archivo (en /admin/ la ruta './mascota/' no existe)
  var SRC = document.currentScript && document.currentScript.src;
  var DIR = SRC ? SRC.replace(/[^\/]*$/, '') + 'mascota/' : './mascota/';
  var admin = !!document.querySelector('.pagina') || /\/admin\//.test(location.pathname);
  // Lo que SAM dice siempre lleva a algo: tocar el globo hace esa accion
  function frase() {
    if (admin) return null;
    var l = [];
    // Solo preguntas que el chat contesta de verdad (probadas); si el chat no existe en la pagina, no se ofrece
    if (typeof window.tiendita_preguntar === 'function') {
      l.push({ t: '\u00bfCu\u00e1nto debo?', f: function () { window.tiendita_preguntar('cuanto debo'); } });
      l.push({ t: '\u00bfCu\u00e1nto me alcanza?', f: function () { window.tiendita_preguntar('cuanto me alcanza'); } });
    }
    if (/perfil/.test(location.pathname)) l.push({ t: 'Vuelve al cat\u00e1logo', f: function () { location.href = './catalogo.html'; } });
    else l.push({ t: 'Mira tu cuenta', f: function () { location.href = './perfil.html'; } });
    // Aviso util con datos reales de la sesion: si ya va cerca del limite, es lo que mas conviene decir
    try {
      var se = window.tiendita && tiendita.getSession && tiendita.getSession(), lim = se ? Number(se.limiteCredito) || 0 : 0, deu = se ? Number(se.deudaAcumulada) || 0 : 0;
      if (lim > 0 && deu / lim >= .8 && typeof window.tiendita_preguntar === 'function') {
        var pct = Math.min(100, Math.round(deu / lim * 100));
        return { t: 'Ya vas en ' + pct + '% de tu l\u00edmite. \u00bfVemos cu\u00e1nto te alcanza?', f: function () { window.tiendita_preguntar('cuanto me alcanza'); } };
      }
    } catch (_) {}
    return una(l);
  }
  function dice() { var f = frase(); if (f) decir(f.t, 5200, f.f); }

  var css = document.createElement('style');
  css.textContent =
    '#sam,#sam-f{position:fixed;left:0;top:0;height:var(--sam-h,118px);width:auto;z-index:40;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-user-drag:none;will-change:transform;filter:drop-shadow(1.6px 0 0 #fff) drop-shadow(-1.6px 0 0 #fff) drop-shadow(0 1.6px 0 #fff) drop-shadow(0 -1.6px 0 #fff) drop-shadow(0 4px 6px rgba(40,0,20,.28));transition:opacity .25s}' +
    '#sam-f{pointer-events:none;z-index:39;opacity:0;transition:none;cursor:default}#sam.sam--off{opacity:0;pointer-events:none}#sam.sam--drag{cursor:grabbing}' +
    '.sam-burbuja{position:fixed;left:0;top:0;z-index:41;max-width:210px;padding:7px 11px;border-radius:14px;background:#fff;color:#3a0d22;font:600 13px/1.25 system-ui,sans-serif;box-shadow:0 4px 14px rgba(40,0,20,.25);pointer-events:none;opacity:0;transition:opacity .2s;text-align:center}' +
    '.sam-burbuja.is-on{opacity:1}.sam-burbuja--tap{pointer-events:auto;cursor:pointer}.sam--dormido{filter:brightness(.93) saturate(.85) drop-shadow(1.6px 0 0 #fff) drop-shadow(-1.6px 0 0 #fff) drop-shadow(0 1.6px 0 #fff) drop-shadow(0 -1.6px 0 #fff) drop-shadow(0 4px 6px rgba(40,0,20,.28))}' +
    '.sam-resalta{outline:3px solid var(--accion,#c2185b);outline-offset:3px;border-radius:14px;animation:samPulso .9s ease-in-out 3}' +
    '@keyframes samPulso{50%{outline-offset:7px}}' +
    '@media(max-width:699px){#sam{--sam-h:92px}}';
  document.head.appendChild(css);

  var img = document.createElement('img');
  img.id = 'sam'; img.alt = ''; img.draggable = false; img.className = 'sam--off';
  var burb = document.createElement('div'); burb.className = 'sam-burbuja';
  var st = { x: -200, y: -200, dir: 1, pose: 'posa', gen: 0, reac: false, drag: false, mx: -999, my: -999, quieto: false, clicks: [], burbT: 0, act: performance.now(), dormido: false, ox: .5, burbAcc: null };

  function url(n) { return DIR + n + '.webp'; }
  // Puente entre dos dibujos: el anterior se desvanece encima (fantasma) y el nuevo hace un "pop" corto,
  // para que no salte de una postura a otra de golpe. No se usa en los ciclos rápidos de caminar.
  var ghost = document.createElement('img');
  ghost.id = 'sam-f'; ghost.alt = ''; ghost.draggable = false; ghost.setAttribute('aria-hidden', 'true');
  var CICLO = /^(sec\/cam_|camina|paso$|corre$|escalera|cuerda|agazapa|salta|desliza|trepa|susto|mareo)/;   // poses de movimiento: sin fantasma ni rebote (causaban espasmos en los saltos)
  var puente = { t: 0, p: '', fin: 0, dir: 1 };
  function pose(n) {
    if (st.pose === n) return;
    var ant = st.pose, ahora = performance.now();
    st.pose = n;
    var ciclo = true;   // 1-dic: puente apagado (el fantasma y el rebote se veian como un tiron al cambiar de pose)
    if (!ciclo && ant && ahora - puente.t > 160 && !img.classList.contains('sam--off') && ghost.parentNode && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      puente.t = ahora; puente.p = ant; puente.fin = ahora + 170; puente.dir = st.dir;
      ghost.src = url(ant);
      try {
        ghost.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 170, easing: 'ease-out', fill: 'forwards' });
        img.animate([{ scale: '.9 1.08' }, { scale: '1.04 .97', offset: .55 }, { scale: '1 1' }], { duration: 230, easing: 'ease-out' });
      } catch (_) {}
    }
    img.src = url(n);
  }
  function esp(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function una(l) { return l[Math.floor(Math.random() * l.length)]; }

  // Un solo ciclo de dibujo: pone a SAM y su globo donde dice el estado
  function dibuja() {
    var c = CARA[st.pose] || 0, flip = c ? (st.dir === c ? 1 : -1) : 1;
    if (puente.fin > performance.now()) {
      var cf = CARA[puente.p] || 0, ff = cf ? (puente.dir === cf ? 1 : -1) : 1;
      ghost.style.transform = 'translate(' + (st.x / st.z).toFixed(1) + 'px,' + (st.y / st.z).toFixed(1) + 'px) translate(-50%,-' + (100 * (APOYO[puente.p] || 1)).toFixed(1) + '%) scaleX(' + ff + ')';
    }
    img.style.transform = 'translate(' + (st.x / st.z).toFixed(1) + 'px,' + (st.y / st.z).toFixed(1) + 'px) translate(-50%,-' + (100 * (APOYO[st.pose] || 1)).toFixed(1) + '%) scaleX(' + flip + ')' + (st.dormido ? ' scale(1,' + (1 + .035 * Math.sin(performance.now() / 900)).toFixed(3) + ') rotate(' + (1.4 * Math.sin(performance.now() / 1800)).toFixed(2) + 'deg)' : '');
    if (burb.classList.contains('is-on')) {
      var h = img.getBoundingClientRect();
      burb.style.transform = 'translate(' + (Math.max(8, Math.min(innerWidth - 220, h.left + h.width / 2 - 100)) / st.z).toFixed(1) + 'px,' + (Math.max(6, h.top - 44) / st.z).toFixed(1) + 'px)';
    }
    requestAnimationFrame(dibuja);
  }

  // Animacion: llama fn(k) con k de 0 a 1. Devuelve false si algo la interrumpio
  function anim(dur, fn) {
    var g = st.gen;
    return new Promise(function (res) {
      var t0 = 0;
      (function f(t) {
        if (g !== st.gen || (st.drag && !st.arrastrando)) return res(false);
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / dur); fn(k);
        if (k < 1) requestAnimationFrame(f); else res(true);
      })(performance.now());
    });
  }
  function pausa(ms) { var g = st.gen; return esp(ms).then(function () { return g === st.gen; }); }

  function decir(txt, ms, accion) {
    burb.textContent = txt; burb.classList.add('is-on');
    st.burbAcc = accion || null; burb.classList.toggle('sam-burbuja--tap', !!accion);
    clearTimeout(st.burbT); st.burbT = setTimeout(function () { burb.classList.remove('is-on', 'sam-burbuja--tap'); st.burbAcc = null; }, ms || 2600);
  }
  burb.addEventListener('click', function () {
    var f = st.burbAcc; if (!f) return;
    burb.classList.remove('is-on', 'sam-burbuja--tap'); st.burbAcc = null; st.act = performance.now(); try { f(); } catch (_) {}
  });

  // ---- Donde puede pararse ----
  function scroller() { return document.querySelector('.app-main') || document.querySelector('.pagina') || document.body; }
  function panelBot() { var p = document.querySelector('.bot-panel.is-visible'); return p ? p.getBoundingClientRect() : null; }
  function oculto() {
    if (window.tiendita_extras && tiendita_extras.kioscoActivo && tiendita_extras.kioscoActivo()) return true;
    return !!document.querySelector('#bienvFondo, .sheet.is-visible, dialog[open], .modal-fondo, [aria-modal="true"]');
  }
  var SEL = '.tile:not(.tile--relleno), .card, .kpi, .panel, .franja, section, table, fieldset, .stat, [class*="tarjeta"]';
  function objetivos() {
    var s = scroller().getBoundingClientRect(), pb = panelBot(), out = [];
    var top = Math.max(70, s.top + 20);
    document.querySelectorAll(SEL).forEach(function (e) {
      var r = e.getBoundingClientRect();
      if (r.width < 130 || r.height < 70 || r.top < top + 90 || r.top > innerHeight - 80 || r.left < 0 || r.right > innerWidth + 2) return;
      if (pb && r.right > pb.left && r.bottom > pb.top - 40 && r.top < pb.bottom) return;
      if (e.closest('.led, #sam')) return;
      out.push(e);
    });
    return out;
  }
  function ancla(e, ox) { var r = e.getBoundingClientRect(); return { x: r.left + ox * r.width, y: r.top + 8, ok: r.top > 60 && r.top < innerHeight - 60 }; }
  function suelo() { return innerHeight - 6; }

  // ---- Movimiento ----
  function ir(x, y, modo) {
    var x0 = st.x, y0 = st.y, d = Math.hypot(x - x0, y - y0);
    if (d < 4) return Promise.resolve(true);
    st.dir = x >= x0 ? 1 : -1;
    var salto = modo === 'salto' || Math.abs(y - y0) > 70;
    if (salto) {
      var alto = Math.max(70, Math.min(220, d * 0.35)), dur = 480 + d * 0.9;
      pose('agazapa');
      return pausa(140).then(function (ok) {
        if (!ok) return false;
        return anim(dur, function (k) {
          st.x = x0 + (x - x0) * k; st.y = y0 + (y - y0) * k - 4 * alto * k * (1 - k);
          pose(k < .5 ? 'salta1' : 'salta2');
        });
      }).then(function (ok) { if (!ok) return false; pose('agazapa'); return pausa(120); });
    }
    var corre = d > 360, v = corre ? 560 : 190, dur = d / v * 1000, paso = corre ? 130 : 170;
    return anim(dur, function (k) {
      var t = k * dur; st.x = x0 + (x - x0) * k;
      st.y = y0 + (y - y0) * k - Math.abs(Math.sin(t / paso * 1.6)) * (corre ? 7 : 4);
      if (corre) pose(Math.floor(t / paso) % 2 ? 'corre' : 'paso');
      else pose('sec/cam_' + ('0' + (2 + Math.floor(Math.abs(st.x - x0) / ((img.offsetHeight || 118) * .3)) % 10)).slice(-2));
    });
  }
  // Se queda sobre una tarjeta siguiendola si se mueve
  function reposo(e, ox, ms, poses) {
    var t0 = performance.now(), i = 0, g = st.gen;
    return new Promise(function (res) {
      (function f() {
        if (g !== st.gen) return res(false);
        var t = performance.now() - t0;
        var a = ancla(e, ox);
        if (!a.ok || !document.body.contains(e)) return res('cayo');
        st.x = a.x; st.y = APOYO[st.pose] ? a.y - 8 : a.y;
        pose(poses[Math.floor(t / 2200) % poses.length]);
        if (t >= ms) return res(true);
        requestAnimationFrame(f);
      })();
    });
  }
  st.h = 118; st.z = 1;

  // ---- Acciones de SAM (se eligen al azar) ----
  function elige(excl) { var l = objetivos().filter(function (e) { return e !== excl; }); return l.length ? una(l) : null; }
  var actual = null;
  async function visitar() {
    var e = elige(actual); if (!e) return pasear();
    var ox = rnd(.15, .85), a = ancla(e, ox);
    if (!(await ir(a.x, a.y, Math.random() < .4 ? 'salto' : 'camina'))) return;
    actual = e; st.ox = ox;
    var r = await reposo(e, ox, rnd(1800, 3800), una([['sentado'], ['sentado_ok', 'sentado'], ['sentado', 'sentado_ok']]));
    if (r === 'cayo') await caer();
    if (Math.random() < .22) dice();
  }
  async function espiar() {
    var e = elige(actual); if (!e) return pasear();
    var ox = rnd(.2, .8), a = ancla(e, ox);
    if (!(await ir(a.x, a.y, 'salto'))) return; actual = e;
    var r = await reposo(e, ox, rnd(2800, 5000), ['borde']);
    if (r === 'cayo') await caer();
  }
  async function colgarse() {
    var e = elige(actual); if (!e) return pasear();
    var ox = rnd(.25, .75), a = ancla(e, ox);
    if (!(await ir(a.x, a.y - 4, 'salto'))) return; actual = e;
    var r = await reposo(e, ox, 1700, ['cuelga']); if (r !== true) { if (r === 'cayo') await caer(); return; }
    pose('trepa'); if (!(await pausa(650))) return;
    r = await reposo(e, ox, 1300, ['sentado_ok']); if (r === 'cayo') await caer();
  }
  async function pasear() {
    var y = suelo(), x = rnd(80, innerWidth - 80);
    if (!(await ir(x, y, 'camina'))) return;
    pose(una(['posa', 'piensa', 'rasca', 'busca', 'ladea'])); if (!(await pausa(rnd(1200, 2200)))) return;
    if (Math.random() < .4) { pose('anota'); await pausa(2200); }
  }
  async function carrera() {
    var y = suelo(), izq = st.x > innerWidth / 2, x1 = izq ? 70 : innerWidth - 70;
    if (!(await ir(x1, y, 'camina'))) return;
    var x2 = izq ? innerWidth - 90 : 90;
    if (!(await ir(x2, y, 'camina'))) return;
    st.dir = x2 > x1 ? 1 : -1; pose('desliza');
    var xa = st.x, ok = await anim(520, function (k) { st.x = xa + st.dir * 70 * k; });
    if (!ok) return; pose('mareo'); await pausa(1500);
  }
  async function cajita() {
    var x = rnd(100, innerWidth - 100); st.x = x; st.y = suelo() + 6; st.dir = 1;
    pose('caja2'); if (!(await pausa(1300))) return; pose('caja1'); decir('Sorpresa'); if (!(await pausa(1800))) return;
    pose('caja2'); await pausa(700);
    var e = elige(null); if (e) { var a = ancla(e, rnd(.2, .8)); await ir(a.x, a.y, 'salto'); actual = e; }
  }
  async function escalada() {
    var der = Math.random() < .5, x = der ? innerWidth - 50 : 50, y0 = suelo() + 130, y1 = suelo() - 150;
    st.dir = der ? -1 : 1; st.x = x; st.y = y0;
    var ok = await anim(3200, function (k) { st.y = y0 + (y1 - y0) * k; pose(Math.floor(k * 3200 / 320) % 2 ? 'escalera1' : 'escalera2'); });
    if (!ok) return; pose('escalera2'); await pausa(500);
    await anim(2000, function (k) { st.y = y1 + (y0 - y1) * k; pose(Math.floor(k * 2000 / 320) % 2 ? 'escalera1' : 'escalera2'); });
  }
  async function descansar() {
    var e = actual && document.body.contains(actual) ? actual : null;
    if (e && ancla(e, st.ox).ok) { var r = await reposo(e, st.ox, rnd(2500, 5000), ['sentado']); if (r === 'cayo') await caer(); return; }
    pose(una(['posa', 'piensa', 'busca'])); await pausa(rnd(2000, 4000));
  }
  // Z que suben, crecen y se desvanecen desde la cabeza mientras duerme (respiracion lenta, no solo texto)
  function zetas(g) {
    (function una() {
      if (!st.dormido || g !== st.gen - 0 && !st.dormido) return;
      if (!st.dormido) return;
      var h = img.getBoundingClientRect(), z = document.createElement('div');
      z.textContent = 'Z';
      var t = 12 + Math.random() * 6;
      z.style.cssText = 'position:fixed;left:' + (h.left + h.width * .68) + 'px;top:' + (h.top + h.height * .18) + 'px;z-index:41;pointer-events:none;font:800 ' + t + 'px system-ui,sans-serif;color:#fff;-webkit-text-stroke:1px #c2185b;paint-order:stroke fill;text-shadow:0 1px 3px rgba(60,10,30,.3);opacity:0';
      document.body.appendChild(z);
      if (z.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        var a = z.animate([
          { opacity: 0, transform: 'translate(0,0) scale(.6)' },
          { opacity: 1, transform: 'translate(8px,-18px) scale(.9)', offset: .25 },
          { opacity: .9, transform: 'translate(-4px,-40px) scale(1.15)', offset: .65 },
          { opacity: 0, transform: 'translate(10px,-64px) scale(1.4)' }], { duration: 2800, easing: 'ease-out' });
        a.onfinish = function () { z.remove(); };
      } else { z.style.opacity = '1'; setTimeout(function () { z.remove(); }, 1500); }
      setTimeout(una, 1500 + Math.random() * 700);
    })();
  }
  async function dormir() {
    var g0 = ++st.gen, t0 = performance.now(); st.dormido = true; img.classList.add('sam--dormido');
    zetas(g0);
    var e = actual && document.body.contains(actual) ? actual : null;
    if (e && ancla(e, st.ox).ok) await reposo(e, st.ox, 1e9, ['dormido'], true);
    else { pose('dormido'); while (st.dormido) await esp(300); }
    // si algo lo desperto: susto breve
  }
  function despertar() {
    if (!st.dormido) return;
    st.dormido = false; st.gen++; img.classList.remove('sam--dormido'); burb.classList.remove('is-on');
    reaccion(async function () { pose('susto'); await pausa(420); });
  }
  function actividad(e) {
    if (e && e.type === 'pointermove' && Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) < 3) return;
    st.act = performance.now(); if (st.dormido) despertar();
  }
  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (n) { document.addEventListener(n, actividad, { passive: true, capture: true }); });
  document.addEventListener('scroll', function () { if (!st.arrastrando) { st.act = performance.now(); if (st.dormido) despertar(); } }, { passive: true, capture: true });
  async function caer() {
    pose('susto'); var y0 = st.y, y1 = Math.max(y0, suelo());
    await anim(420, function (k) { st.y = y0 + (y1 - y0) * k * k; });
    pose('mareo'); await pausa(1100);
  }
  async function entrada() { await cajita(); }

  var ACCIONES = [[visitar, 4], [descansar, 1.5], [espiar, 1.5], [colgarse, 1.5], [pasear, 3], [carrera, 1], [cajita, .7], [escalada, 1]];
  function elegirAccion() {
    var tot = 0; ACCIONES.forEach(function (a) { tot += a[1]; }); var r = Math.random() * tot;
    for (var i = 0; i < ACCIONES.length; i++) { r -= ACCIONES[i][1]; if (r <= 0) return ACCIONES[i][0]; }
    return visitar;
  }
  async function vida() {
    await esp(2200);
    while (true) {
      if (document.hidden || oculto()) { img.classList.add('sam--off'); await esp(1000); continue; }
      img.classList.remove('sam--off');
      while (st.reac || st.drag) await esp(150);
      try { await (st.primera ? elegirAccion()() : (st.primera = true, entrada())); } catch (_) { await esp(800); }
      var quieto = (performance.now() - st.act) / 1000;   // segundos sin que nadie toque nada
      if (quieto > 20 && Math.random() < Math.min(1, .25 + (quieto - 20) / 25)) { try { await dormir(); } catch (_) {} }
      else await esp(rnd(700, 2200));
    }
  }

  // ---- Reacciones (interrumpen lo que haga) ----
  async function reaccion(fn) {
    if (st.reac) return;
    st.reac = true; st.gen++; burb.classList.remove('is-on');
    try { await fn(); } catch (_) {}
    st.reac = false;
  }
  async function saltito(txt) {
    var y0 = st.y; pose('salta1');
    await anim(420, function (k) { st.y = y0 - Math.sin(k * Math.PI) * 38; });
    st.y = y0; pose('ok'); if (txt) decir(txt, 1800); await pausa(900);
  }
  function celebrar() { if (!st.drag && !img.classList.contains('sam--off') && st.x > 0) reaccion(function () { return saltito(una(['Buena', 'Eso', 'Anotado'])); }); }
  async function huir() {
    pose('susto'); await pausa(380);
    var e = elige(actual); if (!e) return;
    var a = ancla(e, rnd(.2, .8)); await ir(a.x, a.y, 'salto'); actual = e;
  }
  // El cliente toca un producto o pregunta en el chat: SAM lo lleva hasta alli
  function llevarA(el, txt) {
    if (!el) return;
    reaccion(async function () {
      var r = el.getBoundingClientRect(), s = scroller().getBoundingClientRect();
      if (r.top < s.top || r.bottom > innerHeight) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      await esp(450);
      var ox = .5, a = ancla(el, ox);
      if (!(await ir(a.x, a.y, 'salto'))) return;
      actual = el; el.classList.add('sam-resalta');
      var rr = await reposo(el, ox, 4200, ['muestra']);
      decir(txt || 'Aqui esta', 3200);
      setTimeout(function () { el.classList.remove('sam-resalta'); }, 3000);
    });
  }

  // ---- Mouse y dedo ----
  var drag = { x0: 0, y0: 0, t0: 0, mov: false };
  img.addEventListener('pointerdown', function (e) {
    e.preventDefault(); img.setPointerCapture(e.pointerId);
    var accTap = burb.classList.contains('is-on') ? st.burbAcc : null;   // se lee ANTES de quitar el globo (antes se perdia y solo cambiaba de mensaje)
    st.drag = true; st.arrastrando = true; st.gen++; burb.classList.remove('is-on');
    drag = { x0: e.clientX, y0: e.clientY, t0: performance.now(), mov: false, acc: accTap }; img.classList.add('sam--drag');
    st.x = e.clientX; st.y = e.clientY + st.h * .95;
  });
  img.addEventListener('pointermove', function (e) {
    if (!st.drag) return;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.mov = true;
    st.x = e.clientX; st.y = e.clientY + st.h * .95; st.dir = e.movementX >= 0 ? st.dir : -1;
    pose(Math.floor(performance.now() / 180) % 2 ? 'cuerda1' : 'cuerda2');
  });
  function suelta() {
    if (!st.drag) return;
    st.drag = false; st.arrastrando = false; img.classList.remove('sam--drag');
    var fue = drag.mov, acc = drag.acc; st.reac = false;
    reaccion(async function () {
      if (!fue && acc) {            // el pato estaba diciendo algo: tocarlo hace lo mismo que tocar el globo (abre el chat con esa pregunta)
        st.burbAcc = null; burb.classList.remove('is-on', 'sam-burbuja--tap'); st.act = performance.now();
        pose('ok'); try { acc(); } catch (_) {} return;
      }
      if (!fue) {
        var ahora = performance.now(); st.clicks = st.clicks.filter(function (t) { return ahora - t < 2200; }); st.clicks.push(ahora);
        if (st.clicks.length >= 3) { st.clicks = []; pose('mareo'); decir('Uy, me mareo', 1800); await pausa(1800); return; }
        pose(una(['enamora', 'ok', 'muestra'])); dice(); await saltito(); return;
      }
      await caer(); decir('Uf', 1200);
    });
  }
  img.addEventListener('pointerup', suelta); img.addEventListener('pointercancel', suelta);
  // Un toque a SAM nunca debe tocar lo que hay detras (p. ej. agregar al carrito): se traga el clic que sigue a su toque
  var ultToque = 0;
  img.addEventListener('pointerdown', function () { ultToque = performance.now(); }, true);
  img.addEventListener('pointerup', function () { ultToque = performance.now(); }, true);
  img.addEventListener('touchend', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('click', function (e) { if (e.target !== img && performance.now() - ultToque < 700) { e.stopPropagation(); e.preventDefault(); } }, true);

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch' || st.drag) return;
    st.mx = e.clientX; st.my = e.clientY;
    var r = img.getBoundingClientRect(); if (img.classList.contains('sam--off') || !r.width) return;
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = Math.hypot(e.clientX - cx, e.clientY - cy);
    if (!st.reac) { var dx = e.clientX - cx; if (Math.abs(dx) > 30 && d < 380) st.dir = dx > 0 ? 1 : -1; }
    var v = Math.hypot(e.movementX, e.movementY);
    if (d < r.height * .75 && v > 22 && !st.reac && performance.now() - (st.ultHuir || 0) > 9000) {
      st.ultHuir = performance.now(); reaccion(huir);
    }
  }, { passive: true });
  // Agregar al carrito: SAM celebra
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.tile__mas, .sheet__qty-btn[data-action="inc"], .led__item, #btnRepetir')) celebrar();
  }, true);
  document.addEventListener('visibilitychange', function () { if (document.hidden) burb.classList.remove('is-on'); });

  function medir() {   // el zoom de pantallas grandes hace que los px de la pagina no sean los de la ventana
    var r = img.getBoundingClientRect(), o = img.offsetHeight;
    st.z = (r.height && o) ? r.height / o : 1; st.h = r.height || 118;
  }
  function iniciar() {
    document.body.appendChild(ghost); document.body.appendChild(img); document.body.appendChild(burb);
    img.src = url('caja2'); st.pose = 'caja2'; medir(); window.addEventListener('resize', medir);
    ['sec/cam_02', 'sec/cam_03', 'sec/cam_04', 'sec/cam_05', 'sec/cam_06', 'sec/cam_07', 'sec/cam_08', 'sec/cam_09', 'sec/cam_10', 'sec/cam_11', 'posa', 'camina1', 'camina2', 'paso', 'corre', 'salta1', 'salta2', 'agazapa', 'sentado', 'sentado_ok', 'dormido', 'borde', 'cuelga', 'trepa', 'susto', 'mareo', 'muestra', 'ok', 'enamora', 'cuerda1', 'cuerda2', 'caja1', 'caja2', 'desliza', 'escalera1', 'escalera2', 'piensa', 'rasca', 'busca', 'ladea', 'anota']
      .forEach(function (n) { var i = new Image(); i.src = url(n); });
    requestAnimationFrame(dibuja); vida();
  }
  window.tiendita_sam = { llevarA: llevarA, decir: decir, celebrar: celebrar, frase: frase, dice: dice, dormir: dormir, ir: ir };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
