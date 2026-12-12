// Shattered Ancient: senales para el equipo, fuente y boton de cancelar portal
"use strict";

let senalSel = null, avisos = [], abierto = false;   // senalSel: senal elegida, esperando donde ponerla
function limpiarSenales() { senalSel = null; avisos = []; abierto = false; }
function icono(t, x, y, k = 1) {
  if (t === 0) g.drawImage(IMG.items, 0, 96, 16, 16, x - 8 * k, y - 8 * k, 16 * k, 16 * k);
  else if (t === 1) { caja(x - 1.5 * k, y - 6 * k, 3 * k, 8 * k, SENALES[1][1]); caja(x - 1.5 * k, y + 4 * k, 3 * k, 3 * k, SENALES[1][1]); }
  else { caja(x - 4 * k, y - 7 * k, 2 * k, 14 * k, "#dee0d4"); g.fillStyle = SENALES[2][1]; g.beginPath(); g.moveTo(x - 2 * k, y - 7 * k); g.lineTo(x + 7 * k, y - 3.5 * k); g.lineTo(x - 2 * k, y); g.fill(); }
}
function mandarSenal(t, p) { pedir("senal", [t, Math.round(p.x), Math.round(p.y)]); senalSel = null; abierto = false; }
// boton a la izquierda: elegir y luego tocar el mapa (o el mismo dos veces = aqui)
function botonSenales() {
  const b = lugar("senal");
  circulo(b.x, b.y, b.r - 1, senalSel !== null ? SENALES[senalSel][1] : "#969c8a");
  if (senalSel !== null) icono(senalSel, b.x, b.y, .9);
  else { ovalo(b.x, b.y, 6, 6, "#dee0d4"); ovalo(b.x, b.y, 2, 2, "#dee0d4", true); }
  zona({ x: b.x, y: b.y, r: b.r, mueve: "senal", accion: () => { if (senalSel !== null) senalSel = null; else abierto = !abierto; } });
  if (abierto) SENALES.forEach(([n, c], t) => {
    const x = b.x + 32 + t * 34, y = b.y + 16;
    circulo(x, y, 14, c); icono(t, x, y - 2, .8); mini(n, x, y + 15, c, true, .7);
    zona({ x, y, r: 15, accion: () => { senalSel = t; abierto = false; } });
  });
  if (senalSel !== null) {
    mini("Toca el mapa: " + SENALES[senalSel][0], UIW / 2, AL - 80, SENALES[senalSel][1], true, .9);
    boton("Aqui", b.x + 34, b.y - 8, 34, () => mandarSenal(senalSel, yo), SENALES[senalSel][1], "rgba(36,38,34,.97)", 16);
  }
}
function recibirSenal(e) {
  if (e.team !== yo.team) return;
  avisos.push({ tipo: e.t, x: e.x, y: e.y, t: 5 });
  if (avisos.length > 6) avisos.shift();
  fx.aviso = e.n + ": " + SENALES[e.t][0]; fx.tAviso = 2.5;
  sonar(["challenge", "health_warn", "beacon"][e.t], .4);
}
function avanzarSenales(dt) { for (const a of avisos) a.t -= dt; avisos = avisos.filter(a => a.t > 0); }
function senalesMundo() {
  for (const a of avisos) {
    const c = SENALES[a.tipo][1], f = (5 - a.t) % .9 / .9;
    g.globalAlpha = 1 - f; ovalo(a.x, a.y, 6 + f * 18, 3 + f * 9, c, false, 1.5);
    g.globalAlpha = Math.min(1, a.t); ovalo(a.x, a.y, 5, 2.5, c, true);
    icono(a.tipo, a.x, a.y - 20 + Math.sin((5 - a.t) * 6) * 2, .9);
    g.globalAlpha = 1;
  }
}
function senalesMinimapa() {
  for (const a of avisos) {
    const x = mmx(a.x), y = mmy(a.y), c = SENALES[a.tipo][1], f = (5 - a.t) % .8 / .8;
    g.globalAlpha = 1 - f; ovalo(x, y, 3 + f * 9, 3 + f * 9, c, false, 1.5); g.globalAlpha = 1;
    ovalo(x, y, 3, 3, "#000", true); ovalo(x, y, 2.2, 2.2, c, true);
  }
}
// si la senal queda fuera de la pantalla, una flecha chica en el borde
function senalesBorde() {
  for (const a of avisos) {
    const sx = (a.x - fx.camX) * kw / ku;
    if (sx > 0 && sx < UIW) continue;
    const x = sx < 0 ? 16 : UIW - 16, y = AL / 2 - 14, c = SENALES[a.tipo][1], d = sx < 0 ? -1 : 1;
    circulo(x, y, 9, c); icono(a.tipo, x, y, .6);
    g.fillStyle = c; g.beginPath(); g.moveTo(x + d * 14, y); g.lineTo(x + d * 10, y - 4); g.lineTo(x + d * 10, y + 4); g.fill();
  }
}

