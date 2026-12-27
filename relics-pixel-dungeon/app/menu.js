/* Menú: pantallas, conectados y tutorial */
const Menu = (() => {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let listo, cargado = new Promise(r => listo = r), sonando = null, vista = 'inicio', viendo = false;
  // el navegador solo deja sonar después del primer toque
  const sonido = () => sonando = sonando || Sonido.abrir();
  function ir(p) { vista = p; if (p === 'jugar') viendo = false; $('#menu').dataset.p = p; if (p === 'mazos') Mazos.estante(); if (p === 'mirar') gente(); if (p === 'jugar' || p === 'bots') mazos(); $$('.error').forEach(e => e.textContent = ''); $('#menu').scrollTop = 0; }
  function mazos() { $$('.s-mazo').forEach(s => { s.replaceChildren(...Mazos.lista.map(m => { const o = el('option', '', m.nombre); o.value = m.id; return o; })); if (!Mazos.lista.length) s.append(el('option', '', 'Mazo al azar')); else s.value = Mazos.activo.id; s.onchange = () => { Mazos.usar(s.value); mazos(); }; }); }
  async function espera() { $('#cargando').classList.add('ve'); await cargado; const s = navigator.userActivation && !navigator.userActivation.hasBeenActive ? [] : await Promise.race([sonido(), new Promise(r => setTimeout(r, 12000))]); window.SIN_CARGAR = s; $('#cargando').classList.remove('ve'); }
  async function bot(nivel, duelo) { await espera(); const N = NIVELES[nivel] || NIVELES.normal, buenos = Mazos.iniciales(), op = Mesa.bot({ rival: duelo ? 'Mazo de ' + duelo.nombre : 'Bot ' + N.n.toLowerCase(), heroe: duelo && duelo.heroe, ventaja: duelo ? 0 : N.ventaja || 0, mazos: [Mazos.paraJugar(), duelo ? duelo.mazo : N.mazo ? buenos[Math.floor(Math.random() * buenos.length)][1] : Mazos.completa()] }); Nube.guarda(); Nube.cuenta('bot'); empezar({ modo: 'bot', nivel, duelo, ...op }); }

  /* ----- mazos de otros jugadores: los lleva la máquina ----- */
  async function duelos() {
    const l = $('#duelos'), t = $('#sin-duelos'); l.replaceChildren(); t.textContent = 'Buscando mazos…'; ir('duelos'); const r = await Nube.trae(); if (vista !== 'duelos') return;
    t.textContent = r.length ? '' : 'Todavía no hay mazos de otros jugadores. Vuelve más tarde o juega contra un bot.';
    l.replaceChildren(...r.map(d => { const b = el('button', 'partida'), f = el('i', 'foto'), q = el('span', 'quienes'); f.style.setProperty('--h', heroeN(d.heroe)); q.append(f, el('b', '', 'Mazo de ' + d.nombre)); b.append(q, el('span', 'pie-p', d.ganadas + d.perdidas ? `Ganó ${d.ganadas} y perdió ${d.perdidas}` : 'Nadie lo ha retado todavía')); b.onclick = () => bot('dificil', d); return b; }));
  }
  async function miMazo() { const r = await Nube.mio(); if (!r) return; const a = $('#aviso-mazo'), n = r.g + r.p; a.querySelector('p').textContent = `Retaron a tu mazo ${n === 1 ? 'una vez' : n + ' veces'} mientras no estabas: ganó ${r.g} y perdió ${r.p}.`; a.hidden = false; a.querySelector('button').onclick = () => { a.hidden = true; r.visto(); }; }
  function abre() { Motor.pausa = true; document.body.classList.add('en-menu'); delete document.body.dataset.modo; FondoMenu.prende(true); Sonido.musica('theme_1'); ir('inicio'); gente(); }
  function fuera() { Motor.pausa = false; document.body.classList.remove('en-menu'); FondoMenu.prende(false); $('#gente').classList.remove('ve'); requestAnimationFrame(() => dispatchEvent(new Event('resize'))); }

  /* ----- jugar en línea ----- */
  let reloj = 0;
  function pantalla(t, txt) { $('#p-espera h2').textContent = t; $('#p-espera .txt').textContent = txt; $('#p-espera .cod').hidden = $('#b-copiar').hidden = $('#b-mientras').hidden = true; if (vista !== 'espera') ir('espera'); }
  function suceso(q, d) {
    clearInterval(reloj); Identidad.sala(q === 'codigo' ? d : ''); Pestana.pon(q === 'codigo' ? 'Esperando a tu amigo…' : q === 'buscando' ? 'Buscando rival…' : '');
    if (q === 'buscando') { if (!suceso.t0) { Nube.trae(); Nube.cuenta('busca'); } const t0 = suceso.t0 = suceso.t0 || Date.now(), p = () => { const s = Math.floor((Date.now() - t0) / 1000); pantalla('Buscando rival', `Llevas ${s} s. Ya avisamos a quien está libre: en cuanto alguien acepte, empieza la partida. Puedes ir a otra pestaña: sonará al encontrar rival.`); Pestana.pon(`Buscando rival… ${s} s`); $('#b-mientras').hidden = s < 15 || !Nube.lista.length; }; p(); reloj = setInterval(p, 1000); }
    else if (q === 'entrando') pantalla('Entrando a la sala', 'Saludando al rival…');
    else if (q === 'codigo') { pantalla('Sala creada', 'Dale este código a tu amigo. Empieza en cuanto entre.'); const c = $('#p-espera .cod'); c.textContent = d; c.hidden = $('#b-copiar').hidden = false; $('#b-copiar').textContent = 'Copiar código'; }
    else if (q === 'empieza') { suceso.t0 = 0; ir('inicio'); }
    else if (q === 'error') { suceso.t0 = 0; if (document.body.classList.contains('en-menu')) { const v = viendo ? 'mirar' : 'jugar'; ir(v); $('#p-' + v + ' .error').textContent = d; } }
  }
  const red = f => async (...a) => { await espera(); if (!Red.vivo) { ir('jugar'); return $('#p-jugar .error').textContent = 'No hay conexión con el servidor. Revisa tu internet.'; } f(...a); };

  /* ----- quién está conectado ----- */
  const TXT = { menu: 'En el menú', buscando: 'Buscando rival', sala: 'Esperando en una sala', bot: 'Contra un bot', viendo: 'Mirando una partida', jugando: 'Jugando', tutorial: 'En el tutorial' };
  // las partidas que se pueden mirar: entre jugadores y contra bots
  function partidas(g) {
    const m = new Map(), T = (x, d) => String(x || d).slice(0, 20), num = x => Number.isFinite(x) ? Math.max(0, Math.round(x)) : 0;
    g.filter(x => (x.estado === 'jugando' || x.estado === 'bot') && x.sala).forEach(x => { const s = x.silla === 1 ? 1 : 0, p = m.get(x.sala) || { sala: String(x.sala), n: [], bot: x.estado === 'bot', turno: 0 }; p.n[s] = T(x.nombre, 'Invitado'); p.n[1 - s] = p.n[1 - s] || T(x.rival, 'Rival'); p.h = p.h || []; p.h[s] = x.heroe; p.h[1 - s] = p.h[1 - s] || x.heroeR; if (num(x.turno) >= p.turno && Array.isArray(x.vida)) { p.turno = num(x.turno); p.vida = [num(x.vida[0]), num(x.vida[1])]; } m.set(x.sala, p); });
    return [...m.values()].map(p => ({ ...p, a: p.n[0], b: p.n[1] })).sort((a, b) => a.bot - b.bot || b.turno - a.turno);
  }
  const mirarla = sala => { viendo = true; $('#gente').classList.remove('ve'); Mesa.cancelar(); red(() => { pantalla('Entrando a mirar', 'Buscando la partida…'); Mesa.espectar(sala, suceso); })(); };
  function gente() {
    Social.avisos();
    const g = Mesa.gente(), l = $('#gente .lista-g'), n = g.length, mesas = partidas(g), enMenu = document.body.classList.contains('en-menu');
    $$('.nro').forEach(e => { e.textContent = n; }); $('#gente .est').textContent = Red.vivo ? '' : 'Sin conexión. Reintentando…'; l.replaceChildren();
    if (mesas.length) l.append(el('h3', '', 'Partidas en curso'));
    mesas.forEach(m => { const f = el('div', 'mesa'), t = el('span'); t.append(el('b', '', m.a), ' contra ', el('b', '', m.b)); f.append(t); if (Mesa.yo.sala !== m.sala && enMenu) { const b = el('button', '', 'Mirar'); b.onclick = () => mirarla(m.sala); f.append(b); } l.append(f); });
    const otras = mesas.filter(m => m.sala !== Mesa.yo.sala), nm = $('#n-mirar'); nm.textContent = otras.length; nm.hidden = !otras.length;
    if (vista === 'mirar' && enMenu) {
      const c = $('#mesas'); c.replaceChildren(...otras.map(m => { const b = el('button', 'partida'), q = el('span', 'quienes'), v = (x, i) => { const s = el('span', 'bando b' + i); const ft = el('i', 'foto'); ft.style.setProperty('--h', heroeN(m.h[i])); s.append(ft, el('b', '', x), el('small', '', m.vida ? m.vida[i] + ' de vida' : 'Empezando')); return s; }; q.append(v(m.a, 0), el('em', '', 'VS'), v(m.b, 1)); b.append(q, el('span', 'pie-p', (m.bot ? 'Contra la máquina' : 'Entre jugadores') + (m.turno ? ', turno ' + m.turno : ''))); b.onclick = () => mirarla(m.sala); b.setAttribute('aria-label', 'Mirar a ' + m.a + ' contra ' + m.b); return b; }));
      $('#sin-mesas').textContent = !Red.vivo ? 'Sin conexión. Reintentando…' : otras.length ? '' : 'Ahora mismo nadie más está jugando. En cuanto alguien empiece, contra un amigo o contra un bot, saldrá aquí.';
    }
    l.append(el('h3', '', 'En el juego')); g.filter(x => !((x.estado === 'jugando' || x.estado === 'bot') && x.sala)).sort((a, b) => (b.id === Red.id) - (a.id === Red.id) || String(a.nombre).localeCompare(String(b.nombre))).slice(0, 60).forEach(x => { const f = el('div', 'uno e-' + (TXT[x.estado] ? x.estado : 'menu')); f.append(el('b', '', String(x.nombre || 'Invitado').slice(0, 20) + (x.id === Red.id ? ' (tú)' : '')), el('small', '', TXT[x.estado] || TXT.menu)); l.append(f); });
    if (n < 2 && Red.vivo) l.append(el('p', 'solo', 'Ahora mismo solo estás tú. Pásale el enlace a un amigo.'));
  }
  function ponNombre() { $('#b-nombre span').textContent = Identidad.nombre(); $('#b-nombre small').textContent = Identidad.cuenta ? 'Cuenta de la comunidad' : 'Cuenta de invitado'; $('#b-nombre .foto').style.setProperty('--h', heroeN(Identidad.heroe())); }

  // la burbuja de la cuenta solo se ve en el inicio y en las pantallas de jugar: en partida y en los mazos taparía cosas
  function burbuja() { const h = [...document.body.children].find(e => e.shadowRoot && e.shadowRoot.querySelector('.b')); if (!h) return setTimeout(burbuja, 200); h.id = 'cuenta'; const e = document.createElement('style'); e.textContent = ':host(.fuera) .b,.t[hidden]{display:none}'; h.shadowRoot.append(e); const v = () => h.classList.toggle('fuera', !document.body.classList.contains('en-menu') || $('#menu').dataset.p === 'mazos'); new MutationObserver(v).observe(document.body, { attributes: true }); new MutationObserver(v).observe($('#menu'), { attributes: true }); document.body.classList.add('con-cuenta'); v(); }

  function iniciar() {
    FondoMenu.iniciar($('#ruinas')).catch(e => console.error(e)); abre(); ponNombre();
    addEventListener('pointerdown', () => cargado.then(sonido), { once: true }); addEventListener('keydown', () => cargado.then(sonido), { once: true });
    $$('[data-ir]').forEach(b => b.onclick = async () => { if (b.dataset.ir !== 'inicio') await cargado; ir(b.dataset.ir); }); $$('.atras').forEach(b => b.onclick = () => ir('inicio')); $$('[data-wa]').forEach(b => b.onclick = () => window.open('https://chat.whatsapp.com/BEusdZ3OmNbCJezWAp8MCT?s=cl&p=a&iam=2', '_blank', 'noopener'));
    $$('[data-obra]').forEach(b => b.onclick = () => { const a = b.dataset.obra === 'Acerca de'; $('#p-obra h2').textContent = b.dataset.obra; $('#p-obra .txt').textContent = b.dataset.t; $('#p-obra .prox').hidden = $('#p-obra .ic').hidden = a; ir('obra'); });
    $('#niveles').replaceChildren(...Object.entries(NIVELES).map(([k, n]) => { const b = el('button', 'op' + (k === 'normal' ? ' principal' : '')); b.dataset.nivel = k; b.append(el('i', 'cabeza c-' + k), el('b', '', n.n), el('small', '', n.d)); return b; })); $$('[data-nivel]').forEach(b => b.onclick = () => bot(b.dataset.nivel)); $('#b-tutorial').onclick = async () => { await espera(); Mesa.estado({ estado: 'tutorial' }); Tutorial.jugar(); }; $('#b-ajustes2').onclick = () => cargado.then(abreAjustes);
    $('#b-emparejar').onclick = red(() => Mesa.buscar(suceso)); $('#b-crear').onclick = red(() => Mesa.crear(suceso)); const deja = () => { clearInterval(reloj); suceso.t0 = 0; Mesa.cancelar(); Identidad.sala(''); Pestana.pon(''); }; $('#b-cancelar').onclick = () => { deja(); ir('jugar'); };
    // mientras juega contra un mazo, si alguien busca partida le sale el aviso de siempre
    $('#b-mientras').onclick = () => { const l = Nube.lista, d = l[Math.floor(Math.random() * l.length)]; deja(); bot('dificil', d); }; $('#b-duelos').onclick = duelos;
    $('#codigo').oninput = e => e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); $('#f-sala').onsubmit = e => { e.preventDefault(); const c = $('#codigo').value; if (c.length !== 4) return $('#p-jugar .error').textContent = 'El código tiene 4 letras o números.'; red(() => Mesa.entrar(c, suceso))(); };
    $('#b-copiar').onclick = async () => { try { await navigator.clipboard.writeText($('#p-espera .cod').textContent); $('#b-copiar').textContent = 'Copiado'; } catch { $('#b-copiar').textContent = 'Cópialo a mano'; } };
    $$('.b-gente').forEach(b => b.onclick = () => { gente(); $('#gente').classList.toggle('ve'); }); $('.cierra-g').onclick = () => $('#gente').classList.remove('ve'); addEventListener('pointerdown', e => !e.target.closest('#gente,.b-gente') && $('#gente').classList.remove('ve'));
    $('#b-nombre').onclick = () => Social.perfil(); Social.iniciar({ alCambiar: ponNombre, unirse: sala => { if (!document.body.classList.contains('en-menu')) salir(); viendo = false; red(() => Mesa.unirse(sala, suceso))(); } });
    Mesa.vestibulo(gente); Red.alCambiar(gente); gente(); Version.iniciar(); Nube.iniciar();
    // dentro de la página de juegos de la comunidad se usa la cuenta
    const cuenta = !EN_WEB ? Promise.resolve() : new Promise(ok => { const s = document.createElement('script'); s.src = '../comun/cuenta.js?v=65'; s.onerror = ok; s.onload = () => Cuenta.listo.then(u => { burbuja(); if (u) { Identidad.cuenta = u.nombre; ponNombre(); Mesa.estado(Mesa.yo); Identidad.envia(); } else $('#b-cuenta').hidden = false; ok(); }); document.head.append(s); setTimeout(ok, 6000); });
    // invitación de la comunidad: ?sala=CODIGO entra solo
    const primera = cuenta.then(() => Identidad.nueva && !sessionStorage.getItem('relics.vuelve') ? Social.perfil(true) : null);
    const inv = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); if (inv) { const u = new URL(location.href); u.searchParams.delete('sala'); history.replaceState(null, '', u); Promise.all([cargado, primera]).then(async () => { for (let i = 0; i < 40 && !Red.vivo; i++) await new Promise(r => setTimeout(r, 200)); red(() => Mesa.entrar(inv, suceso))(); }); }
    cargado.then(miMazo); cargado.then(() => { if (!inv && sessionStorage.getItem('relics.vuelve')) red(() => { if (Mesa.volver(suceso)) pantalla('Volviendo a tu partida', 'Un momento…'); })(); });
  }
  return { iniciar, bot, listo: () => { listo(); window.LISTO = true; }, abre, fuera, ir };
})();

