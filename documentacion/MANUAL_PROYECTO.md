# Manual vivo de Tiendita

Última revisión contra el código: 2026-12-01
Estado de este manual: BASE PROVISIONAL. Se escribió con la copia de código del 30-nov (carpeta de trabajo en la nube), que va atrás de lo que PC2 publicó el 1-dic. Todo lo marcado con [VERIFICAR] hay que contrastarlo con `C:\Proyectos\Tiendita` en cuanto la PC se conecte. Después de esa pasada se quita la palabra PROVISIONAL.

Este documento explica TODO el proyecto: qué hace cada pantalla, botón y bloque, cómo funciona por dentro y cómo volver a armarlo desde cero. Es solo de Tiendita. La identidad de marca vive en `IDENTIDAD_CORPORATIVA.md`.

---

## 0. Cómo se mantiene este manual (reglas)

1. Cada cambio al proyecto (pantalla, botón, hoja, regla de negocio, color, animación) se refleja aquí EN EL MISMO TRABAJO. Un cambio sin su línea en este manual no se da por terminado.
2. Al terminar un cambio: actualizar la sección que toca, subir la fecha de "Última revisión contra el código" y agregar una línea al final en "Historial del manual".
3. Si algo se quita, se tacha en el historial y se borra de su sección (no se deja descrito algo que ya no existe).
4. Se corre `node tools/coherencia.js`. Esa herramienta avisa cuando:
   - hay un archivo, ruta de la API, hoja o pestaña que el manual no menciona;
   - el manual nombra un archivo que ya no existe;
   - algo rompe la identidad (morado, emojis en pantalla, tipografía ajena, correo personal en lo público);
   - una página apunta a un archivo que no está.
5. Las alertas no se ignoran: o se corrige el código, o se corrige el manual/identidad y se anota el motivo en el historial.
6. No se escriben contraseñas, PIN, llaves ni correos personales en este documento.

---

## 1. Qué es Tiendita

Una tienda de barrio para un grupo cerrado de personas (gente que se conoce). El cliente entra con su correo, se lleva productos del estante y NO paga en el momento: la compra se suma a su deuda y se cobra completa en la quincena. Cada persona tiene un límite de crédito (500 pesos por defecto). El dueño o encargado administra desde un panel: inventario, cobros, reportes.

Piezas:
- Una hoja de Google (el libro) guarda todos los datos.
- Un script de Google Apps Script es el servidor (API): valida, calcula y escribe en la hoja.
- Un sitio web estático (carpeta `docs/`) publicado en GitHub Pages: https://drgnzzo.github.io/tiendita/ . Es una app instalable (PWA).
- La mascota SAM (un pato) acompaña al cliente y le contesta preguntas simples.

Dinero y reglas de negocio (de `Código.gs`):
- Compra: se revisa que el producto exista, esté activo y tenga stock; la deuda nueva (deuda actual + compra) no puede pasar del límite (`OVER_LIMIT`). Si pasa, se rechaza y se explica.
- Cada compra descuenta stock, crea una fila en Ventas y una en Movimientos (tipo VENTA).
- Corte de la quincena: el admin genera un corte; por cada persona con deuda se crea una fila en la hoja Cortes. El cobro se registra como pago (efectivo, transferencia, etc.) y la deuda baja.
- Premios: "toma 6, el 7º gratis" (constante `PREMIO_COMPRAS = 6`). Rachas de días en Mi cuenta.
- Combos: paquetes (sopa + bebida) con precio especial; al comprar se expanden a sus productos.
- Archivado automático de agotados: productos sin existencias y sin ventas en 30 días (`AGOTADOS_DIAS = 30`).
- Reporte diario por correo a las 20:00 y alerta de stock bajo a las 08:00 (triggers del script, hora de Ciudad de México).

---

## 2. Mapa técnico

```
Cliente (celular/PC)  ->  docs/ (HTML+JS+CSS, GitHub Pages)  ->  POST/GET  ->  Apps Script (Código.gs)  ->  Hoja de Google
                                   |                                               |
                              Service worker (sw.js)                      Correos (reporte diario, alertas)
```

