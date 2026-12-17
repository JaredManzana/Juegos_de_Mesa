// Cinemáticas de pantalla: inicio de partida, muerte de jefe, victoria y derrota.
// Se dibujan encima del juego (en píxeles de pantalla) y no tocan las reglas, salvo el cámara lenta que pide sim.js (J.hs).
const CINE = { c: null };
const cEase = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
const cRebote = k => { k = Math.max(0, Math.min(1, k)); const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; };
const cRand = (a, b) => a + Math.random() * (b - a);
const cSfx = (n, v) => { try { Audio_.sfx(n, UI.cx || 0, UI.cy || 0, v === undefined ? .7 : v); } catch (_) {} };
const cXY = (x, y) => UI.cr ? [(x - UI.cr.x) * UI.Zc, (y - UI.cr.y) * UI.Zc] : [0, 0];

function cineIniciar(tipo, d) {
  d = d || {};
  const c = { tipo, t: 0, d: tipo === "inicio" ? 5.6 : tipo === "jefe" ? 4.8 : 1e9, p: [], ev: [], ...d };
  if (tipo === "inicio") c.ev = [[0, () => cSfx("howl", .6)], [.9, () => cSfx("mastery", .8)], [1.4, () => { cSfx("hit_crush", .7); UI.shake = Math.max(UI.shake, 7); }], [2.5, () => cSfx("bell", .5)]];
  if (tipo === "jefe") c.ev = [[0, () => { UI.flash = 1; UI.shake = Math.max(UI.shake, 14); chispas(c, 0, 0, 1, 140, ["#fff3b0", "#ffd860", "#ffb030", "#ffffff"], 360, 1.8, true); }], [.15, () => cSfx("blast", .8)], [.55, () => { cSfx("mastery", .9); UI.shake = Math.max(UI.shake, 8); }], [1.1, () => cSfx("badge", .6)], [1.6, () => cSfx("badge", .5)]];
  if (tipo === "victoria") { c.sig = .6; c.ev = [[0, () => cSfx("bell", .7)], [.5, () => { cSfx("mastery", .8); UI.shake = Math.max(UI.shake, 6); }]]; }
  if (tipo === "derrota") { c.ev = [[1.1, () => { cSfx("hit_crush", .9); UI.shake = Math.max(UI.shake, 12); grietas(c); }], [1.2, () => cSfx("howl", .5)]]; }
  c.ev = c.ev.map(([t, f]) => ({ t, f, h: false }));
  CINE.c = c;
}
// chispas: rebanada de partículas en pantalla. (x,y) = 0,0 usa el centro (o el jefe en la cinemática del jefe)
function chispas(c, x, y, _, n, cols, vel, vida, grav) {
  const s = (typeof LITE !== "undefined" && LITE) ? .4 : 1; n = Math.round(n * s);
  const W = UI.W || 800, H = UI.H || 400, k = H / 700; let px = x, py = y;
  if (!x && !y) { if (c.tipo === "jefe") { [px, py] = cXY(c.x, c.y); } else { px = W / 2; py = H / 2; } }
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = cRand(.25, 1) * vel * k; c.p.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: grav ? 260 * k : 0, t: 0, d: cRand(.5, 1) * vida, col: cols[(Math.random() * cols.length) | 0], w: cRand(1.5, 3.5) * (H / 360) }); }
}
function grietas(c) {
  const W = UI.W || 800, H = UI.H || 400; c.gr = [];
  for (let i = 0; i < 9; i++) { let a = (i / 9) * TAU + cRand(-.2, .2), x = W / 2, y = H / 2, pts = [[x, y]]; const n = 9; for (let k = 0; k < n; k++) { a += cRand(-.55, .55); const l = cRand(.05, .1) * H * 1.4; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); } c.gr.push(pts); }
}
function cParticulas(g, c, dt) {
  for (let i = c.p.length - 1; i >= 0; i--) { const q = c.p[i]; q.t += dt; if (q.t >= q.d) { c.p.splice(i, 1); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.sw) q.x += Math.sin(q.t * 4 + q.sw) * 30 * dt;
    const k = q.t / q.d; g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; g.fillStyle = q.col; g.fillRect(Math.round(q.x), Math.round(q.y), q.w * (q.rect ? 1.6 : 1), q.w * (q.rect ? .9 : 1)); }
  g.globalAlpha = 1;
}
function cBarras(g, W, H, k) { if (k <= 0) return; const h = H * .125 * cEase(k); g.fillStyle = "#000"; g.fillRect(0, 0, W, h); g.fillRect(0, H - h, W, h); }
function cRayos(g, cx, cy, W, H, n, rot, alfa, col) {
  const R = Math.hypot(W, H); g.fillStyle = col.replace("A", alfa.toFixed(3));
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU, w = TAU / n * .24; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - w / 2) * R, cy + Math.sin(a - w / 2) * R); g.lineTo(cx + Math.cos(a + w / 2) * R, cy + Math.sin(a + w / 2) * R); g.closePath(); g.fill(); }
}
// texto grande con degradado, contorno y resplandor
function cTitulo(g, txt, x, y, tam, c1, c2, alfa, esc, glow, sombra) {
  g.save(); g.translate(x, y); g.scale(esc, esc); g.globalAlpha = Math.max(0, Math.min(1, alfa));
  g.font = tam + "px PixelFont"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
  g.fillStyle = sombra || "#5a0e04"; g.fillText(txt, tam * .05, tam * .09 + tam * .05);
  g.strokeStyle = "#000"; g.lineWidth = tam * .2; g.strokeText(txt, 0, 0);
  if (glow && !(typeof LITE !== "undefined" && LITE)) { g.shadowColor = glow; g.shadowBlur = tam * .5; }
  const gr = g.createLinearGradient(0, -tam * .8, 0, tam * .05); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillText(txt, 0, 0);
  g.restore();
}
function cLinea(g, txt, x, y, tam, col, alfa) { g.save(); g.globalAlpha = Math.max(0, Math.min(1, alfa)); g.font = tam + "px PixelFont"; g.textAlign = "center"; g.strokeStyle = "#000"; g.lineWidth = tam * .22; g.lineJoin = "round"; g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y); g.restore(); }

