/* La cuenta: para jugar hay que entrar. Es la misma de la Comunidad Pixel Dungeon (Supabase Auth, sesión «cpd-supa» de este dominio),
   así que quien ya entró allí entra aquí solo. La contraseña viaja a Supabase y no se guarda en ningún otro sitio.
   Los mazos, el héroe, los logros y los desafíos se guardan también en la cuenta (datos/supabase-cuentas.sql). Si esa tabla
   todavía no existe o no hay internet, se quedan en el aparato y no se pierde nada.
   En la versión local no se pide cuenta, salvo con ?cuenta en la dirección. */
const Acceso = (() => {
  const L = localStorage, activo = EN_WEB || new URLSearchParams(location.search).has('cuenta'), URL_S = `https://${Red.REF}.supabase.co`, SES = 'cpd-supa', YO = 'relics.cuenta', SINC = 'relics.sinc', COSAS = ['mazos', 'heroe', 'logros', 'diario', 'refugio', 'bioma', 'gestos', 'adorno'], NUEVAS = ['refugio', 'bioma', 'gestos', 'adorno'], SUELTAS = ['heroe', 'bioma'];
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), lee = k => { try { return JSON.parse(L.getItem(k)); } catch { return null; } }, pon = (k, v) => v == null ? L.removeItem(k) : L.setItem(k, JSON.stringify(v));
  let yo = null, alAplicar = () => {}, sinTabla = false, ocupado = false, abierta = null;

  /* ----- hablar con Supabase ----- */
  const falla = (estado, texto) => Object.assign(Error(texto || 'Error ' + estado), { estado });
  async function api(ruta, { metodo, cuerpo, cabeceras, conSesion, sigue } = {}) {
    if (conSesion) await renueva(); const s = lee(SES), h = { apikey: Red.CLAVE, ...cabeceras }; if (cuerpo) h['Content-Type'] = 'application/json'; if (conSesion && s) h.Authorization = 'Bearer ' + s.access;
    let r; try { r = await fetch(URL_S + ruta, { method: metodo || (cuerpo ? 'POST' : 'GET'), headers: h, body: cuerpo && JSON.stringify(cuerpo), keepalive: !!sigue, signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined }); } catch { throw falla(0, 'sin internet'); }
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch {} if (!r.ok) throw falla(r.status, j && (j.message || j.msg || j.error_description || j.code)); return j;
  }
  const guardaSesion = s => pon(SES, { access: s.access_token, refresh: s.refresh_token, until: Date.now() + s.expires_in * 1000, user: s.user.id });
  let renovando = null; function renueva() {
    const s = lee(SES); if (!s) return Promise.reject(falla(401, 'sin sesión')); if (s.until - Date.now() > 20000) return Promise.resolve();
    return renovando = renovando || api('/auth/v1/token?grant_type=refresh_token', { cuerpo: { refresh_token: s.refresh } }).then(guardaSesion).finally(() => renovando = null);
  }
  const correo = async n => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cpd:' + n.trim().toLowerCase())); return 'u' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 32) + '@usuarios.jaredmanzana.github.io'; };
  async function perfil(id) { const r = await api('/rest/v1/perfiles?select=id,nombre&id=eq.' + encodeURIComponent(id)); if (!r || !r[0]) throw falla(404, 'sin perfil'); return { id: r[0].id, nombre: String(r[0].nombre || 'Jugador').slice(0, 20) }; }

  /* ----- lo que se guarda en la cuenta ----- */
  const junta = () => Object.fromEntries(COSAS.map(k => [k, SUELTAS.includes(k) ? L.getItem('relics.' + k) : lee('relics.' + k)])), reparte = d => COSAS.forEach(k => { const v = d && d[k]; if (NUEVAS.includes(k) && d && !v) return;   /* una versión vieja del juego no los conoce: no se borran */ if (k === 'bioma') v ? L.setItem('relics.bioma', Estilo.vale(v) || 'azar') : L.removeItem('relics.bioma'); else if (k === 'heroe') v ? L.setItem('relics.heroe', heroeValido(v)) : L.removeItem('relics.heroe'); else pon('relics.' + k, v && typeof v === 'object' ? v : null); });
  const huella = d => { let h = 2166136261; for (const c of JSON.stringify(COSAS.map(k => d[k] ?? null))) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  const igual = c => JSON.stringify(Object.entries(c || {}).sort());
  // lo del aparato se suma a lo de la cuenta: mazos que falten, logros hechos y el contador más alto
  function suma(nube, aqui, manda) {
    const r = { ...nube }, a = nube.mazos && Array.isArray(nube.mazos.lista) ? nube.mazos : null, b = aqui.mazos && Array.isArray(aqui.mazos.lista) ? aqui.mazos : null;
    if (!a) r.mazos = b; else if (b) {
      const l = a.lista.map(x => ({ ...x })), ya = new Set([...l, ...Mazos.regalos()].map(x => igual(x.cartas)));
      for (const m of b.lista) { const i = l.findIndex(x => x.id === m.id); if (i >= 0) { if (manda) l[i] = m; } else if (!ya.has(igual(m.cartas)) && l.length < 60) { l.push(m); ya.add(igual(m.cartas)); } }
      r.mazos = { ...a, lista: l, activo: manda && l.some(x => x.id === b.activo) ? b.activo : a.activo };
    }
    for (const k of ['bioma', 'gestos', 'adorno']) r[k] = manda ? aqui[k] || nube[k] : nube[k] || aqui[k]; r.heroe = manda ? aqui.heroe || nube.heroe : nube.heroe || aqui.heroe;
    const p = nube.logros, q = aqui.logros; r.logros = p && q ? { ...p, hechos: { ...q.hechos, ...p.hechos }, ...Object.fromEntries(['n', 'v'].map(k => { const o = { ...(p[k] || {}) }; for (const [i, x] of Object.entries(q[k] || {})) o[i] = Math.max(+o[i] || 0, +x || 0); return [k, o]; })), ...Object.fromEntries(['victorias', 'linea', 'vencidas', 'jugadas'].map(k => [k, Math.max(+p[k] || 0, +q[k] || 0)])), ...Object.fromEntries(['heroes', 'niveles'].map(k => [k, [...new Set([...(p[k] || []), ...(q[k] || [])])]])) } : p || q;
    const conAldea = x => x && x.aldea ? 1 : 0, da = conAldea(aqui.refugio) - conAldea(nube.refugio);   // el que ya tiene el refugio nuevo gana a uno de una versión vieja
    // del refugio vale el que lleva más avanzado (la experiencia solo sube: uno viejo o recién creado no pisa al bueno); si van iguales, el más reciente
    const xp = x => +((x && x.aldea) || {}).xp || 0, dx = xp(aqui.refugio) - xp(nube.refugio);
    r.refugio = da ? (da > 0 ? aqui.refugio : nube.refugio) : dx ? (dx > 0 ? aqui.refugio : nube.refugio) : !nube.refugio || (aqui.refugio && (+aqui.refugio.ts || 0) >= (+nube.refugio.ts || 0)) ? aqui.refugio : nube.refugio;
    r.diario = nube.diario || aqui.diario ? { g: { ...(aqui.diario || {}).g, ...(nube.diario || {}).g } } : null; return r;
  }
  const marca = (ver, d) => pon(SINC, { u: yo.id, ver, h: huella(d) });
  async function sube(sigue) { const d = junta(), ver = Red.azarId(10), manda = x => api('/rest/v1/relics_cuentas?on_conflict=id', { conSesion: true, sigue, cuerpo: { id: yo.id, datos: { ...x, ver } }, cabeceras: { Prefer: 'resolution=merge-duplicates,return=minimal' } }); for (const q of [{}, { gestos: undefined, adorno: undefined }, { gestos: undefined, adorno: undefined, bioma: undefined }, { gestos: undefined, adorno: undefined, bioma: undefined, refugio: undefined }]) try { await manda({ ...d, ...q }); break; } catch (e) { if (e.estado !== 400 || 'refugio' in q) throw e; }   // si la tabla no aceptara algo de lo nuevo, lo demás se guarda igual
    marca(ver, d); }
  // compara con la cuenta y deja los dos lados iguales. Lo que cambió en otro aparato no se pisa: se suma
  let subido = 0;
  async function sincroniza(ya) {
    // con el refugio abierto solo se sube (como mucho cada 30 s), y solo si nadie guardó otra cosa en la cuenta: así no se pierde si se cierra el juego de golpe
    const abierto = ElRefugio.abierto; if (!yo || sinTabla || ocupado || (abierto && !ya && Date.now() - subido < 30000)) return; ocupado = true; if (abierto) subido = Date.now();
    try {
      const s = lee(SINC), mio = s && s.u === yo.id ? s : null, cambio = !mio || mio.h !== huella(junta()), r = await api('/rest/v1/relics_cuentas?select=datos&id=eq.' + yo.id, { conSesion: true }), n = r && r[0] && r[0].datos;
      if (!n) return await sube(); if (mio && n.ver === mio.ver) { if (cambio) await sube(); return; }
      if (abierto || !document.body.classList.contains('en-menu') || $('#p-mazos').classList.contains('editando')) return;   // a media partida o armando un mazo no se cambia nada: en la siguiente vuelta
      const d = cambio ? suma(n, junta(), !!mio) : n; const antes = L.getItem('relics.refugio'); if (antes && d.refugio && JSON.stringify(d.refugio) !== antes) L.setItem('relics.refugio.respaldo', antes);   // por si hay que rescatar algo
      reparte(d); if (cambio) await sube(); else marca(n.ver, junta()); alAplicar();
    } catch (e) { if (e.estado === 404 || /relics_cuentas/.test(e.message)) sinTabla = true; } finally { ocupado = false; }
  }
  const cambiado = () => { const s = lee(SINC); return !s || s.u !== yo.id || s.h !== huella(junta()); };
  setInterval(() => { if (yo && cambiado()) sincroniza(); }, 6000);
  document.addEventListener('visibilitychange', () => { if (!yo) return; if (!document.hidden) sincroniza(); else if (cambiado() && !sinTabla && !ocupado && (lee(SINC) || {}).u === yo.id) sincroniza(true); });

  // lo de cada cuenta se aparta en este aparato al salir o cambiar de cuenta: aunque falle internet, no se pierde
  const aparta = id => { pon('relics.caja.' + id, junta()); reparte(null); L.removeItem(SINC); };
  function adopta(c) {
    const antes = L.getItem('relics.dueno'); if (antes && antes !== c.id) aparta(antes); const caja = lee('relics.caja.' + c.id); if (caja) { reparte(suma(caja, junta(), false)); L.removeItem('relics.caja.' + c.id); }
    L.setItem('relics.dueno', c.id); yo = c; pon(YO, c); document.body.classList.remove('sin-cuenta'); alAplicar();
  }
  async function salir() { if (yo) { if (cambiado()) await Promise.race([sincroniza(), new Promise(r => setTimeout(r, 4000))]); aparta(yo.id); } await api('/auth/v1/logout?scope=local', { conSesion: true, metodo: 'POST' }).catch(() => {}); [SES, YO, 'relics.dueno'].forEach(k => L.removeItem(k)); yo = null; const u = new URL(location.href); u.searchParams.delete('sala'); location.replace(u); }

  /* ----- borrar la cuenta (datos/supabase-legal.sql). Devuelve el motivo si no se pudo; si sale bien, recarga ----- */
  async function borra(clave) {
    if (!yo) return 'Entra con tu cuenta.'; const id = yo.id, datos = { p_clave: clave, p_aparato: L.getItem('relics.clave') || '' }, pide = solo => api('/rest/v1/rpc/relics_borrar_cuenta', { conSesion: true, cuerpo: { ...datos, p_solo_revisar: solo } });
    ocupado = true;   // que no se vuelva a guardar nada mientras tanto
    try {
      const mal = await pide(true); if (mal) { ocupado = false; return mal; }
      // las imágenes subidas en la Comunidad van primero, mientras la cuenta existe
      for (let i = 0; i < 20; i++) { const l = await api('/storage/v1/object/list/imagenes', { conSesion: true, cuerpo: { prefix: id, limit: 100 } }); if (!l || !l.length) break; await api('/storage/v1/object/imagenes', { conSesion: true, metodo: 'DELETE', cuerpo: { prefixes: l.map(x => id + '/' + x.name) } }); }
      const fin = await pide(false); if (fin) { ocupado = false; return fin; }
    } catch (e) { ocupado = false; return e.estado === 404 ? 'Todavía no está disponible. Escríbenos y la borramos.' : 'No se pudo borrar. Revisa tu internet y prueba otra vez.'; }
    yo = null; Object.keys(L).filter(k => k.startsWith('relics.') || k.startsWith('cpd')).forEach(k => L.removeItem(k)); location.replace(location.pathname); return '';
  }

  /* ----- la pantalla ----- */
  function modo(m) {
    const d = $('#entrada'), crea = m === 'crear'; d.dataset.m = m; $$('#entrada [role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.m === m)); d.querySelector('.error').textContent = '';
    d.querySelector('.repite').hidden = d.querySelector('.ojo-c').hidden = d.querySelector('.acepto').hidden = !crea; d.querySelector('[name=otra]').required = crea; d.querySelector('[name=clave]').autocomplete = crea ? 'new-password' : 'current-password'; d.querySelector('[name=nombre]').maxLength = crea ? 16 : 20; d.querySelector('form .principal').textContent = crea ? 'Crear mi cuenta' : 'Entrar'; d.querySelector('.misma').hidden = crea;
  }
  async function manda(e) {
    e.preventDefault(); if (abierta.va) return; const d = $('#entrada'), f = d.querySelector('form'), crea = d.dataset.m === 'crear', n = f.nombre.value.replace(/\s+/g, ' ').trim(), c = f.clave.value, mal = (t, x) => { d.querySelector('.error').textContent = t; if (t) Sonido.suena('error'); if (x) x.focus(); }, b = f.querySelector('.principal');
    if (n.length < 3) return mal('El nombre necesita al menos 3 letras.', f.nombre); if (crea && c.length < 8) return mal('La contraseña necesita al menos 8 letras o números.', f.clave); if (!c) return mal('Escribe tu contraseña.', f.clave); if (crea && c !== f.otra.value) return mal('Las dos contraseñas no son iguales.', f.otra); if (crea && !f.acepto.checked) return mal('Marca la casilla para crear tu cuenta.', f.acepto);
    mal(''); abierta.va = true; b.disabled = true; const t = b.textContent; b.textContent = crea ? 'Creando tu cuenta…' : 'Entrando…';
    try {
      const email = await correo(n), s = crea ? await api('/auth/v1/signup', { cuerpo: { email, password: c, data: { nombre: n, av: '0' } } }) : await api('/auth/v1/token?grant_type=password', { cuerpo: { email, password: c } }); if (!s || !s.access_token) throw falla(500);
      guardaSesion(s); const u = await perfil(s.user.id).catch(() => ({ id: s.user.id, nombre: n })); f.reset(); d.classList.remove('ve'); abierta.ok({ ...u, nueva: crea });
    } catch (x) {
      mal(!x.estado ? 'No hay internet. La primera vez hace falta para entrar con tu cuenta.' : x.estado === 429 ? 'Demasiados intentos seguidos. Espera un momento y prueba otra vez.' : crea ? /already|registered|exists|database error/i.test(x.message) ? 'Ese nombre ya está ocupado. Si es tuyo, pulsa «Ya tengo cuenta».' : 'No se pudo crear la cuenta. Prueba otra vez.' : x.estado === 400 ? 'El nombre o la contraseña no son correctos.' : 'No se pudo entrar. Prueba otra vez.');
    } finally { abierta.va = false; b.disabled = false; b.textContent = t; }
  }
  function pregunta(aviso) {
    const d = $('#entrada'), f = d.querySelector('form'), viejo = L.getItem('relics.nombre') || '', antes = !!L.getItem('relics.heroe'), u = lee(YO); modo(u ? 'entrar' : 'crear'); f.nombre.value = u ? u.nombre : /^Invitado \d+$/.test(viejo) ? '' : viejo;
    d.querySelector('.nota').textContent = aviso || (antes && !u ? 'Ahora se juega con cuenta. Tus mazos, tu héroe y tus logros se quedan contigo.' : 'Con tu cuenta guardas tus mazos y sales en el ranking.'); d.classList.add('ve'); return new Promise(ok => abierta = { ok, va: false });
  }
  // devuelve la cuenta con la que se juega. Con la sesión guardada entra sin internet
  async function entra() {
    if (!activo) return null; const s = lee(SES); let c = lee(YO), aviso = '';
    if (s && s.user) { try { await renueva(); } catch (e) { if (e.estado >= 400 && e.estado < 500 && e.estado !== 429) { L.removeItem(SES); aviso = 'Tu sesión terminó. Entra otra vez.'; c = null; } } if (L.getItem(SES) && (!c || c.id !== s.user)) c = await perfil(s.user).catch(() => null); } else c = null;
    const nueva = !c; if (!c) c = await pregunta(aviso); adopta({ id: c.id, nombre: c.nombre }); return { ...yo, creada: !!c.nueva, recien: nueva };
  }
  // desde Amigos o Buzón sin cuenta: la misma ventana, pero se puede cerrar. Al entrar se recarga, y el juego arranca ya con la sesión
  async function abre() {
    const no = $('#entrada .luego'); no.hidden = false; await pregunta('Con tu cuenta tienes amigos, buzón y tus mazos guardados.');
    if (activo) return location.reload(); const q = new URLSearchParams(location.search); q.set('cuenta', ''); location.search = q;   // en local, la cuenta solo funciona con ?cuenta
  }
  function iniciar(op) {
    $('#entrada .luego').onclick = e => { if (abierta && abierta.va) return; e.currentTarget.hidden = true; $('#entrada').classList.remove('ve'); };
    document.body.classList.toggle('sin-cuenta', activo);   // hasta saber quién es, el menú no se puede tocar
    alAplicar = op.alAplicar; $$('#entrada [role=tab]').forEach(b => b.onclick = () => modo(b.dataset.m)); $('#entrada form').onsubmit = manda;
    $('#entrada .ver-c').onclick = e => { const v = $('#entrada [name=clave]').type === 'password'; $$('#entrada .cl input').forEach(i => i.type = v ? 'text' : 'password'); e.currentTarget.setAttribute('aria-pressed', v); };
    $('#b-sale').hidden = $('#b-borra-cuenta').hidden = !activo; $('#b-sale').onclick = async () => { if (await Pregunta.abre({ titulo: '¿Cerrar sesión?', texto: 'Para volver necesitarás tu nombre y tu contraseña. Nadie puede recuperarla si la olvidas.', si: 'Cerrar sesión', no: 'Quedarme' })) salir(); };
  }
  return { iniciar, entra, abre, borra, sincroniza, activo, usuario: () => yo, rpc: (f, d, conSesion) => api('/rest/v1/rpc/' + f, { cuerpo: d, conSesion }) };
})();
