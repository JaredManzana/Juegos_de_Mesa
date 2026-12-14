/* Dueños de la Mazmorra — las reglas. No toca la pantalla: la corre el anfitrión
   (y las pruebas con node). GPLv3. */
(function (raiz) {
'use strict';

const GRUPOS = [
  { n: 'Cloacas', col: '#8a5230', casa: 50 }, { n: 'Prisión', col: '#8fd3f0', casa: 50 },
  { n: 'Cuevas', col: '#d9479a', casa: 100 }, { n: 'Mercado', col: '#ee8a1f', casa: 100 },
  { n: 'Ciudad Enana', col: '#d8362f', casa: 150 }, { n: 'Bóvedas', col: '#f2cf1d', casa: 150 },
  { n: 'Salones Demoníacos', col: '#2a9d4b', casa: 200 }, { n: 'Trono de Yog', col: '#2b52c4', casa: 200 }
];
const calle = (n, c, g, precio, renta, arte) => ({ t: 'calle', n, c, g, precio, renta, arte });
const portal = (n, c, k) => ({ t: 'portal', n, c, precio: 200, arte: 'portal' + k });
const serv = (n, c, arte) => ({ t: 'serv', n, c, precio: 150, arte });
const cofre = () => ({ t: 'cofre', n: 'Cofre', c: 'Cofre', arte: 'cofre' });
const perg = () => ({ t: 'perg', n: 'Pergamino', c: 'Pergamino', arte: 'pergamino' });

const CASILLAS = [
  { t: 'salida', n: 'La Entrada', c: 'Entrada', arte: 'portal0' },
  calle('Nido de Ratas', 'Ratas', 0, 60, [2, 10, 30, 90, 160, 250], 'm_rat'), cofre(),
  calle('Charco de Goo', 'Goo', 0, 60, [4, 20, 60, 180, 320, 450], 'm_goo'),
  { t: 'impuesto', n: 'Cuota del Gremio', c: 'Cuota', monto: 200, arte: 'oro' },
  portal('Portal de las Cloacas', 'Portal I', 0),
  calle('Celda del Esqueleto', 'Celda', 1, 100, [6, 30, 90, 270, 400, 550], 'm_skeleton'), perg(),
  calle('Guarida del Ladrón', 'Guarida', 1, 100, [6, 30, 90, 270, 400, 550], 'm_thief'),
  calle('Torre de Tengu', 'Tengu', 1, 120, [8, 40, 100, 300, 450, 600], 'm_tengu'),
  { t: 'carcel', n: 'Calabozo', c: 'Calabozo', arte: 'jaula' },
  calle('Cueva de Murciélagos', 'Murciélagos', 2, 140, [10, 50, 150, 450, 625, 750], 'm_bat'),
  serv('Depósito de Antorchas', 'Antorchas', 'antorcha'),
  calle('Campamento Gnoll', 'Gnolls', 2, 140, [10, 50, 150, 450, 625, 750], 'm_gnoll'),
  calle('Taller del DM-300', 'DM-300', 2, 160, [12, 60, 180, 500, 700, 900], 'm_dm300'),
  portal('Portal de la Prisión', 'Portal II', 1),
  calle('Herrería del Trol', 'Herrería', 3, 180, [14, 70, 200, 550, 750, 950], 'm_blacksmith'), cofre(),
  calle('Tienda del Mercader', 'Tienda', 3, 180, [14, 70, 200, 550, 750, 950], 'm_shopkeeper'),
  calle('Puesto del Diablillo', 'Diablillo', 3, 200, [16, 80, 220, 600, 800, 1000], 'm_imp'),
  { t: 'fogata', n: 'Fogata', c: 'Fogata', arte: 'antorcha' },
  calle('Torre del Brujo', 'Brujo', 4, 220, [18, 90, 250, 700, 875, 1050], 'm_warlock'), perg(),
  calle('Templo del Monje', 'Monje', 4, 220, [18, 90, 250, 700, 875, 1050], 'm_monk'),
  calle('Salón del Rey Enano', 'Rey Enano', 4, 240, [20, 100, 300, 750, 925, 1100], 'm_king'),
  portal('Portal de las Cuevas', 'Portal III', 2),
  calle('Cripta del Fantasma', 'Fantasma', 5, 260, [22, 110, 330, 800, 975, 1150], 'm_ghost'),
  calle('Cámara del Mímico', 'Mímico', 5, 260, [22, 110, 330, 800, 975, 1150], 'm_mimic'),
  serv('Pozo de Agua', 'Pozo', 'pozo'),
  calle('Fundición del Gólem', 'Gólem', 5, 280, [24, 120, 360, 850, 1025, 1200], 'm_golem'),
  { t: 'preso', n: '¡Guardia!', c: '¡Guardia!', arte: 'm_guard' },
  calle('Pozo de la Súcubo', 'Súcubo', 6, 300, [26, 130, 390, 900, 1100, 1275], 'm_succubus'),
  calle('Nido del Escorpión', 'Escorpión', 6, 300, [26, 130, 390, 900, 1100, 1275], 'm_scorpio'), cofre(),
  calle('Mirador del Ojo', 'Ojo', 6, 320, [28, 150, 450, 1000, 1200, 1400], 'm_eye'),
  portal('Portal de la Ciudad', 'Portal IV', 3), perg(),
  calle('Puño de Yog', 'Puño', 7, 350, [35, 175, 500, 1100, 1300, 1500], 'm_fist'),
  { t: 'impuesto', n: 'Tributo al Rey Rata', c: 'Tributo', monto: 100, arte: 'corona' },
  calle('Trono de Yog', 'Trono', 7, 400, [50, 200, 600, 1400, 1700, 2000], 'm_yog')
];

/* k: tipo; v: valor */
const CARTAS = {
  perg: [
    { x: 'Un hechizo te devuelve a La Entrada. Cobra 200.', k: 'ir', v: 0 },
    { x: 'El dios Yog te llama. Ve a su Trono.', k: 'ir', v: 39 },
    { x: 'El Rey Enano pide verte. Ve a su Salón. Si pasas por La Entrada, cobra 200.', k: 'ir', v: 24 },
    { x: 'Oyes aleteos. Ve a la Cueva de Murciélagos. Si pasas por La Entrada, cobra 200.', k: 'ir', v: 11 },
    { x: 'Runa de teletransporte: ve al portal más cercano. Si tiene dueño, págale el doble.', k: 'portal' },
    { x: 'La runa parpadea: ve al portal más cercano. Si tiene dueño, págale el doble.', k: 'portal' },
    { x: 'Se apagó tu luz. Ve al servicio más cercano (Antorchas o Pozo). Si tiene dueño, paga 10 veces los dados.', k: 'serv' },
    { x: 'Encontraste una bolsa olvidada. La banca te paga 50.', k: 'dar', v: 50 },
    { x: 'Llave del calabozo. Guárdala: te saca de la prisión. Puedes cambiarla o venderla.', k: 'llave' },
    { x: 'Pisaste una trampa de retroceso. Retrocede 3 casillas.', k: 'atras', v: 3 },
    { x: 'El guardia te reconoce. ¡Al calabozo, sin pasar por La Entrada!', k: 'preso' },
    { x: 'Derrumbe: repara tus edificios. 25 por cada puesto y 100 por cada castillo.', k: 'arreglo', v: [25, 100] },
    { x: 'Una rata te robó unas monedas. Paga 15.', k: 'dar', v: -15 },
    { x: 'Ve al Portal de las Cloacas. Si pasas por La Entrada, cobra 200.', k: 'ir', v: 5 },
    { x: 'Invitas la ronda en la taberna. Paga 50 a cada jugador.', k: 'cada', v: -50 },
    { x: 'Vendiste un anillo bien identificado. Cobra 150.', k: 'dar', v: 150 }
  ],
  cofre: [
    { x: 'Encuentras la escalera secreta a La Entrada. Cobra 200.', k: 'ir', v: 0 },
    { x: 'La banca contó mal a tu favor. Cobra 200.', k: 'dar', v: 200 },
    { x: 'La sacerdotisa te curó el veneno. Paga 50.', k: 'dar', v: -50 },
    { x: 'Vendes semillas al mercader. Cobra 50.', k: 'dar', v: 50 },
    { x: 'Llave del calabozo. Guárdala: te saca de la prisión. Puedes cambiarla o venderla.', k: 'llave' },
    { x: 'El cofre era una trampa con alarma. ¡Al calabozo!', k: 'preso' },
    { x: 'Tu fondo de aventuras venció. Cobra 100.', k: 'dar', v: 100 },
    { x: 'El gremio te devuelve parte de la cuota. Cobra 20.', k: 'dar', v: 20 },
    { x: '¡Es tu cumpleaños! Cada jugador te regala 10.', k: 'cada', v: 10 },
    { x: 'Cobras el seguro contra mímicos. Recibe 100.', k: 'dar', v: 100 },
    { x: 'Te mordió un cangrejo gigante. Paga 100 a la enfermería.', k: 'dar', v: -100 },
    { x: 'Clases de magia del viejo varitero. Paga 50.', k: 'dar', v: -50 },
    { x: 'Ayudaste al fantasma triste. Te paga 25.', k: 'dar', v: 25 },
    { x: 'Ratas en las paredes: paga 40 por cada puesto y 115 por cada castillo.', k: 'arreglo', v: [40, 115] },
    { x: 'Segundo puesto en el concurso de disfraces. Cobra 10.', k: 'dar', v: 10 },
    { x: 'Heredaste el saco de un aventurero. Cobra 100.', k: 'dar', v: 100 }
  ]
};

const OPC = { dinero: 1500, subasta: true, minutos: 0, repartir: false, bote: false, doble: false, presoCobra: true, cobrarAMano: false };
const SUBASTA_MS = 12000, SUBASTA_MAS = 8000, DISPUTA_MS = 15000, VOTO_MS = 30000;

const E = m => new Error(m);
const azar = n => Math.random() * n | 0;
const dado = () => 1 + azar(6);
const barajar = a => { for (let i = a.length - 1; i > 0; i--) { const j = azar(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a };
const COMPRABLES = CASILLAS.map((c, i) => c.precio ? i : -1).filter(i => i >= 0);
const delGrupo = g => CASILLAS.map((c, i) => c.g === g ? i : -1).filter(i => i >= 0);
const PORTALES = [5, 15, 25, 35], SERVICIOS = [12, 28];
const hipoteca = sq => CASILLAS[sq].precio / 2;
const levantar = sq => Math.ceil(hipoteca(sq) * 11 / 10);
const interes = sq => Math.ceil(hipoteca(sq) / 10);

function ev(S, o) { o.n = ++S.seq; S.ev.push(o); if (S.ev.length > 60) S.ev.splice(0, S.ev.length - 60) }
function anota(S, t) { S.log.push(t); if (S.log.length > 80) S.log.shift() }
const nom = (S, i) => i == null ? 'la banca' : S.players[i].name;
const vivos = S => S.players.map((p, i) => i).filter(i => !S.players[i].quebrado);

function nueva(jugadores, cfg, now) {
  const S = {
    cfg: { ...OPC, ...cfg }, seq: 0, ev: [], log: [], id: now.toString(36) + azar(1e6),
    players: jugadores.map(j => ({ name: j.name, color: j.color, ficha: j.ficha, bot: !!j.bot, cash: (cfg && cfg.dinero) || OPC.dinero, pos: 0, preso: false, intentos: 0, llaves: [], quebrado: false, on: true })),
    props: {}, casas: 32, castillos: 12, bote: 0,
    turn: 0, turnNo: 1, rolled: false, again: false, dobles: 0, dice: null, fase: 'jugar',
    subasta: null, disputa: null, deudas: [], pendHip: [], cola: [], tratos: [], tratoId: 0, voto: null, cobro: null,
    mazos: { perg: barajar(CARTAS.perg.map((_, i) => i)), cofre: barajar(CARTAS.cofre.map((_, i) => i)) },
    turnAt: now, desde: now, fin: 0, ganador: null, inicio: now
  };
  for (const s of COMPRABLES) S.props[s] = { o: null, h: 0, m: false };
  if (S.cfg.minutos) S.fin = now + S.cfg.minutos * 60000;
  /* quién empieza: cada uno tira; los empatados vuelven a tirar */
  let cand = S.players.map((_, i) => i); const tiradas = [];
  while (cand.length > 1) {
    const r = cand.map(i => ({ p: i, d: [dado(), dado()] }));
    tiradas.push(r);
    const max = Math.max(...r.map(x => x.d[0] + x.d[1]));
    cand = r.filter(x => x.d[0] + x.d[1] === max).map(x => x.p);
  }
  S.turn = cand[0];
  ev(S, { t: 'orden', tiradas, gana: S.turn });
  anota(S, nom(S, S.turn) + ' sacó el número más alto y empieza.');
  if (S.cfg.repartir) {
    const libres = barajar(COMPRABLES.slice());
    for (let k = 0; k < 2; k++) S.players.forEach((p, i) => { const s = libres.pop(); if (s != null) { S.props[s].o = i; p.cash -= CASILLAS[s].precio; ev(S, { t: 'compra', p: i, sq: s, como: 'reparto', monto: CASILLAS[s].precio }) } });
    anota(S, 'Se repartieron 2 propiedades a cada uno y cada quien pagó las suyas.');
  }
  return S;
}

/* ---------- consultas ---------- */
const dueño = (S, sq) => S.props[sq] ? S.props[sq].o : null;
const tieneGrupo = (S, i, g) => delGrupo(g).every(s => S.props[s].o === i);
const edificiosEnGrupo = (S, g) => delGrupo(g).some(s => S.props[s].h > 0);
const cuenta = (S, i, lista) => lista.filter(s => S.props[s].o === i).length;

function renta(S, sq, dados, especial) {
  const c = CASILLAS[sq], p = S.props[sq];
  if (!p || p.o == null || p.m) return 0;
  if (c.t === 'portal') return 25 * Math.pow(2, cuenta(S, p.o, PORTALES) - 1) * (especial === 'doble' ? 2 : 1);
  if (c.t === 'serv') return dados * (especial === 'diez' ? 10 : cuenta(S, p.o, SERVICIOS) === 2 ? 10 : 4);
  if (p.h) return c.renta[p.h];
  return c.renta[0] * (tieneGrupo(S, p.o, c.g) ? 2 : 1);
}
function patrimonio(S, i) {
  let t = S.players[i].cash;
  for (const s of COMPRABLES) { const p = S.props[s]; if (p.o !== i) continue; t += p.m ? hipoteca(s) : CASILLAS[s].precio; if (p.h) t += p.h * GRUPOS[CASILLAS[s].g].casa }
  return t;
}
function puedeEdificar(S, i, sq) {
  const c = CASILLAS[sq], p = S.props[sq];
  if (!c || c.t !== 'calle') return 'Ahí no se puede edificar.';
  if (p.o !== i) return 'No es tuya.';
  if (!tieneGrupo(S, i, c.g)) return 'Necesitas todo el color.';
  if (delGrupo(c.g).some(s => S.props[s].m)) return 'Hay una hipotecada en ese color.';
  if (p.h >= 5) return 'Ya tiene castillo.';
  if (p.h > Math.min(...delGrupo(c.g).map(s => S.props[s].h))) return 'Edifica parejo: primero en las otras del color.';
  if (p.h < 4 && S.casas < 1) return 'La banca ya no tiene puestos.';
  if (p.h === 4 && S.castillos < 1) return 'La banca ya no tiene castillos.';
  if (S.players[i].cash < GRUPOS[c.g].casa) return 'No te alcanza.';
  return '';
}
function puedeVender(S, i, sq) {
  const c = CASILLAS[sq], p = S.props[sq];
  if (!p || p.o !== i || !p.h) return 'No hay edificios tuyos ahí.';
  if (p.h < Math.max(...delGrupo(c.g).map(s => S.props[s].h))) return 'Vende parejo: primero en las que tienen más.';
  if (p.h === 5 && S.casas < 4) return 'La banca no tiene 4 puestos para devolverte: usa «Vender todo el color».';
  return '';
}
function puedeHipotecar(S, i, sq) {
  const c = CASILLAS[sq], p = S.props[sq];
  if (!p || p.o !== i) return 'No es tuya.';
  if (p.m) return 'Ya está hipotecada.';
  if (c.t === 'calle' && edificiosEnGrupo(S, c.g)) return 'Primero vende los edificios de ese color.';
  return '';
}
const esCambiable = (S, sq) => !(CASILLAS[sq].t === 'calle' && edificiosEnGrupo(S, CASILLAS[sq].g));

/* quién tiene que hacer algo ahora */
function esperando(S) {
  if (S.fase === 'fin') return [];
  if (S.disputa) return S.disputa.faltan.slice();
  if (S.subasta) return S.subasta.quienes.filter(i => !S.subasta.fuera.includes(i) && i !== S.subasta.quien);
  if (S.deudas.length) return [...new Set(S.deudas.map(d => d.p))];
  if (S.pendHip.length) return [S.pendHip[0].p];
  return [S.turn];
}

/* ---------- dinero ---------- */
function paga(S, de, a, monto, porque) {
  if (de != null) S.players[de].cash -= monto;
  if (a != null) S.players[a].cash += monto;
  else if (de != null && S.cfg.bote && porque !== 'compra' && porque !== 'edificio' && porque !== 'hipoteca' && porque !== 'subasta') S.bote += monto;
  ev(S, { t: 'plata', de, a, monto, porque });
}
function cobra(S, de, a, monto, porque, luego) {
  if (monto <= 0) return;
  if (S.players[de].quebrado) return;
  if (S.players[de].cash >= monto) { paga(S, de, a, monto, porque); return true }
  S.deudas.push({ p: de, a, monto, porque, luego });
  anota(S, nom(S, de) + ' debe ' + monto + ' a ' + nom(S, a) + ' y tiene que juntar el dinero.');
  return false;
}

/* ---------- movimiento ---------- */
function mueve(S, i, a, o = {}) {
  const p = S.players[i], de = p.pos;
  const atras = !!o.atras;
  const cruza = !atras && (a < de || (a === de && o.vuelta));
  p.pos = a;
  ev(S, { t: 'mover', p: i, de, a, atras });
  if (cruza && !o.sinCobrar) {
    const m = a === 0 && S.cfg.doble ? 400 : 200;
    paga(S, null, i, m, 'entrada');
    anota(S, p.name + ' pasó por La Entrada y cobró ' + m + '.');
  }
}
function alCalabozo(S, i, porque) {
  const p = S.players[i];
  ev(S, { t: 'preso', p: i, de: p.pos });
  p.pos = 10; p.preso = true; p.intentos = 0;
  if (i === S.turn) S.again = false;
  anota(S, p.name + ' fue al calabozo' + (porque ? ' ' + porque : '') + '.');
}
function cae(S, i, dados, especial) {
  const p = S.players[i], sq = p.pos, c = CASILLAS[sq];
  if (c.precio) {
    const pr = S.props[sq];
    if (pr.o == null) { S.fase = 'comprar'; return }
    if (pr.o === i || pr.m) { if (pr.m && pr.o !== i) anota(S, c.n + ' está hipotecada: no se paga.'); return }
    if (!S.cfg.presoCobra && S.players[pr.o].preso) { anota(S, nom(S, pr.o) + ' está preso y no cobra.'); return }
    let d = dados;
    if (especial === 'diez') { const t = [dado(), dado()]; ev(S, { t: 'dados', p: i, d: t, extra: true }); d = t[0] + t[1] }
    const m = renta(S, sq, d, especial);
    if (S.cfg.cobrarAMano) { S.cobro = { de: i, a: pr.o, monto: m, sq }; return }
    anota(S, p.name + ' paga ' + m + ' a ' + nom(S, pr.o) + ' por ' + c.n + '.');
    ev(S, { t: 'alquiler', de: i, a: pr.o, monto: m, sq });
    cobra(S, i, pr.o, m, 'alquiler');
    return;
  }
  if (c.t === 'impuesto') { anota(S, p.name + ' paga ' + c.monto + ': ' + c.n + '.'); cobra(S, i, null, c.monto, 'impuesto') }
  else if (c.t === 'preso') alCalabozo(S, i, 'por el guardia');
  else if (c.t === 'fogata') { if (S.cfg.bote && S.bote) { const b = S.bote; S.bote = 0; paga(S, null, i, b, 'bote'); anota(S, p.name + ' se lleva el bote de la fogata: ' + b + '.') } }
  else if (c.t === 'perg' || c.t === 'cofre') carta(S, i, c.t, dados);
}
function carta(S, i, mazo, dados) {
  const m = S.mazos[mazo], id = m.shift(), c = CARTAS[mazo][id], p = S.players[i];
  ev(S, { t: 'carta', p: i, mazo, id });
  anota(S, p.name + ' saca: ' + c.x);
  if (c.k === 'llave') { p.llaves.push({ mazo, id }); return }
  m.push(id);
  if (c.k === 'dar') { if (c.v > 0) paga(S, null, i, c.v, 'carta'); else cobra(S, i, null, -c.v, 'carta') }
  else if (c.k === 'ir') { mueve(S, i, c.v); cae(S, i, dados) }
  else if (c.k === 'atras') { mueve(S, i, (p.pos + 40 - c.v) % 40, { atras: true }); cae(S, i, dados) }
  else if (c.k === 'preso') alCalabozo(S, i, 'por una carta');
  else if (c.k === 'portal' || c.k === 'serv') {
    const lista = c.k === 'portal' ? PORTALES : SERVICIOS;
    mueve(S, i, lista.find(s => s > p.pos) ?? lista[0]);
    cae(S, i, dados, c.k === 'portal' ? 'doble' : 'diez');
  } else if (c.k === 'cada') {
    for (const j of vivos(S)) if (j !== i) { if (c.v > 0) cobra(S, j, i, c.v, 'carta'); else cobra(S, i, j, -c.v, 'carta') }
  } else if (c.k === 'arreglo') {
    let t = 0; for (const s of COMPRABLES) { const pr = S.props[s]; if (pr.o === i && pr.h) t += pr.h === 5 ? c.v[1] : pr.h * c.v[0] }
    if (t) cobra(S, i, null, t, 'carta'); else anota(S, p.name + ' no tiene edificios: no paga.');
  }
}

function tirar(S, i) {
  const p = S.players[i];
  if (S.cobro) { anota(S, nom(S, S.cobro.a) + ' no pidió su alquiler a tiempo y lo pierde.'); S.cobro = null }
  const d = [dado(), dado()], suma = d[0] + d[1], doble = d[0] === d[1];
  S.dice = d; S.rolled = true; S.again = false;
  ev(S, { t: 'dados', p: i, d });
  if (p.preso) {
    if (doble) { p.preso = false; p.intentos = 0; ev(S, { t: 'libre', p: i }); anota(S, p.name + ' sacó dobles y sale del calabozo.') }
    else {
      p.intentos++;
      if (p.intentos < 3) { anota(S, p.name + ' no sacó dobles. Intento ' + p.intentos + ' de 3.'); return }
      anota(S, p.name + ' falló 3 veces: paga 50 y sale.');
      p.preso = false; p.intentos = 0; ev(S, { t: 'libre', p: i });
      if (!cobra(S, i, null, 50, 'multa', { pasos: suma })) return;
    }
    avanza(S, i, suma); return;
  }
  if (doble) {
    S.dobles++;
    if (S.dobles === 3) return alCalabozo(S, i, 'por sacar dobles tres veces seguidas');
    S.again = true;
  }
  anota(S, p.name + ' sacó ' + d[0] + ' y ' + d[1] + (doble ? ' (dobles: repite).' : '.'));
  avanza(S, i, suma);
}
function avanza(S, i, n) { const p = S.players[i]; mueve(S, i, (p.pos + n) % 40); cae(S, i, n) }

/* ---------- subastas ---------- */
function subastar(S, o, now) {
  const quienes = o.quienes || vivos(S);
  S.subasta = { tipo: o.tipo || 'prop', sq: o.sq, lotes: o.lotes, min: o.min || 1, puja: 0, quien: null, fuera: [], quienes, fin: now + SUBASTA_MS, id: S.seq };
  ev(S, { t: 'subasta', sq: o.sq, tipo: S.subasta.tipo });
  anota(S, o.tipo ? 'Subasta por un ' + (o.tipo === 'casa' ? 'puesto' : 'castillo') + '.' : 'Se subasta ' + CASILLAS[o.sq].n + '.');
}
function cierraSubasta(S) {
  const a = S.subasta; S.subasta = null;
  if (a.quien == null) { anota(S, 'Nadie pujó.'); ev(S, { t: 'martillo', quien: null }); return }
  const i = a.quien;
  ev(S, { t: 'martillo', quien: i, puja: a.puja, sq: a.sq });
  if (a.tipo === 'prop') {
    paga(S, i, null, a.puja, 'subasta'); S.props[a.sq].o = i; ev(S, { t: 'compra', p: i, sq: a.sq, como: 'subasta', monto: a.puja });
    anota(S, nom(S, i) + ' gana la subasta de ' + CASILLAS[a.sq].n + ' con ' + a.puja + '.');
  } else {
    const sq = a.lotes[i];
    paga(S, i, null, a.puja, 'edificio'); ponEdificio(S, sq);
    anota(S, nom(S, i) + ' gana el edificio con ' + a.puja + ' y lo pone en ' + CASILLAS[sq].n + '.');
  }
}
function revisaSubasta(S) {
  const a = S.subasta; if (!a) return;
  const quedan = a.quienes.filter(i => !a.fuera.includes(i) && !S.players[i].quebrado);
  if (!quedan.length || (quedan.length === 1 && quedan[0] === a.quien)) cierraSubasta(S);
}
function ponEdificio(S, sq) {
  const p = S.props[sq];
  if (p.h === 4) { S.castillos--; S.casas += 4 } else S.casas--;
  p.h++;
  ev(S, { t: 'edificio', sq, h: p.h, p: p.o });
}

/* ---------- quiebra ---------- */
function quiebra(S, i, now) {
  const p = S.players[i];
  const d = S.deudas.find(x => x.p === i);
  let a = d && d.a != null && !S.players[d.a].quebrado ? d.a : null;
  /* los edificios vuelven a la banca a mitad de precio */
  for (const s of COMPRABLES) { const pr = S.props[s]; if (pr.o !== i || !pr.h) continue;
    p.cash += pr.h * GRUPOS[CASILLAS[s].g].casa / 2;
    if (pr.h === 5) S.castillos++; else S.casas += pr.h; pr.h = 0 }
  ev(S, { t: 'quiebra', p: i, a });
  anota(S, p.name + ' quebró' + (a != null ? ' y le deja todo a ' + nom(S, a) : ' y sus propiedades vuelven a la banca') + '.');
  if (a != null) {
    if (p.cash > 0) paga(S, i, a, p.cash, 'quiebra');
    S.players[a].llaves.push(...p.llaves);
  } else for (const k of p.llaves) S.mazos[k.mazo].push(k.id);
  p.llaves = []; p.cash = 0; p.quebrado = true; p.preso = false;
  S.deudas = S.deudas.filter(x => x.p !== i);
  for (const x of S.deudas) if (x.a === i) x.a = null;
  S.pendHip = S.pendHip.filter(x => x.p !== i);
  S.tratos = S.tratos.filter(t => t.de !== i && t.para !== i);
  if (S.cobro && (S.cobro.de === i || S.cobro.a === i)) S.cobro = null;
  if (S.disputa) { S.disputa.faltan = S.disputa.faltan.filter(x => x !== i); delete S.disputa.lotes[i]; if (S.disputa.de === i) S.disputa = null }
  if (S.subasta) { if (S.subasta.quien === i) { S.subasta.quien = null; S.subasta.puja = 0; S.subasta.fuera = []; S.subasta.fin = now + SUBASTA_MS } S.subasta.quienes = S.subasta.quienes.filter(x => x !== i) }
  for (const s of COMPRABLES) { const pr = S.props[s]; if (pr.o !== i) continue;
    pr.o = a;
    if (a != null) { if (pr.m) S.pendHip.push({ p: a, sq: s }) } else { pr.m = false; if (vivos(S).length > 1) S.cola.push(s) } }
}

/* ---------- después de cada jugada ---------- */
function pasaTurno(S, now) {
  if (S.fin && now >= S.fin) return termina(S, 'Se acabó el tiempo.');
  if (S.cobro && S.cobro.a === S.turn) S.cobro = null;
  let j = S.turn; do { j = (j + 1) % S.players.length } while (S.players[j].quebrado);
  S.turn = j; S.turnNo++; S.rolled = false; S.again = false; S.dobles = 0; S.dice = null; S.fase = 'jugar'; S.voto = null; S.turnAt = now;
  ev(S, { t: 'turno', p: j });
}
function termina(S, porque) {
  const v = vivos(S).sort((a, b) => patrimonio(S, b) - patrimonio(S, a));
  S.ganador = v[0]; S.fase = 'fin'; S.subasta = null; S.disputa = null; S.deudas = []; S.pendHip = []; S.voto = null; S.cobro = null; S.tratos = [];
  anota(S, porque + ' ¡Gana ' + nom(S, v[0]) + '!');
  ev(S, { t: 'gana', p: v[0] });
}
function ordena(S, now) {
  if (S.fase === 'fin') return;
  let hubo = true;
  while (hubo) {
    hubo = false;
    for (let k = 0; k < S.deudas.length; k++) {
      const d = S.deudas[k];
      if (S.players[d.p].cash >= d.monto) {
        S.deudas.splice(k, 1); paga(S, d.p, d.a, d.monto, d.porque); anota(S, nom(S, d.p) + ' pagó su deuda.');
        if (d.luego && d.luego.pasos) avanza(S, d.p, d.luego.pasos);
        hubo = true; break;
      }
    }
  }
  if (vivos(S).length < 2) return termina(S, 'Solo queda un dueño.');
  if (!S.subasta && S.cola.length && !S.deudas.length) subastar(S, { sq: S.cola.shift() }, now);
  if (S.players[S.turn].quebrado) { if (S.fase === 'comprar') S.fase = 'jugar'; if (!S.subasta && !S.cola.length && !S.deudas.length && !S.pendHip.length) pasaTurno(S, now) }
  const clave = S.turnNo + ':' + S.fase + ':' + (S.subasta ? 's' : '') + (S.disputa ? 'd' : '') + ':' + esperando(S).join(',');
  if (clave !== S.clave) { S.clave = clave; S.desde = now }
}

/* ---------- las jugadas ---------- */
function jugada(S, i, a, now) {
  const p = S.players[i];
  if (!p || p.quebrado) throw E('Ya no estás en la partida.');
  if (S.fase === 'fin') throw E('La partida terminó.');
  const libre = !S.subasta && !S.deudas.length && !S.pendHip.length && !S.disputa && !S.cola.length;
  const miTurno = () => { if (S.turn !== i) throw E('No es tu turno.') };
  const sq = a.sq | 0;
  switch (a.t) {
    case 'tirar':
      miTurno(); if (!libre || S.fase !== 'jugar' || (S.rolled && !S.again)) throw E('Ahora no se puede tirar.');
      tirar(S, i); break;
    case 'pagarMulta': case 'usarLlave':
      miTurno(); if (!p.preso || S.rolled || !libre) throw E('Ahora no.');
      if (a.t === 'usarLlave') { const k = p.llaves.shift(); if (!k) throw E('No tienes llave.'); S.mazos[k.mazo].push(k.id); anota(S, p.name + ' usó una llave.') }
      else { if (p.cash < 50) throw E('No te alcanza.'); paga(S, i, null, 50, 'multa'); anota(S, p.name + ' pagó 50 para salir.') }
      p.preso = false; p.intentos = 0; ev(S, { t: 'libre', p: i }); break;
    case 'comprar': {
      miTurno(); if (S.fase !== 'comprar') throw E('No hay nada que comprar.');
      const s = p.pos, c = CASILLAS[s]; if (p.cash < c.precio) throw E('No te alcanza. Hipoteca algo o manda a subasta.');
      paga(S, i, null, c.precio, 'compra'); S.props[s].o = i; S.fase = 'jugar';
      ev(S, { t: 'compra', p: i, sq: s, como: 'compra', monto: c.precio }); anota(S, p.name + ' compró ' + c.n + ' por ' + c.precio + '.'); break;
    }
    case 'noComprar':
      miTurno(); if (S.fase !== 'comprar' || S.subasta) throw E('Ahora no.');
      S.fase = 'jugar';
      if (S.cfg.subasta) subastar(S, { sq: p.pos }, now); else anota(S, p.name + ' no compró ' + CASILLAS[p.pos].n + '.');
      break;
    case 'terminar':
      miTurno(); if (!libre || S.fase !== 'jugar' || !S.rolled || S.again) throw E('Todavía no puedes terminar.');
      pasaTurno(S, now); break;
    case 'pujar': {
      const s = S.subasta; if (!s) throw E('No hay subasta.');
      if (!s.quienes.includes(i) || s.fuera.includes(i)) throw E('Ya te retiraste.');
      const m = a.monto | 0;
      if (m < Math.max(s.puja + 1, s.min)) throw E('La puja tiene que subir.');
      if (m > p.cash) throw E('No tienes tanto. Puedes hipotecar para juntar.');
      s.puja = m; s.quien = i; s.fin = Math.max(s.fin, now + SUBASTA_MAS);
      ev(S, { t: 'puja', p: i, monto: m }); revisaSubasta(S); break;
    }
    case 'retirarse': {
      const s = S.subasta; if (!s) throw E('No hay subasta.');
      if (s.quien === i) throw E('Vas ganando.');
      if (!s.fuera.includes(i)) s.fuera.push(i);
      revisaSubasta(S); break;
    }
    case 'edificar': {
      if (S.subasta || S.disputa) throw E('Espera a que termine la subasta.');
      if (S.deudas.length) throw E('Primero hay que pagar la deuda.');
      const mal = puedeEdificar(S, i, sq); if (mal) throw E(mal);
      const tipo = S.props[sq].h === 4 ? 'castillo' : 'casa', quedan = tipo === 'casa' ? S.casas : S.castillos;
      const otros = vivos(S).filter(j => j !== i && COMPRABLES.some(s => CASILLAS[s].t === 'calle' && !puedeEdificar(S, j, s) && (S.props[s].h === 4) === (tipo === 'castillo')));
      if (otros.length && quedan <= otros.length) {
        S.disputa = { tipo, de: i, faltan: otros, lotes: { [i]: sq }, fin: now + DISPUTA_MS };
        anota(S, 'Quedan pocos: ' + p.name + ' quiere construir. ¿Alguien más?');
      } else { paga(S, i, null, GRUPOS[CASILLAS[sq].g].casa, 'edificio'); ponEdificio(S, sq); anota(S, p.name + ' construyó en ' + CASILLAS[sq].n + '.') }
      break;
    }
    case 'disputaSi': case 'disputaNo': {
      const d = S.disputa; if (!d || !d.faltan.includes(i)) throw E('No hay nada que responder.');
      if (a.t === 'disputaSi') { if (puedeEdificar(S, i, sq) || (S.props[sq].h === 4) !== (d.tipo === 'castillo')) throw E('Ahí no puedes.'); d.lotes[i] = sq }
      d.faltan = d.faltan.filter(x => x !== i);
      if (!d.faltan.length) cierraDisputa(S, now);
      break;
    }
    case 'vender': {
      if (S.disputa || S.subasta?.tipo === 'casa' || S.subasta?.tipo === 'castillo') throw E('Espera a que termine la subasta.');
      const mal = puedeVender(S, i, sq); if (mal) throw E(mal);
      const pr = S.props[sq];
      if (pr.h === 5) { S.castillos++; S.casas -= 4 } else S.casas++;
      pr.h--; paga(S, null, i, GRUPOS[CASILLAS[sq].g].casa / 2, 'venta');
      ev(S, { t: 'edificio', sq, h: pr.h, p: i, venta: true }); break;
    }
    case 'venderTodo': {
      const c = CASILLAS[sq]; if (!c || c.t !== 'calle' || !tieneGrupo(S, i, c.g) || !edificiosEnGrupo(S, c.g)) throw E('No hay edificios.');
      if (S.disputa || (S.subasta && S.subasta.tipo !== 'prop')) throw E('Espera a que termine la subasta.');
      let t = 0; for (const s of delGrupo(c.g)) { const pr = S.props[s]; t += pr.h * GRUPOS[c.g].casa / 2; if (pr.h === 5) S.castillos++; else S.casas += pr.h; pr.h = 0; ev(S, { t: 'edificio', sq: s, h: 0, p: i, venta: true }) }
      paga(S, null, i, t, 'venta'); anota(S, p.name + ' vendió todo lo de ' + GRUPOS[c.g].n + ' por ' + t + '.'); break;
    }
    case 'hipotecar': {
      const mal = puedeHipotecar(S, i, sq); if (mal) throw E(mal);
      if (S.subasta && S.subasta.sq === sq) throw E('Está en subasta.');
      S.props[sq].m = true; paga(S, null, i, hipoteca(sq), 'hipoteca'); ev(S, { t: 'hipoteca', sq, si: true, p: i });
      anota(S, p.name + ' hipotecó ' + CASILLAS[sq].n + '.'); break;
    }
    case 'levantar': {
      const pr = S.props[sq]; if (!pr || pr.o !== i || !pr.m) throw E('No está hipotecada.');
      if (S.pendHip.some(x => x.sq === sq)) throw E('Responde primero el aviso de esa hipoteca.');
      if (p.cash < levantar(sq)) throw E('No te alcanza: cuesta ' + levantar(sq) + '.');
      pr.m = false; paga(S, i, null, levantar(sq), 'hipoteca'); ev(S, { t: 'hipoteca', sq, si: false, p: i });
      anota(S, p.name + ' levantó la hipoteca de ' + CASILLAS[sq].n + '.'); break;
    }
    case 'hipQuedar': case 'hipLevantar': {
      const k = S.pendHip.findIndex(x => x.p === i && x.sq === sq); if (k < 0) throw E('No hay nada pendiente.');
      S.pendHip.splice(k, 1);
      if (a.t === 'hipLevantar') { if (p.cash < levantar(sq)) { S.pendHip.splice(k, 0, { p: i, sq }); throw E('No te alcanza.') } S.props[sq].m = false; paga(S, i, null, levantar(sq), 'hipoteca'); ev(S, { t: 'hipoteca', sq, si: false, p: i }) }
      else cobra(S, i, null, interes(sq), 'interés');
      break;
    }
    case 'cobrar': {
      const c = S.cobro; if (!c || c.a !== i) throw E('No hay alquiler que cobrar.');
      S.cobro = null; anota(S, p.name + ' cobra ' + c.monto + ' a ' + nom(S, c.de) + '.');
      ev(S, { t: 'alquiler', de: c.de, a: i, monto: c.monto, sq: c.sq }); cobra(S, c.de, i, c.monto, 'alquiler'); break;
    }
    case 'ofrecer': {
      const j = a.para | 0, o = S.players[j]; if (!o || o.quebrado || j === i) throw E('Elige a otro jugador.');
      const lado = x => ({ plata: Math.max(0, x?.plata | 0), props: [...new Set((x?.props || []).map(v => v | 0))], llaves: Math.max(0, x?.llaves | 0) });
      const t = { id: ++S.tratoId, de: i, para: j, da: lado(a.da), pide: lado(a.pide) };
      const mal = revisaTrato(S, t); if (mal) throw E(mal);
      S.tratos = S.tratos.filter(x => !(x.de === i && x.para === j));
      S.tratos.push(t); ev(S, { t: 'oferta', de: i, para: j }); anota(S, p.name + ' le propone un trato a ' + o.name + '.'); break;
    }
    case 'rechazar': case 'aceptar': {
      const k = S.tratos.findIndex(x => x.id === (a.id | 0)); if (k < 0) throw E('Ese trato ya no existe.');
      const t = S.tratos[k];
      if (a.t === 'rechazar') { if (t.para !== i && t.de !== i) throw E('No es tu trato.'); S.tratos.splice(k, 1); anota(S, p.name + (t.de === i ? ' retiró su oferta.' : ' rechazó el trato.')); break }
      if (t.para !== i) throw E('No es para ti.');
      if (S.subasta && [...t.da.props, ...t.pide.props].includes(S.subasta.sq)) throw E('Está en subasta.');
      if (S.disputa) throw E('Espera a que se resuelva la construcción.');
      const mal = revisaTrato(S, t); if (mal) { S.tratos.splice(k, 1); throw E(mal) }
      S.tratos.splice(k, 1); haceTrato(S, t); break;
    }
    case 'quebrar':
      quiebra(S, i, now); break;
    default: throw E('Jugada desconocida.');
  }
  ordena(S, now);
}
function revisaTrato(S, t) {
  const lados = [[t.de, t.da], [t.para, t.pide]];
  for (const [q, l] of lados) {
    if (l.plata > S.players[q].cash) return nom(S, q) + ' no tiene tanto dinero.';
    if (l.llaves > S.players[q].llaves.length) return nom(S, q) + ' no tiene esa llave.';
    for (const s of l.props) {
      if (!S.props[s] || S.props[s].o !== q) return 'Esa propiedad ya cambió de dueño.';
      if (!esCambiable(S, s)) return 'Hay que vender los edificios de ese color antes de cambiarla.';
    }
  }
  if (lados.every(([, l]) => !l.plata && !l.props.length && !l.llaves)) return 'El trato está vacío.';
  return '';
}
function haceTrato(S, t) {
  const pasa = (de, a, l) => {
    if (l.plata) paga(S, de, a, l.plata, 'trato');
    for (let k = 0; k < l.llaves; k++) S.players[a].llaves.push(S.players[de].llaves.shift());
    for (const s of l.props) { S.props[s].o = a; ev(S, { t: 'compra', p: a, sq: s, como: 'trato' }); S.pendHip = S.pendHip.filter(x => x.sq !== s); if (S.props[s].m) S.pendHip.push({ p: a, sq: s }) }
  };
  pasa(t.de, t.para, t.da); pasa(t.para, t.de, t.pide);
  if (S.cobro) S.cobro = null;
  anota(S, nom(S, t.de) + ' y ' + nom(S, t.para) + ' cerraron un trato.');
  ev(S, { t: 'trato', de: t.de, para: t.para, da: t.da, pide: t.pide });
}
function cierraDisputa(S, now) {
  const d = S.disputa; S.disputa = null;
  const ids = Object.keys(d.lotes).map(Number).filter(j => { const s = d.lotes[j]; return !puedeEdificar(S, j, s) && (S.props[s].h === 4) === (d.tipo === 'castillo') });
  if (!ids.length) return;
  if (ids.length === 1) { const j = ids[0], s = d.lotes[j]; paga(S, j, null, GRUPOS[CASILLAS[s].g].casa, 'edificio'); ponEdificio(S, s); anota(S, nom(S, j) + ' construyó en ' + CASILLAS[s].n + '.'); return }
  subastar(S, { tipo: d.tipo, quienes: ids, lotes: d.lotes, sq: d.lotes[ids[0]], min: Math.min(...ids.map(j => GRUPOS[CASILLAS[d.lotes[j]].g].casa)) }, now);
}

/* relojes: la llama el anfitrión cada medio segundo; devuelve true si algo cambió */
function reloj(S, now) {
  if (S.fase === 'fin') return false;
  if (S.disputa && now >= S.disputa.fin) { S.disputa.faltan = []; cierraDisputa(S, now); ordena(S, now); return true }
  if (S.subasta && now >= S.subasta.fin) { cierraSubasta(S); ordena(S, now); return true }
  if (S.voto && now >= S.voto.fin) { S.voto = null; anota(S, 'La votación se venció.'); return true }
  return false;
}

/* ---------- jugador automático (bots y turnos saltados) ---------- */
function ofreceValor(S, i, l) {
  let v = l.plata + l.llaves * 40;
  for (const s of l.props) {
    const c = CASILLAS[s]; let x = c.precio * (S.props[s].m ? .5 : 1);
    if (c.t === 'calle') { const otros = delGrupo(c.g).filter(o => o !== s); if (otros.every(o => S.props[o].o === i)) x *= 3; else if (otros.some(o => S.props[o].o === i)) x *= 1.4 }
    v += x;
  }
  return v;
}
function juntar(S, i) {
  const mias = COMPRABLES.filter(s => S.props[s].o === i);
  const suelta = mias.filter(s => !puedeHipotecar(S, i, s)).sort((a, b) => (CASILLAS[a].t === 'calle' && tieneGrupo(S, i, CASILLAS[a].g)) - (CASILLAS[b].t === 'calle' && tieneGrupo(S, i, CASILLAS[b].g)) || CASILLAS[a].precio - CASILLAS[b].precio);
  if (suelta.length) return { t: 'hipotecar', sq: suelta[0] };
  const conCasa = mias.filter(s => S.props[s].h && !puedeVender(S, i, s));
  if (conCasa.length) return { t: 'vender', sq: conCasa[0] };
  const atascada = mias.find(s => S.props[s].h);
  if (atascada != null) return { t: 'venderTodo', sq: atascada };
  return null;
}
/* devuelve la jugada que haría el bot i, o null. soloTurno: solo lo obligatorio (turno saltado) */
function bot(S, i, soloTurno) {
  const p = S.players[i];
  if (S.fase === 'fin' || p.quebrado) return null;
  if (S.disputa) {
    if (!S.disputa.faltan.includes(i)) return null;
    const s = COMPRABLES.find(x => CASILLAS[x].t === 'calle' && !puedeEdificar(S, i, x) && (S.props[x].h === 4) === (S.disputa.tipo === 'castillo'));
    return !soloTurno && s != null && p.cash > 600 ? { t: 'disputaSi', sq: s } : { t: 'disputaNo' };
  }
  const trato = !soloTurno && S.tratos.find(t => t.para === i);
  if (trato) return ofreceValor(S, i, trato.da) >= ofreceValor(S, i, trato.pide) * 1.25 && !revisaTrato(S, trato) && !S.subasta ? { t: 'aceptar', id: trato.id } : { t: 'rechazar', id: trato.id };
  if (S.cobro && S.cobro.a === i && !soloTurno) return { t: 'cobrar' };
  if (S.subasta) {
    const a = S.subasta;
    if (!a.quienes.includes(i) || a.fuera.includes(i) || a.quien === i) return null;
    if (soloTurno) return { t: 'retirarse' };
    let tope;
    if (a.tipo === 'prop') { tope = ofreceValor(S, i, { plata: 0, props: [a.sq], llaves: 0 }) * (.7 + ((i * 7 + a.sq) % 5) / 10); tope = Math.min(tope, p.cash - 80) }
    else tope = Math.min(GRUPOS[CASILLAS[a.lotes[i]].g].casa * 1.5, p.cash - 200);
    const prox = Math.max(a.puja + (a.puja < 100 ? 10 : 20), a.min);
    return prox <= tope ? { t: 'pujar', monto: prox } : { t: 'retirarse' };
  }
  if (S.deudas.length) {
    if (!S.deudas.some(d => d.p === i)) return null;
    return juntar(S, i) || { t: 'quebrar' };
  }
  if (S.pendHip.length) return S.pendHip[0].p === i ? { t: 'hipQuedar', sq: S.pendHip[0].sq } : null;
  if (!soloTurno && p.cash > 450) {
    const quiere = COMPRABLES.filter(s => CASILLAS[s].t === 'calle' && !puedeEdificar(S, i, s) && p.cash - GRUPOS[CASILLAS[s].g].casa > 350);
    if (quiere.length) return { t: 'edificar', sq: quiere.sort((a, b) => S.props[a].h - S.props[b].h || b - a)[0] };
    const hip = COMPRABLES.find(s => S.props[s].o === i && S.props[s].m && p.cash - levantar(s) > 500);
    if (hip != null) return { t: 'levantar', sq: hip };
  }
  if (S.turn !== i || S.cola.length) return null;
  if (S.fase === 'comprar') {
    const c = CASILLAS[p.pos];
    return !soloTurno && p.cash >= c.precio && (p.cash - c.precio > 120 || (c.t === 'calle' && delGrupo(c.g).filter(s => s !== p.pos).every(s => S.props[s].o === i))) ? { t: 'comprar' } : { t: 'noComprar' };
  }
  if (p.preso && !S.rolled && !soloTurno) {
    if (p.llaves.length) return { t: 'usarLlave' };
    if (p.cash > 500 && COMPRABLES.filter(s => S.props[s].o == null).length > 8) return { t: 'pagarMulta' };
  }
  return !S.rolled || S.again ? { t: 'tirar' } : { t: 'terminar' };
}

const api = { GRUPOS, CASILLAS, CARTAS, OPC, COMPRABLES, PORTALES, SERVICIOS, delGrupo, hipoteca, levantar, interes, nueva, jugada, reloj, bot, renta, patrimonio, puedeEdificar, puedeVender, puedeHipotecar, esCambiable, tieneGrupo, edificiosEnGrupo, esperando, revisaTrato, anota, ordena, vivos, VOTO_MS };
if (typeof module !== 'undefined') module.exports = api; else raiz.Reglas = api;
})(this);
