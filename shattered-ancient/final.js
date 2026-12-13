// Shattered Ancient: el final (cae el cristal) y el resumen de la partida
"use strict";

const DURA_FINAL = 7.5;
let ultimoFin = null;   // { t, team: el que pierde, x, y }
function empezarFinal(ganador) {
  const b = J.est && J.est[1 - ganador].base;
  if (!b) { pantalla = "fin"; return; }
  ultimoFin = { t: 0, team: 1 - ganador, x: b.x, y: b.y, estallo: false };
  cerrarCampo(false); pantalla = "final"; fx.libre = null; apunta = null; soltarTodo();
  sonar("falling", .9); sonar("rocks", .8);
}
function saltarFinal() { if (ultimoFin && ultimoFin.t > 2.5) pantalla = "fin"; }
function avanzarFinal(dt) {
  if (pantalla !== "final") return;
  const f = ultimoFin, col = f.team ? "#ff9060" : "#80d0ff";
  f.t += dt;
  if (f.t < 3) {   // el cristal se resquebraja
    fx.temblor = Math.max(fx.temblor, .1 + f.t * .12);
    if (Math.random() < dt * (6 + f.t * 8)) { chispa(f.x + (Math.random() - .5) * 28, f.y - 6 - Math.random() * 34, Math.random() < .5 ? col : "#fff", 7, 70); sonar(Math.random() < .5 ? "hit_crush" : "shatter", .5); }
  } else if (!f.estallo) {
    f.estallo = true; fx.temblor = 1.1; sonar("blast", 1); sonar("lightning", .8);
    chispa(f.x, f.y - 20, col, 90, 170); chispa(f.x, f.y - 20, "#fff", 50, 120); chispa(f.x, f.y - 8, "#9a9c92", 40, 90);
    for (const r of [50, 90, 140]) fx.efectos.push({ tipo: "onda", u: { x: f.x, y: f.y }, r, c: col, t: .5 });
    setTimeout(() => sinte(J.ganador === yo.team ? "victoria" : "derrota", .9), 700);
  } else if (Math.random() < dt * 5 && f.t < 5) { chispa(f.x + (Math.random() - .5) * 60, f.y - Math.random() * 20, "#ff9030", 10, 60); sonar("puff", .4); }
  if (f.t >= DURA_FINAL) pantalla = "fin";
}
// encima del mundo: el cristal que aun resiste, sus grietas y la luz
function finalMundo() {
  if (pantalla !== "final") return;
  const f = ultimoFin, col = f.team ? "#ff9060" : "#80d0ff";
  if (f.t < 3) {
    const t = Math.sin(f.t * 60) * f.t * .8, sube = f.t * 3;
    g.drawImage(IMG.spire, 90, f.team ? 82 : 0, 30, 41, f.x - 15 + t, f.y - 40 - sube, 30, 41);
    g.strokeStyle = "#fff"; g.lineWidth = .8 + f.t * .3;
    for (let i = 0; i < Math.floor(f.t * 3); i++) {
      const a = i * 2.4; g.globalAlpha = .35 + .35 * Math.sin(f.t * 20 + i);
      g.beginPath(); g.moveTo(f.x + t, f.y - 20 - sube); g.lineTo(f.x + Math.cos(a) * (20 + f.t * 12), f.y - 20 - sube + Math.sin(a) * (14 + f.t * 8)); g.stroke();
    }
    g.globalAlpha = 1;
  } else {
    for (let i = 0; i < 14; i++) {   // pedazos que vuelan
      const k = f.t - 3, a = i * .449 + .3, v = 30 + (i * 37) % 50;
      const x = f.x + Math.cos(a) * v * Math.min(k, 1.4), y = Math.min(f.y + (i % 5) * 3, f.y - 24 - Math.sin(a) * v * k + 60 * k * k);
      caja(x, y, 2 + i % 3, 3 + i % 4, i % 2 ? col : "#e8f4ff");
    }
    const luz = Math.max(0, 1 - (f.t - 3) / 1.2);
    if (luz > 0) { g.globalAlpha = luz; ovalo(f.x, f.y - 20, 30 + (f.t - 3) * 220, 20 + (f.t - 3) * 150, "#fff", true); g.globalAlpha = 1; }
  }
}
// en la pantalla: franjas, letreros y los campeones
function finalPantalla() {
  const f = ultimoFin, cx = UIW / 2, barra = Math.min(1, f.t * 2) * 34, gane = J.ganador === yo.team;
  caja(0, 0, UIW, barra, "#000"); caja(0, AL - barra, UIW, barra, "#000");
  zona({ x: 0, y: 0, w: UIW, h: AL, accion: saltarFinal });
  if (f.t < 3) texto("El cristal " + EQUIPOS[f.team] + " se rompe...", cx, barra + 8, f.team ? "#ff9060" : "#80d0ff", true);
  if (f.t > 3.6) {
    const k = 3 + Math.max(0, 4.1 - f.t) * 12;
    caja(0, barra, UIW, 30 + k * 6, "rgba(0,0,0,.35)");
    texto(gane ? "VICTORIA" : "DERROTA", cx, 44 - k * 2, gane ? GOLD : ENEMY, true, k);
    mini("El equipo " + EQUIPOS[J.ganador] + " gana la batalla", cx, 62, WHITE, true, .9);
  }
  if (f.t > 4.3) {
    const l = J.heroes.filter(h => h.team === J.ganador);
    l.forEach((h, i) => {
      const s = Math.min(1, Math.max(0, (f.t - 4.3 - i * .15) * 3)), x = cx + (i - (l.length - 1) / 2) * 50, y = AL - barra - 14 + (1 - s) * 60;
      ovalo(x, y, 18, 6, "rgba(255,214,80,.35)", true);
      figuraHeroe(h.cls, CUERPO(h.cls).anim.quieto[1][0], x, y - Math.abs(Math.sin(f.t * 4 + i)) * 4, { k: 3, borde: GOLD });
      mini(h.nombre.slice(0, 9), x, y + 4, h === yo ? GOLD : WHITE, true, .75);
    });
  }
  if (f.t > 2.5) mini("toca para continuar", cx, AL - 9, GREY, true, .7);
}

