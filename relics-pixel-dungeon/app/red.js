/* Número de las reglas. SUBIRLO cada vez que cambie una regla o una carta: separa a quien tenga la versión vieja (va en el nombre de los canales)
   y avisa al abrir una repetición hecha con otras reglas */
const REGLAS = 40;

/* Conexión en vivo por Supabase Realtime (el mismo proyecto de la comunidad): presencia y mensajes, sin tablas ni SQL.
   Con ?local en la dirección usa BroadcastChannel entre pestañas del mismo navegador: sirve para probar sin internet. */
const Red = (() => {
  const REF = 'bwfsupabdcliwpacyrnb', CLAVE = 'sb_publishable_2fLZ-cZns4CjCzPR8eOaXA_HHUSR4-D', LOCAL = new URLSearchParams(location.search).has('local');
  const azarId = (n, a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789') => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => a[x % a.length]).join('');
  // una pestaña duplicada copia sessionStorage: solo se conserva la identidad al recargar
  const tipo = (performance.getEntriesByType('navigation')[0] || {}).type; if (tipo === 'navigate') { sessionStorage.removeItem('relics.id'); sessionStorage.removeItem('relics.vuelve'); }
  let id = sessionStorage.getItem('relics.id'); if (!id) sessionStorage.setItem('relics.id', id = azarId(12));
  const canales = new Map(), oyentes = new Set(); let ws, ref = 0, vivo = LOCAL, espera = 1000, oido = 0;
  const cambio = v => { if (vivo !== v) { vivo = v; oyentes.forEach(f => f(v)); } };

  /* ----- Supabase: protocolo de Phoenix ----- */
  const envia = (c, event, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: 'realtime:' + c.nombre, event, payload, ref: String(++ref), join_ref: c.jr })); };
  function conecta() {
    if (LOCAL || (ws && ws.readyState < 2)) return;
    const s = ws = new WebSocket(`wss://${REF}.supabase.co/realtime/v1/websocket?apikey=${CLAVE}&vsn=1.0.0`);
    s.onopen = () => { espera = 1000; oido = Date.now(); canales.forEach(unir); };
    s.onclose = () => { if (ws !== s) return; ws = null; canales.forEach(c => c.unido = false); cambio(false); if (canales.size) setTimeout(conecta, espera); espera = Math.min(15000, espera * 1.8); };
    s.onmessage = e => { oido = Date.now();
      const m = JSON.parse(e.data), c = [...canales.values()].find(x => 'realtime:' + x.nombre === m.topic); if (!c) return; const p = m.payload || {};
      if (m.event === 'phx_reply' && m.ref === c.jr) { if (p.status === 'ok') { c.unido = true; cambio(true); if (c.estado) seguir(c); c.pend.splice(0).forEach(x => c.manda(...x)); c.alUnir && c.alUnir(); } else setTimeout(() => canales.has(c.nombre) && unir(c), 3000); }
      else if (m.event === 'broadcast') c.alMensaje && c.alMensaje(p.event, p.payload || {});
      else if (m.event === 'presence_state') { c.metas = {}; for (const k in p) c.metas[k] = p[k].metas; c.alPresencia && c.alPresencia(); }
      else if (m.event === 'presence_diff') {
        for (const k in p.leaves) { const f = p.leaves[k].metas.map(x => x.phx_ref); c.metas[k] = (c.metas[k] || []).filter(x => !f.includes(x.phx_ref)); if (!c.metas[k].length) delete c.metas[k]; }
        for (const k in p.joins) c.metas[k] = [...(c.metas[k] || []), ...p.joins[k].metas]; c.alPresencia && c.alPresencia();
      } else if ((m.event === 'phx_error' || m.event === 'phx_close') && c.unido) { c.unido = false; setTimeout(() => canales.has(c.nombre) && unir(c), 1500); }
    };
  }
  function unir(c) { c.jr = String(++ref); ws.send(JSON.stringify({ topic: 'realtime:' + c.nombre, event: 'phx_join', ref: c.jr, join_ref: c.jr, payload: { config: { broadcast: { self: false, ack: false }, presence: { key: id }, postgres_changes: [], private: false } } })); }
  const seguir = c => envia(c, 'presence', { type: 'presence', event: 'track', payload: c.estado });
  // un internet que se corta en silencio no cierra la conexión: si el servidor deja de contestar, se da por caída y se vuelve a entrar
  const cae = () => { const s = ws; if (!s) return; s.onclose(); try { s.close(); } catch {} };
  if (!LOCAL) { addEventListener('offline', cae); setInterval(() => { if (ws && ws.readyState === 1 && Date.now() - oido > 25000) return cae(); if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) })); }, 10000); addEventListener('online', conecta); document.addEventListener('visibilitychange', () => !document.hidden && canales.size && conecta()); }

  function abre(nombre, estado) {
    const c = { nombre, estado, metas: {}, pend: [], unido: false, gente: () => Object.entries(c.metas).filter(([, m]) => m.length).map(([k, m]) => ({ ...m[m.length - 1], id: k })) };
    canales.set(nombre, c);
    if (LOCAL) {
      const bc = new BroadcastChannel(nombre), visto = {}, pub = k => bc.postMessage({ k, id, e: c.estado }); c.unido = true; if (estado) c.metas[id] = [estado];
      bc.onmessage = ({ data: d }) => { if (d.k === 'm') return c.alMensaje && c.alMensaje(d.ev, d.p); if (d.k === 'adios') delete c.metas[d.id], delete visto[d.id]; else { if (d.e) { c.metas[d.id] = [d.e]; visto[d.id] = Date.now(); } if (d.k === 'hola') pub('p'); } c.alPresencia && c.alPresencia(); };
      const t = setInterval(() => { pub('p'); let q = false; for (const k in visto) if (Date.now() - visto[k] > 7000) { delete visto[k]; delete c.metas[k]; q = true; } q && c.alPresencia && c.alPresencia(); }, 2000);
      c.manda = (ev, p) => bc.postMessage({ k: 'm', ev, p }); c.marca = e => { c.estado = e; c.metas[id] = [e]; pub('p'); setTimeout(() => c.alPresencia && c.alPresencia()); }; c.cierra = () => { bc.postMessage({ k: 'adios', id }); clearInterval(t); bc.close(); canales.delete(nombre); };
      addEventListener('pagehide', () => bc.postMessage({ k: 'adios', id })); pub('hola'); setTimeout(() => c.alUnir && c.alUnir(), 20); return c;
    }
    c.manda = (ev, p) => c.unido ? envia(c, 'broadcast', { type: 'broadcast', event: ev, payload: p }) : c.pend.length < 40 && c.pend.push([ev, p]);
    c.marca = e => { c.estado = e; if (c.unido) seguir(c); };
    c.cierra = () => { envia(c, 'phx_leave', {}); canales.delete(nombre); };
    if (ws && ws.readyState === 1) unir(c); else conecta(); return c;
  }
  return { id, abre, azarId, LOCAL, REF, CLAVE, get vivo() { return vivo; }, alCambiar: f => oyentes.add(f) };
})();

