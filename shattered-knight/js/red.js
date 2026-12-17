// Shattered Knight: sala en línea (PeerJS, WebRTC) y las "fotos" de la partida. Manda quien crea la sala.
"use strict";

const TURN = [{ urls: ["turn:free.expressturn.com:3478", "turn:free.expressturn.com:3478?transport=tcp"], username: "000000002111826771", credential: "K/M7/4CQlshGBnzTsL8N0XkLVp4=" }];
const PEER_OPTS = { config: { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }, { urls: "stun:stun.cloudflare.com:3478" }, ...TURN] } };
const CLAVES = "https://claves-juegos.mikecraftmarques.workers.dev/";
async function opcionesPeer() {
  try {
    const r = await fetch(CLAVES, { signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined });
    if (r.ok) { const ice = [].concat((await r.json()).iceServers || []); if (ice.length) return { config: { iceServers: ice } }; }
  } catch (_) {}
  return PEER_OPTS;
}
const PREFIJO = "shattered-knight-v1-";
const MAX_JUG = 4;
const red = { modo: "solo", peer: null, conn: null, conns: new Map(), sala: null, pid: "h", estado: "", snaps: [], evPend: [], ultEnvio: 0, ultIn: 0 };

const limpio = (s, n = 12) => String(s || "").normalize("NFD").replace(/[^\x20-\x7e]/g, "").trim().slice(0, n);
function miEleccion(heroe) { const g = typeof guardado !== "undefined" ? guardado : {}; return { hab: ((g.hab || {})[heroe] | 0), skin: g.skin | 0, ini: g.ini | 0 }; }
function salaNueva(nombre, heroe) {
  return { code: "", fase: "sala", dif: 1, slots: [Object.assign({ pid: "h", nombre, heroe, listo: true, host: true }, miEleccion(heroe))] };
}
function cargarPeer() {
  return window.Peer ? Promise.resolve() : new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"; s.onload = ok; s.onerror = () => mal(new Error("sin internet"));
    document.head.appendChild(s);
  });
}
function cerrarRed() {
  try { if (red.peer) red.peer.destroy(); } catch (_) {}
  Object.assign(red, { modo: "solo", peer: null, conn: null, sala: null, pid: "h", estado: "", snaps: [] }); red.conns.clear();
}
function jugarSolo(nombre, heroe) { cerrarRed(); red.sala = salaNueva(nombre, heroe); }
const enviarATodos = m => { for (const c of red.conns.values()) if (c.open) c.send(m); };
const reenviarSala = () => { if (red.modo === "host") enviarATodos({ k: "sala", sala: red.sala }); };

