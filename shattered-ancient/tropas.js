// Shattered Ancient: habilidades de los monstruos, la tropa dominada, la seleccion, la camara y las explicaciones
"use strict";

// ------------------------------------------------------------ habilidades de los monstruos (pas = actua sola)
const hb = (n, ic, d, extra) => Object.assign({ n, ic, d, pas: true }, extra);
const activa = (n, ic, cd, r, d, id) => ({ n, ic, d, pas: false, cd, r, id });
const HAB_NEUTRAL = {
  slime: [hb("Viscoso", [4, 17], "Sus golpes frenan un 25%")],
  crab: [hb("Caparazon", [3, 7], "Tiene 6 de armadura extra")],
  bat: [hb("Chupasangre", [6, 1], "Se cura con el 60% de lo que muerde. De noche ataca 35% mas rapido")],
  snake: [hb("Escurridiza", [0, 16], "Esquiva el 30% de los golpes")],
  skeleton: [hb("Huesos", [0, 2], "Al morir revienta y hace 60 de dano")],
  spinner: [activa("Telarana", [5, 7], 10, 60, "Atrapa 1.2 s y hace 40 de dano", "telarana"), hb("Veneno", [4, 10], "Sus mordidas envenenan. De noche ataca 35% mas rapido")],
  crabR: [activa("Pinzazo", [13, 6], 9, 30, "Aturde 1 s y hace 60 de dano", "pinza"), hb("Caparazon", [3, 7], "Tiene 6 de armadura extra")],
  brute: [activa("Porrazo", [1, 7], 10, 34, "Golpea alrededor: 80 de dano y frena", "porrazo"), hb("Enfurecido", [0, 23], "Bajo 40% de vida ataca 50% mas rapido")],
  scorpio: [activa("Aguijon", [4, 10], 9, 90, "Dardo que envenena 4 s", "aguijon"), hb("Ponzona", [3, 24], "Sus ataques frenan un 20%")],
  golem: [activa("Roca", [3, 9], 12, 110, "Lanza una roca: 90 de dano y aturde 1.2 s", "roca"), activa("Terremoto", [12, 1], 14, 40, "Sacude el suelo: 70 de dano alrededor", "terremoto"), hb("Piel de piedra", [15, 9], "Armadura y devuelve el 15% del dano")],
  goo: [hb("Pisoton", [3, 9], "Aplasta a todos los que tiene cerca"), hb("Acido", [3, 24], "Deja charcos que queman"), hb("Crias", [4, 17], "Se parte y saca crias al bajar de vida")],
};
const habsDe = u => HAB_NEUTRAL[u.bicho] || [];

function golpeBicho(u, o) {
  if (!u.bicho || estructura(o) || !vivo(o) || inmune(o)) return;
  const f = u.bicho === "slime" ? .25 : u.bicho === "scorpio" ? .2 : 0;
  if (f) { o.freno = Math.max(f, o.tFreno > 0 ? o.freno : 0); o.tFreno = 1.5; }
  if (u.bicho === "bat") chispas(u.x, u.y - 8, "#ff4050", 3);
}
const avisoBicho = (u, i, o) => emit({ e: "bicho", id: u.id, k: u.bicho, i, x: u.x, y: u.y, x2: o.x, y2: o.y });
function muerteBicho(u) {
  if (u.bicho !== "skeleton") return;
  avisoBicho(u, 0, u);
  for (const o of J.u) if (enemigos(u, o) && !estructura(o) && atacable(o) && dist(u, o) - o.r < 30) herir(o, 60, u, { magia: true });
}
// usa la primera habilidad activa que tenga lista y al alcance
function usarBicho(u, o, dt) {
  if (u.bicho === "brute") u.as = u.hp < u.max * .4 ? .5 : 0;
  u.cda = u.cda || [];
  const l = habsDe(u);
  for (let i = 0; i < l.length; i++) {
    const a = l[i];
    u.cda[i] = (u.cda[i] === undefined ? 2 + i * 3 : u.cda[i]) - dt;
    if (a.pas || u.cda[i] > 0 || u.stun > 0 || !o || estructura(o) || dist(u, o) - o.r > a.r) continue;
    u.cda[i] = a.cd; u.tAtq = .36; u.dir = o.x >= u.x ? 1 : -1;
    avisoBicho(u, i, o);
    const alrededor = (dmg, radio, extra) => { for (const e of J.u) if (enemigos(u, e) && !estructura(e) && atacable(e) && dist(u, e) - e.r < radio) { herir(e, dmg, u, { magia: true }); if (extra) extra(e); } };
    if (a.id === "telarana") { if (!inmune(o)) o.raiz = 1.2 * (1 - (o.tenaz || 0)); herir(o, 40, u, { magia: true }); }
    else if (a.id === "pinza") { if (!inmune(o)) { o.stun = Math.max(o.stun, 1 * (1 - (o.tenaz || 0))); o.pend = null; } herir(o, 60, u); }
    else if (a.id === "porrazo") alrededor(80, 36, e => { if (!inmune(e)) { e.freno = .4; e.tFreno = 2; } });
    else if (a.id === "aguijon") disparar(u, o, 30, "#80ff60", { tp: "dardo", veneno: 18, v: 210 });
    else if (a.id === "roca") disparar(u, o, 90, "#a0a0a0", { tp: "roca", v: 170, aturde: 1.2 });
    else if (a.id === "terremoto") { alrededor(70, 44); emit({ e: "temblor", v: .3 }); }
    return true;
  }
  return false;
}

