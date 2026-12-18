/**
 * ============================================================
 *  🏪 TIENDITA - Backend v2.0.0
 * ============================================================
 *  Modelo: Honor System + Crédito Quincenal
 *  Sheet:  1nw7xBxq5JTHPhFuSiSL8BZZ-Or7hYX9oUMJkWORvf-8
 *
 *  NOVEDADES v2.0.0
 *  ────────────────
 *  • Acceso con correo + PIN (hash con sal) y sesiones firmadas.
 *  • Roles: admin, operador, cliente. Permisos por accion (§4).
 *  • Inventario con libro de movimientos: entradas, ajustes, conteo fisico (§10).
 *  • Cobros con pagos parciales y corte quincenal sin duplicados (§11).
 *  • Panel admin: resumen, productos, usuarios, lista de compras (§12).
 *  • Configuracion inicial segura desde el menu 🏪 TIENDITA (§13).
 *  • Eliminado el bloque de "alias" que llamaba funciones inexistentes.
 *  • "Inicializar Base de Datos" ya no esta en el menu (borraba datos).
 *
 *  SECCIONES
 *  §1 Config · §2 Helpers · §3 Menu · §4 Router y permisos · §5 Productos
 *  §6 Usuarios · §7 Ventas · §8 Reportes y bot · §9 Seguridad
 *  §10 Inventario · §11 Cobros · §12 Admin · §13 Configuracion inicial
 */


// ============================================================
// §1  CONFIGURACION
// ============================================================

const CONFIG = {
  VERSION: '2.0.0',
  TZ:      'America/Mexico_City',
  ADMIN_EMAIL: 'victor.walmart.04@gmail.com',
  HOJAS: {
    USUARIOS:    'Usuarios',
    PRODUCTOS:   'Productos',
    VENTAS:      'Ventas',
    CORTES:      'Cortes',
    SUGERENCIAS: 'Sugerencias',
    LOGS:        'Logs',
    CONFIG_:     'Config',
    MOVIMIENTOS: 'Movimientos',
    PAGOS:       'Pagos',
    SECCIONES:   'Secciones',
    GASTOS:      'Gastos',
    VOTOS:       'Votos',
    COMBOS:      'Combos',
    PREMIOS:     'Premios'
  },
  COLORES: {
    HEADER:      '#0F172A',
    HEADER_TEXT: '#FFFFFF'
  },
  LIMITE_CREDITO_DEFAULT: 500,
  HORA_REPORTE_DIARIO:    20,
  HORA_ALERTA_STOCK:      8
};


// ============================================================
// §2  HELPERS
// ============================================================

const _cacheRequest = {};

function _memoSS(nombreHoja) {
  if (!_cacheRequest[nombreHoja]) {
    const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombreHoja);
    _cacheRequest[nombreHoja] = s ? s.getDataRange().getValues() : [];
  }
  return _cacheRequest[nombreHoja];
}

function _invalidarCache() {
  Object.keys(_cacheRequest).forEach(k => delete _cacheRequest[k]);
  try { CacheService.getScriptCache().remove('pop14:6'); } catch (_) { /* sin cache */ }
}

function _log(tipo, usuario, mensaje, datos) {
  try {
    const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.HOJAS.LOGS);
    if (!s) return;
    s.appendRow([
      new Date(),
      String(tipo),
      String(usuario || ''),
      String(mensaje || ''),
      String(datos || '')
    ]);
  } catch (e) {
    Logger.log('Error guardando log: ' + e.message);
  }
}

/**
 * Limpia un texto:
 *  • Quita acentos (NFD + diacriticos)
 *  • Reemplaza signos de puntuacion (¿ ? ¡ ! . , ; : ( ) " ') por espacios
 *  • Colapsa espacios multiples a uno
 *  • Pasa a minusculas y recorta
 */
function _normalizar(texto) {
  if (!texto) return '';
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:()\[\]{}"'`´]/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();
}

/**
 * Distancia Damerau-Levenshtein:
 * cuenta insercion, borrado, sustitucion y transposicion de letras adyacentes
 * como un solo error cada una. Sirve para tolerar typos del tipo "cunato"->"cuanto".
 */
function _distanciaPalabras(a, b) {
  if (a === b) return 0;
  if (!a) return b ? b.length : 0;
  if (!b) return a.length;
  const m = a.length, n = b.length;
  const dp = [];
  for (let i = 0; i <= m; i++) {
    dp.push(new Array(n + 1).fill(0));
    dp[i][0] = i;
  }
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j]     + 1,    // borrar
        dp[i][j - 1]     + 1,    // insertar
        dp[i - 1][j - 1] + cost  // sustituir
      );
      // transposicion (Damerau)
      if (i > 1 && j > 1 &&
          a.charAt(i - 1) === b.charAt(j - 2) &&
          a.charAt(i - 2) === b.charAt(j - 1)) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

/**
 * Umbral de tolerancia segun la palabra mas larga.
 * - 1-3 letras: solo coincidencia exacta o substring
 * - 4-5 letras: 1 error
 * - 6-8 letras: 2 errores
 * - 9+ letras:  3 errores
 */
function _umbralTypo(len) {
  if (len <= 3) return 0;
  if (len <= 5) return 1;
  if (len <= 8) return 2;
  return 3;
}

/**
 * True si dos palabras se consideran "iguales" con tolerancia a typos.
 * Incluye: igualdad exacta, substring (cualquier direccion), y distancia <= umbral.
 */
function _palabraSimilar(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 3 && b.includes(a)) return true;
  if (b.length >= 3 && a.includes(b)) return true;
  const umbral = _umbralTypo(Math.max(a.length, b.length));
  if (umbral === 0) return false;
  return _distanciaPalabras(a, b) <= umbral;
}

/**
 * True si alguna palabra de "qNorm" coincide (con tolerancia) con alguna keyword.
 */
function _contieneKeyword(qNorm, keywords) {
  if (!qNorm) return false;
  const palabras = qNorm.split(' ').filter(p => p.length > 0);
  for (let i = 0; i < palabras.length; i++) {
    for (let j = 0; j < keywords.length; j++) {
      if (_palabraSimilar(palabras[i], keywords[j])) return true;
    }
  }
  return false;
}

/**
 * Devuelve la query con las palabras-keyword removidas
 * (tambien con tolerancia a typos). Sirve para extraer el "producto" de la pregunta.
 */
function _quitarKeywords(qNorm, keywords) {
  if (!qNorm) return '';
  return qNorm.split(' ')
    .filter(p => {
      if (!p) return false;
      for (let j = 0; j < keywords.length; j++) {
        if (_palabraSimilar(p, keywords[j])) return false;
      }
      return true;
    })
    .join(' ')
    .trim();
}

function _generarId(prefijo) {
  return (prefijo || '') + new Date().getTime() + '-' + Math.floor(Math.random() * 1000);
}

function _round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function _money(n) {
  return '$' + _round2(n).toFixed(2);
}

function _fechaCortaMx(fecha) {
  return Utilities.formatDate(fecha || new Date(), CONFIG.TZ, 'dd/MM/yyyy');
}

function _fechaLargaMx(fecha) {
  return Utilities.formatDate(fecha || new Date(), CONFIG.TZ, 'dd/MM/yyyy HH:mm');
}

function _fechaIsoMx(fecha) {
  return Utilities.formatDate(fecha || new Date(), CONFIG.TZ, 'yyyy-MM-dd');
}

function _mismoDiaMx(fecha1, fecha2) {
  if (!(fecha1 instanceof Date) || !(fecha2 instanceof Date)) return false;
  return _fechaIsoMx(fecha1) === _fechaIsoMx(fecha2);
}


// ============================================================
// §3  MENU & INICIALIZACION DE BD
// ============================================================

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('🏪 TIENDITA')
    .addItem('▶️ Configuración inicial v2 (una vez)', 'configuracionInicialV2')
    .addSeparator()
    .addSubMenu(ui.createMenu('🗒️ Trabajo diario')
      .addItem('📥 Aplicar ENTRADAS (llegó mercancía)', 'menuAplicarEntradas')
      .addItem('✏️ Aplicar AJUSTES (merma o error)', 'menuAplicarAjustes')
      .addItem('💵 Aplicar COBROS (me pagaron)', 'menuAplicarCobros')
      .addSeparator()
      .addItem('📋 Preparar CONTEO físico', 'menuPrepararConteo')
      .addItem('✅ Aplicar CONTEO', 'menuAplicarConteo')
      .addSeparator()
      .addItem('🧰 Preparar las hojas de trabajo', 'menuPrepararHojasTrabajo'))
    .addSubMenu(ui.createMenu('👥 Usuarios')
      .addItem('➕ Agregar usuario', 'menuAgregarUsuario')
      .addItem('🔑 Contraseña del admin web', 'menuClaveAdminWeb')
      .addItem('🔑 Reiniciar PIN de alguien', 'menuReiniciarPin')
      .addItem('🚫 Desactivar usuario', 'menuDesactivarUsuario')
      .addItem('💸 Liquidar deuda de usuario', 'menuLiquidarDeuda'))
    .addSubMenu(ui.createMenu('📦 Inventario')
      .addItem('✅ Verificar stock contra movimientos', 'menuVerificarStock')
      .addItem('🧾 Saldo inicial (una vez)', 'menuSaldoInicial')
      .addItem('🚨 Ver productos con stock bajo', 'menuStockBajo')
      .addItem('📧 Enviar alerta de stock ahora', 'enviarAlertaStockBajo'))
    .addSubMenu(ui.createMenu('💰 Finanzas')
      .addItem('📊 Ver dashboard', 'menuDashboard')
      .addItem('✂️ Generar corte quincenal', 'menuGenerarCorte')
      .addItem('📧 Enviar reporte diario (prueba)', 'enviarReporteDiario'))
    .addSeparator()
    .addSubMenu(ui.createMenu('⚙️ Sistema')
      .addItem('🔔 Instalar triggers automaticos', 'instalarTriggersAuto')
      .addItem('🗑️ Quitar todos los triggers', 'quitarTriggers')
      .addItem('🔗 Ver info del sistema', 'menuInfoSistema'))
    .addToUi();
}

function inicializarBD() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.alert(
    'Inicializar Base de Datos',
    'Esto va a:\n\n' +
    '• Crear/limpiar las hojas: Usuarios, Productos, Ventas, Cortes, Sugerencias, Logs, Config\n' +
    '• Precargar al admin (' + CONFIG.ADMIN_EMAIL + ')\n' +
    '• Precargar los 9 productos del lote ZORRO ABARROTERO 7-jun\n\n' +
    'NO toca las hojas ZORRO ABARROTERO ni RESUMEN.\n\n' +
    '¿Continuar?',
    ui.ButtonSet.YES_NO
  );
  if (resp !== ui.Button.YES) return;

  const ss = SpreadsheetApp.getActiveSpreadsheet();

  _crearHojaUsuarios(ss);
  _crearHojaProductos(ss);
  _crearHojaVentas(ss);
  _crearHojaCortes(ss);
  _crearHojaSugerencias(ss);
  _crearHojaLogs(ss);
  _crearHojaConfig(ss);

  _precargarAdmin(ss);
  _precargarProductos(ss);

  _invalidarCache();
  _log('INIT', CONFIG.ADMIN_EMAIL, 'Base de datos inicializada');

  ui.alert(
    '✅ Listo',
    'Base de datos inicializada con:\n' +
    '• Admin: ' + CONFIG.ADMIN_EMAIL + '\n' +
    '• 9 productos del lote ZORRO ABARROTERO\n' +
    '• 7 hojas del sistema\n\n' +
    'Siguiente: Desplegar → Nueva implementación → Aplicación web.',
    ui.ButtonSet.OK
  );
}

function _crearHojaUsuarios(ss) {
  const s = _abrirOCrearLimpia(ss, CONFIG.HOJAS.USUARIOS);
  const headers = ['ID_Correo', 'Nombre', 'Deuda_Acumulada', 'Limite_Credito', 'Ultimo_Corte_Pagado', 'Activo', 'Fecha_Alta', 'Rol'];
  s.getRange(1, 1, 1, headers.length).setValues([headers]);
  _formatoEncabezado(s, headers.length);
  s.setColumnWidth(1, 240);
  s.setColumnWidth(2, 180);
  s.setColumnWidths(3, headers.length - 2, 130);
}

function _crearHojaProductos(ss) {
  const s = _abrirOCrearLimpia(ss, CONFIG.HOJAS.PRODUCTOS);
  const headers = ['SKU', 'Nombre', 'Categoria', 'Costo', 'Precio', 'Stock', 'Stock_Minimo', 'Codigo_Barras', 'Imagen_URL', 'Activo'];
  s.getRange(1, 1, 1, headers.length).setValues([headers]);
  _formatoEncabezado(s, headers.length);
  s.setColumnWidth(1, 100);
  s.setColumnWidth(2, 260);
  s.setColumnWidth(3, 110);
  s.setColumnWidths(4, 4, 90);
  s.setColumnWidth(8, 140);
  s.setColumnWidth(9, 240);
  s.setColumnWidth(10, 80);
}

function _crearHojaVentas(ss) {
  const s = _abrirOCrearLimpia(ss, CONFIG.HOJAS.VENTAS);
  const headers = ['ID_Venta', 'Timestamp', 'Correo', 'SKU', 'Producto', 'Cantidad', 'Precio_Unitario', 'Monto_Total', 'ID_Corte', 'Estatus'];
  s.getRange(1, 1, 1, headers.length).setValues([headers]);
  _formatoEncabezado(s, headers.length);
  s.setColumnWidth(1, 160);
  s.setColumnWidth(2, 150);
  s.setColumnWidth(3, 230);
  s.setColumnWidth(4, 100);
  s.setColumnWidth(5, 260);
  s.setColumnWidths(6, 5, 110);
}

function _crearHojaCortes(ss) {
  const s = _abrirOCrearLimpia(ss, CONFIG.HOJAS.CORTES);
  const headers = ['ID_Corte', 'Fecha_Inicio', 'Fecha_Fin', 'Correo', 'Total', 'Pagado', 'Fecha_Pago', 'Metodo_Pago', 'Notas'];
  s.getRange(1, 1, 1, headers.length).setValues([headers]);
  _formatoEncabezado(s, headers.length);
  s.setColumnWidth(1, 160);
  s.setColumnWidths(2, 2, 130);
  s.setColumnWidth(4, 230);
  s.setColumnWidths(5, 5, 120);
}

function _crearHojaSugerencias(ss) {
  const s = _abrirOCrearLimpia(ss, CONFIG.HOJAS.SUGERENCIAS);
  const headers = ['Timestamp', 'Correo', 'Tipo', 'Mensaje', 'Calificacion', 'Estado'];
  s.getRange(1, 1, 1, headers.length).setValues([headers]);
  _formatoEncabezado(s, headers.length);
  s.setColumnWidth(1, 150);
  s.setColumnWidth(2, 230);
  s.setColumnWidth(3, 130);
  s.setColumnWidth(4, 360);
  s.setColumnWidth(5, 110);
  s.setColumnWidth(6, 110);
}

function _crearHojaLogs(ss) {
  const s = _abrirOCrearLimpia(ss, CONFIG.HOJAS.LOGS);
  const headers = ['Timestamp', 'Tipo', 'Usuario', 'Mensaje', 'Datos'];
  s.getRange(1, 1, 1, headers.length).setValues([headers]);
  _formatoEncabezado(s, headers.length);
  s.setColumnWidth(1, 150);
  s.setColumnWidth(2, 110);
  s.setColumnWidth(3, 230);
  s.setColumnWidth(4, 360);
  s.setColumnWidth(5, 260);
  s.hideSheet();
}

function _crearHojaConfig(ss) {
  const s = _abrirOCrearLimpia(ss, CONFIG.HOJAS.CONFIG_);
  const headers = ['Clave', 'Valor', 'Descripcion'];
  s.getRange(1, 1, 1, 3).setValues([headers]);
  _formatoEncabezado(s, 3);
  s.setColumnWidth(1, 220);
  s.setColumnWidth(2, 160);
  s.setColumnWidth(3, 400);

  const valores = [
    ['ADMIN_EMAIL',            CONFIG.ADMIN_EMAIL,                  'Correo que recibe reportes diarios y alertas'],
    ['TIMEZONE',               CONFIG.TZ,                           'Zona horaria del sistema'],
    ['LIMITE_CREDITO_DEFAULT', String(CONFIG.LIMITE_CREDITO_DEFAULT),'Limite de credito en MXN para nuevos usuarios'],
    ['HORA_REPORTE_DIARIO',    String(CONFIG.HORA_REPORTE_DIARIO),  'Hora (24h CDMX) para enviar reporte diario'],
    ['HORA_ALERTA_STOCK',      String(CONFIG.HORA_ALERTA_STOCK),    'Hora (24h CDMX) para revisar stock y avisar reabasto'],
    ['STOCK_MINIMO_DEFAULT',   '3',                                 'Stock minimo default antes de alertar reabasto'],
    ['NOMBRE_TIENDA',          'Tiendita',                          'Nombre que aparece en la app'],
    ['MENSAJE_BIENVENIDA',     'Bienvenida a la Tiendita 💕',       'Saludo que ve el usuario al entrar']
  ];
  s.getRange(2, 1, valores.length, 3).setValues(valores);
}

function _precargarAdmin(ss) {
  const s = ss.getSheetByName(CONFIG.HOJAS.USUARIOS);
  s.appendRow([
    CONFIG.ADMIN_EMAIL,
    'Victor (Admin)',
    0,
    99999,
    new Date(),
    true,
    new Date(),
    'admin'
  ]);
}

function _precargarProductos(ss) {
  const s = ss.getSheetByName(CONFIG.HOJAS.PRODUCTOS);
  const productos = [
    ['ACTM-PAL', 'ACTUM de Mantequilla Palomitas',     'Snacks',  11.07, 22.00, 14, 3, '', '', true],
    ['SKW-SAL',  'Skwinkles SalsaGueti',                'Dulces',   7.59, 18.00, 12, 3, '', '', true],
    ['COC-355',  'Coca Cola Lata 355ml',                'Bebidas', 16.90, 26.00, 12, 3, '', '', true],
    ['PIC-FRE',  'Pica Fresa Gigante',                  'Dulces',   1.48,  3.50, 60, 10,'', '', true],
    ['MZP-GIG',  'Mazapan Gigante',                     'Dulces',   4.90, 10.00, 40, 5, '', '', true],
    ['MRC-CAM',  'Sopa Maruchan Camaron Chile Piquin',  'Sopas',   12.29, 25.00, 12, 3, '', '', true],
    ['BON-DOB',  'BonIce Doble Surtido',                'Helados',  6.28, 15.00,  8, 2, '', '', true],
    ['CHU-CHO',  'Chocolate Chutazo',                   'Dulces',   4.23, 10.00, 20, 4, '', '', true],
    ['BNG-MIX',  'Boing Mix',                           'Bebidas', 12.88, 20.00, 24, 4, '', '', true]
  ];
  s.getRange(2, 1, productos.length, productos[0].length).setValues(productos);
  s.getRange(2, 4, productos.length, 2).setNumberFormat('$#,##0.00');
}

function _abrirOCrearLimpia(ss, nombre) {
  let s = ss.getSheetByName(nombre);
  if (!s) s = ss.insertSheet(nombre);
  else    s.clear();
  return s;
}

function _formatoEncabezado(sheet, numCols) {
  sheet.getRange(1, 1, 1, numCols)
    .setBackground(CONFIG.COLORES.HEADER)
    .setFontColor(CONFIG.COLORES.HEADER_TEXT)
    .setFontWeight('bold')
    .setHorizontalAlignment('center');
  sheet.setFrozenRows(1);
}

function menuInfoSistema() {
  let url = '(aun no se ha implementado como Web App)';
  try { url = ScriptApp.getService().getUrl() || url; } catch(_) {}
  const triggers = ScriptApp.getProjectTriggers();
  let triggerInfo = triggers.length + ' triggers activos';
  if (triggers.length > 0) {
    triggerInfo += ':\n' + triggers.map(t => '  • ' + t.getHandlerFunction()).join('\n');
  }
  SpreadsheetApp.getUi().alert(
    'INFO DEL SISTEMA\n\n' +
    'Version: ' + CONFIG.VERSION + '\n' +
    'Zona:    ' + CONFIG.TZ + '\n' +
    'Ahora:   ' + _fechaLargaMx() + '\n' +
    'Admin:   ' + CONFIG.ADMIN_EMAIL + '\n' +
    triggerInfo + '\n\n' +
    'URL Web App:\n' + url
  );
}


// ============================================================
// §4  API ROUTER (doGet/doPost) + PERMISOS
// ============================================================
//  Toda accion (menos ping y login) exige un token de sesion.
//  El correo SIEMPRE sale del token, nunca de lo que mande el navegador.
//  Cada accion declara que permiso necesita; el rol decide si lo tiene.

// MODO TIENDA: la pagina web solo sirve para comprar y ver tu cuenta. Entra cualquiera
// registrado con su correo, sin PIN, y nadie puede cambiar inventario ni cobros desde
// la web: eso se hace en la hoja de Google (menu TIENDITA > Trabajo diario).
// Poner en false solo si algun dia se quiere un panel de administracion web con PIN.
var WEB_SOLO_TIENDA = true;

const ROLES = { ADMIN: 'admin', OPERADOR: 'operador', CLIENTE: 'cliente' };
// Usuario especial para administrar desde la web. Entra con contraseña (se pone desde el menu del Sheet).
const ADMIN_WEB = 'admin@tiendita.com';
function _esAdminWeb(u) { return !!u && String(u.correo).toLowerCase() === ADMIN_WEB; }

// Permisos por rol. '*' = todo. El operador ayuda con inventario y cobros
// pero no cambia precios, usuarios ni roles.
const PERMISOS = {
  admin: ['*'],
  operador: [
    'catalogo', 'buscar', 'comprar', 'perfil', 'historial', 'sugerir', 'bot', 'cambiarPin',
    'admin.resumen', 'inv.lista', 'inv.entrada', 'inv.ajuste', 'inv.conteo',
    'inv.movimientos', 'inv.compras', 'cobros.lista', 'cobros.detalle', 'cobros.pago', 'venta.admin', 'prod.corte'
  ],
  cliente: ['catalogo', 'buscar', 'comprar', 'perfil', 'historial', 'sugerir', 'bot', 'cambiarPin', 'votos.lista', 'votos.votar']
};

function _puede(rol, accion) {
  const lista = PERMISOS[rol] || [];
  return lista.indexOf('*') >= 0 || lista.indexOf(accion) >= 0;
}

function _permisosDe(rol) {
  return PERMISOS[rol] || [];
}

