// Shattered Ancient: lo que hacen las habilidades de los 20 heroes de heroes3.js (solo lo calcula el anfitrion)
"use strict";

// ------------------------------------------------------------ piezas
// dano en linea recta, una vez a cada uno
function barrer(h, dx, dy, vel, largo, ancho, alTocar, alFinal) {
  const ya = new Set();
  rayoRecto(h, dx, dy, vel, largo, (x, y) => { for (const o of enemigosCerca(h, x, y, ancho)) if (!ya.has(o)) { ya.add(o); alTocar(o, Math.hypot(x - h.x, y - h.y)); } }, alFinal);
}
// salto hasta donde apuntas, sin atravesar el mapa
function saltar(h, c, max) {
  const d = Math.min(max, Math.hypot(c.x - h.x, c.y - h.y) || max), antes = { x: h.x, y: h.y };
  moverRecto(h, c.dx, c.dy, Math.max(1, Math.round(d / 5)));
  h.orden = {}; efecto("destello", { x: antes.x, y: antes.y, x2: h.x, y2: h.y, c: h.cls });
}
// rayo o proyectil que va saltando de uno a otro
function rebota(h, primero, veces, radio, tipo, alTocar) {
  const ya = new Set();
  let de = { x: h.x, y: h.y - 9 }, a = primero;
  const paso = () => {
    if (!a || !vivo(a) || veces-- <= 0) return;
    const t = tipo === "arco" ? .07 : Math.max(.15, Math.hypot(a.x - de.x, a.y - de.y) / 180);
    efecto(tipo, { x: de.x, y: de.y, x2: a.x, y2: a.y - 8, d: t });
    proceso(t, { fin: () => {
      if (!vivo(a)) return;
      alTocar(a); ya.add(a); de = { x: a.x, y: a.y - 8 };
      const l = enemigosCerca(h, a.x, a.y, radio).filter(e => !ya.has(e));
      a = l[0] || null; paso();
    } });
  };
  paso();
}
// criatura que se queda quieta o pelea un rato
function criatura(h, spr, fw, fh, x, y, vida, dano, extra) {
  unidad(Object.assign({ tipo: "tropa", team: h.team, amo: h.id, invocado: true, spr, fw, fh, x, y, hp: vida, max: vida, dmg: dano, rango: 16, cad: 1.1, vel: 56, r: 6, orden: null, dura: 25, xp: 15, oro: 15, dir: h.dir }, extra));
}
function curarEn(h, radio, n) { for (const a of J.u) if (a.team === h.team && !estructura(a) && vivo(a) && dist(h, a) < radio) curar(h, a, n); }
const limpiar = u => { u.stun = u.raiz = u.tFreno = u.tDesarme = u.tEtereo = u.tOveja = u.tProvoca = u.tMirada = u.tCorroe = 0; u.ven = null; };
const mejora = (u, clave, seg, v) => { u[clave] = seg; u[clave + "V"] = v; };
// quita armadura
function corroer(o, v, seg) { o.corroeV = v; o.tCorroe = seg; }
const oveja_ = ({ h, o, v }) => { if (inmune(o)) return; o.tOveja = dura(o, v); o.pend = null; efecto("maleficio", { a: o.id }); };
// atar a alguien mientras dure el canto
function sujetar(h, o, seg, cada, k, golpe) {
  canalizar(h, seg); efecto(k, { id: h.id, a: o.id, d: seg });
  proceso(seg, { cada, golpe: () => { if (!canalVivo(h) || !vivo(o) || dist(h, o) > 150) { h.tCanal = 0; efecto("cortar", { id: h.id }); return false; } golpe(); } });
}

