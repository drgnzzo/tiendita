// Herramientas del panel que se abren desde "Secciones": gastos, etiquetas, QR, combos, premios, agotados.
import { api, newReqId } from './api.js';
import { html, raw, mount, $, $$, toast, ocupado, confirmar, money, campo, errorCaja, vacio } from './ui.js';
import { conDia } from './fechas.js?v=1';
import { collage, chica } from './collage.js?v=1';
import { qrSvg, ean13Svg, eanNormalizar, eanInterno } from './codigos.js';

export const TITULOS_EXTRA = {
  gastos: ['Gastos', 'hielo, bolsas, mermas y la ganancia real'],
  etiquetas: ['Etiquetas', 'códigos de barras para imprimir'],
  qr: ['QR de la tienda', 'para pegarlo y que entren directo'],
  combos: ['Combos', 'paquetes con precio especial'],
  premios: ['Premios', 'quién ya completó su tarjeta'],
  agotados: ['Agotados', 'archivar lo que ya no se vende'],
  auditoria: ['Auditoría', 'lo que dice la app contra lo que hay'],
  reparto: ['Cobros para Víctor', 'lo que le toca a cada quien por sus productos']
};
export const SUBS_EXTRA = [
  { id: 'gastos', nombre: 'Gastos', permiso: 'gastos.lista', oculta: true },
  { id: 'etiquetas', nombre: 'Etiquetas', permiso: 'prod.guardar', oculta: true },
  { id: 'qr', nombre: 'QR', permiso: 'secciones.lista', oculta: true },
  { id: 'combos', nombre: 'Combos', permiso: 'combos.lista' },
  { id: 'premios', nombre: 'Premios', permiso: 'premios.lista', oculta: true },
  { id: 'agotados', nombre: 'Agotados', permiso: 'agotados.revisar', oculta: true },
  { id: 'auditoria', nombre: 'Auditoría', permiso: 'inv.lista' },
  { id: 'reparto', nombre: 'Víctor', permiso: 'reparto.resumen' }
];

// Como "on", pero si la vista se dibuja otra vez reemplaza el escuchador en lugar de sumar otro.
export function on(root, tipo, selector, fn) {
  root.__h = root.__h || {};
  const k = tipo + '|' + selector;
  if (root.__h[k]) root.removeEventListener(tipo, root.__h[k]);
  const h = (ev) => { const el = ev.target.closest(selector); if (el && root.contains(el)) fn(el, ev); };
  root.__h[k] = h; root.addEventListener(tipo, h);
}

const cargando = () => html`<div class="cargando">Cargando…</div>`;
const volver = html`<p><a class="btn btn--suave btn--chico" href="#/admin/secciones">Volver a Secciones</a></p>`;
const nombreMes = (m) => { const [a, n] = m.split('-'); return new Date(Number(a), Number(n) - 1, 1).toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }); };

// ====================== GASTOS ======================
export async function vGastos(c, mes) {
  mount(c, cargando());
  const r = await api('gastos.lista', mes ? { mes } : {});
  if (!r.ok) { mount(c, errorCaja(r.error)); return; }
  mount(c, html`
    ${volver}
    <div class="caja">
      <div><strong class="num">${money(r.ventas)}</strong><span>Vendido en ${nombreMes(r.mes)}</span></div>
      <div><strong class="num">${money(r.costoProductos)}</strong><span>Lo que costó lo vendido</span></div>
      <div><strong class="num">${money(r.totalGastos)}</strong><span>Gastos del mes</span></div>
      <div class="destacada"><strong class="num">${money(r.gananciaReal)}</strong><span>Ganancia real</span></div>
    </div>
    <section>
      <h2>Anotar un gasto</h2>
      <form id="form-gasto" class="fila-admin" style="align-items:flex-end;flex-wrap:wrap;gap:12px">
        ${campo({ id: 'g-concepto', etiqueta: 'En qué se gastó', attrs: 'maxlength="80" placeholder="Hielo, bolsas, merma…" required' })}
        ${campo({ id: 'g-monto', etiqueta: 'Cuánto', tipo: 'number', attrs: 'inputmode="decimal" min="0.5" step="0.5" required' })}
        <button class="btn btn--rojo" type="submit">Agregar gasto</button>
      </form>
      <div id="g-error"></div>
    </section>
    <section>
      <h2>Gastos de ${nombreMes(r.mes)}</h2>
      ${r.gastos.length === 0 ? vacio('Todavía no hay gastos este mes.') : r.gastos.map((g) => html`
        <div class="fila-admin">
          <div><div class="fila-admin__nombre">${g.concepto}</div><div class="fila-admin__meta">${conDia(g.fecha)}</div></div>
          <div class="fila-admin__acc"><strong>${money(g.monto)}</strong>${g.monto > 0 ? html`<button class="btn btn--suave btn--chico" data-anular="${g.id}">Anular</button>` : ''}</div>
        </div>`)}
      <p class="suave">La ganancia real es lo vendido menos lo que costaron los productos (con el costo actual de cada uno) y menos los gastos.</p>
    </section>`);
  $('#form-gasto', c).addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.submitter || $('button[type=submit]', c);
    const res = await ocupado(btn, 'Guardando…', () => api('gastos.agregar', { concepto: $('#g-concepto', c).value, monto: $('#g-monto', c).value }));
    if (!res.ok) { $('#g-error', c).textContent = res.error; return; }
    toast('Gasto anotado.');
    vGastos(c, mes);
  });
  on(c, 'click', '[data-anular]', async (b) => {
    if (!(await confirmar({ titulo: 'Anular gasto', mensaje: 'Queda en la hoja como anulado y deja de sumar.', si: 'Anular' }))) return;
    const res = await ocupado(b, 'Anulando…', () => api('gastos.borrar', { id: b.dataset.anular }));
    if (!res.ok) { toast(res.error, 'error'); return; }
    toast('Gasto anulado.');
    vGastos(c, mes);
  });
}