// accion -> funcion(usuarioDeSesion, parametros)
const API_RUTAS = {
  catalogo:         (u, p) => apiCatalogo(),
  buscar:           (u, p) => apiBuscar(p.q),
  comprar:          (u, p) => apiComprar(u, p),
  perfil:           (u, p) => apiPerfil(u),
  historial:        (u, p) => ({ ok: true, historial: historialUsuario(u.correo, 100) }),
  sugerir:          (u, p) => apiSugerir(u, p),
  bot:              (u, p) => procesarBot(u.correo, p.query),
  cambiarPin:       (u, p) => apiCambiarPin(u, p),

  'admin.resumen':  (u, p) => apiAdminResumen(),
  'inv.lista':      (u, p) => apiInvLista(),
  'inv.entrada':    (u, p) => apiInvEntrada(u, p),
  'inv.ajuste':     (u, p) => apiInvAjuste(u, p),
  'inv.conteo':     (u, p) => apiInvConteo(u, p),
  'inv.movimientos':(u, p) => apiInvMovimientos(p),
  'inv.compras':    (u, p) => apiInvCompras(),
  'cobros.lista':   (u, p) => apiCobrosLista(),
  'cobros.detalle': (u, p) => apiCobrosDetalle(p),
  'secciones.lista':   (u, p) => apiSeccionesLista(),
  'secciones.cambiar': (u, p) => apiSeccionesCambiar(u, p),
  'votos.lista':    (u, p) => apiVotosLista(u),
  'votos.votar':    (u, p) => apiVotosVotar(u, p),
  'gastos.lista':   (u, p) => apiGastosLista(p),
  'gastos.agregar': (u, p) => apiGastosAgregar(u, p),
  'gastos.borrar':  (u, p) => apiGastosBorrar(u, p),
  'combos.lista':   (u, p) => apiCombosLista(),
  'combos.guardar': (u, p) => apiCombosGuardar(u, p),
  'premios.lista':  (u, p) => apiPremiosLista(),
  'premios.entregar': (u, p) => apiPremiosEntregar(u, p),
  'agotados.revisar': (u, p) => apiAgotadosRevisar(u, p),
  'cobros.pago':    (u, p) => apiCobrosPago(u, p),
  'cobros.corte':   (u, p) => apiCobrosCorte(u),
  'prod.guardar':   (u, p) => apiProdGuardar(u, p),
  'prod.corte':     (u, p) => apiProdCorte(u, p),
  'usr.lista':      (u, p) => apiUsrLista(),
  'usr.guardar':    (u, p) => apiUsrGuardar(u, p),
  'usr.resetPin':   (u, p) => apiUsrResetPin(u, p),
  'venta.admin':    (u, p) => apiVentaAdmin(u, p),
  'reporte.mes':    (u, p) => apiReporteMes(p),
  'reporte.enviar': (u, p) => apiReporteEnviar(u),
  'corte.cerrar':   (u, p) => apiCorteCerrar(u, p),
  'corte.lista':    (u, p) => apiCorteLista(),
  'corte.detalle':  (u, p) => apiCorteDetalle(p),
  'corte.asignar':  (u, p) => apiCorteAsignar(u, p),
  'reparto.resumen': (u, p) => apiRepartoResumen(p),
  'reparto.dueno':   (u, p) => apiRepartoDueno(u, p),
  'reparto.cerrar':  (u, p) => apiRepartoCerrar(u, p)
};

// Acciones que la tienda de siempre llama solo con el correo del cliente.
const LEGACY_CLIENTE = { catalogo: 1, buscar: 1, perfil: 1, historial: 1, comprar: 1, sugerir: 1, bot: 1, 'votos.lista': 1, 'votos.votar': 1 };

// Antes de escribir al final de una hoja: que existan filas libres suficientes.
function escrAsegurarFilas_(hoja, n) {
  const faltan = hoja.getLastRow() + n - hoja.getMaxRows();
  if (faltan > 0) hoja.insertRowsAfter(hoja.getMaxRows(), faltan);
}

function doGet(e)  { return _handleRequest(e, 'GET'); }
function doPost(e) { return _handleRequest(e, 'POST'); }

function _handleRequest(e, method) {
  try {
    const params = Object.assign({}, (e && e.parameter) || {});
    if (method === 'POST' && e && e.postData && e.postData.contents) {
      try { Object.assign(params, JSON.parse(e.postData.contents)); } catch (_) {}
    }
    const action = String(params.action || 'ping');

    if (action === 'ping') {
      return _jsonResponse({ ok: true, version: CONFIG.VERSION, tz: CONFIG.TZ, ahora: _fechaLargaMx() });
    }
    if (action === 'login') {
      return _jsonResponse(apiLogin(params.email, params.pin));
    }

    // El catalogo se puede ver sin entrar (como siempre).
    if (WEB_SOLO_TIENDA && !params.token && (action === 'catalogo' || action === 'buscar')) {
      return _jsonResponse(API_RUTAS[action](null, params));
    }
    let usuario = _usuarioDeToken(params.token);
    // Tienda de siempre: los clientes mandan su correo (sin token) en estas acciones.
    if (!usuario && WEB_SOLO_TIENDA && !params.token && LEGACY_CLIENTE[action]) {
      const c = params.email ? obtenerUsuario(params.email) : null;
      if (c && c.activo) usuario = Object.assign({}, c, { rol: ROLES.CLIENTE });
    }
    if (!usuario) {
      return _jsonResponse({ ok: false, error: 'Tu sesión expiró. Entra de nuevo.', code: 'AUTH' });
    }
    // En modo tienda, desde la web todos cuentan como clientes.
    if (WEB_SOLO_TIENDA && !_esAdminWeb(usuario)) usuario = Object.assign({}, usuario, { rol: ROLES.CLIENTE });
    const ruta = API_RUTAS[action];
    if (!ruta) {
      return _jsonResponse({ ok: false, error: 'Acción no reconocida: ' + action, code: 'UNKNOWN_ACTION' });
    }
    if (!_puede(usuario.rol, action)) {
      _log('FORBIDDEN', usuario.correo, 'Intento sin permiso: ' + action);
      return _jsonResponse({ ok: false, error: 'No tienes permiso para esto.', code: 'FORBIDDEN' });
    }
    return _jsonResponse(ruta(usuario, params));

  } catch (err) {
    _log('API_ERROR', '', err.message, (err.stack || ''));
    return _jsonResponse({ ok: false, error: err.message, code: 'INTERNAL' });
  }
}

function _jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Ejecuta fn con el candado del script. Evita que dos personas muevan stock a la vez.
function _conCandado(fn) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (e) {
    return { ok: false, error: 'Sistema ocupado, intenta de nuevo en un momento.', code: 'LOCK_TIMEOUT' };
  }
  try {
    _invalidarCache();
    const r = fn();
    _invalidarCache();
    return r;
  } catch (err) {
    _log('ERROR', '', err.message, (err.stack || ''));
    return { ok: false, error: err.message, code: 'ERROR' };
  } finally {
    lock.releaseLock();
  }
}

// Guarda el resultado de una accion por reqId para que un doble toque no la repita.
function _idempotente(reqId, fn) {
  if (!reqId) return fn();
  const cache = CacheService.getScriptCache();
  const key = 'req:' + String(reqId).substring(0, 60);
  const previo = cache.get(key);
  if (previo) {
    try { return JSON.parse(previo); } catch (_) {}
  }
  const r = fn();
  if (r && r.ok) {
    try { cache.put(key, JSON.stringify(r), 600); } catch (_) {}
  }
  return r;
}

function _entero(v, min, max, nombre) {
  const n = Number(v);
  if (!isFinite(n) || Math.floor(n) !== n) throw new Error(nombre + ' debe ser un número entero.');
  if (n < min || n > max) throw new Error(nombre + ' debe estar entre ' + min + ' y ' + max + '.');
  return n;
}

function _decimal(v, min, max, nombre) {
  const n = Number(v);
  if (!isFinite(n)) throw new Error(nombre + ' no es un número válido.');
  if (n < min || n > max) throw new Error(nombre + ' debe estar entre ' + min + ' y ' + max + '.');
  return _round2(n);
}

function _texto(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().substring(0, max || 200);
}

// Evita que una celda empiece con = + - @ y se ejecute como formula en la hoja.
function _seguroCelda(v) {
  const s = _texto(v, 300);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}


// ---------- Secciones (interruptores) ----------
// Cada funcion nueva nace APAGADA. El admin la prende desde el panel (pestana Secciones).
// "construida" = el codigo ya existe; si es false el interruptor no se deja prender.
const SECCIONES_DEF = [
  { clave: 'bienvenida', grupo: 'Tienda', nombre: 'Ventana de bienvenida', construida: true,
    desc: 'Al entrar, el cliente ve cuánto le queda para gastar y dos fotos para repetir: su producto más comprado y el último que llevó.',
    falta: ['Nada: solo se muestra a clientes que ya compraron algo'] },
  { clave: 'escaner',    grupo: 'Tienda', nombre: 'Escáner de código de barras', construida: true,
    desc: 'El cliente escanea el producto con la cámara en lugar de tocar "Llevar".',
    falta: ['Cargar el código de barras de todos los productos (Etiquetas puede generarlos)', 'Probar la cámara en Android y en iPhone'] },
  { clave: 'premios',    grupo: 'Tienda', nombre: 'Premios y racha', construida: true, vista: 'premios',
    desc: 'Tarjeta "toma 6, el 7º gratis" y racha de días en Mi cuenta. El premio lo entregas tú desde el panel.',
    falta: ['Confirmar que 6 compras dan 1 premio', 'Revisar el premio con Samantha'] },
  { clave: 'votos',      grupo: 'Tienda', nombre: 'Votos en "Lo que piden"', construida: true,
    desc: 'Cada cliente da un voto a lo que quiere que lleguen y se ve el ranking en Mi cuenta.',
    falta: ['Revisar los mensajes que ya existen en Sugerencias'] },
  { clave: 'combos',     grupo: 'Tienda', nombre: 'Combos', construida: true, vista: 'combos',
    desc: 'Paquetes como sopa + bebida con un precio especial.',
    falta: ['Crear al menos un combo en el panel'] },
  { clave: 'kiosco',     grupo: 'Tienda', nombre: 'Modo kiosco', construida: true,
    desc: 'Pantalla para una tablet junto a los productos: abre la tienda con ?kiosco=1 y sale sola por inactividad.',
    falta: ['Dejar una tablet fija en la tienda abierta en la dirección con ?kiosco=1'] },
  { clave: 'ayuda',      grupo: 'Tienda', nombre: 'Ayuda de 3 pasos', construida: true,
    desc: 'Una guía corta dentro de la tienda para quien entra por primera vez.',
    falta: [] },
  { clave: 'gastos',     grupo: 'Panel',  nombre: 'Gastos', construida: true, vista: 'gastos',
    desc: 'Registrar hielo, bolsas y mermas para ver la ganancia real.',
    falta: [] },
  { clave: 'etiquetas',  grupo: 'Panel',  nombre: 'Etiquetas con código de barras', construida: true, vista: 'etiquetas',
    desc: 'Imprimir etiquetas de precio y código para los productos que no lo traen.',
    falta: ['Tener una impresora o imprimir en hojas y recortar'] },
  { clave: 'qr',         grupo: 'Panel',  nombre: 'QR de la tienda', construida: true, vista: 'qr',
    desc: 'Un código QR para pegar en la tienda que abre el catálogo directo.',
    falta: [] },
  { clave: 'agotados',   grupo: 'Panel',  nombre: 'Archivar solos los agotados', construida: true, vista: 'agotados',
    desc: 'Los productos sin existencias y sin ventas en 30 días se archivan solos (con el reporte diario).',
    falta: ['Confirmar que 30 días sin ventas son suficientes'] }
];

// Lo que ya funciona y no tiene interruptor (solo informa).
const SECCIONES_FUNCIONANDO = [
  'Para ti: tus habituales y lo más pedido de la semana',
  'Repetir mi última compra',
  'Resumen con límite antes de confirmar y hoja "¡Listo!"',
  'Filtros con quitar y contador',
  'Desglose de cobros por cliente, con fechas',
  'Pestañas de Productos y descarga del CSV del mes',
  'Publicación automática cada 5 minutos'
];

function _estadosSecciones() {
  const filas = _memoSS(CONFIG.HOJAS.SECCIONES);
  const mapa = {};
  for (let i = 1; i < filas.length; i++) {
    const clave = String(filas[i][0] || '').trim();
    if (!clave) continue;
    mapa[clave] = {
      encendida: String(filas[i][1] || '').toLowerCase() === 'encendida',
      actualizado: filas[i][2] instanceof Date ? _fechaLargaMx(filas[i][2]) : String(filas[i][2] || ''),
      por: String(filas[i][3] || '')
    };
  }
  return mapa;
}

function _seccionEncendida(clave) {
  const e = _estadosSecciones()[clave];
  const d = SECCIONES_DEF.find(x => x.clave === clave);
  return !!(e && e.encendida && d && d.construida);
}

// {clave: true/false} para que la tienda sepa que dibujar.
function _seccionesMapa() {
  const e = _estadosSecciones();
  const m = {};
  SECCIONES_DEF.forEach(d => { m[d.clave] = !!(d.construida && e[d.clave] && e[d.clave].encendida); });
  return m;
}

function apiSeccionesLista() {
  const e = _estadosSecciones();
  const lista = SECCIONES_DEF.map(d => ({
    clave: d.clave, grupo: d.grupo, nombre: d.nombre, desc: d.desc,
    construida: d.construida, encendida: !!(d.construida && e[d.clave] && e[d.clave].encendida),
    falta: d.falta, vista: d.vista || '', actualizado: (e[d.clave] || {}).actualizado || '', por: (e[d.clave] || {}).por || ''
  }));
  return {
    ok: true, secciones: lista, funcionando: SECCIONES_FUNCIONANDO,
    resumen: {
      encendidas: lista.filter(x => x.encendida).length,
      apagadas: lista.filter(x => x.construida && !x.encendida).length,
      porConstruir: lista.filter(x => !x.construida).length
    }
  };
}

function apiSeccionesCambiar(u, p) {
  const clave = _texto(p.clave, 40);
  const d = SECCIONES_DEF.find(x => x.clave === clave);
  if (!d) return { ok: false, error: 'No conozco esa sección.' };
  const quiere = p.encendida === true || String(p.encendida) === 'true';
  if (quiere && !d.construida) return { ok: false, error: 'Esa sección todavía no está construida, no se puede prender.' };
  return _conCandado(() => {
    const s = _asegurarHoja(CONFIG.HOJAS.SECCIONES, ['Clave', 'Estado', 'Actualizado', 'Por']);
    const datos = s.getDataRange().getValues();
    const fila = [clave, quiere ? 'Encendida' : 'Apagada', new Date(), u.correo];
    let hecho = false;
    for (let i = 1; i < datos.length; i++) {
      if (String(datos[i][0]).trim() === clave) { s.getRange(i + 1, 1, 1, 4).setValues([fila]); hecho = true; break; }
    }
    if (!hecho) s.appendRow(fila);
    _log('SECCION', u.correo, clave + ' -> ' + (quiere ? 'Encendida' : 'Apagada'));
    return { ok: true, clave: clave, encendida: quiere };
  });
}

// ---------- Endpoints de clientes ----------

function apiCatalogo() {
  const mapa = _seccionesMapa();
  return { ok: true, productos: _publicos(listarProductos()), populares: _popularesSemana(6), secciones: mapa,
           combos: mapa.combos ? _combosPublicos() : [] };
}

// SKUs más pedidos en los últimos 14 días (todos los clientes), del más al menos pedido.
function _popularesSemana(n) {
  const cache = CacheService.getScriptCache();
  const llave = 'pop14:' + (n || 6);
  try {
    const previo = cache.get(llave);
    if (previo) return JSON.parse(previo);
  } catch (_) { /* sin cache, se calcula */ }
  const ventas = _memoSS(CONFIG.HOJAS.VENTAS);
  const desde = Date.now() - 14 * 86400000;
  const cuenta = {};
  for (let i = 1; i < ventas.length; i++) {
    const ts = ventas[i][1] instanceof Date ? ventas[i][1].getTime() : 0;
    if (ts < desde) continue;
    const sku = String(ventas[i][3]);
    cuenta[sku] = (cuenta[sku] || 0) + (Number(ventas[i][5]) || 0);
  }
  const lista = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a]).slice(0, n || 6);
  try { cache.put(llave, JSON.stringify(lista), 600); } catch (_) { /* no pasa nada */ }
  return lista;
}

function apiBuscar(q) {
  const productos = _publicos(listarProductos());
  const palabra = _normalizar(q);
  if (!palabra) return { ok: true, productos: productos };
  return {
    ok: true,
    productos: productos.filter(p =>
      _normalizar(p.nombre).includes(palabra) || _normalizar(p.categoria).includes(palabra))
  };
}

function apiPerfil(u) {
  const fresco = obtenerUsuario(u.correo);
  return {
    ok: true,
    usuario: _usuarioPublico(fresco),
    historial: historialUsuario(u.correo, 60),
    pagos: _pagosDe(u.correo, 15),
    reportes: _reportesClienteDe(u.correo),
    secciones: _seccionesMapa(),
    premio: _seccionEncendida('premios') ? _premioDe(u.correo) : null
  };
}

// ============================================================
// Reporte especial por cliente (1-dic-2026)
// Muestra en el perfil de una persona cuanto se ha llevado de ciertos productos desde la ultima vez que su
// cuenta llego a cero (el reporte "se reinicia" solo cuando un Pago deja su deuda en 0).
// Se configura en la hoja "Reportes_Cliente": Correo | Titulo | SKUs (separados por coma) | Activo.
// ============================================================
const REPORTES_HOJA = 'Reportes_Cliente';
const REPORTES_HEADERS = ['Correo', 'Titulo', 'SKUs', 'Activo'];
const REPORTES_SEMILLA = [['victor.walmart.04@gmail.com', 'Mis Cocas de 355', 'COC-PET, CON-PET', true]];

function _reportesClienteDe(correo) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let s = ss.getSheetByName(REPORTES_HOJA);
    if (!s) {
      s = _asegurarHoja(REPORTES_HOJA, REPORTES_HEADERS);
      s.getRange(2, 1, REPORTES_SEMILLA.length, 4).setValues(REPORTES_SEMILLA);
    }
    const c = String(correo || '').toLowerCase().trim();
    const filas = s.getDataRange().getValues();
    const defs = [];
    for (let i = 1; i < filas.length; i++) {
      if (String(filas[i][0]).toLowerCase().trim() !== c) continue;
      if (filas[i][3] === false || String(filas[i][3]).toLowerCase() === 'false') continue;
      const skus = String(filas[i][2] || '').split(/[,;\s]+/).map(x => x.trim().toUpperCase()).filter(Boolean);
      if (skus.length) defs.push({ titulo: String(filas[i][1] || 'Mi reporte'), skus: skus });
    }
    if (!defs.length) return [];

    // Inicio del ciclo: el ultimo pago que dejo la deuda en cero.
    let inicio = null;
    const sp = ss.getSheetByName(CONFIG.HOJAS.PAGOS);
    if (sp) {
      const pg = sp.getDataRange().getValues();
      for (let i = 1; i < pg.length; i++) {
        if (String(pg[i][2]).toLowerCase().trim() !== c) continue;
        if (!(pg[i][1] instanceof Date) || Number(pg[i][8]) !== 0) continue;
        if (!inicio || pg[i][1] > inicio) inicio = pg[i][1];
      }
    }
    const ventas = _memoSS(CONFIG.HOJAS.VENTAS);
    return defs.map(d => {
      const por = {}; d.skus.forEach(k => { por[k] = { sku: k, producto: k, unidades: 0, monto: 0 }; });
      const compras = [];
      for (let i = ventas.length - 1; i >= 1; i--) {
        if (String(ventas[i][2]).toLowerCase().trim() !== c) continue;
        const sku = String(ventas[i][3]).toUpperCase().trim();
        if (!por[sku]) continue;
        const ts = ventas[i][1];
        if (inicio && ts instanceof Date && ts <= inicio) continue;
        const cant = Number(ventas[i][5]) || 0, monto = _round2(ventas[i][7]);
        por[sku].producto = String(ventas[i][4]) || sku;
        por[sku].unidades += cant; por[sku].monto = _round2(por[sku].monto + monto);
        if (compras.length < 40) compras.push({ fechaMx: ts instanceof Date ? _fechaLargaMx(ts) : '', producto: String(ventas[i][4]), cantidad: cant, monto: monto });
      }
      const lista = d.skus.map(k => por[k]);
      return {
        titulo: d.titulo,
        desde: inicio ? _fechaLargaMx(inicio) : '',
        productos: lista,
        totalUnidades: lista.reduce((a, x) => a + x.unidades, 0),
        totalMonto: _round2(lista.reduce((a, x) => a + x.monto, 0)),
        compras: compras
      };
    });
  } catch (e) {
    _log('ERROR', 'sistema', 'reporte cliente: ' + e);
    return [];
  }
}

// Corte actual de un producto: lo vendido que todavia no se cobra (ventas "Pendiente"), por persona.
// Cuando alguien paga y su cuenta llega a cero, sus compras salen solas de aqui. Solo lectura.
function apiProdCorte(u, p) {
  const sku = _texto(p.sku, 40).toUpperCase().trim();
  if (!sku) return { ok: false, error: 'Falta el producto.' };
  const ventas = _memoSS(CONFIG.HOJAS.VENTAS);
  const por = {};
  for (let i = 1; i < ventas.length; i++) {
    if (String(ventas[i][3]).toUpperCase().trim() !== sku) continue;
    if (String(ventas[i][9]) !== 'Pendiente') continue;
    const c = String(ventas[i][2]).toLowerCase().trim();
    if (!por[c]) por[c] = { correo: c, unidades: 0, monto: 0 };
    por[c].unidades += Number(ventas[i][5]) || 0;
    por[c].monto = _round2(por[c].monto + _round2(ventas[i][7]));
  }
  const personas = Object.keys(por).map(c => {
    const us = obtenerUsuario(c);
    return { correo: c, nombre: us ? us.nombre : c, unidades: por[c].unidades, monto: por[c].monto };
  }).sort((a, b) => b.unidades - a.unidades || b.monto - a.monto);
  return {
    ok: true, sku: sku, personas: personas,
    unidades: personas.reduce((a, x) => a + x.unidades, 0),
    monto: _round2(personas.reduce((a, x) => a + x.monto, 0))
  };
}

function apiComprar(u, p) {
  const items = p.items;
  if (!items || !Array.isArray(items) || items.length === 0) return { ok: false, error: 'Tu carrito está vacío.' };
  if (items.length > 30) return { ok: false, error: 'Demasiados productos en una sola compra.' };
  return _idempotente(p.reqId, () => registrarCompra(u.correo, items));
}

// El admin u operador anota lo que se llevo un cliente que no lo registro.
function apiVentaAdmin(u, p) {
  const correo = _texto(p.correo, 120).toLowerCase();
  const cli = correo ? obtenerUsuario(correo) : null;
  if (!cli || !cli.activo) return { ok: false, error: 'No encontré a esa persona o está desactivada.' };
  const items = p.items;
  if (!items || !Array.isArray(items) || items.length === 0) return { ok: false, error: 'Agrega al menos un producto.' };
  if (items.length > 30) return { ok: false, error: 'Demasiados productos en una sola venta.' };
  return _idempotente(p.reqId, () => {
    const r = registrarCompra(cli.correo, items);
    if (r && r.ok) _log('VENTA_ADMIN', u.correo, 'Venta anotada a ' + cli.correo);
    return r;
  });
}

function apiSugerir(u, p) {
  return guardarSugerencia(u.correo, _texto(p.tipo, 30), _texto(p.mensaje, 500), p.calificacion);
}

function apiReporteEnviar(u) {
  enviarReporteDiario();
  return { ok: true, mensaje: 'Reporte enviado a ' + CONFIG.ADMIN_EMAIL };
}


// ============================================================
// §5  PRODUCTOS (incluye busqueda y alertas)
// ============================================================

