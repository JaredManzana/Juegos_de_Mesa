// Coronas de Niebla: mapas propios, simetricos para que sea justo
"use strict";

const T_PASTO = 0, T_ARBOL = 1, T_AGUA = 2, T_ROCA = 3, T_CAMINO = 4;
const MAPAS = {
  valle: { n: "Valle partido", jug: 2, lado: 76, tema: "verano", d: "1 contra 1. Un río con tres pasos parte el valle." },
  rincones: { n: "Cuatro rincones", jug: 4, lado: 96, tema: "otono", d: "Hasta 4 jugadores. Tesoros y tiendas en el centro." },
  nieve: { n: "Paso helado", jug: 4, lado: 96, tema: "nieve", d: "Hasta 4 jugadores. Bosques cerrados y pasillos estrechos." },
};

// cuantos pueden jugar en cada grupo de mapas
const CATEGORIAS = [[2, "1 vs 1"], [4, "2 vs 2 · 4 libres"], [6, "3 vs 3 · 6 libres"], [12, "6 vs 6 · 12 libres"]];

// Mapas "trazados": se dibuja la parte de un jugador y se repite alrededor (giro)
// o se dibuja un lado y se refleja en el otro (lados), asi nadie sale ganando.
const mapaNuevo = (n, jug, lado, tema, tipo, d, mas) => Object.assign({ n, jug, lado, tema, tipo, d, trazado: true, bosques: 1, rocas: 1 }, mas);
Object.assign(MAPAS, {
  puente: mapaNuevo("Puente viejo", 2, 76, "verano", "giro", "Un río en diagonal con dos puentes.", { rio: [.25, .9] }),
  espejo: mapaNuevo("Lago del espejo", 2, 80, "otono", "giro", "Un lago en el centro y dos caminos que lo rodean.", { lago: 11 }),
  desfiladero: mapaNuevo("Desfiladero", 2, 76, "nieve", "giro", "Murallas de bosque y pasos angostos.", { muros: [.45, .75], bosques: 1.5 }),
  robles: mapaNuevo("Los robles", 2, 84, "verano", "giro", "Campo abierto con arboledas. Ideal para ejércitos grandes.", { bosques: .6, rocas: 2 }),
  cruce: mapaNuevo("Cruce helado", 2, 72, "nieve", "giro", "Chico y rápido: se llega enseguida.", { anillo: .34, bosques: .5 }),

  rios: mapaNuevo("Cuatro ríos", 4, 100, "verano", "giro", "Cada reino entre dos ríos.", { rio: [.35, .8] }),
  anillo: mapaNuevo("El anillo", 4, 100, "otono", "giro", "Un foso rodea el tesoro del centro.", { anillo: .42 }),
  orillas: mapaNuevo("Dos orillas", 4, 100, "verano", "lados", "2 contra 2 frente a frente, río con tres pasos.", { rio: [.2, .5, .8] }),
  hondo: mapaNuevo("Bosque hondo", 4, 96, "otono", "giro", "Mucha madera y senderos estrechos.", { bosques: 2.2, muros: [.6] }),
  llanura: mapaNuevo("Llanura blanca", 4, 104, "nieve", "giro", "Nieve abierta: manda el que se mueve primero.", { bosques: .4, rocas: 2.5 }),

  estrella: mapaNuevo("Estrella de seis", 6, 128, "verano", "giro", "Seis reinos en círculo alrededor del centro.", {}),
  granlago: mapaNuevo("El gran lago", 6, 132, "otono", "giro", "Un lago enorme en medio, con calzadas.", { lago: 22 }),
  frentes: mapaNuevo("Tres frentes", 6, 128, "verano", "lados", "3 contra 3: tres carriles y un río.", { rio: [.17, .5, .83], muros: true }),
  senderos: mapaNuevo("Senderos del roble", 6, 128, "otono", "giro", "Bosques cerrados entre vecinos.", { muros: [.4, .72], bosques: 1.8 }),
  glaciar: mapaNuevo("El glaciar", 6, 128, "nieve", "giro", "Ríos de hielo separan a cada reino.", { rio: [.3, .72] }),

  corona: mapaNuevo("Corona de doce", 12, 184, "verano", "giro", "La gran batalla: doce reinos en círculo.", { bosques: .8 }),
  grandes: mapaNuevo("Las grandes orillas", 12, 184, "otono", "lados", "6 contra 6, un río ancho con cuatro pasos.", { rio: [.14, .38, .62, .86], bosques: .9 }),
  mar: mapaNuevo("Mar interior", 12, 192, "verano", "giro", "Un mar en el centro cruzado por calzadas.", { lago: 34, bosques: .8 }),
  selva: mapaNuevo("La selva", 12, 176, "otono", "lados", "6 contra 6 en carriles de bosque.", { muros: true, bosques: 1.5 }),
  invierno: mapaNuevo("Invierno de reyes", 12, 184, "nieve", "giro", "Un foso de hielo guarda los tesoros.", { anillo: .45 }),
});

