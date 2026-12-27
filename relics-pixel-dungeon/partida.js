/* Relics Pixel Dungeon: la partida. Reglas en ../datos/reglas.json y en el LEEME. */
const $ = s => document.querySelector(s); const TURNO = 60, MAX_ORO = 10, MANO = 10, COSTO_ROBAR = 2;
let mirable = null, CARTAS, POR = {}, ocupado = false, sel = null, mano, bioma = 'prison', turno = '', seg = TURNO, fin = true, partida = 0;
const nuevo = () => ({ yo: { oro: 0, max: 0, n: 0, mazo: [], basura: [], mano: [] }, rival: { oro: 0, max: 0, n: 0, mazo: [], basura: [], mano: [] } }); let B = nuevo();
/* La partida en curso. Cada jugada es una acción guardada en P.acciones, escrita desde el lado de quien la hace; con la misma semilla,
   los dos jugadores y los que miran repiten la misma partida. modo: bot, tutorial, red o ver (espectador) */
let P = { modo: 'bot', silla: 0, semilla: 1, nombres: ['Tú', 'Bot'], acciones: [], cola: [] }, azar = Math.random;
const bandoDe = s => s === P.silla ? 'yo' : 'rival', sillaDe = b => b === 'yo' ? P.silla : 1 - P.silla, otro = b => b === 'yo' ? 'rival' : 'yo', nombreDe = b => P.nombres[sillaDe(b)], conMano = b => b === 'yo' && P.modo !== 'ver', solita = () => P.modo === 'bot' || P.modo === 'tutorial';
const dado = n => { let a = n >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, baraja = (l, r) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const ritmo = () => P.aldia ? 90 : P.cola.length > 3 ? 2.6 : 1;
const donde = f => f.f + ',' + f.c, en = (f, c) => [...Sala.figuras].find(x => x.f === f && x.c === c && x.an !== 'morir'), cerca = (a, b) => Math.max(Math.abs(a.f - b.f), Math.abs(a.c - b.c)) === 1, dist = (a, b) => Math.abs(a.f - b.f) + Math.abs(a.c - b.c), heroe = b => [...Sala.figuras].find(f => f.heroe && f.bando === b), libre = () => !ocupado && !fin && turno === 'yo' && P.modo !== 'ver' && !P.aldia;
const ayuda = t => { $('#ayuda span').textContent = t || ''; mirable = null; $('#b-ver').hidden = true; }, limpiar = () => { Sala.marcas.clear(); Sala.senalar(); sel = null; };
let borra = 0; const dice = t => { ayuda(t); clearTimeout(borra); borra = setTimeout(() => $('#ayuda span').textContent === t && ayuda(), 2600); };
addEventListener('pointerdown', () => { if (ocupado && !P.aldia && !fin) Reloj.velocidad = 2.6; });   // un toque acelera lo que se está contando
function tension() { if (Motor.pausa) return; const h = heroe('yo'); Sonido.musica(bioma + (h && h.vida <= 10 ? '_tense' : '_1')); }
let enCurso = null; async function solo(fn) { if (ocupado) return; ocupado = true; const p = partida; limpiar(); ayuda(); estados(); Reloj.velocidad = ritmo(); try { await (enCurso = fn()); } finally { if (p === partida) { Reloj.velocidad = ritmo(); ocupado = false; Sala.senalar(); tension(); estados(); if (caida) final(); } } }

/* ---------- marcador: oro, cartas, tiempo y quién puede actuar ---------- */
function estados() {
  for (const b of ['yo', 'rival']) { const n = conMano(b) ? mano.cartas.length : B[b].mano.length, q = $('#' + b); const oro = q.querySelector('.oro'), tx = B[b].oro + '/' + B[b].max; if (oro.textContent !== tx) { oro.textContent = tx; if (b === 'yo') oro.parentNode.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); } q.querySelector('.cartas').textContent = n; q.classList.toggle('toca', turno === b && !fin); }
  Sala.figuras.forEach(f => f.activa = !fin && !f.heroe && f.bando === turno && !f.cansada);
  mano.cartas.forEach(o => o.el.classList.toggle('caro', turno === 'yo' && o.carta.costo > B.yo.oro));
  const t = $('#b-turno'); t.disabled = !libre(); t.querySelector('b').textContent = turno === 'yo' && P.modo !== 'ver' ? 'Terminar turno' : P.modo === 'ver' && turno ? 'Turno de ' + nombreDe(turno) : 'Turno del rival';
  $('#t-mazo').classList.toggle('puede', libre() && B.yo.oro >= COSTO_ROBAR && mano.cartas.length < MANO); Sala.pilas[0].n = B.yo.mazo.length; Sala.pilas[2].n = B.rival.mazo.length;
}
// barra de vida de los héroes: sigue la vida real en cada momento; el trozo perdido se queda claro un instante
const vista = {}; Reloj.cuadro(() => { for (const b of ['yo', 'rival']) { const h = heroe(b), v = h ? Math.max(0, h.vida) : caida === b ? 0 : null; if (v === null || v === vista[b]) continue; const q = $('#' + b + ' .barra'), baja = vista[b] > v; vista[b] = v; q.style.setProperty('--v', v / 30); q.classList.toggle('poca', v <= 10); q.querySelector('b').textContent = v + '/30'; q.setAttribute('aria-valuenow', v); if (baja && !matchMedia('(prefers-reduced-motion:reduce)').matches) q.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 180); } });
function reloj() { const e = $('#tiempo'); e.textContent = Math.max(0, seg); e.classList.toggle('apura', seg <= 10); $('#b-turno').style.setProperty('--k', Math.max(0, seg) / TURNO); }
setInterval(() => { if (fin || !turno || P.modo === 'tutorial' || (P.modo === 'bot' && (document.hidden || $('#ajustes').classList.contains('ve')))) return; seg = Math.max(0, seg - 1); reloj(); if (turno === 'yo' && P.modo !== 'ver' && seg <= 10 && seg > 0) Sonido.suena('tic'); if (seg <= 0 && libre()) pasar(); }, 1000);
let quitaAviso = 0; function anuncia(t, b) { const e = $('#anuncio'); e.textContent = t; e.className = 've ' + b; clearTimeout(quitaAviso); quitaAviso = setTimeout(() => e.className = b, 1300); }

