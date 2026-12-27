/* Relics Pixel Dungeon: la partida. Reglas en ../datos/reglas.json y en el LEEME. */
const $ = s => document.querySelector(s); const TURNO = 60, MAX_ORO = 10, MANO = 10, COSTO_ROBAR = 2, VIDA = 12;
const SUBITA = 18, ORO_2 = 2, CARTA_2 = 1;   // ronda en que empieza la muerte súbita; oro y cartas de más para quien va segundo
let mirable = null, CARTAS, POR = {}, ocupado = false, sel = null, mano, bioma = 'prison', turno = '', seg = TURNO, fin = true, partida = 0;
const nuevo = () => ({ yo: { oro: 0, max: 0, n: 0, mazo: [], basura: [], mano: [] }, rival: { oro: 0, max: 0, n: 0, mazo: [], basura: [], mano: [] } }); let B = nuevo();
/* La partida en curso. Cada jugada es una acción guardada en P.acciones, escrita desde el lado de quien la hace; con la misma semilla,
   los dos jugadores y los que miran repiten la misma partida. modo: bot, tutorial, red o ver (espectador) */
let P = { modo: 'bot', silla: 0, semilla: 1, nombres: ['Tú', 'Bot'], acciones: [], cola: [] }, azar = Math.random;
const bandoDe = s => s === P.silla ? 'yo' : 'rival', sillaDe = b => b === 'yo' ? P.silla : 1 - P.silla, otro = b => b === 'yo' ? 'rival' : 'yo', nombreDe = b => P.nombres[sillaDe(b)], heroeDe = b => heroeValido((P.heroes || ['huntress', 'mage'])[sillaDe(b)]), conMano = b => b === 'yo' && P.modo !== 'ver', solita = () => P.modo === 'bot' || P.modo === 'tutorial';
const dado = n => { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, baraja = (l, r) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const ritmo = () => P.aldia ? 90 : P.cola.length > 3 ? 2.6 : 1;
const donde = f => f.f + ',' + f.c, en = (f, c) => [...Sala.figuras].find(x => x.f === f && (x.c === c || (x.heroe && c >= 0 && c < 5)) && !x.muerta),
  // el héroe ocupa toda su fila: él en el centro y sus cuatro reliquias. Es un solo cuerpo con una sola vida
  cerca = (a, b) => a.heroe || b.heroe ? Math.abs(a.f - b.f) === 1 : Math.max(Math.abs(a.f - b.f), Math.abs(a.c - b.c)) === 1, dist = (a, b) => Math.abs(a.f - b.f) + (a.heroe || b.heroe ? 0 : Math.abs(a.c - b.c)), heroe = b => [...Sala.figuras].find(f => f.heroe && f.bando === b), libre = () => !ocupado && !fin && turno === 'yo' && P.modo !== 'ver' && !P.aldia;
const ayuda = t => { $('#ayuda span').textContent = t || ''; mirable = null; $('#b-ver').hidden = $('#b-hab').hidden = true; }, limpiar = () => { Sala.marcas.clear(); Sala.senalar(); sel = null; };
let borra = 0; const dice = t => { ayuda(t); clearTimeout(borra); borra = setTimeout(() => $('#ayuda span').textContent === t && ayuda(), 2600); };
addEventListener('pointerdown', () => { if (ocupado && !P.aldia && !fin) Reloj.velocidad = 2.6; });   // un toque acelera lo que se está contando
function tension() { if (Motor.pausa) return; const h = heroe('yo'); Sonido.musica(bioma + (h && h.vida <= VIDA / 3 ? '_tense' : '_1')); }
let enCurso = null; async function solo(fn) { if (ocupado) return; ocupado = true; const p = partida; limpiar(); ayuda(); estados(); Reloj.velocidad = ritmo(); try { await (enCurso = fn()); } finally { if (p === partida) { Reloj.velocidad = ritmo(); ocupado = false; Sala.senalar(); tension(); estados(); if (caida) final(); } } }

/* ---------- marcador: oro, cartas, tiempo y quién puede actuar ---------- */
function estados() {
  for (const b of ['yo', 'rival']) { const n = conMano(b) ? mano.cartas.length : B[b].mano.length, q = $('#' + b); const oro = q.querySelector('.oro'), tx = B[b].oro + '/' + B[b].max; if (oro.textContent !== tx) { oro.textContent = tx; if (b === 'yo') oro.parentNode.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); } q.querySelector('.cartas').textContent = n; q.classList.toggle('toca', turno === b && !fin); }
  Sala.figuras.forEach(f => f.activa = !fin && f.bando === turno && puede(f));
  mano.cartas.forEach(o => o.el.classList.toggle('caro', turno === 'yo' && o.carta.costo > B.yo.oro));
  const t = $('#b-turno'); t.disabled = !libre(); t.querySelector('b').textContent = turno === 'yo' && P.modo !== 'ver' ? 'Terminar turno' : P.modo === 'ver' && turno ? 'Turno de ' + nombreDe(turno) : 'Turno del rival';
  $('#t-mazo').classList.toggle('puede', libre() && B.yo.oro >= COSTO_ROBAR && mano.cartas.length < MANO); Sala.pilas[0].n = B.yo.mazo.length; Sala.pilas[2].n = B.rival.mazo.length;
}
// barra de vida de los héroes: sigue la vida real en cada momento; el trozo perdido se queda claro un instante
const vista = {}; Reloj.cuadro(() => { for (const b of ['yo', 'rival']) { const h = heroe(b), v = h ? Math.max(0, h.vida) : caida === b ? 0 : null; if (v === null || v === vista[b]) continue; const q = $('#' + b + ' .barra'), baja = vista[b] > v; vista[b] = v; q.style.setProperty('--v', v / VIDA); q.classList.toggle('poca', v <= VIDA / 3); q.querySelector('b').textContent = v + '/' + VIDA; q.setAttribute('aria-valuenow', v); if (baja && !matchMedia('(prefers-reduced-motion:reduce)').matches) q.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 180); } });
function reloj() { const e = $('#tiempo'); e.textContent = Math.max(0, seg); e.classList.toggle('apura', seg <= 10); $('#b-turno').style.setProperty('--k', Math.max(0, seg) / TURNO); }
setInterval(() => { if (fin || !turno || P.modo === 'tutorial' || (P.modo === 'bot' && (document.hidden || $('#ajustes').classList.contains('ve') || $('#confirma').classList.contains('ve')))) return; seg = Math.max(0, seg - 1); reloj(); if (turno === 'yo' && P.modo !== 'ver' && seg <= 10 && seg > 0) Sonido.suena('tic'); if (seg <= 0 && libre()) pasar(); }, 1000);
let quitaAviso = 0; function anuncia(t, b) { const e = $('#anuncio'); e.textContent = t; e.className = 've ' + b; clearTimeout(quitaAviso); quitaAviso = setTimeout(() => e.className = b, 1300); }

