# Relevo PC2 (2026-11-25)

## Hecho en PC2
- Carpeta puesta al día con GitHub (759d0bc) usando TIENDITA.bat. El aviso de "chocan" fue falso: el .bat se reemplazó a sí mismo mientras corría; el pull sí entró.
- "Piezas existentes" en Editar producto: publicado con TIENDITA.bat (28d2f9fbc1) y probado en vivo: quedan AJUSTE en Movimientos.
- Botón "Escanear con la cámara" en Editar/Nuevo producto (docs/escaner.js?v=2, views-admin v12, main v13). Un código de barras ya no se puede repetir. 103 pruebas pasan.
- Registro automático de ediciones a mano del Stock (onEdit) y menú Saldo inicial: hechos, 111 pruebas pasan. Ver ESTADO.md.
- Auditoría app <-> hoja: ver ESTADO.md, sección del 25-nov. Resumen: la app lee y escribe bien en la hoja; lo que se edite a mano en Productos no deja movimiento.

## Pendiente
1. Correr TIENDITA.bat para publicar el botón Escanear y el código único.
2. En la hoja: TIENDITA > Trabajo diario > Preparar las hojas de trabajo (faltan Entradas, Ajustes, Conteo, Cobros).
3. Tras TIENDITA.bat: en la hoja, recargar y correr TIENDITA > Inventario > Saldo inicial (una vez); luego Verificar stock debe decir que todo cuadra.
4. Conteo físico para arrancar el stock cuadrado (Coca Lata COC-355 dice 12 sin ningún movimiento; Sopa Nissin Mix 4 vs 8).
5. Cargar los códigos de barras de todos los productos; luego prender el escáner de clientes (ACTIVO = true, escaner.js?v=3, sw.js).

## Notas
- Claude no puede correr git ni terminal en PC2: el commit lo hace el paso "Guardar" de TIENDITA.bat.
- Si un comando de Git deja un .lock, moverlo a otro nombre dentro de .git, no borrarlo.
- Cuidado: los archivos del proyecto usan saltos de línea de Windows (CRLF); conservarlos al editar.

## 26-nov
- Panel admin (archivar, pestañas En venta/Archivados, reportes) aplicado a mano sobre el parche de PC1; se mantuvo "Piezas existentes". Arreglo de TIENDITA.bat (copia temporal). Falta correr TIENDITA.bat.

## 27-nov (cierre en PC2)
- Falta correr TIENDITA.bat en PC2 para publicar catalogo v27, admin css v24 y sw v45. Luego en PC1: correr TIENDITA.bat primero (baja todo) y leer relevo/BITACORA.md.
- En la hoja: TIENDITA > Inventario > Saldo inicial (una vez), Verificar stock, y luego Productos > Contar inventario.


## 1-dic (PC2) - ojo, lee esto
- Login sin teclado automatico; la intro del beso tapa el login hasta terminar y lo muestra con fundido (intro-beso v8). Sin patos que se asoman (extras.js ambiente apagado) ni siesta (apagada). Tocar a SAM mientras habla abre el chat (sam v10). Ventana Editar producto del admin centrada (admin css v40/v38). Chat: sin costo, nada de Claude.
- NUEVO reporte especial por cliente: hoja "Reportes_Cliente" (Correo, Titulo, SKUs, Activo), se crea sola con la fila de victor.walmart.04@gmail.com (COC-PET y CON-PET). El perfil muestra lo que se llevo desde la ultima vez que su cuenta llego a cero (un Pago que deja la deuda en 0 lo reinicia). Codigo en Codigo.gs (_reportesClienteDe, apiPerfil.reportes), docs/perfil.html (renderReportes), 139 pruebas pasan. Para otra persona: agregar fila en la hoja.
- sw.js tiendita-v101.
- Accidente: la bitacora (relevo/BITACORA.md) se pisó con una copia vieja del 27-nov en la carpeta de PC2. Se restaura con RESTAURAR-BITACORA.bat (git checkout HEAD) ANTES de correr TIENDITA.bat. Si la bitacora ya trae entradas del 28 al 30-nov, esta bien.
- Ojo PC1: sus versiones nuevas (pato-inicio v13, extras v9, sam v9, titulo v3) no estaban en GitHub; correr TIENDITA.bat en PC1 antes de tocar index.html, extras.js y sam.js.
- 1-dic 13:25 PC2: reporte de Victor en perfil.html ahora resta: deuda actual - piezas de las dos Coca Pet 355 a precio de venta = deuda real (solo informativo, no toca la cuenta). Nuevo en el admin: Editar producto muestra "Corte actual" (lo vendido que aun no se cobra, por persona) con la accion prod.corte (solo lectura; admin y operador). views-admin.js?v=25, admin css v41/v39, sw tiendita-v102, 141 pruebas pasan. En carpeta, SIN publicar: correr RESTAURAR-BITACORA.bat y luego TIENDITA.bat.
- 1-dic 16:25: lo anterior YA esta publicado (TIENDITA.bat 14:24, GitHub 980c73a810, Apps Script @91). La bitacora ya se restauro.

