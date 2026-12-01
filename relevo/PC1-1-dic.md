# Relevo PC1 — 1-dic-2026 (cierre de sesión)

## Estado real (lo primero que hay que saber)
- La web publicada (https://drgnzzo.github.io/tiendita/) va ATRÁS de esta carpeta. Última publicación: 30-nov 04:59 (hora MX). Publicado hoy: index con pato-inicio v9, titulo-interactivo v2, desfile v6, extras v8, siesta v1, sw `tiendita-v99`. En la carpeta debería haber versiones más nuevas (pato-inicio v13, titulo-interactivo v3, extras v9, sam v9, sw v117).
- Causa probable: la tarea `TienditaAuto` no subió (PC apagada/dormida o tests fallando). REVISAR primero: logs/ y las hojas SALUD y SYS_SYNC_LOG del Sheet.
- Esta sesión perdió la conexión con la PC después de las 04:57 del 30-nov. Los cambios de la sección A se probaron en el mock de la nube pero NO se guardaron en la carpeta ni se corrieron los tests reales.

## Hecho (probado en mock; 138 tests pasaban antes de la sección A)
- Admin rediseñado (tema claro), tocar foto/nombre/+ agrega producto, patos de ambiente, siesta, SAM duerme/camina, título interactivo del login, intro del beso ligera, corazones sin límite, etc. Detalle en ESTADO.md hasta la entrada "(4d)".

## A) Pendiente de guardar (archivos entregados en el chat de esta sesión)
1. `docs/desfile.js` NUEVO: el desfile de patos ya no va solo por el suelo. Caminos aleatorios sin repetir el anterior: suelo, ola, diagonal, pared (trepan por los lados) y techo (colgados). Capa a pantalla completa, siempre dentro de la pantalla, pasos por distancia recorrida, conserva el susto con el ratón. Probado a 1440 y 390. La ola va baja (base `H - H_MAMA*1.25`, amplitud `min(H*.05, 36)`) para no pasar sobre la tarjeta del login.
2. `docs/siesta.js`: se ajustó a celular/tablet (tamaño 62%/82%/100%, 3 patos en celular, se paran encima de `.app-bottomnav`). DESPUÉS el usuario pidió "solo el pato principal": la versión final trae `return;` al inicio (siesta APAGADA).
3. `docs/extras.js`: `ambiente()` con `return;` al inicio (ya no se asoman patos de ambiente en el catálogo).
4. Subir versiones para que el celular no use archivos viejos: `desfile.js?v=7` en index.html; `extras.js?v=10` y `siesta.js?v=2` en catalogo.html y perfil.html; `CACHE_VERSION` en sw.js a `tiendita-v118`.
5. Correr `node tests/run.js` (deben pasar 138), actualizar ESTADO.md y subir con TIENDITA.bat.

## Pendiente del usuario / ideas
- El usuario dijo que no le sale el pato (SAM) en la web: puede ser caché o service worker viejo (v99). Pedir Ctrl+F5 y des-registrar el service worker; confirmar en qué página falta y revisar la consola.
- Preguntarle si también quiere quitar los patos que se asoman en el login (por ahora siguen).
- Mario Paint: aún no eligió (sellos de patos, juego tipo matamoscas, lienzo). Cuidado: "no es un videojuego"; debe ser sutil y útil.
- Sin conectar: gestos de SAM rasca/risa/guiño. SAM no tiene sprite de ojos cerrados. El análisis de Wario World/Pokémon quedó corto.
- El usuario limpia `_to_delete/` a mano.

## Cómo continuar
1. Leer ESTADO.md y este archivo. Abrir el chat desde la app de escritorio con la carpeta Tiendita conectada.
2. Revisar por qué no publicó `TienditaAuto` (logs/, SALUD, SYS_SYNC_LOG) antes de tocar nada.
3. Guardar los archivos de la sección A, subir versiones, correr tests, actualizar ESTADO.md y subir con TIENDITA.bat.
4. No usar `git stash`. No borrar archivos (mover a `_to_delete/`). Nunca pedir ni guardar contraseñas.