function dibujarCine(g, W, H, hs, dt) {
  const c = CINE.c; if (!c) return; dt = Math.min(dt, .05); c.t += dt; UI.W = W; UI.H = H;
  for (const e of c.ev) if (!e.h && c.t >= e.t) { e.h = true; e.f(); }
  if (c.t > c.d) { CINE.c = null; return; }
  const t = c.t, LI = typeof LITE !== "undefined" && LITE;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  if (c.tipo === "inicio") {
    const neg = 1 - cEase((t - .3) / 1.9); if (neg > 0) { g.fillStyle = `rgba(0,0,0,${neg})`; g.fillRect(0, 0, W, H); }
    const gl = Math.min(1, (t - .6) / 1) * Math.max(0, 1 - (t - 3.8) / 1.4);
    if (gl > 0) { const gr = g.createRadialGradient(W / 2, H * .42, 0, W / 2, H * .42, H * .75); gr.addColorStop(0, `rgba(255,190,80,${.34 * gl})`); gr.addColorStop(1, "rgba(255,190,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    if (t < 4.6 && Math.random() < dt * 40) c.p.push({ x: Math.random() * W, y: H + 4, vx: cRand(-10, 10), vy: -cRand(30, 90) * H / 400, g: 0, t: 0, d: cRand(1.6, 3), col: Math.random() < .5 ? "#ffb040" : "#ff7a30", w: cRand(1, 2.2) * H / 360, sw: Math.random() * 6 });
    const tam = Math.min(W / 9.6, H * .2), a1 = cEase((t - .9) / .6), a2 = cEase((t - 1.4) / .6), cy = H * .42;
    cTitulo(g, "SHATTERED", W / 2, cy, tam, "#fff7c0", "#f0a020", a1, 1.8 - .8 * a1, "#ffb030", "#6a1408");
    cTitulo(g, "KNIGHT", W / 2, cy + tam * 1.05, tam, "#fff7c0", "#f0a020", a2, 1.8 - .8 * a2, "#ffb030", "#6a1408");
    cLinea(g, (c.heroe || "Héroe") + " desciende a la mazmorra…", W / 2, cy + tam * 1.9, Math.max(10, tam * .26), "#f0e4c4", cEase((t - 2.4) / .6) * (t > 4.5 ? Math.max(0, 1 - (t - 4.5) / .6) : 1));
    if (c.bio) cLinea(g, "Piso 1 · " + c.bio, W / 2, cy + tam * 2.4, Math.max(10, tam * .22), "#9cff8c", cEase((t - 3.3) / .6) * (t > 4.7 ? Math.max(0, 1 - (t - 4.7) / .6) : 1));
    cBarras(g, W, H, t < 4.7 ? Math.min(1, t / .6) : 1 - (t - 4.7) / .8);
  } else if (c.tipo === "jefe") {
    const [sx, sy] = cXY(c.x, c.y);
    if (t < 3) { g.fillStyle = `rgba(0,0,0,${.35 * Math.min(1, t / .3) * Math.max(0, 1 - (t - 1.8) / 1.2)})`; g.fillRect(0, 0, W, H); }
    cRayos(g, sx, sy, W, H, 18, t * .35, Math.max(0, 1 - t / 2.8) * .27, "rgba(255,220,120,A)");
    g.lineWidth = Math.max(2, hs * 1.5); for (let i = 0; i < 3; i++) { const k = (t - i * .14) / 1.3; if (k > 0 && k < 1) { g.globalAlpha = (1 - k) * .8; g.strokeStyle = i === 1 ? c.col || "#ffd860" : "#fff3b0"; g.beginPath(); g.arc(sx, sy, cEase(k) * H * .85, 0, TAU); g.stroke(); } } g.globalAlpha = 1;
    if (t < .4) { g.fillStyle = `rgba(255,255,255,${(1 - t / .4) * .85})`; g.fillRect(0, 0, W, H); }
    const tam = Math.min(W / 12, H * .16), p = cRebote((t - .55) / .7), sal = t > 3.9 ? Math.max(0, 1 - (t - 3.9) / .6) : 1;
    if (t > .55) { cTitulo(g, "¡JEFE DERROTADO!", W / 2, H * .45, tam, "#fff7c0", "#f0a020", sal, .4 + .6 * p + (t < 1.25 ? 0 : 0), "#ffb030", "#6a1408"); if (c.nom) cLinea(g, c.nom, W / 2, H * .45 + tam * .95, tam * .5, c.col || "#ffd860", cEase((t - 1.2) / .5) * sal); }
    cBarras(g, W, H, t < 4 ? Math.min(1, t / .35) : 1 - (t - 4) / .8);
  } else if (c.tipo === "victoria") {
    g.fillStyle = `rgba(255,200,70,${Math.min(.22, t * .1)})`; g.fillRect(0, 0, W, H);
    cRayos(g, W / 2, H * .4, W, H, 22, t * .18, Math.min(.2, t * .1) + .03 * Math.sin(t * 3), "rgba(255,235,150,A)");
    const tx = "¡VICTORIA!", tam = Math.min(W / 8.2, H * .24); g.font = tam + "px PixelFont"; const ws = [...tx].map(ch => g.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0); let x0 = W / 2 - tot / 2;
    [...tx].forEach((ch, i) => { const k = (t - .5 - i * .09) / .6, p = cRebote(k); if (k > 0) cTitulo(g, ch, x0 + ws[i] / 2, H * .45 + (p - 1) * H * .6, tam, "#fffbd0", "#ffb020", 1, 1, "#ffd040", "#7a4a08"); x0 += ws[i]; });
    cLinea(g, "Has conquistado la mazmorra" + (c.dif ? " en " + c.dif : ""), W / 2, H * .45 + tam * .8, Math.max(11, tam * .24), "#fff0b8", cEase((t - 2.2) / .7));
    c.sig -= dt; if (c.sig <= 0) { c.sig = cRand(.22, .4); const fx = cRand(W * .15, W * .85), fy = cRand(H * .14, H * .5), cols = [["#ff6a58", "#ffd860"], ["#60d8ff", "#ffffff"], ["#9cff8c", "#fff3b0"], ["#ff8af0", "#ffd0f8"], ["#ffd860", "#ff9a30"]][(Math.random() * 5) | 0]; chispas(c, fx, fy, 0, 46, cols, 300, 1.3, true); cSfx(Math.random() < .5 ? "blast" : "hit_strong", .3); }
    if (Math.random() < dt * (LI ? 25 : 70)) c.p.push({ x: Math.random() * W, y: -6, vx: 0, vy: cRand(60, 150) * H / 500, g: 0, t: 0, d: 6, col: ["#ff6a58", "#ffd860", "#60d8ff", "#9cff8c", "#ff8af0"][(Math.random() * 5) | 0], w: cRand(2, 4) * H / 360, rect: true, sw: Math.random() * 6 });
    cBarras(g, W, H, Math.min(1, t / .6));
  } else if (c.tipo === "derrota") {
    const k = cEase(t / 1.6);
    if (!LI) { g.globalCompositeOperation = "saturation"; g.fillStyle = `rgba(128,128,128,${.9 * k})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; }
    g.fillStyle = `rgba(10,0,4,${.38 * k})`; g.fillRect(0, 0, W, H);
    const gr = g.createRadialGradient(W / 2, H / 2, H * .15, W / 2, H / 2, Math.hypot(W, H) * .6); gr.addColorStop(0, "rgba(120,0,10,0)"); gr.addColorStop(1, `rgba(140,0,14,${(.55 + .12 * Math.sin(t * 4)) * k})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (Math.random() < dt * 22) c.p.push({ x: Math.random() * W, y: H + 4, vx: cRand(-8, 8), vy: -cRand(25, 70) * H / 400, g: 0, t: 0, d: cRand(2, 4), col: Math.random() < .5 ? "#ff5030" : "#8a8a8a", w: cRand(1, 2.2) * H / 360, sw: Math.random() * 6 });
    if (c.gr && t > 1.1) { g.globalAlpha = Math.min(1, (t - 1.1) * 4) * Math.max(.45, 1 - (t - 1.1) / 3); g.lineJoin = "round"; for (const pts of c.gr) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = Math.max(3, hs * 2); g.strokeStyle = "#000"; g.stroke(); g.lineWidth = Math.max(1, hs * .8); g.strokeStyle = "#ff4a30"; g.stroke(); } g.globalAlpha = 1; }
    const tam = Math.min(W / 8, H * .22), kk = cEase((t - 1.1) / .28);
    if (t > 1.1) cTitulo(g, "HAS CAÍDO", W / 2, H * .46, tam, "#ffc8b8", "#d02a20", kk, 2.6 - 1.6 * kk, "#ff2a10", "#2a0404");
    cLinea(g, "La mazmorra te reclama…", W / 2, H * .46 + tam * .8, Math.max(11, tam * .24), "#e8c0b8", cEase((t - 2.6) / .8));
    if (c.piso) cLinea(g, "Llegaste al piso " + c.piso + (c.kills ? " · " + c.kills + " bajas" : ""), W / 2, H * .46 + tam * 1.2, Math.max(10, tam * .2), "#b8a8a0", cEase((t - 3.4) / .8));
    cBarras(g, W, H, Math.min(1, t / .8));
  }
  cParticulas(g, c, dt);
  g.restore();
}
