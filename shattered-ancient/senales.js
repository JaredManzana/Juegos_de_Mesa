// Shattered Ancient: senales para el equipo, fuente y boton de cancelar portal
"use strict";

let avisos = [], abierto = false, jalando = null;   // abierto: la rueda de senales; jalando: la senal que arrastras
function limpiarSenales() { avisos = []; abierto = false; jalando = null; }
function icono(t, x, y, k = 1) {
  if (t === 0) g.drawImage(IMG.items, 0, 96, 16, 16, x - 8 * k, y - 8 * k, 16 * k, 16 * k);
  else if (t === 1) { caja(x - 1.5 * k, y - 6 * k, 3 * k, 8 * k, SENALES[1][1]); caja(x - 1.5 * k, y + 4 * k, 3 * k, 3 * k, SENALES[1][1]); }
  else if (t === 2) { caja(x - 4 * k, y - 7 * k, 2 * k, 14 * k, "#dee0d4"); g.fillStyle = SENALES[2][1]; g.beginPath(); g.moveTo(x - 2 * k, y - 7 * k); g.lineTo(x + 7 * k, y - 3.5 * k); g.lineTo(x - 2 * k, y); g.fill(); }
  else { g.fillStyle = SENALES[3][1]; g.beginPath(); g.moveTo(x - 7 * k, y); g.lineTo(x - k, y - 6 * k); g.lineTo(x - k, y + 6 * k); g.fill(); caja(x - 2 * k, y - 2 * k, 9 * k, 4 * k, SENALES[3][1]); }
}
function mandarSenal(t, p, id) { pedir("senal", [t, Math.round(p.x), Math.round(p.y), id || 0]); abierto = false; }
// decirle al equipo como estas (vida, mana, esperas)
function anunciar(s) { pedir("chat", [0, s]); abierto = false; }
const diceVida = () => yo.muerto > 0 ? "Revivo en " + Math.ceil(yo.muerto) + " s" : "Mi vida: " + Math.ceil(yo.hp) + " de " + Math.round(yo.max);
const diceMana = () => "Mi mana: " + Math.floor(yo.mana) + " de " + Math.round(yo.maxMana);
function diceHabilidad(i) {
  const s = habs(yo)[i], n = yo.niv[i];
  if (s.t === "pasiva") return s.n + ": pasiva";
  if (!n) return s.n + ": aun no la aprendo";
  if (yo.hab[i] > 0) return s.n + ": lista en " + Math.ceil(yo.hab[i]) + " s";
  if (yo.mana < s.m[n - 1]) return s.n + ": me falta mana (" + Math.ceil(s.m[n - 1] - yo.mana) + ")";
  return s.n + ": lista!";
}
function diceObjeto(i) {
  const it = yo.inv[i];
  if (!it) return "";
  const espera = yo.cdo[it.id] || 0;
  return OBJETOS[it.id].n + (espera > 0 ? ": listo en " + Math.ceil(espera) + " s" : OBJETOS[it.id].act ? ": listo!" : ": lo tengo");
}
function zonaEn(x, y, sirve) {
  for (let i = zonas.length - 1; i >= 0; i--) {
    const c = zonas[i];
    if (sirve(c) && (c.r ? Math.hypot(x - c.x, y - c.y) <= c.r + 2 : x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h)) return c;
  }
  return null;
}
// la unidad bajo el dedo (los heroes primero y con mas margen)
function unidadEn(wx, wy) {
  const toca = (u, m) => u !== yo && vivo(u) && visible(u) && Math.abs(wx - u.x) < u.r + m && wy > u.y - 26 - m && wy < u.y + m;
  const lejos = u => Math.hypot(u.x - wx, u.y - 9 - wy) - (u.team !== yo.team ? 6 : 0);   // si estan amontonados, gana el enemigo
  const h = J.heroes.filter(u => toca(u, 10)).sort((a, b) => lejos(a) - lejos(b));
  return h[0] || J.u.filter(u => toca(u, 6)).sort((a, b) => lejos(a) - lejos(b))[0] || null;
}
// donde caeria la senal si sueltas en ese punto de la pantalla
function destinoSenal(x, y) {
  const hud = zonaEn(x, y, c => c.di || c.unidad || c.mapa);
  if (hud && hud.di) return { di: hud.di() };
  if (hud && hud.unidad) { const u = J.u.find(u => u.id === hud.unidad); return u && vivo(u) && visible(u) ? { p: u, u } : null; }
  if (hud && hud.mapa) return { p: mundoDeMini(x, y) };
  const p = { x: x * ku / kw + fx.camX, y: y * ku / kw + fx.camY }, u = unidadEn(p.x, p.y);
  return { p: u || p, u };
}
// senalar con el raton (Alt o Ctrl + clic, o la tecla): dice o marca lo que toques; en el suelo abre la rueda
function senalPC(x, y, tecla) {
  const d = destinoSenal(x, y);
  if (!d) return;
  if (d.di) anunciar(d.di);
  else if (d.u && (d.u.team !== yo.team || d.u.tipo === "heroe")) mandarSenal(d.u.team !== yo.team ? 0 : 2, d.u, d.u.id);
  else if (d.p) abrirRueda("senal", x, y, d.p, tecla);
}
function empezarSenal(t, id, x, y) { jalando = { t, id, bx: x, by: y, px: x, py: y, lejos: false }; }
function moverSenal(x, y) { Object.assign(jalando, { px: x, py: y }); if (Math.hypot(x - jalando.bx, y - jalando.by) > 14) jalando.lejos = true; }
function soltarSenal() {
  const s = jalando;
  jalando = null;
  if (!s.lejos) return mandarSenal(s.t, yo);          // un toque: aqui mismo
  const d = destinoSenal(s.px, s.py);
  if (!d) return;
  if (d.di) anunciar(d.di); else mandarSenal(s.t, d.p, d.u && d.u.id);
}
function botonSenales() {
  const b = lugar("senal");
  circulo(b.x, b.y, b.r - 1, abierto ? GOLD : "#969c8a");
  ovalo(b.x, b.y, 6, 6, "#dee0d4"); ovalo(b.x, b.y, 2, 2, "#dee0d4", true);
  zona({ x: b.x, y: b.y, r: b.r, mueve: "senal", accion: () => { abierto = !abierto; } });
  if (abierto) SENALES.forEach(([n, c], t) => {
    const x = b.x + 34 + t * 36, y = b.y + 18;
    circulo(x, y, 15, c); icono(t, x, y - 1, .85); mini(n, x, y + 17, c, true, .7);
    zona({ x, y, r: 16, senal: t });
  });
  if (abierto) mini("toca: aqui mismo   arrastra: donde quieras", b.x + 88, b.y + 45, "#c8c8b8", true, .7);
}
// lo que veras mientras arrastras
function senalEnDedo() {
  if (!jalando || !jalando.lejos) return;
  const d = destinoSenal(jalando.px, jalando.py), c = SENALES[jalando.t][1];
  let dice = "";
  if (d && d.di) dice = "Decir: " + d.di;
  else if (d && d.u) dice = d.u.team !== yo.team ? "Atacar a " + (d.u.tipo === "heroe" ? d.u.nombre : "este objetivo") : d.u.tipo === "heroe" ? "Marcar a " + d.u.nombre : SENALES[jalando.t][0];
  else if (d) dice = SENALES[jalando.t][0];
  circulo(jalando.px, jalando.py - 2, 11, d && d.u && d.u.team !== yo.team ? "#ff4a3a" : c); icono(jalando.t, jalando.px, jalando.py - 2, .7);
  mini(dice, Math.max(60, Math.min(UIW - 60, jalando.px)), jalando.py - 26, WHITE, true, .85);
}
function recibirSenal(e) {
  if (e.team !== yo.team) return;
  avisos.push({ tipo: e.t, x: e.x, y: e.y, id: e.id, t: 5 });
  if (avisos.length > 6) avisos.shift();
  fx.aviso = e.n + ": " + e.dice; fx.tAviso = 2.5;
  sonar(["challenge", "health_warn", "beacon", "badge"][e.t], .4);
}
function avanzarSenales(dt) {
  for (const a of avisos) {
    a.t -= dt;
    const u = a.id && J.u.find(u => u.id === a.id);
    if (u && vivo(u) && visible(u)) { a.x = u.x; a.y = u.y; a.alto = u.tipo === "heroe" ? 40 : estructura(u) ? 56 : 30; }   // la marca sigue a quien marcaste
  }
  avisos = avisos.filter(a => a.t > 0);
}
function senalesMundo() {
  for (const a of avisos) {
    const c = SENALES[a.tipo][1], f = (5 - a.t) % .9 / .9;
    g.globalAlpha = 1 - f; ovalo(a.x, a.y, 6 + f * 18, 3 + f * 9, c, false, 1.5);
    g.globalAlpha = Math.min(1, a.t); ovalo(a.x, a.y, 5, 2.5, c, true);
    icono(a.tipo, a.x, a.y - (a.alto || 20) + Math.sin((5 - a.t) * 6) * 2, .9);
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
  if (elegirTp !== null) {
    if (!vivo(yo) || yo.portal > 0 || !(yo.tp > 0)) elegirTp = null;
    else {
      const cx = UIW / 2;
      texto("Toca una de tus torres (mapa o minimapa)", cx, 44, "#80d0ff", true);
      texto("El boton del portal otra vez: a tu fuente", cx, 54, WHITE, true);
      boton("Cancelar", cx, 64, 70, () => { elegirTp = null; }, "#ff5040", "#5c1e1a", 17);
    }
  }
  if (!(yo.portal > 0) || !vivo(yo)) return;
  const cx = UIW / 2, y = AL - 84;
  caja(cx - 61, y - 9, 122, 6, "#000"); caja(cx - 60, y - 8, 120 * Math.max(0, 1 - yo.portal / 2.5), 4, "#80d0ff");
  boton("Cancelar", cx, y, 90, () => pedir("cancelar"), "#ff5040", "#5c1e1a", 24);
}

// ------------------------------------------------------------ la fuente de cada base: estanque de piedra con estatua y hierbas curativas
function dibujarFuentes() {
  for (const team of [0, 1]) {
    const f = fuente(team), col = team ? "#ffb080" : "#90e0ff", x = f.x - 26, y = f.y - 20;
    if (fx.camX !== null && (f.x < fx.camX - 70 || f.x > fx.camX + VW + 70 || f.y < fx.camY - 70 || f.y > fx.camY + VH + 70)) continue;   // fuera de la pantalla no se dibuja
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

// ------------------------------------------------------------ rueda (PC): Alt+clic para senales, K para mensajes
let rueda = null;
function abrirRueda(tipo, x, y, p, tecla) {
  const mx = tipo === "frases" ? 130 : 70, my = tipo === "frases" ? 74 : 62;
  rueda = { tipo, x: Math.max(mx, Math.min(UIW - mx, x)), y: Math.max(my, Math.min(AL - my, y)), ox: x, oy: y, p, tecla, movio: false };
}
const opcionesRueda = () => rueda.tipo === "senal" ? SENALES.map(s => s[0]) : FRASES;
// la opcion hacia la que apuntas desde el centro (o ninguna)
function elegidaRueda(x, y) {
  const dx = x - rueda.x, dy = y - rueda.y, n = opcionesRueda().length;
  if (Math.hypot(dx, dy) < 13) return -1;
  const a = Math.atan2(dy / (rueda.tipo === "frases" ? .55 : 1), dx) + Math.PI / 2;
  return (Math.round(a / (2 * Math.PI) * n) % n + n) % n;
}
// hace falta haber movido el raton desde donde se abrio (asi no se elige nada sin querer)
const ruedaMovida = () => !!raton && Math.hypot(raton.x - rueda.ox, raton.y - rueda.oy) > 12;
function usarRueda(i) {
  const r = rueda;
  if (i >= 0) { if (r.tipo === "senal") mandarSenal(i, r.p); else anunciar(FRASES[i]); }
  rueda = null;
}
function dibujarRueda() {
  if (!rueda) return;
  if (ruedaMovida()) rueda.movio = true;
  const l = opcionesRueda(), sobre = raton && rueda.movio ? elegidaRueda(raton.x, raton.y) : -1, frases = rueda.tipo === "frases";
  l.forEach((n, i) => {
    const a = i / l.length * 2 * Math.PI - Math.PI / 2, x = Math.round(rueda.x + Math.cos(a) * (frases ? 92 : 42)), y = Math.round(rueda.y + Math.sin(a) * (frases ? 56 : 40));
    const color = frases ? "#a0d8ff" : SENALES[i][1], w = frases ? 76 : 34, h = frases ? 17 : 34;
    panel(x - w / 2, y - h / 2, w, h, i === sobre ? WHITE : color, i === sobre ? "#4a4420" : "rgba(20,22,20,.95)");
    if (frases) mini(n, x, y - 3, i === sobre ? GOLD : WHITE, true, .75);
    else { icono(i, x, y - 4, .8); mini(n, x, y + 8, color, true, .65); }
  });
  panel(rueda.x - 9, rueda.y - 9, 18, 18, "#969c8a", "#101210"); texto("X", rueda.x, rueda.y - 4, GREY, true);
}
