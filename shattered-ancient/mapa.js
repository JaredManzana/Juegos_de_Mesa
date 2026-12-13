// Shattered Ancient: el mapa como el de Dota (tres lineas, rio en diagonal, junglas, bases en alto), por donde se camina y como se dibuja
"use strict";

// ------------------------------------------------------------ rejilla de casillas de 16
// '#' muro o bosque, 'L' linea, '.' jungla, '^' meseta, '=' rampa, '~' rio, 'r' rio que cruza una linea, 'g' cueva de Goo
// 'A' alto de la base, 'E' escalinata para subir a el, 'c' acantilado (no se pasa)
const T = 16, GX0 = 0, GY0 = 0, COLS = MAPW / T, FILAS = MAPH / T;
const REJA = Array.from({ length: FILAS }, () => Array(COLS).fill("#"));

// todo es igual girando medio giro: se define solo lo del Azul (bajo el rio) y se copia al Rojo
const girar = p => [MAPW - p[0], MAPH - p[1]];
let forzarLado = null;
const ladoOscuro = (x, y) => forzarLado === null ? x > y : forzarLado;   // la mitad del Rojo (arriba a la derecha) es la tetrica

// el plano va calcado de una ilustracion de alturas del mapa de Dota: se escribe en sus puntos (62..962) y se pasa al nuestro
const P = ([x, y]) => [Math.round((x - 62) * 2.276), Math.round((y - 61) * 2.271)];
const forma = l => l.map(P);

// las tres lineas, desde el cristal Azul hasta el Rojo: 0 arriba, 1 medio, 2 abajo (abajo es el giro de arriba)
const CARRIL_ARRIBA = [[170, 1878], [212, 1372], [200, 1133], [228, 815], [269, 611], [264, 407], [360, 304], [542, 277], [747, 270], [1043, 289], [1339, 334], [1443, 330], [1650, 250], [1878, 170]];
const CARRILES = [CARRIL_ARRIBA, [[170, 1878], [560, 1500], [760, 1290], [1024, 1024], [1288, 758], [1488, 548], [1878, 170]], CARRIL_ARRIBA.map(girar).reverse()];
const NOMBRE_CARRIL = ["de arriba", "del medio", "de abajo"];
// torres de afuera hacia adentro (t1, t2, t3) y barricadas de cada linea, del bando Azul
const SITIOS = [
  { torres: [[228, 760], [202, 1090], [212, 1462]], cuartel: [[168, 1552], [256, 1552]] },
  { torres: [[945, 1102], [724, 1326], [500, 1556]], cuartel: [[424, 1572], [486, 1634]] },
  { torres: [[1420, 1772], [1000, 1766], [578, 1732]], cuartel: [[494, 1708], [496, 1804]] },
];
const SITIO_T4 = [[208, 1706], [304, 1746], [344, 1842]], SITIO_CRISTAL = [208, 1842], SITIO_FUENTE = [90, 1958];