async function crearSala(nombre, heroe, mejoras, alCambiar) {
  cerrarRed(); red.modo = "host"; red.estado = "Creando la sala..."; red.sala = salaNueva(nombre, heroe); red.mejoras = { h: mejoras };
  try { await cargarPeer(); } catch (_) { red.estado = "No hay internet"; alCambiar(); return false; }
  const code = Array.from({ length: 4 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.random() * 31 | 0]).join("");
  const opciones = await opcionesPeer();
  if (red.modo !== "host") return false;
  return new Promise(ok => {
    const p = new Peer(PREFIJO + code, opciones); red.peer = p;
    p.on("open", () => { red.sala.code = code; red.estado = ""; alCambiar(); ok(true); });
    p.on("error", e => { if (e.type === "unavailable-id") { crearSala(nombre, heroe, mejoras, alCambiar).then(ok); } else { red.estado = "Error de conexión: " + e.type; alCambiar(); ok(false); } });
    p.on("connection", c => {
      c.on("data", d => alRecibirHost(c, d, alCambiar));
      c.on("close", () => quitarJugador(c.peer, alCambiar)); c.on("error", () => quitarJugador(c.peer, alCambiar));
    });
  });
}
function quitarJugador(connId, alCambiar) {
  const pid = [...red.conns.entries()].find(([k, c]) => c.peer === connId); if (!pid) return;
  red.conns.delete(pid[0]);
  const i = red.sala.slots.findIndex(s => s.pid === pid[0]); if (i >= 0) red.sala.slots.splice(i, 1);
  if (J) { const p = J.jug.find(q => q.pid === pid[0]); if (p) { p.caido = true; p.muertoDef = true; p.desconectado = true; comprobarFin(); } }
  reenviarSala(); alCambiar && alCambiar();
}
function alRecibirHost(c, d, alCambiar) {
  if (!d || !d.k) return;
  if (d.k === "hola") {
    if (red.sala.fase !== "sala") { c.send({ k: "rechazo", m: "La partida ya empezó" }); setTimeout(() => c.close(), 300); return; }
    if (red.sala.slots.length >= MAX_JUG) { c.send({ k: "rechazo", m: "La sala está llena" }); setTimeout(() => c.close(), 300); return; }
    const usados = new Set(red.sala.slots.map(s => s.pid)); let pid; for (let i = 1; i < 9; i++) if (!usados.has("p" + i)) { pid = "p" + i; break; }
    red.conns.set(pid, c); c.pid = pid;
    red.sala.slots.push({ pid, nombre: limpio(d.nombre) || "Jugador", heroe: HEROES.some(h => h.id === d.heroe) ? d.heroe : "warrior", listo: false, host: false, hab: Math.max(0, Math.min(2, d.hab | 0)), skin: Math.max(0, Math.min(6, d.skin | 0)), ini: Math.max(0, Math.min(3, d.ini | 0)) });
    red.mejoras[pid] = d.mejoras || {};
    c.send({ k: "bienvenida", pid }); reenviarSala(); alCambiar && alCambiar();
  } else if (c.pid) {
    const s = red.sala.slots.find(x => x.pid === c.pid);
    if (d.k === "sel" && s && red.sala.fase === "sala") { if (HEROES.some(h => h.id === d.heroe)) s.heroe = d.heroe; s.hab = Math.max(0, Math.min(2, d.hab | 0)); s.skin = Math.max(0, Math.min(6, d.skin | 0)); s.ini = Math.max(0, Math.min(3, d.ini | 0)); reenviarSala(); alCambiar && alCambiar(); }
    else if (d.k === "listo" && s) { s.listo = !!d.v; reenviarSala(); alCambiar && alCambiar(); }
    else if (d.k === "in" && J) {
      const p = J.jug.find(q => q.pid === c.pid); if (!p) return;
      const i = p.input; i.mx = clamp(+d.mx || 0, -1, 1); i.my = clamp(+d.my || 0, -1, 1); i.aim = d.aim === null || d.aim === undefined ? null : +d.aim; i.fuego = !!d.fuego; i.hab = d.hab | 0; i.swap = d.swap | 0; i.inter = d.inter | 0;
    }
  }
}
async function unirseSala(code, nombre, heroe, mejoras, alCambiar, alJuego) {
  cerrarRed(); red.modo = "cliente"; red.estado = "Conectando..."; alCambiar();
  try { await cargarPeer(); } catch (_) { red.estado = "No hay internet"; alCambiar(); return; }
  const opciones = await opcionesPeer();
  const p = new Peer(opciones); red.peer = p;
  const falla = m => { if (red.modo === "cliente") { red.estado = m; alCambiar(); } };
  const tiempo = setTimeout(() => { if (!red.conn || !red.conn.open) falla("No pude conectar. Revisa el código."); }, 14000);
  p.on("error", e => falla(e.type === "peer-unavailable" ? "No existe esa sala" : "Error de conexión: " + e.type));
  p.on("open", () => {
    const c = p.connect(PREFIJO + code.toUpperCase(), { serialization: "json", reliable: true }); red.conn = c;
    c.on("open", () => { clearTimeout(tiempo); red.estado = ""; c.send(Object.assign({ k: "hola", nombre, heroe, mejoras }, miEleccion(heroe))); alCambiar(); });
    c.on("data", d => alRecibirCliente(d, alCambiar, alJuego));
    c.on("close", () => { if (red.modo === "cliente") { red.estado = "Se perdió la conexión con el anfitrión"; alCambiar(); if (window.alDesconectar) window.alDesconectar(); } });
  });
}
function alRecibirCliente(d, alCambiar, alJuego) {
  if (!d || !d.k) return;
  if (d.k === "bienvenida") red.pid = d.pid;
  else if (d.k === "rechazo") { red.estado = d.m; alCambiar(); }
  else if (d.k === "sala") { red.sala = d.sala; alCambiar(); }
  else if (d.k === "ini") { alJuego(d.cfg); }
  else if (d.k === "snap") { d.rt = performance.now(); red.snaps.push(d); if (red.snaps.length > 12) red.snaps.shift(); }
}

