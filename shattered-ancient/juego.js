// Shattered Ancient: reglas del juego (sin dibujo). Licencia GPLv3, ver LEEME.md
"use strict";

const MAPW = 2048, MAPH = 2048;
let VH = 183;   // alto del mundo que se ve (crece al alejar la camara)
const ALLY = "#46aaff", ENEMY = "#f03c32", NEUTRAL = "#e6be3c", GOLD = "#ffd650", WHITE = "#fff", GREY = "#a5a8a0";
const EQUIPOS = ["Azul", "Rojo"];

// ------------------------------------------------------------ mapa
// el mapa esta en mapa.js. El cuarto de la fuente esta detras de cada cristal: solo ahi te curas, y quema al enemigo que entre
const fuente = team => ({ x: team ? MAPW - 90 : 90, y: team ? MAPH - 1958 : 1958 });
const enFuente = (u, team) => Math.hypot(u.x - fuente(team).x, u.y - fuente(team).y) < 96;

// lo que pasa en la partida se anota aqui; la pantalla lo convierte en sonidos y efectos
let bandoActual = -1;   // de quien es lo que se esta lanzando, para pintarlo de aliado o enemigo
function emit(ev) { if ((ev.e === "fx2" || ev.e === "onda" || ev.e === "rayo") && ev.b === undefined) ev.b = bandoActual; J.ev.push(ev); }
// ------------------------------------------------------------ niveles
const NIVEL_DEFINITIVA = [6, 10, 14], NIVEL_MAX = 15;
const habs = h => h.cls === "arcanista" ? [...CLASES.arcanista.hab.slice(0, 3), Object.assign({}, hechizoDe(h))] : CLASES[h.cls].hab;
function puedeAprender(h, i) {
  const n = h.niv[i];
  if (h.puntos <= 0 || n >= habs(h)[i].cd.length) return false;
  return h.lv >= (i === 3 ? NIVEL_DEFINITIVA[n] : n * 2 + 1);
}
function aprender(h, i) {
  if (!puedeAprender(h, i)) return false;
  h.niv[i]++; h.puntos--;
  recalcular(h);
  emit({ e: "sfx", n: "badge", para: h.id });
  return true;
}

// ------------------------------------------------------------ unidades
let J; // estado de la partida
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function unidad(o) {
  const relojes = {};
  for (const k of RELOJES) relojes[k] = 0;   // todas las unidades con los mismos campos: el motor va mucho mas rapido
  const u = Object.assign(relojes, { id: J.sig++, hp: 100, max: 100, dmg: 10, rango: 16, cad: 1, vel: 0, cd: 0, stun: 0, raiz: 0, tFreno: 0, freno: 0, tPrisa: 0, prisa: 0,
    tGuardia: 0, guardia: 0, tInv: 0, ven: null, tOveja: 0, tAire: 0, tBkb: 0, tCorroe: 0, r: 6, dir: 1, armadura: 0, golpe: 0, escudo: 0, tEscudo: 0, pasos: 0, tAtq: 0, pend: null, quieto: 1, nacido: J.t }, o);
  if (!o.max) u.max = u.hp;
  J.u.push(u);
  return u;
}
function recalcular(h) {
  const c = CLASES[h.cls], s = { vida: 0, mana: 0, dmg: 0, vel: 0, regenMana: 0, armadura: 0, poder: 0, robo: 0, cad: 0, crit: 0, regenVida: 0 };
  for (const x of h.inv) if (x && OBJETOS[x.id].st) for (const [k, v] of Object.entries(OBJETOS[x.id].st)) s[k] = (s[k] || 0) + v;
  for (const [k, v] of Object.entries(h.perm || {})) s[k] = (s[k] || 0) + v;   // lo que se consumio queda para siempre
  const max = c.hp + c.sube[0] * (h.lv - 1) + s.vida, maxM = c.mana + c.sube[2] * (h.lv - 1) + s.mana;
  h.hp = Math.max(1, h.hp + Math.max(0, max - h.max)); h.mana += Math.max(0, maxM - h.maxMana);
  h.max = max; h.maxMana = maxM; h.hp = Math.min(h.hp, max); h.mana = Math.min(h.mana, maxM);
  h.dmg = c.dmg + c.sube[1] * (h.lv - 1) + s.dmg;
  h.vel = c.vel + s.vel;
  h.armadura = s.armadura + h.lv * .25; h.poder = s.poder; h.robo = s.robo; h.regenMana = s.regenMana; h.as = s.cad; h.crit = s.crit; h.regenVida = s.regenVida;
  for (const k of ["critX", "cdr", "barrido", "rayo", "rayoD", "rompe", "corroe", "frio", "quema", "quemaMana", "certero", "agha", "linken", "aura", "gema", "bloqueo", "robom", "auraFrio", "veneno", "lena", "doble", "reparte", "gota", "eones", "amp", "daAura", "auraV", "auraM", "auraR", "largo"]) h[k] = s[k] || 0;
  // lo propio de los heroes nuevos
  h.max += h.carne || 0;
  h.rango = c.rango + nivPas(h, "tirador", 2) + (c.rango > 30 ? h.largo : 0);
  h.robo += nivPas(h, "rey", 1);
  if (h.cls === "verdugo") h.armadura += 2;
  if (h.cls === "arcanista" && h.orbes) { const q = e => h.orbes.filter(o => o === e).length; h.as += q(1) * .025 * (1 + h.niv[1]); h.vel += q(1) * (1 + h.niv[1]); h.dmg += q(2) * 2.5 * (1 + h.niv[2]); }
  s.evasion = (s.evasion || 0) + nivPas(h, "sombra", 2);
  h.evasion = Math.min(.6, s.evasion || 0); h.resmag = Math.min(.6, s.resmag || 0); h.tenaz = Math.min(.5, s.tenaz || 0);
  h.dmg += h.duelos || 0;
  rasgoEstad(h, s);
  if (h.cls === "antimago") h.resmag = Math.min(.6, h.resmag + .2);
  if (h.cls === "marea") { h.armadura += 1 + nivPas(h, "marea", 1); h.tenaz = Math.min(.5, h.tenaz + nivPas(h, "marea", 1) * .04); }
}
const casa = h => { const f = fuente(h.team); return { x: f.x + [-18, 0, 18, -9, 9][h.idx % 5], y: f.y + [8, -8, 8, 22, 22][h.idx % 5] * (h.team ? -1 : 1) }; };
function nuevoHeroe(p, idx) {
  const c = CLASES[p.cls];
  const h = unidad({ tipo: "heroe", team: p.team, cls: p.cls, idx, nombre: p.nombre, bot: !!p.bot, x: 0, y: 0, hp: c.hp, max: c.hp, mana: c.mana, maxMana: c.mana, rango: c.rango, cad: c.cad,
    lv: 1, xp: 0, puntos: 1, niv: [0, 0, 0, 0], hab: [0, 0, 0, 0], oro: 400, inv: [null, null, null, null, null, null], meta: null, compra: 0,
    muerto: 0, kills: 0, muertes: 0, last: 0, negados: 0, racha: 0, corazon: false, agresor: 0, cura: 0, portal: 0, tp: 1, habla: "", tHabla: 0, dir: p.team ? -1 : 1,
    mando: { x: 0, y: 0, atk: false }, orden: {}, dh: 0, dest: 0, cur: 0, claro: 0, hierba: 0, tFase: 0, tEspinas: 0, cargas: 0, ganado: 0, combo: 0, comboDe: 0, fijo: 0, rinde: false, negar: true, cdo: {}, tSello: 0, tDanado: 0, tGoo: 0, rescate: 0, vx: 0, vy: 0 });
  if (p.cls === "arcanista") Object.assign(h, { orbes: [0, 1, 2], cdh: {}, niv: [0, 0, 0, 1] });
  Object.assign(h, casa(h));
  recalcular(h);
  return h;
}

// ------------------------------------------------------------ campamentos (reaparecen cada minuto si estan vacios)
const TIPOS_NEUTRAL = {
  slime:    { spr: "slime", fw: 14, fh: 12, hp: 250, dmg: 13, rango: 16, r: 7, oro: 30, xp: 34 },
  crab:     { spr: "crab", fw: 16, fh: 16, hp: 280, dmg: 16, rango: 16, r: 7, oro: 34, xp: 38 },
  crabR:    { spr: "crab", fw: 16, fh: 16, hp: 520, dmg: 26, rango: 16, r: 8, grande: true, oro: 52, xp: 58 },
  bat:      { spr: "bat", fw: 15, fh: 15, hp: 190, dmg: 13, rango: 16, r: 6, vel: 46, robo: .6, oro: 24, xp: 28 },
  snake:    { spr: "snake", fw: 12, fh: 11, hp: 200, dmg: 12, rango: 16, r: 6, evasion: .3, oro: 24, xp: 28 },
  spinner:  { spr: "spinner", fw: 16, fh: 16, hp: 330, dmg: 14, rango: 16, r: 7, veneno: 9, oro: 38, xp: 42 },
  skeleton: { spr: "skeleton", fw: 12, fh: 15, hp: 300, dmg: 17, rango: 16, r: 7, oro: 30, xp: 34 },
  brute:    { spr: "brute", fw: 12, fh: 16, hp: 600, dmg: 32, rango: 18, r: 8, grande: true, oro: 60, xp: 66 },
  scorpio:  { spr: "scorpio", fw: 17, fh: 17, hp: 460, dmg: 24, rango: 62, r: 8, bala: "#ffb030", oro: 56, xp: 60 },
  golem:    { spr: "golem", fw: 17, fh: 19, hp: 850, dmg: 38, rango: 18, r: 9, armadura: 5, resmag: .4, grande: true, oro: 76, xp: 82 },
  goo:      { spr: "goo", fw: 20, fh: 14, hp: 8000, dmg: 95, rango: 28, r: 12, jefe: true, armadura: 8 },
};
// quienes viven en cada campamento
const CAMPAMENTOS = {
  slime: ["slime", "slime", "slime"], crab: ["crab", "crab"], crabR: ["crabR", "crabR"], bats: ["bat", "bat", "bat"], serpientes: ["snake", "snake", "snake"],
  aranas: ["spinner", "spinner"], esqueletos: ["skeleton", "skeleton", "skeleton"], brutos: ["brute", "crab"], escorpion: ["scorpio", "snake", "snake"], golem: ["golem", "golem"], goo: ["goo"],
};
const campamentoLibre = c => !J.u.some(u => vivo(u) && Math.hypot(u.x - c.x, u.y - c.y) < 44);
function poblar(c) {
  if (!campamentoLibre(c) || J.u.filter(u => u.camp === c && u.hp > 0).length >= 6) return false;
  CAMPAMENTOS[c.tipo].forEach((tipo, i, l) => {
    const t = TIPOS_NEUTRAL[tipo];
    const x = c.x + (l.length === 1 ? 0 : [-11, 12, 1][i]), y = c.y + (l.length === 1 ? 0 : [-3, 4, 9][i]);
    const u = unidad(Object.assign({ tipo: "neutral", bicho: tipo, team: 2, x, y, hx: x, hy: y, cad: 1.2, vel: 34, odio: null, camp: c, vuelve: false, nace: .5, pisoton: 4 }, t));
    if (tipo === "crab" || tipo === "crabR") u.armadura = (u.armadura || 0) + 6;
    if (t.jefe) { u.hp = u.max = Math.round(t.hp * (1 + J.t / 700)); u.dmg = t.dmg * (1 + J.t / 1500); }
  });
  return true;
}