/* ---------- mazo, robar y basura ---------- */
function aBasura(b, c) { const p = B[b].basura; p.push(c); const i = b === 'yo' ? 1 : 3; Sala.pilas[i].n = p.length; Carta3D.plana(c).then(l => p[p.length - 1] === c && Sala.ponerCara(i, l)); }
async function sacar(b) {   // saca la de arriba; si el mazo se gastó, se baraja la basura y el héroe pierde 5
  const q = B[b]; if (!q.mazo.length) { if (!q.basura.length) return null; q.mazo = baraja(q.basura.splice(0), azar); Sala.pilas[b === 'yo' ? 1 : 3].n = 0; const h = heroe(b); await Sala.habilidad(h, 'Mazo gastado: -5 de vida'); if (await Sala.recibir(h, 5)) { await muere(h, null); return null; } }
  return q.mazo.pop();
}
async function aMano(c) { const p = Motor.aPantalla(-1, .4, 3); Sonido.suena('carta-robar'); await mano.meter(c, { x: p.x, y: p.y }); }
function robar() {
  if (!libre()) return; if (mano.cartas.length >= MANO) { Sonido.suena('error'); return dice('Tu mano está llena: máximo 10 cartas.'); } if (B.yo.oro < COSTO_ROBAR) { Sonido.suena('error'); return dice('Robar una carta cuesta 2 de oro.'); }
  haz('yo', { t: 'robar' });
}

/* ---------- habilidades que ya funcionan en la muestra (el resto llega en la etapa 3) ---------- */
let caida = null; const tope = f => f.tope || (f.heroe ? 30 : POR['criatura-' + f.id].vida), ESQUIVA = ['serpiente', 'espectro', 'espectro-infernal', 'pirana'], REVIENTA = { esqueleto: 2, 'sirviente-del-rey': 1 };
async function aviso(f, txt, j) { if (j) (j.hab = j.hab || []).push(j.a.nombre === Registro.foto(f).nombre ? txt : Registro.foto(f).nombre + ', ' + txt); await Sala.habilidad(f, txt); }
function curar(f, n) { const v = f.vida; f.vida = Math.min(tope(f), v + n); if (f.vida > v) Sala.numero(f.centro, '+' + (f.vida - v), 'bien'); return f.vida - v; }
async function muere(b, quien, j) {
  if (!b.heroe && !b.tope) aBasura(b.bando, POR['criatura-' + b.id]);
  if (b.heroe) { caida = b.bando; await Sala.morir(b); return Reloj.espera(1200); }
  if (/^gnoll-fiero/.test(b.id) && quien && quien.vida > 0 && Sala.figuras.has(quien) && cerca(b, quien)) { await aviso(b, 'Último ataque', j); if (await Sala.golpe(b, quien, b.dano)) { await Sala.morir(b); return muere(quien, null, j); } }
  const n = REVIENTA[b.id]; if (!n) return Sala.morir(b);
  await aviso(b, `Al morir: ${n} de daño a su lado`, j); const l = [...Sala.figuras].filter(x => x !== b && x.vida > 0 && cerca(x, b)); await Sala.morir(b); Motor.sacudir(.6);
  const caen = await Promise.all(l.map(x => Sala.recibir(x, n, Math.sign(x.x - b.x)))); for (let i = 0; i < l.length; i++) if (caen[i]) await muere(l[i], null, j);
}
// un golpe con sus habilidades; devuelve lo que le pasó al objetivo
async function pega(a, b, lejos, j) {
  let n = a.dano; if (a.id === 'dm100' && !lejos) { n++; await aviso(a, '+1 de daño de cerca', j); }
  if (b.id === 'slime' && n > 2) { n = 2; await aviso(b, 'Ningún golpe le quita más de 2', j); }
  const esq = ESQUIVA.includes(b.id) && azar() < .5; b.esquiva = esq; if (esq) Sala.habilidad(b, 'Esquiva'), (j.hab = j.hab || []).push(Registro.foto(b).nombre + ', Esquiva');
  const v = b.vida, r = b.arm, m = await (lejos ? Sala.disparar : Sala.golpe)(a, b, n), res = { arm: r - b.arm, vida: v - b.vida, muere: m }; if (esq) return res;
  if (a.id === 'murcielago' && a.vida < tope(a)) { await aviso(a, 'Al golpear cura 1', j); curar(a, 1); }
  if (a.id === 'espectro-infernal' && res.vida && a.vida < tope(a)) { await aviso(a, 'Cura lo que daña', j); curar(a, res.vida); }
  if (a.id === 'enano-mago' && !m && b.dano > 0) { await aviso(a, 'Quita 1 de daño', j); b.dano--; Sala.numero(b.centro, '<i class="dano"></i>-1', 'dano'); }
  return res;
}
// Invocadores: cada 2 finales de su turno sacan una criatura a una casilla libre de al lado (primero hacia el rival)
const INVOCA = { nigromante: ['esqueleto', 1, 2, 'un esqueleto'], 'nigromante-de-espectros': ['espectro', 2, 1, 'un espectro'], 'invocador-demoniaco': ['larva-de-dios', null, null, 'una larva de dios'] };
async function invocadores(bando) {
  for (const f of [...Sala.figuras]) {
    const q = INVOCA[f.id]; if (!q || f.bando !== bando || f.vida <= 0) continue; f.carga = (f.carga || 0) + 1;
    if (f.carga < 2) { await aviso(f, 'Invoca en 1 turno'); await Reloj.espera(500); continue; }
    const s = bando === 'yo' ? -1 : 1, l = [[s, 0], [s, -1], [s, 1], [0, -1], [0, 1], [-s, 0], [-s, -1], [-s, 1]].map(([a, b]) => [f.f + a, f.c + b]).find(([a, b]) => a >= 1 && a <= 5 && b >= 0 && b <= 4 && !en(a, b));
    if (!l) { await aviso(f, 'No hay sitio para invocar'); continue; } f.carga = 0;
    const [id, dano, vida, nom] = q, k = POR['criatura-' + id], j = { tipo: 'invocar', a: { id, bando, nombre: k.nombre }, de: { f: f.f, c: f.c }, a2: { f: l[0], c: l[1] } };
    Sonido.suena('disparo-vida'); f.poner(f.anim.disparar ? 'disparar' : 'atacar'); await aviso(f, 'Invoca ' + nom, j); const n = await Sala.invocar({ id, f: l[0], c: l[1], bando, vida: vida || k.vida, dano: dano || k.dano, arm: k.armadura }); n.tope = vida || k.vida; n.danoBase = dano || k.dano; await Registro.guardar(j);
  }
}
async function finDeTurno(bando) { await invocadores(bando); for (const f of [...Sala.figuras]) if (f.bando === bando && f.id === 'golem-de-tierra' && f.vida < tope(f)) { await aviso(f, 'Se cura 1'); curar(f, 1); await Reloj.espera(300); } }