function azar(semilla) {
  let s = semilla >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

function crearMapa(clave, semilla) {
  if (MAPAS[clave].trazado) return trazarMapa(clave, semilla);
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

function trazarMapa(clave, semilla) {
  const info = MAPAS[clave], N = info.lado, n = info.jug, r = azar(semilla), t = new Uint8Array(N * N);
  const c = (N - 1) / 2, lados = info.tipo === "lados", veces = lados ? 2 : n, giro = 2 * Math.PI / veces;
  const pon = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) t[y * N + x] = v; };
  const ver = (x, y) => (x < 0 || y < 0 || x >= N || y >= N) ? T_ARBOL : t[y * N + x];
  const copias = (x, y) => Array.from({ length: veces }, (_, k) => {
    const dx = x - c, dy = y - c, cs = Math.cos(giro * k), sn = Math.sin(giro * k);
    return [c + dx * cs - dy * sn, c + dx * sn + dy * cs];
  });
  const grano = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
  const mancha = (cx, cy, rad, v, ruido) => {
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++)
      if (Math.hypot(x - cx, y - cy) <= rad - (ruido ? grano(Math.round(x - cx), Math.round(y - cy)) * 1.4 : 0)) pon(x, y, v);
  };
  const disco = (x, y, rad, v, ruido) => { for (const [a, b] of copias(x, y)) mancha(a, b, rad, v, ruido); };
  const trazo = (x0, y0, x1, y1, rad, v) => {
    const pasos = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) || 1;
    for (let i = 0; i <= pasos; i++) disco(x0 + (x1 - x0) * i / pasos, y0 + (y1 - y0) * i / pasos, rad, v);
  };
  // camino de tierra: abre paso entre arboles y hace de puente sobre el agua
  const sendero = (x0, y0, x1, y1) => {
    const pasos = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) || 1;
    for (let i = 0; i <= pasos; i++) {
      const k = i / pasos, onda = Math.sin(k * Math.PI) * Math.sin(k * 9) * 1.3;
      for (const [a, b] of copias(x0 + (x1 - x0) * k + onda, y0 + (y1 - y0) * k + onda)) {
        const ax = Math.round(a), by = Math.round(b);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (ver(ax + dx, by + dy) !== T_CAMINO) pon(ax + dx, by + dy, T_PASTO);
        pon(ax, by, T_CAMINO);
      }
    }
  };

  // ---- donde empieza cada uno
  const a0 = n <= 4 ? Math.PI * 1.25 : n === 6 ? Math.PI : Math.PI * (1 + 1 / 12);
  const misPuestos = []; // los de la parte que se dibuja
  if (lados) { const m = n / 2; for (let i = 0; i < m; i++) misPuestos.push([15, 17 + i * (N - 35) / (m - 1)]); }
  else {
    const cs = Math.cos(a0), sn = Math.sin(a0), k = n <= 4 ? (c - 15) / Math.max(Math.abs(cs), Math.abs(sn)) : c - 15;
    misPuestos.push([c + cs * k, c + sn * k]);
  }
  const R = Math.hypot(misPuestos[0][0] - c, misPuestos[0][1] - c);
  const polar = (rf, frac) => [c + Math.cos(a0 + frac * giro) * R * rf, c + Math.sin(a0 + frac * giro) * R * rf];

  // ---- terreno
  const area = N * N / veces;
  for (let i = 0; i < area / 260 * info.bosques; i++) disco(2 + r() * (N - 4), 2 + r() * (N - 4), 1.5 + r() * 2.4, T_ARBOL, true);
  for (let i = 0; i < area / 1400 * info.rocas; i++) disco(r() * N, r() * N, 1 + r(), T_ROCA, true);

  if (info.muros) {
    if (lados) { // paredes de bosque que separan los carriles
      for (let i = 0; i + 1 < misPuestos.length; i++) { const y = (misPuestos[i][1] + misPuestos[i + 1][1]) / 2; trazo(0, y, c, y, 2.6, T_ARBOL); }
    } else if (n === 2) { // murallas cruzadas con un paso en medio
      for (const rf of info.muros) for (const lado of [1, -1]) for (let i = 0; i < 24; i++) disco(...polar(rf, lado * (.11 + .39 * i / 23)), 2.2, T_ARBOL);
    } else {
      const lejos = R * 1.5;
      trazo(...polar(.28, .5), ...polar(lejos / R, .5), 2.6, T_ARBOL);
      for (const rf of info.muros) sendero(...polar(rf, .2), ...polar(rf, .8));
    }
  }
  if (info.rio) {
    const x0 = lados ? [c, -2] : polar(.22, .5), x1 = lados ? [c, c] : polar(1.6, .5);
    trazo(...x0, ...x1, lados && n === 12 ? 3 : 2.2, T_AGUA);
  }
  if (info.anillo) for (let i = 0; i <= 80; i++) disco(...polar(info.anillo, i / 80), 1.8, T_AGUA);
  if (info.lago) mancha(c, c, info.lago, T_AGUA, true);

  // ---- caminos: de cada base al centro y entre vecinos
  for (const [x, y] of misPuestos) sendero(x, y, c, lados ? y + (c - y) * .35 : c);
  if (lados) for (let i = 0; i + 1 < misPuestos.length; i++) sendero(...misPuestos[i], ...misPuestos[i + 1]);
  else sendero(...misPuestos[0], ...polar(.95, 1));
  if (info.rio) { // pasos del rio
    for (const f of info.rio) {
      if (lados) { const y = f * (N - 1); if (y <= c + .5) sendero(c - 7, y, c + 7, y); }
      else sendero(...polar(f, .5 - 6 / (R * f * giro)), ...polar(f, .5 + 6 / (R * f * giro)));
    }
  }

  // ---- minas, monstruos y lugares
  const bases = [], minas = [], campos = [], sitios = [];
  const redondo = v => v.map(Math.round);
  for (const [x, y] of misPuestos) for (const [a, b] of [redondo([x, y])]) mancha(a, b, 0, T_PASTO);
  for (const p of misPuestos) disco(p[0], p[1], 11, T_PASTO);
  if (lados) { for (const p of misPuestos) bases.push(redondo(p)); for (const p of misPuestos) bases.push([N - 1 - Math.round(p[0]), N - 1 - Math.round(p[1])]); }
  else for (const p of copias(...misPuestos[0])) bases.push(redondo(p));

  const choca = (x, y) => [...minas, ...sitios].some(o => Math.hypot(o.x - x, o.y - y) < 6) || x < 5 || y < 5 || x > N - 6 || y > N - 6;
  // pone el objeto en todas las copias; si estorba a otro, lo arrima al centro
  const poner = (lista, pos, extra, lejosDeBase) => {
    let [x, y] = pos;
    for (let intento = 0; intento < 6; intento++) {
      const primera = redondo([x, y]);
      if (!choca(...primera) && !(lejosDeBase && bases.some(b => Math.hypot(b[0] - primera[0], b[1] - primera[1]) < lejosDeBase))) {
        for (const q of copias(x, y)) {
          const [a, b] = redondo(q);
          if (lista.some(o => Math.hypot(o.x - a, o.y - b) < 5)) continue;
          lista.push(Object.assign({ x: a, y: b }, extra));
          mancha(a, b, extra.nivel ? 4 : 4.5, T_PASTO);
        }
        return true;
      }
      x += (c - x) * .1; y += (c - y) * .1 + (lados ? 3 : 0);
    }
    return false;
  };

  const arboles = [];
  misPuestos.forEach(([x, y]) => {
    let dx = x - c, dy = y - c;
    if (lados) { dx = -1; dy = 0; }
    const l = Math.hypot(dx, dy); dx /= l; dy /= l;
    const px = -dy, py = dx;
    // la mina principal va detras de la base
    for (const q of copias(x + dx * 8, y + dy * 8)) { const [a, b] = redondo(q); if (!minas.some(o => Math.hypot(o.x - a, o.y - b) < 5)) minas.push({ x: a, y: b, oro: 12500 }); }
    arboles.push([x + px * 11.5 + dx * 2, y + py * 11.5 + dy * 2], [x - px * 11.5 + dx * 2, y - py * 11.5 + dy * 2]);
    const largo = lados ? c - x : R;
    const hx = x - dx * largo * .46 + px * 13, hy = y - dy * largo * .46 + py * 13;
    if (poner(minas, [hx, hy], { oro: 9000 }, 18)) poner(campos, [hx - dx * 5, hy - dy * 5], { nivel: 2 }, 17);
    poner(campos, [x - dx * 18 - px * 7, y - dy * 18 - py * 7], { nivel: 1 }, 15);
  });
  if (lados) {
    for (const f of n === 12 ? [.2, .45] : [.33]) {
      const y = f * (N - 1);
      if (poner(minas, [c - 14, y], { oro: 14000 }, 20)) poner(campos, [c - 11, y + 5], { nivel: 3 }, 20);
    }
    poner(sitios, [c * .55, N * .3], { tipo: "mercader" }, 14);
    poner(sitios, [c * .7, N * .7], { tipo: "mercenarios" }, 14);
    poner(sitios, [c - 9, N * .1], { tipo: "taberna" }, 14);
  } else {
    const hondo = info.lago ? (info.lago + 7) / R : .24;
    if (poner(minas, polar(hondo, n === 2 ? .25 : .5), { oro: 14000 }, 16)) poner(campos, polar(hondo + 6 / R, n === 2 ? .25 : .5), { nivel: 3 }, 16);
    poner(sitios, polar(.66, n === 2 ? .3 : .28), { tipo: "mercader" }, 14);
    poner(sitios, polar(.52, n === 2 ? -.3 : -.3), { tipo: "mercenarios" }, 14);
    poner(campos, polar(.7, .5), { nivel: 2 }, 16);
    poner(sitios, polar(hondo + .02, n === 2 ? -.25 : 0), { tipo: "taberna" }, 14);
  }
  // fuente en el centro
  mancha(c, c, 5, T_PASTO);
  if (!choca(Math.round(c), Math.round(c))) sitios.push({ tipo: "fuente", x: Math.round(c), y: Math.round(c) });

  // ---- limpieza final
  for (const [x, y] of arboles) disco(x, y, 2.7, T_ARBOL);
  for (const m of [...minas, ...sitios]) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (ver(m.x + dx, m.y + dy) !== T_CAMINO) pon(m.x + dx, m.y + dy, T_PASTO);
  for (const [x, y] of bases) for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) pon(x + dx, y + dy, T_PASTO);
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { pon(i, j, T_ARBOL); pon(i, N - 1 - j, T_ARBOL); pon(j, i, T_ARBOL); pon(N - 1 - j, i, T_ARBOL); }

  // ---- nada encerrado
  const paso = q => t[q] === T_PASTO || t[q] === T_CAMINO;
  const alcance = () => {
    const vis = new Uint8Array(N * N), cola = [bases[0][1] * N + bases[0][0]]; vis[cola[0]] = 1;
    for (let i = 0; i < cola.length; i++) {
      const p = cola[i];
      for (const q of [p + 1, p - 1, p + N, p - N]) if (q >= 0 && q < N * N && !vis[q] && paso(q)) { vis[q] = 1; cola.push(q); }
    }
    return vis;
  };
  const B = bases.map(([x, y]) => ({ x, y }));
  let vis = alcance();
  for (const o of [...B, ...campos, ...minas, ...sitios]) {
    if (vis[o.y * N + o.x]) continue;
    const pasos = Math.ceil(Math.hypot(c - o.x, c - o.y)) || 1;
    for (let i = 0; i <= pasos; i++) {
      const x = Math.round(o.x + (c - o.x) * i / pasos), y = Math.round(o.y + (c - o.y) * i / pasos);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx > 1 && y + dy > 1 && x + dx < N - 2 && y + dy < N - 2 && ver(x + dx, y + dy) !== T_CAMINO) pon(x + dx, y + dy, T_PASTO);
    }
    vis = alcance();
  }
  return { clave, N, t, bases: B, minas, campos, sitios, tema: info.tema };
}
