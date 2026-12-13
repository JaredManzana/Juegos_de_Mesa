// Shattered Ancient: minimapa, apuntar habilidades, efectos activos, presentacion, musica
"use strict";

// ------------------------------------------------------------ musica: cambia segun lo que pasa
const PISTAS = {};
let pista = "", vigilaVida = false;
function pistaQueToca() {
  if (pantalla === "fin" || pantalla === "final") return "theme_2";
  if (!red.sala || red.sala.fase !== "juego" || !yo) return "theme_1";
  const goo = J.u.find(u => u.jefe && u.hp > 0);
  if (goo && vivo(yo) && dist(yo, goo) < 170) return "sewers_boss";
  const noche = esNoche();
  if (J.t > 780) return noche ? "prison_tense" : "sewers_tense";
  return (noche ? "prison_" : "sewers_") + (Math.floor(J.t / (DURA_DIA * 2)) % 3 + 1);
}
function musicaDeFondo(dt) {
  pista = pistaQueToca();
  musicaBatalla(dt); musicaMomentos(); ambiente(dt);
  const tope = .45 * ajustes.volM * (1 - fuerza * .75);
  if (!PISTAS[pista]) { PISTAS[pista] = new Audio("audio/" + pista + ".ogg"); PISTAS[pista].loop = true; PISTAS[pista].volume = 0; }
  for (const [n, a] of Object.entries(PISTAS)) {
    const meta = n === pista && !document.hidden ? tope : 0;
    a.volume = Math.max(0, Math.min(1, a.volume + Math.sign(meta - a.volume) * Math.min(Math.abs(meta - a.volume), dt * .5)));
    if (meta > 0 && a.paused) a.play().catch(() => {});
    else if (meta === 0 && a.volume === 0 && !a.paused) a.pause();
  }
  const poca = yo && pantalla === "juego" && vivo(yo) && yo.hp < yo.max * .25;
  if (poca && !vigilaVida) sonar("health_warn", .7);
  vigilaVida = poca;
}

