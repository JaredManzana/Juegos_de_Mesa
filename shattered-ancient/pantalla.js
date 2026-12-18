// Shattered Ancient: dibujo, interfaz y controles. Licencia GPLv3, ver LEEME.md
"use strict";

const cv = document.getElementById("c"), lienzoPantalla = cv.getContext("2d");
let g = lienzoPantalla;   // cambia un momento para pintar en capas aparte (el minimapa)

// ------------------------------------------------------------ recursos
const IMG = {};
let pendientes = 0;
for (const n of ["tiles", "water", "items", "font", ...ORDEN_CLASES.filter(c => !CLASES[c].cuerpo), "rat", "gnoll", "shaman", "slime", "crab", "goo", "bat", "snake", "skeleton", "ghoul", "monk", "wraith", "king", "elemental", "necromancer", "imp", "warlock", "wandmaker", "shopkeeper", "succubus", "crystal_guardian", "thief", "tengu", "dm100", "guard", "piranha", "ratking", "gnoll_guard", "gnoll_geomancer", "blacksmith", "undead", "swarm", "ripper", "eye", "statue", "dm200", "spinner", "brute", "scorpio", "golem", "sheep", "pylon", "spire", "feat", "bosque", "wfeat", "arboles", "over", "barril", "carpet", "flag", "portal", "logo-oscuro"]) {
  const im = new Image();
  pendientes++;
  im.onload = im.onerror = () => { if (--pendientes === 0 && typeof listo === "function") listo(); };
  im.src = "img/" + n + (n === "logo-oscuro" ? ".svg" : ".png");
  IMG[n] = im;
}

// ------------------------------------------------------------ ajustes guardados
const ACCIONES = [["arriba", "Arriba", "KeyW"], ["abajo", "Abajo", "KeyS"], ["izq", "Izquierda", "KeyA"], ["der", "Derecha", "KeyD"],
  ["h0", "Habilidad 1", "KeyQ"], ["h1", "Habilidad 2", "KeyE"], ["h2", "Habilidad 3", "KeyR"], ["h3", "Definitiva", "KeyF"],
  ["o0", "Objeto 1", "Digit2"], ["o1", "Objeto 2", "Digit3"], ["o2", "Objeto 3", "Digit4"], ["o3", "Objeto 4", "KeyZ"], ["o4", "Objeto 5", "KeyX"], ["o5", "Objeto 6", "KeyC"],
  ["tp", "Portal", "Digit5"], ["tienda", "Tienda", "KeyB"], ["rapida", "Compra rapida", "KeyN"], ["chat", "Mensajes", "KeyK"], ["fijar", "Cambiar blanco", "KeyG"], ["senalar", "Senalar", "KeyT"], ["tropas", "Mis controladas", "KeyV"], ["centrar", "Mi heroe", "Space"], ["todas", "Todas mis tropas", "Digit1"], ["alternar", "Alternar tropas", "Tab"], ["marcador", "Ver a todos", "Backquote"]];
const teclasDeFabrica = () => Object.fromEntries(ACCIONES.map(a => [a[0], a[2]]));
const ajustes = { volM: .7, volS: 1, completa: true, nombre: "", teclas: teclasDeFabrica(), pos: {}, zoom: 1, auto: true, v: 4 };
try {
  const g0 = JSON.parse(localStorage.getItem("sa-ajustes") || "{}");
  if (g0.v !== 4) { delete g0.teclas; g0.v = 4; }   // las teclas cambiaron: se empieza de las nuevas
  if (g0.teclas && g0.teclas.senalar === "KeyV") delete g0.teclas.senalar;   // V ahora elige tus tropas
  Object.assign(ajustes, g0, { teclas: Object.assign(teclasDeFabrica(), g0.teclas), pos: g0.pos || {} });
} catch (_) {}
function guardar() { try { localStorage.setItem("sa-ajustes", JSON.stringify(ajustes)); } catch (_) {} }
const nombreTecla = c => c === "Backquote" ? "Barra" : c.replace("Key", "").replace("Digit", "").replace("Space", "Espacio").replace("Arrow", "").replace("Left", " izq").replace("Right", " der").replace("Numpad", "Num ");

const ultimo = {};
// grabaciones sueltas (golpes, clics): salen del mismo mezclador que lo demas, sin retraso
function sonar(n, vol = .5) {
  const t = performance.now();
  if (!ajustes.volS || !ac || ac.state !== "running" || !CRUDOS[n] || t - (ultimo[n] || 0) < 90) return;
  ultimo[n] = t;
  tocarBuffer(CRUDOS[n], vol, 0, n.startsWith("hit") || n.startsWith("atk") ? .9 + Math.random() * .2 : 1, n.startsWith("hit") || n.startsWith("atk") ? 0 : 1);
}

