// Shattered Knight: interfaz dentro del juego (barras, minimapa, jefes, controles táctiles, mensajes)
"use strict";

let MINI = null;
const TXT_CACHE = new Map();
function textoPx(g, s, x, y, tam, color, alin, borde) {
  g.font = tam + "px PixelFont"; g.textAlign = alin || "left"; g.textBaseline = "alphabetic";
  const b = Math.max(1, Math.round(tam / 8));
  const tr = g.getTransform();
  if (tr.a === 1 && tr.d === 1 && tr.b === 0 && tr.c === 0 && tr.e === (tr.e | 0) && tr.f === (tr.f | 0) && x === (x | 0) && y === (y | 0) && s.length < 60) {            // el texto ya dibujado se guarda y se pega de una vez (antes eran 4 fillText por cada texto)
    const k = s + "|" + tam + "|" + color + "|" + borde + "|" + alin;
    let c = TXT_CACHE.get(k);
    if (!c) {
      if (TXT_CACHE.size > 500) TXT_CACHE.clear();
      const m = Math.ceil(g.measureText(s).width), px = b + 2, py = Math.ceil(tam * 1.1) + b;
      const cv = document.createElement("canvas"); cv.width = m + px * 2; cv.height = py + Math.ceil(tam * .5) + b * 2;
      const t = cv.getContext("2d"); t.font = g.font; t.textBaseline = "alphabetic"; t.textAlign = "left";
      t.fillStyle = borde || "#000"; t.fillText(s, px + b, py + b); t.fillText(s, px - b, py + b); t.fillText(s, px + b, py - b);
      t.fillStyle = color || "#fff"; t.fillText(s, px, py);
      c = { cv, px, py, m }; TXT_CACHE.set(k, c);
    }
    const ox = alin === "center" ? -c.m / 2 : alin === "right" ? -c.m : 0;
    g.drawImage(c.cv, Math.round(x + ox - c.px), y - c.py); return;
  }
  g.fillStyle = borde || "#000"; g.fillText(s, x + b, y + b); g.fillText(s, x - b, y + b); g.fillText(s, x + b, y - b);
  g.fillStyle = color || "#fff"; g.fillText(s, x, y);
}
const estelas = {};     // valor "fantasma" de cada barra (la estela blanca al perder vida)
function panel(g, x, y, w, h, hs, borde, alfa) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const im = IMG.ui && IMG.ui.ventana; if (!im || !im.width) { g.fillStyle = "#26262a"; g.fillRect(x, y, w, h); return; }
  const sc = Math.max(1, hs >> 1 || 1) * (hs >= 4 ? 1 : 1), c = Math.min(6 * sc, w >> 1, h >> 1), iw = im.width, ih = im.height, k = c / sc;
  g.save(); g.imageSmoothingEnabled = false; if (alfa !== undefined && alfa < 1) g.globalAlpha = alfa;
  g.drawImage(im, k, k, iw - 2 * k, ih - 2 * k, x + c, y + c, w - 2 * c, h - 2 * c);                        // relleno
  g.drawImage(im, k, 0, iw - 2 * k, k, x + c, y, w - 2 * c, c); g.drawImage(im, k, ih - k, iw - 2 * k, k, x + c, y + h - c, w - 2 * c, c);
  g.drawImage(im, 0, k, k, ih - 2 * k, x, y + c, c, h - 2 * c); g.drawImage(im, iw - k, k, k, ih - 2 * k, x + w - c, y + c, c, h - 2 * c);
  g.drawImage(im, 0, 0, k, k, x, y, c, c); g.drawImage(im, iw - k, 0, k, k, x + w - c, y, c, c); g.drawImage(im, 0, ih - k, k, k, x, y + h - c, c, c); g.drawImage(im, iw - k, ih - k, k, k, x + w - c, y + h - c, c, c);
  if (borde === "#a03030") { g.globalCompositeOperation = "source-atop"; } g.restore();
  if (borde === "#a03030") { g.fillStyle = "rgba(200,30,30,.28)"; g.fillRect(x + c, y + c, w - 2 * c, h - 2 * c); }
}
// iconitos de 7x7 dibujados con píxeles
const ICONOS = {
  corazon: ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000", "0000000"],
  escudo:  ["1111111", "1222221", "1222221", "1222221", "0122210", "0012100", "0001000"],
  rayo:    ["0001100", "0011000", "0111110", "0001100", "0011000", "0010000", "0100000"],
};
function iconoPx(g, n, x, y, hs, c1, c2) {
  const m = ICONOS[n]; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const v = m[j][i]; if (v === "0") continue; g.fillStyle = v === "2" ? c2 : c1; g.fillRect(x + i * hs, y + j * hs, hs, hs); }
}
// marco de madera estilo Soul Knight (borde oscuro, cuerpo marrón con luz arriba y sombra abajo)
function marcoSK(g, x, y, w, h, hs, tono) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const u = Math.max(1, hs), c = tono || "#8a5a34", cl = tono ? "#f0d890" : "#b88450", co = "#2a170c";
  g.fillStyle = co; g.fillRect(x + u, y, w - 2 * u, h); g.fillRect(x, y + u, w, h - 2 * u);                 // contorno con esquinas cortadas
  g.fillStyle = c; g.fillRect(x + u, y + u, w - 2 * u, h - 2 * u);
  g.fillStyle = cl; g.fillRect(x + 2 * u, y + u, w - 4 * u, u); g.fillRect(x + u, y + 2 * u, u, h - 4 * u);   // luz arriba/izquierda
  g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(x + 2 * u, y + h - 2 * u, w - 4 * u, u); g.fillRect(x + w - 2 * u, y + 2 * u, u, h - 4 * u);
}
function barra(g, x, y, w, h, k, c1, c2, txt, hs, id, icono) {
  k = clamp(k, 0, 1); x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); const u = Math.max(1, hs);
  g.fillStyle = "#1a0d06"; g.fillRect(x - u, y - u + u, w + 2 * u, h + 2 * u - 2 * u); g.fillRect(x, y - u, w, h + 2 * u);       // marco con esquinas cortadas
  g.fillStyle = "#30303a"; g.fillRect(x, y, w, h);
  let fan = k; if (id) { const e = estelas[id] === undefined ? k : estelas[id]; fan = e > k ? Math.max(k, e - .012) : k; estelas[id] = fan; }
  const fw = Math.round(w * k);
  if (fan > k) { g.fillStyle = "#f4f0e8"; g.fillRect(x + fw, y, Math.round(w * fan) - fw, h); }
  if (fw > 0) {
    const b1 = Math.max(1, Math.round(h * .3)), b3 = Math.max(1, Math.round(h * .26));
    g.fillStyle = c1; g.fillRect(x, y, fw, h); g.fillStyle = c2; g.fillRect(x, y, fw, b1);
    g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(x, y + h - b3, fw, b3);
  }
  if (icono) { const cw = h + 3 * u; g.fillStyle = "#1a0d06"; g.fillRect(x - cw + u, y - 2 * u, cw, h + 4 * u); g.fillStyle = "#4a2e1a"; g.fillRect(x - cw + 2 * u, y - u, cw - 2 * u, h + 2 * u);
    iconoPx(g, icono, Math.round(x - cw + (cw - 7 * Math.max(1, hs * .8)) / 2 + u * .5), y + Math.round((h - 7 * Math.max(1, hs * .8)) / 2), Math.max(1, hs * .8), c2, c1); }
  if (txt) textoPx(g, txt, x + w / 2, y + h - u * 1.4, Math.max(6, h * .8), "#fff", "center");
}
function cercanoV(V, yo) {
  if (!yo || yo.f & 1) return null;
  let mejor = null, md = 22;
  for (const o of V.p) {
    if (o.k === "barril" || o.k === "pasto" || o.k === "pincho" || o.k === "espinas" || o.k === "trampa" || (o.k === "cofre" && o.e) || (o.k === "portal" && !o.ac)) continue;
    const d = Math.hypot(o.x - yo.x, o.y - yo.y) - (o.k === "portal" ? 12 : 0); if (d < md) { md = d; mejor = o; }
  }
  return mejor;
}
function descripcionProp(o, yo) {
  const lin = [];
  if (o.k === "cofre") lin.push(["Cofre " + RAREZAS[o.r].nom.toLowerCase(), RAREZAS[o.r].color], ["Abrir", "#ccc"]);
  else if (o.k === "arma") {
    const st = statsArma(o.a), b = ARMAS[o.a.id];
    lin.push([nombreArma(o.a), RAREZAS[o.a.r].color], [(b.tipo === "melee" ? "Cuerpo a cuerpo" : "A distancia") + " · daño " + Math.round(st.dano) + " · " + st.cad.toFixed(1) + "/s", "#ddd"]);
    if (st.coste) lin.push(["Energía por uso: " + (st.coste >= 1 ? Math.round(st.coste) : st.coste.toFixed(1)), "#7ec8ff"]);
    if (st.efecto) lin.push([{ quemar: "Quema", congelar: "Ralentiza", veneno: "Envenena", sangrar: "Hace sangrar" }[st.efecto], "#ffb060"]);
    if (b.desc) lin.push([b.desc, "#ffd8a0"]);
    if (yo && yo.a[yo.s]) { const c = statsArma(yo.a[yo.s]); lin.push([(st.dano * st.cad >= c.dano * c.cad ? "▲ mejor que la tuya" : "▼ peor que la tuya") + " (DPS " + Math.round(st.dano * st.cad) + " vs " + Math.round(c.dano * c.cad) + ")", st.dano * st.cad >= c.dano * c.cad ? "#8cff8c" : "#ff9c8c"]); }
    if (o.pr) lin.push([o.pr + " de oro", yo && yo.o >= o.pr ? "#ffe070" : "#ff6050"]);
  } else if (o.k === "reliquia") { const r = RELIQUIAS.find(q => q.id === o.rl); lin.push([r.nom, r.col], [r.desc, "#ddd"]); if (o.pr) lin.push([o.pr + " de oro", yo && yo.o >= o.pr ? "#ffe070" : "#ff6050"]); }
  else if (o.k === "pocion") lin.push([o.t === "hp" ? "Poción de vida" : o.t === "arm" ? "Poción de escudo" : "Poción de energía", "#fff"], [o.t === "hp" ? "Cura 50 de vida" : o.t === "arm" ? "Llena tu escudo" : "Da 100 de energía", "#ddd"], [o.pr + " de oro", yo && yo.o >= o.pr ? "#ffe070" : "#ff6050"]);
  else if (o.k === "comerciante") lin.push(["Comerciante", "#ffe070"], ["Vende armas, reliquias, pociones y mejoras", "#ddd"]);
  else if (o.k === "yunque") lin.push(["Yunque", "#ffe070"], ["Sube un nivel de rareza el arma que llevas", "#ddd"], [o.pr + " de oro", yo && yo.o >= o.pr ? "#ffe070" : "#ff6050"]);
  else if (o.k === "fuente") lin.push(["Fuente curativa", "#9ae0ff"], [o.c > 0 ? "Cura la mitad de tu vida (" + o.c + ")" : "Está seca", "#ddd"]);
  else if (o.k === "portal") lin.push(["Portal", "#c8b0ff"], ["Baja al siguiente piso con todo el equipo", "#ddd"]);
  return lin;
}

