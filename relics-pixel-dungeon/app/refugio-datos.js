/* El refugio, datos y reglas: qué hay, cuánto tarda, qué cuesta y qué se guarda. No dibuja nada (eso es refugio.js).
   Todo se guarda en este aparato (localStorage «relics.refugio»); al conectarlo al juego bastará con mandar S a la cuenta.
   Para probar en local: ?dias=5 (como si faltaras 5 días), ?rapido (600 veces más rápido), ?nuevo (empezar de cero), ?rico (de cero, pero ya arreglado y con dinero). */
const HORA = 36e5, DIA = 24 * HORA, EN_WEB = /\/Juegos_de_Mesa\//.test(location.pathname), PRUEBA = new URLSearchParams(EN_WEB ? '' : location.search), VEL = PRUEBA.has('rapido') ? 600 : 1;
const azar = (a, b) => a + Math.random() * (b - a), uno = l => l[Math.floor(Math.random() * l.length)], entero = (a, b) => Math.floor(azar(a, b + 1));

// criaturas: las mismas de las cartas (el id es el de ANIMACIONES). los colores raros están en tintes.js
const ESPECIES = {
  'rata-albina': { n: 'Rata albina', txt: 'Se acicala diez veces al día y guarda migas en todos los rincones. Si oye la bolsa de bayas, ya está ahí.', huevo: ['#e9e4ee', '#b9a9c9'] },
  cangrejo: { n: 'Cangrejo', txt: 'Camina de lado y pelea de frente. Le encanta que le froten el caparazón.', huevo: ['#f0a08a', '#b8402e'] },
  murcielago: { n: 'Murciélago', txt: 'Duerme de día y da vueltas de noche. Ve poco, pero siempre encuentra tu mano.', huevo: ['#8f7fae', '#4b3a6b'] },
  slime: { n: 'Slime', txt: 'Blando, tibio y muy cariñoso. Deja el suelo brillante, a su manera.', huevo: ['#c2e88a', '#5f9a34'] },
  'gnoll-explorador': { n: 'Gnoll', txt: 'Explorador curioso. Dice que cuida la casa, aunque casi siempre está echando una siesta.', huevo: ['#d9b27a', '#7a5528'] }
};
// vínculo con cada criatura: puntos que pide cada nivel y lo que hace desde entonces
const NIVELES = [{ n: 'recién conocidos', p: 0 }, { n: 'conocidos', p: 15, da: 'te saluda al verte' }, { n: 'amigos', p: 45, da: 'puede seguirte a todas partes' }, { n: 'buenos amigos', p: 90, da: 'hace un truco para ti' }, { n: 'mejores amigos', p: 160, da: 'te trae el doble de rocío de regalo' }, { n: 'inseparables', p: 260, da: 'suelta corazones dorados' }];
const VARIANTE = [{ n: 'normal', p: .78 }, { n: 'raro', p: .18 }, { n: 'rarísimo', p: .04 }];
// plantas: col es su columna en terrain_features.png y en las semillas de items.png
const PLANTAS = {
  sol: { n: 'Hierba solar', col: 3, h: 4, rocio: 5, precio: 2 }, fuego: { n: 'Flor de fuego', col: 1, h: 5, rocio: 6, precio: 3 }, hielo: { n: 'Capullo helado', col: 4, h: 6, rocio: 8, precio: 4 },
  tormenta: { n: 'Enredadera', col: 5, h: 6, rocio: 8, precio: 4 }, real: { n: 'Realeza de mago', col: 7, h: 7, rocio: 9, precio: 5 }, estrella: { n: 'Flor estelar', col: 9, h: 8, rocio: 11, precio: 6 }
};
// adornos: muebles de verdad. La clave es el nombre de su dibujo en ATLAS; w: cuántas casillas ocupa de ancho
const ADORNOS = {
  cama: { n: 'Cama roja', precio: 40 }, cama2: { n: 'Cama de lana', precio: 40 }, libros: { n: 'Librero', precio: 30 }, pociones: { n: 'Pociones', precio: 40 }, reloj: { n: 'Reloj de pie', precio: 45 }, tocador: { n: 'Tocador', precio: 30 },
  sofa: { n: 'Banca larga', precio: 45, w: 2 }, comedor: { n: 'Mesa servida', precio: 45, w: 2 }, mesa: { n: 'Mesa', precio: 30, w: 2 }, silla: { n: 'Sillón', precio: 20 }, mesita: { n: 'Mesita', precio: 15 }, cojin: { n: 'Cojín', precio: 15 },
  horno: { n: 'Horno', precio: 60, luz: 1, humo: 1 }, farol: { n: 'Farol', precio: 30, luz: 1 }, bola: { n: 'Bola de cristal', precio: 70, brillo: '#6fe0ff' }, setaA: { n: 'Seta azul', precio: 35, brillo: '#4ae8d0' }, setaM: { n: 'Seta morada', precio: 35, brillo: '#b070ff' },
  cofre: { n: 'Baúl', precio: 45 }, telescopio: { n: 'Telescopio', precio: 55 }, maceton: { n: 'Maceta', precio: 15, viento: 1 }, arbol: { n: 'Arbolito', precio: 20, viento: 1 }, barril: { n: 'Barril', precio: 15 }, saco: { n: 'Sacos', precio: 10 }
};
// suelos: t = hoja propia del refugio, b = baldosa de una sala del juego
// tierra y rota son con lo que se empieza: feas a propósito, para que den ganas de cambiarlas. No salen en la tienda
const SUELOS = { tierra: { n: 'Tierra', b: 'caves', x: 0, y: 0, fea: 1, precio: 0 }, madera: { n: 'Tablas', t: 'casa', x: 0, y: 80, tira: 3, precio: 25 }, clara: { n: 'Madera clara', t: 'casa', x: 0, y: 48, precio: 40 }, musgo: { n: 'Piedra con musgo', t: 'jardin', x: 0, y: 0, precio: 40 }, piedra: { n: 'Piedra', b: 'prison', x: 0, y: 0, precio: 30 }, azul: { n: 'Baldosa azul', b: 'city', x: 0, y: 0, precio: 60 }, roja: { n: 'Baldosa roja', b: 'city', x: 64, y: 0, precio: 80 } };
// paredes: b = hoja de una sala del juego. libros: con librería, cuadros y ventanas; las demás van lisas. veta: con oro
const PAREDES = { rota: { n: 'Roca pelada', b: 'caves', fea: 1, precio: 0 }, calabozo: { n: 'Piedra de calabozo', b: 'prison', precio: 30 }, gris: { n: 'Ladrillo gris', b: 'sewers', precio: 45 }, rosada: { n: 'Ladrillo rosado', b: 'city', precio: 60 }, jardin: { n: 'Muro con libros', t: 'jardin', libros: 1, precio: 90 }, oro: { n: 'Veta de oro', b: 'caves', veta: 1, precio: 150 } };
const TAPETES = { rosa: { n: 'Alfombra real', p: 'alfombra', precio: 30 }, roja: { n: 'Alfombra redonda', p: 'alfombraR', precio: 40 }, nada: { n: 'Sin alfombra', precio: 0 } };
const HUEVO = 100, CALOR_DIA = 180, LADO = 7, MAX_BICHOS = 10, MAX_GOTAS = 8, CADA_GOTA = 20 * 6e4;

