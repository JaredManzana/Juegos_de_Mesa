// Shattered Ancient: objetos, recetas, tienda y efectos de los objetos. Licencia GPLv3, ver LEEME.md
"use strict";

// ------------------------------------------------------------ objetos (ic = columna, fila en items.png)
// st = lo que suma; act = objeto con boton propio (mira: "punto" se puede apuntar)
// la tienda (nombres, precios, piezas) esta en objetos3.js
const act = (t, cd, extra) => ({ act: Object.assign({ t, cd, mira: "yo" }, extra) });
const OBJETOS = {};

// ------------------------------------------------------------ comprar y vender
const precioTotal = id => OBJETOS[id].de ? OBJETOS[id].receta + OBJETOS[id].de.reduce((a, c) => a + precioTotal(c), 0) : OBJETOS[id].precio;
// cuanto falta pagar y que huecos se consumen
function cotizar(h, id) {
  const usados = [], bases = [];   // bases: lo que hay que sacar de la tienda
  const costo = k => {
    const o = OBJETOS[k];
    if (!o.de) { bases.push(k); return o.precio; }
    let s = o.receta;
    for (const c of o.de) {
      const i = h.inv.findIndex((x, j) => x && x.id === c && !usados.includes(j));
      if (i >= 0) usados.push(i); else s += costo(c);
    }
    return s;
  };
  return { precio: costo(id), usados, bases };
}
// ------------------------------------------------------------ existencias, como en Dota: son de todo el equipo
// [maximo en la tienda, cada cuantos segundos vuelve uno, cuantos hay al empezar]
const EXISTENCIAS = {
  hierba: [10, 120, 10], pocion: [5, 120, 5], claridad: [5, 120, 5], mango: [4, 120, 4],
  granada: [3, 150, 2], humo: [4, 330, 2], centinela: [4, 135, 2], centry: [8, 70, 3], gema: [1, 600, 1],
};
const SALE_EN = { gota: 270, esquirla: 990 };   // estos no salen hasta cierto momento de la partida
const nuevasExistencias = () => [0, 1].map(() => Object.fromEntries(Object.entries(EXISTENCIAS).map(([id, [, , al]]) => [id, [al, 0]])));
const quedan = (team, id) => J.exist ? J.exist[team][id][0] : EXISTENCIAS[id][2];
const tiempoCorto = s => (s = Math.max(1, Math.ceil(s))) < 60 ? s + " s" : (s / 60 | 0) + ":" + String(s % 60).padStart(2, "0");
function reponer(dt) {
  if (!J.exist) return;
  for (const equipo of J.exist) for (const [id, [max, cada]] of Object.entries(EXISTENCIAS)) {
    const e = equipo[id];
    if (e[0] >= max) e[1] = 0;
    else if ((e[1] += dt) >= cada) { e[0]++; e[1] = 0; }
  }
}
// por que la tienda no puede dar estas piezas ahora (o "" si si puede): texto corto para el boton
function falta_(h, bases) {
  for (const id of new Set(bases)) {
    if (SALE_EN[id] && J.t < SALE_EN[id]) return "Sale en " + tiempoCorto(SALE_EN[id] - J.t);
    if (id === "esquirla" && (h.tomada || h.inv.some(x => x && x.id === id))) return "Ya la tienes";
    if (EXISTENCIAS[id] && quedan(h.team, id) < bases.filter(b => b === id).length) return "Agotado " + tiempoCorto(EXISTENCIAS[id][1] - (J.exist ? J.exist[h.team][id][1] : 0));
  }
  return "";
}
const sinExistencias = (h, id) => falta_(h, cotizar(h, id).bases);
function sacar(team, id) { if (J.exist && EXISTENCIAS[id]) J.exist[team][id][0]--; }
function puedeGuardar(h, id, usados) {
  if (id === "portal") return h.tp < 9;   // el portal tiene su propia casilla
  return h.inv.some((x, i) => !x || usados.includes(i) || (OBJETOS[id].uso && x.id === id));
}
function comprar(h, id) {
  const { precio, usados, bases } = cotizar(h, id);
  if (h.oro < precio || !puedeGuardar(h, id, usados) || falta_(h, bases)) return false;
  h.oro -= precio;
  for (const b of bases) sacar(h.team, b);
  for (const i of usados) h.inv[i] = null;
  const igual = OBJETOS[id].uso && h.inv.find(x => x && x.id === id);
  if (id === "portal") h.tp++;
  else if (igual) igual.n++;
  else h.inv[h.inv.findIndex(x => !x)] = { id, n: 1 };
  if (h.meta === id) h.meta = null;
  recalcular(h);
  emit({ e: "sfx", n: "compra", para: h.id });
  return true;
}
function vender(h, i) {
  const x = h.inv[i];
  if (!x) return;
  h.oro += Math.floor(precioTotal(x.id) * x.n / 2);
  h.inv[i] = null;
  recalcular(h);
  emit({ e: "sfx", n: "gold", para: h.id });
}
// ------------------------------------------------------------ usar
function usar(h, i, p) {
  const x = h.inv[i];
  if (!x || !vivo(h) || h.stun > 0 || h.portal > 0 || h.tOveja > 0) return false;
  if (OBJETOS[x.id].act) {
    if (!activar(h, x.id, p)) return false;
    if (OBJETOS[x.id].uso && --x.n <= 0) h.inv[i] = null;   // los centinelas se gastan
    return true;
  }
  if (!OBJETOS[x.id].uso) return false;
  const bebida = x.id, avisa = () => emit({ e: "obj", id: h.id, it: bebida, x: h.x, y: h.y, x2: h.x, y2: h.y });
  if (x.id === "claridad") {
    if (h.mana >= h.maxMana || h.claro > 0 || h.tDanado > 0) return false;
    h.claro = 10;
    emit({ e: "sfx", n: "drink", para: h.id });
  } else if (x.id === "mango") {
    if (h.mana >= h.maxMana) return false;
    h.mana = Math.min(h.maxMana, h.mana + 120);
    emit({ e: "cura", id: h.id }); emit({ e: "sfx", n: "drink", para: h.id });
  } else if (x.id === "hierba") {
    if (h.hp >= h.max || h.hierba > 0) return false;
    h.hierba = 8;
    emit({ e: "sfx", n: "drink", para: h.id });
  } else if (x.id === "pocion") {
    if (h.hp >= h.max || h.cura > 0) return false;
    h.cura = 5;
    emit({ e: "sfx", n: "drink", para: h.id });
  } else return false;
  avisa();
  if (--x.n <= 0) h.inv[i] = null;
  return true;
}


