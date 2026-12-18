// modo ligero para celulares: menos efectos de pantalla completa (7 fps antes)
const LITE = matchMedia("(pointer:coarse)").matches || "ontouchstart" in window || /[?&]movil/.test(location.search);
// Shattered Knight: dibujo del mundo, efectos y sonidos de los eventos. Solo lee la "foto" (V), nunca la simulación.
"use strict";

const IMG = { s: {}, t: {}, i: {}, agua: [], fondo: null, obj: null, vela: null, trampas: null, brillo: null };
function cargarImagenes() {
  const pend = [];
  const nueva = (src) => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(im); im.src = src; });
  pend.push(nueva("img/t/objetos.png").then(im => IMG.obj = im)); IMG.deco = {}; for (const n of DECO_ARCHIVOS) pend.push(nueva("img/deco/" + n + ".png").then(im => IMG.deco[n] = im)); pend.push(nueva("img/fx/swamp_mist.png").then(im => IMG.mist = im)); pend.push(nueva("img/fx/fx_light.png").then(im => IMG.fxl = im)); pend.push(nueva("img/t/vela.png").then(im => IMG.vela = im)); pend.push(nueva("img/t/trampas.png").then(im => IMG.trampas = im)); pend.push(nueva("img/t/brillo_agua.png").then(im => IMG.brillo = im));
  IMG.ui = {}; for (const n of ["ventana", "ventana2", "barras", "pergamino"]) pend.push(nueva("img/ui/" + n + ".png").then(im => IMG.ui[n] = im));
  for (let k = 0; k < 5; k++) pend.push(nueva("img/t/water" + k + ".png").then(im => IMG.agua[k] = im));
  for (const n of Object.keys(ATLAS)) pend.push(nueva("img/s/" + n + ".png").then(im => IMG.s[n] = im));
  for (const b of BIOMAS) for (const n of [b.tiles, b.alt]) if (n) pend.push(nueva("img/t/" + n + ".png").then(im => IMG.t[n] = im));
  for (const n of ["swords", "ranged", "polearms", "wands", "daggers", "ammo", "potions", "gold", "items", "gnoll_tomahawks", "artifacts", "skills"]) pend.push(nueva("img/i/" + n + ".png").then(im => IMG.i[n] = im));
  return Promise.all(pend);
}
const tintes = new Map();
function conTinte(nombre, cuadro, color, alpha) {
  alpha = Math.round(alpha * 6) / 6;
  const k = nombre + cuadro + color + alpha;
  let c = tintes.get(k); if (c) return c;
  const [w, h] = ATLAS[nombre]; c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); g.drawImage(IMG.s[nombre], cuadro * w, 0, w, h, 0, 0, w, h);
  g.globalCompositeOperation = "source-atop"; g.globalAlpha = alpha; g.fillStyle = color; g.fillRect(0, 0, w, h);
  tintes.set(k, c); return c;
}
const contornos = new Map();
function conContorno(nombre, cuadro) {            // el contorno rojo de los enemigos, dibujado una sola vez por cuadro de animación
  const k = nombre + "|" + cuadro; let c = contornos.get(k); if (c) return c;
  const [w, h] = ATLAS[nombre], t = conTinte(nombre, cuadro, "#e01818", 1);
  c = document.createElement("canvas"); c.width = w + 2; c.height = h + 2; const x = c.getContext("2d");
  for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.drawImage(t, 1 + ex, 1 + ey);
  contornos.set(k, c); return c;
}
function spriteContorno(g, nombre, cuadro, x, y, flip, esc, alpha, giro, sy) {
  const a = ATLAS[nombre], im = IMG.s[nombre]; if (!a || !im) return;
  const [w, h] = a; esc = esc || 1;
  g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1); if (esc !== 1) g.scale(esc, esc); if (giro) g.rotate(giro); if (sy && sy !== 1) g.scale(1 / sy > 1 ? 1 + (1 - sy) * .6 : 1 + (1 - sy) * .6, sy);
  g.globalAlpha = alpha; g.drawImage(conContorno(nombre, cuadro), -w / 2 - 1, -h - 1); g.restore();
}
// sprite con los pies en (x, y); esc: tamaño; flip: espejo
function sprite(g, nombre, cuadro, x, y, flip, esc, tinte, alpha, giro, sy) {
  const a = ATLAS[nombre], im = IMG.s[nombre]; if (!a || !im) return;
  const [w, h] = a; esc = esc || 1;
  g.save(); g.translate(Math.round(x), Math.round(y)); if (flip) g.scale(-1, 1); if (esc !== 1) g.scale(esc, esc); if (giro) g.rotate(giro); if (sy && sy !== 1) g.scale(1 / sy > 1 ? 1 + (1 - sy) * .6 : 1 + (1 - sy) * .6, sy);
  if (alpha !== undefined) g.globalAlpha = alpha;
  if (tinte) g.drawImage(conTinte(nombre, cuadro, tinte[0], tinte[1]), -w / 2, -h); else g.drawImage(im, cuadro * w, 0, w, h, -w / 2, -h, w, h);
  g.restore();
}
function iconoArma(g, a, x, y, esc, giro) {
  const b = ARMAS[a.id], im = IMG.i[b.icono[0]]; if (!im) return;
  g.save(); g.translate(Math.round(x), Math.round(y)); if (giro !== undefined) g.rotate(giro); if (esc) g.scale(esc, esc);
  g.drawImage(im, b.icono[1] * 16, (b.icono[2] || 0) * 16, 16, 16, -8, -8, 16, 16); g.restore();
}
// animación de cada especie: cuadros quieto y caminando
const ANIM = { bossnecro: [[0, 1, 2, 3, 2, 1], [0, 1, 2, 3]], goo: [[0, 1], [0, 1]], slime: [[0, 1], [0, 1]], slimeking: [[0, 1], [0, 1]], dm300: [[0, 1], [2, 3]], dm200: [[0, 1], [2, 3, 4]], qliphoth: [[0, 1], [0, 1]], swarm: [[0, 1], [0, 1]], bat: [[0, 1], [0, 1, 2, 1]], bee: [[0, 1], [0, 1]], eye: [[0, 1], [0, 1]], spinner: [[0, 1], [2, 3, 4]], mimic: [[0], [0]] };
const ENEMIGOS_KEYS = Object.keys(ENEMIGOS);
const ANIMD = {"rat":{"i":[0,0,0,1],"r":[6,7,8,9,10],"a":[2,3,4,5,0],"d":[11,12,13,14],"ri":14,"ii":2},"gnoll":{"i":[0,0,0,1,0,0,1,1],"r":[4,5,6,7],"a":[2,3,0],"d":[8,9,10],"ri":12,"ii":2},"crab":{"i":[0,1,0,2],"r":[3,4,5,6],"a":[7,8,9],"d":[10,11,12,13],"ri":15,"ii":5},"swarm":{"i":[0,1,2,3,4,5],"r":[0,1,2,3,4,5],"a":[6,7,8,9],"d":[10,11,12,13,14],"ri":15,"ii":15},"skeleton":{"i":[0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,3],"r":[4,5,6,7,8,9],"a":[14,15,16],"d":[10,11,12,13],"ri":15,"ii":12},"thief":{"i":[0,0,0,1,0,0,0,0,1],"r":[0,0,2,3,3,4],"a":[10,11,12,0],"d":[5,6,7,8,9],"ri":15,"ii":1},"bat":{"i":[0,1],"r":[0,1],"a":[2,3,0,1],"d":[4,5,6],"ri":12,"ii":8},"brute":{"i":[0,0,0,1,0,0,1,1],"r":[4,5,6,7],"a":[2,3,0],"d":[8,9,10],"ri":12,"ii":2},"spinner":{"i":[0,1],"r":[1,2,3,1,4,5],"a":[1,5,6],"d":[0,7,8,9],"ri":15,"ii":10},"warlock":{"i":[0,0,0,1,0,0,1,1],"r":[0,2,3,4],"a":[0,5,6],"d":[0,7,8,8,9,10],"ri":12,"ii":2},"monk":{"i":[1,0,1,2],"r":[11,12,13,14,15,16],"a":[3,4,3,4],"d":[1,7,8,8,9,10],"ri":15,"ii":6},"eye":{"i":[0,1,2],"r":[5,6],"a":[4,3],"d":[7,8,9],"ri":12,"ii":8},"scorpio":{"i":[0,0,0,0,0,0,0,0,1,2,1,2,1,2],"r":[5,5,6,6],"a":[0,3,4],"d":[0,7,8,9,10],"ri":8,"ii":12},"wraith":{"i":[0,1],"r":[0,1],"a":[0,2,3],"d":[0,4,5,6,7],"ri":10,"ii":5},"statue":{"i":[0,0,0,0,0,1,1],"r":[2,3,4,5,6,7],"a":[8,9,10],"d":[11,12,13,14,15,15],"ri":15,"ii":2},"mimic":{"i":[0,0,0,1,1],"r":[0,1,2,3,3,2,1],"a":[0,4,5,6],"d":[7,8,9],"ri":10,"ii":5},"fire_elemental":{"i":[0,1,2],"r":[0,1,3],"a":[4,5,6],"d":[7,8,9,10,11,12,13,12],"ri":12,"ii":10},"bee":{"i":[0,1,1,0,2,2],"r":[0,1,1,0,2,2],"a":[3,4,5,6],"d":[7,8,9,10],"ri":15,"ii":12},"goo":{"i":[0,1],"r":[0,1],"a":[3,4,5,0],"d":[5,5,6,7,7],"ri":10,"ii":10},"tengu":{"i":[0,0,0,1],"r":[2,3,4,5,0],"a":[6,7,7,0],"d":[8,9,10,10,10,10,10,10],"ri":15,"ii":2},"king":{"i":[0,0,0,0,0,0,0,0,0,0,0,0,1,2],"r":[3,4,5,6,7,8],"a":[9,10,11],"d":[12,13,14,15],"ri":15,"ii":12}};   // cuadros reales de Shattered Pixel Dungeon (datos/Remixed)
function cuadroDe(nombre, mueve, t, ataca) {
  const n = (ATLAS[nombre] || [0, 0, 1])[2], d = ANIMD[nombre];
  if (d) {
    if (ataca) { const l = d.a; return Math.min(l[Math.min(l.length - 1, Math.floor(ataca * l.length))], n - 1); }
    const l = mueve ? d.r : d.i, f = l[Math.floor(t * (mueve ? d.ri : Math.min(d.ii, 4))) % l.length]; return Math.min(f, n - 1);
  }
  const an = ANIM[nombre], idle = an ? an[0] : [0, 1], run = an ? an[1] : (n >= 8 ? [2, 3, 4, 5, 6] : [0, 1]);
  const lista = mueve ? run : idle, f = lista[Math.floor(t * (mueve ? 10 : 3)) % lista.length];
  return Math.min(f, n - 1);
}

