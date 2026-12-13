// Shattered Ancient: escaleras de piedra en 3/4, pintadas pixel por pixel. Licencia GPLv3, ver LEEME.md
"use strict";

const PIEDRA = {   // lado verde y lado morado
  0: { borde: "#24160c", huella: ["#857450", "#9d8c62", "#b8a87e", "#d2c499"], canto: "#eee0b0", contra: "#4e3c24", cara: "#66523a", junta: "#82714e" },
  1: { borde: "#170e20", huella: ["#665280", "#7d6998", "#9985b2", "#b7a4ce"], canto: "#d6c4ee", contra: "#35264a", cara: "#46345c", junta: "#64527c" },
};
const PELDANOS = 4, FONDO_ESC = 14, ALZA = 3;   // peldanos, media profundidad y cuanto sube cada uno

// casillas: [[c, f], ...] de una escalera; (ux, uy): hacia donde queda lo alto
function pintarEscalera(m, casillas, ux, uy, lado) {
  const P = PIEDRA[lado ? 1 : 0];
  // a: a lo ancho de la escalera, b: cuesta arriba
  const vx = -uy, vy = ux, pts = casillas.map(([c, f]) => ({ x: c * 16 + 8, y: f * 16 + 8 }));
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  for (const p of pts) { p.a = (p.x - cx) * vx + (p.y - cy) * vy; p.b = (p.x - cx) * ux + (p.y - cy) * uy; }
  const amin = Math.min(...pts.map(p => p.a)) - 10, amax = Math.max(...pts.map(p => p.a)) + 10;
  // el eje de la escalera: recto si las casillas van en linea, y si doblan las sigue suave
  const n_ = pts.length, ma = pts.reduce((s, p) => s + p.a, 0) / n_, mb = pts.reduce((s, p) => s + p.b, 0) / n_;
  const pend = pts.reduce((s, p) => s + (p.a - ma) * (p.b - mb), 0) / (pts.reduce((s, p) => s + (p.a - ma) ** 2, 0) || 1);
  const recta = pts.every(p => Math.abs(p.b - mb - pend * (p.a - ma)) <= 9);
  const eje = [];
  for (let a = Math.floor(amin); a <= Math.ceil(amax); a++) {
    let s = 0, t = 0;
    for (const p of pts) { const w = Math.exp(-((p.a - a) ** 2) / 200) + 1e-9; s += p.b * w; t += w; }
    eje.push(recta ? mb + pend * (a - ma) : s / t);
  }
  const x0 = Math.floor(Math.min(...pts.map(p => p.x)) - 22), y0 = Math.floor(Math.min(...pts.map(p => p.y)) - 30);
  const W = Math.ceil(Math.max(...pts.map(p => p.x)) + 22) - x0, H = Math.ceil(Math.max(...pts.map(p => p.y)) + 22) - y0;
  const px = new Array(W * H).fill(null), pon = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) px[y * W + x] = c; };
  const azar = (x, y) => ((x * 73856093 ^ y * 19349663) >>> 0) % 11;
  const paso = FONDO_ESC * 2 / PELDANOS;
  // de norte a sur, para que lo de adelante tape lo de atras
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i + .5, y = y0 + j + .5, a = (x - cx) * vx + (y - cy) * vy;
    if (a < amin || a > amax) continue;
    const b = (x - cx) * ux + (y - cy) * uy - eje[Math.max(0, Math.min(eje.length - 1, Math.round(a - Math.floor(amin))))];
    if (Math.abs(b) > FONDO_ESC) continue;
    const n = Math.max(0, Math.min(PELDANOS - 1, Math.floor((b + FONDO_ESC) / paso))), dentro = b + FONDO_ESC - n * paso;
    const alto = n * ALZA;
    // bloques de piedra: una junta cada tanto, trabados de un peldano al otro
    const junta = Math.floor(a + n * 11 + 1000) % 23 === 0, contra = uy < -.3 ? 2.8 : 1.8;
    let c;
    if (dentro < contra) c = junta ? P.borde : dentro < .9 ? P.borde : P.contra;    // la contrahuella
    else if (dentro < contra + 1) c = junta ? P.contra : P.canto;                        // filo iluminado del peldano
    else c = junta ? P.contra : azar(x0 + i, y0 + j) === 0 ? P.junta : P.huella[n];
    const top = j - alto;
    for (let k = top + 1; k <= j; k++) pon(i, k, k === j ? P.borde : (a - amin < 3 || amax - a < 3) && k % 3 === 0 ? P.borde : P.cara);   // la cara de costado
    pon(i, top, c);
  }
  // contorno y sombra en el suelo
  const lleno = (i, j) => i >= 0 && i < W && j >= 0 && j < H && px[j * W + i];
  const t = document.createElement("canvas"); t.width = W; t.height = H;
  const g2 = t.getContext("2d");
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let c = px[j * W + i];
    if (!c) {
      if (lleno(i - 1, j) || lleno(i + 1, j) || lleno(i, j - 1) || lleno(i, j + 1)) c = P.borde;
      else if (lleno(i - 2, j - 3) || lleno(i, j - 3)) c = "rgba(0,0,0,.28)";
      else continue;
    }
    g2.fillStyle = c; g2.fillRect(i, j, 1, 1);
  }
  m.drawImage(t, x0, y0);
  PINTADAS.set(x0 + "," + y0, { t, x: x0, y: y0 });
}
// se vuelven a poner encima del rio, para que el agua no las corte
const PINTADAS = new Map();
function escalerasSobreElRio(cam, camy) {
  for (const e of PINTADAS.values()) if (e.x < cam + VW && e.x + e.t.width > cam && e.y < camy + VH && e.y + e.t.height > camy) g.drawImage(e.t, e.x, e.y);
}
