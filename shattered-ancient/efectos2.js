// Shattered Ancient: animaciones de los heroes nuevos
"use strict";

// los espiritus de la Forja usan el elemental de fuego
ANIM.elemental = { quieto: [5, [0, 1, 2]], correr: [1, [0, 1, 3]], atacar: [1, [4, 5, 6]], morir: [9, [7, 8, 9, 10]] };

// una animacion que se puede cortar (cuando se interrumpe lo que se estaba haciendo)
function lazo(dueno, dur, d) { fx.efectos.push({ tipo: "fx", t: dur, dur, d, dueno }); }
const unidadDe = id => () => { const u = J.u.find(u => u.id === id); return u && vivo(u) && visible(u) ? u : null; };
function cadenaDe(x1, y1, x2, y2, c = "#c8c8c0") {
  const n = Math.max(1, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 5));
  for (let i = 0; i <= n; i++) { const x = Math.round(x1 + (x2 - x1) * i / n), y = Math.round(y1 + (y2 - y1) * i / n); caja(x - 2, y - 2, 4, 4, "#14140f"); caja(x - 1, y - 1, i % 2 ? 2 : 3, i % 2 ? 3 : 2, c); }
}
function garfio(x, y, a) {
  g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a);
  g.strokeStyle = "#14140f"; g.lineWidth = 4; g.beginPath(); g.arc(1, 0, 6, -2.2, 2.2); g.stroke();
  g.strokeStyle = "#e0e0d8"; g.lineWidth = 2; g.beginPath(); g.arc(1, 0, 6, -2.2, 2.2); g.stroke();
  g.restore();
}
function rayoEntre(x1, y1, x2, y2, c, grosor = 2, quiebre = 5) {
  g.strokeStyle = c; g.lineWidth = grosor; g.beginPath(); g.moveTo(x1, y1);
  for (let i = 1; i < 7; i++) g.lineTo(x1 + (x2 - x1) * i / 7 + (Math.random() - .5) * quiebre, y1 + (y2 - y1) * i / 7 + (Math.random() - .5) * quiebre);
  g.lineTo(x2, y2); g.stroke();
}
// picos de hielo o de roca que brotan
function pico(x, y, alto, ancho, c1, c2) {
  for (let k = 0; k < alto; k++) { const w = Math.max(1, Math.round(ancho * (1 - k / alto))); caja(x - w - 1, y - k, 2 * w + 2, 1, "#10141c"); caja(x - w, y - k, 2 * w, 1, c1); caja(x - w, y - k, Math.max(1, w * .6), 1, c2); }
}
function pared(id, x, y, x2, y2, dur, c1, c2, alto, polvo) {
  const n = Math.max(1, Math.floor(Math.hypot(x2 - x, y2 - y) / 7));
  lazo(id, dur, f => {
    for (let i = 0; i <= n; i++) {
      const sale = Math.min(1, Math.max(0, f * dur * 7 - i * .18)), baja = Math.min(1, (1 - f) * dur * 3);
      if (sale > 0) pico(Math.round(x + (x2 - x) * i / n), Math.round(y + (y2 - y) * i / n + (suerte(i) - .5) * 4), alto * (.7 + .5 * suerte(i, 2)) * sale * baja, 4 + suerte(i, 3) * 2, c1, c2);
    }
  });
  for (let i = 0; i <= n; i += 2) nube(x + (x2 - x) * i / n, y + (y2 - y) * i / n, 8, polvo, .5, 4);
}
// algo que viaja en linea recta mientras dura
function viaja(x, y, dx, dy, largo, dur, dibuja) {
  const c = bando;
  anim(dur, f => { const px = x + dx * largo * f, py = y + dy * largo * f; if (c) { g.globalAlpha = .35; discoPx(px, py + 2, 11, 7, c); g.globalAlpha = 1; anilloPx(px, py + 2, 11, 7, c, 1); } dibuja(px, py, f); });
}
function estrellita(x, y, c, k) { for (let i = 0; i < 8; i++) { const a = i * .785 + J.t; rayoEntre(x, y, x + Math.cos(a) * k, y + Math.sin(a) * k, c, 1, 0); } }

