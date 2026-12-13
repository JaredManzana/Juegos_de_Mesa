// Shattered Ancient: animaciones de los objetos de objetos2.js
"use strict";

// sobre alguien mientras dura
function encima2(x, y, dur, dibuja) {
  const h = J.heroes.concat(J.u).filter(u => vivo(u) && Math.hypot(u.x - x, u.y - y) < 18).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  const id = h && h.id;
  anim(dur, f => { const v = id && unidadDe(id)(); if (v) dibuja(v, f); });
}
function zonaBrillo(x, y, r, c, dur, dibuja) {
  const b = bando;
  anim(dur, f => { g.globalAlpha = apagar(f); marcaBando(b, x, y, r); g.globalAlpha = .2 * apagar(f); discoPx(x, y, r, r * .65, c); g.globalAlpha = apagar(f); anilloPx(x, y, r, r * .65, c, 2, 5, J.t * 3); if (dibuja) dibuja(f); g.globalAlpha = 1; });
}

Object.assign(GOLPE_OBJ, {
  // los centinelas solo los anuncia su propio equipo
  guarda: (e, u, a) => { const due = J.heroes.find(h => h.id === e.id); if (!due || !yo || due.team !== yo.team) return; const c = a.clase === "obs" ? "#ffe060" : "#60d0ff"; columna(e.x2, e.y2, c, .5, 6); anillo(e.x2, e.y2, a.clase === "obs" ? 60 : 90, c, .8, 2); nube(e.x2, e.y2 - 2, 8, "#a89070", .5, 8); },
  alma: (e, u) => { suben(u, 8, "#80a0ff", 1, "gota"); anillo(e.x, e.y, 16, "#ff4050"); },
  fantasma: (e, u) => { nube(e.x, e.y - 8, 16, "#90ffd0", .7, 16); encima2(e.x, e.y, 3.5, (v, f) => { g.globalAlpha = .4 * apagar(f); discoPx(v.x, v.y - 9, 11, 15, "#90ffd0"); g.globalAlpha = apagar(f); for (let i = 0; i < 5; i++) { const p = (J.t + i / 5) % 1; caja(v.x + Math.sin(i * 2 + J.t * 4) * 10, v.y - p * 24, 2, 3, "#e0fff0"); } g.globalAlpha = 1; }); },
  locura: (e, u) => { suben(u, 8, "#ff3040", 1.2, "gota"); encima2(e.x, e.y, 6, (v, f) => { g.globalAlpha = apagar(f); anilloPx(v.x, v.y - 1, 12, 5, "#ff2030", 2, 3, J.t * 16); caja(v.x - 4, v.y - 25, 3, 2, "#ff2030"); caja(v.x + 1, v.y - 25, 3, 2, "#ff2030"); g.globalAlpha = 1; }); },
  urna: e => { anim(.35, f => { for (let i = 0; i < 6; i++) { const q = Math.max(0, f - i * .06); discoPx(e.x + (e.x2 - e.x) * q, e.y - 9 + (e.y2 - e.y) * q + Math.sin(q * 9 + i) * 5, 3 - i * .35, 3 - i * .35, "#80e0a0"); } }); encima2(e.x2, e.y2, 6, (v, f) => { g.globalAlpha = apagar(f); for (let i = 0; i < 3; i++) { const a = J.t * 4 + i * 2.1; discoPx(v.x + Math.cos(a) * 10, v.y - 10 + Math.sin(a) * 5, 2, 2, "#60d090"); } g.globalAlpha = 1; }); },
  cresta: e => { columna(e.x2, e.y2, "#ffe060", .6, 8); encima2(e.x2, e.y2, 6, (v, f) => { g.globalAlpha = apagar(f); const y = v.y - 30 + Math.sin(J.t * 4); discoPx(v.x, y, 3, 3, "#fff0a0"); for (let i = 0; i < 8; i++) caja(v.x + Math.cos(i * .785 + J.t) * 6, y + Math.sin(i * .785 + J.t) * 6, 1, 1, "#ffb030"); g.globalAlpha = 1; }); },
  loto: e => { anillo(e.x2, e.y2, 22, "#ff90d0", .5, 3); encima2(e.x2, e.y2, 3.5, (v, f) => { g.globalAlpha = apagar(f); for (let i = 0; i < 6; i++) { const a = J.t * 2 + i * 1.047; discoPx(v.x + Math.cos(a) * 12, v.y - 9 + Math.sin(a) * 13, 3, 2.5, i % 2 ? "#ff90d0" : "#ffd0f0"); } anilloPx(v.x, v.y - 9, 12, 14, "#ffffff", 1, 4, -J.t * 5); g.globalAlpha = 1; }); },
  velo_d: e => zonaBrillo(e.x2, e.y2, 55, "#b050ff", 2.5, f => { for (let i = 0; i < 16; i++) { const p = (J.t * .6 + suerte(i)) % 1; caja(e.x2 + (suerte(i, 2) - .5) * 90, e.y2 + (suerte(i, 3) - .5) * 50 - p * 16, 2, 3, "#e0b0ff"); } }),
  nigro: e => { for (const s of [-1, 1]) { nube(e.x + s * 14, e.y + 4, 12, "#60ff80", .8, 14); columna(e.x + s * 14, e.y + 6, "#60ff80", .6, 5); } },
  red: e => { anim(.3, f => { for (let i = 0; i < 6; i++) { const a = i * 1.047; cadenaDe(e.x, e.y - 9, e.x + (e.x2 + Math.cos(a) * 40 * f - e.x) * f, e.y - 9 + (e.y2 + Math.sin(a) * 26 * f - e.y + 9) * f, "#e0e8f0"); } }); zonaBrillo(e.x2, e.y2, 45, "#e0e8f0", 2.2, () => { for (let i = 0; i < 6; i++) { const a = i * .524; rayoEntre(e.x2 - Math.cos(a) * 45, e.y2 - Math.sin(a) * 29, e.x2 + Math.cos(a) * 45, e.y2 + Math.sin(a) * 29, "#c0c8d0", 1, 0); } anilloPx(e.x2, e.y2, 24, 15, "#e0e8f0", 1); }); },
  meteoro: e => { zonaBrillo(e.x2, e.y2, 42, "#ff6020", 1.1); anim(1.1, f => { const q = Math.pow(f, 1.6), x = e.x2 + (1 - q) * 90, y = e.y2 - (1 - q) * 160; for (let i = 1; i < 8; i++) discoPx(x + i * 6, y - i * 10, 8 - i, 8 - i, i % 2 ? "#ff8020" : "#ffd040"); discoPx(x, y, 10, 10, "#14140f"); discoPx(x, y, 9, 9, "#a04020"); discoPx(x - 2, y - 2, 4, 4, "#ffb060"); }); },
  huracan: e => { embestida(e.x, e.y, e.x2, e.y2, [3, 4], "#c0ffe0"); anim(.6, f => { g.globalAlpha = 1 - f; for (let i = 0; i < 5; i++) anilloPx(e.x2, e.y2 - 2 - i * 5, 5 + i * 2 + f * 8, 2 + i * .5, "#e0fff0", 2, 3, J.t * 14 + i); g.globalAlpha = 1; }); },
  alabarda: e => { cortes(e.x2, e.y2, 3, "#ffd060", .5); encima2(e.x2, e.y2, 3.5, (v, f) => { const y = v.y - 30; g.globalAlpha = apagar(f); arma([13, 9], v.x, y, 2.36, .9); rayoEntre(v.x - 7, y - 7, v.x + 7, y + 7, "#ff3030", 2, 0); g.globalAlpha = 1; }); },
  orquidea: e => { anim(.4, f => rayoEntre(e.x, e.y - 10, e.x2, e.y2 - 9, "#ff60b0", 2, 7)); encima2(e.x2, e.y2, 4, (v, f) => { const y = v.y - 30; g.globalAlpha = apagar(f); discoPx(v.x, y, 6, 5, "#14140f"); discoPx(v.x, y, 5, 4, "#ffd0e8"); rayoEntre(v.x - 5, y + 4, v.x + 5, y - 4, "#e01070", 2, 0); for (let i = 0; i < 5; i++) { const a = J.t * 3 + i * 1.257; discoPx(v.x + Math.cos(a) * 10, y + Math.sin(a) * 6, 2, 2, "#ff60b0"); } g.globalAlpha = 1; }); },
  eterea: e => { anim(.4, f => arma([11, 3], e.x + (e.x2 - e.x) * f, e.y - 9 + (e.y2 - e.y) * f, J.t * 18, 1.6)); nube(e.x2, e.y2 - 8, 18, "#80ffc0", .8, 18); encima2(e.x2, e.y2, 3, (v, f) => { g.globalAlpha = .45 * apagar(f); discoPx(v.x, v.y - 9, 11, 15, "#60ffb0"); g.globalAlpha = 1; }); },
  shiva: e => { hielo(e.x, e.y, 85); for (let i = 0; i < 3; i++) anillo(e.x, e.y, 60 + i * 14, i % 2 ? "#ffffff" : "#90e0ff", .5 + i * .15, 3); },
  sangre: (e, u) => { suben(u, 10, "#ff3050", 1.2, "gota"); columna(e.x, e.y, "#c01030", .6, 9); anillo(e.x, e.y, 24, "#ff4060"); },
  grebas: (e, u, a) => { columna(e.x, e.y, "#a0ffd0", .7, 10); anillo(e.x, e.y, a.radio, "#a0ffd0", .9, 3); anillo(e.x, e.y, a.radio * .7, "#80b0ff", .7, 2); for (const h of aliadosCerca(u, a.radio)) { suben(h, 9, "#80ff90", 1.2); suben(h, 6, "#80a0ff", 1.2, "gota"); } },
});
