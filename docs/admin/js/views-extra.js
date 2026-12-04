// Herramientas del panel que se abren desde "Secciones": gastos, etiquetas, QR, combos, premios, agotados.
import { api, newReqId } from './api.js';
import { html, raw, mount, $, $$, toast, ocupado, confirmar, money, campo, errorCaja, vacio } from './ui.js';
import { conDia } from './fechas.js?v=1';
import { qrSvg, ean13Svg, eanNormalizar, eanInterno } from './codigos.js';

export const TITULOS_EXTRA = {
  gastos: ['Gastos', 'hielo, bolsas, mermas y la ganancia real'],
  etiquetas: ['Etiquetas', 'códigos de barras para imprimir'],
  qr: ['QR de la tienda', 'para pegarlo y que entren directo'],
  combos: ['Combos', 'paquetes con precio especial'],
  premios: ['Premios', 'quién ya completó su tarjeta'],
  agotados: ['Agotados', 'archivar lo que ya no se vende']
};
export const SUBS_EXTRA = [
  { id: 'gastos', nombre: 'Gastos', permiso: 'gastos.lista', oculta: true },
  { id: 'etiquetas', nombre: 'Etiquetas', permiso: 'prod.guardar', oculta: true },
  { id: 'qr', nombre: 'QR', permiso: 'secciones.lista', oculta: true },
  { id: 'combos', nombre: 'Combos', permiso: 'combos.lista', oculta: true },
  { id: 'premios', nombre: 'Premios', permiso: 'premios.lista', oculta: true },
  { id: 'agotados', nombre: 'Agotados', permiso: 'agotados.revisar', oculta: true }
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
export async function vCombos(c) {
  mount(c, cargando());
  const [rc, rp] = await Promise.all([api('combos.lista'), api('inv.lista')]);
  if (!rc.ok || !rp.ok) { mount(c, errorCaja((rc.ok ? rp : rc).error)); return; }
  const prods = rp.productos.filter((p) => p.activo !== false).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const por = {}; prods.forEach((p) => { por[p.sku] = p; });
  const normal = (items) => items.reduce((a, i) => a + ((por[i.sku] || {}).precio || 0) * i.cantidad, 0);
  const opciones = (sel) => prods.map((p) => html`<option value="${p.sku}" ${p.sku === sel ? raw('selected') : ''}>${p.nombre} (${money(p.precio)})</option>`);
  const fila = (i, it) => html`
    <div class="fila-admin" data-fila="${i}" style="gap:8px">
      <select class="input" data-sku style="flex:1;min-width:0"><option value="">Elige un producto</option>${opciones(it && it.sku)}</select>
      <input class="input" data-cant type="number" min="1" max="10" value="${it ? it.cantidad : 1}" inputmode="numeric" style="width:84px" aria-label="Piezas">
    </div>`;
  const pintar = (edit) => {
    const e = edit || { id: '', nombre: '', precio: '', items: [null, null], activo: true };
    mount(c, html`
      ${volver}
      <section>
        <h2>${e.id ? 'Editar combo' : 'Nuevo combo'}</h2>
        <form id="form-combo">
          ${campo({ id: 'cb-nombre', etiqueta: 'Nombre del combo', valor: e.nombre, attrs: 'maxlength="60" placeholder="Sopa y refresco" required' })}
          <div id="cb-items">${e.items.map((it, i) => fila(i, it))}</div>
          <p><button class="btn btn--suave btn--chico" type="button" id="cb-mas">Agregar otro producto</button></p>
          ${campo({ id: 'cb-precio', etiqueta: 'Precio del combo', tipo: 'number', valor: e.precio, attrs: 'inputmode="decimal" min="1" step="0.5" required' })}
          <p class="suave" id="cb-info"></p>
          <div id="cb-error"></div>
          <div class="acciones">${e.id ? html`<button class="btn btn--suave" type="button" id="cb-cancelar">Cancelar</button>` : ''}<button class="btn btn--rojo" type="submit">Guardar combo</button></div>
        </form>
      </section>
      <section>
        <h2>Combos creados</h2>
        ${rc.combos.length === 0 ? vacio('Todavía no hay combos.') : rc.combos.map((cb) => html`
          <div class="fila-admin">
            <div><div class="fila-admin__nombre">${cb.nombre} · ${money(cb.precio)}</div>
              <div class="fila-admin__meta">${cb.items.map((i) => i.cantidad + ' × ' + ((por[i.sku] || {}).nombre || i.sku)).join(', ')} · por separado ${money(normal(cb.items))} · ${cb.activo ? 'a la venta' : 'oculto'}</div></div>
            <div class="fila-admin__acc"><button class="btn btn--suave btn--chico" data-editar="${cb.id}">Editar</button><button class="btn btn--suave btn--chico" data-activo="${cb.id}">${cb.activo ? 'Ocultar' : 'Mostrar'}</button></div>
          </div>`)}
      </section>`);
    const leer = () => $$('[data-fila]', c).map((f) => ({ sku: $('[data-sku]', f).value, cantidad: Number($('[data-cant]', f).value) || 1 })).filter((x) => x.sku);
    const info = () => { const t = normal(leer()); $('#cb-info', c).textContent = t ? 'Por separado cuestan ' + money(t) + '. El combo debe costar igual o menos.' : ''; };
    $('#cb-items', c).addEventListener('input', info); info();
    $('#cb-mas', c).addEventListener('click', () => { const n = $$('[data-fila]', c).length; if (n >= 6) return; $('#cb-items', c).insertAdjacentHTML('beforeend', fila(n, null).s); });
    const cancelar = $('#cb-cancelar', c); if (cancelar) cancelar.addEventListener('click', () => pintar());
    $('#form-combo', c).addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const btn = ev.submitter || $('button[type=submit]', c);
      const res = await ocupado(btn, 'Guardando…', () => api('combos.guardar', { id: e.id, nombre: $('#cb-nombre', c).value, precio: $('#cb-precio', c).value, items: leer(), activo: e.activo }));
      if (!res.ok) { $('#cb-error', c).textContent = res.error; return; }
      toast('Combo guardado.'); vCombos(c);
    });
  };
  pintar();
  on(c, 'click', '[data-editar]', (b) => { const cb = rc.combos.find((x) => x.id === b.dataset.editar); if (cb) { pintar(cb); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
  on(c, 'click', '[data-activo]', async (b) => {
    const cb = rc.combos.find((x) => x.id === b.dataset.activo);
    const res = await ocupado(b, 'Guardando…', () => api('combos.guardar', { id: cb.id, nombre: cb.nombre, precio: cb.precio, items: cb.items, activo: !cb.activo }));
    if (!res.ok) { toast(res.error, 'error'); return; }
    vCombos(c);
  });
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