const ctrlTecla = () => "SP";
const HUDR = { slots: [], zoom: [] };
function dibujarHUD(g, V, yo, W, H, hs, ctrl, opciones) {
  const mobil = opciones.mobil, multi = V.j.length > 1;
  HUDR.pausa = { x: W - 16 * hs, y: 16 * hs, r: 9 * hs };
  const sombraTxt = (s, x, y, t, c, a) => textoPx(g, s, x, y, t, c, a);
  // ---- panel de estado
  const x0 = 8 * hs, y0 = 8 * hs, bw = 60 * hs, bh = 8 * hs;
  if (yo) {
    const h = HEROES[yo.h], PW = 110 * hs, PH = 46 * hs;
    marcoSK(g, x0, y0, PW, PH, hs, yo.f & 1 ? "#9a3030" : null);
    g.fillStyle = "#1a0d06"; g.fillRect(x0 + 3 * hs, y0 + 3 * hs, 28 * hs, 40 * hs); g.fillStyle = "#2c3a4a"; g.fillRect(x0 + 4 * hs, y0 + 4 * hs, 26 * hs, 38 * hs); g.fillStyle = "#3a4c60"; g.fillRect(x0 + 4 * hs, y0 + 30 * hs, 26 * hs, 12 * hs);
    
    g.imageSmoothingEnabled = false; const sp_ = yo.sk ? h.spr + "_k" + yo.sk : h.spr, a = ATLAS[sp_]; g.drawImage(IMG.s[sp_], 0, 0, a[0], a[1], x0 + 17 * hs - a[0] * hs, y0 + 40 * hs - a[1] * hs * 2, a[0] * hs * 2, a[1] * hs * 2);
    const bx = x0 + 47 * hs;
    barra(g, bx, y0 + 5 * hs, bw, bh, yo.hp / yo.hm, "#d83048", "#ff8898", yo.hp + "/" + yo.hm, hs, "hp", "corazon");
    barra(g, bx, y0 + 16 * hs, bw, bh, yo.am ? yo.ar / yo.am : 0, "#7d8fb4", "#d0daf4", yo.ar + "/" + yo.am, hs, "ar", "escudo");
    barra(g, bx, y0 + 27 * hs, bw, bh, yo.en / yo.em, "#2c88e8", "#8ccaff", yo.en + "/" + yo.em, hs, "en", "rayo");
    g.drawImage(IMG.i.gold, 0, 0, 16, 16, bx - 12 * hs, y0 + 36 * hs, 9 * hs, 9 * hs);
    textoPx(g, String(yo.o), bx + hs, y0 + 43 * hs, 8 * hs, "#ffe070");
    if (yo.g) textoPx(g, "◆ " + yo.g, bx + 34 * hs, y0 + 43 * hs, 8 * hs, "#60f090");
  }
  // ---- reliquias y estados
  let yy = y0 + 52 * hs;
  if (yo) {
    const q = 9 * hs; let cx_ = x0, cy_ = yy;
    for (const id of yo.rel || []) { const r = RELIQUIAS.find(z => z.id === id); if (!r) continue; if (cx_ + q > x0 + 108 * hs) { cx_ = x0; cy_ += q + hs; }
      panel(g, cx_, cy_, q, q, Math.max(1, hs >> 1), r.col, .9); g.drawImage(IMG.i.artifacts, r.ico * 16, 0, 16, 16, cx_ + hs, cy_ + hs, q - 2 * hs, q - 2 * hs); cx_ += q + hs; }
    if ((yo.rel || []).length) yy = cy_ + q + 3 * hs;
    const est = []; if (yo.f & 8) est.push(["FURIA", "#ff9030"]); if (yo.f & 2) est.push(["SOMBRA", "#b090ff"]); if (yo.f & 4) est.push(["A SALVO", "#a0e0ff"]);
    est.forEach(([t, c], i) => { g.font = 6 * hs + "px PixelFont"; const w = g.measureText(t).width + 6 * hs; panel(g, x0 + i * (w + 3 * hs), yy, w, 9 * hs, Math.max(1, hs >> 1), c, .85); textoPx(g, t, x0 + i * (w + 3 * hs) + w / 2, yy + 7 * hs, 6 * hs, c, "center"); });
    if (est.length) yy += 12 * hs;
  }
  // ---- compañeros
  for (const p of V.j) { if (yo && p.i === yo.i) continue; const h = HEROES[p.h];
    marcoSK(g, x0, yy, 100 * hs, 17 * hs, hs, p.f & 1 ? "#9a3030" : null);
    g.drawImage(IMG.s[p.sk ? h.spr + "_k" + p.sk : h.spr], 0, 0, 12, 15, x0 + 3 * hs, yy + hs, 12 * hs, 15 * hs);
    textoPx(g, p.n, x0 + 18 * hs, yy + 7 * hs, 7 * hs, p.f & 1 ? "#ff7070" : "#a8e0ff");
    barra(g, x0 + 18 * hs, yy + 10 * hs, 76 * hs, 4 * hs, p.hp / p.hm, p.f & 1 ? "#802020" : "#d83048", "#f87888", "", hs, "c" + p.i); yy += 20 * hs; }
  if (J && J.demo) textoPx(g, "DEMO · R nuevo nivel · T bioma · B jefe · N niebla · G invulnerable · semilla " + (V.sem % 100000), W / 2, H - 6 * hs, 6 * hs, "#ffd860", "center");
  // ---- piso y jefe
  const dif = DIFICULTADES[V.dif], bio = BIOMAS.find(b => b.id === V.bio);
  const tp = V.pisos === Infinity || V.pisos === null ? V.piso + "" : (J && J.demo ? V.piso + " (demo)" : V.piso + "/" + V.pisos);
  const cx = W / 2;
  if (!V.e.some(e => e.f & 4 && !(e.f & 8))) { g.font = 8 * hs + "px PixelFont"; const tw = Math.max(g.measureText("Piso " + tp + " · " + bio.nom).width, 60 * hs) + 14 * hs; marcoSK(g, cx - tw / 2, 4 * hs, tw, 22 * hs, hs);
    sombraTxt("Piso " + tp + " · " + bio.nom, cx, 14 * hs, 8 * hs, "#f0e8d0", "center"); sombraTxt(dif.nom, cx, 23 * hs, 6 * hs, dif.color, "center"); }
  const jefe = V.e.find(e => e.f & 4 && !(e.f & 8));
  if (jefe) {
    const w = Math.min(W * .6, 200 * hs), bx = cx - w / 2, by = 26 * hs;
    textoPx(g, jefe.nm || JEFES[jefe.k].nom, cx, by + 1 * hs, 8 * hs, "#ffd0b0", "center");
    barra(g, bx, by + 3 * hs, w, 7 * hs, jefe.h / jefe.m, "#b81828", "#f05060", Math.round(jefe.h) + "", hs);
    if (jefe.sh > 0) { g.fillStyle = "rgba(160,220,255,.9)"; g.fillRect(bx, by + 3 * hs - 2 * hs, w * jefe.sh, 2 * hs); }
    if (jefe.cn) textoPx(g, "¡Se cura! Pégale fuerte para interrumpirlo", cx, by + 12 * hs, 6 * hs, "#8cff8c", "center");
    for (let i = 1; i < 3; i++) { g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(Math.round(bx + w * i / 3), by + 3 * hs, hs, 7 * hs); }
  }
  // ---- minimapa: se revela al explorar y se dibuja sobre un lienzo guardado
  const M = opciones.mapa;
  if (M) {
    const cw = Math.min(46, M.W), ch = Math.min(28, M.H), foco = yo || V.j[0] || { x: M.W * T / 2, y: M.H * T / 2 };
    const C = { x0: clamp(Math.round(foco.x / T - cw / 2), 0, M.W - cw), y0: clamp(Math.round(foco.y / T - ch / 2), 0, M.H - ch) }; C.x1 = C.x0 + cw; C.y1 = C.y0 + ch;
    const ms = Math.max(2, Math.min(Math.floor(W * .24 / cw), Math.floor(H * .3 / ch))), mw = cw * ms, mh = ch * ms, mx = W - mw - 10 * hs, my = 10 * hs;
    if (!MINI || MINI.m !== M) MINI = { m: M, cv: Object.assign(document.createElement("canvas"), { width: M.W, height: M.H }), seen: new Uint8Array(M.W * M.H) };
    const mg = MINI.cv.getContext("2d"), vis = opciones.vis, solido = (x, y) => x < 0 || y < 0 || x >= M.W || y >= M.H || M.tiles[y * M.W + x] === 0;
    const marca = (x, y) => { const i = y * M.W + x; if (MINI.seen[i] || x < 0 || y < 0 || x >= M.W || y >= M.H) return; MINI.seen[i] = 1; const t = M.tiles[i];
      if (t === 0) { let cerca = false; for (let j = -1; j <= 1 && !cerca; j++) for (let k = -1; k <= 1; k++) if (!solido(x + k, y + j)) { cerca = true; break; } mg.fillStyle = cerca ? "#08060c" : "rgba(0,0,0,0)"; if (cerca) mg.fillRect(x, y, 1, 1); }
      else { const r = salaEn(M, x, y); mg.fillStyle = !r ? "#8a7e9c" : r.tipo === "jefe" ? "#8a3a48" : r.tipo === "tienda" ? "#9a8030" : r.tipo === "altar" ? "#7a4aa8" : r.tipo === "fuente" ? "#3a8aa8" : r.tipo === "inicio" ? "#4a7a9a" : r.tipo === "tesoro" ? "#a89038" : "#6a6080"; mg.fillRect(x, y, 1, 1); } };
    if (FOG.expl && FOG.m === M) for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) if (FOG.expl[y * M.W + x]) marca(x, y);
    marcoSK(g, mx - 4 * hs, my - 4 * hs, mw + 8 * hs, mh + 8 * hs, hs); g.fillStyle = "rgba(10,8,14,.88)"; g.fillRect(mx - 2 * hs, my - 2 * hs, mw + 4 * hs, mh + 4 * hs);
    HUDR.pausa = { x: mx - 13 * hs, y: my + 8 * hs, r: 9 * hs };
    { const zr = 8 * hs, zy = my + mh + 14 * hs; HUDR.zoom = [{ x: mx + mw - zr, y: zy, r: zr, d: 1, t: "+" }, { x: mx + mw - zr * 3.4, y: zy, r: zr, d: -1, t: "−" }];
      for (const b of HUDR.zoom) { g.fillStyle = "rgba(20,16,26,.8)"; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); g.lineWidth = hs; g.strokeStyle = "#a08858"; g.stroke(); textoPx(g, b.t, b.x, b.y + 3.2 * hs, 11 * hs, "#f0e0b0", "center"); }
      textoPx(g, "Zoom", mx + mw - zr * 5.2, zy + 2.4 * hs, 6 * hs, "#b8a880", "right"); }
    g.imageSmoothingEnabled = false; g.drawImage(MINI.cv, C.x0, C.y0, cw, ch, mx, my, mw, mh); g.save(); g.beginPath(); g.rect(mx, my, mw, mh); g.clip();
    const px_ = (x) => mx + (x / T - C.x0) * ms, py_ = (y) => my + (y / T - C.y0) * ms;
    M.salas.forEach((r, i) => { const st = V.rooms[i]; if (st === 1) { g.globalAlpha = .35 + .2 * Math.sin(performance.now() / 160); g.fillStyle = "#ff4020"; g.fillRect(mx + (r.x - C.x0) * ms, my + (r.y - C.y0) * ms, r.w * ms, r.h * ms); g.globalAlpha = 1; }
      if (!(FOG.expl && FOG.expl[(r.cy) * M.W + r.cx])) return; const cx_ = mx + (r.x + r.w / 2 - C.x0) * ms, cy_ = my + (r.y + r.h / 2 - C.y0) * ms, q = Math.max(2, ms * 1.6);
      const ic = r.tipo === "jefe" ? ["#ff5050", "#fff"] : r.tipo === "tienda" ? ["#ffd860", "#6a4a10"] : r.tipo === "altar" ? ["#d0a0ff", "#401060"] : r.tipo === "fuente" ? ["#80e0ff", "#104060"] : r.tipo === "tesoro" ? ["#ffe070", "#604010"] : null;
      if (ic && st !== 2 || (ic && r.tipo !== "jefe")) { g.fillStyle = "#000"; g.fillRect(cx_ - q - 1, cy_ - q - 1, q * 2 + 2, q * 2 + 2); g.fillStyle = ic[0]; g.fillRect(cx_ - q, cy_ - q, q * 2, q * 2); g.fillStyle = ic[1]; g.fillRect(cx_ - q / 2, cy_ - q / 2, q, q); } });
    for (const o of V.p) if (o.k === "portal") { const t = performance.now() / 300; g.fillStyle = "#000"; g.fillRect(px_(o.x) - 3 * hs, py_(o.y) - 3 * hs, 6 * hs, 6 * hs); g.fillStyle = Math.floor(t) % 2 ? "#c8a0ff" : "#80b0ff"; g.fillRect(px_(o.x) - 2 * hs, py_(o.y) - 2 * hs, 4 * hs, 4 * hs); }
    const yoRoom = yo ? salaEn(M, Math.floor(yo.x / T), Math.floor(yo.y / T)) : null;
    for (const e of V.e) if ((e.f & 4) || (yoRoom && salaEn(M, Math.floor(e.x / T), Math.floor(e.y / T)) === yoRoom)) { g.fillStyle = e.f & 4 ? "#ff3030" : "#ff7860"; const q = e.f & 4 ? 3 * hs : 1.5 * hs; g.fillRect(px_(e.x) - q / 2, py_(e.y) - q / 2, q, q); }
    for (const p of V.j) { const loc = yo && p.i === yo.i, q = (loc ? 3.5 : 3) * hs; g.fillStyle = "#000"; g.fillRect(px_(p.x) - q / 2 - 1, py_(p.y) - q / 2 - 1, q + 2, q + 2); g.fillStyle = p.f & 1 ? "#ff6060" : loc ? "#ffe070" : "#70e0ff"; g.fillRect(px_(p.x) - q / 2, py_(p.y) - q / 2, q, q); }
    g.restore();
  }
  { const b = HUDR.pausa; if (b) { marcoSK(g, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, hs); g.fillStyle = "#1a0d06"; g.fillRect(Math.round(b.x - 4 * hs), Math.round(b.y - 4 * hs), 3 * hs, 8 * hs); g.fillRect(Math.round(b.x + hs), Math.round(b.y - 4 * hs), 3 * hs, 8 * hs);
    g.fillStyle = "#fff2c0"; g.fillRect(Math.round(b.x - 5 * hs), Math.round(b.y - 5 * hs), 3 * hs, 8 * hs); g.fillRect(Math.round(b.x), Math.round(b.y - 5 * hs), 3 * hs, 8 * hs); } }
  // ---- arma y habilidad
  if (yo) {
    const arma = yo.a[yo.s], otra = yo.a[1 - yo.s];
    const bx = mobil ? W / 2 - 40 * hs : 8 * hs, by = H - 30 * hs;
    if (!mobil) {
      const col = arma ? RAREZAS[arma.r].color : "#555";
      marcoSK(g, bx - 3 * hs, by - 3 * hs, 160 * hs, 28 * hs, hs);
      HUDR.slots = [];
      for (let q = 0; q < 2; q++) {
        const sx0 = bx + q * 25 * hs, w = yo.a[q], sel = yo.s === q, cq = w ? RAREZAS[w.r].color : "#555";
        HUDR.slots.push({ x: sx0, y: by, w: 22 * hs, h: 22 * hs });
        g.fillStyle = sel ? "rgba(60,48,24,.9)" : "rgba(0,0,0,.5)"; g.fillRect(sx0, by, 22 * hs, 22 * hs);
        g.lineWidth = hs; g.strokeStyle = sel ? cq : "#3a3440"; g.strokeRect(sx0 + hs / 2, by + hs / 2, 22 * hs - hs, 22 * hs - hs);
        if (w) { g.save(); g.globalAlpha = sel ? 1 : .6; g.translate(sx0 + 11 * hs, by + 11 * hs); g.scale(hs * (sel ? 1.4 : 1.15), hs * (sel ? 1.4 : 1.15)); const bb = ARMAS[w.id]; g.drawImage(IMG.i[bb.icono[0]], bb.icono[1] * 16, (bb.icono[2] || 0) * 16, 16, 16, -8, -8, 16, 16); g.restore(); }
        textoPx(g, String(q + 1), sx0 + 3 * hs, by + 7 * hs, 6 * hs, sel ? "#ffe070" : "#888");
      }
      if (arma) { const st = statsArma(arma); textoPx(g, nombreArma(arma), bx + 53 * hs, by + 8 * hs, 7 * hs, col);
        textoPx(g, "Daño " + Math.round(st.dano) + " · " + st.cad.toFixed(1) + "/s" + (st.coste ? " · ⚡" + (st.coste >= 1 ? Math.round(st.coste) : st.coste.toFixed(1)) : ""), bx + 53 * hs, by + 17 * hs, 6 * hs, "#ccc"); }
      else textoPx(g, "Sin arma", bx + 53 * hs, by + 12 * hs, 7 * hs, "#888");
      // habilidad: casilla con el icono de la habilidad, reloj de recarga y brillo cuando está lista
      const hb = HEROES[yo.h].habs[yo.hb | 0], sx = bx + 178 * hs, sy = by + 11 * hs, rr = 16 * hs, lista = yo.ch <= 0, tt_ = performance.now() / 1000, sinEn = yo.en < 25;
      const ax = Math.round(sx - rr), ay = Math.round(sy - rr), as = Math.round(rr * 2);
      marcoSK(g, ax, ay, as, as, hs, lista ? "#d8a838" : "#6a4a2c");
      const ic = IMG.i.skills; g.save(); g.imageSmoothingEnabled = false;
      g.globalAlpha = lista ? 1 : .45; if (ic) g.drawImage(ic, hb.ic[1] * 16, hb.ic[0] * 16, 16, 16, Math.round(sx - 8 * hs * .95), Math.round(sy - 8 * hs * .95), 16 * hs * .95, 16 * hs * .95); g.globalAlpha = 1;
      if (!lista) { g.beginPath(); g.rect(ax + 3 * hs, ay + 3 * hs, as - 6 * hs, as - 6 * hs); g.clip(); g.fillStyle = "rgba(10,8,14,.72)"; g.beginPath(); g.moveTo(sx, sy); g.arc(sx, sy, rr * 1.6, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - yo.ch / yo.cm), true); g.closePath(); g.fill(); }
      g.restore();
      if (lista) { const k = .5 + .5 * Math.sin(tt_ * 5); g.save(); g.globalAlpha = .25 + .3 * k; g.fillStyle = sinEn ? "#ff4030" : "#fff2b0"; g.fillRect(ax + 3 * hs, ay + 3 * hs, as - 6 * hs, as - 6 * hs); g.restore(); }
      else textoPx(g, yo.ch.toFixed(0), sx, sy + 4 * hs, 11 * hs, "#fff", "center");
      g.fillStyle = "#000"; g.fillRect(ax + as - 9 * hs, ay + as - 7 * hs, 9 * hs, 7 * hs);
      textoPx(g, ctrlTecla(), ax + as - 4.5 * hs, ay + as - 1 * hs, 6 * hs, lista ? "#ffe070" : "#888", "center");
      textoPx(g, hb.nom, sx, ay - 2 * hs, 6 * hs, lista ? "#fff0b0" : "#999", "center"); textoPx(g, "25", ax + 4 * hs, ay + as - hs, 6 * hs, sinEn ? "#ff7060" : "#7ec8ff", "left");
    }
  }
  // ---- cartel de interacción
  const cerca = cercanoV(V, yo);
  if (cerca && opciones.pantalla) {
    const lin = descripcionProp(cerca, yo); const [sx, sy] = opciones.pantalla(cerca.x, cerca.y - 18);
    g.font = 7 * hs + "px PixelFont"; let w = 0; for (const l of lin) w = Math.max(w, g.measureText(l[0]).width); w += 10 * hs;
    const h = (lin.length * 9 + 14) * hs; let bx = clamp(sx - w / 2, 4, W - w - 4), by = clamp(sy - h, 4, H - h - 4);
    marcoSK(g, bx, by, w, h, hs);
    lin.forEach((l, i) => textoPx(g, l[0], bx + w / 2, by + (9 + i * 9) * hs, 7 * hs, l[1], "center"));
    textoPx(g, mobil ? "Toca ✋" : "[E]", bx + w / 2, by + h - 3 * hs, 7 * hs, "#ffe070", "center");
  }
  // ---- banner
  const bn = UI.banner;
  if (bn) { bn.t += 1 / 60; const k = bn.t / bn.d; if (k >= 1) UI.banner = null; else { const a = k < .12 ? k / .12 : k > .8 ? (1 - k) / .2 : 1; g.globalAlpha = a; const by = H * .3 - (1 - Math.min(1, k * 6)) * 10 * hs;
    g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, by - 16 * hs, W, 30 * hs); textoPx(g, bn.txt, W / 2, by + 4 * hs, 16 * hs, bn.col, "center"); if (bn.sub) textoPx(g, bn.sub, W / 2, by + 12 * hs, 7 * hs, "#d0c8b8", "center"); g.globalAlpha = 1; } }
  // ---- caído
  if (yo && yo.f & 1) { textoPx(g, yo.f & 128 ? "Caíste para siempre" : "¡Estás caído! Un compañero debe acercarse a ti", W / 2, H * .72, 9 * hs, "#ff8080", "center"); if (!(yo.f & 128)) textoPx(g, "Te quedan " + yo.td + " s", W / 2, H * .72 + 10 * hs, 7 * hs, "#ffc0c0", "center"); }
  // ---- controles táctiles
  if (mobil) dibujarTactil(g, V, yo, W, H, hs, ctrl, cerca);
}