// ------------------------------------------------------------ minimapa
const MM = { x: 34, y: 5, w: 92, h: 92 };
let miniFondo = null, miniNiebla = null;
const mmx = x => MM.x + 3 + x / MAPW * (MM.w - 6);
const mmy = y => MM.y + 3 + y / MAPH * (MM.h - 6);
const mundoDeMini = (x, y) => ({ x: Math.max(60, Math.min(MAPW - 60, (x - MM.x - 3) / (MM.w - 6) * MAPW)), y: Math.max(60, Math.min(MAPH - 60, (y - MM.y - 3) / (MM.h - 6) * MAPH)) });
function cabeza(u, x, y, borde) {
  ovalo(x, y, 5.2, 5.2, "#0a0b0d", true); ovalo(x, y, 5, 5, borde, false, 1.4);
  retrato(u.cls, x - 4, y - 4, 8, 7.2);
}
// el minimapa se repinta 10 veces por segundo en su propia capa; cada cuadro solo se pega
const capaMini = { c: null, t: 0, clave: "" };
function minimapa() {
  const an = MM.w - 6, al = MM.h - 6, x0 = MM.x + 3, y0 = MM.y + 3, ahora = performance.now();
  const w = Math.ceil((MM.w + 12) * ku), h = Math.ceil((MM.h + 12) * ku), clave = [w, h, MM.x, MM.y].join();
  if (!capaMini.c || capaMini.clave !== clave || ahora - capaMini.t > 100) {
    if (!capaMini.c || capaMini.clave !== clave) capaMini.c = lienzo(w, h);
    capaMini.clave = clave; capaMini.t = ahora;
    const antes = g; g = capaMini.c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    g.setTransform(ku, 0, 0, ku, -(MM.x - 6) * ku, -(MM.y - 6) * ku); g.imageSmoothingEnabled = false;
    try { pintarMinimapa(); } finally { g = antes; }
  }
  g.drawImage(capaMini.c, MM.x - 6, MM.y - 6, w / ku, h / ku);
  g.save(); g.beginPath(); g.rect(x0, y0, an, al); g.clip();
  g.strokeStyle = fx.libre ? GOLD : "#e8e8e0"; g.lineWidth = .8;
  g.strokeRect(mmx(fx.camX), mmy(fx.camY), VW / MAPW * an, VH / MAPH * al);
  g.restore();
  senalesMinimapa();
  zona({ x: MM.x, y: MM.y, w: MM.w, h: MM.h, mapa: true });
}
function pintarMinimapa() {
  const an = MM.w - 6, al = MM.h - 6, x0 = MM.x + 3, y0 = MM.y + 3;
  if (!miniFondo) {
    miniFondo = lienzo(an * 3, al * 3);
    const m = miniFondo.getContext("2d");
    // dibujado por casillas para que se entienda de un vistazo
    const oscuro = { c: "#a890b8", "#": "#1a1020", ".": "#4a3a4e", "^": "#8a6a92", "=": "#6a5470", "~": "#4a3070", g: "#3f8a5a", r: "#5a4a80", L: "#6e5a70", A: "#8a6a78", E: "#7a5a68", X: "#4a3040" };
    const color = { c: "#c8bc90", "#": "#12241a", ".": "#56663e", "^": "#a39a62", "=": "#7c7a52", "~": "#2c7390", g: "#3f8a5a", r: "#4a8088", L: "#74766c", A: "#a8a488", E: "#8e8c78" , X: "#8a8468" };
    const k = an * 3 / COLS, ky = al * 3 / FILAS;
    REJA.forEach((fila, f) => fila.forEach((c, i) => { m.fillStyle = (i > f ? oscuro : color)[c]; m.fillRect(i * k, f * ky, k + 1, ky + 1); }));
    miniNiebla = lienzo(an * 2, al * 2);
  }
  panel(MM.x, MM.y, MM.w, MM.h);
  g.drawImage(miniFondo, x0, y0, an, al);
  const ng2 = miniNiebla.getContext("2d");
  ng2.setTransform(2, 0, 0, 2, 0, 0);
  ng2.globalCompositeOperation = "source-over"; ng2.clearRect(0, 0, an, al); ng2.fillStyle = "rgba(2,4,12,.6)"; ng2.fillRect(0, 0, an, al);
  ng2.globalCompositeOperation = "destination-out"; ng2.fillStyle = "#000";
  for (const u of J.u) if (u.team === yo.team && vivo(u)) { ng2.beginPath(); ng2.ellipse(mmx(u.x) - x0, mmy(u.y) - y0, radioVista(u) / MAPW * an, radioVista(u) / MAPH * al, 0, 0, 7); ng2.fill(); }
  for (const c of J.cosas) if (c.k === "vigia" && c.team === yo.team) { ng2.beginPath(); ng2.ellipse(mmx(c.x) - x0, mmy(c.y) - y0, 150 / MAPW * an, 150 / MAPH * al, 0, 0, 7); ng2.fill(); }
  g.drawImage(miniNiebla, x0, y0, an, al);
  const col = t => t === 0 ? ALLY : t === 1 ? ENEMY : NEUTRAL;
  // campamentos: amarillo si ya los viste vivos
  for (const c of CAMPOS) {
    const vivos = J.u.some(u => u.tipo === "neutral" && !u.jefe && u.hp > 0 && Math.abs(u.x - c.x) < 60 && Math.abs(u.y - c.y) < 60 && visible(u));
    ovalo(mmx(c.x), mmy(c.y), 2, 2, vivos ? NEUTRAL : "#8a8c80", vivos);
  }
  for (const u of J.u) {
    const x = mmx(u.x), y = mmy(u.y);
    if (u.tipo === "guarda" && vivo(u) && visible(u)) { caja(x - 2, y - 2, 4, 4, "#0a0b0d"); caja(x - 1, y - 1, 2, 2, u.clase === "obs" ? "#ffe060" : "#60d0ff"); }
    if (u.tipo === "creep") { if (vivo(u) && visible(u)) caja(x - 1, y - 1, 2, 2, col(u.team)); }
    else if (estructura(u)) {
      const c = u.hp > 0 ? col(u.team) : "#55584f";
      if (u.tipo === "base") { g.fillStyle = "#000"; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 3, y); g.lineTo(x, y + 4); g.lineTo(x - 3, y); g.fill(); }
      else if (u.tipo === "torre") { caja(x - 2.5, y - 4, 5, 8, "#000"); caja(x - 1.5, y - 3, 3, 6, c); caja(x - 2.5, y - 4, 5, 2, c); }
      else { caja(x - 2.5, y - 2.5, 5, 5, "#000"); caja(x - 1.5, y - 1.5, 3, 3, c); }
    }
  }
  const goo = J.u.find(u => u.jefe && u.hp > 0);
  cosasMinimapa(mmx, mmy);
  const gx = mmx(J.goo.x), gy = mmy(J.goo.y);
  g.globalAlpha = goo ? 1 : .35; g.drawImage(IMG.goo, 0, 0, 20, 14, gx - 6, gy - 4, 12, 8.4); g.globalAlpha = 1;
  for (const u of J.heroes) if (vivo(u) && visible(u) && u !== yo) cabeza(u, mmx(u.x), mmy(u.y), col(u.team));
  if (vivo(yo)) cabeza(yo, mmx(yo.x), mmy(yo.y), GOLD);
}

