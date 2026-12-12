// Shattered Ancient: reglas del juego (sin dibujo). Licencia GPLv3, ver LEEME.md
"use strict";

const MAPW = 1600, VH = 183;
const ALLY = "#46aaff", ENEMY = "#f03c32", NEUTRAL = "#e6be3c", GOLD = "#ffd650", WHITE = "#fff", GREY = "#a5a8a0";
const EQUIPOS = ["Azul", "Rojo"];

// ------------------------------------------------------------ mapa
// salas: x, ancho, piso (y0..y1), puente (b0..b1), y de paso dentro y fuera
const sala = (x, w, lado, extra) => Object.assign({ x, w, top: lado === "a" },
  lado === "a" ? { y0: 48, y1: 64, b0: 60, b1: 92, mid: 62, dentro: 58, muro: 40, agua: 64 } : { y0: 164, y1: 181, b0: 140, b1: 168, mid: 166, dentro: 172, muro: 160, agua: 144 }, extra);
const SALAS = [sala(660, 48, "a"), sala(650, 64, "b"), sala(892, 48, "a"), sala(886, 64, "b"),
  sala(768, 64, "a", { y0: -24, y1: 8, b0: 4, mid: -4, dentro: -8, muro: -32 })];   // la guarida de Goo, lejos del camino
const puente = s => s.x + Math.floor(s.w / 2) - 13;
function transitable(x, y) {
  if (x >= 8 && x <= MAPW - 8 && y >= 88 && y <= 143) return true;
  for (const s of SALAS) {
    const b = puente(s);
    if (x >= b + 3 && x <= b + 23 && (s.top ? y >= s.b0 && y < 92 : y > 140 && y <= s.b1)) return true;
    if (x >= s.x + 5 && x <= s.x + s.w - 5 && y >= s.y0 && y <= s.y1) return true;
  }
  return false;
}
const salaDe = (x, y) => (y < 86 ? SALAS.find(s => s.top && x > s.x - 6 && x < s.x + s.w + 6)
  : y > 145 ? SALAS.find(s => !s.top && x > s.x - 6 && x < s.x + s.w + 6) : null) || null;