// ------------------------------------------------------------ la foto de la partida (todo lo que hace falta para dibujar)
const rd = n => Math.round(n);
function instantanea() {
  const s = {
    t: J.t, piso: J.piso, sem: J.semilla, dif: J.dif, bio: J.bioma.id, jefe: J.jefe, pisos: J.d.pisos, tr: J.transicion > 0 ? 1 : 0,
    rooms: J.mapa.salas.map(r => r.estado), fin: J.fin,
    j: J.jug.map(p => {
      const h = HEROES[p.idxHeroe];
      return { i: p.id, pid: p.pid, n: p.nombre, h: p.idxHeroe, x: p.x, y: p.y, d: rd(p.dir * 100) / 100, hp: rd(p.hp), hm: p.hpMax, hb: p.habIdx, sk: p.skin, ci: p.ranura, ar: rd(p.arm), am: p.armMax, en: rd(p.en), em: p.enMax, o: p.oro,
        a: p.armas, s: p.sel, ch: +p.cdHab.toFixed(1), cm: p.cdHabMax, v: h.vel * (1 + p.mods.vel) * (p.lento > 0 ? .55 : 1),
        f: (p.caido ? 1 : 0) | (p.invis > 0 ? 2 : 0) | (p.inv > 0 ? 4 : 0) | (p.furia > 0 ? 8 : 0) | (p.quieto > .12 ? 16 : 0) | (p.golpeAtq > 0 ? 32 : 0) | (p.golpeT > 0 ? 64 : 0) | (p.muertoDef ? 128 : 0),
        k: p.kills, rel: p.reliquias, g: p.gemas || 0, rv: +(p.rv || 0).toFixed(2), dm: rd(p.dano), td: rd(p.timerCaido || 0), mv: p.mov };
    }),
    e: J.en.map(e => ({ i: e.id, k: e.tipo, x: e.x, y: e.y, h: e.hp, m: e.hpMax, f: (e.elite ? e.elite : 0) | (e.grande ? 2048 : 0) | (e.jefe ? 4 : 0) | (e.nace > 0 ? 8 : 0) | (e.golpe > 0 ? 16 : 0) | (e.stun > 0 ? 32 : 0) | (e.burn > 0 ? 64 : 0) | (e.lento > 0 ? 128 : 0) | ((e.estado === 1 || e.avisoT > 0 || e.aviso > 0) ? 256 : 0) | (e.invul ? 512 : 0),
      d: e.dirx, av: e.avisoMax ? clamp((e.aviso || 0) / e.avisoMax, 0, 1) : 0, al: e.alt || 0, fa: e.fase || 0, nm: e.nombre, sh: e.escudo > 0 ? +(e.escudo / e.escudoMax).toFixed(2) : 0, cn: e.cana ? 1 : 0, na: e.nace > 0 ? e.nace : 0, mv: e.estado === 2 ? 1 : 0 })),
    b: J.bal.map(b => [b.id, rd(b.x * 10) / 10, rd(b.y * 10) / 10, rd(b.vx), rd(b.vy), estiloIdx(b.est), palIdx(b.col), b.r, b.de ? 1 : 0]),
    z: J.zon.map(z => [z.id, rd(z.x), rd(z.y), z.r, +z.t.toFixed(2), z.warn, palIdx(z.col), z.de ? 1 : 0, z.meteoro ? 1 : 0, z.kind || 0, z.dur || 0, rd((z.ang || 0) * 100) / 100, z.len || 0, z.spin || 0, z.rayo ? 1 : 0, z.fin ? 1 : 0, palIdx(z.efecto === "fuego" ? "#ff6a20" : z.col)]),
    p: J.prop.map(o => ({ i: o.id, k: o.k, x: o.x, y: o.y, e: o.e, r: o.r, a: o.arma, pr: o.precio, rl: o.rel, c: o.cargas, t: o.tipo, ac: o.activo ? 1 : 0, ex: o.expl ? 1 : 0, v: o.v || 0, st: o.st || 0 })),
    pk: J.pk.map(k => [k.id, k.k, rd(k.x * 10) / 10, rd(k.y * 10) / 10, k.v]),
    ev: [],
  };
  return s;
}
function enviarFoto(ahora) {
  if (red.modo !== "host" || !J || !red.conns.size) return;
  if (ahora - red.ultEnvio < 50) return; red.ultEnvio = ahora;
  const s = instantanea(); s.k = "snap"; s.ev = red.evPend; red.evPend = [];
  enviarATodos(s);
}
function empezarPartidaHost(cfgExtra) {
  const sala = red.sala; sala.fase = "juego";
  const cfg = { dif: sala.dif, semilla: sala.semilla ? (+sala.semilla | 0) : (Math.random() * 1e9) | 0, mut: (sala.mut || []).slice(), jugadores: sala.slots.map(s => ({ pid: s.pid, nombre: s.nombre, heroe: s.heroe, hab: s.hab | 0, skin: s.skin | 0, ini: s.ini | 0, mejoras: s.pid === "h" ? red.mejoras.h : (red.mejoras[s.pid] || {}) })) };
  enviarATodos({ k: "ini", cfg });
  return cfg;
}
function enviarEntrada(i) { if (red.modo === "cliente" && red.conn && red.conn.open) red.conn.send({ k: "in", mx: i.mx, my: i.my, aim: i.aim, fuego: i.fuego, hab: i.hab, swap: i.swap, inter: i.inter }); }

