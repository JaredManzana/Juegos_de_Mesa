/* Tutorial guiado: una partida con guion que siempre sale igual y acaba en victoria. Se oscurece todo menos lo que toca,
   una mano hace el gesto y solo responde lo señalado: no hay forma de perderse. Casi sin texto (4 o 5 palabras por paso).
   El rival también sigue el guion (rival()). haz(), usar() y tirar() de partida.js preguntan aquí antes de dejar pasar una jugada. */
const Tutorial = (() => {
  const $ = s => document.querySelector(s), K = 3, C = n => 'criatura-' + n;
  let i = -1, rey = null, lz = null, g = null, vivo = 0, listoEn = 0, tiembla = 0, fiesta = [], frase = '', sitio_ = '';
  // que: qué jugada lo completa. de, a: dónde empieza y acaba el gesto ('carta', selector o [fila, columna]). t2: frase cuando ya está elegida
  const PASOS = [
    { que: 'toca', a: [6, 2], t: 'Este eres tú' },
    { que: 'toca', a: [0, 2], t: 'Quítale toda la vida', ic: 'vida', mas: ['#rival'] },
    { que: 'jugar', carta: C('halcon-familiar'), a: [5, 2], t: 'Arrastra la carta aquí', ic: 'costo', mas: ['#yo'] },
    { que: 'pasar', a: '#b-turno', t: 'Termina tu turno' },
    { que: 'atacar', de: [6, 4], a: [5, 4], t: '¡Te atacan! Toca tu reliquia', t2: '¡Golpéalo!', ic: 'dano' },
    { que: 'mover', de: [5, 2], a: [2, 2], t: 'Toca tu halcón', t2: 'Vuela hasta aquí', ic: 'velocidad' },
    { que: 'robar', a: '#b-robar', t: 'Roba una carta', ic: 'costo' },
    { que: 'pasar', a: '#b-turno', t: 'Termina tu turno' },
    { que: 'jugar', carta: 'consumible-pincho', a: [1, 2], t: 'Lánzaselo al enemigo', ic: 'dano' },
    { que: 'atacar', de: [2, 2], a: [1, 2], t: 'Toca tu halcón', t2: '¡Ataca!', ic: 'dano' },
    { que: 'pasar', a: '#b-turno', t: 'Termina tu turno' },
    { que: 'atacar', de: [1, 2], a: [0, 2], t: 'Toca tu halcón', t2: '¡Golpe final!', ic: 'dano' }
  ];
  // la mano apunta con el dedo hacia arriba; la punta está en (5, 0)
  const MANO_ = ['....oo........', '...owwo.......', '...owwo.......', '...owwo.......', '...owwooo.....', '...owwowwoo...', '.ooowwowwowwo.', 'owwowwwwwowwwo', 'owwwwwwwwwwwwo', '.owwwwwwwwwwso', '..owwwwwwwwwso', '..owwwwwwwwso.', '...owwwwwwsso.', '....orrrrrro..', '....orrrrrro..', '....oooooooo..'], TINTA = { o: '#1a0f14', w: '#fff3dc', s: '#d9b48c', r: '#c0303c' };
  const activo = () => P.modo === 'tutorial' && i >= 0 && !fin, paso = () => activo() ? PASOS[i] : null, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- dónde está cada cosa en la pantalla ---------- */
  function caja(x) {
    if (Array.isArray(x)) { const [f, c] = x, r = $('#lienzo').getBoundingClientRect(), l = [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]].map(([a, b]) => Motor.aPantalla(Sala.X(c) + a, .06, Sala.Z(f) + b)), xs = l.map(p => p.x), ys = l.map(p => p.y), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, alto = en(f, c) ? h * .75 : 0; return { x: r.left + x0, y: r.top + y0 - alto, w, h: h + alto, cx: r.left + x0 + w / 2, cy: r.top + y0 + h * .4 }; }
    const e = typeof x === 'string' ? $(x) : x; if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height * .55 } : null;
  }
  const laCarta = p => mano.cartas.find(o => o.carta.id === p.carta), elegida = p => p.carta ? !!mano.elegida : p.de ? !!sel : true, abierta = () => ['#confirma', '#ajustes', '#ver'].some(s => $(s).classList.contains('ve'));
  // lo que ahora mismo se puede tocar
  const blanco = p => elegida(p) ? caja(p.a) : p.carta ? caja((laCarta(p) || {}).el) : caja(p.de);
  const dentroDe = (r, e, m = 8) => r && e.clientX > r.x - m && e.clientX < r.x + r.w + m && e.clientY > r.y - m && e.clientY < r.y + r.h + m;

  /* ---------- solo responde lo señalado ---------- */
  function filtra(e) {
    if (!activo() || abierta() || (e.target.closest && e.target.closest('#b-dejar,#intro,#sin-tablero,#sitio-pc'))) return;
    const p = paso(), ya = libre() && performance.now() > listoEn, bien = ya && (p.que === 'toca' || dentroDe(blanco(p), e)); if (bien && p.que !== 'toca') return;
    e.stopImmediatePropagation(); e.preventDefault(); if (e.type !== 'click' || !ya) return; if (bien) return sigue(); tiembla = performance.now(); Sonido.suena('error', .5);
  }
  for (const t of ['pointerdown', 'click', 'contextmenu']) addEventListener(t, filtra, true);
  // la jugada tiene que ser la del paso
  function deja(a) { const p = paso(); if (!p || p.que !== a.t || !libre()) return false; if (a.t === 'jugar') return a.c === p.carta && a.f === p.a[0] && a.k === p.a[1]; if (a.t === 'mover') { const w = a.cam[a.cam.length - 1]; return w.f === p.a[0] && w.c === p.a[1]; } return a.t !== 'atacar' || (a.f === p.de[0] && a.c === p.de[1] && a.a === p.a[0]); }
  // al soltar la carta cerca, cae en su sitio
  function sitio(f, k) { const p = paso(); return p && p.que === 'jugar' && Math.abs(f - p.a[0]) <= 1 && f >= 0 && f < 7 && k >= -1 && k < 6 ? p.a : null; }

  /* ---------- avanzar ---------- */
  function sigue() { const p = PASOS[i], q = caja(p.a); if (q) for (let n = 0; n < 26; n++) { const a = Math.random() * 6.283, v = 20 + Math.random() * 50; fiesta.push({ x: q.cx / K, y: q.cy / K, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, t: 0, c: ['#ffe44a', '#fff6c0', '#a6e84a', '#ff9d3a'][n % 4] }); } Sonido.suena('oro'); i++; listoEn = performance.now() + (p.que === 'toca' ? 150 : 450); }
  const hizo = (b, t) => { const p = paso(); if (b === 'yo' && p && p.que === t) { sigue(); if (i >= PASOS.length) i = PASOS.length - 1, listoEn = Infinity; } };

  /* ---------- la burbuja: el rey rata, un dibujo y muy pocas palabras ---------- */
  function burbuja(p, zonas) {
    const e = $('#guia'), t = !p ? 'Turno del rival' : p.t2 && elegida(p) ? p.t2 : p.t; if (t !== frase) { frase = t; e.querySelector('p').textContent = t; const ic = e.querySelector('.que'); ic.className = 'que' + (p && p.ic ? ' ' + p.ic : ''); ic.hidden = !(p && p.ic); e.querySelector('.pasitos').replaceChildren(...PASOS.map((_, n) => { const d = document.createElement('i'); d.className = n < i ? 've' : n === i ? 'aqui' : ''; return d; })); e.classList.remove('salta'); void e.offsetWidth; e.classList.add('salta'); sitio_ = ''; }
    e.hidden = false; if (sitio_) return;
    // el primer hueco que no tape lo señalado
    const w = e.offsetWidth, h = e.offsetHeight, W = innerWidth, H = innerHeight, v = W <= 600, l = v ? [[(W - w) / 2, 84], [(W - w) / 2, H * .36], [(W - w) / 2, H * .5]] : [[(W - w) / 2, 34], [10, H * .3], [(W - w) / 2, H * .42], [W - w - 10, H * .3]];
    const libre_ = ([x, y]) => zonas.every(z => !z || z.x > x + w + 6 || z.x + z.w < x - 6 || z.y > y + h + 6 || z.y + z.h < y - 6), q = l.find(libre_) || l[1]; sitio_ = q.join(); e.style.left = Math.round(q[0]) + 'px'; e.style.top = Math.round(q[1]) + 'px';
  }

  /* ---------- la capa: sombra con huecos, flecha de puntos, mano y chispas ---------- */
  const marco = (r, c, a) => { const x = Math.round(r.x / K) - 1 - a, y = Math.round(r.y / K) - 1 - a, w = Math.round(r.w / K) + 2 + a * 2, h = Math.round(r.h / K) + 2 + a * 2, L = Math.min(7, w >> 1, h >> 1); for (const [o, col] of [[1, '#1a0f14'], [0, c]]) { g.fillStyle = col; for (const [px, py, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.fillRect(dx > 0 ? px + o : px - L + o, dy > 0 ? py + o : py - 2 + o, L, 2); g.fillRect(dx > 0 ? px + o : px - 2 + o, dy > 0 ? py + o : py - L + o, 2, L); } } };
  function dedo(x, y, aprieta) { x = Math.round(x) - 5; y = Math.round(y) + (aprieta ? 0 : 3); MANO_.forEach((f, b) => [...f].forEach((c, a) => { if (c !== '.') { g.fillStyle = TINTA[c]; g.fillRect(x + a, y + b, 1, 1); } })); }
  const onda = (x, y, k) => { g.strokeStyle = `rgba(255,236,120,${1 - k})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 3 + k * 11, 0, 6.284); g.stroke(); };
  let antes = 0, deQuien = ''; function pinta(t) {
    if (!vivo) return; requestAnimationFrame(pinta); const dt = Math.min(.05, (t - antes) / 1000 || 0); antes = t; const W = Math.ceil(innerWidth / K), H = Math.ceil(innerHeight / K); if (lz.width !== W || lz.height !== H) { lz.width = W; lz.height = H; sitio_ = ''; } g.clearRect(0, 0, W, H);
    if (turno !== deQuien) { deQuien = turno; if (turno === 'yo') listoEn = Math.max(listoEn, t + 1300); }   // que se vaya antes el cartel de turno
    const p = paso(), ya = p && libre() && t > listoEn && !abierta(); if (!activo() || !$('#intro').hidden) { $('#guia').hidden = true; } else if (!ya) { if (turno === 'rival' && !abierta()) burbuja(null, []); else $('#guia').hidden = true; }
    if (ya) {
      const el = p.carta && laCarta(p), sac = mano.arrastra && mano.arrastra.movio, A = p.carta ? caja(el && el.el) : p.de ? caja(p.de) : null, Z = caja(p.a), dos = elegida(p), mas = (p.mas || []).map(caja), zonas = [A, Z, ...mas].filter(Boolean);
      g.fillStyle = 'rgba(8,4,12,.66)'; g.fillRect(0, 0, W, H); for (const z of zonas) g.clearRect(Math.round(z.x / K) - 1, Math.round(z.y / K) - 1, Math.round(z.w / K) + 2, Math.round(z.h / K) + 2);
      const late = quieto ? 0 : Math.round(Math.abs(Math.sin(t / 260)) * 2), q = dos || sac || !A ? Z : A; if (A && !sac && !dos && p.carta) marco(Z, '#a6e84a', late); marco(q, '#ffe44a', late); burbuja(p, zonas);
      const s = t - tiembla < 420 ? Math.sin(t / 22) * 4 : 0, x1 = Z.cx / K, y1 = Z.cy / K;
      if (A && (p.carta || dos) && !sac) { const x0 = A.cx / K, y0 = A.cy / K, n = Math.max(3, Math.hypot(x1 - x0, y1 - y0) / 7 | 0); for (let k = 0; k < n; k++) { const u = (k + (t / 700) % 1) / n, x = Math.round(x0 + (x1 - x0) * u), y = Math.round(y0 + (y1 - y0) * u); g.fillStyle = '#1a0f14'; g.fillRect(x - 1, y - 1, 5, 5); g.fillStyle = '#ffe44a'; g.fillRect(x, y, 3, 3); } }
      if (!sac) {
        if (p.carta && !dos) { // arrastrar: baja, agarra la carta, la lleva y suelta
          const k = (t / 2000) % 1, x0 = A.cx / K, y0 = A.cy / K, m = Math.max(0, Math.min(1, (k - .18) / .5)), e = m * m * (3 - 2 * m), x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e; g.globalAlpha = k > .88 ? (1 - k) / .12 : 1;
          if (k > .12 && k < .8) { const c = el.el.querySelector('.c3-marco'); if (c) { g.globalAlpha *= .8; const an = Math.round(A.w / K * .7), al = Math.round(an * 80 / 48); for (const cl of ['.c3-marco', '.c3-figura']) { const im = el.el.querySelector(cl); if (im) g.drawImage(im, Math.round(x - an / 2), Math.round(y - al / 2), an, al); } g.globalAlpha = 1; } }
          if (k > .7 && k < .95) onda(x1, y1, (k - .7) / .25); dedo(x + s, y, k > .1 && k < .72); g.globalAlpha = 1;
        } else { const k = (t / 900) % 1, x = q.cx / K, y = q.cy / K; if (k > .45) onda(x, y, (k - .45) / .55); dedo(x + s, y + (k < .45 ? Math.cos(k / .45 * 1.57) * 6 : 0), k > .4 && k < .7); }
      }
    }
    fiesta = fiesta.filter(c => (c.t += dt) < .8); for (const c of fiesta) { c.vy += 90 * dt; c.x += c.vx * dt; c.y += c.vy * dt; g.globalAlpha = Math.min(1, (0.8 - c.t) * 4); g.fillStyle = c.c; g.fillRect(c.x | 0, c.y | 0, 2, 2); } g.globalAlpha = 1;
  }

  /* ---------- la partida ---------- */
  function jugar() {
    const mia = [C('cangrejo'), C('rata-albina'), C('halcon-familiar'), C('gnoll-explorador'), C('cangrejo')], suya = Array(5).fill(C('pequeno-goo')), llena = (l, r) => [...Array(20 - l.length).fill(r), ...l.slice().reverse()];
    mia.splice(REGLA.manoInicial, 0, 'consumible-pincho');   // justo la carta que sale al robar en el paso 7
    empezar({ modo: 'tutorial', nivel: 'facil', nombres: ['Tú', 'Maestro'], heroes: [Identidad.heroe(), Identidad.heroe() === 'mage' ? 'warrior' : 'mage'], semilla: 7, mazos: [llena(mia, C('rata-albina')), llena(suya, C('pequeno-goo'))] });
  }
  // el rival empieza casi sin vida y con un murciélago ya en camino
  async function prepara() { heroe('rival').vida = 1; await nueva(POR[C('murcielago')], 3, 4, 'rival', { token: true }); estados(); }
  async function rival(p) {
    const v = () => p === partida && !fin && turno === 'rival', hace = async a => { while (ocupado && p === partida) await new Promise(r => setTimeout(r, 30)); if (v()) await haz('rival', a); await Reloj.espera(350); }; await Reloj.espera(900);
    if (B.rival.n === 1) { await hace({ t: 'jugar', c: C('pequeno-goo'), f: 5, k: 2 }); await hace({ t: 'mover', f: 3, c: 4, cam: [{ f: 2, c: 4 }, { f: 1, c: 4 }] }); } await hace({ t: 'pasar' });
  }
  function empieza() { i = 0; frase = sitio_ = ''; fiesta = []; listoEn = performance.now() + 900; lz = $('#capa-tuto'); g = lz.getContext('2d'); lz.hidden = false; const r = $('#guia .rey'); if (!rey) Stickers.dibujo('bien', 108).then(c => { rey = c; r.replaceChildren(c); }); if (!vivo) { vivo = 1; requestAnimationFrame(pinta); } }
  function para() { i = -1; vivo = 0; $('#guia').hidden = true; $('#capa-tuto').hidden = true; if (rey) { rey.parar(); rey = null; } }
  $('#b-dejar').onclick = () => $('#b-menu').onclick();   // sin click(): lo pararía filtra()
  return { PASOS, jugar, prepara, rival, empezar: empieza, hizo, deja, sitio, get paso() { return i; }, fin() { if (i === PASOS.length - 1 && caida === 'rival') Logros.da('tutorial'); para(); } };
})();
