// Shattered Ancient: el mapa (linea, rio, junglas, alturas), por donde se camina y como se dibuja
"use strict";

// ------------------------------------------------------------ rejilla de casillas de 16
// '#' muro o maleza, 'L' linea, '.' jungla, '^' meseta, '=' rampa, '~' rio, 'g' foso de Goo, 'r' rio que cruza la linea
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

// la jungla
sendero([18, 19], [18, 15], [22, 12], [28, 12], [31, 9], [41, 9], [44, 12], [50, 12], [55, 9], [62, 9], [66, 9]);   // el camino grande
sendero([22, 12], [19, 8], [21, 4], [26, 2], [41, 2], [42, 4], [42, 9]);          // la vuelta de arriba
sendero([41, 2], [50, 2], [55, 4], [58, 6], [58, 9]);
sendero([30, 19], [30, 16], [28, 12]); sendero([48, 19], [48, 15], [50, 12]); sendero([62, 19], [62, 14], [62, 9]);   // entradas desde la linea
sendero([30, 16], [40, 16], [48, 15]); sendero([50, 12], [55, 16], [62, 14]);     // el camino de abajo
sendero([22, 12], [26, 7]); sendero([44, 12], [47, 7], [42, 4]); sendero([18, 15], [12, 14]);
claro(38, 16, 3, 1); claro(55, 16, 3, 2); claro(26, 6, 3, 2); claro(47, 7, 3, 2); claro(31, 3, 3, 2); claro(57, 3, 3, 2); claro(12, 13, 3, 2); claro(21, 9, 2, 1);
meseta(33, 38, 5, 6, 35);
meseta(21, 26, 15, 16, 23); sendero([19, 18], [25, 18]);
meseta(52, 57, 6, 7, 54);
bloque(0, MITAD - 1, 20, 23, "L");                                                   // la linea
bloque(67, 69, 1, 19, "~"); bloque(66, 66, 8, 14, "~"); bloque(65, 65, 10, 11, "~");   // el rio, con orillas irregulares
bloque(67, 69, 20, 23, "r");
bloque(63, 69, 1, 7, "g", false); bloque(64, 69, 8, 8, "g", false);                  // el foso de Goo, arriba en el rio

const celda = (x, y) => {
  const c = Math.floor((x - GX0) / T), f = Math.floor((y - GY0) / T);
  return c < 0 || f < 0 || c >= COLS || f >= FILAS ? "#" : REJA[f][c];
};
const libre = (x, y) => celda(x, y) !== "#";
const transitable = (x, y) => libre(x, y) && libre(x, y - 5) && libre(x - 3, y) && libre(x + 3, y);
const enJungla = (x, y) => y < 80 || y > 144;

// alturas: el rio es bajo, la linea y la jungla medias, las mesetas altas
const NIVEL = { "~": 0, g: 0, "^": 2, "=": 1 };
const nivelDe = u => { const c = NIVEL[celda(u.x, u.y)]; return c === undefined ? 1 : c; };
const nivelMira = u => celda(u.x, u.y) === "=" ? 2 : nivelDe(u);

