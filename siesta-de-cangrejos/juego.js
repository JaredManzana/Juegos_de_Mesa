// Siesta de Cangrejos: buscaminas tranquilo en la playa
"use strict";
const $ = s => document.querySelector(s);
const NIVELES = [{ a: 9, b: 9, n: 10 }, { a: 14, b: 10, n: 24 }, { a: 18, b: 12, n: 40 }];
const COLOR_NUM = ["", "#1363b8", "#1f7a2e", "#c4262e", "#5b2a93", "#8a3b12", "#0d7377", "#222", "#555"];
const lienzo = $("#juego"), cx = lienzo.getContext("2d");
const IMG = {};
for (const n of "arena agua brillo cangrejo pescador gaviota pez barco faro palmeras bandera chispas luz".split(" ")) { IMG[n] = new Image(); IMG[n].src = "img/" + n + ".png?v=1"; }

let W = 0, H = 0, dpr = 1, ancho = true;
let T = 32, OX = 0, OY = 0, MAR = 80;            // casilla, esquina del tablero y borde del mar
let G = null;                                     // partida
let modoBandera = false, t0 = performance.now(), reloj = 0, ultimo = 0;
const parts = [], andantes = [];                  // partículas y cangrejos despiertos
const pes = { x: -60, y: -60, tx: -60, ty: -60, cava: 0, espera: 0, mira: 1, paso: 0 };
const gaviotas = [], peces = [];
let pista = null, temblor = 0;

const azar = (a, b) => a + Math.random() * (b - a);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------- partida
function nueva(nivel) {
  const d = NIVELES[nivel];
  const [cols, filas] = ancho ? [d.a, d.b] : [d.b, d.a];
  G = { nivel, cols, filas, n: d.n, puestos: false, fin: false, despiertos: 0,
    celdas: Array.from({ length: cols * filas }, (_, i) => ({ mina: false, num: 0, abierta: false, marca: false, t: 0, marcaT: 0 })) };
  andantes.length = 0; parts.length = 0; pista = null;
  $("#panel").hidden = true; $("#menu").hidden = true; $("#hud").hidden = false;
  ponModo(false); medir(); cuenta();
  G.celdas.forEach((c, i) => c.aparece = reloj + (i % cols + (i / cols | 0)) * .018);
  pes.x = pes.tx = OX - T * .8; pes.y = pes.ty = OY + G.filas * T - T / 2;
  try { localStorage.setItem("siesta_nivel", nivel); } catch (e) { /* sin guardado */ }
}
function vecinas(i) {
  const x = i % G.cols, y = i / G.cols | 0, r = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const a = x + dx, b = y + dy;
    if ((dx || dy) && a >= 0 && b >= 0 && a < G.cols && b < G.filas) r.push(b * G.cols + a);
  }
  return r;
}
function sembrar(primera) {
  const libre = new Set([primera, ...vecinas(primera)]);
  const bolsa = G.celdas.map((_, i) => i).filter(i => !libre.has(i));
  for (let k = 0; k < G.n && bolsa.length; k++) G.celdas[bolsa.splice(Math.random() * bolsa.length | 0, 1)[0]].mina = true;
  G.celdas.forEach((c, i) => c.num = vecinas(i).filter(j => G.celdas[j].mina).length);
  G.puestos = true; G.t0 = Date.now();
}
const centro = i => [OX + (i % G.cols + .5) * T, OY + ((i / G.cols | 0) + .5) * T];

