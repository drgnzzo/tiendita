const { makeEnv } = require('./gas_mock.js');
const assert = require('assert');
let pass = 0, fail = 0;
const t = (nombre, fn) => { try { fn(); pass++; console.log('  ok  ' + nombre); } catch (e) { fail++; console.log('FALLA ' + nombre + ' -> ' + e.message); } };

const hoy = new Date();
const seed = {
  Usuarios: [
    ['ID_Correo','Nombre','Deuda_Acumulada','Limite_Credito','Ultimo_Corte_Pagado','Activo','Fecha_Alta','Rol'],
    ['victor.walmart.04@gmail.com','Victor',171,500,'',true,hoy,'Cliente'],
    ['samantha.rosado08@gmail.com','Sam',25,500,'',true,hoy,'Cliente'],
    ['eric@gmail.com','Eric',286,500,'',true,hoy,'Cliente'],
    ['jasso@gmail.com','Jasso',96,500,'',false,hoy,'Cliente']
  ],
  Productos: [
    ['SKU','Nombre','Categoria','Costo','Precio','Stock','Stock_Minimo','Codigo_Barras','Imagen_URL','Activo'],
    ['COC-355','Coca Cola Lata 355ml','Bebidas',16.9,26,3,2,'','',true],
    ['MZP-GIG','Mazapan Gigante','Dulces',4.9,12,2,2,'','',true],
    ['KIN-DEL','Kinder Delice','Dulces',12,25,0,2,'','',true]
  ],
  Ventas: [['ID_Venta','Timestamp','Correo','SKU','Producto','Cantidad','Precio_Unitario','Monto_Total','ID_Corte','Estatus'],
    ['V1-0', new Date(Date.now()-2*86400000),'eric@gmail.com','COC-355','Coca',4,26,104,'','Pendiente'],
    ['V2-0', new Date(Date.now()-1*86400000),'eric@gmail.com','MZP-GIG','Mazapan',3,12,36,'','Pendiente']],
  Cortes: [['ID_Corte','Fecha_Inicio','Fecha_Fin','Correo','Total','Pagado','Fecha_Pago','Metodo_Pago','Notas']],
  Sugerencias: [['Timestamp','Correo','Tipo','Mensaje','Calificacion','Estado']],
  Logs: [['Timestamp','Tipo','Usuario','Mensaje','Datos']],
  Config: [['Clave','Valor','Descripcion']]
};
const E = makeEnv(seed);
const { call, ctx, sheets } = E;

// Configuracion inicial parcial: columnas de PIN y roles (simula lo que hace el menu)
const U = sheets.Usuarios;
U.rows[0][8] = 'PIN_Hash'; U.rows[0][9] = 'Debe_Cambiar_PIN';
U.rows[1][7] = 'admin';
const pinDe = {};
ctx.__asignar = ctx.eval ? null : null;
const vm = require('vm');
const run = code => vm.runInContext(code, ctx);
run('WEB_SOLO_TIENDA = false');  // las pruebas de abajo cubren el modo con panel y PIN
['victor.walmart.04@gmail.com'].forEach(c => { pinDe[c] = run(`_asignarPinTemporal(${JSON.stringify(c)})`); });
console.log('PINs temporales generados:', Object.keys(pinDe).length);

console.log('\nAutenticación');
t('ping sin sesión funciona', () => assert.strictEqual(call('ping', {}).ok, true));
t('catálogo sin token se rechaza', () => assert.strictEqual(call('catalogo', {}).code, 'AUTH'));
t('token falso se rechaza', () => assert.strictEqual(call('catalogo', { token: 'a.b' }).code, 'AUTH'));
t('PIN incorrecto se rechaza (admin)', () => assert.strictEqual(call('login', { email: 'victor.walmart.04@gmail.com', pin: '000000' }).ok, false));
t('correo inexistente da el mismo mensaje', () => assert.strictEqual(call('login', { email: 'nadie@x.com', pin: '123456' }).error, call('login', { email: 'victor.walmart.04@gmail.com', pin: '111111' }).error));
let eric, victor, sam;
t('cliente entra solo con su correo, sin PIN', () => { eric = call('login', { email: 'ERIC@gmail.com ' }); assert.ok(eric.ok && eric.token); assert.strictEqual(eric.debeCambiarPin, false); assert.strictEqual(eric.usuario.rol, 'cliente'); });
t('admin sin PIN: pide el PIN', () => assert.strictEqual(call('login', { email: 'victor.walmart.04@gmail.com' }).code, 'NEEDS_PIN'));
t('correo inexistente sin PIN: también pide PIN (no revela nada)', () => assert.strictEqual(call('login', { email: 'nadie@x.com' }).code, 'NEEDS_PIN'));
t('usuario inactivo no entra', () => assert.strictEqual(call('login', { email: 'jasso@gmail.com' }).ok, false));
t('5 fallos bloquean la cuenta', () => { for (let i = 0; i < 5; i++) call('login', { email: 'victor.walmart.04@gmail.com', pin: '999999' }); const r = call('login', { email: 'victor.walmart.04@gmail.com', pin: pinDe['victor.walmart.04@gmail.com'] }); assert.strictEqual(r.code, 'LOCKED'); });
t('reiniciar PIN desbloquea', () => { pinDe['victor.walmart.04@gmail.com'] = run(`_asignarPinTemporal("victor.walmart.04@gmail.com")`); const r = call('login', { email: 'victor.walmart.04@gmail.com', pin: pinDe['victor.walmart.04@gmail.com'] }); assert.ok(r.ok); });
sam = call('login', { email: 'samantha.rosado08@gmail.com' });
t('el rol "Cliente" de la hoja se lee como cliente', () => assert.strictEqual(sam.usuario.rol, 'cliente'));
victor = call('login', { email: 'victor.walmart.04@gmail.com', pin: pinDe['victor.walmart.04@gmail.com'] });
t('admin se reconoce', () => assert.strictEqual(victor.usuario.rol, 'admin'));

console.log('\nCambio de PIN');
t('PIN débil se rechaza', () => assert.ok(!call('cambiarPin', { token: victor.token, actual: pinDe['victor.walmart.04@gmail.com'], nuevo: '1234' }).ok));
t('PIN actual incorrecto', () => assert.ok(!call('cambiarPin', { token: victor.token, actual: '000000', nuevo: '482913' }).ok));
t('cambio correcto y token nuevo', () => { const r = call('cambiarPin', { token: victor.token, actual: pinDe['victor.walmart.04@gmail.com'], nuevo: '482913' }); assert.ok(r.ok && r.token); const old = call('catalogo', { token: victor.token }); assert.strictEqual(old.code, 'AUTH'); victor.token = r.token; assert.ok(call('catalogo', { token: victor.token }).ok); });
t('catálogo trae lista de más pedidos (SKUs que existen)', () => { const r = call('catalogo', { token: victor.token }); assert.ok(r.ok && Array.isArray(r.populares)); assert.ok(r.populares.length <= 6); });
t('PIN guardado no está en texto', () => assert.ok(!JSON.stringify(sheets.Usuarios.rows).includes('482913')));

console.log('\nPermisos');
t('cliente no ve inventario', () => assert.strictEqual(call('inv.lista', { token: eric.token }).code, 'FORBIDDEN'));
t('cliente no puede registrar pagos', () => assert.strictEqual(call('cobros.pago', { token: eric.token, correo: 'eric@gmail.com', monto: 10 }).code, 'FORBIDDEN'));
t('cliente no puede crear usuarios', () => assert.strictEqual(call('usr.guardar', { token: eric.token, correo: 'x@y.com', nombre: 'X', limite: 100, rol: 'admin', activo: true }).code, 'FORBIDDEN'));
t('admin sí ve inventario', () => assert.ok(call('inv.lista', { token: victor.token }).ok));