// ------------------------------------------------------------ partida nueva: dos torres, dos cuarteles y el cristal por bando
const DIFICULTAD = ["Facil", "Normal", "Dificil"];
function nuevaPartida(jugadores, dif) {
  J = { procesos: [], muros: [], guardianes: [], glifo: [0, 0], fort: [0, 0], suelo: [], u: [], balas: [], zonas: [], ev: [], dif: dif || 0, senal: [null, null], intro: 0, sig: 1, t: 0, oleada: 0, prox: 6, minuto: 30, proxGoo: 120, fin: null, ganador: -1 };
  const aguante = .75 + .25 * Math.max(1, Math.ceil(jugadores.length / 2));   // mas jugadores, defensas mas duras
  J.est = [0, 1].map(team => {
    const e = (tipo, p, hp, extra) => { const [x, y] = team ? girar(p) : p; return unidad(Object.assign({ tipo, team, x, y, hp: hp * aguante, r: 10 }, extra)); };
    const est = { base: e("base", SITIO_CRISTAL, 2800, { r: 20 }), carril: [] };
    for (let k = 0; k < 3; k++) {
      const s = SITIOS[team ? 2 - k : k], torre = (i, tier, hp, dmg) => e("torre", s.torres[i], hp, { tier, carril: k, dmg, rango: 84, cad: tier === 3 ? 1 : 1.1, r: 8 });
      est.carril[k] = { t1: torre(0, 1, 1600, 68), t2: torre(1, 2, 2000, 85), t3: torre(2, 3, 2100, 100), cuartel: [e("cuartel", s.cuartel[0], 1100, { clase: 0, carril: k }), e("cuartel", s.cuartel[1], 1000, { clase: 1, carril: k })] };
    }
    est.t4 = SITIO_T4.map(p => e("torre", p, 1700, { tier: 4, dmg: 100, rango: 80, cad: 1, r: 8 }));
    return est;
  });
  J.heroes = jugadores.map(nuevoHeroe);
  J.rival = [0, 1].map(t => !jugadores.some(p => p.team === t && !p.bot));   // el bando sin personas recibe la ventaja de la dificultad
  // los bots se reparten las lineas: medio, abajo, arriba, abajo, arriba
  for (const t of [0, 1]) J.heroes.filter(h => h.team === t).forEach((h, i) => h.carril = [1, 2, 0, 2, 0][i % 5]);
  J.camps = CAMPOS.map(c => Object.assign({}, c));
  J.goo = Object.assign({}, CUEVA_ABAJO);
  J.cosas = nuevasCosas();
  J.exist = nuevasExistencias();
  Object.assign(J, { relojBotin: 20, relojRuna: 120, relojLoto: 180, relojSabio: 420, relojTormento: 600 });
  avisar("Aprende una habilidad con el boton +");
}
// para: un heroe, o nada para todos
function avisar(s, para) { emit({ e: "msg", s, para: para ? para.id : 0 }); }
function chispas(x, y, c, n = 5, f = 40) { emit({ e: "ch", x, y, c, n, f }); }

// para mandar y rearmar los edificios en el invitado
const idsDe = e => [e.base.id, ...e.t4.map(t => t.id), ...e.carril.flatMap(k => [k.t1.id, k.t2.id, k.t3.id, k.cuartel[0].id, k.cuartel[1].id])];
function armarEst(ids, porId) {
  const [base, a, b, c, ...l] = ids.map(i => porId.get(i));
  return { base, t4: [a, b, c], carril: [0, 1, 2].map(k => ({ t1: l[k * 5], t2: l[k * 5 + 1], t3: l[k * 5 + 2], cuartel: [l[k * 5 + 3], l[k * 5 + 4]] })) };
}
const vivo = u => u && u.hp > 0 && !(u.tipo === "heroe" && u.muerto > 0);
function protegido(u) {
  const e = J.est[u.team];
  if (!e) return false;
  if (u.tipo === "torre") {
    if (u.tier === 4) return e.carril.every(c => c.t3.hp > 0);   // basta romper una linea entera
    return u.tier === 2 ? e.carril[u.carril].t1.hp > 0 : u.tier === 3 && e.carril[u.carril].t2.hp > 0;
  }
  if (u.tipo === "cuartel") return e.carril[u.carril].t3.hp > 0;
  if (u.tipo === "base") return e.t4.some(t => t.hp > 0);
  return false;
}
const estructura = u => u.tipo === "torre" || u.tipo === "base" || u.tipo === "cuartel";
const atacable = u => vivo(u) && !protegido(u) && !u.tragado;
const enemigos = (a, b) => a.team !== b.team;
const oculto = (o, team) => o.tInv > 0 && o.team !== team && !revelado(o, team);
function cercano(u, radio, filtro) {
  let mejor = null, md = radio;
  for (const o of J.u) {
    if (o === u || !enemigos(u, o) || (o.tipo === "guarda" && u.tipo !== "heroe")) continue;
    const lejos = md + 20;
    if (o.x - u.x > lejos || u.x - o.x > lejos || o.y - u.y > lejos || u.y - o.y > lejos) continue;
    const d = dist(u, o) - o.r;   // primero lo barato: la distancia
    if (d >= md || !atacable(o) || oculto(o, u.team) || (filtro && !filtro(o))) continue;
    md = d; mejor = o;
  }
  return mejor;
}
function buscar(u, radio, filtro) {
  const b = u.blanco;
  if (J.t < u.tBusca && (!b || (atacable(b) && dist(u, b) - b.r < radio && !oculto(b, u.team)))) return b;
  u.tBusca = J.t + .18 + (u.id % 5) * .02;
  return (u.blanco = cercano(u, radio, filtro));
}
const enAlcance = (u, o) => dist(u, o) - o.r <= u.rango;
const negable = (h, o) => o.tipo === "creep" && o.team === h.team && vivo(o) && o.hp < o.max * .5;
const RADIO_VISTA = { heroe: 110, creep: 66, tropa: 80, torre: 110, base: 120, cuartel: 80 };
// ------------------------------------------------------------ dia y noche, como en Dota: 4 minutos cada uno
const DURA_DIA = 240;
// 0 de dia, 1 de noche, con unos segundos de atardecer y amanecer
function noche() {
  const t = J.t % (DURA_DIA * 2), suave = v => Math.max(0, Math.min(1, v));
  return t < DURA_DIA ? (J.t < DURA_DIA ? 0 : 1 - suave(t / 6)) : suave((t - DURA_DIA) / 6);
}
const esNoche = () => J.t % (DURA_DIA * 2) >= DURA_DIA;
// cuanto pierde la vista de noche cada quien (el picaro y la cazadora casi nada)
const CEGUERA = { heroe: .38, creep: .3, tropa: .25, torre: .2, cuartel: .2, base: .1 };
const radioVista = u => u.tipo === "guarda" ? (u.clase === "obs" ? 150 - 40 * noche() : 26) : RADIO_VISTA[u.tipo] * (1 - noche() * (u.cls === "rogue" || u.cls === "huntress" || u.cls === "sombra" ? .08 : CEGUERA[u.tipo] || 0));
// Se pregunta miles de veces por cuadro: se arma la lista de "ojos" de cada equipo y se recuerda cada respuesta una decima de segundo
const vision = { J: null, t: -1, ojos: [null, null, null], visto: [new Map(), new Map(), new Map()] };
function veEquipo(team, u) {
  if (u.team === team || estructura(u)) return true;
  const t = Math.floor(J.t * 10);
  if (vision.J !== J || vision.t !== t) { vision.J = J; vision.t = t; vision.ojos.fill(null); for (const m of vision.visto) m.clear(); }
  const recuerdo = vision.visto[team], ya = recuerdo.get(u);
  if (ya !== undefined) return ya;
  let ve = false;
  if (!oculto(u, team)) {
    let ojos = vision.ojos[team];
    if (!ojos) {
      ojos = vision.ojos[team] = [];
      for (const v of J.u) if (v.team === team && vivo(v)) ojos.push({ x: v.x, y: v.y, r: radioVista(v) + (v.cls === "tirador" ? 14 : 0), n: nivelMira(v), ry: v.tipo === "guarda" && v.clase === "obs" ? rayosDe(v) : null });
      for (const c of J.cosas || []) if (c.k === "vigia" && c.team === team) ojos.push({ x: c.x, y: c.y, r: 150, n: 99 });
    }
    const alto = nivelDe(u);
    for (const v of ojos) {
      const dx = u.x - v.x, dy = u.y - v.y, d2 = dx * dx + dy * dy;
      if (d2 < v.r * v.r && (d2 < 900 || (alto <= v.n && (!v.ry || enRayos(v.ry, dx, dy, d2))))) { ve = true; break; }   // desde abajo no se ve lo de arriba
    }
  }
  recuerdo.set(u, ve);
  return ve;
}

// lo que ve un centinela en cada direccion: se corta en arboles, construcciones y terreno mas alto
const RAYOS = 72;
function rayosDe(u) {
  if (!u.rayos) {
    const n = nivelMira(u);
    u.rayos = Array.from({ length: RAYOS }, (_, i) => {
      const a = i / RAYOS * 6.2832, cos = Math.cos(a), sin = Math.sin(a);
      for (let d = 8; d <= 160; d += 4) {
        const c = celda(u.x + cos * d, u.y + sin * d);
        if (d > 20 && (c === "#" || c === "X" || (NIVEL[c] === undefined ? 1 : NIVEL[c]) > n)) return d + 6;
      }
      return 166;
    });
  }
  return u.rayos;
}
const enRayos = (rayos, dx, dy, d2) => { const l = rayos[(Math.round(Math.atan2(dy, dx) / 6.2832 * RAYOS) + RAYOS) % RAYOS]; return d2 <= l * l; };

