/* Relics Pixel Dungeon: la partida. Reglas en ../datos/reglas.json y en el LEEME. */
const $ = s => document.querySelector(s); const TURNO = REGLA.turno, MAX_ORO = REGLA.oroMax, MANO = REGLA.mano, COSTO_ROBAR = REGLA.robar, VIDA = REGLA.vida;   // los números viven en app/numeros.js
const SUBITA = REGLA.subita, ORO_2 = REGLA.oro2, CARTA_2 = REGLA.carta2;   // ronda en que empieza la muerte súbita; oro y cartas de más para quien va segundo
// vibración en celular: aviso de turno y de pulsación larga
const Vibra = { puede: !!navigator.vibrate && matchMedia('(pointer:coarse)').matches, get si() { return this.puede && localStorage.getItem('relics.vibra') !== 'no'; }, set si(v) { localStorage.setItem('relics.vibra', v ? 'si' : 'no'); }, turno() { if (this.si && !document.hidden) navigator.vibrate([70, 50, 110]); } };
let CARTAS, POR = {}, ocupado = false, sel = null, mano, turno = '', seg = TURNO, fin = true, partida = 0;
const nuevo = () => ({ yo: { oro: 0, max: 0, n: 0, mazo: [], basura: [], mano: [] }, rival: { oro: 0, max: 0, n: 0, mazo: [], basura: [], mano: [] } }); let B = nuevo();
/* La partida en curso. Cada jugada es una acción guardada en P.acciones, escrita desde el lado de quien la hace; con la misma semilla,
   los dos jugadores y los que miran repiten la misma partida. modo: bot, tutorial, red o ver (espectador) */
