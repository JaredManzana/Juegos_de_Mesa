// Shattered Ancient: el mapa (linea, rio, junglas, alturas), por donde se camina y como se dibuja
"use strict";

// ------------------------------------------------------------ rejilla de casillas de 16
// '#' muro o maleza, 'L' linea, '.' jungla, '^' meseta, '=' rampa, '~' rio, 'g' foso de Goo, 'r' rio que cruza la linea
// 'A' alto de la base (con las barricadas), 'E' escalinata para subir a el
const T = 16, GX0 = -96, GY0 = -240, COLS = (MAPW + 192) / T, FILAS = 44;
const REJA = Array.from({ length: FILAS }, () => Array(COLS).fill("#"));
// se talla solo un cuarto (arriba a la izquierda, casillas desde x = 0): se refleja a la derecha y hacia abajo
const MITAD = COLS / 2 - 6;   // casillas desde x = 0 hasta el medio
function poner(c, f, v, abajo = true) {
  if (c < 0 || c >= MITAD || f < 0 || f > 23) return;
  const k = c + 6;
  for (const fila of abajo ? [f, FILAS - 1 - f] : [f]) REJA[fila][k] = REJA[fila][COLS - 1 - k] = v;
}
const bloque = (c0, c1, f0, f1, v, abajo) => { for (let f = f0; f <= f1; f++) for (let c = c0; c <= c1; c++) poner(c, f, v, abajo); };
// sendero de 2 casillas de ancho que pasa por los puntos, aunque sea en diagonal
function sendero(...p) {
  for (let i = 1; i < p.length; i++) {
    const [c0, f0] = p[i - 1], [c1, f1] = p[i], n = Math.max(Math.abs(c1 - c0), Math.abs(f1 - f0)) * 2;
    for (let j = 0; j <= n; j++) { const c = Math.round(c0 + (c1 - c0) * j / n), f = Math.round(f0 + (f1 - f0) * j / n); bloque(c, c + 1, f, f + 1, "."); }
  }
}
// claro redondeado
function claro(c, f, rx, ry) { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((i / (rx + .4)) ** 2 + (j / (ry + .4)) ** 2 <= 1) poner(c + i, f + j, "."); }
// isla elevada: barranco alrededor y una sola rampa hacia abajo
function meseta(c0, c1, f0, f1, rampa) {
  bloque(c0 - 1, c1 + 1, f0 - 1, f1 + 1, "#");
  bloque(c0, c1, f0, f1, "^");
  poner(c0, f0, "#"); poner(c1, f0, "#");          // esquinas recortadas
  bloque(rampa, rampa + 1, f1 + 1, f1 + 1, "=");
  bloque(rampa, rampa + 1, f1 + 2, f1 + 2, ".");
}
bloque(-6, -1, 20, 23, "L");
for (let c = -6; c < 0; c++) for (let f = 20; f <= 23; f++) REJA[f][c + 6] = REJA[f][COLS - 7 - c] = "L";   // cuartos de las fuentes

// la jungla: siete campamentos por cuarto, repartidos desde la base hasta el rio
sendero([15, 19], [15, 13], [20, 10], [24, 11], [32, 12], [39, 10], [47, 12], [54, 10], [64, 10]);   // el camino grande
sendero([24, 11], [24, 6], [30, 3], [38, 3], [46, 3], [54, 4], [58, 7], [54, 10]);                  // la vuelta de arriba
sendero([39, 10], [38, 3]); sendero([28, 18], [28, 16], [32, 12]); sendero([39, 19], [39, 10]); sendero([50, 19], [50, 16], [47, 12]); sendero([61, 19], [61, 15], [64, 10]);
sendero([28, 16], [39, 15], [50, 16]); sendero([50, 16], [56, 13], [54, 10]);
for (const [c, f, rx, ry] of [[15, 13, 3, 2], [28, 16, 3, 2], [24, 6, 3, 2], [39, 10, 3, 2], [38, 3, 3, 2], [50, 16, 3, 2], [55, 5, 3, 2]]) claro(c, f, rx, ry);
meseta(30, 34, 6, 7, 31); sendero([31, 10], [31, 12]);
meseta(20, 23, 15, 16, 21); sendero([17, 18], [23, 18]);
meseta(44, 48, 7, 8, 45); sendero([45, 11], [45, 13]);
bloque(MITAD - 8, MITAD - 1, 10, 11, ".");
// entre la jungla y la linea ya no hay muro: campo abierto con arboles sueltos y algun pared
bloque(18, 66, 18, 19, ".");
for (const [c, f] of [[19, 19], [23, 19], [24, 19], [32, 18], [33, 18], [36, 19], [43, 18], [46, 19], [47, 19], [54, 18], [58, 19], [59, 19], [63, 18]]) bloque(c, c, f, f, "#");
const PAREDES = new Set();   // tramos de pared de piedra (lo demas que no se pasa son arboles)
for (const [c0, c1, f] of [[34, 35, 17], [44, 45, 17], [56, 57, 18]]) for (let c = c0; c <= c1; c++) { poner(c, f, "#"); for (const fila of [f, FILAS - 1 - f]) PAREDES.add(fila * COLS + c + 6).add(fila * COLS + COLS - 7 - c); }
bloque(67, 69, 1, 19, "~"); bloque(66, 66, 8, 14, "~"); bloque(65, 65, 10, 11, "~");   // el rio, con orillas irregulares
bloque(67, 69, 20, 23, "r");
bloque(0, MITAD - 1, 20, 23, "L");                                                   // la linea
bloque(-6, 17, 20, 23, "A"); bloque(18, 19, 20, 23, "E");                          // la base esta en alto
bloque(63, 69, 1, 7, "g", false); bloque(64, 69, 8, 8, "g", false);                  // el foso de Goo, arriba en el rio

