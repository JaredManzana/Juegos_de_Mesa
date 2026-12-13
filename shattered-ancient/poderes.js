// Shattered Ancient: lo que hace cada habilidad de los heroes nuevos (solo lo calcula el anfitrion)
"use strict";

// ------------------------------------------------------------ piezas
// algo que dura: tick(dt) cada cuadro (devolver false lo corta), cada/golpe a intervalos, fin() al acabar
function proceso(dura, o) { J.procesos.push(Object.assign({ t: dura, prox: 0, bando: bandoActual }, o)); }
const efecto = (k, o) => emit(Object.assign({ e: "fx2", k }, o));
const enemigosCerca = (de, x, y, radio, conEdificios) => J.u.filter(o => enemigos(de, o) && (conEdificios || !estructura(o)) && atacable(o) && Math.hypot(o.x - x, o.y - y) - o.r < radio);
const magico = (h, o, dmg) => herir(o, dmg, h, { magia: true });
const dura = (o, s) => s * (1 - (o.tenaz || 0));
function aturdir(o, s) { if (!inmune(o)) { o.stun = Math.max(o.stun, dura(o, s)); o.pend = null; } }
function frenar(o, cuanto, s = 2) { if (!inmune(o)) { o.freno = Math.max(cuanto, o.tFreno > 0 ? o.freno : 0); o.tFreno = Math.max(o.tFreno, dura(o, s)); } }
function curar(h, a, n) { n *= 1 + (h.amp || 0); const c = Math.min(a.max - a.hp, n); if (c > 0) { a.hp += c; h.cur += c; } return c; }
// mover a la fuerza sin atravesar paredes del mapa
function empujar(o, x, y) { if (transitable(x, y)) { o.x = x; o.y = y; return true; } return false; }
// se queda quieto haciendo algo; si se mueve o lo aturden, se corta
function canalizar(h, seg) { h.tCanal = seg; h.orden = {}; h.canal = { x: h.x, y: h.y }; }
const canalVivo = h => vivo(h) && h.tCanal > 0 && h.stun <= 0 && Math.hypot(h.x - h.canal.x, h.y - h.canal.y) < 4;
// cruzar una pared de roca
function cruzaMuro(x1, y1, x2, y2) {
  const lado_ = (ax, ay, bx, by, cx, cy) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
  return (J.muros || []).some(m => lado_(x1, y1, x2, y2, m.x1, m.y1) !== lado_(x1, y1, x2, y2, m.x2, m.y2) && lado_(m.x1, m.y1, m.x2, m.y2, x1, y1) !== lado_(m.x1, m.y1, m.x2, m.y2, x2, y2));
}
// disparo recto que se maneja aqui: avisa en cada paso y devuelve true para detenerse
function rayoRecto(h, dx, dy, vel, largo, paso, alFinal) {
  let x = h.x, y = h.y, resta = largo;
  proceso(largo / vel + .05, { tick: dt => {
    const d = Math.min(resta, vel * dt); x += dx * d; y += dy * d; resta -= d;
    if (paso(x, y) || resta <= 0) { if (alFinal) alFinal(x, y); return false; }
  } });
}
function invocarEspiritu(h, x, y, vida, dano) {
  unidad({ tipo: "tropa", team: h.team, amo: h.id, invocado: true, spr: "elemental", fw: 12, fh: 14, x, y, hp: vida, max: vida, dmg: dano, rango: 55, bala: "#ff9030", cad: 1.1, vel: 56, r: 6, orden: null, dura: 30, xp: 20, oro: 20, dir: h.dir });
}
// replica del rompetierra: sacude a los pegados a el
function replica(h) {
  const n = h.niv[2];
  for (const o of enemigosCerca(h, h.x, h.y, 30)) { aturdir(o, .5 + .1 * n); magico(h, o, (n ? CLASES.rompetierra.hab[2].v[n - 1] : 15) * (1 + h.poder)); }
  efecto("replica", { x: h.x, y: h.y });
}

