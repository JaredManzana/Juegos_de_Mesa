// Shattered Ancient: disparos con su dibujo y una animacion distinta para cada habilidad y objeto
"use strict";

// dibuja una casilla de items.png girada (las armas de la hoja apuntan arriba a la derecha)
function pieza(c, f, x, y, k = 1, giro = 0, alfa = 1) {
  g.save(); g.globalAlpha = alfa; g.translate(Math.round(x), Math.round(y)); g.rotate(giro);
  g.drawImage(IMG.items, c * 16, f * 16, 16, 16, -8 * k, -8 * k, 16 * k, 16 * k);
  g.restore();
}
const arma = (ic, x, y, ang, k = .8, alfa = 1) => pieza(ic[0], ic[1], x, y, k, ang + Math.PI / 4, alfa);
const FLECHA = [0, 10], LANZA = [2, 8], DARDO = [4, 10];

// ------------------------------------------------------------ disparos: b.tp dice que dibujo lleva, b.a hacia donde va
function dibujarBala(b) {
  const x = b.x, y = b.y, a = b.a || 0, dx = Math.cos(a), dy = Math.sin(a);
  const rastro = (color, n, paso, lado) => { for (let i = 1; i <= n; i++) { g.globalAlpha = 1 - i / (n + 1); caja(Math.round(x - dx * i * paso + Math.sin(J.t * 30 + i * 2) * 1.2), Math.round(y - dy * i * paso), lado, lado, color); } g.globalAlpha = 1; };
  if (b.tp === "roca") { rastro("#706860", 5, 4, 3); const r = J.t * 12; discoPx(x, y, 6, 6, "#26262a"); discoPx(x, y, 5, 5, "#8a8a90"); caja(Math.round(x + Math.cos(r) * 2) - 1, Math.round(y + Math.sin(r) * 2) - 1, 3, 3, "#c0c0c8"); }
  else if (b.tp === "daga") { rastro("#a0a8ff", 6, 4, 1); arma([3, 6], x, y, a, 1); }
  else if (b.tp === "fatuo") { rastro("#40e070", 8, 4, 3); discoPx(x, y, 5, 5, "#0c3018"); discoPx(x, y, 4, 4, "#40e070"); discoPx(x, y, 2, 2, "#e0ffe0"); }
  else if (b.tp === "bala") { for (let i = 1; i < 12; i++) { g.globalAlpha = 1 - i / 12; caja(Math.round(x - dx * i * 5), Math.round(y - dy * i * 5), 3, 3, "#fff0a0"); } g.globalAlpha = 1; discoPx(x, y, 3, 3, "#14140f"); discoPx(x, y, 2, 2, "#ffffff"); }
  else if (b.tp === "flecha") { rastro("#e8d8a0", 3, 4, 1); arma(FLECHA, x, y, a, .8); }
  else if (b.tp === "lanza") { rastro("#fff0c0", 7, 4, 2); arma(LANZA, x, y, a, 1.25); }
  else if (b.tp === "dardo") { rastro("#80ff60", 6, 4, 2); arma(DARDO, x, y, a, .9); }
  else if (b.tp === "energia" || b.tp === "misil") {
    const g_ = b.tp === "misil" ? 2 : 1, late = Math.floor(J.t * 16) % 2;
    rastro(b.c, 3 + g_ * 3, 3, 1 + g_);
    discoPx(x, y, 2 + g_, 2 + g_, b.c); discoPx(x, y, g_, g_, "#ffffff");
    for (let i = 0; i < 4; i++) { const r = J.t * 14 + i * 1.571; caja(Math.round(x + Math.cos(r) * (3 + g_ * 2 + late)), Math.round(y + Math.sin(r) * (3 + g_ * 2 + late)), 1, 1, "#f0d8ff"); }
  } else if (b.tp === "luz") {
    rastro("#fff0a0", 4, 3, 2);
    const X = Math.round(x), Y = Math.round(y);
    caja(X - 1, Y - 4, 3, 9, "#ffe060"); caja(X - 4, Y - 1, 9, 3, "#ffe060"); caja(X - 1, Y - 1, 3, 3, "#ffffff");
  } else { discoPx(x, y, 3, 3, "#000"); discoPx(x, y, 2, 2, b.c); caja(Math.round(x), Math.round(y) - 1, 1, 1, "#fff"); rastro(b.c, 3, 3, 1); }
}
// que dibujo lleva el ataque de cada quien
const balaDe = u => u.tipo === "heroe" ? { huntress: "flecha", mage: "energia", cleric: "luz", hechicera: "energia", liche: "energia", pugna: "energia", arcanista: "energia", piromante: "energia", hechicero: "energia", tronador: "energia", reina: "energia", vudu: "energia", serpientes: "energia", segador: "energia", vacio: "energia", lunar: "flecha", ventolera: "flecha", vibora: "dardo" }[u.cls] : undefined;

