// Coronas de Niebla: reglas de la partida (sin dibujo). Sprites de Pixel Dungeon, GPLv3.
"use strict";

let G = null; // partida en curso
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const limita = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = () => G.r();
const emit = ev => { if (G.ev.length < 300) G.ev.push(ev); };
const aviso = (p, txt, x, y, tipo) => emit({ e: "aviso", p, txt, x, y, tipo });

// ---------------------------------------------------------------- consultas
const ent = id => G.porId.get(id);
const vivo = e => e && e.hp > 0 && !e.fuera;
const esU = e => e.k === "u", esE = e => e.k === "b";
const enemigos = (a, b) => a.equipo >= 0 && b.equipo >= 0 && a.equipo !== b.equipo;
const jug = e => G.jug[e.o];
const casilla = (x, y) => (y / TILE | 0) * G.N + (x / TILE | 0);
const dentro = (tx, ty) => tx >= 0 && ty >= 0 && tx < G.N && ty < G.N;
function libre(tx, ty) {
  if (!dentro(tx, ty)) return false;
  const i = ty * G.N + tx, t = G.t[i];
  return (t === T_PASTO || t === T_CAMINO) && !G.occ[i];
}
// distancia de borde a borde
function distA(a, b) {
  if (b.k === "u") return Math.hypot(a.x - b.x, a.y - b.y) - (a.r || 0) - b.r;
  const m = b.tam * TILE / 2;
  return Math.hypot(Math.max(Math.abs(a.x - b.x) - m, 0), Math.max(Math.abs(a.y - b.y) - m, 0)) - (a.r || 0);
}
const esDeNoche = () => (G.t_ / DIA) % 2 >= 1;
const misEdificios = (p, tipo, listos) => G.ents.filter(e => e.k === "b" && e.o === p && e.hp > 0 && (!tipo || e.tipo === tipo) && (!listos || e.obra >= 1));
const misUnidades = p => G.ents.filter(e => e.k === "u" && e.o === p && e.hp > 0);
const misHeroes = p => G.ents.filter(e => e.k === "u" && e.o === p && e.hero && e.hp > 0);
const tierDe = p => G.ents.reduce((m, e) => e.k === "b" && e.o === p && e.tipo === "sede" && e.hp > 0 ? Math.max(m, e.tier) : m, 0);
function comidaDe(p) {
  let usada = 0, tope = 0;
  for (const e of G.ents) {
    if (e.o !== p || e.hp <= 0) continue;
    if (e.k === "u") usada += e.comida;
    else if (e.k === "b") {
      if (e.obra >= 1) tope += ROLES_E[e.tipo].comida || 0;
      for (const q of e.cola) if (q.clase === "u") usada += TIPOS[q.q].comida; else if (q.clase === "h" || q.clase === "r") usada += 5;
    }
  }
  return { usada, tope: Math.min(tope, G.comidaMax) };
}
const mantenimiento = usada => usada > 80 ? .4 : usada > 50 ? .7 : 1;
function ganarOro(p, n) {
  const j = G.jug[p];
  const k = mantenimiento(comidaDe(p).usada) * j.ventaja;
  j.oro += n * k; j.stats.oro += n * k;
}

// ---------------------------------------------------------------- crear partida
function crearPartida(cfg) {
  const m = crearMapa(cfg.mapa, cfg.semilla);
  G = {
    cfg, mapa: m, N: m.N, t: m.t, occ: new Int32Array(m.N * m.N), lena: new Uint16Array(m.N * m.N),
    ents: [], porId: new Map(), sig: 1, jug: [], balas: [], zonas: [], cadaveres: [], suelo: [], ojos: [], campos: [], ev: [], talados: [],
    t_: 0, r: azar(cfg.semilla * 7 + 3), fin: null, arboles: 0, cambiosMapa: [],
  };
  for (let i = 0; i < G.t.length; i++) if (G.t[i] === T_ARBOL) G.lena[i] = 60;
  // lugares de inicio
  const n = cfg.jugadores.length, orden = [];
  cfg.jugadores.map((c, i) => [c.equipo ?? i, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([, i], k) => orden[i] = Math.round(k * m.bases.length / n));
  // con mucha gente cada ejercito es mas chico, para que el celular aguante
  G.comidaMax = n <= 4 ? COMIDA_MAX : n <= 6 ? 80 : n <= 8 ? 70 : 55;
  cfg.jugadores.forEach((c, i) => {
    const base = m.bases[orden[i]];
    G.jug.push({
      id: i, raza: c.raza, bot: !!c.bot, nivel: c.nivel || 1, equipo: c.equipo ?? i, nombre: c.nombre || NOMBRE_COLOR[i],
      color: COLORES[i], oro: 500, mad: 150, mej: { armas: 0, armadura: 0, lena: 0, magia: 0 }, caidos: [], primerHeroe: false,
      vivo: true, base: { x: base.x * TILE, y: base.y * TILE }, ventaja: c.bot ? [0.85, 1, 1.25][c.nivel ?? 1] : 1,
      existencias: {}, stats: { oro: 0, mad: 0, bajas: 0, perdidas: 0 },
    });
  });
  for (const mn of m.minas) crearMina(mn.x, mn.y, mn.oro);
  for (const s of m.sitios) crearSitio(s.tipo, s.x, s.y);
  G.jug.forEach((j, i) => iniciarBase(i, m.bases[orden[i]]));
  for (const c of m.campos) crearCampo(c);
  return G;
}

function agrega(e) { e.id = G.sig++; G.ents.push(e); G.porId.set(e.id, e); return e; }
function ocupar(e, v) {
  for (let y = e.ty; y < e.ty + e.tam; y++) for (let x = e.tx; x < e.tx + e.tam; x++) if (dentro(x, y)) G.occ[y * G.N + x] = v;
}
function crearMina(cx, cy, oro) {
  const m = agrega({ k: "m", tipo: "mina", o: -1, equipo: -1, tam: 3, tx: cx - 1, ty: cy - 1, x: cx * TILE + 8, y: cy * TILE + 8, hp: 1, max: 1, oro, pozo: 0, cola: [] });
  ocupar(m, m.id); return m;
}
function crearSitio(tipo, cx, cy) {
  const tam = tipo === "fuente" ? 2 : 3;
  const s = agrega({ k: "n", tipo, o: -1, equipo: -1, tam, tx: cx - 1, ty: cy - 1, x: (cx - 1) * TILE + tam * 8, y: (cy - 1) * TILE + tam * 8, hp: 1, max: 1, stock: {}, cola: [] });
  ocupar(s, s.id); return s;
}
function crearEdificio(p, tipo, tx, ty, listo) {
  const d = ROLES_E[tipo];
  const e = agrega({ k: "b", tipo, o: p, equipo: G.jug[p].equipo, tam: d.tam, tx, ty, x: tx * TILE + d.tam * 8, y: ty * TILE + d.tam * 8,
    max: d.hp, hp: listo ? d.hp : d.hp * .1, obra: listo ? 1 : 0, tier: 1, cola: [], reunion: null, dentro: [], cdA: 0, buffs: [], golpe: 0, stock: {} });
  ocupar(e, e.id);
  return e;
}
function crearUnidad(p, tipo, x, y) {
  const d = TIPOS[tipo], equipo = p >= 0 ? G.jug[p].equipo : 99;
  const u = agrega({ k: "u", tipo, rol: d.rol, o: p, equipo, x, y, r: d.rol === "asedio" || d.rol === "pesado" || d.hp > 700 ? 7 : 5,
    max: d.hp, hp: d.hp, maxm: d.mana || 0, mana: (d.mana || 0) / 2, comida: d.comida || 0, aire: !!d.aire,
    ord: { t: "nada" }, cola: [], camino: null, cdA: 0, buffs: [], aura: {}, cds: {}, anim: 0, mira: 1, golpe: 0, carga: null, auto: true });
  return u;
}
function crearHeroe(p, clave, x, y) {
  const d = HEROES[clave], j = G.jug[p];
  const u = agrega({ k: "u", tipo: clave, rol: "heroe", hero: clave, o: p, equipo: j.equipo, x, y, r: 6, max: d.hp, hp: d.hp, maxm: d.mana, mana: d.mana,
    comida: 5, aire: false, ord: { t: "nada" }, cola: [], camino: null, cdA: 0, buffs: [], aura: {}, cds: {}, anim: 0, mira: 1, golpe: 0, carga: null,
    lv: 1, xp: 0, pts: 1, hab: [0, 0, 0, 0], inv: [null, null, null, null, null, null], extra: { dmg: 0, hp: 0 }, auto: j.bot, renacido: -999 });
  recalcula(u); u.hp = u.max; u.mana = u.maxm;
  return u;
}
function iniciarBase(p, base) {
  const j = G.jug[p], mina = G.ents.filter(e => e.k === "m").reduce((a, b) => dist({ x: base.x * TILE, y: base.y * TILE }, a) < dist({ x: base.x * TILE, y: base.y * TILE }, b) ? a : b);
  crearEdificio(p, "sede", base.x - 2, base.y - 2, true);
  const sede = G.ents[G.ents.length - 1];
  const directo = j.raza === "cripta" || j.raza === "bosque";
  let pozo = null;
  if (directo) { pozo = crearEdificio(p, "pozo", mina.tx, mina.ty, true); pozo.mina = mina.id; mina.pozo = pozo.id; ocupar(pozo, pozo.id); }
  const n = j.raza === "cripta" ? 3 : 5;
  for (let i = 0; i < n; i++) {
    const u = crearUnidad(p, j.raza + ".obrero", sede.x + (i - 2) * 11, sede.y + sede.tam * 8 + 8);
    sacarDeObstaculo(u);
    if (i < 4 || n === 3) ordenaU(u, { t: "recoger", res: "oro", id: directo ? pozo.id : mina.id });
    else { const a = arbolCerca(u.x, u.y, 30); if (a >= 0) ordenaU(u, { t: "recoger", res: "mad", arbol: a }); }
  }
  if (j.raza === "cripta") { const g = crearUnidad(p, "cripta.melee", sede.x + 24, sede.y + 36); sacarDeObstaculo(g); const a = arbolCerca(g.x, g.y, 30); if (a >= 0) ordenaU(g, { t: "recoger", res: "mad", arbol: a }); }
}
function crearCampo(c) {
  const grupos = CAMPOS[c.nivel], g = grupos[rnd() * grupos.length | 0];
  const campo = { x: c.x * TILE + 8, y: c.y * TILE + 8, nivel: c.nivel, ids: [], limpio: false };
  g.forEach((tipo, i) => {
    const u = crearUnidad(-1, tipo, campo.x + Math.cos(i * 2.2) * 14, campo.y + Math.sin(i * 2.2) * 14);
    u.r = TIPOS[tipo].lv >= 8 ? 9 : 6; sacarDeObstaculo(u); u.casa = { x: u.x, y: u.y }; u.campo = G.campos.length; campo.ids.push(u.id);
  });
  G.campos.push(campo);
}

// ---------------------------------------------------------------- caminos (A*)
function arbolCerca(x, y, radio, ocupados) {
  const cx = x / TILE | 0, cy = y / TILE | 0, N = G.N;
  let mejor = -1, md = 1e9;
  for (let rad = 1; rad <= radio; rad++) {
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
      const tx = cx + dx, ty = cy + dy; if (!dentro(tx, ty)) continue;
      const i = ty * N + tx; if (G.t[i] !== T_ARBOL) continue;
      if (!(libre(tx + 1, ty) || libre(tx - 1, ty) || libre(tx, ty + 1) || libre(tx, ty - 1))) continue;
      const d = dx * dx + dy * dy + (ocupados && ocupados.has(i) ? 20 : 0);
      if (d < md) { md = d; mejor = i; }
    }
    if (mejor >= 0 && rad * rad > md) break;
  }
  return mejor;
}
let ag, apadre, amarca, acerrado, aN = 0, asello = 0;
function buscaCamino(x0, y0, meta) {
  const N = G.N;
  if (aN !== N) { aN = N; ag = new Float32Array(N * N); apadre = new Int32Array(N * N); amarca = new Int32Array(N * N); acerrado = new Int32Array(N * N); }
  asello++;
  const sx = limita(x0 / TILE | 0, 0, N - 1), sy = limita(y0 / TILE | 0, 0, N - 1), s = sy * N + sx;
  const h = (x, y) => { const dx = Math.max(meta.x0 - x, 0, x - meta.x1), dy = Math.max(meta.y0 - y, 0, y - meta.y1); return Math.max(dx, dy) + .41 * Math.min(dx, dy); };
  const hf = [], hn = [];
  const mete = (n, f) => { let i = hn.length; hn.push(n); hf.push(f); while (i > 0) { const p = i - 1 >> 1; if (hf[p] <= f) break; hn[i] = hn[p]; hf[i] = hf[p]; i = p; } hn[i] = n; hf[i] = f; };
  const saca = () => {
    const top = hn[0], n = hn.pop(), f = hf.pop();
    if (hn.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn.length) break; if (c + 1 < hn.length && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hn[i] = hn[c]; hf[i] = hf[c]; i = c; } hn[i] = n; hf[i] = f; }
    return top;
  };
  ag[s] = 0; apadre[s] = -1; amarca[s] = asello; mete(s, h(sx, sy));
  let mejor = s, mh = h(sx, sy), pasos = 0;
  const tope = Math.max(3500, N * N / 5 | 0);
  while (hn.length && pasos < tope) {
    const p = saca(); if (acerrado[p] === asello) continue; acerrado[p] = asello; pasos++;
    const x = p % N, y = (p / N) | 0, hh = h(x, y);
    if (hh < mh) { mh = hh; mejor = p; }
    if (hh === 0) { mejor = p; break; }
    for (let d = 0; d < 8; d++) {
      const dx = [1, -1, 0, 0, 1, 1, -1, -1][d], dy = [0, 0, 1, -1, 1, -1, 1, -1][d], nx = x + dx, ny = y + dy;
      if (!libre(nx, ny) || (d > 3 && (!libre(x + dx, y) || !libre(x, y + dy)))) continue;
      const q = ny * N + nx, g = ag[p] + (d > 3 ? 1.414 : 1);
      if (amarca[q] !== asello || g < ag[q]) { amarca[q] = asello; ag[q] = g; apadre[q] = p; mete(q, g + h(nx, ny) * 1.05); }
    }
  }
  const camino = [];
  for (let p = mejor; p !== -1 && p !== s; p = apadre[p]) camino.push({ x: (p % N) * TILE + 8, y: ((p / N) | 0) * TILE + 8 });
  camino.reverse();
  camino.exacto = mh === 0;
  return camino;
}
function lineaLibre(x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 6);
  for (let i = 1; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
    for (const [ox, oy] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) if (!libre((x + ox) / TILE | 0, (y + oy) / TILE | 0)) return false;
  }
  return true;
}
function velocidad(u) {
  const d = defDe(u);
  let v = d.vel;
  for (const s of u.buffs) {
    if (s.k === "lento") v *= 1 - s.v; else if (s.k === "frenesi") v *= 1 + s.v * .6; else if (s.k === "invis") v *= 1.3; else if (s.k === "raices" || s.k === "aturdido" || s.k === "dormido") return 0;
  }
  v *= 1 + (u.aura.vel || 0);
  if (u.hero) for (const o of u.inv) if (o && OBJETOS[o.k].vel) v += OBJETOS[o.k].vel;
  return v;
}
// acerca la unidad a un punto o entidad hasta quedar a 'alc' de distancia. Devuelve true al llegar
function acercar(u, obj, alc, dt) {
  const esEnt = obj.k !== undefined;
  const d = esEnt ? distA(u, obj) : Math.hypot(u.x - obj.x, u.y - obj.y);
  if (d <= alc) { u.camino = null; return true; }
  const v = velocidad(u); if (v <= 0) return false;
  let tx = obj.x, ty = obj.y;
  if (!u.aire) {
    const directo = (!esEnt || obj.k === "u") && lineaLibre(u.x, u.y, obj.x, obj.y);
    if (!directo) {
      const clave = esEnt && obj.k !== "u" ? "e" + obj.id : casilla(obj.x, obj.y) + ":" + alc;
      if (!u.camino || u.claveCamino !== clave || (u.repensar -= dt) < 0) {
        let meta;
        if (esEnt && obj.k !== "u") meta = { x0: obj.tx - 1, y0: obj.ty - 1, x1: obj.tx + obj.tam, y1: obj.ty + obj.tam };
        else { const gx = obj.x / TILE | 0, gy = obj.y / TILE | 0, m = Math.max(0, (alc / TILE | 0) - 1) + (libre(gx, gy) ? 0 : 1); meta = { x0: gx - m, y0: gy - m, x1: gx + m, y1: gy + m }; }
        u.camino = buscaCamino(u.x, u.y, meta); u.claveCamino = clave; u.repensar = 2 + rnd() * 2;
      }
      const c = u.camino;
      while (c.length > 1 && (Math.hypot(c[0].x - u.x, c[0].y - u.y) < 5 || lineaLibre(u.x, u.y, c[1].x, c[1].y))) c.shift();
      if (c.length) {
        tx = c[0].x; ty = c[0].y;
        if (c.length === 1 && Math.hypot(tx - u.x, ty - u.y) < 3) { c.shift(); }
      } else if (!esEnt) { // ya no puede acercarse mas
        u.camino = null;
        return Math.hypot(u.x - obj.x, u.y - obj.y) < Math.max(alc, 26);
      }
    }
  }
  const dx = tx - u.x, dy = ty - u.y, l = Math.hypot(dx, dy) || 1, paso = Math.min(v * dt, l);
  u.x += dx / l * paso; u.y += dy / l * paso;
  u.x = limita(u.x, 6, G.N * TILE - 6); u.y = limita(u.y, 6, G.N * TILE - 6);
  if (Math.abs(dx) > 1) u.mira = dx < 0 ? -1 : 1;
  u.anda = .15;
  return false;
}
function sacarDeObstaculo(u) {
  if (u.aire) return;
  const tx = u.x / TILE | 0, ty = u.y / TILE | 0;
  if (libre(tx, ty)) return;
  for (let r = 1; r < 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++)
    if (Math.max(Math.abs(dx), Math.abs(dy)) === r && libre(tx + dx, ty + dy)) { u.x = (tx + dx) * TILE + 8; u.y = (ty + dy) * TILE + 8; u.camino = null; return; }
}
function separar(dt) {
  const celdas = new Map();
  const us = G.ents.filter(e => e.k === "u" && e.hp > 0 && !e.oculto);
  for (const u of us) { const k = (u.x / 24 | 0) + (u.y / 24 | 0) * 4096 + (u.aire ? 1e7 : 0); (celdas.get(k) || celdas.set(k, []).get(k)).push(u); }
  for (const u of us) {
    const base = (u.aire ? 1e7 : 0), cx = u.x / 24 | 0, cy = u.y / 24 | 0;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const lista = celdas.get(cx + ox + (cy + oy) * 4096 + base); if (!lista) continue;
      for (const v of lista) {
        if (v.id <= u.id) continue;
        const dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy), min = (u.r + v.r) * .9;
        if (d >= min) continue;
        // los obreros que cargan recursos se cruzan entre si
        if (u.ord.t === "recoger" && v.ord.t === "recoger") continue;
        const f = (min - d) * Math.min(1, dt * 6), ax = d > .1 ? dx / d : Math.cos(u.id), ay = d > .1 ? dy / d : Math.sin(u.id);
        const pu = u.anda > 0 && !(v.anda > 0) ? .25 : v.anda > 0 && !(u.anda > 0) ? .75 : .5;
        empuja(u, -ax * f * pu, -ay * f * pu); empuja(v, ax * f * (1 - pu), ay * f * (1 - pu));
      }
    }
  }
}
function empuja(u, dx, dy) {
  if (u.aire) { u.x += dx; u.y += dy; return; }
  if (libre((u.x + dx) / TILE | 0, u.y / TILE | 0)) u.x += dx;
  if (libre(u.x / TILE | 0, (u.y + dy) / TILE | 0)) u.y += dy;
}