// ------------------------------------------------------------ una por una. c: h, o (blanco), x, y (punto), dx, dy (direccion), v (cifra), n (nivel 0..), s
const PODERES = {
  carnicero: [
    ({ h, dx, dy, v, s }) => {
      let preso = null;
      efecto("gancho", { id: h.id, x: h.x, y: h.y, dx, dy, r: s.r });
      rayoRecto(h, dx, dy, 330, s.r, (x, y) => {
        preso = J.u.find(u => u !== h && !estructura(u) && !u.jefe && atacable(u) && Math.hypot(u.x - x, u.y - y) < u.r + 6);
        return preso;
      }, () => {
        if (!preso) return;
        if (enemigos(h, preso)) { magico(h, preso, v); aturdir(preso, .6); }
        preso.pend = null; preso.orden = preso.tipo === "heroe" ? {} : preso.orden;
        efecto("jala", { id: h.id, a: preso.id, x: preso.x, y: preso.y });
        proceso(.6, { tick: dt => {
          const d = Math.hypot(h.x - preso.x, h.y - preso.y);
          if (!vivo(preso) || !vivo(h) || d < 15) return false;
          const k = Math.min(d - 14, 300 * dt) / d; preso.x += (h.x - preso.x) * k; preso.y += (h.y - preso.y) * k;
        } });
      });
    },
    ({ h, v, s }) => {
      efecto("podredumbre", { id: h.id, r: s.radio, d: 4 });
      proceso(4, { cada: .5, golpe: () => { if (!vivo(h)) return false; for (const o of enemigosCerca(h, h.x, h.y, s.radio)) { magico(h, o, v / 2); frenar(o, .25, .6); } } });
    },
    null,
    ({ h, o, v }) => {
      aturdir(o, 3); canalizar(h, 3);
      efecto("destripar", { id: h.id, a: o.id, d: 3 });
      proceso(3, { cada: .25, golpe: () => { if (!canalVivo(h) || !vivo(o) || dist(h, o) > 48) { h.tCanal = 0; o.stun = Math.min(o.stun, .1); return false; } magico(h, o, v / 4); o.stun = Math.max(o.stun, .3); h.tAtq = .3; chispas(o.x, o.y - 8, "#c02020", 5); } });
    }],
  espadachin: [
    ({ h, v, s }) => {
      h.tBkb = Math.max(h.tBkb, 3);
      efecto("torbellino", { id: h.id, r: s.radio, d: 3 });
      proceso(3, { cada: .25, golpe: () => { if (!vivo(h)) return false; for (const o of enemigosCerca(h, h.x, h.y, s.radio)) magico(h, o, v / 4); } });
    },
    ({ h, v, s }) => {
      const x = h.x + h.dir * 14, y = h.y + 2;
      efecto("totem", { x, y, r: s.radio, d: 6 });
      proceso(6, { cada: .5, golpe: () => { for (const a of J.u) if (a.team === h.team && !estructura(a) && vivo(a) && Math.hypot(a.x - x, a.y - y) < s.radio) curar(h, a, v / 2); } });
    },
    null,
    ({ h, o, v, n }) => {
      let actual = o, quedan = [4, 6, 8][n];
      h.tInvul = quedan * .2 + .2;
      proceso(quedan * .2 + .1, { cada: .2, golpe: () => {
        if (!vivo(h)) return false;
        if (!vivo(actual) || quedan % 2 === 0) { const l = enemigosCerca(h, h.x, h.y, 70); if (l.length) actual = l[Math.floor(Math.random() * l.length)]; }
        if (!actual || !atacable(actual) || quedan-- <= 0) { h.tInvul = 0; return false; }
        const antes = { x: h.x, y: h.y };
        empujar(h, actual.x + (quedan % 2 ? 11 : -11), actual.y) || empujar(h, actual.x, actual.y);
        h.dir = actual.x >= h.x ? 1 : -1; h.tAtq = .2; h.orden = {};
        herir(actual, v * (1 + h.poder) + h.dmg * .4, h); efecto("tajo", { x: actual.x, y: actual.y, x2: antes.x, y2: antes.y, n: quedan });
      } });
    }],
  sombra: [
    ({ h, o, v, n }) => { disparar(h, o, v, "#c8d0ff", { v: 240, magia: true, tp: "daga", frena: .35 + .05 * n }); },
    ({ h, o, v }) => {
      efecto("fantasma", { x: h.x, y: h.y, x2: o.x, y2: o.y });
      empujar(h, o.x - o.dir * 12, o.y) || empujar(h, o.x, o.y);
      h.dir = o.x >= h.x ? 1 : -1; h.prisa = v; h.tPrisa = 4;
      if (enemigos(h, o)) { h.fijo = o.id; h.orden = { atacar: o }; }
    }, null, null],
  rey: [
    ({ h, o, v, n }) => { disparar(h, o, v, "#60ff90", { v: 210, magia: true, tp: "fatuo", aturde: 1.1 + .2 * n }); }, null, null, null],
  verdugo: [
    ({ h, v, s }) => {
      h.tCoraza = 3; h.corazaV = v;
      for (const o of enemigosCerca(h, h.x, h.y, s.radio)) if (!o.jefe && !(o.tBkb > 0)) { o.tProvoca = dura(o, 2.5); o.provoca = h.id; o.pend = null; }
      efecto("desafio", { id: h.id, x: h.x, y: h.y, r: s.radio, d: 3 });
    },
    ({ h, o, v }) => {
      efecto("hambre", { a: o.id, d: 6 });
      proceso(6, { cada: 1, golpe: () => { if (!vivo(o)) return false; magico(h, o, v); frenar(o, .25, 1.2); chispas(o.x, o.y - 8, "#c02020", 6); } });
    },
    null,
    ({ h, o, v, i }) => {
      efecto("sentencia", { x: o.x, y: o.y, x2: h.x, y2: h.y });
      if (o.hp <= v) { herir(o, o.hp + o.max, h, { magia: true, puro: true }); if (!vivo(o)) { h.hab[i] = 0; h.mana = Math.min(h.maxMana, h.mana + 80); efecto("rematado", { x: o.x, y: o.y }); return "recarga"; } }
      else magico(h, o, v * .35);
    }],
  hechicera: [
    ({ h, x, y, v, s }) => { for (const o of enemigosCerca(h, x, y, s.radio)) { frenar(o, .4, 3); magico(h, o, v); } efecto("nova", { x, y, r: s.radio }); },
    ({ h, o, v, n }) => {
      const seg = dura(o, 1.5 + .4 * n);
      if (!inmune(o)) o.raiz = seg;
      o.pend = null; efecto("congelar", { a: o.id, d: seg });
      proceso(seg, { cada: .5, golpe: () => { if (!vivo(o)) return false; magico(h, o, v / 2); o.tDesarme = .6; } });
    },
    null,
    ({ h, v, s }) => {
      canalizar(h, 6); efecto("ventisca", { id: h.id, r: s.radio, d: 6 });
      proceso(6, { cada: .3, golpe: () => {
        if (!canalVivo(h)) { h.tCanal = 0; efecto("cortar", { id: h.id }); return false; }
        const cerca = enemigosCerca(h, h.x, h.y, s.radio), a = Math.random() * 6.283, d = 20 + Math.random() * (s.radio - 20);
        const p = cerca.length && Math.random() < .6 ? cerca[Math.floor(Math.random() * cerca.length)] : { x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d * .65 };
        for (const o of enemigosCerca(h, p.x, p.y, 26)) { magico(h, o, v); frenar(o, .35, 1); }
        efecto("esquirla", { x: p.x, y: p.y });
      } });
    }],
  rompetierra: [
    ({ h, dx, dy, v, s, n }) => {
      const x1 = h.x + dx * 12, y1 = h.y + dy * 12;
      let x2 = x1, y2 = y1;
      for (let d = 6; d <= s.r; d += 6) { if (!transitable(h.x + dx * d, h.y + dy * d)) break; x2 = h.x + dx * d; y2 = h.y + dy * d; }
      const golpeados = new Set();
      for (let k = 0; k <= 1; k += .1) for (const o of enemigosCerca(h, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 12)) if (!golpeados.has(o)) { golpeados.add(o); magico(h, o, v); aturdir(o, 1 + .2 * n); }
      J.muros.push({ x1, y1, x2, y2, t: 5 });
      efecto("grieta", { x: x1, y: y1, x2, y2, d: 5 });
    },
    ({ h, v }) => { h.tTotem = 6; h.totem = v; efecto("totemPiedra", { id: h.id, d: 6 }); },
    null,
    ({ h, v, s }) => {
      const l = enemigosCerca(h, h.x, h.y, s.radio);
      const peso = l.reduce((a, o) => a + (o.tipo === "heroe" ? 1 : .35), 0);
      for (const o of l) { magico(h, o, v * (1 + peso * .55)); aturdir(o, .4); }
      efecto("cataclismo", { x: h.x, y: h.y, r: s.radio, n: Math.round(peso) });
    }],
  tirador: [
    ({ h, x, y, v, s }) => {
      efecto("metralla", { x, y, x2: h.x, y2: h.y, r: s.radio, d: 6 });
      proceso(6, { cada: .5, golpe: () => { for (const o of enemigosCerca(h, x, y, s.radio)) { magico(h, o, v / 2); frenar(o, .3, .7); } } });
    },
    null, null,
    ({ h, o, v }) => {
      canalizar(h, 1.2); efecto("apunta", { id: h.id, a: o.id, d: 1.2 });
      proceso(1.25, { fin: () => { if (vivo(h) && vivo(o) && h.stun <= 0 && h.tCanal <= .1) { disparar(h, o, v, "#fff0a0", { v: 520, magia: true, tp: "bala" }); efecto("disparo", { id: h.id }); } }, tick: () => { if (!canalVivo(h) && h.tCanal > .1) { h.tCanal = 0; efecto("cortar", { id: h.id }); return false; } } });
    }],
  liche: [
    ({ h, o, v, s }) => {
      magico(h, o, v);
      for (const e of enemigosCerca(h, o.x, o.y, s.radio)) { frenar(e, .4, 3); if (e !== o) magico(h, e, v * .5); }
      efecto("nova", { x: o.x, y: o.y, r: s.radio });
    },
    ({ h, o, v }) => {
      o.tCoraza = 6; o.corazaV = v; efecto("escudoHielo", { id: o.id, d: 6 });
      proceso(6, { cada: 1, golpe: () => { if (!vivo(o)) return false; for (const e of enemigosCerca(h, o.x, o.y, 36)) { magico(h, e, 12); frenar(e, .35, 1.2); } efecto("pulso", { x: o.x, y: o.y }); } });
    },
    ({ h, o, v }) => {
      if (o.jefe || o.tBkb > 0) return;
      o.tMirada = dura(o, v); o.provoca = h.id; o.pend = null;
      efecto("mirada", { id: h.id, a: o.id, d: o.tMirada });
    },
    ({ h, o, v }) => {
      let de = { x: h.x, y: h.y - 8 }, a = o, saltos = 8;
      const vuela = () => {
        if (!a || !vivo(a) || saltos-- <= 0) return;
        const t = Math.max(.12, Math.hypot(a.x - de.x, a.y - de.y) / 190);
        efecto("cadena", { x: de.x, y: de.y, x2: a.x, y2: a.y - 8, d: t });
        proceso(t, { fin: () => {
          if (!vivo(a)) return;
          magico(h, a, v); frenar(a, .4, 2); chispas(a.x, a.y - 8, "#a0e0ff", 10);
          de = { x: a.x, y: a.y - 8 };
          const l = enemigosCerca(h, a.x, a.y, 90).filter(e => e !== a);
          a = l.length ? l[Math.floor(Math.random() * l.length)] : null; vuela();
        } });
      };
      vuela();
    }],
  pugna: [
    ({ h, x, y, v, s }) => {
      efecto("abisal", { x, y, r: s.radio, d: .8 });
      proceso(.8, { fin: () => { for (const o of enemigosCerca(h, x, y, s.radio, true)) magico(h, o, v * (estructura(o) ? .6 : 1)); } });
    },
    ({ o, v }) => { if (o.jefe) return; o.tEtereo = dura(o, v); o.pend = null; frenar(o, .45, v); efecto("decrepitud", { a: o.id, d: o.tEtereo }); },
    ({ h, v, s }) => {
      const x = h.x - h.dir * 14, y = h.y + 2;
      J.guardianes.push({ x, y, r: s.radio, v: v * (1 + h.poder), team: h.team, de: h, t: 18 });
      efecto("guardian", { x, y, r: s.radio, d: 18 });
    },
    ({ h, o, v }) => {
      canalizar(h, 4); efecto("drenar", { id: h.id, a: o.id, d: 4 });
      proceso(4, { cada: .25, golpe: () => {
        if (!canalVivo(h) || !vivo(o) || dist(h, o) > 115) { h.tCanal = 0; efecto("cortar", { id: h.id }); return false; }
        curar(h, h, magico(h, o, v / 4) || 0);
      } });
    }],
};