// ------------------------------------------------------------ apuntar: se arrastra desde el boton
let apunta = null, raton = null;
function habilidadDe(a) { return a.clase === "h" ? habs(yo)[a.i] : yo.inv[a.i] && OBJETOS[yo.inv[a.i].id].act; }
function datosMira(a) {
  const s = habilidadDe(a);
  if (!s) return null;
  if (a.clase === "o") return { tipo: s.mira === "punto" ? "punto" : "yo", rango: s.r || 0, radio: s.radio || 0, s };
  return { tipo: (s.mira === "aliado" ? "blanco" : s.mira) || MIRA[s.t] || "yo", rango: alcanceDe(s, yo), radio: radioDe(s), s };
}
// punto del mundo elegido, o null si es un toque rapido
function puntoMira(a) {
  const m = datosMira(a);
  if (!m || m.tipo === "yo") return null;
  if (a.tecla) {
    if (!raton) return null;
    const p = { x: raton.x * ku / kw + fx.camX, y: raton.y * ku / kw + fx.camY };
    return enRango(yo, p, m.rango);
  }
  if (!a.arrastrado) return null;
  const k = m.rango / 46;
  return enRango(yo, { x: yo.x + a.dx * k, y: yo.y + a.dy * k }, m.rango);
}
const cancelando = a => !a.tecla && a.arrastrado && (Math.hypot(a.dx, a.dy) < 9 || Math.hypot(a.px - (UIW / 2 + 70), a.py - 52) < 22);
function soltarMira() {
  const a = apunta;
  apunta = null;
  if (!a || !yo || cancelando(a)) return;
  const p = puntoMira(a);
  pedir(a.clase === "h" ? "lanzar" : "usar", p ? [a.i, Math.round(p.x), Math.round(p.y)] : a.i);
}
function empezarMira(clase, i, extra) {
  if (clase === "h" && !yo.niv[i]) { fx.aviso = "Aprendela primero con el +"; fx.tAviso = 2; return; }
  apunta = Object.assign({ clase, i, dx: 0, dy: 0, px: 0, py: 0, arrastrado: false }, extra);
  const m = datosMira(apunta);
  if (!m) apunta = null;
}
// en el mundo: alcance, area, linea o blanco elegido
function dibujarMira() {
  if (!apunta || !vivo(yo)) return;
  const m = datosMira(apunta);
  if (!m) { apunta = null; return; }
  const no = cancelando(apunta), c = no ? "#ff5040" : "#7fe0ff", p = puntoMira(apunta);
  const disco = (x, y, r, a) => { g.globalAlpha = a; discoPx(x, y, r, r, c); g.globalAlpha = 1; anilloPx(x, y, r, r, c, 2, 4, J.t * 4); };
  if (m.rango) { g.globalAlpha = .75; anilloPx(yo.x, yo.y, m.rango, m.rango, c, 1, 3, -J.t * 3); g.globalAlpha = 1; }
  if (m.tipo === "yo") { if (m.radio) disco(yo.x, yo.y, m.radio, .14); return; }
  if (!p) return;
  if (m.tipo === "area") disco(p.x, p.y, m.radio, .2);
  else if (m.tipo === "punto") { disco(p.x, p.y, 7, .3); g.globalAlpha = .5; g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.moveTo(yo.x, yo.y); g.lineTo(p.x, p.y); g.stroke(); g.globalAlpha = 1; }
  else if (m.tipo === "linea") {
    const d = Math.hypot(p.x - yo.x, p.y - yo.y) || 1, ux = (p.x - yo.x) / d, uy = (p.y - yo.y) / d, ex = yo.x + ux * m.rango, ey = yo.y + uy * m.rango - 6;
    g.strokeStyle = c; g.globalAlpha = .28; g.lineWidth = 10; g.beginPath(); g.moveTo(yo.x, yo.y - 6); g.lineTo(ex, ey); g.stroke();
    g.globalAlpha = 1; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ex - ux * 8 - uy * 6, ey - uy * 8 + ux * 6); g.lineTo(ex, ey); g.lineTo(ex - ux * 8 + uy * 6, ey - uy * 8 - ux * 6); g.stroke();
  } else {
    const t = cercaDe(yo, p, m.rango, u => m.s.t === "curar" ? u !== yo && (u.team !== yo.team || u.tipo === "heroe") : u.team !== yo.team);
    if (t) disco(t.x, t.y - 6, t.r + 7, .25); else disco(p.x, p.y, 5, .3);
  }
}

