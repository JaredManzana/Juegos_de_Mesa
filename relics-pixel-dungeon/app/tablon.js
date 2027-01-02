/* Tablón: lo que Jared publica en el taller (herramientas/taller.py): anuncios, encuestas, regalos, eventos con cuenta atrás y novedades. Cualquiera puede llevar foto, botón, lista y regalo.
   Salen de tablon.json, aparte de las versiones del juego; los votos y los regalos van a Supabase (supabase-encuestas.sql y supabase-taller.sql), uno por cuenta. Si algo falla, el juego sigue igual.
   El taller carga este mismo archivo para la vista previa (articulo). TABLON-2: taller.py busca esta palabra para saber que el juego publicado ya entiende lo nuevo. */
const Tablon = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, L = localStorage, VISTO = 'relics.tablon', PRUEBA = 'relics.votos', TOMADOS = 'relics.regalos';
  const MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '), fecha = f => { const [a, m, d] = String(f).split('-').map(Number); return MES[m - 1] ? `${d} de ${MES[m - 1]} de ${a}` : ''; };
  const IR = { mazos: 'Mazos', ranked: 'Ranked', pase: 'Pase', jefe: 'Jefe de la semana', diario: 'Desafío diario', buzon: 'Buzón', estilo: 'Inventario', logros: 'Logros', amigos: 'Amigos', ranking: 'Ranking', novedades: 'Novedades' }, SELLO = { encuesta: ['Encuesta', 'enc'], regalo: ['Regalo', 'reg'], evento: ['Evento', 'ev'], novedades: ['Novedades', 'nov'] };
  let todos = [], votos = {}, mios = {}, aviso = {}, tomados = new Set(), reloj = 0, previa = null;
  const lee = k => { try { return JSON.parse(L.getItem(k)) || {}; } catch { return {}; } }, texto = (x, n) => String(x == null ? '' : x).slice(0, n), hay = x => /^[a-z0-9-]{3,60}$/.test(x.id) && x.titulo, cuando = x => { const t = typeof x === 'string' ? Date.parse(x) : NaN; return Number.isFinite(t) ? t : 0; };
  const va = b => b && typeof b.va === 'string' && (Object.hasOwn(IR, b.va) || /^https:\/\/[^\s"'<>]{4,300}$/.test(b.va)) ? { texto: texto(b.texto, 30) || 'Ver más', va: b.va } : null;
  const limpia = x => ({ id: x.id, tipo: Object.hasOwn(SELLO, x.tipo) ? x.tipo : 'anuncio', encuesta: x.tipo === 'encuesta', titulo: texto(x.titulo, 80), texto: texto(x.texto, 1200), fecha: x.fecha, importante: !!x.importante, cerrada: !!x.cerrada, opciones: (Array.isArray(x.opciones) ? x.opciones : []).slice(0, 6).map(o => texto(o, 60)),
    lista: (Array.isArray(x.lista) ? x.lista : []).slice(0, 20).map(o => texto(o, 160)).filter(Boolean), imagen: /^[a-z0-9]{8,40}\.webp$/.test(x.imagen) ? x.imagen : '', boton: va(x.boton), premio: x.premio && typeof x.premio === 'object' ? x.premio : null, ini: cuando(x.ini), fin: cuando(x.fin), desde: cuando(x.desde), hasta: cuando(x.hasta) });
  // lo programado no se ve antes de su hora ni después de la de retirarse
  const lista = () => { const t = Date.now(); return todos.filter(x => x.desde <= t && (!x.hasta || x.hasta > t)); };
  async function carga() {
    try { const r = await fetch((EN_WEB ? '' : '../datos/') + 'tablon.json?t=' + Math.floor(Date.now() / 6e4), { cache: 'no-store' }); if (!r.ok) return; const d = await r.json();
      todos = (Array.isArray(d.avisos) ? d.avisos : []).filter(x => x && hay(x) && x.publicado !== false).map(limpia);
      Premios.dados(d.titulos); Estilo.punto();
    } catch { return; } cinta(); if ($('#menu').dataset.p === 'tablon') pinta();
  }
  // en el inicio: lo importante más nuevo; si no hay, lo último
  function cinta() { const b = $('#b-tablon'), l = lista(), x = l.find(x => x.importante) || l[0], ya = lee(VISTO); b.hidden = !x; if (!x) return; b.classList.toggle('importa', x.importante); b.querySelector('span').textContent = x.titulo; b.querySelector('small').textContent = x.encuesta && !x.cerrada ? 'Vota' : x.premio && !tomados.has(x.id) ? 'Regalo' : 'Leer'; b.querySelector('.punto').hidden = l.every(x => ya[x.id]); }
  async function cuentas() {
    const l = lista(), e = l.filter(x => x.encuesta).map(x => x.id), g = l.some(x => x.premio);
    if (!EN_WEB) { mios = lee(PRUEBA); votos = {}; for (const i in mios) votos[i] = { [mios[i]]: 1 }; tomados = new Set(Object.keys(lee(TOMADOS))); return; }
    if (e.length) try { const v = {}; for (const f of await Acceso.rpc('relics_votos_de', { p_encuestas: e })) (v[f.encuesta] = v[f.encuesta] || {})[f.opcion] = +f.votos; votos = v; } catch {}
    if (e.length && Acceso.usuario()) try { const m = {}; for (const f of await Acceso.rpc('relics_mis_votos', {}, true)) m[f.encuesta] = f.opcion; mios = m; } catch {}
    if (g && Acceso.usuario()) try { tomados = new Set((await Acceso.rpc('relics_mis_regalos', {}, true)).filter(r => r.tomado).map(r => r.id)); } catch {}
  }
  async function vota(x, i, b) {
    b.parentNode.querySelectorAll('button').forEach(q => q.disabled = true); let ok = false; aviso[x.id] = '';
    if (!EN_WEB) { L.setItem(PRUEBA, JSON.stringify({ ...lee(PRUEBA), [x.id]: i })); ok = true; } else if (!Acceso.usuario()) aviso[x.id] = 'Entra con tu cuenta para votar.'; else try { ok = await Acceso.rpc('relics_vota', { p_encuesta: x.id, p_opcion: i }, true) === true; } catch {}
    if (ok) { Sonido.suena('boton'); await cuentas(); mios[x.id] = i; } else aviso[x.id] = aviso[x.id] || 'No se pudo votar. Prueba dentro de un rato.'; pinta(true);
  }
  function encuesta(x) {
    const d = el('div', 'encuesta'), v = votos[x.id] || {}, yo = mios[x.id], t = x.opciones.reduce((s, _, i) => s + (v[i] || 0), 0), ve = x.cerrada || yo != null;
    x.opciones.forEach((o, i) => { const n = v[i] || 0, b = el('button', 'voto' + (yo === i ? ' mio' : '')), p = t ? Math.round(n * 100 / t) : 0; if (ve) { const r = el('i'); r.style.width = p + '%'; b.append(r); } b.append(el('span', '', o)); if (ve) b.append(el('b', '', p + ' %')); b.disabled = x.cerrada; if (!x.cerrada) { b.setAttribute('aria-pressed', yo === i); b.onclick = () => yo !== i && !previa && vota(x, i, b); } d.append(b); });
    const s = t === 1 ? '1 voto' : t + ' votos'; d.append(el('small', '', aviso[x.id] || (x.cerrada ? 'Encuesta cerrada. ' + s + '.' : ve ? s + '. Puedes cambiar el tuyo.' : 'Toca una opción para votar.'))); return d;
  }
  async function toma(x, b) {
    b.disabled = true; let t = ''; aviso[x.id] = '';
    if (!EN_WEB && !window.RELICS_RPC) { L.setItem(TOMADOS, JSON.stringify({ ...lee(TOMADOS), [x.id]: 1 })); t = 'ok'; } else if (!Extras.hay()) aviso[x.id] = 'Entra con tu cuenta para recibirlo.';
    else try { t = await Extras.reclama(x.id) ? 'ok' : ''; if (!t) { await cuentas(); aviso[x.id] = tomados.has(x.id) ? '' : 'Este regalo ya venció o se acabó.'; } } catch { aviso[x.id] = 'No se pudo recibir. Prueba dentro de un rato.'; }
    if (t) { Sonido.suena('oro'); tomados.add(x.id); } cinta(); pinta(true);
  }
  function regalo(x) { const d = el('div', 'regalo-t'), ya = tomados.has(x.id), b = el('button', 'principal', ya ? 'Recibido' : 'Recibir'); b.type = 'button'; b.disabled = ya; b.onclick = () => !previa && toma(x, b); d.append(el('span', '', Extras.texto(x.premio, previa || undefined) || 'Un regalo'), b); if (aviso[x.id]) d.append(el('small', '', aviso[x.id])); return d; }
  const dos = n => String(n).padStart(2, '0'), hora = t => new Date(t).toLocaleString('es', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  function tictac(d) {
    const a = +d.dataset.ini, z = +d.dataset.fin, t = Date.now(), antes = a && t < a, dentro = !antes && (!z || t < z), s = Math.max(0, Math.floor(((antes ? a : z) - t) / 1000)), dias = Math.floor(s / 86400); d.classList.toggle('viva', dentro);
    d.replaceChildren(el('span', '', antes ? 'Empieza en' : dentro ? z ? '¡En marcha! Termina en' : '¡En marcha!' : 'Terminó el ' + hora(z))); if (antes || dentro && z) d.append(el('b', '', (dias ? dias + ' d ' : '') + `${dos(Math.floor(s / 3600) % 24)}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`), el('small', '', hora(antes ? a : z)));
  }
  function articulo(x) {
    const a = el('article', x.importante ? 'importa' : ''), h = el('div', 'cab-t'), s = SELLO[x.tipo]; if (x.importante) h.append(el('b', 'sello', 'Importante')); if (s) h.append(el('b', 'sello ' + s[1], s[0])); h.append(el('small', '', fecha(x.fecha))); a.append(h, el('h3', '', x.titulo));
    if (x.imagen) { const i = el('img', 'foto-t'); i.alt = ''; i.loading = 'lazy'; i.onerror = () => i.remove(); i.src = (EN_WEB ? 'tablon/' : '../datos/tablon-img/') + x.imagen; a.append(i); } if (x.ini || x.tipo === 'evento' && x.fin) { const c = el('div', 'cuenta'); c.dataset.ini = x.ini; c.dataset.fin = x.fin; tictac(c); a.append(c); }
    if (x.texto) a.append(el('p', '', x.texto)); if (x.lista.length) { const u = el('ul'); u.append(...x.lista.map(t => el('li', '', t))); a.append(u); } if (x.encuesta) a.append(encuesta(x)); if (x.premio) a.append(regalo(x));
    if (x.boton) { const b = el('button', 'va-t', x.boton.texto); b.type = 'button'; b.onclick = () => { if (previa) return; if (Object.hasOwn(IR, x.boton.va)) Menu.ir(x.boton.va); else window.open(x.boton.va, '_blank', 'noopener'); }; a.append(b); } return a;
  }
  async function pinta(ya) {
    const c = $('#tablon'), l = lista(), dib = () => { const y = c.scrollTop; c.replaceChildren(...l.map(articulo)); if (!l.length) c.append(el('p', 'solo', 'Todavía no hay anuncios.')); c.scrollTop = y; };
    dib(); clearInterval(reloj); reloj = setInterval(() => { if ($('#menu').dataset.p !== 'tablon') return clearInterval(reloj); c.querySelectorAll('.cuenta').forEach(tictac); }, 1000);
    L.setItem(VISTO, JSON.stringify(Object.fromEntries(todos.map(x => [x.id, 1])))); cinta(); if (ya === true) return; await cuentas(); if ($('#menu').dataset.p === 'tablon') dib(); cinta();
  }
  function iniciar() { carga().then(() => setTimeout(async () => { if (lista().some(x => x.premio)) { await cuentas(); cinta(); } }, 6000)); setInterval(() => !document.hidden && document.body.classList.contains('en-menu') && carga(), 6e5); }
  // para el taller: la vista previa, sin que los botones hagan nada. nombres(k): cómo se llama cada cosa
  return { iniciar, pinta, carga, IR, previa: (x, nombres) => { previa = nombres; return articulo(limpia({ id: 'previa', fecha: '', titulo: 'Sin título', ...x })); }, tictac };
})();