/* ================= vestíbulo y mesas =================
   Si cambian las reglas de las cartas, subir REGLAS (arriba): así nadie con la versión vieja en caché juega contra la nueva y se separan. */
const Mesa = (() => {
  let lobby, yo = { estado: 'menu' }, c = null, modo = '', codigo = '', inicio = null, silla = -1, reintento = 0, plazo = 0, desde = 0, malas = new Set(), avisa = () => {}, falta = 0, sin = 0, oido = 0, cortada = null, meFui = false, nro = 0, quiero = null, quiere = null;
  const GRACIA = 15;   // segundos para volver antes de que termine la partida
  const adorno = () => ({ ...Premios.usa(), m: ElRefugio.enReliquias(), z: Estilo.mio() }), adornoLimpio = a => ({ ...Premios.limpio(a), m: ElRefugio.limpias((a || {}).m), z: Estilo.vale((a || {}).z) });   // lo que el rival ve de mí: título, borde, mis criaturas del refugio en las reliquias y el bioma de mi mitad
  const claveLimpia = c => typeof c === 'string' && /^[a-z0-9]{1,16}$/.test(c) ? c : '';   // la cuenta del rival, para los premios: vacía si no tiene
  const nombre = () => Identidad.nombre(), gente = () => lobby ? lobby.gente() : [];
  function estado(e) { yo = { ...e, nombre: nombre(), heroe: Identidad.heroe(), titulo: Premios.usa().t }; if (lobby) lobby.marca(yo); Social.avisos(); }
  function vestibulo(alCambiar) { lobby = Red.abre('relics-vestibulo-' + REGLAS, { ...yo, nombre: nombre(), heroe: Identidad.heroe(), titulo: Premios.usa().t }); lobby.alPresencia = () => { alCambiar(); empareja(); }; lobby.alMensaje = Social.llega; lobby.alUnir = Social.pideHistoria; }
  function suelta() { clearInterval(reintento); clearTimeout(plazo); if (c) c.cierra(); c = null; inicio = null; silla = -1; codigo = ''; }
  function abreSala(cod, rol) { suelta(); codigo = cod; c = Red.abre('relics-sala' + REGLAS + '-' + cod, { nombre: nombre(), rol }); c.alMensaje = mensaje; c.alPresencia = () => Juego.ojos(c ? c.gente().filter(g => g.rol === 'ojo').length : 0); }

  // el primero que busca abre la mesa; el que llega después se sienta en ella
  function buscar(f) { avisa = f || avisa; if (!f || modo !== 'buscar') { malas = new Set(); } modo = 'buscar'; if (f) desde = Date.now(); abreSala(Red.azarId(6), 'j'); silla = 0; estado({ estado: 'buscando', sala: codigo, desde }); avisa('buscando'); setTimeout(empareja, 300); }
  function empareja() {
    if (modo !== 'buscar' || inicio || silla !== 0) return;
    const o = gente().filter(g => g.id !== Red.id && g.estado === 'buscando' && g.sala && !malas.has(g.sala)).sort((a, b) => a.desde - b.desde || (a.id < b.id ? -1 : 1))[0];
    if (o && (o.desde < desde || (o.desde === desde && o.id < Red.id))) { silla = 1; estado({ estado: 'buscando', desde }); sentarse(o.sala); }
  }
  setInterval(empareja, 2000);
  // contra un bot también hay mesa: nadie se sienta, pero cualquiera puede mirar. Solo se manda algo si hay alguien mirando
  const ojos = () => c ? c.gente().filter(g => g.rol === 'ojo').length : 0;
  function bot(op) {
    modo = 'bot'; avisa = () => {}; abreSala(Red.azarId(6), 'j'); silla = 0; const s = op.semilla ?? crypto.getRandomValues(new Uint32Array(1))[0]; inicio = { semilla: s, ids: [Red.id, 'bot'], nombres: [nombre(), op.rival], heroes: [Identidad.heroe(), op.heroe || HEROES[s % HEROES.length][0]], mazos: op.mazos, primero: 0, ventaja: op.ventaja || 0, jefe: op.jefe, adornos: [adorno(), {}] }; estado({ estado: 'bot', sala: codigo, silla: 0, rival: op.rival, heroeR: inicio.heroes[1] });
    return { ...inicio, silla: 0, red: enlace(() => ojos() > 0) };
  }
  const enlace = (si = () => true) => ({ accion: (n, x) => c && si() && c.manda('acc', { n, x, id: Red.id }), pedir, sticker: (id, s = silla) => c && si() && c.manda('sticker', { s, id }), rendir: () => { if (c) c.manda('rendir', cortada = { s: silla }); }, revancha, acaba, cierra: salir, resumen: r => { if (modo !== 'ver' && yo.sala) estado({ ...yo, ...r }); } });
  function crear(f) { avisa = f; modo = 'crear'; abreSala(Red.azarId(4), 'j'); silla = 0; estado({ estado: 'sala' }); avisa('codigo', codigo); }
  function entrar(cod, f) { avisa = f; modo = 'entrar'; estado({ estado: 'sala' }); sentarse(cod); }
  // unirse a quien está buscando, desde el aviso
  function unirse(cod, f) { avisa = f; modo = 'unirse'; estado({ estado: 'sala' }); sentarse(cod); }
  function sentarse(cod) {
    abreSala(cod, 'j'); silla = 1; avisa('entrando'); const pide = () => c && c.manda('entrar', { id: Red.id, nombre: nombre(), heroe: Identidad.heroe(), mazo: Mazos.paraJugar(), adorno: adorno(), cuenta: Identidad.clave() }); c.alUnir = pide; reintento = setInterval(pide, 1500);
    plazo = setTimeout(() => fallo('No encontré esa sala. Revisa el código.'), modo === 'buscar' ? 7000 : 12000);
  }
  function fallo(t) { const m = codigo; if (modo === 'buscar') { malas.add(m); return buscar(); } if (modo === 'unirse') t = 'Esa persona ya encontró rival o dejó de buscar. Prueba con «Emparejamiento».'; cancelar(); avisa('error', t); }
  function cancelar() { modo = ''; suelta(); estado({ estado: 'menu' }); }

  // lo que manda quien abrió la mesa también se comprueba: mazos legales, y en línea no hay ventajas ni jefe
  const legales = m => !!m && Array.isArray(m.mazos) && m.mazos.length === 2 && (m.ids[1] === 'bot' || m.mazos.every(l => Mazos.valido(l) === l));
  const limpio = m => m.ids[1] === 'bot' ? m : { ...m, ventaja: 0, jefe: undefined };
  function tramposo() { cancelar(); avisa('error', 'El mazo del rival no es válido: no se puede jugar.'); }
  function mensaje(ev, m) {
    if (ev === 'entrar' && silla === 0 && modo !== 'ver') {
      if (inicio) return inicio.ids[1] === m.id ? c.manda('empieza', inicio) : c.manda('llena', { id: m.id });
      const s = crypto.getRandomValues(new Uint32Array(1))[0]; inicio = { semilla: s, ids: [Red.id, String(m.id)], nombres: [nombre(), String(m.nombre || 'Rival').slice(0, 20)], heroes: [Identidad.heroe(), heroeValido(m.heroe)], mazos: [Mazos.paraJugar(), Mazos.valido(m.mazo)], primero: s & 1, adornos: [adorno(), adornoLimpio(m.adorno)], cuentas: [Identidad.clave(), claveLimpia(m.cuenta)] }; c.manda('empieza', inicio); return arranca([]);
    }
    if (ev === 'rendir' && m.para === Red.id && !inicio) { const jugaba = modo === 'volver'; sessionStorage.removeItem('relics.vuelve'); cancelar(); if (jugaba) setTimeout(() => Identidad.anota('derrota'), 6500); return avisa('error', jugaba ? 'Tu partida terminó porque te desconectaste. Cuenta como derrota.' : 'Esa partida ya terminó.'); }
    if (cortada && inicio && modo !== 'ver' && (ev === 'late' || (ev === 'pide' && m.id !== Red.id))) return c.manda('rendir', { ...cortada, para: m.id });
    if (ev === 'llena' && m.id === Red.id && !inicio) return fallo('Esa sala ya está llena.');
    if (ev === 'empieza' && silla === 1 && !inicio && m.ids[1] === Red.id) { if (!legales(m)) return tramposo(); inicio = limpio(m); return arranca([]); }
    if (ev === 'pide' && inicio && modo !== 'ver' && m.id !== Red.id) { const otro = c.gente().some(g => g.id === inicio.ids[0]); if (silla === 0 || m.id === inicio.ids[0] || !otro) c.manda('reg', { id: Red.id, para: m.id, inicio: m.desde < 0 ? inicio : null, desde: Math.max(0, m.desde), lleva: Juego.lleva(), acciones: Juego.registro().slice(Math.max(0, m.desde)) }); return; }
    if (ev === 'reg' && m.para === Red.id) { if (!inicio && m.inicio) { if (!legales(m.inicio)) return tramposo(); inicio = limpio(m.inicio); silla = Math.max(0, inicio.ids.indexOf(Red.id)); return arranca(m.acciones, m.lleva); } if (inicio && (modo === 'ver' || modo === 'volver' || m.id === inicio.ids[1 - silla])) m.acciones.forEach((x, i) => Juego.recibe(m.desde + i, x)); return; }
    if (!inicio) return; if (ev === 'late' || ev === 'acc' || m.id === inicio.ids[1 - silla]) oido = Date.now();
    if (ev === 'revancha') { if (modo === 'ver' || modo === 'bot' || m.id !== inicio.ids[1 - silla]) return; if ((m.nro || 0) < nro) { if (silla === 0) c.manda('otra', inicio); return; } const nueva = !quiere; quiere = m; if (nueva && Juego.acabo()) { Pestana.timbre(); Pestana.llama('¡Quieren la revancha!'); } pintaRev(); return otraVez(); }
    if (ev === 'otra') { if ((m.nro || 0) > nro && String(m.ids) === String(inicio.ids) && (modo === 'ver' || quiero) && legales(m)) { inicio = limpio(m); arranca([]); } return; }
    if (ev === 'chat') { if (modo !== 'ver' && modo !== 'bot' && m.id === inicio.ids[1 - silla]) Social.delRival(m.t); return; }
    if (ev === 'acc') { if (m.x && inicio.ids[m.x.s] === m.id) Juego.recibe(m.n, m.x); } else if (ev === 'late') { if (m.n > Juego.cuantas()) pedir(); else if (m.n < Juego.cuantas() && Juego.acabo() && modo !== 'ver') c.manda('late', { n: Juego.cuantas() }); } else if (ev === 'sticker') Juego.sticker(m.s, m.id); else if (ev === 'rendir') { if (meFui && m.s === silla) { meFui = false; Identidad.anota('derrota'); } if (modo !== 'ver') cortada = { s: m.s, red: m.red }; Juego.rinde(m.s, m.red); }
  }
  let ultimo = 0; function pedir() { if (modo === 'bot') return; if (Date.now() - ultimo < 1200) return; ultimo = Date.now(); c.manda('pide', { id: Red.id, desde: Juego.cuantas() }); }
  function arranca(acciones, lleva) {
    clearInterval(reintento); clearTimeout(plazo); falta = sin = 0; oido = Date.now(); cortada = quiero = quiere = null; meFui = false; nro = inicio.nro || 0; const ver = modo === 'ver', s = ver ? 0 : silla;
    if (!ver) { sessionStorage.setItem('relics.vuelve', JSON.stringify({ sala: codigo, t: Date.now() })); estado({ estado: 'jugando', sala: codigo, silla, rival: inicio.nombres[1 - silla], heroeR: heroeValido((inicio.heroes || [])[1 - silla]) }); } else estado({ estado: 'viendo' });
    if (!ver) Monedero.empieza(inicio.semilla + '-' + inicio.ids[0]);
    if (!ver) { Nube.guarda(); if (!acciones.length) { Pestana.timbre(); Pestana.llama('¡Empieza tu partida!'); if (silla === 0) Nube.cuenta('partida'); } } avisa('empieza'); Juego.empezar({ modo: ver ? 'ver' : 'red', silla: s, ...inicio, acciones, lleva: Number.isFinite(lleva) ? Math.max(0, lleva) : 0, red: enlace() });
  }
  function acaba() { sessionStorage.removeItem('relics.vuelve'); if (modo !== 'ver') estado({ estado: 'menu' }); pintaRev(); }
  /* revancha: los dos la piden en la pantalla final; quien abrió la mesa la reparte y esta vez empieza el otro */
  const enLinea = () => c && inicio && silla >= 0 && modo !== 'ver' && modo !== 'bot', sigue = () => c.gente().some(g => g.id === inicio.ids[1 - silla]);
  function pintaRev() { if (!enLinea() || !Juego.acabo()) return; const n = inicio.nombres[1 - silla]; if (!sigue()) return Juego.revancha(n + ' ya se fue', true); Juego.revancha(quiero ? 'Esperando a ' + n + '…' : quiere ? 'Aceptar la revancha' : 'Pedir revancha', !!quiero, !!quiere && !quiero); }
  function revancha() { if (!enLinea() || !Juego.acabo() || quiero || !sigue()) return; quiero = { id: Red.id, nro, nombre: nombre(), heroe: Identidad.heroe(), mazo: Mazos.paraJugar(), adorno: adorno(), cuenta: Identidad.clave() }; c.manda('revancha', quiero); pintaRev(); otraVez(); }
  function otraVez() {
    if (silla !== 0 || !quiero || !quiere || !Juego.acabo()) return;
    inicio = { semilla: crypto.getRandomValues(new Uint32Array(1))[0], ids: inicio.ids, nombres: [quiero.nombre, String(quiere.nombre || 'Rival').slice(0, 20)], heroes: [quiero.heroe, heroeValido(quiere.heroe)], mazos: [quiero.mazo, Mazos.valido(quiere.mazo)], primero: 1 - inicio.primero, nro: nro + 1, adornos: [quiero.adorno, quiere.adorno ? adornoLimpio(quiere.adorno) : (inicio.adornos || [])[1] || {}], cuentas: [quiero.cuenta, claveLimpia(quiere.cuenta)] }; c.manda('otra', inicio); arranca([]);
  }
  setInterval(() => { if (!enLinea() || !Juego.acabo()) return; if (quiero) c.manda('revancha', quiero); pintaRev(); otraVez(); if (meFui && Red.vivo) c.manda('late', { n: Juego.cuantas() }); }, 2000);
  function salir() { sessionStorage.removeItem('relics.vuelve'); cancelar(); }
  function retoma(cod, rol, f) { avisa = f || (() => {}); modo = rol === 'ojo' ? 'ver' : 'volver'; abreSala(cod, rol); const p = () => c && !inicio && c.manda('pide', { id: Red.id, desde: -1 }); c.alUnir = p; reintento = setInterval(p, 1500); plazo = setTimeout(() => { sessionStorage.removeItem('relics.vuelve'); cancelar(); avisa('error', 'Esa partida ya terminó.'); }, 9000); }
  const espectar = (cod, f) => retoma(cod, 'ojo', f), volver = f => { try { const v = JSON.parse(sessionStorage.getItem('relics.vuelve')); if (!v || Date.now() - v.t > 36e5) return false; retoma(v.sala, 'j', f); return true; } catch { return false; } };
  // latido: detecta mensajes perdidos y rivales que se fueron
  setInterval(() => { if (c && inicio && modo !== 'ver' && !Juego.acabo() && (modo !== 'bot' || ojos())) c.manda('late', { n: Juego.cuantas() }); }, 4000);
  setInterval(() => {
    if (!c || !inicio || modo === 'bot' || Juego.acabo()) return falta = sin = 0;
    if (modo === 'ver') {
      if (!Red.vivo) return Juego.conexion('Sin conexión. Reintentando…');
      if (c.gente().some(g => inicio.ids.includes(g.id))) { if (falta > 2 || sin) Juego.conexion(''); return falta = sin = 0; } if (++falta > 2) Juego.conexion('Quien jugaba se desconectó. Esperando…'); if (falta >= GRACIA + 5) Juego.corta('Quien jugaba se fue y la partida quedó a medias.'); return;
    }
    if (!Red.vivo) { oido = Date.now(); falta = 0; if (++sin >= GRACIA) { meFui = true; Juego.corta('Te quedaste sin conexión y la partida terminó.'); return acaba(); } return Juego.conexion(`Sin conexión. Si no vuelves en ${GRACIA - sin} s, la partida termina`); }
    if (sin) { sin = 0; Juego.conexion(''); }
    // falta si salió de la mesa o si lleva 15 s callado (cada 4 s manda un latido)
    if (sigue() && Date.now() - oido < 15000) { if (falta) Juego.conexion(''); return falta = 0; }
    if (++falta > 2) Juego.conexion(`${inicio.nombres[1 - silla]} se desconectó. La partida termina en ${Math.max(0, GRACIA - falta)} s`);
    if (falta >= GRACIA) { c.manda('rendir', cortada = { s: 1 - silla, red: true }); Juego.rinde(1 - silla, true); }
  }, 1000);
  return { adorno, alVestibulo: (ev, p) => lobby && lobby.manda(ev, p), alRival: t => c && inicio && c.manda('chat', { id: Red.id, t }), vestibulo, gente, estado, bot, buscar, crear, entrar, unirse, cancelar, espectar, volver, get yo() { return yo; } };
})();

