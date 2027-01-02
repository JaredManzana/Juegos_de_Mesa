/* Lo que hace cada carta: estados, trampas, plantas, bombas, edificios, objetos y habilidades de criaturas.
   REGLA DE ORO: los dos jugadores y quien mira repiten la partida por su cuenta. Aquí el azar sale SIEMPRE de azar(), nunca de Math.random()
   (salvo adornos), y todo orden sale de todas(), alLado() o celdas(), que dan lo mismo mire quien mire. */
const fija = (hoja, w, h, k, a = {}) => ({ hoja, w, h, sangre: '', alza: .3, soloFigura: true, a: { reposo: { fps: 1, bucle: true, c: [k] }, ...a } });
const corre_ = (id, n) => { const o = ANIMACIONES[id], a = {}; for (const k in o.a) a[k] = { ...o.a[k], c: o.a[k].c.map(x => x + n) }; return { ...o, a }; }, bola = (n, sangre) => ({ ...corre_('elemental-de-hielo', n - 28), sangre });   // los mismos cuadros, más adelante en la hoja
Object.assign(ANIMACIONES, {
  fuente: fija('enemigos/fuente.png', 15, 15, 0, { reposo: { fps: 8, bucle: true, c: [0, 1, 2, 3, 4, 5] }, morir: { fps: 10, bucle: false, c: [6, 7, 8, 9] } }),
  senuelo: fija('enemigos/ninja_log.png', 11, 16, 0), roca: fija('objetos/items.png', 16, 16, 28), centinela: fija('enemigos/centinela.png', 8, 13, 0), 'cristal-centinela': fija('enemigos/sentry.png', 8, 15, 0),
  'latigo-podrido': fija('enemigos/rot_lasher.png', 12, 16, 0, { atacar: { fps: 24, bucle: false, c: [0, 1, 2, 2, 1] }, morir: { fps: 12, bucle: false, c: [3, 4, 5, 6] } }),
  'tumba-embrujada': fija('objetos/items.png', 16, 16, 34), 'vela-de-ritual': fija('objetos/items.png', 16, 16, 466),
  'cria-de-elemental': bola(14, '#66ffb0'), 'elemental-de-fuego': bola(0, '#ffbb33'), 'elemental-de-rayos': bola(42, '#ffff88'),
  'gnoll-chaman': { hoja: 'enemigos/shaman.png', w: 12, h: 15, sangre: '#bb0000', alza: .375, a: { reposo: { fps: 2, bucle: true, c: [0, 0, 0, 1, 0, 0, 1, 1] }, caminar: { fps: 12, bucle: true, c: [4, 5, 6, 7] }, atacar: { fps: 12, bucle: false, c: [2, 3, 0] }, disparar: { fps: 12, bucle: false, c: [2, 3, 0] }, morir: { fps: 12, bucle: false, c: [8, 9, 10] } } },
  'dm100-mejorado': corre_('dm100', 16), 'estatua-acorazada': { ...corre_('estatua-viva', 65), a: { ...corre_('estatua-viva', 65).a, morir: ANIMACIONES['estatua-viva'].a.morir } },
  'fantasma-triste': { ...ANIMACIONES.espectro, hoja: 'enemigos/ghost.png', sangre: '#ffffff' }
});
// lo que sale de la rosa marchita. No es una carta que se pueda llevar en el mazo
const FANTASMA = { id: 'criatura-fantasma-triste', nombre: 'Fantasma triste', tipo: 'criatura', rareza: 'legendaria', costo: 7, vida: nu('consumible-rosa-marchita', 'svida'), armadura: 0, dano: nu('consumible-rosa-marchita', 'sdano'), alcance: 1, velocidad: 1, texto: `Vuela. Al morir vuelve una vez con ${nu('consumible-rosa-marchita', 'vuelve')} de vida`, sprite: { archivo: 'enemigos/ghost.png', cuadro: 0, cw: 14, ch: 15 }, zona: 2 };
// la sombra de Tengu (jefes.js). Tampoco es una carta de mazo
const SOMBRA = { id: 'criatura-sombra-de-tengu', nombre: 'Sombra de Tengu', tipo: 'criatura', rareza: 'legendaria', costo: 6, vida: 8, armadura: 0, dano: 2, alcance: 3, velocidad: 0, texto: 'Cada turno reaparece donde más le conviene. Inmune a las trampas de Tengu', sprite: { archivo: 'enemigos/tengu_sombra.png', cuadro: 0, cw: 14, ch: 16 }, zona: 1 };
const OVEJA = { id: 'edificio-oveja', nombre: 'Oveja', tipo: 'edificio', rareza: 'comun', costo: 0, vida: 1, armadura: 0, dano: 0, alcance: 0, velocidad: 0, texto: 'Bloquea una casilla unos turnos', sprite: { archivo: 'enemigos/sheep.png', cuadro: 0, cw: 16, ch: 15 }, zona: 1 };
// El bumerán que ya volvió una vez: es otra carta mientras está en la mano; al gastarse o tirarse vuelve a ser la de siempre
const BUMERAN2 = { id: 'consumible-bumeran-usado', nombre: 'Bumerán', tipo: 'arrojadizo', rareza: 'comun', costo: 6, vida: 0, armadura: 0, dano: 0, alcance: 0, velocidad: 0, texto: nu('consumible-bumeran', 'dano') + ' de daño. Ya volvió una vez: no vuelve más' };
/* Cofres y mimics: por fuera son la misma cosa. Los dos son estructuras cerradas que cuentan TURNOS_COFRE turnos (los tuyos y los del rival).
   Golpe cuerpo a cuerpo, de quien sea: el cofre se abre y da el premio chico a quien lo abrió; el mimic muerde, pierde ese golpe y despierta como criatura.
   De lejos: el cofre se rompe sin premio cuando se queda sin vida; el mimic despierta sin morder. Si nadie los toca, el cofre le da el premio entero a su dueño y el mimic despierta solo */
const TURNOS_COFRE = REGLA.cofre, esCofre = c => /^edificio-cofre/.test(c.id || c), esMimic = u => /^(criatura-)?mimic/.test(u.id || u), cierra = c => esCofre(c) || /^criatura-mimic/.test(c.id), claseCofre = id => id.replace(/^(edificio-cofre|criatura-mimic|cofre|mimic)-?/, '');
const premio_ = (id, chico, lleno, ...mas) => ({ chico: [nu(id, 'chico'), chico], lleno: [nu(id, 'lleno'), lleno, ...mas] }), PREMIO_COFRE = { '': premio_('edificio-cofre', 'mazo', 'mazo'), 'de-oro': premio_('edificio-cofre-de-oro', 'oro', 'oro'), 'de-cristal': premio_('edificio-cofre-de-cristal', 'azar', 'elige'), 'de-ebano': premio_('edificio-cofre-de-ebano', 'epica', 'epica', true) };
const COFRE = { id: 'trampa-cofre', nombre: 'Cofre cerrado', tipo: 'trampa', rareza: 'comun', costo: 0, texto: '', sprite: { archivo: 'enemigos/mimic.png', cuadro: 1, cw: 16, ch: 16 } };
const cofreTapado = {}, tapaDe = id => { const k = claseCofre(id); return cofreTapado[k] = cofreTapado[k] || (k ? { ...COFRE, id: 'trampa-cofre-' + k, sprite: { ...COFRE.sprite, cuadro: { 'de-oro': 17, 'de-cristal': 33, 'de-ebano': 49 }[k] } } : COFRE); };
const OCULTA = { id: 'trampa-oculta', nombre: 'Trampa oculta', tipo: 'trampa', rareza: 'comun', costo: 0, texto: '', sprite: { archivo: 'objetos/terrain_features.png', cuadro: 8, cw: 16, ch: 16 } };
const FUEGO = ['#ffd34a', '#ff7a1a', '#ff3b1a'], HIELO = ['#8ee3ff', '#ffffff', '#4a9dff'], NARANJA = ['#ff8c1a', '#c85a00', '#ffd27a'], VERDE = ['#7ddf4a', '#3f8f2a', '#c8ff9a'], HUMO = ['#8a8a94', '#b8b8c2', '#5a5a64'], LUZ_ = ['#fff6c0', '#ffffff', '#ffd84a'], MORADO = ['#c79bff', '#8a3fd0', '#ffffff'], CIENO = Object.assign(['#000000', '#000000', '#0a0a0c'], { alfa: 1 });