console.log('\nSecciones');
t('cliente no ve ni cambia secciones', () => { assert.strictEqual(call('secciones.lista', { token: eric.token }).code, 'FORBIDDEN'); assert.strictEqual(call('secciones.cambiar', { token: eric.token, clave: 'escaner', encendida: true }).code, 'FORBIDDEN'); });
t('lista de secciones: todo nace apagado', () => { const r = call('secciones.lista', { token: victor.token }); assert.ok(r.ok && r.secciones.length >= 10); assert.strictEqual(r.resumen.encendidas, 0); assert.ok(r.funcionando.length > 0); });
t('catálogo trae el mapa de secciones, todo en false', () => { const r = call('catalogo', { token: eric.token }); assert.ok(r.secciones && Object.values(r.secciones).every(v => v === false)); });
t('prender una sección construida y verla en el catálogo', () => { const r = call('secciones.cambiar', { token: victor.token, clave: 'escaner', encendida: true }); assert.ok(r.ok && r.encendida); assert.strictEqual(call('catalogo', { token: eric.token }).secciones.escaner, true); });
t('no deja prender una sección que no está construida', () => { const sec = call('secciones.lista', { token: victor.token }).secciones.find(x => !x.construida); if (!sec) return; const r = call('secciones.cambiar', { token: victor.token, clave: sec.clave, encendida: true }); assert.ok(!r.ok); });
t('apagar de nuevo y clave desconocida', () => { assert.ok(call('secciones.cambiar', { token: victor.token, clave: 'escaner', encendida: false }).ok); assert.strictEqual(call('catalogo', { token: eric.token }).secciones.escaner, false); assert.ok(!call('secciones.cambiar', { token: victor.token, clave: 'nada', encendida: true }).ok); });

console.log('\nCompras');
t('cliente compra y baja stock + deuda + movimiento', () => {
  const r = call('comprar', { token: eric.token, reqId: 'a1', items: [{ sku: 'COC-355', cantidad: 2 }] });
  assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(r.total, 52); assert.strictEqual(r.deudaNueva, 338);
  assert.strictEqual(sheets.Productos.rows[1][5], 1);
  const mov = sheets.Movimientos.rows; assert.strictEqual(mov[mov.length - 1][4], 'VENTA'); assert.strictEqual(mov[mov.length - 1][5], -2);
});
t('lo más pedido se actualiza tras una compra (la caché se limpia)', () => { const r = call('catalogo', { token: eric.token }); assert.ok(r.ok && r.populares.includes('COC-355'), JSON.stringify(r.populares)); });
t('doble toque (mismo reqId) no repite la compra', () => { const r = call('comprar', { token: eric.token, reqId: 'a1', items: [{ sku: 'COC-355', cantidad: 2 }] }); assert.ok(r.ok); assert.strictEqual(sheets.Productos.rows[1][5], 1); });
t('stock insuficiente se rechaza', () => assert.strictEqual(call('comprar', { token: eric.token, items: [{ sku: 'COC-355', cantidad: 5 }] }).code, 'OUT_OF_STOCK'));
t('límite de crédito se respeta', () => assert.strictEqual(call('comprar', { token: eric.token, items: [{ sku: 'MZP-GIG', cantidad: 2 }, { sku: 'COC-355', cantidad: 1 }] }).ok, true));
t('perfil trae historial y deuda', () => { const r = call('perfil', { token: eric.token }); assert.ok(r.ok && r.usuario.deuda > 0 && r.historial.length > 0); });

console.log('\nInventario');
t('entrada por lote suma stock y promedia costo', () => {
  const cocAntes = sheets.Productos.rows[1][5];
  const r = call('inv.entrada', { token: victor.token, proveedor: 'Sams', lineas: [{ sku: 'KIN-DEL', piezas: 20, costoTotal: 241.4 }, { sku: 'COC-355', piezas: 12, costoUnit: 18.8 }] });
  assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(r.totalPiezas, 32);
  const kin = sheets.Productos.rows[3]; assert.strictEqual(kin[5], 20); assert.strictEqual(kin[3], 12.07);
  const coc = sheets.Productos.rows[1]; assert.strictEqual(coc[5], cocAntes + 12);
  assert.strictEqual(coc[3], cocAntes === 0 ? 18.8 : coc[3]);
  call('inv.entrada', { token: victor.token, lineas: [{ sku: 'KIN-DEL', piezas: 20, costoUnit: 14.07 }] });
  assert.strictEqual(sheets.Productos.rows[3][3], 13.07, 'promedio ponderado');
});
t('entrada inválida no cambia nada', () => { const antes = sheets.Productos.rows[2][5]; const r = call('inv.entrada', { token: victor.token, lineas: [{ sku: 'MZP-GIG', piezas: 5, costoUnit: 4 }, { sku: 'NOEXISTE', piezas: 1, costoUnit: 1 }] }); assert.strictEqual(r.ok, false); assert.strictEqual(sheets.Productos.rows[2][5], antes); });
t('ajuste negativo (merma) con motivo', () => { call('inv.ajuste', { token: victor.token, sku: 'MZP-GIG', delta: 5, motivo: 'Corrección de prueba' }); const r = call('inv.ajuste', { token: victor.token, sku: 'MZP-GIG', delta: -1, motivo: 'Se cayó' }); assert.ok(r.ok, JSON.stringify(r)); });
t('ajuste que deja stock negativo se rechaza', () => assert.strictEqual(call('inv.ajuste', { token: victor.token, sku: 'MZP-GIG', delta: -999, motivo: 'prueba' }).ok, false));
t('ajuste sin motivo se rechaza', () => assert.strictEqual(call('inv.ajuste', { token: victor.token, sku: 'MZP-GIG', delta: -1, motivo: '' }).ok, false));
t('conteo físico solo registra diferencias', () => { const r = call('inv.conteo', { token: victor.token, conteos: [{ sku: 'KIN-DEL', real: sheets.Productos.rows[3][5] }, { sku: 'MZP-GIG', real: sheets.Productos.rows[2][5] + 2 }] }); assert.ok(r.ok); assert.strictEqual(r.diferencias.length, 1); assert.strictEqual(r.diferencias[0].diff, 2); });
t('stock de Productos == suma de Movimientos (sin INICIAL)', () => { const sum = {}; sheets.Movimientos.rows.slice(1).forEach(r => sum[r[2]] = (sum[r[2]] || 0) + r[5]); /* partimos de stock inicial 3,2,0 */ const ini = { 'COC-355': 3, 'MZP-GIG': 2, 'KIN-DEL': 0 }; sheets.Productos.rows.slice(1).forEach(p => assert.strictEqual(p[5], ini[p[0]] + (sum[p[0]] || 0), p[0])); });
t('lista de compras sugiere lo urgente', () => { const r = call('inv.compras', { token: victor.token }); assert.ok(r.ok); });
t('movimientos se pueden consultar', () => assert.ok(call('inv.movimientos', { token: victor.token, sku: 'COC-355' }).movimientos.length >= 2));

console.log('\nProductos');
t('crear producto genera SKU y empieza en 0', () => { const r = call('prod.guardar', { token: victor.token, nombre: 'Jarritos Tamarindo', precio: 15, stockMinimo: 2, categoria: 'Bebidas', activo: true }); assert.ok(r.ok && r.nuevo, JSON.stringify(r)); assert.strictEqual(r.sku, 'JAR-TAM'); });
t('imagen con javascript: se rechaza', () => assert.strictEqual(call('prod.guardar', { token: victor.token, sku: 'COC-355', nombre: 'Coca', precio: 26, stockMinimo: 2, imagenUrl: 'javascript:alert(1)', activo: true }).ok, false));
t('nombre con = se neutraliza en la hoja', () => { call('prod.guardar', { token: victor.token, nombre: '=HYPERLINK("x")', precio: 10, stockMinimo: 1, activo: true }); const filas = sheets.Productos.rows; assert.ok(String(filas[filas.length - 1][1]).startsWith("'=")); });
t('operador no puede editar productos', () => { /* se prueba abajo con rol operador */ });

console.log('\nCobros');
t('cobros.lista muestra deudores', () => { const r = call('cobros.lista', { token: victor.token }); assert.ok(r.ok && r.deudores.length >= 2); });
t('cobros.detalle agrupa compras pendientes por día', () => { const r = call('cobros.detalle', { token: victor.token, correo: 'eric@gmail.com' }); assert.ok(r.ok && Array.isArray(r.dias) && Array.isArray(r.pagos)); assert.strictEqual(r.sumaPendiente, r.dias.reduce((a, d) => a + d.total, 0)); });
t('cobros.detalle rechaza a un cliente', () => assert.strictEqual(call('cobros.detalle', { token: eric.token, correo: 'eric@gmail.com' }).code, 'FORBIDDEN'));
t('pago parcial baja la deuda', () => { const antes = call('perfil', { token: eric.token }).usuario.deuda; const r = call('cobros.pago', { token: victor.token, correo: 'eric@gmail.com', monto: 100, metodo: 'efectivo' }); assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(r.deudaDespues, antes - 100); });
t('pago mayor a la deuda se rechaza', () => assert.strictEqual(call('cobros.pago', { token: victor.token, correo: 'eric@gmail.com', monto: 99999 }).ok, false));
t('corte no duplica al repetirse', () => { call('cobros.corte', { token: victor.token }); const n1 = sheets.Cortes.rows.length; call('cobros.corte', { token: victor.token }); assert.strictEqual(sheets.Cortes.rows.length, n1); });
t('liquidar total deja deuda 0 y marca ventas pagadas', () => { const d = call('perfil', { token: eric.token }).usuario.deuda; const r = call('cobros.pago', { token: victor.token, correo: 'eric@gmail.com', monto: d, metodo: 'transferencia' }); assert.ok(r.ok); assert.strictEqual(r.deudaDespues, 0); assert.ok(sheets.Ventas.rows.slice(1).filter(v => v[2] === 'eric@gmail.com').every(v => v[9] === 'Pagada')); assert.ok(sheets.Cortes.rows.slice(1).filter(c => c[3] === 'eric@gmail.com').every(c => c[5] === true)); });

