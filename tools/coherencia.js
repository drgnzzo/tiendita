#!/usr/bin/env node
/* Tiendita: revisa que el código y la documentación sigan alineados con la identidad y entre sí.
   Uso:   node tools/coherencia.js            (reporte en pantalla)
          node tools/coherencia.js --json     (para otras herramientas)
   No cambia ningún archivo. Sale con código 0 aunque haya alertas; con --estricto sale 1 si hay alertas ALTAS.
   Reglas: ver documentacion/IDENTIDAD_CORPORATIVA.md (sección "Reglas de coherencia"). */
'use strict';
const fs = require('fs');
const path = require('path');
const RAIZ = path.resolve(__dirname, '..');
const DOCS = path.join(RAIZ, 'docs');
const DOC_MANUAL = path.join(RAIZ, 'documentacion', 'MANUAL_PROYECTO.md');
const alertas = [];
const alerta = (nivel, regla, archivo, texto) => alertas.push({ nivel, regla, archivo: archivo ? path.relative(RAIZ, archivo).replace(/\\/g, '/') : '', texto });

function listar(dir, ext, prof = 4) {
  const out = [];
  if (!fs.existsSync(dir) || prof < 0) return out;
  for (const n of fs.readdirSync(dir)) {
    if (n === 'mascota' || n === 'node_modules' || n.startsWith('.')) continue;
    const p = path.join(dir, n), st = fs.statSync(p);
    if (st.isDirectory()) out.push(...listar(p, ext, prof - 1));
    else if (ext.some((e) => n.endsWith(e))) out.push(p);
  }
  return out;
}
const leer = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (_) { return ''; } };
const lineaDe = (txt, idx) => txt.slice(0, idx).split('\n').length;

// ---------- utilidades de color ----------
function hexARgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length === 8) h = h.slice(0, 6);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function tono([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d === 0) return { h: 0, s: 0, l: (mx + mn) / 2 };
  const l = (mx + mn) / 2, s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return { h, s, l };
}

const web = listar(DOCS, ['.css', '.html', '.js']);
const sinLibs = web.filter((f) => !/qrcode|min\.js/i.test(f));

// ---------- C01: nada morado ----------
for (const f of sinLibs.filter((x) => /\.(css|html)$/.test(x) || /\.js$/.test(x))) {
  const t = leer(f);
  const re = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
  let m;
  while ((m = re.exec(t))) {
    const { h, s, l } = tono(hexARgb(m[1]));
    if (h >= 255 && h <= 310 && s > 0.22 && l > 0.12 && l < 0.92) alerta('ALTA', 'C01 sin morado', f, `línea ${lineaDe(t, m.index)}: ${m[0]} se ve morado (tono ${Math.round(h)}°).`);
  }
}

// ---------- C02: sin emojis en lo que ve la gente ----------
const PERMITIDOS = new Set(['✕', '×', '→', '←', '✓', '✔', '•', '·', '…', '—', '–', '↑', '↓', '▾', '▸', '★', '☆', '©', '®', '€', '¿', '¡', '♥', '♡']);
const reEmoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu;
const candidatos = [...sinLibs, path.join(RAIZ, 'apps-script', 'Código.gs')];
for (const f of candidatos) {
  const t = leer(f);
  let m, vistos = 0;
  while ((m = reEmoji.exec(t)) && vistos < 4) {
    if (PERMITIDOS.has(m[0]) || m[0] === '️') continue;
    const ini = t.lastIndexOf('\n', m.index) + 1;
    const lin = t.slice(ini, t.indexOf('\n', m.index)).trim();
    if (/^\s*(\/\/|\*|\/\*)/.test(lin)) continue; // comentarios no cuentan
    vistos++;
    alerta(/Código\.gs$/.test(f) ? 'BAJA' : 'MEDIA', /Código\.gs$/.test(f) ? 'C02 emojis en el menú de la hoja' : 'C02 sin emojis en pantalla', f, `línea ${lineaDe(t, m.index)}: aparece ${m[0]} (U+${m[0].codePointAt(0).toString(16).toUpperCase()}).`);
  }
}