// ------------------------------------------------------------ los hechizos del arcanista
const PODERES_ARC = {
  "000": ({ h, o, v }) => { efecto("golpeFrio", { a: o.id, d: 4 }); proceso(4, { cada: .8, golpe: () => { if (!vivo(o)) return false; magico(h, o, v); aturdir(o, .3); efecto("pulso", { x: o.x, y: o.y }); } }); },
  "001": ({ h, v, s }) => {
    h.tInv = v; efecto("fantasmaArc", { id: h.id, d: v });
    proceso(v, { cada: .5, golpe: () => { if (!vivo(h) || h.tInv <= 0) return false; for (const o of enemigosCerca(h, h.x, h.y, s.radio)) frenar(o, .35, .8); } });
  },
  "002": ({ h, dx, dy, v }) => {
    const cx = h.x + dx * 32, cy = h.y + dy * 32, x1 = cx - dy * 42, y1 = cy + dx * 42, x2 = cx + dy * 42, y2 = cy - dx * 42;
    efecto("muroHielo", { x: x1, y: y1, x2, y2, d: 5 });
    proceso(5, { cada: .5, golpe: () => { const s = new Set(); for (let k = 0; k <= 1; k += .1) for (const o of enemigosCerca(h, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, 10)) s.add(o); for (const o of s) { frenar(o, .65, 1); magico(h, o, v / 2); } } });
  },
  "111": ({ h, x, y, v, s }) => {
    efecto("emp", { x, y, r: s.radio, d: 1.4 });
    proceso(1.4, { fin: () => { for (const o of enemigosCerca(h, x, y, s.radio)) { const q = Math.min(o.mana || 0, v); if (o.mana !== undefined) o.mana -= q; magico(h, o, 40 + q * .8); } } });
  },
  "011": ({ h, dx, dy, v, s }) => {
    const ya = new Set();
    efecto("tornado2", { x: h.x, y: h.y, dx, dy, r: s.r, d: s.r / 150 });
    rayoRecto(h, dx, dy, 150, s.r, (x, y) => { for (const o of enemigosCerca(h, x, y, 16)) if (!ya.has(o) && !o.jefe) { ya.add(o); magico(h, o, v); if (!inmune(o)) { o.tAire = dura(o, 1.6); o.stun = Math.max(o.stun, o.tAire); o.pend = null; } } });
  },
  "112": ({ o, v }) => { o.tBrio = 8; o.brio = v; o.prisa = Math.max(.7, o.prisa || 0); o.tPrisa = 8; efecto("presteza", { id: o.id, d: 8 }); },
  "222": ({ h, x, y, v, s }) => {
    efecto("solar", { x, y, r: s.radio, d: 1.6 });
    proceso(1.6, { fin: () => { const l = enemigosCerca(h, x, y, s.radio); for (const o of l) magico(h, o, v / Math.max(1, l.length * .6)); } });
  },
  "022": ({ h, v }) => {
    for (const u of J.u) if (u.invocado && u.amo === h.id && u.hp > 0) u.hp = 0;
    for (const lado_ of [-1, 1]) invocarEspiritu(h, h.x, h.y + lado_ * 9, v, 16 + v / 20);
    efecto("forja", { x: h.x, y: h.y });
  },
  "122": ({ h, dx, dy, v, s }) => {
    efecto("rodante", { x: h.x, y: h.y, dx, dy, r: s.r, d: .6 + s.r / 80 });
    proceso(.6, { fin: () => {
      let prox = 0, recorrido = 0;
      rayoRecto(h, dx, dy, 80, s.r, (x, y) => {
        recorrido++;
        if (J.t < prox) return; prox = J.t + .3;
        for (const o of enemigosCerca(h, x, y, 20)) { magico(h, o, v); o.ven = { t: 2, acum: 0, dps: v * .25, de: h }; }
      });
    } });
  },
  "012": ({ h, dx, dy, v, s }) => {
    for (const o of enemigosCerca(h, h.x, h.y, s.r)) {
      const d = dist(h, o) || 1;
      if (((o.x - h.x) * dx + (o.y - h.y) * dy) / d < .6) continue;
      magico(h, o, v); o.tDesarme = dura(o, 3);
      if (!inmune(o)) proceso(.35, { tick: dt => { empujar(o, o.x + dx * 150 * dt, o.y + dy * 150 * dt); } });
    }
    efecto("onda", { x: h.x, y: h.y, dx, dy, r: s.r });
  },
};