const celda = (x, y) => {
  const c = Math.floor((x - GX0) / T), f = Math.floor((y - GY0) / T);
  return c < 0 || f < 0 || c >= COLS || f >= FILAS ? "#" : REJA[f][c];
};
const libre = (x, y) => celda(x, y) !== "#";
const transitable = (x, y) => libre(x, y) && libre(x, y - 5) && libre(x - 3, y) && libre(x + 3, y);
const enJungla = (x, y) => y < 80 || y > 144;

// alturas: el rio es bajo, la linea y la jungla medias, las mesetas altas
const NIVEL = { "~": 0, g: 0, r: 0, "^": 2, "=": 1, A: 2, E: 1 };
const nivelDe = u => { const c = NIVEL[celda(u.x, u.y)]; return c === undefined ? 1 : c; };
const nivelMira = u => "=E".includes(celda(u.x, u.y)) ? 2 : nivelDe(u);

// campamentos de monstruos (espejo izquierda/derecha y arriba/abajo, con bichos distintos arriba y abajo) y la guarida de Goo
const CAMPOS = [];
for (const [c, f, arriba, abajo] of [[15, 13, "slime", "serpientes"], [28, 16, "crab", "slime"], [24, 6, "esqueletos", "aranas"], [39, 10, "bats", "escorpion"], [38, 3, "brutos", "crabR"], [50, 16, "serpientes", "bats"], [55, 5, "golem", "brutos"]]) {
  const x = c * T + 8, y = GY0 + f * T + 10;
  for (const [cx, cy, tipo] of [[x, y, arriba], [MAPW - x, y, arriba], [x, 228 - y, abajo], [MAPW - x, 228 - y, abajo]]) CAMPOS.push({ x: cx, y: cy, tipo });
}
const GUARIDA = { x: MAPW / 2, y: GY0 + 68, tipo: "goo" };

