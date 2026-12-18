// Shattered Ancient: menus, sala, eleccion de heroe, controles y bucle. Licencia GPLv3, ver LEEME.md
"use strict";

function velo(a = .66) { caja(0, 0, UIW, AL, "rgba(4,5,9," + a + ")"); zonas = []; }
function mini(s, x, y, color, centro = true, k = .8) { g.save(); g.translate(x, y); g.scale(k, k); texto(s, 0, 0, color, centro); g.restore(); }
function sprite(cls, team, x, y, k) { figuraHeroe(cls, CUERPO(cls).anim.quieto[1][0], x, y, { k, borde: team ? ENEMY : ALLY }); }

// ------------------------------------------------------------ cajas de texto (nombre y codigo de sala)
const campo = document.createElement("input");
campo.style.cssText = "position:fixed;left:50%;top:30%;transform:translateX(-50%);z-index:5;font:20px monospace;padding:10px 14px;width:220px;text-align:center;background:#111;color:#ffd650;border:2px solid #969c8a;display:none";
campo.autocomplete = "off"; campo.spellcheck = false;
document.body.appendChild(campo);
let alEscribir = null;
function pedirTexto(valor, pista, listo, largo = 12) {
  campo.maxLength = largo; campo.style.width = largo > 12 ? "min(420px, 80vw)" : "220px"; campo.style.top = largo > 12 ? "64%" : "30%";
  campo.value = valor; campo.placeholder = pista; campo.style.display = "block"; alEscribir = listo; campo.focus();
}
function cerrarCampo(aceptar) {
  if (!alEscribir) return;
  const f = alEscribir, v = limpio(campo.value, campo.maxLength);
  alEscribir = null; campo.style.display = "none"; campo.blur();
  if (aceptar && v) f(v);
}
campo.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") cerrarCampo(true); if (e.key === "Escape") cerrarCampo(false); });
campo.addEventListener("change", () => cerrarCampo(true));
function miNombre() {
  if (window.Cuenta && Cuenta.nombre()) return limpio(Cuenta.nombre(), 12) || Cuenta.nombre().slice(0, 12);
  if (!ajustes.nombre) { ajustes.nombre = "Heroe" + (10 + Math.random() * 90 | 0); guardar(); }
  return ajustes.nombre;
}

// ------------------------------------------------------------ flujo
let volverA = "inicio", preferida = "", codigoLink = "";
function irInicio() { cerrarRed(); decorado(); pantalla = "inicio"; }
function decorado() {
  crearPartida([{ team: 0, cls: "warrior", nombre: "a", pid: "h" }, { team: 1, cls: "rogue", nombre: "b", pid: "x" }]);
  J.ev.length = 0; yo = J.heroes[0]; reiniciarFx();
}
function reiniciarFx() { seleccion = []; presion = null; limpiarSenales(); fx.efectos = []; fx.textos = []; fx.cuerpos = []; fx.temblor = 0; fx.tAviso = 0; fx.camX = null; fx.libre = null; apunta = null; elegirTp = null; faseIntro = 0; inspecto = 0; marcador = false; fx.chat = []; fx.alertas = []; }
function entrarSala(accion) { accion(); pantalla = "sala"; }
function seCayo(razon) { const s = razon || "Se perdio la conexion con la sala"; cerrarRed(); decorado(); red.estado = s; pantalla = "inicio"; }
function comenzarJuego() {
  reiniciarFx(); tienda = null; chatAbierto = false; pantalla = "juego"; soltarTodo();
  if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(() => {});
}
// el anfitrion pasa de la eleccion a la partida
function arrancar() {
  const lista = quienJuega();
  red.sala.fase = "juego";
  crearPartida(lista);
  J.intro = DURA_INTRO; J.prep = DURA_PREP;
  prepararBots();
  yo = J.heroes.find(h => h.pid === "h");
  const ids = J.est.map(idsDe);
  aTodos({ k: "sala", sala: red.sala }); aTodos({ k: "empieza", ids });
  comenzarJuego();
}
function alCliente(d) {
  if (!d) return;
  if (d.k === "ping") {
    red.pings = d.p || {}; red.pingVisto = performance.now();
    if (red.conn && red.conn.open) red.conn.send({ k: "pong", t: d.t });
  } else if (d.k === "sala") {
    const antes = red.sala && red.sala.fase;
    red.sala = d.sala; red.estado = "";
    if (d.sala.fase !== "juego" && (antes === "juego" || pantalla === "inicio" || pantalla === "unirse" || pantalla === "fin" || pantalla === "final")) pantalla = d.sala.fase;
    if (d.sala.fase === "elegir" && pantalla === "sala") pantalla = "elegir";
    if (pantalla === "unirse") pantalla = d.sala.fase;
  } else if (d.k === "empieza") { partidaEspejo(d.ids); yo = null; }
  else if (d.k === "s" && J.ids) {
    aplicarFoto(d);
    if (!yo) { yo = J.heroes.find(h => h.pid === red.pid); if (yo && J.est) comenzarJuego(); else yo = null; }
    else yo = J.heroes.find(h => h.pid === red.pid) || yo;
    procesarEventos();
  } else if (d.k === "no") seCayo(d.razon);
}
// lo que el jugador quiere hacer: aqui mismo o enviado al anfitrion
// con el pergamino: el primer toque deja elegir torre, el segundo te lleva a la fuente
let elegirTp = null;
function portalA(p, margen) {
  const t = torreCerca(yo.team, p, margen);
  if (!t) { fx.aviso = "Toca una de tus torres"; fx.tAviso = 2; return; }
  elegirTp = null;
  pedir("tp", [Math.round(t.x), Math.round(t.y)]);
}
function pedir(c, a) {
  if (c === "tp" && !a) {   // primer toque: elegir torre; segundo: a la fuente
    if (!elegirTp) { if (yo.tp > 0 && vivo(yo) && !(yo.portal > 0)) { elegirTp = true; sonar("click"); } else if (!(yo.tp > 0)) { fx.aviso = "No te quedan portales"; fx.tAviso = 2; } return; }
    elegirTp = null;
  }
  if (red.modo === "cliente") { if (red.conn && red.conn.open) red.conn.send({ k: "c", c, a }); }
  else ejecutar(yo, c, a);
}