// ------------------------------------------------------------ letra del juego
function lienzo(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
const tintes = {};
// sitio de cada letra en la hoja agrandada (con un hueco para que no se mezclen)
const SITIO = []; let anchoHoja = 0;
LETRA.forEach((l, i) => { if (l) { SITIO[i] = anchoHoja + 1; anchoHoja += l[1] + 2; } });
function hojaDeColor(color, n) {
  const clave = color + n;
  if (!tintes[clave]) {
    const base = lienzo(IMG.font.width, 8), b = base.getContext("2d");
    b.drawImage(IMG.font, 0, 0);
    b.globalCompositeOperation = "multiply"; b.fillStyle = color; b.fillRect(0, 0, base.width, 8);
    b.globalCompositeOperation = "destination-in"; b.drawImage(IMG.font, 0, 0);
    const c = lienzo(anchoHoja * n, 8 * n), x = c.getContext("2d");
    x.imageSmoothingEnabled = false;
    LETRA.forEach((l, i) => { if (l) x.drawImage(base, l[0], 0, l[1], 8, SITIO[i] * n, 0, l[1] * n, 8 * n); });
    tintes[clave] = c;
  }
  return tintes[clave];
}
const anchoTexto = s => [...String(s)].reduce((a, ch) => a + (ch === " " ? 3 : (LETRA[ch.charCodeAt(0) - 33] || [0, 3])[1] - 1), 1);
const TIRAS = new Map(), VISTOS = new Map();
function tiraDeTexto(s, color, n) {
  const clave = n + color + "|" + s;
  let c = TIRAS.get(clave);
  if (!c) {
    const hoja = hojaDeColor(color, n);
    let ancho = 1;
    for (const ch of s) { const l = LETRA[ch.charCodeAt(0) - 33]; ancho += ch === " " || !l ? 3 : l[1] - 1; }
    c = lienzo(ancho * n, 8 * n);
    const m = c.getContext("2d"); m.imageSmoothingEnabled = false;
    let x = 0;
    for (const ch of s) {
      const i = ch.charCodeAt(0) - 33, l = LETRA[i];
      if (ch === " " || !l) { x += 3; continue; }
      m.drawImage(hoja, SITIO[i] * n, 0, l[1] * n, 8 * n, x * n, 0, l[1] * n, 8 * n);
      x += l[1] - 1;
    }
    TIRAS.set(clave, c);
    if (TIRAS.size > 700) TIRAS.delete(TIRAS.keys().next().value);
  }
  return c;
}
function texto(s, x, y, color = WHITE, centro = false, k = 1) {
  s = String(s);
  const T = g.getTransform(), ex = Math.abs(T.a) || 1;
  let px = ex * k;                                          // pixeles de pantalla por cada pixel de la letra
  if (Math.abs(px - Math.round(px)) < .13 && px > .9) { px = Math.round(px); k = px / ex; }
  if (centro) x -= anchoTexto(s) * k / 2;
  const n = Math.max(1, Math.min(8, Math.ceil(px - .01)));
  if (T.a > 0 && T.d > 0) { x = (Math.round(T.a * x + T.e) - T.e) / T.a; y = (Math.round(T.d * y + T.f) - T.f) / T.d; }
  if (!s) return;
  const antes = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = px !== n;
  if (/\d/.test(s) && !(VISTOS.has(n + color + "|" + s) || (VISTOS.set(n + color + "|" + s, 1), VISTOS.size > 3000 && VISTOS.clear(), false))) {   // un texto con números se pega entero (tira) desde la segunda vez que se repite; los que cambian cada cuadro siguen letra a letra
    const hoja = hojaDeColor(color, n);
    for (const ch of s) {
      const i = ch.charCodeAt(0) - 33, l = LETRA[i];
      if (ch === " " || !l) { x += 3 * k; continue; }
      g.drawImage(hoja, SITIO[i] * n, 0, l[1] * n, 8 * n, x, y, l[1] * k, 8 * k);
      x += (l[1] - 1) * k;
    }
  } else {
    const tira = tiraDeTexto(s, color, n);
    g.drawImage(tira, x, y, tira.width / n * k, 8 * k);
  }
  g.imageSmoothingEnabled = antes;
}

// ------------------------------------------------------------ animaciones (los mismos cuadros que usa Shattered)
const ANIM = {
  heroe: { quieto: [2, [0, 0, 0, 1, 0, 0, 1, 1]], correr: [1, [2, 3, 4, 5, 6, 7]], atacar: [1, [13, 14, 15, 0]], morir: [9, [8, 9, 10, 11, 12, 11]] },
  rat: { quieto: [2, [0, 0, 0, 1]], correr: [1, [6, 7, 8, 9, 10]], atacar: [1, [2, 3, 4, 5, 0]], morir: [10, [11, 12, 13, 14]] },
  shaman: { quieto: [2, [0, 0, 0, 1, 0, 0, 1, 1]], correr: [1, [4, 5, 6, 7]], atacar: [1, [2, 3, 0]], morir: [10, [8, 9, 10]] },
  gnoll: { quieto: [2, [0, 0, 0, 1, 0, 0, 1, 1]], correr: [1, [4, 5, 6, 7]], atacar: [1, [2, 3, 0]], morir: [10, [8, 9, 10]] },
  slime: { quieto: [3, [0, 1, 1, 0]], correr: [1, [0, 2, 3, 3, 2, 0]], atacar: [1, [2, 3, 4, 6, 5]], morir: [10, [0, 5, 6, 7]] },
  crab: { quieto: [3, [0, 1, 0, 2]], correr: [1, [3, 4, 5, 6]], atacar: [1, [7, 8, 9]], morir: [10, [10, 11, 12, 13]] },
  goo: { quieto: [6, [2, 1, 0, 0, 1]], correr: [1, [3, 2, 1, 2]], atacar: [1, [8, 9, 10]], morir: [8, [5, 6, 7]] },
  bat: { quieto: [6, [0, 1]], correr: [1, [0, 1]], atacar: [1, [2, 3, 0, 1]], morir: [9, [4, 5, 6]] },
  snake: { quieto: [3, [0, 0, 1, 1]], correr: [1, [4, 5, 6, 7]], atacar: [1, [8, 9, 10, 9, 0]], morir: [9, [11, 12, 13]] },
  skeleton: { quieto: [3, [0, 0, 0, 0, 1, 2, 3]], correr: [1, [4, 5, 6, 7, 8, 9]], atacar: [1, [14, 15, 16]], morir: [9, [10, 11, 12, 13]] },
  spinner: { quieto: [3, [0, 0, 0, 1, 0, 1]], correr: [1, [0, 2, 0, 3]], atacar: [1, [0, 4, 5, 0]], morir: [9, [6, 7, 8, 9]] },
  brute: { quieto: [2, [0, 0, 0, 1, 0, 0, 1, 1]], correr: [1, [4, 5, 6, 7]], atacar: [1, [2, 3, 0]], morir: [9, [8, 9, 10]] },
  scorpio: { quieto: [3, [0, 0, 0, 1, 2, 1, 2]], correr: [1, [5, 5, 6, 6]], atacar: [1, [0, 3, 4]], morir: [9, [7, 8, 9, 10]] },
  golem: { quieto: [2, [0, 0, 1, 1]], correr: [1, [2, 3, 4, 5]], atacar: [1, [6, 7, 8]], morir: [8, [10, 11, 12, 13]] },
};
const FILA = 6;   // la armadura propia de cada clase
// de donde sale el dibujo de cada heroe
const CUERPO = cls => CLASES[cls].cuerpo || { hoja: cls, fw: 12, fh: 15, fila: FILA, anim: ANIM.heroe };
function figuraHeroe(cls, fr, x, y, o) { const c = CUERPO(cls); figura(c.hoja, fr, c.fw, c.fh, c.fila, x, y, o); }
// la cabeza, para los retratos
function retrato(cls, x, y, w, h) { const c = CUERPO(cls), l = Math.min(c.fw, c.fh - 3); g.drawImage(IMG[c.hoja], (c.anim.quieto[1][0]) * c.fw + Math.floor((c.fw - l) / 2), c.fila * c.fh, l, l, x, y, w, h); }
function cuadroDe(u, a) {
  if (u.tAtq > 0) { const l = a.atacar[1]; return l[Math.min(l.length - 1, Math.floor((.36 - u.tAtq) / .36 * l.length))]; }
  if (u.quieto < .09) { const l = a.correr[1]; return l[Math.floor(u.pasos / 4.2) % l.length]; }
  const l = a.quieto[1];
  return l[Math.floor(J.t * a.quieto[0] + u.x) % l.length];
}
// siluetas de color para contorno de equipo y destello al recibir golpe
const siluetas = {};
function silueta(nombre, color) {
  const k = nombre + color;
  if (!siluetas[k]) {
    const im = IMG[nombre], c = lienzo(im.width, im.height), x = c.getContext("2d");
    x.drawImage(im, 0, 0);
    x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    siluetas[k] = c;
  }
  return siluetas[k];
}
// convertido en oveja por la Guadana, o girando en el tornado de Eul
function oveja(u, x, y, col) { figura("sheep", Math.floor(J.t * 7) % 4, 16, 15, 0, x, y, { dir: u.dir, borde: col }); }
function tornado(x, y) { for (let i = 0; i < 5; i++) ovalo(x + Math.sin(J.t * 14 + i) * 3, y - 2 - i * 5, 5 + i * 2, 2 + i * .5, "rgba(210,235,255,.75)"); }
// dibuja un cuadro apoyado en (x, y): x centro, y pies
function figura(nombre, fr, fw, fh, fila, x, y, o = {}) {
  const k = o.k || 1;
  g.save();
  g.translate(x, y);
  if (o.giro) g.rotate(o.giro);
  g.scale((o.dir || 1) * k * (o.ancho || 1), k * (o.alto || 1));
  if (o.alfa !== undefined) g.globalAlpha = o.alfa;
  const sx = fr * fw, sy = fila * fh, dx = -Math.floor(fw / 2), dy = -fh;
  if (o.borde) {
    const s = silueta(nombre, o.borde);
    for (const [ox, oy] of [[-.6, 0], [.6, 0], [0, -.6], [0, .6]]) g.drawImage(s, sx, sy, fw, fh, dx + ox, dy + oy, fw, fh);
  }
  g.drawImage(IMG[nombre], sx, sy, fw, fh, dx, dy, fw, fh);
  if (o.destello > 0) { g.globalAlpha = Math.min(1, o.destello * 7) * (o.alfa === undefined ? 1 : o.alfa); g.drawImage(silueta(nombre, "#ffffff"), sx, sy, fw, fh, dx, dy, fw, fh); }
  g.restore();
}

// ------------------------------------------------------------ dibujo del mundo
let W = 800, H = 366, kw = 2, ku = 1.5, VW = 400, UIW = 534, AL = 244;
function medir() {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  W = cv.width = Math.round(cv.clientWidth * d);
  H = cv.height = Math.round(cv.clientHeight * d);
  VH = Math.round(183 * ajustes.zoom); kw = H / VH; VW = W / kw;
  ku = modoPC ? Math.min(H / 300, W / 560) : Math.min(H / 244, W / 470); UIW = W / ku; AL = H / ku;
}
addEventListener("resize", medir);

const niebla = document.createElement("canvas"), ng = niebla.getContext("2d");
let yo = null, inspecto = 0, marcador = false;
let marcaAlcance = 0;
const fx = { libre: null, chat: [], alertas: [], efectos: [], textos: [], cuerpos: [], temblor: 0, aviso: "", tAviso: 0, camX: null, camY: 0 };
const visible = u => veEquipo(yo.team, u);

function ovalo(x, y, rx, ry, color, relleno, grosor = 1) {
  g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, 7);
  if (relleno) { g.fillStyle = color; g.fill(); } else { g.strokeStyle = color; g.lineWidth = grosor; g.stroke(); }
}
function caja(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
// circulos de pixeles (un cuadrito por pixel del mundo, como los sprites). trazo: rayitas; fase: para que giren
const GUARDADOS = new Map(), PEDIDOS = new Set();
function guardado(clave, w, h, pinta, ya) {
  let c = GUARDADOS.get(clave);
  if (!c) {
    // lo que solo se pide una vez no vale la pena: se guarda a la segunda
    if (!ya && !PEDIDOS.has(clave)) { PEDIDOS.add(clave); if (PEDIDOS.size > 4000) PEDIDOS.clear(); return null; }
    c = lienzo(w, h);
    const antes = g; g = c.getContext("2d"); pinta(); g = antes;
    GUARDADOS.set(clave, c);
    if (GUARDADOS.size > 1500) GUARDADOS.delete(GUARDADOS.keys().next().value);
  }
  return c;
}
function anilloPx(x, y, rx, ry, color, grosor = 1, trazo = 0, fase = 0, desde = 0, hasta = 6.2832) {
  const redondo = v => v > 18 ? Math.round(v / 3) * 3 : Math.round(Math.max(0, v));   // los aros grandes van de 3 en 3: no se nota
  const a = redondo(rx), b = redondo(ry);
  if (desde !== 0 || hasta !== 6.2832 || a > 200 || b > 200) return anilloDirecto(x, y, rx, ry, color, grosor, trazo, fase, desde, hasta);
  const f = trazo ? Math.floor((((fase % 2) + 2) % 2) * 4) / 4 : 0, m = Math.ceil(grosor) + 1;
  const hecho = guardado("a" + a + "," + b + "," + color + "," + grosor + "," + trazo + "," + f, 2 * (a + m), 2 * (b + m), () => anilloDirecto(a + m, b + m, a, b, color, grosor, trazo, f, 0, 6.2832));
  if (!hecho) return anilloDirecto(x, y, rx, ry, color, grosor, trazo, fase, desde, hasta);
  g.drawImage(hecho, Math.round(x) - a - m, Math.round(y) - b - m);
}
function anilloDirecto(x, y, rx, ry, color, grosor, trazo, fase, desde, hasta) {
  const r = Math.max(rx, ry, 1), n = Math.ceil(r * (hasta - desde) * 1.3);
  g.fillStyle = color;
  let antes = "";
  for (let i = 0; i <= n; i++) {
    const a = desde + (hasta - desde) * i / n;
    if (trazo && Math.floor((a * r) / trazo + fase) % 2 !== 0) continue;
    const px = Math.round(x + Math.cos(a) * rx - grosor / 2), py = Math.round(y + Math.sin(a) * ry - grosor / 2), k = px + "," + py;
    if (k === antes) continue;
    antes = k; g.fillRect(px, py, grosor, grosor);
  }
}
function discoPx(x, y, rx, ry, color) {
  const a = Math.round(rx), b = Math.round(ry);
  if (a < 7 || a > 200 || b < 0 || b > 200) return discoDirecto(x, y, rx, ry, color);
  const hecho = guardado("d" + a + "," + b + "," + color, 2 * a + 1, 2 * b + 1, () => discoDirecto(a, b, a, b, color));
  if (!hecho) return discoDirecto(x, y, rx, ry, color);
  g.drawImage(hecho, Math.round(x) - a, Math.round(y) - b);
}
function discoDirecto(x, y, rx, ry, color) {
  g.fillStyle = color;
  const cx = Math.round(x), cy = Math.round(y), alto = Math.round(ry);
  for (let j = -alto; j <= alto; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (alto + .5)) ** 2))); g.fillRect(cx - w, cy + j, 2 * w + 1, 1); }
}
// hasta donde llega tu golpe: rayitas que giran y cuatro puntas
function alcancePx(x, y, r) {
  discoPx(x, y, r, r, "rgba(255,90,60,.10)");
  anilloPx(x, y + 1, r, r, "rgba(40,6,4,.75)", 2, 5, J.t * 4);
  anilloPx(x, y, r, r, "#ff8a50", 2, 5, J.t * 4);
  const X = Math.round(x), Y = Math.round(y), R = Math.round(r);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 0; i < 3; i++)
    caja(X + dx * (R - 3 - i) - (dy ? i : 0), Y + dy * (R - 3 - i) - (dx ? i : 0), dy ? 2 * i + 1 : 1, dx ? 2 * i + 1 : 1, "#ffd090");
}