// El costo (lo que te cuesta a ti) nunca sale en el catalogo publico.
// Lo que ve el cliente: solo lo que hay en existencia y sin el costo.
function _publicos(lista) { return lista.filter(p => p.stock > 0).map(_sinCosto); }
function _sinCosto(p) { const c = Object.assign({}, p); delete c.costo; return c; }

function listarProductos() {
  const data = _memoSS(CONFIG.HOJAS.PRODUCTOS);
  if (data.length < 2) return [];
  const productos = [];
  for (let i = 1; i < data.length; i++) {
    const r = data[i];
    if (!r[0]) continue;
    const activo = (r[9] === true || r[9] === 'TRUE' || r[9] === 'true');
    if (!activo) continue;
    productos.push({
      sku:          String(r[0]),
      nombre:       String(r[1]),
      categoria:    String(r[2] || ''),
      costo:        _round2(r[3]),
      precio:       _round2(r[4]),
      stock:        Number(r[5]) || 0,
      stockMinimo:  Number(r[6]) || 0,
      codigoBarras: String(r[7] || ''),
      imagenUrl:    String(r[8] || ''),
      disponible:   (Number(r[5]) || 0) > 0
    });
  }
  return productos;
}

function obtenerProducto(sku) {
  const data = _memoSS(CONFIG.HOJAS.PRODUCTOS);
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(sku)) {
      return {
        fila:         i + 1,
        sku:          String(data[i][0]),
        nombre:       String(data[i][1]),
        categoria:    String(data[i][2] || ''),
        costo:        _round2(data[i][3]),
        precio:       _round2(data[i][4]),
        stock:        Number(data[i][5]) || 0,
        stockMinimo:  Number(data[i][6]) || 0,
        codigoBarras: String(data[i][7] || ''),
        imagenUrl:    String(data[i][8] || ''),
        activo:       (data[i][9] === true || data[i][9] === 'TRUE' || data[i][9] === 'true')
      };
    }
  }
  return null;
}

function productosStockBajo() {
  const productos = listarProductos();
  return productos.filter(p => p.stock <= p.stockMinimo);
}

function menuStockBajo() {
  const ui = SpreadsheetApp.getUi();
  const bajos = productosStockBajo();
  if (bajos.length === 0) {
    ui.alert('✅ Todos los productos tienen stock arriba del minimo.');
    return;
  }
  let msg = '🚨 Productos con stock bajo:\n\n';
  bajos.forEach(p => {
    msg += '• ' + p.nombre + ' — ' + p.stock + ' uds (min: ' + p.stockMinimo + ')\n';
  });
  ui.alert(msg);
}


// ============================================================
// §6  USUARIOS (whitelist, deuda, cortes)
// ============================================================

function obtenerUsuario(correo) {
  const data = _memoSS(CONFIG.HOJAS.USUARIOS);
  const c = String(correo).toLowerCase().trim();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).toLowerCase().trim() === c) {
      return {
        fila:           i + 1,
        correo:         String(data[i][0]),
        nombre:         String(data[i][1]),
        deudaAcumulada: _round2(data[i][2]),
        limiteCredito:  _round2(data[i][3]),
        ultimoCorte:    data[i][4],
        activo:         (data[i][5] === true || data[i][5] === 'TRUE' || data[i][5] === 'true'),
        fechaAlta:      data[i][6],
        rol:            _normRol(data[i][7]),
        pinHash:        String(data[i][8] || ''),
        debeCambiarPin: (data[i][9] === true || data[i][9] === 'TRUE' || data[i][9] === 'true')
      };
    }
  }
  return null;
}

function listarUsuarios() {
  const data = _memoSS(CONFIG.HOJAS.USUARIOS);
  const usuarios = [];
  for (let i = 1; i < data.length; i++) {
    if (!data[i][0]) continue;
    usuarios.push({
      correo: String(data[i][0]),
      nombre: String(data[i][1]),
      deuda:  _round2(data[i][2]),
      limite: _round2(data[i][3]),
      activo: (data[i][5] === true || data[i][5] === 'TRUE' || data[i][5] === 'true'),
      rol:    _normRol(data[i][7])
    });
  }
  return usuarios;
}

function actualizarDeuda(correo, monto) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const s  = ss.getSheetByName(CONFIG.HOJAS.USUARIOS);
  const data = s.getDataRange().getValues();
  const c = String(correo).toLowerCase().trim();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).toLowerCase().trim() === c) {
      const deudaActual = Number(data[i][2]) || 0;
      const nueva = _round2(deudaActual + monto);
      s.getRange(i + 1, 3).setValue(nueva);
      return nueva;
    }
  }
  return null;
}

function agregarUsuario(correo, nombre, limite) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const s  = ss.getSheetByName(CONFIG.HOJAS.USUARIOS);
  if (obtenerUsuario(correo)) return { ok: false, error: 'Usuario ya existe' };
  s.appendRow([
    String(correo).toLowerCase().trim(),
    nombre || '',
    0,
    Number(limite) || CONFIG.LIMITE_CREDITO_DEFAULT,
    new Date(),
    true,
    new Date(),
    'cliente',
    '',
    true
  ]);
  _log('USER_ADD', CONFIG.ADMIN_EMAIL, 'Usuario agregado: ' + correo);
  _invalidarCache();
  return { ok: true, pinTemporal: _asignarPinTemporal(correo) };
}

function _marcarVentasConCorte(correo, idCorte) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const s  = ss.getSheetByName(CONFIG.HOJAS.VENTAS);
  const data = s.getDataRange().getValues();
  const c = String(correo).toLowerCase().trim();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][2]).toLowerCase().trim() === c && !data[i][8]) {
      s.getRange(i + 1, 9).setValue(idCorte);
    }
  }
}

function menuAgregarUsuario() {
  const ui = SpreadsheetApp.getUi();
  const r1 = ui.prompt('Agregar usuario (1/3)', 'Correo (Gmail):', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  const correo = r1.getResponseText().trim();
  if (!correo) { ui.alert('❌ Correo vacío'); return; }

  const r2 = ui.prompt('Agregar usuario (2/3)', 'Nombre:', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  const nombre = r2.getResponseText().trim();

  const r3 = ui.prompt('Agregar usuario (3/3)',
    'Limite de credito en MXN (default ' + CONFIG.LIMITE_CREDITO_DEFAULT + '):',
    ui.ButtonSet.OK_CANCEL);
  if (r3.getSelectedButton() !== ui.Button.OK) return;
  const limite = parseFloat(r3.getResponseText()) || CONFIG.LIMITE_CREDITO_DEFAULT;

  const res = agregarUsuario(correo, nombre, limite);
  ui.alert(res.ok
    ? '✅ Usuario agregado:\n' + correo + '\nLimite: ' + _money(limite) + '\n\nPIN temporal: ' + res.pinTemporal + '\n(Dáselo en persona; lo cambia al entrar.)'
    : '❌ ' + res.error);
}

function menuDesactivarUsuario() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Desactivar usuario', 'Correo a desactivar:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const correo = r.getResponseText().trim().toLowerCase();

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const s  = ss.getSheetByName(CONFIG.HOJAS.USUARIOS);
  const data = s.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).toLowerCase().trim() === correo) {
      s.getRange(i + 1, 6).setValue(false);
      ui.alert('✅ ' + correo + ' desactivado');
      _invalidarCache();
      return;
    }
  }
  ui.alert('❌ No se encontro: ' + correo);
}

function menuLiquidarDeuda() {
  const ui = SpreadsheetApp.getUi();
  const r1 = ui.prompt('Liquidar deuda (1/2)', 'Correo del usuario:', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  const correo = r1.getResponseText().trim();
  const u = obtenerUsuario(correo);
  if (!u) { ui.alert('❌ Usuario no encontrado'); return; }

  const conf = ui.alert(
    'Liquidar deuda',
    u.nombre + '\nDeuda actual: ' + _money(u.deudaAcumulada) + '\n\n¿Confirmas que pagó completo?',
    ui.ButtonSet.YES_NO
  );
  if (conf !== ui.Button.YES) return;

  const r2 = ui.prompt('Liquidar deuda (2/2)', 'Metodo (efectivo / transferencia / otro):', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  const metodo = r2.getResponseText().trim() || 'efectivo';

  const res = liquidarDeuda(correo, metodo, '');
  ui.alert(res.ok
    ? '✅ Liquidado ' + _money(res.deudaLiquidada)
    : '❌ ' + res.error);
}

function menuGenerarCorte() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.alert(
    'Generar corte quincenal',
    'Esto crea un corte con todos los usuarios que tengan deuda > 0.\n\n' +
    'Las ventas pendientes se asocian al corte (para auditoría).\n' +
    'La deuda del usuario NO se borra automáticamente: cada pago se procesa con\n' +
    '"💸 Liquidar deuda de usuario" cuando confirmes el cobro.\n\n' +
    '¿Continuar?',
    ui.ButtonSet.YES_NO
  );
  if (r !== ui.Button.YES) return;
  const res = generarCorte();
  ui.alert('✅ Corte generado.\n\nUsuarios con deuda: ' + res.usuarios +
           '\nTotal del corte: ' + _money(res.total));
}


// ============================================================
// §7  VENTAS (registrarCompra con LockService + alerta post-compra)
// ============================================================

function registrarCompra(correo, items) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (e) {
    return { ok: false, error: 'Sistema ocupado, intenta de nuevo en un momento.', code: 'LOCK_TIMEOUT' };
  }

  try {
    _invalidarCache();

    const usuario = obtenerUsuario(correo);
    if (!usuario)        return { ok: false, error: 'Usuario no autorizado', code: 'NOT_WHITELISTED' };
    if (!usuario.activo) return { ok: false, error: 'Cuenta desactivada', code: 'INACTIVE' };

    const expandido = _expandirCombos(items);
    if (!expandido.ok) return { ok: false, error: expandido.error, code: 'COMBO' };
    items = expandido.items;
    const resumen = [];
    let total = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const sku = it.sku || it.SKU;
      const cantidad = Math.max(1, parseInt(it.cantidad || it.qty || 1, 10));
      const prod = obtenerProducto(sku);
      if (!prod)                  return { ok: false, error: 'Producto no existe: ' + sku, code: 'NO_SKU' };
      if (!prod.activo)           return { ok: false, error: 'Producto no disponible: ' + prod.nombre, code: 'INACTIVE_PRODUCT' };
      if (prod.stock < cantidad)  return { ok: false, error: 'Stock insuficiente de ' + prod.nombre + ' (quedan ' + prod.stock + ')', code: 'OUT_OF_STOCK' };
      const monto = it._monto != null ? _round2(it._monto) : _round2(prod.precio * cantidad);
      const precioU = it._monto != null ? _round2(monto / cantidad) : prod.precio;
      resumen.push({ sku: prod.sku, nombre: prod.nombre, precio: precioU, cantidad: cantidad, monto: monto });
      total += monto;
    }
    total = _round2(total);

    const nuevaDeuda = _round2(usuario.deudaAcumulada + total);
    if (nuevaDeuda > usuario.limiteCredito) {
      return {
        ok: false,
        code: 'OVER_LIMIT',
        error: 'Esta compra excede tu limite de credito (' + _money(usuario.limiteCredito) + ').\n' +
               'Deuda actual: ' + _money(usuario.deudaAcumulada) + '\n' +
               'Esta compra: ' + _money(total) + '\n\n' +
               'Liquida tu cuenta para poder seguir comprando.'
      };
    }

    // Registrar ventas + decrementar stock + detectar agotamientos
    const ss      = SpreadsheetApp.getActiveSpreadsheet();
    const sVentas = ss.getSheetByName(CONFIG.HOJAS.VENTAS);
    const ts      = new Date();
    const stamp   = ts.getTime();
    const filas   = [];
    const cambiosStock = [];
    for (let i = 0; i < resumen.length; i++) {
      const r = resumen[i];
      const idVenta = 'V' + stamp + '-' + i;
      filas.push([idVenta, ts, correo, r.sku, r.nombre, r.cantidad, r.precio, r.monto, '', 'Pendiente']);
      const change = _moverStock(r.sku, -r.cantidad, 'VENTA', { usuario: correo, notas: idVenta });
      if (change) cambiosStock.push(change);
    }
    escrAsegurarFilas_(sVentas, filas.length);
    sVentas.getRange(sVentas.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(filas);

    actualizarDeuda(correo, total);

    _log('COMPRA', correo, 'Compra registrada por ' + _money(total), JSON.stringify(resumen));
    _invalidarCache();

    // Aviso inmediato al admin si algun producto cruzo el umbral durante esta compra
    try {
      const cruzaron = cambiosStock.filter(c => c.antes > c.minimo && c.despues <= c.minimo);
      const agotados = cambiosStock.filter(c => c.despues === 0 && c.antes > 0);
      if (cruzaron.length > 0 || agotados.length > 0) {
        _avisarAdminAgotamiento(cruzaron, agotados);
      }
    } catch (e) {
      _log('STOCK_ALERT_ERROR', '', e.message);
    }

    return {
      ok: true,
      total:      total,
      items:      resumen,
      deudaNueva: nuevaDeuda,
      limite:     usuario.limiteCredito,
      mensaje:    'Compra registrada. Tu deuda quedó en ' + _money(nuevaDeuda) + '.'
    };

  } finally {
    lock.releaseLock();
  }
}

function _avisarAdminAgotamiento(cruzaron, agotados) {
  if (cruzaron.length === 0 && agotados.length === 0) return;
  let html = '<div style="font-family:system-ui,sans-serif;color:#1A1A1A">';
  html += '<h2 style="color:#E62027;margin:0 0 8px">🚨 Alerta de stock</h2>';
  html += '<div style="color:#6B7280;margin-bottom:20px">' + _fechaLargaMx() + ' CDMX</div>';

  if (agotados.length > 0) {
    html += '<h3 style="color:#E62027">Se agotaron:</h3><ul>';
    agotados.forEach(c => {
      html += '<li><strong>' + c.nombre + '</strong> — quedó en 0</li>';
    });
    html += '</ul>';
  }

  if (cruzaron.length > 0) {
    html += '<h3 style="color:#B45309">Cruzaron el minimo:</h3><ul>';
    cruzaron.forEach(c => {
      html += '<li><strong>' + c.nombre + '</strong> — ' + c.despues + ' uds (minimo ' + c.minimo + ')</li>';
    });
    html += '</ul>';
  }

  html += '<hr style="border:none;border-top:1px solid #E2E8F0;margin:20px 0">';
  html += '<p style="color:#94A3B8;font-size:11px">Aviso automatico de Tiendita v' + CONFIG.VERSION + '</p>';
  html += '</div>';

  MailApp.sendEmail({
    to:       CONFIG.ADMIN_EMAIL,
    subject:  '🚨 Tiendita — Reabasto necesario',
    htmlBody: html
  });
}

function historialUsuario(correo, limite) {
  const data = _memoSS(CONFIG.HOJAS.VENTAS);
  const ventas = [];
  const lim = limite || 50;
  const c = String(correo).toLowerCase().trim();
  for (let i = data.length - 1; i >= 1 && ventas.length < lim; i--) {
    if (String(data[i][2]).toLowerCase().trim() === c) {
      ventas.push({
        id:        String(data[i][0]),
        timestamp: data[i][1] instanceof Date ? data[i][1].toISOString() : String(data[i][1]),
        fechaMx:   data[i][1] instanceof Date ? _fechaLargaMx(data[i][1]) : '',
        sku:       String(data[i][3]),
        producto:  String(data[i][4]),
        cantidad:  Number(data[i][5]) || 0,
        precio:    _round2(data[i][6]),
        monto:     _round2(data[i][7]),
        idCorte:   String(data[i][8] || ''),
        estatus:   String(data[i][9] || '')
      });
    }
  }
  return ventas;
}


// ============================================================
// §8  REPORTES, ALERTAS, BOT, SUGERENCIAS, DASHBOARD
// ============================================================

function enviarReporteDiario() {
  try { _agotadosAuto(); } catch (e) { _log('ERROR', 'sistema', 'agotados: ' + e); }
  const hoy = new Date();
  const hoyIso = _fechaIsoMx(hoy);

  const data = _memoSS(CONFIG.HOJAS.VENTAS);
  const ventasHoy = [];
  let montoTotal = 0;
  let unidades   = 0;

  for (let i = 1; i < data.length; i++) {
    const ts = data[i][1];
    if (!(ts instanceof Date)) continue;
    if (_fechaIsoMx(ts) === hoyIso) {
      ventasHoy.push({
        correo:   String(data[i][2]),
        producto: String(data[i][4]),
        cantidad: Number(data[i][5]) || 0,
        monto:    Number(data[i][7]) || 0
      });
      montoTotal += Number(data[i][7]) || 0;
      unidades   += Number(data[i][5]) || 0;
    }
  }

  const porProducto = {};
  const porUsuario  = {};
  ventasHoy.forEach(v => {
    if (!porProducto[v.producto]) porProducto[v.producto] = { unidades: 0, monto: 0 };
    porProducto[v.producto].unidades += v.cantidad;
    porProducto[v.producto].monto    += v.monto;

    if (!porUsuario[v.correo]) porUsuario[v.correo] = { unidades: 0, monto: 0 };
    porUsuario[v.correo].unidades += v.cantidad;
    porUsuario[v.correo].monto    += v.monto;
  });

  const bajos = productosStockBajo();
  const usuarios = listarUsuarios();
  const deudaTotal = usuarios.reduce((s, u) => s + (u.deuda || 0), 0);

  const fecha = _fechaCortaMx(hoy);

  let html = '<div style="font-family:system-ui,-apple-system,sans-serif;max-width:640px;color:#1A1A1A">';
  html += '<h2 style="margin:0 0 4px;color:#E62027">🏪 Tiendita</h2>';
  html += '<div style="color:#6B7280;font-size:14px;margin-bottom:16px">Reporte del ' + fecha + ' (CDMX)</div>';

  html += '<div style="display:flex;gap:8px;margin:16px 0">';
  html += _tarjeta('Ventas hoy',  _money(montoTotal),       '#FFF1F4', '#6B0F2A');
  html += _tarjeta('Unidades',    String(unidades),         '#FFF1F4', '#6B0F2A');
  html += _tarjeta('Deuda total', _money(deudaTotal),       '#FEF3C7', '#92400E');
  html += '</div>';

  if (Object.keys(porProducto).length > 0) {
    html += '<h3 style="margin:20px 0 8px">Por producto</h3>';
    html += _tabla(['Producto','Uds','Monto'],
      Object.keys(porProducto).map(p => [p, String(porProducto[p].unidades), _money(porProducto[p].monto)]));
  } else {
    html += '<p style="color:#6B7280"><em>Sin ventas hoy.</em></p>';
  }

  if (Object.keys(porUsuario).length > 0) {
    html += '<h3 style="margin:20px 0 8px">Por usuario</h3>';
    html += _tabla(['Usuario','Uds','Monto'],
      Object.keys(porUsuario).map(u => [u, String(porUsuario[u].unidades), _money(porUsuario[u].monto)]));
  }

  if (bajos.length > 0) {
    html += '<h3 style="margin:20px 0 8px;color:#DC2626">🚨 Reabasto necesario</h3><ul style="padding-left:20px">';
    bajos.forEach(p => {
      html += '<li>' + p.nombre + ' — <strong>' + p.stock + ' uds</strong> (min: ' + p.stockMinimo + ')</li>';
    });
    html += '</ul>';
  }

  html += '<hr style="border:none;border-top:1px solid #E2E8F0;margin:20px 0">';
  html += '<p style="color:#94A3B8;font-size:11px">Tiendita v' + CONFIG.VERSION + ' · ' + _fechaLargaMx() + ' CDMX</p>';
  html += '</div>';

  MailApp.sendEmail({
    to:       CONFIG.ADMIN_EMAIL,
    subject:  '🏪 Tiendita ' + fecha + ' — ' + _money(montoTotal) + ' (' + unidades + ' uds)',
    htmlBody: html
  });

  _log('REPORTE_DIARIO', CONFIG.ADMIN_EMAIL, 'Reporte enviado',
       JSON.stringify({ monto: montoTotal, unidades: unidades }));
}

function enviarAlertaStockBajo() {
  const bajos = productosStockBajo();
  if (bajos.length === 0) {
    _log('ALERTA_STOCK', CONFIG.ADMIN_EMAIL, 'Sin productos criticos, no se envia mail');
    return;
  }
  const agotados = bajos.filter(p => p.stock === 0);
  const criticos = bajos.filter(p => p.stock > 0);

  let html = '<div style="font-family:system-ui,sans-serif;max-width:640px;color:#1A1A1A">';
  html += '<h2 style="color:#E62027;margin:0 0 4px">📦 Hora de reabastecer</h2>';
  html += '<div style="color:#6B7280;font-size:14px;margin-bottom:16px">' + _fechaCortaMx() + '</div>';

  if (agotados.length > 0) {
    html += '<h3 style="color:#E62027;margin:20px 0 8px">😔 Agotados (' + agotados.length + ')</h3>';
    html += _tabla(['Producto','Costo c/u','Total a comprar (sugerido)'],
      agotados.map(p => [p.nombre, _money(p.costo), _money(p.costo * (p.stockMinimo * 4))]));
  }

  if (criticos.length > 0) {
    html += '<h3 style="color:#B45309;margin:20px 0 8px">⚠️ En riesgo (' + criticos.length + ')</h3>';
    html += _tabla(['Producto','Quedan','Minimo','Costo c/u'],
      criticos.map(p => [p.nombre, String(p.stock), String(p.stockMinimo), _money(p.costo)]));
  }

  html += '<hr style="border:none;border-top:1px solid #E2E8F0;margin:20px 0">';
  html += '<p style="color:#94A3B8;font-size:11px">Aviso automatico de Tiendita v' + CONFIG.VERSION + '</p>';
  html += '</div>';

  MailApp.sendEmail({
    to:       CONFIG.ADMIN_EMAIL,
    subject:  '📦 Tiendita — Reabasto sugerido (' + bajos.length + ' productos)',
    htmlBody: html
  });

  _log('ALERTA_STOCK', CONFIG.ADMIN_EMAIL, 'Mail de reabasto enviado', JSON.stringify({ agotados: agotados.length, criticos: criticos.length }));
}

function _tarjeta(titulo, valor, bg, fg) {
  return '<div style="flex:1;background:' + bg + ';padding:12px;border-radius:8px">' +
           '<div style="font-size:11px;color:' + fg + ';opacity:0.7;text-transform:uppercase;letter-spacing:0.5px">' + titulo + '</div>' +
           '<div style="font-size:22px;font-weight:700;color:' + fg + ';margin-top:4px">' + valor + '</div>' +
         '</div>';
}

function _tabla(headers, filas) {
  let h = '<table style="width:100%;border-collapse:collapse;font-size:13px">';
  h += '<tr style="background:#1A1A1A;color:white">';
  headers.forEach((c, i) => {
    h += '<th style="padding:8px;text-align:' + (i === 0 ? 'left' : 'right') + '">' + c + '</th>';
  });
  h += '</tr>';
  filas.forEach((fila, i) => {
    h += '<tr style="background:' + (i % 2 ? '#FFF1F4' : 'white') + '">';
    fila.forEach((celda, j) => {
      h += '<td style="padding:6px 8px;text-align:' + (j === 0 ? 'left' : 'right') + '">' + celda + '</td>';
    });
    h += '</tr>';
  });
  return h + '</table>';
}

