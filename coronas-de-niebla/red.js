// Coronas de Niebla: sala de amigos y partida en linea (PeerJS).
// Manda el que crea la sala: su equipo calcula la partida, los demas mandan ordenes y reciben fotos.
"use strict";

/* servidores de conexion: los mismos de Juegos Amigos */
const TURN=[{urls:['turn:free.expressturn.com:3478','turn:free.expressturn.com:3478?transport=tcp'],username:'000000002111826771',credential:'K/M7/4CQlshGBnzTsL8N0XkLVp4='}];
const PEER_OPTS = { config: { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }, { urls: "stun:stun.cloudflare.com:3478" }, ...TURN] } };
if (location.hash === "#relay") PEER_OPTS.config.iceTransportPolicy = "relay"; // para probar que el repetidor funciona
const PREFIJO = "coronas-niebla-", VERSION = 2;

const red = {
  modo: "solo", peer: null, conn: null, conns: new Map(), sala: null, pid: "h", jugando: false,
  eventos: [], envio: 0, ultimoDato: 0, completo: true, cache: null, intentos: 0,
};

const limpio = s => String(s || "").normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/[<>&"'`]/g, "").trim().slice(0, 12);
function guarda(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin guardado */ } }
function lee(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
function miFicha() {
  let f = lee("coronas_ficha");
  if (!f) guarda("coronas_ficha", f = Math.random().toString(36).slice(2, 12));
  return f;
}
function salaGuardada() {
  try { const s = JSON.parse(lee("coronas_sala")); return Date.now() - s.t < 7200000 ? s.code : ""; } catch (e) { return ""; }
}

// ------------------------------------------------------------ conexion
function cargarPeer() {
  return window.Peer ? Promise.resolve() : new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
    s.onload = ok; s.onerror = () => mal(new Error("sin internet"));
    document.head.appendChild(s);
  });
}
function cerrarRed() {
  if (window.Cuenta) Cuenta.sala("coronas-de-niebla", "");
  const p = red.peer;
  Object.assign(red, { modo: "solo", peer: null, conn: null, sala: null, pid: "h", jugando: false, intentos: 0 });
  red.conns.clear(); red.eventos.length = 0;
  if (p) p.destroy();
}
function estadoSala(txt) { const e = $("#salaEstado"); if (e) e.textContent = txt || ""; }

async function crearSala(intento = 0) {
  cerrarRed();
  red.modo = "host";
  estadoSala("Creando la sala…");
  try { await cargarPeer(); } catch (e) { red.modo = "solo"; return estadoSala("No hay internet"); }
  if (red.modo !== "host" || red.peer) return;
  const code = Array.from({ length: 4 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.random() * 31 | 0]).join("");
  const p = red.peer = new Peer(PREFIJO + code, PEER_OPTS);
  p.on("open", () => {
    if (red.peer !== p) return;
    red.sala = { code, mapa: CFG.mapa, fase: "sala", puestos: Array(MAPAS[CFG.mapa].jug).fill(null) };
    red.sala.puestos[0] = { pid: "h", nombre: miNombre(), raza: CFG.raza, bot: false, bando: 0 };
    if (window.Cuenta) Cuenta.sala("coronas-de-niebla", code);
    estadoSala(""); pintarSala();
  });
  p.on("error", e => {
    if (red.peer !== p || red.sala) return;
    if (e.type === "unavailable-id" && intento < 3) crearSala(intento + 1);
    else { cerrarRed(); estadoSala("No se pudo crear la sala"); }
  });
  p.on("disconnected", () => { if (!p.destroyed) p.reconnect(); });
  p.on("connection", c => {
    c.on("data", d => { c.visto = performance.now(); try { alHost(c, d); } catch (e) { console.warn(e); } });
    c.on("close", () => salio(c));
  });
}

