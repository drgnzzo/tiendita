# Estado — Tiendita v2

## Decisión (2026-11-21)
- **Sin PIN para nadie.** La web es solo tienda: todos entran con su correo y cuentan como clientes; nadie cambia inventario ni cobros desde la web.
- El trabajo diario (entradas, ajustes, conteo, cobros) se hace **en la hoja de Google**: menú TIENDITA > Trabajo diario. La seguridad es la de Google (solo quien tenga acceso a la hoja).
- Bandera `WEB_SOLO_TIENDA` en `apps-script/Código.gs` (true). Si algún día se quiere panel web con PIN: ponerla en false.

## Hecho
- Backend v2.1: libro de Movimientos, Pagos, cortes, modo tienda, hojas de trabajo (Entradas, Ajustes, Conteo, Cobros). 71 pruebas pasan; 2 pruebas de navegador (modo con panel y modo tienda) pasan. Simulador, no Apps Script real.
- GitHub: commit "Tiendita v2" subido (docs, apps-script, bats). Falta subir el cambio de modo tienda.

## Pendiente (lo hace el usuario, en orden)
1. Copiar los archivos del zip a `C:\Proyectos\Tiendita`, commit + push en GitHub Desktop, y doble clic a `TIENDITA.bat` (sube a Apps Script).
2. En la hoja: recargar; menú TIENDITA > Configuración inicial v2 (una vez); luego Trabajo diario > Preparar las hojas de trabajo si no se crearon.
3. Apps Script > Implementar > Nueva implementación (Aplicación web, Yo, Cualquier persona); copiar URL /exec.
4. Pegar la URL en `docs\js\config.js`; commit + push; `TIENDITA.bat`.
5. GitHub > Settings > Pages > main, carpeta /docs. (Regreso: carpeta / root.)
6. Conteo físico: hoja Conteo (Preparar CONTEO, llenar Contaste, Aplicar CONTEO).

## No probado
Apps Script real (menús, listas desplegables, Session), GitHub Pages.

## Admin web (2026-11-21)
- Usuario especial admin@tiendita.com con contraseña (mín. 8). Se pone en el Sheet: TIENDITA > Usuarios > Contraseña del admin web. Solo se guarda el hash.
- En la web, los demás (incluidos Victor y Samantha) siguen entrando solo con correo y cuentan como clientes.
- Pendiente: revisar el panel admin en el navegador con la URL real.

## Auditoría (2026-11-22)
- La tienda de los clientes es la de siempre (docs/: index, catalogo, perfil). El panel nuevo vive en docs/admin/ y se entra desde el mismo login con admin@tiendita.com.
- Probado con navegador simulado en móvil 390, tablet 820 y escritorio 1280: login, catálogo, compra, perfil, admin y sus 5 pestañas. Sin desbordes ni errores.
- Corregido: el catálogo público ya no muestra el costo; el logo pesaba 983 KB y ahora se usa el de 62 KB; se quitaron los archivos viejos duplicados de la raíz y el `_headers` de Cloudflare.
- Conocido: el perfil se pide solo con el correo (como siempre). Falta probar en vivo con Apps Script real.

## Panel admin ampliado (2026-11-22)
- Formularios más anchos y en columnas; el panel usa el ancho de la pantalla (header y contenido alineados).
- Producto nuevo desde el panel con "piezas que tienes ahora" (queda como ENTRADA en Movimientos). Botón también en Resumen, Inventario y dentro de Registrar compra.
- Anotar venta a un cliente (venta.admin) en Resumen y Cobros.
- Pestaña Reportes: mes, ventas, ganancia estimada, cobrado, por cobrar, ventas por día, top productos y top clientes (reporte.mes).
- El catálogo de clientes no muestra lo agotado ni el costo.
- _config.bat: TND_AUTO_DEPLOY=1 (el BAT actualiza la implementación; la cuenta de clasp es a.r.c.caos y ya está autorizada). Si la URL da 403, el BAT lo avisa.
- Falta: deshacer una venta por error, exportar el reporte, foto de producto desde el panel.

## Existencia y compras (panel admin)
- Productos e Inventario: botones "+ Sumar" (registrar compra) y "Quitar / ajustar" (quitar, agregar o dejar en número exacto; funciona con stock 0).
- Reportes: sección "Compras al proveedor" (gastado, piezas, por proveedor, cada compra, vendido menos comprado). Registrar compra suma las piezas al producto.
- Pendiente: correr TIENDITA.bat para publicar; probar en Chrome con datos reales.