/* ---------- un golpe completo = una sola ficha ---------- */
async function ataca(a, b) {
  const lejos = !cerca(a, b), j = { tipo: lejos ? 'disparo' : 'golpe', a: Registro.foto(a), b: Registro.foto(b), de: { f: a.f, c: a.c }, a2: { f: b.f, c: b.c } };
  Sala.senalar(j.de, j.a2, Registro.COLOR[a.bando]); Registro.contar(j); await Reloj.espera(420); Sala.senalar();
  j.rb = await pega(a, b, lejos, j); Registro.contar(j);
  if (j.rb.muere) await muere(b, a, j);
  else if (!lejos && b.dano) { await Reloj.espera(180); Sonido.suena('contra'); await Sala.habilidad(b, 'Contraataca'); j.ra = await pega(b, a, false, j); Registro.contar(j); if (j.ra.muere) await muere(a, b, j); }
  await Reloj.espera(250); await Registro.guardar(j); if ([...Sala.figuras].some(f => f.heroe && f.bando === 'yo' && f.vida <= 10)) Sonido.suena('poca-vida');
}
async function camina(a, cam) { const j = { tipo: 'mover', a: Registro.foto(a), de: { f: a.f, c: a.c }, a2: cam[cam.length - 1] }; Registro.contar(j); await Sala.caminar(a, cam); await Registro.guardar(j); }
const nace = (id, f, c, bando) => { const k = POR['criatura-' + id]; return Sala.crearFigura({ id, f, c, bando, vida: k.vida, dano: k.dano, arm: k.armadura }); };

/* ---------- jugar cartas ---------- */
const efecto = c => { let m = /^(\d+) de daño$/.exec(c.texto); if (m) return { dano: +m[1] }; m = /^Cura (\d+)$/.exec(c.texto); return m ? { cura: +m[1] } : null; };
const vale = (c, f, k, bando = 'yo') => { const u = en(f, k), e = efecto(c); if (c.tipo === 'criatura') return f === (bando === 'yo' ? 5 : 1) && !u; return !!(u && e && (e.dano ? u.bando !== bando : u.bando === bando)); };
// la carta se enseña en grande, vuela a su casilla y se convierte en figura o en efecto
async function jugar(c, f, k, bando, el, x0, y0, s0) {
  const caja = $('#jugada').getBoundingClientRect(), W = 192, H = 320; $('#jugada').append(el); el.style.zIndex = ''; el.classList.remove('tomada', 'en-mano'); const esc = Math.min(1, caja.height * .6 / H), w0 = parseFloat(getComputedStyle(el).width), base = W * esc / w0;
  const cx = caja.width / 2, cy = caja.height * .5, h0 = w0 * 80 / 48, pon = (x, y, s, r, g) => { el.style.transform = `translate(${x - w0 / 2}px,${y - h0 / 2}px) scale(${s}) rotate(${r}deg)`; el.style.setProperty('--vuelta', g + 'deg'); }, giro = bando === 'yo' ? 0 : 180; el.style.transformOrigin = '50% 50%';
  let viva = true; (function late() { if (viva) { el.animar(Reloj.t); setTimeout(late, 100); } })(); Sonido.suena('carta-mostrar'); Sala.marcas.set(f + ',' + k, c.tipo === 'criatura' ? 'colocar' : 'atacar');
  const b = en(f, k), a = c.tipo === 'criatura' ? { id: c.id.slice(9), bando, nombre: c.nombre } : { carta: c, bando, nombre: c.nombre }, h = [...Sala.figuras].find(q => q.heroe && q.bando === bando), j = { tipo: c.tipo === 'criatura' ? 'invocar' : 'objeto', a, b: b && Registro.foto(b), de: b ? { f: h.f, c: h.c } : { f, c: k }, a2: { f, c: k } };
  Registro.contar(j); await Reloj.anim(380, z => pon(x0 + (cx - x0) * z, y0 + (cy - y0) * z, s0 + (base - s0) * z, 0, giro * (1 - z)), Curva.sale); await Reloj.anim(bando === 'yo' ? 700 : 1300, z => el.inclinar(Math.sin(z * 5) * 5, Math.sin(z * 6.28) * 13));
  const p = Motor.aPantalla(Sala.X(k), .3, Sala.Z(f)); await Reloj.anim(330, z => { pon(cx + (p.x - cx) * z, cy + (p.y - cy) * z, base * (1 - .75 * z), 8 * z, 0); el.style.opacity = z > .8 ? (1 - z) * 5 : 1; }, Curva.entra); viva = false; el.remove(); Sala.marcas.clear();
  if (c.tipo === 'criatura') await Sala.invocar({ id: a.id, f, c: k, bando, vida: c.vida, dano: c.dano, arm: c.armadura });
  else {
    const e = efecto(c), v = b.vida, r = b.arm;
    if (e.dano) { Sala.senalar(j.de, j.a2, Registro.COLOR[bando]); Sonido.suena('impulso'); await Motor.disparo(h.centro, b.centro, ['#ffd34a', '#ff7a1a', '#ff3b1a']); Sala.senalar(); Sonido.suena('impacto'); const m = await Sala.recibir(b, e.dano, 0); j.rb = { arm: r - b.arm, vida: v - b.vida, muere: m }; Registro.contar(j); if (m) await muere(b, null, j); }
    else { b.vida = Math.min(b.heroe ? 30 : POR['criatura-' + b.id].vida, b.vida + e.cura); j.rb = { cura: b.vida - v }; Sonido.suena('cura'); Motor.estallido(b.centro, ['#7dff8a', '#d8ffd8', '#ffffff'], 26); Sala.numero(b.centro, '+' + (b.vida - v), 'bien'); Registro.contar(j); }
    aBasura(bando, c); Sonido.suena('carta-basura');
  }
  await Reloj.espera(250); await Registro.guardar(j);
}
const casilla = p => { const r = $('#lienzo').getBoundingClientRect(), q = Motor.alSuelo(p.x - r.left, p.y - r.top); return [Math.round(q.z + 3), Math.round(q.x + 2)]; };
function alumbrar(c) {
  limpiar(); if (!c) return ayuda(); if (!libre()) { ayuda(c.nombre); return ofrece(c); } if (c.costo > B.yo.oro) { ayuda(`${c.nombre} cuesta ${c.costo} de oro y tienes ${B.yo.oro}.`); return ofrece(c); }
  let n = 0; for (let f = 0; f < 7; f++) for (let k = 0; k < 5; k++) if (vale(c, f, k)) { Sala.marcas.set(f + ',' + k, c.tipo === 'criatura' || efecto(c).cura ? 'colocar' : 'atacar'); n++; } ayuda(n ? c.nombre + (c.tipo === 'criatura' ? ': ponla en tu fila azul.' : ': elige un objetivo.') : 'Ahora no hay dónde usar ' + c.nombre + '.'); ofrece(c);
}
let bajo = null; function apunta(p) { if (bajo) { if (Sala.marcas.has(bajo[0])) Sala.marcas.set(...bajo); bajo = null; } if (!p) return; const k = casilla(p).join(), m = Sala.marcas.get(k); if (m) { bajo = [k, m]; Sala.marcas.set(k, 'elegida'); } }
function usar(o, f, k) {
  if (!libre() || !vale(o.carta, f, k)) return false; if (o.carta.costo > B.yo.oro) { Sonido.suena('error'); return false; }
  haz('yo', { t: 'jugar', c: o.carta.id, f, k }, o); return true;
}