// ---------------------------------------------------------------- numeros de cada unidad
const defDe = u => u.hero ? HEROES[u.hero] : TIPOS[u.tipo];
const nivelHab = (u, efecto) => { if (!u.hero) return 0; const d = HEROES[u.hero]; for (let i = 0; i < 4; i++) if (d.habs[i].efecto === efecto && u.hab[i]) return d.habs[i].v[u.hab[i] - 1]; return 0; };
const buff = (u, k) => u.buffs.find(b => b.k === k);
function ponBuff(u, k, t, v, src) {
  const b = buff(u, k);
  if (b) { b.t = Math.max(b.t, t); b.v = v; } else u.buffs.push({ k, t, v, src, tic: 0 });
}
const esMuerto = u => (u.o >= 0 && G.jug[u.o].raza === "cripta" && !u.hero) || u.tipo === "hueso" || u.tipo === "ombra" || u.tipo === "vesna" || u.tipo === "esqueleto";
function alcance(u) { const av = buff(u, "avatar"); return av && av.v.rng ? av.v.rng : defDe(u).rng; }
function dano_de(u) {
  const d = defDe(u);
  let v = d.dmg;
  if (u.hero) { v += d.sube[1] * (u.lv - 1) + u.extra.dmg; for (const o of u.inv) if (o) v += OBJETOS[o.k].dmg || 0; }
  else if (u.o >= 0) v *= 1 + .15 * G.jug[u.o].mej.armas;
  const av = buff(u, "avatar"); if (av) v += 20;
  if (alcance(u) > 30 && u.aura.punteria) v *= 1 + u.aura.punteria;
  return v;
}
function armadura(e) {
  if (e.k === "b") return ROLES_E[e.tipo].arm + (e.tier - 1) + G.jug[e.o].mej.armadura;
  const d = defDe(e);
  let v = d.arm;
  if (e.hero) { v += d.sube[3] * (e.lv - 1); for (const o of e.inv) if (o) v += OBJETOS[o.k].arm || 0; }
  else if (e.o >= 0) v += 2 * G.jug[e.o].mej.armadura;
  for (const s of e.buffs) if (s.k === "escudo") v += s.v; else if (s.k === "avatar") v += 5;
  return v + (e.aura.arm || 0);
}
function recalcula(u) {
  if (!u.hero) return;
  const d = HEROES[u.hero], f = u.hp / u.max, fm = u.maxm ? u.mana / u.maxm : 1;
  let hp = d.hp + d.sube[0] * (u.lv - 1) + u.extra.hp, mm = d.mana + d.sube[2] * (u.lv - 1);
  for (const o of u.inv) if (o) { hp += OBJETOS[o.k].hp || 0; mm += OBJETOS[o.k].mmax || 0; }
  const av = buff(u, "avatar"); if (av) hp += av.v.hp;
  u.max = hp; u.maxm = mm; u.hp = Math.max(1, hp * f); u.mana = mm * fm;
}
function ganaXP(u, n) {
  if (u.lv >= NIVEL_MAX) return;
  u.xp += n;
  while (u.lv < NIVEL_MAX && u.xp >= XP_NIVEL[u.lv + 1]) {
    u.lv++; u.pts++; recalcula(u); u.hp = Math.min(u.max, u.hp + 100);
    emit({ e: "nivel", x: u.x, y: u.y, p: u.o });
  }
}
function puedeAprender(u, i) {
  const n = u.hab[i];
  if (u.pts <= 0) return false;
  if (i === 3) return n < 1 && u.lv >= 6;
  return n < 3 && u.lv >= n * 2 + 1;
}
function aprender(u, i) { if (!puedeAprender(u, i)) return false; u.hab[i]++; u.pts--; emit({ e: "sfx", n: "aprender", p: u.o }); return true; }

