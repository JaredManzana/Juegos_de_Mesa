// Shattered Knight: la simulación del juego. Solo corre en quien creó la sala (o en solitario); los demás reciben fotos (red.js)
"use strict";

let J = null;                                  // partida en curso
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

// paleta compartida: las balas viajan por la red con el número de su color
const PAL = ["#ffffff"];
(function () {
  const ver = c => { if (c && !PAL.includes(c)) PAL.push(c); };
  for (const a of Object.values(ARMAS)) ver(a.color);
  for (const e of Object.values(ENEMIGOS)) if (e.disp) ver(e.disp[4]);
  for (const j of Object.values(JEFES)) { ver(j.color); for (const a of j.ataques) ver(a.color); }
  for (const a of Object.values(ARMAS)) { ver(a.color); if (a.charco) ver("#ff6a20"); }
  ["#7fe8ff", "#ff7a28", "#ffe070", "#ffd860", "#ff3050", "#60e8ff"].forEach(ver);
})();
const palIdx = c => Math.max(0, PAL.indexOf(c));
const ESTILOS = ["orbe", "flecha", "fuego", "rayo", "hielo", "veneno", "sombra", "hueso", "sangre", "onda", "shuriken", "meteoro", "hacha", "dardo", "roca", "telarana", "gas", "corazon", "cristal", "bomba", "molotov", "granada", "cuchillo", "arpon", "gravedad", "bumeran"];
const estiloIdx = s => Math.max(0, ESTILOS.indexOf(s));

function ev(tipo, x, y, a, b) { J.ev.push([tipo, Math.round(x), Math.round(y), a === undefined ? 0 : a, b === undefined ? 0 : b]); }
const sfx = (n, x, y) => ev("sfx", x || 0, y || 0, n);

// ------------------------------------------------------------ crear partida y pisos
function modsBase() {
  return { dano: 0, cad: 0, vel: 0, crit: 0, perfora: 0, coste: 0, vamp: 0, iman: 0, botin: 0, quema: 0, multi: 0, estalla: 0, sanaSala: 0, aura: 0, regen: 0, melee: 0, magia: 0, alcance: 0 };
}
function nuevoJugador(info, idx) {
  const h = HEROES.find(x => x.id === info.heroe) || HEROES[0], mj = info.mejoras || {};
  const lv = k => clamp(+mj[k] || 0, 0, 6);
  const m = modsBase(); Object.assign(m, { melee: 0, magia: 0, alcance: 0 }); for (const k in h.mod) m[k] += h.mod[k];
  const ini = INICIOS[Math.max(0, Math.min(3, info.ini | 0))], cr = J.mut && J.mut.has("cristal"); if (cr) m.dano += .5;
  m.dano += .03 * lv("dano"); m.suerte = .08 * lv("suerte");
  const p = {
    id: J.idc++, pid: info.pid, nombre: info.nombre || "Héroe", heroe: h.id, idxHeroe: HEROES.indexOf(h), x: 0, y: 0, vx: 0, vy: 0, dir: 0, mov: 0, quieto: 0,
    hp: Math.round((h.hp + 8 * lv("hp")) * (cr ? .6 : 1)), arm: h.arm + 6 * lv("arm"), en: h.en + 20 * lv("en") + (ini.en || 0), oro: 40 * lv("oro"),
    armas: ini.armas ? ini.armas.map(id => ({ id, r: 0, suf: null })) : [{ id: h.arma, r: 0, suf: null }, h.arma2 ? { id: h.arma2, r: 0, suf: null } : null], sel: 0, mods: m, reliquias: [],
    cdAtq: 0, cdHab: 0, habIdx: Math.max(0, Math.min(2, info.hab | 0)), skin: Math.max(0, Math.min(6, info.skin | 0)), cdHabMax: (h.habs[Math.max(0, Math.min(2, info.hab | 0))] || h.hab).cd, inv: 0, golpeT: 0, sinGolpe: 0, caido: false, revT: 0, invis: 0, critSig: false, furia: 0, furiaT: 0, dash: null,
    kills: 0, dano: 0, jefes: 0, input: { mx: 0, my: 0, aim: null, fuego: false, hab: 0, swap: 0, inter: 0 }, ult: { hab: 0, swap: 0, inter: 0 }, regenT: 0, ranura: idx,
  };
  p.hpMax = p.hp; p.armMax = p.arm; p.enMax = p.en;
  return p;
}
function nuevaPartida(cfg) {
  J = { t: 0, dif: cfg.dif, d: DIFICULTADES[cfg.dif], semilla: cfg.semilla, jug: [], en: [], bal: [], pk: [], prop: [], zon: [], ev: [], idc: 1, piso: 0, fin: null, stats: { jefes: 0, kills: 0 }, pj: null, transicion: 0, mut: new Set(cfg.mut || []) };
  cfg.jugadores.forEach((info, i) => J.jug.push(nuevoJugador(info, i)));
  J.pj = porJugadores(J.jug.length); if (J.mut.has("horda")) J.pj.cant *= 1.4;
  nuevoPiso(1);
  return J;
}
const biomaDe = piso => BIOMAS[Math.floor((piso - 1) / 3) % BIOMAS.length];
const esPisoJefe = piso => piso % 3 === 0;

function nuevoPiso(piso) {
  J.piso = piso; J.en = []; J.bal = []; J.pk = []; J.prop = []; J.zon = [];
  J.bioma = biomaDe(piso); J.jefe = esPisoJefe(piso);
  if (J.d.rush) { const ord = RUSH_ORDEN(), k = (piso - 1) % ord.length; J.rushId = ord[k]; J.bioma = BIOMAS.find(b => b.jefes.includes(J.rushId)); J.jefe = true; }
  J.mapa = generarPiso((J.semilla * 7919 + piso * 104729) >>> 0, piso, J.jefe);
  const m = J.mapa, R = m.seed, ini = m.inicio;
  J.jug.forEach((p, i) => {
    p.x = (ini.cx + (i % 2) * 1.5 - .75) * T + 8; p.y = (ini.cy + (i >> 1) * 1.5 - .5) * T + 8; p.vx = p.vy = 0; p.dash = null;
    if (p.caido) { p.caido = false; p.hp = Math.ceil(p.hpMax * .4); }
    if (piso > 1) { p.hp = Math.min(p.hpMax, p.hp + p.hpMax * .15); p.arm = p.armMax; }
    p.sala = -1;
  });
  ini.estado = 2;
  if (J.d.rush) {   // 17-12-2026: antes aparecías ya dentro de la sala del jefe; ahora en la sala de al lado (despejada) para respirar y prepararte
    const ij = m.salas.findIndex(q => q.tipo === "jefe"), sj = m.salas[ij], sv = ij > 0 ? m.salas[ij - 1] : null;
    if (sv) { sv.estado = 2; sv.olas = 0; J.jug.forEach((p, i) => { p.x = (sv.cx + (i % 2) * 1.5 - .75) * T + 8; p.y = (sv.cy + (i >> 1) * 1.5 - .5) * T + 8; }); ev("msg", sv.cx * T, sv.cy * T - 20, "¡Avalancha! Jefe " + piso + " · prepárate, el jefe está en la sala de al lado"); }
    else if (sj) { J.jug.forEach((p, i) => { p.x = (sj.cx + (i % 2) * 2 - 1) * T + 8; p.y = (sj.y + sj.h - 3 + (i >> 1)) * T; }); ev("msg", sj.cx * T, sj.cy * T, "¡Avalancha! Jefe " + piso); }
  }
  for (const s of m.salas) {
    if (s.tipo === "combate" || s.tipo === "jefe") {
      s.olas = s.tipo === "jefe" ? 1 : (piso < 3 ? R.int(1, 2) : R.int(2, 3)); s.ola = 0; s.t = 0;
      const nb = s.tipo === "jefe" ? R.int(2, 4) : R.int(3, 7);
      for (let k = 0; k < nb; k++) {
        const x = R.int(s.x + 1, s.x + s.w - 2), y = R.int(s.y + 1, s.y + s.h - 2);
        if (m.tiles[y * m.W + x] === 1 && Math.hypot(x - s.cx, y - s.cy) > 3 && !(Math.abs(x - s.cx) < 2)) J.prop.push({ id: J.idc++, k: "barril", x: x * T + 8, y: y * T + 8, hp: 10, expl: R() < .25, v: R.int(0, 2) });
      }
      // pasto alto que se pisa y se rompe, repartido por toda la sala
      const np = R.int(10, 22) * (s.suelo === 5 ? 2.4 : 1) | 0;
      for (let k = 0; k < np; k++) { const x = R.int(s.x + 1, s.x + s.w - 2), y = R.int(s.y + 1, s.y + s.h - 2), i = y * m.W + x;
        if (m.tiles[i] === 1 && !m.agua.has(i) && !s.doors.some(d => Math.abs(d[0] - x) < 3 && Math.abs(d[1] - y) < 3) && !J.prop.some(o => o.k !== "pasto" && Math.abs(o.x - x * T - 8) < 9 && Math.abs(o.y - y * T - 8) < 9)) J.prop.push({ id: J.idc++, k: "pasto", x: x * T + 8 + R.int(-3, 3), y: y * T + 8 + R.int(-3, 3), v: R.int(0, 1) }); }
      if (s.tipo === "combate") for (let k = (R.int(1, 2) + (piso > 2 ? 1 : 0)) * (m.tema === "trampas" ? 2 : 1); k > 0; k--) {     // trampas
        let x, y, i, tries = 0; do { x = R.int(s.x + 2, s.x + s.w - 3); y = R.int(s.y + 2, s.y + s.h - 3); i = y * m.W + x; } while (++tries < 14 && (m.agua.has(i) || m.tiles[i] !== 1 || Math.hypot(x - s.cx, y - s.cy) <= 3 || s.doors.some(d => Math.abs(d[0] - x) < 4 && Math.abs(d[1] - y) < 4)));
        if (m.tiles[i] === 1 && !m.agua.has(i) && Math.hypot(x - s.cx, y - s.cy) > 3 && !s.doors.some(d => Math.abs(d[0] - x) < 4 && Math.abs(d[1] - y) < 4) && !J.prop.some(o => (o.k === "pincho" || o.k === "trampa") && Math.abs(o.x - x * T) < 24 && Math.abs(o.y - y * T) < 24)) {
          if (R() < .35) J.prop.push({ id: J.idc++, k: "pincho", x: x * T + 8, y: y * T + 8, ph: R() * 3.2, st: 0 });
          else J.prop.push({ id: J.idc++, k: "trampa", tipo: R.pick(TRAMPAS_BIOMA[J.bioma.id] || ["veneno"]), x: x * T + 8, y: y * T + 8, st: 0, tm: 0 });
        }
      }
    }
    if (s.tipo === "inicio" || s.tipo === "tesoro" || s.tipo === "altar" || s.tipo === "fuente") for (let k = 0; k < 6; k++) { const x = R.int(s.x + 1, s.x + s.w - 2), y = R.int(s.y + 1, s.y + s.h - 2), i = y * m.W + x; if (m.tiles[i] === 1 && !m.agua.has(i) && Math.hypot(x - s.cx, y - s.cy) > 2.5 && !s.doors.some(d => Math.abs(d[0] - x) < 3 && Math.abs(d[1] - y) < 3)) J.prop.push(k < 2 ? { id: J.idc++, k: "barril", x: x * T + 8, y: y * T + 8, hp: 10, expl: false, v: R.int(0, 2) } : { id: J.idc++, k: "pasto", x: x * T + 8, y: y * T + 8, v: R.int(0, 1) }); }
    if (s.tipo === "tesoro") J.prop.push({ id: J.idc++, k: "cofre", x: s.cx * T + 8, y: s.cy * T + 8, e: 0, r: rarezaAzar(2.2) });
    if (s.tipo === "fuente") J.prop.push({ id: J.idc++, k: "fuente", x: s.cx * T + 8, y: s.cy * T + 8, cargas: 2 + J.jug.length });
    if (s.tipo === "altar") {
      const n = 3 + (J.jug.length > 2 ? 1 : 0), ids = [];
      while (ids.length < n) { const r = R.pick(RELIQUIAS); if (!ids.includes(r.id)) ids.push(r.id); }
      ids.forEach((rid, i) => J.prop.push({ id: J.idc++, k: "reliquia", x: (s.cx + (i - (n - 1) / 2) * 3) * T + 8, y: s.cy * T + 8, rel: rid }));
    }
    if (s.tipo === "tienda") {
      const fx = (i, n) => (s.cx + (i - (n - 1) / 2) * 3) * T + 8;
      J.prop.push({ id: J.idc++, k: "comerciante", x: s.cx * T + 8, y: (s.cy - 3) * T + 8 });
      for (let i = 0; i < 2; i++) { const w = armaAzar(R, piso, 1.5); J.prop.push({ id: J.idc++, k: "arma", x: fx(i, 4), y: (s.cy - 1) * T + 8, arma: w, precio: Math.round((34 + piso * 5) * (1 + w.r * .8)) }); }
      const ra = []; while (ra.length < 2) { const r = R.pick(RELIQUIAS); if (!ra.includes(r.id)) ra.push(r.id); }
      ra.forEach((rid, i) => J.prop.push({ id: J.idc++, k: "reliquia", x: fx(i + 2, 4), y: (s.cy - 1) * T + 8, rel: rid, precio: 60 + piso * 7 }));
      J.prop.push({ id: J.idc++, k: "pocion", x: fx(0, 4), y: (s.cy + 2) * T + 8, tipo: "hp", precio: 26 + piso * 3 });
      J.prop.push({ id: J.idc++, k: "pocion", x: fx(1, 4), y: (s.cy + 2) * T + 8, tipo: "en", precio: 20 + piso * 2 });
      J.prop.push({ id: J.idc++, k: "pocion", x: fx(2, 4), y: (s.cy + 2) * T + 8, tipo: "arm", precio: 22 + piso * 2 });
      J.prop.push({ id: J.idc++, k: "yunque", x: fx(3, 4), y: (s.cy + 2) * T + 8, precio: 45 + piso * 8 });
    }
  }
  ev("piso", 0, 0, piso, J.bioma.id);
}
const TRAMPAS_BIOMA = { alcantarillas: ["veneno", "veneno", "alarma", "rayo"], prision: ["alarma", "teleport", "fuego", "veneno"], cuevas: ["hielo", "rayo", "veneno", "teleport"], ciudad: ["fuego", "rayo", "teleport", "alarma"], salones: ["fuego", "fuego", "veneno", "teleport", "alarma"] };
function dispararTrampa(o) {
  const dm = 1 + J.piso * .12;
  const quien = (r, f) => { for (const q of J.jug) if (!q.caido && Math.hypot(q.x - o.x, q.y - o.y) < r) f(q, "j"); for (const e of J.en) if (!e.muerto && e.nace <= 0 && !e.def.vuela && Math.hypot(e.x - o.x, e.y - o.y) < r + e.r) f(e, "e"); };
  if (o.tipo === "fuego") { ev("boom", o.x, o.y, 22); sfx("burning", o.x, o.y); sfx("blast", o.x, o.y, .5); o.tm = 1.2; quien(24, (q, t) => t === "j" ? danarJugador(q, 12 * dm, o.x, o.y, "quemar") : danarEnemigo(q, 26 * dm, null, false, "quemar")); }
  else if (o.tipo === "veneno") { sfx("gas", o.x, o.y); o.tm = 4.5; o.tick = 0; }
  else if (o.tipo === "hielo") { sfx("snd_shatter", o.x, o.y); sfx("snd_crystal", o.x, o.y, .7); o.tm = 1.5; ev("onda", o.x, o.y, 34, palIdx("#b0ecff")); quien(34, (q, t) => t === "j" ? (q.lento = 3.2, danarJugador(q, 4 * dm, o.x, o.y)) : danarEnemigo(q, 8 * dm, null, false, "congelar")); }
  else if (o.tipo === "rayo") { sfx("snd_lightning", o.x, o.y); ev("shake", 0, 0, 3); o.tm = .8; quien(36, (q, t) => t === "j" ? danarJugador(q, 14 * dm, o.x, o.y) : danarEnemigo(q, 30 * dm, null, false)); }
  else if (o.tipo === "teleport") { sfx("teleport", o.x, o.y); o.tm = 1; const s = salaEn(J.mapa, Math.floor(o.x / T), Math.floor(o.y / T));
    quien(20, q => { if (!s) return; for (let i = 0; i < 30; i++) { const x = (s.x + 1 + Math.random() * (s.w - 2)) * T, y = (s.y + 1 + Math.random() * (s.h - 2)) * T; if (!bloqueado(x, y) && !bloqueado(x + 5, y) && !bloqueado(x - 5, y) && !bloqueado(x, y + 5) && !bloqueado(x, y - 5) && Math.hypot(x - o.x, y - o.y) > 50) { ev("puff", q.x, q.y, 0); q.x = x; q.y = y; ev("puff", x, y, 0); break; } } }); }
  else if (o.tipo === "alarma") { sfx("alert", o.x, o.y); sfx("bell", o.x, o.y, .6); o.tm = 1; ev("shake", 0, 0, 2); const s = salaEn(J.mapa, Math.floor(o.x / T), Math.floor(o.y / T)); const tipos = J.bioma.enem.slice(0, 4);
    for (let i = 0; i < 2 + (J.piso > 4 ? 1 : 0) + (J.jug.length > 2 ? 1 : 0); i++) { const t = tipos[(Math.random() * tipos.length) | 0], a = Math.random() * TAU; const x = o.x + Math.cos(a) * 26, y = o.y + Math.sin(a) * 26; if (!bloqueado(x, y)) crearEnemigo(t, x, y, { sala: s ? s.id : undefined }); } }
  o.st = 1;
}
function actualizarTrampas(dt) {
  for (const o of J.prop) {
    if (o.k !== "trampa" || o.muerto) continue;
    if (o.st === 0) { for (const q of J.jug) if (!q.caido && !q.dash && Math.hypot(q.x - o.x, q.y + 4 - o.y) < 7) { dispararTrampa(o); break; } }
    else if (o.st === 1) {
      o.tm -= dt;
      if (o.tipo === "veneno") { o.tick -= dt; if (o.tick <= 0) { o.tick = .5; const dm = 1 + J.piso * .1;
        for (const q of J.jug) if (!q.caido && Math.hypot(q.x - o.x, q.y - o.y) < 28) { danarJugador(q, 3 * dm, o.x, o.y, "lento"); }
        for (const e of J.en) if (!e.muerto && !e.jefe && e.nace <= 0 && Math.hypot(e.x - o.x, e.y - o.y) < 28 + e.r) danarEnemigo(e, 5 * dm, null, false, "veneno"); } }
      if (o.tm <= 0) { o.st = 2; o.tm = 7; }
    } else { o.tm -= dt; if (o.tm <= 0) o.st = 0; }
  }
}
// rarezas (17-12-2026, «siempre te dan un arma legendaria»): casi todo común o raro; lo épico cuesta y lo legendario es una rareza. Sube MUY poco con el piso.
function rarezaArma(sesgo, piso, suerte) {
  const s = (sesgo || 1) * (1 + (suerte || 0)), pf = Math.min(piso || 1, 40);
  const p3 = Math.min(.05, (.012 + .0009 * pf) * s), p2 = Math.min(.16, (.06 + .0028 * pf) * s), p1 = Math.min(.38, (.25 + .0025 * pf) * s);
  const r = Math.random(); return r < p3 ? 3 : r < p3 + p2 ? 2 : r < p3 + p2 + p1 ? 1 : 0;
}
function rarezaAzar(sesgo, suerte) { return rarezaArma(sesgo, J ? J.piso : 1, suerte); }
function armaAzar(R, piso, sesgo) {
  const todas = Object.keys(ARMAS), dist_ = Math.random() < .5, lista = todas.filter(k => (ARMAS[k].tipo === "melee") === !dist_);
  const id = R ? R.pick(lista) : lista[(Math.random() * lista.length) | 0];
  const rar = rarezaArma(sesgo, piso);
  return { id, r: rar, suf: rar >= 1 && Math.random() < .6 ? SUFIJOS[(Math.random() * SUFIJOS.length) | 0].id : null };
}