async function unirse(code) {
  cerrarRed();
  if (window.Cuenta) Cuenta.sala("coronas-de-niebla", code);
  red.modo = "cliente";
  estadoSala("Entrando a la sala " + code + "…");
  try { await cargarPeer(); } catch (e) { red.modo = "solo"; return estadoSala("No hay internet"); }
  if (red.modo !== "cliente" || red.peer) return;
  conectar(code);
}
function conectar(code) {
  const p = red.peer = new Peer(PEER_OPTS);
  const fallo = txt => {
    if (red.peer !== p || red.conn && red.conn.open) return;
    if (red.jugando) return reconectar(code);
    cerrarRed(); pintarSala(); estadoSala(txt);
  };
  p.on("error", e => fallo(e.type === "peer-unavailable" ? "No existe la sala " + code : "No se pudo conectar"));
  p.on("open", id => {
    red.pid = id;
    const c = red.conn = p.connect(PREFIJO + code, { reliable: true });
    c.on("open", () => {
      red.intentos = 0; red.ultimoDato = performance.now();
      c.send({ k: "hola", v: VERSION, nombre: miNombre(), raza: CFG.raza, ficha: miFicha() });
      guarda("coronas_sala", JSON.stringify({ code, t: Date.now() }));
      const vivo = setInterval(() => { if (red.conn !== c || !c.open) clearInterval(vivo); else c.send({ k: "aqui" }); }, 2000);
    });
    c.on("data", d => { red.ultimoDato = performance.now(); try { alCliente(d, code); } catch (e) { console.warn(e); } });
    c.on("close", () => { if (red.peer === p) { if (red.jugando) reconectar(code); else { cerrarRed(); pintarSala(); estadoSala("Se cortó la conexión con la sala"); } } });
  });
  setTimeout(() => fallo("La sala no responde"), 15000);
}
// en plena partida: se vuelve a entrar sin perder la pantalla
function reconectar(code) {
  if (red.modo !== "cliente" || !red.jugando) return;
  if (++red.intentos > 8) { terminarEnLinea("Se perdió la conexión con el anfitrión"); return; }
  mensaje("Reconectando… (" + red.intentos + ")");
  const p = red.peer; red.peer = null; red.conn = null;
  if (p) p.destroy();
  red.ultimoDato = performance.now();
  setTimeout(() => { if (red.modo === "cliente" && red.jugando && !red.peer) conectar(code); }, 1500);
}
function terminarEnLinea(txt) {
  cerrarRed();
  salirAlMenu();
  abrirVentana("Partida en línea", `<p>${txt}</p>`, false);
}

// ------------------------------------------------------------ anfitrion: sala
const bandos = () => red.sala.puestos.length;
const bandoLibre = () => [...red.sala.puestos.keys()].find(b => !red.sala.puestos.some(s => s && s.bando === b)) ?? 0;
function publicarSala() {
  for (const c of red.conns.values()) if (c.open) c.send({ k: "sala", sala: red.sala, tu: c.peer });
  pintarSala();
}
function alHost(c, d) {
  if (!d || typeof d !== "object" || !red.sala) return;
  const sala = red.sala, P = sala.puestos;
  if (d.k === "hola") {
    const no = razon => { c.send({ k: "no", razon }); setTimeout(() => c.close(), 500); };
    if (d.v !== VERSION) return no("Tienen versiones distintas del juego: recarguen la página");
    const ficha = String(d.ficha || "").slice(0, 24);
    // vuelve alguien que ya estaba (si el otro sigue vivo es otra pestaña, no el mismo)
    const i = P.findIndex(s => s && !s.bot && s.ficha === ficha && !(red.conns.has(s.pid) && performance.now() - red.conns.get(s.pid).visto < 5000));
    const ido = P.findIndex(s => s && s.ido && s.ficha === ficha);
    const vuelve = sala.fase === "juego" && ido >= 0 ? ido : i;
    if (vuelve >= 0) {
      const s = P[vuelve], vieja = red.conns.get(s.pid);
      if (vieja && vieja !== c) { red.conns.delete(s.pid); vieja.close(); }
      s.pid = c.peer; s.bot = false; s.ido = false; red.conns.set(c.peer, c);
      if (sala.fase === "juego") {
        const j = G.jug[s.jugador]; j.bot = false;
        c.send({ k: "empieza", cfg: G.cfg, yo: s.jugador });
        red.completo = true;
        aviso(-1, s.nombre + " volvió a la partida", 0, 0, "bien");
      }
      return publicarSala();
    }
    if (sala.fase !== "sala") return no("La partida ya empezó");
    const libre = P.findIndex(s => !s), bot = P.findIndex(s => s && s.bot), j = libre >= 0 ? libre : bot;
    if (j < 0) return no("La sala está llena");
    P[j] = null;
    P[j] = { pid: c.peer, ficha, nombre: limpio(d.nombre) || "Jugador", raza: d.raza in RAZAS ? d.raza : "bastion", bot: false, bando: bandoLibre() };
    red.conns.set(c.peer, c);
    return publicarSala();
  }
  if (!red.conns.has(c.peer) || d.k === "aqui") return;
  const s = P.find(s => s && s.pid === c.peer);
  if (!s) return;
  if (d.k === "adios") return salio(c);
  if (d.k === "c") { if (sala.fase === "juego" && G && !G.fin) ejecutar(s.jugador, d.c, d.a); }
  else if (sala.fase === "sala") {
    if (d.k === "raza" && (d.v in RAZAS || d.v === "azar")) s.raza = d.v;
    else if (d.k === "bando") s.bando = (s.bando + 1) % bandos();
    publicarSala();
  }
}
function salio(c) {
  if (red.modo !== "host" || red.conns.get(c.peer) !== c) return;
  red.conns.delete(c.peer);
  const i = red.sala.puestos.findIndex(s => s && s.pid === c.peer);
  if (i < 0) return;
  const s = red.sala.puestos[i];
  if (red.sala.fase === "sala") red.sala.puestos[i] = null;
  else {
    // la computadora cuida su reino hasta que vuelva
    s.bot = true; s.ido = true;
    const j = G && G.jug[s.jugador];
    if (j && j.vivo) { j.bot = true; for (const h of misHeroes(j.id)) h.auto = true; aviso(-1, s.nombre + " se desconectó: la computadora cuida su reino", 0, 0); }
  }
  publicarSala();
}
setInterval(() => {
  const ahora = performance.now();
  if (red.modo === "host") for (const c of [...red.conns.values()]) if (ahora - c.visto > 20000) { salio(c); c.close(); }
  if (red.modo === "cliente" && red.jugando && red.conn && red.conn.open && ahora - red.ultimoDato > 8000) {
    mensaje("El anfitrión no responde. ¿Tiene el juego abierto en pantalla?");
    if (ahora - red.ultimoDato > 25000) reconectar(salaGuardada());
  }
}, 2000);

