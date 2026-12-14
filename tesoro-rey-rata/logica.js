/* El Tesoro del Rey Rata: reglas del juego (sin dibujo ni sonido; también corre en Node para las pruebas). */
"use strict";

const CAMARAS = [
  { id: "sewers", nombre: "Las Cañerías Doradas", meta: 100, sec: [3, 3], agua: 4,
    intro: "¡Mis monedas! ¡Todas regadas por las cañerías! Recógelas y tráemelas. De diez en diez, que sé contar.",
    nuevo: "Toca el suelo para caminar. Los barriles se rompen a golpes y la hierba alta esconde monedas.",
    bichos: { rat: 4, crab: 2 }, barriles: 10, pastos: 7, cofres: 1, mimicos: 0, cristales: 0, llave: false },
  { id: "prison", nombre: "La Prisión de los Carteristas", meta: 140, sec: [3, 3], agua: 2,
    intro: "Aquí encerraba a los carteristas. Encerraba. En pasado. Cuida tu bolsa.",
    nuevo: "Los carteristas te roban y huyen: alcánzalos y recuperas todo con propina. Hay una celda cerrada: busca la llave.",
    bichos: { thief: 3, skeleton: 3, rat: 2 }, barriles: 12, pastos: 3, cofres: 3, mimicos: 0, cristales: 0, llave: true },
  { id: "caves", nombre: "Las Minas de Cristal", meta: 190, sec: [4, 3], agua: 5,
    intro: "Mis mineros se fueron a dormir la siesta. Hace tres años. Pica tú esos cristales de oro.",
    nuevo: "Los cristales de oro se pican a golpes y sueltan una lluvia. Los murciélagos se llevan lo que hay en el suelo.",
    bichos: { bat: 4, crab: 3, thief: 1 }, barriles: 8, pastos: 6, cofres: 2, mimicos: 0, cristales: 8, llave: true },
  { id: "city", nombre: "La Ciudad de los Cofres", meta: 240, sec: [4, 3], agua: 3,
    intro: "Cofres, cofres, cofres. Algunos muerden. No me preguntes cuáles, no me acuerdo.",
    nuevo: "Un cofre que tiembla es un mímico: muerde dos veces antes de soltar su tesoro. Vale la pena.",
    bichos: { monk: 3, thief: 2, goldthief: 1, rat: 2 }, barriles: 10, pastos: 3, cofres: 7, mimicos: 4, cristales: 3, llave: true },
  { id: "halls", nombre: "El Salón del Gran Botín", meta: 280, sec: [4, 3], agua: 3,
    intro: "Lo último y lo más gordo. Si llenas mi trono, te nombro Barón de las Moneditas.",
    nuevo: "Aquí hay de todo: gólems dormilones, ladrones dorados y lluvias de monedas. ¡La recta final!",
    bichos: { golem: 2, goldthief: 3, monk: 2, bat: 3 }, barriles: 12, pastos: 5, cofres: 7, mimicos: 3, cristales: 8, llave: true },
];

/* cada zona tiene un segundo piso: el mismo sitio, más hondo y con más cosas */
const HONDOS = [
  { nombre: "Las Cañerías Hondas", meta: 260, agua: 7, intro: "Más abajo hay más. Siempre hay más abajo. Por eso soy rey.",
    nuevo: "Ojo con el ladrón dorado: aparece de pronto, cargado. Alcánzalo antes de que se escape.", bichos: { rat: 4, crab: 4 }, barriles: 14, pastos: 9, cofres: 2, mimicos: 1 },
  { nombre: "Las Celdas Profundas", meta: 320, intro: "Estos carteristas son los listos. Los tontos están arriba.",
    nuevo: "Más ladrones y más propina si los atrapas. El rey tiene antojos: cúmplelos y llueve oro.", bichos: { thief: 4, goldthief: 1, skeleton: 4 }, barriles: 14, cofres: 4, mimicos: 1 },
  { nombre: "La Veta Madre", meta: 390, intro: "¡La veta de mi abuelita! La pobre picaba con los dientes.",
    nuevo: "Cristales de oro por todas partes: pícalos tres veces.", bichos: { bat: 5, crab: 4, thief: 2 }, cristales: 16, barriles: 8 },
  { nombre: "La Bóveda de los Nobles", meta: 460, intro: "Los nobles guardaban todo en cofres. Los cofres guardaban dientes.",
    nuevo: "Muchos cofres y muchos mímicos. Fíjate cuál tiembla.", bichos: { monk: 4, goldthief: 2, rat: 3 }, cofres: 11, mimicos: 6 },
  { nombre: "El Trono de Oro", meta: 540, intro: "Un último esfuerzo. Quiero nadar en monedas. No sé nadar, pero quiero.",
    nuevo: "El último piso: llueve más seguido. ¡Llena el trono!", bichos: { golem: 3, goldthief: 3, monk: 2, bat: 3 }, cristales: 10, cofres: 8, lluvia: 45 },
];
{
  const metas = [180, 230, 290, 340, 390];
  const zonas = CAMARAS.splice(0);
  zonas.forEach((z, i) => CAMARAS.push(Object.assign({}, z, { meta: metas[i] }), Object.assign({}, z, HONDOS[i])));
}