function abrir(i) {
  const c = G.celdas[i];
  if (c.abierta || c.marca) return;
  if (!G.puestos) sembrar(i);
  if (c.mina) return despertar(i);
  const cola = [[i, 0]]; let abiertas = 0;
  c.abierta = true;
  while (cola.length) {                            // en ondas, para que se vea como una ola
    const [j, p] = cola.shift(), d = G.celdas[j];
    d.t = reloj + p * .035; abiertas++;
    const [x, y] = centro(j); polvo(x, y, abiertas < 30 ? 5 : 1, p * .035);
    if (!d.num) for (const k of vecinas(j)) { const e = G.celdas[k]; if (!e.abierta && !e.marca && !e.mina) { e.abierta = true; cola.push([k, p + 1]); } }
  }
  sonar("trample", .45, abiertas > 8 ? .8 : 1.15);
  if (abiertas > 8) sonar("amb_splash_1", .35, 1.2, .1);
}
function tocar(i) {
  if (!G || G.fin) return;
  const c = G.celdas[i];
  if (G.ocupado) return;
  pista = null;
  if (c.abierta) {                                 // destapar alrededor de un número completo
    if (!c.num) return;
    const v = vecinas(i), puestas = v.filter(j => G.celdas[j].marca || (G.celdas[j].abierta && G.celdas[j].mina)).length;
    const resto = v.filter(j => !G.celdas[j].abierta && !G.celdas[j].marca);
    if (puestas !== c.num || !resto.length) return;
    irA(i);
    for (const j of resto) { abrir(j); if (G.ocupado) break; }
  } else if (modoBandera) marcar(i);
  else if (!c.marca) { irA(i); abrir(i); }
  comprobar(); cuenta();
}
function marcar(i) {
  if (!G || G.fin || G.ocupado) return;
  const c = G.celdas[i];
  if (c.abierta) return;
  c.marca = !c.marca; c.marcaT = reloj; pista = null;
  const [x, y] = centro(i);
  polvo(x, y + T * .3, 6);
  sonar(c.marca ? "item" : "click", .5, c.marca ? 1.2 : .9);
  if (navigator.vibrate) navigator.vibrate(18);
  cuenta();
}
function despertar(i) {
  const c = G.celdas[i], [x, y] = centro(i);
  c.abierta = true; c.t = reloj; G.despiertos++; G.ocupado = true; temblor = .35;
  andantes.push({ x, y, casa: i, nace: reloj, fiesta: false, fase: azar(0, 6) });
  polvo(x, y, 16); chispa(x, y - T * .4, 8, 3);
  sonar("puff", .7, .9); sonar("amb_splash_1", .6, .8, .05);
  cuenta();
  const partida = G;
  setTimeout(() => { if (G === partida) panel("¡Despertaste un cangrejo!", "Tranqui: se estira, bosteza y ya.", "Arrullarlo y seguir", () => dormir(G.celdas.indexOf(c)), "Playa nueva", () => nueva(G.nivel)); }, 650);
}
function dormir(i) {
  const k = andantes.findIndex(a => a.casa === i);
  if (k >= 0) andantes.splice(k, 1);
  const c = G.celdas[i], [x, y] = centro(i);
  c.abierta = false; c.marca = true; c.marcaT = reloj;     // queda señalado con banderita
  chispa(x, y, 8, 5); sonar("item", .4, .8);
  $("#panel").hidden = true; G.ocupado = false; comprobar(); cuenta();
}
function comprobar() {
  if (G.fin || !G.puestos || G.ocupado) return;
  if (G.celdas.some(c => !c.mina && !c.abierta)) return;
  if (G.celdas.some(c => c.mina && c.abierta)) return;     // primero se arrulla al despierto
  G.fin = true;
  if (window.Cuenta && G.t0) Cuenta.guardar("siesta-de-cangrejos", { resultado: "record", puntaje: Math.max(3, Math.round((Date.now() - G.t0) / 100) / 10), modo: ["pequena", "mediana", "grande"][G.nivel], extra: { despertados: G.despiertos } });
  G.celdas.forEach((c, i) => {
    if (!c.mina) return;
    c.marca = false;
    const [x, y] = centro(i);
    andantes.push({ x, y, casa: i, nace: reloj + .3 + andantes.length * .08, fiesta: true, fase: azar(0, 6) });
  });
  cuenta();
  setTimeout(() => sonar("levelup", .5), 300);
  let total = 1;
  try { total = 1 + (+localStorage.getItem("siesta_playas") || 0); localStorage.setItem("siesta_playas", total); } catch (e) { /* sin guardado */ }
  const sinDespertar = G.despiertos ? "Toda la arena quedó destapada." : "¡Y no despertaste a ninguno!";
  setTimeout(() => { if (G.fin) panel("Playa en calma", sinDespertar + " Playas cuidadas: " + total + ".", "Otra playa", () => nueva(G.nivel), "Cambiar tamaño", menu); }, 1900);
}
function panel(titulo, texto, a, fa, b, fb) {
  $("#pTitulo").textContent = titulo; $("#pTexto").textContent = texto;
  $("#pUno").textContent = a; $("#pUno").onclick = fa;
  $("#pDos").textContent = b; $("#pDos").onclick = fb;
  $("#panel").hidden = false;
}
function cuenta() { $("#faltan").textContent = G.fin ? 0 : G.n - G.celdas.filter(c => c.marca).length; }
function pedirPista() {
  if (!G || G.fin || G.ocupado) return;
  if (!G.puestos) { const i = (G.filas >> 1) * G.cols + (G.cols >> 1); return senalar(i); }
  // una casilla segura pegada a lo ya destapado
  const seguras = G.celdas.map((c, i) => i).filter(i => !G.celdas[i].abierta && !G.celdas[i].mina);
  const cerca = seguras.filter(i => vecinas(i).some(j => G.celdas[j].abierta && !G.celdas[j].mina));
  const lista = cerca.length ? cerca : seguras;
  if (lista.length) senalar(lista[Math.random() * lista.length | 0]);
}
function senalar(i) {
  const c = G.celdas[i];
  if (c.marca) { c.marca = false; cuenta(); }
  pista = { i, t: reloj };
  sonar("badge", .35, 1.4);
}