function instalarTriggersAuto() {
  quitarTriggers();
  // Reporte diario a las 20:00 CDMX
  ScriptApp.newTrigger('enviarReporteDiario')
    .timeBased()
    .everyDays(1)
    .atHour(CONFIG.HORA_REPORTE_DIARIO)
    .inTimezone(CONFIG.TZ)
    .create();
  // Alerta de stock a las 8:00 CDMX
  ScriptApp.newTrigger('enviarAlertaStockBajo')
    .timeBased()
    .everyDays(1)
    .atHour(CONFIG.HORA_ALERTA_STOCK)
    .inTimezone(CONFIG.TZ)
    .create();
  SpreadsheetApp.getUi().alert(
    '✅ Triggers automaticos instalados:\n\n' +
    '• Alerta de stock — diaria a las ' + CONFIG.HORA_ALERTA_STOCK + ':00 CDMX\n' +
    '• Reporte de ventas — diario a las ' + CONFIG.HORA_REPORTE_DIARIO + ':00 CDMX\n\n' +
    'Adicional: cada vez que una compra deje algo en cero o por debajo del minimo, te llega un mail inmediato.'
  );
}

function quitarTriggers() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
}

/**
 * ============================================================
 * BOT — Reconocimiento de intenciones con tolerancia a typos
 * ============================================================
 *
 * Pipeline:
 *  1. _normalizar(query)  → quita acentos, signos de puntuacion (¿?¡!), colapsa espacios.
 *  2. Se evaluan las intenciones en orden de especificidad (deuda → limite → stock → precio → ayuda).
 *  3. _contieneKeyword() divide la query en palabras y compara cada palabra contra los keywords
 *     usando Damerau-Levenshtein con umbral por longitud — tolera typos y transposiciones.
 *  4. Para extraer el producto, _quitarKeywords() remueve las palabras-funcion (tambien con typo)
 *     y deja solo lo "limpio" para buscar en el catalogo.
 *
 * Articulos y palabras vacias se incluyen en KW_PRECIO/KW_STOCK para que tambien se eliminen
 * al extraer el producto ("la coca", "el maruchan" → "coca", "maruchan").
 */

// Keywords por intencion. El orden de evaluacion importa: las mas especificas primero.
const _BOT_KW_DEUDA  = ['debo', 'deuda', 'cuenta', 'saldo', 'adeudo', 'adeudar', 'deber'];
const _BOT_KW_LIMITE = ['limite', 'puedo', 'disponible', 'alcanza', 'resta', 'queda'];
const _BOT_KW_STOCK  = ['hay', 'stock', 'tienes', 'tiene', 'quedan', 'sirven', 'venden', 'inventario'];
const _BOT_KW_PRECIO = ['precio', 'cuesta', 'vale', 'cuanto', 'cuanta', 'cuantos', 'cuantas'];
const _BOT_KW_AYUDA  = ['ayuda', 'help', 'puedes', 'comandos', 'opciones', 'ayudame', 'auxilio'];

// Palabras "vacias" que se quitan al extraer el producto de la pregunta.
const _BOT_KW_VACIO  = ['de', 'del', 'la', 'las', 'el', 'los', 'un', 'una', 'unos', 'unas',
                        'me', 'te', 'se', 'mi', 'tu', 'aun', 'todavia', 'aqui', 'alli',
                        'por', 'para', 'que', 'cual', 'cuales', 'algun', 'alguna', 'algo'];

function procesarBot(correo, query) {
  const q = _normalizar(query);
  if (!q) return { ok: true, respuesta: 'Pregúntame "¿cuánto debo?" o "¿hay coca?".' };

  // Palabra exacta manda sobre la parecida: "cuanto" se parece a "cuenta" y "cuesta" a "resta", y mandaban
  // "cuanto cuesta X" y "cuanto me alcanza" a otra intencion. Si alguna intencion tiene palabra exacta, solo esa cuenta.
  const _intenciones = [['deuda', _BOT_KW_DEUDA], ['limite', _BOT_KW_LIMITE], ['stock', _BOT_KW_STOCK], ['precio', _BOT_KW_PRECIO], ['ayuda', _BOT_KW_AYUDA]];
  const _exacto = _intenciones.find(i => q.split(' ').some(w => i[1].indexOf(w) >= 0));
  const _es = (nombre, kws) => _exacto ? _exacto[0] === nombre : _contieneKeyword(q, kws);

  // INTENCION 1: deuda
  if (_es('deuda', _BOT_KW_DEUDA)) {
    if (!correo) return { ok: true, respuesta: 'Inicia sesión para ver tu deuda.' };
    const u = obtenerUsuario(correo);
    if (!u) return { ok: true, respuesta: 'No te encuentro en el sistema.' };
    if (u.deudaAcumulada === 0) return { ok: true, respuesta: 'Tu cuenta está en ceros. ✨' };
    return { ok: true, respuesta: 'Tu deuda actual es de ' + _money(u.deudaAcumulada) + ' MXN. Límite: ' + _money(u.limiteCredito) + '.' };
  }

  // INTENCION 2: limite / saldo disponible
  if (_es('limite', _BOT_KW_LIMITE)) {
    if (!correo) return { ok: true, respuesta: 'Inicia sesión primero.' };
    const u = obtenerUsuario(correo);
    if (!u) return { ok: true, respuesta: 'No te encuentro en el sistema.' };
    const disp = Math.max(0, _round2(u.limiteCredito - u.deudaAcumulada));
    return { ok: true, respuesta: 'Tienes ' + _money(disp) + ' MXN disponibles antes de tu límite.' };
  }

  // INTENCION 3: stock de un producto
  if (_es('stock', _BOT_KW_STOCK)) {
    const palabra = _quitarKeywords(q, _BOT_KW_STOCK.concat(_BOT_KW_VACIO));
    if (palabra.length < 2) return { ok: true, respuesta: '¿De qué producto preguntas?' };
    return _buscarYResponder(palabra, 'stock');
  }

  // INTENCION 4: precio de un producto
  if (_es('precio', _BOT_KW_PRECIO)) {
    const palabra = _quitarKeywords(q, _BOT_KW_PRECIO.concat(_BOT_KW_VACIO));
    if (palabra.length < 2) return { ok: true, respuesta: '¿De qué producto preguntas el precio?' };
    return _buscarYResponder(palabra, 'precio');
  }

  // INTENCION 5: ayuda
  if (_es('ayuda', _BOT_KW_AYUDA)) {
    return { ok: true, respuesta:
      'Puedo responderte:\n' +
      '• "¿cuánto debo?" — tu deuda actual\n' +
      '• "¿cuánto me alcanza?" — saldo disponible\n' +
      '• "¿hay coca?" — stock de un producto\n' +
      '• "¿cuánto cuesta la sopa?" — precio'
    };
  }

  return { ok: true, respuesta: 'No entendí. Escribe "ayuda" para ver lo que puedo responder.' };
}

/**
 * Busca productos por nombre con tolerancia a typos.
 *  1. Substring directo (rapido, atrapa la mayoria).
 *  2. Si no hay match, intenta palabra-por-palabra con _palabraSimilar (Damerau-Levenshtein).
 */
function _buscarYResponder(palabra, modo) {
  const productos = listarProductos();
  const palabraNorm = _normalizar(palabra);
  if (!palabraNorm) {
    return { ok: true, respuesta: '¿De qué producto preguntas?' };
  }

  // Capa 1: substring exacto (incluye categoria)
  let match = productos.filter(p =>
    _normalizar(p.nombre).includes(palabraNorm) ||
    _normalizar(p.categoria).includes(palabraNorm)
  );

  // Capa 2: fuzzy palabra-por-palabra si no hubo match
  if (match.length === 0) {
    const tokensQ = palabraNorm.split(' ').filter(t => t.length > 0);
    match = productos.filter(p => {
      const tokensProducto = (_normalizar(p.nombre) + ' ' + _normalizar(p.categoria))
        .split(' ').filter(t => t.length > 0);
      for (let i = 0; i < tokensQ.length; i++) {
        for (let j = 0; j < tokensProducto.length; j++) {
          if (_palabraSimilar(tokensQ[i], tokensProducto[j])) return true;
        }
      }
      return false;
    });
  }

  if (match.length === 0) {
    return { ok: true, respuesta: 'No encontré "' + palabra + '" en el catálogo.' };
  }

  if (match.length === 1) {
    const p = match[0];
    if (modo === 'stock') {
      if (p.stock === 0) return { ok: true, respuesta: 'Se acabó el ' + p.nombre + '. Pronto llega más 💕' };
      return { ok: true, respuesta: 'Quedan ' + p.stock + ' uds de ' + p.nombre + ' a ' + _money(p.precio) + '.' };
    }
    return { ok: true, respuesta: p.nombre + ' cuesta ' + _money(p.precio) + '.' };
  }

  let resp = 'Encontré varios:\n';
  match.slice(0, 5).forEach(p => {
    if (modo === 'stock') {
      resp += '• ' + p.nombre + ' — ' + (p.stock > 0 ? p.stock + ' uds a ' + _money(p.precio) : 'agotado') + '\n';
    } else {
      resp += '• ' + p.nombre + ' — ' + _money(p.precio) + '\n';
    }
  });
  return { ok: true, respuesta: resp };
}

function guardarSugerencia(correo, tipo, mensaje, calificacion) {
  if (!mensaje || String(mensaje).trim().length < 3) {
    return { ok: false, error: 'El mensaje es muy corto', code: 'SHORT' };
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const s  = ss.getSheetByName(CONFIG.HOJAS.SUGERENCIAS);
  s.appendRow([
    new Date(),
    String(correo || 'anonimo').toLowerCase(),
    String(tipo || 'sugerencia'),
    String(mensaje).trim(),
    Number(calificacion) || '',
    'Nueva'
  ]);
  _log('SUGERENCIA', correo, String(tipo) + ': ' + String(mensaje).substring(0, 100));
  return { ok: true, mensaje: '¡Gracias! Tu mensaje fue registrado.' };
}

function menuDashboard() {
  const usuarios  = listarUsuarios();
  const productos = listarProductos();
  const deudaTotal = usuarios.reduce((s, u) => s + (u.deuda || 0), 0);
  const valorInv   = productos.reduce((s, p) => s + (p.costo  * p.stock), 0);
  const valorVta   = productos.reduce((s, p) => s + (p.precio * p.stock), 0);

  const data = _memoSS(CONFIG.HOJAS.VENTAS);
  let ingresosTot = 0;
  let unidadesTot = 0;
  for (let i = 1; i < data.length; i++) {
    ingresosTot += Number(data[i][7]) || 0;
    unidadesTot += Number(data[i][5]) || 0;
  }
  const margen = valorVta - valorInv;
  const margenPct = valorInv > 0 ? ((margen / valorInv) * 100).toFixed(1) : '0';

  SpreadsheetApp.getUi().alert(
    '📊 DASHBOARD TIENDITA  · ' + _fechaLargaMx() + '\n\n' +
    '👥 Usuarios activos: ' + usuarios.filter(u => u.activo).length + ' / ' + usuarios.length + '\n' +
    '📦 Productos activos: ' + productos.length + '\n\n' +
    '💰 Ingresos historicos: ' + _money(ingresosTot) + '\n' +
    '📦 Unidades vendidas: '   + unidadesTot + '\n' +
    '⏳ Deuda por cobrar: '   + _money(deudaTotal) + '\n\n' +
    '🏷️ Inventario (a costo): '  + _money(valorInv) + '\n' +
    '💵 Inventario (a venta): '  + _money(valorVta) + '\n' +
    '📈 Margen potencial: '     + _money(margen) + ' (' + margenPct + '%)'
  );
}


// ============================================================
// §9  SEGURIDAD: PIN, sesiones firmadas, roles
// ============================================================
//  • El PIN se guarda con sal + SHA-256 (nunca en texto) en Usuarios!I.
//  • La sesion es un token firmado (HMAC) con vencimiento. No se guarda nada
//    en la hoja. Si cambia el PIN o se desactiva la cuenta, el token deja de servir.
//  • 5 intentos fallidos = 15 minutos de bloqueo por correo.

const SEG = {
  COL_PIN: 9,          // columna I de Usuarios (1-indexed)
  COL_DEBE_CAMBIAR: 10,// columna J
  MAX_INTENTOS: 5,
  BLOQUEO_SEG: 900,
  DIAS_CLIENTE: 30,
  DIAS_STAFF: 7
};

function _secreto() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty('TIENDITA_SECRETO');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('TIENDITA_SECRETO', s);
  }
  return s;
}

function _hex(bytes) {
  return bytes.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

function _hashPin(pin, sal) {
  return _hex(Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256, sal + ':' + pin + ':' + _secreto()));
}

function _crearPinGuardado(pin) {
  const sal = Utilities.getUuid().replace(/-/g, '').substring(0, 16);
  return sal + '$' + _hashPin(pin, sal);
}

function _compararSeguro(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function _pinCorrecto(usuario, pin) {
  const guardado = String(usuario.pinHash || '');
  const i = guardado.indexOf('$');
  if (i < 1) return false;
  return _compararSeguro(_hashPin(String(pin), guardado.substring(0, i)), guardado.substring(i + 1));
}

function _pinValido(pin) {
  return /^\d{4,8}$/.test(String(pin || ''));
}

function _pinAleatorio() {
  const hex = Utilities.getUuid().replace(/-/g, '');
  const n = parseInt(hex.substring(0, 10), 16) % 900000;
  return String(100000 + n);
}

function _normRol(r) {
  const x = String(r || '').toLowerCase().trim();
  if (x === 'admin' || x === 'administrador') return ROLES.ADMIN;
  if (x === 'operador') return ROLES.OPERADOR;
  return ROLES.CLIENTE;
}

function _usuarioPublico(u) {
  if (!u) return null;
  return {
    correo: u.correo,
    nombre: u.nombre,
    rol: u.rol,
    deuda: u.deudaAcumulada,
    limite: u.limiteCredito,
    disponible: _round2(Math.max(0, u.limiteCredito - u.deudaAcumulada)),
    // nombres de la tienda de siempre (la interfaz de los clientes los usa)
    deudaAcumulada: u.deudaAcumulada,
    limiteCredito: u.limiteCredito
  };
}

// ---------- tokens ----------

function _firmar(texto) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(texto, _secreto()));
}

function _crearToken(u) {
  const dias = u.rol === ROLES.CLIENTE ? SEG.DIAS_CLIENTE : SEG.DIAS_STAFF;
  const payload = Utilities.base64EncodeWebSafe(JSON.stringify({
    c: u.correo.toLowerCase(),
    e: Date.now() + dias * 86400000,
    p: String(u.pinHash || '').slice(-8)
  }));
  return payload + '.' + _firmar(payload);
}

function _usuarioDeToken(token) {
  try {
    if (!token) return null;
    const partes = String(token).split('.');
    if (partes.length !== 2) return null;
    if (!_compararSeguro(_firmar(partes[0]), partes[1])) return null;
    const datos = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(partes[0])).getDataAsString());
    if (!datos || !datos.c || Date.now() > Number(datos.e)) return null;
    const u = obtenerUsuario(datos.c);
    if (!u || !u.activo) return null;
    if (String(u.pinHash || '').slice(-8) !== String(datos.p)) return null;
    return u;
  } catch (e) {
    return null;
  }
}

// ---------- login y PIN ----------

function _fallos(correo) {
  return Number(CacheService.getScriptCache().get('fail:' + correo)) || 0;
}

function _sumarFallo(correo) {
  CacheService.getScriptCache().put('fail:' + correo, String(_fallos(correo) + 1), SEG.BLOQUEO_SEG);
}

function apiLogin(email, pin) {
  const correo = _texto(email, 120).toLowerCase();
  if (!correo) return { ok: false, error: 'Escribe tu correo.', code: 'MISSING' };
  if (_fallos(correo) >= SEG.MAX_INTENTOS) {
    return { ok: false, error: 'Demasiados intentos. Espera 15 minutos o pide un PIN nuevo al admin.', code: 'LOCKED' };
  }
  const u = obtenerUsuario(correo);
  // Modo tienda: todos entran solo con su correo, y desde la web cuentan como clientes.
  if (WEB_SOLO_TIENDA && correo === ADMIN_WEB) {
    if (!pin) return { ok: false, error: 'Escribe la contraseña.', code: 'NEEDS_PIN' };
    if (!u || !u.activo || u.rol !== ROLES.ADMIN || !u.pinHash || !_pinCorrecto(u, pin)) {
      _sumarFallo(correo);
      _log('LOGIN_FALLO', correo, 'Intento fallido (admin web)');
      return { ok: false, error: 'Correo o contraseña incorrectos.', code: 'BAD_LOGIN' };
    }
    CacheService.getScriptCache().remove('fail:' + correo);
    _log('LOGIN', correo, 'Inicio de sesion (admin web)');
    return { ok: true, token: _crearToken(u), usuario: _usuarioPublico(u), permisos: _permisosDe(u.rol), debeCambiarPin: false };
  }
  if (WEB_SOLO_TIENDA) {
    if (!u || !u.activo) {
      return { ok: false, error: 'Ese correo no está registrado o está desactivado. Pídele a Samantha que te dé de alta.', code: 'BAD_LOGIN' };
    }
    const comoCliente = Object.assign({}, u, { rol: ROLES.CLIENTE });
    _log('LOGIN', correo, 'Inicio de sesion (web, solo correo)');
    return { ok: true, token: _crearToken(u), usuario: _usuarioPublico(comoCliente), permisos: _permisosDe(ROLES.CLIENTE), debeCambiarPin: false };
  }
  // Clientes: entran solo con su correo (sin PIN).
  if (u && u.activo && u.rol === ROLES.CLIENTE) {
    _log('LOGIN', correo, 'Inicio de sesion (cliente)');
    return { ok: true, token: _crearToken(u), usuario: _usuarioPublico(u), permisos: _permisosDe(u.rol), debeCambiarPin: false };
  }
  // Admin y operador (y correos que no existen, para no revelar quien es quien): piden PIN.
  if (!pin) return { ok: false, error: 'Escribe tu PIN.', code: 'NEEDS_PIN' };
  const generico = 'Correo o PIN incorrectos. Si es tu primera vez, pide tu PIN al admin.';
  if (!u || !u.activo || !u.pinHash || !_pinCorrecto(u, pin)) {
    _sumarFallo(correo);
    _log('LOGIN_FALLO', correo, 'Intento fallido');
    return { ok: false, error: generico, code: 'BAD_LOGIN' };
  }
  CacheService.getScriptCache().remove('fail:' + correo);
  _log('LOGIN', correo, 'Inicio de sesion');
  return {
    ok: true,
    token: _crearToken(u),
    usuario: _usuarioPublico(u),
    permisos: _permisosDe(u.rol),
    debeCambiarPin: u.debeCambiarPin
  };
}

function apiCambiarPin(u, p) {
  const actual = String(p.actual || '');
  const nuevo = String(p.nuevo || '');
  if (!_pinValido(nuevo)) return { ok: false, error: 'El PIN nuevo debe tener entre 4 y 8 números.' };
  if (nuevo === actual) return { ok: false, error: 'El PIN nuevo debe ser distinto al actual.' };
  if (/^(\d)\1+$/.test(nuevo) || '0123456789'.indexOf(nuevo) >= 0 || '9876543210'.indexOf(nuevo) >= 0) {
    return { ok: false, error: 'Ese PIN es muy fácil de adivinar. Elige otro.' };
  }
  return _conCandado(() => {
    const fresco = obtenerUsuario(u.correo);
    if (!_pinCorrecto(fresco, actual)) return { ok: false, error: 'El PIN actual no es correcto.' };
    const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.HOJAS.USUARIOS);
    s.getRange(fresco.fila, SEG.COL_PIN).setValue(_crearPinGuardado(nuevo));
    s.getRange(fresco.fila, SEG.COL_DEBE_CAMBIAR).setValue(false);
    _log('PIN_CAMBIO', u.correo, 'PIN cambiado por el usuario');
    _invalidarCache();
    const nuevoU = obtenerUsuario(u.correo);
    return { ok: true, token: _crearToken(nuevoU), mensaje: 'Listo, tu PIN nuevo ya funciona.' };
  });
}

// Pone un PIN temporal. Devuelve el PIN en claro UNA sola vez para que el admin lo entregue.
function _asignarPinTemporal(correo) {
  const u = obtenerUsuario(correo);
  if (!u) throw new Error('Usuario no encontrado.');
  const pin = _pinAleatorio();
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.HOJAS.USUARIOS);
  s.getRange(u.fila, SEG.COL_PIN).setValue(_crearPinGuardado(pin));
  s.getRange(u.fila, SEG.COL_DEBE_CAMBIAR).setValue(true);
  CacheService.getScriptCache().remove('fail:' + String(correo).toLowerCase());
  _invalidarCache();
  return pin;
}


// ============================================================
// §10  INVENTARIO: libro de movimientos
// ============================================================
//  Cada cambio de stock deja una fila en la hoja Movimientos:
//  ENTRADA (compras al proveedor), VENTA, AJUSTE (merma, regalo, correccion),
//  CONTEO (conteo fisico) e INICIAL (stock al activar el sistema).
//  El stock de Productos solo cambia a traves de _moverStock, asi siempre cuadra.

const MOV_HEADERS = ['ID', 'Fecha', 'SKU', 'Producto', 'Tipo', 'Cantidad',
                     'Costo_Unit', 'Proveedor', 'Usuario', 'Notas', 'Stock_Despues'];

function _asegurarHoja(nombre, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(nombre);
  if (!s) {
    s = ss.insertSheet(nombre);
    s.getRange(1, 1, 1, headers.length).setValues([headers]);
    _formatoEncabezado(s, headers.length);
    s.setFrozenRows(1);
  }
  return s;
}

// Cambia el stock de un producto y deja el movimiento. Llamar SIEMPRE dentro de _conCandado
// (o del candado de registrarCompra).
function _moverStock(sku, delta, tipo, extra) {
  extra = extra || {};
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const s = ss.getSheetByName(CONFIG.HOJAS.PRODUCTOS);
  const data = s.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) !== String(sku)) continue;

    const antes = Number(data[i][5]) || 0;
    let despues = antes + Number(delta);
    if (despues < 0) {
      if (tipo === 'VENTA') despues = 0;
      else throw new Error('El stock de ' + data[i][1] + ' no puede quedar negativo (hay ' + antes + ').');
    }
    s.getRange(i + 1, 6).setValue(despues);

    let costoUnit = '';
    if (tipo === 'ENTRADA' && extra.costoUnit != null && delta > 0) {
      costoUnit = _round2(extra.costoUnit);
      const costoActual = Number(data[i][3]) || 0;
      const nuevoCosto = antes > 0
        ? _round2((antes * costoActual + delta * costoUnit) / (antes + delta))
        : costoUnit;
      s.getRange(i + 1, 4).setValue(nuevoCosto);
    }

    const sMov = _asegurarHoja(CONFIG.HOJAS.MOVIMIENTOS, MOV_HEADERS);
    sMov.appendRow([
      _generarId('M'), new Date(), String(sku), String(data[i][1]), tipo, Number(delta),
      costoUnit, _seguroCelda(extra.proveedor || ''), _seguroCelda(extra.usuario || ''),
      _seguroCelda(extra.notas || ''), despues
    ]);
    return { sku: String(sku), nombre: String(data[i][1]), antes: antes, despues: despues,
             minimo: Number(data[i][6]) || 0 };
  }
  throw new Error('Producto no existe: ' + sku);
}