// ------------------------------------------------------------ lanzar una habilidad nueva
function lanzarPoder(h, i, p) {
  const esArc = h.cls === "arcanista";
  if (esArc && i < 3) {   // anadir un elemento: gratis y al instante
    if (!vivo(h) || h.stun > 0 || h.tOveja > 0) return false;
    h.orbes = [...h.orbes.slice(1), i]; recalcular(h); h.hab[3] = h.cdh[claveDe(h)] || 0;
    emit({ e: "sfx", n: "badge", para: h.id });
    return true;
  }
  const s = habs(h)[i], n = h.niv[i] - 1;
  if (s.t !== "nuevo" || n < 0 || !vivo(h) || h.stun > 0 || h.portal > 0 || h.tOveja > 0 || h.tCanal > 0 || h.tProvoca > 0 || h.tMirada > 0 || h.hab[i] > 0 || h.mana < s.m[n]) return false;
  const agha = i === 3 && h.agha, magia = (1 + h.poder) * (agha ? 1.35 : 1);
  // los hechizos del arcanista crecen con el nivel de sus elementos
  const fuerza = esArc ? magia * (1 + .07 * h.orbes.reduce((a, o) => a + h.niv[o], 0)) : magia;
  const alcance = (s.r || 0) * lente(h);
  let o = null, x = h.x, y = h.y, dx = h.dir, dy = 0;
  if (s.mira === "blanco") {
    o = p ? cercaDe(h, p, alcance, u => enemigos(h, u)) : blanco(h, alcance);
    if (!o) { avisar("No hay enemigo al alcance", h); return false; }
  } else if (s.mira === "aliado") {
    o = p ? cercaDe(h, p, alcance, u => !enemigos(h, u)) || h : aliadoHerido(h, alcance) || h;
  } else if (s.mira === "area") {
    const rival = p || blanco(h, alcance);
    if (!rival) { avisar("No hay enemigo al alcance", h); return false; }
    ({ x, y } = enRango(h, rival, alcance));
  } else if (s.mira === "linea") {
    const rival = p || blanco(h, alcance) || { x: h.x + h.dir * 40, y: h.y };
    const d = Math.hypot(rival.x - h.x, rival.y - h.y) || 1;
    dx = (rival.x - h.x) / d; dy = (rival.y - h.y) / d; x = rival.x; y = rival.y;
  }
  const mira = o || (s.mira === "yo" ? h : { x });
  if (mira !== h && Math.abs(mira.x - h.x) > 1) h.dir = mira.x >= h.x ? 1 : -1;
  if (!esArc) dx = s.mira === "linea" ? dx : h.dir;
  h.mana -= s.m[n]; h.pend = null; h.tAtq = .36;
  const cd = s.cd[n] * (1 - (h.cdr || 0)) * (agha ? .75 : 1);
  h.hab[i] = cd; if (esArc) h.cdh[s.clave] = cd;
  if (!(esArc && s.clave === "001")) h.tInv = 0;
  for (const r of J.heroes) if (r.team !== h.team && vivo(r) && dist(h, r) < 150 && r.inv.some(z => z && z.id === "bendita")) r.cargas = Math.min(10, r.cargas + 1);
  emit({ e: "hab", id: h.id, cls: h.cls, i, k: s.clave, x: h.x, y: h.y, x2: o ? o.x : x, y2: o ? o.y : y, ob: 0 });
  avisarGuardianes(h);
  if (s.mira === "blanco" && o && enemigos(h, o) && bloquea(o)) return true;
  const c = { h, o, x, y, dx, dy, v: s.v[n] * (typeof s.v[n] === "number" && s.v[n] > 10 ? fuerza : 1), n, s, i };
  // las cifras que no son dano no crecen con el poder
  if (s.fijo || ["Sombra", "Desafio", "Totem de piedra", "Escudo de hielo", "Mirada", "Decrepitud", "Salto fantasma", "Paso fantasma", "Pulso", "Presteza"].includes(s.n)) c.v = s.v[n];
  const f = esArc ? PODERES_ARC[s.clave] : PODERES[h.cls][i];
  if (f) f(c);
  if (h.cls === "rompetierra") replica(h);
  rasgoHechizo(h, s.m[n]);
  trasHechizo(h);
  return true;
}
// el guardian de Pugna castiga a quien lance algo cerca
function avisarGuardianes(h) {
  for (const g_ of J.guardianes || []) if (g_.team !== h.team && g_.t > 0 && Math.hypot(h.x - g_.x, h.y - g_.y) < g_.r) {
    herir(h, g_.v, g_.de, { magia: true }); efecto("descarga", { x: g_.x, y: g_.y - 14, x2: h.x, y2: h.y - 8 });
  }
}