// ---------------------------------------------------------------- daño y muerte
function danar(src, obj, cant, tipo, opc = {}) {
  if (!vivo(obj) || buff(obj, "invul")) return 0;
  if (obj.k === "u" && !opc.hechizo && !opc.seguro) {
    const ev = nivelHab(obj, "evasion");
    if (ev && rnd() < ev) { emit({ e: "texto", x: obj.x, y: obj.y - 14, txt: "esquiva", color: "#ddd" }); return 0; }
  }
  const def = obj.k === "b" ? "fortaleza" : obj.hero ? "heroe" : defDe(obj).def;
  let v = cant * (opc.hechizo ? (obj.hero ? .7 : obj.k === "b" ? .3 : 1) : TABLA[tipo][def]);
  if (!opc.hechizo) { const a = armadura(obj); v *= a >= 0 ? 1 / (1 + .06 * a) : 1 - a * .03; }
  obj.hp -= v; obj.golpe = .14;
  if (buff(obj, "dormido")) obj.buffs = obj.buffs.filter(b => b.k !== "dormido");
  if (src) {
    if (!opc.hechizo) {
      if (src.aura && src.aura.vamp && src.k === "u" && alcance(src) < 30 && obj.k === "u") src.hp = Math.min(src.max, src.hp + v * src.aura.vamp);
      if (obj.aura && obj.aura.espinas && src.k === "u" && alcance(src) < 30) { src.hp -= v * obj.aura.espinas; src.golpe = .1; if (src.hp <= 0) morir(src, obj); }
      if (obj.k === "b" && src.o >= 0 && G.jug[src.o].raza === "manada" && src.k === "u") G.jug[src.o].oro += v * .06;
    }
    reaccionar(obj, src);
  }
  if (obj.hp <= 0) morir(obj, src);
  return v;
}
function reaccionar(obj, src) {
  if (obj.o >= 0) {
    const j = G.jug[obj.o];
    if (!j.bot && enemigos(obj, src) && (obj.k === "b" || obj.ord.t === "recoger") && G.t_ - (j.alarma || -99) > 25) {
      j.alarma = G.t_; aviso(obj.o, obj.k === "b" ? "¡Atacan tu base!" : "¡Atacan a tus obreros!", obj.x, obj.y, "alarma");
    }
    j.golpeado = { x: obj.x, y: obj.y, t: G.t_, por: src.equipo };
  }
  if (obj.k !== "u" || src.k === "n") return;
  if (obj.campo !== undefined) { for (const id of G.campos[obj.campo].ids) { const c = ent(id); if (vivo(c) && c.ord.t === "nada") { c.ord = { t: "atacar", id: src.id, auto: true }; c.buffs = c.buffs.filter(b => b.k !== "dormido"); } } return; }
  const quieto = obj.ord.t === "nada" || (obj.ord.t === "amover" && !obj.ord.obj);
  if (quieto && obj.rol !== "obrero" && enemigos(obj, src) && (!src.aire || puedeAire(obj))) {
    if (obj.ord.t === "nada") obj.ord = { t: "atacar", id: src.id, auto: true, volver: { x: obj.x, y: obj.y } };
  }
}
const puedeAire = u => u.k !== "u" || alcance(u) > 30 || u.aire;
function morir(e, src) {
  if (e.muerto) return;
  if (e.hero) {
    const i = e.inv.findIndex(o => o && OBJETOS[o.k].renacer);
    const nv = nivelHab(e, "renacer");
    if (i >= 0) { e.inv[i] = null; recalcula(e); e.hp = e.max; emit({ e: "fx", n: "revivir", x: e.x, y: e.y }); return; }
    if (nv && G.t_ - e.renacido > 200) { e.renacido = G.t_; e.hp = e.max; e.buffs = [{ k: "invul", t: 3, v: 0 }]; emit({ e: "fx", n: "revivir", x: e.x, y: e.y }); return; }
  }
  e.muerto = true; e.hp = 0;
  const asesino = src && src.o >= 0 ? src.o : -1;
  if (e.k === "u") {
    emit({ e: "muere", x: e.x, y: e.y, spr: defDe(e).spr, mira: e.mira });
    if (e.o >= 0) { G.jug[e.o].stats.perdidas++; if (!e.hero && e.rol !== "invocado" && !e.aire) G.cadaveres.push({ x: e.x, y: e.y, tipo: e.tipo, o: e.o, t: 60 }); }
    else G.cadaveres.push({ x: e.x, y: e.y, tipo: e.tipo, o: -1, t: 60 });
    if (e.hero) {
      G.jug[e.o].caidos.push(e); aviso(e.o, "Tu héroe " + HEROES[e.hero].n + " cayó. Revívelo en el Altar.", e.x, e.y, "alarma");
    }
    if (asesino >= 0 && enemigos(e, src)) G.jug[asesino].stats.bajas++;
    // experiencia para los heroes cercanos
    if (src && e.rol !== "invocado" && enemigos(e, src)) {
      const hs = G.ents.filter(h => h.k === "u" && h.hero && h.hp > 0 && h.equipo === src.equipo && dist(h, e) < 200);
      const creep = e.o < 0;
      const base = creep ? TIPOS[e.tipo].lv * 28 + 20 : e.hero ? 120 + e.lv * 90 : Math.max(20, e.comida * 25);
      for (const h of hs) ganaXP(h, base / hs.length * (creep ? XP_CREEP[h.lv] : 1));
      if (creep && asesino >= 0) { const oro = TIPOS[e.tipo].lv * 7 + 4 + (rnd() * 6 | 0); G.jug[asesino].oro += oro; G.jug[asesino].stats.oro += oro; emit({ e: "texto", x: e.x, y: e.y - 10, txt: "+" + oro, color: "#ffd650", p: asesino }); }
    }
    if (e.campo !== undefined) {
      const c = G.campos[e.campo];
      if (c.ids.every(id => { const m = ent(id); return !vivo(m); })) {
        c.limpio = true;
        const lista = BOTIN[c.nivel];
        G.suelo.push({ id: G.sig++, k: lista[rnd() * lista.length | 0], x: e.x, y: e.y });
        emit({ e: "fx", n: "botin", x: e.x, y: e.y });
      }
    }
  } else if (e.k === "b") {
    ocupar(e, 0);
    if (e.tipo === "pozo") { const m = ent(e.mina); if (m) { m.pozo = 0; ocupar(m, m.id); } }
    for (const id of e.dentro) { const u = ent(id); if (u) { u.oculto = false; u.ord = { t: "nada" }; sacarDeObstaculo(u); } }
    emit({ e: "derrumbe", x: e.x, y: e.y, tam: e.tam });
    if (src && src.o >= 0) G.jug[src.o].stats.bajas++;
  }
}

// ---------------------------------------------------------------- ordenes
function ordenaU(u, ord, encola) {
  if (u.oculto && u.ord.t === "guarecido" && ord.t !== "salir") return;
  if (encola && u.ord.t !== "nada") { if (u.cola.length < 8) u.cola.push(ord); return; }
  u.cola = []; u.ord = ord; u.camino = null; u.objetivo = 0;
  if (ord.t !== "recoger") u.dentroT = 0;
  if (ord.t !== "recoger" && u.oculto && u.ord.t !== "guarecido") u.oculto = false;
}
function terminaOrden(u) { u.ord = u.cola.length ? u.cola.shift() : { t: "nada" }; u.camino = null; }
// orden para un grupo: se reparten en formacion
function mover(ids, x, y, atacando, encola) {
  const us = ids.map(ent).filter(u => vivo(u) && u.k === "u");
  if (!us.length) return;
  us.sort((a, b) => alcance(a) - alcance(b));
  const col = Math.ceil(Math.sqrt(us.length)), ang = Math.atan2(y - us[0].y, x - us[0].x);
  us.forEach((u, i) => {
    const f = Math.floor(i / col), c = i % col - (Math.min(col, us.length - f * col) - 1) / 2;
    let px = x - Math.cos(ang) * f * 13 - Math.sin(ang) * c * 13, py = y - Math.sin(ang) * f * 13 + Math.cos(ang) * c * 13;
    if (!u.aire && !libre(px / TILE | 0, py / TILE | 0)) { px = x; py = y; }
    if (!atacando) return ordenaU(u, { t: "mover", x: px, y: py }, encola);
    // el que ya esta pegandose con alguien no lo suelta; luego sigue hasta el punto
    const act = ent(u.ord.t === "atacar" ? u.ord.id : u.ord.obj);
    const peleando = act && puedeAtacar(u, act) && enemigos(u, act) && distA(u, act) <= alcance(u) + 24;
    ordenaU(u, { t: "amover", x: px, y: py, zx: x, zy: y, obj: peleando ? act.id : 0 }, encola);
  });
}
// recoger oro o madera con el obrero adecuado
function mandarRecoger(u, obj, arbol, encola) {
  const j = jug(u), directo = j.raza === "cripta" || j.raza === "bosque";
  if (arbol >= 0) {
    if (u.rol === "obrero" && j.raza !== "cripta" || j.raza === "cripta" && u.rol === "melee") { ordenaU(u, { t: "recoger", res: "mad", arbol }, encola); return true; }
    if (u.rol === "obrero") aviso(u.o, "Los acólitos no cortan madera: usa gules.");
    return false;
  }
  if (u.rol !== "obrero") return false;
  if (directo) {
    const pozo = obj.k === "b" ? obj : ent(obj.pozo);
    if (pozo && pozo.o === u.o) { ordenaU(u, pozo.obra >= 1 ? { t: "recoger", res: "oro", id: pozo.id } : { t: "obra", id: pozo.id }, encola); return true; }
    if (obj.k === "m" && !obj.pozo) return construir(u, "pozo", obj.tx, obj.ty, encola);
    return false;
  }
  ordenaU(u, { t: "recoger", res: "oro", id: obj.id }, encola);
  return true;
}

function ponReunion(b, r) { b.reunion = r; }
function ponAuto(u) { u.auto = !u.auto; }