// ------------------------------------------------------------ resumen
const nota = h => h.kills * 3 - h.muertes * 1.5 + h.dh / 450 + h.last / 15 + h.dest / 700 + h.cur / 500;
const miles = n => n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(Math.round(n || 0));
function resumen() {
  const cx = UIW / 2, gane = J.ganador === yo.team;
  texto(gane ? "VICTORIA" : "DERROTA", cx, 3, gane ? GOLD : ENEMY, true, 3);
  const mejor = [...J.heroes].sort((a, b) => nota(b) - nota(a))[0];
  panel(cx - 100, 28, 200, 22, GOLD);
  sprite(mejor.cls, mejor.team, cx - 88, 46, 1.2);
  texto("Jugador destacado: " + mejor.nombre, cx + 8, 35, GOLD, true);
  const filas = [0, 1].map(t => J.heroes.filter(h => h.team === t));
  const paso = 13.5, x0 = cx - 224, y0 = 53;
  panel(x0, y0, 448, 16 + J.heroes.length * paso + 20);
  const cols = [["b/m", 138], ["dano", 172], ["torres", 206], ["cura", 238], ["tropas", 270], ["oro", 304]];
  for (const [n, x] of cols) mini(n, x0 + x, y0 + 4, GREY, true, .75);
  mini("objetos", x0 + 326, y0 + 4, GREY, false, .75);
  let y = y0 + 12;
  for (const t of [0, 1]) {
    mini("Equipo " + EQUIPOS[t] + (t === J.ganador ? " - ganador" : ""), x0 + 8, y + 1, t ? ENEMY : ALLY, false, .8);
    y += 9;
    for (const h of filas[t]) {
      if (h === yo) caja(x0 + 3, y, 442, paso - 1, "rgba(255,214,80,.14)");
      sprite(h.cls, h.team, x0 + 13, y + paso - 1.5, .85);
      mini(h.nombre.slice(0, 11) + " " + h.lv, x0 + 23, y + 3, h === yo ? GOLD : h === mejor ? "#80ff70" : WHITE, false);
      [h.kills + "/" + h.muertes, miles(h.dh), miles(h.dest), miles(h.cur), h.last, miles(h.ganado)].forEach((v, i) => mini(String(v), x0 + cols[i][1], y + 3, WHITE, true));
      casillas(h, x0 + 326, y + .5, 12);
      y += paso;
    }
  }
}