// ------------------------------------------------------------ colisiones con el mapa
function bloqueadoT(x, y) { return esSolido(J.mapa, Math.floor(x / T), Math.floor(y / T)); }
const SOLIDOS = { barril: 6, cofre: 7, yunque: 7, fuente: 8, comerciante: 7 };
function bloqProp(x, y) { for (const o of J.prop) { const rr = SOLIDOS[o.k]; if (rr && !o.muerto && Math.abs(o.x - x) < rr && Math.abs(o.y - y) < rr) return true; } return false; }
function mover(o, dx, dy, r) {
  const esJ = o.jugador || o.pid !== undefined, libre = esJ && bloqProp(o.x, o.y) ? false : esJ;   // los jugadores chocan con barriles y cofres (salvo si ya nacieron pegados)
  const bloqueado = libre ? (x, y) => bloqueadoT(x, y) || bloqProp(x, y) : bloqueadoT;
  if (dx) { const nx = o.x + dx, sg = Math.sign(dx), c = (yy) => bloqueado(nx + sg * r, yy);
    if (!c(o.y - r * .6) && !c(o.y + r * .6)) o.x = nx;
    else { o.chocaX = true; if (o.jugador || o.pid !== undefined) { const a = c(o.y - r * .6), b2 = c(o.y + r * .6); if (a !== b2 && !c(o.y + (a ? 3 : -3) * 1)) { o.y += (a ? 1 : -1) * Math.min(Math.abs(dx) * .9 + .3, 1.2); } } } }
  if (dy) { const ny = o.y + dy, sg = Math.sign(dy), c = (xx) => bloqueado(xx, ny + sg * r);
    if (!c(o.x - r * .6) && !c(o.x + r * .6)) o.y = ny;
    else { o.chocaY = true; if (o.jugador || o.pid !== undefined) { const a = c(o.x - r * .6), b2 = c(o.x + r * .6); if (a !== b2 && !c(o.x + (a ? 3 : -3))) { o.x += (a ? 1 : -1) * Math.min(Math.abs(dy) * .9 + .3, 1.2); } } } }
}
const bloqueado = bloqueadoT;
const vivos = () => J.jug.filter(p => !p.caido);

// ------------------------------------------------------------ daño
function danarJugador(p, d, x, y, efecto) {
  if (J.god) return;
  if (p.caido || p.inv > 0 || J.fin) return;
  d = Math.max(1, Math.round(d));
  p.sinGolpe = 0; p.golpeT = .25; p.inv = .55;
  if (p.arm > 0) { const a = Math.min(p.arm, d); p.arm -= a; d -= a; }
  if (d > 0) p.hp -= d;
  ev("num", p.x, p.y - 8, Math.round(d || 1), 2); sfx(p.arm > 0 || d === 0 ? "hit_parry" : "hurt", p.x, p.y);
  ev("shake", 0, 0, 2);
  if (efecto === "quemar") p.quemar = 3; else if (efecto === "lento") p.lento = 2.5;
  if (p.hp <= 0) { p.hp = 0; p.caido = true; p.revT = 0; p.timerCaido = 45; ev("caido", p.x, p.y, p.id); sfx("death", p.x, p.y); comprobarFin(); }
}
const MAT = { skeleton: "bone", undead: "bone", guard: "metal", crystal: "metal", dm200: "metal", golem: "stone", statue: "stone", slime: "slime", swarm: "bug", bee: "bug", spinner: "bug", crab: "bug", scorpio: "bug", wraith: "ghost", necromancer: "ghost", succubus: "ghost", fire_elemental: "fire", elemental: "fire" };
const VOZ = { rat: "voz_rat", gnoll: "voz_dog", brute: "voz_dog", ripper: "voz_dog", bat: "voz_bat", ghoul: "voz_dog", gnoll_guard: "voz_dog", monk: "voz_dog" };
function sonidoDanoEnemigo(e, fuerte) { if (e.jefe) { sfx("jv_" + (e.def.fam || "bestia") + "_hit", e.x, e.y, fuerte ? .75 : .5); if (Math.random() < .12) sfx("jv_" + (e.def.fam || "bestia") + "_roar", e.x, e.y, .35); return; } const m = MAT[e.tipo] || "flesh"; sfx("hit_" + m, e.x, e.y, fuerte ? .7 : .5); if (VOZ[e.tipo] && Math.random() < .3) sfx(VOZ[e.tipo], e.x, e.y, .45); }
function danarEnemigo(e, d, p, crit, tipoEfecto) {
  if (e.muerto || e.nace > 0 || e.invul) return;
  if (e.jefe) {
    if (e.cana) { d *= 1.35; e.cana.rec += d; if (e.cana.rec > e.hpMax * .045) interrumpirCanal(e); }
    if (e.escudo > 0) { d = absorberEscudo(e, d); if (d <= 0.01) return; }
  }
  if (J.ejecutaMin && !e.jefe && e.hp / e.hpMax < J.ejecutaMin) d = e.hp + 1;
  e.hp -= d; e.golpe = .12; if (p) p.dano += d;
  ev("num", e.x, e.y - e.r - 4, Math.round(d), crit ? 1 : 0); if (e.hp > 0) sonidoDanoEnemigo(e, crit || d > 40);
  { const q = p ? Math.atan2(e.y - p.y, e.x - p.x) : Math.random() * TAU; ev("golpe", e.x, e.y, Math.round(q * 100), (crit ? 1 : 0) + (d > 40 ? 2 : 0) + (tipoEfecto === "quemar" ? 4 : tipoEfecto === "congelar" ? 8 : tipoEfecto === "veneno" ? 16 : 0)); }
  if (e.jefe) e.flash = .08;
  if (tipoEfecto === "quemar") e.burn = 3; else if (tipoEfecto === "congelar") e.lento = 2.2; else if (tipoEfecto === "veneno") e.veneno = 4; else if (tipoEfecto === "sangrar") e.sangra = 4.5;
  if (e.hp <= 0) matar(e, p);
  else if (e.def && e.def.ia === "cuerpo" && !e.agro) e.agro = true;
}
const ENEMIGOS_IDX = Object.keys(ENEMIGOS);
function matar(e, p) {
  if (e.muerto) return; e.muerto = true;
  J.stats.kills++;
  if (!J.demo) { J.combo = (J.combo || 0) + 1; J.comboT = 3.2; if (J.combo % 8 === 0) { ev("msg", e.x, e.y - 16, "¡Combo x" + J.combo + "!"); for (let i = 0; i < 3; i++) soltar("oro", e.x, e.y, 2 + Math.floor(J.combo / 8) * 2); if (J.combo === 24) soltar("gema", e.x, e.y, 1); } }   // racha: cada 8 bajas seguidas (3 s entre una y otra) suelta oro
  ev("muere", e.x, e.y, (e.jefe ? 2 : e.elite ? 1 : 0) + 4 * (e.grande ? 1 : 0) + 8 * ((e.dirx < 0 ? 1 : 0) + 2 * (e.jefe ? 0 : ENEMIGOS_IDX.indexOf(e.tipo) + 1)), palIdx(e.jefe ? e.def.color : "#c0302a"));
  sfx(e.jefe ? "jv_" + (e.def.fam || "bestia") + "_die" : "die_" + (MAT[e.tipo] || "flesh"), e.x, e.y); if (!e.jefe && VOZ[e.tipo]) sfx(VOZ[e.tipo], e.x, e.y, .6);
  if (e.jefe) { ev("shake", 0, 0, 8); J.hs = Math.max(J.hs || 0, 1.1); if (!J.demo) { for (let i = 0; i < 12; i++) soltar("oro", e.x, e.y, 3 + (J.piso >> 1)); if (Math.random() < .5) soltar("gema", e.x, e.y, 1); } J.stats.jefes++; for (const o of J.en) if (o !== e && !o.muerto && o.sala === e.sala) matar(o, null); }
  const matador = p || J.jug[0];
  if (matador) matador.kills++;
  // botín
  const pj = J.pj.botin, bonus = 1 + (matador ? matador.mods.botin : 0);
  const oro = Math.max(1, Math.round((e.def.oro || 2) * (e.jefe ? 14 : e.elite ? 2.5 : 1) * (J.mut.has("horda") ? 1.5 : 1) * (J.mut.has("tesoro") ? 1.8 : 1) * bonus * (.7 + Math.random() * .6)));
  for (let i = 0; i < Math.min(8, Math.ceil(oro / 3)); i++) soltar("oro", e.x, e.y, Math.ceil(oro / Math.min(8, Math.ceil(oro / 3))));
  const tirada = Math.random();
  if (e.jefe) { for (let i = 0; i < 4; i++) soltar("hp", e.x, e.y, 20); for (let i = 0; i < 6; i++) soltar("en", e.x, e.y, 14); for (let i = 0; i < 3; i++) soltar("gema", e.x, e.y, 1); }
  else {
    if (tirada < .45 * pj * bonus) soltar("en", e.x, e.y, 12);
    else if (tirada < .45 * pj * bonus + .1 * pj * (1 + (J.d.id >= 3 ? -.4 : 0))) soltar("hp", e.x, e.y, 14);
    if (e.elite && Math.random() < .5) soltar("gema", e.x, e.y, 1);
  }
  if (matador && matador.mods.vamp && Math.random() < matador.mods.vamp) matador.hp = Math.min(matador.hpMax, matador.hp + 1.5);
  if (matador && matador.mods.estalla) explosion(e.x, e.y, 26, 20 * (1 + matador.mods.dano), matador, true);
  if (e.elite === 3) for (let i = 0; i < 10; i++) disparoEnemigo(e, i / 10 * TAU, 80, "sombra", "#9060d0", .8);
}
function soltar(k, x, y, v) { if (k === "hp") { if (Math.random() < .5) return; k = "en"; v = 8; }   // nunca caen corazones de vida; a veces energía en su lugar
  const a = Math.random() * TAU, s = 30 + Math.random() * 50; J.pk.push({ id: J.idc++, k, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, v, t: 0 }); }
