# Bitácora viva de Tiendita (la leen los chats de PC1 y PC2)

Regla: cada acción se anota en "Registro" (la más nueva arriba) con fecha, PC, qué se hizo, estado (guardado / publicado con .bat / probado) y qué sigue. Todo chat nuevo empieza leyendo este archivo, ESTADO.md y relevo/PC1.md o PC2.md. La copia en el proyecto de Claude (claude/BITACORA.md) es un espejo; el repositorio manda.

## Estado actual (27-nov 15:00, PC2)
- Publicado con TIENDITA.bat el 27-nov 14:37 (GitHub 0540148e51, 6 de 6 bien): todo lo anterior, incluido "Elegir varios" (views-admin.js?v=15, main.js?v=16, sw.js tiendita-v43).
- (Ya publicado el 28-nov, ver Registro) Guardado en carpeta pero SIN publicar (también admin css ?v=24, ver Registro): mejoras del catálogo de clientes: botones de categoría, columnas sin huecos en PC, "Última pieza", botón del asistente más chico, franja "Hola, nombre · Aún puedes llevarte $X" con barra de cuenta, y "Lo que más llevas" (6 productos más comprados, sale de api.perfil; se oculta al buscar o filtrar). styles ?v=27, sw.js tiendita-v45. Probado en capturas (celular y PC) con datos de ejemplo. Se publican al correr TIENDITA.bat.
- Revisión en pantalla (capturas con datos de ejemplo en celular, tablet y PC): el diseño base es sólido; falta foto de producto, banner/avisos y reorden rápido ("lo que más pides").
- Hoja: falta confirmar que el usuario corrió TIENDITA > Inventario > Saldo inicial (una vez) y luego Verificar stock.

## Pendientes
- El usuario escoge: `ok votos` (votos en "Lo que piden"; toca hoja Sugerencias y backend), `ok kiosco` (modo kiosco para tablet), ocultar solos los agotados (necesita aprobación).
- Conteo físico: Coca Lata COC-355 (12 sin movimientos), Sopa Nissin Mix (4 vs 8).
- Cargar códigos de barras; luego ACTIVO = true en docs/escaner.js, escaner.js?v=3 en catalogo.html y sw.js; probar cámara en Android e iPhone.
- Repositorios y mejoras investigadas: ver claude/repos-y-mejoras-26-nov.md en el proyecto. El usuario va a pasar el repositorio de una tienda para comparar.
- Opcional: theme_color del manifest a rosa/vino; automatización de imágenes solo si lo pide.