const MISIONES = [
  { id: "rotos", n: 3, texto: "Rompe 3 barriles, cofres o cristales" },
  { id: "golpes", n: 3, texto: "Dale un coscorrón a 3 bichos" },
  { id: "racha", n: 12, texto: "Junta una racha de 12" },
  { id: "pasto", n: 5, texto: "Aplasta 5 matas de hierba", pasto: true },
  { id: "hab", n: 2, texto: "Usa tu habilidad 2 veces" },
];

const HEROES = {
  warrior: { nombre: "Guerrero", hab: "Embestida", desc: "Carga hacia donde caminas, rompe lo que toque y espanta bichos.", cd: 9 },
  mage: { nombre: "Maga", hab: "Imán arcano", desc: "Atrae todas las monedas cercanas.", cd: 16 },
  rogue: { nombre: "Pícaro", hab: "Paso de humo", desc: "Aparece de golpe donde toques (hasta 8 pasos).", cd: 8 },
  huntress: { nombre: "Cazadora", hab: "Pies de viento", desc: "Corre mucho más rápido unos segundos.", cd: 14 },
};

/* icono = [columna, fila] en cosas.png */
const CARTAS = {
  bolsa: { nombre: "Bolsa más grande", icono: [0, 30], max: 4, texto: "Cargas 5 monedas más." },
  botas: { nombre: "Botas veloces", icono: [3, 16], max: 4, texto: "Caminas 10% más rápido." },
  iman: { nombre: "Anillo imán", icono: [2, 14], max: 3, texto: "Las monedas saltan a ti desde un paso más lejos." },
  trebol: { nombre: "Trébol de la suerte", icono: [6, 17], max: 3, texto: "Barriles, cofres y cristales dan 30% más." },
  sello: { nombre: "Sello real", icono: [12, 3], max: 2, texto: "Los ladrones te quitan la mitad." },
  reloj: { nombre: "Reloj de arena", icono: [4, 15], max: 3, texto: "Tu habilidad vuelve 20% antes." },
  caliz: { nombre: "Cáliz del rey", icono: [13, 15], max: 3, texto: "Cada montón recogido puede dar una moneda extra." },
};

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const SOLIDOS = new Set(["barril", "cofre", "mimico", "cristal", "puerta", "rey"]);

function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- mapa ---------- */
function generar(n, semilla) {
  const c = CAMARAS[n], r = azar(semilla), ent = (a, b) => a + Math.floor(r() * (b - a + 1));
  const [sx, sy] = c.sec, SW = 11, SH = 9, W = sx * SW + 2, H = sy * SH + 3;
  const suelo = new Uint8Array(W * H), agua = new Uint8Array(W * H);
  const cava = (x, y) => { if (x > 0 && y > 1 && x < W - 1 && y < H - 1) suelo[y * W + x] = 1; };
  const trono = [1, 1];
  const boveda = c.llave ? [sx - 1, r() < 0.5 ? 0 : sy - 1] : null;
  const salas = [];
  for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
    const esT = i === trono[0] && j === trono[1];
    const w = esT ? 9 : ent(6, 9), h = esT ? 7 : ent(5, 7);
    const x = 1 + i * SW + (esT ? 1 : ent(1, SW - w - 1)), y = 2 + j * SH + (esT ? 1 : ent(1, SH - h - 1));
    const s = { i, j, x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1), trono: esT,
      boveda: !!boveda && i === boveda[0] && j === boveda[1] };
    salas.push(s);
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) cava(xx, yy);
  }
  const sala = (i, j) => salas[j * sx + i];
  const pasillo = (a, b, ancho) => {
    let x = a.cx, y = a.cy;
    const p = () => { cava(x, y); if (ancho > 1) { cava(x + 1, y); cava(x, y + 1); cava(x + 1, y + 1); } };
    p();
    while (x !== b.cx) { x += Math.sign(b.cx - x); p(); }
    while (y !== b.cy) { y += Math.sign(b.cy - y); p(); }
  };
  // árbol desde el trono (sin la bóveda) más algunos atajos
  const unidas = [sala(...trono)], resto = salas.filter((s) => !s.trono && !s.boveda);
  const vecinas = (a, b) => Math.abs(a.i - b.i) + Math.abs(a.j - b.j) === 1;
  while (resto.length) {
    const op = [];
    for (const a of unidas) for (const b of resto) if (vecinas(a, b)) op.push([a, b]);
    const [a, b] = op[ent(0, op.length - 1)];
    pasillo(a, b, 2); unidas.push(b); resto.splice(resto.indexOf(b), 1);
  }
  for (let k = 0; k < sx + 1; k++) {
    const a = unidas[ent(0, unidas.length - 1)];
    const v = unidas.filter((b) => vecinas(a, b));
    if (v.length) pasillo(a, v[ent(0, v.length - 1)], 2);
  }
  let puerta = null;
  if (boveda) {
    const b = sala(...boveda);
    const a = sala(boveda[0] - 1, boveda[1]);
    // un solo pasillo angosto: horizontal y luego vertical; la puerta va en el borde entre sectores
    const antes = suelo.slice();
    pasillo(a, b, 1);
    let px = 1 + b.i * SW;
    // si la columna de la puerta ya era suelo, se corre hasta un tramo angosto
    const angosto = (x) => suelo[a.cy * W + x] && !suelo[(a.cy - 1) * W + x] && !suelo[(a.cy + 1) * W + x] && !antes[a.cy * W + x];
    for (let d = 0; d < SW; d++) {
      if (px - d > a.x + a.w - 1 && angosto(px - d)) { px -= d; break; }
      if (px + d < b.x && angosto(px + d)) { px += d; break; }
    }
    if (!angosto(px)) { // pasillo pegado a otra sala: se levantan dos jambas
      px = b.x - 1;
      suelo[(a.cy - 1) * W + px] = 0; suelo[(a.cy + 1) * W + px] = 0; suelo[a.cy * W + px] = 1;
    }
    puerta = { x: px, y: a.cy };
  }
  // charcos de agua dentro de salas (no en el trono)
  for (let k = 0; k < c.agua; k++) {
    const s = salas[ent(0, salas.length - 1)];
    if (s.trono) continue;
    const w = ent(2, 4), h = ent(2, 3), x = ent(s.x + 1, s.x + s.w - w - 1), y = ent(s.y + 1, s.y + s.h - h - 1);
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++)
      if (suelo[yy * W + xx] && !((xx === x || xx === x + w - 1) && (yy === y || yy === y + h - 1) && r() < 0.5)) agua[yy * W + xx] = 1;
  }
  return { W, H, suelo, agua, salas, puerta, rey: { x: sala(...trono).cx, y: sala(...trono).cy - 1 }, r };
}