/* ---------- basura: la pila a la derecha de tu héroe ---------- */
const enBasura = p => { const [f, c] = casilla(p), d = f === 6 && c === 3; $('#t-basura').classList.toggle('abre', d); return d; };
const tirar = o => { $('#t-basura').classList.remove('abre'); if (libre()) haz('yo', { t: 'tirar', c: o.carta.id }, o); };
async function aLaPila(b, c, el, x0, y0, s0) {
  const w = parseFloat(getComputedStyle(el).width) || 192, h = w * 80 / 48, p = Motor.aPantalla(1, .2, b === 'yo' ? 3 : -3), s1 = p.k * .6 / w; $('#jugada').append(el); el.classList.remove('tomada', 'en-mano', 'caro'); el.style.zIndex = ''; el.style.transformOrigin = '50% 50%';
  await Reloj.anim(320, k => { el.style.transform = `translate(${x0 + (p.x - x0) * k - w / 2}px,${y0 + (p.y - y0) * k - 40 * Math.sin(k * Math.PI) - h / 2}px) scale(${s0 + (s1 - s0) * k}) rotate(${Math.sin(k * 3.14) * 25}deg)`; }, Curva.suave);
  aBasura(b, c); Sonido.suena('carta-basura'); setTimeout(() => el.remove(), 90);
}