/* ---------- mazo, robar y basura ---------- */
const LADO_PILA = 3;   // el mazo va fuera del tablero, a la izquierda, y la basura a la derecha
function aBasura(b, c) { const p = B[b].basura; p.push(c); const i = b === 'yo' ? 1 : 3; Sala.pilas[i].n = p.length; Carta3D.plana(c).then(l => p[p.length - 1] === c && Sala.ponerCara(i, l)); }
async function sacar(b) {   // saca la de arriba; si el mazo se gastó, se baraja la basura y el héroe pierde 5
  const q = B[b]; if (!q.mazo.length) { if (!q.basura.length) return null; q.mazo = baraja(q.basura.splice(0), azar); Sala.pilas[b === 'yo' ? 1 : 3].n = 0; const h = heroe(b); await Sala.habilidad(h, 'Mazo gastado: -5 de vida'); if (await Sala.recibir(h, 5)) { await muere(h, null); return null; } }
  return q.mazo.pop();
}
async function aMano(c) { const p = Motor.aPantalla(-LADO_PILA, .4, 3); Sonido.suena('carta-robar'); await mano.meter(c, { x: p.x, y: p.y }); }
function robar() {
  if (!libre()) return; if (mano.cartas.length >= MANO) { Sonido.suena('error'); return dice('Tu mano está llena: máximo 10 cartas.'); } if (B.yo.oro < COSTO_ROBAR) { Sonido.suena('error'); return dice('Robar una carta cuesta 2 de oro.'); }
  haz('yo', { t: 'robar' });
}

/* ---------- jugar cartas ---------- */
// la carta se enseña en grande, vuela a su casilla y se convierte en figura o en efecto
async function jugar(c, f, k, bando, el, x0, y0, s0) {
  const caja = $('#jugada').getBoundingClientRect(), W = 192, H = 320; $('#jugada').append(el); el.style.zIndex = ''; el.classList.remove('tomada', 'en-mano'); const esc = Math.min(1, caja.height * .6 / H), w0 = parseFloat(getComputedStyle(el).width), base = W * esc / w0;
  const mia = conMano(bando), secreta = !mia && (c.tipo === 'trampa' || /^criatura-mimic/.test(c.id)), cx = caja.width / 2, cy = caja.height * .5, h0 = w0 * 80 / 48, pon = (x, y, s, r, g) => { el.style.transform = `translate(${x - w0 / 2}px,${y - h0 / 2}px) scale(${s}) rotate(${r}deg)`; el.style.setProperty('--vuelta', g + 'deg'); }, giro = bando === 'yo' ? 0 : 180; el.style.transformOrigin = '50% 50%';
  let viva = true; (function late() { if (viva) { el.animar(Reloj.t); setTimeout(late, 100); } })(); Sonido.suena('carta-mostrar'); const sinSitio = secreta && c.tipo === 'trampa', e = objeto(c); if (!sinSitio) Sala.marcas.set(f + ',' + k, e && /^enemig/.test(e.meta) ? 'atacar' : 'colocar');
  const b = en(f, k), h = heroe(bando), figura = c.tipo === 'criatura' || c.tipo === 'edificio', tapa = sinSitio ? OCULTA : secreta ? COFRE : c, a = figura && !secreta ? { id: c.id.replace(/^\w+?-/, ''), bando, nombre: c.nombre } : { carta: tapa, bando, nombre: tapa.nombre }, j = { tipo: figura ? 'invocar' : 'objeto', a, b: b && Registro.foto(b), de: figura || (c.tipo === 'trampa' && !sinSitio) ? { f, c: k } : { f: h.f, c: h.c }, a2: sinSitio ? { f: h.f, c: h.c } : { f, c: k } };
  Registro.contar(j); P.est[bando].cartas++; await Reloj.anim(380, z => pon(x0 + (cx - x0) * z, y0 + (cy - y0) * z, s0 + (base - s0) * z, 0, secreta ? 180 : giro * (1 - z)), Curva.sale); await Reloj.anim(mia ? 700 : 1300, z => el.inclinar(Math.sin(z * 5) * 5, Math.sin(z * 6.28) * 13));
  const p = sinSitio ? { x: cx, y: cy - 60 } : Motor.aPantalla(Sala.X(k), .3, Sala.Z(f)); await Reloj.anim(330, z => { pon(cx + (p.x - cx) * z, cy + (p.y - cy) * z, base * (1 - .75 * z), 8 * z, secreta ? 180 : 0); el.style.opacity = z > .8 ? (1 - z) * 5 : 1; }, Curva.entra); viva = false; el.remove(); Sala.marcas.clear();
  await resuelve(c, f, k, bando, j, b, h);
  await Reloj.espera(250); await Registro.guardar(j);
}
const casilla = p => { const r = $('#lienzo').getBoundingClientRect(), q = Motor.alSuelo(p.x - r.left, p.y - r.top); return [Math.round(q.z + 3), Math.round(q.x + 2)]; };
function alumbrar(c) {
  limpiar(); if (!c) return ayuda(); if (!libre()) { ayuda(c.nombre); return ofrece(c); } if (c.costo > B.yo.oro) { ayuda(`${c.nombre} cuesta ${c.costo} de oro y tienes ${B.yo.oro}.`); return ofrece(c); }
  let n = 0; const e = objeto(c); for (let f = 0; f < 7; f++) for (let k = 0; k < 5; k++) if (vale(c, f, k)) { Sala.marcas.set(f + ',' + k, e && (/^enemig/.test(e.meta) || e.forma) ? 'atacar' : 'colocar'); n++; }
  ayuda(!n ? 'Ahora no hay dónde usar ' + c.nombre + '.' : c.nombre + ': ' + (c.tipo === 'criatura' ? 'ponla en tu fila azul.' : e ? PIDE[e.meta] : c.tipo === 'trampa' ? 'elige dónde esconderla. Tú la verás; tu rival, no.' : 'elige una casilla libre.')); ofrece(c);
}
// al arrastrar se ilumina la casilla, o toda la zona que va a alcanzar
let bajo = []; function apunta(p) {
  bajo.forEach(([k, m]) => m ? Sala.marcas.set(k, m) : Sala.marcas.delete(k)); bajo = []; if (!p) return; const [f, c] = casilla(p), k = f + ',' + c; if (!Sala.marcas.has(k)) return; const o = mano.arrastra && mano.arrastra.o.carta, e = o && objeto(o), l = e && e.forma ? e.forma(f, c).filter(([a, b]) => dentro(a, b) || en(a, b)) : [[f, c]];
  l.forEach(q => { const w = q.join(); bajo.push([w, Sala.marcas.get(w)]); Sala.marcas.set(w, 'elegida'); });
}
function usar(o, f, k) {
  if (!libre() || !vale(o.carta, f, k)) return false; if (o.carta.costo > B.yo.oro) { Sonido.suena('error'); return false; }
  haz('yo', { t: 'jugar', c: o.carta.id, f, k }, o); return true;
}

