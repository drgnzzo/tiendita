/* Da vida a un sticker de SAM: respira suave y, de vez en cuando, llega a otra pose con una SECUENCIA de dibujos
   (se desvanece suavemente una en otra). Sin giros, volteos ni brincos. */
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

  // Cambio de pose calmado: se desvanece la actual y aparece la nueva, sin brincos ni cambios bruscos de tamano
  function armar(B, H, A) {
    return [{ pose: A || B, d: 420, y0: 0, y1: -H * .2, op0: 1, op1: 0, sx0: 1, sx1: 1, sy0: 1, sy1: 1 },
            { pose: B, d: 620, y0: H * .2, y1: 0, op0: 0, op1: 1, sx0: 1, sx1: 1, sy0: 1, sy1: 1 }];
  }

  // Animacion de cuadros (rascarse, reir...): se desvanece la pose actual, corren los cuadros a su ritmo y regresa a la pose
  function pad(i) { return i < 10 ? '0' + i : '' + i; }
  function armarAnim(A, a) {
    var d = Math.round(1000 / (a.fps || 10)), z = function (pose, dur, o0, o1) { return { pose: pose, d: dur, y0: 0, y1: 0, op0: o0, op1: o1, sx0: 1, sx1: 1, sy0: 1, sy1: 1 }; };
    var seq = [z(A, 380, 1, 0), z('sec/' + a.n + '_01', 380, 0, 1)];
    for (var i = 2; i <= a.c; i++) seq.push(z('sec/' + a.n + '_' + pad(i), d, 1, 1));
    seq.push(z('sec/' + a.n + '_' + pad(a.c), 320, 1, 0)); seq.push(z(A, 480, 0, 1));
    return seq;
  }

  // img: la imagen. o.base: transform fijo que va antes (ej. 'translateX(-50%)'); o.poses: lista; o.inicial; o.salto: altura px
  // o.cada: [min,max] ms entre cambios; o.alLlegar(pose): se llama cuando termina de llegar a una pose
  function vivir(img, o) {
    if (quieto || !img) return;
    o = o || {};
    var base = o.base ? o.base + ' ' : '', poses = o.poses || [], cada = o.cada || [8000, 14000], H = o.salto || 12;
    poses.forEach(precarga);
    var anims = o.anims || [];
    if (anims.length) setTimeout(function () { anims.forEach(function (a) { for (var i = 1; i <= a.c; i++) precarga('sec/' + a.n + '_' + pad(i)); }); }, 2500);
    img.style.animation = 'none';
    var actual = o.inicial || '', seq = null, paso = 0, tp = 0, prox = '', t0 = performance.now(), sig = t0 + azar(5000, 8000);
    function poner(p) { if (p && img.getAttribute('data-p') !== p) { img.setAttribute('data-p', p); img.src = './mascota/' + p + '.webp'; } }
    function cuadro(ahora) {
      if (!img.isConnected) return;
      requestAnimationFrame(cuadro);
      var op = 1, t = (ahora - t0) / 1000, resp = Math.sin(t * 1.5);
      var y = resp * 1.4, rot = Math.sin(t * 0.5) * 0.5, sy = 1 + resp * 0.012, sx = 1 - resp * 0.006;
      if (!seq && ahora >= sig && (poses.length > 1 || anims.length)) {
        if (anims.length && actual && Math.random() < .6) { prox = actual; seq = armarAnim(actual, anims[Math.floor(Math.random() * anims.length)]); }
        else { do { prox = poses[Math.floor(Math.random() * poses.length)]; } while (prox === actual); seq = armar(prox, H, actual); } paso = 0; tp = ahora; poner(seq[0].pose);
      }
      if (seq) {
        var s = seq[paso], k = (ahora - tp) / s.d;
        if (k >= 1) {
          paso++;
          if (paso >= seq.length) { seq = null; actual = prox; sig = ahora + azar(cada[0], cada[1]); if (o.alLlegar) o.alLlegar(actual); }
          else { tp = ahora; s = seq[paso]; poner(s.pose); k = 0; }
        }
        if (seq) { var e = facil(Math.min(1, k)); y += lerp(s.y0, s.y1, e); sx *= lerp(s.sx0, s.sx1, e); sy *= lerp(s.sy0, s.sy1, e); rot *= 0; op = lerp(s.op0, s.op1, e); }
      }
      img.style.opacity = op.toFixed(3);
      img.style.transform = base + 'translateY(' + y.toFixed(2) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
    }
    img.setAttribute('data-p', o.inicial || '');
    requestAnimationFrame(cuadro);
  }
  window.tiendita_secuencia = { vivir: vivir };
})();