/* ---------- las acciones: lo único que cambia la partida ---------- */
async function haz(b, a, o, deFuera) {
  const n = P.acciones.length, x = { s: sillaDe(b), a }, q = B[b], F = f => b === 'yo' ? f : 6 - f, p = partida; P.acciones.push(x); azar = dado(P.semilla ^ Math.imul(n + 1, 0x9E3779B1)); if (!deFuera && P.red) P.red.accion(n, x); if (P.modo === 'tutorial') setTimeout(() => Tutorial.hizo(b, a.t));
  // la carta sale de la mano que se ve (la mía) o del marcador de quien juega
  const saca = async () => { const z = $('#jugada').getBoundingClientRect(); if (conMano(b)) { o = o || mano.cartas.find(m => m.carta.id === a.c); const e = o.el.getBoundingClientRect(); o.el.classList.remove('caro'); mano.sacar(o); return [o.el, e.left + e.width / 2 - z.left, e.top + e.height / 2 - z.top, o.s * mano.ancho / mano.nat]; } const i = q.mano.findIndex(c => c.id === a.c); q.mano.splice(i, 1); const r = $('#' + b).getBoundingClientRect(); return [await Carta3D.crear(POR[a.c], 192), r.left + r.width / 2 - z.left, r.top + r.height / 2 - z.top, .2]; };
  if (a.t === 'jugar') return solo(async () => { q.oro -= POR[a.c].costo; const d = await saca(); estados(); await jugar(POR[a.c], F(a.f), a.k, b, ...d); });
  if (a.t === 'tirar') return solo(async () => { await aLaPila(b, POR[a.c], ...await saca()); });
  if (a.t === 'mover') { const u = en(F(a.f), a.c); return solo(async () => { u.cansada = true; await camina(u, a.cam.map(w => ({ f: F(w.f), c: w.c }))); }); }
  if (a.t === 'atacar') { const u = en(F(a.f), a.c), v = en(F(a.a), a.b); return solo(async () => { u.cansada = true; await ataca(u, v); }); }
  if (a.t === 'robar') return solo(async () => { q.oro -= COSTO_ROBAR; const c = await sacar(b); if (c) { if (conMano(b)) await aMano(c); else { q.mano.push(c); Sonido.suena('carta-robar', .6); await Reloj.espera(200); } } });
  if (a.t === 'pasar') return solo(async () => {
    const sigue = () => !caida && p === partida; await finDeTurno(b); if (!sigue()) return; empiezaTurno(otro(b)); if (!solita()) return;
    await Reloj.espera(700); await maquina(p); if (!sigue()) return; await finDeTurno('rival'); if (sigue()) empiezaTurno('yo');
  });
}
// ¿puede hacerse esa acción? Lo que llega de la red se revisa con las mismas reglas
function legal(b, a) {
  if (b !== turno || !a) return false; const q = B[b], F = f => b === 'yo' ? f : 6 - f, en_ = id => conMano(b) ? mano.cartas.some(m => m.carta.id === id) : q.mano.some(c => c.id === id), c = Object.hasOwn(POR, a.c) && POR[a.c], u = a.f != null && en(F(a.f), a.t === 'jugar' ? a.k : a.c), mio = u && u.bando === b && !u.heroe && !u.cansada;
  if (a.t === 'pasar') return true; if (a.t === 'robar') return q.oro >= COSTO_ROBAR && (conMano(b) ? mano.cartas.length : q.mano.length) < MANO; if (a.t === 'tirar') return !!c && en_(a.c);
  if (a.t === 'jugar') return !!c && en_(a.c) && c.costo <= q.oro && a.k >= 0 && a.k < 5 && vale(c, F(a.f), a.k, b);
  if (a.t === 'mover') { const w = Array.isArray(a.cam) && a.cam[a.cam.length - 1]; return !!mio && !!w && a.cam.length <= POR['criatura-' + u.id].velocidad && caminos(u).has(F(w.f) + ',' + w.c); }
  if (a.t === 'atacar') { const v = en(F(a.a), a.b); return !!mio && !!v && blancos(u).includes(v); } return false;
}

/* ---------- carta completa: en la mano o en el tablero ---------- */
const NOMBRE = { criatura: 'Criatura', edificio: 'Edificio', consumible: 'Consumible', trampa: 'Trampa', comun: 'Común', rara: 'Rara', epica: 'Épica', legendaria: 'Legendaria', 'poco-comun': 'Poco común' };
function ofrece(c, u) { mirable = [c, u]; $('#b-ver').hidden = false; }
let latido = 0; function cerrarVer() { clearInterval(latido); $('#ver').classList.remove('ve'); $('#ver').replaceChildren(); }
async function verCarta(c, u) {
  cerrarVer(); const caja = $('#ver'), m = $('main').getBoundingClientRect(), v = m.width <= 600, alto = v ? m.height * .52 : m.height - 36, el = await Carta3D.crear(c, Math.round(Math.min(alto * .6, v ? m.width * .7 : m.width * .4, 330))), p = document.createElement('div'); p.className = 'panel';
  const dato = (i, n, base, ya) => `<div><i class="que ${i}"></i><dt>${n}</dt><dd class="${ya == null || ya === base ? '' : ya < base ? 'baja' : 'sube'}">${ya == null || ya === base ? base : ya + ' de ' + base}</dd></div>`, vivo = c.vida != null;
  p.innerHTML = `<h2>${c.nombre}</h2><p class="sub">${NOMBRE[c.tipo] || c.tipo}, ${(NOMBRE[c.rareza] || c.rareza).toLowerCase()}${u ? (u.bando === 'yo' ? '. Es tuya' : '. Es del rival') : ''}</p><dl>${dato('i-oro', 'Costo', c.costo)}${vivo ? dato('i-vida', 'Vida', (u && u.tope) || c.vida, u && u.vida) : ''}${vivo && c.dano != null ? dato('i-dano', 'Daño', (u && u.danoBase) || c.dano, u && u.dano) + dato('i-arm', 'Armadura', c.armadura || 0, u && u.arm) + dato('i-vel', 'Velocidad', c.velocidad || 0) + dato('i-alc', 'Alcance', c.alcance || 0) : ''}</dl><h3>${vivo ? 'Habilidad' : 'Efecto'}</h3><p class="texto">${c.texto || 'No tiene habilidad.'}</p><button>Cerrar</button>`;
  caja.replaceChildren(el, p); caja.classList.add('ve'); Sonido.suena('carta-tomar'); latido = setInterval(() => el.animar(Reloj.t), 100); caja.tabIndex = -1; caja.focus({ preventScroll: true });
}
$('#ver').onclick = e => { if (!e.target.closest('.c3,.panel') || e.target.closest('button')) cerrarVer(); }; addEventListener('keydown', e => e.key === 'Escape' && cerrarVer());
$('#b-ver').onclick = () => mirable && verCarta(...mirable);
const mira = e => { const [f, c] = casilla({ x: e.clientX, y: e.clientY }), u = en(f, c); if (u && !u.heroe) { sinClic = Date.now() + 700; verCarta(POR['criatura-' + u.id], u); } };
let sinClic = 0, largo = 0, ini = null; $('#lienzo').oncontextmenu = e => { e.preventDefault(); clearTimeout(largo); if (Date.now() > sinClic) mira(e); };
$('#lienzo').onpointerdown = e => { if (e.button) return; ini = e; clearTimeout(largo); largo = setTimeout(() => mira(e), 430); }; $('#lienzo').onpointermove = e => ini && Math.hypot(e.clientX - ini.clientX, e.clientY - ini.clientY) > 8 && clearTimeout(largo); addEventListener('pointerup', () => { clearTimeout(largo); if (sinClic > Date.now()) sinClic = Date.now() + 350; });