/* Tutorial: una partida corta de verdad, con una indicación cada vez. Avanza cuando haces lo que pide */
const Tutorial = (() => {
  const $ = s => document.querySelector(s); let i = -1;
  const PASOS = [
    ['Esta es tu meta: dejar en 0 la vida del héroe rival, el de arriba. Las cuatro reliquias a su lado son parte de él: golpear una también le quita vida. La vida de los dos está en los letreros de la izquierda.'],
    ['Abajo tienes tu mano. El número junto a la moneda es lo que cuesta cada carta, y ahora tienes 2 de oro. Arrastra una criatura que puedas pagar hasta tu fila azul.', 'jugar'],
    ['Las criaturas descansan el turno en que llegan. Pulsa el botón rojo para terminar tu turno.', 'pasar'],
    ['Cada turno tienes 1 de oro más. El círculo que brilla dice qué criatura puede actuar: tócala y llévala a una casilla dorada.', 'mover'],
    ['En cada turno una criatura se mueve o ataca, no las dos cosas. Te queda oro: toca tu mazo, a la izquierda del tablero, para robar una carta por 2.', 'robar'],
    ['¿Una carta no te sirve? Arrástrala a la pila de la derecha del tablero. Haz la prueba con una.', 'tirar'],
    ['Sigue avanzando y termina tus turnos. Cuando tengas un enemigo al alcance, su casilla se pone roja: atácalo. Quien dispara de lejos no puede darle al que está detrás de otro enemigo.', 'atacar'],
    ['Quien recibe un golpe de cerca lo devuelve, si sobrevive. El escudo se gasta antes que la vida. Y si matas de cerca a una criatura, la tuya avanza a su casilla.'],
    ['Desde la ronda 18 llega la muerte súbita: los dos héroes pierden vida en cada ronda, cada vez más. Gana quien resista. ¡Ya sabes jugar! Puedes acabar esta partida o salir desde los ajustes.']
  ];
  function pinta() { const g = $('#guia'), p = PASOS[i]; g.hidden = !p; g.classList.toggle('meta', i === 0); if (!p) return; g.querySelector('p').textContent = p[0]; g.querySelector('button').hidden = !!p[1]; g.querySelector('button').textContent = i === PASOS.length - 1 ? 'Entendido' : 'Seguir'; }
  $('#guia button').onclick = () => { i++; pinta(); };
  return {
    jugar() { const c = n => 'criatura-' + n, l = [c('gnoll-explorador'), c('rata-albina'), c('cangrejo'), c('rata-marsupial'), c('serpiente')], r = [c('rata-marsupial'), c('rata-albina')]; empezar({ modo: 'tutorial', nivel: 'facil', nombres: ['Tú', 'Maestro'], heroes: [Identidad.heroe(), 'mage'], mazos: [Array.from({ length: 40 }, (_, k) => l[k % l.length]), Array.from({ length: 40 }, (_, k) => r[k % 2])] }); },
    empezar() { i = 0; pinta(); }, hizo(b, t) { if (b === 'yo' && PASOS[i] && PASOS[i][1] === t) { i++; pinta(); Sonido.suena('oro'); } }, fin() { i = -1; $('#guia').hidden = true; }
  };
})();