// ------------------------------------------------------------ mi blanco, siempre marcado
function corchetes(u, color, a) {
  const r = u.r + 5 + Math.sin(J.t * 8), cy = u.y - 9;
  g.globalAlpha = a;
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    caja(u.x + dx * r - (dx > 0 ? 4 : 0), cy + dy * r * .9, 4, 1.4, color);
    caja(u.x + dx * r - (dx > 0 ? 1.4 : 0), cy + dy * r * .9 - (dy > 0 ? 3 : 0), 1.4, 4, color);
  }
  g.globalAlpha = 1;
}
function miBlanco() {
  const f = J.u.find(u => u.id === yo.fijo);
  if (f && atacable(f) && visible(f)) return { u: f, fijo: true };
  // la marca amarilla solo aparece sobre lo que ya tienes a tiro
  const auto = vivo(yo) && objetivoBoton(yo);
  return auto && dist(yo, auto) - auto.r <= alcanceAuto(yo) ? { u: auto, fijo: false } : null;
}
function dibujarBlanco() {
  const b = miBlanco();
  if (!b) return;
  corchetes(b.u, b.fijo ? "#ff4030" : "#ffd650", b.fijo ? 1 : .75);
  if (b.fijo) { g.fillStyle = "#ff4030"; const y = b.u.y - (b.u.tipo === "heroe" ? 38 : estructura(b.u) ? 56 : 30) + Math.sin(J.t * 6) * 1.5; g.beginPath(); g.moveTo(b.u.x - 4, y - 5); g.lineTo(b.u.x + 4, y - 5); g.lineTo(b.u.x, y); g.fill(); }
}
// todos los heroes arriba, como en Dota: azules a la izquierda, rojos a la derecha.
// Del rival que no ves se muestra quien es, pero no su vida; al que cayo, lo que le falta para volver
function barraHeroes() {
  const cx = UIW / 2;
  for (const team of [0, 1]) J.heroes.filter(u => u.team === team).forEach((u, i) => {
    const x = team ? cx + 40 + i * 19 : cx - 58 - i * 19, y = 2, muerto = u.muerto > 0;
    const oculto = u.team !== yo.team && !muerto && !visible(u);   // sin vision: ni vida ni mana
    const col = u === yo ? GOLD : yo.fijo === u.id ? WHITE : team ? ENEMY : ALLY;
    caja(x, y, 18, 25, "#000"); caja(x + .5, y + .5, 17, 16, col); caja(x + 1.5, y + 1.5, 15, 14, "#1a1c18");
    g.globalAlpha = muerto ? .3 : oculto ? .6 : 1; retrato(u.cls, x + 2.5, y + 2, 13, 12); g.globalAlpha = 1;
    if (muerto) texto(Math.ceil(u.muerto), x + 9, y + 5, "#ff9080", true);
    else if (!oculto) {
      caja(x + 1, y + 18, 16 * Math.max(0, u.hp) / u.max, 3, team ? "#de3830" : "#54d64a");
      caja(x + 1, y + 22, 16 * Math.max(0, u.mana) / u.maxMana, 2, "#508cf5");
    }
    if (u.corazon > 0 && !oculto) caja(x + 13, y + 1, 4, 4, "#ff3060");
    const ping = !u.bot && pingDe(u.pid);
    if (ping) mini(ping.s.replace("ms", ""), x + 9, y + 27, ping.c, true, .6);
    zona({ x, y, w: 18, h: 25, unidad: u.id, accion: () => {
      if (u === yo) { fx.libre = null; inspecto = 0; return; }
      inspecto = u.id;
      if (u.team === yo.team || muerto) return;
      if (dist(yo, u) > 150) { fx.aviso = "Esta muy lejos para fijarlo"; fx.tAviso = 2; return; }
      pedir("blanco", u.id); yo.fijo = u.id;
    } });
  });
}