Carpeta del proyecto en la PC: `C:\Proyectos\Tiendita`
- `docs/` sitio publicado (cliente + panel).
- `docs/admin/` panel de administración (SPA de módulos ES).
- `apps-script/Código.gs` todo el servidor en un archivo.
- `tests/` `run.js` y `gas_mock.js` (el servidor falso para probar).
- `tools/` herramientas locales (`coherencia.js`, `generar_tema_diamante.py`).
- `documentacion/` este manual y la identidad corporativa.
- `relevo/` notas para pasar el trabajo entre las dos PC (PC1, PC2) y `BITACORA.md`.
- `ESTADO.md` estado real del proyecto.
- `TIENDITA.bat` publica todo (ver sección 10).

Archivos de la web, uno por uno:

| Archivo | Para qué sirve |
|---|---|
| `docs/index.html` | Pantalla de entrada (login con correo). |
| `docs/catalogo.html` | Catálogo, carrito, resumen de compra, chat y modo kiosco. |
| `docs/perfil.html` | "Mi cuenta": deuda, estadísticas, historial, sugerencias. |
| `docs/admin.html` | Redirige al panel. |
| `docs/admin/index.html` | Marco del panel de administración. |
| `docs/api.js` | Cliente de la API de la tienda (login, catálogo, comprar, bot...). |
| `docs/app.js` | Ayudantes de la tienda: sesión y carrito. |
| `docs/app-movil.js` | Comportamiento de app en celular y tableta: sin zoom, sin selección de texto, sin menú contextual (solo en pantallas táctiles). |
| `docs/tema.js` | Cambia el tema de color (Perla / Diamante) y lo recuerda por persona. |
| `docs/extras.js` | Ventana de bienvenida, ayuda de 3 pasos, modo kiosco, gestos de fotos, logo animado de la cabecera. |
| `docs/escaner.js` | Escáner de código de barras con la cámara (apagado para clientes). |
| `docs/sam.js` | La mascota SAM: camina, salta, reacciona, habla, lleva a lo que pregunta. |
| `docs/pato-inicio.js` | Pato del login y sus corazones al tocarlo. |
| `docs/pato-secuencia.js` | Secuencia de fotogramas del pato en el login. |
| `docs/intro-beso.js` | Intro corta del beso al abrir la app. |
| `docs/desfile.js` | Familia de patos que cruza la pantalla de entrada por caminos distintos. |
| `docs/titulo-interactivo.js` | Letras del título del login con efectos, y patos que se asoman al borde. |
| `docs/siesta.js` | Patos que se duermen tras inactividad. APAGADO desde el 1-dic. |
| `docs/sw.js` | Service worker: guarda archivos para abrir rápido y sin conexión. |
| `docs/styles.css` | Estilos del cliente, tema Perla. |
| `docs/styles-diamante.css` | Estilos del cliente, tema Diamante (se genera). |
| `docs/admin/css/app.css`, `app-diamante.css` | Estilos del panel (Perla y Diamante). |
| `docs/admin/js/main.js` | Arranque del panel: sesión, marco, ruteo por `#/admin/...`. |
| `docs/admin/js/state.js` | Sesión y permisos (`puede`, `esStaff`). |
| `docs/admin/js/api.js` | Cliente de la API del panel (token, reintentos, id de petición). |
| `docs/admin/js/ui.js` | Piezas de interfaz: hojas modales, avisos, formularios, dinero. |
| `docs/admin/js/views-admin.js` | Pantallas Resumen, Productos, Cobros, Reportes, Usuarios, Contar inventario, Secciones. |
| `docs/admin/js/views-extra.js` | Herramientas: Gastos, Etiquetas, QR, Combos, Premios, Agotados. |
| `docs/admin/js/views-tienda.js` | Vista de tienda (catálogo y carrito) escrita para el panel. En esta copia nadie la importa: parece código sin uso. [VERIFICAR] y, si es así, retirarlo. |
| `docs/admin/js/codigos.js` | Genera códigos QR y de barras (EAN-13) en SVG. |
| `docs/admin/js/config.js` | Dirección del servidor para el panel. |