// ---------------------------------------------------------------- construir, entrenar, investigar
const costoDe = (o) => ({ oro: o.oro || 0, mad: o.mad || 0 });
function puedePagar(p, oro, mad) {
  const j = G.jug[p];
  if (j.oro < oro) { aviso(p, "Falta oro (" + oro + ")"); return false; }
  if (j.mad < mad) { aviso(p, "Falta madera (" + mad + ")"); return false; }
  return true;
}
const paga = (p, oro, mad) => { G.jug[p].oro -= oro; G.jug[p].mad -= mad; };
function podrida(p, x, y) {
  return G.ents.some(e => e.k === "b" && e.o === p && e.hp > 0 && (e.tipo === "sede" || e.tipo === "granja") && Math.hypot(e.x - x, e.y - y) < (e.tipo === "sede" ? 150 : 100));
}
function sitioValido(p, tipo, tx, ty) {
  const d = ROLES_E[tipo];
  if (tipo === "pozo") return G.ents.some(m => m.k === "m" && m.tx === tx && m.ty === ty && !m.pozo);
  for (let y = ty; y < ty + d.tam; y++) for (let x = tx; x < tx + d.tam; x++) if (!libre(x, y)) return false;
  if (G.jug[p].raza === "cripta" && tipo !== "sede" && !podrida(p, (tx + d.tam / 2) * TILE, (ty + d.tam / 2) * TILE)) return false;
  if (tipo === "sede" && G.ents.some(m => m.k === "m" && Math.max(Math.abs(m.tx + 1.5 - tx - 2), Math.abs(m.ty + 1.5 - ty - 2)) < 4.5)) return false;
  return true;
}
function requisito(p, tipo) {
  const d = ROLES_E[tipo];
  if (d.tier && tierDe(p) < d.tier) return "Necesitas la sede de nivel " + d.tier;
  if (["santuario", "taller", "nido"].includes(tipo) && !misEdificios(p, "cuartel", true).length) return "Primero construye el cuartel";
  if (tipo === "nido" && !misEdificios(p, "aserradero", true).length) return "Primero construye " + RAZAS[G.jug[p].raza].e.aserradero;
  return "";
}
function construir(u, tipo, tx, ty, encola) {
  const d = ROLES_E[tipo], p = u.o;
  const falta = requisito(p, tipo);
  if (falta) { aviso(p, falta); return false; }
  if (!sitioValido(p, tipo, tx, ty)) { aviso(p, G.jug[p].raza === "cripta" && tipo !== "sede" && tipo !== "pozo" ? "Solo sobre tierra podrida (cerca de tu sede o zigurats)" : "Ahí no se puede construir"); return false; }
  if (!puedePagar(p, d.oro, d.mad)) return false;
  paga(p, d.oro, d.mad);
  ordenaU(u, { t: "construir", tipo, tx, ty, x: (tx + d.tam / 2) * TILE, y: (ty + d.tam / 2) * TILE, pagado: true }, encola);
  emit({ e: "sfx", n: "orden", p });
  return true;
}
function encolar(e, clase, q) {
  const p = e.o, j = G.jug[p];
  if (e.cola.length >= COLA_MAX) { aviso(p, "La cola está llena"); return false; }
  let oro = 0, mad = 0, t = 0, comida = 0;
  if (clase === "u") {
    const d = TIPOS[q];
    if (tierDe(p) < TIER_UNIDAD[d.rol]) { aviso(p, "Necesitas la sede de nivel " + TIER_UNIDAD[d.rol]); return false; }
    oro = d.oro; mad = d.mad; t = d.t; comida = d.comida;
  } else if (clase === "h" || clase === "r") {
    const n = heroesDe(p);
    if (clase === "h") {
      if (n.total >= Math.min(3, tierDe(p))) { aviso(p, n.total >= 3 ? "Máximo 3 héroes" : "Sube tu sede para tener otro héroe"); return false; }
      if (n.tengo.has(q)) return false;
      if (j.primerHeroe) { oro = 425; mad = 100; }
      t = 30;
    } else { const h = j.caidos.find(c => c.id === q); if (!h) return false; oro = 80 + 30 * h.lv; t = 12 + 4 * h.lv; }
    comida = 5;
  } else if (clase === "mej") {
    const m = MEJORAS[q], n = j.mej[q];
    if (n >= m.costo.length) return false;
    if (tierDe(p) < n + 1) { aviso(p, "Necesitas la sede de nivel " + (n + 1)); return false; }
    if (G.ents.some(b => b.k === "b" && b.o === p && b.cola.some(c => c.clase === "mej" && c.q === q))) return false;
    [oro, mad] = m.costo[n]; t = m.t;
  } else if (clase === "tier") {
    if (e.cola.some(c => c.clase === "tier") || e.tier >= 3) return false;
    const s = SUBIR_SEDE[e.tier + 1]; oro = s.oro; mad = s.mad; t = s.t;
  }
  if (comida) { const c = comidaDe(p); if (c.usada + comida > c.tope) { aviso(p, c.tope >= G.comidaMax ? "Ya tienes el ejército máximo" : "Falta comida: construye " + RAZAS[j.raza].e.granja); return false; } }
  if (!puedePagar(p, oro, mad)) return false;
  paga(p, oro, mad);
  if (clase === "h") j.primerHeroe = true;
  e.cola.push({ clase, q, t, tt: t, oro, mad });
  emit({ e: "sfx", n: "orden", p });
  return true;
}
function heroesDe(p) {
  const tengo = new Set();
  for (const h of misHeroes(p)) tengo.add(h.hero);
  for (const h of G.jug[p].caidos) tengo.add(h.hero);
  for (const b of misEdificios(p)) for (const c of b.cola) if (c.clase === "h") tengo.add(c.q);
  return { tengo, total: tengo.size };
}
function cancelar(e, i) {
  const c = e.cola[i]; if (!c) return;
  G.jug[e.o].oro += c.oro; G.jug[e.o].mad += c.mad;
  if (c.clase === "h" && !misHeroes(e.o).length && !G.jug[e.o].caidos.length) G.jug[e.o].primerHeroe = false;
  e.cola.splice(i, 1);
}
function demoler(e) {
  if (e.obra >= 1) return;
  const d = ROLES_E[e.tipo];
  G.jug[e.o].oro += d.oro * .75; G.jug[e.o].mad += d.mad * .75;
  e.muerto = true; e.hp = 0; ocupar(e, 0);
  if (e.tipo === "pozo") { const m = ent(e.mina); if (m) { m.pozo = 0; ocupar(m, m.id); } }
}
function puntoSalida(e, aire) {
  const obj = e.reunion || { x: G.N * 8, y: G.N * 8 };
  const m = e.tam * 8 + 8, a = Math.atan2(obj.y - e.y, obj.x - e.x);
  const k = m / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
  return { x: e.x + Math.cos(a) * k, y: e.y + Math.sin(a) * k };
}
function producir(e, c) {
  const p = e.o, j = G.jug[p];
  if (c.clase === "mej") { j.mej[c.q]++; aviso(p, "Mejora lista: " + MEJORAS[c.q].n + " " + j.mej[c.q], e.x, e.y, "bien"); return; }
  if (c.clase === "tier") { e.tier++; e.max += 500; e.hp += 500; aviso(p, "Ahora tienes " + RAZAS[j.raza].e.sede[e.tier - 1], e.x, e.y, "bien"); return; }
  const s = puntoSalida(e);
  let u;
  if (c.clase === "u") u = crearUnidad(p, c.q, s.x, s.y);
  else if (c.clase === "h") { u = crearHeroe(p, c.q, s.x, s.y); aviso(p, HEROES[c.q].n + " se une a tu ejército. ¡Enséñale una habilidad!", u.x, u.y, "bien"); }
  else {
    const i = j.caidos.findIndex(h => h.id === c.q); if (i < 0) return;
    u = j.caidos.splice(i, 1)[0];
    Object.assign(u, { muerto: false, x: s.x, y: s.y, buffs: [], cola: [], camino: null, ord: { t: "nada" }, golpe: 0 });
    recalcula(u); u.hp = u.max; u.mana = u.maxm * .5; G.ents.push(u); G.porId.set(u.id, u);
  }
  sacarDeObstaculo(u);
  if (u.rol === "magico") u.maxm = 200 + 60 * j.mej.magia;
  emit({ e: "listo", x: u.x, y: u.y, p, heroe: !!u.hero });
  const r = e.reunion;
  if (r) {
    const t = r.id ? ent(r.id) : null;
    if (u.rol === "obrero" || j.raza === "cripta" && u.rol === "melee") {
      if (t && (t.k === "m" || t.tipo === "pozo") && mandarRecoger(u, t, -1)) return;
      if (r.arbol !== undefined && mandarRecoger(u, null, G.t[r.arbol] === T_ARBOL ? r.arbol : arbolCerca(r.x, r.y, 12))) return;
    }
    ordenaU(u, { t: "amover", x: r.x, y: r.y });
  }
}

// ---------------------------------------------------------------- tiendas
function cercaDe(p, sitio, soloHeroe) {
  return G.ents.filter(u => u.k === "u" && u.o === p && u.hp > 0 && (!soloHeroe || u.hero) && distA(u, sitio) < 70).sort((a, b) => dist(a, sitio) - dist(b, sitio))[0];
}
function existencia(sitio, clave, max, espera) {
  let s = sitio.stock[clave];
  if (!s) s = sitio.stock[clave] = { n: max, t: 0, max, espera };
  return s;
}
function darObjeto(u, k) {
  const o = OBJETOS[k];
  if (o.tomo) {
    if (o.tomo === "dmg") u.extra.dmg += o.v; else if (o.tomo === "hp") { u.extra.hp += o.v; recalcula(u); } else ganaXP(u, o.v);
    emit({ e: "fx", n: "tomo", x: u.x, y: u.y }); return true;
  }
  const i = u.inv.indexOf(null);
  if (i < 0) return false;
  u.inv[i] = { k, cargas: o.cargas || 0, cd: 0 }; recalcula(u); return true;
}
function comprar(p, sitio, k) {
  const o = OBJETOS[k], h = cercaDe(p, sitio, true);
  if (!h) { aviso(p, "Acerca un héroe a la tienda"); return false; }
  if (h.inv.indexOf(null) < 0) { aviso(p, "Tu héroe tiene la mochila llena"); return false; }
  const s = existencia(sitio, k, o.uso ? 3 : 1, o.uso ? 45 : 90);
  if (s.n < 1) { aviso(p, "Agotado, vuelve en un rato"); return false; }
  if (!puedePagar(p, o.oro, 0)) return false;
  paga(p, o.oro, 0); s.n--; darObjeto(h, k); emit({ e: "sfx", n: "oro", p }); return true;
}
function vender(u, i) {
  const o = u.inv[i]; if (!o) return;
  G.jug[u.o].oro += (OBJETOS[o.k].oro || 200) * .5; u.inv[i] = null; recalcula(u); emit({ e: "sfx", n: "oro", p: u.o });
}
function soltar(u, i) {
  const o = u.inv[i]; if (!o) return;
  G.suelo.push({ id: G.sig++, k: o.k, x: u.x + 16 * u.mira, y: u.y + 4, cargas: o.cargas, espera: G.t_ + 4 }); u.inv[i] = null; recalcula(u);
}
function contratarMerc(p, sitio, tipo) {
  const d = TIPOS[tipo];
  if (!cercaDe(p, sitio)) { aviso(p, "Lleva una tropa al campamento"); return false; }
  const s = existencia(sitio, tipo, 2, 70);
  if (s.n < 1) { aviso(p, "No quedan mercenarios de ese tipo"); return false; }
  const c = comidaDe(p);
  if (c.usada + d.comida > c.tope) { aviso(p, "Falta comida"); return false; }
  if (!puedePagar(p, d.oro, d.mad)) return false;
  paga(p, d.oro, d.mad); s.n--;
  const u = crearUnidad(p, tipo, sitio.x, sitio.y + sitio.tam * 8 + 8); sacarDeObstaculo(u); emit({ e: "listo", x: u.x, y: u.y, p });
  return true;
}
function contratarHeroe(p, sitio, clave) {
  const j = G.jug[p], n = heroesDe(p);
  if (!cercaDe(p, sitio)) { aviso(p, "Lleva una tropa a la taberna"); return false; }
  const caido = j.caidos.find(h => h.hero === clave) || (clave === undefined && j.caidos[0]);
  if (!caido && (n.tengo.has(clave) || n.total >= Math.min(3, tierDe(p)))) { aviso(p, n.tengo.has(clave) ? "Ya lo tienes" : "Sube tu sede para tener otro héroe"); return false; }
  const oro = caido ? 250 + 60 * caido.lv : j.primerHeroe ? 425 : 0, mad = !caido && j.primerHeroe ? 135 : 0;
  const c = comidaDe(p);
  if (c.usada + 5 > c.tope) { aviso(p, "Falta comida"); return false; }
  if (!puedePagar(p, oro, mad)) return false;
  paga(p, oro, mad);
  let u;
  const x = sitio.x, y = sitio.y + sitio.tam * 8 + 8;
  if (caido) {
    j.caidos.splice(j.caidos.indexOf(caido), 1); u = caido;
    Object.assign(u, { muerto: false, x, y, buffs: [], cola: [], camino: null, ord: { t: "nada" } }); recalcula(u); u.hp = u.max * .5; u.mana = 0; G.ents.push(u); G.porId.set(u.id, u);
  } else { u = crearHeroe(p, clave, x, y); j.primerHeroe = true; }
  sacarDeObstaculo(u); emit({ e: "listo", x, y, p, heroe: true });
  return true;
}