// campamentos de monstruos (espejo izquierda/derecha y arriba/abajo, con bichos distintos arriba y abajo) y la guarida de Goo
const CAMPOS = [];
for (const [c, f, arriba, abajo] of [[38, 16, "slime", "serpientes"], [55, 16, "bats", "crab"], [26, 6, "esqueletos", "aranas"], [47, 7, "brutos", "escorpion"], [31, 3, "serpientes", "bats"], [57, 3, "golem", "crabR"]]) {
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

  for (let y = GY0 - 160; y < MY0 + MALTO; y += 16) for (let x = GX0 - 384; x < MX0 + MANCHO; x += 16) {
    const c = en(x, y);
    if (agua(c)) continue;                       // el agua se dibuja en movimiento
    if (c === "L" || c === "r") {                // la linea sigue siendo de piedra
      piso(x, y);
      if (c === "r") { rect(x, y, 16, 16, "rgba(40,130,150,.38)"); if (r() < .3) rect(x + 3, y + 5, 9, 6, "#777a70"); }
      continue;
    }
    // todo lo demas es pasto
    de("bosque", r() < .07 ? 1 : r() < .2 ? 2 : 0, 0, x, y);
    if (c === "#") {
      const junto = LADOS.some(([dx, dy]) => en(x + dx, y + dy) === "^");
      if (junto) {                               // barranco de piedra
        const abajo = en(x, y - 16) === "^";
        de("wfeat", 4 + (r() * 3 | 0), 21, x, y);
        rect(x, y, 16, 16, abajo ? "rgba(20,16,10,.32)" : "rgba(20,16,10,.5)");
        if (abajo) { rect(x, y, 16, 2, "#c8c2a0"); rect(x, y + 13, 16, 3, "rgba(0,0,0,.55)"); }
        continue;
      }
      if (y === 64 && en(x, y + 16) === "L" || y === 144 && en(x, y - 16) === "L") {   // muro bajo junto a la linea
        rect(x, y, 16, 16, "rgba(6,20,8,.45)");
        if (y === 64) { loseta(16 * (r() * 4 | 0), 80, x, y); rect(x, y + 13, 16, 3, "rgba(0,0,0,.45)"); }
        else { de("wfeat", 4 + (r() * 3 | 0), 21, x, y); rect(x, y, 16, 16, "rgba(0,0,0,.3)"); }
        continue;
      }
      rect(x, y, 16, 16, "rgba(5,22,8,.62)");
      arboles.push([x + (r() * 6 - 3), y + (r() * 6 - 3), r(), r()]);
      if (r() < .45) arboles.push([x + 8 + (r() * 6 - 3), y + 7 + (r() * 4 - 2), r(), r()]);
      continue;
    }
    // suelo que se pisa: claro, con manchas de tierra, matas y flores
    rect(x, y, 16, 16, "rgba(214,220,120,.09)");
    if (r() < .5) bola(x + 8 + r() * 6 - 3, y + 8 + r() * 6 - 3, 6 + r() * 5, 4 + r() * 3, "rgba(150,112,62,.34)");
    if (c === "^") rect(x, y, 16, 16, "rgba(255,230,140,.2)");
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
  // bordes del agua y de las mesetas
  for (let y = GY0; y < GY0 + FILAS * T; y += 16) for (let x = GX0; x < GX0 + COLS * T; x += 16) {
    const c = en(x, y);
    if (agua(c)) for (const [dx, dy] of LADOS) {
      const v = en(x + dx, y + dy);
      if (agua(v) || v === "r") continue;
      rect(x + (dx > 0 ? 13 : 0), y + (dy > 0 ? 13 : 0), dx ? 3 : 16, dy ? 3 : 16, "#4a6a30");
      for (let i = 1; i < 16; i += 6) bola(x + (dx ? (dx > 0 ? 14 : 2) : i + r() * 3), y + (dy ? (dy > 0 ? 14 : 2) : i + r() * 3), 2 + r(), 1.6 + r(), "#8a8c7c");
    }
    if (c === "^") for (const [dx, dy] of LADOS) { const v = en(x + dx, y + dy); if (v !== "^" && v !== "=") rect(x + (dx > 0 ? 14 : 0), y + (dy > 0 ? 14 : 0), dx ? 2 : 16, dy ? 2 : 16, "#d8d2a8"); }
    if (linea(x, y)) continue;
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
    }
}
// las mesetas donde no tienes a nadie arriba quedan en sombra
function sombraMesetas(cam, camy) {
  const altos = J.u.filter(u => u.team === yo.team && vivo(u) && nivelMira(u) > 1.5);
  for (let y = Math.max(GY0, GY0 + Math.floor((camy - GY0) / T) * T); y < Math.min(GY0 + FILAS * T, camy + VH + T); y += T)
    for (let x = GX0 + Math.floor((cam - GX0) / T) * T; x < cam + VW + T; x += T)
      if (celda(x + 8, y + 8) === "^" && !altos.some(u => Math.hypot(u.x - x - 8, u.y - y - 8) < 90)) caja(x, y, 16, 16, "rgba(3,5,14,.45)");
}