## Registro
- 1-dic 16:25 PC2: PUBLICADO con TIENDITA.bat 14:24 (6 de 6, GitHub 980c73a810, Apps Script @91). Incluye: login sin teclado automatico, intro del beso sin ver la pagina detras (intro-beso v8), sin patos que se asoman ni siesta, tocar a SAM abre el chat, Editar producto centrado, reporte de Victor (Cocas Pet 355: deuda actual menos piezas a precio de venta, solo informativo, hoja Reportes_Cliente), Corte actual dentro de Editar producto (prod.corte), sw tiendita-v102. Detalle en relevo/PC2.md. Decision: el chat no usara IA de pago (reglas, y opcional Workers AI gratis). Pendiente: mejorar el chat del pato, ver Corte actual y reporte de Victor en pantalla, Saldo inicial y conteo fisico en la hoja.
- 28-nov 12:25 PC1: encabezado y ancho unificados en Catálogo, Mi cuenta y Panel (misma altura 72, letra 14px, botones 36px, ancho 1400px; bloque al final de styles.css y admin/css/app.css; Diamante regenerado). Había además un desajuste: perfil.html e index.html cargaban styles.css?v=25 y catálogo v=27; ahora todos v=28 (admin v=25). sw.js tiendita-v47. 111 pruebas bien. En carpeta, SIN publicar (correr TIENDITA.bat).
- 28-nov 11:56 PC1: usuario corrió TIENDITA.bat en PC1. Primero unió 7 cambios de GitHub (de PC2) y se reinició solo; la segunda vuelta salió 6 de 6: Apps Script @42 y GitHub b7c38fd99e. Publicado todo lo que estaba "sin publicar" (catálogo v27, admin css v24, sw tiendita-v46). 111 pruebas pasan. Los mensajes rojos a la izquierda ('list', 'p.json') son ruido del .bat al recargarse tras el git pull; no afectan.
- 27-nov 16:20 PC2: Mi cuenta: la tarjeta "Sugerir algo" ahora va debajo del Historial (docs/perfil.html). sw.js tiendita-v46. En carpeta, sin publicar.
- 27-nov 16:10 PC2: cierre. Revisada la sintaxis de views-admin.js y catalogo.html (bien). ESTADO.md y relevo/PC2.md al dia. Sin publicar: catalogo v27, admin css v24, sw v45. Siguiente: correr TIENDITA.bat en PC2; despues en PC1 correr TIENDITA.bat y seguir con Saldo inicial y conteo fisico.
- 27-nov 15:40 PC2: revisado el panel de Productos en pantalla (celular y PC). En celular los botones largos apretaban el texto del producto: arreglado (texto completo arriba y botones abajo a todo lo ancho; "En venta" y "Archivados" comparten fila; botón "Contar inventario" sin subrayado). Admin css ?v=24. En carpeta, sin publicar. Pantalla Mi cuenta del cliente revisada: bien.
- 27-nov 15:20 PC2: franja de cuenta y "Lo que más llevas" en el catálogo (carpeta, sin publicar). Fotos: ya soportadas por Imagen_URL; falta que el usuario cargue enlaces. Banner de avisos del admin: pendiente (necesita Config en la hoja).
- 27-nov 15:00 PC2: revisado el catálogo en pantalla (3 tamaños) y una tienda de referencia (Shopify Dawn). Aplicado en carpeta: botones de categoría, columnas en PC, "Última pieza". Falta correr TIENDITA.bat.
- 27-nov 14:37 PC2: TIENDITA.bat completo, GitHub 0540148e51 (incluye Elegir varios).
- 27-nov 11:20 PC2: revisado el log: el .bat del 26-nov 13:03 salió bien. Creada esta bitácora y la regla en CLAUDE.md. Falta correr TIENDITA.bat para publicar "Elegir varios".
- 26-nov 13:06 PC2: "Elegir varios" guardado en carpeta (sin publicar).
- 26-nov 13:03 PC2: TIENDITA.bat completo: Apps Script @37 y GitHub 375e0a6f13.
- 26-nov 12:55 PC2: panel reordenado guardado.
- 26-nov 12:45 PC2: parche de PC1 (archivar, pestañas) aplicado a mano.
- 25-nov PC2: onEdit + Saldo inicial; Piezas existentes; Escanear con la cámara.
- 28-nov 12:40 PC1: panel con filas separadas y esquinas parejas, barra de pestañas aparte; Cobros > "Ver desglose" por cliente (cobros.detalle). Falta publicar (TIENDITA.bat). Pendiente: investigar tiendas (Domino's, Starbucks, etc.).
- 28-nov 12:50 PC1: investigacion de Domino's/Starbucks/McDonald's/Shopify hecha; informe en proyecto claude/investigacion-tiendas-28-nov.md. Propuestas: lo de siempre, medidor de credito, filtros por pestana y acciones en bloque en panel.
- 28-nov 13:05 PC1: investigacion ampliada a Walmart, Chedraui, OXXO/Spin, 7-Eleven, La Comer/Soriana en proyecto claude/investigacion-tiendas-28-nov.md (parte 2). Patrones comunes: lo de siempre, saldo visible, codigo rapido, premios, escaner, listas.
- 28-nov 13:25 PC1: investigacion 3 (Apple, Samsung, Mercado Libre, Amazon/Baymard, Liverpool) en proyecto claude/investigacion-tecnologia-ui-ux-28-nov.md. Usuario: ok a todo MENOS premios (apagado hasta nueva orden); aun NO implementar, esperar mas consultas.
- 28-nov 13:50 PC1: investigacion 4 (Steam, Epic, EA, Riot, Steamworks, checkout Baymard) en proyecto claude/investigacion-juegos-checkout-28-nov.md; incluye lista de implementacion por fases A-D. Esperando 'ok empezar'. Premios apagado.
- 28-nov 15:45 PC1: fases A-D hechas en carpeta (tienda: chips quitar, populares, repetir, resumen+confirmacion; panel: pestanas de estado, CSV). Sin publicar: correr TIENDITA.bat. Pedido nuevo: ejecucion automatica cada 5 min.
- 28-nov 16:10 PC1: agregado AUTO-INSTALAR.bat / AUTO-DETENER.bat / _auto.bat (corre TIENDITA subir cada 5 min oculto). Sin probar en Windows: el usuario debe correr AUTO-INSTALAR.bat y revisar logs\auto_estado.txt.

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
