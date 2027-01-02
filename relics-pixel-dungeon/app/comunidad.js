/* Perfil, Amigos, Buzón, Ranked y Pase. Lo de los demás viene de datos/supabase-amigos-buzon.sql y se trata como dato ajeno: solo texto, ids conocidos e imágenes incrustadas.
   Para probar sin servidor: ?muestra (gente inventada) o window.RELICS_RPC(funcion, datos) puesto por una prueba. */
const Comunidad = (() => {
  const $ = s => document.querySelector(s), L = localStorage, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const lee = (k, si) => { try { return JSON.parse(L.getItem(k)) ?? si; } catch { return si; } }, pon = (k, v) => { try { L.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const boton = (t, f, c = '') => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  const icono = i => { const e = el('i', 'in'); e.style.setProperty('--i', i); return e; };
  const ir = p => Menu.ir(p), en = p => $('#menu').dataset.p === p && document.body.classList.contains('en-menu');
  const MUESTRA = new URLSearchParams(location.search).has('muestra');

  /* ---------- marcos del retrato ---------- */
  const platino = () => { try { return Logros.tiene('platino') || Premios.tiene('titulo', 'platino'); } catch { return false; } };
  const MARCOS = { piedra: ['Piedra', 'marco-ventana'], vino: ['Vino', 'carmesi-ventana'], oro: ['Oro', 'dorada-ventana'], hueso: ['Hueso', 'pergamino-ventana'], prision: ['Prisión', 'prision-ventana'],
    tuberia: ['Tubería', 'pase/marco-tuberia', 'Nivel 12 del Pase'], platino: ['Platino', 'fino-ventana', 'Todos los logros'], cavernas: ['Cavernas', 'carmesi-boton', 'Llega a Cavernas'], semana: ['Semana', 'dorada-boton', 'Gana la semana'] };
  const marcoLibre = k => !!MARCOS[k] && (Extras.de('marco:' + k) ? Extras.de('marco:' + k) > 0 : !MARCOS[k][2] || k === 'platino' && platino() || k === 'tuberia' && PaseDatos.tengo('marco', k));
  const miMarco = () => { const k = lee('relics.marco', 'piedra'); return marcoLibre(k) ? k : 'piedra'; };

  /* ---------- mis datos, como los ven los demás ---------- */
  const fotos = () => { const l = lee('relics.fotos', []); return Array.isArray(l) ? l.filter(q => imagen(q && q.i)).slice(0, 3) : []; };
  const elegidas = () => { const t = fotos(), e = lee('relics.fotos.perfil', null); return (Array.isArray(e) ? t.filter(q => e.includes(q.t)) : t).slice(0, 3); };
  const imagen = i => typeof i === 'string' && i.length < 70000 * 3 && /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(i);
  const chicas = new Map();   // las fotos se encogen antes de subirlas
  function encoge(src) {
    if (!chicas.has(src)) chicas.set(src, new Promise(ok => { const m = new Image(); m.onload = () => { const c = el('canvas'), w = Math.min(420, m.width); c.width = w; c.height = Math.round(m.height * w / m.width); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); let r = c.toDataURL('image/webp', .72); if (!r.startsWith('data:image/webp')) r = c.toDataURL('image/jpeg', .72); ok(r.length < 70000 ? r : ''); }; m.onerror = () => ok(''); m.src = src; }));
    return chicas.get(src);
  }
  const mazoMio = () => { const l = lee('relics.mazo.perfil', null), m = Mazos.lista.find(m => m.id === l) || Mazos.activo; return m ? { n: m.nombre, c: Object.entries(m.cartas).filter(([i]) => POR[i]) } : null; };
  const miMascota = () => { const l = ElRefugio.todas(), u = lee('relics.mascota.perfil', null), m = l.find(m => m.u === u) || l[0]; return m ? { id: m.id, v: m.v | 0, n: m.n || 'Mascota' } : null; };
  const miSticker = () => { const e = Stickers.elegidos(), s = lee('relics.sticker.perfil', null); return Stickers.L[s] && Stickers.libre(s) ? s : e[0]; };
  function base() {
    const u = Premios.usa(), D = lee('relics.logros', {}) || {};
    return { h: Identidad.heroe(), t: u.t || '', m: miMarco(), b: u.b || '', l: u.l || [], mz: mazoMio(), d: u.d, v: u.v, c: Object.fromEntries(((mazoMio() || {}).c || []).filter(q => u.c[q[0]]).map(q => [q[0], u.c[q[0]]])), f: elegidas().map(q => q.i), pet: miMascota(), st: miSticker(), zona: Ranked.zonaK, rk: Ranked.lucir || undefined,   // la base pone aquí lo de verdad
     
      g: +D.linea || 0, j: +D.jugadas || 0, lg: Logros.mios.length, mas: ElRefugio.todas().length };
  }
  async function datos() { const d = base(); d.f = (await Promise.all(d.f.map(encoge))).filter(Boolean); return d; }

  /* ---------- el servidor ---------- */
  const rpc = (f, a) => { if (window.RELICS_RPC) return window.RELICS_RPC(f, a || {}); if (MUESTRA) return Promise.resolve(falso(f, a || {})); return Acceso.rpc(f, a || {}, true); };
  const hay = () => !!(window.RELICS_RPC || MUESTRA || Acceso.usuario());
  const clave = () => window.RELICS_CLAVE || Identidad.clave();
  const porque = e => e && e.estado === 404 ? 'Todavía no está disponible.' : 'No se pudo conectar. Prueba dentro de un rato.';
  const SIN = 'Para esto necesitas una cuenta de la comunidad. Los invitados no tienen amigos ni buzón en la nube.';
  let subido = '', subiendo = false;
  async function publica() {
    if (subiendo || !hay() || MUESTRA) return; subiendo = true;
    try { const d = await datos(), h = JSON.stringify(d).length + ':' + JSON.stringify({ ...d, f: d.f.map(x => x.slice(-40)) }); if (h !== subido || Date.now() - (publica.t || 0) > 6e5) { if (await rpc('relics_perfil_pon', { p_clave: clave(), p_datos: d })) { subido = h; publica.t = Date.now(); } } } catch { /* otra vez será */ } finally { subiendo = false; }
  }

  /* ---------- piezas de dibujo ---------- */
  function retrato(heroe, marco, c = '') {
    const r = el('span', 'retrato ' + c), m = MARCOS[marco] || MARCOS.piedra, f = el('i'); r.style.borderImageSource = `url(assets/${m[1].includes('/') ? '' : 'ui/'}${m[1]}.png)`; r.dataset.m = MARCOS[marco] ? marco : 'piedra'; f.style.setProperty('--h', heroeN(heroe)); r.append(f); return r;
  }
  const cara = heroe => { const i = el('i', 'cara-h'); i.style.setProperty('--h', heroeN(heroe)); return i; };
  const mazoDe = m => m && Array.isArray(m.c) ? m.c.filter(x => Array.isArray(x) && Object.hasOwn(POR, x[0]) && x[1] > 0).slice(0, 20).map(([i, n]) => [i, Math.min(4, n | 0)]).sort((a, b) => POR[a[0]].costo - POR[b[0]].costo) : [];
  /* ----- el mazo de una persona: sus cartas de verdad, con su marco, extendidas sobre la mesa por costo. Tocar una la abre ----- */
  const planas = new Map(), plana = (c, b) => { const k = c.id + '|' + Carta3D.clave(b); if (!planas.has(k)) { if (planas.size > 160) planas.clear(); planas.set(k, Carta3D.plana(c, 4, b)); } return planas.get(k); };
  function mesaMazo(m, { borde = '', brillos = null, titulo: tit, boton: bot } = {}) {
    const l = mazoDe(m), d = el('section', 'panel caja-c mazo-c'), cab = el('div', 'cab-m'), t = el('div', 'tit-m'); t.append(el('small', '', tit), el('h3', '', l.length ? String(m.n || 'Mazo').slice(0, 24) : 'Sin elegir')); cab.append(t); d.append(cab); if (!l.length) { d.append(el('p', 'nota-p', 'Todavía no muestra ningún mazo.')); return d; }
    const n = l.reduce((a, x) => a + x[1], 0), bichos = l.reduce((a, [i, k]) => a + (POR[i].tipo === 'criatura' ? k : 0), 0), media = l.reduce((a, [i, k]) => a + POR[i].costo * k, 0) / n, por = Array(10).fill(0); for (const [i, k] of l) por[Math.min(10, Math.max(1, POR[i].costo)) - 1] += k;
    const dat = el('p', 'datos-m'); for (const [v, x] of [[n, 'cartas'], [bichos, 'criaturas'], [n - bichos, 'de apoyo'], [media.toFixed(1).replace('.', ','), 'de costo medio']]) { const s = el('span'); s.append(el('b', '', v), ' ' + x); dat.append(s); }
    const cu = el('div', 'curva-m'), top = Math.max(...por); cu.setAttribute('role', 'img'); cu.setAttribute('aria-label', 'Cartas por costo: ' + por.map((v, i) => v ? `${v} de ${i + 1}` : '').filter(Boolean).join(', ')); por.forEach((v, i) => { const q = el('span'), u = el('u'); u.style.height = v ? Math.max(12, v / top * 100) + '%' : '0'; q.append(el('i')); q.firstChild.append(u); q.append(el('small', '', i + 1)); cu.append(q); }); cab.append(dat, cu); if (bot) cab.append(bot);
    const me = el('div', 'mesa-m'), { b, c: br } = Premios.limpio({ b: borde, c: brillos }); me.style.setProperty('--n', l.length);
    l.forEach(([id, k], i) => { const c = POR[id], x = el('button', 'carta-m2' + (k > 1 ? ' dos' : '')), q = el('span', 'hoja-m'); x.type = 'button'; x.setAttribute('aria-label', `${c.nombre}, ${k} ${k === 1 ? 'copia' : 'copias'}`); x.style.setProperty('--i', i); for (let j = 0; j < Math.min(2, k); j++) { const v = el('canvas'); v.width = 192; v.height = 320; plana(c, { b, v: br[id] || 0 }).then(o => { v.width = o.width; v.height = Math.round(o.width * 5 / 3); v.getContext('2d').drawImage(o, 0, 0); }).catch(() => {}); q.append(v); } if (k > 1) q.append(el('em', '', 'x' + k)); x.append(q); x.onclick = () => verCarta(c); me.append(x); }); d.append(me); return d;
  }
  const codigoDe = m => { const l = mazoDe(m); return l.length ? Mazos.codigo({ nombre: String(m.n || 'Mazo').slice(0, 24), cartas: Object.fromEntries(l) }) : ''; };
  const logrosDe = l => Array.isArray(l) ? l.map(k => typeof k === 'string' && Logros.info(k)).filter(Boolean).slice(0, 5) : [];
  function bicho(p) {
    const c = el('canvas', 'bicho-p'), f = p && ANIMACIONES[p.id]; if (!f) return null; c.width = f.w; c.height = f.h;
    Tintes.hoja(p.id, p.v | 0).then(h => { const k = f.a.reposo.c[0], por = Math.floor(h.w / f.w); c.getContext('2d').drawImage(h.img, k % por * f.w, Math.floor(k / por) * f.h, f.w, f.h, 0, 0, f.w, f.h); }).catch(() => {}); return c;
  }
  function sticker(id) { const s = el('span', 'st-p'); if (Stickers.L[id]) Stickers.dibujo(id, 56).then(c => { s.append(c); setTimeout(() => c.parar && c.parar(), 120); }).catch(() => {}); return s; }
  const caja = (t, c = '') => { const d = el('section', 'panel caja-c ' + c); if (t) d.append(el('h3', '', t)); return d; };
  const cabeza = (t, vuelve = 'inicio') => { const c = el('header', 'cab-p'); c.append(boton('Volver', () => ir(vuelve), 'vuelve'), el('h2', '', t), el('span')); return c; };
  const titulo = t => { const s = el('p', 'tit-p'), x = Premios.texto(t); s.textContent = x || 'Aventurero'; return s; };

  /* ---------- la tarjeta grande de un jugador: perfil, vista de personalizar y rival ---------- */
  function ficha(nombre, d) {
    const p = el('div', 'ficha-j'), s = el('div', 'splash'), q = el('div', 'quien-p'), t = el('div'), heroe = heroeValido(d.h);
    s.style.backgroundImage = `linear-gradient(#0000 45%,#150f12 98%),url(assets/ui/heroe-${heroe}.webp)`; t.append(el('h4', '', nombre), titulo(d.t)); q.append(retrato(heroe, d.m), t); p.append(s, q); return p;
  }
  /* ================= PERFIL ================= */
  let quien = null, volverA = 'inicio';
  function perfil(nombre, vuelve = 'inicio') { quien = nombre || null; volverA = vuelve; ir('perfil'); }
  async function pintaPerfil() {
    const S = $('#p-perfil'), mio = !quien || quien === Identidad.nombre();
    let d, nombre = mio ? Identidad.nombre() : quien, estado = '';
    if (mio) d = base(); else {
      S.replaceChildren(cabeza('Perfil', volverA), el('p', 'espera-p', 'Buscando…')); const pedido = quien;
      try { const r = hay() || EN_WEB ? await rpc('relics_perfil_de', { p_nombre: quien }) : null; if (pedido !== quien || !en('perfil')) return; if (!r) { S.lastChild.textContent = 'No hay ninguna cuenta con ese nombre.'; return; } d = r.datos || {}; nombre = r.nombre; estado = r.estado; } catch (e) { S.lastChild.textContent = porque(e); return; }
    }
    const g = el('div', 'perfil-g'), iz = caja('', 'col-a'), de = el('div', 'col-b');
    const stats = el('p', 'stats-p', [`${+d.g || 0} victorias en línea`, `${+d.j || 0} partidas`, `${+d.mas || 0} mascotas`].join('  ·  ')), bots = el('div', 'bots-p');
    if (mio) bots.append(boton('Inventario', () => ir('estilo'), 'principal'), boton('Compartir', comparte));
    else if (hay()) {
      if (estado === 'amigo') bots.append(boton('Ver en Amigos', () => { sel = nombre; ir('amigos'); }, 'principal'));
      else if (estado === 'pedida') bots.append(el('p', 'nota-p', 'Ya le enviaste la solicitud.'));
      else bots.append(boton(estado === 'pide' ? 'Aceptar solicitud' : 'Agregar amigo', async () => { await amigo(nombre, estado === 'pide' ? 'acepta' : 'pide'); pintaPerfil(); }, 'principal'));
    }
    const rk = Ranked.limpio(d.rk); iz.append(ficha(nombre, d), Ranked.placa(d.rk)); if (rk) iz.append(Ranked.barra(rk.m, rk.r)); iz.append(stats, bots);
    const rf = caja(mio ? 'Mi refugio' : 'Su refugio', 'fotos-c'), tf = el('div', 'fotos-p'); const lf = (Array.isArray(d.f) ? d.f : []).filter(imagen).slice(0, 3);
    for (const i of lf) { const b = boton('', () => grande(i), 'foto-p'), m = el('img'); m.src = i; m.alt = 'Foto del refugio'; b.append(m); tf.append(b); }
    if (!lf.length) tf.append(el('p', 'nota-p', mio ? 'Toma fotos con la cámara de tu refugio y saldrán aquí.' : 'Todavía no muestra fotos.')); rf.append(tf);
    const lg = caja('Logros para lucir'), tl = el('div', 'logros-p'), ll = logrosDe(d.l);
    for (const x of ll) { const b = boton('', () => Pregunta.abre({ titulo: x[1], texto: x[2], si: 'Vale', no: 'Cerrar' }), 'logro-p'); b.setAttribute('aria-label', x[1]); b.append(Logros.medalla(x)); tl.append(b); }
    if (!ll.length) tl.append(el('p', 'nota-p', mio ? 'Elige hasta 3 en Inventario, Mi perfil.' : 'Sin logros a la vista.')); lg.append(tl, el('p', 'nota-p', `${+d.lg || 0} conseguidos`));
    const vi = caja(mio ? 'En mi vitrina' : 'En su vitrina'), tv = el('div', 'vitrina-p');
    const pieza = (x, t) => { const s = el('figure'); s.append(x || el('span', 'hueco-p'), el('figcaption', '', t)); tv.append(s); };
    const dorso = el('canvas', 'dorso-p'); Carta3D.dorso(Premios.limpio(d).d || undefined).then(c => { dorso.width = c.width; dorso.height = c.height; dorso.getContext('2d').drawImage(c, 0, 0); }).catch(() => {});
    pieza(dorso, 'Dorso'); pieza(bicho(d.pet), 'Mascota'); pieza(sticker(d.st), 'Sticker'); vi.append(tv);
    const mz = mesaMazo(d.mz, { borde: d.b, brillos: d.c, titulo: mio ? 'Mi mazo' : 'Su mazo', boton: mio ? boton('Cambiar', () => Estilo.abreEn('mazo')) : boton('Copiar mazo', () => Mazos.anade(codigoDe(d.mz), nombre)) });
    de.append(mz, rf, lg, vi); g.append(iz, de); S.replaceChildren(cabeza('Perfil', volverA), g);
  }
  function grande(i) { const v = $('#lupa'), m = el('img'); m.src = i; m.alt = 'Foto del refugio'; v.replaceChildren(m, boton('Cerrar', () => v.classList.remove('ve'))); v.classList.add('ve'); }
  async function comparte() {
    const t = `Mira mi perfil en Relics Pixel Dungeon: búscame como «${Identidad.nombre()}».\nhttps://jaredmanzana.github.io/Juegos_de_Mesa/relics-pixel-dungeon/`;
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); aviso('Copiado. Pégalo donde quieras.'); } } catch { /* lo cerró */ }
  }
  let tAviso = 0; function aviso(t) { const a = $('#aviso-c'); a.textContent = t; a.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => { a.hidden = true; }, 3200); }

  /* ================= AMIGOS ================= */
  let amigos = [], pesta = 'amigos', sel = '', cargado = false, fallo = '';
  async function traeAmigos() {
    if (!hay()) return; try { const r = await rpc('relics_amigos_lista'); amigos = Array.isArray(r) ? r : []; fallo = ''; cargado = true; } catch (e) { fallo = porque(e); } puntos();
  }
  async function amigo(nombre, que) {
    let r; try { r = await rpc('relics_amigo', { p_nombre: nombre, p_que: que }); } catch (e) { r = porque(e); }
    if (r) { Sonido.suena('error'); aviso(r); } await traeAmigos(); return !r;
  }
  const enLinea = a => a.clave && Mesa.gente().find(g => g.cl === a.clave);
  function situacion(a) {
    const g = enLinea(a); if (g) return g.estado === 'jugando' || g.estado === 'bot' ? ['En partida', 'juega', g] : [g.ref ? 'En su refugio' : g.estado === 'menu' ? 'En el menú' : 'Conectado', 'libre', g];
    const t = Date.parse(a.visto); if (!t) return ['Desconectado', 'no']; const h = (Date.now() - t) / 36e5; return [h < 1 ? 'Hace un rato' : h < 24 ? `Hace ${Math.floor(h)} h` : h < 48 ? 'Ayer' : `Hace ${Math.floor(h / 24)} días`, 'no'];
  }
  const deEstado = e => amigos.filter(a => a.estado === e);
  function botonJuego(a, c = '') {
    const s = situacion(a); if (s[1] === 'juega' && s[2].sala) return boton('Mirar', () => Menu.mira(s[2].sala), c);
    const b = boton('Retar', () => Menu.retar(a), c + (s[1] === 'libre' ? ' principal' : '')); b.disabled = s[1] !== 'libre'; return b;
  }
  const medallaDe = x => { const q = Ranked.limpio(x && x.rk); return q ? Ranked.medalla(q.r) : Ranked.medalla(1, 'apagada'); };
  function filaAmigo(a) {
    const f = el('div', 'fila-a' + (a.nombre === sel ? ' sel' : '')), s = situacion(a), t = el('button', 'quien-a'), n = el('span'); t.type = 'button'; t.onclick = () => { sel = a.nombre; pintaAmigos(); };
    n.append(el('b', '', a.nombre), el('small', 'est-' + s[1], s[0])); t.append(cara(a.datos.h), n, medallaDe(a.datos));
    const b = el('span', 'acc-a'); b.append(boton('Perfil', () => perfil(a.nombre, 'amigos')), botonJuego(a)); f.append(t, b); return f;
  }
  function detalle(a) {
    const d = caja('', 'det-a'); if (!a) { d.append(el('p', 'nota-p', 'Toca un amigo para ver su mazo, sus fotos y mandarle el tuyo.')); return d; }
    const x = a.datos, s = situacion(a), c = el('div', 'quien-p'), t = el('div'); t.append(el('h4', '', a.nombre), titulo(x.t), el('small', 'est-' + s[1], s[0])); c.append(retrato(x.h, x.m), t); d.append(c, Ranked.placa(x.rk, true));
    const lf = (Array.isArray(x.f) ? x.f : []).filter(imagen).slice(0, 3); if (lf.length) { const tf = el('div', 'fotos-p'); for (const i of lf) { const b = boton('', () => grande(i), 'foto-p'), m = el('img'); m.src = i; m.alt = 'Foto de su refugio'; b.append(m); tf.append(b); } d.append(el('h3', '', 'Fotos de su refugio'), tf); }
    const lm = mazoDe(x.mz); if (lm.length) { const q = mesaMazo(x.mz, { borde: x.b, titulo: 'Su mazo' }); q.classList.remove('panel', 'caja-c'); d.append(q); }
    const g = el('div', 'botones-a'), reta = botonJuego(a, 'ancho'); g.append(reta, el('small', 'nota-p ancho', 'Partida amistosa: no mueve el MMR'));
    const cm = boton('Copiar su mazo', () => Mazos.anade(codigoDe(x.mz), a.nombre)); cm.disabled = !lm.length;
    const vivo = s[2] && s[2].ref ? s[2].cl : '';
    g.append(boton(vivo ? 'Está en su refugio: ir a ayudarle' : 'Pasear por su refugio', () => ElRefugio.visita(a.nombre, vivo), vivo ? 'principal ancho' : 'ancho'), cm, boton('Mandarle mi mazo', () => manda(a, 'mazo', Mazos.activo ? Mazos.codigo(Mazos.activo) : '', 'Todavía no tienes un mazo propio.')), boton('Mandarle mi última partida', () => manda(a, 'partida', ultima(), 'Todavía no tienes partidas guardadas.'), 'ancho'),
      boton('Quitar', () => seguro(a, 'quita', '¿Quitar a ' + a.nombre + '?', 'Dejarán de ser amigos.')), boton('Bloquear', () => seguro(a, 'bloquea', '¿Bloquear a ' + a.nombre + '?', 'No podrá mandarte solicitudes ni nada más.')));
    d.append(g); return d;
  }
  const ultima = () => { const l = lee('relics.partidas', []); return (Array.isArray(l) && l[0] && l[0].c) || ''; };
  async function manda(a, tipo, dato, nada) {
    if (!dato) return aviso(nada); let ok = false; try { ok = await rpc('relics_envia', { p_nombre: a.nombre, p_tipo: tipo, p_dato: dato }); } catch (e) { return aviso(porque(e)); }
    aviso(ok ? `Enviado: le llega al buzón a ${a.nombre}.` : 'No se pudo enviar.'); if (ok) Sonido.suena('carta-soltar');
  }
  async function seguro(a, que, t, texto) { if (await Pregunta.abre({ titulo: t, texto, si: que === 'quita' ? 'Quitar' : 'Bloquear', no: 'No' })) { sel = ''; await amigo(a.nombre, que); pintaAmigos(); } }
  function pintaAmigos() {
    const S = $('#p-amigos'); if (!hay()) return S.replaceChildren(cabeza('Amigos'), vacio(SIN));
    const mis = deEstado('amigo').sort((a, b) => (situacion(a)[1] === 'no') - (situacion(b)[1] === 'no')), piden = deEstado('pide'), g = el('div', 'amigos-g' + (sel ? ' con-sel' : '')), iz = el('div', 'col-a'), tabs = el('div', 'tabs-a');
    for (const [k, t] of [['amigos', `Amigos · ${mis.length}`], ['pide', `Solicitudes${piden.length ? ' · ' + piden.length : ''}`], ['tabla', 'Tabla'], ['agregar', 'Agregar']]) { const b = boton(t, () => { pesta = k; sel = ''; pintaAmigos(); }); b.setAttribute('aria-pressed', pesta === k); tabs.append(b); }
    const l = caja('', 'lista-a');
    const pide = a => { const f = el('div', 'pide-a'), b = el('span', 'acc-a'); b.append(boton('Aceptar', async () => { await amigo(a.nombre, 'acepta'); pintaAmigos(); }, 'principal'), boton('No', async () => { await amigo(a.nombre, 'quita'); pintaAmigos(); })); f.append(cara(a.datos.h), el('b', '', a.nombre), b); return f; };
    if (fallo) l.append(el('p', 'nota-p', fallo));
    else if (!cargado) l.append(el('p', 'nota-p', 'Buscando a tus amigos…'));
    else if (pesta === 'amigos') {
      if (piden.length) l.append(el('h3', '', 'Quieren ser tus amigos'), ...piden.slice(0, 2).map(pide));
      if (mis.length) l.append(el('h3', '', 'Tus amigos'), ...mis.map(filaAmigo)); else l.append(el('p', 'nota-p', 'Todavía no tienes amigos agregados. Toca «Agregar» y escribe su nombre.'));
    } else if (pesta === 'pide') {
      l.append(...(piden.length ? piden.map(pide) : [el('p', 'nota-p', 'No tienes solicitudes.')]));
      for (const [e, t, q, n] of [['pedida', 'Enviadas, sin respuesta', 'quita', 'Cancelar'], ['bloqueado', 'Bloqueados', 'quita', 'Desbloquear']]) { const x = deEstado(e); if (!x.length) continue; l.append(el('h3', '', t), ...x.map(a => { const f = el('div', 'pide-a'); f.append(cara(a.datos.h), el('b', '', a.nombre), boton(n, async () => { await amigo(a.nombre, q); pintaAmigos(); })); return f; })); }
    } else if (pesta === 'tabla') {
      const t = [{ nombre: Identidad.nombre() + ' (tú)', datos: base(), yo: true }, ...mis]; const mmr = a => { const q = Ranked.limpio(a.datos.rk); return q ? q.m : -1; }; t.sort((a, b) => mmr(b) - mmr(a) || (+b.datos.g || 0) - (+a.datos.g || 0));
      l.append(el('h3', '', 'Quién va más arriba en Ranked'), ...t.map((a, i) => { const f = el('div', 'pide-a' + (a.yo ? ' yo' : '')); f.append(el('i', 'puesto-a', i + 1), cara(a.datos.h), el('b', '', a.nombre), medallaDe(a.datos), el('span', 'mmr-f', mmr(a) < 0 ? 'Sin rango' : mmr(a))); return f; }));
    } else {
      const f = el('form', 'agrega-a'), i = el('input'), n = el('p', 'nota-p', 'Escribe el nombre de su cuenta, igual que lo escribió al crearla.'), m = el('label', '', 'Nombre de tu amigo'); i.maxLength = 20; i.autocomplete = 'off'; i.spellcheck = false; m.append(i);
      f.append(m, el('button', 'principal', 'Enviar solicitud'), n); f.onsubmit = async e => { e.preventDefault(); const v = i.value.trim(); if (!v) return; if (await amigo(v, 'pide')) { n.textContent = `Listo: solicitud enviada a ${v}.`; i.value = ''; Sonido.suena('carta-soltar'); } }; l.append(f, el('p', 'nota-p', `Tu nombre es «${Identidad.nombre()}».`));
    }
    const y = $('#p-amigos .lista-a'), top = y ? y.scrollTop : 0; iz.append(tabs, l); g.append(iz, detalle(mis.find(a => a.nombre === sel)));
    if (sel) g.lastChild.prepend(boton('Volver a la lista', () => { sel = ''; pintaAmigos(); }, 'a-lista')); quieta(S); S.replaceChildren(cabeza('Amigos'), g); l.scrollTop = top;
  }
  const vacio = t => { const c = caja('', 'sola'); c.append(el('p', 'nota-p', t)); if (!Acceso.usuario()) c.append(boton('Entrar o crear cuenta', Acceso.abre, 'principal')); return c; };

  /* ----- retos: llegan por el vestíbulo, sin servidor ----- */
  let pedidos = new Set();
  async function alReto(m) {
    if (!m || m.para !== clave() || !m.cl) return;
    if (!cargado) await traeAmigos(); const a = deEstado('amigo').find(a => a.clave === m.cl); if (!a || pedidos.has(m.sala) || !/^[A-Z0-9]{4}$/.test(m.sala)) return; pedidos.add(m.sala);
    const no = () => Mesa.alVestibulo('reto-no', { para: m.cl, cl: clave() });
    if (!['menu', 'viendo'].includes(Mesa.yo.estado) || !document.body.classList.contains('en-menu')) return no();
    Sonido.suena('turno'); Pestana.llama(a.nombre + ' te reta');
    const t = setTimeout(() => Pregunta.cierra(), 25000), si = await Pregunta.abre({ titulo: `¡${a.nombre} te reta!`, texto: 'Partida amistosa: no mueve tu MMR.', si: 'Jugar', no: 'Ahora no' }); clearTimeout(t);
    if (si) Menu.aceptaReto(m.sala); else no();
  }

  /* ================= BUZÓN ================= */
  let cartas = [], nCartas = 0, falloB = '', cargadoB = false, mirado = 0, reclamando = false, codigo = '';
  async function traeBuzon() { if (!hay()) return; try { const r = await rpc('relics_buzon'); cartas = Array.isArray(r) ? r : []; falloB = ''; cargadoB = true; } catch (e) { falloB = porque(e); cartas = []; } await Ranked.fresco(); await Pase.fresco(); cuenta(); mirado = Date.now(); puntos(); }
  const cuenta = () => { nCartas = cartas.length + Ranked.porCobrar().length + (Pase.olvidados().length ? 1 : 0); };
  function sumaRocio(n) {
    const r = lee('relics.refugio', null); if (!r || !(n > 0)) return; r.rocio = (+r.rocio || 0) + n; if (typeof r.base === 'number') r.base += n; if (r.aldea) r.aldea.rocio = r.rocio; pon('relics.refugio', r); ElRefugio.pinta();
  }
  async function reclama(c) { try { const r = await Extras.reclama(c.id); return r || {}; } catch (e) { aviso(porque(e)); return null; } }
  async function reclamaUno(l, callado) {
    if (reclamando) return; reclamando = true; let n = 0, k = 0; const dados = []; for (const c of l) { const r = await reclama(c); if (r == null) break; n += r.rocio || 0; dados.push(r); k++; } reclamando = false;
    if (k && !callado && !Extras.celebra(dados, '¡Regalo!', k === 1 ? String(l[0].titulo || '') : `${k} regalos del buzón`)) { const t = l.length === 1 && Extras.texto(l[0].premio); Sonido.suena('oro'); aviso(t ? `Recibiste ${t}.` : n ? `Reclamado: +${n} de rocío.` : 'Reclamado.'); } await traeBuzon(); pintaBuzon();
  }
  function pintaBuzon() {
    const S = $('#p-buzon'); if (!en('buzon')) return; if (!hay()) return S.replaceChildren(cabeza('Buzón'), vacio(SIN));
    const h = caja('', 'buzon-c'), regalos = cartas.filter(c => c.tipo === 'regalo' && !(c.premio && c.premio.aviso));
    if (falloB) h.append(el('p', 'nota-p', falloB)); else if (!cargadoB) h.append(el('p', 'nota-p', 'Abriendo el buzón…')); else if (!cartas.length && !Ranked.porCobrar().length && !Pase.olvidados().length) h.append(el('p', 'nota-p', 'No hay nada en el buzón. Aquí llegan los premios, los regalos del autor y lo que te manden tus amigos.'));
    for (const p of Ranked.porCobrar()) { const f = el('div', 'carta-b'), t = el('div'), a = el('span', 'acc-a'), z = Math.max(0, Math.min(5, p.zona | 0)); t.append(el('b', '', `Premio de Ranked: ${Ranked.Z[z].n}`), el('small', '', `${p.rocio} de rocío, dorso y carta brillante. Temporada de ${Ranked.deMes(p.t)}`)); a.append(boton('Reclamar', async () => { await Ranked.cobra(p); cuenta(); puntos(); pintaBuzon(); }, 'principal')); f.append(Ranked.medalla(Ranked.ultima(z)), t, a); h.append(f); }
    const ol = Pase.olvidados(); if (ol.length) { const f = el('div', 'carta-b'), t = el('div'), a = el('span', 'acc-a'), i = el('img', 'sobre-b'); i.src = 'assets/pase/sobre-goo.png'; i.alt = ''; t.append(el('b', '', 'Pase: lo que no reclamaste'), el('small', '', `Expedición 1: ${ol.length} ${ol.length === 1 ? 'premio' : 'premios'}`)); a.append(boton('Reclamar', async () => { await Pase.reclama(ol); cuenta(); puntos(); pintaBuzon(); }, 'principal')); f.append(i, t, a); h.append(f); }
    for (const c of cartas) {
      const f = el('div', 'carta-b'), t = el('div'), a = el('span', 'acc-a'); let dib;
      if (c.tipo === 'regalo' && c.premio && c.premio.aviso) { dib = icono(31); t.append(el('b', '', String(c.titulo || 'Aviso'))); if (c.premio.texto) t.append(el('small', '', String(c.premio.texto).slice(0, 400))); a.append(boton('Entendido', () => reclamaUno([c], true), 'principal')); }
      else if (c.tipo === 'regalo') { const r = Extras.texto(c.premio); dib = el('i', 'rocio-b'); t.append(el('b', '', String(c.titulo || 'Regalo')), el('small', '', r ? `Regalo del autor: ${r}` : 'Regalo del autor')); a.append(boton('Reclamar', () => reclamaUno([c]), 'principal')); }
      else { const mz = c.tipo === 'mazo'; dib = icono(mz ? 14 : 19); t.append(el('b', '', `${String(c.de).slice(0, 20)} te mandó ${mz ? 'un mazo' : 'una partida'}`), el('small', '', mz ? 'Míralo y guárdalo si te gusta' : 'Puedes verla como repetición'));
        a.append(boton(mz ? 'Ver mazo' : 'Ver partida', () => { if (mz) Mazos.anade(String(c.dato), c.de); else Repeticion.mira(String(c.dato)); }, 'principal'), boton('Borrar', async () => { try { await rpc('relics_borra_envio', { p_id: +c.id }); } catch (e) { aviso(porque(e)); } await traeBuzon(); pintaBuzon(); })); }
      f.append(dib, t, a); h.append(f);
    }
    const pie = el('div', 'pie-b2'); pie.append(boton('Reportar o sugerir', () => Opina.abre())); if (regalos.length > 1) pie.append(boton(`Reclamar todo (${regalos.length})`, () => reclamaUno(regalos), 'principal'));
    const cod = el('form', 'codigo-b'), ci = el('input'), cb = el('button', '', 'Canjear'); ci.maxLength = 30; ci.placeholder = '¿Tienes un código?'; ci.setAttribute('aria-label', 'Código de regalo'); ci.autocomplete = 'off'; ci.value = codigo; ci.oninput = () => { codigo = ci.value; }; cod.append(ci, cb);
    cod.onsubmit = async e => { e.preventDefault(); if (!ci.value.trim() || cb.disabled) return; cb.disabled = true; const r = await Extras.canjea(ci.value); cb.disabled = false; Sonido.suena(r.ok ? 'oro' : 'error'); if (!(r.ok && Extras.celebra([r.r], '¡Código canjeado!'))) aviso(r.texto); if (r.ok) { codigo = ''; ci.value = ''; await traeBuzon(); pintaBuzon(); } };
    const escribe = document.activeElement && document.activeElement.closest && document.activeElement.closest('.codigo-b'); quieta(S); S.replaceChildren(cabeza('Buzón'), h, pie, cod); if (escribe) ci.focus();
  }
  // la entrada se ve una vez por visita: los repintados siguientes van quietos
  const quieta = S => { if (S.dataset.visto) S.classList.add('quieto'); S.dataset.visto = '1'; };
  function puntos() {
    const s = deEstado('pide').length, n = nCartas, p = (q, v) => { const e = $(q); if (!e) return; e.hidden = !v; e.textContent = v > 9 ? '9+' : v; }; p('#barra [data-ir=amigos] .punto-n', s); p('#b-buzon .punto-n', n);
  }

  /* ================= RANKED y PASE: ranked.js y pase.js ================= */
  /* ---------- tocar al rival en la partida: su tarjeta, sin su mazo ---------- */
  function rival(b) {
    const P_ = P, s = b === 'yo' ? P_.silla : 1 - P_.silla, nombre = String(P_.nombres[s]).slice(0, 20), a = (P_.adornos || [])[s] || {}, v = $('#lupa'), c = el('div', 'panel tarjeta-r');
    const fr = P_.modo === 'red' && Array.isArray(P_.rk) ? P_.rk[s] : null, mia = b === 'yo' && P_.modo === 'red' ? Ranked.lucir : null, d = { h: (P_.heroes || [])[s], t: a.t, m: 'piedra', l: a.l, rk: fr ? { t: '9999-01', m: fr[0], r: fr[1], x: fr[1] } : mia }; const pinta = x => { const lg = el('div', 'logros-p'); for (const q of logrosDe(x.l)) { const s = el('span', 'logro-p'); s.title = q[1]; s.append(Logros.medalla(q)); lg.append(s); } c.replaceChildren(ficha(nombre, x), ...(P_.modo === 'red' || x.rk ? [Ranked.placa(x.rk, true)] : []), lg, el('p', 'nota-p', 'El mazo no se ve durante la partida'), boton('Seguir jugando', () => v.classList.remove('ve'), 'principal')); };
    pinta(d); v.replaceChildren(c); v.classList.add('ve');
    if (P_.modo === 'red' && (hay() || EN_WEB)) rpc('relics_perfil_de', { p_nombre: nombre }).then(r => { if (r && r.datos && v.classList.contains('ve')) pinta({ ...d, m: r.datos.m, t: d.t, rk: r.datos.rk || d.rk }); }).catch(() => {});
  }

  function abre(p) {
    const S = $('#p-' + p); if (S) { S.classList.remove('quieto'); delete S.dataset.visto; }
    if (p === 'perfil') pintaPerfil();
    if (p === 'amigos') { pesta = 'amigos'; pintaAmigos(); traeAmigos().then(() => { if (en('amigos')) pintaAmigos(); }); publica(); }
    if (p === 'buzon') { pintaBuzon(); traeBuzon().then(pintaBuzon); }
    if (p === 'ranked') Ranked.abre(); if (p === 'pase') Pase.abre();
  }
  // de vez en cuando: sube mi perfil y mira si llegó algo
  async function ronda() { if (document.hidden || !hay() || !document.body.classList.contains('en-menu')) return; await publica(); if (Date.now() - mirado > 120000) { await traeBuzon(); await traeAmigos(); } }
  let firma = '';
  function viva() {   // la lista de amigos se repinta cuando alguien entra, sale o empieza a jugar
    if (!en('amigos') || pesta === 'agregar') return; const f = deEstado('amigo').map(a => situacion(a)[0]).join(); if (f !== firma) { firma = f; pintaAmigos(); }
  }
  function iniciar() {
    $('#lupa').onclick = e => { if (e.target.id === 'lupa') e.target.classList.remove('ve'); };
    for (const b of ['yo', 'rival']) { const f = $('#' + b + ' .foto'); f.style.cursor = 'pointer'; f.setAttribute('role', 'button'); f.setAttribute('aria-label', b === 'yo' ? 'Mi tarjeta' : 'Ver perfil del rival'); f.onclick = () => { if (P.modo === 'red' || P.modo === 'bot' || P.modo === 'ver') rival(b); }; }
    setTimeout(ronda, 4000); setInterval(ronda, 20000); setInterval(viva, 2000);
  }

  /* ---------- ?muestra: gente inventada para verlo sin servidor ---------- */
  let M = null;
  function falso(f, a) {
    if (!M) { const mz = { n: 'Bosque vivo', c: CARTAS.filter(c => c.tipo === 'criatura').slice(3, 13).map(c => [c.id, 2]) }, d = (h, g, m, t) => ({ h, g, j: g + 9, m, t, l: [], mz, f: fotos().map(q => q.i), mas: 7, lg: 12, st: Stickers.elegidos()[0], rk: g > 9 ? { t: '9999-01', m: 1000 + g * 24, r: Ranked.estrella(1000 + g * 24, 1), x: 0 } : undefined });
      M = { am: [['Mateo', 'pide', 'warrior', 3, 'piedra'], ['Luna', 'amigo', 'huntress', 22, 'oro'], ['Beto', 'amigo', 'cleric', 11, 'hueso'], ['Kari', 'amigo', 'duelist', 31, 'vino']].map(([nombre, estado, h, g, m]) => ({ nombre, estado, clave: 'x' + nombre, datos: d(h, g, m, ''), visto: new Date(Date.now() - 36e5 * 3).toISOString() })),
        bz: [{ id: 'm1', tipo: 'regalo', titulo: '¡Feliz año nuevo!', premio: { rocio: 100 } }, { id: 'm2', tipo: 'regalo', titulo: 'Gracias por probar el juego', premio: { rocio: 50 } }, { id: '3', tipo: 'mazo', de: 'Luna', dato: Mazos.codigo({ nombre: 'Bosque vivo', cartas: Object.fromEntries(mz.c) }) }] }; }
    if (f.startsWith('relics_ranked_')) return Ranked.falso(f, a);
    if (f === 'relics_amigos_lista') return M.am; if (f === 'relics_buzon') return M.bz;
    if (f === 'relics_perfil_de') { const x = M.am.find(x => x.nombre === a.p_nombre); return x ? { nombre: x.nombre, datos: x.datos, estado: x.estado === 'pide' ? 'pide' : 'amigo' } : null; }
    if (f === 'relics_amigo') { const x = M.am.find(x => x.nombre === a.p_nombre); if (a.p_que === 'pide') return x ? 'Ya está en tu lista.' : ''; if (a.p_que === 'acepta' && x) x.estado = 'amigo'; else M.am = M.am.filter(y => y !== x); return ''; }
    if (f === 'relics_reclama') { const x = M.bz.find(x => x.id === a.p_id); M.bz = M.bz.filter(y => y !== x); return x ? { rocio: x.premio.rocio } : null; }
    if (f === 'relics_borra_envio') { M.bz = M.bz.filter(x => +x.id !== a.p_id); return true; }
    return true;
  }

  return { iniciar, rpc, sumaRocio, mesaMazo, abre, perfil, alReto, clave, publica, aviso, rival, base, ficha, retrato, fotos, elegidas, MARCOS, marcoLibre, miMarco, miMascota, miSticker, mazoMio, imagen, hay, get pendientes() { return nCartas; } };
})();
