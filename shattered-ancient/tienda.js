// Shattered Ancient: la tienda (guia por momentos, objetos ordenados y ficha detallada). Licencia GPLv3, ver LEEME.md
"use strict";

// ------------------------------------------------------------ que hace cada objeto y cuando conviene
const DETALLE = {
  pocion: ["Al usarla recuperas 260 de vida poco a poco en 5 segundos.", "Llevala al empezar, para no volver a base a cada rato."],
  portal: ["2.5 segundos quietos y vas a una torre tuya. Tocalo dos veces: a tu fuente.", "Siempre uno encima: para curarte o defender."],
  claridad: ["Recuperas 150 de mana en 10 segundos. Se corta si te pegan.", "Al empezar, si gastas mucha habilidad."],
  mango: ["Da 120 de mana al instante, incluso en plena pelea.", "Cuando te falta mana para rematar."],
  hierba: ["Recuperas 120 de vida en 8 segundos. No se corta al recibir golpes.", "La curacion barata de los primeros minutos."],
  rama: ["Un poco de todo por muy poco oro.", "Al empezar, si no sabes que llevar."],
  espada: ["Tus golpes pegan mas fuerte.", "Pieza barata de muchas armas."],
  escudo: ["Aguantas mas golpes.", "Si te matan seguido. Pieza de muchas defensas."],
  botas: ["Caminas mas rapido.", "Casi siempre tu primera compra."],
  anillo: ["Recuperas mana solo, sin volver a base.", "Para heroes que usan muchas habilidades."],
  malla: ["La armadura reduce el dano de todos los golpes.", "Contra rivales que pegan con armas."],
  runa: ["Mas mana para usar habilidades.", "Pieza de la lente, el baculo y las botas arcanas."],
  varita: ["Tus habilidades hacen mas dano y curan mas.", "Para magos y clerigos."],
  guante: ["Das golpes mas seguidos.", "Pieza de armas rapidas."],
  diente: ["A veces un golpe hace el doble de dano.", "Para heroes que pegan mucho."],
  amuleto: ["Recuperas vida todo el tiempo.", "Para quedarte mas rato en la linea."],
  daga: ["Al usarla saltas a otro punto. No funciona si te acaban de pegar.", "Para entrar por sorpresa o escapar."],
  cinturon: ["Mas vida.", "Pieza de Sange y del Aplastacraneos."],
  ogro: ["Vida y un poco de ataque.", "Pieza de Sange y la Vara del Rey Negro."],
  presteza: ["Ataque, velocidad y golpes mas seguidos.", "Pieza de Yasha y la Hoja difusora."],
  bastonB: ["Mana y habilidades mas fuertes.", "Pieza de casi todos los objetos de magia."],
  vara: ["Ataque y golpes mas seguidos.", "Pieza de Mariposa y la Vara del Rey Mono."],
  gelido: ["Tus golpes frenan un poco al rival.", "Para que no se te escapen."],
  capa: ["Recibes menos dano de habilidades.", "Contra equipos con magos."],
  sombraA: ["Golpes un poco mas seguidos.", "Pieza de la Hoja sombria y la Capa fulgurante."],
  mascara: ["Te curas una parte del dano que haces.", "Pieza del Satanico."],
  mitril: ["Mucho ataque de golpe.", "Pieza grande de muchas armas."],
  filo: ["Muchisimo ataque.", "Pieza de las armas finales."],
  mistico: ["Mucho mana y habilidades mucho mas fuertes.", "Pieza de la Guadana de Vyse."],
  orbe: ["Vida, mana y ataque a la vez.", "Pieza de Skadi y Linken."],
  talisman: ["A veces los golpes del rival fallan.", "Contra rivales que pegan con armas."],
  aguila: ["Ataque y golpes bastante mas seguidos.", "Pieza de la Mariposa."],
  reliquia: ["El mayor ataque de una sola pieza.", "Pieza del Resplandor."],
  hiper: ["Golpes mucho mas seguidos.", "Pieza de Mjollnir y la Coraza de asalto."],
  potenciador: ["Vida y mana.", "Pieza del Octarino, Dagon y Aghanim."],
  reaver: ["Muchisima vida.", "Pieza del Satanico y la Hoja abisal."],
  bendita: ["Gana una carga cuando un rival usa una habilidad cerca (hasta 10). Al usarla, cada carga da 15 de vida y mana.", "Barata y util desde temprano contra muchas habilidades."],
  lente: ["Tus habilidades llegan un 25% mas lejos.", "Temprano, para magos: pegas sin acercarte."],
  estandarte: ["Al usarlo cura 240 de vida a todo tu equipo cercano.", "Para apoyar: decide las primeras peleas."],
  arcanas: ["Botas que al usarlas dan 140 de mana a tu equipo cercano.", "Si tu equipo se queda sin mana."],
  sello: ["Al usarlo, 4 segundos sin que te aturdan ni frenen y recibes la mitad de dano.", "Para entrar primero a las peleas."],
  veloces: ["Las botas mas rapidas, con recarga de mana.", "Mejora de botas para heroes de habilidades."],
  impulso: ["Al usarlo te empuja hacia donde apuntes.", "Para alcanzar o escapar."],
  pipa: ["Al usarla tu equipo recibe mucho menos dano magico por 8 segundos.", "Cuando el rival tiene magos fuertes."],
  capaF: ["Al usarla vuelve invisible 4 segundos al aliado mas herido (o a ti) y lo protege de la magia.", "Para salvar companeros."],
  refresco: ["Al usarlo todas tus habilidades y objetos quedan listos otra vez.", "Muy tarde: dos definitivas en la misma pelea."],
  dominador: ["Al usarlo dominas un monstruo o tropa cercana: pelea a tu lado con sus habilidades. Solo una a la vez.", "Para farmear, empujar torres y tener quien aguante golpes."],
  midas: ["Al usarla mata al instante una tropa o monstruo cercano y te da oro y experiencia extra.", "Temprano, si la partida va larga."],
  baculo: ["Tus habilidades pegan y curan un 45% mas.", "Objeto principal de dano para magos."],
  cetro: ["Al usarlo estalla hielo a tu alrededor: dana y frena.", "Si los rivales se te pegan."],
  vyse: ["Convierte a un rival en oveja 2.5 segundos: no puede atacar ni usar nada.", "El mejor control. Usalo sobre su heroe mas peligroso."],
  eul: ["Levanta a un rival en un tornado 1.8 segundos: no actua y nadie lo puede danar.", "Para cortar un portal o quitar a uno de la pelea."],
  dagon: ["Al usarlo un rayo hace 320 de dano magico a un rival.", "Para rematar al que huye."],
  atos: ["Al usarla enraiza a un rival 2 segundos: puede atacar, pero no moverse.", "Para atrapar y que tu equipo lo remate."],
  octarino: ["Todas tus habilidades y objetos se recargan antes.", "Si dependes de usar habilidades seguido."],
  aghanim: ["Mejora tu definitiva: pega 35% mas y se recarga 25% antes.", "Objeto grande para media o final de partida."],
  linken: ["Cada 12 segundos anula sola una habilidad u objeto dirigido a ti.", "Contra controles de un solo objetivo."],
  coraza: ["Mucha vida y armadura.", "Para ser el que aguanta los golpes."],
  corazon: ["Muchisima vida y la recuperas rapido.", "Para aguantar peleas largas."],
  espinas: ["Al usarla, 4 segundos devolviendo dano a quien te pegue.", "Contra un rival que pega muy fuerte."],
  bkb: ["Al usarla, 5 segundos sin que te aturdan, frenen o conviertan, y casi sin dano magico. Te quita lo que ya tengas.", "Cuando no te dejan pelear. Usala al entrar."],
  sange: ["Vida y ataque; los aturdimientos y frenos te duran menos.", "Primer objeto de peleadores."],
  asalto: ["Aura: tu equipo cercano gana armadura y los rivales la pierden.", "Tarde, para empujar torres con el equipo."],
  skadi: ["Tus golpes frenan muchisimo, y da mucha vida y mana.", "Final de partida: nadie se te escapa."],
  espadaR: ["Ataque fuerte y algo de mana.", "Arma sencilla y barata para peleadores."],
  mazo: ["Mucho ataque y golpes criticos.", "Para pegar fuerte temprano."],
  frenesi: ["Golpes mucho mas seguidos.", "Para tiradores."],
  vampiro: ["Te curas con cada golpe.", "Para no volver a base y ganar duelos."],
  fase: ["Botas con ataque. Al usarlas corres 3 segundos.", "Botas de los peleadores cuerpo a cuerpo."],
  poder: ["Botas que dan velocidad, vida y golpes mas seguidos.", "Botas para quien vive de atacar."],
  yasha: ["Velocidad y golpes mas seguidos.", "Primer objeto de heroes agiles."],
  sangey: ["Junta Sange y Yasha: aguante, dano y velocidad.", "Media partida."],
  crystalys: ["Ataque y golpes criticos.", "Camino hacia el Dedalo."],
  dedalo: ["Criticos frecuentes que pegan mas del doble.", "Tarde: para destruir heroes."],
  maelstrom: ["A veces tu golpe suelta un rayo que salta entre varios enemigos.", "Temprano: limpias tropas en segundos."],
  mjollnir: ["El rayo sale mas seguido, mas fuerte, y atacas muy rapido.", "Mejora final del Maelstrom."],
  furia: ["Si peleas cuerpo a cuerpo, cada golpe dana tambien a los que estan al lado.", "Para farmear tropas y monstruos muy rapido."],
  aplasta: ["A veces tu golpe aturde.", "Media partida, para no dejar escapar."],
  abisal: ["Golpes que aturden y, al usarla, aturde seguro a un rival aunque sea inmune.", "Final, contra el que usa la Vara del Rey Negro."],
  desolador: ["Cada golpe le quita armadura: tu y tu equipo le hacen mas dano.", "Para tumbar rivales duros."],
  monkey: ["Nunca fallas (ni contra evasion ni hacia arriba) y a veces haces dano magico extra.", "Cuando el rival esquiva tus golpes."],
  resplandor: ["Quema a todos los enemigos cercanos cada segundo, y esquivas golpes.", "Para limpiar tropas y aguantar."],
  sombraH: ["Al usarla te vuelves invisible 5 segundos y tu primer golpe pega 80 mas.", "Para emboscar o escapar."],
  difusora: ["Tus golpes queman el mana del rival. Al usarla lo frena mucho.", "Contra heroes que dependen del mana."],
  mariposa: ["Atacas rapidisimo y esquivas muchos golpes.", "Final, contra rivales de armas."],
  satanico: ["Te curas al pegar. Al usarlo, 5 segundos curandote todo el dano que haces.", "Final, para ganar peleas largas."],
};

