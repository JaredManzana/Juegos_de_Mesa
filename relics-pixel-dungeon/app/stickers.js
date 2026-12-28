/* Gestos para hablar con el rival: dibujos animados de la biblioteca; los primeros llevan una frase corta. Se silencian con un botón. */
const Stickers = (() => {
  // hoja, ancho y alto del cuadro, cuadros por segundo, cuadros [columna, fila], movimiento, adorno y sonido
  const fila = (n, f = 0, i = 0) => Array.from({ length: n }, (_, k) => [i + k, f]);
  const suyo = (id, a) => { const f = ANIMACIONES[id]; return ['../sprites/' + f.hoja, f.w, f.h, 10, null, a, f.a.caminar ? f.a.caminar.c : f.a.reposo.c]; }, de = (id, mov, ad, son, nom, txt, fps = 10) => { const [h, w, al, , , , c] = suyo(id); return [h, w, al, fps, null, mov, ad, son, nom, txt, c]; };
  const L = {
    hola: de('oveja', 'salta', null, 'sticker-hola', 'Oveja que saluda', '¡Hola!', 5), bien: ['ratking', 16, 17, 8, [[0, 0], [3, 0], [4, 0], [5, 0], [4, 0], [3, 0]], 'salta', null, 'sticker-bien', 'Rey rata que felicita', '¡Bien jugado!'],
    uy: de('slime', 'tiembla', 'alto', 'sticker-uy', 'Slime apurado', '¡Uy!', 4), rata: de('rata-marsupial', 'rie', null, 'sticker-rata', 'Rata riéndose', '¡Ja, ja, ja!', 8),
    risa: ['biaoqing', 48, 48, 1, [[0, 0]], 'rie', null, 'sticker-risa', 'Risa'],
    rey: ['ratking', 16, 17, 8, [[0, 0], [3, 0], [4, 0], [5, 0], [4, 0], [3, 0]], 'salta', 'nota', 'sticker-rey', 'Rey rata feliz'],
    llora: ['pinkfox', 16, 16, 6, [...fila(5), ...fila(3, 1)], 'tiembla', null, 'sticker-llora', 'Zorra llorando'],
    gato: ['mooncat', 16, 16, 3, fila(4), 'respira', 'zz', 'sticker-gato', 'Gato con sueño'],
    enojo: ['imp', 12, 14, 9, fila(5), 'tiembla', 'alto', 'sticker-enojo', 'Diablillo enojado'],
    susto: ['ghost', 14, 15, 7, fila(5), 'flota', 'duda', 'sticker-susto', 'Fantasma asustado'],
    baile: ['../sprites/' + ANIMACIONES.cangrejo.hoja, ANIMACIONES.cangrejo.w, ANIMACIONES.cangrejo.h, 12, null, 'baila', 'nota', 'sticker-baile', 'Cangrejo bailando'],
    caigo: ['ratkingavatar', 16, 18, 5, [[7, 0], [8, 0], [12, 0], [13, 0], [14, 0], [14, 0], [14, 0], [14, 0]], '', 'calavera', 'sticker-caigo', 'Derrotado'],
    goo: ['../sprites/enemigos/goo.png', 20, 14, 9, [[2, 0], [1, 0], [0, 0], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [3, 0]], 'baila', null, 'gas', 'Goo pegajoso', '¡Blup!']
  };
  const PREMIO = { goo: 'goo' }, libre = id => !PREMIO[id] || Premios.tiene('gesto', PREMIO[id]);   // gestos que hay que ganarse, y a qué jefe
  const imgs = {}, carga = u => imgs[u] = imgs[u] || new Promise((r, x) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => x(Error('sticker ' + u)); i.src = u; });
  const ICONO = { zz: [8, 88], alto: [16, 80], duda: [24, 80], calavera: [0, 80] };
  async function dibujo(id, lado) {
    const [hoja, w, h, fps, cs, mov, ad, , , , cc] = L[id], im = await carga('assets/stickers/' + hoja + (hoja.endsWith('.png') ? '' : '.png')), ic = await carga('assets/ui/icons.png'), no = await carga('assets/stickers/nota.png');
    const c = document.createElement('canvas'), N = w > 30 ? 60 : 30, k = N / 30; c.width = c.height = N; c.style.width = c.style.height = lado + 'px'; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const cols = Math.floor(im.width / w), cuadros = cs || (cc || ANIMACIONES.cangrejo.a.caminar.c).map(n => [n % cols, Math.floor(n / cols)]); let vivo = true; const t0 = performance.now(), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
    (function pinta() {
      if (!vivo) return; const t = quieto ? 0 : (performance.now() - t0) / 1000, [cx, cy] = cuadros[Math.floor(t * fps) % cuadros.length], s = Math.sin; g.clearRect(0, 0, N, N);
      const dx = mov === 'tiembla' ? Math.round(s(t * 40)) : mov === 'baila' ? Math.round(s(t * 7) * 3) : 0, dy = mov === 'salta' ? -Math.round(Math.abs(s(t * 6)) * 5) : mov === 'flota' ? Math.round(s(t * 4) * 2) - 2 : mov === 'rie' ? Math.round(Math.abs(s(t * 11)) * 4) : 0;
      g.drawImage(im, cx * w, cy * h, w, h, Math.round((N - w) / 2) + dx, N - h - (w > 30 ? 5 : 5) + dy, w, h);
      if (ad === 'nota') for (let i = 0; i < 2; i++) { const q = (t * .8 + i * .5) % 1; g.globalAlpha = 1 - q; g.drawImage(no, 0, 0, 11, 15, i ? 20 : 0, 12 - q * 12, 11, 15); g.globalAlpha = 1; }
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
  return { L, libre, dibujo, mostrar, get mudo() { return mudo; }, set mudo(v) { mudo = v; } };
})();
