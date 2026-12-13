// Shattered Ancient: la pasiva propia de cada heroe. Licencia GPLv3, ver LEEME.md
"use strict";
for (const [cls, pas] of Object.entries({
  espadachin: ["Forma de espada", "Mientras no le peguen gana velocidad y golpea mas rapido"],
  sombra: ["Difuminado", "Lejos de los heroes rivales se vuelve invisible"],
  rey: ["Espiritu vampirico", "Roba vida con sus golpes"],
  verdugo: ["Ejercito de uno", "Tiene mas armadura; sin aliados cerca, la convierte en ataque"],
  hechicera: ["Guardia glacial", "Parte del mana que gasta se vuelve escudo"],
  tirador: ["Mira certera", "Cuanto mas lejos esta su blanco, mas dano hace"],
  pugna: ["Sabio del olvido", "Cada torre que cae le da mas poder"],
  piromante: ["Quemadura lenta", "Sus habilidades dejan ardiendo"],
  hechicero: ["Ida y vuelta", "Al revivir lanza con mas poder durante un minuto"],
  tronador: ["Campo estatico", "Sus habilidades quitan ademas parte de la vida que queda"],
  reina: ["Sucubo", "Se cura con el dano de sus habilidades"],
  lunar: ["Carcaj celestial", "Cada 12 segundos su golpe lleva magia extra"],
  ventolera: ["Viento de cola", "Cada habilidad la hace correr mas"],
  antimago: ["Perseguidor", "Resiste magia y frena al rival con poco mana"],
  cronomante: ["Campo distorsionado", "Los disparos contra el fallan mas"],
  caballero: ["Ira divina", "Cuanta mas vida le den sus objetos, mas pega"],
  marea: ["Pesca del leviatan", "Duro de aturdir; cada heroe que cae a su lado lo agranda"],
  osa: ["Zarpazo", "Pega mas cuanta mas vida tiene"],
  erizo: ["Puas", "Hace mas dano a quien le da la espalda"],
  vudu: ["Gris-gris", "Su amuleto le da oro poco a poco"],
  serpientes: ["Juego de aves", "Una vez cada tanto no muere: escapa convertido en gallina"],
  segador: ["Sadismo", "Cada baja le hace curarse mas rapido"],
  vibora: ["Depredador", "Pega mas a quien ya esta herido"],
  sangriento: ["Sed de sangre", "Cada baja cercana lo cura"],
  vacio: ["Horizonte", "Los rivales cercanos caminan mas lento"],
  comandante: ["Veterana", "Cada duelo ganado le da dano; lanzar le da armadura"],
  automata: ["Poder blindado", "Cuanta mas armadura, mas dano hace"],
})) if (CLASES[cls]) CLASES[cls].pas = pas;

