// Shattered Ancient: modo computadora (menu inferior como en Dota), ver la unidad seleccionada y el zoom
"use strict";

// se activa al usar el teclado y se apaga al tocar la pantalla con el dedo
let modoPC = !!(window.matchMedia && matchMedia("(pointer: fine)").matches);
function ponerModo(pc) { if (modoPC === pc) return; modoPC = pc; medir(); }
// con la rueda del raton se aleja la camara; 1 es la vista de siempre
function ponerZoom(z) { ajustes.zoom = Math.max(1, Math.min(1.9, Math.round(z * 100) / 100)); guardar(); medir(); fx.camX = null; }

// ------------------------------------------------------------ datos de la unidad seleccionada
const NOMBRES_TROPA = { rat: "Rata", gnoll: "Gnoll", shaman: "Chaman", slime: "Baba", crab: "Cangrejo", goo: "Goo", bat: "Murcielago", snake: "Serpiente", skeleton: "Esqueleto", spinner: "Arana", brute: "Bruto", scorpio: "Escorpion", golem: "Golem" };
const nombreUnidad = u => u.tipo === "heroe" ? u.nombre : u.bicho === "crabR" ? "Cangrejo gigante" : u.tipo === "torre" ? "Torre" : u.tipo === "base" ? "Cristal" : u.tipo === "cuartel" ? "Cuartel" : NOMBRES_TROPA[u.spr] || u.spr;
const colorUnidad = u => u.team === 0 ? ALLY : u.team === 1 ? ENEMY : NEUTRAL;
const unidadElegida = () => { const u = inspecto && J.u.find(u => u.id === inspecto); return u && u !== yo && (vivo(u) || estructura(u)) && u.hp > 0 && visible(u) ? u : null; };
// anillo en el suelo bajo lo que seleccionaste
function marcaSeleccion() {
  const u = unidadElegida();
  if (!u) return;
  const r = u.tipo === "heroe" ? 12 : u.r + 6;
  anilloPx(u.x, u.y - 1, r, r * .45, u.team === yo.team ? "#80ff70" : "#ff5040", 2, 4, J.t * 3);
}
function retratoDe(u, x, y, lado) {
  caja(x, y, lado, lado, "#000"); caja(x + 1, y + 1, lado - 2, lado - 2, colorUnidad(u)); caja(x + 2, y + 2, lado - 4, lado - 4, "#1a1c18");
  if (u.tipo === "heroe") retrato(u.cls, x + 3, y + 3, lado - 6, lado - 6);
  else if (estructura(u)) { if (u.tipo === "base") g.drawImage(IMG.spire, 0, u.team ? 82 : 0, 30, 41, x + lado / 2 - (lado - 6) * .36, y + 3, (lado - 6) * .72, lado - 6); else texto(u.tipo === "torre" ? "T" : "C", x + lado / 2, y + lado / 2 - 7, colorUnidad(u), true, 2); }
  else { const k = (lado - 6) / Math.max(u.fw, u.fh); g.drawImage(IMG[u.spr], 0, 0, u.fw, u.fh, x + (lado - u.fw * k) / 2, y + lado - 3 - u.fh * k, u.fw * k, u.fh * k); }
}
function barra(x, y, w, v, max, color) {
  caja(x, y, w, 10, "#000"); caja(x + 1, y + 1, (w - 2) * Math.max(0, Math.min(1, v / max)), 8, color);
  mini(Math.ceil(v) + " / " + Math.round(max), x + w / 2, y + 1.5, WHITE, true, .85);
}
const estadisticas = u => ["dano " + Math.round(u.dmg || 0), "armadura " + Math.round(u.armadura || 0), "alcance " + Math.round(u.rango || 0), "velocidad " + Math.round(u.vel || 0)];
// las habilidades de un monstruo (raton encima o dedo mantenido para leerlas)
function iconosBicho(u, x, y, lado) {
  habsDe(u).forEach((a, i) => {
    const bx = x + i * (lado + 4);
    panel(bx, y, lado, lado, a.pas ? "#6c705e" : "#e6be3c", "#14160f");
    g.drawImage(IMG.items, a.ic[0] * 16, a.ic[1] * 16, 16, 16, bx + 3, y + 3, lado - 6, lado - 6);
    zona({ x: bx, y, w: lado, h: lado, ayuda: () => ayudaBicho(a), accion: () => {} });
  });
}
// ventanita con la unidad seleccionada (celular)
function fichaUnidad() {
  const u = unidadElegida();
  if (!u) { inspecto = 0; return; }
  const x = 4, y = 84, heroe = u.tipo === "heroe", w = 150, h = heroe ? 68 : habsDe(u).length ? 64 : 46;
  panel(x, y, w, h, colorUnidad(u), "rgba(20,22,20,.94)");
  zona({ x, y, w, h, accion: () => { inspecto = 0; } });
  retratoDe(u, x + 4, y + 4, 28);
  texto(nombreUnidad(u) + (heroe ? " " + u.lv : ""), x + 36, y + 5, colorUnidad(u));
  barra(x + 36, y + 15, w - 42, u.hp, u.max, u.team === yo.team ? "#368c30" : "#a02820");
  if (heroe) barra(x + 36, y + 26, w - 42, u.mana, u.maxMana, "#3454aa");
  if (heroe) casillas(u, x + 6, y + 41, 23 - 1);
  else if (habsDe(u).length) iconosBicho(u, x + 36, y + 40, 20);
  else mini("dano " + Math.round(u.dmg || 0) + "  alcance " + Math.round(u.rango || 0), x + 36, y + 28, GREY, false, .8);
  texto("X", x + w - 9, y + 4, GREY);
}

