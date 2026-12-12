// Shattered Ancient: reglas del juego (sin dibujo). Licencia GPLv3, ver LEEME.md
"use strict";

const MAPW = 1600, VH = 183;
const ALLY = "#46aaff", ENEMY = "#f03c32", NEUTRAL = "#e6be3c", GOLD = "#ffd650", WHITE = "#fff", GREY = "#a5a8a0";
const EQUIPOS = ["Azul", "Rojo"];

// ------------------------------------------------------------ mapa
// el mapa esta en mapa.js. El cuarto de la fuente esta detras de cada cristal: solo ahi te curas, y quema al enemigo que entre
const FONDO = 96;
const fuente = team => ({ x: team ? MAPW + 48 : -48, y: 116 });
const enFuente = (u, team) => (team ? u.x > MAPW + 2 : u.x < -2) && u.y >= 80 && u.y <= 145;

// lo que pasa en la partida se anota aqui; la pantalla lo convierte en sonidos y efectos
function emit(ev) { J.ev.push(ev); }
// ------------------------------------------------------------ objetos (ic = columna, fila en items.png)
// st = lo que suma; act = objeto con boton propio (mira: "punto" se puede apuntar)
const obj = (n, ic, precio, st, d, extra) => Object.assign({ n, ic, precio, st, d }, extra);
const OBJETOS = {
  pocion:   obj("Pocion", [0, 23], 110, null, ["Cura 260 en 5 segundos"], { uso: true }),
  portal:   obj("Portal", [0, 19], 80, null, ["Vuelves a tu base", "Se corta si un heroe te pega"], { uso: true }),
  claridad: obj("Claridad", [4, 22], 50, null, ["Recupera 150 de mana", "en 10 s. Se corta si te pegan"], { uso: true }),
  mango:    obj("Mango", [10, 27], 70, null, ["Da 120 de mana", "al instante"], { uso: true }),
  hierba:   obj("Hierba curativa", [4, 17], 45, null, ["Cura 120 en 8 s", "Barata para aguantar"], { uso: true }),
  rama:     obj("Rama de hierro", [6, 13], 60, { dmg: 3, vida: 40, mana: 30 }, ["+3 ataque  +40 vida", "+30 de mana"]),
  lente:    obj("Lente eterea", [7, 15], 650, { mana: 180 }, ["+180 de mana", "+25% alcance de habilidad"]),
  bendita:  obj("Varita magica", [7, 13], 250, { vida: 60 }, ["Junta cargas si un rival", "usa habilidades cerca. Usar:", "15 de vida y mana por carga"], { act: { t: "cargas", cd: 12, mira: "yo" } }),
  espada:   obj("Espada", [0, 6], 380, { dmg: 14 }, ["+14 de ataque"]),
  escudo:   obj("Escudo", [3, 7], 380, { vida: 220 }, ["+220 de vida"]),
  botas:    obj("Botas", [2, 16], 420, { vel: 10 }, ["+10 de velocidad"]),
  anillo:   obj("Anillo", [0, 14], 320, { regenMana: 4 }, ["+4 de mana por segundo"]),
  malla:    obj("Malla", [2, 11], 460, { armadura: 5 }, ["+5 de armadura"]),
  runa:     obj("Piedra", [0, 21], 360, { mana: 150 }, ["+150 de mana"]),
  varita:   obj("Varita", [0, 13], 480, { poder: .2 }, ["Tus habilidades hacen", "20% mas dano y curan mas"]),
  guante:   obj("Guante", [2, 6], 450, { cad: .15 }, ["Atacas 15% mas rapido"]),
  diente:   obj("Diente", [8, 17], 500, { crit: .12 }, ["12% de dar un golpe", "critico (dano doble)"]),
  amuleto:  obj("Amuleto", [6, 17], 420, { regenVida: 5 }, ["+5 de vida por segundo"]),
  daga:     obj("Daga de salto", [9, 9], 1400, { vel: 6 }, ["Usar: saltas a otro sitio.", "No sirve si te acaban de pegar"], { act: { t: "salto", cd: 14, r: 95, mira: "punto" } }),
  espadaR:  obj("Espada runica", [11, 7], 0, { dmg: 40, mana: 180 }, ["+40 ataque  +180 mana"], { de: ["espada", "runa"], receta: 360 }),
  mazo:     obj("Martillo", [1, 8], 0, { dmg: 44, crit: .25 }, ["+44 ataque", "25% de golpe critico"], { de: ["espada", "diente"], receta: 700 }),
  frenesi:  obj("Garra veloz", [4, 7], 0, { dmg: 20, cad: .45 }, ["+20 ataque", "Atacas 45% mas rapido"], { de: ["guante", "espada"], receta: 520 }),
  vampiro:  obj("Colmillo", [0, 9], 0, { dmg: 24, robo: .25 }, ["+24 ataque", "Recuperas 25% del dano"], { de: ["espada", "anillo"], receta: 420 }),
  baculo:   obj("Baculo", [2, 13], 0, { poder: .45, mana: 240 }, ["Habilidades +45%", "+240 de mana"], { de: ["varita", "runa"], receta: 480 }),
  veloces:  obj("Botas veloces", [3, 16], 0, { vel: 24, regenMana: 7 }, ["+24 velocidad  +7 mana/s"], { de: ["botas", "anillo"], receta: 260 }),
  coraza:   obj("Coraza", [5, 11], 0, { vida: 450, armadura: 10 }, ["+450 vida  +10 armadura"], { de: ["malla", "escudo"], receta: 420 }),
  corazon:  obj("Gema de vida", [1, 26], 0, { vida: 600, regenVida: 14 }, ["+600 de vida", "+14 de vida por segundo"], { de: ["escudo", "amuleto"], receta: 750 }),
  estandarte: obj("Caliz", [13, 15], 0, { vida: 250, regenMana: 4 }, ["Usar: cura 240 a tu", "equipo cercano"], { de: ["escudo", "anillo"], receta: 450, act: { t: "curar", cd: 40, radio: 85, mira: "yo" } }),
  sello:    obj("Sello sagrado", [12, 3], 0, { armadura: 6, regenVida: 6 }, ["Usar: 4 s sin aturdir ni", "frenar, y mitad de dano"], { de: ["malla", "amuleto"], receta: 600, act: { t: "sello", cd: 50, mira: "yo" } }),
  cetro:    obj("Cetro helado", [3, 13], 0, { armadura: 7, poder: .2 }, ["Usar: estallido de hielo", "que dana y frena"], { de: ["malla", "varita"], receta: 520, act: { t: "escarcha", cd: 22, radio: 62, mira: "yo" } }),
  fase:     obj("Botas de fase", [1, 16], 0, { vel: 16, dmg: 14 }, ["+16 velocidad  +14 ataque", "Usar: corres 3 s"], { de: ["botas", "espada"], receta: 150, act: { t: "fase", cd: 9, mira: "yo" } }),
  espinas:  obj("Cota espinada", [4, 11], 0, { dmg: 20, armadura: 6 }, ["+20 ataque  +6 armadura", "Usar: 4 s devuelves dano"], { de: ["malla", "espada"], receta: 500, act: { t: "espinas", cd: 24, mira: "yo" } }),
  arcanas:  obj("Botas arcanas", [0, 16], 0, { vel: 14, mana: 200 }, ["+14 velocidad  +200 mana", "Usar: 140 de mana a tu equipo"], { de: ["botas", "runa"], receta: 300, act: { t: "mana", cd: 35, radio: 90, mira: "yo" } }),
  impulso:  obj("Baston impulso", [11, 13], 0, { vel: 14, mana: 150 }, ["Usar: te empuja hacia", "donde apuntes"], { de: ["botas", "runa"], receta: 450, act: { t: "empuje", cd: 16, r: 70, mira: "punto" } }),
};
const BASICOS = ["pocion", "claridad", "mango", "hierba", "portal", "rama", "lente", "bendita", "espada", "escudo", "botas", "anillo", "malla", "runa", "varita", "guante", "diente", "amuleto", "daga"];
const MEJORAS = ["fase", "arcanas", "espinas", "espadaR", "mazo", "frenesi", "vampiro", "baculo", "veloces", "coraza", "corazon", "estandarte", "sello", "cetro", "impulso"];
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
function usar(h, i, p) {
  const x = h.inv[i];
  if (!x || !vivo(h) || h.stun > 0 || h.portal > 0) return false;
  if (OBJETOS[x.id].act) return activar(h, x.id, p);
  if (!OBJETOS[x.id].uso) return false;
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
  } else {
    h.portal = 2.5; h.orden = {}; h.pend = null;
    avisar("Canalizando portal", h);
  }
  if (--x.n <= 0) h.inv[i] = null;
  return true;
}