// ---------------- efectos
function polvo(x, y, n, en = 0) {
  for (let k = 0; k < n && parts.length < 500; k++) parts.push({ x: x + azar(-T * .25, T * .25), y: y + azar(-T * .1, T * .3), vx: azar(-T, T), vy: azar(-T * 1.7, -T * .2), g: T * 4.5, t: -en, dur: azar(.35, .65), r: azar(T * .04, T * .1), color: Math.random() < .5 ? "#f7dc95" : "#caa25c" });
}
function chispa(x, y, tipo, n) {
  for (let k = 0; k < n; k++) parts.push({ x: x + azar(-T * .5, T * .5), y: y + azar(-T * .4, T * .3), vx: azar(-T * .3, T * .3), vy: azar(-T * 1.1, -T * .5), g: 0, t: -k * .08, dur: azar(.8, 1.3), r: T * .22, tipo });
}
function irA(i) {
  const [x, y] = centro(i);
  // se para en la orilla del tablero, a la altura de la casilla, para no tapar los números
  if (ancho) { pes.tx = OX - T * .75; pes.ty = Math.max(OY + T / 2, Math.min(OY + G.filas * T - T / 2, y)); }
  else { pes.tx = Math.max(OX + T / 2, Math.min(OX + G.cols * T - T / 2, x)); pes.ty = OY + G.filas * T + T * .7; }
  pes.destino = x; pes.cava = .45; pes.espera = 0;
}

// ---------------- medidas
function medir() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
  const antes = ancho;
  ancho = W >= H;
  document.body.className = ancho ? "ancho" : "alto";
  if (G && antes !== ancho && (G.cols > G.filas) !== ancho && G.cols !== G.filas) girar();
  const cols = G ? G.cols : 9, filas = G ? G.filas : 9;
  const libreW = ancho ? W - 2 * Math.max(108, W * .13) : W - 16;
  const libreH = ancho ? H - 16 : H - 76 - 92;
  let t = Math.floor(Math.min(libreW / cols, libreH / filas, 64));
  const multiplo = Math.floor(t * dpr / 16) * 16 / dpr;     // múltiplo del dibujo, para que se vea nítido
  if (multiplo >= t * .9) t = multiplo;
  T = Math.max(14, t);
  OX = Math.round((W - cols * T) / 2 * dpr) / dpr;
  OY = Math.round((ancho ? (H - filas * T) / 2 : 74 + (libreH - filas * T) / 2) * dpr) / dpr;
  MAR = ancho ? Math.max(46, OX - T * 1.6) : Math.max(56, Math.min(OY - T * .3, H * .2));
  document.body.style.setProperty("--borde", OX + "px");
  document.body.classList.toggle("estrecho", ancho && OX < 170);
  if (G) { pes.x = pes.tx = ancho ? OX - T * .75 : OX + T; pes.y = pes.ty = ancho ? OY + filas * T - T / 2 : OY + filas * T + T * .7; }
}
function girar() {
  const { cols, filas, celdas } = G, nuevas = [];
  for (let y = 0; y < cols; y++) for (let x = 0; x < filas; x++) nuevas[y * filas + x] = celdas[x * cols + y];
  const pos = i => (i % cols) * filas + (i / cols | 0);
  for (const a of andantes) a.casa = pos(a.casa);
  if (pista) pista.i = pos(pista.i);
  G.cols = filas; G.filas = cols; G.celdas = nuevas;
}

// ---------------- dibujo
function spr(img, sx, sy, sw, sh, x, y, w, h, espejo) {
  if (!img.complete || !img.naturalWidth) return;
  if (espejo) { cx.save(); cx.translate(x + w, y); cx.scale(-1, 1); cx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); cx.restore(); }
  else cx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
function sombra(x, y, rx) { cx.fillStyle = "#0003"; cx.beginPath(); cx.ellipse(x, y, rx, rx * .35, 0, 0, 7); cx.fill(); }