## Regreso a la Tiendita de siempre (22/11)
- Todas las páginas fuerzan tema claro (`color-scheme: only light`): el navegador de Samantha las oscurecía y se veían rojo oscuro.
- Panel (/admin/): ya no tiene Tienda ni Cuenta propias; enlaza a catalogo.html y perfil.html originales. Un solo login (index.html). Pestañas: Resumen, Productos (inventario + editar), Cobros, Reportes, Usuarios.
- Formularios abren al instante (lista de productos en memoria). Panel a todo el ancho.
- La oscuridad que se veía venía de la extensión Dark Reader del navegador de Samantha (fondo #181a1b). Se agregó `<meta name="darkreader-lock">` en todas las páginas; si aún se ve oscuro, desactivar Dark Reader para drgnzzo.github.io.
- Panel rediseñado con contraste de tienda (bloques sólidos rosa/rojo/vino, títulos grandes). Pestañas: Resumen, Productos, Cobros, Reportes (+ Usuarios aparte). Lista de compras y movimientos pasaron a Reportes. Sin chips de filtro.
- Revisión con las skills de diseño (Tidwell, Johnson, Lupton, Müller-Brockmann, Pickering): estado del stock con palabra (Agotado / Quedan pocas), letra mínima 13 px, retícula de 8 px, títulos de sección sin fuente de exhibición. Auditoría estática de Apps Script: se corrigió escritura al final de Ventas y Movimientos sin asegurar filas (escrAsegurarFilas_). Pendiente de purgar (no se borró): _mismoDiaMx, inicializarBD, crearHojasAnalisis.

## Tema suave (contraste de fondos)
- Sin blanco puro: fondo #F4E1E6, tarjetas #FBEFF2; tienda original con tokens suaves (--blanco #FDF3F5). Un solo rojo (#C8151D) para acción principal, vino #5E0F24 para estructura.
- Botones en 3 niveles: rojo sólido / fondo rosa + vino / enlace. Bordes de campo 4.2:1. Cachés: app.css v10, styles.css v13, sw v19.
- Catálogo: tarjetas con más aire (112px icono, separador, nombre en 2 líneas fijo); icono por nombre del producto (coca→🥤, mazapán→🥜, sopa→🍜…) y foto si la columna Imagen_URL trae enlace https. styles.css v14, sw v20.
- Panel = mismo estilo que la tienda (header degradado, chips, tarjetas con borde negro, botones en pastilla, Archivo Black/Caveat/Inter). Menú "Panel" ahora aparece también en catálogo y perfil para admin (app.js). app.css v11, main.js v6, app.js v13, sw v21.
- Panel: CSS reescrito desde cero (una sola hoja, contenedor 1200px centrado, retícula de 8px, filas/tarjetas/botones/ventanas uniformes, celular con menú abajo). Resumen limita listas a 6 con "Ver todo". Cobros: botón "+ Anotar" por cliente (abrirVenta con cliente preseleccionado y total en vivo). app.css v12, views-admin v6.
- Orden único: productos por sección (Sopas→Snacks→Dulces→Helados→Bebidas→otras A-Z) y de la A a la Z; personas A-Z; deudas de mayor a menor; movimientos/pagos recientes primero. Catálogo sin botones de filtro (secciones con título y conteo). Panel en modo más oscuro (malva/vino); tarjetas hermanas a la misma altura; efectos sutiles (aurora, destellos, brillo en cabecera/botones, hover con luz). styles.css v15, app.css v13, views-admin v7, sw v22.

## Paleta "Dulcería de noche" (A + C)
- Paleta final: solo rosa, rojo y vino (sin morado). Tienda crema + rosa + vino; panel vino oscuro con acentos rosa. Sin ciruela/lila.
- Contraste revisado (texto >= 4.5, bordes >= 3.3). Correos largos en móvil ya no se encimen.

## Auditoría (corte de inventario) y móvil
- Pestaña "Auditoría" (solo admin): se cuenta todo, el stock queda igual a lo contado y se guardan hojas `Cortes_Inventario` (resumen) y `Corte_Detalle` (había/hay por producto). Lo que faltó se cobra a una persona (suma a su deuda al precio de venta) o lo absorbe la tienda. API: corte.cerrar / corte.lista / corte.detalle / corte.asignar. 5 pruebas nuevas.
- Móvil: pestañas en una fila deslizable, botones secundarios de cada fila pasan al menú ⋯, filas más compactas, roles plegados.
- Se subió la versión de views-admin.js que sí trae el orden por secciones (la de la carpeta estaba vieja).
- Pendiente: publicar con TIENDITA.bat (clasp push para las funciones nuevas del Sheet) y probar con datos reales.

## Auditoría móvil (cierre de versión)
- Revisión automática a 360/390/430/768 px: botones de al menos 44px, campos con letra de 16px (sin zoom en iPhone), nada fuera de pantalla, botón del chat movido a la izquierda para no tapar "Llevar".
- Pendiente para la siguiente versión: probar en celular real, fotos de productos, deshacer venta, recordatorios por WhatsApp, exportar reportes, lo más pedido.

## Revisión tras publicar (22/11 18:38)
- Hallazgo: el panel publicado no traía la pestaña Auditoría (views-admin.js viejo). Corregido y con versión nueva (views-admin v9, sw v27); hace falta correr TIENDITA.bat otra vez.
- Sheet sin errores en Logs. Las hojas Cortes_Inventario y Corte_Detalle se crean al hacer el primer corte.

## Paleta "Perla y rosa empolvado" (22/11 19:30)
- Blancos con tinte rosado (perla #F8ECEE), rosa empolvado #C98A9B en bordes y botones secundarios, bruma vino en el fondo del panel, un solo foco durazno #F7B29A (p. ej. "Por cobrar"), destellos azul hielo #EAF6FF en el brillo. Sigue sin morado. styles v19, app.css v18, sw v28.

## Estilos de color: Perla y Diamante (22-nov)
- Botón "Color" (toggle directo Perla↔Diamante, sin menú; sw v30) arriba en login, catálogo, Mi cuenta y panel admin (docs/tema.js). Elige Perla (rosa y vino) o Diamante (azul acero y marino, inspirado en Dialga).
- Preferencia guardada en el dispositivo (localStorage `tiendita.tema` y `tiendita.tema.u.<correo>`), no en el Sheet.
- Diamante se genera desde Perla: `python tools/generar_tema_diamante.py <carpeta>` -> styles-diamante.css y admin/css/app-diamante.css. Regenerar cada vez que cambie styles.css o app.css.
- Sin morado. SW tiendita-v29. Pruebas: 94 ok.

- Logo rehecho desde _orig_tmp/logo.png: aro completo y redondo (antes venia recortado). Archivos docs/logo-*.png y docs/admin/img/logo-*.png, refs con ?v=2, sw v31.

- Boton Color solo globo (sin texto). Contraste revisado en ambos estilos (script titles, saludo, corazon). sw v32.

- Panel Perla suavizado (menos magenta, fondo calido casi neutro, acentos cuarzo rosa/vino). sw v33.

- Catalogo escritorio: categorias en columnas, productos en fila compacta (sin scroll). Sin foto real: no se muestra icono ni emoji (solo nombre, stock, precio). sw v34.

## Reglas de orden aplicadas (22-nov)
- Gramatica: un nombre por cosa. "Corte" = cobros de la quincena; "Auditoria" = conteo de inventario. Saludo neutro ("Hola"), sin emojis ni corazones (iconos SVG en menus y asistente).
- Logica: Mi cuenta pone la deuda como protagonista; "Registrar compra" ya no se repite en Reportes (vive en Resumen y Productos).
- Retorica: subtitulos en letra normal y gris, no cursiva. SW v36.
- Pendiente (siguiente bloque): escala de 5 tamaños de letra, Reportes en secciones/pestanas, revisar Resumen vs Cobros (atajos duplicados).

- Catalogo sin foto: monograma con iniciales (sin emojis ni imagen generica). SW v37.

- Catalogo sin foto: dibujo de linea por categoria (sopas, snacks, dulces, bebidas, otro) en vez de iniciales. SW v38.

## Modo app en celular (23-nov)
- docs/app-movil.js (cargado en index, catalogo, perfil y admin): solo en pantallas tactiles; sin zoom (pellizco, doble toque), sin seleccion de texto ni menu al mantener presionado (los campos de escribir si). Viewport sin escala. En computadora no hace nada. SW v39. Pendiente: probar en celular real (iOS y Android).

## Codigos de barras (24-nov) - construido, APAGADO
- docs/escaner.js: lector por camara (BarcodeDetector en Android; lector propio EAN-13/EAN-8/UPC-A en iPhone; opcion de escribir el numero). Probado con filas sinteticas (60/60) y flujo en navegador.
- Interruptor: `var ACTIVO = false` al inicio de docs/escaner.js. En true el boton "Llevar" pasa a "Escanear": abre la camara y solo agrega al carrito si el codigo coincide con Codigo_Barras del producto. Producto sin codigo: avisa y no deja llevarlo.
- Panel admin ya tiene el campo "Codigo de barras" (nuevo/editar) y la hoja Productos la columna Codigo_Barras (H).
- Limite: la validacion es en la app, el servidor no exige el escaneo.
- Para encender: cargar todos los codigos, poner ACTIVO = true, subir escaner.js?v=2 y subir version de sw.js.

## Piezas existentes en "Editar producto" (25-nov, PC2)
- En el panel, al editar un producto hay un campo "Piezas existentes": se puede poner cualquier entero desde 0 (por ejemplo 0). Si cambia, el backend aplica la diferencia con `_moverStock` como **AJUSTE** (no es compra) y queda en Movimientos con "había N". El stock sigue siendo la suma de los movimientos.
- Backend (`apiProdGuardar`): recibe `stock` (nuevo) y `stockAntes` (lo que veía el panel). Valida entero 0 a 100000. Va dentro de `_idempotente` (reqId) y `_conCandado`. Si las piezas cambiaron mientras se editaba (venta o ajuste), responde `STOCK_CAMBIO` y no pisa nada. Si no se toca el campo, no se crea movimiento.
- Producto nuevo sigue igual ("Piezas que tienes ahora" = ENTRADA).
- Versiones: views-admin.js?v=11, main.js?v=12 (el panel no usa el SW). El service worker no cambió.
- 8 pruebas nuevas (a 0, subir, cuadra con Movimientos, negativos/decimales/texto, sin cambio, doble toque, cambio concurrente, sin sesión). Total: 102 pasan (simulador).
- Probado en Apps Script real (25-nov 11:25): dos ajustes quedaron como AJUSTE en Movimientos y Logs con usuario admin@tiendita.com.

## Escanear código en Editar producto + auditoría de dos sentidos (25-nov, PC2)
- Panel: en Editar/Nuevo producto, botón "Escanear con la cámara" pone el número leído en el campo Código de barras (o se escribe a mano en el lector). Usa `docs/escaner.js?v=2` (modo `alLeer`, ventana modal para quedar por encima del formulario). El modo de clientes (validar con `alAcertar`) sigue igual y sigue APAGADO (`ACTIVO = false`). Probado en navegador headless (Chromium): lee, rellena el campo y cierra; el lector queda por encima del modal. No probado con cámara real en Android/iPhone.
- Backend: un código de barras no se puede repetir en otro producto (`CODIGO_REPETIDO`; compara solo dígitos y sin ceros a la izquierda). 103 pruebas pasan.
- Versiones: views-admin.js?v=12, main.js?v=13, escaner.js?v=2 (solo el panel; catalogo.html y sw.js siguen con escaner.js?v=1, que quedó con el mismo código). Al prender el escáner de clientes, subir a ?v=3 en catalogo.html y sw.js como se acordó.
- Auditoría app <-> hoja:
  - Hoja -> app: bien. Cada llamada lee la hoja de nuevo (`_memoSS` solo dura una petición). El panel guarda la lista de productos en memoria hasta recargar o guardar; el ajuste de piezas manda `stockAntes` y el backend avisa si cambió.
  - App -> hoja: bien. Movimientos y Logs registran cada cambio (comprobado con datos reales).
  - Editar Productos a mano en la hoja: cambia el stock pero NO deja movimiento. Ejemplo real: MRC-CAM (Movimientos=4, Productos=8).
  - Movimientos empezó el 22-nov: 10 de 17 productos no tienen ningún movimiento (stock sin saldo inicial), así que "Verificar stock contra movimientos" marcará diferencias aunque no haya errores.
  - La hoja real no tiene las pestañas de trabajo (Entradas, Ajustes, Conteo, Cobros), ni Pagos, ni Cortes_Inventario/Corte_Detalle. Falta correr en la hoja: TIENDITA > Trabajo diario > Preparar las hojas de trabajo.
  - Logs sin errores. Los disparadores diarios (reporte y alerta de stock) corren.
- Propuestas pendientes de aprobación (tocan datos o comportamiento de la hoja): (1) saldo inicial: una fila por producto en Movimientos para que la suma cuadre con el stock actual; (2) registrar automáticamente en Movimientos lo que se edite a mano en la columna Stock de Productos (onEdit).

## Ediciones a mano y saldo inicial (25-nov, PC2)
- Nuevo `onEdit` (disparador simple, no se instala): si alguien cambia a mano la columna Stock de Productos, se anota un AJUSTE en Movimientos con la diferencia, el correo de quien editó y "había N". Pegar o rellenar varias celdas, o escribir texto, solo avisa en Logs (EDICION_MANUAL). Los cambios que hace la app no se anotan dos veces (onEdit no se activa con escrituras del script).
- Nuevo menú TIENDITA > Inventario > Saldo inicial (una vez): muestra la lista y, si se confirma, agrega una fila SALDO_INICIAL por producto para que la suma de Movimientos cuadre con el stock actual. No cambia ningún stock. Repetirlo no agrega nada.
- "Verificar stock" ahora comparte la misma cuenta y sugiere el saldo inicial cuando hay diferencias.
- 111 pruebas pasan.

## Encabezado unificado (28-nov)
- Catalogo, Mi cuenta y Panel comparten medidas: --ancho-pag 1400px, gutter 32px, nombre 22px Archivo Black, pestañas 14px/40px alto, botones del encabezado 13px/36px, h1 28px. Cuidar que todas las paginas carguen la misma version de styles.css (v=28) y el panel app.css v=25.

## Panel: orden visual y desglose de Cobros (28-nov, PC1)
- Filas con 10px de separación; botones/pestañas con esquina redondeada (10px) en vez de píldora; subnav en barra propia separada de la cabecera. app.css?v=27, main.js?v=17, views-admin.js?v=16.
- Nueva ruta `cobros.detalle` (admin y operador): compras pendientes por día + pagos. Botón "Ver desglose" en Cobros. 113 pruebas OK. Sin publicar: correr TIENDITA.bat.

## Fases A-D (28-nov, PC1) — sin publicar
- Tienda: esquinas 12px (botones/chips), chips de filtro activos con "quitar", "Lo más pedido esta semana" (backend `populares`, 14 días), "Repetir mi última compra", resumen previo en el carrito (debes hoy / esta compra / quedarías + medidor; bloquea si pasa el límite) y hoja de confirmación. styles.css?v=29, sw tiendita-v48.
- Panel: pestañas En venta / Agotados / Quedan pocos / Archivados con conteo; Reportes > "Descargar CSV del mes". app.css?v=28, main.js?v=18, views-admin.js?v=17.
- Premios/puntos: APAGADO (no construido) hasta orden del usuario. Escáner: apagado.
- 114 pruebas OK. Capturas probadas a 390/820/1440 px.

## Ejecucion automatica cada 5 minutos (28-nov, PC1) — NO probada en Windows todavia
- Archivos: AUTO-INSTALAR.bat (programa la tarea "TienditaAuto" cada 5 min), AUTO-DETENER.bat, _auto.bat, _auto_oculto.vbs (sin ventanas). Resultado en logs\auto_estado.txt y logs\auto.log.
- Reglas de _auto.bat: solo publica si hay cambios o commits sin subir; no corre si hay otra ejecucion, git ocupado, TIENDITA.bat abierto o archivos guardados hace <60 s; tras un fallo no reintenta hasta que cambie algo. Usa TIENDITA.bat subir (pruebas incluidas).


## Medidas unificadas tienda y panel (28-nov)
- Mismas medidas en tienda y panel: boton 44px (chico 40), campo 48px, esquinas 12/10, titulo 24px movil y 28px desde 640px, marca 18px movil y 22px, margen lateral 16/24/32 y ancho 1400px. El color del panel no cambia.
- Bloque 'Medidas unificadas' al final de docs/styles.css y docs/admin/css/app.css. Versiones: styles ?v=30, app.css ?v=29, sw tiendita-v49.
- Probado a 390/820/1440 sin desbordes. Falta ver en dispositivos reales.


## Revision con usuario real (28-nov, 17:10)
- Revisado en Chrome con la cuenta de Victor en la tienda publicada: entra sin contrasena; 'Lo que mas llevas', 'Repetir mi ultima compra' y 'Lo mas pedido' funcionan con datos reales.
- Arreglado: catalogo en escritorio dejaba una columna vacia a la derecha (columnas CSS); ahora cada categoria va en su columna y llena el ancho (2 columnas desde 700px).
- Arreglado: historial de Mi cuenta mostraba una fila por producto; ahora agrupa por compra (mismo sello del id) con total.
- Versiones: styles ?v=32, sw tiendita-v51.
- Hecho: 'Lo que mas llevas' y 'Lo mas pedido' se juntaron en una sola fila 'Para ti' (tus habituales primero, luego lo mas pedido de la semana hasta 6; clientes sin historial ven 'Lo mas pedido esta semana'). sw tiendita-v52.


## Uniformidad integral (28-nov, 18:50)
- Regla unica: todo lo que se toca mide 44px en celular y tablet (<=1024px o pantalla tactil) y 40px en escritorio; 'Llevar' siempre 44px. Letra minima 12px.
- Corregido: mi bloque anterior bajaba los botones chicos del panel a 40px en celular; ahora 44px. Reglas con mas especificidad (chips de categoria, Llevar, pill Salir, botones de stock) igualadas.
- Tablet (700-1023px): catalogo en 2 columnas con filas compactas, igual que escritorio (antes tarjetas gigantes).
- Versiones: styles ?v=35, app.css ?v=31, sw tiendita-v55.
- Auditoria automatica: scripts de revision en la carpeta de trabajo de la nube; resultado limpio en 390/820/1440 (sin desbordes, sin objetivos <44 en celular y tablet).


## Velocidad de la tienda (28-nov, 19:50)
- Medido en la tienda publicada (Chrome, cuenta real): catalogo 2.2 s y perfil 1.9 s, uno tras otro (~4 s). Las 8-10 s vistas antes incluian arranque en frio de Apps Script.
- Mejora 1: catalogo.html pide el perfil al mismo tiempo que el catalogo (antes esperaba). Ahorra ~2 s.
- Mejora 2: Codigo.gs guarda 'lo mas pedido' 10 min en CacheService (clave pop14:6); se borra en _invalidarCache, o sea en cada compra/venta. El catalogo ya no lee toda la hoja Ventas en cada visita.
- Prueba nueva: 'lo mas pedido se actualiza tras una compra'. 115 pruebas pasan. sw tiendita-v56.
- Por medir despues de publicar: tiempos reales con Chrome.


## Misma ampliacion en pantallas grandes (28-nov, 20:25)
- Causa de que tienda y panel se vieran de distinto tamano en monitores grandes: el panel tenia html{zoom:1.25} desde 1900px y zoom 1.5 desde 2400px y la tienda no. Ahora styles.css tiene las mismas dos reglas.
- Comprobado: a 1920 y 2560 px el contenido de tienda y panel ocupa el mismo ancho. styles ?v=36, sw tiendita-v57.
- Auto-publicacion confirmada: ultima subida 19:38 (11cd0a6), sin cambios pendientes en ese momento.

## Pestana Secciones del panel (28-nov, 21:30)
- Admin > Secciones: lista cada funcion con estado Prendida / Apagada / Por construir, boton Prender/Apagar (con confirmacion) y "Que falta para prenderla". Backend: rutas `secciones.lista` y `secciones.cambiar`, hoja `Secciones` (se crea sola), `catalogo` devuelve `secciones`.
- Todas nacen apagadas. Solo el escaner esta construido (aun sin conectar a la tienda); las otras 9 estan "Por construir": premios/racha, votos, combos, kiosco, ayuda, gastos, etiquetas, qr, agotados.
- Pendiente: conectar escaner al flag en catalogo.html y construir cada funcion (poner `construida:true` en SECCIONES_DEF al terminar). Tests: 121 ok.

## Rediseno visual 2026 (28-nov, 23:00)
- Tienda y Mi cuenta: sin contornos negros (linea fina + sombra suave), botones planos de un color, cabecera clara, titulos en Inter, tarjetas de producto con foto arriba (2/3/4/5 columnas segun pantalla; sin foto usa icono sobre fondo rosa). Fotos: columna Imagen_URL de Productos (enlace https).
- Pendiente: panel admin conserva su estilo (solo tamanos unificados); revisar en vivo y con fotos reales.

## Subir foto desde el panel (29-nov)
- Cloudinary cuenta vvayutqj, preset sin firma `tiendita` (carpeta tiendita). Panel > Productos > editar: boton "Subir foto"; reduce a 1200px, sube, guarda enlace con recorte 4:3 (c_fill,w_800,h_600,f_auto,q_auto) en Imagen_URL al guardar el producto. Respaldo: docs/fotos/SKU.jpg.
- Prueba real de subida OK (asset de prueba en carpeta tiendita, se puede borrar en Cloudinary).

## Scroll de mas en pantalla de entrada (29-nov)
- Causa: `min-height:100dvh` + zoom 1.25/1.5 en pantallas grandes hacia la pagina mas alta que la ventana. Se compensa con `calc(100dvh / zoom)` en .page/.login y body del panel. Medido: login 1920/2560/1440 sin scroll.

## Las 9 funciones construidas, todas APAGADAS (29-nov)
- Construidas y probadas (132 pruebas ok): premios y racha (6 compras = 1 premio, el admin lo entrega), votos ("Lo que piden"), combos, kiosco (`?kiosco=1`, letra grande, cierra sesion a los 75 s sin tocar), ayuda de 3 pasos (1a visita + enlace "Como funciona"), gastos, etiquetas con codigo de barras (EAN-13 interno), QR de la tienda, archivar agotados (30 dias, corre con el reporte diario). Escaner ahora sigue el flag `escaner`.
- Panel: Secciones muestra todas como construidas; cada una tiene boton "Abrir" (gastos, etiquetas, qr, combos, premios, agotados). Tienda: `docs/extras.js` + bloque EXTRAS en styles.css. Con el flag apagado no aparece nada (probado).
- Verificado en simulador a 390 y 1440 px con todo prendido: sin desbordes ni errores; compra de combo suma a la deuda.
- Pendiente del usuario: subir fotos, decidir cuando prender cada seccion, confirmar 6 compras y 30 dias, tablet para kiosco, codigos de barras antes de prender escaner.
- Versiones: styles ?v=41, admin app.css ?v=36, views-admin ?v=21, sw tiendita-v67.

## Fotos de productos en Cloudinary (29-nov)
- 16 productos con foto en Imagen_URL (todos menos el combo COM-TRI). Formato unico: se recorta el borde, el producto se centra a 700 px dentro de un lienzo blanco de 900x900 (`e_trim:10/c_fit,w_700,h_700/c_pad,w_900,h_900,b_white/f_auto,q_auto`). Mismo formato en el boton "Subir foto" del panel. La tienda muestra la foto completa (object-fit contain sobre blanco).
- Las fotos salieron de busquedas de imagenes de cada producto (no son fotos propias); conviene reemplazarlas con fotos de la tienda cuando se pueda. Versiones: styles ?v=42, views-admin ?v=22, sw v68.

## Margen en fotos y miniaturas en el panel (29-nov, 14:50)
- Tienda: la foto se ve completa (contain) con margen blanco extra de 4% ademas del lienzo 900x900 de Cloudinary. Panel > Productos: miniatura de 52 px junto a cada producto (cuadro punteado si no tiene foto).
- Versiones: styles ?v=43, app.css ?v=38, views-admin ?v=24, sw tiendita-v69.

## Ventana de bienvenida (29-nov, 17:40)
- Seccion nueva `bienvenida`. Al entrar (una vez por sesion) el cliente ve cuanto le queda para gastar (limite - deuda) y dos tarjetas: lo que mas compra (historial) y lo ultimo que llevo (si es el mismo producto, el segundo mas comprado). Tocar una tarjeta hace el mismo flujo de "Llevar" y abre el carrito con el producto agregado. Solo para clientes con historial; solo productos con stock.
- Codigo: extras.js (bienvenida) + mostrarBienvenida en catalogo.html + bloque CSS .bienv. Probado en simulador 390 y 1440. 132 pruebas ok. styles ?v=44, extras ?v=2, sw v70.
- Prendida por peticion del usuario (fila en la hoja Secciones).

## Color de vuelta con la paleta de Perla Reluciente / Diamante Brillante (29-nov, 22:10)
- Queja: la tienda quedo muy blanca. Ahora: cabecera con degradado rosa perla -> rosa oscuro, fondo con degradado hasta #E7ABBD (rosa de Perla Reluciente segun Bulbapedia, esquema BDSP), tarjetas y chips con tinte rosa, titulos de color.
- Diamante: el generador usa hue 197 (celeste #85D2EE de Diamante Brillante) en vez de 214. Corre `python3 tools/generar_tema_diamante.py .` tras tocar estilos.
- Tambien: ventana de bienvenida prendida en la hoja Secciones; foto de la ventana sin marco oscuro. styles ?v=46, sw v72.

## Catalogo en mosaico (29-nov, 22:40)
- La lista de tarjetas ahora es un tablero por categoria: foto grande, nombre y precio abajo, boton redondo "+" para llevar (icono de escaner si esta prendido). Tamanos variados (`.tile--b` grande 2x2, `--w` ancho, `--t` alto, chico): lo que el cliente mas lleva o mas se pide sale grande; el resto alterna. Categorias con menos de 3 productos salen parejas. Efectos: sube al pasar el cursor, zoom suave a la foto, entrada escalonada (se apaga con "reducir movimiento").
- Codigo: renderCatalogo en catalogo.html (asignarTamanos, arteTile, tarjeta) + bloque MOSAICO en styles.css. Probado en simulador a 390 y 1440 con 21 productos. styles ?v=48, sw v73.

## 29-nov (noche) - Tablero unico y popup
- Catalogo: un solo tablero continuo (filas finas, `grid-auto-flow: dense`), tamanos mezclados (s/t/w/b) repartidos en toda la lista; cada cuadro lleva una etiqueta con su categoria. Se quitaron las secciones separadas.
- Fallback de foto rota: ahora reemplaza solo la imagen (antes borraba todo el cuadro).
- Popup de bienvenida: la marca de "ya visto" (sessionStorage) se borra al iniciar sesion, asi sale en cada entrada.
- styles.css ?v=49, sw tiendita-v75.

## 29-nov (noche) - Mascota (stickers)
- `docs/mascota/<clave>.webp`: 15 poses transparentes cortadas de la hoja de stickers. Claves: asomado, pulgar, abrazo, senala, duda, idea, corazones, lupa, laptop, megafono, saluda, ofrece, cadera, lista, dormido.
- Uso: `tiendita_mascota.img('clave', 'clase')` (extras.js). Hoy: popup de bienvenida (abrazo, esquina inferior izquierda), busqueda sin resultados (lupa), carrito vacio (duda), compra lista (pulgar). Sin emojis en el estado vacio.
- sw tiendita-v76, extras.js ?v=3, styles ?v=50.

## 29-nov (noche) - Pato en inicio y popup
- Popup de bienvenida: `corazones` volteado (mira a la derecha), grande, esquina inferior derecha.
- Pantalla de inicio (`docs/pato-inicio.js`): el logo hace movimientos al azar (ladea, salta, gira, late, mueve), suelta corazones (SVG) y cada 9-16 s un sticker (saluda, pulgar, idea, corazones, megafono, ofrece, senala) se asoma por la orilla izquierda o derecha. Se apaga con "reducir movimiento".
- styles ?v=52, sw tiendita-v78.

## 29-nov (noche) - Pato vivo en inicio
- `docs/pato-inicio.js` rehecho: el aro de TIENDITA (SVG fijo) se queda y el pato de adentro cambia de pose al azar cada 4.5-8.5 s (13 poses). Animacion a 12 cuadros por segundo (respira, se bambolea, tiembla como dibujo a mano; al cambiar de pose se achata y rebota). Con `corazones` y `abrazo` suelta corazones. Se apaga con "reducir movimiento" (queda el logo normal).
- Se quitaron las visitas desde la orilla. styles ?v=53, pato-inicio.js ?v=2, sw tiendita-v79.

## 29-nov (noche, tarde) - Tablero sin huecos, panel LED, tarjeta del cliente, patos suaves
- Tablero: piezas colocadas con algoritmo (primer lugar libre) y los huecos se rellenan con cuadros de pato animado (respiracion suave) o datos. Tamano segun lo que MAS compra este cliente (`cuentaCompras`); sin historial, lo mas pedido de la semana. Se recoloca al cambiar de columnas (resize).
- Panel LED (`.led`): cinta infinita lenta con lo mas pedido de la semana (global); NO se detiene al tocar (si lo alcanzas lo llevas). Se quito la fila "Para ti".
- Todo centrado: titulo, cuenta, categorias, ayuda. Tarjeta "Hola, <nombre>" grande con color y pato.
- Asistente: globo 72 px abajo a la derecha (sube si hay barra del carrito), panel mas grande, pato con poses segun lo que escribes (lupa) / espera (duda) / respuesta (pulgar).
- Patos de ambiente: asoman por el borde (abajo/izq/der) cada 14-28 s (extras.js ambiente).
- Pato de inicio: respiracion suave y giro de papel al cambiar de pose (sin temblores); estilos clave en linea para no depender del cache.
- Investigacion Paper Mario: sprites planos en mundo 3D, giro de canto al voltear, animacion por cuadros clave; aplicado como giro de papel.
- styles ?v=58, extras ?v=5, pato-inicio ?v=4, sw tiendita-v84.

## Una sola pantalla (29 nov)
- La pagina nunca hace scroll general (html/body overflow hidden, alto = --alto-pantalla compensado por zoom). Solo scrollea `.app-main` (tienda/perfil) y `.pagina` (admin). Verificado en mock a 390/820/1440/1920/2560: scrollHeight == innerHeight. styles ?v=60, admin app.css ?v=39, sw v87.

## SAM, la mascota viva (29 nov)
- `docs/sam.js` (cargado en catalogo, perfil y admin): SAM camina, corre, salta entre tarjetas, se asoma, se cuelga, sale de una caja, trepa escalera; huye si el mouse se le acerca rapido; clic = saludo, 3 clics = mareo; se arrastra (cuerda) y cae; celebra al agregar al carrito; en el chat lleva al cliente al producto preguntado (`tiendita_sam.llevarA`). Se oculta con popups/kiosco y respeta "reducir movimiento".
- 36 stickers nuevos en `docs/mascota/` (cortados de `mascota-hojas/hoja-sam-1-poses.png` y `hoja-sam-2-movimiento.png`, originales guardados). Popup de bienvenida usa pose al azar.
- Pendiente: verificar en vivo (zoom 1.5 a 2560px, admin), afinar frecuencia si estorba.
- Inicio: `docs/desfile.js` (cada 9-22 s cruza por abajo mama pato con 4 patitos, mismos stickers de SAM, a veces a la derecha, a veces a la izquierda). sw v90.
- Patos sin giro: `docs/pato-secuencia.js` (respira y llega a otra pose con secuencias: agacharse-saltar-caer, caminar en su lugar o susto). Lo usan el pato del inicio y el de la tarjeta "Hola, <cliente>". Sin voltear ni rotar.
- Catalogo: el tamano sigue dependiendo de las compras del cliente, pero el LUGAR se mezcla en cada visita (semilla por carga). Los rellenos del tablero ya no llevan pato (solo dato); el unico pato suelto es SAM. sw v93.

## 30-nov (PC1) — pato calmado, SAM que duerme, encabezado compacto
- pato-secuencia.js: cambios de pose con desvanecido suave (sin salto/paso/susto), cada 9-15 s; respiracion mas leve.
- desfile.js: ciclo de caminata de 10 dibujos (docs/mascota/sec/cam_02..11), mira a la derecha (se voltea al ir a la izquierda).
- sam.js v3: globos siempre con accion (chat / Mi cuenta), hablan poco; mas descansos; duerme tras ~10 s sin actividad (Zzz) y despierta con cualquier movimiento; repisas dibujadas quitadas de borde/cuelga/trepa/sentado/sentado_ok y alineadas al borde real de la tarjeta (tabla APOYO).
- Catalogo: titulo + buscador + categorias en una sola fila (styles.css v62).
- Hojas nuevas guardadas en mascota-hojas/hoja-sam-3..9.png. Hojas con repisa/pilar dibujados (salto sobre pilar) no se usan; pendiente pedir versiones sin utileria.

## 30-nov (PC1, noche) — correccion en admin y patitos que reaccionan al mouse
- BUG corregido: en /admin/ sam.js pedia ./mascota/... (404, imagenes rotas = "parpadeos"). Ahora calcula la carpeta desde donde se carga el script (sam.js v4).
- desfile.js v3: los patitos se asustan y se apartan si el mouse/dedo pasa cerca (brinquito con el dibujo "susto"), y regresan con su mama.
- Auditoria en copia local: admin sin errores en 390/820/1366 (Resumen, Productos, Cobros, Reportes, Secciones, Usuarios).
- Pendiente: hoja de animacion tranquila del pato del logo (respirar 8, parpadeo 4, ladear 8, sonrisa 6) y sprites de pato volando (aun no existen).
- 30-nov (despues): pato-secuencia.js v3 admite animaciones de cuadros (opcion anims). Pato del inicio: risa (11) y guino (10); pato de la tarjeta "Hola": rasca (16), con desvanecidos al entrar y salir. Cuadros en docs/mascota/sec/. SAM duerme tras ~20 s sin actividad (antes 10). sw v96.

## 30-nov (noche) - SAM solo promete lo comprobado
- Regla: SAM no dice nada que no este probado. Globos con accion: "¿Cuanto debo?" y "¿Cuanto me alcanza?" (envian la pregunta al chat y muestran la respuesta real), "Mira tu cuenta" (perfil), "Vuelve al catalogo" (en perfil). Se quito "Pideme algo en el chat". En admin SAM no habla. Si la pagina no tiene el chat, no ofrece preguntas.
- Bug viejo del chat corregido (Codigo.gs procesarBot): "cuanto" se confundia con "cuenta" y "cuesta" con "resta", asi que "cuanto cuesta X" y "cuanto me alcanza" contestaban deuda/saldo. Ahora la palabra exacta manda sobre la parecida. Pruebas nuevas en tests/run.js (138 pasan).
- catalogo.html: window.tiendita_preguntar(q) abre el chat y envia la pregunta. sam.js expone frase()/dice() para pruebas.
- SAM con contorno blanco de sticker (4 drop-shadow blancos + sombra suave) en todas las poses. Versiones: sam.js v6, sw tiendita-v97.
- Prueba extremo a extremo en mock: tocar cada globo -> resultado correcto (deuda 286, disponible 214).
- Pendiente: contorno blanco tambien en patos del hero/login/desfile (no pedido aun); _to_delete/prueba_sam_bot.js se puede borrar.
- 30-nov noche: contorno blanco de sticker tambien en patos del login, hero, desfile, chat, ambiente y tarjetas (styles.css v63, styles-diamante.css v62, desfile.js v4, sw tiendita-v98). Probado en mock (login y catalogo, sin errores de consola).
- 30-nov noche (login): el pato del logo ya no se desvanece entre poses. Usa 30 cuadros reales (docs/mascota/logo/l_01..l_30: 1-8 respirar, 9-16 parpadeo, 17-24 ladear, 25-30 sonrisa) a 12 cuadros/s: quieto 3.5-7 s, un movimiento, quieto otra vez, sin repetir el mismo dos veces. Corazones: salen diminutos del pato y crecen hacia toda la pantalla (4 estilos al azar, rumbo/tamano/distancia distintos cada vez); hay una rafaga al cargar (mini intro) y otra con la sonrisa. Desfile de patitos: el cuadro depende de la distancia recorrida (pies sin patinar) y cada patito con fase propia. pato-inicio.js v8, desfile.js v5, sw tiendita-v99. Probado en mock; falta verlo en vivo. pato-secuencia.js ya no se usa en login (sigue en el hero).
- 30-nov noche: INTRO DEL BESO en el login (docs/intro-beso.js v1 + mascota/beso/b_01..08): el pato lanza un beso, el corazon crece hasta llenar la pantalla de rosa y se desvanece al login; luego salen los corazones. Una vez por sesion (?intro=1 la fuerza); tocar la pantalla la salta; sin movimiento reducido. Referencia: hoja de 15 cuadros del usuario (cuadros 9-15 recreados en codigo). pato-inicio v9, sw tiendita-v101.
- Catalogo: al agregar un producto el boton suelta 7 corazoncitos (pop de recoger), probado en mock; no cambia el carrito.
- Investigacion Wario World / Pokemon: solo resultados generales (Wario World = coleccion por niveles; Pokemon = menu rapido y cajas accesibles desde el menu). Sin documento aun. Pendiente: analizar menus de Wario World (todas sus versiones) y Pokemon (el actual) a fondo.
- 30-nov: intro del beso mas discreto: el pato mide como maximo 190 px (antes 420). intro-beso.js v4 (el pato del beso sale sobre el icono del logo; colores suaves: fondo translucido con desenfoque, rosa pastel, corazon claro), sw tiendita-v103. Regla del usuario: el estilo es discreto y util, nada gigante.
- 30-nov: intro-beso.js v5 / sw tiendita-v105: la capa nunca bloquea (deja pasar clics; cualquier toque o tecla la quita). Probado: se puede escribir en el correo durante el intro y en pantalla grande (zoom).
- 30-nov (login, pato central): repertorio ampliado con los mismos 30 cuadros (11 movimientos: parpadeo doble, ladear con pausa, ladear espejo, sonrisa con pausa, combos); reacciona al raton (pasar por encima) y al clic/toque con corazones fluidos (solo transform/opacidad, tope 40 vivos; peor cuadro 17 ms en prueba) ; coordenadas corregidas para pantallas con zoom (intro y corazones). pato-inicio.js v12, intro-beso.js v6, sw tiendita-v108. Las poses/animaciones viejas del login (13 stickers, risa, guino, salto) NO se borraron: siguen en docs/mascota y las usan el hero del catalogo y SAM; el login ya no las usa.
- Pendiente: el usuario dice que no ve patitos abajo ni arriba (desfile / ambiente) en la pagina en vivo: no se pudo verificar en vivo (Chrome desconectado); en la prueba local el desfile y el ambiente aparecen.

## 30-nov (PC1) — Panel de admin rediseñado + tocar producto = agregar
- Panel admin: tema claro como el catálogo (fondo rosa, tarjetas blancas con sombra suave, sin bordes gruesos, pestañas en pastilla, botones rosa); bloque "REDISEÑO" al final de `docs/admin/css/app.css`; Diamante regenerado con tools/generar_tema_diamante.py. Versiones: app.css v40, diamante v38, sw v109.
- Catálogo: tocar foto o nombre del producto = botón de agregar (respeta modo escáner).
- Pendiente: confirmar en vivo; revisar patitos abajo/arriba (el usuario dice que no se ven); Wario/Pokémon.

## 30-nov (PC1, 2) — Vida discreta
- Patos de ambiente: alternan lado (nunca el mismo dos veces), 1.5x más rápidos, y si el mouse llega al borde izq/der se asoma por ese lado (extras.js v8).
- Desfile 1.5x más rápido (desfile.js v6). SAM dormido: sprite dormido.webp, respiración + balanceo lento y Z que suben (sam.js v7; `tiendita_sam.dormir()` para probar).
- Catálogo: cada 9–20 s UNA sola foto de producto hace un gesto sutil (balanceo/giro/destello/sacudida). Sin animación si reduce-motion.
- Versiones: styles v64/diamante v63, sw v110.
- SAM camina con los 10 cuadros cam_02..11 según distancia (sam.js v8). Rascar/reír/guiñar aún no conectados.
- Letrero LED 1.5x más rápido (48 px/s).

## 30-nov (PC1, 3) — Siesta, sin selección, corazones sin límite
- Siesta (docs/siesta.js v1, solo catálogo y perfil): tras 20 s sin actividad (`?siesta=N` para probar con N s) se van durmiendo hasta 4 patitos abajo, uno cada 6 s; 3 tipos (sentado, tumbado, costado) con fotogramas ORIGINALES en docs/mascota/siesta/ (78). Al mover/tocar se despiertan estirándose y se van. Hojas originales guardadas en fuentes/mascota-hojas/.
- Sin selección de texto/imágenes en la tienda (styles.css v65); campos de texto sí.
- Patito del login: clics sin límite (cada clic suelta corazones; se retiran los viejos si hay >150).
- Letrero LED 1.5x más rápido. Versiones: styles v65/diamante v64, sw v112, admin css v41/39.

## 30-nov (PC1, 4) — Título interactivo estilo Mario Paint + SAM más útil
- Login: cada letra de TIENDITA hace algo distinto al tocarla (encoge/crece, invierte colores, parpadea, gira, brinca con corazones, se bambolea, estalla en estrellas, brilla). Una estrella cruza de vez en cuando; si se toca, llueven estrellas. docs/titulo-interactivo.js v1. Sin sonido.
- SAM: si la deuda ya es ≥80% del límite, su frase lo dice con el % real y ofrece "¿cuánto me alcanza?" (sam.js v9). sw v113.
- Ideas Mario Paint pendientes (sin hacer): sellos de patitos, minijuego de moscas, lienzo.
- (4b) Se quitó el carrito/estrella viajera (muy "videojuego"). Letras del título: solo efectos sutiles (T estalla en iconos de productos). Nuevo en todas las pantallas: botones/chips se hunden y rebotan al toque (styles v66), el logo del encabezado salta con un corazoncito (extras v9). sw v115.
- (4c) Intro del beso aligerado (intro-beso v7): sin desenfoque de fondo ni resplandor sobre el corazón gigante (causaban trabas en pantallas grandes); rosa más corto. Grabado y revisado en copia a 2554x1377. Chrome desconectado, no verificado en vivo. sw v116.
- (4d) Login con más vida (titulo-interactivo v3): tarjeta entra suave, patito se asoma por los lados cada 12–24 s, al escribir el correo suben corazoncitos. sw v117.

## 1-dic (PC1, noche) - desfile v7, transicion de SAM, documentos base
- Desfile de patos (desfile.js v7): 5 rutas distintas (suelo, ola, diagonal, pared, techo) que no se repiten seguidas; los patitos marcan los pasos con ciclo de 10 fotogramas.
- SAM (sam.js v11): al cambiar de pose (con signos, lupa, etc.) deja un fantasma de la pose anterior que se desvanece y un pequeno rebote, para que no brinque de una a otra. Se mezclo con el cambio de PC2 (tocar a SAM mientras habla abre el chat).
- Nuevo documentacion/MANUAL_PROYECTO.md (base provisional: marcar [VERIFICAR]) y documentacion/IDENTIDAD_CORPORATIVA.md (propuestas de mision/vision/valores por aprobar). Nueva tools/coherencia.js (alertas de incoherencia: node tools/coherencia.js).
- Siesta y patos que se asoman: ya apagados por PC2. sw v103. Pruebas: 141 pasaron.
- Automatico: AUTO-INSTALAR.bat corre _auto.bat cada 5 min; _auto.bat ahora escribe logs\auto_vivo.txt (latido). Falta instalarlo en PC2.

## 1-dic (PC1, 21:30) - correcciones de patos
- Desfile v8: la diagonal ahora sigue hasta salir por arriba (antes desaparecia a medio camino); los patitos se pueden agarrar, arrastrar y soltar (vuelven al camino y siguen).
- SAM v13: puente entre poses APAGADO (causaba un tiron rapido de lado a lado al cambiar de pose). Para suavizar se usaran fotogramas intermedios reales, no fantasmas. sw v105.
- Login: fondo suave de boulevard (calle, edificios, arboles, farolas) en lineas rosa muy tenues: docs/fondo-boulevard.svg, capa .login__fondo en index.html (opacity .13). Para quitarlo: borrar el div login__fondo. sw v106.

## 1-dic (PC1, 22:00) - toque a SAM, teclado, ritmo
- SAM v14: un toque a SAM ya no agrega al carrito lo que hay detras (se traga el clic siguiente, touchend sin clic). Menos quieto: pausas 2-3 veces mas cortas y mas paseos/carreras/escaladas.
- Teclado del celular: meta viewport con interactive-widget=overlays-content en las 4 paginas (el teclado se encima, ya no empuja la pantalla; Chrome/Android; iPhone ya no empujaba). sw v107.

## 6-dic (PC1) - la automatica tambien baja
- _auto.bat ahora hace git fetch cada vuelta y, si GitHub trae cambios de otra PC (ATRAS>0), corre TIENDITA.bat subir (que baja y une). Antes solo subia cambios locales.