// Unidades vendidas por SKU en los ultimos N dias.
function _vendidoPorSku(dias) {
  const data = _memoSS(CONFIG.HOJAS.VENTAS);
  const desde = Date.now() - dias * 86400000;
  const mapa = {};
  for (let i = 1; i < data.length; i++) {
    const ts = data[i][1];
    if (!(ts instanceof Date) || ts.getTime() < desde) continue;
    const sku = String(data[i][3]);
    mapa[sku] = (mapa[sku] || 0) + (Number(data[i][5]) || 0);
  }
  return mapa;
}

function _todosLosProductos() {
  const data = _memoSS(CONFIG.HOJAS.PRODUCTOS);
  const vend = _vendidoPorSku(30);
  const lista = [];
  for (let i = 1; i < data.length; i++) {
    const r = data[i];
    if (!r[0]) continue;
    lista.push({
      sku: String(r[0]), nombre: String(r[1]), categoria: String(r[2] || ''),
      costo: _round2(r[3]), precio: _round2(r[4]),
      stock: Number(r[5]) || 0, stockMinimo: Number(r[6]) || 0,
      codigoBarras: String(r[7] || ''), imagenUrl: String(r[8] || ''),
      activo: (r[9] === true || r[9] === 'TRUE' || r[9] === 'true'),
      vendido30: vend[String(r[0])] || 0
    });
  }
  return lista;
}

function apiInvLista() {
  return { ok: true, productos: _todosLosProductos() };
}

// Registrar lo que compraste al proveedor. lineas: [{sku, piezas, costoUnit | costoTotal}]
function apiInvEntrada(u, p) {
  const lineas = p.lineas;
  if (!Array.isArray(lineas) || lineas.length === 0) return { ok: false, error: 'Agrega al menos un producto.' };
  if (lineas.length > 60) return { ok: false, error: 'Demasiadas líneas en una sola entrada.' };
  const proveedor = _texto(p.proveedor, 60);
  const notas = _texto(p.notas, 150);

  return _idempotente(p.reqId, () => {
    // validar todo antes de tocar la hoja
    const limpias = lineas.map((l, i) => {
      const n = 'Línea ' + (i + 1);
      const piezas = _entero(l.piezas, 1, 10000, n + ': piezas');
      let costoUnit;
      if (l.costoTotal != null && l.costoTotal !== '') costoUnit = _decimal(Number(l.costoTotal) / piezas, 0, 10000, n + ': costo');
      else costoUnit = _decimal(l.costoUnit, 0, 10000, n + ': costo por pieza');
      if (!obtenerProducto(String(l.sku))) throw new Error(n + ': el producto ' + l.sku + ' no existe.');
      return { sku: String(l.sku), piezas: piezas, costoUnit: costoUnit };
    });

    return _conCandado(() => {
      let totalPiezas = 0, totalCosto = 0;
      const resumen = limpias.map(l => {
        const r = _moverStock(l.sku, l.piezas, 'ENTRADA',
          { costoUnit: l.costoUnit, proveedor: proveedor, usuario: u.correo, notas: notas });
        totalPiezas += l.piezas;
        totalCosto += l.piezas * l.costoUnit;
        return { sku: l.sku, nombre: r.nombre, piezas: l.piezas, antes: r.antes, despues: r.despues };
      });
      _log('ENTRADA', u.correo, 'Entrada de ' + totalPiezas + ' piezas por ' + _money(totalCosto), proveedor);
      return { ok: true, lineas: resumen, totalPiezas: totalPiezas, totalCosto: _round2(totalCosto),
               mensaje: 'Entrada registrada: ' + totalPiezas + ' piezas.' };
    });
  });
}

// Merma, regalo, correccion. delta positivo suma, negativo resta.
function apiInvAjuste(u, p) {
  const delta = _entero(p.delta, -10000, 10000, 'La cantidad');
  if (delta === 0) return { ok: false, error: 'La cantidad no puede ser 0.' };
  const motivo = _texto(p.motivo, 120);
  if (motivo.length < 3) return { ok: false, error: 'Escribe el motivo del ajuste (por ejemplo: se caducó).' };
  return _idempotente(p.reqId, () => _conCandado(() => {
    const r = _moverStock(String(p.sku), delta, 'AJUSTE', { usuario: u.correo, notas: motivo });
    _log('AJUSTE', u.correo, r.nombre + ' ' + (delta > 0 ? '+' : '') + delta, motivo);
    return { ok: true, producto: r, mensaje: 'Ajuste guardado. Ahora hay ' + r.despues + '.' };
  }));
}

// Conteo fisico. conteos: [{sku, real}]. Solo registra las diferencias.
function apiInvConteo(u, p) {
  const conteos = p.conteos;
  if (!Array.isArray(conteos) || conteos.length === 0) return { ok: false, error: 'No hay conteos para guardar.' };
  if (conteos.length > 200) return { ok: false, error: 'Demasiados productos en un solo conteo.' };
  return _idempotente(p.reqId, () => {
    const limpios = conteos.map(c => ({
      sku: String(c.sku), real: _entero(c.real, 0, 100000, 'El conteo de ' + c.sku)
    }));
    return _conCandado(() => {
      const diferencias = [];
      limpios.forEach(c => {
        const prod = obtenerProducto(c.sku);
        if (!prod) throw new Error('Producto no existe: ' + c.sku);
        const diff = c.real - prod.stock;
        if (diff !== 0) {
          _moverStock(c.sku, diff, 'CONTEO', { usuario: u.correo, notas: 'Conteo físico (había ' + prod.stock + ')' });
          diferencias.push({ sku: c.sku, nombre: prod.nombre, antes: prod.stock, real: c.real, diff: diff });
        }
      });
      _log('CONTEO', u.correo, 'Conteo físico: ' + diferencias.length + ' diferencias de ' + limpios.length);
      return { ok: true, revisados: limpios.length, diferencias: diferencias,
               mensaje: diferencias.length === 0 ? 'Todo coincide con el sistema.' :
                        'Conteo guardado. Se corrigieron ' + diferencias.length + ' productos.' };
    });
  });
}

function apiInvMovimientos(p) {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.HOJAS.MOVIMIENTOS);
  if (!s) return { ok: true, movimientos: [] };
  const data = s.getDataRange().getValues();
  const limite = Math.min(Number(p.limite) || 100, 300);
  const sku = p.sku ? String(p.sku) : '';
  const out = [];
  for (let i = data.length - 1; i >= 1 && out.length < limite; i--) {
    if (sku && String(data[i][2]) !== sku) continue;
    out.push({
      id: String(data[i][0]),
      fecha: data[i][1] instanceof Date ? _fechaLargaMx(data[i][1]) : String(data[i][1]),
      sku: String(data[i][2]), producto: String(data[i][3]), tipo: String(data[i][4]),
      cantidad: Number(data[i][5]) || 0, costoUnit: data[i][6] === '' ? null : _round2(data[i][6]),
      proveedor: String(data[i][7] || ''), usuario: String(data[i][8] || ''),
      notas: String(data[i][9] || ''), stockDespues: Number(data[i][10]) || 0
    });
  }
  return { ok: true, movimientos: out };
}

// Lista de compras sugerida: cubre ~2 semanas de venta, o el doble del minimo.
function apiInvCompras() {
  const productos = _todosLosProductos().filter(p => p.activo);
  const lista = [];
  productos.forEach(p => {
    const porSemana = p.vendido30 / 4.3;
    const objetivo = Math.max(p.stockMinimo * 2, Math.ceil(porSemana * 2));
    const falta = Math.max(0, objetivo - p.stock);
    const urgente = p.stock <= p.stockMinimo || (porSemana > 0 && p.stock < porSemana);
    if (falta > 0 && urgente) {
      lista.push({
        sku: p.sku, nombre: p.nombre, categoria: p.categoria, stock: p.stock, stockMinimo: p.stockMinimo,
        vendidoSemana: _round2(porSemana), sugerido: falta, costo: p.costo,
        costoEstimado: _round2(falta * p.costo),
        dias: porSemana > 0 ? Math.floor(p.stock / (porSemana / 7)) : null
      });
    }
  });
  lista.sort((a, b) => (a.dias == null ? 999 : a.dias) - (b.dias == null ? 999 : b.dias));
  return { ok: true, lista: lista, total: _round2(lista.reduce((s, x) => s + x.costoEstimado, 0)) };
}

// ---------- alta y edicion de productos ----------

function _skuNuevo(nombre) {
  const base = _normalizar(nombre).split(' ').filter(x => x.length > 0);
  const a = (base[0] || 'PRD').substring(0, 3).toUpperCase().padEnd(3, 'X');
  const b = (base[1] || 'GEN').substring(0, 3).toUpperCase().padEnd(3, 'X');
  let sku = a + '-' + b, n = 1;
  while (obtenerProducto(sku)) { n++; sku = a + '-' + b + n; }
  return sku;
}

function apiProdGuardar(u, p) {
  const nombre = _texto(p.nombre, 80);
  if (nombre.length < 2) return { ok: false, error: 'Escribe el nombre del producto.' };
  const precio = _decimal(p.precio, 0.5, 5000, 'El precio');
  const stockMinimo = _entero(p.stockMinimo == null ? 2 : p.stockMinimo, 0, 1000, 'El stock mínimo');
  const categoria = _texto(p.categoria, 30) || 'Otros';
  const codigo = _texto(p.codigoBarras, 40);
  let imagen = _texto(p.imagenUrl, 300);
  if (imagen && !/^https:\/\//i.test(imagen)) return { ok: false, error: 'La imagen debe ser un enlace que empiece con https://' };
  const activo = p.activo === true || p.activo === 'true';
  const stockInicial = (p.stockInicial == null || p.stockInicial === '') ? 0 : _entero(p.stockInicial, 0, 5000, 'El stock inicial');
  // Piezas existentes (solo al editar): cualquier numero entero desde 0. Queda como AJUSTE en Movimientos.
  const stockNuevo = (p.stock == null || p.stock === '') ? null : _entero(p.stock, 0, 100000, 'Las piezas existentes');
  const stockAntes = (p.stockAntes == null || p.stockAntes === '') ? null : _entero(p.stockAntes, 0, 100000, 'Las piezas que veías');

  return _idempotente(p.reqId, () => {
  const res = _conCandado(() => {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const s = ss.getSheetByName(CONFIG.HOJAS.PRODUCTOS);
    const existente = p.sku ? obtenerProducto(String(p.sku)) : null;

    // Un codigo de barras identifica a un solo producto: si ya lo tiene otro, no se guarda.
    if (codigo) {
      const limpio = c => String(c || '').replace(/\D/g, '').replace(/^0+/, '');
      const quiero = limpio(codigo);
      if (quiero) {
        const filas = s.getDataRange().getValues();
        for (let i = 1; i < filas.length; i++) {
          if (limpio(filas[i][7]) === quiero && String(filas[i][0]) !== String(existente ? existente.sku : '')) {
            return { ok: false, code: 'CODIGO_REPETIDO', error: 'Ese código de barras ya lo tiene "' + filas[i][1] + '".' };
          }
        }
      }
    }

    if (existente) {
      // Si cambiaron las piezas y mientras tanto hubo una venta o un ajuste, no se pisa: se pide revisar.
      if (stockNuevo != null && stockAntes != null && stockAntes !== existente.stock) {
        return { ok: false, code: 'STOCK_CAMBIO',
                 error: 'Las piezas cambiaron mientras editabas (ahora hay ' + existente.stock + '). Cierra y abre el producto otra vez.' };
      }
      const f = existente.fila;
      s.getRange(f, 2, 1, 3).setValues([[_seguroCelda(nombre), _seguroCelda(categoria),
        p.costo != null && p.costo !== '' ? _decimal(p.costo, 0, 5000, 'El costo') : existente.costo]]);
      s.getRange(f, 5).setValue(precio);
      s.getRange(f, 7).setValue(stockMinimo);
      s.getRange(f, 8, 1, 3).setValues([[_seguroCelda(codigo), imagen, activo]]);
      _log('PRODUCTO', u.correo, 'Editado: ' + existente.sku);
      let mensaje = 'Producto guardado.';
      let ajuste = null;
      if (stockNuevo != null && stockNuevo !== existente.stock) {
        // Ajuste de inventario (no es compra): la diferencia queda en Movimientos y el stock sigue cuadrando.
        ajuste = _moverStock(existente.sku, stockNuevo - existente.stock, 'AJUSTE',
          { usuario: u.correo, notas: 'Piezas existentes cambiadas al editar el producto (había ' + existente.stock + ')' });
        _log('AJUSTE', u.correo, ajuste.nombre + ' de ' + ajuste.antes + ' a ' + ajuste.despues, 'Editar producto');
        mensaje = 'Producto guardado. Piezas: ' + ajuste.antes + ' a ' + ajuste.despues + '.';
      }
      return { ok: true, sku: existente.sku, mensaje: mensaje, ajuste: ajuste };
    }

    const sku = _skuNuevo(nombre);
    const costo = p.costo != null && p.costo !== '' ? _decimal(p.costo, 0, 5000, 'El costo') : 0;
    s.appendRow([sku, _seguroCelda(nombre), _seguroCelda(categoria), costo, precio, 0, stockMinimo,
                 _seguroCelda(codigo), imagen, activo]);
    _log('PRODUCTO', u.correo, 'Creado: ' + sku + ' ' + nombre);
    return { ok: true, sku: sku, nuevo: true, costo: costo, mensaje: 'Producto creado.' };
  });
  // Producto nuevo con piezas: queda registrado como entrada (asi el inventario siempre cuadra).
  if (res.ok && res.nuevo) {
    if (stockInicial > 0) {
      const e = apiInvEntrada(u, { lineas: [{ sku: res.sku, piezas: stockInicial, costoUnit: res.costo || 0 }],
                                   proveedor: 'Stock inicial', notas: 'Producto nuevo', reqId: _generarId('PI') });
      res.mensaje = e.ok ? 'Producto creado con ' + stockInicial + ' piezas.' : 'Producto creado, pero no se pudo dar el stock: ' + e.error;
    } else {
      res.mensaje = 'Producto creado sin piezas. Registra una compra para darle stock.';
    }
  }
  return res;
  });
}


// ============================================================
// §11  COBROS: pagos, cortes y estado de cuenta
// ============================================================

const PAGOS_HEADERS = ['ID', 'Fecha', 'Correo', 'Monto', 'Metodo', 'Recibido_Por', 'Notas',
                       'Deuda_Antes', 'Deuda_Despues'];

function _pagosDe(correo, limite) {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.HOJAS.PAGOS);
  if (!s) return [];
  const data = s.getDataRange().getValues();
  const c = String(correo || '').toLowerCase();
  const out = [];
  for (let i = data.length - 1; i >= 1 && out.length < (limite || 30); i--) {
    if (c && String(data[i][2]).toLowerCase() !== c) continue;
    out.push({
      fecha: data[i][1] instanceof Date ? _fechaLargaMx(data[i][1]) : String(data[i][1]),
      correo: String(data[i][2]), monto: _round2(data[i][3]), metodo: String(data[i][4]),
      recibidoPor: String(data[i][5] || ''), notas: String(data[i][6] || ''),
      deudaDespues: _round2(data[i][8])
    });
  }
  return out;
}

// Registra un pago (total o parcial). Llamar dentro de _conCandado.
function _registrarPago(correo, monto, metodo, notas, quienCobra) {
  const u = obtenerUsuario(correo);
  if (!u) throw new Error('Usuario no encontrado.');
  monto = _round2(monto);
  if (monto <= 0) throw new Error('El monto debe ser mayor a 0.');
  if (monto > u.deudaAcumulada + 0.001) {
    throw new Error('El pago (' + _money(monto) + ') es mayor que la deuda (' + _money(u.deudaAcumulada) + ').');
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const despues = _round2(u.deudaAcumulada - monto);
  const sUsr = ss.getSheetByName(CONFIG.HOJAS.USUARIOS);
  sUsr.getRange(u.fila, 3).setValue(despues);
  if (despues === 0) sUsr.getRange(u.fila, 5).setValue(new Date());

  // Marcar ventas: si quedo en 0, todas pagadas; si no, las mas viejas hasta donde alcance.
  const sVen = ss.getSheetByName(CONFIG.HOJAS.VENTAS);
  const ventas = sVen.getDataRange().getValues();
  const c = String(correo).toLowerCase().trim();
  let resto = monto;
  for (let i = 1; i < ventas.length; i++) {
    if (String(ventas[i][2]).toLowerCase().trim() !== c) continue;
    if (String(ventas[i][9]) !== 'Pendiente') continue;
    const m = _round2(ventas[i][7]);
    if (despues === 0 || resto + 0.001 >= m) {
      sVen.getRange(i + 1, 10).setValue('Pagada');
      resto = _round2(resto - m);
    } else break;
  }

  if (despues === 0) {
    const sCor = ss.getSheetByName(CONFIG.HOJAS.CORTES);
    const cortes = sCor.getDataRange().getValues();
    for (let j = 1; j < cortes.length; j++) {
      if (String(cortes[j][3]).toLowerCase().trim() === c && !(cortes[j][5] === true || cortes[j][5] === 'TRUE')) {
        sCor.getRange(j + 1, 6, 1, 4).setValues([[true, new Date(), _seguroCelda(metodo), _seguroCelda(notas || '')]]);
      }
    }
  }

  const sPag = _asegurarHoja(CONFIG.HOJAS.PAGOS, PAGOS_HEADERS);
  sPag.appendRow([_generarId('P'), new Date(), c, monto, _seguroCelda(metodo), _seguroCelda(quienCobra),
                  _seguroCelda(notas || ''), u.deudaAcumulada, despues]);
  _log('PAGO', quienCobra, 'Pago de ' + _money(monto) + ' de ' + c, metodo);
  return { deudaAntes: u.deudaAcumulada, deudaDespues: despues, monto: monto };
}

// Se conserva para el menu de la hoja: liquida TODA la deuda.
function liquidarDeuda(correo, metodo, notas) {
  return _conCandado(() => {
    const u = obtenerUsuario(correo);
    if (!u) return { ok: false, error: 'Usuario no encontrado' };
    if (u.deudaAcumulada <= 0) return { ok: false, error: 'No tiene deuda pendiente.' };
    const r = _registrarPago(correo, u.deudaAcumulada, metodo || 'efectivo', notas || '', CONFIG.ADMIN_EMAIL);
    return { ok: true, deudaLiquidada: r.monto };
  });
}

function apiCobrosLista() {
  const usuarios = listarUsuarios();
  const ventas = _memoSS(CONFIG.HOJAS.VENTAS);
  const pend = {};
  for (let i = 1; i < ventas.length; i++) {
    if (String(ventas[i][9]) !== 'Pendiente') continue;
    const c = String(ventas[i][2]).toLowerCase();
    const ts = ventas[i][1] instanceof Date ? ventas[i][1] : null;
    if (!pend[c]) pend[c] = { n: 0, masVieja: null };
    pend[c].n++;
    if (ts && (!pend[c].masVieja || ts < pend[c].masVieja)) pend[c].masVieja = ts;
  }
  const deudores = usuarios.filter(u => u.deuda > 0).map(u => {
    const pp = pend[u.correo.toLowerCase()] || { n: 0, masVieja: null };
    return { correo: u.correo, nombre: u.nombre || u.correo.split('@')[0], deuda: u.deuda, limite: u.limite,
             pendientes: pp.n, desde: pp.masVieja ? _fechaCortaMx(pp.masVieja) : '' };
  }).sort((a, b) => b.deuda - a.deuda);
  return { ok: true, deudores: deudores, total: _round2(deudores.reduce((s, d) => s + d.deuda, 0)),
           pagos: _pagosDe('', 30) };
}

// Desglose de lo que debe una persona: compras pendientes agrupadas por día + pagos.
function apiCobrosDetalle(p) {
  const correo = _texto(p.correo, 120).toLowerCase();
  const u = obtenerUsuario(correo);
  if (!u) return { ok: false, error: 'Usuario no encontrado.' };
  const ventas = _memoSS(CONFIG.HOJAS.VENTAS);
  const dias = {}, orden = [];
  for (let i = 1; i < ventas.length; i++) {
    if (String(ventas[i][2]).toLowerCase().trim() !== correo || String(ventas[i][9]) !== 'Pendiente') continue;
    const ts = ventas[i][1] instanceof Date ? ventas[i][1] : null;
    const clave = ts ? _fechaIsoMx(ts) : 'sin-fecha';
    if (!dias[clave]) { dias[clave] = { fecha: ts ? _fechaLargaMx(ts) : 'Sin fecha', clave: clave, total: 0, items: [] }; orden.push(clave); }
    const monto = _round2(ventas[i][7]);
    dias[clave].items.push({ producto: String(ventas[i][4]), cantidad: Number(ventas[i][5]) || 0, precio: _round2(ventas[i][6]), monto: monto });
    dias[clave].total = _round2(dias[clave].total + monto);
  }
  orden.sort().reverse();
  const lista = orden.map(k => dias[k]);
  return { ok: true, correo: correo, nombre: u.nombre || correo.split('@')[0], deuda: u.deudaAcumulada, limite: u.limiteCredito,
           dias: lista, sumaPendiente: _round2(lista.reduce((a, d) => a + d.total, 0)), pagos: _pagosDe(correo, 10) };
}

function apiCobrosPago(u, p) {
  const correo = _texto(p.correo, 120).toLowerCase();
  const monto = _decimal(p.monto, 0.5, 100000, 'El monto');
  const metodo = ['efectivo', 'transferencia', 'otro'].indexOf(String(p.metodo)) >= 0 ? String(p.metodo) : 'efectivo';
  return _idempotente(p.reqId, () => _conCandado(() => {
    const r = _registrarPago(correo, monto, metodo, _texto(p.notas, 100), u.correo);
    return { ok: true, deudaAntes: r.deudaAntes, deudaDespues: r.deudaDespues,
             mensaje: r.deudaDespues === 0 ? 'Cuenta liquidada.' : 'Pago guardado. Quedan ' + _money(r.deudaDespues) + '.' };
  }));
}

// Corte quincenal: fotografia de lo que debe cada quien. Si ya hay un corte abierto
// de esa persona, lo actualiza en vez de duplicarlo.
function generarCorte() {
  return _conCandado(() => {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sCor = _asegurarHoja(CONFIG.HOJAS.CORTES, ['ID_Corte', 'Fecha_Inicio', 'Fecha_Fin', 'Correo',
                                                      'Total', 'Pagado', 'Fecha_Pago', 'Metodo_Pago', 'Notas']);
    const hoy = new Date();
    const usuarios = listarUsuarios();
    const cortes = sCor.getDataRange().getValues();
    let n = 0, total = 0;
    usuarios.forEach((u, idx) => {
      if (u.deuda <= 0 || !u.activo) return;
      let fila = -1;
      for (let j = 1; j < cortes.length; j++) {
        if (String(cortes[j][3]).toLowerCase() === u.correo.toLowerCase() &&
            !(cortes[j][5] === true || cortes[j][5] === 'TRUE')) { fila = j + 1; break; }
      }
      let idCorte;
      if (fila > 0) {
        idCorte = String(cortes[fila - 1][0]);
        sCor.getRange(fila, 3).setValue(hoy);
        sCor.getRange(fila, 5).setValue(u.deuda);
      } else {
        idCorte = 'C' + hoy.getTime() + '-' + idx;
        sCor.appendRow([idCorte, '', hoy, u.correo, u.deuda, false, '', '', '']);
      }
      _marcarVentasConCorte(u.correo, idCorte);
      n++; total += u.deuda;
    });
    _log('CORTE', CONFIG.ADMIN_EMAIL, 'Corte generado', JSON.stringify({ usuarios: n, total: total }));
    return { ok: true, usuarios: n, total: _round2(total), fecha: hoy };
  });
}

function apiCobrosCorte(u) {
  const r = generarCorte();
  if (r.ok) r.mensaje = 'Corte listo: ' + r.usuarios + ' personas con deuda, ' + _money(r.total) + ' en total.';
  return r;
}


// ============================================================
// §12  PANEL ADMIN: resumen y usuarios
// ============================================================

// Reporte de un mes (formato AAAA-MM). Sin mes: el mes actual.
function apiReporteMes(p) {
  const hoyIso = _fechaIsoMx();
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(p.mes || '')) ? String(p.mes) : hoyIso.slice(0, 7);
  const [anio, nmes] = mes.split('-').map(Number);
  const anterior = nmes === 1 ? (anio - 1) + '-12' : anio + '-' + ('0' + (nmes - 1)).slice(-2);
  const diasDelMes = new Date(anio, nmes, 0).getDate();

  const productos = _todosLosProductos();
  const costoPorSku = {};
  productos.forEach(x => { costoPorSku[x.sku] = x.costo; });
  const nombreCorreo = {};
  listarUsuarios().forEach(x => { nombreCorreo[x.correo.toLowerCase()] = x.nombre || x.correo.split('@')[0]; });

  const data = _memoSS(CONFIG.HOJAS.VENTAS);
  const porDia = []; for (let d = 1; d <= diasDelMes; d++) porDia.push(0);
  const prod = {}, cli = {}, tickets = {}, meses = {};
  let monto = 0, piezas = 0, costo = 0, montoAnterior = 0;
  for (let i = 1; i < data.length; i++) {
    const ts = data[i][1];
    if (!(ts instanceof Date)) continue;
    const iso = _fechaIsoMx(ts), m = iso.slice(0, 7);
    meses[m] = true;
    const mt = Number(data[i][7]) || 0, cant = Number(data[i][5]) || 0;
    if (m === anterior) montoAnterior += mt;
    if (m !== mes) continue;
    const c = cant * (costoPorSku[String(data[i][3])] || 0);
    monto += mt; piezas += cant; costo += c;
    porDia[Number(iso.slice(8, 10)) - 1] += mt;
    const nom = String(data[i][4]) || String(data[i][3]);
    (prod[nom] = prod[nom] || { nombre: nom, piezas: 0, monto: 0 }); prod[nom].piezas += cant; prod[nom].monto += mt;
    const em = String(data[i][2]).toLowerCase();
    (cli[em] = cli[em] || { correo: em, nombre: nombreCorreo[em] || em.split('@')[0], piezas: 0, monto: 0 }); cli[em].piezas += cant; cli[em].monto += mt;
    tickets[String(data[i][0]).split('-')[0]] = true;
  }
  let cobrado = 0;
  try {
    const pg = _memoSS(CONFIG.HOJAS.PAGOS);
    for (let i = 1; i < pg.length; i++) {
      if (pg[i][1] instanceof Date && _fechaIsoMx(pg[i][1]).slice(0, 7) === mes) cobrado += Number(pg[i][3]) || 0;
    }
  } catch (e) {}
  // Compras al proveedor del mes (entradas del libro de movimientos)
  const compras = { gastado: 0, piezas: 0, porProveedor: [], detalle: [] };
  try {
    const mv = _memoSS(CONFIG.HOJAS.MOVIMIENTOS);
    const grupos = {}, prov = {};
    for (let i = 1; i < mv.length; i++) {
      if (String(mv[i][4]) !== 'ENTRADA' || !(mv[i][1] instanceof Date)) continue;
      const iso = _fechaIsoMx(mv[i][1]);
      meses[iso.slice(0, 7)] = true;
      if (iso.slice(0, 7) !== mes) continue;
      const cant = Number(mv[i][5]) || 0, cu = Number(mv[i][6]) || 0;
      const pv = String(mv[i][7] || '').trim() || 'Sin proveedor';
      const total = cant * cu;
      compras.gastado += total; compras.piezas += cant;
      prov[pv] = (prov[pv] || 0) + total;
      const k = iso + '|' + pv;
      (grupos[k] = grupos[k] || { fecha: iso.slice(8, 10) + '/' + iso.slice(5, 7), iso: iso, proveedor: pv, total: 0, lineas: [] });
      grupos[k].total += total;
      grupos[k].lineas.push({ producto: String(mv[i][3]), piezas: cant, costoUnit: _round2(cu) });
    }
    compras.gastado = _round2(compras.gastado);
    compras.porProveedor = Object.keys(prov).map(k => ({ proveedor: k, total: _round2(prov[k]) })).sort((a, b) => b.total - a.total);
    compras.detalle = Object.keys(grupos).map(k => grupos[k]).sort((a, b) => (a.iso < b.iso ? 1 : -1)).slice(0, 40)
      .map(g => ({ fecha: g.fecha, proveedor: g.proveedor, total: _round2(g.total), lineas: g.lineas }));
  } catch (e) {}
  meses[hoyIso.slice(0, 7)] = true;
  const top = (o) => Object.keys(o).map(k => o[k]).sort((a, b) => b.monto - a.monto).slice(0, 8)
    .map(x => Object.assign({}, x, { monto: _round2(x.monto) }));
  return {
    ok: true, mes: mes, meses: Object.keys(meses).sort().reverse().slice(0, 18),
    ventas: _round2(monto), piezas: piezas, tickets: Object.keys(tickets).length,
    ganancia: _round2(monto - costo), margen: monto > 0 ? Math.round(((monto - costo) / monto) * 100) : 0,
    ventasMesAnterior: _round2(montoAnterior), cobrado: _round2(cobrado),
    porCobrarHoy: _round2(listarUsuarios().reduce((t, x) => t + (x.deuda || 0), 0)),
    porDia: porDia.map(_round2), topProductos: top(prod), topClientes: top(cli), compras: compras,
    nota: 'La ganancia usa el costo actual de cada producto, por eso es estimada.'
  };
}