// ------------------------------------------------------------ botones de los objetos que se usan, junto a las habilidades
function botonesDeObjetos(h) {
  let n = 0;
  h.inv.forEach((it, i) => {
    const o = it && OBJETOS[it.id];
    if (!o || !(o.uso || o.act)) return;
    const b = lugar("i" + n), espera = o.act ? h.cdo[it.id] || 0 : 0;
    circulo(b.x, b.y, b.r, GOLD);
    objeto(it.id, b.x, b.y);
    if (it.n > 1) texto(it.n, b.x + 5, b.y + 3);
    if (it.id === "bendita") texto(h.cargas || 0, b.x + 4, b.y + 3, "#90e0ff");
    if (espera > 0) { ovalo(b.x, b.y, b.r - 1, b.r - 1, "rgba(0,0,0,.7)", true); texto(Math.ceil(espera), b.x, b.y - 4, WHITE, true); }
    zona({ x: b.x, y: b.y, r: b.r, mueve: "i" + n, apunta: o.act && o.act.mira === "punto" ? ["o", i] : null, accion: () => pedir("usar", i), di: () => diceObjeto(i), ayuda: () => ayudaObjeto(it.id) });
    n++;
  });
  if (pantalla === "mover") for (; n < 6; n++) { const b = lugar("i" + n); circulo(b.x, b.y, b.r); texto("obj", b.x, b.y - 4, GREY, true); zona({ x: b.x, y: b.y, r: b.r, mueve: "i" + n }); }
}