Object.assign(PODERES, {
  piromante: [
    ({ h, dx, dy, v, s }) => { efecto("ola", { x: h.x, y: h.y, dx, dy, r: s.r, d: s.r / 260 }); barrer(h, dx, dy, 260, s.r, 18, o => magico(h, o, v)); },
    ({ h, x, y, v, s }) => { efecto("columnaSolar", { x, y, r: s.radio, d: .6 }); proceso(.6, { fin: () => { for (const o of enemigosCerca(h, x, y, s.radio)) { magico(h, o, v); aturdir(o, 1.4); } } }); },
    null,
    ({ h, o, v }) => { efecto("laguna", { id: h.id, x: h.x, y: h.y, x2: o.x, y2: o.y }); proceso(.25, { fin: () => { if (vivo(o)) magico(h, o, v); } }); }],
  hechicero: [
    ({ h, dx, dy, v, s }) => { efecto("puas", { x: h.x, y: h.y, dx, dy, r: s.r, d: s.r / 240 }); barrer(h, dx, dy, 240, s.r, 14, o => { magico(h, o, v); aturdir(o, 1.3); }); },
    oveja_,
    ({ h, o, v }) => sujetar(h, o, 4, .5, "robamana", () => { const q = Math.min(o.mana || 30, v / 2); if (o.mana !== undefined) o.mana -= q; h.mana = Math.min(h.maxMana, h.mana + q); magico(h, o, 12); }),
    ({ h, o, v }) => { efecto("dedo", { x: h.x, y: h.y, x2: o.x, y2: o.y }); proceso(.3, { fin: () => { if (vivo(o)) magico(h, o, v); } }); }],
  tronador: [
    ({ h, o, v, n }) => rebota(h, o, 4 + n, 70, "arco", e => magico(h, e, v)),
    ({ h, o, v }) => { efecto("rayoCielo", { x: o.x, y: o.y }); magico(h, o, v); aturdir(o, .35); },
    null,
    ({ h, v }) => { for (const r of J.heroes) if (r.team !== h.team && vivo(r)) { efecto("rayoCielo", { x: r.x, y: r.y }); magico(h, r, v); r.tInv = 0; } }],
  reina: [
    ({ h, o, v }) => { disparar(h, o, v * .5, "#ff3060", { v: 220, magia: true, tp: "daga", frena: .3 }); proceso(4, { cada: 1, golpe: () => { if (!vivo(o)) return false; magico(h, o, v * .3); frenar(o, .3, 1); } }); },
    c => saltar(c.h, c, c.v),
    ({ h, v, s }) => { efecto("chillido", { x: h.x, y: h.y, r: s.radio }); for (const o of enemigosCerca(h, h.x, h.y, s.radio)) magico(h, o, v); },
    ({ h, dx, dy, v, s }) => { efecto("sonica", { x: h.x, y: h.y, dx, dy, r: s.r, d: s.r / 250 }); barrer(h, dx, dy, 250, s.r, 30, o => magico(h, o, v)); }],
  lunar: [
    ({ h, v, s }) => { efecto("estelar", { x: h.x, y: h.y, r: s.radio }); proceso(.5, { fin: () => { for (const o of enemigosCerca(h, h.x, h.y, s.radio)) { efecto("estrella", { x: o.x, y: o.y }); magico(h, o, v); } } }); },
    ({ h, dx, dy, v, s }) => {
      efecto("sagrada", { id: h.id, x: h.x, y: h.y, dx, dy, r: s.r });
      let dado = false;
      rayoRecto(h, dx, dy, 210, s.r, (x, y) => {
        const o = enemigosCerca(h, x, y, 8)[0];
        if (!o) return false;
        const lejos = Math.hypot(x - h.x, y - h.y) / s.r;
        magico(h, o, v * (1 + lejos * .4)); aturdir(o, .6 + 3 * lejos); dado = true; efecto("cortar", { id: h.id + "s" }); efecto("estrella", { x: o.x, y: o.y });
        return true;
      });
    },
    c => { saltar(c.h, c, c.v); c.h.prisa = .5; c.h.tPrisa = 3; },
    ({ h, v }) => { for (const a of J.heroes) if (a.team === h.team && vivo(a)) { a.tInv = v; efecto("manto", { id: a.id }); } }],
  ventolera: [
    ({ h, o, v }) => {
      const d = dist(h, o) || 1, ux = (o.x - h.x) / d, uy = (o.y - h.y) / d;
      const otro = enemigosCerca(h, o.x + ux * 24, o.y + uy * 24, 30).find(e => e !== o);
      for (const e of [o, otro]) if (e) aturdir(e, otro ? v : v * .4);
      efecto("lazo", { a: o.id, b: otro ? otro.id : 0, x: h.x, y: h.y, d: otro ? v : v * .4 });
    },
    ({ h, dx, dy, v, s }) => {
      canalizar(h, .9); efecto("carga", { id: h.id, d: .9 });
      proceso(.95, { tick: () => { if (!canalVivo(h) && h.tCanal > .1) { h.tCanal = 0; efecto("cortar", { id: h.id }); return false; } },
        fin: () => { if (!vivo(h) || h.stun > 0 || h.tCanal > .1) return; efecto("tiroCargado", { x: h.x, y: h.y, dx, dy, r: s.r, d: s.r / 520 }); barrer(h, dx, dy, 520, s.r, 12, o => magico(h, o, v)); } });
    },
    ({ h, v }) => { mejora(h, "tBrisa", 4, v); h.prisa = 1; h.tPrisa = 4; efecto("brisa", { id: h.id, d: 4 }); },
    ({ h, o, v }) => { mejora(h, "tRafaga", 8, v); h.fijo = o.id; h.orden = { atacar: o }; efecto("graneado", { id: h.id, a: o.id, d: 8 }); }],
  antimago: [
    null,
    c => saltar(c.h, c, c.v),
    ({ h, v }) => { h.tEspejo = v; efecto("contra", { id: h.id, d: v }); },
    ({ h, o, v }) => {
      const falta = (o.maxMana || 400) - (o.mana || 0);
      efecto("vacioMana", { x: o.x, y: o.y });
      for (const e of enemigosCerca(h, o.x, o.y, 40)) { magico(h, e, (60 + falta * v) * (e === o ? 1 : .6) * (1 + h.poder)); aturdir(e, .3); }
    }],
  cronomante: [
    c => { const { h } = c; h.hp = Math.min(h.max, h.hp + (h.herida || 0) * .6); h.herida = 0; saltar(h, c, c.v); },
    ({ h, v, s }) => { efecto("dilata", { x: h.x, y: h.y, r: s.radio }); for (const o of enemigosCerca(h, h.x, h.y, s.radio)) { frenar(o, v, 5); o.cd += 1; } },
    null,
    ({ h, x, y, v, s }) => {
      efecto("cronosfera", { x, y, r: s.radio, d: v });
      proceso(v, { tick: () => { for (const u of J.u) if (u !== h && !estructura(u) && !u.jefe && vivo(u) && Math.hypot(u.x - x, u.y - y) < s.radio) { u.stun = Math.max(u.stun, .1); u.pend = null; } } });
    }],
  caballero: [
    ({ h, o, v, n, s }) => { efecto("martillo", { x: h.x, y: h.y, x2: o.x, y2: o.y, d: .4 }); proceso(.4, { fin: () => { efecto("martillazo", { x: o.x, y: o.y, r: s.radio }); for (const e of enemigosCerca(h, o.x, o.y, s.radio)) { magico(h, e, v); aturdir(e, 1 + .2 * n); } } }); },
    null,
    ({ h, v, s }) => { for (const a of J.u) if (a.team === h.team && !estructura(a) && vivo(a) && dist(h, a) < s.radio) { a.tCoraza = 8; a.corazaV = v; a.prisa = .3; a.tPrisa = 8; } efecto("grito", { id: h.id, x: h.x, y: h.y, r: s.radio }); },
    ({ h, v }) => { mejora(h, "tFuerza", 20, v); efecto("divina", { id: h.id, d: 20 }); }],
  marea: [
    ({ h, o, v, n }) => { efecto("chorro", { x: h.x, y: h.y, x2: o.x, y2: o.y }); magico(h, o, v); frenar(o, .4, 3); corroer(o, 3 + n, 4); },
    null,
    ({ h, v, s }) => { efecto("ancla", { id: h.id, x: h.x, y: h.y, r: s.radio }); for (const o of enemigosCerca(h, h.x, h.y, s.radio)) { magico(h, o, v); o.tDesarme = dura(o, 1.5); } },
    ({ h, v, s }) => { efecto("maremoto", { x: h.x, y: h.y, r: s.radio }); const x = h.x, y = h.y, ya = new Set(); let r = 10; proceso(.7, { tick: dt => { r += dt * s.radio / .7; for (const o of enemigosCerca(h, x, y, Math.min(r, s.radio))) if (!ya.has(o)) { ya.add(o); magico(h, o, v); aturdir(o, 1.8); } } }); }],
  osa: [
    ({ h, v, s }) => { efecto("zarpazoSuelo", { x: h.x, y: h.y, r: s.radio }); for (const o of enemigosCerca(h, h.x, h.y, s.radio)) { magico(h, o, v); frenar(o, .45, 3); } },
    ({ h, v }) => { mejora(h, "tRafaga", 4, v); efecto("frenesi", { id: h.id, d: 4 }); },
    null,
    ({ h, v }) => { limpiar(h); mejora(h, "tAguante", 4, v); efecto("furor", { id: h.id, d: 4 }); }],
  erizo: [
    ({ h, o, v }) => { o.mocos = o.tCorroe > 0 ? Math.min(4, (o.mocos || 0) + 1) : 1; corroer(o, v * o.mocos, 5); frenar(o, .12 + .06 * o.mocos, 5); efecto("moco", { x: h.x, y: h.y, x2: o.x, y2: o.y }); magico(h, o, 25); },
    ({ h, v, s }) => { h.racPuas = h.tRacha > 0 ? Math.min(6, (h.racPuas || 0) + 1) : 0; h.tRacha = 7; efecto("espinas", { x: h.x, y: h.y, r: s.radio }); for (const o of enemigosCerca(h, h.x, h.y, s.radio)) magico(h, o, v * (1 + h.racPuas * .3)); },
    null,
    ({ h, v }) => { mejora(h, "tSenda", 25, v); h.senda = 0; h.prisa = .4; h.tPrisa = 25; efecto("senda", { id: h.id, d: 25 }); }],
  vudu: [
    ({ h, o, v, n }) => rebota(h, o, 3 + n, 80, "barril", e => { magico(h, e, v); aturdir(e, 1); }),
    ({ h, v, s }) => { efecto("vudu", { id: h.id, r: s.radio, d: 6 }); proceso(6, { cada: .5, golpe: () => { if (!vivo(h)) return false; curarEn(h, s.radio, v / 2); } }); },
    ({ h, x, y, v, s }) => {
      efecto("maldito", { x, y, r: s.radio });
      for (const o of enemigosCerca(h, x, y, s.radio)) {
        const antes = o.hp;
        efecto("marca", { a: o.id, d: 8 });
        proceso(8, { cada: 1, golpe: () => { if (!vivo(o)) return false; magico(h, o, v + Math.max(0, antes - o.hp) * .06); chispas(o.x, o.y - 8, "#c040ff", 3); } });
      }
    },
    ({ h, v, s }) => {
      const x = h.x + h.dir * 15, y = h.y + 2;
      canalizar(h, 7); efecto("totemMuerte", { id: h.id, x, y, d: 7 });
      proceso(7, { cada: .35, golpe: () => {
        if (!canalVivo(h)) { h.tCanal = 0; efecto("cortar", { id: h.id }); return false; }
        const l = enemigosCerca(h, x, y, s.radio, true), o = l.find(e => e.tipo === "heroe") || l[0];
        if (o) { magico(h, o, v * (estructura(o) ? .5 : 1)); efecto("calavera", { x, y: y - 22, x2: o.x, y2: o.y - 8 }); }
      } });
    }],
  serpientes: [
    ({ h, o, v }) => { const l = [o, ...enemigosCerca(h, o.x, o.y, 55).filter(e => e !== o)].slice(0, 3); for (const e of l) { magico(h, e, v * (e === o ? 1 : .7)); efecto("chispazo", { x: h.x, y: h.y - 9, x2: e.x, y2: e.y - 8 }); } },
    oveja_,
    ({ h, o, v }) => { aturdir(o, 3.5); sujetar(h, o, 3.5, .5, "grilletes", () => { magico(h, o, v / 2); o.stun = Math.max(o.stun, .6); }); },
    ({ h, x, y, v }) => {
      for (const u of J.u) if (u.invocado && u.amo === h.id && u.hp > 0) u.hp = 0;
      for (let i = 0; i < 8; i++) { const a = i * .785, px = x + Math.cos(a) * 30, py = y + Math.sin(a) * 19; if (transitable(px, py)) criatura(h, "snake", 12, 11, px, py, 180, v, { rango: 66, vel: 0, bala: "#80ff60", dura: 20 }); }
      efecto("nido", { x, y });
    }],
  segador: [
    ({ h, v, s }) => { efecto("pulsoMuerte", { x: h.x, y: h.y, r: s.radio }); for (const o of enemigosCerca(h, h.x, h.y, s.radio)) magico(h, o, v); curarEn(h, s.radio, v * .7); },
    ({ h, v }) => { h.tEtereo = v; h.tDesarme = v; h.prisa = .2; h.tPrisa = v; efecto("sudario", { id: h.id, d: v }); proceso(v, { cada: .5, golpe: () => { if (!vivo(h)) return false; curar(h, h, h.max * .025); } }); },
    null,
    ({ h, o, v }) => { aturdir(o, 1.2); efecto("guadana", { x: o.x, y: o.y, a: o.id }); proceso(1.2, { fin: () => { if (vivo(o)) magico(h, o, (o.max - o.hp) * v * (1 + h.poder * .5) + 80); } }); }],
  vibora: [
    null,
    ({ h, x, y, v, s }) => { efecto("charco", { x, y, r: s.radio, d: 7 }); proceso(7, { cada: .5, golpe: () => { for (const o of enemigosCerca(h, x, y, s.radio)) { magico(h, o, v / 2); corroer(o, 5, 1); frenar(o, .2, .7); } } }); },
    null,
    ({ h, o, v }) => { efecto("picadura", { x: h.x, y: h.y, x2: o.x, y2: o.y, a: o.id, d: 5 }); frenar(o, .65, 2); proceso(5, { cada: .5, golpe: () => { if (!vivo(o)) return false; magico(h, o, v / 2); frenar(o, .45, .8); } }); }],
  sangriento: [
    ({ h, v }) => { mejora(h, "tRafaga", 6, v); efecto("sed", { id: h.id, d: 6 }); proceso(6, { cada: .5, golpe: () => { if (!vivo(h)) return false; curar(h, h, h.max * .012); } }); },
    ({ h, x, y, v, s }) => { efecto("rito", { x, y, r: s.radio, d: 1.6 }); proceso(1.6, { fin: () => { for (const o of enemigosCerca(h, x, y, s.radio)) { magico(h, o, v); o.tDesarme = dura(o, 2); } } }); },
    null,
    ({ h, o, v }) => {
      let ax = o.x, ay = o.y;
      efecto("ruptura", { a: o.id, d: 8 }); magico(h, o, 80);
      proceso(8, { cada: .25, golpe: () => { if (!vivo(o)) return false; const d = Math.hypot(o.x - ax, o.y - ay); ax = o.x; ay = o.y; if (d > 1 && d < 60) { magico(h, o, d * v); chispas(o.x, o.y - 6, "#d01020", 4); } } });
    }],
  vacio: [
    ({ h, o, v }) => { efecto("malojo", { a: o.id, d: 3.2 }); proceso(3.2, { cada: 1.3, golpe: () => { if (!vivo(o)) return false; magico(h, o, v); aturdir(o, .5); efecto("pulso", { x: o.x, y: o.y }); } }); },
    ({ h, v }) => { for (const u of J.u) if (u.invocado && u.amo === h.id && u.hp > 0) u.hp = 0; for (let i = 0; i < 3; i++) { criatura(h, "eye", 16, 18, h.x + (i - 1) * 12, h.y + 8, v, 18 + v / 20, { rango: 50, bala: "#b060ff" }); } efecto("engendro", { x: h.x, y: h.y }); },
    ({ h, x, y, v, s }) => { efecto("cerrada", { x, y, r: s.radio, d: 8 }); proceso(8, { cada: 1, golpe: () => { for (const o of enemigosCerca(h, x, y, s.radio)) if (!o.jefe) magico(h, o, o.max * v); } }); },
    ({ h, x, y, v, s }) => {
      canalizar(h, 4); efecto("agujero", { id: h.id, x, y, r: s.radio, d: 4 });
      proceso(4, { tick: dt => {
        if (!canalVivo(h)) { h.tCanal = 0; efecto("cortar", { id: h.id }); return false; }
        for (const o of enemigosCerca(h, x, y, s.radio)) if (!o.jefe) { o.stun = Math.max(o.stun, .1); o.pend = null; const d = Math.hypot(x - o.x, y - o.y); if (d > 7) { const k = Math.min(d - 6, 26 * dt) / d; o.x += (x - o.x) * k; o.y += (y - o.y) * k; } }
      }, golpe: () => { if (canalVivo(h)) for (const o of enemigosCerca(h, x, y, s.radio)) magico(h, o, v / 2); }, cada: .5 });
    }],
  comandante: [
    ({ h, x, y, v, s }) => { efecto("andanada", { x, y, r: s.radio }); proceso(.5, { fin: () => { const l = enemigosCerca(h, x, y, s.radio); for (const o of l) magico(h, o, v * (1 + .15 * (l.length - 1))); if (l.length) { h.prisa = .3; h.tPrisa = 5; } } }); },
    ({ h, o, v }) => { limpiar(o); efecto("animo", { id: o.id, d: 4 }); proceso(4, { cada: .5, golpe: () => { if (!vivo(o)) return false; curar(h, o, v / 2); } }); },
    null,
    ({ h, o, v }) => {
      if (o.tipo !== "heroe") { h.fijo = o.id; h.orden = { atacar: o }; return; }
      h.duelo = o.id; o.tProvoca = v; o.provoca = h.id; h.tProvoca = v; h.provoca = o.id; h.pend = o.pend = null;
      efecto("duelo", { id: h.id, a: o.id, d: v });
      proceso(v, { tick: () => {
        const gana = !vivo(o) || o.muerto > 0 ? h : !vivo(h) || h.muerto > 0 ? o : null;
        if (!gana) return;
        gana.duelos = Math.min(48, (gana.duelos || 0) + 6); recalcular(gana); h.tProvoca = o.tProvoca = 0;
        efecto("victoria", { id: gana.id }); avisar(gana.nombre + " gano el duelo (+6 de dano)");
        return false;
      }, fin: () => { h.duelo = 0; } });
    }],
  automata: [
    ({ h, v, s }) => { efecto("bateria", { id: h.id, d: 8 }); proceso(8, { cada: .6, golpe: () => { if (!vivo(h)) return false; const l = enemigosCerca(h, h.x, h.y, s.radio); if (!l.length) return; const o = l[Math.floor(Math.random() * l.length)]; magico(h, o, v); aturdir(o, .15); efecto("chispazo", { x: h.x, y: h.y - 14, x2: o.x, y2: o.y - 8 }); } }); },
    ({ h, v, s }) => {
      const x = h.x, y = h.y, p = i => ({ x: x + Math.cos(i * .628) * s.radio, y: y + Math.sin(i * .628) * s.radio * .65 });
      for (let i = 0; i < 10; i++) { const a = p(i), b = p(i + 1); J.muros.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, t: v }); }
      efecto("engranajes", { x, y, r: s.radio, d: v });
    },
    ({ h, x, y, v, s }) => { const t = .3 + Math.hypot(x - h.x, y - h.y) / 420; efecto("bengala", { x: h.x, y: h.y, x2: x, y2: y, d: t }); proceso(t, { fin: () => { efecto("estallido", { x, y, r: s.radio }); for (const o of enemigosCerca(h, x, y, s.radio)) magico(h, o, v); } }); },
    ({ h, dx, dy, v, s }) => {
      let preso = null;
      efecto("arpeo", { id: h.id, x: h.x, y: h.y, dx, dy, r: s.r });
      rayoRecto(h, dx, dy, 420, s.r, (x, y) => preso = J.u.find(u => u !== h && !estructura(u) && atacable(u) && Math.hypot(u.x - x, u.y - y) < u.r + 6), () => {
        if (!preso) return;
        efecto("jalaYo", { id: h.id, a: preso.id });
        proceso(.8, { tick: dt => {
          const d = Math.hypot(preso.x - h.x, preso.y - h.y);
          if (!vivo(h) || !vivo(preso)) return false;
          if (d < 16) { if (enemigos(h, preso)) { magico(h, preso, v); aturdir(preso, 1.5); } return false; }
          const k = Math.min(d - 14, 340 * dt) / d; h.x += (preso.x - h.x) * k; h.y += (preso.y - h.y) * k; h.orden = {};
        } });
      });
    }],
});