// el portal: se gasta uno de tu casilla. Sin punto, a la fuente; con punto, junto a la torre tuya mas cercana a el
function usarTp(h, p) {
  if (!(h.tp > 0) || !vivo(h) || h.stun > 0 || h.portal > 0 || h.tOveja > 0 || h.tCanal > 0) return false;
  h.destino = null;
  if (p) {
    const t = torreCerca(h.team, p, 140);
    if (!t) return false;
    h.destino = [30, 44, 58, 20].map(d => haciaCasa(t.x, t.y, h.team, d)).find(q => transitable(q.x, q.y)) || { x: t.x, y: t.y + 14 };
  }
  h.tp--; h.portal = 2.5; h.orden = {}; h.pend = null;
  avisar(p ? "Portal a tu torre" : "Portal a tu fuente", h);
  emit({ e: "obj", id: h.id, it: "portal", x: h.x, y: h.y, x2: h.x, y2: h.y });
  return true;
}
// la esfera de Linken se come un poder dirigido cada 12 segundos
function bloquea(o) {
  if (!o.linken || o.tLinken > 0) return false;
  o.tLinken = 12;
  emit({ e: "onda", x: o.x, y: o.y, r: 14, c: "#a0e0ff" }); emit({ e: "txt", x: o.x, y: o.y - 6, s: "Bloqueado", c: "#a0e0ff", para: 0 });
  return true;
}
const blancoMidas = h => J.u.filter(u => (u.tipo === "creep" || u.tipo === "neutral") && !u.jefe && u.team !== h.team && vivo(u) && dist(h, u) < 70 + u.r).sort((a, b) => b.hp - a.hp)[0];