/* ---------- mirar el tablero ---------- */
let trampaDe = null; const aSalvo = u => trampaDe !== null && u.id === 'sombra-de-tengu' && u.bando === trampaDe;   // de quién es la trampa que está saltando: a las sombras no les hacen nada las suyas
let suelo = [], caida = null, culpa = '';   // culpa: qué está haciendo daño ahora, para poder decir al final de qué cayó el héroe
const viva = u => !!u && u.vida > 0 && !u.muerta, todas = () => [...Sala.figuras].filter(viva).sort((a, b) => a.uid - b.uid), E = u => u.ef || (u.ef = {});
const cartaU = u => POR[u.carta] || POR['criatura-' + u.id] || POR['edificio-' + u.id], esCriatura = u => !u.heroe && !u.edificio, tope = u => u.tope || VIDA;
const dentro = (f, c) => f >= 1 && f <= 5 && c >= 0 && c <= 4, sentido = () => P.silla === 0 ? 1 : -1, adelante = b => b === 'yo' ? -1 : 1, filaDe = b => b === 'yo' ? 5 : 1;
const celdas = () => { const l = []; for (let i = 1; i <= 5; i++) for (let c = 0; c < 5; c++) l.push([sentido() > 0 ? i : 6 - i, c]); return l; };
const ladosRectos = u => [[u.f - 1, u.c], [u.f + 1, u.c], [u.f, u.c - 1], [u.f, u.c + 1]];
const alLado = (f, c) => [[-1, 0], [0, -1], [0, 1], [1, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [f + a * sentido(), c + b]);
const libres = () => celdas().filter(([f, c]) => !en(f, c)), hueco = (f, c) => alLado(f, c).find(([a, b]) => dentro(a, b) && !en(a, b)), alAzar = l => l[Math.floor(azar() * l.length)];
// r: cuántas casillas alcanza hacia cada lado. Con 1, la cruz de 5 y el 3×3 de siempre
const cruz = (f, c, r = 1) => { const l = [[f, c]]; for (let i = 1; i <= r; i++) l.push([f - i, c], [f + i, c], [f, c - i], [f, c + i]); return l; }, cuadro = (f, c, r = 1) => { const l = r ? [[f, c], ...alLado(f, c)] : [[f, c]]; for (let i = 2; i <= r; i++) for (let a = -i; a <= i; a++) for (let b = -i; b <= i; b++) if (Math.max(Math.abs(a), Math.abs(b)) === i) l.push([f + a * sentido(), c + b]); return l; },
  zona_ = (forma, id, k) => (f, c) => forma(f, c, nu(id, k)), pegadas = u => todas().filter(x => x !== u && cerca(x, u)), hay = (cs, u) => cs.some(([f, c]) => u.f === f && (u.heroe ? c >= 0 && c < 5 : u.c === c)), colDe = b => b.heroe ? b.tocado == null ? 2 : b.tocado : b.c;   // colDe: en qué columna le pegaron
const punto = (f, c, y = .35) => [Sala.X(c), y, Sala.Z(f)], alli = (f, c, t) => suelo.filter(s => s.f === f && s.c === c && (!t || s.tipo === t));
const inmuneA = (u, k) => !!cartaU(u)?.inmune?.includes(k), vuela = u => !!(Sala.VUELAN[u.id] || cartaU(u)?.vuela || E(u).levita), quieta = u => !!(E(u).paralisis || E(u).congelado || E(u).sueno), sinHumo = u => !alli(u.f, u.c, 'humo').length, apuntable = u => !E(u).invisible && sinHumo(u);   // sinHumo: para el héroe y los arrojadizos, que sí alcanzan a los invisibles
const nMano = b => conMano(b) ? mano.cartas.length : B[b].mano.length;
// de: 'mazo' enseña cómo sale la carta del mazo (pago: con sus monedas); si no, solo llega a la mano
async function darCarta(b, c, de, pago) { if (idDe(c) === IMAGEN) c = espejoDe(b); if (nMano(b) >= MANO) return aBasura(b, c); if (de === 'mazo' && !P.aldia) { await veRobo(b, c, pago); if (!conMano(b)) B[b].mano.push(c); } else { if (conMano(b)) await aMano(c, de); else B[b].mano.push(c); if (!P.aldia && !conMano(b)) masCarta(b); } estados(); }
// una carta de la mano. La de un cofre de ébano o de cristal es gratis: misma carta, costo 0; se usa antes que la normal y al gastarse vuelve a ser la de siempre
const gratis = c => ({ ...c, costo: 0, gratis: true }), deSiempre = c => c === BUMERAN2 ? POR['consumible-bumeran'] : c.espejo ? POR[IMAGEN] : c.gratis ? POR[c.id] : c;
/* La imagen prismática es un espejo: en la mano es la última carta que jugó su dueño y cuesta más, sin tope. En las jugadas va siempre con su propio id.
   Lo que sale de ella, al acabar, devuelve a la basura la imagen y no la carta copiada */
const IMAGEN = 'consumible-imagen-prismatica', idDe = c => c.fija ? IMAGEN + ':' + c.id : c.espejo ? IMAGEN : c.id, fijada = (c, costo) => ({ ...c, costo, espejo: true, fija: true }), espejoDe = b => { const c = POR[B[b].ultima]; return c ? { ...c, costo: c.costo + nu(IMAGEN, 'mas'), espejo: true } : POR[IMAGEN]; }, suya = u => u.espejo ? POR[IMAGEN] : cartaU(u);
const refleja = b => { B[b].mano = B[b].mano.map(c => idDe(c) === IMAGEN ? espejoDe(b) : c); };
async function recuerda(b, c) {   // la última carta jugada; las imágenes que haya en la mano cambian con ella
  if (c.espejo) return; B[b].ultima = deSiempre(c).id; if (!conMano(b)) return refleja(b);
  for (const o of mano.cartas.filter(o => idDe(o.carta) === IMAGEN)) { const i = mano.cartas.indexOf(o), n = await mano.meter(espejoDe(b), { x: o.x, y: o.y, s: o.s, giro: 0 }); mano.sacar(o); o.el.remove(); mano.cartas.splice(mano.cartas.indexOf(n), 1); mano.cartas.splice(i, 0, n); }
}
const deMano = (b, id, libre = true) => { const l = (conMano(b) ? mano.cartas.map(o => o.carta) : B[b].mano).filter(c => idDe(c) === id); return l.find(c => !!c.gratis === libre) || l[0]; };
function darOro(b, n) { const q = B[b]; if (turno === b) q.oro = Math.max(0, q.oro + n); else q.bono = (q.bono || 0) + n; estados(); }

/* ---------- estados ---------- */
// icono en buffs.png, nombre y qué significa. malo: si te cae en tu propio turno, cuenta desde el siguiente
const turnos_ = n => n === 1 ? '1 turno' : n + ' turnos', ESTADO = {
  sangrado: { i: 26, n: 'Sangrado', d: `pierde ${REGLA.sangrado} de vida al acabar cada turno suyo. Los que no tienen sangre (esqueletos, espectros, estatuas, máquinas, gólems, cristales y elementales) y las estructuras no sangran`, malo: 1 }, veneno: { i: 3, n: 'Veneno', d: `pierde ${REGLA.veneno} de vida al acabar cada turno suyo. A las estructuras no les afecta`, malo: 1 }, corrosion: { i: 13, n: 'Corrosión', d: `pierde ${REGLA.corrosion1} de vida al acabar su turno y ${REGLA.corrosion2} en el siguiente. A las estructuras no les afecta`, malo: 1 },
  cieno: { i: 8, n: 'Cieno', d: `pierde ${REGLA.cieno1} de vida al acabar su turno y ${REGLA.cieno2} en el siguiente. Se lava al moverse a una casilla con agua o junto a los canales de los lados. A las estructuras no les afecta`, malo: 1 }, congelado: { i: 15, n: 'Congelado', d: 'está dentro del hielo: no hace nada ni devuelve golpes', malo: 1 },
  lisiado: { i: 23, n: 'Lisiado', d: 'se mueve la mitad; con 1 de velocidad, no se mueve', malo: 1 }, raices: { i: 11, n: 'Sin moverse', d: 'no puede moverse, pero sí atacar', malo: 1 }, paralisis: { i: 4, n: 'Paralizado', d: 'no hace nada ni devuelve golpes', malo: 1 },
  sueno: { i: 30, n: 'Dormido', d: 'no hace nada hasta que lo golpeen o se le acabe el sueño', malo: 1 }, ciego: { i: 16, n: 'Ciego', d: 'no puede atacar', malo: 1 }, hechizo: { i: 21, n: 'Hechizado', d: 'no puede atacar a la súcubo', malo: 1 },
  invisible: { i: 12, n: 'Invisible', d: 'las criaturas no le pueden apuntar. Se acaba con los turnos o si ataca. El héroe sí puede pegarle, y si le da un arrojadizo deja de ser invisible' }, levita: { i: 1, n: 'Vuela', d: 'pasa por encima de los demás al moverse, pero acaba en una casilla libre. No activa trampas ni pisa plantas, pero el fuego y los gases sí lo dañan' }, inmune: { i: 25, n: 'Inmune a gases', d: 'los gases no le hacen nada' }, prisa: { i: 41, n: 'Rápido', d: `+${nu('consumible-pocion-de-velocidad', 'velocidad')} de velocidad` }, alerta: { i: 51, n: 'Alerta', d: `+${nu('trampa-alarma', 'velocidad')} de velocidad` },
  bendito: { i: 37, n: 'Bendecido', d: `+${nu('consumible-dardo-de-bendicion', 'mas')} de daño este turno` }, furia: { i: 38, n: 'Furia', d: `+${nu('consumible-pergamino-de-furia', 'mas')} de daño este turno, menos al héroe` }, debil: { i: 14, n: 'Debilitado', d: `hace ${nu('trampa-trampa-de-debilidad', 'menos')} menos de daño`, malo: 1 }, vulnerable: { i: 46, n: 'Vulnerable', d: `el próximo golpe que reciba hace +${nu('criatura-gnoll-chaman', 'mas')}`, malo: 1 },
  espinas: { i: 31, n: 'Espinas', d: 'devuelve entero el próximo golpe' }, dragon: { i: 2, n: 'Sangre de dragón', d: 'inmune al fuego y sus golpes dejan fuego' }, helado: { i: 39, n: 'Toque helado', d: `su próximo golpe congela ${turnos_(nu('consumible-toque-helado', 'turnos'))}` }
};
const DURAN = ['lisiado', 'raices', 'paralisis', 'congelado', 'ciego', 'hechizo', 'levita', 'inmune', 'prisa', 'alerta', 'bendito', 'furia', 'debil', 'dragon'];
// sin sangre: huesos, espíritus, piedra, metal, cristal y elementales. De los edificios solo sangran las plantas
const SIN_SANGRE = /^(esqueleto|espectro|fantasma|estatua|dm\d|golem|cristal|guardian-de-cristal|elemental|cria-de-elemental)/, sangra = u => u.heroe || !u.edificio && !SIN_SANGRE.test(u.id);
function pon(u, k, n = 1, j, gas) {
  if (!viva(u) || aSalvo(u)) return; const s = ESTADO[k]; if (u.edificio && !(u.oculta && k === 'sangrado')) { if (s.malo) Sala.numero(u.centro, 'Inmune', 'bien'); return; }   // a las estructuras no les afecta ningún estado, ni a un mimic mientras parece un cofre
  if (k === 'sangrado' && !u.oculta && !sangra(u)) return Sala.numero(u.centro, 'No sangra', 'bien'); if (u.heroe) { if (s.malo) Sala.numero(u.centro, 'Inmune', 'bien'); return; }   // al héroe no le afecta ningún estado
  const dana = ['veneno', 'sangrado', 'corrosion', 'cieno'].includes(k); if (inmuneA(u, k) || gas && (E(u).inmune || inmuneA(u, 'gases'))) return Sala.numero(u.centro, 'Inmune', 'bien');
  if (k === 'corrosion' || k === 'cieno') n = 2; else if (s.malo && !dana && k !== 'sueno' && turno === u.bando) n++;
  E(u)[k] = Math.max(E(u)[k] || 0, n); if (k === 'levita') u.vuela = .16; Sala.numero(u.centro, s.n + (k === 'veneno' || k === 'sangrado' ? ' ' + n : ''), s.malo ? 'mal' : 'bien'); if (s.malo) Sonido.suena('estado', .7); if (j) (j.hab = j.hab || []).push(s.n + ' a ' + Registro.foto(u).nombre);
}
function quitaEstado(u, k) { delete E(u)[k]; if (k === 'levita') u.vuela = Sala.VUELAN[u.id] || cartaU(u)?.vuela ? .16 : 0; if (k === 'sueno') delete u.sana; }
async function aviso(f, txt, j) { if (j) (j.hab = j.hab || []).push(j.a.nombre === Registro.foto(f).nombre ? txt : Registro.foto(f).nombre + ', ' + txt); await Sala.habilidad(f, txt); }
function curar(f, n) { if (f.heroe) return 0; const v = f.vida; f.vida = Math.min(tope(f), v + n); if (f.vida > v) Sala.numero(f.centro, '+' + (f.vida - v), 'bien'); return f.vida - v; }
// se sabe qué era: el mimic pasa a ser una criatura; el cofre sigue cerrado y contando, pero ya a la vista. Devuelve si era un mimic
const abreOjos = u => { if (!u.oculta) return false; u.oculta = u.tapada = false; if (!esMimic(u)) return false; u.edificio = false; u.cofre = 0; u.arm = 0; u.cansada = turno === u.bando; return true; };
async function destapa(u, j) { if (!u.oculta) return; if (!abreOjos(u)) return Sala.numero(u.centro, 'Era un cofre', 'bien'); Sonido.suena('mimic-muere', .8); Motor.estallido(u.centro, ['#c98f2b', '#ffd84a', '#6b4a28'], 20); await aviso(u, '¡Era un mimic!', j); }

/* ---------- lo que hay en el suelo ---------- */
const deja = o => { o.uid = ++P.uid; if (o.tipo === 'trampa') o.visto = { [o.bando]: 1 }; suelo.push(o); Sala.suelo = suelo; if (o.sprite) Sala.dibujar(o); if (o.tipo === 'trampa') estados(); return o; }, quita = s => { const i = suelo.indexOf(s); if (i >= 0) suelo.splice(i, 1); if (s.tipo === 'trampa') estados(); };
const sprPlanta = id => sprT({ 'consumible-semilla-de-curacion': 115, 'consumible-semilla-de-tierra': 120, 'consumible-ciegahierba': 123 }[id]);
const sprT = k => ({ archivo: 'objetos/terrain_features.png', cuadro: k, cw: 16, ch: 16 });
const prende = (cs, turnos = REGLA.fuegoTurnos) => cs.filter(([f, c]) => dentro(f, c) && !hayAgua(f, c)).forEach(([f, c]) => { const v = alli(f, c, 'fuego')[0]; if (v) v.turnos = turnos; else deja({ tipo: 'fuego', f, c, turnos }); quemaPlanta(f, c, turnos); });
// el fuego quema la planta o la hierba alta de esa casilla y salta a las de alrededor
const verde = (f, c) => alli(f, c).filter(s => s.tipo === 'planta' || s.tipo === 'hierba');
function quemaPlanta(f, c, turnos) { const l = verde(f, c); if (!l.length) return; l.forEach(s => { quita(s); if (!s.token) aBasura(s.bando, POR[s.carta]); }); Sonido.suena('fuego', .5); Motor.estallido(punto(f, c), FUEGO, 16, 8, 30); prende([-1, 0, 1].flatMap(i => [-1, 0, 1].map(k => [f + i, c + k])).filter(([a, b]) => verde(a, b).length), turnos); }
/* ---------- agua y hierba alta ----------
   agua: dura 8 turnos contando los de los dos. Apaga el fuego y las bombas, se lleva cualquier trampa y el cieno, y en ella no prende nada. Las criaturas de agua corren más.
   hierba: no es una estructura. Ningún disparo la atraviesa, tampoco los de su dueño; la rompe quien entra caminando (no quien vuela) y arde en cadena. Las dos no caben en la misma casilla: se queda la última en llegar */
const NADIE = 'nadie', hayAgua = (f, c) => alli(f, c, 'agua').length > 0, hayHierba = (f, c) => alli(f, c, 'hierba').length > 0, retira = s => { quita(s); if (!s.token) aBasura(s.bando, POR[s.carta]); };
const lava = u => { if (!E(u).cieno) return; quitaEstado(u, 'cieno'); Motor.estallido(u.centro, ['#8ee3ff', '#4a9dff', '#ffffff'], 22); Sala.numero(u.centro, 'Se lava', 'bien'); };
function moja(cs, j) {
  let trampas = 0; for (const [f, c] of cs) {
    if (!dentro(f, c)) continue; for (const s of alli(f, c)) { if (['fuego', 'brote', 'hierba', 'baba'].includes(s.tipo)) { if (s.tipo === 'fuego') apaga(f, c); quita(s); } else if (s.tipo === 'trampa') { retira(s); trampas++; Motor.estallido(punto(f, c), ['#8ee3ff', '#ffffff', '#c79bff'], 20); Sala.numero(punto(f, c), 'Trampa deshecha', 'bien'); } else if (s.tipo === 'bomba' && !s.apagada) { s.apagada = true; Sala.numero(punto(f, c), 'Bomba apagada', 'bien'); } }
    const v = alli(f, c, 'agua')[0], n = nu('consumible-infusion-acuatica', 'turnos'); if (v) v.turnos = n; else deja({ tipo: 'agua', f, c, turnos: n }); const u = en(f, c); if (u && !vuela(u)) lava(u);
  } if (trampas && j) (j.hab = j.hab || []).push(trampas === 1 ? 'El agua deshace 1 trampa' : `El agua deshace ${trampas} trampas`);
}
const apaga = (f, c) => { Motor.nube(punto(f, c, .1), ['#d8e0e8', '#b8c4d0', '#ffffff'], 1.1, 6); Sonido.suena('gas', .5); };
// quien camina por encima la aplasta
const siega = (f, c) => alli(f, c, 'hierba').forEach(s => { quita(s); Sonido.suena('planta', .6); Motor.estallido(punto(f, c, .3), VERDE, 20, 8, 30); });
// una bomba apagada la recoge su dueño con una criatura suya; una enemiga la destruye
async function tomaBomba(u, j) {
  if (!viva(u) || u.heroe || u.edificio || vuela(u)) return; for (const s of alli(u.f, u.c, 'bomba').filter(s => s.apagada)) { quita(s); if (s.bando !== u.bando) { Motor.polvo(punto(u.f, u.c)); await aviso(u, 'Destruye la bomba', j); if (!s.token) aBasura(s.bando, POR[s.carta]); continue; } await aviso(u, s.token ? 'La bomba era una copia' : 'Recoge la bomba', j); if (!s.token) await darCarta(s.bando, POR[s.carta], [u.f, u.c]); }
}
// cono hacia delante: 1 casilla, luego 3, luego 5. De dentro a fuera
const cono = (f, k, b = 'yo') => { const l = []; for (let i = 0; i < nu('consumible-varita-de-recrecimiento', 'filas'); i++) for (let d = -i; d <= i; d++) if (dentro(f + i * adelante(b), k + d)) l.push([f + i * adelante(b), k + d]); return l; };
const crece = ([f, c]) => !en(f, c) && !alli(f, c, 'fuego').length, criaHierba = (f, c) => { alli(f, c, 'agua').forEach(quita); if (!hayHierba(f, c)) deja({ tipo: 'hierba', f, c, token: true, sprite: sprT(132 + (f + c) % 2) }); };
// la planta al azar de la varita: cuanto más barata, más sale (1 entre su costo). No es de nadie. Las dos grandes no crecen en las filas donde se invoca
const BROTES = ['consumible-semilla-de-curacion', 'consumible-semilla-de-tierra', 'consumible-ciegahierba', 'edificio-latigo-podrido', 'edificio-corazon-podrido'];
async function brota(cs, j) {
  const peso = BROTES.map(id => 1 / Math.max(1, POR[id].costo)); let r = azar() * peso.reduce((a, b) => a + b, 0), i = peso.findIndex(p => (r -= p) < 0); if (i < 0) i = 0;
  const va = ([f, c]) => crece([f, c]) && !alli(f, c, 'planta').length, lejos = ([f]) => f > 1 && f < 5; let l = cs.filter(va), g = i > 2; if (g && l.some(lejos)) l = l.filter(lejos); else if (g) { i = 0; g = false; } if (!l.length) l = celdas().filter(va); if (!l.length) return;
  const q = alAzar(l), c = POR[BROTES[i]]; Sonido.suena('planta'); Motor.estallido(punto(...q), LUZ_, 30); Sala.numero(punto(...q, .6), c.nombre, 'bien'); if (j) (j.hab = j.hab || []).push('Crece: ' + c.nombre);
  if (g) await nueva(c, ...q, NADIE, { token: true }); else { deja({ tipo: 'planta', f: q[0], c: q[1], bando: NADIE, carta: c.id, token: true, sprite: sprPlanta(c.id) }); await Reloj.espera(350); }
}
function limpiaSuelo() { suelo = []; Sala.suelo = suelo; }

const noArde = u => u.id === 'elemental-de-fuego' || !!E(u).dragon || inmuneA(u, 'fuego'), dormida = u => u.id === 'estatua-acorazada' && !u.desperto;
// mano y mazo: se ordena por id para que salga igual mire quien mire
const enMano = b => (conMano(b) ? mano.cartas.map(o => o.carta) : B[b].mano).slice().sort((x, y) => idDe(x) < idDe(y) ? -1 : idDe(x) > idDe(y) ? 1 : (x.gratis ? 1 : 0) - (y.gratis ? 1 : 0));
function sueltaDeMano(b, c) { if (conMano(b)) { const o = mano.cartas.find(x => x.carta === c); mano.sacar(o); o.el.remove(); } else B[b].mano.splice(B[b].mano.indexOf(c), 1); }
const miTrampa = b => suelo.filter(s => s.tipo === 'trampa' && s.bando === b && !s.token).sort((x, y) => y.uid - x.uid)[0];
/* ---------- empujones y golpes por la espalda ---------- */
async function empuja(u, df, dc, j) { const f = u.f + df, c = u.c + dc; if ((!df && !dc) || !viva(u) || u.heroe || u.edificio || !dentro(f, c) || en(f, c) || vedada(u, f)) return false; Sonido.suena('impacto', .6); await Sala.arrastrar(u, f, c); await pisar(u, j); return true; }
const empujaN = async (u, df, dc, n, j) => { let si = false; for (let i = 0; i < n; i++) { if (!await empuja(u, df, dc, j)) break; si = true; } return si; };
// la criatura o el edificio enemigo que está justo detrás de una casilla, en esa dirección
const detras = (f, c, df, dc, b) => { const x = en(f + Math.sign(df), c + Math.sign(dc)); return x && viva(x) && !x.heroe && x.bando !== b ? x : null; };
async function atraviesa(x, n, j, op) { if (!x || !viva(x)) return; Sala.numero(x.centro, 'Atraviesa', 'mal'); await herir(x, n, j, op); }

/* ---------- daño ---------- */
// el cangrejo de gran tenaza para un golpe o un arrojadizo y tarda 2 turnos suyos en volver a hacerlo
const RECARGA_TENAZA = nu('criatura-cangrejo-de-gran-tenaza', 'turnos'), enGuardia = u => u.id === 'cangrejo-de-gran-tenaza' && !!u.bloqueo && !quieta(u);
async function bloquea(u, j) { u.bloqueo = false; u.enfria = RECARGA_TENAZA; Sonido.suena('armadura'); await aviso(u, 'Bloquea el golpe', j); }
const filtro = (u, n) => u.id === 'slime' ? Math.min(nu('criatura-slime', 'tope'), n) : n;
// a quien le da un arrojadizo se le acaba la invisibilidad, aunque pare el golpe
const delata = u => { if (!E(u).invisible) return; quitaEstado(u, 'invisible'); Sala.numero(u.centro, 'Visible', 'mal'); };
async function herir(u, n, j, { dir = 0, ign = 0, puro = false, tiro = false } = {}) {   // puro: veneno, sangrado… no despierta habilidades de «al recibir un golpe». tiro: viene de un arrojadizo
  if (!viva(u) || n <= 0 || aSalvo(u)) return false; if (tiro && (u.oculta || inmuneA(u, 'arrojadizo'))) { Sala.numero(u.centro, 'Inmune', 'bien'); return false; } if (tiro) delata(u); if (tiro && enGuardia(u)) { await bloquea(u, j); return false; } await destapa(u, j); const v = u.vida; const m = await Sala.recibir(u, filtro(u, n), dir, ign); if (u.heroe) apunta_dano(u, v - u.vida); if (E(u).sueno) quitaEstado(u, 'sueno');
  if (m) await muere(u, null, j); else if (!puro) await sobrevive(u, j); return m;
}
async function area(cs, n, j, solo, tiro) {   // todos a la vez; luego, en orden, lo que provoque cada uno. Quien bloquea un arrojadizo no cuenta como tocado
  const l0 = todas().filter(u => hay(cs, u) && !aSalvo(u) && (!solo || solo(u)) && !(tiro && tiro !== 'fuego' && u.oculta)), paran = tiro ? l0.filter(enGuardia) : [], l = l0.filter(u => !paran.includes(u)); if (tiro) l0.forEach(delata); for (const u of paran) await bloquea(u, j);
  const d = l.map(u => filtro(u, typeof n === 'function' ? n(u) : n)), v = l.map(u => u.vida); l.forEach(u => { if (abreOjos(u)) { Sonido.suena('mimic-muere', .8); Sala.numero(u.centro, '¡Era un mimic!', 'mal'); } });
  const caen = await Promise.all(l.map((u, i) => Sala.recibir(u, d[i], Math.sign(u.c - cs[0][1])))); l.forEach((u, i) => { if (u.heroe) apunta_dano(u, v[i] - u.vida); if (E(u).sueno) quitaEstado(u, 'sueno'); });
  for (let i = 0; i < l.length; i++) { if (caen[i]) await muere(l[i], null, j); else if (viva(l[i])) await sobrevive(l[i], j); } return l;
}
const apunta_dano = (h, n) => { P.est[otro(h.bando)].dano += Math.max(0, n); };
function explota(cs, cols = FUEGO, son = 'explosion', f = .9) { cs.forEach(([a, b]) => a >= 0 && a <= 6 && b >= 0 && b <= 4 && Motor.estallido(punto(a, b), cols, 24, 10, 40)); Motor.sacudir(f); Sonido.suena(son); if (cols === FUEGO) prende(cs.filter(([a, b]) => verde(a, b).length)); }
function gasea(cs, cols = VERDE) { cs.forEach(([a, b]) => dentro(a, b) && Motor.nube(punto(a, b, .1), cols, 1.7, 9)); Sonido.suena('gas'); }
// lo que hace quien recibió un golpe y sigue vivo
async function sobrevive(u, j) {
  if (!viva(u) || caida) return;
  if (u.id === 'gnoll-fiero-acorazado' && !u.furia && (u.arm || 0) <= 0) { u.furia = true; const n = nu('criatura-gnoll-fiero-acorazado', 'mas'); u.dano += n; u.danoBase += n; await aviso(u, `Sin armadura: +${n} de daño`, j); }
  if (dormida(u)) { u.desperto = true; const n = nu('criatura-estatua-acorazada', 'mas'); u.dano += n; u.danoBase += n; await aviso(u, `Despierta: +${n} de daño`, j); }
  if (u.id === 'corazon-podrido' && !u.recien) { await aviso(u, 'Suelta veneno', j); gasea(cuadro(u.f, u.c)); pegadas(u).filter(x => !x.heroe).forEach(x => pon(x, 'veneno', nu('edificio-corazon-podrido', 'veneno'), j, true)); await Reloj.espera(350); }
  if (u.id === 'enjambre-de-moscas' && u.vida > 1) { const l = hueco(u.f, u.c); if (l) { const m = Math.floor(u.vida / 2); await aviso(u, 'Se parte en dos', j); u.vida -= m; await nueva(cartaU(u), ...l, u.bando, { vida: m, token: true }); } }
  if (u.id === 'pirana-fantasmal') { const l = destinosTp(u); if (l.length) { await aviso(u, 'Salta a otro sitio', j); await teleporta(u, ...alAzar(l), j); } }
}
// lo que se lanza o se esconde (armas, bombas, piedras, pociones y trampas) nunca toca a ningún héroe
const sinHeroe = () => u => !u.heroe;
const REVIENTA = { esqueleto: nu('criatura-esqueleto', 'salto') }, esEnano = u => u.id === 'enano', INVOCA = { nigromante: ['criatura-esqueleto', nu('criatura-nigromante', 'sdano'), nu('criatura-nigromante', 'svida'), 'un esqueleto', nu('criatura-nigromante', 'cada')], 'nigromante-de-espectros': ['criatura-espectro', nu('criatura-nigromante-de-espectros', 'sdano'), nu('criatura-nigromante-de-espectros', 'svida'), 'un espectro', nu('criatura-nigromante-de-espectros', 'cada')], 'invocador-demoniaco': ['criatura-larva-de-dios', null, null, 'una larva de dios', nu('edificio-invocador-demoniaco', 'cada')], fuente: ['criatura-pirana', 0, 1, 'una piraña', nu('edificio-fuente', 'cada'), nu('edificio-fuente', 'tope')] };
async function muere(b, quien, j) {
  if (b.muerta) return; b.muerta = true; const q = B[b.bando], due = b.duenio || b.bando, c = b.heroe ? null : cartaU(b);
  if (b.heroe && P.modo === 'creativo') return Creativo.renace(b); if (b.heroe) { if (!caida) { caida = b.bando; P.causa = P.causa || { que: quien ? Registro.foto(quien).nombre : j && j.a ? j.a.nombre : culpa }; } return Epico.caida(b); }
  if (!b.edificio && !(quien ? quien.bando === b.bando : j && j.a && j.a.bando === b.bando)) P.est[otro(b.bando)].bajas++;   // las que mata uno mismo no cuentan para nadie
  if (b.id === 'gnoll-fiero' && viva(quien) && cerca(b, quien) && enRecto(b, quien)) { await aviso(b, 'Último ataque', j); const v = quien.vida, m = await Sala.golpe(b, quien, filtro(quien, b.dano)); if (quien.heroe) apunta_dano(quien, v - quien.vida); if (m) { await Sala.morir(b); fin_(); return muere(quien, null, j); } }
  if (!b.edificio) for (const v of todas().filter(x => x.id === 'vela-de-ritual' && x.bando === b.bando)) { const t = turno + B[turno].n; if (v.dio === t) continue; v.dio = t; const n = nu('edificio-vela-de-ritual', 'oro'); q.bono = (q.bono || 0) + n; await aviso(v, `+${n} de oro en tu próximo turno`, j); }
  const n = REVIENTA[b.id];
  if (n) { await aviso(b, `Al morir: ${n} de daño a su lado`, j); await Sala.morir(b); Motor.sacudir(.6); await area(alLado(b.f, b.c), n, j); } else await Sala.morir(b);
  if (b.id === 'sombra-de-tengu' && jefeDe(b.bando)) await jefeDe(b.bando).alCaer(j, b.bando);
  if (b.id === 'estatua-viva') { const [o] = todas().filter(x => x !== b && x.bando === b.bando && esCriatura(x)).sort((x, y) => dist(x, b) - dist(y, b) || x.uid - y.uid); if (o) { const n = nu('criatura-estatua-viva', 'mas'); o.dano += n; o.danoBase += n; await aviso(o, `Toma el arma: +${n} de daño`, j); } }
  if (b.id === 'cria-de-elemental') { Sonido.suena('fuego', .7); prende([[b.f, b.c]]); }
  if (b.id === 'tumba-embrujada' && !en(b.f, b.c)) { const k = await nueva(POR['criatura-espectro'], b.f, b.c, b.bando, { vida: nu('edificio-tumba-embrujada', 'svida'), dano: nu('edificio-tumba-embrujada', 'sdano'), token: true }); await aviso(k, 'Sale de la tumba', j); }
  if (b.id === 'rata-marsupial' && !b.token && dentro(b.f, b.c) && !en(b.f, b.c)) { const k = await nueva(cartaU(b), b.f, b.c, b.bando, { vida: nu('criatura-rata-marsupial', 'svida'), dano: nu('criatura-rata-marsupial', 'sdano'), token: true }); await aviso(k, 'Sale su cría', j); }
  if (!b.edificio) for (const s of todas().filter(x => x !== b && x.bando === b.bando && x.id === 'sirviente-del-rey' && (x.rabia || 0) < nu('criatura-sirviente-del-rey', 'tope'))) { const n = Math.min(nu('criatura-sirviente-del-rey', 'mas'), nu('criatura-sirviente-del-rey', 'tope') - (s.rabia || 0)); if (n <= 0) continue; s.rabia = (s.rabia || 0) + n; s.dano += n; s.danoBase += n; await aviso(s, `Cayó uno de los suyos: +${n} de daño`, j); }
  if (b.id === 'mimic-de-oro') { Sonido.suena('oro'); const n = nu('criatura-mimic-de-oro', 'oro'); Sala.numero(punto(b.f, b.c, .6), `+${n} de oro`, 'bien'); darOro(b.bando, n); }
  fin_();
  function fin_() {   // adónde va la carta
    if (b.token && b.id !== 'fantasma-triste') return; if (b.id === 'fantasma-triste' && b.revivio) return; const vuelve = mas => ({ tipo: 'tumba', f: b.f, c: b.c, bando: b.bando, carta: c.id, duenio: due, espejo: b.espejo, sprite: { archivo: 'objetos/items.png', cuadro: 34, cw: 16, ch: 16 }, ...mas });
    if (b.id === 'fantasma-triste') return deja(vuelve({ turnos: 1, vida: nu('consumible-rosa-marchita', 'vuelve'), token: true }));
    if (!b.edificio && q.ankh > 0) { q.ankh--; P.revive = (P.revive || []).concat(vuelve({ vida: c.vida, revivio: b.revivio, ankh: true })); return; }
    if (b.id === 'guardian-de-cristal' && !b.revivio) return deja(vuelve({ turnos: nu('criatura-guardian-de-cristal', 'turnos'), vida: Math.max(1, Math.ceil(c.vida * nu('criatura-guardian-de-cristal', 'parte') / 100)) }));
    if (b.id === 'enano' && !b.revivio && todas().some(x => x !== b && x.bando === b.bando && esEnano(x))) return deja(vuelve({ turnos: nu('criatura-enano', 'turnos'), vida: c.vida, enano: true }));
    aBasura(due, suya(b));
  }
}
async function renace(t, j) {
  quita(t); const c = POR[t.carta], l = !en(t.f, t.c) && dentro(t.f, t.c) ? [t.f, t.c] : hueco(t.f, t.c); if (!l || (t.enano && !todas().some(x => x.bando === t.bando && esEnano(x)))) return t.token ? null : aBasura(t.duenio, suya(t));
  Sonido.suena('revive'); Motor.estallido(punto(...l), LUZ_, 40, 10, 46); const u = await nueva(c, ...l, t.bando, { vida: t.vida, revivio: true, duenio: t.duenio, espejo: t.espejo, token: !!t.token }); u.tope = c.vida; await aviso(u, t.ankh ? 'El Ankh la revive' : 'Vuelve a la vida', j);
}
async function ankhs(j) { while (P.revive && P.revive.length && !caida) await renace(P.revive.shift(), j); }   // al final de cada jugada

/* ---------- poner y mover figuras ---------- */
const mana = u => cuadro(u.f, u.c).filter(q => dentro(...q)).forEach(([f, c]) => { alli(f, c, 'fuego').forEach(quita); const v = alli(f, c, 'agua')[0], n = nu('consumible-infusion-acuatica', 'turnos'); if (v) v.turnos = n; else deja({ tipo: 'agua', f, c, turnos: n }); });
async function nueva(c, f, k, bando, m = {}) {
  const vida = m.vida || c.vida, dano = m.dano != null ? m.dano : c.dano || 0, arm = m.arm != null ? m.arm : c.armadura || 0, oculta = cierra(c) && !m.revivio && !m.despierto, ed = c.tipo === 'edificio' && (oculta || !esMimic(c.id));
  const u = await Sala.invocar({ id: c.id.replace(/^\w+?-/, ''), f, c: k, bando, vida, dano, arm, mas: { ef: {}, tope: vida, danoBase: dano, duenio: bando, bloqueo: true, ...m, vida, dano, arm, carta: c.id, uid: ++P.uid, puesta: f, recien: ed, edificio: ed, oculta, cofre: oculta ? TURNOS_COFRE : 0, ...(!oculta && c.id.startsWith('criatura-mimic') ? { arm: 0 } : {}), tapada: oculta && !conMano(bando) } }); if (ed || !vuela(u)) siega(f, k); if (ed) u.cansada = false; if (c.id === 'edificio-fuente') { Sonido.suena('agua'); moja(cuadro(f, k).filter(q => dentro(...q))); } return u;
  if (c.vuela) u.vuela = .16;
  c.entra?.forEach(k => pon(u, k, 2));
}
// Ningún teletransporte deja a una carta en la fila donde invoca su rival (llegar ahí de golpe permitía pegarle al héroe)
const destinosTp = u => libres().filter(([f]) => f !== filaDe(otro(u.bando)));
async function teleporta(u, f, c, j) { Sonido.suena('teleporte'); await Sala.teleportar(u, f, c); await pisar(u, j); }
async function aLaMano(u) { u.muerta = true; Sonido.suena('teleporte'); await Sala.desvanecer(u); if (!u.token) await darCarta(u.duenio || u.bando, u.espejo ? fijada(cartaU(u), cartaU(u).costo + nu(IMAGEN, 'mas')) : suya(u)); }   // la copia vuelve ya fija: ni se transforma ni copia otra; en la basura vuelve a ser la imagen
function velocidad(u) { const e = E(u); if (u.edificio || u.heroe || e.raices || quieta(u)) return 0; let v = u.salto ? nu('consumible-piedra-de-salto', 'casillas') : u.id === 'destripador' ? nu('criatura-destripador', 'casillas') : cartaU(u).velocidad + (e.prisa ? nu('consumible-pocion-de-velocidad', 'velocidad') : 0) + (e.alerta ? nu('trampa-alarma', 'velocidad') : 0) + (nada_(u) ? nu('consumible-infusion-acuatica', 'velocidad') : 0); return e.lisiado ? Math.floor(v / 2) : v; }
const DE_AGUA = /^(pirana|cangrejo)/, nada_ = u => DE_AGUA.test(u.id) && hayAgua(u.f, u.c);   // pirañas y cangrejos, encima del agua (la gota de su carta: carta3d.js)
const vedada = () => false;
// quien camina va casilla a casilla por sitios libres. Quien vuela pasa por encima de los demás, pero siempre acaba en una casilla libre
function caminos(u, v = velocidad(u)) {
  const vis = new Map([[donde(u), []]]), cola = [[u.f, u.c]], s = sentido(), aire = vuela(u), tapadas = [];
  while (cola.length) { const [y, x] = cola.shift(), cam = vis.get(y + ',' + x); if (cam.length >= v) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const F = y + a * s, C = x + b, w = F + ',' + C; if (!dentro(F, C) || vis.has(w) || vedada(u, F)) continue; if (en(F, C)) { if (!aire) continue; tapadas.push(w); } vis.set(w, [...cam, { f: F, c: C }]); cola.push([F, C]); } } tapadas.forEach(w => vis.delete(w)); return vis;
}
// el camino que manda quien juega se comprueba paso a paso
function caminoVale(u, cam) { if (!cam.length || cam.length > velocidad(u)) return false; let p = u; const aire = vuela(u), fin = cam[cam.length - 1]; for (const q of cam) { if (!dentro(q.f, q.c) || ((!aire || q === fin) && en(q.f, q.c)) || vedada(u, q.f) || dist(p, q) !== 1) return false; p = q; } return true; }
async function anda(u, cam, j) {
  const vistos = new Set(), cristales = () => todas().filter(x => x.id === 'cristal-centinela' && x.bando !== u.bando); let tramo = []; u.movida = true; const aire = vuela(u), ocupa = q => todas().some(x => x !== u && !x.heroe && x.f === q.f && x.c === q.c), libres = [{ f: u.f, c: u.c }, ...cam].filter(q => !ocupa(q));
  for (let i = 0; i < cam.length; i++) {
    const p = cam[i]; tramo.push(p); const guarda = cristales().filter(x => !x.recien && cerca(x, p) && !vistos.has(x)), pisa = alli(p.f, p.c).some(s => vuela(u) ? s.tipo === 'fuego' : s.tipo === 'bomba' ? s.apagada : s.tipo === 'agua' ? E(u).cieno : !['humo', 'tumba', 'nieve', 'brote'].includes(s.tipo)); if (!guarda.length && !pisa && i < cam.length - 1) continue;
    await Sala.caminar(u, tramo); tramo = [];
    for (const x of guarda) { vistos.add(x); if (!viva(u) || !viva(x)) continue; const n = nu('edificio-cristal-centinela', 'dano'); await aviso(x, `Vigila: ${n} de daño`, j); Sonido.suena('disparo-luz'); Sala.rayo(x.centro, u.centro, 'luz'); await herir(u, n, j); }
    if (!viva(u) || u.f !== p.f || u.c !== p.c || await pisar(u, j) || (aire ? cam.slice(-1) : cam.slice(i + 1)).some(ocupa)) break;   // algo apareció en el camino
  }
  if (aire && viva(u) && ocupa(u)) { const i = cam.findIndex(q => q.f === u.f && q.c === u.c), q = libres.filter(q => !ocupa(q) && cam.indexOf(q) < i).pop() || alLado(u.f, u.c).map(([f, c]) => ({ f, c })).find(q => dentro(q.f, q.c) && !en(q.f, q.c)); if (q) await Sala.caminar(u, [q]); }   // se quedó a medias encima de alguien: vuelve a la última casilla libre
}
async function huir(u, n, desde, j) { if (!viva(u) || u.edificio || u.heroe || E(u).raices) return; const [m] = [...caminos(u, n).values()].filter(c => c.length).map(c => [dist(c[c.length - 1], desde), c]).filter(([d]) => d > dist(u, desde)).sort((a, b) => b[0] - a[0] || a[1].length - b[1].length); if (m) await anda(u, m[1], j); }
// camina hasta n casillas hacia la base de su dueño (la fila de su héroe); entre iguales, el camino corto y recto
async function retrocede(u, n, j) { if (!viva(u) || u.edificio || u.heroe || E(u).raices) return; const lejos = q => Math.abs(q.f - filaDe(u.bando)), [m] = [...caminos(u, n).values()].filter(c => c.length && lejos(c[c.length - 1]) < lejos(u)).sort((a, b) => lejos(a[a.length - 1]) - lejos(b[b.length - 1]) || a.length - b.length || Math.abs(a[a.length - 1].c - u.c) - Math.abs(b[b.length - 1].c - u.c)); if (m) await anda(u, m, j); }
// pisar una casilla: devuelve true si el movimiento se corta ahí
async function pisar(u, j) {
  if (!viva(u) || u.heroe || u.edificio) return true; const { f, c } = u, aire = vuela(u); let alto = false; if (c === 0 || c === 4 || (!aire && hayAgua(f, c))) lava(u);   // a quien vuela solo le afecta el fuego del suelo
  for (const s of alli(f, c)) {
    if (!suelo.includes(s) || (aire && s.tipo !== 'fuego') || (s.tipo === 'trampa' && u.id === 'sombra-de-tengu' && s.bando === u.bando)) continue;
    if (s.tipo === 'fuego') { if (noArde(u)) continue; Sonido.suena('fuego', .6); await herir(u, REGLA.fuego, j); }
    else if (s.tipo === 'hierba') siega(f, c);
    else if (s.tipo === 'bomba') { if (s.apagada) await tomaBomba(u, j); }
    else if (s.tipo === 'baba') { if (u.bando !== s.bando) { Sonido.suena('gas', .5); if (s.lisia) { alto = true; pon(u, 'lisiado', nu('consumible-bomba-de-goo', 'lisiado'), j); } else pon(u, 'cieno', 2, j); } }
    else if (s.tipo === 'telarana') { quita(s); alto = true; await aviso(u, 'Se enreda en la telaraña', j); pon(u, 'lisiado', nu('criatura-ruedacuevas', 'lisiado'), j); }
    else if (s.tipo === 'planta') { quita(s); alto = true; Sonido.suena('planta'); Motor.estallido(u.centro, VERDE, 18); await aviso(u, 'Pisa: ' + POR[s.carta].nombre, j); PLANTA[s.carta](u, j); if (!s.token) aBasura(s.bando, POR[s.carta]); }
    else if (s.tipo === 'trampa' && u.id === 'gnoll-explorador' && s.bando !== u.bando) { quita(s); await aviso(u, 'Desarma: ' + POR[s.carta].nombre, j); if (!s.token) aBasura(s.bando, POR[s.carta]); }
    else if (s.tipo === 'trampa') { quita(s); alto = true; const k = POR[s.carta]; Sonido.suena('trampa'); Motor.sacudir(.5); s.visto = { yo: 1, rival: 1 }; await aviso(u, '¡Trampa! ' + k.nombre, j); if (!s.token) aBasura(s.bando, k); const de0 = trampaDe; trampaDe = s.bando; try { await TRAMPA[s.carta](u, s, j); } finally { trampaDe = de0; } }
    if (!viva(u) || u.f !== f || u.c !== c || caida) return true;
  }
  return alto;
}
const PLANTA = { 'consumible-semilla-de-curacion': u => { Sonido.suena('cura'); curar(u, nu('consumible-semilla-de-curacion', 'cura')); }, 'consumible-semilla-de-tierra': (u, j) => { const n = nu('consumible-semilla-de-tierra', 'arm'); u.arm += n; Sala.numero(u.centro, '<i class="arm"></i>+' + n, 'arm'); pon(u, 'raices', nu('consumible-semilla-de-tierra', 'turnos'), j); }, 'consumible-ciegahierba': (u, j) => pon(u, 'ciego', nu('consumible-ciegahierba', 'turnos'), j) };
const TRAMPA = {
  'trampa-trampa-de-dardo': (u, s, j) => herir(u, nu('trampa-trampa-de-dardo', 'dano'), j), 'trampa-dardo-envenenado': (u, s, j) => pon(u, 'veneno', nu('trampa-dardo-envenenado', 'veneno'), j),
  'trampa-trampa-de-fuego': async (u, s, j) => { const { f, c } = u; explota([[f, c]], FUEGO, 'fuego', .6); prende([[f, c]]); if (noArde(u)) return aviso(u, 'No arde', j); await herir(u, nu('trampa-trampa-de-fuego', 'dano'), j); },
  'trampa-trampa-de-rebano': async (u, s) => { const l = alLado(u.f, u.c).filter(([f, c]) => dentro(f, c) && !en(f, c)).sort((x, y) => (y[0] - x[0]) * -adelante(s.bando)).slice(0, nu('trampa-trampa-de-rebano', 'ovejas')); Sonido.suena('oveja'); for (const q of l) await nueva(OVEJA, ...q, s.bando, { token: true, plazo: nu('trampa-trampa-de-rebano', 'turnos') }); },
  'trampa-trampa-de-debilidad': (u, s, j) => pon(u, 'debil', nu('trampa-trampa-de-debilidad', 'turnos'), j), 'trampa-trampa-de-corrosion': (u, s, j) => { gasea([[u.f, u.c]], NARANJA); pon(u, 'corrosion', 2, j); },
  'trampa-trampa-desintegradora': async (u, s, j) => { Sonido.suena('disparo-luz'); explota([[u.f, u.c]], MORADO, 'explosion', .8); await herir(u, nu('trampa-trampa-desintegradora', 'dano'), j, { ign: 99 }); },
  'trampa-trampa-de-escarcha': (u, s, j) => { explota([[u.f, u.c]], HIELO, 'hielo', .3); pon(u, 'congelado', nu('trampa-trampa-de-escarcha', 'turnos'), j); },
  'trampa-trampa-electrica': async (u, s, j) => { const l = alLado(u.f, u.c); Sonido.suena('disparo-electrico'); pegadas(u).forEach(x => Sala.rayo(u.centro, x.centro, 'electrico')); await area([[u.f, u.c], ...l], x => x === u ? nu('trampa-trampa-electrica', 'dano') : nu('trampa-trampa-electrica', 'salto'), j, sinHeroe()); },
  'trampa-trampa-de-agarre': (u, s, j) => pon(u, 'raices', nu('trampa-trampa-de-agarre', 'turnos'), j), 'trampa-teletransporte': u => aLaMano(u),
  'trampa-alarma': (u, s, j) => { Sonido.suena('turno'); todas().filter(x => x.bando === s.bando && esCriatura(x) && dist(x, s) <= nu('trampa-alarma', 'casillas')).forEach(x => pon(x, 'alerta', 1, j)); },
  'trampa-gas-venenoso': (u, s, j) => { const l = cuadro(u.f, u.c, nu('trampa-gas-venenoso', 'cuadro')); gasea(l); todas().filter(x => hay(l, x) && !x.heroe).forEach(x => { pon(x, 'veneno', nu('trampa-gas-venenoso', 'veneno'), j, true); if (!E(x).inmune) pon(x, 'ciego', nu('trampa-gas-venenoso', 'turnos'), j); }); },
  'trampa-trampa-explosiva': async (u, s, j) => { const l = cuadro(u.f, u.c, nu('trampa-trampa-explosiva', 'cuadro')); explota(l); await area(l, nu('trampa-trampa-explosiva', 'dano'), j, sinHeroe()); }, 'trampa-derrumbe': async (u, s, j) => { Sonido.suena('piedra-muere'); Motor.sacudir(1); for (let i = 0; i < 4; i++) Motor.polvo(punto(u.f, u.c)); const l = hueco(u.f, u.c); await herir(u, nu('trampa-derrumbe', 'dano'), j); if (l && !en(...l)) await nueva(POR['edificio-roca'], ...l, s.bando, { vida: 1, arm: 0, token: true }); },
  'trampa-trampa-de-invocacion': async (u, s) => { const l = hueco(u.f, u.c); if (l) await nueva(POR['criatura-espectro'], ...l, s.bando, { vida: nu('trampa-trampa-de-invocacion', 'svida'), dano: nu('trampa-trampa-de-invocacion', 'sdano'), token: true }); }
};