// objetos con boton propio
function activar(h, id, p) {
  const a = OBJETOS[id].act;
  if (h.cdo[id] > 0) return false;
  let dx = p ? p.x - h.x : h.mando.x, dy = p ? p.y - h.y : h.mando.y;
  if (!dx && !dy) dx = h.dir;
  if (a.t === "salto") {
    if (h.tDanado > 0) { avisar("Te acaban de pegar, espera", h); return false; }
    const d = Math.hypot(dx, dy) || 1, largo = p ? Math.min(a.r, d) : a.r;
    chispas(h.x, h.y - 8, "#80d0ff", 14);
    for (let k = largo; k > 0; k -= 4) { const nx = h.x + dx / d * k, ny = h.y + dy / d * k; if (transitable(nx, ny)) { h.x = nx; h.y = ny; break; } }
    chispas(h.x, h.y - 8, "#80d0ff", 14); h.orden = {}; emit({ e: "sfx", n: "teleport", x: h.x });
  } else if (a.t === "empuje") {
    h.dir = dx >= 0 ? 1 : -1; moverRecto(h, dx, dy, Math.round(a.r / 5)); h.orden = {}; emit({ e: "sfx", n: "puff", x: h.x });
  } else if (a.t === "curar") {
    for (const o of J.heroes) if (o.team === h.team && vivo(o) && dist(h, o) < a.radio) { h.cur += Math.min(o.max - o.hp, 240); o.hp = Math.min(o.max, o.hp + 240); emit({ e: "cura", id: o.id }); }
    emit({ e: "onda", x: h.x, y: h.y, r: a.radio, c: "#70ff80" }); emit({ e: "sfx", n: "charms", x: h.x });
  } else if (a.t === "sello") {
    h.tSello = 4; h.stun = h.raiz = h.tFreno = 0; emit({ e: "sfx", n: "mastery", x: h.x });
  } else if (a.t === "fase") {
    h.tFase = 3; emit({ e: "sfx", n: "puff", x: h.x });
  } else if (a.t === "espinas") {
    h.tEspinas = 4; emit({ e: "sfx", n: "badge", x: h.x });
  } else if (a.t === "mana") {
    for (const o of J.heroes) if (o.team === h.team && vivo(o) && dist(h, o) < a.radio) { o.mana = Math.min(o.maxMana, o.mana + 140); emit({ e: "cura", id: o.id }); }
    emit({ e: "onda", x: h.x, y: h.y, r: a.radio, c: "#80a0ff" }); emit({ e: "sfx", n: "charms", x: h.x });
  } else if (a.t === "cargas") {
    if (!(h.cargas > 0)) { avisar("La varita no tiene cargas", h); return false; }
    h.hp = Math.min(h.max, h.hp + 15 * h.cargas); h.mana = Math.min(h.maxMana, h.mana + 15 * h.cargas); h.cargas = 0;
    emit({ e: "cura", id: h.id }); emit({ e: "sfx", n: "charms", x: h.x });
  } else if (a.t === "escarcha") {
    area(h, h.x, h.y, a.radio, 90, { frena: .45, color: "#90e0ff" }); emit({ e: "onda", x: h.x, y: h.y, r: a.radio, c: "#90e0ff" }); emit({ e: "sfx", n: "shatter", x: h.x });
  }
  h.cdo[id] = a.cd;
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
  const c = CLASES[h.cls], s = { vida: 0, mana: 0, dmg: 0, vel: 0, regenMana: 0, armadura: 0, poder: 0, robo: 0, cad: 0, crit: 0, regenVida: 0 };
  for (const x of h.inv) if (x && OBJETOS[x.id].st) for (const [k, v] of Object.entries(OBJETOS[x.id].st)) s[k] += v;
  const max = c.hp + c.sube[0] * (h.lv - 1) + s.vida, maxM = c.mana + c.sube[2] * (h.lv - 1) + s.mana;
  h.hp = Math.max(1, h.hp + Math.max(0, max - h.max)); h.mana += Math.max(0, maxM - h.maxMana);
  h.max = max; h.maxMana = maxM; h.hp = Math.min(h.hp, max); h.mana = Math.min(h.mana, maxM);
  h.dmg = c.dmg + c.sube[1] * (h.lv - 1) + s.dmg;
  h.vel = c.vel + s.vel;
  h.armadura = s.armadura + h.lv * .25; h.poder = s.poder; h.robo = s.robo; h.regenMana = s.regenMana; h.as = s.cad; h.crit = s.crit; h.regenVida = s.regenVida;
}
const lado = (team, x) => (team ? MAPW - x : x);
const casa = h => ({ x: lado(h.team, -40), y: 98 + (h.idx % 5) * 9 });
function nuevoHeroe(p, idx) {
  const c = CLASES[p.cls];
  const h = unidad({ tipo: "heroe", team: p.team, cls: p.cls, idx, nombre: p.nombre, bot: !!p.bot, x: 0, y: 0, hp: c.hp, max: c.hp, mana: c.mana, maxMana: c.mana, rango: c.rango, cad: c.cad,
    lv: 1, xp: 0, puntos: 1, niv: [0, 0, 0, 0], hab: [0, 0, 0, 0], oro: 600, inv: [null, null, null, null, null, null], meta: null, compra: 0,
    muerto: 0, kills: 0, muertes: 0, last: 0, negados: 0, racha: 0, corazon: false, agresor: 0, cura: 0, portal: 0, habla: "", tHabla: 0, dir: p.team ? -1 : 1,
    mando: { x: 0, y: 0, atk: false }, orden: {}, dh: 0, dest: 0, cur: 0, claro: 0, hierba: 0, tFase: 0, tEspinas: 0, cargas: 0, ganado: 0, combo: 0, comboDe: 0, fijo: 0, rinde: false, negar: true, cdo: {}, tSello: 0, tDanado: 0, tGoo: 0 });
  Object.assign(h, casa(h));
  recalcular(h);
  return h;
}