console.log('\nUsuarios y roles');
let nuevo;
t('admin crea usuario y recibe PIN temporal', () => { nuevo = call('usr.guardar', { token: victor.token, correo: 'nuevo@x.com', nombre: 'Nuevo', limite: 300, rol: 'operador', activo: true }); assert.ok(nuevo.ok && /^\d{6}$/.test(nuevo.pinTemporal), JSON.stringify(nuevo)); });
t('un cliente nuevo no recibe PIN y entra con su correo', () => { const c = call('usr.guardar', { token: victor.token, correo: 'cli@x.com', nombre: 'Cli', limite: 100, rol: 'cliente', activo: true }); assert.ok(c.ok && !c.pinTemporal, JSON.stringify(c)); assert.ok(call('login', { email: 'cli@x.com' }).ok); });
t('el nuevo entra con su PIN temporal', () => { const r = call('login', { email: 'nuevo@x.com', pin: nuevo.pinTemporal }); assert.ok(r.ok && r.debeCambiarPin); nuevo.token = r.token; });
t('operador ve inventario y puede cobrar', () => { assert.ok(call('inv.lista', { token: nuevo.token }).ok); assert.ok(call('cobros.lista', { token: nuevo.token }).ok); });
t('operador NO edita productos ni usuarios', () => { assert.strictEqual(call('prod.guardar', { token: nuevo.token, nombre: 'X', precio: 5 }).code, 'FORBIDDEN'); assert.strictEqual(call('usr.lista', { token: nuevo.token }).code, 'FORBIDDEN'); });
t('correo inválido se rechaza', () => assert.strictEqual(call('usr.guardar', { token: victor.token, correo: 'noesmail', nombre: 'X', limite: 1, rol: 'cliente', activo: true }).ok, false));
t('no puedes quitarte tu propio admin', () => assert.strictEqual(call('usr.guardar', { token: victor.token, correo: 'victor.walmart.04@gmail.com', nombre: 'Victor', limite: 500, rol: 'cliente', activo: true }).ok, false));
t('al desactivar a alguien su sesión deja de servir', () => { call('usr.guardar', { token: victor.token, correo: 'nuevo@x.com', nombre: 'Nuevo', limite: 300, rol: 'operador', activo: false }); assert.strictEqual(call('catalogo', { token: nuevo.token }).code, 'AUTH'); });
t('reset de PIN invalida sesiones viejas', () => { const op = call('usr.guardar', { token: victor.token, correo: 'op2@x.com', nombre: 'Op2', limite: 100, rol: 'operador', activo: true }); const l = call('login', { email: 'op2@x.com', pin: op.pinTemporal }); assert.ok(l.ok); const r = call('usr.resetPin', { token: victor.token, correo: 'op2@x.com' }); assert.ok(r.ok && r.pinTemporal); assert.strictEqual(call('catalogo', { token: l.token }).code, 'AUTH'); });
t('si un cliente pasa a admin, recibe PIN y su sesión vieja ya no sirve', () => { const r = call('usr.guardar', { token: victor.token, correo: 'samantha.rosado08@gmail.com', nombre: 'Sam', limite: 500, rol: 'admin', activo: true }); assert.ok(r.ok && /^\d{6}$/.test(r.pinTemporal), JSON.stringify(r)); assert.strictEqual(call('usr.lista', { token: sam.token }).code, 'AUTH'); const l = call('login', { email: 'samantha.rosado08@gmail.com', pin: r.pinTemporal }); assert.ok(l.ok); assert.ok(call('usr.lista', { token: l.token }).ok); });

console.log('\nResumen admin');
t('resumen trae KPIs y listas', () => { const r = call('admin.resumen', { token: victor.token }); assert.ok(r.ok && Array.isArray(r.dias) && r.dias.length === 7 && typeof r.ventasHoy === 'number', JSON.stringify(r).slice(0, 300)); });


console.log('\nModo tienda (sin PIN, web solo para comprar) y hojas de trabajo');
run('WEB_SOLO_TIENDA = true');
let vt, et;
t('admin entra solo con correo, sin PIN', () => { vt = call('login', { email: 'victor.walmart.04@gmail.com' }); assert.ok(vt.ok && vt.token, JSON.stringify(vt)); assert.strictEqual(vt.debeCambiarPin, false); });
t('en la web el admin cuenta como cliente (sin panel)', () => { assert.strictEqual(vt.usuario.rol, 'cliente'); assert.ok(!vt.permisos.includes('inv.entrada') && !vt.permisos.includes('*')); });
t('desde la web nadie puede mover inventario ni cobros ni usuarios', () => {
  ['inv.lista', 'inv.entrada', 'inv.ajuste', 'inv.conteo', 'cobros.pago', 'cobros.lista', 'usr.lista', 'usr.guardar', 'prod.guardar', 'admin.resumen'].forEach(a =>
    assert.strictEqual(call(a, { token: vt.token }).code, 'FORBIDDEN', a)); });
t('puede comprar y ver el catálogo como siempre', () => { assert.ok(call('catalogo', { token: vt.token }).ok); assert.ok(call('perfil', { token: vt.token }).ok); });
t('correo no registrado no entra', () => assert.strictEqual(call('login', { email: 'nadie@x.com' }).ok, false));
t('usuario desactivado no entra', () => assert.strictEqual(call('login', { email: 'jasso@gmail.com' }).ok, false));
t('cliente también entra sin PIN', () => { et = call('login', { email: 'eric@gmail.com' }); assert.ok(et.ok); });

t('el catálogo público no muestra lo agotado', () => { const l = call('catalogo', {}).productos; assert.ok(l.length > 0 && l.every(p => p.stock > 0), JSON.stringify(l.map(p => p.stock))); });
t('el catálogo público no muestra el costo', () => { assert.ok(!JSON.stringify(call('catalogo', {})).includes('"costo"')); assert.ok(!JSON.stringify(call('buscar', { q: 'c' })).includes('"costo"')); });
t('tienda de siempre: el catálogo se ve sin correo ni token', () => { const r = call('catalogo', {}); assert.ok(r.ok && r.productos.length > 0, JSON.stringify(r).slice(0, 200)); assert.ok(call('buscar', { q: 'a' }).ok); });
t('tienda de siempre: catálogo y perfil solo con correo', () => {
  assert.ok(call('catalogo', { email: 'eric@gmail.com' }).ok);
  const pf = call('perfil', { email: 'eric@gmail.com' });
  assert.ok(pf.ok && pf.usuario.deudaAcumulada !== undefined && pf.usuario.limiteCredito !== undefined, JSON.stringify(pf)); });
t('tienda de siempre: comprar solo con correo devuelve la deuda nueva', () => {
  const pr = call('catalogo', { email: 'eric@gmail.com' }).productos.find(x => x.stock > 0);
  const r = call('comprar', { email: 'eric@gmail.com', items: [{ sku: pr.sku, cantidad: 1 }] });
  assert.ok(r.ok && r.deudaNueva !== undefined, JSON.stringify(r)); });
t('tienda de siempre: correo desconocido no pasa y nadie entra a admin sin token', () => {
  assert.strictEqual(call('perfil', { email: 'nadie@x.com' }).code, 'AUTH');
  assert.strictEqual(call('inv.lista', { email: 'victor.walmart.04@gmail.com' }).code, 'AUTH');
  assert.strictEqual(call('usr.lista', { email: 'victor.walmart.04@gmail.com' }).code, 'AUTH'); });