/* ---------- basura: la pila a la derecha de tu héroe ---------- */
const enBasura = p => { const [f, c] = casilla(p), d = f === 6 && c === 5; $('#t-basura').classList.toggle('abre', d); return d; };
const tirar = async o => {
  $('#t-basura').classList.remove('abre'); if (!libre()) return; mano.elegida = null; alumbrar(null);
  if (Pregunta.cartas && !await Pregunta.abre({ titulo: '¿Borrar esta carta?', texto: `<b>${o.carta.nombre}</b> irá a la basura y no te devuelven nada. Volverá cuando se gaste tu mazo.`, si: 'Sí, borrarla', no: 'No, quedármela', carta: o.carta })) return;
  if (!libre() || !mano.cartas.includes(o)) return dice('Ya no es tu turno: la carta sigue en tu mano.'); haz('yo', { t: 'tirar', c: o.carta.id }, o);
};
async function aLaPila(b, c, el, x0, y0, s0) {
  const w = parseFloat(getComputedStyle(el).width) || 192, h = w * 80 / 48, p = Motor.aPantalla(LADO_PILA, .2, b === 'yo' ? 3 : -3), s1 = p.k * .6 / w; $('#jugada').append(el); el.classList.remove('tomada', 'en-mano', 'caro'); el.style.zIndex = ''; el.style.transformOrigin = '50% 50%';
  await Reloj.anim(320, k => { el.style.transform = `translate(${x0 + (p.x - x0) * k - w / 2}px,${y0 + (p.y - y0) * k - 40 * Math.sin(k * Math.PI) - h / 2}px) scale(${s0 + (s1 - s0) * k}) rotate(${Math.sin(k * 3.14) * 25}deg)`; }, Curva.suave);
  aBasura(b, c); Sonido.suena('carta-basura'); setTimeout(() => el.remove(), 90);
}

