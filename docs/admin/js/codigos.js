// Códigos para imprimir: QR (para pegar en la tienda) y EAN-13 (etiquetas de producto).
// Sin librerías externas. QR: modo bytes, corrección M, versiones 1 a 6 (hasta 106 caracteres).

// ---------- QR ----------
const EXP = new Array(512), LOG = new Array(256);
(function () {
  let x = 1;
  for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();
const gmul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function generador(n) {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const ng = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= gmul(g[j], EXP[i]); }
    g = ng;
  }
  return g;
}
function resto(datos, n) {
  const g = generador(n);
  const r = new Array(n).fill(0);
  for (const b of datos) {
    const f = b ^ r.shift();
    r.push(0);
    if (f) for (let i = 0; i < n; i++) r[i] ^= gmul(g[i + 1], f);
  }
  return r;
}

// Corrección M: [codewords de corrección por bloque, cantidad de bloques, datos por bloque]
const VERSIONES_M = [null, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27]];

function utf8(texto) {
  const out = [];
  const bytes = unescape(encodeURIComponent(texto));
  for (let i = 0; i < bytes.length; i++) out.push(bytes.charCodeAt(i));
  return out;
}

function codewords(bytes) {
  for (let v = 1; v <= 6; v++) {
    const [ec, nb, db] = VERSIONES_M[v];
    const total = nb * db;
    if (bytes.length > total - 2) continue;
    const bits = [];
    const poner = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    poner(4, 4); poner(bytes.length, 8);
    bytes.forEach(b => poner(b, 8));
    poner(0, Math.min(4, total * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const datos = [];
    for (let i = 0; i < bits.length; i += 8) datos.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let pad = 0xEC; datos.length < total; pad ^= 0xEC ^ 0x11) datos.push(pad);
    const bloques = [], eccs = [];
    for (let b = 0; b < nb; b++) {
      const parte = datos.slice(b * db, (b + 1) * db);
      bloques.push(parte); eccs.push(resto(parte, ec));
    }
    const out = [];
    for (let i = 0; i < db; i++) bloques.forEach(b => out.push(b[i]));
    for (let i = 0; i < ec; i++) eccs.forEach(e => out.push(e[i]));
    return { version: v, palabras: out };
  }
  throw new Error('El texto es muy largo para el QR (máximo 106 caracteres).');
}

function matrizBase(v) {
  const size = 17 + 4 * v;
  const m = Array.from({ length: size }, () => new Array(size).fill(false));
  const f = Array.from({ length: size }, () => new Array(size).fill(false));
  const poner = (x, y, d) => { m[y][x] = d; f[y][x] = true; };
  const buscador = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      poner(x, y, d !== 2 && d !== 4);
    }
  };
  buscador(3, 3); buscador(size - 4, 3); buscador(3, size - 4);
  for (let i = 0; i < size; i++) { if (!f[6][i]) poner(i, 6, i % 2 === 0); if (!f[i][6]) poner(6, i, i % 2 === 0); }
  if (v >= 2) {
    const pos = [6, size - 7];
    pos.forEach(cy => pos.forEach(cx => {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) poner(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
  }
  // reservar formato
  for (let i = 0; i < 9; i++) { f[8][i] = true; f[i][8] = true; }
  for (let i = 0; i < 8; i++) { f[8][size - 1 - i] = true; f[size - 1 - i][8] = true; }
  poner(8, size - 8, true);
  return { m, f, size };
}

function colocar(m, f, size, palabras) {
  const bits = [];
  palabras.forEach(w => { for (let i = 7; i >= 0; i--) bits.push((w >>> i) & 1); });
  const resto = size >= 25 ? 7 : 0;
  for (let i = 0; i < resto; i++) bits.push(0);
  let k = 0, sube = true;
  for (let x = size - 1; x >= 1; x -= 2) {
    if (x === 6) x = 5;
    for (let n = 0; n < size; n++) {
      const y = sube ? size - 1 - n : n;
      for (let dx = 0; dx < 2; dx++) {
        const cx = x - dx;
        if (f[y][cx]) continue;
        m[y][cx] = k < bits.length ? bits[k] === 1 : false;
        k++;
      }
    }
    sube = !sube;
  }
}

const MASCARAS = [
  (r, c) => (r + c) % 2 === 0, (r, c) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => ((((r + c) % 2) + ((r * c) % 3)) % 2) === 0
];

function formato(m, size, mascara) {
  const data = (0 << 3) | mascara; // corrección M = 00
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;
  const b = i => ((bits >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) m[i][8] = b(i);
  m[7][8] = b(6); m[8][8] = b(7); m[8][7] = b(8);
  for (let i = 9; i < 15; i++) m[8][14 - i] = b(i);
  for (let i = 0; i < 8; i++) m[8][size - 1 - i] = b(i);
  for (let i = 8; i < 15; i++) m[size - 15 + i][8] = b(i);
  m[size - 8][8] = true;
}

function penalizacion(m, size) {
  let p = 0;
  const lineas = [];
  for (let i = 0; i < size; i++) { lineas.push(m[i].slice()); lineas.push(m.map(r => r[i])); }
  lineas.forEach(l => {
    let corrida = 1;
    for (let i = 1; i <= l.length; i++) {
      if (i < l.length && l[i] === l[i - 1]) corrida++;
      else { if (corrida >= 5) p += 3 + corrida - 5; corrida = 1; }
    }
    const s = l.map(x => (x ? '1' : '0')).join('');
    for (const pat of ['10111010000', '00001011101']) { let j = -1; while ((j = s.indexOf(pat, j + 1)) >= 0) p += 40; }
  });
  for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) {
    const c = m[y][x];
    if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3;
  }
  let oscuros = 0;
  m.forEach(r => r.forEach(c => { if (c) oscuros++; }));
  const total = size * size;
  p += (Math.ceil(Math.abs(oscuros * 20 - total * 10) / total) - 1) * 10;
  return p;
}

export function qrMatriz(texto) {
  const { version, palabras } = codewords(utf8(String(texto)));
  let mejor = null, mejorP = Infinity;
  for (let mk = 0; mk < 8; mk++) {
    const { m, f, size } = matrizBase(version);
    colocar(m, f, size, palabras);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!f[y][x] && MASCARAS[mk](y, x)) m[y][x] = !m[y][x];
    formato(m, size, mk);
    const p = penalizacion(m, size);
    if (p < mejorP) { mejorP = p; mejor = m; }
  }
  return mejor;
}

export function qrSvg(texto, px) {
  const m = qrMatriz(texto);
  const n = m.length, q = 4, lado = n + q * 2;
  let d = '';
  m.forEach((fila, y) => fila.forEach((c, x) => { if (c) d += 'M' + (x + q) + ',' + (y + q) + 'h1v1h-1z'; }));
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + lado + ' ' + lado + '" width="' + (px || 240) + '" height="' + (px || 240) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
}

// ---------- EAN-13 ----------
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const R = L.map(s => s.split('').map(b => (b === '1' ? '0' : '1')).join(''));
const PARIDAD = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

export function eanControl(d12) {
  let s = 0;
  for (let i = 0; i < 12; i++) s += Number(d12[i]) * (i % 2 ? 3 : 1);
  return (10 - (s % 10)) % 10;
}

// Devuelve el EAN-13 válido o '' si el texto no lo es (acepta UPC-A de 12 dígitos).
export function eanNormalizar(codigo) {
  let c = String(codigo || '').replace(/\D/g, '');
  if (c.length === 12) c = '0' + c;
  if (c.length !== 13) return '';
  return eanControl(c.slice(0, 12)) === Number(c[12]) ? c : '';
}

// Código interno (rango 200…, de uso libre en tiendas) a partir de un consecutivo.
export function eanInterno(n) {
  const base = '200' + String(n).padStart(9, '0');
  return base + eanControl(base);
}

export function ean13Bits(codigo) {
  const c = eanNormalizar(codigo);
  if (!c) throw new Error('Código EAN-13 no válido');
  const par = PARIDAD[Number(c[0])];
  let bits = '101';
  for (let i = 0; i < 6; i++) bits += (par[i] === 'L' ? L : G)[Number(c[i + 1])];
  bits += '01010';
  for (let i = 0; i < 6; i++) bits += R[Number(c[i + 7])];
  return bits + '101';
}

export function ean13Svg(codigo, ancho, alto) {
  const c = eanNormalizar(codigo);
  const bits = ean13Bits(c);
  const q = 9, w = bits.length + q * 2, h = 60;
  let barras = '';
  for (let i = 0; i < bits.length; i++) if (bits[i] === '1') barras += '<rect x="' + (q + i) + '" y="0" width="1" height="' + (h - 10) + '"/>';
  const txt = '<text x="' + (q + 3 + 21) + '" y="' + (h - 1) + '" text-anchor="middle" font-size="9" font-family="monospace">' + c.slice(1, 7) + '</text>' +
    '<text x="' + (q + 3 + 21 + 46) + '" y="' + (h - 1) + '" text-anchor="middle" font-size="9" font-family="monospace">' + c.slice(7) + '</text>' +
    '<text x="' + (q - 2) + '" y="' + (h - 1) + '" text-anchor="end" font-size="9" font-family="monospace">' + c[0] + '</text>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + (ancho || 190) + '" height="' + (alto || 60) + '" preserveAspectRatio="none" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">' + barras + '</g>' + txt + '</svg>';
}