// ------------------------------------------------------------ anfitrion: empezar
function empezarEnLinea() {
  const sala = red.sala, lista = sala.puestos.filter(Boolean);
  if (lista.length < 2) return estadoSala("Falta al menos un rival: invita a alguien o agrega un bot");
  if (new Set(lista.map(s => s.bando)).size < 2) return estadoSala("Todos están en el mismo bando: cambia alguno");
  const azar = () => ORDEN_RAZAS[Math.random() * 4 | 0];
  let n = 0;
  const jugadores = lista.map((s, i) => ({ raza: s.raza === "azar" ? azar() : s.raza, bot: s.bot, nivel: s.bot ? s.nivel : 1, equipo: s.bando, nombre: s.bot ? "Bot " + ++n : s.nombre }));
  lista.forEach((s, i) => s.jugador = i);
  sala.fase = "juego";
  const cfg = { mapa: sala.mapa, jugadores, semilla: Math.random() * 1e9 | 0 };
  crearPartida(cfg);
  red.jugando = true; red.completo = true; red.eventos.length = 0;
  publicarSala();
  for (const s of lista) { const c = red.conns.get(s.pid); if (c) c.send({ k: "empieza", cfg, yo: s.jugador }); }
  entrarEnPartida(0);
}
function volverASala() {
  if (red.modo !== "host") return;
  const sala = red.sala;
  sala.fase = "sala"; red.jugando = false;
  sala.puestos = sala.puestos.map(s => s && !s.ido ? s : null);
  for (const c of red.conns.values()) if (c.open) c.send({ k: "volver" });
  salirAlMenu(true); abrirSala(); publicarSala();
}