// ------------------------------------------------------------ piezas de animacion
// d(f) se llama en cada cuadro con f de 0 a 1
// bando del que lanza: las areas y proyectiles llevan un aro celeste (tu equipo) o rojo (enemigo)
let bando = null;
const colorBando = t => !yo || t === undefined || t < 0 ? null : t === yo.team ? "#40d8ff" : "#ff2818";
function marcaBando(c, x, y, r) {
  if (!c) return;
  anilloPx(x, y + 1, r + 3, (r + 3) * .65, "#14140f", 1);
  anilloPx(x, y, r + 3, (r + 3) * .65, c, 2, 5, -J.t * 4);
}
function anim(dur, d) { fx.efectos.push({ tipo: "fx", t: dur, dur, d }); }
const suerte = (i, k = 1) => { const v = Math.sin(i * 91.7 + k * 47.3) * 4375.85; return v - Math.floor(v); };
const apagar = f => Math.min(1, (1 - f) * 3);
function anillo(x, y, r, color, dur = .5, grosor = 2) { const c = bando; anim(dur, f => { if (r >= 24) { g.globalAlpha = apagar(f); marcaBando(c, x, y, r); } g.globalAlpha = 1 - f; anilloPx(x, y, r * (.3 + .7 * f), r * (.3 + .7 * f) * .65, color, grosor); g.globalAlpha = 1; }); }
function nube(x, y, r, color, dur = .8, n = 16) {
  anim(dur, f => { g.globalAlpha = apagar(f) * .75; for (let i = 0; i < n; i++) { const a = suerte(i) * 6.283, d = r * (.2 + .8 * suerte(i, 2)) * (.4 + .6 * f), t = (3 + suerte(i, 3) * 4) * (1 - f * .5); discoPx(x + Math.cos(a) * d, y + Math.sin(a) * d * .6 - f * 8, t, t * .8, color); } g.globalAlpha = 1; });
}
// cosas que caen del cielo dentro de un circulo
function cae(x, y, r, n, dur, dibuja, alto = 110) {
  const c = bando;
  anim(dur, f => { g.globalAlpha = apagar(f); marcaBando(c, x, y, r); g.globalAlpha = 1; for (let i = 0; i < n; i++) {
    const sale = suerte(i, 5) * .72, p = (f - sale) / .28;
    if (p < 0) continue;
    const a = suerte(i) * 6.283, d = Math.sqrt(suerte(i, 2)) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .65;
    if (p < 1) dibuja(px - (1 - p) * alto * .25, py - (1 - p) * alto, p, false); else dibuja(px, py, 1, true, apagar(f));
  } });
}
const cruz = (x, y, c, k = 1) => { const X = Math.round(x), Y = Math.round(y); caja(X - k, Y - 3 * k, 2 * k, 6 * k, c); caja(X - 3 * k, Y - k, 6 * k, 2 * k, c); };
function suben(seguir, r, color, dur = 1, forma = "cruz") {
  anim(dur, f => { const u = seguir(); if (!u) return; for (let i = 0; i < 9; i++) { const p = (f * 1.5 + suerte(i)) % 1; g.globalAlpha = (1 - p) * apagar(f); const x = u.x + (suerte(i, 2) - .5) * r * 2, y = u.y - p * 26 + (suerte(i, 3) - .5) * r * .6; if (forma === "cruz") cruz(x, y, color); else { caja(x, y, 2, 2, color); caja(x, y - 2, 1, 2, "#fff"); } g.globalAlpha = 1; } });
}
function columna(x, y, color, dur = .7, ancho = 9) {
  anim(dur, f => { const w = Math.max(1, Math.round(ancho * Math.sin(Math.min(1, f * 1.3) * Math.PI))); g.globalAlpha = .55 * apagar(f); caja(x - w, y - 130, 2 * w, 130, color); g.globalAlpha = .9 * apagar(f); caja(x - w / 3, y - 130, Math.max(1, w / 1.5), 130, "#fff"); g.globalAlpha = 1; anilloPx(x, y, ancho + f * 12, (ancho + f * 12) * .5, color, 2); });
}
// objetos o escudos dando vueltas alrededor de alguien mientras dura
function orbita(seguir, ic, n, radio, dur, k = .8, color) {
  anim(dur, f => { const u = seguir(); if (!u) return; for (let i = 0; i < n; i++) { const a = J.t * 4 + i * 6.283 / n; if (color) anilloPx(u.x, u.y - 9, radio, radio * .55, color, 1, 3, J.t * 8); pieza(ic[0], ic[1], u.x + Math.cos(a) * radio, u.y - 9 + Math.sin(a) * radio * .55, k, 0, apagar(f)); } });
}
function cupula(seguir, color, dur) {
  anim(dur, f => { const u = seguir(); if (!u) return; g.globalAlpha = apagar(f); anilloPx(u.x, u.y - 9, 12 + Math.sin(J.t * 9), 15, color, 1, 4, J.t * 9); anilloPx(u.x, u.y - 2, 13, 5, color, 2); g.globalAlpha = 1; });
}
function viento(seguir, color, dur) {
  anim(dur, f => { const u = seguir(); if (!u) return; g.globalAlpha = apagar(f); for (let i = 0; i < 3; i++) { const a = J.t * 9 + i * 2.1; anilloPx(u.x, u.y - 3 - i * 6, 11 - i, 4, color, 1, 0, 0, a, a + 2.6); } g.globalAlpha = 1; });
}
// estela de un golpe en carrera
function embestida(x, y, x2, y2, ic, color) {
  const a = Math.atan2(y2 - y, x2 - x);
  anim(.45, f => { for (let i = 0; i < 6; i++) { const p = i / 5, px = x + (x2 - x) * p, py = y + (y2 - y) * p - 9; g.globalAlpha = apagar(f) * (.2 + .8 * p); caja(px - 7, py - 3 + suerte(i) * 6, 12, 1, color); if (i > 2) arma(ic, px, py, a, 1, g.globalAlpha); g.globalAlpha = 1; } });
  nube(x, y, 10, "#b0a890", .5, 8);
}
function cortes(x, y, n, color, dur) {
  anim(dur, f => { for (let i = 0; i < n; i++) { const p = f * n - i; if (p < 0 || p > 1.6) continue; const a = suerte(i) * 3.14, l = 13; g.globalAlpha = Math.min(1, 1.6 - p); for (let k = -l; k <= l; k += 2) { const q = Math.min(1, p * 2); if (k > -l + 2 * l * q) break; caja(x + Math.cos(a) * k, y - 9 + Math.sin(a) * k, 3, 3, Math.abs(k) < 6 ? "#fff" : color); } g.globalAlpha = 1; } });
}
function meteoro(x, y, r) {
  anim(.82, f => { const px = x - (1 - f) * 70, py = y - 6 - (1 - f) * 150;
    for (let i = 1; i < 9; i++) { const t = 9 - i; discoPx(px - i * 4 + Math.sin(J.t * 30 + i) * 2, py - i * 9, t * .8, t * .8, i % 2 ? "#ff7a30" : "#ffc040"); }
    discoPx(px, py, 12, 12, "#2a1408"); discoPx(px, py, 10, 10, "#8a4a28"); discoPx(px - 3, py - 3, 4, 4, "#ffb050"); discoPx(px + 4, py + 3, 3, 3, "#4a2410");
    anilloPx(x, y, r * (1.2 - f * .9), r * (1.2 - f * .9) * .65, "#ff4020", 2, 5, J.t * 6); });
  // el estallido llega cuando toca el suelo
  anim(1.5, f => { const p = (f * 1.5 - .8) / .7; if (p < 0) return; g.globalAlpha = Math.max(0, 1 - p); discoPx(x, y, r * (.4 + .6 * p), r * (.4 + .6 * p) * .65, "#ff9030"); discoPx(x, y, r * .5 * (1 - p), r * .33 * (1 - p), "#fff0a0");
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; caja(x + Math.cos(a) * r * p * 1.25, y + Math.sin(a) * r * p * .8 - Math.sin(p * 3.14) * 16 * suerte(i), 3, 3, i % 2 ? "#ffb040" : "#60301c"); } g.globalAlpha = 1; });
}
function hielo(x, y, r) {
  cae(x, y, r, 26, 1.3, (px, py, p, suelo, a = 1) => { g.globalAlpha = a; const h = suelo ? 8 : 6; for (let i = 0; i < h; i++) { const w = suelo ? Math.max(1, 4 - i / 2) : 3 - Math.abs(i - 3); caja(px - w / 2, py - i, w, 1, i > h - 3 ? "#ffffff" : "#90e0ff"); } g.globalAlpha = 1; }, 70);
  anim(1.3, f => { g.globalAlpha = .3 * apagar(f); discoPx(x, y, r, r * .65, "#c0f0ff"); g.globalAlpha = 1; });
}
function lluviaDeFlechas(x, y, r, dur = 3.1) {
  cae(x, y, r, 70, dur, (px, py, p, suelo, a = 1) => {
    if (suelo) { if (a > .05) { arma(FLECHA, px, py - 3, 1.83, .75, a * .9); g.globalAlpha = a; caja(px - 2, py + 1, 4, 1, "#3a2a18"); g.globalAlpha = 1; } }
    else { g.globalAlpha = .5; for (let i = 1; i < 4; i++) caja(px - i * 2.5, py - i * 9, 1, 5, "#fff0c0"); g.globalAlpha = 1; arma(FLECHA, px, py, 1.83, .95); }
  }, 130);
  anim(dur, f => { g.globalAlpha = apagar(f); anilloPx(x, y, r, r * .65, "#e8d8a0", 1, 5, J.t * 4); g.globalAlpha = 1; });
}
function raices(x, y, r) {
  anim(1.6, f => { const crece = Math.min(1, f * 4) * apagar(f);
    for (let i = 0; i < 16; i++) { const a = suerte(i) * 6.283, d = Math.sqrt(suerte(i, 2)) * r, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .65, alto = (7 + suerte(i, 3) * 9) * crece;
      for (let k = 0; k < alto; k += 1) { const q = px + Math.sin(k / 2.5 + i) * 2.5; caja(q - 1, py - k, 3, 1, "#1c3a14"); caja(q, py - k, 1, 1, "#70d060"); }
      if (alto > 4) { caja(px + 2, py - alto * .6, 3, 2, "#a0f080"); caja(px - 4, py - alto * .35, 3, 2, "#a0f080"); } } });
}