Versionado de archivos: cada `<script>` y `<link>` lleva `?v=N`. Si cambias un archivo, subes su N en los HTML que lo cargan y subes `CACHE_VERSION` en `sw.js`; si no, el celular sigue con el archivo viejo.

---

## 3. Roles y permisos

| Rol | Puede | No puede |
|---|---|---|
| cliente | catalogo, buscar, comprar, perfil, historial, sugerir, bot, cambiarPin, votos.lista, votos.votar | nada del panel |
| operador | lo del cliente (sin votos) + admin.resumen, inv.lista, inv.entrada, inv.ajuste, inv.conteo, inv.movimientos, inv.compras, cobros.lista, cobros.detalle, cobros.pago, venta.admin | cambiar precios, usuarios o roles |
| admin | todo (`*`) | |

Cómo se entra:
- Cliente: solo con su correo. Debe estar dado de alta y activo en la hoja Usuarios; si no, se le dice que pida el alta.
- Admin y operador: correo + PIN (4 a 8 números), con bloqueo de 15 minutos tras demasiados intentos fallidos. El PIN se guarda con sal y hash, nunca en claro.
- Existe un usuario especial "admin web" que entra con contraseña (se pone desde el menú de la hoja). [VERIFICAR] si el modo "solo tienda" (`WEB_SOLO_TIENDA`) sigue activo: en ese modo todos entran solo con correo y cuentan como clientes, salvo el admin web.
- La sesión es un token firmado con vigencia limitada. Si caduca, el panel manda al login con aviso.

---

## 4. Pantallas del cliente

### 4.1 Entrada (`index.html`)
Bloques de arriba a abajo:
1. Intro del beso (`intro-beso.js`): corazón rosa y pato, dura menos de 2 segundos; luego aparece el login con fundido.
2. Logo y título TIENDITA con efecto por letra al tocar (`titulo-interactivo.js`: encoger, invertir colores, parpadear, girar, brincar con corazones, bambolear, estallar en íconos de productos, brillar).
3. Lema: "Llévatelo, paga en quincena."
4. Tarjeta de login: campo "Tu correo", botón "Entrar", nota "Si todavía no tienes acceso, pide al admin que te dé de alta." Si el correo es el del admin web aparece el campo de contraseña.
5. Pato del login (`pato-inicio.js`): al tocarlo suelta corazones sin límite. Mientras se escribe el correo salen corazones cada 3 letras.
6. Desfile (`desfile.js`): cada 8 a 18 segundos cruza una mamá pato con 4 patitos. Camino al azar sin repetir el anterior: suelo, ola, diagonal por un costado, pared lateral, techo. Siempre dentro de la pantalla. Si el puntero pasa cerca de un patito, se asusta y brinca.
7. Patos que se asoman por los bordes (`titulo-interactivo.js`): cada 12 a 24 segundos. [VERIFICAR] si se dejan en el login o se apagan (el 1-dic se apagaron solo los del catálogo).

Si ya hay sesión, esta página redirige al catálogo.

### 4.2 Catálogo (`catalogo.html`)
Cabecera: logo con rebote, TIENDITA, pestañas Catálogo / Mi cuenta (y Admin si es staff), píldora "Deuda $X", botón de tema "Color" y botón "Salir". En celular, barra de abajo con Catálogo y Mi cuenta.

Bloques:
- Título "Catálogo" y buscador "Buscar producto...".
- Franja de cuenta: "Hola, NOMBRE" y "Aún puedes llevarte $X" con barra de límite.
- Filtros por categoría (Todo, Sopas, Snacks, Dulces, Bebidas) con chips "quitar" y contador.
- Tira "Para ti" (LED): habituales y lo más pedido de la semana, en una cinta que se desplaza; botón "Repetir mi última compra".
- Secciones de productos: tarjetas con foto, nombre, precio y botón "+". Tocar la foto, el nombre o el "+" agrega el producto.
- Barra de carrito (abajo): "N productos", total y "Ver carrito".
- Hoja del carrito: lista, total, resumen con el límite y botones "Seguir" y "Confirmar compra". Al terminar, hoja "¡Listo! Se sumó a tu cuenta".
- Chat: botón redondo abajo a la derecha abre el panel con el pato, historial y campo "Escribe...".
- Estado vacío y "sin coincidencias" cuando no hay productos o la búsqueda no encuentra nada.
- Ventana de bienvenida (`extras.js`) para quien ya compró: cuánto le queda y dos fotos para repetir.
- Ayuda de 3 pasos para quien entra por primera vez.
- Modo kiosco (`?kiosco=1`): para una tablet fija en la tienda; sale solo por inactividad y apaga a SAM.