/* ---------- las acciones: lo único que cambia la partida ---------- */
async function haz(b, a, o, deFuera) {   // ojo: nada de Math.random aquí dentro
  if (!deFuera && !legal(b, a)) return console.warn('Jugada propia no válida', a);   // si no, quien está al otro lado la rechazaría y verían tableros distintos
  const n = P.acciones.length, x = { s: sillaDe(b), a }, q = B[b], F = f => b === 'yo' ? f : 6 - f, p = partida; P.acciones.push(x); azar = dado(P.semilla ^ Math.imul(n + 1, 0x9E3779B1)); if (!deFuera && P.red) P.red.accion(n, x); if (P.modo === 'tutorial') setTimeout(() => Tutorial.hizo(b, a.t));
  // la carta sale de la mano que se ve (la mía) o del marcador de quien juega
  const saca = async () => { const z = $('#jugada').getBoundingClientRect(); if (conMano(b)) { o = o || mano.cartas.find(m => m.carta.id === a.c); const e = o.el.getBoundingClientRect(); o.el.classList.remove('caro'); mano.sacar(o); return [o.el, e.left + e.width / 2 - z.left, e.top + e.height / 2 - z.top, o.s * mano.ancho / mano.nat]; } const i = q.mano.findIndex(c => c.id === a.c); q.mano.splice(i, 1); const r = $('#' + b).getBoundingClientRect(); return [await Carta3D.crear(POR[a.c], 192), r.left + r.width / 2 - z.left, r.top + r.height / 2 - z.top, .2]; };
  const corre = fn => solo(async () => { await fn(); if (!caida && p === partida) await ankhs(); });
  if (a.t === 'jugar') return corre(async () => { q.oro -= POR[a.c].costo; const d = await saca(); estados(); await jugar(POR[a.c], F(a.f), a.k, b, ...d); if (a.c === 'consumible-piedra-de-salto' && conMano(b)) salteador = en(F(a.f), a.k); }).then(() => { if (salteador && libre()) elige(salteador); salteador = null; });
  if (a.t === 'tirar') return corre(async () => { await aLaPila(b, POR[a.c], ...await saca()); });
  if (a.t === 'mover') { const u = en(F(a.f), a.c); return corre(async () => { u.cansada = true; await camina(u, a.cam.map(w => ({ f: F(w.f), c: w.c }))); }); }
  if (a.t === 'atacar') { const u = en(F(a.f), a.c), v = en(F(a.a), a.b); return corre(async () => { u.cansada = true; if (v.heroe) v.tocado = a.b; await ataca(u, v); }); }
  if (a.t === 'hab') { const u = en(F(a.f), a.c); return corre(async () => { u.cansada = true; await gasDM(u); }); }
  if (a.t === 'robar') return corre(async () => { q.oro -= COSTO_ROBAR; const c = await sacar(b); if (c) { if (!conMano(b)) { Sonido.suena('carta-robar', .6); await Reloj.espera(200); } await darCarta(b, c); } });
  if (a.t === 'pasar') return solo(async () => { const sigue = () => !caida && p === partida; await finDeTurno(b); if (!sigue()) return; await inicioDeTurno(otro(b)); if (sigue() && otro(b) === bandoDe(P.primero)) await subita(); if (sigue()) empiezaTurno(otro(b)); });
}
let salteador = null;
// ¿puede hacerse esa acción? Lo que llega de la red se revisa con las mismas reglas
function legal(b, a) {
  if (b !== turno || !a) return false; const q = B[b], F = f => b === 'yo' ? f : 6 - f, en_ = id => conMano(b) ? mano.cartas.some(m => m.carta.id === id) : q.mano.some(c => c.id === id), c = Object.hasOwn(POR, a.c) && POR[a.c], u = a.f != null && en(F(a.f), a.t === 'jugar' ? a.k : a.c), mio = u && u.bando === b && puede(u);
  if (a.t === 'pasar') return true; if (a.t === 'robar') return q.oro >= COSTO_ROBAR && (conMano(b) ? mano.cartas.length : q.mano.length) < MANO; if (a.t === 'tirar') return !!c && en_(a.c);
  if (a.t === 'jugar') return !!c && en_(a.c) && c.costo <= q.oro && a.k >= 0 && a.k < 5 && vale(c, F(a.f), a.k, b);
  if (a.t === 'mover') return !!mio && Array.isArray(a.cam) && caminoVale(u, a.cam.map(w => ({ f: F(w.f), c: w.c })));
  if (a.t === 'hab') return !!mio && u.id === 'dm200' && !E(u).ciego;
  if (a.t === 'atacar') { const v = en(F(a.a), a.b); return !!mio && !!v && blancos(u).includes(v) && (!v.heroe || tocables(u, v).includes(a.b)); } return false;
}

/* ---------- carta completa: en la mano o en el tablero ---------- */
const NOMBRE = { criatura: 'Criatura', edificio: 'Edificio', consumible: 'Consumible', trampa: 'Trampa', comun: 'Común', rara: 'Rara', epica: 'Épica', legendaria: 'Legendaria', 'poco-comun': 'Poco común' };
function ofrece(c, u) { mirable = [c, u]; $('#b-ver').hidden = false; }
const GLOSA = [[/en cruz/, 'En cruz', 'la casilla y las 4 de sus lados, también a los tuyos'], [/3×3/, '3×3', 'la casilla y las 8 de alrededor, también a los tuyos'], ...[['sangrado', /sangrado/i], ['veneno', /veneno/i], ['corrosion', /corrosi/i], ['lisiado', /lisia/i], ['paralisis', /paraliz/i], ['raices', /enraíza/i], ['ciego', /ciega |ceguera/i], ['levita', /vuela|flota/i]].map(([k, r]) => [r, ESTADO[k].n, ESTADO[k].d])];
let latido = 0; function cerrarVer() { clearInterval(latido); $('#ver').classList.remove('ve'); $('#ver').replaceChildren(); }
async function verCarta(c, u) {
  cerrarVer(); const caja = $('#ver'), m = $('main').getBoundingClientRect(), v = m.width <= 600, alto = v ? m.height * .52 : m.height - 36, el = await Carta3D.crear(c, Math.round(Math.min(alto * .6, v ? m.width * .7 : m.width * .4, 330))), p = document.createElement('div'); p.className = 'panel';
  const dato = (i, n, base, ya) => `<div><i class="que ${i}"></i><dt>${n}</dt><dd class="${ya == null || ya === base ? '' : ya < base ? 'baja' : 'sube'}">${ya == null || ya === base ? base : ya + ' de ' + base}</dd></div>`, vivo = c.tipo === 'criatura' || c.tipo === 'edificio', pelea = c.tipo === 'criatura', e = u ? E(u) : {}, est = Object.keys(e).filter(k => ESTADO[k] && e[k]), glosa = GLOSA.filter(([r]) => r.test(c.texto || '')).map(g => `<b>${g[1]}</b>: ${g[2]}.`); if ((objeto(c) || {}).lanza) glosa.unshift('<b>Lanzable</b>: no afecta al héroe rival.');
  p.innerHTML = `<h2>${c.nombre}</h2><p class="sub">${NOMBRE[c.tipo] || c.tipo}, ${(NOMBRE[c.rareza] || c.rareza).toLowerCase()}${u ? (u.bando === 'yo' ? '. Es tuya' : '. Es del rival') : ''}</p><dl>${dato('i-oro', 'Costo', c.costo)}${vivo ? dato('i-vida', 'Vida', (u && u.tope) || c.vida, u && u.vida) : ''}${vivo ? (pelea ? dato('i-dano', 'Daño', (u && u.danoBase) || c.dano, u && u.dano) : '') + dato('i-arm', 'Armadura', c.armadura || 0, u && u.arm) : ''}${pelea ? dato('i-vel', 'Velocidad', c.velocidad || 0) + dato('i-alc', 'Alcance', c.alcance || 0, u && alcanceDe(u)) : ''}</dl><h3>${vivo ? 'Habilidad' : 'Efecto'}</h3><p class="texto">${c.texto || 'No tiene habilidad.'}</p>${glosa.length ? `<p class="glosa">${glosa.join('<br>')}</p>` : ''}${est.length ? `<h3>Ahora mismo</h3><p class="glosa">${est.map(k => `<b>${ESTADO[k].n}${/^(sangrado|veneno)$/.test(k) ? ' ' + e[k] : ''}</b>: ${ESTADO[k].d}.`).join('<br>')}</p>` : ''}<button>Cerrar</button>`;
  caja.replaceChildren(el, p); caja.classList.add('ve'); Sonido.suena('carta-tomar'); latido = setInterval(() => el.animar(Reloj.t), 100); caja.tabIndex = -1; caja.focus({ preventScroll: true });
}
$('#ver').onclick = e => { if (!e.target.closest('.c3,.panel') || e.target.closest('button')) cerrarVer(); }; addEventListener('keydown', e => e.key === 'Escape' && cerrarVer());
$('#b-ver').onclick = () => mirable && verCarta(...mirable);
const mirar = u => u.tapada ? dice('Un cofre cerrado. ¿Tendrá algo dentro?') : verCarta(cartaU(u), u);
const mira = e => { const [f, c] = casilla({ x: e.clientX, y: e.clientY }), u = en(f, c); if (u && !u.heroe) { sinClic = Date.now() + 700; mirar(u); } };
let sinClic = 0, largo = 0, ini = null; $('#lienzo').oncontextmenu = e => { e.preventDefault(); clearTimeout(largo); if (Date.now() > sinClic) mira(e); };
$('#lienzo').onpointerdown = e => { if (e.button) return; ini = e; clearTimeout(largo); largo = setTimeout(() => mira(e), 430); }; $('#lienzo').onpointermove = e => ini && Math.hypot(e.clientX - ini.clientX, e.clientY - ini.clientY) > 8 && clearTimeout(largo); addEventListener('pointerup', () => { clearTimeout(largo); if (sinClic > Date.now()) sinClic = Date.now() + 350; });