// ------------------------------------------------------------ las ordenes de los invitados
// en el invitado, cada accion del juego se manda al anfitrion en vez de hacerse aqui
const RESPUESTA = {
  ordenaU: () => { }, mover: () => { }, cancelar: () => { }, demoler: () => { }, salirMadriguera: () => { }, alarmaMilicia: () => { }, rendirse: () => { },
  vender: () => { }, soltar: () => { }, ponReunion: () => { }, ponAuto: () => { },
  encolar: () => true, comprar: () => true, contratarMerc: () => true, contratarHeroe: () => true, aprender: () => true,
  usarObjeto: () => "", lanzar: () => "",
  mandarRecoger: (u, obj, arbol) => {
    const j = jug(u);
    if (arbol >= 0) return j.raza === "cripta" ? u.rol === "melee" : u.rol === "obrero";
    if (u.rol !== "obrero") return false;
    if (j.raza !== "cripta" && j.raza !== "bosque") return true;
    const pozo = obj.k === "b" ? obj : ent(obj.pozo);
    return !!(pozo && pozo.o === u.o) || obj.k === "m" && !obj.pozo;
  },
  construir: (u, tipo, tx, ty) => {
    const d = ROLES_E[tipo], falta = requisito(u.o, tipo);
    if (falta) { aviso(u.o, falta); return false; }
    if (!sitioValido(u.o, tipo, tx, ty)) { aviso(u.o, "Ahí no se puede construir"); return false; }
    return puedePagar(u.o, d.oro, d.mad);
  },
};
for (const nombre in RESPUESTA) {
  const original = window[nombre];
  window[nombre] = (...a) => {
    if (red.modo !== "cliente" || !red.jugando) return original(...a);
    if (red.conn && red.conn.open) red.conn.send({ k: "c", c: nombre, a: a.map(v => v && v.k !== undefined && v.id !== undefined ? { $e: v.id } : v === undefined ? null : v) });
    return RESPUESTA[nombre](...a);
  };
}
const ORDENES = ["nada", "mover", "amover", "atacar", "hold", "patrulla", "obra", "guarecer", "objeto", "seguir", "recoger"];
function ejecutar(p, c, args) {
  if (!(c in RESPUESTA) || !Array.isArray(args)) return;
  const a = args.map(v => v && typeof v === "object" && "$e" in v ? ent(v.$e) : v);
  const mio = e => e && e.o === p && !e.muerto;
  const punto = v => v && Number.isFinite(v.x) && Number.isFinite(v.y);
  switch (c) {
    case "ordenaU": { const [u, o, cola] = a; if (mio(u) && u.k === "u" && o && ORDENES.includes(o.t) && ["x", "y", "ox", "oy"].every(k => o[k] === undefined || Number.isFinite(o[k]))) ordenaU(u, o, !!cola); break; }
    case "mover": { const [ids, x, y, atk, cola] = a; if (Array.isArray(ids) && Number.isFinite(x) && Number.isFinite(y)) mover(ids.filter(id => mio(ent(id))), x, y, !!atk, !!cola); break; }
    case "mandarRecoger": { const [u, obj, arbol, cola] = a; if (mio(u) && (arbol >= 0 ? G.t[arbol] === T_ARBOL : obj)) mandarRecoger(u, obj, arbol >= 0 ? arbol : -1, !!cola); break; }
    case "construir": { const [u, tipo, tx, ty, cola] = a; if (mio(u) && u.rol === "obrero" && tipo in ROLES_E && Number.isInteger(tx) && Number.isInteger(ty)) construir(u, tipo, tx, ty, !!cola); break; }
    case "encolar": { const [e, clase, q] = a; if (mio(e) && e.k === "b" && e.obra >= 1 && colaValida(e, p, clase, q)) encolar(e, clase, q); break; }
    case "cancelar": { const [e, i] = a; if (mio(e) && Number.isInteger(i)) cancelar(e, i); break; }
    case "demoler": case "salirMadriguera": if (mio(a[0]) && a[0].k === "b") (c === "demoler" ? demoler : salirMadriguera)(a[0]); break;
    case "alarmaMilicia": if (G.jug[p].raza === "bastion") alarmaMilicia(p, !!a[1]); break;
    case "rendirse": rendirse(p); break;
    case "comprar": { const [, sitio, k] = a; const lista = sitio && sitio.k === "b" ? mio(sitio) && sitio.tipo === "tienda" && TIENDA_BASE : sitio && sitio.tipo === "mercader" && TIENDA_MERCADER; if (lista && lista.includes(k)) comprar(p, sitio, k); break; }
    case "contratarMerc": { const [, sitio, tipo] = a; if (sitio && sitio.tipo === "mercenarios" && MERCENARIOS.includes(tipo)) contratarMerc(p, sitio, tipo); break; }
    case "contratarHeroe": { const [, sitio, clave] = a; if (sitio && sitio.tipo === "taberna" && HEROES_TABERNA.includes(clave)) contratarHeroe(p, sitio, clave); break; }
    case "vender": case "soltar": { const [u, i] = a; if (mio(u) && u.hero && u.inv[i]) (c === "vender" ? vender : soltar)(u, i); break; }
    case "usarObjeto": { const [u, i] = a; if (mio(u) && u.hero && u.inv[i] && OBJETOS[u.inv[i].k].uso) { const err = usarObjeto(u, i); if (err) aviso(p, err); } break; }
    case "lanzar": { const [u, i, obj] = a; if (mio(u) && u.hero && [0, 1, 2, 3].includes(i)) { const err = lanzar(u, i, obj && (obj.id || punto(obj)) ? obj : null); if (err) aviso(p, err); } break; }
    case "aprender": { const [u, i] = a; if (mio(u) && u.hero && [0, 1, 2, 3].includes(i)) aprender(u, i); break; }
    case "ponReunion": { const [b, r] = a; if (mio(b) && b.k === "b" && punto(r)) ponReunion(b, { x: r.x, y: r.y, id: r.id | 0, arbol: Number.isInteger(r.arbol) ? r.arbol : undefined }); break; }
    case "ponAuto": if (mio(a[0])) ponAuto(a[0]); break;
  }
}
function colaValida(e, p, clase, q) {
  const raza = G.jug[p].raza;
  if (clase === "u") return (ENTRENA[e.tipo] || []).some(rol => raza + "." + rol === q);
  if (clase === "h") return e.tipo === "altar" && RAZAS[raza].heroes.includes(q);
  if (clase === "r") return e.tipo === "altar" && G.jug[p].caidos.some(h => h.id === q) && !misEdificios(p).some(b => b.cola.some(c => c.clase === "r" && c.q === q));
  if (clase === "mej") return q in MEJORAS && MEJORAS[q].ed === e.tipo;
  return clase === "tier" && e.tipo === "sede";
}

