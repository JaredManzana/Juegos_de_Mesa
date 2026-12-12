// Shattered Ancient: dibujo, interfaz y controles. Licencia GPLv3, ver LEEME.md
"use strict";

const cv = document.getElementById("c"), g = cv.getContext("2d");

// ------------------------------------------------------------ recursos
const IMG = {}, SND = {};
let pendientes = 0;
for (const n of ["tiles", "water", "items", "font", ...ORDEN_CLASES, "rat", "gnoll", "shaman", "slime", "crab", "goo", "pylon", "spire", "logo-oscuro"]) {
  const im = new Image();
  pendientes++;
  im.onload = im.onerror = () => { if (--pendientes === 0 && typeof listo === "function") listo(); };
  im.src = "img/" + n + (n === "logo-oscuro" ? ".svg" : ".png");
  IMG[n] = im;
}
for (const n of ["click", "hit", "hit_slash", "hit_strong", "hit_stab", "hit_magic", "hit_crush", "atk_spiritbow", "atk_crossbow", "zap", "evoke", "teleport", "charms", "shatter", "lightning", "mastery", "falling", "boss", "challenge", "beacon", "health_warn", "puff", "meld", "chargeup", "death", "levelup", "drink", "blast", "rocks", "badge", "gold"]) SND[n] = new Audio("audio/" + n + ".mp3");

// ------------------------------------------------------------ ajustes guardados
const ACCIONES = [["arriba", "Arriba", "KeyW"], ["abajo", "Abajo", "KeyS"], ["izq", "Izquierda", "KeyA"], ["der", "Derecha", "KeyD"], ["atacar", "Atacar", "Space"],
  ["h0", "Habilidad 1", "Digit1"], ["h1", "Habilidad 2", "Digit2"], ["h2", "Habilidad 3", "Digit3"], ["h3", "Definitiva", "Digit4"],
  ["o0", "Objeto 1", "KeyZ"], ["o1", "Objeto 2", "KeyX"], ["o2", "Objeto 3", "KeyC"], ["o3", "Objeto 4", "KeyV"], ["o4", "Objeto 5", "KeyF"], ["o5", "Objeto 6", "KeyG"],
  ["tienda", "Tienda", "KeyB"], ["rapida", "Compra rapida", "KeyN"], ["chat", "Chat", "KeyT"], ["fijar", "Cambiar blanco", "KeyR"], ["marcador", "Ver marcador", "Tab"]];
const teclasDeFabrica = () => Object.fromEntries(ACCIONES.map(a => [a[0], a[2]]));
const ajustes = { volM: .7, volS: 1, completa: true, nombre: "", teclas: teclasDeFabrica(), pos: {} };
try {
  const g0 = JSON.parse(localStorage.getItem("sa-ajustes") || "{}");
  Object.assign(ajustes, g0, { teclas: Object.assign(teclasDeFabrica(), g0.teclas), pos: g0.pos || {} });
} catch (_) {}
function guardar() { try { localStorage.setItem("sa-ajustes", JSON.stringify(ajustes)); } catch (_) {} }
const nombreTecla = c => c.replace("Key", "").replace("Digit", "").replace("Space", "Espacio").replace("Arrow", "").replace("Left", " izq").replace("Right", " der").replace("Numpad", "Num ");

const ultimo = {};
function sonar(n, vol = .5) {
  const t = performance.now();
  if (!ajustes.volS || !SND[n] || t - (ultimo[n] || 0) < 90) return;
  ultimo[n] = t;
  const a = SND[n].cloneNode();
  a.volume = Math.min(1, vol * ajustes.volS);
  if (n.startsWith("hit") || n.startsWith("atk")) { a.preservesPitch = false; a.playbackRate = .9 + Math.random() * .2; }   // que no suene siempre igual
  a.play().catch(() => {});
}