// ------------------------------------------------------------ habilidades: cada una se reconoce a simple vista
// (e: x,y donde estaba quien la lanza; x2,y2 donde apunta; u: el heroe)
const GOLPE_HAB = {
  warrior: [
    (e, u, s) => embestida(e.x, e.y, e.x2, e.y2, [3, 6], "#ffd070"),
    (e, u) => { cae(e.x, e.y, 1, 1, .5, (px, py) => pieza(3, 7, px, py - 12, 1.8), 50); cupula(u, "#ffe080", 4); anillo(e.x, e.y, 22, "#ffe080"); },
    (e, u) => { orbita(u, [0, 7], 5, 30, .55, 1.2, "#e0f0ff"); anillo(e.x, e.y, 38, "#c8dcff", .4); },
    (e, u) => { cae(e.x, e.y, 1, 1, .3, (px, py) => pieza(1, 8, px, py - 10, 2.6), 70); anim(1.1, f => { g.globalAlpha = apagar(f); for (let i = 0; i < 9; i++) { const a = i * .7; for (let d = 6; d < 62 * Math.min(1, f * 4); d += 4) caja(e.x + Math.cos(a) * d + suerte(d, i) * 5 - 2, e.y + Math.sin(a) * d * .65 + suerte(i, d) * 4 - 2, 3, 3, d < 30 ? "#ffd060" : "#e04818"); } g.globalAlpha = 1; }); anillo(e.x, e.y, 66, "#ff7a30", .7, 3); nube(e.x, e.y, 40, "#c85020", .9); }],
  mage: [
    (e) => { anillo(e.x, e.y - 8, 14, "#c080ff", .3); nube(e.x, e.y - 6, 8, "#8040c0", .35, 6); },
    (e, u, s) => hielo(e.x2, e.y2, s.radio),
    (e) => { for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]]) { nube(x, y - 6, 12, "#7030b0", .6, 12); anim(.6, f => { g.globalAlpha = 1 - f; for (let i = 0; i < 14; i++) { const a = i * .9 + f * 9, d = 18 * (1 - f); caja(x + Math.cos(a) * d, y - 10 + Math.sin(a) * d * .8, 2, 2, "#e0b0ff"); } g.globalAlpha = 1; }); } },
    (e, u, s) => meteoro(e.x2, e.y2, s.radio)],
  rogue: [
    (e) => { nube(e.x, e.y - 4, 14, "#303040", .6); anim(.5, f => { g.globalAlpha = apagar(f); pieza(3, 6, e.x2 - 8 + f * 12, e.y2 - 20 + f * 14, 1.6, 1.57); g.globalAlpha = 1; }); cortes(e.x2, e.y2, 2, "#a060ff", .45); },
    (e, u) => { nube(e.x, e.y - 4, 28, "#70707c", 1.3, 30); nube(e.x, e.y - 8, 16, "#a0a0ac", .9, 14); },
    (e) => { nube(e.x, e.y - 8, 7, "#40a030", .35, 6); },
    (e) => { cae(e.x2, e.y2, 1, 1, .3, (px, py) => arma([3, 6], e.x2, py - 14, 1.57, 2.4), 60); anim(.8, f => { if (f < .3) return; g.globalAlpha = apagar(f); for (let k = -13; k <= 13; k += 3) { caja(e.x2 + k, e.y2 - 9 + k, 4, 4, "#e02020"); caja(e.x2 + k, e.y2 - 9 - k, 4, 4, "#e02020"); } g.globalAlpha = 1; }); }],
  huntress: [
    (e) => { anillo(e.x, e.y - 8, 16, "#fff0c0", .3); },
    (e, u, s) => raices(e.x2, e.y2, s.radio),
    (e, u) => { viento(u, "#a0ffd0", 4); suben(u, 8, "#c0ffe0", 1, "gota"); },
    (e, u, s) => { anim(.5, f => { for (let i = 0; i < 5; i++) arma(FLECHA, e.x + (i - 2) * 4, e.y - 14 - f * 120 - Math.abs(i - 2) * -3, -1.57, .9, apagar(f)); }); lluviaDeFlechas(e.x2, e.y2, s.radio); }],
  duelist: [
    (e) => { embestida(e.x, e.y, e.x2, e.y2, [1, 9], "#ffffff"); cortes(e.x2, e.y2, 1, "#ffd070", .3); },
    (e, u) => orbita(u, [3, 7], 2, 13, 2.5, .75, "#80c0ff"),
    (e, u) => { viento(u, "#ff5040", 4); orbita(u, [4, 7], 3, 15, 4, .6); },
    (e) => { cortes(e.x2, e.y2, 5, "#80d0ff", 1); anim(1, f => { for (let i = 0; i < 5; i++) { if (f * 5 < i) continue; const a = i * 1.26; arma([2, 7], e.x2 + Math.cos(a) * 20, e.y2 - 9 + Math.sin(a) * 14, a + Math.PI, .8, apagar(f)); } }); }],
  cleric: [
    (e, u, s, o) => { columna(e.x2, e.y2, "#ffe060", .6, 6); suben(o, 7, "#80ff90", .8); },
    (e, u, s) => { anillo(e.x, e.y, s.radio, "#fff0a0", .8, 3); for (const h of aliadosCerca(u, s.radio)) { cupula(h, "#fff0a0", 5); suben(h, 7, "#fff0a0", .8, "gota"); } },
    (e) => { columna(e.x2, e.y2, "#ffffff", .55, 5); cae(e.x2, e.y2, 1, 1, .5, (px, py) => { cruz(e.x2, py - 22, "#000", 3); cruz(e.x2, py - 22, "#ffe060", 2); }, 80); anillo(e.x2, e.y2, 20, "#ffe060"); },
    (e, u, s) => { columna(e.x, e.y, "#fff0a0", 1.1, 14); anim(1.3, f => pieza(12, 3, e.x, e.y - 26 - f * 26, 2, 0, apagar(f))); anillo(e.x, e.y, s.radio, "#ffe060", .9, 3); const yoU = u(); for (const h of J.heroes) if (yoU && h.team === yoU.team && vivo(h)) { columna(h.x, h.y, "#80ff90", .9, 5); suben(() => h, 9, "#80ff90", 1.2); } }],
};
const aliadosCerca = (u, radio) => { const yoU = u(); return yoU ? J.heroes.filter(h => h.team === yoU.team && vivo(h) && dist(h, yoU) < radio).map(h => () => (vivo(h) ? h : null)) : []; };
// el dibujito y el nombre suben sobre quien lo usa
function anuncioDe(u, ic, nombre, color) {
  anim(1, f => { const h = u(); if (!h) return; const y = h.y - 41 - Math.min(1, f * 5) * 7; g.globalAlpha = apagar(f); caja(h.x - 8, y - 8, 16, 16, color); caja(h.x - 7, y - 7, 14, 14, "#14160f"); pieza(ic[0], ic[1], h.x, y, .8, 0, g.globalAlpha); g.save(); g.translate(h.x, y + 9); g.scale(.65, .7); texto(nombre, 0, 0, color, true); g.restore(); g.globalAlpha = 1; });
}
const quien = id => () => { const h = J.heroes.find(h => h.id === id); return h && vivo(h) && visible(h) ? h : null; };
function efectoHab(e) {
  const u = quien(e.id), s = e.cls === "arcanista" && e.i === 3 ? HECHIZOS[e.k] : CLASES[e.cls].hab[e.i];
  if (u()) anuncioDe(u, s.ic, s.n, e.i === 3 ? "#ffd650" : "#e8ecd8");
  GOLPE_HAB[e.cls][e.i](e, u, s, e.ob ? quien(e.ob) : u);
}
// ------------------------------------------------------------ objetos
const GOLPE_OBJ = {
  dominar: e => { columna(e.x2, e.y2, "#c0a0ff", .8, 9); anim(1.1, f => { pieza(12, 3, e.x2, e.y2 - 24 - (1 - f) * 40, 1.2, 0, apagar(f)); for (let i = 0; i < 12; i++) { const p = i / 11; g.globalAlpha = apagar(f); caja(e.x + (e.x2 - e.x) * p, e.y - 10 + (e.y2 - e.y) * p + Math.sin(J.t * 12 + i) * 3, 2, 2, i % 2 ? "#c0a0ff" : "#fff"); g.globalAlpha = 1; } }); },
  salto: e => { for (const [x, y] of [[e.x, e.y], [e.x2, e.y2]]) { nube(x, y - 6, 10, "#4080c0", .5, 10); anillo(x, y, 18, "#80d0ff"); } arma([3, 6], e.x2, e.y2 - 14, -.8, 1.2); },
  empuje: (e, u) => { embestida(e.x, e.y, e.x2, e.y2, [3, 13], "#c0f0ff"); viento(u, "#c0f0ff", .7); },
  curar: (e, u, a) => { anillo(e.x, e.y, a.radio, "#70ff80", .8, 3); for (const h of aliadosCerca(u, a.radio)) suben(h, 9, "#80ff90", 1.2); },
  sello: (e, u) => { columna(e.x, e.y, "#ffe060", .5, 8); cupula(u, "#ffe060", 4); },
  bkb: (e, u) => { cupula(u, "#ffb020", 5); orbita(u, [3, 7], 3, 15, 5, .5); anillo(e.x, e.y, 24, "#ffd040"); },
  fase: (e, u) => { viento(u, "#80b0ff", 3); suben(u, 8, "#80b0ff", 1, "gota"); },
  espinas: (e, u) => anim(4, f => { const h = u(); if (!h) return; g.globalAlpha = apagar(f); for (let i = 0; i < 10; i++) { const a = J.t * 2 + i * .628; for (let k = 0; k < 5; k++) caja(h.x + Math.cos(a) * (11 + k), h.y - 9 + Math.sin(a) * (10 + k), 2, 2, k > 3 ? "#fff" : "#c8c8b8"); } g.globalAlpha = 1; }),
  satanico: (e, u) => { cupula(u, "#ff2030", 5); suben(u, 8, "#ff4050", 5, "gota"); },
  emboscada: e => nube(e.x, e.y - 4, 22, "#404048", 1.1, 24),
  mana: (e, u, a) => { anillo(e.x, e.y, a.radio, "#6090ff", .8, 3); for (const h of aliadosCerca(u, a.radio)) suben(h, 9, "#80a0ff", 1.2, "gota"); },
  pipa: (e, u, a) => { anillo(e.x, e.y, a.radio, "#d0a0ff", .8, 3); for (const h of aliadosCerca(u, a.radio)) cupula(h, "#d0a0ff", 8); },
  velo: e => nube(e.x2, e.y2 - 6, 18, "#c0d0ff", 1, 20),
  refrescar: (e, u) => { orbita(u, [3, 1], 6, 18, 1, .7, "#80ffd0"); anillo(e.x, e.y, 26, "#80ffd0"); },
  midas: e => { cae(e.x2, e.y2, 16, 14, .9, (px, py, p, suelo, a = 1) => pieza(2, 1, px, py - 5, .5, 0, a), 45); columna(e.x2, e.y2, "#ffd650", .5, 6); },
  cargas: (e, u) => { suben(u, 9, "#90e0ff", 1); anillo(e.x, e.y, 20, "#90e0ff"); },
  escarcha: (e, u, a) => { hielo(e.x, e.y, a.radio); anillo(e.x, e.y, a.radio, "#90e0ff", .6, 3); },
  oveja: e => { nube(e.x2, e.y2 - 8, 14, "#ffffff", .7, 16); anim(.6, f => pieza(8, 13, e.x2, e.y2 - 24 - f * 10, 1, 0, apagar(f))); },
  tornado: e => anim(1.8, f => { g.globalAlpha = apagar(f); for (let i = 0; i < 8; i++) { const a = J.t * 14 + i; anilloPx(e.x2 + Math.sin(a) * 2, e.y2 - 2 - i * 5, 6 + i * 2.2, 2 + i * .6, i % 2 ? "#e0f4ff" : "#a0c8e8", 2, 0, 0, a, a + 4.4); } g.globalAlpha = 1; }),
  dagon: e => anim(.55, f => { const x = e.x, y = e.y - 10, n = 24; g.globalAlpha = apagar(f); for (let i = 0; i <= n; i++) { const t = 6 * (1 - f) + 2, px = x + (e.x2 - x) * i / n, py = y + (e.y2 - 8 - y) * i / n; discoPx(px, py, t * .7, t * .7, "#ff3020"); caja(px - 1, py - 1, 2, 2, "#fff0a0"); } discoPx(e.x2, e.y2 - 8, 10 * apagar(f), 10 * apagar(f), "#ff6040"); g.globalAlpha = 1; }),
  atos: e => raices(e.x2, e.y2, 12),
  abismo: e => { cae(e.x2, e.y2, 1, 1, .35, (px, py) => pieza(6, 8, e.x2, py - 14, 2.4), 70); anillo(e.x2, e.y2, 24, "#8060ff", .6, 3); cortes(e.x2, e.y2, 3, "#8060ff", .6); },
  frenar: e => anim(2.5, f => { g.globalAlpha = apagar(f); for (let i = 0; i < 3; i++) anilloPx(e.x2, e.y2 - 3 - i * 6, 9, 4, "#c060ff", 2, 3, J.t * (i % 2 ? 6 : -6)); g.globalAlpha = 1; }),
};
const BEBIDAS = { claridad: "#70b0ff", mango: "#ffb040", hierba: "#90e060", pocion: "#ff6060" };
function efectoObj(e) {
  const u = quien(e.id), o = OBJETOS[e.it];
  if (u()) anuncioDe(u, o.ic, o.n.split(" ")[0], "#ffe080");
  if (o.act) { const d = GOLPE_OBJ[o.act.t]; if (d) d(e, u, o.act); }
  else if (BEBIDAS[e.it]) suben(u, 8, BEBIDAS[e.it], 1.2, "gota");
}
// ------------------------------------------------------------ monstruos
const GOLPE_BICHO = {
  skeleton: e => { nube(e.x, e.y - 6, 14, "#b0b0a0", .6, 10); anim(.7, f => { for (let i = 0; i < 12; i++) { const a = i * .524, d = 30 * f, x = e.x + Math.cos(a) * d, y = e.y - 8 + Math.sin(a) * d * .65 - Math.sin(f * 3.14) * 14; g.globalAlpha = apagar(f); caja(x - 2, y, 5, 2, "#e8e8d8"); caja(x - 3, y - 1, 2, 4, "#e8e8d8"); caja(x + 2, y - 1, 2, 4, "#e8e8d8"); g.globalAlpha = 1; } }); },
  telarana: e => anim(1.2, f => { g.globalAlpha = apagar(f); const x = e.x2, y = e.y2 - 4, r = 15 * Math.min(1, f * 5); for (let i = 0; i < 8; i++) { const a = i * .785; for (let d = 0; d < r; d += 1.5) caja(x + Math.cos(a) * d, y + Math.sin(a) * d * .7, 1, 1, "#f0f0f8"); } for (const k of [.45, .75, 1]) anilloPx(x, y, r * k, r * k * .7, "#f0f0f8", 1); g.globalAlpha = 1; }),
  pinza: e => anim(.55, f => { const abre = Math.max(0, 1 - f * 2.5) * 10 + 2; g.globalAlpha = apagar(f); for (const s of [-1, 1]) for (let i = 0; i <= 10; i++) { const a = -1.2 + i * .24, x = e.x2 + s * (abre + Math.cos(a) * 7), y = e.y2 - 9 + Math.sin(a) * 9; caja(x - 2, y - 2, 4, 4, "#501008"); caja(x - 1, y - 1, 2, 2, "#ff6040"); } g.globalAlpha = 1; if (f > .4) cruz(e.x2, e.y2 - 18, "#fff0a0"); }),
  porrazo: e => { cae(e.x, e.y, 1, 1, .25, (px, py) => pieza(1, 7, px, py - 10, 1.7), 40); anillo(e.x, e.y, 38, "#d0b080", .5, 3); nube(e.x, e.y, 26, "#a08860", .7, 14); },
  aguijon: e => nube(e.x, e.y - 10, 6, "#60c030", .35, 6),
  roca: e => nube(e.x, e.y - 14, 9, "#808088", .4, 8),
  terremoto: e => { anillo(e.x, e.y, 46, "#c0a070", .8, 3); anim(.9, f => { g.globalAlpha = apagar(f); for (let i = 0; i < 16; i++) { const a = i * .393, d = 12 + azar(i) * 32, x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d * .65 - Math.abs(Math.sin(f * 9 + i)) * 9 * (1 - f); caja(x - 3, y - 3, 6, 5, "#3a3028"); caja(x - 2, y - 2, 4, 3, "#908070"); } g.globalAlpha = 1; }); },
};
function efectoBicho(e) {
  const a = HAB_NEUTRAL[e.k] && HAB_NEUTRAL[e.k][e.i];
  if (!a) return;
  const u = () => { const b = J.u.find(u => u.id === e.id); return b && visible(b) ? b : null; };
  if (u()) anuncioDe(u, a.ic, a.n, "#e6be3c");
  const d = GOLPE_BICHO[a.id || e.k];
  if (d) d(e);
}