Reglas visibles: no hay stock = no aparece; el límite se avisa antes de confirmar.

### 4.3 Mi cuenta (`perfil.html`)
- Nombre y correo.
- Tarjeta de deuda: monto, límite, barra de uso y nota "Tu deuda se paga completa en quincena."
- Estadísticas: total comprado, este mes, producto favorito.
- Premios y racha, y votos en "Lo que piden" (si esas secciones están prendidas).
- Historial de compras.
- Formulario de sugerencias: tipo, mensaje (500 caracteres), calificación con estrellas y "Enviar".

### 4.4 SAM y el chat
SAM es el pato principal: camina por la página, salta entre tarjetas, se asoma, se arrastra con el dedo, duerme tras 20 s sin actividad y despierta al tocar. Dice frases que llevan a algo: tocar el globo ejecuta esa acción.

El chat es por reglas (cero costo, cero uso de IA de pago). Entiende cinco intenciones:
- deuda: "¿cuánto debo?"
- límite: "¿cuánto me alcanza?"
- stock: "¿hay coca?"
- precio: "¿cuánto cuesta la sopa?"
- ayuda: lista lo que sabe contestar.
Tolera errores de dedo (distancia entre palabras). Las cifras siempre las calcula el servidor, no el chat.
Decisión del dueño (1-dic): NO usar servicios de pago ni IA de pago para el chat. Opcional futuro: Workers AI de Cloudflare solo para entender la pregunta, con tope por usuario.

Pendiente pedido: si SAM habla y el usuario toca el pato (no solo el globo), que abra el chat con esa pregunta.

---

## 5. Panel de administración (`docs/admin/`)

Se entra con `#/admin/...`. Solo staff. Cabecera: logo, TIENDITA, enlaces Catálogo / Mi cuenta / Panel, nombre, botón de color y "Salir". Debajo, la barra de pestañas. Cada pantalla lleva título y subtítulo.

Pestañas visibles: Resumen, Productos, Cobros, Reportes. Aparte: Usuarios, Secciones. Pantallas ocultas (se abren desde Productos o Secciones): Contar inventario, Gastos, Etiquetas, QR, Combos, Premios, Agotados.

### 5.1 Resumen ("cómo va la tiendita")
- Cuatro cifras: ventas de hoy (y piezas), últimos 7 días, por cobrar (destacada), mercancía en la tienda a costo.
- Gráfica de barras de ventas por día y ganancia estimada de 30 días.
- "Por resurtir": productos por debajo del mínimo, con botón "Llegó mercancía".
- "Quién debe": deudores con botón "Cobrar".
- "Lo que piden": últimas sugerencias con sello de tipo.

### 5.2 Productos ("lo que hay en el estante")
- Botones superiores: "Llegó mercancía" (reemplaza Registrar compra y Sumar), "Nuevo producto", "Contar inventario".
- Vistas con contador: En venta, Agotados, Quedan pocos, Archivados. Buscador.
- "Elegir varios": modo de selección para archivar o sacar del archivo varios a la vez (botones "Elegir todos" y "Cancelar").
- Cada producto: foto, nombre, categoría, precio, stock grande y botones "Llegó mercancía", "Editar" (o "Sacar del archivo" si está archivado).
- Orden: por sección (Sopas, Snacks, Dulces, Helados, Bebidas) y de la A a la Z.
- Formulario "Editar producto": nombre, categoría, costo, precio, stock mínimo, código de barras (único; si se repite avisa `CODIGO_REPETIDO`), foto (subir desde el celular o la compu, se reduce de tamaño), "Escanear con la cámara", ajuste exacto de existencias (con candado e idempotente) y "Archivar producto". Botones Cancelar y Guardar cambios.
- "Llegó mercancía": una o varias líneas (producto, cantidad, costo, proveedor, nota), "+ Agregar otro producto", "¿No está? Crear producto nuevo", "Guardar compra". Crea movimientos tipo ENTRADA.

