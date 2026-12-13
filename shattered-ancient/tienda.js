// Shattered Ancient: la tienda (guia por momentos, objetos ordenados y ficha detallada). Licencia GPLv3, ver LEEME.md
"use strict";

// ------------------------------------------------------------ que hace cada objeto y cuando conviene
const DETALLE = {};   // se llena en objetos3.js

const COLUMNAS = {};
// guia de cada heroe, por momentos (minuto en que empieza cada uno)
const MOMENTOS = [["Al empezar", 0], ["Primeros minutos", 2], ["Lo principal", 7], ["Para el final", 13]];
const GUIA = {};
const SEGUN = [];

// ------------------------------------------------------------ lo que ya tienes y lo que toca
const contiene = (id, pieza) => id === pieza || (OBJETOS[id].de || []).some(c => contiene(c, pieza));
const loTengo = (h, id) => h.inv.some(x => x && contiene(x.id, id));
const momentoActual = () => MOMENTOS.reduce((a, m, i) => J.t >= m[1] * 60 ? i : a, 0);
// el siguiente objeto de la guia que te falta (los consumibles no cuentan)
function sugerido(h) {
  for (const fila of GUIA[h.cls]) for (const id of fila) if (!OBJETOS[id].uso && !loTengo(h, id)) return id;
  return null;
}
// siguiente pieza que toca comprar para tu meta, o para la guia si no elegiste meta
function siguientePieza(h) {
  const meta = h.meta || sugerido(h);
  if (!meta) return null;
  const tengo = h.inv.filter(Boolean).map(x => x.id);
  const falta = id => {
    for (const c of OBJETOS[id].de || []) { const i = tengo.indexOf(c); if (i < 0) return falta(c); tengo.splice(i, 1); }
    return id;
  };
  return falta(meta);
}

// ------------------------------------------------------------ textos
const SUMA = [["dmg", v => "+" + v + " ataque"], ["vida", v => "+" + v + " vida"], ["mana", v => "+" + v + " mana"], ["armadura", v => "+" + v + " armadura"], ["vel", v => "+" + v + " velocidad"],
  ["cad", v => "+" + pc(v) + " vel. de golpe"], ["crit", v => pc(v) + " golpe critico"], ["poder", v => "+" + pc(v) + " habilidades"], ["robo", v => pc(v) + " robo de vida"],
  ["bloqueo", v => "bloquea " + v], ["robom", v => pc(v) + " robo magico"], ["regenVida", v => "+" + v + " vida por seg."], ["regenMana", v => "+" + v + " mana por seg."], ["evasion", v => pc(v) + " de esquivar"], ["resmag", v => "-" + pc(v) + " dano magico"],
  ["cdr", v => "-" + pc(v) + " de espera"], ["tenaz", v => "-" + pc(v) + " aturdir/frenar"]];
const pc = v => Math.round(v * 100) + "%";
const sumas = id => { const s = OBJETOS[id].st || {}; return SUMA.filter(([k]) => s[k]).map(([k, f]) => f(s[k])); };
// parte un texto en renglones que caben en el ancho
function renglones(s, ancho, k = 1) {
  const l = [""];
  for (const p of s.split(" ")) {
    const junto = l[l.length - 1] ? l[l.length - 1] + " " + p : p;
    if (anchoTexto(junto) * k <= ancho || !l[l.length - 1]) l[l.length - 1] = junto; else l.push(p);
  }
  return l;
}

