// Shattered Ancient: visor del mapa para revisarlo entero. Se abre con index.html?mapa
"use strict";

(function visor() {
  if (!new URLSearchParams(location.search).has("mapa")) return;
  const esperar = setInterval(() => { if (typeof fondo === "undefined" || !fondo) return; clearInterval(esperar); abrir(); }, 150);
  function abrir() {
    // el mapa con sus torres, cristales, campamentos y sitios especiales
    const todo = document.createElement("canvas"); todo.width = MAPW; todo.height = MAPH;
    const m = todo.getContext("2d"); m.imageSmoothingEnabled = false;
    m.drawImage(fondo, MX0, MY0);
    // el rio
    for (let y = 0; y < MAPH; y += T) for (let x = 0; x < MAPW; x += T) if (celda(x + 8, y + 8) === "~") m.drawImage(IMG.water, x % 32, y % 32, 16, 16, x, y, 16, 16);
    const nombre = (t, x, y, color = "#ffe9a8") => { m.font = "bold 15px sans-serif"; m.textAlign = "center"; m.lineWidth = 4; m.strokeStyle = "#000"; m.strokeText(t, x, y); m.fillStyle = color; m.fillText(t, x, y); };
    const aro = (x, y, rx, color) => { m.strokeStyle = color; m.lineWidth = 2; m.beginPath(); m.ellipse(x, y, rx, rx * .55, 0, 0, 7); m.stroke(); };
    for (const team of [0, 1]) {
      const en = p => team ? girar(p) : p, color = team ? "#ff7060" : "#70c8ff";
      for (const p of [...SITIOS.flatMap(s => s.torres), ...SITIO_T4]) { const [x, y] = en(p); aro(x, y, 12, color); m.drawImage(IMG.pylon, 11, 0, 11, 20, x - 8, y - 28, 16, 30); }
      for (const p of SITIOS.flatMap(s => s.cuartel)) { const [x, y] = en(p); aro(x, y, 10, color); m.drawImage(IMG.tiles, 8 * 16, 3 * 16, 16, 16, x - 8, y - 15, 16, 16); }
      const [bx, by] = en(SITIO_CRISTAL); m.drawImage(IMG.spire, 0, team ? 82 : 0, 30, 41, bx - 30, by - 78, 60, 82); nombre("Cristal", bx, by + 18, color);
      const [fx0, fy] = en(SITIO_FUENTE); aro(fx0, fy, 26, color); nombre("Fuente", fx0, fy + 6, color);
      const cosas = { botin: "Botin", vigia: "Vigia", sabio: "Santuario", loto: "Lotos", portal: "Portal gemelo", tormento: "Tormento" };
      for (const [k, sitios] of Object.entries(SITIOS_COSA)) for (const p of sitios) { if (k === "tormento" && team) { } const [x, y] = en(p); aro(x, y, 18, "#ffe9a8"); nombre(cosas[k], x, y + 4); }
    }
    for (const k of CAMPOS) { aro(k.x, k.y, 26, "#c8ff90"); nombre("campamento", k.x, k.y + 4, "#c8ff90"); }
    for (const k of [CUEVA_ABAJO, CUEVA_ARRIBA]) nombre("Goo (foso)", k.x, k.y, "#90ff60");
    for (const [x, y] of AGUAS) { aro(x, y, 14, "#60d0ff"); nombre("Runa", x, y + 4, "#a0e8ff"); }

    const c = document.createElement("canvas");
    c.id = "visor";
    c.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99999;background:#05070a;touch-action:none;cursor:grab";
    document.body.appendChild(c);
    const g2 = c.getContext("2d");
    let k = 1, cx = MAPW / 2, cy = MAPH / 2;
    const entero = () => { k = Math.min(innerWidth, innerHeight - 40) / MAPH; cx = MAPW / 2; cy = MAPH / 2; pintar(); };
    function pintar() {
      const d = Math.min(devicePixelRatio || 1, 2);
      c.width = innerWidth * d; c.height = innerHeight * d;
      g2.setTransform(d, 0, 0, d, 0, 0); g2.imageSmoothingEnabled = k < 1;
      g2.drawImage(todo, innerWidth / 2 - cx * k, innerHeight / 2 - cy * k, MAPW * k, MAPH * k);
      g2.fillStyle = "rgba(0,0,0,.8)"; g2.fillRect(0, 0, innerWidth, 26);
      g2.fillStyle = "#fff"; g2.font = "13px sans-serif"; g2.textAlign = "left";
      g2.fillText("Arrastra para moverte - rueda o dos dedos para acercar - doble clic: acercar / ver todo", 8, 18);
    }
    const acercar = (f, x, y) => {
      const nk = Math.max(.15, Math.min(5, k * f)), mx = cx + (x - innerWidth / 2) / k, my = cy + (y - innerHeight / 2) / k;
      k = nk; cx = mx - (x - innerWidth / 2) / k; cy = my - (y - innerHeight / 2) / k; pintar();
    };
    const dedos = new Map();
    let antes = 0;
    c.addEventListener("pointerdown", e => { e.stopPropagation(); c.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); antes = 0; });
    c.addEventListener("pointermove", e => {
      e.stopPropagation();
      const p = dedos.get(e.pointerId);
      if (!p) return;
      if (dedos.size === 1) { cx -= (e.clientX - p[0]) / k; cy -= (e.clientY - p[1]) / k; }
      dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (antes) acercar(d / antes, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); antes = d; }
      pintar();
    });
    for (const n of ["pointerup", "pointercancel"]) c.addEventListener(n, e => { e.stopPropagation(); dedos.delete(e.pointerId); antes = 0; });
    c.addEventListener("wheel", e => { e.preventDefault(); e.stopPropagation(); acercar(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
    c.addEventListener("dblclick", e => { e.stopPropagation(); if (k < 1.5) acercar(2 / k, e.clientX, e.clientY); else entero(); });
    addEventListener("resize", pintar);
    entero();
  }
})();
