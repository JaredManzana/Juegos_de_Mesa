// Coronas de Niebla: todo lo que se ve en el mapa
"use strict";

const IMG = {};
function cargarImagenes(lista) {
  return Promise.all(lista.map(([k, src]) => new Promise(ok => { const i = new Image(); i.onload = () => { IMG[k] = i; ok(); }; i.onerror = () => { console.error("No cargó " + src); IMG[k] = document.createElement("canvas"); ok(); }; i.src = src; })));
}
const lienzo = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

const V = { x: 0, y: 0, z: 3, w: 800, h: 600, dpr: 1, yo: 0, sel: [], fx: [], marcas: [], t: 0, sacude: 0 };
const TEMAS = {
  verano: { fila: 0, sombra: "rgba(8,32,12,.55)", bosque: "#2c4f2a", pasto: "#5b8a4a", camino: "#80674a", agua: "#4d7890", arboles: [0, 1, 2, 5, 6, 7, 8, 10, 14] },
  otono: { fila: 1, sombra: "rgba(40,22,4,.55)", bosque: "#4a3a18", pasto: "#6d7a34", camino: "#80674a", agua: "#4d7890", arboles: [11, 12, 0, 12, 11, 2, 9] },
  nieve: { fila: 2, sombra: "rgba(40,66,100,.45)", bosque: "#8ea4ba", pasto: "#e6ecf4", camino: "#80674a", agua: "#4d7890", arboles: [0, 1, 2, 5, 6, 7, 8] },
};
let T = null; // datos de dibujo de la partida