function apiAdminResumen() {
  const usuarios = listarUsuarios();
  const productos = _todosLosProductos();
  const costoPorSku = {};
  productos.forEach(p => { costoPorSku[p.sku] = p.costo; });

  const data = _memoSS(CONFIG.HOJAS.VENTAS);
  const hoyIso = _fechaIsoMx();
  const dias = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date(Date.now() - k * 86400000);
    dias.push({ iso: _fechaIsoMx(d), etiqueta: Utilities.formatDate(d, CONFIG.TZ, 'dd/MM'), monto: 0 });
  }
  const idxDia = {};
  dias.forEach((d, i) => { idxDia[d.iso] = i; });

  let ventasHoy = 0, unidadesHoy = 0, ventasSemana = 0, ventas30 = 0, ganancia30 = 0;
  const hace30 = Date.now() - 30 * 86400000;
  for (let i = 1; i < data.length; i++) {
    const ts = data[i][1];
    if (!(ts instanceof Date)) continue;
    const monto = Number(data[i][7]) || 0;
    const cant = Number(data[i][5]) || 0;
    const iso = _fechaIsoMx(ts);
    if (iso === hoyIso) { ventasHoy += monto; unidadesHoy += cant; }
    if (idxDia[iso] != null) { dias[idxDia[iso]].monto += monto; ventasSemana += monto; }
    if (ts.getTime() >= hace30) {
      ventas30 += monto;
      ganancia30 += monto - cant * (costoPorSku[String(data[i][3])] || 0);
    }
  }

  const activos = productos.filter(p => p.activo);
  const stockBajo = activos.filter(p => p.stock <= p.stockMinimo)
    .sort((a, b) => a.stock - b.stock)
    .map(p => ({ sku: p.sku, nombre: p.nombre, stock: p.stock, stockMinimo: p.stockMinimo }));

  const deudores = usuarios.filter(u => u.deuda > 0).sort((a, b) => b.deuda - a.deuda)
    .map(u => ({ correo: u.correo, nombre: u.nombre || u.correo.split('@')[0], deuda: u.deuda }));

  const sugerencias = [];
  try {
    const sug = _memoSS(CONFIG.HOJAS.SUGERENCIAS);
    for (let i = sug.length - 1; i >= 1 && sugerencias.length < 8; i--) {
      sugerencias.push({
        correo: String(sug[i][1]), tipo: String(sug[i][2]), mensaje: String(sug[i][3]),
        calificacion: sug[i][4] === '' ? null : Number(sug[i][4]),
        fecha: sug[i][0] instanceof Date ? _fechaCortaMx(sug[i][0]) : ''
      });
    }
  } catch (e) {}

  const valorCosto = activos.reduce((s, p) => s + p.costo * p.stock, 0);
  const valorVenta = activos.reduce((s, p) => s + p.precio * p.stock, 0);

  return {
    ok: true,
    ventasHoy: _round2(ventasHoy), unidadesHoy: unidadesHoy,
    ventasSemana: _round2(ventasSemana), ventas30: _round2(ventas30), ganancia30: _round2(ganancia30),
    dias: dias.map(d => ({ etiqueta: d.etiqueta, monto: _round2(d.monto) })),
    deudaTotal: _round2(deudores.reduce((s, d) => s + d.deuda, 0)),
    deudores: deudores,
    stockBajo: stockBajo,
    agotados: activos.filter(p => p.stock === 0).length,
    valorInventarioCosto: _round2(valorCosto), valorInventarioVenta: _round2(valorVenta),
    sugerencias: sugerencias
  };
}

// ---------- usuarios ----------

function apiUsrLista() {
  const data = _memoSS(CONFIG.HOJAS.USUARIOS);
  const lista = [];
  for (let i = 1; i < data.length; i++) {
    if (!data[i][0]) continue;
    lista.push({
      correo: String(data[i][0]), nombre: String(data[i][1]), deuda: _round2(data[i][2]),
      limite: _round2(data[i][3]),
      activo: (data[i][5] === true || data[i][5] === 'TRUE' || data[i][5] === 'true'),
      rol: _normRol(data[i][7]),
      tienePin: !!String(data[i][8] || ''),
      debeCambiarPin: (data[i][9] === true || data[i][9] === 'TRUE')
    });
  }
  return { ok: true, usuarios: lista };
}

function _adminsActivos() {
  return apiUsrLista().usuarios.filter(u => u.activo && u.rol === ROLES.ADMIN).length;
}

function apiUsrGuardar(u, p) {
  const correo = _texto(p.correo, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return { ok: false, error: 'Ese correo no es válido.' };
  const nombre = _texto(p.nombre, 60);
  if (nombre.length < 2) return { ok: false, error: 'Escribe el nombre.' };
  const limite = _decimal(p.limite, 0, 10000, 'El límite de crédito');
  const rol = _normRol(p.rol);
  const activo = p.activo === true || p.activo === 'true';

  return _conCandado(() => {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const s = ss.getSheetByName(CONFIG.HOJAS.USUARIOS);
    const existente = obtenerUsuario(correo);

    if (existente) {
      const eraAdminActivo = existente.rol === ROLES.ADMIN && existente.activo;
      const sigueAdminActivo = rol === ROLES.ADMIN && activo;
      if (eraAdminActivo && !sigueAdminActivo && _adminsActivos() <= 1) {
        return { ok: false, error: 'Tiene que quedar al menos un admin activo.' };
      }
      if (correo === u.correo.toLowerCase() && (!activo || rol !== ROLES.ADMIN)) {
        return { ok: false, error: 'No puedes quitarte a ti mismo el rol de admin ni desactivarte.' };
      }
      s.getRange(existente.fila, 2).setValue(_seguroCelda(nombre));
      s.getRange(existente.fila, 4).setValue(limite);
      s.getRange(existente.fila, 6).setValue(activo);
      s.getRange(existente.fila, 8).setValue(rol);
      _log('USER_EDIT', u.correo, 'Editado: ' + correo + ' rol=' + rol + ' activo=' + activo);
      _invalidarCache();
      // Si pasa a admin u operador y aun no tiene PIN, se le da uno temporal.
      if (!WEB_SOLO_TIENDA && rol !== ROLES.CLIENTE && !existente.pinHash) {
        const pin = _asignarPinTemporal(correo);
        return { ok: true, pinTemporal: pin, mensaje: 'Cambios guardados. Ahora necesita PIN.' };
      }
      return { ok: true, mensaje: 'Cambios guardados.' };
    }

    s.appendRow([correo, _seguroCelda(nombre), 0, limite, '', activo, new Date(), rol, '', true]);
    _invalidarCache();
    _log('USER_ADD', u.correo, 'Usuario agregado: ' + correo + ' rol=' + rol);
    if (WEB_SOLO_TIENDA || rol === ROLES.CLIENTE) return { ok: true, nuevo: true, mensaje: 'Usuario creado. Entra solo con su correo.' };
    const pin = _asignarPinTemporal(correo);
    return { ok: true, nuevo: true, pinTemporal: pin, mensaje: 'Usuario creado.' };
  });
}

function apiUsrResetPin(u, p) {
  const correo = _texto(p.correo, 120).toLowerCase();
  return _conCandado(() => {
    const pin = _asignarPinTemporal(correo);
    _log('PIN_RESET', u.correo, 'PIN reiniciado para ' + correo);
    return { ok: true, pinTemporal: pin, mensaje: 'PIN nuevo listo. Dáselo en persona.' };
  });
}


// ============================================================
// §13  CONFIGURACION INICIAL v2 (se corre UNA vez desde el menu)
// ============================================================
//  Es seguro: no borra ni reemplaza datos. Solo agrega hojas y columnas,
//  asigna roles a los admins de la lista, copia el stock actual al libro
//  de movimientos y genera un PIN temporal para cada persona.

// Correos que quedan como admin. Revisa esta lista antes de correr la configuracion.
const ADMINS_INICIALES = [
  'victor.walmart.04@gmail.com',
  'samantha.rosado08@gmail.com'
];

function configuracionInicialV2() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.alert(
    'Configuración inicial v2',
    'Esto va a:\n\n' +
    '• Crear las hojas Movimientos y Pagos (si no existen)\n' +
    '• Crear las hojas de trabajo: Entradas, Ajustes, Conteo y Cobros\n' +
    '• Agregar columnas de PIN a Usuarios (no se usan en modo tienda)\n' +
    '• Dejar como admin a: ' + ADMINS_INICIALES.join(', ') + '\n' +
    '• Copiar el stock actual al libro de movimientos\n' +
    '• Nadie usa PIN: todos entran a la web solo con su correo\n\n' +
    'No borra ni cambia tus ventas, productos ni deudas.\n\n¿Continuar?',
    ui.ButtonSet.YES_NO);
  if (r !== ui.Button.YES) return;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  _asegurarHoja(CONFIG.HOJAS.MOVIMIENTOS, MOV_HEADERS);
  _asegurarHoja(CONFIG.HOJAS.PAGOS, PAGOS_HEADERS);
  _prepararHojasTrabajo();

  const sUsr = ss.getSheetByName(CONFIG.HOJAS.USUARIOS);
  sUsr.getRange(1, SEG.COL_PIN, 1, 2).setValues([['PIN_Hash', 'Debe_Cambiar_PIN']]);
  _formatoEncabezado(sUsr, 10);

  // roles
  const admins = ADMINS_INICIALES.map(x => x.toLowerCase());
  const datos = sUsr.getDataRange().getValues();
  for (let i = 1; i < datos.length; i++) {
    const c = String(datos[i][0]).toLowerCase().trim();
    if (!c) continue;
    const rolNuevo = admins.indexOf(c) >= 0 ? ROLES.ADMIN : _normRol(datos[i][7]);
    sUsr.getRange(i + 1, 8).setValue(rolNuevo);
  }
  _invalidarCache();

  // stock inicial al libro de movimientos (solo si esta vacio)
  const sMov = ss.getSheetByName(CONFIG.HOJAS.MOVIMIENTOS);
  if (sMov.getLastRow() <= 1) {
    const prods = ss.getSheetByName(CONFIG.HOJAS.PRODUCTOS).getDataRange().getValues();
    const filas = [];
    for (let i = 1; i < prods.length; i++) {
      const stock = Number(prods[i][5]) || 0;
      if (!prods[i][0] || stock <= 0) continue;
      filas.push([_generarId('M') + i, new Date(), String(prods[i][0]), String(prods[i][1]), 'INICIAL',
                  stock, '', '', CONFIG.ADMIN_EMAIL, 'Stock al activar v2 (hacer conteo físico)', stock]);
    }
    if (filas.length) { escrAsegurarFilas_(sMov, filas.length); sMov.getRange(sMov.getLastRow() + 1, 1, filas.length, MOV_HEADERS.length).setValues(filas); }
  }

  // PINs temporales
  const lista = [];
  apiUsrLista().usuarios.forEach(u => {
    if (!WEB_SOLO_TIENDA && u.activo && u.rol !== ROLES.CLIENTE && !u.tienePin) lista.push({ nombre: u.nombre, correo: u.correo, pin: _asignarPinTemporal(u.correo) });
  });
  _log('CONFIG_V2', CONFIG.ADMIN_EMAIL, 'Configuración inicial v2 ejecutada. PINs nuevos: ' + lista.length);

  if (lista.length === 0) { ui.alert('✅ Listo.\n\nYa puedes trabajar desde el menú 🏪 TIENDITA > 🗒️ Trabajo diario.\nLa web no usa PIN: todos entran con su correo.'); return; }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const filasHtml = lista.map(x =>
    '<tr><td>' + esc(x.nombre) + '</td><td>' + esc(x.correo) + '</td><td style="font:700 18px monospace">' + x.pin + '</td></tr>').join('');
  const html = HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif;font-size:14px"><p><b>Anota o toma captura ahora.</b> ' +
    'Estos PIN no se vuelven a mostrar. Cada persona lo cambia al entrar por primera vez.</p>' +
    '<table cellpadding="6" border="1" style="border-collapse:collapse">' + filasHtml + '</table></div>')
    .setWidth(640).setHeight(480);
  ui.showModalDialog(html, 'PINs temporales');
}

// Pone (o cambia) la contrasena del admin de la web. Crea el usuario si no existe.
// La contrasena nunca se guarda en claro ni en el codigo: solo su hash en la hoja Usuarios.
function _ponerClaveAdminWeb(clave) {
  clave = String(clave || '');
  if (clave.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
  return _conCandado(() => {
    const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.HOJAS.USUARIOS);
    let u = obtenerUsuario(ADMIN_WEB);
    if (!u) {
      s.appendRow([ADMIN_WEB, 'Admin web', 0, 0, '', true, new Date(), ROLES.ADMIN, '', false]);
      _invalidarCache();
      u = obtenerUsuario(ADMIN_WEB);
    }
    s.getRange(u.fila, 6).setValue(true);
    s.getRange(u.fila, 8).setValue(ROLES.ADMIN);
    s.getRange(u.fila, SEG.COL_PIN).setValue(_crearPinGuardado(clave));
    s.getRange(u.fila, SEG.COL_DEBE_CAMBIAR).setValue(false);
    CacheService.getScriptCache().remove('fail:' + ADMIN_WEB);
    _invalidarCache();
    _log('ADMIN_WEB_CLAVE', CONFIG.ADMIN_EMAIL, 'Contraseña del admin web puesta o cambiada');
    return true;
  });
}

function menuClaveAdminWeb() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Contraseña del admin web',
    'Usuario: ' + ADMIN_WEB + '\n\nEscribe la contraseña nueva (mínimo 8 caracteres). Se cierran las sesiones abiertas del admin.',
    ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  try {
    _ponerClaveAdminWeb(r.getResponseText().trim());
    ui.alert('✅ Listo. Entra a la web con ' + ADMIN_WEB + ' y esa contraseña.');
  } catch (e) { ui.alert('❌ ' + e.message); }
}

// Atajo para dar un PIN nuevo a una persona desde la hoja.
function menuReiniciarPin() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Reiniciar PIN', 'Correo de la persona:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const correo = r.getResponseText().trim().toLowerCase();
  if (!obtenerUsuario(correo)) { ui.alert('❌ No encontré ese correo.'); return; }
  const pin = _asignarPinTemporal(correo);
  _log('PIN_RESET', CONFIG.ADMIN_EMAIL, 'PIN reiniciado desde menu para ' + correo);
  ui.alert('PIN temporal de ' + correo + ':\n\n' + pin + '\n\nCámbiaselo en persona. Lo cambia al entrar.');
}

// Revisa que el stock de Productos coincida con la suma del libro de movimientos.
// Productos cuyo stock no coincide con la suma del libro de Movimientos.
function _diferenciasStockMov() {
  const mov = _memoSS(CONFIG.HOJAS.MOVIMIENTOS);
  const suma = {};
  for (let i = 1; i < mov.length; i++) suma[String(mov[i][2])] = (suma[String(mov[i][2])] || 0) + (Number(mov[i][5]) || 0);
  const dif = [];
  listarProductos().forEach(p => {
    const esperado = suma[p.sku] || 0;
    if (esperado !== p.stock) dif.push({ sku: p.sku, nombre: p.nombre, stock: p.stock, suma: esperado });
  });
  return dif;
}

function menuVerificarStock() {
  const ui = SpreadsheetApp.getUi();
  const dif = _diferenciasStockMov().map(d => d.nombre + ': hoja=' + d.stock + ', movimientos=' + d.suma);
  ui.alert(dif.length === 0 ? '✅ El stock coincide con el libro de movimientos.' :
    '⚠️ Hay ' + dif.length + ' diferencias (alguien editó Productos a mano, o falta el saldo inicial):\n\n' + dif.slice(0, 15).join('\n') +
    '\n\nSi es por el saldo inicial: menú Inventario > Saldo inicial (una vez).');
}

// Saldo inicial: una fila SALDO_INICIAL por producto que no cuadra, para que la suma de Movimientos
// sea igual al stock de hoy. NO cambia el stock. Si se corre otra vez, no agrega nada.
function aplicarSaldoInicial(usuario) {
  return _conCandado(() => {
    const dif = _diferenciasStockMov();
    if (!dif.length) return { ok: true, filas: 0 };
    const sMov = _asegurarHoja(CONFIG.HOJAS.MOVIMIENTOS, MOV_HEADERS);
    dif.forEach(d => {
      sMov.appendRow([_generarId('M'), new Date(), String(d.sku), String(d.nombre), 'SALDO_INICIAL', d.stock - d.suma,
        '', '', _seguroCelda(usuario || 'hoja'), 'Saldo inicial: iguala el libro al stock que ya había (movimientos ' + d.suma + ', hoja ' + d.stock + ')', d.stock]);
    });
    _log('SALDO_INICIAL', usuario || 'hoja', 'Saldo inicial en ' + dif.length + ' productos', '');
    return { ok: true, filas: dif.length };
  });
}