// ------------------------------------------------------------ eventos de la partida -> sonido y efectos
function chispa(x, y, c, n, f) {
  if (fx.efectos.length > 110) n = Math.ceil(n / 3);   // en una pelea grande ya hay chispas de sobra
  for (let i = 0; i < n; i++) fx.efectos.push({ tipo: "chispa", x, y, vx: (Math.random() - .5) * f * 2, vy: -Math.random() * f, g: 130, c, t: .25 + Math.random() * .25 });
}
function procesarEventos() {
  if (!yo) return;
  const conVoz = J.ev.filter(e => e.e === "hab" || e.e === "obj" || e.e === "bicho");   // traen su propio sonido
  for (const e of J.ev) {
    if (e.para && (!yo || e.para !== yo.id)) continue;
    bando = colorBando(e.e === "hab" || e.e === "obj" ? (J.heroes.find(h => h.id === e.id) || {}).team : e.e === "bicho" ? (J.u.find(u => u.id === e.id) || {}).team : e.b);
    if (e.e === "sfx") {
      if (GENERICOS.includes(e.n) && conVoz.some(v => e.x === undefined || Math.abs(v.x - e.x) < 200 || Math.abs(v.x2 - e.x) < 200)) continue;
      if (CAMBIADOS[e.n]) sinte(CAMBIADOS[e.n], .6);
      else if (R[e.n]) sonarEn(e.n, e.x, e.y, .6);
      else if (e.x === undefined || Math.abs(e.x - yo.x) < 260) sonar(e.n, e.n.startsWith("hit") ? .35 : .55);
    }
    else if (e.e === "ataque") { if (e.team === yo.team) alertaAtaque(e); }
    else if (e.e === "msg") { fx.aviso = e.s; fx.tAviso = 2.5; }
    else if (e.e === "ch") chispa(e.x, e.y, e.c, e.n, e.f);
    else if (e.e === "num") { if (e.a === yo.id || e.de === yo.id) fx.textos.push({ x: e.x + (Math.random() - .5) * 8, y: e.y - 20, s: e.v, color: e.a === yo.id ? "#ff6050" : WHITE, t: .8 }); }
    else if (e.e === "txt") fx.textos.push({ x: e.x, y: e.y - 22, s: e.s, color: e.c, t: 1 });
    else if (e.e === "moneda") fx.efectos.push({ tipo: "moneda", x: e.x, y: e.y, t: .5 });
    else if (e.e === "nivel") fx.efectos.push({ tipo: "nivel", id: e.id, u: J.u.find(u => u.id === e.id), t: .9 });
    else if (e.e === "hab") { efectoHab(e); sonidoDeHabilidad(e); }
    else if (e.e === "obj") { efectoObj(e); sonidoDeObjeto(e); }
    else if (e.e === "fx2") efecto2(e);
    else if (e.e === "bicho") { efectoBicho(e); sonidoDeBicho(e); }
    else if (e.e === "giro") fx.efectos.push({ tipo: "giro", id: e.id, u: J.u.find(u => u.id === e.id), t: .35 });
    else if (e.e === "senal") recibirSenal(e);
    else if (e.e === "rugido") { fx.rugido = 1.6; if (Math.abs(e.x - yo.x) < 420) rugido(); }
    else if (e.e === "chat") {
      if (e.team >= 0 && e.team !== yo.team) continue;
      fx.chat.push({ n: e.n, s: e.s, todos: e.team < 0, mio: e.de === yo.id, rival: e.bando !== yo.team, t: 10 });
      if (fx.chat.length > 12) fx.chat.shift();
      if (e.de !== yo.id) sonar("click", .6);
    }
    else if (e.e === "rayo") fx.efectos.push({ tipo: "rayo", x: e.x, y: e.y, x2: e.x2, y2: e.y2, c: e.c, t: .18 });
    else if (e.e === "tajo") fx.efectos.push({ tipo: "tajo", x: e.x, y: e.y, dir: e.dir, c: e.c, t: .16 });
    else if (e.e === "onda") fx.efectos.push({ tipo: "onda", u: { x: e.x, y: e.y }, r: e.r, c: e.c, t: .5 });
    else if (e.e === "cura") { const u = J.u.find(u => u.id === e.id); if (u) chispa(u.x, u.y - 8, "#70ff80", 10, 40); }
    else if (e.e === "estela") fx.efectos.push({ tipo: "estela", x: e.x, y: e.y, cls: e.cls, team: e.team, dir: e.dir, t: .25 + e.k * .008 });
    else if (e.e === "temblor") fx.temblor = Math.max(fx.temblor, e.v);
    else if (e.e === "cuerpo") fx.cuerpos.push(Object.assign({ t: 0 }, e.c));
    else if (e.e === "fin") { J.fin = true; J.ganador = e.ganador; tienda = null; marcador = false; chatAbierto = false; empezarFinal(e.ganador); if (window.Cuenta && yo) Cuenta.guardar("shattered-ancient", { resultado: yo.team === e.ganador ? "victoria" : "derrota" }); }
  }
  J.ev.length = 0;
  bando = null;
}
// "atacan tu torre": cartel grande que parpadea, marca en el minimapa y alarma
const CARRIL_NOMBRE = ["DE ARRIBA", "DEL MEDIO", "DE ABAJO"];
function alertaAtaque(e) {
  const s = e.que === "base" ? "¡ATACAN TU CRISTAL!" : e.que === "cuartel" ? "¡ATACAN TU CUARTEL " + CARRIL_NOMBRE[e.k] + "!" : "¡ATACAN TU TORRE " + (e.tier === 4 ? "DEL CRISTAL!" : CARRIL_NOMBRE[e.k] + "!");
  fx.alertas = fx.alertas.filter(a => Math.hypot(a.x - e.x, a.y - e.y) > 60);
  fx.alertas.push({ x: e.x, y: e.y, s, t: 4.5 });
  sinte("ataque", .8);
}
function avanzarFx(dt) {
  avanzarSenales(dt); avanzarFinal(dt);
  for (const a of fx.alertas) a.t -= dt;
  fx.alertas = fx.alertas.filter(a => a.t > 0);
  if (J.t && fx.tAviso > 0) fx.tAviso -= dt;
  if (fx.temblor > 0) fx.temblor -= dt;
  if (fx.rugido > 0) fx.rugido -= dt;
  for (const e of fx.efectos) {
    e.t -= dt;
    if (e.id) e.u = J.u.find(u => u.id === e.id) || e.u;
    if (e.tipo === "chispa") { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += e.g * dt; }
  }
  fx.efectos = fx.efectos.filter(e => e.t > 0 && (!e.id || e.u));
  for (const m of fx.chat) m.t -= dt;
  for (const s of fx.textos) { s.t -= dt; s.y -= 16 * dt; }
  fx.textos = fx.textos.filter(s => s.t > 0);
  for (const c of fx.cuerpos) c.t += dt;
  fx.cuerpos = fx.cuerpos.filter(c => c.t < 1.3);
}

// ------------------------------------------------------------ marcador y ficha de un heroe (como en Dota)
function casillas(h, x, y, lado = 16) {
  for (let i = 0; i < 6; i++) {
    const it = h.inv[i], bx = x + i * (lado + 1);
    caja(bx, y, lado, lado, "#000"); caja(bx + .5, y + .5, lado - 1, lado - 1, "#2a2c28");
    if (it) objeto(it.id, bx + lado / 2, y + lado / 2, (lado - 2) / 16);
  }
}
function tabla() {
  const cx = UIW / 2;
  const filas = [0, 1].map(t => J.heroes.filter(h => h.team === t));
  const alto = 36 + (filas[0].length + filas[1].length) * 19;
  const y0 = Math.max(32, AL / 2 - alto / 2);
  panel(cx - 170, y0, 340, alto);
  zona({ x: 0, y: 0, w: UIW, h: AL, accion: () => { marcador = false; } });
  let y = y0 + 6;
  for (const t of [0, 1]) {
    texto("Equipo " + EQUIPOS[t], cx - 162, y, t ? ENEMY : ALLY);
    mini("bajas", cx - 24, y + 1, GREY); mini("tropas", cx + 14, y + 1, GREY); mini("objetos", cx + 40, y + 1, GREY, false);
    y += 11;
    for (const h of filas[t]) {
      sprite(h.cls, h.team, cx - 156, y + 15, 1);
      const ping = !h.bot && pingDe(h.pid);
      texto(h.nombre + " " + h.lv, cx - 144, y + (ping ? 1 : 5), h === yo ? GOLD : WHITE);
      if (ping) mini(ping.s, cx - 144, y + 11, ping.c, false, .7);
      texto(h.kills + "/" + h.muertes, cx - 24, y + 5, WHITE, true);
      texto(h.last, cx + 14, y + 5, GREY, true);
      casillas(h, cx + 40, y + 1);
      y += 19;
    }
    y += 4;
  }
}

