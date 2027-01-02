/* Gestos para hablar con el rival: los bichos y las cosas de la mazmorra, animados y con una frase corta. Se silencian con un botón. */
const Stickers = (() => {
  // hoja, ancho y alto del cuadro, cuadros por segundo, cuadros [columna, fila], movimiento, adorno y sonido
  const fila = (n, f = 0, i = 0) => Array.from({ length: n }, (_, k) => [i + k, f]);
  const suyo = (id, a) => { const f = ANIMACIONES[id]; return ['../sprites/' + f.hoja, f.w, f.h, 10, null, a, f.a.caminar ? f.a.caminar.c : f.a.reposo.c]; }, de = (id, mov, ad, son, nom, txt, fps = 10) => { const [h, w, al, , , , c] = suyo(id); return [h, w, al, fps, null, mov, ad, son, nom, txt, c]; };
  // con: un bicho con los cuadros elegidos a mano; cosa: un objeto (fila y columna en items.png)
  const con = (id, cs, fps, mov, son, nom, txt, ad = null) => { const [h, w, al] = suyo(id); return [h, w, al, fps, null, mov, ad, 'sticker-' + son, nom, txt, cs]; }, cosa = (f, c, mov, son, nom, txt, ad = null) => ['../sprites/objetos/items.png', 16, 16, 1, [[c, f]], mov, ad, 'sticker-' + son, nom, txt];
  const L = {
    hola: de('oveja', 'salta', null, 'sticker-hola', 'Oveja que saluda', '¡Hola!', 5), bien: ['ratking', 16, 17, 8, [[0, 0], [3, 0], [4, 0], [5, 0], [4, 0], [3, 0]], 'salta', null, 'sticker-bien', 'Rey rata que felicita', '¡Bien jugado!'],
    uy: de('slime', 'tiembla', 'alto', 'sticker-uy', 'Slime apurado', '¡Uy!', 4), rata: de('rata-marsupial', 'rie', null, 'sticker-rata', 'Rata riéndose', '¡Ja, ja, ja!', 8),
    sorpresa: con('mimic', [1, 1, 1, 2, 3, 7, 8, 9, 8, 9], 7, '', 'sorpresa', 'Mimic que se abre', '¡Sorpresa!'),
    desarmo: con('esqueleto', [0, 0, 0, 10, 11, 12, 13, 13, 13, 13, 12, 11, 10], 7, '', 'desarmo', 'Esqueleto que se cae a pedazos', '¡Me desarmo!'),
    veo: con('ojo-demoniaco', [0, 1, 2, 1, 0, 3, 4, 4, 3], 6, 'flota', 'veo', 'Ojo que te mira', 'Te estoy viendo'),
    mio: con('ladron', [0, 2, 3, 3, 4, 2, 3, 4], 12, 'baila', 'mio', 'Ladrón que huye', '¡Esto es mío!', 'moneda'),
    ya: con('golem', [0, 0, 0, 1], 2, 'respira', 'ya', 'Gólem dormido de esperar', '¿Ya vas?', 'zz'),
    bomba: cosa(5, 0, 'late', 'bomba', 'Bomba a punto de estallar', '¡Cuidado!', 'chispa'), hambre: cosa(27, 5, 'tiembla', 'hambre', 'Ración de comida', 'Tengo hambre'), ankh: cosa(3, 0, 'flota', 'ankh', 'Ankh que brilla', '¡Sigo vivo!', 'brillo'),
    enojo: ['imp', 12, 14, 9, fila(5), 'tiembla', 'alto', 'sticker-enojo', 'Diablillo enojado', '¡Grrr!'],
    susto: ['ghost', 14, 15, 7, fila(5), 'flota', null, 'sticker-susto', 'Fantasma que asusta', '¡Bu!'],
    baile: ['../sprites/' + ANIMACIONES.cangrejo.hoja, ANIMACIONES.cangrejo.w, ANIMACIONES.cangrejo.h, 12, null, 'baila', 'nota', 'sticker-baile', 'Cangrejo bailando', '¡A bailar!'],
    goo: ['../sprites/enemigos/goo.png', 20, 14, 9, [[2, 0], [1, 0], [0, 0], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [3, 0]], 'baila', null, 'gas', 'Goo pegajoso', '¡Blup!'],
    casi: ['../sprites/enemigos/goo.png', 20, 14, 6, [[0, 0], [1, 0], [5, 0], [6, 0], [7, 0], [7, 0], [7, 0], [6, 0], [5, 0], [1, 0]], '', 'gota', 'gas', 'Goo derretido', '¡Casi!'],
    // los de Tengu: se vuelve humo y asoma; y el que pide silencio
    nomeves: ['../sprites/enemigos/tengu.png', 14, 16, 9, [[0, 0], [0, 0], [0, 0], [5, 0], [4, 0], [3, 0], [2, 0], ...Array(3).fill([11, 0]), [2, 0], [3, 0], [4, 0], [5, 0], [0, 0]], '', null, 'humo-ninja', 'Tengu que se esfuma', '¡No me ves!'],
    shhh: ['../sprites/enemigos/tengu_sombra.png', 14, 16, 5, [[0, 0], [1, 0], [0, 0], [6, 0], [6, 0], [7, 0], [6, 0], [1, 0]], 'flota', 'estrella', 'humo-ninja', 'Sombra de Tengu', '¡Shhh!'],
    // los del Pase
    saluda: ['saluda', 24, 22, 7, fila(4), '', null, 'sticker-rata', 'Rata que saluda', '¡Buenas!'],
    burla: con('gnoll-explorador', [0, 0, 1, 0, 2, 3, 2, 3], 7, 'rie', 'bien', 'Gnoll burlón', '¡Qué fácil!', 'ja'),
    aplauso: con('cangrejo', [0, 3, 0, 3, 0, 3, 1, 1], 9, 'salta', 'baile', 'Cangrejo que aplaude', '¡Bravo!', 'palmas'),
    furia: ['furia', 24, 18, 9, fila(4), 'tiembla', 'vapor', 'sticker-enojo', 'Goo furioso', '¡GRRR!']
  };
  const PREMIO = { goo: ['gesto', 'goo'], casi: ['consuelo', 'goo'], nomeves: ['gesto', 'tengu'], shhh: ['gesto2', 'tengu'], saluda: ['pase', 3], burla: ['pase', 9], aplauso: ['pase', 14], furia: ['pase', 22] }, libre = id => Extras.de('sticker:' + id) ? Extras.de('sticker:' + id) > 0 : !PREMIO[id] || Premios.tiene('sticker', id) || (PREMIO[id][0] === 'pase' ? PaseDatos.tengo('sticker', id) : Premios.tiene(...PREMIO[id]));   // gestos que hay que ganarse: con qué premio y de qué jefe
  // en la partida se llevan 6, elegidos en Personalizar. Mientras no se elijan: primero los premios ganados y luego los de siempre. Nunca queda un hueco
  const LLEVA = 6, BASE = ['hola', 'bien', 'uy', 'rata', 'enojo', 'baile'], CL = 'relics.gestos';
  function elegidos() { let l = null; try { l = JSON.parse(localStorage.getItem(CL)); } catch { /* se usan los de siempre */ } return [...new Set([...(Array.isArray(l) ? l : []), ...Object.keys(PREMIO), ...BASE])].filter(id => typeof id === 'string' && Object.keys(L).includes(id) && libre(id)).slice(0, LLEVA); }
  function elige(i, id) { const l = elegidos(), j = l.indexOf(id); if (!libre(id) || i < 0 || i >= LLEVA) return; if (j >= 0) l[j] = l[i]; l[i] = id; localStorage.setItem(CL, JSON.stringify(l)); }   // si ya lo llevaba en otro sitio, se intercambian
  const imgs = {}, carga = u => imgs[u] = imgs[u] || new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => x(Error('sticker ' + u)); i.src = u; });
  const ICONO = { zz: [8, 88], alto: [16, 80], duda: [24, 80], calavera: [0, 80] };
  async function dibujo(id, lado) {
    const [hoja, w, h, fps, cs, mov, ad, , , , cc] = L[id], im = await carga('assets/stickers/' + hoja + (hoja.endsWith('.png') ? '' : '.png')), ic = await carga('assets/ui/icons.png'), no = await carga('assets/stickers/nota.png');
    const c = document.createElement('canvas'), N = w > 30 ? 60 : 30, k = N / 30; c.width = c.height = N; c.style.width = c.style.height = lado + 'px'; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const cols = Math.floor(im.width / w), cuadros = cs || (cc || ANIMACIONES.cangrejo.a.caminar.c).map(n => [n % cols, Math.floor(n / cols)]); let vivo = true; const t0 = performance.now(), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
    (function pinta() {
      if (!vivo) return; const t = quieto ? 0 : (performance.now() - t0) / 1000, [cx, cy] = cuadros[Math.floor(t * fps) % cuadros.length], s = Math.sin; g.clearRect(0, 0, N, N);
      const dx = mov === 'tiembla' ? Math.round(s(t * 40)) : mov === 'baila' ? Math.round(s(t * 7) * 3) : 0, dy = mov === 'salta' ? -Math.round(Math.abs(s(t * 6)) * 5) : mov === 'flota' ? Math.round(s(t * 4) * 2) - 2 : mov === 'rie' ? Math.round(Math.abs(s(t * 11)) * 4) : 0;
      const z = mov === 'late' ? 1 + Math.max(0, s(t * 9)) * .25 : 1, W = Math.round(w * z), H = Math.round(h * z), X = Math.round((N - W) / 2) + dx, Y = N - H - 5 + dy; g.drawImage(im, cx * w, cy * h, w, h, X, Y, W, H);
      const punto = (x, y, c, n = 2) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), n, n); };
      if (ad === 'chispa') for (let i = 0; i < 5; i++) { const q = (t * 2.4 + i * .2) % 1, a = i * 2.4 + Math.floor(t * 2.4 + i * .2); punto(X + W - 4 + Math.cos(a) * q * 7, Y + 2 - Math.abs(s(a)) * q * 8, q < .4 ? '#ffffff' : q < .7 ? '#ffd34a' : '#ff7a1a', q < .6 ? 2 : 1); }
      else if (ad === 'brillo') for (let i = 0; i < 6; i++) { const q = (t * .7 + i / 6) % 1; punto(6 + (i * 7) % 18, 25 - q * 22, q < .5 ? '#fff3a0' : '#ffc33c', q < .7 ? 2 : 1); }
      else if (ad === 'moneda') for (let i = 0; i < 2; i++) { const q = (t * 1.3 + i * .5) % 1; punto(X - 1 - q * 7, Y + 7 - s(q * Math.PI) * 6, '#ffd34a', 3); punto(X - q * 7, Y + 7 - s(q * Math.PI) * 6, '#fff3a0', 1); }
      else if (ad === 'gota') for (let i = 0; i < 3; i++) { const q = (t * .8 + i / 3) % 1; punto(9 + i * 5, 17 - s(q * Math.PI) * 9, i % 2 ? '#a8d86a' : '#5f6a4a', 2); }
      else if (ad === 'nota') for (let i = 0; i < 2; i++) { const q = (t * .8 + i * .5) % 1; g.globalAlpha = 1 - q; g.drawImage(no, 0, 0, 11, 15, i ? 20 : 0, 12 - q * 12, 11, 15); g.globalAlpha = 1; }
      else if (ad === 'ja') { g.fillStyle = '#fff3a0'; for (let i = 0; i < 2; i++) { const q = (t * 1.1 + i * .5) % 1, a = (i ? 20 : 1) | 0, b = 11 - q * 10 | 0; g.globalAlpha = 1 - q; for (const [x, y, w, h] of [[2, 0, 1, 4], [0, 3, 1, 2], [1, 4, 1, 1], [4, 1, 1, 4], [6, 1, 1, 4], [5, 0, 1, 1], [5, 2, 1, 1]]) g.fillRect(a + x, b + y, w, h); g.globalAlpha = 1; } }
      else if (ad === 'palmas') { if (Math.floor(t * fps) % 2) { g.fillStyle = '#ffe98a'; for (const [x, y, w, h] of [[14, 0, 2, 4], [5, 3, 1, 1], [6, 4, 1, 1], [7, 5, 1, 1], [24, 3, 1, 1], [23, 4, 1, 1], [22, 5, 1, 1]]) g.fillRect(x, y, w, h); } }
      else if (ad === 'vapor') for (let i = 0; i < 6; i++) { const q = (t * 1.5 + i / 6) % 1, l = i % 2 ? 1 : -1; punto(14 + l * (5 + q * 6), 10 - q * 9, q < .4 ? '#ff6a3a' : '#8a8490', q < .6 ? 2 : 1); }
      else if (ad === 'estrella') { const q = (t * .5) % 1, x = 2 + Math.round(Math.sin(t * 2) * 1), y = 6 + Math.round(Math.cos(t * 3) * 2), m = Math.floor(t * 9) % 2; g.fillStyle = '#dfe8ff'; for (const [a, b, w, h] of m ? [[2, 0, 1, 5], [0, 2, 5, 1]] : [[0, 0, 1, 1], [1, 1, 1, 1], [3, 3, 1, 1], [4, 4, 1, 1], [4, 0, 1, 1], [3, 1, 1, 1], [1, 3, 1, 1], [0, 4, 1, 1], [2, 2, 1, 1]]) g.fillRect(x + a, y + b, w, h); g.fillStyle = '#9a7bff'; g.fillRect(x + 2, y + 2, 1, 1); }
      else if (ad) { const [x, y] = ICONO[ad]; g.drawImage(ic, x, y, 8, 8, 21, 2 + (ad === 'calavera' ? 0 : Math.round(s(t * 6) * 1.5)), 8, 8); }
      setTimeout(pinta, quieto ? 1000 : 55);
    })();
    c.parar = () => vivo = false; return c;
  }
  let mudo = false;
  async function mostrar(caja, id) {
    if (!caja || (mudo && caja.dataset.bando === 'rival')) return; const c = await dibujo(id, 92), b = document.createElement('div'); b.className = 'burbuja'; b.append(c); if (L[id][9]) b.append(Object.assign(document.createElement('b'), { textContent: L[id][9] })); caja.querySelectorAll('.burbuja').forEach(x => x.remove()); caja.append(b); Sonido.suena(L[id][7]);
    setTimeout(() => { b.classList.add('sale'); setTimeout(() => { c.parar(); b.remove(); }, 200); }, 3000);
  }
  return { L, PREMIO, libre, elegidos, elige, dibujo, mostrar, get mudo() { return mudo; }, set mudo(v) { mudo = v; } };
})();