/* ---------- tocar el tablero ---------- */
$('#lienzo').onclick = ev => {
  if (Date.now() < sinClic) return; const [f, c] = casilla({ x: ev.clientX, y: ev.clientY }), u = en(f, c), m = Sala.marcas.get(f + ',' + c);
  if (mano.elegida) { const o = mano.elegida; if (f === 6 && c === 3) return tirar(o); if (usar(o, f, c)) return; mano.elegida = null; alumbrar(null); return; }
  if (f === 6 && c === 1) return robar(); if ((f === 6 || f === 0) && c === 3) { const q = B[f ? 'yo' : 'rival'].basura; return q.length ? verCarta(q[q.length - 1]) : f && dice('Arrastra aquí la carta que quieras eliminar.'); }
  if (ocupado) return;
  if (sel && m === 'mover') { const a = sel; return haz('yo', { t: 'mover', f: a.f, c: a.c, cam: a.pasos.get(f + ',' + c) }); } if (sel && m === 'atacar') { const a = sel; return haz('yo', { t: 'atacar', f: a.f, c: a.c, a: u.f, b: u.c }); }
  limpiar(); ayuda(); if (!u || u.heroe) return; const k = POR['criatura-' + u.id]; if (u.bando !== 'yo' || P.modo === 'ver') return verCarta(k, u); Sonido.suena('boton');
  if (turno !== 'yo' || u.cansada) { ayuda(k.nombre + (turno === 'yo' ? ': ya actuó o acaba de llegar.' : '')); return ofrece(k, u); }
  sel = u; Sala.marcas.set(f + ',' + c, 'elegida'); sel.pasos = caminos(u); sel.pasos.forEach((v, w) => v.length && Sala.marcas.set(w, 'mover')); blancos(u).forEach(e => Sala.marcas.set(donde(e), 'atacar')); ayuda(k.nombre + ': dorado mueve, rojo ataca.'); ofrece(k, u);
};
function caminos(u) { const vis = new Map([[donde(u), []]]), cola = [[u.f, u.c]], v = POR['criatura-' + u.id].velocidad; while (cola.length) { const [y, x] = cola.shift(), cam = vis.get(y + ',' + x); if (cam.length >= v) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const F = y + a, C = x + b, w = F + ',' + C; if (F < 1 || F > 5 || C < 0 || C > 4 || vis.has(w) || en(F, C)) continue; vis.set(w, [...cam, { f: F, c: C }]); cola.push([F, C]); } } return vis; }
const blancos = u => [...Sala.figuras].filter(e => e.bando !== u.bando && e.vida > 0 && dist(u, e) <= POR['criatura-' + u.id].alcance);