const orilla = p => MAR + Math.sin(p * .021 + reloj * .9) * 5 + Math.sin(p * .057 - reloj * 1.3) * 2.5 + Math.sin(reloj * .55) * 7;
function franjaMar(extra) {
  cx.beginPath();
  if (ancho) { cx.moveTo(0, 0); for (let y = 0; y <= H + 10; y += 10) cx.lineTo(orilla(y) + extra, y); cx.lineTo(0, H); }
  else { cx.moveTo(0, 0); for (let x = 0; x <= W + 10; x += 10) cx.lineTo(x, orilla(x) + extra); cx.lineTo(W, 0); }
  cx.closePath();
}
let arenaCv = null, arenaClave = "", monton = null, montonClave = "";
function playa() {
  const paso = 48, clave = W + "x" + H + "@" + dpr, lista = IMG.arena.complete && IMG.arena.naturalWidth;
  if (lista && (!arenaCv || arenaClave !== clave)) {      // la arena de fondo no se mueve: se dibuja una vez y se pega entera
    arenaClave = clave; arenaCv = document.createElement("canvas"); arenaCv.width = Math.round(W * dpr); arenaCv.height = Math.round(H * dpr);
    const a = arenaCv.getContext("2d"); a.setTransform(dpr, 0, 0, dpr, 0, 0); a.imageSmoothingEnabled = false;
    for (let y = 0; y < H; y += paso) for (let x = 0; x < W; x += paso) {
      const h = hash(x / paso, y / paso), k = h > .965 ? 1 : h > .94 ? 2 : h > .91 ? 4 : 0;
      a.drawImage(IMG.arena, k * 16, 0, 16, 16, x, y, paso + .5, paso + .5);
    }
  }
  if (arenaCv) cx.drawImage(arenaCv, 0, 0, W, H);
  else for (let y = 0; y < H; y += paso) for (let x = 0; x < W; x += paso) {
    const h = hash(x / paso, y / paso), k = h > .965 ? 1 : h > .94 ? 2 : h > .91 ? 4 : 0;
    spr(IMG.arena, k * 16, 0, 16, 16, x, y, paso + .5, paso + .5);
  }
  // arena mojada, mar y espuma que van y vienen
  franjaMar(24); cx.fillStyle = "#9a7a3c40"; cx.fill();
  franjaMar(12); cx.fillStyle = "#fff7"; cx.fill();
  cx.save(); franjaMar(3); cx.clip();
  const f = (reloj * 6 | 0) % 8, q = 64;
  const lim = MAR + 30, xmax = ancho ? Math.min(W, lim) : W, ymax = ancho ? H : Math.min(H, lim);   // el mar solo ocupa una franja: no se dibuja el resto
  for (let y = -q; y < ymax; y += q) for (let x = -q; x < xmax; x += q) spr(IMG.agua, f * 32, 0, 32, 32, x, y, q + .5, q + .5);
  cx.globalAlpha = .35;
  const dx = (reloj * 9) % 128, dy = Math.sin(reloj * .6) * 8;
  for (let y = -128; y < ymax; y += 128) for (let x = -128; x < xmax; x += 128) spr(IMG.brillo, 0, 0, 64, 64, x + dx, y + dy, 128, 128);
  cx.globalAlpha = 1;
  cx.restore();
}
function vidaDelMar(dt) {
  const largo = ancho ? H : W;
  // barco meciéndose
  const bx = ancho ? MAR * .42 : W * .73, by = ancho ? H * .3 + Math.sin(reloj * .23) * H * .05 : MAR * .45;
  const b = Math.min(84, MAR * .75);
  cx.save(); cx.translate(bx, by + Math.sin(reloj * 1.6) * 3); cx.rotate(Math.sin(reloj * 1.1) * .05);
  spr(IMG.barco, 0, 0, 32, 32, -b / 2, -b / 2, b, b); cx.restore();
  // peces que saltan
  if (Math.random() < dt * .22 && peces.length < 2) {
    const p = azar(.1, .9) * largo, m = azar(.2, .7) * MAR;
    peces.push({ x: ancho ? m : p, y: ancho ? p : m, t: 0, k: Math.random() * 3 | 0, dir: Math.random() < .5 ? -1 : 1 });
  }
  for (let i = peces.length - 1; i >= 0; i--) {
    const p = peces[i]; p.t += dt * 1.1;
    if (p.t >= 1) { peces.splice(i, 1); continue; }
    const x = p.x + p.dir * (p.t - .5) * 40, y = p.y - Math.sin(p.t * Math.PI) * 26;
    cx.save(); cx.translate(x, y); cx.scale(p.dir, 1); cx.rotate(-.8 + p.t * 1.6);
    spr(IMG.pez, (p.k * 2 + ((p.t * 8 | 0) % 2)) * 16, 0, 16, 16, -14, -14, 28, 28); cx.restore();
    if (p.t < .15 || p.t > .85) { cx.strokeStyle = "#fff9"; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(p.x + p.dir * (p.t < .5 ? -20 : 20), p.y + 6, 10, 3, 0, 0, 7); cx.stroke(); }
  }
}
function adornos() {
  const s = Math.max(2, Math.min(4, Math.round(Math.min(W, H) / 200)));
  // palmeras y faro en las esquinas de la derecha
  const palma = (x, y, k) => {
    sombra(x + 8 * s, y + 15 * s, 8 * s);
    spr(IMG.palmeras, k * 16, 0, 16, 16, x, y, 16 * s, 16 * s);
    cx.save(); cx.translate(x + 8 * s, y + 3 * s); cx.rotate(Math.sin(reloj * 1.2 + k * 2) * .07);
    spr(IMG.palmeras, k * 16, 16, 16, 16, -8 * s, -13 * s, 16 * s, 16 * s); cx.restore();
  };
  const fx = faroPos(s);
  spr(IMG.faro, 0, 0, 16, 48, fx[0], fx[1], 16 * s, 48 * s);
  if (ancho) { palma(W - 18 * s, H - 18 * s, 0); palma(W - 34 * s, H - 14 * s, 2); palma(MAR + 24, -2 * s, 1); }
  else { palma(2, H - 18 * s, 0); palma(W - 17 * s, H - 17 * s, 2); }
}
const faroPos = s => ancho ? [W - 88 - 17 * s, -6 * s] : [6, Math.max(4, MAR - 50 * s)];

