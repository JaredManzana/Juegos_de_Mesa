/* Menú: pantallas, conectados y tutorial */
const Menu = (() => {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let listo, cargado = new Promise(r => listo = r), sonando = null, vista = 'inicio', viendo = false;
  // el navegador solo deja sonar después del primer toque
  const sonido = () => sonando = sonando || Sonido.abrir();
  const ORDEN = ['mazos', 'biblio', 'inicio', 'bots', 'ajustes'], PADRE = { duelos: 'bots' };
  function ir(p) {
    const m = $('#menu'), a = ORDEN.indexOf(PADRE[m.dataset.p] || m.dataset.p), b = ORDEN.indexOf(PADRE[p] || p); m.style.setProperty('--dx', a < 0 || b < 0 || a === b ? 0 : b > a ? 1 : -1); vista = p; if (p === 'jugar') viendo = false; m.dataset.p = p; $$('#barra button').forEach(x => x.setAttribute('aria-current', x.dataset.ir === p || (b < 0 && x.dataset.ir === 'inicio') || PADRE[p] === x.dataset.ir));
    if (document.body.classList.contains('en-menu')) { $('#ajustes').classList.toggle('ve', p === 'ajustes'); Campamento.prende(p === 'inicio'); if (p === 'ajustes') abreAjustes(); FondoMenu.prende(true); } $('#d-nombre').dataset.primera || $('#d-nombre').classList.remove('ve'); $('#ficha').classList.remove('ve'); if (innerWidth <= 600) $('#chat').classList.remove('ve');
    if (p === 'biblio') Biblioteca.abre(); if (p === 'logros') Logros.pinta(); if (p === 'diario') { Diario.pinta(); mazos(); } if (p === 'novedades') Novedades.pinta(); if (p === 'tablon') Tablon.pinta(); if (p === 'ranking') ranking(); if (p === 'mazos') Mazos.estante(); if (p === 'mirar') gente(); if (p === 'jugar' || p === 'bots') mazos(); $$('.error').forEach(e => e.textContent = ''); $('#menu').scrollTop = 0; }
  async function ranking() {
    const l = $('#ranking'), t = $('#sin-ranking'); l.replaceChildren(); t.textContent = 'Buscando a los mejores…'; const r = await Nube.ranking(); if (vista !== 'ranking') return; const yo = Acceso.usuario();
    t.textContent = !r ? (EN_WEB ? 'No se pudo leer el ranking. Prueba dentro de un rato.' : 'El ranking solo se ve en la página publicada.') : r.length ? '' : 'Todavía nadie ha ganado una partida en línea con su cuenta. ¡El primer puesto está libre!';
    l.replaceChildren(...(r || []).map((x, i) => { const f = el('li', yo && yo.id === x.id ? 'yo' : ''), p = el('i', i < 3 ? 'podio' : 'puesto', i < 3 ? '' : i + 1); p.style.setProperty('--h', i); f.append(p, el('b', '', x.nombre), el('span', '', x.g === 1 ? '1 victoria' : x.g + ' victorias'), el('small', '', 'de ' + x.j)); return f; }));
  }
  function mazos() { $$('.s-mazo').forEach(s => { s.replaceChildren(...Mazos.lista.map(m => { const o = el('option', '', m.nombre); o.value = m.id; return o; })); if (!Mazos.lista.length) s.append(el('option', '', 'Mazo al azar')); else s.value = Mazos.activo.id; s.onchange = () => { Mazos.usar(s.value); mazos(); }; }); }
  async function espera() { $('#cargando').classList.add('ve'); await cargado; const s = navigator.userActivation && !navigator.userActivation.hasBeenActive ? [] : await Promise.race([sonido(), new Promise(r => setTimeout(r, 12000))]); window.SIN_CARGAR = s; $('#cargando').classList.remove('ve'); }
  async function bot(nivel, duelo, reto) { await espera(); const N = NIVELES[nivel] || NIVELES.normal, buenos = Mazos.iniciales(), op = Mesa.bot(reto ? { rival: reto.nombre, heroe: reto.heroe, ventaja: reto.ventaja, semilla: reto.semilla, mazos: [Mazos.paraJugar(), reto.mazo] } : { rival: duelo ? 'Mazo de ' + duelo.nombre : 'Bot ' + N.n.toLowerCase(), heroe: duelo && duelo.heroe, ventaja: duelo ? 0 : N.ventaja || 0, mazos: [Mazos.paraJugar(), duelo ? duelo.mazo : N.mazo ? buenos[Math.floor(Math.random() * buenos.length)][1] : Mazos.completa()] }); Nube.guarda(); Nube.cuenta('bot'); empezar({ modo: 'bot', nivel, duelo, reto, ...op }); }

  /* ----- mazos de otros jugadores: los lleva la máquina ----- */
  async function duelos() {
    const l = $('#duelos'), t = $('#sin-duelos'); l.replaceChildren(); t.textContent = 'Buscando mazos…'; ir('duelos'); const r = await Nube.trae(); if (vista !== 'duelos') return;
    t.textContent = r.length ? '' : 'Todavía no hay mazos de otros jugadores. Vuelve más tarde o juega contra un bot.';
    l.replaceChildren(...r.map(d => { const b = el('button', 'partida'), f = el('i', 'foto'), q = el('span', 'quienes'); f.style.setProperty('--h', heroeN(d.heroe)); q.append(f, el('b', '', 'Mazo de ' + d.nombre)); b.append(q, el('span', 'pie-p', d.ganadas + d.perdidas ? `Ganó ${d.ganadas} y perdió ${d.perdidas}` : 'Nadie lo ha retado todavía')); b.onclick = () => bot('dificil', d); return b; }));
  }
  async function miMazo() { const r = await Nube.mio(); if (!r) return; const a = $('#aviso-mazo'), n = r.g + r.p; a.querySelector('p').textContent = `Retaron a tu mazo ${n === 1 ? 'una vez' : n + ' veces'} mientras no estabas: ganó ${r.g} y perdió ${r.p}.`; a.hidden = false; a.querySelector('button').onclick = () => { a.hidden = true; r.visto(); }; }
  function abre() { Motor.pausa = true; document.body.classList.add('en-menu'); delete document.body.dataset.modo; Sonido.musica('theme_1'); ir('inicio'); gente(); }
  function fuera() { Campamento.prende(false); Sala.hoguera(null); Motor.pausa = false; document.body.classList.remove('en-menu'); FondoMenu.prende(false); $('#gente').classList.remove('ve'); requestAnimationFrame(() => dispatchEvent(new Event('resize'))); }

  /* ----- jugar en línea ----- */
  let reloj = 0;
  function pantalla(t, txt) { $('#p-espera h2').textContent = t; $('#p-espera .txt').textContent = txt; $('#p-espera .cod').hidden = $('#p-espera .b-comunidad').hidden = $('#b-copiar').hidden = $('#b-mientras').hidden = true; if (vista !== 'espera') ir('espera'); }
  function suceso(q, d) {
    clearInterval(reloj); Identidad.sala(q === 'codigo' ? d : ''); Pestana.pon(q === 'codigo' ? 'Esperando a tu amigo…' : q === 'buscando' ? 'Buscando rival…' : '');
    if (q === 'buscando') { if (!suceso.t0) { Nube.trae(); Nube.cuenta('busca'); } const t0 = suceso.t0 = suceso.t0 || Date.now(), p = () => { const s = Math.floor((Date.now() - t0) / 1000); pantalla('Buscando rival', `Llevas ${s} s. Ya avisamos a quien está libre: en cuanto alguien acepte, empieza la partida. Puedes ir a otra pestaña: sonará al encontrar rival.`); Pestana.pon(`Buscando rival… ${s} s`); $('#b-mientras').hidden = s < 15 || !Nube.lista.length; }; p(); reloj = setInterval(p, 1000); }
    else if (q === 'entrando') pantalla('Entrando a la sala', 'Saludando al rival…');
    else if (q === 'codigo') { pantalla('Sala creada', 'Dale este código a tu amigo. Empieza en cuanto entre.'); const c = $('#p-espera .cod'); c.textContent = d; c.hidden = $('#b-copiar').hidden = false; $('#p-espera .b-comunidad').hidden = !Identidad.cuenta; $('#b-copiar').textContent = 'Copiar código'; }
    else if (q === 'empieza') { suceso.t0 = 0; ir('inicio'); }
    else if (q === 'error') { suceso.t0 = 0; if (document.body.classList.contains('en-menu')) { const v = viendo ? 'mirar' : 'jugar'; ir(v); $('#p-' + v + ' .error').textContent = d; } }
  }
  const red = f => async (...a) => { await espera(); if (!Red.vivo) { ir('jugar'); return $('#p-jugar .error').textContent = 'No hay conexión con el servidor. Revisa tu internet. Mientras, puedes jugar contra bots.'; } f(...a); };

  /* ----- quién está conectado ----- */
  const TXT = { menu: 'En el menú', buscando: 'Buscando rival', sala: 'Esperando en una sala', bot: 'Contra un bot', viendo: 'Mirando una partida', jugando: 'Jugando', tutorial: 'En el tutorial' };
  // las partidas que se pueden mirar: entre jugadores y contra bots
  function partidas(g) {
    const m = new Map(), T = (x, d) => String(x || d).slice(0, 20), num = x => Number.isFinite(x) ? Math.max(0, Math.round(x)) : 0;
    g.filter(x => (x.estado === 'jugando' || x.estado === 'bot') && x.sala).forEach(x => { const s = x.silla === 1 ? 1 : 0, p = m.get(x.sala) || { sala: String(x.sala), n: [], bot: x.estado === 'bot', turno: 0 }; p.n[s] = T(x.nombre, 'Invitado'); p.n[1 - s] = p.n[1 - s] || T(x.rival, 'Rival'); p.h = p.h || []; p.h[s] = x.heroe; p.h[1 - s] = p.h[1 - s] || x.heroeR; if (num(x.turno) >= p.turno && Array.isArray(x.vida)) { p.turno = num(x.turno); p.vida = [num(x.vida[0]), num(x.vida[1])]; } m.set(x.sala, p); });
    return [...m.values()].map(p => ({ ...p, a: p.n[0], b: p.n[1] })).sort((a, b) => a.bot - b.bot || b.turno - a.turno);
  }
  const mirarla = sala => { viendo = true; $('#gente').classList.remove('ve'); Mesa.cancelar(); red(() => { pantalla('Entrando a mirar', 'Buscando la partida…'); Mesa.espectar(sala, suceso); Logros.da('mira'); })(); };
  function gente() {
    Social.avisos();
    const g = Mesa.gente(), l = $('#gente .lista-g'), n = g.length, mesas = partidas(g), enMenu = document.body.classList.contains('en-menu');
    $$('.nro').forEach(e => { e.textContent = n; }); const bus = g.filter(x => x.estado === 'buscando' && x.id !== Red.id).length; $('#n-buscan').textContent = !Red.vivo ? 'Conectando…' : bus ? (bus === 1 ? '1 persona busca rival' : bus + ' personas buscan rival') : 'Nadie busca rival todavía'; $('.jugar').classList.toggle('arde', !!bus); $('#gente .est').textContent = Red.vivo ? '' : 'Sin conexión. Reintentando…'; l.replaceChildren();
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
  function ponNombre() { $('#b-nombre span').textContent = Identidad.nombre(); $('#b-nombre small').textContent = Identidad.cuenta ? 'Cuenta de la comunidad' : 'Cuenta de invitado'; $('#b-nombre .foto').style.setProperty('--h', heroeN(Identidad.heroe())); $('#t-cuenta').textContent = Identidad.cuenta ? `Juegas como ${Identidad.cuenta}, con tu cuenta de la comunidad. Tus victorias en línea cuentan para el ranking.` : `Juegas como ${Identidad.nombre()}, de invitado. Tu héroe, tus mazos y tus logros se guardan solo en este dispositivo.`; Campamento.viste(); }

  // la cuenta de la comunidad (../comun/cuenta.js) trae su propia burbuja: aquí se esconde y se abre desde nuestros botones, con la ropa del juego
  let burbuja = null; const comunidad = () => burbuja && burbuja.querySelector('.o').click();
  function viste() {
    const h = [...document.body.children].find(e => e.shadowRoot && e.shadowRoot.querySelector('.b')); if (!h) return setTimeout(viste, 200); h.id = 'cuenta'; burbuja = h.shadowRoot; const e = document.createElement('style');
    e.textContent = `.b,.t{font-family:PixCarta,sans-serif!important;font-weight:400!important}.o,.t[hidden]{display:none!important}.b{left:50%!important;bottom:auto!important;top:50%}.p{left:0!important;bottom:auto!important;translate:-50% -50%;width:min(330px,90vw)!important;border:3px solid #b07a2c!important;border-radius:0!important;background:#1b1210!important;box-shadow:0 0 0 3px #0c0605,0 0 0 100vmax #000a!important;padding:16px!important;font-size:17px}.p h4{color:#ffe44a!important;font-size:22px!important;font-weight:400;text-align:center}.p small{color:#f3ddb0!important;font-size:16px}.p a,.p button.x{font:400 17px PixCarta,sans-serif!important;border-radius:0!important;background:#54331c!important;color:#ffedc8!important;border:3px solid #b07a2c!important;box-shadow:0 0 0 2px #0c0605}.t{border-radius:0!important;border-color:#b07a2c!important;background:#1b1210!important}.t button{border-radius:0!important;font-family:PixCarta,sans-serif!important;font-weight:400!important}`; h.shadowRoot.append(e);
    addEventListener('pointerdown', x => burbuja.querySelector('.p') && !x.composedPath().includes(burbuja.querySelector('.p')) && comunidad());
  }
  // los rivales de los bots, vivos en su cueva
  const BICHOS = { facil: ['rata-marsupial', 'sewers'], normal: ['esqueleto', 'prison'], dificil: ['enano-monje', 'city'], experto: ['enano-mago', 'caves'], pesadilla: ['ojo-demoniaco', 'halls'] };
  function bicho(c, [id, sala]) { const f = ANIMACIONES[id], a = f.a.reposo, g = c.getContext('2d'), h = new Image(), por = () => Math.floor(h.width / f.w); c.width = f.w; c.height = f.h; c.parentNode.style.backgroundImage = `url(assets/ui/fondo-${sala}.png)`; c.style.setProperty('--w', f.w); let n = -1; const p = () => { const q = a.c[Math.floor(performance.now() / 1000 * a.fps) % a.c.length]; if (q === n) return; n = q; g.clearRect(0, 0, f.w, f.h); g.drawImage(h, q % por() * f.w, Math.floor(q / por()) * f.h, f.w, f.h, 0, 0, f.w, f.h); }; h.onload = () => { p(); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(() => vista === 'bots' && Motor.pausa && p(), 100); }; h.src = 'assets/sprites/' + f.hoja; }

  function iniciar() {
    ['ventana', 'madera', 'madera-h', 'rojo', 'rojo-h', 'casilla', 'iconos', 'medallas', 'podio'].forEach(n => { const i = new Image(); i.src = `assets/ui/n/${n}.png`; (iniciar.pre = iniciar.pre || []).push(i); });
    setTimeout(() => HEROES.forEach(([h]) => { const i = new Image(); i.src = `assets/ui/heroe-${h}.webp`; iniciar.pre.push(i); }), 2500);
    FondoMenu.iniciar($('#ruinas')).catch(e => console.error(e)); cargado.then(() => Campamento.listo()); abre(); ponNombre(); Novedades.punto(); $('#p-inicio').addEventListener('pointerdown', e => e.target.id === 'p-inicio' && Campamento.toca(e.clientX, e.clientY)); cargado.then(() => Biblioteca.iniciar());
    addEventListener('pointerdown', () => cargado.then(sonido), { once: true }); addEventListener('keydown', () => cargado.then(sonido), { once: true });
    $$('[data-ir]').forEach(b => b.onclick = async () => { if (b.dataset.ir !== 'inicio') await cargado; ir(b.dataset.ir); }); $$('.atras').forEach(b => b.onclick = () => ir(b.dataset.a)); $$('[data-wa]').forEach(b => b.onclick = () => window.open('https://chat.whatsapp.com/BEusdZ3OmNbCJezWAp8MCT?s=cl&p=a&iam=2', '_blank', 'noopener'));
    $$('#ajustes [role=tab]').forEach(b => b.onclick = () => { $$('#ajustes [role=tab]').forEach(x => x.setAttribute('aria-selected', x === b)); $$('#ajustes section').forEach(x => x.hidden = x.dataset.aj !== b.dataset.aj); }); $('#b-perfil').onclick = () => Social.perfil();
    $$('.b-comunidad').forEach(b => b.onclick = e => { e.stopPropagation(); comunidad(); });
    $('#niveles').replaceChildren(...Object.entries(NIVELES).map(([k, n]) => { const b = el('button', 'op' + (k === 'normal' ? ' principal' : '')); b.dataset.nivel = k; const q = el('span', 'cueva'), c = el('canvas'); q.append(c); bicho(c, BICHOS[k]); const v = el('span', 'calaveras'); v.append(...Array.from({ length: Object.keys(NIVELES).indexOf(k) + 1 }, () => Filtros.icono(27))); b.append(q, el('b', '', n.n), v, el('small', '', n.d)); return b; })); $$('[data-nivel]').forEach(b => b.onclick = () => bot(b.dataset.nivel)); $('#b-tutorial').onclick = async () => { await espera(); Mesa.estado({ estado: 'tutorial' }); Tutorial.jugar(); };
    $('#b-emparejar').onclick = red(() => Mesa.buscar(suceso)); $('#b-crear').onclick = red(() => Mesa.crear(suceso)); const deja = () => { clearInterval(reloj); suceso.t0 = 0; Mesa.cancelar(); Identidad.sala(''); Pestana.pon(''); }; $('#b-cancelar').onclick = () => { deja(); ir('jugar'); };
    // mientras juega contra un mazo, si alguien busca partida le sale el aviso de siempre
    $('#b-mientras').onclick = () => { const l = Nube.lista, d = l[Math.floor(Math.random() * l.length)]; deja(); bot('dificil', d); }; $('#b-duelos').onclick = duelos;
    $('#codigo').oninput = e => e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); $('#f-sala').onsubmit = e => { e.preventDefault(); const c = $('#codigo').value; if (c.length !== 4) return $('#p-jugar .error').textContent = 'El código tiene 4 letras o números.'; red(() => Mesa.entrar(c, suceso))(); };
    $('#b-copiar').onclick = async () => { try { await navigator.clipboard.writeText($('#p-espera .cod').textContent); $('#b-copiar').textContent = 'Copiado'; } catch { $('#b-copiar').textContent = 'Cópialo a mano'; } };
    $$('.b-gente').forEach(b => b.onclick = () => { gente(); $('#gente').classList.toggle('ve'); }); $('.cierra-g').onclick = () => $('#gente').classList.remove('ve'); addEventListener('pointerdown', e => !e.target.closest('#gente,.b-gente') && $('#gente').classList.remove('ve'));
    $('#b-nombre').onclick = () => Social.perfil(); Social.iniciar({ alCambiar: ponNombre, unirse: sala => { if (!document.body.classList.contains('en-menu')) salir(); viendo = false; red(() => Mesa.unirse(sala, suceso))(); } });
    Red.alCambiar(gente); gente(); Version.iniciar(); Nube.iniciar(); Tablon.iniciar();
    $('.jugar-d').onclick = () => bot('dificil', null, Diario.hoy()); Diario.punto(); Aplicacion.iniciar();
    // primero la cuenta; después, lo demás. La burbuja de la comunidad (comun/cuenta.js) se carga con la sesión ya puesta
    Acceso.iniciar({ alAplicar() { const u = Acceso.usuario(); Identidad.cuenta = u ? u.nombre : ''; Logros.recarga(); if (Mazos.lista) { Mazos.recarga(); if (vista === 'mazos') Mazos.estante(); } Campamento.refresca(); ponNombre(); Diario.punto(); Mesa.estado(Mesa.yo); } });
    const inv = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4), vuelve = sessionStorage.getItem('relics.vuelve');
    const dentro = (async () => {
      if (!vuelve) await Aplicacion.mira(); const u = await Acceso.entra(); await cargado; Mesa.vestibulo(gente); gente();
      if (u) { if (u.recien) await Promise.race([Acceso.sincroniza(), new Promise(r => setTimeout(r, 7000))]); else Acceso.sincroniza(); if (EN_WEB) { const s = document.createElement('script'); s.src = '../comun/cuenta.js?v=65'; s.onload = () => Cuenta.listo.then(c => { viste(); if (c) Identidad.envia(); $$('.b-comunidad').forEach(b => { if (!b.closest('#p-espera')) b.hidden = !!b.closest('#p-ranking'); }); }); document.head.append(s); } }
      const nuevo = Identidad.nueva && !vuelve; if (nuevo) await Social.perfil(true); if (nuevo && !inv && !Logros.tiene('tutorial') && await Pregunta.abre({ titulo: '¿Es tu primera vez?', texto: 'Una partida corta te enseña a jugar en unos minutos.', si: 'Aprender a jugar', no: 'Ya sé jugar' })) return $('#b-tutorial').click(); miMazo();
    })();
    // invitación de la comunidad: ?sala=CODIGO entra solo
    if (inv) { const u = new URL(location.href); u.searchParams.delete('sala'); history.replaceState(null, '', u); dentro.then(async () => { for (let i = 0; i < 40 && !Red.vivo; i++) await new Promise(r => setTimeout(r, 200)); red(() => Mesa.entrar(inv, suceso))(); }); }
    dentro.then(() => { if (!inv && sessionStorage.getItem('relics.vuelve')) red(() => { if (Mesa.volver(suceso)) pantalla('Volviendo a tu partida', 'Un momento…'); })(); });
  }
  return { iniciar, bot, listo: () => { listo(); window.LISTO = true; Aplicacion.listo(); }, abre, fuera, ir };
})();