// ---------------------------------------------------------------- habilidades y objetos activos
function enemigosCerca(u, x, y, r, f) { return G.ents.filter(e => (e.k === "u" || e.k === "b") && e.hp > 0 && !e.oculto && enemigos(u, e) && distA({ x, y }, e) <= r && (!f || f(e))); }
function aliadosCerca(u, x, y, r) { return G.ents.filter(e => e.k === "u" && e.hp > 0 && !e.oculto && e.equipo === u.equipo && Math.hypot(e.x - x, e.y - y) <= r); }
function invocar(u, tipo, x, y, vida, factor = 1) {
  const s = crearUnidad(u.o, tipo, x, y);
  s.max *= factor; s.hp = s.max; s.vidaT = vida; s.rol = "invocado"; s.factor = factor; sacarDeObstaculo(s);
  emit({ e: "fx", n: "invocar", x: s.x, y: s.y });
  return s;
}
// que necesita cada habilidad: "nada", "enemigo", "aliado", "lugar" o "unidad"
function objetivoDe(h) {
  return { luz: "unidad", rayo: "enemigo", cadena: "enemigo", dormir: "enemigo", raices: "enemigo", quemar: "enemigo", escudo: "aliado", pacto: "aliado", rito: "aliado",
    lluvia: "lugar", ojo: "lugar", ola: "lugar", zona: "lugar", salto: "lugar", brotes: "lugar" }[h.t] || (h.t === "invocar" && h.que === "infernal" ? "lugar" : "nada");
}
// devuelve texto de error, o "" si se lanzo (o quedo en camino para lanzarse)
function lanzar(u, i, obj, ya) {
  const d = HEROES[u.hero], h = d.habs[i], n = u.hab[i];
  if (!n) return "Aún no la has aprendido";
  if (h.pasiva) return "Es pasiva: funciona sola";
  if (buff(u, "aturdido") || buff(u, "dormido")) return "No puede ahora";
  if ((u.cds[i] || 0) > 0) return "Todavía se está recargando";
  if (u.mana < h.m) return "Falta maná";
  const que = objetivoDe(h);
  let t = null, x = u.x, y = u.y;
  if (que === "lugar") { if (!obj) return "Elige un lugar"; x = obj.x; y = obj.y; }
  else if (que !== "nada") {
    t = obj && obj.id ? ent(obj.id) : null;
    if (!vivo(t) || t.k !== "u" && que !== "enemigo") return "Elige un objetivo";
    if (que === "enemigo" && !(enemigos(u, t) && t.k === "u")) return "Elige una unidad enemiga";
    if (que === "aliado" && t.equipo !== u.equipo) return "Elige una tropa aliada";
    if ((h.t === "pacto" || h.t === "rito") && (t === u || t.o !== u.o || t.hero)) return "Elige una tropa tuya (no héroe)";
    if (h.t === "luz") {
      const am = t.equipo === u.equipo, muerto = esMuerto(t), sirve = h.oscura ? (am ? muerto : !muerto) : (am ? !muerto || t.hero : muerto);
      if (!sirve || t === u) return "Ese objetivo no sirve";
    }
    x = t.x; y = t.y;
  }
  const alc = h.r;
  if ((t || que === "lugar") && h.t !== "salto" && alc < 9000 && Math.hypot(x - u.x, y - u.y) > alc) {
    if (ya) return "";
    ordenaU(u, { t: "hab", i, id: t ? t.id : 0, x, y }); return "";
  }
  const v = h.v[n - 1], color = h.color || "#fff";
  u.mana -= h.m; u.cds[i] = h.cd; u.anim = 1; u.atk = .35;
  if (h.t !== "invis") u.buffs = u.buffs.filter(b => b.k !== "invis");
  if (Math.abs(x - u.x) > 1) u.mira = x < u.x ? -1 : 1;
  emit({ e: "hab", x: u.x, y: u.y, n: h.n, t: h.t, p: u.o });
  const fx = (nom, ox, oy, o) => emit(Object.assign({ e: "fx", n: nom, x: ox, y: oy, color }, o));
  switch (h.t) {
    case "luz": if (t.equipo === u.equipo) { t.hp = Math.min(t.max, t.hp + v); fx("cura", t.x, t.y); } else { danar(u, t, v * .5, "magico", { hechizo: true }); fx("golpe", t.x, t.y, { color: h.oscura ? "#b070ff" : "#ffe9a0" }); } break;
    case "invul": ponBuff(u, "invul", v, 0); fx("aro", u.x, u.y, { color: "#ffe9a0", r: 16 }); break;
    case "resucitar": {
      const cs = G.cadaveres.filter(c => Math.hypot(c.x - u.x, c.y - u.y) < 130 && (h.temporal ? true : c.o === u.o) && TIPOS[c.tipo] && TIPOS[c.tipo].rol !== "creep").slice(0, v);
      if (!cs.length) { u.mana += h.m; u.cds[i] = 0; return "No hay tropas caídas cerca"; }
      for (const c of cs) { G.cadaveres.splice(G.cadaveres.indexOf(c), 1); const s = crearUnidad(u.o, c.tipo, c.x, c.y); if (h.temporal) { s.vidaT = h.temporal; s.rol = "invocado"; s.comida = 0; } sacarDeObstaculo(s); fx("revivir", s.x, s.y); }
      break;
    }
    case "lluvia": G.zonas.push({ k: "lluvia", x, y, r: h.ar, v, olas: h.olas || 6, cada: .8, t: 0, o: u.o, equipo: u.equipo, color, edif: h.edif || .5, frena: h.frena || 0, fuente: u.id }); break;
    case "invocar": {
      const dx = que === "lugar" ? x : u.x + 18 * u.mira, dy = que === "lugar" ? y : u.y + 6;
      if (h.que === "infernal") { fx("meteoro", x, y); for (const e of enemigosCerca(u, x, y, h.ar, e => e.k === "u" && !e.aire)) { ponBuff(e, "aturdido", 3, 0); danar(u, e, 60, "magico", { hechizo: true }); } }
      for (let k = 0; k < h.cant; k++) invocar(u, h.que, dx + k * 12, dy + k * 8, h.que === "infernal" ? 90 : 60, v);
      break;
    }
    case "regreso": {
      const b = misEdificios(u.o, "sede")[0]; if (!b) return "No tienes sede";
      const grupo = aliadosCerca(u, u.x, u.y, 110).filter(a => a.o === u.o && a.rol !== "obrero");
      for (const a of grupo) { fx("salto", a.x, a.y); a.x = b.x + (rnd() - .5) * 60; a.y = b.y + b.tam * 8 + 14 + rnd() * 20; a.ord = { t: "nada" }; a.camino = null; sacarDeObstaculo(a); fx("salto", a.x, a.y); }
      break;
    }
    case "rayo": G.balas.push({ x: u.x, y: u.y - 6, id: t.id, v: 190, color, gordo: true, al: () => { danar(u, t, v, "magico", { hechizo: true }); if (h.aturde && vivo(t)) ponBuff(t, "aturdido", h.aturde[n - 1] * (t.hero ? .6 : 1), 0); fx("golpe", t.x, t.y); } }); break;
    case "pisoton": fx("aro", u.x, u.y, { r: h.ar, color: "#e0b070" }); for (const e of enemigosCerca(u, u.x, u.y, h.ar, e => e.k === "u" && !e.aire)) { danar(u, e, v, "magico", { hechizo: true }); if (h.frena) ponBuff(e, "lento", 5, h.frena); if (h.aturde) ponBuff(e, "aturdido", h.aturde[n - 1] * (e.hero ? .6 : 1), 0); } break;
    case "avatar": ponBuff(u, "avatar", h.dur, { hp: v, rng: h.rng }); recalcula(u); u.hp = Math.min(u.max, u.hp + v); fx("aro", u.x, u.y, { r: 22, color: "#ff9040" }); break;
    case "invis": ponBuff(u, "invis", h.dur, v); fx("salto", u.x, u.y); break;
    case "replicas": for (let k = 0; k < v; k++) { const s = crearUnidad(u.o, "esqueleto", u.x + (rnd() - .5) * 40, u.y + (rnd() - .5) * 40); Object.assign(s, { rol: "invocado", copia: u.hero, vidaT: 40, max: u.max * .4, hp: u.max * .4 }); sacarDeObstaculo(s); fx("salto", s.x, s.y); } break;
    case "torbellino": ponBuff(u, "torbellino", h.dur, v); ponBuff(u, "invul", .5, 0); break;
    case "ola": {
      const a = Math.atan2(y - u.y, x - u.x);
      fx("ola", u.x, u.y, { a, r: h.r });
      for (const e of enemigosCerca(u, u.x, u.y, h.r, e => e.k === "u")) { const dx = e.x - u.x, dy = e.y - u.y, adel = dx * Math.cos(a) + dy * Math.sin(a), lado = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (adel > 0 && lado < 22 + e.r) danar(u, e, v, "magico", { hechizo: true }); }
      break;
    }
    case "cadena": {
      let act = t, desde = u, pot = v; const usados = new Set();
      for (let k = 0; k < 4 && act; k++) {
        usados.add(act.id); fx("rayo", desde.x, desde.y - 6, { x2: act.x, y2: act.y - 6 });
        const ax = act.x, ay = act.y; desde = { x: ax, y: ay }; danar(u, act, pot, "magico", { hechizo: true }); pot *= .8;
        act = enemigosCerca(u, ax, ay, 70, e => e.k === "u" && !usados.has(e.id))[0];
      }
      break;
    }
    case "ojo": G.ojos.push({ x, y, r: h.ar, t: v, equipo: u.equipo }); fx("aro", x, y, { r: h.ar, color: "#a0d0ff" }); break;
    case "pacto": { const val = t.hp * v; danar(u, t, 99999, "caos", { hechizo: false, seguro: true }); u.hp = Math.min(u.max, u.hp + val); fx("cura", u.x, u.y, { color: "#b070ff" }); break; }
    case "rito": { const val = t.hp * v; morir(t, u); u.mana = Math.min(u.maxm, u.mana + val); fx("cura", u.x, u.y, { color: "#60a0ff" }); break; }
    case "dormir": ponBuff(t, "dormido", v * (t.hero ? .4 : 1), 0); t.camino = null; break;
    case "zona": fx("estallido", x, y, { r: h.ar }); for (const e of enemigosCerca(u, x, y, h.ar)) { danar(u, e, v, "magico", { hechizo: true }); if (h.frena && e.k === "u") ponBuff(e, "lento", 5, h.frena); } break;
    case "escudo": ponBuff(t, "escudo", h.dur, v); fx("aro", t.x, t.y, { r: 12, color: "#a0e0ff" }); break;
    case "raices": ponBuff(t, "raices", h.dur[n - 1] * (t.hero ? .5 : 1), v, u.id); break;
    case "brotes": {
      let k = 0;
      for (let j = 0; j < v; j++) { const a = arbolCerca(x, y, 3); if (a < 0) break; quitarArbol(a); invocar(u, "treant", (a % G.N) * TILE + 8, (a / G.N | 0) * TILE + 8, 60); k++; }
      if (!k) { u.mana += h.m; u.cds[i] = 0; return "No hay árboles ahí"; }
      break;
    }
    case "calma": ponBuff(u, "calma", h.dur, v); break;
    case "quemar": { const q = Math.min(t.mana || 0, v); t.mana -= q; danar(u, t, q + 40, "magico", { hechizo: true }); fx("golpe", x, y, { color: "#60a0ff" }); break; }
    case "inmolar": ponBuff(u, "inmolar", h.dur, v); break;
    case "salto": { const a = Math.atan2(y - u.y, x - u.x), l = Math.min(v, Math.hypot(x - u.x, y - u.y)); fx("salto", u.x, u.y); u.x += Math.cos(a) * l; u.y += Math.sin(a) * l; sacarDeObstaculo(u); u.ord = { t: "nada" }; u.camino = null; fx("salto", u.x, u.y); break; }
    case "curazona": fx("aro", u.x, u.y, { r: h.ar, color: "#80ff90" }); for (const a of aliadosCerca(u, u.x, u.y, h.ar)) { a.hp = Math.min(a.max, a.hp + v); fx("cura", a.x, a.y); } break;
    case "estrellas": ponBuff(u, "estrellas", h.dur, v); break;
  }
  return "";
}
function usarObjeto(u, i) {
  const s = u.inv[i]; if (!s) return "";
  const o = OBJETOS[s.k];
  if (!o.uso) return o.d;
  if (s.cd > 0) return "Espera un momento";
  if (o.uso === "curar") { if (u.hp >= u.max) return "Ya tienes la vida llena"; u.hp = Math.min(u.max, u.hp + o.v); emit({ e: "fx", n: "cura", x: u.x, y: u.y }); }
  else if (o.uso === "mana") { u.mana = Math.min(u.maxm, u.mana + o.v); emit({ e: "fx", n: "cura", x: u.x, y: u.y, color: "#60a0ff" }); }
  else if (o.uso === "portal") { ordenaU(u, { t: "portal", i, seg: 3 }); return ""; }
  else if (o.uso === "sanarzona") { for (const a of aliadosCerca(u, u.x, u.y, 90)) { a.hp = Math.min(a.max, a.hp + o.v); emit({ e: "fx", n: "cura", x: a.x, y: a.y }); } }
  else if (o.uso === "rayo") {
    const t = enemigosCerca(u, u.x, u.y, 120, e => e.k === "u").sort((a, b) => dist(u, a) - dist(u, b))[0];
    if (!t) return "No hay enemigos cerca";
    emit({ e: "fx", n: "rayo", x: u.x, y: u.y - 6, x2: t.x, y2: t.y - 6, color: "#ffe060" }); danar(u, t, o.v, "magico", { hechizo: true });
  }
  else if (o.uso === "lobos") { invocar(u, "lobo_e", u.x + 14, u.y, 45); invocar(u, "lobo_e", u.x - 14, u.y, 45); }
  s.cd = 6; if (--s.cargas <= 0) { u.inv[i] = null; recalcula(u); }
  emit({ e: "sfx", n: "beber", p: u.o });
  return "";
}