/* ---------- golpes ---------- */
const probEsquiva = u => nu('criatura-' + u.id, 'prob') / 100;   // los golpes del héroe nunca se esquivan
const ESQUIVA = ['serpiente', 'espectro', 'espectro-infernal', 'pirana'], alcanceDe = u => u.heroe ? 1 : (cartaU(u).alcance || 0) + (u.alcMas || 0);
const puede = u => viva(u) && esCriatura(u) && !u.cansada && !quieta(u) && !dormida(u), atacaYa = u => puede(u) && u.dano > 0 && !E(u).ciego && !u.recarga && !(u.salto && u.antes);
// Quien dispara no ve a través de nadie, ni de un enemigo ni de los suyos, ni de la hierba alta: si la línea hasta el objetivo pasa por uno, está tapado.
// (a un enemigo invisible no se le delata; quita: a quién no contar, para cuando el bot imagina que se mueve). Cuando la línea cae justo entre dos casillas, hacen falta dos
function tapado(u, F, C, quita, soloHierba) {
  const df = F - u.f, dc = C - u.c, m = Math.max(Math.abs(df), Math.abs(dc)); if (m < 2) return false; const hierba = suelo.some(s => s.tipo === 'hierba'), lados = x => Number.isInteger(x) ? [x] : Math.abs(x % 1) === .5 ? [Math.floor(x), Math.ceil(x)] : [Math.round(x)], tapa = (f, c) => { if (hierba && hayHierba(f, c)) return true; const x = en(f, c); return x && x !== u && x !== quita && viva(x) && !x.heroe && (x.bando === u.bando || !E(x).invisible); };
  for (let t = 1; t < m; t++) if (lados(u.f + df * t / m).every(f => lados(u.c + dc * t / m).every(c => (soloHierba ? hayHierba : tapa)(f, c)))) return true; return false;
}
// columnas de la fila del héroe que esa criatura puede alcanzar
const tocables = (u, h) => [0, 1, 2, 3, 4].filter(c => Math.abs(u.f - h.f) + Math.abs(u.c - c) <= alcanceDe(u) && !tapado(u, h.f, c)).sort((a, b) => Math.abs(a - u.c) - Math.abs(b - u.c) || Math.abs(a - 2) - Math.abs(b - 2) || a - b);
// El héroe y cada una de sus reliquias también golpean: una vez por turno cada parte, solo a quien tenga justo delante. h.usadas: columnas que ya golpearon
const delante = (h, c) => { if (!viva(h) || (h.usadas || []).includes(c)) return null; const x = en(h.f + adelante(h.bando), c); return x && viva(x) && x.bando !== h.bando && sinHumo(x) ? x : null; }, PARTES = [0, 1, 2, 3, 4];
// lo mismo contra uno propio. Va aparte para que ni los bots ni el brillo de «puede golpear» lo cuenten
const delanteMia = (h, c) => { if (!viva(h) || (h.usadas || []).includes(c)) return null; const x = en(h.f + adelante(h.bando), c); return x && viva(x) && x.bando === h.bando && !x.heroe && sinHumo(x) ? x : null; };
const devuelve = b => b.dano > 0 && !b.edificio && !quieta(b) && !E(b).ciego;
// un señuelo solo atrae a quien de verdad le puede pegar: estar en diagonal no da alcance a nadie
const atrae = (u, e) => cerca(u, e) && dist(u, e) <= alcanceDe(u);
function blancos(u) {
  if (!atacaYa(u)) return []; const ve = e => e.bando !== u.bando && apuntable(e) && !(E(u).hechizo && e.id === 'sucubo'), s = todas().filter(e => e.id === 'senuelo' && ve(e) && atrae(u, e)); if (s.length) return s;
  const a = alcanceDe(u), jala = u.id === 'guardia-de-prision' && !u.cadena; return todas().filter(e => ve(e) && !(u.id === 'sombra-de-tengu' && e.tiroS === B[u.bando].n) && (dist(u, e) <= a || (jala && esCriatura(e) && dist(u, e) <= nu('criatura-guardia-de-prision', 'casillas') && ladosRectos(u).some(([f, c]) => dentro(f, c) && !en(f, c)))) && (e.heroe ? tocables(u, e).length : !tapado(u, e.f, e.c)));
}
// las criaturas y edificios de su mismo bando a los que puede pegar. Aparte de blancos(): la máquina no las mira y en pantalla se pregunta antes
const propios = u => !atacaYa(u) || todas().some(e => e.id === 'senuelo' && e.bando !== u.bando && apuntable(e) && atrae(u, e)) ? [] : todas().filter(e => e !== u && e.bando === u.bando && !e.heroe && apuntable(e) && dist(u, e) <= alcanceDe(u) && !tapado(u, e.f, e.c));
// un golpe con sus habilidades; devuelve lo que le pasó al objetivo
const masDano = (a, b) => (E(a).bendito ? nu('consumible-dardo-de-bendicion', 'mas') : 0) + (E(a).furia && !b.heroe ? nu('consumible-pergamino-de-furia', 'mas') : 0) + (E(b).vulnerable ? nu('criatura-gnoll-chaman', 'mas') : 0) - (E(a).debil ? nu('trampa-trampa-de-debilidad', 'menos') : 0);
async function pega(a, b, lejos, j) {
  let n = Math.max(0, a.dano + masDano(a, b)); if (E(b).vulnerable) quitaEstado(b, 'vulnerable'); if (a.id === 'dm100' && (lejos || (!b.heroe && a.f !== b.f && a.c !== b.c))) { const m = nu('criatura-dm100', 'mas'); n += m; await aviso(a, `+${m} de daño de lejos`, j); } if (a.id === 'mimic-de-ebano' && a.responde && !a.estreno) { a.estreno = true; const m = nu('criatura-mimic-de-ebano', 'veces'); n *= m; await aviso(a, 'Le pegaron: devuelve ' + (m === 2 ? 'el doble' : m + ' veces su daño'), j); }   // solo despierto y al contraatacar: ni al morder como cofre ni cuando ataca él
  if (a.id === 'cangrejo' && a.f === b.f) { const m = nu('criatura-cangrejo', 'mas'); n += m; await aviso(a, `+${m} de daño de lado`, j); }
  if (b.id === 'slime' && n > nu('criatura-slime', 'tope')) { n = nu('criatura-slime', 'tope'); await aviso(b, 'Ningún golpe le quita más de ' + n, j); }
  if (b.heroe && (jefeDe(b.bando) || {}).doble && colDe(b) === b.c) { n *= 2; await aviso(b, '¡De lleno! Daño doble', j); }
  const esq = !a.heroe && ESQUIVA.includes(b.id) && !quieta(b) && azar() < probEsquiva(b); b.esquiva = esq; if (esq) { Sala.habilidad(b, 'Esquiva'); (j.hab = j.hab || []).push(Registro.foto(b).nombre + ', Esquiva'); }
  const para = !esq && enGuardia(b); if (para) { n = 0; await bloquea(b, j); }
  const ign = a.id === 'enano-monje' ? nu('criatura-enano-monje', 'ign') : 0, v = b.vida, r = b.arm, m = await (lejos ? Sala.disparar : Sala.golpe)(a, b, n, ign), res = { arm: r - b.arm, vida: v - b.vida, muere: m }; if (b.heroe) apunta_dano(b, res.vida); if (a.hinchado) { a.hinchado = false; a.dano = Math.max(0, a.dano - nu('criatura-pequeno-goo', 'mas')); } if (esq || para) return res;
  if (E(b).espinas && res.vida + res.arm > 0) { quitaEstado(b, 'espinas'); if (!a.heroe) { await aviso(b, 'Espinas: devuelve el golpe', j); await herir(a, res.vida + res.arm, j); } }
  if (E(b).sueno) quitaEstado(b, 'sueno'); await alGolpear(a, b, res, j); return res;
}
async function alGolpear(a, b, res, j) {
  const sigue = !res.muere, id = a.id;
  if (a.id === 'sombra-de-tengu' && !a.responde && !b.heroe) b.tiroS = B[a.bando].n;   // dos sombras no le tiran a la misma criatura en un turno
  if (b.id === 'sombra-de-tengu' && a.bando !== b.bando && jefeDe(b.bando)) { await jefeDe(b.bando).alRozar(j, b.bando); if (caida) return; }
  if (a.heroe && jefeDe(a.bando) && viva(b) && !b.heroe) jefeDe(a.bando).alTocar(b, j, a);
  if (id === 'murcielago' && viva(a) && a.vida < tope(a)) { const n = nu('criatura-murcielago', 'cura'); await aviso(a, 'Al golpear cura ' + n, j); curar(a, n); }
  if (id === 'espectro-infernal' && viva(a) && res.vida > 0 && a.vida < tope(a)) { const n = nu('criatura-espectro-infernal', 'cura'); await aviso(a, 'Al golpear cura ' + n, j); curar(a, n); }
  if (id === 'mimic-de-cristal' && !(res.muere && b.heroe)) { const n = nu('criatura-mimic-de-cristal', 'cartas'); if (n) await aviso(a, n === 1 ? 'Robas una carta' : `Robas ${n} cartas`, j); for (let i = 0; i < n; i++) { const c = nMano(a.bando) < MANO && await sacar(a.bando); if (c) await darCarta(a.bando, c, 'mazo'); } }
  if (id === 'ladron' && b.heroe) { const n = nu('criatura-ladron', 'oro'); await aviso(a, `Roba ${n} de oro`, j); Sonido.suena('oro'); darOro(a.bando, n); darOro(b.bando, -n); }
  if (id === 'ladron-desquiciado' && b.heroe && !res.muere) for (let i = 0; i < nu('criatura-ladron-desquiciado', 'cartas'); i++) await robaCarta(a, b.bando, j);
  if (id === 'gnoll-lancero') await atraviesa(b.heroe ? null : detras(b.f, b.c, b.f - a.f, b.c - a.c, a.bando), nu('criatura-gnoll-lancero', 'detras'), j);
  if (id === 'gnoll-geomante') { const z = alLado(b.f, colDe(b)), l = todas().filter(x => x !== b && x.bando !== a.bando && !x.heroe && hay(z, x)); if (l.length) { const n = nu('criatura-gnoll-geomante', 'salto'); await aviso(a, `Derrumbe: ${n} a los de al lado`, j); Sonido.suena('piedra-muere', .7); await area(l.map(x => [x.f, x.c]), n, j, x => l.includes(x)); } }
  if (id === 'aprendiz-geomante') { const l = hueco(b.f, colDe(b)); if (l) { await aviso(a, 'Deja una piedra', j); await nueva(POR['edificio-roca'], ...l, a.bando, { vida: 1, arm: 0, token: true }); } }
  if (id === 'dm100-mejorado') { const z = alLado(b.f, colDe(b)), o = todas().filter(x => x !== b && x.bando !== a.bando && !x.heroe && hay(z, x)).sort((x, y) => x.vida - y.vida || x.uid - y.uid)[0]; if (o) { const n = nu('criatura-dm100-mejorado', 'salto'); await aviso(a, `El rayo salta: ${n} de daño`, j); Sonido.suena('disparo-electrico', .7); Sala.rayo(b.heroe ? punto(b.f, colDe(b)) : b.centro, o.centro, 'electrico'); await herir(o, n, j); } }
  if (!b.heroe && (id === 'elemental-de-fuego' || E(a).dragon)) { Sonido.suena('fuego', .6); prende([[b.f, b.c]]); }
  if (!sigue || !viva(b)) return;
  if (E(a).helado && esCriatura(b)) { quitaEstado(a, 'helado'); explota([[b.f, b.c]], HIELO, 'hielo', .3); pon(b, 'congelado', nu('consumible-toque-helado', 'turnos'), j); }
  if (id === 'gnoll-chaman') pon(b, 'vulnerable', 1, j); if (id === 'elemental-de-rayos') pon(b, 'ciego', nu('criatura-elemental-de-rayos', 'turnos'), j);
  if (id === 'anciano-monje' && cerca(a, b) && await empujaN(b, Math.sign(b.f - a.f), Math.sign(b.c - a.c), nu('criatura-anciano-monje', 'empuja'), j)) { (j.hab = j.hab || []).push('Empuja a ' + Registro.foto(b).nombre); if (!viva(b)) return; }
  if (id === 'enano-mago' && b.dano > 0) { const n = Math.min(b.dano, nu('criatura-enano-mago', 'menos')); await aviso(a, `Quita ${n} de daño`, j); b.dano -= n; Sala.numero(b.centro, '<i class="dano"></i>-' + n, 'dano'); }
  if (id === 'rata-albina' || id === 'destripador') pon(b, 'sangrado', nu('criatura-' + id, 'sangrado'), j); if (id === 'rata-fetida' || id === 'escorpion-corrosivo') pon(b, 'corrosion', 2, j); if (id === 'escorpion-de-aguijones') pon(b, 'lisiado', nu('criatura-escorpion-de-aguijones', 'lisiado'), j); if (id === 'elemental-de-hielo') pon(b, 'raices', nu('criatura-elemental-de-hielo', 'turnos'), j); if (id === 'sucubo') pon(b, 'hechizo', nu('criatura-sucubo', 'turnos'), j); if (id === 'ruedacuevas') pon(b, 'veneno', nu('criatura-ruedacuevas', 'veneno'), j);
  if (id === 'arana-de-hongo') pon(b, ...alAzar([['veneno', nu('criatura-arana-de-hongo', 'veneno')], ['ciego', nu('criatura-arana-de-hongo', 'ciego')], ['lisiado', nu('criatura-arana-de-hongo', 'lisiado')]]), j);
}
async function robaCarta(a, de, j) {
  const l = (conMano(de) ? mano.cartas.map(o => o.carta) : B[de].mano).map(idDe).sort(); if (!l.length || nMano(a.bando) >= MANO) return; const id = alAzar(l), cual = deMano(de, id); await aviso(a, 'Roba una carta', j);
  if (conMano(de)) { const o = mano.cartas.find(x => x.carta === cual); mano.sacar(o); await o.el.animate([{ opacity: 1 }, { opacity: 0, translate: '0 -120px' }], 260).finished.catch(() => {}); o.el.remove(); } else B[de].mano.splice(B[de].mano.indexOf(cual), 1); await darCarta(a.bando, cual);
}
// Quien mata cuerpo a cuerpo a otra criatura ocupa su casilla (y pisa lo que haya en ella). La ruedacuevas no: ella golpea y huye
async function avanza(a, b, j) {
  if (!viva(a) || caida || !esCriatura(a) || !esCriatura(b) || a.id === 'ruedacuevas' || E(a).raices || quieta(a) || en(b.f, b.c) || vedada(a, b.f)) return;
  await anda(a, [{ f: b.f, c: b.c }], j);
}
/* un golpe completo = una sola ficha. Solo se contraataca en recto, de frente o de lado: JAMÁS en diagonal, tenga el alcance que tenga; tampoco el último ataque del gnoll fiero ni el mordisco del mimic. Con el héroe cuenta la casilla de su fila donde le pegaron */
const enRecto = (a, b) => a.f === b.f || colDe(a) === colDe(b);
async function ataca(a, b) {
  const j = { tipo: 'golpe', a: Registro.foto(a), b: Registro.foto(b), de: { f: a.f, c: colDe(a) }, a2: { f: b.f, c: colDe(b) } }; if (E(a).invisible) quitaEstado(a, 'invisible'); if (a.oculta) { await destapa(a, j); j.a = Registro.foto(a); }
  if (dist(a, b) > alcanceDe(a) && a.id === 'guardia-de-prision') { a.cadena = true; const l = ladosRectos(a).filter(([f, c]) => dentro(f, c) && !en(f, c)).sort((x, y) => dist({ f: x[0], c: x[1] }, b) - dist({ f: y[0], c: y[1] }, b))[0]; await aviso(a, 'Lanza la cadena', j); Sonido.suena('cadena'); await Sala.arrastrar(b, ...l); await pisar(b, j); if (!viva(b) || !cerca(a, b)) { await Registro.guardar(j); return; } j.a2 = { f: b.f, c: b.c }; }
  const lejos = !cerca(a, b); j.tipo = lejos ? 'disparo' : 'golpe'; Sala.senalar(j.de, j.a2, Registro.COLOR[a.bando]); Registro.contar(j); await Reloj.espera(420); Sala.senalar();
  if (b.cofre && !lejos) { await tocaCofre(a, b, j); await Reloj.espera(250); await Registro.guardar(j); const h = heroe('yo'); if (h && h.vida > 0 && h.vida <= VIDA / 3) Sonido.suena('poca-vida'); return; }
  if (b.oculta) { await destapa(b, j); j.b = Registro.foto(b); } const contra = !lejos && enRecto(a, b) && b.dano > 0 && !b.edificio && !quieta(b) && !E(b).ciego && !(E(b).hechizo && a.id === 'sucubo'), linea = a.id === 'ojo-demoniaco' ? rayo_(a, b) : [];
  j.rb = await pega(a, b, lejos, j); Registro.contar(j);
  if (!j.rb.muere && viva(b)) cartaU(a)?.golpe?.forEach(k => pon(b, k, 2, j));
  if (linea.length) await area(linea, a.dano, j, x => x.bando !== a.bando && x !== b); if (a.id === 'ojo-demoniaco') a.recarga = nu('criatura-ojo-demoniaco', 'recarga') + 1;
  if (j.rb.muere) { await muere(b, a, j); if (!lejos) await avanza(a, b, j); }
  else {
    if (contra && viva(a) && viva(b) && cerca(a, b) && enRecto(a, b) && !caida) { await Reloj.espera(180); Sonido.suena('contra'); await Sala.habilidad(b, 'Contraataca'); b.responde = true; j.ra = await pega(b, a, false, j); b.responde = false; Registro.contar(j); if (j.ra.muere) await muere(a, b, j); }
    if (viva(b) && b.id === 'rata-fetida' && !lejos && viva(a)) pon(a, 'lisiado', nu('criatura-rata-fetida', 'lisiado'), j); if (!b.esquiva) await sobrevive(b, j); if (b.heroe && viva(b) && !caida && (jefeDe(b.bando) || {}).alHerido) await jefeDe(b.bando).alHerido(b, j);
    if (viva(b) && b.id === 'escorpion-corrosivo' && !lejos && !quieta(b) && viva(a)) { await aviso(b, 'Retrocede', j); await huir(b, nu('criatura-escorpion-corrosivo', 'huye'), a, j); }
  }
  if (viva(a) && j.ra && !j.ra.muere) await sobrevive(a, j);
  if (viva(a) && !caida && (a.id === 'ruedacuevas' || (a.id === 'ladron-desquiciado' && b.heroe))) { const { f, c } = a; await aviso(a, 'Huye', j); await huir(a, nu('criatura-' + a.id, 'huye'), b, j); if (a.id === 'ruedacuevas' && (a.f !== f || a.c !== c)) deja({ tipo: 'telarana', f, c, bando: a.bando }); }
  await Reloj.espera(250); await Registro.guardar(j); const h = heroe('yo'); if (h && h.vida > 0 && h.vida <= VIDA / 3) Sonido.suena('poca-vida');
}
/* ---------- cofres ---------- */
async function tocaCofre(a, b, j) {   // cuerpo a cuerpo: el golpe solo sirve para abrirlo
  await Sala.golpe(a, b, 0, 0);
  if (!esMimic(b)) { b.oculta = b.tapada = false; j.b = Registro.foto(b); return abreCofre(b, a.bando, false, j); }
  await destapa(b, j); j.b = Registro.foto(b); if (!viva(a) || a.heroe || caida || !enRecto(a, b)) return; Sonido.suena('contra'); await Sala.habilidad(b, '¡Muerde!'); (j.hab = j.hab || []).push('Muerde a quien lo despertó');
  b.muerde = true; j.ra = await pega(b, a, false, j); b.muerde = false; if (j.ra.muere) await muere(a, b, j); else if (viva(a)) await sobrevive(a, j);
}
const POZO = { azar: () => CARTAS.filter(c => !cierra(c)), buena: () => CARTAS.filter(c => !cierra(c) && c.rareza === 'rara'), epica: () => CARTAS.filter(c => c.rareza === 'legendaria') };
async function abreCofre(u, b, lleno, j) {   // b: quien se lleva el premio
  const c = cartaU(u), en_ = [u.f, u.c], [n0, que, regalo] = PREMIO_COFRE[claseCofre(u.id)][lleno ? 'lleno' : 'chico'], casa = filaDe(u.duenio || u.bando), avance = Math.min(3, Math.abs((u.puesta == null ? casa : u.puesta) - casa)), n = lleno ? Math.round(n0 * (5 + avance) / 8) : n0, rebajada = x => ({ ...x, costo: Math.round(x.costo * (3 - avance) / 8), gratis: true }), dice_ = t => (j.hab = j.hab || []).push(t); u.muerta = true; Sonido.suena('mimic-muere', .7); Sonido.suena('oro'); Motor.estallido(u.centro, LUZ_, 44, 10, 46); await Sala.desvanecer(u); if (!u.token) aBasura(u.duenio || u.bando, suya(u));
  const letra = t => Sala.numero(punto(...en_, .6), t, 'bien');
  if (que === 'oro') { letra(`+${n} de oro`); dice_(`Da ${n} de oro`); darOro(b, n); }
  else if (que === 'mazo') { letra(n === 1 ? '+1 carta' : `+${n} cartas`); dice_(n === 1 ? 'Da 1 carta' : `Da ${n} cartas`); for (let i = 0; i < n; i++) { const x = await sacar(b); if (x) await darCarta(b, x, 'mazo'); } }
  else if (que === 'elige') { letra('Elige 1 de ' + n); dice_(`Deja elegir 1 de ${n} cartas`); const l = POZO.buena(); B[b].elige = Array.from({ length: n }, () => l.splice(Math.floor(azar() * l.length), 1)[0].id); }
  else { letra(que === 'epica' ? (regalo ? '¡Épica gratis!' : '¡Carta épica!') : '+1 carta'); dice_(que === 'epica' ? 'Da una carta épica' + (regalo ? ' gratis' : '') : 'Da 1 carta al azar'); for (let i = 0; i < n; i++) { const x = alAzar(POZO[que]()); await darCarta(b, regalo ? rebajada(x) : x, en_); } }
}
async function eligeCarta(b, n) { const l = B[b].elige; B[b].elige = null; const c = POR[l[n]]; await darCarta(b, gratis(c), [3, 2]); }
// al acabar cualquier turno, a todos los cerrados les queda uno menos
async function cuentaCofres() {
  for (const u of todas()) {
    if (!viva(u) || !(u.cofre > 0) || caida) continue; if (--u.cofre > 0) { u.pulsoespera = 1; Reloj.anim(420, k => { u.pulsoespera = 1 - k; }); continue; }
    const j = { tipo: 'cofre', a: { ...Registro.foto(u), oculta: false, nombre: cartaU(u).nombre }, de: { f: u.f, c: u.c }, a2: { f: u.f, c: u.c }, despierta: esMimic(u) };
    if (esMimic(u)) await destapa(u, j); else { u.oculta = u.tapada = false; await abreCofre(u, u.bando, true, j); } await Registro.guardar(j);
  }
}
// el rayo del ojo sigue en línea detrás del objetivo, hasta su alcance
function rayo_(a, q) { const b = { f: q.f, c: colDe(q) }, m = Math.max(Math.abs(b.f - a.f), Math.abs(b.c - a.c)), l = []; for (let t = 1; t <= nu('criatura-ojo-demoniaco', 'rayo'); t++) { const x = [a.f + Math.sign(b.f - a.f) * Math.floor(Math.abs(b.f - a.f) * t / m + .5), a.c + Math.sign(b.c - a.c) * Math.floor(Math.abs(b.c - a.c) * t / m + .5)]; if (x[0] < 0 || x[0] > 6 || x[1] < 0 || x[1] > 4) break; if (x[0] !== b.f || x[1] !== b.c) l.push(x); } return l; }
async function camina(a, cam) { const j = { tipo: 'mover', a: Registro.foto(a), de: { f: a.f, c: a.c }, a2: cam[cam.length - 1] }; Registro.contar(j); if (a.salto) { a.salto = false; a.cansada = a.antes; } await anda(a, cam, j); j.a2 = { f: a.f, c: a.c }; await Registro.guardar(j); }
async function gasDM(a) { const j = { tipo: 'mover', a: Registro.foto(a), de: { f: a.f, c: a.c }, a2: { f: a.f, c: a.c } }; await aviso(a, 'Gas tóxico', j); gasea(cuadro(a.f, a.c)); pegadas(a).forEach(x => pon(x, 'veneno', nu('criatura-dm200', 'veneno'), j, true)); await Reloj.espera(500); await Registro.guardar(j); }