function prepararDibujo() {
  const N = G.N, tema = TEMAS[G.mapa.tema];
  T = { tema, suelo: lienzo(N * TILE, N * TILE), niebla: lienzo(N, N), vis: new Uint8Array(N * N), expl: new Uint8Array(N * N), nieblaT: 0, mini: lienzo(N, N) };
  PINTA.clear(); V.foco = null; T.ng = T.niebla.getContext("2d"); T.sg = T.suelo.getContext("2d");
  T.imgNiebla = T.ng.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) pintarCasilla(x, y);
  // arboles con nieve encima
  if (G.mapa.tema === "nieve") {
    const c = lienzo(IMG.deco.width, IMG.deco.height), g = c.getContext("2d");
    g.drawImage(IMG.deco, 0, 0); g.globalCompositeOperation = "source-atop";
    const gr = g.createLinearGradient(0, 16, 0, 32); gr.addColorStop(0, "rgba(255,255,255,.85)"); gr.addColorStop(.7, "rgba(230,240,255,.25)");
    g.fillStyle = gr; g.fillRect(0, 16, c.width, 16); T.deco = c;
  } else T.deco = IMG.deco;
  V.fx = []; V.marcas = []; V.sel = [];
}
const ruido = (x, y, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
function pintarCasilla(x, y) {
  const g = T.sg, N = G.N, i = y * N + x, t = G.t[i], c = T.tema, px = x * TILE, py = y * TILE, base = c.fila * 64;
  const es = (a, b, v) => a >= 0 && b >= 0 && a < N && b < N && G.t[b * N + a] === v;
  const baldosa = (col, fila) => g.drawImage(IMG.suelo, col * 16, base + fila * 16, 16, 16, px, py, TILE, TILE);
  // flecos de pasto (o nieve) de las casillas vecinas
  const fleco = () => {
    const tierra = (a, b) => a >= 0 && b >= 0 && a < N && b < N && G.t[b * N + a] !== T_AGUA && G.t[b * N + a] !== T_CAMINO;
    const m = (tierra(x, y - 1) ? 1 : 0) | (tierra(x + 1, y) ? 2 : 0) | (tierra(x, y + 1) ? 4 : 0) | (tierra(x - 1, y) ? 8 : 0);
    if (m) baldosa(m, 1);
  };
  g.clearRect(px, py, TILE, TILE);
  if (t === T_AGUA) {
    g.drawImage(IMG.agua, (x % 2) * 16, (y % 2) * 16, 16, 16, px, py, TILE, TILE);
    if (y > 0 && !es(x, y - 1, T_AGUA)) { g.fillStyle = "rgba(20,30,20,.45)"; g.fillRect(px, py, TILE, 3); }
    fleco();
  } else if (t === T_CAMINO) { baldosa(4 + (ruido(x, y, 2) < .5 ? 0 : 1), 0); fleco(); }
  else {
    const r = ruido(x, y, 31);
    baldosa(r < .82 ? 0 : r < .97 ? 2 : 1, 0);
    if (t === T_ARBOL) { g.fillStyle = c.sombra; g.fillRect(px, py, TILE, TILE); }
    else if (t === T_PASTO && ruido(x, y, 17) < .09) baldosa(ruido(x, y, 18) * 6 | 0, 2);
  }
}

// ---------------------------------------------------------------- edificios (armados con los assets: herramientas/edificios.py)
const EC_W = 96, EC_H = 104, EC_PIE = 102;
const cacheArte = new Map();
function recorteCelda(clave) {
  let c = cacheArte.get(clave);
  if (c) return c;
  const m = EDIF[clave]; if (!m) return null;
  c = lienzo(EC_W, EC_H); c.alto = m[2] - 2;
  c.getContext("2d").drawImage(IMG.edificios, m[0], m[1], EC_W, EC_H, 0, 0, EC_W, EC_H);
  cacheArte.set(clave, c); return c;
}
const artEdificio = (raza, tipo, tier) => recorteCelda(raza + "." + tipo + "." + (tipo === "sede" ? tier : 1));
// bandera del assets, pintada del color del bando
const banderas = new Map();
function bandera(color) {
  let c = banderas.get(color);
  if (c) return c;
  c = lienzo(16, 16); const g = c.getContext("2d");
  g.drawImage(IMG.bandera, 0, 0);
  const d = g.getImageData(0, 0, 16, 16), n = parseInt(color.slice(1), 16), rgb = [n >> 16, n >> 8 & 255, n & 255];
  for (let i = 0; i < d.data.length; i += 4) {
    const r = d.data[i], v = d.data[i + 1], az = d.data[i + 2];
    if (v > r + 30 && az > r + 30) { const luz = v / 210; for (let k = 0; k < 3; k++) d.data[i + k] = Math.min(255, rgb[k] * luz + (r > 100 ? 90 : 0)); }
  }
  g.putImageData(d, 0, 0); banderas.set(color, c); return c;
}
// resplandor de antorchas y ventanas en la noche
const luces = {};
function resplandor(color) {
  if (luces[color]) return luces[color];
  const c = lienzo(48, 48), g = c.getContext("2d"), gr = g.createRadialGradient(24, 24, 2, 24, 24, 24);
  gr.addColorStop(0, color + "cc"); gr.addColorStop(.45, color + "55"); gr.addColorStop(1, color + "00");
  g.fillStyle = gr; g.fillRect(0, 0, 48, 48); return luces[color] = c;
}
const LUZ_RAZA = { bastion: "#ffc860", manada: "#ff9038", cripta: "#a878ff", bosque: "#70f0d0" };

// ---------------------------------------------------------------- niebla
function calcularNiebla() {
  const N = G.N, eq = G.jug[V.yo].equipo, noche = esDeNoche(), vis = T.vis;
  vis.fill(0);
  const ver = (x, y, r) => {
    const cx = x / TILE | 0, cy = y / TILE | 0;
    for (let dy = -r; dy <= r; dy++) { const yy = cy + dy; if (yy < 0 || yy >= N) continue; const w = Math.sqrt(r * r - dy * dy + r) | 0; for (let xx = Math.max(0, cx - w), fin = Math.min(N - 1, cx + w); xx <= fin; xx++) vis[yy * N + xx] = 1; }
  };
  for (const e of G.ents) {
    if (e.equipo !== eq || e.hp <= 0) continue;
    if (e.k === "u") ver(e.x, e.y, Math.max(3, Math.round((defDe(e).vis || 9) * (noche && !e.aire ? .65 : 1))));
    else if (e.k === "b") ver(e.x, e.y, Math.round(ROLES_E[e.tipo].vis * (noche && e.tipo !== "torre" ? .75 : 1)));
  }
  for (const o of G.ojos) if (o.equipo === eq) ver(o.x, o.y, o.r / TILE | 0);
  if (G.fin || !G.jug[V.yo].vivo) vis.fill(1);
  const d = T.imgNiebla.data;
  for (let i = 0; i < N * N; i++) { if (vis[i]) T.expl[i] = 1; d[i * 4] = 6; d[i * 4 + 1] = 8; d[i * 4 + 2] = 14; d[i * 4 + 3] = vis[i] ? 0 : T.expl[i] ? 120 : 242; }
  T.ng.putImageData(T.imgNiebla, 0, 0);
  // los edificios vistos se recuerdan
  for (const e of G.ents) if ((e.k === "b" || e.k === "m" || e.k === "n") && vis[casilla(e.x, e.y)]) e.visto = true;
}
const veo = (x, y) => T.vis[casilla(limita(x, 0, G.N * TILE - 1), limita(y, 0, G.N * TILE - 1))] === 1;
function seVe(e) {
  const eq = G.jug[V.yo].equipo;
  if (e.equipo === eq) return true;
  if (e.k === "u") return veo(e.x, e.y) && !e.oculto && (!buff(e, "invis") || detectado(e, eq));
  return veo(e.x, e.y) || e.visto;
}

// ---------------------------------------------------------------- efectos
function efecto(o) { if (V.fx.length < 260) V.fx.push(Object.assign({ t: 0, dur: .5 }, o)); }
function chispas(x, y, color, n, v, dur) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (.4 + Math.random() * .6); efecto({ n: "p", x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 14, color, dur: dur || .45 }); } }
function efectoDeEvento(ev) {
  if (ev.x !== undefined && T && !veo(ev.x, ev.y)) return;
  switch (ev.e) {
    case "impacto": efecto({ n: "choque", x: ev.x + (Math.random() - .5) * 6, y: ev.y - 7 + (Math.random() - .5) * 5, a: Math.random() * 3.14, dur: .18 }); chispas(ev.x, ev.y - 6, "#fff0c0", ev.area ? 10 : 4, 42, .28); if (ev.area) efecto({ n: "aro", x: ev.x, y: ev.y, r: ev.area, color: "#ffc070", dur: .3 }); break;
    case "muere": efecto({ n: "cadaver", x: ev.x, y: ev.y, spr: ev.spr, mira: ev.mira, dur: .9 }); chispas(ev.x, ev.y - 6, "#c04030", 6, 34); break;
    case "derrumbe": for (let i = 0; i < 5; i++) efecto({ n: "humo", x: ev.x + (Math.random() - .5) * ev.tam * 14, y: ev.y + (Math.random() - .5) * ev.tam * 10, dur: .9 + Math.random() }); chispas(ev.x, ev.y, "#a89070", 24, 70, .9); V.sacude = .35; break;
    case "texto": if (ev.p === undefined || ev.p === V.yo) efecto({ n: "texto", x: ev.x, y: ev.y, txt: ev.txt, color: ev.color, dur: .9 }); break;
    case "oro": if (ev.p === V.yo) efecto({ n: "texto", x: ev.x, y: ev.y, txt: "+" + ev.n, color: "#ffd650", dur: .8 }); break;
    case "madera": if (ev.p === V.yo) efecto({ n: "texto", x: ev.x, y: ev.y, txt: "+" + ev.n, color: "#8fe070", dur: .8 }); break;
    case "talar": chispas(ev.x, ev.y - 4, "#c89050", 3, 24, .3); break;
    case "nivel": efecto({ n: "pilar", x: ev.x, y: ev.y, color: "#ffe070", dur: 1 }); chispas(ev.x, ev.y - 10, "#ffe070", 16, 40, .8); efecto({ n: "texto", x: ev.x, y: ev.y - 18, txt: "¡Subió!", color: "#ffe070", dur: 1.2 }); break;
    case "listo": efecto({ n: "aro", x: ev.x, y: ev.y, r: 12, color: "#ffffff", dur: .4 }); break;
    case "hab": if (ev.p >= 0) efecto({ n: "texto", x: ev.x, y: ev.y - 24, txt: ev.n, color: "#bfe4ff", dur: 1.1 }); break;
    case "fx": {
      const { n, x, y, color } = ev;
      if (n === "cura") for (let i = 0; i < 4; i++) efecto({ n: "cruz", x: x + (Math.random() - .5) * 14, y: y - Math.random() * 12, color: color && color !== "#fff" ? color : "#80ff90", dur: .7 });
      else if (n === "golpe") chispas(x, y - 7, color, 12, 55);
      else if (n === "salto") { efecto({ n: "humo", x, y, dur: .5 }); chispas(x, y - 6, "#d0e0ff", 8, 30); }
      else if (n === "revivir") { efecto({ n: "pilar", x, y, color: "#fff0a0", dur: .9 }); chispas(x, y - 8, "#fff0a0", 10, 30, .7); }
      else if (n === "invocar") { efecto({ n: "humo", x, y, dur: .6 }); efecto({ n: "aro", x, y, r: 10, color: "#c0a0ff", dur: .5 }); }
      else if (n === "botin") chispas(x, y, "#ffe070", 14, 36, .8);
      else if (n === "tomo") efecto({ n: "pilar", x, y, color: "#a0d0ff", dur: .7 });
      else if (n === "lluvia") for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * ev.r; efecto({ n: "gota", x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, color, dur: .35 + Math.random() * .3 }); }
      else if (n === "estrella") efecto({ n: "gota", x, y, color: "#fff0a0", dur: .4 });
      else if (n === "meteoro") { efecto({ n: "pilar", x, y, color: "#ff8030", dur: .8 }); chispas(x, y, "#ff8030", 26, 80, .8); V.sacude = .3; }
      else if (n === "estallido") { efecto({ n: "aro", x, y, r: ev.r, color, dur: .45 }); chispas(x, y, color, 20, ev.r * 1.8, .5); }
      else if (n === "ola") for (let i = 1; i <= 6; i++) efecto({ n: "aro", x: x + Math.cos(ev.a) * ev.r * i / 6, y: y + Math.sin(ev.a) * ev.r * i / 6, r: 8 + i * 2, color, dur: .2 + i * .07 });
      else if (n === "rayo") efecto({ n: "rayo", x, y, x2: ev.x2, y2: ev.y2, color, dur: .28 });
      else if (n === "aro") efecto({ n: "aro", x, y, r: ev.r, color, dur: .55 });
      break;
    }
  }
}