function explosion(x, y, r, d, p, soloEnemigos) {
  ev("boom", x, y, r); sfx("blast", x, y);
  for (const e of J.en) if (!e.muerto && Math.hypot(e.x - x, e.y - y) < r + e.r) danarEnemigo(e, d, p, false);
  if (!soloEnemigos) for (const q of J.jug) if (Math.hypot(q.x - x, q.y - y) < r + 4) danarJugador(q, d * .8, x, y);
  for (const b of J.prop) if (b.k === "barril" && !b.muerto && Math.hypot(b.x - x, b.y - y) < r + 6) romperBarril(b, p);
}
function romperBarril(b, p) {
  if (b.muerto) return; b.muerto = true; ev("barril", b.x, b.y, b.expl ? 1 : 0); sfx(b.expl ? "blast" : "debris", b.x, b.y);
  if (b.expl) explosion(b.x, b.y, 36, 42, p, false);
  const r = Math.random(); if (r < .5) soltar("oro", b.x, b.y, 2 + J.piso); else if (r < .7) soltar("en", b.x, b.y, 10); else if (r < .78) soltar("hp", b.x, b.y, 12);
}

// ------------------------------------------------------------ balas
function disparo(p, a, st, i) {
  const spd = st.vel * (1 + (p.furia > 0 ? .1 : 0));
  const b = { id: J.idc++, x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8 - 2, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: st.estilo === "fuego" ? 3 : 2.5, dano: st.danoFinal, vida: (st.distMax || st.alc * (1 + p.mods.alcance)) / spd, de: 1, est: st.estilo, col: st.color,
    perf: (st.perfora || 0) + p.mods.perfora, efecto: st.efecto, vuelve: st.vuelve, arr: st.arrastra, salta: st.salta, reb: st.rebota, fin: (st.explota || st.charco || st.aturde || st.pozo) ? { charco: st.charco, aturde: st.aturde, pozo: st.pozo } : null, mdm: 1 + p.mods.dano, grande: st.pozo ? 1 : 0, expl: st.explota, tele: st.teledirigida, dueno: p.id, crit: st.critFlag, golp: [], quema: p.mods.quema };
  J.bal.push(b); return b;
}
function disparoEnemigo(e, a, v, est, col, danoMult, efecto, tele) {
  const d = (e.def.dano || 10) * (danoMult || 1) * e.mdano;
  J.bal.push({ id: J.idc++, x: e.x + Math.cos(a) * (e.r + 2), y: e.y + Math.sin(a) * (e.r + 2), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: est === "fuego" || est === "sangre" ? 3 : 2.5, dano: d, vida: 6, de: 0, est: est || "orbe", col: col || "#ff8040", perf: 0, efecto, tele });
  return J.bal[J.bal.length - 1];
}
function actualizarBalas(dt) {
  for (const b of J.bal) {
    if (b.tele) {
      let obj = null, md = 1e9;
      const lista = b.de ? J.en.filter(e => !e.muerto && e.nace <= 0) : vivos().filter(p => !p.invis);
      for (const o of lista) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < md) { md = d; obj = o; } }
      if (obj) {
        const sp = Math.hypot(b.vx, b.vy), a0 = Math.atan2(b.vy, b.vx);
        let da = Math.atan2(obj.y - b.y, obj.x - b.x) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
        const a1 = a0 + clamp(da, -2.6 * dt, 2.6 * dt); b.vx = Math.cos(a1) * sp; b.vy = Math.sin(a1) * sp;
      }
    }
    const ox = b.x, oy = b.y;
    if (b.volvio) { const dueno = J.jug.find(q => q.id === b.dueno); if (!dueno || dueno.caido) { b.muerta = true; continue; } const sp = Math.max(160, Math.hypot(b.vx, b.vy)), aa = Math.atan2(dueno.y - b.y, dueno.x - b.x); b.vx = Math.cos(aa) * sp; b.vy = Math.sin(aa) * sp; if (Math.hypot(dueno.x - b.x, dueno.y - b.y) < 9) { b.muerta = true; continue; } }
    b.x += b.vx * dt; b.y += b.vy * dt; b.vida -= dt;
    if (b.vida <= 0) { if (b.vuelve && !b.volvio) { volverBala(b); continue; } b.muerta = true; finBala(b); continue; }
    if (bloqueado(b.x, b.y)) {
      if (b.reb > 0) { b.reb--; const bx = bloqueado(b.x, oy), by = bloqueado(ox, b.y); if (bx || !by) b.vx = -b.vx; if (by || !bx) b.vy = -b.vy; b.x = ox; b.y = oy; b.golp = []; ev("chispa", b.x, b.y, palIdx(b.col)); sfx("hit_parry", b.x, b.y, .35); continue; }
      if (b.vuelve && !b.volvio) { b.x = ox; b.y = oy; volverBala(b); continue; }
      b.muerta = true; ev("chispa", b.x, b.y, palIdx(b.col)); finBala(b); continue;
    }
    if (b.de) {      // bala de jugador
      const p = J.jug.find(q => q.id === b.dueno);
      for (const e of J.en) {
        if (e.muerto || e.nace > 0 || b.golp.includes(e.id)) continue;
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + b.r) {
          if (e.invul) { b.muerta = true; break; }
          danarEnemigo(e, b.dano, p, b.crit, b.efecto || (b.quema && Math.random() < b.quema ? "quemar" : null));
          sfx("hit", b.x, b.y); ev("chispa", b.x, b.y, palIdx(b.col)); b.golp.push(e.id);
          if (b.salta > 0) cadenaRayo(b, e, p);
          if (b.arr) arrastrar(e, p);
          if (b.perf-- <= 0) { b.muerta = true; finBala(b); break; }
        }
      }
      if (!b.muerta) for (const o of J.prop) if (o.k === "barril" && !o.muerto && Math.hypot(o.x - b.x, o.y - b.y) < 7) { romperBarril(o, p); if (b.perf-- <= 0) { b.muerta = true; break; } }
    } else {
      for (const p of J.jug) {
        if (p.caido || p.inv > 0) continue;
        if (Math.hypot(p.x - b.x, p.y - (p.y > 0 ? b.y + 2 : b.y)) < 5 + b.r) { danarJugador(p, b.dano, b.x, b.y, b.efecto); b.muerta = true; ev("chispa", b.x, b.y, palIdx(b.col)); break; }
      }
    }
  }
  J.bal = J.bal.filter(b => !b.muerta);
}