function gaviotear(dt) {
  if (gaviotas.length < 3 && Math.random() < dt * .25) {
    const izq = Math.random() < .5;
    const sx = ancho ? azar(MAR + 14, Math.max(MAR + 20, OX - 40)) : azar(30, W - 30);
    const sy = ancho ? azar(H * .15, H * .9) : azar(MAR + 16, Math.max(MAR + 20, OY - 24));
    gaviotas.push({ x: izq ? -40 : W + 40, y: azar(0, H * .4), sx, sy, t: 0, suelo: azar(5, 11), v: azar(90, 130), fuera: false });
  }
  for (let i = gaviotas.length - 1; i >= 0; i--) {
    const g = gaviotas[i]; g.t += dt;
    const d = Math.hypot(g.sx - g.x, g.sy - g.y);
    let f, volando = d > 3;
    if (volando) {
      const v = Math.min(d, g.v * dt);
      g.mira = g.sx > g.x ? 1 : -1;
      g.x += (g.sx - g.x) / d * v; g.y += (g.sy - g.y) / d * v;
      f = 4 + (g.t * 7 | 0) % 4;
    } else {
      if (g.fuera) { gaviotas.splice(i, 1); continue; }
      g.suelo -= dt; f = [0, 0, 1, 0, 2, 0, 1, 3][(g.t * 1.6 | 0) % 8];
      if (g.suelo < 0) { g.fuera = true; g.sx = g.mira > 0 ? W + 60 : -60; g.sy = azar(-40, H * .3); }
    }
    const s = 34, alto = volando ? Math.min(30, d * .15) : 0;
    sombra(g.x, g.y + s * .35, s * .3);
    spr(IMG.gaviota, f * 16, 0, 16, 16, g.x - s / 2, g.y - s / 2 - alto, s, s, g.mira < 0);
  }
}

