// Shattered Ancient: las bases. Cesped, calzadas de piedra desde cada entrada hasta el cristal y adornos a su tamano real
"use strict";

// por donde van las calzadas (lado Azul): de cada entrada al cristal, y de este a la fuente
const CALZADAS = [
  [[212, 1392], [212, 1620], [208, 1842]],
  [[545, 1520], [395, 1668], [208, 1842]],
  [[640, 1736], [430, 1770], [208, 1842]],
  [[208, 1842], [90, 1958]],
];
// grupos de arboles y flores para que no quede pelado
const JARDINES = [[92, 1478], [96, 1650], [112, 1772], [330, 1478], [372, 1585], [300, 1612], [470, 1832], [552, 1872], [392, 1902], [560, 1968], [268, 1960], [420, 1978], [545, 1630], [120, 1568]];
// los pedestales con cristal que rodean al cristal y bordean las calzadas
const FAROLES = [[118, 1800], [150, 1752], [266, 1800], [284, 1892], [240, 1932], [130, 1870],
  [166, 1636], [258, 1636], [372, 1646], [430, 1716], [338, 1746 + 62], [382, 1738], [166, 1480], [258, 1480]];

// matas, flores, piedras y troncos en los huecos de la jungla: no estorban el paso
function rellenar(m) {
  const r = azar(53), cosas = [];
  const PRINCIPAL = [[15, 21], [15, 21], [7, 21], [11, 21], [12, 21], [13, 21], [14, 21], [7, 7], [11, 7], [13, 9]];
  const MENUDO = [[4, 12], [5, 12], [4, 14], [5, 14], [14, 21], [13, 21], [11, 7]];
  const suelo = (x, y) => { const v = celda(x, y); return (v === "." || v === "^") && [[-14, 0], [14, 0], [0, -14], [0, 10]].every(([a, b]) => celda(x + a, y + b) === v); };
  for (let gy = 70; gy < MAPH - 60; gy += 44) for (let gx = 70; gx < MAPW - 60; gx += 44) {
    const x = gx + r() * 30 - 15, y = gy + r() * 30 - 15, va = r();
    if (va > .62 || !suelo(x, y) || aLinea(x, y) < 56) continue;
    if (CAMPOS.some(k => Math.hypot(k.x - x, k.y - y) < 46) || Object.values(SITIOS_COSA).flat().some(p => [p, girar(p)].some(([a, b]) => Math.hypot(a - x, b - y) < 34))) continue;
    if ([...CAMINOS, ...CAMINOS.map(l => l.map(girar))].some(l => aPolilinea(x, y, l) < 18)) continue;
    cosas.push([...PRINCIPAL[r() * PRINCIPAL.length | 0], x, y]);
    for (let i = r() * 3 | 0; i > 0; i--) { const a = x + r() * 36 - 18, b = y + r() * 22 - 8; if (suelo(a, b)) cosas.push([...MENUDO[r() * MENUDO.length | 0], a, b]); }
  }
  const sombrio = tinte("wfeat", "rgba(46,30,58,.55)");
  for (const [c, f, x, y] of cosas.sort((a, b) => a[3] - b[3])) sello(m, ladoOscuro(x, y) ? sombrio : IMG.wfeat, c, f, x, y + 6);
}