// ------------------------------------------------------------ cada cuadro
function actualizarPoderes(dt) {
  for (const p of J.procesos) {
    p.t -= dt; bandoActual = p.bando;
    if (p.tick && p.tick(dt) === false) { p.fuera = true; continue; }
    if (p.golpe && (p.prox -= dt) <= 0) { p.prox += p.cada; if (p.golpe() === false) { p.fuera = true; continue; } }
    if (p.t <= 0) { p.fuera = true; if (p.fin) p.fin(); }
  }
  J.procesos = J.procesos.filter(p => !p.fuera);
  J.muros = J.muros.filter(m => (m.t -= dt) > 0);
  J.guardianes = J.guardianes.filter(g_ => (g_.t -= dt) > 0);
  for (const u of J.u) if (u.dura !== undefined && u.hp > 0 && (u.dura -= dt) <= 0) u.hp = 0;
  for (const h of J.heroes) {
    if (h.cls === "arcanista") {
      for (const k in h.cdh) h.cdh[k] = Math.max(0, h.cdh[k] - dt);
      h.hab[3] = h.cdh[claveDe(h)] || 0;
      if (vivo(h)) h.hp = Math.min(h.max, h.hp + h.orbes.filter(o => o === 0).length * (1 + h.niv[0]) * dt);
    }
    if (h.cls === "hechicera" && h.niv[2] && vivo(h)) for (const a of J.heroes) if (a.team === h.team && vivo(a)) a.mana = Math.min(a.maxMana, a.mana + CLASES.hechicera.hab[2].v[h.niv[2] - 1] * dt);
  }
}
// provocado o hipnotizado: no decide, solo camina y pega. Devuelve true si mando el
function forzado(u, dt) {
  if (!(u.tProvoca > 0 || u.tMirada > 0)) return false;
  const q = J.heroes.find(h => h.id === u.provoca);
  if (!q || !vivo(q)) { u.tProvoca = u.tMirada = 0; return false; }
  if (u.tMirada > 0) { if (dist(u, q) > 16) caminar(u, q.x - u.x, q.y - u.y, dt); }
  else if (atacable(q)) { if (enAlcance(u, q)) pegar(u, q); else irA(u, q.x, q.y, dt); }
  return true;
}