// ---------------------------------------------------------------- dibujo de la partida
function sprite(g, clave, cuadro, x, y, mira, escala, giro, alto) {
  const s = SPRITES[clave]; if (!s) return;
  const e = escala || 1, a = alto || 1;
  g.save(); g.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2); if (giro) g.rotate(giro); g.scale((mira < 0 ? -e : e) * (2 - a), e * a);
  g.drawImage(IMG.unidades, cuadro * 24, s[0] * 24, 24, 24, -12, -23, 24, 24);
  g.restore();
}
const PINTA = new Map(); // memoria solo para dibujar: posicion suave, vida que baja, polvo
function pintaDe(u) {
  let p = PINTA.get(u.id);
  if (!p || p.u !== u || V.t - p.t > .3 || Math.hypot(u.x - p.x, u.y - p.y) > 30) PINTA.set(u.id, p = { u, x: u.x, y: u.y, t: V.t, hp: u.hp, paso: 0 });
  const dt = Math.max(0, Math.min(.1, V.t - p.t)), k = 1 - Math.exp(-dt * 22);
  p.x += (u.x - p.x) * k; p.y += (u.y - p.y) * k; p.t = V.t;
  p.hp = p.hp > u.hp ? Math.max(u.hp, p.hp - u.max * .7 * dt) : u.hp;
  if (u.anda > 0 && !u.aire && dt && (p.paso += dt) > .26) { p.paso = 0; efecto({ n: "polvo", x: p.x - u.mira * 3, y: p.y + 1, dur: .4 }); }
  return p;
}
function dibujarUnidad(g, real) {
  const p = pintaDe(real);
  // misma unidad, pero en la posicion suavizada
  const u = Object.create(real, { x: { value: p.x }, y: { value: p.y } });
  const d = defDe(u), t = V.t, yo = G.jug[V.yo];
  const vuela = u.aire ? 16 + Math.sin(t * 3 + u.id) * 2 : 0;
  const color = u.o >= 0 ? G.jug[u.o].color : "#d8b040";
  const sel = V.sel.includes(u.id);
  const av = buff(u, "avatar");
  const escala = (u.hero ? 1.15 : 1) * (av ? 1.45 : 1) * (u.tipo === "infernal" ? 1.3 : 1);
  g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(u.x, u.y + 1, u.r * 1.1, u.r * .5, 0, 0, 6.29); g.fill();
  // aro del bando; el elegido brilla
  g.strokeStyle = color; g.lineWidth = sel ? 1.8 : 1; g.beginPath(); g.ellipse(u.x, u.y + 1, u.r * 1.25, u.r * .62, 0, 0, 6.29); g.stroke();
  if (sel) { const l = 1 + Math.sin(t * 6) * .05; g.strokeStyle = "#fff"; g.lineWidth = .9; g.setLineDash([5, 3]); g.lineDashOffset = -t * 14; g.beginPath(); g.ellipse(u.x, u.y + 1, u.r * 1.55 * l, u.r * .82 * l, 0, 0, 6.29); g.stroke(); g.setLineDash([]); }
  if (V.foco && V.foco.id === u.id && t - V.foco.t < .7) { const k = (t - V.foco.t) / .7; g.strokeStyle = "#7fe0ff"; g.lineWidth = 2; g.globalAlpha = 1 - k; g.beginPath(); g.ellipse(u.x, u.y + 1, u.r * (4.5 - 3 * k), u.r * (2.4 - 1.6 * k), 0, 0, 6.29); g.stroke(); g.globalAlpha = 1; }
  let cuadro;
  const quieto = u.ord.t === "nada" && u.o < 0 && u.dormidoNoche;
  if (u.atk > 0) cuadro = 6 + Math.min(2, (.35 - Math.min(.35, u.atk)) / .12 | 0);
  else if (u.anda > 0 || u.aire) cuadro = 2 + ((t * 9 + u.id) % 4 | 0);
  else cuadro = (t * 1.6 + u.id * .37) % 2 | 0;
  if (quieto || buff(u, "dormido")) cuadro = 0;
  let salto = 0, empujeX = 0, giro = 0, alto = 1;
  const golpeando = u.atk > 0 && u.atk <= .36, fase = golpeando ? 1 - u.atk / .36 : 0, cuerpo = alcance(u) < 30;
  if (golpeando) {
    const imp = fase < .3 ? -fase / .3 * .5 : Math.sin((fase - .3) / .7 * 3.14); // toma impulso y se lanza
    empujeX = u.mira * imp * (cuerpo ? 5 : -2.2); giro = u.mira * imp * (cuerpo ? .2 : -.09); alto = 1 - Math.max(0, imp) * .1;
  } else if (u.anda > 0 && !u.aire) {
    const paso = Math.sin(t * 13 + u.id);
    salto = Math.abs(paso) * 2; giro = paso * .09; alto = 1 + (Math.abs(paso) - .5) * .1;
  } else if (!quieto) alto = 1 + Math.sin(t * 2.4 + u.id) * .025; // respira
  if (u.golpe > 0) { empujeX += Math.sin(t * 70) * 1.3; alto -= .08; }
  const x = u.x + empujeX, y = u.y + 2 - vuela - salto;
  g.save();
  if (buff(u, "invis")) g.globalAlpha = .4;
  if (buff(u, "torbellino")) { sprite(g, d.spr, cuadro, x, y, Math.sin(t * 30) > 0 ? 1 : -1, escala); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2; g.beginPath(); g.arc(u.x, u.y - 7, 18, t * 18, t * 18 + 4); g.stroke(); }
  else {
    if (u.copia && u.o === V.yo) g.globalAlpha = .75;
    sprite(g, u.copia ? HEROES[u.copia].spr : d.spr, cuadro, x, y, u.mira, escala, giro, alto);
    if (u.golpe > 0) { g.globalCompositeOperation = "lighter"; g.globalAlpha = .7; sprite(g, d.spr, cuadro, x, y, u.mira, escala, giro, alto); }
  }
  g.restore();
  // estela del golpe
  if (golpeando && cuerpo && fase > .3 && fase < .85) {
    const k = (fase - .3) / .55, r = 8 * escala, a = -1.3 + k * 2.2;
    g.save(); g.translate(x + u.mira * 6, y - 8); g.scale(u.mira, 1); g.strokeStyle = "rgba(255,250,220," + (.9 - k * .6) + ")"; g.lineWidth = 2.2 * (1 - k) + .6; g.beginPath(); g.arc(0, 0, r, a - .9, a + .5); g.stroke(); g.restore();
  }
  // estados
  if (u.carga) { const ic = u.carga.res === "oro" ? [2, 1] : [1, 33]; g.drawImage(IMG.objetos, ic[0] * 16, ic[1] * 16, 16, 16, u.x - 4 - u.mira * 5, y - 13, 8, 8); }
  if (buff(u, "aturdido")) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; g.fillStyle = "#ffe060"; g.fillRect(u.x + Math.cos(a) * 6, y - 19 + Math.sin(a) * 2, 2, 2); }
  if (quieto || buff(u, "dormido")) { g.fillStyle = "#dfe8ff"; g.font = "bold 6px system-ui"; g.fillText("z", u.x + 4, y - 17 - (t * 4 % 5)); g.fillText("z", u.x + 8, y - 21 - (t * 4 % 5)); }
  if (buff(u, "raices")) { g.strokeStyle = "#60c040"; g.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(u.x + i * 5, u.y + 3); g.quadraticCurveTo(u.x + i * 8, u.y - 5, u.x + i * 2, u.y - 7); g.stroke(); } }
  if (buff(u, "lento")) { g.fillStyle = "rgba(120,200,255,.6)"; g.fillRect(u.x - 5, u.y, 2, 2); g.fillRect(u.x + 4, u.y - 2, 2, 2); }
  if (buff(u, "invul") || buff(u, "escudo")) { g.strokeStyle = buff(u, "invul") ? "rgba(255,230,120,.9)" : "rgba(150,220,255,.8)"; g.lineWidth = 1; g.beginPath(); g.ellipse(u.x, y - 8, 9, 11, 0, 0, 6.29); g.stroke(); }
  if (buff(u, "frenesi")) { g.fillStyle = "#ff5040"; g.fillRect(u.x - 1, y - 19 - (t * 8 % 3), 2, 3); }
  if (buff(u, "inmolar")) for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? "#ff9030" : "#ffd040"; const a = t * 3 + i * 1.6; g.fillRect(u.x + Math.cos(a) * 11, u.y - 4 + Math.sin(a) * 6 - (t * 10 + i) % 4, 2, 3); }
  // barras
  const propia = u.equipo === yo.equipo;
  if (u.hero || sel || u.hp < u.max - 1) {
    const w = u.hero ? 18 : 12, by = y - (u.hero ? 22 : 19) * (av ? 1.35 : 1);
    g.fillStyle = "#14100c"; g.fillRect(u.x - w / 2 - .5, by - .5, w + 1, u.hero || u.maxm && sel ? 5 : 3);
    if (p.hp > u.hp) { g.fillStyle = "#fff6d0"; g.fillRect(u.x - w / 2, by, w * limita(p.hp / u.max, 0, 1), 2); }
    g.fillStyle = u.o < 0 ? "#e8c040" : propia ? "#5ee06a" : "#ff5040"; g.fillRect(u.x - w / 2, by, w * limita(u.hp / u.max, 0, 1), 2);
    if (u.maxm && (u.hero || sel)) { g.fillStyle = "#4aa0ff"; g.fillRect(u.x - w / 2, by + 2.5, w * u.mana / u.maxm, 1.5); }
    if (u.hero) { g.fillStyle = color; g.fillRect(u.x - w / 2 - 7, by - 2, 7, 7); g.fillStyle = "#fff"; g.font = "bold 6px system-ui"; g.textAlign = "center"; g.fillText(u.lv, u.x - w / 2 - 3.5, by + 3.6); g.textAlign = "left"; if (u.pts && u.o === V.yo) { g.fillStyle = "#ffe060"; g.font = "bold 9px system-ui"; g.fillText("+", u.x + w / 2 + 1, by + 4); } }
  }
}
function barra(g, x, y, w, f, color) { g.fillStyle = "#14100c"; g.fillRect(x - w / 2 - .5, y - .5, w + 1, 4); g.fillStyle = color; g.fillRect(x - w / 2, y, w * limita(f, 0, 1), 3); }
function dibujarEdificio(g, e, noche) {
  const yo = G.jug[V.yo], tam = e.tam * TILE, x0 = e.tx * TILE, y0 = e.ty * TILE + tam;
  const visible = veo(e.x, e.y);
  const sel = V.sel.includes(e.id);
  if (sel) { g.strokeStyle = "#fff"; g.lineWidth = 1.2; g.strokeRect(x0 - 2, e.ty * TILE - 2, tam + 4, tam + 4); }
  const mx = e.tx * TILE + tam / 2 - EC_W / 2, my = y0 - EC_PIE;
  if (e.k === "m") {
    const art = recorteCelda("mina");
    g.drawImage(art, mx, my);
    if (e.oro <= 0) { g.globalAlpha = .55; g.drawImage(IMG.bruma, 0, 0, 48, 48, x0, y0 - tam, tam, tam); g.globalAlpha = 1; }
    else if (visible && (V.t * 2 | 0) % 3 !== 2) { const k = V.t * 2 | 0; g.drawImage(IMG.luz, 36, 0, 16, 16, x0 + 6 + k * 13 % (tam - 16), y0 - 34 + k * 7 % 22, 7, 7); }
    return;
  }
  if (e.k === "n") {
    g.drawImage(recorteCelda(e.tipo), mx, my);
    if (e.tipo === "fuente") for (let i = 0; i < 8; i++) { const f = (V.t * 1.3 + i / 8) % 1, lado = i % 2 ? 1 : -1; g.fillStyle = "#c8f4ff"; g.fillRect(e.x + lado * f * 12, y0 - 14 - Math.sin(f * 3.14) * 9 + f * 10, 1.5, 1.5); }
    return;
  }
  const j = G.jug[e.o];
  const art = artEdificio(j.raza, e.tipo, e.tier);
  const arriba = y0 - art.alto;
  if (e.obra < 1) {
    const h = Math.round(art.alto * (.25 + .75 * e.obra)), corte = EC_PIE - h;
    g.globalAlpha = .3; g.drawImage(art, mx, my); g.globalAlpha = 1;
    g.drawImage(art, 0, corte, EC_W, EC_H - corte, mx, my + corte, EC_W, EC_H - corte);
    // andamios: postes y tablas de los assets
    const poste = IMG.objetos;
    for (const q of [0, tam - 8]) for (let k = 0; k < h; k += 8) g.drawImage(poste, 16, 528, 16, 16, x0 + q, y0 - 8 - k, 8, 8);
  } else g.drawImage(art, mx, my);
  if (e.golpe > 0) { g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = .35; g.drawImage(art, mx, my); g.restore(); }
  if (e.obra >= 1) {
    const ondea = Math.sin(V.t * 4 + e.id) * .6;
    if (e.tipo !== "pozo") g.drawImage(bandera(j.color), x0 + tam - 9, y0 - 15 + ondea, 14, 14);
  }
  if (e.obra >= 1 && e.hp < e.max * .5 && visible) for (let i = 0; i < (e.hp < e.max * .25 ? 3 : 1); i++) {
    const f = (V.t * .8 + i * .33) % 1; g.globalAlpha = .55 * (1 - f); g.drawImage(IMG.luz, 18, 4, 30, 30, e.x + (i - 1) * 10 + f * 5 - 6, e.y - 14 - f * 24, 8 + f * 8, 8 + f * 8); g.globalAlpha = 1;
    g.fillStyle = i % 2 ? "#ffb030" : "#ff6020"; g.fillRect(e.x + (i - 1) * 10 - 2, e.y - 6 - (V.t * 20 + i) % 3, 4, 5);
  }
  if (e.obra >= 1 && e.cola.length && e.equipo === yo.equipo) { const c = e.cola[0]; barra(g, e.x, y0 + 2, tam * .7, 1 - c.t / c.tt, "#6ac8ff"); }
  if (e.obra < 1) barra(g, e.x, y0 + 2, tam * .8, e.obra, "#f2c14e");
  if (sel || e.hp < e.max - 1) barra(g, e.x, Math.max(arriba - 4, y0 - tam - 14), tam * .8, e.hp / e.max, e.equipo === yo.equipo ? "#5ee06a" : "#ff5040");
  if (e.dentro.length) { g.fillStyle = "#fff"; g.font = "bold 7px system-ui"; g.fillText("●".repeat(e.dentro.length), x0 + 4, y0 - 2); }
}

