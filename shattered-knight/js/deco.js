// Shattered Knight: decoración con sprites de la Biblioteca Pixel Dungeon (huesos, tumbas, cristales, calderos) y bichitos que viven en las salas
"use strict";
const DECO_ARCHIVOS = ["crystal_spire", "skulls", "towergrave", "mossyskeleton", "witch_cauldron", "crystal", "bedroll", "dungeon_critters", "water_pocks", "water_sheen_a"];
const DECO_SPR = {   // [hoja, ancho de celda, alto de celda, columnas posibles, fila(s)]
  hueso: ["skulls", 10, 10], tumba: ["towergrave", 16, 16], esqueleto: ["mossyskeleton", 12, 16], cama: ["bedroll", 16, 16],
  gema: ["crystal", 16, 16], espira: ["crystal_spire", 24, 41], caldero: ["witch_cauldron", 16, 16],
};
// qué sale en cada zona: [tipo, peso]
const DECO_ZONA = [
  [["hueso", 6], ["esqueleto", 1], ["tumba", 1]],                                        // alcantarillas
  [["hueso", 4], ["esqueleto", 1], ["cama", 1], ["tumba", 2]],                          // prisión
  [["espira", 3], ["gema", 4], ["hueso", 3], ["esqueleto", 1]],                         // cuevas
  [["caldero", 2], ["tumba", 3], ["hueso", 2], ["esqueleto", 1]],                       // ciudad
  [["espira", 4], ["hueso", 3], ["gema", 2], ["esqueleto", 1]],                         // salones
];
const DECO_FILA_ESPIRA = [1, 0, 0, 0, 2];    // azul, verde o naranja de la hoja
const DECO_ANIM = new Set(["espira", "gema", "caldero"]);

const BICHOS_ZONA = [[0, 1, 2, 5], [1, 2, 11, 7], [9, 10, 6, 7], [2, 1, 11], null];   // filas de dungeon_critters que caben en su cuadro (las de patas largas se cortaban)
const BICHO_FR = { 0: [0, 1, 2, 1], 1: [0, 1, 2, 3], 2: [0, 1, 2, 3], 5: [0, 1, 2, 3], 6: [0, 1, 2, 3], 7: [0, 1, 2, 3], 9: [0, 1, 0, 1], 10: [0, 1, 0, 1], 11: [0, 1, 2, 1] };
function decorarMapa(m, bioma, g, R) {
  const D = IMG.deco; if (!D || !D.skulls) return; m.deco = [];
  detallesSuelo(m, bioma, g, R);
  const zona = DECO_ZONA[bioma.idx % 5], total = zona.reduce((a, z) => a + z[1], 0);
  const ocupado = new Set(), cercaPuerta = (r, x, y) => r.doors.some(q => Math.abs(q[0] - x) <= 2 && Math.abs(q[1] - y) <= 2);
  for (const r of m.salas) {
    if (r.tipo === "tienda") continue;
    const cand = [], borde = [];
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      const i = y * m.W + x; if (m.tiles[i] !== 1 || m.obj.has(i) || m.agua.has(i) || cercaPuerta(r, x, y)) continue;
      if (r.tipo === "inicio" && Math.abs(x - r.cx) <= 3 && Math.abs(y - r.cy) <= 2) continue;
      cand.push([x, y]); if (x === r.x || x === r.x + r.w - 1 || y === r.y) borde.push([x, y]);
    }
    const n = Math.max(5, Math.min(r.tipo === "jefe" ? 22 : 16, Math.round(r.w * r.h / 11)));
    for (let k = 0, intentos = 0; k < n && intentos < 60; intentos++) {
      let q = R() * total, tipo = zona[0][0]; for (const [t, w] of zona) { q -= w; if (q <= 0) { tipo = t; break; } }
      const alto = tipo === "espira" || tipo === "caldero" || tipo === "tumba", lista = alto && borde.length ? borde : cand; if (!lista.length) continue;
      const [x, y] = lista[(R() * lista.length) | 0], i = y * m.W + x;
      let cerca = false; for (let j = -1; j <= 1 && !cerca; j++) for (let l = -1; l <= 1; l++) if (ocupado.has((y + j) * m.W + x + l)) { cerca = true; break; }
      if (cerca) continue; ocupado.add(i); k++;
      const [hoja, cw, ch] = DECO_SPR[tipo]; let cx = 0, cy = 0;
      if (tipo === "hueso") { cx = (R() * 6) | 0; cy = (R() * 2) | 0; } else if (tipo === "tumba") { cx = (R() * 6) | 0; cy = 1 + ((R() * 2) | 0); }
      else if (tipo === "esqueleto") cx = [0, 1, 3, 4][(R() * 4) | 0]; else if (tipo === "gema") { cx = (R() * 6) | 0; cy = (R() * 3) | 0; }
      else if (tipo === "espira") { cx = 0; cy = DECO_FILA_ESPIRA[bioma.idx % 5]; if (R() < .3) cx = 4; }
      const px = x * T + 8 - cw / 2 + (alto ? 0 : ((R() * 5) | 0) - 2), py = y * T + T + 15 - ch;
      if (DECO_ANIM.has(tipo)) m.deco.push({ tipo, x: x * T + 8, y: y * T + 15, cx, cy, fase: R() * 6, hoja, cw, ch });
      else { g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(x * T + 8, y * T + T + 14, cw * .38, 2, 0, 0, Math.PI * 2); g.fill(); g.drawImage(D[hoja], cx * cw, cy * ch, cw, ch, Math.round(px), Math.round(py), cw, ch); }
    }
  }
  // bichitos que viven en las salas
  m.bichos = [];
  const filas = BICHOS_ZONA[bioma.idx % 5]; if (filas) for (const r of m.salas) { if (r.tipo === "tienda") continue; const nb = 1 + ((R() * 3) | 0);
    for (let k = 0; k < nb; k++) { const x = (r.x + 1 + R() * (r.w - 2)) * T, y = (r.y + 1 + R() * (r.h - 2)) * T; m.bichos.push({ x, y, sala: r, vx: 0, vy: 0, t: R() * 3, fila: filas[(R() * filas.length) | 0], fr: 0, flip: false, huye: 0, tx: x, ty: y }); } }
}