/* ---------- tocar el tablero ---------- */
$('#lienzo').onclick = ev => {
  if (Date.now() < sinClic) return; const [f, c] = casilla({ x: ev.clientX, y: ev.clientY }), u = en(f, c), m = Sala.marcas.get(f + ',' + c);
  if (mano.elegida) { const o = mano.elegida; if (f === 6 && c === 5) return tirar(o); if (usar(o, f, c)) return; mano.elegida = null; alumbrar(null); return; }
  if (f === 6 && c === -1) return robar(); if ((f === 6 || f === 0) && c === 5) { const q = B[f ? 'yo' : 'rival'].basura; return q.length ? verCarta(q[q.length - 1]) : f && dice('Arrastra aquí la carta que quieras eliminar.'); }
  if (ocupado) return;
  if (sel && m === 'mover') { const a = sel; return haz('yo', { t: 'mover', f: a.f, c: a.c, cam: a.pasos.get(f + ',' + c) }); } if (sel && m === 'atacar') { const a = sel; return haz('yo', { t: 'atacar', f: a.f, c: a.c, a: f, b: c }); }
  limpiar(); ayuda(); const tr = !u && P.modo !== 'ver' && alli(f, c, 'trampa').find(s => s.visto.yo); if (tr) return verCarta(POR[tr.carta]); if (u && u.heroe && c !== 2) return dice(`Es una reliquia ${u.bando === 'yo' ? 'de tu héroe' : 'del héroe rival'}: si la golpean, el daño lo recibe él.`); if (!u || u.heroe) return; if (u.bando !== 'yo' || u.edificio || P.modo === 'ver') return mirar(u); Sonido.suena('boton'); elige(u);
};
// elegir una criatura mía: a dónde va y a quién alcanza
function elige(u) {
  limpiar(); ayuda(); const k = cartaU(u), e = E(u);
  if (turno !== 'yo' || !puede(u)) { ayuda(k.nombre + (turno !== 'yo' ? '' : e.paralisis ? ': paralizada, este turno no hace nada.' : e.sueno ? ': duerme hasta que la golpeen.' : ': ya actuó o acaba de llegar.')); return ofrece(k, u); }
  sel = u; Sala.marcas.set(donde(u), 'elegida'); sel.pasos = caminos(u); sel.pasos.forEach((v, w) => v.length && Sala.marcas.set(w, 'mover')); blancos(u).forEach(x => x.heroe ? tocables(u, x).forEach(k => Sala.marcas.set(x.f + ',' + k, 'atacar')) : Sala.marcas.set(donde(x), 'atacar')); ayuda(k.nombre + (u.salto ? ': elige a dónde salta.' : u.recarga ? ': recarga, este turno no ataca.' : e.ciego ? ': está ciega, no puede atacar.' : ': dorado mueve, rojo ataca.')); ofrece(k, u); $('#b-hab').hidden = !(u.id === 'dm200' && !e.ciego);
}
$('#b-hab').onclick = () => { if (libre() && sel && sel.id === 'dm200') haz('yo', { t: 'hab', f: sel.f, c: sel.c }); };