// ------------------------------------------------------------ efectos activos sobre tu heroe, con su contador
const ESTADOS = [
  ["stun", "Aturdido", [0, 21], false], ["raiz", "Enraizado", [0, 24], false], ["tFreno", "Frenado", [1, 22], false], ["tVen", "Envenenado", [3, 24], false], ["tDanado", "Daga bloqueada", [9, 9], false],
  ["tPrisa", "Velocidad de ataque", [4, 7], true], ["tGuardia", "Guardia", [3, 7], true], ["tEscudo", "Escudo magico", [3, 7], true], ["tInv", "Invisible", [0, 15], true],
  ["tSello", "Sello sagrado", [12, 3], true], ["tGoo", "Bendicion de Goo +15% ataque", [3, 0], true], ["corazon", "Corazon de Goo: revives", [0, 3], true], ["cura", "Curandote", [0, 23], true], ["claro", "Claridad: recuperas mana", [4, 22], true], ["hierba", "Hierba: recuperas vida", [4, 17], true],
  ["tFase", "Botas de fase", [1, 16], true], ["tEspinas", "Devuelves dano", [4, 11], true],
  ["tOveja", "Eres una oveja", [8, 13], false], ["tCorroe", "Armadura rota", [2, 9], false], ["tBkb", "Inmune", [4, 8], true], ["tSatanico", "Robo de vida total", [2, 3], true], ["tPipa", "Resistes la magia", [1, 15], true],
];
function estadosActivos(y) {
  if (yo.ven) yo.tVen = yo.ven.t;
  const l = ESTADOS.filter(e => (e[0] === "tEscudo" ? yo.escudo > 0 && yo.tEscudo > 0 : yo[e[0]] > .05) && (vivo(yo) || e[0] === "corazon" || e[0] === "tGoo"));
  const x0 = UIW / 2 - l.length * 11;
  l.forEach(([k, n, ic, bueno], i) => {
    const x = x0 + i * 22, t = yo[k];
    panel(x, y, 20, 20, bueno ? "#54d64a" : "#e04438", bueno ? "#10240e" : "#2a0e0c");
    g.drawImage(IMG.items, ic[0] * 16, ic[1] * 16, 16, 16, x + 3, y + 3, 14, 14);
    texto(t >= 60 ? Math.ceil(t / 60) + "m" : Math.ceil(t), x + 10, y + 13, WHITE, true);
    zona({ x, y, w: 20, h: 20, accion: () => { fx.aviso = n; fx.tAviso = 2; } });
  });
}