// ------------------------------------------------------------ fotos de la partida (del anfitrion a los demas)
// lo que cambia a cada rato viaja aparte y corto; el resto solo cuando cambia
const MOVIL = new Set(["id", "x", "y", "hp", "mana", "anda", "atk", "golpe", "mira"]);
const INTERNO = new Set(["camino", "claveCamino", "repensar", "cdA", "anim", "objetivo", "dentroT", "ayuda"]);
const d1 = v => Math.round(v * 10) / 10;
function redondea(k, v) {
  if (k === "tic" || k === "seg" || k === "llego") return undefined;
  if (typeof v !== "number") return v;
  return k === "t" ? Math.ceil(v) : Math.round(v * 100) / 100;
}
function datosDe(e) {
  const o = {};
  for (const k in e) if (!MOVIL.has(k) && !INTERNO.has(k)) o[k] = e[k];
  if (e.cds) { o.cds = {}; for (const k in e.cds) o.cds[k] = Math.max(0, Math.ceil(e.cds[k])); }
  if (e.vidaT !== undefined) o.vidaT = Math.ceil(e.vidaT);
  return JSON.stringify(o, redondea);
}
const moverDe = e => [e.id, d1(e.x), d1(e.y), Math.ceil(e.hp), e.mana === undefined ? 0 : e.mana | 0, e.anda > 0 ? 1 : 0, e.atk > 0 ? Math.round(e.atk * 100) / 100 : 0, e.golpe > 0 ? 1 : 0, e.mira || 1];
const jugadorDe = j => JSON.stringify({ id: j.id, oro: j.oro | 0, mad: j.mad | 0, mej: j.mej, vivo: j.vivo, primerHeroe: j.primerHeroe, stats: { oro: j.stats.oro | 0, mad: j.stats.mad | 0, bajas: j.stats.bajas, perdidas: j.stats.perdidas }, caidos: j.caidos.map(h => ({ id: h.id, hero: h.hero, lv: h.lv })) });

function foto() {
  if (red.completo) { red.cache = { d: new Map(), m: new Map(), j: [], talados: 0 }; }
  const C = red.cache, s = { k: "s", t: d1(G.t_), d: [], m: [], fuera: [] };
  if (red.completo) { s.todo = 1; s.mapa = Array.from(G.t).join(""); C.talados = G.talados.length; red.completo = false; }
  else if (G.talados.length > C.talados) { s.talados = G.talados.slice(C.talados); C.talados = G.talados.length; }
  const vistos = new Set();
  for (const e of G.ents) {
    if (e.muerto) continue;
    vistos.add(e.id);
    const d = datosDe(e);
    if (C.d.get(e.id) !== d) { C.d.set(e.id, d); s.d.push([e.id, d]); C.m.delete(e.id); }
    const m = moverDe(e), ms = m.join();
    if (C.m.get(e.id) !== ms) { C.m.set(e.id, ms); s.m.push(m); }
  }
  for (const id of C.d.keys()) if (!vistos.has(id)) { s.fuera.push(id); C.d.delete(id); C.m.delete(id); }
  G.jug.forEach((j, i) => { const d = jugadorDe(j); if (C.j[i] !== d) { C.j[i] = d; (s.j || (s.j = [])).push(d); } });
  s.b = G.balas.map(b => [d1(b.x), d1(b.y), d1(b.tx ?? b.x), d1(b.ty ?? b.y), b.v, b.color, b.gordo ? 1 : 0, b.arco ? 1 : 0]);
  s.z = G.zonas.map(z => ({ x: z.x, y: z.y, r: z.r, color: z.color }));
  s.suelo = G.suelo; s.ojos = G.ojos; s.fin = G.fin;
  s.ev = red.eventos.splice(0);
  return s;
}
function difundir(ya) {
  if (red.modo !== "host" || !red.jugando || !G) return;
  const ahora = performance.now();
  if (!ya && ahora - red.envio < (G.jug.length > 8 ? 250 : G.jug.length > 4 ? 160 : 100)) return;
  const abiertas = [...red.conns.values()].filter(c => c.open);
  // si a alguien se le acumulan datos se espera: los cambios viajan en la siguiente foto
  if (!ya && abiertas.some(c => c.dataChannel && c.dataChannel.bufferedAmount > 400000)) return;
  red.envio = ahora;
  if (!abiertas.length) { red.eventos.length = 0; red.completo = true; return; }
  const s = foto();
  for (const c of abiertas) c.send(s);
}