/* Los seis héroes, en el orden de avatars.png. Solo cambian el aspecto: todos tienen la misma vida y daño */
const HEROES = [['warrior', 'Guerrero'], ['mage', 'Mago'], ['rogue', 'Pícaro'], ['huntress', 'Cazadora'], ['duelist', 'Duelista'], ['cleric', 'Clérigo']];
const heroeValido = h => HEROES.some(x => x[0] === h) ? h : 'huntress', heroeN = h => HEROES.findIndex(x => x[0] === heroeValido(h));

/* Nombre del jugador: el de la cuenta de la comunidad si hay sesión; si no, uno de invitado que se puede cambiar */
const EN_WEB = /\/Juegos_de_Mesa\//.test(location.pathname);
const Identidad = { cuenta: '', heroe: () => heroeValido(localStorage.getItem('relics.heroe')), ponerHeroe(h) { localStorage.setItem('relics.heroe', heroeValido(h)); }, get nueva() { return !localStorage.getItem('relics.heroe'); }, ID: 'relics-pixel-dungeon',
  // reconoce la cuenta sin mandar su identificador: un resumen que no se puede deshacer; vacío si no hay cuenta
  clave() { const u = Acceso.usuario(); if (!u || !u.id) return ''; let a = 0xdeadbeef, b = 0x41c6ce57; for (const l of 'relics:' + u.id) { const n = l.charCodeAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); },
  sala(c) { if (window.Cuenta) Cuenta.sala(this.ID, c); },
  // victorias y derrotas en línea a la cuenta; lo que no se pudo guardar se reintenta más tarde
  anota(r, partida) { const yo = Acceso.usuario(); if (!yo) return; if (partida) return Monedero.fin(partida, r === 'victoria', () => this.anota(r)); const l = this.cola(); l.push({ u: yo.id, r }); localStorage.setItem('relics.pendientes', JSON.stringify(l.slice(-50))); this.envia(); },
  cola() { try { return JSON.parse(localStorage.getItem('relics.pendientes')) || []; } catch { return []; } },
  async envia() { if (this.ocupada || !this.cuenta || !window.Cuenta || !Cuenta.usuario()) return; this.ocupada = true; for (;;) { const yo = Cuenta.usuario().id, x = this.cola().find(q => q.u === yo); if (!x || !await Cuenta.guardar(this.ID, { resultado: x.r, modo: 'en linea' }) && !(x.r === 'victoria' && navigator.onLine)) break;   // una victoria que la base ya no acepta a mano no atasca la cola
  const l = this.cola(); l.splice(l.findIndex(q => q.u === yo), 1); localStorage.setItem('relics.pendientes', JSON.stringify(l)); await new Promise(k => setTimeout(k, 3500)); } this.ocupada = false; },
  nombre() { let n = this.cuenta || localStorage.getItem('relics.nombre'); if (!n) localStorage.setItem('relics.nombre', n = 'Invitado ' + (100 + Math.floor(Math.random() * 900))); return n; }, poner(n) { n = n.replace(/\s+/g, ' ').trim().slice(0, 16); if (n) localStorage.setItem('relics.nombre', n); return this.nombre(); } };