## 4-dic (PC2) - correcciones desde el iPhone
- intro-beso.js v9: el pato del beso queda centrado sobre el logo (antes ~70 px a la derecha) y el borde derecho del cuadro se desvanece para que el corazon no se vea cortado.
- index.html: la contrasena (campo oculto) ahora va deshabilitada y sin autocompletar hasta que se necesita; asi iOS ya no muestra el aviso de contrasenas al cargar. No hay focus() al cargar.
- styles v67/66 y diamante v65: el pato de la tarjeta "Hola" queda por encima de las categorias (z-index y mas espacio en celular); el boton del chat pasa a la izquierda y mas chico en celular para no tapar el "+".
- sw.js v108. extras.js (ambiente) y siesta.js siguen apagados; los patos que se asomaban eran el de la tarjeta (cortado) y el cache.
- Pendiente: fotos mal puestas (Oreo, Canelitas, Yogurt Alpura, Papas Sabritas) las sube el usuario en Editar producto; ok foto, ok compartir, chat.

- 4-dic 13:40 PC2 (revision completa): sintaxis de todos los .js y de los scripts de las paginas, archivos referenciados y desborde horizontal revisados en 320/360/390/768/1280 px con datos de ejemplo: sin errores ni scroll lateral. Publicado 10:33 (GitHub 13a8ed5a40, Apps Script @102): regla sin barras de desplazamiento, filtros en varias filas, sw v109.
- 4-dic 13:45 PC2: ajustes para pantallas angostas (styles v69 / diamante v67, sw v110): buscador a 16 px (sin zoom en iPhone), encabezado compacto bajo 380 px (se oculta la palabra TIENDITA, "Salir" ya no se corta), boton "+" y nombre mas chicos bajo 380 px. En carpeta, sin publicar. Fotos de Oreo, Canelitas, Sabritas y Alpura ya corregidas en la hoja.
- Nota: no se borro nada; las entradas anteriores siguen arriba.
- 4-dic 13:55 PC2: prueba tocando/clic en movil (390), tablet (820) y web (1366): categorias, agregar, buscar, carrito, chat y ir a Mi cuenta/Catalogo funcionan, sin errores. Unico detalle: en pantalla grande el boton del chat tapaba el + y Ver carrito; ahora tambien va a la izquierda (styles v69). Sin publicar.
- 4-dic 16:10 PC2: pato del login (mascota/logo/l_01 a l_30): quitado el halo claro de la boca y de los bordes del pico en los 30 cuadros (solo ese halo; lengua, lentes y el resto igual). Originales siguen en el historial de Git. sw v111. En carpeta, sin publicar.

## 4-dic 16:20 (PC2)
- Pato del login: quitadas las líneas blancas de la boca y arriba del pico (30 cuadros). Listo en carpeta.
- Panel y perfil: las fechas ahora traen el día (Lunes, Martes...). Ventas de la semana muestra Lun/Mar... arriba de cada fecha. Archivo nuevo admin/js/fechas.js.
- Fondo Boulevard nuevo (fondo-boulevard-2.svg): más edificios, gente, coches, luna, estrellas, pájaros. Árboles y nubes con movimiento suave (se apaga si el aparato pide menos movimiento). El fondo viejo se conserva.
- sw.js v112. Falta publicar con TIENDITA.bat.