### 5.3 Contar inventario ("contar lo que hay y compararlo con el sistema")
- Se abre desde Productos o desde la pestaña oculta `corte`.
- "Nuevo conteo": captura lo real por producto; "Lo vacío está bien" rellena igual al sistema; "Revisar y cerrar".
- Resultado: faltantes y sobrantes en piezas y dinero. Por cada faltante: "Cobrar a…" una persona o "La tienda lo absorbe".
- Historial de conteos con "Ver". Hojas: Cortes_Inventario y Corte_Detalle.
- [VERIFICAR] "Corte actual" dentro de un producto (lo agregó PC2 el 1-dic).

### 5.4 Cobros ("quién debe y cuánto")
- Botones: "Anotar venta a un cliente" y "Generar corte de la quincena".
- Lista de deudores con "Ver desglose" (compras con fechas), "+ Anotar" (venta manual) y "Cobrar".
- "Cobrar": monto, método y notas; guarda en Pagos con deuda antes y después.

### 5.5 Reportes ("el mes en números")
- Selector de mes y dos botones: "Descargar CSV del mes" y "Enviar reporte del día" (por correo).
- Cuatro cifras: vendido en el mes (con % contra el mes anterior), ganancia estimada y margen, cobrado en el mes, por cobrar hoy; debajo, piezas y número de compras.
- Bloques: Ventas por día (barras), Cada compra, Compras al proveedor, Lo que más se vendió, Por proveedor, Quién compró más, Qué conviene comprar, Últimos movimientos.
- Hay un botón "Copiar lista para WhatsApp" (lista de cobros). [VERIFICAR] en qué pantalla queda.
- [VERIFICAR] "reporte de Victor" agregado por PC2 el 1-dic.

### 5.6 Usuarios
- "Nuevo usuario": correo, nombre, límite, rol, activo.
- Lista A a Z con "Editar" y "Nuevo PIN" (solo staff). El PIN temporal se muestra una vez con botón "Copiar".

### 5.7 Secciones ("qué está prendido y qué falta")
Interruptor Prender/Apagar por función. Hoja Secciones guarda el estado. Regla del dueño: toda función nueva nace APAGADA hasta que él diga.
Tienda: Ventana de bienvenida, Escáner de código de barras, Premios y racha, Votos en "Lo que piden", Combos, Modo kiosco, Ayuda de 3 pasos.
Panel: Gastos, Etiquetas con código de barras, QR de la tienda, Archivar solos los agotados.
Ya funcionando sin interruptor: Para ti, Repetir mi última compra, Resumen con límite antes de confirmar, Filtros con quitar y contador, Desglose de cobros, Pestañas de Productos y CSV, Publicación automática cada 5 minutos.

### 5.8 Herramientas ocultas
- Gastos: concepto y monto (hielo, bolsas, mermas); lista por mes; borrar. Hoja Gastos.
- Etiquetas: imprime etiqueta de precio con código de barras para los que no lo traen.
- QR de la tienda: genera el QR que abre el catálogo. Pregunta "¿A dónde lleva?" con tres opciones: La tienda, Directo al catálogo y Modo kiosco (tablet). Botones Imprimir y Descargar imagen.
- Combos: crear paquetes con precio especial.
- Premios: quién completó su tarjeta; "Entregar".
- Agotados: revisar y archivar candidatos (también automático con el reporte diario).

---

## 6. Servidor (`apps-script/Código.gs`)