// botones táctiles: posiciones compartidas con main.js (disparo grande abajo a la derecha; habilidad, cambio de arma e interactuar en arco a su izquierda)
function layoutTactil(W, H, hs) {
  const R = 30 * hs, m = 9 * hs, fx = W - m - R, fy = H - m - R;
  return { fuego: { x: fx, y: fy, r: R }, hab: { x: fx - 54 * hs, y: fy - 4 * hs, r: 18 * hs }, swap: { x: fx - 26 * hs, y: fy - 54 * hs, r: 15 * hs }, inter: { x: fx - 70 * hs, y: fy - 52 * hs, r: 16 * hs }, joy: { r: 30 * hs } };
}
function dibujarTactil(g, V, yo, W, H, hs, ctrl, cerca) {
  const L = layoutTactil(W, H, hs), t = ctrl.touch;
  const base = (b, act, col) => { g.globalAlpha = act ? .95 : .78; const gr = g.createLinearGradient(0, b.y - b.r, 0, b.y + b.r); gr.addColorStop(0, "#3a2c44"); gr.addColorStop(1, "#171020"); g.fillStyle = gr; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); g.lineWidth = Math.max(2, hs * 1.2); g.strokeStyle = "#000"; g.stroke(); g.lineWidth = Math.max(1, hs * .7); g.strokeStyle = col; g.beginPath(); g.arc(b.x, b.y, b.r - hs, 0, TAU); g.stroke(); g.globalAlpha = 1; };
  const icono = (arma, b, z) => { if (!arma) return; const d = ARMAS[arma.id], im = IMG.i[d.icono[0]]; if (im) { const sz = 16 * z; g.imageSmoothingEnabled = false; g.drawImage(im, d.icono[1] * 16, (d.icono[2] || 0) * 16, 16, 16, Math.round(b.x - sz / 2), Math.round(b.y - sz / 2), sz, sz); } };
  // disparo: el arma que llevas
  base(L.fuego, t.fuego, "#ffb060"); if (yo) icono(yo.a[yo.s], L.fuego, hs * 1.9);
  // habilidad: su icono y la cuenta atrás
  const hab = yo ? HEROES[yo.h].habs[yo.hb | 0] : null, lista = !(yo && yo.ch > 0), ic = IMG.i.skills;
  base(L.hab, false, lista ? "#ffe070" : "#777");
  if (hab && hab.ic && ic) { const sz = 16 * hs * 1.25; g.globalAlpha = lista ? 1 : .35; g.drawImage(ic, hab.ic[1] * 16, hab.ic[0] * 16, 16, 16, Math.round(L.hab.x - sz / 2), Math.round(L.hab.y - sz / 2), sz, sz); g.globalAlpha = 1; }
  else textoPx(g, "★", L.hab.x, L.hab.y + 3 * hs, L.hab.r * .7, "#ffe070", "center");
  if (!lista) textoPx(g, yo.ch.toFixed(0), L.hab.x, L.hab.y + 4 * hs, L.hab.r * .75, "#fff", "center");
  // cambiar de arma: muestra la otra arma
  if (yo && yo.a[1]) { base(L.swap, false, "#a0c8ff"); icono(yo.a[1 - yo.s], L.swap, hs * 1.1); }
  if (cerca) { base(L.inter, false, "#9cff8c"); textoPx(g, "✋", L.inter.x, L.inter.y + 4 * hs, L.inter.r * .9, "#9cff8c", "center"); }
  if (t.joy) { g.globalAlpha = .4; g.fillStyle = "#fff"; g.beginPath(); g.arc(t.joy.x0, t.joy.y0, L.joy.r, 0, TAU); g.fill(); g.globalAlpha = .8; g.beginPath(); g.arc(t.joy.x0 + t.joy.dx, t.joy.y0 + t.joy.dy, L.joy.r * .45, 0, TAU); g.fill(); g.globalAlpha = 1; }
}