// lo alto (se sube por escaleras) y el agua. Lo que no se escribe aqui sale solo al girar el mapa
const BASE_AZUL = forma([[40, 672], [235, 678], [265, 700], [312, 745], [328, 790], [328, 990], [40, 990]]);
const ALTOS = [
  [[290, 415], [322, 440], [352, 478], [342, 510], [345, 572], [350, 592], [318, 625], [270, 636], [236, 626], [210, 592], [212, 532], [236, 496], [262, 462], [260, 440]],   // isla de la izquierda
  [[558, 614], [592, 650], [622, 690], [650, 718], [684, 730], [685, 780], [660, 815], [612, 818], [590, 788], [560, 765], [528, 740], [498, 712], [488, 662], [512, 634]],   // isla de abajo
  [[40, 385], [108, 385], [114, 452], [126, 500], [122, 600], [122, 668], [40, 668]],          // franja de la izquierda
  [[40, 40], [192, 40], [195, 92], [166, 148], [128, 178], [40, 178]],                          // esquina de arriba
  [[990, 990], [850, 990], [855, 900], [866, 868], [900, 840], [990, 836]],                     // esquina de abajo
].map(forma);
const AGUA = [
  [[240, 340], [290, 318], [340, 312], [378, 340], [418, 378], [425, 420], [455, 440], [485, 495], [525, 530], [565, 540], [620, 570], [665, 600], [725, 598], [750, 618], [768, 650], [765, 682], [735, 702], [722, 732], [690, 742], [660, 727], [640, 707], [600, 682], [560, 622], [520, 587], [470, 557], [440, 522], [400, 492], [368, 482], [330, 452], [298, 422], [268, 382], [240, 378]],   // el rio
  [[508, 672], [470, 682], [450, 710], [460, 740], [462, 765], [495, 780], [510, 808], [558, 808], [560, 885], [600, 885], [598, 812], [575, 788], [545, 765], [515, 735], [500, 700]],   // brazo que rodea la isla de abajo
  [[345, 926], [380, 912], [430, 920], [490, 912], [540, 932], [562, 885], [600, 880], [640, 905], [680, 895], [760, 900], [800, 915], [852, 990], [345, 990]],   // agua del borde de abajo
  [[40, 340], [126, 340], [126, 380], [40, 380]],                                                // canal de la izquierda
].map(forma);
// el rio que cruza la linea del medio va mas angosto que en la ilustracion (para que las torres queden cerca)
const aLoLargo = (x, y) => Math.abs((x + y) / 2 - 1024) * Math.SQRT2;   // distancia al centro siguiendo el rio
const angostar = ([x, y]) => { const d = (y - x) / 2, k = .62 * Math.max(0, Math.min(1, (430 - aLoLargo(x, y)) / 200)); return d > 0 ? [Math.round(x + d * k), Math.round(y - d * k)] : [x, y]; };
const aOrilla = ([x, y]) => AGUA[0].some((p, i) => { const q = AGUA[0][(i + 1) % AGUA[0].length]; return segmento(x, y, p[0], p[1], q[0], q[1]) < 45; });
// donde hay escaleras, en el mismo orden que la ilustracion
const ESCALERAS = forma([
  [195, 100], [228, 103], [298, 118], [380, 122], [148, 162], [82, 178], [395, 178], [428, 178], [355, 213],
  [414, 270], [472, 296], [505, 340], [475, 397], [395, 362], [322, 288], [300, 330],
  [230, 357], [280, 397], [350, 463], [450, 455], [465, 545], [497, 520], [570, 550], [545, 597], [600, 668], [645, 596], [728, 578], [742, 623], [775, 662], [715, 722], [690, 767],
  [253, 485], [345, 528], [222, 610], [282, 632], [329, 610],
  [135, 357], [120, 425], [118, 490], [118, 588], [157, 663],
  [520, 636], [495, 704], [533, 743], [578, 773], [628, 820],
  [290, 718], [334, 843], [215, 683],
  [562, 857], [595, 857], [650, 915], [752, 915], [826, 942], [860, 866], [940, 833], [341, 490],
  [458, 695], [456, 728], [478, 772],
]).map(p => aOrilla(p) ? angostar(p) : p);
ESCALERAS.push([442, 752], [505, 895], [650, 956], [1398, 1502], [1253, 1442]);
// (en el centro la otra orilla se pasa de la diagonal, para que no quede una tira de tierra en medio del agua)
AGUA[0] = AGUA[0].map(([x, y], i) => i < 20 && x > 600 && aLoLargo(x, y) < 260 && y - x > -34 && y - x < 90 ? [x + (y - x + 34) / 2, y - (y - x + 34) / 2] : [x, y])
  .flatMap((p, i, l) => { const q = l[(i + 1) % l.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 40) || 1; return Array.from({ length: n }, (_, j) => [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); })
  .map(angostar);
// y mas bajadas al rio, repartidas por su orilla
{
  let falta = 40;
  for (let i = 0; i < AGUA[0].length; i++) {
    const [ax, ay] = AGUA[0][i], [bx, by] = AGUA[0][(i + 1) % AGUA[0].length], largo = Math.hypot(bx - ax, by - ay);
    for (let s = 0; s < largo; s += 8) if ((falta -= 8) <= 0) { const p = [ax + (bx - ax) * s / largo, ay + (by - ay) * s / largo]; if (p[1] > p[0]) { ESCALERAS.push(p); falta = 150; } }
  }
}
const enForma = (x, y, l) => { let si = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) si = !si; return si; };
// altura de cada casilla: 0 agua, 1 el suelo normal, 2 lo alto
const ALT = new Uint8Array(COLS * FILAS);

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
  // jungla de dentro
  [490, 945, "esqueletos", "serpientes"], [419, 1019, "golem", "crabR"], [862, 1424, "escorpion", "brutos"], [797, 1602, "bats", "esqueletos"],
  [1062, 1650, "serpientes", "aranas"], [1278, 1499, "aranas", "bats"], [1532, 1623, "crab", "slime"], [1618, 1461, "brutos", "escorpion"],
  // franja de la izquierda
  [95, 1073, "brutos", "escorpion"], [95, 1235, "slime", "crab"],
  // franja de abajo
  [743, 1915, "esqueletos", "bats"], [948, 1905, "aranas", "serpientes"], [1607, 1925, "slime", "crab"], [1877, 1900, "bats", "aranas"],
];
const CAMPOS = [];
for (const [x, y, azul, rojo] of SITIOS_CAMPO) { CAMPOS.push({ x, y, tipo: azul }, { x: MAPW - x, y: MAPH - y, tipo: rojo }); }
// como los dos fosos de Roshan: uno a cada lado del centro, pegados al rio
const CUEVA_ARRIBA = { x: 650, y: 750, tipo: "goo" }, CUEVA_ABAJO = { x: MAPW - 650, y: MAPH - 750, tipo: "goo" };
const CUEVAS = [CUEVA_ARRIBA, CUEVA_ABAJO], FOSO = 104, PARED = 134, POZA = 205;   // suelo, muro y agua alrededor
const aCueva = (x, y) => Math.min(...CUEVAS.map(k => Math.hypot(x - k.x, y - k.y)));
// sitios especiales del lado Azul (cada uno tiene su gemelo en el Rojo)
const SITIOS_COSA = { botin: [[100, 930]], vigia: [[640, 1330], [420, 640]], sabio: [[80, 1340]], loto: [[160, 580]], portal: [[1920, 1774]], tormento: [[1140, 1565]] };
// claros que se quieren sin arboles: [x, y, radio]
const CLAROS = [[520, 905, 125], [1046, 1196, 64], [128, 274, 70]];
// senderos (lado Azul, en puntos de la ilustracion): van de las lineas a las escaleras y a los campamentos
const curvar = l => l.flatMap(([x, y], i) => {
  if (!i) return [[x, y]];
  const [a, b] = l[i - 1], d = Math.hypot(x - a, y - b) || 1, k = Math.min(14, d * .09) * Math.sin(a * .037 + y * .051);
  return [[(a + x) / 2 - (y - b) / d * k, (b + y) / 2 + (x - a) / d * k], [x, y]];
});
const CAMINOS = [
  [[165, 470], [220, 480], [253, 485], [270, 540], [282, 632], [290, 680], [290, 718]], [[270, 540], [345, 528], [390, 570], [400, 610], [430, 600]], [[270, 540], [222, 610], [165, 620]],
  [[390, 600], [370, 650], [330, 690]], [[390, 600], [400, 530], [430, 485], [465, 545]], [[390, 600], [497, 520]], [[270, 540], [329, 610], [360, 660]],
  [[395, 650], [397, 720], [440, 760], [462, 790], [450, 850]], [[397, 720], [470, 700], [495, 704], [560, 715], [590, 720], [628, 820], [640, 850]],
  [[590, 720], [578, 773], [533, 743]], [[590, 720], [520, 636], [460, 640], [430, 600]], [[590, 720], [600, 668], [645, 596]], [[590, 720], [690, 767], [720, 800], [750, 790], [775, 757]], [[750, 790], [760, 850]],
  [[690, 767], [715, 722], [770, 690], [790, 740], [830, 800]], [[450, 850], [560, 857], [640, 850]], [[462, 850], [380, 800], [334, 790]],
  [[180, 330], [215, 370], [230, 357], [280, 397]], [[165, 290], [230, 270], [290, 270], [350, 250], [355, 213]], [[230, 270], [265, 310], [300, 330]], [[215, 370], [185, 400], [165, 420]],
  [[165, 420], [118, 425], [90, 440]], [[165, 590], [118, 588], [90, 560]], [[90, 440], [88, 490], [90, 560]],
  [[760, 850], [826, 842], [850, 900]], [[640, 850], [650, 915], [640, 940]], [[760, 850], [752, 915], [760, 940]],
].map(forma).map(curvar);