// ------------------------------------------------------------ campamentos (reaparecen cada minuto si estan vacios)
const TIPOS_NEUTRAL = {
  slime: { spr: "slime", fw: 14, fh: 12, hp: 250, dmg: 13, rango: 16, r: 7 },
  crab:  { spr: "crab", fw: 16, fh: 16, hp: 280, dmg: 16, rango: 16, r: 7 },
  crabR: { spr: "crab", fw: 16, fh: 16, hp: 520, dmg: 26, rango: 16, r: 8, grande: true },
  goo:   { spr: "goo", fw: 20, fh: 14, hp: 8000, dmg: 95, rango: 28, r: 12, jefe: true, armadura: 8 },
};
const campamentoLibre = c => !J.u.some(u => vivo(u) && Math.hypot(u.x - c.x, u.y - c.y) < 44);
function poblar(c) {
  if (!campamentoLibre(c) || J.u.filter(u => u.camp === c && u.hp > 0).length >= 6) return false;
  const t = TIPOS_NEUTRAL[c.tipo], cuantos = t.jefe ? 1 : 2;
  for (let i = 0; i < cuantos; i++) {
    const x = c.x + (cuantos === 1 ? 0 : i ? 12 : -10), y = c.y + (cuantos === 1 ? 0 : i * 6 - 2);
    const u = unidad(Object.assign({ tipo: "neutral", team: 2, x, y, hx: x, hy: y, cad: 1.2, vel: 34, odio: null, camp: c, vuelve: false, nace: .5, pisoton: 4 }, t));
    if (t.jefe) { u.hp = u.max = Math.round(t.hp * (1 + J.t / 700)); u.dmg = t.dmg * (1 + J.t / 1500); }
  }
  return true;
}