// ------------------------------------------------------------ pasivas que actuan al pegar, recibir o morir
const nivPas = (u, cls, i) => u.tipo === "heroe" && u.cls === cls && u.niv[i] ? CLASES[cls].hab[i].v[u.niv[i] - 1] : 0;
// dano del golpe normal ya con las pasivas
function golpeConPasivas(u, o, dmg) {
  if (u.tipo !== "heroe") return dmg;
  if (u.tTotem > 0) { dmg *= 1 + u.totem; u.tTotem = 0; efecto("mazazo", { x: o.x, y: o.y }); if (u.cls === "rompetierra") aturdir(o, .3); }
  if (u.tBrio > 0) dmg += u.brio;
  if (estructura(o)) return dmg;
  let p;
  if ((p = nivPas(u, "espadachin", 2)) && Math.random() < p) { dmg *= 2; efecto("critico", { x: o.x, y: o.y, c: "#ffd040" }); }
  if ((p = nivPas(u, "sombra", 3)) && Math.random() < .16) { dmg *= p; efecto("gracia", { x: o.x, y: o.y }); }
  if ((p = nivPas(u, "rey", 2)) && Math.random() < .15) { dmg *= 1 + p; efecto("critico", { x: o.x, y: o.y, c: "#60ff90" }); }
  if ((p = nivPas(u, "tirador", 1)) && Math.random() < .35) { dmg += p; aturdir(o, .2); efecto("critico", { x: o.x, y: o.y, c: "#ff6040" }); }
  return dmg;
}
function alRecibir(o, de) {
  const p = nivPas(o, "verdugo", 2);
  if (p && vivo(o) && !(o.tGiroCd > 0) && Math.random() < .22) {
    o.tGiroCd = .5;
    for (const e of enemigosCerca(o, o.x, o.y, 32)) herir(e, p, o, { magia: true, rebote: true });
    emit({ e: "giro", id: o.id }); emit({ e: "sfx", n: "hit_stab", x: o.x });
  }
}
// devuelve true si el heroe no llega a morir
function reencarnar(o) {
  if (!nivPas(o, "rey", 3) || o.tRenace > 0) return false;
  o.tRenace = nivPas(o, "rey", 3); o.hp = o.max; o.mana = Math.max(o.mana, o.maxMana * .5); o.ven = null; o.stun = 1.5; o.tInvul = 1.8;
  for (const e of enemigosCerca(o, o.x, o.y, 70)) { frenar(e, .6, 3); herir(e, 60, o, { magia: true }); }
  efecto("renacer", { id: o.id, x: o.x, y: o.y }); avisar(o.nombre + " vuelve de la muerte"); emit({ e: "sfx", n: "beacon" });
  return true;
}
function caidaCerca(o) {
  for (const h of J.heroes) {
    if (!vivo(h) || h === o) continue;
    if (h.cls === "liche" && dist(h, o) < 120) h.mana = Math.min(h.maxMana, h.mana + (o.tipo === "heroe" ? 60 : 12));
    if (h.cls === "carnicero" && o.tipo === "heroe" && h.team !== o.team && h.niv[2] && dist(h, o) < 130) { h.carne = (h.carne || 0) + CLASES.carnicero.hab[2].v[h.niv[2] - 1]; recalcular(h); efecto("carne", { id: h.id }); }
  }
}

