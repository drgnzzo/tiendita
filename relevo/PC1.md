# Relevo PC1 (29-nov noche)

## Hecho
- 9 funciones por construir (apagadas por defecto); bienvenida ENCENDIDA (popup al iniciar sesion, sale en cada login).
- Fotos de productos en Cloudinary 900x900 sobre blanco; miniaturas en admin.
- Color Perla/Diamante (paleta Pokemon Shining Pearl / Brilliant Diamond).
- Catalogo: tablero unico sin huecos (huecos rellenos con patos y datos), tamano segun lo que MAS compra cada cliente; panel LED retro con lo mas pedido de la semana (no se detiene; tocar = llevar); todo centrado; tarjeta "Hola, nombre" grande con pato.
- Mascota: 15 stickers en docs/mascota/<clave>.webp (asomado, pulgar, abrazo, senala, duda, idea, corazones, lupa, laptop, megafono, saluda, ofrece, cadera, lista, dormido). Usos: popup, vacios, carrito, asistente (pato que mira lo que escribes), patos de ambiente, inicio (aro fijo + pato que respira suave y gira como papel al cambiar de pose).
- Asistente: globo 72 px abajo a la derecha.
- Arreglos: scroll fantasma en pantallas grandes (body compensa el zoom 1.25/1.5), SW pide HTML con cache no-cache.

## Pendiente
- El usuario sube sus propias fotos de producto (las actuales son de busqueda web, algunas aproximadas).
- Confirmar: 6 compras = premio, 30 dias para archivar agotados; escaner necesita codigos de barras; kiosco necesita tablet.
- Decidir zoom 1.5 en 2560 px vs 100 %.
- Perfil ("Mi cuenta") tiene scroll vertical por su contenido; revisar si se quiere compactar.
- Revisar admin en Diamante y vistas nuevas a 390/820.

## Como continuar
- GitHub Pages tarda 3-5 min despues de "verificado"; para ver lo ultimo abrir con ?x=<numero> o Ctrl+F5.
- Pruebas: `node tests/run.js` (132). Git: commit con -c user.name arc-caos; mover .git/*.lock a .git/stale-*.

## Actualizacion: una sola pantalla
- Hecho: sin scroll general; solo contenedores internos. Pendiente: revisar en vivo con Chrome (login, catalogo, popup, bot, perfil, admin) tras el deploy de Pages. Avisar al usuario solo cuando todo este estable.

## Actualizacion: SAM
- Hecho: sam.js + 36 stickers + hojas originales en mascota-hojas/. Pendiente: revisar en vivo (2560px zoom, admin) y ajustar. sw v89, extras.js v6.

## 30-nov
- Hecho: pato calmado (desvanecidos), SAM duerme/descansa, globos con accion, repisas quitadas y alineadas, encabezado del catalogo compacto, caminata de 10 cuadros en el desfile. sw v94.
- Pendiente: revisar en vivo (celular/tablet), usar las secuencias rasca/risa/guino/salto (generadas en la nube, aun no integradas), dibujo de SAM dormido propio.
- Seguir: esperar el despliegue de TienditaAuto (~5 min + Pages) y probar con ?x=1.
- 30-nov noche: arreglada ruta de dibujos de SAM en admin; patitos del desfile reaccionan al mouse; sw v95. Pendiente: sprites tranquilos del logo y de pato volando.
- 30-nov: cuadros de animacion conectados (risa, guino, rasca). Falta hoja tranquila para respirar/parpadear y pato volando.

## 30-nov noche (PC1)
- Hecho: globos de SAM solo con preguntas probadas (debo / me alcanza / mi cuenta); bug "cuanto" vs "cuenta" del chat corregido con pruebas; contorno blanco sticker en SAM; sam v6, sw v97.
- Pendiente: esperar que TienditaAuto publique y verificar en vivo (sam.js?v=6, catalogo.html con tiendita_preguntar); contorno en otros patos si el usuario lo pide; borrar _to_delete/.
- Como continuar: git status, correr node tests/run.js, mirar ESTADO.md seccion 30-nov noche.
- Contorno sticker extendido a todos los patos (css v63/v62, desfile v4, sw v98). Pendiente: verificar en vivo tras publicar.
- Login: pato por cuadros (mascota/logo), corazones en rafaga desde el centro, desfile por distancia. v: pato-inicio 8, desfile 5, sw v99. Pendiente: ver en vivo y ajustar velocidad/frecuencia segun el usuario.
- Intro del beso en login + corazoncitos al agregar en catalogo. Esperando que TienditaAuto publique (necesita 60 s sin archivos modificados). Siguiente: investigar menus de Wario World y Pokemon a fondo y proponer.
- Intro v5 listo y probado (sobre el icono del logo, suave, sin bloquear). Publicar con TienditaAuto; no hacer 'git stash' (deja index.lock y frena la publicacion).
- Login: repertorio 11 movimientos + reaccion a raton/toque + corazones al clic. Falta confirmar en vivo el desfile y el ambiente (el usuario dice que no los ve).

- 30-nov: panel admin rediseñado (ver ESTADO.md) y tap en producto = agregar. Pendiente: patitos abajo/arriba y verificar en vivo.
- 30-nov: patos laterales, desfile, SAM dormido y gestos de fotos (ver ESTADO). Pendiente verificar en vivo.
- 30-nov: SAM camina por fotogramas (v8). Pendiente: gestos rasca/risa/guino.
- 30-nov: siesta, sin selección, corazones sin límite, LED rápido (ver ESTADO). Pendiente: Mario Paint (el usuario no precisó qué quiere), gestos SAM rasca/risa.
- 30-nov: quitado carrito viajero; respuesta al toque global + logo. Ver ESTADO.