// ------------------------------------------------------------ ventana (la partida sigue corriendo)
const vista = { pestana: "guia", elegido: null, vender: null };
function abrirTienda(pestana) {
  if (tienda && !pestana) { tienda = null; return; }
  if (!tienda) vista.abierta = performance.now();
  tienda = true; chatAbierto = false; vista.vender = null;
  if (pestana) vista.pestana = pestana;
  vista.elegido = siguienteMeta(yo);
}
const siguienteMeta = h => h.meta || sugerido(h) || "botas";
function elegir(id) {
  if (vista.elegido === id && vista.vender === null) pedir("comprar", id);   // tocar dos veces compra
  else { vista.elegido = id; vista.vender = null; }
}
// casilla de un objeto en la lista: apagada si no alcanza, verde si ya lo tienes
function casillaTienda(h, id, x, y, lado) {
  const tengo = loTengo(h, id) && !OBJETOS[id].uso, alcanza = h.oro >= cotizar(h, id).precio;
  const no = sinExistencias(h, id);
  const borde = vista.elegido === id && vista.vender === null ? WHITE : tengo ? "#54d64a" : no ? "#8a3a34" : alcanza ? GOLD : "#4a4e46";
  panel(x, y, lado, lado, borde, tengo ? "#14260f" : "#101210");
  g.globalAlpha = no ? .3 : alcanza || tengo ? 1 : .55;
  objeto(id, x + lado / 2, y + lado / 2, Math.min(1, (lado - 4) / 16));
  g.globalAlpha = 1;
  if (EXISTENCIAS[id]) {
    const n = quedan(h.team, id);
    caja(x + lado - 7, y + lado - 7, 7, 7, n ? "#16240f" : "#4a1512");
    mini("" + n, x + lado - 3.5, y + lado - 6, n ? "#c0ffb0" : "#ff8070", true, .7);
  }
  zona({ x, y, w: lado, h: lado, accion: () => elegir(id) });
}
function listaGuia(h, x, y) {
  const ahora = momentoActual(), toca = sugerido(h);
  GUIA[h.cls].forEach((fila, i) => {
    const fy = y + i * 26;
    if (i === ahora) caja(x, fy, 248, 25, "rgba(255,214,80,.13)");
    texto(MOMENTOS[i][0], x + 4, fy + 5, i === ahora ? GOLD : WHITE);
    mini(i === ahora ? "ahora vas aqui" : i ? "desde el minuto " + MOMENTOS[i][1] : "lo primero", x + 4, fy + 16, i === ahora ? "#ffe9a0" : GREY, false, .8);
    // cada objeto: su icono y debajo cuanto falta (el nombre sale al tocarlo)
    fila.forEach((id, n) => {
      const bx = x + 108 + n * 47;
      casillaTienda(h, id, bx, fy + 1, 17);
      const falta = cotizar(h, id).precio, ya = loTengo(h, id) && !OBJETOS[id].uso;
      if (id === toca) mini("sigue", bx + 19, fy + 6, "#80ff70", false, .75);
      mini(ya ? "listo" : "" + falta, bx + 9, fy + 19, ya ? "#80ff70" : h.oro >= falta ? GOLD : "#b09070", true, .75);
    });
  });
  const sy = y + 107;
  texto("Segun como vaya la pelea", x + 4, sy, "#a0d8ff");
  SEGUN.forEach(([n, ids], i) => {
    const fx0 = x + (i % 2) * 126, fy = sy + 10 + (i / 2 | 0) * 20;
    ids.forEach((id, k) => casillaTienda(h, id, fx0 + 3 + k * 20, fy, 19));
    renglones(n, 76, .8).forEach((r, k) => mini(r, fx0 + 48, fy + 3 + k * 8, "#c8c8b8", false, .8));
  });
}
function listaColumnas(h, x, y, cols) {
  const total = cols.reduce((a, c) => a + c[1], 0), paso = Math.floor((248 - (cols.length - 1) * 4) / total);
  // todas las filas de la pestana miden igual y entran sin salirse
  const filas = Math.max(...cols.map(c => Math.ceil(c[2].length / c[1]))), alto = Math.min(paso, Math.floor(168 / filas));
  let cx = x;
  cols.forEach(([nombre, ancho, ids], n) => {
    const w = ancho * paso;
    if (n) caja(cx - 3, y, 1, 182, "#3a3e36");
    caja(cx, y, w, 11, "#2c2f28"); mini(nombre, cx + w / 2, y + 2, GOLD, true, .8);
    ids.forEach((id, i) => casillaTienda(h, id, cx + (i % ancho) * paso, y + 14 + (i / ancho | 0) * alto, Math.min(paso, alto) - 1));
    cx += w + 4;
  });
}
function fichaObjeto(h, x, y, w, alto) {
  const id = vista.elegido, o = OBJETOS[id], [que, cuando] = DETALLE[id], vende = vista.vender !== null ? h.inv[vista.vender] : null;
  panel(x, y, w, alto, "#969c8a", "#101210");
  // titulo en su propia franja
  caja(x + 2, y + 2, w - 4, 26, "#2c2f28"); caja(x + 2, y + 28, w - 4, 1, "#969c8a");
  panel(x + 5, y + 5, 20, 20, GOLD, "#101210"); objeto(id, x + 15, y + 15);
  texto(o.n, x + 30, y + 6, WHITE);
  mini("Cuesta " + precioTotal(id) + (o.de ? "  -  se arma con piezas" : ""), x + 30, y + 17, GOLD, false, .8);
  let cy = y + 32;
  if (o.de) {
    const tengo = h.inv.filter(Boolean).map(i => i.id);
    let cx = x + 6;
    o.de.forEach((c, i) => {
      if (i) { mini("+", cx + 2, cy + 6, GREY, false, 1); cx += 9; }
      const k = tengo.indexOf(c);
      if (k >= 0) tengo.splice(k, 1);
      casillaPieza(c, cx, cy, k >= 0); cx += 21;
    });
    mini("+ " + o.receta + " oro", cx + 3, cy + 6, GOLD, false, .8);
    cy += 24;
  }
  const s = sumas(id);
  s.forEach((t, i) => mini(t, x + 6 + (i % 2) * (w / 2 - 4), cy + (i / 2 | 0) * 9, "#80ff70", false, .85));
  if (s.length) cy += Math.ceil(s.length / 2) * 9 + 3;
  for (const r of renglones(que, w - 12, .85)) { mini(r, x + 6, cy, WHITE, false, .85); cy += 9; }
  if (o.act) { mini("Se toca para usarlo. Espera " + o.act.cd + " s", x + 6, cy, "#90e0ff", false, .8); cy += 9; }
  cy += 3;
  if (cy < y + alto - 44) { caja(x + 6, cy - 2, w - 12, 1, "#4a4e46"); mini("Cuando sacarlo:", x + 6, cy + 1, GOLD, false, .8); cy += 10; }
  for (const r of renglones(cuando, w - 12, .85)) { if (cy > y + alto - (EXISTENCIAS[id] ? 40 : 32)) break; mini(r, x + 6, cy, "#c8c8b8", false, .85); cy += 9; }
  // botones
  const by = y + alto - 22, no = vende ? "" : sinExistencias(h, id);
  if (EXISTENCIAS[id] && !vende) {
    const [max, cada] = EXISTENCIAS[id];
    mini("En tienda: " + quedan(h.team, id) + " de " + max + " para tu equipo. Vuelve 1 cada " + tiempoCorto(cada), x + 6, by - 10, "#ffc890", false, .75);
  }
  if (vende) {
    boton("Vender +" + Math.floor(precioTotal(vende.id) * vende.n / 2), x + w / 2, by, w - 12, () => { pedir("vender", vista.vender); vista.vender = null; }, ENEMY, "#5c1e1a", 19);
    return;
  }
  const q = cotizar(h, id).precio, puede = h.oro >= q;
  boton(no || (puede ? "Comprar " + q : "Faltan " + Math.ceil(q - h.oro)), x + 49, by, 88, () => pedir("comprar", id), puede && !no ? "#54d64a" : "#80604a", puede && !no ? "#245022" : "#2a2420", 19);
  boton(h.meta === id ? "Es tu meta" : "Fijar meta", x + w - 49, by, 88, () => { h.meta = id; pedir("meta", id); }, h.meta === id ? GOLD : "#969c8a", "rgba(36,38,34,.97)", 19);
}
function casillaPieza(id, x, y, tengo) {
  panel(x, y, 20, 20, tengo ? "#54d64a" : "#969c8a", tengo ? "#14260f" : "#1e201c"); objeto(id, x + 10, y + 10);
  zona({ x, y, w: 20, h: 20, accion: () => { vista.elegido = id; vista.vender = null; } });
}
function ventanaTienda() {
  // entra subiendo y aclarandose
  const entra = 1 - (1 - Math.min(1, (performance.now() - (vista.abierta || 0)) / 180)) ** 3;
  const h = yo, w = 466, alto = 236, x = Math.round(UIW / 2 - w / 2), y = Math.max(2, Math.round(AL / 2 - alto / 2)) + Math.round((1 - entra) * 14);
  g.save(); g.globalAlpha = entra;
  if (!vista.elegido) vista.elegido = siguienteMeta(h);
  zonas = [];
  panel(x, y, w, alto, "#969c8a", "rgba(30,32,28,.98)");
  zona({ x, y, w, h: alto, accion: () => {} });
  texto("TIENDA", x + 8, y + 7, GOLD, false, 2);
  [["guia", "Guia"], ["basicos", "Basicos"], ["mejoras", "Mejoras"], ["combate", "Combate"]].forEach(([id, n], i) =>
    boton(n, x + 86 + i * 50, y + 4, 47, () => { vista.pestana = id; }, vista.pestana === id ? GOLD : "#666a5e", vista.pestana === id ? "#3a3418" : "#101210", 17));
  g.drawImage(IMG.items, 32, 16, 16, 16, x + 368, y + 5, 14, 14); texto(Math.floor(h.oro), x + 385, y + 9, GOLD);
  boton("X", x + w - 15, y + 4, 20, () => { tienda = null; }, ENEMY, "#101210", 17);
  if (vista.pestana === "guia") listaGuia(h, x + 6, y + 26);
  else listaColumnas(h, x + 6, y + 26, COLUMNAS[vista.pestana]);
  // tu mochila
  mini("Tu mochila", x + 8, y + alto - 28, WHITE, false, .8); mini("(toca para vender)", x + 8, y + alto - 18, GREY, false, .8);
  for (let i = 0; i < 6; i++) {
    const it = h.inv[i], bx = x + 88 + i * 25, by = y + alto - 28;
    panel(bx, by, 24, 24, vista.vender === i && it ? ENEMY : "#666a5e", "#101210");
    if (it) { objeto(it.id, bx + 12, by + 12); if (it.n > 1) texto(it.n, bx + 15, by + 14); zona({ x: bx, y: by, w: 24, h: 24, accion: () => { vista.vender = i; vista.elegido = it.id; } }); }
  }
  if (vista.vender !== null && !h.inv[vista.vender]) vista.vender = null;
  fichaObjeto(h, x + 260, y + 25, 200, alto - 29);
  g.restore();
}
