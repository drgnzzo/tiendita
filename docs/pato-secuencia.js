/* Da vida a un sticker de SAM: respira suave y, de vez en cuando, llega a otra pose con una SECUENCIA de dibujos
   (se agacha, salta, cae; o camina en su lugar; o se asusta y se recompone). Sin giros ni volteos. */
(function () {
  'use strict';
  var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function azar(a, b) { return a + Math.random() * (b - a); }
  function facil(x) { return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  // paso de la secuencia: imagen, duracion en ms, y valores inicial/final de altura, ancho y alto
  function P(pose, d, y0, y1, sx0, sx1, sy0, sy1) { return { pose: pose, d: d, y0: y0, y1: y1, sx0: sx0, sx1: sx1, sy0: sy0, sy1: sy1 }; }
  var CARGADAS = {};
  function precarga(n) { if (!CARGADAS[n]) { CARGADAS[n] = 1; new Image().src = './mascota/' + n + '.webp'; } }
  ['agazapa', 'salta1', 'salta2', 'camina1', 'camina2', 'susto'].forEach(precarga);

  function armar(B, H) {
    var r = Math.random();
    if (r < .5) return [P('agazapa', 170, 0, 0, 1, 1.06, 1, .92), P('salta1', 250, 0, -H, 1.06, .97, .92, 1.06),
                        P('salta2', 230, -H, 0, .97, 1.02, 1.06, .96), P(B, 260, 0, 0, 1.05, 1, .9, 1)];
    if (r < .75) return [P('camina1', 160, 0, -2, 1, 1, 1, 1), P('camina2', 160, -2, 0, 1, 1, 1, 1),
                         P('camina1', 160, 0, -2, 1, 1, 1, 1), P('camina2', 160, -2, 0, 1, 1, 1, 1), P(B, 240, 0, 0, 1.03, 1, .95, 1)];
    return [P('susto', 300, 0, -H * .4, 1, 1.04, 1, 1.03), P(B, 320, -H * .4, 0, 1.04, 1, 1.03, 1)];
  }

  // img: la imagen. o.base: transform fijo que va antes (ej. 'translateX(-50%)'); o.poses: lista; o.inicial; o.salto: altura px
  // o.cada: [min,max] ms entre cambios; o.alLlegar(pose): se llama cuando termina de llegar a una pose
  function vivir(img, o) {
    if (quieto || !img) return;
    o = o || {};
    var base = o.base ? o.base + ' ' : '', poses = o.poses || [], cada = o.cada || [4500, 8500], H = o.salto || 24;
    poses.forEach(precarga);
    img.style.animation = 'none';
    var actual = o.inicial || '', seq = null, paso = 0, tp = 0, prox = '', t0 = performance.now(), sig = t0 + azar(3000, 5000);
    function poner(p) { if (p && img.getAttribute('data-p') !== p) { img.setAttribute('data-p', p); img.src = './mascota/' + p + '.webp'; } }
    function cuadro(ahora) {
      if (!img.isConnected) return;
      requestAnimationFrame(cuadro);
      var t = (ahora - t0) / 1000, resp = Math.sin(t * 1.5);
      var y = resp * 2.2, rot = Math.sin(t * 0.7) * 1.1, sy = 1 + resp * 0.012, sx = 1 - resp * 0.006;
      if (!seq && ahora >= sig && poses.length > 1) {
        do { prox = poses[Math.floor(Math.random() * poses.length)]; } while (prox === actual);
        seq = armar(prox, H); paso = 0; tp = ahora; poner(seq[0].pose);
      }
      if (seq) {
        var s = seq[paso], k = (ahora - tp) / s.d;
        if (k >= 1) {
          paso++;
          if (paso >= seq.length) { seq = null; actual = prox; sig = ahora + azar(cada[0], cada[1]); if (o.alLlegar) o.alLlegar(actual); }
          else { tp = ahora; s = seq[paso]; poner(s.pose); k = 0; }
        }
        if (seq) { var e = facil(Math.min(1, k)); y += lerp(s.y0, s.y1, e); sx *= lerp(s.sx0, s.sx1, e); sy *= lerp(s.sy0, s.sy1, e); rot *= 0; }
      }
      img.style.transform = base + 'translateY(' + y.toFixed(2) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
    }
    img.setAttribute('data-p', o.inicial || '');
    requestAnimationFrame(cuadro);
  }
  window.tiendita_secuencia = { vivir: vivir };
})();