// el heroe usa solo sus habilidades (bots, o si el jugador activa "auto")
function autoHeroe(u) {
  if (u.pts > 0 && u.auto) { for (const i of [3, 0, 1, 2]) if (aprender(u, i)) break; }
  if (!u.auto || buff(u, "invis")) return;
  const d = HEROES[u.hero];
  const cerca = enemigosCerca(u, u.x, u.y, 120, e => e.k === "u" && !buff(e, "invis"));
  const enPelea = cerca.length > 0 && (u.ord.t === "atacar" || u.objetivo || u.golpe > 0);
  for (let i = 3; i >= 0; i--) {
    const h = d.habs[i];
    if (!u.hab[i] || h.pasiva || (u.cds[i] || 0) > 0 || u.mana < h.m) continue;
    const amigos = aliadosCerca(u, u.x, u.y, 110);
    const fuerte = cerca.slice().sort((a, b) => (b.hero ? 1e5 : b.hp) - (a.hero ? 1e5 : a.hp))[0];
    const centro = () => { let m = null, mn = 0; for (const e of cerca) { const n = cerca.filter(f => dist(e, f) < (h.ar || 40)).length; if (n > mn) { mn = n; m = e; } } return { e: m, n: mn }; };
    let o;
    switch (h.t) {
      case "luz": {
        const herido = amigos.filter(a => a !== u && a.max - a.hp > 180 && (h.oscura ? esMuerto(a) : !esMuerto(a) || a.hero)).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        const dan = cerca.find(e => h.oscura ? !esMuerto(e) : esMuerto(e));
        o = herido || (enPelea && dan); if (o) lanzar(u, i, o, true); break;
      }
      case "invul": if (u.hp < u.max * .35 && enPelea) lanzar(u, i); break;
      case "aura": break;
      case "resucitar": if (G.cadaveres.filter(c => c.o === u.o && Math.hypot(c.x - u.x, c.y - u.y) < 130).length >= (h.temporal ? 2 : 3)) lanzar(u, i); break;
      case "lluvia": case "zona": { const c = centro(); if (c.e && (c.n >= 2 || c.e.hero)) lanzar(u, i, c.e, true); break; }
      case "invocar": if (enPelea) lanzar(u, i, h.que === "infernal" ? fuerte : null, true); break;
      case "rayo": case "cadena": case "raices": case "dormir": if (fuerte && enPelea) lanzar(u, i, fuerte, true); break;
      case "quemar": { const m = cerca.find(e => e.mana > 40); if (m) lanzar(u, i, m, true); break; }
      case "pisoton": case "curazona": case "calma": case "torbellino": case "estrellas": case "inmolar": {
        if (h.t === "curazona" || h.t === "calma") { if (amigos.filter(a => a.hp < a.max * .65).length >= 2) lanzar(u, i); }
        else if (cerca.filter(e => dist(u, e) < (h.ar || 50) + 8).length >= (h.t === "torbellino" || h.t === "estrellas" ? 3 : 2)) lanzar(u, i);
        break;
      }
      case "ola": { const c = centro(); if (c.e && dist(u, c.e) < h.r && (c.n >= 2 || c.e.hero)) lanzar(u, i, c.e, true); break; }
      case "avatar": if (enPelea && cerca.length >= 3) lanzar(u, i); break;
      case "invis": if (u.hp < u.max * .4 && enPelea) lanzar(u, i); break;
      case "replicas": if (enPelea && cerca.length >= 2) lanzar(u, i); break;
      case "escudo": if (enPelea) { const a = amigos.sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (a && a.golpe > 0) lanzar(u, i, a, true); } break;
      case "pacto": case "rito": { const falta = h.t === "pacto" ? u.hp < u.max * .4 : u.mana < u.maxm * .25; const v = amigos.find(a => a.o === u.o && !a.hero && a !== u && a.rol !== "obrero"); if (falta && v) lanzar(u, i, v, true); break; }
    }
  }
  if (u.o >= 0 && jug(u).bot) for (let i = 0; i < 6; i++) {
    const s = u.inv[i]; if (!s) continue;
    const us = OBJETOS[s.k].uso;
    if (us === "curar" && u.hp < u.max * .4 || us === "mana" && u.mana < u.maxm * .25 || us === "rayo" && enPelea || us === "lobos" && enPelea) usarObjeto(u, i);
  }
}
// hechiceros normales: su magia automatica
function autoMagia(u) {
  const r = RAZAS[jug(u).raza].hechizo;
  if (!u.auto || u.mana < r.mana || (u.cds.m || 0) > 0) return;
  const pot = 1 + .25 * jug(u).mej.magia;
  let hecho = false;
  if (r.t === "curar") {
    const a = aliadosCerca(u, u.x, u.y, 100).filter(a => a !== u && a.hp < a.max - r.v).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    if (a) { a.hp = Math.min(a.max, a.hp + r.v * pot); emit({ e: "fx", n: "cura", x: a.x, y: a.y }); hecho = true; }
  } else if (r.t === "frenesi") {
    const a = aliadosCerca(u, u.x, u.y, 100).find(a => a.objetivo && !buff(a, "frenesi") && a.rol !== "obrero");
    if (a) { ponBuff(a, "frenesi", 20, r.v * pot); emit({ e: "fx", n: "aro", x: a.x, y: a.y, r: 11, color: "#ff5040" }); hecho = true; }
  } else if (r.t === "levantar") {
    const c = G.cadaveres.find(c => Math.hypot(c.x - u.x, c.y - u.y) < 100);
    if (c && enemigosCerca(u, u.x, u.y, 150, e => e.k === "u").length) { G.cadaveres.splice(G.cadaveres.indexOf(c), 1); for (let i = 0; i < r.v; i++) invocar(u, "esqueleto", c.x + i * 10 - 5, c.y, 40, pot); hecho = true; }
  } else if (r.t === "raices") {
    const e = enemigosCerca(u, u.x, u.y, 90, e => e.k === "u" && !e.aire && !buff(e, "raices"))[0];
    if (e) { ponBuff(e, "raices", r.v * (e.hero ? .5 : 1) * pot, 14, u.id); hecho = true; }
  }
  if (hecho) { u.mana -= r.mana; u.cds.m = r.cd; u.atk = .35; }
}