// objetos con boton propio
function activar(h, id, p) {
  const a = OBJETOS[id].act, antes = { x: h.x, y: h.y };
  if (h.cdo[id] > 0 || h.tOveja > 0) return false;
  bandoActual = h.team;
  let dx = p ? p.x - h.x : h.mando.x, dy = p ? p.y - h.y : h.mando.y;
  if (!dx && !dy) dx = h.dir;
  // los que van contra un rival: el mas cercano a donde apuntaste, o tu blanco
  let o = null;
  if (["oveja", "tornado", "dagon", "atos", "abismo", "frenar", ...CONTRA2].includes(a.t)) {
    o = p ? cercaDe(h, p, a.r, u => u.team !== h.team) : blanco(h, a.r);
    if (!o) { avisar("No hay enemigo al alcance", h); return false; }
    h.dir = o.x >= h.x ? 1 : -1;
    h.cdo[id] = a.cd * (1 - (h.cdr || 0));
    if (bloquea(o)) return true;
  }
  const equipo = (radio, f) => { for (const c of J.heroes) if (c.team === h.team && vivo(c) && dist(h, c) < radio) { f(c); emit({ e: "cura", id: c.id }); } emit({ e: "sfx", n: "charms", x: h.x }); };
  const onda = (x, y, r, c) => emit({ e: "onda", x, y, r, c });
  let midasEn = h;
  let visto = null;
  if (USOS2[a.t]) {
    visto = USOS2[a.t](h, a, o, p, dx, dy);
    if (!visto) return false;
    if (a.t !== "guarda") emit({ e: "sfx", n: a.t === "shiva" ? "shatter" : a.t === "meteoro" ? "falling" : "charms", x: h.x });
  } else if (a.t === "dominar") {
    const t = dominar(h, p, a.r);
    if (!t) return false;
    midasEn = { x: t.x, y: t.y }; emit({ e: "sfx", n: "mastery", x: h.x });
  } else if (a.t === "salto") {
    if (h.tDanado > 0) { avisar("Te acaban de pegar, espera", h); return false; }
    const d = Math.hypot(dx, dy) || 1, largo = p ? Math.min(a.r, d) : a.r;
    chispas(h.x, h.y - 8, "#80d0ff", 14);
    for (let k = largo; k > 0; k -= 4) { const nx = h.x + dx / d * k, ny = h.y + dy / d * k; if (transitable(nx, ny)) { h.x = nx; h.y = ny; break; } }
    chispas(h.x, h.y - 8, "#80d0ff", 14); h.orden = {}; emit({ e: "sfx", n: "teleport", x: h.x });
  } else if (a.t === "empuje") {
    h.dir = dx >= 0 ? 1 : -1; moverRecto(h, dx, dy, Math.round(a.r / 5)); h.orden = {}; emit({ e: "sfx", n: "puff", x: h.x });
  } else if (a.t === "curar") {
    equipo(a.radio, c => { h.cur += Math.min(c.max - c.hp, 240); c.hp = Math.min(c.max, c.hp + 240); });
    onda(h.x, h.y, a.radio, "#70ff80");
  } else if (a.t === "sello") {
    h.tSello = 4; h.stun = h.raiz = h.tFreno = 0; emit({ e: "sfx", n: "mastery", x: h.x });
  } else if (a.t === "bkb") {
    h.tBkb = 5; h.stun = h.raiz = h.tFreno = h.tOveja = 0; h.ven = null; onda(h.x, h.y, 18, "#ffd040"); emit({ e: "sfx", n: "mastery", x: h.x });
  } else if (a.t === "fase") {
    h.tFase = 3; emit({ e: "sfx", n: "puff", x: h.x });
  } else if (a.t === "espinas") {
    h.tEspinas = 4; emit({ e: "sfx", n: "badge", x: h.x });
  } else if (a.t === "satanico") {
    h.tSatanico = 5; onda(h.x, h.y, 16, "#ff3040"); emit({ e: "sfx", n: "badge", x: h.x });
  } else if (a.t === "emboscada") {
    h.tInv = h.tEmbos = 5; h.orden = {}; chispas(h.x, h.y - 8, "#909090", 18); emit({ e: "sfx", n: "meld", x: h.x });
  } else if (a.t === "mana") {
    equipo(a.radio, c => { c.mana = Math.min(c.maxMana, c.mana + 140); });
    onda(h.x, h.y, a.radio, "#80a0ff");
  } else if (a.t === "pipa") {
    equipo(a.radio, c => { c.tPipa = 8; });
    onda(h.x, h.y, a.radio, "#d0a0ff");
  } else if (a.t === "velo") {
    const c = J.heroes.filter(c => c.team === h.team && vivo(c) && dist(h, c) < a.radio).sort((m, n) => m.hp / m.max - n.hp / n.max)[0] || h;
    c.tInv = 4; c.tPipa = 4; chispas(c.x, c.y - 8, "#c0d0ff", 18); emit({ e: "sfx", n: "meld", x: h.x });
  } else if (a.t === "refrescar") {
    h.hab = [0, 0, 0, 0];
    for (const k in h.cdo) if (k !== id) h.cdo[k] = 0;
    onda(h.x, h.y, 24, "#80ffd0"); emit({ e: "sfx", n: "mastery", x: h.x });
  } else if (a.t === "midas") {
    const t = blancoMidas(h);
    if (!t) { avisar("No hay tropa ni monstruo cerca", h); return false; }
    midasEn = { x: t.x, y: t.y };
    emit({ e: "moneda", x: t.x, y: t.y }); chispas(t.x, t.y - 8, "#ffd650", 20); emit({ e: "sfx", n: "gold", x: t.x });
    morir(t, h); pagar(h, 80, t); darXp(h, 40);
  } else if (a.t === "cargas") {
    if (!(h.cargas > 0)) { avisar("La varita no tiene cargas", h); return false; }
    h.hp = Math.min(h.max, h.hp + 15 * h.cargas); h.mana = Math.min(h.maxMana, h.mana + 15 * h.cargas); h.cargas = 0;
    emit({ e: "cura", id: h.id }); emit({ e: "sfx", n: "charms", x: h.x });
  } else if (a.t === "escarcha") {
    area(h, h.x, h.y, a.radio, 90, { frena: .45, color: "#90e0ff" }); onda(h.x, h.y, a.radio, "#90e0ff"); emit({ e: "sfx", n: "shatter", x: h.x });
  } else if (a.t === "oveja") {
    if (!inmune(o)) { o.tOveja = 2.5 * (1 - (o.tenaz || 0)); o.pend = null; o.tInv = 0; }
    chispas(o.x, o.y - 8, "#fff", 16); emit({ e: "sfx", n: "puff", x: o.x });
  } else if (a.t === "tornado") {
    if (!inmune(o)) { o.tAire = o.stun = 1.8; o.pend = null; o.portal = 0; }
    onda(o.x, o.y, 16, "#c0e0ff"); emit({ e: "sfx", n: "puff", x: o.x });
  } else if (a.t === "dagon") {
    herir(o, 320 * (1 + h.poder), h, { magia: true });
    emit({ e: "rayo", x: h.x, y: h.y - 10, x2: o.x, y2: o.y - 8, c: "#ff6040" }); emit({ e: "sfx", n: "zap", x: h.x });
  } else if (a.t === "atos") {
    if (!inmune(o)) o.raiz = 2 * (1 - (o.tenaz || 0));
    emit({ e: "rayo", x: h.x, y: h.y - 10, x2: o.x, y2: o.y - 4, c: "#80e060" }); emit({ e: "sfx", n: "evoke", x: o.x });
  } else if (a.t === "abismo") {
    if (!o.jefe) { o.stun = 1.8; o.pend = null; }
    herir(o, 120, h); onda(o.x, o.y, 16, "#8060ff"); emit({ e: "sfx", n: "hit_crush", x: o.x });
  } else if (a.t === "frenar") {
    if (!inmune(o)) { o.freno = .7; o.tFreno = 2.5; }
    emit({ e: "rayo", x: h.x, y: h.y - 10, x2: o.x, y2: o.y - 8, c: "#c060ff" }); emit({ e: "sfx", n: "zap", x: o.x });
  }
  h.cdo[id] = a.cd * (1 - (h.cdr || 0));
  const fin = visto || o || (a.t === "midas" || a.t === "dominar" ? midasEn : h);
  emit({ e: "obj", id: h.id, it: id, x: antes.x, y: antes.y, x2: fin.x, y2: fin.y });
  return true;
}

