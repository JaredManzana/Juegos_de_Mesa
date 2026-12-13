// Shattered Ancient: las construcciones y adornos de las bases y de los caminos, como en Dota
"use strict";

// se define solo media base Azul (arriba de la linea del medio); la otra media es su reflejo y el Rojo es el giro de todo
// [que, x, y (centro), ancho, alto] -- lo que tiene tamano estorba al caminar
const MEDIA_BASE = [
  ["templo", 302, 1580, 80, 58], ["casa", 378, 1502, 46, 44], ["estatua", 262, 1496, 22, 34], ["obelisco", 268, 1690, 16, 34],
  ["jardin", 82, 1578, 76, 62], ["puesto", 82, 1714, 62, 46], ["estatua", 120, 1466, 22, 34], ["obelisco", 72, 1826, 16, 34],
];
// sin estorbar: estandartes, braseros y trastos
const MEDIA_ADORNO = [
  ["estandarte", 142, 1508], ["estandarte", 142, 1650], ["estandarte", 258, 1430], ["estandarte", 338, 1630],
  ["brasero", 140, 1578], ["brasero", 258, 1640], ["brasero", 142, 1770], ["brasero", 256, 1716], ["brasero", 330, 1442],
  ["barriles", 122, 1760], ["cajas", 340, 1476], ["barriles", 254, 1556], ["cajas", 46, 1650],
];
const PRADOS = [[36, 1436, 112, 196], [36, 1650, 100, 150], [246, 1450, 168, 190]];   // x, y, ancho, alto
const reflejo = ([x, y]) => [MAPW - y, MAPH - x];
const ESTRUCTURAS = [], ADORNOS = [], JARDINES = [];
(() => {
  const copias = (x, y, fn) => { for (const p of [[x, y], reflejo([x, y])]) for (const q of [p, girar(p)]) fn(q[0], q[1]); };
  for (const [k, x, y, w, h] of MEDIA_BASE) copias(x, y, (px, py) => ESTRUCTURAS.push({ k, x: px, y: py, w, h }));
  for (const [k, x, y] of MEDIA_ADORNO) copias(x, y, (px, py) => ADORNOS.push({ k, x: px, y: py }));
  for (const [x, y, w, h] of PRADOS) {
    const cx = x + w / 2, cy = y + h / 2;
    for (const [px, py, a, b] of [[cx, cy, w, h], [...reflejo([cx, cy]), h, w]]) for (const q of [[px, py], girar([px, py])]) JARDINES.push({ x: q[0] - a / 2, y: q[1] - b / 2, w: a, h: b });
  }
  // lo grande ocupa casillas: no se puede caminar por encima
  for (const e of ESTRUCTURAS) for (let f = Math.floor((e.y - e.h / 2) / T); f <= Math.floor((e.y + e.h / 2) / T); f++) for (let c = Math.floor((e.x - e.w / 2) / T); c <= Math.floor((e.x + e.w / 2) / T); c++) {
    const cx = c * T + 8, cy = f * T + 8;
    if (REJA[f] && REJA[f][c] === "A" && Math.abs(cx - e.x) <= e.w / 2 && Math.abs(cy - e.y) <= e.h / 2 && aLinea(cx, cy) > 46) REJA[f][c] = "X";
  }
})();

const PALETA = [
  { piedra: "#c6c2a8", media: "#98947c", sombra: "#5e5b4c", techo: "#2f78c4", teja: "#1f5590", tela: "#46b0ff", oro: "#ffd860", luz: "#8ae8ff", pasto: "#4f8a3a", claro: "#72ac4c", flor: ["#ffe060", "#ff8aa0", "#ffffff"] },
  { piedra: "#8a7894", media: "#66526e", sombra: "#382a42", techo: "#8a1e34", teja: "#5a1024", tela: "#d03050", oro: "#c89040", luz: "#d070ff", pasto: "#3a2a44", claro: "#5a3c62", flor: ["#c060ff", "#d02848", "#80ffb0"] },
];