// ------------------------------------------------------------ efectos locales
const fx = [];
const efecto = (d, f) => fx.push({ t: 0, d, f });
const numeros = [];
function px(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }
function anilloPx(g, x, y, r, c, grosor) {
  g.fillStyle = c; const n = Math.max(12, Math.round(r * 2.2));
  for (let i = 0; i < n; i++) { const a = i / n * TAU; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * .8), grosor || 1, grosor || 1); }
}
function sombra(g, x, y, rx, ry, a, c) {
  x = Math.round(x); y = Math.round(y); a = a === undefined ? 1 : a; c = c || "0,0,0";
  g.fillStyle = "rgba(" + c + "," + (.16 * a) + ")"; g.beginPath(); g.ellipse(x, y, rx + 1.5, ry + 1, 0, 0, TAU); g.fill();
  g.fillStyle = "rgba(" + c + "," + (.3 * a) + ")"; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
}
let auraRoja = null;
function brilloRojo() {
  if (auraRoja) return auraRoja;
  auraRoja = document.createElement("canvas"); auraRoja.width = auraRoja.height = 32; const c = auraRoja.getContext("2d");
  const gr = c.createRadialGradient(16, 16, 1, 16, 16, 16); gr.addColorStop(0, "rgba(255,40,30,.85)"); gr.addColorStop(.5, "rgba(230,20,20,.45)"); gr.addColorStop(1, "rgba(200,0,0,0)");
  c.fillStyle = gr; c.fillRect(0, 0, 32, 32); return auraRoja;
}
const swings = {};      // golpe en curso de cada jugador
let ULTV = null;
const UI = { banner: null, shake: 0, flash: 0, musicaJefe: false };
function procesarEventos(evs) {
  for (const [t, x, y, a0, b] of evs) { let a = a0;
    if (t === "sfx") Audio_.sfx(a, x, y);
    else if (t === "num") numeros.push({ x, y, v: a, tipo: b, t: 0 });
    else if (t === "msg") numeros.push({ x, y, v: a, tipo: 9, t: 0 });
    else if (t === "shake") UI.shake = Math.max(UI.shake, a);
    else if (t === "chispa") { const c = PAL[a] || "#fff"; efecto(.25, (g, k) => { for (let i = 0; i < 5; i++) { const an = i * 1.3 + x, r = 2 + k * 6; px(g, x + Math.cos(an) * r, y + Math.sin(an) * r, 1 + (k < .4 ? 1 : 0), 1 + (k < .4 ? 1 : 0), k < .5 ? "#fff" : c); } }); }
    else if (t === "boom") { efecto(.45, (g, k) => { anilloPx(g, x, y, a * (.3 + k * .8), k < .5 ? "#fff0a0" : "#ff8030", 2); if (k < .3) { g.globalAlpha = .5 * (1 - k * 3); g.fillStyle = "#ffd060"; g.beginPath(); g.arc(x, y, a * .7, 0, TAU); g.fill(); g.globalAlpha = 1; } for (let i = 0; i < 8; i++) { const an = i / 8 * TAU + x, r = a * (.2 + k) * 1.1; px(g, x + Math.cos(an) * r, y + Math.sin(an) * r * .8, 2, 2, "#ffc060"); } }); }
    else if (t === "onda") { const c = PAL[b] || "#fff", ch = []; for (let q = 0; q < 14; q++) ch.push([Math.random() * TAU, .6 + Math.random() * .5]);
      efecto(.55, (g, k) => { const R = a * (.15 + k * .85), e = 1 - (1 - k) * (1 - k); g.globalAlpha = (1 - k) * .3; g.fillStyle = c; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
        g.globalAlpha = 1 - k * .5; anilloPx(g, x, y, R, "#fff", 1); anilloPx(g, x, y, R * .94, c, 2); anilloPx(g, x, y, R * .7, c, 1);
        for (const [an, v] of ch) { const r0 = R * .55 * v, r1 = R * v * .98; g.globalAlpha = (1 - k) * .9; for (let m = 0; m < 4; m++) { const rr = r0 + (r1 - r0) * m / 4; px(g, x + Math.cos(an) * rr, y + Math.sin(an) * rr * .8, 2 - (m > 2 ? 1 : 0), 2 - (m > 2 ? 1 : 0), m > 2 ? "#fff" : c); } }
        g.globalAlpha = 1; }); }
    else if (t === "rayo") { const x2 = a, y2 = b, seg = []; for (let i = 1; i < 6; i++) seg.push([x + (x2 - x) * i / 6 + (Math.random() - .5) * 8, y + (y2 - y) * i / 6 + (Math.random() - .5) * 8]);
      efecto(.22, (g, k) => { g.globalAlpha = 1 - k; for (const [col, w] of [["#80b0ff", 3], ["#ffffff", 1]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (const [sx, sy] of seg) g.lineTo(sx, sy); g.lineTo(x2, y2); g.stroke(); } g.globalAlpha = 1; }); }
    else if (t === "cadena") { const x2 = a, y2 = b; efecto(.35, (g, k) => { const n = 9; g.globalAlpha = 1 - k * .8; for (let i = 0; i <= n; i++) { const f = i / n, cx = x + (x2 - x) * f, cy = y + (y2 - y) * f + Math.sin(f * 3.14) * -3; px(g, cx - 1, cy - 1, 3, 3, i % 2 ? "#8a8a98" : "#d0d0dc"); } g.globalAlpha = 1; }); }
    else if (t === "haz") { const x2 = a, y2 = b; efecto(.2, (g, k) => { g.globalAlpha = 1 - k; g.strokeStyle = "#ff5070"; g.lineWidth = 5 - k * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.globalAlpha = 1; }); }
    else if (t === "rayoCielo") UI.shake = Math.max(UI.shake, 2);
    else if (t === "spin") efecto(.35, (g, k) => { for (let j = 0; j < 3; j++) { const r = 20 + j * 6; g.globalAlpha = (1 - k) * (.9 - j * .25); for (let i = 0; i < 26; i++) { const an = k * 12 + i * .1 + j; px(g, x + Math.cos(an) * r, y - 2 + Math.sin(an) * r * .8, 2, 2, j ? "#bcd0ff" : "#fff"); } } g.globalAlpha = 1; });
    else if (t === "salto") { const an = a / 100; efecto(.3, (g, k) => { g.globalAlpha = (1 - k) * .7; for (let i = 0; i < 7; i++) px(g, x + Math.cos(an) * i * 7 * k * 2 + (Math.random() - .5) * 3, y + Math.sin(an) * i * 7 * k * 2 + 4, 3, 2, "#c8c0b8"); g.globalAlpha = 1; }); }
    else if (t === "golpe") {
      const an = a / 100, crit = b & 1, fuerte = b & 2, col = b & 4 ? "#ff9030" : b & 8 ? "#9fe8ff" : b & 16 ? "#8ae048" : crit ? "#ffe070" : "#ffffff", n = fuerte || crit ? 9 : 5, pts = [];
      for (let i = 0; i < n; i++) pts.push([an + (Math.random() - .5) * 1.7, 8 + Math.random() * 20, Math.random() < .5 ? col : "#c0302a"]);
      efecto(.28, (g, k) => { if (k < .35) { const L = (crit || fuerte ? 16 : 10) * (1 - k * 1.5); g.strokeStyle = "#fff"; g.lineWidth = crit ? 2 : 1; g.beginPath(); g.moveTo(x - Math.cos(an + 1.2) * L, y - Math.sin(an + 1.2) * L); g.lineTo(x + Math.cos(an + 1.2) * L, y + Math.sin(an + 1.2) * L); g.stroke(); g.globalAlpha = .55 * (1 - k * 2.5); g.fillStyle = col; g.beginPath(); g.arc(x, y, 5 + k * 12, 0, TAU); g.fill(); g.globalAlpha = 1; }
        for (const [aa, v, c] of pts) px(g, x + Math.cos(aa) * v * k, y + Math.sin(aa) * v * k + 9 * k * k, 2 - (k > .6 ? 1 : 0) | 0 || 1, 1 + (k < .5 ? 1 : 0), c); });
      if (crit) UI.shake = Math.max(UI.shake, 1.6);
    }
    else if (t === "muere") {
      { const nv = a & 3, gr = (a >> 2) & 1, izq = (a >> 3) & 1, ti = a >> 4, nm = ti > 0 ? ENEMIGOS_KEYS[ti - 1] : null, d = nm && ENEMIGOS[nm] ? ENEMIGOS[nm] : null, an = d && ANIMD[d.spr];
        if (d && an && nv < 2) { const esc = (d.esc || 1) * (gr ? 1.4 : 1), fr = an.d, tot = 1.5, vx = izq ? 40 : -40;
          efecto(tot, (g, k) => { const t_ = k * tot, i = Math.min(fr.length - 1, Math.floor(t_ * 11)), asent = Math.min(1, t_ * 5);
            const al = k < .6 ? 1 : 1 - (k - .6) / .4; const off = Math.min(1, t_ * 4) * 3 * (izq ? 1 : -1);
            sombra(g, x, y + 7, 6 * esc, 2.4 * esc, al * .8, "40,0,0");
            sprite(g, d.spr, Math.min(fr[i], ATLAS[d.spr][2] - 1), x + off, y + 8 + (1 - asent) * -3, !!izq, esc, i < 1 ? ["#ffffff", .8] : t_ > 1 ? ["#401010", Math.min(.6, (t_ - 1) * 1.5)] : null, al);
          }); } }
      const c = PAL[b] || "#c0302a", nn = (a & 3) === 2 ? 40 : (a & 3) === 1 ? 18 : 10, pts = []; const a_ = a & 3;
      a = a_; const n = nn;
      for (let i = 0; i < n; i++) pts.push([Math.random() * TAU, 20 + Math.random() * 60, Math.random() < .5 ? c : "#e8e0d0"]);
      efecto(a === 2 ? 1.1 : .55, (g, k) => { for (const [an, v, col] of pts) { const r = v * k * (a === 2 ? 1.6 : 1); px(g, x + Math.cos(an) * r, y + Math.sin(an) * r + 14 * k * k - 4, 2, 2, col); } if (a === 2) { g.globalAlpha = (1 - k) * .6; anilloPx(g, x, y, 10 + k * 70, "#fff", 2); g.globalAlpha = 1; } });
      if (a === 2) { UI.flash = .5; if (typeof cineIniciar === "function") cineIniciar("jefe", { x, y, nom: (UI.ultJefe || {}).nom, col: (UI.ultJefe || {}).col }); }
    }
    else if (t === "nace") efecto(.9, (g, k) => { const r = 9 * (1 - k * .4); anilloPx(g, x, y + 4, r, k < .7 ? "#c04040" : "#ffd0d0", 1); for (let i = 0; i < 4; i++) { const an = i * 1.57 + k * 5; px(g, x + Math.cos(an) * r * .7, y + 4 + Math.sin(an) * r * .5 - k * 8, 1, 2, "#ff7060"); } });
    else if (t === "puff") efecto(.4, (g, k) => { for (let i = 0; i < 6; i++) { const an = i / 6 * TAU, r = 3 + k * 10; px(g, x + Math.cos(an) * r, y + Math.sin(an) * r - 4, 3 - (k * 2) | 0, 3 - (k * 2) | 0, "#b8b0c0"); } });
    else if (t === "barril") efecto(.5, (g, k) => { for (let i = 0; i < 7; i++) { const an = i * 0.9 + 1, r = 14 * k; px(g, x + Math.cos(an) * r, y - 4 + Math.sin(an) * r + 12 * k * k, 2, 2, i % 2 ? "#8a5a2a" : "#5a3a1a"); } if (a) { anilloPx(g, x, y, 36 * k, "#ffb040", 2); } });
    else if (t === "pasto") efecto(.4, (g, k) => { for (let i = 0; i < 6; i++) { const an = i * 1.05 + 1, r = 9 * k; px(g, x + Math.cos(an) * r, y - 6 + Math.sin(an) * r * .6 - 8 * k * (1 - k), 2, 2, i % 2 ? "#6fa83a" : "#3e7a26"); } });
    else if (t === "cofre") efecto(.6, (g, k) => { for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, r = 4 + 16 * k; px(g, x + Math.cos(an) * r, y - 6 + Math.sin(an) * r - 10 * k, 2, 2, i % 2 ? "#ffe070" : "#fff"); } });
    else if (t === "tajo") {
      const an = a / 100, golpe = Math.floor(b / 10000), alc = Math.floor((b % 10000) / 100), arco = (b % 100) / 10;
      let pid = null; if (ULTV) for (const q of ULTV.j) if (Math.hypot(q.x - x, q.y - y) < 4) pid = q.i;
      if (pid !== null) { const w = swings[pid] || { lado: 1 }; swings[pid] = { t: performance.now() / 1000, a: an, golpe, alc, arco, lado: -w.lado }; }
      const lado = pid !== null ? swings[pid].lado : 1;
      if (golpe === 1) efecto(.16, (g, k) => { const ex = Math.cos(an), ey = Math.sin(an); for (let i = 0; i < alc * .9; i++) { const f = i / (alc * .9); if (f < k * 1.1 - .45 || f > k * 1.3) continue; px(g, x + ex * (6 + i), y - 1 + ey * (6 + i), f > .8 ? 2 : 1, f > .8 ? 2 : 1, f > .85 ? "#fff" : "#bcd0ff"); } });
      else if (golpe === 2) { efecto(.34, (g, k) => { if (k < .45) return; const kk = (k - .45) / .55, cx = x + Math.cos(an) * alc * .8, cy = y + Math.sin(an) * alc * .8 - 1; g.globalAlpha = 1 - kk; anilloPx(g, cx, cy + 3, 4 + kk * alc * .55, "#e8e0d0", 2); anilloPx(g, cx, cy + 3, 2 + kk * alc * .4, "#a89c88", 1); for (let i = 0; i < 6; i++) { const aa = i * 1.05 + an; px(g, cx + Math.cos(aa) * kk * 14, cy + 3 - kk * 6 + Math.sin(aa) * kk * 5, 2, 2, "#c8bca8"); } g.globalAlpha = 1; }); UI.shake = Math.max(UI.shake, 1.2); }
      else efecto(.22, (g, k) => { const n = Math.round(alc * 1.2); for (let i = 0; i < n; i++) { const f = i / n, aa = an + lado * (-arco / 2 + arco * f); const r = alc * (.62 + .38 * Math.sin(Math.min(1, k * 2.4) * 1.57)); const lo = k * 1.25 - .55, hi = k * 1.25 + .12; if (f < lo || f > hi) continue; const fuerte = f > hi - .22; g.globalAlpha = 1 - k * .6; px(g, x + Math.cos(aa) * r, y - 2 + Math.sin(aa) * r, fuerte ? 3 : 2, fuerte ? 3 : 2, fuerte ? "#ffffff" : "#bcd0ff"); px(g, x + Math.cos(aa) * (r - 3), y - 2 + Math.sin(aa) * (r - 3), 1, 1, "#7088d0"); px(g, x + Math.cos(aa) * (r + 2.5), y - 2 + Math.sin(aa) * (r + 2.5), 1, 1, "#e8f0ff"); g.globalAlpha = 1; } });
    }
    else if (t === "rastro") { const h = HEROES[a]; efecto(.25, (g, k) => { sprite(g, h.spr, 0, x, y + 6, Math.cos(b / 10) < 0, 1, ["#80d0ff", .6], (1 - k) * .5); }); }
    else if (t === "caido") efecto(.8, (g, k) => { anilloPx(g, x, y, 6 + k * 24, "#ff4050", 2); });
    else if (t === "limpia") { if (!b) UI.banner = { txt: b ? "¡JEFE DERROTADO!" : "¡Sala despejada!", sub: "", t: 0, d: b ? 3.2 : 1.4, col: b ? "#ffd860" : "#9cff8c" }; }
    else if (t === "fase") { UI.banner = { txt: "¡Se enfurece!", sub: "", t: 0, d: 1.6, col: "#ff6048" }; }
    else if (t === "jefeIntro") { const j = JEFES[a]; UI.banner = { txt: j ? j.nom : "¡Jefe!", sub: "JEFE", t: 0, d: 3.2, col: "#ff6048" }; UI.ultJefe = { nom: j ? j.nom : "", col: j ? j.color : "#ffd860" }; UI.shake = 6; }
    else if (t === "piso") { const bio = BIOMAS.find(q => q.id === b); if (a === 1 && typeof cineIniciar === "function") cineIniciar("inicio", { heroe: (typeof yo !== "undefined" && yo && HEROES[yo.h]) ? HEROES[yo.h].nom : "El héroe", bio: bio ? bio.nom : "" }); else UI.banner = { txt: "Piso " + a, sub: bio ? bio.nom : "", t: 0, d: 2.6, col: "#f0e8d0" }; if (window.alCambiarPiso) window.alCambiarPiso(a, b); }
    else if (t === "musica" && window.alCambiarMusica) window.alCambiarMusica(a);
    else if (t === "fin" && window.alTerminar) window.alTerminar(!!a);
  }
}