// ------------------------------------------------------------ lo que pasa al golpear
function efectosGolpe(u, o, dmg) {
  if (u.tipo !== "heroe" || estructura(o)) return;
  if (u.barrido && u.rango <= 30) for (const e of J.u) if (e !== o && e.team !== u.team && !estructura(e) && atacable(e) && dist(o, e) < 26 + e.r) herir(e, dmg * u.barrido, u);
  if (u.rayo && Math.random() < u.rayo) {
    let de = o;
    const dados = new Set();
    for (let k = 0; k < 4 && de; k++) {
      dados.add(de);
      const desde = k ? dados.ultimo : u;
      emit({ e: "rayo", x: desde.x, y: desde.y - 8, x2: de.x, y2: de.y - 8, c: "#a0d8ff" });
      dados.ultimo = de;
      herir(de, u.rayoD, u, { magia: true });
      const c = de;
      de = J.u.find(e => e.team !== u.team && !dados.has(e) && !estructura(e) && atacable(e) && dist(c, e) < 60);
    }
    emit({ e: "sfx", n: "lightning", x: o.x });
  }
  if (u.lena && (o.tipo === "creep" || o.tipo === "neutral") && vivo(o)) herir(o, u.lena, u);
  if (u.reparte && u.rango > 30) { const e = J.u.find(e => e !== o && e.team !== u.team && !estructura(e) && atacable(e) && dist(o, e) < 55); if (e) { emit({ e: "rayo", x: o.x, y: o.y - 8, x2: e.x, y2: e.y - 8, c: "#e8d8a0" }); herir(e, dmg * u.reparte, u); } }
  if (u.doble && vivo(o) && !(u.tEco > J.t) && Math.random() < u.doble) { u.tEco = J.t + 1.5; herir(o, dmg * .8, u); chispas(o.x, o.y - 10, "#fff", 6); }
  if (!vivo(o)) return;
  if (u.rompe && !(u.tRompe > 0) && !o.jefe && Math.random() < u.rompe) { u.tRompe = 2.5; o.stun = Math.max(o.stun, .8); o.pend = null; chispas(o.x, o.y - 14, "#ffe060", 10); emit({ e: "sfx", n: "hit_crush", x: o.x }); }
  if (u.corroe) { o.corroeV = u.corroe; o.tCorroe = 4; }
  if (u.frio && !inmune(o)) { o.freno = Math.max(u.frio, o.tFreno > 0 ? o.freno : 0); o.tFreno = 1.5; }
  if (u.quemaMana && o.tipo === "heroe" && o.mana > 0) { const q = Math.min(o.mana, u.quemaMana); o.mana -= q; herir(o, q, u); chispas(o.x, o.y - 8, "#8060ff", 5); }
}
// quemaduras y auras que actuan solas
function efectosPasivos(dt) {
  for (const u of J.u) u.auraArm = u.auraRobo = 0;
  // auras de objetos para el equipo (del mismo tipo no se suman)
  for (const h of J.heroes) h.aV = h.aM = 0;
  for (const h of J.heroes) if (vivo(h) && (h.daAura || h.auraV || h.auraM || h.auraR)) for (const c of J.heroes) if (c.team === h.team && vivo(c) && dist(h, c) < 100) {
    c.aV = Math.max(c.aV, h.auraV); c.aM = Math.max(c.aM, h.auraM); c.auraArm = Math.max(c.auraArm, h.daAura); c.auraRobo = Math.max(c.auraRobo, h.auraR);
  }
  for (const h of J.heroes) if (vivo(h)) { if (h.aV) h.hp = Math.min(h.max, h.hp + h.aV * dt); if (h.aM) h.mana = Math.min(h.maxMana, h.mana + h.aM * dt); }
  for (const h of J.heroes) {
    if (!vivo(h)) continue;
    if (h.aura) for (const u of J.u) if (!estructura(u) && vivo(u) && dist(h, u) < 90) u.auraArm = u.team === h.team ? Math.max(u.auraArm, 5) : -5;
    if (h.quema && (h.tQuema = (h.tQuema || 0) + dt) >= 1) {
      h.tQuema -= 1;
      for (const e of J.u) if (e.team !== h.team && !estructura(e) && atacable(e) && dist(h, e) < 48 + e.r) { herir(e, h.quema, h, { magia: true }); chispas(e.x, e.y - 8, "#ff9030", 3); }
    }
  }
}

