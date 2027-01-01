/* La mina: entrar, bajar, ascensor, romper rocas y avisos. Cómo se hace cada piso y qué da está en aldea-datos.js (MINA, NUM_M, ponPiso, picaMina); el dibujo, en aldea-3d.js (ponMina, mina).
   Un piso es una zona más del mapa, así que andar, la cámara, la antorcha y la doma son los mismos del refugio. x: lo que presta aldea.js */
function creaMina(x) {
  const { $, el, h, boton, di, suena } = x, { W, CIELO, id, xy } = Aldea, P = () => Aldea.piso, azar = (a, b) => a + Math.random() * (b - a), PARADAS = [1, 5, 10, 15], POLVO = [['#86a07a', '#5c7456', '#c8d8b8'], ['#b89c74', '#86704e', '#e0d0a8'], ['#a8a4ac', '#74707c', '#dcd8e4']];
  const BRILLO = ['#5ab4ff', '#5affa0', '#ff9a4a'], pide = n => ambienteDe(n) + 1, tiene = () => x.S.herr.pico + 1;
  const tema = () => P() ? AMBIENTES[P().b].s : 'refugio', musica = () => Sonido.musica(tema());

  /* ================= ir de un piso a otro ================= */
  function pone(n) { x.cria().recoge(); Aldea.ponPiso(n); Pinta.piso(); if (Aldea.salvajeMina()) x.cria().enMina(); }
  // vuelve: se sube desde el de abajo, así que se aparece junto a la escalera
  function ir(n, vuelve, son = 'paso') {
    x.viaja(() => {
      pone(n); const p = P(); let c = p.ini; if (vuelve && Aldea.escVista()) { const [a, b] = xy(p.esc); c = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([m, k]) => [a + m, b + k]).find(q => x.pisa(...q)) || c; } x.planta(...c); rotulo(); musica();
    }, son, () => {
      const p = P(), S = x.S; if (!p) return; if (x.cria().sal) return di('Aquí se esconde un animal. Busca su brillo', 4200); if (tiene() < pide(n)) return di(`La roca de aquí pide pico nivel ${pide(n)}. Mejóralo en Menú`, 4600); if (!S.vioMina) { S.vioMina = 1; return di('La escalera está debajo de una roca: pica hasta encontrarla', 5200); }
      if (p.estreno) { p.estreno = 0; if (n % MINA.cada === 0) { suena('logro'); return di(`¡Llegaste al piso ${n}! El ascensor ya para aquí`, 4200); } if ((n - 1) % 5 === 0) di(`${AMBIENTES[p.b].n}: ${['', 'hay cofres y huesos', 'hay cristal y reliquias'][p.b]}`, 4200); }
    });
  }
  function entra() { if (x.S.min.top >= MINA.cada) return ascensor(); ir(1, false, 'puerta'); }
  function sale(son = 'puerta') { if (P()) x.viaja(() => { olvida(); x.planta(x.S.mina, CIELO + 2); }, son); }
  // dejar el piso sin más (poción de regreso): quien llama coloca al héroe
  function olvida() { x.cria().recoge(); Aldea.dejaPiso(); Pinta.piso(); rotulo(); golpeando = null; barra(); musica(); }
  function ascensor() {
    const S = x.S, aqui = P() ? P().n : 0; suena('boton'); x.panel('Ascensor', c => {
      c.classList.add('ascensor'); if (aqui) { const b = boton('Salida', () => { x.cierra(); sale('ruina'); }); b.dataset.p = 0; c.append(b); }
      for (const n of PARADAS) { const va = n === 1 || S.min.top >= n, b = boton('', () => { if (!va) { suena('error'); return di(`Llega andando al piso ${n} para abrir esta parada`); } if (n === aqui) return x.cierra(); x.cierra(); ir(n, false, 'ruina'); }, va && n !== aqui ? 'principal' : ''); b.dataset.p = n; b.classList.toggle('cerr', !va); b.append(el('b', '', `Piso ${n}`), el('small', '', !va ? 'Cerrado' : n === aqui ? 'Estás aquí' : AMBIENTES[ambienteDe(n)].n)); if (va && tiene() < pide(n)) b.append(el('small', 'ojo', `Pide pico ${pide(n)}`)); c.append(b); }
      c.append(el('p', 'nota', `Lo más hondo que llegaste: piso ${Math.max(1, S.min.top)}. Mañana las rocas vuelven y los pisos cambian.`));
    });
  }
  function rotulo() { const q = $('#piso'), p = P(); q.hidden = !p; if (p) q.replaceChildren(el('b', '', `Piso ${p.n}`), el('span', '', AMBIENTES[p.b].n)); }

  /* ================= tocar y usar ================= */
  const esc = () => Aldea.escVista() ? P().esc : null, cerca = i => { const [a, b] = xy(i); return (X, Y) => Math.abs(X - a) <= 1 && Math.abs(Y - b) <= 1; };
  function toca(mx, my) {
    const p = P(); if (!p) return false; const X = mx / 16, Y = my / 16, [sx, sy] = p.sube; if (Math.abs(X - sx - .5) < .8 && Y > sy - 1.5 && Y < sy + .1) { x.ve((a, b) => Math.abs(a - sx) <= 1 && b === sy, { k: 'mina', q: 'sube' }); return true; }
    if (p.asc && Math.abs(X - p.asc[0] - 1) < 1.5 && Y > sy - 2 && Y < sy + .1) { x.ve((a, b) => a >= p.asc[0] && a <= p.asc[0] + 1 && b === p.asc[1], { k: 'mina', q: 'asc' }); return true; }
    const e = esc(); if (e != null) { const [a, b] = xy(e); if (Math.abs(X - a - .5) < .75 && Math.abs(Y - b - .5) < .75) { x.ve(cerca(e), { k: 'mina', q: 'baja' }); return true; } } return false;
  }
  function usa(q) { const p = P(); if (!p) return; if (q === 'asc') return ascensor(); if (q === 'sube') return p.n === 1 ? sale() : ir(p.n - 1, true); if (q === 'baja' && p.n < MINA.pisos) ir(p.n + 1); }
  // teclado: con E, lo que se tenga al lado; andando, al empujar contra ello
  function junto(a, b) { const p = P(), e = esc(); if (!p) return ''; if (e != null && cerca(e)(a, b)) return 'baja'; if (b === p.sube[1] && Math.abs(a - p.sube[0]) <= 1) return 'sube'; return p.asc && b === p.asc[1] && a >= p.asc[0] && a <= p.asc[0] + 1 ? 'asc' : ''; }
  function empuja(a, b, dx, dy) { const p = P(), e = esc(); if (!p) return ''; if (e != null && id(a + Math.sign(dx), b + Math.sign(dy)) === e) return 'baja'; return dy < 0 && b === p.sube[1] && a === p.sube[0] ? 'sube' : ''; }

  /* ================= romper ================= */
  let golpeando = null; function golpe(i) {
    const S = x.S, o = S.obj[i], p = P(); if (!o || !p) return false; const [a, b] = xy(i), X = a * 16 + 8, Y = b * 16 + 10, r = Aldea.golpea(i), c = o.k === 'veta' ? [BRILLO[o.v], '#ffffff'] : o.k === 'relq' ? ['#d8a8ff', '#ffe27a', '#ffffff'] : o.k === 'hongo' ? ['#8affd8', '#d6b4ff'] : o.k === 'hueso' ? ['#e8d8cc', '#b09a90'] : o.k === 'arca' ? ['#8a5c34', '#ffd23a'] : POLVO[p.b]; Pinta.tiembla(i);
    if (r.duro) { suena('error', .6); suena('pica', .5); Pinta.chispa(X, Y - 4, ['#fff3a8', '#ffffff'], 6, 50); di(`Muy dura: pide pico nivel ${r.duro}. Mejóralo en Menú, Herramientas`, 4200); return false; }
    suena(o.k === 'hueso' || o.k === 'hongo' ? 'siega' : o.k === 'veta' ? 'nota' + (r.h % 4) : 'pica', .8); if (o.k === 'veta') suena('pica', .6); Pinta.chispa(X, Y - 3, c, r.roto ? 16 : 5, r.roto ? 64 : 38);
    if (!r.roto) { const f = Aldea.fuerza(Aldea.herrDe(o.k)) * (S.ef.fuerza > 0 ? 2 : 1); golpeando = { i, n: Math.ceil(o.h / f - .001), de: Math.ceil(o.H / f - .001), t: 1.4, a: o.k === 'roca' ? 1.25 : 1.1 }; barra(); return true; }
    golpeando = null; barra(); if (navigator.vibrate) navigator.vibrate(12); x.gana(X, Y - 16, r.da); if (r.semilla) x.sube(X, Y - 38, [[`q${r.semilla}_s`, 'Semilla']]); if (r.hongo) { x.sube(X, Y - 16, [[`q${r.hongo}_3`, '+1']]); suena('planta', .7); if (r.nueva) { di(`Nueva en tu álbum: ${PLANTAS[r.hongo].n}`, 3200); x.botica().avisa(); } }
    if (r.escalera) { suena('roca-rompe'); suena('logro', .7); Motor.sacudir(.35); Pinta.chispa(X, Y - 2, ['#fff3c8', '#d8e4ff', '#ffffff'], 26, 80); di('¡La escalera! Tócala para bajar', 3600); } else if (o.k === 'arca') { suena('puerta'); suena('oro'); Pinta.chispa(X, Y - 6, ['#ffd23a', '#fff3a8'], 22, 80); } else if (o.k === 'veta') suena('hielo', .7); else if (o.k === 'relq') { suena('hielo', .7); suena('gloria', .5); Motor.sacudir(.4); Pinta.chispa(X, Y - 10, c, 34, 96); di(r.reliquia ? `¡${RELIQUIAS[r.reliquia].n}! Colócala en Construir, Reliquias` : `Otra ${RELIQUIAS[r.v].n.toLowerCase()}: se hizo cristal`, 4800); } else if (!r.hongo) suena(o.k === 'hueso' ? 'quita' : 'roca-rompe', .6);
    if (p.rotas === NUM_M.pista && p.esc != null && !Aldea.escVista() && !r.escalera) di('Sale aire de debajo de una roca: ahí está la escalera', 4600); if (p.n === MINA.pisos && p.rotas === 1) di('Este es el fondo de la mina. Aquí abajo salen más reliquias', 4200); Pinta.rehaz(); return false;
  }
  // los golpes que faltan, encima de la roca
  const B = $('#pica'); function barra() { const g = golpeando; B.hidden = !g; if (!g) return; B.firstChild.textContent = `${g.n}/${g.de}`; B.lastChild.firstChild.style.transform = `scaleX(${g.n / g.de})`; coloca(); }
  function coloca() { const [a, b] = xy(golpeando.i), [X, Y] = x.aPantalla(a * 16 + 8, b * 16 + 12, golpeando.a); B.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px) translate(-50%,-100%)`; }
  function pasa(dt) { if (!golpeando) return; if ((golpeando.t -= dt) <= 0 || !P() || x.cria().activa) { golpeando = null; return barra(); } coloca(); }
  return { ir, entra, sale, olvida, ascensor, toca, usa, junto, empuja, golpe, pasa, musica, get piso() { return P(); } };
}
