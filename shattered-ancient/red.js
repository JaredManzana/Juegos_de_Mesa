// Shattered Ancient: sala de amigos y juego en linea (PeerJS). Manda el que crea la sala.
"use strict";

/* servidores de conexion: los mismos de Juegos Amigos */
const TURN=[{urls:['turn:free.expressturn.com:3478','turn:free.expressturn.com:3478?transport=tcp'],username:'000000002111826771',credential:'K/M7/4CQlshGBnzTsL8N0XkLVp4='}];
const PEER_OPTS={config:{iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'},...TURN]}};
// claves temporales del servidor intermedio de Cloudflare (cercano); si falla, se usan los de arriba
const CLAVES = "https://claves-juegos.mikecraftmarques.workers.dev/";
async function opcionesPeer() {
  try {
    const r = await fetch(CLAVES, { signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined });
    if (r.ok) {
      const ice = [].concat((await r.json()).iceServers || []);
      if (ice.length) return { config: { iceServers: ice } };
    }
  } catch (_) {}
  return PEER_OPTS;
}
const PREFIJO = "shattered-ancient-v12-";
const red = { modo: "solo", peer: null, conn: null, conns: new Map(), sala: null, pid: "h", vistos: new Set(), eventos: [], ultimoEnvio: 0, ultimoDato: 0, estado: "", pings: {} };

// ------------------------------------------------------------ ping: lo mide el anfitrion y lo reparte a todos
function medirPing(p) {
  const reloj = setInterval(() => {
    if (red.peer !== p) return clearInterval(reloj);
    const t = performance.now();
    for (const c of red.conns.values()) {
      if (!c.open) continue;
      if (t - (c.pongT || t) > 6000) red.pings[c.peer] = -1;
      c.send({ k: "ping", t, p: red.pings });
    }
  }, 2000);
}
// lo que se muestra junto a cada persona (los bots no tienen)
function pingDe(pid) {
  if (red.modo === "solo") return null;
  if (pid === "h") return { s: "host", c: "#80c0ff" };
  let ms = red.pings[pid];
  if (ms === undefined) return null;
  if (red.modo === "cliente" && performance.now() - red.pingVisto > 6000) ms = -1;
  if (ms < 0) return { s: "sin red", c: "#ff6050" };
  return { s: ms + "ms", c: ms < 120 ? "#80ff70" : ms < 220 ? "#ffd040" : "#ff6050" };
}

const limpio = (s, largo = 12) => String(s || "").normalize("NFD").replace(/[^\x20-\x7e]/g, "").trim().slice(0, largo);
function salaNueva(nombre) {
  const slots = Array(10).fill(null);
  slots[0] = { pid: "h", nombre, bot: false, cls: null, listo: false };
  return { code: "", fase: "sala", slots, t: 0, dif: 0 };
}
const miPuesto = () => red.sala.slots.findIndex(s => s && s.pid === red.pid);
const nuevoBot = i => ({ pid: "bot" + i, nombre: "Bot " + (i % 5 + 1) + (i < 5 ? "A" : "R"), bot: true, cls: null, listo: true });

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
  if (window.Cuenta) Cuenta.sala("shattered-ancient", "");
  if (red.peer) red.peer.destroy();
  Object.assign(red, { modo: "solo", peer: null, conn: null, sala: null, pid: "h", estado: "", pings: {} });
  red.conns.clear();
}
function jugarSolo(nombre) {
  cerrarRed();
  red.sala = salaNueva(nombre);
  red.sala.slots[5] = nuevoBot(5);
}
async function crearSala(nombre, intento = 0) {
  cerrarRed();
  red.modo = "host"; red.estado = "Creando la sala...";
  red.sala = salaNueva(nombre);
  try { await cargarPeer(); } catch (_) { red.estado = "No hay internet"; return; }
  const code = Array.from({ length: 4 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.random() * 31 | 0]).join("");
  const opciones = await opcionesPeer();
  if (red.modo !== "host") return;   // se salio mientras esperaba
  const p = red.peer = new Peer(PREFIJO + code, opciones);
  medirPing(p);
  p.on("open", () => { red.sala.code = code; red.estado = ""; if (window.Cuenta) Cuenta.sala("shattered-ancient", code); });
  p.on("error", e => { if (e.type === "unavailable-id" && intento < 3) crearSala(nombre, intento + 1); else if (!red.sala || !red.sala.code) red.estado = "No se pudo crear la sala"; });
  p.on("disconnected", () => { if (!p.destroyed) p.reconnect(); });
  p.on("connection", c => {
    c.on("data", d => { c.visto = performance.now(); try { alHost(c, d); } catch (e) { console.warn(e); } });
    c.on("close", () => salio(c.peer));
  });
}
async function unirse(code, nombre) {
  cerrarRed();
  red.modo = "cliente"; red.estado = "Entrando a la sala " + code + "...";
  try { await cargarPeer(); } catch (_) { red.estado = "No hay internet"; return; }
  const opciones = await opcionesPeer();
  if (red.modo !== "cliente") return;
  const p = red.peer = new Peer(opciones);
  const fallo = s => { if (red.peer === p && !red.sala) red.estado = s; };
  p.on("error", e => fallo(e.type === "peer-unavailable" ? "No existe la sala " + code : "No se pudo conectar"));
  p.on("open", id => {
    red.pid = id;
    const c = red.conn = p.connect(PREFIJO + code, { reliable: true });
    c.on("open", () => {
      c.send({ k: "hola", nombre, ficha: miFicha() });
      if (window.Cuenta) Cuenta.sala("shattered-ancient", code);
      try { localStorage.setItem("sa-sala", JSON.stringify({ code, t: Date.now() })); } catch (_) {}
      // aviso de que sigo aqui: si el anfitrion deja de oirlo, me reemplaza un bot
      const vivo = setInterval(() => { if (red.conn !== c || !c.open) clearInterval(vivo); else c.send({ k: "aqui" }); }, 2000);
    });
    c.on("data", d => { red.ultimoDato = performance.now(); alCliente(d); });
    c.on("close", () => { if (red.peer === p) seCayo(); });
  });
  setTimeout(() => fallo("La sala no responde"), 15000);
}
function aTodos(msg) { for (const c of red.conns.values()) if (c.open) c.send(msg); }
function publicarSala() { for (const c of red.conns.values()) if (c.open) c.send({ k: "sala", sala: red.sala }); }
function salio(pid) {
  if (!red.conns.delete(pid) || !red.sala) return;
  delete red.pings[pid];
  const i = red.sala.slots.findIndex(s => s && s.pid === pid);
  if (i < 0) return;
  const s = red.sala.slots[i];
  if (red.sala.fase === "sala") red.sala.slots[i] = null;
  else {
    Object.assign(s, { bot: true, listo: true });
    const h = red.sala.fase === "juego" && J.heroes.find(h => h.pid === pid);
    if (h) { h.bot = true; h.mando = { x: 0, y: 0, atk: false }; avisar(h.nombre + " salio, lo maneja un bot"); }
  }
  publicarSala();
}

function miFicha() {
  let f = null;
  try { f = localStorage.getItem("sa-ficha"); if (!f) localStorage.setItem("sa-ficha", f = Math.random().toString(36).slice(2, 12)); } catch (_) {}
  return f || "sin" + Math.random().toString(36).slice(2, 10);
}
function salaGuardada() {
  try { const s = JSON.parse(localStorage.getItem("sa-sala")); return s && Date.now() - s.t < 7200000 ? s.code : ""; } catch (_) { return ""; }
}

// ------------------------------------------------------------ lo que se puede pedir en la sala
function pedirSala(k, v) {
  if (red.modo === "cliente") { if (red.conn && red.conn.open) red.conn.send({ k, v }); }
  else accionSala("h", k, v);
}
function accionSala(pid, k, v) {
  const sala = red.sala, slots = sala.slots, i = slots.findIndex(s => s && s.pid === pid), yo = slots[i], jefe = pid === "h";
  if (sala.fase === "sala") {
    if (k === "puesto" && slots[v] === null) { slots[v] = yo; slots[i] = null; }
    else if (k === "bot" && jefe && slots[v] === null) slots[v] = nuevoBot(v);
    else if (k === "quitar" && jefe && slots[v] && slots[v].pid !== "h") {
      const c = red.conns.get(slots[v].pid);
      slots[v] = null;
      if (c) { red.conns.delete(c.peer); c.send({ k: "no", razon: "Te sacaron de la sala" }); setTimeout(() => c.close(), 300); }
    } else if (k === "llenar" && jefe) {
      // bots hasta completar equipos iguales (v = jugadores por bando)
      for (const base of [0, 5]) for (let n = 0; n < 5; n++) {
        const s = slots[base + n], cuenta = slots.slice(base, base + 5).filter(Boolean).length;
        if (!s && cuenta < v) slots[base + n] = nuevoBot(base + n);
      }
    } else if (k === "dif" && jefe) sala.dif = ((sala.dif || 0) + 1) % DIFICULTAD.length;
    else if (k === "vaciar" && jefe) slots.forEach((s, n) => { if (s && s.bot) slots[n] = null; });
    else if (k === "elegir" && jefe) {
      if (!slots.slice(0, 5).some(Boolean) || !slots.slice(5).some(Boolean)) { red.estado = "Hace falta alguien en cada equipo"; return; }
      red.estado = "";
      for (const s of slots) if (s) { s.cls = null; s.listo = s.bot; }
      sala.fase = "elegir"; sala.t = 45; sala.chat = []; chatSala = false;
    }
  } else if (sala.fase === "elegir" && yo) {
    const libre = c => !slots.some((s, n) => s && s !== yo && s.cls === c && (n < 5) === (i < 5));   // sin repetir en el equipo
    if (k === "cls" && !yo.listo && CLASES[v] && libre(v)) yo.cls = v;
    else if (k === "listo" && yo.cls) yo.listo = true;
    else if (k === "chat") {
      const s = String(v).trim().slice(0, 50);
      if (s && Date.now() - (yo.tDijo || 0) > 500) { yo.tDijo = Date.now(); sala.chat.push({ b: i < 5 ? 0 : 1, n: yo.nombre, pid, s }); if (sala.chat.length > 12) sala.chat.shift(); }
    }
  }
  publicarSala();
}
function alHost(c, d) {
  if (!d || typeof d !== "object" || !red.sala) return;
  if (d.k === "hola") {
    const ficha = String(d.ficha || "").slice(0, 24);
    // vuelve alguien que ya estaba: recupera su sitio y su heroe
    const antes = ficha && red.sala.slots.find(s => s && s.ficha === ficha);
    if (antes) {
      const vieja = red.conns.get(antes.pid);
      if (vieja && vieja !== c) { red.conns.delete(antes.pid); vieja.close(); }
      const h = red.sala.fase === "juego" && J.heroes.find(h => h.pid === antes.pid);
      antes.pid = c.peer; antes.bot = false;
      red.conns.set(c.peer, c);
      publicarSala();
      if (h) {
        h.pid = c.peer; h.bot = false; h.orden = {};
        red.vistos.clear();
        c.send({ k: "empieza", ids: J.est.map(idsDe) });
        avisar(h.nombre + " volvio a la partida");
      }
      return;
    }
    const i = red.sala.slots.findIndex((s, n) => s === null && !red.sala.slots.some(o => o && o.pid === c.peer) && n >= 0);
    // entra al equipo con menos gente
    const cuenta = b => red.sala.slots.slice(b, b + 5).filter(Boolean).length;
    const base = cuenta(0) <= cuenta(5) ? 0 : 5;
    const j = red.sala.slots.findIndex((s, n) => s === null && n >= base && n < base + 5);
    const puesto = j >= 0 ? j : i;
    if (red.sala.fase !== "sala" || puesto < 0) { c.send({ k: "no", razon: puesto < 0 ? "La sala esta llena" : "La partida ya empezo" }); setTimeout(() => c.close(), 300); return; }
    red.sala.slots[puesto] = { pid: c.peer, ficha, nombre: limpio(d.nombre) || "Jugador", bot: false, cls: null, listo: false };
    red.conns.set(c.peer, c);
    publicarSala();
    return;
  }
  if (!red.conns.has(c.peer) || d.k === "aqui") return;
  if (d.k === "pong") {
    const ms = performance.now() - d.t;
    if (ms >= 0 && ms < 60000) { c.pongT = performance.now(); red.pings[c.peer] = Math.round(ms); }
    return;
  }
  if (d.k === "c") {
    const h = red.sala.fase === "juego" && J.heroes.find(h => h.pid === c.peer);
    if (h && ordenValida(d.c, d.a)) ejecutar(h, d.c, d.a);
  } else accionSala(c.peer, d.k, d.v);
}
function ordenValida(c, a) {
  const hueco = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
  const apuntado = n => hueco(a, n) || (Array.isArray(a) && hueco(a[0], n) && Number.isFinite(a[1]) && Number.isFinite(a[2]));
  if (c === "lanzar") return apuntado(4);
  if (c === "usar") return apuntado(6);
  if (c === "aprender") return hueco(a, 4);
  if (c === "vender") return hueco(a, 6);
  if (c === "ordenar") return Array.isArray(a) && hueco(a[0], 6) && hueco(a[1], 6);
  if (c === "blanco") return Number.isInteger(a);
  if (c === "auto") return typeof a === "boolean";
  if (c === "tropa") return Array.isArray(a) && Array.isArray(a[0]) && a[0].length <= 6 && a[0].every(Number.isInteger) && (a[1] === "atacar" ? Number.isInteger(a[2]) : a[1] === "mover" && Array.isArray(a[2]) && a[2].every(Number.isFinite));
  if (c === "mando") return Array.isArray(a);
  if (c === "senal") return Array.isArray(a) && hueco(a[0], SENALES.length) && Number.isFinite(a[1]) && Number.isFinite(a[2]) && (a[3] === undefined || Number.isInteger(a[3]));
  if (c === "comprar" || c === "meta") return Object.prototype.hasOwnProperty.call(OBJETOS, a);
  if (c === "mover") return Array.isArray(a) && a.every(Number.isFinite);
  if (c === "tp") return a === undefined || a === null || (Array.isArray(a) && a.length === 2 && a.every(Number.isFinite));
  if (c === "chat") return Array.isArray(a) && (a[0] === 0 || a[0] === 1) && typeof a[1] === "string" && a[1].length <= 60;
  return c === "fortificar" || c === "revivir" || c === "cancelar" || c === "atacar" || c === "fijar" || c === "rendir" || c === "negar" || c === "listoPrep";
}

// ------------------------------------------------------------ empezar la partida
function quienJuega() {
  const lista = [];
  red.sala.slots.forEach((s, i) => {
    if (!s) return;
    const team = i < 5 ? 0 : 1;
    if (!s.cls) {
      const usadas = red.sala.slots.filter((o, n) => o && o.cls && (n < 5) === (i < 5)).map(o => o.cls);
      const libres = ORDEN_CLASES.filter(c => !usadas.includes(c));
      s.cls = libres[Math.random() * libres.length | 0];
    }
    lista.push({ team, cls: s.cls, nombre: s.nombre, bot: s.bot, pid: s.pid });
  });
  return lista;
}
function crearPartida(lista) {
  nuevaPartida(lista, red.sala && red.sala.dif);
  J.heroes.forEach((h, i) => { h.pid = lista[i].pid; });
  red.vistos.clear(); red.eventos.length = 0;
}

// ------------------------------------------------------------ fotos de la partida (del anfitrion a los demas)
const DEC = v => Math.round(v * 10) / 10;
function datosHeroe(h) {
  return [h.id, Math.round(h.mana), Math.round(h.maxMana), h.lv, Math.round(h.xp), h.puntos, h.niv, h.hab.map(DEC), Math.floor(h.oro), h.inv.map(x => x && [x.id, x.n]), h.meta, DEC(h.muerto),
    h.kills, h.muertes, h.last, h.negados, Math.ceil(h.corazon || 0), h.habla, DEC(h.tHabla), h.fijo, Math.round(h.escudo), DEC(h.cura), DEC(h.portal), DEC(h.tInv), Math.round(h.dmg), h.bot ? 1 : 0,
    h.pid, DEC(h.stun), DEC(h.raiz), DEC(h.tFreno), DEC(h.tPrisa), DEC(h.tGuardia), DEC(h.tSello), DEC(h.tGoo), DEC(h.tDanado), h.ven ? DEC(h.ven.t) : 0, h.cdo, h.negar, DEC(h.tEscudo),
    Math.round(h.dh), Math.round(h.dest), Math.round(h.cur), Math.round(h.ganado), DEC(h.claro), DEC(h.hierba), DEC(h.tFase), DEC(h.tEspinas), h.cargas,
    DEC(h.tOveja), DEC(h.tAire), DEC(h.tBkb), DEC(h.tSatanico || 0), DEC(h.tPipa || 0), DEC(h.tCorroe), Math.round(h.rescate), Math.round(h.armadura), Math.round(h.vel), Math.round(h.rango), h.orbes || 0, h.cls === "arcanista" ? h.cdh : 0, h.tragado || 0, h.tomada || 0, h.tp || 0, h.listoP ? 1 : 0, h.carril || 0];
}
function ponerHeroe(h, a) {
  [, h.mana, h.maxMana, h.lv, h.xp, h.puntos, h.niv, h.hab, h.oro] = a;
  h.inv = a[9].map(x => x && { id: x[0], n: x[1] });
  [h.meta, h.muerto, h.kills, h.muertes, h.last, h.negados] = a.slice(10, 16);
  [h.corazon, h.habla, h.tHabla, h.fijo, h.escudo, h.cura, h.portal, h.tInv, h.dmg, h.bot, h.pid, h.stun, h.raiz, h.tFreno, h.tPrisa, h.tGuardia, h.tSello, h.tGoo, h.tDanado, h.tVen, h.cdo, h.negar, h.tEscudo, h.dh, h.dest, h.cur, h.ganado, h.claro, h.hierba, h.tFase, h.tEspinas, h.cargas, h.tOveja, h.tAire, h.tBkb, h.tSatanico, h.tPipa, h.tCorroe, h.rescate, h.armadura, h.vel, h.rango, h.orbes, h.cdh, h.tragado, h.tomada, h.tp, h.listoP, h.carril] = a.slice(16);
}
const fijos = u => [u.id, u.tipo, u.team, u.r, u.spr, u.fw, u.fh, u.grande ? 1 : 0, u.jefe ? 1 : 0, u.cls, u.nombre, u.tier, u.clase, u.rango, u.pid, u.dmg, u.armadura, u.vel, u.bicho, u.carril];
function foto() {
  const nuevos = [], u = [];
  for (const x of J.u) {
    if (!red.vistos.has(x.id)) { red.vistos.add(x.id); nuevos.push(fijos(x)); }
    u.push([x.id, DEC(x.x), DEC(x.y), Math.ceil(x.hp), Math.round(x.max), DEC(Math.max(0, x.tAtq) * 10) / 10, x.dir, x.quieto < .09 ? 1 : 0, x.stun > 0 ? 1 : 0, x.golpe > 0 ? 1 : 0, x.o && x.o.id || 0, (x.tOveja > 0 ? 1 : 0) + (x.tAire > 0 ? 2 : 0), x.team, x.amo || 0]);
  }
  return { k: "s", t: DEC(J.t), i: DEC(J.intro), p: DEC(J.prep || 0), m: J.minuto, n: nuevos, u, h: J.heroes.map(datosHeroe),
    c: J.cosas.map(c => [c.hay, c.v, c.team]), g: [J.glifo, J.fort], x: J.exist, s: J.suelo.map(s => [Math.round(s.x), Math.round(s.y)]),
    b: J.balas.map(b => [Math.round(b.x), Math.round(b.y), b.c, b.tp || 0, DEC(b.a || 0), b.de ? b.de.team : -1]), z: J.zonas.filter(z => z.r && z.t > .15).map(z => [Math.round(z.x), Math.round(z.y), z.r, z.c, z.de ? z.de.team : -1]),
    ev: red.eventos.splice(0) };
}
function difundir() {
  const t = performance.now();
  if (red.modo !== "host" || red.sala.fase !== "juego" || t - red.ultimoEnvio < 80) return;
  red.ultimoEnvio = t;
  if (red.conns.size) aTodos(foto()); else red.eventos.length = 0;
}
// en el invitado: la partida es un reflejo de lo que manda el anfitrion
let porId = new Map();
function partidaEspejo(ids) {
  J = { u: [], balas: [], zonas: [], ev: [], t: 0, minuto: 30, fin: null, ganador: -1, heroes: [], est: null, ids, glifo: [0, 0], fort: [0, 0], suelo: [], cosas: nuevasCosas() };
  porId = new Map();
}
function aplicarFoto(s) {
  J.t = s.t; J.minuto = s.m; J.intro = s.i; J.prep = s.p;
  [J.glifo, J.fort] = s.g; J.exist = s.x; J.suelo = s.s.map(([x, y]) => ({ x, y }));
  for (const [id, tipo, team, r, spr, fw, fh, grande, jefe, cls, nombre, tier, clase, rango, pid, dmg, armadura, vel, bicho, carril] of s.n) {
    if (!porId.has(id)) porId.set(id, { id, tipo, team, r, spr, fw, fh, grande, jefe, cls, nombre, tier, clase, rango, pid, dmg, armadura, vel, bicho, carril, x: null, y: 0, pasos: 0, quieto: 1, tAtq: 0, nacido: s.t, golpe: 0, stun: 0, nace: tipo === "neutral" ? .5 : 0,
      niv: [0, 0, 0, 0], hab: [0, 0, 0, 0], inv: [], mando: { x: 0, y: 0, atk: false }, orden: {} });
    if (tipo === "guarda") porId.get(id).tInv = 1e9;   // el rival no lo ve
  }
  J.u = [];
  for (const [id, x, y, hp, max, tAtq, dir, anda, stun, golpe, o, mal, team, amo] of s.u) {
    const u = porId.get(id);
    if (!u) continue;
    if (amo && u.tipo !== "guarda") Object.assign(u, { tipo: "tropa", amo, team });
    if (u.x === null || Math.hypot(u.x - x, u.y - y) > 40) { u.x = x; u.y = y; }
    Object.assign(u, { tx: x, ty: y, hp, max, dir, anda, stun, o: porId.get(o), tOveja: mal & 1 ? .2 : 0, tAire: mal & 2 ? .2 : 0 });
    if (golpe) u.golpe = .12;
    if (tAtq > u.tAtq || tAtq === 0) u.tAtq = tAtq;
    J.u.push(u);
  }
  for (const a of s.h) { const h = porId.get(a[0]); if (h) ponerHeroe(h, a); }
  J.heroes = s.h.map(a => porId.get(a[0])).filter(Boolean);
  J.balas = s.b.map(([x, y, c, tp, a, b]) => ({ x, y, c, tp, a, b }));
  J.zonas = s.z.map(([x, y, r, c, b]) => ({ x, y, r, c, b, t: 1 }));
  if (!J.est && J.ids.every(e => e.every(id => porId.has(id)))) J.est = J.ids.map(e => armarEst(e, porId));
  s.c.forEach(([hay, v, team], i) => Object.assign(J.cosas[i], { hay, v, team }));
  J.goo = Object.assign({}, cuevaActual());
  J.ev.push(...s.ev);
}
// entre foto y foto, mover suave
function suavizar(dt) {
  if (J.prep > 0) J.prep -= dt; else if (J.intro > 0) J.intro -= dt; else J.t += dt;
  const k = Math.min(1, dt * 14);
  for (const u of J.u) {
    const dx = (u.tx - u.x) * k, dy = (u.ty - u.y) * k;
    u.x += dx; u.y += dy;
    if (u.anda) { u.pasos += Math.hypot(dx, dy); u.quieto = 0; } else u.quieto += dt;
    for (const r of ["tAtq", "golpe", "nace"]) if (u[r] > 0) u[r] -= dt;
  }
}
