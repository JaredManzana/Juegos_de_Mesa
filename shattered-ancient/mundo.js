// Shattered Ancient: lo que tiene el mapa de Dota: runas, lotos, vigias, santuarios de sabiduria, portales gemelos, el Tormento y la mudanza de Goo
"use strict";

const AGUAS = [[850, 890], [1198, 1158]];   // donde salen las runas del rio
const RUNAS = {
  dd:     ["Dano doble", "#ff4040"], prisa: ["Velocidad", "#ff9020"], regen: ["Regeneracion", "#60e060"],
  invis:  ["Invisibilidad", "#b070ff"], arcana: ["Arcana", "#ff60d0"], escudo: ["Escudo", "#ffe060"], agua: ["Agua", "#50c0ff"], botin: ["Botin", "#ffd040"],
};
// cada runa es una gema de items.png
const ICONO_RUNA = { dd: [4, 26], prisa: [11, 26], regen: [5, 26], invis: [9, 26], arcana: [1, 26], escudo: [13, 26], agua: [6, 26], botin: [2, 1] };
const PODERES_RUNA = ["dd", "prisa", "regen", "invis", "arcana", "escudo"];

function nuevasCosas() {
  const l = [], pon = (k, x, y, extra) => l.push(Object.assign({ i: l.length, k, x, y, hay: 0, v: "", team: -1 }, extra));
  for (const [k, sitios] of Object.entries(SITIOS_COSA)) if (k !== "tormento") for (const p of sitios) for (const [x, y] of [p, girar(p)]) pon(k, x, y);
  for (const [x, y] of AGUAS) pon("runa", x, y);
  for (const c of l) if (c.k === "vigia" || c.k === "portal") c.hay = 1;
  return l;
}
const cuevaActual = () => esNoche() ? CUEVA_ARRIBA : CUEVA_ABAJO;
const sitioTormento = () => { const p = SITIOS_COSA.tormento[0], q = esNoche() ? girar(p) : p; return { x: q[0], y: q[1] }; };   // siempre del lado contrario a Goo

// ------------------------------------------------------------ tomar cosas
function tomarRuna(h, v) {
  if (v === "agua") { h.hp = Math.min(h.max, h.hp + 220); h.mana = Math.min(h.maxMana, h.mana + 180); }
  else if (v === "botin") { const oro = 40 + Math.floor(J.t / 60) * 3; for (const a of J.heroes) if (a.team === h.team) pagar(a, oro, a); }
  else if (v === "dd") h.tDoble = 40;
  else if (v === "prisa") { h.prisa = .9; h.tPrisa = 20; }
  else if (v === "regen") { h.tRegen = 30; h.tDanado = 0; }
  else if (v === "invis") h.tInv = 25;
  else if (v === "arcana") h.tArcana = 40;
  else if (v === "escudo") { h.escudo = h.max * .4; h.tEscudo = 40; }
  emit({ e: "cura", id: h.id }); emit({ e: "onda", x: h.x, y: h.y, r: 24, c: RUNAS[v][1] }); emit({ e: "sfx", n: v === "botin" ? "gold" : "mastery", x: h.x });
  emit({ e: "txt", x: h.x, y: h.y - 14, s: RUNAS[v][0] + "!", c: RUNAS[v][1], para: 0 });
}
// quedarse quieto encima un rato (vigias y portales)
function quieto(h, c, dt, seg) {
  if (dist(h, c) > 18 || h.quieto < .15 || h.tDanado > 0) { if (h.usando === c.i) h.usando = -1; return false; }
  if (h.usando !== c.i) { h.usando = c.i; h.usa = 0; emit({ e: "onda", x: c.x, y: c.y, r: 16, c: "#c0f0ff" }); }
  if ((h.usa += dt) < seg) return false;
  h.usando = -1;
  return true;
}