// ====================== QR ======================
export async function vQr(c) {
  const base = new URL('../', location.href.split('#')[0]).href;
  const opciones = [
    { id: 'tienda', nombre: 'La tienda', url: base },
    { id: 'catalogo', nombre: 'Directo al catálogo', url: base + 'catalogo.html' },
    { id: 'kiosco', nombre: 'Modo kiosco (tablet)', url: base + 'catalogo.html?kiosco=1' }
  ];
  const dibujar = (url) => {
    $('#qr-caja', c).innerHTML = qrSvg(url, 260);
    $('#qr-url', c).textContent = url;
  };
  mount(c, html`
    ${volver}
    <section>
      <h2>¿A dónde lleva?</h2>
      <div class="filtros">${opciones.map((o, i) => html`<button class="btn ${i === 0 ? 'btn--rojo' : 'btn--suave'} btn--chico" data-qr="${o.url}">${o.nombre}</button>`)}</div>
      <div id="qr-caja" style="margin:16px 0;width:260px;max-width:100%;background:#fff;padding:8px;border-radius:12px"></div>
      <p class="suave" id="qr-url"></p>
      <div class="acciones"><button class="btn btn--rojo" id="qr-imprimir">Imprimir</button><button class="btn btn--suave" id="qr-bajar">Descargar imagen</button></div>
    </section>`);
  let actual = opciones[0].url;
  dibujar(actual);
  on(c, 'click', '[data-qr]', (b) => {
    actual = b.dataset.qr; dibujar(actual);
    $$('[data-qr]', c).forEach((x) => { x.classList.toggle('btn--rojo', x === b); x.classList.toggle('btn--suave', x !== b); });
  });
  $('#qr-imprimir', c).addEventListener('click', () => imprimir(html`<div class="qr-hoja">${raw(qrSvg(actual, 380))}<p>Escanea para entrar a la Tiendita</p></div>`));
  $('#qr-bajar', c).addEventListener('click', () => {
    const blob = new Blob([qrSvg(actual, 1024)], { type: 'image/svg+xml' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'qr-tiendita.svg'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
}

// Imprime solo lo que se le pase (el resto de la página se oculta con CSS de impresión).
function imprimir(contenido) {
  let el = $('#para-imprimir');
  if (!el) { el = document.createElement('div'); el.id = 'para-imprimir'; document.body.appendChild(el); }
  mount(el, contenido);
  document.body.classList.add('imprimiendo');
  const fin = () => { document.body.classList.remove('imprimiendo'); el.innerHTML = ''; window.removeEventListener('afterprint', fin); };
  window.addEventListener('afterprint', fin);
  setTimeout(() => window.print(), 50);
}

// ====================== ETIQUETAS ======================
export async function vEtiquetas(c) {
  mount(c, cargando());
  const r = await api('inv.lista');
  if (!r.ok) { mount(c, errorCaja(r.error)); return; }
  const prods = r.productos.filter((p) => p.activo !== false).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const elegidos = new Set();
  const conCodigo = (p) => !!eanNormalizar(p.codigoBarras);
  const dibujar = () => {
    const sin = prods.filter((p) => !p.codigoBarras);
    mount(c, html`
      ${volver}
      <section>
        <p class="suave">Elige los productos y toca Imprimir: sale una etiqueta por producto con nombre, precio y código de barras. ${sin.length ? 'Los que no tienen código reciben uno interno al tocar el botón de abajo.' : ''}</p>
        <div class="acciones">
          <button class="btn btn--suave" data-todos="1">Elegir todos</button>
          <button class="btn btn--suave" data-todos="0">Quitar todos</button>
          ${sin.length ? html`<button class="btn btn--suave" id="et-asignar">Dar código a los ${sin.length} que no tienen</button>` : ''}
          <button class="btn btn--rojo" id="et-imprimir" ${elegidos.size ? '' : raw('disabled')}>Imprimir ${elegidos.size || ''}</button>
        </div>
        <div id="et-error"></div>
        ${prods.map((p) => html`
          <label class="fila-admin" style="cursor:pointer">
            <div><div class="fila-admin__nombre">${p.nombre}</div>
              <div class="fila-admin__meta">${money(p.precio)} · ${p.codigoBarras ? (conCodigo(p) ? 'Código ' + p.codigoBarras : 'Código ' + p.codigoBarras + ' (no es EAN, no se imprime)') : 'Sin código'}</div></div>
            <div class="fila-admin__acc"><input type="checkbox" data-sku="${p.sku}" ${elegidos.has(p.sku) ? raw('checked') : ''} ${conCodigo(p) ? '' : raw('disabled')} style="width:24px;height:24px"></div>
          </label>`)}
      </section>`);
  };
  dibujar();
  on(c, 'change', '[data-sku]', (i) => { if (i.checked) elegidos.add(i.dataset.sku); else elegidos.delete(i.dataset.sku); $('#et-imprimir', c).disabled = !elegidos.size; $('#et-imprimir', c).textContent = 'Imprimir ' + (elegidos.size || ''); });
  on(c, 'click', '[data-todos]', (b) => { elegidos.clear(); if (b.dataset.todos === '1') prods.filter(conCodigo).forEach((p) => elegidos.add(p.sku)); dibujar(); });
  on(c, 'click', '#et-imprimir', () => {
    const lista = prods.filter((p) => elegidos.has(p.sku) && conCodigo(p));
    imprimir(html`<div class="etiquetas">${lista.map((p) => html`
      <div class="etiqueta"><div class="etiqueta__nombre">${p.nombre}</div><div class="etiqueta__precio">${money(p.precio)}</div>${raw(ean13Svg(p.codigoBarras, 170, 50))}</div>`)}</div>`);
  });
  on(c, 'click', '#et-asignar', async (b) => {
    const usados = prods.map((p) => String(p.codigoBarras || '')).filter((x) => /^200\d{10}$/.test(x)).map((x) => parseInt(x.slice(3, 12), 10));
    let n = (usados.length ? Math.max(...usados) : 0) + 1;
    const sin = prods.filter((p) => !p.codigoBarras);
    if (!(await confirmar({ titulo: 'Dar códigos internos', mensaje: 'Se guardará un código de barras propio en ' + sin.length + ' producto(s). Los códigos reales de fábrica no se tocan. ¿Continuar?', si: 'Dar códigos' }))) return;
    await ocupado(b, 'Guardando…', async () => {
      for (const p of sin) {
        const cod = eanInterno(n++);
        const res = await api('prod.guardar', { sku: p.sku, nombre: p.nombre, categoria: p.categoria, precio: p.precio, stockMinimo: p.stockMinimo, costo: p.costo, codigoBarras: cod, imagenUrl: p.imagenUrl, activo: p.activo, reqId: newReqId() });
        if (!res.ok) { $('#et-error', c).textContent = 'No se pudo guardar ' + p.nombre + ': ' + res.error; return; }
        p.codigoBarras = cod;
      }
      toast('Listo, ya tienen código.');
    });
    dibujar();
  });
}

// ====================== COMBOS ======================
// Se arma tocando productos con foto. Reglas: alcanzan tantos combos como el producto que menos alcance;
// si se acaba uno de los productos, todo el combo se agota. La foto del combo junta las fotos de cada producto.
export async function vCombos(c) {
  mount(c, cargando());
  const [rc, rp, rs] = await Promise.all([api('combos.lista'), api('inv.lista'), api('secciones.lista')]);
  if (!rc.ok || !rp.ok) { mount(c, errorCaja((rc.ok ? rp : rc).error)); return; }
  const prods = rp.productos.filter((p) => p.activo !== false).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const por = {}; prods.forEach((p) => { por[p.sku] = p; });
  const sec = rs && rs.ok ? rs.secciones.find((x) => x.clave === 'combos') : null;
  const normal = (items) => items.reduce((a, i) => a + ((por[i.sku] || {}).precio || 0) * i.cantidad, 0);
  const alcanzan = (items) => (items.length ? Math.min(...items.map((i) => { const p = por[i.sku]; return p ? Math.floor((p.stock || 0) / i.cantidad) : 0; })) : 0);
  const quienLimita = (items) => { let m = null, q = Infinity; items.forEach((i) => { const p = por[i.sku]; const n = p ? Math.floor((p.stock || 0) / i.cantidad) : 0; if (n < q) { q = n; m = p ? p.nombre : i.sku; } }); return m; };
  const mini = (items) => raw(collage(items.map((i) => ({ nombre: (por[i.sku] || {}).nombre || i.sku, cantidad: i.cantidad, img: (por[i.sku] || {}).imagenUrl }))));
  const corto = (n) => String(n).split(/\s+/).slice(0, 2).join(' ');

  const tile = (p) => html`
    <div class="cb-tile" data-sku="${p.sku}" data-buscar="${(p.nombre + ' ' + (p.categoria || '')).toLowerCase()}">
      <button type="button" class="cb-tile__main" data-mas aria-label="Agregar ${p.nombre}">
        <span class="cb-tile__foto">${p.imagenUrl ? raw('<img src="' + chica(p.imagenUrl).replace(/"/g, '') + '" alt="" loading="lazy" decoding="async">') : raw('<b>' + p.nombre.charAt(0).toUpperCase().replace(/[<>&]/g, '') + '</b>')}</span>
        <span class="cb-tile__nom">${p.nombre}</span>
        <span class="cb-tile__meta num">${money(p.precio)} · quedan ${p.stock}</span>
      </button>
      <div class="cb-tile__ctl"><button type="button" data-menos aria-label="Quitar uno">−</button><b class="num" data-n>0</b><button type="button" data-mas aria-label="Agregar uno">+</button></div>
    </div>`;

  let e = null, sel = {}, nombreAuto = true;
  const items = () => Object.keys(sel).filter((k) => sel[k] > 0 && por[k]).map((k) => ({ sku: k, cantidad: sel[k] }));
  const actualizar = () => {
    $$('.cb-tile', c).forEach((t) => { const n = sel[t.dataset.sku] || 0; t.classList.toggle('on', n > 0); $('[data-n]', t).textContent = n; });
    const it = items(); const tot = normal(it);
    const r = $('#cb-resumen', c);
    if (!it.length) r.innerHTML = '<p class="suave" style="margin:0">Todavía no elegiste productos. Toca los de arriba.</p>';
    else {
      const q = alcanzan(it);
      r.innerHTML = '<div class="cb-resumen__foto">' + collage(it.map((i) => ({ nombre: por[i.sku].nombre, cantidad: i.cantidad, img: por[i.sku].imagenUrl }))) + '</div>' +
        '<div class="cb-resumen__txt"><b>' + it.map((i) => i.cantidad + ' × ' + por[i.sku].nombre.replace(/[<>&"]/g, '')).join(' + ') + '</b>' +
        '<span>Por separado: ' + money(tot) + '</span><span>' + (q < 1 ? 'Ahorita no alcanza: falta ' + String(quienLimita(it)).replace(/[<>&"]/g, '') : 'Alcanzan ' + q + ' combo' + (q === 1 ? '' : 's')) + ' (manda el producto que menos alcance)</span>' +
        '<span>Si se acaba uno de estos productos, todo el combo se agota.</span></div>';
    }
    if (nombreAuto) $('#cb-nombre', c).value = it.map((i) => corto(por[i.sku].nombre)).join(' + ').slice(0, 60);
    const sug = Math.floor(tot * 0.9);
    $('#cb-info', c).innerHTML = tot ? 'Por separado cuestan ' + money(tot) + '. El combo debe costar igual o menos. ' + (sug >= 1 && it.length >= 2 ? '<button type="button" class="btn btn--suave btn--chico" id="cb-sug">Poner ' + money(sug) + ' (10% menos)</button>' : '') : '';
  };
  const pintar = (edit) => {
    e = edit || { id: '', nombre: '', precio: '', items: [], activo: true };
    sel = {}; e.items.forEach((i) => { sel[i.sku] = i.cantidad; });
    nombreAuto = !e.id;
    mount(c, html`
      ${sec ? html`<section class="cb-estado ${sec.encendida ? 'cb-estado--on' : 'cb-estado--off'}">
        <div><b>${sec.encendida ? 'Los combos están prendidos en la tienda' : 'Los combos están apagados: los clientes todavía no los ven'}</b></div>
        <button class="btn btn--suave btn--chico" type="button" data-sec="${sec.encendida ? '0' : '1'}">${sec.encendida ? 'Apagar' : 'Prender'}</button>
      </section>` : ''}
      <section>
        <h2>${e.id ? 'Editar combo' : 'Nuevo combo'}</h2>
        <p class="suave">1. Toca los productos que lleva (cada toque suma una pieza). 2. Ponle precio. 3. Guarda.</p>
        <input id="cb-buscar" class="input" type="search" placeholder="Buscar producto…" autocomplete="off" enterkeyhint="search">
        <div class="cb-grid" id="cb-grid">${prods.map(tile)}</div>
        <p class="suave" id="cb-nada" hidden>No hay productos con ese nombre.</p>
        <form id="form-combo" class="cb-form">
          <div class="cb-resumen" id="cb-resumen"></div>
          ${campo({ id: 'cb-nombre', etiqueta: 'Nombre del combo', valor: e.nombre, attrs: 'maxlength="60" placeholder="Se arma solo, lo puedes cambiar" required' })}
          ${campo({ id: 'cb-precio', etiqueta: 'Precio del combo', tipo: 'number', valor: e.precio, attrs: 'inputmode="decimal" min="1" step="0.5" required' })}
          <p class="suave" id="cb-info"></p>
          <div id="cb-error"></div>
          <div class="acciones">${e.id ? html`<button class="btn btn--suave" type="button" id="cb-cancelar">Cancelar</button>` : ''}<button class="btn btn--rojo" type="submit">Guardar combo</button></div>
        </form>
      </section>
      <section>
        <h2>Combos creados</h2>
        ${rc.combos.length === 0 ? vacio('Todavía no hay combos.') : html`<div class="cb-lista">${rc.combos.map((cb) => { const q = alcanzan(cb.items); return html`
          <article class="cb-card ${q < 1 ? 'cb-card--agotado' : ''}">
            <div class="cb-card__foto">${mini(cb.items)}</div>
            <div class="cb-card__txt">
              <div class="fila-admin__nombre">${cb.nombre} · ${money(cb.precio)}</div>
              <div class="fila-admin__meta">${cb.items.map((i) => i.cantidad + ' × ' + ((por[i.sku] || {}).nombre || i.sku)).join(' + ')}</div>
              <div class="fila-admin__meta">Por separado ${money(normal(cb.items))} · ${q < 1 ? 'Agotado: se acabó ' + quienLimita(cb.items) : 'Alcanzan ' + q} · ${cb.activo ? 'a la venta' : 'oculto'}</div>
              <div class="fila-admin__acc"><button class="btn btn--suave btn--chico" data-editar="${cb.id}">Editar</button><button class="btn btn--suave btn--chico" data-activo="${cb.id}">${cb.activo ? 'Ocultar' : 'Mostrar'}</button></div>
            </div>
          </article>`; })}</div>`}
      </section>`);

    actualizar();
    $('#cb-nombre', c).addEventListener('input', () => { nombreAuto = false; });
    $('#cb-buscar', c).addEventListener('input', (ev) => {
      const q = ev.target.value.trim().toLowerCase(); let vis = 0;
      $$('.cb-tile', c).forEach((t) => { const ok = !q || t.dataset.buscar.includes(q); t.hidden = !ok; if (ok) vis++; });
      $('#cb-nada', c).hidden = vis > 0;
    });
    const cancelar = $('#cb-cancelar', c); if (cancelar) cancelar.addEventListener('click', () => pintar());
    $('#form-combo', c).addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const it = items();
      if (it.length < 2) { $('#cb-error', c).textContent = 'Elige al menos 2 productos distintos.'; return; }
      const btn = ev.submitter || $('button[type=submit]', c);
      const res = await ocupado(btn, 'Guardando…', () => api('combos.guardar', { id: e.id, nombre: $('#cb-nombre', c).value, precio: $('#cb-precio', c).value, items: it, activo: e.activo }));
      if (!res.ok) { $('#cb-error', c).textContent = res.error; return; }
      toast('Combo guardado.'); vCombos(c);
    });
  };
  pintar();
  // Los clics se registran una sola vez por pantalla; siempre llaman a la versión más reciente (así no se duplican).
  c.__cb = {
    mas: (b) => { const k = b.closest('.cb-tile').dataset.sku; if (!sel[k] && items().length >= 6) { toast('Un combo lleva hasta 6 productos distintos.', 'error'); return; } sel[k] = Math.min(10, (sel[k] || 0) + 1); actualizar(); },
    menos: (b) => { const k = b.closest('.cb-tile').dataset.sku; sel[k] = Math.max(0, (sel[k] || 0) - 1); actualizar(); },
    sug: () => { $('#cb-precio', c).value = Math.floor(normal(items()) * 0.9); },
    sec: async (b) => {
      const res = await ocupado(b, 'Guardando…', () => api('secciones.cambiar', { clave: 'combos', encendida: b.dataset.sec === '1' }));
      if (!res.ok) { toast(res.error, 'error'); return; }
      vCombos(c);
    },
    editar: (b) => { const cb = rc.combos.find((x) => x.id === b.dataset.editar); if (cb) { pintar(cb); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
    activo: async (b) => {
      const cb = rc.combos.find((x) => x.id === b.dataset.activo);
      const res = await ocupado(b, 'Guardando…', () => api('combos.guardar', { id: cb.id, nombre: cb.nombre, precio: cb.precio, items: cb.items, activo: !cb.activo }));
      if (!res.ok) { toast(res.error, 'error'); return; }
      vCombos(c);
    }
  };
  if (!c.__cbOn) {
    c.__cbOn = true;
    on(c, 'click', '.cb-tile [data-mas]', (b) => c.__cb.mas(b));
    on(c, 'click', '.cb-tile [data-menos]', (b) => c.__cb.menos(b));
    on(c, 'click', '#cb-sug', () => c.__cb.sug());
    on(c, 'click', '[data-sec]', (b) => c.__cb.sec(b));
    on(c, 'click', '[data-editar]', (b) => c.__cb.editar(b));
    on(c, 'click', '[data-activo]', (b) => c.__cb.activo(b));
  }
}

// ====================== PREMIOS ======================
export async function vPremios(c) {
  mount(c, cargando());
  const r = await api('premios.lista');
  if (!r.ok) { mount(c, errorCaja(r.error)); return; }
  mount(c, html`
    ${volver}
    <p class="suave">Cada ${r.meta} compras, la siguiente es gratis. Cuando alguien completa su tarjeta, entrégale su premio y toca el botón para que empiece otra.</p>
    ${r.personas.map((p) => html`
      <div class="fila-admin">
        <div><div class="fila-admin__nombre">${p.nombre} ${p.listo ? html`<span class="sello sello--ok">Premio listo</span>` : ''}</div>
          <div class="fila-admin__meta">${p.compras} de ${p.meta} compras · racha de ${p.racha} día${p.racha === 1 ? '' : 's'} · premios entregados: ${p.canjeados}</div></div>
        <div class="fila-admin__acc">${p.listo ? html`<button class="btn btn--rojo" data-entregar="${p.correo}" data-nombre="${p.nombre}">Entregar premio</button>` : ''}</div>
      </div>`)}`);
  on(c, 'click', '[data-entregar]', async (b) => {
    if (!(await confirmar({ titulo: 'Entregar premio', mensaje: 'Se anota que ' + b.dataset.nombre + ' ya recibió su premio y su tarjeta vuelve a empezar.', si: 'Entregar' }))) return;
    const res = await ocupado(b, 'Guardando…', () => api('premios.entregar', { correo: b.dataset.entregar }));
    if (!res.ok) { toast(res.error, 'error'); return; }
    toast('Premio entregado.'); vPremios(c);
  });
}

// ====================== AGOTADOS ======================
export async function vAgotados(c, dias) {
  mount(c, cargando());
  const r = await api('agotados.revisar', dias ? { dias } : {});
  if (!r.ok) { mount(c, errorCaja(r.error)); return; }
  mount(c, html`
    ${volver}
    <p class="suave">Se archivan los productos sin existencias que llevan más de ${r.dias} días sin venderse. Se ocultan sin perder su historial y los puedes sacar del archivo cuando quieras. Con la sección prendida, esto se revisa solo una vez al día.</p>
    <form id="form-dias" class="fila-admin" style="align-items:flex-end;gap:12px">
      ${campo({ id: 'ag-dias', etiqueta: 'Días sin venderse', tipo: 'number', valor: r.dias, attrs: 'min="7" max="365" inputmode="numeric"' })}
      <button class="btn btn--suave" type="submit">Revisar</button>
    </form>
    <section>
      <h2>${r.candidatos.length ? 'Se archivarían ' + r.candidatos.length : 'Nada que archivar'}</h2>
      ${r.candidatos.map((p) => html`<div class="fila-admin"><div><div class="fila-admin__nombre">${p.nombre}</div><div class="fila-admin__meta">Última venta: ${p.ultimaVenta}</div></div></div>`)}
      ${r.candidatos.length ? html`<div class="acciones"><button class="btn btn--rojo" id="ag-archivar">Archivar ahora</button></div>` : ''}
    </section>`);
  $('#form-dias', c).addEventListener('submit', (e) => { e.preventDefault(); vAgotados(c, $('#ag-dias', c).value); });
  const b = $('#ag-archivar', c);
  if (b) b.addEventListener('click', async () => {
    if (!(await confirmar({ titulo: 'Archivar agotados', mensaje: 'Se archivan ' + r.candidatos.length + ' producto(s). Puedes sacarlos del archivo después.', si: 'Archivar' }))) return;
    const res = await ocupado(b, 'Archivando…', () => api('agotados.revisar', { dias: r.dias, ejecutar: true }));
    if (!res.ok) { toast(res.error, 'error'); return; }
    toast('Archivados: ' + res.archivados.length + '.'); vAgotados(c, r.dias);
  });
}


// ====================== AUDITORIA ======================
// Se ve lo que dice la app, se escribe lo que hay de verdad y sale cuanto falta o sobra (y cuanto vale).
// No cambia el inventario: para ajustarlo se usa "Contar inventario".
export async function vAuditoria(c) {
  mount(c, cargando());
  const r = await api('inv.lista');
  if (!r.ok) { mount(c, errorCaja(r.error)); return; }
  const ORDEN = ['Sopas', 'Snacks', 'Dulces', 'Helados', 'Bebidas'];
  const rango = (x) => { const i = ORDEN.indexOf(x); return i >= 0 ? i : ORDEN.length; };
  const prods = r.productos.filter((p) => p.activo !== false)
    .sort((a, b) => (rango(a.categoria) - rango(b.categoria)) || (a.categoria || '').localeCompare(b.categoria || '', 'es') || a.nombre.localeCompare(b.nombre, 'es'));
  const KEY = 'tiendita.auditoria.borrador';
  let real = {}; try { real = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { real = {}; }
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(real)); } catch (e) { /* sin guardado */ } };
  let paso = 'contar';
  const dif = (p) => (real[p.sku] == null ? null : real[p.sku] - (p.stock || 0));
  const contados = () => prods.filter((p) => real[p.sku] != null);
  const faltan = () => prods.filter((p) => dif(p) < 0);
  const sobran = () => prods.filter((p) => dif(p) > 0);
  const suma = (arr, f) => arr.reduce((t, p) => t + f(p), 0);
  const costoDe = (p) => Number(p.costo) || 0;
  const tot = () => {
    const f = faltan(), s = sobran();
    return { pf: suma(f, (p) => -dif(p)), ps: suma(s, (p) => dif(p)), cf: suma(f, (p) => -dif(p) * costoDe(p)), vf: suma(f, (p) => -dif(p) * (Number(p.precio) || 0)) };
  };
  const grupos = (arr) => { const g = []; arr.forEach((p) => { const k = p.categoria || 'Otros'; let x = g.find((y) => y.k === k); if (!x) { x = { k, items: [] }; g.push(x); } x.items.push(p); }); return g; };
  const etiqueta = (d) => (d == null ? '' : d === 0 ? 'igual' : (d > 0 ? '+' : '') + d);
  const clase = (d) => 'sello' + (d == null ? '' : d === 0 ? ' sello--ok' : ' sello--rojo');
  const resumenTxt = () => {
    const t = tot(); const l = ['Auditoria Tiendita de Adolfo - ' + new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long' }), '',
      'Contados ' + contados().length + ' de ' + prods.length + ' productos', ''];
    if (faltan().length) { l.push('FALTAN'); faltan().forEach((p) => l.push('- ' + p.nombre + ': habia ' + (p.stock || 0) + ', hay ' + real[p.sku] + ' (faltan ' + (-dif(p)) + ')')); l.push(''); }
    if (sobran().length) { l.push('SOBRAN'); sobran().forEach((p) => l.push('- ' + p.nombre + ': habia ' + (p.stock || 0) + ', hay ' + real[p.sku] + ' (sobran ' + dif(p) + ')')); l.push(''); }
    l.push('Faltan ' + t.pf + ' piezas = ' + money(t.cf) + ' al costo (' + money(t.vf) + ' a precio de venta)');
    if (t.ps) l.push('Sobran ' + t.ps + ' piezas');
    return l.join('\n');
  };
  const dibujar = () => {
    if (paso === 'contar') {
      const t = tot();
      mount(c, html`
        <p class="suave">Aquí ves lo que dice la app. Escribe lo que hay de verdad y abajo ves cuánto falta o sobra. Esto no cambia el inventario. Lo que escribes se guarda en este teléfono mientras cuentas.</p>
        <div class="acciones">
          <button class="btn btn--suave" id="au-igual">Lo vacío está bien</button>
          <button class="btn btn--suave" id="au-limpiar">Empezar de nuevo</button>
        </div>
        ${grupos(prods).map((g) => html`
          <h2 style="margin:16px 0 4px">${g.k}</h2>
          ${g.items.map((p) => html`
            <div class="fila-admin">
              <div><div class="fila-admin__nombre">${p.nombre}</div><div class="fila-admin__meta num">En la app: ${p.stock || 0}</div></div>
              <div class="fila-admin__acc" style="display:flex;gap:8px;align-items:center">
                <span class="${clase(dif(p))}" data-dif="${p.sku}">${etiqueta(dif(p))}</span>
                <input type="number" inputmode="numeric" min="0" step="1" data-sku="${p.sku}" value="${real[p.sku] == null ? '' : real[p.sku]}" placeholder="—" aria-label="Cuántos hay de ${p.nombre}" style="width:76px;text-align:center;font-size:18px;padding:8px">
              </div>
            </div>`)}`)}
        <div class="acciones" style="position:sticky;bottom:8px;margin-top:16px">
          <button class="btn btn--rojo" id="au-ver" style="flex:1"><span id="au-res">Ver resultado · contados ${contados().length} de ${prods.length} · faltan ${t.pf}</span></button>
        </div>`);
    } else {
      const t = tot(); const f = faltan(), s = sobran();
      mount(c, html`
        <h2>Resultado</h2>
        <p class="suave">Contaste ${contados().length} de ${prods.length} productos.</p>
        <div class="fila-admin"><div><div class="fila-admin__nombre">Faltan ${t.pf} piezas</div>
          <div class="fila-admin__meta num">${money(t.cf)} al costo · ${money(t.vf)} a precio de venta</div></div></div>
        ${t.ps ? html`<div class="fila-admin"><div class="fila-admin__nombre">Sobran ${t.ps} piezas</div></div>` : ''}
        ${f.length ? html`<h3 style="margin:12px 0 4px">Lo que falta</h3>${f.map((p) => html`<div class="fila-admin"><div><div class="fila-admin__nombre">${p.nombre}</div><div class="fila-admin__meta num">Había ${p.stock || 0}, hay ${real[p.sku]} · ${money(-dif(p) * costoDe(p))} al costo</div></div><div class="fila-admin__acc"><b>${dif(p)}</b></div></div>`)}` : html`<p class="suave">No falta nada de lo contado.</p>`}
        ${s.length ? html`<h3 style="margin:12px 0 4px">Lo que sobra</h3>${s.map((p) => html`<div class="fila-admin"><div><div class="fila-admin__nombre">${p.nombre}</div><div class="fila-admin__meta num">Había ${p.stock || 0}, hay ${real[p.sku]}</div></div><div class="fila-admin__acc"><b>+${dif(p)}</b></div></div>`)}` : ''}
        <textarea id="au-msg" rows="10" readonly style="width:100%;font-size:15px;padding:10px;margin-top:12px"></textarea>
        <div class="acciones" style="margin-top:12px">
          <button class="btn btn--suave" id="au-editar">Seguir contando</button>
          <button class="btn btn--rojo" id="au-copiar">Copiar</button>
          <a class="btn btn--suave" id="au-wa" target="_blank" rel="noopener">WhatsApp</a>
        </div>
        <p class="suave" style="margin-top:12px">Para dejar el inventario igual a lo que contaste y repartir lo que faltó, usa <a href="#/admin/corte">Contar inventario</a>.</p>`);
      const x = resumenTxt(); $('#au-msg', c).value = x; $('#au-wa', c).href = 'https://wa.me/?text=' + encodeURIComponent(x);
    }
  };
  dibujar();
  on(c, 'input', '[data-sku]', (i) => {
    const p = prods.find((q) => q.sku === i.dataset.sku); if (!p) return;
    if (i.value === '') delete real[p.sku]; else real[p.sku] = Math.max(0, Math.floor(Number(i.value)) || 0);
    guardar();
    const tag = c.querySelector('[data-dif="' + p.sku + '"]'); if (tag) { tag.textContent = etiqueta(dif(p)); tag.className = clase(dif(p)); }
    const b = $('#au-res', c); if (b) b.textContent = 'Ver resultado · contados ' + contados().length + ' de ' + prods.length + ' · faltan ' + tot().pf;
  });
  on(c, 'click', '#au-igual', () => { prods.forEach((p) => { if (real[p.sku] == null) real[p.sku] = p.stock || 0; }); guardar(); dibujar(); });
  on(c, 'click', '#au-limpiar', async () => {
    if (!(await confirmar({ titulo: 'Empezar de nuevo', mensaje: 'Se borra lo que llevas contado.', si: 'Borrar' }))) return;
    real = {}; guardar(); dibujar();
  });
  on(c, 'click', '#au-ver', () => { paso = 'resultado'; dibujar(); window.scrollTo(0, 0); });
  on(c, 'click', '#au-editar', () => { paso = 'contar'; dibujar(); });
  on(c, 'click', '#au-copiar', async () => {
    const t = resumenTxt();
    try { await navigator.clipboard.writeText(t); }
    catch (e) { const ta = $('#au-msg', c); ta.removeAttribute('readonly'); ta.select(); ta.setSelectionRange(0, 99999); document.execCommand('copy'); ta.setAttribute('readonly', ''); }
    toast('Copiado.');
  });
}


// ====================== REPARTO SAM / VÍCTOR ======================
// Solo lee las ventas: no toca deudas ni cobros de nadie.
export async function vReparto(c, modo) {
  mount(c, cargando());
  const r = await api('reparto.resumen', modo === 'todo' ? { modo: 'todo' } : {});
  if (!r.ok) { mount(c, errorCaja(r.error)); return; }
  const TD = 'padding:10px 8px;border-bottom:1px solid var(--borde)';
  const filaProd = (p) => html`<div class="renglon"><div>${p.nombre}<br><small>${p.unidades} pza</small></div><div class="num"><strong>${money(p.monto)}</strong></div></div>`;
  mount(c, html`
    <p class="suave">${r.desde ? 'Desde el último reparto (' + r.desde + ')' : (modo === 'todo' ? 'Todo lo vendido desde el inicio' : 'Desde el inicio: todavía no se ha hecho ningún reparto')} · hasta ahora (${r.hasta}).</p>
    <div class="caja">
      <div class="destacada"><strong class="num">${money(r.leTocaVictor)}</strong><span>Le toca a Víctor</span></div>
      <div><strong class="num">${money(r.leTocaSam)}</strong><span>Le toca a Sam</span></div>
      <div><strong class="num">${money(r.totalVendido)}</strong><span>Total vendido</span></div>
    </div>
    <section>
      <h2>La cuenta</h2>
      <table style="width:100%;border-collapse:collapse;font-size:15px">
        <thead><tr style="text-align:left"><th style="${TD}"></th><th style="${TD};text-align:right">Piezas</th><th style="${TD};text-align:right">Vendido</th></tr></thead>
        <tbody>
          <tr><td style="${TD}"><strong>Productos de Víctor</strong><br><small>vendidos a los demás</small></td><td style="${TD};text-align:right" class="num">${r.victor.otrosUnidades}</td><td style="${TD};text-align:right" class="num"><strong>${money(r.victor.otros)}</strong></td></tr>
          <tr><td style="${TD}"><strong>Productos de Víctor</strong><br><small>los que se llevó él (no se cobran)</small></td><td style="${TD};text-align:right" class="num">${r.victor.propioUnidades}</td><td style="${TD};text-align:right" class="num">${money(r.victor.propio)}</td></tr>
          <tr><td style="${TD}"><strong>Productos de Sam</strong><br><small>todo lo demás</small></td><td style="${TD};text-align:right" class="num">${r.sam.unidades}</td><td style="${TD};text-align:right" class="num"><strong>${money(r.sam.total)}</strong></td></tr>
          <tr><td style="${TD}"><strong>Total vendido</strong></td><td style="${TD};text-align:right" class="num">${r.sam.unidades + r.victor.unidades}</td><td style="${TD};text-align:right" class="num"><strong>${money(r.totalVendido)}</strong></td></tr>
        </tbody>
      </table>
      <p class="suave">A Víctor le toca lo que se vendió de sus productos a otras personas. A Sam, todo lo demás. Lo que Víctor se lleva de sus propios productos no se cobra.</p>
    </section>
    <div class="dos-col">
      <section>
        <h2>De Víctor (${r.victor.productos.length})</h2>
        ${r.victor.productos.length ? r.victor.productos.map(filaProd) : vacio('Sin ventas todavía')}
        ${r.victor.personas.length ? html`<details class="ayuda"><summary>Quién se llevó sus productos</summary>${r.victor.personas.map((p) => html`<div class="renglon"><div>${p.nombre}<br><small>${p.unidades} pza</small></div><div class="num"><strong>${money(p.monto)}</strong></div></div>`)}</details>` : ''}
      </section>
      <section>
        <h2>De Sam (${r.sam.productos.length})</h2>
        ${r.sam.productos.length ? r.sam.productos.map(filaProd) : vacio('Sin ventas todavía')}
      </section>
    </div>
    <div class="acciones-barra">
      <button class="btn btn--rojo" data-a="cerrar">Ya repartimos: empezar de cero</button>
      <button class="btn btn--suave" data-a="modo">${modo === 'todo' ? 'Ver desde el último reparto' : 'Ver todo desde el inicio'}</button>
      <button class="btn btn--suave" data-a="duenos">Elegir productos de Víctor</button>
    </div>`);
  on(c, 'click', '[data-a="modo"]', () => vReparto(c, modo === 'todo' ? '' : 'todo'));
  on(c, 'click', '[data-a="cerrar"]', async (b) => {
    const ok = await confirmar({ titulo: 'Cerrar reparto', mensaje: 'Esto guarda la cuenta de hoy (Víctor ' + money(r.leTocaVictor) + ', Sam ' + money(r.leTocaSam) + ') y desde ahora se cuenta de cero. No cambia ninguna deuda. ¿Continuar?', si: 'Sí, ya repartimos' });
    if (!ok) return;
    const res = await ocupado(b, 'Guardando…', () => api('reparto.cerrar'));
    toast(res.ok ? res.mensaje : res.error, res.ok ? 'ok' : 'error');
    if (res.ok) vReparto(c, '');
  });
  on(c, 'click', '[data-a="duenos"]', () => abrirDuenos(() => vReparto(c, modo)));
}

async function abrirDuenos(alCerrar) {
  const [lp, lr] = await Promise.all([api('inv.lista'), api('reparto.resumen')]);
  if (!lp.ok) { toast(lp.error, 'error'); return; }
  const mios = new Set((lr.productosVictor || []).map((x) => x.toUpperCase()));
  const prods = lp.productos.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
  const h = abrirHoja({
    titulo: 'Productos de Víctor', ancho: 'chica',
    cuerpo: html`<p class="texto">Marca los que son de Víctor. Todo lo demás es de Sam.</p>
      ${prods.map((p) => html`<label class="renglon" style="cursor:pointer;gap:12px"><span>${p.nombre}</span><input type="checkbox" data-sku="${p.sku}" ${mios.has(String(p.sku).toUpperCase()) ? raw('checked') : ''} style="width:24px;height:24px"></label>`)}`
  });
  h.el.addEventListener('change', async (e) => {
    const i = e.target.closest('input[data-sku]'); if (!i) return;
    i.disabled = true;
    const res = await api('reparto.dueno', { sku: i.dataset.sku, deVictor: i.checked });
    i.disabled = false;
    if (!res.ok) { i.checked = !i.checked; toast(res.error, 'error'); } else toast(res.mensaje);
  });
  h.el.addEventListener('close', () => alCerrar());
}