function dibujar(g, dt) {
  const N = G.N, c = T.tema, noche = esDeNoche();
  V.t += dt;
  if ((T.nieblaT -= dt) <= 0) { T.nieblaT = .2; calcularNiebla(); }
  for (const a of G.cambiosMapa) pintarCasilla(a % N, a / N | 0);
  G.cambiosMapa.length = 0;
  const vw = V.w / V.z, vh = V.h / V.z;
  V.x = limita(V.x, -40, N * TILE - vw + 40); V.y = limita(V.y, -40, N * TILE - vh + 110);
  let cx = V.x, cy = V.y;
  if (V.sacude > 0) { V.sacude -= dt; cx += (Math.random() - .5) * 4; cy += (Math.random() - .5) * 4; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#06080e"; g.fillRect(0, 0, V.w, V.h);
  g.setTransform(V.z, 0, 0, V.z, -Math.round(cx * V.z), -Math.round(cy * V.z));
  g.imageSmoothingEnabled = false;
  g.drawImage(T.suelo, 0, 0);
  const tx0 = Math.max(0, cx / TILE | 0), ty0 = Math.max(0, cy / TILE | 0), tx1 = Math.min(N - 1, (cx + vw) / TILE | 0), ty1 = Math.min(N - 1, (cy + vh) / TILE + 3 | 0);
  // agua en movimiento: brillos de los assets que se desplazan
  g.globalAlpha = .22;
  const ox = V.t * 4, oy = V.t * 1.7;
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) if (G.t[y * N + x] === T_AGUA) g.drawImage(IMG.brillo, ((x * TILE + ox | 0) % 48 + 48) % 48, ((y * TILE + oy | 0) % 48 + 48) % 48, 16, 16, x * TILE, y * TILE, TILE, TILE);
  g.globalAlpha = 1;
  // tierra podrida de la cripta
  for (const e of G.ents) if (e.k === "b" && (e.tipo === "sede" || e.tipo === "granja") && e.hp > 0 && G.jug[e.o].raza === "cripta" && seVe(e)) {
    const r = e.tipo === "sede" ? 150 : 100;
    const gr = g.createRadialGradient(e.x, e.y, r * .3, e.x, e.y, r); gr.addColorStop(0, "rgba(46,20,66,.55)"); gr.addColorStop(.85, "rgba(46,20,66,.4)"); gr.addColorStop(1, "rgba(46,20,66,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(e.x, e.y, r, 0, 6.29); g.fill();
  }
  // marcas en el suelo
  for (let i = V.marcas.length - 1; i >= 0; i--) {
    const m = V.marcas[i]; if ((m.t += dt) > .7) { V.marcas.splice(i, 1); continue; }
    const k = m.t / .7, r = 4 + 11 * Math.max(0, 1 - k * 2.2);
    g.fillStyle = m.color; g.globalAlpha = 1 - k * k;
    for (let q = 0; q < 4; q++) { const a = q * 1.57 + .785 + V.t * 2, c = Math.cos(a), s = Math.sin(a) * .65; g.beginPath(); g.moveTo(m.x + c * r, m.y + s * r); g.lineTo(m.x + c * (r + 6) - s * 4, m.y + s * (r + 6) + c * 2.5); g.lineTo(m.x + c * (r + 6) + s * 4, m.y + s * (r + 6) - c * 2.5); g.fill(); }
    g.strokeStyle = m.color; g.lineWidth = 1.2; g.beginPath(); g.ellipse(m.x, m.y, 3 + k * 9, 2 + k * 6, 0, 0, 6.29); g.stroke(); g.globalAlpha = 1;
  }
  // punto de reunion
  for (const id of V.sel) { const e = ent(id); if (e && e.k === "b" && e.o === V.yo && e.reunion) { const r = e.reunion; g.strokeStyle = "rgba(255,255,255,.4)"; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(r.x, r.y); g.stroke(); g.setLineDash([]); g.fillStyle = "#4a3418"; g.fillRect(r.x, r.y - 14, 1.5, 15); g.fillStyle = G.jug[V.yo].color; g.fillRect(r.x + 1.5, r.y - 14, 8, 5); } }
  // todo lo que tiene altura, de atras hacia adelante
  const capa = [];
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const t = G.t[y * N + x];
    if (t === T_ARBOL) capa.push([y * TILE + 14, 0, x, y]);
    else if (t === T_ROCA) capa.push([y * TILE + 15, 1, x, y]);
  }
  const margen = 60, enVista = e => e.x > cx - margen && e.x < cx + vw + margen && e.y > cy - margen && e.y < cy + vh + margen;
  const aire = [];
  for (const e of G.ents) {
    if (!enVista(e) || e.muerto || e.oculto || !seVe(e)) continue;
    if (e.k === "u") (e.aire ? aire : capa).push([e.y + 2, 2, e]);
    else if (!(e.k === "m" && e.pozo)) capa.push([e.ty * TILE + e.tam * TILE - 4, 3, e]);
  }
  for (const s of G.suelo) if (veo(s.x, s.y)) capa.push([s.y, 4, s]);
  capa.sort((a, b) => a[0] - b[0]);
  const ar = T.tema.arboles;
  for (const it of capa) {
    switch (it[1]) {
      case 0: {
        const x = it[2], y = it[3], r = ruido(x, y, 7), idx = ar[r * ar.length | 0];
        const mueve = Math.sin(V.t * 1.3 + x * .7 + y) * .35;
        g.drawImage(T.deco, idx * 16, 16, 16, 16, x * TILE - 4 + mueve + (ruido(x, y, 8) - .5) * 3, y * TILE - 10 + (ruido(x, y, 9) - .5) * 3, 24, 25);
        break;
      }
      case 1: g.drawImage(IMG.deco, (ruido(it[2], it[3], 3) < .5 ? 4 : 5) * 16, 96, 16, 16, it[2] * TILE - 1, it[3] * TILE - 2, 18, 18); break;
      case 2: dibujarUnidad(g, it[2]); break;
      case 3: dibujarEdificio(g, it[2], noche); break;
      case 4: { const s = it[2], ic = OBJETOS[s.k].ic, f = Math.sin(V.t * 3 + s.id) * 1.5; g.fillStyle = "rgba(255,230,120,.35)"; g.beginPath(); g.ellipse(s.x, s.y + 1, 8 + f, 4, 0, 0, 6.29); g.fill(); g.drawImage(IMG.objetos, ic[0] * 16, ic[1] * 16, 16, 16, s.x - 6, s.y - 12 + f, 12, 12); break; }
    }
  }
  for (const it of aire.sort((a, b) => a[0] - b[0])) dibujarUnidad(g, it[2]);
  // proyectiles
  for (const b of G.balas) {
    if (!veo(b.x, b.y)) continue;
    const dx = (b.tx || b.x) - b.x, dy = (b.ty || b.y) - b.y, l = Math.hypot(dx, dy) || 1;
    const alto = b.arco ? Math.sin(Math.min(1, l / 100) * 3.14) * 18 : 0;
    g.strokeStyle = b.color; g.globalAlpha = .45; g.lineWidth = b.gordo ? 3 : 1.2; g.beginPath(); g.moveTo(b.x - dx / l * 14, b.y - dy / l * 14 - alto); g.lineTo(b.x, b.y - alto); g.stroke(); g.globalAlpha = .9; g.lineWidth = b.gordo ? 2 : .9; g.beginPath(); g.moveTo(b.x - dx / l * 6, b.y - dy / l * 6 - alto); g.lineTo(b.x, b.y - alto); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = b.color; const s = b.gordo ? 4 : 2.4; g.fillRect(b.x - s / 2, b.y - s / 2 - alto, s, s);
  }
  // efectos
  for (let i = V.fx.length - 1; i >= 0; i--) {
    const f = V.fx[i]; f.t += dt;
    if (f.t >= f.dur) { V.fx.splice(i, 1); continue; }
    const k = f.t / f.dur;
    g.globalAlpha = 1 - k * k;
    switch (f.n) {
      case "polvo": g.fillStyle = "rgba(190,170,130,.55)"; g.beginPath(); g.ellipse(f.x, f.y - k * 3, 2 + k * 3, 1 + k * 1.6, 0, 0, 6.29); g.fill(); break;
      case "choque": g.strokeStyle = "#fffbe0"; g.lineWidth = 1.6 * (1 - k); for (let q = 0; q < 3; q++) { const a = f.a + q * 2.09, r = 2 + k * 7; g.beginPath(); g.moveTo(f.x + Math.cos(a) * r * .4, f.y + Math.sin(a) * r * .4); g.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); g.stroke(); } break;
      case "p": f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 90 * dt; g.fillStyle = f.color; g.fillRect(f.x, f.y, 2, 2); break;
      case "aro": g.strokeStyle = f.color; g.lineWidth = 2.5 * (1 - k) + .5; g.beginPath(); g.ellipse(f.x, f.y, f.r * (.3 + .7 * k), f.r * (.3 + .7 * k) * .7, 0, 0, 6.29); g.stroke(); break;
      case "cruz": g.fillStyle = f.color; g.fillRect(f.x - 1, f.y - 3 - k * 10, 2, 6); g.fillRect(f.x - 3, f.y - 1 - k * 10, 6, 2); break;
      case "humo": g.fillStyle = "rgba(120,110,100,.8)"; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(f.x + (q - 1) * 5 * (1 + k), f.y - k * 12 - q * 2, 3 + k * 5, 0, 6.29); g.fill(); } break;
      case "pilar": g.fillStyle = f.color; g.globalAlpha = .6 * (1 - k); g.fillRect(f.x - 7 * (1 - k * .5), f.y - 60, 14 * (1 - k * .5), 62); break;
      case "gota": g.strokeStyle = f.color; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x + 8 * (1 - k), f.y - 34 * (1 - k)); g.lineTo(f.x + 11 * (1 - k), f.y - 44 * (1 - k) - 3); g.stroke(); if (k > .75) g.strokeRect(f.x - 3, f.y - 1, 6, 2); break;
      case "rayo": { g.strokeStyle = f.color; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x, f.y); for (let q = 1; q < 6; q++) g.lineTo(f.x + (f.x2 - f.x) * q / 6 + (Math.random() - .5) * 9, f.y + (f.y2 - f.y) * q / 6 + (Math.random() - .5) * 9); g.lineTo(f.x2, f.y2); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = .8; g.stroke(); break; }
      case "cadaver": {
        const c = Math.min(1, k * 3.2), atras = -f.mira * c * 6, brinco = Math.sin(c * 3.14) * 5;
        g.save(); g.translate(f.x + atras, f.y - brinco); g.rotate(-f.mira * c * 1.5); g.globalAlpha = 1 - Math.max(0, k - .55) / .45; sprite(g, f.spr, 0, 0, 2, f.mira);
        if (k < .2) { g.globalCompositeOperation = "lighter"; sprite(g, f.spr, 0, 0, 2, f.mira); }
        g.restore();
        if (k > .3) { g.globalAlpha = (1 - k) * .9; g.fillStyle = "#cfe6ff"; g.beginPath(); g.arc(f.x + atras + Math.sin(k * 14) * 2, f.y - 6 - (k - .3) * 34, 2.2, 0, 6.29); g.fill(); }
        break;
      }
      case "texto": g.font = "bold 8px system-ui"; g.textAlign = "center"; g.lineWidth = 2; g.strokeStyle = "#000"; g.strokeText(f.txt, f.x, f.y - k * 12); g.fillStyle = f.color; g.fillText(f.txt, f.x, f.y - k * 12); g.textAlign = "left"; break;
    }
    g.globalAlpha = 1;
  }
  // noche
  T.oscuro = limita((T.oscuro || 0) + (noche ? dt : -dt) * .25, 0, 1);
  if (T.oscuro > 0) {
    g.fillStyle = `rgba(14,24,72,${.36 * T.oscuro})`; g.fillRect(cx - 2, cy - 2, vw + 4, vh + 4);
    g.globalCompositeOperation = "lighter";
    for (const e of G.ents) {
      if (e.muerto || !enVista(e) || !veo(e.x, e.y)) continue;
      let col = null, r = 0;
      if (e.k === "b" && e.obra >= 1) { col = LUZ_RAZA[G.jug[e.o].raza]; r = e.tam * 15; }
      else if (e.k === "n") { col = e.tipo === "fuente" ? "#70d0ff" : "#ffb050"; r = 36; }
      else if (e.k === "u" && e.hero) { col = "#ffd890"; r = 22; }
      if (!col) continue;
      g.globalAlpha = T.oscuro * (.34 + Math.sin(V.t * 7 + e.id) * .04);
      const by = e.k === "u" ? e.y - 6 : e.ty * TILE + e.tam * TILE - 12;
      g.drawImage(resplandor(col), e.x - r, by - r, r * 2, r * 2);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  }
  ambiente(g, cx, cy, vw, vh, noche);
  // niebla
  g.imageSmoothingEnabled = true;
  g.drawImage(T.niebla, 0, 0, N * TILE, N * TILE);
  g.imageSmoothingEnabled = false;
}

