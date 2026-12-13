// Shattered Ancient: centinelas y 20 objetos mas
"use strict";

// ------------------------------------------------------------ centinelas
const GUARDA_DURA = { obs: 180, cen: 150 }, RADIO_CENTRY = 90;
// algo que esta invisible se ve si el otro equipo tiene un centry cerca o la gema
function revelado(o, team) {
  return J.u.some(g => g.team === team && g.hp > 0 && (g.tipo === "guarda" ? g.clase === "cen" : g.inv && vivo(g) && g.inv.some(x => x && x.id === "gema")) && Math.hypot(g.x - o.x, g.y - o.y) < RADIO_CENTRY);
}
function ponerGuarda(h, clase, x, y) {
  const mias = J.u.filter(u => u.tipo === "guarda" && u.team === h.team && u.hp > 0);
  if (mias.length >= 6) mias[0].hp = 0;   // con seis puestos, se va el mas viejo
  return unidad({ tipo: "guarda", team: h.team, clase, amo: h.id, x, y, hp: 3, max: 3, r: 6, vel: 0, tInv: 1e9, dura: GUARDA_DURA[clase] });
}
function romperGuarda(g, de) {
  g.hp = 0;
  chispas(g.x, g.y - 10, g.clase === "obs" ? "#ffe060" : "#60d0ff", 18);
  emit({ e: "sfx", n: "shatter", x: g.x });
  if (de && de.tipo === "heroe") { pagar(de, 100, g); emit({ e: "moneda", x: g.x, y: g.y }); }
}
function dibujarGuarda(u) {
  if (!(u.hp > 0)) return;
  const x = Math.round(u.x), y = Math.round(u.y), c = u.clase === "obs" ? "#ffe060" : "#60d0ff", mio = yo && u.team === yo.team, flota = Math.round(Math.sin(J.t * 3 + u.id) * 1.5);
  ovalo(x, y - 1, 5, 2, "rgba(0,0,0,.45)", true);
  anilloPx(x, y - 1, 8, 3.5, mio ? "#80ff70" : "#ff5040", 1, 4, J.t);
  caja(x - 2, y - 11, 4, 11, "#14140f"); caja(x - 1, y - 10, 2, 10, u.golpe > 0 ? "#ffffff" : "#8a6a40"); caja(x - 3, y - 2, 6, 2, "#5a4428");
  const oy = y - 15 + flota;
  discoPx(x, oy, 5, 4, "#14140f"); discoPx(x, oy, 4, 3, u.clase === "obs" ? "#fff6c0" : "#d0f4ff"); discoPx(x + Math.sin(J.t * 1.7 + u.id) * 1.5, oy, 2, 2.4, c); caja(x, oy - 1, 1, 1, "#14140f");
  g.globalAlpha = .25 + .15 * Math.sin(J.t * 4 + u.id); anilloPx(x, oy, 7, 6, c, 1); g.globalAlpha = 1;
  for (let i = 0; i < u.hp; i++) caja(x - 5 + i * 4, y - 23 + flota, 3, 2, mio ? "#80ff70" : "#ff5040");
}