// ------------------------------------------------------------ Goo se muda con el sol: camina a la otra cueva y se traga a quien pille
const VEL_VIAJE = 42, MORDIDA = .035;   // lo que quita por segundo al que lleva dentro
function escupir(h, u) {
  h.tragado = 0;
  const a = Math.random() * 6.283;
  Object.assign(h, aSuelo(u.x + Math.cos(a) * 30, u.y + Math.sin(a) * 22));
  h.stun = 1; h.orden = {}; h.destino = null;
  chispas(h.x, h.y - 8, "#80ff40", 24, 90); emit({ e: "onda", x: h.x, y: h.y, r: 26, c: "#80ff40" }); emit({ e: "sfx", n: "escupir", x: h.x });
  avisar("Goo te escupio", h);
}
function viajeGoo(dt) {
  J.goo = Object.assign({}, cuevaActual());
  const u = J.u.find(u => u.jefe && u.hp > 0);
  // si Goo muere en el camino, suelta lo que llevaba
  for (const h of J.heroes) if (h.tragado && (!u || h.tragado !== u.id)) escupir(h, h);
  if (!u) return;
  const lejos = () => Math.hypot(u.x - J.goo.x, u.y - J.goo.y);
  if (!u.viaje) {
    if (u.odio || u.golpeSalto || Math.hypot(u.hx - J.goo.x, u.hy - J.goo.y) <= 4) return;   // si esta peleando, espera
    u.viaje = 0.01; u.camp = J.goo; u.vuelve = false;
    for (const c of J.u) if (c !== u && c.spr === "goo" && c.hp > 0) c.hp = 0;
    avisar("Goo sale hacia la cueva " + (esNoche() ? "de arriba" : "de abajo") + ": no te cruces");
    emit({ e: "rugido", x: u.x, y: u.y }); emit({ e: "temblor", v: .5 });
  }
  u.viaje += dt; u.odio = null; u.hx = u.x; u.hy = u.y;
  if (u.viaje > 45 || lejos() < 22) {
    u.viaje = 0; u.x = u.hx = J.goo.x; u.y = u.hy = J.goo.y;
    for (const h of J.heroes) if (h.tragado === u.id) escupir(h, u);
    avisar("Goo llego a su otra cueva"); emit({ e: "onda", x: u.x, y: u.y, r: 45, c: "#80ff40" });
    return;
  }
  const v = u.vel; u.vel = VEL_VIAJE; irA(u, J.goo.x, J.goo.y, dt); u.vel = v;
  for (const h of J.heroes) {
    if (!vivo(h)) continue;
    if (!h.tragado && !(h.tInvul > 0) && !(h.tAire > 0) && dist(h, u) < 24) {
      h.tragado = u.id; h.pend = null; h.orden = {}; h.portal = h.tInv = h.tCanal = 0; h.tAtq = 0;
      avisar("Goo se trago a " + h.nombre); emit({ e: "sfx", n: "tragar", x: u.x }); emit({ e: "temblor", v: .4 }); chispas(u.x, u.y - 10, "#80ff40", 18, 70);
    }
    if (h.tragado === u.id) {
      h.x = u.x; h.y = u.y; h.stun = Math.max(h.stun, .2); h.tDanado = 3;
      h.hp = Math.max(1, h.hp - h.max * MORDIDA * dt);                        // lo deja mal, pero no lo mata
    }
  }
  for (const c of J.u) if ((c.tipo === "creep" || c.tipo === "tropa") && c.hp > 0 && dist(c, u) < 18) { c.hp = 0; chispas(c.x, c.y - 6, "#80ff40", 8, 50); }
}