// pajaros de dia, luciernagas de noche, nieve u hojas segun el mapa y jirones de niebla
function ambiente(g, cx, cy, vw, vh, noche) {
  const N = G.N, t = V.t, W = N * TILE, mod = (a, m) => ((a % m) + m) % m;
  g.globalAlpha = noche ? .1 : .07;
  for (let i = 0; i < 4; i++) g.drawImage(IMG.bruma, mod(i * 397 + t * (5 + i), W + 320) - 320, mod(i * 613 + i * i * 71, W) - 100, 320, 200);
  g.globalAlpha = 1;
  if (noche && G.mapa.tema !== "nieve") {
    for (let i = 0; i < 26; i++) {
      const x = cx + mod(i * 137 + Math.sin(t * .7 + i) * 30 - cx, vw), y = cy + mod(i * 91 + Math.cos(t * .5 + i * 2) * 22 - cy, vh);
      g.globalAlpha = .5 + Math.sin(t * 3 + i * 1.7) * .5; g.drawImage(resplandor("#d0ff70"), x - 4, y - 4, 8, 8); g.fillStyle = "#f4ffb0"; g.fillRect(x, y, 1, 1);
    }
    g.globalAlpha = 1;
  }
  if (!noche) for (let i = 0; i < 4; i++) {
    const x = mod(i * 431 + t * (26 + i * 5), W + 200) - 100, y = mod(i * 283 + Math.sin(t * .6 + i) * 30 + i * 57, W);
    if (x < cx - 20 || x > cx + vw + 20 || y < cy - 20 || y > cy + vh + 20) continue;
    const fila = i % 2, cuadro = 4 + (t * 8 + i | 0) % 3;
    g.globalAlpha = .28; g.fillStyle = "#000"; g.fillRect(x + 5, y + 26, 6, 2); g.globalAlpha = 1;
    g.drawImage(IMG.bichos, cuadro * 16, fila * 16, 16, 16, x, y, 13, 13);
  }
  const tema = G.mapa.tema;
  if (tema !== "verano") for (let i = 0; i < 70; i++) {
    const x = cx + mod(i * 97 + t * (tema === "nieve" ? 9 : 22) + Math.sin(t + i) * 8 - cx, vw), y = cy + mod(i * 53 + t * (tema === "nieve" ? 20 + i % 5 * 4 : 13) - cy, vh);
    g.fillStyle = tema === "nieve" ? "rgba(255,255,255,.85)" : ["#d8782a", "#b84a20", "#e0a030"][i % 3];
    g.fillRect(x, y, tema === "nieve" ? 1 + (i % 7 === 0) : 2, tema === "nieve" ? 1 + (i % 7 === 0) : 1);
  }
}