### 6.1 Hojas del libro
Usuarios, Productos, Ventas, Cortes, Sugerencias, Logs, Config, Movimientos, Pagos, Secciones, Gastos, Votos, Combos, Premios, Cortes_Inventario, Corte_Detalle. Hojas de trabajo opcionales: Entradas, Ajustes, Conteo, Cobros (para capturar desde la hoja).

Columnas por nombre de encabezado (nunca por posición):
- Usuarios: ID_Correo, Nombre, Deuda_Acumulada, Limite_Credito, Ultimo_Corte_Pagado, Activo, Fecha_Alta, Rol (más columnas de PIN).
- Productos: SKU, Nombre, Categoria, Costo, Precio, Stock, Stock_Minimo, Codigo_Barras, Imagen_URL, Activo.
- Ventas: ID_Venta, Timestamp, Correo, SKU, Producto, Cantidad, Precio_Unitario, Monto_Total, ID_Corte, Estatus.
- Cortes: ID_Corte, Fecha_Inicio, Fecha_Fin, Correo, Total, Pagado, Fecha_Pago, Metodo_Pago, Notas.
- Sugerencias: Timestamp, Correo, Tipo, Mensaje, Calificacion, Estado.
- Logs: Timestamp, Tipo, Usuario, Mensaje, Datos.
- Config: Clave, Valor, Descripcion.
- Movimientos: ID, Fecha, SKU, Producto, Tipo, Cantidad, Costo_Unit, Proveedor, Usuario, Notas, Stock_Despues. Tipos: VENTA, ENTRADA, AJUSTE, CONTEO, SALDO_INICIAL.
- Pagos: ID, Fecha, Correo, Monto, Metodo, Recibido_Por, Notas, Deuda_Antes, Deuda_Despues.
- Cortes_Inventario: ID_Corte, Fecha, Hecho_Por, Revisados, Con_Diferencia, Faltante_Piezas, Faltante_Costo, Sobrante_Piezas, Sobrante_Costo, Notas.
- Corte_Detalle: ID_Corte, Fecha, SKU, Producto, Categoria, Sistema, Real, Diferencia, Costo_Unit, Precio_Unit, Valor_Diferencia, Cant_Cobrada, Cant_Absorbida, Pendiente, Cobrado_A.
- Gastos: ID, Fecha, Concepto, Monto, Por. Votos: clave, correo, fecha, activo.

### 6.2 Rutas de la API
Se llaman con POST de texto plano (evita preflight) al despliegue de Apps Script.

Cliente: `catalogo`, `buscar`, `comprar`, `perfil`, `historial`, `sugerir`, `bot`, `cambiarPin`, `votos.lista`, `votos.votar`.
Panel: `admin.resumen`, `inv.lista`, `inv.entrada`, `inv.ajuste`, `inv.conteo`, `inv.movimientos`, `inv.compras`, `prod.guardar`, `cobros.lista`, `cobros.detalle`, `cobros.pago`, `cobros.corte`, `venta.admin`, `reporte.mes`, `reporte.enviar`, `corte.cerrar`, `corte.lista`, `corte.detalle`, `corte.asignar`, `usr.lista`, `usr.guardar`, `usr.resetPin`, `secciones.lista`, `secciones.cambiar`, `gastos.lista`, `gastos.agregar`, `gastos.borrar`, `combos.lista`, `combos.guardar`, `premios.lista`, `premios.entregar`, `agotados.revisar`.

### 6.3 Protecciones
- Candado (`LockService`) en compras y movimientos de stock para que dos personas no choquen.
- Idempotencia: un id de petición evita duplicar una compra si el celular reintenta.
- `_seguroCelda` evita inyección de fórmulas en la hoja.
- Validación de tipos y rangos de cada dato.
- Registro de eventos en Logs (login, fallos, ediciones manuales).
- onEdit: si alguien edita a mano el Stock en Productos, se anota un AJUSTE en Movimientos (usuario, diferencia, "había N"); pegar varias celdas solo avisa en Logs (`EDICION_MANUAL`).