/* ---------- principio y final de cada turno ---------- */
async function finDeTurno(b) {
  const sigue = () => !caida, propias = () => todas().filter(u => u.bando === b), riv = otro(b);
  for (const s of suelo.filter(s => s.tipo === 'bomba' && s.bando === b && !s.apagada)) { quita(s); const c = POR[s.carta], cs = (s.area === 9 ? cuadro : cruz)(s.f, s.c, s.r); explota(cs, FUEGO, 'explosion', 1.3); await area(cs, s.dano, null, sinHeroe(b), true); if (s.fuego) prende(cs); if (s.veneno) { gasea(cs); todas().filter(u => hay(cs, u) && sinHeroe(b)(u)).forEach(u => pon(u, 'veneno', s.veneno, null, true)); } if (!s.token) aBasura(b, c); await Reloj.espera(350); if (!sigue()) return; }
  for (const u of todas().filter(u => u.bando === b || (u.bando === NADIE && u.id === 'latigo-podrido'))) {   // el látigo neutral pega al acabar cada turno: una vez a cada bando por ronda
    if (!viva(u) || !sigue()) continue; culpa = Registro.foto(u).nombre;
    if (u.id === 'centinela' && !u.recien) { u.edad = (u.edad || 0) + 1; const n = nu('edificio-centinela', u.edad >= nu('edificio-centinela', 'turno') ? 'sube' : 'dano'), o = todas().filter(x => x.bando === riv && !x.heroe && apuntable(x) && dist(x, u) <= nu('edificio-centinela', 'casillas') && !tapado(u, x.f, x.c, null, true)).sort((x, y) => dist(x, u) - dist(y, u) || x.vida - y.vida || x.uid - y.uid)[0]; if (o) { await aviso(u, `Dispara: ${n} de daño`); Sonido.suena('disparo-luz'); Sala.rayo(u.centro, o.centro, 'luz'); await herir(o, n, null); } }
    if (u.id === 'pilar-electrico' && !u.recien) { const l = pegadas(u).filter(x => x.bando === riv && !x.heroe); if (l.length) { const n = nu('edificio-pilar-electrico', 'dano'); await aviso(u, `Descarga: ${n} a cada enemigo que toca`); Sonido.suena('disparo-electrico'); l.forEach(x => Sala.rayo(u.centro, x.centro, 'electrico')); await area(alLado(u.f, u.c), n, null, x => x.bando === riv && !x.heroe); } }
    if (u.id === 'latigo-podrido' && !u.recien) { const o = pegadas(u).filter(x => x.bando === riv && !x.heroe && apuntable(x)).sort((x, y) => x.vida - y.vida || x.uid - y.uid)[0]; if (o) { await aviso(u, 'Latigazo'); await destapa(o); const v = o.vida, m = await Sala.golpe(u, o, filtro(o, nu('edificio-latigo-podrido', 'dano'))); if (o.heroe) apunta_dano(o, v - o.vida); if (E(o).sueno) quitaEstado(o, 'sueno'); if (m) await muere(o, null); else await sobrevive(o); } }
    if (u.id === 'pequeno-goo' && !u.cansada && !quieta(u) && !u.hinchado) { u.hinchado = true; const n = nu('criatura-pequeno-goo', 'mas'); u.dano += n; await aviso(u, 'Se hincha: su próximo golpe hace +' + n); }
    if (u.id === 'cangrejo-ermitano' && !u.cansada && !quieta(u) && (u.arm || 0) < nu('criatura-cangrejo-ermitano', 'tope')) { const n = Math.min(nu('criatura-cangrejo-ermitano', 'arm'), nu('criatura-cangrejo-ermitano', 'tope') - (u.arm || 0)); u.arm = (u.arm || 0) + n; Sala.numero(u.centro, '<i class="arm"></i>+' + n, 'arm'); await aviso(u, 'Se esconde en su concha'); }
    if (u.id === 'larva-de-dios' && !u.crecio) { u.edad = (u.edad || 0) + 1; if (u.edad >= nu('criatura-larva-de-dios', 'turnos')) { const n = nu('criatura-larva-de-dios', 'mas'); u.crecio = true; u.vida += n; u.tope = tope(u) + n; u.dano += n; u.danoBase += n; await aviso(u, `Crece: +${n} de vida y de daño`); } }
    if (u.id === 'golem-de-tierra' && u.vida < tope(u)) { const n = nu('criatura-golem-de-tierra', 'cura'); await aviso(u, 'Se cura ' + n); curar(u, n); await Reloj.espera(300); }
    const q = INVOCA[u.id]; if (q && !quieta(u) && todas().filter(x => x.invocador === u.uid).length < (q[5] || 1)) {   // tope de invocaciones vivas a la vez: 1, la fuente 2
      u.carga = (u.carga || 0) + 1; if (u.carga < q[4]) { await aviso(u, 'Invoca en ' + turnos_(q[4] - u.carga)); await Reloj.espera(500); continue; } const s = adelante(b), l = [[s, 0], [s, -1], [s, 1], [0, -1], [0, 1], [-s, 0], [-s, -1], [-s, 1]].map(([x, y]) => [u.f + x, u.c + y]).find(([x, y]) => dentro(x, y) && !en(x, y));
      if (!l) { await aviso(u, 'No hay sitio para invocar'); continue; } u.carga = 0; const k = POR[q[0]], j = { tipo: 'invocar', a: { id: k.id.slice(9), bando: b, nombre: k.nombre }, de: { f: u.f, c: u.c }, a2: { f: l[0], c: l[1] } };
      Sonido.suena('disparo-vida'); u.poner(u.anim.disparar ? 'disparar' : 'atacar'); await aviso(u, 'Invoca ' + q[3], j); const n = await nueva(k, ...l, b, { vida: q[2] || k.vida, dano: q[1] ?? k.dano, token: true, invocador: u.uid }); await Registro.guardar(j); await pisar(n);
    }
  }
  for (const u of propias()) {
    if (!viva(u) || !sigue()) continue; const e = E(u), duele = async (k, n) => { if (!viva(u) || caida) return; culpa = ESTADO[k].n; Sala.numero([u.centro[0], u.centro[1] + .3, u.centro[2]], ESTADO[k].n, 'mal'); Motor.estallido(u.centro, k === 'sangrado' ? ['#c21f36', '#ff7a86'] : k === 'cieno' ? CIENO : k === 'corrosion' ? NARANJA : VERDE, 12); await herir(u, n, null, { ign: 99, puro: true }); };
    if (e.sangrado) { e.sangrado--; await duele('sangrado', REGLA.sangrado); } if (e.veneno) { e.veneno--; await duele('veneno', REGLA.veneno); } if (e.corrosion) { const n = REGLA['corrosion' + (3 - e.corrosion--)]; await duele('corrosion', n); } if (e.cieno) { const n = REGLA['cieno' + (3 - e.cieno--)]; await duele('cieno', n); }
    if (viva(u) && !caida && !u.heroe && !noArde(u) && alli(u.f, u.c, 'fuego').length) { Sonido.suena('fuego', .6); await herir(u, REGLA.fuego, null); }
    DURAN.forEach(k => { if (e[k] && --e[k] <= 0) quitaEstado(u, k); }); ['sangrado', 'veneno', 'corrosion', 'cieno'].forEach(k => { if (!e[k]) delete e[k]; });
    if (e.sueno && --e.sueno <= 0) { const s = u.sana; quitaEstado(u, 'sueno'); if (viva(u)) await aviso(u, s ? 'Despierta curado' : 'Despierta'); if (s && viva(u)) curar(u, 99); }
    if (u.recarga) u.recarga--; u.salto = false;
  }
  for (const u of todas()) {
    if (u.bando === NADIE && u.edificio && viva(u) && !caida && !noArde(u) && alli(u.f, u.c, 'fuego').length) { Sonido.suena('fuego', .6); await herir(u, REGLA.fuego, null); }
    if (u.bando === b || u.bando === NADIE) u.recien = false;
    if (u.bando === b && u.id === 'fuente' && viva(u)) mana(u);   // su agua no se seca mientras siga en pie
  }
  suelo.filter(s => s.tipo === 'fuego' || s.tipo === 'agua' || s.tipo === 'nieve' || (s.tipo === 'baba' && s.lisia)).forEach(s => { if (--s.turnos <= 0) quita(s); }); culpa = ''; if (B[b].elige && !caida) await eligeCarta(b, B[b].elige.reduce((m, id, i, l) => POR[id].costo > POR[l[m]].costo ? i : m, 0)); await ankhs(); if (!caida) await cuentaCofres();
  if (jefeDe(b) && !caida && heroe(b)) await Jefe.acaba(heroe(b));
}
/* El golem, cada 2 turnos suyos y al empezar el turno de su dueño: acerca hacia él al enemigo más próximo, 2 casillas como mucho, para que pueda pegarle primero.
   Nunca deja a nadie en las filas pegadas a un héroe. Si no hay enemigos a los que acercar, avanza él, pero solo adonde le alcance un enemigo como mucho */