function casillas() {
  const bw = G.cols * T, bh = G.filas * T;
  cx.fillStyle = "#0004"; cx.fillRect(OX - 3, OY - 1, bw + 8, bh + 8);
  cx.fillStyle = "#8a6634"; cx.fillRect(OX - 4, OY - 4, bw + 8, bh + 8);
  cx.textAlign = "center"; cx.textBaseline = "middle";
  cx.font = "900 " + Math.round(T * .62) + "px 'Trebuchet MS', Verdana, sans-serif";
  const b = Math.max(2, Math.round(T * .09));
  for (let i = 0; i < G.celdas.length; i++) {
    const c = G.celdas[i], x = OX + (i % G.cols) * T, y = OY + (i / G.cols | 0) * T;
    const ap = c.abierta ? Math.max(0, Math.min(1, (reloj - c.t) / .22)) : 0;
    if (ap > 0) {                                  // arena mojada con su número
      spr(IMG.arena, 0, 0, 16, 16, x, y, T, T);
      cx.fillStyle = "#8d6a3659"; cx.fillRect(x, y, T, T);
      cx.fillStyle = "#0002"; cx.fillRect(x, y, T, b); cx.fillRect(x, y, b, T);
      if (c.num && !c.mina) {
        const e = ap < 1 ? .4 + ap * .6 + Math.sin(ap * Math.PI) * .35 : 1;
        cx.save(); cx.translate(x + T / 2, y + T * .54); cx.scale(e, e);
        cx.lineWidth = Math.max(2.5, T * .13); cx.lineJoin = "round"; cx.strokeStyle = "#fff6dc"; cx.strokeText(c.num, 0, 0);
        cx.fillStyle = COLOR_NUM[c.num]; cx.fillText(c.num, 0, 0); cx.restore();
      }
    }
    if (ap < 1) {                                  // montoncito de arena seca
      const n = c.aparece ? Math.max(0, Math.min(1, (reloj - c.aparece) / .25)) : 1;
      if (n <= 0) continue;
      const e = (1 - ap) * (n < 1 ? n + Math.sin(n * Math.PI) * .12 : 1);
      if (ap === 0 && e === 1 && IMG.arena.complete && IMG.arena.naturalWidth) {   // montoncito quieto: ya dibujado, se pega de una vez
        if (!monton || montonClave !== T + "@" + dpr + "@" + b) {
          montonClave = T + "@" + dpr + "@" + b; monton = document.createElement("canvas"); monton.width = Math.round(T * dpr); monton.height = Math.round(T * dpr);
          const m = monton.getContext("2d"); m.setTransform(dpr, 0, 0, dpr, 0, 0); m.imageSmoothingEnabled = false;
          const s0 = T - 1, p0 = .5;
          m.drawImage(IMG.arena, 0, 0, 16, 16, p0, p0, s0, s0);
          m.fillStyle = "#fff3b844"; m.fillRect(p0, p0, s0, s0);
          m.fillStyle = "#fffbe0cc"; m.fillRect(p0, p0, s0, b); m.fillRect(p0, p0, b, s0);
          m.fillStyle = "#a9762fdd"; m.fillRect(p0, p0 + s0 - b, s0, b); m.fillRect(p0 + s0 - b, p0, b, s0);
        }
        cx.drawImage(monton, x, y, T, T);
      } else {
      const s = (T - 1) * e, px = x + (T - s) / 2, py = y + (T - s) / 2 - ap * T * .25;
      spr(IMG.arena, 0, 0, 16, 16, px, py, s, s);
      cx.fillStyle = "#fff3b844"; cx.fillRect(px, py, s, s);
      cx.fillStyle = "#fffbe0cc"; cx.fillRect(px, py, s, b * e); cx.fillRect(px, py, b * e, s);
      cx.fillStyle = "#a9762fdd"; cx.fillRect(px, py + s - b * e, s, b * e); cx.fillRect(px + s - b * e, py, b * e, s);
      }
    }
    if (c.marca && !c.abierta) {
      const m = Math.min(1, (reloj - c.marcaT) / .28), cae = (1 - m) * T * .7;
      sombra(x + T * .45, y + T * .84, T * .24);
      cx.save(); cx.translate(x + T * .5, y + T * .88 - cae); cx.rotate(Math.sin(reloj * 3 + i) * .06);
      spr(IMG.bandera, 0, 0, 16, 16, -T * .46, -T * .84, T * .9, T * .9); cx.restore();
    }
  }
  const ix = raton.i;
  if (ix >= 0 && !G.fin && $("#panel").hidden && ix < G.celdas.length) {
    cx.strokeStyle = "#fff"; cx.lineWidth = 2; cx.strokeRect(OX + (ix % G.cols) * T + 1, OY + (ix / G.cols | 0) * T + 1, T - 2, T - 2);
  }
  if (raton.i >= 0 && raton.abajo && !raton.hecho && raton.tactil) {   // anillo del toque largo
    const [x, y] = centro(raton.i), p = Math.min(1, (performance.now() - raton.desde) / LARGO);
    if (p > .25) { cx.strokeStyle = "#fff"; cx.lineWidth = 5; cx.beginPath(); cx.arc(x, y, T * .85, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); cx.stroke(); }
  }
}
function cangrejos(dt) {
  for (const a of andantes) {
    const e = reloj - a.nace;
    if (e < 0) continue;
    const [hx, hy] = centro(a.casa);
    const sale = Math.min(1, e / .35), salto = Math.sin(sale * Math.PI) * T * .8;
    const lado = Math.sin(e * 2.2 + a.fase) * T * .16;
    let f = e < .35 ? 8 : Math.floor(e * 9) % 8;
    if (!a.fiesta && (e % 2.4) > 1.8) f = 8 + Math.floor(e * 6) % 2;
    const s = T * 1.15 * (.4 + .6 * sale);
    const brinco = a.fiesta && e > .35 ? Math.abs(Math.sin(e * 6 + a.fase)) * T * .2 : 0;
    a.x = hx + (e > .35 ? lado : 0); a.y = hy;
    sombra(a.x, a.y + T * .34, T * .32 * sale);
    spr(IMG.cangrejo, f * 16, 0, 16, 16, a.x - s / 2, a.y - s / 2 - salto - brinco, s, s);
    if (a.fiesta && Math.random() < dt * .35) chispa(a.x, a.y - T * .5, Math.random() < .5 ? 10 : 8, 1);
  }
}
function pescador(dt) {
  if (!G) return;
  const d = Math.hypot(pes.tx - pes.x, pes.ty - pes.y), s = Math.max(30, T * 1.25);
  let f, mira = pes.mira;
  if (d > 1.5) {
    const v = Math.min(d, Math.max(T * 6, d * 7) * dt);
    if (Math.abs(pes.tx - pes.x) > 1) pes.mira = mira = pes.tx > pes.x ? 1 : -1;
    pes.x += (pes.tx - pes.x) / d * v; pes.y += (pes.ty - pes.y) / d * v;
    f = 2 + (reloj * 12 | 0) % 4;
    pes.paso += dt; if (pes.paso > .1) { pes.paso = 0; polvo(pes.x, pes.y + s * .35, 2); }
  } else if (pes.cava > 0) {
    pes.cava -= dt; mira = pes.mira = pes.destino > pes.x ? 1 : -1;
    f = 6 + Math.min(2, (.45 - pes.cava) / .15 | 0);
  } else f = (reloj * 1.4 | 0) % 6 === 5 ? 1 : 0;
  sombra(pes.x, pes.y + s * .42, s * .28);
  spr(IMG.pescador, f * 12, 0, 12, 16, pes.x - s * .375, pes.y - s / 2, s * .75, s, mira < 0);
}
function efectos(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt;
    if (p.t < 0) continue;
    if (p.t > p.dur) { parts.splice(i, 1); continue; }
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    cx.globalAlpha = 1 - (p.t / p.dur) ** 2;
    if (p.tipo) spr(IMG.chispas, p.tipo * 8, 0, 8, 8, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    else { cx.fillStyle = p.color; cx.fillRect(p.x, p.y, p.r, p.r); }
  }
  cx.globalAlpha = 1;
}
function senal() {
  if (!pista || !G || G.celdas[pista.i].abierta) return;
  const [x, y] = centro(pista.i), e = reloj - pista.t, k = Math.min(1, e / .7), s = Math.max(30, T);
  const suave = 1 - (1 - k) ** 3;
  const gx = -40 + (x + 40) * suave, gy = y - T * .8 - (1 - suave) * H * .3 + Math.sin(e * 4) * 4;
  cx.strokeStyle = "#fff"; cx.lineWidth = 3; cx.globalAlpha = .55 + Math.sin(e * 7) * .45;
  cx.strokeRect(x - T / 2 + 2, y - T / 2 + 2, T - 4, T - 4); cx.globalAlpha = 1;
  spr(IMG.gaviota, (4 + (e * 7 | 0) % 4) * 16, 0, 16, 16, gx - s / 2, gy - s / 2, s, s);
}
// día y noche (vuelta de 4 minutos), nubes que pasan, llovizna de vez en cuando, faro y luciérnagas
const gotas = Array.from({ length: 70 }, () => [Math.random(), Math.random(), azar(.7, 1.2)]);
function cielo() {
  const fase = ((reloj + 20) % 240) / 240;
  const suaviza = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  const noche = suaviza(.56, .68, fase) * (1 - suaviza(.9, .99, fase));
  const tarde = suaviza(.45, .56, fase) * (1 - suaviza(.6, .7, fase));
  AU.noche = noche > .5;
  // sombras de nubes
  for (let k = 0; k < 3; k++) {
    const x = ((reloj * (7 + k * 3) + k * 520) % (W + 700)) - 350, y = H * (.2 + k * .3);
    const g = cx.createRadialGradient(x, y, 0, x, y, 190);
    g.addColorStop(0, "#1b355018"); g.addColorStop(1, "#1b355000");
    cx.fillStyle = g; cx.fillRect(x - 190, y - 190, 380, 380);
  }
  if (tarde > 0) { cx.fillStyle = "rgba(255,120,40," + tarde * .16 + ")"; cx.fillRect(0, 0, W, H); }
  // llovizna suave cerca de cada quinto minuto
  const lluvia = suaviza(20, 30, (reloj + 150) % 300) * (1 - suaviza(55, 68, (reloj + 150) % 300));
  if (lluvia > 0) {
    cx.strokeStyle = "rgba(210,235,255," + lluvia * .4 + ")"; cx.lineWidth = 1.5; cx.beginPath();
    for (const [a, b, v] of gotas) { const y = ((b + reloj * v * .9) % 1) * H, x = ((a - reloj * .06) % 1 + 1) % 1 * W; cx.moveTo(x, y); cx.lineTo(x - 3, y + 11); }
    cx.stroke();
  }
  if (noche <= 0) return;
  cx.fillStyle = "rgba(12,28,82," + noche * .3 + ")"; cx.fillRect(0, 0, W, H);
  const s = Math.max(2, Math.min(4, Math.round(Math.min(W, H) / 200))), f = faroPos(s), lx = f[0] + 8 * s, ly = f[1] + 7 * s;
  cx.save(); cx.globalCompositeOperation = "lighter";
  cx.globalAlpha = noche * (.55 + Math.sin(reloj * 2) * .15);
  spr(IMG.luz, 0, 0, 58, 60, lx - 22 * s, ly - 22 * s, 44 * s, 44 * s);
  for (let k = 0; k < 14; k++) {                  // luciérnagas
    const x = (hash(k, 1) * W + Math.sin(reloj * .5 + k) * 40), y = hash(k, 2) * H + Math.cos(reloj * .7 + k * 3) * 30;
    cx.globalAlpha = noche * Math.max(0, Math.sin(reloj * 2.2 + k * 1.7));
    cx.fillStyle = "#ffe98a"; cx.fillRect(x, y, 3, 3);
    spr(IMG.luz, 0, 0, 58, 60, x - 9, y - 9, 21, 21);
  }
  cx.restore();
}