// ------------------------------------------------------------ invitado: la partida es un reflejo
function alCliente(d, code) {
  if (d.k === "no") { const razon = String(d.razon); if (red.jugando) return terminarEnLinea(razon); cerrarRed(); pintarSala(); return estadoSala(razon); }
  if (d.k === "sala") { red.sala = d.sala; red.pid = d.tu; if (!red.jugando) { estadoSala(""); pintarSala(); } return; }
  if (d.k === "volver") { red.jugando = false; salirAlMenu(true); abrirSala(); return; }
  if (d.k === "cerrada") guarda("coronas_sala", "");
  if (d.k === "cerrada") return red.jugando ? terminarEnLinea("El anfitrión cerró la partida") : (cerrarRed(), pintarSala(), estadoSala("El anfitrión cerró la sala"));
  if (d.k === "empieza") {
    const volvia = red.jugando;
    red.jugando = false; // crearPartida usa las mismas acciones: aqui se hacen de verdad
    const antes = volvia && { x: V.x, y: V.y };
    crearPartida(d.cfg);
    G.ents = []; G.porId = new Map(); G.occ.fill(0); G.nueva = true;
    red.jugando = true;
    entrarEnPartida(d.yo);
    if (antes) { V.x = antes.x; V.y = antes.y; G.nueva = false; }
    return;
  }
  if (d.k === "s" && red.jugando && G) aplicarFoto(d);
}
function aplicarFoto(s) {
  G.t_ = s.t;
  if (s.todo) {
    G.ents = []; G.porId = new Map(); G.occ.fill(0);
    for (let i = 0; i < G.t.length; i++) { const t = +s.mapa[i]; if (G.t[i] !== t) { G.t[i] = t; G.cambiosMapa.push(i); } }
  } else if (s.talados) for (const a of s.talados) quitarArbol(a);
  if (s.fuera.length) {
    const fuera = new Set(s.fuera);
    for (const id of fuera) { const e = G.porId.get(id); if (e) { if (e.k !== "u") ocupar(e, 0); G.porId.delete(id); } }
    G.ents = G.ents.filter(e => !fuera.has(e.id));
    // una mina vuelve a estorbar cuando le quitan el pozo
    for (const e of G.ents) if (e.k === "m") ocupar(e, e.id);
  }
  for (const [id, texto] of s.d) {
    let e = G.porId.get(id);
    const datos = JSON.parse(texto);
    if (!e) { e = Object.assign({ id, x: null, y: 0, hp: 1, mana: 0, anda: 0, atk: 0, golpe: 0, mira: 1 }, datos); G.porId.set(id, e); G.ents.push(e); }
    else { for (const k in e) if (!MOVIL.has(k) && !(k in datos) && k !== "tx" && k !== "ty" && k !== "px" && k !== "py") delete e[k]; Object.assign(e, datos); }
    if (e.k !== "u") ocupar(e, e.id);
  }
  for (const [id, x, y, hp, mana, anda, atk, golpe, mira] of s.m) {
    const e = G.porId.get(id);
    if (!e) continue;
    // px,py es el destino del movimiento suave (tx,ty ya son la casilla de los edificios)
    if (e.x === null || Math.hypot(e.x - x, e.y - y) > 40 || e.k !== "u") { e.x = x; e.y = y; }
    e.px = x; e.py = y; e.hp = hp; e.mana = mana; e.anda = anda ? .2 : 0; e.mira = mira;
    if (atk > e.atk || atk === 0) e.atk = atk;
    if (golpe) e.golpe = .14;
  }
  if (s.j) for (const texto of s.j) { const d = JSON.parse(texto); Object.assign(G.jug[d.id], d); }
  G.balas = s.b.map(([x, y, tx, ty, v, color, gordo, arco]) => ({ x, y, tx, ty, v, color, gordo, arco }));
  G.zonas = s.z; G.suelo = s.suelo; G.ojos = s.ojos; G.fin = s.fin;
  G.ev.push(...s.ev);
  if (G.nueva && s.todo) { G.nueva = false; const b = G.jug[V.yo].base; centrar(b.x, b.y); }
}
// entre foto y foto, mover suave
function espejoPaso(dt) {
  if (G.fin) return;
  G.t_ += dt;
  const k = Math.min(1, dt * 12);
  for (const e of G.ents) {
    if (e.k === "u" && e.px !== undefined) { e.x += (e.px - e.x) * k; e.y += (e.py - e.y) * k; }
    if (e.atk > 0) e.atk -= dt;
    if (e.golpe > 0) e.golpe -= dt;
  }
  for (const b of G.balas) { const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy) || 1, p = Math.min(d, b.v * dt); b.x += dx / d * p; b.y += dy / d * p; }
}

