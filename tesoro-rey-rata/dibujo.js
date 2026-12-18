/* Todo lo que se ve: mazmorra, personajes, partículas, luz de día y de noche, mapa chico. */
"use strict";
const Dibujo = (() => {
  const IMG = {};
  const FUENTES = ["heroe_warrior", "heroe_mage", "heroe_rogue", "heroe_huntress", "rey", "cosas", "chispas",
    "b_rat", "b_crab", "b_thief", "b_goldthief", "b_skeleton", "b_bat", "b_monk", "b_mimic", "b_golem",
    "t_sewers", "t_prison", "t_caves", "t_city", "t_halls", "agua0", "agua1", "agua2", "agua3", "agua4", "llama"];
  const AGUA = { sewers: 0, prison: 1, caves: 2, city: 3, halls: 4 };
  const lienzo = document.getElementById("lienzo"), c = lienzo.getContext("2d");
  const sombra = document.createElement("canvas"), cs = sombra.getContext("2d");
  const mini = document.getElementById("mini"), cm = mini.getContext("2d");
  let fuego = null, W = 0, H = 0, k = 3, T = 48, camX = null, camY = null, temblor = 0, reloj = 0, miniEn = 0;
  const parts = [];
  const azarF = (a, b) => a + Math.random() * (b - a);

  function cargar() {
    return Promise.all(FUENTES.map((n) => new Promise((ok, mal) => {
      const i = new Image();
      i.onload = ok; i.onerror = () => mal(new Error(n));
      i.src = `img/${n}.png?v=1`;
      IMG[n] = i;
    }))).then(() => { // la llama viene verde: se tiñe de fuego una sola vez
      fuego = document.createElement("canvas");
      fuego.width = IMG.llama.width; fuego.height = IMG.llama.height;
      const f = fuego.getContext("2d");
      f.filter = "hue-rotate(-95deg) saturate(1.6)";
      f.drawImage(IMG.llama, 0, 0);
    });
  }

  function medir() {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    W = lienzo.width = Math.round(innerWidth * d);
    H = lienzo.height = Math.round(innerHeight * d);
    k = Math.max(2, Math.round(Math.min(H / (11.2 * 16), W / (17 * 16))));
    T = 16 * k;
    sombra.width = Math.ceil(W / 4); sombra.height = Math.ceil(H / 4);
    camX = null;
  }
  addEventListener("resize", medir);
  medir();

  const sx = (x) => Math.round((x * 16 - camX) * k), sy = (y) => Math.round((y * 16 - camY) * k);
  function img(n, ox, oy, ow, oh, x, y, w, h) { c.drawImage(IMG[n], ox, oy, ow, oh, x, y, w || ow * k, h || oh * k); }
  function cosa(col, fila, x, y, esc = 1) { img("cosas", col * 16, fila * 16, 16, 16, Math.round(x - 8 * k * esc), Math.round(y - 8 * k * esc), 16 * k * esc, 16 * k * esc); }
  function moneda(x, y, r) { img("chispas", 99, 0, 5, 7, x - 2.5 * r, y - 3.5 * r, 5 * r, 7 * r); }

  function figura(n, fw, fh, cuadro, fila, x, y, mira, alto = 0) {
    const w = fw * k, h = fh * k;
    c.fillStyle = "#0006";
    c.beginPath(); c.ellipse(x, y - 1.5 * k, w * 0.34, 1.8 * k, 0, 0, 7); c.fill();
    c.save();
    c.translate(Math.round(x), Math.round(y - h - alto));
    if (mira < 0) c.scale(-1, 1);
    c.drawImage(IMG[n], cuadro * fw, fila * fh, fw, fh, -w / 2, 0, w, h);
    c.restore();
  }

  const BICHO = { // ancho, alto, quieto, andar
    rat: [16, 15, [0, 0, 0, 1], [6, 7, 8, 9, 10]], crab: [16, 16, [0, 1, 0, 2], [3, 4, 5, 6]],
    thief: [12, 13, [0, 0, 0, 1], [0, 0, 2, 3, 3, 4]], goldthief: [12, 13, [0, 0, 0, 1], [0, 0, 2, 3, 3, 4]],
    skeleton: [12, 15, [0, 0, 0, 0, 0, 3], [4, 5, 6, 7, 8, 9]], bat: [15, 15, [0, 1], [0, 1]],
    monk: [15, 14, [1, 0, 1, 2], [11, 12, 13, 14, 15, 16]], golem: [17, 19, [0, 1], [2, 3, 4, 5]],
  };

  function posicion(o) { // interpolación suave entre casillas
    const p = Math.min(1, o.paso), s = p * p * (3 - 2 * p) * 0.35 + p * 0.65;
    return [o.px + (o.x - o.px) * s, o.py + (o.y - o.py) * s];
  }

  /* ---------- partículas ---------- */
  function polvo(x, y, n = 3, color = "#c9bda6") {
    for (let i = 0; i < n; i++) parts.push({ t: "polvo", x: x + azarF(-0.3, 0.3), y: y + azarF(0, 0.2), vx: azarF(-0.5, 0.5), vy: azarF(-0.6, -0.1), v: azarF(0.3, 0.6), m: 0.6, color });
  }
  function chispas(x, y, n, color) {
    for (let i = 0; i < n; i++) parts.push({ t: "chispa", x, y, vx: azarF(-3, 3), vy: azarF(-4, 1), g: 9, v: azarF(0.3, 0.7), m: 0.7, color });
  }
  function texto(x, y, txt, color = "#fff", grande = 1) { parts.push({ t: "texto", x, y, vy: -0.7, vx: 0, v: 1.6, m: 1.6, txt, color, grande }); }
  function vuelo(x0, y0, x1, y1) { parts.push({ t: "vuelo", x0, y0, x1, y1, x: x0, y: y0, v: 0.45, m: 0.45, vx: 0, vy: 0 }); }
  function golpeAire(x, y) { parts.push({ t: "onda", x, y, vx: 0, vy: 0, v: 0.3, m: 0.3 }); }
  function sacudir(f) { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) temblor = Math.max(temblor, f); }

  function particulas(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if ((p.v -= dt) <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt;
      const a = Math.min(1, (p.v / p.m) * 2);
      c.globalAlpha = a;
      if (p.t === "polvo") { c.fillStyle = p.color; const r = k * (3 - (p.v / p.m) * 1.5); c.fillRect(sx(p.x), sy(p.y), r, r); }
      else if (p.t === "chispa") { c.fillStyle = p.color; c.fillRect(sx(p.x), sy(p.y), k * 1.5, k * 1.5); }
      else if (p.t === "onda") { c.strokeStyle = "#fff"; c.lineWidth = k; c.beginPath(); c.arc(sx(p.x), sy(p.y), T * (0.9 - p.v / p.m / 1.6), 0, 7); c.stroke(); }
      else if (p.t === "vuelo") {
        const q = 1 - p.v / p.m;
        c.globalAlpha = 1;
        moneda(sx(p.x0 + (p.x1 - p.x0) * q), sy(p.y0 + (p.y1 - p.y0) * q - Math.sin(q * Math.PI) * 1.4), k * 1.1);
      } else {
        c.font = `700 ${Math.round(T * 0.34 * p.grande)}px Fredoka, system-ui, sans-serif`;
        c.textAlign = "center"; c.lineWidth = k * 1.6; c.strokeStyle = "#1a1014"; c.fillStyle = p.color;
        c.strokeText(p.txt, sx(p.x), sy(p.y)); c.fillText(p.txt, sx(p.x), sy(p.y));
      }
    }
    c.globalAlpha = 1;
  }

  /* ---------- mazmorra ---------- */
  let pisoCv = null, manchaLuz = null;
  const lienzoPiso = (w, h) => { const q = document.createElement("canvas"); q.width = w; q.height = h; return q; };
  function cuadro(j, dt, noche) {
    reloj += dt;
    const m = j.m, h = j.h, zona = j.cam.id, hoja = "t_" + zona;
    c.imageSmoothingEnabled = false;
    const [hx, hy] = posicion(h);
    const vw = W / k, vh = H / k, mw = m.W * 16, mh = m.H * 16;
    const acota = (v, t, vista) => (t <= vista ? (t - vista) / 2 : Math.max(0, Math.min(t - vista, v)));
    const ox = acota(hx * 16 + 8 - vw / 2, mw, vw), oy = acota(hy * 16 + 8 - vh / 2, mh, vh);
    if (camX === null) { camX = ox; camY = oy; }
    const s = 1 - Math.pow(0.001, dt);
    camX += (ox - camX) * s; camY += (oy - camY) * s;
    const antesX = camX, antesY = camY;
    if (temblor > 0) { temblor = Math.max(0, temblor - dt * 14); camX += azarF(-temblor, temblor); camY += azarF(-temblor, temblor); }

    c.fillStyle = "#0b090e";
    c.fillRect(0, 0, W, H);
    const x0 = Math.max(0, Math.floor(camX / 16) - 1), x1 = Math.min(m.W - 1, Math.ceil((camX + vw) / 16) + 1);
    const y0 = Math.max(0, Math.floor(camY / 16) - 1), y1 = Math.min(m.H - 1, Math.ceil((camY + vh) / 16) + 2);
    const suelo = (x, y) => j.esSuelo(x, y);
    const agua = (x, y) => suelo(x, y) && m.agua[j.k(x, y)];
    const na = AGUA[zona];

    // el piso que no se mueve se dibuja una sola vez en un lienzo y cada cuadro solo se pega la parte visible
    if (!pisoCv || pisoCv.m !== m || pisoCv.hoja !== hoja) {
      pisoCv = lienzoPiso(mw, mh); pisoCv.m = m; pisoCv.hoja = hoja;
      const pc = pisoCv.getContext("2d"); pc.imageSmoothingEnabled = false;
      for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) {
        if (!suelo(x, y) || agua(x, y)) continue;
        const ruido = (x * 73 + y * 151) % 23;
        pc.drawImage(IMG[hoja], ruido === 3 ? 16 : ruido === 7 && (x + y) % 3 === 0 ? 32 : 0, 0, 16, 16, x * 16, y * 16, 16, 16);
      }
    }
    { const vx = Math.max(0, Math.floor(camX)), vy = Math.max(0, Math.floor(camY)), sw = Math.min(mw - vx, Math.ceil(vw) + 2), sh = Math.min(mh - vy, Math.ceil(vh) + 2);
      if (sw > 0 && sh > 0) c.drawImage(pisoCv, vx, vy, sw, sh, Math.round((vx - camX) * k), Math.round((vy - camY) * k), sw * k, sh * k); }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!suelo(x, y)) continue;
      const X = sx(x), Y = sy(y);
      if (agua(x, y)) {
        const des = Math.floor(reloj * 5);
        img("agua" + na, (x * 16) % 32, (y * 16 + 32 - (des % 32)) % 32 > 16 ? 16 : (y * 16 + 32 - (des % 32)) % 32, 16, 16, X, Y, T, T);
        const borde = (agua(x, y - 1) ? 0 : 1) + (agua(x + 1, y) ? 0 : 2) + (agua(x, y + 1) ? 0 : 4) + (agua(x - 1, y) ? 0 : 8);
        if (borde) img(hoja, borde * 16, 32, 16, 16, X, Y, T, T);
      }
    }
    // monedas, llaves y gemas en el suelo
    for (const mo of j.monedas.values()) {
      if (mo.x < x0 || mo.x > x1 || mo.y < y0 || mo.y > y1) continue;
      let X = sx(mo.x) + T / 2, Y = sy(mo.y) + T * 0.66;
      if (mo.t > 0) {
        if (mo.cae) { Y -= Math.min(1, mo.t) * T * 4; }
        else { const q = 1 - mo.t / 0.6; X = sx(mo.ox + (mo.x - mo.ox) * q) + T / 2; Y = sy(mo.oy + (mo.y - mo.oy) * q - Math.sin(q * Math.PI) * 1.2) + T * 0.66; }
      }
      if (mo.llave) cosa(7, 3, X, Y - 3 * k + Math.sin(reloj * 3) * 2 * k);
      else if (mo.gema) cosa(mo.gema, 26, X, Y - 3 * k + Math.sin(reloj * 3 + mo.x) * 1.5 * k);
      else if (mo.v > 1) cosa(2, 1, X, Y - 2 * k, mo.v > 2 ? 1 : 0.82);
      else moneda(X, Y, k * 1.35);
      if (mo.t <= 0 && (reloj * 1.7 + mo.x * 0.37 + mo.y * 0.71) % 3 < 0.16) img("chispas", 14, 0, 7, 7, X + k, Y - 6 * k, 6 * k, 6 * k);
    }

    // por filas, de arriba abajo: así las paredes tapan lo que queda detrás
    const fila = new Map();
    const en = (y, f) => { const r = Math.round(y); (fila.get(r) || fila.set(r, []).get(r)).push([y, f]); };
    const heroeAnim = () => {
      let cu = [0, 0, 0, 1][Math.floor(reloj * 2) % 4], alto = 0;
      if (h.paso < 1 || h.ruta.length) { cu = 2 + (Math.floor(reloj * 14) % 6); alto = Math.abs(Math.sin(reloj * 22)) * k; }
      if (h.golpe > 0) cu = 13 + Math.min(2, Math.floor((0.32 - h.golpe) * 10));
      const em = h.golpe > 0 ? Math.sin((h.golpe / 0.32) * Math.PI) * 5 : 0;
      const X = sx(hx) + T / 2 + h.dir[0] * em * k, Y = sy(hy) + T - k + h.dir[1] * em * k;
      figura("heroe_" + j.e.heroe, 12, 15, cu, 1, X, Y, h.mira, alto);
      if (h.aturdido > 0) img("chispas", 8, 0, 5, 7, X - 2 * k, Y - 22 * k, 5 * k, 7 * k);
      // la bolsa: se ve cuánto llevas
      const lleno = h.bolsa / j.capacidad, bw = 14 * k;
      c.fillStyle = "#1a1014"; c.fillRect(X - bw / 2 - k, Y - 19 * k, bw + 2 * k, 4 * k);
      c.fillStyle = lleno >= 1 ? (Math.floor(reloj * 6) % 2 ? "#fff3b0" : "#ff9d2e") : "#ffcb3d";
      c.fillRect(X - bw / 2, Y - 18 * k, Math.round(bw * lleno), 2 * k);
    };
    en(hy, heroeAnim);
    for (const b of j.bichos) {
      const [bx, by] = posicion(b);
      en(by, () => {
        const d = BICHO[b.tipo], anda = b.paso < 1;
        const lista = anda ? d[3] : d[2];
        let cu = lista[Math.floor(reloj * (anda ? 12 : 3) + b.sala.x) % lista.length];
        const vuela = b.tipo === "bat" ? (10 + Math.sin(reloj * 8 + b.sala.x) * 2) * k * 0.4 : 0;
        const X = sx(bx) + T / 2 + (b.golpe > 0 ? azarF(-2, 2) * k : 0), Y = sy(by) + T - k;
        if (b.tipo === "bat") cu = Math.floor(reloj * 9) % 2;
        if (b.fuga) { c.fillStyle = "#ffd23f55"; c.beginPath(); c.arc(X, Y - 6 * k, (9 + Math.sin(reloj * 8) * 2) * k, 0, 7); c.fill(); }
        figura("b_" + b.tipo, d[0], d[1], cu, 0, X, Y, b.mira, vuela);
        const arriba = Y - d[1] * k - vuela - 3 * k;
        if (b.botin) { moneda(X - 3 * k, arriba, k); c.font = `700 ${8 * k}px Fredoka, sans-serif`; c.textAlign = "left"; c.lineWidth = 2.5 * k; c.strokeStyle = "#1a1014"; c.fillStyle = "#ffd23f"; c.strokeText(b.botin, X + k, arriba + 3 * k); c.fillText(b.botin, X + k, arriba + 3 * k); }
        else if (b.dormido) { c.font = `700 ${7 * k}px Fredoka, sans-serif`; c.fillStyle = "#cfe3ff"; c.textAlign = "center"; c.fillText("z", X + 5 * k, arriba + 4 * k - ((reloj * 6) % 6) * k); }
        else if (b.aturdido > 0) for (let i = 0; i < 2; i++) img("chispas", 8, 0, 5, 7, X + Math.cos(reloj * 6 + i * 3) * 5 * k - 2 * k, arriba + Math.sin(reloj * 6 + i * 3) * 2 * k, 4 * k, 5 * k);
      });
    }
    for (const o of j.cosas.values()) en(o.y, () => {
      const X = sx(o.x), Y = sy(o.y), tx = o.temblor > 0 ? azarF(-1.5, 1.5) * k : 0;
      if (o.tipo === "rey") {
        const recibe = h.entregando;
        const cu = recibe ? 2 + (Math.floor(reloj * 10) % 5) : [0, 0, 0, 1][Math.floor(reloj * 1.6) % 4];
        for (let i = 0, n = Math.min(14, Math.ceil((j.e.depositado / j.cam.meta) * 14)); i < n; i++) // el montón crece
          cosa(2, 1, X + T / 2 + ((i % 2 ? 1 : -1) * (14 + ((i * 5) % 12))) * k, Y + T - (6 + ((i * 7) % 7)) * k, 0.75);
        const gorro = new Date().getMonth() === 11 ? 3 : 0;
        figura("rey", 16, 17, cu, gorro, X + T / 2, Y + T - k, h.x < o.x ? -1 : 1, recibe ? Math.abs(Math.sin(reloj * 12)) * 2 * k : 0);
      } else if (o.tipo === "barril") img("t_sewers", 32, 144, 16, 32, X + tx, Y - T, T, T * 2);
      else if (o.tipo === "puerta") img(hoja, 32, 112, 16, 32, X + tx, Y - T, T, T * 2);
      else if (o.tipo === "cofre") cosa(4, 2, X + T / 2 + tx, Y + T / 2);
      else if (o.tipo === "cristal") cosa(11, 26, X + T / 2 + tx, Y + T / 2 - k, 1.15);
      else if (o.tipo === "mimico") {
        const fr = o.despierto ? 3 + (Math.floor(reloj * 8) % 4) : 0;
        const late = !o.despierto && (reloj + o.x * 0.7) % 2.6 < 0.35 ? azarF(-1, 1) * k : 0;
        figura("b_mimic", 16, 16, fr, 0, X + T / 2 + tx + late, Y + T, 1);
      }
    });
    if (m.puerta && !j.cosas.has(j.k(m.puerta.x, m.puerta.y))) en(m.puerta.y, () => img(hoja, 16, 112, 16, 32, sx(m.puerta.x), sy(m.puerta.y) - T, T, T * 2));
    for (const pk of j.pastos) {
      const x = pk % m.W, y = (pk / m.W) | 0;
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) en(y + 0.1, () => {
        const meceo = Math.sin(reloj * 1.8 + x * 0.9 + y) * k * 0.7;
        img("t_sewers", 96, 144, 16, 32, sx(x) + meceo, sy(y) - T, T, T * 2);
      });
    }

    const antorchas = [];
    for (let y = y0; y <= y1 + 1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (suelo(x, y) || y >= m.H) continue;
        const X = sx(x), Y = sy(y);
        const col = (suelo(x + 1, y) ? 1 : 0) + (suelo(x - 1, y) ? 2 : 0);
        if (suelo(x, y + 1)) {
          img(hoja, col * 16, (x * 31 + y * 17) % 7 === 0 ? 80 : 48, 16, 32, X, Y - T, T, T * 2);
          if ((x * 7 + y * 13) % 9 === 0) {
            const f = Math.floor(reloj * 10 + x) % 5;
            c.drawImage(fuego, f * 48 + 8, 8, 32, 32, X + T * 0.1, Y - T * 0.1, T * 0.8, T * 0.8);
            antorchas.push([x + 0.5, y + 0.4]);
          }
        } else {
          c.fillStyle = "#0b090e"; c.fillRect(X, Y, T, T);
          if (suelo(x - 1, y)) img(hoja, 0, 64, 3, 16, X, Y, 3 * k, T);
          if (suelo(x + 1, y)) img(hoja, 13, 64, 3, 16, X + T - 3 * k, Y, 3 * k, T);
          if (suelo(x, y - 1)) img(hoja, 0, 64, 16, 3, X, Y, T, 3 * k);
        }
      }
      const l = fila.get(y);
      if (l) l.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    }

    // flecha del camino elegido
    if (h.ruta.length) {
      const [dx, dy] = h.ruta[h.ruta.length - 1];
      c.strokeStyle = "#fff9"; c.lineWidth = k; const q = Math.sin(reloj * 8) * k;
      c.strokeRect(sx(dx) + 3 * k - q / 2, sy(dy) + 3 * k - q / 2, T - 6 * k + q, T - 6 * k + q);
    }
    particulas(dt);
    luz(j, noche, antorchas, hx, hy);
    flechas(j, hx, hy);
    camX = antesX; camY = antesY;
    if ((miniEn -= dt) <= 0) { miniEn = 0.2; mapita(j); }
  }

  const motas = Array.from({ length: 36 }, () => ({ x: Math.random(), y: Math.random(), v: azarF(0.004, 0.018), f: Math.random() * 6 }));
  function luz(j, noche, antorchas, hx, hy) {
    if (noche) {
      cs.globalCompositeOperation = "source-over";
      cs.clearRect(0, 0, sombra.width, sombra.height);
      cs.fillStyle = "rgba(8,10,34,.74)";
      cs.fillRect(0, 0, sombra.width, sombra.height);
      cs.globalCompositeOperation = "destination-out";
      const foco = (x, y, r) => {
        const X = sx(x) / 4, Y = sy(y) / 4, R = (r * T) / 4;
        if (X < -R || Y < -R || X > sombra.width + R || Y > sombra.height + R) return;
        if (!manchaLuz) {   // el degradado se dibuja una vez y se estira (antes se creaba uno por cada luz en cada cuadro)
          manchaLuz = lienzoPiso(128, 128); const mg = manchaLuz.getContext("2d"), gr = mg.createRadialGradient(64, 64, 64 * 0.15, 64, 64, 64);
          gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)"); mg.fillStyle = gr; mg.fillRect(0, 0, 128, 128);
        }
        cs.drawImage(manchaLuz, X - R, Y - R, R * 2, R * 2);
      };
      foco(hx + 0.5, hy + 0.5, 4.6);
      foco(j.m.rey.x + 0.5, j.m.rey.y + 0.5, 4);
      for (const [x, y] of antorchas) foco(x, y + 0.6, 3.1 + Math.sin(reloj * 11 + x) * 0.12);
      for (const mo of j.monedas.values()) foco(mo.x + 0.5, mo.y + 0.6, 0.85);
      c.imageSmoothingEnabled = true;
      c.drawImage(sombra, 0, 0, W, H);
      c.imageSmoothingEnabled = false;
    }
    c.fillStyle = noche ? "#ffd48a" : "#fff4cf";
    for (const p of motas) {
      p.y = (p.y + p.v * 0.016) % 1;
      c.globalAlpha = (noche ? 0.25 : 0.45) * (0.5 + 0.5 * Math.sin(reloj * 1.3 + p.f));
      c.fillRect((p.x + Math.sin(reloj * 0.4 + p.f) * 0.02) * W, p.y * H, k, k);
    }
    c.globalAlpha = 1;
    if (!noche) { // dos rayos de sol que entran por las rendijas
      c.fillStyle = "rgba(255,238,180,.07)";
      for (const [x, a] of [[0.18, 0.09], [0.66, 0.14]]) {
        const d = Math.sin(reloj * 0.25 + x * 9) * W * 0.02;
        c.beginPath(); c.moveTo(W * x + d, 0); c.lineTo(W * (x + a) + d, 0); c.lineTo(W * (x + a - 0.16) + d, H); c.lineTo(W * (x - 0.16) + d, H); c.fill();
      }
    }
  }

  function flechas(j, hx, hy) {
    const h = j.h, ver = [];
    if (h.bolsa >= j.capacidad || h.bolsa >= j.cam.meta - j.e.depositado) ver.push([j.m.rey.x, j.m.rey.y, "#ff9d2e"]);
    else {
      let mejor = null, d0 = 1e9, visible = false;
      for (const mo of j.monedas.values()) {
        if (mo.llave) { ver.push([mo.x, mo.y, "#9fd6ff"]); continue; }
        const X = sx(mo.x), Y = sy(mo.y);
        if (X > 0 && X < W - T && Y > T && Y < H - T) { visible = true; continue; }
        const d = Math.hypot(mo.x - hx, mo.y - hy);
        if (d < d0) { d0 = d; mejor = mo; }
      }
      if (!visible && mejor) ver.push([mejor.x, mejor.y, "#ffd23f"]);
    }
    for (const b of j.bichos) if (b.botin) ver.push([b.x, b.y, "#ff6257"]);
    for (const [x, y, color] of ver) {
      const X = sx(x) + T / 2, Y = sy(y) + T / 2;
      if (X > 0 && X < W && Y > 0 && Y < H) continue;
      const a = Math.atan2(Y - H / 2, X - W / 2), m = T * 1.1 + Math.sin(reloj * 7) * 3 * k;
      const px = Math.max(m, Math.min(W - m, X)), py = Math.max(m * 1.6, Math.min(H - m, Y));
      c.save(); c.translate(px, py); c.rotate(a);
      c.fillStyle = color; c.strokeStyle = "#1a1014"; c.lineWidth = k * 1.5;
      c.beginPath(); c.moveTo(10 * k, 0); c.lineTo(-5 * k, -7 * k); c.lineTo(-2 * k, 0); c.lineTo(-5 * k, 7 * k); c.closePath(); c.stroke(); c.fill();
      c.restore();
    }
  }

  function mapita(j) {
    const m = j.m, p = 3;
    if (mini.width !== m.W * p) { mini.width = m.W * p; mini.height = m.H * p; }
    cm.clearRect(0, 0, mini.width, mini.height);
    cm.fillStyle = "#9b8d7a";
    for (let y = 0; y < m.H; y++) for (let x = 0; x < m.W; x++) if (m.suelo[y * m.W + x]) cm.fillRect(x * p, y * p, p, p);
    cm.fillStyle = "#ffd23f";
    for (const mo of j.monedas.values()) { cm.fillStyle = mo.llave ? "#9fd6ff" : mo.gema ? "#ff7ad9" : "#ffd23f"; cm.fillRect(mo.x * p, mo.y * p, p, p); }
    cm.fillStyle = "#ff6257";
    for (const b of j.bichos) if (b.botin) cm.fillRect(b.x * p - 1, b.y * p - 1, p + 2, p + 2);
    if (m.puerta && j.cosas.has(j.k(m.puerta.x, m.puerta.y))) { cm.fillStyle = "#6fc3ff"; cm.fillRect(m.puerta.x * p - 1, m.puerta.y * p - 1, p + 2, p + 2); }
    cm.fillStyle = "#ff9d2e"; cm.fillRect(m.rey.x * p - 2, m.rey.y * p - 2, p + 4, p + 4);
    cm.fillStyle = "#fff"; cm.fillRect(j.h.x * p - 1, j.h.y * p - 1, p + 2, p + 2);
  }

  /* toque en pantalla (px CSS) -> casilla */
  function casilla(px, py) {
    const d = W / innerWidth;
    return [Math.floor((px * d / k + camX) / 16), Math.floor((py * d / k + camY) / 16)];
  }

  return { IMG, cargar, cuadro, casilla, polvo, chispas, texto, vuelo, golpeAire, sacudir, olvidar() { camX = null; parts.length = 0; } };
})();