(function tallar() {
  const r = azar(29);
  const poner = (c, f, v) => { REJA[f][c] = v; REJA[FILAS - 1 - f][COLS - 1 - c] = v; };
  const centroDe = (c, f) => [c * T + 8, f * T + 8];
  const cadaCasilla = fn => { for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLS; c++) if (f >= c) fn(c, f, ...centroDe(c, f)); };
  const enBorde = (c, f) => c < 3 || f < 3 || c > COLS - 4 || f > FILAS - 4;
  const sitios = Object.values(SITIOS_COSA).flat();

  // grupos de arboles: ruido suave; donde pasa del umbral hay un arbol
  const malla = Array.from({ length: 34 * 34 }, r), nudo = (i, j) => malla[((j % 34 + 34) % 34) * 34 + (i % 34 + 34) % 34];
  const ruido = (x, y, p) => { const i = Math.floor(x / p), j = Math.floor(y / p), a = x / p - i, b = y / p - j, s = t => t * t * (3 - 2 * t);
    return (nudo(i, j) * (1 - s(a)) + nudo(i + 1, j) * s(a)) * (1 - s(b)) + (nudo(i, j + 1) * (1 - s(a)) + nudo(i + 1, j + 1) * s(a)) * s(b); };
  const enFoso = (x, y) => aCueva(x, y) < PARED;
  const escalera = (x, y) => ESCALERAS.some(e => Math.hypot(e[0] - x, e[1] - y) < 34);
  // 1. la altura de cada casilla
  cadaCasilla((c, f, x, y) => {
    const h = aCueva(x, y) < POZA || AGUA.some(l => enForma(x, y, l)) ? 0 : enForma(x, y, BASE_AZUL) || ALTOS.some(l => enForma(x, y, l)) ? 2 : 1;
    ALT[f * COLS + c] = ALT[(FILAS - 1 - f) * COLS + COLS - 1 - c] = h;
  });
  // 2. arboles en grupos, dejando libres lineas, senderos, escaleras y campamentos
  cadaCasilla((c, f, x, y) => {
    let v = ruido(x, y, 74) * .72 + ruido(x + 517, y + 311, 31) * .28 > .47 ? "#" : ".";
    const claro = sitios.some(k => Math.hypot(k[0] - x, k[1] - y) < 46) || CAMPOS.some(k => Math.hypot(k.x - x, k.y - y) < 56), sendero = CAMINOS.some(l => aPolilinea(x, y, l) < 21);
    const dl = aLinea(x, y);
    if (dl < 68) v = dl > 50 && r() < .2 ? "#" : ".";
    if (claro || sendero || CLAROS.some(k => Math.hypot(k[0] - x, k[1] - y) < k[2]) || ESCALERAS.some(e => Math.hypot(e[0] - x, e[1] - y) < 46)) v = ".";
    if (enBorde(c, f)) v = "#";
    const h = ALT[f * COLS + c];
    if (h === 0 && !enBorde(c, f)) v = "~";
    else if (v === "." && h === 2) v = enForma(x, y, BASE_AZUL) ? "A" : "^";
    if (enForma(x, y, BASE_AZUL) && c > 0 && f < FILAS - 1) v = "A";
    poner(c, f, v);
  });
  // 3. los fosos, con la boca hacia el centro (se miran los dos: cada uno tiene media cueva a cada lado de la diagonal)
  cadaCasilla((c, f, x, y) => {
    CUEVAS.forEach((k, i) => {
      const dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy), boca = (i ? -1 : 1) * (dx + dy) > 0 && Math.abs(dx - dy) < 76 * Math.SQRT2;
      if (d < FOSO) poner(c, f, "g"); else if (d < PARED && !boca) poner(c, f, "#");
    });
  });
  // 4. las lineas
  cadaCasilla((c, f, x, y) => { if (aLinea(x, y) < 36 && !enBorde(c, f)) poner(c, f, ALT[f * COLS + c] === 0 ? "r" : enForma(x, y, BASE_AZUL) ? "A" : "L"); });
  // 5. donde cambia la altura: acantilado, salvo en las escaleras (y en las lineas, que suben con su propia escalera)
  const bordes = [];
  cadaCasilla((c, f, x, y) => {
    const h = ALT[f * COLS + c], v = REJA[f][c];
    if (!h || enBorde(c, f) || v === "g" || enFoso(x, y)) return;
    if (![-1, 0, 1].some(j => [-1, 0, 1].some(i => (j || i) && REJA[f + j] && REJA[f + j][c + i] !== undefined && ALT[(f + j) * COLS + c + i] < h))) return;
    bordes.push([c, f, "LAr".includes(v) && aLinea(x, y) < 44 ? "E" : escalera(x, y) ? "=" : "c"]);
  });
  for (const [c, f, v] of bordes) poner(c, f, v);
})();
// que casillas cerradas son muro de piedra (lo demas cerrado son arboles)
const dePiedra = (x, y) => aCueva(x, y) < PARED + 6;
const enSendero = (x, y) => CAMINOS.some(l => aPolilinea(x, y, l) < 15 || aPolilinea(MAPW - x, MAPH - y, l) < 15);