function adornar(m) {
  rellenar(m);
  const r = azar(7), T16 = 16;
  for (const team of [0, 1]) {
    const en = (x, y) => team ? girar([x, y]) : [x, y];
    const piedras = team ? tinte("wfeat", "rgba(46,30,58,.5)") : IMG.wfeat;
    const pasto = team ? tinte("bosque", "rgba(44,30,52,.72)") : IMG.bosque;
    const losas = team ? tinte("over", "rgba(60,26,70,.55)") : IMG.over;
    const rosa = tinte("wfeat", team ? "rgba(120,30,60,.78)" : "rgba(255,120,185,.45)");        // cerezos (o arboles rojos en el otro lado)
    const rect = (x, y, w, h, c) => { m.fillStyle = c; m.fillRect(x, y, w, h); };
    const [cx, cy] = en(...SITIO_CRISTAL), [fx, fy] = en(...SITIO_FUENTE);
    const calzadas = CALZADAS.map(l => l.map(p => en(...p)));
    const esCalzada = (x, y) => Math.hypot(x - cx, (y - cy) * 1.15) < 96 || calzadas.some(l => aPolilinea(x, y, l) < 30);
    const alta = (x, y) => celda(x, y) === "A" && (team ? y < MAPH / 2 : y > MAPH / 2);

    // 1. el suelo: cesped, y piedra labrada en las calzadas y la plaza
    const pared = [];
    for (let y = 8; y < MAPH; y += T16) for (let x = 8; x < MAPW; x += T16) {
      if (!alta(x, y)) continue;
      const i = x - 8, j = y - 8;
      if (esCalzada(x, y)) {
        m.drawImage(losas, (3 + (r() * 3 | 0)) * 16, 107 * 16, 16, 16, i, j, 16, 16);
        rect(i, j, 16, 16, team ? "rgba(70,20,50,.22)" : "rgba(255,230,170,.14)");
        for (const [dx, dy, ox, oy, w, h] of [[-16, 0, 0, 0, 2, 16], [16, 0, 14, 0, 2, 16], [0, -16, 0, 0, 16, 2], [0, 16, 0, 14, 16, 2]])
          if (alta(x + dx, y + dy) && !esCalzada(x + dx, y + dy)) rect(i + ox, j + oy, w, h, "rgba(20,14,8,.65)");
      } else {
        m.drawImage(pasto, (r() < .1 ? 1 : r() < .24 ? 2 : 0) * 16, 0, 16, 16, i, j, 16, 16);
        rect(i, j, 16, 16, team ? "rgba(196,140,230,.14)" : "rgba(255,238,140,.17)");
        if ([[-16, 0], [16, 0], [0, -16], [0, 16]].some(([dx, dy]) => celda(x + dx, y + dy) === "c")) pared.push([x, y]);
      }
    }

    // 2. alfombra bajo el cristal
    const celdas = new Set();
    for (let c = -4; c < 4; c++) for (let f = -3; f < 3; f++) if (Math.abs(c + .5) + Math.abs(f + .5) <= 4) celdas.add((Math.round(cx / 16) + c) + "," + (Math.round(cy / 16) + f));
    for (const k of celdas) {
      const [c, f] = k.split(",").map(Number);
      const borde = [[0, -1], [1, 0], [0, 1], [-1, 0]].reduce((n, [dx, dy], i) => n + (celdas.has((c + dx) + "," + (f + dy)) ? 0 : 1 << i), 0);
      m.drawImage(IMG.carpet, borde * 16, (team ? 3 : 1) * 16, 16, 16, c * 16, f * 16, 16, 16);
    }

    // 3. adornos, ordenados de arriba a abajo para que se tapen bien. Nada encima de torres, barracones, cristal o fuente
    const ocupado = [...SITIOS.flatMap(s => [s.torres[2], ...s.cuartel]), ...SITIO_T4].map(p => en(...p));
    // sitios de los barriles y pedestales: nada mas se les monta encima
    const reservado = [...SITIOS.flatMap(s => s.cuartel.flatMap((p, n) => { const [x, y] = en(...p), l = (n ? 1 : -1) * (team ? -1 : 1); return [[x + 22 * l, y + 2], [x + 40 * l, y + 2]]; })), ...FAROLES.map(p => en(...p))];
    const libre = (x, y, d = 30) => alta(x, y) && !reservado.some(p => Math.abs(p[0] - x) < 17 && Math.abs(p[1] - y) < 17) && !ocupado.some(p => Math.hypot(p[0] - x, p[1] - y) < d) && Math.hypot(cx - x, cy - y) > 52 && Math.hypot(fx - x, fy - y) > 62;
    const cosas = [], pon = (img, c, f, x, y, d) => { if (libre(x, y, d)) cosas.push({ img, c, f, x, y }); };
    // arboles y arbustos pegados a la muralla
    for (const [x, y] of pared) { const v = r(); if (v < .24) pon(rosa, 15, 0, x, y, 40); else if (v < .42) pon(piedras, 15, 21, x, y, 36); }
    // jardines: un cerezo, un pino o dos y flores alrededor
    for (const p of JARDINES) {
      const [x, y] = en(...p);
      if (esCalzada(x, y)) continue;
      pon(rosa, 15, 0, x, y, 34);
      for (const [dx, dy, c, f] of [[-19, 6, 10, 21], [18, 3, 9, 21], [-9, 15, 7, 7], [10, 16, 11, 7], [24, 17, 15, 21], [-24, -8, 13, 9], [14, -15, 12, 7]])
        if (!esCalzada(x + dx, y + dy) && r() < .8) pon(piedras, c, f, x + dx, y + dy, 28);
    }
    // flores y piedritas sueltas
    for (let i = 0; i < 90; i++) {
      const [x, y] = en(60 + r() * 570, 1420 + r() * 580);
      if (!esCalzada(x, y)) pon(piedras, ...[[7, 7], [11, 7], [13, 7], [7, 8], [4, 12], [5, 14], [13, 9], [6, 7]][r() * 8 | 0], x, y, 26);
    }
    // pedestales con cristal
    for (const p of FAROLES) { const [x, y] = en(...p); if (alta(x, y) && !ocupado.some(q => Math.hypot(q[0] - x, q[1] - y) < 24)) cosas.push({ img: piedras, c: 8, f: 13, x, y }, { img: IMG.wfeat, c: team ? 6 : 2, f: 17, x, y: y + .1, alto: 11 }); }
    // barriles y cajas de los barracones
    for (const s of SITIOS) for (const [n, p] of s.cuartel.entries()) {
      const [x, y] = en(...p), lado = (n ? 1 : -1) * (team ? -1 : 1);
      for (const dx of [22 * lado, 40 * lado]) if (alta(x + dx, y + 2)) cosas.push({ img: team ? tinte("barril", "rgba(46,30,58,.5)") : IMG.barril, c: 0, f: 0, x: x + dx, y: y + 2 });
    }
    // estatuas junto a la fuente y a los lados de cada entrada
    for (const p of [[48, 1900], [150, 2000], [164, 1420], [260, 1420], [590, 1696], [590, 1778], [556, 1490], [512, 1448]]) { const [x, y] = en(...p); if (alta(x, y)) cosas.push({ img: piedras, c: 8, f: 12, x, y }); }
    for (const p of [[160, 1448], [264, 1448], [524, 1482], [584, 1542], [572, 1692], [574, 1782]]) { const [x, y] = en(...p); if (alta(x, y)) cosas.push({ img: bandera(team), c: 0, f: 0, x, y }); }

    for (const k of cosas.sort((a, b) => a.y - b.y)) sello(m, k.img, k.c, k.f, k.x, k.y + 8 - (k.alto || 0));
  }
}
