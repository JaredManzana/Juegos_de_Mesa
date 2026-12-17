/* Lo que se ve: tablero, paneles, ventanas, animaciones y sonidos. */
(() => {
const R = window.Reglas, C = R.CASILLAS, G = R.GRUPOS;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const espera = ms => new Promise(r => setTimeout(r, document.hidden ? 0 : ms));
const COLORES = ['#e5483f', '#2f6fdc', '#f08a1c', '#ece8dc', '#8e5bd6', '#2fae74', '#f2c511', '#ee5fa7'];
const FICHAS = [['warrior', 'Guerrero'], ['mage', 'Mago'], ['rogue', 'Pícaro'], ['huntress', 'Cazadora'], ['cleric', 'Clériga'], ['duelist', 'Duelista'], ['rat', 'Rata'], ['gnoll', 'Gnoll']];
const art = (n, cls = '') => n.startsWith('m_')
  ? `<i class="${cls}" style="background-image:url(img/${n}.png?v=1)"></i>`
  : `<img class="${cls}" src="img/${n}.png?v=1" alt="">`;
const oro = n => `<img src="img/oro.png?v=1" alt="oro" style="width:1em;height:1em;vertical-align:-.1em">${n}`;

/* la carta de una casilla, como se ve en la mano y en las escenas */
function naipe(sq, o = {}) {
  const c = C[sq], p = o.v && o.v.props[sq];
  const edif = p && p.h ? (p.h === 5 ? `<img src="img/castillo${o.col}.png?v=1" alt="castillo">` : Array(p.h).fill(`<img src="img/puesto${o.col}.png?v=1" alt="puesto">`).join('')) : '';
  return `<span class="naipe ${p && p.m ? 'hip' : ''}" style="--g:${c.g != null ? G[c.g].col : '#6b5340'}"><span class="cab">${c.g != null ? G[c.g].n : c.t === 'portal' ? 'Portal' : c.t === 'serv' ? 'Servicio' : 'Casilla'}</span>${art(c.arte, 'dib')}<b>${c.c}</b><span class="pie">${o.pie || ''}</span>${edif ? `<span class="edif">${edif}</span>` : ''}</span>`;
}

/* ---------- música de fondo (canciones de los Pixel Dungeon) ---------- */
const PISTAS = [['pueblo', 'Pueblo'], ['tema', 'Tema de la mazmorra'], ['ciudad', 'Ciudad enana'], ['cloacas', 'Cloacas'], ['salones', 'Salones demoníacos']];
let musica = null, suena = '', conMusica = localStorage.getItem('dm-musica') !== 'no', pista = localStorage.getItem('dm-pista') || 'pueblo', tocado = false;
function ambiente() {
  if (!tocado) return;
  if (!musica) { musica = new Audio(); musica.loop = true }
  const enJuego = document.body.classList.contains('ingame');
  const quiere = !enJuego ? 'tema' : V && V.fase !== 'fin' && (V.subasta || V.deudas.length) ? 'tension' : pista;
  if (!conMusica || mudo || document.hidden) { musica.pause(); return }
  if (quiere !== suena) { suena = quiere; musica.src = 'mus/' + quiere + '.mp3?v=1'; musica.volume = .28 }
  if (musica.paused) musica.play().catch(() => {});
}
addEventListener('pointerdown', () => { tocado = true; ambiente() }, true);
document.addEventListener('visibilitychange', ambiente);
setInterval(ambiente, 800);

/* ---------- sonido: grabaciones de la biblioteca ---------- */
let ac = null, mudo = localStorage.getItem('dm-mute') === 'true';
const buf = {};
const SONIDOS = ['paso', 'moneda', 'comprar', 'puesto', 'castillo', 'carta', 'cofre', 'carcel', 'libre', 'golpe', 'martillo', 'turno', 'apura', 'gana', 'quiebra', 'hipoteca', 'clic', 'portal', 'dado'];
function audio() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ac = new A();
    for (const n of SONIDOS) fetch('snd/' + n + '.mp3?v=1').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b, x => buf[n] = x, () => {})).catch(() => {});
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function son(n, vol = .5, tono = 1) {
  if (mudo || !audio() || !buf[n] || document.hidden) return;
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf[n]; s.playbackRate.value = tono; g.gain.value = vol;
  s.connect(g).connect(ac.destination); s.start();
}
addEventListener('pointerdown', () => audio(), { once: true });
function vibra(p) { if (navigator.vibrate && navigator.userActivation?.hasBeenActive) try { navigator.vibrate(p) } catch (e) {} }

/* ---------- pantalla completa (se fuerza en celular) ---------- */
const movil = matchMedia('(pointer:coarse)').matches;
let salioAdrede = false;
const completa = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
async function ponCompleta() {
  const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!f) return false;
  try { await f.call(el, { navigationUI: 'hide' }); try { await screen.orientation.lock('landscape') } catch (e) {} return true } catch (e) { return false }
}
addEventListener('click', e => {
  if (movil && !salioAdrede && !completa() && !e.target.closest('input,select,textarea,a[href],#bFull')) ponCompleta();
}, true);

/* ---------- tablero ---------- */
const lugar = i => i <= 10 ? [10 - i, 10] : i < 20 ? [0, 10 - (i - 10)] : i <= 30 ? [i - 20, 0] : [10, i - 30];
const centroDe = i => lugar(i).map(k => (k === 0 ? .75 : k === 10 ? 11.25 : k + 1) / 12 * 100);
let armado = false;
function armaTablero() {
  if (armado) return; armado = true;
  const t = $('#tablero'), centro = $('#centro');
  C.forEach((c, i) => {
    const [x, y] = lugar(i), b = document.createElement('button');
    b.className = 'cas ' + (i % 10 === 0 ? 'esquina' : ['abajo', 'izq', 'arriba', 'der'][i / 10 | 0]);
    b.dataset.sq = i; b.style.gridArea = `${y + 1}/${x + 1}`; b.title = c.n;
    if (c.g != null) b.style.setProperty('--g', G[c.g].col);
    const pie = c.precio ? oro(c.precio) : c.t === 'impuesto' ? oro('−' + c.monto) : c.t === 'salida' ? '+200 ➜' : '';
    b.innerHTML = (c.g != null ? '<span class="banda"></span>' : '') + art(c.arte, 'icono') + `<span class="nom">${c.c}</span><span class="pre">${pie}</span>`;
    t.insertBefore(b, centro);
  });
  const puntos = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const giro = { 1: '', 6: 'rotateY(180deg)', 2: 'rotateY(90deg)', 5: 'rotateY(-90deg)', 3: 'rotateX(90deg)', 4: 'rotateX(-90deg)' };
  for (const id of ['#d1', '#d2']) $(id).innerHTML = [1, 2, 3, 4, 5, 6].map(n =>
    `<div class="cara" style="transform:${giro[n]} translateZ(calc(var(--l)/2))">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => puntos[n].includes(k) ? `<i style="grid-area:${Math.ceil(k / 3)}/${(k - 1) % 3 + 1}"></i>` : '').join('')}</div>`).join('');
}
const CARA = { 1: [0, 0], 6: [0, 180], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0] };
const posDado = n => `rotateX(${CARA[n][0] - 14}deg) rotateY(${CARA[n][1] + 18}deg)`;
function ponDados(d) { if (d) { $('#d1').style.transform = posDado(d[0]); $('#d2').style.transform = posDado(d[1]) } }
async function ruedan(d) {
  son('dado', .7); vibra(30);
  const anim = [$('#d1'), $('#d2')].map((el, k) => {
    const n = d[k]; el.style.transform = posDado(n);
    return el.animate([
      { transform: `translate(${k ? 9 : -9}cqmin,-12cqmin) rotateX(${CARA[n][0] - 720}deg) rotateY(${CARA[n][1] - 540}deg) scale(1.5)` },
      { transform: `translate(0,1cqmin) rotateX(${CARA[n][0] - 60}deg) rotateY(${CARA[n][1] - 30}deg) scale(1)`, offset: .7 },
      { transform: `translate(0,-2cqmin) ${posDado(n)}`, offset: .85 },
      { transform: posDado(n) }
    ], { duration: 850 + k * 90, easing: 'cubic-bezier(.25,.6,.4,1)' });
  });
  /* con reloj y no con «finished»: si la pantalla se duerme, el juego no se traba */
  await espera(1150); anim.forEach(x => x.cancel());
}

