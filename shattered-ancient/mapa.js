// Shattered Ancient: el mapa como el de Dota (tres lineas, rio en diagonal, junglas, bases en alto), por donde se camina y como se dibuja
"use strict";

// ------------------------------------------------------------ rejilla de casillas de 16
// '#' muro o bosque, 'L' linea, '.' jungla, '^' meseta, '=' rampa, '~' rio, 'r' rio que cruza una linea, 'g' cueva de Goo
// 'A' alto de la base, 'E' escalinata para subir a el
const T = 16, GX0 = 0, GY0 = 0, COLS = MAPW / T, FILAS = MAPH / T;
const REJA = Array.from({ length: FILAS }, () => Array(COLS).fill("#"));

// todo es igual girando medio giro: se define solo lo del Azul (bajo el rio) y se copia al Rojo
const girar = p => [MAPW - p[0], MAPH - p[1]];
const ladoOscuro = (x, y) => x > y;   // la mitad del Rojo (arriba a la derecha) es la tetrica

// las tres lineas, desde el cristal Azul hasta el Rojo: 0 arriba, 1 medio, 2 abajo
const CARRIL_ARRIBA = [[170, 1878], [200, 1600], [200, 380], [228, 268], [268, 228], [380, 200], [1560, 200], [1878, 170]];
const CARRILES = [CARRIL_ARRIBA, [[170, 1878], [1878, 170]], CARRIL_ARRIBA.map(girar).reverse()];
const NOMBRE_CARRIL = ["de arriba", "del medio", "de abajo"];
// torres de afuera hacia adentro (t1, t2, t3) y barricadas de cada linea, del bando Azul
const SITIOS = [
  { torres: [[200, 660], [200, 1060], [200, 1446]], cuartel: [[172, 1544], [228, 1544]] },
  { torres: [[900, 1148], [668, 1380], [452, 1596]], cuartel: [[364, 1648], [400, 1684]] },
  { torres: [[1390, 1848], [940, 1848], [602, 1848]], cuartel: [[504, 1820], [504, 1876]] },
];
const SITIO_T4 = [[204, 1784], [264, 1844]], SITIO_CRISTAL = [166, 1882], SITIO_FUENTE = [62, 1986];

function segmento(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l));
  return { d: Math.hypot(px - ax - dx * k, py - ay - dy * k), k };
}
const aPolilinea = (x, y, l) => { let m = 1e9; for (let i = 1; i < l.length; i++) m = Math.min(m, segmento(x, y, ...l[i - 1], ...l[i]).d); return m; };
const aLinea = (x, y) => Math.min(...CARRILES.map(l => aPolilinea(x, y, l)));
const largoCarril = CARRILES.map(l => l.reduce((a, p, i) => i ? a + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0, 0));
// cuanto se ha avanzado por una linea (desde el cristal Azul)
function avance(c, x, y) {
  const l = CARRILES[c]; let m = 1e9, s = 0, hecho = 0;
  for (let i = 1; i < l.length; i++) {
    const largo = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]), q = segmento(x, y, ...l[i - 1], ...l[i]);
    if (q.d < m) { m = q.d; s = hecho + q.k * largo; }
    hecho += largo;
  }
  return s;
}
// el punto que esta a esa distancia
function puntoCarril(c, s) {
  const l = CARRILES[c];
  for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1], [bx, by] = l[i], largo = Math.hypot(bx - ax, by - ay);
    if (s <= largo || i === l.length - 1) { const k = Math.max(0, Math.min(1, s / largo)); return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k }; }
    s -= largo;
  }
}