// ---------- C03: tipografías de la marca ----------
const FUENTES_OK = ['archivo black', 'anton', 'caveat', 'inter', 'system-ui', '-apple-system', 'sans-serif', 'cursive', 'monospace', 'serif', 'inherit', 'segoe ui', 'ui-monospace', 'consolas', 'courier new', 'arial', 'helvetica', 'roboto', 'georgia', 'blinkmacsystemfont', 'var(--fuente-display)', 'var(--fuente-script)', 'var(--fuente-body)', 'ui-sans-serif', 'sf mono', 'menlo'];
for (const f of sinLibs.filter((x) => /\.(css|html)$/.test(x))) {
  const t = leer(f);
  const re = /font-family\s*:\s*([^;}"]+)/gi;
  let m;
  while ((m = re.exec(t))) {
    m[1].split(',').map((s) => s.trim().replace(/['"]/g, '').toLowerCase()).filter(Boolean).forEach((fam) => {
      if (!FUENTES_OK.includes(fam) && !fam.startsWith('var(')) alerta('MEDIA', 'C03 tipografía fuera de marca', f, `línea ${lineaDe(t, m.index)}: usa "${fam}".`);
    });
  }
}

// ---------- C04: versiones ?v= apuntan a archivos que existen ----------
for (const f of web.filter((x) => x.endsWith('.html'))) {
  const t = leer(f), base = path.dirname(f);
  const re = /(?:src|href)=["']([^"'#?]+\.(?:js|css|webp|png|json))(?:\?v=(\d+))?["']/g;
  let m;
  while ((m = re.exec(t))) {
    if (/^https?:|^\/\//.test(m[1])) continue;
    const dest = path.resolve(base, m[1]);
    if (!fs.existsSync(dest)) alerta('ALTA', 'C04 archivo referenciado no existe', f, `línea ${lineaDe(t, m.index)}: ${m[1]} no está en la carpeta.`);
    else if (/\.(js|css)$/.test(m[1]) && !m[2]) alerta('BAJA', 'C04 sin número de versión', f, `línea ${lineaDe(t, m.index)}: ${m[1]} no lleva ?v=N (el celular puede quedarse con el viejo).`);
  }
}

// ---------- C05: service worker ----------
const sw = leer(path.join(DOCS, 'sw.js'));
const ver = /CACHE_VERSION\s*=\s*'([^']+)'/.exec(sw);
if (!ver) alerta('ALTA', 'C05 service worker', path.join(DOCS, 'sw.js'), 'No encuentro CACHE_VERSION.');

// ---------- C06: datos personales en lo público ----------
for (const f of sinLibs) {
  const t = leer(f);
  const re = /[A-Za-z0-9._%+-]+@(gmail|hotmail|outlook|yahoo)\.[a-z.]+/g;
  let m;
  while ((m = re.exec(t))) if (!/^(tu|tucorreo|ejemplo|correo|nombre|usuario)[._]?/i.test(m[0])) alerta('ALTA', 'C06 correo personal en archivo público', f, `línea ${lineaDe(t, m.index)}: ${m[0]} (docs/ se publica en internet).`);
}

// ---------- E: editorial (cómo se escriben los textos) ----------
const vistaTxt = [...sinLibs.filter((x) => /\.(html|js)$/.test(x)), path.join(RAIZ, 'apps-script', 'Código.gs')];
for (const f of vistaTxt) {
  const t = leer(f), lineas = t.split('\n');
  const esGs = /Código\.gs$/.test(f);
  lineas.forEach((lin, i) => {
    const L = lin.trim();
    if (/^(\/\/|\*|\/\*)/.test(L)) return;
    const n = i + 1;
    // E01: tres puntos en vez de "…" (solo cuando va pegado a una palabra y cierra comillas o etiqueta)
    if (/[A-Za-zÁÉÍÓÚáéíóúñ]\.\.\.(['"`<])/.test(L) && !/\.\.\.[A-Za-z_$\[(]/.test(L)) alerta('BAJA', 'E01 puntos suspensivos: usar "…" y no "..."', f, `línea ${n}: ${L.slice(0, 90)}`);
    // E02: raya larga con espacios dentro de un texto visible
    if (/['"`>][^'"`<]*\s—\s[^'"`<]*['"`<]/.test(L) && !esGs) alerta('BAJA', 'E02 raya " — " en textos: usar ":" o "." ', f, `línea ${n}: ${L.slice(0, 90)}`);
    // E03: nombres de personas en mensajes
    if (/['"`][^'"`]*\b(Samantha|Victor|Jasso)\b[^'"`]*['"`]/.test(L) && !/^\s*(const|let|var)\s+ADMINS?_/.test(L) && !/ADMIN_EMAIL|\(Admin\)/.test(L)) alerta('MEDIA', 'E03 nombre de persona dentro de un texto', f, `línea ${n}: ${L.slice(0, 90)}`);
    // E04: anglicismos que el dueño no usa
    if (/['"`>][^'"`<]*\bSheet\b[^'"`<]*['"`<]/.test(L) && !/Sheets?\.|getSheet|SpreadsheetApp|\.Sheet|sheet__|Sheet\(/.test(L) && !esGs) alerta('BAJA', 'E04 decir "la hoja" y no "el Sheet"', f, `línea ${n}: ${L.slice(0, 90)}`);
    // E05: plural fijo ("1 productos")
    if (/(\$\{[^}]+\}|<\/span>)\s+(productos|compras|piezas|personas|premios|ventas)\b/.test(L)) alerta('MEDIA', 'E05 plural fijo (con 1 dice "1 productos")', f, `línea ${n}: ${L.slice(0, 100)}`);
    // E06: dinero escrito a mano con formatos distintos
    if (/['"`]\$\d+\.\d{2}['"`]/.test(L) && !/\$0\.00/.test(L)) alerta('BAJA', 'E06 dinero a mano: usar la función de dinero', f, `línea ${n}: ${L.slice(0, 90)}`);
  });
}

// ---------- C07: manual al día con el código ----------
const manual = leer(DOC_MANUAL);
if (!manual) {
  alerta('ALTA', 'C07 manual', DOC_MANUAL, 'No existe documentacion/MANUAL_PROYECTO.md.');
} else {
  const menciona = (s) => manual.includes(s);
  // archivos de la web
  for (const f of web) {
    const rel = path.relative(DOCS, f).replace(/\\/g, '/');
    const nombre = path.basename(f);
    if (/\.(html|js)$/.test(nombre) && !/qrcode/i.test(nombre) && !menciona(nombre) && !menciona(rel))
      alerta('MEDIA', 'C07 archivo sin documentar', f, `${rel} no aparece en el manual.`);
  }
  // rutas del backend
  const gs = leer(path.join(RAIZ, 'apps-script', 'Código.gs'));
  const bloque = /const API_RUTAS = \{([\s\S]*?)\n\};/.exec(gs);
  if (bloque) {
    const re = /^\s*'?([a-zA-Z.]+)'?\s*:/gm;
    let m;
    while ((m = re.exec(bloque[1]))) if (!menciona(m[1])) alerta('MEDIA', 'C07 ruta de la API sin documentar', path.join(RAIZ, 'apps-script', 'Código.gs'), `La ruta "${m[1]}" no está en el manual.`);
  }
  // hojas del libro
  const hojas = /HOJAS:\s*\{([\s\S]*?)\}/.exec(gs);
  if (hojas) {
    const re = /:\s*'([^']+)'/g;
    let m;
    while ((m = re.exec(hojas[1]))) if (!menciona(m[1])) alerta('MEDIA', 'C07 hoja sin documentar', path.join(RAIZ, 'apps-script', 'Código.gs'), `La hoja "${m[1]}" no está en el manual.`);
  }
  // pestañas del panel
  for (const f of listar(path.join(DOCS, 'admin', 'js'), ['.js'])) {
    const t = leer(f);
    const re = /\{\s*id:\s*'([a-z]+)',\s*nombre:\s*'([^']+)'/g;
    let m;
    while ((m = re.exec(t))) if (!menciona(m[2])) alerta('MEDIA', 'C07 pestaña sin documentar', f, `La pestaña "${m[2]}" no está en el manual.`);
  }
  // documentado pero ya no existe
  const reArch = /`((?:docs\/)?[A-Za-z0-9_\-./]+\.(?:js|html|css))`/g;
  let m;
  const existentes = new Set(web.map((f) => path.relative(DOCS, f).replace(/\\/g, '/')).concat(web.map((f) => path.basename(f))));
  const vistos = new Set();
  while ((m = reArch.exec(manual))) {
    const n = m[1].replace(/^docs\//, '');
    if (vistos.has(n)) continue; vistos.add(n);
    if (/^(tests|tools|apps-script)\//.test(n) || n === 'Código.gs' || /^(run|gas_mock|coherencia)\.js$/.test(n) || n === 'config.js') continue;
    if (!existentes.has(n) && !existentes.has(path.basename(n))) alerta('BAJA', 'C07 documentado pero ya no existe', DOC_MANUAL, `El manual nombra ${m[1]} y no está en la carpeta.`);
  }
  const ult = /Última revisión contra el código:\s*([0-9-]+)/.exec(manual);
  if (!ult) alerta('BAJA', 'C07 manual', DOC_MANUAL, 'Falta la línea "Última revisión contra el código: AAAA-MM-DD".');
}

// ---------- salida ----------
const orden = { ALTA: 0, MEDIA: 1, BAJA: 2 };
alertas.sort((a, b) => orden[a.nivel] - orden[b.nivel] || a.regla.localeCompare(b.regla));
if (process.argv.includes('--json')) { console.log(JSON.stringify(alertas, null, 2)); }
else {
  const c = { ALTA: 0, MEDIA: 0, BAJA: 0 }; alertas.forEach((a) => c[a.nivel]++);
  console.log(`Coherencia Tiendita: ${alertas.length} alerta(s)  (altas ${c.ALTA}, medias ${c.MEDIA}, bajas ${c.BAJA})`);
  let ult = '';
  for (const a of alertas) {
    if (a.regla !== ult) { console.log('\n' + a.regla); ult = a.regla; }
    console.log(`  [${a.nivel}] ${a.archivo}${a.archivo ? ': ' : ''}${a.texto}`);
  }
  if (!alertas.length) console.log('Todo alineado.');
}
process.exit(process.argv.includes('--estricto') && alertas.some((a) => a.nivel === 'ALTA') ? 1 : 0);