/* ---------- fichas ---------- */
let V = null, yo = 0, donde = [], presos = [], idPartida = '', visto = 0;
const cola = []; let ocupado = false, actual = '';
/* solo estas animaciones frenan los botones; una construcción ajena no estorba tu turno */
const FRENAN = ['orden', 'dados', 'mover', 'preso', 'carta', 'turno', 'alquiler', 'compra', 'martillo', 'trato'];
const critico = () => FRENAN.includes(actual) || cola.some(e => FRENAN.includes(e.t));
function lugarFicha(i) {
  const sq = donde[i], juntos = V.players.map((p, j) => j).filter(j => !V.players[j].quebrado && donde[j] === sq);
  const k = juntos.indexOf(i), n = juntos.length, [x, y] = centroDe(sq);
  if (n < 2) return [x, y];
  const col = n > 4 ? 3 : 2, fil = Math.ceil(n / col);
  return [x + ((k % col) - (col - 1) / 2) * 3, y + ((k / col | 0) - (fil - 1) / 2) * 3.6];
}
function fichaEl(i) {
  let f = $('#capa [data-f="' + i + '"]');
  if (!f) {
    f = document.createElement('div'); f.className = 'ficha-t'; f.dataset.f = i;
    f.style.setProperty('--c', V.players[i].color);
    f.innerHTML = window.SPR.html(V.players[i].ficha, 'quieto', { semilla: i });
    $('#capa').appendChild(f);
  }
  return f;
}
function ponFichas() {
  V.players.forEach((p, i) => {
    const f = fichaEl(i); f.hidden = p.quebrado; if (p.quebrado) return;
    const [x, y] = lugarFicha(i); f.style.left = x + '%'; f.style.top = y + '%';
    f.classList.toggle('turno', V.turn === i && V.fase !== 'fin');
    const preso = presos[i];
    if (preso && !f.querySelector(':scope>i')) f.appendChild(document.createElement('i'));
    if (!preso) f.querySelector(':scope>i')?.remove();
    f.classList.toggle('preso', !!preso);
    f.style.zIndex = V.turn === i ? 3 : 1;
  });
}
function polvo(sq, n = 5) {
  if (document.hidden) return;
  const [x, y] = centroDe(sq);
  for (let k = 0; k < n; k++) {
    const d = document.createElement('i'); d.className = 'polvo';
    d.style.left = x + '%'; d.style.top = (y + 2) + '%';
    d.style.setProperty('--x', (Math.random() * 500 - 250) + '%'); d.style.setProperty('--y', (-Math.random() * 260) + '%');
    $('#capa').appendChild(d); setTimeout(() => d.remove(), 520);
  }
}
async function camina(i, de, a, atras) {
  const f = fichaEl(i), pasos = [];
  for (let s = de; s !== a;) { s = (s + (atras ? 39 : 1)) % 40; pasos.push(s) }
  if (!pasos.length) return;
  const corre = () => { f.querySelector('.spr').outerHTML = window.SPR.html(V.players[i].ficha, 'correr', { semilla: 0, voltear: false }) };
  corre(); f.style.zIndex = 4;
  const t = Math.max(110, Math.min(230, 2200 / pasos.length));
  for (const s of pasos) {
    const [x0] = lugarFicha(i); donde[i] = s; const [x, y] = lugarFicha(i);
    const spr = f.querySelector('.spr'); if (x < x0 - .5) spr.style.scale = '-1 1'; else if (x > x0 + .5) spr.style.scale = '1 1';
    f.style.transition = `left ${t}ms linear,top ${t}ms linear`;
    f.style.left = x + '%'; f.style.top = y + '%';
    spr.animate([{ translate: '0 0' }, { translate: '0 -55%', offset: .5 }, { translate: '0 0' }], { duration: t });
    son('paso', .25, .9 + Math.random() * .3);
    await espera(t);
    if (s === 0 && s !== a) polvo(0, 8);
  }
  f.style.transition = '';
  polvo(a, 9);
  f.animate([{ scale: '1.35 .7' }, { scale: '.9 1.15' }, { scale: '1 1' }], { duration: 260, easing: 'ease-out' });
  f.querySelector('.spr').outerHTML = window.SPR.html(V.players[i].ficha, 'quieto', { semilla: i });
}