// cuando un bot usa cada objeto
const BOT_USA = {
  salto: () => false, empuje: () => false,
  fase: (h, r) => r, espinas: (h, r) => r && h.hp < h.max * .7, mana: h => h.mana < h.maxMana * .4, cargas: h => h.cargas >= 4 && h.hp < h.max * .7,
  curar: (h, r, a) => J.heroes.some(o => o.team === h.team && vivo(o) && dist(h, o) < a.radio && o.hp < o.max * .5),
  sello: (h, r) => r && h.hp < h.max * .5, escarcha: (h, r) => r && dist(h, r) < 55,
  oveja: (h, r, a) => r && dist(h, r) < a.r, atos: (h, r, a) => r && dist(h, r) < a.r, dagon: (h, r, a) => r && dist(h, r) < a.r,
  abismo: (h, r, a) => r && dist(h, r) < a.r, frenar: (h, r, a) => r && dist(h, r) < a.r, tornado: (h, r, a) => r && h.hp < h.max * .5 && dist(h, r) < a.r,
  emboscada: (h, r) => h.huye && r, refrescar: (h, r) => r && h.hab[3] > 20, bkb: (h, r) => r && h.hp < h.max * .7 && dist(h, r) < 80,
  satanico: (h, r) => r && h.hp < h.max * .5, pipa: (h, r) => r && h.hp < h.max * .8, velo: (h, r) => r && h.hp < h.max * .4,
  midas: h => !!blancoMidas(h), dominar: () => false,
};

// lo que van comprando los bots, en orden (se llena en objetos3.js)
const COMPRAS = {};