const PASO_GOLEM = nu('criatura-golem', 'casillas');
async function jalaGolem(u) {
  if (quieta(u)) return; u.carga = (u.carga || 0) + 1; if (u.carga < nu('criatura-golem', 'cada')) return; const riv = otro(u.bando), d2 = (a, b) => Math.max(Math.abs(a.f - b.f), Math.abs(a.c - b.c)), sitios = (x, meta) => libres().map(([f, c]) => ({ f, c })).filter(q => q.f > 1 && q.f < 5 && !vedada(x, q.f) && dist(q, x) <= PASO_GOLEM && dist(q, meta) < dist(x, meta)).sort((p, q) => dist(p, meta) - dist(q, meta) || dist(p, x) - dist(q, x));
  const ellos = todas().filter(x => x.bando === riv && esCriatura(x)); if (ellos.some(x => d2(x, u) === 1)) return;   // ya tiene a quién pegar: guarda la carga
  for (const o of ellos.sort((x, y) => dist(x, u) - dist(y, u) || x.uid - y.uid)) { const q = sitios(o, u)[0]; if (!q) continue; u.carga = 0; await aviso(u, 'Acerca a un enemigo'); return teleporta(o, q.f, q.c); }
  const q = sitios(u, heroe(riv)).find(q => ellos.filter(x => dist(x, q) <= alcanceDe(x) + velocidad(x)).length < 2); if (q) { u.carga = 0; await aviso(u, 'Se teletransporta'); await teleporta(u, q.f, q.c); }
}
async function inicioDeTurno(b) {
  if (jefeDe(b) && heroe(b)) { await Jefe.golpea(heroe(b)); if (caida) return; }
  for (const u of todas()) if (u.bando === b && E(u).invisible && --E(u).invisible <= 0) { quitaEstado(u, 'invisible'); Sala.numero(u.centro, 'Visible', 'mal'); }   // se cuenta al empezar tu turno: cubre 3 turnos enteros del rival
  for (const s of suelo.filter(s => s.tipo === 'brote')) { quita(s); const cs = cuadro(s.f, s.c, nu('consumible-infusion-infernal', 'cuadro')); explota(cs, FUEGO, 'fuego', .8); prende(cs); await Reloj.espera(350); }
  for (const u of todas()) if (u.bando === b && esCriatura(u) && alli(u.f, u.c, 'nieve').length) pon(u, 'raices', 1);
  for (const u of todas()) if (u.bando === b && u.id === 'golem' && viva(u) && !caida) await jalaGolem(u);
  suelo.filter(s => s.tipo === 'humo' && s.bando === b).forEach(s => { if (!(--s.turnos > 0)) quita(s); }); todas().forEach(u => { if (u.bando === b && !u.bloqueo && --u.enfria <= 0) u.bloqueo = true; });
  for (const u of todas()) if (u.bando === b && u.plazo && --u.plazo <= 0) { u.muerta = true; Sonido.suena('oveja'); await Sala.desvanecer(u); }
  for (const t of suelo.filter(s => s.tipo === 'tumba' && s.bando === b)) if (--t.turnos <= 0) await renace(t);
}

