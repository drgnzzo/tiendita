# Relevo PC1

## Hecho
- Tienda de siempre en docs/ (sin PIN para clientes); login único: admin@tiendita.com pide contraseña y entra a docs/admin/.
- Panel admin: productos nuevos con piezas, venta a cliente, reportes del mes, formularios anchos. 88 pruebas pasan.
- Catálogo público sin costo y sin lo agotado.
- BAT sube a GitHub, a Apps Script y actualiza la implementación (misma URL).

## Pendiente
1. Correr TIENDITA.bat y revisar en vivo (tienda y /admin/).
2. Probar con datos reales; mandar capturas de lo raro.
3. Ideas: deshacer venta, exportar reporte, fotos.

## Como continuar
Leer ESTADO.md. No editar relevo/PC2.md.

- Hecho: existencia (+ Sumar / Quitar / ajustar) en Productos e Inventario; reporte de compras en Reportes. 89 pruebas ok.
- Pendiente: la usuaria corre TIENDITA.bat; revisar con Claude en Chrome (su preferido para pruebas en vivo).

- Hecho: tema claro forzado, panel sin tienda duplicada, a todo el ancho, 5 pestañas, formularios rápidos. Pendiente: correr TIENDITA.bat y revisar con la usuaria.

- Hecho: tema suave (fondos no blancos, paleta reducida, jerarquía de botones). Pendiente: publicar con TIENDITA.bat (5d7fb32 + este commit) y revisar con capturas.
- Hecho: catálogo con espaciado nuevo e iconos por nombre; soporta Imagen_URL (se llena desde Editar producto > Enlace de la foto).
- Hecho: panel homologado con la tienda; botón Panel visible en catálogo/perfil para admin. Pendiente: publicar con TIENDITA.bat y revisar vistas Productos/Cobros/Reportes en vivo.
- Hecho: rediseño limpio del panel y "+ Anotar" por cliente. Pendiente: publicar con TIENDITA.bat y revisar en vivo.
- Hecho: catálogo por secciones, criterio de orden unificado, panel más oscuro + efectos. Pendiente: que la usuaria elija dirección visual (opciones propuestas) y publicar con TIENDITA.bat.

- Hecho: paleta A+C en tienda y panel, verificada en escritorio y móvil.
- Pendiente: publicar con TIENDITA.bat y revisar con capturas reales.

- Hecho: Auditoría (corte de inventario) + optimización móvil del panel.
- Pendiente: TIENDITA.bat, probar corte real en el celular, revisar hojas nuevas en el Sheet.

- Hecho: auditoría móvil automática y arreglos. Versión lista para publicar con TIENDITA.bat.

- Revisión tras publicar: se corrigió views-admin.js que no había llegado. Pendiente: correr TIENDITA.bat de nuevo y probar Auditoría en el celular.

- Hecho: paleta perla y rosa empolvado. Pendiente: correr TIENDITA.bat (también sube la pestaña Auditoría) y probar.

## 22-nov (tema Diamante)
- Hecho: botón Color (Perla/Diamante) en todas las pantallas; encabezado angosto corregido.
- Pendiente: correr TIENDITA.bat, revisar en celular real y mandar capturas.
- Continuar: si cambias styles.css/app.css, regenerar Diamante con tools/generar_tema_diamante.py.

## 23-nov (cierre PC1)
- Hecho: botón Color toggle (solo globo), logo redondo rehecho, panel Perla suave, catálogo en columnas sin emojis/fotos genéricas, reglas de orden (Mi cuenta, nombres Auditoría/Corte, sin cursiva). Último commit 8b3a924, SW v36. Pruebas: 94 ok.
- Pendiente: correr TIENDITA.bat en PC2 (sube todo) y revisar en celular. Siguiente bloque: 5 tamaños de letra, ordenar Reportes, revisar atajos repetidos Resumen/Cobros. Fotos de productos (quitar fondo 600x600): sin hacer, versión simple si se pide.
- Continuar: leer ESTADO.md; si cambias styles.css/app.css regenerar Diamante con tools/generar_tema_diamante.py.

## 23-nov (cierre PC1, actualizado)
- Ultimo cambio: catalogo sin foto muestra monograma (iniciales), SW v37. Resto igual que arriba. Correr TIENDITA.bat en PC2.

- Actualizacion: catalogo sin foto usa dibujos de linea por categoria (SW v38). Correr TIENDITA.bat en PC2.