// ------------------------------------------------------------ si el anfitrion minimiza, la partida sigue
let ultimoLatido = 0;
function latido() {
  const ahora = performance.now(), dt = Math.min(2, (ahora - ultimoLatido) / 1000);
  ultimoLatido = ahora;
  if (!document.hidden || red.modo !== "host" || !red.jugando || !G || G.fin) return;
  for (let t = dt; t > .025; t -= .05) paso(.05);
  red.eventos.push(...G.ev); G.ev.length = 0; if (red.eventos.length > 400) red.eventos.splice(0, red.eventos.length - 400);
  difundir(!!G.fin);
}
try {
  const w = new Worker(URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),100)"], { type: "text/javascript" })));
  w.onmessage = () => { try { latido(); } catch (e) { console.warn(e); } };
} catch (e) { setInterval(latido, 250); }
document.addEventListener("visibilitychange", () => { ultimoLatido = performance.now(); });
addEventListener("beforeunload", e => { if (red.modo === "host" && red.conns.size) e.preventDefault(); });
addEventListener("pagehide", () => {
  if (red.modo === "host") for (const c of red.conns.values()) { if (c.open) c.send({ k: "cerrada" }); }
});

// ------------------------------------------------------------ pantalla de la sala
function miNombre() { return (window.Cuenta && Cuenta.nombre() && limpio(Cuenta.nombre())) || limpio(lee("coronas_nombre")) || "Jugador"; }
function abrirSala() { $("#sala").hidden = false; pintarSala(); }
function salirSala() {
  if (red.modo === "cliente" && red.conn && red.conn.open) red.conn.send({ k: "adios" });
  if (red.modo === "host") for (const c of red.conns.values()) if (c.open) c.send({ k: "cerrada" });
  const p = red.peer;
  red.peer = null; // lo cierra un instante despues para que el aviso alcance a salir
  cerrarRed();
  if (p) setTimeout(() => p.destroy(), 300);
}
function cerrarPantallaSala() { salirSala(); $("#sala").hidden = true; estadoSala(""); }
function enlaceSala() { return location.origin + location.pathname + "?sala=" + red.sala.code; }