// ------------------------------------------------------------ preparacion: compras iniciales y chat con tu equipo
const DURA_PREP = 40;
const FRASES_PREP = [...LINEAS_FRASE, "Ataquemos juntos", "Ataquemos a Goo", "Yo apoyo", "Bien!", "Vamos!"];
function dibujarPrep() {
  const cx = UIW / 2, x0 = cx - 210, mios = J.heroes.filter(h => h.team === yo.team), rivales = J.heroes.filter(h => h.team !== yo.team);
  velo(.93);
  texto("PREPARACION", cx - 26, 4, GOLD, true, 2);
  texto(Math.ceil(J.prep), cx + 76, 4, J.prep < 10 ? "#ff6050" : WHITE, true, 2);
  // tu equipo: heroe, linea y lo que ya compro
  mios.forEach((h, i) => {
    const y = 23 + i * 24;
    panel(x0, y, 204, 22, h === yo ? GOLD : "#38587a", "#101210");
    sprite(h.cls, h.team, x0 + 12, y + 20, 1);
    mini(h.nombre.slice(0, 12), x0 + 24, y + 3, h === yo ? GOLD : WHITE, false, .8);
    mini((LINEAS_FRASE[h.carril] || "").replace("Voy ", "") + (h.listoP ? "  - listo" : ""), x0 + 24, y + 12, h.listoP ? "#80ff70" : GREY, false, .7);
    casillas(h, x0 + 100, y + 3, 16);
  });
  mini("Rivales", x0, 147, ENEMY, false, .8);
  rivales.forEach((h, i) => {
    const x = x0 + i * 30;
    panel(x, 156, 28, 28, "#804038", "#101210"); sprite(h.cls, h.team, x + 14, 181, 1.2);
  });
  // el chat de tu equipo
  const px = cx + 2;
  panel(px, 23, 208, 96, "#38587a", "#0c1218");
  const l = fx.chat.slice(-8);
  if (!l.length) mini("Di a tu equipo a que linea vas", px + 104, 66, GREY, true, .75);
  l.forEach((m, i) => mini((m.n + ": " + m.s).slice(0, 46), px + 5, 28 + i * 11, m.mio ? GOLD : m.rival ? "#ff8070" : "#a0d8ff", false, .75));
  FRASES_PREP.forEach((s, i) => boton(s, px + 51 + (i % 2) * 106, 122 + (i / 2 | 0) * 16, 102, () => pedir("chat", [0, s]), "#969c8a", "rgba(36,38,34,.97)", 14));
  boton("Escribir...", px + 104, 187, 100, () => escribirChat(false), GOLD, "#2a2410", 16);
  // tu oro, tu mochila, la tienda y listo
  g.drawImage(IMG.items, 32, 16, 16, 16, x0, 192, 14, 14); texto(Math.floor(yo.oro), x0 + 17, 196, GOLD);
  mini("Tu mochila", x0 + 52, 188, GREY, false, .7);
  casillas(yo, x0 + 52, 196, 18);
  if (yo.tp) mini("+ " + yo.tp + " portal", x0 + 52, 217, "#80d0ff", false, .75);
  boton("TIENDA", cx - 60, 214, 90, () => abrirTienda("guia"), GOLD, "#3a3418", 24);
  if (yo.listoP) texto("Esperando a tu equipo...", cx + 70, 222, "#80ff70", true);
  else boton("LISTO", cx + 70, 214, 130, () => { tienda = null; pedir("listoPrep"); }, "#54d64a", "#245022", 24);
}
// ------------------------------------------------------------ presentacion antes de empezar
const DURA_INTRO = 7, CORTE_INTRO = 2.6;
let faseIntro = 0;
function camaraIntro() {
  const t = DURA_INTRO - J.intro, suave = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  // primero el cristal rival, casi quieto
  if (t < CORTE_INTRO) { const b = J.est[1 - yo.team].base; return { x: b.x + (yo.team ? 1 : -1) * (30 - 60 * t / CORTE_INTRO), y: b.y - 14 }; }
  // despues el tuyo, bajando despacio hasta tu heroe
  const b = J.est[yo.team].base, k = suave((t - CORTE_INTRO - .6) / (DURA_INTRO - CORTE_INTRO - .8));
  return { x: b.x + (yo.x - b.x) * k, y: b.y - 14 + (yo.y - 8 - b.y + 14) * k };
}
function dibujarIntro() {
  const t = DURA_INTRO - J.intro, cx = UIW / 2, barra = Math.min(1, t * 2) * 44;
  if (faseIntro === 0) { faseIntro = 1; sonar("challenge", .9); }
  // fundidos: al empezar y al cambiar de base
  const negro = Math.max(1 - t / .6, 1 - Math.abs(t - CORTE_INTRO) / .45);
  if (negro > 0) caja(0, 0, UIW, AL, "rgba(0,0,0," + Math.min(1, negro) + ")");
  caja(0, 0, UIW, barra, "#000"); caja(0, AL - barra, UIW, barra, "#000");
  texto("SHATTERED ANCIENT", cx, barra - 30, GOLD, true, 2);
  if (t > CORTE_INTRO + .3 && J.intro > 1.4) {
    for (const team of [0, 1]) J.heroes.filter(h => h.team === team).forEach((h, i) => {
      const entra = Math.min(1, Math.max(0, (t - CORTE_INTRO - .3 - i * .15) * 1.6)), suave = 1 - (1 - entra) * (1 - entra);
      const x = team ? UIW + 60 - suave * (60 + 58 + i * 50) : -60 + suave * (60 + 58 + i * 50);
      const y = AL / 2 + 14 + (i % 2) * 10;
      ovalo(x, y, 20, 7, team ? "rgba(240,60,50,.4)" : "rgba(70,170,255,.4)", true);
      figuraHeroe(h.cls, CUERPO(h.cls).anim.quieto[1][0], x, y, { k: 3, dir: team ? -1 : 1, borde: team ? ENEMY : ALLY });
      mini(h.nombre.slice(0, 9), x, y + 5, h === yo ? GOLD : WHITE, true, .75);
    });
    if (J.heroes.length <= 6 && t > CORTE_INTRO + 1) texto("VS", cx, AL / 2 - 12, WHITE, true, 4);
  }
  if (J.intro <= 1.4) {
    if (faseIntro === 1) { faseIntro = 2; sonar("beacon", .9); fx.temblor = .4; }
    const k = 3 + Math.max(0, J.intro - 1.1) * 3;
    texto("A LA BATALLA!", cx, AL / 2 - 4 * k, GOLD, true, k);
  }
  texto("Destruye el cristal enemigo", cx, AL - barra + 14, GREY, true);
}