### 6.4 Menú TIENDITA de la hoja
Agregar usuario, desactivar, liquidar deuda, generar corte, dashboard, stock bajo, info del sistema, Configuración inicial v2, clave del admin web, reiniciar PIN, Inventario > Saldo inicial (una vez) y Verificar stock, y las acciones de las hojas de trabajo (preparar y aplicar Entradas, Ajustes, Cobros, Conteo). Los emojis de ese menú son solo para el dueño (no es pantalla de clientes).

### 6.5 Automáticos
Trigger diario 20:00 `enviarReporteDiario`; trigger diario 08:00 `enviarAlertaStockBajo`. `instalarTriggersAuto` y `quitarTriggers` los administran.

---

## 7. Mascota y animaciones

Dibujos en `docs/mascota/`: 54 poses sueltas (`*.webp`), `sec/` (cuadros de caminar cam_02 a cam_11, rasca, risa, guiño), `logo/` (l_01 a l_30), `beso/` (b_08 cuadros), `siesta/` (78 cuadros, sin uso hoy). Se usan siempre los originales, sin redibujar.

Reglas técnicas:
- Solo se animan `transform` y `opacity` (rápido en celular). No se usa `backdrop-filter` ni `filter` en elementos grandes.
- La pantalla grande aplica zoom del navegador (1.25 desde 1900 px, 1.5 desde 2400 px): las coordenadas fijas se corrigen con la razón entre medida real y medida CSS.
- Respeta "reducir movimiento" del sistema: si está activo no corre ninguna animación decorativa.
- Los cuadros de caminar avanzan por distancia recorrida (no por tiempo) para que los pies no patinen.
- Puente entre posturas (1-dic): al cambiar de postura, el dibujo anterior se desvanece encima y el nuevo hace un pop corto, para que no salte de golpe. No se aplica en los ciclos rápidos de caminar.
- Mapa de dónde sale cada pato: `claude/mapa-mascotas-30-nov.md` en el Project.

Decisiones del dueño sobre estilo de movimiento: sutil, discreto y útil. No es un videojuego. Nada de estrellas ni carritos decorativos.

---

## 8. Diseño (resumen; el detalle está en la identidad)