/* ---------- partida ---------- */
class Juego {
  constructor(estado) {
    this.e = Object.assign({ heroe: "warrior", camara: 0, depositado: 0, cartas: {}, semilla: (Math.random() * 1e9) | 0,
      tiempo: 0, total: 0, recogidas: 0, robadas: 0, rotos: 0, mejorRacha: 0, gemas: 0, premioEn: 40, fin: false }, estado);
    this.ev = [];
    this.montar();
  }

  nivel(k) { return this.e.cartas[k] || 0; }
  get capacidad() { return 10 + 5 * this.nivel("bolsa"); }
  get velocidad() { return 5.6 * (1 + 0.1 * this.nivel("botas")) * (this.h.turbo > 0 ? 1.7 : 1); }
  get cam() { return CAMARAS[this.e.camara]; }
  emitir(t, d) { this.ev.push(Object.assign({ t }, d)); }

  progreso(id, valor) {
    const q = this.mision;
    if (!q || q.id !== id) return;
    q.va = valor == null ? q.va + 1 : Math.max(q.va, valor);
    if (q.va >= q.n) {
      this.mision = null;
      this.misionEn = 45;
      const premio = 18 + this.e.camara * 3;
      this.emitir("cumplida", { n: premio });
      this.esparcir(this.h.x, this.h.y, premio);
    }
  }

  montar() {
    const c = this.cam;
    const m = (this.m = generar(this.e.camara, this.e.semilla + this.e.camara * 7919));
    this.r = m.r;
    this.cosas = new Map();   // obstáculos y puerta, por casilla
    this.monedas = new Map(); // casilla -> {v, gema, llave, t}
    this.pastos = new Set();
    this.bichos = [];
    this.lluviaEn = 55; this.avisos = {}; this.fugaEn = 70; this.misionEn = 35; this.mision = null;
    this.cosas.set(this.k(m.rey.x, m.rey.y), { tipo: "rey", x: m.rey.x, y: m.rey.y });
    this.h = { x: m.rey.x, y: m.rey.y + 2, px: m.rey.x, py: m.rey.y + 2, paso: 1, ruta: [], meta: null, bolsa: 0,
      mira: 1, golpe: 0, cd: 0, turbo: 0, aturdido: 0, llave: false, racha: 0, rachaT: 0, dir: [0, 1], deposito: 0 };
    if (m.puerta) this.cosas.set(this.k(m.puerta.x, m.puerta.y), { tipo: "puerta", x: m.puerta.x, y: m.puerta.y });

    const fuera = m.salas.filter((s) => !s.trono && !s.boveda);
    const b = m.salas.find((s) => s.boveda);
    for (let i = 0; i < c.barriles; i++) this.poner("barril", fuera, { golpes: 1 });
    for (let i = 0; i < c.cofres; i++) this.poner("cofre", i < 2 && b ? [b] : fuera, { golpes: 1 });
    for (let i = 0; i < c.mimicos; i++) this.poner("mimico", fuera, { golpes: 3 });
    for (let i = 0; i < c.cristales; i++) this.poner("cristal", fuera, { golpes: 3 });
    for (let i = 0; i < c.pastos; i++) {
      const s = fuera[this.ent(0, fuera.length - 1)];
      const x0 = this.ent(s.x, s.x + s.w - 3), y0 = this.ent(s.y, s.y + s.h - 2);
      for (let y = y0; y < y0 + 2; y++) for (let x = x0; x < x0 + 3; x++)
        if (this.libre(x, y) && !m.agua[this.k(x, y)] && this.r() < 0.8) this.pastos.add(this.k(x, y));
    }
    if (b) {
      for (let i = 0; i < 12; i++) this.soltarEnSala(b, 3);
      const s = fuera[this.ent(0, fuera.length - 1)];
      const p = this.casillaEnSala(s);
      this.monedas.set(this.k(p.x, p.y), { x: p.x, y: p.y, v: 0, llave: true, t: 0 });
    }
    this.sembrar(Math.min(c.meta - this.e.depositado, Math.round(c.meta * 0.55)));
    for (const [tipo, n] of Object.entries(c.bichos)) for (let i = 0; i < n; i++) this.nuevoBicho(tipo, fuera);
  }

