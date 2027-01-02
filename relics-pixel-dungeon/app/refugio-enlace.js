/* Une el refugio con el juego. El refugio es otra página (aldea.html) que se abre aquí dentro, en un marco: así no se recarga nada,
   sigues conectado y te llegan los avisos de quien busca partida. Aquí solo se lee y se toca lo guardado (relics.refugio) con el refugio cerrado. */
const ElRefugio = (() => {
  const $ = s => document.querySelector(s), CL = 'relics.refugio', SEMILLAS = ['sol', 'sol', 'fuego', 'fuego', 'hielo', 'tormenta', 'real', 'estrella'], TOPE = 6, PLANTA = { sol: ['Hierba solar', 3], fuego: ['Flor de fuego', 1], hielo: ['Capullo helado', 4], tormenta: ['Enredadera', 5], real: ['Realeza de mago', 7], estrella: ['Flor estelar', 9] }; let marco = null;
  const lee = () => { try { const s = JSON.parse(localStorage.getItem(CL)); return s && s.v === 1 && Array.isArray(s.bichos) ? s : null; } catch { return null; } }, tiene = () => Logros.tiene('tutorial');
  const buenos = l => l.map(b => b && Tintes.conoce(b.id) ? { id: b.id, v: b.v === 1 || b.v === 2 ? b.v : 0, n: String(b.n || '').slice(0, 14) } : null), busca = (s, u) => s.bichos.find(b => b.u === u);
  const enInicio = () => { const s = tiene() && lee(); return s ? buenos((s.inicio || []).map(u => busca(s, u))).filter(Boolean).slice(0, 3) : []; }, enReliquias = () => { const s = tiene() && lee(); return s ? buenos([0, 1, 2, 3].map(i => busca(s, (s.reliquias || [])[i]))) : []; };
  // para el menú de personalización: todas las que tienes, quién está en cada reliquia y cambiarlo. Si ya estaba en otro sitio, se intercambian
  const todas = () => { const s = tiene() && lee(); return s ? s.bichos.filter(b => b && Tintes.conoce(b.id)).map(b => ({ u: b.u, ...buenos([b])[0] })) : []; }, puestas = () => { const s = tiene() && lee(); return [0, 1, 2, 3].map(i => { const u = s ? (s.reliquias || [])[i] : null; return u != null && busca(s, u) ? u : null; }); };
  function ponReliquia(i, u) { const s = !marco && tiene() && lee(); if (!s || (u != null && !busca(s, u))) return false; const l = puestas(), j = u == null ? -1 : l.indexOf(u); if (j >= 0) l[j] = l[i]; l[i] = u; s.reliquias = l; s.ts = Date.now(); try { localStorage.setItem(CL, JSON.stringify(s)); } catch { return false; } return true; }
  // para los logros: cuántas criaturas, cromos del álbum y mascotas puestas
  const cuantos = () => { const s = tiene() && lee(); return s ? { bichos: s.bichos.length, album: Object.values(s.album || {}).filter(Boolean).length, puestas: puestas().filter(u => u != null).length } : null; };
  // las que manda otro jugador: siempre cuatro sitios y solo criaturas que existen
  const limpias = l => Array.isArray(l) ? buenos([0, 1, 2, 3].map(i => l[i] && typeof l[i] === 'object' ? l[i] : null)) : [];
  // el botón del inicio: Tutorial hasta que lo terminas; desde entonces, Refugio
  function pinta() {
    const b = $('#b-tutorial'), ya = tiene(), s = ya && lee(), hoy = Date.now(), hecho = x => x && !x.mustia && x.ini + x.dur <= hoy; b.classList.toggle('refugio', ya); b.querySelector('span').textContent = ya ? 'Refugio' : 'Tutorial'; $('#b-repite').hidden = !ya;
    b.querySelector('em').textContent = !ya ? '' : !s || !s.aldea ? '¡Nuevo!' : Object.values(s.aldea.huerto || {}).some(m => hecho(m.p)) ? '¡Listo!' : '';
    const r = rocio(), q = $('#b-rocio'); q.hidden = r == null; q.querySelector('b').textContent = r || 0; q.setAttribute('aria-label', `Tienes ${r || 0} gotas de rocío. Ir al refugio`);
  }
  function abre() {
    if (marco) return; Campamento.prende(false); FondoMenu.prende(false); Sonido.fija(localStorage.getItem('relics.cancion')); Sonido.musica('refugio'); marco = document.createElement('iframe'); marco.id = 'marco-refugio'; marco.title = 'El refugio'; marco.allow = 'autoplay; fullscreen'; marco.src = 'aldea.html?dentro' + (window.VISITA ? '&visita' : '') + (new URLSearchParams(location.search).has('local') ? '&local' : '') + '&v=' + ($('meta[name=version]').content || ''); marco.onload = () => marco && marco.contentWindow.focus(); document.body.append(marco); document.body.classList.add('en-refugio'); Mesa.estado(Mesa.yo);
  }
  /* Visitas: el canal del refugio (quien está dentro y quien llega a ayudar) se cierra con el marco. vivo: la clave del dueño si está dentro; vacío, solo pasear */
  let canal = null;
  window.canalRefugio = clave => canal = Red.abre('relics-refugio-' + clave, { nombre: Identidad.nombre() });
  window.miRed = () => ({ id: Red.id, clave: Comunidad.clave(), nombre: Identidad.nombre(), heroe: Identidad.heroe() });
  async function visita(nombre, vivo) {
    let r; try { r = await Comunidad.rpc('relics_visita', { p_nombre: nombre }); } catch (e) { return Comunidad.aviso(e && e.estado === 404 ? 'Las visitas todavía no están disponibles.' : 'No se pudo abrir su refugio. Revisa tu internet.'); }
    if (!r || !r.aldea) return Comunidad.aviso(`${nombre} todavía no tiene refugio.`); if (marco) return; window.VISITA = { nombre, refugio: r, clave: vivo || '' }; abre();
  }
  // sigue: true cuando se cierra porque empieza otra cosa (una partida, otra pantalla)
  function cierra(sigue) {
    if (!marco) return; try { marco.contentWindow.guardaRefugio(); } catch { /* no llegó a cargar */ } marco.remove(); marco = null; window.VISITA = null; if (canal) { canal.manda('adios', { id: Red.id }); const c = canal; canal = null; setTimeout(() => c.cierra(), 400); } Mesa.estado(Mesa.yo); $('#gente').classList.remove('ve'); $('#chat').classList.remove('ve'); document.body.classList.remove('en-refugio'); Sonido.musica('theme_1'); Sonido.fija(''); pinta(); if (!sigue) { Campamento.prende(true); FondoMenu.prende(true); } Acceso.sincroniza();
  }
  // Ajustes desde el refugio: la misma ventana del juego, encima del marco
  const AJ = $('#ajustes'), comoMueve = () => localStorage.getItem('relics.moverse') || (matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(hover:hover)').matches ? 'joystick' : 'clics'), marca = () => document.querySelectorAll('#moverse .tres-op button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === comoMueve()));
  document.querySelectorAll('#moverse .tres-op button').forEach(b => b.onclick = () => { localStorage.setItem('relics.moverse', b.dataset.m); marca(); }); marca(); $('#cancion-r select').onchange = e => localStorage.setItem('relics.cancion', e.target.value);
  $('#b-acomoda').onclick = () => { $('#b-equis').click(); if (marco) marco.contentWindow.acomodaMandos(); };
  window.ajustesRefugio = () => { marca(); $('#cancion-r select').value = localStorage.getItem('relics.cancion') || ''; Menu.ajustes(); document.querySelector('#ajustes [role=tab][data-aj=pantalla]').click(); AJ.classList.add('ve'); };
  new MutationObserver(() => { if (marco && !AJ.classList.contains('ve')) { try { marco.contentWindow.alAjustar(); marco.contentWindow.focus(); } catch { /* aún cargando */ } } }).observe(AJ, { attributes: true, attributeFilter: ['class'] });
  // lo que abre otra pantalla necesita cerrar antes el refugio
  AJ.addEventListener('click', e => { if (marco && e.target.closest('#b-perfil,#b-repite,.b-comunidad,#b-sale,#b-app,#b-menu')) { AJ.classList.remove('ve'); cierra(); Menu.puertas.alSalir(); } }, true);
  window.cierraRefugio = () => { cierra(); Menu.puertas.alSalir(); };
  window.lasPuertas = () => Menu.puertas; window.elChat = Social; window.elGente = { get n() { return Mesa.gente().length; }, get abierto() { return $('#gente').classList.contains('ve'); }, alterna: () => $('#gente').classList.toggle('ve'), cierra: () => $('#gente').classList.remove('ve') }; window.elBuzon = { pendientes: () => Comunidad.pendientes, abre: () => { cierra(); Menu.puertas.alSalir(); Menu.ir('buzon'); } };
  // al cerrar el chat encima del refugio, el teclado vuelve al refugio
  document.addEventListener('click', e => { if (marco && e.target.closest && e.target.closest('.cierra-c,.cierra-g')) marco.contentWindow.focus(); }); document.addEventListener('keyup', e => { if (marco && e.key === 'Escape' && !Social.abierto) marco.contentWindow.focus(); });
  // lo que ganas para el refugio al acabar una partida tuya. Contra bot: 10 de rocío y una semilla al ganar, las 6 primeras del día. Contra persona: 40 o 10 las 6 primeras y
  // después 15 al ganar; con el mismo rival, cada partida del día paga la mitad que la anterior y la 5ª ya nada. El desafío del día, un huevo.
  // persona: null contra un bot, o { yo, rival, ronda } con la clave de cada cuenta. Lo que no paga por corta o por falta de cuenta tampoco gasta partida.
  // Devuelve lo ganado para que la pantalla final lo dibuje: cosas [{ k: rocio|semilla|huevo, n, x: qué es, y: cuál, col }], la nota (por qué salió menos o nada), cuántas llevas hoy y tu rocío
  const PAGA = { bot: 10, gana: 40, pierde: 10, luego: 15 }, MINIMO = 8, PARTE = ['', 'Premio a la mitad: ya jugaron hoy', 'Premio a la cuarta parte: ya jugaron 2 veces hoy', 'Premio a la octava parte: ya jugaron 3 veces hoy'];
  function premio(gana, reto, persona) {
    const s = !marco && tiene() && lee(); if (!s) return null; const d = new Date().toDateString(), cosas = [], g = s.ganado = s.ganado || { sem: 0, rocio: 0, huevo: 0 }; if (!s.partidas || s.partidas.d !== d) s.partidas = { d, n: 0 };
    const q = s.partidas, r = q.r = q.r || {}; q.p = q.p || 0; let rocio = 0, semilla = false, nota = '';   // n: contra bots; p: contra personas; r: cuántas contra cada rival
    if (reto && gana && s.reto !== reto) { s.reto = reto; s.huevos = (s.huevos || 0) + 1; g.huevo++; cosas.push({ k: 'huevo', n: 1, x: 'Huevo' }); }
    if (!persona) {
      if (q.n >= TOPE) nota = 'Ya jugaste las 6 con premio contra bots. Mañana hay más'; else { q.n++; if (gana) { rocio = PAGA.bot; semilla = true; } else nota = 'Contra bots solo hay premio al ganar'; }
    } else if (!persona.yo) nota = 'Sin cuenta no hay rocío contra personas'; else if (!persona.rival) nota = 'Tu rival no tiene cuenta: sin premio'; else if (persona.yo === persona.rival) nota = 'Los dos usan la misma cuenta: sin premio';
    else if (persona.ronda < MINIMO) nota = `Partida muy corta (menos de ${MINIMO} rondas): sin premio`;
    else {
      const v = Object.hasOwn(r, persona.rival) ? r[persona.rival] : 0, llena = q.p >= TOPE, base = llena ? (gana ? PAGA.luego : 0) : gana ? PAGA.gana : PAGA.pierde; r[persona.rival] = v + 1; q.p++;
      rocio = v < PARTE.length ? Math.floor(base / 2 ** v) : 0; semilla = gana && !v && !llena; nota = !base ? 'Pasadas las 6 primeras, solo hay rocío al ganar' : v >= PARTE.length ? `Sin premio: ya jugaron ${v} veces hoy` : PARTE[v] || (llena ? 'Premio menor: ya jugaste las 6 primeras de hoy' : '');
    }
    if (rocio) { s.rocio += rocio; g.rocio += rocio; cosas.push({ k: 'rocio', n: rocio, x: 'Gotas de rocío' }); }
    if (semilla) { const k = SEMILLAS[Math.floor(Math.random() * SEMILLAS.length)]; s.semillas[k] = (s.semillas[k] || 0) + 1; g.sem++; cosas.push({ k: 'semilla', n: 1, x: 'Semilla', y: PLANTA[k][0], col: PLANTA[k][1] }); }
    try { localStorage.setItem(CL, JSON.stringify(s)); } catch { return null; } const n = persona ? q.p : q.n;
    return { cosas, nota, n, tope: TOPE, lleva: n > TOPE ? `Partida ${n} de hoy contra personas: ahora ganar da ${PAGA.luego}` : `${n} de ${TOPE} partidas de hoy contra ${persona ? 'personas' : 'bots'}`, rocio: s.rocio };
  }
  // las gotas de rocío que tienes; null si aún no hay refugio
  const rocio = () => { const s = tiene() && lee(); return s ? Math.max(0, Math.floor(+s.rocio || 0)) : tiene() ? 0 : null; };
  return { cuantos, pinta, abre, visita, get visitando() { return !!window.VISITA; }, cierra, premio, rocio, enInicio, enReliquias, todas, puestas, ponReliquia, limpias, tiene, get abierto() { return !!marco; }, get marco() { return marco; } };
})();