/* ---------- turnos ---------- */
function empiezaTurno(b) { turno = b; const q = B[b]; q.n++; q.oro = q.max = Math.min(MAX_ORO, 1 + q.n); seg = TURNO; Sala.figuras.forEach(f => { if (f.bando === b) f.cansada = false; }); reloj(); anuncia(P.modo === 'ver' ? 'Turno de ' + nombreDe(b) : b === 'yo' ? 'Tu turno' : 'Turno del rival', b); Sonido.suena(b === 'yo' ? 'oro' : 'turno'); estados(); }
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
  rinde(s) { if (fin) return; P.cola.length = 0; P.rendido = true; caida = bandoDe(s); if (!ocupado) final(); }
};
// La máquina: juega con las mismas reglas y sin ver tu mano. Primero cartas, luego criaturas, y roba si le sobra oro
async function maquina(p) {
  const q = B.rival, sigue = () => !caida && p === partida;
  for (let i = 0; i < 6 && sigue(); i++) {
    const ops = []; q.mano.forEach(c => { if (c.costo > q.oro) return; const e = efecto(c); for (let f = 0; f < 7; f++) for (let k = 0; k < 5; k++) if (vale(c, f, k, 'rival')) { const u = en(f, k); let v; if (c.tipo === 'criatura') v = 3 + c.costo - Math.abs(k - 2) * .1 + Math.random(); else if (e.dano) v = u.heroe ? (u.vida <= e.dano ? 99 : .5) : u.vida + (u.arm || 0) <= e.dano ? 5 + POR['criatura-' + u.id].costo : 1; else v = tope(u) - u.vida >= e.cura ? 3 : -1; ops.push([v, c, f, k]); } });
    if (P.nivel === 'facil') { if (i && Math.random() < .55) break; ops.forEach(o => o[0] += Math.random() * 5); } if (P.modo === 'tutorial' && i) break;
    ops.sort((a, b) => b[0] - a[0]); if (!ops.length || ops[0][0] < 1.5) break; const [, c, f, k] = ops[0]; q.oro -= c.costo; q.mano.splice(q.mano.indexOf(c), 1); estados();
    const el = await Carta3D.crear(c, 192), r = $('#rival').getBoundingClientRect(), z = $('#jugada').getBoundingClientRect(); await jugar(c, f, k, 'rival', el, r.left + r.width / 2 - z.left, r.top + r.height / 2 - z.top, .2); if (sigue()) await Reloj.espera(250);
  }
  const meta = heroe('yo');
  for (const u of [...Sala.figuras].filter(x => x.bando === 'rival' && !x.heroe && !x.cansada).sort((a, b) => b.f - a.f)) {
    if (!sigue()) return; if (!Sala.figuras.has(u) || u.vida <= 0) continue; const o = blancos(u).sort((a, b) => (b.heroe && b.vida <= u.dano ? 99 : 0) - (a.heroe && a.vida <= u.dano ? 99 : 0) || (a.vida + (a.arm || 0) <= u.dano ? 0 : 1) - (b.vida + (b.arm || 0) <= u.dano ? 0 : 1) || (b.heroe ? 1 : 0) - (a.heroe ? 1 : 0) || a.vida - b.vida)[0];
    if (P.nivel === 'facil' && Math.random() < .3) continue; u.cansada = true; if (o) { await ataca(u, o); if (o.vida <= 0 && Math.random() < .35) Stickers.mostrar($('#rival'), Motor.uno(['risa', 'rey', 'baile'])); }
    else { const s = [...caminos(u)].filter(([, v]) => v.length).map(([, v]) => [dist(v[v.length - 1], meta), v.length, v]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]; if (s && s[0] < dist(u, meta)) await camina(u, s[2]); }
    estados(); await Reloj.espera(180);
  }
  while (sigue() && q.oro >= COSTO_ROBAR && q.mano.length < 6) { q.oro -= COSTO_ROBAR; const c = await sacar('rival'); if (!c) break; q.mano.push(c); Sonido.suena('carta-robar', .6); estados(); await Reloj.espera(260); }
}
async function empezar(op) {
  const p = ++partida; caida = null; fin = false; ocupado = true; turno = ''; B = nuevo(); seg = TURNO; const viejas = op.acciones || [];
  P = { ...op, op, acciones: [], cola: [...viejas], aldia: viejas.length > 0, silla: op.silla || 0, primero: op.primero || 0 }; if (solita()) P.semilla = Math.floor(Math.random() * 2 ** 32); azar = dado(P.semilla);
  Menu.fuera(); document.body.dataset.modo = P.modo; $('#aldia').hidden = !(Reloj.rapido = P.aldia); Sonido.calla = P.aldia; Juego.conexion(''); Juego.ojos(0); for (const b of ['yo', 'rival']) $('#' + b + ' span').textContent = b === 'yo' && P.modo !== 'ver' ? 'Tú' : nombreDe(b); reloj();
  Reloj.velocidad = 90; if (enCurso) await enCurso.catch(() => {}); if (p !== partida) return; caida = P.rendido ? caida : null; B = nuevo();   // deja acabar lo que quedara a medias de la partida anterior
  $('#final').classList.remove('ve'); Reloj.velocidad = ritmo(); Sala.figuras.clear(); limpiar(); ayuda(); Registro.limpiar(); mano.cartas.splice(0).forEach(o => o.el.remove()); mano.encima = -1; mano.elegida = null; $('#jugada').replaceChildren();
  for (const b of ['yo', 'rival']) { const s = sillaDe(b), l = P.mazos[s].map(i => POR[i]); if (P.modo !== 'tutorial') { baraja(l, dado(P.semilla + s + 1)); const i = l.findIndex(c => c.tipo === 'criatura' && c.costo <= 2); if (i >= 0) l.push(l.splice(i, 1)[0]); } B[b].mazo = l; } [1, 3].forEach(i => { Sala.pilas[i].n = 0; Sala.ponerCara(i); });
  await Sala.crearFigura({ heroe: 'huntress', f: 6, c: 2, bando: 'yo', vida: 30, dano: 1, arm: 0 }); await Sala.crearFigura({ heroe: 'mage', f: 0, c: 2, bando: 'rival', vida: 30, dano: 1, arm: 0 }); if (p !== partida) return; tension(); estados();
  for (let i = 0; i < 5; i++) { B.rival.mano.push(B.rival.mazo.pop()); const c = B.yo.mazo.pop(); if (conMano('yo')) await aMano(c); else B.yo.mano.push(c); if (p !== partida) return; estados(); await Reloj.espera(130); if (p !== partida) return; }
  ocupado = false; if (caida) return final(); empiezaTurno(bandoDe(P.primero)); if (P.modo === 'tutorial') Tutorial.empezar(); consume(); if (P.aldia && !P.cola.length) consume();
}
function final() {
  if (fin) return; fin = true; Reloj.rapido = false; const g = caida === 'rival', ver = P.modo === 'ver'; Sonido.calla = false; $('#aldia').hidden = true; Juego.conexion(''); Tutorial.fin(); estados(); limpiar(); Sonido.suena(g || ver ? 'victoria' : 'derrota'); if (solita()) Stickers.mostrar($('#rival'), g ? 'caigo' : 'risa');
  $('#final h1').textContent = ver ? 'Ganó ' + nombreDe(otro(caida)) : g ? '¡Ganaste!' : 'Perdiste'; $('#final p').textContent = P.rendido ? (g || ver ? nombreDe(caida) + ' dejó la partida.' : 'Dejaste la partida.') : ver ? `El héroe de ${nombreDe(caida)} cayó en el turno ${B[caida].n}.` : g ? 'El héroe rival cayó en tu turno ' + B.yo.n + '.' : 'Tu héroe cayó en el turno ' + B.rival.n + '.';
  $('#b-otra').hidden = P.modo !== 'bot'; $('#final').classList.add('ve'); if (P.red) P.red.acaba(); if (P.modo === 'red') Identidad.anota(g ? 'victoria' : 'derrota');
}
function salir() { partida++; Reloj.rapido = false; fin = true; ocupado = false; Reloj.velocidad = 1; Sonido.calla = false; Tutorial.fin(); $('#final').classList.remove('ve'); $('#ajustes').classList.remove('ve'); cerrarVer(); const r = P.red; P.red = null; if (r) r.cierra(); else Mesa.estado({ estado: 'menu' }); Menu.abre(); }
$('#b-salir').onclick = salir; $('#b-menu').onclick = () => { if (P.modo === 'red' && !fin) { P.red.rendir(); Juego.rinde(P.silla); $('#ajustes').classList.remove('ve'); } else salir(); };