/* ================= objetos: a qué se apunta (meta), qué hacen y cuánto le interesan a la máquina (ia) ================= */
const META = {
  blanco: (u, b) => u && u.bando !== b && !u.heroe && !u.oculta && sinHumo(u),
  enemigo: (u, b) => u && u.bando !== b && sinHumo(u), enemiga: (u, b) => u && u.bando !== b && esCriatura(u) && sinHumo(u), menor: (u, b) => META.enemiga(u, b) && (cartaU(u).costo || 0) <= nu('consumible-canto-de-sirena', 'costo'), mio: (u, b) => u && u.bando === b, mia: (u, b) => u && u.bando === b && esCriatura(u), lista: (u, b) => META.mia(u, b) && !u.actuo && !u.salto, recien: (u, b) => META.mia(u, b) && !!u.cansada && !u.actuo && !quieta(u) && !dormida(u), avance: (u, b) => { if (!META.mia(u, b) || quieta(u) || E(u).raices) return false; const f = u.f + adelante(b); return dentro(f, u.c) && !en(f, u.c) && !vedada(u, f); }, bendice: (u, b) => META.mia(u, b) || (META.enemiga(u, b) && IMPIO.test(u.id)), heroe: (u, b) => u && u.heroe && u.bando === b,
  celda: (u, b, f, c) => dentro(f, c), vacia: (u, b, f, c) => dentro(f, c) && !u, huerto: (u, b, f, c) => dentro(f, c) && !u && !alli(f, c, 'planta').length && !alli(f, c, 'fuego').length, fila: (u, b, f, c) => f === filaDe(b) && !u
};
const PIDE = { recien: 'elige una criatura tuya que acabe de llegar.', avance: 'elige una criatura tuya con la casilla de delante libre.', bendice: 'elige una criatura tuya, o un esqueleto, espectro o demonio enemigo.', blanco: 'elige una criatura o un edificio enemigo. No alcanza al héroe.', enemigo: 'elige a un enemigo.', enemiga: 'elige una criatura enemiga.', menor: `elige una criatura enemiga de costo ${nu('consumible-canto-de-sirena', 'costo')} o menos.`, mio: 'elige a uno de los tuyos.', mia: 'elige una criatura tuya.', lista: 'elige una criatura tuya que no se haya movido ni atacado en este turno.', heroe: 'suéltala en cualquier parte del tablero.', celda: 'elige una casilla.', vacia: 'elige una casilla libre.', huerto: 'elige una casilla libre, sin otra planta ni fuego.', fila: 'elige una casilla libre de tu fila azul.' };
const val = u => u.heroe ? 6 : u.token ? 1 : cartaU(u).costo + 1, porDano = (u, n) => enGuardia(u) ? .5 : u.heroe ? (u.vida <= n ? 99 : n * .45) : u.vida + (u.arm || 0) <= n ? 3 + val(u) : u.edificio ? n * .2 : n * .5;
const AZUL = ['#8ee3ff', '#3f8fc4', '#d8f8ff'], atrasDe = u => { const f = u.f - adelante(u.bando); return u.edificio || E(u).raices || !dentro(f, u.c) || en(f, u.c) || vedada(u, f) ? null : [f, u.c]; };   // la casilla de detrás, hacia su base, si puede retroceder
const suma = (cs, b, fn) => todas().filter(u => hay(cs, u) && sinHeroe(b)(u)).reduce((s, u) => s + (u.bando === b ? -1.25 : 1) * fn(u), 0), falta = u => tope(u) - u.vida;
const tira = async (x, cols) => { Sonido.suena('impulso'); await Motor.disparo(x.h.centro, x.u ? x.u.centro : punto(x.f, x.k), cols); }, brilla = (u, cols, s = 'cura') => { Sonido.suena(s); Motor.estallido(u.centro, cols, 28); };
// mas: a quien aguanta el golpe. tras: después, haya caído o no. op: opciones de herir
const golpea = (n, mas, { tras, op = {}, extra = 0 } = {}) => ({ meta: 'blanco', lanza: true, ia: x => porDano(x.u, typeof n === 'function' ? n(x.u) : n) + (mas ? .8 : 0) + extra, async hace(x) { Sala.senalar(x.j.de, x.j.a2, Registro.COLOR[x.b]); await tira(x, ['#e8e8ee', '#a9a8b0', '#ffffff']); Sala.senalar(); Sonido.suena('impacto'); const { u, j } = x, v = u.vida, r = u.arm; x.para = enGuardia(u); j.rb = { muere: await herir(u, typeof n === 'function' ? n(u) : n, j, { ...op, tiro: true }) }; j.rb.arm = Math.max(0, r - u.arm); j.rb.vida = Math.max(0, v - u.vida); if (mas && viva(u) && !x.para) mas(u, j); if (tras && !caida) await tras(x); } });
const sana = n => ({ meta: 'mia', ia: x => falta(x.u) >= n ? 2 + n * .4 : -1, async hace(x) { brilla(x.u, ['#7dff8a', '#d8ffd8', '#ffffff']); x.j.rb = { cura: curar(x.u, n) }; } });
const revienta = (forma, n, cols, son, mas) => ({ meta: 'celda', lanza: true, forma, ia: x => suma(forma(x.f, x.k), x.b, u => typeof n === 'number' && n ? porDano(u, n) + (mas ? .7 : 0) : u.heroe ? .8 : son === 'gas' && u.edificio ? 0 : val(u) * .6), async hace(x) { const cs = forma(x.f, x.k); await tira(x, cols); explota(cs, cols, son); const l = n ? await area(cs, n, x.j, sinHeroe(x.b), true) : todas().filter(u => hay(cs, u) && sinHeroe(x.b)(u)); if (mas) await mas(l.filter(viva), x, cs); } });
const bomba = (n, extra = {}) => ({ meta: 'celda', lanza: true, forma: (f, k) => (extra.area === 9 ? cuadro : cruz)(f, k, extra.r), queda: true, ia: x => hayAgua(x.f, x.k) ? -1 : suma((extra.area === 9 ? cuadro : cruz)(x.f, x.k, extra.r), x.b, u => porDano(u, n)), async hace(x) { await tira(x, ['#5a5a64', '#ff7a1a', '#2a2a30']); const moj = hayAgua(x.f, x.k); Sonido.suena(moj ? 'gas' : 'mecha'); deja({ tipo: 'bomba', f: x.f, c: x.k, bando: x.b, carta: x.c.id, dano: n, sprite: x.c.sprite, token: !!x.c.espejo, ...(moj ? { apagada: true } : {}), ...extra }); if (!moj) return; Sala.numero(punto(x.f, x.k), 'Bomba apagada', 'mal'); await Reloj.espera(500); if (en(x.f, x.k)) await tomaBomba(en(x.f, x.k), x.j); } });
const siembra = v => ({ meta: 'huerto', queda: true, ia: x => (x.f === filaDe(x.b) + adelante(x.b) * v ? 1.8 : .5), async hace(x) { await tira(x, VERDE); Sonido.suena('planta'); deja({ tipo: 'planta', f: x.f, c: x.k, bando: x.b, carta: x.c.id, sprite: sprPlanta(x.c.id) }); } });
const mejora = (ia, fn, cols = LUZ_, meta = 'mia') => ({ meta, ia, async hace(x) { brilla(x.u, cols); await fn(x.u, x.j, x); } });
const chispa = async (l, n, x, cuantas) => { const ya = new Set(l), sig = []; for (const u of l) for (const p of pegadas(u)) if (!ya.has(p) && !p.heroe && !p.oculta && sig.length < cuantas) { ya.add(p); sig.push([u, p]); } if (!sig.length) return; Sonido.suena('disparo-electrico'); sig.forEach(([u, p]) => Sala.rayo(u.centro, p.centro, 'electrico')); for (const [, p] of sig) await herir(p, n, x.j); };
/* Lo que le conviene a b mojar esas casillas. De las trampas del rival solo cuentan las que ya vio: un bot no adivina */
const valeMojar = (cs, b) => cs.filter(q => dentro(...q)).reduce((s, [f, c]) => {
  const u = en(f, c), mio = u && u.bando === b, suya_ = u && u.bando === otro(b), l = alli(f, c); let v = 0; for (const z of l) v += z.tipo === 'fuego' ? (mio ? 2.4 : suya_ ? -2.4 : .2) : z.tipo === 'trampa' ? (z.bando === b ? -3.2 : z.visto && z.visto[b] ? 2.6 : 0) : z.tipo === 'bomba' && !z.apagada ? (z.bando === b ? -4 : 1 + suma(cruz(f, c), otro(b), x => porDano(x, z.dano))) : z.tipo === 'baba' ? (z.bando === b ? -.6 : .6) : 0;
  if (u && DE_AGUA.test(u.id) && !l.some(z => z.tipo === 'agua')) v += (mio ? 1 : -1) * (quieta(u) ? .5 : 2); if (u && E(u).cieno && !vuela(u)) v += mio ? 1.8 : -1.8; return s + v;
}, 0);
// cuánto daño a distancia deja de llegar si crece esa hierba (menos el que pierden los suyos)
function valeTapar(cs, b) {
  const l = todas(), tiros = l.filter(e => esCriatura(e) && e.dano > 0 && alcanceDe(e) > 1 && !quieta(e)); if (!tiros.length) return 0; const mira = () => tiros.map(e => l.filter(x => x.bando !== e.bando && x.bando !== NADIE && !x.oculta && dist(e, x) <= alcanceDe(e) && (x.heroe ? tocables(e, x).length : !tapado(e, x.f, x.c))).length), antes = mira(), n = suelo.length;
  for (const [f, c] of cs) if (crece([f, c]) && !hayHierba(f, c)) suelo.push({ tipo: 'hierba', f, c }); const luego = mira(); suelo.length = n; return tiros.reduce((s, e, i) => s + (antes[i] && !luego[i] ? 1.3 : antes[i] > luego[i] ? .4 : 0) * (e.bando === b ? -1 : 1) * (e.dano + 1), 0);
}
const vistas_ = b => suelo.filter(s => s.tipo === 'trampa' && s.bando !== b && s.visto && s.visto[b]);
const IMPIO = /esqueleto|espectro|larva|ojo-demoniaco|destripador|escorpion|sucubo|demoniaco/, linea3 = (f, k, b = 'yo') => Array.from({ length: nu('consumible-aliento-de-dragon', 'casillas') }, (_, i) => i).map(i => [f + i * adelante(b), k]);
const EF = {
  pincho: golpea(nu('consumible-pincho', 'dano'), null, { op: { ign: 99 }, extra: .2 }), cuchillo: golpea(u => nu('consumible-cuchillo', falta(u) > 0 ? 'herido' : 'dano')), 'lanza-corta': golpea(nu('consumible-lanza-corta', 'dano')), lanza: golpea(nu('consumible-lanza', 'dano'), null, { tras: x => atraviesa(detras(x.f, x.k, adelante(x.b), 0, x.b), nu('consumible-lanza', 'detras'), x.j, { tiro: true }) }), jabalina: golpea(u => dist(u, heroe(otro(u.bando))) >= nu('consumible-jabalina', 'filas') ? nu('consumible-jabalina', 'lejos') : nu('consumible-jabalina', 'dano')), tridente: golpea(nu('consumible-tridente', 'dano'), null, { tras: async x => { const n = nu('consumible-tridente', 'cartas'); if (viva(x.u) || nMano(x.b) >= MANO || !n) return; await aviso(x.h, n === 1 ? 'Robas una carta' : `Robas ${n} cartas`, x.j); for (let i = 0; i < n && nMano(x.b) < MANO; i++) { const c = await sacar(x.b); if (c) await darCarta(x.b, c, 'mazo'); } } }),
  shuriken: { meta: 'heroe', ia: x => { const l = todas().filter(u => META.blanco(u, x.b)); return l.length ? Math.min(nu('consumible-shuriken', 'cortes'), l.reduce((s, u) => s + Math.ceil((u.vida + (u.arm || 0)) / nu('consumible-shuriken', 'dano')), 0)) * l.reduce((s, u) => s + porDano(u, nu('consumible-shuriken', 'dano')), 0) / l.length + .4 : -1; }, async hace(x) { for (let i = 0; i < nu('consumible-shuriken', 'cortes') && !caida; i++) { const l = todas().filter(u => META.blanco(u, x.b)); if (!l.length) break; const u = alAzar(l); Sonido.suena('impulso'); await Motor.disparo(x.h.centro, u.centro, ['#e8e8ee', '#a9a8b0', '#ffffff']); Sonido.suena('impacto', .7); await herir(u, nu('consumible-shuriken', 'dano'), x.j, { tiro: true }); } } }, boleadoras: golpea(nu('consumible-boleadoras', 'dano'), (u, j) => pon(u, 'lisiado', nu('consumible-boleadoras', 'turnos'), j)), 'hacha-arrojadiza': golpea(nu('consumible-hacha-arrojadiza', 'dano'), (u, j) => pon(u, 'sangrado', nu('consumible-hacha-arrojadiza', 'sangrado'), j)), kunai: golpea(u => nu('consumible-kunai', u.movida || u.heroe ? 'dano' : 'quieto')), bumeran: { ...golpea(nu('consumible-bumeran', 'dano')), vuelve: true }, 'bumeran-usado': golpea(nu('consumible-bumeran', 'dano')),
  'cubo-de-fuerza': revienta(zona_(cuadro, 'consumible-cubo-de-fuerza', 'cuadro'), nu('consumible-cubo-de-fuerza', 'dano'), MORADO, 'explosion', async (l, x) => { for (const u of l) await empujaN(u, Math.sign(u.f - x.f), Math.sign(u.c - x.k), nu('consumible-cubo-de-fuerza', 'empuja'), x.j); }), bomba: bomba(nu('consumible-bomba', 'dano'), { r: nu('consumible-bomba', 'cruz') }), 'bomba-de-fuego': bomba(nu('consumible-bomba-de-fuego', 'dano'), { r: nu('consumible-bomba-de-fuego', 'cruz'), fuego: true }), 'bomba-super-potente': bomba(nu('consumible-bomba-super-potente', 'dano'), { r: nu('consumible-bomba-super-potente', 'cuadro'), area: 9 }), 'bomba-de-hielo': revienta(zona_(cruz, 'consumible-bomba-de-hielo', 'cruz'), nu('consumible-bomba-de-hielo', 'dano'), HIELO, 'hielo', (l, x) => l.forEach(u => pon(u, 'congelado', nu('consumible-bomba-de-hielo', 'turnos'), x.j))), 'bomba-venenosa': bomba(nu('consumible-bomba-venenosa', 'dano'), { r: nu('consumible-bomba-venenosa', 'cruz'), veneno: nu('consumible-bomba-venenosa', 'veneno') }),
  'bomba-electrica': { ...revienta(zona_(cruz, 'consumible-bomba-electrica', 'cruz'), nu('consumible-bomba-electrica', 'dano'), ['#ffffff', '#9ab8ff', '#ffff88'], 'disparo-electrico'), async hace(x) { const cs = this.forma(x.f, x.k), l = todas().filter(u => hay(cs, u) && sinHeroe(x.b)(u)), pos = l.map(u => ({ f: u.f, c: u.c, centro: u.centro })), sig = todas().filter(u => !l.includes(u) && !u.heroe && l.some(q => cerca(q, u))); await tira(x, ['#ffffff', '#9ab8ff', '#ffff88']); explota(cs, ['#ffffff', '#9ab8ff', '#ffff88'], 'disparo-electrico'); await area(cs, nu('consumible-bomba-electrica', 'dano'), x.j, sinHeroe(x.b), true); if (sig.length) { sig.forEach(u => { const q = pos.find(z => cerca(z, u)); if (q && viva(u)) Sala.rayo(q.centro, u.centro, 'electrico'); }); for (const u of sig) await herir(u, nu('consumible-bomba-electrica', 'salto'), x.j, { tiro: true }); } } },
  'bomba-de-humo': { meta: 'celda', forma: zona_(cuadro, 'consumible-bomba-de-humo', 'cuadro'), ia: x => todas().filter(u => u.bando === x.b && esCriatura(u) && hay(EF['bomba-de-humo'].forma(x.f, x.k), u)).length * 1.1 - .8, async hace(x) { await tira(x, HUMO); Sonido.suena('gas'); this.forma(x.f, x.k).filter(q => dentro(...q)).forEach(([f, c]) => deja({ tipo: 'humo', f, c, bando: x.b, turnos: nu('consumible-bomba-de-humo', 'turnos') })); } },
  'bomba-divina': { ...revienta(zona_(cruz, 'consumible-bomba-divina', 'cruz'), nu('consumible-bomba-divina', 'dano') * 2, LUZ_, 'explosion'), ia: x => suma(EF['bomba-divina'].forma(x.f, x.k), x.b, u => IMPIO.test(u.id) ? porDano(u, nu('consumible-bomba-divina', 'dano') * 2) : 0), async hace(x) { const cs = this.forma(x.f, x.k); await tira(x, LUZ_); explota(cs, LUZ_); await area(cs, nu('consumible-bomba-divina', 'dano') * 2, x.j, u => IMPIO.test(u.id), true); } },
  'pocion-de-curacion': mejora(x => falta(x.u) >= 3 ? 1.5 + falta(x.u) * .6 : -1, (u, j) => { j.rb = { cura: curar(u, 99) }; Object.keys(E(u)).forEach(k => ESTADO[k].malo && quitaEstado(u, k)); }, ['#7dff8a', '#d8ffd8', '#ffffff']),
  'pocion-de-escudo': mejora(x => 2 + val(x.u) * .25, u => { const n = nu('consumible-pocion-de-escudo', 'arm'); u.arm += n; Sala.numero(u.centro, '<i class="arm"></i>+' + n, 'arm'); }, HIELO), 'armadura-de-tierra': mejora(x => x.u.cansada ? 2 + val(x.u) * .2 : .5, (u, j) => { const n = nu('consumible-armadura-de-tierra', 'arm'); u.arm += n; Sala.numero(u.centro, '<i class="arm"></i>+' + n, 'arm'); E(u).raices = Math.max(E(u).raices || 0, nu('consumible-armadura-de-tierra', 'turnos')); }, ['#b8ad97', '#8d826e', '#d8ffd8']),
  'pocion-de-velocidad': mejora(x => puede(x.u) && !blancos(x.u).length ? 1.8 : -1, (u, j) => pon(u, 'prisa', 1, j)), 'pocion-de-invisibilidad': mejora(x => val(x.u) > 5 ? 2 : .5, (u, j) => { pon(u, 'invisible', nu('consumible-pocion-de-invisibilidad', 'turnos'), j); }, HUMO), 'pocion-de-levitacion': mejora(x => vuela(x.u) ? -1 : 1, (u, j) => pon(u, 'levita', nu('consumible-pocion-de-levitacion', 'turnos'), j)),
  'pocion-de-fuego': { ...revienta(zona_(cuadro, 'consumible-pocion-de-fuego', 'cuadro'), nu('consumible-pocion-de-fuego', 'dano'), FUEGO, 'fuego', (l, x, cs) => prende(cs)), async hace(x) { const cs = this.forma(x.f, x.k).filter(q => dentro(...q)); await tira(x, FUEGO); explota(cs, FUEGO, 'fuego'); prende(cs); await area(cs, nu('consumible-pocion-de-fuego', 'dano'), x.j, u => !u.heroe && !noArde(u), 'fuego'); } },
  'gas-toxico': { ...revienta(zona_(cuadro, 'consumible-gas-toxico', 'cuadro'), 0, VERDE, 'gas'), async hace(x) { const cs = this.forma(x.f, x.k); await tira(x, VERDE); gasea(cs); todas().filter(u => hay(cs, u) && sinHeroe(x.b)(u)).forEach(u => { delata(u); pon(u, 'veneno', nu('consumible-gas-toxico', 'veneno'), x.j, true); }); } }, 'gas-paralizante': { ...revienta(zona_(cuadro, 'consumible-gas-paralizante', 'cuadro'), 0, ['#ffff88', '#e0d040', '#ffffff'], 'gas'), async hace(x) { const cs = this.forma(x.f, x.k); await tira(x, ['#ffff88', '#e0d040', '#ffffff']); gasea(cs, ['#f0e868', '#c8b830']); todas().filter(u => hay(cs, u)).forEach(u => { delata(u); pon(u, 'paralisis', nu('consumible-gas-paralizante', 'turnos'), x.j, true); }); } },
  congelacion: { meta: 'enemiga', ia: x => val(x.u) * .6, async hace(x) { await tira(x, HIELO); explota([[x.f, x.k]], HIELO, 'hielo', .3); delata(x.u); pon(x.u, 'congelado', nu('consumible-congelacion', 'turnos'), x.j); } },
  'aliento-de-dragon': { meta: 'celda', forma: linea3, ia: x => todas().filter(u => hay(linea3(x.f, x.k, x.b), u) && sinHeroe(x.b)(u)).reduce((s, u) => s + (u.bando === x.b ? -1.25 : 1) * porDano(u, nu('consumible-aliento-de-dragon', 'dano')), 0), async hace(x) { const cs = linea3(x.f, x.k, x.b); await tira(x, FUEGO); explota(cs, FUEGO, 'fuego', 1); await area(cs, nu('consumible-aliento-de-dragon', 'dano'), x.j, sinHeroe(x.b), 'fuego'); } },
  'pocion-de-purificacion': mejora(x => Object.keys(E(x.u)).filter(k => ESTADO[k].malo).length * 2 - .5, (u, j) => { Object.keys(E(u)).forEach(k => ESTADO[k].malo && quitaEstado(u, k)); pon(u, 'inmune', nu('consumible-pocion-de-purificacion', 'turnos'), j); }, HIELO),
  'pocion-de-experiencia': { meta: 'heroe', ia: () => 6, async hace(x) { const n = nu('consumible-pocion-de-experiencia', 'oro'); brilla(x.u, LUZ_, 'oro'); Sala.numero(x.u.centro, `+${n} de oro`, 'bien'); darOro(x.b, n); } },
  teletransporte: mejora(x => E(x.u).raices ? 2 : .6, async (u, j) => { const l = destinosTp(u); if (l.length) await teleporta(u, ...alAzar(l), j); }, MORADO),
  'pergamino-de-terror': { meta: 'enemiga', ia: x => Math.max(0, 4 - dist(x.u, heroe(x.b))) + val(x.u) * .15, async hace(x) { await tira(x, ['#2a1a3a', '#8a3fd0', '#000000']); await aviso(x.u, 'Huye aterrado', x.j); await retrocede(x.u, nu('consumible-pergamino-de-terror', 'huye'), x.j); } },
  'cancion-de-cuna': { meta: 'heroe', ia: x => todas().filter(u => esCriatura(u) && u.bando !== x.b).reduce((s, u) => s + val(u) * .35, 0), async hace(x) { Sonido.suena('cuna'); for (const u of todas().filter(u => esCriatura(u) && u.bando !== x.b)) { E(u).sueno = nu('consumible-cancion-de-cuna', 'turnos'); u.sana = true; Sala.numero(u.centro, 'Dormido', 'mal'); } await Reloj.espera(700); } },
  'canto-de-sirena': { meta: 'menor', ia: x => val(x.u) * 1.1 + 1, async hace(x) { await tira(x, ['#ff6ad5', '#ffd0f2', '#b0208a']); await destapa(x.u, x.j); const u = x.u; u.bando = x.b; u.dir = x.b === 'yo' ? 1 : -1; u.cansada = true; await aviso(u, 'Cambia de bando', x.j); } },
  'imagen-prismatica': { meta: 'heroe', si: () => false, falta: 'aún no has jugado ninguna carta que copiar.', ia: () => -1, async hace() {} },
  retribucion: { meta: 'heroe', ia: x => { const n = nu('consumible-retribucion', x.u.vida <= VIDA / 2 ? 'mitad' : 'dano'); return todas().filter(u => !u.heroe).reduce((s, u) => s + (u.bando === x.b ? -1.2 : 1) * porDano(u, n), 0); }, async hace(x) { const n = nu('consumible-retribucion', x.u.vida <= VIDA / 2 ? 'mitad' : 'dano'); await aviso(x.u, `Retribución: ${n} a todos`, x.j); const cs = todas().filter(u => !u.heroe).map(u => [u.f, u.c]); if (!cs.length) return; explota(cs, LUZ_, 'explosion', 1.3); await area(cs, n, x.j); } },
  identificacion: { meta: 'heroe', ia: () => 1.5, async hace(x) { const l = suelo.filter(s => s.tipo === 'trampa' && s.bando !== x.b); l.forEach(s => { s.visto = { ...s.visto, [x.b]: 1 }; }); brilla(x.u, LUZ_, 'habilidad'); await aviso(x.u, conMano(x.b) ? (l.length ? `Ves ${l.length} ${l.length === 1 ? 'trampa' : 'trampas'}` : 'No hay trampas del rival') : 'Busca trampas', x.j); } },
  'piedra-de-sueno': { meta: 'enemiga', ia: x => E(x.u).sueno ? -1 : val(x.u) * .65, async hace(x) { await tira(x, MORADO); Sonido.suena('cuna'); delata(x.u); E(x.u).sueno = nu('consumible-piedra-de-sueno', 'turnos'); Sala.numero(x.u.centro, 'Dormido', 'mal'); } }, 'piedra-explosiva': revienta(zona_(cruz, 'consumible-piedra-explosiva', 'cruz'), nu('consumible-piedra-explosiva', 'dano'), FUEGO, 'explosion'),
  'piedra-electrica': { ...golpea(nu('consumible-piedra-electrica', 'dano')), async hace(x) { Sonido.suena('disparo-electrico'); const l = pegadas(x.u).filter(p => p.bando !== x.b && !p.heroe).slice(0, nu('consumible-piedra-electrica', 'saltos')), q = x.u.centro; Sala.rayo(x.h.centro, q, 'electrico'); await Reloj.espera(120); await herir(x.u, nu('consumible-piedra-electrica', 'dano'), x.j, { tiro: true }); for (const p of l) if (viva(p)) { Sala.rayo(q, p.centro, 'electrico'); await herir(p, nu('consumible-piedra-electrica', 'salto'), x.j, { tiro: true }); } } },
  'piedra-de-rebano': { meta: 'vacia', ia: x => x.f === filaDe(x.b) + adelante(x.b) ? 1.9 : .3, async hace(x) { await tira(x, ['#ffffff', '#e8e2d0', '#c8c0b0']); Sonido.suena('oveja'); const l = [[x.f, x.k], ...alLado(x.f, x.k).filter(([f, c]) => dentro(f, c) && !en(f, c))].slice(0, nu('consumible-piedra-de-rebano', 'ovejas')); await Promise.all(l.map(q => nueva(OVEJA, ...q, x.b, { token: true, plazo: nu('consumible-piedra-de-rebano', 'turnos') }))); todas().filter(u => u.id === 'oveja').forEach(u => { u.cansada = false; }); } },
  'piedra-de-salto': mejora(x => !quieta(x.u) && !blancos(x.u).length ? 1.7 : -1, u => { u.antes = u.cansada; u.salto = true; u.cansada = false; Sala.numero(u.centro, 'Salto: ' + nu('consumible-piedra-de-salto', 'casillas'), 'bien'); }, HIELO, 'lista'),
  'piedra-de-ira': { meta: 'enemiga', ia: x => porDano(x.u, pegadas(x.u).filter(p => p.bando === x.u.bando && esCriatura(p) && !quieta(p) && atrae(p, x.u)).reduce((s, p) => s + p.dano, 0)), async hace(x) { await tira(x, ['#ff3b1a', '#8f1d22', '#ffd34a']); const u = x.u; delata(u); await aviso(u, 'Marcado: los suyos lo atacan', x.j); for (const p of pegadas(u).filter(p => p.bando === u.bando && esCriatura(p) && !quieta(p) && atrae(p, u))) { if (!viva(u) || caida) break; if (!viva(p) || !p.dano) continue; const m = await Sala.golpe(p, u, filtro(u, p.dano)); if (E(u).sueno) quitaEstado(u, 'sueno'); if (m) await muere(u, null, x.j); else await sobrevive(u, x.j); } } },
  'semilla-de-curacion': siembra(1), 'semilla-de-tierra': siembra(1), ciegahierba: siembra(3), 'tarro-de-miel': { meta: 'fila', ia: () => 2.4, async hace(x) { Motor.estallido(punto(x.f, x.k), ['#ffb030', '#ffd84a', '#c98f2b'], 24); const n = await nueva(POR['criatura-abeja'], x.f, x.k, x.b, { vida: nu('consumible-tarro-de-miel', 'svida'), dano: nu('consumible-tarro-de-miel', 'sdano'), token: true }); await pisar(n, x.j); } },
  'racion-pequena': { meta: 'heroe', ia: x => todas().filter(u => u.bando === x.b && esCriatura(u) && falta(u) > 0).length * 1.1 - .3, async hace(x) { for (const u of todas().filter(u => u.bando === x.b && esCriatura(u))) if (falta(u) > 0) { brilla(u, ['#7dff8a', '#d8ffd8', '#ffffff']); curar(u, nu('consumible-racion-pequena', 'cura')); } } }, 'racion-de-comida': sana(nu('consumible-racion-de-comida', 'cura')), 'pastel-de-carne': mejora(x => falta(x.u) >= 3 ? 2 + falta(x.u) * .6 : -1, (u, j) => { const n = nu('consumible-pastel-de-carne', 'mas'); u.tope = tope(u) + nu('consumible-pastel-de-carne', 'vida'); u.dano += n; u.danoBase += n; j.rb = { cura: curar(u, 99) }; }, ['#7dff8a', '#ffd98a', '#ffffff']),
  'carne-cruda': { meta: 'mia', ia: x => falta(x.u) >= 2 && x.u.vida > 1 ? 1.6 : -1, async hace(x) { if (azar() < nu('consumible-carne-cruda', 'prob') / 100) { await aviso(x.u, 'Le sienta mal', x.j); await herir(x.u, nu('consumible-carne-cruda', 'dano'), x.j, { ign: 99, puro: true }); } else { brilla(x.u, ['#7dff8a', '#d8ffd8', '#ffffff']); x.j.rb = { cura: curar(x.u, nu('consumible-carne-cruda', 'cura')) }; } } },
  ankh: { meta: 'heroe', ia: x => todas().filter(u => u.bando === x.b && esCriatura(u) && !u.token).length ? 4 : -1, async hace(x) { brilla(x.u, LUZ_, 'revive'); B[x.b].ankh = (B[x.b].ankh || 0) + 1; await aviso(x.u, 'La próxima criatura que muera revive', x.j); } },
  // las 5 del 01-01-2027
  'infusion-acuatica': { meta: 'celda', ia: x => .3 + valeMojar(alli(x.f, x.k, 'fuego').length ? cruz(x.f, x.k).filter(([f, c], i) => !i || alli(f, c, 'fuego').length) : [[x.f, x.k]], x.b), async hace(x) { await tira(x, AZUL); Sonido.suena('agua'); if (alli(x.f, x.k, 'fuego').length) cruz(x.f, x.k).forEach(([f, c]) => alli(f, c, 'fuego').forEach(s => { apaga(f, c); quita(s); })); Sala.efecto('salpica', [[x.f, x.k]]); moja([[x.f, x.k]], x.j); await Reloj.espera(450); } },
  'nubes-de-tormenta': { meta: 'celda', forma: zona_(cuadro, 'consumible-nubes-de-tormenta', 'cuadro'), suave: true, ia: x => .6 + valeMojar(EF['nubes-de-tormenta'].forma(x.f, x.k), x.b), async hace(x) { const cs = this.forma(x.f, x.k).filter(q => dentro(...q)), [uno, ...resto] = cs; await tira(x, ['#8a94ad', '#cfdcff', '#4a5a78']); Sonido.suena('trueno'); await Sala.efecto('llueve', [uno]); moja([uno], x.j); await Sala.efecto('llueve', resto); moja(resto, x.j); await Reloj.espera(300); } },
  'varita-de-recrecimiento': { meta: 'celda', forma: cono, suave: true, ia: x => { const cs = cono(x.f, x.k, x.b); return 1.4 + cs.filter(crece).length * .12 + valeTapar(cs, x.b); }, async hace(x) { const cs = cono(x.f, x.k, x.b); await tira(x, VERDE); for (let i = 0; i < nu('consumible-varita-de-recrecimiento', 'filas'); i++) { const l = cs.filter(q => Math.abs(q[0] - x.f) === i && crece(q)); if (!l.length) continue; Sonido.suena('planta', .8); l.forEach(q => { criaHierba(...q); Motor.estallido(punto(...q, .2), VERDE, 14, 8, 26); }); await Reloj.espera(190); } await brota(cs, x.j); } },
  'piedra-de-terror': { meta: 'enemiga', ia: x => { const u = x.u, q = atrasDe(u); if (!q) return -1; const l = alli(...q), pega_ = dist(u, x.h) <= alcanceDe(u) && !quieta(u); return (pega_ ? 1.5 + u.dano * .7 : dist(u, x.h) <= alcanceDe(u) + 1 ? 1.2 : .4) + (l.some(z => (z.tipo === 'trampa' && z.bando === x.b) || z.tipo === 'fuego') && !vuela(u) ? 2 : 0); }, async hace(x) { const u = x.u; await tira(x, ['#2a1a3a', '#8a3fd0', '#ff9a2e']); delata(u); let n = 0; while (n < nu('consumible-piedra-de-terror', 'huye') && viva(u)) { const q = atrasDe(u); if (!q) break; if (!n) await aviso(u, 'Retrocede', x.j); await anda(u, [{ f: q[0], c: q[1] }], x.j); n++; } if (!n) { Sala.numero(u.centro, 'No puede retroceder', 'mal'); (x.j.hab = x.j.hab || []).push('No tenía a dónde retroceder'); await Reloj.espera(500); } } },
  // dos: señala dos casillas. La segunda viaja en la jugada (f2, k2) y haz() la deja en P.dos. par: la que elige un bot; sin trampas a la vista, tira a ciegas
  'piedra-de-clarividencia': { meta: 'celda', dos: true, ia: x => { const l = vistas_(x.b), i = l.findIndex(s => s.f === x.f && s.c === x.k); return l.length ? (i ? -1 : 1.2 + 2.2 * Math.min(2, l.length)) : suelo.some(s => s.tipo === 'trampa' && s.bando !== x.b) && nMano(x.b) > 3 && !en(x.f, x.k) && x.f > 1 && x.f < 5 ? 1.7 : -1; },
    par(f, k, b) { const o = vistas_(b).find(s => s.f !== f || s.c !== k); if (o) return [o.f, o.c]; const l = celdas().filter(([a, c]) => (a !== f || c !== k) && a > 1 && a < 5 && !en(a, c)); return l.length ? l[Math.floor(Math.random() * l.length)] : [f === 3 ? 2 : 3, k]; },
    async hace(x) {
      const cs = [[x.f, x.k], ...(P.dos ? [P.dos] : [])]; let n = 0; Sonido.suena('impulso'); await Promise.all(cs.map(q => Motor.disparo(x.h.centro, punto(...q), ['#ff9a2e', '#ffd84a', '#ffffff']))); Sonido.suena('habilidad'); Sala.efecto('ojo', cs); await Reloj.espera(650);
      for (const [f, c] of cs) { const l = alli(f, c, 'trampa').filter(s => s.bando !== x.b); if (!l.length) { Sala.numero(punto(f, c, .5), 'Nada', 'mal'); continue; } for (const s of l) { const g = nu('consumible-piedra-de-clarividencia', 'oro'); s.visto = { yo: 1, rival: 1 }; Sonido.suena('trampa', .6); await Reloj.espera(420); retira(s); n += g; Sonido.suena('oro'); Motor.estallido(punto(f, c), LUZ_, 34, 10, 42); Sala.numero(punto(f, c, .5), `${POR[s.carta].nombre}: +${g} de oro`, 'bien'); (x.j.hab = x.j.hab || []).push(`Desarma: ${POR[s.carta].nombre} (+${g} de oro)`); } }
      if (n) darOro(x.b, n); else (x.j.hab = x.j.hab || []).push('No había trampas'); await Reloj.espera(600);
    } },
  // las 38 del 28-12-2026
  'piedra-arrojadiza': golpea(u => nu('consumible-piedra-arrojadiza', u.edificio && !esMimic(u) ? 'edificio' : 'dano')), 'dardo-de-putrebaya': golpea(nu('consumible-dardo-de-putrebaya', 'dano'), (u, j) => pon(u, 'corrosion', 2, j), { extra: 1 }), 'martillo-arrojadizo': golpea(nu('consumible-martillo-arrojadizo', 'dano'), null, { extra: .8, tras: async x => { if (!x.para) await empujaN(x.u, adelante(x.b), 0, nu('consumible-martillo-arrojadizo', 'empuja'), x.j); } }),
  'dardo-de-fuego': golpea(nu('consumible-dardo-de-fuego', 'dano'), null, { extra: 1.4, tras: async x => { Sonido.suena('fuego', .7); prende([[x.f, x.k]]); } }),
  'dardo-de-esfumahoja': golpea(nu('consumible-dardo-de-esfumahoja', 'dano'), null, { extra: 1, tras: async x => { if (x.para || !viva(x.u) || !esCriatura(x.u)) return; const l = destinosTp(x.u); if (l.length) await teleporta(x.u, ...alAzar(l), x.j); } }),
  'dardo-de-bendicion': { meta: 'bendice', ia: x => x.u.bando === x.b ? (atacaYa(x.u) && blancos(x.u).length ? 2.5 : -1) : porDano(x.u, nu('consumible-dardo-de-bendicion', 'dano')), async hace(x) { await tira(x, LUZ_); if (x.u.bando === x.b) { Sonido.suena('habilidad'); pon(x.u, 'bendito', 1, x.j); } else { explota([[x.f, x.k]], LUZ_, 'impacto', .3); await herir(x.u, nu('consumible-dardo-de-bendicion', 'dano'), x.j, { tiro: true }); } } },
  'dardo-de-adrenalina': { meta: 'recien', ia: x => 1 + val(x.u) * .35, async hace(x) { await tira(x, ['#ffe44a', '#ff7a1a', '#ffffff']); x.u.cansada = false; await aviso(x.u, 'Ya puede actuar', x.j); } },
  'bomba-de-goo': revienta(zona_(cruz, 'consumible-bomba-de-goo', 'cruz'), nu('consumible-bomba-de-goo', 'dano'), CIENO, 'explosion', (l, x, cs) => { l.filter(u => u.bando !== x.b).forEach(u => pon(u, 'lisiado', nu('consumible-bomba-de-goo', 'lisiado'), x.j)); cs.filter(q => dentro(...q) && !alli(...q, 'baba').length).forEach(([f, c]) => deja({ tipo: 'baba', f, c, bando: x.b, turnos: 2 * nu('consumible-bomba-de-goo', 'turnos'), lisia: true })); }),
  'bomba-de-lana': { meta: 'celda', forma: (f, k, b = 'yo') => cuadro(f, k, nu('consumible-bomba-de-lana', 'cuadro')).filter(([a, c]) => dentro(a, c) && !en(a, c) && a !== filaDe(otro(b))), ia: x => { const n = EF['bomba-de-lana'].forma(x.f, x.k, x.b), h = x.h; return n.filter(([f]) => Math.abs(f - h.f) <= 3).length * .35 * Math.min(1, todas().filter(u => u.bando !== x.b && esCriatura(u) && dist(u, h) <= 4).length); }, async hace(x) { const l = EF['bomba-de-lana'].forma(x.f, x.k, x.b); await tira(x, ['#ffffff', '#e8e2d0', '#c8c0b0']); Sonido.suena('oveja'); await Promise.all(l.map(q => nueva(OVEJA, ...q, x.b, { token: true, plazo: nu('consumible-bomba-de-lana', 'turnos') }))); } },
  'infusion-de-ventisca': { meta: 'celda', forma: zona_(cuadro, 'consumible-infusion-de-ventisca', 'cuadro'), ia: x => suma(EF['infusion-de-ventisca'].forma(x.f, x.k), x.b, u => esCriatura(u) ? val(u) * .4 : 0), async hace(x) { const cs = this.forma(x.f, x.k).filter(q => dentro(...q)); await tira(x, HIELO); explota(cs, HIELO, 'hielo', .5); cs.forEach(([f, c]) => { alli(f, c, 'nieve').forEach(quita); deja({ tipo: 'nieve', f, c, turnos: 2 * nu('consumible-infusion-de-ventisca', 'turnos') }); }); } },
  'gas-corrosivo': { ...revienta(zona_(cuadro, 'consumible-gas-corrosivo', 'cuadro'), 0, ['#ff8c1a', '#c85a00', '#ffd27a'], 'gas'), ia: x => suma(EF['gas-corrosivo'].forma(x.f, x.k), x.b, u => u.edificio ? 0 : porDano(u, REGLA.corrosion1 + REGLA.corrosion2)), async hace(x) { const cs = this.forma(x.f, x.k), cols = ['#ff8c1a', '#c85a00', '#ffd27a']; await tira(x, cols); gasea(cs, cols); todas().filter(u => hay(cs, u) && !u.heroe).forEach(u => { delata(u); pon(u, 'corrosion', 2, x.j, true); }); } },
  'martillo-de-hierro': (g => ({ ...g, ia: x => porDano({ ...x.u, arm: 0 }, nu('consumible-martillo-de-hierro', 'dano')) + (x.u.arm || 0) * .4, async hace(x) { if (x.u.arm > 0 && !enGuardia(x.u)) { Sala.numero(x.u.centro, '<i class="arm"></i>-' + x.u.arm, 'arm'); Sonido.suena('armadura'); x.u.arm = 0; } await g.hace(x); } }))(golpea(nu('consumible-martillo-de-hierro', 'dano'))),
  'bomba-de-metralla': revienta((f, k) => [[f, k], ...[[-1, 0], [0, -1], [0, 1], [1, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => { for (let i = 1; dentro(f + a * i, k + b * i); i++) if (en(f + a * i, k + b * i)) return [f + a * i, k + b * i]; }).filter(Boolean)], nu('consumible-bomba-de-metralla', 'dano'), ['#c8c0b0', '#ff7a1a', '#ffffff'], 'explosion'),
  'infusion-infernal': { ...revienta(zona_(cruz, 'consumible-infusion-infernal', 'cruz'), nu('consumible-infusion-infernal', 'dano'), FUEGO, 'fuego'), ia: x => suma(cuadro(x.f, x.k, nu('consumible-infusion-infernal', 'cuadro')), x.b, u => porDano(u, nu('consumible-infusion-infernal', 'dano') + 1)), async hace(x) { const cs = this.forma(x.f, x.k).filter(q => dentro(...q)); await tira(x, FUEGO); explota(cs, FUEGO, 'fuego'); prende(cs); deja({ tipo: 'brote', f: x.f, c: x.k, bando: x.b }); await area(cs, nu('consumible-infusion-infernal', 'dano'), x.j, u => !u.heroe && !noArde(u), 'fuego'); } },
  'reclamar-trampa': { meta: 'heroe', si: b => !!miTrampa(b), falta: 'no tienes ninguna trampa puesta.', ia: () => -1, async hace(x) { const s = miTrampa(x.b); if (!s) return; quita(s); Motor.estallido(punto(s.f, s.c), MORADO, 20); await aviso(x.u, 'Recupera su trampa', x.j); await darCarta(x.b, POR[s.carta]); } },
  alquimizar: { meta: 'heroe', si: b => nMano(b) > 1, falta: 'necesitas otra carta en la mano.', ia: x => { const l = enMano(x.b), m = Math.max(0, ...l.map(c => c.costo)); return l.length > 2 && m >= 4 && m > B[x.b].oro + 1 ? 2.2 : -1; }, async hace(x) { const c = enMano(x.b).sort((a, b) => b.costo - a.costo)[0]; if (!c) return; sueltaDeMano(x.b, c); aBasura(x.b, c); const n = Math.min(nu('consumible-alquimizar', 'tope'), Math.floor(c.costo / 2)); Sonido.suena('oro'); brilla(x.u, LUZ_, 'oro'); await aviso(x.u, `${c.nombre} por ${n} de oro`, x.j); darOro(x.b, n); } },
  transmutacion: { meta: 'heroe', si: b => nMano(b) > 1, falta: 'necesitas otra carta en la mano.', ia: x => { const l = enMano(x.b); return l.length > 2 && l.filter(c => c.costo > B[x.b].max).length >= l.length * .7 ? 2.6 : -1; }, async hace(x) { const l = enMano(x.b), q = B[x.b]; brilla(x.u, MORADO, 'habilidad'); for (const c of l) { sueltaDeMano(x.b, c); q.mazo.push(deSiempre(c)); } baraja(q.mazo, azar); estados(); await aviso(x.u, 'Cambia su mano', x.j); for (let i = 0; i < l.length; i++) { const c = await sacar(x.b); if (c) await darCarta(x.b, c); } } },
  'mapeo-magico': { meta: 'heroe', ia: () => 1.5, async hace(x) { const l = suelo.filter(s => s.tipo === 'trampa' && s.bando !== x.b); l.forEach(s => { s.visto = { ...s.visto, [x.b]: 1 }; }); brilla(x.u, LUZ_, 'habilidad'); const s = l.sort((a, b) => dist(a, x.u) - dist(b, x.u) || a.uid - b.uid)[0]; if (s) { quita(s); Motor.estallido(punto(s.f, s.c), LUZ_, 24); if (!s.token) aBasura(s.bando, POR[s.carta]); } await aviso(x.u, s ? 'Desarma: ' + POR[s.carta].nombre : 'No hay trampas del rival', x.j); } },
  'pergamino-de-furia': { meta: 'heroe', si: b => todas().some(u => META.mia(u, b)), falta: 'no tienes criaturas en el tablero.', ia: x => todas().filter(u => u.bando === x.b && atacaYa(u) && blancos(u).some(e => !e.heroe)).length * 1.3 + todas().filter(u => META.mia(u, x.b) && (E(u).sueno || 0) > 1).reduce((s, u) => s + val(u) * .4, 0), async hace(x) { for (const u of todas().filter(u => META.mia(u, x.b))) { brilla(u, ['#ff3b1a', '#ffd34a', '#8f1d22'], 'habilidad'); if (E(u).sueno) { quitaEstado(u, 'sueno'); Sala.numero(u.centro, 'Despierta', 'bien'); } pon(u, 'furia', 1, x.j); } } },
  'rosa-marchita': { meta: 'heroe', si: b => [0, 1, 2, 3, 4].some(k => !en(filaDe(b), k)), falta: 'tu fila azul está llena: mueve a alguno de los tuyos.', ia: () => 9, async hace(x) { const f = filaDe(x.b), k = [2, 1, 3, 0, 4].find(k => !en(f, k)); Sonido.suena('revive'); Motor.estallido(punto(f, k), ['#ff6ad5', '#ffffff', '#8a1f3a'], 34); const n = await nueva(FANTASMA, f, k, x.b, { token: true }); await pisar(n, x.j); } },
  'reloj-de-arena': { meta: 'heroe', ia: x => todas().filter(u => u.bando !== x.b && esCriatura(u) && dist(u, x.h) > alcanceDe(u)).reduce((s, u) => s + val(u) * .35, 0), async hace(x) { Sonido.suena('tic'); for (const u of todas().filter(u => u.bando !== x.b && esCriatura(u))) { Motor.estallido(u.centro, ['#ffd84a', '#c98f2b', '#ffffff'], 14); pon(u, 'raices', nu('consumible-reloj-de-arena', 'turnos'), x.j); } } },
  'capa-de-espinas': mejora(x => E(x.u).espinas ? -1 : 1 + x.u.vida * .15 + pegadas(x.u).filter(e => e.bando !== x.b && e.dano > 0).length * .7, (u, j) => pon(u, 'espinas', 99, j), ['#b8894a', '#7a4a20', '#ffffff']),
  'cadenas-etereas': mejora(x => { const m = Math.abs(heroe(otro(x.b)).f - x.u.f); return x.u.cansada && m > 1 ? 1.8 + x.u.dano * .6 : .3; }, async (u, j, x) => { const l = []; for (let f = u.f + adelante(x.b); l.length < nu('consumible-cadenas-etereas', 'casillas') && dentro(f, u.c) && !en(f, u.c) && !vedada(u, f); f += adelante(x.b)) l.push({ f, c: u.c }); Sonido.suena('cadena'); await anda(u, l, j); }, ['#4fd08a', '#1f6d4a', '#ffffff'], 'avance'),
  'elixir-de-poderio': mejora(x => 1.6 + val(x.u) * .22, (u, j) => { const n = nu('consumible-elixir-de-poderio', 'vida'); u.tope = tope(u) + n; j.rb = { cura: curar(u, n) }; }, ['#ff5a5a', '#ffd0d0', '#ffffff']),
  'sangre-de-dragon': mejora(x => atacaYa(x.u) && blancos(x.u).some(e => !e.heroe) ? 2.5 + val(x.u) * .15 : -1, (u, j) => pon(u, 'dragon', nu('consumible-sangre-de-dragon', 'turnos'), j), FUEGO),
  'toque-helado': mejora(x => !E(x.u).helado && atacaYa(x.u) ? Math.max(0, ...blancos(x.u).filter(e => esCriatura(e) && e.vida + (e.arm || 0) > x.u.dano).map(e => val(e) * .6)) : -1, (u, j) => pon(u, 'helado', 99, j), HIELO)
};
// arrojadizo: se lanza a un sitio o a alguien. consumible: se usa en los tuyos o en toda la partida. Los dos guardan «consumible-» en el id, para no romper los mazos ya hechos
const objeto = c => c.tipo === 'consumible' || c.tipo === 'arrojadizo' ? EF[c.id.slice(11)] : null;
// jugada de un bot, con la segunda casilla si la carta la pide
const conDos = (a, c, f, k, b) => { const e = objeto(c); if (!e || !e.dos) return a; const q = e.par(f, k, b); return { ...a, f2: b === 'yo' ? q[0] : 6 - q[0], k2: q[1] }; };
// las que no apuntan a nadie: se sueltan en cualquier casilla. La jugada siempre se apunta en el héroe, así los bots, la red y las repeticiones no cambian
const sinApuntar = c => (objeto(c) || {}).meta === 'heroe';
// ¿es un arrojadizo (criatura o edificio), una poción o un pergamino de los que van al enemigo (solo criatura), sobre uno propio? También se puede, pero va aparte de vale() por lo mismo que propios()
const aPropia = (c, f, k, b = 'yo') => { const e = objeto(c), u = en(f, k); return !!(e && !yaUsado(c, u) && u && u.bando === b && !u.heroe && !u.oculta && viva(u) && (c.tipo === 'arrojadizo' ? sinHumo(u) : apuntable(u)) && (e.meta === 'blanco' || (e.meta === 'enemiga' && esCriatura(u)))); };
// límites: 2 estructuras (los mimics en forma de cofre cuentan) y 2 trampas por jugador, y cada consumible una sola vez sobre la misma tropa
const MAX_ESTRUCTURAS = 2, esEstructura = id => !!id && (id.startsWith('edificio-') || id.startsWith('criatura-mimic')), sinHueco = (c, b) => !P.practica && esEstructura(c.id) && todas().filter(x => x.bando === b && viva(x) && esEstructura(x.carta) && (x.edificio || x.oculta)).length >= MAX_ESTRUCTURAS, sinTrampa = (c, b) => !P.practica && !(jefeDe(b) || {}).veta && c.tipo === 'trampa' && suelo.filter(z => z.tipo === 'trampa' && z.bando === b).length >= 2, yaUsado = (c, u) => !!(!P.practica && c.tipo === 'consumible' && u && !u.heroe && u.usados?.includes(c.id));
// ¿se puede jugar esa carta en esa casilla?
function vale(c, f, k, b = 'yo') { const u = en(f, k), o = objeto(c); if (((jefeDe(b) || {}).veta || (() => false))(c, b) || sinHueco(c, b) || sinTrampa(c, b) || yaUsado(c, u) || o && o.si && !o.si(b)) return false; if (!o && P.modo === 'creativo' && !P.auto) return dentro(f, k) && !u; if (c.tipo === 'criatura' && !cierra(c)) return f === filaDe(b) && !u; if (c.tipo === 'edificio' || c.tipo === 'trampa') return dentro(f, k) && !u && f !== filaDe(otro(b)); if (u && u.bando !== b && E(u).invisible && c.tipo !== 'arrojadizo' && /^(blanco|enemig|menor)/.test(o.meta)) return false; return !!META[o.meta](u, b, f, k); }
// lo que pasa cuando la carta llega a su casilla
async function resuelve(c, f, k, b, j, u, h) {
  if ((jefeDe(b) || {}).gasta) jefeDe(b).gasta(c, b);
  if (c.tipo === 'criatura' || c.tipo === 'edificio') {
    const n = await nueva(c, f, k, b, c.espejo ? { espejo: true } : {}); if (c.id === 'criatura-gnoll-zapador') { const l = [[adelante(b), 0], [adelante(b), -1], [adelante(b), 1]].map(([x, y]) => [f + x, k + y]).filter(([x, y]) => dentro(x, y) && !en(x, y)); if (l.length) { await aviso(n, 'Esconde una trampa de fuego', j); const [x, y] = alAzar(l); deja({ tipo: 'trampa', f: x, c: y, bando: b, carta: 'trampa-trampa-de-fuego', token: true, sprite: POR['trampa-trampa-de-fuego'].sprite }); } }
    if (esCriatura(n)) await pisar(n, j); return;
  }
  if (c.tipo === 'trampa') { deja({ tipo: 'trampa', f, c: k, bando: b, carta: c.id, sprite: c.sprite, token: !!c.espejo }); if (c.espejo) aBasura(b, c); Sonido.suena('mecha', .5); return; }
  if (c.tipo === 'consumible' && u && !u.heroe) (u.usados = u.usados || []).push(c.id);
  const e = objeto(c); if (/pergamino|mapeo|transmutacion/.test(c.id)) Sonido.suena('leer'); const uid0 = P.uid; await e.hace({ c, f, k, b, u, h, j }); if (e.queda && !c.espejo) return; if (e.queda) suelo.forEach(s => { if (s.uid > uid0 && s.carta === c.id) s.token = true; }); Sonido.suena('carta-basura'); if (e.vuelve && !caida) { await aviso(h, 'El bumerán vuelve', j); await darCarta(b, c.espejo ? fijada(BUMERAN2, c.costo) : BUMERAN2); } else aBasura(b, c);
}

/* ================= la máquina: juega con las mismas reglas y sin ver tu mano ni las trampas ================= */
async function maquina(p, yo = 'rival') {   // yo: a quién maneja (el simulador la pone en los dos lados)
  const nivel = jefeDe(yo) ? 'rapido' : P.niveles ? P.niveles[sillaDe(yo)] : P.reto ? 'reto' : P.nivel, N = NIVELES[nivel]; if (N && N.piensa) return Cerebro.juega(p, yo, N);
  const q = B[yo], G = f => yo === 'yo' ? f : 6 - f, L = f => 6 - G(f), sigue = () => !caida && !fin && p === partida && turno === yo, libreYa = async () => { while (ocupado && p === partida) await new Promise(r => setTimeout(r, 30)); };
  const hace = async a => { await libreYa(); if (!sigue()) return false; if (!legal(yo, a)) { console.warn('La máquina pensó algo no válido', JSON.stringify(a)); return false; } await haz(yo, a); await libreYa(); return sigue(); };
  await libreYa(); await Reloj.espera(700);
  for (let i = 0; i < 7 && sigue(); i++) {
    if (nivel === 'facil' && i && Math.random() < .55) break; if (P.modo === 'tutorial' && i) break; const ops = [], h = heroe(yo);
    q.mano.forEach(c => { if (c.costo > q.oro) return; const e = objeto(c); for (let f = 0; f < 7; f++) for (let k = 0; k < 5; k++) if ((!cierra(c) || f === filaDe(yo)) && vale(c, f, k, yo)) { const u = en(f, k); let v; if (c.tipo === 'criatura') v = 3 + c.costo - Math.abs(k - 2) * .1; else if (c.tipo === 'edificio') v = 1.6 + c.costo * .7 - Math.abs(L(f) - 2) * .5 - Math.abs(k - 2) * .2; else if (c.tipo === 'trampa') v = f < 2 || f > 4 ? 0 : 1.7 + c.costo * .35 - Math.abs(k - 2) * .1; else v = e.ia({ u, f, k, b: yo, h }) - c.costo * (e.vuelve ? .5 : .12); ops.push([v + Math.random() * (nivel === 'facil' ? 5 : .6), c, f, k]); } });
    ops.sort((a, b) => b[0] - a[0]); if (!ops.length || ops[0][0] < 1.5) break; const [, c, f, k] = ops[0]; if (!await hace(conDos({ t: 'jugar', c: idDe(c), f: G(f), k }, c, f, k, yo))) break; await Reloj.espera(250);
  }
  const meta = heroe(otro(yo));
  for (let vuelta = 0; vuelta < 2; vuelta++) for (const u of todas().filter(x => x.bando === yo && puede(x)).sort((a, b) => L(b.f) - L(a.f))) {
    if (!sigue()) return; if (!puede(u) || u.bando !== yo || (vuelta && !u.actuo)) continue; if (nivel === 'facil' && Math.random() < .3) continue;
    if (u.id === 'dm200' && !E(u).ciego && pegadas(u).reduce((s, x) => s + (x.bando === yo ? -1 : 1), 0) >= 2) { if (!await hace({ t: 'hab', f: G(u.f), c: u.c })) return; continue; }
    const o = blancos(u).sort((a, b) => (b.heroe && b.vida <= u.dano ? 99 : 0) - (a.heroe && a.vida <= u.dano ? 99 : 0) || (a.edificio ? 1 : 0) - (b.edificio ? 1 : 0) || (a.vida + (a.arm || 0) <= u.dano ? 0 : 1) - (b.vida + (b.arm || 0) <= u.dano ? 0 : 1) || (b.heroe ? 1 : 0) - (a.heroe ? 1 : 0) || a.vida - b.vida)[0];
    const s = [...caminos(u).values()].filter(v => v.length && !v.some(w => alli(w.f, w.c).some(z => z.tipo === 'fuego' || z.tipo === 'telarana' || (z.tipo === 'trampa' && z.bando === yo)))).map(v => [dist(v[v.length - 1], meta), v.length, v]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0], avanza = s && s[0] < dist(u, meta);
    if (o && !(o.edificio && avanza)) { if (!await hace({ t: 'atacar', f: G(u.f), c: u.c, a: G(o.f), b: o.heroe ? tocables(u, o)[0] : o.c })) return; if (!viva(o) && Math.random() < .35) { const x = Motor.uno(['rata', 'mio', 'baile']); Stickers.mostrar($('#rival'), x); P.red && P.red.sticker(x, 1); } }
    else if (avanza && !await hace({ t: 'mover', f: G(u.f), c: u.c, cam: s[2].map(w => ({ f: G(w.f), c: w.c })) })) return;
    await Reloj.espera(180);
  }
  // su héroe y sus reliquias: golpean si matan o si no les devuelven el golpe
  for (const c of PARTES) { const h = heroe(yo), x = sigue() && h && delante(h, c); if (x && (x.vida + (x.arm || 0) <= h.dano || !devuelve(x))) { if (!await hace({ t: 'atacar', f: G(h.f), c, a: G(x.f), b: c })) return; await Reloj.espera(180); } }
  while (sigue() && q.oro >= COSTO_ROBAR && q.mano.length < MANO && q.mazo.length + q.basura.length) if (!await hace({ t: 'robar' })) return;
  await hace({ t: 'pasar' });
}
