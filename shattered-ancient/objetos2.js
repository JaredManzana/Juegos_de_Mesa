// Shattered Ancient: centinelas y 20 objetos mas
"use strict";

// ------------------------------------------------------------ objetos nuevos (mismas piezas que objetos.js)
const guarda = (t, clase) => ({ uso: true, act: { t: "guarda", clase, cd: 1, mira: "punto", r: 70 } });

Object.assign(OBJETOS, {
  centinela: obj("Centinela", [13, 26], 0, null, guarda("centinela", "obs")),
  centry:    obj("Centry", [7, 26], 90, null, guarda("centry", "cen")),
  gema:      obj("Gema de la verdad", [5, 26], 900, { vida: 100, gema: 1 }),
  tranquilas: rec("Botas serenas", [8, 27], ["botas", "amuleto"], 200, { vel: 28, regenVida: 10, armadura: 2 }),
  alma:      rec("Anillo de alma", [1, 14], ["cinturon", "anillo"], 150, { vida: 150, armadura: 3, regenMana: 3 }, act("alma", 25)),
  fantasma:  rec("Manto fantasma", [7, 11], ["capa", "runa"], 350, { mana: 200, resmag: .2, poder: .1 }, act("fantasma", 24)),
  locura:    rec("Mascara de la locura", [0, 4], ["mascara", "guante"], 200, { robo: .2, dmg: 10 }, act("locura", 24)),
  vanguardia: rec("Vanguardia", [6, 11], ["escudo", "cinturon"], 400, { vida: 420, regenVida: 6, bloqueo: 30 }),
  urna:      rec("Urna de sombras", [14, 15], ["cinturon", "anillo"], 300, { vida: 180, regenMana: 4, armadura: 2 }, apuntado("urna", 14, 100)),
  cresta:    rec("Medallon solar", [13, 3], ["malla", "amuleto"], 450, { armadura: 7, regenVida: 6, mana: 100 }, apuntado("cresta", 18, 110)),
  loto:      rec("Orbe de loto", [6, 16], ["malla", "runa", "anillo"], 600, { armadura: 8, mana: 250, regenMana: 5 }, apuntado("loto", 26, 110)),
  velo:      rec("Velo de discordia", [9, 11], ["capa", "varita"], 450, { poder: .2, resmag: .15, vida: 120 }, apuntado("velo_d", 20, 100)),
  nigro:     rec("Libro nigromante", [6, 15], ["bastonB", "ogro"], 800, { mana: 200, vida: 200, dmg: 10 }, act("nigro", 60)),
  red:       rec("Red atrapadora", [8, 9], ["bastonB", "vara"], 700, { dmg: 22, mana: 200, poder: .15 }, apuntado("red", 22, 110)),
  meteoro:   rec("Martillo meteoro", [9, 5], ["runa", "potenciador"], 700, { vida: 200, mana: 150, regenMana: 5, poder: .1 }, apuntado("meteoro", 24, 120)),
  huracan:   rec("Lanza huracan", [3, 4], ["vara", "cinturon", "talisman"], 300, { dmg: 26, vida: 200, evasion: .1 }, apuntado("huracan", 18, 90)),
  alabarda:  rec("Alabarda", [13, 9], ["sange", "talisman"], 250, { vida: 340, dmg: 18, evasion: .2, tenaz: .2 }, apuntado("alabarda", 24, 90)),
  orquidea:  rec("Orquidea", [5, 16], ["bastonB", "bastonB"], 800, { mana: 300, dmg: 30, poder: .1, regenMana: 6 }, apuntado("orquidea", 22, 100)),
  eterea:    rec("Hoja eterea", [11, 3], ["mistico", "aguila"], 250, { mana: 300, poder: .2, cad: .2, dmg: 15 }, apuntado("eterea", 24, 100)),
  shiva:     rec("Guardia de hielo", [4, 25], ["mistico", "malla"], 700, { armadura: 14, mana: 350, auraFrio: 1 }, act("shiva", 28)),
  sangrienta: rec("Piedra sangrienta", [4, 26], ["potenciador", "mistico"], 700, { vida: 450, mana: 350, robom: .25 }, act("sangre", 30)),
  grebas:    rec("Grebas guardianas", [3, 11], ["arcanas", "sello"], 500, { vel: 16, mana: 250, armadura: 8, vida: 200 }, act("grebas", 40, { radio: 100 })),
});