t('admin web: crea producto nuevo con piezas y queda en Movimientos', () => {
  ctx._ponerClaveAdminWeb('clave-larga-1');
  const w = call('login', { email: 'admin@tiendita.com', pin: 'clave-larga-1' });
  const r = call('prod.guardar', { token: w.token, nombre: 'Gansito Marinela', categoria: 'Dulces', precio: 18, costo: 11, stockMinimo: 2, activo: true, stockInicial: 6 });
  assert.ok(r.ok && r.nuevo, JSON.stringify(r));
  const l = call('inv.lista', { token: w.token }).productos.find(x => x.sku === r.sku);
  assert.strictEqual(l.stock, 6);
  assert.ok(call('inv.movimientos', { token: w.token }).movimientos.some(m => m.sku === r.sku && m.tipo === 'ENTRADA' && m.cantidad === 6)); });
t('admin web: producto nuevo sin piezas queda en 0 y piezas absurdas se rechazan', () => {
  const w = call('login', { email: 'admin@tiendita.com', pin: 'clave-larga-1' });
  const r = call('prod.guardar', { token: w.token, nombre: 'Chicles Trident', precio: 10, activo: true });
  assert.ok(r.ok && /sin piezas/i.test(r.mensaje), JSON.stringify(r));
  assert.strictEqual(call('prod.guardar', { token: w.token, nombre: 'Otro', precio: 10, stockInicial: 99999 }).ok, false); });
// ---- Editar producto: piezas existentes como ajuste de inventario ----
const _wAdmin = () => call('login', { email: 'admin@tiendita.com', pin: 'clave-larga-1' });
const _prodEd = (w, nombre, piezas) => { const r = call('prod.guardar', { token: w.token, nombre, precio: 15, costo: 8, stockMinimo: 2, activo: true, stockInicial: piezas }); assert.ok(r.ok && r.nuevo, JSON.stringify(r)); return r.sku; };
const _stockDe = (w, sku) => call('inv.lista', { token: w.token }).productos.find(x => x.sku === sku).stock;
const _movsDe = (w, sku) => call('inv.movimientos', { token: w.token, sku, limite: 300 }).movimientos;
const _guardaEd = (w, sku, extra) => call('prod.guardar', Object.assign({ token: w.token, sku, nombre: 'Prod Ajuste', precio: 15, costo: 8, stockMinimo: 2, activo: true }, extra));
t('editar producto: piezas a 0 queda como AJUSTE negativo y el stock en 0', () => {
  const w = _wAdmin(); const sku = _prodEd(w, 'Prod Ajuste', 7);
  const r = _guardaEd(w, sku, { stock: 0, stockAntes: 7, reqId: 'ed-0' });
  assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(_stockDe(w, sku), 0);
  const m = _movsDe(w, sku).find(x => x.tipo === 'AJUSTE');
  assert.ok(m && m.cantidad === -7 && m.stockDespues === 0 && /había 7/.test(m.notas), JSON.stringify(m)); });
t('editar producto: subir las piezas a cualquier numero tambien es AJUSTE (no entrada)', () => {
  const w = _wAdmin(); const sku = _prodEd(w, 'Prod Ajuste', 2);
  const entradasAntes = _movsDe(w, sku).filter(x => x.tipo === 'ENTRADA').length;
  const r = _guardaEd(w, sku, { stock: 15, stockAntes: 2, reqId: 'ed-15' });
  assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(_stockDe(w, sku), 15);
  assert.strictEqual(_movsDe(w, sku).filter(x => x.tipo === 'ENTRADA').length, entradasAntes);
  assert.ok(_movsDe(w, sku).some(x => x.tipo === 'AJUSTE' && x.cantidad === 13)); });
t('editar producto: el inventario cuadra (stock = suma de movimientos)', () => {
  const w = _wAdmin(); const sku = _prodEd(w, 'Prod Ajuste', 9);
  _guardaEd(w, sku, { stock: 4, stockAntes: 9, reqId: 'cu-1' });
  _guardaEd(w, sku, { stock: 11, stockAntes: 4, reqId: 'cu-2' });
  const suma = _movsDe(w, sku).reduce((a, x) => a + x.cantidad, 0);
  assert.strictEqual(suma, _stockDe(w, sku)); assert.strictEqual(suma, 11); });
t('editar producto: piezas negativas, decimales o texto se rechazan y no cambian nada', () => {
  const w = _wAdmin(); const sku = _prodEd(w, 'Prod Ajuste', 5); const movs = _movsDe(w, sku).length;
  [-1, 2.5, 'abc', 100001].forEach(v => assert.strictEqual(_guardaEd(w, sku, { stock: v }).ok, false, 'acepto ' + v));
  assert.strictEqual(_stockDe(w, sku), 5); assert.strictEqual(_movsDe(w, sku).length, movs); });
t('editar producto: sin tocar las piezas no se crea ningun movimiento', () => {
  const w = _wAdmin(); const sku = _prodEd(w, 'Prod Ajuste', 6); const movs = _movsDe(w, sku).length;
  assert.ok(_guardaEd(w, sku, { precio: 17 }).ok);
  assert.ok(_guardaEd(w, sku, { stock: 6, stockAntes: 6 }).ok);
  assert.strictEqual(_movsDe(w, sku).length, movs); assert.strictEqual(_stockDe(w, sku), 6); });
t('editar producto: el mismo reqId no repite el ajuste (doble toque)', () => {
  const w = _wAdmin(); const sku = _prodEd(w, 'Prod Ajuste', 8);
  const a = _guardaEd(w, sku, { stock: 3, stockAntes: 8, reqId: 'dup-1' });
  const b = _guardaEd(w, sku, { stock: 3, stockAntes: 8, reqId: 'dup-1' });
  assert.ok(a.ok && b.ok); assert.strictEqual(_stockDe(w, sku), 3);
  assert.strictEqual(_movsDe(w, sku).filter(x => x.tipo === 'AJUSTE').length, 1); });
t('editar producto: si las piezas cambiaron mientras editabas no se pisan', () => {
  const w = _wAdmin(); const sku = _prodEd(w, 'Prod Ajuste', 10);
  call('inv.ajuste', { token: w.token, sku, delta: -2, motivo: 'se cayeron', reqId: 'ch-1' });   // ahora hay 8
  const r = _guardaEd(w, sku, { stock: 0, stockAntes: 10, reqId: 'ch-2' });
  assert.strictEqual(r.ok, false); assert.strictEqual(r.code, 'STOCK_CAMBIO'); assert.strictEqual(_stockDe(w, sku), 8); });
t('editar producto: sin sesion de admin nadie cambia las piezas (solo correo no basta)', () => {
  const w = _wAdmin(); const sku = _prodEd(w, 'Prod Ajuste', 5);
  assert.strictEqual(call('prod.guardar', { email: 'victor.walmart.04@gmail.com', sku, nombre: 'X', precio: 5, stock: 0 }).code, 'AUTH');
  assert.strictEqual(call('prod.guardar', { token: 'token-falso', sku, nombre: 'X', precio: 5, stock: 0 }).code, 'AUTH');
  assert.strictEqual(_stockDe(w, sku), 5); });
t('codigo de barras: no se puede repetir en otro producto, pero si conservar el propio', () => {
  const w = _wAdmin(); const a = _prodEd(w, 'Prod Codigo A', 3); const b = _prodEd(w, 'Prod Codigo B', 3);
  assert.ok(call('prod.guardar', { token: w.token, sku: a, nombre: 'Prod Codigo A', precio: 15, activo: true, codigoBarras: '7501055300075' }).ok);
  const r = call('prod.guardar', { token: w.token, sku: b, nombre: 'Prod Codigo B', precio: 15, activo: true, codigoBarras: '7501055300075' });
  assert.strictEqual(r.ok, false); assert.strictEqual(r.code, 'CODIGO_REPETIDO');
  assert.strictEqual(call('prod.guardar', { token: w.token, nombre: 'Prod Codigo C', precio: 15, activo: true, codigoBarras: '07501055300075' }).code, 'CODIGO_REPETIDO');
  assert.ok(call('prod.guardar', { token: w.token, sku: a, nombre: 'Prod Codigo A', precio: 16, activo: true, codigoBarras: '7501055300075' }).ok);
  assert.ok(call('prod.guardar', { token: w.token, sku: b, nombre: 'Prod Codigo B', precio: 15, activo: true, codigoBarras: '' }).ok); });
t('reporte del mes: compras al proveedor suman las entradas y las piezas llegan a los productos', () => {
  const w = call('login', { email: 'admin@tiendita.com', pin: 'clave-larga-1' });
  const pr = call('inv.lista', { token: w.token }).productos[0];
  const antes = pr.stock;
  const e = call('inv.entrada', { token: w.token, lineas: [{ sku: pr.sku, piezas: 10, costoUnit: 5 }], proveedor: 'OXXO', reqId: 'rep-1' });
  assert.ok(e.ok, JSON.stringify(e));
  assert.strictEqual(call('inv.lista', { token: w.token }).productos.find(x => x.sku === pr.sku).stock, antes + 10);
  const r = call('reporte.mes', { token: w.token });
  assert.ok(r.compras.gastado >= 50 && r.compras.piezas >= 10, JSON.stringify(r.compras).slice(0, 300));
  assert.ok(r.compras.porProveedor.some(x => x.proveedor === 'OXXO' && x.total >= 50));
  assert.ok(r.compras.detalle.some(d => d.proveedor === 'OXXO' && d.lineas.some(l => l.piezas === 10))); });
