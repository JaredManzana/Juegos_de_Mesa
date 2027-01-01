/* Repeticiones. Una partida es su semilla, los dos mazos, quién empieza y la lista de jugadas: con eso el juego la repite igual.
   Se copia como texto y se pega en Ver partidas > Ver una repetición, o se abre con un enlace: …/#ver=CÓDIGO.
   Tus 10 últimas partidas acabadas quedan guardadas en este aparato (relics.partidas) y salen en Ver partidas.
   Código: RPDR1-reglas-semilla-datos-nombre-nombre-mazo-mazo-jugadas-final-control. Solo letras y números, para que ningún chat lo estropee.
   datos: quién empieza, oro extra, los dos héroes, lado de quien copia y modo. Cada carta son las 3 letras de los códigos de mazo.
   jugadas: p pasar, r robar, t tirar, j jugar, d jugar señalando dos casillas, m mover, a atacar, h habilidad, e elegir carta de un cofre, x no válida; en mayúscula, las del segundo jugador. */
const Repeticion = (() => {
  const $ = s => document.querySelector(s), VEL = [1, 2, 4, 8, .5], MIAS = 'relics.partidas', TOPE = 10, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, N = x => /^[0-9]$/.test(x) ? String(x) : null, L3 = id => Mazos.letras(id, 3); let de;
  const cartas = () => de = de || new Map([...CARTAS, BUMERAN2].map(c => [L3(c.id), c.id]));
  const hex = t => [...new TextEncoder().encode(String(t).slice(0, 20))].map(b => b.toString(16).padStart(2, '0')).join('') || '0', nombre = h => h === '0' ? 'Jugador' : new TextDecoder().decode(new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)))).replace(/[<>&"]/g, '').slice(0, 20) || 'Jugador';
  // el orden del mazo importa: se guarda por tramos de cartas iguales
  const mazoA = l => { let r = ''; for (let i = 0; i < l.length;) { let n = 1; while (l[i + n] === l[i] && n < 35) n++; r += L3(l[i]) + n.toString(36); i += n; } return r; };
  function deMazo(t) { const l = []; for (let i = 0; i < t.length; i += 4) { const id = cartas().get(t.slice(i, i + 3)), n = parseInt(t[i + 3], 36); if (!id || !n) return null; for (let k = 0; k < n; k++) l.push(id); } return l.length >= 10 && l.length <= 80 ? l : null; }
  function jugadaA({ s, a }) {
    let r = null; const c = a && Object.hasOwn(POR, a.c) ? L3(a.c) : null, j = (...l) => l.every(x => N(x) !== null) ? l.join('') : null, con = (k, x) => x === null ? null : k + x;
    if (a) r = a.t === 'pasar' ? 'p' : a.t === 'robar' ? 'r' : a.t === 'elige' ? con('e', j(a.n)) : a.t === 'tirar' ? con('t', c) : a.t === 'jugar' ? (a.f2 == null ? con('j', c && j(a.f, a.k) && c + j(a.f, a.k)) : con('d', c && j(a.f, a.k, a.f2, a.k2) && c + j(a.f, a.k, a.f2, a.k2))) : a.t === 'hab' ? con('h', j(a.f, a.c)) : a.t === 'atacar' ? con('a', j(a.f, a.c, a.a, a.b)) : a.t === 'mover' && Array.isArray(a.cam) && a.cam.length < 10 ? con('m', j(a.f, a.c, a.cam.length, ...a.cam.flatMap(w => [w.f, w.c]))) : null;
    return r ? (s ? r[0].toUpperCase() : r[0]) + r.slice(1) : s ? 'X' : 'x';
  }
  function deJugadas(t) {
    const l = []; let i = 0; const c = () => { const id = cartas().get(t.slice(i, i + 3)); i += 3; if (!id) throw 0; return id; }, n = () => { const x = +t[i++]; if (!(x >= 0)) throw 0; return x; };
    try { while (i < t.length) { const k = t[i++], q = k.toLowerCase(), s = k === q ? 0 : 1; let a; if (q === 'p') a = { t: 'pasar' }; else if (q === 'r') a = { t: 'robar' }; else if (q === 'e') a = { t: 'elige', n: n() }; else if (q === 'x') a = { t: 'nada' }; else if (q === 't') a = { t: 'tirar', c: c() }; else if (q === 'j') a = { t: 'jugar', c: c(), f: n(), k: n() }; else if (q === 'd') a = { t: 'jugar', c: c(), f: n(), k: n(), f2: n(), k2: n() }; else if (q === 'h') a = { t: 'hab', f: n(), c: n() }; else if (q === 'a') a = { t: 'atacar', f: n(), c: n(), a: n(), b: n() }; else if (q === 'm') { a = { t: 'mover', f: n(), c: n(), cam: [] }; for (let z = n(); z > 0; z--) a.cam.push({ f: n(), c: n() }); } else return null; l.push({ s, a }); } } catch { return null; }
    return l;
  }
  // el final va aparte: N cayó, R se rindió, D se desconectó (y quién), X la partida seguía
  function codigo() {
    const l = Juego.registro(), f = P.repe ? P.repe.d.cierre : caida ? (P.rendido === 'red' ? 'D' : P.rendido ? 'R' : 'N') + sillaDe(caida) : 'X0', lista = P.repe ? P.repe.d.acciones : l;
    const t = ['RPDR1', P.repe ? P.repe.d.reglas : REGLAS, (P.semilla >>> 0).toString(36), '' + (P.primero ? 1 : 0) + (P.ventaja || 0) + heroeN(P.heroes[0]) + heroeN(P.heroes[1]) + P.silla + ({ bot: 'b', red: 'r' }[P.repe ? P.repe.d.modo : P.modo] || 'v'), hex(P.nombres[0]), hex(P.nombres[1]), mazoA(P.mazos[0]), mazoA(P.mazos[1]), lista.map(jugadaA).join('') || '0', f].join('-');
    return t + '-' + Mazos.letras(t, 4);
  }
  // devuelve la partida, o el motivo por el que no se puede leer
  function lee(t) {
    const x = /RPDR1(?:-[A-Za-z0-9]+){10}(?![A-Za-z0-9-])/.exec(t.replace(/\u2010|\u2011|\u2013/g, '-')), mal = 'El texto está incompleto o cambiado. Pide que te lo copien otra vez.'; if (!x) return /RPDR1/.test(t) ? mal : /RPD1-/.test(t) ? 'Eso es un mazo. Se pega en Mis mazos.' : 'Ahí no hay ninguna partida. El código empieza por RPDR1.';
    const p = x[0].split('-'), [, reglas, sem, dat, n0, n1, m0, m1, jug, cierre, con] = p; if (Mazos.letras(p.slice(0, -1).join('-'), 4) !== con || !/^\d+$/.test(reglas) || !/^[01]\d[0-5][0-5][01][brv]$/.test(dat) || !/^([NRD][01]|X0)$/.test(cierre)) return mal;
    const mazos = [deMazo(m0), deMazo(m1)], acciones = jug === '0' ? [] : deJugadas(jug); if (!acciones || !mazos[0] || !mazos[1]) return +reglas === REGLAS ? mal : 'Esa partida usa cartas que ya no existen: es de otra versión del juego.';
    return { reglas: +reglas, semilla: parseInt(sem, 36) >>> 0, primero: +dat[0], ventaja: +dat[1], heroes: [HEROES[+dat[2]][0], HEROES[+dat[3]][0]], silla: +dat[4], modo: { b: 'bot', r: 'red' }[dat[5]] || 'ver', nombres: [nombre(n0), nombre(n1)], mazos, acciones, cierre };
  }
  // el enlace lleva la partida entera detrás de #: quien lo toca la ve sin pegar nada
  const enlace = c => `${location.origin}${location.pathname}${EN_WEB ? '' : location.search}#ver=${c}`, mensaje = (que, c) => `Partida de Relics Pixel Dungeon: ${que}. Mírala aquí: ${enlace(c)}\nSi el enlace no abre, copia este mensaje entero y pégalo en Ver partidas > Ver una repetición.`;
  const mias = () => { try { const l = JSON.parse(localStorage.getItem(MIAS)); return Array.isArray(l) ? l.filter(x => x && typeof x.c === 'string') : []; } catch { return []; } };
  function guarda(gana) {
    if (P.repe || P.jefe || !['bot', 'red'].includes(P.modo)) return; const s = P.silla;
    try { const x = { c: codigo(), t: Date.now(), g: gana ? 1 : 0, yo: String(P.nombres[s]), r: String(P.nombres[1 - s]), h: [P.heroes[s], P.heroes[1 - s]], n: ronda(), m: P.modo, v: REGLAS }; localStorage.setItem(MIAS, JSON.stringify([x, ...mias()].slice(0, TOPE))); } catch (e) { console.warn('No se guardó la partida', e.message); }
  }
  const cuando = t => { const m = Math.max(0, Math.floor((Date.now() - t) / 6e4)), h = Math.floor(m / 60); return m < 1 ? 'ahora mismo' : m < 60 ? `hace ${m} min` : h < 24 ? `hace ${h} h` : h < 48 ? 'ayer' : new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'long' }); };
  const historia = x => `${x.yo} contra ${x.r}, ganó ${x.g ? x.yo : x.r} en el turno ${x.n}`;
  async function copiaMia(x, b) { try { await navigator.clipboard.writeText(x.c); b.textContent = 'Copiado'; setTimeout(() => b.textContent = 'Copiar código', 2500); } catch { caja('Copia este código', 'Tu navegador no dejó copiarlo solo: cópialo a mano.', x.c); $('#pega .principal').hidden = true; $('#pega textarea').select(); } }
  // el celular abre su menú de compartir; donde no hay, WhatsApp
  function envia(x) { const t = mensaje(historia(x), x.c); if (navigator.share) navigator.share({ text: t }).catch(e => { if (e.name !== 'AbortError') window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); }); else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); }
  function lista() {
    const l = mias(); $('#sin-mias').hidden = !!l.length; $('#mias').replaceChildren(...l.map(x => {
      const d = el('article', 'mia ' + (x.g ? 'gana' : 'pierde')), t = el('div', 'de-q'), fo = el('span', 'fotos'), op = el('div', 'ops'); fo.append(...[0, 1].map(i => { const f = el('i', 'foto'); f.style.setProperty('--h', Math.max(0, heroeN((x.h || [])[i]))); return f; }));
      t.append(el('b', '', (x.g ? 'Ganaste a ' : 'Perdiste contra ') + x.r), el('small', '', `${x.m === 'red' ? 'En línea' : 'Contra la máquina'}, turno ${x.n}, ${cuando(x.t)}` + (x.v !== REGLAS ? '. De otra versión' : '')));
      const b = (n, f, c = '') => { const q = el('button', c, n); q.type = 'button'; q.onclick = () => f(q); op.append(q); return q; }; b('Ver', () => pega(x.c), 'principal'); b('Copiar código', q => copiaMia(x, q)); b('Enviar', () => envia(x)); d.append(fo, t, op); return d; }));
  }
  async function copiar(b) {
    const quien = P.nombres.map(n => String(n)).join(' contra '), t = mensaje(`${quien}, ${caida ? 'ganó ' + nombreDe(otro(caida)) + ' en el turno ' + ronda() : 'turno ' + ronda() + ', sin terminar'}`, codigo()); let si = false;
    try { await navigator.clipboard.writeText(t); si = true; } catch {} if (si) return b.textContent = 'Copiada. Pégala en un chat';
    caja('Copia este texto', 'Tu navegador no dejó copiarlo solo: cópialo a mano.', t); $('#pega .principal').hidden = true; $('#pega textarea').select();
  }
  function caja(titulo, nota, t = '') { const p = $('#pega'), a = p.querySelector('textarea'); p.querySelector('h1').textContent = titulo; p.querySelector('form>p').textContent = nota; a.value = t; a.placeholder = 'RPDR1-…'; p.querySelector('.error').textContent = ''; const b = p.querySelector('.principal'); b.hidden = false; b.textContent = 'Verla'; p.querySelector('form').onsubmit = e => { e.preventDefault(); pega(a.value); }; p.classList.add('ve'); a.focus(); }
  async function pega(t) {
    const d = lee(t); if (typeof d === 'string') { Sonido.suena('error'); if (!$('#pega').classList.contains('ve')) caja('Ver una repetición', 'No se pudo abrir la partida.', t); return $('#pega .error').textContent = d; } $('#pega').classList.remove('ve');
    if (d.reglas !== REGLAS && !await Pregunta.abre({ titulo: 'Es de otra versión', texto: 'El juego cambió desde esa partida. Puedes verla, pero quizá no salga igual que como se jugó.', si: 'Verla igual', no: 'No' })) return; Mesa.cancelar(); Mesa.estado({ estado: 'viendo' }); mira(d);
  }

  /* ----- verla ----- */
  function mira(d, hasta = 0, r = {}) { const { reglas, modo, cierre, acciones, ...op } = d; empezar({ ...op, modo: 'ver', acciones: acciones.slice(), repe: { d, hasta, vel: r.vel || 1, pausa: !!r.pausa, desde: 0, turnos: [0, ...acciones.flatMap((x, i) => x.a.t === 'pasar' && i + 1 < acciones.length ? [i + 1] : [])] } }).catch(e => console.error(e)); pinta(); }
  // cada turno de un jugador es medio turno del reloj: el 0 y el 1 son el turno 1 de cada uno
  let arrastra = null; const medio = (r, n) => { let i = 0; while (i + 1 < r.turnos.length && r.turnos[i + 1] <= n) i++; return i; }, deTurno = i => (i >> 1) + 1;
  // consume() pregunta antes de cada jugada si todavía no toca
  function espera(q) {
    const r = q.repe; if (q.aldia) { if (q.acciones.length < r.hasta) return false; alcanza(q); r.desde = 0; } pinta(); if (r.pausa) { r.desde = 0; return true; }
    const ya = performance.now(); if (!r.desde) r.desde = ya; if (ya - r.desde < 650 / r.vel) return true; r.desde = 0; return false;
  }
  function acaba(q) { Logros.da('repe');
    const c = q.repe.d.cierre; if (/[RD]/.test(c[0])) return Juego.rinde(+c[1], c[0] === 'D'); fin = true; $('#repe').hidden = true; estados(); limpiar(); $('#b-otra').textContent = 'Verla otra vez'; $('#b-copia').hidden = true;
    Epico.final({ gana: true, titulo: 'Fin de la repetición', heroe: heroeDe('yo'), datos: [], otra: true, texto: c[0] === 'X' ? 'La partida se copió aquí, sin terminar.' : 'La partida original siguió de otra forma: se jugó con otra versión del juego.' });
  }
  // adelante se juega deprisa hasta ese punto; para atrás se empieza otra vez
  function va(i) { const r = P.repe; if (i > P.acciones.length && !fin) { r.hasta = i; P.aldia = Reloj.rapido = Sonido.calla = true; Reloj.velocidad = 90; $('#aldia').hidden = false; } else mira(r.d, i, r); }
  function pinta() { const r = P.repe; if (!r) return; const q = $('#repe'), i = arrastra == null ? medio(r, P.acciones.length) : arrastra, z = r.turnos.length - 1, g = q.querySelector('input'), t = arrastra == null ? `Turno ${deTurno(i)} de ${deTurno(z)}, jugada ${P.acciones.length} de ${r.d.acciones.length}` : `Ir al turno ${deTurno(i)}, de ${P.nombres[(P.primero + i) % 2]}`, p = q.querySelector('p'); if (p.textContent !== t) p.textContent = t; q.querySelector('[data-r=pausa]').textContent = r.pausa ? 'Seguir' : 'Pausa'; q.querySelector('[data-r=vel]').textContent = r.vel === .5 ? 'x½' : 'x' + r.vel; if (+g.max !== z) g.max = z; g.disabled = !z; if (arrastra == null && +g.value !== i) g.value = i; g.style.setProperty('--v', z ? i / z : 0); }
  function iniciar() {
    $('#b-repe').onclick = () => caja('Ver una repetición', 'Pega aquí el texto que sale con «Copiar partida».');
    const g = $('#repe input'); g.oninput = () => { arrastra = +g.value; pinta(); }; g.onchange = () => { const r = P.repe, i = +g.value; arrastra = null; if (!r) return; if (P.aldia || !turno || fin || i === medio(r, P.acciones.length)) return pinta(); va(r.turnos[i]); };
    // llegar por un enlace con la partida dentro, también con el juego ya abierto en el menú
    addEventListener('hashchange', () => document.body.classList.contains('en-menu') && deEnlace());
    $('#repe').onclick = e => {
      const b = e.target.closest('button'), r = P.repe; if (!b || !r || P.aldia || !turno) return; const n = P.acciones.length, k = b.dataset.r;
      if (k === 'pausa') r.pausa = !r.pausa; if (k === 'vel') { r.vel = VEL[(VEL.indexOf(r.vel) + 1) % VEL.length]; Reloj.velocidad = r.vel; }
      if (k === 'sigue') return va(r.turnos.find(x => x > n) || r.d.acciones.length); if (k === 'antes') { const l = r.turnos.filter(x => x < n - 1); return va(l.length ? l[l.length - 1] : 0); } pinta();
    };
  }
  const hayEnlace = () => /^#ver=RPDR1/.test(location.hash);
  function deEnlace() { if (!hayEnlace()) return; const t = decodeURIComponent(location.hash.slice(5)); history.replaceState(null, '', location.pathname + location.search); pega(t); }
  return { iniciar, abre: pega, guarda, lista, hayEnlace, deEnlace, copiar, codigo, lee, mira, espera, acaba, va };
})();
