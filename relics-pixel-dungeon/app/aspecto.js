/* Cómo se ve una criatura con cada estado: color del cuerpo, partículas y dibujos encima (hielo, rayos, raíces…). Solo dibujo: no toca ninguna regla.
   La sala lo llama en cada cuadro. c: color y fuerza [r,g,b,a]. p: partículas por segundo y cómo salen. Con varios estados a la vez, los colores se turnan y lo demás se suma. */
Sala.aspecto = (() => {
  const { al, uno } = Motor, ALTO = Sala.ALTO, PITCH = Motor.PITCH, lz = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c; };
  const ESTILO = {
    congelado: { c: [.45, .8, 1, .62], p: [3, 'nieva', ['#ffffff', '#c8f0ff']] },
    paralisis: { c: [1, .92, .25, .42], tic: 1 },
    cieno: { c: [0, 0, 0, .74], p: [16, 'gotea', ['#000000', '#08080a']] },
    corrosion: { c: [1, .5, .05, .55], p: [14, 'gotea', ['#ff8c1a', '#c85a00', '#ffd27a']] },
    veneno: { c: [.6, .2, .9, .5], p: [9, 'burbuja', ['#a04af0', '#6a1fb0', '#d9a6ff']] },
    sangrado: { c: [.8, .05, .08, .34], p: [14, 'gotea', ['#c21f36', '#8f1020']] },
    sueno: { c: [.2, .24, .55, .45], letra: 'Z', col: '#cfdcff' },
    hechizo: { c: [1, .4, .8, .42], letra: 'corazon', col: '#ff5ac0' },
    ciego: { c: [.05, .05, .08, .34], p: [20, 'cabeza', ['#0c0c10', '#1e1e26', '#2c2c36']] },
    raices: { c: [.25, .5, .15, .25], raiz: 1 },
    lisiado: { c: [.62, .4, .2, .42], ladea: 1, p: [2, 'gotea', ['#b0793e']] },
    debil: { c: [.5, .48, .56, .6], p: [5, 'cae', ['#8d86a0', '#5f5a70']], chico: 1 },
    vulnerable: { c: [1, .45, .1, .3], pulso: 1, diana: 1 },
    furia: { c: [1, .08, .02, .5], pulso: 1, p: [16, 'sube', ['#ff3b1a', '#ff7a1a', '#8f1d22']] },
    dragon: { c: [1, .5, .05, .4], p: [22, 'sube', ['#ffd34a', '#ff7a1a', '#ff3b1a']] },
    bendito: { c: [1, .9, .45, .42], p: [12, 'sube', ['#fff6c0', '#ffffff', '#ffd84a']] },
    helado: { c: [.6, .88, 1, .24], p: [12, 'nieva', ['#8ee3ff', '#ffffff', '#4a9dff']] },
    espinas: { c: [.45, .3, .15, .25], espina: 1 },
    prisa: { c: [1, .95, .5, .2], p: [20, 'raya', ['#ffffff', '#ffe98a']] },
    alerta: { c: [1, .85, .3, .16], letra: '!', col: '#ffe14a' },
    inmune: { c: [.4, .95, .8, .26], p: [10, 'gira', ['#7dffe0', '#ffffff']] },
    levita: { c: [.9, .95, 1, .14], p: [12, 'aire', ['#ffffff', '#cfdcff']] },
    invisible: { c: [.62, .84, 1, .42], velo: .7 }
  }, ORDEN = Object.keys(ESTILO);
  const lista = f => { if (!f.ef) return []; const l = []; for (const k of ORDEN) if (f.ef[k]) l.push(k); return l; };
  // color, transparencia y temblor del cuerpo
  function cuerpo(f, t) {
    const l = lista(f); if (!l.length) return null; const fijo = l[0] === 'congelado' ? 0 : Math.floor(t / 1.1) % l.length, e = ESTILO[l[fijo]], r = { c: e.c, x: 0, incl: 0, s: 1, fijo: !!(f.ef.congelado || f.ef.paralisis) };
    if (e.pulso) r.c = [e.c[0], e.c[1], e.c[2], e.c[3] * (.6 + .5 * Math.sin(t * 7))]; if (e.tic) r.c = [e.c[0], e.c[1], e.c[2], Math.floor(t * 14 + f.x) % 4 ? e.c[3] : .85];
    for (const k of l) { const q = ESTILO[k]; if (q.velo) r.alfa = q.velo + .06 * Math.sin(t * 2.2 + f.x); if (q.tic && !f.ef.congelado) r.x = Math.sin(t * 60) * .018; if (q.ladea) r.incl = .16; if (q.chico) r.s = .88; } return r;
  }
  const NACE = {
    gotea: (p, w, h) => ({ x: p[0] + al(-w, w), y: p[1] + al(-h * .3, h * .7), z: p[2] + .16, vy: al(-.3, 0), g: -3, vida: al(.4, .7), lado: al(2, 3.6), alfa: 1 }),
    burbuja: (p, w, h) => ({ x: p[0] + al(-w, w), y: p[1] + al(-h, h * .6), z: p[2] + .16, vx: al(-.08, .08), vy: al(.3, .6), vida: al(.5, .9), lado: al(2.5, 5), alfa: .8 }),
    sube: (p, w, h) => ({ x: p[0] + al(-w, w), y: p[1] - h + al(0, h), z: p[2] + .16, vx: al(-.06, .06), vy: al(.6, 1.2), vida: al(.35, .7), lado: al(2, 4.2), alfa: .9, modo: 1 }),
    cae: (p, w, h) => ({ x: p[0] + al(-w, w), y: p[1] + h, z: p[2] + .16, vy: al(-.6, -.35), vida: al(.6, .9), lado: al(2, 3), alfa: .8 }),
    nieva: (p, w, h) => ({ x: p[0] + al(-w - .1, w + .1), y: p[1] + al(0, h + .15), z: p[2] + al(-.1, .25), vx: al(-.15, .15), vy: al(-.5, -.2), vida: al(.5, .9), lado: al(1.8, 3), alfa: .95 }),
    cabeza: (p, w, h) => ({ x: p[0] + al(-w * .9, w * .9), y: p[1] + h * .45 + al(-.07, .07), z: p[2] + .24, vx: al(-.12, .12), vy: al(-.04, .1), vida: al(.35, .6), lado: al(4, 7), alfa: .85 }),
    raya: (p, w, h, f) => ({ x: p[0] - f.dir * w, y: p[1] + al(-h, h), z: p[2], vx: -f.dir * al(1.2, 2.2), vida: al(.12, .26), lado: al(1.5, 3), alfa: .9 }),
    gira: (p, w, h, f, t) => { const a = t * 4 + uno([0, 2.1, 4.2]); return { x: p[0] + Math.cos(a) * (w + .12), y: p[1] + al(-.1, .1), z: p[2] + Math.sin(a) * (w + .12), vida: .4, lado: 3, alfa: .9 }; },
    aire: (p, w, h) => ({ x: p[0] + al(-w, w), y: p[1] - h - .02, z: p[2] + .1, vx: al(-.3, .3), vy: al(-.5, -.15), vida: al(.25, .45), lado: al(2, 4), alfa: .6 })
  };
  const medio = f => [Math.min(.42, f.ficha.w / 32 * .8), f.ficha.h / 32 * .86];
  function chispas(f, dt, t) {
    if (f.dis > .3) return; const menos = Motor.calidad === 'baja' ? .35 : 1; for (const k of lista(f)) { const q = ESTILO[k].p; if (!q || Math.random() > dt * q[0] * menos) continue; const [w, h] = medio(f), p = f.centro; p[1] += f.vr || 0; Motor.particula({ ...NACE[q[1]](p, w, h, f, t), c: uno(q[2]) }); }
  }
  /* ---------- dibujos encima ---------- */
  let M; const X = {};
  function prepara() {
    const v = [], q = Motor.quad, a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 1, .5], d = [-.5, 1, .5], e = [-.5, 0, -.5], g = [.5, 0, -.5], h = [.5, 1, -.5], i = [-.5, 1, -.5]; q(v, a, b, c, d, 0, 1, 1, 0, 1); q(v, d, c, h, i, 0, 1, 1, 0, 1.35); q(v, b, g, h, c, 0, 1, 1, 0, .75); q(v, e, a, d, i, 0, 1, 1, 0, .75);
    const w = []; q(w, [-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0], 0, 1, 1, 0); M = { cubo: Motor.malla(v), plano: Motor.malla(w) };
    const pinta = (n, s, cols) => { const f = s.split('|'); X[n] = Motor.textura(lz(f[0].length, f.length, g => f.forEach((l, y) => [...l].forEach((z, x) => { if (cols[z]) { g.fillStyle = cols[z]; g.fillRect(x, y, 1, 1); } })))); };
    X.hielo = Motor.textura(lz(12, 12, g => { g.fillStyle = 'rgba(130,205,255,.42)'; g.fillRect(0, 0, 12, 12); g.fillStyle = 'rgba(235,250,255,.95)'; g.fillRect(0, 0, 12, 1); g.fillRect(0, 0, 1, 12); g.fillRect(11, 0, 1, 12); g.fillRect(0, 11, 12, 1); g.fillStyle = 'rgba(255,255,255,.85)'; [[2, 5], [3, 4], [4, 3], [5, 2], [2, 7], [3, 6], [8, 9], [9, 8]].forEach(([x, y]) => g.fillRect(x, y, 1, 1)); }));
    const R = { a: '#fff36a', b: '#ffffff', o: '#5a4a00' }; pinta('rayo0', '...ab|..ab.|.ab..|abbba|..ab.|.ab..|ab...', R); pinta('rayo1', 'ab...|.ab..|..ab.|abbba|.ab..|..ab.|...ab', R);
    pinta('raiz', '.....a......a...|..a..ab....ab..a|..ab..a...ab..ab|a..a..ab..a..ab.|ab.ab..abab..a..|.ab.abbaabaab.ab|abbabaabbabbabba|babbabbabaabbaab', { a: '#4f8f2a', b: '#2f5a1a' });
    pinta('espina', 'a......a.......a|ab..a..ab..a..ab|ab..ab.ab..ab.ab|abb.abbabb.abbab|bbbabbbbbbabbbbb', { a: '#e0c08a', b: '#8a5a2a' });
    pinta('Z', 'ooooooo|oaaaaao|ooooaao|.ooaaoo|ooaaooo|oaaaaao|ooooooo', { a: '#dfe8ff', o: '#1a2050' }); pinta('corazon', '.oo.oo.|oaaoaao|oabaaao|oaaaaao|.oaaao.|..oao..|...o...', { a: '#ff5ac0', b: '#ffffff', o: '#5a0a3a' }); pinta('!', '.ooo.|.oao.|.oao.|.oao.|.ooo.|.oao.|.ooo.', { a: '#ffe14a', o: '#3a2a00' });
    pinta('diana', '..aaaaa..|.a.....a.|a...a...a|a...a...a|a.aa.aa.a|a...a...a|a...a...a|.a.....a.|..aaaaa..', { a: '#ffb04a' });
  }
  function encima(f, t) {
    if (f.dis > .3) return; const l = lista(f); if (!l.length) return; if (!M) prepara(); const [w, h] = medio(f), p = f.centro, y0 = ALTO + f.y + f.dy + (f.vr || 0) + (f.peana ? .1 : 0), x = f.x + f.dx, z = f.z + f.dz, S = 1 / 16;
    const cartel = (tx, cx, cy, cz, a, g = 1, r = 0) => Motor.pinta(M.plano, tx, Motor.modelo(cx, cy, cz, 0, -PITCH, tx.w * S * g, tx.h * S * g, 1, r), { alfa: a });
    for (const k of l) { const e = ESTILO[k];
      if (k === 'congelado') Motor.pinta(M.cubo, X.hielo, Motor.modelo(x, y0, z + .1, 0, 0, w * 2 + .2, h * 2 + .22, .56), { alfa: .9 });
      if (e.tic) for (let i = 0; i < 3; i++) { const n = Math.floor(t * 9 + i * 3.7), r = Math.abs(Math.sin(n * 12.98 + i * 78.2 + f.x) * 437.58) % 1, q = Math.abs(Math.sin(n * 39.3 + i * 11.1 + f.z) * 951.13) % 1; if (r < .75) cartel(X['rayo' + n % 2], p[0] + (r / .75 - .5) * (w * 2 + .3), p[1] + (q - .5) * h * 1.9, p[2] + .34, .98, .72 + q * .4, (q - .5) * 1.6); }
      if (e.raiz) cartel(X.raiz, x, y0 + .16, z + .3, .98, .82); if (e.espina) cartel(X.espina, x, y0 + .08, z + .32, .98, .9);
      if (e.diana) cartel(X.diana, p[0], p[1], p[2] + .36, .6 + .35 * Math.sin(t * 7), .9 + .08 * Math.sin(t * 7));
      if (e.letra) for (let i = 0; i < (e.letra === '!' ? 1 : 2); i++) { const q = e.letra === '!' ? .3 + .08 * Math.sin(t * 8) : (t * .55 + i * .5 + f.x * .37) % 1; cartel(X[e.letra], p[0] + (e.letra === '!' ? 0 : .16 + .16 * Math.sin(q * 5 + i)), p[1] + h * .7 + q * .5, p[2] + .3, e.letra === '!' ? .98 : Math.min(.98, Math.sin(q * Math.PI) * 1.6), .6 + .3 * q); }
    }
  }
  return { cuerpo, chispas, encima, ESTILO };
})();