// ------------------------------------------------------------ jugadores
function statsActual(p) {
  const a = p.armas[p.sel]; if (!a) return null;
  const st = statsArma(a), mod = p.mods, melee = st.tipo === "melee";
  const magica = st.icono[0] === "wands";
  st.danoBase = st.dano;
  st.danoFinal = st.dano * (1 + mod.dano + (melee ? mod.melee : 0));
  const ramp = st.acelera && J.t - (p.rampaUlt || -9) < 1.3 ? (p.rampaN || 0) * .13 : 0;
  st.cadFinal = st.cad * (1 + ramp) * (1 + mod.cad) * (p.furia > 0 ? 1.8 : 1) * (p.rabia > 0 ? 1.7 : 1);
  st.costeFinal = st.coste * Math.max(.2, 1 - mod.coste - (magica ? mod.magia : 0));
  st.critP = (st.crit || 0) + mod.crit; return st;
}
function objetivoAuto(p, st, aimManual) {
  const alc = (st.tipo === "melee" ? st.alc + 16 : st.alc * (1 + p.mods.alcance)) + 10;
  let mejor = null, md = 1e9;
  for (const e of J.en) {
    if (e.muerto || e.nace > 0) continue;
    const d = dist(p, e);
    if (d > alc) continue;
    let score = d;
    if (aimManual !== null) { let da = Math.atan2(e.y - p.y, e.x - p.x) - aimManual; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); if (da > .32) continue; score = da * 100 + d * .1; }
    if (score < md) { md = score; mejor = e; }
  }
  return mejor;
}
const SWING = { hit_slash: "sw_slash", hit_stab: "sw_stab", chop: "sw_chop", hit_crush: "sw_crush", hammer: "sw_hammer", reap: "sw_reap", miss: "sw_slash", hit_strong: "sw_crush" };
function atacar(p) {
  const st = statsActual(p); if (!st) return;
  const inp = p.input;
  const obj = objetivoAuto(p, st, inp.aim);
  let a = obj ? ang(p, obj) : (inp.aim !== null ? inp.aim : p.dir);
  if (obj && inp.aim !== null) { const da = Math.abs(Math.atan2(Math.sin(a - inp.aim), Math.cos(a - inp.aim))); if (da > .35) a = inp.aim; }
  if (!obj && inp.aim === null && p.mov > .1) a = Math.atan2(inp.my, inp.mx);
  p.dir = a;
  if (st.tipo === "melee" && !obj && inp.aim === null) return;      // sin enemigos cerca no se agita el arma sola
  if (st.costeFinal > 0 && p.en < st.costeFinal) { if (p.sinEnT <= 0 || p.sinEnT === undefined) { ev("msg", p.x, p.y - 14, "¡Sin energía!"); sfx("click", p.x, p.y); p.sinEnT = 1.2; } return; }
  p.en -= st.costeFinal; p.cdAtq = 1 / st.cadFinal;
  const critP = st.critP + (p.critSig ? 1 : 0);
  if (st.tipo === "melee") {
    const crit = Math.random() < critP; p.critSig = false;
    const d = st.danoFinal * (crit ? 2 : 1);
    ev("tajo", p.x, p.y, Math.round(a * 100), Math.max(0, ["tajo", "estocada", "aplasta"].indexOf(st.golpe)) * 10000 + Math.min(99, Math.round(st.alc)) * 100 + Math.round(st.arco * 10));
    p.golpeAtq = .12; sfx(SWING[st.sfx] || st.sfx, p.x, p.y);
    if (st.acelera) { p.rampaN = Math.min(6, (J.t - (p.rampaUlt || -9) < 1.3 ? (p.rampaN || 0) : 0) + 1); p.rampaUlt = J.t; }
    let fuerte = false;
    if (st.combo) { p.comboN = (J.t - (p.comboUlt || -9) < 1.4 ? (p.comboN || 0) : 0) + 1; p.comboUlt = J.t; fuerte = p.comboN % st.combo === 0; if (fuerte) ev("onda", p.x + Math.cos(a) * 18, p.y + Math.sin(a) * 18, 18, palIdx("#ffffff")); }
    golpeMelee(p, st, a, d * (fuerte ? 1.7 : 1), crit, fuerte);
    if (st.doble) { J.difer = J.difer || []; J.difer.push({ t: .11, fn: () => { if (p.caido) return; ev("tajo", p.x, p.y, Math.round((a + .35) * 100), Math.max(0, ["tajo", "estocada", "aplasta"].indexOf(st.golpe)) * 10000 + Math.min(99, Math.round(st.alc)) * 100 + Math.round(st.arco * 10)); sfx(SWING[st.sfx] || st.sfx, p.x, p.y); golpeMelee(p, st, a, d, crit, false); } }); }
    const imp = st.embiste ? 230 : 55; p.vx += Math.cos(a) * imp; p.vy += Math.sin(a) * imp;
    for (const b of J.bal) if (!b.de) { const dd = Math.hypot(b.x - p.x, b.y - p.y); let da = Math.atan2(b.y - p.y, b.x - p.x) - a; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); if (dd < st.alc + 8 && da < st.arco / 2) {
      if (st.refleja) { b.de = 1; b.vx = -b.vx * 1.25; b.vy = -b.vy * 1.25; b.dueno = p.id; b.golp = []; b.perf = 1; b.dano = Math.max(b.dano, st.danoFinal * .8); b.vida = 3; ev("chispa", b.x, b.y, palIdx("#ffffff")); sfx("hit_parry", b.x, b.y, .6); }
      else { b.muerta = true; ev("chispa", b.x, b.y, 0); } } }
    for (const o of J.prop) if (o.k === "barril" && !o.muerto && Math.hypot(o.x - p.x, o.y - p.y) < st.alc + 6) romperBarril(o, p);
    if (st.onda) { const b = disparo(p, a, Object.assign({}, st, { vel: st.onda.vel, alc: 120, estilo: st.onda.estilo, color: st.onda.color, danoFinal: d * st.onda.dano, perfora: 2 })); }
  } else {
    if (st.laser || st.tormenta || st.mina) { armaEspecial(p, st, a, obj, critP); return; }
    if (st.explota || st.charco || st.aturde || st.pozo) st.distMax = Math.min(st.alc * (1 + p.mods.alcance), (obj ? dist(p, obj) : st.alc) + 4);
    const n = st.bal || 1;
    sfx(st.sfx, p.x, p.y);
    const veces = (p.mods.multi && Math.random() < p.mods.multi) ? 2 : 1;
    for (let k = 0; k < veces; k++) for (let i = 0; i < n; i++) {
      const crit = Math.random() < critP; p.critSig = false;
      const off = (n > 1 ? (i - (n - 1) / 2) * (st.desp / (n > 2 ? n - 1 : 1)) * (n > 3 ? 1.4 : 2) : 0) + (Math.random() - .5) * st.desp * (n > 3 ? 1 : 2) + (k ? .12 : 0);
      st.critFlag = crit; st.danoFinal = statsActual(p).danoFinal * (crit ? 2 : 1);
      disparo(p, a + off, st, i);
    }
  }
}
function usarHabilidad(p) {
  if (p.cdHab > 0 || p.caido) return;
  const COSTE_HAB = 25; if (p.en < COSTE_HAB) { if (!(p.sinEnT > 0)) { ev("msg", p.x, p.y - 14, "¡Sin energía!"); sfx("click", p.x, p.y); p.sinEnT = 1.2; } return; }
  p.en -= COSTE_HAB;
  const h = HEROES[p.idxHeroe].habs[p.habIdx].id; p.cdHab = p.cdHabMax * (1 - Math.min(.4, p.mods.cdHab || 0));
  sfx("challenge", p.x, p.y);
  const dm = 1 + p.mods.dano;
  if (h === "grito") {
    ev("onda", p.x, p.y, 78, palIdx("#ffd860")); ev("shake", 0, 0, 5); sfx("hit_strong", p.x, p.y);
    for (const e of J.en) if (!e.muerto && e.nace <= 0 && dist(p, e) < 78) { danarEnemigo(e, 26 * dm, p, false); e.stun = e.jefe ? .4 : 1.6; const a = ang(p, e); if (!e.jefe) { e.kx = Math.cos(a) * 230; e.ky = Math.sin(a) * 230; } }
    for (const b of J.bal) if (!b.de && Math.hypot(b.x - p.x, b.y - p.y) < 78) b.muerta = true;
    p.arm = Math.min(p.armMax, p.arm + 30);
  } else if (h === "meteoros") {
    const objs = J.en.filter(e => !e.muerto && e.nace <= 0).sort((a, b) => dist(p, a) - dist(p, b)).slice(0, 7);
    for (let i = 0; i < 7; i++) {
      const o = objs[i % Math.max(1, objs.length)], x = o ? o.x : p.x + (Math.random() - .5) * 120, y = o ? o.y : p.y + (Math.random() - .5) * 90;
      J.zon.push({ id: J.idc++, x: x + (i >= objs.length ? (Math.random() - .5) * 30 : 0), y, r: 24, t: 0, warn: .5 + i * .12, dano: 55 * dm, de: 1, dueno: p.id, col: "#ff8030", meteoro: 1 });
    }
  } else if (h === "sombra") {
    const a = p.input.aim !== null ? p.input.aim : (p.mov > .1 ? Math.atan2(p.input.my, p.input.mx) : p.dir);
    p.dash = { vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, t: .18, soloMover: true }; p.inv = Math.max(p.inv, .3); p.invis = 2.2; p.critSig = true; ev("puff", p.x, p.y, 0); sfx("dash.ogg", p.x, p.y);
  } else if (h === "lluvia") { p.furia = 3.2; p.furiaT = 0; ev("onda", p.x, p.y, 30, palIdx("#e8d8a0")); }
  else if (h === "estocada") {
    const a = p.input.aim !== null ? p.input.aim : (p.mov > .1 ? Math.atan2(p.input.my, p.input.mx) : p.dir);
    p.dash = { vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, t: .26, golpea: true, hit: [], dano: 70 * dm }; p.inv = .4; p.dir = a; sfx("dash.ogg", p.x, p.y);
  } else if (h === "luz") {
    ev("onda", p.x, p.y, 130, palIdx("#ffe070")); sfx("levelup", p.x, p.y);
    for (const q of J.jug) { if (q.caido) continue; q.hp = Math.min(q.hpMax, q.hp + 40); q.arm = Math.min(q.armMax, q.arm + 25); ev("num", q.x, q.y - 12, 40, 3); }
    for (const b of J.bal) if (!b.de && Math.hypot(b.x - p.x, b.y - p.y) < 130) b.muerta = true;
  } else usarHabilidad2(p, h, dm);
}
function slam(p) {
  const dm = 1 + p.mods.dano; ev("boom", p.x, p.y, 40); ev("shake", 0, 0, 6); sfx("hit_strong", p.x, p.y); sfx("blast", p.x, p.y, .6);
  for (const e of J.en) if (!e.muerto && e.nace <= 0 && dist(p, e) < 46) { danarEnemigo(e, 45 * dm, p, false); e.stun = e.jefe ? .4 : 1.5; const a = ang(p, e); if (!e.jefe) { e.kx = Math.cos(a) * 200; e.ky = Math.sin(a) * 200; } }
}
function cadena(p, dm) {
  const hit = new Set(); let cur = { x: p.x, y: p.y - 4 }, rango = 150;
  for (let i = 0; i < 6; i++) {
    let m = null, md = rango; for (const e of J.en) { if (e.muerto || e.nace > 0 || hit.has(e.id)) continue; const d = Math.hypot(e.x - cur.x, e.y - cur.y); if (d < md) { md = d; m = e; } }
    if (!m) break; hit.add(m.id); ev("rayo", cur.x, cur.y, Math.round(m.x), Math.round(m.y)); danarEnemigo(m, 30 * dm, p, false); m.stun = Math.max(m.stun || 0, .5); sfx("snd_lightning", m.x, m.y, .7); cur = m; rango = 85;
  }
}
function usarHabilidad2(p, h, dm) {
  const a = p.input.aim !== null ? p.input.aim : (p.mov > .1 ? Math.atan2(p.input.my, p.input.mx) : p.dir);
  if (h === "torbellino") {
    ev("onda", p.x, p.y, 38, palIdx("#e8e8ff")); for (let i = 0; i < 4; i++) ev("tajo", p.x, p.y, Math.round((a + i * 1.57) * 100), 3462); ev("spin", p.x, p.y, 0); p.golpeAtq = .3; p.inv = Math.max(p.inv, .45); sfx("hit_strong", p.x, p.y);
    for (const e of J.en) if (!e.muerto && e.nace <= 0 && dist(p, e) < 38 + e.r) { danarEnemigo(e, 34 * dm, p, false); const q = ang(p, e); if (!e.jefe) { e.kx = Math.cos(q) * 180; e.ky = Math.sin(q) * 180; } }
    for (const b of J.bal) if (!b.de && Math.hypot(b.x - p.x, b.y - p.y) < 40) b.muerta = true;
  } else if (h === "salto") {
    p.dash = { vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, t: .3, soloMover: true, fin: "slam" }; p.inv = Math.max(p.inv, .4); p.dir = a; ev("puff", p.x, p.y, 0); ev("salto", p.x, p.y, Math.round(a * 100)); sfx("dash.ogg", p.x, p.y);
  } else if (h === "nova") {
    ev("onda", p.x, p.y, 95, palIdx("#9fe8ff")); ev("shake", 0, 0, 3); sfx("snd_shatter", p.x, p.y);
    for (const e of J.en) if (!e.muerto && e.nace <= 0 && dist(p, e) < 95) { danarEnemigo(e, 24 * dm, p, false, "congelar"); e.lento = 3.2; if (!e.jefe) e.stun = 1; }
    for (const b of J.bal) if (!b.de && Math.hypot(b.x - p.x, b.y - p.y) < 95) b.muerta = true;
  } else if (h === "cadena") { cadena(p, dm);
  } else if (h === "dagas") {
    for (let i = 0; i < 9; i++) { const q = a + (i - 4) * .11; J.bal.push({ id: J.idc++, x: p.x + Math.cos(q) * 8, y: p.y + Math.sin(q) * 8 - 2, vx: Math.cos(q) * 280, vy: Math.sin(q) * 280, r: 2.5, dano: 20 * dm, vida: .7, de: 1, est: "shuriken", col: "#e8e8f0", perf: 1, golp: [], dueno: p.id }); }
    sfx("hit_stab", p.x, p.y);
  } else if (h === "humo") {
    ev("onda", p.x, p.y, 62, palIdx("#9a90a8")); for (let i = 0; i < 4; i++) ev("puff", p.x + (Math.random() - .5) * 30, p.y + (Math.random() - .5) * 20, 0); p.invis = 3; sfx("gas", p.x, p.y);
    for (const e of J.en) if (!e.muerto && e.nace <= 0 && dist(p, e) < 62) e.stun = e.jefe ? .5 : 1.4;
  } else if (h === "certero") {
    J.bal.push({ id: J.idc++, x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8 - 2, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, r: 4, dano: 95 * dm * (p.critSig ? 2 : 1), vida: 1.1, de: 1, est: "flecha", col: "#ffe070", perf: 99, golp: [], dueno: p.id, grande: 1 });
    ev("shake", 0, 0, 3); sfx("hit_strong", p.x, p.y); p.vx -= Math.cos(a) * 80; p.vy -= Math.sin(a) * 80;
  } else if (h === "espinas") {
    J.prop.push({ id: J.idc++, k: "espinas", x: p.x + Math.cos(a) * 26, y: p.y + Math.sin(a) * 26, vida: 6, dueno: p.id, dm, tick: 0 }); sfx("trap", p.x, p.y);
  } else if (h === "parada") {
    p.inv = Math.max(p.inv, 1); p.critSig = true; p.guardia = 1; ev("onda", p.x, p.y, 46, palIdx("#ffffff")); sfx("challenge", p.x, p.y);
    for (const e of J.en) if (!e.muerto && e.nace <= 0 && dist(p, e) < 46) e.stun = e.jefe ? .4 : 1.2;
    for (const b of J.bal) if (!b.de && Math.hypot(b.x - p.x, b.y - p.y) < 60) { b.muerta = true; ev("chispa", b.x, b.y, 0); }
  } else if (h === "furia") { p.rabia = 4; ev("onda", p.x, p.y, 28, palIdx("#ff6a40")); sfx("levelup", p.x, p.y);
  } else if (h === "escudo") {
    ev("onda", p.x, p.y, 120, palIdx("#fff0a0")); sfx("levelup", p.x, p.y);
    for (const q of J.jug) if (!q.caido) { q.inv = Math.max(q.inv, 2.5); q.arm = Math.min(q.armMax, q.arm + 25); q.egida = 2.5; }
  } else if (h === "castigo") {
    ev("boom", p.x, p.y, 54); ev("shake", 0, 0, 5); sfx("blast", p.x, p.y);
    for (const e of J.en) if (!e.muerto && e.nace <= 0 && dist(p, e) < 100) danarEnemigo(e, 42 * dm, p, false, "quemar");
  }
}
function actualizarEspinas(dt) {
  for (const o of J.prop) if (o.k === "espinas") {
    o.vida -= dt; o.tick -= dt; if (o.vida <= 0) { o.muerto = true; continue; }
    if (o.tick <= 0) { o.tick = .45; for (const e of J.en) if (!e.muerto && !e.def.vuela && e.nace <= 0 && Math.hypot(e.x - o.x, e.y - o.y) < 30 + e.r) { danarEnemigo(e, 11 * o.dm, null, false); e.lento = Math.max(e.lento || 0, 1.2); } }
  }
}
const alcanceInteraccion = 22;
function cercanoInteractuable(p) {
  let mejor = null, md = alcanceInteraccion;
  for (const o of J.prop) {
    if (o.k === "barril" || o.k === "pasto" || o.k === "pincho" || o.k === "espinas" || o.k === "trampa" || o.muerto || o.k === "puerta") continue;
    if (o.k === "cofre" && o.e) continue;
    if (o.k === "portal" && !o.activo) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y) - (o.k === "portal" ? 12 : 0);
    if (d < md) { md = d; mejor = o; }
  }
  return mejor;
}
function interactuar(p) {
  const o = cercanoInteractuable(p); if (!o) return;
  if (o.k === "cofre") { o.e = 1; sfx("item", o.x, o.y); ev("cofre", o.x, o.y, 0);
    if (o.lt) {      // cofre de sala: casi siempre oro y energía
      const no = 3 + (J.piso > 3 ? 1 : 0) + (o.r >= 2 ? 2 : o.r), ne = 2 + (o.r >= 1 ? 1 : 0);
      for (let i = 0; i < no; i++) soltar("oro", o.x, o.y, 3 + J.piso); for (let i = 0; i < ne; i++) soltar("en", o.x, o.y, 14);
      const q = Math.random(); if (q < .2) { soltar("hp", o.x, o.y, 16); soltar("hp", o.x, o.y, 16); } else if (q < .28) J.prop.push({ id: J.idc++, k: "arma", x: o.x, y: o.y + 16, arma: armaAzar(null, J.piso, 1.1), pausa: 1 });
    } else {         // cofre del tesoro: arma segura
      const w = { id: armaAzar(null, J.piso, 1).id, r: o.r, suf: o.r >= 1 && Math.random() < .7 ? SUFIJOS[(Math.random() * SUFIJOS.length) | 0].id : null };
      J.prop.push({ id: J.idc++, k: "arma", x: o.x, y: o.y + 16, arma: w }); for (let i = 0; i < 4; i++) soltar("oro", o.x, o.y, 4 + J.piso); } }
  else if (o.k === "arma") {
    if (o.precio) { if (p.oro < o.precio) { ev("msg", p.x, p.y - 14, "Te falta oro"); sfx("click", p.x, p.y); return; } p.oro -= o.precio; ev("msg", p.x, p.y - 14, "¡Comprado!"); }
    const lugar = p.armas[1] ? p.sel : 1; const vieja = p.armas[lugar];
    p.armas[lugar] = o.arma; p.sel = lugar; o.muerto = true; sfx("item", p.x, p.y);
    if (vieja) J.prop.push({ id: J.idc++, k: "arma", x: p.x, y: p.y + 14, arma: vieja, pausa: 1 });
  } else if (o.k === "reliquia") {
    if (o.precio) { if (p.oro < o.precio) { ev("msg", p.x, p.y - 14, "Te falta oro"); sfx("click", p.x, p.y); return; } p.oro -= o.precio; }
    const r = RELIQUIAS.find(x => x.id === o.rel); r.aplica(p.mods, p); p.reliquias.push(o.rel); o.muerto = true; sfx("mastery", p.x, p.y); ev("msg", p.x, p.y - 16, r.nom); ev("onda", p.x, p.y, 24, palIdx(r.col));
    if (!o.precio) for (const q of J.prop) if (q.k === "reliquia" && !q.precio && !q.muerto && Math.hypot(q.x - o.x, q.y - o.y) < 60 && J.jug.length === 1) q.muerto = true;     // en solitario se elige solo una
  } else if (o.k === "pocion") {
    if (p.oro < o.precio) { ev("msg", p.x, p.y - 14, "Te falta oro"); sfx("click", p.x, p.y); return; }
    p.oro -= o.precio; o.muerto = true; sfx("drink", p.x, p.y);
    if (o.tipo === "hp") { p.hp = Math.min(p.hpMax, p.hp + 50); ev("num", p.x, p.y - 12, 50, 3); } else if (o.tipo === "arm") { p.arm = p.armMax; ev("msg", p.x, p.y - 14, "¡Escudo lleno!"); } else { p.en = Math.min(p.enMax, p.en + 100); ev("num", p.x, p.y - 12, 100, 4); }
  } else if (o.k === "comerciante") { ev("msg", o.x, o.y - 24, ["¡Compra algo, valiente!", "Buen oro, buen trato", "Esto te salvará la vida"][(J.t | 0) % 3]); sfx("bell", o.x, o.y, .5);
  } else if (o.k === "yunque") {
    const a = p.armas[p.sel]; if (!a) return;
    if (a.r >= 3) { ev("msg", p.x, p.y - 14, "Ya es legendaria"); sfx("click", p.x, p.y); return; }
    if (p.oro < o.precio) { ev("msg", p.x, p.y - 14, "Te falta oro"); sfx("click", p.x, p.y); return; }
    p.oro -= o.precio; a.r++; o.precio = Math.round(o.precio * 1.5); sfx("anvil", p.x, p.y); ev("msg", p.x, p.y - 14, "¡Arma mejorada!"); ev("onda", p.x, p.y, 26, palIdx("#ffe070"));
  } else if (o.k === "fuente") {
    if (o.cargas <= 0) { ev("msg", p.x, p.y - 14, "Seca"); return; }
    o.cargas--; p.hp = Math.min(p.hpMax, p.hp + p.hpMax * .5); p.arm = p.armMax; sfx("dewdrop", p.x, p.y); ev("num", p.x, p.y - 12, Math.round(p.hpMax * .5), 3);
  } else if (o.k === "portal") {
    const todos = vivos().every(q => Math.hypot(q.x - o.x, q.y - o.y) < 46);
    if (!todos) { ev("msg", o.x, o.y - 20, "Reúne a todo el equipo"); sfx("click", o.x, o.y); return; }
    entrarPortal();
  }
}
function entrarPortal() {
  if (J.piso >= J.d.pisos) { terminar(true); return; }
  sfx("descend", 0, 0); J.transicion = .5; J.siguiente = J.piso + 1;
}
function actualizarJugador(p, dt) {
  const inp = p.input;
  p.golpeT = Math.max(0, p.golpeT - dt); p.inv = Math.max(0, p.inv - dt); p.cdAtq -= dt; p.cdHab = Math.max(0, p.cdHab - dt); p.invis = Math.max(0, p.invis - dt); p.sinEnT = (p.sinEnT || 0) - dt; p.golpeAtq = Math.max(0, (p.golpeAtq || 0) - dt);
  if (p.caido) { p.revT = 0; p.timerCaido -= dt; for (const q of vivos()) if (Math.hypot(q.x - p.x, q.y - p.y) < 26) p.revT += 1; p.rv = (p.rv || 0) + (p.revT ? dt : -dt * 2); p.rv = clamp(p.rv, 0, 2.5);
    if (p.rv >= 2.5 && !p.muertoDef) { p.caido = false; p.hp = Math.ceil(p.hpMax * .4); p.inv = 2; p.rv = 0; ev("onda", p.x, p.y, 40, palIdx("#ffe070")); sfx("levelup", p.x, p.y); }
    else if (p.timerCaido <= 0 && !p.muertoDef) { p.muertoDef = true; p.rv = 0; }
    return; }
  // energía regenera un poco
  
  // armadura
  p.sinGolpe += dt; if (p.sinGolpe > 4.5 && p.arm < p.armMax) p.arm = Math.min(p.armMax, p.arm + (5 + 5 * p.mods.regen) * dt);
  if (p.quemar > 0) { p.quemar -= dt; p.qT = (p.qT || 0) + dt; if (p.qT > .5) { p.qT = 0; if (p.arm > 0) p.arm = Math.max(0, p.arm - 2); else p.hp -= 2; if (p.hp <= 0) { p.hp = 0; p.caido = true; p.timerCaido = 45; ev("caido", p.x, p.y, p.id); comprobarFin(); } } }
  if (p.lento > 0) p.lento -= dt;
  // movimiento
  const h = HEROES[p.idxHeroe];
  let mx = inp.mx, my = inp.my; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  p.mov = Math.min(1, ml);
  if (p.rabia > 0) p.rabia -= dt;
  const vel = h.vel * (1 + p.mods.vel) * (p.lento > 0 ? .55 : 1) * (p.rabia > 0 ? 1.7 : 1);
  if (p.dash) {
    const d = p.dash; d.t -= dt; mover(p, d.vx * dt, d.vy * dt, 4);
    if (d.golpea) for (const e of J.en) if (!e.muerto && e.nace <= 0 && !d.hit.includes(e.id) && dist(p, e) < e.r + 10) { d.hit.push(e.id); danarEnemigo(e, d.dano, p, false); ev("chispa", e.x, e.y, palIdx("#ffffff")); sfx("hit_stab", e.x, e.y); }
    if (d.t <= 0) { p.dash = null; if (d.fin === "slam") slam(p); } ev("rastro", p.x, p.y, p.idxHeroe, Math.round(p.dir * 10));
  } else {
    p.vx += (mx * vel - p.vx) * Math.min(1, dt * (ml > .05 ? 16 : 22)); p.vy += (my * vel - p.vy) * Math.min(1, dt * (ml > .05 ? 16 : 22));
    if (ml < .05 && Math.hypot(p.vx, p.vy) < 4) { p.vx = p.vy = 0; }
    mover(p, p.vx * dt, p.vy * dt, 4);
  }
  p.quieto = Math.hypot(p.vx, p.vy) < 6 ? p.quieto + dt : 0;
  // furia de la cazadora
  if (p.furia > 0) { p.furia -= dt; p.furiaT -= dt; if (p.furiaT <= 0) { p.furiaT = .12; p.fa = (p.fa || 0) + .55; const a = p.fa; J.bal.push({ id: J.idc++, x: p.x, y: p.y - 2, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 2.5, dano: 9 * (1 + p.mods.dano), vida: .9, de: 1, est: "flecha", col: "#e8d8a0", perf: 1, golp: [], dueno: p.id }); } }
  // aura de espinas
  if (p.mods.aura) { p.auraT = (p.auraT || 0) - dt; if (p.auraT <= 0) { p.auraT = .5; for (const e of J.en) if (!e.muerto && e.nace <= 0 && dist(p, e) < 34) danarEnemigo(e, 6 * p.mods.aura, p, false); } }
  // acciones
  if (inp.aim !== null && !inp.fuego) p.dir = inp.aim;
  if (inp.fuego && p.cdAtq <= 0 && !p.dash) atacar(p);
  if (inp.hab !== p.ult.hab) { p.ult.hab = inp.hab; usarHabilidad(p); }
  if (inp.swap !== p.ult.swap) { p.ult.swap = inp.swap; if (p.armas[1]) { p.sel ^= 1; sfx("swap", p.x, p.y); p.cdAtq = Math.max(p.cdAtq, .15); } }
  if (inp.inter !== p.ult.inter) { p.ult.inter = inp.inter; interactuar(p); }
  // salas
  const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T);
  const s = salaEn(J.mapa, tx, ty); p.sala = s ? s.id : -1;
}