// ------------------------------------------------------------ la tropa que dominas con el casco
const misTropas = h => J.u.filter(u => u.tipo === "tropa" && u.amo === h.id && u.hp > 0);
function dominar(h, p, rango) {
  const sirve = u => (u.tipo === "neutral" || (u.tipo === "creep" && u.team !== h.team)) && !u.jefe && atacable(u);
  const cerca = (p ? J.u.filter(u => sirve(u) && Math.hypot(u.x - p.x, u.y - p.y) < 45 && dist(h, u) - u.r < rango) : J.u.filter(u => sirve(u) && dist(h, u) - u.r < rango))
    .sort((a, b) => (p ? dist(a, p) - dist(b, p) : b.max - a.max));
  const o = cerca[0];
  if (!o) { avisar("No hay monstruo ni tropa que dominar cerca", h); return null; }
  for (const u of misTropas(h)) if (!u.invocado) { u.hp = 0; chispas(u.x, u.y - 8, "#c0a0ff", 14); }   // solo una a la vez
  if (o.tipo === "neutral") for (const n of J.u) if (n.camp === o.camp && n.odio === h) n.odio = null;
  Object.assign(o, { tipo: "tropa", team: h.team, amo: h.id, odio: null, camp: null, orden: null, pend: null, presa: null, max: Math.max(o.max, 600), vel: Math.max(o.vel, 52), cad: o.cad || 1.2, nace: 0 });
  o.hp = o.max;
  return o;
}
function pensarDominado(u, dt) {
  const h = J.heroes.find(h => h.id === u.amo), ord = u.orden || (u.orden = {});
  u.hp = Math.min(u.max, u.hp + 5 * dt);
  if (ord.atacar && (!atacable(ord.atacar) || !enemigos(u, ord.atacar))) ord.atacar = null;
  if (ord.mover) {
    irA(u, ord.mover.x, ord.mover.y, dt);
    if (dist(u, ord.mover) < 4) { ord.mover = null; ord.quieto = true; }
    return;
  }
  // sin orden: pelea contra lo que se acerque; si nadie la mando a un sitio, te sigue
  const o = ord.atacar || cercano(u, ord.quieto ? u.rango + 12 : 70, e => e.tipo !== "neutral" || e.odio === u);
  usarBicho(u, o, dt);
  if (o) { if (enAlcance(u, o)) pegar(u, o); else irA(u, o.x, o.y, dt); }
  else if (!ord.quieto && h && vivo(h) && dist(u, h) > 26) irA(u, h.x - h.dir * 16, h.y + 4, dt);
}

// ------------------------------------------------------------ que tienes seleccionado (solo en tu pantalla)
let seleccion = [];   // vacio = solo tu heroe
const misUnidades = () => [yo, ...misTropas(yo)];
function seleccionados() {
  const l = misUnidades().filter(u => seleccion.includes(u.id));
  return l.length ? l : [yo];
}
function elegirHeroe() { seleccion = [yo.id]; inspecto = 0; fx.libre = null; }
function elegirTodas() { seleccion = misUnidades().map(u => u.id); inspecto = 0; fx.aviso = "Seleccionaste " + seleccion.length + (seleccion.length > 1 ? " unidades" : " unidad (tu heroe)"); fx.tAviso = 2; }
// solo lo que controlas: invocados, dominados e ilusiones
function elegirControladas() {
  const l = misTropas(yo);
  if (!l.length) { fx.aviso = "No tienes tropas controladas"; fx.tAviso = 2; return; }
  seleccion = l.map(u => u.id); inspecto = l[0].id;
}
// Espacio en PC: una vez elige a tu heroe, dos veces seguidas lleva la camara
let ultEspacio = 0;
function teclaHeroe() {
  const t = performance.now(), doble = t - ultEspacio < 400; ultEspacio = t;
  if (modoPC && !doble) { seleccion = [yo.id]; inspecto = 0; } else elegirHeroe();
}
function alternarUnidad() {
  const l = misUnidades(), antes = seleccionados();
  const u = l[antes.length === 1 ? (l.indexOf(antes[0]) + 1) % l.length : 0];
  seleccion = [u.id]; inspecto = u === yo ? 0 : u.id;
  if (l.length === 1) { fx.aviso = "Solo tienes a tu heroe"; fx.tAviso = 2; }
}
// anillo bajo tus unidades seleccionadas
function marcaMias() {
  if (!yo || !misTropas(yo).length) return;
  for (const u of seleccionados()) if (vivo(u)) anilloPx(u.x, u.y - 1, u.r + 6, (u.r + 6) * .45, "#80ff70", 1, 3, -J.t * 4);
}