// ------------------------------------------------------------ lo que hace cada uno al usarlo
const aliadoEn = (h, p, r) => (p && J.heroes.filter(c => c.team === h.team && vivo(c) && Math.hypot(c.x - p.x, c.y - p.y) < 40 && dist(h, c) < r + 20).sort((a, b) => dist(a, p) - dist(b, p))[0]) || h;
const puntoEn = (h, p, r, dx, dy) => { const d = Math.hypot(dx, dy) || 1, l = p ? Math.min(r, d) : r * .7; return { x: h.x + dx / d * l, y: h.y + dy / d * l }; };
const rivalesEn = (h, p, r) => J.u.filter(o => o.team !== h.team && o.tipo !== "guarda" && !estructura(o) && atacable(o) && Math.hypot(o.x - p.x, o.y - p.y) - o.r < r);
// devuelve false si no se pudo, o el punto donde se ve el efecto
const USOS2 = {
  guarda: (h, a, o, p, dx, dy) => {
    const q = puntoEn(h, p, a.r, dx, dy), donde = transitable(q.x, q.y) ? q : { x: h.x, y: h.y };
    ponerGuarda(h, a.clase, donde.x, donde.y); emit({ e: "sfx", n: "meld", para: h.id });
    return donde;
  },
  alma: h => { if (h.hp <= 140) return false; h.hp -= 120; h.mana = Math.min(h.maxMana, h.mana + 170); return h; },
  fantasma: h => { h.tEtereo = h.tDesarme = 3.5; return h; },
  locura: h => { h.tLocura = 6; return h; },
  urna: (h, a, o) => { o.ven = { t: 6, acum: 0, dps: 40, de: h }; return o; },
  cresta: (h, a, o, p) => { const c = aliadoEn(h, p, a.r); c.tArm = 6; c.armV = 10; c.tPrisa = 4; c.prisa = .3; return c; },
  loto: (h, a, o, p) => { const c = aliadoEn(h, p, a.r); c.stun = c.raiz = c.tFreno = c.tDesarme = c.tMudo = c.tOveja = c.tCorroe = 0; c.ven = null; c.tEspejo = 3.5; return c; },
  velo_d: (h, a, o, p, dx, dy) => { const q = puntoEn(h, p, a.r, dx, dy); for (const e of rivalesEn(h, q, 55)) { e.tVelo = 8; magico(h, e, 60); } return q; },
  red: (h, a, o, p, dx, dy) => { const q = puntoEn(h, p, a.r, dx, dy); for (const e of rivalesEn(h, q, 45)) if (!inmune(e)) { e.raiz = 2.2 * (1 - (e.tenaz || 0)); magico(h, e, 110); } return q; },
  meteoro: (h, a, o, p, dx, dy) => { const q = puntoEn(h, p, a.r, dx, dy); J.zonas.push({ de: h, x: q.x, y: q.y, r: 42, dmg: 200 * (1 + h.poder), aturde: 1.3, t: 1.1, veces: 1, c: "#ff8030" }); return q; },
  huracan: (h, a, o) => { const dx = o.x - h.x || h.dir, dy = o.y - h.y; if (!inmune(o)) moverRecto(o, dx, dy, 10); moverRecto(h, -dx, -dy, 14); h.orden = {}; return o; },
  alabarda: (h, a, o) => { if (!inmune(o)) o.tDesarme = 3.5 * (1 - (o.tenaz || 0)); return o; },
  orquidea: (h, a, o) => { if (!inmune(o)) { o.tMudo = 4 * (1 - (o.tenaz || 0)); o.pend = null; o.tCanal = 0; } return o; },
  eterea: (h, a, o) => { if (!inmune(o)) { o.tEtereo = o.tDesarme = 3; frenar(o, .4, 3); } magico(h, o, 140 * (1 + h.poder)); return o; },
  shiva: h => { area(h, h.x, h.y, 85, 130, { frena: .55, color: "#90e0ff" }); return h; },
  sangre: h => { curar(h, h, 200 + h.max * .15); return h; },
  grebas: (h, a) => { for (const c of J.heroes) if (c.team === h.team && vivo(c) && dist(h, c) < a.radio) { curar(h, c, 240); c.mana = Math.min(c.maxMana, c.mana + 140); c.stun = c.raiz = c.tFreno = c.tMudo = 0; c.ven = null; emit({ e: "cura", id: c.id }); } return h; },
};
// los que van contra un rival
const CONTRA2 = ["urna", "huracan", "alabarda", "orquidea", "eterea"];

// cuando los usa un bot
const rivalCerca = (h, r, a) => r && dist(h, r) < a.r;
Object.assign(BOT_USA, {
  guarda: () => false, alma: h => h.mana < h.maxMana * .4 && h.hp > h.max * .6, fantasma: (h, r) => r && h.hp < h.max * .5, locura: (h, r) => r && dist(h, r) < h.rango + 30,
  urna: rivalCerca, alabarda: rivalCerca, orquidea: rivalCerca, eterea: rivalCerca, huracan: (h, r) => r && dist(h, r) < 30 && h.hp < h.max * .6,
  cresta: (h, r) => r && h.hp < h.max * .5, loto: (h, r) => r && h.hp < h.max * .5, velo_d: rivalCerca, red: rivalCerca, meteoro: rivalCerca,
  nigro: (h, r) => !!r, shiva: (h, r) => r && dist(h, r) < 70, sangre: h => h.hp < h.max * .5, grebas: (h, r) => r && h.hp < h.max * .6,
});
// ------------------------------------------------------------ cada instante
let relojGuardas = 0;
function actualizarObjetos2(dt) {
  for (const u of J.u) if (u.tipo === "guarda" && (u.dura -= dt) <= 0) u.hp = 0;
  for (const h of J.heroes) if (h.auraFrio && vivo(h)) for (const u of J.u) if (u.team !== h.team && !estructura(u) && vivo(u) && dist(h, u) < 80 && !inmune(u)) { u.freno = Math.max(.18, u.tFreno > 0 ? u.freno : 0); u.tFreno = Math.max(u.tFreno, .2); }
  // los bots tambien plantan centinelas de vez en cuando
  if (J.relojGuarda === undefined) J.relojGuarda = 60;
  if ((J.relojGuarda -= dt) > 0) return;
  J.relojGuarda = 50; relojGuardas++;
  for (const team of [0, 1]) {
    const bots = J.heroes.filter(h => h.team === team && h.bot && vivo(h) && !enFuente(h, h.team));
    if (!bots.length || J.u.filter(u => u.tipo === "guarda" && u.team === team && u.hp > 0).length >= 3) continue;
    const h = bots[Math.floor(Math.random() * bots.length)], clase = relojGuardas % 3 === 0 ? "cen" : "obs";
    const cual = clase === "cen" ? "centry" : "centinela";   // salen de las mismas existencias que las tuyas
    if (h.oro < OBJETOS[cual].precio || !quedan(team, cual)) continue;
    h.oro -= OBJETOS[cual].precio; sacar(team, cual);
    ponerGuarda(h, clase, h.x, h.y);
  }
}