// ------------------------------------------------------------ campamentos, cuevas y demas sitios (lado Azul)
// [x, y, de quien es el monstruo aqui, y el del lado rojo]
const SITIOS_CAMPO = [
  // la jungla grande, entre el medio y la linea de abajo
  [640, 1710, "slime", "serpientes"], [800, 1560, "crab", "slime"], [1010, 1690, "esqueletos", "aranas"], [1050, 1420, "brutos", "escorpion"], [1250, 1610, "golem", "crabR"], [1560, 1710, "bats", "crab"], [870, 1330, "serpientes", "bats"],
  // la jungla chica, entre el medio y la linea de arriba
  [420, 1180, "aranas", "esqueletos"], [590, 960, "escorpion", "brutos"], [420, 720, "slime", "serpientes"], [400, 480, "crabR", "golem"],
];
const CAMPOS = [];
for (const [x, y, azul, rojo] of SITIOS_CAMPO) { CAMPOS.push({ x, y, tipo: azul }, { x: MAPW - x, y: MAPH - y, tipo: rojo }); }
const CUEVA_ABAJO = { x: 1404, y: 1532, tipo: "goo" }, CUEVA_ARRIBA = { x: MAPW - 1404, y: MAPH - 1532, tipo: "goo" };
// sitios especiales del lado Azul (cada uno tiene su gemelo en el Rojo)
const SITIOS_COSA = { botin: [[470, 1080], [1130, 1330]], vigia: [[930, 1540], [330, 860]], sabio: [[100, 900]], loto: [[108, 330]], portal: [[104, 124]], tormento: [[108, 548]] };
const MESETAS = [[37, 44, 92, 97], [68, 73, 98, 103], [24, 29, 62, 67], [91, 96, 112, 115]];   // [c0, c1, f0, f1]

(function tallar() {
  const r = azar(29);
  const caminos = [
    [[640, 1710], [800, 1560], [870, 1330], [1050, 1420], [1010, 1690], [640, 1710]], [[1010, 1690], [1250, 1610], [1404, 1532], [1560, 1710]], [[870, 1330], [960, 1210], [940, 1080]],
    [[1050, 1420], [1200, 1300]], [[800, 1560], [690, 1500], [560, 1520]], [[640, 1710], [640, 1848]], [[1250, 1610], [1250, 1848]], [[1560, 1710], [1600, 1848]],
    [[100, 900], [200, 900]], [[108, 330], [200, 340]], [[104, 124], [224, 268]], [[108, 548], [200, 548]], [[470, 1080], [420, 1180]], [[1130, 1330], [1050, 1420]], [[330, 860], [420, 720]], [[930, 1540], [870, 1330]],
    [[420, 1180], [590, 960], [420, 720], [400, 480], [330, 340]], [[420, 1180], [560, 1330]], [[420, 1180], [200, 1190]], [[590, 960], [760, 940]], [[420, 720], [200, 700]], [[400, 480], [560, 620]],
  ];
  const poner = (c, f, v) => { REJA[f][c] = v; REJA[FILAS - 1 - f][COLS - 1 - c] = v; };
  const centroDe = (c, f) => [c * T + 8, f * T + 8];
  const cadaCasilla = fn => { for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLS; c++) if (f >= c) fn(c, f, ...centroDe(c, f)); };
  const enBorde = (c, f) => c < 3 || f < 3 || c > COLS - 4 || f > FILAS - 4;

  cadaCasilla((c, f, x, y) => {
    let v = "#";
    if (Object.values(SITIOS_COSA).some(l => l.some(k => Math.hypot(k[0] - x, k[1] - y) < 40)) || CAMPOS.some(k => Math.hypot(k.x - x, k.y - y) < 58) || caminos.some(l => aPolilinea(x, y, l) < 22)) v = ".";
    const dl = aLinea(x, y);
    if (dl < 76) v = dl > 52 && r() < .16 ? "#" : ".";          // campo abierto con arboles sueltos junto a las lineas
    if (enBorde(c, f)) v = "#";
    poner(c, f, v);
  });
  // mesetas: barranco alrededor y una rampa abajo
  for (const [c0, c1, f0, f1] of MESETAS) {
    for (let f = f0 - 1; f <= f1 + 1; f++) for (let c = c0 - 1; c <= c1 + 1; c++) poner(c, f, "#");
    for (let f = f0; f <= f1; f++) for (let c = c0; c <= c1; c++) if (!((c === c0 || c === c1) && f === f0)) poner(c, f, "^");
    const m = (c0 + c1) >> 1;
    for (const c of [m, m + 1]) { poner(c, f1 + 1, "="); poner(c, f1 + 2, "."); poner(c, f1 + 3, "."); }
  }
  // la cueva de Goo: piso, paredes de roca y la boca hacia el rio
  cadaCasilla((c, f, x, y) => {
    const dx = x - CUEVA_ABAJO.x, dy = y - CUEVA_ABAJO.y, d = Math.hypot(dx, dy);
    const boca = dx - dy > 0 && Math.abs(dx + dy) < 64 * Math.SQRT2;
    if (d < 86) poner(c, f, "g"); else if (d < 120 && !boca) poner(c, f, "#"); else if (boca && d < 150) poner(c, f, ".");
  });
  // el rio
  cadaCasilla((c, f, x, y) => {
    const d = Math.abs(x - y) / Math.SQRT2, orilla = 40 + 9 * Math.sin((x + y) / 90) + 6 * Math.sin((x + y) / 37);
    if (d < orilla && !enBorde(c, f) && REJA[f][c] !== "g") poner(c, f, "~");
  });
  // las lineas
  cadaCasilla((c, f, x, y) => { if (aLinea(x, y) < 36 && !enBorde(c, f)) poner(c, f, REJA[f][c] === "~" ? "r" : "L"); });
  // la base en alto, con muralla y tres escalinatas
  cadaCasilla((c, f, x, y) => {
    const d = Math.hypot(x, y - MAPH);
    if (d < 670) { if (c > 0 && f < FILAS - 1) poner(c, f, "A"); }
    else if (d < 706) poner(c, f, aLinea(x, y) < 46 ? "E" : "#");
  });
})();