/* Tutorial: una partida corta de verdad, con una indicación cada vez. Avanza cuando haces lo que pide */
const Tutorial = (() => {
  const $ = s => document.querySelector(s); let i = -1;
  const PASOS = [
    ['Esta es tu meta: dejar en 0 la vida del héroe rival, el de arriba. Las cuatro reliquias a su lado son parte de él: golpear una también le quita vida. La vida de los dos está en los letreros de la izquierda.'],
    ['Abajo tienes tu mano. El número junto a la moneda es lo que cuesta cada carta, y ahora tienes 2 de oro. Arrastra una criatura que puedas pagar hasta tu fila azul.', 'jugar'],
    ['Las criaturas descansan el turno en que llegan. Pulsa el botón rojo para terminar tu turno.', 'pasar'],
    ['Cada turno tienes 1 de oro más. El círculo que brilla dice qué criatura puede actuar: tócala y llévala a una casilla dorada.', 'mover'],
    ['En cada turno una criatura se mueve o ataca, no las dos cosas. Te queda oro: pulsa «Robar», junto a tu nombre, para sacar una carta por 2.', 'robar'],
    ['¿Una carta no te sirve? Tócala y pulsa «Tirar», o arrástrala hasta ese botón. Haz la prueba con una.', 'tirar'],
    ['Sigue avanzando y termina tus turnos. Si un enemigo queda al alcance, su casilla se pone roja: atácalo. No se puede saltar ni disparar por encima de nadie, sea tuyo o del rival.', 'atacar'],
    ['Si un enemigo llega justo delante de tu héroe o de una reliquia, tócala y golpéalo: 1 de daño por turno cada una. Quien recibe un golpe de cerca lo devuelve, si sobrevive. El escudo se gasta antes que la vida. Y si matas de cerca a una criatura, la tuya avanza a su casilla. Deja el dedo sobre una ficha para verla en grande con sus efectos.'],
    ['Desde el turno 30 llega la muerte súbita: los dos héroes pierden vida en cada ronda, cada vez más. Gana quien resista. ¡Ya sabes jugar! Puedes acabar esta partida o salir desde los ajustes.']
  ];
  function pinta() { const g = $('#guia'), p = PASOS[i]; g.hidden = !p; g.classList.toggle('meta', i === 0); if (!p) return zona(); requestAnimationFrame(zona); g.querySelector('p').textContent = p[0]; g.querySelector('button').hidden = !!p[1]; g.querySelector('button').textContent = i === PASOS.length - 1 ? 'Entendido' : 'Seguir'; }
  $('#guia button').onclick = () => { i++; if (i === PASOS.length) Logros.da('tutorial'); pinta(); };
  return {
    jugar() { const c = n => 'criatura-' + n, l = [c('gnoll-explorador'), c('rata-albina'), c('cangrejo'), c('rata-marsupial'), c('serpiente')], r = [c('rata-marsupial'), c('rata-albina')]; empezar({ modo: 'tutorial', nivel: 'facil', nombres: ['Tú', 'Maestro'], heroes: [Identidad.heroe(), 'mage'], mazos: [Array.from({ length: 40 }, (_, k) => l[k % l.length]), Array.from({ length: 40 }, (_, k) => r[k % 2])] }); },
    empezar() { i = 0; pinta(); }, hizo(b, t) { if (b === 'yo' && PASOS[i] && PASOS[i][1] === t) { i++; pinta(); Sonido.suena('oro'); } }, fin() { i = -1; $('#guia').hidden = true; }
  };
})();