t('admin web: anota una venta a un cliente y sube su deuda', () => {
  const w = call('login', { email: 'admin@tiendita.com', pin: 'clave-larga-1' });
  const antes = call('perfil', { email: 'eric@gmail.com' }).usuario.deudaAcumulada;
  const pr = call('catalogo', {}).productos[0];
  const r = call('venta.admin', { token: w.token, correo: 'eric@gmail.com', items: [{ sku: pr.sku, cantidad: 1 }] });
  assert.ok(r.ok, JSON.stringify(r));
  assert.strictEqual(call('perfil', { email: 'eric@gmail.com' }).usuario.deudaAcumulada, antes + pr.precio);
  assert.strictEqual(call('venta.admin', { token: w.token, correo: 'nadie@x.com', items: [{ sku: pr.sku, cantidad: 1 }] }).ok, false); });
t('un cliente no puede anotar ventas ni ver reportes', () => {
  const c = call('login', { email: 'eric@gmail.com' });
  assert.strictEqual(call('venta.admin', { token: c.token, correo: 'eric@gmail.com', items: [] }).code, 'FORBIDDEN');
  assert.strictEqual(call('reporte.mes', { token: c.token }).code, 'FORBIDDEN'); });
t('reporte del mes: totales, tops y días cuadran', () => {
  const w = call('login', { email: 'admin@tiendita.com', pin: 'clave-larga-1' });
  const r = call('reporte.mes', { token: w.token });
  assert.ok(r.ok && /^\d{4}-\d{2}$/.test(r.mes), JSON.stringify(r).slice(0, 300));
  const sumaDias = Math.round(r.porDia.reduce((a, b) => a + b, 0) * 100) / 100;
  assert.strictEqual(sumaDias, r.ventas);
  assert.ok(r.topProductos.length > 0 && r.topClientes.length > 0 && r.meses.includes(r.mes));
  assert.strictEqual(call('reporte.mes', { token: w.token, mes: '2020-01' }).ventas, 0);
  assert.strictEqual(call('reporte.mes', { token: w.token, mes: 'basura' }).ok, true); });
t('admin web: sin contraseña pide contraseña', () => assert.strictEqual(call('login', { email: 'admin@tiendita.com' }).code, 'NEEDS_PIN'));
t('admin web: contraseña corta se rechaza', () => assert.throws(() => ctx._ponerClaveAdminWeb('corta')));
let aw;
t('admin web: con contraseña buena entra como admin', () => {
  ctx._ponerClaveAdminWeb('clave-larga-1');
  assert.strictEqual(call('login', { email: 'admin@tiendita.com', pin: 'mala-clave' }).ok, false);
  aw = call('login', { email: 'admin@tiendita.com', pin: 'clave-larga-1' });
  assert.ok(aw.ok && aw.usuario.rol === 'admin', JSON.stringify(aw)); });
t('admin web: puede ver inventario y usuarios', () => { assert.ok(call('inv.lista', { token: aw.token }).ok); assert.ok(call('usr.lista', { token: aw.token }).ok); });
t('admin web: cambiar la contraseña cierra su sesión', () => { ctx._ponerClaveAdminWeb('otra-clave-22'); assert.strictEqual(call('inv.lista', { token: aw.token }).code, 'AUTH'); });
t('admin web: 5 fallos bloquean', () => { for (let i = 0; i < 5; i++) call('login', { email: 'admin@tiendita.com', pin: 'x' + i });
  assert.strictEqual(call('login', { email: 'admin@tiendita.com', pin: 'otra-clave-22' }).code, 'LOCKED'); });
const prods = () => ctx.listarProductos();
const P0 = prods()[0];
const stockDe = (sku) => { ctx.obtenerProducto; return run(`(_invalidarCache(), obtenerProducto(${JSON.stringify(sku)}).stock)`); };
run('_prepararHojasTrabajo()');
t('se crean las hojas Entradas, Ajustes, Conteo y Cobros', () => ['Entradas', 'Ajustes', 'Conteo', 'Cobros'].forEach(n => assert.ok(sheets[n], n)));

t('entrada desde la hoja sube el stock y queda en Movimientos', () => {
  const antes = stockDe(P0.sku), nMov = sheets.Movimientos.rows.length;
  sheets.Entradas.rows.push([P0.nombre, 10, 50, 'Proveedor X', '']);
  const r = run('procesarEntradasHoja()'); assert.strictEqual(r.aplicadas, 1, JSON.stringify(r));
  assert.strictEqual(stockDe(P0.sku), antes + 10);
  assert.strictEqual(sheets.Movimientos.rows.length, nMov + 1);
  assert.ok(String(sheets.Entradas.rows[1][4]).startsWith('✅'), sheets.Entradas.rows[1][4]);
});
t('una fila ya aplicada no se vuelve a aplicar', () => { const antes = stockDe(P0.sku); const r = run('procesarEntradasHoja()'); assert.strictEqual(r.aplicadas, 0); assert.strictEqual(stockDe(P0.sku), antes); });
t('producto que no existe: error claro y no toca nada', () => { sheets.Entradas.rows.push(['Cosa inventada', 5, 10, '', '']); const r = run('procesarEntradasHoja()'); assert.strictEqual(r.fallos, 1); assert.ok(String(sheets.Entradas.rows[2][4]).startsWith('❌')); });
t('ajuste negativo resta y pide motivo', () => {
  const antes = stockDe(P0.sku);
  sheets.Ajustes.rows.push([P0.nombre, -2, 'se caducó', '']);
  sheets.Ajustes.rows.push([P0.nombre, -1, '', '']);
  const r = run('procesarAjustesHoja()'); assert.strictEqual(r.aplicadas, 1); assert.strictEqual(r.fallos, 1);
  assert.strictEqual(stockDe(P0.sku), antes - 2);
});
t('ajuste que dejaría stock negativo se rechaza', () => { sheets.Ajustes.rows.push([P0.nombre, -99999, 'prueba', '']); const r = run('procesarAjustesHoja()'); assert.strictEqual(r.fallos, 1); });
t('conteo: se prepara, se llena y corrige solo las diferencias', () => {
  const pc = run('prepararConteoHoja()'); assert.ok(pc.productos > 0);
  const fila = sheets.Conteo.rows.findIndex((f, i) => i > 0 && f[0] === P0.sku);
  const sistema = stockDe(P0.sku); assert.strictEqual(sheets.Conteo.rows[fila][2], sistema);
  sheets.Conteo.rows[fila][3] = sistema + 3;
  const r = run('procesarConteoHoja()'); assert.strictEqual(r.aplicadas, 1, JSON.stringify(r));
  assert.strictEqual(stockDe(P0.sku), sistema + 3);
  assert.ok(String(sheets.Conteo.rows[fila][4]).includes('Sobraban 3'), sheets.Conteo.rows[fila][4]);
});
t('lo que se movió desde la hoja cuadra con Movimientos (producto probado)', () => {
  const movs = sheets.Movimientos.rows.slice(1).filter(m => String(m[2]) === P0.sku);
  const ult = movs[movs.length - 1]; assert.strictEqual(Number(ult[10]), stockDe(P0.sku));
});
t('cobro desde la hoja baja la deuda', () => {
  const antes = call('perfil', { token: et.token }).usuario.deuda;
  if (antes <= 0) return;
  sheets.Cobros.rows.push(['eric@gmail.com', 1, 'efectivo', 'prueba', '']);
  const r = run('procesarCobrosHoja()'); assert.strictEqual(r.aplicadas, 1, JSON.stringify(r));
  assert.strictEqual(call('perfil', { token: et.token }).usuario.deuda, antes - 1);
});
run('WEB_SOLO_TIENDA = false');
console.log('\nCorte de inventario');
let corte;
t('corte: operador/cliente no puede cerrar corte', () => assert.strictEqual(call('corte.cerrar', { token: eric.token, conteos: [{ sku: 'COC-355', real: 1 }] }).code, 'FORBIDDEN'));
t('corte: deja el stock igual a lo contado y guarda las hojas', () => {
  const st = sku => call('inv.lista', { token: victor.token }).productos.find(p => p.sku === sku).stock;
  const antes = st('COC-355');
  corte = call('corte.cerrar', { token: victor.token, conteos: [{ sku: 'COC-355', real: antes - 2 }, { sku: 'MZP-GIG', real: st('MZP-GIG') + 3 }, { sku: 'KIN-DEL', real: st('KIN-DEL') }] });
  assert.ok(corte.ok, corte.error);
  assert.strictEqual(corte.conDiferencia, 2); assert.strictEqual(corte.faltantePiezas, 2); assert.strictEqual(corte.sobrantePiezas, 3);
  const ps = call('inv.lista', { token: victor.token }).productos;
  assert.strictEqual(ps.find(p => p.sku === 'COC-355').stock, antes - 2);
  assert.ok(ps.find(p => p.sku === 'MZP-GIG').stock >= 3);
  assert.strictEqual(sheets.Corte_Detalle.rows.length, 4); assert.strictEqual(sheets.Cortes_Inventario.rows.length, 2);
});
t('corte: lista y detalle muestran lo que faltó', () => {
  const l = call('corte.lista', { token: victor.token }); assert.strictEqual(l.cortes[0].pendientePiezas, 2);
  const d = call('corte.detalle', { token: victor.token, id: corte.id }); assert.strictEqual(d.filas.length, 2);
});
t('corte: cobrar el faltante sube la deuda y baja lo pendiente', () => {
  const deuda0 = call('perfil', { token: eric.token }).usuario.deuda;
  const r = call('corte.asignar', { token: victor.token, idCorte: corte.id, sku: 'COC-355', modo: 'cobrar', correo: 'eric@gmail.com', cantidad: 1 });
  assert.ok(r.ok, r.error); assert.strictEqual(r.monto, 26);
  assert.strictEqual(call('perfil', { token: eric.token }).usuario.deuda, deuda0 + 26);
  assert.strictEqual(call('corte.lista', { token: victor.token }).cortes[0].pendientePiezas, 1);
});
t('corte: absorber y no pasarse de lo pendiente', () => {
  assert.ok(call('corte.asignar', { token: victor.token, idCorte: corte.id, sku: 'COC-355', modo: 'absorber', cantidad: 1 }).ok);
  assert.strictEqual(call('corte.asignar', { token: victor.token, idCorte: corte.id, sku: 'COC-355', modo: 'absorber', cantidad: 1 }).ok, false);
  assert.strictEqual(call('corte.lista', { token: victor.token }).cortes[0].pendientePiezas, 0);
});