// ------------------------------------------------------------ vista interpolada del cliente
function mezcla(a, b, f) { return a + (b - a) * f; }
function vistaCliente(ahora) {
  const sn = red.snaps; if (!sn.length) return null;
  const rt = ahora - 100;
  let A = sn[0], B = sn[sn.length - 1];
  for (let i = sn.length - 1; i >= 0; i--) if (sn[i].rt <= rt) { A = sn[i]; B = sn[i + 1] || sn[i]; break; }
  if (rt < sn[0].rt) { A = B = sn[0]; }
  const f = A === B ? 1 : clamp((rt - A.rt) / (B.rt - A.rt), 0, 1);
  const mA = new Map(A.j.map(o => [o.i, o])), eA = new Map(A.e.map(o => [o.i, o])), bA = new Map(A.b.map(o => [o[0], o]));
  const V = Object.assign({}, B);
  V.j = B.j.map(o => { const a = mA.get(o.i); return a ? Object.assign({}, o, { x: mezcla(a.x, o.x, f), y: mezcla(a.y, o.y, f) }) : o; });
  V.e = B.e.map(o => { const a = eA.get(o.i); return a && Math.hypot(a.x - o.x, a.y - o.y) < 80 ? Object.assign({}, o, { x: mezcla(a.x, o.x, f), y: mezcla(a.y, o.y, f) }) : o; });
  V.b = B.b.map(o => { const a = bA.get(o[0]); return a ? [o[0], mezcla(a[1], o[1], f), mezcla(a[2], o[2], f), o[3], o[4], o[5], o[6], o[7], o[8]] : o; });
  return V;
}