// ---------------------------------------------------------------- bucle
const visibleA = (u, e) => !buff(e, "invis") || detectado(e, u.equipo);
const detectado = (e, equipo) => G.ents.some(b => b.k === "b" && b.tipo === "torre" && b.equipo === equipo && b.obra >= 1 && b.hp > 0 && dist(b, e) < 130);
function puedeAtacar(u, e) {
  if (!vivo(e) || e.oculto || e.k === "m" || e.k === "n") return false;
  if (e.k === "u" && e.aire && !puedeAire(u)) return false;
  if (e.aire && u.rol === "asedio") return false;
  return true;
}
// "tambien" deja elegir monstruos, que de normal solo se atacan a proposito
function buscaObjetivo(u, radio, tambien) {
  let mejor = null, mv = 1e9;
  for (const e of G.lista) {
    if (!enemigos(u, e) || !puedeAtacar(u, e) || !visibleA(u, e)) continue;
    if (e.campo !== undefined && u.o >= 0 && !(tambien && tambien(e))) continue; // a los monstruos solo se les pega a proposito
    const d = distA(u, e);
    if (d > radio) continue;
    const v = d + (e.k === "b" ? (e.tipo === "torre" ? 30 : 140) : e.rol === "obrero" ? 40 : 0);
    if (v < mv) { mv = v; mejor = e; }
  }
  return mejor;
}
function pegar(u, obj, dt) {
  const d = defDe(u), alc = alcance(u);
  if (!acercar(u, obj, alc + 1, dt)) return false;
  u.mira = obj.x < u.x ? -1 : 1;
  u.objetivo = obj.id;
  if (u.cdA > 0 || buff(u, "torbellino")) return true;
  let vel = 1;
  for (const s of u.buffs) if (s.k === "frenesi") vel += s.v; else if (s.k === "lento") vel -= s.v * .5;
  u.cdA = (u.copia ? 1.5 : d.cd) / vel; u.atk = .35;
  let v = u.copia ? 2 : dano_de(u) * (u.factor || 1) * (.9 + rnd() * .2);
  const inv = buff(u, "invis"); if (inv) { v += inv.v; u.buffs.splice(u.buffs.indexOf(inv), 1); }
  const cr = nivelHab(u, "critico"); if (cr && rnd() < .15) { v *= cr; emit({ e: "texto", x: obj.x, y: obj.y - 16, txt: Math.round(v) + "!", color: "#ff5040" }); }
  const fuego = nivelHab(u, "fuego"); if (fuego) v += fuego;
  const bash = nivelHab(u, "bash");
  const tipo = u.hero ? "heroe" : d.at;
  const golpea = () => {
    if (!vivo(obj)) return;
    const hx = obj.x, hy = obj.y;
    danar(u, obj, v, tipo);
    if (bash && obj.k === "u" && vivo(obj) && rnd() < bash * .6) ponBuff(obj, "aturdido", 1.2, 0);
    if (d.area) for (const e of enemigosCerca(u, hx, hy, d.area)) if (e !== obj && puedeAtacar(u, e)) danar(u, e, v * .5, tipo);
    emit({ e: "impacto", x: hx, y: hy, rng: alc, area: d.area });
  };
  if (alc > 30) {
    G.balas.push({ x: u.x, y: u.y - (u.aire ? 16 : 7), id: obj.id, v: u.rol === "asedio" ? 140 : 260, color: fuego ? "#ff8030" : d.bala || (tipo === "magico" ? "#c090ff" : u.rol === "asedio" ? "#888" : "#f0e0b0"), gordo: u.rol === "asedio", arco: u.rol === "asedio", al: golpea });
    emit({ e: "disparo", x: u.x, y: u.y, tipo });
  } else golpea();
  return true;
}
const AUTO = 112;
function pasoUnidad(u, dt) {
  if (u.anda > 0) u.anda -= dt;
  if (u.atk > 0) u.atk -= dt;
  if (u.golpe > 0) u.golpe -= dt;
  if (u.cdA > 0) u.cdA -= dt;
  for (const k in u.cds) if (u.cds[k] > 0) u.cds[k] -= dt;
  if (u.hero) for (const s of u.inv) if (s && s.cd > 0) s.cd -= dt;
  if (u.vidaT !== undefined && (u.vidaT -= dt) <= 0) { emit({ e: "fx", n: "salto", x: u.x, y: u.y }); u.muerto = true; u.hp = 0; return; }
  let parado = false;
  for (let i = u.buffs.length - 1; i >= 0; i--) {
    const s = u.buffs[i]; s.t -= dt; s.tic += dt;
    if (s.k === "aturdido" || s.k === "dormido") parado = true;
    if (s.tic >= 1) {
      s.tic = 0;
      if (s.k === "raices") danar(ent(s.src), u, s.v, "magico", { hechizo: true });
      else if (s.k === "inmolar") { for (const e of enemigosCerca(u, u.x, u.y, 32, e => e.k === "u")) danar(u, e, s.v, "magico", { hechizo: true }); u.mana -= 4; if (u.mana <= 0) s.t = 0; }
      else if (s.k === "torbellino") for (const e of enemigosCerca(u, u.x, u.y, 36)) danar(u, e, s.v, "magico", { hechizo: true });
      else if (s.k === "estrellas") for (const e of enemigosCerca(u, u.x, u.y, 115, e => e.k === "u")) { danar(u, e, s.v, "magico", { hechizo: true }); emit({ e: "fx", n: "estrella", x: e.x, y: e.y }); }
      else if (s.k === "calma") for (const a of aliadosCerca(u, u.x, u.y, 110)) { a.hp = Math.min(a.max, a.hp + s.v); emit({ e: "fx", n: "cura", x: a.x, y: a.y }); }
      if (u.muerto) return;
    }
    if (s.t <= 0) { u.buffs.splice(i, 1); if (s.k === "avatar") recalcula(u); if (s.k === "milicia") dejarMilicia(u); }
  }
  if (parado) return;
  const o = u.ord;
  if (u.hero && G.tic % 8 === u.id % 8) { autoHeroe(u); if (u.ord !== o) return; }
  if (u.rol === "magico" && G.tic % 10 === u.id % 10) autoMagia(u);
  const d = defDe(u);
  const buscaTic = G.tic % 6 === u.id % 6;
  switch (o.t) {
    case "nada": {
      if (u.o < 0) { // monstruos: vuelven a casa; de noche duermen
        if (Math.hypot(u.x - u.casa.x, u.y - u.casa.y) > 6) { acercar(u, u.casa, 4, dt); u.hp = Math.min(u.max, u.hp + u.max * .15 * dt); break; }
        u.dormidoNoche = esDeNoche();
        if (!u.dormidoNoche && buscaTic) { const t = buscaObjetivo(u, 62); if (t) reaccionar(u, t); }
        break;
      }
      if (u.rol === "obrero" || !buscaTic || buff(u, "invis")) break;
      const t = buscaObjetivo(u, Math.max(AUTO, alcance(u) + 10));
      if (t) u.ord = { t: "atacar", id: t.id, auto: true, volver: { x: u.x, y: u.y } };
      else u.objetivo = 0;
      break;
    }
    case "hold": { let t = ent(u.objetivo); if (!puedeAtacar(u, t) || distA(u, t) > alcance(u) + 2) { u.objetivo = 0; t = buscaTic ? buscaObjetivo(u, alcance(u) + 1) : null; } if (t) pegar(u, t, 0); break; }
    case "mover": if (acercar(u, o, 3, dt)) terminaOrden(u); break;
    case "patrulla":
    case "amover": {
      let t = o.obj ? ent(o.obj) : null;
      if (t && (!puedeAtacar(u, t) || distA(u, t) > 190 || !visibleA(u, t))) { t = null; o.obj = 0; }
      if (!t && buscaTic && u.rol !== "obrero") {
        // cerca del punto donde se toco "atacar" tambien se les pega a los monstruos
        const zona = o.zx !== undefined && Math.hypot(u.x - o.zx, u.y - o.zy) < 190;
        const junto = e => Math.hypot(e.x - o.zx, e.y - o.zy) < 110;
        t = buscaObjetivo(u, Math.max(AUTO, alcance(u) + 10), zona ? junto : null) || zona && buscaObjetivo(u, 190, junto) || null;
        if (t && zona && !junto(t) && t.campo !== undefined) t = null;
        if (t) o.obj = t.id;
      }
      if (t) pegar(u, t, dt);
      else { u.objetivo = 0; if (acercar(u, o, 3, dt)) { if (o.t === "patrulla") { const ax = o.x, ay = o.y; o.x = o.ox; o.y = o.oy; o.ox = ax; o.oy = ay; } else terminaOrden(u); } }
      break;
    }
    case "atacar": {
      let t = ent(o.id);
      // cayo el que atacaban: siguen con el enemigo mas cercano
      if (!vivo(t) && u.o >= 0 && u.rol !== "obrero" && !u.cola.length) {
        const campo = o.campo;
        const n = buscaObjetivo(u, Math.max(AUTO + 30, alcance(u) + 10), campo !== undefined ? e => e.campo === campo : null);
        if (n) { t = n; o.id = n.id; }
      }
      if (vivo(t)) o.campo = t.campo;
      const lejos = o.auto && u.o >= 0 && o.volver && Math.hypot(u.x - o.volver.x, u.y - o.volver.y) > 170;
      const sueltaCreep = u.o < 0 && Math.hypot(u.x - u.casa.x, u.y - u.casa.y) > 130;
      if (!puedeAtacar(u, t) || lejos || sueltaCreep || !visibleA(u, t) || (o.auto && distA(u, t) > 200)) {
        u.objetivo = 0;
        if (u.o >= 0 && o.volver && !u.cola.length) u.ord = { t: "amover", x: o.volver.x, y: o.volver.y }; else terminaOrden(u);
        break;
      }
      // si es un ataque automatico y hay algo mas cerca mientras camina, cambia
      if (o.auto && buscaTic && distA(u, t) > alcance(u) + 8 && u.o >= 0) { const c = buscaObjetivo(u, alcance(u) + 6); if (c) o.id = c.id; }
      pegar(u, t, dt);
      break;
    }
    case "recoger": pasoRecoger(u, o, dt); break;
    case "construir": {
      const tam = ROLES_E[o.tipo].tam;
      if (!acercar(u, { k: "b", id: -(o.ty * G.N + o.tx), tx: o.tx, ty: o.ty, tam, x: o.x, y: o.y }, 14, dt)) break;
      if (!sitioValido(u.o, o.tipo, o.tx, o.ty)) { aviso(u.o, "No se pudo construir ahí"); G.jug[u.o].oro += ROLES_E[o.tipo].oro; G.jug[u.o].mad += ROLES_E[o.tipo].mad; terminaOrden(u); break; }
      const b = crearEdificio(u.o, o.tipo, o.tx, o.ty, false);
      if (o.tipo === "pozo") { const m = G.ents.find(m => m.k === "m" && m.tx === o.tx && m.ty === o.ty); b.mina = m.id; m.pozo = b.id; }
      for (const v of G.ents) if (v.k === "u" && v !== b) sacarDeObstaculo(v);
      u.ord = { t: "obra", id: b.id }; u.camino = null;
      emit({ e: "sfx", n: "obra", p: u.o, x: b.x, y: b.y });
      break;
    }
    case "obra": {
      const b = ent(o.id), j = jug(u);
      if (!vivo(b)) { terminaOrden(u); break; }
      const listo = b.obra >= 1 && (b.hp >= b.max - 1);
      const autonomo = j.raza === "cripta" && b.obra < 1;
      if (listo || autonomo) {
        if (autonomo) b.sola = true;
        // al terminar, el obrero vuelve a trabajar
        if (b.tipo === "pozo" && listo) { u.ord = { t: "recoger", res: "oro", id: b.id }; break; }
        const sigue = G.ents.find(e => e.k === "b" && e.o === u.o && e.obra < 1 && !e.sola && e.hp > 0 && dist(e, u) < 110);
        if (sigue && !u.cola.length) { u.ord = { t: "obra", id: sigue.id }; break; }
        terminaOrden(u);
        if (u.ord.t === "nada") volverATrabajar(u);
        break;
      }
      if (!acercar(u, b, 12, dt)) break;
      u.mira = b.x < u.x ? -1 : 1; u.atk = u.atk > 0 ? u.atk : .5;
      if (b.obra >= 1) { // reparar
        const coste = dt * 12 / b.max;
        const d_ = ROLES_E[b.tipo];
        if (j.oro < d_.oro * coste) { terminaOrden(u); break; }
        j.oro -= d_.oro * coste * .35; j.mad -= Math.min(j.mad, d_.mad * coste * .35);
        b.hp = Math.min(b.max, b.hp + dt * 14);
      } else b.ayuda = (b.ayuda || 0) + 1;
      break;
    }
    case "hab": {
      const h = HEROES[u.hero].habs[o.i], t = o.id ? ent(o.id) : null;
      if (o.id && !vivo(t)) { terminaOrden(u); break; }
      const p = t || o;
      if (Math.hypot(p.x - u.x, p.y - u.y) > h.r - 4) acercar(u, t || { x: o.x, y: o.y }, h.r - 8, dt);
      else { u.ord = { t: "nada" }; u.camino = null; const err = lanzar(u, o.i, t || { x: o.x, y: o.y }, true); if (err) aviso(u.o, err); }
      break;
    }
    case "objeto": {
      const s = G.suelo.find(s => s.id === o.id);
      if (!s) { terminaOrden(u); break; }
      if (acercar(u, { x: s.x, y: s.y }, 10, dt)) { if (darObjeto(u, s.k)) { if (s.cargas && u.inv.some(x => x && x.k === s.k)) [...u.inv].reverse().find(x => x && x.k === s.k).cargas = s.cargas; G.suelo.splice(G.suelo.indexOf(s), 1); emit({ e: "sfx", n: "objeto", p: u.o }); } else aviso(u.o, "Mochila llena"); terminaOrden(u); }
      break;
    }
    case "portal": {
      o.seg -= dt;
      if (o.seg <= 0) {
        const s = misEdificios(u.o, "sede", true).sort((a, b) => dist(u, a) - dist(u, b))[0], it = u.inv[o.i];
        if (s && it && it.k === "portal") {
          for (const a of aliadosCerca(u, u.x, u.y, 90).filter(a => a.o === u.o && a.rol !== "obrero")) { emit({ e: "fx", n: "salto", x: a.x, y: a.y }); a.x = s.x + (rnd() - .5) * 70; a.y = s.y + s.tam * 8 + 12 + rnd() * 24; a.camino = null; a.ord = { t: "nada" }; a.cola = []; sacarDeObstaculo(a); emit({ e: "fx", n: "salto", x: a.x, y: a.y }); }
          u.inv[o.i] = null; recalcula(u);
        }
        u.ord = { t: "nada" };
      }
      break;
    }
    case "seguir": { const t = ent(o.id); if (!vivo(t)) { terminaOrden(u); break; } if (u.rol !== "obrero" && buscaTic) { const e = buscaObjetivo(u, alcance(u) + 30); if (e) o.obj = e.id; } const e = o.obj && ent(o.obj); if (puedeAtacar(u, e) && distA(u, e) < alcance(u) + 40) pegar(u, e, dt); else { o.obj = 0; acercar(u, t, 14, dt); } break; }
    case "guarecer": {
      const b = ent(o.id);
      if (!vivo(b) || b.dentro.length >= 4) { terminaOrden(u); break; }
      if (acercar(u, b, 10, dt)) { b.dentro.push(u.id); u.oculto = true; u.ord = { t: "guarecido", id: b.id }; u.x = b.x; u.y = b.y; }
      break;
    }
  }
  // recoge solo lo que pisa
  if (u.hero && u.o >= 0 && G.tic % 10 === u.id % 10 && u.ord.t !== "objeto") for (const s of G.suelo) if (dist(u, s) < 13 && !(s.espera > G.t_) && darObjeto(u, s.k)) { G.suelo.splice(G.suelo.indexOf(s), 1); emit({ e: "sfx", n: "objeto", p: u.o }); break; }
}
function volverATrabajar(u) {
  if (u.rol !== "obrero") return;
  const j = jug(u);
  if (j.raza !== "cripta") { const a = arbolCerca(u.x, u.y, 14); if (a >= 0) { u.ord = { t: "recoger", res: "mad", arbol: a }; return; } }
}
function pasoRecoger(u, o, dt) {
  const j = jug(u);
  const directo = (j.raza === "cripta" || j.raza === "bosque") && u.rol === "obrero";
  if (o.res === "oro") {
    if (directo) {
      const b = ent(o.id);
      if (!vivo(b)) { terminaOrden(u); return; }
      const m = ent(b.mina);
      if (!m || m.oro <= 0) { aviso(u.o, "Una mina se quedó sin oro", b.x, b.y); terminaOrden(u); return; }
      // cinco sitios alrededor
      if (o.puesto === undefined) { const usados = new Set(G.ents.filter(v => v !== u && v.k === "u" && v.ord.id === b.id && v.ord.puesto !== undefined && v.hp > 0).map(v => v.ord.puesto)); o.puesto = [0, 1, 2, 3, 4].find(i => !usados.has(i)); if (o.puesto === undefined) { u.ord = { t: "nada" }; volverATrabajar(u); return; } }
      const a = .35 + o.puesto * .6, p = { x: b.x + Math.cos(a) * 30, y: b.y + Math.sin(a) * 30 };
      if (!o.llego) { if (acercar(u, b, 9, dt)) o.llego = true; return; }
      u.x += (p.x - u.x) * Math.min(1, dt * 4); u.y += (p.y - u.y) * Math.min(1, dt * 4); u.mira = b.x < u.x ? -1 : 1;
      o.seg = (o.seg || 0) + dt; u.atk = u.atk > 0 ? u.atk : (rnd() < .02 ? .35 : 0);
      if (o.seg >= 5) { o.seg = 0; const n = Math.min(10, m.oro); m.oro -= n; ganarOro(u.o, n); emit({ e: "oro", x: u.x, y: u.y - 8, n, p: u.o }); }
      return;
    }
    const m = ent(o.id);
    if (u.carga && u.carga.res === "oro") { entregar(u, dt, o); return; }
    if (!m || m.oro <= 0) {
      const otra = G.ents.filter(e => e.k === "m" && e.oro > 0 && !e.pozo && dist(e, u) < 200)[0];
      if (otra) o.id = otra.id; else { aviso(u.o, "La mina se agotó. Busca otra para expandirte.", u.x, u.y); terminaOrden(u); }
      return;
    }
    if (u.dentroT > 0) { u.dentroT -= dt; if (u.dentroT <= 0) { u.oculto = false; m.usa = 0; const n = Math.min(10, m.oro); m.oro -= n; u.carga = { res: "oro", n }; } return; }
    if (!acercar(u, m, 8, dt)) return;
    if (!m.usa || !vivo(ent(m.usa)) || !ent(m.usa).oculto) { m.usa = u.id; u.dentroT = 1; u.oculto = true; }
    return;
  }
  // madera
  if (u.carga && u.carga.res === "mad" && (u.carga.n >= u.carga.tope || o.volviendo)) { o.volviendo = true; entregar(u, dt, o); return; }
  o.volviendo = false;
  let a = o.arbol;
  if (a === undefined || G.t[a] !== T_ARBOL) { a = arbolCerca(a !== undefined ? (a % G.N) * TILE + 8 : u.x, a !== undefined ? (a / G.N | 0) * TILE + 8 : u.y, 14); if (a < 0) { terminaOrden(u); return; } o.arbol = a; o.quieto = 0; }
  const obj = { k: "b", id: -a, tx: a % G.N, ty: a / G.N | 0, tam: 1, x: (a % G.N) * TILE + 8, y: (a / G.N | 0) * TILE + 8 };
  if (!acercar(u, obj, 7, dt)) { // arbol inalcanzable: probar otro
    if (u.camino && !u.camino.exacto && u.camino.length === 0) o.arbol = arbolCerca(u.x, u.y, 14, new Set([a]));
    return;
  }
  u.mira = obj.x < u.x ? -1 : 1;
  o.seg = (o.seg || 0) + dt;
  const espiritu = j.raza === "bosque" && u.rol === "obrero";
  if (o.seg >= (espiritu ? 8 : 1.2)) {
    o.seg = 0; u.atk = .35;
    if (espiritu) { const n = 5 + 2 * j.mej.lena; j.mad += n * j.ventaja; j.stats.mad += n; emit({ e: "madera", x: u.x, y: u.y - 8, n, p: u.o }); return; }
    if (!u.carga || u.carga.res !== "mad") u.carga = { res: "mad", n: 0 };
    u.carga.tope = 10 + 4 * j.mej.lena; u.carga.n += 2;
    emit({ e: "talar", x: obj.x, y: obj.y });
    G.lena[a] = Math.max(0, G.lena[a] - 2);
    if (G.lena[a] === 0) quitarArbol(a);
  } else if (!espiritu && o.seg % .6 < dt) u.atk = .3;
}
function quitarArbol(a) { G.t[a] = T_PASTO; G.lena[a] = 0; G.cambiosMapa.push(a); G.talados.push(a); }
function entregar(u, dt, o) {
  const j = jug(u);
  let s = o.deposito && ent(o.deposito);
  if (!vivo(s) || G.tic % 40 === 0) {
    s = misEdificios(u.o, null, true).filter(e => e.tipo === "sede" || e.tipo === "aserradero" && u.carga.res === "mad").sort((a, b) => dist(u, a) - dist(u, b))[0];
    if (!s) return;
    o.deposito = s.id;
  }
  if (!acercar(u, s, 9, dt)) return;
  if (u.carga.res === "oro") ganarOro(u.o, u.carga.n); else { j.mad += u.carga.n * j.ventaja; j.stats.mad += u.carga.n; }
  u.carga = null; o.volviendo = false;
}
function dejarMilicia(u) {
  if (u.tipo !== "bastion.milicia") return;
  const f = u.hp / u.max;
  u.tipo = "bastion.obrero"; u.rol = "obrero"; u.max = TIPOS[u.tipo].hp; u.hp = u.max * f; u.buffs = u.buffs.filter(b => b.k !== "milicia");
  u.ord = { t: "nada" }; volverATrabajar(u);
}
function alarmaMilicia(p, activar) {
  for (const u of misUnidades(p)) {
    if (activar && u.rol === "obrero") {
      const f = u.hp / u.max; u.tipo = "bastion.milicia"; u.rol = "milicia"; u.hp = TIPOS[u.tipo].hp * f; u.oculto = false; u.dentroT = 0; u.carga = null;
      ponBuff(u, "milicia", 45, 0); ordenaU(u, { t: "nada" });
    } else if (!activar && u.rol === "milicia") dejarMilicia(u);
  }
  emit({ e: "sfx", n: "campana", p });
}
function salirMadriguera(b) {
  for (const id of b.dentro) { const u = ent(id); if (u) { u.oculto = false; u.ord = { t: "nada" }; u.y = b.y + b.tam * 8 + 7; u.x = b.x + (rnd() - .5) * 24; sacarDeObstaculo(u); } }
  b.dentro = [];
}