// ------------------------------------------------------------ bots
function botNuevo(h, i, s, rival, huye, o) {
  if (h.cls === "arcanista") {
    if (i !== 3 || !rival || huye) return;
    const libres = ["222", "111", "011", "012", "122", "000", "022", "002", "112"].filter(k => !(h.cdh[k] > 0));
    const k = libres[Math.floor(Math.random() * libres.length)];
    if (!k) return;
    for (const e of k) lanzarPoder(h, +e);
    const q = habs(h)[3];
    if (q.mira === "yo") lanzar(h, 3); else lanzar(h, 3, q.mira === "aliado" ? { x: h.x, y: h.y } : { x: rival.x, y: rival.y });
    return;
  }
  const d = rival ? dist(h, rival) : 999;
  if (huye) { if (rival && (s.n === "Desafio" || s.n === "Mirada" || s.n === "Totem" || s.n === "Grieta")) lanzar(h, i, { x: rival.x, y: rival.y }); return; }
  if (s.mira === "yo") {
    if (s.n === "Totem") { if (h.hp < h.max * .7) lanzar(h, i); }
    else if (d < (s.br || s.radio || 30)) lanzar(h, i);
  } else if (s.mira === "aliado") { if (rival && h.hp < h.max * .7) lanzar(h, i); }
  else if (rival && d < s.r) {
    if (s.n === "Sentencia") { if (rival.hp < s.v[h.niv[i] - 1]) { h.fijo = rival.id; lanzar(h, i); } }
    else { h.fijo = rival.id; lanzar(h, i, { x: rival.x, y: rival.y }); }
  } else if (o && o.tipo === "creep" && h.mana > h.maxMana * .7 && s.mira === "area") lanzar(h, i, { x: o.x, y: o.y });
}