// ------------------------------------------------------------ balas
function dibujarBala(g, b, tt) {
  const [id, x, y, vx, vy, est, col, r, de] = b, c = PAL[col] || "#fff", a = Math.atan2(vy, vx), E = ESTILOS[est];
  const enemiga = !de;
  if (enemiga) { const q = 9 + (r || 2) + Math.sin(tt * 12 + id) * 1; g.globalAlpha = .9; g.drawImage(brilloRojo(), Math.round(x - q), Math.round(y - q), q * 2, q * 2); g.globalAlpha = 1; }
  g.save(); g.translate(Math.round(x), Math.round(y));
  switch (E) {
    case "flecha": g.rotate(a); if (r > 3.5) { g.scale(2.2, 2.2); g.globalAlpha = .5; g.fillStyle = c; g.fillRect(-14, -1, 12, 3); g.globalAlpha = 1; } g.fillStyle = "#5a3a1a"; g.fillRect(-5, 0, 7, 1); g.fillStyle = c; g.fillRect(2, -1, 2, 3); g.fillRect(4, 0, 1, 1); g.fillStyle = "#e8e0d0"; g.fillRect(-6, -1, 2, 1); g.fillRect(-6, 1, 2, 1); break;
    case "rayo": g.rotate(a); g.fillStyle = c; g.fillRect(-5, -1, 10, 3); g.fillStyle = "#fff"; g.fillRect(-4, 0, 8, 1); break;
    case "hueso": g.rotate(tt * 10 + id); g.fillStyle = c; g.fillRect(-3, 0, 6, 2); g.fillRect(-4, -1, 2, 1); g.fillRect(-4, 2, 2, 1); g.fillRect(2, -1, 2, 1); g.fillRect(2, 2, 2, 1); break;
    case "shuriken": g.rotate(tt * 18); g.fillStyle = c; g.fillRect(-1, -4, 2, 8); g.fillRect(-4, -1, 8, 2); g.fillStyle = "#555"; g.fillRect(-1, -1, 2, 2); break;
    case "onda": g.rotate(a); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(-3, 0, 7, -1, 1); g.stroke(); break;
    case "fuego": { const f = (tt * 20 + id) % 2 < 1; g.fillStyle = "#c02808"; g.fillRect(-3, -2, 6, 5); g.fillRect(-2, -3, 4, 7); g.fillStyle = f ? "#ff8a20" : "#ff6a10"; g.fillRect(-2, -2, 4, 4); g.fillStyle = "#ffe880"; g.fillRect(-1, -1, 2, 2); break; }
    case "hielo": g.rotate(.785 + tt * 3); g.fillStyle = c; g.fillRect(-3, -3, 6, 6); g.fillStyle = "#fff"; g.fillRect(-1, -1, 2, 2); break;
    case "sombra": g.fillStyle = "#2a1040"; g.fillRect(-3, -3, 6, 6); g.fillStyle = c; g.fillRect(-2, -2, 4, 4); g.fillStyle = "#e0c8ff"; g.fillRect(-1, -1, 2, 2); break;
    case "sangre": g.fillStyle = "#5a0818"; g.fillRect(-3, -3, 6, 6); g.fillStyle = c; g.fillRect(-2, -2, 4, 4); g.fillStyle = "#ffb0b8"; g.fillRect(-1, -2, 1, 1); break;
    case "hacha": g.rotate(tt * 16 + id); g.fillStyle = "#4a3018"; g.fillRect(-1, -5, 2, 10); g.fillStyle = "#1a1a1a"; g.fillRect(-4, -6, 5, 5); g.fillStyle = c; g.fillRect(-3, -5, 3, 3); g.fillStyle = "#fff"; g.fillRect(-3, -5, 1, 1); break;
    case "dardo": g.rotate(a); g.fillStyle = "#6a4a20"; g.fillRect(-5, 0, 6, 1); g.fillStyle = c; g.fillRect(1, -1, 3, 3); g.fillRect(4, 0, 1, 1); g.fillStyle = "#c04020"; g.fillRect(-6, -1, 2, 1); g.fillRect(-6, 1, 2, 1); break;
    case "roca": g.rotate(tt * 8 + id); g.fillStyle = "#2a2018"; g.fillRect(-4, -3, 8, 6); g.fillRect(-3, -4, 6, 8); g.fillStyle = c; g.fillRect(-3, -3, 6, 6); g.fillStyle = "#d8c8b0"; g.fillRect(-3, -3, 2, 2); g.fillStyle = "#605040"; g.fillRect(1, 1, 2, 2); break;
    case "telarana": g.rotate(tt * 3 + id); g.strokeStyle = "#f0f4f0"; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * .785) * 5, Math.sin(i * .785) * 5); g.moveTo(0, 0); g.lineTo(-Math.cos(i * .785) * 5, -Math.sin(i * .785) * 5); g.stroke(); } g.fillStyle = "#cfd8cf"; g.fillRect(-1, -1, 2, 2); break;
    case "gas": { const q = 3 + Math.sin(tt * 9 + id) * 1; g.globalAlpha = .55; g.fillStyle = "#4a7a20"; g.beginPath(); g.arc(0, 0, q + 2, 0, TAU); g.fill(); g.globalAlpha = .85; g.fillStyle = c; g.beginPath(); g.arc(0, 0, q, 0, TAU); g.fill(); g.fillStyle = "#e8ffb0"; g.fillRect(-1, -1, 1, 1); g.globalAlpha = 1; break; }
    case "corazon": { const l = 1 + Math.sin(tt * 14 + id) * .12; g.scale(l, l); g.fillStyle = "#4a0818"; g.fillRect(-4, -3, 8, 6); g.fillRect(-3, -4, 6, 8); g.fillStyle = c; g.fillRect(-3, -3, 2, 2); g.fillRect(1, -3, 2, 2); g.fillRect(-3, -1, 6, 2); g.fillRect(-2, 1, 4, 1); g.fillRect(-1, 2, 2, 1); g.fillStyle = "#ffc0c8"; g.fillRect(-2, -2, 1, 1); break; }
    case "cristal": g.rotate(a + .785); g.fillStyle = "#103858"; g.fillRect(-3, -4, 6, 8); g.fillStyle = c; g.fillRect(-2, -3, 4, 6); g.fillStyle = "#e8faff"; g.fillRect(-2, -3, 1, 3); break;
    case "bomba": case "molotov": case "granada": { const ic = IMG.i.items, cel = { bomba: [0, 5], molotov: [2, 5], granada: [7, 5] }[E]; g.rotate(tt * 9 + id); if (ic) g.drawImage(ic, cel[0] * 16, cel[1] * 16, 16, 16, -8, -8, 16, 16); else { g.fillStyle = c; g.fillRect(-3, -3, 6, 6); } break; }
    case "cuchillo": { const ic = IMG.i.items; g.rotate(a + 2.36); if (ic) g.drawImage(ic, 12 * 16, 6 * 16, 16, 16, -8, -8, 16, 16); else { g.fillStyle = c; g.fillRect(-4, -1, 8, 2); } break; }
    case "arpon": { const ic = IMG.i.items; g.rotate(a + .785); g.globalAlpha = .4; g.fillStyle = c; g.fillRect(-4, -1, 3, 1); g.globalAlpha = 1; if (ic) g.drawImage(ic, 10 * 16, 9 * 16, 16, 16, -8, -8, 16, 16); else { g.fillStyle = c; g.fillRect(-5, -1, 10, 2); } break; }
    case "bumeran": g.rotate(tt * 20); g.fillStyle = c; g.fillRect(-4, -1, 8, 2); g.fillRect(-1, -4, 2, 8); break;
    case "gravedad": { const q = 4 + Math.sin(tt * 10 + id) * .8; g.fillStyle = "#12041e"; g.beginPath(); g.arc(0, 0, q + 1.5, 0, TAU); g.fill(); g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, q + 1, tt * 6, tt * 6 + 4); g.stroke(); g.fillStyle = "#e0c8ff"; g.fillRect(-1, -1, 2, 2); break; }
    case "veneno": g.fillStyle = "#1a4a10"; g.fillRect(-3, -3, 6, 6); g.fillStyle = c; g.fillRect(-2, -2, 4, 4); g.fillStyle = "#e8ffc0"; g.fillRect(-1, -1, 1, 1); break;
    default: g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(-3, -3, 6, 6); g.fillStyle = c; g.fillRect(-2, -2, 4, 4); g.fillRect(-3, -1, 6, 2); g.fillRect(-1, -3, 2, 6); g.fillStyle = "#fff"; g.fillRect(-1, -1, 2, 2);
  }
  g.restore();
}

