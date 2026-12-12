// Coronas de Niebla: mapas propios, simetricos para que sea justo
"use strict";

const T_PASTO = 0, T_ARBOL = 1, T_AGUA = 2, T_ROCA = 3, T_CAMINO = 4;
const MAPAS = {
  valle: { n: "Valle partido", jug: 2, lado: 76, tema: "verano", d: "1 contra 1. Un río con tres pasos parte el valle." },
  rincones: { n: "Cuatro rincones", jug: 4, lado: 96, tema: "otono", d: "Hasta 4 jugadores. Tesoros y tiendas en el centro." },
  nieve: { n: "Paso helado", jug: 4, lado: 96, tema: "nieve", d: "Hasta 4 jugadores. Bosques cerrados y pasillos estrechos." },
};

function azar(semilla) {
  let s = semilla >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

function crearMapa(clave, semilla) {
  const info = MAPAS[clave], N = info.lado, r = azar(semilla), t = new Uint8Array(N * N);
  const pon = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) t[y * N + x] = v; };
  const ver = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? T_ARBOL : t[y * N + x];
  // todo lo que se dibuja se repite en las otras esquinas
  const copias = info.jug === 2
    ? (x, y) => [[x, y], [N - 1 - x, N - 1 - y]]
    : (x, y) => [[x, y], [N - 1 - y, x], [N - 1 - x, N - 1 - y], [y, N - 1 - x]];
  const disco = (cx, cy, rad, v, ruido) => {
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++)
      if (Math.hypot(x - cx, y - cy) <= rad - (ruido ? r() * 1.4 : 0)) for (const [a, b] of copias(x, y)) pon(a, b, v);
  };
  const sendero = (x0, y0, x1, y1, ancho, v) => {
    const pasos = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= pasos; i++) {
      const k = i / pasos, x = x0 + (x1 - x0) * k + Math.sin(k * 7) * 1.2, y = y0 + (y1 - y0) * k + Math.cos(k * 5) * 1.2;
      for (let dy = -ancho; dy <= ancho; dy++) for (let dx = -ancho; dx <= ancho; dx++)
        for (const [a, b] of copias(Math.round(x + dx), Math.round(y + dy))) {
          const centro = Math.abs(dx) <= 0 && Math.abs(dy) <= 0;
          if (v !== undefined) pon(a, b, v); else if (centro) pon(a, b, T_CAMINO); else if (ver(a, b) !== T_CAMINO) pon(a, b, T_PASTO);
        }
    }
  };
  // bosques repartidos
  const manchas = info.tema === "nieve" ? 70 : 46;
  for (let i = 0; i < manchas; i++) disco(2 + r() * (N - 4), 2 + r() * (N - 4), 1.6 + r() * (info.tema === "nieve" ? 3.4 : 2.8), T_ARBOL, true);
  for (let i = 0; i < 9; i++) disco(r() * N, r() * N, 1 + r(), T_ROCA, true);
  // borde
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) for (const [a, b] of copias(i, j)) { pon(a, b, T_ARBOL); pon(b, a, T_ARBOL); }

  const bases = [], minas = [], campos = [], sitios = [];
  const c = (N - 1) / 2;
  const despejar = (x, y, rad) => disco(x, y, rad, T_PASTO);
  const addSimetrico = (arr, x, y, extra) => { for (const [a, b] of copias(x, y)) if (!arr.some(o => Math.hypot(o.x - a, o.y - b) < 3)) arr.push(Object.assign({ x: a, y: b }, extra)); };

  if (clave === "valle") {
    // bases arriba-izquierda y abajo-derecha
    for (let i = -4; i < N + 4; i++) for (let k = -2; k <= 2; k++) pon(i + k, N - 1 - i, T_AGUA);
    const vados = [N * .2, N * .5, N * .8];
    for (const v of vados) for (let d = -6; d <= 6; d++) for (let k = -2; k <= 2; k++) pon(Math.round(v + d + k * .0), Math.round(N - 1 - v + d + k), T_CAMINO);
    const B = [14, 14];
    despejar(B[0], B[1], 11);
    for (let a = 2.2; a < 5.9; a += .14) disco(B[0] + Math.cos(a) * 12.5, B[1] + Math.sin(a) * 12.5, 1.8, T_ARBOL, true);
    bases.push({ x: 14, y: 14 }, { x: N - 1 - 14, y: N - 1 - 14 });
    addSimetrico(minas, 9, 9, { oro: 12500 });
    const exp = [[12, 46], [46, 12]];
    for (const [x, y] of exp) { despejar(x, y, 6); addSimetrico(minas, x, y, { oro: 9000 }); addSimetrico(campos, x + 3, y + 3, { nivel: 2 }); }
    sendero(14, 20, 12, 46, 1); sendero(20, 14, 46, 12, 1); sendero(19, 19, vados[1] - 3, N - 1 - vados[1] - 3, 2);
    sendero(12, 46, vados[0], N - 1 - vados[0], 1); sendero(46, 12, vados[2], N - 1 - vados[2], 1);
    for (const [x, y, nivel] of [[28, 26, 1], [10, 30, 1], [30, 10, 1], [30, 40, 2], [10, 62, 3]]) { despejar(x, y, 4); addSimetrico(campos, x, y, { nivel }); sendero(x, y, 19, 19, 0); }
    for (const [tipo, x, y] of [["mercader", 8, 56], ["mercenarios", 34, 26], ["taberna", 56, 8], ["fuente", 37, 37]]) {
      despejar(x, y, 4.5); addSimetrico(sitios, x, y, { tipo });
      if (tipo === "mercader") addSimetrico(campos, x + 3, y - 2, { nivel: 2 });
      sendero(x, y, 19, 19, 0);
    }
  } else {
    const B = [14, 14];
    despejar(B[0], B[1], 11);
    for (let a = 2; a < 6; a += .14) disco(B[0] + Math.cos(a) * 12.5, B[1] + Math.sin(a) * 12.5, 1.8, T_ARBOL, true);
    for (const [a, b] of copias(14, 14)) bases.push({ x: a, y: b });
    addSimetrico(minas, 9, 9, { oro: 12500 });
    // expansion a medio camino de cada vecino
    despejar(c, 11, 6); addSimetrico(minas, Math.round(c), 10, { oro: 9000 }); addSimetrico(campos, Math.round(c), 15, { nivel: 2 });
    despejar(c, c, 9); addSimetrico(minas, Math.round(c - 7), Math.round(c - 7), { oro: 14000 });
    addSimetrico(campos, Math.round(c - 4), Math.round(c - 4), { nivel: 3 });
    sendero(20, 14, c, 12, 1); sendero(19, 19, c - 6, c - 6, 1); sendero(c, 13, c, c - 8, 1); sendero(14, 20, 12, c, 1);
    for (const [x, y, nivel] of [[29, 12, 1], [12, 29, 1], [29, 29, 2]]) { despejar(x, y, 4); addSimetrico(campos, x, y, { nivel }); sendero(x, y, 19, 19, 0); }
    despejar(30, c, 4.5); addSimetrico(sitios, 30, Math.round(c) - 2, { tipo: "mercader" });
    despejar(c - 7, 29, 4.5); addSimetrico(sitios, Math.round(c - 9), 27, { tipo: "mercenarios" });
    sitios.push({ tipo: "fuente", x: Math.round(c), y: Math.round(c) });
    sitios.push({ tipo: "taberna", x: Math.round(c), y: Math.round(c) - 9 }, { tipo: "taberna", x: Math.round(c), y: Math.round(c) + 10 });
    sendero(c, c, c, 14, 1, T_CAMINO); sendero(30, c, c, c, 0);
  }
  // hueco limpio alrededor de minas y sitios
  for (const m of [...minas, ...sitios]) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (ver(m.x + dx, m.y + dy) !== T_CAMINO) pon(m.x + dx, m.y + dy, T_PASTO);
  // bosque de madera junto a cada base
  for (const [a, b] of [[4, 17], [5, 21], [17, 4], [21, 5], [4, 14], [14, 4]]) disco(a, b, 2.6, T_ARBOL);
  for (const [a, b] of copias(9, 9)) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pon(a + dx, b + dy, T_PASTO);
  // nada encerrado: todo lo alcanzable desde la primera base; si algo no llega, se abre un camino
  const alcance = () => {
    const vis = new Uint8Array(N * N), cola = [bases[0].y * N + bases[0].x]; vis[cola[0]] = 1;
    for (let i = 0; i < cola.length; i++) {
      const p = cola[i], x = p % N, y = (p / N) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = x + dx, b = y + dy, q = b * N + a;
        if (a >= 0 && b >= 0 && a < N && b < N && !vis[q] && (t[q] === T_PASTO || t[q] === T_CAMINO)) { vis[q] = 1; cola.push(q); }
      }
    }
    return vis;
  };
  for (const o of [...bases, ...campos, ...minas, ...sitios]) {
    const v = alcance();
    if (!v[o.y * N + o.x]) { const d = bases.reduce((a, b) => Math.hypot(a.x - o.x, a.y - o.y) < Math.hypot(b.x - o.x, b.y - o.y) ? a : b); sendero(o.x, o.y, d.x, d.y, 1, T_PASTO); }
  }
  // quita del camino los arboles sueltos que quedaron encima
  return { clave, N, t, bases, minas, campos, sitios, tema: info.tema };
}