// ------------------------------------------------------------ canalizando: solo se puede cancelar
function canalizando() {
  if (!(yo.portal > 0) || !vivo(yo)) return;
  const cx = UIW / 2, y = AL - 84;
  caja(cx - 61, y - 9, 122, 6, "#000"); caja(cx - 60, y - 8, 120 * Math.max(0, 1 - yo.portal / 2.5), 4, "#80d0ff");
  boton("Cancelar", cx, y, 90, () => pedir("cancelar"), "#ff5040", "#5c1e1a", 24);
}

// ------------------------------------------------------------ la fuente de cada base: estanque de piedra con estatua y hierbas curativas
function dibujarFuentes() {
  for (const team of [0, 1]) {
    const f = fuente(team), col = team ? "#ffb080" : "#90e0ff", x = f.x - 26, y = f.y - 20;
    ovalo(f.x, f.y + 3, 38, 29, team ? "rgba(255,140,80,.10)" : "rgba(90,200,255,.11)", true);
    caja(x - 1, y - 1, 54, 46, "#141612");
    for (let i = 0; i < 52; i += 16) { const w = Math.min(16, 52 - i); g.drawImage(IMG.tiles, 0, 80, w, 8, x + i, y, w, 8); g.drawImage(IMG.tiles, 16, 80, w, 10, x + i, y + 34, w, 10); }
    for (let j = 8; j < 34; j += 8) { g.drawImage(IMG.tiles, 32, 80, 7, 8, x, y + j, 7, 8); g.drawImage(IMG.tiles, 48, 80, 7, 8, x + 45, y + j, 7, 8); }
    caja(x, y + 43, 52, 2, "rgba(0,0,0,.45)");
    // agua que se mueve
    const corre = Math.floor(J.t * 9) % 16;
    for (let i = 0; i < 38; i += 16) for (let j = 0; j < 26; j += 13) {
      const w = Math.min(16, 38 - i);
      g.drawImage(IMG.water, i % 32, 16 - corre, w, 13, x + 7 + i, y + 8 + j, w, 13);
    }
    caja(x + 7, y + 8, 38, 26, team ? "rgba(230,120,60,.42)" : "rgba(60,190,235,.38)");
    caja(x + 7, y + 8, 38, 2, "rgba(0,0,0,.35)");
    const k = (J.t * .6) % 1;
    g.globalAlpha = 1 - k; ovalo(f.x, f.y + 4, 8 + k * 11, 4 + k * 7, "#e8fbff", false, .8); g.globalAlpha = 1;
    // estatua en el medio
    ovalo(f.x, f.y + 5, 9, 4, "rgba(0,0,0,.45)", true);
    g.drawImage(IMG.feat, 128, 128, 16, 16, f.x - 9, f.y - 14, 18, 20);
    for (let i = 0; i < 6; i++) { const p = (J.t * 1.1 + i / 6) % 1, l = i % 2 ? 1 : -1; caja(f.x + l * (3 + p * 11), f.y - 8 - Math.sin(p * Math.PI) * 6 + p * 16, 1.2, 2, "#dff6ff"); }
    // hierbas de sol en las esquinas y cruces de curacion que suben
    for (const [dx, dy] of [[-9, -9], [45, -9], [-9, 34], [45, 34]]) g.drawImage(IMG.feat, 32, 112, 16, 16, x + dx, y + dy, 15, 15);
    for (let i = 0; i < 4; i++) {
      const p = (J.t * .55 + i / 4) % 1, cx = f.x + [-15, 12, -4, 18][i], cy = f.y + 8 - p * 30;
      g.globalAlpha = Math.sin(p * Math.PI); caja(cx - 2, cy, 5, 1.4, "#80ff90"); caja(cx - .2, cy - 1.8, 1.4, 5, "#80ff90"); g.globalAlpha = 1;
    }
    ovalo(f.x, f.y - 18, 2 + Math.sin(J.t * 4), 2 + Math.sin(J.t * 4), col, true);
  }
}