function pintarSala() {
  const c = $("#salaCuerpo");
  if ($("#sala").hidden) return;
  const sala = red.sala;
  if (!sala) {
    const previa = salaGuardada(), pedida = (new URLSearchParams(location.search).get("sala") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    c.innerHTML = `<div class="col">
      <label>Tu nombre <input id="sNombre" maxlength="12" autocomplete="off"></label>
      <button class="btn" id="sCrear">Crear una sala</button>
      <div class="sala-o">o entra a la de un amigo</div>
      <div class="sala-entrar"><input id="sCodigo" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="Código"><button class="btn" id="sEntrar">Entrar</button></div>
      ${previa && previa !== pedida ? `<button class="btn sec" id="sVolver">Volver a la sala ${previa}</button>` : ""}</div>`;
    const nom = $("#sNombre"); nom.value = limpio(lee("coronas_nombre"));
    nom.oninput = () => guarda("coronas_nombre", nom.value);
    $("#sCodigo").value = pedida;
    $("#sCrear").onclick = () => { iniciarAudio(); crearSala(); };
    $("#sEntrar").onclick = () => { iniciarAudio(); const v = $("#sCodigo").value.toUpperCase().trim(); if (v.length === 4) unirse(v); else estadoSala("El código tiene 4 letras"); };
    if ($("#sVolver")) $("#sVolver").onclick = () => { iniciarAudio(); unirse(previa); };
    return;
  }
  const host = red.modo === "host", P = sala.puestos;
  let color = 0;
  const filas = P.map((s, i) => {
    if (!s) return `<div class="puesto vacio"><i></i><span>Libre</span>${host ? `<button class="btn sec" data-bot="${i}">+ Bot</button>` : "<span></span>"}</div>`;
    const yo = s.pid === red.pid, puede = yo || host && s.bot;
    return `<div class="puesto${yo ? " yo" : ""}"><i style="background:${COLORES[color++]}"></i><span>${s.bot ? "Bot" : s.nombre}${yo ? " (tú)" : ""}</span>
      <select data-raza="${i}" ${puede ? "" : "disabled"}><option value="azar">Raza al azar</option>${ORDEN_RAZAS.map(k => `<option value="${k}">${RAZAS[k].n}</option>`).join("")}</select>
      ${s.bot ? `<select data-nivel="${i}" ${host ? "" : "disabled"}><option value="0">Fácil</option><option value="1">Normal</option><option value="2">Difícil</option></select>` : ""}
      <button class="btn sec" data-bando="${i}" ${yo || host ? "" : "disabled"}>Bando ${"ABCDEFGHIJKL"[s.bando]}</button>
      ${host && !yo ? `<button class="btn peligro" data-quitar="${i}">✖</button>` : ""}</div>`;
  }).join("");
  c.innerHTML = `<div class="sala-codigo">Código <b>${sala.code}</b><button class="btn sec" id="sCopiar">Copiar enlace</button></div>
    <label class="sala-mapa">Mapa <select id="sMapa" ${host ? "" : "disabled"}>${CATEGORIAS.map(([n, nombre]) => `<optgroup label="${nombre}">${Object.keys(MAPAS).filter(k => MAPAS[k].jug === n).map(k => `<option value="${k}">${MAPAS[k].n} (hasta ${n})</option>`).join("")}</optgroup>`).join("")}</select></label>
    ${host && P.length > 2 ? `<div class="fila-botones"><button class="btn sec" id="sLlenar">Llenar con bots</button><button class="btn sec" id="sDos">Dos equipos</button><button class="btn sec" id="sLibre">Todos contra todos</button></div>` : ""}
    ${filas}
    <p class="sala-nota">Los del mismo bando son aliados. ${host ? "Tu equipo mueve la partida: no cierres ni minimices el juego." : "Espera a que el anfitrión empiece."}</p>
    ${host ? `<button class="btn grande" id="sEmpezar">¡A la batalla!</button>` : ""}`;
  $("#sCopiar").onclick = () => {
    const u = enlaceSala();
    if (navigator.clipboard) navigator.clipboard.writeText(u).then(() => estadoSala("Enlace copiado: pásalo por WhatsApp"), () => estadoSala(u));
    else estadoSala(u);
  };
  const mapa = $("#sMapa"); mapa.value = sala.mapa;
  mapa.onchange = () => {
    const n = MAPAS[mapa.value].jug, gente = P.filter(s => s && !s.bot), bots = P.filter(s => s && s.bot);
    if (gente.length > n) { mapa.value = sala.mapa; return estadoSala("Ese mapa es para " + n + " y son más"); }
    const q = gente.concat(bots).slice(0, n);
    sala.mapa = CFG.mapa = mapa.value; sala.puestos = Array.from({ length: n }, (_, i) => q[i] || null); publicarSala();
  };
  if ($("#sLlenar")) {
    $("#sLlenar").onclick = () => { P.forEach((s, i) => { if (!s) P[i] = { pid: "bot" + i, raza: "azar", bot: true, nivel: 0, bando: bandoLibre() }; }); publicarSala(); };
    $("#sDos").onclick = () => { const q = P.filter(Boolean); q.forEach((s, i) => s.bando = i < q.length / 2 ? 0 : 1); publicarSala(); };
    $("#sLibre").onclick = () => { P.forEach((s, i) => { if (s) s.bando = i; }); publicarSala(); };
  }
  c.querySelectorAll("[data-raza]").forEach(el_ => {
    const s = P[+el_.dataset.raza]; el_.value = s.raza;
    el_.onchange = () => { if (s.pid === red.pid) CFG.raza = el_.value === "azar" ? CFG.raza : el_.value; if (host) { s.raza = el_.value; publicarSala(); } else red.conn.send({ k: "raza", v: el_.value }); };
  });
  c.querySelectorAll("[data-nivel]").forEach(el_ => { const s = P[+el_.dataset.nivel]; el_.value = s.nivel; el_.onchange = () => { s.nivel = +el_.value; publicarSala(); }; });
  c.querySelectorAll("[data-bando]").forEach(b => b.onclick = () => { if (host) { const s = P[+b.dataset.bando]; s.bando = (s.bando + 1) % bandos(); publicarSala(); } else red.conn.send({ k: "bando" }); });
  c.querySelectorAll("[data-bot]").forEach(b => b.onclick = () => { P[+b.dataset.bot] = { pid: "bot" + b.dataset.bot, raza: "azar", bot: true, nivel: 0, bando: bandoLibre() }; publicarSala(); });
  c.querySelectorAll("[data-quitar]").forEach(b => b.onclick = () => {
    const i = +b.dataset.quitar, s = P[i], con = red.conns.get(s.pid);
    P[i] = null;
    if (con) { red.conns.delete(s.pid); con.send({ k: "no", razon: "Te sacaron de la sala" }); setTimeout(() => con.close(), 500); }
    publicarSala();
  });
  if (host) $("#sEmpezar").onclick = () => { iniciarAudio(); empezarEnLinea(); };
}