const nada = () => {};
Object.assign(GOLPE_HAB, {
  carnicero: [e => nube(e.x, e.y - 8, 8, "#808078", .3, 6), e => nube(e.x, e.y - 4, 20, "#80a030", .7, 16), nada,
    e => { cortes(e.x2, e.y2, 4, "#ff4040", 1); anillo(e.x2, e.y2, 16, "#c02020", .4); }],
  espadachin: [e => anillo(e.x, e.y, 34, "#ffe0a0", .4), (e, u) => { suben(u, 7, "#90ff90", .8); }, nada,
    e => { columna(e.x, e.y, "#ffd060", .5, 8); anim(.6, f => pieza(2, 7, e.x, e.y - 34 - f * 10, 1.6, 0, apagar(f))); }],
  sombra: [e => cortes(e.x, e.y, 1, "#c8d0ff", .25), e => nube(e.x, e.y - 8, 12, "#505070", .6, 12), nada, nada],
  rey: [e => { nube(e.x, e.y - 14, 8, "#30e070", .4, 8); anillo(e.x, e.y, 16, "#60ff90", .35); }, nada, nada, nada],
  verdugo: [e => anillo(e.x, e.y, 55, "#ff4030", .5, 3), e => cortes(e.x2, e.y2, 2, "#ff3020", .5), nada,
    e => { cae(e.x2, e.y2, 1, 1, .3, (px, py) => pieza(1, 7, e.x2, py - 16, 2.8), 70); anim(.8, f => { if (f < .35) return; g.globalAlpha = apagar(f); for (let k = -18; k <= 18; k += 2) caja(e.x2 + k, e.y2 - 6 + k * .3, 3, 2, "#ff3020"); g.globalAlpha = 1; }); }],
  hechicera: [e => anillo(e.x, e.y - 8, 12, "#c0f0ff", .3), e => nube(e.x, e.y - 8, 10, "#a0e0ff", .4, 8), nada, e => { anillo(e.x, e.y, 72, "#a0e8ff", .7, 3); columna(e.x, e.y, "#c0f0ff", .7, 10); }],
  rompetierra: [e => nube(e.x, e.y, 16, "#a89060", .6, 14), e => nube(e.x, e.y - 4, 14, "#c0a060", .6, 10), nada, e => { anillo(e.x, e.y, 80, "#e0b060", .7, 4); anillo(e.x, e.y, 50, "#fff0c0", .5, 2); }],
  tirador: [e => { nube(e.x, e.y - 12, 8, "#c0c0b0", .4, 6); }, nada, nada, nada],
  liche: [e => anillo(e.x2, e.y2 - 6, 18, "#a0e0ff", .4), e => columna(e.x2, e.y2, "#a0e0ff", .5, 8), e => nube(e.x, e.y - 14, 10, "#6090ff", .6, 10), e => anillo(e.x, e.y, 22, "#a0e0ff", .5, 3)],
  pugna: [e => anillo(e.x, e.y - 8, 14, "#80ff60", .3), e => cortes(e.x2, e.y2, 1, "#a0ff80", .3), e => columna(e.x, e.y, "#80ff60", .4, 5), e => anillo(e.x2, e.y2, 20, "#80ff60", .5)],
  arcanista: [nada, nada, nada, e => { orbita(unidadDe(e.id), [3, 1], 3, 14, .5, .5, "#c8a0ff"); }],
});

