// Foto de combo: junta las fotos individuales de cada producto en un abanico (sin crear imagenes nuevas).
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
// Las fotos de Cloudinary se piden mas chicas para que carguen rapido.
export const chica = (u) => String(u || '').replace(/w_(900|700),h_(900|700)/, 'w_320,h_320');
// items: [{ nombre, cantidad, img }]  ->  texto HTML (usar con raw())
export function collage(items) {
  const l = (items || []).slice(0, 6);
  if (!l.length) return '';
  return '<div class="coll coll--' + l.length + '" aria-hidden="true">' + l.map((it) =>
    '<span class="coll__it">' + (it.img ? '<img src="' + esc(chica(it.img)) + '" alt="" loading="lazy" decoding="async">'
      : '<b>' + esc(String(it.nombre || '?').charAt(0).toUpperCase()) + '</b>') +
    (it.cantidad > 1 ? '<i>×' + it.cantidad + '</i>' : '') + '</span>').join('') + '</div>';
}