/* ---------- turnos ---------- */
// Muerte súbita: desde la ronda SUBITA, al empezar cada ronda los DOS héroes pierden 1 de vida, luego 2, luego 3… (la armadura no protege).
// Si los dos caerían, queda en pie el que tenía más vida; con la misma, el que tenga más costo en criaturas sobre el tablero; si también empatan, el que fue segundo.
async function subita() {
  const b1 = bandoDe(P.primero), n = B[b1].n + 2 - SUBITA, hs = [heroe(b1), heroe(otro(b1))]; if (n < 1 || P.modo === 'tutorial' || !hs[0] || !hs[1]) return;
  const fuerza = h => todas().filter(u => u.bando === h.bando && esCriatura(u)).reduce((s, u) => s + (cartaU(u).costo || 0), 0), d = hs[0].vida - hs[1].vida || fuerza(hs[0]) - fuerza(hs[1]), cae = d <= 0 ? hs[0] : hs[1], queda = hs.find(h => h !== cae), muerto = cae.vida <= n; anuncia('Muerte súbita: -' + n + ' de vida', 'rival'); Sonido.suena('poca-vida'); await Reloj.espera(700);
  await Promise.all([Sala.recibir(cae, n, 0, 99), Sala.recibir(queda, muerto ? Math.min(n, queda.vida - 1) : n, 0, 99)]); if (muerto) await muere(cae, null);
}
function empiezaTurno(b) { turno = b; const q = B[b]; q.n++; if (q.n === 1 && b !== bandoDe(P.primero) && P.modo !== 'tutorial') q.bono = (q.bono || 0) + ORO_2; q.max = Math.min(MAX_ORO, 1 + q.n) + (P.ventaja && sillaDe(b) === 1 ? P.ventaja : 0); q.oro = Math.max(0, q.max + (q.bono || 0)); q.bono = 0; seg = TURNO; Sala.figuras.forEach(f => { if (f.bando === b) f.cansada = false; }); reloj(); anuncia(P.modo === 'ver' ? 'Turno de ' + nombreDe(b) : b === 'yo' ? 'Tu turno' : 'Turno del rival', b); if (b === 'yo' && P.modo === 'red' && !P.aldia) Pestana.llama('¡Te toca!'); Sonido.suena(b === 'yo' ? 'oro' : 'turno'); estados(); if (P.modo !== 'tutorial') { if (q.n === 1 && b !== bandoDe(P.primero) && conMano(b)) dice(`Vas segundo: empiezas con ${ORO_2} de oro y ${CARTA_2} carta de más.`); if (q.n === SUBITA - 1) dice('En la próxima ronda empieza la muerte súbita: los dos héroes perderán vida.'); } if (P.red && P.red.resumen) P.red.resumen({ turno: q.n, vida: [0, 1].map(s => heroe(bandoDe(s)).vida) }); if (solita() && b === 'rival') maquina(partida); }
function pasar() { if (!libre()) return; mano.elegida = null; return haz('yo', { t: 'pasar' }); }
$('#b-turno').onclick = pasar;
// jugadas que llegan de la red: en orden, una detrás de otra
async function consume(q = P) {
  if (q.come) return; q.come = true;
  while (q === P && q.cola.length && !fin) { if (ocupado) { await new Promise(r => setTimeout(r, 30)); continue; } const x = q.cola.shift(), b = bandoDe(x.s); if (legal(b, x.a)) await haz(b, x.a, null, true); else { console.warn('Jugada no válida', x); q.acciones.push(x); } }
  q.come = false; if (q === P && q.aldia && !q.cola.length) { q.aldia = Reloj.rapido = false; Reloj.velocidad = 1; Sonido.calla = false; $('#aldia').hidden = true; estados(); }
}
const Juego = {
  empezar: op => empezar(op), registro: () => P.acciones.concat(P.cola), cuantas: () => P.acciones.length + P.cola.length, acabo: () => fin,
  recibe(n, x) { const k = this.cuantas(); if (n < k) return; if (n > k) return P.red && P.red.pedir(); P.cola.push(x); consume(); },
  sticker: (s, id) => Object.hasOwn(Stickers.L, id) && Stickers.mostrar($('#' + bandoDe(s)), id), conexion: t => { $('#conexion').textContent = t; $('#conexion').hidden = !t; }, ojos: n => { $('#ojos').hidden = !n; $('#ojos').textContent = n === 1 ? '1 mirando' : n + ' mirando'; },
  corta(t) { if (fin) return; P.cola.length = 0; fin = true; estados(); limpiar(); Juego.conexion(''); Epico.final({ gana: true, titulo: 'Partida cortada', heroe: heroeDe('yo'), datos: [], texto: t }); },
  revancha(t, espera, llama) { const b = $('#b-rev'); b.hidden = !t; b.textContent = t; b.disabled = !!espera; b.classList.toggle('llama-r', !!llama); },
  rinde(s, red) { if (fin) return; P.cola.length = 0; P.rendido = red ? 'red' : true; caida = bandoDe(s); if (!ocupado) final(); }
};
async function empezar(op) {
  const p = ++partida; caida = null; fin = false; ocupado = true; turno = ''; B = nuevo(); seg = TURNO; const viejas = op.acciones || [];
  P = { ...op, op, acciones: [], cola: [...viejas], aldia: viejas.length > 0, silla: op.silla || 0, primero: op.primero || 0, uid: 0, est: { yo: { bajas: 0, dano: 0, cartas: 0 }, rival: { bajas: 0, dano: 0, cartas: 0 } } }; if (P.semilla == null) P.semilla = Math.floor(Math.random() * 2 ** 32); azar = dado(P.semilla);
  Menu.fuera(); document.body.dataset.modo = P.modo; $('#aldia').hidden = !(Reloj.rapido = P.aldia); Sonido.calla = P.aldia; Juego.conexion(''); Juego.revancha(''); Juego.ojos(0); for (const b of ['yo', 'rival']) { $('#' + b + ' span').textContent = nombreDe(b); $('#' + b + ' .foto').style.setProperty('--h', heroeN(heroeDe(b))); } reloj(); Social.enPartida(P.modo === 'red' ? nombreDe('rival') : '');
  Epico.quita(); Pregunta.cierra(); Reloj.velocidad = 90; if (enCurso) await enCurso.catch(() => {}); if (p !== partida) return; caida = P.rendido ? caida : null; B = nuevo();   // deja acabar lo que quedara a medias de la partida anterior
  $('#final').classList.remove('ve'); Reloj.velocidad = ritmo(); Sala.figuras.clear(); limpiaSuelo(); salteador = null; limpiar(); ayuda(); Registro.limpiar(); mano.cartas.splice(0).forEach(o => o.el.remove()); mano.encima = -1; mano.elegida = null; $('#jugada').replaceChildren();
  for (const b of ['yo', 'rival']) { const s = sillaDe(b), l = P.mazos[s].map(i => POR[i]); if (P.modo !== 'tutorial') { baraja(l, dado(P.semilla + s + 1)); const i = l.findIndex(c => c.tipo === 'criatura' && c.costo <= 2); if (i >= 0) l.push(l.splice(i, 1)[0]); } B[b].mazo = l; } [1, 3].forEach(i => { Sala.pilas[i].n = 0; Sala.ponerCara(i); });
  await Sala.crearFigura({ heroe: heroeDe('yo'), f: 6, c: 2, bando: 'yo', vida: VIDA, dano: 1, arm: 0, mas: { uid: P.silla - 2 } }); await Sala.crearFigura({ heroe: heroeDe('rival'), f: 0, c: 2, bando: 'rival', vida: VIDA, dano: 1, arm: 0, mas: { uid: -1 - P.silla } }); if (p !== partida) return; tension(); estados(); if (!P.aldia) await Epico.inicio({ yo: P.modo === 'ver' ? nombreDe('yo') : P.nombreMio || 'Tú', rival: nombreDe('rival'), primero: bandoDe(P.primero), ver: P.modo === 'ver' }); if (p !== partida) return;
  for (let i = 0; i < 5; i++) { B.rival.mano.push(B.rival.mazo.pop()); const c = B.yo.mazo.pop(); if (conMano('yo')) await aMano(c); else B.yo.mano.push(c); if (p !== partida) return; estados(); await Reloj.espera(130); if (p !== partida) return; }
  if (P.modo !== 'tutorial') for (let i = 0; i < CARTA_2; i++) { const b = otro(bandoDe(P.primero)), c = B[b].mazo.pop(); if (conMano(b)) await aMano(c); else B[b].mano.push(c); if (p !== partida) return; }
  ocupado = false; if (caida) return final(); empiezaTurno(bandoDe(P.primero)); if (P.modo === 'tutorial') Tutorial.empezar(); consume(); if (P.aldia && !P.cola.length) consume();
}
function final() {
  if (fin) return; fin = true; Reloj.rapido = false; Pregunta.cierra(); const g = caida === 'rival', ver = P.modo === 'ver'; Sonido.calla = false; $('#aldia').hidden = true; Juego.conexion(''); Tutorial.fin(); estados(); limpiar(); if (solita()) Stickers.mostrar($('#rival'), g ? 'caigo' : 'risa');
  if (P.red) P.red.acaba(); if (P.modo === 'red') Identidad.anota(g ? 'victoria' : 'derrota'); if (P.modo === 'bot' && P.duelo) Nube.resultado(P.duelo.id, !g);
  const quien = ver ? otro(caida) : 'yo', e = P.est[quien];
  Epico.final({ gana: g || ver, titulo: ver ? 'Ganó ' + nombreDe(otro(caida)) : '', heroe: heroeDe(ver ? (g ? 'yo' : 'rival') : 'yo'), datos: [['Turnos', Math.max(1, B[quien].n)], ['Criaturas vencidas', e.bajas], ['Daño al héroe', e.dano], ['Cartas jugadas', e.cartas]], otra: P.modo === 'bot',
    texto: P.rendido === 'red' ? (g || ver ? nombreDe(caida) + ' se desconectó y la partida terminó.' : 'Te desconectaste: cuenta como derrota.') : P.rendido ? (g || ver ? nombreDe(caida) + ' dejó la partida.' : 'Dejaste la partida: cuenta como derrota.') : ver ? `El héroe de ${nombreDe(caida)} cayó.` : g ? 'El héroe rival cayó en tu turno ' + B.yo.n + '.' : 'Tu héroe cayó en el turno ' + B.rival.n + '.' });
}
function salir() { partida++; Reloj.rapido = false; fin = true; ocupado = false; Reloj.velocidad = 1; Sonido.calla = false; Tutorial.fin(); Epico.quita(); Pregunta.cierra(); $('#ajustes').classList.remove('ve'); cerrarVer(); Social.enPartida(''); const r = P.red; P.red = null; if (r) r.cierra(); else Mesa.estado({ estado: 'menu' }); Menu.abre(); }
$('#b-salir').onclick = salir; $('#b-otra').onclick = () => Menu.bot(P.nivel, P.duelo); $('#b-rev').onclick = () => P.red && P.red.revancha && P.red.revancha();
// salir en plena partida: se pregunta siempre, y es una derrota
$('#b-menu').onclick = async () => {
  if (fin || P.modo === 'ver') return salir(); const p = partida, tuto = P.modo === 'tutorial';
  if (!await Pregunta.abre({ titulo: tuto ? '¿Salir del tutorial?' : '¿Salir de la partida?', texto: tuto ? 'Puedes volver a empezarlo cuando quieras.' : 'La partida sigue en juego. Si sales ahora, <b>se te contará como derrota</b>.', si: tuto ? 'Sí, salir' : 'Salir y perder', no: 'Seguir jugando' }) || p !== partida || fin) return;
  $('#ajustes').classList.remove('ve'); if (tuto) return salir(); if (P.red) P.red.rendir(); Reloj.velocidad = 3; Juego.rinde(P.silla);
};
addEventListener('beforeunload', e => { if (!fin && (P.modo === 'red' || P.modo === 'bot') && !document.body.classList.contains('en-menu')) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- stickers ---------- */
let enfria = 0; const cierraCaja = () => { $('#caja').classList.remove('ve'); $('#caja .lista').querySelectorAll('canvas').forEach(c => c.parar()); $('#caja .lista').replaceChildren(); };
$('#b-sticker').onclick = async () => { if ($('#caja').classList.contains('ve')) return cierraCaja(); $('#caja').classList.add('ve'); const l = $('#caja .lista'); for (const id in Stickers.L) { const b = document.createElement('button'); b.setAttribute('aria-label', Stickers.L[id][8]); b.append(await Stickers.dibujo(id, 58)); b.onclick = () => { cierraCaja(); if (Date.now() < enfria) return; enfria = Date.now() + 2500; Stickers.mostrar($('#yo'), id); P.red && P.red.sticker(id); if (Math.random() < .6) solita() && setTimeout(() => !fin && Stickers.mostrar($('#rival'), Motor.uno({ risa: ['enojo', 'llora'], llora: ['risa', 'baile'], enojo: ['risa', 'susto'], caigo: ['rey', 'risa'] }[id] || Object.keys(Stickers.L))), 1300 + Math.random() * 1200); }; l.append(b); } };
$('#b-mudo').onclick = e => { Stickers.mudo = !Stickers.mudo; e.target.textContent = Stickers.mudo ? 'Rival silenciado (chat y stickers)' : 'Silenciar al rival'; e.target.setAttribute('aria-pressed', Stickers.mudo); };
addEventListener('pointerdown', e => $('#caja').classList.contains('ve') && !e.target.closest('#caja,#b-sticker') && cierraCaja());

/* ---------- ajustes ---------- */
document.addEventListener('click', e => e.target.closest('button') && !e.target.closest('.ficha,#ver,#caja') && Sonido.suena('boton'));
function abreAjustes() { const j = !Motor.pausa; $('#b-menu').hidden = !j; $('#b-menu').textContent = P.modo === 'ver' ? 'Dejar de mirar' : 'Salir de la partida'; ponPregunta(); $('#b-vuelve').textContent = j ? 'Volver al juego' : 'Listo'; $('#ajustes').classList.add('ve'); }
$('#b-ajustes').onclick = abreAjustes; $('#ajustes').onclick = e => (e.target === $('#ajustes') || e.target.closest('.cierra')) && $('#ajustes').classList.remove('ve');
$('#bioma').onchange = async e => { document.body.dataset.bioma = e.target.value; await Sala.ambientar(bioma = e.target.value); tension(); }; $('#calidad').onchange = e => Motor.calidad = e.target.value;
const ponPregunta = () => { $('#s-borra').textContent = Pregunta.cartas ? 'Sí' : 'No'; $('#s-borra').setAttribute('aria-label', 'Preguntar antes de borrar una carta: ' + $('#s-borra').textContent); $('#s-comparte').textContent = Nube.comparte ? 'Sí' : 'No'; }; $('#s-comparte').onclick = () => { Nube.ponComparte(!Nube.comparte); ponPregunta(); }; $('#s-borra').onclick = () => { Pregunta.cartas = !Pregunta.cartas; ponPregunta(); };
const ponVol = () => { $('#v-mu').value = Sonido.volMusica; $('#v-fx').value = Sonido.efectos; for (const [i, n, s] of [['#s-mu', 'Música', Sonido.silMusica], ['#s-fx', 'Efectos', Sonido.silEfectos]]) { $(i).textContent = s ? 'No' : 'Sí'; $(i).setAttribute('aria-label', n + ': ' + $(i).textContent); } };
$('#v-mu').oninput = e => Sonido.volMusica = +e.target.value; $('#v-fx').oninput = e => Sonido.efectos = +e.target.value; $('#v-fx').onchange = () => Sonido.suena('impacto'); $('#s-mu').onclick = () => { Sonido.silMusica = !Sonido.silMusica; ponVol(); }; $('#s-fx').onclick = () => { Sonido.silEfectos = !Sonido.silEfectos; ponVol(); };
function zona() {
  const m = $('main').getBoundingClientRect(), v = m.width <= 600, bajito = m.height < 450; mano.ancho = v ? 72 : bajito ? 68 : Math.round(Math.max(84, Math.min(130, m.height * .163))); mano.alto = mano.ancho * 80 / 48; mano.op.asoma = mano.alto + 9; Sala.sinLados = v; mano.op.grande = Math.min(v || bajito ? 2.2 : 1.75, (m.height - 20) / mano.alto, v ? 2.1 : 9); Sala.escalaNum = v ? .95 : bajito ? .92 : .86; mano.op.max = v ? 999 : m.width - (bajito ? 310 : 500);
  const lados = m.width <= 900 ? [150, 130] : [196, 180], y0 = v ? 70 : 4; Motor.encuadre(v ? { x0: -3.45, x1: 3.45, z0: -4, z1: 3.62, y1: 1.05, y0: -.1 } : { x0: -4.05, x1: 4.05, z0: -4, z1: 3.62, y1: 1.05, y0: -.1 }, v ? { x: 4, y: y0, w: m.width - 8, h: m.height - y0 - mano.alto - 98 } : { x: lados[0], y: y0, w: m.width - lados[0] - lados[1], h: m.height - y0 - mano.alto - 14 });
  requestAnimationFrame(() => requestAnimationFrame(() => { for (const [i, x] of [['#t-mazo', -LADO_PILA], ['#t-basura', LADO_PILA]]) { const p = Motor.aPantalla(x + .02, .2, 3.36); $(i).style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`; } }));
}
(async () => {
  CARTAS = (await (await fetch((EN_WEB ? '' : '../') + 'datos/cartas.json?v=8')).json()).cartas; CARTAS.forEach(c => { c.texto = (c.texto || '').replace(/(\d+) XP/g, '$1 de oro').replace(/\bXP\b/g, 'oro'); POR[c.id] = c; }); POR[OVEJA.id] = OVEJA; Carta3D.ruta('assets/'); Sonido.ruta('assets/'); await document.fonts.load('16px PixCarta'); Sala.sonido = Sonido.evento;
  Registro.iniciar($('#tira'), null, POR, 'assets/'); mano = new Mano($('#mano'), { asoma: 100, grande: 1.75, elegir: alumbrar, ver: c => verCarta(c), apunta, enBasura, tirar, soltar: (o, p) => usar(o, ...casilla(p)) });
  await Sala.iniciar($('#lienzo'), $('#capa'), { ruta: 'assets/', dorso: await Carta3D.dorso() }); Sala.pilas.forEach(p => p.n = 0); zona(); addEventListener('resize', zona); ponVol(); reloj(); Stickers.dibujo('risa', 40).then(c => { $('#b-sticker').append(c); setTimeout(c.parar, 200); });
  Pregunta.iniciar(); Mazos.iniciar(); Menu.listo();
})().catch(e => { document.body.prepend(Object.assign(document.createElement('pre'), { textContent: 'Error: ' + e.stack })); });
Menu.iniciar();