// ------------------------------------------------------------ caminos
function recta(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 5);
  for (let i = 1; i <= n; i++) if (!transitable(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  return true;
}
const abierta = k => REJA[k / COLS | 0][k % COLS] !== "#";
const rutas = new Map();
// distancia en pasos desde cada casilla hasta la de destino (se guarda para no repetirlo)
function campoHasta(meta) {
  let d = rutas.get(meta);
  if (d) return d;
  if (rutas.size > 300) rutas.clear();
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
  if (REJA[f][c] !== "#") return f * COLS + c;
  for (let r = 1; r < 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++)
    if (REJA[f + j] && REJA[f + j][c + i] && REJA[f + j][c + i] !== "#") return (f + j) * COLS + c + i;
  return f * COLS + c;
}
// siguiente punto al que caminar para llegar a (x, y) rodeando muros
function siguientePunto(u, x, y) {
  if (recta(u.x, u.y, x, y)) return { x, y };
  const d = campoHasta(casillaDe(x, y));
  let k = casillaDe(u.x, u.y), punto = null;
  for (let paso = 0; paso < 5 && d[k] > 0; paso++) {
    const c = k % COLS;
    let mejor = k;
    for (const [n, ok] of [[k - 1, c > 0], [k + 1, c < COLS - 1], [k - COLS, k >= COLS], [k + COLS, k < COLS * (FILAS - 1)]])
      if (ok && d[n] >= 0 && d[n] < d[mejor]) mejor = n;
    k = mejor;
    const p = centro(k);
    if (!punto || recta(u.x, u.y, p.x, p.y)) punto = p; else break;
  }
  return punto || { x, y };
}

// ------------------------------------------------------------ dibujo (se pinta una vez)
let fondo, antorchas;
const MX0 = -480, MY0 = GY0 - 160, MANCHO = MAPW + 960, MALTO = FILAS * T + 320;
function azar(semilla) { return () => (semilla = (semilla * 16807) % 2147483647) / 2147483647; }
function pintarMapa() {
  fondo = lienzo(MANCHO, MALTO);
  const m = fondo.getContext("2d"), r = azar(11);
  m.imageSmoothingEnabled = false;
  m.translate(-MX0, -MY0);
  const de = (im, c, f, x, y, w = 16, h = 16) => m.drawImage(IMG[im], c * 16, f * 16, 16, 16, x, y, w, h);
  const loseta = (cx, cy, x, y) => m.drawImage(IMG.tiles, cx, cy, 16, 16, x, y, 16, 16);
  const rect = (x, y, w, h, c) => { m.fillStyle = c; m.fillRect(x, y, w, h); };
  const piso = (x, y) => { const v = r(); loseta(v < .09 ? 16 : v < .16 ? 32 : 0, 0, x, y); };
  const bola = (x, y, rx, ry, c) => { m.fillStyle = c; m.beginPath(); m.ellipse(x, y, rx, ry, 0, 0, 7); m.fill(); };
  const en = (x, y) => celda(x + 8, y + 8), arboles = [];
  const LADOS = [[-16, 0], [16, 0], [0, -16], [0, 16]], agua = c => c === "~" || c === "g";
  const linea = (x, y) => y >= 80 && y < 144;
  const esPared = (x, y) => PAREDES.has(Math.floor((y + 8 - GY0) / T) * COLS + Math.floor((x + 8 - GX0) / T));
  const alto = v => v === "^" || v === "A";

  for (let y = GY0 - 160; y < MY0 + MALTO; y += 16) for (let x = GX0 - 384; x < MX0 + MANCHO; x += 16) {
    const c = en(x, y);
    if (agua(c)) continue;                       // el agua se dibuja en movimiento
    if ("LrAE".includes(c)) {                    // la linea sigue siendo de piedra
      piso(x, y);
      if (c === "A") rect(x, y, 16, 16, "rgba(255,222,140,.25)");       // mas clara: esta en alto
      if (c === "E") {                                                  // escalinata: peldanos que bajan hacia la linea
        const izq = x < MAPW / 2, primero = en(x + (izq ? -16 : 16), y) === "A";
        for (let i = 0; i < 16; i += 4) {
          const n = (primero ? 0 : 4) + (izq ? i / 4 : 3 - i / 4), borde = izq ? x + i + 3 : x + i;
          rect(x + i, y, 4, 16, "rgba(255,222,140," + (.24 - n * .028) + ")");
          rect(borde, y, 1, 16, "rgba(255,250,220,.55)"); rect(borde + (izq ? 1 : -1.5), y, 1.5, 16, "rgba(0,0,0,.55)");
        }
        if (y === 80) rect(x, y, 16, 3, "#c8c2a0"); if (y === 128) rect(x, y + 13, 16, 3, "#c8c2a0");
      }
      if (c === "r") { rect(x, y, 16, 16, "rgba(40,130,150,.38)"); if (r() < .3) rect(x + 3, y + 5, 9, 6, "#777a70"); }
      continue;
    }
    // todo lo demas es pasto
    de("bosque", r() < .07 ? 1 : r() < .2 ? 2 : 0, 0, x, y);
    if (c === "#") {
      if (esPared(x, y)) {                       // pared de piedra
        loseta(16 * (r() * 4 | 0), 80, x, y); rect(x, y, 16, 2, "rgba(255,255,230,.35)"); rect(x, y + 12, 16, 4, "rgba(0,0,0,.55)");
        continue;
      }
      const arriba = en(x, y - 16), junto = LADOS.some(([dx, dy]) => alto(en(x + dx, y + dy)));
      if (junto) {                               // barranco de piedra
        const abajo = alto(arriba);
        de("wfeat", 4 + (r() * 3 | 0), 21, x, y);
        rect(x, y, 16, 16, abajo ? "rgba(20,16,10,.3)" : "rgba(20,16,10,.5)");
        if (abajo) { rect(x, y, 16, 2, "#d8d2b0"); rect(x, y + 11, 16, 5, "rgba(0,0,0,.6)"); }
        continue;
      }
      if (alto(en(x, y - 32)) && alto(en(x, y - 16)) === false) rect(x, y, 16, 8, "rgba(0,0,0,.45)");   // sombra al pie del barranco
      rect(x, y, 16, 16, "rgba(5,22,8,.62)");
      arboles.push([x + (r() * 6 - 3), y + (r() * 6 - 3), r(), r()]);
      if (r() < .45) arboles.push([x + 8 + (r() * 6 - 3), y + 7 + (r() * 4 - 2), r(), r()]);
      continue;
    }
    // suelo que se pisa: claro, con manchas de tierra, matas y flores
    rect(x, y, 16, 16, "rgba(214,220,120,.09)");
    if (r() < .5) bola(x + 8 + r() * 6 - 3, y + 8 + r() * 6 - 3, 6 + r() * 5, 4 + r() * 3, "rgba(150,112,62,.34)");
    if (c === "^") rect(x, y, 16, 16, "rgba(255,230,140,.26)");
    if (c === "=") { for (let i = 0; i < 16; i += 4) { rect(x, y + i, 16, 3, "#a08a5c"); rect(x, y + i + 3, 16, 1, "#4a3c24"); } rect(x, y, 2, 16, "#6a5836"); rect(x + 14, y, 2, 16, "#6a5836"); continue; }
    const v = r();
    if (v < .2) de("wfeat", 4 + (r() * 2 | 0), 12, x, y);
    else if (v < .24) de("wfeat", 13 + (r() * 2 | 0), 21, x, y);
    else if (v < .27) de("wfeat", [2, 4, 6, 7, 11][r() * 5 | 0], 7, x, y, 11, 11);
    if (en(x, y - 16) === "#") rect(x, y, 16, 5, "rgba(0,18,4,.34)");
  }
  // arboles y matorrales, de atras hacia delante para que se tapen bien
  arboles.sort((a, b) => a[1] - b[1]);
  for (const [x, y, a, b] of arboles) {
    const dentro = x > GX0 - 20 && x < GX0 + COLS * T + 4 && y > GY0 - 20 && y < GY0 + FILAS * T + 4;
    bola(x + 8, y + 13, 8, 4, "rgba(0,0,0,.4)");
    if (a < .42) de("arboles", 1 + (b * 8 | 0), 3, x - 2, y - 7, 20, 22);       // pinos y robles
    else if (a < .72) de("wfeat", 15, b < .55 ? 0 : 2, x - 2, y - 7, 20, 22);
    else if (a < .86) de("arboles", 3 + (b * 4 | 0), 4, x - 2, y - 5, 20, 20);  // espesura
    else if (a < .91) de("wfeat", 15, 21, x, y, 18, 17);                          // arbusto
    else if (a < .95) de("wfeat", 0, 7, x, y, 17, 17);                            // bayas
    else if (a < .97) de("wfeat", 7 + (b * 2 | 0), 21, x, y);                     // tocon
    else if (a < .985) de("wfeat", 11 + (b * 2 | 0), 21, x, y);                   // ramas caidas
    else de("wfeat", 15, 3, x, y);                                                // roca
    if (!dentro) rect(x - 2, y - 7, 20, 22, "rgba(3,8,6,.45)");
  }
  // bordes de las mesetas y del alto de la base
  for (let y = GY0; y < GY0 + FILAS * T; y += 16) for (let x = GX0; x < GX0 + COLS * T; x += 16) {
    const c = en(x, y);
    if (alto(c)) for (const [dx, dy] of LADOS) { const v = en(x + dx, y + dy); if (!alto(v) && v !== "=" && v !== "E") rect(x + (dx > 0 ? 14 : 0), y + (dy > 0 ? 14 : 0), dx ? 2 : 16, dy ? 2 : 16, "#d8d2a8"); }
  }
  // adornos de la linea
  for (const x of [232, 520, 1040, MAPW - 520, MAPW - 232]) loseta(160, 64, x, 80);
  for (const x of [150, MAPW - 150]) loseta(160, 64, x, 130);
  for (const x of [120, 500, 900, MAPW - 500, MAPW - 120]) loseta(32, 64, x, 128);
  for (const x of [296, 700, MAPW - 700, MAPW - 296]) loseta(32, 64, x, 80);
  antorchas = [[60, 160], [MAPW - 60, 160], [-78, 70], [-24, 70], [MAPW + 22, 70], [MAPW + 76, 70], [GUARIDA.x - 52, GUARIDA.y - 40], [GUARIDA.x + 50, GUARIDA.y - 40]];
  for (const x of [150, 300, 520, 700, 940]) antorchas.push([x, 68], [MAPW - x, 68]);
}
// luciernagas que flotan en la jungla
function luciernagas(cam, camy) {
  for (let x = Math.floor(cam / 61) * 61; x < cam + VW; x += 61) for (let y = Math.floor(camy / 53) * 53; y < camy + VH; y += 53) {
    if (y > 50 && y < 170) continue;
    const s = Math.abs((x * 7 + y * 13) % 97) / 97, px = x + s * 40 + Math.sin(J.t * (.6 + s) + s * 9) * 9, py = y + s * 30 + Math.cos(J.t * (.5 + s) + x) * 7;
    g.globalAlpha = .25 + .75 * Math.abs(Math.sin(J.t * 1.7 + s * 20)); caja(px, py, 1.2, 1.2, "#e8ff90"); g.globalAlpha = 1;
  }
}

// agua del rio: corre casilla a casilla, solo lo que se ve
function dibujarRio(cam, camy) {
  const corre = Math.floor(J.t * 7) % 32;
  for (let y = Math.max(GY0, GY0 + Math.floor((camy - GY0) / T) * T); y < Math.min(GY0 + FILAS * T, camy + VH + T); y += T)
    for (let x = GX0 + Math.floor((cam - GX0) / T) * T; x < cam + VW + T; x += T) {
      const c = celda(x + 8, y + 8);
      if (c !== "~" && c !== "g") continue;
      const sy = (((y - corre) % 32) + 32) % 32, alto = Math.min(16, 32 - sy);
      g.drawImage(IMG.water, ((x % 32) + 32) % 32, sy, 16, alto, x, y, 16, alto);
      if (alto < 16) g.drawImage(IMG.water, ((x % 32) + 32) % 32, 0, 16, 16 - alto, x, y + alto, 16, 16 - alto);
      caja(x, y, 16, 16, c === "g" ? "rgba(90,200,60,.22)" : "rgba(40,120,170,.2)");
      orillas(x, y);
    }
  // donde el rio cruza la linea: escalon de bajada a cada lado
  for (let y = 80; y < 144; y += T) for (const [x, d] of [[MAPW / 2 - 40, 1], [MAPW / 2 + 40, -1]]) {
    const bx = GX0 + Math.floor((x - GX0) / T) * T + (d > 0 ? 0 : T);
    for (let i = 0; i < 3; i++) caja(bx + d * i * 3 - (d > 0 ? 0 : 3), y, 3, T, "rgba(10,20,25," + (.45 - i * .13) + ")");
    caja(bx - 1, y, 2, T, "#b8b4a0");
  }
}
// el rio esta mas abajo que la tierra: barranco de tierra al norte, sombra a los lados y espuma al sur
function orillas(x, y) {
  const mojado = (dx, dy) => "~gr".includes(celda(x + 8 + dx, y + 8 + dy));
  if (!mojado(0, -T)) {
    caja(x, y, 16, 9, "#4a3422");
    for (let i = 0; i < 16; i += 5) { caja(x + i + (y / 16 % 2), y + 2, 3, 3, "#6e5436"); caja(x + i + 2, y + 6, 3, 2, "#35251a"); }
    caja(x, y, 16, 2, "#7d9a48"); caja(x, y + 9, 16, 3, "rgba(0,0,0,.45)"); caja(x, y + 12, 16, 3, "rgba(0,0,0,.2)");
  }
  for (const [dx, lx] of [[-T, 0], [T, 11]]) if (!mojado(dx, 0)) { caja(x + lx, y, 5, 16, "#4a3422"); caja(x + (lx ? 11 : 4), y, 1, 16, "#2a1c12"); caja(x + (lx ? 14 : 0), y, 2, 16, "#7d9a48"); caja(x + (lx ? 8 : 5), y, 3, 16, "rgba(0,0,0,.3)"); }
  if (!mojado(0, T)) { caja(x, y + 13, 16, 3, "#6a7a44"); caja(x + 1 + Math.sin(J.t * 2 + x) * 2, y + 11, 6, 1.5, "rgba(220,245,255,.6)"); }
}
// las mesetas donde no tienes a nadie arriba quedan en sombra
function sombraMesetas(cam, camy) {
  const altos = J.u.filter(u => u.team === yo.team && vivo(u) && nivelMira(u) > 1.5);
  for (let y = Math.max(GY0, GY0 + Math.floor((camy - GY0) / T) * T); y < Math.min(GY0 + FILAS * T, camy + VH + T); y += T)
    for (let x = GX0 + Math.floor((cam - GX0) / T) * T; x < cam + VW + T; x += T)
      if (celda(x + 8, y + 8) === "^" && !altos.some(u => Math.hypot(u.x - x - 8, u.y - y - 8) < 90)) caja(x, y, 16, 16, "rgba(3,5,14,.45)");
}