## 7-dic 15:40 (PC2)
- Arreglo: la ventana "Cuenta de X" (Cobros) mostraba $0.00 y límite $0.00 aunque debía. Causa: apiCobrosDetalle leía u.deuda/u.limite pero obtenerUsuario devuelve deudaAcumulada/limiteCredito. Ahora usa esos campos (solo lectura, no toca la lógica de cobro ni de Victor). El panel además cae a la suma de compras sin pagar si falta la deuda, y separa el monto del texto. views-admin v27, sw v113. Falta publicar con TIENDITA.bat (sube Apps Script y GitHub).

## 7-dic 16:10 (PC2)
- Producto nuevo/editar: las categorías ya no están en un desplegable escondido; salen como botones debajo del campo (se toca una, o se escribe una nueva). views-admin v28, css admin +1, sw v114. Falta publicar con TIENDITA.bat.


## 8-dic noche (PC2) - Combos + fondo ciudad v3
- Combos: nueva seccion Combos en el admin (toca productos, pone cantidades, nombre y precio automaticos). Cantidad del combo = la del producto con menos stock; si uno se agota, el combo sale Agotado. Fotos: collage de las fotos individuales de cada producto. Cliente ve collage, Agotado o Quedan N. Codigo.gs: _combosPublicos devuelve quedan/disponible/items con imagen (hay que desplegar Apps Script).
- Fondo: fondo-boulevard-3.svg (animado) y -quieto.svg (reduce-motion). Login lo usa; catalogo, perfil y admin con html::before muy tenue. Marco discreto en .tile__arte.
- sw.js v115; styles ?v=70, extras ?v=10, admin css 45/43, main 19, views-admin 29, views-extra 4.
- Pendiente: probar con datos reales en iPhone; node tests/run.js; relevo PC1.


## 11-dic (PC2) - Surtido
- Nueva seccion Surtido en el admin: lista todos los productos con lo que hay, se anota cuanto pedir (boton Sugerir para los que quedan pocos), Revisar/Editar/Confirmar y sale mensaje para Copiar o abrir WhatsApp. Solo front (views-extra.js), sin cambios en Apps Script. sw v116, views-extra ?v=5, views-admin ?v=30, main ?v=20.


## 11-dic (PC2) - Auditoria (reemplaza Surtido)
- Se entendio mal: no era pedido. Ahora la seccion Auditoria muestra lo que dice la app, input para lo real, diferencia por producto, total de piezas que faltan/sobran con costo y precio, y mensaje copiable/WhatsApp. NO cambia inventario (para ajustarlo esta Contar inventario). Borrador guardado en localStorage. sw v117, views-extra ?v=6, views-admin ?v=31, main ?v=21.


## 15-dic (PC2) - Login mas suave + beso fluido
- Login usa fondo-boulevard-3-suave.svg (menos ventanas, opacidad .15 y se desvanece hacia arriba); el resto de paginas siguen con el fondo tenue.
- intro-beso.js v10: cuadros con fundido, el corazon nace antes con un pop, el pato se acerca con la camara mientras el corazon llena la pantalla, y el login llega con un ligero zoom-out. sw v118, styles ?v=71.


## 16-dic (PC2) - Fondo v4 (calle de tiendas)
- Rediseno: fachadas con toldos, vitrinas, puertas, faroles con guirnaldas, arboles y horizonte con torre de reloj. Sin monitos ni circulos. fondo-boulevard-4.svg (web) y -4-m.svg (movil, mas simple). Login y demas paginas lo usan. Animaciones suaves (hojas, luces, nubes, aves). styles ?v=72, admin css 46/44.


## 16-dic tarde (PC2) - Login de cristal
- La tarjeta del login ahora es translucida (vidrio con blur suave): se ve la calle detras; campos y boton translucidos con borde claro, texto blanco. CSS inline en index.html.