function cuadro(ahora) {
  const dt = Math.min(.05, (ahora - ultimo) / 1000 || 0); ultimo = ahora;
  reloj = (ahora - t0) / 1000;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.imageSmoothingEnabled = false;
  if (temblor > 0) { temblor -= dt; cx.translate(Math.sin(reloj * 90) * temblor * 9, 0); }
  playa(); vidaDelMar(dt); adornos(); gaviotear(dt);
  if (G) { casillas(); cangrejos(dt); pescador(dt); }
  efectos(dt); cielo(); senal();
  requestAnimationFrame(cuadro);
}

// ---------------- dedo y ratón
const LARGO = 380;
const raton = { i: -1, abajo: false, hecho: false, tactil: false, desde: 0, x: 0, y: 0, reloj: 0, id: null };
function celdaEn(x, y) {
  if (!G) return -1;
  const a = Math.floor((x - OX) / T), b = Math.floor((y - OY) / T);
  return a >= 0 && b >= 0 && a < G.cols && b < G.filas ? b * G.cols + a : -1;
}
function soltar() { clearTimeout(raton.reloj); raton.abajo = false; raton.id = null; if (raton.tactil) raton.i = -1; }
lienzo.addEventListener("pointerdown", e => {
  iniciarAudio();
  if (raton.abajo) { raton.hecho = true; return soltar(); }      // dos dedos: nada
  raton.tactil = e.pointerType !== "mouse";
  const i = celdaEn(e.clientX, e.clientY);
  if (e.button === 2) { if (i >= 0) marcar(i); return; }
  if (e.button !== 0 || i < 0) return;
  Object.assign(raton, { i, abajo: true, hecho: false, desde: performance.now(), x: e.clientX, y: e.clientY, id: e.pointerId });
  if (raton.tactil) raton.reloj = setTimeout(() => { raton.hecho = true; marcar(i); }, LARGO);
});
addEventListener("pointermove", e => {
  if (raton.abajo) {
    if (e.pointerId === raton.id && Math.hypot(e.clientX - raton.x, e.clientY - raton.y) > Math.max(16, T * .6)) { raton.hecho = true; clearTimeout(raton.reloj); }
  } else if (e.pointerType === "mouse") { raton.tactil = false; raton.i = e.target === lienzo ? celdaEn(e.clientX, e.clientY) : -1; }
});
addEventListener("pointerup", e => {
  if (!raton.abajo || e.pointerId !== raton.id) return;
  if (!raton.hecho && celdaEn(e.clientX, e.clientY) === raton.i) tocar(raton.i);
  soltar();
});
addEventListener("pointercancel", () => { raton.hecho = true; soltar(); });
addEventListener("contextmenu", e => e.preventDefault());

