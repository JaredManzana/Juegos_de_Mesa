// Shattered Knight: generador de pisos y dibujo del mapa
"use strict";

function rng(semilla) {            // mulberry32: mismo número de semilla = mismo piso en todos los jugadores
  let a = semilla >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (a2, b2) => a2 + Math.floor(f() * (b2 - a2 + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
}

const GW = 4, GH = 3, CW = 34, CH = 26, MG = 4;   // MG: margen de cada sala dentro de su celda (así entre dos salas siempre caben un pasillo de 3 y muros de 2)      // cuadrícula de celdas; cada una guarda una sala

// piso: número del piso (1...), jefe: true si es un piso de jefe
function generarPiso(semilla, piso, jefe) {
  const R = rng(semilla);
  const W = GW * CW, H = GH * CH, tiles = new Uint8Array(W * H);    // 0 muro, 1 suelo, 2 puerta cerrada
  const libre = (cx, cy) => cx >= 0 && cy >= 0 && cx < GW && cy < GH;
  // camino de celdas sin repetir
  const largo = jefe ? 3 : R.int(5, 6);
  let camino;
  for (let intento = 0; intento < 80; intento++) {
    const usada = new Set(), c = [[R.int(0, GW - 1), R.int(0, GH - 1)]];
    usada.add(c[0][0] + "," + c[0][1]);
    while (c.length < largo) {
      const [x, y] = c[c.length - 1];
      const op = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [x + d[0], y + d[1]]).filter(p => libre(p[0], p[1]) && !usada.has(p[0] + "," + p[1]));
      if (!op.length) break;
      const p = R.pick(op); c.push(p); usada.add(p[0] + "," + p[1]);
    }
    if (c.length === largo) { camino = c; break; }
  }
  if (!camino) camino = [[0, 0], [1, 0], [2, 0]];
  const salas = [];
  const celdaDe = new Map();
  function nuevaSala(cx, cy, tipo) {
    const grande = tipo === "jefe";
    const w = grande ? R.int(20, 24) : tipo === "inicio" ? R.int(9, 11) : R.int(11, 20);
    const h = grande ? R.int(15, 17) : tipo === "inicio" ? R.int(7, 8) : R.int(8, 15);
    const x = cx * CW + MG + R.int(0, CW - 2 * MG - w), y = cy * CH + MG + R.int(0, CH - 2 * MG - h);
    const s = { id: salas.length, tipo, x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1), doors: [], estado: 0, cel: [cx, cy] };
    salas.push(s); celdaDe.set(cx + "," + cy, s);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) tiles[j * W + i] = 1;
    return s;
  }
  camino.forEach(([cx, cy], i) => nuevaSala(cx, cy, i === 0 ? "inicio" : i === camino.length - 1 ? (jefe ? "jefe" : "combate") : "combate"));
  // salas especiales en celdas libres junto al camino
  const especiales = jefe ? ["altar", "tienda", "fuente"] : ["tienda"].concat(["tesoro", "altar", "fuente"].filter(() => R() < .7));
  if (!jefe && !especiales.length) especiales.push("tesoro");
  const unidas = [];
  for (let i = 0; i + 1 < salas.length; i++) unidas.push([salas[i], salas[i + 1]]);
  for (const tipo of especiales) {
    const cand = [];
    for (const s of salas.slice(1)) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = [s.cel[0] + d[0], s.cel[1] + d[1]];
      if (libre(c[0], c[1]) && !celdaDe.has(c[0] + "," + c[1]) && s.tipo !== "jefe") cand.push([s, c]);
    }
    if (!cand.length) break;
    const [padre, c] = R.pick(cand);
    const sala = nuevaSala(c[0], c[1], tipo);
    unidas.push([padre, sala]);
  }
  // pasillos de 3 casillas en forma de L
  const tallar = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (tiles[(y + j) * W + x + i] === 0) tiles[(y + j) * W + x + i] = 1; };
  const cruces = new Map(salas.map(r => [r.id, []]));
  const dentro = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  for (const [a, b] of unidas) {
    const horiz = a.cel[1] === b.cel[1];
    // si las salas se solapan de lado a lado, pasillo recto por el solape; si no, ruta en Z por el hueco entre ellas
    let x = a.cx, y = a.cy; const solape = horiz ? [Math.max(a.y, b.y) + 2, Math.min(a.y + a.h, b.y + b.h) - 3] : [Math.max(a.x, b.x) + 2, Math.min(a.x + a.w, b.x + b.w) - 3];
    const recto = solape[1] >= solape[0], c = (solape[0] + solape[1]) >> 1;
    if (recto) { if (horiz) y = c; else x = c; }
    const pts = [[x, y]];
    const trozo = (eje, objetivo) => { while ((eje ? x : y) !== objetivo) { if (eje) x += Math.sign(objetivo - x); else y += Math.sign(objetivo - y); pts.push([x, y]); } };
    if (recto) { if (horiz) trozo(1, b.cx); else trozo(0, b.cy); }
    else if (horiz) { const hueco = a.x < b.x ? [a.x + a.w, b.x - 1] : [b.x + b.w, a.x - 1], xm = (hueco[0] + hueco[1]) >> 1; trozo(1, xm); trozo(0, b.cy); trozo(1, b.cx); }
    else { const hueco = a.y < b.y ? [a.y + a.h, b.y - 1] : [b.y + b.h, a.y - 1], ym = (hueco[0] + hueco[1]) >> 1; trozo(0, ym); trozo(1, b.cx); trozo(0, b.cy); }
    for (const [px_, py_] of pts) tallar(px_, py_);
    // dónde entra o sale el pasillo de cada sala: ahí va la puerta
    for (const r of [a, b]) for (let k = 1; k < pts.length; k++) {
      const p0 = pts[k - 1], p1 = pts[k], d0 = dentro(r, p0[0], p0[1]), d1 = dentro(r, p1[0], p1[1]);
      if (d0 === d1) continue; const f = d0 ? p1 : p0;       // la casilla de fuera, pegada al borde
      cruces.get(r.id).push([f[0], f[1], f[1] < r.y || f[1] >= r.y + r.h ? "h" : "v"]);
    }
  }
  // puertas: tres casillas por cada entrada; el resto del borde se tapia para que la sala quede cerrada de verdad
  for (const r of salas) {
    const hecho = new Set();
    for (const [cx, cy, o] of cruces.get(r.id)) for (let d = -1; d <= 1; d++) {
      const x = o === "h" ? cx + d : cx, y = o === "h" ? cy : cy + d, k = y * W + x;
      if (hecho.has(k) || tiles[k] !== 1) continue;
      if (o === "h" ? (x < r.x || x >= r.x + r.w) : (y < r.y || y >= r.y + r.h)) continue;
      hecho.add(k); r.doors.push([x, y, o]);
    }
    for (let j = r.y - 1; j <= r.y + r.h; j++) for (let i = r.x - 1; i <= r.x + r.w; i++) {
      if (dentro(r, i, j)) continue; const k = j * W + i; if (tiles[k] === 1 && !hecho.has(k)) tiles[k] = 0;
    }
  }
  // limpieza: sin remiendos de 1 casilla (muescas y espolones) donde chocan pasillos y salas
  { const prot = new Uint8Array(W * H); for (const r of salas) { for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) prot[j * W + i] = 1; for (const q of r.doors) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) prot[(q[1] + j) * W + q[0] + i] = 1; }
    for (let it = 0; it < 3; it++) for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
      const k = y * W + x; if (prot[k]) continue;
      const n = (tiles[k - 1] ? 1 : 0) + (tiles[k + 1] ? 1 : 0) + (tiles[k - W] ? 1 : 0) + (tiles[k + W] ? 1 : 0);
      if (tiles[k] === 0 && n >= 3) tiles[k] = 1; else if (tiles[k] === 1 && n <= 1) tiles[k] = 0;
    } }
  // ---- cada sala de combate recibe una disposición distinta: pilares, bloques, alcobas, estanques, estatuas...
  const obj = new Map(), agua = new Set(), bi = Math.floor((piso - 1) / 3) % BIOMAS.length;
  const cercaPuerta = (r, x, y, d) => r.doors.some(q => Math.abs(q[0] - x) <= d && Math.abs(q[1] - y) <= d);
  const bloque = (r, x, y, w, h) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const xx = x + i, yy = y + j;
      if (xx < r.x + 2 || yy < r.y + 2 || xx > r.x + r.w - 3 || yy > r.y + r.h - 3 || cercaPuerta(r, xx, yy, 3) || agua.has(yy * W + xx) || obj.has(yy * W + xx) || (Math.abs(xx - r.cx) <= 2 && Math.abs(yy - r.cy) <= 2)) return false;
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { tiles[(y + j) * W + x + i] = 0; obj.set((y + j) * W + x + i, 10 + (R() < .15 ? 1 : 0)); } return true;
  };
  const estatua = (r, x, y) => { if (tiles[y * W + x] !== 1 || cercaPuerta(r, x, y, 3) || obj.has(y * W + x)) return; tiles[y * W + x] = 0; obj.set(y * W + x, R() < .5 ? 0 : 1); };
  const estanque = (r, cx, cy, rx, ry) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const x = cx + i, y = cy + j; if ((i * i) / (rx * rx + .5) + (j * j) / (ry * ry + .5) > 1) continue; if (x < r.x + 2 || y < r.y + 2 || x > r.x + r.w - 3 || y > r.y + r.h - 3 || tiles[y * W + x] !== 1 || obj.has(y * W + x) || cercaPuerta(r, x, y, 2)) continue; agua.add(y * W + x); } };
  const cortar = (r, x, y) => { if (x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h && !cercaPuerta(r, x, y, 2) && tiles[y * W + x] === 1) tiles[y * W + x] = 0; };
  const caract = {
    columnata: r => { for (let x = r.x + 3; x < r.x + r.w - 3; x += 3) { bloque(r, x, r.y + 3, 1, 1); bloque(r, x, r.y + r.h - 4, 1, 1); } },
    pilares: r => { const ox = (r.w % 2) ? 0 : 1; for (let y = r.y + 3; y < r.y + r.h - 3; y += 4) for (let x = r.x + 3 + ox; x < r.x + r.w - 3; x += 4) bloque(r, x, y, 1, 1); },
    cruz: r => { for (const [dx, dy] of [[-5, -4], [4, -4], [-5, 3], [4, 3]]) bloque(r, r.cx + dx, r.cy + dy, 2, 2); },
    bloques: r => { bloque(r, r.cx - 7, r.cy - 1, 3, 2); bloque(r, r.cx + 5, r.cy - 1, 3, 2); if (R() < .6) { bloque(r, r.cx - 1, r.y + 2, 3, 1); bloque(r, r.cx - 1, r.y + r.h - 3, 3, 1); } },
    alcobas: r => { for (let x = r.x + 3; x < r.x + r.w - 3; x += 5) { bloque(r, x, r.y + 2, 1, 2); bloque(r, x, r.y + r.h - 4, 1, 2); } },
    estanque: r => { estanque(r, r.cx + (R() < .5 ? -5 : 5), r.cy + R.int(-2, 2), R.int(2, 3), 2); if (R() < .5) estanque(r, r.cx + (R() < .5 ? -4 : 4), r.cy + R.int(-3, 3), 2, 1); },
    pozo: r => { const k = R() < .5 ? -1 : 1; for (const dx of [k * 5]) { const x = r.cx + dx, y = r.cy + R.int(-2, 2); if (tiles[y * W + x] === 1 && !agua.has(y * W + x) && !obj.has(y * W + x) && !cercaPuerta(r, x, y, 3)) { tiles[y * W + x] = 0; obj.set(y * W + x, 12); } } },
    charcos: r => { for (let k = 0; k < 3; k++) estanque(r, R.int(r.x + 3, r.x + r.w - 4), R.int(r.y + 3, r.y + r.h - 4), 1, 1); },
    divisores: r => { for (const sx of [-1, 1]) { const x = r.cx + sx * Math.max(4, r.w >> 2); for (let j = 0; j < 3; j++) { bloque(r, x, r.y + 2 + j, 1, 1); bloque(r, x, r.y + r.h - 3 - j, 1, 1); } } },
  };
  const nombres = Object.keys(caract);
  const tema = jefe || piso === 1 ? "normal" : R.pick(["normal", "normal", "inundado", "jardin", "trampas"]);
  for (const r of salas) {
    r.plantilla = ""; r.forma = "rect";
    if (r.tipo === "altar" || r.tipo === "tesoro" || r.tipo === "fuente") { caract.columnata(r); if (R() < .6) caract.pozo(r); if (R() < .4) caract.charcos(r); }
    if (r.tipo !== "combate" && r.tipo !== "jefe") { r.alfombra = false; r.suelo = { tienda: 1, altar: 2, tesoro: 2, fuente: 3 }[r.tipo] || 0; if (r.tipo !== "inicio") for (let x = r.x + 2; x < r.x + r.w - 2; x += 4) estatua(r, x, r.y); continue; }
    // forma de la sala: octógono, en L o en cruz (los pasillos siempre entran por el centro de cada lado)
    const grande = r.w >= 13 && r.h >= 9;
    const forma = grande ? "rect" : "rect"; r.forma = forma;
    const kx = Math.max(2, r.w >> 2), ky = Math.max(2, r.h >> 2);
    if (forma === "octo") { const k = Math.min(kx, ky) + 1; for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (let j = 0; j < k; j++) for (let i = 0; i < k - j; i++) cortar(r, sx ? r.x + r.w - 1 - i : r.x + i, sy ? r.y + r.h - 1 - j : r.y + j); }
    else if (forma === "L") { const sx = R() < .5 ? 0 : 1, sy = R() < .5 ? 0 : 1; for (let j = 0; j < ky + 1; j++) for (let i = 0; i < kx + 2; i++) cortar(r, sx ? r.x + r.w - 1 - i : r.x + i, sy ? r.y + r.h - 1 - j : r.y + j); }
    else if (forma === "cruz") { for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (let j = 0; j < ky; j++) for (let i = 0; i < kx; i++) cortar(r, sx ? r.x + r.w - 1 - i : r.x + i, sy ? r.y + r.h - 1 - j : r.y + j); }
    // elementos: cuantas más casillas, más elementos distintos
    const n = r.tipo === "jefe" ? 3 : r.w * r.h > 220 ? 3 : r.w * r.h > 130 ? 2 : 1, lista = nombres.slice(), usados = [];
    for (let k = 0; k < n && lista.length; k++) { const q = lista.splice(R.int(0, lista.length - 1), 1)[0]; usados.push(q); caract[q](r); }
    r.plantilla = usados.join("+");
    if (R() < .75) for (let x = r.x + 2 + R.int(0, 1); x < r.x + r.w - 2; x += R.int(4, 6)) estatua(r, x, r.y);
    if (R() < .45) for (let k = 0; k < 3; k++) estatua(r, R() < .5 ? r.x : r.x + r.w - 1, R.int(r.y + 2, r.y + r.h - 3));
    r.alfombra = false;
    r.suelo = r.tipo === "jefe" ? R.pick([1, 2]) : tema === "inundado" ? 4 : tema === "jardin" ? 5 : R.pick([0, 0, 1, 2, 3, 4, 5]);
    if (r.suelo === 4) { estanque(r, r.cx + R.int(-3, 3), r.cy + R.int(-2, 2), R.int(3, 5), R.int(2, 3)); if (R() < .6) estanque(r, r.cx + R.pick([-6, 6]), r.cy + R.int(-3, 3), 2, 2); }
  }
  // comprobación: todo el suelo tiene que poder alcanzarse; si algún adorno aísla una sala o un rincón, se quita
  const alcance = () => { const v = new Uint8Array(W * H), q = [salas[0].cy * W + salas[0].cx]; v[q[0]] = 1; while (q.length) { const k = q.pop(), x = k % W, y = (k / W) | 0; for (const n of [k + 1, k - 1, k + W, k - W]) if (!v[n] && n >= 0 && n < W * H && tiles[n] !== 0 && !(Math.abs((n % W) - x) > 1)) { v[n] = 1; q.push(n); } } return v; };
  let vistoF = alcance();
  for (const r of salas) if (!vistoF[r.cy * W + r.cx]) { for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { tiles[y * W + x] = 1; obj.delete(y * W + x); agua.delete(y * W + x); } r.plantilla += "!"; r.forma = "rect"; }
  vistoF = alcance();
  for (const r of salas) if (!vistoF[r.cy * W + r.cx]) { let x = r.cx, y = r.cy; tiles[y * W + x] = 1; while (x !== salas[0].cx) { x += Math.sign(salas[0].cx - x); tallar(x, y); } while (y !== salas[0].cy) { y += Math.sign(salas[0].cy - y); tallar(x, y); } vistoF = alcance(); }
  for (let i = 0; i < W * H; i++) if (tiles[i] === 1 && !vistoF[i]) { tiles[i] = 0; agua.delete(i); obj.set(i, 10); }   // rincón aislado por un adorno: se rellena con un bloque, no con pared suelta
  // velas pegadas a las paredes de arriba y esquinas
  const velas = [];
  for (const r of salas) { if (r.tipo === "inicio") continue; const n = R.int(2, 5);
    for (let k = 0; k < n; k++) { const x = R.int(r.x + 1, r.x + r.w - 2), y = R() < .7 ? r.y : R.int(r.y, r.y + r.h - 1), i = y * W + x;
      if (tiles[i] === 1 && !agua.has(i) && !obj.has(i) && (tiles[(y - 1) * W + x] === 0 || R() < .3) && !cercaPuerta(r, x, y, 2) && !velas.some(q => Math.abs(q[0] - x) < 3 && Math.abs(q[1] - y) < 2)) velas.push([x, y]); } }
  // antorchas en las paredes de arriba de cada sala
  const antorchas = [];
  for (const s of salas) for (let x = s.x + 2 + R.int(0, 2); x < s.x + s.w - 1; x += R.int(4, 6)) if (tiles[(s.y - 1) * W + x] === 0 && tiles[s.y * W + x] === 1) antorchas.push([x, s.y - 1]);
  const mapa = { W, H, tiles, salas, semilla, piso, jefe, inicio: salas[0], salida: salas[camino.length - 1], seed: R, obj, agua, antorchas, velas, tema };
  // semillas de decoración
  mapa.decor = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) mapa.decor[i] = (R() * 255) | 0;
  return mapa;
}