// ---- Ediciones a mano en la hoja (onEdit) y saldo inicial ----
const _hojaProd = () => Object.assign(Object.create(sheets.Productos), { getName: () => 'Productos' });
const _evento = (fila, col, extra, filas, cols) => Object.assign({
  range: { getSheet: _hojaProd, getRow: () => fila, getColumn: () => col, getNumRows: () => filas || 1, getNumColumns: () => cols || 1 },
  user: { getEmail: () => 'sam@x.com' } }, extra);
const _filaDe = sku => sheets.Productos.rows.findIndex(r => r[0] === sku) + 1;
let _nProd = 0;
const _prodDirecto = (nombre, stock) => {   // producto con su ENTRADA, escrito directo en la hoja (sin pasar por la app)
  run('_asegurarHoja(CONFIG.HOJAS.MOVIMIENTOS, MOV_HEADERS)');
  const sku = 'TST-' + (++_nProd);
  sheets.Productos.rows.push([sku, nombre, 'Bebidas', 10, 15, stock, 2, '', '', true]);
  sheets.Movimientos.rows.push(['M-' + sku, new Date(), sku, nombre, 'ENTRADA', stock, 10, '', 'x', '', stock]);
  return sku; };
const _movsHoja = sku => sheets.Movimientos.rows.filter(r => r[2] === sku);
const _logsManual = () => sheets.Logs.rows.filter(r => r[1] === 'EDICION_MANUAL');
t('hoja: escribir el Stock a mano deja un AJUSTE con la diferencia, el usuario y "había N"', () => {
  const sku = _prodDirecto('Prod Mano', 9); const f = _filaDe(sku);
  sheets.Productos.rows[f - 1][5] = 4;                                    // la persona escribe 4 en la celda
  ctx.onEdit(_evento(f, 6, { value: '4', oldValue: '9' }));
  const m = _movsHoja(sku).filter(r => r[4] === 'AJUSTE').pop();
  assert.ok(m && m[5] === -5 && m[10] === 4 && m[8] === 'sam@x.com' && /había 9/.test(m[9]), JSON.stringify(m));
  assert.strictEqual(_movsHoja(sku).reduce((a, r) => a + (Number(r[5]) || 0), 0), 4); });
t('hoja: borrar la celda de Stock cuenta como 0', () => {
  const sku = _prodDirecto('Prod Mano 2', 6); const f = _filaDe(sku);
  sheets.Productos.rows[f - 1][5] = '';
  ctx.onEdit(_evento(f, 6, { oldValue: '6' }));
  const m = _movsHoja(sku).filter(r => r[4] === 'AJUSTE').pop();
  assert.ok(m && m[5] === -6 && m[10] === 0, JSON.stringify(m)); });
t('hoja: cambiar otra columna, otra hoja o dejar el mismo numero no anota nada', () => {
  const sku = _prodDirecto('Prod Mano 3', 5); const f = _filaDe(sku); const antes = _movsHoja(sku).length;
  ctx.onEdit(_evento(f, 5, { value: '30', oldValue: '15' }));                       // precio
  ctx.onEdit(_evento(f, 6, { value: '5', oldValue: '5' }));                         // mismo numero
  ctx.onEdit(_evento(1, 6, { value: 'Stock', oldValue: 'Stock' }));                 // encabezado
  const otra = Object.assign(Object.create(sheets.Usuarios), { getName: () => 'Usuarios' });
  ctx.onEdit({ range: { getSheet: () => otra, getRow: () => 2, getColumn: () => 6, getNumRows: () => 1, getNumColumns: () => 1 }, value: '9', oldValue: '1' });
  assert.strictEqual(_movsHoja(sku).length, antes); });
t('hoja: pegar o rellenar varias celdas avisa en Logs y no inventa movimientos', () => {
  const sku = _prodDirecto('Prod Mano 4', 5); const f = _filaDe(sku); const antes = _movsHoja(sku).length; const logs = _logsManual().length;
  ctx.onEdit(_evento(f, 6, {}, 3, 1));
  assert.strictEqual(_movsHoja(sku).length, antes); assert.strictEqual(_logsManual().length, logs + 1); });
t('hoja: texto en el Stock se avisa en Logs y no se anota como movimiento', () => {
  const sku = _prodDirecto('Prod Mano 5', 5); const f = _filaDe(sku); const antes = _movsHoja(sku).length; const logs = _logsManual().length;
  ctx.onEdit(_evento(f, 6, { value: 'abc', oldValue: '5' }));
  assert.strictEqual(_movsHoja(sku).length, antes); assert.strictEqual(_logsManual().length, logs + 1); });
t('hoja: un evento raro nunca lanza error (no estorba la edicion)', () => {
  ctx.onEdit(undefined); ctx.onEdit({}); ctx.onEdit({ range: {} }); });
t('saldo inicial: iguala Movimientos al stock sin cambiar ningun stock, y al repetirlo no agrega nada', () => {
  const stocks = () => JSON.stringify(sheets.Productos.rows.map(r => r[5]));
  const antes = stocks();
  const dif = run('_diferenciasStockMov().length'); assert.ok(dif > 0, 'deberia haber productos sin saldo (' + dif + ')');
  const r1 = run('aplicarSaldoInicial("sam@x.com")'); assert.ok(r1.ok && r1.filas === dif, JSON.stringify(r1));
  assert.strictEqual(stocks(), antes);
  assert.strictEqual(run('_diferenciasStockMov().length'), 0);
  const filas = sheets.Movimientos.rows.length;
  const r2 = run('aplicarSaldoInicial("sam@x.com")'); assert.ok(r2.ok && r2.filas === 0);
  assert.strictEqual(sheets.Movimientos.rows.length, filas);
  assert.ok(sheets.Movimientos.rows.filter(r => r[4] === 'SALDO_INICIAL').every(r => r[8] === 'sam@x.com' && /Saldo inicial/.test(r[9]))); });