// ------------------------------------------------------------ objetos del escenario
// casilla cuadrada tipo inventario con el brillo del color del objeto
function casilla(g, x, y, col, tt, fase) {
  const X = Math.round(x - 9), Y = Math.round(y - 14), pul = .5 + Math.sin(tt * 3.5 + (fase || 0)) * .5;
  g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(X + 2, Y + 18, 14, 3);
  g.globalAlpha = .18 + pul * .14; g.fillStyle = col; g.fillRect(X - 2, Y - 2, 22, 22); g.globalAlpha = 1;
  g.fillStyle = "#0c0a10"; g.fillRect(X - 1, Y - 1, 20, 20);
  g.fillStyle = col; g.fillRect(X, Y, 18, 18); g.fillStyle = "#1c1822"; g.fillRect(X + 1, Y + 1, 16, 16);
  g.fillStyle = "#2c2634"; g.fillRect(X + 1, Y + 1, 16, 7);
  g.globalAlpha = .55 + pul * .3; g.fillStyle = "#fff"; g.fillRect(X + 1, Y + 1, 3, 1); g.fillRect(X + 1, Y + 1, 1, 3); g.globalAlpha = 1;
  g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(X + 1, Y + 14, 16, 3);
}
function dibujarProp(g, o, tt, yo, mapaSheet) {
  if (o.pr && o.k !== "yunque" || o.k === "yunque") { const t = String(o.pr), ok = yo && yo.o >= o.pr; g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(Math.round(o.x - t.length * 2 - 5), Math.round(o.y + 11), t.length * 4 + 9, 8); g.fillStyle = "#ffd040"; g.fillRect(Math.round(o.x - t.length * 2 - 3), Math.round(o.y + 13), 4, 4); textoPx(g, t, o.x - t.length * 2 + 3, o.y + 18, 6, ok ? "#ffe890" : "#ff7060"); }
  const bob = Math.sin(tt * 3 + o.i) * 1.5;
  switch (o.k) {
    case "pasto": { let lean = Math.sin(tt * 1.8 + o.x * .21 + o.y * .13) * .09; if (yo) { const dx = o.x - yo.x, dy = o.y - yo.y, d = Math.hypot(dx, dy); if (d < 22) lean += Math.sign(dx || 1) * (22 - d) * .014; }
      g.save(); g.translate(Math.round(o.x), Math.round(o.y + 8)); g.transform(1, 0, lean, 1, 0, 0); g.drawImage(mapaSheet, (o.v ? 8 : 6) * 16, 144, 16, 32, -8, -32, 16, 32); g.restore(); break; }
    case "yunque": { sombra(g, o.x, o.y + 6, 7, 2.6); g.drawImage(IMG.obj, 0, 112, 16, 16, Math.round(o.x - 8), Math.round(o.y - 8), 16, 16); const ic = IMG.i.items; if (ic) g.drawImage(ic, 16, 128, 16, 16, Math.round(o.x - 8), Math.round(o.y - 20 - Math.sin(tt * 3) * 1.5), 16, 16); break; }
    case "barril": sombra(g, o.x, o.y + 6, 6, 2.4); g.drawImage(mapaSheet, [32, 48, 80][o.v || 0], 144, 16, 32, Math.round(o.x - 8), Math.round(o.y - 24), 16, 32); if (o.ex) { g.fillStyle = "#d03020"; g.fillRect(Math.round(o.x - 3), Math.round(o.y - 5), 6, 3); g.fillStyle = "#ffd060"; g.fillRect(Math.round(o.x - 1), Math.round(o.y - 4), 2, 1); } break;
    case "cofre": {
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(Math.round(o.x - 7), Math.round(o.y + 4), 14, 3);
      if (o.r > 0 && !o.e) { g.globalAlpha = .45 + Math.sin(tt * 4) * .15; anilloPx(g, o.x, o.y + 4, 10, RAREZAS[o.r].color, 1); g.globalAlpha = 1; }
      sprite(g, "mimic", 0, o.x, o.y + 8, false, 1, o.e ? ["#000000", .55] : (o.r >= 2 ? [RAREZAS[o.r].color, .25] : null)); break; }
    case "arma": {
      const a = o.a, col = RAREZAS[a.r].color;
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(Math.round(o.x - 5), Math.round(o.y + 6), 10, 2);
      g.globalAlpha = .3 + Math.sin(tt * 4) * .1; g.fillStyle = col; g.beginPath(); g.arc(o.x, o.y + bob, 9, 0, TAU); g.fill(); g.globalAlpha = 1;
      iconoArma(g, a, o.x, o.y + bob); if (a.r >= 2) { g.globalAlpha = .5 + Math.sin(tt * 6 + o.i) * .3; px(g, o.x + 5 + Math.sin(tt * 2) * 2, o.y - 9 + bob, 2, 2, "#fff"); g.globalAlpha = 1; } break; }
    case "reliquia": {
      const r = RELIQUIAS.find(q => q.id === o.rl);
      casilla(g, o.x, o.y + bob, r.col, tt, o.i);
      g.drawImage(IMG.i.artifacts, r.ico * 16, 0, 16, 16, Math.round(o.x - 8), Math.round(o.y - 13 + bob), 16, 16); break; }
    case "pocion": {
      const col = o.t === "hp" ? "#e04050" : o.t === "arm" ? "#c0c8d8" : "#4090f0";
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(Math.round(o.x - 4), Math.round(o.y + 6), 8, 2); g.globalAlpha = .28 + Math.sin(tt * 4) * .1; g.fillStyle = col; g.beginPath(); g.arc(o.x, o.y + bob, 8, 0, TAU); g.fill(); g.globalAlpha = 1;
      g.drawImage(IMG.i.potions, (o.t === "hp" ? 1 : o.t === "arm" ? 6 : 2) * 16, 0, 16, 16, Math.round(o.x - 8), Math.round(o.y - 13 + bob), 16, 16); break; }
    case "fuente": g.drawImage(mapaSheet, 64, 144, 16, 32, Math.round(o.x - 8), Math.round(o.y - 24), 16, 32); if (o.c > 0) { g.globalAlpha = .6; for (let i = 0; i < 3; i++) px(g, o.x - 4 + i * 3 + Math.sin(tt * 3 + i) * 1, o.y - 14 - ((tt * 10 + i * 4) % 8), 1, 1, "#9ae0ff"); g.globalAlpha = 1; } break;
    case "pincho": {
      const st = o.st || 0, X = Math.round(o.x), Y = Math.round(o.y), im = IMG.trampas; if (!im) break;
      if (st === 0) g.drawImage(im, 0, 0, 16, 16, X - 8, Y - 8, 16, 16);
      else if (st === 1) { g.drawImage(im, (Math.floor(tt * 16) % 2 ? 5 : 0) * 16, 0, 16, 16, X - 8, Y - 8, 16, 16); }
      else { g.drawImage(im, 5 * 16, 0, 16, 16, X - 8, Y - 8, 16, 16); const h = 7; for (const [ox, oy] of [[-4, -3], [3, -3], [-4, 3], [3, 3]]) { g.fillStyle = "#2a2c34"; g.fillRect(X + ox - 1, Y + oy - h + 1, 3, h + 1); g.fillStyle = "#c8ccd8"; g.fillRect(X + ox, Y + oy - h, 1, h); g.fillStyle = "#fff"; g.fillRect(X + ox, Y + oy - h, 1, 2); } }
      break; }
    case "comerciante": {
      sombra(g, o.x, o.y + 7, 7, 2.6); const fr = Math.floor(tt * 1.6) % 2; sprite(g, "shopkeeper", fr, o.x, o.y + 8, false, 1);
      textoPx(g, "Comerciante", o.x, o.y - 12, 5.5, "#ffe070", "center"); break; }
    case "trampa": {
      const T_ = { fuego: [2, 3], veneno: [1, 7], hielo: [6, 4], rayo: [3, 2], teleport: [4, 5], alarma: [7, 8] }[o.t] || [0, 0], X = Math.round(o.x), Y = Math.round(o.y), im = IMG.trampas, st = o.st || 0; if (!im) break;
      g.globalAlpha = st === 2 ? .4 : 1; g.drawImage(im, T_[0] * 16, T_[1] * 16, 16, 16, X - 8, Y - 8, 16, 16); g.globalAlpha = 1;
      if (st === 0) { g.globalAlpha = .12 + .1 * Math.sin(tt * 4 + X); g.fillStyle = "#fff"; g.fillRect(X - 7, Y - 7, 14, 14); g.globalAlpha = 1; }
      if (st === 1) {
        if (o.t === "fuego") { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + tt, r = 8 + (i % 3) * 5, h = 6 + ((tt * 14 + i * 3) % 7); px(g, X + Math.cos(a) * r, Y + Math.sin(a) * r * .6 - h * .5, 3, h, i % 2 ? "#ff7a20" : "#ffd060"); } }
        else if (o.t === "veneno") { g.globalAlpha = .38; g.fillStyle = "#5a9a28"; g.beginPath(); g.ellipse(X, Y - 2, 30, 22, 0, 0, TAU); g.fill(); g.globalAlpha = .45; g.fillStyle = "#8ad048"; for (let i = 0; i < 7; i++) { const a = i * 2.3 + tt * .8, r = 6 + (i * 5) % 18; g.beginPath(); g.arc(X + Math.cos(a) * r, Y - 4 + Math.sin(a) * r * .7 - ((tt * 10 + i * 5) % 8), 3 + i % 3, 0, TAU); g.fill(); } g.globalAlpha = 1; }
        else if (o.t === "hielo") { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 10 + (i % 2) * 12; g.fillStyle = i % 2 ? "#e8fbff" : "#8ad0f0"; g.fillRect(Math.round(X + Math.cos(a) * r - 1), Math.round(Y + Math.sin(a) * r * .75 - 4), 3, 7); } anilloPx(g, X, Y, 30, "#b0ecff", 1); }
        else if (o.t === "rayo") { g.strokeStyle = "#fff6a0"; g.lineWidth = 1.5; for (let k = 0; k < 4; k++) { g.beginPath(); let x = X, y = Y; g.moveTo(x, y); const a = k * 1.57 + tt * 9; for (let j = 0; j < 4; j++) { x += Math.cos(a + (j % 2 ? .5 : -.5)) * 9; y += Math.sin(a + (j % 2 ? .5 : -.5)) * 7; g.lineTo(x, y); } g.stroke(); } }
        else if (o.t === "teleport") { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + tt * 6, r = 6 + (i % 4) * 4; px(g, X + Math.cos(a) * r, Y + Math.sin(a) * r * .7 - 4, 2, 2, i % 2 ? "#d070ff" : "#fff"); } }
        else if (o.t === "alarma") { anilloPx(g, X, Y, 6 + ((tt * 40) % 24), "#ff4030", 1); textoPx(g, "!", X, Y - 12 - Math.sin(tt * 20) * 2, 12, "#ff4030", "center"); }
      }
      break; }
    case "espinas": { const X = Math.round(o.x), Y = Math.round(o.y); g.globalAlpha = .22; g.fillStyle = "#3a2a1a"; g.beginPath(); g.ellipse(X, Y + 2, 30, 22, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
      for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 6 + (i * 7) % 24, sx = X + Math.cos(a) * r, sy = Y + 2 + Math.sin(a) * r * .72, h = 5 + (i % 3) * 2 + Math.sin(tt * 3 + i) * 1; g.fillStyle = "#2a1a0e"; g.fillRect(Math.round(sx - 1), Math.round(sy - h), 3, h); g.fillStyle = "#9ad060"; g.fillRect(Math.round(sx), Math.round(sy - h - 1), 1, 3); } break; }
    case "portal": {
      const r = 12; g.fillStyle = "rgba(0,0,0,.4)"; g.beginPath(); g.ellipse(o.x, o.y + 7, 12, 4, 0, 0, TAU); g.fill();
      for (let i = 0; i < 4; i++) { g.globalAlpha = .18 + i * .08; g.fillStyle = i % 2 ? "#6a30c0" : "#3a60e0"; g.beginPath(); g.ellipse(o.x, o.y - 2, r - i * 2.2, r * 1.15 - i * 2.4, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      for (let i = 0; i < 14; i++) { const an = i / 14 * TAU + tt * 2.4, rr = r * (.4 + .6 * ((i * 7 % 5) / 5)) * (1 - ((tt * .6 + i * .13) % 1) * .4); px(g, o.x + Math.cos(an) * rr, o.y - 2 + Math.sin(an) * rr * 1.1, 2, 2, i % 2 ? "#c8b0ff" : "#80b8ff"); }
      px(g, o.x - 1, o.y - 3, 3, 3, "#fff"); break; }
  }
}
function dibujarPickup(g, k, tt) {
  const [id, tipo, x, y, v] = k, b = Math.sin(tt * 5 + id) * 1;
  g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(Math.round(x - 3), Math.round(y + 3), 6, 2);
  if (tipo === "oro") g.drawImage(IMG.i.gold, (v > 8 ? 2 : v > 3 ? 1 : 0) * 16, 0, 16, 16, Math.round(x - 8), Math.round(y - 10 + b), 16, 16);
  else if (tipo === "en") { px(g, x - 1, y - 6 + b, 3, 1, "#a0e8ff"); px(g, x - 2, y - 5 + b, 5, 3, "#38a0f0"); px(g, x - 1, y - 2 + b, 3, 1, "#a0e8ff"); px(g, x, y - 4 + b, 1, 1, "#fff"); px(g, x - 1, y - 3 + b, 1, 1, "#1860c0"); }
  else if (tipo === "hp") { const c = "#e83048"; px(g, x - 3, y - 6 + b, 2, 2, c); px(g, x + 1, y - 6 + b, 2, 2, c); px(g, x - 4, y - 5 + b, 8, 3, c); px(g, x - 3, y - 2 + b, 6, 1, c); px(g, x - 2, y - 1 + b, 4, 1, c); px(g, x - 1, y + b, 2, 1, c); px(g, x - 3, y - 5 + b, 1, 1, "#ffc0c8"); }
  else if (tipo === "gema") { const c = "#40e070"; px(g, x - 1, y - 7 + b, 2, 1, "#c0ffd0"); px(g, x - 3, y - 6 + b, 6, 2, c); px(g, x - 4, y - 4 + b, 8, 2, c); px(g, x - 3, y - 2 + b, 6, 1, "#20a040"); px(g, x - 1, y - 1 + b, 2, 1, "#20a040"); px(g, x - 2, y - 6 + b, 1, 1, "#fff"); }
}