if (typeof DETALLE !== "undefined") {
  Object.assign(DETALLE, {
    centinela: ["Es gratis. Se planta en el suelo y le da vision a tu equipo durante 3 minutos. El rival no lo ve.", "Siempre: en el rio y la jungla, sobre todo de noche. Desde una meseta ve mas."],
    centry: ["Se planta en el suelo y descubre invisibles y centinelas rivales a su alrededor durante 2 minutos y medio.", "Contra heroes invisibles, o para romper la vision del rival."],
    gema: ["Quien la lleva descubre invisibles y centinelas a su alrededor, sin parar.", "Cuando el rival vive de volverse invisible."],
    tranquilas: ["Botas rapidisimas que curan mucho.", "Para quedarte en la linea sin gastar en pociones."],
    alma: ["Al usarlo cambias 120 de vida por 170 de mana.", "Temprano, para heroes que gastan mucho mana."],
    fantasma: ["Al usarlo te vuelves fantasma: los golpes te atraviesan, pero la magia te pega mas.", "Contra un rival que mata a golpes."],
    locura: ["Al usarla atacas muchisimo mas rapido, pero pierdes armadura y no usas habilidades.", "Para tiradores que solo necesitan pegar."],
    vanguardia: ["Aguanta mas y muchas veces bloquea parte de cada golpe.", "Primer objeto del que va al frente."],
    urna: ["Al usarla pone una maldicion que quita vida durante 6 segundos.", "Barata, para rematar al que escapa."],
    cresta: ["Al usarlo da mucha armadura y velocidad a un aliado (o a ti).", "Para salvar a quien esta recibiendo golpes."],
    loto: ["Al usarlo limpia a un aliado y lo hace inmune al dano de habilidades 3.5 segundos.", "Contra combos de magia."],
    velo: ["Al usarlo, los rivales de esa zona reciben mas dano de habilidades.", "Para equipos con muchos magos."],
    nigro: ["Al usarlo invoca dos esqueletos guerreros por un rato.", "Para empujar torres y farmear."],
    red: ["Al usarla deja enraizados a todos los rivales de una zona.", "Para atrapar a varios a la vez."],
    meteoro: ["Al usarlo cae un meteoro tras un momento: dana y aturde una zona.", "Para abrir peleas o rematar un combo."],
    huracan: ["Al usarla te apartas de un rival y lo apartas de ti.", "Para tiradores a los que se les pegan."],
    alabarda: ["Al usarla desarma a un rival: no puede atacar 3.5 segundos.", "Contra el tirador rival."],
    orquidea: ["Al usarla silencia a un rival: 4 segundos sin habilidades.", "Contra magos y heroes que escapan."],
    eterea: ["Al usarla vuelve etereo a un rival: no puede pegar, va lento y la magia le duele mas.", "Para que tu equipo lo remate con habilidades."],
    shiva: ["Los rivales cercanos caminan mas lento. Al usarla suelta una ola de hielo enorme.", "Objeto grande para el que aguanta."],
    sangrienta: ["Te curas con el dano de tus habilidades. Al usarla recuperas vida de golpe.", "Para magos que pelean de cerca."],
    grebas: ["Al usarlas curan, dan mana y limpian a todo tu equipo cercano.", "El mejor objeto de apoyo."],
  });
  COLUMNAS.basicos[0][2].push("centinela", "centry");
  COLUMNAS.basicos[4][2].push("gema");
  COLUMNAS.extra = [["Apoyo", 3, ["tranquilas", "alma", "urna", "cresta", "loto", "velo", "grebas"]], ["Control", 3, ["red", "meteoro", "alabarda", "orquidea", "eterea", "huracan"]],
    ["Pelea", 3, ["vanguardia", "fantasma", "locura", "nigro", "shiva", "sangrienta"]]];
}
SEGUN_EXTRA();
function SEGUN_EXTRA() { if (typeof SEGUN !== "undefined") SEGUN.push(["Hay invisibles", ["centry", "gema"]], ["No se ve nada", ["centinela"]]); }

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
  nigro: h => { for (const s of [-1, 1]) unidad({ tipo: "tropa", team: h.team, amo: h.id, invocado: true, spr: "skeleton", fw: 12, fh: 15, x: h.x + s * 14, y: h.y + 6, hp: 550, max: 550, dmg: 34, rango: 16, cad: 1, vel: 62, r: 7, orden: null, dura: 35, xp: 30, oro: 40, dir: h.dir }); return h; },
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
// y cuales compran (los heroes nuevos comparten estas mismas listas)
for (const [cls, ids] of [["warrior", ["vanguardia", "shiva"]], ["mage", ["meteoro", "orquidea", "eterea"]], ["rogue", ["orquidea", "locura"]], ["huntress", ["huracan", "alabarda"]], ["duelist", ["alabarda", "gema"]], ["cleric", ["cresta", "grebas", "loto"]]])
  COMPRAS[cls].splice(8, 0, ...ids);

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
    if (clase === "cen") { if (h.oro < 90) continue; h.oro -= 90; }
    ponerGuarda(h, clase, h.x, h.y);
  }
}
