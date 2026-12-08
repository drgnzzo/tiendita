# Relevo PC1 (1-dic noche)

## Hecho
- PC1 al dia con PC2 (GitHub 468504b o posterior, Apps Script @94). TIENDITA.bat corre solo cada 5 min (AUTO-INSTALAR.bat); latido en logs\auto_vivo.txt.
- Desfile v7 (rutas variadas), SAM v11 (transicion entre poses), sw v103, pruebas 141 ok.
- Documentos nuevos en documentacion/: MANUAL_PROYECTO.md (provisional) e IDENTIDAD_CORPORATIVA.md; herramienta tools/coherencia.js.

## Pendiente
- Instalar la automatica en PC2 (AUTO-INSTALAR.bat una vez).
- Revision visual con Chrome (catalogo, perfil, admin con sesion) y editorial: puntos suspensivos "...", rayas " — ", dinero con un solo formato, "Panel" vs "Admin", nombres de personas en textos.
- Sincronizar el manual con el codigo real (quitar PROVISIONAL) y aprobar mision/vision/valores.
- Pendientes del usuario del 1-dic: modal Editar producto centrado, mejorar chat de SAM, Saldo inicial y conteo fisico en la hoja.

## Como continuar
Leer ESTADO.md, relevo/BITACORA.md y relevo/PC2.md. No hace falta correr TIENDITA.bat a mano si la automatica esta activa; si no, correrlo primero.

## 7-dic noche (PC1) - Chat de SAM sin IA de pago (catalogo.html)
- Atajos tocables bajo el chat: Cuanto debo, Cuanto me alcanza, Que hay de <2 categorias>, Lo mas barato. Reglas locales (sin servidor): 'que hay de botanas/snacks/bebidas...' y 'lo mas barato' se contestan con los productos en venta; lo demas sigue yendo a procesarBot.
- Abrir y cerrar suave (desvanecido 0.2 s), Esc cierra. Estilos en un <style> dentro de catalogo.html (no se toco styles.css).
- NO se subio sw (PC2 tiene sw v114 sin publicar; evitar choque). PC2: al unir, subir CACHE_VERSION si hace falta. No se toco ESTADO.md por la misma razon.