function menuSaldoInicial() {
  const ui = SpreadsheetApp.getUi();
  const dif = _diferenciasStockMov();
  if (!dif.length) { ui.alert('Nada que hacer', 'El stock de todos los productos ya coincide con Movimientos.', ui.ButtonSet.OK); return; }
  const lista = dif.slice(0, 20).map(d => '• ' + d.nombre + ': hoja ' + d.stock + ', movimientos ' + d.suma).join('\n');
  const r = ui.alert('Saldo inicial',
    'Se agregará 1 fila a Movimientos por cada producto que no cuadra (' + dif.length + ').\nEl stock NO cambia.\n\n' + lista + '\n\n¿Continuar?', ui.ButtonSet.YES_NO);
  if (r !== ui.Button.YES) return;
  const res = aplicarSaldoInicial(_actorHoja().correo);
  ui.alert(res.ok ? 'Listo' : 'No se pudo', res.ok ? 'Filas agregadas: ' + res.filas + '. Ahora "Verificar stock" debe decir que todo coincide.' : res.error, ui.ButtonSet.OK);
}

// Ediciones a mano en la hoja. Google llama onEdit solo cuando una persona edita una celda;
// los cambios que hace este script (la app web, los menus) NO la disparan, asi que nada se anota dos veces.
function onEdit(e) {
  try { _anotarEdicionManual(e); } catch (err) { /* nunca estorbar la edicion de la persona */ }
}

function _correoEvento(e) {
  let c = '';
  try { c = e.user && e.user.getEmail ? e.user.getEmail() : ''; } catch (_) {}
  if (!c) { try { c = Session.getActiveUser().getEmail(); } catch (_) {} }
  return c || 'hoja';
}

function _anotarEdicionManual(e) {
  if (!e || !e.range) return;
  const hoja = e.range.getSheet();
  if (hoja.getName() !== CONFIG.HOJAS.PRODUCTOS) return;
  const COL_STOCK = 6;
  const f0 = e.range.getRow(), c0 = e.range.getColumn();
  const filas = e.range.getNumRows(), cols = e.range.getNumColumns();
  if (!(c0 <= COL_STOCK && COL_STOCK < c0 + cols) || f0 + filas - 1 < 2) return;
  const usuario = _correoEvento(e);
  if (filas > 1 || cols > 1) {
    _log('EDICION_MANUAL', usuario, 'Cambio en varias celdas de Productos (filas ' + f0 + ' a ' + (f0 + filas - 1) + '): no se puede anotar cada una. Revisa con Verificar stock.', '');
    return;
  }
  if (f0 < 2) return;
  const nuevo = (e.value === undefined || e.value === '') ? 0 : Number(e.value);
  const antes = (e.oldValue === undefined || e.oldValue === '') ? 0 : Number(e.oldValue);
  if (isNaN(nuevo) || isNaN(antes)) {
    _log('EDICION_MANUAL', usuario, 'Stock con texto no numerico en la fila ' + f0 + ' de Productos. Revisa la celda.', '');
    return;
  }
  const diff = nuevo - antes;
  if (diff === 0) return;
  const id = hoja.getRange(f0, 1, 1, 2).getValues()[0];
  const sMov = _asegurarHoja(CONFIG.HOJAS.MOVIMIENTOS, MOV_HEADERS);
  sMov.appendRow([_generarId('M'), new Date(), String(id[0]), String(id[1]), 'AJUSTE', diff, '', '',
    _seguroCelda(usuario), 'Editado a mano en la hoja (había ' + antes + ')', nuevo]);
  _log('EDICION_MANUAL', usuario, String(id[1]) + ' de ' + antes + ' a ' + nuevo, 'Productos');
}


// ============================================================
// §14  HOJAS DE TRABAJO (inventario y cobros desde la hoja de Google)
// ============================================================
//  Aqui se trabaja el dia a dia: se escribe una fila, se pulsa el menu y listo.
//  Todo pasa por las mismas funciones que cuidan el stock (libro de Movimientos),
//  asi que nada se cuenta dos veces ni queda sin anotar.
//  La seguridad es la de Google: solo entra quien tenga acceso a esta hoja.

const HT = {
  ENTRADAS: { nombre: 'Entradas', cab: ['Producto', 'Piezas', 'Costo total pagado', 'Proveedor', 'Estado'] },
  AJUSTES:  { nombre: 'Ajustes',  cab: ['Producto', 'Cantidad (+ o -)', 'Motivo', 'Estado'] },
  CONTEO:   { nombre: 'Conteo',   cab: ['SKU', 'Producto', 'En sistema', 'Contaste', 'Estado'] },
  COBROS:   { nombre: 'Cobros',   cab: ['Correo', 'Monto', 'Forma de pago', 'Notas', 'Estado'] }
};

function _actorHoja() {
  let c = '';
  try { c = Session.getActiveUser().getEmail(); } catch (_) {}
  return { correo: c || 'hoja', rol: ROLES.ADMIN };
}

function _alertaHoja(titulo, mensaje) {
  try { const ui = SpreadsheetApp.getUi(); ui.alert(titulo, mensaje, ui.ButtonSet.OK); } catch (_) {}
}

// Busca un producto por nombre (o por SKU). Falla si no existe o si hay dos iguales.
function _productoPorNombre(texto) {
  const t = String(texto || '').trim().toLowerCase();
  if (!t) throw new Error('Falta escoger el producto.');
  const hallados = listarProductos().filter(p => p.nombre.trim().toLowerCase() === t || String(p.sku).toLowerCase() === t);
  if (hallados.length === 0) throw new Error('No existe el producto "' + texto + '". Escógelo de la lista.');
  if (hallados.length > 1) throw new Error('Hay más de un producto llamado "' + texto + '". Usa el SKU.');
  return hallados[0];
}

function _prepararHojasTrabajo() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(HT).forEach(k => _asegurarHoja(HT[k].nombre, HT[k].cab));
  try {
    const prod = ss.getSheetByName(CONFIG.HOJAS.PRODUCTOS), usr = ss.getSheetByName(CONFIG.HOJAS.USUARIOS);
    const lista = (rango) => SpreadsheetApp.newDataValidation().requireValueInRange(rango, true).setAllowInvalid(false).build();
    ss.getSheetByName(HT.ENTRADAS.nombre).getRange('A2:A300').setDataValidation(lista(prod.getRange('B2:B500')));
    ss.getSheetByName(HT.AJUSTES.nombre).getRange('A2:A300').setDataValidation(lista(prod.getRange('B2:B500')));
    ss.getSheetByName(HT.COBROS.nombre).getRange('A2:A300').setDataValidation(lista(usr.getRange('A2:A500')));
    ss.getSheetByName(HT.COBROS.nombre).getRange('C2:C300').setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(['efectivo', 'transferencia', 'otro'], true).setAllowInvalid(false).build());
    ss.getSheetByName(HT.ENTRADAS.nombre).getRange(1, 3).setNote('Lo que pagaste por TODAS las piezas. Si lo dejas vacío se usa el costo que ya tiene el producto.');
    ss.getSheetByName(HT.AJUSTES.nombre).getRange(1, 2).setNote('Usa número negativo para restar (merma, se caducó, se perdió) y positivo para sumar.');
    ss.getSheetByName(HT.COBROS.nombre).getRange(1, 3).setNote('efectivo, transferencia u otro. Si lo dejas vacío cuenta como efectivo.');
  } catch (_) { /* las listas desplegables son un extra: si fallan, igual se puede escribir a mano */ }
}

// Procesa las filas pendientes de una hoja. Una fila ya procesada (con Estado) no se vuelve a tocar.
function _procesarHoja(def, colEstado, hayDatos, fnFila) {
  return _conCandado(() => {
    const s = _asegurarHoja(def.nombre, def.cab);
    const data = s.getDataRange().getValues();
    const actor = _actorHoja();
    let ok = 0, fallos = 0;
    for (let i = 1; i < data.length; i++) {
      const fila = data[i];
      if (String(fila[colEstado] || '').trim() !== '') continue;
      if (!hayDatos(fila)) continue;
      let texto;
      try { texto = '✅ ' + fnFila(fila, actor) + ' · ' + _fechaLargaMx(); ok++; }
      catch (e) { texto = '❌ ' + e.message; fallos++; }
      s.getRange(i + 1, colEstado + 1).setValue(texto);
      _invalidarCache();
    }
    return { ok: true, aplicadas: ok, fallos: fallos };
  });
}

function _exigir(r) { if (!r || !r.ok) throw new Error((r && r.error) || 'No se pudo guardar.'); return r; }
function _stockActual(sku) { _invalidarCache(); const p = obtenerProducto(sku); return p ? p.stock : '?'; }
const _noVacia = (f) => String(f[0] || '').trim() !== '';

function procesarEntradasHoja() {
  return _procesarHoja(HT.ENTRADAS, 4, _noVacia, (f, u) => {
    const prod = _productoPorNombre(f[0]);
    const lin = { sku: prod.sku, piezas: f[1] };
    if (String(f[2]).trim() !== '') lin.costoTotal = f[2]; else lin.costoUnit = prod.costo;
    _exigir(apiInvEntrada(u, { lineas: [lin], proveedor: f[3], notas: 'Desde la hoja Entradas' }));
    return 'Entraron ' + f[1] + ' de ' + prod.nombre + '. Ahora hay ' + _stockActual(prod.sku);
  });
}

function procesarAjustesHoja() {
  return _procesarHoja(HT.AJUSTES, 3, _noVacia, (f, u) => {
    const prod = _productoPorNombre(f[0]);
    _exigir(apiInvAjuste(u, { sku: prod.sku, delta: f[1], motivo: f[2] }));
    return prod.nombre + ' ' + (Number(f[1]) > 0 ? '+' : '') + f[1] + '. Ahora hay ' + _stockActual(prod.sku);
  });
}

function procesarCobrosHoja() {
  return _procesarHoja(HT.COBROS, 4, _noVacia, (f, u) => {
    const metodo = String(f[2] || 'efectivo').trim().toLowerCase() || 'efectivo';
    const r = _exigir(apiCobrosPago(u, { correo: f[0], monto: f[1], metodo: metodo, notas: f[3] }));
    return 'Pago de ' + _money(Number(f[1])) + ' guardado. Debe ' + _money(r.deudaDespues);
  });
}

// Conteo fisico: se llena la columna "Contaste" y se aplica; solo se corrigen las diferencias.
function prepararConteoHoja() {
  return _conCandado(() => {
    const s = _asegurarHoja(HT.CONTEO.nombre, HT.CONTEO.cab);
    const last = s.getLastRow();
    if (last > 1) s.getRange(2, 1, last - 1, HT.CONTEO.cab.length).clearContent();
    _invalidarCache();
    const filas = listarProductos()
      .map(p => [p.sku, p.nombre, p.stock, '', '']);
    if (filas.length) s.getRange(2, 1, filas.length, HT.CONTEO.cab.length).setValues(filas);
    return { ok: true, productos: filas.length };
  });
}

function procesarConteoHoja() {
  return _procesarHoja(HT.CONTEO, 4, (f) => String(f[3]).trim() !== '', (f, u) => {
    const prod = obtenerProducto(String(f[0]));
    if (!prod) throw new Error('No existe el SKU ' + f[0]);
    const antes = prod.stock;
    const r = _exigir(apiInvConteo(u, { conteos: [{ sku: prod.sku, real: f[3] }] }));
    const d = Number(f[3]) - antes;
    return d === 0 ? 'Coincide (' + antes + ')' : (d > 0 ? 'Sobraban ' + d : 'Faltaban ' + (-d)) + '. Quedó en ' + f[3];
  });
}

// ---- menu ----
function _resumenHoja(titulo, r) {
  if (!r.aplicadas && !r.fallos) { _alertaHoja(titulo, 'No hay filas nuevas. Escribe filas debajo de los encabezados y vuelve a intentar.'); return; }
  _alertaHoja(titulo, '✅ Aplicadas: ' + r.aplicadas + (r.fallos ? '\n❌ Con error: ' + r.fallos + ' (míralas en la columna Estado)' : ''));
}
function menuPrepararHojasTrabajo() { _prepararHojasTrabajo(); _alertaHoja('Listo', 'Hojas listas: Entradas, Ajustes, Conteo y Cobros.'); }
function menuAplicarEntradas() { _resumenHoja('Entradas', procesarEntradasHoja()); }
function menuAplicarAjustes() { _resumenHoja('Ajustes', procesarAjustesHoja()); }
function menuAplicarCobros() { _resumenHoja('Cobros', procesarCobrosHoja()); }
function menuPrepararConteo() {
  const r = prepararConteoHoja();
  _alertaHoja('Conteo listo', 'Se listaron ' + r.productos + ' productos en la hoja Conteo.\n\nEscribe en "Contaste" lo que hay de verdad (puedes dejar vacíos los que no cuentes) y luego usa "Aplicar CONTEO".');
}
function menuAplicarConteo() { _resumenHoja('Conteo', procesarConteoHoja()); }



// ============================================================
// §15  CORTE DE INVENTARIO (auditoria real)
//   Se cuenta todo, el sistema queda con lo contado y se guarda
//   la foto de "habia vs hay" en dos hojas. Lo que falto se puede
//   cobrar a una persona o absorber la tienda.
// ============================================================

const CORTE_RES = 'Cortes_Inventario';
const CORTE_DET = 'Corte_Detalle';
const CORTE_RES_H = ['ID_Corte', 'Fecha', 'Hecho_Por', 'Revisados', 'Con_Diferencia', 'Faltante_Piezas',
                     'Faltante_Costo', 'Sobrante_Piezas', 'Sobrante_Costo', 'Notas'];
const CORTE_DET_H = ['ID_Corte', 'Fecha', 'SKU', 'Producto', 'Categoria', 'Sistema', 'Real', 'Diferencia',
                     'Costo_Unit', 'Precio_Unit', 'Valor_Diferencia', 'Cant_Cobrada', 'Cant_Absorbida',
                     'Pendiente', 'Cobrado_A'];

function _mapaEnc(fila) {
  const m = {};
  fila.forEach((h, i) => { m[String(h)] = i; });
  return m;
}

// conteos: [{sku, real}]. Deja el stock igual a lo contado y guarda la diferencia.
function apiCorteCerrar(u, p) {
  const conteos = p.conteos;
  if (!Array.isArray(conteos) || conteos.length === 0) return { ok: false, error: 'No hay conteos para el corte.' };
  if (conteos.length > 400) return { ok: false, error: 'Demasiados productos en un solo corte.' };
  const notas = _texto(p.notas, 200);
  return _idempotente(p.reqId, () => _conCandado(() => {
    const limpios = conteos.map(c => ({ sku: String(c.sku), real: _entero(c.real, 0, 100000, 'El conteo de ' + c.sku) }));
    const vistos = {};
    limpios.forEach(c => { if (vistos[c.sku]) throw new Error('Producto repetido en el corte: ' + c.sku); vistos[c.sku] = 1; });

    const idCorte = _generarId('K');
    const ahora = new Date();
    const filas = [];
    let faltPz = 0, faltCosto = 0, sobPz = 0, sobCosto = 0, difs = 0;
    const diferencias = [];
    limpios.forEach(c => {
      const prod = obtenerProducto(c.sku);
      if (!prod) throw new Error('Producto no existe: ' + c.sku);
      const diff = c.real - prod.stock;
      if (diff !== 0) {
        _moverStock(c.sku, diff, 'CORTE', { usuario: u.correo, notas: 'Corte ' + idCorte + ' (había ' + prod.stock + ')' });
        difs++;
        if (diff < 0) { faltPz += -diff; faltCosto += -diff * prod.costo; } else { sobPz += diff; sobCosto += diff * prod.costo; }
        diferencias.push({ sku: prod.sku, producto: prod.nombre, sistema: prod.stock, real: c.real, diff: diff });
      }
      filas.push([idCorte, ahora, prod.sku, prod.nombre, prod.categoria, prod.stock, c.real, diff,
                  prod.costo, prod.precio, _round2(diff * prod.costo), 0, 0, diff < 0 ? -diff : 0, '']);
    });

    const sDet = _asegurarHoja(CORTE_DET, CORTE_DET_H);
    escrAsegurarFilas_(sDet, filas.length);
    sDet.getRange(sDet.getLastRow() + 1, 1, filas.length, CORTE_DET_H.length).setValues(filas);
    const sRes = _asegurarHoja(CORTE_RES, CORTE_RES_H);
    sRes.appendRow([idCorte, ahora, u.correo, limpios.length, difs, faltPz, _round2(faltCosto),
                    sobPz, _round2(sobCosto), _seguroCelda(notas)]);
    _log('CORTE_INV', u.correo, 'Corte ' + idCorte + ': ' + difs + ' diferencias de ' + limpios.length,
         JSON.stringify({ faltPz: faltPz, sobPz: sobPz }));
    return { ok: true, id: idCorte, revisados: limpios.length, conDiferencia: difs,
             faltantePiezas: faltPz, faltanteCosto: _round2(faltCosto),
             sobrantePiezas: sobPz, sobranteCosto: _round2(sobCosto), diferencias: diferencias,
             mensaje: difs === 0 ? 'Corte guardado. Todo coincidía.' : 'Corte guardado. El inventario quedó igual a lo que contaste.' };
  }));
}

function apiCorteLista() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sRes = ss.getSheetByName(CORTE_RES);
  if (!sRes) return { ok: true, cortes: [] };
  const res = sRes.getDataRange().getValues();
  const H = _mapaEnc(res[0] || []);
  const pend = {};
  const sDet = ss.getSheetByName(CORTE_DET);
  if (sDet) {
    const det = sDet.getDataRange().getValues();
    const D = _mapaEnc(det[0] || []);
    for (let i = 1; i < det.length; i++) {
      const pz = Number(det[i][D.Pendiente]) || 0;
      if (pz <= 0) continue;
      const id = String(det[i][D.ID_Corte]);
      if (!pend[id]) pend[id] = { pz: 0, valor: 0 };
      pend[id].pz += pz;
      pend[id].valor += pz * (Number(det[i][D.Precio_Unit]) || 0);
    }
  }
  const cortes = [];
  for (let i = res.length - 1; i >= 1 && cortes.length < 15; i--) {
    const id = String(res[i][H.ID_Corte]);
    const pp = pend[id] || { pz: 0, valor: 0 };
    cortes.push({
      id: id, fecha: res[i][H.Fecha] instanceof Date ? _fechaLargaMx(res[i][H.Fecha]) : String(res[i][H.Fecha]),
      por: String(res[i][H.Hecho_Por] || ''), revisados: Number(res[i][H.Revisados]) || 0,
      conDiferencia: Number(res[i][H.Con_Diferencia]) || 0,
      faltantePiezas: Number(res[i][H.Faltante_Piezas]) || 0, faltanteCosto: _round2(res[i][H.Faltante_Costo]),
      sobrantePiezas: Number(res[i][H.Sobrante_Piezas]) || 0, sobranteCosto: _round2(res[i][H.Sobrante_Costo]),
      notas: String(res[i][H.Notas] || ''), pendientePiezas: pp.pz, pendienteValor: _round2(pp.valor)
    });
  }
  return { ok: true, cortes: cortes };
}

function apiCorteDetalle(p) {
  const id = _texto(p.id, 60);
  const sDet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CORTE_DET);
  if (!sDet) return { ok: true, filas: [] };
  const det = sDet.getDataRange().getValues();
  const D = _mapaEnc(det[0] || []);
  const filas = [];
  for (let i = 1; i < det.length; i++) {
    if (String(det[i][D.ID_Corte]) !== id) continue;
    const diff = Number(det[i][D.Diferencia]) || 0;
    if (diff === 0) continue;
    filas.push({
      sku: String(det[i][D.SKU]), producto: String(det[i][D.Producto]), categoria: String(det[i][D.Categoria] || ''),
      sistema: Number(det[i][D.Sistema]) || 0, real: Number(det[i][D.Real]) || 0, diff: diff,
      costo: _round2(det[i][D.Costo_Unit]), precio: _round2(det[i][D.Precio_Unit]),
      cobrada: Number(det[i][D.Cant_Cobrada]) || 0, absorbida: Number(det[i][D.Cant_Absorbida]) || 0,
      pendiente: Number(det[i][D.Pendiente]) || 0, cobradoA: String(det[i][D.Cobrado_A] || '')
    });
  }
  return { ok: true, filas: filas };
}

// Reparte lo que falto: cobrarlo a una persona (queda en su deuda) o que lo absorba la tienda.
function apiCorteAsignar(u, p) {
  const modo = p.modo === 'absorber' ? 'absorber' : 'cobrar';
  const cant = _entero(p.cantidad, 1, 10000, 'La cantidad');
  const idCorte = _texto(p.idCorte, 60);
  const sku = String(p.sku || '');
  let cli = null;
  if (modo === 'cobrar') {
    cli = obtenerUsuario(_texto(p.correo, 120).toLowerCase());
    if (!cli || !cli.activo) return { ok: false, error: 'No encontré a esa persona o está desactivada.' };
  }
  return _idempotente(p.reqId, () => _conCandado(() => {
    const sDet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CORTE_DET);
    if (!sDet) throw new Error('No hay cortes guardados.');
    const det = sDet.getDataRange().getValues();
    const D = _mapaEnc(det[0] || []);
    let fila = -1;
    for (let i = 1; i < det.length; i++) {
      if (String(det[i][D.ID_Corte]) === idCorte && String(det[i][D.SKU]) === sku) { fila = i; break; }
    }
    if (fila < 0) throw new Error('No encontré ese producto en el corte.');
    const r = det[fila];
    const pendiente = Number(r[D.Pendiente]) || 0;
    if (cant > pendiente) throw new Error('Solo quedan ' + pendiente + ' por resolver de ' + r[D.Producto] + '.');
    const set = (col, val) => sDet.getRange(fila + 1, D[col] + 1).setValue(val);
    set('Pendiente', pendiente - cant);
    let monto = 0;
    if (modo === 'absorber') {
      set('Cant_Absorbida', (Number(r[D.Cant_Absorbida]) || 0) + cant);
    } else {
      const precio = Number(r[D.Precio_Unit]) || 0;
      monto = _round2(precio * cant);
      const sVentas = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.HOJAS.VENTAS);
      escrAsegurarFilas_(sVentas, 1);
      sVentas.getRange(sVentas.getLastRow() + 1, 1, 1, 10).setValues([[
        _generarId('F'), new Date(), cli.correo, String(r[D.SKU]), 'Faltante del corte: ' + r[D.Producto],
        cant, precio, monto, '', 'Pendiente'
      ]]);
      actualizarDeuda(cli.correo, monto);
      set('Cant_Cobrada', (Number(r[D.Cant_Cobrada]) || 0) + cant);
      const previo = String(r[D.Cobrado_A] || '');
      set('Cobrado_A', _seguroCelda((previo ? previo + '; ' : '') + (cli.nombre || cli.correo) + ' ×' + cant));
    }
    _log('CORTE_ASIGNA', u.correo, idCorte + ' ' + r[D.Producto] + ' ×' + cant + ' → ' + (cli ? cli.correo : 'tienda'));
    return { ok: true, monto: monto, pendiente: pendiente - cant,
             mensaje: modo === 'absorber' ? 'Queda como pérdida de la tienda.' : 'Se sumaron ' + _money(monto) + ' a la deuda de ' + (cli.nombre || cli.correo) + '.' };
  }));
}

// ============================================================
// §X  FUNCIONES NUEVAS (todas nacen apagadas, ver Secciones)
// ============================================================

function _exigirSeccion(clave) {
  return _seccionEncendida(clave) ? null : { ok: false, error: 'Esta función está apagada.', code: 'SECCION_APAGADA' };
}

// ---------- Votos: "Lo que piden" ----------
function _claveVoto(t) { return _normalizar(t).substring(0, 60); }

