// Shattered Ancient: objetos, recetas, tienda y efectos de los objetos. Licencia GPLv3, ver LEEME.md
"use strict";

// ------------------------------------------------------------ objetos (ic = columna, fila en items.png)
// st = lo que suma; act = objeto con boton propio (mira: "punto" se puede apuntar)
const obj = (n, ic, precio, st, extra) => Object.assign({ n, ic, precio, st }, extra);
// receta: piezas + precio del pergamino
const rec = (n, ic, de, receta, st, extra) => Object.assign({ n, ic, precio: 0, st, de, receta }, extra);
const act = (t, cd, extra) => ({ act: Object.assign({ t, cd, mira: "yo" }, extra) });
const apuntado = (t, cd, r) => act(t, cd, { mira: "punto", r });

const OBJETOS = {
  // ---------------- consumibles
  pocion:   obj("Pocion", [0, 23], 110, null, { uso: true }),
  portal:   obj("Portal", [0, 19], 80, null, { uso: true }),
  claridad: obj("Claridad", [4, 22], 50, null, { uso: true }),
  mango:    obj("Mango", [10, 27], 70, null, { uso: true }),
  hierba:   obj("Hierba curativa", [4, 17], 45, null, { uso: true }),
  // ---------------- piezas
  rama:     obj("Rama de hierro", [6, 13], 60, { dmg: 3, vida: 40, mana: 30 }),
  espada:   obj("Espada", [0, 6], 380, { dmg: 14 }),
  escudo:   obj("Escudo", [3, 7], 380, { vida: 220 }),
  botas:    obj("Botas", [2, 16], 420, { vel: 10 }),
  anillo:   obj("Anillo", [0, 14], 320, { regenMana: 4 }),
  malla:    obj("Malla", [2, 11], 460, { armadura: 5 }),
  runa:     obj("Piedra", [0, 21], 360, { mana: 150 }),
  varita:   obj("Varita", [0, 13], 480, { poder: .2 }),
  guante:   obj("Guante", [2, 6], 450, { cad: .15 }),
  diente:   obj("Diente", [8, 17], 500, { crit: .12 }),
  amuleto:  obj("Amuleto", [6, 17], 420, { regenVida: 5 }),
  daga:     obj("Daga de salto", [9, 9], 1400, { vel: 6 }, apuntado("salto", 14, 95)),
  cinturon: obj("Cinturon de fuerza", [5, 7], 260, { vida: 150 }),
  ogro:     obj("Hacha de ogro", [9, 7], 500, { vida: 180, dmg: 8 }),
  presteza: obj("Cuchilla presteza", [3, 6], 500, { dmg: 8, cad: .12, vel: 3 }),
  bastonB:  obj("Baston brujeria", [5, 13], 500, { mana: 150, poder: .1 }),
  vara:     obj("Vara larga", [5, 6], 420, { dmg: 10, cad: .08 }),
  gelido:   obj("Orbe helado", [9, 17], 300, { frio: .2 }),
  capa:     obj("Capa", [8, 11], 400, { resmag: .2 }),
  sombraA:  obj("Amuleto sombrio", [10, 17], 450, { cad: .1 }),
  mascara:  obj("Mascara morbida", [0, 2], 500, { robo: .12 }),
  // ---------------- piezas raras
  mitril:   obj("Martillo mitril", [14, 9], 800, { dmg: 26 }),
  filo:     obj("Filo demoniaco", [14, 7], 1050, { dmg: 38 }),
  mistico:  obj("Baston mistico", [9, 13], 1300, { mana: 300, poder: .25 }),
  orbe:     obj("Orbe definitivo", [6, 26], 1250, { vida: 220, mana: 180, dmg: 12 }),
  talisman: obj("Talisman evasion", [6, 29], 700, { evasion: .15 }),
  aguila:   obj("Canto del aguila", [13, 6], 1300, { cad: .3, dmg: 14 }),
  reliquia: obj("Reliquia sagrada", [0, 3], 1600, { dmg: 55 }),
  hiper:    obj("Hiperpiedra", [3, 17], 1000, { cad: .35 }),
  potenciador: obj("Potenciador", [12, 26], 600, { vida: 180, mana: 120 }),
  reaver:   obj("Saqueador", [10, 7], 1300, { vida: 420, dmg: 10 }),

  // ---------------- apoyo
  bendita:  obj("Varita magica", [7, 13], 250, { vida: 60 }, act("cargas", 12)),
  lente:    rec("Lente eterea", [7, 15], ["runa", "anillo"], 300, { mana: 220, regenMana: 3 }),
  estandarte: rec("Caliz", [13, 15], ["escudo", "anillo"], 450, { vida: 250, regenMana: 4 }, act("curar", 40, { radio: 85 })),
  arcanas:  rec("Botas arcanas", [0, 16], ["botas", "runa"], 300, { vel: 14, mana: 200 }, act("mana", 35, { radio: 90 })),
  sello:    rec("Sello sagrado", [12, 3], ["malla", "amuleto"], 600, { armadura: 6, regenVida: 6 }, act("sello", 50)),
  veloces:  rec("Botas veloces", [3, 16], ["botas", "anillo"], 260, { vel: 24, regenMana: 7 }),
  impulso:  rec("Baston impulso", [11, 13], ["botas", "runa"], 450, { vel: 14, mana: 150 }, apuntado("empuje", 16, 70)),
  pipa:     rec("Pipa", [1, 15], ["amuleto", "capa", "escudo"], 500, { resmag: .3, regenVida: 12, vida: 200 }, act("pipa", 40, { radio: 90 })),
  capaF:    rec("Capa fulgurante", [2, 15], ["sombraA", "capa"], 350, { resmag: .25, cad: .15 }, act("velo", 18, { radio: 90 })),
  refresco: rec("Orbe revigorizante", [4, 28], ["anillo", "potenciador"], 900, { vida: 250, regenVida: 8, regenMana: 8 }, act("refrescar", 90)),
  dominador: obj("Casco Dominador", [12, 3], 1500, { vida: 180, dmg: 8, armadura: 3 }, apuntado("dominar", 40, 85)),
  midas:    rec("Mano de Midas", [5, 29], ["guante"], 900, { cad: .3 }, act("midas", 70, { r: 70 })),
  // ---------------- magia
  baculo:   rec("Baculo", [2, 13], ["varita", "runa"], 480, { poder: .45, mana: 240 }),
  cetro:    rec("Cetro helado", [3, 13], ["malla", "varita"], 520, { armadura: 7, poder: .2 }, act("escarcha", 22, { radio: 62 })),
  vyse:     rec("Guadana de Vyse", [8, 13], ["mistico", "anillo"], 350, { mana: 350, poder: .3, regenMana: 8 }, apuntado("oveja", 30, 100)),
  eul:      rec("Cetro de Eul", [10, 13], ["bastonB", "anillo"], 500, { mana: 200, regenMana: 8, vel: 9 }, apuntado("tornado", 20, 90)),
  dagon:    rec("Dagon", [12, 13], ["potenciador", "bastonB"], 500, { vida: 180, mana: 150, poder: .15 }, apuntado("dagon", 26, 90)),
  atos:     rec("Vara de Atos", [4, 13], ["bastonB", "escudo"], 200, { vida: 250, mana: 150, poder: .1 }, apuntado("atos", 18, 110)),
  octarino: rec("Nucleo octarino", [9, 29], ["potenciador", "cinturon", "anillo"], 800, { vida: 320, mana: 300, cdr: .22 }),
  aghanim:  rec("Cetro de Aghanim", [1, 13], ["potenciador", "bastonB", "ogro", "presteza"], 150, { vida: 200, mana: 200, dmg: 10, agha: 1 }),
  linken:   rec("Esfera de Linken", [3, 15], ["orbe", "amuleto"], 600, { vida: 200, mana: 200, regenVida: 6, regenMana: 5, linken: 1 }),
  // ---------------- defensa
  coraza:   rec("Coraza", [5, 11], ["malla", "escudo"], 420, { vida: 450, armadura: 10 }),
  corazon:  rec("Gema de vida", [1, 26], ["escudo", "amuleto"], 750, { vida: 600, regenVida: 14 }),
  espinas:  rec("Cota espinada", [4, 11], ["malla", "espada"], 500, { dmg: 20, armadura: 6 }, act("espinas", 24)),
  bkb:      rec("Vara del Rey Negro", [4, 8], ["mitril", "ogro"], 650, { vida: 180, dmg: 24 }, act("bkb", 50)),
  sange:    rec("Sange", [2, 8], ["ogro", "cinturon"], 250, { vida: 320, dmg: 16, tenaz: .25 }),
  asalto:   rec("Coraza de asalto", [10, 11], ["malla", "hiper", "escudo"], 500, { armadura: 12, cad: .35, vida: 150, aura: 1 }),
  skadi:    rec("Ojo de Skadi", [3, 1], ["orbe", "orbe", "gelido"], 100, { vida: 500, mana: 350, dmg: 25, frio: .4 }),
  // ---------------- armas
  espadaR:  rec("Espada runica", [11, 7], ["espada", "runa"], 360, { dmg: 40, mana: 180 }),
  mazo:     rec("Martillo", [1, 8], ["espada", "diente"], 700, { dmg: 44, crit: .25 }),
  frenesi:  rec("Garra veloz", [4, 7], ["guante", "espada"], 520, { dmg: 20, cad: .45 }),
  vampiro:  rec("Colmillo", [0, 9], ["espada", "anillo"], 420, { dmg: 24, robo: .25 }),
  fase:     rec("Botas de fase", [1, 16], ["botas", "espada"], 150, { vel: 16, dmg: 14 }, act("fase", 9)),
  poder:    rec("Botas de poder", [0, 12], ["botas", "guante", "cinturon"], 50, { vel: 16, cad: .28, vida: 180 }),
  yasha:    rec("Yasha", [2, 7], ["presteza", "guante"], 250, { cad: .35, vel: 9, dmg: 12 }),
  sangey:   rec("Sange y Yasha", [0, 8], ["sange", "yasha"], 100, { vida: 340, dmg: 34, cad: .42, vel: 11, tenaz: .3 }),
  crystalys: rec("Crystalys", [8, 6], ["espada", "espada"], 300, { dmg: 30, crit: .2 }),
  dedalo:   rec("Dedalo", [0, 7], ["crystalys", "filo"], 500, { dmg: 80, crit: .3, critX: .4 }),
  maelstrom: rec("Maelstrom", [4, 6], ["mitril", "guante"], 400, { dmg: 26, cad: .2, rayo: .25, rayoD: 60 }),
  mjollnir: rec("Mjollnir", [12, 9], ["maelstrom", "hiper"], 300, { dmg: 30, cad: .65, rayo: .3, rayoD: 95 }),
  furia:    rec("Furia de batalla", [3, 8], ["espada", "espada", "amuleto"], 700, { dmg: 46, regenVida: 7, regenMana: 4, barrido: .45 }),
  aplasta:  rec("Aplastacraneos", [6, 9], ["mitril", "cinturon"], 400, { dmg: 30, vida: 200, rompe: .2 }),
  abisal:   rec("Hoja abisal", [6, 8], ["aplasta", "reaver"], 500, { dmg: 46, vida: 520, rompe: .25 }, apuntado("abismo", 35, 60)),
  desolador: rec("Desoladora", [2, 9], ["mitril", "mitril"], 300, { dmg: 60, corroe: 6 }),
  monkey:   rec("Vara del Rey Mono", [10, 9], ["filo", "vara"], 500, { dmg: 56, cad: .12, certero: .35 }),
  resplandor: rec("Resplandor", [3, 3], ["reliquia", "talisman"], 100, { dmg: 60, evasion: .2, quema: 32 }),
  sombraH:  rec("Hoja sombria", [9, 6], ["mitril", "sombraA"], 500, { dmg: 34, cad: .22 }, act("emboscada", 22)),
  difusora: rec("Hoja difusora", [12, 7], ["presteza", "bastonB"], 450, { dmg: 18, cad: .2, quemaMana: 30 }, apuntado("frenar", 16, 80)),
  mariposa: rec("Mariposa", [5, 9], ["aguila", "talisman", "vara"], 100, { dmg: 34, cad: .55, evasion: .3 }),
  satanico: rec("Satanico", [2, 3], ["reaver", "mitril", "mascara"], 100, { vida: 420, dmg: 40, robo: .2 }, act("satanico", 30)),
};
// ------------------------------------------------------------ comprar y vender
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
  } else {
    // sin punto: a la fuente. Con punto: junto a la torre tuya mas cercana a el
    h.destino = null;
    if (p) {
      const t = torreCerca(h.team, p, 140);
      if (!t) return false;
      h.destino = [30, 44, 58, 20].map(d => haciaCasa(t.x, t.y, h.team, d)).find(q => transitable(q.x, q.y)) || { x: t.x, y: t.y + 14 };
    }
    h.portal = 2.5; h.orden = {}; h.pend = null;
    avisar(p ? "Portal a tu torre" : "Portal a tu fuente", h);
  }
  avisa();
  if (--x.n <= 0) h.inv[i] = null;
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
    morir(t, h); pagar(h, 130, t); darXp(h, 40);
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
  if (!vivo(o)) return;
  if (u.rompe && !(u.tRompe > 0) && !o.jefe && Math.random() < u.rompe) { u.tRompe = 2.5; o.stun = Math.max(o.stun, .8); o.pend = null; chispas(o.x, o.y - 14, "#ffe060", 10); emit({ e: "sfx", n: "hit_crush", x: o.x }); }
  if (u.corroe) { o.corroeV = u.corroe; o.tCorroe = 4; }
  if (u.frio && !inmune(o)) { o.freno = Math.max(u.frio, o.tFreno > 0 ? o.freno : 0); o.tFreno = 1.5; }
  if (u.quemaMana && o.tipo === "heroe" && o.mana > 0) { const q = Math.min(o.mana, u.quemaMana); o.mana -= q; herir(o, q, u); chispas(o.x, o.y - 8, "#8060ff", 5); }
}
// quemaduras y auras que actuan solas
function efectosPasivos(dt) {
  for (const u of J.u) u.auraArm = 0;
  for (const h of J.heroes) {
    if (!vivo(h)) continue;
    if (h.aura) for (const u of J.u) if (!estructura(u) && vivo(u) && dist(h, u) < 90) u.auraArm = u.team === h.team ? 5 : -5;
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

// lo que van comprando los bots, en orden
const COMPRAS = {   // los heroes nuevos copian la de uno parecido (abajo)
  warrior: ["botas", "cinturon", "ogro", "sange", "malla", "escudo", "coraza", "mitril", "ogro", "bkb", "reaver", "mitril", "mascara", "satanico"],
  mage: ["botas", "anillo", "veloces", "runa", "anillo", "lente", "bastonB", "escudo", "atos", "mistico", "anillo", "vyse", "potenciador", "bastonB", "ogro", "presteza", "aghanim"],
  rogue: ["botas", "guante", "cinturon", "poder", "mitril", "mitril", "desolador", "espada", "espada", "crystalys", "filo", "dedalo", "mitril", "sombraA", "sombraH", "aguila", "talisman", "vara", "mariposa"],
  huntress: ["botas", "guante", "cinturon", "poder", "presteza", "guante", "yasha", "mitril", "guante", "maelstrom", "filo", "vara", "monkey", "hiper", "mjollnir", "aguila", "talisman", "vara", "mariposa"],
  duelist: ["botas", "espada", "fase", "mitril", "cinturon", "aplasta", "reaver", "abisal", "reaver", "mitril", "mascara", "satanico", "mitril", "ogro", "bkb", "espada", "espada", "amuleto", "furia"],
  cleric: ["botas", "anillo", "veloces", "escudo", "anillo", "estandarte", "amuleto", "capa", "escudo", "pipa", "sombraA", "capa", "capaF", "mistico", "anillo", "vyse"],
};
for (const [nuevo, como] of Object.entries({ carnicero: "warrior", espadachin: "duelist", sombra: "rogue", rey: "warrior", verdugo: "warrior", hechicera: "cleric", rompetierra: "duelist", tirador: "huntress", liche: "mage", pugna: "mage", arcanista: "mage" })) COMPRAS[nuevo] = COMPRAS[como];
for (const [nuevo, como] of Object.entries(PARECIDO3)) COMPRAS[nuevo] = COMPRAS[como];
