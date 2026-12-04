// Fechas con el dia de la semana (Lunes, Martes...). Acepta "dd/MM", "dd/MM/yyyy" o "dd/MM/yyyy HH:mm".
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export function nombreDia(f) {
  const m = /^\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/.exec(String(f == null ? '' : f));
  if (!m) return '';
  const hoy = new Date();
  let a = m[3] ? Number(m[3]) : hoy.getFullYear();
  let d = new Date(a, Number(m[2]) - 1, Number(m[1]));
  if (!m[3] && d.getTime() > hoy.getTime() + 2 * 864e5) d = new Date(a - 1, Number(m[2]) - 1, Number(m[1]));
  return isNaN(d.getTime()) ? '' : DIAS[d.getDay()];
}
// "Lunes 01/12/2026" (si no se entiende la fecha, la regresa igual)
export const conDia = (f) => { const n = nombreDia(f); return n ? n + ' ' + f : String(f == null ? '' : f); };
// Para las barras: "Lun" arriba de "01/12"
export const diaCorto = (f) => nombreDia(f).slice(0, 3);
// Tooltip de las barras del mes: "Lunes 1" (mes viene como yyyy-MM)
export function diaMes(mes, n) {
  const [a, m] = String(mes || '').split('-').map(Number);
  const d = new Date(a, (m || 1) - 1, n);
  return isNaN(d.getTime()) ? 'Día ' + n : DIAS[d.getDay()] + ' ' + n;
}