// ------------------------------------------------------------ en computadora WASD mueve la camara, como en Dota
let relojCamara = 0;
function moverCamara() {
  const ahora = performance.now(), dt = Math.min(.05, (ahora - relojCamara) / 1000);
  relojCamara = ahora;
  if (!modoPC || pantalla !== "juego" || J.intro > 0) return;
  const T_ = ajustes.teclas, v = (a, b) => teclas[T_[a]] || teclas[b] ? 1 : 0;
  const x = v("der", "ArrowRight") - v("izq", "ArrowLeft"), y = v("abajo", "ArrowDown") - v("arriba", "ArrowUp");
  if (!fx.libre) fx.libre = { x: yo.x, y: yo.y - 8 };   // la camara se queda donde la dejas
  if (!x && !y) return;
  const c = fx.libre || { x: yo.x, y: yo.y - 8 }, paso = 300 * ajustes.zoom * dt;
  fx.libre = { x: Math.max(-20, Math.min(MAPW + 20, c.x + x * paso)), y: Math.max(GY0 + 40, Math.min(GY0 + FILAS * T - 40, c.y + y * paso)) };
}

// ------------------------------------------------------------ explicaciones: raton encima, o dedo mantenido
const CIFRA = { escudo: "Escudo", bendicion: "Escudo", curar: "Cura o dana", milagro: "Cura", salto: "Distancia", invis: "Segundos invisible", celeridad: "Velocidad +", guardia: "Dano que evitas" };
function ayudaHab(u, i, nivel) {
  const s = habs(u)[i], n = Math.max(0, (nivel || 0) - 1), tipo = s.cif || CIFRA[s.t] || "Dano";
  if (s.t === "orbe") return { t: s.n + (nivel ? "  (nivel " + nivel + ")" : ""), c: ELEMENTOS[s.orbe].c, l: [s.d, "Cada nivel lo hace mas fuerte"] };
  const pct = s.pct || s.t === "celeridad" || s.t === "guardia";
  const v = s.v.map(x => pct ? Math.round(x * 100) + "%" : x).join(" / ");
  const titulo = s.n + (nivel ? "  (nivel " + nivel + ")" : "  (sin aprender)"), color = i === 3 ? GOLD : WHITE;
  if (s.t === "pasiva") return { t: titulo, c: color, l: [s.d, tipo + ": " + v, "Pasiva: actua sola"] };
  return { t: titulo, c: color, l: [s.d, ...(s.v[0] ? [tipo + ": " + v] : []), "Mana " + s.m[n] + "   Espera " + s.cd[n] + " s"] };
}
function ayudaObjeto(id) {
  const o = OBJETOS[id], l = [...DETALLE[id]];
  if (o.act) l.push("Espera " + o.act.cd + " s");
  return { t: o.n, c: "#ffe080", l };
}
const ayudaBicho = a => ({ t: a.n + (a.pas ? "  (pasiva)" : "  (activa)"), c: "#e6be3c", l: a.pas ? [a.d] : [a.d, "La usa cada " + a.cd + " s"] });
let presion = null;   // dedo mantenido sobre un boton
function partir(s, ancho) {
  const l = [""];
  for (const p of s.split(" ")) { const k = l.length - 1, junto = l[k] ? l[k] + " " + p : p; if (anchoTexto(junto) * .8 > ancho && l[k]) l.push(p); else l[k] = junto; }
  return l;
}
function dibujarAyuda() {
  let f = null, x = 0, y = 0;
  if (presion) {
    if (!presion.ver && performance.now() - presion.t > 420) { presion.ver = true; apunta = null; }
    if (presion.ver) { f = presion.f; x = presion.x; y = presion.y - 20; }
  } else if (raton && modoPC && !rueda && !moviendo && !apunta) {
    const z = zonaEn(raton.x, raton.y, c => c.ayuda);
    if (z) { f = z.ayuda; x = raton.x; y = z.y - (z.r || 0); }
  }
  if (!f) return;
  const a = f(), w = 176, lineas = a.l.flatMap(s => partir(s, w - 12)), h = 17 + lineas.length * 9;
  x = Math.max(4, Math.min(UIW - w - 4, x - w / 2)); y = Math.max(30, y - h - 6);
  panel(x, y, w, h, a.c, "rgba(12,14,12,.97)");
  texto(a.t, x + 6, y + 5, a.c);
  lineas.forEach((s, i) => mini(s, x + 6, y + 16 + i * 9, "#d8dacc", false, .8));
}