// ------------------------------------------------------------ menu inferior
const PC = { x: 0, y: 0, w: 268, h: 64 };
function marcoPC() {
  const x = PC.x = Math.max(154, Math.min(UIW / 2 - PC.w / 2, UIW - PC.w - 116)), y = PC.y = AL - PC.h - 2;
  panel(x, y, PC.w, PC.h, "#6c705e", "rgba(30,32,28,.97)");
  zona({ x, y, w: PC.w, h: PC.h, accion: () => {} });   // el menu no deja pasar los clics al mapa
  return [x, y];
}
function retratoGrande(u, x, y) {
  retratoDe(u, x + 4, y + 4, 36);
  if (u.tipo === "heroe") { circulo(x + 9, y + 37, 8, GOLD); texto(u.lv, x + 9, y + 33, GOLD, true); }
  estadisticas(u).forEach((s, i) => mini(s, x + 4, y + 43 + i * 5, GREY, false, .58));
}
function casillaHabilidad(h, i, x, y, propia) {
  const s = habs(h)[i], n = h.niv[i] || 0, m = n ? s.m[n - 1] : 0, sinMana = n && h.mana < m;
  panel(x, y, 30, 30, i === 3 ? GOLD : "#969c8a", "#14160f");
  g.globalAlpha = !n ? .25 : sinMana ? .45 : 1;
  g.drawImage(IMG.items, s.ic[0] * 16, s.ic[1] * 16, 16, 16, x + 3, y + 3, 24, 24);
  g.globalAlpha = 1;
  for (let k = 0; k < s.cd.length; k++) caja(x + 15 - s.cd.length * 3 + k * 6, y + 31, 5, 2, k < n ? GOLD : "#55584f");
  if (!propia) return;
  if (sinMana) caja(x + 2, y + 2, 26, 26, "rgba(40,70,200,.35)");
  if (s.t === "orbe") discoPx(x + 23, y + 23, 4, 4, ELEMENTOS[s.orbe].c);
  if (s.t === "pasiva") { caja(x + 2, y + 23, 26, 5, "rgba(20,60,30,.85)"); mini("pasiva", x + 15, y + 22, "#a0e0a0", true, .55); }
  if (n && h.hab[i] > 0 && s.cd[n - 1]) { caja(x + 2, y + 2, 26, 26 * Math.min(1, h.hab[i] / s.cd[n - 1]), "rgba(0,0,0,.72)"); texto(Math.ceil(h.hab[i]), x + 15, y + 8, WHITE, true, 2); }
  if (n) mini(m, x + 29, y + 22, "#a0c0ff", false, .65);
  teclaEn("h" + i, x + 5, y - 3);
}
function panelPropio(h, x, y) {
  retratoGrande(h, x, y);
  habs(h).forEach((s, i) => {
    const hx = x + 47 + i * 33, hy = y + 6;
    casillaHabilidad(h, i, hx, hy, true);
    zona({ x: hx, y: hy, w: 30, h: 30, di: () => diceHabilidad(i), ayuda: () => ayudaHab(h, i, h.niv[i]), accion: () => {} });
    if (puedeAprender(h, i)) {
      caja(hx + 6, hy - 15, 18, 12, "#000"); caja(hx + 7, hy - 14, 16, 10, GOLD); caja(hx + 11, hy - 10, 8, 2, "#1c1e1c"); caja(hx + 14, hy - 13, 2, 8, "#1c1e1c");
      zona({ x: hx + 4, y: hy - 17, w: 22, h: 15, accion: () => pedir("aprender", i) });
    }
  });
  for (const [by, v, max, c, di] of [[y + 41, h.hp, h.max, "#368c30", diceVida], [y + 52, h.mana, h.maxMana, "#3454aa", diceMana]]) {
    barra(x + 47, by, 129, v, max, c);
    zona({ x: x + 47, y: by, w: 129, h: 10, di, accion: () => anunciar(di()) });
  }
  caja(x + 4, y - 2, PC.w - 8, 2, "#000"); caja(x + 4, y - 2, (PC.w - 8) * (h.lv >= NIVEL_MAX ? 1 : h.xp / xpPara(h.lv)), 2, GOLD);
  for (let i = 0; i < 6; i++) {
    const ix = x + 181 + (i % 3) * 28, iy = y + 7 + (i / 3 | 0) * 27, it = h.inv[i], act = it && OBJETOS[it.id].act;
    panel(ix, iy, 26, 25, it && OBJETOS[it.id].uso ? GOLD : "#6c705e", "rgba(14,16,14,.95)");
    if (it) {
      objeto(it.id, ix + 13, iy + 12);
      if (act && h.cdo[it.id] > 0) { caja(ix + 2, iy + 2, 22, 21, "rgba(0,0,0,.72)"); texto(Math.ceil(h.cdo[it.id]), ix + 13, iy + 8, WHITE, true); }
      if (it.n > 1) texto(it.n, ix + 17, iy + 15);
      if (it.id === "bendita") texto(h.cargas || 0, ix + 17, iy + 15, "#90e0ff");
      if (it.id === "pocion" && h.cura > 0) caja(ix + 2, iy + 2, 22, 21 * h.cura / 5, "rgba(0,0,0,.6)");
    }
    teclaEn("o" + i, ix + 5, iy - 3);
    zona({ x: ix, y: iy, w: 26, h: 25, ranura: i, accion: () => pedir("usar", i), di: it ? () => diceObjeto(i) : null, ayuda: it ? () => ayudaObjeto(it.id) : null });
  }
  // el portal, a un lado del panel
  const px = x - 32, py = y + 30;
  botonPortal(h, px, py, 28, 30); teclaEn("tp", px + 6, py - 3);
  zona({ x: px, y: py, w: 28, h: 30, accion: () => pedir("tp"), ayuda: () => ayudaObjeto("portal") });
}
// lo seleccionado ocupa el menu, como en Dota (clic en tu heroe o en el suelo para volver)
function panelAjeno(u, x, y) {
  const heroe = u.tipo === "heroe", col = colorUnidad(u);
  panel(x, y, PC.w, PC.h, col, "rgba(30,22,20,.97)");
  retratoGrande(u, x, y);
  texto(nombreUnidad(u) + (heroe ? "  " + CLASES[u.cls].n : ""), x + 47, y + 4, col);
  if (heroe) {
    habs(u).forEach((s, i) => { casillaHabilidad(u, i, x + 47 + i * 33, y + 14, false); zona({ x: x + 47 + i * 33, y: y + 14, w: 30, h: 30, ayuda: () => ayudaHab(u, i, u.niv[i]), accion: () => {} }); });
    barra(x + 47, y + 49, 64, u.hp, u.max, "#a02820"); barra(x + 113, y + 49, 63, u.mana, u.maxMana, "#3454aa");
    for (let i = 0; i < 6; i++) {
      const ix = x + 181 + (i % 3) * 28, iy = y + 7 + (i / 3 | 0) * 27, it = u.inv[i];
      panel(ix, iy, 26, 25, "#6c705e", "rgba(14,16,14,.95)");
      if (it) { objeto(it.id, ix + 13, iy + 12); if (it.n > 1) texto(it.n, ix + 17, iy + 15); zona({ x: ix, y: iy, w: 26, h: 25, ayuda: () => ayudaObjeto(it.id), accion: () => {} }); }
    }
  } else if (habsDe(u).length) {
    barra(x + 47, y + 49, 129, u.hp, u.max, u.team === yo.team ? "#368c30" : "#a02820");
    iconosBicho(u, x + 47, y + 16, 28);
    mini(u.tipo === "guarda" ? (u.clase === "obs" ? "Centinela: da vision" : "Centry: descubre invisibles") : u.tipo === "tropa" ? "Tu tropa: clic derecho" : u.jefe ? "Jefe neutral" : "Monstruo de la jungla", x + 150, y + 33, GREY, false, .8);
  } else {
    barra(x + 47, y + 18, 170, u.hp, u.max, u.team === yo.team ? "#368c30" : "#a02820");
    mini(estructura(u) ? "Edificio del equipo " + EQUIPOS[u.team] : u.team === 2 ? (u.jefe ? "Jefe neutral" : "Monstruo de la jungla") : "Tropa del equipo " + EQUIPOS[u.team], x + 47, y + 34, GREY, false, .85);
    mini("dano " + Math.round(u.dmg || 0) + "   armadura " + Math.round(u.armadura || 0) + "   alcance " + Math.round(u.rango || 0), x + 47, y + 46, WHITE, false, .85);
  }
  texto("X", x + PC.w - 10, y + 3, GREY);
  zona({ x: x + PC.w - 16, y, w: 16, h: 14, accion: () => { inspecto = 0; } });
}
// botones chicos junto al menu
function cuadrito(x, y, nombre, tecla, borde, color, accion) {
  panel(x, y, 30, 19, borde, "rgba(24,26,22,.96)");
  mini(nombre, x + 15, y + (tecla ? 3 : 6), color, true, .65);
  if (tecla) mini(tecla, x + 15, y + 11, GREY, true, .6);
  zona({ x, y, w: 30, h: 19, accion });
}
function interfazPC(h, cx) {
  MM.x = 3; MM.y = AL - MM.h - 2;
  minimapa();
  const [x, y] = marcoPC(), u = unidadElegida();
  if (u) panelAjeno(u, x, y); else { inspecto = 0; panelPropio(h, x, y); }
  const bx = x + PC.w + 3, espera = Math.ceil((J.glifo ? J.glifo[h.team] : 0) - J.t);
  cuadrito(bx, y + 2, "fortificar", espera > 0 ? espera + "s" : "", espera > 0 ? "#666a5e" : "#ffe080", espera > 0 ? GREY : "#ffe080", () => pedir("fortificar"));
  cuadrito(bx + 32, y + 2, "negar " + (h.negar ? "si" : "no"), "", h.negar ? "#54d64a" : "#80604a", h.negar ? "#80ff70" : "#ff8070", () => pedir("negar"));
  cuadrito(bx, y + 23, "fijar", nombreTecla(ajustes.teclas.fijar), h.fijo ? "#ff5040" : "#969c8a", WHITE, () => pedir("fijar"));
  cuadrito(bx + 32, y + 23, "auto " + (ajustes.auto ? "si" : "no"), "", ajustes.auto ? "#54d64a" : "#80604a", ajustes.auto ? "#80ff70" : "#ff8070", () => { ajustes.auto = !ajustes.auto; guardar(); });
  cuadrito(bx, y + 44, "senal", nombreTecla(ajustes.teclas.senalar), "#80d0ff", WHITE, () => { fx.aviso = "Pon el cursor y aprieta " + nombreTecla(ajustes.teclas.senalar); fx.tAviso = 2.5; });
  cuadrito(bx + 32, y + 44, "chat", "Enter", "#969c8a", WHITE, () => { chatAbierto = !chatAbierto; });
  // oro y tienda abajo a la derecha, lo sugerido encima
  const ox = UIW - 66, oy = AL - 27;
  panel(ox, oy, 62, 25, GOLD, "#3a2c08");
  g.drawImage(IMG.items, 32, 16, 16, 16, ox + 3, oy + 4, 16, 16);
  texto(Math.floor(h.oro), ox + 22, oy + 5, GOLD); mini("tienda (" + nombreTecla(ajustes.teclas.tienda) + ")", ox + 22, oy + 16, WHITE, false, .6);
  zona({ x: ox, y: oy, w: 62, h: 25, accion: () => abrirTienda() });
  const p = siguientePieza(h);
  if (p) {
    const c = cotizar(h, p).precio, listo = h.oro >= c && !sinExistencias(h, p);
    panel(ox, oy - 27, 62, 25, listo ? "#54d64a" : "#6c705e"); objeto(p, ox + 13, oy - 15);
    mini(OBJETOS[p].n.split(" ")[0], ox + 24, oy - 23, WHITE, false, .7);
    mini(listo ? "Comprar (" + nombreTecla(ajustes.teclas.rapida) + ")" : "faltan " + Math.ceil(c - h.oro), ox + 24, oy - 13, listo ? "#80ff70" : GOLD, false, .6);
    zona({ x: ox, y: oy - 27, w: 62, h: 25, accion: compraRapida });
  }
  // bajas y tropas arriba a la derecha
  const s = h.kills + " / " + h.muertes + "  tropas " + h.last + "  neg " + h.negados, an = anchoTexto(s) + 10;
  panel(UIW - an - 4, 4, an, 15); texto(s, UIW - an / 2 - 4, 8, WHITE, true);
}