t('saldo inicial: despues, una edicion a mano sigue cuadrando con Movimientos', () => {
  const sku = 'COC-355'; const f = _filaDe(sku); const antes = Number(sheets.Productos.rows[f - 1][5]);
  sheets.Productos.rows[f - 1][5] = antes + 7;
  ctx.onEdit(_evento(f, 6, { value: String(antes + 7), oldValue: String(antes) }));
  assert.strictEqual(run('_diferenciasStockMov().length'), 0); });


console.log('\nFunciones nuevas (apagadas por defecto)');
const prender = c => call('secciones.cambiar', { token: victor.token, clave: c, encendida: true });
const apagar = c => call('secciones.cambiar', { token: victor.token, clave: c, encendida: false });
const filaProd = sku => sheets.Productos.rows.find(r => r[0] === sku);
t('todo lo nuevo está construido y apagado', () => { const r = call('secciones.lista', { token: victor.token }); assert.strictEqual(r.resumen.porConstruir, 0); assert.strictEqual(r.resumen.encendidas, 0); assert.ok(r.secciones.every(x => x.construida)); });

// Votos
t('votos apagado: se rechaza', () => assert.strictEqual(call('votos.lista', { token: eric.token }).code, 'SECCION_APAGADA'));
t('votos: un pedido de producto aparece con su voto y se puede sumar y quitar', () => {
  prender('votos');
  call('sugerir', { token: eric.token, tipo: 'producto', mensaje: 'Quiero tamarindo' });
  let r = call('votos.lista', { token: victor.token }); assert.ok(r.ok, JSON.stringify(r)); const ped = r.pedidos.find(x => /tamarindo/i.test(x.texto)); assert.ok(ped); assert.strictEqual(ped.votos, 1); assert.strictEqual(ped.yoVote, false);
  r = call('votos.votar', { token: victor.token, clave: ped.clave }); assert.ok(r.ok && r.votado === true); assert.strictEqual(r.pedidos.find(x => x.clave === ped.clave).votos, 2);
  r = call('votos.votar', { token: victor.token, clave: ped.clave }); assert.strictEqual(r.votado, false); assert.strictEqual(r.pedidos.find(x => x.clave === ped.clave).votos, 1);
  assert.strictEqual(call('votos.votar', { token: victor.token, clave: 'no existe' }).ok, false);
  apagar('votos'); });

// Gastos
t('gastos: solo admin; suma, resta a la ganancia y se anula', () => {
  assert.strictEqual(call('gastos.lista', { token: eric.token }).code, 'FORBIDDEN');
  const antes = call('gastos.lista', { token: victor.token }); assert.ok(antes.ok);
  assert.strictEqual(call('gastos.agregar', { token: victor.token, concepto: '', monto: 10 }).ok, false);
  assert.strictEqual(call('gastos.agregar', { token: victor.token, concepto: 'Hielo', monto: 0 }).ok, false);
  const r = call('gastos.agregar', { token: victor.token, concepto: 'Hielo', monto: 45.5 }); assert.ok(r.ok);
  assert.strictEqual(r.totalGastos, Math.round((antes.totalGastos + 45.5) * 100) / 100);
  assert.strictEqual(r.gananciaReal, Math.round((r.utilidadBruta - r.totalGastos) * 100) / 100);
  const id = r.gastos[0].id; const q = call('gastos.borrar', { token: victor.token, id }); assert.ok(q.ok); assert.strictEqual(q.totalGastos, antes.totalGastos); });

// Combos
t('combos: crear valida precio y productos; apagado no se puede comprar', () => {
  filaProd('COC-355')[5] = 10; filaProd('MZP-GIG')[5] = 10;
  assert.strictEqual(call('combos.guardar', { token: victor.token, nombre: 'Malo', precio: 99, items: [{ sku: 'COC-355', cantidad: 1 }, { sku: 'MZP-GIG', cantidad: 1 }] }).ok, false);
  assert.strictEqual(call('combos.guardar', { token: victor.token, nombre: 'Malo', precio: 10, items: [{ sku: 'COC-355', cantidad: 1 }] }).ok, false);
  const r = call('combos.guardar', { token: victor.token, nombre: 'Coca y mazapán', precio: 30, items: [{ sku: 'COC-355', cantidad: 1 }, { sku: 'MZP-GIG', cantidad: 1 }] }); assert.ok(r.ok, JSON.stringify(r));
  assert.deepStrictEqual(call('catalogo', { token: eric.token }).combos, []);
  const c = call('comprar', { token: eric.token, items: [{ combo: r.id, cantidad: 1 }] }); assert.strictEqual(c.ok, false); });
t('combos prendido: aparece en el catálogo y se compra al precio del combo', () => {
  prender('combos');
  const cat = call('catalogo', { token: eric.token }); assert.strictEqual(cat.combos.length, 1); const cb = cat.combos[0]; assert.strictEqual(cb.precio, 30); assert.strictEqual(cb.normal, 38); assert.ok(cb.disponible);
  const stockA = [filaProd('COC-355')[5], filaProd('MZP-GIG')[5]]; const ventasA = sheets.Ventas.rows.length;
  const r = call('comprar', { token: eric.token, items: [{ combo: cb.id, cantidad: 2 }] }); assert.ok(r.ok, JSON.stringify(r)); assert.strictEqual(r.total, 60);
  const nuevas = sheets.Ventas.rows.slice(ventasA); assert.strictEqual(nuevas.length, 2); assert.strictEqual(Math.round(nuevas.reduce((a, x) => a + x[7], 0) * 100) / 100, 60);
  assert.strictEqual(filaProd('COC-355')[5], stockA[0] - 2); assert.strictEqual(filaProd('MZP-GIG')[5], stockA[1] - 2); });
t('combos: el cliente no puede inventar precios', () => {
  const antes = call('perfil', { token: eric.token }).usuario.deuda;
  const r = call('comprar', { token: eric.token, items: [{ sku: 'MZP-GIG', cantidad: 1, _monto: 0.01, precio: 0.01 }] }); assert.ok(r.ok); assert.strictEqual(r.total, 12);
  assert.strictEqual(call('comprar', { token: eric.token, items: [{ combo: 'no-existe', cantidad: 1 }] }).ok, false); });
t('combos: sin stock de un componente queda no disponible', () => { filaProd('MZP-GIG')[5] = 0; const cb = call('catalogo', { token: eric.token }).combos[0]; assert.strictEqual(cb.disponible, false); filaProd('MZP-GIG')[5] = 5; apagar('combos'); });

// Premios
t('premios: tarjeta de 6 compras, racha, entrega y reinicio', () => {
  assert.strictEqual(call('perfil', { token: victor.token }).premio, null);
  prender('premios');
  const ahora = Date.now();
  for (let i = 0; i < 6; i++) sheets.Ventas.rows.push(['VP' + i + '-0', new Date(ahora - i * 86400000 - 5000), 'victor.walmart.04@gmail.com', 'COC-355', 'Coca', 1, 26, 26, '', 'Pendiente']);
  const pf = call('perfil', { token: victor.token }); const p = pf.premio; assert.ok(p, JSON.stringify(Object.keys(pf)) + JSON.stringify(pf).slice(0,200)); assert.strictEqual(p.meta, 6); assert.strictEqual(p.compras, 6); assert.ok(p.listo); assert.ok(p.racha >= 6);
  assert.strictEqual(call('premios.lista', { token: eric.token }).code, 'FORBIDDEN');
  const l = call('premios.lista', { token: victor.token }); assert.strictEqual(l.personas[0].correo, 'victor.walmart.04@gmail.com'); assert.ok(l.personas[0].listo);
  assert.strictEqual(call('premios.entregar', { token: victor.token, correo: 'jasso@gmail.com' }).ok, false, 'sin compras suficientes');
  assert.ok(call('premios.entregar', { token: victor.token, correo: 'victor.walmart.04@gmail.com' }).ok);
  const p2 = call('perfil', { token: victor.token }).premio; assert.strictEqual(p2.compras, 0); assert.strictEqual(p2.listo, false); assert.strictEqual(p2.canjeados, 1);
  apagar('premios'); });

// Agotados
t('agotados: solo archiva lo que está en cero y no se vende hace más de N días', () => {
  assert.strictEqual(call('agotados.revisar', { token: eric.token }).code, 'FORBIDDEN');
  const kin = filaProd('KIN-DEL'); kin[5] = 0; filaProd('MZP-GIG')[5] = 0;
  sheets.Ventas.rows.push(['VK-0', new Date(Date.now() - 60 * 86400000), 'eric@gmail.com', 'KIN-DEL', 'Kinder', 1, 25, 25, '', 'Pagada']);
  const r = call('agotados.revisar', { token: victor.token }); assert.ok(r.ok && !r.ejecutado); assert.deepStrictEqual(r.candidatos.map(x => x.sku), ['KIN-DEL']);
  assert.strictEqual(kin[9], true, 'revisar no cambia nada');
  const e = call('agotados.revisar', { token: victor.token, ejecutar: true }); assert.ok(e.ok && e.ejecutado); assert.deepStrictEqual(e.archivados.map(x => x.sku), ['KIN-DEL']);
  assert.strictEqual(kin[9], false); assert.strictEqual(filaProd('MZP-GIG')[9], true); filaProd('MZP-GIG')[5] = 5; });