// ------------------------------------------------------------ letra del juego
const tintes = {};
function lienzo(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function hojaDeColor(color) {
  if (!tintes[color]) {
    const c = lienzo(IMG.font.width, 8), x = c.getContext("2d");
    x.drawImage(IMG.font, 0, 0);
    x.globalCompositeOperation = "multiply"; x.fillStyle = color; x.fillRect(0, 0, c.width, 8);
    x.globalCompositeOperation = "destination-in"; x.drawImage(IMG.font, 0, 0);
    tintes[color] = c;
  }
  return tintes[color];
}
const anchoTexto = s => [...String(s)].reduce((a, ch) => a + (ch === " " ? 3 : (LETRA[ch.charCodeAt(0) - 33] || [0, 3])[1] - 1), 1);
function texto(s, x, y, color = WHITE, centro = false, k = 1) {
  s = String(s);
  if (centro) x -= anchoTexto(s) * k / 2;
  const hoja = hojaDeColor(color);
  x = Math.round(x);
  for (const ch of s) {
    const l = LETRA[ch.charCodeAt(0) - 33];
    if (ch === " " || !l) { x += 3 * k; continue; }
    g.drawImage(hoja, l[0], 0, l[1], 8, x, y, l[1] * k, 8 * k);
    x += (l[1] - 1) * k;
  }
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
};
const FILA = 6;   // la armadura propia de cada clase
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
// dibuja un cuadro apoyado en (x, y): x centro, y pies
function figura(nombre, fr, fw, fh, fila, x, y, o = {}) {
  const k = o.k || 1;
  g.save();
  g.translate(x, y);
  g.scale((o.dir || 1) * k, k * (o.alto || 1));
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

// ------------------------------------------------------------ mapa (con margen para que la camara siga siempre al heroe)
let fondo, antorchas;
const MX0 = -480, MY0 = -150, MANCHO = MAPW + 960, MALTO = 480;
function azar(semilla) { return () => (semilla = (semilla * 16807) % 2147483647) / 2147483647; }
function pintarMapa() {
  fondo = lienzo(MANCHO, MALTO);
  const m = fondo.getContext("2d"), r = azar(11);
  m.translate(-MX0, -MY0);
  const loseta = (cx, cy, x, y) => m.drawImage(IMG.tiles, cx, cy, 16, 16, x, y, 16, 16);
  const rect = (x, y, w, h, c) => { m.fillStyle = c; m.fillRect(x, y, w, h); };
  const piso = (x, y) => { const v = r(); loseta(v < .09 ? 16 : v < .16 ? 32 : 0, 0, x, y); };
  for (let x = MX0; x < MX0 + MANCHO; x += 16) for (let y = -160; y < MY0 + MALTO; y += 16) loseta(r() < .25 ? 16 : 0, 80, x, y);
  rect(MX0, MY0, MANCHO, 48 - MY0, "rgba(6,7,10,.65)");
  rect(MX0, 183, MANCHO, MY0 + MALTO - 183, "rgba(6,7,10,.65)");
  rect(MX0, 40, -MX0, 143, "rgba(6,7,10,.65)"); rect(MAPW, 40, -MX0, 143, "rgba(6,7,10,.65)");
  for (let x = 0; x < MAPW; x += 16) {
    m.drawImage(IMG.water, 0, 0, 16, 16, x, 64, 16, 16);
    m.drawImage(IMG.water, 16, 0, 16, 16, x, 144, 16, 16);
    for (let y = 80; y < 144; y += 16) piso(x, y);
  }
  for (const y of [79, 144]) for (let x = 0; x < MAPW; x += 8) rect(x, y - 1, 7, 3, "#80827a");
  rect(0, 81, MAPW, 4, "rgba(0,0,0,.3)");
  const losa = (x, y, w, h) => { for (let i = 0; i < w; i += 16) for (let j = 0; j < h; j += 16) { m.save(); m.beginPath(); m.rect(x + i, y + j, Math.min(16, w - i), Math.min(16, h - j)); m.clip(); piso(x + i, y + j); m.restore(); } };
  const pretil = (x, y0, y1) => { for (let y = y0; y < y1; y += 7) { rect(x, y, 5, 6, "#282a26"); rect(x + 1, y + 1, 3, 4, "#70726a"); } };
  for (const s of SALAS) {
    const lejos = s.muro < 0, y0 = s.muro, y1 = s.top ? s.y1 : 183, b = puente(s), a = s.top ? 64 : 144;
    if (lejos) { losa(b, s.y1, 26, 64 - s.y1); pretil(b - 4, s.y1, 64); pretil(b + 25, s.y1, 64); }
    losa(s.x, y0, s.w, y1 - y0);
    if (s.top) for (let x = s.x; x < s.x + s.w; x += 16) loseta(0, 80, x, y0 - 16);
    pretil(s.x - 5, y0 - (s.top ? 16 : 0), y1); pretil(s.x + s.w, y0 - (s.top ? 16 : 0), y1);
    for (let y = a; y < a + 16; y += 4) { rect(b, y, 26, 4, "#3e2c1a"); rect(b + 1, y + 1, 24, 2, "#705230"); }
    rect(b - 2, a, 2, 16, "#4e3820"); rect(b + 26, a, 2, 16, "#4e3820");
    for (const [hx, hy] of [[s.x + 2, s.top ? y0 + 10 : 166], [s.x + s.w - 12, s.top ? y0 + 1 : 162]]) m.drawImage(IMG.items, 0, 32, 16, 16, hx, hy, 11, 11);
  }
  for (let x = 80; x < MAPW - 40; x += 112) if (!SALAS.some(s => x > s.x - 20 && x < s.x + s.w + 20)) loseta(64, 80, x, 48);
  for (const [x, y] of [[0, 80], [232, 80], [520, 80], [736, 80], [1040, 80], [1584, 80], [150, 130], [1440, 130]]) loseta(160, 64, x, y);
  for (const [x, y] of [[120, 128], [296, 80], [500, 128], [724, 80], [930, 128], [1150, 80], [1360, 128]]) loseta(32, 64, x, y);
  antorchas = [[60, 166], [MAPW - 60, 166], [774, -10], [824, -10]];
  for (let x = 52; x < MAPW; x += 104) if (!SALAS.some(s => x > s.x - 12 && x < s.x + s.w + 12)) antorchas.push([x, 56]);
  for (const s of SALAS.slice(0, 4)) antorchas.push([s.x + s.w / 2 + 14, s.top ? 52 : 176]);
}

// ------------------------------------------------------------ dibujo del mundo
let W = 800, H = 366, kw = 2, ku = 1.5, VW = 400, UIW = 534, AL = 244;
function medir() {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  W = cv.width = Math.round(cv.clientWidth * d);
  H = cv.height = Math.round(cv.clientHeight * d);
  kw = H / VH; VW = W / kw;
  ku = Math.min(H / 244, W / 470); UIW = W / ku; AL = H / ku;
}
addEventListener("resize", medir);

const niebla = document.createElement("canvas"), ng = niebla.getContext("2d");
let yo = null, inspecto = 0, marcador = false;
const fx = { libre: null, efectos: [], textos: [], cuerpos: [], temblor: 0, aviso: "", tAviso: 0, camX: null, camY: 0 };
const visible = u => veEquipo(yo.team, u);

function ovalo(x, y, rx, ry, color, relleno, grosor = 1) {
  g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, 7);
  if (relleno) { g.fillStyle = color; g.fill(); } else { g.strokeStyle = color; g.lineWidth = grosor; g.stroke(); }
}
function caja(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }

function dibujarHeroe(u) {
  const col = u.team === 0 ? ALLY : ENEMY, x = u.x, y = u.y, hoja = u.cls;
  ovalo(x, y - 1, 7, 3, "rgba(0,0,0,.45)", true);
  ovalo(x, y - 1, 9 + Math.sin(J.t * 5) * .4, 4, u === yo ? GOLD : col);
  const embiste = u.tAtq > 0 ? Math.sin((.36 - u.tAtq) / .36 * Math.PI) * 3 * u.dir : 0;
  const respira = u.quieto > .09 && u.tAtq <= 0 ? 1 + Math.sin(J.t * 3) * .025 : 1;
  const bote = u.quieto < .09 ? Math.abs(Math.sin(u.pasos / 4.2)) * .8 : 0;
  figura(hoja, cuadroDe(u, ANIM.heroe), 12, 15, FILA, x + embiste, y - bote, { borde: col, dir: u.dir, alto: respira, destello: u.golpe, alfa: u.tInv > 0 ? .4 : 1 });
  if (u.escudo > 0) { ovalo(x, y - 7, 10, 11, "rgba(127,200,255,.25)", true); ovalo(x, y - 7, 10 + Math.sin(J.t * 9) * .5, 11, "#7fc8ff"); }
  if (u.cura > 0) for (let i = 0; i < 3; i++) { const f = (J.t * 1.6 + i / 3) % 1; caja(x - 6 + i * 5, y - 4 - f * 14, 1, 3, "#70ff80"); caja(x - 7 + i * 5, y - 3 - f * 14, 3, 1, "#70ff80"); }
  if (u.portal > 0) { const f = 1 - u.portal / 2.5; for (let i = 0; i < 3; i++) ovalo(x, y - 2 - ((J.t * 2 + i / 3) % 1) * 16, 9, 3, "rgba(128,208,255,.8)"); caja(x - 10, y + 4, 20 * f, 2, "#80d0ff"); }
  if (u.stun > 0) for (let i = 0; i < 3; i++) caja(x + Math.cos(J.t * 7 + i * 2.1) * 7, y - 18 + Math.sin(J.t * 7 + i * 2.1) * 2, 2, 2, "#ffe060");
  caja(x - 16, y - 25, 31, 8, "#000");
  caja(x - 15, y - 24, 7, 6, col);
  g.save(); g.translate(x - 11.5, y - 24); g.scale(.7, .75); texto(u.lv, 0, 0, WHITE, true); g.restore();
  caja(x - 7, y - 24, 21 * Math.max(0, u.hp) / u.max, 3, u.team ? "#de3830" : "#54d64a");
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
function dibujarTropa(u) {
  const col = u.team === 0 ? ALLY : u.team === 1 ? ENEMY : NEUTRAL, x = u.x, y = u.y, k = u.jefe ? 1.5 : u.grande ? 1.25 : 1;
  ovalo(x, y - 1, 6 * k, 2.5 * k, "rgba(0,0,0,.45)", true);
  const embiste = u.tAtq > 0 ? Math.sin((.36 - u.tAtq) / .36 * Math.PI) * 3 * u.dir : 0;
  const nace = u.nace > 0 ? 1 - u.nace * 2 : 1;
  const late = u.jefe && u.tAtq <= 0 ? 1 + Math.sin(J.t * 4) * .08 : 1;
  figura(u.spr, cuadroDe(u, ANIM[u.spr]), u.fw, u.fh, 0, x + embiste, y,
    { dir: u.spr === "goo" ? 1 : u.dir, k, alto: late * Math.max(.2, nace), borde: col, destello: u.golpe });
  if (u.stun > 0) for (let i = 0; i < 2; i++) caja(x + Math.cos(J.t * 7 + i * 3.1) * 5, y - u.fh * k - 6, 2, 2, "#ffe060");
  const an = u.jefe ? 36 : 12;
  caja(x - an / 2 - 1, y - u.fh * k - 4, an + 2, 3, "#000");
  caja(x - an / 2, y - u.fh * k - 3, an * Math.max(0, u.hp) / u.max, 1, u.team === yo.team && u.hp < u.max * .5 ? "#c0ffc0" : col);
}
function dibujarCuartel(u) {
  const col = u.team === 0 ? ALLY : ENEMY, x = u.x, y = u.y;
  ovalo(x, y - 1, 15, 5, "rgba(20,22,20,.8)", true);
  if (u.hp <= 0) { for (const [a, b, w] of [[-10, -4, 9], [-2, -6, 6], [4, -3, 8]]) caja(x + a, y + b, w, 4, "#4a3420"); caja(x - 5, y - 9, 3, 7, "#2c2014"); return; }
  const t = u.golpe > 0 ? Math.sin(J.t * 80) : 0;
  caja(x - 12 + t, y - 16, 24, 15, "#2c1e10"); caja(x - 11 + t, y - 15, 22, 13, "#6a4a2a");
  for (let i = -11; i < 11; i += 4) caja(x + i + t, y - 15, 1, 13, "#4a3420");
  for (let i = 0; i < 6; i++) caja(x - 14 + i * 2 + t, y - 17 - i * 2, 28 - i * 4, 2, i % 2 ? col : "#20242a");
  caja(x - 4 + t, y - 9, 8, 8, "#14100a");
  for (const i of [-15, 13]) { caja(x + i, y - 13, 2, 13, "#3a2a18"); caja(x + i, y - 14, 2, 2, "#8a8c84"); }
  if (u.clase) { caja(x - 2, y - 34, 1, 9, "#c8c8b8"); caja(x - 1, y - 34, 6, 4, col); } else { caja(x - 4, y - 33, 8, 1, "#c8c8b8"); caja(x - 1, y - 35, 2, 9, col); }
  caja(x - 13, y - 40, 26, 4, "#000"); caja(x - 12, y - 39, 24 * u.hp / u.max, 2, col);
}
function dibujarEstructura(u) {
  if (u.tipo === "cuartel") return dibujarCuartel(u);
  const col = u.team === 0 ? ALLY : ENEMY, cristal = u.tipo === "base", x = u.x, y = u.y;
  ovalo(x, y - 1, cristal ? 17 : 10, cristal ? 7 : 4, "rgba(30,32,30,.9)", true);
  ovalo(x, y - 1, cristal ? 17 : 10, cristal ? 7 : 4, col);
  if (u.hp <= 0) { caja(x - 7, y - 4, 14, 4, "#55574f"); caja(x - 3, y - 8, 5, 4, "#6b6d65"); caja(x + 5, y - 6, 3, 3, "#6b6d65"); return; }
  const tiembla = u.golpe > 0 ? Math.sin(J.t * 80) : 0;
  if (cristal) {
    const flota = Math.sin(J.t * 2 + u.team * 3) * 1.5;
    ovalo(x, y - 18, 22, 24, u.team ? "rgba(255,150,60,.12)" : "rgba(90,190,255,.12)", true);
    const dano = u.hp < u.max * .33 ? 3 : u.hp < u.max * .66 ? 2 : u.hp < u.max ? 1 : 0;
    g.drawImage(IMG.spire, dano * 30, u.team ? 82 : 0, 30, 41, x - 15 + tiembla, y - 40 + flota, 30, 41);
  } else {
    g.drawImage(IMG.pylon, 11, 0, 11, 20, x - 8 + tiembla, y - 29, 16, 30);
    ovalo(x, y - 30, 3 + Math.sin(J.t * 4), 3 + Math.sin(J.t * 4), u.team ? "rgba(255,90,70,.8)" : "rgba(110,200,255,.8)", true);
  }
  const an = cristal ? 32 : 24, ay = y - (cristal ? 47 : 39);
  caja(x - an / 2 - 1, ay, an + 2, 4, "#000");
  caja(x - an / 2, ay + 1, an * u.hp / u.max, 2, col);
  if (cristal && protegido(u)) texto("protegido", x, ay - 9, GREY, true);
  if (!cristal && u.o && vivo(u.o)) ovalo(u.o.x, u.o.y - 1, 10, 5, "#ff9040");
}
function dibujarCuerpo(c) {
  const hoja = c.tipo === "heroe" ? c.cls : c.spr, a = ANIM[c.tipo === "heroe" ? "heroe" : c.spr];
  const l = a.morir[1], fr = l[Math.min(l.length - 1, Math.floor(c.t * a.morir[0]))];
  figura(hoja, fr, c.tipo === "heroe" ? 12 : c.fw, c.tipo === "heroe" ? 15 : c.fh, c.tipo === "heroe" ? FILA : 0, c.x, c.y,
    { dir: c.dir, k: c.jefe ? 1.5 : c.grande ? 1.25 : 1, alfa: Math.min(1, (1.3 - c.t) * 2) });
}
function dibujarEfecto(e) {
  if (e.tipo === "chispa") caja(e.x, e.y, 1.5, 1.5, e.c);
  else if (e.tipo === "rastro") { g.globalAlpha = e.t * 6; caja(e.x - 1.5, e.y - 1.5, 3, 3, e.c); g.globalAlpha = 1; }
  else if (e.tipo === "tajo") {
    const f = 1 - e.t / .16, a0 = e.dir > 0 ? -1.4 + f : 4.5 - f;
    g.strokeStyle = e.c; g.lineWidth = 2 * (1 - f) + .5; g.beginPath(); g.arc(e.x - e.dir * 4, e.y, 8, a0, a0 + e.dir * 1.6, e.dir < 0); g.stroke();
  } else if (e.tipo === "estela") figura(e.cls, 3, 12, 15, FILA, e.x, e.y, { dir: e.dir, alfa: e.t * 2.2 });
  else if (e.tipo === "giro") {
    const a = (1 - e.t / .35) * 12.5;
    for (let i = 0; i < 3; i++) { g.strokeStyle = i ? "rgba(200,220,255,.6)" : "#fff"; g.lineWidth = 3 - i; g.beginPath(); g.ellipse(e.u.x, e.u.y - 6, 26 + i * 5, 16 + i * 3, 0, a - i * .5, a - i * .5 + 2.4); g.stroke(); }
  } else if (e.tipo === "onda") { const f = 1 - e.t / .5; for (const m of [1, .7]) ovalo(e.u.x, e.u.y - 3, e.r * f * m + 4, (e.r * f * m + 4) * .65, e.c, false, 3 * (1 - f) + .5); }
  else if (e.tipo === "nivel") {
    const f = 1 - e.t / .9;
    g.globalAlpha = Math.min(1, e.t * 2);
    caja(e.u.x - 6, e.u.y - 40 * Math.min(1, f * 2), 12, 40 * Math.min(1, f * 2), "rgba(255,220,100,.25)");
    for (let i = 0; i < 4; i++) caja(e.u.x - 8 + i * 5, e.u.y - ((f * 2 + i * .23) % 1) * 30, 1, 3, "#ffe080");
    ovalo(e.u.x, e.u.y - 1, 8 + f * 8, 4 + f * 4, "#ffd650");
    g.globalAlpha = 1;
  } else if (e.tipo === "moneda") { g.drawImage(IMG.items, 32, 16, 16, 16, e.x - 4, e.y - 8 - (.5 - e.t) * 22, 9, 9); }
}

function dibujarMundo() {
  // el heroe del jugador siempre al medio
  // si moviste la camara (arrastrando o por el minimapa) se queda ahi hasta que muevas al heroe
  const foco = J.intro > 0 && J.est ? camaraIntro() : fx.libre || { x: yo.x, y: yo.y - 8 };
  const mx = foco.x - VW / 2, my = foco.y - VH / 2;
  if (fx.camX === null || J.intro > 0 || Math.hypot(fx.camX - mx, fx.camY - my) > 90) { fx.camX = mx; fx.camY = my; }
  else { fx.camX += (mx - fx.camX) * .3; fx.camY += (my - fx.camY) * .3; }
  const t = fx.temblor > 0 ? fx.temblor * 5 : 0;
  const cam = Math.round(fx.camX * kw) / kw, camy = Math.round(fx.camY * kw) / kw, sx = Math.sin(performance.now() / 17) * t, sy = Math.cos(performance.now() / 13) * t;
  g.setTransform(kw, 0, 0, kw, (-cam + sx) * kw, (-camy + sy) * kw);
  g.imageSmoothingEnabled = false;
  g.drawImage(fondo, MX0, MY0);
  const en = x => x > cam - 40 && x < cam + VW + 40;
  // agua que corre y goteo de los desagues
  for (let x = Math.floor(cam / 23) * 23; x < cam + VW; x += 23) {
    const f = (J.t * 9 + x * .37) % 23;
    caja(x + f, 68 + (x % 7), 4, .7, "rgba(170,230,210,.35)"); caja(x + 23 - f, 150 + (x % 9), 3, .7, "rgba(170,230,210,.3)");
  }
  for (let x = 80; x < MAPW - 40; x += 112) if (en(x) && !SALAS.some(s => x > s.x - 20 && x < s.x + s.w + 20)) {
    for (let i = 0; i < 3; i++) { const f = (J.t * 1.4 + i / 3 + x * .01) % 1; caja(x + 7 + (i % 2), 60 + f * 14, 1, 3, "#5aa08c"); }
  }
  const parpadeo = Math.floor(J.t * 8);
  for (const [x, y] of antorchas) {
    if (!en(x)) continue;
    const r = 29 + Math.sin(J.t * 11 + x) * 2, luz = g.createRadialGradient(x, y - 3, 2, x, y - 3, r);
    luz.addColorStop(0, "rgba(255,150,40,.32)"); luz.addColorStop(1, "rgba(255,150,40,0)");
    g.fillStyle = luz; g.fillRect(x - 32, y - 35, 64, 64);
    caja(x, y, 2, 6, "#5c3e22");
    const alto = 5 + (parpadeo + x) % 3;
    caja(x - 1, y - alto + 2, 4, alto - 2, "#ff8c1e"); caja(x, y - 3, 2, 3, "#ffe678");
    const f = (J.t * .9 + x * .13) % 1;
    g.globalAlpha = 1 - f; caja(x + Math.sin(f * 9 + x) * 3, y - 6 - f * 16, 1, 1, "#ffb040"); g.globalAlpha = 1;
  }
  const vistas = J.u.filter(u => u.team === yo.team && vivo(u)).map(u => [u.x, u.y, RADIO_VISTA[u.tipo] - 6]);
  for (const c of fx.cuerpos) if (en(c.x) && (c.team === yo.team || vistas.some(v => Math.hypot(c.x - v[0], c.y - v[1]) < v[2]))) dibujarCuerpo(c);
  for (const z of J.zonas) if (z.r && z.t > 0) { ovalo(z.x, z.y, z.r, z.r * .65, z.c, false, 1); g.globalAlpha = .15; ovalo(z.x, z.y, z.r, z.r * .65, z.c, true); g.globalAlpha = 1; }
  const lista = J.u.filter(u => (estructura(u) || vivo(u)) && en(u.x) && visible(u)).sort((a, b) => a.y - b.y);
  for (const u of lista) (u.tipo === "heroe" ? dibujarHeroe : estructura(u) ? dibujarEstructura : dibujarTropa)(u);
  // polvo al correr
  for (const u of lista) if (u.tipo === "heroe" && u.quieto < .09) for (let i = 0; i < 3; i++) { const f = (u.pasos / 14 + i / 3) % 1; g.globalAlpha = .5 * (1 - f); caja(u.x - u.dir * (5 + f * 9), u.y - 1 - f * 3 + i, 2, 2, "#b0b0a0"); g.globalAlpha = 1; }
  for (const b of J.balas) { ovalo(b.x, b.y, 3.5, 3.5, b.c, true); caja(b.x - 1, b.y - 1, 2, 2, WHITE); }
  for (const e of fx.efectos) dibujarEfecto(e);
  if (pantalla === "juego" && !(J.intro > 0)) { dibujarBlanco(); dibujarMira(); }
  // niebla de guerra
  const nw = Math.ceil(VW);
  if (niebla.width !== nw) { niebla.width = nw; niebla.height = VH + 1; }
  ng.globalCompositeOperation = "source-over";
  ng.clearRect(0, 0, nw, VH + 1);
  ng.fillStyle = "rgba(4,6,16,.64)"; ng.fillRect(0, 0, nw, VH + 1);
  ng.globalCompositeOperation = "destination-out";
  for (const [x, wy, r] of vistas) {
    const px = x - cam, y = wy - camy;
    if (px < -r - 30 || px > nw + r + 30) continue;
    const gr = ng.createRadialGradient(px, y, r * .65, px, y, r + 25);
    gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    ng.fillStyle = gr; ng.fillRect(px - r - 25, y - r - 25, 2 * r + 50, 2 * r + 50);
  }
  g.drawImage(niebla, cam, camy);
  // numeros flotantes encima de todo
  for (const s of fx.textos) if (en(s.x)) { g.globalAlpha = Math.min(1, s.t * 2.5); g.save(); g.translate(s.x, s.y); g.scale(.8, .8); texto(s.s, 0, 0, s.color, true); g.restore(); g.globalAlpha = 1; }
}

// ------------------------------------------------------------ piezas de la interfaz
let pantalla = "carga", zonas = [], confirmar = 0, tienda = null, chatAbierto = false, esperando = null;
const vista = { pestana: "basicos", elegido: "espadaR" };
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
  atk: () => ({ x: UIW - 40, y: AL - 38, r: 30 }),
  h0: () => ({ x: UIW - 96, y: AL - 24, r: 17 }), h1: () => ({ x: UIW - 90, y: AL - 66, r: 17 }),
  h2: () => ({ x: UIW - 56, y: AL - 92, r: 17 }), h3: () => ({ x: UIW - 19, y: AL - 100, r: 18 }),
  chat: () => ({ x: 17, y: 45, r: 12 }),
  i0: () => ({ x: UIW - 130, y: AL - 46, r: 13 }), i1: () => ({ x: UIW - 124, y: AL - 77, r: 13 }), i2: () => ({ x: UIW - 100, y: AL - 104, r: 13 }),
  i3: () => ({ x: UIW - 132, y: AL - 15, r: 13 }), i4: () => ({ x: UIW - 80, y: AL - 132, r: 13 }), i5: () => ({ x: UIW - 153, y: AL - 101, r: 13 }), negar: () => ({ x: UIW - 52, y: AL - 135, r: 13 }), tiendaB: () => ({ x: UIW - 20, y: 58, r: 15 }),
  fijar: () => ({ x: UIW - 19, y: AL - 137, r: 14 }),
};
function lugar(n) {
  const b = MOVIBLES[n](), d = ajustes.pos[n];
  if (d) { b.x = Math.max(b.r, Math.min(UIW - b.r, b.x + d[0])); b.y = Math.max(b.r, Math.min(AL - b.r, b.y + d[1])); }
  return b;
}

// ------------------------------------------------------------ interfaz de la partida
function interfaz() {
  const h = yo, cx = UIW / 2, editando = pantalla === "mover";
  minimapa();
  const mw = MM.w;
  panel(MM.x, 65, mw, 13);
  texto(h.kills + " / " + h.muertes + "  tropas " + h.last + "  neg " + h.negados, MM.x + mw / 2, 67, WHITE, true);
  // marcador
  panel(cx - 46, 3, 92, 26);
  const muertes = team => J.heroes.filter(p => p.team !== team).reduce((a, p) => a + p.muertes, 0);
  texto(muertes(0), cx - 30, 9, ALLY, true, 2); texto(muertes(1), cx + 30, 9, ENEMY, true, 2);
  zona({ x: cx - 46, y: 3, w: 92, h: 26, accion: () => { marcador = !marcador; } });
  texto(reloj(J.t), cx, 8, WHITE, true);
  const falta = Math.ceil(J.minuto - J.t);
  texto("monstruos " + falta, cx, 18, GREY, true);
  const rivales = retratos();
  if (fx.tAviso > 0) texto(fx.aviso, cx, rivales ? 60 : 33, GOLD, true);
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
  texto("Siguiente", x0s + 5, 36, GREY);
  if (p) {
    const c = cotizar(h, p).precio, listoC = h.oro >= c;
    panel(x0s + 4, 47, 20, 20, listoC ? "#54d64a" : GOLD, "#101214"); objeto(p, x0s + 14, 57);
    texto(OBJETOS[p].n.split(" ")[0], x0s + 28, 49);
    texto(listoC ? "Comprar!" : Math.floor(h.oro) + "/" + c, x0s + 28, 58, listoC ? "#80ff70" : GOLD);
    caja(x0s + 4, 71, 68, 4, "#0c0c0c"); caja(x0s + 5, 72, 66 * Math.min(1, h.oro / c), 2, listoC ? "#54d64a" : GOLD);
    zona({ x: x0s, y: 32, w: 76, h: 48, accion: compraRapida });
  } else {
    texto("Elige una", x0s + 38, 52, WHITE, true); texto("meta", x0s + 38, 62, WHITE, true);
    zona({ x: x0s, y: 32, w: 76, h: 48, accion: () => abrirTienda("mejoras") });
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
  const bc = lugar("chat");
  circulo(bc.x, bc.y, bc.r - 1);
  caja(bc.x - 6, bc.y - 5, 13, 8, "#dee0d4"); caja(bc.x - 3, bc.y + 3, 3, 3, "#dee0d4"); for (const i of [-4, -1, 2]) caja(bc.x + i, bc.y - 2, 2, 2, "#1c1e1c");
  zona({ x: bc.x, y: bc.y, r: bc.r, mueve: "chat", accion: () => { chatAbierto = !chatAbierto; } });
  if (chatAbierto) ["Ataquemos", "Vuelvo a base", "Ayuda!", "Bien jugado", "GG"].forEach((m, i) =>
    boton(m, bc.x + 46, bc.y + 16 + i * 17, 78, () => decir(m), "#969c8a", "rgba(36,38,34,.97)", 16));
  // joystick
  const j = lugar("joy"), jx = stick.activo ? stick.cx : j.x, jy = stick.activo ? stick.cy : j.y;
  ovalo(jx, jy, 32, 32, "rgba(200,205,190,.16)", true); ovalo(jx, jy, 32, 32, "rgba(200,205,190,.6)");
  ovalo(jx + stick.x * 20, jy + stick.y * 20, 13, 13, "rgba(200,205,190,.55)", true);
  if (editando) zona({ x: j.x, y: j.y, r: j.r, mueve: "joy" });
  // ataque y habilidades
  const a = lugar("atk");
  circulo(a.x, a.y, a.r, atacando ? GOLD : "#c8cdbe");
  g.drawImage(IMG.items, 0, 96, 16, 16, a.x - 24, a.y - 24, 48, 48);
  zona({ x: a.x, y: a.y, r: a.r, mueve: "atk", ataque: true });
  CLASES[h.cls].hab.forEach((s, i) => {
    const b = lugar("h" + i), n = h.niv[i], m = n ? s.m[n - 1] : 0, sinMana = n && h.mana < m;
    circulo(b.x, b.y, b.r, i === 3 ? GOLD : "#969c8a");
    g.globalAlpha = !n ? .25 : sinMana ? .4 : 1;
    g.drawImage(IMG.items, s.ic[0] * 16, s.ic[1] * 16, 16, 16, b.x - 8, b.y - 12, 16, 16);
    g.globalAlpha = 1;
    texto(s.n, b.x, b.y + 4, n ? sinMana ? "#80a0ff" : WHITE : GREY, true);
    for (let k = 0; k < s.cd.length; k++) caja(b.x - s.cd.length * 2.5 + k * 5, b.y + 13, 4, 2, k < n ? GOLD : "#55584f");
    if (n && h.hab[i] > 0) {
      g.fillStyle = "rgba(0,0,0,.68)"; g.beginPath(); g.moveTo(b.x, b.y);
      g.arc(b.x, b.y, b.r - 1, -1.57, -1.57 + 6.283 * Math.min(1, h.hab[i] / s.cd[n - 1])); g.fill();
      texto(Math.ceil(h.hab[i]), b.x, b.y - 8, WHITE, true, 2);
    }
    zona({ x: b.x, y: b.y, r: b.r, mueve: "h" + i, apunta: ["h", i] });
    if (puedeAprender(h, i)) {
      const px = b.x - 14, py = b.y - 15, r = 8 + Math.sin(performance.now() / 160);
      circulo(px, py, r, GOLD); caja(px - 4, py - 1, 9, 2, GOLD); caja(px - 1, py - 4, 2, 9, GOLD);
      zona({ x: px, y: py, r: 11, accion: () => pedir("aprender", i) });
    }
  });
  // nivel, objetos, vida y mana
  const x0 = Math.max(104, Math.min(cx - 78, UIW - 284)), y0 = AL - 52;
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
    zona({ x, y: y0, w: 24, h: 24, apunta: act && act.mira === "punto" ? ["o", i] : null, accion: () => pedir("usar", i) });
  }
  caja(x0 + 12, y0 + 26, 154, 2, "#000"); caja(x0 + 12, y0 + 26, 154 * (h.lv >= NIVEL_MAX ? 1 : h.xp / xpPara(h.lv)), 2, GOLD);
  // barras delgadas de vida y mana
  for (const [y, v, max, c] of [[AL - 23, h.hp, h.max, "#368c30"], [AL - 12, h.mana, h.maxMana, "#3454aa"]]) {
    caja(x0 + 12, y, 154, 10, "#000");
    caja(x0 + 13, y + 1, 152 * Math.max(0, v) / max, 8, c);
    mini(Math.ceil(v) + " / " + Math.round(max), x0 + 89, y + 1.5, WHITE, true, .85);
  }
  botonesDeObjetos(h);
  estadosActivos(y0 - 23);
  if (apunta && !apunta.tecla && apunta.arrastrado) { const no = cancelando(apunta); circulo(cx + 140, 30, 15, no ? "#ff5040" : "#969c8a"); texto("X", cx + 140, 22, no ? "#ff5040" : WHITE, true, 2); mini("cancelar", cx + 140, 46, GREY); }
  if (fx.libre) texto("Mueve el joystick para volver a tu heroe", cx, AL - 98, "#c8c8b8", true);
  if (h.muerto > 0) texto("Revives en " + Math.ceil(h.muerto), cx, AL / 2 - 30, WHITE, true, 2);
}
function decir(m) { pedir("habla", m); chatAbierto = false; }
function compraRapida() {
  const p = siguientePieza(yo);
  if (!p) return abrirTienda("mejoras");
  pedir("comprar", p);
}
function abrirTienda(pestana) {
  if (tienda && !pestana) { tienda = null; return; }
  tienda = true; chatAbierto = false;
  if (pestana) vista.pestana = pestana;
  if (yo.meta) vista.elegido = yo.meta;
}

// ------------------------------------------------------------ tienda (la partida sigue corriendo)
function ventanaTienda() {
  const h = yo, x = Math.round(UIW / 2 - 195), y = 20, lista = vista.pestana === "basicos" ? BASICOS : MEJORAS;
  zonas = [];
  panel(x, y, 390, 188, "#969c8a", "rgba(30,32,28,.98)");
  zona({ x, y, w: 390, h: 188, accion: () => {} });
  texto("TIENDA", x + 8, y + 7, GOLD, false, 2);
  [["basicos", "Basicos"], ["mejoras", "Recetas"]].forEach(([id, n], i) =>
    boton(n, x + 100 + i * 56, y + 5, 52, () => { vista.pestana = id; vista.elegido = id === "basicos" ? "espada" : "espadaR"; }, vista.pestana === id ? GOLD : "#969c8a", "#101210", 16));
  boton("X", x + 376, y + 5, 18, () => { tienda = null; }, ENEMY, "#101210", 16);
  lista.forEach((id, i) => {
    const bx = x + 6 + (i % 5) * 40, by = y + 26 + Math.floor(i / 5) * 40, c = cotizar(h, id).precio;
    panel(bx, by, 38, 38, vista.elegido === id ? GOLD : h.meta === id ? "#54d64a" : "#969c8a", "#101210");
    objeto(id, bx + 19, by + 15, 1.5);
    texto(c, bx + 19, by + 28, h.oro >= c ? GOLD : "#a08060", true);
    zona({ x: bx, y: by, w: 38, h: 38, accion: () => { if (vista.elegido === id) pedir("comprar", id); else vista.elegido = id; } });
  });
  // detalle y receta
  const dx = x + 210, o = OBJETOS[vista.elegido], q = cotizar(h, vista.elegido);
  panel(dx, y + 24, 174, 158, "#969c8a", "#101210");
  const nodo = (cx, cy, id, tengo) => {
    panel(cx - 12, cy - 12, 24, 24, tengo ? "#54d64a" : "#969c8a", "#1e201c"); objeto(id, cx, cy);
    zona({ x: cx - 12, y: cy - 12, w: 24, h: 24, accion: () => { vista.elegido = id; vista.pestana = OBJETOS[id].de ? "mejoras" : "basicos"; } });
  };
  texto(o.n, dx + 87, y + 29, WHITE, true);
  nodo(dx + 87, y + 50, vista.elegido, false);
  if (o.de) {
    const tengo = h.inv.filter(Boolean).map(i => i.id);
    caja(dx + 87, y + 62, 1, 5, GREY); caja(dx + 67, y + 66, 41, 1, GREY);
    o.de.forEach((id, i) => {
      const nx = dx + 67 + i * 40, k = tengo.indexOf(id);
      if (k >= 0) tengo.splice(k, 1);
      caja(nx, y + 66, 1, 4, GREY);
      nodo(nx, y + 82, id, k >= 0);
      texto(k >= 0 ? "lista" : precioTotal(id), nx + 24 * (i ? 1 : -1), y + 78, k >= 0 ? "#80ff70" : GOLD, true);
    });
  }
  o.d.forEach((l, i) => texto(l, dx + 87, y + (o.de ? 101 : 72) + i * 10, i ? "#c8c8b8" : WHITE, true));
  if (o.act) texto("Espera " + o.act.cd + " s entre usos", dx + 87, y + 133, GOLD, true);
  boton("Comprar " + q.precio, dx + 46, y + 154, 82, () => pedir("comprar", vista.elegido), h.oro >= q.precio ? "#54d64a" : "#80604a", h.oro >= q.precio ? "#245022" : "#2a2420");
  boton(h.meta === vista.elegido ? "Es tu meta" : "Fijar meta", dx + 132, y + 154, 76, () => { h.meta = vista.elegido; pedir("meta", vista.elegido); }, h.meta === vista.elegido ? GOLD : "#969c8a");
  // vender
  texto("Vender (mitad):", x + 8, y + 150, GREY);
  h.inv.forEach((it, i) => {
    const bx = x + 8 + i * 24;
    panel(bx, y + 159, 22, 22, "#666a5e", "#101210");
    if (it) { objeto(it.id, bx + 11, y + 170); zona({ x: bx, y: y + 159, w: 22, h: 22, accion: () => pedir("vender", i) }); }
  });
}

