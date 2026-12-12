// Coronas de Niebla: rivales controlados por la computadora
"use strict";

const BOT = [ // facil, normal, dificil
  { pensar: 3, ataque: 34, primerAtaque: 600, obreros: 11, torres: 0, expandir: 900 },
  { pensar: 1.6, ataque: 30, primerAtaque: 420, obreros: 13, torres: 1, expandir: 480 },
  { pensar: 1, ataque: 34, primerAtaque: 330, obreros: 16, torres: 2, expandir: 330 },
];

function pasoBots(dt) {
  for (const j of G.jug) {
    if (!j.bot || !j.vivo) continue;
    j.ia = j.ia || { t: j.id * .3, fase: "reunir", obra: 0 };
    if ((j.ia.t -= dt) > 0) continue;
    const c = BOT[j.nivel];
    j.ia.t = c.pensar;
    pensarBot(j, c);
  }
}

function buscaSitio(j, tipo, cerca) {
  const tam = ROLES_E[tipo].tam, cx = cerca.x / TILE | 0, cy = cerca.y / TILE | 0;
  for (let r = 3; r < 16; r++) {
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * 6.283 + r + j.id, tx = Math.round(cx + Math.cos(a) * r - tam / 2), ty = Math.round(cy + Math.sin(a) * r - tam / 2);
      if (!sitioValido(j.id, tipo, tx, ty)) continue;
      // deja un pasillo alrededor
      let libreAlrededor = true;
      for (let x = tx - 1; x <= tx + tam && libreAlrededor; x++) for (let y = ty - 1; y <= ty + tam; y++) if (!libre(x, y)) { libreAlrededor = false; break; }
      if (libreAlrededor) return { tx, ty };
    }
  }
  return null;
}