// ------------------------------------------------------------ partida nueva: dos torres, dos cuarteles y el cristal por bando
const DIFICULTAD = ["Facil", "Normal", "Dificil"];
function nuevaPartida(jugadores, dif) {
  J = { u: [], balas: [], zonas: [], ev: [], dif: dif || 0, senal: [null, null], intro: 0, sig: 1, t: 0, oleada: 0, prox: 6, minuto: 30, proxGoo: 120, fin: null, ganador: -1 };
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
  J.rival = [0, 1].map(t => !jugadores.some(p => p.team === t && !p.bot));   // el bando sin personas recibe la ventaja de la dificultad
  J.camps = CAMPOS.map(c => Object.assign({}, c));
  J.goo = Object.assign({}, GUARIDA);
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
const veEquipo = (team, u) => u.team === team || estructura(u) || (!oculto(u, team) && J.u.some(v => {
  if (v.team !== team || !vivo(v)) return false;
  const d = Math.hypot(u.x - v.x, u.y - v.y);
  return d < RADIO_VISTA[v.tipo] && (d < 30 || nivelDe(u) <= nivelMira(v));   // desde abajo no se ve lo de arriba
}));

function herir(o, dmg, de, rebote) {
  if (!atacable(o)) return 0;
  if (o.tEspinas > 0 && !rebote && de && de !== o && de.tipo === "heroe") herir(de, dmg * .6, o, true);
  if (de && de.tipo === "creep" && estructura(o)) dmg *= 1.3 + Math.max(0, J.t - 600) / 100;
  // las defensas aguantan mucho al principio y poco al final, para que la partida dure de 10 a 20 minutos
  if (estructura(o)) dmg *= J.t < 360 ? .35 : J.t < 600 ? .7 : 1 + (J.t - 600) / 90;
  if (o.armadura) dmg *= 100 / (100 + o.armadura * 6);
  if (o.cls === "warrior" && o.hp < o.max * .4) dmg *= .8;
  if (o.tGuardia > 0) dmg *= 1 - o.guardia;
  if (o.tSello > 0) dmg *= .5;
  if (o.escudo > 0) { const q = Math.min(o.escudo, dmg); o.escudo -= q; dmg -= q; }
  if (de && de.tipo === "heroe") { if (o.tipo === "heroe") de.dh += Math.min(dmg, o.hp); else if (estructura(o)) de.dest += Math.min(dmg, o.hp); }
  o.hp -= dmg;
  o.golpe = .14;
  if (o.jefe && !o.rabia && o.hp < o.max * .5) { o.rabia = true; o.cad = .8; o.dmg *= 1.25; avisar("Goo esta furioso!"); emit({ e: "sfx", n: "challenge" }); emit({ e: "temblor", v: .5 }); }
  if (o.tipo === "neutral" && de) for (const n of J.u) if (n.camp === o.camp && n.tipo === "neutral" && (n === o || !n.odio)) { n.odio = de; n.vuelve = false; }
  if (o.tipo === "heroe") {
    if (de && de.tipo === "heroe") { de.agresor = 2.5; o.ultimoHeroe = de; o.tUltimo = J.t; }
    if (de && (de.tipo === "heroe" || de.jefe)) o.tDanado = 3;
    if (o.portal > 0 && de && de.tipo === "heroe") { o.portal = 0; avisar("Te cortaron el portal", o); }
  }
  if (o.tipo === "base" && J.t - (o.alerta || -9) > 8) { o.alerta = J.t; for (const h of J.heroes) if (h.team === o.team) avisar("Atacan tu cristal", h); }
  if (de && (de.tipo === "heroe" || o.tipo === "heroe") && dmg >= 1) emit({ e: "num", x: o.x, y: o.y, v: Math.round(dmg), de: de.id, a: o.id });
  if (o.hp <= 0) morir(o, de);
  return dmg;
}
const xpPara = lv => 50 + lv * 36;
const ventaja = h => h.bot && J.rival[h.team] ? J.dif : 0;
function darXp(h, n) {
  if (h.lv >= NIVEL_MAX) return;
  n *= [1, 1.12, 1.3][ventaja(h)];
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
function pagar(h, n, donde) { h.oro += n; h.ganado += n; if (donde) emit({ e: "txt", x: donde.x, y: donde.y, s: "+" + n, c: GOLD, para: h.id }); }
function caer(o) { emit({ e: "cuerpo", c: { tipo: o.tipo, spr: o.spr, cls: o.cls, team: o.team, x: o.x, y: o.y, dir: o.dir, fw: o.fw, fh: o.fh, jefe: o.jefe, grande: o.grande } }); }
function morir(o, de) {
  o.hp = 0; o.pend = null;
  if (de && de.cls === "mage") de.mana = Math.min(de.maxMana, de.mana + 25);
  if (o.tipo === "heroe") {
    o.muertes++; o.ven = null;
    // si lo remata una torre o una tropa, cuenta para el heroe que lo golpeo hace poco
    const autor = de && de.tipo === "heroe" ? de : o.ultimoHeroe && J.t - o.tUltimo < 8 ? o.ultimoHeroe : null;
    if (autor) {
      const botin = 200 + 60 * o.racha;
      autor.kills++; autor.racha++; pagar(autor, botin, o);
      const primera = !J.sangre; J.sangre = true;
      avisar(primera ? "PRIMERA SANGRE! " + autor.nombre + " mato a " + o.nombre : autor.racha >= 3 ? autor.nombre + " esta imparable (" + autor.racha + ")" : autor.nombre + " mato a " + o.nombre);
      emit({ e: "sfx", n: primera || autor.racha >= 3 ? "challenge" : "badge" });
    } else avisar(o.nombre + " ha caido");
    repartirXp(1 - o.team, o, 100 + 25 * o.lv, 160);
    o.racha = 0;
    o.oro = Math.max(0, o.oro - 50);
    emit({ e: "sfx", n: "death", x: o.x });
    chispas(o.x, o.y - 8, "#c02020", 14, 60);
    if (o.corazon > 0) { o.corazon = 0; o.hp = o.max; o.mana = o.maxMana; o.stun = 0; avisar("El Corazon de Goo revive a " + o.nombre); emit({ e: "onda", x: o.x, y: o.y, r: 40, c: "#e03050" }); emit({ e: "sfx", n: "beacon" }); return; }
    caer(o);
    o.muerto = 5 + o.lv * 1.3; o.cura = o.portal = o.escudo = o.tInv = o.claro = o.hierba = o.tFase = o.tEspinas = 0; o.orden = {};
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
      if (o.jefe) {
        de.corazon = 300;
        for (const h of J.heroes) if (h.team === de.team) { h.tGoo = 120; pagar(h, 150); }
        emit({ e: "sfx", n: "mastery" }); emit({ e: "temblor", v: .8 });
        avisar(de.nombre + " tiene el Corazon de Goo: equipo " + EQUIPOS[de.team] + " +15% de ataque");
      }
    } else repartirXp(0, o, 18), repartirXp(1, o, 18);
    if (o.jefe) J.proxGoo = J.t + 180;
    caer(o);
  } else if (estructura(o)) {
    emit({ e: "sfx", n: "rocks" }); emit({ e: "sfx", n: "falling" }); emit({ e: "temblor", v: .5 }); chispas(o.x, o.y - 14, "#9a9c92", 24, 80);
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
const velocidad = u => u.vel * (u.tFreno > 0 ? 1 - u.freno : 1) * (u.tPrisa > 0 ? 1 + u.prisa * .5 : 1) * (u.tInv > 0 ? 1.25 : 1) * (u.tFase > 0 ? 1.35 : 1);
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
  const p = siguientePunto(u, x, y);
  caminar(u, p.x - u.x, p.y - u.y, dt);
}
function pegar(u, o) {
  u.quieto = 1;
  if (u.cd > 0 || u.pend) return;
  u.cd = u.cad / (1 + (u.as || 0) + (u.tPrisa > 0 ? u.prisa : 0));
  u.dir = o.x >= u.x ? 1 : -1;
  u.pend = { o, t: u.tipo === "torre" ? 0 : Math.min(.2, u.cd * .4) };   // el dano llega a mitad de la animacion
  u.tAtq = .36; u.tInv = 0;
  if (u.tipo === "heroe" && o.tipo === "heroe") for (const c of J.u)     // las tropas enemigas te persiguen
    if (c.tipo === "creep" && c.team === o.team && vivo(c) && dist(c, u) < 60) { c.fijo = u; c.tFijo = 2; }
}
function disparar(de, o, dmg, color, extra) { J.balas.push(Object.assign({ x: de.x, y: de.y - (de.tipo === "torre" ? 26 : 8), o, dmg, de, c: color, v: 190 }, extra)); }
function golpear(u, o, dmg) {
  if (u.tGoo > 0) dmg *= 1.15;
  if (!estructura(o) && nivelMira(u) < nivelDe(o) && Math.random() < .25) { emit({ e: "txt", x: o.x, y: o.y - 6, s: "Fallo", c: "#c0c0c0", para: u.id }); return; }
  if (!estructura(o)) {
    if (u.cls === "rogue" && o.dir === u.dir) dmg *= 1.25;           // por la espalda
    if (u.cls === "huntress" && dist(u, o) > 55) dmg *= 1.15;        // de lejos
    if (u.cls === "duelist") { u.combo = u.comboDe === o.id ? u.combo + 1 : 1; u.comboDe = o.id; if (u.combo % 3 === 0) { dmg *= 1.5; chispas(o.x, o.y - 8, "#fff", 8); } }
  }
  if (u.crit && !estructura(o) && Math.random() < u.crit) { dmg *= 2; emit({ e: "txt", x: o.x, y: o.y - 6, s: "CRITICO!", c: "#ffb020", para: u.id }); emit({ e: "sfx", n: "hit_crush", x: o.x }); }
  const hecho = herir(o, dmg, u);
  if (u.robo && !estructura(o)) u.hp = Math.min(u.max, u.hp + hecho * u.robo);
}
function impacto(u) {
  const o = u.pend.o;
  u.pend = null;
  if (!atacable(o)) return;
  const bala = u.tipo === "torre" ? (u.team ? "#ff7060" : "#80d0ff") : u.tipo === "heroe" ? CLASES[u.cls].bala : u.bala;
  if (bala) { disparar(u, o, u.dmg * (.93 + Math.random() * .14), bala); if (u.tipo === "heroe") emit({ e: "sfx", n: u.cls === "huntress" ? "atk_spiritbow" : "hit_magic", para: u.id }); return; }
  if (dist(u, o) - o.r > u.rango + 14) return;
  golpear(u, o, u.dmg * (.93 + Math.random() * .14));
  emit({ e: "tajo", x: o.x, y: o.y - 8, dir: u.dir, c: u.team === 2 ? "#ffd070" : "#fff" });
  chispas(o.x, o.y - 8, estructura(o) ? "#c8c8b8" : "#d04038", u.tipo === "heroe" ? 6 : 3);
  emit({ e: "sfx", n: u.cls === "duelist" || u.cls === "rogue" ? "hit_stab" : u.tipo === "creep" ? "hit" : "hit_slash", x: o.x, para: u.tipo === "heroe" ? u.id : o.id });
}

// ------------------------------------------------------------ habilidades
const sinEdificios = e => !estructura(e);
const inmune = o => o.jefe || o.tSello > 0;
function area(h, x, y, radio, dmg, extra = {}) {
  for (const o of J.u) if (enemigos(h, o) && !estructura(o) && atacable(o) && Math.hypot(o.x - x, o.y - y) - o.r < radio) {
    if (!inmune(o)) {
      if (extra.aturde) o.stun = Math.max(o.stun, extra.aturde);
      if (extra.enraiza) o.raiz = extra.enraiza;
      if (extra.frena) { o.freno = extra.frena; o.tFreno = 2.5; }
    }
    herir(o, dmg, h);
    chispas(o.x, o.y - 8, extra.color || "#ffd070", 5);
  }
}
// el blanco fijado manda; si no, el heroe enemigo mas cercano y despues cualquiera
function blanco(h, rango) {
  const f = J.u.find(u => u.id === h.fijo);
  if (f && enemigos(h, f) && atacable(f) && !estructura(f) && veEquipo(h.team, f) && dist(h, f) - f.r <= rango) return f;
  return cercano(h, rango, e => e.tipo === "heroe") || cercano(h, rango, e => sinEdificios(e) && elegible(h, e));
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
// como se apunta cada habilidad: linea, area, punto, blanco o sobre uno mismo
const MIRA = { proyectil: "linea", dash: "linea", zona: "area", lluvia: "area", salto: "punto", condena: "blanco", punalada: "blanco", ejecutar: "blanco", rafaga: "blanco", curar: "blanco" };
const lente = h => h.inv.some(x => x && x.id === "lente") ? 1.25 : 1;
const alcanceDe = (s, h) => s.t === "dash" ? 75 : s.t === "salto" ? s.v[3] : (s.r || 0) * (h ? lente(h) : 1);
const radioDe = s => s.t === "giro" ? 36 : s.t === "furia" ? 62 : s.radio || 0;
// el enemigo (o aliado) mas cercano al punto elegido, dentro del alcance
function cercaDe(h, p, rango, filtro) {
  let m = null, md = 45;
  for (const o of J.u) {
    if (!filtro(o) || !atacable(o) || estructura(o) || !veEquipo(h.team, o) || dist(h, o) - o.r > rango) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < md) { md = d; m = o; }
  }
  return m;
}
function enRango(h, p, rango) {
  const d = Math.hypot(p.x - h.x, p.y - h.y);
  return d <= rango ? { x: p.x, y: p.y } : { x: h.x + (p.x - h.x) / d * rango, y: h.y + (p.y - h.y) / d * rango };
}
function lanzar(h, i, p) {
  const s = habs(h)[i], n = h.niv[i] - 1;
  if (n < 0 || !vivo(h) || h.stun > 0 || h.portal > 0 || h.hab[i] > 0 || h.mana < s.m[n]) return false;
  const magia = 1 + h.poder, v = s.v[n];
  let o = null;
  const alcance = (s.r || 0) * lente(h);
  const punto = p && (s.t === "zona" || s.t === "lluvia") ? enRango(h, p, alcance) : null, tiro = p && s.t === "proyectil";
  if (punto) { o = punto; h.dir = o.x >= h.x ? 1 : -1; }
  else if (tiro) h.dir = p.x >= h.x ? 1 : -1;
  else if (["proyectil", "zona", "lluvia", "condena", "punalada", "ejecutar", "rafaga"].includes(s.t)) {
    o = p ? cercaDe(h, p, alcance, u => enemigos(h, u)) : blanco(h, alcance);
    if (!o) { avisar("No hay enemigo al alcance", h); return false; }
    h.dir = o.x >= h.x ? 1 : -1;
  }
  let aliado = null;
  if (s.t === "curar") {
    aliado = p ? cercaDe(h, p, alcance, u => u.tipo === "heroe" && u.team === h.team) : aliadoHerido(h, alcance);
    if (p && !aliado) { o = cercaDe(h, p, alcance, u => enemigos(h, u)); if (!o) { avisar("Nadie ahi", h); return false; } }
    else if (!p && (!aliado || aliado.hp > aliado.max * .9)) { o = blanco(h, alcance); if (!o && !aliado) { avisar("Nadie a quien curar", h); return false; } if (o) aliado = null; }
  }
  h.mana -= s.m[n]; h.hab[i] = s.cd[n]; h.pend = null;
  for (const o of J.heroes) if (o.team !== h.team && vivo(o) && dist(h, o) < 150 && o.inv.some(x => x && x.id === "bendita")) o.cargas = Math.min(10, o.cargas + 1); h.tAtq = .36;
  if (s.t !== "invis" && s.t !== "salto") h.tInv = 0;
  if (s.t === "dash") {
    const t = p ? null : blanco(h, 90);
    let dx = h.mando.x, dy = h.mando.y;
    if (p) { dx = p.x - h.x; dy = p.y - h.y; }
    else if (t) { dx = t.x - h.x; dy = t.y - h.y; }
    if (!dx && !dy) dx = h.dir;
    h.dir = dx >= 0 ? 1 : -1;
    const dados = new Set();
    moverRecto(h, dx, dy, 15, () => {
      for (const e of J.u) if (enemigos(h, e) && !estructura(e) && atacable(e) && !dados.has(e) && dist(h, e) - e.r < 14) { dados.add(e); herir(e, v * magia, h); chispas(e.x, e.y - 8, "#ffd070", 6); }
      return !(t && dist(h, t) < 14);
    });
    emit({ e: "sfx", n: "hit_strong", x: h.x });
  } else if (s.t === "salto") {
    let dx = p ? p.x - h.x : h.mando.x, dy = p ? p.y - h.y : h.mando.y;
    if (!dx && !dy) dx = h.dir;
    chispas(h.x, h.y - 8, "#c080ff", 14);
    moverRecto(h, dx, dy, Math.round((p ? Math.min(v, Math.hypot(dx, dy)) : v) / 5));
    emit({ e: "sfx", n: "teleport", x: h.x });
    chispas(h.x, h.y - 8, "#c080ff", 14); h.orden = {};
  } else if (s.t === "escudo") {
    h.escudo = v; h.tEscudo = 4; emit({ e: "sfx", n: "badge", x: h.x });
  } else if (s.t === "giro") {
    area(h, h.x, h.y, 36, v * magia); emit({ e: "giro", id: h.id }); emit({ e: "sfx", n: "hit_stab", x: h.x });
  } else if (s.t === "furia") {
    area(h, h.x, h.y, 62, v * magia, { aturde: 1.4 + .3 * n }); emit({ e: "onda", x: h.x, y: h.y, r: 62, c: "#ff7a30" }); emit({ e: "temblor", v: .35 });
    chispas(h.x, h.y, "#ff9030", 30, 90); emit({ e: "sfx", n: "blast", x: h.x });
  } else if (s.t === "proyectil") {
    const carga = { v: 230, veneno: s.veneno && s.veneno[n] * magia, gordo: true };
    if (tiro) {   // tiro libre: vuela en linea y golpea al primero que toque
      const d = Math.hypot(p.x - h.x, p.y - h.y) || 1;
      J.balas.push(Object.assign({ x: h.x, y: h.y - 8, dx: (p.x - h.x) / d, dy: (p.y - h.y) / d, resta: alcance, dmg: v * magia, de: h, c: s.color }, carga));
    } else disparar(h, o, v * magia, s.color, carga);
    emit({ e: "sfx", n: h.cls === "mage" ? "zap" : "atk_crossbow", x: h.x });
  } else if (s.t === "zona" || s.t === "lluvia") {
    const lluvia = s.t === "lluvia";
    emit({ e: "sfx", n: s.demora ? "chargeup" : "evoke", x: o.x });
    J.zonas.push({ id: J.sig++, x: o.x, y: o.y, r: s.radio, c: s.color, de: h, dmg: v * magia, t: s.demora || (lluvia ? .2 : .35), veces: lluvia ? 6 : 1, lluvia,
      aturde: s.aturde, enraiza: s.enraiza && s.enraiza[n], frena: s.frena && s.frena[n] });
  } else if (s.t === "invis") {
    h.tInv = v; h.orden = {}; chispas(h.x, h.y - 8, "#909090", 18); emit({ e: "sfx", n: "meld", x: h.x });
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
    if (aliado) { h.cur += Math.min(aliado.max - aliado.hp, v * magia); aliado.hp = Math.min(aliado.max, aliado.hp + v * magia); emit({ e: "cura", id: aliado.id }); emit({ e: "txt", x: aliado.x, y: aliado.y, s: "+" + Math.round(v * magia), c: "#70ff80", para: 0 }); }
    else disparar(h, o, v * magia * .8, "#fff0a0", { v: 240, gordo: true });
    emit({ e: "sfx", n: "charms", x: h.x });
  } else if (s.t === "bendicion") {
    for (const a of J.heroes) if (a.team === h.team && vivo(a) && dist(h, a) < s.radio) { a.escudo = v * magia; a.tEscudo = 5; emit({ e: "cura", id: a.id }); }
    emit({ e: "onda", x: h.x, y: h.y, r: s.radio, c: "#fff0a0" }); emit({ e: "sfx", n: "badge", x: h.x });
  } else if (s.t === "condena") {
    if (!inmune(o)) o.stun = Math.max(o.stun, s.aturde[n]); herir(o, v * magia, h); emit({ e: "onda", x: o.x, y: o.y, r: 16, c: "#fff0a0" }); emit({ e: "sfx", n: "lightning", x: h.x });
  } else if (s.t === "milagro") {
    for (const a of J.heroes) if (a.team === h.team && vivo(a)) { h.cur += Math.min(a.max - a.hp, v * magia); a.hp = Math.min(a.max, a.hp + v * magia); emit({ e: "cura", id: a.id }); }
    area(h, h.x, h.y, s.radio, v * magia * .5);
    emit({ e: "onda", x: h.x, y: h.y, r: s.radio, c: "#fff0a0" }); avisar(h.nombre + " hizo un Milagro"); emit({ e: "sfx", n: "mastery" });
  }
  return true;
}

// ------------------------------------------------------------ control de un jugador
// los neutrales solo cuentan si los tocas o estan pegados a ti
const pegado = (h, o) => dist(h, o) - o.r < 24;
const elegible = (h, o) => o.tipo !== "neutral" || pegado(h, o);
const alcanceAuto = h => h.rango + 26;
// el boton de ataque prefiere: remate, negar, heroe y el mas cercano; sin nada a tiro, el mas cercano un poco mas lejos
function objetivoBoton(h) {
  const radio = Math.max(90, alcanceAuto(h));
  const cerca = J.u.filter(o => o !== h && atacable(o) && dist(h, o) - o.r < radio && veEquipo(h.team, o)).sort((a, b) => dist(h, a) - a.r - dist(h, b) + b.r);
  const malos = cerca.filter(o => enemigos(h, o) && elegible(h, o)), aTiro = malos.filter(o => dist(h, o) - o.r <= alcanceAuto(h));
  return aTiro.find(o => o.tipo === "creep" && o.hp <= h.dmg)
    || (h.negar && cerca.find(o => negable(h, o) && o.hp <= h.dmg && dist(h, o) - o.r <= alcanceAuto(h)))
    || aTiro.find(o => o.tipo === "heroe") || malos[0] || null;
}
// el blanco fijado se suelta solo si se pierde de vista o se aleja
function revisarFijo(h) {
  if (!h.fijo) return;
  const f = J.u.find(u => u.id === h.fijo);
  if (!f || !atacable(f) || !veEquipo(h.team, f) || dist(h, f) - f.r > 150) h.fijo = 0;
}
// fijar: el enemigo mas cercano; otra vez, el siguiente
function fijarSiguiente(h) {
  const cerca = J.u.filter(o => enemigos(h, o) && elegible(h, o) && atacable(o) && dist(h, o) - o.r <= 150 && veEquipo(h.team, o)).sort((a, b) => dist(h, a) - dist(h, b));
  const l = cerca.some(o => !estructura(o)) ? cerca.filter(o => !estructura(o)) : cerca;
  if (!l.length) { h.fijo = 0; avisar("No hay enemigos cerca", h); return; }
  h.fijo = l[(l.findIndex(o => o.id === h.fijo) + 1) % l.length].id;
}
const validoAtacar = (h, o) => o && atacable(o) && (enemigos(h, o) || (h.negar && negable(h, o))) && !oculto(o, h.team);
function humano(h, dt) {
  const { x, y, atk } = h.mando, ord = h.orden;
  if (h.portal > 0) return;
  if (x || y) { ord.mover = ord.atacar = null; caminar(h, x * 10, y * 10, dt); if (!atk) return; }
  if (ord.atacar && !validoAtacar(h, ord.atacar)) ord.atacar = null;
  if (ord.mover) {
    irA(h, ord.mover.x, ord.mover.y, dt);
    if (dist(h, ord.mover) < 2) ord.mover = null;
    return;
  }
  let o = ord.atacar;
  if (!o && atk) { const f = J.u.find(u => u.id === h.fijo); o = f && validoAtacar(h, f) && veEquipo(h.team, f) && dist(h, f) < 170 ? f : objetivoBoton(h); }
  if (!o && h.tInv <= 0) o = cercano(h, h.rango, e => elegible(h, e));
  if (!o) return;
  if (enAlcance(h, o)) pegar(h, o);
  else if (!x && !y) irA(h, o.x, o.y, dt);
}
// todo lo que un jugador puede pedir, venga de aqui o de la red
function ejecutar(h, c, a) {
  if (!h || J.fin) return;
  if (c === "mando") { h.mando = { x: Math.max(-1, Math.min(1, +a[0] || 0)), y: Math.max(-1, Math.min(1, +a[1] || 0)), atk: !!a[2] }; if (h.mando.atk) h.orden.mover = null; }
  else if (c === "mover") { if (!(h.portal > 0)) h.orden = { mover: { x: +a[0] || 0, y: +a[1] || 0 } }; }
  else if (c === "atacar") { const o = J.u.find(u => u.id === a); if (o && !(h.portal > 0)) { h.orden = { atacar: o }; if (enemigos(h, o)) h.fijo = o.id; } }
  else if (c === "cancelar") {
    if (h.portal > 0) {   // si lo cancelas tu, el pergamino vuelve
      h.portal = 0;
      const x = h.inv.find(x => x && x.id === "portal");
      if (x) x.n++; else { const i = h.inv.findIndex(x => !x); if (i >= 0) h.inv[i] = { id: "portal", n: 1 }; else h.oro += OBJETOS.portal.precio; }
    }
  }
  else if (c === "senal") senalar(h, a[0], a[1], a[2]);
  else if (c === "blanco") { if (J.u.some(u => u.id === a)) h.fijo = a; }
  else if (c === "negar") h.negar = !h.negar;
  else if (c === "lanzar") { if (typeof a === "number") lanzar(h, a); else lanzar(h, a[0], { x: a[1], y: a[2] }); }
  else if (c === "aprender") aprender(h, a);
  else if (c === "comprar") { if (OBJETOS[a] && !comprar(h, a)) avisar(h.oro < cotizar(h, a).precio ? "Todavia no te alcanza" : "No tienes espacio", h); }
  else if (c === "vender") vender(h, a);
  else if (c === "usar") { if (typeof a === "number") usar(h, a); else usar(h, a[0], { x: a[1], y: a[2] }); }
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

// ------------------------------------------------------------ senales para el equipo
const SENALES = [["Atacar", "#ff4a3a"], ["Cuidado", "#ffd020"], ["Ayuda", "#40d0ff"]];
function senalar(h, t, x, y) {
  if (!SENALES[t] || !Number.isFinite(x) || !Number.isFinite(y) || J.t - (h.tSen === undefined ? -9 : h.tSen) < 1.2) return;
  h.tSen = J.t;
  J.senal[h.team] = { t, x, y, hasta: J.t + (t === 1 ? 5 : 10), de: h.id };
  emit({ e: "senal", t, x, y, team: h.team, n: h.nombre });
  for (const b of J.heroes) if (b.bot && b.team === h.team && vivo(b) && Math.hypot(b.x - x, b.y - y) < [800, 230, 1100][t]) { b.habla = t === 1 ? "Ojo!" : "Voy!"; b.tHabla = 2; }
}

// ------------------------------------------------------------ bots
function botMejora(h) {
  for (const i of [3, 0, 2, 1]) if (aprender(h, i)) break;
  h.inv.forEach((x, i) => {
    const a = x && OBJETOS[x.id].act;
    if (!a) return;
    const rival = cercano(h, 70, e => e.tipo === "heroe");
    if ((a.t === "fase" && rival) || (a.t === "espinas" && rival && h.hp < h.max * .7) || (a.t === "mana" && h.mana < h.maxMana * .4) || (a.t === "cargas" && h.cargas >= 4 && h.hp < h.max * .7)) usar(h, i);
    if ((a.t === "curar" && J.heroes.some(o => o.team === h.team && vivo(o) && dist(h, o) < a.radio && o.hp < o.max * .5)) || (a.t === "sello" && rival && h.hp < h.max * .5) || (a.t === "escarcha" && rival && dist(h, rival) < 55)) usar(h, i);
  });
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
  if (h.hp < h.max * [.27, .3, .33][J.dif]) h.huye = true;
  if (h.hp > h.max * .8) h.huye = false;
  if (h.huye) { botHabilidades(h, null, true); irA(h, casa(h).x, casa(h).y, dt); return; }
  if (torreQueMira(h)) { caminar(h, -dir * 10, 0, dt); return; }
  if (J.dif === 2) {   // en dificil esquivan las zonas marcadas
    const z = J.zonas.find(z => z.r && z.de.team !== h.team && z.t > .1 && Math.hypot(h.x - z.x, h.y - z.y) < z.r + 4);
    if (z) { caminar(h, (h.x - z.x || -dir) * 10, h.y - z.y, dt); return; }
  }
  // lo que pidan los companeros con una senal
  const s = J.senal[h.team];
  if (s && J.t < s.hasta && s.de !== h.id) {
    const d = Math.hypot(h.x - s.x, h.y - s.y);
    if (s.t === 1) { if (d < 230) { irA(h, Math.max(100, Math.min(MAPW - 100, s.x - dir * 170)), 116, dt); return; } }
    else if (d < (s.t === 2 ? 1100 : 800)) {
      const e = cercano(h, Math.max(95, h.rango + 30), e => Math.hypot(e.x - s.x, e.y - s.y) < 120 && !torreQueMira(e) && !enFuente(e, e.team));
      botHabilidades(h, e, false);
      if (e) { if (enAlcance(h, e)) pegar(h, e); else irA(h, e.x, e.y, dt); return; }
      if (d > 28 && !torreQueMira(s)) irA(h, s.x, s.y, dt);
      return;
    }
  }
  let rival = cercano(h, [85, 110, 125][J.dif], e => e.tipo === "heroe" && !enJungla(e.x, e.y) && !enFuente(e, e.team));
  if (J.dif && rival) for (const e of J.heroes) if (e.team !== h.team && vivo(e) && !oculto(e, h.team) && !enJungla(e.x, e.y) && !enFuente(e, e.team) && dist(h, e) < 110 && e.hp < rival.hp) rival = e;   // van por el mas debil
  if (J.dif) {   // no dejan escapar el remate
    const facil = cercano(h, h.rango + 24, e => e.tipo === "creep" && e.hp <= h.dmg * 1.05 && !torreQueMira(e))
      || (J.dif === 2 && J.u.find(o => negable(h, o) && o.hp <= h.dmg && enAlcance(h, o)));
    if (facil) { if (enAlcance(h, facil)) pegar(h, facil); else irA(h, facil.x, facil.y, dt); return; }
  }
  if (rival && !torreQueMira(rival) && h.hp / h.max > rival.hp / rival.max - [.2, .3, .35][J.dif]) {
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
  if (!o) o = cercano(u, Math.max(52, u.rango + 8), e => !e.jefe && (e.tipo !== "neutral" || e.odio) && (estructura(e) || recta(u.x, u.y, e.x, e.y)));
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
    if (u.jefe) {   // como Goo en Shattered: se hincha y revienta el suelo
      if (u.carga > 0) { u.carga -= dt; return; }
      if ((u.pisoton -= dt) <= 0 && dist(u, o) < 75) {
        u.pisoton = u.rabia ? 5 : 7.5; u.carga = 1.3;
        J.zonas.push({ id: J.sig++, x: u.x, y: u.y, r: 46, c: "#80ff40", de: u, dmg: 300 + J.t / 2, t: 1.3, veces: 1, frena: .45, aturde: .8 });
        emit({ e: "sfx", n: "chargeup", x: u.x });
        return;
      }
    }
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
const RELOJES = ["golpe", "tAtq", "stun", "raiz", "tFreno", "tPrisa", "tGuardia", "tInv", "tEscudo", "tSello", "tDanado", "tGoo", "tFase", "tEspinas", "claro", "hierba"];
function actualizar(dt) {
  if (J.fin) return;
  if (J.intro > 0) { J.intro -= dt; return; }   // presentacion antes de empezar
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
      const renta = (2 + [0, 1.2, 3][ventaja(u)]) * dt;
      u.oro += renta; u.ganado += renta;
      if (u.corazon > 0) u.corazon = Math.max(0, u.corazon - dt);
      for (const k in u.cdo) u.cdo[k] = Math.max(0, u.cdo[k] - dt);
      if (u.muerto > 0) {
        if (u.bot) botMejora(u);
        if ((u.muerto -= dt) <= 0) { u.muerto = 0; u.hp = u.max; u.mana = u.maxMana; Object.assign(u, casa(u)); u.huye = false; u.orden = {}; }
        continue;
      }
      const enCasa = enFuente(u, u.team);
      if (enFuente(u, 1 - u.team)) { herir(u, u.max * .3 * dt, null); if (u.muerto > 0) continue; }
      if (u.cls === "cleric") for (const a of J.heroes) if (a.team === u.team && vivo(a) && dist(u, a) < 70 && a.hp < a.max) { const c = Math.min(a.max - a.hp, 4 * dt); a.hp += c; u.cur += c; }
      u.hp = Math.min(u.max, u.hp + (enCasa ? u.max * .15 : 3 + u.regenVida) * dt);
      u.mana = Math.min(u.maxMana, u.mana + (enCasa ? u.maxMana * .2 : 3.5 + u.regenMana) * dt);
      if (u.cura > 0) { u.cura -= dt; u.hp = Math.min(u.max, u.hp + 52 * dt); }
      if (u.hierba > 0) u.hp = Math.min(u.max, u.hp + 15 * dt);
      if (u.claro > 0) { if (u.tDanado > 0) u.claro = 0; else u.mana = Math.min(u.maxMana, u.mana + 15 * dt); }
      if (u.portal > 0 && u.stun > 0) u.portal = 0;
      if (u.portal > 0 && (u.portal -= dt) <= 0) { chispas(u.x, u.y - 8, "#80d0ff", 16); Object.assign(u, casa(u)); chispas(u.x, u.y - 8, "#80d0ff", 16); u.orden = {}; }
      if (!u.bot) revisarFijo(u);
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
    if (b.dx !== undefined) {
      const paso = b.v * dt;
      b.x += b.dx * paso; b.y += b.dy * paso; b.resta -= paso;
      const o = J.u.find(u => u.team !== b.de.team && atacable(u) && !estructura(u) && Math.hypot(u.x - b.x, u.y - 8 - b.y) < u.r + 5);
      if (o) { golpear(b.de, o, b.dmg); if (b.veneno && vivo(o)) o.ven = { t: 4, acum: 0, dps: b.veneno, de: b.de }; chispas(b.x, b.y, b.c, 10); }
      if (o || b.resta <= 0) b.fuera = true;
      continue;
    }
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