// ---------------- botones y menú
function ponModo(v) { modoBandera = v; $("#bModo").classList.toggle("on", v); $("#bModo span").textContent = v ? "Marcando" : "Marcar"; }
let avisoReloj = 0;
function aviso(t) { const a = $("#aviso"); a.textContent = t; a.hidden = false; clearTimeout(avisoReloj); avisoReloj = setTimeout(() => a.hidden = true, 2600); }
function menu() {
  $("#aviso").hidden = true; $("#menu").hidden = false;
  if (G && G.fin) $("#panel").hidden = true;
  $("#bVolver").hidden = !G || G.fin || !G.puestos;
}
function etiquetas() { $("#bMusica").textContent = "Música: " + (AU.musica ? "sí" : "no"); $("#bSonido").textContent = "Sonidos: " + (AU.sonido ? "sí" : "no"); }

document.addEventListener("click", e => { iniciarAudio(); if (e.target.closest("button")) sonar("click", .5); });
for (const b of document.querySelectorAll("#niveles button")) b.onclick = () => { nueva(+b.dataset.n); if (!localStorageLee("siesta_playas")) aviso("Toca donde quieras: la primera siempre es segura."); };
function localStorageLee(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
$("#bVolver").onclick = () => $("#menu").hidden = true;
$("#bMenu").onclick = menu;
$("#bNueva").onclick = () => nueva(G.nivel);
$("#bPista").onclick = pedirPista;
$("#bModo").onclick = () => { ponModo(!modoBandera); if (modoBandera) aviso("Ahora cada toque pone una banderita."); };
$("#bMusica").onclick = () => { AU.musica = !AU.musica; guardarAudio(); etiquetas(); };
$("#bSonido").onclick = () => { AU.sonido = !AU.sonido; guardarAudio(); etiquetas(); };
$("#bAyuda").onclick = () => $("#ayuda").hidden = !$("#ayuda").hidden;
addEventListener("keydown", e => {
  if (!G || !$("#menu").hidden) return;
  if (e.key === "f" || e.key === "F") ponModo(!modoBandera);
  if (e.key === "r" || e.key === "R") nueva(G.nivel);
  if (e.key === "Escape") menu();
});
addEventListener("resize", medir);
$("#volver").hidden = location.protocol === "file:";   // en la página publicada, vuelve a la portada
etiquetas(); medir(); requestAnimationFrame(cuadro);