const celda = (x, y) => {
  const c = Math.floor((x - GX0) / T), f = Math.floor((y - GY0) / T);
  return c < 0 || f < 0 || c >= COLS || f >= FILAS ? "#" : REJA[f][c];
};
// "X" son las construcciones de la base: tampoco se pisan
const muro = v => v === "#" || v === "X";
const libre = (x, y) => !muro(celda(x, y));
const transitable = (x, y) => libre(x, y) && libre(x, y - 5) && libre(x - 3, y) && libre(x + 3, y);
const enJungla = (x, y) => "#.^=g".includes(celda(x, y)) && aLinea(x, y) > 90;

// alturas: el rio es bajo, las lineas y la jungla medias, las mesetas y las bases altas
const NIVEL = { "~": 0, g: 0, r: 0, "^": 2, "=": 1, A: 2, E: 1, X: 2 };
const nivelDe = u => { const c = NIVEL[celda(u.x, u.y)]; return c === undefined ? 1 : c; };
const nivelMira = u => "=E".includes(celda(u.x, u.y)) ? 2 : nivelDe(u);

// ------------------------------------------------------------ caminos
function recta(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 5);
  for (let i = 1; i <= n; i++) if (!transitable(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  return true;
}
const abierta = k => !muro(REJA[k / COLS | 0][k % COLS]);
const rutas = new Map();
// distancia en pasos desde cada casilla hasta la de destino (se guarda para no repetirlo)
function campoHasta(meta) {
  let d = rutas.get(meta);
  if (d) return d;
  if (rutas.size > 200) rutas.clear();
  d = new Int16Array(COLS * FILAS).fill(-1);
  const cola = [meta]; d[meta] = 0;
  for (let i = 0; i < cola.length; i++) {
    const k = cola[i], c = k % COLS;
    for (const [n, ok] of [[k - 1, c > 0], [k + 1, c < COLS - 1], [k - COLS, k >= COLS], [k + COLS, k < COLS * (FILAS - 1)]])
      if (ok && d[n] < 0 && abierta(n)) { d[n] = d[k] + 1; cola.push(n); }
  }
  rutas.set(meta, d);
  return d;
}
const centro = k => ({ x: GX0 + (k % COLS) * T + 8, y: GY0 + (k / COLS | 0) * T + 10 });
function casillaDe(x, y) {
  const c = Math.max(0, Math.min(COLS - 1, Math.floor((x - GX0) / T))), f = Math.max(0, Math.min(FILAS - 1, Math.floor((y - GY0) / T)));
  if (!muro(REJA[f][c])) return f * COLS + c;
  for (let r = 1; r < 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++)
    if (REJA[f + j] && REJA[f + j][c + i] && !muro(REJA[f + j][c + i])) return (f + j) * COLS + c + i;
  return f * COLS + c;
}
// siguiente punto al que caminar para llegar a (x, y) rodeando muros
function siguientePunto(u, x, y) {
  if (Math.abs(x - u.x) + Math.abs(y - u.y) < 700 && recta(u.x, u.y, x, y)) return { x, y };
  const d = campoHasta(casillaDe(x, y));
  let k = casillaDe(u.x, u.y), punto = null;
  for (let paso = 0; paso < 5 && d[k] > 0; paso++) {
    const c = k % COLS;
    let mejor = k;
    // tambien en diagonal, para no caminar en escalera
    for (const [dc, df] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const c2 = c + dc, f2 = (k / COLS | 0) + df, n = f2 * COLS + c2;
      if (c2 < 0 || c2 >= COLS || f2 < 0 || f2 >= FILAS || d[n] < 0 || d[n] >= d[mejor]) continue;
      if (dc && df && (!abierta(k + dc) || !abierta(k + df * COLS))) continue;
      mejor = n;
    }
    k = mejor;
    const p = centro(k);
    if (!punto || recta(u.x, u.y, p.x, p.y)) punto = p; else break;
  }
  return punto || { x, y };
}

// ------------------------------------------------------------ dibujo (se pinta una vez)
let fondo, antorchas;
const MX0 = -320, MY0 = -240, MANCHO = MAPW + 640, MALTO = MAPH + 480;
function azar(semilla) { return () => (semilla = (semilla * 16807) % 2147483647) / 2147483647; }
// copia de una hoja de dibujos tenida de otro color (para el lado tetrico)
function tenir(img, color) {
  const c = lienzo(img.width, img.height), m = c.getContext("2d");
  m.drawImage(img, 0, 0); m.globalCompositeOperation = "source-atop"; m.fillStyle = color; m.fillRect(0, 0, c.width, c.height);
  return c;
}
function pintarMapa() {
  fondo = lienzo(MANCHO, MALTO);
  const m = fondo.getContext("2d"), r = azar(11);
  m.imageSmoothingEnabled = false;
  m.translate(-MX0, -MY0);
  const seco = { arboles: tenir(IMG.arboles, "rgba(52,26,62,.68)"), wfeat: tenir(IMG.wfeat, "rgba(46,30,58,.6)"), bosque: tenir(IMG.bosque, "rgba(44,30,52,.72)") };
  let oscuro = false;
  const de = (im, c, f, x, y, w = 16, h = 16) => m.drawImage(oscuro && seco[im] || IMG[im], c * 16, f * 16, 16, 16, x, y, w, h);
  const loseta = (cx, cy, x, y) => m.drawImage(IMG.tiles, cx, cy, 16, 16, x, y, 16, 16);
  const rect = (x, y, w, h, c) => { m.fillStyle = c; m.fillRect(x, y, w, h); };
  const piso = (x, y) => { const v = r(); loseta(v < .09 ? 16 : v < .16 ? 32 : 0, 0, x, y); };
  const bola = (x, y, rx, ry, c) => { m.fillStyle = c; m.beginPath(); m.ellipse(x, y, rx, ry, 0, 0, 7); m.fill(); };
  const en = (x, y) => celda(x + 8, y + 8), arboles = [];
  const LADOS = [[-16, 0], [16, 0], [0, -16], [0, 16]], agua = c => c === "~";
  const alto = v => v === "^" || v === "A" || v === "X";

  for (let y = -256; y < MAPH + 256; y += 16) for (let x = -320; x < MAPW + 320; x += 16) {
    const c = en(x, y);
    oscuro = ladoOscuro(x + 8, y + 8);
    if (agua(c)) continue;                       // el agua se dibuja en movimiento
    if ("LrAEX".includes(c)) {                    // piedra: lineas y bases
      piso(x, y);
      if (oscuro) { rect(x, y, 16, 16, "rgba(48,14,42,.5)"); if (r() < .07) { rect(x + 3, y + 7, 9, 1, "#1a0a18"); rect(x + 8, y + 4, 1, 4, "#1a0a18"); } }
      if (c === "A" || c === "X") {
        rect(x, y, 16, 16, oscuro ? "rgba(150,40,60,.16)" : "rgba(255,222,140,.22)");
        if (aLinea(x + 8, y + 8) > 46) rect(x, y, 16, 16, oscuro ? "rgba(10,0,14,.28)" : "rgba(60,90,50,.2)");   // fuera de la calzada, mas apagado
      }
      if (c === "E") for (let i = 0; i < 16; i += 4) { rect(x, y + i, 16, 1, "rgba(255,250,220,.4)"); rect(x, y + i + 1, 16, 1.5, "rgba(0,0,0,.5)"); }
      if (c === "r") { rect(x, y, 16, 16, "rgba(40,130,150,.38)"); if (r() < .3) rect(x + 3, y + 5, 9, 6, "#777a70"); }
      continue;
    }
    // todo lo demas es suelo de bosque
    de("bosque", r() < .07 ? 1 : r() < .2 ? 2 : 0, 0, x, y);
    if (c === "#") {
      const arriba = en(x, y - 16), junto = LADOS.some(([dx, dy]) => alto(en(x + dx, y + dy)) || en(x + dx, y + dy) === "g");
      if (junto) {                               // barranco de piedra
        const abajo = alto(arriba);
        de("wfeat", 4 + (r() * 3 | 0), 21, x, y);
        rect(x, y, 16, 16, abajo ? "rgba(20,16,10,.3)" : "rgba(20,16,10,.5)");
        if (oscuro) rect(x, y, 16, 16, "rgba(60,10,50,.3)");
        if (abajo) { rect(x, y, 16, 2, oscuro ? "#9a8098" : "#d8d2b0"); rect(x, y + 11, 16, 5, "rgba(0,0,0,.6)"); }
        continue;
      }
      rect(x, y, 16, 16, oscuro ? "rgba(14,4,22,.66)" : "rgba(5,22,8,.62)");
      arboles.push([x + (r() * 6 - 3), y + (r() * 6 - 3), r(), r()]);
      if (r() < .4) arboles.push([x + 8 + (r() * 6 - 3), y + 7 + (r() * 4 - 2), r(), r()]);
      continue;
    }
    // suelo que se pisa
    rect(x, y, 16, 16, oscuro ? "rgba(70,30,80,.14)" : "rgba(214,220,120,.09)");
    if (r() < .5) bola(x + 8 + r() * 6 - 3, y + 8 + r() * 6 - 3, 6 + r() * 5, 4 + r() * 3, oscuro ? "rgba(70,38,44,.45)" : "rgba(150,112,62,.34)");
    if (c === "^") rect(x, y, 16, 16, oscuro ? "rgba(170,90,190,.2)" : "rgba(255,230,140,.26)");
    if (c === "g") { rect(x, y, 16, 16, "rgba(20,40,24,.55)"); if (r() < .12) bola(x + 8, y + 9, 4, 2, "#3c8a2c"); if (r() < .05) hueso(x + 2, y + 6); continue; }
    if (c === "=") { for (let i = 0; i < 16; i += 4) { rect(x, y + i, 16, 3, oscuro ? "#6a5468" : "#a08a5c"); rect(x, y + i + 3, 16, 1, "#2a1c24"); } continue; }
    const v = r();
    if (oscuro) {
      if (v < .06) hueso(x + 2, y + 5);
      else if (v < .08) calavera(x + 4, y + 4);
      else if (v < .1) lapida(x + 3, y + 1);
      else if (v < .13) hongo(x + 4, y + 6);
      else if (v < .22) de("wfeat", 4 + (r() * 2 | 0), 12, x, y);
    } else {
      if (v < .2) de("wfeat", 4 + (r() * 2 | 0), 12, x, y);
      else if (v < .24) de("wfeat", 13 + (r() * 2 | 0), 21, x, y);
      else if (v < .27) de("wfeat", [2, 4, 6, 7, 11][r() * 5 | 0], 7, x, y, 11, 11);
    }
    if (en(x, y - 16) === "#") rect(x, y, 16, 5, "rgba(0,8,4,.34)");
  }
  function hueso(x, y) { rect(x, y + 1, 9, 2, "#14100f"); rect(x + 1, y + 1, 7, 1, "#d8d0c0"); rect(x, y, 2, 3, "#c8c0b0"); rect(x + 7, y, 2, 3, "#c8c0b0"); }
  function calavera(x, y) { bola(x + 4, y + 4, 4.5, 4, "#14100f"); bola(x + 4, y + 3.5, 3.4, 3, "#cfc6b4"); rect(x + 2, y + 6, 5, 2, "#cfc6b4"); rect(x + 2, y + 3, 2, 2, "#2a1020"); rect(x + 5, y + 3, 2, 2, "#2a1020"); }
  function lapida(x, y) { bola(x + 5, y + 14, 7, 3, "rgba(0,0,0,.5)"); rect(x, y + 3, 10, 11, "#14101a"); bola(x + 5, y + 3, 5, 3.5, "#14101a"); rect(x + 1, y + 3, 8, 10, "#6a6478"); bola(x + 5, y + 3.5, 4, 2.8, "#8a849a"); rect(x + 4, y + 4, 2, 6, "#3a3448"); rect(x + 2, y + 6, 6, 2, "#3a3448"); }
  function hongo(x, y) { rect(x + 2, y + 3, 3, 5, "#c8b8c0"); bola(x + 3.5, y + 3, 4, 2.6, "#14101a"); bola(x + 3.5, y + 2.6, 3.2, 2, "#c03060"); rect(x + 2, y + 2, 1, 1, "#ffd0e0"); }
  // arbol seco, retorcido: el bosque del lado tetrico
  function arbolSeco(x, y, a, b) {
    const tronco = "#1c1220", luz = "#4a3450", base = x + 8;
    rect(base - 3, y - 2, 6, 16, tronco); rect(base - 2, y - 1, 2, 14, luz); rect(base - 6, y + 12, 12, 2, tronco);
    const rama = (dx, dy, largo, lado) => { for (let i = 0; i < largo; i++) rect(base + dx + lado * i, y + dy - (i >> 1) - (i > largo - 3 ? 2 : 0), 2, 2, i % 3 ? tronco : luz); };
    rama(-1, 4, 7 + b * 4 | 0, -1); rama(1, 1, 6 + a * 4 | 0, 1); rama(0, -2, 4 + b * 3 | 0, b > .5 ? 1 : -1); rect(base - 1, y - 7, 2, 6, tronco);
    if (b > .86) { rect(base - 7, y + 1, 2, 2, "#d02848"); rect(base + 5, y - 3, 2, 2, "#d02848"); }
  }
  // arboles y matorrales, de atras hacia delante para que se tapen bien
  arboles.sort((a, b) => a[1] - b[1]);
  for (const [x, y, a, b] of arboles) {
    oscuro = ladoOscuro(x + 8, y + 8);
    const dentro = x > -20 && x < MAPW + 4 && y > -20 && y < MAPH + 4;
    bola(x + 8, y + 13, 8, 4, "rgba(0,0,0,.4)");
    if (oscuro) {
      if (a < .4) arbolSeco(x, y, a * 2.5, b);
      else if (a < .72) de("arboles", 1 + (b * 8 | 0), 3, x - 2, y - 7, 20, 22);
      else if (a < .9) de("arboles", 3 + (b * 4 | 0), 4, x - 2, y - 5, 20, 20);
      else if (a < .95) de("wfeat", 7 + (b * 2 | 0), 21, x, y);
      else if (a < .97) lapida(x + 3, y + 1);
      else de("wfeat", 15, 3, x, y);
    }
    else if (a < .42) de("arboles", 1 + (b * 8 | 0), 3, x - 2, y - 7, 20, 22);       // pinos y robles
    else if (a < .72) de("wfeat", 15, b < .55 ? 0 : 2, x - 2, y - 7, 20, 22);
    else if (a < .86) de("arboles", 3 + (b * 4 | 0), 4, x - 2, y - 5, 20, 20);  // espesura
    else if (a < .91) de("wfeat", 15, 21, x, y, 18, 17);                          // arbusto
    else if (a < .95) de("wfeat", 0, 7, x, y, 17, 17);                            // bayas
    else if (a < .985) de("wfeat", 7 + (b * 2 | 0), 21, x, y);                    // tocon
    else de("wfeat", 15, 3, x, y);                                                // roca
    if (!dentro) rect(x - 2, y - 7, 20, 22, "rgba(3,6,8,.45)");
  }
  // bordes de las mesetas y del alto de las bases
  for (let y = 0; y < MAPH; y += 16) for (let x = 0; x < MAPW; x += 16) {
    const c = en(x, y);
    if (alto(c)) for (const [dx, dy] of LADOS) { const v = en(x + dx, y + dy); if (!alto(v) && v !== "=" && v !== "E") rect(x + (dx > 0 ? 14 : 0), y + (dy > 0 ? 14 : 0), dx ? 2 : 16, dy ? 2 : 16, ladoOscuro(x, y) ? "#9a8098" : "#d8d2b0"); }
  }
  // antorchas: a lo largo de las lineas, en las bases y en las cuevas (verdes o moradas en el lado tetrico)
  antorchas = [];
  for (let c = 0; c < 3; c++) for (let s = 300; s < largoCarril[c] - 250; s += 230) {
    const p = puntoCarril(c, s), q = puntoCarril(c, s + 4), d = Math.hypot(q.x - p.x, q.y - p.y) || 1, x = p.x - (q.y - p.y) / d * 46, y = p.y + (q.x - p.x) / d * 46;
    if (!"~r".includes(celda(x, y))) antorchas.push([x, y]);
  }
  for (const k of [CUEVA_ABAJO, CUEVA_ARRIBA]) antorchas.push([k.x - 56, k.y - 50], [k.x + 54, k.y + 46]);
  adornar(m);
}
// luciernagas en la jungla: amarillas de un lado, almas moradas del otro
function luciernagas(cam, camy) {
  for (let x = Math.floor(cam / 61) * 61; x < cam + VW; x += 61) for (let y = Math.floor(camy / 53) * 53; y < camy + VH; y += 53) {
    if (!enJungla(x, y)) continue;
    const s = Math.abs((x * 7 + y * 13) % 97) / 97, px = x + s * 40 + Math.sin(J.t * (.6 + s) + s * 9) * 9, py = y + s * 30 + Math.cos(J.t * (.5 + s) + x) * 7;
    g.globalAlpha = .25 + .75 * Math.abs(Math.sin(J.t * 1.7 + s * 20));
    if (ladoOscuro(x, y)) { caja(px, py, 2, 2, "#c080ff"); caja(px + .5, py + 2, 1, 3, "#6a30a0"); } else caja(px, py, 1.2, 1.2, "#e8ff90");
    g.globalAlpha = 1;
  }
}

// agua del rio: corre casilla a casilla, solo lo que se ve
function dibujarRio(cam, camy) {
  const corre = Math.floor(J.t * 7) % 32;
  for (let y = Math.max(0, Math.floor(camy / T) * T); y < Math.min(MAPH, camy + VH + T); y += T)
    for (let x = Math.floor(cam / T) * T; x < cam + VW + T; x += T) {
      const c = celda(x + 8, y + 8);
      if (c !== "~") continue;
      const sy = (((y - corre) % 32) + 32) % 32, alto = Math.min(16, 32 - sy);
      g.drawImage(IMG.water, ((x % 32) + 32) % 32, sy, 16, alto, x, y, 16, alto);
      if (alto < 16) g.drawImage(IMG.water, ((x % 32) + 32) % 32, 0, 16, 16 - alto, x, y + alto, 16, 16 - alto);
      caja(x, y, 16, 16, ladoOscuro(x + 8, y + 8) ? "rgba(90,40,130,.3)" : "rgba(40,120,170,.2)");
      orillas(x, y);
    }
}
// el rio esta mas abajo que la tierra: barranco de tierra al norte, sombra a los lados y espuma al sur
function orillas(x, y) {
  const mojado = (dx, dy) => "~gr".includes(celda(x + 8 + dx, y + 8 + dy));
  if (!mojado(0, -T)) {
    caja(x, y, 16, 9, "#4a3422");
    for (let i = 0; i < 16; i += 5) { caja(x + i + (y / 16 % 2), y + 2, 3, 3, "#6e5436"); caja(x + i + 2, y + 6, 3, 2, "#35251a"); }
    caja(x, y, 16, 2, ladoOscuro(x, y) ? "#5a4466" : "#7d9a48"); caja(x, y + 9, 16, 3, "rgba(0,0,0,.45)"); caja(x, y + 12, 16, 3, "rgba(0,0,0,.2)");
  }
  for (const [dx, lx] of [[-T, 0], [T, 11]]) if (!mojado(dx, 0)) { caja(x + lx, y, 5, 16, "#4a3422"); caja(x + (lx ? 11 : 4), y, 1, 16, "#2a1c12"); caja(x + (lx ? 14 : 0), y, 2, 16, "#5c7040"); }
  if (!mojado(0, T)) { caja(x, y + 13, 16, 3, "#6a7a44"); caja(x + 1 + Math.sin(J.t * 2 + x) * 2, y + 11, 6, 1.5, "rgba(220,245,255,.6)"); }
}
// las mesetas donde no tienes a nadie arriba quedan en sombra
function sombraMesetas(cam, camy) {
  const altos = J.u.filter(u => u.team === yo.team && vivo(u) && nivelMira(u) > 1.5);
  for (let y = Math.max(0, Math.floor(camy / T) * T); y < Math.min(MAPH, camy + VH + T); y += T)
    for (let x = Math.floor(cam / T) * T; x < cam + VW + T; x += T)
      if (celda(x + 8, y + 8) === "^" && !altos.some(u => Math.hypot(u.x - x - 8, u.y - y - 8) < 90)) caja(x, y, 16, 16, "rgba(3,5,14,.45)");
}