// ------------------------------------------------------------ pantallas
// ------------------------------------------------------------ menu principal
const VERSION = "v42";
let heroeMenu = 0, relojMenu = 0, habMenu = 0;
const encima = (x, y, w, h) => modoPC && raton && raton.x >= x && raton.x <= x + w && raton.y >= y && raton.y <= y + h;
function botonMenu(titulo, ic, x, y, w, h, accion, tono = "#8a8e78", fondo = "rgba(18,21,24,.92)") {
  const sobre = encima(x, y, w, h), d = sobre ? 3 : 0;
  caja(x + d, y, w, h, "#000"); caja(x + d + 1, y + 1, w - 2, h - 2, sobre ? "#fff0b0" : tono);
  caja(x + d + 2, y + 2, w - 4, h - 4, "#000"); caja(x + d + 2, y + 2, w - 4, h - 4, fondo);
  caja(x + d + 2, y + 2, w - 4, 2, "rgba(255,255,255,.10)"); caja(x + d + 2, y + h - 4, w - 4, 2, "rgba(0,0,0,.45)");
  if (sobre) caja(x + d + 2, y + 2, w - 4, h - 4, "rgba(255,230,150,.10)");
  g.drawImage(IMG.items, ic[0] * 16, ic[1] * 16, 16, 16, x + d + 7, y + h / 2 - 8, 16, 16);
  texto(titulo, x + d + 29, y + h / 2 - 4, sobre ? "#fff4c0" : WHITE);
  zona({ x, y, w: w + 3, h, accion });
}
function menuInicio() {
  const x = 20, w = 178;
  zonas = [];
  // sombra hacia la izquierda para que se lea, y vinieta
  const gr = g.createLinearGradient(0, 0, UIW, 0);
  gr.addColorStop(0, "rgba(3,4,8,.96)"); gr.addColorStop(.36, "rgba(3,4,8,.82)"); gr.addColorStop(.7, "rgba(3,4,8,.38)"); gr.addColorStop(1, "rgba(3,4,8,.72)");
  g.fillStyle = gr; g.fillRect(0, 0, UIW, AL);
  // brasas que suben
  for (let i = 0; i < 34; i++) { const v = (performance.now() / (5200 + i * 190) + i * .137) % 1; g.globalAlpha = Math.sin(v * Math.PI) * .8; caja(Math.round((i * 97.3) % UIW + Math.sin(v * 9 + i) * 6), Math.round(AL + 4 - v * (AL * .75)), i % 5 ? 1 : 2, i % 5 ? 1 : 2, i % 3 ? "#ff9a30" : "#ffd870"); }
  g.globalAlpha = 1;
  // titulo
  texto("SHATTERED", x, 14, GOLD, false, 3); texto("ANCIENT", x, 41, WHITE, false, 3);
  caja(x, 68, 162, 1, GOLD); caja(x, 70, 100, 1, "#8a6a20");
  mini("Batalla de cristales  -  5 contra 5  -  37 heroes", x, 75, "#c8c4a8", false, .8);
  botonMenu("Jugar contra bots", [2, 7], x, 90, w, 28, () => entrarSala(() => jugarSolo(miNombre())), GOLD, "rgba(36,80,34,.95)");
  botonMenu("Crear sala", [2, 1], x, 122, w, 22, () => entrarSala(() => crearSala(miNombre())), "#6a90c0", "rgba(24,44,72,.94)");
  botonMenu("Unirse a una sala", [0, 19], x, 147, w, 22, () => { codigoLink = ""; red.estado = ""; pantalla = "unirse"; }, "#6a90c0", "rgba(24,44,72,.94)");
  botonMenu("Controles", [3, 3], x, 172, w, 19, () => { volverA = "inicio"; pantalla = "controles"; });
  botonMenu(miNombre(), [1, 2], x, 194, w, 19, () => pedirTexto(ajustes.nombre, "tu nombre", v => { ajustes.nombre = v; guardar(); }));
  mini("cambiar", x + w - 20, 200, GREY, true, .65);
  const antes = salaGuardada();
  if (antes) botonMenu("Volver a la sala " + antes, [0, 19], x, 216, w, 19, () => { codigoLink = antes; unirse(antes, miNombre()); pantalla = "unirse"; }, "#54d64a", "rgba(36,80,34,.95)");
  if (red.estado) texto(red.estado, x, AL - 12, "#ff8070");
  else mini(VERSION, x, AL - 9, "#666a5e", false, .7);
  vitrina(Math.max(x + w + 122, Math.min(UIW - 120, UIW * .68)));
  const l = IMG["logo-oscuro"];
  if (l.width) { const lh = 30, lw = lh * l.width / l.height; g.imageSmoothingEnabled = true; g.drawImage(l, UIW - lw - 8, 6, lw, lh); g.imageSmoothingEnabled = false; }
}
// los heroes van pasando: su dibujo grande, para que sirve y que hace cada habilidad
function vitrina(cx) {
  const ahora = performance.now();
  if (ahora - relojMenu > 6000) { heroeMenu = relojMenu ? (heroeMenu + 1) % ORDEN_CLASES.length : 0; habMenu = 0; relojMenu = ahora; }
  const cls = ORDEN_CLASES[heroeMenu], c = CLASES[cls], top = Math.max(38, AL / 2 - 104), pie = top + 88;
  const paso = n => () => { heroeMenu = (heroeMenu + n + ORDEN_CLASES.length) % ORDEN_CLASES.length; habMenu = 0; relojMenu = performance.now(); };
  // pedestal de luz
  const gr = g.createRadialGradient(cx, pie - 26, 4, cx, pie - 26, 66);
  gr.addColorStop(0, "rgba(255,200,90,.30)"); gr.addColorStop(1, "rgba(255,200,90,0)");
  g.fillStyle = gr; g.fillRect(cx - 66, pie - 92, 132, 132);
  discoPx(cx, pie, 30, 7, "rgba(0,0,0,.55)"); anilloPx(cx, pie, 34, 9, GOLD, 1, 4, ahora / 300);
  figuraHeroe(cls, CUERPO(cls).anim.quieto[1][Math.floor(ahora / 260) % CUERPO(cls).anim.quieto[1].length], cx, pie, { k: 5, borde: ALLY });
  for (const [dx, n, s] of [[-66, -1, "<"], [66, 1, ">"]]) {
    const sobre = encima(cx + dx - 10, pie - 40, 20, 24);
    panel(cx + dx - 10, pie - 40, 20, 24, sobre ? GOLD : "#6c705e", "rgba(18,21,24,.9)"); texto(s, cx + dx, pie - 32, sobre ? GOLD : WHITE, true);
    zona({ x: cx + dx - 10, y: pie - 40, w: 20, h: 24, accion: paso(n) });
  }
  texto(c.n, cx, pie + 14, GOLD, true, 2);
  mini(c.rol, cx, pie + 31, "#c8c4a8", true, .8);
  c.hab.forEach((s, i) => {
    const bx = cx - 62 + i * 32, by = pie + 42;
    if (encima(bx, by, 28, 28)) { habMenu = i; relojMenu = ahora; }
    panel(bx, by, 28, 28, i === habMenu ? GOLD : "#6c705e", "rgba(14,16,14,.95)");
    g.drawImage(IMG.items, s.ic[0] * 16, s.ic[1] * 16, 16, 16, bx + 4, by + 4, 20, 20);
    zona({ x: bx, y: by, w: 28, h: 28, accion: () => { habMenu = i; relojMenu = performance.now(); } });
  });
  const s = c.hab[habMenu];
  texto(s.n, cx, pie + 76, habMenu === 3 ? GOLD : WHITE, true);
  mini(s.d, cx, pie + 87, "#d8dacc", true, .8);
}
function menuUnirse() {
  const cx = UIW / 2, cy = AL / 2;
  velo(.75);
  texto("UNIRSE A UNA SALA", cx, cy - 60, GOLD, true, 2);
  boton(codigoLink ? "Sala " + codigoLink : "Escribir codigo", cx, cy - 26, 140, () => pedirTexto(codigoLink, "codigo", v => { codigoLink = v.toUpperCase().slice(0, 4); }), GOLD, "#101210", 22);
  boton("Nombre: " + miNombre(), cx, cy, 140, () => pedirTexto(ajustes.nombre, "tu nombre", v => { ajustes.nombre = v; guardar(); }), "#666a5e", "#101210");
  boton("Entrar", cx, cy + 28, 140, () => { if (codigoLink.length === 4) unirse(codigoLink, miNombre()); else red.estado = "Escribe el codigo de 4 letras"; }, "#54d64a", "#245022", 22);
  boton("Volver", cx, cy + 56, 140, irInicio);
  if (red.estado) texto(red.estado, cx, cy + 84, "#80ff70", true);
}
let porBando = 3, copiado = 0;
function menuSala() {
  const cx = UIW / 2, sala = red.sala, jefe = red.modo !== "cliente";
  velo(.82);
  if (!sala) { texto(red.estado, cx, AL / 2, WHITE, true); return; }
  texto(red.modo === "solo" ? "CONTRA BOTS" : sala.code ? "SALA " + sala.code : "SALA", cx, 8, GOLD, true, 2);
  if (red.modo !== "solo" && sala.code) boton(performance.now() < copiado ? "Copiado!" : "Copiar link", UIW - 56, 6, 84, () => {
    const url = location.origin + location.pathname + "?sala=" + sala.code;
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { copiado = performance.now() + 2000; }, () => prompt("Copia el link:", url));
  }, "#54d64a", "#245022", 18);
  boton(confirmar ? "Seguro?" : "Salir", 34, 6, 48, () => { if (red.modo === "solo" || confirmar) irInicio(); else confirmar = 1; }, ENEMY, "#2a1414", 18);
  for (const t of [0, 1]) {
    const x = t ? cx + 6 : cx - 206;
    texto("Equipo " + EQUIPOS[t], x + 100, 32, t ? ENEMY : ALLY, true);
    for (let n = 0; n < 5; n++) {
      const i = t * 5 + n, s = sala.slots[i], y = 43 + n * 25, mio = s && s.pid === red.pid;
      panel(x, y, 200, 23, mio ? GOLD : t ? "#804038" : "#38587a", "#101210");
      if (s) {
        texto(s.nombre + (s.bot ? "  (bot)" : ""), x + 10, y + 8, mio ? GOLD : s.bot ? GREY : WHITE);
        const ping = !s.bot && pingDe(s.pid);
        if (ping) mini(ping.s, x + 156, y + 9, ping.c, true, .75);
        if (jefe && s.pid !== "h") boton("x", x + 186, y + 3, 20, () => pedirSala("quitar", i), "#804038", "#2a1414", 17);
      } else {
        texto("Libre - toca para ir aqui", x + 10, y + 8, "#70746a");
        zona({ x, y, w: jefe ? 158 : 200, h: 23, accion: () => pedirSala("puesto", i) });
        if (jefe) boton("+bot", x + 179, y + 3, 36, () => pedirSala("bot", i), "#666a5e", "#22241f", 17);
      }
    }
  }
  if (jefe) {
    boton(porBando + " vs " + porBando, cx - 160, 174, 56, () => { porBando = porBando % 5 + 1; }, GOLD);
    boton("Llenar con bots", cx - 78, 174, 100, () => { pedirSala("vaciar"); pedirSala("llenar", porBando); });
    boton("Quitar bots", cx + 16, 174, 80, () => pedirSala("vaciar"));
    boton("ELEGIR HEROES", cx + 130, 172, 130, () => pedirSala("elegir"), "#54d64a", "#245022", 24);
  } else texto("Toca un sitio libre. El que creo la sala empieza.", cx, 180, GREY, true);
  const dif = "Bots: " + DIFICULTAD[sala.dif || 0];
  if (jefe) boton(dif, cx, 198, 110, () => pedirSala("dif"), ["#54d64a", GOLD, ENEMY][sala.dif || 0]);
  else texto(dif, cx, 196, GOLD, true);
  if (red.estado) texto(red.estado, cx, 224, "#ff8070", true);
  else if (red.modo !== "solo") texto("Comparte el codigo o el link con tus amigos", cx, 224, GREY, true);
}
let mirando = "warrior";
const FRASES_ELEGIR = ["Voy arriba", "Voy al medio", "Voy abajo", "Yo aguanto golpes", "Yo apoyo", "Yo hago dano", "Falta un apoyo", "Buen equipo"];
let chatSala = false;
function chatDeSala(team) {
  const cx = UIW / 2, l = (red.sala.chat || []).filter(m => m.b === team);
  if (!chatSala) {
    l.slice(-2).forEach((m, i) => mini((m.n + ": " + m.s).slice(0, 34), cx - 207, 187 + i * 10, "#a0d8ff", false, .75));
    boton("Chat de equipo", cx + 130, 185, 88, () => { chatSala = true; }, ALLY, "#14222e", 20);
    return;
  }
  zonas = [];
  panel(cx - 130, 20, 260, 202, ALLY, "rgba(8,12,18,.98)");
  texto("CHAT DE EQUIPO", cx, 26, GOLD, true);
  l.slice(-7).forEach((m, i) => mini((m.n + ": " + m.s).slice(0, 52), cx - 122, 40 + i * 11, m.pid === red.pid ? GOLD : "#a0d8ff", false, .8));
  FRASES_ELEGIR.forEach((s, i) => boton(s, cx - 62 + (i % 2) * 124, 122 + (i / 2 | 0) * 18, 118, () => pedirSala("chat", s), "#969c8a", "rgba(36,38,34,.97)", 16));
  boton("Escribir...", cx - 62, 198, 118, () => pedirTexto("", "para tu equipo", v => pedirSala("chat", v), 50), GOLD, "#2a2410", 18);
  boton("Volver a elegir", cx + 62, 198, 118, () => { chatSala = false; }, "#54d64a", "#245022", 18);
}
function menuElegir() {
  const cx = UIW / 2, sala = red.sala, i = miPuesto(), mio = sala.slots[i], team = i < 5 ? 0 : 1;
  velo(.86);
  texto("ELIGE TU HEROE", cx - 30, 6, GOLD, true, 2);
  texto(Math.max(0, Math.ceil(sala.t)), cx + 112, 6, sala.t < 10 ? "#ff6050" : WHITE, true, 2);
  if (!mio) return;
  ORDEN_CLASES.forEach((c, n) => {
    const x = cx - 207 + (n % 13) * 32, y = 24 + Math.floor(n / 13) * 29, duenoA = sala.slots.find((s, k) => s && s.cls === c && (k < 5) === (team === 0)), ocupado = duenoA && duenoA !== mio;
    panel(x, y, 30, 27, mio.cls === c ? GOLD : mirando === c ? WHITE : "#666a5e", ocupado ? "#24120e" : "#101210");
    sprite(c, team, x + 15, y + 24, Math.min(1.35, 21 / CUERPO(c).fh));
    if (ocupado) { caja(x + 2, y + 2, 26, 23, "rgba(0,0,0,.6)"); mini(duenoA.nombre.slice(0, 6), x + 15, y + 11, "#ff8070", true, .55); }
    if (encima(x, y, 30, 27)) mirando = c;
    zona({ x, y, w: 30, h: 27, accion: () => { mirando = c; if (!ocupado && !mio.listo) pedirSala("cls", c); } });
  });
  const c = CLASES[mirando];
  panel(cx - 207, 112, 414, 70, "#969c8a", "#101210");
  texto(c.n + " - " + c.rol, cx - 200, 116, GOLD);
  mini("Pasiva " + c.pas[0] + ": " + c.pas[1], cx - 200, 126, "#80ff70", false, .7);
  c.hab.forEach((s, n) => {
    const y = 135 + n * 11.5;
    g.drawImage(IMG.items, s.ic[0] * 16, s.ic[1] * 16, 16, 16, cx - 200, y - 2, 11, 11);
    mini(s.n + (s.t === "pasiva" ? " (pasiva)" : ""), cx - 186, y, n === 3 ? GOLD : WHITE, false, .8);
    mini(s.d, cx - 96, y, GREY, false, .7);
  });
  boton(mio.listo ? "Listo!" : "Confirmar heroe", cx, 185, 130, () => { if (mio.cls) pedirSala("listo"); }, mio.listo ? GOLD : "#54d64a", mio.cls ? "#245022" : "#2a2420", 20);
  for (const t of [0, 1]) sala.slots.slice(t * 5, t * 5 + 5).filter(Boolean).forEach((s, n) => {
    const x = t ? cx + 80 + n * 28 : cx - 100 - n * 28, y = 207;
    panel(x, y, 26, 26, s.listo ? "#54d64a" : t ? "#804038" : "#38587a", "#101210");
    if (s.cls) sprite(s.cls, t, x + 13, y + 23, 1.3); else texto("?", x + 13, y + 9, GREY, true);
    mini(s.nombre.slice(0, 7), x + 13, y + 28, s === mio ? GOLD : GREY, true, .6);
    const ping = !s.bot && pingDe(s.pid);
    if (ping) mini(ping.s, x + 13, y + 35, ping.c, true, .55);
  });
  chatDeSala(team);
}
function menus() {
  const cx = UIW / 2, cy = AL / 2;
  if (pantalla === "inicio") menuInicio();
  else if (pantalla === "unirse") menuUnirse();
  else if (pantalla === "sala") menuSala();
  else if (pantalla === "elegir") menuElegir();
  else if (pantalla === "ajustes") {
    velo();
    panel(cx - 95, cy - 112, 190, 224);
    texto("AJUSTES", cx, cy - 103, GOLD, true, 2);
    const si = v => v ? "si" : "no", nivel = v => v ? Math.round(v * 100) + "%" : "no", sube = v => v >= 1 ? 0 : v >= .7 ? 1 : v >= .4 ? .7 : .4;
    boton("Musica: " + nivel(ajustes.volM), cx, cy - 82, 160, () => { ajustes.volM = sube(ajustes.volM); guardar(); });
    boton("Sonidos: " + nivel(ajustes.volS), cx, cy - 59, 160, () => { ajustes.volS = sube(ajustes.volS); guardar(); });
    boton("Pantalla completa: " + si(document.fullscreenElement), cx, cy - 36, 160, () => { ajustes.completa = !document.fullscreenElement; salioDeCompleta = false; guardar(); if (document.fullscreenElement) document.exitFullscreen(); else pantallaCompleta(); });
    boton("Teclas (PC)", cx - 41, cy - 13, 78, () => { volverA = "ajustes"; pantalla = "controles"; });
    boton("Auto ataque: " + si(ajustes.auto), cx + 41, cy - 13, 78, () => { ajustes.auto = !ajustes.auto; guardar(); }, ajustes.auto ? "#54d64a" : "#80604a");
    boton("Mover botones", cx, cy + 10, 160, () => { pantalla = "mover"; });
    boton("Volver al juego", cx, cy + 33, 160, () => { pantalla = "juego"; }, GOLD);
    boton(confirmar === 1 ? "Toca otra vez para rendirte" : "Rendirse", cx, cy + 62, 160, () => { if (confirmar === 1) { pantalla = "juego"; pedir("rendir"); } else confirmar = 1; }, ENEMY, "#5c1e1a");
    boton(confirmar === 2 ? "Toca otra vez para salir" : "Salir al menu", cx, cy + 86, 160, () => { if (confirmar === 2) irInicio(); else confirmar = 2; }, "#666a5e", "#101210");
  } else if (pantalla === "controles") {
    velo(.85);
    panel(cx - 170, cy - 118, 340, 236);
    texto("TECLAS", cx, cy - 112, GOLD, true, 2);
    texto(esperando ? "Pulsa la nueva tecla (Esc cancela)" : "Toca una accion para cambiar su tecla", cx, cy - 93, esperando ? "#80ff70" : GREY, true);
    ACCIONES.forEach(([id, n], i) => {
      const col = i < 13 ? 0 : 1, x = cx - 82 + col * 164, y = cy - 83 + (i % 13) * 12;
      boton(n + ":  " + (esperando === id ? "..." : nombreTecla(ajustes.teclas[id])), x, y, 156, () => { esperando = id; }, esperando === id ? GOLD : "#666a5e", "#101210", 12);
    });
    mini("Ctrl+tecla sube habilidad. Clic derecho: mover y atacar. Alt+clic: senales.", cx, cy + 77, GREY, true, .7);
    mini("Rueda: zoom (apretarla: tienda). Enter: chat. Barra es la tecla |.", cx, cy + 85, GREY, true, .7);
    boton("De fabrica", cx - 46, cy + 94, 80, () => { ajustes.teclas = teclasDeFabrica(); guardar(); esperando = null; }, "#969c8a", "#101210", 18);
    boton("Listo", cx + 46, cy + 94, 80, () => { pantalla = volverA; esperando = null; }, GOLD, "#245022", 18);
  } else if (pantalla === "mover") {
    texto("Arrastra los botones y el joystick a tu gusto", cx, cy - 34, GOLD, true);
    boton("Listo", cx - 56, cy - 18, 100, () => { pantalla = "ajustes"; guardar(); }, GOLD, "#245022");
    boton("De fabrica", cx + 56, cy - 18, 100, () => { ajustes.pos = {}; guardar(); });
  } else if (pantalla === "fin") {
    velo(.86);
    resumen(); zonas = [];
    mini("Duracion " + reloj(J.t), cx, AL - 35, WHITE, true);
    if (red.modo !== "cliente") boton("Volver a la sala", cx - 66, AL - 26, 120, () => { red.sala.fase = "sala"; decorado(); publicarSala(); pantalla = "sala"; }, GOLD, "#245022");
    else texto("Espera a que vuelvan a la sala", cx - 66, AL - 19, GREY, true);
    boton("Salir", cx + 66, AL - 26, 120, irInicio);
  }
}