const FX2 = {
  gancho: e => { const u = unidadDe(e.id); lazo(e.id + "g", e.r / 330 + .05, f => { const h = u() || e, x = e.x + e.dx * e.r * f, y = e.y + e.dy * e.r * f; cadenaDe(h.x, h.y - 8, x, y - 8); garfio(x, y - 8, Math.atan2(e.dy, e.dx)); }); },
  jala: e => { fx.efectos = fx.efectos.filter(x => x.dueno !== e.id + "g"); const u = unidadDe(e.id), a = unidadDe(e.a); lazo(e.id + "j", .6, () => { const h = u(), v = a(); if (h && v && dist(h, v) > 14) { cadenaDe(h.x, h.y - 8, v.x, v.y - 8); garfio(v.x, v.y - 8, Math.atan2(v.y - h.y, v.x - h.x)); } }); nube(e.x, e.y - 8, 10, "#c02020", .4, 10); },
  podredumbre: e => { const u = unidadDe(e.id); lazo(e.id, e.d, f => { const h = u(); if (!h) return; g.globalAlpha = .22 * apagar(f); discoPx(h.x, h.y, e.r, e.r * .65, "#80a030"); for (let i = 0; i < 22; i++) { const p = (J.t * .6 + suerte(i)) % 1, a = suerte(i, 2) * 6.283 + J.t, d = e.r * (.25 + .75 * suerte(i, 3)); g.globalAlpha = (1 - p) * .8 * apagar(f); discoPx(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d * .65 - p * 12, 2 + p * 2, 2 + p * 2, i % 2 ? "#a0c040" : "#607828"); } g.globalAlpha = 1; }); },
  destripar: e => { const u = unidadDe(e.id), a = unidadDe(e.a); lazo(e.id, e.d, () => { const h = u(), v = a(); if (!h || !v) return; cadenaDe(h.x, h.y - 6, v.x, v.y - 6, "#d05050"); pieza(2, 7, v.x + Math.sin(J.t * 22) * 7, v.y - 14, 1.1, J.t * 18); for (let i = 0; i < 6; i++) { const p = (J.t * 2.5 + suerte(i)) % 1; caja(v.x + (suerte(i, 2) - .5) * 22 * p, v.y - 10 - p * 12 + p * p * 24, 2, 2, "#d02020"); } }); },
  torbellino: e => { const u = unidadDe(e.id); lazo(e.id, e.d, f => { const h = u(); if (!h) return; g.globalAlpha = apagar(f); for (let i = 0; i < 3; i++) { const a = J.t * 18 + i * 2.094; anilloPx(h.x, h.y - 8, e.r * (.75 + i * .1), e.r * (.45 + i * .06), i ? "#ffd890" : "#ffffff", 2, 0, 0, a, a + 1.5); arma([2, 7], h.x + Math.cos(a) * e.r * .7, h.y - 8 + Math.sin(a) * e.r * .42, a + 1.57, .8, apagar(f)); } g.globalAlpha = 1; }); },
  totem: e => { anim(e.d, f => { const sale = Math.min(1, f * e.d * 5); g.globalAlpha = .12 * apagar(f); discoPx(e.x, e.y, e.r, e.r * .65, "#60ff70"); g.globalAlpha = 1; anilloPx(e.x, e.y, e.r, e.r * .65, "#80ff90", 1, 5, J.t * 2); caja(e.x - 4, e.y - 16 * sale, 8, 16 * sale, "#14140f"); caja(e.x - 3, e.y - 15 * sale, 6, 14 * sale, "#8a6030"); discoPx(e.x, e.y - 18 * sale, 5, 5, "#14140f"); discoPx(e.x, e.y - 18 * sale, 4, 4, "#60e070"); cruz(e.x, e.y - 18 * sale, "#ffffff", 1); for (let i = 0; i < 8; i++) { const p = (J.t * .8 + suerte(i)) % 1; g.globalAlpha = 1 - p; cruz(e.x + (suerte(i, 2) - .5) * e.r * 1.6, e.y + (suerte(i, 3) - .5) * e.r - p * 14, "#90ff90", 1); } g.globalAlpha = 1; }); },
  tajo: e => { anim(.35, f => { g.globalAlpha = 1 - f; rayoEntre(e.x2, e.y2 - 9, e.x, e.y - 9, "#ffffff", 3 * (1 - f) + .5, 0); rayoEntre(e.x - 12, e.y - (e.n % 2 ? 20 : 2), e.x + 12, e.y - (e.n % 2 ? 2 : 20), "#ffd040", 2, 0); g.globalAlpha = 1; }); sonar("hit_slash", .2); },
  fantasma: e => { nube(e.x, e.y - 8, 12, "#404060", .6, 12); nube(e.x2, e.y2 - 8, 14, "#606090", .6, 14); anim(.4, f => { g.globalAlpha = .7 * (1 - f); for (let i = 0; i < 6; i++) { const p = i / 6; discoPx(e.x + (e.x2 - e.x) * p, e.y - 8 + (e.y2 - e.y) * p, 3, 4, "#8890c0"); } g.globalAlpha = 1; }); sonar("meld", .2); },
  desafio: e => { const u = unidadDe(e.id); for (let i = 0; i < 2; i++) anillo(e.x, e.y, e.r, i ? "#ffb040" : "#ff3020", .5 + i * .2, 3); cupula(u, "#ff8060", e.d); anim(.9, f => { const h = u(); if (!h) return; g.globalAlpha = apagar(f); for (let i = -1; i <= 1; i++) { caja(h.x + i * 7 - 1, h.y - 40 - f * 6, 3, 8, "#ff3020"); caja(h.x + i * 7 - 1, h.y - 30 - f * 6, 3, 3, "#ff3020"); } g.globalAlpha = 1; }); sonar("challenge", .2); },
  hambre: e => { const a = unidadDe(e.a); lazo(e.a, e.d, f => { const v = a(); if (!v) return; for (let i = 0; i < 7; i++) { const p = (J.t * 1.3 + suerte(i)) % 1; g.globalAlpha = (1 - p) * apagar(f); caja(v.x + (suerte(i, 2) - .5) * 14, v.y - 16 + p * 16, 2, 3, "#ff2020"); } g.globalAlpha = .8 * apagar(f); anilloPx(v.x, v.y - 1, 9, 4, "#c01010", 2, 3, J.t * 5); g.globalAlpha = 1; }); },
  sentencia: e => { nube(e.x, e.y - 6, 12, "#a02020", .5, 10); },
  rematado: e => { columna(e.x, e.y, "#ff3020", .6, 8); for (let i = 0; i < 2; i++) anillo(e.x, e.y, 30 + i * 12, "#ff4030", .5); nube(e.x, e.y - 8, 24, "#c02020", .8, 24); fx.temblor = .25; sonar("hit_crush", .2); },
  nova: e => { anillo(e.x, e.y, e.r, "#c0f0ff", .5, 3); anim(.8, f => { g.globalAlpha = apagar(f); for (let i = 0; i < 10; i++) { const a = i * .628, d = e.r * (.55 + .35 * suerte(i)); pico(Math.round(e.x + Math.cos(a) * d), Math.round(e.y + Math.sin(a) * d * .65), 13 * Math.min(1, f * 5) * (1 - f * .5), 3, "#90d8ff", "#e8faff"); } g.globalAlpha = .25 * apagar(f); discoPx(e.x, e.y, e.r, e.r * .65, "#c0f0ff"); g.globalAlpha = 1; }); sonar("evoke", .2); },
  congelar: e => { const a = unidadDe(e.a); lazo(e.a, e.d, f => { const v = a(); if (!v) return; const x = Math.round(v.x), y = Math.round(v.y); g.globalAlpha = .45 * apagar(f); caja(x - 8, y - 18, 16, 17, "#a0e8ff"); g.globalAlpha = apagar(f); for (const [dx, h] of [[-8, 11], [7, 13], [-2, 6], [3, 8]]) pico(x + dx, y + 1, h, 3, "#80c8ff", "#f0ffff"); caja(x - 6, y - 17, 2, 7, "#ffffff"); g.globalAlpha = 1; }); },
  ventisca: e => { const u = unidadDe(e.id); lazo(e.id, e.d, f => { const h = u(); if (!h) return; g.globalAlpha = .14 * apagar(f); discoPx(h.x, h.y, e.r, e.r * .65, "#90d8ff"); g.globalAlpha = apagar(f); anilloPx(h.x, h.y, e.r, e.r * .65, "#c0f0ff", 1, 6, J.t * 5); for (let i = 0; i < 46; i++) { const p = (J.t * .9 + suerte(i)) % 1, a = suerte(i, 2) * 6.283 + J.t * 1.4, d = Math.sqrt(suerte(i, 3)) * e.r; caja(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d * .65 - (1 - p) * 26, 2, 2, "#ffffff"); } g.globalAlpha = 1; }); },
  esquirla: e => { anim(.55, f => { if (f < .35) { pico(e.x, e.y - (1 - f / .35) * 60 + 10, 12, 3, "#90d8ff", "#ffffff"); return; } const q = (f - .35) / .65; g.globalAlpha = 1 - q; discoPx(e.x, e.y, 6 + q * 18, 4 + q * 11, "#c0f0ff"); for (let i = 0; i < 7; i++) { const a = i * .9; caja(e.x + Math.cos(a) * q * 26, e.y + Math.sin(a) * q * 16 - Math.sin(q * 3.14) * 9, 3, 3, "#e8faff"); } g.globalAlpha = 1; }); },
  cortar: e => { fx.efectos = fx.efectos.filter(x => x.dueno !== e.id); },
  replica: e => { anillo(e.x, e.y, 30, "#d0a860", .35, 3); nube(e.x, e.y, 18, "#a89060", .5, 9); },
  grieta: e => { pared(0, e.x, e.y, e.x2, e.y2, e.d, "#8a7048", "#c0a870", 19, "#a89060"); fx.temblor = .4; sonar("rocks", .2); },
  totemPiedra: e => { const u = unidadDe(e.id); lazo(e.id, e.d, f => { const h = u(); if (!h || !(h.tTotem > 0 || red.modo === "cliente")) return; for (let i = 0; i < 4; i++) { const a = J.t * 5 + i * 1.571; discoPx(h.x + Math.cos(a) * 12, h.y - 10 + Math.sin(a) * 5, 2.5, 2.5, "#14140f"); discoPx(h.x + Math.cos(a) * 12, h.y - 10 + Math.sin(a) * 5, 1.8, 1.8, "#e0b050"); } g.globalAlpha = apagar(f) * .8; anilloPx(h.x, h.y - 1, 11, 5, "#ffc040", 2, 3, J.t * 6); g.globalAlpha = 1; }); },
  cataclismo: e => { fx.temblor = .7; sonar("falling", .2); sonar("blast", .2); for (let i = 0; i < 3; i++) anillo(e.x, e.y, e.r * (.5 + i * .25), i === 1 ? "#fff0c0" : "#d09040", .5 + i * .15, 4); anim(1.1, f => { g.globalAlpha = apagar(f); const k = Math.min(1, f * 4); for (let i = 0; i < 14; i++) { const a = i * .449, d = e.r * k * (.45 + .5 * suerte(i)); pico(Math.round(e.x + Math.cos(a) * d), Math.round(e.y + Math.sin(a) * d * .65), (10 + 3 * Math.min(8, e.n)) * k * (1 - f * .6), 5, "#806840", "#c8b078"); } g.globalAlpha = 1; }); },
  mazazo: e => { anillo(e.x, e.y, 22, "#ffc040", .35, 3); nube(e.x, e.y - 8, 14, "#e0b060", .5, 12); fx.temblor = .2; },
  metralla: e => { anim(.4, f => { const x = e.x2 + (e.x - e.x2) * f, y = e.y2 - 10 + (e.y - e.y2) * f - Math.sin(f * 3.14) * 40; discoPx(x, y, 4, 4, "#14140f"); discoPx(x, y, 3, 3, "#c0c0c0"); }); anim(e.d, f => { g.globalAlpha = apagar(f); anilloPx(e.x, e.y, e.r, e.r * .65, "#ffb040", 1, 5, J.t * 3); for (let i = 0; i < 16; i++) { const p = (J.t * 2.2 + suerte(i)) % 1, a = suerte(i, 2 + Math.floor(J.t * 2.2 + suerte(i))) * 6.283, d = Math.sqrt(suerte(i, 3)) * e.r, x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d * .65; if (p < .6) caja(x, y - (1 - p / .6) * 34, 1, 5, "#ffe080"); else { g.globalAlpha = (1 - p) * 2 * apagar(f); discoPx(x, y, 2 + (p - .6) * 8, 1 + (p - .6) * 5, "#ffa040"); g.globalAlpha = apagar(f); } } g.globalAlpha = 1; }); },
  apunta: e => { const u = unidadDe(e.id), a = unidadDe(e.a); lazo(e.id, e.d, f => { const h = u(), v = a(); if (!h || !v) return; g.globalAlpha = .35 + .5 * f; rayoEntre(h.x, h.y - 9, v.x, v.y - 8, "#ff3020", 1, 0); g.globalAlpha = 1; const r = 14 - 8 * f; anilloPx(v.x, v.y - 8, r, r, "#ff3020", 2); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) caja(v.x + dx * r - 1 + dx * 3, v.y - 8 + dy * r - 1 + dy * 3, 2 + Math.abs(dx) * 3, 2 + Math.abs(dy) * 3, "#ff3020"); }); sonar("chargeup", .2); },
  disparo: e => { const h = unidadDe(e.id)(); if (!h) return; nube(h.x + h.dir * 10, h.y - 9, 9, "#ffe080", .3, 8); fx.temblor = .2; sonar("atk_crossbow", 1); },
  escudoHielo: e => { const u = unidadDe(e.id); lazo(e.id, e.d, f => { const v = u(); if (!v) return; g.globalAlpha = .9 * apagar(f); for (let i = 0; i < 5; i++) { const a = J.t * 2 + i * 1.257; pico(Math.round(v.x + Math.cos(a) * 14), Math.round(v.y - 3 + Math.sin(a) * 6), 9, 3, "#80c8ff", "#f0ffff"); } anilloPx(v.x, v.y - 8, 13, 15, "#a0e0ff", 1, 4, J.t * 6); g.globalAlpha = 1; }); },
  pulso: e => anillo(e.x, e.y, 34, "#a0e0ff", .45, 2),
  mirada: e => { const u = unidadDe(e.id), a = unidadDe(e.a); lazo(e.a, e.d, () => { const h = u(), v = a(); if (!h || !v) return; for (let i = 0; i < 8; i++) { const p = (J.t * 1.5 + i / 8) % 1; caja(v.x + (h.x - v.x) * p, v.y - 10 + (h.y - v.y) * p + Math.sin(p * 9 + J.t * 6) * 3, 2, 2, "#80b0ff"); } for (const dx of [-3, 3]) { discoPx(v.x + dx, v.y - 24, 2, 1.5, "#14140f"); caja(v.x + dx - 1, v.y - 24, 2, 1, "#60c0ff"); } }); sonar("charms", .2); },
  cadena: e => { anim(e.d, f => { const x = e.x + (e.x2 - e.x) * f, y = e.y + (e.y2 - e.y) * f - Math.sin(f * 3.14) * 14; for (let i = 1; i < 6; i++) { const q = Math.max(0, f - i * .05); g.globalAlpha = 1 - i / 6; discoPx(e.x + (e.x2 - e.x) * q, e.y + (e.y2 - e.y) * q - Math.sin(q * 3.14) * 14, 4 - i * .5, 4 - i * .5, "#a0e0ff"); } g.globalAlpha = 1; discoPx(x, y, 6, 6, "#10242c"); discoPx(x, y, 5, 5, "#70c8ff"); discoPx(x - 1, y - 1, 2, 2, "#ffffff"); estrellita(x, y, "#e0f8ff", 9); }); sonar("hit_magic", .2); },
  abisal: e => { anim(e.d, f => { g.globalAlpha = .4; discoPx(e.x, e.y, e.r * f, e.r * f * .65, "#40c040"); g.globalAlpha = 1; anilloPx(e.x, e.y, e.r, e.r * .65, "#80ff60", 2, 4, J.t * 8); discoPx(e.x, e.y - 30 + f * 20, 2 + f * 5, 2 + f * 5, "#a0ff80"); }); anim(e.d + .5, f => { const p = (f * (e.d + .5) - e.d) / .5; if (p < 0) return; g.globalAlpha = 1 - p; discoPx(e.x, e.y, e.r * (.5 + .7 * p), e.r * (.35 + .45 * p), "#60e040"); discoPx(e.x, e.y, e.r * .5 * (1 - p), e.r * .3 * (1 - p), "#e0ffd0"); for (let i = 0; i < 12; i++) pico(Math.round(e.x + Math.cos(i * .524) * e.r * p * 1.2), Math.round(e.y + Math.sin(i * .524) * e.r * p * .8), 16 * (1 - p), 3, "#40a030", "#c0ff90"); g.globalAlpha = 1; }); },
  decrepitud: e => { const a = unidadDe(e.a); lazo(e.a, e.d, f => { const v = a(); if (!v) return; g.globalAlpha = .8 * apagar(f); for (let i = 0; i < 3; i++) anilloPx(v.x, v.y - 3 - i * 7 - ((J.t * 9) % 6), 9, 4, "#80ffc0", 1, 3, J.t * (i % 2 ? 7 : -7)); g.globalAlpha = .25 * apagar(f); discoPx(v.x, v.y - 9, 9, 12, "#80ffc0"); g.globalAlpha = 1; }); },
  guardian: e => { anim(e.d, f => { const sale = Math.min(1, f * e.d * 4), y = e.y - 16 + Math.sin(J.t * 3) * 2; g.globalAlpha = .5 * apagar(f); anilloPx(e.x, e.y, e.r, e.r * .65, "#60e040", 1, 7, J.t * 2); g.globalAlpha = 1; pico(e.x, e.y, 12 * sale, 5, "#303828", "#607050"); discoPx(e.x, y, 6 * sale, 6 * sale, "#14200f"); discoPx(e.x, y, 5 * sale, 5 * sale, "#70f050"); discoPx(e.x, y, 2, 2, "#e8ffd0"); for (let i = 0; i < 3; i++) { const a = J.t * 4 + i * 2.1; caja(e.x + Math.cos(a) * 10, y + Math.sin(a) * 5, 2, 2, "#a0ff80"); } }); },
  descarga: e => { anim(.35, f => { g.globalAlpha = 1 - f; rayoEntre(e.x, e.y, e.x2, e.y2, "#60e040", 4, 9); rayoEntre(e.x, e.y, e.x2, e.y2, "#e8ffd0", 1.2, 9); g.globalAlpha = 1; }); sonar("lightning", .2); },
  drenar: e => { const u = unidadDe(e.id), a = unidadDe(e.a); lazo(e.id, e.d, () => { const h = u(), v = a(); if (!h || !v) return; rayoEntre(v.x, v.y - 8, h.x, h.y - 9, "rgba(40,160,30,.8)", 4, 4); rayoEntre(v.x, v.y - 8, h.x, h.y - 9, "#c0ffa0", 1.2, 6); for (let i = 0; i < 5; i++) { const p = (J.t * 2 + i / 5) % 1; discoPx(v.x + (h.x - v.x) * p, v.y - 8 + (h.y - v.y - 1) * p, 2.5, 2.5, "#e8ffd0"); } }); },
  golpeFrio: e => { const a = unidadDe(e.a); lazo(e.a, e.d, f => { const v = a(); if (!v) return; g.globalAlpha = apagar(f); for (let i = 0; i < 4; i++) { const an = J.t * 3 + i * 1.571; pico(Math.round(v.x + Math.cos(an) * 11), Math.round(v.y - 8 + Math.sin(an) * 5), 7, 2, "#70c8ff", "#ffffff"); } g.globalAlpha = 1; }); },
  fantasmaArc: e => { const u = unidadDe(e.id); lazo(e.id, e.d, f => { const h = u(); if (!h) return; g.globalAlpha = .7 * apagar(f); for (let i = 0; i < 8; i++) { const p = (J.t + i / 8) % 1, a = i * .785 + J.t * 2; discoPx(h.x + Math.cos(a) * (6 + p * 14), h.y - 6 + Math.sin(a) * (3 + p * 6), 2, 2, i % 2 ? "#c0a0ff" : "#80c0ff"); } g.globalAlpha = 1; }); },
  muroHielo: e => { pared(0, e.x, e.y, e.x2, e.y2, e.d, "#80c8ff", "#e8faff", 17, "#c0e8ff"); sonar("evoke", .2); },
  emp: e => { anim(e.d, f => { const late = 1 + Math.sin(J.t * 20) * .1; g.globalAlpha = .5; anilloPx(e.x, e.y, e.r * (1 - f * .6), e.r * .65 * (1 - f * .6), "#d080ff", 2, 4, J.t * 9); g.globalAlpha = 1; discoPx(e.x, e.y - 10, (4 + 6 * f) * late, (4 + 6 * f) * late, "#8030c0"); discoPx(e.x, e.y - 10, 3 + 3 * f, 3 + 3 * f, "#f0d0ff"); estrellita(e.x, e.y - 10, "#d080ff", 8 + 14 * f); }); anim(e.d + .5, f => { const p = (f * (e.d + .5) - e.d) / .5; if (p < 0) return; g.globalAlpha = 1 - p; anilloPx(e.x, e.y - 4, e.r * p * 1.2, e.r * p * .8, "#e0a0ff", 4); for (let i = 0; i < 10; i++) rayoEntre(e.x, e.y - 10, e.x + Math.cos(i * .628) * e.r * (.3 + p), e.y + Math.sin(i * .628) * e.r * .65 * (.3 + p), "#c060ff", 2, 8); g.globalAlpha = 1; }); },
  tornado2: e => { viaja(e.x, e.y, e.dx, e.dy, e.r, e.d, (x, y) => { for (let i = 0; i < 9; i++) { const an = J.t * 17 + i; anilloPx(x + Math.sin(an) * 3, y - i * 5, 5 + i * 2.1, 2 + i * .6, i % 2 ? "#e8f8ff" : "#90b8d8", 2, 4, an * 2); } for (let i = 0; i < 8; i++) { const an = J.t * 11 + i * .8; caja(x + Math.cos(an) * (8 + i * 2), y - 3 - i * 5 + Math.sin(an) * 3, 2, 2, "#b0a080"); } }); sonar("evoke", .2); },
  presteza: e => { const u = unidadDe(e.id); viento(u, "#e090ff", e.d); orbita(u, [4, 7], 2, 14, e.d, .55); suben(u, 8, "#f0b0ff", 1, "gota"); },
  solar: e => { anim(e.d, f => { g.globalAlpha = .25 + .3 * f; discoPx(e.x, e.y, e.r, e.r * .65, "#ff9020"); g.globalAlpha = 1; anilloPx(e.x, e.y, e.r, e.r * .65, "#ffd040", 2, 4, J.t * 7); anilloPx(e.x, e.y, e.r * (1 - f), e.r * (1 - f) * .65, "#fff0a0", 2); g.globalAlpha = .3 * f; caja(e.x - 3, e.y - 160, 6, 160, "#ffe060"); g.globalAlpha = 1; }); anim(e.d + .7, f => { const p = (f * (e.d + .7) - e.d) / .7; if (p < 0) return; const w = Math.max(1, Math.round(e.r * (1 - p))); g.globalAlpha = .65 * (1 - p); caja(e.x - w, e.y - 170, 2 * w, 170, "#ffa020"); g.globalAlpha = 1 - p; caja(e.x - w / 2, e.y - 170, w, 170, "#fff8d0"); discoPx(e.x, e.y, e.r * (1 + p), e.r * .65 * (1 + p), "#ffb030"); g.globalAlpha = 1; }); sonar("beacon", .2); },
  forja: e => { for (const l of [-1, 1]) { columna(e.x, e.y + l * 9, "#ff9030", .6, 7); nube(e.x, e.y + l * 9 - 6, 10, "#ffb040", .6, 10); } sonar("evoke", .2); },
  rodante: e => { meteoro(e.x + e.dx * 4, e.y + e.dy * 4, 18); const v = 80, dur = e.r / v; anim(.6 + dur, f => { const t = f * (.6 + dur) - .6; if (t < 0) return; const x = e.x + e.dx * v * t, y = e.y + e.dy * v * t, giro = t * 14 * (e.dx < 0 ? -1 : 1); for (let i = 1; i < 10; i++) { g.globalAlpha = 1 - i / 10; discoPx(x - e.dx * i * 7, y - e.dy * i * 7 - 4 + Math.sin(J.t * 20 + i) * 2, 9 - i * .7, 7 - i * .5, i % 2 ? "#ff6020" : "#ffc040"); } g.globalAlpha = 1; discoPx(x, y - 9, 13, 13, "#2a1408"); discoPx(x, y - 9, 11, 11, "#8a4a28"); for (let i = 0; i < 4; i++) discoPx(x + Math.cos(giro + i * 1.571) * 6, y - 9 + Math.sin(giro + i * 1.571) * 6, 2.5, 2.5, i % 2 ? "#ffb050" : "#4a2410"); }); },
  onda: e => { const a = Math.atan2(e.dy, e.dx); anim(.6, f => { g.globalAlpha = 1 - f; for (let i = 0; i < 4; i++) { const d = e.r * Math.max(0, f * 1.3 - i * .12); if (d > 4) anilloPx(e.x, e.y - 5, d, d, i % 2 ? "#ffffff" : "#c0a0ff", 3 - i * .5, 0, 0, a - .7, a + .7); } g.globalAlpha = 1; }); fx.temblor = .2; sonar("blast", .2); },
  critico: e => anim(.3, f => { g.globalAlpha = 1 - f; estrellita(e.x, e.y - 9, e.c, 6 + 8 * f); g.globalAlpha = 1; }),
  gracia: e => { anim(.6, f => { g.globalAlpha = apagar(f); for (const s of [-1, 1]) rayoEntre(e.x - 17, e.y - 9 - 17 * s, e.x + 17, e.y - 9 + 17 * s, "#ff2040", 4 * (1 - f) + 1, 0); g.globalAlpha = 1; }); nube(e.x, e.y - 8, 16, "#c01030", .6, 16); fx.temblor = .2; sonar("hit_crush", .2); },
  renacer: e => { const u = unidadDe(e.id); columna(e.x, e.y, "#60ff90", 1.6, 14); for (let i = 0; i < 3; i++) anillo(e.x, e.y, 30 + i * 20, "#60ff90", .6 + i * .2, 3); anim(1.4, f => pieza(12, 3, e.x, e.y - 24 - f * 30, 2.2, 0, apagar(f))); cupula(u, "#80ffa0", 1.8); fx.temblor = .4; },
  carne: e => { const u = unidadDe(e.id); suben(u, 8, "#ff6050", 1.2); anim(1, f => { const h = u(); if (h) anilloPx(h.x, h.y - 8, 16 * (1 - f) + 4, 18 * (1 - f) + 4, "#ff4030", 2); }); },
};
function efecto2(e) { if (FX2[e.k]) FX2[e.k](e); }