function dibujarMini(g, w) {
  const N = G.N, k = w / N, c = T.tema, m = T.mini.getContext("2d");
  if (!T.miniT || V.t - T.miniT > 2) {
    T.miniT = V.t;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const t = G.t[y * N + x]; m.fillStyle = t === T_ARBOL ? c.bosque : t === T_AGUA ? c.agua : t === T_CAMINO ? c.camino : t === T_ROCA ? "#777" : c.pasto; m.fillRect(x, y, 1, 1); }
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(T.mini, 0, 0, w, w);
  g.imageSmoothingEnabled = true; g.drawImage(T.niebla, 0, 0, w, w);
  const p = k / TILE;
  for (const e of G.ents) {
    if (e.muerto || e.oculto || !seVe(e)) continue;
    if (e.k === "m") { if (!e.pozo) { g.fillStyle = "#ffd650"; g.fillRect(e.x * p - 2, e.y * p - 2, 4, 4); } }
    else if (e.k === "n") { g.fillStyle = e.tipo === "fuente" ? "#70f0ff" : "#e0a0ff"; g.fillRect(e.x * p - 2, e.y * p - 2, 4, 4); }
    else { g.fillStyle = e.o < 0 ? "#e8a030" : G.jug[e.o].color; const s = e.k === "b" ? Math.max(3, e.tam * k) : e.hero ? 4 : 2.4; g.fillRect(e.x * p - s / 2, e.y * p - s / 2, s, s); if (e.hero) { g.strokeStyle = "#fff"; g.lineWidth = 1; g.strokeRect(e.x * p - s / 2 - .5, e.y * p - s / 2 - .5, s + 1, s + 1); } }
  }
  for (const a of V.alertas || []) if (V.t - a.t0 < 4 && (V.t * 5 | 0) % 2) { g.strokeStyle = "#ff3020"; g.lineWidth = 2; g.strokeRect(a.x * p - 6, a.y * p - 6, 12, 12); }
  g.strokeStyle = "#fff"; g.lineWidth = 1; g.strokeRect(V.x * p, V.y * p, V.w / V.z * p, V.h / V.z * p);
}
