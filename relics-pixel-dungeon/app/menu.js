/* Menú: pantallas, conectados y tutorial */
const Menu = (() => {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let listo, cargado = new Promise(r => listo = r), sonando = null, vista = 'inicio';
  // el navegador solo deja sonar después del primer toque
  const sonido = () => sonando = sonando || Sonido.abrir();
  function ir(p) { vista = p; $('#menu').dataset.p = p; if (p === 'mazos') Mazos.estante(); if (p === 'jugar' || p === 'bots') mazos(); $$('.error').forEach(e => e.textContent = ''); $('#menu').scrollTop = 0; }
  function mazos() { $$('.s-mazo').forEach(s => { s.replaceChildren(...Mazos.lista.map(m => { const o = el('option', '', m.nombre); o.value = m.id; return o; })); if (!Mazos.lista.length) s.append(el('option', '', 'Mazo al azar')); else s.value = Mazos.activo.id; s.onchange = () => { Mazos.usar(s.value); mazos(); }; }); }
  async function espera() { $('#cargando').classList.add('ve'); await cargado; const s = navigator.userActivation && !navigator.userActivation.hasBeenActive ? [] : await Promise.race([sonido(), new Promise(r => setTimeout(r, 12000))]); window.SIN_CARGAR = s; $('#cargando').classList.remove('ve'); }
  async function bot(nivel) { await espera(); Mesa.estado({ estado: 'bot' }); empezar({ modo: 'bot', nivel, nombres: ['Tú', 'Bot ' + (nivel === 'facil' ? 'fácil' : 'normal')], mazos: [Mazos.paraJugar(), Mazos.completa()] }); }
  function abre() { Motor.pausa = true; document.body.classList.add('en-menu'); delete document.body.dataset.modo; FondoMenu.prende(true); Sonido.musica('theme_1'); ir('inicio'); gente(); }
  function fuera() { Motor.pausa = false; document.body.classList.remove('en-menu'); FondoMenu.prende(false); $('#gente').classList.remove('ve'); requestAnimationFrame(() => dispatchEvent(new Event('resize'))); }

  /* ----- jugar en línea ----- */
  let reloj = 0;
  function pantalla(t, txt) { $('#p-espera h2').textContent = t; $('#p-espera .txt').textContent = txt; $('#p-espera .cod').hidden = $('#b-copiar').hidden = true; if (vista !== 'espera') ir('espera'); }
  function suceso(q, d) {
    clearInterval(reloj); Identidad.sala(q === 'codigo' ? d : '');
    if (q === 'buscando') { const t0 = suceso.t0 = suceso.t0 || Date.now(), p = () => { const s = Math.floor((Date.now() - t0) / 1000); pantalla('Buscando rival', `Llevas ${s} s. En cuanto alguien más busque, empieza la partida.`); }; p(); reloj = setInterval(p, 1000); }
    else if (q === 'entrando') pantalla('Entrando a la sala', 'Saludando al rival…');
    else if (q === 'codigo') { pantalla('Sala creada', 'Dale este código a tu amigo. Empieza en cuanto entre.'); const c = $('#p-espera .cod'); c.textContent = d; c.hidden = $('#b-copiar').hidden = false; $('#b-copiar').textContent = 'Copiar código'; }
    else if (q === 'empieza') { suceso.t0 = 0; ir('inicio'); }
    else if (q === 'error') { suceso.t0 = 0; if (document.body.classList.contains('en-menu')) { ir('jugar'); $('#p-jugar .error').textContent = d; } }
  }
  const red = f => async (...a) => { await espera(); if (!Red.vivo) { ir('jugar'); return $('#p-jugar .error').textContent = 'No hay conexión con el servidor. Revisa tu internet.'; } f(...a); };

  /* ----- quién está conectado ----- */
  const TXT = { menu: 'En el menú', buscando: 'Buscando rival', sala: 'Esperando en una sala', bot: 'Contra un bot', viendo: 'Mirando una partida', jugando: 'Jugando', tutorial: 'En el tutorial' };
  function gente() {
    const g = Mesa.gente(), l = $('#gente .lista-g'), jug = g.filter(x => x.estado === 'jugando' && x.sala), mesas = new Map(); jug.forEach(x => { const m = mesas.get(x.sala) || []; m[x.silla === 1 ? 1 : 0] = x; mesas.set(x.sala, m); }); const n = g.length;
    $$('.nro').forEach(e => { e.textContent = n; }); $('#gente .est').textContent = Red.vivo ? '' : 'Sin conexión. Reintentando…'; l.replaceChildren();
    if (mesas.size) l.append(el('h3', '', 'Partidas en curso'));
    mesas.forEach((m, sala) => { const a = m[0] || m[1], f = el('div', 'mesa'), t = el('span'); t.append(el('b', '', String((m[0] || {}).nombre || a.rival).slice(0, 20)), ' contra ', el('b', '', String((m[1] || {}).nombre || a.rival).slice(0, 20))); f.append(t); if (Mesa.yo.sala !== sala && document.body.classList.contains('en-menu')) { const b = el('button', '', 'Mirar'); b.onclick = () => { $('#gente').classList.remove('ve'); Mesa.cancelar(); red(() => { pantalla('Entrando a mirar', 'Buscando la partida…'); Mesa.espectar(sala, suceso); })(); }; f.append(b); } l.append(f); });
    l.append(el('h3', '', 'En el juego')); g.filter(x => !(x.estado === 'jugando' && x.sala)).sort((a, b) => (b.id === Red.id) - (a.id === Red.id) || String(a.nombre).localeCompare(String(b.nombre))).slice(0, 60).forEach(x => { const f = el('div', 'uno e-' + (TXT[x.estado] ? x.estado : 'menu')); f.append(el('b', '', String(x.nombre || 'Invitado').slice(0, 20) + (x.id === Red.id ? ' (tú)' : '')), el('small', '', TXT[x.estado] || TXT.menu)); l.append(f); });
    if (n < 2 && Red.vivo) l.append(el('p', 'solo', 'Ahora mismo solo estás tú. Pásale el enlace a un amigo.'));
  }
  function ponNombre() { $('#b-nombre span').textContent = Identidad.nombre(); }

  // la burbuja de la cuenta solo se ve en el inicio y en las pantallas de jugar: en partida y en los mazos taparía cosas
  function burbuja() { const h = [...document.body.children].find(e => e.shadowRoot && e.shadowRoot.querySelector('.b')); if (!h) return setTimeout(burbuja, 200); h.id = 'cuenta'; const e = document.createElement('style'); e.textContent = ':host(.fuera) .b,.t[hidden]{display:none}'; h.shadowRoot.append(e); const v = () => h.classList.toggle('fuera', !document.body.classList.contains('en-menu') || $('#menu').dataset.p === 'mazos'); new MutationObserver(v).observe(document.body, { attributes: true }); new MutationObserver(v).observe($('#menu'), { attributes: true }); document.body.classList.add('con-cuenta'); v(); }

  function iniciar() {
    FondoMenu.iniciar($('#ruinas')).catch(e => console.error(e)); abre(); ponNombre();
    addEventListener('pointerdown', () => cargado.then(sonido), { once: true }); addEventListener('keydown', () => cargado.then(sonido), { once: true });
    $$('[data-ir]').forEach(b => b.onclick = async () => { if (b.dataset.ir !== 'inicio') await cargado; ir(b.dataset.ir); }); $$('.atras').forEach(b => b.onclick = () => ir('inicio'));
    $$('[data-obra]').forEach(b => b.onclick = () => { const a = b.dataset.obra === 'Acerca de'; $('#p-obra h2').textContent = b.dataset.obra; $('#p-obra .txt').textContent = b.dataset.t; $('#p-obra .prox').hidden = $('#p-obra .ic').hidden = a; ir('obra'); });
    $$('[data-nivel]').forEach(b => b.onclick = () => bot(b.dataset.nivel)); $('#b-tutorial').onclick = async () => { await espera(); Mesa.estado({ estado: 'tutorial' }); Tutorial.jugar(); }; $('#b-ajustes2').onclick = () => cargado.then(abreAjustes);
    $('#b-emparejar').onclick = red(() => Mesa.buscar(suceso)); $('#b-crear').onclick = red(() => Mesa.crear(suceso)); $('#b-cancelar').onclick = () => { clearInterval(reloj); suceso.t0 = 0; Mesa.cancelar(); Identidad.sala(''); ir('jugar'); };
    $('#codigo').oninput = e => e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); $('#f-sala').onsubmit = e => { e.preventDefault(); const c = $('#codigo').value; if (c.length !== 4) return $('#p-jugar .error').textContent = 'El código tiene 4 letras o números.'; red(() => Mesa.entrar(c, suceso))(); };
    $('#b-copiar').onclick = async () => { try { await navigator.clipboard.writeText($('#p-espera .cod').textContent); $('#b-copiar').textContent = 'Copiado'; } catch { $('#b-copiar').textContent = 'Cópialo a mano'; } };
    $$('.b-gente').forEach(b => b.onclick = () => { gente(); $('#gente').classList.toggle('ve'); }); $('.cierra-g').onclick = () => $('#gente').classList.remove('ve'); addEventListener('pointerdown', e => !e.target.closest('#gente,.b-gente') && $('#gente').classList.remove('ve'));
    const d = $('#d-nombre'); $('#b-nombre').onclick = () => { if (Identidad.cuenta) return; d.classList.add('ve'); const i = d.querySelector('input'); i.value = Identidad.nombre(); i.select(); }; d.onclick = e => e.target === d && d.classList.remove('ve'); d.querySelector('form').onsubmit = e => { e.preventDefault(); Identidad.poner(d.querySelector('input').value); d.classList.remove('ve'); ponNombre(); Mesa.estado(Mesa.yo); };
    Mesa.vestibulo(gente); Red.alCambiar(gente); gente();
    // dentro de la página de juegos de la comunidad se usa la cuenta
    const cuenta = !EN_WEB ? Promise.resolve() : new Promise(ok => { const s = document.createElement('script'); s.src = '../comun/cuenta.js?v=65'; s.onerror = ok; s.onload = () => Cuenta.listo.then(u => { burbuja(); if (u) { Identidad.cuenta = u.nombre; ponNombre(); Mesa.estado(Mesa.yo); Identidad.envia(); } else $('#b-cuenta').hidden = false; ok(); }); document.head.append(s); setTimeout(ok, 6000); });
    // invitación de la comunidad: ?sala=CODIGO entra solo
    const inv = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); if (inv) { const u = new URL(location.href); u.searchParams.delete('sala'); history.replaceState(null, '', u); Promise.all([cargado, cuenta]).then(async () => { for (let i = 0; i < 40 && !Red.vivo; i++) await new Promise(r => setTimeout(r, 200)); red(() => Mesa.entrar(inv, suceso))(); }); }
    cargado.then(() => { if (!inv && sessionStorage.getItem('relics.vuelve')) red(() => { if (Mesa.volver(suceso)) pantalla('Volviendo a tu partida', 'Un momento…'); })(); });
  }
  return { iniciar, listo: () => { listo(); window.LISTO = true; }, abre, fuera, ir };
})();

