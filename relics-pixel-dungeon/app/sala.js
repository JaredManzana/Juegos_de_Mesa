/* La sala del tablero: una losa de mazmorra 7x5 con grosor, paredes, agua, hierba y antorchas,
   y las figuras de pie sobre su peana. Todo se arma con las baldosas 2.5D de la biblioteca. */
const Sala = (() => {
  const { PX, PITCH } = Motor, FILAS = 7, COLS = 5;
  const RUTA = { a: '../assets/' };
  const X = c => c - 2, Z = f => f - 3, ALTO = .1;       // ALTO: lo que sobresale cada casilla
  const LADO = { yo: '#3f7fd6', rival: '#c8372d' };
  const AGUA = { sewers: 0, prison: 1, caves: 2, city: 3, halls: 4, inundada: 0 };   // inundada: la alcantarilla del Pase; su hoja trae charcos abiertos y el agua corre por debajo
  const LUZ = {  // luz ambiente y color de las luces por bioma
    prison: [[.74, .72, .82], [.95, .55, .22]], sewers: [[.8, .84, .82], [.35, .5, .32]], caves: [[1.02, 1, 1.02], [.85, .7, .3]], city: [[.8, .8, .9], [.55, .5, .75]], halls: [[.78, .68, .72], [1, .32, .12]], inundada: [[.72, .86, .86], [.28, .62, .52]]
  };
  let mitad = [], bioma = 'prison', arriba = 'prison', ambM = [1, 1, 1], luces = [], blanda, sombraM, unidadQ, casillaM, marcas = new Map(), texM = {}, adornos = [], pilas, figuras = new Set(), peanas = {}, insignias, cartaDorso;
  let teas = []; const halos = {};

  /* ---------- la losa ---------- */
  function uvT(c, r, x0 = 0, y0 = 0, x1 = 16, y1 = 16) { const e = .02; return [(c * 16 + x0 + e) / 256, (r * 16 + y0 + e) / 240, (c * 16 + x1 - e) / 256, (r * 16 + y1 - e) / 240]; }
  const az = (f, c) => { const s = Math.sin(f * 127.1 + c * 311.7) * 43758.5; return s - Math.floor(s); };
  function caja(v, x0, y0, z0, x1, y1, z1, uvTapa, uvLado, s = [1, .7, .6]) {
    const Q = Motor.quad, [a, b, c, d] = uvTapa, [e, f, g, h] = uvLado, m = (k, t) => Array.isArray(t) ? t.map(q => q * k) : t * k;
    Q(v, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], a, d, c, b, s[0]);
    Q(v, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], e, h, g, f, s[1]);
    Q(v, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], e, h, g, f, s[2]);
    Q(v, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], e, h, g, f, s[2]);
  }
  // El tablero se parte en dos por el centro (z = 0): arriba, el bioma del rival; abajo, el mío. V[0] y V[1] son las mallas de cada mitad
  const biomaDe = z => z < 0 ? arriba : bioma, FIN = 16 * 18;
  // la grieta: por cada píxel de ancho, cuánto se desvía del centro (J) y cuántos píxeles se abre (A: 1 o 2; Jared la quiere delgada). Siempre la misma
  const J = [], A = []; { let j = 0, a = 1, meta = 2, abre = 1; for (let p = 0; p < FIN * 2; p++) { if (p % 7 === 0) { meta = Math.round(az(p, 3) * 6 - 3); abre = az(p, 9) < .7 ? 1 : 2; } if (p % 2 === 0) { j += Math.sign(meta - j); a += Math.sign(abre - a); } J.push(j); A.push(a); } }
  // de x0 a x1 a la altura y. tapa(lado, x) da la baldosa de ese lado [columna, x donde empieza, fila de píxeles, sombra]: con ella el borde sale mellado, no recto
  function grieta(V, y, x0, x1, tapa) {
    const Q = Motor.quad, U = 1 / 16, tira = (v, a, za, zb, yy, uv, s) => Q(v, [a, yy, zb], [a + U, yy, zb], [a + U, yy, za], [a, yy, za], uv[0], uv[3], uv[2], uv[1], s), liso = uvT(0, 4, 1, 1, 2, 2);
    for (let p = Math.round(x0 * 16); p < Math.round(x1 * 16); p++) {
      const x = p * U, j = J[p + FIN], a = A[p + FIN], l = j > 0 ? 0 : 1, n = Math.abs(j), t = [tapa(0, x), tapa(1, x)];
      if (n && t[l]) { const [c, xi, fi, so] = t[l], u = Math.min(15, Math.floor((x - xi) * 16 + .01)), f = l ? fi - n : fi; tira(V[l], x, l ? -n * U : 0, l ? 0 : n * U, y, uvT(c, 0, u, f, u + 1, f + n), so); }
      const s0 = (t[0] || t[1] || [0, 0, 0, [.6, .6, .6]])[3], s1 = (t[1] || [0, 0, 0, s0])[3];
      tira(V[1], x, j * U, (j + a) * U, y + .002, liso, [.05, .035, .05]);                    // el hueco
      if (a > 1) tira(V[0], x, j * U, (j + 1) * U, y + .003, liso, s0.map(q => q * .34));            // la pared de atrás, que se ve por dentro
      tira(V[1], x, (j + a) * U, (j + a + 1) * U, y + .003, liso, s1.map(q => q * 1.15));           // el labio de delante, con luz
      if (az(p, 21) < .04) { const d = az(p, 5) < .5 ? -1 : 1, k = 2 + Math.floor(az(p, 8) * 3), g = az(p, 6) < .5 ? -1 : 1; for (let i = 0; i < k; i++) { const xx = x + g * Math.floor(i / 2) * U, z = (d < 0 ? j - i : j + a + i) * U; if (xx < x0 || xx + U > x1) break; tira(V[d < 0 ? 0 : 1], xx, d < 0 ? z - U : z, d < 0 ? z : z + U, y + .004, liso, [.09, .07, .08]); } }
    }
  }
  function construir() {
    const V = [[], []], Q = Motor.quad, parte = (z0, z1, f) => { if (z0 < 0) f(V[0], z0, Math.min(0, z1)); if (z1 > 0) f(V[1], Math.max(0, z0), z1); }, baldosa = (r, b) => b === 'inundada' ? r < .44 ? 0 : r < .74 ? 6 : 12 : r < .62 ? 0 : r < .82 ? 6 : 12, W = [[], []];
    const zonaDe = (f, c) => f <= 1 ? [1.18, .74, .7] : f >= 5 ? [.74, .9, 1.24] : (f + c) % 2 ? [1.04, 1.04, 1.04] : [.9, .9, .9];
    // casillas: losetas con bisel, separadas por una junta oscura
    for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLS; c++) {
      const juega = f > 0 && f < 6, esq = !juega && (c === 0 || c === 4), x = X(c), z = Z(f), h = juega ? ALTO : ALTO + .06, m = juega ? .465 : .5, zona = zonaDe(f, c), col = esq ? 4 : baldosa(az(f, c), biomaDe(z)), medio = f === 3;
      if (arriba === 'inundada' || bioma === 'inundada') parte(z - m, z + m, (v, a, b) => { const l = a < 0 ? 0 : 1; if (biomaDe(a < 0 ? -1 : 1) === 'inundada' && !esq) Q(W[l], [x - m, h - .05, b], [x + m, h - .05, b], [x + m, h - .05, a], [x - m, h - .05, a], (c & 1) * .5, b * .5, (c & 1) * .5 + .5, a * .5, zona.map(q => q * 1.25)); });
      parte(z - m, z + m, (v, a, b) => caja(v, x - m, -.06, a, x + m, h, b, uvT(col, 0, 0, medio && a === 0 ? 8 : 0, 16, medio && b === 0 ? 8 : 16), uvT(0, 4, 0, 4, 16, 8), [zona, zona.map(q => q * .62), zona.map(q => q * .5)]));
      if (juega) { // bisel claro arriba y a la izquierda, para que cada casilla se lea sola
        const b = 1 / 16, y = h + .002, u = uvT(0, 4, 1, 1, 2, 2), cl = zona.map(q => q * 1.02), os = zona.map(q => q * .42), franja = (x0, x1, z0, z1, s) => parte(z0, z1, (v, a, e) => Q(v, [x0, y, e], [x1, y, e], [x1, y, a], [x0, y, a], ...u, s));
        franja(x - m, x + m, z - m, z - m + b, cl); franja(x - m, x - m + b, z - m, z + m, cl); franja(x - m, x + m, z + m - b, z + m, os); franja(x + m - b, x + m, z - m, z + m, os);
      }
    }
    // junta oscura bajo las casillas
    Q(V[1], [-2.5, -.02, 2.5], [2.5, -.02, 2.5], [2.5, -.02, -2.5], [-2.5, -.02, -2.5], ...uvT(0, 0, 4, 4, 6, 6), .16);
    // pared del fondo, con piezas especiales (nicho, contrafuerte)
    for (let i = 0; i < 8; i++) {
      const x0 = -4 + i, col = [0, 4, 8, 0, 0, 8, 4, 0][i];
      Q(V[0], [x0, -.06, -3.5], [x0 + 1, -.06, -3.5], [x0 + 1, 1.05, -3.5], [x0, 1.05, -3.5], ...((u) => [u[0], u[3], u[2], u[1]])(uvT(col, 4)), 1);
      Q(V[0], [x0, 1.05, -3.5], [x0 + 1, 1.05, -3.5], [x0 + 1, 1.05, -3.82], [x0, 1.05, -3.82], ...((u) => [u[0], u[3], u[2], u[1]])(uvT(col, 3, 0, 8, 16, 13)), 1.05);
    }
    // muretes de los lados y bordillo del frente
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const x = s * 3.75, z = -3.5 + i; parte(z, z + 1, (v, a, b) => caja(v, x - .25, -.3, a, x + .25, .34, b, uvT(0, 4, 0, 0, 8, (b - a) * 16), uvT(0, 4, 0, 0, 16, 10), [.95, .8, .62])); }
    // canales de agua: fondo y orillas
    for (const s of [-1, 1]) for (const i of [0, 6]) { const x0 = s < 0 ? -3.5 : 2.5, z = -3.5 + i; caja(V[i ? 1 : 0], x0, -.3, z, x0 + 1, ALTO, z + 1, uvT(i && bioma !== 'inundada' ? 6 : 0, 0), uvT(0, 4), [.86, .6, .5]); }
    // canto de la losa: ladrillo que se pierde en lo oscuro
    for (let i = 0; i < 8; i++) { const u = uvT(11, 1); Q(V[1], [-4 + i, -1.15, 3.5], [-3 + i, -1.15, 3.5], [-3 + i, -.0, 3.5], [-4 + i, -.0, 3.5], u[0], u[3], u[2], u[1], .95); }
    for (let i = 0; i < 6; i++) { const u = uvT(0, 4, 0, 0, 16, 5); caja(V[1], -3 + i, -.05, 3.5, -2 + i, .2, 3.62, uvT(0, 4, 0, 0, 16, 2), u, [1.05, .85, .6]); }
    if (arriba !== bioma) {
      grieta(V, ALTO + .003, -2.5, 2.5, (l, x) => { const c = Math.floor(x + 2.5 + 1e-6), d = Math.abs(x + 1 / 32 - X(c)); return d > .465 ? null : [baldosa(az(3, c), l ? bioma : arriba), X(c) - .5, 8, zonaDe(3, c)]; });
      // en el agua, un puente de piedra que separa las dos aguas; la grieta lo cruza y sigue por los muretes
      for (const s of [-1, 1]) { const x0 = s < 0 ? -3.5 : 2.5; parte(-.16, .16, (v, a, b) => caja(v, x0, -.3, a, x0 + 1, .03, b, uvT(0, 4, 0, 0, 16, 4), uvT(0, 4, 0, 0, 16, 5), [1, .75, .6])); grieta(V, .033, x0, x0 + 1, () => null); grieta(V, .343, s < 0 ? -4 : 3.5, s < 0 ? -3.5 : 4, () => null); }
    }
    for (const x of [-3.5, 2.5]) { Q(W[0], [x, -.2, 0], [x + 1, -.2, 0], [x + 1, -.2, -2.5], [x, -.2, -2.5], 0, 1.25, .5, 0, .95); Q(W[1], [x, -.2, 2.5], [x + 1, -.2, 2.5], [x + 1, -.2, 0], [x, -.2, 0], 0, 2.5, .5, 1.25, .95); }
    return { V, W };
  }
  // Alrededores: dos salas de la misma mazmorra a los lados de la losa, con la misma cámara. Cada letra es una baldosa;
  // la primera columna es la más cercana al tablero y las filas van del fondo al frente.
  // # muro  F muro con fuego  L libros  e estatua  j jaula  o caldero  m madera  h hierba alta  g hierba baja  r rejilla  s manchas  d escombro  ~ agua
  const HONDO = -1.15, Z0 = -9; let fuegos = [], cosas = [];
  // cada bioma tiene sus dos salas; de cada una se ve la mitad que le toca (las 9 primeras filas arriba, las 8 últimas abajo)
  const LADOS = {
    prison: [[   // celdas con rejas, fuegos y suelo de rejilla
      '#########', '##F##F###', '#L#F#L#F#', '.j.j.j.##', '.rrrrr.F#', '#F##.r..#', 'j.s#.rr.#', '.d.F.rr.#', '.rrrrrr.#', '.rrrrrr.#', 'e.s.d.eF#', 'rr.jj.rr#', '..s....F#', '#F#LL#F##', '.....g..#', '........#', '#########'], [
      '#########', '###F##F##', '#F#L#F#L#', '.j.j.j.##', '.rrrrr.F#', '#LF#.r.##', 'e..#.rr.#', '.s.F.or.#', '.rrrrrr.#', '.rrrrrr.#', 'j.d.s.jF#', 'rr.ee.rr#', '.d.....F#', '#F#LL#F##', '....d...#', '........#', '#########']],
    sewers: [[   // depósitos de agua, tuberías, barriles y pasarelas de madera
      '#########', '#########', '#F##F##F#', 'h.g.h.gh#', '~~~~~~.F#', '~~~~~~h##', 'rrrrrr.F#', '~~~~~~g##', 'g~~~~.jj#', 'h~~~~~j.#', '.~~~~~~F#', 'rrrrrrr.#', 'h~~~~~hF#', '#F##F#h##', '.h...g..#', '........#', '#########'], [
      '#########', '#########', '##F##F###', '.h.jj.h.#', 'rr~~~~~F#', 'rr~~~~~##', 'j.~~~~hF#', '.h.rrr.##', 'e.g~~~~.#', '.jg~~~~h#', 'h.rr~~~F#', 'j.rr~~~.#', '.h.~~~hF#', '##F##F.##', '..g..h..#', '........#', '#########']],
    caves: [[   // gruta sin pulir: vetas de oro, lago, hongos y vigas
      '#########', '#F###F###', '##F###F##', 'h##..h.##', '.h.d..h#F', 'd..h.~~##', '.g..~~~h#', 'h..~~~~.F', '.s.~~~g##', '.d~~~~.h#', 'h.~~~h.##', '.g.~~.d.F', 'd.h...h##', '##F#.h###', '.d..g...#', '........#', '#########'], [
      '#########', '###F###F#', '#F###F###', '.h.d.##h#', 'g..rrr.h#', '.hrrrr.##', 'd.rror.dF', '.srrr..h#', 'h..d..h##', '.d..h..h#', 'h.~~~.d##', '.~~~~~h.F', 'g.~~~.h##', '#F##h.###', '...d..h.#', '........#', '#########']],
    city: [[   // salón de los enanos: estatuas, alfombra, biblioteca y jardineras
      '#########', '##LL#LL##', 'LLFLLFLL#', '.e.jj.e.#', '..rrrr..#', 'e.rrrr.L#', '..rrrr.F#', 'e.rrrr.L#', '..rrrr..#', '..rrrr..#', 'e.rrrr.L#', '..rrrr.F#', 'h.e..e.L#', '#LFLLF.##', '...h....#', '........#', '#########'], [
      '#########', '##LL#LL##', '#LLFLLFL#', '.e.hh.e.#', 'h.~~~~.h#', '..~~~~.L#', 'e.~~~~.F#', '..h..h.L#', '..rrrr..#', '.rrrrrr.#', 'e.rjjr.L#', '.rrrrrr.#', 'h.rrrr.F#', '#LFLLF.##', '....h...#', '........#', '#########']],
    halls: [[   // lagos de lava, tumbas y tótems de calaveras
      '#########', '##F##F###', '#F##F##F#', '.e.h.e.##', 'd.~~~~.F#', '.~~~~~~##', 'h~~~~~.F#', '.s~~~s.##', 'e.j.j.e.#', '..j.j.d.#', 'e.s..s.F#', '.h~~~~.##', 'd~~~~~hF#', '#F##F#.##', '...s..h.#', '........#', '#########'], [
      '#########', '###F##F##', '#F##F##F#', '.e.j.e.##', '.rrrrr.F#', 'jrr~rrj##', '.r~~~r.F#', 'jrr~rrj##', 'h..s..h.#', '.d.h..s.#', 'e.~~~.eF#', '.~~~~~.##', 'h.~~~.dF#', '#F##F#h##', '..s...d.#', '........#', '#########']]
  };
  LADOS.inundada = LADOS.sewers;
  const letra = (x, z) => { const l = LADOS[biomaDe(z)][x < 0 ? 0 : 1], k = x < 0 ? -5 - x : x - 4, f = l[z - Z0]; return k < 0 ? (z === -6 ? '#LFLLFL#'[x + 4] : z < -6 ? '#' : '') : f && f[k] || '#'; };
  function alrededores() {
    const V = [[], []], W = [[], []], Q = Motor.quad; fuegos = []; cosas = [];
    for (let z = Z0; z < Z0 + 17; z++) for (let x = -13; x < 13; x++) if (letra(x, z) === 'F') fuegos.push({ x: x + .5, y: HONDO + .72, z: z + 1.06, b: biomaDe(z), c: LUZ[biomaDe(z)][1] });
    // luz horneada en cada baldosa: penumbra general más el calor de los fuegos cercanos
    const luz = (x, z) => { let c = 0; const calor = [0, 0, 0]; fuegos.forEach(f => { const k = .8 / (1 + ((x - f.x) ** 2 + (z - f.z - .3) ** 2) * 1.1); c += k; for (let i = 0; i < 3; i++) calor[i] += f.c[i] * k; }); if (c) for (let i = 0; i < 3; i++) calor[i] /= c; c = Math.min(.85, c); const b = Math.max(.1, .44 - Math.max(0, Math.abs(x) - 7) * .06 - Math.max(0, -z - 5) * .07 - Math.max(0, z - 4) * .05); return calor.map(q => b + c * (.18 + q * .4)); }, por = (c, k) => c.map(q => q * k);
    for (let z = -16; z < 13; z++) for (let x = -18; x < 18; x++) {
      if (x >= -4 && x < 4 && z >= -3 && z < 3) continue; const v = V[z < 0 ? 0 : 1], w = W[z < 0 ? 0 : 1];
      const t = letra(x, z), r = az(z + 31, x + 17), cx = x + .5, cz = z + .5, c = por(luz(cx, cz), .9 + .2 * az(x, z)), borde = x >= -4 && x < 4 ? (z < 4 && z > -5 ? .5 : 1.15) : x === -5 || x === 4 ? .8 : 1;
      if (t && '#FL'.includes(t)) {
        const h = HONDO + 1.3, frente = luz(cx, z + 1.3), col = t === 'F' ? 4 : t === 'L' ? 12 + Math.floor(r * 4) : r < .6 ? 0 : 8, tapa = t === 'L' ? uvT(12, 3, 0, 8, 16, 11.5) : uvT(0, 4, 0, 0, 16, 10);
        caja(v, x, HONDO, z, x + 1, h, z + 1, tapa, uvT(col, 4), [por(c, 1.15), por(frente, 1.2), por(c, .5)]); continue;
      }
      if (t === '~') { Q(w, [x, HONDO - .1, z + 1], [x + 1, HONDO - .1, z + 1], [x + 1, HONDO - .1, z], [x, HONDO - .1, z], (x & 1) * .5, (z & 1) * .5 + .5, (x & 1) * .5 + .5, (z & 1) * .5, por(c, 1.35)); if (letra(x, z - 1) !== '~' || (z === 0 && arriba !== bioma)) Q(v, [x, HONDO - .1, z], [x + 1, HONDO - .1, z], [x + 1, HONDO, z], [x, HONDO, z], ...uvT(0, 4, 0, 0, 16, 3), por(c, 1.2)); continue; }
      const col = t === 'r' || t === 'o' ? 4 : t === 's' ? 1 : t === 'd' ? 3 : t === 'g' || t === 'h' ? 2 : r < .7 ? 0 : r < .88 ? 6 : 12, u = uvT(col, 0);
      Q(v, [x, HONDO, z + 1], [x + 1, HONDO, z + 1], [x + 1, HONDO, z], [x, HONDO, z], u[0], u[3], u[2], u[1], por(c, borde));
      if (col > 5 && biomaDe(z) === 'inundada') Q(w, [x, HONDO - .05, z + 1], [x + 1, HONDO - .05, z + 1], [x + 1, HONDO - .05, z], [x, HONDO - .05, z], (x & 1) * .5, (z & 1) * .5 + .5, (x & 1) * .5 + .5, (z & 1) * .5, por(c, 1.3));
      // orilla de ladrillo alrededor del agua
      if (letra(x, z + 1) === '~') caja(v, x, HONDO, z + .8, x + 1, HONDO + .1, z + 1, uvT(0, 4, 0, 0, 16, 3), uvT(0, 4, 0, 0, 16, 2), [por(c, 1.25), por(c, .9), por(c, .7)]);
      const p = { e: 0, j: 2, o: 4, m: 5, h: 6, g: 8 }[t]; if (p !== undefined) cosas.push({ p, b: biomaDe(z), x: cx, z: cz, os: Math.max(0, .5 - luz(cx, cz)[0] * .5) });
    }
    // la grieta sigue por las salas de los lados: por el suelo, por encima de los muros y, en el agua, sobre un puente
    if (arriba !== bioma) for (let x = -13; x < 13; x++) {
      if (x >= -4 && x < 4) continue; const t = [letra(x, -1), letra(x, 0)], muro = t.map(q => '#FL'.includes(q)), so = [por(luz(x + .5, -.5), .95), por(luz(x + .5, .5), .95)];
      if (muro[0] && muro[1]) grieta(V, HONDO + 1.303, x, x + 1, () => null); else if (muro[0] || muro[1]) continue;
      else if (t.includes('~')) { for (const [l, a, b] of [[0, -.15, 0], [1, 0, .15]]) caja(V[l], x, HONDO - .1, a, x + 1, HONDO + .06, b, uvT(0, 4, 0, 0, 16, 3), uvT(0, 4, 0, 0, 16, 2), [por(so[l], 1.25), por(so[l], .9), por(so[l], .7)]); grieta(V, HONDO + .063, x, x + 1, () => null); }
      else grieta(V, HONDO + .003, x, x + 1, l => [0, x, l ? 16 : 0, so[l]]);
    }
    return { V, W };
  }
  // pieza de 16x32 de pie, quitándole el suelo dibujado (se compara con la baldosa de piso)
  const piezas = {}, aguas = {}; function pieza(b, col, fila = 9) { const k = b + col + ',' + fila; return piezas[k] = piezas[k] || hazPieza(b, col, fila, k).catch(e => { delete piezas[k]; throw e; }); }
  async function hazPieza(b, col, fila, url) {
    const c = document.createElement('canvas'); c.width = 16; c.height = 32; const g = c.getContext('2d', { willReadFrequently: true }), h = await Motor.hoja(RUTA.a + 'mapa/tiles_' + b + '.png');
    g.drawImage(h.img, col * 16, fila * 16, 16, 32, 0, 0, 16, 32);
    const d = g.getImageData(0, 0, 16, 32), p = d.data;
    for (let y = 16; y < 32; y++) for (let x = 0; x < 16; x++) { const i = (y * 16 + x) * 4; for (const pc of [0, 4]) { const j = ((y - 16) * h.w + pc * 16 + x) * 4; if (Math.abs(p[i] - h.px[j]) + Math.abs(p[i + 1] - h.px[j + 1]) + Math.abs(p[i + 2] - h.px[j + 2]) < 10) p[i + 3] = 0; } }
    g.putImageData(d, 0, 0);
    return { url, w: 16, h: 32, px: p, tx: Motor.textura(c) };
  }
  // mio: el bioma de mi mitad (abajo). suyo: el de la mitad del rival. Todo se carga antes de cambiar nada: si mientras tanto se pide otra sala, esta se abandona
  let vezA = 0; async function ambientar(mio, suyo = mio) {
    const v = ++vezA; if (mitad.length && mio === bioma && suyo === arriba) return; if (!LUZ[mio]) mio = 'prison'; if (!LUZ[suyo]) suyo = mio; const bs = [suyo, mio], hojas = await Promise.all(bs.map(b => Motor.hoja(RUTA.a + 'mapa/tiles_' + b + '.png')));
    for (const b of bs) aguas[b] = aguas[b] || Motor.textura(await Motor.cargarImg(RUTA.a + 'mapa/water' + AGUA[b] + '.png'), true);
    const pz = {}; for (const b of new Set(bs)) for (const p of [0, 2, 4, 5, 6, 8]) pz[b + p] = await pieza(b, p); if (!matas) matas = (await Promise.all([6, 8].map(p => pieza('sewers', p)))).map(p => ({ m: Motor.extruir(p, 0, 0, 16, 32, 1), tx: p.tx })); if (v !== vezA) return;
    bioma = mio; arriba = suyo; const losa = construir(), lados = alrededores(), [aA, aB] = bs.map(b => LUZ[b][0]); ambM = aA.map((q, i) => (q + aB[i]) / 2);
    // la luz general es la media de las dos; cada mitad lleva en sus colores lo que le falta para tener la suya
    const tono = (l, m) => { const k = LUZ[bs[l]][0].map((q, i) => q / ambM[i]); for (let i = 0; i < m.length; i += 8) for (let n = 0; n < 3; n++) m[i + 5 + n] *= k[n]; return m.length ? Motor.malla(m) : null; };
    mitad.forEach(m => [m.losa, m.agua, m.lados, m.aguaL].forEach(x => x && Motor.libera(x)));
    mitad = [0, 1].map(l => ({ b: bs[l], tx: hojas[l].tx, ta: aguas[bs[l]], losa: tono(l, losa.V[l]), agua: tono(l, losa.W[l]), lados: tono(l, lados.V[l]), aguaL: tono(l, lados.W[l]) }));
    teas = [-2.5, 2.5].map(x => ({ x, y: .62, z: -3.42 })); // nichos (columna 4 de la hoja)
    luces = [...teas.map(t => ({ x: t.x, y: 1, z: -2.9, f: .9, c: LUZ[suyo][1] })), { x: -3.6, y: .9, z: 2.4, f: .55, c: LUZ[mio][1] }, { x: 3.6, y: .9, z: 2.4, f: .55, c: LUZ[mio][1] }];
    if (hog) hoguera(hog.o); else { Motor.ambiente(ambM); Motor.luces(luces); }
    adornos = [[8, -3], [6, 3]].map(([k, x], i) => { const p = pz[mio + k]; return { m: Motor.extruir(p, 0, 0, 16, 32, 1), tx: p.tx, x, z: 2.05, viento: 1, f: i }; });
    for (const q of cosas) { const p = pz[q.b + q.p], hierba = q.p >= 6; adornos.push({ m: Motor.extruir(p, 0, 0, 16, 32, hierba ? 1 : 3), tx: p.tx, x: q.x, z: q.z, os: q.os, viento: hierba ? 1 : 0, lejos: true, f: q.x * 2 + q.z }); }
  }
  // algo vivo en el aire de cada mitad: burbujas, polvo, destellos o brasas. Pocas y pequeñas: no deben distraer de las fichas
  const AIRE = {
    prison: () => ({ y: .5, vy: -.05, c: ['#c9b79a', '#8d7f6c'], vida: 2.6, lado: 1.3, alfa: .4 }), sewers: () => ({ agua: 1, y: -.18, vy: .28, c: ['#a8e0c0', '#5fa88a'], vida: .9, lado: 1.8, alfa: .6 }), caves: () => ({ y: .3, vy: .1, c: ['#ffe27a', '#c8f07a'], vida: 2.2, lado: 1.5, alfa: .65, modo: 1 }),
    city: () => ({ y: .3, vy: .16, c: ['#b8a0ff', '#8fb4ff'], vida: 2.2, lado: 1.6, alfa: .55, modo: 1 }), halls: () => ({ agua: 1, y: -.15, vy: .55, c: ['#ff7a2a', '#ffc04a'], vida: 1.5, lado: 1.7, alfa: .8, modo: 1 }),
    inundada: () => Math.random() < .5 ? { x: Motor.al(-2.4, 2.4), y: ALTO + .03, vy: Motor.al(.25, .5), g: -1.6, c: ['#d6fff0', '#8fd8be'], vida: .5, lado: 1.7, alfa: .7 } : { agua: 1, y: -.18, vy: .28, c: ['#a8e0c0', '#5fa88a'], vida: .9, lado: 1.8, alfa: .6 }
  };
  function aire(dt) { mitad.forEach((m, l) => { if (Math.random() > dt * 5) return; const { agua, y, c, x: ya, ...o } = AIRE[m.b](), al = Motor.al, s = Math.random() < .5 ? -1 : 1, x = ya ?? s * (agua || Math.random() < .5 ? al(2.6, 3.4) : al(4.2, 7)); Motor.particula({ ...o, x, y: Math.abs(x) > 4 ? HONDO + .3 : y, z: l ? al(.3, 2.4) : al(-2.4, -.3), vx: al(-.08, .08), c: Motor.uno(c) }); }); }

  /* ---------- texturas auxiliares ---------- */
  const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
  function auxiliares() {
    blanda = Motor.textura(lienzo(16, 8, g => { g.fillStyle = 'rgba(0,0,0,.5)';[[4, 0, 8], [2, 1, 12], [1, 2, 14], [0, 3, 16], [0, 4, 16], [1, 5, 14], [2, 6, 12], [4, 7, 8]].forEach(([x, y, w]) => g.fillRect(x, y, w, 1)); }));
    for (const [b, c] of [['yo', '#7fc0ff'], ['rival', '#ff8a6a']]) halos[b] = Motor.textura(lienzo(128, 128, g => { const r = g.createRadialGradient(64, 64, 48, 64, 64, 63); r.addColorStop(0, '#ffffff'); r.addColorStop(.3, c); r.addColorStop(1, c + '00'); g.fillStyle = r; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); }), false, true);
    const v = []; Motor.quad(v, [-.5, 0, .5], [.5, 0, .5], [.5, 0, -.5], [-.5, 0, -.5], 0, 1, 1, 0); sombraM = Motor.malla(v);
    const w = []; Motor.quad(w, [-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0], 0, 1, 1, 0); unidadQ = Motor.malla(w);
    const COL = { mover: ['#ffd84a', .3], atacar: ['#ff3b2e', .42], colocar: ['#5dff8a', .28], propia: ['#ff9a2e', .4], elegida: ['#ffffff', .22], ultima: ['#b98cff', .3], hincha: ['#a6e84a', .34], estrella: ['#dfe8ff', .26], fuego: ['#ff7a1a', .4], rayo: ['#62d8ff', .34], cadena: ['#ffcf4a', .36], bomba: ['#ff3b5c', .4] };
    // dibujo de cada arte de Tengu, en su casilla
    const ARTE = { estrella: ['...#...', '...##..', '.###...', '##.#.##', '...###.', '..##...', '...#...'], fuego: ['...#...', '..##...', '..###..', '.#####.', '.##.##.', '.#...#.', '..###..'], rayo: ['....##.', '...##..', '..##...', '.#####.', '...##..', '..##...', '..#....'], cadena: ['.##....', '#..#...', '#..##..', '.##..#.', '..#..##', '...##.#', '....##.'], bomba: ['....#.#', '...#.#.', '..###..', '.#####.', '.#####.', '.#####.', '..###..'] };
    for (const k in COL) texM[k] = Motor.textura(lienzo(16, 16, g => {
      const [c, a] = COL[k]; g.globalAlpha = a; g.fillStyle = c; g.fillRect(0, 0, 16, 16); g.globalAlpha = 1;
      for (const [x, y] of [[0, 0], [11, 0], [0, 15], [11, 15]]) g.fillRect(x, y, 5, 1); for (const [x, y] of [[0, 0], [15, 0], [0, 11], [15, 11]]) g.fillRect(x, y, 1, 5);
      if (k === 'hincha') for (const [x, y] of [[5, 5], [10, 8], [6, 10]]) { g.fillRect(x, y, 2, 2); g.fillRect(x, y - 1, 1, 1); }
      if (ARTE[k]) for (const [d, tono] of [[1, '#120b14'], [0, c]]) { g.fillStyle = tono; ARTE[k].forEach((l, y) => [...l].forEach((p, x) => p === '#' && g.fillRect(x + 5, y + 4 + d, 1, 1))); }
      if (k === 'atacar' || k === 'propia') { for (let i = 5; i < 11; i++) { g.fillRect(i, i, 1, 1); g.fillRect(15 - i, i, 1, 1); } }
      if (k === 'mover') g.fillRect(7, 7, 2, 2);
    }));
  }
  // peana: prisma de 12 lados, piedra arriba y banda del color del bando
  function hacerPeana(color) {
    const t = lienzo(4, 4, g => { g.fillStyle = '#4a4750'; g.fillRect(0, 0, 4, 2); g.fillStyle = color; g.fillRect(0, 2, 4, 2); }), v = [], n = 12, r = .4, h = .1, L = i => [Math.cos(i / n * 6.2832 + .26), Math.sin(i / n * 6.2832 + .26)];
    for (let i = 0; i < n; i++) {
      const [a, b] = L(i), [c, d] = L(i + 1), s = .55 + .45 * Math.max(0, (b + d) / 2), ri = r - .06;
      Motor.quad(v, [a * r, 0, b * r], [c * r, 0, d * r], [c * r, h, d * r], [a * r, h, b * r], .5, .9, .6, .8, s);
      Motor.quad(v, [a * r, h, b * r], [c * r, h, d * r], [c * ri, h, d * ri], [a * ri, h, b * ri], .5, .9, .6, .8, 1.35);
      Motor.quad(v, [a * ri, h, b * ri], [c * ri, h, d * ri], [0, h, 0], [0, h, 0], .2, .2, .3, .3, 1);
    }
    return { m: Motor.malla(v), tx: Motor.textura(t) };
  }

  /* ---------- insignias de vida, daño y armadura ---------- */
  const DIG = ['###|#.#|#.#|#.#|###', '.#.|##.|.#.|.#.|###', '###|..#|###|#..|###', '###|..#|.##|..#|###', '#.#|#.#|###|..#|..#', '###|#..|###|..#|###', '###|#..|###|#.#|###', '###|..#|.#.|.#.|.#.', '###|#.#|###|#.#|###', '###|#.#|###|..#|###'];
  let iconos;
  // Forma y color por dato: rombo ámbar = daño, corazón rojo = vida, escudo azul = armadura (los colores de la carta)
  const RECORTE = { dano: [3, 2, 1, 0, 0, 0, 1, 2, 3], vida: [1, 0, 0, 0, 0, 1, 2, 3, 4], arm: [0, 0, 0, 0, 0, 0, 1, 2, 4] };
  function insignia(tipo, n) {
    if (tipo === 'espera') {   // el reloj del propio juego y los turnos que faltan
      const s = String(n), w = s.length * 4 + 13, h = 11, c = lienzo(w, h, g => {
        g.fillStyle = '#160e14'; g.fillRect(1, 0, w - 2, h); g.fillRect(0, 1, w, h - 2); g.fillStyle = '#e8e2d0'; g.fillRect(1, 1, w - 2, h - 2); g.fillStyle = '#4a4238'; g.fillRect(2, 2, w - 3, h - 3); g.drawImage(buffs, 49, 0, 7, 7, 2, 2, 7, 7);
        for (const [d, col] of [[1, '#160e14'], [0, '#fff']]) { g.fillStyle = col; [...s].forEach((q, k) => DIG[+q].split('|').forEach((l, y) => [...l].forEach((p, x) => p === '#' && g.fillRect(10 + k * 4 + x + d, 3 + y + d, 1, 1)))); }
      });
      return { tx: Motor.textura(c), w, h };
    }
    if (tipo === 'dano') {   // la misma espadita de la carta, sobre su mismo marrón
      const s = String(n), w = s.length * 4 + 12, h = 11, c = lienzo(w, h, g => {
        g.fillStyle = '#160e14'; g.fillRect(1, 0, w - 2, h); g.fillRect(0, 1, w, h - 2); g.fillStyle = '#d08a4a'; g.fillRect(1, 1, w - 2, h - 2); g.fillStyle = '#7a3f1c'; g.fillRect(2, 2, w - 3, h - 3);
        g.drawImage(iconos, 2, 30, 6, 6, 2, 2, 7, 7);
        for (const [d, col] of [[1, '#160e14'], [0, '#fff']]) { g.fillStyle = col; [...s].forEach((q, k) => DIG[+q].split('|').forEach((l, y) => [...l].forEach((p, x) => p === '#' && g.fillRect(9 + k * 4 + x + d, 3 + y + d, 1, 1)))); }
      });
      return { tx: Motor.textura(c), w, h };
    }
    const s = String(n), w = s.length * 4 + 7, h = 11, B = { dano: ['#c47a14', '#ffc65a'], arm: ['#4a64a8', '#a9c0ff'], vida: ['#c21f36', '#ff7a86'] }[tipo];
    const c = lienzo(w, h, g => {
      for (const [d, col] of [[0, '#160e14'], [1, B[1]], [2, B[0]]]) { g.fillStyle = col; for (let y = 0; y < h - d; y++) { const q = Math.max(0, Math.min(8, y - 1)), r = Math.max(d, RECORTE[tipo][q] + d - (d ? 0 : 1)); if (y < d || (d === 2 && y < 2) || (d === 2 && y > h - 3)) continue; if (w - 2 * r > 0) g.fillRect(r, y, w - 2 * r, 1); } }
      if (tipo === 'vida') { g.clearRect((w >> 1), 0, 1, 1); g.fillStyle = '#160e14'; g.fillRect(w >> 1, 1, 1, 1); }
      for (const [d, col] of [[1, '#160e14'], [0, '#fff']]) { g.fillStyle = col; [...s].forEach((q, k) => DIG[+q].split('|').forEach((l, y) => [...l].forEach((p, x) => p === '#' && g.fillRect(4 + k * 4 + x + d, 3 + y + d, 1, 1)))); }
    });
    return { tx: Motor.textura(c), w, h };
  }
  const cacheIns = new Map(); const ins = (t, n) => { const k = t + n; if (!cacheIns.has(k)) cacheIns.set(k, insignia(t, n)); return cacheIns.get(k); };

  /* ================= figura ================= */
  class Figura {
    constructor(o) {
      Object.assign(this, { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, giro: 0, incl: 0, sx: 1, sy: 1, dir: 1, dis: 0, brillo: 0, bc: [1, 1, 1], an: 'reposo', t0: Reloj.t - Math.random() * 3, cansada: false, peana: true, fin: null, nums: true }, o);
      this.anim = this.ficha.a;
    }
    poner(n, luego = 'reposo') { this.an = this.anim[n] ? n : n === 'disparar' ? 'atacar' : 'reposo'; this.t0 = Reloj.t; this.luego = luego; return this.dura(this.an); }
    dura(n) { const a = this.anim[n]; return a ? a.c.length / a.fps * 1000 : 300; }
    cuadro(t) {
      const nada = this.anim.nado && (this.an === 'reposo' || this.an === 'caminar') && Sala.suelo.some(o => o.tipo === 'agua' && o.f === this.f && o.c === this.c);   // en el agua se ve nadando; fuera, echada
      const a = (nada && this.anim.nado) || (this.oculta && this.an === 'reposo' && this.anim.escondido) || this.anim[this.an]; this.baja = a.baja || 0; let k = Math.floor((t - this.t0) * a.fps);
      if (a.bucle) k %= a.c.length; else if (k >= a.c.length) { if (this.luego && this.an !== 'morir') { this.an = this.luego; this.t0 = t; return this.cuadro(t); } k = a.c.length - 1; }
      return a.c[Math.max(0, k)];
    }
    get centro() { return [this.x + this.dx, this.y + this.dy + ALTO + .12 + this.ficha.h * PX * .5 * ESC * (this.esc || 1), this.z + this.dz - .02]; }
  }
  const ESC = .86, INCL = 25 * Math.PI / 180, ESTIRA = 1 / Math.cos(PITCH - INCL);
  const VUELAN = { murcielago: 1, 'enjambre-de-moscas': 1, 'cristal-viviente': 1, espectro: 1, 'espectro-infernal': 1, 'halcon-familiar': 1, abeja: 1, 'ojo-demoniaco': 1, 'elemental-de-hielo': 1, 'cria-de-elemental': 1, 'elemental-de-fuego': 1, 'elemental-de-rayos': 1, 'fantasma-triste': 1, 'invocador-demoniaco': 1 };
  async function crearFigura({ id, heroe,  f, c, bando, vida, dano, arm, mas }) {
    const jefe = mas && mas.jefe, ficha = jefe ? ANIMACIONES['@' + jefe] : heroe ? Object.assign({ hoja: 'heroe' }, ANIMACIONES['@heroe']) : ANIMACIONES[id];
    const h = await Motor.hojaYa(RUTA.a + (heroe && !jefe ? 'heroes/' + heroe + '.png' : 'sprites/' + ficha.hoja));
    const fila = heroe && !jefe ? 3 : 0;  // la fila 3 de la hoja del héroe es su armadura de nivel 3
    const fig = new Figura({ id: id || heroe, ficha, h, fila, f, c, x: X(c), z: Z(f), bando, vida, dano, arm, vuela: VUELAN[id] ? .16 : 0, dir: bando === 'yo' ? 1 : -1, heroe, ...mas });
    figuras.add(fig); return fig;
  }
  const quitar = f => figuras.delete(f);

  /* ---------- reliquias: las otras cuatro casillas del cuerpo del héroe ---------- */
  // libro, reloj de arena, talismán y corona, de los objetos del propio juego. Flotan y un hilo de luz las une al héroe
  let reliquias = [], hojaR = null; const LUZ_R = { yo: ['#7fc0ff', '#ffffff', '#4a8dff'], rival: ['#ff8a6a', '#ffffff', '#ff4a3a'] }, txHilo = {};
  async function ponReliquias() {
    hojaR = await Motor.hoja(RUTA.a + 'sprites/objetos/items.png'); reliquias = []; for (const b of ['yo', 'rival']) { txHilo[b] = Motor.textura(lienzo(4, 4, g => { g.fillStyle = LUZ_R[b][0]; g.fillRect(0, 0, 4, 4); g.fillStyle = '#ffffff'; g.fillRect(1, 1, 2, 2); }));
      [[0, 246], [1, 244], [3, 243], [4, 60]].forEach(([c, k]) => reliquias.push({ c, k, bando: b, x: X(c), z: Z(b === 'yo' ? 6 : 0), dx: 0, dy: 0, brillo: 0, s: 1, ficha: { h: 16 }, get centro() { return [this.x + this.dx, ALTO + .5 + this.dy, this.z]; } })); }
  }
  // criaturas del refugio en lugar de las reliquias de cada uno, con su nombre debajo: solo cambia el dibujo
  let mias = {}, vezR = 0; async function misReliquias(de = {}) {
    const v = ++vezR, n = {}; for (const b in mias) mias[b].forEach(m => m && m.e.remove()); mias = {};
    for (const b of ['yo', 'rival']) n[b] = await Promise.all((de[b] || []).map(async m => m && { h: await Tintes.hoja(m.id, m.v, RUTA.a), f: ANIMACIONES[m.id], vuela: VUELAN[m.id] ? .08 : 0, n: m.n })); if (v !== vezR) return;
    for (const b in n) n[b].forEach(m => { if (!m) return; m.e = document.createElement('b'); m.e.className = 'mascota ' + b; m.e.textContent = m.n; m.e.hidden = true; capa.append(m.e); }); mias = n;
  }
  function rotulo(r, m, h) { m.e.hidden = !h || h.vida <= 0 || !m.n; if (m.e.hidden) return; const q = Motor.aPantalla(r.x, ALTO, r.z + .4), t = `translate(${Math.round(q.x)}px,${Math.round(q.y)}px) translate(-50%,-50%)`; if (t !== m.t) m.e.style.transform = m.t = t; }
  const duenioR = r => { for (const f of figuras) if (f.heroe && !f.jefe && f.bando === r.bando && !f.muerta && f.dis < .3 && f.dy < 1) return f; };
  // parte del cuerpo que recibe el golpe: el héroe o una reliquia
  const lado_ = (b, c) => ({ c, x: X(c), z: b.z, centro: [X(c), ALTO + .7, b.z + .35], bulto: true });
  const parte = b => b.jefe && b.tocado != null && b.tocado !== b.c ? lado_(b, b.tocado) : b.heroe && b.tocado != null && b.tocado !== b.c && reliquias.find(r => r.bando === b.bando && r.c === b.tocado) || b;
  // el golpe a una reliquia viaja por el hilo hasta el héroe
  async function duele(r, b, dir) { if (r.bulto && b.troncos) return astilla(r); if (r.bulto) return Motor.estallido(r.centro, CIENO, 26, 10, 40); Motor.estallido(r.centro, LUZ_R[r.bando], 26, 10, 40); suena('armadura', b); Reloj.anim(420, k => { r.dx = dir * .16 * Math.sin(k * 12) * (1 - k); r.brillo = 1 - k; r.s = 1 + .3 * Math.sin(k * Math.PI); }).then(() => { r.dx = r.brillo = 0; r.s = 1; }); await Motor.disparo(r.centro, b.centro, LUZ_R[r.bando]); }
  // los troncos entre los que salta Tengu: uno en cada columna donde no está él. Al golpearlos se tambalean y sueltan astillas
  const MADERA = ['#a8703a', '#6b4220', '#e0b070'], golpes_ = {}; let hojaT = null;
  function astilla(r) { golpes_[r.c] = Reloj.t; Motor.estallido(r.centro, MADERA, 30, 10, 40); }
  function pintaTroncos(t) {
    for (const f of figuras) if (f.troncos && !f.muerta && f.vida > 0) { if (!hojaT) { hojaT = 1; Motor.hoja(RUTA.a + 'sprites/objetos/ninja_log.png').then(h => { hojaT = h; }); } if (hojaT === 1) return; const hoy = Math.round((f.x - X(0)) / (X(1) - X(0)));
      for (let c = 0; c < 5; c++) { if (c === hoy) continue; const k = Math.max(0, 1 - (t - (golpes_[c] || -9)) / .5), g = Math.sin(t * 34) * .22 * k; Motor.pinta(peanas.rival.m, peanas.rival.tx, M4.modelo(X(c), ALTO, f.z, 0, 0, .8, 1, .8)); Motor.pinta(Motor.extruir(hojaT, k > .3 ? 11 : 0, 0, 11, 12), hojaT.tx, M4.modelo(X(c), ALTO + .12, f.z + .1, c % 2 ? .2 : -.16, -INCL, ESC * 1.3, ESC * 1.3 * ESTIRA, ESC, g), { brillo: k > .01 ? [1, .9, .7, k * .8] : undefined }); } }
  }
  function pintaReliquias(t) {
    reliquias.forEach(r => { const h = duenioR(r), m = (mias[r.bando] || [])[[0, 1, 3, 4].indexOf(r.c)]; if (m) rotulo(r, m, h); if (!h) return; r.dy = Math.sin(t * 2 + r.c * 1.7) * .05; Motor.pinta(peanas[r.bando].m, peanas[r.bando].tx, M4.modelo(r.x, ALTO, r.z, 0, 0, .8, 1, .8), h.vida <= 0 ? { dis: .5 } : undefined);
      if (m) { const a = m.f.a.reposo, k = a.c[Math.floor((t + r.c) * a.fps) % a.c.length], por = Math.floor(m.h.w / m.f.w); return Motor.pinta(Motor.extruir(m.h, k % por * m.f.w, Math.floor(k / por) * m.f.h, m.f.w, m.f.h), m.h.tx, M4.modelo(r.x + r.dx, ALTO + .12 + m.vuela + (m.vuela ? r.dy : 0), r.z + .1, r.c < 2 ? .15 : -.15, -INCL, ESC * .85 * r.s * (r.c < 2 ? 1 : -1), ESC * .85 * r.s * ESTIRA, ESC, 0), { brillo: r.brillo > .01 ? [1, 1, 1, r.brillo] : undefined }); }
      Motor.pinta(Motor.extruir(hojaR, r.k % 16 * 16, Math.floor(r.k / 16) * 16, 16, 16), hojaR.tx, M4.modelo(r.x + r.dx, ALTO + .2 + r.dy, r.z + .1, Math.sin(t * .9 + r.c) * .35, -INCL, ESC * .92 * r.s, ESC * .92 * r.s * ESTIRA, ESC, 0), { brillo: r.brillo > .01 ? [1, 1, 1, r.brillo] : undefined }); });
  }
  function pintaHilos(t) { reliquias.forEach(r => { const h = duenioR(r); if (!h) return; const a = r.centro, b = h.centro, n = Math.round(Math.abs(b[0] - a[0]) * 6); for (let i = 0; i < n; i++) { const k = ((i + t * 1.6) % n) / n; Motor.pinta(unidadQ, txHilo[r.bando], M4.modelo(a[0] + (b[0] - a[0]) * k, ALTO + .34 + .07 * Math.sin(k * 9 + t * 3), a[2] - .12, 0, -PITCH, .055, .055, 1), { alfa: .3 + .5 * Math.sin(k * Math.PI) + r.brillo * .19 }); } }); }

  // hoguera del campamento (menú): brasas en el suelo, llamas del juego y la sala a oscuras. Sin argumentos vuelve la luz normal
  let hog = null; function hoguera(o) {
    if (!o) hog = null; if (!mitad.length) return; const amb = ambM; if (!o) { hog = null; Motor.ambiente(amb); Motor.luces(luces); return; }
    hog = { o, x: X(o.c), y: .75, z: Z(o.f), f: 1.5, c: o.color || [1, .56, .2] }; Motor.ambiente(amb.map((q, i) => q * (o.tenue || .52) * (o.tono ? o.tono[i] : 1)));   // con color es la luz quieta de Ranked, sin llamas
    Motor.luces([hog, ...luces]);
  }
  function llamas(dt, t) {
    hog.f = 1.45 + .16 * Math.sin(t * 9) + .1 * Math.sin(t * 23); const { x, z } = hog, P = Motor.particula, al = Motor.al;
    for (let i = Math.floor(dt * 190 + Math.random()); i > 0; i--) { const d = al(-.24, .24); P({ x: x + d, y: ALTO + .04, z: z + al(-.12, .16), vx: -d * .9, vy: al(.7, 1.5) * (1 - Math.abs(d) * 2), c: Motor.uno(['#ee7722', '#ffb030', '#ffdf6a', '#ff3b1a']), vida: al(.4, .85), lado: al(2, 5), alfa: .85, modo: 1 }); }
    if (Math.random() < dt * 5) P({ x: x + al(-.2, .2), y: ALTO + .6, z, vx: al(-.25, .25), vy: al(.7, 1.3), c: Motor.uno(['#ffdf6a', '#ff9a30']), vida: al(.9, 1.7), lado: 1.4, alfa: .9 });
  }

  /* ---------- escena para el motor ---------- */
  const velados = []; function solido(dt, t) {
    if (!mitad.length) return;
    luces.forEach((l, i) => l.f = (i < 2 ? .9 : .55) * (1 + .1 * Math.sin(t * 9 + i * 2) + .06 * Math.sin(t * 23 + i)));
    const ligero = Motor.calidad === 'baja', ta = ligero ? 0 : t; for (const m of mitad) { Motor.pinta(m.lados, m.tx); if (m.aguaL) Motor.pinta(m.aguaL, m.ta, undefined, { dv: -ta * .04 }); Motor.pinta(m.losa, m.tx); Motor.pinta(m.agua, m.ta, undefined, { dv: -ta * .07 }); }
    adornos.forEach(a => {
      if (a.lejos && (Sala.sinLados || ligero)) return; const y = a.lejos ? HONDO : a.viento ? .02 : ALTO + .06;
      Motor.pinta(a.m, a.tx, M4.modelo(a.x, y, a.z + .28, a.viento ? 0 : .12 * -Math.sign(a.x), -.3, .84, .92, .84, a.viento ? Math.sin(t * 1.3 + a.f) * .05 : 0), a.os ? { brillo: [.05, .04, .08, a.os] } : undefined);
    });
    if (!Sala.sinPilas) pilas.forEach(p => { const n = p.n; if (n > 0) Motor.pinta(pilaM(Math.min(40, n)), p.cara || p.dorso || cartaDorso, M4.modelo(p.x, ALTO + .06, p.z, p.g, 0, 1, 1, 1)); });
    pintaTroncos(t); pintaReliquias(t); if (Sala.extra) Sala.extra(dt, t); velados.length = 0;
    figuras.forEach(f => {
      f.vr = f.vuela ? f.vuela + Math.sin(t * 3 + f.x * 2) * .035 : 0;
      if (f.peana) Motor.pinta(peanas[f.bando].m, peanas[f.bando].tx, M4.modelo(f.x, f.y + ALTO, f.z, 0, 0, 1, 1, 1), { dis: f.disP || 0, brillo: f.cansada ? [.1, .1, .13, .45] : f.activa ? [.8, .92, 1, .06 + .26 * (.5 + .5 * Math.sin(t * 3 + f.x))] : undefined });
      const col = f.ficha.w, por = Math.floor(f.h.w / col), asp = Sala.aspecto && Sala.aspecto.cuerpo(f, t), k = f.cuadro(asp && asp.fijo && f.an === 'reposo' ? f.t0 : t), ax = asp ? asp.x : 0, as = asp ? asp.s : 1, sx = (k % por) * col, sy = (Math.floor(k / por) + f.fila) * f.ficha.h;
      const m = Motor.extruir(f.h, sx, sy, f.ficha.w, f.ficha.h);
      const q = [m, f.h.tx, M4.modelo(f.x + f.dx + ax, f.y + f.dy + f.vr + ALTO + (f.peana ? .1 : 0) - (f.baja || 0) * PX * ESC, f.z + f.dz + .1, f.giro + f.dir * (f.esc ? .06 : .2), -INCL + f.incl, ESC * f.sx * f.dir * (f.esc || 1) * as, ESC * f.sy * ESTIRA * (f.esc || 1) * as, ESC * (f.esc ? 2 : 1), asp ? asp.incl : 0),
        { dis: f.dis, brillo: f.brillo > .01 ? [...f.bc, f.brillo] : asp ? asp.c : f.tinte ? f.tinte : f.cansada ? [.1, .1, .13, .24] : undefined }];
      if (asp && asp.alfa) { q[3].vidrio = asp.alfa; velados.push(q); } else Motor.pinta(...q);   // los invisibles van después, transparentes
    });
    if (!Sala.sinLados && Motor.calidad !== 'baja') fuegos.forEach(l => { if ((l.b === 'prison' || l.b === 'halls') && l.z > -5 && Math.random() < dt * 9) Motor.particula({ x: l.x + Motor.al(-.08, .08), y: l.y - .2, z: l.z, vx: Motor.al(-.05, .05), vy: Motor.al(.3, .6), c: Motor.uno(['#ee7722', '#ffb030', '#ffdf6a']), vida: Motor.al(.35, .7), lado: Motor.al(3, 5), alfa: .8, modo: 1 }); });
    pintaPasto(dt, t); chispasSuelo(dt); if (Sala.aspecto) figuras.forEach(f => Sala.aspecto.chispas(f, dt, t)); if (hog) hog.o.color ? hog.f = 1.5 + .12 * Math.sin(t * 2.2) : llamas(dt, t); if (ligero) return; aire(dt);
    // llamas de los nichos (solo prisión e infierno) y goteo en alcantarillas
    teas.forEach((l, i) => {
      if ((arriba === 'prison' || arriba === 'halls') && Math.random() < dt * 26) Motor.particula({ x: l.x + Motor.al(-.08, .08), y: l.y - .22, z: l.z + .06, vx: Motor.al(-.05, .05), vy: Motor.al(.3, .7), c: Motor.uno(['#ee7722', '#ffb030', '#ffdf6a']), vida: Motor.al(.35, .7), lado: Motor.al(3, 5), alfa: .8, modo: 1 });
      if ((arriba === 'sewers' || arriba === 'inundada') && Math.random() < dt * (arriba === 'sewers' ? 22 : 60)) Motor.particula({ x: l.x + Motor.al(-.12, .12), y: l.y - .2, z: l.z + .08, vy: -.2, g: -4, c: Motor.uno(['#9fc6c9', '#6f9aa0', '#d8ecec']), vida: .6, lado: Motor.al(2, 3.5), alfa: .7 });
    });
  }
  const pilasM = {}; let marcoCarta = null;
  function pilaM(n) {
    if (pilasM[n]) return pilasM[n];
    const v = [], w = .3, l = .43, h = Math.max(.03, n * .0115), pasos = Math.max(1, Math.round(n / 3));
    Motor.quad(v, [-w, h, l], [w, h, l], [w, h, -l], [-w, h, -l], 0, .9, 1, 0, 1.05);
    for (let i = 0; i < pasos; i++) { const a = h * i / pasos, b = h * (i + 1) / pasos, s = i % 2 ? .95 : .62, d = i % 2 ? .008 : 0, W = w + d, L = l + d; Motor.quad(v, [-W, a, L], [W, a, L], [W, b, L], [-W, b, L], .1, .97, .9, .95, s); Motor.quad(v, [W, a, L], [W, a, -L], [W, b, -L], [W, b, L], .1, .97, .9, .95, s * .75); Motor.quad(v, [-W, a, -L], [-W, a, L], [-W, b, L], [-W, b, -L], .1, .97, .9, .95, s * .75); }
    return pilasM[n] = Motor.malla(v);
  }
  // Enseña una carta boca arriba en lo alto de una pila (la basura). El lienzo trae la carta y, debajo, una franja para el canto
  const ponerDorso = (i, lz) => { pilas[i].dorso = lz ? Motor.textura(lz) : null; };   // el dorso que lleva cada jugador
  function ponerCara(i, lz) { pilas[i].cara = lz ? Motor.textura(lz, false, true) : null; }
  function encima(dt, t) {
    pintaAgua(dt, t);
    marcas.forEach((tipo, k) => { const [f, c] = k.split(',').map(Number), s = .93 + .025 * Math.sin(t * 5); Motor.pinta(sombraM, texM[tipo], M4.modelo(X(c), ALTO + .012, Z(f), 0, 0, s, 1, s), { alfa: .8 + .19 * Math.sin(t * 5) }); });
    // lo que el jefe avisó para su próximo turno
    Sala.avisos.forEach((que, k) => { const [f, c] = k.split(',').map(Number), q = .5 + .5 * Math.sin(t * 4 - f * .7), s = .9 + .06 * q; Motor.pinta(sombraM, texM[que], M4.modelo(X(c), ALTO + .011, Z(f), 0, 0, s, 1, s), { alfa: .55 + .4 * q }); });
    // halo del color del bando: esta criatura aún puede actuar
    figuras.forEach(f => { if (f.listas && f.dis < .2) f.listas.forEach(c => { if (c === 2) return; const k = .5 + .5 * Math.sin(t * 3 + c), s = .98 + .05 * k; Motor.pinta(sombraM, halos[f.bando], M4.modelo(X(c), ALTO + .014, f.z, 0, 0, s, 1, s), { alfa: .45 + .45 * k }); }); });
    figuras.forEach(f => { if (!f.activa || f.dis > .2) return; const k = .5 + .5 * Math.sin(t * 3 + f.x), s = .98 + .05 * k; Motor.pinta(sombraM, halos[f.bando], M4.modelo(f.x, ALTO + .014, f.z, 0, 0, s, 1, s), { alfa: .5 + .45 * k }); });
    figuras.forEach(f => {
      if (f.dis > .6) return; const a = Math.max(0, 1 - (f.dy + (f.vr || 0)) * .8) * (1 - f.dis);
      if (f.peana && !f.disP) Motor.pinta(sombraM, blanda, M4.modelo(f.x + .05, ALTO + .008, f.z + .06, 0, 0, 1.05, 1, 1.0), { alfa: .7 });
      Motor.pinta(sombraM, blanda, M4.modelo(f.x + f.dx, ALTO + .108 + f.y, f.z + f.dz + .06, 0, 0, f.ficha.w * PX * ESC * 1.1 * (f.esc || 1), 1, f.esc ? 1 : .3), { alfa: a * .95 });
    });
    velados.forEach(q => Motor.pinta(...q)); pintaHilos(t); cosasSuelo(t); if (Sala.aspecto) figuras.forEach(f => Sala.aspecto.encima(f, t)); rayos.forEach(r => r(t));
    if (flecha) { const { a, b, tx } = flecha, n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 3.2)), P = k => [a[0] + (b[0] - a[0]) * k, ALTO + .25 + Math.sin(k * Math.PI) * .75, a[1] + (b[1] - a[1]) * k];
      for (let i = 0; i < n; i++) { const k = ((i + t * 2.2) % n) / n, p = P(k), q = P(Math.min(1, k + .03)), u = Motor.arriba, an = Math.atan2((q[1] - p[1]) * u[1] + (q[2] - p[2]) * u[2], q[0] - p[0]); Motor.pinta(unidadQ, tx, M4.modelo(p[0], p[1], p[2], 0, -PITCH, .26, .26, 1, an), { alfa: Math.min(.99, Math.sin(k * Math.PI) * 3) }); } }
  }
  // Las insignias se dibujan al final y sin profundidad: nunca las tapa nada
  function letreros(dt, t) {
    figuras.forEach(f => {
      if (!f.nums || f.dis > .3) return; const y = ALTO + .06 + f.y, z = f.z + .44, e = 1 / 32 * (Sala.escalaNum || .8), P = -PITCH;
      const pon = (tipo, n, x, yy, lado) => { const i = ins(tipo, n), w = i.w * e, k = 1 + (f['pulso' + tipo] || 0) * .6; Motor.pinta(unidadQ, i.tx, M4.modelo(f.x + x - lado * w / 2, yy, z, 0, P, w * k, i.h * e * k, 1), { alfa: .99 }); };
      if (f.cofre && buffs) pon('espera', f.cofre, 0, y + (f.tapada ? 0 : .38), 0); if (f.tapada) return;   // los turnos que faltan los ven los dos; lo demás delataría al mimic
      if (f.dano) pon('dano', f.dano, -.52, y, -1);
      if (!f.heroe) pon('vida', Math.max(0, f.vida), .52, y, 1); if (f.arm > 0) pon('arm', f.arm, .52, f.heroe ? y : y + .38, 1);
      // estados: iconos del propio juego, en columna a la izquierda
      let n = 0; for (const k in f.ef) if (f.ef[k] && ESTADO[k] && n < 4) { const tx = txEstado(ESTADO[k].i); if (tx) Motor.pinta(unidadQ, tx, M4.modelo(f.x - .4, y + .36 + n * .3, z, 0, P, 9 * e, 9 * e, 1), { alfa: .99 }); n++; }
    });
  }

  const txE = {}; function txEstado(i) { if (!buffs) return null; return txE[i] = txE[i] || Motor.textura(lienzo(9, 9, g => { g.fillStyle = '#160e14'; g.fillRect(0, 0, 9, 9); g.drawImage(buffs, i % 18 * 7, Math.floor(i / 18) * 7, 7, 7, 1, 1, 7, 7); })); }
  let buffs = null;
  /* ---------- cosas en el suelo: trampas a la vista, plantas, bombas, telarañas, tumbas; el fuego y el humo son partículas ---------- */
  const txS = {}; async function dibujar(o) { const s = o.sprite, k = s.archivo + s.cuadro; if (!txS[k]) { const h = await Motor.hoja(RUTA.a + 'sprites/' + s.archivo), por = Math.floor(h.w / s.cw); txS[k] = Motor.textura(lienzo(16, 16, g => g.drawImage(h.img, s.cuadro % por * s.cw, Math.floor(s.cuadro / por) * s.ch, s.cw, s.ch, (16 - s.cw) / 2, 16 - s.ch, s.cw, s.ch))); } o.tx = txS[k]; }
  let txBaba; const baba = () => txBaba = txBaba || Motor.textura(lienzo(16, 16, g => { for (const [c, l] of [['#000000', [[3, 4, 10, 9], [2, 6, 12, 5], [5, 3, 5, 11]]], ['#060608', [[4, 5, 8, 7], [3, 7, 10, 3], [6, 4, 3, 9]]], ['#3a3a44', [[5, 6, 3, 1], [5, 7, 1, 1], [10, 9, 1, 1], [12, 13, 1, 1], [2, 12, 1, 1]]]]) { g.fillStyle = c; l.forEach(r => g.fillRect(...r)); } }));
  let txTela; const tela = () => txTela = txTela || Motor.textura(lienzo(16, 16, g => { g.strokeStyle = '#e8e8f0'; g.globalAlpha = .85; g.lineWidth = 1; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(8, 8); g.lineTo(8 + Math.cos(a) * 8, 8 + Math.sin(a) * 8); g.stroke(); } for (const r of [3, 5.5, 7.5]) { g.beginPath(); for (let i = 0; i <= 8; i++) g.lineTo(8 + Math.cos(i * Math.PI / 4) * r, 8 + Math.sin(i * Math.PI / 4) * r); g.stroke(); } }));
  function cosasSuelo(t) {
    for (const o of Sala.suelo) {
      if (o.tipo === 'hierba') { if (o.tx) Motor.pinta(sombraM, o.tx, M4.modelo(X(o.c), ALTO + .009, Z(o.f), 0, 0, .98, 1, .98), { alfa: .9 }); continue; }
      if (o.tipo === 'trampa' ? !(P.modo === 'creativo' || o.visto && o.visto.yo && (P.modo !== 'ver' || o.visto.rival)) : false) continue; if (Streamer.esconde(o.tipo, o.bando)) continue; const x = X(o.c), z = Z(o.f);
      if (o.tipo === 'baba') { Motor.pinta(sombraM, baba(), M4.modelo(x, ALTO + .016, z, 0, 0, .92 + .04 * Math.sin(t * 2 + o.c), 1, .92), { alfa: .92 }); continue; }
      if (o.tipo === 'telarana') Motor.pinta(sombraM, tela(), M4.modelo(x, ALTO + .016, z, 0, 0, .95, 1, .95), { alfa: .9 }); else if (!o.tx) continue;
      else if (o.tipo === 'trampa') Motor.pinta(sombraM, o.tx, M4.modelo(x, ALTO + .016, z, 0, 0, .9, 1, .9), { alfa: .7 + .25 * Math.sin(t * 4) });
      else { const b = o.tipo === 'bomba' && !o.apagada ? 1 + .1 * Math.abs(Math.sin(t * 7)) : 1; Motor.pinta(sombraM, blanda, M4.modelo(x, ALTO + .01, z + .1, 0, 0, .7, 1, .3), { alfa: .8 }); Motor.pinta(unidadQ, o.tx, M4.modelo(x, ALTO + .36 * b, z, 0, -INCL - .25, .8 * b, .8 * b, 1, o.tipo === 'planta' ? Math.sin(t * 1.6 + o.c) * .06 : o.apagada ? .22 : 0), { alfa: .99, brillo: o.apagada ? [.6, .7, .8, .34] : undefined }); }
    }
  }
  function chispasSuelo(dt) {
    for (const o of Sala.suelo) {
      const x = X(o.c), z = Z(o.f);
      if (o.tipo === 'fuego') { if (Math.random() < dt * 34) Motor.particula({ x: x + Motor.al(-.4, .4), y: ALTO + .05, z: z + Motor.al(-.3, .4), vx: Motor.al(-.08, .08), vy: Motor.al(.5, 1.1), c: Motor.uno(['#ee7722', '#ffb030', '#ffdf6a', '#ff3b1a']), vida: Motor.al(.35, .7), lado: Motor.al(3, 6), alfa: .85, modo: 1 }); }
      else if (o.tipo === 'petardo') { if (Math.random() < dt * 30) Motor.particula({ x: x + Motor.al(.08, .2), y: ALTO + .62, z, vx: Motor.al(-.5, .5), vy: Motor.al(.3, 1), g: -3, c: Motor.uno(['#ffdf6a', '#ff9a30', '#ffffff']), vida: Motor.al(.2, .5), lado: Motor.al(1.5, 3), alfa: .95, modo: 1 }); }
      else if (o.tipo === 'nieve') { if (Math.random() < dt * 6) Motor.particula({ x: x + Motor.al(-.5, .5), y: ALTO + Motor.al(.5, 1), z: z + Motor.al(-.4, .4), vx: Motor.al(-.25, .25), vy: Motor.al(-.7, -.35), c: Motor.uno(['#ffffff', '#d8f8ff', '#8ee3ff']), vida: Motor.al(.6, 1), lado: Motor.al(2, 3.5), alfa: .8 }); }
      else if (o.tipo === 'humo') { if (Math.random() < dt * 14) Motor.particula({ x: x + Motor.al(-.5, .5), y: ALTO + Motor.al(.1, .6), z: z + Motor.al(-.4, .4), vx: Motor.al(-.15, .15), vy: Motor.al(.05, .2), c: Motor.uno(['#8a8a94', '#b8b8c2', '#5a5a64']), vida: Motor.al(.8, 1.4), lado: Motor.al(7, 12), alfa: .5 }); }
      else if (o.tipo === 'agua') { if (Math.random() < dt * .5) Motor.particula({ x: x + Motor.al(-.35, .35), y: ALTO + .03, z: z + Motor.al(-.3, .35), vy: .16, c: Motor.uno(['#d8f8ff', '#8ee3ff']), vida: .5, lado: 1.6, alfa: .7 }); const u = en(o.f, o.c); if (u && /^pirana/.test(u.id) && Math.random() < dt * 12) Motor.particula({ x: x + Motor.al(-.4, .4), y: ALTO + .06, z: z + .2, vx: Motor.al(-.3, .3), vy: Motor.al(.5, 1.1), g: -3.5, c: Motor.uno(['#8ee3ff', '#d8f8ff', '#ffffff']), vida: .45, lado: Motor.al(1.6, 3), alfa: .9 }); }
      else if (o.tipo === 'bomba' && o.apagada) { if (Math.random() < dt * 4) Motor.particula({ x: x + .12, y: ALTO + .66, z, vx: Motor.al(-.05, .05), vy: Motor.al(.15, .35), c: Motor.uno(['#9aa4b4', '#c8d0dc']), vida: .8, lado: Motor.al(3, 5), alfa: .4 }); }
      else if (o.tipo === 'bomba' && Math.random() < dt * 18) Motor.particula({ x: x + .16, y: ALTO + .72, z, vx: Motor.al(-.3, .3), vy: Motor.al(.2, .7), c: Motor.uno(['#ffdf6a', '#ffffff', '#ff7a1a']), vida: .25, lado: 3, alfa: 1 });
    }
  }

  /* ---------- agua en el tablero ----------
     Un solo lienzo de 80x80 (16 puntos por casilla) encima de la losa: así las casillas mojadas se juntan en un charco. Se repinta 12 veces por segundo y solo mientras haya agua.
     El dibujo sale del agua del propio juego (su hoja, dos veces y corriendo en sentidos distintos) pasada a azul; la orilla lleva espuma y, arriba, la sombra del borde de piedra */
  const AZULES = [[18, 50, 78], [23, 62, 94], [31, 79, 114], [47, 103, 138], [92, 152, 176]], charcos = new Map(); let charco = null;
  async function preparaAgua() { const h = await Motor.hoja(RUTA.a + 'mapa/water0.png'), n = h.w * h.h, L = new Float32Array(n); let a = 999, b = 0; for (let i = 0; i < n; i++) { L[i] = h.px[i * 4] + h.px[i * 4 + 1] + h.px[i * 4 + 2]; a = Math.min(a, L[i]); b = Math.max(b, L[i]); } for (let i = 0; i < n; i++) L[i] = (L[i] - a) / (b - a || 1); const c = lienzo(80, 80, () => {}), g = c.getContext('2d'); charco = { L, w: h.w, h: h.h, c, g, d: g.createImageData(80, 80), tx: Motor.textura(c), vez: -1, limpio: true }; }
  function pintaAgua(dt, t) {
    if (!charco) return; const hay = new Set(); for (const o of Sala.suelo) if (o.tipo === 'agua') { const k = o.f * 5 + o.c; hay.add(k); const q = charcos.get(k) || { n: 0 }; q.meta = .42 + .58 * Math.min(1, (o.turnos - 1) / 6); charcos.set(k, q); }
    charcos.forEach((q, k) => { const m = hay.has(k) ? q.meta : 0; q.n += (m - q.n) * Math.min(1, dt * (m > q.n ? 7 : 2.6)); if (!m && q.n < .03) charcos.delete(k); });
    if (!charcos.size) return; const lento = Motor.calidad === 'baja', vez = Math.floor(t * (lento ? 5 : 12)); if (vez !== charco.vez) { charco.vez = vez; repintaAgua(vez / (lento ? 5 : 12)); Motor.subir(charco.tx, charco.c); }
    Motor.pinta(sombraM, charco.tx, M4.modelo(0, ALTO + .0095, 0, 0, 0, 5, 1, 5), { alfa: .99 });
  }
  function repintaAgua(t) {
    const { L, w, h, d } = charco, D = d.data, n = (f, c) => c < 0 || c > 4 || f < 1 || f > 5 ? 0 : (charcos.get(f * 5 + c) || { n: 0 }).n, pies = [...figuras].filter(u => !u.heroe && !u.vuela && !u.disP && u.peana).map(u => [(u.x + 2.5) * 16, (u.z + 2.5) * 16]); D.fill(0);
    charcos.forEach((q, k) => {
      const f = Math.floor(k / 5), c = k % 5, a = n(f, c), N = n(f - 1, c) > .03, S = n(f + 1, c) > .03, O = n(f, c - 1) > .03, E = n(f, c + 1) > .03, esq = [[N && O && n(f - 1, c - 1) <= .03, 0, 0], [N && E && n(f - 1, c + 1) <= .03, 16, 0], [S && O && n(f + 1, c - 1) <= .03, 0, 16], [S && E && n(f + 1, c + 1) <= .03, 16, 16]].filter(e => e[0]), x0 = c * 16, y0 = (f - 1) * 16;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const gx = x0 + x, gy = y0 + y, ola = Math.sin(gx * .9 + gy * .6 + t * 1.7) * .45, px = x + .5, py = y + .5; let b = 9; const l = O ? 9 : px, r = E ? 9 : 16 - px, u = N ? 9 : py, v = S ? 9 : 16 - py, hx = Math.min(l, r), hy = Math.min(u, v), R = 5;
        b = hx < R && hy < R ? R - Math.hypot(R - hx, R - hy) : Math.min(hx, hy); for (const e of esq) b = Math.min(b, Math.hypot(px - e[1], py - e[2])); b += ola - .5 - (1 - a) * 1.6; if (b < 0) continue;
        const A = L[((gy + Math.floor(t * 3)) % h) * w + (gx + Math.floor(t * 1.5)) % w], B = L[((gy * 1 + 11 + 320 - Math.floor(t * 2) % h) % h) * w + (gx + 7 + 320 - Math.floor(t * 2.2) % w) % w]; let s = (A + B) * .5; s = s * 2.9 + .3; if (u < 4 && !N) s -= (4 - u) * .42;
        for (const p of pies) { const e = Math.hypot(gx + .5 - p[0], (gy + .5 - p[1]) * 1.15), z = (t * 5 + p[0]) % 7 + 6.5; if (e < 15 && Math.abs(e - z) < .6) s += 1.5 * (1 - (z - 6.5) / 7); }
        let T = 200 + 30 * a; const i = (gy * 80 + gx) * 4, brillo = az(gx * 3 + Math.floor(t * .9 + az(gy, gx) * 9), gy) > .9965; let C = AZULES[Math.max(0, Math.min(4, Math.floor(s)))]; if (brillo) C = [190, 222, 232]; if (b < 1.05) { C = [116, 168, 186]; T = 150; } else if (b < 2) C = AZULES[3];
        D[i] = C[0]; D[i + 1] = C[1]; D[i + 2] = C[2]; D[i + 3] = T * Math.min(1, .25 + a * .85);
      }
    }); charco.g.putImageData(d, 0, 0);
  }
  /* ---------- hierba alta: las matas de la alcantarilla del juego, en dos filas por casilla y con viento. Se ven por encima de las losas y de los pies de quien esté detrás ---------- */
  const pasto = new Map(); let matas = null;
  function pintaPasto(dt, t) {
    if (!matas) return; const hay = new Set(); for (const o of Sala.suelo) if (o.tipo === 'hierba') { const k = o.f * 5 + o.c; hay.add(k); if (!pasto.has(k)) pasto.set(k, { n: 0, v: 0, f: o.f, c: o.c }); }
    [...pasto].sort((a, b) => a[0] - b[0]).forEach(([k, q]) => {
      if (hay.has(k)) { q.v += (1 - q.n) * dt * 90; q.v *= Math.exp(-dt * 9); q.n += q.v * dt; } else { q.n -= dt * 6; if (q.n <= .05) { pasto.delete(k); return; } } const planta = Sala.suelo.some(s => s.tipo === 'planta' && s.f === q.f && s.c === q.c), n = Math.max(.02, q.n), tinte = { elegida: [1, 1, 1, .42], colocar: [.36, 1, .54, .16], atacar: [1, .23, .18, .34], mover: [1, .85, .3, .26], propia: [1, .6, .2, .3] }[marcas.get(q.f + ',' + q.c)];
      for (const [i, dx, dz, e] of planta ? [[0, 0, -.3, .9]] : Motor.calidad === 'baja' ? [[0, 0, -.06, 1]] : [[0, -.04, -.24, .96], [1, .05, .14, .84]]) { const m = matas[(k + i) % 2], s = (az(k, i) > .5 ? 1 : -1) * .94; Motor.pinta(m.m, m.tx, M4.modelo(X(q.c) + dx, ALTO - .02, Z(q.f) + dz + .2, 0, -.3, s, e * n * (.56 + .07 * az(i, k)), .9, Math.sin(t * 1.5 + q.c * .9 + q.f * .5 + i) * .07), { brillo: tinte || (i || planta ? undefined : [.02, .07, .05, .22]) }); }
    });
  }
  /* ---------- efectos de las cartas de agua y de la piedra que ve ---------- */
  let txOjo; const ojo = () => txOjo = txOjo || Motor.textura(lienzo(16, 16, g => { const D = ['................', '................', '.....kkkkkk.....', '...kkyyyyyykk...', '..kyywwwwwwyyk..', '.kywwwookkwwwyk.', 'kywwwokkkkowwwyk', 'kywwwokwkkowwwyk', '.kywwwokkowwwyk.', '..kyywwwwwwyyk..', '...kkyyyyyykk...', '.....kkkkkk.....']; const C = { k: '#1a1016', y: '#ff9a2e', w: '#fff1cf', o: '#d0581c' }; D.forEach((l, y) => [...l].forEach((p, x) => { if (C[p]) { g.fillStyle = C[p]; g.fillRect(x, y + 1, 1, 1); } })); }));
  // un arma del juego que vuela girando de un punto a otro, con su estela
  const txArma = {}; async function vuela(k, p, q, seg = 300, giro = 30) {
    const h = await Motor.hoja(RUTA.a + 'sprites/objetos/items.png'); txArma[k] = txArma[k] || Motor.textura(lienzo(16, 16, g => g.drawImage(h.img, k % 16 * 16, Math.floor(k / 16) * 16, 16, 16, 0, 0, 16, 16)));
    let x = p[0], y = p[1], z = p[2]; const ver = t => Motor.pinta(unidadQ, txArma[k], M4.modelo(x, y, z, 0, -INCL - .2, .62, .62, 1, t * giro), { alfa: .99 }); rayos.add(ver);
    await Reloj.anim(seg, e => { x = p[0] + (q[0] - p[0]) * e; y = p[1] + (q[1] - p[1]) * e + .16 * Math.sin(e * Math.PI); z = p[2] + (q[2] - p[2]) * e; Motor.particula({ x, y, z, vida: .2, c: Motor.uno(['#dfe8ff', '#9a7bff']), lado: 3, alfa: .5 }); }); rayos.delete(ver); Motor.estallido(q, ['#ffffff', '#c3c9dc', '#9a7bff'], 14);
  }
  async function efecto(que, cs) {
    if (que === 'estrellas') return void await Promise.all(cs.map(([f0, c0, f1, c1]) => vuela(149, [X(c0), ALTO + .7, Z(f0) + .3], [X(c1), ALTO + .5, Z(f1)], 130 + 70 * Math.abs(f1 - f0))));
    if (que === 'descarga') { cs.forEach(([f, c], i) => { if (i % 2 === 0) rayo([X(c) + Motor.al(-.2, .2), ALTO + 2.1, Z(f)], [X(c), ALTO + .05, Z(f)], 'electrico'); Motor.estallido([X(c), ALTO + .12, Z(f)], ['#ffffff', '#62d8ff', '#ffff88'], 12, 8, 30); }); return void await Reloj.espera(160); }
    const al = Motor.al, l = cs.map(([f, c]) => [X(c), Z(f)]);
    if (que === 'salpica') l.forEach(([x, z]) => { for (let i = 0; i < 26; i++) { const a = al(0, 6.28), v = al(.5, 1.5); Motor.particula({ x, y: ALTO + .08, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v * .6, vy: al(1.2, 2.8), g: -6, c: Motor.uno(['#8ee3ff', '#3f8fc4', '#d8f8ff']), vida: al(.4, .8), lado: al(2, 4), alfa: .9 }); } });
    if (que === 'ojo') { const t0 = Reloj.t, r = t => { const k = Math.min(1, (Reloj.t - t0) / .95); if (k >= 1) return; const a = Math.min(1, k * 7) * (k > .8 ? (1 - k) / .2 : 1), s = .8 + .08 * Math.sin(k * 9); l.forEach(([x, z]) => Motor.pinta(unidadQ, ojo(), M4.modelo(x, ALTO + .62 + .08 * Math.sin(k * 6), z, 0, -INCL - .2, s, s * a, 1), { alfa: .98 * Math.min(1, a * 2) })); }; rayos.add(r); setTimeout(() => rayos.delete(r), 2600); l.forEach(([x, z]) => Motor.estallido([x, ALTO + .5, z], ['#ff9a2e', '#ffd84a', '#ffffff'], 18)); }
    if (que === 'llueve') { Sonido.suena('llueve'); let u = 0; await Reloj.anim(l.length > 1 ? 800 : 560, k => { const ya = Reloj.t, dt = Math.min(.05, u ? ya - u : .016); u = ya; l.forEach(([x, z]) => {
      if (k < .75 && Math.random() < dt * 90) { const r = al(-.5, .5), h = .2 * Math.sqrt(1 - r * r * 3.6); Motor.particula({ x: x + r, y: ALTO + 1.25 + al(-.06, 1) * h, z: z + al(-.2, .2), vx: al(-.08, .08), c: Motor.uno(['#4b5670', '#5f6b87', '#7c89a4', '#39425a', '#98a5bf']), vida: al(.25, .5), lado: al(3.5, 6.5), alfa: .85 }); }
      for (let i = dt * 46; i > 0; i--) if (Math.random() < i) Motor.particula({ x: x + al(-.45, .45), y: ALTO + 1.25, z: z + al(-.4, .4), vy: -5.2, g: -3, c: Motor.uno(['#8ee3ff', '#b8e8ff', '#5fb2e6']), vida: .21, lado: al(1.6, 2.6), alfa: .9 });
      if (Math.random() < dt * 20) Motor.particula({ x: x + al(-.42, .42), y: ALTO + .04, z: z + al(-.4, .4), vx: al(-.4, .4), vy: al(.5, 1), g: -5, c: '#d8f8ff', vida: .22, lado: 2, alfa: .9 }); }); }); }
  }

  let flecha = null; const txFlecha = {};
  // Flecha en arco entre dos casillas: {f,c} de origen y destino, color del bando. Sin argumentos se quita.
  function senalar(de, a, color = '#ffd84a') {
    if (!de) return flecha = null;
    txFlecha[color] = txFlecha[color] || Motor.textura(lienzo(7, 7, g => { for (const [d, c] of [[1, '#120b14'], [0, color]]) { g.fillStyle = c; for (let y = 0; y < 7; y++) { const x = 3 - Math.abs(y - 3); g.fillRect(x + d, y, 3, 1); } } }));
    flecha = { a: [X(de.c), Z(de.f)], b: [X(a.c), Z(a.f)], tx: txFlecha[color] };
  }

  /* ---------- rayos (trozo de effects.png estirado; 0,7 s adelgazando) ---------- */
  const rayos = new Set(); let texE; const TROZO = { electrico: [16, 0], muerte: [16, 16], luz: [16, 23], vida: [16, 30] };
  async function rayo(a, b, tipo) {
    texE = texE || (await Motor.hoja(RUTA.a + 'ui/effects.png')).tx;
    const [sx, sy] = TROZO[tipo], v = []; Motor.quad(v, [0, -.5, 0], [1, -.5, 0], [1, .5, 0], [0, .5, 0], sx / texE.w, (sy + 8) / texE.h, (sx + 16) / texE.w, sy / texE.h); const m = Motor.malla(v);
    let vida = 1, pts, ultimo = -1; const u = Motor.arriba;
    const dib = t => {
      const paso = Math.floor(t * 20);
      if (paso !== ultimo) { ultimo = paso; pts = [a]; if (tipo === 'electrico') for (let i = 1; i < 4; i++) { const r = Motor.al(-5, 5) * PX, s = Motor.al(-5, 5) * PX; pts.push([a[0] + (b[0] - a[0]) * i / 4 + r, a[1] + (b[1] - a[1]) * i / 4 + s * u[1], a[2] + (b[2] - a[2]) * i / 4 + s * u[2]]); } pts.push(b); }
      for (let i = 0; i + 1 < pts.length; i++) {
        const p = pts[i], q = pts[i + 1], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d), n = [0, Math.sin(PITCH), Math.cos(PITCH)], g = 8 * PX * (.35 + .65 * vida);
        const w = [n[1] * d[2] - n[2] * d[1], n[2] * d[0], -n[1] * d[0]], lw = Math.hypot(...w) || 1;
        Motor.pinta(m, texE, new Float32Array([...d, 0, w[0] / lw * g, w[1] / lw * g, w[2] / lw * g, 0, ...n, 0, ...p, 1]), { alfa: Math.min(.99, vida * 1.3) });
      }
    };
    rayos.add(dib); await Reloj.anim(700, k => vida = 1 - k); rayos.delete(dib);
  }
  // Tajo: marca de herida del juego cruzando al objetivo
  let texH; async function tajo(p, dir) {
    texE = texE || (await Motor.hoja(RUTA.a + 'ui/effects.png')).tx;
    const v = []; Motor.quad(v, [-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0], 16 / texE.w, 16 / texE.h, 32 / texE.w, 8 / texE.h); const m = Motor.malla(v); let k = 0;
    const d = () => Motor.pinta(m, texE, M4.modelo(p[0], p[1], p[2] + .3, 0, -PITCH, 1.25 * Math.min(1, k * 4) * dir, .7 * (1 - k * .8), 1, -.5 * dir), { alfa: Math.min(.99, 2 - 2 * k) });
    rayos.add(d); await Reloj.anim(240, q => k = q); rayos.delete(d);
  }

  /* ---------- números flotantes (con icono y el motivo) ---------- */
  let capa;
  function numero(p, html, clase = '') {
    const e = document.createElement('div'); e.className = 'flota ' + clase; e.innerHTML = html; capa.append(e);
    const x0 = Motor.al(-.06, .06);
    Reloj.anim(1150, k => { const q = Motor.aPantalla(p[0] + x0, p[1] + .25, p[2]), s = k < .12 ? .5 + k / .12 * .8 : k < .22 ? 1.3 - (k - .12) * 3 : 1; e.style.transform = `translate(${q.x}px,${q.y - 46 * Curva.sale(k)}px) translate(-50%,-50%) scale(${s})`; e.style.opacity = k > .72 ? (1 - k) / .28 : 1; }).then(() => e.remove());
  }

  // Aviso de habilidad: cartel dorado sobre la figura (la sigue), destello y chispas. Espera lo justo para leerlo
  async function habilidad(a, txt) {
    const e = document.createElement('div'); e.className = 'hab'; e.textContent = txt; capa.append(e); suena('habilidad', a); a.bc = [1, .84, .3]; Motor.estallido(a.centro, ['#ffd84a', '#fff3b0', '#ff9d2a'], 20);
    const an = e.offsetWidth / 2 + 6, W = capa.clientWidth, pon = k => { const q = Motor.aPantalla(a.x + (a.dx || 0), ALTO + (a.esc ? 1.9 : 1.15), a.z), s = k < .08 ? .6 + k * 5 : 1, lado = a.troncos ? (q.x > W / 2 ? -1 : 1) * (an + 26) : 0; e.style.transform = `translate(${Math.max(an, Math.min(W - an, q.x + lado))}px,${Math.max(a.troncos ? (W < 600 ? 152 : 64) : 34, q.y)}px) translate(-50%,-100%) scale(${Math.min(1, s)})`; e.style.opacity = k > .88 ? (1 - k) / .12 : 1; a.brillo = k < .35 ? .75 * Math.abs(Math.sin(k * 18)) : 0; };
    pon(0); Reloj.anim(1500, pon).then(() => e.remove()); await Reloj.espera(700);
  }
  // Esquivar: paso al lado y vuelta, sin daño
  async function esquivar(b, dir) { suena('esquiva', b); b.esquiva = false; await Reloj.anim(360, k => { b.dx = (dir || 1) * .42 * Math.sin(k * Math.PI); b.incl = .12 * Math.sin(k * Math.PI); }); b.dx = b.incl = 0; return false; }

  /* ================= coreografías ================= */
  const mira = (a, x) => { if (Math.abs(x - a.x) > .1) a.dir = x > a.x ? 1 : -1; };
  const suena = (n, fig, extra) => Sala.sonido && Sala.sonido(n, fig, extra);
  // Caminar: velocidad constante de punta a punta del camino (sin pararse en cada casilla), saltito y polvo por paso
  async function caminar(a, camino) {
    const pts = [[a.x, a.z], ...camino.map(p => [X(p.c), Z(p.f)])], n = camino.length, sube = [{ f: a.f, c: a.c }, ...camino].map(q => a.vuela && [...figuras].some(x => x !== a && !x.muerta && !x.heroe && x.f === q.f && x.c === q.c) ? .62 : 0); let ult = 0;   // quien vuela se eleva al pasar sobre otro
    a.an = a.anim.caminar ? 'caminar' : 'reposo'; a.t0 = Reloj.t; a.nums = false;
    await Reloj.anim(420 * n, k => {
      const q = k * n, i = Math.min(n - 1, Math.floor(q)), r = q - i, [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      mira(a, x1); a.x = x0 + (x1 - x0) * r; a.z = z0 + (z1 - z0) * r;
      const paso = q * 2; if (a.vuela) a.dy = sube[i] + (sube[i + 1] - sube[i]) * (r * r * (3 - 2 * r)); else a.dy = Math.abs(Math.sin(paso * Math.PI)) * .055; a.incl = Math.sin(paso * Math.PI) * .03;
      if (Math.floor(paso) > ult) { ult = Math.floor(paso); if (!a.vuela) Motor.polvo([a.x - a.dir * .12, ALTO, a.z + .15]); suena('paso', a); }
    }, k => k < .12 ? k * k / .24 / .88 : k > .88 ? 1 - (1 - k) ** 2 / .24 / .88 : (k - .06) / .88);
    const p = camino[n - 1]; a.f = p.f; a.c = p.c; a.x = X(p.c); a.z = Z(p.f); a.dy = sube[n]; a.incl = 0; a.nums = true; a.an = 'reposo'; a.t0 = Reloj.t;
  }
  // Recibir golpe: destello, retroceso, sangre propia, armadura antes que vida. Devuelve si murió
  async function recibir(b, n, dir = 0, ign = 0) {
    const porArm = Math.min(Math.max(0, (b.arm || 0) - ign), n), porVida = n - porArm; b.arm -= porArm; b.vida -= porVida;
    const p = b.centro; if (porArm) { numero([p[0] - (porVida ? .3 : 0), p[1], p[2]], `<i class="arm"></i>-${porArm}`, 'arm'); suena('armadura', b); Motor.estallido(p, ['#cfdcff', '#8a94ad', '#ffffff'], 10); }
    if (porVida) { suena('dolor', b); numero([p[0] + (porArm ? .3 : 0), p[1], p[2]], `<i class="vida"></i>-${porVida}`, 'dano'); if (b.ficha.sangre) Motor.sangre(p, b.ficha.sangre, dir); else Motor.estallido(p, ['#ffffff', '#ffd0a0'], 10); }
    b.bc = [1, 1, 1]; const muere = b.vida <= 0;
    await Reloj.anim(300, k => { b.brillo = k < .35 ? .9 : Math.max(0, .9 - (k - .35) * 3); b.dx = dir * .17 * Math.sin(Math.min(1, k * 1.15) * Math.PI); b.sx = 1 + .14 * Math.sin(k * Math.PI) * (k < .5 ? 1 : .3); b.sy = 1 - .12 * Math.sin(k * Math.PI); b.pulsovida = porVida ? 1 - k : 0; b.pulsoarm = porArm ? 1 - k : 0; });
    b.brillo = b.dx = 0; b.sx = b.sy = 1; b.pulsovida = b.pulsoarm = 0; return muere;
  }
  async function morir(b) {
    const d = b.poner('morir', null); b.nums = false; suena('muerte', b);
    await Reloj.espera(Math.max(260, d)); await Reloj.espera(180);
    Motor.estallido([b.x, ALTO + .25, b.z], ['#e8e2d0', '#9a9482', '#6b6456'], 18);
    await Reloj.anim(480, k => { b.dis = k; b.disP = k; b.y = -.05 * k; }); quitar(b);
  }
  // Cuerpo a cuerpo: agacharse, impulso con estela, tajo, pausa de impacto y volver
  async function golpe(a, b, n, ign = 0) {
    const q0 = parte(b); if (a.jefe) { suena('impulso', a); a.poner('atacar', a.plan && a.plan.length ? 'hincha' : 'reposo'); await (a.troncos ? vuela(153, a.centro, b.centro, 170, 0) : Motor.disparo(lado_(a, b.c).centro, b.centro, CIENO)); if (b.esquiva) return esquivar(b, 1); suena('impacto', a); return recibir(b, n, 0, ign); } if (a.heroe && b.c !== a.c) { const r = reliquias.find(x => x.bando === a.bando && x.c === b.c); if (r) { Reloj.anim(300, k => { r.s = 1 + .35 * Math.sin(k * Math.PI); r.brillo = 1 - k; }).then(() => { r.s = 1; r.brillo = 0; }); suena('impulso', a); await Motor.disparo(r.centro, b.centro, LUZ_R[a.bando]); if (b.esquiva) return esquivar(b, 1); suena('impacto', a); return recibir(b, n, 0, ign); } }
    mira(a, q0.x); const dx = q0.x - a.x, dz = q0.z - a.z, d = Math.hypot(dx, dz), q = (d - .52) / d, dir = Math.sign(dx) || a.dir; a.nums = false;
    await Reloj.anim(170, k => { a.dx = -dx * .13 * k; a.dz = -dz * .13 * k; a.sy = 1 - .12 * k; a.sx = 1 + .08 * k; }, Curva.sale);
    const at = a.anim.atacar, dur = a.poner('atacar'), hasta = Math.min(190, dur * .55); suena('impulso', a);
    await Reloj.anim(hasta, k => {
      const e = -.13 + (q + .13) * k; a.dx = dx * e; a.dz = dz * e; a.sy = 1 + .06 * k; a.sx = 1 - .04 * k; a.dy = .1 * Math.sin(k * Math.PI);
      const c = a.centro; Motor.particula({ x: c[0], y: c[1] + Motor.al(-.2, .2), z: c[2], c: '#ffffff', vida: .16, lado: 4, alfa: .4 });
    }, Curva.entra);
    const falla = b.esquiva; if (!falla) { suena('golpe', a, n); tajo(q0.centro, dir); Motor.sacudir(.45 + Math.min(.6, n * .08)); Reloj.impacto(70); }
    const golpeado = falla ? esquivar(b, dir) : q0 === b ? recibir(b, n, Math.sign(dx), ign) : duele(q0, b, dir).then(() => recibir(b, n, 0, ign)); await Reloj.espera(90);
    await Reloj.anim(230, k => { a.dx = dx * q * (1 - k); a.dz = dz * q * (1 - k); a.dy = .05 * Math.sin(k * Math.PI); a.sx = a.sy = 1; }, Curva.suave);
    a.dx = a.dz = a.dy = 0; a.nums = true; return golpeado;
  }
  // A distancia: cada criatura con lo suyo (colores de la receta; rayos del propio juego)
  const DISPAROS = {
    dm100: ['rayo', 'electrico', 'lightning'], 'dm100-mejorado': ['rayo', 'electrico', 'lightning'], 'elemental-de-rayos': ['rayo', 'electrico', 'lightning'], 'gnoll-chaman': ['bola', ['#ff5a3a', '#c21f36', '#ffd0a0']], 'ojo-demoniaco': ['rayo', 'muerte', 'ray'], 'cristal-viviente': ['rayo', 'luz', 'ray'], nigromante: ['rayo', 'vida', 'chargeup'], 'nigromante-de-espectros': ['rayo', 'vida', 'chargeup'],
    'elemental-de-hielo': ['bola', ['#8ee3ff', '#ffffff', '#4a9dff']], 'enano-mago': ['bola', ['#8a3fd0', '#4b1a73', '#c79bff']], 'gnoll-geomante': ['bola', ['#8f8778', '#5f584c', '#c4b89a']], 'aprendiz-geomante': ['bola', ['#8f8778', '#5f584c', '#c4b89a']],
    'escorpion-corrosivo': ['bola', ['#ff8c1a', '#c85a00', '#ffd27a']], 'escorpion-de-aguijones': ['bola', ['#66ff66', '#2e8b2e', '#c6ffb0']], sucubo: ['bola', ['#ff6ad5', '#b0208a', '#ffd0f2']], 'gnoll-lancero': ['bola', ['#d8d2c0', '#8d826e', '#ffffff']],
    'sombra-de-tengu': ['arma', 149],
    normal: ['bola', ['#8fe8ff', '#4a8dff', '#d8f8ff']]
  };
  async function disparar(a, b, n, ign = 0) {
    const [modo, que] = DISPAROS[a.id] || DISPAROS.normal, q0 = parte(b); mira(a, q0.x);
    await Reloj.anim(200, k => { a.incl = -.14 * k; a.sy = 1 - .06 * k; }, Curva.sale);
    a.poner('disparar'); Reloj.anim(240, k => { a.incl = -.14 * (1 - k); a.sy = 1; a.dx = -a.dir * .1 * Math.sin(k * Math.PI); });
    const p = a.centro; p[0] += a.dir * .22; modo === 'arma' ? suena('impulso', a) : suena('disparo', a, modo === 'rayo' ? que : 'bola');
    if (modo === 'rayo') { rayo(p, q0.centro, que); await Reloj.espera(60); Motor.estallido(q0.centro, que === 'electrico' ? ['#ffffff', '#9ab8ff', '#ffff88'] : que === 'muerte' ? ['#ff2a4a', '#ffffff'] : ['#ffffff', '#b8f0ff'], 26); Motor.sacudir(.5); }
    else if (modo === 'arma') await vuela(que, p, q0.centro, 260); else await Motor.disparo(p, q0.centro, que);
    a.dx = a.incl = 0; if (b.esquiva) return esquivar(b, a.dir); suena('impacto', a); if (q0 !== b) await duele(q0, b, a.dir); return recibir(b, n, Math.sign(q0.x - a.x), ign);
  }
  // Saltar por encima de todo hasta una casilla
  async function saltar(a, p) {
    const x0 = a.x, z0 = a.z, x1 = X(p.c), z1 = Z(p.f); mira(a, x1); a.nums = false; await Reloj.anim(150, k => { a.sy = 1 - .2 * k; a.sx = 1 + .14 * k; }); suena('impulso', a);
    await Reloj.anim(430, k => { a.x = x0 + (x1 - x0) * k; a.z = z0 + (z1 - z0) * k; a.dy = Math.sin(k * Math.PI) * 1.1; a.sy = 1.1 - .1 * k; a.sx = .95 + .05 * k; }); a.f = p.f; a.c = p.c; a.dy = 0; a.nums = true; Motor.sacudir(.45); for (let i = 0; i < 3; i++) Motor.polvo([a.x + (i - 1) * .25, ALTO, a.z + .1]); suena('paso', a);
    await Reloj.anim(170, k => { a.sy = 1 - .18 * Math.sin(k * Math.PI); }); a.sx = a.sy = 1;
  }
  async function desvanecer(a) { a.nums = false; Motor.estallido(a.centro, ['#c79bff', '#8a3fd0', '#ffffff'], 30); a.bc = [.8, .6, 1]; await Reloj.anim(320, k => { a.dis = a.disP = k; a.brillo = .8 * k; a.dy = .5 * k; }); quitar(a); }
  // a la manera ninja: se vuelve humo aquí y aparece allí
  const HUMO_N = ['#3a3050', '#5c4a86', '#8a6fd0'], HUMO_G = ['#8b8578', '#b2ada7', '#ccc5b8'];
  function bocanada(a) { const l = a.jefe ? HUMO_G : HUMO_N; for (let i = 0; i < 16; i++) Motor.particula({ x: a.x + Motor.al(-.3, .3), y: ALTO + Motor.al(.1, .8), z: a.z + Motor.al(-.1, .25), vx: Motor.al(-.7, .7), vy: Motor.al(.1, .7), c: Motor.uno(l), vida: Motor.al(.35, .75), lado: Motor.al(5, 10), alfa: .7 }); }
  async function teleportar(a, f, c) {
    if (a.humo) { a.nums = false; bocanada(a); await Reloj.espera(a.poner('esfuma', 'esfuma')); a.f = f; a.c = c; a.x = X(c); a.z = Z(f); bocanada(a); await Reloj.espera(a.poner('llega', a.plan && a.plan.length ? 'hincha' : 'reposo')); a.nums = true; return; }
    a.nums = false; Motor.estallido(a.centro, ['#c79bff', '#8a3fd0', '#ffffff'], 30); a.bc = [.8, .6, 1]; await Reloj.anim(280, k => { a.dis = a.disP = k; a.brillo = .8 * k; }); a.f = f; a.c = c; a.x = X(c); a.z = Z(f);
    Motor.estallido(a.centro, ['#c79bff', '#8a3fd0', '#ffffff'], 30); await Reloj.anim(280, k => { a.dis = a.disP = 1 - k; a.brillo = .8 * (1 - k); }); a.dis = a.disP = a.brillo = 0; a.nums = true;
  }
  // La cadena del guardia trae a la víctima a rastras
  async function arrastrar(a, f, c) { const x0 = a.x, z0 = a.z, x1 = X(c), z1 = Z(f); a.nums = false; await Reloj.anim(380, k => { a.x = x0 + (x1 - x0) * k; a.z = z0 + (z1 - z0) * k; a.incl = .3 * Math.sin(k * Math.PI); if (Math.random() < .4) Motor.polvo([a.x, ALTO, a.z + .1]); }, Curva.entra); a.f = f; a.c = c; a.incl = 0; a.nums = true; Motor.sacudir(.4); }
  // Los héroes caen del cielo al empezar
  async function aterriza(a) { a.nums = false; a.dy = 5; await Reloj.anim(420, k => { a.dy = 5 * (1 - k); a.sy = 1.15; }, Curva.entra); a.dy = 0; Motor.sacudir(1.2); suena('caida', a); for (let i = 0; i < 6; i++) Motor.polvo([a.x + (i - 2.5) * .22, ALTO, a.z + .12]); Motor.estallido([a.x, ALTO + .2, a.z], a.bando === 'yo' ? ['#5da0ff', '#ffffff', '#cfc6b2'] : ['#ff5a48', '#ffffff', '#cfc6b2'], 46, 12, 46); await Reloj.anim(320, k => { a.sy = .55 + .45 * Curva.rebota(k); a.sx = 1.35 - .35 * Curva.rebota(k); }); a.sx = a.sy = 1; a.nums = true; }
  // La figura brota de su peana entre polvo
  async function invocar(o) {
    const a = await crearFigura(Object.assign(o)); if (a.humo) { a.nums = false; bocanada(a); await Reloj.espera(a.poner('llega')); a.nums = true; a.cansada = true; return a; } a.nums = false; a.dis = 1; a.y = 1.6;
    a.disP = .01; await Reloj.anim(260, k => { a.y = 1.6 * (1 - k); }, Curva.entra);
    a.y = 0; a.disP = 0; Motor.sacudir(.5); suena('invocar', a); for (let i = 0; i < 3; i++) Motor.polvo([a.x + (i - 1) * .25, ALTO, a.z + .1]); Motor.estallido([a.x, ALTO + .3, a.z], ['#cfc6b2', '#8a7f6c', '#fff1cf'], 24);
    await Reloj.anim(420, k => { a.dis = Math.max(0, 1 - k * 1.6); a.sy = .3 + .7 * Curva.rebota(k); a.sx = 1.3 - .3 * Curva.rebota(k); a.brillo = .7 * (1 - k); a.bc = [1, .92, .7]; });
    a.dis = a.brillo = 0; a.sx = a.sy = 1; a.nums = true; a.cansada = true; return a;
  }

  async function iniciar(canvas, capaNum, opc = {}) {
    if (opc.ruta) RUTA.a = opc.ruta; capa = capaNum;
    iconos = await Motor.cargarImg(RUTA.a + 'capas/stats.png'); buffs = await Motor.cargarImg(RUTA.a + 'ui/buffs.png');
    pilas = [{ x: -3, z: 3, n: 30, g: .05 }, { x: 3, z: 3, n: 3, g: -.08 }, { x: -3, z: -3, n: 32, g: -.04 }, { x: 3, z: -3, n: 5, g: .06 }];
    Motor.encuadre({ x0: -4.05, x1: 4.05, z0: -4, z1: 3.62, y1: 1.05, y0: -.5 }, opc.zona || null);
    Motor.iniciar(canvas, { solido, encima, letreros }); auxiliares();
    peanas = { yo: hacerPeana(LADO.yo), rival: hacerPeana(LADO.rival), nadie: hacerPeana('#4f8f3f') }; await preparaAgua();
    cartaDorso = Motor.textura(opc.dorso || lienzo(12, 18, g => { g.fillStyle = '#3a2c4a'; g.fillRect(0, 0, 12, 18); g.fillStyle = '#d8c9a0'; g.fillRect(0, 17, 12, 1); }));
    await ponReliquias(); await ambientar(opc.bioma || 'prison');
  }
  return { extra: null, efecto, misReliquias, hoguera, avisos: new Map(), suelo: [], dibujar, saltar, desvanecer, teleportar, arrastrar, aterriza, ponerCara, ponerDorso, habilidad, senalar, iniciar, ambientar, crearFigura, invocar, caminar, golpe, disparar, recibir, morir, numero, quitar, rayo, X, Z, ALTO, marcas, figuras, get pilas() { return pilas; }, DISPAROS, VUELAN };
})();