/* ---------- efectos ---------- */
const fx = () => $('#efectos');
const medio = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] };
const elJug = i => i == null ? $('#centro') : $(`#jugadores [data-j="${i}"]`) || $('#centro');
function pon(cls, x, y, html, ms) {
  const d = document.createElement('div'); d.className = cls; d.style.left = x + 'px'; d.style.top = y + 'px'; d.innerHTML = html || '';
  fx().appendChild(d); setTimeout(() => d.remove(), ms); return d;
}
function monedas(de, a, monto) {
  if (document.hidden) return;
  const [x0, y0] = medio(elJug(de)), [x1, y1] = medio(elJug(a)), n = Math.min(14, 3 + monto / 40 | 0);
  for (let k = 0; k < n; k++) {
    const m = document.createElement('i'); m.className = 'moneda'; fx().appendChild(m);
    const cx = (x0 + x1) / 2 + Math.random() * 120 - 60, cy = Math.min(y0, y1) - 50 - Math.random() * 60;
    m.animate([
      { transform: `translate(${x0 - 10}px,${y0 - 10}px) scale(.4)`, opacity: 0 },
      { transform: `translate(${cx}px,${cy}px) scale(1.4) rotate(180deg)`, opacity: 1, offset: .5 },
      { transform: `translate(${x1 - 10}px,${y1 - 10}px) scale(.8) rotate(360deg)`, opacity: 1 }
    ], { duration: 950, delay: k * 70, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' }).onfinish = () => m.remove();
    setTimeout(() => m.remove(), 2600);
  }
  son('moneda', .5);
  setTimeout(() => {
    if (a != null) { const p = medio(elJug(a)); pon('flota', p[0], p[1] - 12, `<span style="color:#8dff9b">+${monto}</span>`, 1300); son('moneda', .35, 1.3) }
    if (de != null) { const p = medio(elJug(de)); pon('flota', p[0], p[1] - 12, `<span style="color:#ff8a70">−${monto}</span>`, 1300) }
  }, 800);
}
function cartel(t) { if (!document.hidden) pon('cartel', 0, 0, esc(t), 1500).style.cssText = '' }
function tiembla() { const t = $('#tablero'); t.classList.remove('sacude'); void t.offsetWidth; t.classList.add('sacude') }
function confeti() {
  for (let k = 0; k < 140; k++) {
    const d = pon('confeti', Math.random() * innerWidth, -12, '', 6000);
    d.style.background = COLORES[k % 8]; d.style.animationDuration = 2.5 + Math.random() * 2.5 + 's'; d.style.animationDelay = Math.random() * 1.5 + 's';
  }
  for (let k = 0; k < 6; k++) setTimeout(() => { pon('golpe', innerWidth * (.15 + Math.random() * .7), innerHeight * (.1 + Math.random() * .5), '', 460); son('golpe', .3, 1.4) }, 300 + k * 420);
}
let cierraCarta = null;
function cartaVelo(html, ms) {
  return new Promise(res => {
    const v = document.createElement('div'); v.className = 'carta-velo'; v.innerHTML = `<div class="carta">${html}</div>`;
    document.body.appendChild(v);
    const fin = () => { if (!v.isConnected) return res(); v.remove(); cierraCarta = null; res() };
    cierraCarta = fin; v.onclick = fin; setTimeout(fin, document.hidden ? 0 : ms);
  });
}

/* ---------- escenas: qué pasó, quién, cuánto y por qué ---------- */
let cierraEscena = null, sucesos = [];
function escena({ sello, tono = '', cartas = [], titulo, porque = '', ms = 2800 }) {
  sucesos.unshift({ sello, tono, titulo, porque, sq: cartas[0] }); sucesos.length = Math.min(sucesos.length, 3);
  pintaSuceso();
  if (document.hidden) return Promise.resolve();
  return new Promise(res => {
    cierraEscena?.();
    const d = document.createElement('div'); d.className = 'vitrina ' + tono; d.setAttribute('role', 'status');
    d.innerHTML = `<b class="sello">${sello}</b>${cartas.length ? `<div class="naipes ${cartas.length > 1 ? 'varias' : ''}">${cartas.slice(0, 6).map(s => naipe(s, { v: V, col: color(V.props[s]?.o), pie: C[s].precio ? oro(C[s].precio) : '' })).join('')}</div>` : ''}<p>${titulo}</p>${porque ? `<small>${porque}</small>` : ''}<i class="resta" style="animation-duration:${ms}ms"></i>`;
    $('#tablero').appendChild(d);
    const fin = () => { if (cierraEscena === fin) cierraEscena = null; if (d.isConnected) { d.classList.add('sale'); setTimeout(() => d.remove(), 260) } res() };
    cierraEscena = fin; d.onclick = e => { e.stopPropagation(); fin() }; setTimeout(fin, ms);
  });
}
function pintaSuceso() {
  const [s, ...antes] = sucesos;
  pinta($('#suceso'), s ? `<div class="ahora ${s.tono}">${s.sq != null ? art(C[s.sq].arte, 'dib') : ''}<div><b>${s.titulo}</b><small>${s.porque}</small></div></div>${antes.map(a => `<small class="antes">${a.titulo}</small>`).join('')}` : '<div class="ahora"><div><b>Empieza la partida</b><small>Aquí verás quién compra, vende o paga, y por qué.</small></div></div>');
}
const quien = i => i == null ? 'la banca' : i === yo ? 'Tú' : esc(V.players[i].name);
const verbo = (i, ella, tu) => i === yo ? tu : ella;
function porqueRenta(sq) {
  const c = C[sq], p = V.props[sq];
  if (c.t === 'portal') { const n = R.PORTALES.filter(s => V.props[s].o === p.o).length; return `Cayó en su portal y tiene ${n} portal${n > 1 ? 'es' : ''}.` }
  if (c.t === 'serv') return 'Cayó en su servicio: se paga según los dados.';
  if (p.h === 5) return 'Cayó en una sala con castillo.';
  if (p.h) return `Cayó en una sala con ${p.h} puesto${p.h > 1 ? 's' : ''}.`;
  return R.tieneGrupo(V, p.o, c.g) ? 'Tiene todo el color: cobra el doble.' : 'Cayó en su sala: alquiler simple.';
}
/* junta lo seguido del mismo jugador para contarlo de una vez */
function lote(e, igual, dePaso) {
  const todos = [e];
  while (cola.length && (igual(cola[0]) || (cola[0].t === 'plata' && dePaso.includes(cola[0].porque)))) { const x = cola.shift(); if (x.t === e.t) todos.push(x) }
  return todos;
}

/* ---------- las animaciones, en orden ---------- */
async function anima(e) {
  const n = i => V.players[i].name;
  switch (e.t) {
    case 'orden': {
      const filas = e.tiradas.map((r, k) => (k ? '<hr><small>Desempate</small>' : '') + r.map(x => `<div style="color:${x.p === e.gana ? '#a2410c' : 'inherit'}">${esc(n(x.p))}: ⚀ ${x.d[0]} + ${x.d[1]} = <b>${x.d[0] + x.d[1]}</b></div>`).join('')).join('');
      son('dado', .7);
      await cartaVelo(`<h2>¿Quién empieza?</h2>${filas}<h2>¡${esc(n(e.gana))}!</h2>`, 3800); break;
    }
    case 'dados': if (e.extra) cartel('Dados del servicio'); await ruedan(e.d); if (e.d[0] === e.d[1]) cartel('¡Dobles!'); break;
    case 'mover': await camina(e.p, e.de, e.a, e.atras); donde[e.p] = e.a; ponFichas(); break;
    case 'preso': {
      cartel('¡Al calabozo!'); son('carcel', .8); vibra([80, 60, 160]);
      const f = fichaEl(e.p);
      f.animate([{ scale: 1, rotate: '0deg' }, { scale: 0, rotate: '540deg' }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
      await espera(420);
      donde[e.p] = 10; presos[e.p] = true; ponFichas();
      f.getAnimations().forEach(a => a.cancel());
      f.animate([{ translate: '-50% -400%' }, { translate: '-50% -50%' }], { duration: 380, easing: 'cubic-bezier(.5,0,.8,.6)' });
      await espera(380); tiembla(); polvo(10, 12); await espera(350); break;
    }
    case 'libre': presos[e.p] = false; ponFichas(); son('libre', .7); polvo(10, 8); await espera(250); break;
    case 'plata': {
      monedas(e.de, e.a, e.monto);
      if (e.porque === 'impuesto') { const sq = V.players[e.de].pos; await escena({ sello: 'IMPUESTO', tono: 'malo', cartas: C[sq].t === 'impuesto' ? [sq] : [], titulo: `${quien(e.de)} ${verbo(e.de, 'paga', 'pagas')} ${e.monto} a la banca`, porque: C[sq].t === 'impuesto' ? 'Cayó en ' + C[sq].n + '.' : '' }) }
      else if (e.porque === 'entrada') await escena({ sello: 'LA ENTRADA', tono: 'bueno', titulo: `${quien(e.a)} ${verbo(e.a, 'cobra', 'cobras')} ${e.monto}`, porque: 'Por pasar por La Entrada.', ms: 1700 });
      else if (e.porque === 'bote') await escena({ sello: 'BOTE', tono: 'bueno', titulo: `${quien(e.a)} ${verbo(e.a, 'se lleva', 'te llevas')} ${e.monto}`, porque: 'Cayó en la fogata.' });
      else if (e.porque === 'multa') await escena({ sello: 'MULTA', tono: 'malo', titulo: `${quien(e.de)} ${verbo(e.de, 'paga', 'pagas')} ${e.monto}`, porque: 'Para salir del calabozo.', ms: 2000 });
      else await espera(e.porque === 'alquiler' ? 900 : 450);
      break;
    }
    case 'alquiler': {
      const p = medio(fichaEl(e.de)), o = medio($(`.cas[data-sq="${e.sq}"]`));
      const m = pon('flota', o[0], o[1], art(C[e.sq].arte, 'icono-fx'), 600);
      m.style.cssText += `animation:none;width:46px;height:46px`;
      const el = m.firstElementChild; el.style.cssText += 'display:block;width:46px;height:46px;background-size:200% 100%;image-rendering:pixelated';
      m.animate([{ transform: 'translate(0,-30px) scale(1.6)' }, { transform: `translate(${p[0] - o[0]}px,${p[1] - o[1] - 24}px) scale(1)` }], { duration: 380, easing: 'cubic-bezier(.6,-.4,.8,.6)', fill: 'forwards' });
      await espera(380);
      pon('golpe', p[0], p[1], '', 460); son('golpe', .7); tiembla(); vibra(60);
      fichaEl(e.de).animate([{ filter: 'brightness(4)' }, { filter: 'brightness(1)', translate: '-30% -50%' }, { translate: '-70% -50%' }, { translate: '-50% -50%' }], { duration: 320 });
      await escena({ sello: 'ALQUILER', tono: e.de === yo ? 'malo' : e.a === yo ? 'bueno' : '', cartas: [e.sq], titulo: `${quien(e.de)} ${verbo(e.de, 'paga', 'pagas')} ${e.monto} a ${e.a === yo ? 'ti' : quien(e.a)}`, porque: porqueRenta(e.sq), ms: 3200 }); break;
    }
    case 'compra': {
      render(); if (e.como === 'reparto') break;
      const c = $(`.cas[data-sq="${e.sq}"]`);
      son('comprar', .6);
      if (e.como !== 'trato') await escena({ sello: e.como === 'subasta' ? '¡SUBASTA GANADA!' : '¡COMPRADA!', tono: 'bueno', cartas: [e.sq], titulo: `${quien(e.p)} ${verbo(e.p, 'compra', 'compras')} ${C[e.sq].n} por ${e.monto}`, porque: e.como === 'subasta' ? 'Fue la puja más alta.' : 'Cayó en la casilla y no tenía dueño.' });
      if (c && !document.hidden) {
        const [x, y] = medio(c), [x1, y1] = medio(elJug(e.p));
        const m = pon('moneda', 0, 0, '', 700); m.style.cssText = `left:0;top:0;width:34px;height:46px;background:${C[e.sq].g != null ? G[C[e.sq].g].col : '#f1e0ba'};border:3px solid #120b08;border-radius:5px`;
        m.animate([{ transform: `translate(${x - 17}px,${y - 23}px) scale(1.7) rotate(-12deg)` }, { transform: `translate(${x1 - 17}px,${y1 - 23}px) scale(.3) rotate(340deg)` }], { duration: 900, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' });
      }
      await espera(e.como === 'trato' ? 150 : 700); break;
    }
    case 'edificio': {
      const l = lote(e, x => x.t === 'edificio' && x.p === e.p && !!x.venta === !!e.venta, ['edificio', 'venta']), salas = [...new Set(l.map(x => x.sq))];
      render(); son(e.venta ? 'moneda' : l.some(x => x.h === 5) ? 'castillo' : 'puesto', .7); salas.forEach(q => polvo(q, 10));
      const cast = !e.venta && l.some(x => x.h === 5); if (cast) tiembla();
      const g = G[C[e.sq].g], total = l.length * g.casa / (e.venta ? 2 : 1), deuda = V.deudas.some(d => d.p === e.p);
      await escena(e.venta
        ? { sello: 'VENTA', tono: 'malo', cartas: salas, titulo: `${quien(e.p)} ${verbo(e.p, 'vende', 'vendes')} ${l.length > 1 ? 'edificios' : 'un edificio'} y ${verbo(e.p, 'recibe', 'recibes')} ${total}`, porque: deuda ? 'Para juntar el dinero de una deuda.' : 'La banca paga la mitad de lo que costó.' }
        : { sello: cast ? '¡CASTILLO!' : 'NUEVO PUESTO', tono: 'bueno', cartas: salas, titulo: `${quien(e.p)} ${verbo(e.p, 'construye', 'construyes')} en ${salas.map(q => C[q].c).join(', ')}`, porque: `Tiene todo el color ${g.n}. Ahora ${salas.length > 1 ? 'esas salas cobran' : 'cobra'} más.` });
      break;
    }
    case 'hipoteca': {
      const l = lote(e, x => x.t === 'hipoteca' && x.p === e.p && x.si === e.si, ['hipoteca']), salas = l.map(x => x.sq);
      render(); son('hipoteca', .6);
      const total = salas.reduce((t, q) => t + (e.si ? R.hipoteca(q) : R.levantar(q)), 0), deuda = V.deudas.some(d => d.p === e.p);
      await escena(e.si
        ? { sello: 'HIPOTECA', tono: 'malo', cartas: salas, titulo: `${quien(e.p)} ${verbo(e.p, 'hipoteca', 'hipotecas')} ${salas.map(q => C[q].c).join(', ')} y ${verbo(e.p, 'recibe', 'recibes')} ${total}`, porque: (deuda ? 'Para juntar el dinero de una deuda. ' : '') + 'Mientras tanto no cobra alquiler.' }
        : { sello: 'RECUPERADA', tono: 'bueno', cartas: salas, titulo: `${quien(e.p)} ${verbo(e.p, 'levanta', 'levantas')} la hipoteca por ${total}`, porque: 'Vuelve a cobrar alquiler.' });
      break;
    }
    case 'carta': {
      const c = R.CARTAS[e.mazo][e.id];
      son(e.mazo === 'cofre' ? 'cofre' : 'carta', .7);
      await cartaVelo(`<img src="img/${e.mazo === 'cofre' ? 'cofre' : 'pergamino'}.png?v=1" alt=""><h2>${e.mazo === 'cofre' ? 'Cofre' : 'Pergamino'}</h2><p>${esc(c.x)}</p><small>${esc(n(e.p))}${e.p === yo ? ' · toca para seguir' : ''}</small>`, e.p === yo ? 9000 : 4500);
      if (c.k === 'portal' || c.k === 'serv' || c.k === 'ir') son('portal', .5);
      break;
    }
    case 'turno': render(); cartel(e.p === yo ? '¡Tu turno!' : 'Turno de ' + n(e.p)); if (e.p === yo) { son('turno', .8); vibra([60, 40, 60]) } await espera(250); break;
    case 'subasta': son('martillo', .8); cartel('¡Subasta!'); await espera(600); break;
    case 'puja': son('moneda', .5, 1 + Math.random() * .4); break;
    case 'martillo': son('martillo', .9); if (e.quien == null) await escena({ sello: 'SIN PUJAS', titulo: 'Nadie la quiso', porque: 'La sala se queda en la banca.', ms: 1800 }); else await espera(500); break;
    case 'oferta': if (e.para === yo) { son('turno', .5); vibra(80) } break;
    case 'trato': {
      son('comprar', .7);
      const da = l => [...l.props.map(q => C[q].c), l.plata ? l.plata + ' de oro' : '', l.llaves ? 'una llave' : ''].filter(Boolean).join(', ') || 'nada';
      await escena({ sello: '¡TRATO HECHO!', tono: 'bueno', cartas: [...e.da.props, ...e.pide.props], titulo: `${quien(e.de)} ${verbo(e.de, 'entrega', 'entregas')}: ${da(e.da)}`, porque: `A cambio, ${quien(e.para)} ${verbo(e.para, 'entrega', 'entregas')}: ${da(e.pide)}.`, ms: 4000 }); break;
    }
    case 'quiebra': son('quiebra', .9); tiembla(); await escena({ sello: 'QUIEBRA', tono: 'malo', titulo: `${quien(e.p)} ${verbo(e.p, 'quebró', 'quebraste')}`, porque: e.a != null ? `No pudo pagar: sus salas pasan a ${quien(e.a)}.` : 'Sus salas vuelven a la banca y se subastan.', ms: 3200 }); ponFichas(); break;
    case 'gana': son('gana', .9); confeti(); await espera(400); break;
  }
}
async function corre() {
  if (ocupado) return; ocupado = true;
  while (cola.length) {
    const e = cola.shift();
    if (cola.length > 25 || document.hidden) { if (e.t === 'mover') donde[e.p] = e.a; if (e.t === 'preso') { donde[e.p] = 10; presos[e.p] = true } if (e.t === 'libre') presos[e.p] = false; continue }
    actual = e.t; panel(); modales();
    try { await anima(e) } catch (x) { console.error(x) }
  }
  ocupado = false; actual = '';
  V.players.forEach((p, i) => { donde[i] = p.pos; presos[i] = p.preso });
  ponDados(V.dice);
  render();
}
function recibe(v, mio) {
  armaTablero();
  const nueva = v.id !== idPartida;
  V = v; yo = mio;
  if (nueva) {
    idPartida = v.id; cola.length = 0; cierraCarta?.(); $('#capa').innerHTML = ''; hoja = null; trato = null; ignorados.clear();
    donde = v.players.map(() => 0); presos = v.players.map(() => false); sucesos = []; cierraEscena?.(); setTimeout(pintaSuceso);
    /* partida recién empezada: se ve todo; al reconectar, solo lo nuevo */
    visto = v.turnNo === 1 && v.seq < 12 ? 0 : v.seq;
    if (visto) v.players.forEach((p, i) => { donde[i] = p.pos; presos[i] = p.preso });
    ponDados(v.dice);
  }
  for (const e of v.ev) if (e.n > visto) cola.push(e);
  visto = Math.max(visto, v.seq);
  if (nueva) { render(); ponFichas() }
  corre(); if (ocupado) panel();
}

/* ---------- panel y centro ---------- */
function pinta(el, html) {
  if (el._h === html) return;
  const f = document.activeElement, k = f && el.contains(f) ? f.dataset.k : null;
  el._h = html; el.innerHTML = html;
  if (k) el.querySelector(`[data-k="${k}"]`)?.focus();
}
function casillas() {
  C.forEach((c, i) => {
    const b = $(`.cas[data-sq="${i}"]`), p = V.props[i];
    if (!p) return;
    b.classList.toggle('mia', p.o != null); b.classList.toggle('hip', !!p.m);
    if (p.o != null) b.style.setProperty('--d', V.players[p.o].color);
    if (c.t === 'calle') pinta(b.querySelector('.banda'), p.h === 5 ? `<img class="cast" src="img/castillo${color(p.o)}.png?v=1" alt="castillo">` : Array(p.h).fill(`<img src="img/puesto${color(p.o)}.png?v=1" alt="puesto">`).join(''));
    const pre = p.o == null ? oro(c.precio) : p.m ? '—' : c.t === 'serv' ? (V.props[12].o === V.props[28].o ? '×10' : '×4') : 'cobra ' + R.renta(V, i, 7);
    pinta(b.querySelector('.pre'), pre);
  });
}
const color = i => i == null ? 0 : Math.max(0, COLORES.indexOf(V.players[i].color));
function jugadores() {
  const esperando = R.esperando(V);
  pinta($('#jugadores'), V.players.map((p, i) => `<button class="jug ${V.turn === i && V.fase !== 'fin' ? 'turno' : ''} ${p.quebrado ? 'fuera' : ''}" data-j="${i}" style="--c:${p.color}">
    ${window.SPR.html(p.ficha, esperando.includes(i) ? 'correr' : 'quieto', { semilla: i })}
    <b>${esc(p.name)}${i === yo ? ' (tú)' : ''}</b><span class="oro">${oro(p.quebrado ? 0 : p.cash)}${p.preso ? ' <small>⛓ preso</small>' : ''}${p.llaves.length ? ` <small>🔑${p.llaves.length}</small>` : ''}</span>
    <span class="mini">${R.COMPRABLES.map(s => `<i class="${V.props[s].o === i ? (V.props[s].m ? 'm' : 'si') : ''}" style="--g:${C[s].g != null ? G[C[s].g].col : C[s].t === 'portal' ? '#eee' : '#8aa'}"></i>`).join('')}</span>
    ${p.bot ? '<span class="tag">bot</span>' : !p.on ? '<span class="tag">sin señal</span>' : ''}</button>`).join(''));
}
function textoEstado() {
  const n = i => i === yo ? 'ti' : V.players[i].name, t = V.players[V.turn], mio = V.turn === yo;
  if (V.fase === 'fin') return `¡Ganó ${V.players[V.ganador].name}!`;
  if (V.voto) return `¿Saltar la jugada de ${V.players[V.voto.p].name}?`;
  if (V.disputa) return 'Quedan pocos edificios: ¿quién más quiere?';
  if (V.subasta) return 'Subasta en curso';
  if (V.deudas.length) { const d = V.deudas[0]; return d.p === yo ? `Debes ${d.monto}: vende, hipoteca o haz un trato` : `${V.players[d.p].name} está juntando ${d.monto}` }
  if (V.pendHip.length) return `${V.players[V.pendHip[0].p].name} recibe una hipoteca`;
  if (V.fase === 'comprar') return mio ? `¿Compras ${C[t.pos].n}?` : `${t.name} decide si compra ${C[t.pos].n}`;
  if (mio) return !V.rolled ? (t.preso ? 'Estás preso: paga, usa llave o busca dobles' : 'Te toca tirar') : V.again ? '¡Dobles! Tira otra vez' : 'Puedes construir o tratar antes de terminar';
  return `Juega ${n(V.turn)}`;
}
let ignorados = new Set();
function centro() {
  const m = V.players[yo], libre = !V.subasta && !V.deudas.length && !V.pendHip.length && !V.disputa && V.fase !== 'fin';
  let h = '';
  if (!critico() && !m.quebrado) {
    if (V.voto && V.voto.p !== yo && !V.voto.si.includes(yo) && !V.voto.no.includes(yo)) h += '<button class="go" data-a="voto" data-v="1">Sí, saltar</button><button class="no" data-a="voto" data-v="0">No</button>';
    if (V.cobro && V.cobro.a === yo) h += `<button class="pri" data-a="cobrar">¡Cobrar ${V.cobro.monto}!</button>`;
    if (V.fase === 'comprar' && V.turn === yo && libre) h += `<button class="go" data-a="comprar" ${m.cash < C[m.pos].precio ? 'disabled' : ''}>Comprar ${oro(C[m.pos].precio)}</button><button data-a="noComprar">${V.cfg.subasta ? 'Subastar' : 'Pasar'}</button><button data-ver="${m.pos}">Ver</button>`;
    if (V.turn === yo && m.preso && !V.rolled && libre) h += `<button data-a="pagarMulta" ${m.cash < 50 ? 'disabled' : ''}>Pagar 50</button>${m.llaves.length ? '<button data-a="usarLlave">Usar llave</button>' : ''}`;
    if (V.deudas.some(d => d.p === yo)) h += '<button class="pri" data-hoja="salas">Juntar dinero</button><button class="no" data-hoja="quiebra">Declarar quiebra</button>';
  }
  $('#centro').classList.toggle('decidiendo', !!h);
  pinta($('#decide'), h);
  const a = $('#aviso'); a.textContent = textoEstado();
  a.classList.toggle('mio', !critico() && R.esperando(V).includes(yo));
  document.querySelectorAll('.cas.marca').forEach(x => x.classList.remove('marca'));
  if (V.fase === 'comprar' && !critico()) $(`.cas[data-sq="${V.players[V.turn].pos}"]`).classList.add('marca');
  if (V.subasta) $(`.cas[data-sq="${V.subasta.sq}"]`)?.classList.add('marca');
}
function botones() {
  const m = V.players[yo], esp = R.esperando(V), mi = esp.includes(yo), falta = window.App.faltan();
  let t, a = '', cls = '', off = false;
  if (V.fase === 'fin') { t = 'Ver resultado'; a = 'resultado' }
  else if (m.quebrado) { t = 'Estás mirando'; off = true }
  else if (mi && V.disputa) { t = 'Responder'; a = 'abrirModal' }
  else if (mi && V.subasta) { t = '¡Puja!'; a = 'abrirModal'; cls = 'listo' }
  else if (mi && V.deudas.length) { t = 'Juntar dinero'; a = 'salas'; cls = 'listo' }
  else if (mi && V.pendHip.length) { t = 'Responder'; a = 'abrirModal' }
  else if (mi && V.fase === 'comprar') { t = 'Comprar ' + C[m.pos].precio; a = 'comprar'; cls = 'listo'; off = m.cash < C[m.pos].precio }
  else if (mi && V.turn === yo) { const tira = !V.rolled || V.again; t = tira ? '🎲 Tirar dados' : 'Terminar turno'; a = tira ? 'tirar' : 'terminar'; cls = tira ? 'listo' : '' }
  else { a = 'apurar'; cls = 'apura'; off = falta > 0 || window.App.avisado(); t = falta > 0 ? 'Apurar en ' + falta + ' s' : window.App.avisado() ? 'Avisado ✓' : '¡Apúrate!' }
  const b = $('#bMain'); b.className = 'principal ' + cls; b.disabled = off || (critico() && a !== 'apurar'); b.dataset.a = a;
  if (b.textContent !== t) b.textContent = t;
  const s = $('#bSkip'), puede = !mi && !V.voto && falta <= 0 && V.fase !== 'fin' && !m.quebrado;
  s.disabled = !puede; s.querySelector('span').textContent = V.fase !== 'fin' && !mi && falta > 0 ? falta + ' s' : 'Saltar';
  const tr = V.tratos.filter(x => x.para === yo).length; $('#gTrato').hidden = !tr; $('#gTrato').textContent = tr;
  $('#banca').innerHTML = `Banca: ${V.casas} puestos · ${V.castillos} castillos${V.cfg.bote ? ' · bote ' + V.bote : ''}${V.fin ? ' · ⏳ ' + Math.max(0, Math.ceil((V.fin - window.App.ahora()) / 60000)) + ' min' : ''}`;
}
/* tus cartas a la vista (en PC) y una frase que dice qué hacer */
function mano() {
  const m = V.players[yo], mias = R.COMPRABLES.filter(s => V.props[s].o === yo).sort((a, b) => (C[a].g ?? 9) - (C[b].g ?? 9) || a - b);
  const llaves = Array(m.llaves.length).fill('<span class="naipe llave" style="--g:#a8730c"><span class="cab">Llave</span><img class="dib" src="img/llave.png?v=1" alt=""><b>Calabozo</b><span class="pie">te saca</span></span>').join('');
  const cartas = mias.map(s => {
    const c = C[s], p = V.props[s], puede = c.t === 'calle' && !R.puedeEdificar(V, yo, s);
    const pie = p.m ? 'hipotecada' : c.t === 'serv' ? 'según dados' : 'cobra ' + R.renta(V, s, 7);
    return `<button class="carta-mano ${puede ? 'puede' : ''}" data-ver="${s}" title="${esc(c.n)}">${naipe(s, { v: V, col: color(yo), pie })}${puede ? '<em>+ construir</em>' : ''}</button>`;
  }).join('');
  pinta($('#mano'), `<h3>Tus cartas <small>${mias.length ? 'toca una para construir o hipotecar' : ''}</small></h3><div class="abanico">${cartas}${llaves}${mias.length || m.llaves.length ? '' : '<p>Todavía no tienes salas. Cuando caigas en una libre podrás comprarla y aparecerá aquí.</p>'}</div>`);
}
function guia() {
  const m = V.players[yo], esp = R.esperando(V), mi = esp.includes(yo);
  let t;
  if (V.fase === 'fin') t = 'La partida terminó.';
  else if (m.quebrado) t = 'Quebraste: puedes seguir mirando y conversar.';
  else if (V.subasta) t = mi ? 'Subasta: sube la puja con +1, +10, +50 o +100, o retírate.' : 'Hay una subasta en curso.';
  else if (mi && V.deudas.length) t = 'No te alcanza: hipoteca o vende en tus cartas, o propón un trato.';
  else if (mi && V.fase === 'comprar') t = 'Sala libre: cómprala, o deja que todos pujen por ella.';
  else if (V.turn === yo && m.preso && !V.rolled) t = 'Estás preso: paga 50, usa una llave o intenta sacar dobles.';
  else if (V.turn === yo && (!V.rolled || V.again)) t = 'Es tu turno: toca «Tirar dados».';
  else if (V.turn === yo) t = 'Si quieres, construye o haz un trato. Luego «Terminar turno».';
  else t = `Espera a ${esc(V.players[V.turn].name)}. Mientras, puedes construir o proponer tratos.`;
  pinta($('#guia'), '💡 ' + t);
}
function panel() { jugadores(); botones(); centro(); mano(); guia() }
function render() {
  if (!V) return;
  casillas(); panel();
  if (!ocupado) { ponFichas(); }
  const l = $('#registro'), h = V.log.slice(-18).map(t => `<p>${esc(t)}</p>`).join('');
  if (l._h !== h) { pinta(l, h); l.scrollTop = l.scrollHeight }
  modales();
}

/* ---------- ventanas ---------- */
let hoja = null, trato = null, claveModal = '';
function abre(h) { hoja = h; modales() }
function cierra() { if (forzado?.tipo === 'oferta') ignorados.add(forzado.id); hoja = null; modales() }
let forzado = null;
const equis = '<button class="cierra" data-x>✕</button>';
function escritura(sq, botonesMios = true) {
  const c = C[sq], p = V.props[sq];
  let tabla = '';
  if (c.t === 'calle') {
    const act = p.o == null || p.m ? -1 : p.h ? p.h + 1 : R.tieneGrupo(V, p.o, c.g) ? 1 : 0;
    const filas = [['Alquiler', c.renta[0]], ['Con todo el color', c.renta[0] * 2], ...[1, 2, 3, 4].map(k => [`Con ${k} puesto${k > 1 ? 's' : ''}`, c.renta[k]]), ['Con castillo', c.renta[5]]];
    tabla = filas.map((f, k) => `<tr class="${k === act ? 'act' : ''}"><td>${f[0]}</td><td>${f[1]}</td></tr>`).join('') + `<tr><td>Cada puesto o castillo</td><td>${G[c.g].casa}</td></tr>`;
  } else if (c.t === 'portal') tabla = [25, 50, 100, 200].map((v, k) => `<tr><td>Con ${k + 1} portal${k ? 'es' : ''}</td><td>${v}</td></tr>`).join('');
  else if (c.t === 'serv') tabla = '<tr><td>Con un servicio</td><td>4 × dados</td></tr><tr><td>Con los dos</td><td>10 × dados</td></tr>';
  if (c.precio) tabla += `<tr><td>Precio</td><td>${c.precio}</td></tr><tr><td>Hipoteca (levantarla: ${R.levantar(sq)})</td><td>${R.hipoteca(sq)}</td></tr>`;
  const due = !p ? '' : p.o == null ? 'Sin dueño' : `De ${esc(V.players[p.o].name)}${p.m ? ' · hipotecada' : ''}`;
  const texto = { salida: 'Cada vez que pasas cobras 200.', carcel: 'De visita, o preso si te mandaron.', fogata: V.cfg.bote ? 'Te llevas el bote: ' + V.bote : 'Descanso: no pasa nada.', preso: 'Vas directo al calabozo.', impuesto: 'Pagas ' + c.monto + '.', perg: 'Sacas un pergamino.', cofre: 'Abres un cofre.' }[c.t] || '';
  let acc = '';
  if (botonesMios && p && p.o === yo && V.fase !== 'fin') acc = '<div class="fila">' + acciones(sq) + '</div>';
  return `<div class="escritura"><div class="titulo-p" style="--g:${c.g != null ? G[c.g].col : '#6b5340'}">${c.g != null ? `<small>${G[c.g].n}</small>` : ''}${art(c.arte)}${c.n}<br><small>${due}</small></div><div><table class="tarifas">${tabla}</table><p>${texto}</p></div></div>${acc}`;
}
function acciones(sq) {
  const c = C[sq], p = V.props[sq]; let h = '';
  if (c.t === 'calle') {
    const no = R.puedeEdificar(V, yo, sq);
    if (R.tieneGrupo(V, yo, c.g) && p.h < 5) h += `<button class="go" data-a="edificar" data-sq="${sq}" ${no ? `disabled title="${esc(no)}"` : ''}>+ ${p.h === 4 ? 'Castillo' : 'Puesto'} ${G[c.g].casa}</button>`;
    if (p.h) h += R.puedeVender(V, yo, sq) && p.h === 5 && V.casas < 4 ? `<button data-a="venderTodo" data-sq="${sq}">Vender todo el color</button>` : `<button data-a="vender" data-sq="${sq}" ${R.puedeVender(V, yo, sq) ? 'disabled' : ''}>Vender +${G[c.g].casa / 2}</button>`;
  }
  if (p.m) h += `<button data-a="levantar" data-sq="${sq}" ${V.players[yo].cash < R.levantar(sq) ? 'disabled' : ''}>Levantar −${R.levantar(sq)}</button>`;
  else if (!R.puedeHipotecar(V, yo, sq)) h += `<button data-a="hipotecar" data-sq="${sq}">Hipotecar +${R.hipoteca(sq)}</button>`;
  return h;
}
let verDe = null;
function vSalas() {
  const q = verDe ?? yo, mias = R.COMPRABLES.filter(s => V.props[s].o === q).sort((a, b) => (C[a].g ?? 9) - (C[b].g ?? 9) || a - b);
  const deudas = V.deudas.filter(d => d.p === yo).reduce((t, d) => t + d.monto, 0);
  return `${equis}<h2>${q === yo ? 'Mis salas' : 'Salas de ' + esc(V.players[q].name)}</h2><div class="pestanas">${V.players.map((p, i) => p.quebrado ? '' : `<button data-de="${i}" class="${i === q ? 'sel' : ''}" style="--c:${p.color}">${esc(p.name)}</button>`).join('')}</div>
  <p class="small">Tienes ${oro(V.players[yo].cash)}${deudas ? ` · <b>debes ${deudas}</b>` : ''} · Banca: ${V.casas} puestos, ${V.castillos} castillos. Para construir necesitas todo un color.</p>
  <div class="lista">${mias.map(s => { const c = C[s], p = V.props[s]; return `<div class="sal" style="--g:${c.g != null ? G[c.g].col : '#777'}"><button class="n" data-ver="${s}">${c.n}<small>${p.m ? 'Hipotecada' : c.t === 'calle' ? (p.h === 5 ? 'Castillo' : p.h ? p.h + ' puesto(s)' : 'Sin edificios') + ' · cobra ' + R.renta(V, s, 7) : c.t === 'portal' ? 'Cobra ' + R.renta(V, s, 7) : 'Cobra según dados'}</small></button>${q === yo ? acciones(s) : ''}</div>` }).join('') || '<p>Todavía no tiene ninguna.</p>'}</div>
  ${V.deudas.some(d => d.p === yo) ? '<div class="fila"><button data-hoja="trato">Hacer un trato</button><button class="no" data-hoja="quiebra">Declarar quiebra</button></div>' : ''}`;
}
const ladoVacio = () => ({ plata: 0, props: [], llaves: 0 });
function vTrato() {
  const otros = V.players.map((p, i) => i).filter(i => i !== yo && !V.players[i].quebrado);
  if (!trato || !otros.includes(trato.para)) trato = { para: otros[0], da: ladoVacio(), pide: ladoVacio() };
  const col = (lado, q, t) => {
    const l = trato[lado], mias = R.COMPRABLES.filter(s => V.props[s].o === q);
    return `<div class="lado"><b>${t}</b><div style="display:flex;gap:4px;margin:4px 0"><button data-din="${lado}" data-v="-50">−50</button><input type="number" inputmode="numeric" min="0" data-k="${lado}" data-plata="${lado}" value="${l.plata}" aria-label="Oro"><button data-din="${lado}" data-v="50">+50</button></div>
    ${mias.map(s => { const c = C[s], bloq = !R.esCambiable(V, s); return `<label style="--g:${c.g != null ? G[c.g].col : '#777'}"><input type="checkbox" data-k="${lado}${s}" data-prop="${lado}" value="${s}" ${l.props.includes(s) ? 'checked' : ''} ${bloq ? 'disabled' : ''}>${c.n}${V.props[s].m ? ' (hip.)' : ''}${bloq ? ' 🏠' : ''}</label>` }).join('')}
    ${V.players[q].llaves.length ? `<label><input type="checkbox" data-llave="${lado}" ${l.llaves ? 'checked' : ''}>Llave del calabozo</label>` : ''}</div>`;
  };
  const pendientes = V.tratos.filter(t => t.de === yo).map(t => `<div class="sal" style="--g:#888"><span class="n">Esperando a ${esc(V.players[t.para].name)}…</span><button data-a="rechazar" data-id="${t.id}">Retirar</button></div>`).join('');
  return `${equis}<h2>Tratos</h2><p class="pasos-trato"><b>1.</b> Elige con quién · <b>2.</b> Marca lo que das y lo que pides · <b>3.</b> Envía. La otra persona decide.</p>${pendientes}<div class="pestanas">${otros.map(i => `<button data-para="${i}" class="${i === trato.para ? 'sel' : ''}" style="--c:${V.players[i].color}">${esc(V.players[i].name)}</button>`).join('')}</div>
  <div class="lados">${col('da', yo, 'Tú das')}${col('pide', trato.para, 'Tú pides')}</div><div class="fila"><button class="go" data-enviar>Enviar oferta</button></div>`;
}
function resumen(l) {
  const x = [l.plata ? oro(l.plata) : '', ...l.props.map(s => C[s].n + (V.props[s].m ? ' (hipotecada)' : '')), l.llaves ? 'Llave del calabozo' : ''].filter(Boolean);
  return x.length ? x.join('<br>') : 'Nada';
}
function vSubasta() {
  const s = V.subasta, m = V.players[yo], fuera = !s.quienes.includes(yo) || s.fuera.includes(yo), mia = s.quien === yo;
  const base = Math.max(s.puja, s.min - 1), queda = Math.max(0, s.fin - window.App.ahora());
  return `<button class="cierra" data-hoja="salas">Mis salas</button><h2>Subasta ${s.tipo === 'prop' ? '' : 'de un ' + (s.tipo === 'casa' ? 'puesto' : 'castillo')}</h2>
  ${s.tipo === 'prop' ? escritura(s.sq, false) : `<p>El ganador lo pone en la sala que eligió.</p>`}
  <div class="puja"><b>${s.puja || '—'}</b>${s.quien != null ? `va ganando <b style="display:inline;font-size:20px;color:var(--tinta)">${esc(V.players[s.quien].name)}</b>` : 'Nadie ha pujado' + (s.min > 1 ? ` · mínimo ${s.min}` : '')}</div>
  <div class="reloj"><i style="animation-duration:${queda}ms"></i></div>
  <div class="fila">${fuera ? '<p>Estás mirando esta subasta.</p>' : [1, 10, 50, 100].map(v => `<button class="pri" data-pujar="${base + v}" ${base + v > m.cash || mia ? 'disabled' : ''} style="min-width:64px">+${v}</button>`).join('') + `<button class="no" data-a="retirarse" ${mia ? 'disabled' : ''}>Me retiro</button>`}</div>
  <p class="small">Tienes ${oro(m.cash)}${s.fuera.length ? ' · Se retiraron: ' + s.fuera.map(i => esc(V.players[i].name)).join(', ') : ''}</p>`;
}
function modales() {
  if (!V) return;
  const m = V.players[yo], velo = $('#modal'), caja = $('#caja');
  let h = '', tipo = '', id = 0; forzado = null;
  const oferta = V.tratos.find(t => t.para === yo && !ignorados.has(t.id));
  if (!critico()) {
    if (V.fase !== 'fin') window.__dmFin = 0;
    if (V.fase === 'fin' && window.Cuenta && !window.__dmFin) { window.__dmFin = 1; Cuenta.guardar('duenos-de-la-mazmorra', { resultado: V.ganador === yo ? 'victoria' : 'derrota' }); }
    if (V.fase === 'fin' && !ignorados.has('fin')) {
      tipo = 'fin';
      const orden = V.players.map((p, i) => i).sort((a, b) => (V.ganador === b) - (V.ganador === a) || V.players[a].quebrado - V.players[b].quebrado || R.patrimonio(V, b) - R.patrimonio(V, a));
      h = `<div style="text-align:center">${window.SPR.html(V.players[V.ganador].ficha, 'listo').replace('class="spr ', 'style="width:80px;margin:0 auto" class="spr ')}<h2>¡Gana ${esc(V.players[V.ganador].name)}!</h2></div><table class="tarifas">${orden.map((i, k) => `<tr><td>${k + 1}. ${esc(V.players[i].name)}</td><td>${V.players[i].quebrado ? 'quebró' : 'patrimonio ' + R.patrimonio(V, i)}</td></tr>`).join('')}</table><div class="fila">${window.App.soyAnfitrion() ? '<button class="pri" data-otra>Otra partida</button>' : ''}<button data-fin>Ver el tablero</button><button data-salir>Salir</button></div>`;
    } else if (V.disputa && V.disputa.faltan.includes(yo)) {
      tipo = 'disputa';
      const lotes = R.COMPRABLES.filter(s => C[s].t === 'calle' && !R.puedeEdificar(V, yo, s) && (V.props[s].h === 4) === (V.disputa.tipo === 'castillo'));
      h = `<h2>Quedan pocos ${V.disputa.tipo === 'casa' ? 'puestos' : 'castillos'}</h2><p>${esc(V.players[V.disputa.de].name)} quiere construir. ¿Tú también? Si dicen que sí, se subasta. Elige dónde lo pondrías:</p><div class="lista">${lotes.map(s => `<button data-a="disputaSi" data-sq="${s}">${C[s].n} (desde ${G[C[s].g].casa})</button>`).join('')}</div><div class="fila"><button class="no" data-a="disputaNo">No, gracias</button></div>`;
    } else if (V.pendHip.length && V.pendHip[0].p === yo && hoja?.tipo !== 'salas') {
      tipo = 'hip'; const s = V.pendHip[0].sq;
      h = `<h2>Recibiste una hipotecada</h2>${escritura(s, false)}<div class="fila"><button data-a="hipQuedar" data-sq="${s}">Pagar solo el 10 % (${R.interes(s)})</button><button class="go" data-a="hipLevantar" data-sq="${s}" ${m.cash < R.levantar(s) ? 'disabled' : ''}>Levantarla (${R.levantar(s)})</button></div><button data-hoja="salas" style="margin-top:8px">Juntar dinero</button>`;
    } else if (V.subasta && hoja?.tipo !== 'salas') { tipo = 'subasta'; h = vSubasta() }
    else if (oferta && !hoja) {
      tipo = 'oferta'; id = oferta.id;
      h = `${equis}<h2>${esc(V.players[oferta.de].name)} te ofrece un trato</h2><div class="lados"><div class="lado"><b>Recibes</b><p>${resumen(oferta.da)}</p></div><div class="lado"><b>Das</b><p>${resumen(oferta.pide)}</p></div></div><div class="fila"><button class="go" data-a="aceptar" data-id="${oferta.id}">Aceptar</button><button class="no" data-a="rechazar" data-id="${oferta.id}">Rechazar</button><button data-contra="${oferta.id}">Contraoferta</button></div>`;
    }
  }
  if (tipo) forzado = { tipo, id };
  else if (hoja) {
    tipo = hoja.tipo;
    if (tipo === 'salas') h = vSalas();
    else if (tipo === 'escritura') h = equis + '<div style="clear:both"></div>' + escritura(hoja.sq);
    else if (tipo === 'trato') h = m.quebrado || V.fase === 'fin' ? '' : vTrato();
    else if (tipo === 'menu') h = `${equis}<h2>Menú</h2><div class="fila"><button data-menu="completa">${completa() ? 'Salir de pantalla completa' : 'Pantalla completa'}</button><button data-menu="mudo">${mudo ? '🔇 Sin sonido' : '🔊 Con sonido'}</button><button data-menu="libro">📖 El libro</button><button data-menu="tema">Día / noche</button></div><div class="fila musica"><button data-menu="musica">${conMusica ? '🎵 Música sí' : '🎵 Música no'}</button><select data-pista aria-label="Canción de fondo">${PISTAS.map(([k, t]) => `<option value="${k}" ${k === pista ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="fila">${!m.quebrado && V.fase !== 'fin' ? '<button class="no" data-hoja="quiebra">Rendirme</button>' : ''}<button data-salir>Salir al inicio</button></div><h3>Qué pasó</h3>${V.log.slice(-30).reverse().map(t => `<div>${esc(t)}</div>`).join('')}`;
    else if (tipo === 'quiebra') h = m.quebrado ? '' : `${equis}<h2>¿Declarar quiebra?</h2><p>Sales de la partida y pierdes tus salas y tu dinero. No se puede deshacer.</p><div class="fila"><button class="no" data-a="quebrar">Sí, me retiro</button><button data-x>No, sigo</button></div>`;
  }
  velo.hidden = !h;
  if (!h) { claveModal = ''; caja._h = ''; return }
  const clave = tipo + ':' + id + (hoja?.sq ?? '');
  velo.classList.toggle('quieto', clave === claveModal);
  if (clave !== claveModal) { caja._h = ''; claveModal = clave }
  /* la barra del reloj no debe reiniciarse con cada repintado */
  const sinReloj = x => x.replace(/animation-duration:\d+ms/, '');
  if (caja._s !== sinReloj(h) || !caja._h) { caja._s = sinReloj(h); pinta(caja, h) }
}

/* ---------- clics ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !V || $('#game').hidden) return;
  if (b.closest('#libroVelo,#chat,#lost')) return;
  const d = b.dataset, App = window.App;
  if (b.id === 'bMenu') return abre({ tipo: 'menu' });
  if (b.id === 'bAyuda') return window.Libro.abre();
  if (b.id === 'bMusica') { conMusica = !conMusica; localStorage.setItem('dm-musica', conMusica ? 'si' : 'no'); b.classList.toggle('callado', !conMusica); toast(conMusica ? 'Música activada' : 'Música apagada'); return ambiente() }
  if (b.id === 'bFull') { if (completa()) { salioAdrede = true; (document.exitFullscreen || document.webkitExitFullscreen).call(document) } else { salioAdrede = false; ponCompleta().then(ok => { if (!ok) toast('En iPhone: Compartir → «Agregar a inicio» y ábrelo desde ese icono.') }) } return }
  if (b.id === 'bProps') { verDe = yo; return abre({ tipo: 'salas' }) }
  if (b.id === 'bTrato') { ignorados.forEach(x => x !== 'fin' && ignorados.delete(x)); hoja = null; if (!V.tratos.some(t => t.para === yo)) hoja = { tipo: 'trato' }; return modales() }
  if (b.id === 'bChat') return App.abreChat();
  if (b.id === 'bSkip') return App.pedirSalto();
  if (d.j != null) { verDe = +d.j; return abre({ tipo: 'salas' }) }
  if (b.classList.contains('cas')) return abre({ tipo: 'escritura', sq: +d.sq });
  son('clic', .35);
  if ('x' in d) return cierra();
  if ('salir' in d) return App.salir();
  if ('otra' in d) return App.otra();
  if ('fin' in d) { ignorados.add('fin'); return modales() }
  if (d.ver != null) return abre({ tipo: 'escritura', sq: +d.ver });
  if (d.hoja) return abre({ tipo: d.hoja });
  if (d.de != null) { verDe = +d.de; return modales() }
  if (d.para != null) { trato = { para: +d.para, da: ladoVacio(), pide: ladoVacio() }; return modales() }
  if (d.din) { const q = d.din === 'da' ? yo : trato.para; trato[d.din].plata = Math.max(0, Math.min(V.players[q].cash, trato[d.din].plata + +d.v)); return modales() }
  if ('enviar' in d) { if (!App.doAct({ t: 'ofrecer', para: trato.para, da: trato.da, pide: trato.pide })) { toast('Oferta enviada a ' + V.players[trato.para].name); trato = null; cierra() } return }
  if (d.contra) { const t = V.tratos.find(x => x.id === +d.contra); if (!t) return; trato = { para: t.de, da: { ...t.pide, props: [...t.pide.props] }, pide: { ...t.da, props: [...t.da.props] } }; ignorados.add(t.id); App.doAct({ t: 'rechazar', id: t.id }); return abre({ tipo: 'trato' }) }
  if (d.pujar) return App.doAct({ t: 'pujar', monto: +d.pujar });
  if (d.menu) {
    if (d.menu === 'completa') { $('#bFull').click(); return cierra() }
    if (d.menu === 'mudo') { mudo = !mudo; localStorage.setItem('dm-mute', mudo); return modales() }
    if (d.menu === 'libro') return window.Libro.abre();
    if (d.menu === 'musica') { $('#bMusica').click(); return modales() }
    if (d.menu === 'tema') { const n = document.documentElement.dataset.tema === 'noche' ? 'dia' : 'noche'; document.documentElement.dataset.tema = n; localStorage.setItem('ja-tema', n); return }
  }
  const a = d.a; if (!a) return;
  if (a === 'voto') return App.votar(d.v === '1');
  if (a === 'apurar') return App.apurar();
  if (a === 'salas') { verDe = yo; return abre({ tipo: 'salas' }) }
  if (a === 'abrirModal') { hoja = null; return modales() }
  if (a === 'resultado') { ignorados.delete('fin'); return modales() }
  const jug = { t: a }; if (d.sq != null) jug.sq = +d.sq; if (d.id != null) jug.id = +d.id;
  const err = App.doAct(jug);
  if (!err && a === 'quebrar') cierra();
});
$('#caja').addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if ('pista' in d) { pista = t.value; localStorage.setItem('dm-pista', pista); conMusica = true; localStorage.setItem('dm-musica', 'si'); $('#bMusica').classList.remove('callado'); ambiente() }
  if (d.plata) { const q = d.plata === 'da' ? yo : trato.para; trato[d.plata].plata = Math.max(0, Math.min(V.players[q].cash, t.value | 0)); modales() }
  if (d.prop) { const l = trato[d.prop], s = +t.value; l.props = l.props.filter(x => x !== s); if (t.checked) l.props.push(s) }
  if (d.llave) trato[d.llave].llaves = t.checked ? 1 : 0;
});
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && !forzado) cierra() });

function toast(t) {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3200);
}
function apurado(quien) {
  document.querySelectorAll('.apurate').forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'apurate'; d.setAttribute('role', 'alert'); d.innerHTML = `¡Apúrate!<small>${esc(quien)} te está esperando</small>`;
  document.body.appendChild(d); setTimeout(() => d.remove(), 2600);
  const g = $('#game'); g.classList.remove('sacude'); void g.offsetWidth; g.classList.add('sacude');
  son('apura', 1); setTimeout(() => son('apura', .8, 1.2), 250); vibra([150, 80, 150, 80, 250]);
}

$('#bMusica').classList.toggle('callado', !conMusica);

/* reloj suave: cuentas atrás de apurar */
setInterval(() => { if (V && !$('#game').hidden) botones() }, 1000);

window.UI = { recibe, render, toast, apurado, son, esc, COLORES, FICHAS, pausa: () => ocupado, reinicia: () => { idPartida = ''; V = null; cola.length = 0; hoja = null; $('#modal').hidden = true; claveModal = '' } };
})();