const esSolido = (m, tx, ty) => tx < 0 || ty < 0 || tx >= m.W || ty >= m.H || m.tiles[ty * m.W + tx] !== 1;
const salaEn = (m, tx, ty) => { for (const s of m.salas) if (tx >= s.x && ty >= s.y && tx < s.x + s.w && ty < s.y + s.h) return s; return null; };

// dibuja todo el piso una sola vez en un lienzo
const CAPA_PARED = false;      // true: la cara de la pared lleva el remate almenado de arriba
function prepararMapa(m, hoja, bioma) {
  const cv = document.createElement("canvas"); cv.width = m.W * T; cv.height = m.H * T + T;
  const g = cv.getContext("2d"); g.imageSmoothingEnabled = false;
  g.fillStyle = bioma.fondo; g.fillRect(0, 0, cv.width, cv.height);
  const R = rng(m.semilla ^ 0x5bd1), esObj = i => m.obj.has(i);
  const sol = (x, y) => esSolido(m, x, y) && !(x >= 0 && y >= 0 && x < m.W && y < m.H && esObj(y * m.W + x));   // lo que se ve como pared
  const r1 = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const parches = new Map(); const parche = (sr, x, y) => { let l = parches.get(sr); if (!l) { l = []; const n = 3 + ((R() * 3) | 0); for (let q = 0; q < n; q++) l.push([sr.x + 1 + ((R() * (sr.w - 4)) | 0), sr.y + 1 + ((R() * (sr.h - 3)) | 0), 2 + ((R() * 3) | 0), 2 + ((R() * 2) | 0)]); parches.set(sr, l); } return l.some(([px, py, pw, ph]) => x >= px && x < px + pw && y >= py && y < py + ph); };
  // 1) suelo con su sombra de oclusión
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
    const i = y * m.W + x, t = m.tiles[i];
    if (t === 0 && !esObj(i)) continue;
    const h = m.decor[i], sr = salaEn(m, x, y), k = sr ? sr.suelo : 0;
    let col = h < 2 ? 3 : h % 17 === 0 ? 2 : h % 7 === 0 ? 1 : 0;
    if (sr) { if (k === 1) col = 4; else if (k === 2 && Math.abs(y - sr.cy) <= 1) col = 4; else if (k === 3 && parche(sr, x, y)) col = 4; else if (k === 5) col = h % 5 < 2 ? 2 : h % 5 === 2 ? 1 : col; }
    g.drawImage(hoja, col * 16, 0, 16, 16, x * T, y * T + T, 16, 16);
    if (sol(x, y - 1)) { r1(x * T, y * T + T, 16, 3, "rgba(0,0,0,.3)"); r1(x * T, y * T + T + 3, 16, 3, "rgba(0,0,0,.14)"); }
    if (sol(x - 1, y)) r1(x * T, y * T + T, 2, 16, "rgba(0,0,0,.2)");
    if (sol(x + 1, y)) r1(x * T + 14, y * T + T, 2, 16, "rgba(0,0,0,.2)");
  }
  // 1b) sombra interior en el borde de cada sala: da profundidad y que no se vea plano
  for (const r of m.salas) { const X = r.x * T, Y = r.y * T + T, w = r.w * T, h = r.h * T, bd = [[X, Y, 0, 1, 26], [X, Y + h, 0, -1, 18], [X, Y, 1, 0, 18], [X + w, Y, -1, 0, 18]];
    for (const [bx, by, dx, dy, n] of bd) { const gr = dx ? g.createLinearGradient(bx, 0, bx + dx * n, 0) : g.createLinearGradient(0, by, 0, by + dy * n); gr.addColorStop(0, "rgba(0,0,0,.42)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; if (dx) g.fillRect(dx > 0 ? bx : bx - n, Y, n, h); else g.fillRect(X, dy > 0 ? by : by - n, w, n); } }
  // 2) telarañas y raíces en los rincones (sprites de la hoja de objetos)
  const ob = typeof IMG !== "undefined" && IMG.obj;
  if (ob) for (const r of m.salas) {
    if (r.tipo === "tienda") continue;
    const esq = [[r.x, r.y], [r.x + r.w - 1, r.y], [r.x, r.y + r.h - 1], [r.x + r.w - 1, r.y + r.h - 1]];
    for (const [x, y] of esq) { const i = y * m.W + x; if (m.tiles[i] !== 1 || esObj(i) || m.agua.has(i) || R() < .35) continue; g.drawImage(ob, ((bioma.idx * 2 + ((R() * 3) | 0)) % 9) * 16, 32, 16, 16, x * T, y * T + T, 16, 16); }
  }
  // 4) agua: se repite y encima va la orilla según los vecinos que son tierra
  const aguaImg = typeof IMG !== "undefined" && IMG.agua && IMG.agua[bioma.idx];
  for (const i of m.agua) { const x = i % m.W, y = (i / m.W) | 0, es = (xx, yy) => m.agua.has(yy * m.W + xx);
    if (aguaImg) g.drawImage(aguaImg, (x % 2) * 16, (y % 2) * 16, 16, 16, x * T, y * T + T, 16, 16); else r1(x * T, y * T + T, 16, 16, "#2a5a6a");
    const tierra = (es(x, y - 1) ? 0 : 1) + (es(x + 1, y) ? 0 : 2) + (es(x, y + 1) ? 0 : 4) + (es(x - 1, y) ? 0 : 8);
    g.drawImage(hoja, tierra * 16, 32, 16, 16, x * T, y * T + T, 16, 16); }
  // 5) hierbas altas (solo biomas con vegetación)
  for (let y = 2; y < m.H - 1; y++) for (let x = 1; x < m.W - 1; x++) {
    const i = y * m.W + x; if (m.tiles[i] !== 1 || esObj(i) || m.agua.has(i)) continue;
    const sr_ = salaEn(m, x, y), dens = sr_ && sr_.suelo === 5 ? .16 : bioma.hierba ? .03 : 0;
    if (R() < dens && !salaEnBorde(m, x, y)) g.drawImage(hoja, (R() < .5 ? 6 : 8) * 16, 144, 16, 32, x * T, y * T, 16, 32);
  }
  // 6) paredes: cara de ladrillo donde hay suelo delante; si no, remate negro con el borde de piedra a los lados y por arriba
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
    const i = y * m.W + x;
    if (m.tiles[i] !== 0 || esObj(i)) continue;
    if (!sol(x, y + 1)) {
      const col = (sol(x + 1, y) ? 0 : 1) + (sol(x - 1, y) ? 0 : 2), n = m.decor[i] % 23, grupo = n === 0 ? 4 : (n === 1 || n === 2 || n === 3) && (bioma.idx === 1 || bioma.idx === 3) ? 12 : 0;
      if (CAPA_PARED) g.drawImage(hoja, (grupo + col) * 16, 48, 16, 32, x * T, y * T + T - 16, 16, 32);
      else { g.drawImage(hoja, (grupo + col) * 16, 64, 16, 16, x * T, y * T + T, 16, 16); r1(x * T + (col & 2 ? 0 : 0), y * T + T, 16, 1, "rgba(255,255,255,.22)"); }
    } else {
      const cara = (xx, yy) => xx >= 0 && yy >= 0 && xx < m.W && yy < m.H && m.tiles[yy * m.W + xx] === 0 && !esObj(yy * m.W + xx) && !sol(xx, yy + 1);
      const c = (sol(x + 1, y) && !cara(x + 1, y) ? 0 : 3) + (sol(x - 1, y) && !cara(x - 1, y) ? 0 : 12);
      if (c) g.drawImage(hoja, c * 16, 176, 16, 16, x * T, y * T + T, 16, 16);
      { // remate de arriba: entero donde hay suelo encima; en la esquina exterior solo sobre el borde de piedra (5 px), para que no sobresalga ni falte la pieza
        const lleno = !sol(x, y - 1), izq = !lleno && !sol(x + 1, y - 1) && sol(x + 1, y), der = !lleno && !sol(x - 1, y - 1) && sol(x - 1, y);
        if (lleno || izq || der) { const X = x * T + (izq ? 11 : 0), w = lleno ? 16 : 5, Y = y * T + T; r1(X, Y, w, 1, "#2a2a2e"); r1(X, Y + 1, w, 2, "#b4b4ae"); r1(X, Y + 3, w, 1, "#74746e"); r1(X, Y + 4, w, 1, "#3a3a3e"); } }
    }
  }
  if (typeof decorarMapa === "function") decorarMapa(m, bioma, g, R);   // huesos, tumbas, cristales y bichitos (solo visual)
  return cv;
}
function salaEnBorde(m, x, y) { const s = salaEn(m, x, y); if (!s) return true; for (const d of s.doors) if (Math.abs(d[0] - x) < 3 && Math.abs(d[1] - y) < 3) return true; return false; }