// ------------------------------------------------------------ mundo
const vistos = new Map();     // posición anterior de cada ente (para saber si camina)
const puertaT = new Map();    // cuánto está cerrada cada puerta (0 abierta, 1 cerrada) para animarla
let ttAnt = 0, brillo = null;
function brilloLuz() {
  if (brillo) return brillo;
  brillo = document.createElement("canvas"); brillo.width = brillo.height = 64; const c = brillo.getContext("2d");
  const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,190,90,.9)"); gr.addColorStop(.35, "rgba(255,130,40,.35)"); gr.addColorStop(1, "rgba(255,90,0,0)");
  c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return brillo;
}
let REJA_HOJA = null;
function dibujarReja(g, x, y, o, k, tt, extremoA, extremoB, centro) {
  // puerta de hierro con candado de la hoja de tiles (pieza 16x32 de la fila 7-8): baja del techo al cerrarse la sala
  if (k < .02 || !REJA_HOJA) return;
  const X = x * T, Y = y * T, pul = .5 + .5 * Math.sin(tt * 4), off = Math.round(-(1 - k) * 22);
  g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(X, Y + 12, 16, 4);
  g.save(); g.beginPath(); g.rect(X, Y - 16, 16, 32); g.clip();
  g.drawImage(REJA_HOJA, 32, 112, 16, 32, X, Y - 16 + off, 16, 32);
  g.restore();
  g.fillStyle = "rgba(255,60,40," + (.07 + pul * .07) + ")"; g.fillRect(X, Y, 16, 16);
  if (centro && k > .85) { g.globalAlpha = .5 + pul * .5; g.fillStyle = "#ff4020"; g.fillRect(X + 6, Y - 2, 4, 4); g.fillStyle = "#ffd0a0"; g.fillRect(X + 7, Y - 1, 2, 2); g.globalAlpha = 1; }
}
// ------------------------------------------------------------ niebla: solo ves lo que tienes a la vista; lo explorado queda oscurecido
const FOG = { m: null, expl: null, vis: null, a: null, cv: null, ctx: null, img: null };
const visTile = (x, y) => window.__sinNiebla || !FOG.vis || FOG.vis[((y / T) | 0) * FOG.m.W + ((x / T) | 0)] === 1;
const explTile = (x, y) => window.__sinNiebla || !FOG.expl || FOG.expl[((y / T) | 0) * FOG.m.W + ((x / T) | 0)] === 1;
function actualizarNiebla(V, yo) {
  const m = MAPA; if (!m) return;
  if (FOG.m === m && (FOG.n = (FOG.n | 0) + 1) & 1) return;   // la niebla se recalcula cada 2 cuadros (los pasos de desvanecido se duplican abajo)
  if (FOG.m !== m) { const n = m.W * m.H; FOG.m = m; FOG.key = null; FOG.quieto = false; FOG.expl = new Uint8Array(n); FOG.vis = new Uint8Array(n); FOG.a = new Float32Array(n).fill(1); FOG.cv = document.createElement("canvas"); FOG.cv.width = m.W; FOG.cv.height = m.H; FOG.ctx = FOG.cv.getContext("2d"); FOG.img = FOG.ctx.createImageData(m.W, m.H); }
  const W = m.W, vis = FOG.vis;
  let key = ""; for (const p of V.j) key += (p.f & 1 && !(yo && p.i === yo.i) ? "x" : Math.floor(p.x / T) + "," + Math.floor(p.y / T)) + ";";
  if (key === FOG.key && FOG.quieto) return;          // nadie cambió de casilla y la niebla ya terminó de desvanecerse: nada que recalcular
  const nuevo = key !== FOG.key; FOG.key = key;
  if (nuevo) {
  vis.fill(0);
  const ver = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= m.H) return; vis[y * W + x] = 1; };
  const opaco = (x, y) => x < 0 || y < 0 || x >= W || y >= m.H || m.tiles[y * W + x] === 0;
  for (const p of V.j) {
    if (p.f & 1 && !(yo && p.i === yo.i)) continue;
    const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T), r = salaEn(m, tx, ty);
    if (r) for (let y = r.y - 1; y <= r.y + r.h; y++) for (let x = r.x - 1; x <= r.x + r.w; x++) { ver(x, y); }     // la sala en la que estás se ve entera
    for (let k = 0; k < 120; k++) {
      const a = k / 120 * TAU, dx = Math.cos(a) * .5, dy = Math.sin(a) * .5; let x = p.x / T, y = p.y / T;
      for (let st = 0; st < 26; st++) { x += dx; y += dy; const cx = Math.floor(x), cy = Math.floor(y); ver(cx, cy); if (opaco(cx, cy)) { if (opaco(cx, cy - 1)) ver(cx, cy - 1); break; } }
    }
  }
  }
  const d = FOG.img.data, A = FOG.a, E = FOG.expl; let cambio = false;
  for (let i = 0; i < vis.length; i++) {
    if (vis[i]) E[i] = 1;
    const meta = vis[i] ? 0 : E[i] ? .62 : 1; A[i] += (meta - A[i]) * (meta < A[i] ? .51 : .226);
    const v = Math.round(A[i] * 255); if (d[i * 4 + 3] !== v) { d[i * 4 + 3] = v; cambio = true; }
  }
  FOG.quieto = !cambio;
  if (cambio) FOG.ctx.putImageData(FOG.img, 0, 0);
}
let camAct = { x: 0, y: 0, w: 800, h: 600 };
function dibujarNiebla(g) {
  if (!FOG.m || window.__sinNiebla) return; g.imageSmoothingEnabled = true; const c = camAct, x0 = Math.max(0, Math.floor(c.x / T) - 2), y0 = Math.max(0, Math.floor(c.y / T) - 2), x1 = Math.min(FOG.m.W, Math.ceil((c.x + c.w) / T) + 3), y1 = Math.min(FOG.m.H, Math.ceil((c.y + c.h) / T) + 3);
  if (x1 > x0 && y1 > y0) g.drawImage(FOG.cv, x0, y0, x1 - x0, y1 - y0, -T / 2 + 8 + x0 * T, -T / 2 + 8 + y0 * T, (x1 - x0) * T, (y1 - y0) * T); g.imageSmoothingEnabled = false;
}
function dibujarMundo(g, V, cam, W, H, Z, yo, mapaCv, bioma, sala_vis, tt) {
  ULTV = V; actualizarNiebla(V, yo);
  const sheet = IMG.t[bioma.tiles], dt = clamp(tt - ttAnt, 0, .1); ttAnt = tt;
  g.fillStyle = bioma.fondo; g.fillRect(0, 0, W / Z, H / Z);
  g.save(); g.translate(-Math.round(cam.x), -Math.round(cam.y));
  camAct = { x: cam.x, y: cam.y, w: W / Z, h: H / Z };
  { const sx0 = Math.max(0, Math.floor(cam.x - 20)), sx1 = Math.min(mapaCv.width, Math.ceil(cam.x + W / Z + 20)), sy0 = Math.max(0, Math.floor(cam.y - 40 + T)), sy1 = Math.min(mapaCv.height, Math.ceil(cam.y + H / Z + 40 + T));
    if (sx1 > sx0 && sy1 > sy0) g.drawImage(mapaCv, sx0, sy0, sx1 - sx0, sy1 - sy0, sx0, sy0 - T, sx1 - sx0, sy1 - sy0); }   // solo la parte visible (el lienzo lleva una fila extra arriba)
  const vx0 = cam.x - 20, vx1 = cam.x + W / Z + 20, vy0 = cam.y - 40, vy1 = cam.y + H / Z + 40;
  // antorchas en las paredes
  for (const [tx, ty] of MAPA.antorchas || []) {
    const x = tx * T + 8, y = ty * T + 9; if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
    const fl = .75 + .25 * Math.sin(tt * 11 + tx * 3) * Math.sin(tt * 7.3 + ty);
    if (IMG.vela) g.drawImage(IMG.vela, (Math.floor(tt * 7 + tx * 2) % 4) * 16, 0, 16, 16, tx * T, ty * T + 1, 16, 16);
    g.globalCompositeOperation = "lighter"; g.globalAlpha = .42 * fl; g.drawImage(brilloLuz(), x - 30, y - 28, 60, 60); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    { const gl = tintar("orbe", 20, 5, 51, 53, GRADO[bioma.idx % 5].l); if (gl) { g.globalCompositeOperation = "lighter"; g.globalAlpha = .09 * fl; g.drawImage(gl, x - 46, y - 40, 92, 92);
      if (bioma.idx !== 4 && ((tx * 7 + ty) % 3 === 0)) { const hz = tintar("haz", 0, 9, 9, 95, GRADO[bioma.idx % 5].l); if (hz) { g.globalAlpha = (.05 + .025 * Math.sin(tt * .9 + tx)) * (.7 + fl * .3); g.save(); g.translate(x, y + 4); g.rotate(-.2); g.drawImage(hz, -14, 0, 28, 96); g.restore(); } }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } }
  }
  // velas sueltas en el suelo
  for (const [tx, ty] of MAPA.velas || []) {
    const x = tx * T, y = ty * T; if (x < vx0 || x > vx1 || y < vy0 || y > vy1 || !explTile(x + 8, y + 8)) continue;
    const fl = .7 + .3 * Math.sin(tt * 12 + tx * 5) * Math.sin(tt * 6.1 + ty);
    sombra(g, x + 8, y + 14, 4, 1.6, .7);
    if (IMG.vela) g.drawImage(IMG.vela, (Math.floor(tt * 7 + tx * 3 + ty) % 4) * 16, 0, 16, 16, x, y - 1, 16, 16);
    g.globalCompositeOperation = "lighter"; g.globalAlpha = .3 * fl; g.drawImage(brilloLuz(), x - 20, y - 22, 56, 56); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  }
  // el agua brilla y se mueve
  if (IMG.brillo && MAPA.agua.size) {
    if (!brilloPat) brilloPat = g.createPattern(IMG.brillo, "repeat");
    g.save(); g.beginPath(); let hay = false;
    for (const i of MAPA.agua) { const x = (i % MAPA.W) * T, y = ((i / MAPA.W) | 0) * T; if (x < vx0 || x > vx1 || y < vy0 || y > vy1 || !explTile(x + 8, y + 8)) continue; g.rect(x, y, 16, 16); hay = true; }
    if (hay && !LITE) { g.clip(); brilloPat.setTransform(new DOMMatrix().translate(tt * 7, Math.sin(tt * .8) * 3)); g.globalAlpha = .5; g.fillStyle = brilloPat; g.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0); brilloPat.setTransform(new DOMMatrix().translate(-tt * 4 + 20, 11)); g.globalAlpha = .3; g.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0); g.globalAlpha = 1;
      if (!LITE && IMG.deco && IMG.deco.water_pocks) { if (!pockPat) { pockPat = g.createPattern(IMG.deco.water_pocks, "repeat"); sheenPat = g.createPattern(IMG.deco.water_sheen_a, "repeat"); }
        g.globalCompositeOperation = "lighter"; pockPat.setTransform(new DOMMatrix().translate(tt * 2.5, tt * 1.2)); g.globalAlpha = .34; g.fillStyle = pockPat; g.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
        sheenPat.setTransform(new DOMMatrix().translate(-tt * 5, Math.sin(tt * .7) * 4)); g.globalAlpha = .4; g.fillStyle = sheenPat; g.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } }
    g.restore();
  }
  // puertas: cierran y abren con animación
  REJA_HOJA = sheet;
  V.rooms.forEach((st, i) => {
    const meta = st === 1 ? 1 : 0; let c = puertaT.get(i); if (c === undefined) c = meta; else c += Math.sign(meta - c) * Math.min(Math.abs(meta - c), dt * (meta ? 5 : 3)); puertaT.set(i, c);
    if (c <= 0) return; const ds = MAPA.salas[i].doors, has = (x, y, o) => ds.some(d => d[0] === x && d[1] === y && d[2] === o);
    for (const [x, y, o] of ds) { const ea = o === "h" ? !has(x - 1, y, o) : !has(x, y - 1, o), eb = o === "h" ? !has(x + 1, y, o) : !has(x, y + 1, o); dibujarReja(g, x, y, o, c, tt, ea, eb, o === "h" ? has(x - 1, y, o) && has(x + 1, y, o) : has(x, y - 1, o) && has(x, y + 1, o)); }
  });
  // zonas de aviso, charcos, minas, láseres y pozos
  for (const z of V.z) dibujarZona(g, z, tt);
  // lista de cosas que se dibujan ordenadas por profundidad
  const L = [];
  for (const [i, v] of MAPA.obj) { const tx = i % MAPA.W, ty = (i / MAPA.W) | 0, x = tx * T, y = ty * T; if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue; if (v === 12) { L.push([y + 15, () => { sombra(g, x + 8, y + 13, 7, 2.5); g.drawImage(IMG.obj, ((bioma.idx * 2 + 1) % 9) * 16, 48, 16, 16, x, y - 2, 16, 16); }]); continue; }
    if (v >= 10) { L.push([y + 15, () => { const col = [0, 2, 7, 3, 4][bioma.idx % 5] + (v - 10 ? 0 : 0); g.drawImage(IMG.obj, col * 16, 112, 16, 16, x, y - 3, 16, 16); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(x, y + 13, 16, 3); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(x, y - 3, 16, 1); }]); continue; }
    L.push([y + 15, () => { sombra(g, x + 8, y + 14, 7, 2.5); g.drawImage(sheet, v * 16, 144, 16, 32, x, y - 16, 16, 32); }]); }
  for (const o of V.p) if (visTile(o.x, o.y) || o.k === "portal" || explTile(o.x, o.y)) L.push([o.y + (o.k === "portal" ? -4 : o.k === "pincho" ? -30 : 0), () => dibujarProp(g, o, tt, yo, sheet)]);
  for (const k of V.pk) if (visTile(k[2], k[3])) L.push([k[3], () => dibujarPickup(g, k, tt)]);
  for (const e of V.e) if (e.f & 4 ? explTile(e.x, e.y) : visTile(e.x, e.y)) L.push([e.y + (e.f & 4 ? 6 : 0), () => dibujarEnemigo(g, e, tt)]);
  V_P = V.p;
  for (const p of V.j) L.push([p.y, () => dibujarHeroe(g, p, tt, !!yo && p.i === yo.i)]);
  pushDeco(g, L, tt, dt, vx0, vy0, vx1, vy1, yo, bioma);
  L.sort((a, b) => a[0] - b[0]); for (const l of L) l[1]();
  for (const b of V.b) if (visTile(b[1], b[2])) dibujarBala(g, b, tt);
  // efectos
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += 1 / 60 * (window.__dt60 || 1); if (f.t >= f.d) { fx.splice(i, 1); continue; } f.f(g, f.t / f.d); }
  // motas flotando: esporas, polvo, cristales, oro o brasas según el bioma
  { const col = ["#c8e8a0", "#e0d0b0", "#b0c8f8", "#f8e0a0", "#ff9a50"][bioma.idx % 5], sube = bioma.idx === 4, w = vx1 - vx0, h = vy1 - vy0;
    if (!MOTAS.length) for (let i = 0; i < 46; i++) MOTAS.push({ u: Math.random(), v: Math.random(), f: .5 + Math.random(), ph: Math.random() * 6 });
    for (const m of (LITE ? [] : MOTAS)) { const u = (m.u + tt * .004 * m.f + Math.sin(tt * .7 + m.ph) * .004) % 1, v = ((m.v + (sube ? -tt * .02 * m.f : tt * .003 * m.f)) % 1 + 1) % 1, x = vx0 + u * w, y = vy0 + v * h;
      g.globalAlpha = (.25 + .35 * Math.abs(Math.sin(tt * 1.6 * m.f + m.ph))) * (explTile(x, y) ? 1 : .3); g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
    g.globalAlpha = 1; }
  ambienteFx(g, tt, dt, vx0, vy0, vx1 - vx0, vy1 - vy0);
  dibujarNiebla(g, dt);
  g.restore();
}
const LUCES = [], BRUMAS = [];
// efectos de ambiente propios de cada bioma: goteras con ondas, brumas, destellos de cristal, luciérnagas, brasas
function ambienteFx(g, tt, dt, x0, y0, w, h) {
  const idx = bioma.idx % 5, piso_ = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); return MAPA && tx >= 0 && ty >= 0 && tx < MAPA.W && ty < MAPA.H && MAPA.tiles[ty * MAPA.W + tx] === 1 && explTile(x, y); };
  // brumas bajas que se arrastran (muy suaves)
  if (!BRUMAS.length) for (let i = 0; i < 7; i++) BRUMAS.push({ u: Math.random(), v: Math.random(), r: 40 + Math.random() * 50, f: .4 + Math.random() });
  const colB = ["100,160,90", "140,130,120", "120,150,200", "220,190,120", "230,110,60"][idx];
  if (!LITE) for (const b of BRUMAS) { const u = ((b.u + tt * .004 * b.f) % 1 + 1) % 1, v = b.v + Math.sin(tt * .2 * b.f + b.u * 9) * .03, x = x0 + u * w, y = y0 + v * h; if (!explTile(x, y)) continue;
    g.fillStyle = "rgba(" + colB + "," + (idx === 4 ? .035 : .05) + ")"; g.beginPath(); g.ellipse(x, y, b.r, b.r * .35, 0, 0, TAU); g.fill(); }
  // alcantarillas y prisión: gotas que caen y dejan ondas
  if ((idx === 0 || idx === 1 || idx === 2) && Math.random() < dt * 1.6) {
    const x = x0 + Math.random() * w, y = y0 + h * (.15 + Math.random() * .8);
    if (piso_(x, y)) { efecto(.7, (gg, k) => { if (k < .45) { const kk = k / .45; gg.fillStyle = "#bfe8ff"; gg.globalAlpha = .8; gg.fillRect(Math.round(x), Math.round(y - 22 + kk * 22), 1, 3); gg.globalAlpha = 1; } else { const kk = (k - .45) / .55; gg.globalAlpha = (1 - kk) * .7; anilloPx(gg, x, y, 1 + kk * 6, "#cfeaff", 1); gg.globalAlpha = 1; } }); if (Math.random() < .5) Audio_.sfx("amb_drip_" + (1 + (Math.random() * 3 | 0)), x, y, .22); }
  }
  // cuevas: destellos de cristal
  if (idx === 2 && Math.random() < dt * 2.2) { const x = x0 + Math.random() * w, y = y0 + Math.random() * h; if (explTile(x, y)) efecto(.6, (gg, k) => { const s = Math.sin(k * Math.PI); gg.globalAlpha = s; gg.fillStyle = "#e8f8ff"; gg.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); gg.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); gg.globalAlpha = 1; }); }
  // ciudad: luciérnagas doradas
  if (idx === 3 || idx === 0) {
    if (!LUCES.length) for (let i = 0; i < 9; i++) LUCES.push({ u: Math.random(), v: Math.random(), f: .5 + Math.random(), ph: Math.random() * 6 });
    for (const l of LUCES) { const u = (l.u + Math.sin(tt * .35 * l.f + l.ph) * .06 + tt * .002 * l.f) % 1, v = l.v + Math.cos(tt * .45 * l.f + l.ph) * .05, x = x0 + u * w, y = y0 + (((v % 1) + 1) % 1) * h; if (!explTile(x, y)) continue;
      const a = .35 + .65 * Math.max(0, Math.sin(tt * 2.2 * l.f + l.ph)); g.globalAlpha = a * .22; g.fillStyle = idx === 0 ? "#b8ff90" : "#ffd870"; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); g.globalAlpha = a; g.fillStyle = "#fff8d0"; g.fillRect(Math.round(x), Math.round(y), 1, 1); g.globalAlpha = 1; }
  }
  // salones: brasas con estela que suben
  if (idx === 4 && Math.random() < dt * 9) { const x = x0 + Math.random() * w, y = y0 + h * (.5 + Math.random() * .5); if (explTile(x, y)) { const dx = (Math.random() - .5) * 14; efecto(1.1, (gg, k) => { gg.globalAlpha = (1 - k) * .9; const xx = x + dx * k + Math.sin(k * 8) * 2, yy = y - k * 34; gg.fillStyle = k < .4 ? "#ffe080" : "#ff7a30"; gg.fillRect(Math.round(xx), Math.round(yy), 1, 1 + (k < .5 ? 1 : 0)); gg.globalAlpha = (1 - k) * .35; gg.fillRect(Math.round(xx), Math.round(yy + 2), 1, 2); gg.globalAlpha = 1; }); } }
  // prisión y ciudad: hojas/polvo que caen despacio
  if ((idx === 1 || idx === 3) && Math.random() < dt * 2) { const x = x0 + Math.random() * w, y = y0 + Math.random() * h * .5; if (explTile(x, y)) efecto(2.2, (gg, k) => { gg.globalAlpha = Math.sin(k * Math.PI) * .6; gg.fillStyle = idx === 1 ? "#b0a090" : "#c8a060"; gg.fillRect(Math.round(x + Math.sin(k * 9) * 5), Math.round(y + k * 40), 1, 1); gg.globalAlpha = 1; }); }
}
let MAPA = null, brilloPat = null; const MOTAS = [];
function polvo(x, y, n, col) {
  const pts = []; for (let i = 0; i < (n || 3); i++) pts.push([(Math.random() - .5) * 6, Math.random() * 2, (Math.random() - .5) * 8, 3 + Math.random() * 3]);
  efecto(.38, (g, k) => { g.globalAlpha = (1 - k) * .55; for (const [ox, oy, vx, vy] of pts) { const q = k < .5 ? 2 : 1; px(g, x + ox + vx * k, y + oy - vy * k * (1 - k) * 2, q, q, col || "#b8aea0"); } g.globalAlpha = 1; });
}
function dibujarEnemigo(g, e, tt) {
  const def = e.f & 4 ? JEFES[e.k] : ENEMIGOS[e.k]; if (!def) return;
  const v = vistos.get(e.i) || { x: e.x, y: e.y, m: 0, fase: Math.random(), dx: 0, cara: undefined }, mov = Math.hypot(e.x - v.x, e.y - v.y);
  if (mov > .25) { v.m = .2; v.fase += mov / 20; v.dx = e.x - v.x; } else v.m = Math.max(0, v.m - 1 / 60);
  v.x = e.x; v.y = e.y; vistos.set(e.i, v);
  const grande = e.f & 2048, esc = (def.esc || 1) * (grande ? 1.4 : 1), jefe = e.f & 4, r = (def.r || 5) * (grande ? 1.4 : 1);
  const vuela = !!def.vuela, al0 = e.al || 0;
  const rx = Math.max(4, r * 1.25 * esc * (jefe ? .9 : 1)), ry = rx * .38;
  sombra(g, e.x, e.y + r * .8 + (vuela ? 3 : 0), rx * (vuela ? .75 : 1) * (1 - al0 * .01), ry * (vuela ? .75 : 1), vuela ? .85 : 1.2, "90,0,0");
  const nace = e.f & 8, elite = e.f & 3, spr = def.spr;
  if (nace) { g.globalAlpha = .45 + .3 * Math.sin(tt * 20); }
  let tinte = null, alpha;
  if (e.f & 16) tinte = ["#ffffff", .85]; else if (e.f & 64) tinte = ["#ff5a10", .3 + .15 * Math.sin(tt * 18)]; else if (e.f & 128) tinte = ["#80d0ff", .35];
  else if (elite === 1) tinte = ["#ff2020", .22 + .1 * Math.sin(tt * 6)]; else if (elite === 2) tinte = ["#2090ff", .28 + .1 * Math.sin(tt * 6)]; else if (elite === 3) tinte = ["#a040ff", .3 + .1 * Math.sin(tt * 6)];
  if (e.f & 256 && Math.floor(tt * 16) % 2) tinte = ["#ffffff", .55];
  if (e.f & 512) alpha = .55;
  const mueve = v.m > 0;
  const fr = cuadroDe(spr, mueve, tt + e.i * .37, (e.f & 256) ? Math.min(.99, ((tt * 3 + e.i) % 1)) : 0);
  if (Math.abs(v.dx) > .12) v.cara = v.dx > 0 ? 1 : -1; else if (v.cara === undefined || !mueve) v.cara = e.d < 0 ? -1 : 1;
  const flip = def.spr === "bat" ? false : v.cara < 0;      // los dibujos miran a la derecha
  const al = e.al || 0, flota = vuela ? -4 + Math.sin(tt * 5 + e.i) * 1.5 : 0;
  // movimiento: paso con rebote según lo que avanza, inclinación hacia donde va y agacharse antes de atacar
  const rebote = mueve && !vuela ? -Math.abs(Math.sin(v.fase * TAU)) * (jefe ? .6 : 1.1) : 0;
  const respira = !mueve && !vuela ? Math.sin(tt * 2.6 + e.i) * .02 : 0;
  let sy = 1 + respira + (mueve && !vuela ? Math.sin(v.fase * TAU * 2) * .04 : 0), ox = 0;
  if (e.f & 256) { sy = .88 + Math.sin(tt * 30) * .02; ox = Math.sin(tt * 50) * .7; }
  if (e.f & 16) sy = .86;
  const giro = mueve && !jefe ? clamp(v.dx * .03, -.07, .07) + Math.sin(v.fase * TAU) * .03 : 0;
  const dy = e.y + r - 1 - al + flota + rebote;
  if (!elite && !(e.f & 16) && !nace) { g.globalAlpha = .55; spriteContorno(g, spr, fr, e.x + ox, dy, flip, esc, .8, giro, sy); g.globalAlpha = 1; }
  if (elite && !(e.f & 16)) { g.globalAlpha = .6; for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) sprite(g, spr, fr, e.x + ex + ox, dy + ey, flip, esc, [elite === 1 ? "#ff3020" : elite === 2 ? "#30a0ff" : "#b050ff", 1], .8, giro, sy); g.globalAlpha = 1; }
  sprite(g, spr, fr, e.x + ox, dy, flip, esc, tinte, alpha, giro, sy);
  g.globalAlpha = 1;
  if (jefe) {
    const hh = (ATLAS[spr] ? ATLAS[spr][1] : 16) * esc, cy = e.y + r - al - hh * .45 + flota;
    if (e.fa > 0) { g.globalAlpha = .12 + .05 * e.fa + .05 * Math.sin(tt * 8); g.fillStyle = e.fa > 1 ? "#ff2010" : "#ff7a28"; g.beginPath(); g.ellipse(e.x, cy, hh * .5 + Math.sin(tt * 6) * 1.5, hh * .55, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    if (e.sh > 0) { const q = hh * .56 + Math.sin(tt * 7) * 1; g.globalAlpha = .18 + .2 * e.sh; g.fillStyle = def.color || "#8cf"; g.beginPath(); g.arc(e.x, cy, q, 0, TAU); g.fill(); g.globalAlpha = .9; anilloPx(g, e.x, cy, q, "#fff", 1); anilloPx(g, e.x, cy, q - 1.5, def.color || "#8cf", 1); g.globalAlpha = 1; }
    if (e.cn || e.sh > 0) {   // indicadores sobre la cabeza: cruz verde = se está curando; escudo azul = escudo activo
      const iy = Math.round(cy - hh * .62 - 16 + Math.sin(tt * 5) * 1.5), ix = Math.round(e.x), pul = e.cn ? 1 + Math.sin(tt * 12) * .15 : 1;
      if (e.cn) { g.save(); g.translate(ix, iy); g.scale(pul * 1.5, pul * 1.5); px(g, -6, -2, 12, 4, "#0a3a10"); px(g, -2, -6, 4, 12, "#0a3a10"); px(g, -5, -1, 10, 2, "#58f070"); px(g, -1, -5, 2, 10, "#58f070"); px(g, -4, -1, 3, 1, "#d8ffd8"); g.restore(); textoPx(g, "¡SE CURA!", ix, iy + 9, 6, "#8cff8c", "center"); }
      else { px(g, ix - 6, iy - 6, 12, 12, "#08284a"); px(g, ix - 5, iy - 5, 10, 8, "#5ab8f0"); px(g, ix - 4, iy + 3, 8, 2, "#5ab8f0"); px(g, ix - 2, iy + 5, 4, 1, "#5ab8f0"); px(g, ix - 4, iy - 4, 3, 2, "#e0f6ff"); px(g, ix - 1, iy - 3, 2, 6, "#2a78b8"); textoPx(g, Math.round(e.sh * 100) + "%", ix, iy + 9, 6, "#a8e0ff", "center"); }
    }
    if (e.cn) { for (let i = 0; i < 5; i++) { const q = ((tt * 1.3 + i / 5) % 1), a = i * 1.25 + tt * 2; g.globalAlpha = 1 - q; px(g, e.x + Math.cos(a) * hh * .5 * (1 - q), cy + Math.sin(a) * hh * .5 * (1 - q) - q * 6, 2, 2, "#8cff8c"); } g.globalAlpha = 1; }
  }
  if (mueve && !vuela && !jefe && v.fase % 1 < .04 && Math.random() < .5) polvo(e.x, e.y + r, 2);
  if (e.f & 256) { const k = e.av; if (jefe && k > 0) { anilloPx(g, e.x, e.y, r * esc * (1.4 - k * .5), "rgba(255,255,255,.8)", 1); } else if (!jefe) { px(g, e.x - 1, e.y - r * esc - 12, 2, 5, "#ff3030"); px(g, e.x - 1, e.y - r * esc - 5, 2, 2, "#ff3030"); } }
  // barra de vida
  if (!jefe && e.h < e.m && !nace) { const w = Math.max(10, r * 2 + 4), x0 = Math.round(e.x - w / 2), y0 = Math.round(e.y - r - (ATLAS[spr] ? ATLAS[spr][1] * esc * .55 : 10) - 3); px(g, x0 - 1, y0 - 1, w + 2, 4, "#000"); px(g, x0, y0, w, 2, "#401010"); px(g, x0, y0, Math.max(1, w * e.h / e.m), 2, elite ? "#ff9020" : "#e84030"); }
}
function dibujarZona(g, z, tt) {
  const [, x, y, r, t, warn, col, de, met, kind, dur, ang, len, spin, rayo, fin, colB] = z, c = PAL[col] || "#f00", cB = PAL[colB] || c;
  if (t < 0 && kind !== 2) return;
  if (!kind) {
    if (t < 0) return; const k = clamp(t / warn, 0, 1);
    if (t < warn) { g.globalAlpha = .15 + .25 * k; g.fillStyle = de ? "#ffa040" : rayo ? "#fff070" : "#ff3030"; g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, TAU); g.fill(); g.globalAlpha = 1; anilloPx(g, x, y, r, k > .7 && Math.floor(t * 14) % 2 ? "#fff" : c, 1); anilloPx(g, x, y, r * k, c, 1);
      if (rayo) { g.strokeStyle = "rgba(255,255,200," + (.3 + .5 * k) + ")"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - r * 3 * (1 - k)); g.lineTo(x, y); g.stroke(); } }
    else if (rayo) { g.globalAlpha = Math.max(0, 1 - (t - warn) * 4); g.fillStyle = "#fff"; g.fillRect(x - 2, y - 70, 4, 70); g.strokeStyle = "#fff6a0"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 70); for (let i = 1; i < 6; i++) g.lineTo(x + (Math.random() - .5) * 8, y - 70 + i * 14); g.stroke(); g.globalAlpha = Math.max(0, 1 - (t - warn) * 3); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    else { g.globalAlpha = Math.max(0, 1 - (t - warn) * 3); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  } else if (kind === 1) {      // charco que dura
    const vivo = t >= warn, k = vivo ? clamp(1 - (t - warn - dur + 1) / 1, 0, 1) : 0, fade = vivo ? Math.min(1, (t - warn) * 4, (warn + dur - t) * 1.5 + .2) : .25;
    g.globalAlpha = Math.max(0, fade) * .55; g.fillStyle = cB; g.beginPath(); g.ellipse(x, y, r, r * .78, 0, 0, TAU); g.fill();
    g.globalAlpha = Math.max(0, fade) * .8; anilloPx(g, x, y, r, c, 1);
    if (vivo) for (let i = 0; i < 6; i++) { const a = i * 1.7 + tt * (.6 + i * .13), rr = r * (.2 + .6 * ((i * 37) % 10) / 10), px_ = x + Math.cos(a) * rr, py_ = y + Math.sin(a) * rr * .78 - ((tt * 14 + i * 5) % 7); px(g, px_, py_, 1.5, 1.5, i % 2 ? "#fff" : cB); }
    if (vivo && cB === "#ff6a20") for (let i = 0; i < 5; i++) { const a = i * 2.3 + tt, rr = r * .7 * ((i * 31) % 10) / 10; px(g, x + Math.cos(a) * rr, y + Math.sin(a) * rr * .78 - 3 - ((tt * 20 + i * 3) % 6), 2, 3 + (i % 2), i % 2 ? "#ffd060" : "#ff7a28"); }
    g.globalAlpha = 1;
  } else if (kind === 2) {      // mina
    if (t < 0 && !de) return;
    if (fin) { g.globalAlpha = Math.max(0, 1 - (t - warn - dur) * 3); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, TAU); g.fill(); g.globalAlpha = 1; return; }
    const armada = t >= warn, par = armada && Math.floor(tt * 6) % 2;
    g.globalAlpha = armada ? .22 : .12; g.fillStyle = de ? "#ffa040" : "#ff3030"; g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, TAU); g.fill(); g.globalAlpha = 1; anilloPx(g, x, y, r * (armada ? .8 : .8 * clamp(t / warn, 0, 1)), armada && par ? "#fff" : c, 1);
    const ic = IMG.i.items; sombra(g, x, y + 3, 5, 2); if (ic) g.drawImage(ic, 0, 5 * 16, 16, 16, Math.round(x - 8), Math.round(y - 12), 16, 16); else px(g, x - 3, y - 3, 6, 6, "#222");
    if (armada) px(g, x - 1, y - 14 - (par ? 1 : 0), 2, 2, par ? "#fff" : "#ff3030");
  } else if (kind === 3) {      // láser
    const act = t >= warn && t < warn + dur, a = ang + spin * Math.max(0, t - warn), x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    if (t < warn) { g.globalAlpha = .35 + .3 * Math.floor(tt * 12 % 2); g.strokeStyle = c; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    else if (act) { g.strokeStyle = c; g.globalAlpha = .45; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.globalAlpha = 1; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); anilloPx(g, x, y, 5 + Math.sin(tt * 30), "#fff", 1); }
  } else if (kind === 4 || kind === 5) {   // pozo de gravedad / vacío: remolino que se cierra
    if (fin) { g.globalAlpha = Math.max(0, 1 - (t - warn) * 3); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x, y, r * .5, r * .4, 0, 0, TAU); g.fill(); g.globalAlpha = 1; return; }
    const k = clamp(t / warn, 0, 1);
    g.globalAlpha = .18 + .2 * k; g.fillStyle = kind === 4 ? "#2a0a40" : "#10041a"; g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
    anilloPx(g, x, y, r, c, 1); anilloPx(g, x, y, r * (1 - k * .55), "#fff", 1);
    for (let i = 0; i < 16; i++) { const q = (i / 16 + tt * .7) % 1, rr = r * (1 - q), a = q * 9 + i; px(g, x + Math.cos(a) * rr, y + Math.sin(a) * rr * .8, 2, 2, i % 3 ? c : "#fff"); }
  }
}
let V_P = null;
function superficie(p, props) {
  if (!MAPA) return "piedra"; const tx = Math.floor(p.x / T), ty = Math.floor((p.y + 6) / T);
  if (MAPA.agua.has(ty * MAPA.W + tx)) return "agua";
  if (props) for (const o of props) if (o.k === "pasto" && Math.abs(o.x - p.x) < 10 && Math.abs(o.y - p.y) < 10) return "pasto";
  const sr = salaEn(MAPA, tx, ty), k = sr ? sr.suelo : 0, idx = typeof bioma !== "undefined" && bioma ? bioma.idx : 0;
  if (k === 1 || (k === 2 && Math.abs(ty - sr.cy) <= 1)) return ["madera", "metal", "metal", "tierra", "alfombra"][idx] || "piedra";
  return k === 5 ? "pasto" : "piedra";
}
function dibujarHeroe(g, p, tt, local) {
  const h = HEROES[p.h], caido = p.f & 1, invis = p.f & 2, ahora = performance.now() / 1000;
  const v = vistos.get("p" + p.i) || { x: p.x, y: p.y, m: 0, fase: 0, dx: 0, dist: 0 }, mov = Math.hypot(p.x - v.x, p.y - v.y);
  if (mov > .3 && mov < 40) { v.m = .15; v.fase += mov / 34; v.dist += mov; v.dx = p.x - v.x; } else v.m = Math.max(0, v.m - 1 / 60);
  v.x = p.x; v.y = p.y; vistos.set("p" + p.i, v);
  const moviendo = v.m > 0 && !(p.f & 16);
  if (!caido && moviendo && v.dist > 17) { v.dist = 0; const sup = superficie(p, V_P); v.pie = !v.pie; polvo(p.x, p.y + 7, sup === "agua" ? 4 : 3, sup === "agua" ? "#8ac8e0" : sup === "pasto" ? "#6fa83a" : sup === "alfombra" ? "#a04040" : undefined); Audio_.sfx("step_" + (sup === "agua" ? "water" : sup === "pasto" ? "grass" : sup === "madera" ? "wood" : sup === "metal" ? "metal" : sup === "alfombra" ? "carpet" : sup === "tierra" ? "dirt" : "stone"), p.x, p.y, (local ? .5 : .28) * (v.pie ? 1 : .85)); }
  sombra(g, p.x, p.y + 7, 6, 2.4, invis ? .4 : 1);
  const flip = Math.cos(p.d) < 0, sprH = p.sk ? h.spr + "_k" + p.sk : h.spr, colA = AURAS[(p.ci | 0) % 4];
  if (!caido) { const pu = 1 + Math.sin(tt * 3 + p.i) * .06, q = (V_MULTI ? 15 : 10) * pu; g.save(); g.globalAlpha = invis ? .15 : (V_MULTI ? .55 : .3); g.fillStyle = colA; g.beginPath(); g.ellipse(Math.round(p.x), Math.round(p.y + 7), q * .95, q * .36, 0, 0, TAU); g.fill(); g.globalAlpha = (V_MULTI ? .75 : .4) * (invis ? .3 : 1); g.strokeStyle = colA; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(p.x), Math.round(p.y + 7), q, q * .38, 0, 0, TAU); g.stroke(); g.restore(); }
  if (caido) {
    sprite(g, sprH, 8, p.x, p.y + 8, false, 1, ["#808080", .4], .9);
    const k = p.rv / 2.5; anilloPx(g, p.x, p.y, 12, "#ffe070", 1); if (k > 0) { g.fillStyle = "#ffe070"; g.fillRect(Math.round(p.x - 10), Math.round(p.y - 16), Math.round(20 * k), 2); }
    if (!(p.f & 128)) { g.fillStyle = "#000"; g.fillRect(Math.round(p.x - 11), Math.round(p.y - 17), 22, 4); g.fillStyle = "#ffe070"; g.fillRect(Math.round(p.x - 10), Math.round(p.y - 16), Math.round(20 * k), 2); }
    return;
  }
  // golpe en curso
  const sw = swings[p.i], arma = p.a[p.s], b = arma ? ARMAS[arma.id] : null;
  let swK = -1; if (sw && b && b.tipo === "melee") { const dur = sw.golpe === 2 ? .32 : sw.golpe === 1 ? .17 : .2; swK = (ahora - sw.t) / dur; if (swK > 1.25) swK = -1; }
  const atacando = (p.f & 32) || swK >= 0;
  const fr = swK >= 0 ? 13 + Math.min(2, Math.floor(Math.min(swK, .99) * 3)) : p.f & 32 ? 13 + (Math.floor(tt * 24) % 3) : moviendo ? 2 + Math.floor(v.fase * 6) % 6 : [0, 0, 0, 1, 0, 0, 1, 1][Math.floor(tt * 2.2 + p.i * .9) % 8];
  let tinte = null; if (p.f & 64) tinte = ["#ffffff", .7]; else if (p.f & 8) tinte = ["#ffe070", .25];
  const al = invis ? (local ? .4 : .18) : (p.f & 4 && Math.floor(tt * 20) % 2 ? .45 : 1);
  // el cuerpo se lanza un poco hacia el golpe y rebota al caminar
  let lx = 0, ly = 0;
  if (swK >= 0 && swK <= 1) { const imp = Math.sin(Math.min(1, swK * 1.2) * Math.PI) * (sw.golpe === 1 ? 4.5 : sw.golpe === 2 ? 2 : 2.5); lx = Math.cos(sw.a) * imp; ly = Math.sin(sw.a) * imp * .6; }
  { const dtv = Math.min(.1, ahora - (v.t0 || ahora)); v.t0 = ahora; v.idle = (moviendo || atacando) ? 0 : (v.idle || 0) + dtv; }
  const ocio = v.idle || 0, florea = ocio > 4 && ((ocio - 4) % 7) < .7;                       // cada ratos hace un floreo con el arma
  const rebote = moviendo ? -Math.abs(Math.sin(v.fase * TAU)) * 1.3 : Math.sin(tt * 2.2 + p.i) * .4 + (ocio > 1.2 ? Math.sin(tt * 4.4) * .12 : 0) - (florea ? Math.sin(((ocio - 4) % 7) / .7 * Math.PI) * 1.6 : 0);
  const sy = moviendo ? 1 + Math.sin(v.fase * TAU * 2) * .045 : 1 + Math.sin(tt * 2.2 + p.i) * .035 + (florea ? Math.sin(((ocio - 4) % 7) / .7 * Math.PI) * .05 : 0);
  const giro = moviendo ? clamp(v.dx * .045, -.08, .08) : Math.sin(tt * 1.3 + p.i * 2) * .018;
  const dy = p.y + 8 + rebote + ly, bx = p.x + lx;
  const dibArma = () => {
    if (!arma) return; g.save(); g.globalAlpha = al;
    const mano = (ang, off, escala) => { const hx = bx + Math.cos(p.d) * 2, hy = p.y + 1 + ly + rebote * .5;
      g.save(); g.translate(Math.round(hx + Math.cos(ang) * off), Math.round(hy + Math.sin(ang) * off)); g.rotate(ang + .785); { const e_ = (escala || 1) * .7; g.scale(e_, e_); }
      const im = IMG.i[b.icono[0]]; if (im) { if (b.tipo === "melee") g.drawImage(im, b.icono[1] * 16, (b.icono[2] || 0) * 16, 16, 16, -2, -13, 16, 16); else g.drawImage(im, b.icono[1] * 16, (b.icono[2] || 0) * 16, 16, 16, -8, -8 - 3, 16, 16); }
      g.restore(); };
    if (b.tipo === "melee") {
      let ang = p.d + Math.sin(tt * 2.2 + p.i) * .06, off = 2;
      if (swK >= 0) {
        const k = Math.min(1, swK);
        if (sw.golpe === 0) { const e = 1 - Math.pow(1 - k, 3); ang = sw.a + sw.lado * (-sw.arco / 2 + sw.arco * e); for (const [d, a_] of [[.45, .25], [.9, .1]]) { g.globalAlpha = al * a_; mano(sw.a + sw.lado * (-sw.arco / 2 + sw.arco * Math.max(0, e - d * .5)), 3, 1); } g.globalAlpha = al; }
        else if (sw.golpe === 1) { ang = sw.a; off = 1 + Math.sin(Math.min(1, k * 1.15) * Math.PI) * 9; }
        else { const k2 = Math.min(1, k * 1.6); ang = sw.a - sw.lado * 2.1 * (1 - k2 * k2); off = 3 + k2 * 3; }
      } else if (moviendo) ang += Math.sin(v.fase * TAU) * .12;
      else if (florea) { const k_ = ((ocio - 4) % 7) / .7; ang += k_ * TAU * 1.0; off = 2 + Math.sin(k_ * Math.PI) * 4; }
      mano(ang, off, 1);
    } else { const retro = (p.f & 32) ? -2.5 : 0; mano(p.d + Math.sin(tt * 2 + p.i) * .04, 8 + retro, b.tipo === "disp" && b.icono[0] === "items" ? 1 : .95); }
    g.restore();
  };
  const detras = Math.sin(p.d) < -.3;
  if (detras) dibArma();
  sprite(g, sprH, fr, bx, dy, flip, 1, tinte, al, giro, sy);
  if (!detras) dibArma();
  if (p.f & 4 && !(p.f & 64)) { g.globalAlpha = .18; g.fillStyle = "#fff8c0"; g.beginPath(); g.arc(Math.round(p.x), Math.round(p.y + 1), 11, 0, TAU); g.fill(); g.globalAlpha = 1; }
  if (p.f & 8) { g.globalAlpha = .5; anilloPx(g, p.x, p.y + 2, 12 + Math.sin(tt * 20) * 2, "#ffe070", 1); g.globalAlpha = 1; }
  // nombre
  if (V_MULTI) { g.font = "8px PixelFont"; g.textAlign = "center"; g.fillStyle = "#000"; g.fillText(p.n, Math.round(p.x) + 1, Math.round(p.y - 14) + 1); g.fillStyle = colA; g.fillText(p.n, Math.round(p.x), Math.round(p.y - 14)); }
  if (local) { g.fillStyle = "#ffe070"; g.fillRect(Math.round(p.x - 1), Math.round(p.y - 17 - (V_MULTI ? 6 : 0)), 3, 1); }
}
let V_MULTI = false;
const setMulti = m => { V_MULTI = m; };

