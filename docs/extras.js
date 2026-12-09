/* TIENDITA - Extras de la tienda (todo viene apagado: cada pieza solo aparece si su seccion esta encendida en el panel).
 * Uso: tiendita_extras.catalogo(res.secciones, res.combos, callbacks)  /  tiendita_extras.perfil(res.secciones, res.premio, session)
 */
(function () {
  'use strict';

  var LS_AYUDA = 'tiendita_ayuda_vista';
  var SS_KIOSCO = 'tiendita_kiosco';
  var INACTIVIDAD_MS = 75000;

  function esc(s) { return window.tiendita ? tiendita.esc(s) : String(s); }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function guardado(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* sin almacenamiento */ } }

  // ---------- Ayuda de 3 pasos ----------
  var PASOS = [
    { t: 'Elige', d: 'Busca lo que se te antoja y toca Llevar.' },
    { t: 'Confirma', d: 'Revisa tu carrito y toca Confirmar compra.' },
    { t: 'Paga en quincena', d: 'Todo se suma a tu cuenta y pagas completo en quincena.' }
  ];
  function abrirAyuda() {
    if (document.getElementById('ayudaFondo')) return;
    var i = 0;
    var fondo = el('<div id="ayudaFondo" class="ayuda-fondo" role="dialog" aria-modal="true" aria-label="Cómo funciona">' +
      '<div class="ayuda-caja"><div class="ayuda-paso" id="ayudaPaso"></div>' +
      '<div class="ayuda-puntos" id="ayudaPuntos"></div>' +
      '<div class="ayuda-botones"><button type="button" class="btn btn--tiny" id="ayudaSaltar">Cerrar</button>' +
      '<button type="button" class="btn btn--primary" id="ayudaSig">Siguiente</button></div></div></div>');
    document.body.appendChild(fondo);
    function pintar() {
      var p = PASOS[i];
      document.getElementById('ayudaPaso').innerHTML = '<div class="ayuda-n">Paso ' + (i + 1) + ' de ' + PASOS.length + '</div><h2>' + esc(p.t) + '</h2><p>' + esc(p.d) + '</p>';
      document.getElementById('ayudaPuntos').innerHTML = PASOS.map(function (_, k) { return '<span class="' + (k === i ? 'on' : '') + '"></span>'; }).join('');
      document.getElementById('ayudaSig').textContent = i === PASOS.length - 1 ? 'Entendido' : 'Siguiente';
    }
    function cerrar() { guardar(LS_AYUDA, '1'); fondo.remove(); }
    document.getElementById('ayudaSig').addEventListener('click', function () { if (i >= PASOS.length - 1) return cerrar(); i++; pintar(); });
    document.getElementById('ayudaSaltar').addEventListener('click', cerrar);
    fondo.addEventListener('click', function (e) { if (e.target === fondo) cerrar(); });
    pintar();
  }
  function ayuda(secc, ancla) {
    if (!secc || !secc.ayuda) return;
    if (ancla && !document.getElementById('ayudaLink')) {
      var b = el('<button type="button" id="ayudaLink" class="ayuda-link">Cómo funciona</button>');
      b.addEventListener('click', abrirAyuda);
      ancla.appendChild(b);
    }
    if (!guardado(LS_AYUDA) && !kioscoActivo()) abrirAyuda();
  }

  // ---------- Modo kiosco ----------
  function kioscoActivo() { try { return sessionStorage.getItem(SS_KIOSCO) === '1'; } catch (_) { return false; } }
  function kiosco(secc) {
    var pedido = /[?&]kiosco=1/.test(location.search);
    if (pedido && secc && secc.kiosco) { try { sessionStorage.setItem(SS_KIOSCO, '1'); } catch (_) { /* nada */ } }
    if (!(secc && secc.kiosco) || !kioscoActivo()) return;
    document.documentElement.classList.add('kiosco');
    var t = null;
    function reiniciar() {
      clearTimeout(t);
      t = setTimeout(function () {
        try { tiendita.clearCart(); } catch (_) { /* nada */ }
        try { sessionStorage.removeItem(SS_KIOSCO); } catch (_) { /* nada */ }
        tiendita.cerrarSesion();
      }, INACTIVIDAD_MS);
    }
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, reiniciar, { passive: true }); });
    reiniciar();
  }


  // ---------- Ventana de bienvenida ----------
  function bienvenida(secc, d, alElegir) {
    if (!secc || !secc.bienvenida || !d || kioscoActivo()) return;
    var clave = 'tiendita_bienv_' + d.correo;
    try { if (sessionStorage.getItem(clave)) return; sessionStorage.setItem(clave, '1'); } catch (_) { /* sin almacenamiento */ }
    if (document.getElementById('bienvFondo')) return;
    function tarjeta(titulo, p, k) {
      if (!p) return '';
      return '<button type="button" class="bienv__prod" data-k="' + k + '" data-sku="' + esc(p.sku) + '">' +
        '<span class="bienv__etq">' + esc(titulo) + '</span>' +
        '<span class="product__icon bienv__arte">' + d.arte(p) + '</span>' +
        '<span class="bienv__nombre">' + esc(p.nombre) + '</span>' +
        '<span class="bienv__precio">' + tiendita.pesosCorto(p.precio) + ' · Llevar</span></button>';
    }
    var resto = d.restante === null
      ? '<div class="bienv__monto">Sin límite</div><div class="bienv__sub">Tu crédito no tiene tope por ahora.</div>'
      : '<div class="bienv__monto">' + tiendita.pesos(Math.max(0, d.restante)) + '</div><div class="bienv__sub">te quedan para gastar hasta la quincena</div>';
    var fondo = el('<div id="bienvFondo" class="ayuda-fondo" role="dialog" aria-modal="true" aria-label="Bienvenida">' +
      '<div class="ayuda-caja bienv"><div class="bienv__hola">Hola, ' + esc(d.nombre) + '</div>' + resto +
      ((d.top || d.ultimo) ? '<div class="bienv__pregunta">¿Lo de siempre?</div><div class="bienv__fila">' +
        tarjeta('Lo que más compras', d.top, 'top') + tarjeta('Lo último que llevaste', d.ultimo, 'ultimo') + '</div>' : '') +
      '<div class="bienv__pie">' + mascota(poseAlAzar(['corazones','abrazo','saluda','pulgar','ofrece','posa','enamora','busca','anota','ok']), 'mascota--bienv') + '<button type="button" class="btn btn--tiny bienv__cerrar" id="bienvCerrar">Ver el catálogo</button></div></div></div>');
    document.body.appendChild(fondo);
    function cerrar() { fondo.remove(); }
    document.getElementById('bienvCerrar').addEventListener('click', cerrar);
    fondo.addEventListener('click', function (e) {
      if (e.target === fondo) return cerrar();
      var b = e.target.closest('[data-sku]');
      if (!b) return;
      cerrar();
      alElegir(b.dataset.sku);
    });
  }

  // Foto de combo: junta las fotos de cada producto (sin crear imagenes nuevas)
  function chica(u) { return String(u || '').replace(/w_(900|700),h_(900|700)/, 'w_320,h_320'); }
  function collage(items) {
    var l = (items || []).slice(0, 6);
    if (!l.length) return '';
    return '<div class="coll coll--' + l.length + '" aria-hidden="true">' + l.map(function (it) {
      return '<span class="coll__it">' + (it.imagen ? '<img src="' + esc(chica(it.imagen)) + '" alt="" loading="lazy" decoding="async">'
        : '<b>' + esc(String(it.nombre || '?').charAt(0).toUpperCase()) + '</b>') + (it.cantidad > 1 ? '<i>×' + it.cantidad + '</i>' : '') + '</span>';
    }).join('') + '</div>';
  }

  // ---------- Combos en el catalogo ----------
  function combos(secc, lista, alComprar) {
    var cont = document.getElementById('combosSec');
    if (cont) cont.remove();
    if (!secc || !secc.combos || !lista || !lista.length) return;
    var visibles = lista.filter(function (c) { return c && c.items && c.items.length; });
    if (!visibles.length) return;
    cont = el('<section id="combosSec" class="combos-sec"><h2 class="combos-sec__titulo">Combos</h2><div class="combos-sec__lista"></div></section>');
    cont.querySelector('.combos-sec__lista').innerHTML = visibles.map(function (c) {
      var ahorro = Math.max(0, (c.normal || 0) - c.precio);
      var agotado = !c.disponible;
      return '<article class="combo-card' + (agotado ? ' combo-card--agotado' : '') + '">' + collage(c.items) +
        '<div class="combo-card__nombre">' + esc(c.nombre) + '</div>' +
        '<div class="combo-card__items">' + c.items.map(function (i) { return i.cantidad + ' × ' + esc(i.nombre); }).join(' + ') + '</div>' +
        '<div class="combo-card__pie"><span class="combo-card__precio">' + tiendita.pesosCorto(c.precio) + '</span>' +
        (ahorro > 0 && !agotado ? '<span class="combo-card__ahorro">ahorras ' + tiendita.pesosCorto(ahorro) + '</span>' : '') +
        (agotado ? '<span class="combo-card__agotado">Agotado</span>'
          : (c.quedan > 0 && c.quedan <= 3 ? '<span class="combo-card__quedan">Quedan ' + c.quedan + '</span>' : '') +
            '<button type="button" class="btn btn--primary btn--tiny" data-combo="' + esc(c.id) + '">Llevar combo</button>') + '</div></article>';
    }).join('');
    var ref = document.getElementById('catalogo');
    ref.parentNode.insertBefore(cont, ref);
    cont.addEventListener('click', function (e) {
      var b = e.target.closest('[data-combo]');
      if (!b || b.disabled) return;
      if (!b.dataset.seguro) {   // primer toque: pide confirmar
        b.dataset.seguro = '1'; b.textContent = 'Sí, llevarlo';
        setTimeout(function () { if (b.isConnected) { delete b.dataset.seguro; b.textContent = 'Llevar combo'; } }, 4000);
        return;
      }
      b.disabled = true; b.textContent = 'Procesando...';
      alComprar(b.dataset.combo, function () { b.disabled = false; delete b.dataset.seguro; b.textContent = 'Llevar combo'; });
    });
  }

  function catalogo(secc, lista, opciones) {
    opciones = opciones || {};
    if (window.tiendita_escaner) tiendita_escaner.ACTIVO = !!(secc && secc.escaner);
    kiosco(secc);
    combos(secc, lista, opciones.comprarCombo || function () {});
    ayuda(secc, opciones.ancla);
  }

  // ---------- Mi cuenta: premio y votos ----------
  function premio(secc, pr, ancla) {
    var viejo = document.getElementById('premioTarjeta');
    if (viejo) viejo.remove();
    if (!secc || !secc.premios || !pr || !ancla) return;
    var puntos = '';
    for (var i = 0; i < pr.meta; i++) puntos += '<span class="premio__punto' + (i < pr.compras ? ' on' : '') + '"></span>';
    var faltan = Math.max(0, pr.meta - pr.compras);
    var t = el('<div id="premioTarjeta" class="card premio"><div class="debt__label">Tu premio</div>' +
      '<div class="premio__puntos" aria-hidden="true">' + puntos + '</div>' +
      '<div class="premio__texto">' + (pr.listo ? 'Ya completaste ' + pr.meta + ' compras. Pide tu premio en la tienda.' :
        'Llevas ' + pr.compras + ' de ' + pr.meta + ' compras. ' + (faltan === 1 ? 'Te falta 1.' : 'Te faltan ' + faltan + '.')) + '</div>' +
      (pr.racha > 1 ? '<div class="premio__racha">Racha: ' + pr.racha + ' días seguidos</div>' : '') + '</div>');
    ancla.parentNode.insertBefore(t, ancla);
  }

  function votos(secc, session, ancla) {
    var viejo = document.getElementById('votosSec');
    if (viejo) viejo.remove();
    if (!secc || !secc.votos || !ancla) return;
    var sec = el('<section id="votosSec" class="votos"><h3 class="section-title">Lo que piden</h3><div class="votos__lista"><div class="spinner"></div></div></section>');
    ancla.parentNode.insertBefore(sec, ancla);
    var lista = sec.querySelector('.votos__lista');
    function pintar(r) {
      if (!r || !r.ok) { sec.remove(); return; }
      if (!r.pedidos.length) { lista.innerHTML = '<div class="votos__vacio">Todavía no hay pedidos. Usa Sugerir algo y aparece aquí.</div>'; return; }
      lista.innerHTML = r.pedidos.map(function (p) {
        return '<div class="voto"><div class="voto__texto">' + esc(p.texto) + '</div><div class="voto__n">' + p.votos + '</div>' +
          '<button type="button" class="btn btn--tiny' + (p.yoVote ? ' btn--primary' : '') + '" data-voto="' + esc(p.clave) + '" aria-pressed="' + (p.yoVote ? 'true' : 'false') + '">' + (p.yoVote ? 'Ya voté' : 'Yo también') + '</button></div>';
      }).join('');
    }
    api._get({ action: 'votos.lista', email: session.correo }).then(pintar).catch(function () { sec.remove(); });
    lista.addEventListener('click', function (e) {
      var b = e.target.closest('[data-voto]');
      if (!b || b.disabled) return;
      b.disabled = true;
      api._post({ action: 'votos.votar', email: session.correo, clave: b.dataset.voto }).then(pintar).catch(function () { b.disabled = false; });
    });
  }

  function perfil(secc, pr, session, anclas) {
    kiosco(secc);
    premio(secc, pr, anclas.premio);
    votos(secc, session, anclas.votos);
  }

  // ---------- Mascota: stickers transparentes (docs/mascota/<clave>.webp) ----------
  // Claves: asomado, pulgar, abrazo, senala, duda, idea, corazones, lupa, laptop, megafono, saluda, ofrece, cadera, lista, dormido
  var MASCOTA = ['asomado','pulgar','abrazo','senala','duda','idea','corazones','lupa','laptop','megafono','saluda','ofrece','cadera','lista','dormido','agachado','agazapa','anota','arriba','atento1','atento2','borde','busca','caja1','caja2','camina1','camina2','corre','cuelga','cuerda1','cuerda2','desliza','enamora','escalera1','escalera2','espia','ladea','mareo','muestra','ok','pared','paso','piensa','posa','rasca','salta1','salta2','sentado','sentado_ok','susto','trepa'];
  function poseAlAzar(l) { return l[Math.floor(Math.random() * l.length)]; }
  function mascota(clave, clase) {
    if (MASCOTA.indexOf(clave) < 0) return '';
    return '<img class="mascota ' + (clase || '') + '" src="./mascota/' + clave + '.webp" alt="" decoding="async" onerror="this.remove()">';
  }
  // Patos de ambiente: de vez en cuando uno se asoma por el borde de la pantalla (abajo, izquierda o derecha) y se va.
  function ambiente() {
    return;   // apagado 1-dic: el usuario no quiere patos que se asomen solos (solo SAM)
    if (kioscoActivo() || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var POSES = ['saluda', 'asomado', 'pulgar', 'idea', 'senala', 'corazones', 'ofrece', 'lupa'];
    function una(l) { return l[Math.floor(Math.random() * l.length)]; }
    var ultimo = '', activo = false, ultFin = 0;
    function asomar(lado, rapido) {
      if (activo) return;
      if (!lado) { var op = ['izq', 'der', 'abajo'].filter(function (x) { return x !== ultimo; }); lado = una(op); }
      ultimo = lado; activo = true;
      var im = document.createElement('img');
      im.src = './mascota/' + una(POSES) + '.webp'; im.alt = ''; im.className = 'amb amb--' + lado;
      if (rapido) im.style.animationDuration = '1.8s';
      if (lado === 'abajo') im.style.left = (8 + Math.random() * 70) + '%';
      else im.style.bottom = (10 + Math.random() * 30) + '%';
      im.onerror = function () { im.remove(); activo = false; };
      document.body.appendChild(im);
      setTimeout(function () { im.remove(); activo = false; ultFin = Date.now(); }, rapido ? 1900 : 2900);
    }
    function ciclo() { asomar(); setTimeout(ciclo, 14000 + Math.random() * 14000); }
    // Si el mouse se acerca al borde izquierdo o derecho, el pato se asoma por ese lado.
    var rondaBorde = 0;
    document.addEventListener('mousemove', function (e) {
      if (activo || Date.now() - ultFin < 5000) return;
      var w = document.documentElement.clientWidth || window.innerWidth;
      if (e.clientX <= 14) asomar('izq', true);
      else if (e.clientX >= w - 14) asomar('der', true);
    }, { passive: true });
    setTimeout(ciclo, 7000);
  }
  window.tiendita_mascota = { img: mascota, claves: MASCOTA };

  window.tiendita_extras = { ambiente: ambiente, bienvenida: bienvenida, catalogo: catalogo, perfil: perfil, abrirAyuda: abrirAyuda, kioscoActivo: kioscoActivo };
})();