  k(x, y) { return y * this.m.W + x; }
  ent(a, b) { return a + Math.floor(this.r() * (b - a + 1)); }
  esSuelo(x, y) { return x >= 0 && y >= 0 && x < this.m.W && y < this.m.H && this.m.suelo[this.k(x, y)] === 1; }
  libre(x, y) { return this.esSuelo(x, y) && !this.cosas.has(this.k(x, y)); }

  casillaEnSala(s) {
    for (let i = 0; i < 60; i++) {
      const x = this.ent(s.x, s.x + s.w - 1), y = this.ent(s.y, s.y + s.h - 1);
      if (this.libre(x, y) && !this.monedas.has(this.k(x, y))) return { x, y };
    }
    return { x: s.cx, y: s.cy };
  }

  poner(tipo, salas, extra) {
    const s = salas[this.ent(0, salas.length - 1)];
    // lejos de las entradas: nunca en el borde de la sala, para no tapar pasillos
    for (let i = 0; i < 40; i++) {
      const x = this.ent(s.x + 1, s.x + s.w - 2), y = this.ent(s.y + 1, s.y + s.h - 2);
      if (!this.libre(x, y) || this.m.agua[this.k(x, y)]) continue;
      if (DIRS.some(([dx, dy]) => this.cosas.has(this.k(x + dx, y + dy)))) continue;
      this.cosas.set(this.k(x, y), Object.assign({ tipo, x, y, temblor: 0 }, extra));
      return;
    }
  }

  soltarEnSala(s, v) {
    const p = this.casillaEnSala(s);
    this.monedas.set(this.k(p.x, p.y), { x: p.x, y: p.y, v, t: 0 });
  }

  /* reparte monedas por las salas abiertas, en racimos */
  sembrar(cuantas) {
    const salas = this.m.salas.filter((s) => !s.boveda && !s.trono);
    let quedan = cuantas, guarda = 400;
    while (quedan > 0 && guarda-- > 0) {
      const s = salas[this.ent(0, salas.length - 1)];
      const c = this.casillaEnSala(s);
      for (let i = this.ent(2, 4); i > 0 && quedan > 0; i--) {
        const x = c.x + this.ent(-1, 1), y = c.y + this.ent(-1, 1);
        if (!this.libre(x, y)) continue;
        const k = this.k(x, y);
        if (this.monedas.has(k)) continue;
        const v = Math.min(quedan, this.r() < 0.72 ? 1 : this.r() < 0.75 ? 2 : 3);
        this.monedas.set(k, { x, y, v, t: 0 });
        quedan -= v;
      }
    }
    if (this.r() < 0.9) {
      const p = this.casillaEnSala(salas[this.ent(0, salas.length - 1)]);
      this.monedas.set(this.k(p.x, p.y), { x: p.x, y: p.y, v: 0, gema: this.ent(4, 6), t: 0 });
    }
  }

  nuevoBicho(tipo, salas) {
    const s = salas[this.ent(0, salas.length - 1)];
    const p = this.casillaEnSala(s);
    this.bichos.push({ tipo, x: p.x, y: p.y, px: p.x, py: p.y, paso: 1, mira: 1, sala: s, botin: 0,
      aturdido: 0, espera: this.r(), golpe: 0, dormido: tipo === "golem" });
  }

  /* ---------- rutas ---------- */
  ocupada(x, y) { return !this.libre(x, y) || this.bichos.some((b) => b.dormido && b.x === x && b.y === y); }