/* Tutorial: una partida corta de verdad, con una indicación cada vez. Avanza cuando haces lo que pide */
const Tutorial = (() => {
  const $ = s => document.querySelector(s); let i = -1;
  const PASOS = [
    ['Esta es tu meta: dejar en 0 la vida del héroe rival, el de arriba. La vida de los dos está en los letreros de la izquierda.'],
    ['Abajo tienes tu mano. El número junto a la moneda es lo que cuesta cada carta, y ahora tienes 2 de oro. Arrastra una criatura que puedas pagar hasta tu fila azul.', 'jugar'],
    ['Las criaturas descansan el turno en que llegan. Pulsa el botón rojo para terminar tu turno.', 'pasar'],
    ['Cada turno tienes 1 de oro más. El círculo que brilla dice qué criatura puede actuar: tócala y llévala a una casilla dorada.', 'mover'],
    ['En cada turno una criatura se mueve o ataca, no las dos cosas. Te queda oro: toca tu mazo, a la izquierda de tu héroe, para robar una carta por 2.', 'robar'],
    ['¿Una carta no te sirve? Arrástrala a la pila de la derecha de tu héroe. Haz la prueba con una.', 'tirar'],
    ['Sigue avanzando y termina tus turnos. Cuando tengas un enemigo al alcance, su casilla se pone roja: atácalo.', 'atacar'],
    ['Quien recibe un golpe de cerca lo devuelve, si sobrevive. El escudo se gasta antes que la vida. ¡Ya sabes jugar! Puedes acabar esta partida o salir desde los ajustes.']
  ];
  function pinta() { const g = $('#guia'), p = PASOS[i]; g.hidden = !p; if (!p) return; g.querySelector('p').textContent = p[0]; g.querySelector('button').hidden = !!p[1]; g.querySelector('button').textContent = i === PASOS.length - 1 ? 'Entendido' : 'Seguir'; }
  $('#guia button').onclick = () => { i++; pinta(); };
  return {
    jugar() { const c = n => 'criatura-' + n, l = [c('gnoll-explorador'), c('rata-albina'), c('cangrejo'), c('rata-marsupial'), c('serpiente')], r = [c('rata-marsupial'), c('rata-albina')]; empezar({ modo: 'tutorial', nivel: 'facil', nombres: ['Tú', 'Maestro'], mazos: [Array.from({ length: 40 }, (_, k) => l[k % l.length]), Array.from({ length: 40 }, (_, k) => r[k % 2])] }); },
    empezar() { i = 0; pinta(); }, hizo(b, t) { if (b === 'yo' && PASOS[i] && PASOS[i][1] === t) { i++; pinta(); Sonido.suena('oro'); } }, fin() { i = -1; $('#guia').hidden = true; }
  };
})();