const Refugio = (() => {
  const CL = 'relics.refugio'; let S = null, t = 0;
  const vacio = () => ({
    v: 1, ts: Date.now(), rocio: 20, base: 20, bayas: 3, semillas: { sol: 2, fuego: 1 }, macetas: MUNDO.MACETAS.map(([x, z]) => ({ c: x + 3, f: z + 3, p: null })), nido: { c: MUNDO.NIDO[0] + 3, f: MUNDO.NIDO[1] + 3, h: { id: uno(Object.keys(ESPECIES)), v: 0, ini: Date.now(), dur: 25e3, primero: true } },
    bichos: [], objetos: [], tengo: {}, suelo: 'tierra', suelos: ['tierra'], pared: 'rota', paredes: ['rota'], tapete: 'nada', tapetes: ['nada'], seco: 1, album: {}, sucio: [], limpiar: 0, gotas: [], tg: Date.now(), inicio: [], reliquias: [null, null, null, null], n: 1
  });
  // lo que traía la casa antes del 29-12-2026: quien ya la tenía lo conserva
  const DE_ANTES = () => ({ objetos: [{ k: 'cama', c: 0, f: 0 }, { k: 'libros', c: 3, f: 0 }, { k: 'maceton', c: 6, f: 0 }], tengo: { cama: 1, libros: 1, maceton: 1 }, suelo: 'madera', suelos: ['madera'], tapete: 'rosa', tapetes: ['rosa', 'nada'] });
  /* el refugio recién encontrado: abandonado y hecho un asco. seco: el jardín está muerto hasta que se limpia todo por primera vez.
     f: cuántas veces más rápido se limpia (la primera limpieza cansa menos que la de volver tras una semana) */
  function abandona() {
    const baraja = l => { for (let i = l.length - 1; i > 0; i--) { const j = entero(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; }, pon = (l, ks) => ks.forEach((k, i) => l[i] && S.sucio.push({ k, x: l[i][0] + azar(-.3, .3), z: l[i][1] + azar(-.28, .28), p: 0, f: 2, d: entero(0, 9) }));
    const n = (k, v) => Array(v).fill(k); pon(baraja(casillas().map(([c, f]) => [c - 3, f - 3])), [...n('tela', 9), ...n('escombro', 9), ...n('maleza', 6), ...n('charco', 4)]);
    pon(baraja(MUNDO.campo.filter(([x, z]) => Math.abs(x) <= 7 && Math.abs(z) <= 7 && MUNDO.letra(x, z) !== 'H')), [...n('maleza', 5), ...n('escombro', 3)]); S.limpiar = S.sucio.length;
  }
  const ahora = () => Math.max(Date.now(), S ? S.ts : 0);   // si alguien atrasa el reloj, el tiempo se queda quieto
  const guarda = () => { clearTimeout(t); t = 0; S.ts = ahora(); try { localStorage.setItem(CL, JSON.stringify(S)); } catch { /* lleno o privado: se juega igual */ } }, luego = () => { if (!t) t = setTimeout(guarda, 400); };
  function abre() {
    try { S = PRUEBA.has('nuevo') ? null : JSON.parse(localStorage.getItem(CL)); } catch { S = null; } const nuevo = !S || S.v !== 1; if (nuevo) S = vacio(); if (!S.tapetes) { Object.assign(S, DE_ANTES()); S.rocio += 60; } /* la primera muestra tenía otros adornos */ if (!S.paredes) { S.pared = 'jardin'; S.paredes = ['jardin']; } if (PRUEBA.has('rico')) { S.rocio = 999; S.bayas = 30; S.guia = 1; for (const k in PLANTAS) S.semillas[k] = 5; }
    MUNDO.MACETAS.forEach(([x, z], i) => { const m = S.macetas[i] = S.macetas[i] || { p: null }; m.c = x + 3; m.f = z + 3; }); S.nido.c = MUNDO.NIDO[0] + 3; S.nido.f = MUNDO.NIDO[1] + 3;   // huerto e incubadora tienen su sitio
    S.objetos = S.objetos.filter((o, i) => !PASO.has(o.c + ',' + o.f)); if (nuevo && !PRUEBA.has('rico')) abandona(); else if (nuevo) { Object.assign(S, DE_ANTES(), { pared: 'jardin', paredes: ['jardin'], seco: 0 }); }
    if (!S.nom) { S.nom = 1; const viejos = 'Migas,Queso,Copito,Pinzas,Tenaza,Coral,Noche,Aleteo,Eco,Gelatina,Blup,Gota,Colmillo,Rastro,Trufa'.split(','); S.bichos.forEach(b => { if (viejos.includes(b.n)) b.n = ESPECIES[b.id].n; }); } S.bichos.forEach(b => b.lazo = b.lazo || 0);   // antes el nombre salía al azar
    const d = +PRUEBA.get('dias') || 0; if (d) { const r = d * DIA; S.ts -= r; S.tg -= r; S.macetas.forEach(m => { if (m.p) { m.p.ini -= r; } }); S.bichos.forEach(b => { b.comio -= r; b.ta -= r; }); if (S.nido.h) S.nido.h.ini -= r; }
    if (d || PRUEBA.has('nuevo') || PRUEBA.has('rico')) { ['dias', 'nuevo', 'rico'].forEach(k => PRUEBA.delete(k)); history.replaceState(null, '', location.pathname + (PRUEBA.size ? '?' + PRUEBA : '')); }
    const faltaste = vuelve(); guarda(); return { nuevo, faltaste };
  }
  const PASO = new Set(['0,3', '6,3', '2,6', '3,6', '4,6']);   // las tres puertas de la casa quedan libres
  const ancho = o => o.k && ADORNOS[o.k] ? ADORNOS[o.k].w || 1 : 1, libre = (c, f, sin, w = 1) => c >= 0 && f >= 0 && c + w <= LADO && f < LADO && !(sin !== undefined && (PASO.has(c + ',' + f) || (w > 1 && PASO.has((c + 1) + ',' + f)))) && ![...S.macetas, S.nido, ...S.objetos].some(o => o !== sin && o.f === f && o.c < c + w && c < o.c + ancho(o));
  const casillas = () => { const l = []; for (let f = 0; f < LADO; f++) for (let c = 0; c < LADO; c++) if (libre(c, f)) l.push([c, f]); return l; };

  // por dónde se puede andar en todo el lugar
  const pisa = (c, f) => MUNDO.piso(c - 3, f - 3) && ![...S.macetas, S.nido, ...S.objetos].some(o => o.f === f && o.c <= c && c < o.c + ancho(o));
  /* ---------- faltar varios días: se ensucia, pero no se pierde nada ----------
     Con 2 días son 16 cosas por limpiar y con una semana 44 (unos 10 minutos, contando calmar a las criaturas). Mientras esté sucio no cae rocío.
     Calmarlas pide bayas: la maleza suelta siempre las que hagan falta, para que nadie se quede atascado */
  function vuelve() {
    const d = Math.floor((ahora() - S.ts) / DIA); if (d < 2 || !S.bichos.length) return 0; const n = Math.min(44, 4 + d * 6) - S.sucio.length, l = [...casillas(), ...MUNDO.campo.filter(([x, z]) => 'NT'.includes(MUNDO.letra(x, z)) && pisa(x + 3, z + 3)).map(([x, z]) => [x + 3, z + 3])];
    for (let i = 0; i < n; i++) { const [c, f] = uno(l); S.sucio.push({ k: ['tela', 'maleza', 'charco'][i % 3], x: c - 3 + azar(-.32, .32), z: f - 3 + azar(-.3, .3), p: 0 }); }
    S.limpiar = S.sucio.length; S.bichos.forEach(b => { b.susto = Math.min(3, d - 1); b.animo = Math.min(b.animo, 15); }); S.porMata = Math.ceil(S.bichos.reduce((a, b) => a + b.susto, 0) / Math.max(1, S.sucio.filter(s => s.k === 'maleza').length)); S.macetas.forEach(m => { if (m.p) { m.p.mustia = 3; m.p.ta = 0; } }); S.gotas = []; return d;
  }
  /* ---------- huerto ---------- */
  const planta = (m, k) => { if (m.p || !(S.semillas[k] > 0)) return false; S.semillas[k]--; m.p = { k, ini: ahora(), dur: PLANTAS[k].h * HORA / VEL, riegos: 0, mustia: 0, ta: 0 }; luego(); return true; };
  const crece = p => Math.min(1, (ahora() - p.ini) / p.dur), falta = p => Math.max(0, p.ini + p.dur - ahora());
  // se riega una vez en cada tercio: cada riego quita un 15 % de lo que falta. A la mustia, 3 riegos con un respiro entre uno y otro
  const sed = p => p.mustia ? ahora() - p.ta > 45e3 / Math.min(VEL, 20) : crece(p) < 1 && p.riegos <= Math.floor(crece(p) * 3);
  const riega = p => { if (!sed(p)) return false; if (p.mustia) { p.mustia--; p.ta = ahora(); } else { p.riegos = Math.floor(crece(p) * 3) + 1; p.ini -= falta(p) * .15; } luego(); return true; };
  function cosecha(m) { const p = m.p, P = PLANTAS[p.k]; if (p.mustia || crece(p) < 1) return null; const r = { rocio: P.rocio + entero(0, 1), bayas: 2, semilla: Math.random() < .55 ? p.k : '' , huevo: Math.random() < .12 && !S.nido.h && S.bichos.length < MAX_BICHOS }; S.rocio += r.rocio; S.bayas += r.bayas; if (r.semilla) S.semillas[p.k] = (S.semillas[p.k] || 0) + 1; if (r.huevo) ponHuevo(); m.p = null; luego(); return r; }
  /* ---------- huevos y criaturas ---------- */
  function ponHuevo() { if (S.nido.h || S.bichos.length >= MAX_BICHOS) return false; let x = Math.random(), v = 0; for (; v < 2 && (x -= VARIANTE[v].p) > 0; v++); S.nido.h = { id: uno(Object.keys(ESPECIES)), v, ini: ahora(), dur: azar(24, 48) * HORA / VEL }; luego(); return true; }
  // frotarlo lo adelanta un poco: 3 horas al día como mucho (el primero, el de la guía, no tiene tope). Devuelve false si por hoy ya está
  const tibio = h => !h.primero && !!S.calor && S.calor.d === dia() && S.calor.n >= CALOR_DIA;
  function calor(h, seg) { if (h.primero) h.ini -= 2200 * seg; else { if (!S.calor || S.calor.d !== dia()) S.calor = { d: dia(), n: 0 }; const m = Math.min(4 * seg, CALOR_DIA - S.calor.n); if (m <= 0) return false; S.calor.n += m; h.ini -= m * 6e4 / VEL; } luego(); return true; }
  // soltar una criatura hace sitio; en el álbum se queda para siempre. La última no se va
  function suelta(b) { const i = S.bichos.indexOf(b); if (i < 0 || S.bichos.length < 2) return false; S.bichos.splice(i, 1); S.inicio = S.inicio.filter(u => u !== b.u); S.reliquias = S.reliquias.map(u => u === b.u ? null : u); if (S.sigue === b.u) S.sigue = 0; luego(); return true; }
  function nace() { const h = S.nido.h; if (!h || falta(h) > 0) return null; const e = ESPECIES[h.id], b = { u: S.n++, id: h.id, v: h.v, n: e.n, lazo: 0, comio: ahora() - DIA, animo: 40, ta: ahora(), susto: 0, regalo: '' }; S.bichos.push(b); S.nido.h = null; const cl = b.id + ':' + b.v, nueva = !S.album[cl]; S.album[cl] = S.album[cl] || ahora(); if (S.inicio.length < 3) S.inicio.push(b.u); luego(); return { b, nueva }; }
  const animo = b => Math.max(0, b.animo - (ahora() - b.ta) / DIA * 40), hambre = b => ahora() - b.comio > 20 * HORA / VEL;
  const alegra = (b, n) => { b.animo = Math.min(100, animo(b) + n); b.ta = ahora(); luego(); };
  function come(b) { if (S.bayas < 1 || !(hambre(b) || b.susto)) return false; S.bayas--; b.comio = ahora(); alegra(b, 20); return true; }
  // un regalo al día de cada criatura contenta
  // vínculo: cada clase de cariño tiene un tope al día, para que crezca viniendo seguido y no de golpe
  // al día, por criatura: puntos de cariño por acariciarla y por darle bayas
  const TOPE = { mimo: 20, baya: 8 }, nivel = b => { let n = 0; while (NIVELES[n + 1] && (b.lazo || 0) >= NIVELES[n + 1].p) n++; return n; };
  function quiere(b, n, clase) { if (!b.hoy || b.hoy.d !== dia()) b.hoy = { d: dia() }; const da = Math.min(n, TOPE[clase] - (b.hoy[clase] || 0)); if (da <= 0) return false; b.hoy[clase] = (b.hoy[clase] || 0) + da; const a = nivel(b); b.lazo = (b.lazo || 0) + da; luego(); return nivel(b) > a; }
  const dia = () => { const d = new Date(ahora()); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }, regala = b => !b.susto && !hambre(b) && animo(b) >= 60 && b.regalo !== dia();
  function regalo(b) { if (!regala(b)) return null; b.regalo = dia(); const q = nivel(b) >= 4 ? 12 : 6, k = Math.random() < .35 ? uno(Object.keys(PLANTAS)) : ''; if (k) S.semillas[k] = (S.semillas[k] || 0) + 1; else S.rocio += q; luego(); return k ? { semilla: k } : { rocio: q }; }
  /* ---------- rocío: cae por todo el lugar ---------- */
  const sitioGota = () => { for (;;) { const [x, z] = uno(MUNDO.campo); if (pisa(x + 3, z + 3) && !S.gotas.some(g => Math.hypot(g.x - x, g.z - z) < 1)) return { x: x + azar(-.2, .2), z: z + azar(-.2, .2) }; } };
  function gotea() { if (S.sucio.length) { S.tg = ahora(); return; } const cada = CADA_GOTA / VEL; while (ahora() - S.tg > cada && S.gotas.length < MAX_GOTAS) { S.tg += cada; S.gotas.push(sitioGota()); luego(); } if (S.gotas.length >= MAX_GOTAS) S.tg = ahora(); }
  const paga = n => { if (S.rocio < n) return false; S.rocio -= n; luego(); return true; };
  return { abre, guarda, luego, ahora, libre, pisa, sitioGota, casillas, vuelve, planta, crece, falta, sed, riega, cosecha, ponHuevo, calor, tibio, suelta, nace, animo, hambre, alegra, come, regala, regalo, nivel, quiere, gotea, paga, get S() { return S; },
    // para conectarlo al juego: quién sale en la fogata del inicio y quién sustituye a cada reliquia (null: la reliquia de siempre)
    enInicio: () => S.inicio.map(u => S.bichos.find(b => b.u === u)).filter(Boolean), enReliquias: () => S.reliquias.map(u => S.bichos.find(b => b.u === u) || null) };
})();