// ------------------------------------------------------------ pasivas y estados de estos heroes (se suman a los de poderes.js)
// despues de usar una habilidad
function trasHechizo(h) {
  let p;
  if ((p = nivPas(h, "piromante", 2))) { h.prisa = p; h.tPrisa = 6; }
  if ((p = nivPas(h, "tronador", 2))) for (const o of enemigosCerca(h, h.x, h.y, 90)) if (!o.jefe) { magico(h, o, o.hp * p); efecto("chispazo", { x: h.x, y: h.y - 9, x2: o.x, y2: o.y - 8 }); }
}
function golpeConPasivas2(u, o, dmg) {
  if (u.tFuerza > 0) dmg *= 1 + u.tFuerzaV;
  if (u.tSenda > 0) { u.senda = Math.min(6, (u.senda || 0) + 1); dmg += u.tSendaV * u.senda / 3; }
  if (estructura(o)) return dmg;
  let p;
  if ((p = nivPas(u, "antimago", 0))) { const q = Math.min(o.mana || 0, p); if (o.mana !== undefined) o.mana -= q; dmg += o.mana === undefined ? p * .4 : q * .8; if (q) chispas(o.x, o.y - 8, "#6080ff", 4); }
  if ((p = nivPas(u, "caballero", 1))) for (const e of enemigosCerca(u, o.x, o.y, 24)) if (e !== o) herir(e, dmg * p, u);
  if ((p = nivPas(u, "cronomante", 2)) && Math.random() < .18) { dmg += p; aturdir(o, .7); efecto("candado", { x: o.x, y: o.y }); }
  if ((p = nivPas(u, "osa", 2))) { u.zarpas = u.zarpaDe === o.id ? Math.min(8, u.zarpas + 1) : 1; u.zarpaDe = o.id; dmg += p * (u.zarpas - 1); efecto("zarpa", { x: o.x, y: o.y, n: u.zarpas }); }
  if ((p = nivPas(u, "vibora", 0))) { o.ven = { t: 3, acum: 0, dps: p, de: u }; frenar(o, .2, 1.5); }
  return dmg;
}
function alRecibir2(o, de) {
  let p;
  if ((p = nivPas(o, "vibora", 2)) && !estructura(de)) { de.ven = { t: 3, acum: 0, dps: p, de: o }; frenar(de, .15, 1); }
  if ((p = nivPas(o, "comandante", 2)) && vivo(o) && !(o.tGiroCd > 0) && !estructura(de) && dist(o, de) < 40 && Math.random() < .18) {
    o.tGiroCd = .8; const d = herir(de, o.dmg * p * 1.5, o, { rebote: true }); curar(o, o, d * p); efecto("contraataque", { id: o.id, a: de.id });
  }
}
function actualizarPoderes2(dt) {
  for (const h of J.heroes) {
    if (!vivo(h)) continue;
    h.herida = Math.max(0, (h.herida || 0) - (h.herida || 0) * dt * .6);
    let p;
    if ((p = nivPas(h, "segador", 2))) for (const o of enemigosCerca(h, h.x, h.y, 70)) if (!o.jefe) herir(o, o.max * p * dt, h, { magia: true });
    if ((p = nivPas(h, "sangriento", 2)) && J.heroes.some(r => r.team !== h.team && vivo(r) && r.hp < r.max * .4)) { h.prisa = p * 2; h.tPrisa = Math.max(h.tPrisa, .2); }
  }
}