const ARMADURA_EDIFICIO = { torre: 6, cuartel: 5, base: 8 };
// como el glifo de Dota: unos segundos sin que les entre dano, y espera larga
function fortificar(team) {
  if (J.glifo[team] > J.t) return false;
  J.glifo[team] = J.t + 300; J.fort[team] = J.t + 6;
  avisar("Equipo " + EQUIPOS[team] + " fortifico sus edificios"); emit({ e: "sfx", n: "fortificar" });
  return true;
}
function herir(o, dmg, de, extra = {}) {
  if (!atacable(o) || o.tAire > 0 || o.tInvul > 0) return 0;
  if (de) bandoActual = de.team;
  if (o.tipo === "guarda") { if (extra.magia) return 0; o.golpe = .12; if (--o.hp <= 0) romperGuarda(o, de); return 1; }
  if (o.tEtereo > 0) { if (!extra.magia) return 0; dmg *= 1.35; }
  if (o.tEspejo > 0 && extra.magia) return 0;
  if (o.tBrisa > 0 && !extra.magia && Math.random() < o.tBrisaV) return 0;
  if (o.tAguante > 0) dmg *= 1 - o.tAguanteV;
  if (o.tipo === "heroe") { dmg *= 1 - nivPas(o, "erizo", 2); o.herida = (o.herida || 0) + dmg; }
  if (o.bicho === "tormento" && de && !extra.rebote && de.tipo === "heroe") herir(de, dmg * .25, o, { rebote: true });
  if (o.tEspinas > 0 && !extra.rebote && de && de !== o && de.tipo === "heroe") herir(de, dmg * .6, o, { rebote: true });
  if (extra.magia) dmg *= (1 - (o.resmag || 0)) * (o.tPipa > 0 ? .6 : 1) * (o.tBkb > 0 ? .3 : 1);
  if (estructura(o)) {
    if (J.fort && J.fort[o.team] > J.t) return 0;   // fortificado
    dmg *= J.t < 360 ? .42 : J.t < 840 ? .62 : .9;      // los edificios aguantan bastante
    if (de && de.tipo === "creep") dmg *= 1.3 + Math.min(1.7, Math.max(0, J.t - 900) / 420);   // las tropas empujan algo mas al final, para que la partida termine
    if (o.tipo === "base") dmg *= .45;                  // el cristal aguanta mas: hay tiempo de volver a defenderlo
    if (J.rival && J.rival[o.team] && o.hp < o.max * .5) fortificar(o.team);
  }
  const arm = (o.armadura || ARMADURA_EDIFICIO[o.tipo] || 0) + (o.tCoraza > 0 ? o.corazaV : 0) + (o.tArm > 0 ? o.armV : 0) - (o.tLocura > 0 ? 5 : 0) + (o.auraArm || 0) - (o.tCorroe > 0 ? o.corroeV : 0);
  if (arm) dmg *= 100 / (100 + Math.max(-9, arm) * 6);
  if (o.cls === "warrior" && o.hp < o.max * .4) dmg *= .8;
  if (o.tGuardia > 0) dmg *= 1 - o.guardia;
  if (o.tSello > 0) dmg *= .5;
  if (o.bloqueo && !extra.magia && Math.random() < .6) dmg = Math.max(1, dmg - o.bloqueo);
  if (o.gota && extra.magia && Math.random() < .5) dmg = Math.max(1, dmg - o.gota);
  if (o.tVelo > 0 && extra.magia) dmg *= 1.25;
  if (o.escudo > 0) { const q = Math.min(o.escudo, dmg); o.escudo -= q; dmg -= q; }
  if (de && de.tipo === "heroe") { if (o.tipo === "heroe") de.dh += Math.min(dmg, o.hp); else if (estructura(o)) de.dest += Math.min(dmg, o.hp); }
  o.hp -= dmg;
  if (extra.magia && de && de.robom && !extra.rebote && !estructura(o)) de.hp = Math.min(de.max, de.hp + dmg * de.robom);
  if (o.bicho === "golem" && de && de !== o && !extra.rebote && !estructura(de)) herir(de, dmg * .15, o, { rebote: true });
  o.golpe = .14;
  // disco de eones: si quedas muy herido, te limpia y te protege
  if (o.eones && o.hp > 0 && o.hp < o.max * .35 && !(o.tEones > J.t)) { o.tEones = J.t + 90; o.tInvul = 1.5; o.stun = o.raiz = o.tFreno = o.tOveja = o.tMudo = 0; o.ven = null; emit({ e: "onda", x: o.x, y: o.y, r: 18, c: "#a0e8ff" }); }
  if (o.tipo === "heroe" && de && de !== o && !extra.rebote) { alRecibir(o, de); alRecibir2(o, de); }
  if (o.jefe && !o.rabia && o.hp < o.max * .5) { o.rabia = true; o.cad = .8; o.dmg *= 1.25; avisar("Goo esta furioso!"); emit({ e: "sfx", n: "challenge" }); emit({ e: "temblor", v: .5 }); }
  if (o.tipo === "neutral" && de) for (const n of J.u) if (n.camp === o.camp && n.tipo === "neutral" && (n === o || !n.odio)) { n.odio = de; n.vuelve = false; }
  if (o.tipo === "heroe") {
    if (de && de.tipo === "heroe") { de.agresor = 2.5; o.ultimoHeroe = de; o.tUltimo = J.t; }
    if (de && (de.tipo === "heroe" || de.jefe)) o.tDanado = 3;
    if (o.portal > 0 && de && de.tipo === "heroe") { o.portal = 0; avisar("Te cortaron el portal", o); }
  }
  // aviso de que estan atacando un edificio (cristal, torre o cuartel)
  if (estructura(o) && de && de.team !== o.team && J.t - (o.alerta || -99) > (o.tipo === "base" ? 8 : 12)) { o.alerta = J.t; emit({ e: "ataque", team: o.team, x: o.x, y: o.y, que: o.tipo, k: o.carril, tier: o.tier }); }
  if (de && (de.tipo === "heroe" || o.tipo === "heroe") && dmg >= 1) emit({ e: "num", x: o.x, y: o.y, v: Math.round(dmg), de: de.id, a: o.id });
  if (o.hp <= 0) morir(o, de);
  else if (extra.magia && !extra.rebote) rasgoMagia(de, o, dmg);
  return dmg;
}
// experiencia para pasar del nivel lv al siguiente: la misma curva de Dota, achicada a esta partida
const XP_CURVA = [240, 400, 520, 600, 680, 760, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500];
const xpPara = lv => Math.round(XP_CURVA[Math.min(lv, XP_CURVA.length) - 1] * .36);
const xpTotal = lv => { let t = 0; for (let k = 1; k < lv; k++) t += xpPara(k); return t; };
// las tropas y monstruos valen mas cuanto mas avanza la partida
const crece = base => base * (1 + J.t / 1800);
const bajaOro = o => 100 + 8 * o.lv + 45 * Math.max(0, o.racha - 2);
const patrimonio = h => h.oro + h.inv.reduce((a, x) => a + (x ? precioTotal(x.id) : 0), 0);
const ventaja = h => h.bot && J.rival[h.team] ? J.dif : 0;
function darXp(h, n) {
  if (h.lv >= NIVEL_MAX) return;
  n *= .75 * [1, 1.12, 1.3][ventaja(h)];   // .75: que los niveles no suban tan rapido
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
// cuanto tardas en volver: mas cuanto mas nivel, mas tarde y mejor te iba
function esperaRevivir(h) {
  const muertes = team => J.heroes.reduce((a, p) => a + (p.team === team ? p.muertes : 0), 0);
  const delante = muertes(1 - h.team) - muertes(h.team);
  const s = 6 + h.lv * 1.5 + Math.min(10, J.t / 90) + Math.max(-6, Math.min(8, delante * .6))
    + Math.max(-4, Math.min(12, (h.kills - h.muertes + 1) * 1.2)) + Math.min(10, h.racha * 2)
    + Math.max(0, Math.min(30, (J.t - 900) / 15));                 // muy tarde, cada muerte pesa mas
  return Math.round(Math.max(5, Math.min(75, s)));
}
const costeRevivir = h => Math.round(100 + patrimonio(h) / 13);   // como en Dota: segun lo que vales
function revivir(h) {
  const c = costeRevivir(h);
  if (!(h.muerto > 0) || J.t < h.rescate || h.oro < c) return false;
  h.oro -= c; h.rescate = J.t + 300; h.muerto = .01;
  avisar(h.nombre + " pago para revivir"); emit({ e: "sfx", n: "beacon" });
  return true;
}
function morir(o, de) {
  o.hp = 0; o.pend = null;
  if (o.tipo === "heroe" && (reencarnar(o) || rasgoSalva(o))) return;
  rasgoMuerte(o, de);
  if (o.tipo === "torre") { J.caidas = (J.caidas || 0) + 1; for (const h of J.heroes) if (h.cls === "pugna") recalcular(h); }
  if (o.tipo !== "torre") caidaCerca(o);
  if (de && de.cls === "mage") de.mana = Math.min(de.maxMana, de.mana + 25);
  if (o.tipo === "heroe") {
    o.muertes++; o.ven = null;
    // si lo remata una torre o una tropa, cuenta para el heroe que lo golpeo hace poco
    const autor = de && de.tipo === "heroe" ? de : o.ultimoHeroe && J.t - o.tUltimo < 8 ? o.ultimoHeroe : null;
    if (autor) {
      const botin = bajaOro(o);
      autor.kills++; autor.racha++; pagar(autor, botin, o);
      // los que ayudaron (estaban al lado) tambien cobran
      for (const a of J.heroes) if (a !== autor && a.team === autor.team && vivo(a) && dist(a, o) < 150) pagar(a, 40 + 4 * o.lv, o);
      const primera = !J.sangre; J.sangre = true;
      avisar(primera ? "PRIMERA SANGRE! " + autor.nombre + " mato a " + o.nombre : autor.racha >= 3 ? autor.nombre + " esta imparable (" + autor.racha + ")" : autor.nombre + " mato a " + o.nombre);
      emit({ e: "sfx", n: primera || autor.racha >= 3 ? "challenge" : "badge" });
    } else avisar(o.nombre + " ha caido");
    repartirXp(1 - o.team, o, 80 + xpTotal(o.lv) * .09, 160);
    const espera = esperaRevivir(o);   // antes de perder la racha
    o.racha = 0;
    emit({ e: "sfx", n: "death", x: o.x });
    chispas(o.x, o.y - 8, "#c02020", 14, 60);
    if (o.corazon > 0) { o.corazon = 0; o.hp = o.max; o.mana = o.maxMana; o.stun = 0; avisar("El Corazon de Goo revive a " + o.nombre); emit({ e: "onda", x: o.x, y: o.y, r: 40, c: "#e03050" }); emit({ e: "sfx", n: "beacon" }); return; }
    caer(o);
    o.tragado = 0; o.muerto = espera; o.cura = o.portal = o.escudo = o.tInv = o.claro = o.hierba = o.tFase = o.tEspinas = o.tDoble = o.tArcana = o.tRegen = o.tMudo = o.tVelo = o.tArm = o.tLocura = o.tCanal = o.tProvoca = o.tMirada = o.tEtereo = o.tDesarme = o.tEspejo = o.tBrisa = o.tRafaga = o.tFuerza = o.tSenda = o.tAguante = o.tCoraza = o.tBrio = o.tTotem = o.tInvul = o.tOveja = o.tAire = o.tBkb = o.tSatanico = o.tPipa = o.tCorroe = o.tEmbos = 0; o.orden = {};
    return;
  }
  if (o.tipo === "creep") {
    const negado = de && de.team === o.team;
    repartirXp(1 - o.team, o, ((o.grande ? 60 : 30) + Math.floor(J.t / 180) * 2) * (negado ? .5 : 1));
    if (negado) { if (de.tipo === "heroe") { de.negados++; emit({ e: "txt", x: o.x, y: o.y, s: "Negado", c: "#c0ffc0", para: 0 }); } }
    else if (de && de.tipo === "heroe") { de.last++; pagar(de, (o.grande ? 62 : 38) + Math.floor(J.t / 180) * 2, o); emit({ e: "moneda", x: o.x, y: o.y }); }
    caer(o);
  } else if (o.tipo === "tropa") {
    if (de && de.tipo === "heroe" && de.team !== o.team) { repartirXp(de.team, o, o.xp || 40); de.last++; pagar(de, o.oro || 40, o); }
    muerteBicho(o); caer(o);
  } else if (o.bicho === "tormento") {
    if (de && de.tipo === "heroe") de.last++;
    caeTormento(o, de);
  } else if (o.tipo === "neutral") {
    o.odio = null; muerteBicho(o);
    if (de && de.tipo === "heroe") {
      repartirXp(de.team, o, Math.round(crece(o.jefe ? 320 : o.xp))); de.last++; pagar(de, Math.round(crece(o.jefe ? 260 : o.oro)), o);
      if (o.jefe) {
        J.suelo.push({ id: J.sig++, x: o.x, y: o.y, t: 90 });
        for (const h of J.heroes) if (h.team === de.team) { h.tGoo = 120; pagar(h, 150); }
        emit({ e: "sfx", n: "mastery" }); emit({ e: "temblor", v: .8 });
        avisar("Goo ha muerto! Equipo " + EQUIPOS[de.team] + " +15% de ataque. Recoge su corazon");
      }
    } else repartirXp(0, o, 18), repartirXp(1, o, 18);
    if (o.jefe) J.proxGoo = J.t + 180;
    caer(o);
  } else if (estructura(o)) {
    emit({ e: "sfx", n: "rocks" }); emit({ e: "sfx", n: "falling" }); emit({ e: "temblor", v: .5 }); chispas(o.x, o.y - 14, "#9a9c92", 24, 80);
    for (const h of J.heroes) if (h.team !== o.team) pagar(h, o.tipo === "torre" ? 150 : 100);
    if (o.tipo === "base") terminar(1 - o.team);
    else {
      avisar((o.tipo === "torre" ? "Cayo una torre " : "Cayo una barricada ") + EQUIPOS[o.team]);
      const e = J.est[o.team];
      const k = o.carril;
      if (o.tipo === "cuartel" && e.carril.reduce((a, c) => a + c.cuartel.filter(q => q.hp <= 0).length, 0) % 2 === 0) {
        J.glifo[o.team] = J.t;   // cada 2 barricadas perdidas, la fortificacion vuelve a estar lista
        for (const h of J.heroes) if (h.team === o.team) avisar("Fortificacion recargada!", h);
      }
      if (o.tipo === "cuartel" && e.carril[k].cuartel.every(c => c.hp <= 0)) avisar("Sin barricadas " + NOMBRE_CARRIL[k] + ": tropas mas fuertes");
      if (o.tier === 4 && e.t4.every(t => t.hp <= 0)) avisar("El cristal " + EQUIPOS[o.team] + " ya se puede atacar!");
    }
  }
}
function terminar(ganador) {
  if (J.fin) return;
  J.fin = true; J.ganador = ganador;
  emit({ e: "fin", ganador });
}

// ------------------------------------------------------------ movimiento y ataque
const velocidad = u => u.vel * (u.tFreno > 0 ? 1 - u.freno : 1) * (u.tPrisa > 0 ? 1 + u.prisa * .5 : 1) * (u.tInv > 0 ? 1.25 : 1) * (u.tFase > 0 ? 1.35 : 1) * (u.tOveja > 0 ? .5 : 1);
function caminar(u, dx, dy, dt) {
  const d = Math.hypot(dx, dy);
  if (d < .5 || u.raiz > 0) return;
  const paso = Math.min(d, velocidad(u) * dt), nx = u.x + dx / d * paso, ny = u.y + dy / d * paso;
  if (J.muros && J.muros.length && cruzaMuro(u.x, u.y, nx, ny)) return;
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
  if (u.cd > 0 || u.pend || u.tOveja > 0 || u.tDesarme > 0 || u.tEtereo > 0 || u.tCanal > 0) return;
  u.cd = u.cad / (1 + (u.as || 0) + (u.tPrisa > 0 ? u.prisa : 0) + (u.tRafaga > 0 ? u.tRafagaV : 0) + (u.tLocura > 0 ? .8 : 0));
  u.dir = o.x >= u.x ? 1 : -1;
  u.pend = { o, t: u.tipo === "torre" ? 0 : Math.min(.2, u.cd * .4) };   // el dano llega a mitad de la animacion
  u.tAtq = .36; u.tInv = 0;
  if (u.tipo === "heroe" && o.tipo === "heroe") for (const c of J.u)     // las tropas enemigas te persiguen
    if (c.tipo === "creep" && c.team === o.team && vivo(c) && dist(c, u) < 60) { c.fijo = u; c.tFijo = 2; }
}
function disparar(de, o, dmg, color, extra) { J.balas.push(Object.assign({ x: de.x, y: de.y - (de.tipo === "torre" ? 26 : 8), o, dmg, de, c: color, v: 190, tp: balaDe(de) }, extra)); }
function golpear(u, o, dmg, magia) {
  if (o.tAire > 0) return;
  if (u.tGoo > 0) dmg *= 1.15;
  if (u.esquirla) dmg *= 1 + .06 * u.esquirla;
  if (u.tDoble > 0 && !magia) dmg *= 2;
  const fisico = !magia && !estructura(o);
  if (fisico && !u.certero && ((nivelMira(u) < nivelDe(o) && Math.random() < .25) || (o.evasion && Math.random() < o.evasion) || rasgoFalla(u, o))) { emit({ e: "txt", x: o.x, y: o.y - 6, s: "Fallo", c: "#c0c0c0", para: u.id }); return; }
  if (fisico) {
    if (u.cls === "rogue" && o.dir === u.dir) dmg *= 1.25;           // por la espalda
    if (u.cls === "huntress" && dist(u, o) > 55) dmg *= 1.15;        // de lejos
    if (u.cls === "duelist") { u.combo = u.comboDe === o.id ? u.combo + 1 : 1; u.comboDe = o.id; if (u.combo % 3 === 0) { dmg *= 1.5; chispas(o.x, o.y - 8, "#fff", 8); } }
    if (u.tEmbos > 0) { dmg += 80; u.tEmbos = 0; chispas(o.x, o.y - 8, "#c080ff", 12); }
  }
  if (u.crit && !estructura(o) && Math.random() < u.crit) { dmg *= 2 + (u.critX || 0); emit({ e: "txt", x: o.x, y: o.y - 6, s: "CRITICO!", c: "#ffb020", para: u.id }); emit({ e: "sfx", n: "hit_crush", x: o.x }); }
  if (fisico) dmg = rasgoGolpe(u, o, golpeConPasivas(u, o, dmg));
  if (fisico && u.tipo === "heroe") dmg = golpeConPasivas2(u, o, dmg);
  const hecho = herir(o, dmg, u, { magia });
  if (fisico && u.certero && Math.random() < u.certero) herir(o, 50, u, { magia: true });
  const robo = (u.robo || 0) + (u.tSatanico > 0 ? 1 : 0) + (u.auraRobo || 0);
  if (robo && !estructura(o)) u.hp = Math.min(u.max, u.hp + hecho * robo);
  if (u.veneno && (u.tipo === "neutral" || u.tipo === "heroe") && vivo(o) && !estructura(o)) o.ven = { t: 3, acum: 0, dps: u.veneno, de: u };
  if (!magia) { efectosGolpe(u, o, dmg); golpeBicho(u, o); }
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
const inmune = o => o.jefe || o.tSello > 0 || o.tBkb > 0;
function area(h, x, y, radio, dmg, extra = {}) {
  for (const o of J.u) if (enemigos(h, o) && !estructura(o) && atacable(o) && Math.hypot(o.x - x, o.y - y) - o.r < radio) {
    if (!inmune(o)) {
      const dura = 1 - (o.tenaz || 0);
      if (extra.aturde) o.stun = Math.max(o.stun, extra.aturde * dura);
      if (extra.enraiza) o.raiz = extra.enraiza * dura;
      if (extra.frena) { o.freno = extra.frena; o.tFreno = 2.5; }
    }
    herir(o, dmg, h, { magia: true });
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
function moverRecto(h, dx, dy, pasos, cada) {   // (las paredes de roca tambien lo paran)
  const d = Math.hypot(dx, dy) || 1;
  for (let k = 0; k < pasos; k++) {
    const nx = h.x + dx / d * 5, ny = h.y + dy / d * 5;
    if (!transitable(nx, ny) || (J.muros.length && cruzaMuro(h.x, h.y, nx, ny))) break;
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
  bandoActual = h.team;
  const s = habs(h)[i], n = h.niv[i] - 1;
  if (s.t === "nuevo" || s.t === "orbe") return lanzarPoder(h, i, p);
  if (h.tMudo > 0 || h.tLocura > 0) { avisar("Estas silenciado", h); return false; }
  if (s.t === "pasiva" || h.tCanal > 0 || h.tProvoca > 0 || h.tMirada > 0) return false;
  if (n < 0 || !vivo(h) || h.stun > 0 || h.portal > 0 || h.tOveja > 0 || h.hab[i] > 0 || h.mana < s.m[n]) return false;
  const agha = i === 3 && h.agha, magia = (1 + h.poder) * (agha ? 1.35 : 1), v = s.v[n];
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
  const antes = { x: h.x, y: h.y };
  h.mana -= s.m[n]; h.hab[i] = s.cd[n] * (1 - (h.cdr || 0)) * (agha ? .75 : 1); h.pend = null;
  rasgoHechizo(h, s.m[n]);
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
      for (const e of J.u) if (enemigos(h, e) && !estructura(e) && atacable(e) && !dados.has(e) && dist(h, e) - e.r < 14) { dados.add(e); herir(e, v * magia, h, { magia: true }); chispas(e.x, e.y - 8, "#ffd070", 6); }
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
    const carga = { v: 230, veneno: s.veneno && s.veneno[n] * magia, gordo: true, magia: true, tp: { mage: "misil", rogue: "dardo", huntress: "lanza" }[h.cls] };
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
  } else if (s.t === "punalada" && !bloquea(o)) {
    chispas(h.x, h.y - 8, "#606070", 12);
    const nx = o.x - o.dir * 14;
    if (transitable(nx, o.y)) { h.x = nx; h.y = o.y; } else { h.x = o.x; h.y = o.y; }
    h.dir = o.x >= h.x ? 1 : -1;
    golpear(h, o, v * magia + h.dmg * .5); chispas(o.x, o.y - 8, "#d04038", 10); emit({ e: "sfx", n: "hit_strong", x: h.x }); h.fijo = o.id;
  } else if (s.t === "ejecutar" && !bloquea(o)) {
    herir(o, v * magia + (o.max - o.hp) * .25, h, { magia: true }); emit({ e: "tajo", x: o.x, y: o.y - 8, dir: h.dir, c: "#ff4040" }); chispas(o.x, o.y - 8, "#c02020", 24, 80); emit({ e: "temblor", v: .25 }); emit({ e: "sfx", n: "hit_strong", x: h.x });
  } else if (s.t === "rafaga" && !bloquea(o)) {
    for (let k = 0; k < 5; k++) J.zonas.push({ id: J.sig++, x: o.x, y: o.y, r: 0, de: h, sobre: o, dmg: v * magia, t: .05 + k * .16, veces: 1 });
  } else if (s.t === "curar") {
    if (aliado) { h.cur += Math.min(aliado.max - aliado.hp, v * magia); aliado.hp = Math.min(aliado.max, aliado.hp + v * magia); emit({ e: "cura", id: aliado.id }); emit({ e: "txt", x: aliado.x, y: aliado.y, s: "+" + Math.round(v * magia), c: "#70ff80", para: 0 }); }
    else disparar(h, o, v * magia * .8, "#fff0a0", { v: 240, gordo: true, magia: true });
    emit({ e: "sfx", n: "charms", x: h.x });
  } else if (s.t === "bendicion") {
    for (const a of J.heroes) if (a.team === h.team && vivo(a) && dist(h, a) < s.radio) { a.escudo = v * magia; a.tEscudo = 5; emit({ e: "cura", id: a.id }); }
    emit({ e: "onda", x: h.x, y: h.y, r: s.radio, c: "#fff0a0" }); emit({ e: "sfx", n: "badge", x: h.x });
  } else if (s.t === "condena" && !bloquea(o)) {
    if (!inmune(o)) o.stun = Math.max(o.stun, s.aturde[n] * (1 - (o.tenaz || 0))); herir(o, v * magia, h, { magia: true }); emit({ e: "onda", x: o.x, y: o.y, r: 16, c: "#fff0a0" }); emit({ e: "sfx", n: "lightning", x: h.x });
  } else if (s.t === "milagro") {
    for (const a of J.heroes) if (a.team === h.team && vivo(a)) { h.cur += Math.min(a.max - a.hp, v * magia); a.hp = Math.min(a.max, a.hp + v * magia); emit({ e: "cura", id: a.id }); }
    area(h, h.x, h.y, s.radio, v * magia * .5);
    emit({ e: "onda", x: h.x, y: h.y, r: s.radio, c: "#fff0a0" }); avisar(h.nombre + " hizo un Milagro"); emit({ e: "sfx", n: "mastery" });
  }
  const meta = aliado || o || (s.t === "curar" ? h : null), fin = meta && s.t !== "dash" && s.t !== "salto" ? meta : h;
  emit({ e: "hab", id: h.id, cls: h.cls, i, x: antes.x, y: antes.y, x2: fin.x, y2: fin.y, ob: aliado ? aliado.id : 0 });
  avisarGuardianes(h);
  return true;
}

// ------------------------------------------------------------ control de un jugador
// los neutrales solo cuentan si los tocas o estan pegados a ti
const pegado = (h, o) => dist(h, o) - o.r < 24;
const elegible = (h, o) => o.tipo !== "neutral" || pegado(h, o);
const alcanceAuto = h => h.rango + 26;
// el boton de ataque prefiere: remate, negar, el heroe mas herido que no se este escapando, y lo mas cercano
const huyendo = (h, o) => ((o.vx || 0) * (o.x - h.x) + (o.vy || 0) * (o.y - h.y)) / (dist(h, o) || 1) > 20;
const porDebil = (h, l) => l.sort((a, b) => huyendo(h, a) - huyendo(h, b) || a.hp - b.hp);
// los monstruos neutrales solo entran si no hay ningun otro enemigo cerca (Goo nunca, para no despertarlo sin querer)
function malosDe(h, lista) {
  const l = lista.filter(o => enemigos(h, o) && elegible(h, o));
  return l.length ? l : lista.filter(o => o.tipo === "neutral" && !o.jefe);
}
function objetivoBoton(h) {
  const radio = Math.max(90, alcanceAuto(h));
  const cerca = J.u.filter(o => o !== h && atacable(o) && dist(h, o) - o.r < radio && veEquipo(h.team, o)).sort((a, b) => dist(h, a) - a.r - dist(h, b) + b.r);
  const malos = malosDe(h, cerca), aTiro = malos.filter(o => dist(h, o) - o.r <= alcanceAuto(h));
  const heroes = porDebil(h, aTiro.filter(o => o.tipo === "heroe"));
  return aTiro.find(o => o.tipo === "creep" && o.hp <= h.dmg)
    || (h.negar && cerca.find(o => negable(h, o) && o.hp <= h.dmg && dist(h, o) - o.r <= alcanceAuto(h)))
    || heroes.find(o => !huyendo(h, o)) || aTiro.find(o => o.tipo !== "heroe") || heroes[0]
    || porDebil(h, malos.filter(o => o.tipo === "heroe")).find(o => !huyendo(h, o)) || malos[0] || null;
}
// solo tropas: primero la que puedes rematar, luego la mas floja a tu alcance, luego la mas cercana (y si no hay, un monstruo)
function objetivoCreep(h) {
  const radio = Math.max(150, alcanceAuto(h));
  const cerca = tipo => J.u.filter(o => o.tipo === tipo && !o.jefe && o.team !== h.team && atacable(o) && dist(h, o) - o.r < radio && veEquipo(h.team, o)).sort((a, b) => dist(h, a) - dist(h, b));
  let l = cerca("creep");
  if (!l.length) l = cerca("neutral");
  const aTiro = l.filter(o => dist(h, o) - o.r <= alcanceAuto(h)).sort((a, b) => a.hp - b.hp);
  return aTiro[0] || l[0] || null;
}
// solo edificios enemigos: el mas cercano que ya se pueda romper
function objetivoTorre(h) {
  let mejor = null, md = 260;
  for (const o of J.u) if (estructura(o) && o.team !== h.team && atacable(o)) { const d = dist(h, o) - o.r; if (d < md) { md = d; mejor = o; } }
  return mejor;
}
// el blanco fijado se suelta solo si se pierde de vista o se aleja
function revisarFijo(h) {
  if (!h.fijo) return;
  const f = J.u.find(u => u.id === h.fijo);
  if (!f || !atacable(f) || !veEquipo(h.team, f) || dist(h, f) - f.r > 150) h.fijo = 0;
}
// fijar: primero el heroe mas herido (si no huye), despues lo demas por cercania; otra vez, el siguiente
function fijarSiguiente(h) {
  const cerca = malosDe(h, J.u.filter(o => o !== h && atacable(o) && dist(h, o) - o.r <= 150 && veEquipo(h.team, o)).sort((a, b) => dist(h, a) - dist(h, b)));
  const sin = cerca.some(o => !estructura(o)) ? cerca.filter(o => !estructura(o)) : cerca;
  const l = [...porDebil(h, sin.filter(o => o.tipo === "heroe")), ...sin.filter(o => o.tipo !== "heroe")];
  if (!l.length) { h.fijo = 0; avisar("No hay enemigos cerca", h); return; }
  h.fijo = l[(l.findIndex(o => o.id === h.fijo) + 1) % l.length].id;
}
const validoAtacar = (h, o) => o && atacable(o) && (enemigos(h, o) || (h.negar && negable(h, o))) && !oculto(o, h.team);
function humano(h, dt) {
  const { x, y, atk } = h.mando, ord = h.orden;
  if (h.portal > 0) return;
  if (h.tCanal > 0) { if (x || y || h.orden.mover || h.orden.atacar) h.tCanal = 0; else return; }
  if (x || y) { ord.mover = ord.atacar = null; caminar(h, x * 10, y * 10, dt); if (!atk) return; }
  if (ord.atacar && !validoAtacar(h, ord.atacar)) ord.atacar = null;
  if (ord.mover) {
    irA(h, ord.mover.x, ord.mover.y, dt);
    if (dist(h, ord.mover) < 2) ord.mover = null;
    return;
  }
  if (atk > 1) {   // los botones de "solo creeps" y "solo torre": lo demas se ignora
    ord.atacar = null;
    const o = atk === 2 ? objetivoCreep(h) : objetivoTorre(h);
    if (!o) return;
    if (enAlcance(h, o)) pegar(h, o);
    else if (!x && !y) irA(h, o.x, o.y, dt);
    return;
  }
  let o = ord.atacar;
  if (!o && atk) { const f = J.u.find(u => u.id === h.fijo); o = f && validoAtacar(h, f) && veEquipo(h.team, f) && dist(h, f) < 170 ? f : objetivoBoton(h); }
  if (!o && h.tInv <= 0 && h.auto !== false) o = cercano(h, h.rango, e => elegible(h, e));
  if (!o) return;
  if (enAlcance(h, o)) pegar(h, o);
  else if (!x && !y) irA(h, o.x, o.y, dt);
}
// todo lo que un jugador puede pedir, venga de aqui o de la red
function ejecutar(h, c, a) {
  if (!h || J.fin) return;
  if (c === "mando") { h.mando = { x: Math.max(-1, Math.min(1, +a[0] || 0)), y: Math.max(-1, Math.min(1, +a[1] || 0)), atk: Math.max(0, Math.min(3, a[2] | 0)) }; if (h.mando.atk) h.orden.mover = null; }
  else if (c === "mover") { if (!(h.portal > 0)) h.orden = { mover: { x: +a[0] || 0, y: +a[1] || 0 } }; }
  else if (c === "atacar") { const o = J.u.find(u => u.id === a); if (o && !(h.portal > 0)) { h.orden = { atacar: o }; if (enemigos(h, o)) h.fijo = o.id; } }
  else if (c === "cancelar") {
    if (h.portal > 0) { h.portal = 0; h.tp++; }   // si lo cancelas tu, el pergamino vuelve
  }
  else if (c === "tp") usarTp(h, a ? { x: +a[0] || 0, y: +a[1] || 0 } : null);
  else if (c === "senal") senalar(h, a[0], a[1], a[2], a[3]);
  else if (c === "fortificar") { if (!fortificar(h.team)) avisar("Fortificar aun no esta listo", h); }
  else if (c === "revivir") { if (!revivir(h)) avisar(J.t < h.rescate ? "Aun no puedes volver a revivir" : "No te alcanza para revivir", h); }
  else if (c === "blanco") { if (J.u.some(u => u.id === a)) h.fijo = a; }
  else if (c === "negar") h.negar = !h.negar;
  else if (c === "listoPrep") h.listoP = true;
  else if (c === "lanzar") { if (typeof a === "number") lanzar(h, a); else lanzar(h, a[0], { x: a[1], y: a[2] }); }
  else if (c === "aprender") aprender(h, a);
  else if (c === "comprar") { if (OBJETOS[a] && !comprar(h, a)) avisar(sinExistencias(h, a) || (h.oro < cotizar(h, a).precio ? "Todavia no te alcanza" : "No tienes espacio"), h); }
  else if (c === "vender") vender(h, a);
  else if (c === "usar") { if (typeof a === "number") usar(h, a); else usar(h, a[0], { x: a[1], y: a[2] }); }
  else if (c === "meta") { if (OBJETOS[a]) h.meta = a; }
  else if (c === "auto") h.auto = !!a;
  else if (c === "tropa") { const [ids, que, x] = a, o = que === "atacar" && J.u.find(u => u.id === x);
    for (const u of misTropas(h)) if (ids.includes(u.id)) u.orden = o ? { atacar: o } : que === "mover" ? { mover: { x: +x[0] || 0, y: +x[1] || 0 } } : u.orden; }
  else if (c === "fijar") fijarSiguiente(h);
  else if (c === "ordenar") { const [i, j] = a; [h.inv[i], h.inv[j]] = [h.inv[j], h.inv[i]]; }
  else if (c === "chat") decirChat(h, a[0], a[1]);
  else if (c === "rendir") {
    h.rinde = true;
    const humanos = J.heroes.filter(p => p.team === h.team && !p.bot), si = humanos.filter(p => p.rinde).length;
    if (si > humanos.length / 2) terminar(1 - h.team);
    else for (const p of J.heroes) if (p.team === h.team) avisar(h.nombre + " quiere rendirse (" + si + "/" + humanos.length + ")", p);
  }
}

// ------------------------------------------------------------ chat (lo que es para el equipo no sale en el globo, que lo veria el rival)
const LINEAS_FRASE = ["Voy arriba", "Voy al medio", "Voy abajo"];
// al empezar la preparacion los bots compran y avisan su linea
function prepararBots() {
  for (const h of J.heroes) if (h.bot) {
    botCompra(h);
    emit({ e: "chat", team: h.team, bando: h.team, de: h.id, n: h.nombre, s: LINEAS_FRASE[h.carril] });
  }
}
function decirChat(h, todos, s) {
  s = String(s).trim().slice(0, 60);
  if (!s || Date.now() - (h.tDijo || 0) < 500) return;   // reloj real: en la presentacion el de la partida no avanza
  h.tDijo = Date.now();
  // si dices a que linea vas, un bot de esa linea se cambia a la que quedo sola
  const linea = LINEAS_FRASE.indexOf(s);
  if (linea >= 0) {
    h.carril = linea;
    const equipo = J.heroes.filter(a => a.team === h.team), hay = c => equipo.filter(a => a.carril === c).length;
    const sola = [0, 1, 2].find(c => !hay(c)), bot = equipo.find(a => a.bot && a.carril === linea);
    if (sola !== undefined && bot) { bot.carril = sola; emit({ e: "chat", team: bot.team, bando: bot.team, de: bot.id, n: bot.nombre, s: "Entonces yo " + LINEAS_FRASE[sola].toLowerCase() }); }
  }
  if (todos) { h.habla = s.slice(0, 24); h.tHabla = 3; }
  // las frases de equipo que los bots entienden
  else if (s === "Ataquemos a Goo") { h.tSen = -9; senalar(h, 0, J.goo.x, J.goo.y + 20); }
  else if (s === "Regresa a base") { h.tSen = -9; senalar(h, 3, h.x, h.y); }
  emit({ e: "chat", team: todos ? -1 : h.team, bando: h.team, de: h.id, n: h.nombre, s });
}

// ------------------------------------------------------------ senales para el equipo
const SENALES = [["Atacar", "#ff4a3a"], ["Cuidado", "#ffd020"], ["Ayuda", "#40d0ff"], ["Retirada", "#d890ff"]];
// id: la senal puesta sobre una unidad (atacar a ese enemigo, o marcar a un companero)
function senalar(h, t, x, y, id) {
  if (!SENALES[t] || !Number.isFinite(x) || !Number.isFinite(y) || J.t - (h.tSen === undefined ? -9 : h.tSen) < 1.2) return;
  let u = id ? J.u.find(u => u.id === id && vivo(u) && veEquipo(h.team, u)) : null;
  if (u) { x = u.x; y = u.y; }
  let dice = SENALES[t][0];
  if (u && u.team !== h.team) {
    t = 0; dice = "Ataquen a " + (u.tipo === "heroe" ? u.nombre : u.jefe ? "Goo" : u.tipo === "torre" ? "la torre" : u.tipo === "base" ? "el cristal" : u.tipo === "cuartel" ? "la barricada" : "esa criatura");
    for (const b of J.heroes) if (b.bot && b.team === h.team) b.fijo = u.id;
  } else if (u && u.tipo === "heroe") dice = [u.nombre + ": ataca conmigo", "Cuiden a " + u.nombre, "Ayuden a " + u.nombre, u.nombre + ": retirate"][t];
  else if (u) u = null;
  h.tSen = J.t;
  J.senal[h.team] = { t, x, y, hasta: J.t + (t === 1 || t === 3 ? 5 : 10), de: h.id };
  emit({ e: "senal", t, x, y, id: u ? u.id : 0, team: h.team, n: h.nombre, dice });
  for (const b of J.heroes) if (b.bot && b.team === h.team && vivo(b) && Math.hypot(b.x - x, b.y - y) < [800, 230, 1100, 700][t]) { b.habla = t === 1 ? "Ojo!" : t === 3 ? "Atras!" : "Voy!"; b.tHabla = 2; }
}

// ------------------------------------------------------------ bots
// siguen su guia: compran el objeto entero si les alcanza, o la pieza que les falta
function botCompra(h) {
  const meta = COMPRAS[h.cls].find(id => !loTengo(h, id));
  if (!meta) return;
  if (comprar(h, meta)) return;
  const tengo = h.inv.filter(Boolean).map(x => x.id);
  const falta = id => {
    for (const c of OBJETOS[id].de || []) { const i = tengo.indexOf(c); if (i < 0) return falta(c); tengo.splice(i, 1); }
    return id;
  };
  const pieza = falta(meta);
  if (pieza !== meta && h.inv.filter(x => !x).length > 1) comprar(h, pieza);
  // mochila llena y sin poder avanzar: vende lo que no sirve para la meta
  else if (h.inv.every(Boolean) && h.oro >= cotizar(h, meta).precio * .7) {
    const i = h.inv.findIndex(x => !contiene(meta, x.id) && !COMPRAS[h.cls].includes(x.id));
    if (i >= 0) vender(h, i);
  }
}
function botMejora(h) {
  for (const i of [3, 0, 2, 1]) if (aprender(h, i)) break;
  h.inv.forEach((x, i) => {
    const a = x && OBJETOS[x.id].act;
    if (!a || h.cdo[x.id] > 0 || !vivo(h)) return;
    const rival = cercano(h, 110, e => e.tipo === "heroe");
    if (BOT_USA[a.t](h, rival && dist(h, rival) < 90 ? rival : null, a)) usar(h, i);
  });
  botCompra(h);
}
function botHabilidades(h, o, huye) {
  if (h.tCanal > 0) return;
  const rival = cercano(h, 110, e => e.tipo === "heroe");
  habs(h).forEach((s, i) => {
    const n = h.niv[i] - 1;
    if (n < 0 || h.hab[i] > 0 || h.mana < s.m[n] || s.t === "pasiva" || s.t === "orbe") return;
    if (s.t === "nuevo") return botNuevo(h, i, s, rival, huye, o);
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
// las torres de un bando que siguen en pie
const torresDe = team => [...J.est[team].t4, ...J.est[team].carril.flatMap(c => [c.t1, c.t2, c.t3])].filter(t => t.hp > 0);
// la torre propia en pie mas cercana a un punto
const torreCerca = (team, p, max) => torresDe(team).filter(t => dist(t, p) < max).sort((a, b) => dist(a, p) - dist(b, p))[0];
// un punto a cierta distancia de h, camino a su fuente
function haciaCasa(x, y, team, largo) { const f = fuente(team), d = Math.hypot(f.x - x, f.y - y) || 1; return { x: x + (f.x - x) / d * largo, y: y + (f.y - y) / d * largo }; }
// la linea por donde conviene empujar en equipo: la que tiene menos torres rivales
const carrilDebil = team => [1, 0, 2].map(k => ({ k, n: ["t1", "t2", "t3"].filter(t => J.est[1 - team].carril[k][t].hp > 0).length })).sort((a, b) => a.n - b.n)[0].k;
// alguien del otro bando pegandole a la base o a las torres de adentro
function amenaza(team) {
  const e = J.est[team], cerca = [e.base, ...e.t4, ...e.carril.map(c => c.t3)].filter(t => t.hp > 0);
  return J.u.find(u => u.team === 1 - team && (u.tipo === "heroe" || u.tipo === "creep") && vivo(u) && cerca.some(t => dist(u, t) < 120) && veEquipo(team, u));
}
// a donde ir cuando no hay nada a mano: el frente de su linea
function frenteDe(h, tropas) {
  const sentido = h.team ? -1 : 1;
  if (J.t > 600 || h.lv >= 10) {   // ya es hora de juntarse
    const peligro = amenaza(h.team);
    if (peligro) return { x: peligro.x, y: peligro.y };
  }
  const k = J.t > 660 ? carrilDebil(h.team) : h.carril;
  let s = null;
  for (const c of tropas) if (c.carril === k) { const a = avance(k, c.x, c.y); if (s === null || (a - s) * sentido > 0) s = a; }
  if (s === null) { const t = ["t1", "t2", "t3"].map(n => J.est[h.team].carril[k][n]).find(t => t.hp > 0); s = t ? avance(k, t.x, t.y) + sentido * 20 : h.team ? largoCarril[k] - 500 : 500; }
  const p = puntoCarril(k, s - sentido * 30), a = h.idx * 2.4;
  return { x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14 };
}
function bot(h, dt) {
  botMejora(h);
  if (h.portal > 0 || h.tCanal > 0) return;
  const dir = h.team ? -1 : 1, torresRival = torresDe(1 - h.team);
  const tropas = J.u.filter(u => u.tipo === "creep" && u.team === h.team && vivo(u));
  // ninguna torre enemiga sin al menos dos tropas delante
  const vivos = team => J.heroes.filter(p => p.team === team && vivo(p)).length;
  const falta = J.t > 1200 && vaGanando() === h.team ? 0 : vivos(h.team) > vivos(1 - h.team) + 1 || J.t > 780 ? 1 : 2;
  const torreQueMira = p => torresRival.find(t => dist(p, t) < t.rango + 14 && tropas.filter(c => dist(c, t) < t.rango).length < falta);
  if (h.hp < h.max * .55) usar(h, h.inv.findIndex(x => x && x.id === "pocion"));
  if (h.hp < h.max * [.27, .3, .33][J.dif]) h.huye = true;
  if (h.hp > h.max * .8) h.huye = false;
  if (h.huye) { botHabilidades(h, null, true); irA(h, casa(h).x, casa(h).y, dt); return; }
  const mira = torreQueMira(h);
  if (mira) { caminar(h, h.x - mira.x, h.y - mira.y, dt); return; }
  if (J.dif === 2) {   // en dificil esquivan las zonas marcadas
    const z = J.zonas.find(z => z.r && z.de.team !== h.team && z.t > .1 && Math.hypot(h.x - z.x, h.y - z.y) < z.r + 4);
    if (z) { caminar(h, (h.x - z.x || -dir) * 10, h.y - z.y, dt); return; }
  }
  const corazon = J.suelo.find(c => dist(h, c) < 150);
  if (corazon) { irA(h, corazon.x, corazon.y, dt); return; }
  const cosa = J.cosas.find(c => c.hay && c.k !== "vigia" && c.k !== "portal" && dist(h, c) < 150 && !torreQueMira(c));
  if (cosa && !cercano(h, 90, e => e.tipo === "heroe")) { irA(h, cosa.x, cosa.y, dt); return; }
  // lo que pidan los companeros con una senal
  const s = J.senal[h.team];
  if (s && J.t < s.hasta && s.de !== h.id) {
    const d = Math.hypot(h.x - s.x, h.y - s.y);
    if (s.t === 3) { if (d < 700) { const p = haciaCasa(h.x, h.y, h.team, 200); irA(h, p.x, p.y, dt); return; } }
    else if (s.t === 1) { if (d < 230) { const p = haciaCasa(s.x, s.y, h.team, 170); irA(h, p.x, p.y, dt); return; } }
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
  const meta = frenteDe(h, tropas), t = torreQueMira(meta);
  if (t) Object.assign(meta, haciaCasa(t.x, t.y, h.team, 106));
  if (Math.abs(h.x - meta.x) > 6 || Math.abs(h.y - meta.y) > 6) irA(h, meta.x, meta.y, dt);
}

// ------------------------------------------------------------ bucle de la partida
// quien va ganando: primero por edificios tumbados, despues por bajas
function vaGanando() {
  const puntos = t => J.u.filter(u => estructura(u) && u.team !== t && u.hp <= 0).length * 100 + J.heroes.reduce((a, h) => a + (h.team === t ? h.kills : 0), 0);
  return puntos(0) === puntos(1) ? -1 : puntos(0) > puntos(1) ? 0 : 1;
}
function oleada() {
  J.oleada++;
  const tarde = 1 + Math.min(.3, Math.max(0, J.t - 900) / 1500);   // desde el minuto 15 pegan un poco mas fuerte (la vida ya no)
  const n = Math.min(J.oleada, 30), extra = n * 2.5;
  const tarde2 = J.t > 1020 ? vaGanando() : -1;
  for (const team of [0, 1]) for (let k = 0; k < 3; k++) {
    const rival = J.est[1 - team].carril[k].cuartel.map(c => c.hp <= 0);   // sin barricada rival salen super tropas en esa linea
    const todas = J.est[1 - team].carril.every(c => c.cuartel.every(q => q.hp <= 0));
    const l = [[0], [0], [1]];
    if (J.oleada % 5 === 0) l.push([0, true]);
    if (rival[0]) l[0] = [0, true];   // las super tropas salen en lugar de una normal, no de mas
    if (rival[1]) l[2] = [1, true];
    if (todas) l[1] = [0, true];
    if (tarde2 === team) l.push([0, true], [1, true]);   // refuerzos para que la partida no se eternice
    // si en la linea ya se juntaron muchas tuyas, salen menos hasta que se despeje
    const vivas = J.u.reduce((a, u) => a + (u.tipo === "creep" && u.team === team && u.carril === k && u.hp > 0 ? 1 : 0), 0);
    l.slice(0, Math.max(1, 9 - vivas)).forEach(([rango, grande], i) => {
      const s = 250 - i * 12, p = puntoCarril(k, team ? largoCarril[k] - s : s), dx = [-9, 9, 0][i % 3], dy = [9, -9, 0][i % 3];
      const base = rango ? { spr: "shaman", fw: 12, fh: 15, hp: 120, dmg: 20, rango: 62, bala: team ? "#ff9060" : "#90c0ff", cad: 1.3 }
        : { spr: team ? "gnoll" : "rat", fw: team ? 12 : 16, fh: 15, hp: 165, dmg: 12, rango: 14, cad: 1 };
      const hp = (base.hp + extra) * (grande ? 1.7 : 1);
      unidad(Object.assign(base, { tipo: "creep", team, x: p.x + dx, y: p.y + dy, carril: k, desvio: dx, grande: !!grande, hp, dmg: (base.dmg + n * .3) * (grande ? 1.8 : 1) * tarde, vel: 38, dir: team ? -1 : 1, fijo: null, tFijo: 0 }));
    });
  }
}
function pensarTropa(u, dt) {
  let o = (u.tFijo -= dt) > 0 && u.fijo && atacable(u.fijo) && dist(u, u.fijo) < 80 ? u.fijo : null;
  // si ya perseguia a una neutral alborotada la sigue: eso es el pull
  if (!o) o = u.presa && atacable(u.presa) && u.presa.odio && dist(u, u.presa) < 80 ? u.presa : null;
  if (!o) o = buscar(u, Math.max(52, u.rango + 8), e => !e.jefe && (e.tipo !== "neutral" || e.odio) && (estructura(e) || recta(u.x, u.y, e.x, e.y)));
  u.presa = o && o.tipo === "neutral" ? o : null;
  if (o) { if (enAlcance(u, o)) pegar(u, o); else irA(u, o.x, o.y, dt); return; }
  // seguir su linea hasta el cristal rival
  const sentido = u.team ? -1 : 1, s = avance(u.carril, u.x, u.y) + sentido * 70;
  if (s > largoCarril[u.carril] - 40 || s < 40) { const b = J.est[1 - u.team].base; irA(u, b.x, b.y, dt); return; }
  const p = puntoCarril(u.carril, s);
  irA(u, p.x + u.desvio, p.y + u.desvio, dt);
}
// la cueva de Goo: mientras quede un heroe dentro, no se cura
const enCueva = h => celda(h.x, h.y) === "g" || dist(h, J.goo) < 135;
function pensarNeutral(u, dt) {
  if (u.bicho === "tormento") return;   // no se mueve: su onda va en mundo.js
  if (u.viaje) return;                  // Goo esta de mudanza (mundo.js)
  u.nace -= dt;
  const lejos = Math.hypot(u.x - u.hx, u.y - u.hy);
  let o = u.odio;
  if (o && (!vivo(o) || dist(u, o) > (u.jefe ? 210 : 85) || o.tInv > 0)) o = cercano(u, u.jefe ? 100 : 60, e => e.tipo === "creep" || (u.jefe && e.tipo === "heroe")) || null;
  if (u.jefe && u.golpeSalto) { saltoGoo(u, dt); return; }
  if (o && lejos < (u.jefe ? 105 : 135) && !u.vuelve) {     // Goo no se aleja de su guarida
    u.odio = o;
    if (u.bicho === "bat" || u.bicho === "spinner") u.as = esNoche() ? .35 : 0;   // cazan de noche
    if (!u.jefe && usarBicho(u, o, dt)) return;
    if (u.jefe) {
      if (!u.rugio) rugirGoo(u);
      if (u.carga > 0) { u.carga -= dt; return; }
      if (ataqueGoo(u, o, dt)) return;
    }
    if (enAlcance(u, o)) pegar(u, o); else irA(u, o.x, o.y, dt);
    return;
  }
  u.odio = null;
  const quedan = u.jefe && J.heroes.some(h => vivo(h) && enCueva(h));
  if (lejos > 1) { u.vuelve = true; const v = u.vel; u.vel = 46; irA(u, u.hx, u.hy, dt); u.vel = v; }
  else u.vuelve = false;
  if (quedan) u.vuelve = false;                                  // con intrusos en la cueva sigue peleando
  else if (!u.vuelve || !u.jefe) {
    u.hp = Math.min(u.max, u.hp + u.max * .25 * dt);
    if (u.jefe && u.hp >= u.max) { u.rugio = false; u.crias = 0; if (u.rabia) { u.rabia = false; u.cad = 1.2; u.dmg /= 1.25; } }
  }
}
function rugirGoo(u) {
  u.rugio = true; u.carga = 1.1; u.especial = 3;
  avisar("GOO RUGE!  Despertaste al jefe de las cloacas");
  emit({ e: "rugido", x: u.x, y: u.y }); emit({ e: "temblor", v: 1.1 });
  for (const r of [40, 75, 110]) emit({ e: "onda", x: u.x, y: u.y, r, c: "#80ff40" });
}
const zonaGoo = (u, x, y, r, dmg, t, veces = 1, extra = {}) => J.zonas.push(Object.assign({ id: J.sig++, x, y, r, c: "#80ff40", de: u, dmg, t, veces }, extra));
// ataques de jefe: reventon, escupitajos de acido, embestida y crias
function ataqueGoo(u, o, dt) {
  const fuerte = 1 + J.t / 1400;
  if ((u.pisoton -= dt) <= 0 && dist(u, o) < 75) {          // como en Shattered: se hincha y revienta el suelo
    u.pisoton = u.rabia ? 6 : 9; u.carga = 1.3;
    zonaGoo(u, u.x, u.y, 52, 300 * fuerte, 1.3, 1, { frena: .45, aturde: .8 });
    emit({ e: "sfx", n: "chargeup", x: u.x });
    return true;
  }
  if ((u.especial -= dt) > 0) return false;
  u.especial = u.rabia ? 3.6 : 5.5;
  const blancos = J.heroes.filter(h => vivo(h) && h.tInv <= 0 && dist(u, h) < 165).sort((a, b) => dist(u, a) - dist(u, b));
  if (!blancos.length) return false;
  u.turno = ((u.turno || 0) + 1) % 3;
  if (u.turno === 1) {                                       // escupe charcos que queman un rato
    for (const h of blancos.slice(0, 3)) zonaGoo(u, h.x, h.y, 24, 62 * fuerte, 1.1, 6);
    avisar("Goo escupe acido!"); emit({ e: "sfx", n: "puff", x: u.x }); u.carga = .5;
  } else if (u.turno === 2) {                                // embiste al mas lejano
    const h = blancos[blancos.length - 1], d = dist(u, h) || 1, largo = Math.min(d, 80);
    const x = u.x + (h.x - u.x) / d * largo, y = u.y + (h.y - u.y) / d * largo;
    if (!transitable(x, y)) return false;
    for (let k = 1; k <= 3; k++) zonaGoo(u, u.x + (x - u.x) * k / 3, u.y + (y - u.y) * k / 3, 22, 190 * fuerte, .9, 1, { aturde: k === 3 ? 1 : 0 });
    u.golpeSalto = { x, y, t: .9 }; emit({ e: "sfx", n: "chargeup", x: u.x });
  } else if ((u.crias || 0) < 6) {                           // se parte en crias
    for (const lado of [-18, 18]) {
      const x = transitable(u.x + lado, u.y + 6) ? u.x + lado : u.x;
      unidad({ tipo: "neutral", team: 2, spr: "goo", fw: 20, fh: 14, x, y: u.y + 6, hx: u.x, hy: u.y, hp: 320 * fuerte, max: 320 * fuerte, dmg: 24 * fuerte, rango: 16, r: 6, cad: 1.1, vel: 40, oro: 20, xp: 20, odio: o, camp: u.camp, vuelve: false, nace: .5 });
      u.crias = (u.crias || 0) + 1;
    }
    avisar("Goo se divide!"); emit({ e: "sfx", n: "puff", x: u.x });
  }
  return false;
}
function saltoGoo(u, dt) {
  const s = u.golpeSalto;
  if ((s.t -= dt) > 0) { u.tAtq = .2; return; }
  chispas(u.x, u.y - 8, "#80ff40", 18, 60);
  u.x = s.x; u.y = s.y; u.golpeSalto = null;
  emit({ e: "temblor", v: .5 }); emit({ e: "sfx", n: "blast", x: u.x }); chispas(u.x, u.y - 6, "#80ff40", 26, 90);
}
function pensarTorre(u) {
  const bueno = o => o && vivo(o) && o.team !== u.team && enAlcance(u, o) && !oculto(o, u.team);
  let o = J.heroes.find(h => h.team !== u.team && h.agresor > 0 && bueno(h)) || u.o;
  if (!bueno(o)) {
    if (J.t < u.tBusca) o = null;
    else { u.tBusca = J.t + .18 + (u.id % 5) * .02; o = cercano(u, u.rango, e => e.tipo === "creep") || cercano(u, u.rango, e => e.tipo === "heroe"); }
  }
  u.o = o;
  if (!o) return;
  const antes = u.cd;
  pegar(u, o);
  // fortificada (menos las tier 1): el mismo disparo va tambien a todos los demas enemigos a su alcance
  if (u.cd > antes && u.tier > 1 && J.fort && J.fort[u.team] > J.t)
    for (const e of J.u) if (e !== o && e.tipo !== "guarda" && !estructura(e) && atacable(e) && bueno(e)) disparar(u, e, u.dmg * (.93 + Math.random() * .14), u.team ? "#ff7060" : "#80d0ff");
}
const RELOJES = ["tDoble", "tArcana", "tMudo", "tVelo", "tArm", "tLocura", "tOveja", "tAire", "tBkb", "tSatanico", "tPipa", "tCorroe", "tEmbos", "tLinken", "tRompe", "tEspejo", "tBrisa", "tRafaga", "tFuerza", "tSenda", "tAguante", "tRacha", "tCanal", "tProvoca", "tMirada", "tEtereo", "tDesarme", "tCoraza", "tBrio", "tTotem", "tInvul", "tGiroCd", "tRenace", "golpe", "tAtq", "stun", "raiz", "tFreno", "tPrisa", "tGuardia", "tInv", "tEscudo", "tSello", "tDanado", "tGoo", "tFase", "tEspinas", "claro", "hierba"];
function actualizar(dt) {
  if (J.fin) return;
  if (J.prep > 0) {   // preparacion: compras y chat; termina antes si todas las personas estan listas
    J.prep -= dt;
    if (J.prep <= 0 || J.heroes.every(h => h.bot || h.listoP)) J.prep = 0;
    return;
  }
  if (J.intro > 0) { J.intro -= dt; return; }   // presentacion antes de empezar
  J.t += dt;
  reponer(dt);
  if (J.eraNoche !== undefined && J.eraNoche !== esNoche()) { avisar(esNoche() ? "Cae la noche: se ve mucho menos" : "Amanece"); emit({ e: "sfx", n: esNoche() ? "anochecer" : "amanecer" }); }
  J.eraNoche = esNoche();
  if ((J.prox -= dt) <= 0) { oleada(); J.prox = 30; }
  if (J.t >= J.minuto) { J.camps.forEach(poblar); J.minuto = J.minuto === 30 ? 60 : J.minuto + 60; }
  if (J.t >= J.proxGoo && !J.u.some(u => u.jefe && u.hp > 0)) { if (poblar(J.goo)) { avisar("Goo ha aparecido"); J.proxGoo = 1e9; } else J.proxGoo = J.t + 10; }
  // corazon de Goo en el suelo: el primero que pase se lo lleva
  for (const s of J.suelo) {
    s.t -= dt;
    const h = J.heroes.find(h => vivo(h) && dist(h, s) < 13);
    if (!h) continue;
    h.corazon = 300; s.t = 0;
    emit({ e: "sfx", n: "mastery" }); emit({ e: "onda", x: s.x, y: s.y, r: 30, c: "#e03050" });
    avisar(h.nombre + " recogio el Corazon de Goo");
  }
  J.suelo = J.suelo.filter(s => s.t > 0);
  efectosPasivos(dt);
  actualizarRasgos(dt);
  actualizarPoderes(dt);
  actualizarPoderes2(dt);
  actualizarObjetos2(dt);
  actualizarMundo(dt);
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
      // hacia donde va (para saber si se esta escapando)
      if (u.px !== undefined && Math.hypot(u.x - u.px, u.y - u.py) < 12) { u.vx += ((u.x - u.px) / dt - u.vx) * .15; u.vy += ((u.y - u.py) / dt - u.vy) * .15; }
      u.px = u.x; u.py = u.y;
      u.agresor -= dt; u.tHabla -= dt;
      for (let i = 0; i < 4; i++) u.hab[i] = Math.max(0, u.hab[i] - dt * (u.tArcana > 0 ? 1.6 : 1));
      const renta = (2 + [0, 1.2, 3][ventaja(u)]) * dt;
      u.oro += renta; u.ganado += renta;
      if (u.corazon > 0) u.corazon = Math.max(0, u.corazon - dt);
      for (const k in u.cdo) u.cdo[k] = Math.max(0, u.cdo[k] - dt);
      if (u.muerto > 0) {
        if (u.bot) { botMejora(u); if (J.dif && J.est[u.team].carril.some(c => c.t3.hp <= 0) && J.est[u.team].base.alerta > J.t - 4) revivir(u); }
        if ((u.muerto -= dt) <= 0) { u.muerto = 0; u.hp = u.max; u.mana = u.maxMana; Object.assign(u, casa(u)); if (u.tp < 3) u.tp++; u.huye = false; u.orden = {}; if (u.cls === "hechicero") { u.tRevivio = J.t + 60; recalcular(u); } }
        continue;
      }
      if (u.tragado) continue;                                            // dentro de Goo no hace nada (ver viajeGoo)
      if (muro(celda(u.x, u.y))) Object.assign(u, aSuelo(u.x, u.y));   // por si algo lo metio en una pared
      const enCasa = enFuente(u, u.team);
      if (enFuente(u, 1 - u.team)) { herir(u, u.max * .3 * dt, null); if (u.muerto > 0) continue; }
      if (u.cls === "cleric") for (const a of J.heroes) if (a.team === u.team && vivo(a) && dist(u, a) < 70 && a.hp < a.max) { const c = Math.min(a.max - a.hp, 4 * dt); a.hp += c; u.cur += c; }
      u.hp = Math.min(u.max, u.hp + (enCasa ? u.max * .15 : 3 + u.regenVida) * dt);
      u.mana = Math.min(u.maxMana, u.mana + (enCasa ? u.maxMana * .2 : 3.5 + u.regenMana) * dt);
      if (u.cura > 0) { u.cura -= dt; u.hp = Math.min(u.max, u.hp + 52 * dt); }
      if (u.hierba > 0) u.hp = Math.min(u.max, u.hp + 15 * dt);
      if (u.claro > 0) { if (u.tDanado > 0) u.claro = 0; else u.mana = Math.min(u.maxMana, u.mana + 15 * dt); }
      if (u.portal > 0 && u.stun > 0) u.portal = 0;
      if (u.portal > 0 && (u.portal -= dt) <= 0) { chispas(u.x, u.y - 8, "#80d0ff", 16); const d = u.destino || casa(u); Object.assign(u, aSuelo(d.x, d.y)); u.destino = null; chispas(u.x, u.y - 8, "#80d0ff", 16); u.orden = {}; }
      if (!u.bot) revisarFijo(u);
      if (u.stun <= 0 && !forzado(u, dt)) (u.bot ? bot : humano)(u, dt);
    } else if (u.hp > 0 && u.stun <= 0 && !forzado(u, dt)) {
      if (u.tipo === "tropa") pensarDominado(u, dt);
      else if (u.tipo === "neutral") pensarNeutral(u, dt);
      else if (u.tipo === "creep") pensarTropa(u, dt);
      else if (u.tipo === "torre") pensarTorre(u);
    }
  }
  // que las tropas no se amontonen
  const tropas = J.u.filter(u => (u.tipo === "creep" || u.tipo === "neutral" || u.tipo === "tropa") && u.hp > 0);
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
      if (o) { golpear(b.de, o, b.dmg, b.magia); if (b.veneno && vivo(o)) o.ven = { t: 4, acum: 0, dps: b.veneno, de: b.de }; chispas(b.x, b.y, b.c, 10); }
      if (o || b.resta <= 0) b.fuera = true;
      b.a = Math.atan2(b.dy, b.dx);
      continue;
    }
    if (!vivo(b.o)) { b.fuera = true; continue; }
    const dx = b.o.x - b.x, dy = b.o.y - 8 - b.y, d = Math.hypot(dx, dy);
    b.a = Math.atan2(dy, dx);
    if (d < 6) {
      b.fuera = true;
      if (b.de.tipo === "heroe") golpear(b.de, b.o, b.dmg, b.magia); else { herir(b.o, b.dmg, b.de); golpeBicho(b.de, b.o); }
      if (b.frena && vivo(b.o)) frenar(b.o, b.frena, 2.5);
      if (b.aturde && vivo(b.o) && !inmune(b.o)) { b.o.stun = Math.max(b.o.stun, b.aturde * (1 - (b.o.tenaz || 0))); b.o.pend = null; }
      if (b.veneno && vivo(b.o)) b.o.ven = { t: 4, acum: 0, dps: b.veneno, de: b.de };
      chispas(b.x, b.y, b.c, 8);
    } else { const p = Math.min(d, b.v * dt); b.x += dx / d * p; b.y += dy / d * p; }
  }
  J.balas = J.balas.filter(b => !b.fuera);
  J.u = J.u.filter(u => !((u.tipo === "creep" || u.tipo === "neutral" || u.tipo === "tropa" || u.tipo === "guarda") && u.hp <= 0));
}