// ------------------------------------------------------------ como se ordenan
const COLUMNAS = {
  basicos: [["Consumibles", 2, ["pocion", "hierba", "claridad", "mango", "portal"]], ["Vida, mana", 2, ["rama", "escudo", "cinturon", "ogro", "amuleto", "anillo", "runa", "varita", "bastonB"]],
    ["Ataque", 2, ["espada", "diente", "presteza", "vara", "guante", "sombraA", "mascara", "gelido"]], ["Defensa", 2, ["botas", "daga", "malla", "capa"]],
    ["Raras", 2, ["dominador", "mitril", "filo", "mistico", "orbe", "talisman", "aguila", "reliquia", "hiper", "potenciador", "reaver"]]],
  mejoras: [["Apoyo", 2, ["veloces", "arcanas", "estandarte", "bendita", "lente", "midas", "sello", "impulso", "pipa", "capaF", "refresco"]],
    ["Magia", 2, ["baculo", "cetro", "atos", "eul", "vyse", "dagon", "octarino", "aghanim", "linken"]],
    ["Aguante", 2, ["sange", "coraza", "corazon", "espinas", "bkb", "asalto", "skadi"]],
    ["Armas", 4, ["fase", "poder", "yasha", "sangey", "espadaR", "mazo", "frenesi", "vampiro", "crystalys", "dedalo", "maelstrom", "mjollnir", "desolador", "monkey", "aplasta", "abisal", "furia", "resplandor", "sombraH", "difusora", "mariposa", "satanico"]]],
};
// guia de cada heroe, por momentos (minuto en que empieza cada uno)
const MOMENTOS = [["Al empezar", 0], ["Primeros minutos", 2], ["Lo principal", 7], ["Para el final", 13]];
const GUIA = {
  warrior: [["botas", "pocion"], ["sange", "espinas"], ["bkb", "satanico"], ["asalto", "abisal"]],
  mage: [["botas", "claridad"], ["veloces", "lente"], ["atos", "vyse"], ["aghanim", "dagon"]],
  rogue: [["botas", "hierba"], ["poder", "desolador"], ["dedalo", "sombraH"], ["mariposa", "abisal"]],
  huntress: [["botas", "hierba"], ["poder", "yasha"], ["maelstrom", "monkey"], ["mjollnir", "mariposa"]],
  duelist: [["botas", "pocion"], ["fase", "aplasta"], ["abisal", "satanico"], ["bkb", "furia"]],
  cleric: [["botas", "claridad"], ["veloces", "estandarte"], ["pipa", "capaF"], ["vyse", "refresco"]],
};
// los heroes nuevos compran como uno parecido
for (const [nuevo, como] of Object.entries({ carnicero: "warrior", espadachin: "duelist", sombra: "rogue", rey: "warrior", verdugo: "warrior", hechicera: "cleric", rompetierra: "duelist", tirador: "huntress", liche: "mage", pugna: "mage", arcanista: "mage" })) GUIA[nuevo] = GUIA[como];
for (const [nuevo, como] of Object.entries(PARECIDO3)) GUIA[nuevo] = GUIA[como];
const SEGUN = [["Te aturden o frenan", ["bkb", "sange"]], ["Te matan con magia", ["capa", "pipa"]], ["Te matan a golpes", ["espinas", "coraza"]], ["El rival se escapa", ["atos", "skadi"]], ["El rival esquiva", ["monkey", "talisman"]]];