const celda = (x, y) => {
  const c = Math.floor((x - GX0) / T), f = Math.floor((y - GY0) / T);
  return c < 0 || f < 0 || c >= COLS || f >= FILAS ? "#" : REJA[f][c];
};
// "X" son las construcciones de la base: tampoco se pisan
const muro = v => v === "#" || v === "X" || v === "c";
const libre = (x, y) => !muro(celda(x, y));
const transitable = (x, y) => libre(x, y) && libre(x, y - 5) && libre(x - 3, y) && libre(x + 3, y);
// el punto libre mas cercano desde el que se puede llegar andando a cualquier parte
function aSuelo(x, y) {
  const d = campoHasta(casillaDe(...SITIO_FUENTE)), sirve = (a, b) => transitable(a, b) && d[casillaDe(a, b)] >= 0;
  if (sirve(x, y)) return { x, y };
  for (let r = 6; r <= 260; r += 6) for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, p = x + Math.cos(a) * r, q = y + Math.sin(a) * r; if (sirve(p, q)) return { x: p, y: q }; }
  return { x, y };
}
const enJungla = (x, y) => "#.^=g".includes(celda(x, y)) && aLinea(x, y) > 90;

// alturas: el rio es bajo, las lineas y la jungla medias, las mesetas y las bases altas
const NIVEL = { "~": 0, g: 0, r: 0, "^": 2, c: 2, "=": 1, A: 2, E: 1, X: 2 };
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
const FUNDIDO = 170;   // ancho de la franja donde se mezclan los dos lados
const mezclaLado = (x, y) => Math.max(0, Math.min(1, .5 + (x - y) / Math.SQRT2 / (2 * FUNDIDO)));
// en cada pasada se salta lo que queda lejos del lado que se esta pintando
const sobra = (x, y) => forzarLado !== null && (forzarLado ? y - x : x - y) > FUNDIDO * 1.5 + 40;
function pintarMapa() {
  forzarLado = false; pintarLado(); const claro = fondo;
  forzarLado = true; pintarLado(); const sombrio = fondo;
  forzarLado = null;
  const k = sombrio.getContext("2d"), cx = MAPW / 2 - MX0, cy = MAPH / 2 - MY0, d = FUNDIDO / Math.SQRT2;
  const gr = k.createLinearGradient(cx - d, cy + d, cx + d, cy - d);
  gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,1)");
  k.save(); k.setTransform(1, 0, 0, 1, 0, 0);   // el lienzo venia movido
  k.globalCompositeOperation = "destination-in"; k.fillStyle = gr; k.fillRect(0, 0, MANCHO, MALTO); k.restore();
  const c = claro.getContext("2d");
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(sombrio, 0, 0); c.restore();
  fondo = claro;
}
function pintarLado() {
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
    if (agua(c) || sobra(x, y)) continue;                       // el agua se dibuja en movimiento
    if ("LrAEX".includes(c)) {                    // piedra: lineas y bases
      piso(x, y);
      if (oscuro) { rect(x, y, 16, 16, "rgba(48,14,42,.5)"); if (r() < .07) { rect(x + 3, y + 7, 9, 1, "#1a0a18"); rect(x + 8, y + 4, 1, 4, "#1a0a18"); } }
      if (c === "A" || c === "X") {
        rect(x, y, 16, 16, oscuro ? "rgba(150,40,60,.16)" : "rgba(255,222,140,.22)");
        if (aLinea(x + 8, y + 8) > 46) rect(x, y, 16, 16, oscuro ? "rgba(10,0,14,.28)" : "rgba(60,90,50,.2)");   // fuera de la calzada, mas apagado
      }
      if (c === "r") { rect(x, y, 16, 16, "rgba(40,130,150,.38)"); if (r() < .3) sello(m, IMG.wfeat, 13, 21, x + 8, y + 14, 14); }
      continue;
    }
    // todo lo demas es suelo de bosque
    de("bosque", r() < .07 ? 1 : r() < .2 ? 2 : 0, 0, x, y);
    if (c === "#") {
      if (dePiedra(x + 8, y + 8) && x >= 0 && y >= 0 && x < MAPW && y < MAPH) {
        de("wfeat", 4 + (r() * 3 | 0), 21, x, y);
        rect(x, y, 16, 16, "rgba(20,16,10,.25)");
        if (oscuro) rect(x, y, 16, 16, "rgba(60,10,50,.3)");
        if (en(x, y + 16) !== "#") rect(x, y + 12, 16, 4, "rgba(0,0,0,.5)");
        continue;
      }
      rect(x, y, 16, 16, oscuro ? "rgba(16,6,24,.42)" : "rgba(6,26,10,.34)");
      arboles.push([x + (r() * 2 - 1 | 0), y + (r() * 2 - 1 | 0), r(), r()]);
      continue;
    }
    // suelo que se pisa
    rect(x, y, 16, 16, oscuro ? "rgba(70,30,80,.14)" : "rgba(214,220,120,.09)");
    const tierra = enSendero(x + 8, y + 8);
    if (c === "^") rect(x, y, 16, 16, oscuro ? "rgba(170,90,190,.2)" : "rgba(255,230,140,.26)");
    if (c === "g") { rect(x, y, 16, 16, "rgba(20,24,30,.6)"); if (r() < .08) hueso(x + 2, y + 6); continue; }
    if (c === "=" || c === "c") continue;   // van aparte
    const v = r();
    if (tierra) continue;
    if (oscuro) {
      if (v < .012) calavera(x, y);
      else if (v < .022) hueso(x, y);
      else if (v < .1) de("wfeat", 4 + (r() * 2 | 0), 12, x, y);
    } else {
      if (v < .1) de("wfeat", 4 + (r() * 2 | 0), 12, x, y);
      else if (v < .115) de("wfeat", [2, 4, 6, 7, 11][r() * 5 | 0], 7, x, y);
    }
  }
  function hueso(x, y) { sello(m, tinte("wfeat", "rgba(60,20,62,.35)"), 13, 21, x + 5, y + 10); }
  function calavera(x, y) { sello(m, tinte("wfeat", "rgba(60,20,62,.25)"), 8, 16, x + 4, y + 11); }
  function lapida(x, y) { sello(m, tinte("wfeat", "rgba(60,20,62,.3)"), 8, 14, x + 5, y + 15); }
  function hongo(x, y) { sello(m, tinte("wfeat", "rgba(150,30,110,.45)"), 0, 16, x + 4, y + 12); }
  // arbol seco, retorcido: el bosque del lado tetrico
  function arbolSeco(x, y, a, b) { sello(m, tinte("arboles", "rgba(60,20,80,.55)"), b > .86 ? 12 : b > .4 ? 10 : 14, 3, x + 8, y + 15); }
  // lo alto se ve mas claro, tambien bajo los arboles
  for (let k = 0; k < ALT.length; k++) if (ALT[k] === 2 && REJA[k / COLS | 0][k % COLS] !== "A") { const x = (k % COLS) * 16, y = (k / COLS | 0) * 16; rect(x, y, 16, 16, ladoOscuro(x + 8, y + 8) ? "rgba(196,140,230,.16)" : "rgba(255,238,140,.2)"); }
  // senderos de tierra: un trazo suave por la jungla, del color de cada lado
  {
    const capa = lienzo(MANCHO, MALTO), t = capa.getContext("2d");
    t.translate(-MX0, -MY0); t.lineCap = t.lineJoin = "round";
    for (const lado of [0, 1]) for (const [ancho, color] of [[24, lado ? "#6a4248" : "#9a7a42"], [14, lado ? "#7c5056" : "#b08e50"]]) {
      t.lineWidth = ancho; t.strokeStyle = color; t.beginPath();
      for (const l of CAMINOS) l.map(p => lado ? girar(p) : p).forEach(([x, y], i) => t[i ? "lineTo" : "moveTo"](x, y));
      t.stroke();
    }
    for (let i = 0; i < 2600; i++) { const x = r() * MAPW, y = r() * MAPH; if (enSendero(x, y)) { t.fillStyle = r() < .5 ? "#6e5630" : "#c8a868"; t.fillRect(x | 0, y | 0, 2, 1); } }
    t.globalCompositeOperation = "destination-out";   // los senderos no pisan las lineas, el rio ni la piedra
    for (let y = 0; y < MAPH; y += 16) for (let x = 0; x < MAPW; x += 16) if (!".#^".includes(en(x, y))) t.fillRect(x, y, 16, 16);
    m.globalAlpha = .55; m.drawImage(capa, MX0, MY0); m.globalAlpha = 1;
  }
  // un arbol por casilla cerrada, de atras hacia delante: se ven sueltos, cada uno con su tronco
  arboles.sort((a, b) => a[1] - b[1]);
  for (const [x, y, a, b] of arboles) {
    if (sobra(x, y)) continue;
    oscuro = ladoOscuro(x + 8, y + 8);
    bola(x + 8, y + 14, 6, 2.5, "rgba(0,0,0,.45)");
    if (oscuro) {
      if (a < .45) arbolSeco(x, y, a, b);
      else if (a < .8) de("arboles", 1 + (b * 8 | 0), 3, x, y);
      else de("wfeat", 15, 0, x, y);
    }
    else if (a < .5) de("arboles", 1 + (b * 8 | 0), 3, x, y);       // pinos y robles
    else if (a < .8) de("wfeat", 15, b < .5 ? 0 : 2, x, y);         // copas redondas
    else de("wfeat", 15, 1, x, y);                                   // abetos
    if (x < 0 || y < 0 || x >= MAPW || y >= MAPH) rect(x, y, 16, 16, "rgba(3,6,8,.45)");
  }
  // acantilados (roca de Pixel Dungeon) y escaleras de piedra
  {
    const casilla = (x, y) => en(x, y), alto = (c, f) => ALT[Math.max(0, Math.min(FILAS - 1, f)) * COLS + Math.max(0, Math.min(COLS - 1, c))];
    const roca = { 0: IMG.over, 1: tinte("over", "rgba(60,26,70,.5)") };
    const trozo = (im, c, f, sx, sy, w, h, x, y) => m.drawImage(im, c * 16 + sx, f * 16 + sy, w, h, x, y, w, h);
    const sombra = (x, y, w, h, a) => { if (!"c=E".includes(casilla(x, y))) rect(x, y, w, h, "rgba(0,0,0," + a + ")"); };
    const escaleras = [];
    for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLS; c++) {
      const x = c * 16, y = f * 16, v = casilla(x, y);
      if (v === "=" || v === "E") { escaleras.push([c, f]); continue; }
      if (v !== "c") continue;
      const h = alto(c, f), im = roca[ladoOscuro(x + 8, y + 8) ? 1 : 0], bajo = (dc, df) => alto(c + dc, f + df) < h;
      const S = bajo(0, 1), N = bajo(0, -1), E = bajo(1, 0), O = bajo(-1, 0);
      const claro = ladoOscuro(x + 8, y + 8) ? "#a890bc" : "#e6d498", cara = (c * 7 + f) % 4;
      const i0 = O ? 8 : 0, i1 = E ? 8 : 16;                 // el filo claro dobla en las esquinas, sin cruzarse
      if (S) {                                   // la pared que mira hacia abajo: se ve entera
        trozo(im, cara, 75, 0, 0, 16, 16, x, y);
        rect(x, y + 13, 16, 3, "rgba(0,0,0,.4)"); rect(x, y, 16, 1, "#24160c"); rect(x + i0, y + 1, i1 - i0, 3, claro);
        sombra(x, y + 16, 16, 9, .3); sombra(x, y + 16, 16, 4, .3);
      }
      if (N) { if (!S) trozo(im, cara, 75, 0, 6, 16, 10, x, y); rect(x, y, 16, 1, "#140c08"); rect(x + i0, y + (S ? 4 : 9), i1 - i0, 2, claro); sombra(x, y - 7, 16, 7, .22); sombra(x, y - 3, 16, 3, .28); }
      if (E) { if (!S) trozo(im, cara, 75, 0, 0, 10, 16, x + 6, y); rect(x + 6, y + (S ? 1 : N ? 9 : 0), 2, 16 - (S ? 1 : N ? 9 : 0), claro); rect(x + 12, y, 4, 16, "rgba(0,0,0,.3)"); rect(x + 15, y, 1, 16, "#140c08"); sombra(x + 16, y, 8, 16, .22); sombra(x + 16, y, 4, 16, .28); }
      if (O) { if (!S) trozo(im, cara, 75, 6, 0, 10, 16, x, y); rect(x + 8, y + (S ? 1 : N ? 9 : 0), 2, 16 - (S ? 1 : N ? 9 : 0), claro); rect(x, y, 4, 16, "rgba(0,0,0,.3)"); rect(x, y, 1, 16, "#140c08"); sombra(x - 8, y, 8, 16, .22); sombra(x - 4, y, 4, 16, .28); }
      if (!S && !N && !E && !O) for (const [dc, df] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (bajo(dc, df)) {   // esquina
        const ex = x + (dc > 0 ? 6 : 0), ey = y + (df > 0 ? 6 : 0);
        trozo(im, cara, 75, 3, 3, 10, 10, ex, ey); rect(ex + (dc > 0 ? 0 : 8), ey, 2, 10, claro); rect(ex, ey + (df > 0 ? 0 : 8), 10, 2, claro);
      }
    }
    // cada escalera (casillas juntas) se dibuja entera, con una sola direccion
    const faltan = new Set(escaleras.map(([c, f]) => f * COLS + c));
    while (faltan.size) {
      const grupo = [faltan.values().next().value]; faltan.delete(grupo[0]);
      for (const k of grupo) for (const n of [k - 1, k + 1, k - COLS, k + COLS, k - COLS - 1, k - COLS + 1, k + COLS - 1, k + COLS + 1]) if (faltan.delete(n)) grupo.push(n);
      let gx = 0, gy = 0;
      for (const k of grupo) { const c = k % COLS, f = k / COLS | 0; for (let i = -1; i <= 1; i++) for (let j = 1; j <= 2; j++) { gy += alto(c + i, f + j) - alto(c + i, f - j); gx += alto(c + j, f + i) - alto(c - j, f + i); } }
      // hacia donde queda lo alto, en ocho direcciones
      const d = Math.hypot(gx, gy), ang = d ? Math.round(Math.atan2(gy, gx) / (Math.PI / 4)) * (Math.PI / 4) : -Math.PI / 2;
      const [c0, f0] = [grupo[0] % COLS, grupo[0] / COLS | 0];
      pintarEscalera(m, grupo.map(k => [k % COLS, k / COLS | 0]), Math.cos(ang), Math.sin(ang), ladoOscuro(c0 * 16 + 8, f0 * 16 + 8));
    }
  }
  // antorchas: a lo largo de las lineas, en las bases y en las cuevas (verdes o moradas en el lado tetrico)
  antorchas = [];
  for (let c = 0; c < 3; c++) for (let s = 300; s < largoCarril[c] - 250; s += 230) {
    const p = puntoCarril(c, s), q = puntoCarril(c, s + 4), d = Math.hypot(q.x - p.x, q.y - p.y) || 1, x = p.x - (q.y - p.y) / d * 46, y = p.y + (q.x - p.x) / d * 46;
    if (!"~r".includes(celda(x, y))) antorchas.push([x, y]);
  }
  for (const k of [CUEVA_ABAJO, CUEVA_ARRIBA]) antorchas.push([k.x - 74, k.y - 66], [k.x + 72, k.y + 62]);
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
      const t = mezclaLado(x + 8, y + 8); if (t > 0) caja(x, y, 16, 16, "rgba(90,40,130," + .3 * t + ")"); if (t < 1) caja(x, y, 16, 16, "rgba(40,120,170," + .2 * (1 - t) + ")");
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