function pasoEdificio(e, dt) {
  if (e.golpe > 0) e.golpe -= dt;
  if (e.cdA > 0) e.cdA -= dt;
  const d = ROLES_E[e.tipo], j = G.jug[e.o];
  if (e.obra < 1) {
    let v = 0;
    if (e.sola) v = 1; else if (e.ayuda) v = 1 + (j.raza === "bastion" ? .6 : .3) * (e.ayuda - 1);
    e.ayuda = 0;
    if (v) {
      e.obra = Math.min(1, e.obra + v * dt / d.t); e.hp = Math.min(e.max, e.hp + v * dt / d.t * e.max * .9);
      if (e.obra >= 1) { aviso(e.o, "Listo: " + nombreEdificio(e), e.x, e.y, "bien"); emit({ e: "sfx", n: "listo", p: e.o }); }
    }
    return;
  }
  if (e.cola.length) {
    const c = e.cola[0];
    c.t -= dt * (j.ventaja > 1 ? 1.15 : 1);
    if (c.t <= 0) { e.cola.shift(); producir(e, c); }
  }
  if (j.raza === "bosque" && e.hp < e.max) e.hp = Math.min(e.max, e.hp + dt * 2);
  // torres y madrigueras disparan
  const at = d.dmg ? d : e.dentro.length ? { dmg: 9 * e.dentro.length, cd: 1.1, rng: 96, at: "perforante" } : null;
  if (at && e.cdA <= 0 && G.tic % 4 === e.id % 4) {
    let t = null, md = 1e9;
    for (const v of G.lista) if (v.k === "u" && enemigos(e, v) && v.hp > 0 && !v.oculto && visibleA(e, v)) { const q = dist(e, v); if (q < at.rng && q < md) { md = q; t = v; } }
    if (t) {
      e.cdA = at.cd;
      G.balas.push({ x: e.x, y: e.y - e.tam * 8, id: t.id, v: 250, color: j.raza === "cripta" ? "#a0f0a0" : j.raza === "bosque" ? "#c0ffc0" : "#f0e0b0", al: () => vivo(t) && danar(e, t, at.dmg * (.9 + rnd() * .2), at.at) });
    }
  }
}
const nombreEdificio = e => { const n = RAZAS[G.jug[e.o].raza].e[e.tipo]; return Array.isArray(n) ? n[e.tier - 1] : n; };

function pasoAuras() {
  for (const u of G.ents) if (u.k === "u") u.aura = {};
  for (const h of G.ents) {
    if (h.k !== "u" || !h.hero || h.hp <= 0) continue;
    const d = HEROES[h.hero];
    d.habs.forEach((s, i) => {
      if (s.t !== "aura" || !h.hab[i]) return;
      const v = s.v[h.hab[i] - 1];
      for (const u of aliadosCerca(h, h.x, h.y, 130)) {
        if (s.aura === "profana") { u.aura.vel = Math.max(u.aura.vel || 0, v * .07); u.aura.regen = Math.max(u.aura.regen || 0, v * 1.5); }
        else u.aura[s.aura] = Math.max(u.aura[s.aura] || 0, v);
      }
    });
  }
}
function pasoRegen(dt) {
  const noche = esDeNoche();
  for (const u of G.ents) {
    if (u.k !== "u" || u.hp <= 0) continue;
    let r = u.hero ? 1.2 + u.lv * .15 : u.o < 0 ? .5 : .25;
    r += u.aura.regen || 0;
    if (u.hero) for (const s of u.inv) if (s) r += OBJETOS[s.k].regh || 0;
    if (u.o >= 0) { const rz = G.jug[u.o].raza; if (rz === "bosque" && noche) r += 2.5; if (rz === "cripta" && podrida(u.o, u.x, u.y)) r += 2.5; }
    if (u.hp < u.max) u.hp = Math.min(u.max, u.hp + r * dt);
    if (u.maxm) {
      let rm = (u.hero ? 1 + u.lv * .1 : 1.2) + (u.aura.mana || 0);
      if (u.hero) for (const s of u.inv) if (s) rm += OBJETOS[s.k].regm || 0;
      if (u.mana < u.maxm) u.mana = Math.min(u.maxm, u.mana + rm * dt);
    }
  }
  for (const f of G.ents) if (f.k === "n" && f.tipo === "fuente") for (const u of G.ents) if (u.k === "u" && u.o >= 0 && u.hp > 0 && distA(u, f) < 44) {
    u.hp = Math.min(u.max, u.hp + u.max * .03 * dt); if (u.maxm) u.mana = Math.min(u.maxm, u.mana + u.maxm * .03 * dt);
  }
}
function pasoBalas(dt) {
  for (let i = G.balas.length - 1; i >= 0; i--) {
    const b = G.balas[i], t = ent(b.id);
    if (vivo(t)) { b.tx = t.x; b.ty = t.y - (t.aire ? 16 : t.k === "b" ? 4 : 6); }
    if (b.tx === undefined) { G.balas.splice(i, 1); continue; }
    const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy), p = b.v * dt;
    if (d <= p + 3) { G.balas.splice(i, 1); if (vivo(t)) b.al(); }
    else { b.x += dx / d * p; b.y += dy / d * p; }
  }
}
function pasoZonas(dt) {
  for (let i = G.zonas.length - 1; i >= 0; i--) {
    const z = G.zonas[i];
    z.t -= dt;
    if (z.t > 0) continue;
    z.t = z.cada; z.olas--;
    const f = ent(z.fuente) || { equipo: z.equipo, o: z.o, x: z.x, y: z.y, k: "u", hp: 0 };
    emit({ e: "fx", n: "lluvia", x: z.x, y: z.y, r: z.r, color: z.color });
    for (const e of enemigosCerca(z, z.x, z.y, z.r)) { danar(vivo(f) ? f : null, e, e.k === "b" ? z.v * z.edif * 3 : z.v, "magico", { hechizo: true }); if (z.frena && e.k === "u") ponBuff(e, "lento", 2, z.frena); }
    if (z.olas <= 0) G.zonas.splice(i, 1);
  }
  for (let i = G.ojos.length - 1; i >= 0; i--) if ((G.ojos[i].t -= dt) <= 0) G.ojos.splice(i, 1);
  for (let i = G.cadaveres.length - 1; i >= 0; i--) if ((G.cadaveres[i].t -= dt) <= 0) G.cadaveres.splice(i, 1);
  for (const s of G.ents) if (s.k === "n" || s.k === "b") for (const k in s.stock || {}) { const x = s.stock[k]; if (x.n < x.max && (x.t += dt) >= x.espera) { x.t = 0; x.n++; } }
}
function revisarFin() {
  for (const j of G.jug) {
    if (!j.vivo) continue;
    if (!G.ents.some(e => e.k === "b" && e.o === j.id && e.hp > 0 && e.tipo !== "pozo")) {
      j.vivo = false;
      for (const e of G.ents) if (e.o === j.id && e.hp > 0) { e.muerto = true; e.hp = 0; if (e.k === "b") { ocupar(e, 0); const m = e.tipo === "pozo" && ent(e.mina); if (m) { m.pozo = 0; ocupar(m, m.id); } } }
      aviso(-1, j.nombre + " quedó fuera de la partida");
    }
  }
  const equipos = new Set(G.jug.filter(j => j.vivo).map(j => j.equipo));
  if (equipos.size <= 1 && !G.fin) G.fin = { ganador: equipos.size ? [...equipos][0] : -1, t: G.t_ };
}
function rendirse(p) { for (const e of G.ents) if (e.o === p && e.k === "b") { e.muerto = true; e.hp = 0; ocupar(e, 0); const m = e.tipo === "pozo" && ent(e.mina); if (m) { m.pozo = 0; ocupar(m, m.id); } } G.ents = G.ents.filter(e => !e.muerto); revisarFin(); }

function paso(dt) {
  if (G.fin) return;
  const eraNoche = esDeNoche();
  G.t_ += dt; G.tic = (G.tic || 0) + 1;
  if (eraNoche !== esDeNoche()) { aviso(-1, esDeNoche() ? "Cae la noche: se ve menos y los monstruos duermen" : "Amanece", 0, 0, "bien"); emit({ e: "sfx", n: esDeNoche() ? "noche" : "dia", p: -1 }); }
  G.lista = G.ents.filter(e => (e.k === "u" || e.k === "b") && !e.muerto);
  if (G.tic % 10 === 1) pasoAuras();
  const n = G.ents.length;
  for (let i = 0; i < n; i++) {
    const e = G.ents[i];
    if (e.muerto) continue;
    if (e.k === "u") { if (e.ord.t !== "guarecido") pasoUnidad(e, dt); }
    else if (e.k === "b") pasoEdificio(e, dt);
  }
  separar(dt); pasoBalas(dt); pasoZonas(dt); pasoRegen(dt);
  if (G.ents.some(e => e.muerto)) {
    for (const e of G.ents) if (e.muerto && !e.hero) G.porId.delete(e.id);
    G.ents = G.ents.filter(e => !e.muerto);
  }
  if (typeof pasoBots === "function") pasoBots(dt);
  if (G.tic % 20 === 0) revisarFin();
}