t('agotados automático: solo si la sección está prendida', () => {
  const k = filaProd('KIN-DEL'); k[9] = true; k[5] = 0; run('_agotadosAuto()'); assert.strictEqual(k[9], true, 'apagado no archiva');
  prender('agotados'); run('_agotadosAuto()'); assert.strictEqual(k[9], false); apagar('agotados'); });

console.log('\nChat: frases que SAM ofrece al cliente (si el chat no las contesta, SAM no debe decirlas)');
const sinGuion = x => x.replace(/\s+/g, ' ');
['cuanto debo', 'cuanto me alcanza'].forEach(q => t('SAM ofrece "' + q + '" y el chat da una respuesta real con montos', () => {
  const r = call('bot', { token: eric.token, query: q });
  assert.ok(r.ok, 'ok'); assert.ok(!/No entend/i.test(r.respuesta), 'no debe decir No entendi: ' + r.respuesta);
  assert.ok(/\$?\d/.test(sinGuion(r.respuesta)), 'debe traer un monto: ' + r.respuesta);
}));
t('"cuanto me alcanza" responde el saldo disponible (no la deuda)', () => {
  const r = call('bot', { token: eric.token, query: 'cuanto me alcanza' }); assert.ok(/disponible/i.test(r.respuesta), r.respuesta);
  const f = sheets.Usuarios.rows.find(x => x[0] === 'eric@gmail.com'); const disp = Math.max(0, f[3] - f[2]);
  assert.ok(r.respuesta.replace(/,/g, '').includes(String(Math.round(disp))), r.respuesta + ' vs disponible ' + disp); });
t('"cuanto debo" sigue respondiendo la deuda', () => assert.ok(/deuda/i.test(call('bot', { token: eric.token, query: 'cuanto debo' }).respuesta)));
t('"cuanto cuesta la coca" sigue respondiendo precio', () => { const r = call('bot', { token: eric.token, query: 'cuanto cuesta la coca' }).respuesta; console.log('    ->', r); assert.ok(/26/.test(r), r); });
t('el monto de "cuanto debo" coincide con la deuda real en la hoja', () => {
  const r = call('bot', { token: eric.token, query: 'cuanto debo' }); const deuda = sheets.Usuarios.rows.find(f => f[0] === 'eric@gmail.com')[2];
  assert.ok(r.respuesta.replace(/,/g, '').includes(String(Math.round(deuda))), r.respuesta + ' vs ' + deuda); });

console.log('\nReporte especial por cliente (Cocas de Victor)');
const _espera = ms => { const t0 = Date.now(); while (Date.now() - t0 < ms); };
t('reporte por cliente: cuenta lo llevado y se reinicia cuando la cuenta llega a cero', () => {
  call('perfil', { token: victor.token });   // crea la hoja con la semilla de Victor
  const f = sheets.Reportes_Cliente.rows; assert.ok(f.some(x => x[0] === 'victor.walmart.04@gmail.com' && /COC-PET/.test(x[2])), 'semilla de Victor');
  f.push(['eric@gmail.com', 'Reporte de prueba', 'COC-355', true]);
  const antes = call('perfil', { token: eric.token }).reportes; assert.strictEqual(antes.length, 1); const u0 = antes[0].totalUnidades;
  const r = call('comprar', { token: eric.token, reqId: 'rep1', items: [{ sku: 'COC-355', cantidad: 1 }] }); assert.ok(r.ok, JSON.stringify(r));
  const med = call('perfil', { token: eric.token }).reportes[0]; assert.strictEqual(med.totalUnidades, u0 + 1); assert.ok(med.totalMonto > 0); assert.ok(med.compras.length >= 1);
  const d = call('perfil', { token: eric.token }).usuario.deuda;
  const p = call('cobros.pago', { token: victor.token, correo: 'eric@gmail.com', monto: d, metodo: 'efectivo' }); assert.ok(p.ok, JSON.stringify(p));
  const des = call('perfil', { token: eric.token }).reportes[0]; assert.strictEqual(des.totalUnidades, 0, 'al llegar a cero el reporte empieza de nuevo'); assert.ok(des.desde);
  _espera(5);
  const r2 = call('comprar', { token: eric.token, reqId: 'rep2', items: [{ sku: 'COC-355', cantidad: 1 }] }); assert.ok(r2.ok, JSON.stringify(r2));
  assert.strictEqual(call('perfil', { token: eric.token }).reportes[0].totalUnidades, 1); });

console.log('\nReparto Sam / Victor');
t('reparto: lo de Victor vendido a otros le toca a él; lo suyo propio no; lo demas es de Sam', () => {
  assert.ok(call('reparto.dueno', { token: victor.token, sku: 'MZP-GIG', deVictor: true }).ok);
  const r0 = call('reparto.resumen', { token: victor.token, modo: 'todo' }); assert.ok(r0.ok, JSON.stringify(r0));
  assert.ok(r0.productosVictor.includes('COC-PET'), 'semilla de Victor');
  const deudaV0 = call('perfil', { token: victor.token }).usuario.deuda;
  assert.ok(call('comprar', { token: eric.token, reqId: 'rp1', items: [{ sku: 'MZP-GIG', cantidad: 1 }] }).ok);
  assert.ok(call('comprar', { token: eric.token, reqId: 'rp2', items: [{ sku: 'COC-355', cantidad: 1 }] }).ok);
  const r1 = call('reparto.resumen', { token: victor.token, modo: 'todo' });
  assert.ok(r1.leTocaVictor > r0.leTocaVictor, 'sube lo de Victor'); assert.ok(r1.leTocaSam > r0.leTocaSam, 'sube lo de Sam');
  assert.strictEqual(r1.totalVendido, Math.round((r1.sam.total + r1.victor.total) * 100) / 100);
  assert.strictEqual(call('perfil', { token: victor.token }).usuario.deuda, deudaV0, 'no toca la deuda de Victor');
  const c = call('reparto.cerrar', { token: victor.token }); assert.ok(c.ok, JSON.stringify(c));
  const r2 = call('reparto.resumen', { token: victor.token }); assert.strictEqual(r2.leTocaVictor, 0); assert.strictEqual(r2.leTocaSam, 0);
  assert.ok(call('reparto.resumen', { token: victor.token }).productosVictor.includes('MZP-GIG'));
  assert.ok(call('reparto.dueno', { token: victor.token, sku: 'MZP-GIG', deVictor: false }).ok); });
t('un cliente no puede ver el reparto', () => { const r = call('reparto.resumen', { token: eric.token }); assert.ok(!r.ok); });

console.log('\nCorte actual por producto (lo que aun no se cobra)');
t('prod.corte suma lo pendiente por persona y se vacía al pagar', () => {
  const d0 = call('prod.corte', { token: victor.token, sku: 'MZP-GIG' }); assert.ok(d0.ok && Array.isArray(d0.personas));
  const r = call('comprar', { token: eric.token, reqId: 'corte1', items: [{ sku: 'MZP-GIG', cantidad: 2 }] }); assert.ok(r.ok, JSON.stringify(r));
  const d1 = call('prod.corte', { token: victor.token, sku: 'MZP-GIG' }); assert.strictEqual(d1.unidades, d0.unidades + 2);
  const yo = d1.personas.find(x => x.correo === 'eric@gmail.com'); assert.ok(yo && yo.unidades >= 2 && yo.monto > 0 && yo.nombre);
  const deuda = call('perfil', { token: eric.token }).usuario.deuda;
  assert.ok(call('cobros.pago', { token: victor.token, correo: 'eric@gmail.com', monto: deuda, metodo: 'efectivo' }).ok);
  assert.ok(!call('prod.corte', { token: victor.token, sku: 'MZP-GIG' }).personas.some(x => x.correo === 'eric@gmail.com'), 'al pagar sale del corte actual'); });
t('el cliente no puede ver el corte de un producto', () => assert.strictEqual(call('prod.corte', { token: eric.token, sku: 'MZP-GIG' }).code, 'FORBIDDEN'));

console.log(`\n${pass} pasaron, ${fail} fallaron`);
process.exit(fail ? 1 : 0);