function adornar(m) {
  const r = azar(5);
  const rect = (x, y, w, h, c) => { m.fillStyle = c; m.fillRect(Math.round(x), Math.round(y), w, h); };
  const bola = (x, y, rx, ry, c) => { m.fillStyle = c; m.beginPath(); m.ellipse(x, y, rx, ry, 0, 0, 7); m.fill(); };
  const caj = (x, y, w, h, c) => { rect(x - 1, y - 1, w + 2, h + 2, "#141210"); rect(x, y, w, h, c); };   // con contorno
  const aro = (x, y, rx, ry, c, g) => { m.strokeStyle = c; m.lineWidth = g; m.beginPath(); m.ellipse(x, y, rx, ry, 0, 0, 7); m.stroke(); };
  const sombra = (x, y, rx, ry) => bola(x, y, rx, ry, "rgba(0,0,0,.42)");
  const pal = (x, y) => PALETA[ladoOscuro(x, y) ? 1 : 0];
  const teja = (x, y, ancho, altura, p) => {   // tejado a dos aguas
    for (let i = 0; i < altura; i += 2) { const w = Math.round(ancho * (.28 + .72 * i / altura)); rect(x - w / 2 - 1, y + i, w + 2, 2, "#141210"); rect(x - w / 2, y + i, w, 2, i % 6 < 4 ? p.techo : p.teja); }
    rect(x - ancho / 2 - 1, y + altura, ancho + 2, 3, "#141210"); rect(x - ancho / 2, y + altura, ancho, 1, p.oro);
  };
  const cristal = (x, y, h, p) => {
    for (let i = 0; i < h; i++) { const w = Math.max(1, Math.round(5 - Math.abs(i - h * .4) * 5 / (h * .6))); rect(x - w - 1, y + i, 2 * w + 2, 1, "#141210"); rect(x - w, y + i, w, 1, p.luz); rect(x, y + i, w, 1, p.teja === "#5a1024" ? "#7a30b0" : "#3aa0d8"); }
    rect(x - 2, y + h * .25, 1, 4, "#ffffff");
  };
  const antorcha = (x, y) => antorchas.push([Math.round(x), Math.round(y)]);

  // prados con bordillo y flores: rompen la piedra lisa
  for (const j of JARDINES) {
    const p = pal(j.x + j.w / 2, j.y + j.h / 2);
    rect(j.x - 3, j.y - 3, j.w + 6, j.h + 6, "#2a261e"); rect(j.x - 2, j.y - 2, j.w + 4, j.h + 4, p.media); rect(j.x, j.y, j.w, j.h, p.pasto);
    for (let i = 0; i < j.w * j.h / 90; i++) { const x = j.x + 3 + r() * (j.w - 8), y = j.y + 3 + r() * (j.h - 8), v = r(); if (v < .55) { rect(x, y, 1, 3, p.claro); rect(x + 2, y + 1, 1, 2, p.claro); } else if (v < .75) { rect(x, y, 2, 2, p.flor[r() * 3 | 0]); rect(x, y + 2, 1, 2, p.claro); } else bola(x, y, 3 + r() * 4, 2 + r() * 2, "rgba(0,0,0,.14)"); }
    for (let x = j.x; x < j.x + j.w - 4; x += 12) { rect(x, j.y - 2, 1, 2, p.sombra); rect(x, j.y + j.h, 1, 2, p.sombra); }
  }
  // la gran plaza del cristal, la de la fuente y el camino entre las dos
  for (const team of [0, 1]) {
    const en = pt => team ? girar(pt) : pt, p = PALETA[team], [cx, cy] = en(SITIO_CRISTAL), [fx0, fy] = en(SITIO_FUENTE);
    m.lineCap = "round"; m.strokeStyle = p.sombra; m.lineWidth = 34; m.beginPath(); m.moveTo(fx0, fy); m.lineTo(cx, cy); m.stroke();
    m.strokeStyle = p.tela; m.lineWidth = 18; m.stroke(); m.strokeStyle = p.teja; m.lineWidth = 14; m.stroke();
    for (let i = 1; i < 8; i++) { const x = fx0 + (cx - fx0) * i / 8, y = fy + (cy - fy) * i / 8; rect(x - 2, y - 2, 4, 4, p.oro); }
    bola(cx, cy + 2, 96, 74, p.sombra); bola(cx, cy, 90, 68, p.media); aro(cx, cy, 78, 58, p.piedra, 4); bola(cx, cy, 62, 46, p.sombra); bola(cx, cy, 56, 41, p.piedra);
    aro(cx, cy, 44, 32, p.teja, 2); aro(cx, cy, 28, 20, p.tela, 1.5);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = cx + Math.cos(a) * 68, y = cy + Math.sin(a) * 51; rect(x - 2, y - 2, 4, 4, i % 2 ? p.luz : p.oro); }
    bola(fx0, fy + 4, 52, 40, p.sombra); bola(fx0, fy + 3, 47, 36, p.media); aro(fx0, fy + 3, 40, 30, p.oro, 1.5);
  }

  const dibujos = {
    templo(x, y, p) {   // y = borde de abajo
      sombra(x, y - 4, 44, 8);
      caj(x - 40, y - 10, 80, 8, p.sombra); caj(x - 36, y - 15, 72, 6, p.media);
      caj(x - 30, y - 36, 60, 22, p.piedra);
      for (const dx of [-28, -15, 10, 23]) { caj(x + dx, y - 36, 6, 22, p.piedra); rect(x + dx + 1, y - 35, 1, 20, "#ffffff55"); rect(x + dx + 4, y - 35, 2, 20, p.sombra); }
      caj(x - 7, y - 30, 14, 16, "#14101a"); rect(x - 5, y - 28, 10, 14, p.teja); rect(x - 1, y - 26, 2, 10, p.oro);
      teja(x, y - 56, 74, 19, p); cristal(x, y - 66, 13, p);
    },
    casa(x, y, p) {
      sombra(x, y - 3, 26, 6);
      caj(x - 19, y - 22, 38, 20, "#8a6440"); for (let i = -19; i < 19; i += 6) rect(x + i, y - 22, 1, 20, "#5c3e26");
      caj(x - 6, y - 16, 11, 14, "#20140c"); rect(x + 2, y - 9, 2, 2, p.oro); caj(x + 9, y - 18, 7, 7, "#ffd070"); rect(x + 12, y - 18, 1, 7, "#5c3e26");
      teja(x, y - 42, 48, 18, p); caj(x + 10, y - 44, 6, 10, p.media);
    },
    estatua(x, y, p) {
      sombra(x, y - 2, 13, 4);
      caj(x - 10, y - 8, 20, 6, p.sombra); caj(x - 7, y - 16, 14, 8, p.media); rect(x - 5, y - 14, 10, 2, p.oro);
      caj(x - 4, y - 28, 8, 12, p.piedra); caj(x - 3, y - 34, 6, 6, p.piedra); rect(x - 2, y - 32, 4, 1, p.sombra);
      caj(x - 9, y - 28, 4, 9, p.media); rect(x - 8, y - 26, 2, 4, p.tela);   // escudo
      caj(x + 6, y - 38, 2, 24, p.piedra); rect(x + 4, y - 24, 6, 2, p.oro);   // espada en alto
      if (p === PALETA[1]) { rect(x - 2, y - 32, 1, 1, "#ff3050"); rect(x + 1, y - 32, 1, 1, "#ff3050"); caj(x - 5, y - 37, 2, 4, p.piedra); caj(x + 3, y - 37, 2, 4, p.piedra); }
    },
    obelisco(x, y, p) {
      sombra(x, y - 2, 10, 3);
      caj(x - 8, y - 7, 16, 5, p.sombra); caj(x - 5, y - 22, 10, 15, p.media); rect(x - 3, y - 20, 2, 12, p.piedra); rect(x - 1, y - 16, 3, 3, p.luz);
      cristal(x, y - 36, 14, p);
    },
    jardin(x, y, p, oscuro) {
      caj(x - 35, y - 16, 70, 13, p.media); rect(x - 32, y - 13, 64, 7, p.sombra);
      for (let i = -30; i < 30; i += 10) rect(x + i, y - 5, 1, 2, p.sombra);
      if (oscuro) {
        for (const dx of [-22, 4, 24]) { const t = dx === 4 ? 40 : 30; caj(x + dx - 2, y - t, 4, t - 10, "#2a1c30"); for (let i = 0; i < 9; i++) { rect(x + dx - 3 - i, y - t + 9 - i / 2, 2, 2, "#2a1c30"); rect(x + dx + 2 + i, y - t + 4 - i / 2, 2, 2, "#2a1c30"); } }
        for (const dx of [-12, 14]) { bola(x + dx, y - 14, 4, 3.5, "#141210"); bola(x + dx, y - 14.5, 3, 2.8, "#cfc6b4"); rect(x + dx - 2, y - 15, 1, 2, "#400818"); rect(x + dx + 1, y - 15, 1, 2, "#400818"); }
      } else {
        for (const [dx, i, t] of [[-24, 2, 30], [22, 4, 28], [0, 1, 40]]) m.drawImage(IMG.arboles, (1 + i) * 16, 3 * 16, 16, 16, x + dx - t / 2, y - 12 - t, t, t + 2);
        for (let i = 0; i < 7; i++) { const dx = -30 + i * 10; rect(x + dx, y - 16, 3, 3, p.flor[i % 3]); }
      }
    },
    puesto(x, y, p) {   // puesto del tendero
      sombra(x, y - 3, 32, 6);
      for (const dx of [-27, 24]) caj(x + dx, y - 32, 3, 30, "#5c3e26");
      caj(x - 25, y - 16, 50, 13, "#8a6440"); rect(x - 25, y - 16, 50, 3, "#b08858");
      for (const [dx, c] of [[-18, "#d03050"], [-8, "#40c060"], [2, "#46b0ff"]]) { caj(x + dx, y - 21, 4, 5, c); rect(x + dx + 1, y - 23, 2, 2, "#c8c4b0"); }
      bola(x + 15, y - 18, 5, 3, p.oro); rect(x + 13, y - 20, 4, 1, "#fff4b0");
      for (let i = 0; i < 8; i++) { const dx = -32 + i * 8; rect(x + dx - (i ? 0 : 1), y - 41, 8 + (i === 0 || i === 7 ? 1 : 0), 11, "#141210"); rect(x + dx, y - 40, 8, 8, i % 2 ? p.piedra : p.techo); rect(x + dx + 1, y - 32, 6, 2, i % 2 ? p.piedra : p.techo); }
    },
    estandarte(x, y, p) {
      sombra(x, y, 7, 2.5);
      caj(x - 4, y - 3, 8, 3, p.sombra); caj(x - 1, y - 34, 2, 31, "#6a5030"); rect(x - 1, y - 37, 2, 3, p.oro); rect(x - 7, y - 33, 14, 2, p.oro);
      caj(x - 6, y - 31, 12, 17, p.tela); rect(x - 6, y - 31, 3, 17, p.teja); rect(x - 2, y - 26, 4, 4, p.oro); rect(x - 6, y - 14, 4, 3, p.tela); rect(x + 2, y - 14, 4, 3, p.tela);
    },
    brasero(x, y, p) {
      sombra(x, y, 9, 3);
      caj(x - 5, y - 3, 10, 3, p.sombra); caj(x - 2, y - 10, 4, 7, p.media); caj(x - 7, y - 15, 14, 5, p.media); rect(x - 7, y - 15, 14, 1, p.oro);
      antorcha(x - 1, y - 20);
    },
    barriles(x, y, p) {
      sombra(x + 2, y, 13, 4);
      for (const [dx, dy] of [[-9, 0], [3, 1], [-3, -10]]) { caj(x + dx, y + dy - 12, 10, 12, "#8a5c34"); rect(x + dx, y + dy - 10, 10, 2, p.sombra); rect(x + dx, y + dy - 4, 10, 2, p.sombra); rect(x + dx + 2, y + dy - 12, 1, 12, "#b07c48"); }
    },
    cajas(x, y, p) {
      sombra(x, y, 13, 4);
      for (const [dx, dy, t] of [[-11, 0, 12], [2, 0, 10], [-5, -11, 9]]) { caj(x + dx, y + dy - t, t, t, "#a07840"); rect(x + dx + 2, y + dy - t + 2, t - 4, t - 4, "#7a5830"); for (let i = 0; i < t - 2; i++) rect(x + dx + 1 + i, y + dy - t + 1 + i, 1, 1, "#c89858"); }
      rect(x + 4, y - 7, 4, 3, p.tela);
    },
  };
  // de atras hacia delante
  const todo = [...ESTRUCTURAS.map(e => [e, e.y + e.h / 2]), ...ADORNOS.map(e => [e, e.y])].sort((a, b) => a[1] - b[1]);
  for (const [e, y] of todo) dibujos[e.k](e.x, y, pal(e.x, e.y), ladoOscuro(e.x, e.y));

  // adornos a la orilla de los caminos, fuera de las bases
  const lejosDe = (x, y) => [...SITIOS.flatMap(s => s.torres)].every(t => [t, girar(t)].every(q => Math.hypot(q[0] - x, q[1] - y) > 56)) && CAMPOS.every(k => Math.hypot(k.x - x, k.y - y) > 60) &&
    Object.values(SITIOS_COSA).every(l => l.every(k => [k, girar(k)].every(q => Math.hypot(q[0] - x, q[1] - y) > 52)));
  for (let c = 0; c < 3; c++) for (let s = 180, n = 0; s < largoCarril[c] - 180; s += 118, n++) {
    const a = puntoCarril(c, s), b = puntoCarril(c, s + 4), d = Math.hypot(b.x - a.x, b.y - a.y) || 1, lado = n % 2 ? 56 : -56;
    const x = a.x - (b.y - a.y) / d * lado, y = a.y + (b.x - a.x) / d * lado;
    if (celda(x, y) !== "." || aLinea(x, y) < 46 || !lejosDe(x, y)) continue;
    const p = pal(x, y), v = r() * 4 | 0;
    if (v === 0) { sombra(x, y, 9, 3); caj(x - 6, y - 4, 12, 4, p.media); caj(x - 4, y - 18, 8, 14, p.piedra); rect(x - 2, y - 17, 1, 12, p.sombra); rect(x + 1, y - 17, 1, 12, p.sombra); caj(x - 5, y - 21, 7, 3, p.piedra); caj(x + 8, y - 4, 7, 5, p.media); }   // columna rota
    else if (v === 1) dibujos.estandarte(x, y, p);
    else if (v === 2) { sombra(x, y, 11, 4); caj(x - 9, y - 8, 11, 8, p.media); rect(x - 8, y - 7, 8, 2, p.piedra); caj(x + 3, y - 6, 8, 7, p.sombra); rect(x + 4, y - 5, 5, 2, p.media); }   // piedras
    else dibujos.brasero(x, y, p);
  }
}