function dibujarHeroe(u) {
  const col = u.team === 0 ? ALLY : ENEMY, x = u.x, y = u.y, cu = CUERPO(u.cls);
  ovalo(x, y - 1, 7, 3, "rgba(0,0,0,.45)", true);
  ovalo(x, y - 1, 9 + Math.sin(J.t * 5) * .4, 4, u === yo ? GOLD : col);
  const p = pose(u);
  const vuela = u.tAire > 0 ? 14 + Math.sin(J.t * 9) * 2 : 0;
  const hondo = !vuela && "~gr".includes(celda(x, y)) ? 3 : 0;
  if (vuela) tornado(x, y);
  if (u.tOveja > 0) oveja(u, x, y - vuela, col);
  else figuraHeroe(u.cls, cuadroDe(u, cu.anim), x + p.dx, y + p.dy - vuela + hondo, { borde: col, dir: vuela ? (Math.floor(J.t * 12) % 2 ? 1 : -1) : u.dir, alto: p.sy, ancho: p.sx, giro: p.giro, destello: u.golpe, alfa: u.tInv > 0 ? .4 : u.tEtereo > 0 ? .55 : 1 });
  if (hondo) { caja(x - 7, y - 2, 14, 4, "rgba(60,150,180,.6)"); ovalo(x, y - 1, 8 + Math.sin(J.t * 5 + x), 2.5, "rgba(230,250,255,.8)"); }
  if (u.tBkb > 0) ovalo(x, y - 8, 10, 12, "#ffd040", false, 1.2);
  if (u.escudo > 0) { ovalo(x, y - 7, 10, 11, "rgba(127,200,255,.25)", true); ovalo(x, y - 7, 10 + Math.sin(J.t * 9) * .5, 11, "#7fc8ff"); }
  if (u.cura > 0) for (let i = 0; i < 3; i++) { const f = (J.t * 1.6 + i / 3) % 1; caja(x - 6 + i * 5, y - 4 - f * 14, 1, 3, "#70ff80"); caja(x - 7 + i * 5, y - 3 - f * 14, 3, 1, "#70ff80"); }
  if (u.portal > 0) { const f = 1 - u.portal / 2.5; for (let i = 0; i < 3; i++) ovalo(x, y - 2 - ((J.t * 2 + i / 3) % 1) * 16, 9, 3, "rgba(128,208,255,.8)"); caja(x - 10, y + 4, 20 * f, 2, "#80d0ff"); }
  if (u.stun > 0) for (let i = 0; i < 3; i++) caja(x + Math.cos(J.t * 7 + i * 2.1) * 7, y - 18 + Math.sin(J.t * 7 + i * 2.1) * 2, 2, 2, "#ffe060");
  caja(x - 16, y - 25, 31, 8, "#000");
  caja(x - 15, y - 24, 7, 6, col);
  g.save(); g.translate(x - 11.5, y - 24); g.scale(.7, .75); texto(u.lv, 0, 0, WHITE, true); g.restore();
  choque(u, 9);
  barraVida(u, x - 7, y - 24, 21, 3, u.team ? "#de3830" : "#54d64a");
  for (let v = 200; v < u.max; v += 200) caja(x - 7 + 21 * v / u.max, y - 24, .5, 3, "#000");
  caja(x - 7, y - 20, 21 * u.mana / u.maxMana, 2, "#508cf5");
  if (u.corazon) caja(x - 2, y - 30, 4, 4, "#e03050");
  if (u !== yo) { g.save(); g.translate(x, y + 3); g.scale(.6, .65); texto(u.nombre, 0, 0, col, true); g.restore(); }
  if (u.tHabla > 0) {
    const a = anchoTexto(u.habla) * .75 + 8;
    caja(x - a / 2 - 1, y - 40, a + 2, 11, "#000"); caja(x - a / 2, y - 39, a, 9, "#e8e6d8");
    g.save(); g.translate(x, y - 38); g.scale(.75, .9); texto(u.habla, 0, 0, "#404040", true); g.restore();
  }
}
// las cabezas de los que Goo se llevo, flotando dentro
function dentroDeGoo(u) {
  J.heroes.filter(h => h.tragado === u.id).forEach((h, i) => {
    const x = u.x - 8 + i % 3 * 8 + Math.sin(J.t * 3 + i * 2) * 2, y = u.y - 14 - (i / 3 | 0) * 7 + Math.cos(J.t * 4 + i) * 2;
    g.globalAlpha = .75; retrato(h.cls, x - 4, y - 4, 8, 8); g.globalAlpha = 1;
  });
}
function dibujarTropa(u) {
  const col = u.team === 0 ? ALLY : u.team === 1 ? ENEMY : NEUTRAL, x = u.x, y = u.y, k = u.jefe ? 1.5 : u.grande ? 1.25 : u.spr === "goo" ? .75 : 1;
  ovalo(x, y - 1, 6 * k, 2.5 * k, "rgba(0,0,0,.45)", true);
  const p = pose(u);
  const nace = u.nace > 0 ? 1 - u.nace * 2 : 1;
  const late = u.jefe && u.tAtq <= 0 ? 1 + Math.sin(J.t * 4) * .08 : 1;
  const vuela = u.tAire > 0 ? 14 : 0;
  if (vuela) tornado(x, y);
  if (u.tOveja > 0) oveja(u, x, y - vuela, col);
  else figura(u.spr, cuadroDe(u, ANIM[u.spr]), u.fw, u.fh, 0, x + p.dx, y + p.dy - vuela,
    { dir: u.spr === "goo" ? 1 : u.dir, k, alto: late * Math.max(.2, nace) * p.sy, ancho: p.sx * (2 - late), giro: u.jefe ? 0 : p.giro, borde: col, destello: u.golpe });
  choque(u, u.fh * k * .55);
  if (u.jefe) dentroDeGoo(u);
  if (u.stun > 0) for (let i = 0; i < 2; i++) caja(x + Math.cos(J.t * 7 + i * 3.1) * 5, y - u.fh * k - 6, 2, 2, "#ffe060");
  const an = u.jefe ? 36 : 12;
  caja(x - an / 2 - 1, y - u.fh * k - 4, an + 2, 3, "#000");
  barraVida(u, x - an / 2, y - u.fh * k - 3, an, 1, u.team === yo.team && u.hp < u.max * .5 ? "#c0ffc0" : col);
}
// pega el cuadro (c, f) de una hoja, centrado en cx y apoyado en base
function sello(m, img, c, f, cx, base, w = 16, h = w) { m.drawImage(img, c * 16, f * 16, 16, 16, Math.round(cx - w / 2), Math.round(base - h), w, h); }
const TINTES = {};
function tinte(nombre, color) { return TINTES[nombre + color] || (TINTES[nombre + color] = tenir(IMG[nombre], color)); }
const bandera = team => team ? tinte("flag", "rgba(210,40,60,.62)") : IMG.flag;
function dibujarCuartel(u) {
  const col = u.team === 0 ? ALLY : ENEMY, x = u.x, y = u.y;
  ovalo(x, y - 1, 15, 5, "rgba(20,22,20,.8)", true);
  if (u.hp <= 0) { sello(g, IMG.wfeat, 8, 17, x - 7, y); sello(g, IMG.wfeat, 9, 17, x + 7, y + 1); sello(g, IMG.wfeat, 11, 21, x, y + 2); return; }
  const t = u.golpe > 0 ? Math.sin(J.t * 80) : 0;
  const muros = u.team ? tinte("tiles", "rgba(110,20,50,.35)") : IMG.tiles;
  sello(g, muros, 8, 3, x + t, y);                                                 // la puerta del cuartel
  sello(g, bandera(u.team), 0, 0, x + 2, y - 16);                                  // con su estandarte
  caja(x - 13, y - 40, 26, 4, "#000"); caja(x - 12, y - 39, 24 * u.hp / u.max, 2, col);
}
function dibujarEstructura(u) {
  if (u.tipo === "cuartel") return dibujarCuartel(u);
  const col = u.team === 0 ? ALLY : ENEMY, cristal = u.tipo === "base", x = u.x, y = u.y;
  ovalo(x, y - 1, cristal ? 30 : 10, cristal ? 11 : 4, "rgba(30,32,30,.9)", true);
  ovalo(x, y - 1, cristal ? 30 : 10, cristal ? 11 : 4, col);
  if (u.hp <= 0) { sello(g, IMG.wfeat, 8, 17, x - 4, y + 1); sello(g, IMG.wfeat, 10, 17, x + 5, y + 2); return; }
  const tiembla = u.golpe > 0 ? Math.sin(J.t * 80) * 1.6 : 0;
  const tiro = u.tAtq > 0 ? Math.sin(corta((.36 - u.tAtq) / .36) * Math.PI) : 0;   // retroceso al disparar
  if (cristal) {
    const flota = Math.sin(J.t * 2 + u.team * 3) * 1.5;
    ovalo(x, y - 36, 42, 46, u.team ? "rgba(255,150,60,.12)" : "rgba(90,190,255,.12)", true);
    const dano = u.hp < u.max * .33 ? 3 : u.hp < u.max * .66 ? 2 : u.hp < u.max ? 1 : 0;
    g.drawImage(IMG.spire, dano * 30, u.team ? 82 : 0, 30, 41, x - 30 + tiembla, y - 80 + flota, 60, 82);
  } else {
    g.drawImage(IMG.pylon, 11, 0, 11, 20, x - 8 + tiembla - tiro, y - 29 + tiro * 3, 16 + tiro * 2, 30 - tiro * 3);
    if (tiro) { g.globalAlpha = tiro * .7; discoPx(x, y - 30, 3 + tiro * 7, 3 + tiro * 7, u.team ? "#ff9070" : "#b0e8ff"); g.globalAlpha = 1; }
    ovalo(x, y - 30, 3 + Math.sin(J.t * 4), 3 + Math.sin(J.t * 4), u.team ? "rgba(255,90,70,.8)" : "rgba(110,200,255,.8)", true);
  }
  const an = cristal ? 56 : 24, ay = y - (cristal ? 90 : 39);
  caja(x - an / 2 - 1, ay, an + 2, 4, "#000");
  danoEdificio(u, cristal ? 70 : 30);
  choque(u, cristal ? 40 : 18);
  barraVida(u, x - an / 2, ay + 1, an, 2, col);
  if (cristal && protegido(u) && pantalla === "juego") texto("protegido", x, ay - 9, GREY, true);
  if (!cristal && u.o && vivo(u.o)) ovalo(u.o.x, u.o.y - 1, 10, 5, "#ff9040");
}
function dibujarCuerpo(c) {
  const hoja = c.tipo === "heroe" ? CUERPO(c.cls).hoja : c.spr, a = c.tipo === "heroe" ? CUERPO(c.cls).anim : ANIM[c.spr];
  const l = a.morir[1], fr = l[Math.min(l.length - 1, Math.floor(c.t * a.morir[0]))];
  const h = c.tipo === "heroe", fw = h ? CUERPO(c.cls).fw : c.fw, fh = h ? CUERPO(c.cls).fh : c.fh, fila = h ? CUERPO(c.cls).fila : 0, k = c.jefe ? 1.5 : c.grande ? 1.25 : 1;
  const vuelo = corta(c.t / .34), alto = Math.sin(vuelo * Math.PI) * 9, atras = (c.dir || 1) * -7 * sale(vuelo);
  const golpe = c.t > .34 && c.t < .56 ? Math.sin((c.t - .34) / .22 * Math.PI) : 0;
  if (c.t < .5) { const f = c.t / .5; for (let i = 0; i < 7; i++) { const a = i * .9 + c.x; g.globalAlpha = 1 - f; caja(Math.round(c.x + Math.cos(a) * 14 * sale(f)), Math.round(c.y - 7 + Math.sin(a) * 10 * sale(f) + f * f * 8), 2, 2, i % 2 ? "#ffffff" : c.team === 2 ? "#80d060" : "#c83030"); } g.globalAlpha = 1; }
  figura(hoja, fr, fw, fh, fila, c.x + atras, c.y - alto,
    { dir: c.dir, k, ancho: 1 + golpe * .25, alto: 1 - golpe * .22, giro: -(c.dir || 1) * .5 * Math.sin(vuelo * Math.PI), alfa: Math.min(1, (1.3 - c.t) * 2) });
  if (h && c.t > .25) { const f = (c.t - .25) / 1.05; g.globalAlpha = .55 * (1 - f); g.drawImage(silueta(hoja, "#d0f0ff"), 0, fila * fh, fw, fh, c.x - fw / 2 + Math.sin(f * 9) * 3, c.y - fh - f * 34, fw, fh); g.globalAlpha = 1; }
}
function dibujarEfecto(e) {
  if (e.id && !e.u) return;
  if (e.tipo === "fx") e.d(Math.max(0, Math.min(1, 1 - e.t / e.dur)), e);
  else if (e.tipo === "chispa") caja(e.x, e.y, 1.5, 1.5, e.c);
  else if (e.tipo === "rayo") {
    g.strokeStyle = e.c; g.lineWidth = 1.6; g.beginPath(); g.moveTo(e.x, e.y);
    for (let i = 1; i < 6; i++) g.lineTo(e.x + (e.x2 - e.x) * i / 6 + (Math.random() - .5) * 9, e.y + (e.y2 - e.y) * i / 6 + (Math.random() - .5) * 9);
    g.lineTo(e.x2, e.y2); g.stroke();
  }
  else if (e.tipo === "rastro") { g.globalAlpha = e.t * 6; caja(e.x - 1.5, e.y - 1.5, 3, 3, e.c); g.globalAlpha = 1; }
  else if (e.tipo === "tajo") {
    const f = 1 - e.t / .16, a0 = e.dir > 0 ? -1.4 + f : 4.5 - f;
    g.strokeStyle = e.c; g.lineWidth = 2 * (1 - f) + .5; g.beginPath(); g.arc(e.x - e.dir * 4, e.y, 8, a0, a0 + e.dir * 1.6, e.dir < 0); g.stroke();
  } else if (e.tipo === "estela") figuraHeroe(e.cls, CUERPO(e.cls).anim.correr[1][0], e.x, e.y, { dir: e.dir, alfa: e.t * 2.2 });
  else if (e.tipo === "giro") {
    const a = (1 - e.t / .35) * 12.5;
    for (let i = 0; i < 3; i++) { g.strokeStyle = i ? "rgba(200,220,255,.6)" : "#fff"; g.lineWidth = 3 - i; g.beginPath(); g.ellipse(e.u.x, e.u.y - 6, 26 + i * 5, 16 + i * 3, 0, a - i * .5, a - i * .5 + 2.4); g.stroke(); }
  } else if (e.tipo === "onda") { const f = 1 - e.t / .5; for (const m of [1, .7]) anilloPx(e.u.x, e.u.y - 3, e.r * f * m + 4, (e.r * f * m + 4) * .65, e.c, f < .6 ? 2 : 1); }
  else if (e.tipo === "clic") { const d = 3 + e.t * 14; for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const px = Math.round(e.x + dx * d), py = Math.round(e.y + dy * d * .6); caja(px - 1, py - 1, 3, 3, "#000"); caja(px, py, 2, 2, e.c); caja(px - dx * 2, py - dy, 2, 2, e.c); } }
  else if (e.tipo === "nivel") {
    const f = 1 - e.t / .9;
    g.globalAlpha = Math.min(1, e.t * 2);
    caja(e.u.x - 6, e.u.y - 40 * Math.min(1, f * 2), 12, 40 * Math.min(1, f * 2), "rgba(255,220,100,.25)");
    for (let i = 0; i < 4; i++) caja(e.u.x - 8 + i * 5, e.u.y - ((f * 2 + i * .23) % 1) * 30, 1, 3, "#ffe080");
    ovalo(e.u.x, e.u.y - 1, 8 + f * 8, 4 + f * 4, "#ffd650");
    g.globalAlpha = 1;
  } else if (e.tipo === "moneda") { g.drawImage(IMG.items, 32, 16, 16, 16, e.x - 4, e.y - 8 - (.5 - e.t) * 22, 9, 9); }
}