  /* BFS en 8 direcciones; `llega(x,y)` decide la meta. Devuelve la lista de pasos o null. */
  ruta(x0, y0, llega, limite) {
    const W = this.m.W, prev = new Int32Array(W * this.m.H).fill(-1);
    const ini = y0 * W + x0, cola = [ini];
    prev[ini] = ini;
    for (let i = 0; i < cola.length && i < (limite || 4000); i++) {
      const k = cola[i], x = k % W, y = (k / W) | 0;
      if (llega(x, y)) {
        const p = [];
        for (let c = k; c !== ini; c = prev[c]) p.push([c % W, (c / W) | 0]);
        return p.reverse();
      }
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, nk = ny * W + nx;
        if (prev[nk] >= 0 || this.ocupada(nx, ny)) continue;
        if (dx && dy && (!this.esSuelo(x + dx, y) || !this.esSuelo(x, y + dy))) continue;
        prev[nk] = k;
        cola.push(nk);
      }
    }
    return null;
  }

  /* ---------- órdenes del jugador ---------- */
  irA(x, y) {
    if (this.e.fin || !this.esSuelo(x, y)) return false;
    const h = this.h;
    const obj = this.cosas.get(this.k(x, y));
    // un bicho mareado y sin botín no estorba: se camina sobre él
    const bicho = this.bichos.find((b) => b.x === x && b.y === y && (b.botin || b.aturdido <= 0 || b.dormido));
    const cerca = (nx, ny) => Math.max(Math.abs(nx - x), Math.abs(ny - y)) <= 1;
    const meta = bicho || (obj ? { x, y, obj } : null);
    const p = this.ruta(h.x, h.y, meta ? cerca : (nx, ny) => nx === x && ny === y);
    if (!p) return false;
    h.ruta = p;
    h.meta = meta;
    return true;
  }

  irAlRey() { return this.irA(this.m.rey.x, this.m.rey.y); }

  pulsar(dx, dy) { // teclado: un paso o un golpe en esa dirección
    const h = this.h;
    if (this.e.fin || h.paso < 1 || h.ruta.length) return;
    const x = h.x + dx, y = h.y + dy;
    h.dir = [dx, dy];
    if (dx) h.mira = dx;
    const obj = this.cosas.get(this.k(x, y)), bicho = this.bichos.find((b) => b.x === x && b.y === y);
    if (obj || bicho) { h.meta = bicho || { x, y, obj }; return; }
    if (this.esSuelo(x, y)) { h.ruta = [[x, y]]; h.meta = null; }
  }

  habilidad(tx, ty) {
    const h = this.h, q = this.e.heroe;
    if (h.cd > 0 || this.e.fin || h.aturdido > 0) return false;
    if (q === "mage") {
      let n = 0;
      for (const [k, mo] of this.monedas) {
        if (Math.hypot(mo.x - h.x, mo.y - h.y) <= 5.5) n += this.recoger(k, mo, true);
      }
      this.emitir("iman", { x: h.x, y: h.y, n });
    } else if (q === "huntress") {
      h.turbo = 6;
      this.emitir("turbo", { x: h.x, y: h.y });
    } else if (q === "rogue") {
      if (tx == null) { // sin destino elegido: avanza en la dirección en que mira
        for (let d = 7; d > 0; d--) {
          if (this.libre(h.x + h.dir[0] * d, h.y + h.dir[1] * d)) { tx = h.x + h.dir[0] * d; ty = h.y + h.dir[1] * d; break; }
        }
      }
      if (tx == null || !this.libre(tx, ty) || Math.max(Math.abs(tx - h.x), Math.abs(ty - h.y)) > 8) return false;
      const p = this.ruta(h.x, h.y, (x, y) => x === tx && y === ty);
      if (!p) return false; // no atraviesa puertas cerradas
      this.emitir("humo", { x: h.x, y: h.y });
      h.x = h.px = tx; h.y = h.py = ty; h.paso = 1; h.ruta = []; h.meta = null;
      this.emitir("humo", { x: tx, y: ty });
      this.pisar();
    } else {
      const [dx, dy] = h.dir;
      let n = 0;
      h.ruta = []; h.meta = null;
      while (n < 6) {
        const x = h.x + dx, y = h.y + dy;
        if (!this.esSuelo(x, y) || (dx && dy && (!this.esSuelo(h.x + dx, h.y) || !this.esSuelo(h.x, h.y + dy)))) break;
        const o = this.cosas.get(this.k(x, y));
        if (o) {
          if (o.tipo === "puerta" || o.tipo === "rey") break;
          o.golpes = 1; this.golpearCosa(o);
          if (this.cosas.has(this.k(x, y))) break;
        }
        for (const b of this.bichos) if (b.x === x && b.y === y) this.golpearBicho(b);
        h.x = x; h.y = y; n++;
        this.pisar();
      }
      if (!n) return false;
      h.paso = 0; h.embiste = true;
      this.emitir("embestida", { x: h.x, y: h.y });
    }
    h.cd = HEROES[q].cd * Math.pow(0.8, this.nivel("reloj"));
    this.progreso("hab");
    return true;
  }

  elegirCarta(id) {
    if (!CARTAS[id] || this.nivel(id) >= CARTAS[id].max) return;
    this.e.cartas[id] = this.nivel(id) + 1;
    this.emitir("carta", { id });
  }

  ofrecer() {
    const ops = Object.keys(CARTAS).filter((k) => this.nivel(k) < CARTAS[k].max);
    const sal = [];
    while (sal.length < 3 && ops.length) {
      // la primera vez siempre se puede agrandar la bolsa
      const i = !sal.length && !this.nivel("bolsa") ? ops.indexOf("bolsa") : this.ent(0, ops.length - 1);
      sal.push(ops.splice(i, 1)[0]);
    }
    return sal;
  }

  /* ---------- efectos sobre el mundo ---------- */
  recoger(k, mo, forzado) {
    const h = this.h;
    if (mo.llave) {
      h.llave = true; this.monedas.delete(k);
      this.emitir("llave", { x: mo.x, y: mo.y });
      return 0;
    }
    if (mo.gema) {
      this.monedas.delete(k); this.e.gemas++;
      this.emitir("gema", { x: mo.x, y: mo.y, gema: mo.gema, n: this.e.gemas });
      if (this.e.gemas % 3 === 0) { this.emitir("joyas", {}); this.esparcir(mo.x, mo.y, 30); }
      return 0;
    }
    const hueco = this.capacidad - h.bolsa;
    if (hueco <= 0) {
      if (!forzado) this.avisar("llena", { x: h.x, y: h.y });
      return 0;
    }
    let n = Math.min(hueco, mo.v);
    mo.v -= n;
    if (!mo.v) this.monedas.delete(k);
    h.racha++; h.rachaT = 3;
    let extra = 0;
    if (h.racha && h.racha % 8 === 0) extra++;
    if (this.r() < 0.12 * this.nivel("caliz")) extra++;
    extra = Math.min(extra, hueco - n);
    h.bolsa += n + extra;
    this.e.recogidas += n + extra;
    this.e.mejorRacha = Math.max(this.e.mejorRacha, h.racha);
    this.progreso("racha", h.racha);
    this.emitir("moneda", { x: mo.x, y: mo.y, n: n + extra, extra, racha: h.racha });
    if (h.bolsa >= this.capacidad) this.emitir("llena", { x: h.x, y: h.y });
    return n + extra;
  }

  avisar(que, d) {
    if ((this.avisos[que] || 0) > this.e.tiempo) return;
    this.avisos[que] = this.e.tiempo + 4;
    this.emitir(que, d);
  }

  esparcir(x, y, total) { // monedas que saltan alrededor de una casilla
    let quedan = total;
    for (let radio = 0; radio <= 4 && quedan > 0; radio++) {
      for (let dy = -radio; dy <= radio && quedan > 0; dy++) for (let dx = -radio; dx <= radio && quedan > 0; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radio) continue;
        const nx = x + dx, ny = y + dy, k = this.k(nx, ny);
        if (!this.libre(nx, ny) || this.monedas.has(k) || !this.ruta(x, y, (a, b) => a === nx && b === ny, 60)) continue;
        const v = Math.min(quedan, radio < 2 ? 2 : 1);
        this.monedas.set(k, { x: nx, y: ny, v, t: 0.6, ox: x, oy: y });
        quedan -= v;
      }
    }
    if (quedan > 0) { // sin sitio: al montón de al lado
      const m = [...this.monedas.values()].find((m) => m.v && Math.hypot(m.x - x, m.y - y) < 4);
      if (m) m.v += quedan;
    }
  }

  golpearCosa(o) {
    const k = this.k(o.x, o.y), suerte = 1 + 0.3 * this.nivel("trebol");
    if (o.tipo === "rey") return;
    if (o.tipo === "puerta") {
      if (!this.h.llave) return this.avisar("cerrada", { x: o.x, y: o.y });
      this.cosas.delete(k); this.h.llave = false;
      return this.emitir("abrir", { x: o.x, y: o.y });
    }
    o.golpes--; o.temblor = 0.3;
    if (o.tipo === "mimico" && o.golpes > 0) {
      o.despierto = true;
      if (o.golpes === 2) this.morder(o, 3);
      return this.emitir("mimico", { x: o.x, y: o.y });
    }
    if (o.tipo === "cristal" && o.golpes > 0) {
      this.esparcir(o.x, o.y, 2);
      return this.emitir("picar", { x: o.x, y: o.y });
    }
    const base = { barril: this.ent(3, 6), cofre: this.ent(10, 15), mimico: this.ent(18, 24), cristal: this.ent(8, 12) }[o.tipo];
    this.cosas.delete(k);
    this.e.rotos++;
    this.progreso("rotos");
    this.emitir("romper", { x: o.x, y: o.y, tipo: o.tipo, n: Math.round(base * suerte) });
    this.esparcir(o.x, o.y, Math.round(base * suerte));
  }

  morder(quien, n) {
    const h = this.h;
    n = Math.ceil(n / (1 + this.nivel("sello")));
    n = Math.min(n, h.bolsa);
    h.aturdido = 0.45; h.ruta = []; h.meta = null; h.racha = 0;
    if (!n) return this.emitir("choque", { x: h.x, y: h.y, quien: quien.tipo, n: 0 });
    h.bolsa -= n;
    this.emitir("choque", { x: h.x, y: h.y, quien: quien.tipo, n });
    this.esparcir(h.x, h.y, n);
  }

  golpearBicho(b) {
    b.aturdido = b.tipo === "golem" ? 2 : 3.5;
    b.golpe = 0.3;
    b.ruta = null;
    this.progreso("golpes");
    if (b.dormido) { b.dormido = false; this.emitir("despierta", { x: b.x, y: b.y }); }
    const botin = b.botin;
    b.botin = 0;
    this.emitir("golpe", { x: b.x, y: b.y, tipo: b.tipo });
    if (botin) {
      if (b.fuga) this.bichos.splice(this.bichos.indexOf(b), 1);
      const premio = botin + 3;
      this.emitir("recuperar", { x: b.x, y: b.y, n: premio });
      this.esparcir(b.x, b.y, premio);
    }
    // sale disparado una casilla hacia atrás
    const dx = Math.sign(b.x - this.h.x), dy = Math.sign(b.y - this.h.y);
    if (this.libre(b.x + dx, b.y + dy) && b.tipo !== "golem") { b.px = b.x; b.py = b.y; b.x += dx; b.y += dy; b.paso = 0; }
  }

  pisar() {
    const h = this.h, k = this.k(h.x, h.y);
    if (this.pastos.delete(k)) {
      this.emitir("pasto", { x: h.x, y: h.y });
      this.progreso("pasto");
      if (this.r() < 0.45) this.esparcir(h.x, h.y, this.ent(1, 3));
    }
    const alcance = this.nivel("iman");
    for (const [mk, mo] of this.monedas) {
      if (mo.t > 0.25) continue;
      const d = Math.max(Math.abs(mo.x - h.x), Math.abs(mo.y - h.y));
      if (d <= alcance && (d === 0 || this.ruta(h.x, h.y, (a, b) => a === mo.x && b === mo.y, 80))) this.recoger(mk, mo);
    }
  }

  /* ---------- reloj ---------- */
  avanzar(dt) {
    if (this.e.fin) return;
    const h = this.h, e = this.e;
    e.tiempo += dt;
    h.cd = Math.max(0, h.cd - dt);
    h.turbo = Math.max(0, h.turbo - dt);
    h.golpe = Math.max(0, h.golpe - dt);
    if ((h.rachaT -= dt) <= 0) h.racha = 0;
    for (const mo of this.monedas.values()) if (mo.t > 0) {
      mo.t -= dt;
      if (mo.t <= 0 && mo.x === h.x && mo.y === h.y) this.recoger(this.k(mo.x, mo.y), mo);
    }
    for (const o of this.cosas.values()) if (o.temblor > 0) o.temblor -= dt;
    this.moverHeroe(dt);
    // la moneda que está bajo los pies (cayó encima, o ya hay sitio en la bolsa)
    const bajo = this.monedas.get(this.k(h.x, h.y));
    if (bajo && bajo.t <= 0 && h.paso >= 1 && (bajo.llave || bajo.gema || h.bolsa < this.capacidad)) this.recoger(this.k(h.x, h.y), bajo);
    this.moverBichos(dt);
    this.depositar(dt);
    this.mantener(dt);
  }

  moverHeroe(dt) {
    const h = this.h;
    if (h.aturdido > 0) { h.aturdido -= dt; return; }
    if (h.paso < 1) {
      h.paso += dt * this.velocidad * (h.embiste ? 1.4 : 1) / Math.max(1, Math.hypot(h.x - h.px, h.y - h.py));
      if (h.paso < 1) return;
      h.paso = 1; h.embiste = false;
      h.px = h.x; h.py = h.y;
    }
    // un bicho perseguido puede haberse movido
    const meta = h.meta;
    if (meta && meta.tipo) {
      if (Math.max(Math.abs(meta.x - h.x), Math.abs(meta.y - h.y)) <= 1) h.ruta = [];
      else {
        const p = this.ruta(h.x, h.y, (x, y) => Math.max(Math.abs(x - meta.x), Math.abs(y - meta.y)) <= 1);
        h.ruta = p || [];
        if (!p) h.meta = null;
      }
    }
    if (h.ruta.length) {
      const [x, y] = h.ruta.shift();
      if (this.cosas.has(this.k(x, y))) { h.ruta = []; h.meta = null; return; }
      h.px = h.x; h.py = h.y; h.x = x; h.y = y; h.paso = 0;
      h.dir = [Math.sign(x - h.px), Math.sign(y - h.py)];
      if (h.dir[0]) h.mira = h.dir[0];
      this.emitir("paso", { x: h.px, y: h.py });
      this.pisar();
      return;
    }
    if (meta) {
      if (Math.max(Math.abs(meta.x - h.x), Math.abs(meta.y - h.y)) > 1) { h.meta = null; return; }
      if (h.golpe > 0) return;
      h.golpe = 0.32;
      if (meta.x !== h.x) h.mira = Math.sign(meta.x - h.x);
      h.dir = [Math.sign(meta.x - h.x), Math.sign(meta.y - h.y)];
      if (meta.tipo) { this.golpearBicho(meta); h.meta = null; }
      else {
        const o = this.cosas.get(this.k(meta.x, meta.y));
        if (o) this.golpearCosa(o);
        if (!o || o.tipo === "rey" || o.tipo === "puerta" || !this.cosas.has(this.k(meta.x, meta.y))) h.meta = null;
      }
    }
  }

  moverBichos(dt) {
    const h = this.h;
    const vel = { rat: 2.2, crab: 2.6, thief: 3.3, goldthief: 3.8, skeleton: 1.7, bat: 3.4, monk: 2.4, golem: 1.3 };
    for (const b of this.bichos) {
      b.golpe = Math.max(0, b.golpe - dt);
      if (b.paso < 1) { b.paso = Math.min(1, b.paso + dt * vel[b.tipo]); continue; }
      b.px = b.x; b.py = b.y;
      if (b.aturdido > 0) { b.aturdido -= dt; continue; }
      if (b.dormido) continue;
      if ((b.espera -= dt) > 0) continue;
      const d = Math.max(Math.abs(b.x - h.x), Math.abs(b.y - h.y));
      const ladron = b.tipo === "thief" || b.tipo === "goldthief";
      if (ladron && !b.botin && d <= 1 && h.bolsa > 0) {
        const n = Math.max(1, Math.ceil((b.tipo === "goldthief" ? 8 : 5) / (1 + this.nivel("sello"))));
        b.botin = Math.min(n, h.bolsa);
        h.bolsa -= b.botin; e_robo(this, b);
        continue;
      }
      if (b.tipo === "bat") {
        const k = this.k(b.x, b.y), mo = this.monedas.get(k);
        if (mo && mo.v && mo.t <= 0 && b.botin < 8) { b.botin += mo.v; this.monedas.delete(k); this.emitir("murcielago", { x: b.x, y: b.y }); }
      }
      let paso = null;
      if (ladron && b.botin) paso = this.alejarse(b);
      else if (ladron && d < 7 && h.bolsa > 0) paso = (this.ruta(b.x, b.y, (x, y) => Math.max(Math.abs(x - h.x), Math.abs(y - h.y)) <= 1, 200) || [])[0];
      else if ((b.tipo === "crab" || b.tipo === "skeleton" || b.tipo === "golem") && d === 1 && this.r() < 0.3 && h.bolsa > 0) {
        b.golpe = 0.3; b.espera = 3;
        this.morder(b, b.tipo === "golem" ? 6 : 2);
        continue;
      }
      if (!paso) {
        if (this.r() < 0.35) { b.espera = 0.3 + this.r() * 0.9; continue; }
        const [dx, dy] = DIRS[this.ent(0, 7)];
        if (!dx || !dy || (this.esSuelo(b.x + dx, b.y) && this.esSuelo(b.x, b.y + dy))) paso = [b.x + dx, b.y + dy];
      }
      if (!paso) continue;
      const [x, y] = paso;
      if (!this.libre(x, y) || (x === h.x && y === h.y) || Math.max(Math.abs(x - this.m.rey.x), Math.abs(y - this.m.rey.y)) < 3) continue;
      if (x !== b.x) b.mira = Math.sign(x - b.x);
      b.x = x; b.y = y; b.paso = 0;
    }
  }

  alejarse(b) {
    const h = this.h;
    let mejor = null, d0 = -1;
    for (const [dx, dy] of DIRS) {
      const x = b.x + dx, y = b.y + dy;
      if (!this.libre(x, y) || (dx && dy && (!this.esSuelo(b.x + dx, b.y) || !this.esSuelo(b.x, b.y + dy)))) continue;
      // prefiere casillas lejanas y con salida
      const salidas = DIRS.reduce((n, [a, c]) => n + (this.libre(x + a, y + c) ? 1 : 0), 0);
      const d = Math.hypot(x - h.x, y - h.y) + salidas * 0.12 + this.r() * 0.3;
      if (d > d0) { d0 = d; mejor = [x, y]; }
    }
    return mejor;
  }

  depositar(dt) {
    const h = this.h, m = this.m, e = this.e;
    const cerca = Math.max(Math.abs(h.x - m.rey.x), Math.abs(h.y - m.rey.y)) <= 2 && h.paso >= 0.9;
    if (cerca && h.bolsa) h.entregando = true; // una vez lanzada la bolsa, vuela entera aunque te alejes
    if (!h.entregando || !h.bolsa) {
      h.entregando = false;
      if (h.dando) { this.emitir("entrego", { n: h.dando }); h.dando = 0; }
      return;
    }
    if ((h.deposito -= dt) > 0) return;
    h.deposito = 0.11;
    h.bolsa--; h.dando = (h.dando || 0) + 1;
    e.depositado++; e.total++;
    this.emitir("depositar", { x: h.x, y: h.y, n: h.dando });
    if (e.depositado % 10 === 0) this.emitir("diez", { n: e.depositado });
    if (e.total >= e.premioEn) {
      e.premioEn += e.total < 200 ? 80 : e.total < 700 ? 130 : 170;
      const ops = this.ofrecer();
      if (ops.length) this.emitir("premio", { ops });
    }
    if (e.depositado >= this.cam.meta) {
      this.emitir("entrego", { n: h.dando });
      h.dando = 0;
      this.emitir("camara", { n: e.camara });
      if (e.camara === CAMARAS.length - 1) { e.fin = true; this.emitir("final", {}); }
      else { e.camara++; e.depositado = 0; this.montar(); }
    }
  }

  /* que nunca falten monedas y que pasen cosas */
  mantener(dt) {
    const c = this.cam, e = this.e;
    let suelto = 0;
    for (const m of this.monedas.values()) suelto += m.v || 0;
    const faltan = c.meta - e.depositado - this.h.bolsa;
    if (faltan > 0 && suelto < Math.min(faltan, 18)) {
      this.sembrar(Math.min(faltan + 4, 45) - suelto);
      this.emitir("oleada", {});
    }
    // un ladrón dorado pasa cargado: hay medio minuto para atraparlo
    if (e.camara > 0 && (this.fugaEn -= dt) <= 0) {
      this.fugaEn = 80 + this.r() * 40;
      this.nuevoBicho("goldthief", this.m.salas.filter((s) => !s.boveda && !s.trono));
      const b = this.bichos[this.bichos.length - 1];
      b.botin = 20 + e.camara * 2; b.fuga = 32;
      this.emitir("fuga", { x: b.x, y: b.y });
    }
    for (let i = this.bichos.length - 1; i >= 0; i--) {
      const b = this.bichos[i];
      if (b.fuga && (b.fuga -= dt) <= 0) { this.bichos.splice(i, 1); if (this.h.meta === b) this.h.meta = null; this.emitir("escapo", { x: b.x, y: b.y }); }
    }
    if (!this.mision && (this.misionEn -= dt) <= 0) {
      const ops = MISIONES.filter((q) => !q.pasto || this.pastos.size >= q.n);
      this.mision = Object.assign({ va: 0 }, ops[this.ent(0, ops.length - 1)]);
      this.emitir("mision", { texto: this.mision.texto });
    }
    if ((this.lluviaEn -= dt) <= 0) {
      this.lluviaEn = (c.lluvia || 75) + this.r() * 45;
      const salas = this.m.salas.filter((s) => !s.boveda && !s.trono);
      const s = salas[this.ent(0, salas.length - 1)];
      for (let i = 0; i < 9; i++) {
        const p = this.casillaEnSala(s);
        this.monedas.set(this.k(p.x, p.y), { x: p.x, y: p.y, v: 2, t: 0.8 + i * 0.12, cae: true });
      }
      this.emitir("lluvia", { x: s.cx, y: s.cy });
    }
  }

  guardar() { return JSON.parse(JSON.stringify(this.e)); }
}

function e_robo(j, b) {
  j.e.robadas += b.botin;
  j.h.racha = 0;
  b.espera = 0.55; // se ríe un momento antes de correr: ahí se le puede atrapar
  j.emitir("robo", { x: b.x, y: b.y, n: b.botin, quien: b.tipo });
}

if (typeof module !== "undefined") module.exports = { Juego, CAMARAS, HEROES, CARTAS, DIRS, generar };