- Temas: Perla (rosa y vino, el de siempre) y Diamante (azul acero y marino). Se cambian con el botón "Color"; la elección se guarda por persona.
- Variables en `:root`: colores (`--rojo` #C9006A, `--rosa` #FF5FA2, `--vino` #5B1624, `--crema` #FFF4E8; paleta vigente "Dulcería de noche", detalle en la identidad), degradados (`--grad-hero`), sombras, radios (8, 14, 22 y píldora), espaciado de 4 a 48 y zonas seguras de iPhone.
- Tipografías: Archivo Black (títulos), Caveat (toques manuscritos), Inter (texto).
- Se genera `*-diamante.css` desde Perla con `tools/generar_tema_diamante.py`: después de tocar los CSS de Perla hay que volver a correrlo.
- Panel: tema claro como el catálogo, degradado rosa de fondo, tarjetas blancas, radio 16, ancho máximo 1140.

---

## 9. Seguridad y datos

- Visibilidad del repositorio: `CLAUDE.md` de la carpeta dice que `drgnzzo/tiendita` es público (necesario para GitHub Pages gratis) y la bitácora del 26-nov lo llama privado. [VERIFICAR]. Mientras no se confirme, todo lo de `docs/` y `documentacion/` se trata como público: sin correos, PIN, llaves ni datos de personas. No van a Git: `data/local/`, `data/export/`, `logs/`, credenciales.
- Nunca se guardan contraseñas, PIN ni llaves en archivos ni en este manual.
- El sitio público no debe contener correos personales ni llaves. (`tools/coherencia.js` lo vigila.)
- El correo del dueño que recibe reportes vive en `CONFIG` del script (no se copia aquí).
- Los PIN se guardan con hash y sal; las sesiones son tokens firmados.

---

## 10. Pruebas y publicación

- Pruebas: `node tests/run.js` (138 pasaban el 30-nov). Usan `tests/gas_mock.js`, un servidor falso, y no tocan la hoja real.
- Coherencia: `node tools/coherencia.js`.
- Publicación: `TIENDITA.bat` en seis pasos: pruebas, git, subida del script a Apps Script (clasp), subida a GitHub, y aviso final "LISTO". Corre desde una copia temporal para que el `git pull` no lo cierre. Una tarea programada (`TienditaAuto`) publica sola cada 5 minutos cuando no cambió nada en los últimos 60 s.
- GitHub Pages tarda 3 a 5 minutos en mostrar lo nuevo. En el celular hay que recargar fuerte.
- Reglas: nunca `git stash`; no borrar archivos (mover a `_to_delete/`); subir `?v=` y `CACHE_VERSION` en cada cambio visible.

---

## 11. Cómo volver a armarlo desde cero

1. Crear el libro de Google con las hojas de la sección 6.1 (o correr `inicializarBD`).
2. Pegar `Código.gs` en un proyecto de Apps Script; correr "Configuración inicial v2"; anotar los PIN temporales.
3. Implementar como aplicación web (ejecutar como el dueño, acceso cualquiera) y copiar la URL `/exec`.
4. Poner esa URL en `docs/api.js` y `docs/admin/js/config.js`.
5. Subir `docs/` a un repositorio de GitHub y activar Pages desde la carpeta `/docs`.
6. Activar los triggers con `instalarTriggersAuto`.
7. Dar de alta a los clientes en Usuarios (correo, nombre, límite).
8. Cargar productos (Productos o "Nuevo producto"), hacer el conteo físico y correr "Saldo inicial" una vez.
9. Dejar las secciones nuevas apagadas y prenderlas una por una.
10. Instalar la app en el celular desde el navegador.

---

## 12. Reglas del dueño (decisiones que mandan)

- Español sencillo. Sin emojis en la interfaz. Sin morado.
- Clientes entran solo con correo.
- Funciones nuevas nacen apagadas hasta que el dueño diga.
- Texto centrado o justificado, salvo tablas y textos largos. Sin huecos decorativos. App de una sola pantalla.
- Mascota sutil, útil, nunca estorbar. Solo el pato principal en el catálogo.
- Nada de pago para el chat.
- Cada tarea deja código probado y ESTADO.md al día.

## 12b. Guía editorial

Las reglas de escritura (mayúsculas, signos, puntos suspensivos, rayas, dinero, fechas, plurales, verbos, estados vacíos, palabras y nombres de producto) viven en `IDENTIDAD_CORPORATIVA.md`, sección 7.1. Al crear o cambiar un texto de pantalla se revisa contra esa lista y contra las alertas E01 a E06 de la herramienta.

## 13. Pendientes conocidos

- Modal "Editar producto" pegado a la izquierda en celular (debe quedar centrado; inputs a 16 px para que iOS no haga zoom).
- Login: quitar el `focus()` automático que abre el teclado.
- Intro del beso: ocultar el login mientras corre.
- Chat: abrir/cerrar suave, teclado que no empuje, atajos.
- Ver en pantalla el reporte de Victor y el "Corte actual" de un producto.
- En la hoja: Saldo inicial y el conteo físico.
- Ícono de pantalla de inicio del panel: `admin/index.html` apunta a `./img/logo-180.png` y ese archivo no existe (solo está `logo-192.png`).
- Emojis detectados en pantalla (ver alertas C02 de la herramienta): íconos de categoría en `admin/js/ui.js`, lupa y bolsa en `catalogo.html`, y `perfil.html`.
- Editorial: unificar "…", rayas, formato de dinero, singular/plural, estados vacíos, "Panel" contra "Admin", y corregir nombres de producto en la hoja (lista completa en `IDENTIDAD_CORPORATIVA.md`, sección 7.1).
- Quitar el nombre de una persona del mensaje de login y de los textos de Secciones.
- Reportes: no mostrar "-100% vs. mes anterior" al inicio del mes.
- Sincronizar este manual con la carpeta real.

---

## Historial del manual

- 2026-12-01: primera versión (base provisional) a partir de la copia del 30-nov. Incluye mapa técnico, pantallas, panel, servidor, mascota, diseño, publicación y receta de reconstrucción. Se agrega `tools/coherencia.js`.