## Cierre 24-nov
- Hecho: lector de codigos de barras listo pero apagado (docs/escaner.js, ACTIVO=false). Catalogo igual que antes. SW v40.
- Pendiente: el usuario carga los codigos de todos los productos en el panel admin; luego poner ACTIVO=true y publicar.
- Continuar: ver ESTADO.md seccion Codigos de barras.

## Cierre 28-nov (PC1)
- Hecho: el usuario corrio TIENDITA.bat en PC1: unio los cambios de PC2 y publico todo (Apps Script @42, GitHub b7c38fd99e, sw tiendita-v46, 111 pruebas bien). Nada pendiente de publicar.
- Pendiente: ver relevo/BITACORA.md (votos, kiosco, codigos de barras, conteo fisico).
- Continuar: leer relevo/BITACORA.md y ESTADO.md.

## Cierre 28-nov (PC1, 2)
- Hecho: encabezado y ancho unificados (styles.css v=28, app.css v=25, sw tiendita-v47). En carpeta, sin publicar.
- Continuar: correr TIENDITA.bat; ver relevo/BITACORA.md.

## Cierre 28-nov 12:40
- Hecho: orden visual del panel, desglose de Cobros, encabezado unificado (todo sin publicar).
- Pendiente: publicar con TIENDITA.bat; investigación de otras tiendas (Domino's, McDonald's, Starbucks, Shopify) y su informe.


## Cierre 28-nov 17:00
- Hecho: fases A-D y ejecucion cada 5 min publicadas; medidas unificadas tienda/panel (ver ESTADO.md).
- Pendiente: AUTO-INSTALAR.bat y revisar logs\auto_estado.txt; opinion del usuario tras Ctrl+F5; link de su repo de tienda.
- Continuar: correr TIENDITA.bat para publicar las medidas.


## 28-nov 17:10
- Hecho: revision con cuenta real de Victor; arregladas columnas del catalogo e historial agrupado.
- Hecho: filas juntas en 'Para ti'. Pendiente: botones Llevar 40 o 44px.
- Continuar: la ejecucion automatica publica sola (revisar logs\auto_estado.txt).


## 28-nov 18:50
- Hecho: 'Llevar' a 44px decidido; uniformidad 44/40px y letra minima 12px; tablet con filas compactas.
- Pendiente: lentitud de Mi cuenta/historial (8-10 s con datos reales; Apps Script); siguiente tema a elegir por el usuario.


## 28-nov 19:50
- Hecho: velocidad (perfil en paralelo + cache de lo mas pedido). Pendiente: medir de nuevo en la tienda publicada; elegir siguiente tema.


## 28-nov 20:25
- Hecho: zoom de pantallas grandes igualado entre tienda y panel. Pendiente: que el usuario confirme con Ctrl+F5 en su monitor; elegir siguiente tema.

## 28-nov 21:30 - Secciones
Hecho: pestana Secciones + motor de interruptores (commit 6c3a347). Pendiente: conectar escaner a flag y construir las 9 funciones apagadas. Continuar: ver SECCIONES_DEF en Codigo.gs y ESTADO.md.

## 28-nov 23:00 - Rediseno visual
Hecho: bloque "REDISENO 2026" al final de docs/styles.css (tienda/perfil). Pendiente: fotos reales de productos, estilo similar en admin si se pide, funciones apagadas de Secciones. styles.css?v=39, sw v61.

## 29-nov - Fotos
Hecho: preset Cloudinary + boton Subir foto (views-admin.js v19, sw v63). Pendiente: que el usuario suba fotos de los 17 productos; probar boton en vivo; funciones apagadas de Secciones.

## 29-nov - Scroll en login
Arreglado (styles.css v40, sw v64). 

## 29-nov - Subnav
Secciones y Usuarios juntos a la derecha; sin salto en hover (admin app.css v35, sw v65).

## 29-nov (noche) - 9 funciones construidas, apagadas
- Hecho: backend + panel + tienda de premios, votos, combos, kiosco, ayuda, gastos, etiquetas, QR y agotados; todo OFF en la hoja Secciones. Ver ESTADO.md. 132 pruebas ok.
- Pendiente: verificar en vivo (Chrome, entrar solo con correo) tras la auto-publicacion; revisar vistas admin nuevas a 390/820; el usuario sube fotos y decide que prender.
- Como continuar: leer ESTADO.md ultima seccion; si algo falla en vivo, revisar hoja SALUD y SYS_SYNC_LOG.