let ESTADO_BICHOS = null;
function pushDeco(g, L, tt, dt, vx0, vy0, vx1, vy1, yo, bioma) {
  const D = IMG.deco; if (!D || !MAPA || !MAPA.deco) return;
  for (const d of MAPA.deco) {
    if (d.x < vx0 - 24 || d.x > vx1 + 24 || d.y < vy0 - 50 || d.y > vy1 + 40 || !explTile(d.x, d.y)) continue;
    L.push([d.y, () => {
      g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(d.x, d.y - 1, d.cw * .36, 2.2, 0, 0, TAU); g.fill();
      let cx = d.cx; if (d.tipo === "caldero") cx = Math.floor(tt * 6 + d.fase) % 4; else if (d.tipo === "espira" && d.cx < 4) cx = Math.floor(tt * 3 + d.fase) % 4;
      g.drawImage(D[d.hoja], cx * d.cw, d.cy * d.ch, d.cw, d.ch, Math.round(d.x - d.cw / 2), Math.round(d.y - d.ch), d.cw, d.ch);
      const col = bioma.idx === 4 ? "255,150,70" : bioma.idx === 3 ? "150,255,120" : bioma.idx === 0 ? "100,255,150" : "120,190,255";
      if (d.tipo !== "caldero" || true) { const gl = tintar("orbe", 20, 5, 51, 53, d.tipo === "caldero" ? "120,255,110" : col); if (gl) { g.globalCompositeOperation = "lighter"; g.globalAlpha = (d.tipo === "espira" ? .12 : .09) + .03 * Math.sin(tt * 2.5 + d.fase); const r = d.tipo === "espira" ? 26 : 16; g.drawImage(gl, d.x - r, d.y - d.ch * .5 - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } }
    }]);
  }
  // bichitos: pasean, se detienen y huyen del héroe
  for (const b of MAPA.bichos || []) {
    if (b.x < vx0 - 30 || b.x > vx1 + 30 || b.y < vy0 - 30 || b.y > vy1 + 30 || !explTile(b.x, b.y)) continue;
    const hx = yo ? yo.x - b.x : 999, hy = yo ? yo.y - b.y : 999, dh = Math.hypot(hx, hy), r = b.sala;
    if (dh < 38) { b.huye = .8; b.vx = -hx / dh * 70; b.vy = -hy / dh * 70; }
    else if (b.huye > 0) b.huye -= dt;
    else { b.t -= dt; if (b.t <= 0) { b.t = 1 + Math.random() * 3; if (Math.random() < .5) { b.vx = b.vy = 0; } else { const a = Math.random() * TAU; b.vx = Math.cos(a) * 13; b.vy = Math.sin(a) * 13; } } }
    let nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
    const tx = Math.floor(nx / T), ty = Math.floor(ny / T);
    if (tx > r.x && tx < r.x + r.w - 1 && ty > r.y && ty < r.y + r.h - 1 && MAPA.tiles[ty * MAPA.W + tx] === 1 && !MAPA.obj.has(ty * MAPA.W + tx)) { b.x = nx; b.y = ny; } else { b.vx = -b.vx; b.vy = -b.vy; }
    if (b.vx) b.flip = b.vx < 0;
    const mueve = Math.abs(b.vx) + Math.abs(b.vy) > 1, fr = mueve ? Math.floor(tt * (b.huye > 0 ? 14 : 7) + b.x) % 4 : 0;
    L.push([b.y, () => { g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(Math.round(b.x - 4), Math.round(b.y - 1), 8, 2);
      g.save(); g.translate(Math.round(b.x), Math.round(b.y)); if (b.flip) g.scale(-1, 1); g.drawImage(D.dungeon_critters, BICHO_FR[b.fila][fr] * 16, b.fila * 16, 16, 16, -8, -15, 16, 16); g.restore(); }]);
  }
}

// suelo vivo: manchas, grietas, guijarros y alfombras dibujadas en el mapa (una sola vez, no cuestan por cuadro)
const SUELO_PAL = [   // [mancha, mancha2, grieta, guijarro, alfombra|null, borde alfombra]
  ["rgba(70,130,80,.26)", "rgba(20,50,40,.25)", "rgba(0,0,0,.3)", "#7d8f86", null, null],
  ["rgba(110,40,40,.22)", "rgba(0,0,0,.18)", "rgba(0,0,0,.3)", "#8a8296", "#4a2a44", "#8a5a7a"],
  ["rgba(80,120,200,.2)", "rgba(0,0,30,.22)", "rgba(0,0,0,.3)", "#8fa3c0", null, null],
  ["rgba(120,90,40,.22)", "rgba(0,0,0,.16)", "rgba(0,0,0,.28)", "#a89070", "#2c3f78", "#c8a050"],
  ["rgba(0,0,0,.3)", "rgba(160,30,20,.2)", "rgba(0,0,0,.4)", "#a07060", "#7a1c1c", "#d09040"],
];
function detallesSuelo(m, bioma, g, R) {
  const P = SUELO_PAL[bioma.idx % 5], libre = (x, y) => { const i = y * m.W + x; return m.tiles[i] === 1 && !m.agua.has(i) && !m.obj.has(i); };
  for (const r of m.salas) {
    if (P[4] && r.tipo !== "tienda" && r.w >= 9 && r.h >= 7 && R() < .55) {          // alfombra central con borde y flecos
      const cw = Math.min(r.w - 4, 8), ch = Math.min(r.h - 4, 5), x0 = r.x + ((r.w - cw) >> 1), y0 = r.y + ((r.h - ch) >> 1); let ok = true;
      for (let y = y0; y < y0 + ch && ok; y++) for (let x = x0; x < x0 + cw; x++) if (!libre(x, y)) { ok = false; break; }
      if (ok) { const X = x0 * T + 3, Y = (y0 + 1) * T + 3, w = cw * T - 6, h = ch * T - 6;
        g.fillStyle = P[4]; g.fillRect(X, Y, w, h); g.fillStyle = P[5]; g.fillRect(X, Y, w, 2); g.fillRect(X, Y + h - 2, w, 2); g.fillRect(X, Y, 2, h); g.fillRect(X + w - 2, Y, 2, h);
        g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(X + 4, Y + 4, w - 8, 1); g.fillRect(X + 4, Y + h - 5, w - 8, 1); g.fillRect(X + 4, Y + 4, 1, h - 8); g.fillRect(X + w - 5, Y + 4, 1, h - 8);
        g.fillStyle = P[5]; for (let k = X + 8; k < X + w - 8; k += 8) { g.fillRect(k, Y + (h >> 1) - 1, 3, 3); }
        for (let k = X; k < X + w; k += 3) { g.fillRect(k, Y - 2, 1, 2); g.fillRect(k, Y + h, 1, 2); }
        g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(X, Y + h + 2, w, 1); } }
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      if (!libre(x, y)) continue; const q = R(), px = x * T, py = (y + 1) * T;
      if (q < .09) { g.fillStyle = R() < .6 ? P[0] : P[1]; const cx = px + 3 + ((R() * 8) | 0), cy = py + 3 + ((R() * 8) | 0); for (let k = 0; k < 5; k++) g.fillRect(cx + ((R() * 7) | 0) - 3, cy + ((R() * 5) | 0) - 2, 2 + ((R() * 3) | 0), 2); }
      else if (q < .15) { g.strokeStyle = P[2]; g.lineWidth = 1; g.beginPath(); let cx = px + 3 + R() * 10, cy = py + 2 + R() * 6; g.moveTo(cx, cy); for (let k = 0; k < 4; k++) { cx += R() * 4 - 2; cy += 1.5 + R() * 2; g.lineTo(Math.round(cx) + .5, Math.round(cy) + .5); } g.stroke(); }
      else if (q < .21) { const cx = px + 2 + ((R() * 11) | 0), cy = py + 4 + ((R() * 9) | 0); g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(cx, cy + 1, 3, 1); g.fillStyle = P[3]; g.fillRect(cx, cy, 2, 2); if (R() < .5) g.fillRect(cx + 3, cy - 1, 1, 1); }
    }
  }
}