function pensarBot(j, c) {
  const p = j.id, raza = j.raza, ia = j.ia;
  const unidades = misUnidades(p), edificios = misEdificios(p);
  const sedes = edificios.filter(e => e.tipo === "sede"), sede = sedes[0];
  const tengo = t => edificios.filter(e => e.tipo === t);
  const listos = t => edificios.filter(e => e.tipo === t && e.obra >= 1);
  const obreros = unidades.filter(u => u.rol === "obrero");
  const heroes = unidades.filter(u => u.hero);
  const ejercito = unidades.filter(u => u.rol !== "obrero" && u.rol !== "milicia" && !(raza === "cripta" && u.rol === "melee" && u.ord.t === "recoger"));
  const comida = comidaDe(p);
  if (!sede && j.oro >= ROLES_E.sede.oro && obreros[0]) { const s = buscaSitio(j, "sede", obreros[0]); if (s) construir(obreros[0], "sede", s.tx, s.ty); return; }
  const centro = sede || edificios[0];
  if (!centro) return;
  const directo = raza === "cripta" || raza === "bosque";
  const tier = tierDe(p);

  // --- obreros
  const minas = G.ents.filter(e => e.k === "m" && e.oro > 0 && sedes.some(s => dist(s, e) < 200));
  for (const m of minas) if (directo && !m.pozo && j.oro >= 150 && obreros.length) {
    if (!obreros.some(o => o.ord.t === "construir" && o.ord.tipo === "pozo")) construir(obreros[obreros.length - 1], "pozo", m.tx, m.ty);
  }
  const enOro = obreros.filter(o => o.ord.t === "recoger" && o.ord.res === "oro");
  const libres = obreros.filter(o => o.ord.t === "nada");
  for (const o of libres) {
    const mina = minas.find(m => {
      const id = directo ? m.pozo : m.id;
      return id && obreros.filter(v => v.ord.t === "recoger" && v.ord.id === id).length < 5 && (!directo || ent(m.pozo).obra >= 1);
    });
    if (mina) mandarRecoger(o, directo ? ent(mina.pozo) : mina, -1);
    else if (raza !== "cripta") { const a = arbolCerca(o.x, o.y, 30); if (a >= 0) mandarRecoger(o, null, a); }
  }
  // gules cortando madera
  if (raza === "cripta") {
    const gules = unidades.filter(u => u.tipo === "cripta.melee");
    const cortando = gules.filter(u => u.ord.t === "recoger").length;
    if (cortando < 3) { const g = gules.find(u => u.ord.t === "nada"); if (g) { const a = arbolCerca(g.x, g.y, 30); if (a >= 0) mandarRecoger(g, null, a); } }
    if (gules.length < 3 && listos("cuartel")[0] && listos("cuartel")[0].cola.length === 0) encolar(listos("cuartel")[0], "u", "cripta.melee");
  }
  // que no falten lenadores
  if (raza !== "cripta" && obreros.filter(o => o.ord.res === "mad").length < 4 && enOro.length > 4) { const o = enOro[enOro.length - 1]; const a = arbolCerca(o.x, o.y, 30); if (a >= 0) mandarRecoger(o, null, a); }
  const metaObreros = directo ? (raza === "cripta" ? 5 * Math.max(1, sedes.length) + 2 : c.obreros) : c.obreros + (sedes.length - 1) * 5;
  for (const s of sedes) if (s.obra >= 1 && !s.cola.length && obreros.length < metaObreros && comida.usada < comida.tope) encolar(s, "u", raza + ".obrero");

  // --- construcciones (una a la vez)
  const enObra = edificios.filter(e => e.obra < 1);
  for (const b of enObra) if (!b.sola && !obreros.some(o => o.ord.id === b.id || o.cola.some(q => q.id === b.id))) {
    const o = obreros.find(o => o.ord.t !== "construir" && o.ord.t !== "obra"); if (o) ordenaU(o, { t: "obra", id: b.id });
  }
  const construyendo = obreros.filter(o => o.ord.t === "construir").length + enObra.length;
  const haz = tipo => {
    if (construyendo >= 2 || requisito(p, tipo)) return false;
    const d = ROLES_E[tipo];
    if (j.oro < d.oro || j.mad < d.mad) return false;
    const cand = obreros.filter(o => (o.ord.t === "nada" || o.ord.t === "recoger") && !o.oculto);
    const o = cand.find(o => o.ord.res === "mad") || cand[cand.length - 1];
    const s = buscaSitio(j, tipo, centro);
    return !!(o && s && construir(o, tipo, s.tx, s.ty));
  };
  const faltaComida = comida.tope < G.comidaMax && comida.tope - comida.usada <= 6 && !enObra.some(e => e.tipo === "granja") && !obreros.some(o => o.ord.tipo === "granja");
  if (faltaComida) haz("granja");
  else if (!tengo("altar").length) haz("altar");
  else if (!tengo("cuartel").length) haz("cuartel");
  else if (!tengo("aserradero").length && G.t_ > 100) haz("aserradero");
  else if (j.nivel > 0 && !tengo("tienda").length && G.t_ > 240) haz("tienda");
  else if (tengo("torre").length < c.torres && G.t_ > 300) haz("torre");
  else if (tier >= 2 && !tengo("santuario").length) haz("santuario");
  else if (tier >= 2 && !tengo("taller").length && G.t_ > 420) haz("taller");
  else if (tier >= 3 && !tengo("nido").length) haz("nido");
  else if (tengo("cuartel").length < 2 && j.oro > 500) haz("cuartel");
  else if (raza === "cripta" && comida.tope - comida.usada <= 10 && j.oro > 400) haz("granja");

  // --- expandirse
  if (G.t_ > c.expandir && sedes.length < 2 && j.oro >= ROLES_E.sede.oro && j.mad >= ROLES_E.sede.mad) {
    const m = G.ents.filter(e => e.k === "m" && e.oro > 2000 && !e.pozo && !sedes.some(s => dist(s, e) < 220) && !G.ents.some(b => b.k === "b" && enemigos(b, centro) && dist(b, e) < 220)).sort((a, b) => dist(centro, a) - dist(centro, b))[0];
    const vigilada = m && G.campos.some(k => !k.limpio && Math.hypot(k.x - m.x, k.y - m.y) < 120);
    if (m && !vigilada && obreros.length > 4) { const s = buscaSitio(j, "sede", m); if (s) construir(obreros[obreros.length - 1], "sede", s.tx, s.ty); }
  }

  // --- niveles, mejoras, heroes y tropas
  if (sede && sede.obra >= 1 && !sede.cola.length && tier < 3 && listos("cuartel").length && G.t_ > (tier === 1 ? 230 : 480) / (j.nivel === 2 ? 1.3 : 1)) encolar(sede, "tier");
  const altar = listos("altar")[0];
  if (altar && !altar.cola.length) {
    if (j.caidos.length) { const h = j.caidos[0]; if (j.oro >= 80 + 30 * h.lv && comida.usada + 5 <= comida.tope) encolar(altar, "r", h.id); }
    else {
      const n = heroesDe(p);
      if (n.total < Math.min(tier, j.nivel === 0 ? 1 : 3) && (n.total === 0 || j.oro > 550)) { const op = RAZAS[raza].heroes.filter(h => !n.tengo.has(h)); encolar(altar, "h", op[rnd() * op.length | 0]); }
    }
  }
  const forja = listos("aserradero")[0];
  if (forja && !forja.cola.length && j.oro > 350 && G.t_ > 260) encolar(forja, "mej", rnd() < .55 ? "armas" : "armadura");
  const reserva = sede && sede.obra >= 1 && tier < 3 && G.t_ > (tier === 1 ? 200 : 450) && !sede.cola.some(q => q.clase === "tier") ? 150 : 0;
  for (const b of edificios) {
    if (b.obra < 1 || b.cola.length >= 1 || j.oro < 135 + reserva) continue;
    const roles = ENTRENA[b.tipo];
    if (!roles || b.tipo === "sede") continue;
    let rol = roles[0];
    if (b.tipo === "cuartel") rol = tier >= 3 && rnd() < .3 ? "pesado" : rnd() < .45 ? "distancia" : "melee";
    if (rol === "asedio" && unidades.filter(u => u.rol === "asedio").length >= 3) continue;
    if (rol === "magico" && unidades.filter(u => u.rol === "magico").length >= 4) continue;
    const d = TIPOS[raza + "." + rol];
    if (j.oro >= d.oro && j.mad >= d.mad && comida.usada + d.comida <= comida.tope) encolar(b, "u", raza + "." + rol);
  }

  // --- compras
  const tienda = listos("tienda")[0];
  for (const h of heroes) {
    if (tienda && dist(h, tienda) < 75 && j.oro > 450) { if (!h.inv.some(o => o && o.k === "vida")) comprar(p, tienda, "vida"); else if (!h.inv.some(o => o && o.k === "botas")) comprar(p, tienda, "botas"); }
  }

  // --- guerra
  const fuerza = ejercito.reduce((s, u) => s + u.comida, 0);
  const amenaza = G.lista && G.lista.find(e => e.k === "u" && e.o >= 0 && G.jug[e.o].equipo !== j.equipo && !buff(e, "invis") && edificios.some(b => dist(b, e) < 190));
  if (amenaza) {
    ia.fase = "defender";
    for (const u of ejercito) if (u.ord.t === "nada" || u.ord.t === "mover" || (u.ord.t === "amover" && !u.ord.obj && Math.hypot(u.ord.x - amenaza.x, u.ord.y - amenaza.y) > 120)) ordenaU(u, { t: "amover", x: amenaza.x, y: amenaza.y });
    if (raza === "bastion" && ejercito.length < 3) alarmaMilicia(p, true);
    for (const u of obreros) if (u.rol === "milicia" && u.ord.t === "nada") ordenaU(u, { t: "amover", x: amenaza.x, y: amenaza.y });
    if (raza === "manada" && ejercito.length < 4) for (const g of listos("granja")) { const o = obreros.find(o => o.ord.t === "recoger"); if (o && g.dentro.length < 3 && dist(g, o) < 160) ordenaU(o, { t: "guarecer", id: g.id }); }
    return;
  }
  for (const g of listos("granja")) if (g.dentro.length) salirMadriguera(g);
  // los heridos graves vuelven a casa
  for (const u of heroes) if (u.hp < u.max * .28 && dist(u, centro) > 200) {
    const i = u.inv.findIndex(o => o && o.k === "portal");
    if (i >= 0) usarObjeto(u, i); else ordenaU(u, { t: "mover", x: centro.x, y: centro.y + 60 });
  }
  const sanos = ejercito.filter(u => u.hp > u.max * .4);
  const reunion = { x: centro.x + (G.N * 8 - centro.x) * .14, y: centro.y + (G.N * 8 - centro.y) * .14 };
  const manda = (dest) => {
    for (const u of sanos) {
      if (u.ord.t === "atacar" || (u.ord.t === "amover" && u.ord.obj)) continue;
      if (u.ord.t === "amover" && Math.hypot(u.ord.x - dest.x, u.ord.y - dest.y) < 40) continue;
      if (dist(u, dest) > 40) ordenaU(u, { t: "amover", x: dest.x, y: dest.y });
    }
  };
  const atacar = G.t_ > c.primerAtaque && fuerza >= c.ataque || comida.usada >= Math.min(70, G.comidaMax - 8) || G.t_ > c.primerAtaque * 2.2 && fuerza >= 14;
  if (ia.fase === "atacar" && fuerza < 10) ia.fase = "reunir";
  if (atacar) ia.fase = "atacar";
  if (ia.fase === "atacar") {
    let obj = ia.objetivo && ent(ia.objetivo);
    if (!vivo(obj)) {
      obj = G.ents.filter(e => e.k === "b" && e.o >= 0 && enemigos(e, centro) && e.hp > 0).sort((a, b) => dist(centro, a) - dist(centro, b))[0];
      ia.objetivo = obj && obj.id;
    }
    if (obj) manda(obj);
    return;
  }
  // limpiar monstruos con el heroe mientras se arma el ejercito
  const heroe = heroes[0];
  if (heroe && fuerza >= 9 && heroe.hp > heroe.max * .6 && (j.nivel > 0 || G.t_ > 240)) {
    const maxNivel = fuerza >= 24 && heroe.lv >= 4 ? 3 : fuerza >= 15 ? 2 : 1;
    const campo = G.campos.filter(k => !k.limpio && k.nivel <= maxNivel).sort((a, b) => Math.hypot(a.x - centro.x, a.y - centro.y) - Math.hypot(b.x - centro.x, b.y - centro.y))[0];
    if (campo && Math.hypot(campo.x - centro.x, campo.y - centro.y) < G.N * 9) {
      const presa = campo.ids.map(ent).filter(vivo)[0];
      if (presa) for (const u of sanos) if (u.ord.t !== "atacar" && u.ord.t !== "objeto") {
        if (dist(u, presa) < 130) ordenaU(u, { t: "atacar", id: presa.id });
        else if (!(u.ord.t === "amover" && Math.hypot(u.ord.x - presa.x, u.ord.y - presa.y) < 50)) ordenaU(u, { t: "amover", x: presa.x, y: presa.y });
      }
      return;
    }
  }
  const botin = heroe && G.suelo.find(s => dist(s, heroe) < 160 && heroe.inv.includes(null));
  if (botin) ordenaU(heroe, { t: "objeto", id: botin.id });
  for (const u of ejercito) if (u.ord.t === "nada" && dist(u, reunion) > 90) ordenaU(u, { t: "amover", x: reunion.x, y: reunion.y });
}