// lo que pasa en la partida se anota aqui; la pantalla lo convierte en sonidos y efectos
function emit(ev) { J.ev.push(ev); }
// ------------------------------------------------------------ objetos (ic = columna, fila en items.png)
const OBJETOS = {
  pocion:   { n: "Pocion", ic: [0, 23], precio: 90, uso: true, d: "Cura 260 en 5 s" },
  portal:   { n: "Portal", ic: [0, 19], precio: 60, uso: true, d: "Vuelves a tu base" },
  espada:   { n: "Espada", ic: [0, 6], precio: 300, st: { dmg: 12 }, d: "+12 ataque" },
  escudo:   { n: "Escudo", ic: [3, 7], precio: 300, st: { vida: 180 }, d: "+180 vida" },
  botas:    { n: "Botas", ic: [2, 16], precio: 350, st: { vel: 10 }, d: "+10 velocidad" },
  anillo:   { n: "Anillo", ic: [0, 14], precio: 250, st: { regenMana: 4 }, d: "+4 mana por s" },
  malla:    { n: "Malla", ic: [2, 11], precio: 400, st: { armadura: 5 }, d: "+5 armadura" },
  runa:     { n: "Piedra", ic: [0, 21], precio: 300, st: { mana: 120 }, d: "+120 mana" },
  varita:   { n: "Varita", ic: [0, 13], precio: 400, st: { poder: .2 }, d: "+20% habilidad" },
  espadaR:  { n: "Espada runica", ic: [11, 7], de: ["espada", "runa"], receta: 300, st: { dmg: 36, mana: 120 }, d: "+36 ataque +120 mana" },
  veloces:  { n: "Botas veloces", ic: [3, 16], de: ["botas", "anillo"], receta: 200, st: { vel: 22, regenMana: 6 }, d: "+22 veloc. +6 mana/s" },
  coraza:   { n: "Coraza", ic: [5, 11], de: ["malla", "escudo"], receta: 350, st: { vida: 420, armadura: 9 }, d: "+420 vida +9 armad." },
  vampiro:  { n: "Colmillo", ic: [0, 9], de: ["espada", "anillo"], receta: 350, st: { dmg: 22, robo: .25 }, d: "+22 ataque, roba vida" },
  baculo:   { n: "Baculo", ic: [2, 13], de: ["varita", "runa"], receta: 400, st: { poder: .45, mana: 220 }, d: "+45% habil. +220 mana" },
};
const BASICOS = ["pocion", "portal", "espada", "escudo", "botas", "anillo", "malla", "runa", "varita"];
const MEJORAS = ["espadaR", "veloces", "coraza", "vampiro", "baculo"];
const precioTotal = id => OBJETOS[id].de ? OBJETOS[id].receta + OBJETOS[id].de.reduce((a, c) => a + precioTotal(c), 0) : OBJETOS[id].precio;
// cuanto falta pagar y que huecos se consumen
function cotizar(h, id) {
  const usados = [];
  const costo = k => {
    const o = OBJETOS[k];
    if (!o.de) return o.precio;
    let s = o.receta;
    for (const c of o.de) {
      const i = h.inv.findIndex((x, j) => x && x.id === c && !usados.includes(j));
      if (i >= 0) usados.push(i); else s += costo(c);
    }
    return s;
  };
  return { precio: costo(id), usados };
}
function puedeGuardar(h, id, usados) {
  return h.inv.some((x, i) => !x || usados.includes(i) || (OBJETOS[id].uso && x.id === id));
}
function comprar(h, id) {
  const { precio, usados } = cotizar(h, id);
  if (h.oro < precio || !puedeGuardar(h, id, usados)) return false;
  h.oro -= precio;
  for (const i of usados) h.inv[i] = null;
  const igual = OBJETOS[id].uso && h.inv.find(x => x && x.id === id);
  if (igual) igual.n++;
  else h.inv[h.inv.findIndex(x => !x)] = { id, n: 1 };
  if (h.meta === id) h.meta = null;
  recalcular(h);
  emit({ e: "sfx", n: "gold", para: h.id });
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
// siguiente pieza que toca comprar para la meta
function siguientePieza(h) {
  if (!h.meta) return null;
  const o = OBJETOS[h.meta];
  if (!o.de) return h.meta;
  const tengo = h.inv.filter(Boolean).map(x => x.id);
  for (const c of o.de) { const i = tengo.indexOf(c); if (i < 0) return c; tengo.splice(i, 1); }
  return h.meta;
}
function usar(h, i) {
  const x = h.inv[i];
  if (!x || !vivo(h) || h.stun > 0 || !OBJETOS[x.id].uso) return false;
  if (x.id === "pocion") {
    if (h.hp >= h.max || h.cura > 0) return false;
    h.cura = 5;
    emit({ e: "sfx", n: "drink", para: h.id });
  } else {
    if (h.portal > 0) return false;
    h.portal = 2.5; h.orden = {};
    avisar("Canalizando portal, no te muevas", h);
  }
  if (--x.n <= 0) h.inv[i] = null;
  return true;
}

// ------------------------------------------------------------ niveles
const NIVEL_DEFINITIVA = [6, 10, 14], NIVEL_MAX = 15;
const habs = h => CLASES[h.cls].hab;
function puedeAprender(h, i) {
  const n = h.niv[i];
  if (h.puntos <= 0 || n >= habs(h)[i].cd.length) return false;
  return h.lv >= (i === 3 ? NIVEL_DEFINITIVA[n] : n * 2 + 1);
}
function aprender(h, i) {
  if (!puedeAprender(h, i)) return false;
  h.niv[i]++; h.puntos--;
  emit({ e: "sfx", n: "badge", para: h.id });
  return true;
}

// ------------------------------------------------------------ unidades
let J; // estado de la partida
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function unidad(o) {
  const u = Object.assign({ id: J.sig++, hp: 100, max: 100, dmg: 10, rango: 16, cad: 1, vel: 0, cd: 0, stun: 0, raiz: 0, tFreno: 0, freno: 0, tPrisa: 0, prisa: 0,
    tGuardia: 0, guardia: 0, tInv: 0, ven: null, r: 6, dir: 1, armadura: 0, golpe: 0, escudo: 0, tEscudo: 0, pasos: 0, tAtq: 0, pend: null, quieto: 1 }, o);
  if (!o.max) u.max = u.hp;
  J.u.push(u);
  return u;
}
function recalcular(h) {
  const c = CLASES[h.cls], s = { vida: 0, mana: 0, dmg: 0, vel: 0, regenMana: 0, armadura: 0, poder: 0, robo: 0 };
  for (const x of h.inv) if (x && OBJETOS[x.id].st) for (const [k, v] of Object.entries(OBJETOS[x.id].st)) s[k] += v;
  const max = c.hp + c.sube[0] * (h.lv - 1) + s.vida, maxM = c.mana + c.sube[2] * (h.lv - 1) + s.mana;
  h.hp = Math.max(1, h.hp + Math.max(0, max - h.max)); h.mana += Math.max(0, maxM - h.maxMana);
  h.max = max; h.maxMana = maxM; h.hp = Math.min(h.hp, max); h.mana = Math.min(h.mana, maxM);
  h.dmg = c.dmg + c.sube[1] * (h.lv - 1) + s.dmg;
  h.vel = c.vel + s.vel;
  h.armadura = s.armadura + h.lv * .25; h.poder = s.poder; h.robo = s.robo; h.regenMana = s.regenMana;
}
const lado = (team, x) => (team ? MAPW - x : x);
const casa = h => ({ x: lado(h.team, 100), y: 96 + (h.idx % 5) * 9 });
function nuevoHeroe(p, idx) {
  const c = CLASES[p.cls];
  const h = unidad({ tipo: "heroe", team: p.team, cls: p.cls, idx, nombre: p.nombre, bot: !!p.bot, x: 0, y: 0, hp: c.hp, max: c.hp, mana: c.mana, maxMana: c.mana, rango: c.rango, cad: c.cad,
    lv: 1, xp: 0, puntos: 1, niv: [0, 0, 0, 0], hab: [0, 0, 0, 0], oro: 600, inv: [null, null, null, null, null, null], meta: null, compra: 0,
    muerto: 0, kills: 0, muertes: 0, last: 0, negados: 0, racha: 0, corazon: false, agresor: 0, cura: 0, portal: 0, habla: "", tHabla: 0, dir: p.team ? -1 : 1,
    mando: { x: 0, y: 0, atk: false }, orden: {}, fijo: 0, rinde: false });
  Object.assign(h, casa(h));
  recalcular(h);
  return h;
}

// ------------------------------------------------------------ campamentos (reaparecen cada minuto si estan vacios)
const TIPOS_NEUTRAL = {
  slime: { spr: "slime", fw: 14, fh: 12, hp: 250, dmg: 13, rango: 16, r: 7 },
  crab:  { spr: "crab", fw: 16, fh: 16, hp: 280, dmg: 16, rango: 16, r: 7 },
  goo:   { spr: "goo", fw: 20, fh: 14, hp: 2000, dmg: 46, rango: 26, r: 12, jefe: true },
};
const zonaCampamento = c => ({ x0: c.s.x - 3, x1: c.s.x + c.s.w + 3, y0: c.s.muro, y1: c.s.top ? c.s.y1 + 3 : 183 });
function campamentoLibre(c) {
  const z = zonaCampamento(c);
  return !J.u.some(u => vivo(u) && u.x >= z.x0 && u.x <= z.x1 && u.y >= z.y0 && u.y <= z.y1);
}
function poblar(c) {
  if (!campamentoLibre(c) || J.u.filter(u => u.camp === c && u.hp > 0).length >= 6) return false;
  const t = TIPOS_NEUTRAL[c.tipo], cuantos = t.jefe ? 1 : 2;
  for (let i = 0; i < cuantos; i++) {
    const x = c.s.x + c.s.w / 2 + (cuantos === 1 ? 0 : i ? 14 : -12), y = t.jefe ? -10 : c.s.top ? 59 + i * 3 : 173 + i * 4;
    unidad(Object.assign({ tipo: "neutral", team: 2, x, y, hx: x, hy: y, cad: 1.2, vel: 34, odio: null, camp: c, vuelve: false, nace: .5 }, t));
  }
  return true;
}

// ------------------------------------------------------------ partida nueva: dos torres, dos cuarteles y el cristal por bando
function nuevaPartida(jugadores) {
  J = { u: [], balas: [], zonas: [], ev: [], sig: 1, t: 0, oleada: 0, prox: 6, minuto: 30, proxGoo: 120, fin: null, ganador: -1 };
  const aguante = .75 + .25 * Math.max(1, Math.ceil(jugadores.length / 2));   // mas jugadores, defensas mas duras
  J.est = [0, 1].map(team => {
    const e = (tipo, x, y, hp, extra) => unidad(Object.assign({ tipo, team, x: lado(team, x), y, hp: hp * aguante, r: 10 }, extra));
    return {
      base: e("base", 70, 122, 2800, { r: 14 }),
      cuartel: [e("cuartel", 190, 100, 1200, { clase: 0 }), e("cuartel", 190, 138, 1100, { clase: 1 })],
      t2: e("torre", 330, 122, 2200, { tier: 2, dmg: 85, rango: 84, cad: 1.1, r: 8 }),
      t1: e("torre", 565, 122, 1800, { tier: 1, dmg: 68, rango: 84, cad: 1.1, r: 8 }),
    };
  });
  J.heroes = jugadores.map(nuevoHeroe);
  J.camps = SALAS.slice(0, 4).map((s, i) => ({ s, tipo: i % 2 ? "crab" : "slime" }));
  J.goo = { s: SALAS[4], tipo: "goo" };
  avisar("Aprende una habilidad con el boton +");
}
// para: un heroe, o nada para todos
function avisar(s, para) { emit({ e: "msg", s, para: para ? para.id : 0 }); }
function chispas(x, y, c, n = 5, f = 40) { emit({ e: "ch", x, y, c, n, f }); }

const vivo = u => u && u.hp > 0 && !(u.tipo === "heroe" && u.muerto > 0);
function protegido(u) {
  const e = J.est[u.team];
  if (!e) return false;
  if (u.tipo === "torre") return u.tier === 2 && e.t1.hp > 0;
  if (u.tipo === "cuartel") return e.t2.hp > 0;
  if (u.tipo === "base") return e.t2.hp > 0 || e.cuartel.every(c => c.hp > 0);
  return false;
}
const estructura = u => u.tipo === "torre" || u.tipo === "base" || u.tipo === "cuartel";
const atacable = u => vivo(u) && !protegido(u);
const enemigos = (a, b) => a.team !== b.team;
const oculto = (o, team) => o.tInv > 0 && o.team !== team;
function cercano(u, radio, filtro) {
  let mejor = null, md = radio;
  for (const o of J.u) {
    if (o === u || !enemigos(u, o) || !atacable(o) || oculto(o, u.team) || (filtro && !filtro(o))) continue;
    const d = dist(u, o) - o.r;
    if (d < md) { md = d; mejor = o; }
  }
  return mejor;
}
const enAlcance = (u, o) => dist(u, o) - o.r <= u.rango;
const negable = (h, o) => o.tipo === "creep" && o.team === h.team && vivo(o) && o.hp < o.max * .5;
const RADIO_VISTA = { heroe: 110, creep: 66, torre: 110, base: 120, cuartel: 80 };
const veEquipo = (team, u) => u.team === team || estructura(u) || (!oculto(u, team) && J.u.some(v => v.team === team && vivo(v) && Math.hypot(u.x - v.x, u.y - v.y) < RADIO_VISTA[v.tipo]));

function herir(o, dmg, de) {
  if (!atacable(o)) return 0;
  if (de && de.tipo === "creep" && estructura(o)) dmg *= 1.3 + Math.max(0, J.t - 600) / 100;
  // las defensas aguantan mucho al principio y poco al final, para que la partida dure de 10 a 20 minutos
  if (estructura(o)) dmg *= J.t < 360 ? .35 : J.t < 600 ? .7 : 1 + (J.t - 600) / 90;
  if (o.armadura) dmg *= 100 / (100 + o.armadura * 6);
  if (o.tGuardia > 0) dmg *= 1 - o.guardia;
  if (o.escudo > 0) { const q = Math.min(o.escudo, dmg); o.escudo -= q; dmg -= q; }
  o.hp -= dmg;
  o.golpe = .14;
  if (o.tipo === "neutral" && de) for (const n of J.u) if (n.camp === o.camp && n.tipo === "neutral" && (n === o || !n.odio)) { n.odio = de; n.vuelve = false; }
  if (o.tipo === "heroe") {
    if (de && de.tipo === "heroe") { de.agresor = 2.5; o.ultimoHeroe = de; o.tUltimo = J.t; }
    if (o.portal > 0 && de && de.tipo === "heroe") { o.portal = 0; avisar("Te cortaron el portal", o); }
  }
  if (o.tipo === "base" && J.t - (o.alerta || -9) > 8) { o.alerta = J.t; for (const h of J.heroes) if (h.team === o.team) avisar("Atacan tu cristal", h); }
  if (de && (de.tipo === "heroe" || o.tipo === "heroe") && dmg >= 1) emit({ e: "num", x: o.x, y: o.y, v: Math.round(dmg), de: de.id, a: o.id });
  if (o.hp <= 0) morir(o, de);
  return dmg;
}
const xpPara = lv => 50 + lv * 36;
function darXp(h, n) {
  if (h.lv >= NIVEL_MAX) return;
  h.xp += n;
  while (h.lv < NIVEL_MAX && h.xp >= xpPara(h.lv)) {
    h.xp -= xpPara(h.lv); h.lv++; h.puntos++;
    recalcular(h);
    emit({ e: "nivel", id: h.id });
    emit({ e: "sfx", n: "levelup", para: h.id });
    avisar("Nivel " + h.lv + ": elige una habilidad", h);
  }
}
// la experiencia se reparte entre los heroes cercanos
function repartirXp(team, donde, n, radio = 120) {
  const cerca = J.heroes.filter(h => h.team === team && vivo(h) && dist(h, donde) < radio);
  for (const h of cerca) darXp(h, n / Math.sqrt(cerca.length));
}
function pagar(h, n, donde) { h.oro += n; if (donde) emit({ e: "txt", x: donde.x, y: donde.y, s: "+" + n, c: GOLD, para: h.id }); }
function caer(o) { emit({ e: "cuerpo", c: { tipo: o.tipo, spr: o.spr, cls: o.cls, team: o.team, x: o.x, y: o.y, dir: o.dir, fw: o.fw, fh: o.fh, jefe: o.jefe, grande: o.grande } }); }
function morir(o, de) {
  o.hp = 0; o.pend = null;
  if (o.tipo === "heroe") {
    o.muertes++; o.ven = null;
    // si lo remata una torre o una tropa, cuenta para el heroe que lo golpeo hace poco
    const autor = de && de.tipo === "heroe" ? de : o.ultimoHeroe && J.t - o.tUltimo < 8 ? o.ultimoHeroe : null;
    if (autor) {
      const botin = 200 + 60 * o.racha;
      autor.kills++; autor.racha++; pagar(autor, botin, o);
      avisar(autor.nombre + " mato a " + o.nombre);
    } else avisar(o.nombre + " ha caido");
    repartirXp(1 - o.team, o, 100 + 25 * o.lv, 160);
    o.racha = 0;
    o.oro = Math.max(0, o.oro - 50);
    emit({ e: "sfx", n: "death", x: o.x });
    chispas(o.x, o.y - 8, "#c02020", 14, 60);
    if (o.corazon) { o.corazon = false; o.hp = o.max * .7; avisar("El Corazon de Goo lo revive"); return; }
    caer(o);
    o.muerto = 5 + o.lv * 1.3; o.cura = o.portal = o.escudo = o.tInv = 0; o.orden = {};
    return;
  }
  if (o.tipo === "creep") {
    const negado = de && de.team === o.team;
    repartirXp(1 - o.team, o, (o.grande ? 60 : 30) * (negado ? .5 : 1));
    if (negado) { if (de.tipo === "heroe") { de.negados++; emit({ e: "txt", x: o.x, y: o.y, s: "Negado", c: "#c0ffc0", para: 0 }); } }
    else if (de && de.tipo === "heroe") { de.last++; pagar(de, o.grande ? 70 : 40, o); emit({ e: "moneda", x: o.x, y: o.y }); }
    caer(o);
  } else if (o.tipo === "neutral") {
    o.odio = null;
    if (de && de.tipo === "heroe") {
      repartirXp(de.team, o, o.jefe ? 320 : 38); de.last++; pagar(de, o.jefe ? 260 : 34, o);
      if (o.jefe) { de.corazon = true; emit({ e: "sfx", n: "badge" }); avisar(de.nombre + " tiene el Corazon de Goo"); }
    } else repartirXp(0, o, 18), repartirXp(1, o, 18);
    if (o.jefe) J.proxGoo = J.t + 180;
    caer(o);
  } else if (estructura(o)) {
    emit({ e: "sfx", n: "rocks" }); emit({ e: "temblor", v: .5 }); chispas(o.x, o.y - 14, "#9a9c92", 24, 80);
    for (const h of J.heroes) if (h.team !== o.team) pagar(h, o.tipo === "torre" ? 150 : 100);
    if (o.tipo === "base") terminar(1 - o.team);
    else avisar((o.tipo === "torre" ? "Cayo una torre " : "Cayo un cuartel ") + EQUIPOS[o.team]);
  }
}
function terminar(ganador) {
  if (J.fin) return;
  J.fin = true; J.ganador = ganador;
  emit({ e: "fin", ganador });
}

// ------------------------------------------------------------ movimiento y ataque
const velocidad = u => u.vel * (u.tFreno > 0 ? 1 - u.freno : 1) * (u.tPrisa > 0 ? 1 + u.prisa * .5 : 1) * (u.tInv > 0 ? 1.25 : 1);
function caminar(u, dx, dy, dt) {
  const d = Math.hypot(dx, dy);
  if (d < .5 || u.raiz > 0) return;
  const paso = Math.min(d, velocidad(u) * dt), nx = u.x + dx / d * paso, ny = u.y + dy / d * paso;
  if (transitable(nx, ny)) { u.x = nx; u.y = ny; }
  else if (transitable(nx, u.y)) u.x = nx;
  else if (transitable(u.x, ny)) u.y = ny;
  else return;
  if (Math.abs(dx) > 1) u.dir = dx > 0 ? 1 : -1;
  u.pasos += paso;
  u.quieto = 0;
  if (u.pend) { u.pend = null; u.tAtq = 0; }   // moverse cancela el golpe
}
// camina hacia un punto pasando por el puente si esta en otra zona
function irA(u, x, y, dt) {
  const za = salaDe(u.x, u.y), zb = salaDe(x, y);
  if (za !== zb) {
    const s = za || zb, bx = puente(s) + 13;
    if (za) { if (Math.abs(u.x - bx) > 6) { x = bx; y = s.mid; } else { x = bx; y = s.top ? 100 : 130; } }
    else if (Math.abs(u.x - bx) > 6) { x = bx; y = s.top ? 94 : 137; } else { x = bx; y = s.dentro; }
  }
  caminar(u, x - u.x, y - u.y, dt);
}
function pegar(u, o) {
  u.quieto = 1;
  if (u.cd > 0 || u.pend) return;
  u.cd = u.cad / (u.tPrisa > 0 ? 1 + u.prisa : 1);
  u.dir = o.x >= u.x ? 1 : -1;
  u.pend = { o, t: u.tipo === "torre" ? 0 : Math.min(.2, u.cd * .4) };   // el dano llega a mitad de la animacion
  u.tAtq = .36; u.tInv = 0;
  if (u.tipo === "heroe" && o.tipo === "heroe") for (const c of J.u)     // las tropas enemigas te persiguen
    if (c.tipo === "creep" && c.team === o.team && vivo(c) && dist(c, u) < 60) { c.fijo = u; c.tFijo = 2; }
}
function disparar(de, o, dmg, color, extra) { J.balas.push(Object.assign({ x: de.x, y: de.y - (de.tipo === "torre" ? 26 : 8), o, dmg, de, c: color, v: 190 }, extra)); }
function golpear(u, o, dmg) {
  const hecho = herir(o, dmg, u);
  if (u.robo && !estructura(o)) u.hp = Math.min(u.max, u.hp + hecho * u.robo);
}
function impacto(u) {
  const o = u.pend.o;
  u.pend = null;
  if (!atacable(o)) return;
  const bala = u.tipo === "torre" ? (u.team ? "#ff7060" : "#80d0ff") : u.tipo === "heroe" ? CLASES[u.cls].bala : u.bala;
  if (bala) { disparar(u, o, u.dmg * (.93 + Math.random() * .14), bala); return; }
  if (dist(u, o) - o.r > u.rango + 14) return;
  golpear(u, o, u.dmg * (.93 + Math.random() * .14));
  emit({ e: "tajo", x: o.x, y: o.y - 8, dir: u.dir, c: u.team === 2 ? "#ffd070" : "#fff" });
  chispas(o.x, o.y - 8, estructura(o) ? "#c8c8b8" : "#d04038", u.tipo === "heroe" ? 6 : 3);
  emit({ e: "sfx", n: "hit_slash", x: o.x, para: u.tipo === "heroe" ? u.id : o.id });
}

// ------------------------------------------------------------ habilidades
const sinEdificios = e => !estructura(e);
function area(h, x, y, radio, dmg, extra = {}) {
  for (const o of J.u) if (enemigos(h, o) && !estructura(o) && atacable(o) && Math.hypot(o.x - x, o.y - y) - o.r < radio) {
    if (extra.aturde) o.stun = Math.max(o.stun, extra.aturde);
    if (extra.enraiza) o.raiz = extra.enraiza;
    if (extra.frena) { o.freno = extra.frena; o.tFreno = 2.5; }
    herir(o, dmg, h);
    chispas(o.x, o.y - 8, extra.color || "#ffd070", 5);
  }
}
// el blanco fijado manda; si no, el heroe enemigo mas cercano y despues cualquiera
function blanco(h, rango) {
  const f = J.u.find(u => u.id === h.fijo);
  if (f && enemigos(h, f) && atacable(f) && !estructura(f) && veEquipo(h.team, f) && dist(h, f) - f.r <= rango) return f;
  return cercano(h, rango, e => e.tipo === "heroe") || cercano(h, rango, sinEdificios);
}
function aliadoHerido(h, rango) {
  let m = null;
  for (const a of J.heroes) if (a.team === h.team && vivo(a) && dist(h, a) <= rango && a.hp < a.max && (!m || a.hp / a.max < m.hp / m.max)) m = a;
  return m;
}
function moverRecto(h, dx, dy, pasos, cada) {
  const d = Math.hypot(dx, dy) || 1;
  for (let k = 0; k < pasos; k++) {
    const nx = h.x + dx / d * 5, ny = h.y + dy / d * 5;
    if (!transitable(nx, ny)) break;
    emit({ e: "estela", x: h.x, y: h.y, cls: h.cls, team: h.team, dir: h.dir, k });
    h.x = nx; h.y = ny;
    if (cada && cada() === false) break;
  }
}
function lanzar(h, i) {
  const s = habs(h)[i], n = h.niv[i] - 1;
  if (n < 0 || !vivo(h) || h.stun > 0 || h.hab[i] > 0 || h.mana < s.m[n]) return false;
  const magia = 1 + h.poder, v = s.v[n];
  let o = null;
  if (["proyectil", "zona", "lluvia", "condena", "punalada", "ejecutar", "rafaga"].includes(s.t)) {
    o = blanco(h, s.r);
    if (!o) { avisar("No hay enemigo al alcance", h); return false; }
    h.dir = o.x >= h.x ? 1 : -1;
  }
  let aliado = null;
  if (s.t === "curar") {
    aliado = aliadoHerido(h, s.r);
    if (!aliado || aliado.hp > aliado.max * .9) { o = blanco(h, s.r); if (!o && !aliado) { avisar("Nadie a quien curar", h); return false; } if (o) aliado = null; }
  }
  h.mana -= s.m[n]; h.hab[i] = s.cd[n]; h.portal = 0; h.pend = null; h.tAtq = .36;
  if (s.t !== "invis" && s.t !== "salto") h.tInv = 0;
  if (s.t === "dash") {
    const t = blanco(h, 90);
    let dx = h.mando.x, dy = h.mando.y;
    if (t) { dx = t.x - h.x; dy = t.y - h.y; }
    if (!dx && !dy) dx = h.dir;
    h.dir = dx >= 0 ? 1 : -1;
    const dados = new Set();
    moverRecto(h, dx, dy, 15, () => {
      for (const e of J.u) if (enemigos(h, e) && !estructura(e) && atacable(e) && !dados.has(e) && dist(h, e) - e.r < 14) { dados.add(e); herir(e, v * magia, h); chispas(e.x, e.y - 8, "#ffd070", 6); }
      return !(t && dist(h, t) < 14);
    });
    emit({ e: "sfx", n: "hit_strong", x: h.x });
  } else if (s.t === "salto") {
    let dx = h.mando.x, dy = h.mando.y;
    if (!dx && !dy) { const m = h.orden.mover; if (m) { dx = m.x - h.x; dy = m.y - h.y; } else dx = h.dir; }
    chispas(h.x, h.y - 8, "#c080ff", 14);
    moverRecto(h, dx, dy, Math.round(v / 5));
    chispas(h.x, h.y - 8, "#c080ff", 14); h.orden = {};
  } else if (s.t === "escudo") {
    h.escudo = v; h.tEscudo = 4; emit({ e: "sfx", n: "badge", x: h.x });
  } else if (s.t === "giro") {
    area(h, h.x, h.y, 36, v * magia); emit({ e: "giro", id: h.id }); emit({ e: "sfx", n: "hit_stab", x: h.x });
  } else if (s.t === "furia") {
    area(h, h.x, h.y, 62, v * magia, { aturde: 1.4 + .3 * n }); emit({ e: "onda", x: h.x, y: h.y, r: 62, c: "#ff7a30" }); emit({ e: "temblor", v: .35 });
    chispas(h.x, h.y, "#ff9030", 30, 90); emit({ e: "sfx", n: "blast", x: h.x });
  } else if (s.t === "proyectil") {
    disparar(h, o, v * magia, s.color, { v: 220, veneno: s.veneno && s.veneno[n] * magia, gordo: true }); emit({ e: "sfx", n: "hit_stab", x: h.x });
  } else if (s.t === "zona" || s.t === "lluvia") {
    const lluvia = s.t === "lluvia";
    J.zonas.push({ id: J.sig++, x: o.x, y: o.y, r: s.radio, c: s.color, de: h, dmg: v * magia, t: s.demora || (lluvia ? .2 : .35), veces: lluvia ? 6 : 1, lluvia,
      aturde: s.aturde, enraiza: s.enraiza && s.enraiza[n], frena: s.frena && s.frena[n] });
  } else if (s.t === "invis") {
    h.tInv = v; h.orden = {}; chispas(h.x, h.y - 8, "#909090", 18);
  } else if (s.t === "celeridad") {
    h.prisa = v; h.tPrisa = 4; emit({ e: "sfx", n: "badge", x: h.x });
  } else if (s.t === "guardia") {
    h.guardia = v; h.tGuardia = 2.5; emit({ e: "sfx", n: "badge", x: h.x });
  } else if (s.t === "punalada") {
    chispas(h.x, h.y - 8, "#606070", 12);
    const nx = o.x - o.dir * 14;
    if (transitable(nx, o.y)) { h.x = nx; h.y = o.y; } else { h.x = o.x; h.y = o.y; }
    h.dir = o.x >= h.x ? 1 : -1;
    golpear(h, o, v * magia + h.dmg * .5); chispas(o.x, o.y - 8, "#d04038", 10); emit({ e: "sfx", n: "hit_strong", x: h.x }); h.fijo = o.id;
  } else if (s.t === "ejecutar") {
    herir(o, v * magia + (o.max - o.hp) * .25, h); emit({ e: "tajo", x: o.x, y: o.y - 8, dir: h.dir, c: "#ff4040" }); chispas(o.x, o.y - 8, "#c02020", 24, 80); emit({ e: "temblor", v: .25 }); emit({ e: "sfx", n: "hit_strong", x: h.x });
  } else if (s.t === "rafaga") {
    for (let k = 0; k < 5; k++) J.zonas.push({ id: J.sig++, x: o.x, y: o.y, r: 0, de: h, sobre: o, dmg: v * magia, t: .05 + k * .16, veces: 1 });
  } else if (s.t === "curar") {
    if (aliado) { aliado.hp = Math.min(aliado.max, aliado.hp + v * magia); emit({ e: "cura", id: aliado.id }); emit({ e: "txt", x: aliado.x, y: aliado.y, s: "+" + Math.round(v * magia), c: "#70ff80", para: 0 }); }
    else disparar(h, o, v * magia * .8, "#fff0a0", { v: 240, gordo: true });
    emit({ e: "sfx", n: "drink", x: h.x });
  } else if (s.t === "bendicion") {
    for (const a of J.heroes) if (a.team === h.team && vivo(a) && dist(h, a) < s.radio) { a.escudo = v * magia; a.tEscudo = 5; emit({ e: "cura", id: a.id }); }
    emit({ e: "onda", x: h.x, y: h.y, r: s.radio, c: "#fff0a0" }); emit({ e: "sfx", n: "badge", x: h.x });
  } else if (s.t === "condena") {
    o.stun = Math.max(o.stun, s.aturde[n]); herir(o, v * magia, h); emit({ e: "onda", x: o.x, y: o.y, r: 16, c: "#fff0a0" }); emit({ e: "sfx", n: "hit_strong", x: h.x });
  } else if (s.t === "milagro") {
    for (const a of J.heroes) if (a.team === h.team && vivo(a)) { a.hp = Math.min(a.max, a.hp + v * magia); emit({ e: "cura", id: a.id }); }
    area(h, h.x, h.y, s.radio, v * magia * .5);
    emit({ e: "onda", x: h.x, y: h.y, r: s.radio, c: "#fff0a0" }); avisar(h.nombre + " hizo un Milagro"); emit({ e: "sfx", n: "levelup" });
  }
  return true;
}

// ------------------------------------------------------------ control de un jugador
// el boton de ataque prefiere: remate, negar, heroe, el mas debil
function objetivoBoton(h) {
  const radio = Math.max(90, h.rango + 25);
  const cerca = J.u.filter(o => o !== h && atacable(o) && dist(h, o) - o.r < radio && veEquipo(h.team, o));
  const malos = cerca.filter(o => enemigos(h, o) && (o.tipo !== "neutral" || dist(h, o) < 70 || o.odio)).sort((a, b) => a.hp - b.hp);
  return malos.find(o => o.tipo === "creep" && o.hp <= h.dmg)
    || cerca.find(o => negable(h, o) && o.hp <= h.dmg)
    || malos.find(o => o.tipo === "heroe") || malos[0] || null;
}
// cambiar de blanco: heroes primero y despues por cercania
function fijarSiguiente(h) {
  const l = J.u.filter(o => enemigos(h, o) && atacable(o) && dist(h, o) < 150 && veEquipo(h.team, o))
    .sort((a, b) => (b.tipo === "heroe") - (a.tipo === "heroe") || dist(h, a) - dist(h, b));
  if (!l.length) { h.fijo = 0; avisar("No hay a quien fijar", h); return; }
  h.fijo = l[(l.findIndex(o => o.id === h.fijo) + 1) % l.length].id;
}
const validoAtacar = (h, o) => o && atacable(o) && (enemigos(h, o) || negable(h, o)) && !oculto(o, h.team);
function humano(h, dt) {
  const { x, y, atk } = h.mando, ord = h.orden;
  if (x || y) { h.portal = 0; ord.mover = ord.atacar = null; caminar(h, x * 10, y * 10, dt); if (!atk) return; }
  if (h.portal > 0) return;
  if (ord.atacar && !validoAtacar(h, ord.atacar)) ord.atacar = null;
  if (ord.mover) {
    irA(h, ord.mover.x, ord.mover.y, dt);
    if (dist(h, ord.mover) < 2) ord.mover = null;
    return;
  }
  let o = ord.atacar;
  if (!o && atk) { const f = J.u.find(u => u.id === h.fijo); o = f && validoAtacar(h, f) && veEquipo(h.team, f) && dist(h, f) < 170 ? f : objetivoBoton(h); }
  if (!o && h.tInv <= 0) o = cercano(h, h.rango, e => e.tipo !== "neutral" || e.odio);
  if (!o) return;
  if (enAlcance(h, o)) pegar(h, o);
  else if (!x && !y) irA(h, o.x, o.y, dt);
}
// todo lo que un jugador puede pedir, venga de aqui o de la red
function ejecutar(h, c, a) {
  if (!h || J.fin) return;
  if (c === "mando") { h.mando = { x: Math.max(-1, Math.min(1, +a[0] || 0)), y: Math.max(-1, Math.min(1, +a[1] || 0)), atk: !!a[2] }; if (h.mando.atk) h.orden.mover = null; }
  else if (c === "mover") { h.orden = { mover: { x: +a[0] || 0, y: +a[1] || 0 } }; h.portal = 0; }
  else if (c === "atacar") { const o = J.u.find(u => u.id === a); if (o) { h.orden = { atacar: o }; if (enemigos(h, o)) h.fijo = o.id; h.portal = 0; } }
  else if (c === "lanzar") lanzar(h, a);
  else if (c === "aprender") aprender(h, a);
  else if (c === "comprar") { if (OBJETOS[a] && !comprar(h, a)) avisar(h.oro < cotizar(h, a).precio ? "Todavia no te alcanza" : "No tienes espacio", h); }
  else if (c === "vender") vender(h, a);
  else if (c === "usar") usar(h, a);
  else if (c === "meta") { if (OBJETOS[a]) h.meta = a; }
  else if (c === "fijar") fijarSiguiente(h);
  else if (c === "habla") { h.habla = String(a).slice(0, 24); h.tHabla = 3; }
  else if (c === "rendir") {
    h.rinde = true;
    const humanos = J.heroes.filter(p => p.team === h.team && !p.bot), si = humanos.filter(p => p.rinde).length;
    if (si > humanos.length / 2) terminar(1 - h.team);
    else for (const p of J.heroes) if (p.team === h.team) avisar(h.nombre + " quiere rendirse (" + si + "/" + humanos.length + ")", p);
  }
}

// ------------------------------------------------------------ bots
function botMejora(h) {
  for (const i of [3, 0, 2, 1]) if (aprender(h, i)) break;
  const lista = CLASES[h.cls].compras, id = lista[h.compra];
  if (id && comprar(h, id)) h.compra++;
}
function botHabilidades(h, o, huye) {
  const rival = cercano(h, 110, e => e.tipo === "heroe");
  habs(h).forEach((s, i) => {
    const n = h.niv[i] - 1;
    if (n < 0 || h.hab[i] > 0 || h.mana < s.m[n]) return;
    const sobra = h.mana > h.maxMana * .6;
    if (s.t === "curar") { if (J.heroes.some(a => a.team === h.team && vivo(a) && dist(h, a) < s.r && a.hp < a.max * .65)) lanzar(h, i); else if (rival) lanzar(h, i); }
    else if (s.t === "milagro") { if (J.heroes.some(a => a.team === h.team && vivo(a) && a.hp < a.max * .35)) lanzar(h, i); }
    else if (s.t === "bendicion" || s.t === "escudo" || s.t === "guardia") { if (rival && h.hp < h.max * .75) lanzar(h, i); }
    else if (s.t === "invis") { if (huye && rival) lanzar(h, i); }
    else if (s.t === "salto") { if (huye && rival) { h.mando = { x: h.team ? 1 : -1, y: 0, atk: false }; lanzar(h, i); h.mando = { x: 0, y: 0, atk: false }; } }
    else if (huye) return;
    else if (s.t === "celeridad") { if (rival && dist(h, rival) < h.rango + 30) lanzar(h, i); }
    else if (s.t === "giro" || s.t === "furia") { const r = s.t === "giro" ? 34 : 55; if ((rival && dist(h, rival) < r) || (s.t === "giro" && sobra && J.u.filter(e => e.tipo === "creep" && e.team !== h.team && vivo(e) && dist(h, e) < r).length >= 3)) lanzar(h, i); }
    else if (s.t === "dash") { if (rival && dist(h, rival) > 22 && dist(h, rival) < 70) lanzar(h, i); }
    else if (rival && dist(h, rival) < s.r) { h.fijo = rival.id; if (s.t !== "ejecutar" || rival.hp < rival.max * .5) lanzar(h, i); }
    else if (sobra && (s.t === "proyectil" || s.t === "zona") && o && o.tipo === "creep") lanzar(h, i);
  });
}
function bot(h, dt) {
  botMejora(h);
  if (h.portal > 0) return;
  const dir = h.team ? -1 : 1, rivalEst = J.est[1 - h.team];
  const tropas = J.u.filter(u => u.tipo === "creep" && u.team === h.team && vivo(u));
  // ninguna torre enemiga sin al menos dos tropas delante
  const vivos = team => J.heroes.filter(p => p.team === team && vivo(p)).length;
  const falta = vivos(h.team) > vivos(1 - h.team) + 1 || J.t > 780 ? 1 : 2;
  const torreQueMira = p => [rivalEst.t1, rivalEst.t2].find(t => t.hp > 0 && dist(p, t) < t.rango + 14 && tropas.filter(c => dist(c, t) < t.rango).length < falta);
  if (h.hp < h.max * .55) usar(h, h.inv.findIndex(x => x && x.id === "pocion"));
  if (h.hp < h.max * .27) h.huye = true;
  if (h.hp > h.max * .8) h.huye = false;
  if (h.huye) { botHabilidades(h, null, true); irA(h, casa(h).x, casa(h).y, dt); return; }
  if (torreQueMira(h)) { caminar(h, -dir * 10, 0, dt); return; }
  const rival = cercano(h, 85, e => e.tipo === "heroe" && !salaDe(e.x, e.y));
  if (rival && !torreQueMira(rival) && h.hp / h.max > rival.hp / rival.max - .2) {
    botHabilidades(h, rival, false);
    if (enAlcance(h, rival)) pegar(h, rival); else irA(h, rival.x, rival.y, dt);
    return;
  }
  const o = cercano(h, Math.max(110, h.rango + 30), e => e.tipo !== "neutral" && e.tipo !== "heroe" && !torreQueMira(e));
  botHabilidades(h, o, false);
  if (o) { if (enAlcance(h, o)) pegar(h, o); else irA(h, o.x, o.y, dt); return; }
  const frente = tropas.length ? (h.team ? Math.min : Math.max)(...tropas.map(c => c.x)) - dir * 26 : lado(h.team, 360);
  const meta = { x: Math.max(100, Math.min(MAPW - 100, frente)), y: 96 + (h.idx % 5) * 10 };
  if (torreQueMira(meta)) meta.x = torreQueMira(meta).x - dir * 106;
  if (Math.abs(h.x - meta.x) > 4 || Math.abs(h.y - meta.y) > 4) irA(h, meta.x, meta.y, dt);
}

// ------------------------------------------------------------ bucle de la partida
function oleada() {
  J.oleada++;
  const tarde = 1 + Math.max(0, J.t - 660) / 300;   // pasado el minuto 11 las tropas crecen
  const extra = J.oleada * 6;
  for (const team of [0, 1]) {
    const caidos = J.est[1 - team].cuartel.map(c => c.hp <= 0);   // sin cuartel rival salen super tropas
    const l = [[0], [0], [0], [1]];
    if (J.oleada % 4 === 0) l.push([0, true]);
    if (J.t > 780) l.push([0, true]);
    if (caidos[0]) l.push([0, true]);
    if (caidos[1]) l.push([1, true]);
    l.forEach(([rango, grande], i) => {
      const x = lado(team, 215 - i * 8), y = [104, 120, 134, 112, 126, 98, 140][i];
      const base = rango ? { spr: "shaman", fw: 12, fh: 15, hp: 120, dmg: 20, rango: 62, bala: team ? "#ff9060" : "#90c0ff", cad: 1.3 }
        : { spr: team ? "gnoll" : "rat", fw: team ? 12 : 16, fh: 15, hp: 165, dmg: 12, rango: 14, cad: 1 };
      const hp = (base.hp + extra) * (grande ? 2 : 1) * tarde;
      unidad(Object.assign(base, { tipo: "creep", team, x, y, carril: y, grande: !!grande, hp, dmg: (base.dmg + J.oleada * .5) * (grande ? 1.8 : 1) * tarde, vel: 28, dir: team ? -1 : 1, fijo: null, tFijo: 0 }));
    });
  }
}
function pensarTropa(u, dt) {
  let o = (u.tFijo -= dt) > 0 && u.fijo && atacable(u.fijo) && dist(u, u.fijo) < 80 ? u.fijo : null;
  // si ya perseguia a una neutral alborotada la sigue: eso es el pull
  if (!o) o = u.presa && atacable(u.presa) && u.presa.odio && dist(u, u.presa) < 80 ? u.presa : null;
  if (!o) o = cercano(u, Math.max(52, u.rango + 8), e => !e.jefe && (e.tipo !== "neutral" || e.odio));
  u.presa = o && o.tipo === "neutral" ? o : null;
  if (o) { if (enAlcance(u, o)) pegar(u, o); else irA(u, o.x, o.y, dt); return; }
  const meta = J.est[1 - u.team].base;
  irA(u, u.x + (u.team ? -40 : 40), Math.abs(meta.x - u.x) < 200 ? meta.y : u.carril, dt);
}
function pensarNeutral(u, dt) {
  u.nace -= dt;
  const lejos = Math.hypot(u.x - u.hx, u.y - u.hy);
  let o = u.odio;
  if (o && (!vivo(o) || dist(u, o) > 85 || o.tInv > 0)) o = cercano(u, 60, e => e.tipo === "creep") || null;
  if (o && lejos < (u.jefe ? 40 : 135) && !u.vuelve) {     // Goo no se aleja de su guarida
    u.odio = o;
    if (enAlcance(u, o)) pegar(u, o); else irA(u, o.x, o.y, dt);
    return;
  }
  u.odio = null;
  if (lejos > 1) { u.vuelve = true; const v = u.vel; u.vel = 46; irA(u, u.hx, u.hy, dt); u.vel = v; }
  else { u.vuelve = false; u.hp = Math.min(u.max, u.hp + u.max * .25 * dt); }
}
function pensarTorre(u) {
  const bueno = o => o && vivo(o) && o.team !== u.team && enAlcance(u, o) && !oculto(o, u.team);
  let o = J.heroes.find(h => h.team !== u.team && h.agresor > 0 && bueno(h)) || u.o;
  if (!bueno(o)) o = cercano(u, u.rango, e => e.tipo === "creep") || cercano(u, u.rango, e => e.tipo === "heroe");
  u.o = o;
  if (o) pegar(u, o);
}
const RELOJES = ["golpe", "tAtq", "stun", "raiz", "tFreno", "tPrisa", "tGuardia", "tInv", "tEscudo"];
function actualizar(dt) {
  if (J.fin) return;
  J.t += dt;
  if ((J.prox -= dt) <= 0) { oleada(); J.prox = 24; }
  if (J.t >= J.minuto) { J.camps.forEach(poblar); J.minuto = J.minuto === 30 ? 60 : J.minuto + 60; }
  if (J.t >= J.proxGoo && !J.u.some(u => u.jefe && u.hp > 0)) { if (poblar(J.goo)) { avisar("Goo ha aparecido"); J.proxGoo = 1e9; } else J.proxGoo = J.t + 10; }
  // minuto 20: las cloacas se derrumban, torres y cuarteles caen solos para que nadie se quede atascado
  if (J.t > 1200) {
    if (!J.derrumbe) { J.derrumbe = true; avisar("Las cloacas se derrumban!"); emit({ e: "temblor", v: 1 }); }
    for (const u of J.u) if ((u.tipo === "torre" || u.tipo === "cuartel") && atacable(u) && (u.hp -= u.max * dt / 150) <= 0) morir(u, null);
  }
  for (const u of J.u) {
    u.cd -= dt; u.quieto += dt;
    for (const k of RELOJES) if (u[k] > 0) u[k] -= dt;
    if (u.tEscudo <= 0) u.escudo = 0;
    if (u.stun > 0) u.pend = null;
    if (u.ven && u.hp > 0) {
      u.ven.t -= dt; u.ven.acum += dt;
      if (u.ven.acum >= 1) { u.ven.acum -= 1; herir(u, u.ven.dps, u.ven.de); chispas(u.x, u.y - 8, "#80ff60", 4); }
      if (u.ven && u.ven.t <= 0) u.ven = null;
    }
    if (u.pend && u.hp > 0 && (u.pend.t -= dt) <= 0) impacto(u);
    if (u.tipo === "heroe") {
      u.agresor -= dt; u.tHabla -= dt;
      for (let i = 0; i < 4; i++) u.hab[i] = Math.max(0, u.hab[i] - dt);
      u.oro += 2 * dt;
      if (u.muerto > 0) {
        if (u.bot) botMejora(u);
        if ((u.muerto -= dt) <= 0) { u.muerto = 0; u.hp = u.max; u.mana = u.maxMana; Object.assign(u, casa(u)); u.huye = false; u.orden = {}; }
        continue;
      }
      const enCasa = Math.abs(u.x - J.est[u.team].base.x) < 90;
      u.hp = Math.min(u.max, u.hp + (enCasa ? u.max * .15 : 3) * dt);
      u.mana = Math.min(u.maxMana, u.mana + (enCasa ? u.maxMana * .2 : 3.5 + u.regenMana) * dt);
      if (u.cura > 0) { u.cura -= dt; u.hp = Math.min(u.max, u.hp + 52 * dt); }
      if (u.portal > 0 && u.stun > 0) u.portal = 0;
      if (u.portal > 0 && (u.portal -= dt) <= 0) { chispas(u.x, u.y - 8, "#80d0ff", 16); Object.assign(u, casa(u)); chispas(u.x, u.y - 8, "#80d0ff", 16); u.orden = {}; }
      if (u.stun <= 0) (u.bot ? bot : humano)(u, dt);
    } else if (u.hp > 0 && u.stun <= 0) {
      if (u.tipo === "neutral") pensarNeutral(u, dt);
      else if (u.tipo === "creep") pensarTropa(u, dt);
      else if (u.tipo === "torre") pensarTorre(u);
    }
  }
  // que las tropas no se amontonen
  const tropas = J.u.filter(u => (u.tipo === "creep" || u.tipo === "neutral") && u.hp > 0);
  for (let i = 0; i < tropas.length; i++) for (let k = i + 1; k < tropas.length; k++) {
    const a = tropas[i], b = tropas[k], dx = b.x - a.x, dy = b.y - a.y;
    if (dx > 10 || dx < -10 || dy > 10 || dy < -10) continue;
    const d = Math.hypot(dx, dy) || .1;
    if (d < 10) {
      const e = (10 - d) / d * .25;
      if (transitable(a.x - dx * e, a.y - dy * e)) { a.x -= dx * e; a.y -= dy * e; }
      if (transitable(b.x + dx * e, b.y + dy * e)) { b.x += dx * e; b.y += dy * e; }
    }
  }
  for (const z of J.zonas) {
    if ((z.t -= dt) > 0) continue;
    if (z.sobre) { if (atacable(z.sobre)) { golpear(z.de, z.sobre, z.dmg); emit({ e: "tajo", x: z.sobre.x, y: z.sobre.y - 8, dir: Math.random() < .5 ? 1 : -1, c: "#e0f0ff" }); emit({ e: "sfx", n: "hit_slash", x: z.sobre.x, para: z.de.id }); } }
    else {
      area(z.de, z.x, z.y, z.r, z.dmg, { aturde: z.aturde, enraiza: z.enraiza, frena: z.frena, color: z.c });
      emit({ e: "onda", x: z.x, y: z.y, r: z.r, c: z.c });
      if (z.aturde) { emit({ e: "temblor", v: .35 }); chispas(z.x, z.y, z.c, 30, 90); emit({ e: "sfx", n: "blast", x: z.x }); }
    }
    z.veces--; z.t = .5;
  }
  J.zonas = J.zonas.filter(z => z.veces > 0);
  for (const b of J.balas) {
    if (!vivo(b.o)) { b.fuera = true; continue; }
    const dx = b.o.x - b.x, dy = b.o.y - 8 - b.y, d = Math.hypot(dx, dy);
    if (d < 6) {
      b.fuera = true;
      if (b.de.tipo === "heroe") golpear(b.de, b.o, b.dmg); else herir(b.o, b.dmg, b.de);
      if (b.veneno && vivo(b.o)) b.o.ven = { t: 4, acum: 0, dps: b.veneno, de: b.de };
      chispas(b.x, b.y, b.c, 8);
    } else { const p = Math.min(d, b.v * dt); b.x += dx / d * p; b.y += dy / d * p; }
  }
  J.balas = J.balas.filter(b => !b.fuera);
  J.u = J.u.filter(u => !((u.tipo === "creep" || u.tipo === "neutral") && u.hp <= 0));
}