// oscurece los bordes de la pantalla y deja una luz cálida alrededor del jugador
let VIN = null;
function vineta(g, W, H, fuerza) {
  if (!VIN || VIN.w !== W || VIN.h !== H) {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    const gr = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .32, W / 2, H / 2, Math.hypot(W, H) * .56);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(.6, "rgba(4,2,8,.28)"); gr.addColorStop(1, "rgba(2,0,6,.72)");
    x.fillStyle = gr; x.fillRect(0, 0, W, H); VIN = { w: W, h: H, c };
  }
  g.globalAlpha = fuerza === undefined ? 1 : fuerza; g.drawImage(VIN.c, 0, 0); g.globalAlpha = 1;
}

// ------------------------------------------------------------ ambientación: color de cada zona y luz propia del héroe
const GRADO = [
  { g: "#1fb8a8", l: "70,230,200" },     // alcantarillas: verde-azulado húmedo
  { g: "#9a80e0", l: "190,160,255" },    // prisión: violeta frío
  { g: "#3a78f0", l: "110,170,255" },    // cuevas: azul de cristal
  { g: "#f0a040", l: "255,200,110" },    // ciudad: dorado cálido
  { g: "#f04a20", l: "255,120,70" },     // salones: rojo de brasa
];
let LUZH = null;
function gradeAmbiental(g, W, H, Z, fx, fy, tt, bioma) {
  if (LITE) return;
  const c = GRADO[bioma.idx % 5];
  g.save();
  g.globalCompositeOperation = "soft-light"; g.globalAlpha = .26; g.fillStyle = c.g; g.fillRect(0, 0, W, H);          // tiñe todo el escenario
  const r = Math.round(120 * Z);
  if (!LUZH || LUZH.r !== r || LUZH.i !== bioma.idx) { const cv = document.createElement("canvas"); cv.width = cv.height = r * 2; const x = cv.getContext("2d"), gr = x.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, "rgba(" + c.l + ",.55)"); gr.addColorStop(.35, "rgba(" + c.l + ",.22)"); gr.addColorStop(1, "rgba(" + c.l + ",0)"); x.fillStyle = gr; x.fillRect(0, 0, r * 2, r * 2); LUZH = { r, i: bioma.idx, cv }; }
  g.globalCompositeOperation = "lighter"; g.globalAlpha = .07 + .015 * Math.sin(tt * 2.3);                              // halo de luz alrededor del héroe
  g.drawImage(LUZH.cv, Math.round(fx - r), Math.round(fy - r));
  g.restore();
}

