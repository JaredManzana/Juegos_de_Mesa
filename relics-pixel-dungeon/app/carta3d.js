/* Carta nueva (MUESTRA, pendiente del visto bueno de Jared): cada carta es un trozo de su mazmorra.
   48x80 píxeles. La ventana es un cuarto de verdad hecho con las baldosas del bioma; la criatura está de pie dentro,
   por delante del fondo, y respira con sus cuadros reales. Debajo, la losa del mismo muro con los datos grabados.
   Capas separadas en profundidad (CSS 3D): cuarto hundido, marco, criatura que asoma. Canto y dorso propios. */
const Carta3D = (() => {
  const AN = 48, AL = 80, GROSOR = 2.4;
  let R = '../assets/';
  const BIOMA = ['objetos', 'sewers', 'prison', 'caves', 'city', 'halls'], NIVEL = { comun: 0, 'poco-comun': 1, rara: 2, legendaria: 3 };
  const METAL = [ // tono del marco, brillo, canto, letra, margen de letra
    ['#a9a8b0', '#e8e8ee', '#55535d', '#f0f0f0', '#26242c'], ['#4fae58', '#b9f0b0', '#1d5a2a', '#dcf5d4', '#0d3a16'], ['#4d7de0', '#bcd4ff', '#1f3a8a', '#d9e4ff', '#10245e'], ['#a45be0', '#f0ceff', '#56208a', '#f0dcff', '#34104f']];
  const D = ['.##.|#..#|#..#|#..#|#..#|.##.', '.#..|##..|.#..|.#..|.#..|###.', '###.|...#|..#.|.#..|#...|####', '###.|...#|.##.|...#|...#|###.', '#..#|#..#|####|...#|...#|...#', '####|#...|###.|...#|...#|###.', '.##.|#...|###.|#..#|#..#|.##.', '####|...#|..#.|..#.|.#..|.#..', '.##.|#..#|.##.|#..#|#..#|.##.', '.##.|#..#|#..#|.###|...#|.##.'];
  const im = {}, img = u => im[u] || (im[u] = Motor.cargarImg(u).catch(e => { delete im[u]; throw e; }));
  const lz = (w = AN, h = AL) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; };
  const ventana = c => c.tipo === 'criatura' || c.tipo === 'edificio' ? { y0: 4, y1: 37 } : { y0: 4, y1: 50 };
  const tile = (g, t, c, r, x, y, sx = 0, sy = 0, w = 16, h = 16) => g.drawImage(t, c * 16 + sx, r * 16 + sy, w, h, x, y, w, h);
  const hojaBioma = c => img(R + 'mapa/tiles_' + (c.zona ? BIOMA[c.zona] : 'prison') + '.png');

  // ---- cuarto: muro con remate, piezas del bioma, piso y su luz
  async function cuarto(c) {
    const [cv, g] = lz(), t = await hojaBioma(c), v = ventana(c), suelo = v.y1 - 11, pared = suelo - 16, lib = !c.zona;
    g.fillStyle = '#0b090e'; g.fillRect(0, 0, AN, AL);
    const s = [...c.id].reduce((a, l) => a * 31 + l.charCodeAt(0) >>> 0, 7), esp = s % 2;
    for (let i = -1; i < 4; i++) {
      const x = i * 16 + (lib ? 0 : -8 * 0), col = lib ? 12 : i === (esp ? 0 : 2) ? 4 : i === (esp ? 2 : 0) ? 8 : 0;
      for (let y = pared - 16; y > v.y0 - 16; y -= 16) tile(g, t, lib ? 12 : 0, 4, x, y);
      tile(g, t, col, 4, x, pared); tile(g, t, lib ? 4 : [0, 6, 12, 0][(s + i + 1) % 4], 0, x, suelo); tile(g, t, lib ? 4 : 0, 0, x, suelo + 16);
    }
    // un adorno del bioma a un lado (hierba, barril o estatua), a su tamaño real
    if (!lib) { const col = [6, 2, 6, 0][s % 4], x = esp ? 33 : -1; tile(g, t, col, 9, x, suelo - 17); tile(g, t, col, 10, x, suelo - 1); }
    // sombra del muro sobre el piso y oscuridad arriba
    for (let y = v.y0; y < v.y1; y++) { const a = y < suelo ? Math.max(0, .72 - (y - v.y0) / (suelo - v.y0) * .72) : y < suelo + 3 ? .35 : 0; g.fillStyle = `rgba(8,5,14,${a})`; g.fillRect(0, y, AN, 1); }
    // luz detrás de la figura, en escalones (sin difuminar)
    const lu = c.zona === 5 ? '255,90,40' : c.zona === 1 ? '150,220,150' : c.zona === 3 ? '255,210,110' : c.zona === 4 ? '170,190,255' : '255,180,90';
    for (const [r, a] of [[17, .1], [13, .1], [9, .12]]) { g.fillStyle = `rgba(${lu},${a})`; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); g.fillRect(24 - w, suelo - 5 + y, w * 2, 1); } }
    return cv;
  }

  // ---- marco: el del propio juego (chrome.png) teñido por rareza, sobre la losa del bioma
  // borde de premio del Goo: la baba corre por el surco del marco, desborda por el canto de dentro y se encharca en las esquinas.
  // El canto de fuera queda siempre de metal: así es el marco el que está empapado, y no una pegatina encima. Gemas y esquinas siguen diciendo la rareza
  function gotea(g) {
    const baba = new Set(), n = (x, y) => y * AN + x, mas = (x, y, w = 1, h = 1) => { for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) baba.add(n(x + a, y + b)); }, p = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    // surco: arriba entero, a los lados a tramos, abajo entero; y el hueco de cada esquina, lleno
    mas(6, 2, 36); mas(6, AL - 3, 36); [[2, 2], [AN - 4, 2], [2, AL - 4], [AN - 4, AL - 4]].forEach(([x, y]) => mas(x, y, 2, 2));
    [[6, 34], [43, 13], [60, 14]].forEach(([y, h]) => mas(2, y, 1, h)); [[6, 21], [30, 19], [54, 20]].forEach(([y, h]) => mas(AN - 3, y, 1, h));
    // lo que asoma bajo el marco de arriba, columna a columna, y por dónde salta el canto
    [11, 14, 14, 12, 7, 4, 2, 2, 3, 7, 8, 7, 3, 1, 1, 0, 0, 0, 0, 1, 2, 5, 5, 4, 1, 1, 1, 2, 5, 6, 5, 3, 3, 4, 6, 10, 16, 18, 18, 15].forEach((h, k) => h && mas(4 + k, 4, 1, h));
    [[4, 5], [13, 3], [25, 2], [32, 3], [39, 5]].forEach(([x, w]) => mas(x, 3, w));
    // a los lados salta el canto en tres sitios y baja en gota
    [[3, 10, 9], [3, 46, 8], [3, 63, 11], [AN - 4, 8, 16], [AN - 4, 33, 7], [AN - 4, 57, 17]].forEach(([x, y, h]) => mas(x, y, 1, h));
    [[4, 48, 5], [4, 66, 8], [AN - 5, 60, 5], [AN - 5, 68, 6]].forEach(([x, y, h]) => mas(x, y, 1, h));
    // encharcada abajo: más honda en los rincones
    [4, 3, 3, 2, 2, 1, 1, 1].forEach((h, k) => mas(4 + k, AL - 4 - h, 1, h + 1)); [5, 4, 3, 3, 2, 2, 1, 1, 1, 1].forEach((h, k) => mas(AN - 5 - k, AL - 4 - h, 1, h + 1)); mas(20, AL - 4, 7);
    // sombra blanda que la baba echa en lo que tiene debajo, en vez de un filo
    const sombra = new Set(); baba.forEach(q => { const x = q % AN, y = (q - x) / AN; for (const [a, b] of [[1, 0], [0, 1], [-1, 0]]) { const z = n(x + a, y + b); if (x + a > 3 && x + a < AN - 4 && y + b < AL - 4 && !baba.has(z)) sombra.add(z); } }); sombra.forEach(q => p('rgba(6,5,12,.42)', q % AN, Math.floor(q / AN)));
    baba.forEach(q => p('#08080b', q % AN, Math.floor(q / AN)));
    // mojada: reflejo por dentro del lado izquierdo y en la panza de cada gota; destellos solo donde engorda
    const L1 = '#3d3d4c', L2 = '#77778f', L3 = '#f0f0fa', hay = (x, y) => baba.has(n(x, y));
    baba.forEach(q => { const x = q % AN, y = (q - x) / AN; if (y < 4 || y > AL - 5 || x < 4 || x > AN - 5) return; if (hay(x - 1, y) && !hay(x - 2, y) && hay(x + 1, y) && y > 5) p(L1, x, y); if (hay(x, y + 1) && !hay(x, y + 2) && hay(x - 1, y) && hay(x + 1, y)) p(L2, x, y); });
    [[2, 11, 8], [2, 45, 7], [2, 62, 9], [AN - 3, 10, 9], [AN - 3, 34, 6], [AN - 3, 58, 9]].forEach(([x, y, h]) => { p(L1, x, y, 1, h); p(L2, x, y + h - 2, 1, 2); });
    [[8, 5], [19, 3], [28, 7], [9, 5, 1], [29, 7, 1]].forEach(([x, w, bajo]) => { const y = bajo ? AL - 3 : 2; p(L1, x, y, w); p(L2, x, y, 2); });
    [[6, 9, 2], [14, 7, 1], [33, 6, 1], [41, 13, 3], [3, 71, 1], [AN - 4, 20, 2], [8, 2, 1], [28, 2, 1]].forEach(([x, y, h]) => p(L3, x, y, 1, h));
  }
  // borde de premio de Tengu: acero oscuro con filo violeta, un shuriken clavado en cada esquina (la gema del centro dice la rareza) y cordón rojo atado a los lados
  function ninja(g, v, M) {
    const d = g.getImageData(0, 0, AN, AL), p = d.data, T = [[14, 10, 22], [48, 36, 76], [104, 84, 150], [196, 180, 236]];
    for (let y = 0; y < AL; y++) for (let x = 0; x < AN; x++) { const i = (y * AN + x) * 4; if (!p[i + 3] || !(x < 4 || x >= AN - 4 || y < 4 || y >= AL - 4 || (y >= v.y1 - 1 && y < v.y1 + 3) || ((x < 6 || x >= AN - 6) && (y < 6 || y >= AL - 6)))) continue; const l = Math.min(.999, (p[i] + p[i + 1] + p[i + 2]) / 3 / 200) * 3, k = l | 0, f = l - k; for (let q = 0; q < 3; q++) p[i + q] = T[k][q] + (T[k + 1][q] - T[k][q]) * f; }
    g.putImageData(d, 0, 0); const r = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    r('#a06bff', 8, 1, AN - 16); r('#a06bff', 1, 8, 1, AL - 16); r('#5f3fb0', AN - 2, 8, 1, AL - 16); r('#5f3fb0', 8, AL - 2, AN - 16);
    // cordón: tres vueltas en cada lado, con su nudo y dos puntas que cuelgan
    for (const x of [0, AN - 4]) { const y = Math.round((v.y0 + v.y1) / 2) - 3, den = x ? -1 : 1, cx = x ? AN - 4 : 3; for (let k = 0; k < 3; k++) { r('#1a0810', x, y + k * 3, 4, 3); r('#c9263c', x, y + k * 3, 4, 1); r('#8a1428', x, y + k * 3 + 1, 4, 1); } r('#1a0810', cx - 1, y + 2, 3, 5); r('#ff5a68', cx, y + 3, 1, 3); r('#c9263c', cx + den, y + 7, 1, 5); r('#8a1428', cx, y + 7, 1, 3); }
    // shurikens: cuatro puntas de acero, contorno oscuro
    const S = ['....k....', '...kwk...', '...kwsk..', '.kkksssk.', 'kwws.sddk', '.ksssdkkk'.slice(0, 9), '..ksdk...', '...kdk...', '....k....'], C = { k: '#0d0916', w: '#f4f0ff', s: '#b4b8cf', d: '#6f7390' };
    for (const [X, Y] of [[0, 0], [AN - 9, 0], [0, AL - 9], [AN - 9, AL - 9]]) { S.forEach((l, y) => [...l].forEach((c, x) => C[c] && r(C[c], X + x, Y + y))); r(M[0], X + 3, Y + 4, 3); r(M[0], X + 4, Y + 3, 1, 3); r(M[1], X + 4, Y + 4); }
  }
  // borde de quien tiene todos los logros: metal blanco azulado, con un rombo del color de la rareza en cada esquina y una gema en cada lado. El destello que lo recorre lo pone crear()
  function platino(g, v, M) {
    const d = g.getImageData(0, 0, AN, AL), p = d.data, T = [[40, 52, 84], [128, 152, 198], [214, 230, 250], [255, 255, 255]];
    for (let y = 0; y < AL; y++) for (let x = 0; x < AN; x++) { const i = (y * AN + x) * 4; if (!p[i + 3] || !(x < 4 || x >= AN - 4 || y < 4 || y >= AL - 4 || (y >= v.y1 - 1 && y < v.y1 + 3) || ((x < 6 || x >= AN - 6) && (y < 6 || y >= AL - 6)))) continue; const l = Math.min(.999, (p[i] + p[i + 1] + p[i + 2]) / 3 / 185) * 3, k = l | 0, f = l - k; for (let q = 0; q < 3; q++) p[i + q] = T[k][q] + (T[k + 1][q] - T[k][q]) * f; }
    g.putImageData(d, 0, 0); const r = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    // filo claro por dentro del canto y sombra azul hacia la ventana
    r('#f6fbff', 6, 1, AN - 12); r('#f6fbff', 1, 6, 1, AL - 12); r('#8fa6d2', AN - 2, 6, 1, AL - 12); r('#8fa6d2', 6, AL - 2, AN - 12);
    const rombo = (x, y, a, b, c_) => { r('#1a2440', x - 2, y - 1, 5, 3); r('#1a2440', x - 1, y - 2, 3, 5); r(a, x - 1, y, 3, 1); r(a, x, y - 1, 1, 3); r(b, x - 1, y, 1, 1); r(b, x, y - 1, 1, 1); r(c_, x + 1, y, 1, 1); r(c_, x, y + 1, 1, 1); };
    [[3, 3], [AN - 4, 3], [3, AL - 4], [AN - 4, AL - 4]].forEach(([x, y]) => rombo(x, y, M[0], M[1], M[2]));
    // gemas celestes a media altura y arriba, con sus dos puntas de metal
    const gema = (x, y, de) => { const [a, b] = de ? [1, 0] : [0, 1]; for (const s of [-1, 1]) { r('#ffffff', x + a * 4 * s, y + b * 4 * s); r('#dcebff', x + a * 5 * s, y + b * 5 * s); } rombo(x, y, '#4fd8ff', '#e6fbff', '#1787c8'); };
    gema(24, 2, 1); gema(2, 58, 0); gema(AN - 3, 58, 0); gema(2, 20, 0); gema(AN - 3, 20, 0); gema(24, AL - 3, 1);
  }
  // el traje de una carta: b borde, d dorso, v brillo (1 brillante, 2 dorada). Un texto suelto es solo el borde
  const traje = o => typeof o === 'string' ? { b: o, d: '', v: 0 } : { b: '', d: '', v: 0, ...o }, clave = o => { const q = traje(o); return q.b + '/' + q.d + '/' + q.v; };
  // carta dorada: el metal del marco pasa a oro; los rombos de las esquinas siguen diciendo la rareza
  function oro(g, v, M) {
    const d = g.getImageData(0, 0, AN, AL), p = d.data, T = [[58, 28, 6], [176, 106, 16], [246, 196, 70], [255, 250, 206]];
    for (let y = 0; y < AL; y++) for (let x = 0; x < AN; x++) { const i = (y * AN + x) * 4; if (!p[i + 3] || !(x < 4 || x >= AN - 4 || y < 4 || y >= AL - 4 || (y >= v.y1 - 1 && y < v.y1 + 3) || ((x < 6 || x >= AN - 6) && (y < 6 || y >= AL - 6)))) continue; const l = Math.min(.999, (p[i] + p[i + 1] + p[i + 2]) / 3 / 190) * 3, k = l | 0, f = l - k; for (let q = 0; q < 3; q++) p[i + q] = T[k][q] + (T[k + 1][q] - T[k][q]) * f; }
    g.putImageData(d, 0, 0); const r = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); }; r('#fff6c0', 6, 1, AN - 12); r('#fff6c0', 1, 6, 1, AL - 12); r('#8a5208', AN - 2, 6, 1, AL - 12); r('#8a5208', 6, AL - 2, AN - 12);
    for (const [x, y] of [[3, 3], [AN - 4, 3], [3, AL - 4], [AN - 4, AL - 4]]) { r('#4a2606', x - 2, y - 1, 5, 3); r('#4a2606', x - 1, y - 2, 3, 5); r(M[0], x - 1, y, 3, 1); r(M[0], x, y - 1, 1, 3); r(M[1], x - 1, y, 1, 1); r(M[1], x, y - 1, 1, 1); }
  }
  // el reflejo del papel: franjas inclinadas de colores enteros, sin difuminar. Va entre el cuarto y la figura
  const TIRAS = { 1: ['#ff5fb0', '#ffb03c', '#fff07a', '#5ff0a0', '#56c8ff', '#b080ff'], 2: ['#ffb020', '#fff2a8', '#ffcf4a', '#ff9a1a', '#fff7cc', '#ffc030'] };
  function reflejo(g, v, w, alto, corre = 0) { const T = TIRAS[v], an = 7; for (let y = 0; y < alto; y++) for (let x = 0; x < w;) { const q = x + Math.floor(y * .5) + corre, k = Math.floor(q / an), s = Math.min(w - x, an - ((q % an) + an) % an); if (((k % 2) + 2) % 2 === 0) { g.fillStyle = T[((k / 2 | 0) % 6 + 6) % 6]; g.fillRect(x, y, s, 1); } x += s; } }
  // brillos de cuatro puntas, siempre en el mismo sitio de cada carta
  function estrellas(g, c, v, cual) { const y1 = ventana(c).y1, s = [...c.id].reduce((a, l) => a * 31 + l.charCodeAt(0) >>> 0, 11), L = [[9, 11], [38, 9], [41, 27], [7, 29], [31, 15], [14, 20], [24, 7], [36, 34]]; L.forEach(([x, y], i) => { if (i % 2 !== cual) return; x += (s >> i) % 3 - 1; y += (s >> i + 3) % 3 - 1 + (i > 3 && y1 > 40 ? 8 : 0); const n = (s >> i) % 2 ? 2 : 1; g.fillStyle = v === 2 ? '#ffd84a' : ['#bff4ff', '#ffc8f0'][i >> 1 & 1]; g.fillRect(x - n, y, n * 2 + 1, 1); g.fillRect(x, y - n, 1, n * 2 + 1); g.fillStyle = '#fff'; g.fillRect(x, y, 1, 1); }); }
  async function marco(c, tr) {
    const { b: borde, v: bri } = traje(tr);
    const [cv, g] = lz(), n = NIVEL[c.rareza], M = METAL[n], v = ventana(c), t = await hojaBioma(c), ch = await img(R + 'ui/chrome.png'), cri = v.y1 === 37, pelea = c.tipo === 'criatura' || (cri && c.dano > 0);
    // losa inferior: el muro del bioma, oscurecido y teñido
    for (let y = v.y1; y < AL; y += 12) for (let x = 0; x < AN; x += 16) tile(g, t, c.zona ? 0 : 12, c.zona ? 4 : 3, x, y, 0, c.zona ? 4 : 8, 16, c.zona ? 12 : 5);
    if (!c.zona) { for (let y = v.y1; y < AL; y += 16) for (let x = 0; x < AN; x += 16) tile(g, t, 4, 0, x, y); }
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,15,28,.62)'; g.fillRect(0, v.y1, AN, AL); g.globalAlpha = .22; g.fillStyle = M[0]; g.fillRect(0, v.y1, AN, AL); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // el marco deja 1 píxel libre alrededor: sin esto la losa asoma por los lados y por abajo
    g.clearRect(0, 0, 1, AL); g.clearRect(AN - 1, 0, 1, AL); g.clearRect(0, AL - 1, AN, 1);
    // marco de 9 partes: la ventana de chrome.png (0,0,20,20), borde de 6
    const [mc, m] = lz(), b = 6, q = (sx, sy, sw, sh, x, y, w, h) => m.drawImage(ch, sx, sy, sw, sh, x, y, w, h);
    for (let x = b; x < AN - b; x += 8) { const w = Math.min(8, AN - b - x); q(b, 0, w, 4, x, 0, w, 4); q(b, 16, w, 4, x, AL - 4, w, 4); }
    for (let y = b; y < AL - b; y += 8) { const h = Math.min(8, AL - b - y); q(0, b, 4, h, 0, y, 4, h); q(16, b, 4, h, AN - 4, y, 4, h); }
    q(0, 0, b, b, 0, 0, b, b); q(14, 0, b, b, AN - b, 0, b, b); q(0, 14, b, b, 0, AL - b, b, b); q(14, 14, b, b, AN - b, AL - b, b, b);
    // travesaño entre la ventana y la losa
    for (let x = 4; x < AN - 4; x += 8) q(b, 0, Math.min(8, AN - 4 - x), 4, x, v.y1 - 1, Math.min(8, AN - 4 - x), 4);
    const d = m.getImageData(0, 0, AN, AL), p = d.data, [r1, g1, b1] = [1, 3, 5].map(i => parseInt(M[0].slice(i, i + 2), 16));
    // piedra con un tinte leve; el color fuerte de la rareza va en las 4 esquinas
    for (let i = 0; i < p.length; i += 4) if (p[i + 3]) {
      const x = i / 4 % AN, y = i / 4 / AN | 0, esq = (x < 6 || x >= AN - 6) && (y < 6 || y >= AL - 6), l = (p[i] + p[i + 1] + p[i + 2]) / 3 / 150, q = esq ? 1.15 : .42;
      [r1, g1, b1].forEach((v, k) => p[i + k] = Math.min(255, l * (v * q + [150, 142, 138][k] * (1 - q) * (esq ? 0 : 1))));
    }
    // esquinas: hueco del centro de la pieza fuera
    m.putImageData(d, 0, 0); g.drawImage(mc, 0, 0);
    // arco de la ventana
    g.fillStyle = '#15101c'; for (const [y, w] of [[4, 5], [5, 3], [6, 2], [7, 1], [8, 1]]) { g.fillRect(4, y, w, 1); g.fillRect(AN - 4 - w, y, w, 1); }
    if (borde === 'platino') platino(g, v, M); else if (bri === 2) oro(g, v, M); if (borde === 'baba') g.drawImage(await img(R + 'pase/borde-baba.png'), 0, 0); else if (borde === 'tengu') ninja(g, v, M); else if (borde && borde !== 'platino') gotea(g);
    // gemas de rareza en el travesaño (1 a 4), con brillo
    for (let i = 0; i <= n; i++) { const x = 24 - (n + 1) * 2.5 + i * 5 | 0, y = v.y1 - 2; g.fillStyle = '#120d18'; g.fillRect(x - 0, y, 5, 6); g.fillRect(x - 1, y + 1, 7, 4); g.fillStyle = M[0]; g.fillRect(x + 1, y + 1, 3, 4); g.fillRect(x, y + 2, 5, 2); g.fillStyle = M[1]; g.fillRect(x + 1, y + 1, 2, 1); g.fillRect(x + 1, y + 2, 1, 1); g.fillStyle = M[2]; g.fillRect(x + 3, y + 4, 1, 1); }
    // datos grabados: mismo orden que la carta de Jared (izquierda costo/daño/velocidad, derecha vida/armadura/alcance)
    const st = await img(R + 'capas/stats.png'), S = { costo: [2, 23], dano: [2, 30], velocidad: [2, 37], vida: [28, 23], armadura: [28, 30], alcance: [28, 37] };
    const F = { costo: '#5c430f', dano: '#5a3218', velocidad: '#43341f', vida: '#641426', armadura: '#39415a', alcance: '#3f4a1c' };
    const hueco = (k, x, y) => {
      g.fillStyle = '#0d0a12'; g.fillRect(x, y, 18, 9); g.fillStyle = F[k]; g.fillRect(x + 1, y + 1, 16, 7); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 1, y + 1, 16, 1); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y + 9, 18, 1);
      g.drawImage(st, S[k][0], S[k][1], 6, 6, x + 1, y + 1, 6, 6);
      const s = String(c[k] | 0), x0 = x + 12 - Math.floor((s.length * 5 - 1) / 2);
      for (const [d, col] of [[1, 'rgba(0,0,0,.75)'], [0, k !== 'costo' && !(c[k] | 0) ? '#8f8a96' : '#fff']]) { g.fillStyle = col; [...s].forEach((n, i) => D[+n].split('|').forEach((f, yy) => [...f].forEach((q, xx) => q === '#' && g.fillRect(x0 + i * 5 + xx + d, y + 1 + yy + d, 1, 1)))); }
    };
    if (pelea) [['costo', 5, 41], ['dano', 5, 49], ['velocidad', 5, 57], ['vida', 25, 41], ['armadura', 25, 49], ['alcance', 25, 57]].forEach(a => hueco(...a));
    else if (c.tipo === 'edificio') [['costo', 5, 41], ['vida', 25, 41], ['armadura', 25, 49]].forEach(a => hueco(...a));
    if (!cri) hueco('costo', 5, 5);
    return cv;
  }

  // gota de las criaturas de agua: arriba a la derecha de la ventana, sin tocar el marco
  const DE_AGUA = /^criatura-(pirana|cangrejo)/, GOTA = ['...k...', '..kbk..', '..kbk..', '.kbbbk.', 'kbwbbdk', 'kbwbbdk', 'kbbbddk', '.kdddk.', '..kkk..'], AZUL = { k: '#081a33', b: '#45b6ff', d: '#2380d8', w: '#eafaff' };
  const gota = g => GOTA.forEach((f, y) => [...f].forEach((q, x) => { if (AZUL[q]) { g.fillStyle = AZUL[q]; g.fillRect(34 + x, 8 + y, 1, 1); } }));

  // ---- figura: sombra, sprite con sus cuadros de reposo y hierba o pedestal delante
  async function figura(c, t = 0) {
    const [cv, g] = lz(), v = ventana(c), s = c.sprite, h = await img(R + 'sprites/' + s.archivo.split('/').map(encodeURIComponent).join('/')), pie = v.y1 - 4;
    let fi = c.tipo !== 'trampa' && typeof ANIMACIONES !== 'undefined' && ANIMACIONES[c.id.replace(/^\w+?-/, '')]; if (fi && fi.soloFigura) fi = null;
    const obj = s.archivo.startsWith('objetos/') && c.tipo !== 'edificio';
    if (fi) {
      const a = fi.a.reposo, k = a.c[Math.floor(t * a.fps) % a.c.length], por = Math.floor(h.width / fi.w), vu = typeof Sala !== 'undefined' && Sala.VUELAN[c.id.replace(/^\w+?-/, '')] ? 3 + Math.round(Math.sin(t * 3)) : 0;
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(24 - fi.w / 2 - 1 | 0, pie - 1, fi.w + 2, 2); g.fillRect(24 - fi.w / 2 + 1 | 0, pie - 2, fi.w - 2, 4);
      g.drawImage(h, k % por * fi.w, Math.floor(k / por) * fi.h, fi.w, fi.h, Math.round(24 - fi.w / 2), pie - fi.h - vu, fi.w, fi.h);
    } else {
      const cw = s.cw, ch = s.ch, por = Math.floor(h.width / cw), k = s.cuadro | 0, [o, q] = lz(cw, ch); q.drawImage(h, k % por * cw, Math.floor(k / por) * ch, cw, ch, 0, 0, cw, ch);
      if (s.icono) q.drawImage(await img(R + 'sprites/objetos/item_icons.png'), s.icono[1] * 8, s.icono[0] * 8, 8, 8, cw - 8, 0, 8, 8);
      const p = q.getImageData(0, 0, cw, ch).data; let x0 = cw, x1 = 0, y1 = 0; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (p[(y * cw + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const x = Math.round(24 - (x0 + x1 + 1) / 2);
      if (c.tipo === 'trampa') g.drawImage(o, 16, pie - 13);
      else if (obj) { // sobre el pedestal del juego
        const t0 = await img(R + 'mapa/tiles_prison.png'), sw = await img(R + 'mapa/tiles_sewers.png'); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(14, pie - 1, 20, 3);
        g.drawImage(sw, 4 * 16, 16, 16, 16, 16, pie - 15, 16, 16); g.drawImage(o, x, pie - 9 - y1 - 1 - Math.round(1 + Math.sin(t * 2.4)));
      } else { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(16, pie - 2, 16, 3); g.drawImage(o, x, pie - y1 - 1); }
    }
    if (c.espejo) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(176,96,255,.42)'; g.fillRect(0, 0, AN, AL); g.globalCompositeOperation = 'source-over'; }   // reflejo de la imagen prismática
    if (DE_AGUA.test(c.id)) gota(g);
    return cv;
  }

  // ---- texto en alta resolución con la fuente del juego
  function texto(c, cv, S) {
    const v = ventana(c); if (!c.texto) return true;
    const M = METAL[NIVEL[c.rareza]], o = cv.getContext('2d'), cri = c.tipo === 'criatura' || (c.tipo === 'edificio' && c.dano > 0), y0 = cri ? 66.5 : c.tipo === 'edificio' ? 59 : v.y1 + 4, y1 = AL - 4, an = (AN - 9) * S;
    for (let tam = Math.round(S * 5); tam >= S * 1.8; tam -= .5) {
      o.font = tam + 'px PixCarta'; const li = []; let l = '';
      c.texto.split(/\s+/).forEach(w => { const p = l ? l + ' ' + w : w; if (o.measureText(p).width <= an || !l) l = p; else { li.push(l); l = w; } }); li.push(l);
      const lh = tam * 1.12; if (li.length * lh > (y1 - y0) * S || li.some(q => o.measureText(q).width > an)) continue;
      o.textAlign = 'center'; o.textBaseline = 'top'; o.lineJoin = 'round'; o.lineWidth = Math.max(2, S * .8); o.strokeStyle = M[4]; o.fillStyle = M[3];
      const top = y0 * S + ((y1 - y0) * S - li.length * lh) / 2; li.forEach((q, i) => { o.strokeText(q, AN * S / 2, top + i * lh); o.fillText(q, AN * S / 2, top + i * lh); }); return true;
    }
    return false;
  }

  // trampa: el mismo dorso, pero con una trampa dibujada en lugar del amuleto
  const dorsos = {}; async function dorso(trampa) {   // un número: el cuadro de mimic.png de ese cofre
    const zo = /^zona[0-5]$/.test(trampa) ? +trampa[4] : -1, cofre = typeof trampa === 'number', reja = trampa === 'rejilla', cual = zo >= 0 || reja ? trampa : cofre ? 'c' + trampa : trampa ? 't' : 'n'; if (zo >= 0) trampa = false; if (dorsos[cual]) return dorsos[cual]; if (reja) { const [a, q] = lz(); q.drawImage(await img(R + 'pase/dorso-rejilla.png'), 0, 0); return dorsos[cual] = a; } const [cv, g] = lz(), ch = await img(R + 'ui/chrome.png'), t = await img(R + `mapa/tiles_${zo < 0 ? 'halls' : ['sewers', 'prison', 'caves', 'city', 'halls', 'halls'][zo]}.png`), it = await img(R + 'sprites/objetos/items.png');
    for (let y = 0; y < AL; y += 16) for (let x = 0; x < AN; x += 16) tile(g, t, 0, 0, x, y); g.fillStyle = zo < 0 ? 'rgba(60,24,96,.62)' : ['rgba(24,84,30,.58)', 'rgba(104,54,14,.58)', 'rgba(16,80,110,.58)', 'rgba(124,90,10,.56)', 'rgba(120,20,10,.6)', 'rgba(46,8,104,.74)'][zo]; g.fillRect(0, 0, AN, AL);
    g.fillStyle = trampa && !cofre ? 'rgba(255,40,30,.26)' : 'rgba(255,190,80,.13)'; for (const r of trampa ? [19, 17, 14] : [19, 15, 11]) for (let y = -r; y <= r; y++) { const w = r - Math.abs(y); g.fillRect(24 - w, 36 + y, w * 2, 1); }
    const b = 6, q = (sx, sy, sw, sh, x, y, w, h) => g.drawImage(ch, sx, sy, sw, sh, x, y, w, h);
    for (let x = b; x < AN - b; x += 8) { const w = Math.min(8, AN - b - x); q(b, 0, w, 4, x, 0, w, 4); q(b, 16, w, 4, x, AL - 4, w, 4); } for (let y = b; y < AL - b; y += 8) { const h = Math.min(8, AL - b - y); q(0, b, 4, h, 0, y, 4, h); q(16, b, 4, h, AN - 4, y, 4, h); }
    q(0, 0, b, b, 0, 0, b, b); q(14, 0, b, b, AN - b, 0, b, b); q(0, 14, b, b, 0, AL - b, b, b); q(14, 14, b, b, AN - b, AL - b, b, b);
    if (cofre) { const h = await img(R + 'sprites/enemigos/mimic.png'); g.drawImage(h, trampa % 16 * 16, Math.floor(trampa / 16) * 16, 16, 16, 16, 28, 16, 16); return dorsos[cual] = cv; }
    if (trampa) { const h = await img(R + 'sprites/objetos/terrain_features.png'), pinta = (color, x, y) => { const m = document.createElement('canvas'); m.width = m.height = 16; const n = m.getContext('2d'); n.drawImage(h, 128, 0, 16, 16, 0, 0, 16, 16); n.globalCompositeOperation = 'source-in'; n.fillStyle = color; n.fillRect(0, 0, 16, 16); g.drawImage(m, x, y); }; pinta('#1a0508', 17, 30); pinta('#1a0508', 16, 30); pinta('#ffe9c4', 16, 28); return dorsos[cual] = cv; }
    const [sx, sy] = Carta3D.amuleto; g.drawImage(it, sx, sy, 16, 16, 16, 28, 16, 16); return dorsos[cual] = cv;
  }

  // La carta plana en un solo lienzo de ancho 48*k (más una franja abajo para el canto de la pila)
  async function plana(c, k = 4, borde = '') {
    const bri = traje(borde).v;
    const [a, g] = lz(AN * k, Math.round(AL * k / .9)), [tx] = lz(AN * k, AL * k), v = ventana(c); g.imageSmoothingEnabled = false; g.fillStyle = '#d9ceb0'; g.fillRect(0, 0, a.width, a.height); g.fillStyle = '#1b1418'; g.fillRect(0, 0, AN * k, AL * k);
    const pon = s => g.drawImage(s, 0, 0, AN * k, AL * k); g.save(); g.beginPath(); g.rect(3 * k, 3 * k, 42 * k, (v.y1 - 2) * k); g.clip(); pon(await cuarto(c)); if (bri) { const [r, q] = lz(); reflejo(q, bri, AN, v.y1, 12); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .62; pon(r); g.globalCompositeOperation = 'screen'; g.globalAlpha = .2; pon(r); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } g.restore(); pon(await marco(c, borde)); pon(await figura(c)); if (bri) { const [r, q] = lz(); estrellas(q, c, bri, 0); pon(r); } texto(c, tx, k); g.drawImage(tx, 0, 0); return a;
  }

  /* Pieza 3D completa. Devuelve el elemento; .voltear(bool), .animar(t) */
  async function crear(c, ancho = 192, tr = '') {
    const { b: borde, d: reves, v: bri } = traje(tr);
    const S = ancho / AN, n = NIVEL[c.rareza], e = document.createElement('div'); e.className = 'c3 r' + n; e.style.cssText = `--s:${S}px;--canto:${METAL[n][2]};--luz:${METAL[n][1]};--g:${Math.max(4, S * GROSOR).toFixed(1)}px`;
    const cu = document.createElement('div'); cu.className = 'c3-cuerpo'; e.append(cu);
    const capa = (cv, cl) => { cv.classList.add('c3-capa', ...cl.split(' ')); cu.append(cv); return cv; }, copia = s => { const [a, g] = lz(s.width, s.height); g.drawImage(s, 0, 0); return a; };
    const v = ventana(c), hondo = document.createElement('div'); hondo.className = 'c3-hondo'; hondo.style.cssText = `top:${3 * S}px;height:${(v.y1 - 2) * S}px`; const q = await cuarto(c); q.className = 'c3-cuarto'; hondo.append(q); if (bri) { e.classList.add(bri === 2 ? 'dorada' : 'brillante'); for (const m of ['', ' otra']) { const [a, h] = lz(168, 48); reflejo(h, bri, 168, 48); a.className = 'c3-reflejo' + m; hondo.append(a); } } cu.append(hondo);
    capa(await marco(c, { b: borde, v: bri }), 'c3-marco'); if (borde === 'platino' || bri) { if (borde === 'platino') e.classList.add('platino'); const l = document.createElement('i'); l.className = 'c3-destello'; cu.append(l); } const f = capa(await figura(c), 'c3-figura');
    const k = Math.max(4, Math.round(S * Math.min(2, devicePixelRatio || 1))), [tx] = lz(AN * k, AL * k); texto(c, tx, k); capa(tx, 'c3-texto'); if (bri) for (const n of [0, 1]) { const [a, h] = lz(); estrellas(h, c, bri, n); capa(a, 'c3-estrellas' + (n ? ' otra' : '')); }
    const br = document.createElement('div'); br.className = 'c3-brillo'; cu.append(br);
    capa(copia(await dorso(reves || undefined)), 'c3-dorso'); ['ar', 'ab', 'iz', 'de'].forEach(l => { const d = document.createElement('i'); d.className = 'c3-canto ' + l; cu.append(d); });
    e.animar = async t => { const s = await figura(c, t), g = f.getContext('2d'); g.clearRect(0, 0, AN, AL); g.drawImage(s, 0, 0); };
    e.voltear = b => e.classList.toggle('dorso', b);
    // inclinación suave siguiendo al puntero (dedo o ratón)
    let rx = 0, ry = 0, ox = 0, oy = 0, viva = false;
    // el giro se escribe solo en las piezas que lo usan: puesto en la carta entera, el navegador recalculaba todas sus capas en cada cuadro (carta3d.css, @property)
    const giran = [cu, ...hondo.children], paso = () => { rx += (ox - rx) * .16; ry += (oy - ry) * .16; const a = rx.toFixed(2) + 'deg', b = ry.toFixed(2) + 'deg'; for (const x of giran) { x.style.setProperty('--rx', a); x.style.setProperty('--ry', b); } br.style.setProperty('--b', (50 + ry * 2.2).toFixed(1) + '%'); if (Math.abs(ox - rx) + Math.abs(oy - ry) > .05) requestAnimationFrame(paso); else { viva = false; if (!ox && !oy) e.classList.remove('inclinada'); } };
    const mueve = (a, b) => { ox = a; oy = b; if (!viva) { viva = true; e.classList.add('inclinada'); requestAnimationFrame(paso); } };
    e.inclinar = mueve;
    e.onpointermove = ev => { const r = e.getBoundingClientRect(); mueve(-((ev.clientY - r.top) / r.height - .5) * 26, ((ev.clientX - r.left) / r.width - .5) * 34); };
    e.onpointerleave = () => mueve(0, 0); return e;
  }
  return { crear, plana, traje, clave, dorso, cuarto, marco, figura, texto, ventana, AN, AL, METAL, NIVEL, amuleto: [208, 48], ruta: r => R = r };
})();