## 16-dic tarde 2 (PC2) - Login sin contenedor
- Se quito el contenedor grande del login; quedan solo el campo de correo y el boton, translucidos con borde claro. Se oculto el texto 'Tu correo' (queda para lectores de pantalla).


## 16-dic tarde 3 (PC2) - Boulevard en perspectiva (v5)
- Fondo rehecho con un punto de fuga al centro: fachadas de tiendas a ambos lados (toldos, vitrinas, puertas, ventanas con arco), arboles y faroles con guirnaldas, cruce peatonal y torre de reloj al final de la calle. fondo-boulevard-5.svg (web) y -5-m.svg (movil). Generador en la sesion (gen3.py). styles ?v=75, admin css 47/45.


## 16-dic tarde 4 (PC2) - Escenas distintas por pantalla
- Login conserva el Boulevard con punto de fuga (fondo-boulevard-5). Catalogo: canal veneciano (escena-canal). Mi cuenta: parque con fuente (escena-parque). Admin: malecon con palmeras y mar (escena-paraiso). Cada una con version -m para movil, vistas de lado sin punto de fuga, animaciones suaves. Se aplican con un <style> propio en catalogo.html, perfil.html y admin/index.html.

16-dic tarde 5 (PC2) - Pato inicial sin huecos blancos: centro del aro transparente, un img por cuadro (visibility, sin parpadeo), 20 cuadros intermedios h_NN en mascota/logo y 4 en mascota/beso (generados por flujo optico), se limpio un parche blanco entre las patas en l_01..30. pato-inicio.js v10, intro-beso.js v11, sw v122.

16-dic noche (PC2) - Intro nuevo: pato del beso grande y completo desde el inicio (se sale un poco por abajo), beso mas rapido (MS 82), el corazon inunda de rosa y el pato sonriente reaparece, se aleja caminando/achicandose y aterriza sobre el pato del logo. Vida sutil (respiracion + balanceo de cabeza, solo transform) en el pato del login y en el del intro. intro-beso.js v14, pato-inicio.js v11, sw v125.

16-dic noche 2 (PC2) - (1) sam.js v15: al tocar al pato con globo ahora si hace la accion del globo (abrir chat / ir a mi cuenta); el globo se borraba antes de leer la accion. (2) Fondos de escena (canal/parque/paraiso) rehechos en lienzo 2400x900 y acercados para llenar toda la pantalla web; lineas mas finas y opacidad .15/.14. (3) Intro del beso: pato completo (cuerpo del login + cabeza/mano del beso compuestos en mascota/beso/c_01..08 y d_01,05,06,07), mismo tamano del login mas 22 por ciento, camina hacia atras a tamano original, se voltea y aparece el login. intro-beso.js v15, sw v126.

## 16-dic noche 3 (PC2) - Intro nueva: corre, beso, de espaldas, login
- intro-beso.js v16: el pato llega corriendo desde la izquierda (820 ms), lanza el beso a 1.5x y un poco mas abajo, se voltea 180 grados (de espaldas), camina hacia el fondo (mas pequeno) hasta el lugar del login, se voltea otra vez y queda de frente. El corazon crece lento (2700 ms). Al final todo el rosa y el beso se desvanecen suave (1100 ms).
- Dibujo nuevo mascota/logo/esp_01.webp: pato de espaldas, hecho tapando la cara del pato del login (no hay arte de espaldas real).
- index.html intro-beso.js?v=16, sw.js CACHE_VERSION tiendita-v127.
- Probado con Playwright 390x800 y 1440x900, sin errores. Falta: node tests/run.js, ver en iPhone real y en la PC de Adolfo.

## 16-dic noche 4 (PC2) - Giros con varios cuadros
- intro-beso.js v17: giro de frente a espaldas con 9 cuadros (la cabeza gira antes que el cuerpo), caminata de espaldas con 4 cuadros de patitas (cambian cada 120 ms) y segundo giro con los mismos 9 cuadros al reves y en espejo (sigue girando al mismo lado).
- Cuadros nuevos en mascota/logo: g_00..g_08 (giro) y w_0..w_3 (caminar de espaldas). Generados por codigo desde l_01 y esp_01 (no hay arte real de perfil ni espalda).
- sw.js tiendita-v128. Probado con Playwright 390x800 sin errores.