function actualizarMundo(dt) {
  viajeGoo(dt);
  // runas, lotos y santuarios: cuando salen
  if (J.t >= J.relojBotin) { J.relojBotin += 180; for (const c of J.cosas) if (c.k === "botin") { c.hay = 1; c.v = "botin"; } }
  if (J.t >= J.relojRuna) {
    J.relojRuna += 120;
    const rio = J.cosas.filter(c => c.k === "runa");
    for (const c of rio) c.hay = 0;
    if (J.t < 360) for (const c of rio) { c.hay = 1; c.v = "agua"; }
    else { const c = rio[Math.random() * rio.length | 0]; c.hay = 1; c.v = PODERES_RUNA[Math.random() * PODERES_RUNA.length | 0]; avisar("Aparecio una runa en el rio"); }
  }
  if (J.t >= J.relojLoto) { J.relojLoto += 180; for (const c of J.cosas) if (c.k === "loto") c.hay = Math.min(6, c.hay + 1); }
  if (J.t >= J.relojSabio) { J.relojSabio += 420; for (const c of J.cosas) if (c.k === "sabio") c.hay = 1; avisar("Los santuarios de sabiduria estan listos"); }
  // el Tormento
  if (J.t >= J.relojTormento && !J.u.some(u => u.bicho === "tormento" && u.hp > 0)) {
    const p = sitioTormento(); J.relojTormento = 1e9;
    unidad({ tipo: "neutral", bicho: "tormento", spr: "golem", fw: 17, fh: 19, team: 2, x: p.x, y: p.y, hx: p.x, hy: p.y, hp: 3500 + J.t, max: 3500 + J.t, dmg: 0, r: 13, armadura: 6, resmag: .25, vel: 0, onda: 3, camp: { x: p.x, y: p.y } });
    avisar("Aparecio el Tormento en la esquina " + (esNoche() ? "de abajo" : "de arriba"));
  }
  for (const c of J.cosas) {
    if (c.k === "vigia" && c.team >= 0 && (c.t -= dt) <= 0) c.team = -1;
    for (const h of J.heroes) {
      if (!vivo(h) || h.tragado) continue;
      if (c.k === "portal") {
        if (!(h.puerta > 0) && quieto(h, c, dt, 2)) {
          const otro = J.cosas.find(o => o.k === "portal" && o !== c);
          chispas(h.x, h.y - 8, "#a060ff", 20); Object.assign(h, aSuelo(otro.x, otro.y + 4)); h.orden = {}; h.puerta = 60; chispas(h.x, h.y - 8, "#a060ff", 20); emit({ e: "sfx", n: "teleport", x: h.x });
        }
      } else if (c.k === "vigia") {
        if (c.team !== h.team && quieto(h, c, dt, 1.5)) { c.team = h.team; c.t = 240; emit({ e: "onda", x: c.x, y: c.y, r: 60, c: h.team ? "#ff7050" : "#60c0ff" }); emit({ e: "sfx", n: "beacon", x: c.x }); }
      } else if (c.hay && dist(h, c) < 16) {
        if (c.k === "loto") { h.hp = Math.min(h.max, h.hp + 140 * c.hay); h.mana = Math.min(h.maxMana, h.mana + 100 * c.hay); emit({ e: "cura", id: h.id }); emit({ e: "sfx", n: "drink", x: h.x }); emit({ e: "txt", x: h.x, y: h.y - 14, s: "Loto x" + c.hay, c: "#ff90d0", para: 0 }); }
        else if (c.k === "sabio") { for (const a of J.heroes) if (a.team === h.team) darXp(a, 200 + Math.floor(J.t / 60) * 12); avisar(h.nombre + " tomo la sabiduria para su equipo"); emit({ e: "sfx", n: "badge" }); }
        else tomarRuna(h, c.v);
        c.hay = 0;
      }
    }
  }
  // efectos de las runas que duran
  for (const h of J.heroes) {
    if (h.puerta > 0) h.puerta -= dt;
    if (h.tRegen > 0) { if (h.tDanado > 0 || !vivo(h)) h.tRegen = 0; else { h.tRegen -= dt; h.hp = Math.min(h.max, h.hp + h.max * .05 * dt); h.mana = Math.min(h.maxMana, h.mana + h.maxMana * .05 * dt); } }
  }
  for (const u of J.u) if (u.bicho === "tormento" && u.hp > 0 && (u.onda -= dt) <= 0) {
    u.onda = 2.5;
    const cerca = J.heroes.filter(h => vivo(h) && dist(u, h) < 70);
    if (cerca.length) { for (const h of cerca) herir(h, 90 / cerca.length + 40, u, { magia: true }); emit({ e: "onda", x: u.x, y: u.y, r: 70, c: "#ff40a0" }); emit({ e: "sfx", n: "zap", x: u.x }); }
    else u.hp = Math.min(u.max, u.hp + u.max * .1);
  }
}
function caeTormento(o, de) {
  J.relojTormento = J.t + 600;
  chispas(o.x, o.y - 16, "#ff40a0", 40, 110); emit({ e: "temblor", v: .5 }); emit({ e: "sfx", n: "shatter", x: o.x });
  if (!de || de.team > 1) return;
  for (const h of J.heroes) if (h.team === de.team) { h.esquirla = (h.esquirla || 0) + 1; recalcular(h); pagar(h, 350, o); darXp(h, 300); }
  avisar("El equipo " + EQUIPOS[de.team] + " vencio al Tormento: todos mas fuertes");
}