// el corazon de Goo tirado: brilla y sube y baja para que se vea
function corazonSuelo(s) {
  const sube = Math.sin(J.t * 4) * 2;
  ovalo(s.x, s.y, 6, 2.5, "rgba(0,0,0,.45)", true); ovalo(s.x, s.y - 7, 11 + sube, 11 + sube, "rgba(255,60,100,.22)", true);
  g.drawImage(IMG.items, 0, 48, 16, 16, s.x - 7, s.y - 15 + sube, 14, 14);
  texto("corazon", s.x, s.y + 3, "#ff90a0", true);
}
function escudoEdificio(u) {
  const alto = u.tipo === "base" ? 90 : u.tipo === "torre" ? 36 : 34, ancho = u.tipo === "torre" ? 14 : u.tipo === "base" ? 36 : 20;
  // cupula de rayitas, aro en el suelo y escuditos que dan vueltas
  discoPx(u.x, u.y - 2, ancho + 3, 7, "rgba(255,214,90,.20)");
  anilloPx(u.x, u.y - 2, ancho + 3, 7, "#ffd650", 2, 4, J.t * 5);
  anilloPx(u.x, u.y - 2, ancho, alto + 4, "rgba(60,40,0,.55)", 2, 0, 0, Math.PI, 2 * Math.PI);
  anilloPx(u.x, u.y - 3, ancho, alto + 4, "#ffe890", 1, 6, -J.t * 6, Math.PI, 2 * Math.PI);
  for (let i = 0; i < 3; i++) {
    const a = J.t * 2.2 + i * 2.094, x = Math.round(u.x + Math.cos(a) * (ancho + 2)), y = Math.round(u.y - alto / 2 + Math.sin(a) * 6);
    caja(x - 3, y - 4, 7, 6, "#3a2800"); caja(x - 2, y + 2, 5, 1, "#3a2800"); caja(x - 1, y + 3, 3, 1, "#3a2800");
    caja(x - 2, y - 3, 5, 5, "#ffd650"); caja(x - 1, y + 2, 3, 1, "#ffd650"); caja(x - 1, y - 2, 1, 3, "#fff6c0");
  }
}
let caido = null;   // la partida en la que tu heroe esta muerto
function alRevivir() {
  if (pantalla !== "juego") return;
  if (yo.muerto > 0) caido = J;
  else if (caido === J) {   // revivio: la camara vuelve a el, de golpe, y suena
    caido = null; fx.libre = null; fx.camX = null; inspecto = 0;
    sonidoRevivir();
    fx.textos.push({ x: yo.x, y: yo.y - 30, s: "Reviviste!", color: "#ffe890", t: 1.4 });
  }
}
function dibujarMundo() {
  alRevivir();
  // el heroe del jugador siempre al medio
  // si moviste la camara (arrastrando o por el minimapa) se queda ahi hasta que muevas al heroe
  const foco = pantalla === "final" ? { x: ultimoFin.x, y: ultimoFin.y - 26 } : J.intro > 0 && J.est ? camaraIntro() : ["inicio", "unirse"].includes(pantalla) ? { x: yo.x + 130 + Math.sin(performance.now() / 14000) * 110, y: yo.y - 8 } : fx.libre || { x: yo.x, y: yo.y - 8 };
  const mx = foco.x - VW / 2, my = foco.y - VH / 2;
  if (fx.camX === null || J.intro > 0 || Math.hypot(fx.camX - mx, fx.camY - my) > 90) { fx.camX = mx; fx.camY = my; }
  else { fx.camX += (mx - fx.camX) * .3; fx.camY += (my - fx.camY) * .3; }
  const t = fx.temblor > 0 ? fx.temblor * 5 : 0;
  const cam = Math.round(fx.camX * kw) / kw, camy = Math.round(fx.camY * kw) / kw, sx = Math.sin(performance.now() / 17) * t, sy = Math.cos(performance.now() / 13) * t;
  g.setTransform(kw, 0, 0, kw, (-cam + sx) * kw, (-camy + sy) * kw);
  g.imageSmoothingEnabled = false;
  g.drawImage(fondo, cam - 16 - MX0, camy - 16 - MY0, VW + 32, VH + 32, cam - 16, camy - 16, VW + 32, VH + 32);
  dibujarRio(cam, camy);
  escalerasSobreElRio(cam, camy);
  luciernagas(cam, camy);
  const en = x => x > cam - 40 && x < cam + VW + 40;
  const parpadeo = Math.floor(J.t * 8);
  for (const [x, y] of antorchas) {
    if (!en(x)) continue;
    destello("255,150,40", .06, x, y - 3, 29 + Math.sin(J.t * 11 + x) * 2, .32);
    caja(x, y, 2, 6, "#5c3e22");
    const alto = 5 + (parpadeo + x) % 3;
    caja(x - 1, y - alto + 2, 4, alto - 2, "#ff8c1e"); caja(x, y - 3, 2, 3, "#ffe678");
    const f = (J.t * .9 + x * .13) % 1;
    g.globalAlpha = 1 - f; caja(x + Math.sin(f * 9 + x) * 3, y - 6 - f * 16, 1, 1, "#ffb040"); g.globalAlpha = 1;
  }
  dibujarCosas(cam, camy);
  dibujarFuentes();
  const vistas = J.u.filter(u => u.team === yo.team && vivo(u)).map(u => u.tipo === "guarda" && u.clase === "obs" ? [u.x, u.y, radioVista(u), u] : [u.x, u.y, radioVista(u) - 6]);
  vistas.push([fuente(yo.team).x, fuente(yo.team).y, 74]);
  for (const c of J.cosas || []) if (c.k === "vigia" && c.team === yo.team) vistas.push([c.x, c.y - 10, 144]);
  for (const c of fx.cuerpos) if (en(c.x) && (c.team === yo.team || vistas.some(v => Math.hypot(c.x - v[0], c.y - v[1]) < v[2]))) dibujarCuerpo(c);
  for (const z of J.zonas) if (z.r && z.t > 0) {   // las del enemigo se rellenan de rojo, las tuyas quedan celestes
    const c = colorBando(z.de ? z.de.team : z.b), rival = c === "#ff2818";
    g.globalAlpha = rival ? .26 : .12; discoPx(z.x, z.y, z.r, z.r * .65, c || z.c); g.globalAlpha = 1;
    anilloPx(z.x, z.y, z.r, z.r * .65, z.c, 2, 4, J.t * 3); marcaBando(c, z.x, z.y, z.r);
  }
  const lista = J.u.filter(u => (estructura(u) || vivo(u)) && !u.tragado && en(u.x) && u.y > camy - 60 && u.y < camy + VH + 90 && visible(u)).sort((a, b) => a.y - b.y);
  for (const s of J.suelo || []) if (en(s.x)) corazonSuelo(s);
  if (pantalla === "juego") { marcaSeleccion(); marcaMias(); }
  for (const h of J.heroes) estado(h);   // tambien los que no se ven, para saber cuando reviven o saltan
  for (const u of lista) (u.bicho === "tormento" ? dibujarTormento : u.tipo === "heroe" ? dibujarHeroe : u.tipo === "guarda" ? dibujarGuarda : estructura(u) ? dibujarEstructura : dibujarTropa)(u);
  for (const u of lista) if (estructura(u) && u.hp > 0 && J.fort && J.fort[u.team] > J.t) escudoEdificio(u);
  // polvo al correr
  for (const u of lista) if (u.tipo === "heroe" && u.quieto < .09) for (let i = 0; i < 3; i++) { const f = (u.pasos / 14 + i / 3) % 1; g.globalAlpha = .5 * (1 - f); caja(u.x - u.dir * (5 + f * 9), u.y - 1 - f * 3 + i, 2, 2, "#b0b0a0"); g.globalAlpha = 1; }
  for (const b of J.balas) {   // un brillo debajo de cada proyectil dice de que bando es
    const c = colorBando(b.de ? b.de.team : b.b);
    if (c) { g.globalAlpha = .4; discoPx(b.x, b.y + 1, 7, 5, c); g.globalAlpha = 1; anilloPx(b.x, b.y + 1, 7, 5, c, 1); }
    dibujarBala(b);
  }
  for (const e of fx.efectos) dibujarEfecto(e);
  if (pantalla === "juego" && !(J.intro > 0)) { dibujarBlanco(); dibujarMira(); }
  if (pantalla === "juego" && (atacando || performance.now() < marcaAlcance) && vivo(yo)) alcancePx(yo.x, yo.y, yo.rango + 6);
  senalesMundo(); finalMundo();
  // niebla de guerra
  const nw = Math.ceil(VW);
  if (niebla.width !== nw || niebla.height !== VH + 1) { niebla.width = nw; niebla.height = VH + 1; }
  ng.globalCompositeOperation = "source-over";
  ng.clearRect(0, 0, nw, VH + 1);
  ng.fillStyle = "rgba(4,6,16," + (.64 + noche() * .08) + ")"; ng.fillRect(0, 0, nw, VH + 1);
  ng.globalCompositeOperation = "destination-out";
  for (const [x, wy, r, guarda] of vistas) {
    const px = x - cam, y = wy - camy;
    if (px < -r - 30 || px > nw + r + 30) continue;
    if (guarda) {   // la luz del centinela tiene la forma de lo que ve
      for (const [extra, alfa] of [[5, .45], [-5, 1]]) {
        ng.fillStyle = "rgba(0,0,0," + alfa + ")"; ng.beginPath();
        puntosVision(guarda, r, extra).forEach(([a, b], i) => i ? ng.lineTo(a - cam, b - camy) : ng.moveTo(a - cam, b - camy));
        ng.fill();
      }
      continue;
    }
    const R = r + 25;
    ng.drawImage(manchaDe("0,0,0", Math.round(r * .65 / R * 40) / 40), px - R, y - R, 2 * R, 2 * R);
  }
  if (pantalla !== "final") { sombraMesetas(cam, camy); oscurecer(cam, camy, en, lista); g.drawImage(niebla, cam, camy); }
  if (pantalla !== "final") rangosVisibles(cam, camy);
  // numeros flotantes encima de todo
  for (const s of fx.textos) if (en(s.x)) { g.globalAlpha = Math.min(1, s.t * 2.5); g.save(); g.translate(s.x, s.y); const z = saltoTexto(s); g.scale(z, z); texto(s.s, 0, 0, s.color, true); g.restore(); g.globalAlpha = 1; }
}