// ------------------------------------------------------------ más ambientación: bruma que se arrastra, rayos de luz y destellos
const TINTES = {};
function tintar(clave, sx, sy, sw, sh, rgb) {          // recorte de fx_light teñido del color de la zona (se guarda)
  const k = clave + rgb; if (TINTES[k]) return TINTES[k]; if (!IMG.fxl) return null;
  const c = document.createElement("canvas"); c.width = sw; c.height = sh; const x = c.getContext("2d"); x.drawImage(IMG.fxl, sx, sy, sw, sh, 0, 0, sw, sh);
  x.globalCompositeOperation = "source-in"; x.fillStyle = "rgb(" + rgb + ")"; x.fillRect(0, 0, sw, sh); return TINTES[k] = c;
}
let MISTP = {};
function brumaAmbiental(g, W, H, Z, cam, tt, bioma) {
  if (LITE) return;
  if (!IMG.mist) return; const c = GRADO[bioma.idx % 5], k = bioma.idx;
  if (!MISTP[k]) { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const x = cv.getContext("2d"); x.drawImage(IMG.mist, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "rgb(" + c.l + ")"; x.fillRect(0, 0, 128, 128); MISTP[k] = g.createPattern(cv, "repeat"); }
  const pat = MISTP[k]; g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = pat;
  const capas = [[2.4, 6, 2, .035, 1], [3.6, -9, 3, .025, .6]];
  for (const [esc, vx, vy, al, par] of capas) { g.globalAlpha = al * (k === 4 ? 1.3 : 1); pat.setTransform(new DOMMatrix().translate(-cam.x * Z * par + tt * vx * Z, -cam.y * Z * par + tt * vy * Z).scale(esc * Z / 2)); g.fillRect(0, 0, W, H); }
  g.restore();
}
const DESTELLOS = [];
function destellosAmbientales(g, Z, cam, dt, tt, bioma) {
  if (LITE) return;
  if (!IMG.fxl || !MAPA) return; const k = bioma.idx;
  const prob = [.5, .3, 2.2, 1.8, 1][k] * dt; if (DESTELLOS.length < 14 && Math.random() < prob * 6) {
    const x = cam.x + Math.random() * (W / Z), y = cam.y + Math.random() * (H / Z), tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (tx >= 0 && ty >= 0 && tx < MAPA.W && ty < MAPA.H && MAPA.tiles[ty * MAPA.W + tx] === 1 && explTile(x, y)) DESTELLOS.push({ x, y, t: 0, d: 1 + Math.random(), s: .25 + Math.random() * .4 });
  }
  const c = GRADO[k % 5]; const st = tintar("estrella", 179, 3, 37, 41, k === 3 ? "255,230,150" : c.l); if (!st) return;
  g.save(); g.globalCompositeOperation = "lighter";
  for (let i = DESTELLOS.length - 1; i >= 0; i--) { const d = DESTELLOS[i]; d.t += dt; if (d.t > d.d) { DESTELLOS.splice(i, 1); continue; }
    const f = Math.sin(d.t / d.d * Math.PI), w = 37 * d.s * (.6 + f * .6); g.globalAlpha = .75 * f; g.drawImage(st, Math.round((d.x - cam.x) * Z - w * Z / 2), Math.round((d.y - cam.y) * Z - w * Z / 2), w * Z, w * Z); }
  g.restore();
}
let pockPat = null, sheenPat = null;

// animación de los enemigos nuevos (i = reposo, r = correr, a = atacar, d = morir; ri/ii = velocidad)
Object.assign(ANIMD, {
  yogs_eye: { i: [0, 1, 2, 1], r: [0, 1, 2, 1], a: [10, 11, 12, 13], d: [3, 6, 8, 9], ri: 8, ii: 3 }, yogs_brain: { i: [0, 1, 2, 1], r: [0, 1, 2, 1], a: [3, 4, 3], d: [5, 6, 7], ri: 8, ii: 3 },
  yogs_heart: { i: [0, 1, 2, 3], r: [0, 1, 2, 3], a: [2, 3, 2], d: [4, 5, 6], ri: 8, ii: 6 }, yogs_teeth: { i: [0, 1, 2, 1], r: [0, 1, 2, 3], a: [2, 5, 2], d: [6, 7, 8], ri: 9, ii: 3 },
  yogfist_fire: { i: [0, 1, 2, 1], r: [0, 1, 2, 1], a: [5, 6, 5], d: [3, 4, 4], ri: 8, ii: 3 }, yogfist_rock: { i: [0, 1, 2, 1], r: [0, 1, 2, 1], a: [5, 6, 5], d: [3, 4, 4], ri: 8, ii: 3 }, yogfist_rot: { i: [0, 1, 2, 1], r: [0, 1, 2, 1], a: [5, 6, 5], d: [3, 4, 4], ri: 8, ii: 3 },
  seagirl: { i: [0, 1, 2, 3, 2, 1], r: [0, 1, 2, 3], a: [6, 7, 8], d: [10, 11, 12], ri: 9, ii: 5 }, dwarfgeneral: { i: [0, 1], r: [0, 1, 2, 3, 4, 5], a: [6, 7, 8, 9], d: [9, 9], ri: 9, ii: 2 },
  giantcrab: { i: [0, 1], r: [2, 3, 4, 5], a: [6, 0], d: [6, 6], ri: 9, ii: 3 }, dm640: { i: [0, 1], r: [2, 3, 4, 5], a: [6, 7], d: [8, 8], ri: 8, ii: 3 }, dmspider: { i: [0, 1], r: [2, 3, 4, 5], a: [6, 7], d: [8, 8], ri: 8, ii: 3 },
  goblin: { i: [0, 0, 0, 1], r: [2, 3, 4, 5, 6, 7], a: [8, 9, 10, 0], d: [15, 16, 17], ri: 13, ii: 2 }, goblinfat: { i: [0, 0, 0, 1], r: [2, 3, 4, 5, 6, 7], a: [8, 9, 10, 0], d: [15, 16, 17], ri: 10, ii: 2 }, goblinsand: { i: [0, 0, 0, 1], r: [2, 3, 4, 5, 6, 7], a: [8, 9, 10, 0], d: [15, 16, 17], ri: 13, ii: 2 },
  kobold: { i: [0, 0, 0, 1], r: [4, 5, 6, 7], a: [2, 3, 0], d: [8, 9, 10], ri: 12, ii: 2 }, gnoll_sapper: { i: [0, 0, 0, 1], r: [4, 5, 6, 7], a: [2, 3, 0], d: [8, 9, 10], ri: 14, ii: 2 }, skullshaman: { i: [0, 0, 0, 1], r: [4, 5, 6, 7], a: [2, 3, 0], d: [8, 9, 10], ri: 10, ii: 2 },
  deathknight: { i: [0, 0, 0, 1], r: [2, 3, 4, 5, 6, 7], a: [8, 9, 0], d: [10, 11, 12], ri: 10, ii: 2 }, dreadknight: { i: [0, 0, 0, 1], r: [2, 3, 4, 5, 6, 7], a: [8, 9, 0], d: [10, 11, 12], ri: 11, ii: 2 },
  slugger: { i: [0, 1], r: [2, 3, 4, 5], a: [12, 13, 14], d: [8, 9, 10], ri: 8, ii: 3 }, brigand: { i: [0, 0, 0, 1], r: [2, 3, 4, 5, 6, 7], a: [12, 13, 14], d: [9, 10, 11], ri: 11, ii: 2 },
  mummy: { i: [0, 0, 1], r: [2, 3, 4, 5, 6, 7], a: [8, 9, 0], d: [10, 11, 12], ri: 7, ii: 2 }, minotaur: { i: [0, 1], r: [2, 3, 4, 5], a: [6, 7, 0], d: [8, 9, 10], ri: 9, ii: 2 },
  guard_captain: { i: [0, 0, 0, 1], r: [2, 3, 4, 5, 6, 7], a: [8, 9, 10], d: [13, 14, 15], ri: 11, ii: 2 }, demon_fodder: { i: [0, 1], r: [2, 3, 4, 5, 6, 7], a: [8, 9, 10], d: [14, 15, 16], ri: 15, ii: 3 },
  bloodbat: { i: [0, 1, 2, 1], r: [0, 1, 2, 1], a: [0, 1], d: [4, 5, 6], ri: 14, ii: 8 }, fungal_spinner: { i: [0, 1, 2, 3], r: [0, 1, 2, 3], a: [4, 5, 6, 0], d: [7, 8, 9], ri: 8, ii: 4 }, spiderbot: { i: [0, 1, 2, 3], r: [0, 1, 2, 3], a: [4, 5, 6, 0], d: [7, 8, 9], ri: 12, ii: 4 },
});