// ------------------------------------------------------------ controles
const teclas = {}, stick = { x: 0, y: 0, activo: false, id: null, cx: 0, cy: 0 };
let idAtaque = null, modoAtaque = 1, arrastre = null, paneo = null, atacando = false, ultimoMando = "", toqueAtaque = -1e9;
function leerMando() {
  const T = ajustes.teclas, t = n => teclas[T[n]] ? 1 : 0;
  moverCamara();
  const x = modoPC ? 0 : stick.x + Math.max(t("der"), teclas.ArrowRight ? 1 : 0) - Math.max(t("izq"), teclas.ArrowLeft ? 1 : 0);
  const y = modoPC ? 0 : stick.y + Math.max(t("abajo"), teclas.ArrowDown ? 1 : 0) - Math.max(t("arriba"), teclas.ArrowUp ? 1 : 0);
  if (idAtaque !== null) toqueAtaque = performance.now();
  atacando = performance.now() - toqueAtaque < 650;   // tocar seguido vale como dejarlo apretado
  if (x || y) fx.libre = null;   // al moverte la camara vuelve a tu heroe
  return [Math.round(Math.max(-1, Math.min(1, x)) * 20) / 20, Math.round(Math.max(-1, Math.min(1, y)) * 20) / 20, atacando ? modoAtaque : 0];
}
function enviarMando() {
  if (!yo || !J.heroes) return;
  const m = pantalla === "juego" ? leerMando() : [0, 0, 0], s = m.join();
  if (red.modo !== "cliente") ejecutar(yo, "mando", m);
  else if (s !== ultimoMando) pedir("mando", m);
  ultimoMando = s;
}
function soltarTodo() { presion = null; rueda = null; derecho = null; moviendo = null; toqueAtaque = -1e9; for (const k in teclas) teclas[k] = false; stick.activo = false; stick.x = stick.y = 0; stick.id = idAtaque = null; arrastre = null; apunta = null; paneo = null; jalando = null; }
function abrirAjustes() {
  if (pantalla === "juego") { pantalla = "ajustes"; confirmar = 0; tienda = null; chatAbierto = false; marcador = false; soltarTodo(); }
  else if (pantalla === "ajustes" || pantalla === "mover") pantalla = "juego";
}
let salioDeCompleta = false;   // si saliste con Escape, no se vuelve a poner sola
function pantallaCompleta() {
  if (!ajustes.completa || document.fullscreenElement || alEscribir || (modoPC && salioDeCompleta)) return;
  const d = document.documentElement, pedirla = d.requestFullscreen || d.webkitRequestFullscreen;
  if (!pedirla) return;
  const p = pedirla.call(d);
  if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {})).catch(() => {});
}
addEventListener("keydown", e => {
  if (e.target === campo) return;
  // dentro de una partida o sala, el navegador no hace caso a sus atajos (Ctrl+R, Ctrl+F, Alt...)
  if ((pantalla === "juego" || dentro()) && e.code !== "F11" && e.code !== "F12") e.preventDefault();
  ponerModo(true);
  if (e.code !== "Escape") pantallaCompleta();
  if (pantalla === "controles") {
    e.preventDefault();
    if (e.code === "Escape") { if (esperando) esperando = null; else pantalla = volverA; return; }
    if (esperando) {
      const usada = ACCIONES.find(a => ajustes.teclas[a[0]] === e.code);   // si ya estaba en uso, se intercambian
      if (usada) ajustes.teclas[usada[0]] = ajustes.teclas[esperando];
      ajustes.teclas[esperando] = e.code; esperando = null; guardar();
    }
    return;
  }
  if (e.code === "Escape") {
    if (rueda) rueda = null; else if (elegirTp !== null) elegirTp = null; else if (apunta) apunta = null; else if (tienda) tienda = null; else if (marcador) marcador = false;
    else if (inspecto) inspecto = 0; else if (document.fullscreenElement) { salioDeCompleta = true; document.exitFullscreen(); } else abrirAjustes();
    return;
  }
  if (pantalla !== "juego") return;
  teclas[e.code] = true;
  if (e.repeat) return;
  if (e.code === "Enter" || e.code === "NumpadEnter") { rueda = null; escribirChat(e.shiftKey); return; }
  const a = ACCIONES.find(a => ajustes.teclas[a[0]] === e.code);
  if (!a || J.intro > 0) return;
  const id = a[0];
  if (/^h\d$/.test(id)) {
    const i = +id[1];
    if (e.ctrlKey || e.metaKey) pedir("aprender", i);
    else if (e.altKey) anunciar(diceHabilidad(i));
    else empezarMira("h", i, { tecla: e.code });   // toque: sale donde esta el cursor; mantenida: muestra el alcance
  } else if (/^o\d$/.test(id)) {
    const i = +id[1], it = yo.inv[i], act = it && OBJETOS[it.id].act;
    if (e.altKey) { if (it) anunciar(diceObjeto(i)); }
    else if (act && act.mira === "punto") empezarMira("o", i, { tecla: e.code });
    else pedir("usar", i);
  }
  else if (id === "tienda") abrirTienda();
  else if (id === "tp") pedir("tp");
  else if (id === "rapida") compraRapida();
  else if (id === "chat") { if (rueda) rueda = null; else abrirRueda("frases", raton ? raton.x : UIW / 2, raton ? raton.y : AL / 2, null, e.code); }
  else if (id === "fijar") pedir("fijar");
  else if (id === "todas") elegirTodas();
  else if (id === "alternar") alternarUnidad();
  else if (id === "senalar") { if (rueda) rueda = null; else if (raton) senalPC(raton.x, raton.y, e.code); }
  else if (id === "centrar") teclaHeroe();
  else if (id === "tropas") elegirControladas();
  else if (id === "marcador") marcador = !marcador;
});
addEventListener("keyup", e => {
  teclas[e.code] = false;
  if (e.code.startsWith("Alt") && (pantalla === "juego" || dentro())) e.preventDefault();
  if (apunta && apunta.tecla === e.code) soltarMira();
  if (rueda && rueda.tecla === e.code && ruedaMovida()) usarRueda(elegidaRueda(raton.x, raton.y));
});
// ni zoom con Ctrl+rueda, ni desplazamiento con la rueda apretada, ni atras/adelante con los botones del raton
addEventListener("wheel", e => e.preventDefault(), { passive: false });
for (const ev of ["mousedown", "mouseup", "auxclick"]) addEventListener(ev, e => { if (e.button !== 0) e.preventDefault(); });
// en pantalla completa (Chrome y Edge) tambien se atrapan Ctrl+W, Ctrl+T y compania. Escape NO se atrapa: sirve para salir
const TECLAS_ATRAPADAS = ["KeyW", "KeyT", "KeyN", "KeyR", "KeyQ", "KeyE", "KeyF", "KeyS", "KeyD", "KeyA", "KeyB", "KeyK", "KeyG", "Tab", "Digit1", "Digit2", "Digit3", "Digit4"];
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement) { salioDeCompleta = true; soltarTodo(); }
  else if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(TECLAS_ATRAPADAS).catch(() => {});
});
// la rueda del raton aleja y acerca la camara
addEventListener("wheel", e => { if (pantalla === "juego" && !tienda && !marcador && e.deltaY) ponerZoom(ajustes.zoom + (e.deltaY > 0 ? .1 : -.1)); }, { passive: true });
addEventListener("blur", soltarTodo);
addEventListener("contextmenu", e => e.preventDefault());
function punto(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (cv.width / r.width) / ku, y: (e.clientY - r.top) * (cv.height / r.height) / ku };
}
cv.addEventListener("pointerdown", e => {
  e.preventDefault();
  if (alEscribir) { cerrarCampo(true); return; }
  const { x, y } = punto(e);
  const raton_ = e.pointerType === "mouse", enPartida = pantalla === "juego" && !(J.intro > 0);
  if (e.pointerType === "touch") ponerModo(false);
  if (raton_) raton = { x, y, t: performance.now() };
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  let z = null;
  for (let i = zonas.length - 1; i >= 0 && !z; i--) {
    const c = zonas[i];
    if (c.r ? Math.hypot(x - c.x, y - c.y) <= c.r + 2 : x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) z = c;
  }
  if (pantalla === "mover") {
    if (z && z.mueve) { const b = MOVIBLES[z.mueve](); arrastre = { id: e.pointerId, n: z.mueve, bx: b.x, by: b.y }; }
    else if (z && z.accion && z.w === 100) { sonar("click"); z.accion(); }
    return;
  }
  if (elegirTp !== null && enPartida && pantalla === "juego") {
    if (raton_ && e.button === 2) { elegirTp = null; return; }
    if (z && z.mapa) { portalA(mundoDeMini(x, y), 260); return; }
    const j = lugar("joy");
    if (!z && (raton_ || !(x < UIW * .4 && y > AL * .4) && Math.hypot(x - j.x, y - j.y) >= 70)) { portalA({ x: x * ku / kw + fx.camX, y: y * ku / kw + fx.camY }, 90); return; }
  }
  if (raton_ && e.button !== 0) {
    if (!enPartida) return;
    if (e.button === 1) abrirTienda();                                 // rueda del raton: tienda
    else if (e.button === 2) {
      if (apunta) apunta = null;
      else if (rueda) rueda = null;
      else if (z && z.mapa) { const p = mundoDeMini(x, y); pedir("mover", [Math.round(p.x), Math.round(p.y)]); }
      else if (!z) { derecho = e.pointerId; ordenDerecha(x, y); }
    }
    return;
  }
  if (enPartida) {
    if (rueda) { usarRueda(elegidaRueda(x, y)); return; }
    if (z && z.senal !== undefined) { empezarSenal(z.senal, e.pointerId, x, y); return; }
    if (e.altKey) { senalPC(x, y); return; }
    if (z && z.di && abierto) { anunciar(z.di()); return; }   // con las senales abiertas, tocar tu vida o una habilidad la anuncia
    if (raton_ && z && z.ranura !== undefined && yo.inv[z.ranura]) { moviendo = { id: e.pointerId, i: z.ranura, x, y, bx: x, by: y, lejos: false }; return; }
  }
  if (z) {
    if (e.pointerType !== "mouse" && z.ayuda && pantalla === "juego") {
      presion = { id: e.pointerId, x, y, t: performance.now(), f: z.ayuda, ver: false, accion: z.apunta ? null : z.accion };
      if (!z.apunta) return;   // se usa al soltar, por si solo querias leer
    }
    if (z.mapa) { paneo = { id: e.pointerId, mapa: true }; fx.libre = mundoDeMini(x, y); }
    else if (z.ataque) { idAtaque = e.pointerId; modoAtaque = z.ataque; toqueAtaque = performance.now(); }
    else if (z.apunta) empezarMira(z.apunta[0], z.apunta[1], { id: e.pointerId, bx: x, by: y, px: x, py: y });
    else if (z.accion) { if (pantalla !== "juego") sonar("click"); z.accion(); }
    return;
  }
  if (pantalla !== "juego" || J.intro > 0) return;
  chatAbierto = false;
  const j = lugar("joy"), enJoy = e.pointerType === "mouse" ? Math.hypot(x - j.x, y - j.y) <= j.r : (x < UIW * .4 && y > AL * .4) || Math.hypot(x - j.x, y - j.y) < 70;
  if (enJoy) {
    fx.libre = null;   // tocar el joystick devuelve la camara a tu heroe
    Object.assign(stick, { activo: true, id: e.pointerId, cx: x, cy: y, x: 0, y: 0 });
    return;
  }
  abierto = false;
  // en el resto de la pantalla: tocar elige, arrastrar mueve la camara
  paneo = { id: e.pointerId, x, y, cx: fx.camX + VW / 2, cy: fx.camY + VH / 2, movido: false, raton: raton_ };
});
// clic derecho: atacar lo que hay ahi, o ir hasta alli
let derecho = null, ultimaOrden = 0, moviendo = null;
function ordenDerecha(x, y, siguiendo) {
  const wx = x * ku / kw + fx.camX, wy = y * ku / kw + fx.camY;
  const sirve = u => u && atacable(u) && (u.team !== yo.team || (yo.negar && negable(yo, u)));
  const junto = u => Math.hypot(u.x - wx, u.y - 9 - wy) - u.r;
  let u = siguiendo ? null : unidadEn(wx, wy);
  if (!siguiendo && !sirve(u)) u = J.u.filter(o => o.team !== yo.team && atacable(o) && visible(o) && junto(o) < 20).sort((a, b) => junto(a) - junto(b))[0] || u;
  ultimaOrden = performance.now();
  if (!modoPC) fx.libre = null;
  const sel = seleccionados(), tropas = sel.filter(s => s !== yo).map(s => s.id), heroe = sel.includes(yo);
  if (tropas.length) pedir("tropa", sirve(u) ? [tropas, "atacar", u.id] : [tropas, "mover", [Math.round(wx), Math.round(wy)]]);
  if (sirve(u)) {
    if (heroe) { if (u.team !== yo.team) yo.fijo = u.id; pedir("atacar", u.id); marcaAlcance = performance.now() + 700; }
    derecho = null;
    fx.efectos.push({ tipo: "clic", x: u.x, y: u.y - 4, c: "#ff5040", t: .45 });
  } else {
    if (heroe) pedir("mover", [Math.round(wx), Math.round(wy)]);
    if (!siguiendo) fx.efectos.push({ tipo: "clic", x: wx, y: wy, c: "#80ff70", t: .45 });
  }
}
function tocarMundo(x, y, soloMirar) {
  const wx = x * ku / kw + fx.camX, wy = y * ku / kw + fx.camY;
  const toca = (u, m) => u !== yo && vivo(u) && visible(u) && Math.abs(wx - u.x) < u.r + m && wy > u.y - 24 - m && wy < u.y + m;
  // los heroes tienen prioridad y una zona mas grande
  const heroe = J.heroes.find(u => toca(u, 11));
  const elegida = heroe || J.u.filter(u => toca(u, 6)).sort((a, b) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy))[0];
  inspecto = elegida ? elegida.id : 0;
  if (elegida && elegida.tipo === "tropa" && elegida.amo === yo.id) seleccion = [elegida.id];
  else if (Math.abs(wx - yo.x) < 10 && wy > yo.y - 26 && wy < yo.y + 4) seleccion = [yo.id];
  if (soloMirar) return;   // con raton, el clic izquierdo solo mira: se ataca con el derecho
  const puede = u => atacable(u) && (u.team !== yo.team || (yo.negar && negable(yo, u)));
  const o = heroe ? (puede(heroe) ? heroe : null) : J.u.filter(u => toca(u, 6) && puede(u)).sort((a, b) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy))[0];
  if (o) { yo.fijo = o.id; pedir("atacar", o.id); }
}
cv.addEventListener("pointermove", e => {
  const { x, y } = punto(e);
  if (e.pointerType === "mouse") raton = { x, y, t: performance.now() };
  if (presion && e.pointerId === presion.id && !presion.ver && Math.hypot(x - presion.x, y - presion.y) > 9) presion = null;
  if (derecho === e.pointerId) { if (performance.now() - ultimaOrden > 150) ordenDerecha(x, y, true); return; }
  if (moviendo && e.pointerId === moviendo.id) { Object.assign(moviendo, { x, y }); if (Math.hypot(x - moviendo.bx, y - moviendo.by) > 8) moviendo.lejos = true; return; }
  if (arrastre && e.pointerId === arrastre.id) { ajustes.pos[arrastre.n] = [Math.round(x - arrastre.bx), Math.round(y - arrastre.by)]; return; }
  if (jalando && e.pointerId === jalando.id) { moverSenal(x, y); return; }
  if (apunta && e.pointerId === apunta.id) {
    Object.assign(apunta, { dx: x - apunta.bx, dy: y - apunta.by, px: x, py: y });
    if (Math.hypot(apunta.dx, apunta.dy) > 12) apunta.arrastrado = true;
    return;
  }
  if (paneo && e.pointerId === paneo.id) {
    if (paneo.mapa) fx.libre = mundoDeMini(x, y);
    else if (paneo.movido || Math.hypot(x - paneo.x, y - paneo.y) > 7) {
      paneo.movido = true;
      fx.libre = { x: Math.max(40, Math.min(MAPW - 40, paneo.cx - (x - paneo.x) * ku / kw)), y: Math.max(40, Math.min(MAPH - 40, paneo.cy - (y - paneo.y) * ku / kw)) };
    }
    return;
  }
  if (e.pointerId !== stick.id) return;
  const dx = x - stick.cx, dy = y - stick.cy, d = Math.hypot(dx, dy);
  if (d < 5) { stick.x = stick.y = 0; return; }
  stick.x = dx / Math.max(d, 1); stick.y = dy / Math.max(d, 1);
});
for (const ev of ["pointerup", "pointercancel"]) cv.addEventListener(ev, e => {
  if (ev === "pointerup") pantallaCompleta();
  if (e.pointerId === stick.id) Object.assign(stick, { activo: false, id: null, x: 0, y: 0 });
  if (e.pointerId === idAtaque) idAtaque = null;
  if (jalando && e.pointerId === jalando.id) { if (ev === "pointerup") soltarSenal(); else jalando = null; }
  if (presion && e.pointerId === presion.id) {
    const p = presion; presion = null;
    if (p.ver) apunta = null; else if (p.accion && ev === "pointerup") p.accion();
  }
  if (derecho === e.pointerId) derecho = null;
  if (rueda && e.pointerType === "mouse" && ev === "pointerup" && ruedaMovida()) { const { x, y } = punto(e), i = elegidaRueda(x, y); if (i >= 0) usarRueda(i); }   // arrastrar y soltar
  if (moviendo && e.pointerId === moviendo.id) {
    const m = moviendo; moviendo = null;
    if (ev === "pointerup") {
      const z = zonaEn(m.x, m.y, c => c.ranura !== undefined);
      if (!m.lejos) pedir("usar", m.i); else if (z && z.ranura !== m.i) pedir("ordenar", [m.i, z.ranura]);
    }
  }
  if (apunta && e.pointerId === apunta.id) { if (ev === "pointerup") soltarMira(); else apunta = null; }
  if (paneo && e.pointerId === paneo.id) { if (ev === "pointerup" && !paneo.mapa && !paneo.movido && yo) tocarMundo(paneo.x, paneo.y, paneo.raton); paneo = null; }
  if (arrastre && e.pointerId === arrastre.id) {
    if (ev === "pointerup") { const { x, y } = punto(e); ajustes.pos[arrastre.n] = [Math.round(x - arrastre.bx), Math.round(y - arrastre.by)]; }
    arrastre = null; guardar();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { soltarTodo(); if (pantalla === "juego" && red.modo === "solo") abrirAjustes(); }
});

// ------------------------------------------------------------ que no te salgas sin querer
const dentro = () => !!red.sala && pantalla !== "inicio" && pantalla !== "unirse";
addEventListener("beforeunload", e => { if (dentro()) { e.preventDefault(); e.returnValue = ""; } });
let trampa = false;
function ponerTrampa() { if (!trampa) { trampa = true; history.pushState({ sa: 1 }, ""); } }
cv.addEventListener("pointerup", ponerTrampa);
addEventListener("popstate", () => {   // el boton "atras" del celular abre los ajustes en vez de salir
  if (!dentro()) return history.back();
  history.pushState({ sa: 1 }, "");
  if (pantalla === "juego") abrirAjustes();
});

// ------------------------------------------------------------ bucle: la partida avanza aparte del dibujo
let antes = performance.now(), acum = 0;
function avanzar() {
  const t = performance.now(), paso = Math.min(.25, (t - antes) / 1000);
  antes = t; acum += paso;
  if (red.modo === "host" && red.sala) for (const c of red.conns.values()) if (!c.open || t - c.visto > 30000) { salio(c.peer); c.close(); }
  if (red.modo === "cliente" && red.sala && red.sala.fase === "juego" && t - red.ultimoDato > 15000) return seCayo();
  if (red.sala && red.sala.fase === "elegir" && red.modo !== "cliente") {
    const antesT = Math.ceil(red.sala.t);
    red.sala.t -= paso;
    if (Math.ceil(red.sala.t) !== antesT) publicarSala();
    if (red.sala.t <= 0 || red.sala.slots.every(s => !s || s.listo)) arrancar();
    else if (pantalla === "sala") pantalla = "elegir";
  }
  const enPartida = red.sala && red.sala.fase === "juego";
  while (acum >= 1 / 60) {
    acum -= 1 / 60;
    if (!enPartida || !yo) continue;
    enviarMando();
    if (red.modo === "cliente") suavizar(1 / 60);
    else if (red.modo === "host" || pantalla === "juego") {
      actualizar(1 / 60);
      if (red.modo === "host") red.eventos.push(...J.ev);
      procesarEventos();
    }
    avanzarFx(1 / 60);
  }
  difundir();
}
let previo = performance.now(), ultimoError = "", errorHasta = 0;
function cuadro() {
  requestAnimationFrame(cuadro);
  try { unCuadro(); } catch (e) {
    ultimoError = String(e && e.message || e).slice(0, 90); errorHasta = performance.now() + 6000;
    console.error(e);
  }
  if (performance.now() < errorHasta) { g.setTransform(ku, 0, 0, ku, 0, 0); mini("aviso: " + ultimoError, 4, AL - 8, "#ff8070", false, .7); }
}
function unCuadro() {
  avanzar();
  const ahora = performance.now();
  musicaDeFondo(Math.min(.1, (ahora - previo) / 1000)); previo = ahora;
  if (W !== Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 2)) || H !== Math.round(cv.clientHeight * Math.min(devicePixelRatio || 1, 2))) medir();
  g.setTransform(1, 0, 0, 1, 0, 0);
  caja(0, 0, W, H, "#0a0b0d");
  if (H > W && !modoPC) {
    zonas = [];
    g.setTransform(W / 200, 0, 0, W / 200, 0, H / 2); g.imageSmoothingEnabled = false;
    texto("Gira tu celular", 100, -8, GOLD, true, 2);
  } else {
    if (yo) dibujarMundo();
    g.setTransform(ku, 0, 0, ku, 0, 0); g.imageSmoothingEnabled = false;
    zonas = [];
    if (yo && pantalla === "juego" && J.prep > 0 && J.est) { dibujarPrep(); if (tienda) ventanaTienda(); }
    else if (yo && pantalla === "juego" && J.intro > 0 && J.est) dibujarIntro();
    else if (yo && pantalla === "final") finalPantalla();
    else if (yo && (pantalla === "juego" || pantalla === "ajustes" || pantalla === "mover")) {
      interfaz();
      if (pantalla === "juego") {
        if (inspecto && !modoPC) fichaUnidad();
        if (tienda) ventanaTienda();
        if (marcador) tabla();
        dibujarAyuda();
      }
    }
    menus();
  }
}
function listo() {
  medir(); pintarMapa(); decorado();
  pantalla = "inicio";
  const c = new URLSearchParams(location.search).get("sala");
  if (c) { codigoLink = limpio(c).toUpperCase().slice(0, 4); pantalla = "unirse"; if (window.Cuenta) Cuenta.listo.then(u => { if (u && codigoLink.length === 4 && red.modo === "solo") unirse(codigoLink, miNombre()); }); }
  // un reloj aparte mantiene la sala viva aunque el anfitrion cambie de pestana
  try { new Worker(URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),40)"]))).onmessage = () => { if (document.hidden) avanzar(); }; } catch (_) {}
  requestAnimationFrame(cuadro);
}
g.fillStyle = "#fff"; g.font = "16px sans-serif"; g.fillText("Cargando...", 20, 30);
// para pruebas
window.SA = { get J() { return J; }, get yo() { return yo; }, get red() { return red; }, get pantalla() { return pantalla; }, get zonas() { return zonas; }, fx, pedir, pedirSala };
if (pendientes === 0) listo();   // por si las imagenes cargaron antes que este archivo