function _pedidosConVotos() {
  const sug = _memoSS(CONFIG.HOJAS.SUGERENCIAS);
  const m = {};
  for (let i = 1; i < sug.length; i++) {
    if (String(sug[i][2] || '').toLowerCase() !== 'producto') continue;
    const clave = _claveVoto(sug[i][3]);
    if (!clave) continue;
    if (!m[clave]) m[clave] = { clave: clave, texto: _texto(sug[i][3], 80), quienes: {} };
    m[clave].quienes[String(sug[i][1] || '').toLowerCase()] = 1;
  }
  const v = _memoSS(CONFIG.HOJAS.VOTOS);
  for (let i = 1; i < v.length; i++) {
    const clave = String(v[i][0]);
    if (!m[clave]) continue;
    if (String(v[i][3]).toLowerCase() !== 'false') m[clave].quienes[String(v[i][1]).toLowerCase()] = 1;
  }
  return m;
}

function apiVotosLista(u) {
  const off = _exigirSeccion('votos'); if (off) return off;
  const m = _pedidosConVotos();
  const me = String(u.correo).toLowerCase();
  const lista = Object.keys(m).map(k => ({
    clave: k, texto: m[k].texto, votos: Object.keys(m[k].quienes).length, yoVote: !!m[k].quienes[me]
  })).sort((a, b) => b.votos - a.votos || a.texto.localeCompare(b.texto)).slice(0, 10);
  return { ok: true, pedidos: lista };
}

function apiVotosVotar(u, p) {
  const off = _exigirSeccion('votos'); if (off) return off;
  const clave = _texto(p.clave, 60);
  if (!_pedidosConVotos()[clave]) return { ok: false, error: 'No encontré ese pedido.' };
  const me = String(u.correo).toLowerCase();
  return _conCandado(() => {
    const s = _asegurarHoja(CONFIG.HOJAS.VOTOS, ['Clave', 'Correo', 'Fecha', 'Activo']);
    const d = s.getDataRange().getValues();
    let fila = 0, activo = false;
    for (let i = 1; i < d.length; i++) {
      if (String(d[i][0]) === clave && String(d[i][1]).toLowerCase() === me) { fila = i + 1; activo = String(d[i][3]).toLowerCase() !== 'false'; break; }
    }
    if (fila) s.getRange(fila, 1, 1, 4).setValues([[clave, me, new Date(), !activo]]);
    else s.appendRow([clave, me, new Date(), true]);
    _invalidarCache();
    return Object.assign(apiVotosLista(u), { votado: fila ? !activo : true });
  });
}

// ---------- Gastos ----------
function _mesMx(f) { return Utilities.formatDate(f, CONFIG.TZ, 'yyyy-MM'); }

function apiGastosLista(p) {
  const mes = /^\d{4}-\d{2}$/.test(String((p && p.mes) || '')) ? p.mes : _mesMx(new Date());
  const g = _memoSS(CONFIG.HOJAS.GASTOS);
  const items = []; let total = 0;
  for (let i = 1; i < g.length; i++) {
    const f = g[i];
    if (!(f[1] instanceof Date) || _mesMx(f[1]) !== mes) continue;
    const monto = Number(f[3]) || 0;
    items.push({ id: String(f[0]), fecha: _fechaCortaMx(f[1]), concepto: String(f[2]), monto: monto });
    total += monto;
  }
  items.reverse();
  const costos = {};
  const pr = _memoSS(CONFIG.HOJAS.PRODUCTOS);
  for (let i = 1; i < pr.length; i++) costos[String(pr[i][0])] = Number(pr[i][3]) || 0;
  const vt = _memoSS(CONFIG.HOJAS.VENTAS);
  let ingreso = 0, costo = 0;
  for (let i = 1; i < vt.length; i++) {
    if (!(vt[i][1] instanceof Date) || _mesMx(vt[i][1]) !== mes) continue;
    ingreso += Number(vt[i][7]) || 0;
    costo += (Number(vt[i][5]) || 0) * (costos[String(vt[i][3])] || 0);
  }
  const utilidad = _round2(ingreso - costo);
  return { ok: true, mes: mes, gastos: items, totalGastos: _round2(total), ventas: _round2(ingreso),
           costoProductos: _round2(costo), utilidadBruta: utilidad, gananciaReal: _round2(utilidad - total) };
}

function apiGastosAgregar(u, p) {
  const concepto = _texto(p.concepto, 80);
  const monto = _round2(p.monto);
  if (concepto.length < 2) return { ok: false, error: 'Escribe en qué se gastó.' };
  if (!(monto > 0) || monto > 100000) return { ok: false, error: 'Pon un monto mayor a cero.' };
  return _conCandado(() => {
    const s = _asegurarHoja(CONFIG.HOJAS.GASTOS, ['ID', 'Fecha', 'Concepto', 'Monto', 'Por']);
    s.appendRow(['G' + Date.now(), new Date(), _seguroCelda(concepto), monto, u.correo]);
    _log('GASTO', u.correo, concepto + ' ' + _money(monto));
    _invalidarCache();
    return Object.assign(apiGastosLista({}), { guardado: true });
  });
}

function apiGastosBorrar(u, p) {
  const id = _texto(p.id, 40);
  return _conCandado(() => {
    const s = _asegurarHoja(CONFIG.HOJAS.GASTOS, ['ID', 'Fecha', 'Concepto', 'Monto', 'Por']);
    const d = s.getDataRange().getValues();
    for (let i = 1; i < d.length; i++) {
      if (String(d[i][0]) === id) {
        s.getRange(i + 1, 1, 1, 5).setValues([[id, d[i][1], d[i][2] + ' (anulado)', 0, d[i][4]]]);
        _log('GASTO_ANULA', u.correo, id);
        _invalidarCache();
        return Object.assign(apiGastosLista({}), { anulado: true });
      }
    }
    return { ok: false, error: 'No encontré ese gasto.' };
  });
}

// ---------- Combos ----------
function _combos() {
  const d = _memoSS(CONFIG.HOJAS.COMBOS);
  const out = [];
  for (let i = 1; i < d.length; i++) {
    if (!d[i][0]) continue;
    const items = String(d[i][2] || '').split('|').map(x => {
      const q = x.split(':'); return { sku: String(q[0] || '').trim(), cantidad: Math.max(1, parseInt(q[1], 10) || 1) };
    }).filter(x => x.sku);
    out.push({ id: String(d[i][0]), nombre: String(d[i][1]), items: items, precio: Number(d[i][3]) || 0,
               activo: d[i][4] === true || String(d[i][4]).toLowerCase() === 'true' });
  }
  return out;
}

function _combosPublicos() {
  const prods = {};
  listarProductos().forEach(p => { prods[p.sku] = p; });
  return _combos().filter(c => c.activo).map(c => {
    let normal = 0, quedan = c.items.length ? 999 : 0;
    const items = c.items.map(ci => {
      const p = prods[ci.sku];
      // Regla del combo: alcanzan tantos combos como el producto que menos alcance; si falta uno, se agota todo.
      quedan = Math.min(quedan, p ? Math.floor((p.stock || 0) / ci.cantidad) : 0);
      if (p) normal += p.precio * ci.cantidad;
      return { sku: ci.sku, nombre: p ? p.nombre : ci.sku, cantidad: ci.cantidad, imagen: p ? (p.imagenUrl || '') : '' };
    });
    quedan = Math.max(0, quedan);
    return { id: c.id, nombre: c.nombre, precio: c.precio, normal: _round2(normal), disponible: quedan >= 1, quedan: quedan, items: items };
  });
}

function apiCombosLista() {
  return { ok: true, combos: _combos() };
}

function apiCombosGuardar(u, p) {
  const nombre = _texto(p.nombre, 60);
  const precio = _round2(p.precio);
  const lista = Array.isArray(p.items) ? p.items : [];
  if (nombre.length < 2) return { ok: false, error: 'Ponle nombre al combo.' };
  if (lista.length < 2 || lista.length > 6) return { ok: false, error: 'Un combo lleva de 2 a 6 productos.' };
  let normal = 0;
  const partes = [];
  for (let i = 0; i < lista.length; i++) {
    const prod = obtenerProducto(lista[i].sku);
    const cant = parseInt(lista[i].cantidad, 10);
    if (!prod) return { ok: false, error: 'Producto no existe: ' + lista[i].sku };
    if (!(cant >= 1 && cant <= 10)) return { ok: false, error: 'Cada producto va de 1 a 10 piezas.' };
    normal += prod.precio * cant;
    partes.push(prod.sku + ':' + cant);
  }
  if (!(precio > 0)) return { ok: false, error: 'Pon el precio del combo.' };
  if (precio > _round2(normal)) return { ok: false, error: 'El combo debe costar igual o menos que comprar todo por separado (' + _money(normal) + ').' };
  const activo = p.activo !== false && String(p.activo) !== 'false';
  return _conCandado(() => {
    const s = _asegurarHoja(CONFIG.HOJAS.COMBOS, ['ID', 'Nombre', 'Items', 'Precio', 'Activo']);
    const d = s.getDataRange().getValues();
    const id = _texto(p.id, 30) || ('C' + Date.now());
    const fila = [id, _seguroCelda(nombre), partes.join('|'), precio, activo];
    let hecho = false;
    for (let i = 1; i < d.length; i++) {
      if (String(d[i][0]) === id) { s.getRange(i + 1, 1, 1, 5).setValues([fila]); hecho = true; break; }
    }
    if (!hecho) s.appendRow(fila);
    _log('COMBO', u.correo, nombre + ' ' + _money(precio));
    _invalidarCache();
    return { ok: true, id: id, combos: _combos() };
  });
}

// Convierte los renglones {combo:id} en productos sueltos con el precio del combo repartido.
// Los renglones normales se reconstruyen solo con sku y cantidad (el cliente no puede mandar precios).
function _expandirCombos(items) {
  const out = [];
  let combos = null;
  for (let i = 0; i < items.length; i++) {
    const it = items[i] || {};
    if (!it.combo) { out.push({ sku: it.sku || it.SKU, cantidad: it.cantidad || it.qty || 1 }); continue; }
    if (!_seccionEncendida('combos')) return { ok: false, error: 'Los combos no están disponibles por ahora.' };
    combos = combos || _combos();
    const c = combos.filter(x => x.activo && x.id === String(it.combo))[0];
    if (!c) return { ok: false, error: 'Ese combo ya no está disponible.' };
    const n = Math.max(1, Math.min(10, parseInt(it.cantidad || 1, 10) || 1));
    const lineas = [];
    let normal = 0;
    for (let k = 0; k < c.items.length; k++) {
      const prod = obtenerProducto(c.items[k].sku);
      if (!prod || !prod.activo) return { ok: false, error: 'El combo ' + c.nombre + ' no está completo ahora mismo.' };
      lineas.push({ prod: prod, cant: c.items[k].cantidad * n });
      normal += prod.precio * c.items[k].cantidad * n;
    }
    const objetivo = _round2(c.precio * n);
    let acum = 0;
    lineas.forEach((l, k) => {
      const monto = k === lineas.length - 1 ? _round2(objetivo - acum) : _round2(objetivo * (l.prod.precio * l.cant) / (normal || 1));
      acum = _round2(acum + monto);
      out.push({ sku: l.prod.sku, cantidad: l.cant, _monto: monto });
    });
  }
  return { ok: true, items: out };
}

// ---------- Premios y racha ----------
const PREMIO_COMPRAS = 6;

function _premioDe(correo) {
  const me = String(correo).toLowerCase();
  let ultimo = 0, canjeados = 0;
  const pr = _memoSS(CONFIG.HOJAS.PREMIOS);
  for (let i = 1; i < pr.length; i++) {
    if (String(pr[i][1]).toLowerCase() !== me) continue;
    canjeados++;
    const t = pr[i][0] instanceof Date ? pr[i][0].getTime() : 0;
    if (t > ultimo) ultimo = t;
  }
  const vt = _memoSS(CONFIG.HOJAS.VENTAS);
  const compras = {}, dias = {};
  for (let i = 1; i < vt.length; i++) {
    if (String(vt[i][2]).toLowerCase() !== me) continue;
    const ts = vt[i][1] instanceof Date ? vt[i][1] : null;
    if (!ts) continue;
    dias[_fechaIsoMx(ts)] = 1;
    if (ts.getTime() > ultimo) compras[String(vt[i][0]).split('-')[0]] = 1;
  }
  const n = Object.keys(compras).length;
  let racha = 0;
  let d = Date.now();
  if (!dias[_fechaIsoMx(new Date(d))]) d -= 86400000;
  while (dias[_fechaIsoMx(new Date(d))]) { racha++; d -= 86400000; }
  return { meta: PREMIO_COMPRAS, compras: Math.min(n, PREMIO_COMPRAS), listo: n >= PREMIO_COMPRAS, racha: racha, canjeados: canjeados };
}

function apiPremiosLista() {
  const lista = listarUsuarios().filter(x => x.activo).map(x => {
    const pr = _premioDe(x.correo);
    return { correo: x.correo, nombre: x.nombre, compras: pr.compras, meta: pr.meta, listo: pr.listo, racha: pr.racha, canjeados: pr.canjeados };
  }).sort((a, b) => (b.listo - a.listo) || (b.compras - a.compras));
  return { ok: true, meta: PREMIO_COMPRAS, personas: lista };
}

function apiPremiosEntregar(u, p) {
  const correo = _texto(p.correo, 120).toLowerCase();
  const cli = obtenerUsuario(correo);
  if (!cli) return { ok: false, error: 'No encontré a esa persona.' };
  return _conCandado(() => {
    if (!_premioDe(correo).listo) return { ok: false, error: 'Todavía no completa sus compras.' };
    const s = _asegurarHoja(CONFIG.HOJAS.PREMIOS, ['Fecha', 'Correo', 'Nota', 'Por']);
    s.appendRow([new Date(), correo, _seguroCelda(_texto(p.nota, 80) || 'Premio entregado'), u.correo]);
    _log('PREMIO', u.correo, 'Entregado a ' + correo);
    _invalidarCache();
    return apiPremiosLista();
  });
}

// ---------- Archivar agotados ----------
const AGOTADOS_DIAS = 30;

function _agotadosCandidatos(dias) {
  const ult = {};
  const vt = _memoSS(CONFIG.HOJAS.VENTAS);
  for (let i = 1; i < vt.length; i++) {
    const t = vt[i][1] instanceof Date ? vt[i][1].getTime() : 0;
    const sku = String(vt[i][3]);
    if (t > (ult[sku] || 0)) ult[sku] = t;
  }
  const limite = Date.now() - dias * 86400000;
  const pr = _memoSS(CONFIG.HOJAS.PRODUCTOS);
  const out = [];
  for (let i = 1; i < pr.length; i++) {
    const r = pr[i];
    if (!r[0]) continue;
    const activo = r[9] === true || String(r[9]).toLowerCase() === 'true';
    if (!activo || (Number(r[5]) || 0) > 0) continue;
    const u = ult[String(r[0])] || 0;
    if (!u || u > limite) continue;
    out.push({ sku: String(r[0]), nombre: String(r[1]), ultimaVenta: _fechaCortaMx(new Date(u)), fila: i + 1 });
  }
  return out;
}

function _archivarAgotados(correo, dias) {
  return _conCandado(() => {
    const lista = _agotadosCandidatos(dias);
    const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.HOJAS.PRODUCTOS);
    lista.forEach(x => { s.getRange(x.fila, 10).setValue(false); });
    if (lista.length) _log('AGOTADOS', correo, 'Archivados: ' + lista.map(x => x.sku).join(', '));
    _invalidarCache();
    return { ok: true, archivados: lista.map(x => ({ sku: x.sku, nombre: x.nombre, ultimaVenta: x.ultimaVenta })) };
  });
}

function apiAgotadosRevisar(u, p) {
  const dias = Math.max(7, Math.min(365, parseInt(p.dias, 10) || AGOTADOS_DIAS));
  if (p.ejecutar === true || String(p.ejecutar) === 'true') return Object.assign(_archivarAgotados(u.correo, dias), { dias: dias, ejecutado: true });
  return { ok: true, dias: dias, ejecutado: false,
           candidatos: _agotadosCandidatos(dias).map(x => ({ sku: x.sku, nombre: x.nombre, ultimaVenta: x.ultimaVenta })) };
}

function _agotadosAuto() {
  if (!_seccionEncendida('agotados')) return;
  _archivarAgotados('sistema', AGOTADOS_DIAS);
}


// ============================================================
// §R  REPARTO Sam / Victor (solo lectura sobre ventas y deudas)
//  Todo es de Sam salvo los productos marcados en la hoja Duenos_Producto (de Victor).
//  Esto NO toca deudas, cobros ni la cuenta de nadie: solo suma Ventas.
//  Le toca a Victor = lo que se vendio de SUS productos a otras personas.
//  Lo que Victor se lleva de sus propios productos no se cobra ni se le paga.
// ============================================================
const HOJA_DUENOS = 'Duenos_Producto';
const HOJA_REPARTOS = 'Repartos';

function _duenosVictor() {
  const s = _asegurarHoja(HOJA_DUENOS, ['SKU', 'Dueno', 'Nota']);
  if (s.getLastRow() < 2) {
    s.getRange(2, 1, 2, 3).setValues([['COC-PET', 'victor', 'Coca PET 355'], ['CON-PET', 'victor', 'Coca PET 355']]);
  }
  const d = s.getDataRange().getValues();
  const set = {};
  for (let i = 1; i < d.length; i++) {
    const sku = String(d[i][0] || '').toUpperCase().trim();
    if (sku && String(d[i][1]).toLowerCase().trim() === 'victor') set[sku] = true;
  }
  return set;
}

function _ultimoRepartoHasta() {
  const s = _asegurarHoja(HOJA_REPARTOS, ['Fecha', 'Desde', 'Hasta', 'Ventas_Sam', 'Ventas_Victor_a_otros', 'Victor_se_llevo', 'Le_toca_Victor', 'Le_toca_Sam', 'Quien']);
  const d = s.getDataRange().getValues();
  let ult = null;
  for (let i = 1; i < d.length; i++) { if (d[i][2] instanceof Date && (!ult || d[i][2] > ult)) ult = d[i][2]; }
  return ult;
}

function _calcReparto(desde, hasta) {
  const duenos = _duenosVictor();
  const victorMail = String(CONFIG.ADMIN_EMAIL).toLowerCase();
  const ventas = _memoSS(CONFIG.HOJAS.VENTAS);
  const sam = { total: 0, unidades: 0, prods: {} };
  const vic = { total: 0, unidades: 0, prods: {}, propio: 0, propioU: 0, otros: 0, otrosU: 0, personas: {} };
  for (let i = 1; i < ventas.length; i++) {
    const ts = ventas[i][1];
    if (!(ts instanceof Date)) continue;
    if (desde && ts <= desde) continue;
    if (ts > hasta) continue;
    const sku = String(ventas[i][3] || '').toUpperCase().trim();
    const monto = _round2(ventas[i][7]);
    const un = Number(ventas[i][5]) || 0;
    const nombre = String(ventas[i][4] || sku);
    const cliente = String(ventas[i][2] || '').toLowerCase().trim();
    const esV = !!duenos[sku];
    const lado = esV ? vic : sam;
    lado.total = _round2(lado.total + monto); lado.unidades += un;
    if (!lado.prods[sku]) lado.prods[sku] = { sku: sku, nombre: nombre, unidades: 0, monto: 0 };
    lado.prods[sku].unidades += un; lado.prods[sku].monto = _round2(lado.prods[sku].monto + monto);
    if (esV) {
      if (cliente === victorMail) { vic.propio = _round2(vic.propio + monto); vic.propioU += un; }
      else {
        vic.otros = _round2(vic.otros + monto); vic.otrosU += un;
        if (!vic.personas[cliente]) vic.personas[cliente] = { correo: cliente, unidades: 0, monto: 0 };
        vic.personas[cliente].unidades += un; vic.personas[cliente].monto = _round2(vic.personas[cliente].monto + monto);
      }
    }
  }
  const lista = o => Object.keys(o).map(k => o[k]).sort((a, b) => b.monto - a.monto);
  const personas = lista(vic.personas).map(x => { const us = obtenerUsuario(x.correo); x.nombre = us ? us.nombre : x.correo.split('@')[0]; return x; });
  return {
    sam: { total: sam.total, unidades: sam.unidades, productos: lista(sam.prods) },
    victor: { total: vic.total, unidades: vic.unidades, productos: lista(vic.prods), propio: vic.propio, propioUnidades: vic.propioU,
              otros: vic.otros, otrosUnidades: vic.otrosU, personas: personas },
    totalVendido: _round2(sam.total + vic.total),
    leTocaVictor: vic.otros,
    leTocaSam: sam.total
  };
}

function apiRepartoResumen(p) {
  const hasta = new Date();
  let desde = _ultimoRepartoHasta();
  const modo = p && p.modo === 'todo' ? 'todo' : 'ultimo';
  if (modo === 'todo') desde = null;
  const r = _calcReparto(desde, hasta);
  r.ok = true; r.modo = modo;
  r.desde = desde ? _fechaLargaMx(desde) : ''; r.hasta = _fechaLargaMx(hasta);
  r.productosVictor = Object.keys(_duenosVictor());
  return r;
}

function apiRepartoDueno(u, p) {
  const sku = _texto(p.sku, 40).toUpperCase().trim();
  if (!sku) return { ok: false, error: 'Falta el producto.' };
  if (!obtenerProducto(sku)) return { ok: false, error: 'Ese producto no existe.' };
  const deVictor = !!p.deVictor;
  return _conCandado(() => {
    const s = _asegurarHoja(HOJA_DUENOS, ['SKU', 'Dueno', 'Nota']);
    _duenosVictor();
    const d = s.getDataRange().getValues();
    let fila = 0;
    for (let i = 1; i < d.length; i++) { if (String(d[i][0]).toUpperCase().trim() === sku) { fila = i + 1; break; } }
    if (fila) s.getRange(fila, 2).setValue(deVictor ? 'victor' : 'sam');
    else s.getRange(s.getLastRow() + 1, 1, 1, 3).setValues([[sku, deVictor ? 'victor' : 'sam', '']]);
    _log('REPARTO_DUENO', u.correo, sku + ' -> ' + (deVictor ? 'Victor' : 'Sam'));
    return { ok: true, mensaje: deVictor ? 'Ahora es de Víctor.' : 'Ahora es de Sam.' };
  });
}

function apiRepartoCerrar(u, p) {
  return _conCandado(() => {
    const hasta = new Date();
    const desde = _ultimoRepartoHasta();
    const r = _calcReparto(desde, hasta);
    const s = _asegurarHoja(HOJA_REPARTOS, ['Fecha', 'Desde', 'Hasta', 'Ventas_Sam', 'Ventas_Victor_a_otros', 'Victor_se_llevo', 'Le_toca_Victor', 'Le_toca_Sam', 'Quien']);
    s.getRange(s.getLastRow() + 1, 1, 1, 9).setValues([[hasta, desde || '', hasta, r.sam.total, r.victor.otros, r.victor.propio, r.leTocaVictor, r.leTocaSam, u.correo]]);
    _log('REPARTO_CERRAR', u.correo, 'Reparto cerrado: Victor ' + _money(r.leTocaVictor) + ', Sam ' + _money(r.leTocaSam));
    return { ok: true, mensaje: 'Reparto cerrado. Desde ahora se cuenta de cero.' };
  });
}
