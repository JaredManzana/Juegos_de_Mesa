/* Victorias especiales: lo que se ve al ganar si lo llevas puesto (Personalizar, Victoria). Hoy hay una: Goo estalla (nivel 20 del Pase).
   Goo crece, revienta, su baba NEGRA golpea la pantalla y solo entonces baja la de arriba. Todo a píxeles gordos, con el sprite original de Goo.
   Verla en local: ?local&victoria=goo */
const Victoria = (() => {
  const TINTA = ['#020203', '#0c0c10', '#131318', '#2f2f3a', '#9a9aac'], al = (a, b) => a + Math.random() * (b - a), HOJA = 'assets/sprites/enemigos/goo.png', W = 20, H = 14;
  const dado = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const lz = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return [c, c.getContext('2d')]; };
  // convierte una silueta en baba: borde casi negro, cuerpo oscuro, y un brillo donde da la luz (arriba a la izquierda)
  function pule(c, g) {
    const { width: w, height: h } = c, d = g.getImageData(0, 0, w, h), p = d.data, lleno = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) lleno[i] = p[i * 4 + 3] > 90; const en = (x, y) => x >= 0 && y >= 0 && x < w && y < h && lleno[y * w + x];
    const rgb = TINTA.map(t => [1, 3, 5].map(i => parseInt(t.slice(i, i + 2), 16))); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!en(x, y)) { p[i + 3] = 0; continue; } const orilla = !en(x - 1, y) || !en(x + 1, y) || !en(x, y - 1) || !en(x, y + 1), luz = !en(x - 2, y - 1) || !en(x - 1, y - 2), sombra = !en(x + 2, y + 1) || !en(x + 1, y + 2), k = orilla ? 0 : luz && !sombra ? 3 : sombra ? 1 : 2; [p[i], p[i + 1], p[i + 2]] = rgb[k]; p[i + 3] = 255; }
    g.putImageData(d, 0, 0); return c;
  }
  const bola = (g, x, y, r) => { for (let v = -r; v <= r; v++) { const w = Math.sqrt(Math.max(0, r * r - v * v)); g.fillRect(Math.round(x - w), Math.round(y + v), Math.max(1, Math.round(w * 2)), 1); } };
  // una salpicadura: el centro, brazos que se afinan y gotas sueltas
  function mancha(r, semilla) {
    const R = dado(semilla), t = Math.ceil(r * 2.3), [c, g] = lz(t * 2, t * 2), n = 7 + R() * 5 | 0; g.fillStyle = '#000'; bola(g, t, t, r * .78); for (let i = 0; i < 4; i++) { const a = R() * 6.28; bola(g, t + Math.cos(a) * r * .5, t + Math.sin(a) * r * .5, r * (.3 + R() * .25)); }
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .5, l = r * (1 + R() * .8), q = Math.ceil(l); for (let k = 0; k < q; k++) bola(g, t + Math.cos(a) * k, t + Math.sin(a) * k, Math.max(.6, r * .2 * (1 - k / q))); bola(g, t + Math.cos(a) * l, t + Math.sin(a) * l, Math.max(1, r * (.1 + R() * .12))); }
    pule(c, g); g.fillStyle = TINTA[4]; g.fillRect(t - r * .42 | 0, t - r * .4 | 0, Math.max(2, r * .3 | 0), Math.max(1, r * .1 | 0)); g.fillRect(t - r * .5 | 0, t - r * .25 | 0, Math.max(1, r * .1 | 0), Math.max(1, r * .12 | 0)); return c;
  }
  const quieto = () => document.body.dataset.calidad === 'baja' || matchMedia('(prefers-reduced-motion:reduce)').matches;

  let vivo = 0, prisa = false; function quita() { vivo++; prisa = false; document.querySelectorAll('#final .baba-v,#final .baba-l').forEach(c => c.remove()); document.querySelector('#final').classList.remove('con-goo'); }
  // la baba que escurre por las letras de VICTORIA. ya: sin movimiento
  function letras(h, ya) {
    const mia = vivo; [...h.children].forEach((s, n) => {
      const R = dado(77 + n * 31), c = document.createElement('canvas'), w = Math.round(+s.style.getPropertyValue('--w')), x0 = +s.style.getPropertyValue('--x'), i = new Image(); c.className = 'baba-l'; i.onload = () => {
        const a = i.naturalHeight, b = a + 12; c.width = w; c.height = b; c.style.cssText = `width:100%;height:${b / a * 100}%`; s.append(c); const g = c.getContext('2d'), tope = [], gota = []; for (let x = 0; x < w; x++) { tope.push(a * (.2 + .13 * Math.sin(x * .7 + n * 2) + R() * .07)); } for (let k = 0; k < Math.max(2, w / 7); k++) gota.push({ x: 2 + R() * (w - 5) | 0, l: a * (.5 + R() * .65), w: R() < .4 ? 3 : 2, t: R() * .5 });
        const t0 = performance.now(); (function paso() { if (mia !== vivo) return; const t = ya || prisa ? 9 : (performance.now() - t0) / 1000, k = Math.min(1, t / .8), [q, f] = lz(w, b); f.fillStyle = '#000'; for (let x = 0; x < w; x++) f.fillRect(x, 0, 1, tope[x] * k); f.globalCompositeOperation = 'source-over'; for (const o of gota) { const l = tope[o.x] * k + (o.l - tope[o.x]) * Math.min(1, Math.max(0, t - .5 - o.t) / 1.6); if (t > .5 + o.t) { f.fillRect(o.x, 0, o.w, l); f.fillRect(o.x - 1, l - 3, o.w + 2, 3); } }
          const [m, mg] = lz(w, b); mg.drawImage(i, x0, 0, w, a, 0, 0, w, a); mg.globalCompositeOperation = 'source-in'; mg.drawImage(q, 0, 0); mg.globalCompositeOperation = 'source-over'; f.globalCompositeOperation = 'source-over'; for (const o of gota) { const l = tope[o.x] * k + (o.l - tope[o.x]) * Math.min(1, Math.max(0, t - .5 - o.t) / 1.6); if (l > a - 4) { mg.fillStyle = '#000'; mg.fillRect(o.x, a - 5, o.w, l - a + 5); mg.fillRect(o.x - (o.w > 2 ? 0 : 1), l - 2, o.w + (o.w > 2 ? 0 : 1), 2); } } pule(m, mg); g.clearRect(0, 0, w, b); g.drawImage(m, 0, 0); if (t < 3) requestAnimationFrame(paso); })();
      }; i.src = 'assets/ui/letrero-victoria.png';
    });
  }
  // f: la pantalla final. Devuelve una promesa que se cumple cuando la baba ya golpeó la pantalla: ahí entran las letras
  async function goo(f) {
    quita(); const mia = ++vivo, K = innerWidth <= 600 ? 3 : 4, [c, g] = lz(f.clientWidth / K, f.clientHeight / K), w = c.width, h = c.height; let poco = quieto(); c.className = 'baba-v'; f.insertBefore(c, f.querySelector('.centro')); f.classList.add('con-goo'); const hoja = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = HOJA; }); if (mia !== vivo || !hoja) return;
    const R = dado(Date.now() & 65535), m = Math.min(w, h), alto = h > w, cx = w / 2, cy = h * .56, n = alto ? 15 : 19, M = [], LADO = alto ? [[.16, .1], [.86, .07], [.5, .05], [.08, .27], [.94, .3], [.12, .9], [.88, .93], [.5, .97]] : [[.1, .2], [.9, .16], [.06, .62], [.94, .6], [.2, .88], [.82, .9], [.3, .1], [.7, .08]];
    for (let i = 0; i < n; i++) { const fijo = LADO[i], x = fijo ? fijo[0] : R() < .5 ? R() * .24 : 1 - R() * .24, y = fijo ? fijo[1] : R(), r = fijo ? m * al(.075, .12) : m * al(.03, .065); M.push({ x: x * w, y: y * h, c: mancha(Math.max(4, r | 0), i * 97 + (Date.now() & 1023)), r, t: .22 + R() * .5 + (fijo ? 0 : .12), son: i % 3 === 0, gotas: Array.from({ length: fijo ? 2 + R() * 2 | 0 : 1 }, () => ({ dx: (R() - .5) * r * 1.3, l: r * (.9 + R() * 2.6), w: R() < .5 ? 2 : 3, v: .5 + R() })) }); }
    // la de arriba: una cortina con ondas y chorros de distinto largo
    const cor = Array.from({ length: w }, (_, x) => h * (alto ? .035 : .06) * (1 + .5 * Math.sin(x * .09) + .35 * Math.sin(x * .23 + 2))), cho = Array.from({ length: w / 11 | 0 }, (_, i) => ({ x: i * 11 + R() * 8 | 0, l: h * (alto ? .04 + R() * .13 : .07 + R() * .2), w: 2 + R() * 4 | 0, v: .5 + R() * .9, t: R() * .9 }));
    const CRECE = .95, t0 = performance.now(), sonados = new Set(); let avisa; const golpe = new Promise(r => avisa = r), ULT = Math.max(...M.map(q => q.t)), [cap, cg] = lz(w, h); let dicho = false, rev = false;
    const cuadroGoo = (t, e, sx, sy) => { const s = [0, 1, 2, 1], k = s[(t * 9 | 0) % 4], W_ = W * e * sx, H_ = H * e * sy; g.imageSmoothingEnabled = false; g.drawImage(hoja, k * W, 0, W, H, cx - W_ / 2 | 0, cy + m * .12 - H_ | 0, W_ | 0, H_ | 0); };
    (function paso() {
      if (mia !== vivo) return; if (prisa) poco = true; const t = poco ? 99 : (performance.now() - t0) / 1000, u = t - CRECE; g.clearRect(0, 0, w, h);
      if (u < 0) { const e0 = m / 62, z = t / CRECE, golpes = Math.min(3, z * 3.3 | 0), e = e0 * (1 + golpes * .32 + .16 * Math.sin((z * 3.3 % 1) * Math.PI)), tem = z > .75 ? (Math.random() - .5) * 3 : 0; if (golpes && !sonados.has('g' + golpes)) { sonados.add('g' + golpes); Sonido.suena('gas', .5 + golpes * .15); } g.save(); g.translate(tem, 0); cuadroGoo(t, e, 1 + .1 * Math.sin(t * 20), 1 - .08 * Math.sin(t * 20)); g.restore(); return requestAnimationFrame(paso); }
      if (!rev) { rev = true; if (!poco) { Sonido.suena('choque'); Sonido.suena('remate', .6); f.animate(Array.from({ length: 9 }, (_, i) => ({ transform: i === 8 ? 'none' : `translate(${(Math.random() - .5) * 26 * (1 - i / 9)}px,${(Math.random() - .5) * 26 * (1 - i / 9)}px)` })), { duration: 420 }); } }
      // los goterones vienen hacia la pantalla: salen de Goo y crecen hasta estrellarse
      for (const q of M) { const z = u / q.t; if (z < 1) { const k = z * z * .35 + z * .65; cg.clearRect(0, 0, w, h); g.fillStyle = TINTA[0]; const r = 2 + q.r * .75 * k, x = cx + (q.x - cx) * k, y = cy + (q.y - cy) * k - Math.sin(z * Math.PI) * m * .1; bola(g, x, y, r + 1); g.fillStyle = TINTA[2]; bola(g, x, y, r); g.fillStyle = TINTA[4]; g.fillRect(x - r * .45 | 0, y - r * .5 | 0, Math.max(1, r * .4), Math.max(1, r * .2)); continue; }
        if (q.son && !sonados.has(q)) { sonados.add(q); if (!poco) Sonido.suena('gas', .5); } const d = u - q.t, ap = Math.min(1, .55 + d * 5), s = q.c.width * ap; for (const o of q.gotas) { const l = o.l * (1 - Math.exp(-d * .55 * o.v)); if (l < 2) continue; const x = q.x + o.dx | 0; g.fillStyle = TINTA[0]; g.fillRect(x - 1, q.y | 0, o.w + 2, l | 0); bola(g, x + o.w / 2, q.y + l, o.w * .5 + 1.6); g.fillStyle = TINTA[2]; g.fillRect(x, q.y | 0, o.w, l | 0); bola(g, x + o.w / 2, q.y + l, o.w * .5 + .6); g.fillStyle = TINTA[3]; g.fillRect(x, q.y | 0, 1, l | 0); } g.drawImage(q.c, q.x - s / 2 | 0, q.y - s / 2 | 0, s | 0, s | 0); }
      // y cuando ya golpearon todos, baja la de arriba
      const b = u - ULT - .25; if (b > 0) { const k = 1 - Math.exp(-b * 1.3); cg.clearRect(0, 0, w, h); cg.fillStyle = '#000'; for (let x = 0; x < w; x++) cg.fillRect(x, 0, 1, cor[x] * k); for (const o of cho) { const l = o.l * (1 - Math.exp(-Math.max(0, b - o.t) * .6 * o.v)) + cor[Math.min(w - 1, o.x)] * k; cg.fillRect(o.x, 0, o.w, l); bola(cg, o.x + o.w / 2, l, o.w / 2 + .9); for (let j = 1; j < 4; j++) cg.fillRect(o.x - j, 0, o.w + j * 2, cor[Math.min(w - 1, o.x)] * k + 4 - j); } pule(cap, cg); g.drawImage(cap, 0, 0); }
      if (!dicho && (poco || u > ULT * .8)) { dicho = true; avisa(); } if (t < 9) requestAnimationFrame(paso);
    })();
    await golpe;
  }
  // el dibujo pequeño: el letrero con su baba
  function mini() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.className = 'mini-v'; c.width = 168; c.height = 64; const i = new Image(); i.onload = () => { g.drawImage(i, 2, 14, 164, Math.round(i.naturalHeight * 164 / i.naturalWidth)); [[20, 12, 9, 5], [150, 50, 9, 8], [96, 8, 7, 12], [58, 54, 6, 21], [124, 16, 5, 2]].forEach(([x, y, r, s]) => { const q = mancha(r, s); g.drawImage(q, x - q.width / 2 | 0, y - q.height / 2 | 0); }); }; i.src = 'assets/ui/letrero-victoria.png'; return c;
  }
  const prueba = () => !EN_WEB && new URLSearchParams(location.search).get('victoria') || '';
  return { apura() { prisa = true; }, goo, letras, quita, mini, mancha, prueba };
})();