// ------------------------------------------------------------ dibujo
function dibujarCosas(cam, camy) {
  if (elegirTp !== null) for (const t of torresDe(yo.team)) { anilloPx(t.x, t.y, 22 + Math.sin(J.t * 7) * 2, 11, "#80d0ff", 2, 4, J.t * 3); anilloPx(t.x, t.y, 30, 15, "#ffffff", 1, 3, -J.t * 2); }
  for (const c of J.cosas || []) {
    const x = c.x, y = c.y;
    if (x < cam - 50 || x > cam + VW + 50 || y < camy - 50 || y > camy + VH + 60) continue;
    const t = J.t * 3 + c.i, flota = Math.sin(t) * 2;
    if (c.k === "runa" || c.k === "botin") {
      sello(g, IMG.portal, 0, 0, x, y + 8);
      if (!c.hay) continue;
      const col = RUNAS[c.v] ? RUNAS[c.v][1] : "#ffffff", cy = y + 2 + flota;
      g.globalAlpha = .3; discoPx(x, cy - 8, 10, 11, col); g.globalAlpha = 1;
      sello(g, gema(col), 2, 17, x, cy);
      for (let i = 0; i < 3; i++) { const a = J.t * 3 + i * 2.1; caja(x + Math.cos(a) * 11, cy - 8 + Math.sin(a) * 6, 2, 2, col); }
    } else if (c.k === "loto") {
      g.save(); g.beginPath(); g.ellipse(x, y, 21, 12, 0, 0, 7); g.clip();
      g.drawImage(IMG.water, 0, 0, 32, 32, x - 24, y - 16, 32, 32); g.drawImage(IMG.water, 0, 0, 16, 32, x + 8, y - 16, 16, 32); g.restore();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sello(g, IMG.wfeat, 13 + i % 2, 21, x + Math.cos(a) * 23, y + Math.sin(a) * 13 + 8); }
      for (let i = 0; i < c.hay; i++) { const a = i * 1.05; sello(g, IMG.wfeat, 7, 7, x + Math.cos(a) * 12, y + Math.sin(a) * 6 + 6 + Math.sin(t + i)); }
    } else if (c.k === "vigia") {
      const col = c.team === 0 ? ALLY : c.team === 1 ? ENEMY : "#b0b0a8";
      ovalo(x, y, 9, 4, "rgba(0,0,0,.45)", true);
      sello(g, IMG.wfeat, 8, 13, x, y + 2);
      sello(g, gema(col), 2, 17, x, y - 10 + flota);
      if (c.team >= 0) { g.globalAlpha = .25; discoPx(x, y - 16 + flota, 9, 9, col); g.globalAlpha = 1; anilloPx(x, y, 16, 8, col, 1, 4, J.t * 2); }
    } else if (c.k === "sabio") {
      ovalo(x, y, 11, 4, "rgba(0,0,0,.4)", true);
      sello(g, IMG.wfeat, 8, 14, x, y + 2);
      if (!c.hay) continue;
      g.globalAlpha = .28; discoPx(x, y - 18 + flota, 11, 11, "#c0a0ff"); g.globalAlpha = 1;
      sello(g, gema("#a060ff"), 2, 17, x, y - 10 + flota);
      g.globalAlpha = .7; for (let i = 0; i < 5; i++) { const p = (J.t * .6 + i / 5) % 1; caja(x - 12 + i * 6, y - p * 30, 2, 2, "#c0a0ff"); } g.globalAlpha = 1;
    } else if (c.k === "portal") {
      sello(g, IMG.portal, 4 + Math.floor(J.t * 8) % 5, 0, x, y + 8);
      for (const i of [-16, 16]) sello(g, IMG.wfeat, 8, 12, x + i, y + 6);
      for (let i = 0; i < 4; i++) { const a = J.t * 2 + i * 1.57; caja(x + Math.cos(a) * 12, y + Math.sin(a) * 10, 2, 2, "#c0e0ff"); }
    }
  }
}
// el cristal de Pixel Dungeon tenido del color que toque
const gema = col => tinte("wfeat", col + "b0");
function dibujarTormento(u) {
  if (!(u.hp > 0)) return;
  const x = u.x, y = u.y - 22 + Math.sin(J.t * 2) * 3, a = J.t * .9;
  ovalo(u.x, u.y, 14, 5, "rgba(0,0,0,.5)", true);
  g.globalAlpha = .25 + .1 * Math.sin(J.t * 5); discoPx(x, y, 22, 22, "#ff40a0"); g.globalAlpha = 1;
  const hoja = u.golpe > 0 ? tinte("spire", "rgba(255,255,255,.85)") : tinte("spire", "rgba(230,40,160,.6)");
  g.drawImage(hoja, 0, 41, 30, 41, Math.round(x - 15), Math.round(y - 20), 30, 41);   // obelisco flotante, a su tamano
  for (let i = 0; i < 6; i++) sello(g, gema("#ff60c0"), 2, 17, x + Math.cos(a + i * 1.047) * 26, y + Math.sin(a + i * 1.047) * 13 + 8);
  caja(x - 16, y - 24, 32, 4, "#14140f"); caja(x - 15, y - 23, 30 * u.hp / u.max, 2, "#ff60b0");
}
// marcas en el minimapa
function cosasMinimapa(mmx, mmy) {
  for (const a of fx.alertas) {   // donde te estan atacando
    const f = (performance.now() / 600) % 1;
    anilloPx(mmx(a.x), mmy(a.y), 3 + f * 9, 3 + f * 9, "#ff3020", 2);
    caja(mmx(a.x) - 2, mmy(a.y) - 2, 4, 4, Math.floor(performance.now() / 160) % 2 ? "#ffffff" : "#ff3020");
  }
  if (elegirTp !== null) for (const t of torresDe(yo.team)) anilloPx(mmx(t.x), mmy(t.y), 4 + Math.sin(J.t * 7), 4 + Math.sin(J.t * 7), "#ffffff", 1, 1, 0);
  for (const c of J.cosas || []) {
    const x = mmx(c.x), y = mmy(c.y);
    if (c.k === "vigia") caja(x - 1, y - 2, 2, 4, c.team === 0 ? ALLY : c.team === 1 ? ENEMY : "#8a8c80");
    else if (c.k === "portal") { caja(x - 2, y - 2, 4, 4, "#8a50d0"); caja(x - 1, y - 1, 2, 2, "#180830"); }
    else if (c.k === "loto") caja(x - 1, y - 1, 2, 2, c.hay ? "#ff90d0" : "#60606a");
    else if (c.hay) { caja(x - 2, y - 2, 4, 4, "#0a0b0d"); caja(x - 1, y - 1, 2, 2, c.k === "sabio" ? "#c0a0ff" : RUNAS[c.v] ? RUNAS[c.v][1] : "#fff"); }
  }
}