const adornoDe = b => (P.adornos && P.adornos[sillaDe(b)]) || (conMano(b) ? Premios.usa() : {}), bordeDe = b => Premios.vale(adornoDe(b).b);
let P = { modo: 'bot', silla: 0, semilla: 1, nombres: ['Tú', 'Bot'], acciones: [], cola: [] }, azar = Math.random;
const bandoDe = s => s === P.silla ? 'yo' : 'rival', sillaDe = b => b === 'yo' ? P.silla : 1 - P.silla, otro = b => b === 'yo' ? 'rival' : 'yo', nombreDe = b => String(P.nombres[sillaDe(b)]).replace(/[<>&]/g, ''), heroeDe = b => jefeDe(b) ? P.jefe : heroeValido((P.heroes || ['huntress', 'mage'])[sillaDe(b)]), lado = () => P.lado || 'yo', conMano = b => b === lado() && P.modo !== 'ver', espejoF = f => lado() === 'yo' ? f : 6 - f, solita = () => P.modo === 'bot' || P.modo === 'tutorial';
const dado = n => { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, baraja = (l, r) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const ritmo = () => P.aldia ? 90 : P.repe ? P.repe.vel : P.cola.length > 3 ? 2.6 : 1;
const donde = f => f.f + ',' + f.c, en = (f, c) => [...Sala.figuras].find(x => x.f === f && (x.c === c || (x.heroe && c >= 0 && c < 5)) && !x.muerta),
  // el héroe ocupa toda su fila: él en el centro y sus cuatro reliquias. Es un solo cuerpo con una sola vida
  cerca = (a, b) => a.heroe || b.heroe ? Math.abs(a.f - b.f) === 1 : Math.max(Math.abs(a.f - b.f), Math.abs(a.c - b.c)) === 1, dist = (a, b) => Math.abs(a.f - b.f) + (a.heroe || b.heroe ? 0 : Math.abs(a.c - b.c)), heroe = b => [...Sala.figuras].find(f => f.heroe && f.bando === b), libre = () => !ocupado && !fin && turno === lado() && P.modo !== 'ver' && !P.aldia && !P.auto;
const Ayuda = { get si() { return localStorage.getItem('relics.ayuda') !== 'no'; }, set si(v) { localStorage.setItem('relics.ayuda', v ? 'si' : 'no'); if (!v) $('#ayuda span').textContent = ''; } };   // los textos de ayuda durante la partida se pueden quitar en Ajustes
const ayuda = t => { $('#ayuda span').textContent = Ayuda.si && t || ''; $('#b-hab').hidden = true; }, limpiar = () => { $('main').classList.remove('con-carta'); Sala.marcas.clear(); Sala.senalar(); sel = null; };
let borra = 0; const dice = (t, ms = 2600) => { ayuda(t); clearTimeout(borra); borra = setTimeout(() => $('#ayuda span').textContent === t && ayuda(), ms); }, niega = t => { Sonido.suena('error'); dice(t, 4500); };   // niega: por qué no se puede
addEventListener('pointerdown', () => { if (ocupado && !P.aldia && !P.repe && !fin) Reloj.velocidad = robando ? 14 : 2.6; });   // un toque acelera lo que se está contando; robar una carta se salta entero
// la sala: la que eligió el jugador, o la del jefe
// cada mitad del tablero lleva el bioma que eligió su jugador (Estilo). El jefe trae el suyo
const salaJefe = b => (P.jefe && jefeDe(b) || {}).sala, salaDe = b => salaJefe(b) || Estilo.de(!P.adornos && b === 'yo' && conMano(b) ? Estilo.mio() : adornoDe(b).z, P.semilla, sillaDe(b));
async function ponSala() { document.body.dataset.bioma = salaDe('yo'); await Sala.ambientar(salaDe('yo'), salaDe('rival')); }
// música tensa: la del bioma de quien tenga menos vida. Si empatan, sigue la que sonaba
let apura = ''; function tension() { if (Motor.pausa) return; if (P.jefe) return Sonido.musica(salaDe('rival') + '_tense');
  const l = [heroe('yo'), heroe('rival')].filter(h => h && h.vida <= VIDA / 3).sort((a, b) => a.vida - b.vida); if (!l.length) { apura = ''; return Sonido.musica(...new Set([salaDe('yo'), salaDe('rival')])); }
  if (l.length < 2 || l[0].vida !== l[1].vida || !apura) apura = l[0].bando; Sonido.musica(salaDe(apura) + '_tense'); }
let enCurso = null; async function solo(fn) { if (ocupado) return; ocupado = true; const p = partida; limpiar(); ayuda(); estados(); Reloj.velocidad = ritmo(); try { await (enCurso = fn()); } catch (e) { console.warn('Jugada rota', e && e.stack); } finally { if (p === partida) { Reloj.velocidad = ritmo(); ocupado = false; Sala.senalar(); tension(); estados(); if (caida) final(); } } }

// el cofre de cristal: tres cartas a la vista y te quedas una. Con la mano llena espera a que haga sitio
let eligiendo = ''; function eligeCofre() {
  const l = P.modo !== 'ver' && B[lado()].elige, si = !!l && libre() && mano.cartas.length < MANO, k = si ? l.join() : '', e = $('#elige'); if (k === eligiendo) return; eligiendo = k; e.classList.toggle('ve', si); const z = e.querySelector('.tres'); if (!si) { z.replaceChildren(); if (l && libre()) dice('Tu cofre espera: haz sitio en tu mano para elegir carta.', 4500); return; }
  const w = Math.round(Math.min(190, (innerWidth - 56) / 3, (innerHeight - 150) * .6)); Promise.all(l.map(id => Carta3D.crear(gratis(POR[id]), w, bordeDe(lado())))).then(c => { if (eligiendo !== k) return; z.replaceChildren(...c.map((x, n) => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Quedarte ' + POR[l[n]].nombre); b.append(x); b.onclick = () => { if (libre() && legal(lado(), { t: 'elige', n })) haz(lado(), { t: 'elige', n }); }; return b; })); Sonido.suena('carta-mostrar'); });
}

/* ---------- marcador: oro, cartas, tiempo y quién puede actuar ---------- */
// junto a cada jugador, cuántas trampas suyas hay en el tablero. Solo el número: ni cuáles son ni dónde están
function hayTrampas() {
  for (const b of ['yo', 'rival']) { const n = suelo.filter(s => s.tipo === 'trampa' && s.bando === b).length, e = $('#' + b + ' .hay-trampa'), antes = +e.dataset.n || 0; if (n === antes) continue; e.dataset.n = n; e.hidden = !n; e.querySelector('b').textContent = n === 1 ? '1 trampa' : n + ' trampas'; if (b === 'yo') $('main').classList.toggle('mi-trampa', n > 0); if (n > antes && !P.aldia) e.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(.92)', offset: .6 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
}
function estados() {
  if (P.modo === 'creativo' && !P.auto) for (const b of ['yo', 'rival']) B[b].oro = B[b].max = 99;   // en creativo el oro no se acaba
  hayTrampas(); eligeCofre();
  for (const b of ['yo', 'rival']) { const n = conMano(b) ? mano.cartas.length : B[b].mano.length, q = $('#' + b); const oro = q.querySelector('.oro'), tx = B[b].max === 99 ? 'sin límite' : B[b].oro + '/' + B[b].max; if (oro.textContent !== tx) { oro.textContent = tx; if (b === 'yo') oro.parentNode.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); } q.querySelector('.cartas').textContent = n; q.classList.toggle('toca', turno === b && !fin); }
  Sala.figuras.forEach(f => { f.listas = f.heroe && !fin && f.bando === turno ? PARTES.filter(c => delante(f, c)) : null; f.activa = !fin && f.bando === turno && (puede(f) || !!f.listas && f.listas.includes(2)); });
  mano.cartas.forEach(o => o.el.classList.toggle('caro', turno === lado() && o.carta.costo > B[lado()].oro));
  const t = $('#b-turno'); t.disabled = !libre(); t.querySelector('b').textContent = P.modo === 'creativo' ? (P.auto ? 'Juega la máquina…' : 'Pasar turno') : turno === 'yo' && P.modo !== 'ver' ? 'Terminar turno' : P.modo === 'ver' && turno ? 'Turno de ' + nombreDe(turno) : P.piensa ? 'El rival piensa…' : 'Turno del rival';
  const r = $('#b-robar'); r.hidden = P.modo === 'ver'; r.classList.toggle('puede', libre() && B.yo.oro >= COSTO_ROBAR && mano.cartas.length < MANO); r.querySelector('small').textContent = B.yo.mazo.length === 1 ? 'queda 1' : 'quedan ' + B.yo.mazo.length; Sala.pilas[0].n = B.yo.mazo.length; Sala.pilas[2].n = B.rival.mazo.length; if (P.modo === 'creativo') Creativo.pinta();
}
// barra de vida de los héroes: sigue la vida real en cada momento; el trozo perdido se queda claro un instante
const vista = {}; Reloj.cuadro(() => { for (const b of ['yo', 'rival']) { const h = heroe(b), v = h ? Math.max(0, h.vida) : caida === b ? 0 : null; if (v === null || v === vista[b]) continue; const q = $('#' + b + ' .barra'), baja = vista[b] > v; vista[b] = v; const V = vidaDe(b); q.style.setProperty('--v', v / V); q.setAttribute('aria-valuemax', V); q.classList.toggle('poca', v <= V / 3); q.querySelector('b').textContent = v + '/' + V; q.setAttribute('aria-valuenow', v); if (baja && !matchMedia('(prefers-reduced-motion:reduce)').matches) q.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 180); } });
// arriba al centro: turno y tiempo de partida; desde la muerte súbita, en rojo y latiendo
let empezo = 0, tac = Date.now(); const ronda = () => Math.max(1, B.yo.n, B.rival.n);
function crono() { const s = Math.max(0, Math.floor((Date.now() - empezo) / 1000)), d = n => String(n).padStart(2, '0'), e = $('#crono'), r = ronda(), t = `Turno ${r}` + (P.repe ? '' : ` · ${d(Math.floor(s / 60))}:${d(s % 60)}`) + (P.modo === 'tutorial' || P.modo === 'creativo' || P.jefe || r < SUBITA - 5 ? '' : r < SUBITA - 1 ? `\nMuerte súbita en ${SUBITA - r} turnos` : `\nPróximo turno: -${r + 2 - SUBITA} a los dos`); if (e.textContent !== t) e.textContent = t; e.classList.toggle('subita', P.modo !== 'tutorial' && P.modo !== 'creativo' && !P.jefe && ronda() >= SUBITA); }
// contra la máquina (bots, desafío y jefe) tu turno no tiene límite; en línea sí
const sinReloj = () => P.modo === 'bot' || P.modo === 'creativo' || (P.ids || []).includes('bot');
function reloj() { const e = $('#tiempo'); e.textContent = Math.max(0, seg); e.classList.toggle('apura', seg <= 10); $('#b-turno').style.setProperty('--k', Math.max(0, seg) / TURNO); }
setInterval(() => { const ya = Date.now(), pasa = ya - tac, quieta = P.modo === 'bot' && (document.hidden || $('#ajustes').classList.contains('ve') || $('#confirma').classList.contains('ve')); tac = ya; if (fin) return; if (quieta || !turno) empezo += pasa; else crono(); if (!turno || P.modo === 'tutorial' || P.modo === 'creativo' || quieta || P.repe || (sinReloj() && (turno === 'yo' || P.modo === 'ver'))) return; seg = Math.max(0, seg - 1); reloj(); if (turno === 'yo' && P.modo !== 'ver' && seg <= 10 && seg > 0) Sonido.suena('tic'); if (seg <= 0 && libre()) pasar(); else if (seg <= 0 && turno === 'rival' && P.modo === 'bot' && !ocupado) haz('rival', { t: 'pasar' }); }, 1000);   // la máquina tampoco puede quedarse pensando para siempre
let quitaAviso = 0; function anuncia(t, b, nota, ms = 1300) { const e = $('#anuncio'); e.textContent = t; if (nota) e.append(Object.assign(document.createElement('small'), { textContent: nota })); e.className = 've ' + b; clearTimeout(quitaAviso); quitaAviso = setTimeout(() => e.className = b, ms); }

/* ---------- mazo, robar y basura ---------- */
const LADO_PILA = 3;   // el mazo va fuera del tablero, a la izquierda, y la basura a la derecha
function aBasura(b, c) { c = deSiempre(c); const p = B[b].basura; p.push(c); const i = b === 'yo' ? 1 : 3; Sala.pilas[i].n = p.length; Carta3D.plana(c).then(l => p[p.length - 1] === c && Sala.ponerCara(i, l)); }
async function sacar(b) {   // saca la de arriba; si el mazo se gastó, se baraja la basura
  const q = B[b]; if (!q.mazo.length) { if (!q.basura.length) return null; q.mazo = baraja(q.basura.splice(0), azar); Sala.pilas[b === 'yo' ? 1 : 3].n = 0; await Sala.habilidad(heroe(b), 'Baraja su basura'); }
  return q.mazo.pop();
}
async function aMano(c, de) { const p = Array.isArray(de) ? Motor.aPantalla(Sala.X(de[1]), .6, Sala.Z(de[0])) : enPila(-LADO_PILA, .4, 3); Sonido.suena('carta-robar'); await mano.meter(c, { x: p.x, y: p.y }); }
// Sacar una carta, contado con dibujos: las monedas van al mazo y la carta sale. La tuya se voltea y vuela a tu mano; la del rival va boca abajo a su marcador
let robando = false; async function veRobo(b, c, pago) {
  const caja = $('#jugada').getBoundingClientRect(), mia = conMano(b), p = enPila(-LADO_PILA, .3, b === 'yo' ? 3 : -3), q = $('#' + b).getBoundingClientRect(), W = 192, H = 320; robando = true;
  if (pago) { const o = $('#' + b + ' .mon').getBoundingClientRect(), x0 = o.left + o.width / 2 - caja.left, y0 = o.top + o.height / 2 - caja.top; Sonido.suena('oro', .8); await Promise.all(Array.from({ length: COSTO_ROBAR }, async (_, i) => { const m = document.createElement('i'); m.className = 'mon vuela'; $('#jugada').append(m); await Reloj.anim(300 + i * 90, k => { const z = Math.max(0, k * (1 + i * .3) - i * .3); m.style.transform = `translate(${x0 + (p.x - x0) * z}px,${y0 + (p.y - y0) * z - 46 * Math.sin(z * Math.PI)}px) translate(-50%,-50%)`; }, Curva.suave); m.remove(); })); }
  const el = await Carta3D.crear(mia ? c : OCULTA, W, mia ? bordeDe(b) : ''); el.classList.add('robada', b); $('#jugada').append(el); el.style.transformOrigin = '50% 50%'; Sonido.suena('carta-robar', mia ? 1 : .7);
  const pon = (x, y, s, g) => { el.style.transform = `translate(${x - W / 2}px,${y - H / 2}px) scale(${s})`; el.style.setProperty('--vuelta', g + 'deg'); }, ini = p.k * .6 / W, viaje = (ms, a, z, curva) => Reloj.anim(ms, k => pon(a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k, a[2] + (z[2] - a[2]) * k, a[3] + (z[3] - a[3]) * k), curva), A = [p.x, p.y, ini, 180];
  if (mia) { const g = Math.min(.95, caja.height * .5 / H), Z = [caja.width / 2, caja.height * .47, g, 0]; await viaje(420, A, Z, Curva.sale); Sonido.suena('carta-mostrar', .6); await Reloj.espera(380); el.remove(); await mano.meter(c, { x: Z[0], y: Z[1], s: g * W / mano.ancho, giro: 0 }); }
  else { const M = [p.x + (caja.width / 2 - p.x) * .45, p.y + (b === 'yo' ? -1 : 1) * Math.min(70, caja.height * .12), Math.min(.42, caja.height * .3 / H), 180]; await viaje(330, A, M, Curva.sale); await Reloj.espera(260); await viaje(330, M, [q.left + q.width * .6 - caja.left, q.top + q.height / 2 - caja.top, .1, 180], Curva.entra); el.remove(); masCarta(b); }
  robando = false; if (Reloj.velocidad > 2.6 && !P.aldia) Reloj.velocidad = ritmo();
}
function masCarta(b) { const e = document.createElement('b'); e.className = 'mas-carta ' + b; e.textContent = '+1 carta'; $('#' + b).append(e); setTimeout(() => e.remove(), 1500); }
function robar() {
  if (!libre()) return; if (mano.cartas.length >= MANO) { Sonido.suena('error'); return dice(`Tu mano está llena: máximo ${MANO} cartas.`); } if (B[lado()].oro < COSTO_ROBAR) { Sonido.suena('error'); return dice(`Robar una carta cuesta ${COSTO_ROBAR} de oro.`); }
  haz(lado(), { t: 'robar' });
}

/* ---------- jugar cartas ---------- */
// la carta se enseña en grande, vuela a su casilla y se convierte en figura o en efecto
async function jugar(c, f, k, bando, el, x0, y0, s0) {
  const caja = $('#jugada').getBoundingClientRect(), W = 192, H = 320; $('#jugada').append(el); el.style.zIndex = ''; el.classList.remove('tomada', 'en-mano'); const esc = Math.min(1, caja.height * .6 / H), w0 = parseFloat(getComputedStyle(el).width), base = W * esc / w0;
  const mia = conMano(bando), secreta = !mia && P.modo !== 'creativo' && (c.tipo === 'trampa' || cierra(c)), cx = caja.width / 2, cy = caja.height * .5, h0 = w0 * 80 / 48, pon = (x, y, s, r, g) => { el.style.transform = `translate(${x - w0 / 2}px,${y - h0 / 2}px) scale(${s}) rotate(${r}deg)`; el.style.setProperty('--vuelta', g + 'deg'); }, giro = bando === 'yo' ? 0 : 180; el.style.transformOrigin = '50% 50%';
  let viva = true; (function late() { if (viva) { el.animar(Reloj.t); setTimeout(late, 100); } })(); Sonido.suena('carta-mostrar'); const sinSitio = secreta && c.tipo === 'trampa', e = objeto(c); if (!sinSitio) Sala.marcas.set(f + ',' + k, e && /^enemig/.test(e.meta) ? 'atacar' : 'colocar');
  const b = en(f, k), h = heroe(bando), figura = c.tipo === 'criatura' || c.tipo === 'edificio', tapa = sinSitio ? OCULTA : secreta ? tapaDe(c.id) : c, a = figura && !secreta ? { id: c.id.replace(/^\w+?-/, ''), bando, nombre: c.nombre } : { carta: tapa, bando, nombre: tapa.nombre }, j = { tipo: figura ? 'invocar' : 'objeto', a, b: b && Registro.foto(b), de: figura || (c.tipo === 'trampa' && !sinSitio) ? { f, c: k } : { f: h.f, c: h.c }, a2: sinSitio ? { f: h.f, c: h.c } : { f, c: k } };
  // una trampa se anuncia con todas las letras; la del rival, además, trae una trampa dibujada en el dorso
  let letrero = null; if (cierra(c) && !P.aldia) { letrero = document.createElement('div'); letrero.className = 'letrero-trampa ' + bando; if (secreta) Carta3D.dorso(tapa.sprite.cuadro).then(d => { el.querySelector('.c3-dorso').getContext('2d').drawImage(d, 0, 0); }); letrero.append(Object.assign(document.createElement('b'), { textContent: mia ? 'Pusiste un cofre…' : P.modo === 'ver' ? nombreDe(bando) + ' puso un cofre…' : 'El rival puso un cofre…' }), Object.assign(document.createElement('small'), { textContent: '¿o quizás no?' })); letrero.style.top = cy + H * esc / 2 + 8 + 'px'; $('#jugada').append(letrero); }
  if (c.tipo === 'trampa' && !P.aldia) { letrero = document.createElement('div'); letrero.className = 'letrero-trampa ' + bando; if (sinSitio) Carta3D.dorso(true).then(d => { const v = el.querySelector('.c3-dorso'); v.getContext('2d').drawImage(d, 0, 0); }); letrero.append(Object.assign(document.createElement('b'), { textContent: mia ? '¡Dejaste una trampa!' : '¡Trampa escondida!' }), Object.assign(document.createElement('small'), { textContent: mia ? 'El rival no sabe dónde está' : P.modo === 'ver' ? nombreDe(bando) + ' dejó una en el tablero' : 'El rival dejó una en el tablero' })); letrero.style.top = cy + H * esc / 2 + 8 + 'px'; $('#jugada').append(letrero); }
  Registro.contar(j); P.est[bando].cartas++; await Reloj.anim(380, z => pon(x0 + (cx - x0) * z, y0 + (cy - y0) * z, s0 + (base - s0) * z, 0, secreta ? 180 : giro * (1 - z)), Curva.sale); await Reloj.anim(mia ? (letrero ? 1100 : 700) : 1300, z => el.inclinar(Math.sin(z * 5) * 5, Math.sin(z * 6.28) * 13));
  if (letrero) letrero.classList.add('sale'); const pj = sinSitio && $('#' + bando).getBoundingClientRect();
  const p = sinSitio ? { x: pj.right - caja.left + 40, y: pj.top - caja.top + 24 } : Motor.aPantalla(Sala.X(k), .3, Sala.Z(f)); await Reloj.anim(330, z => { pon(cx + (p.x - cx) * z, cy + (p.y - cy) * z, base * (1 - .75 * z), 8 * z, secreta ? 180 : 0); el.style.opacity = z > .8 ? (1 - z) * 5 : 1; }, Curva.entra); viva = false; el.remove(); if (letrero) letrero.remove(); Sala.marcas.clear();
  await resuelve(c, f, k, bando, j, b, h);
  await Reloj.espera(250); await Registro.guardar(j);
}
const casilla = p => { const r = $('#lienzo').getBoundingClientRect(), q = Motor.alSuelo(p.x - r.left, p.y - r.top); return [Math.round(q.z + 3), Math.round(q.x + 2)]; };
function alumbrar(c) {
  limpiar(); $('main').classList.toggle('con-carta', !!c && libre()); if (!c) return ayuda(); if (!libre()) return ayuda(c.nombre); if (c.costo > B[lado()].oro) { ayuda(`${c.nombre} cuesta ${c.costo} de oro y tienes ${B[lado()].oro}.`); return; }
  let n = 0; const e = objeto(c); for (let f = 0; f < 7; f++) for (let k = 0; k < 5; k++) if (vale(c, f, k, lado()) || (sinApuntar(c) && vale(c, heroe(lado()).f, heroe(lado()).c))) { Sala.marcas.set(f + ',' + k, e && (/^enemig/.test(e.meta) || e.forma) ? 'atacar' : 'colocar'); n++; }
  let mias = 0; if (e) for (const u of todas()) if (aPropia(c, u.f, u.c)) { Sala.marcas.set(donde(u), 'propia'); mias++; }
  // solo se explica lo que las casillas iluminadas no dicen por sí solas
  ayuda(!n ? (mias ? c.nombre + ': no hay enemigos a los que darle. Naranja: los tuyos.' : sinSitio(c)) : mias ? 'Naranja: los tuyos.' : '');
}
// al arrastrar se ilumina la casilla, o toda la zona que va a alcanzar
let bajo = []; function apunta(p) {
  bajo.forEach(([k, m]) => m ? Sala.marcas.set(k, m) : Sala.marcas.delete(k)); bajo = []; if (!p) return; const [f, c] = casilla(p), k = f + ',' + c; if (!Sala.marcas.has(k)) return; const o = mano.arrastra && mano.arrastra.o.carta, e = o && objeto(o), l = o && sinApuntar(o) ? [...Sala.marcas.keys()].map(q => q.split(',').map(Number)) : e && e.forma ? e.forma(f, c).filter(([a, b]) => dentro(a, b) || en(a, b)) : [[f, c]];
  l.forEach(q => { const w = q.join(); bajo.push([w, Sala.marcas.get(w)]); Sala.marcas.set(w, 'elegida'); });
}
// Siempre se dice por qué no se puede. sinSitio: no hay ninguna casilla buena; noVa: la que tocó no lo es
function sinSitio(c) {
  const e = objeto(c), m = e && e.meta; if (e && e.si && !e.si(lado())) return c.nombre + ': ' + e.falta; if (c.tipo === 'criatura' || cierra(c) || m === 'fila') { const l = [0, 1, 2, 3, 4].map(k => en(filaDe(lado()), k)); return 'Tu fila azul está llena' + (l.some(u => u && u.bando === otro(lado())) ? ' y tiene enemigos dentro: derrótalos o mueve a los tuyos.' : ': mueve a alguno de los tuyos para hacer sitio.'); }
  return c.nombre + ': ' + (/^(blanco|enemig|menor)/.test(m) ? 'ahora no hay ningún enemigo que valga. ' : /^(mi|lista)/.test(m) ? 'ahora no tienes ninguna criatura que valga. ' : 'ahora no hay dónde usarla. ') + (m ? PIDE[m][0].toUpperCase() + PIDE[m].slice(1) : '');
}
function noVa(c, f, k) {
  if (P.modo === 'ver' || fin) return ''; if (turno !== lado()) return 'Es el turno del rival: espera al tuyo.'; if (ocupado) return 'Espera a que acabe la jugada.'; if (c.costo > B[lado()].oro) return `${c.nombre} cuesta ${c.costo} de oro y tienes ${B[lado()].oro}.`; if (f < 0 || f > 6 || k < 0 || k > 4) return '';
  let hay = false; for (let a = 0; a < 7; a++) for (let b = 0; b < 5; b++) hay = hay || vale(c, a, b, lado()); if (!hay) return sinSitio(c); const u = en(f, k), e = objeto(c);
  if (c.tipo === 'criatura' || cierra(c)) return f !== filaDe(lado()) ? (cierra(c) ? 'Los cofres' : 'Las criaturas') + ' solo se ponen en tu fila azul, la que está delante de tu héroe.' : 'Esa casilla está ocupada.'; if (!e) return u && !u.heroe ? 'Esa casilla está ocupada.' : f === filaDe(otro(lado())) ? 'En la fila roja del rival no se ponen edificios ni trampas.' : 'Ahí no se puede poner.';
  return u && u.heroe && e.lanza ? 'Los arrojadizos no dañan a ningún héroe: para eso usa criaturas.' : c.nombre + ': ' + PIDE[e.meta];
}
// pegar a una criatura o edificio propio: se pregunta siempre. La pregunta es solo de esta pantalla; la jugada es una normal
async function pegaMia(u, a, o, nota = '') {
  mano.elegida = null; limpiar(); ayuda(); const p = partida; if (!await Pregunta.abre({ titulo: `¿Seguro que quieres ${o ? 'usarla contra' : 'pegarle a'} tu ${u.cofre ? 'propio cofre' : u.edificio ? 'propio edificio' : 'propia criatura'}?`, texto: (o ? `<b>${o.carta.nombre}</b> contra <b>${cartaU(u).nombre}</b>: ${o.carta.texto}.` : `<b>${cartaU(u).nombre}</b> es de tu lado.`) + nota, si: o ? 'Sí, usarla' : 'Sí, pegarle', no: 'No' })) { if (!o && libre() && p === partida && viva(u) && !u.edificio) elige(u); return; } if (p !== partida || fin) return;   // si dice que no, queda elegida la que tocó
  if (!libre()) return niega('Ya no es tu turno.'); if ((o && !mano.cartas.includes(o)) || !viva(u) || !legal(lado(), a)) return niega('Ya no se puede.'); haz(lado(), a, o);
}
// cuánto quita ese golpe y cuánto vuelve, contando las habilidades de los dos
function golpeaA(a, u) { if (u.cofre && (a.parte || cerca(a, u))) { const k = claseCofre(u.id); return esMimic(u) ? !a.parte && !enRecto(a, u) ? ' Despertará, sin morder: está en diagonal.' : ` Despertará y le morderá a ${a.parte ? 'tu héroe' : cartaU(a).nombre}: ${u.dano} de daño.` : ' Se abrirá ya, con el premio chico: ' + (n => ({ '': n === 1 ? '1 carta' : n + ' cartas', 'de-oro': n + ' de oro', 'de-cristal': n === 1 ? '1 carta al azar' : n + ' cartas al azar', 'de-ebano': n === 1 ? 'una carta épica a su costo' : n + ' cartas épicas a su costo' }[k]))(PREMIO_COFRE[k].chico[0]) + '.'; } if (a.parte) { const h = heroe(lado()), n = Cerebro.golpe(h, u, true), r = devuelve(u) && u.vida + (u.arm || 0) > n ? Cerebro.golpe(u, h, true, true) : 0; return ` Le quitarás ${n}` + (r ? ` y tu héroe perderá ${r}.` : '.'); } const n = Cerebro.golpe(a, u, cerca(a, u)), r = cerca(a, u) && enRecto(a, u) && devuelve(u) && u.vida + (u.arm || 0) > n ? Cerebro.golpe(u, a, true, true) : 0; return ` Le quitarás ${n}` + (r ? ` y te devolverá ${r}.` : '.'); }
function usar(o, f, k) {
  if (P.modo === 'tutorial') { const q = Tutorial.sitio(f, k); if (!q) return false; [f, k] = q; }
  if (sinApuntar(o.carta) && f >= 0 && f < 7 && k >= 0 && k < 5) { const h = heroe(lado()); [f, k] = [h.f, h.c]; }
  const mia = libre() && aPropia(o.carta, f, k, lado()); if (!libre() || !(mia || vale(o.carta, f, k, lado()))) return false; if (o.carta.costo > B[lado()].oro) { Sonido.suena('error'); return false; }
  const a = { t: 'jugar', c: idDe(o.carta), f: espejoF(f), k }; mia ? pegaMia(en(f, k), a, o) : haz(lado(), a, o); return true;
}

/* ---------- basura: el botón «Tirar», que sale al tocar o arrastrar una carta, y la pila a la derecha de tu héroe ---------- */
const enBasura = p => { const [f, c] = casilla(p), q = $('#b-tirar').getBoundingClientRect(), d = (f === 6 && c === 5) || (q.width > 0 && p.x > q.left - 8 && p.x < q.right + 8 && p.y > q.top - 8 && p.y < q.bottom + 8); $('#t-basura').classList.toggle('abre', d); $('#b-tirar').classList.toggle('abre', d); return d; };
$('#b-tirar').onclick = () => mano.elegida && tirar(mano.elegida); $('#b-robar').onclick = () => robar();
const tirar = async o => {
  $('#t-basura').classList.remove('abre'); $('#b-tirar').classList.remove('abre'); if (!libre() || P.modo === 'tutorial') return; mano.elegida = null; alumbrar(null);
  if (Pregunta.cartas && !await Pregunta.abre({ titulo: '¿Borrar esta carta?', texto: `<b>${o.carta.nombre}</b> irá a la basura y no te devuelven nada. Volverá cuando se gaste tu mazo.`, si: 'Sí, borrarla', no: 'No, quedármela', carta: o.carta })) return;
  if (!libre() || !mano.cartas.includes(o)) return dice('Ya no es tu turno: la carta sigue en tu mano.'); haz(lado(), { t: 'tirar', c: idDe(o.carta) }, o);
};
async function aLaPila(b, c, el, x0, y0, s0) {
  const w = parseFloat(getComputedStyle(el).width) || 192, h = w * 80 / 48, p = enPila(LADO_PILA, .2, b === 'yo' ? 3 : -3), s1 = p.k * .6 / w; $('#jugada').append(el); el.classList.remove('tomada', 'en-mano', 'caro'); el.style.zIndex = ''; el.style.transformOrigin = '50% 50%';
  await Reloj.anim(320, k => { el.style.transform = `translate(${x0 + (p.x - x0) * k - w / 2}px,${y0 + (p.y - y0) * k - 40 * Math.sin(k * Math.PI) - h / 2}px) scale(${s0 + (s1 - s0) * k}) rotate(${Math.sin(k * 3.14) * 25}deg)`; }, Curva.suave);
  aBasura(b, c); Sonido.suena('carta-basura'); setTimeout(() => el.remove(), 90);
}

/* ---------- las acciones: lo único que cambia la partida ---------- */
async function haz(b, a, o, deFuera) {   // ojo: nada de Math.random aquí dentro
  if (P.modo === 'tutorial' && b === 'yo' && !Tutorial.deja(a)) { limpiar(); return; }
  if (!deFuera && !legal(b, a)) return console.warn('Jugada propia no válida', a);   // si no, quien está al otro lado la rechazaría y verían tableros distintos
  const n = P.acciones.length, x = { s: sillaDe(b), a }, q = B[b], F = f => b === 'yo' ? f : 6 - f, p = partida, ct = (a.t === 'jugar' || a.t === 'tirar') && deMano(b, a.c, a.t === 'jugar'); P.acciones.push(x); azar = dado(P.semilla ^ Math.imul(n + 1, 0x9E3779B1)); if (!deFuera && P.red) P.red.accion(n, x); if (P.modo === 'tutorial') setTimeout(() => Tutorial.hizo(b, a.t));
  // la carta sale de la mano que se ve (la mía) o del marcador de quien juega
  const saca = async () => { const z = $('#jugada').getBoundingClientRect(); if (conMano(b)) { o = mano.cartas.find(m => m.carta === ct); const e = o.el.getBoundingClientRect(); o.el.classList.remove('caro'); mano.sacar(o); return [o.el, e.left + e.width / 2 - z.left, e.top + e.height / 2 - z.top, o.s * mano.ancho / mano.nat]; } q.mano.splice(q.mano.indexOf(ct), 1); const r = $('#' + b).getBoundingClientRect(); return [await Carta3D.crear(ct, 192, bordeDe(b)), r.left + r.width / 2 - z.left, r.top + r.height / 2 - z.top, .2]; };
  const corre = fn => solo(async () => { await fn(); if (!caida && p === partida) await ankhs(); });
  if (a.t === 'jugar') return corre(async () => { q.oro -= ct.costo; const d = await saca(); estados(); await recuerda(b, ct); await jugar(ct, F(a.f), a.k, b, ...d); if (ct.id === 'consumible-piedra-de-salto' && conMano(b)) salteador = en(F(a.f), a.k); }).then(() => { if (salteador && libre()) elige(salteador); salteador = null; });
  if (a.t === 'tirar') return corre(async () => { await aLaPila(b, ct, ...await saca()); const h = heroe(b), en_ = { f: h.f, c: h.c }; Registro.guardar({ tipo: 'tirar', a: { carta: POR[a.c], bando: b, nombre: POR[a.c].nombre }, de: en_, a2: en_ }); });
  if (a.t === 'mover') { const u = en(F(a.f), a.c); return corre(async () => { u.cansada = u.actuo = true; await camina(u, a.cam.map(w => ({ f: F(w.f), c: w.c }))); }); }
  if (a.t === 'atacar') { const u = en(F(a.f), a.c), v = en(F(a.a), a.b); return corre(async () => { if (u.heroe) { u.usadas = (u.usadas || []).concat(a.c); u.tocado = a.c; } else u.cansada = u.actuo = true; if (v.heroe) v.tocado = a.b; await ataca(u, v); }); }
  if (a.t === 'hab') { const u = en(F(a.f), a.c); return corre(async () => { u.cansada = u.actuo = true; await gasDM(u); }); }
  if (a.t === 'elige') return corre(async () => { await eligeCarta(b, a.n); });
  if (a.t === 'robar') return corre(async () => { q.oro -= COSTO_ROBAR; const c = await sacar(b); if (c) { await darCarta(b, c, 'mazo', true); const h = heroe(b), en_ = { f: h.f, c: h.c }; Registro.guardar({ tipo: 'robar', a: { bando: b, nombre: '' }, de: en_, a2: en_ }); } });
  if (a.t === 'pasar') return solo(async () => { const sigue = () => !caida && p === partida, sinCaer = async fn => { try { await fn(); } catch (e) { console.warn('Turno roto', e && e.stack); } };   // pase lo que pase, el turno cambia
    await sinCaer(() => finDeTurno(b)); if (!sigue()) return; await sinCaer(() => inicioDeTurno(otro(b))); if (sigue() && otro(b) === bandoDe(P.primero)) await subita(); if (P.modo === 'creativo' && sigue()) { P.auto = false; await Creativo.mano(otro(b)); } if (sigue()) empiezaTurno(otro(b)); });
}
let salteador = null;
// ¿puede hacerse esa acción? Lo que llega de la red se revisa con las mismas reglas
function legal(b, a) {
  if (b !== turno || !a) return false; const q = B[b], F = f => b === 'yo' ? f : 6 - f, en_ = id => !!deMano(b, id), c = Object.hasOwn(POR, a.c) && POR[a.c], u = a.f != null && en(F(a.f), a.t === 'jugar' ? a.k : a.c), mio = u && u.bando === b && puede(u);
  if (a.t === 'pasar') return true; if (a.t === 'robar') return q.oro >= COSTO_ROBAR && (conMano(b) ? mano.cartas.length : q.mano.length) < MANO; if (a.t === 'tirar') return !!c && en_(a.c); if (a.t === 'elige') return !!q.elige && Number.isInteger(a.n) && a.n >= 0 && a.n < q.elige.length && nMano(b) < MANO;
  if (a.t === 'jugar') return !!c && en_(a.c) && deMano(b, a.c).costo <= q.oro && a.f != null && a.k >= 0 && a.k < 5 && (vale(deMano(b, a.c), F(a.f), a.k, b) || aPropia(deMano(b, a.c), F(a.f), a.k, b));
  if (a.t === 'mover') return !!mio && Array.isArray(a.cam) && caminoVale(u, a.cam.map(w => ({ f: F(w.f), c: w.c })));
  if (a.t === 'hab') return !!mio && u.id === 'dm200' && !E(u).ciego;
  if (a.t === 'atacar') { const v = en(F(a.a), a.b); if (u && u.heroe) return u.bando === b && PARTES.includes(a.c) && a.b === a.c && !!v && (delante(u, a.c) === v || delanteMia(u, a.c) === v); return !!mio && !!v && (blancos(u).includes(v) || propios(u).includes(v)) && (!v.heroe || tocables(u, v).includes(a.b)); } return false;
}

/* ---------- carta completa: en la mano o en el tablero ---------- */
const NOMBRE = { criatura: 'Criatura', edificio: 'Edificio', arrojadizo: 'Arrojadizo', consumible: 'Consumible', trampa: 'Trampa', comun: 'Común', rara: 'Rara', epica: 'Épica', legendaria: 'Épica', 'poco-comun': 'Poco común' };
const GLOSA = [[/en cruz(?! de)/, 'En cruz', 'la casilla y las 4 de sus lados, también a los tuyos'], [/en cruz de/, 'En cruz', 'la casilla y todas esas hacia cada lado, también a los tuyos'], [/3×3/, '3×3', 'la casilla y las 8 de alrededor, también a los tuyos'], [/5×5|7×7/, 'Zona', 'todas las casillas de ese cuadrado, también a los tuyos'], ...[['sangrado', /sangrado/i], ['veneno', /veneno/i], ['corrosion', /corrosi/i], ['cieno', /cieno/i], ['congelado', /congela/i], ['lisiado', /lisia/i], ['paralisis', /paraliz/i], ['raices', /enraíza/i], ['ciego', /ciega |ceguera/i], ['levita', /vuela|flota/i]].map(([k, r]) => [r, ESTADO[k].n, ESTADO[k].d])];
let latido = 0; function cerrarVer() { clearInterval(latido); $('#ver').classList.remove('ve'); $('#ver').replaceChildren(); }
// lo que le pasa ahora a una ficha: nombre, cuánto le queda y qué significa. i: icono en buffs.png (-1, sin icono)
function efectosDe(u) {
  const e = E(u), l = [], t = n => n >= 90 ? '' : n === 1 ? '1 turno' : n + ' turnos', mas = (n, d, malo) => l.push({ i: -1, n, d, malo });
  for (const k in e) if (ESTADO[k] && e[k]) l.push({ i: ESTADO[k].i, n: ESTADO[k].n, d: ESTADO[k].d, malo: ESTADO[k].malo, t: t(+e[k]) });
  if (u.cofre) mas('Cerrado', (esMimic(u) ? 'despierta solo' : 'se abre solo y te da el premio entero') + (u.cofre === 1 ? ' al acabar este turno' : ` en ${u.cofre} turnos, contando los de los dos`)); if (u.heroe || u.edificio) return l; if (dormida(u)) mas('Quieta', 'no se mueve ni ataca hasta que la golpeen', 1); if (u.recarga) mas('Recargando', 'este turno no puede atacar', 1); if (u.salto) mas('Con impulso', `puede moverse hasta ${nu('consumible-piedra-de-salto', 'casillas')} casillas`); if (u.hinchado) mas('Hinchado', `su próximo golpe hace ${nu('criatura-pequeno-goo', 'mas')} más`);
  if (u.id === 'cangrejo-de-gran-tenaza' && u.bloqueo) mas('En guardia', 'bloquea el próximo golpe o arrojadizo'); if (u.id === 'cangrejo-de-gran-tenaza' && !u.bloqueo) mas('Tenaza cansada', u.enfria > 1 ? `vuelve a bloquear en ${u.enfria} turnos suyos` : 'vuelve a bloquear cuando empiece su turno', 1); if (u.dano > u.danoBase || u.dano > (cartaU(u).dano || 0)) mas('Más fuerte', `pega ${u.dano} en vez de ${cartaU(u).dano}`); else if (u.dano < (cartaU(u).dano || 0)) mas('Debilitado', `pega ${u.dano} en vez de ${cartaU(u).dano}`, 1);
  if (u.cansada && u.bando === turno) mas('Descansa', 'ya actuó o acaba de llegar; podrá actuar en su próximo turno'); return l;
}
let pisada = false;   // si el toque actual empezó con la carta ya abierta: el mismo toque que la abre no debe cerrarla
async function verCarta(c, u, b) {
  cerrarVer(); pisada = false; const caja = $('#ver'), m = $('main').getBoundingClientRect(), v = m.width <= 600, alto = v ? m.height * .52 : m.height - 36, el = await Carta3D.crear(c, Math.round(Math.min(alto * .6, v ? m.width * .7 : m.width * .4, 330)), bordeDe(u ? u.bando : b || lado())), p = document.createElement('div'); p.className = 'panel';
  const dato = (i, n, base, ya) => `<div><i class="que ${i}"></i><dt>${n}</dt><dd class="${ya == null || ya === base ? '' : ya < base ? 'baja' : 'sube'}">${ya == null || ya === base ? base : ya + ' de ' + base}</dd></div>`, vivo = c.tipo === 'criatura' || c.tipo === 'edificio', pelea = c.tipo === 'criatura' || c.dano > 0, est = u ? efectosDe(u) : [], glosa = GLOSA.filter(([r]) => r.test(c.texto || '')).map(g => `<b>${g[1]}</b>: ${g[2]}.`); if ((objeto(c) || {}).lanza) glosa.unshift('<b>Arrojadizo</b>: no afecta al héroe rival.');
  p.innerHTML = `<h2>${c.nombre}</h2><p class="sub">${NOMBRE[c.tipo] || c.tipo}, ${(NOMBRE[c.rareza] || c.rareza).toLowerCase()}${u ? (u.bando === 'yo' ? '. Es tuya' : '. Es del rival') : ''}${c.espejo ? '. Imagen prismática: copia tu última carta' : c.gratis ? '. Gratis, de tu cofre' : ''}</p><dl>${dato('i-oro', 'Costo', c.costo)}${vivo ? dato('i-vida', 'Vida', (u && u.tope) || c.vida, u && u.vida) : ''}${vivo ? (pelea ? dato('i-dano', 'Daño', (u && u.danoBase) || c.dano, u && u.dano) : '') + dato('i-arm', 'Armadura', c.armadura || 0, u && u.arm) : ''}${pelea ? dato('i-vel', 'Velocidad', c.velocidad || 0) + dato('i-alc', 'Alcance', c.alcance || 0, u && alcanceDe(u)) : ''}</dl><h3>${vivo ? 'Habilidad' : 'Efecto'}</h3><p class="texto">${c.texto || 'No tiene habilidad.'}</p>${glosa.length ? `<p class="glosa">${glosa.join('<br>')}</p>` : ''}${u && (!u.edificio || est.length) ? `<h3>Ahora mismo</h3>${est.length ? `<ul class="efectos">${est.map(x => `<li class="${x.malo ? 'malo' : 'bueno'}"><i class="est" style="--i:${x.i % 18};--j:${Math.floor(x.i / 18)}"${x.i < 0 ? ' hidden' : ''}></i><span><b>${x.n}${x.t ? ', ' + x.t : ''}</b>: ${x.d}.</span></li>`).join('')}</ul>` : '<p class="glosa">Sin efectos.</p>'}` : ''}<button>Cerrar</button>`;
  caja.replaceChildren(el, p); caja.classList.add('ve'); Sonido.suena('carta-tomar'); latido = setInterval(() => el.animar(Reloj.t), 100); caja.tabIndex = -1; caja.focus({ preventScroll: true });
}
$('#ver').onpointerdown = () => pisada = true;
$('#ver').onclick = e => { if (!pisada && e.detail) return; if (!e.target.closest('.c3,.panel') || e.target.closest('button')) cerrarVer(); }; addEventListener('keydown', e => e.key === 'Escape' && cerrarVer());
const mirar = u => u.tapada && P.modo !== 'creativo' ? dice(`Un cofre cerrado… o quizás no. Se abre en ${u.cofre === 1 ? '1 turno' : u.cofre + ' turnos'}. Si lo golpeas de cerca, lo abres tú.`, 4500) : verCarta(cartaU(u), u);
const mira = e => { if (P.modo === 'tutorial') return; const [f, c] = casilla({ x: e.clientX, y: e.clientY }), u = en(f, c); if (!u) return; sinClic = Date.now() + 700; if (navigator.vibrate && Vibra.si) navigator.vibrate(15); if (!u.heroe) return mirar(u); const l = efectosDe(u); dice(`${Registro.foto(u).nombre}: ${Math.max(0, u.vida)} de ${tope(u)} de vida.` + (u.plan && u.plan.length ? ' Se hincha: en su turno ' + u.plan.map(jefeDe(u.bando).frase).join(' y ') + '.' : '') + (l.length ? ' ' + l.map(e => e.n + (e.t ? ', ' + e.t : '')).join('. ') + '.' : '')); };
let sinClic = 0, largo = 0, ini = null; $('#lienzo').oncontextmenu = e => { e.preventDefault(); clearTimeout(largo); if (Date.now() > sinClic) mira(e); };
$('#lienzo').onpointerdown = e => { if (e.button) return; ini = e; clearTimeout(largo); largo = setTimeout(() => mira(e), 430); }; $('#lienzo').onpointermove = e => ini && Math.hypot(e.clientX - ini.clientX, e.clientY - ini.clientY) > 8 && clearTimeout(largo); addEventListener('pointerup', () => { clearTimeout(largo); if (sinClic > Date.now()) sinClic = Date.now() + 350; });

/* ---------- tocar el tablero ---------- */
let toque = {}; $('#lienzo').onclick = ev => {
  if (Date.now() < sinClic) return; const [f, c] = casilla({ x: ev.clientX, y: ev.clientY }), u = en(f, c), m = Sala.marcas.get(f + ',' + c);
  if (P.modo === 'creativo' && Creativo.toca(f, c, u)) return;
  if (mano.elegida) { const o = mano.elegida; if (f === 6 && c === 5) return tirar(o); if (usar(o, f, c)) return; const no = noVa(o.carta, f, c); mano.elegida = null; alumbrar(null); return no && niega(no); }
  if (f === 6 && c === -1) return robar(); if ((f === 6 || f === 0) && c === 5) { const q = B[f ? 'yo' : 'rival'].basura; return q.length ? verCarta(q[q.length - 1], null, f ? 'yo' : 'rival') : f && dice('Es tu basura. Para tirar una carta, tócala y pulsa «Tirar».'); }
  // dos toques seguidos en la misma figura: su carta en grande, igual que en la mano
  const doble = P.modo !== 'tutorial' && u && !u.heroe && toque.u === u && ev.timeStamp - toque.t < 380; toque = doble ? {} : { u, t: ev.timeStamp }; if (doble) { limpiar(); ayuda(); return mirar(u); }
  if (ocupado) return;
  if (sel && m === 'mover') { const a = sel; return haz(lado(), { t: 'mover', f: espejoF(a.f), c: a.c, cam: a.pasos.get(f + ',' + c).map(w => ({ f: espejoF(w.f), c: w.c })) }); } if (sel && m === 'atacar') { const a = sel; return haz(lado(), { t: 'atacar', f: espejoF(a.f), c: a.c, a: espejoF(f), b: c }); }
  // a uno de los míos: espera un momento por si son dos toques, que es ver su carta
  if (sel && m === 'propia') { const a = sel, t = toque; return setTimeout(() => { if (toque === t && sel === a && libre() && viva(u)) pegaMia(u, { t: 'atacar', f: espejoF(a.f), c: a.c, a: espejoF(u.f), b: u.c }, null, golpeaA(a, u)); }, 390); }
  if (sel && u && u.bando === otro(lado())) return niega(porqueNo(sel, u));   // sigue elegida: se puede tocar otra casilla
  limpiar(); ayuda(); const tr = !u && P.modo !== 'ver' && alli(f, c, 'trampa').find(s => s.visto.yo || P.modo === 'creativo'); if (tr) return verCarta(POR[tr.carta], null, tr.bando);
  if (u && u.heroe && u.bando === lado() && turno === lado() && P.modo !== 'ver' && !fin) return eligeParte(u, c);
  if (u && u.heroe && u.bando === otro(lado()) && libre()) return dice(u.jefe ? `${jefeDe('rival').nombre}, ${u.vida} de vida.` + (u.plan && u.plan.length ? ` Se hincha: en su turno ${u.plan.map(jefeDe('rival').frase).join(' y ')}. Saca a los tuyos de lo marcado.` : ' Ahora no está hinchado: es el momento de pegarle.') : cansada && viva(cansada) && !puede(cansada) ? `${cartaU(cansada).nombre} no puede atacar ahora: ya actuó, acaba de llegar o tiene un efecto que la frena.` : (c === 2 ? 'Es el héroe rival. ' : 'Es una reliquia del héroe rival: el daño lo recibe él. ') + 'Para atacarlo, toca una criatura tuya que brille y luego una casilla roja.', 4500);
  if (u && u.heroe && c === 2 && u.bando === lado() && P.modo !== 'ver' && !fin) return dice('Tu héroe solo golpea en tu turno.'); if (u && u.heroe && c !== 2) return dice(`Es una reliquia ${u.bando === 'yo' ? 'de tu héroe' : 'del héroe rival'}: si la golpean, el daño lo recibe él.`); if (!u || u.heroe) return; if (u.bando !== lado() || u.edificio || P.modo === 'ver') return mirar(u); Sonido.suena('boton'); elige(u);
};
// el héroe o una de sus reliquias: solo golpean a quien tengan justo delante
function eligeParte(h, c) {
  const mia = P.modo !== 'tutorial' && delanteMia(h, c), x = delante(h, c) || mia, q = c === 2 ? 'Tu héroe' : 'Tu reliquia'; if (!x) return dice((h.usadas || []).includes(c) ? q + ' ya golpeó este turno.' : q + ' golpea a quien tenga justo delante. Ahora no hay nadie.');
  Sonido.suena('boton'); sel = { f: h.f, c, parte: true, pasos: new Map() }; Sala.marcas.set(h.f + ',' + c, 'elegida'); Sala.marcas.set(x.f + ',' + c, mia ? 'propia' : 'atacar'); if (mia) return ayuda(`${q}: toca a tu ${x.edificio ? 'edificio' : 'criatura'} (naranja) si quieres pegarle.`); ayuda(`${q}: rojo ataca, ${h.dano} de daño.` + (!x.oculta && devuelve(x) && x.vida + (x.arm || 0) > h.dano ? ` Te devolverá ${x.dano}.` : ''));
}
// por qué esa criatura (o esa parte de mi héroe) no puede golpear a ese rival
let cansada = null; function porqueNo(a, u) {
  if (a.parte) return 'Tu héroe y tus reliquias solo golpean a quien tengan justo delante.'; const n = cartaU(a).nombre, al = alcanceDe(a), d = u.heroe ? Math.abs(a.f - u.f) : dist(a, u);
  if (!(a.dano > 0)) return n + ' no hace daño: no puede atacar.'; if (E(a).ciego) return n + ' está ciega: ahora no puede atacar.'; if (a.recarga) return n + ' está recargando: este turno no ataca.'; if (a.salto && a.antes) return n + ' acaba de llegar: puede saltar, pero no atacar.';
  if (E(u).invisible) return 'Es invisible: tus criaturas no le pueden apuntar. Usa un arrojadizo, o tu héroe si lo tiene delante.'; if (!apuntable(u)) return 'Está dentro del humo: no se le puede apuntar.'; if (E(a).hechizo && u.id === 'sucubo') return n + ' está hechizada: no puede atacar a la súcubo.';
  if (todas().some(x => x.id === 'senuelo' && x.bando !== a.bando && apuntable(x) && cerca(a, x))) return 'Tiene un señuelo al lado: solo puede atacar al señuelo.'; if (u.heroe && tocables(a, u).length) return 'Desde ahí no llega a esa casilla. Toca una de las rojas de su fila: el daño lo recibe el héroe igual.';
  if (d > al) return `No alcanza: está a ${d} casillas y ${n} llega a ${al}.` + (!u.heroe && a.f !== u.f && a.c !== u.c ? ' En diagonal cuenta doble.' : ''); return 'No hay tiro: alguien está en medio, tuyo o del rival.';
}
// elegir una criatura mía: a dónde va y a quién alcanza
function elige(u) {
  limpiar(); ayuda(); const k = cartaU(u), e = E(u); cansada = null;
  if (turno !== lado() || !puede(u)) { cansada = u; ayuda(k.nombre + (turno !== lado() ? '' : e.congelado ? ': congelada, este turno no hace nada.' : e.paralisis ? ': paralizada, este turno no hace nada.' : e.sueno ? `: duerme ${e.sueno === 1 ? 'un turno' : e.sueno + ' turnos'} más o hasta que la golpeen.` : ': ya actuó o acaba de llegar.')); return; }
  sel = u; Sala.marcas.set(donde(u), 'elegida'); sel.pasos = caminos(u); sel.pasos.forEach((v, w) => v.length && Sala.marcas.set(w, 'mover')); blancos(u).forEach(x => x.heroe ? tocables(u, x).forEach(k => Sala.marcas.set(x.f + ',' + k, 'atacar')) : Sala.marcas.set(donde(x), 'atacar')); ayuda(u.recarga ? k.nombre + ': recarga, este turno no ataca.' : e.ciego ? k.nombre + ': está ciega, no puede atacar.' : ''); $('#b-hab').hidden = !(u.id === 'dm200' && !e.ciego); if (P.modo !== 'tutorial') propios(u).forEach(x => Sala.marcas.set(donde(x), 'propia'));   // en naranja, los tuyos a los que alcanza: al tocarlos pregunta
}
$('#b-hab').onclick = () => { if (libre() && sel && sel.id === 'dm200') haz(lado(), { t: 'hab', f: espejoF(sel.f), c: sel.c }); };

/* ---------- turnos ---------- */
// Muerte súbita: desde la ronda SUBITA, al empezar cada ronda los DOS héroes pierden 1 de vida, luego 2, luego 3… (la armadura no protege).
// Si los dos caerían, queda en pie el que tenía más vida; con la misma, el que tenga más costo en criaturas sobre el tablero; si también empatan, el que fue segundo.
async function subita() {
  const b1 = bandoDe(P.primero), n = B[b1].n + 2 - SUBITA, hs = [heroe(b1), heroe(otro(b1))]; if (n < 1 || P.modo === 'tutorial' || P.modo === 'creativo' || P.jefe || !hs[0] || !hs[1]) return;
  const fuerza = h => todas().filter(u => u.bando === h.bando && esCriatura(u)).reduce((s, u) => s + (cartaU(u).costo || 0), 0), d = hs[0].vida - hs[1].vida || fuerza(hs[0]) - fuerza(hs[1]), cae = d <= 0 ? hs[0] : hs[1], queda = hs.find(h => h !== cae), muerto = cae.vida <= n, j = { tipo: 'subita', a: Registro.foto(heroe('yo')), b: Registro.foto(heroe('rival')) }, antes = { yo: heroe('yo').vida, rival: heroe('rival').vida };
  if (muerto) P.causa = { que: 'subita', n, quedaba: cae.vida, empate: queda.vida > n ? '' : hs[0].vida !== hs[1].vida ? 'tenía más vida' : fuerza(hs[0]) !== fuerza(hs[1]) ? 'tenía criaturas más caras en el tablero' : 'fue segundo' };
  anuncia('Muerte súbita: -' + n, 'rival fuerte', n === 1 ? 'Los dos héroes pierden vida en cada turno, y cada vez más' : 'Los dos héroes pierden ' + n + ' de vida', 2400); Sonido.suena('poca-vida'); await Reloj.espera(n === 1 ? 1900 : 1200);
  await Promise.all([Sala.recibir(cae, n, 0, 99), Sala.recibir(queda, muerto ? Math.min(n, queda.vida - 1) : n, 0, 99)]); P.subi = P.subi || { yo: 0, rival: 0 }; for (const [b, r] of [['yo', 'ra'], ['rival', 'rb']]) { const v = antes[b] - Math.max(0, (b === cae.bando ? cae : queda).vida); P.subi[b] += v; j[r] = { vida: v }; } Registro.guardar(j); if (muerto) await muere(cae, null);
}
function empiezaTurno(b) { turno = b; const q = B[b]; q.n++; if (q.n === 1 && b !== bandoDe(P.primero) && P.modo !== 'tutorial') q.bono = (q.bono || 0) + ORO_2; q.max = Math.min(MAX_ORO, REGLA.oroInicial - 1 + q.n) + (P.ventaja && sillaDe(b) === 1 ? P.ventaja : 0); if (jefeDe(b)) q.max = q.bono = 0; q.oro = Math.max(0, q.max + (q.bono || 0)); q.bono = 0; seg = TURNO; Sala.figuras.forEach(f => { f.actuo = false; if (f.bando === b) { f.cansada = false; f.usadas = []; } }); reloj(); crono(); const mio = b === 'yo' && P.modo !== 'ver'; P.modo === 'creativo' ? anuncia(mio ? 'Tu lado' : 'Lado del rival', mio ? 'yo mio' : b, P.auto ? '' : 'Lo manejas tú', 1000) : anuncia(P.modo === 'ver' ? 'Turno de ' + nombreDe(b) : mio ? '¡Tu turno!' : 'Turno del rival', mio ? 'yo mio' : b); if (mio && !P.aldia) Vibra.turno(); if (b === 'yo' && P.modo === 'red' && !P.aldia) Pestana.llama('¡Te toca!'); Sonido.suena(mio ? 'mi-turno' : b === 'yo' ? 'oro' : 'turno'); estados(); if (P.modo !== 'tutorial' && P.modo !== 'creativo') { if (q.n === 1 && b !== bandoDe(P.primero) && conMano(b)) dice(`Vas segundo: empiezas con ${ORO_2} de oro y ${CARTA_2} carta de más.`); if (q.n === SUBITA - 1 && !P.jefe && b === bandoDe(P.primero) && !P.aldia) { const p = partida; setTimeout(() => p === partida && !fin && anuncia('¡Viene la muerte súbita!', 'rival fuerte', 'Desde el próximo turno los dos héroes pierden vida', 2600), 1500); } } if (P.jefeF) { P.jefeF.minima = Math.min(P.jefeF.minima, P.jefeF.vida); if (P.modo === 'bot') Semana.lleva(Jefe.hecho()); } if (P.red && P.red.resumen) P.red.resumen({ turno: q.n, vida: [0, 1].map(s => heroe(bandoDe(s)).vida) }); if (solita() && b === 'rival') (P.modo === 'tutorial' ? Tutorial.rival : maquina)(partida); }
function pasar() { if (!libre()) return; mano.elegida = null; return haz(lado(), { t: 'pasar' }); }
$('#b-turno').onclick = pasar;
// jugadas que llegan de la red: en orden, una detrás de otra
async function consume(q = P) {
  if (q.come) return; q.come = true;
  while (q === P && q.cola.length && !fin) { if (ocupado || (q.repe && Repeticion.espera(q))) { await new Promise(r => setTimeout(r, 30)); continue; } const x = q.cola.shift(), b = bandoDe(x.s); if (legal(b, x.a)) await haz(b, x.a, null, true); else { console.warn('Jugada no válida', x); q.acciones.push(x); } }
  q.come = false; if (q === P && q.aldia && !q.cola.length) alcanza(q); if (q === P && q.repe && !q.cola.length && !fin) Repeticion.acaba(q);
}
// ya está al día: vuelve a verse y a oírse
function alcanza(q) { q.aldia = Reloj.rapido = false; Reloj.velocidad = ritmo(); Sonido.calla = false; $('#aldia').hidden = true; estados(); }
const Juego = {
  empezar: op => empezar(op), registro: () => P.acciones.concat(P.cola), cuantas: () => P.acciones.length + P.cola.length, acabo: () => fin, lleva: () => Date.now() - empezo,
  recibe(n, x) { const k = this.cuantas(); if (n < k) return; if (n > k) return P.red && P.red.pedir(); P.cola.push(x); consume(); },
  sticker: (s, id) => Object.hasOwn(Stickers.L, id) && Stickers.mostrar($('#' + bandoDe(s)), id), conexion: t => { $('#conexion').textContent = t; $('#conexion').hidden = !t; }, ojos: n => { $('#ojos').hidden = !n; $('#ojos').textContent = n === 1 ? '1 mirando' : n + ' mirando'; },
  corta(t) { if (fin) return; P.cola.length = 0; fin = true; estados(); limpiar(); Juego.conexion(''); Epico.final({ gana: true, titulo: 'Partida cortada', heroe: heroeDe('yo'), datos: [], texto: t }); },
  revancha(t, espera, llama) { const b = $('#b-rev'); b.hidden = !t; b.textContent = t; b.disabled = !!espera; b.classList.toggle('llama-r', !!llama); },
  rinde(s, red) { if (fin) return; P.cola.length = 0; P.rendido = red ? 'red' : true; caida = bandoDe(s); if (!ocupado) return final(); const p = partida; setTimeout(() => p === partida && final(), 1200); }   // si una animación se quedó colgada, se sale igual
};
let abandonada = 0;   // la última partida que se dejó con algo colgado: lo que le llegue tarde ya no puede tocar la nueva
async function empezar(op) {
  const p = ++partida; empezo = Date.now() - (op.lleva || 0); robando = false; $('main').classList.remove('con-carta'); $('#crono').textContent = ''; caida = null; fin = false; ocupado = true; turno = ''; B = nuevo(); seg = TURNO; const viejas = op.acciones || [];
  P = { ...op, op, acciones: [], cola: [...viejas], aldia: viejas.length > 0 && (!op.repe || op.repe.hasta > 0), silla: op.silla || 0, primero: op.primero || 0, uid: 0, est: { yo: { bajas: 0, dano: 0, cartas: 0 }, rival: { bajas: 0, dano: 0, cartas: 0 } } }; if (P.modo === 'creativo') P.lado = 'yo'; if (P.semilla == null) P.semilla = Math.floor(Math.random() * 2 ** 32); azar = dado(P.semilla);
  if (P.jefe && !Object.hasOwn(JEFES, P.jefe)) P.jefe = null; document.body.dataset.jefe = P.jefe || ''; Sala.avisos.clear(); Sala.misReliquias(P.modo === 'tutorial' ? {} : { yo: ElRefugio.limpias(adornoDe('yo').m), rival: ElRefugio.limpias(adornoDe('rival').m) }); if ($('#plan')) $('#plan').textContent = ''; Menu.fuera(); document.body.dataset.modo = P.modo; document.body.dataset.reloj = sinReloj() ? 'no' : 'si'; $('#repe').hidden = !P.repe; $('#aldia').hidden = !(Reloj.rapido = P.aldia); Sonido.calla = P.aldia; Juego.conexion(''); Juego.revancha(''); Juego.ojos(0); for (const b of ['yo', 'rival']) { const n = $('#' + b + ' span'), t = Premios.texto(adornoDe(b).t); n.textContent = nombreDe(b); if (t) n.append(' ', Premios.chapa(adornoDe(b).t)); $('#' + b).dataset.borde = bordeDe(b); $('#' + b + ' .foto').style.setProperty('--h', heroeN(heroeDe(b))); } reloj(); Social.enPartida(P.modo === 'red' ? nombreDe('rival') : '');
  Epico.quita(); Pregunta.cierra(); Reloj.velocidad = 90; if (enCurso && !await Promise.race([enCurso.then(() => 1, () => 1), new Promise(r => setTimeout(r, 4000))])) abandonada = p - 1; enCurso = null; if (p !== partida) return; caida = P.rendido ? caida : null; B = nuevo();   // deja acabar lo que quedara a medias de la partida anterior
  $('#final').classList.remove('ve'); Reloj.velocidad = ritmo(); Sala.figuras.clear(); limpiaSuelo(); salteador = cansada = null; culpa = ''; limpiar(); ayuda(); Registro.limpiar(); mano.cartas.splice(0).forEach(o => o.el.remove()); mano.encima = -1; mano.elegida = null; $('#jugada').replaceChildren();
  for (const b of ['yo', 'rival']) { const s = sillaDe(b), l = P.mazos[s].map(i => POR[i]); if (P.modo !== 'tutorial' && l.length) { baraja(l, dado(P.semilla + s + 1)); const i = l.findIndex(c => c.tipo === 'criatura' && c.costo <= 2); if (i >= 0) l.push(l.splice(i, 1)[0]); } B[b].mazo = l; } [1, 3].forEach(i => { Sala.pilas[i].n = 0; Sala.ponerCara(i); });
  await ponSala(); if (p !== partida) return;
  await Sala.crearFigura({ heroe: heroeDe('yo'), f: 6, c: 2, bando: 'yo', vida: VIDA, dano: REGLA.danoHeroe, arm: 0, mas: { uid: P.silla - 2 } }); const J = jefeDe('rival'), hr = await Sala.crearFigura({ heroe: J ? P.jefe : heroeDe('rival'), f: 0, c: 2, bando: 'rival', vida: vidaDe('rival'), dano: J ? J.dano : REGLA.danoHeroe, arm: 0, mas: { uid: -1 - P.silla, ...(J && { jefe: P.jefe, esc: J.esc, tinte: J.tinte, tope: J.vida, minima: J.vida, antes: J.vida, peana: false }) } }); P.jefeF = J ? hr : null; if (p !== partida) return; tension(); estados(); if (!P.aldia && P.modo !== 'creativo') await Epico.inicio({ yo: P.modo === 'ver' ? nombreDe('yo') : P.nombreMio || 'Tú', rival: nombreDe('rival'), primero: bandoDe(P.primero), ver: P.modo === 'ver' }); if (p !== partida) return;
  for (let i = 0; i < Math.min(REGLA.manoInicial, MANO - CARTA_2) && P.modo !== 'creativo'; i++) { if (B.rival.mazo.length) B.rival.mano.push(B.rival.mazo.pop()); const c = B.yo.mazo.pop(); if (conMano('yo')) await aMano(c); else B.yo.mano.push(c); if (p !== partida) return; estados(); await Reloj.espera(130); if (p !== partida) return; }
  if (P.modo !== 'tutorial' && P.modo !== 'creativo' && !P.jefe) for (let i = 0; i < CARTA_2; i++) { const b = otro(bandoDe(P.primero)), c = B[b].mazo.pop(); if (conMano(b)) await aMano(c); else B[b].mano.push(c); if (p !== partida) return; }
  if (P.modo === 'tutorial') { await Tutorial.prepara(); if (p !== partida) return; } ocupado = false; if (caida) return final(); empiezaTurno(bandoDe(P.primero)); if (P.modo === 'tutorial') Tutorial.empezar(); consume(); if (P.aldia && !P.cola.length) consume();
}
// de qué cayó un héroe, para que nadie crea que perdió sin razón
function porque(b, suyo) {
  const c = P.causa || {}, s = P.subi ? P.subi[b] : 0; if (c.que === 'subita') return ` Fue la muerte súbita: quitó ${c.n} a los dos héroes y ${suyo} le quedaba${c.quedaba === 1 ? '' : 'n'} ${c.quedaba}.` + (c.empate ? ` Caían los dos, y quedó en pie quien ${c.empate}.` : '');
  return (c.que ? ` Golpe final: ${c.que}.` : '') + (s ? ` Antes, la muerte súbita le quitó ${s}.` : '');
}
function final() {
  if (fin) return; fin = true; Reloj.rapido = false; Pregunta.cierra(); const g = caida === 'rival', ver = P.modo === 'ver'; Sonido.calla = P.aldia = false; Reloj.velocidad = 1; $('#aldia').hidden = $('#repe').hidden = true; Juego.conexion(''); Tutorial.fin(); $('#b-otra').textContent = P.repe ? 'Verla otra vez' : P.modo === 'tutorial' ? 'Jugar contra un bot' : 'Jugar otra vez'; $('#b-copia').hidden = P.modo === 'tutorial' || !!P.jefe; if (P.jefe) $('#b-otra').textContent = 'Volver al jefe'; $('#b-copia').textContent = 'Copiar partida'; estados(); limpiar(); if (solita()) Stickers.mostrar($('#rival'), g ? 'desarmo' : 'rata');
  Repeticion.guarda(g); if (P.red) P.red.acaba(); if (P.modo === 'red') Identidad.anota(g ? 'victoria' : 'derrota'); if (P.modo === 'bot' && P.duelo) Nube.resultado(P.duelo.id, !g); if (P.reto && g) Diario.gana(P.reto.fecha); if (P.jefe) { Sala.avisos.clear(); if (P.modo === 'bot') Semana.acaba(Jefe.hecho()); }
  const quien = ver ? otro(caida) : 'yo', e = P.est[quien]; if (!ver && P.modo !== 'tutorial') { const h = heroe('yo'), q = { gana: g, modo: P.modo, nivel: P.duelo || P.reto || P.jefe ? '' : P.nivel, vida: h ? h.vida : 0, tope: VIDA, turnos: B.yo.n, est: { ...P.est.yo }, heroe: Identidad.heroe(), acc: P.acciones.filter(x => x.s === P.silla).map(x => x.a), perdidas: P.est.rival.bajas, mesa: todas().filter(u => u.bando === 'yo' && esCriatura(u)).length, jefe: P.jefe, jefeDano: P.jefe ? Jefe.hecho() : 0, duelo: !!P.duelo, rendido: !!P.rendido }; setTimeout(() => Logros.partida(q), 2600); }
  const deRefugio = ver || P.modo === 'tutorial' || (P.rendido && !g) ? null : ElRefugio.premio(g, P.reto && P.reto.fecha);
  Epico.final({ gana: g || ver, titulo: ver ? 'Ganó ' + nombreDe(otro(caida)) : '', heroe: heroeDe(ver ? (g ? 'yo' : 'rival') : 'yo'), datos: [['Turnos', Math.max(1, B[quien].n)], ['Criaturas vencidas', e.bajas], P.jefe ? ['Vida que le quitaste', Jefe.hecho()] : ['Daño al héroe', e.dano], ['Cartas jugadas', e.cartas]], otra: P.modo === 'bot' || P.modo === 'tutorial' || !!P.repe,
    texto: (P.modo === 'tutorial' ? '¡Ya sabes jugar! Se abrió tu refugio: búscalo en el inicio.' : P.jefe && !ver ? (g ? `¡Venciste al ${jefeDe('rival').nombre} tú solo!` : `Le quitaste ${Jefe.hecho()} de ${jefeDe('rival').vida}.` + (P.rendido ? '' : porque('yo', 'al tuyo'))) + (P.pelea && P.pelea.cuenta ? ' Se suma a lo de todos.' : ' Era una práctica: no cuenta.') : P.rendido === 'red' ? (g || ver ? nombreDe(caida) + ' se desconectó y la partida terminó.' : 'Te desconectaste: cuenta como derrota.') : P.rendido ? (g || ver ? nombreDe(caida) + ' dejó la partida.' : 'Dejaste la partida: cuenta como derrota.') : ver ? `El héroe de ${nombreDe(caida)} cayó en el turno ${ronda()}.` + porque(caida, 'al suyo') : g && P.reto ? '¡Desafío superado! ' + Diario.frase() : g ? 'El héroe rival cayó en tu turno ' + B.yo.n + '.' + porque('rival', 'al suyo') : 'Tu héroe cayó en el turno ' + ronda() + '.' + porque('yo', 'al tuyo')), premios: deRefugio });
}
function salir() { partida++; Registro.cierra(); Reloj.rapido = false; fin = true; ocupado = false; Reloj.velocidad = 1; Sonido.calla = false; Tutorial.fin(); Epico.quita(); Pregunta.cierra(); $('#ajustes').classList.remove('ve'); $('#repe').hidden = true; cerrarVer(); Social.enPartida(''); const r = P.red; P.red = null; if (r) r.cierra(); else Mesa.estado({ estado: 'menu' }); Menu.abre(); }
$('#b-salir').onclick = salir; $('#b-copia').onclick = e => Repeticion.copiar(e.currentTarget); $('#b-copia-p').onclick = e => Repeticion.copiar(e.currentTarget); $('#b-otra').onclick = () => P.repe ? Repeticion.va(0) : P.jefe ? (salir(), Menu.ir('jefe')) : Menu.bot(P.nivel, P.duelo, P.reto); $('#b-rev').onclick = () => P.red && P.red.revancha && P.red.revancha();
// salir en plena partida: se pregunta siempre, y es una derrota
$('#b-menu').onclick = async () => {
  if (fin || P.modo === 'ver' || P.modo === 'creativo') return salir(); const p = partida, tuto = P.modo === 'tutorial';
  if (!await Pregunta.abre({ titulo: tuto ? '¿Salir del tutorial?' : '¿Salir de la partida?', texto: P.jefe ? 'La pelea termina aquí y se queda con el daño que hiciste.' : tuto ? 'Puedes volver a empezarlo cuando quieras.' : 'La partida sigue en juego. Si sales ahora, <b>se te contará como derrota</b>.', si: tuto || P.jefe ? 'Sí, salir' : 'Salir y perder', no: tuto ? 'Seguir aprendiendo' : 'Seguir jugando' }) || p !== partida || fin) return;
  $('#ajustes').classList.remove('ve'); if (tuto) return salir(); if (P.red) P.red.rendir(); Reloj.velocidad = 3; Juego.rinde(P.silla);
};
addEventListener('beforeunload', e => { if (!fin && (P.modo === 'red' || P.modo === 'bot') && !document.body.classList.contains('en-menu')) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- stickers ---------- */
let enfria = 0; const cierraCaja = () => { $('#caja').classList.remove('ve'); $('#caja .lista').querySelectorAll('canvas').forEach(c => c.parar()); $('#caja .lista').replaceChildren(); };
$('#b-sticker').onclick = async () => { if ($('#caja').classList.contains('ve')) return cierraCaja(); $('#caja').classList.add('ve'); const l = $('#caja .lista'); for (const id of Stickers.elegidos()) { const b = document.createElement('button'); b.setAttribute('aria-label', Stickers.L[id][8]); b.append(await Stickers.dibujo(id, 66)); if (Stickers.L[id][9]) b.append(Object.assign(document.createElement('small'), { textContent: Stickers.L[id][9] })); b.onclick = () => { cierraCaja(); if (Date.now() < enfria) return; enfria = Date.now() + 2500; Stickers.mostrar($('#yo'), id); P.red && P.red.sticker(id); if (Math.random() < .6) solita() && setTimeout(() => !fin && Stickers.mostrar($('#rival'), Motor.uno({ rata: ['enojo', 'uy'], enojo: ['rata', 'susto'], desarmo: ['rata', 'baile'], ya: ['uy', 'enojo'], hola: ['hola'], bien: ['bien'] }[id] || Object.keys(Stickers.L).filter(Stickers.libre))), 1300 + Math.random() * 1200); }; l.append(b); } };
$('#b-mudo').onclick = e => { Stickers.mudo = !Stickers.mudo; e.target.textContent = Stickers.mudo ? 'Rival silenciado (chat y emotes)' : 'Silenciar al rival'; e.target.setAttribute('aria-pressed', Stickers.mudo); };
addEventListener('pointerdown', e => $('#caja').classList.contains('ve') && !e.target.closest('#caja,#b-sticker') && cierraCaja());

/* ---------- ajustes ---------- */
document.addEventListener('click', e => e.target.closest('button') && !e.target.closest('.ficha,#ver,#caja') && Sonido.suena('boton'));
function abreAjustes() { const j = !document.body.classList.contains('en-menu'); $('#b-vuelve').hidden = $('#b-equis').hidden = !j; $('#b-menu').hidden = !j; $('#b-menu').textContent = P.modo === 'ver' ? 'Dejar de mirar' : P.modo === 'creativo' ? 'Salir del modo creativo' : 'Salir de la partida'; ponPregunta(); $('#copia-p').hidden = !j || P.modo === 'tutorial' || P.modo === 'creativo' || !!P.jefe; $('#b-copia-p').textContent = 'Copiar esta partida'; $('#b-vuelve').textContent = j ? 'Volver al juego' : 'Listo'; $('#ajustes').classList.add('ve'); }
$('#b-ajustes').onclick = abreAjustes; // en el menú los ajustes son una pantalla más: tocar fuera no la vacía
$('#ajustes').onclick = e => !document.body.classList.contains('en-menu') && (e.target === $('#ajustes') || e.target.closest('.cierra')) && $('#ajustes').classList.remove('ve');
const CALIDADES = ['baja', 'media', 'alta']; $('#calidad').oninput = e => { const v = CALIDADES[e.target.value]; localStorage.setItem('relics.calidad', v); ponCalidad(v); };
// Bonito, Equilibrado o Ligero. Sin elegir nada, los celulares con poca memoria empiezan en Equilibrado
const NOTA = { alta: 'Todos los efectos.', media: 'Menos chispas y dibujo más ligero.', baja: 'Sin adornos ni animaciones de más. Para celulares que se traban.' };
function ponCalidad(v) { if (!NOTA[v]) v = matchMedia('(pointer:coarse)').matches && (navigator.deviceMemory || 8) <= 4 ? 'media' : 'alta'; Motor.calidad = v; document.body.dataset.calidad = v; $('#calidad').value = CALIDADES.indexOf(v); $('#t-calidad').textContent = { alta: 'bonitos', media: 'equilibrados', baja: 'ligeros' }[v]; $('#n-calidad').textContent = NOTA[v]; const m = document.body.classList.contains('en-menu'); FondoMenu.prende(m); Campamento.prende(m && $('#menu').dataset.p === 'inicio'); }
ponCalidad(localStorage.getItem('relics.calidad'));
const marca = (i, si) => $(i).setAttribute('aria-pressed', !!si), ponPregunta = () => { marca('#s-borra', Pregunta.cartas); marca('#s-comparte', Nube.comparte); marca('#s-vibra', Vibra.si); marca('#s-ayuda', Ayuda.si); $('#s-vibra').hidden = !Vibra.puede; }; $('#s-ayuda').onclick = () => { Ayuda.si = !Ayuda.si; ponPregunta(); }; $('#s-vibra').onclick = () => { Vibra.si = !Vibra.si; ponPregunta(); if (Vibra.si) Vibra.turno(); }; $('#s-comparte').onclick = () => { Nube.ponComparte(!Nube.comparte); ponPregunta(); }; $('#s-borra').onclick = () => { Pregunta.cartas = !Pregunta.cartas; ponPregunta(); };
const ponVol = () => { $('#v-mu').value = Sonido.volMusica; $('#v-fx').value = Sonido.efectos; marca('#s-mu', !Sonido.silMusica); marca('#s-fx', !Sonido.silEfectos); };
$('#v-mu').oninput = e => Sonido.volMusica = +e.target.value; $('#v-fx').oninput = e => Sonido.efectos = +e.target.value; $('#v-fx').onchange = () => Sonido.suena('impacto'); $('#s-mu').onclick = () => { Sonido.silMusica = !Sonido.silMusica; ponVol(); }; $('#s-fx').onclick = () => { Sonido.silEfectos = !Sonido.silEfectos; ponVol(); };
// el sitio de una pila en la pantalla; en vertical las pilas no se ven y la carta sale y entra por el borde
const enPila = (x, y, z) => { const p = Motor.aPantalla(x, y, z); if (Sala.sinPilas) p.x = Math.max(6, Math.min(innerWidth - 6, p.x)); return p; };
function zona() {
  if (Campamento.activo) return Campamento.encuadra();
  const m = $('main').getBoundingClientRect(), v = m.width <= 600, bajito = m.height < 450; mano.ancho = v ? 72 : bajito ? 68 : Math.round(Math.max(84, Math.min(130, m.height * .163))); mano.alto = mano.ancho * 80 / 48; mano.op.asoma = mano.alto + 9; Sala.sinLados = Sala.sinPilas = v; mano.op.grande = Math.min(v || bajito ? 2.2 : 1.75, (m.height - 20) / mano.alto, v ? 2.1 : 9); Sala.escalaNum = v ? .95 : bajito ? .92 : .86; mano.op.max = v ? 999 : m.width - (bajito ? 310 : 500);
  const lados = m.width <= 900 ? [150, 130] : [196, 180], y0 = v ? 74 : bajito ? 18 : 22, pie = v && m.height > 740 ? 48 : 0; Motor.encuadre(v ? { x0: -2.68, x1: 2.68, z0: -3.8, z1: 3.5, y1: 1, y0: 0 } : { x0: -4.05, x1: 4.05, z0: -4, z1: 3.62, y1: 1.05, y0: -.1 }, v ? { x: 4, y: y0, w: m.width - 8, h: m.height - y0 - mano.alto - 112 - pie } : { x: lados[0], y: y0, w: m.width - lados[0] - lados[1], h: m.height - y0 - mano.alto - 14 });
  // sitio libre fuera del tablero: ahí se abren emotes, historial, chat y avisos en el celular (celular.css)
  requestAnimationFrame(() => requestAnimationFrame(() => { if (Campamento.activo) return; const s = document.documentElement.style, ab = Motor.aPantalla(Sala.X(2), .06, Sala.Z(6) + .5).y, iz = Math.min(...[0, 6].map(f => Motor.aPantalla(Sala.X(0) - .5, .06, Sala.Z(f) + .5).x)); s.setProperty('--pie-libre', Math.round(m.height - ab) + 'px'); s.setProperty('--lado-libre', Math.round(iz) + 'px'); }));
  requestAnimationFrame(() => requestAnimationFrame(() => { for (const [i, x] of [['#t-basura', LADO_PILA]]) { const p = Motor.aPantalla(x + .02, .2, 3.36); $(i).style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`; } }));
}
(async () => {
  CARTAS = (await (await fetch((EN_WEB ? '' : '../') + 'datos/cartas.json?v=32')).json()).cartas; CARTAS.forEach(c => { c.texto = (c.texto || '').replace(/(\d+) XP/g, '$1 de oro').replace(/\bXP\b/g, 'oro'); POR[c.id] = c; }); POR[OVEJA.id] = OVEJA; POR[FANTASMA.id] = FANTASMA; const bu = POR['consumible-bumeran']; POR[BUMERAN2.id] = Object.assign(BUMERAN2, { costo: bu.costo, rareza: bu.rareza, zona: bu.zona, sprite: bu.sprite }); Carta3D.ruta('assets/'); Sonido.ruta('assets/'); await document.fonts.load('16px PixCarta'); Sala.sonido = Sonido.evento;
  Registro.iniciar('assets/'); mano = new Mano($('#mano'), { sinVer: () => P.modo === 'tutorial', borde: () => bordeDe(lado()), asoma: 100, grande: 1.75, elegir: alumbrar, ver: c => P.modo !== 'tutorial' && verCarta(c), apunta, enBasura, tirar, soltar: (o, p) => { const q = casilla(p); if (usar(o, ...q)) return true; const no = noVa(o.carta, ...q); if (no) queueMicrotask(() => niega(no)); return false; } });
  for (const [o, k] of [[Motor, 'hoja'], [Carta3D, 'crear']]) { const f = o[k]; o[k] = (...a) => { const p = partida, j = ocupado && !fin; return f(...a).then(x => j && p <= abandonada ? new Promise(() => {}) : x); }; }
  await Sala.iniciar($('#lienzo'), $('#capa'), { ruta: 'assets/', dorso: await Carta3D.dorso() }); Sala.pilas.forEach(p => p.n = 0); zona(); addEventListener('resize', zona); ponVol(); reloj(); Stickers.dibujo('veo', 40).then(c => { $('#b-sticker').append(c); setTimeout(c.parar, 200); });
  Pregunta.iniciar(); Mazos.iniciar(); Repeticion.iniciar(); Menu.listo();
})().catch(e => { document.body.prepend(Object.assign(document.createElement('pre'), { textContent: 'Error: ' + e.stack })); });
Menu.iniciar();