// ------------------------------------------------------------ lo que ya tienes y lo que toca
const contiene = (id, pieza) => id === pieza || (OBJETOS[id].de || []).some(c => contiene(c, pieza));
const loTengo = (h, id) => h.inv.some(x => x && contiene(x.id, id));
const momentoActual = () => MOMENTOS.reduce((a, m, i) => J.t >= m[1] * 60 ? i : a, 0);
// el siguiente objeto de la guia que te falta (los consumibles no cuentan)
function sugerido(h) {
  for (const fila of GUIA[h.cls]) for (const id of fila) if (!OBJETOS[id].uso && !loTengo(h, id)) return id;
  return null;
}
// siguiente pieza que toca comprar para tu meta, o para la guia si no elegiste meta
function siguientePieza(h) {
  const meta = h.meta || sugerido(h);
  if (!meta) return null;
  const tengo = h.inv.filter(Boolean).map(x => x.id);
  const falta = id => {
    for (const c of OBJETOS[id].de || []) { const i = tengo.indexOf(c); if (i < 0) return falta(c); tengo.splice(i, 1); }
    return id;
  };
  return falta(meta);
}

// ------------------------------------------------------------ textos
const SUMA = [["dmg", v => "+" + v + " ataque"], ["vida", v => "+" + v + " vida"], ["mana", v => "+" + v + " mana"], ["armadura", v => "+" + v + " armadura"], ["vel", v => "+" + v + " velocidad"],
  ["cad", v => "+" + pc(v) + " vel. de golpe"], ["crit", v => pc(v) + " golpe critico"], ["poder", v => "+" + pc(v) + " habilidades"], ["robo", v => pc(v) + " robo de vida"],
  ["bloqueo", v => "bloquea " + v], ["robom", v => pc(v) + " robo magico"], ["regenVida", v => "+" + v + " vida por seg."], ["regenMana", v => "+" + v + " mana por seg."], ["evasion", v => pc(v) + " de esquivar"], ["resmag", v => "-" + pc(v) + " dano magico"],
  ["cdr", v => "-" + pc(v) + " de espera"], ["tenaz", v => "-" + pc(v) + " aturdir/frenar"]];