/* ---------- stickers ---------- */
let enfria = 0; const cierraCaja = () => { $('#caja').classList.remove('ve'); $('#caja .lista').querySelectorAll('canvas').forEach(c => c.parar()); $('#caja .lista').replaceChildren(); };
$('#b-sticker').onclick = async () => { if ($('#caja').classList.contains('ve')) return cierraCaja(); $('#caja').classList.add('ve'); const l = $('#caja .lista'); for (const id in Stickers.L) { const b = document.createElement('button'); b.setAttribute('aria-label', Stickers.L[id][8]); b.append(await Stickers.dibujo(id, 58)); b.onclick = () => { cierraCaja(); if (Date.now() < enfria) return; enfria = Date.now() + 2500; Stickers.mostrar($('#yo'), id); P.red && P.red.sticker(id); if (Math.random() < .6) solita() && setTimeout(() => !fin && Stickers.mostrar($('#rival'), Motor.uno({ risa: ['enojo', 'llora'], llora: ['risa', 'baile'], enojo: ['risa', 'susto'], caigo: ['rey', 'risa'] }[id] || Object.keys(Stickers.L))), 1300 + Math.random() * 1200); }; l.append(b); } };
$('#b-mudo').onclick = e => { Stickers.mudo = !Stickers.mudo; e.target.textContent = Stickers.mudo ? 'Rival silenciado' : 'Silenciar al rival'; e.target.setAttribute('aria-pressed', Stickers.mudo); };
addEventListener('pointerdown', e => $('#caja').classList.contains('ve') && !e.target.closest('#caja,#b-sticker') && cierraCaja());

/* ---------- ajustes ---------- */
document.addEventListener('click', e => e.target.closest('button') && !e.target.closest('.ficha,#ver,#caja') && Sonido.suena('boton'));
function abreAjustes() { const j = !Motor.pausa; $('#b-menu').hidden = !j; $('#b-menu').textContent = P.modo === 'red' && !fin ? 'Rendirse' : P.modo === 'ver' ? 'Dejar de mirar' : 'Salir al menú'; $('#b-vuelve').textContent = j ? 'Volver al juego' : 'Listo'; $('#ajustes').classList.add('ve'); }
$('#b-ajustes').onclick = abreAjustes; $('#ajustes').onclick = e => (e.target === $('#ajustes') || e.target.closest('.cierra')) && $('#ajustes').classList.remove('ve');
$('#bioma').onchange = async e => { document.body.dataset.bioma = e.target.value; await Sala.ambientar(bioma = e.target.value); tension(); }; $('#calidad').onchange = e => Motor.calidad = e.target.value;
const ponVol = () => { $('#v-mu').value = Sonido.volMusica; $('#v-fx').value = Sonido.efectos; for (const [i, n, s] of [['#s-mu', 'Música', Sonido.silMusica], ['#s-fx', 'Efectos', Sonido.silEfectos]]) { $(i).textContent = s ? 'No' : 'Sí'; $(i).setAttribute('aria-label', n + ': ' + $(i).textContent); } };
$('#v-mu').oninput = e => Sonido.volMusica = +e.target.value; $('#v-fx').oninput = e => Sonido.efectos = +e.target.value; $('#v-fx').onchange = () => Sonido.suena('impacto'); $('#s-mu').onclick = () => { Sonido.silMusica = !Sonido.silMusica; ponVol(); }; $('#s-fx').onclick = () => { Sonido.silEfectos = !Sonido.silEfectos; ponVol(); };
function zona() {
  const m = $('main').getBoundingClientRect(), v = m.width <= 600, bajito = m.height < 450; mano.ancho = v ? 72 : bajito ? 68 : Math.round(Math.max(84, Math.min(130, m.height * .163))); mano.alto = mano.ancho * 80 / 48; mano.op.asoma = mano.alto + 9; Sala.sinLados = v; mano.op.grande = Math.min(v || bajito ? 2.2 : 1.75, (m.height - 20) / mano.alto, v ? 2.1 : 9); Sala.escalaNum = v ? .95 : bajito ? .92 : .86; mano.op.max = v ? 999 : m.width - (bajito ? 310 : 500);
  const lados = m.width <= 900 ? [150, 130] : [196, 180], y0 = v ? 70 : 4; Motor.encuadre(v ? { x0: -2.75, x1: 2.75, z0: -4, z1: 3.62, y1: 1.05, y0: -.1 } : { x0: -4.05, x1: 4.05, z0: -4, z1: 3.62, y1: 1.05, y0: -.1 }, v ? { x: 4, y: y0, w: m.width - 8, h: m.height - y0 - mano.alto - 98 } : { x: lados[0], y: y0, w: m.width - lados[0] - lados[1], h: m.height - y0 - mano.alto - 14 });
  requestAnimationFrame(() => requestAnimationFrame(() => { for (const [i, x] of [['#t-mazo', -1], ['#t-basura', 1]]) { const p = Motor.aPantalla(x + .02, .2, 3.36); $(i).style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`; } }));
}
(async () => {
  CARTAS = (await (await fetch((EN_WEB ? '' : '../') + 'datos/cartas.json?v=1')).json()).cartas; CARTAS.forEach(c => { c.texto = (c.texto || '').replace(/(\d+) XP/g, '$1 de oro').replace(/\bXP\b/g, 'oro'); POR[c.id] = c; }); Carta3D.ruta('assets/'); Sonido.ruta('assets/'); await document.fonts.load('16px PixCarta'); Sala.sonido = Sonido.evento;
  Registro.iniciar($('#tira'), null, POR, 'assets/'); mano = new Mano($('#mano'), { asoma: 100, grande: 1.75, elegir: alumbrar, ver: c => verCarta(c), apunta, enBasura, tirar, soltar: (o, p) => usar(o, ...casilla(p)) });
  await Sala.iniciar($('#lienzo'), $('#capa'), { ruta: 'assets/', dorso: await Carta3D.dorso() }); Sala.pilas.forEach(p => p.n = 0); zona(); addEventListener('resize', zona); ponVol(); reloj(); Stickers.dibujo('risa', 40).then(c => { $('#b-sticker').append(c); setTimeout(c.parar, 200); });
  Mazos.iniciar(); Menu.listo();
})().catch(e => { document.body.prepend(Object.assign(document.createElement('pre'), { textContent: 'Error: ' + e.stack })); });
Menu.iniciar();