// hasta donde disparan las torres y hasta donde ven o descubren los centinelas (encima de la niebla)
function rangosVisibles(cam, camy) {
  const cerca = (u, r) => u.x > cam - r && u.x < cam + VW + r && u.y > camy - r && u.y < camy + VH + r;
  for (const u of J.u) {
    if (!(u.hp > 0)) continue;
    if (u.tipo === "torre") {
      // solo cuando tu heroe anda cerca; se marca fuerte si la torre te esta disparando
      const r = u.rango + 6, mia = u.team === yo.team, teDa = !mia && u.o === yo;
      if (!cerca(u, r) || Math.hypot(yo.x - u.x, yo.y - u.y) > r + 55) continue;
      g.globalAlpha = teDa ? .85 : mia ? .16 : .34;
      anilloPx(u.x, u.y, r, r, mia ? "#40d8ff" : "#ff4030", teDa ? 2 : 1, teDa ? 6 : 3, teDa ? J.t * 2 : 0);
    } else if (u.tipo === "guarda" && (u.team === yo.team || visible(u))) {
      const obs = u.clase === "obs", r = Math.round((obs ? radioVista(u) : RADIO_CENTRY) / 2) * 2;
      if (!cerca(u, r)) continue;
      const color = u.team !== yo.team ? "#ff4030" : obs ? "#ffe060" : "#60d0ff";
      g.globalAlpha = obs ? .75 : .45;
      if (obs) bordeVision(u, r, color);
      else anilloPx(u.x, u.y, r, r, color, 1, 7, J.t);
    }
    g.globalAlpha = 1;
  }
}
// el borde de lo que de verdad ve el centinela: los arboles y las alturas lo recortan
function puntosVision(u, r, extra) {
  return rayosDe(u).map((d, i) => { const a = i / RAYOS * 6.2832, l = Math.min(r, d) + extra; return [u.x + Math.cos(a) * l, u.y + Math.sin(a) * l]; });
}
function bordeVision(u, r, color) {
  const p = puntosVision(u, r, 0);
  let paso = 0;
  p.forEach(([x, y], i) => {
    const [x2, y2] = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(x2 - x, y2 - y) / 3));
    for (let k = 0; k < n; k++, paso++) if (paso % 4 < 2) caja(Math.round(x + (x2 - x) * k / n) - 1, Math.round(y + (y2 - y) * k / n) - 1, 2, 2, color);
  });
}
// una mancha de luz redonda (opaca hasta "dentro" y se apaga hasta el borde), pintada una sola vez
const manchaDe = (rgb, dentro) => guardado("m" + rgb + "," + dentro, 96, 96, () => {
  const gr = g.createRadialGradient(48, 48, 48 * dentro, 48, 48, 48);
  gr.addColorStop(0, "rgba(" + rgb + ",1)"); gr.addColorStop(1, "rgba(" + rgb + ",0)");
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
}, true);
function destello(rgb, dentro, x, y, r, alfa) {
  const antes = g.globalAlpha, liso = g.imageSmoothingEnabled;
  g.globalAlpha = antes * Math.min(1, alfa); g.imageSmoothingEnabled = true;
  g.drawImage(manchaDe(rgb, dentro), x - r, y - r, 2 * r, 2 * r);
  g.globalAlpha = antes; g.imageSmoothingEnabled = liso;
}
// de noche todo se pone azul oscuro y las antorchas, los cristales y los heroes alumbran
function oscurecer(cam, camy, en, lista) {
  const n = noche();
  if (n <= 0) return;
  g.globalCompositeOperation = "multiply";
  g.globalAlpha = n; caja(cam - 4, camy - 4, VW + 8, VH + 8, "#8690d4"); g.globalAlpha = 1;
  g.globalCompositeOperation = "lighter";
  const luz = (x, y, r, color) => destello(color, .03, x, y, r, .38 * n);
  for (const [x, y] of antorchas) if (en(x)) luz(x + 1, y - 3, 46 + Math.sin(J.t * 9 + x) * 3, "255,140,40");
  for (const u of lista) if (u.hp > 0 && (estructura(u) || u.tipo === "heroe")) luz(u.x, u.y - (u.tipo === "heroe" ? 8 : 22), u.tipo === "heroe" ? 24 : 42, u.tipo === "heroe" ? "120,150,220" : u.team ? "255,120,70" : "80,170,255");
  g.globalCompositeOperation = "source-over";
}
// solecito o luna junto al reloj
function astro(x, y) {
  if (esNoche()) { discoPx(x, y, 4, 4, "#d8e0ff"); discoPx(x + 2, y - 1, 3, 3, "#101218"); }
  else { discoPx(x, y, 2, 2, "#ffe060"); for (let i = 0; i < 8; i++) caja(Math.round(x + Math.cos(i * .785) * 5), Math.round(y + Math.sin(i * .785) * 5), 1, 1, "#ffb030"); }
}
// ------------------------------------------------------------ piezas de la interfaz
let pantalla = "carga", zonas = [], confirmar = 0, tienda = null, chatAbierto = false, esperando = null;
function zona(o) { zonas.push(o); }
function panel(x, y, w, h, borde = "#969c8a", relleno = "rgba(36,38,34,.93)") {
  caja(x, y, w, h, "#000"); caja(x + 1, y + 1, w - 2, h - 2, borde); caja(x + 2, y + 2, w - 4, h - 4, "#000");
  caja(x + 2, y + 2, w - 4, h - 4, relleno);
}
function circulo(x, y, r, borde = "#969c8a") {
  ovalo(x, y, r, r, "rgba(28,30,28,.9)", true); ovalo(x, y, r - .5, r - .5, borde); ovalo(x, y, r + .5, r + .5, "#000");
}
function boton(etiqueta, x, y, w, accion, borde = "#969c8a", relleno = "rgba(36,38,34,.97)", h = 20) {
  panel(x - w / 2, y, w, h, borde, relleno);
  texto(etiqueta, x, y + h / 2 - 4, WHITE, true);
  zona({ x: x - w / 2, y, w, h, accion });
}
function objeto(id, x, y, k = 1) {
  const [c, f] = OBJETOS[id].ic;
  g.drawImage(IMG.items, c * 16, f * 16, 16, 16, x - 8 * k, y - 8 * k, 16 * k, 16 * k);
}
const reloj = t => String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(Math.floor(t % 60)).padStart(2, "0");
function engranaje(x, y) {
  for (let k = 0; k < 8; k++) caja(x + Math.round(Math.cos(k * Math.PI / 4) * 7) - 1, y + Math.round(Math.sin(k * Math.PI / 4) * 7) - 1, 3, 3, "#dee0d4");
  ovalo(x, y, 6, 6, "#dee0d4", true); ovalo(x, y, 2, 2, "#1c1e1c", true);
}