const pc = v => Math.round(v * 100) + "%";
const sumas = id => { const s = OBJETOS[id].st || {}; return SUMA.filter(([k]) => s[k]).map(([k, f]) => f(s[k])); };
// parte un texto en renglones que caben en el ancho
function renglones(s, ancho, k = 1) {
  const l = [""];
  for (const p of s.split(" ")) {
    const junto = l[l.length - 1] ? l[l.length - 1] + " " + p : p;
    if (anchoTexto(junto) * k <= ancho || !l[l.length - 1]) l[l.length - 1] = junto; else l.push(p);
  }
  return l;
}

// ------------------------------------------------------------ ventana (la partida sigue corriendo)
const vista = { pestana: "guia", elegido: null, vender: null };
function abrirTienda(pestana) {
  if (tienda && !pestana) { tienda = null; return; }
  tienda = true; chatAbierto = false; vista.vender = null;
  if (pestana) vista.pestana = pestana;
  vista.elegido = siguienteMeta(yo);
}
const siguienteMeta = h => h.meta || sugerido(h) || "botas";
function elegir(id) {
  if (vista.elegido === id && vista.vender === null) pedir("comprar", id);   // tocar dos veces compra
  else { vista.elegido = id; vista.vender = null; }
}
// casilla de un objeto en la lista: apagada si no alcanza, verde si ya lo tienes
function casillaTienda(h, id, x, y, lado) {
  const tengo = loTengo(h, id) && !OBJETOS[id].uso, alcanza = h.oro >= cotizar(h, id).precio;
  const borde = vista.elegido === id && vista.vender === null ? WHITE : tengo ? "#54d64a" : alcanza ? GOLD : "#4a4e46";
  panel(x, y, lado, lado, borde, tengo ? "#14260f" : "#101210");
  g.globalAlpha = alcanza || tengo ? 1 : .55;
  objeto(id, x + lado / 2, y + lado / 2, Math.min(1, (lado - 4) / 16));
  g.globalAlpha = 1;
  zona({ x, y, w: lado, h: lado, accion: () => elegir(id) });
}
function listaGuia(h, x, y) {
  const ahora = momentoActual(), toca = sugerido(h);
  GUIA[h.cls].forEach((fila, i) => {
    const fy = y + i * 26;
    if (i === ahora) caja(x, fy, 248, 25, "rgba(255,214,80,.13)");
    texto(MOMENTOS[i][0], x + 4, fy + 5, i === ahora ? GOLD : WHITE);
    mini(i === ahora ? "ahora vas aqui" : i ? "desde el minuto " + MOMENTOS[i][1] : "lo primero", x + 4, fy + 16, i === ahora ? "#ffe9a0" : GREY, false, .8);
    fila.forEach((id, n) => {
      const bx = x + 100 + n * 74;
      casillaTienda(h, id, bx, fy + 2, 22);
      const falta = cotizar(h, id).precio, ya = loTengo(h, id) && !OBJETOS[id].uso;
      renglones(OBJETOS[id].n, 49, .75).slice(0, 2).forEach((r, k) => mini(r, bx + 25, fy + 2 + k * 7, id === toca ? "#80ff70" : WHITE, false, .75));
      mini(ya ? "lo tienes" : (id === toca ? "sigue: " : "") + falta, bx + 25, fy + 17, ya ? "#80ff70" : h.oro >= falta ? GOLD : "#b09070", false, .75);
    });
  });
  const sy = y + 107;
  texto("Segun como vaya la pelea", x + 4, sy, "#a0d8ff");
  SEGUN.forEach(([n, ids], i) => {
    const fx0 = x + (i % 2) * 126, fy = sy + 10 + (i / 2 | 0) * 20;
    ids.forEach((id, k) => casillaTienda(h, id, fx0 + 3 + k * 20, fy, 19));
    renglones(n, 76, .8).forEach((r, k) => mini(r, fx0 + 48, fy + 3 + k * 8, "#c8c8b8", false, .8));
  });
}
function listaColumnas(h, x, y, cols) {
  const total = cols.reduce((a, c) => a + c[1], 0), paso = Math.floor((248 - (cols.length - 1) * 4) / total);
  let cx = x;
  for (const [nombre, ancho, ids] of cols) {
    const w = ancho * paso;
    caja(cx, y, w, 11, "#2c2f28"); mini(nombre, cx + w / 2, y + 2, GOLD, true, .8);
    ids.forEach((id, i) => casillaTienda(h, id, cx + (i % ancho) * paso, y + 14 + (i / ancho | 0) * paso, paso - 1));
    cx += w + 4;
  }
}
function fichaObjeto(h, x, y, w, alto) {
  const id = vista.elegido, o = OBJETOS[id], [que, cuando] = DETALLE[id], vende = vista.vender !== null ? h.inv[vista.vender] : null;
  panel(x, y, w, alto, "#969c8a", "#101210");
  // titulo en su propia franja
  caja(x + 2, y + 2, w - 4, 26, "#2c2f28"); caja(x + 2, y + 28, w - 4, 1, "#969c8a");
  panel(x + 5, y + 5, 20, 20, GOLD, "#101210"); objeto(id, x + 15, y + 15);
  texto(o.n, x + 30, y + 6, WHITE);
  mini("Cuesta " + precioTotal(id) + (o.de ? "  -  se arma con piezas" : ""), x + 30, y + 17, GOLD, false, .8);
  let cy = y + 32;
  if (o.de) {
    const tengo = h.inv.filter(Boolean).map(i => i.id);
    let cx = x + 6;
    o.de.forEach((c, i) => {
      if (i) { mini("+", cx + 2, cy + 6, GREY, false, 1); cx += 9; }
      const k = tengo.indexOf(c);
      if (k >= 0) tengo.splice(k, 1);
      casillaPieza(c, cx, cy, k >= 0); cx += 21;
    });
    mini("+ " + o.receta + " oro", cx + 3, cy + 6, GOLD, false, .8);
    cy += 24;
  }
  const s = sumas(id);
  s.forEach((t, i) => mini(t, x + 6 + (i % 2) * (w / 2 - 4), cy + (i / 2 | 0) * 9, "#80ff70", false, .85));
  if (s.length) cy += Math.ceil(s.length / 2) * 9 + 3;
  for (const r of renglones(que, w - 12, .85)) { mini(r, x + 6, cy, WHITE, false, .85); cy += 9; }
  if (o.act) { mini("Se toca para usarlo. Espera " + o.act.cd + " s", x + 6, cy, "#90e0ff", false, .8); cy += 9; }
  cy += 3;
  if (cy < y + alto - 44) { caja(x + 6, cy - 2, w - 12, 1, "#4a4e46"); mini("Cuando sacarlo:", x + 6, cy + 1, GOLD, false, .8); cy += 10; }
  for (const r of renglones(cuando, w - 12, .85)) { if (cy > y + alto - 32) break; mini(r, x + 6, cy, "#c8c8b8", false, .85); cy += 9; }
  // botones
  const by = y + alto - 22;
  if (vende) {
    boton("Vender +" + Math.floor(precioTotal(vende.id) * vende.n / 2), x + w / 2, by, w - 12, () => { pedir("vender", vista.vender); vista.vender = null; }, ENEMY, "#5c1e1a", 19);
    return;
  }
  const q = cotizar(h, id).precio, puede = h.oro >= q;
  boton(puede ? "Comprar " + q : "Faltan " + Math.ceil(q - h.oro), x + 49, by, 88, () => pedir("comprar", id), puede ? "#54d64a" : "#80604a", puede ? "#245022" : "#2a2420", 19);
  boton(h.meta === id ? "Es tu meta" : "Fijar meta", x + w - 49, by, 88, () => { h.meta = id; pedir("meta", id); }, h.meta === id ? GOLD : "#969c8a", "rgba(36,38,34,.97)", 19);
}
function casillaPieza(id, x, y, tengo) {
  panel(x, y, 20, 20, tengo ? "#54d64a" : "#969c8a", tengo ? "#14260f" : "#1e201c"); objeto(id, x + 10, y + 10);
  zona({ x, y, w: 20, h: 20, accion: () => { vista.elegido = id; vista.vender = null; } });
}
function ventanaTienda() {
  const h = yo, w = 466, alto = 236, x = Math.round(UIW / 2 - w / 2), y = Math.max(2, Math.round(AL / 2 - alto / 2));
  if (!vista.elegido) vista.elegido = siguienteMeta(h);
  zonas = [];
  panel(x, y, w, alto, "#969c8a", "rgba(30,32,28,.98)");
  zona({ x, y, w, h: alto, accion: () => {} });
  texto("TIENDA", x + 8, y + 7, GOLD, false, 2);
  [["guia", "Guia"], ["basicos", "Piezas"], ["mejoras", "Objetos"], ["extra", "Mas"]].forEach(([id, n], i) =>
    boton(n, x + 86 + i * 50, y + 4, 47, () => { vista.pestana = id; }, vista.pestana === id ? GOLD : "#666a5e", vista.pestana === id ? "#3a3418" : "#101210", 17));
  g.drawImage(IMG.items, 32, 16, 16, 16, x + 368, y + 5, 14, 14); texto(Math.floor(h.oro), x + 385, y + 9, GOLD);
  boton("X", x + w - 15, y + 4, 20, () => { tienda = null; }, ENEMY, "#101210", 17);
  if (vista.pestana === "guia") listaGuia(h, x + 6, y + 26);
  else listaColumnas(h, x + 6, y + 26, COLUMNAS[vista.pestana]);
  // tu mochila
  mini("Tu mochila", x + 8, y + alto - 28, WHITE, false, .8); mini("(toca para vender)", x + 8, y + alto - 18, GREY, false, .8);
  for (let i = 0; i < 6; i++) {
    const it = h.inv[i], bx = x + 88 + i * 25, by = y + alto - 28;
    panel(bx, by, 24, 24, vista.vender === i && it ? ENEMY : "#666a5e", "#101210");
    if (it) { objeto(it.id, bx + 12, by + 12); if (it.n > 1) texto(it.n, bx + 15, by + 14); zona({ x: bx, y: by, w: 24, h: 24, accion: () => { vista.vender = i; vista.elegido = it.id; } }); }
  }
  if (vista.vender !== null && !h.inv[vista.vender]) vista.vender = null;
  fichaObjeto(h, x + 260, y + 25, 200, alto - 29);
}