## 17-dic madrugada (PC2) - Giros con volumen
- Los cuadros de giro se rehicieron por capas (cabeza, lentes, pico, cresta, cuello, cuerpo, patas): la cara y los lentes se deslizan por la cabeza, el pico sale de lado en perfil, la cresta se voltea al otro lado al quedar de espaldas, la cabeza gira antes que el cuerpo y el cuerpo se angosta. De espaldas las patas se ven mas cortas, sin dedos al frente.
- Archivos nuevos en mascota/logo: g_00..g_10 (primer giro 0-180 grados), h_g00..h_g09 (segundo giro 198-360 grados, sigue al mismo lado), w_0..w_3 (caminar de espaldas). Ya no hay cuadros en espejo.
- intro-beso.js v18, sw.js tiendita-v129. Probado en 390x800 sin errores. Falta ver en iPhone real y node tests/run.js.

## 17-dic madrugada 2 (PC2) - Patas de espaldas rehechas
- Las patas de espaldas se dibujaron desde cero (pierna + pie palmeado visto de atras, pegadas al cuerpo) en vez de voltear las de frente. Los cuadros de transicion usan esas patas cuando el cuerpo ya esta de lado/espalda. Cuello de espaldas centrado.
- Cuadros g_00..g_10, h_g00..h_g09, w_0..w_3 regenerados (?v=3). intro-beso.js v19, sw.js tiendita-v130.

## 17-dic tarde (PC2) - Intro simplificada (pedido de Adolfo)
- Se quito el giro, la caminata hacia el fondo y el pato compuesto ("cortado"). Los archivos de esas pruebas (beso/c_*, d_*, logo/g_*, h_g*, w_*, esp_01) siguen en la carpeta pero YA NO se usan (no se borran).
- intro-beso.js v20: el pato llega corriendo desde la izquierda con las poses de Sam (corre/paso, cada 125 ms), se planta (posa), cambia al busto del beso (beso/b_01..b_08 con intermedios h_01/05/06/07, igual que antes), el corazon crece y llena de rosa, y todo se desvanece suave (1.1 s) para mostrar el login.
- Tamano del busto = tamano del pato del login (cabeza ~22% mas grande). index.html ?v=20, sw.js tiendita-v131.
- Pendiente: Adolfo pedira una plantilla de cuadros a ChatGPT para la animacion de giro/caminata; cuando llegue, se integra.

## 17-dic noche (PC2) - Cobros para Victor (reparto Sam / Victor)
- Nueva pestaña "Víctor" en el panel (solo admin): tabla con lo de Víctor, lo de Sam, total y lo que le toca a cada quien.
- Hojas nuevas (se crean solas): Duenos_Producto (SKU | Dueno; semilla COC-PET y CON-PET = Víctor; todo lo demás es de Sam) y Repartos (historial al cerrar).
- API nuevas: reparto.resumen, reparto.dueno, reparto.cerrar. Solo LEEN Ventas; NO tocan deudas, cobros ni la cuenta de Víctor.
- Le toca a Víctor = ventas de sus productos a otras personas. Lo que él se lleva de los suyos no se cobra ni se le paga (se muestra aparte).
- Periodo: desde el ultimo "Ya repartimos" (o todo desde el inicio).
- Boton "Elegir productos de Victor" para marcar Fresca, Sprite Zero, etc.
- Versiones: views-extra ?v=7, views-admin ?v=32, main ?v=22, sw tiendita-v132. Pruebas: 143 pasaron.
- Falta: redeploy de Apps Script (TIENDITA.bat) para que el backend nuevo exista.

## 17-dic noche (PC2) - Login: autorelleno amarillo
- Los campos del login con autorelleno del navegador se veian amarillos con letras blancas. Ahora el autorelleno se pinta rosa oscuro con letra blanca (index.html, sw tiendita-v133).