// posiciones de los botones que se pueden mover (guardadas como desplazamiento)
const MOVIBLES = {
  joy: () => ({ x: 52, y: AL - 50, r: 32 }),
  atk: () => ({ x: UIW - 50, y: AL - 50, r: 28 }),
  atkT: () => ({ x: UIW - 22, y: AL - 78, r: 17 }), atkC: () => ({ x: UIW - 78, y: AL - 22, r: 17 }),
  h0: () => ({ x: UIW - 118, y: AL - 36, r: 17 }), h1: () => ({ x: UIW - 112, y: AL - 76, r: 17 }),
  h2: () => ({ x: UIW - 88, y: AL - 108, r: 17 }), h3: () => ({ x: UIW - 50, y: AL - 124, r: 18 }),
  chat: () => ({ x: 17, y: 45, r: 12 }), senal: () => ({ x: 17, y: 73, r: 12 }),
  i0: () => ({ x: UIW - 149, y: AL - 62, r: 13 }), i1: () => ({ x: UIW - 146, y: AL - 96, r: 13 }), i2: () => ({ x: UIW - 122, y: AL - 124, r: 13 }),
  i3: () => ({ x: UIW - 90, y: AL - 145, r: 13 }), i4: () => ({ x: UIW - 16, y: AL - 150, r: 13 }), i5: () => ({ x: UIW - 150, y: AL - 130, r: 13 }), negar: () => ({ x: UIW - 16, y: AL - 118, r: 13 }), tiendaB: () => ({ x: UIW - 20, y: 58, r: 15 }),
  tp: () => ({ x: UIW - 149, y: AL - 25, r: 14 }),
  fijar: () => ({ x: UIW - 130, y: AL - 158, r: 13 }),
  fort: () => ({ x: UIW - 132, y: 46, r: 12 }),
};
function lugar(n) {
  const b = MOVIBLES[n](), d = ajustes.pos[n];
  if (d) { b.x = Math.max(b.r, Math.min(UIW - b.r, b.x + d[0])); b.y = Math.max(b.r, Math.min(AL - b.r, b.y + d[1])); }
  return b;
}

