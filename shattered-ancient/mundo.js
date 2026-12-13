// Shattered Ancient: lo que tiene el mapa de Dota: runas, lotos, vigias, santuarios de sabiduria, portales gemelos, el Tormento y la mudanza de Goo
"use strict";

const AGUAS = [[800, 800], [1248, 1248]];   // donde salen las runas del rio
const RUNAS = {
  dd:     ["Dano doble", "#ff4040"], prisa: ["Velocidad", "#ff9020"], regen: ["Regeneracion", "#60e060"],
  invis:  ["Invisibilidad", "#b070ff"], arcana: ["Arcana", "#ff60d0"], escudo: ["Escudo", "#ffe060"], agua: ["Agua", "#50c0ff"], botin: ["Botin", "#ffd040"],
};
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

function actualizarMundo(dt) {
  // Goo se muda con el sol: abajo de dia, arriba de noche. Si esta peleando, espera
  J.goo = Object.assign({}, cuevaActual());
  for (const u of J.u) if (u.jefe && u.hp > 0 && !u.odio && !u.golpeSalto && Math.hypot(u.hx - J.goo.x, u.hy - J.goo.y) > 4) {
    chispas(u.x, u.y - 8, "#80ff40", 30, 90); emit({ e: "onda", x: u.x, y: u.y, r: 40, c: "#80ff40" });
    u.x = u.hx = J.goo.x; u.y = u.hy = J.goo.y; u.camp = J.goo; u.vuelve = false;
    for (const c of J.u) if (c !== u && c.spr === "goo" && c.hp > 0) c.hp = 0;
    chispas(u.x, u.y - 8, "#80ff40", 30, 90); avisar("Goo se mudo a la cueva " + (esNoche() ? "de arriba" : "de abajo")); emit({ e: "sfx", n: "puff" });
  }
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
      if (!vivo(h)) continue;
      if (c.k === "portal") {
        if (!(h.puerta > 0) && quieto(h, c, dt, 2)) {
          const otro = J.cosas.find(o => o.k === "portal" && o !== c);
          chispas(h.x, h.y - 8, "#a060ff", 20); h.x = otro.x; h.y = otro.y + 4; h.orden = {}; h.puerta = 60; chispas(h.x, h.y - 8, "#a060ff", 20); emit({ e: "sfx", n: "teleport", x: h.x });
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
      anilloPx(x, y, 13, 6, "#c8c2a0", 2, 0, 0); anilloPx(x, y, 8, 3.5, "#6a6458", 1, 4, J.t);
      if (!c.hay) continue;
      const col = RUNAS[c.v] ? RUNAS[c.v][1] : "#ffffff", cy = y - 11 + flota;
      g.globalAlpha = .3; discoPx(x, cy, 10, 11, col); g.globalAlpha = 1;
      for (let i = -6; i <= 6; i++) { const w = 6 - Math.abs(i); caja(x - w - 1, cy + i, 2 * w + 2, 1, "#14140f"); }
      for (let i = -5; i <= 5; i++) { const w = 5 - Math.abs(i); caja(x - w, cy + i, 2 * w + 1, 1, col); }
      caja(x - 1, cy - 3, 2, 4, "#ffffff");
      for (let i = 0; i < 3; i++) { const a = J.t * 3 + i * 2.1; caja(x + Math.cos(a) * 11, cy + Math.sin(a) * 6, 2, 2, col); }
    } else if (c.k === "loto") {
      discoPx(x, y, 24, 14, "#1c3428"); discoPx(x, y, 21, 12, "#2c7390"); anilloPx(x, y, 24, 14, "#8a9a78", 2);
      for (const [dx, dy] of [[-10, -3], [9, 3], [2, -6], [-4, 5]]) { discoPx(x + dx, y + dy, 5, 2.5, "#3c8a3c"); caja(x + dx - 1, y + dy - 1, 2, 2, "#6ac050"); }
      for (let i = 0; i < c.hay; i++) { const a = i * 1.05, fx0 = x + Math.cos(a) * 12, fy = y + Math.sin(a) * 6 - 3 + Math.sin(t + i) ; for (let p = -2; p <= 2; p++) discoPx(fx0 + p * 1.6, fy - (2 - Math.abs(p)) * 1.6, 1.6, 2.4, "#ff90d0"); caja(fx0 - 1, fy - 1, 2, 2, "#ffe060"); }
    } else if (c.k === "vigia") {
      const col = c.team === 0 ? ALLY : c.team === 1 ? ENEMY : "#8a8c80";
      ovalo(x, y, 9, 4, "rgba(0,0,0,.45)", true);
      caja(x - 4, y - 22, 8, 22, "#14140f"); caja(x - 3, y - 21, 6, 20, "#7a7668"); caja(x - 5, y - 3, 10, 4, "#54504a"); caja(x - 6, y - 26, 12, 6, "#14140f"); caja(x - 5, y - 25, 10, 4, "#9a9584");
      discoPx(x, y - 31 + flota, 4, 4, "#14140f"); discoPx(x, y - 31 + flota, 3, 3, col);
      if (c.team >= 0) { g.globalAlpha = .25; discoPx(x, y - 31 + flota, 9, 9, col); g.globalAlpha = 1; anilloPx(x, y, 16, 8, col, 1, 4, J.t * 2); }
    } else if (c.k === "sabio") {
      anilloPx(x, y, 16, 8, "#c8c2a0", 2); ovalo(x, y, 9, 4, "rgba(0,0,0,.4)", true);
      caja(x - 6, y - 8, 12, 8, "#14140f"); caja(x - 5, y - 7, 10, 6, "#6a6478");
      if (!c.hay) continue;
      const cy = y - 20 + flota;
      caja(x - 7, cy - 4, 14, 9, "#14140f"); caja(x - 6, cy - 3, 5, 7, "#f0e8ff"); caja(x + 1, cy - 3, 5, 7, "#f0e8ff"); caja(x - 1, cy - 3, 2, 7, "#8050c0");
      for (let i = 0; i < 3; i++) caja(x - 5, cy - 1 + i * 2, 3, 1, "#8050c0"), caja(x + 2, cy - 1 + i * 2, 3, 1, "#8050c0");
      g.globalAlpha = .7; for (let i = 0; i < 5; i++) { const p = (J.t * .6 + i / 5) % 1; caja(x - 12 + i * 6, y - p * 30, 2, 2, "#c0a0ff"); } g.globalAlpha = 1;
    } else if (c.k === "portal") {
      ovalo(x, y, 16, 7, "rgba(0,0,0,.45)", true);
      discoPx(x, y - 14, 14, 17, "#2a2036"); discoPx(x, y - 14, 10, 13, "#180830");
      for (let i = 0; i < 3; i++) anilloPx(x, y - 14, 9 - i * 2.6, 12 - i * 3.4, i % 2 ? "#c890ff" : "#7040c0", 1, 3, J.t * (6 + i * 3));
      anilloPx(x, y - 14, 13, 16, "#8a849a", 2); caja(x - 16, y - 2, 8, 4, "#54506a"); caja(x + 8, y - 2, 8, 4, "#54506a");
      for (let i = 0; i < 4; i++) { const a = J.t * 2 + i * 1.57; caja(x + Math.cos(a) * 17, y - 14 + Math.sin(a) * 19, 2, 2, "#d0a0ff"); }
    }
  }
}
function dibujarTormento(u) {
  if (!(u.hp > 0)) return;
  const x = u.x, y = u.y - 22 + Math.sin(J.t * 2) * 3, a = J.t * .9, k = 13;
  ovalo(u.x, u.y, 14, 5, "rgba(0,0,0,.5)", true);
  g.globalAlpha = .25 + .1 * Math.sin(J.t * 5); discoPx(x, y, 22, 22, "#ff40a0"); g.globalAlpha = 1;
  const p = [0, 1, 2, 3].map(i => [x + Math.cos(a + i * 1.571) * k, y + Math.sin(a + i * 1.571) * k * .45]);
  const cara = (i, c) => { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % 4]; g.fillStyle = c; g.beginPath(); g.moveTo(ax, ay - 9); g.lineTo(bx, by - 9); g.lineTo(bx, by + 9); g.lineTo(ax, ay + 9); g.closePath(); g.fill(); g.strokeStyle = "#ffd0f0"; g.lineWidth = 1; g.stroke(); };
  for (let i = 0; i < 4; i++) if ((p[i][1] + p[(i + 1) % 4][1]) / 2 >= y - .5) cara(i, i % 2 ? "#6a1858" : "#a02878");
  g.fillStyle = u.golpe > 0 ? "#ffffff" : "#e060b0"; g.beginPath(); p.forEach(([px, py], i) => g[i ? "lineTo" : "moveTo"](px, py - 9)); g.closePath(); g.fill();
  caja(x - 2, y - 2, 4, 4, "#ffffff");
  for (let i = 0; i < 6; i++) { const b = -J.t * 2 + i * 1.047; caja(x + Math.cos(b) * 24, y + Math.sin(b) * 12, 2, 2, "#ff80d0"); }
  caja(x - 16, y - 24, 32, 4, "#14140f"); caja(x - 15, y - 23, 30 * u.hp / u.max, 2, "#ff60b0");
}
// marcas en el minimapa
function cosasMinimapa(mmx, mmy) {
  if (elegirTp !== null) for (const t of torresDe(yo.team)) anilloPx(mmx(t.x), mmy(t.y), 4 + Math.sin(J.t * 7), 4 + Math.sin(J.t * 7), "#ffffff", 1, 1, 0);
  for (const c of J.cosas || []) {
    const x = mmx(c.x), y = mmy(c.y);
    if (c.k === "vigia") caja(x - 1, y - 2, 2, 4, c.team === 0 ? ALLY : c.team === 1 ? ENEMY : "#8a8c80");
    else if (c.k === "portal") { caja(x - 2, y - 2, 4, 4, "#8a50d0"); caja(x - 1, y - 1, 2, 2, "#180830"); }
    else if (c.k === "loto") caja(x - 1, y - 1, 2, 2, c.hay ? "#ff90d0" : "#60606a");
    else if (c.hay) { caja(x - 2, y - 2, 4, 4, "#0a0b0d"); caja(x - 1, y - 1, 2, 2, c.k === "sabio" ? "#c0a0ff" : RUNAS[c.v] ? RUNAS[c.v][1] : "#fff"); }
  }
}