// ------------------------------------------------------------ enemigos
function escalas() {
  const p = J.piso, d = J.d;
  let hp = d.hp * (1 + .08 * (p - 1)) * J.pj.hp, dano = d.dano * (1 + .035 * (p - 1));
  if (p > 15 && d.pisos === Infinity) { hp *= 1.12 ** (p - 15); dano *= 1.05 ** (p - 15); }
  return { hp, dano };
}
function crearEnemigo(tipo, x, y, opt) {
  opt = opt || {};
  const def = ENEMIGOS[tipo] || ENEMIGOS.rat, esc = escalas();
  const e = { id: J.idc++, tipo, def, x, y, r: def.r, hp: 0, hpMax: 0, mdano: esc.dano, vel: def.vel, nace: .9, t: Math.random() * 3, cd: .8 + Math.random() * 1.2, estado: 0, dirx: 1, golpe: 0, kx: 0, ky: 0, sala: opt.sala };
  e.hpMax = e.hp = Math.round(def.hp * esc.hp * (J.mut.has("tesoro") ? 1.25 : 1)); if (J.mut.has("veloz")) e.vel *= 1.25;
  if (opt.elite === undefined) {
    const prob = J.d.elite; opt.elite = Math.random() < prob && !opt.sinElite ? 1 + ((Math.random() * 3) | 0) : 0;
  }
  if (opt.elite) { e.elite = opt.elite; e.hpMax = e.hp = Math.round(e.hp * 2.2); e.mdano *= 1.2; e.r += 1; if (e.elite === 2) e.vel *= 1.35; }
  if (!opt.elite && !opt.sinElite && !def.vuela && def.hp < 90 && Math.random() < (opt.grandeProb !== undefined ? opt.grandeProb : .12 + .01 * Math.min(8, J.piso))) { e.grande = 1; e.hpMax = e.hp = Math.round(e.hp * 2.1); e.mdano *= 1.3; e.r = Math.round(e.r * 1.4 * 10) / 10; e.vel *= .9; }
  ev("nace", x, y, 0);
  J.en.push(e); return e;
}
const HP_JEFES = 2.1;     // 17-12-2026: «los jefes duran muy poco»
function crearJefe(id, x, y, sala) {
  const def = JEFES[id], esc = escalas(), nj = J.pj.jefe * (J.mut.has("jefes") ? 1.35 : 1);
  const e = { id: J.idc++, tipo: id, jefe: true, def, x, y, r: def.r, hp: 0, hpMax: 0, mdano: esc.dano * (def.dano / 14), vel: def.vel * (J.d.id >= 3 ? 1.15 : 1), nace: 1.6, t: 0, cd: 2, estado: 0, dirx: 1, golpe: 0, kx: 0, ky: 0, esc: def.esc, sala, fase: 0, cast: null, invul: false };
  e.hpMax = e.hp = Math.round(def.hp * HP_JEFES * (1 + .12 * (J.piso / 3 - 1)) * J.d.hp * nj * (J.d.id >= 4 ? 1.1 : 1) * (J.d.rush ? 1 + .55 * Math.floor((J.piso - 1) / 20) : 1));
  e.nombre = def.nom; J.en.push(e); ev("jefeIntro", x, y, id, 0); sfx("boss", x, y); sfx("jv_" + (def.fam || "bestia") + "_roar", x, y);
  return e;
}
function puntoLibreEnSala(s, minDist) {
  for (let i = 0; i < 40; i++) {
    const x = (s.x + 1 + Math.random() * (s.w - 2)) * T, y = (s.y + 1 + Math.random() * (s.h - 2)) * T;
    if (bloqueado(x, y) || bloqueado(x + 6, y) || bloqueado(x - 6, y) || bloqueado(x, y + 6) || bloqueado(x, y - 6)) continue;
    if (J.jug.some(p => !p.caido && Math.hypot(p.x - x, p.y - y) < (minDist || 60))) continue;
    return [x, y];
  }
  return [s.cx * T + 8, s.cy * T + 8];
}
function generarOla(s) {
  const bio = J.bioma, sub = (J.piso - 1) % 3, tipos = bio.enem.slice(0, sub === 0 ? 5 : bio.enem.length);
  const base = (3.5 + J.piso * .5 + s.ola * 1.2) * J.d.cant * J.pj.cant;
  let n = Math.min(24, Math.round(base * (s.tipo === "jefe" ? .5 : 1)));
  const R = Math.random;
  while (n > 0) {
    const t = tipos[(R() * tipos.length) | 0], def = ENEMIGOS[t], g = def.grupo || 1;
    for (let i = 0; i < g && n > 0; i++, n--) { const [x, y] = puntoLibreEnSala(s, 70); crearEnemigo(t, x, y, { sala: s.id }); }
  }
}
function actualizarPasto() {
  const pisan = [];
  for (const p of J.jug) if (!p.caido && (Math.abs(p.vx) + Math.abs(p.vy) > 4 || p.dash)) pisan.push(p);
  for (const e of J.en) if (!e.muerto && !e.def.vuela && (e.nace || 0) <= 0 && e.r > 3) pisan.push(e);
  if (!pisan.length) return;
  for (const o of J.prop) {
    if (o.k !== "pasto" || o.muerto) continue;
    for (const q of pisan) if (Math.abs(q.x - o.x) < 8 && Math.abs(q.y + 3 - o.y) < 8) {
      o.muerto = true; ev("pasto", o.x, o.y, o.v || 0); sfx("pasto", o.x, o.y, .45);
      const r = Math.random(); if (r < .05) soltar("oro", o.x, o.y, 1 + J.piso); else if (r < .075) soltar("en", o.x, o.y, 6);
      break;
    }
  }
}
function actualizarPinchos() {
  for (const o of J.prop) if (o.k === "pincho") {
    const t = (J.t + o.ph) % 3.2, st = t < 2 ? 0 : t < 2.5 ? 1 : 2;
    if (st === 2 && o.st !== 2) {
      sfx("trap", o.x, o.y);
      for (const q of J.jug) if (!q.caido && Math.hypot(q.x - o.x, q.y + 4 - o.y) < 10) danarJugador(q, 8 + J.piso * 1.6, o.x, o.y);
      for (const e of J.en) if (!e.muerto && !e.jefe && !e.def.vuela && e.nace <= 0 && Math.hypot(e.x - o.x, e.y - o.y) < 10 + e.r) danarEnemigo(e, 22 + J.piso * 3, null, false);
    }
    o.st = st;
  }
}
function actualizarSalas(dt) {
  const m = J.mapa;
  for (const s of m.salas) {
    if (s.tipo !== "combate" && s.tipo !== "jefe") continue;
    if (s.estado === 0) {
      const dentro = J.jug.some(p => !p.caido && p.x > (s.x + .5) * T && p.x < (s.x + s.w - .5) * T && p.y > (s.y + .5) * T && p.y < (s.y + s.h - .5) * T);
      if (dentro) {
        s.estado = 1; s.t = .6;
        for (const [x, y] of s.doors) m.tiles[y * m.W + x] = 2;
        sfx("door_bar", s.cx * T, s.cy * T);
        ev("musica", 0, 0, s.tipo === "jefe" ? "jefe" : "combate");
      }
    } else if (s.estado === 1) {
      s.t -= dt;
      const vivosSala = J.en.filter(e => !e.muerto && e.sala === s.id).length;
      if (vivosSala === 0 && s.t <= 0) {
        if (s.ola < s.olas) {
          s.ola++; s.t = .8;
          if (s.tipo === "jefe") { const id = J.d.rush ? J.rushId : J.bioma.jefes[(J.mapa.seed() * J.bioma.jefes.length) | 0]; crearJefe(JEFE_ELEGIDO(id), s.cx * T + 8, (s.cy - 3) * T, s.id); } else generarOla(s);
          sfx("alert", s.cx * T, s.cy * T);
        } else {
          s.estado = 2; for (const [x, y] of s.doors) m.tiles[y * m.W + x] = 1;
          sfx("door_open", s.cx * T, s.cy * T); ev("limpia", s.cx * T, s.cy * T, s.tipo === "jefe" ? 1 : 0);
          for (const p of J.jug) { if (!p.caido) { p.hp = Math.min(p.hpMax, p.hp + p.mods.sanaSala); p.arm = Math.min(p.armMax, p.arm + 15); } }
          ev("musica", 0, 0, "normal"); if (s.tipo === "jefe") jefeVencido(s);
          else {
            J.prop.push({ id: J.idc++, k: "cofre", x: s.cx * T + 8, y: s.cy * T + 8, e: 0, lt: 1, r: rarezaAzar(1.2, J.jug[0].mods.suerte) });
            if (s === m.salida) J.prop.push({ id: J.idc++, k: "portal", x: s.cx * T + 8, y: (s.cy - 2) * T + 8, activo: true });
          }
          // el equipo recupera a quien cayó
          for (const p of J.jug) if (p.caido && !p.muertoDef) { p.rv = 2.4; }
        }
      }
    }
  }
}
let JEFE_ELEGIDO = id => id;
function jefeVencido(s) {
  const m = J.mapa;
  // 17-12-2026: antes SIEMPRE caía un cofre legendario + uno épico por jefe. Ahora el premio es bueno pero no roto: épico casi siempre, legendario rara vez
  // (y en Avalancha, con 47 jefes seguidos, solo un cofre: raro o mejor).
  const gr = J.d.rush ? (Math.random() < .06 ? 3 : Math.random() < .3 ? 2 : 1) : (Math.random() < .14 ? 3 : 2);
  J.prop.push({ id: J.idc++, k: "cofre", x: (s.cx - 2) * T + 8, y: s.cy * T + 8, e: 0, r: gr });
  if (!J.d.rush) J.prop.push({ id: J.idc++, k: "cofre", x: (s.cx + 2) * T + 8, y: s.cy * T + 8, e: 0, r: Math.max(1, rarezaAzar(1.8, J.jug[0].mods.suerte)) });
  J.prop.push({ id: J.idc++, k: "portal", x: s.cx * T + 8, y: (s.cy + 2) * T + 8, activo: true });
  for (const p of J.jug) { p.hp = Math.min(p.hpMax, p.hp + p.hpMax * .3); p.en = Math.min(p.enMax, p.en + 60); }
  for (const e of J.en) if (!e.muerto && !e.jefe) matar(e, null);
}
function lineaLibre(a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6);
  for (let i = 1; i < n; i++) { const t = i / n; if (bloqueado(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false; }
  return true;
}
function objetivoDe(e) {
  let mejor = null, md = 1e9;
  for (const p of J.jug) { if (p.caido || p.invis > 0) continue; const d = dist(e, p); if (d < md) { md = d; mejor = p; } }
  return mejor;
}
function estadosEnemigo(e, dt) {
  e.golpe = Math.max(0, e.golpe - dt); e.flash = Math.max(0, (e.flash || 0) - dt);
  if (e.burn > 0) { e.burn -= dt; e.bT = (e.bT || 0) + dt; if (e.bT > .4) { e.bT = 0; danarEnemigo(e, Math.max(2, e.hpMax * .012), null, false); } }
  if (e.sangra > 0) { e.sangra -= dt; e.sT = (e.sT || 0) + dt; if (e.sT > .45) { e.sT = 0; danarEnemigo(e, Math.max(2, e.hpMax * .018), null, false); ev("chispa", e.x, e.y, palIdx("#c02030")); } }
  if (e.veneno > 0) { e.veneno -= dt; e.vT = (e.vT || 0) + dt; if (e.vT > .5) { e.vT = 0; danarEnemigo(e, Math.max(2, e.hpMax * .015), null, false); } }
  if (e.lento > 0) e.lento -= dt;
  if (e.stun > 0) e.stun -= dt;
  if (Math.abs(e.kx) + Math.abs(e.ky) > 4) { mover(e, e.kx * dt, e.ky * dt, e.r * .7); e.kx *= Math.pow(.02, dt); e.ky *= Math.pow(.02, dt); }
}
function aviso(e, t) { e.aviso = t; e.avisoMax = t; }
function actualizarEnemigo(e, dt) {
  e.t += dt;
  if (e.nace > 0) { e.nace -= dt; return; }
  estadosEnemigo(e, dt);
  if (e.jefe) return actualizarJefe(e, dt);
  if (e.stun > 0) return;
  const d = e.def, tg = objetivoDe(e);
  const vel = e.vel * (e.lento > 0 ? .5 : 1);
  const toque = () => { if (tg && e.cdC <= 0 && dist(e, tg) < e.r + 7) { danarJugador(tg, d.dano * e.mdano, e.x, e.y); e.cdC = 1.1; e.recT = .75 + Math.random() * .35; e.orb2 = Math.random() < .5 ? 1 : -1; } };
  e.cdC = (e.cdC || 0) - dt; e.cd -= dt;
  if (!tg) { return; }
  const dd = dist(e, tg), a = ang(e, tg);
  if (tg.x < e.x - 1) e.dirx = -1; else if (tg.x > e.x + 1) e.dirx = 1;
  const vx = Math.cos(a), vy = Math.sin(a);
  switch (d.ia) {
    case "cuerpo":
      if (e.recT > 0) { e.recT -= dt; const o = e.orb2 || 1; mover(e, (-vx * .8 - vy * o * .55) * vel * dt, (-vy * .8 + vx * o * .55) * vel * dt, e.r * .7); }
      else if (dd > e.r + 9) { mover(e, vx * vel * dt, vy * vel * dt, e.r * .7); if (e.chocaX && !e.chocaY) mover(e, 0, Math.sign(vy || 1) * vel * dt, e.r * .7); }
      else { const o = e.orb2 || (e.orb2 = Math.random() < .5 ? 1 : -1); mover(e, -vy * o * vel * .3 * dt, vx * o * vel * .3 * dt, e.r * .7); }
      e.chocaX = e.chocaY = false; toque(); break;
    case "errante": {
      e.giro = (e.giro || 0) + (Math.random() - .5) * 6 * dt; const aa = a + Math.sin(e.t * 3 + e.id) * 1.1;
      mover(e, Math.cos(aa) * vel * dt, Math.sin(aa) * vel * dt, e.r * .6); toque(); break; }
    case "zigzag": {     // corre en zigzag hacia ti: difícil de apuntarle
      if (e.recT > 0) { e.recT -= dt; const o = e.orb2 || 1; mover(e, (-vx * .8 - vy * o * .55) * vel * dt, (-vy * .8 + vx * o * .55) * vel * dt, e.r * .7); }
      else { const aa = a + (dd > 30 ? Math.sin(e.t * 6 + e.id) * 1.05 : 0); mover(e, Math.cos(aa) * vel * dt, Math.sin(aa) * vel * dt, e.r * .7); }
      e.chocaX = e.chocaY = false; toque(); break; }
    case "salto":        // se agacha, avisa y salta encima de ti
      if (e.estado === 0) { if (e.recT > 0) { e.recT -= dt; mover(e, -vx * vel * .7 * dt, -vy * vel * .7 * dt, e.r * .7); } else if (dd > e.r + 9) mover(e, vx * vel * dt, vy * vel * dt, e.r * .7); toque();
        if (e.cd <= 0 && dd < 125 && dd > 32 && lineaLibre(e, tg)) { e.estado = 1; e.tEst = .5; aviso(e, .5); sfx("chargeup", e.x, e.y, .6); } }
      else if (e.estado === 1) { e.tEst -= dt; if (e.tEst <= 0) { e.estado = 2; e.tEst = .4; e.cdir = a; e.cv = Math.min(230, (dd + 12) / .4); sfx("dash", e.x, e.y, .8); } }
      else { e.tEst -= dt; mover(e, Math.cos(e.cdir) * e.cv * dt, Math.sin(e.cdir) * e.cv * dt, e.r * .7); e.alt = Math.sin(Math.max(0, e.tEst) / .4 * Math.PI) * 14; toque();
        if (e.tEst <= 0 || e.chocaX || e.chocaY) { e.estado = 0; e.alt = 0; e.cd = 1.9 + Math.random() * 1.2; e.chocaX = e.chocaY = false; e.stun = .5; ev("puff", e.x, e.y, 0); } }
      break;
    case "explota":      // corre, enciende la mecha y estalla al lado tuyo
      if (e.estado === 0) { mover(e, vx * vel * dt, vy * vel * dt, e.r * .7); if (dd < 26) { e.estado = 1; e.tEst = .7; aviso(e, .7); sfx("alert", e.x, e.y, .7); } }
      else { e.tEst -= dt; e.golpe = Math.max(e.golpe, .05);
        if (e.tEst <= 0) { ev("boom", e.x, e.y, 30); sfx("blast", e.x, e.y); ev("shake", 0, 0, 3); for (const q of J.jug) if (!q.caido && dist(e, q) < 36) danarJugador(q, d.dano * e.mdano, e.x, e.y); for (const q of J.en) if (!q.muerto && q !== e && !q.jefe && dist(e, q) < 34) danarEnemigo(q, 24, null, false); matar(e, null); return; } }
      break;
    case "cura": {       // sostiene su distancia, cura a los demás y escupe huesos
      if (dd < 95) mover(e, -vx * vel * dt, -vy * vel * dt, e.r * .7); else if (dd > 140) mover(e, vx * vel * dt, vy * vel * dt, e.r * .7);
      if (e.avisoT > 0) { e.avisoT -= dt; if (e.avisoT <= 0) { for (const q of J.en) if (!q.muerto && q !== e && q.nace <= 0 && dist(e, q) < 100 && q.hp < q.hpMax) { const h = Math.round(q.hpMax * .3); q.hp = Math.min(q.hpMax, q.hp + h); ev("num", q.x, q.y - 10, h, 3); }
          ev("onda", e.x, e.y, 50, palIdx("#60ff80")); sfx("dewdrop", e.x, e.y); dispararPatron(e, tg); } break; }
      if (e.cd <= 0) { e.avisoT = .6; aviso(e, .6); e.cd = d.cd; }
      toque(); break; }
    case "tirador": case "abanico": case "anillo": case "teleport": case "rafaga": {
      const ideal = d.dist || 90;
      if (e.raf > 0) { e.rafT -= dt; if (e.rafT <= 0) { dispararPatron(e, tg); e.raf--; e.rafT = .13; } }
      if (e.avisoT > 0) { e.avisoT -= dt; if (e.avisoT <= 0) { dispararPatron(e, tg); if (d.ia === "rafaga") { e.raf = 2; e.rafT = .13; } } break; }
      if (dd > ideal + 12) mover(e, vx * vel * dt, vy * vel * dt, e.r * .7);
      else if (dd < ideal - 30) mover(e, -vx * vel * dt * .8, -vy * vel * dt * .8, e.r * .7);
      else { e.orb = e.orb || (Math.random() < .5 ? 1 : -1); mover(e, -vy * e.orb * vel * .5 * dt, vx * e.orb * vel * .5 * dt, e.r * .7); }
      if (e.chocaX || e.chocaY) { e.orb = -(e.orb || 1); e.chocaX = e.chocaY = false; }
      if (e.cd <= 0 && dd < ideal + 80 && lineaLibre(e, tg)) { e.avisoT = .45; aviso(e, .45); e.cd = d.cd * (.8 + Math.random() * .5); }
      toque(); break; }
    case "torreta":
      if (e.avisoT > 0) { e.avisoT -= dt; if (e.avisoT <= 0) dispararPatron(e, tg); break; }
      if (e.cd <= 0 && dd < 170 && lineaLibre(e, tg)) { e.avisoT = .4; aviso(e, .4); e.cd = d.cd; }
      break;
    case "embestida":
      if (e.estado === 0) { mover(e, vx * vel * dt, vy * vel * dt, e.r * .7); toque(); if (e.cd <= 0 && dd < 120 && dd > 30 && lineaLibre(e, tg)) { e.estado = 1; e.tEst = .55; e.cdir = a; aviso(e, .55); } }
      else if (e.estado === 1) { e.tEst -= dt; if (e.tEst <= 0) { e.estado = 2; e.tEst = .42; } }
      else { e.tEst -= dt; mover(e, Math.cos(e.cdir) * d.carga * dt, Math.sin(e.cdir) * d.carga * dt, e.r * .7); toque(); if (e.chocaX || e.chocaY || e.tEst <= 0) { e.estado = 0; e.cd = 1.4 + Math.random(); e.chocaX = e.chocaY = false; e.stun = .5; } }
      break;
    case "invoca":
      if (dd < 100) mover(e, -vx * vel * dt, -vy * vel * dt, e.r * .7); else if (dd > 150) mover(e, vx * vel * dt, vy * vel * dt, e.r * .7);
      if (e.avisoT > 0) { e.avisoT -= dt; if (e.avisoT <= 0) { for (let i = 0; i < d.n; i++) { if (J.en.length < 40) { const a2 = Math.random() * TAU; crearEnemigo(d.invoca, e.x + Math.cos(a2) * 18, e.y + Math.sin(a2) * 18, { sala: e.sala, sinElite: true }); } } sfx("evoke", e.x, e.y); } break; }
      if (e.cd <= 0 && J.en.length < 26) { e.avisoT = .8; aviso(e, .8); e.cd = d.cd; }
      break;
  }
  if (e.aviso > 0) e.aviso -= dt;
}
function dispararPatron(e, tg) {
  const d = e.def, [n, abre, v, est, col] = d.disp || [1, 0, 100, "orbe", "#ff8040"];
  const a = ang(e, tg);
  sfx(est === "fuego" ? "burning" : est === "rayo" ? "zap" : "hit_magic", e.x, e.y);
  if (d.ia === "anillo") { const o = Math.random() * TAU; for (let i = 0; i < n; i++) disparoEnemigo(e, o + i / n * TAU, v, est, col, 1, d.efecto); }
  else if (d.ia === "torreta" && n > 4) { const o = e.t; for (let i = 0; i < n; i++) disparoEnemigo(e, o + i / n * TAU, v, est, col, 1, d.efecto); }
  else for (let i = 0; i < n; i++) disparoEnemigo(e, a + (n > 1 ? (i / (n - 1) - .5) * abre * 2 : 0) + (Math.random() - .5) * .06, v, est, col, 1, d.efecto, d.teledirigida);
  if (d.ia === "teleport") {
    for (let i = 0; i < 12; i++) { const a2 = Math.random() * TAU, r = 60 + Math.random() * 40, x = tg.x + Math.cos(a2) * r, y = tg.y + Math.sin(a2) * r; if (!bloqueado(x, y) && !bloqueado(x + 5, y) && !bloqueado(x - 5, y)) { ev("puff", e.x, e.y, 0); e.x = x; e.y = y; ev("puff", x, y, 0); break; } }
  }
}

// ------------------------------------------------------------ jefes
function actualizarJefe(b, dt) {
  const d = b.def, tg = objetivoDe(b);
  const f = b.hp / b.hpMax, fase = f < .33 ? 2 : f < .66 ? 1 : 0;
  if (fase > b.fase) { b.fase = fase; ev("fase", b.x, b.y, fase); ev("shake", 0, 0, 6); sfx("jv_" + (d.fam || "bestia") + "_roar", b.x, b.y); ev("msg", b.x, b.y - b.r * (d.esc || 2) - 22, fase > 1 ? "¡FURIA TOTAL!" : "¡Se enfurece!"); b.cana = null; b.ond = null; b.torb = null; b.cast = null; b.cd = 1.2; b.salto = null; b.dash = null; if (J.d.id >= 3) { for (let i = 0; i < 16; i++) disparoEnemigo(b, i / 16 * TAU, 70, d.ataques[0].estilo || "orbe", d.color, .8); } }
  const furia = 1 + .28 * b.fase;
  const sala = J.mapa.salas[b.sala];
  jefeTick(b, dt);
  if (b.rabia > 0) b.rabia -= dt;
  const vel = b.vel * (b.lento > 0 ? .6 : 1) * (1 + .12 * b.fase) * (b.rabia > 0 ? 1.85 : 1);
  b.cd -= dt;
  if (b.stun > 0 && !b.cast) { /* los jefes casi no se aturden */ b.stun = Math.min(b.stun, .3); }
  b.cdC = (b.cdC || 0) - dt;
  if (b.aviso > 0) b.aviso -= dt;
  const toque = () => { if (b.cdC <= 0) for (const p of J.jug) if (!p.caido && dist(b, p) < b.r * .8 + 5) { danarJugador(p, d.dano * b.mdano * .8, b.x, b.y); b.cdC = 1; } };
  // acciones en curso
  if (b.salto) {
    const s = b.salto; s.t += dt; const k = clamp(s.t / s.dur, 0, 1);
    b.x = s.x0 + (s.x1 - s.x0) * k; b.y = s.y0 + (s.y1 - s.y0) * k; b.alt = Math.sin(k * Math.PI) * 26; b.invul = k > .1 && k < .9;
    if (k >= 1) { b.salto = null; b.alt = 0; b.invul = false; ev("shake", 0, 0, 6); ev("onda", b.x, b.y, 44, palIdx(d.color)); sfx("hit_crush", b.x, b.y);
      for (const p of J.jug) if (!p.caido && dist(b, p) < 40) danarJugador(p, d.dano * b.mdano * s.dano, b.x, b.y);
      const n = 12 + 4 * b.fase; for (let i = 0; i < n; i++) disparoEnemigo(b, i / n * TAU, 95, "orbe", d.color, .6);
      b.cd = 1.2 / furia; }
    return;
  }
  if (b.dash) {
    const s = b.dash;
    if (s.t < 0) { s.t += dt; b.aviso = -s.t; b.avisoMax = s.pre; if (tg && s.t < -.2) s.dir = ang(b, tg); }
    else { s.t += dt; mover(b, Math.cos(s.dir) * s.v * dt, Math.sin(s.dir) * s.v * dt, b.r * .7); toque();
      if (b.chocaX || b.chocaY || s.t > .6) { b.chocaX = b.chocaY = false; s.veces--; if (s.veces > 0) { s.t = -.45; s.pre = .45; } else { b.dash = null; b.cd = 1.4 / furia; b.stun = .3; } } }
    return;
  }
  if (b.barr) {        // barrido: abanico de proyectiles que gira (o se dispersa al azar)
    const s = b.barr; s.t += dt; s.e -= dt;
    if (s.e <= 0) { s.e = s.modo === "azar" ? .045 : .055; const k = clamp(s.t / s.dur, 0, 1), a = s.modo === "azar" ? Math.random() * TAU : s.a0 + (s.a1 - s.a0) * k; disparoEnemigo(b, a, s.v * (1 + .06 * b.fase), s.estilo, s.color, .75); if (s.modo !== "azar") disparoEnemigo(b, a + Math.PI, s.v * (1 + .06 * b.fase), s.estilo, s.color, .75); }
    if (s.t >= s.dur) { b.barr = null; b.cd = 1.4 / furia; }
    return;
  }
  if (b.spi) {
    const s = b.spi; s.t -= dt; s.e -= dt;
    if (s.e <= 0) { s.e = .075; s.a += .3 * s.dir; for (let k = 0; k < s.brazos; k++) disparoEnemigo(b, s.a + k / s.brazos * TAU, s.v * (1 + .08 * b.fase), s.estilo, s.color, .7, s.efecto); if (!(s.n = (s.n || 0) + 1) % 6) sfx("hit_magic", b.x, b.y); }
    if (s.t <= 0) { b.spi = null; b.cd = 1.4 / furia; }
    return;
  }
  if (b.salva) {
    const s = b.salva; s.e -= dt;
    if (s.e <= 0 && tg) { s.e = .11; s.n--; disparoEnemigo(b, ang(b, tg) + (Math.random() - .5) * .12, s.v, s.estilo, s.color, .9); sfx("hit_arrow", b.x, b.y); if (s.n <= 0) { b.salva = null; b.cd = 1.4 / furia; } }
    return;
  }
  if (estadosJefe2(b, dt, tg, furia)) return;
  if (b.cast) {
    b.cast.t += dt; b.aviso = b.cast.dur - b.cast.t; b.avisoMax = b.cast.dur;
    if (b.cast.t >= b.cast.dur) { const c = b.cast; b.cast = null; ejecutarAtaque(b, c.a, tg, sala, fase); }
    return;
  }
  // moverse
  if (tg && vel > 0 && !(b.fijo > 0)) {
    const dd = dist(b, tg), a = ang(b, tg);
    if (tg.x < b.x - 2) b.dirx = -1; else if (tg.x > b.x + 2) b.dirx = 1;
    const ideal = 70 + b.r;
    if (dd > ideal + 20) mover(b, Math.cos(a) * vel * dt, Math.sin(a) * vel * dt, b.r * .7);
    else if (dd < ideal - 25) mover(b, -Math.cos(a) * vel * .6 * dt, -Math.sin(a) * vel * .6 * dt, b.r * .7);
    else { b.orb = b.orb || (Math.random() < .5 ? 1 : -1); mover(b, -Math.sin(a) * b.orb * vel * .5 * dt, Math.cos(a) * b.orb * vel * .5 * dt, b.r * .7); }
    if (b.chocaX || b.chocaY) { b.orb = -(b.orb || 1); b.chocaX = b.chocaY = false; }
  }
  toque();
  if (b.cd <= 0 && tg) {
    const tot = d.ataques.reduce((s, a) => s + a.p, 0); let r = Math.random() * tot, at = d.ataques[0];
    for (const a of d.ataques) { r -= a.p; if (r <= 0) { at = a; break; } }
    if (at === b.ultAt && Math.random() < .6) at = d.ataques[(Math.random() * d.ataques.length) | 0];
    b.ultAt = at; b.cast = { a: at, t: 0, dur: (at.t === "embestida" ? .15 : at.t === "lluvia" ? .7 : at.t === "canaliza" || at.t === "escudo" ? .5 : .8) * Math.pow(.88, b.fase) };
    if (at.x) ev("msg", b.x, b.y - b.r * (d.esc || 2) - 14, at.x); sfx("jv_" + (d.fam || "bestia") + "_atk", b.x, b.y);
    if (at.t === "salto") b.cast.dur = .55;
  }
}
function ejecutarAtaque(b, at, tg, sala, fase) {
  const d = b.def, k = 1 + .18 * fase;
  const f = at.efecto;
  switch (at.t) {
    case "anillo": { const n = Math.round(at.n * (1 + .15 * fase)), o = Math.random() * TAU; for (let i = 0; i < n; i++) disparoEnemigo(b, o + i / n * TAU, at.v, at.estilo, at.color, .75, f); sfx("hit_magic", b.x, b.y); b.cd = 1.7 / (1 + .25 * fase); break; }
    case "rafaga": { const n = at.n + fase * 2, a = tg ? ang(b, tg) : 0; for (let i = 0; i < n; i++) disparoEnemigo(b, a + (n > 1 ? (i / (n - 1) - .5) * at.abre * 2 : 0), at.v * (1 + .05 * fase), at.estilo, at.color, .8, f); sfx("hit_magic", b.x, b.y); b.cd = 1.5 / (1 + .25 * fase); break; }
    case "barrido": if (tg) { const a = ang(b, tg), lado = Math.random() < .5 ? 1 : -1; b.barr = { t: 0, e: 0, dur: 1.5 + .2 * fase, a0: a - 1.0 * lado, a1: a + 1.0 * lado, v: at.v, estilo: at.estilo, color: at.color }; sfx("ray", b.x, b.y); } break;
    case "dispersion": b.barr = { t: 0, e: 0, dur: 1.1 + .2 * fase, modo: "azar", v: at.v, estilo: at.estilo, color: at.color }; sfx("hit_magic", b.x, b.y); break;
    case "cruz": if (tg) { for (let k = -6; k <= 6; k++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const x = tg.x + dx * k * 19, y = tg.y + dy * k * 19; if (!bloqueado(x, y)) J.zon.push({ id: J.idc++, x, y, r: at.rad, t: -Math.abs(k) * .06, warn: .9, dano: d.dano * b.mdano * 1.1, de: 0, col: at.color }); } sfx("chargeup", b.x, b.y); b.cd = 2 / (1 + .25 * fase); } break;
    case "terremoto": { for (let a_ = 0; a_ < 3; a_++) { const n = 8 + a_ * 6; for (let i = 0; i < n; i++) { const an = i / n * TAU + a_ * .3, x = b.x + Math.cos(an) * (34 + a_ * 30), y = b.y + Math.sin(an) * (34 + a_ * 30); if (!bloqueado(x, y)) J.zon.push({ id: J.idc++, x, y, r: at.rad, t: -a_ * .38, warn: .85, dano: d.dano * b.mdano * 1.1, de: 0, col: at.color }); } } ev("shake", 0, 0, 4); sfx("falling", b.x, b.y); b.cd = 2 / (1 + .25 * fase); break; }
    case "rabia": b.rabia = 3.5 + fase; ev("onda", b.x, b.y, 60, palIdx(d.color)); sfx("howl", b.x, b.y); b.cd = .6; break;
    case "salva": b.salva = { n: at.n + fase * 3, e: 0, v: at.v, estilo: at.estilo, color: at.color }; break;
    case "espiral": b.spi = { t: at.dur * (1 + .15 * fase), e: 0, a: Math.random() * TAU, brazos: at.brazos + (fase > 1 ? 1 : 0), v: at.v, estilo: at.estilo, color: at.color, dir: Math.random() < .5 ? 1 : -1, efecto: f }; break;
    case "embestida": b.dash = { t: -.5, pre: .5, v: at.v, dir: tg ? ang(b, tg) : 0, veces: (at.veces || 1) + (fase > 1 ? 1 : 0) }; sfx("chargeup", b.x, b.y); break;
    case "salto": if (tg) { const x1 = tg.x, y1 = tg.y; b.salto = { x0: b.x, y0: b.y, x1: bloqueado(x1, y1) ? b.x : x1, y1: bloqueado(x1, y1) ? b.y : y1, t: 0, dur: .7, dano: at.dano }; sfx("falling", b.x, b.y); } break;
    case "invoca": { const n = at.n + (fase ? 1 : 0); for (let i = 0; i < n && J.en.length < 26; i++) { const a2 = i / n * TAU, x = b.x + Math.cos(a2) * 30, y = b.y + Math.sin(a2) * 30; if (!bloqueado(x, y)) crearEnemigo(at.tipo, x, y, { sala: b.sala, sinElite: true }); } sfx("evoke", b.x, b.y); b.cd = 2.2; break; }
    case "lluvia": {
      const n = Math.round(at.n * k);
      for (let i = 0; i < n; i++) {
        const p = vivos()[i % Math.max(1, vivos().length)] || tg; if (!p) break;
        const x = i % 3 === 0 ? p.x : p.x + (Math.random() - .5) * 150, y = i % 3 === 0 ? p.y : p.y + (Math.random() - .5) * 110;
        if (!bloqueado(x, y)) J.zon.push({ id: J.idc++, x, y, r: at.rad, t: -(i * .08), warn: .9, dano: d.dano * b.mdano * 1.15, de: 0, col: at.color });
      }
      sfx("chargeup", b.x, b.y); b.cd = 2 / (1 + .25 * fase); break; }
    case "muro": {
      const s = sala, lado = (Math.random() * 4) | 0, n = Math.round((lado < 2 ? s.w : s.h) * T / 11), hueco = (Math.random() * (n - at.hueco - 2) + 1) | 0;
      for (let i = 0; i < n; i++) {
        if (i >= hueco && i < hueco + at.hueco + (fase ? 0 : 1)) continue;
        let x, y, vx = 0, vy = 0;
        if (lado === 0) { x = s.x * T + i * 11 + 4; y = s.y * T + 4; vy = at.v; } else if (lado === 1) { x = s.x * T + i * 11 + 4; y = (s.y + s.h) * T - 4; vy = -at.v; }
        else if (lado === 2) { x = s.x * T + 4; y = s.y * T + i * 11 + 4; vx = at.v; } else { x = (s.x + s.w) * T - 4; y = s.y * T + i * 11 + 4; vx = -at.v; }
        J.bal.push({ id: J.idc++, x, y, vx, vy, r: 3, dano: d.dano * b.mdano * .8, vida: 9, de: 0, est: at.estilo, col: at.color, perf: 0, ignoraMuro: true });
      }
      sfx("ray", b.x, b.y); b.cd = 2 / (1 + .25 * fase); break; }
    case "persigue": { const n = at.n + fase; for (let i = 0; i < n; i++) { const bl = disparoEnemigo(b, i / n * TAU + Math.random(), at.v, at.estilo, at.color, 1, f, true); bl.vida = 5.5; bl.r = 3.5; } sfx("ghost", b.x, b.y); b.cd = 2.4; break; }
    case "teleport": {
      if (tg) { for (let i = 0; i < 12; i++) { const a2 = Math.random() * TAU, r = 70 + Math.random() * 50, x = tg.x + Math.cos(a2) * r, y = tg.y + Math.sin(a2) * r; if (!bloqueado(x, y) && !bloqueado(x + 8, y) && !bloqueado(x - 8, y) && !bloqueado(x, y + 8) && !bloqueado(x, y - 8)) { ev("puff", b.x, b.y, 0); b.x = x; b.y = y; ev("puff", x, y, 0); break; } }
        const n = at.n + fase * 2, a = ang(b, tg); for (let i = 0; i < n; i++) disparoEnemigo(b, a + (i / (n - 1) - .5) * at.abre * 2, at.v, at.estilo, at.color, .85); sfx("hit_magic", b.x, b.y); }
      b.cd = 1.3; break; }
    default: ataqueNuevo(b, at, tg, sala, fase);
  }
}

// (las zonas de aviso, charcos, minas y láseres viven en jefes2.js)
function actualizarPickups(dt) {
  for (const k of J.pk) {
    k.t += dt; k.x += k.vx * dt; k.y += k.vy * dt; const fr = Math.pow(.04, dt); k.vx *= fr; k.vy *= fr;
    if (bloqueado(k.x, k.y)) { k.x -= k.vx * dt; k.y -= k.vy * dt; k.vx = k.vy = 0; }
    let tomado = false;
    for (const p of J.jug) {
      if (p.caido || tomado) continue;
      if (k.k === "hp" && p.hp >= p.hpMax) continue;
      const d = Math.hypot(p.x - k.x, p.y - k.y), im = 26 + p.mods.iman;
      if (k.t > .35 && d < im) { const a = Math.atan2(p.y - k.y, p.x - k.x), s = 140 + (im - d) * 4; k.x += Math.cos(a) * s * dt; k.y += Math.sin(a) * s * dt; }
      if (k.t > .3 && d < 9) {
        if (k.k === "oro") { p.oro += k.v; sfx("gold", k.x, k.y); }
        else if (k.k === "en") { p.en = Math.min(p.enMax, p.en + k.v); sfx("dewdrop", k.x, k.y); }
        else if (k.k === "hp") { p.hp = Math.min(p.hpMax, p.hp + k.v); sfx("drink", k.x, k.y); ev("num", p.x, p.y - 10, k.v, 3); }
        else if (k.k === "gema") { p.gemas = (p.gemas || 0) + k.v; sfx("badge", k.x, k.y); ev("msg", p.x, p.y - 12, "+1 gema"); }
        k.muerto = true; tomado = true;
      }
    }
  }
  J.pk = J.pk.filter(k => !k.muerto && k.t < 120);
}
function comprobarFin() { if (J.jug.every(p => p.caido)) terminar(false); }
function terminar(victoria) {
  if (J.fin) return;
  J.fin = { victoria, piso: J.piso, t: J.t, kills: J.stats.kills, jefes: J.stats.jefes, dif: J.dif };
  J.finT = 0; if (!victoria) J.hs = 1.5; ev("fin", 0, 0, victoria ? 1 : 0); sfx(victoria ? "mastery" : "death", 0, 0);
}

// ------------------------------------------------------------ bucle principal
function actualizar(dt) {
  if (!J) return;
  if (J.hs > 0) { J.hs -= dt; dt *= .12; }
  J.t += dt; if (J.comboT > 0) { J.comboT -= dt; if (J.comboT <= 0) J.combo = 0; }
  if (J.fin) { J.finT += dt; }
  if (J.transicion > 0) { J.transicion -= dt; if (J.transicion <= 0) { nuevoPiso(J.siguiente); } return; }
  for (const p of J.jug) actualizarJugador(p, dt);
  actualizarSalas(dt);
  for (const e of J.en) actualizarEnemigo(e, dt);
  // los enemigos no se amontonan
  for (let i = 0; i < J.en.length; i++) { const a = J.en[i]; if (a.muerto || a.nace > 0) continue; for (let k = i + 1; k < J.en.length; k++) { const b = J.en[k]; if (b.muerto || b.nace > 0) continue; const dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy), mn = a.r + b.r - 1; if (dd < mn && dd > .01) { const f = (mn - dd) * .5; if (!a.jefe) mover(a, -dx / dd * f, -dy / dd * f, a.r * .7); if (!b.jefe) mover(b, dx / dd * f, dy / dd * f, b.r * .7); } } }
  // los jugadores son sólidos: los enemigos no se montan encima ni se quedan pegados (el dash los atraviesa)
  for (const p of J.jug) { if (p.caido || p.dash) continue; for (const e of J.en) { if (e.muerto || e.nace > 0 || e.fantasma) continue;
    const dx = e.x - p.x, dy = e.y - p.y, dd = Math.hypot(dx, dy), mn = e.r * .85 + 7; if (dd >= mn) continue; const nx = dd > .01 ? dx / dd : 1, ny = dd > .01 ? dy / dd : 0, f = mn - dd;
    if (e.jefe) mover(p, -nx * f, -ny * f, 4); else { e.chocaX = e.chocaY = false; const ox = e.x, oy = e.y; mover(e, nx * f * .8, ny * f * .8, e.r * .7); const hecho = Math.hypot(e.x - ox, e.y - oy); if (hecho < f * .5) mover(p, -nx * (f - hecho) * .6, -ny * (f - hecho) * .6, 4); } } }
  if (J.difer && J.difer.length) { for (const x of J.difer) { x.t -= dt; if (x.t <= 0) { x.hecho = true; x.fn(); } } J.difer = J.difer.filter(x => !x.hecho); }
  actualizarBalas(dt); actualizarZonas(dt); actualizarPinchos(); actualizarTrampas(dt); actualizarEspinas(dt); actualizarPasto(); actualizarPickups(dt);
  J.en = J.en.filter(e => !e.muerto);
  J.prop = J.prop.filter(o => !o.muerto);
  for (const o of J.prop) if (o.pausa) o.pausa = Math.max(0, o.pausa - dt);
}
