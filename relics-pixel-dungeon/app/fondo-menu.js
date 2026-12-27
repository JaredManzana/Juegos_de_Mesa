/* Fondo del menú: las ruinas del título de Shattered (pantallas/title), en cuatro capas que suben a distinta velocidad.
   Se dibuja a baja resolución y a 30 cuadros: gasta poco en el celular. Se detiene cuando el menú no se ve. */
const FondoMenu = (() => {
  const R = 'assets/menu/', carga = n => new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => x(Error(n)); i.src = R + n + '.png'; }), al = (a, b) => a + Math.random() * (b - a);
  let cv, g, I, W, H, vivo = false, antes = 0, y0 = 0, capas; const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const MEDIO = [273, 242, 7, 17], FRENTE = [112, 116, 9, 20];
  function medir() { const k = Math.max(1, Math.round(Math.min(innerWidth, innerHeight) / 300)); W = cv.width = Math.ceil(innerWidth / k); H = cv.height = Math.ceil(innerHeight / k); g.imageSmoothingEnabled = false; if (!capas) sembrar(); }
  const nueva = (n, y) => ({ q: Math.floor(Math.random() * n), x: Math.random(), y, a: al(-.25, .25), v: al(-.03, .03) });
  function sembrar() { const medio = Math.max(3, Math.round(W * H / 42000)), frente = Math.max(4, Math.round(W * H / 26000)); capas = { medio: Array.from({ length: medio }, (_, i) => nueva(MEDIO[3], i / medio * (H + 260) - 130)), frente: Array.from({ length: frente }, (_, i) => nueva(FRENTE[3], i / frente * (H + 140) - 70)) }; }
  function piezas(l, im, [w, h, por, n], vel, dt, tono) {
    for (const p of l) { p.y -= vel * dt; p.a += p.v * dt; if (p.y < -h * .7) Object.assign(p, nueva(n, H + h * .7)); g.setTransform(Math.cos(p.a), Math.sin(p.a), -Math.sin(p.a), Math.cos(p.a), Math.round(p.x * W), Math.round(p.y)); g.drawImage(im, (p.q % por) * w, Math.floor(p.q / por) * h, w, h, -w / 2, -h / 2, w, h); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = tono; g.fillRect(0, 0, W, H);
  }
  function pinta(dt) {
    y0 += dt * 5; g.fillStyle = '#0a0605'; g.fillRect(0, 0, W, H);
    for (let y = -(y0 % 200); y < H; y += 100) { const f = Math.floor((y + y0) / 100 + .5) % 2; for (let x = 0; x < W; x += 333) g.drawImage(I.archs, (Math.abs(Math.round(x / 333) * 2 + f) % 3) * 333, f * 100, 333, 100, x, Math.round(y), 333, 100); }
    const b = (y0 * 1.6) % 512; for (let y = -b; y < H; y += 512) for (let x = 0; x < W; x += 512) g.drawImage(I.back_clusters, x, Math.round(y));
    g.fillStyle = '#06030438'; g.fillRect(0, 0, W, H); piezas(capas.medio, I.mid_mixed, MEDIO, 11, dt, '#06030414'); piezas(capas.frente, I.front_small, FRENTE, 19, dt, '#06030400');
  }
  function paso(ms) { if (!vivo) return; requestAnimationFrame(paso); const d = (ms - antes) / 1000; if (d < .03) return; antes = ms; pinta(Math.min(.1, d)); }
  return {
    async iniciar(c) { cv = c; g = cv.getContext('2d', { alpha: false }); const n = ['archs', 'back_clusters', 'mid_mixed', 'front_small'], l = await Promise.all(n.map(carga)); I = Object.fromEntries(n.map((k, i) => [k, l[i]])); medir(); addEventListener('resize', () => { medir(); pinta(0); }); pinta(0); if (vivo) requestAnimationFrame(paso); },
    prende(si) { const ya = vivo; vivo = si && document.querySelector('#menu').dataset.p !== 'inicio' && !quieto && document.body.dataset.calidad !== 'baja'; if (vivo && !ya && I) requestAnimationFrame(paso); }
  };
})();