// lo que cambia las estadisticas (se llama al final de recalcular; s = lo que suman sus objetos)
function rasgoEstad(h, s) {
  if (h.cls === "rey") h.robo += .12;
  if (h.cls === "espadachin") { const n = h.forma || 0; h.as += n * .025; h.vel += n; }
  if (h.cls === "reina") h.robom += .12;
  if (h.cls === "caballero") h.dmg += (s.vida || 0) / 40;
  if (h.cls === "marea" && h.pesca) { h.max += h.pesca * 40; h.hp = Math.min(h.max, h.hp); h.dmg += h.pesca * 3; }
  if (h.cls === "pugna" && J) h.poder += .04 * (J.caidas || 0);
  if (h.cls === "hechicero" && h.tRevivio > J.t) h.poder += .15;
}
// antes de que el golpe normal haga dano
function rasgoGolpe(u, o, dmg) {
  if (u.tipo !== "heroe" || estructura(o)) return dmg;
  const c = u.cls;
  if (c === "tirador") dmg *= 1 + Math.min(.15, Math.max(0, dist(u, o) - 30) / 400);
  else if (c === "osa") dmg += u.hp * .02;
  else if (c === "erizo" && o.tipo === "heroe" && o.dir === u.dir) dmg *= 1.2;
  else if (c === "vibora") dmg *= 1 + .2 * (1 - o.hp / o.max);
  else if (c === "automata") dmg *= 1 + Math.max(0, u.armadura) * .006;
  else if (c === "verdugo" && !J.heroes.some(a => a !== u && a.team === u.team && vivo(a) && dist(u, a) < 150)) dmg += u.armadura * 1.5;
  else if (c === "lunar" && !(u.tCarcaj > J.t)) { u.tCarcaj = J.t + 12; herir(o, 40 + u.lv * 4, u, { magia: true }); chispas(o.x, o.y - 8, "#c0e0ff", 8); }
  else if (c === "antimago" && o.maxMana && o.mana < o.maxMana * .6 && !inmune(o)) { frenar(o, .35 * (1 - o.mana / (o.maxMana * .6)), 1); }
  return dmg;
}
const rasgoFalla = (u, o) => o.cls === "cronomante" && u.rango > 30 && Math.random() < .2;
// dano de habilidades
function rasgoMagia(de, o, dmg) {
  if (!de || de.tipo !== "heroe" || estructura(o) || dmg < 40 || !vivo(o)) return;
  if (de.cls === "piromante") o.ven = { t: 4, acum: 0, dps: dmg * .08, de };
  else if (de.cls === "tronador") herir(o, o.hp * .04, de, { magia: true, rebote: true });
}
function rasgoHechizo(h, coste) {
  if (h.cls === "hechicera") { h.escudo = Math.max(h.escudo || 0, 0) + coste * .6; h.tEscudo = 6; }
  else if (h.cls === "ventolera") { h.prisa = Math.max(.35, h.tPrisa > 0 ? h.prisa : 0); h.tPrisa = Math.max(3, h.tPrisa || 0); }
  else if (h.cls === "comandante") for (const a of J.heroes) if (a.team === h.team && vivo(a) && dist(h, a) < 120) { a.tArm = Math.max(a.tArm || 0, 6); a.armV = Math.max(a.tArm > 0 ? a.armV || 0 : 0, a === h ? 4 : 2); }
}
// cuando cae alguien
function rasgoMuerte(o, de) {
  for (const h of J.heroes) {
    if (h === o || h.team === o.team || !vivo(h)) continue;
    const suyo = de === h, cerca = dist(h, o) < 110;
    if (!suyo && !cerca) continue;
    if (h.cls === "segador") { h.sad = Math.min(8, (h.tSad > J.t ? h.sad : 0) + (o.tipo === "heroe" ? 4 : 1)); h.tSad = J.t + 8; }
    else if (h.cls === "sangriento") curar(h, h, (20 + o.max * .06) * (suyo ? 1 : .5));
    else if (h.cls === "marea" && o.tipo === "heroe") { h.pesca = (h.pesca || 0) + 1; recalcular(h); }
  }
}
// gallina: una segunda oportunidad cada dos minutos
function rasgoSalva(o) {
  if (o.cls !== "serpientes" || o.tGallina > J.t) return false;
  o.tGallina = J.t + 120; o.hp = 1; o.tInvul = 2; o.ven = null; o.stun = o.raiz = o.tFreno = 0; o.prisa = .6; o.tPrisa = 3;
  avisar(o.nombre + " escapa convertido en gallina"); chispas(o.x, o.y - 8, "#fff0c0", 24); emit({ e: "sfx", n: "puff", x: o.x });
  return true;
}
function actualizarRasgos(dt) {
  for (const h of J.heroes) {
    if (!vivo(h)) continue;
    if (h.cls === "espadachin") {
      if (h.tDanado > 0) { if (h.forma) { h.forma = 0; recalcular(h); } h.tForma = 0; }
      else if ((h.tForma = (h.tForma || 0) + dt) >= 2 && (h.forma || 0) < 6) { h.tForma = 0; h.forma = (h.forma || 0) + 1; recalcular(h); }
    } else if (h.cls === "sombra") {
      const solo = !(h.tAtq > 0) && !(h.tDanado > 0) && !J.heroes.some(o => o.team !== h.team && vivo(o) && dist(h, o) < 130);
      h.tSolo = solo ? (h.tSolo || 0) + dt : 0;
      if (h.tSolo > 3) h.tInv = Math.max(h.tInv, .3);
    } else if (h.cls === "segador" && h.tSad > J.t) h.hp = Math.min(h.max, h.hp + h.sad * 3 * dt);
    else if (h.cls === "vudu") { h.oro += .35 * dt; h.ganado += .35 * dt; }
    else if (h.cls === "vacio") for (const o of J.heroes) if (o.team !== h.team && vivo(o) && !inmune(o) && dist(h, o) < 80) { o.freno = Math.max(.12, o.tFreno > 0 ? o.freno : 0); o.tFreno = Math.max(o.tFreno, .2); }
  }
}