// la tecla de cada boton, para quien juega con teclado
function teclaEn(accion, x, y) {
  const n = nombreTecla(ajustes.teclas[accion]).slice(0, 3), an = Math.max(9, anchoTexto(n) * .7 + 3);
  caja(x - an / 2, y, an, 9, "#000"); caja(x - an / 2 + 1, y + 1, an - 2, 7, "#3a3c34"); mini(n, x, y + 1.5, WHITE, true, .7);
}
// rombo pintado por filas, en pixeles
function rombo(x, y, r, borde, fondo) {
  x = Math.round(x); y = Math.round(y);
  for (let d = -r; d <= r; d++) {
    const w = r - Math.abs(d), dentro = w - 2;
    if (dentro >= 0 && Math.abs(d) < r - 1) { caja(x - dentro, y + d, 2 * dentro + 1, 1, fondo); caja(x - w, y + d, 2, 1, borde); caja(x + w - 1, y + d, 2, 1, borde); }
    else caja(x - w, y + d, 2 * w + 1, 1, borde);
  }
}
// la casilla del portal, aparte del inventario
function botonPortal(h, x, y, w, alto) {
  const n = h.tp || 0;
  panel(x, y, w, alto, elegirTp ? "#ffffff" : n ? "#80d0ff" : "#55584f", "rgba(10,26,40,.95)");
  g.globalAlpha = n ? 1 : .3; objeto("portal", x + w / 2, y + alto / 2 - 1); g.globalAlpha = 1;
  texto(n, x + w - 7, y + alto - 11, n ? WHITE : GREY, true);
}
// ------------------------------------------------------------ interfaz de la partida
function interfaz() {
  const h = yo, cx = UIW / 2, editando = pantalla === "mover", enPC = modoPC && !editando;
  if (h.autoEnviado !== ajustes.auto) { h.autoEnviado = ajustes.auto; pedir("auto", ajustes.auto); }
  arribaComun(h, cx);
  if (enPC) { interfazPC(h, cx); circulo(17, 17, 12); engranaje(17, 17); zona({ x: 17, y: 17, r: 14, accion: abrirAjustes }); botonSenales(); senalesBorde(); }
  else interfazTactil(h, cx, editando);
  abajoComun(h, cx, enPC);
}
// marcador, reloj y retratos: igual en celular y en computadora
function arribaComun(h, cx) {
  panel(cx - 38, 2, 76, 26);
  const muertes = team => J.heroes.filter(p => p.team !== team).reduce((a, p) => a + p.muertes, 0);
  texto(muertes(0), cx - 26, 8, ALLY, true, 2); texto(muertes(1), cx + 26, 8, ENEMY, true, 2);
  zona({ x: cx - 38, y: 2, w: 76, h: 26, accion: () => { marcador = !marcador; } });
  texto(reloj(J.t), cx + 3, 7, WHITE, true); astro(cx - 14, 10);
  const falta = Math.ceil(J.minuto - J.t);
  mini("bichos " + falta, cx, 18, GREY, true, .75);
  barraHeroes();
  if (fx.tAviso > 0) texto(fx.aviso, cx, 33, GOLD, true);
  cartelAtaque(cx);
}
// el ultimo aviso de ataque, bien grande; al tocarlo la camara va a ver
function cartelAtaque(cx) {
  const a = fx.alertas[fx.alertas.length - 1];
  if (!a) return;
  const rojo = Math.floor(performance.now() / 220) % 2, z = a.s.length > 28 ? 1.4 : 1.6, w = anchoTexto(a.s) * z + 30, y = 43;
  g.globalAlpha = Math.min(1, a.t * 2);
  caja(cx - w / 2, y, w, 22, "#000"); caja(cx - w / 2 + 1, y + 1, w - 2, 20, rojo ? "#ff5040" : "#8a1810"); caja(cx - w / 2 + 3, y + 3, w - 6, 16, rojo ? "#8a1810" : "#4a0c08");
  texto(a.s, cx, y + 11 - 4 * z, rojo ? "#ffffff" : "#ffe080", true, z);
  mini("toca para ver", cx, y + 24, "#ffb0a0", true, .7);
  g.globalAlpha = 1;
  zona({ x: cx - w / 2, y, w, h: 30, accion: () => { fx.libre = { x: a.x, y: a.y }; } });
  // flecha en el borde de la pantalla hacia donde es
  const dx = a.x - yo.x, dy = a.y - yo.y;
  if (Math.abs(dx) < VW / 2 && Math.abs(dy) < VH / 2) return;
  const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, k = Math.min((UIW / 2 - 26) / Math.abs(ux || 1e-6), (AL / 2 - 26) / Math.abs(uy || 1e-6));
  const px = cx + ux * k, py = AL / 2 + uy * k, late = Math.sin(performance.now() / 110) * 3;
  for (let i = 0; i < 9; i++) for (const [c, s] of [["#000", i + 2], [rojo ? "#ff5040" : "#ffd0c0", i]]) caja(px - ux * (i - late) - s / 2, py - uy * (i - late) - s / 2, s, s, c);
}
function interfazTactil(h, cx, editando) {
  // el minimapa baja si los retratos de arriba no le dejan sitio
  MM.x = 34; MM.y = cx - 40 - J.heroes.filter(p => !p.team).length * 19 < MM.x + MM.w + 4 ? 30 : 5;
  minimapa();
  const mw = MM.w;
  panel(MM.x, MM.y + MM.h + 2, mw, 13);
  texto(h.kills + " / " + h.muertes + "  tropas " + h.last + "  neg " + h.negados, MM.x + mw / 2, MM.y + MM.h + 4, WHITE, true);
  // fortificar: tus edificios no reciben dano unos segundos
  const fo = lugar("fort"), espera = Math.ceil((J.glifo ? J.glifo[h.team] : 0) - J.t);
  circulo(fo.x, fo.y, fo.r, espera > 0 ? "#666a5e" : "#ffe080");
  g.fillStyle = espera > 0 ? "#6a6c60" : "#ffe080"; g.beginPath(); g.moveTo(fo.x - 6, fo.y - 7); g.lineTo(fo.x + 6, fo.y - 7); g.lineTo(fo.x + 5, fo.y); g.lineTo(fo.x, fo.y + 5); g.lineTo(fo.x - 5, fo.y); g.fill();
  if (espera > 0) texto(espera, fo.x, fo.y - 5, WHITE, true);
  mini("fortificar", fo.x, fo.y + fo.r + 1, espera > 0 ? GREY : "#ffe080", true, .65);
  zona({ x: fo.x, y: fo.y, r: fo.r, mueve: "fort", accion: () => pedir("fortificar") });
  const bn = lugar("negar");
  circulo(bn.x, bn.y, bn.r, h.negar ? "#54d64a" : "#80604a");
  texto("negar", bn.x, bn.y - 8, h.negar ? WHITE : GREY, true);
  texto(h.negar ? "si" : "no", bn.x, bn.y + 1, h.negar ? "#80ff70" : "#ff8070", true);
  zona({ x: bn.x, y: bn.y, r: bn.r, mueve: "negar", accion: () => pedir("negar") });
  // ajustes, oro, siguiente objeto y tienda
  circulo(17, 17, 12); engranaje(17, 17); zona({ x: 17, y: 17, r: 14, accion: abrirAjustes });
  panel(UIW - 56, 8, 48, 20);
  g.drawImage(IMG.items, 32, 16, 16, 16, UIW - 54, 10, 16, 16);
  texto(Math.floor(h.oro), UIW - 36, 14, GOLD);
  const x0s = UIW - 116;
  panel(x0s, 32, 76, 48);
  const p = siguientePieza(h);
  texto(h.meta ? "Tu meta" : "Sugerido", x0s + 5, 36, h.meta ? GREY : "#80ff70");
  if (p) {
    const c = cotizar(h, p).precio, listoC = h.oro >= c && !sinExistencias(h, p);
    panel(x0s + 4, 47, 20, 20, listoC ? "#54d64a" : GOLD, "#101214"); objeto(p, x0s + 14, 57);
    texto(OBJETOS[p].n.split(" ")[0], x0s + 28, 49);
    texto(listoC ? "Comprar!" : Math.floor(h.oro) + "/" + c, x0s + 28, 58, listoC ? "#80ff70" : GOLD);
    caja(x0s + 4, 71, 68, 4, "#0c0c0c"); caja(x0s + 5, 72, 66 * Math.min(1, h.oro / c), 2, listoC ? "#54d64a" : GOLD);
    zona({ x: x0s, y: 32, w: 76, h: 48, accion: compraRapida });
  } else {
    texto("Elige una", x0s + 38, 52, WHITE, true); texto("meta", x0s + 38, 62, WHITE, true);
    zona({ x: x0s, y: 32, w: 76, h: 48, accion: () => abrirTienda("guia") });
  }
  const bt = lugar("tiendaB");
  circulo(bt.x, bt.y, bt.r, GOLD); g.drawImage(IMG.items, 32, 16, 16, 16, bt.x - 8, bt.y - 12, 16, 16);
  texto("TIENDA", bt.x, bt.y + 3, WHITE, true);
  zona({ x: bt.x, y: bt.y, r: bt.r, mueve: "tiendaB", accion: () => abrirTienda() });
  const bf = lugar("fijar");
  circulo(bf.x, bf.y, bf.r, h.fijo ? "#ff5040" : "#969c8a");
  ovalo(bf.x, bf.y - 2, 6, 6, "#dee0d4"); caja(bf.x - 9, bf.y - 2.5, 5, 1, "#dee0d4"); caja(bf.x + 4, bf.y - 2.5, 5, 1, "#dee0d4"); caja(bf.x - .5, bf.y - 11, 1, 5, "#dee0d4"); caja(bf.x - 1, bf.y - 3, 2, 2, "#ff5040");
  texto("fijar", bf.x, bf.y + 4, WHITE, true);
  zona({ x: bf.x, y: bf.y, r: bf.r, mueve: "fijar", accion: () => pedir("fijar") });
  const bp = lugar("tp");
  botonPortal(h, bp.x - 14, bp.y - 14, 28, 28);
  zona({ x: bp.x, y: bp.y, r: bp.r, mueve: "tp", accion: () => pedir("tp"), ayuda: () => ayudaObjeto("portal") });
  botonSenales(); senalesBorde();
  const bc = lugar("chat");
  circulo(bc.x, bc.y, bc.r - 1);
  caja(bc.x - 6, bc.y - 5, 13, 8, "#dee0d4"); caja(bc.x - 3, bc.y + 3, 3, 3, "#dee0d4"); for (const i of [-4, -1, 2]) caja(bc.x + i, bc.y - 2, 2, 2, "#1c1e1c");
  zona({ x: bc.x, y: bc.y, r: bc.r, mueve: "chat", accion: () => { chatAbierto = !chatAbierto; } });
    // joystick
  const j = lugar("joy"), jx = stick.activo ? stick.cx : j.x, jy = stick.activo ? stick.cy : j.y;
  ovalo(jx, jy, 32, 32, "rgba(200,205,190,.16)", true); ovalo(jx, jy, 32, 32, "rgba(200,205,190,.6)");
  ovalo(jx + stick.x * 20, jy + stick.y * 20, 13, 13, "rgba(200,205,190,.55)", true);
  if (editando) zona({ x: j.x, y: j.y, r: j.r, mueve: "joy" });
  // ataque y habilidades
  const a = lugar("atk");
  // como en Mobile Legends: rombo grande de ataque, con la torre arriba a la derecha y las tropas abajo a la izquierda
  const boton1 = atacando && modoAtaque === 1;
  rombo(a.x, a.y, 34, boton1 ? GOLD : "#6ab0ff", boton1 ? "rgba(70,56,14,.92)" : "rgba(16,40,84,.88)");
  g.drawImage(IMG.items, 0, 96, 16, 16, a.x - 20, a.y - 20, 40, 40);
  zona({ x: a.x, y: a.y, r: a.r, mueve: "atk", ataque: 1 });
  const at = lugar("atkT"), ac_ = lugar("atkC"), enT = atacando && modoAtaque === 3, enC = atacando && modoAtaque === 2;
  rombo(at.x, at.y, 19, enT ? GOLD : "#e0806a", enT ? "rgba(70,56,14,.92)" : "rgba(72,30,24,.88)");
  for (const [dx, dy, w, alto, c] of [[-4, -3, 8, 10, "#f0d0c4"], [-6, -7, 3, 4, "#f0d0c4"], [-1, -7, 3, 4, "#f0d0c4"], [4, -7, 3, 4, "#f0d0c4"], [-6, 7, 13, 2, "#f0d0c4"], [-1, 2, 3, 5, "#48201a"]]) caja(at.x + dx, at.y + dy, w, alto, c);
  zona({ x: at.x, y: at.y, r: at.r, mueve: "atkT", ataque: 3 });
  rombo(ac_.x, ac_.y, 19, enC ? GOLD : "#b98ae0", enC ? "rgba(70,56,14,.92)" : "rgba(52,26,72,.88)");
  g.drawImage(IMG.rat, 0, 0, 16, 15, ac_.x - 9, ac_.y - 9, 18, 17);
  zona({ x: ac_.x, y: ac_.y, r: ac_.r, mueve: "atkC", ataque: 2 });
  habs(h).forEach((s, i) => {
    const b = lugar("h" + i), n = h.niv[i], m = n ? s.m[n - 1] : 0, sinMana = n && h.mana < m;
    circulo(b.x, b.y, b.r, i === 3 ? GOLD : "#969c8a");
    g.globalAlpha = !n ? .25 : sinMana ? .4 : 1;
    g.drawImage(IMG.items, s.ic[0] * 16, s.ic[1] * 16, 16, 16, b.x - 8, b.y - 12, 16, 16);
    g.globalAlpha = 1;
    if (s.t === "orbe") discoPx(b.x + 11, b.y - 9, 3, 3, ELEMENTOS[s.orbe].c);
    texto(s.n.length > 9 ? s.n.slice(0, 8) + "." : s.n, b.x, b.y + 4, s.t === "pasiva" ? "#a0e0a0" : s.t === "orbe" ? ELEMENTOS[s.orbe].c : n ? sinMana ? "#80a0ff" : WHITE : GREY, true);
    for (let k = 0; k < s.cd.length; k++) caja(b.x - s.cd.length * 2.5 + k * 5, b.y + 13, 4, 2, k < n ? GOLD : "#55584f");
    if (n && h.hab[i] > 0 && s.cd[n - 1]) {
      g.fillStyle = "rgba(0,0,0,.68)"; g.beginPath(); g.moveTo(b.x, b.y);
      g.arc(b.x, b.y, b.r - 1, -1.57, -1.57 + 6.283 * Math.min(1, h.hab[i] / s.cd[n - 1])); g.fill();
      texto(Math.ceil(h.hab[i]), b.x, b.y - 8, WHITE, true, 2);
    }
    if (modoPC) teclaEn("h" + i, b.x + b.r - 6, b.y - b.r - 1);
    zona({ x: b.x, y: b.y, r: b.r, mueve: "h" + i, apunta: ["h", i], di: () => diceHabilidad(i), ayuda: () => ayudaHab(h, i, h.niv[i]) });
    if (puedeAprender(h, i)) {
      const px = b.x - 14, py = b.y - 15, r = 8 + Math.sin(performance.now() / 160);
      circulo(px, py, r, GOLD); caja(px - 4, py - 1, 9, 2, GOLD); caja(px - 1, py - 4, 2, 9, GOLD);
      zona({ x: px, y: py, r: 11, accion: () => pedir("aprender", i) });
    }
  });
  // nivel, objetos, vida y mana
  const x0 = Math.max(104, Math.min(cx - 78, UIW - 332)), y0 = AL - 52;
  circulo(x0 - 4, y0 + 12, 12, GOLD); texto(h.lv, x0 - 4, y0 + 4, GOLD, true, 2);
  if (h.puntos > 0) texto("+" + h.puntos, x0 - 4, y0 - 9, "#80ff70", true);
  for (let i = 0; i < 6; i++) {
    const x = x0 + 12 + i * 26, it = h.inv[i];
    panel(x, y0, 24, 24, it && OBJETOS[it.id].uso ? GOLD : "#969c8a", "rgba(18,20,20,.92)");
    const act = it && OBJETOS[it.id].act;
    if (it) {
      if (act) { caja(x + 1, y0 + 1, 22, 1, GOLD); caja(x + 1, y0 + 22, 22, 1, GOLD); }
      objeto(it.id, x + 12, y0 + 12);
      if (act && h.cdo[it.id] > 0) { caja(x + 2, y0 + 2, 20, 20, "rgba(0,0,0,.7)"); texto(Math.ceil(h.cdo[it.id]), x + 12, y0 + 8, WHITE, true); }
      if (it.n > 1) texto(it.n, x + 15, y0 + 14);
      if (it.id === "pocion" && h.cura > 0) caja(x + 2, y0 + 2, 20, 20 * h.cura / 5, "rgba(0,0,0,.6)");
    }
    if (modoPC) teclaEn("o" + i, x + 5, y0 - 6);
    zona({ x, y: y0, w: 24, h: 24, ranura: i, apunta: act && act.mira === "punto" ? ["o", i] : null, accion: () => pedir("usar", i), di: it ? () => diceObjeto(i) : null, ayuda: it ? () => ayudaObjeto(it.id) : null });
  }
  caja(x0 + 12, y0 + 26, 154, 2, "#000"); caja(x0 + 12, y0 + 26, 154 * (h.lv >= NIVEL_MAX ? 1 : h.xp / xpPara(h.lv)), 2, GOLD);
  // barras delgadas de vida y mana
  for (const [y, v, max, c] of [[AL - 23, h.hp, h.max, "#368c30"], [AL - 12, h.mana, h.maxMana, "#3454aa"]]) {
    caja(x0 + 12, y, 154, 10, "#000");
    caja(x0 + 13, y + 1, 152 * Math.max(0, v) / max, 8, c);
    mini(Math.ceil(v) + " / " + Math.round(max), x0 + 89, y + 1.5, WHITE, true, .85);
  }
  // tocar tus barras se lo dice a tu equipo
  for (const [y, di] of [[AL - 23, diceVida], [AL - 12, diceMana]]) zona({ x: x0 + 12, y: y - 1, w: 154, h: 11, di, accion: () => anunciar(di()) });
  botonesDeObjetos(h);
}
function abajoComun(h, cx, enPC) {
  const bc = enPC ? { x: 17, y: 45, r: 12 } : lugar("chat");
  if (enPC) { circulo(bc.x, bc.y, bc.r - 1); caja(bc.x - 6, bc.y - 5, 13, 8, "#dee0d4"); caja(bc.x - 3, bc.y + 3, 3, 3, "#dee0d4"); zona({ x: bc.x, y: bc.y, r: bc.r, accion: () => { chatAbierto = !chatAbierto; } }); }
  estadosActivos(enPC ? AL - 104 : AL - 75);
  canalizando();
  chat(bc);
  senalEnDedo();
  if (moviendo && moviendo.lejos && h.inv[moviendo.i]) objeto(h.inv[moviendo.i].id, moviendo.x, moviendo.y, 1.3);
  dibujarRueda();
  if (apunta && !apunta.tecla && apunta.arrastrado) { const no = cancelando(apunta); circulo(cx + 70, 52, 15, no ? "#ff5040" : "#969c8a"); texto("X", cx + 70, 44, no ? "#ff5040" : WHITE, true, 2); mini("cancelar", cx + 70, 68, GREY); }
  if (fx.libre && !enPC) texto("Mueve el joystick para volver a tu heroe", cx, AL - 98, "#c8c8b8", true);
  if (h.muerto > 0) {
    texto("Revives en " + Math.ceil(h.muerto), cx, AL / 2 - 40, WHITE, true, 2);
    const queda = (h.rescate || 0) - J.t, cuesta = costeRevivir(h);
    if (queda > 0) texto("Revivir pagando: otra vez en " + reloj(queda), cx, AL / 2 - 16, GREY, true);
    else boton("Revivir ya por " + cuesta + " de oro", cx, AL / 2 - 20, 160, () => pedir("revivir"), h.oro >= cuesta ? GOLD : "#80604a", h.oro >= cuesta ? "#245022" : "#2a2420", 22);
  }
  if (fx.rugido > 0) {   // el grito de Goo
    g.globalAlpha = Math.min(1, fx.rugido) * .28; caja(0, 0, UIW, AL, "#2a7010"); g.globalAlpha = Math.min(1, fx.rugido * 1.5);
    texto("GOO RUGE!", cx + Math.sin(performance.now() / 25) * 3, AL / 2 - 62, "#a0ff50", true, 4); g.globalAlpha = 1;
  }
}
// ------------------------------------------------------------ chat: frases rapidas o escribir, para el equipo o para todos
let paraTodos = false;
const FRASES = ["Ataquemos", "Vuelvo a base", "Regresa a base", "Ataquemos a Goo", "Ayuda!", "Bien jugado", "Gracias", "GG"];
function decir(m) { pedir("chat", [paraTodos ? 1 : 0, m]); chatAbierto = false; }
function escribirChat(todos) {
  chatAbierto = false; soltarTodo();
  pedirTexto("", todos ? "para todos" : "para tu equipo", v => pedir("chat", [todos ? 1 : 0, v]), 60);
}
function chat(bc) {
  const lista = fx.chat.filter(m => chatAbierto || m.t > 0).slice(chatAbierto ? -6 : -4);
  let y = chatAbierto ? bc.y + 108 : modoPC ? AL - 148 : MM.y + MM.h + 18;
  for (const m of lista) {
    const s = (m.todos ? "[Todos] " : "[Equipo] ") + m.n + ": " + m.s;
    g.globalAlpha = chatAbierto ? 1 : Math.min(1, m.t);
    caja(6, y - 1, anchoTexto(s) * .8 + 4, 9, "rgba(4,5,9,.6)"); mini(s, 8, y, m.mio ? GOLD : m.rival ? "#ff8070" : "#a0d8ff", false, .8);
    g.globalAlpha = 1; y += 10;
  }
  if (!chatAbierto) return;
  const x = bc.x + 46, fondo = "rgba(36,38,34,.97)";
  boton("Para: " + (paraTodos ? "todos" : "equipo"), x, bc.y + 16, 78, () => { paraTodos = !paraTodos; }, paraTodos ? ENEMY : ALLY, fondo, 16);
  boton("Escribir...", x + 80, bc.y + 16, 78, () => escribirChat(paraTodos), GOLD, fondo, 16);
  FRASES.forEach((m, i) =>
    boton(m, x + (i % 2) * 80, bc.y + 33 + (i / 2 | 0) * 17, 78, () => decir(m), "#969c8a", fondo, 16));
}
function compraRapida() {
  const p = siguientePieza(yo);
  if (!p) return abrirTienda("guia");
  pedir("comprar", p);
}
