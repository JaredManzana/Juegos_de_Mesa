/* Perfil de invitado (nombre y héroe), cuánta gente hay, aviso de quien busca partida y los dos chats.
   El chat va por los mismos canales en vivo (red.js), sin tablas: los últimos mensajes se los pasa a quien llega alguien que ya estaba. */
const Social = (() => {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const LARGO = 140, GUARDA = 20, limpio = (t, n) => String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  let op = {};

  /* ---------- perfil: nombre y héroe, guardados en este aparato ---------- */
  let cierra = null, elegido = '';
  function perfil(primera = false) {
    const d = $('#d-nombre'), i = d.querySelector('input'), n = Identidad.nombre(), deFabrica = /^Invitado \d+$/.test(n); elegido = primera ? '' : Identidad.heroe();
    d.querySelector('h1').textContent = primera ? 'Elige tu héroe' : 'Tu héroe y tu nombre'; d.querySelector('.nota').textContent = Identidad.cuenta ? 'Juegas con tu cuenta de la comunidad.' : 'Juegas con cuenta de invitado. Tu nombre, tu héroe y tus mazos se guardan en este dispositivo.';
    d.querySelector('.error').textContent = ''; d.querySelector('form>.principal').textContent = primera ? 'Empezar' : 'Guardar'; i.value = primera && deFabrica ? '' : n; i.disabled = !!Identidad.cuenta;
    $('#heroes').replaceChildren(...HEROES.map(([id, nom]) => { const b = el('button', 'heroe'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', id === elegido); const a = el('i'); a.style.backgroundImage = `url(assets/ui/heroe-${id}.webp)`; b.append(a, el('span', '', nom)); b.onclick = () => { elegido = id; Sonido.suena('carta-tomar'); $$('#heroes .heroe').forEach(x => x.setAttribute('aria-checked', x === b)); d.querySelector('.error').textContent = ''; }; return b; }));
    d.dataset.primera = primera ? 1 : ''; d.querySelector('.extra').hidden = primera; d.classList.add('ve'); avisos(); return new Promise(r => cierra = r);
  }
  function cierraPerfil() { $('#d-nombre').classList.remove('ve'); if (cierra) cierra(); cierra = null; avisos(); }
  function guardaPerfil(e) {
    e.preventDefault(); const d = $('#d-nombre'), n = limpio(d.querySelector('input').value, 16), mal = t => { d.querySelector('.error').textContent = t; };
    if (!elegido) return mal('Elige un héroe.'); if (!Identidad.cuenta && !n) return mal('Escribe tu nombre.');
    if (!Identidad.cuenta) Identidad.poner(n); Identidad.ponerHeroe(elegido); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    cierraPerfil(); op.alCambiar(); Mesa.estado(Mesa.yo);
  }

  /* ---------- cuántos hay y quién busca ---------- */
  const JUEGAN = ['jugando', 'bot', 'tutorial'], LIBRES = ['menu', 'viendo', 'bot']; let visto = new Set(), actual = '';
  function avisos() {
    if (!op.alCambiar) return; const otros = Mesa.gente().filter(g => g.id !== Red.id), j = otros.filter(g => JUEGAN.includes(g.estado)).length, m = otros.length - j;
    $$('.cuantos').forEach(c => { if (!c.children.length) for (const t of ['', ' en el menú', ' jugando']) { const s = el('span'); s.append(el('b'), el('small')); c.append(s); } [[otros.length, otros.length === 1 ? 'persona más conectada' : 'personas más conectadas'], [m, 'en el menú'], [j, 'jugando']].forEach(([n, t], i) => { const s = c.children[i]; s.firstChild.textContent = Red.vivo ? n : '–'; s.lastChild.textContent = t; }); });
    const clave = g => g.id + '|' + g.desde, a = $('#aviso-busca'), libre = LIBRES.includes(Mesa.yo.estado) && !$('#d-nombre').classList.contains('ve') && !$('#entrada').classList.contains('ve');
    const g = libre && Red.vivo && otros.filter(x => x.estado === 'buscando' && x.sala && !visto.has(clave(x)) && (!x.rk || Ranked.sirve(x))).sort((x, y) => x.desde - y.desde)[0];
    if (!g) { a.hidden = true; actual = ''; return; } if (actual === clave(g)) return; actual = clave(g);
    a.querySelector('b').textContent = limpio(g.nombre, 20) || 'Alguien'; a.querySelector('.foto').style.setProperty('--h', heroeN(g.heroe)); const p = a.querySelector('p'), rg = Ranked.fichaDe(g.rk || [0, g.ra]), r = rg ? rg[1] : 0, ch = document.createElement('small'); if (r) ch.append(Ranked.medalla(r), Ranked.nombre(r)); else ch.textContent = 'Sin rango'; p.replaceChildren(p.querySelector('b'), g.rk ? ' busca partida Ranked' : ' busca partida Casual', ch); a.hidden = false; Sonido.suena('turno', document.hidden ? 1.2 : .6); Pestana.llama(a.querySelector('b').textContent + ' busca partida');
    a.querySelector('.no').onclick = () => { visto.add(clave(g)); avisos(); };
    a.querySelector('.si').onclick = () => { const x = Mesa.gente().find(q => q.id === g.id && q.estado === 'buscando' && q.sala); visto.add(clave(g)); a.hidden = true; actual = ''; if (x) op.unirse(x.sala, !!x.rk); else avisos(); };
  }

  /* ---------- chats ---------- */
  const L = { global: [], rival: [] }, nuevos = { global: 0, rival: 0 }, ritmo = new Map(), llegados = new Set(); let canal = 'global', rival = '', ultimo = 0, dado = 0;
  const abierto = () => $('#chat').classList.contains('ve');
  /* bloqueados: por nombre, guardados en este aparato; con cuenta, también quedan bloqueados en Amigos */
  const bloqueos = () => { try { const l = JSON.parse(localStorage.getItem('relics.bloqueados')); return Array.isArray(l) ? l : []; } catch { return []; } };
  const bloqueado = n => bloqueos().some(x => x.toLowerCase() === String(n).toLowerCase());
  const boton = (t, f) => { const b = el('button', '', t); b.type = 'button'; b.onclick = e => { e.stopPropagation(); f(); }; return b; };
  const avisa = t => mete(canal, { sis: true, t });
  async function reporta(m) {
    if (!Acceso.usuario()) return avisa('Para reportar necesitas entrar con tu cuenta.');
    if (!await Pregunta.abre({ titulo: '¿Reportar?', texto: 'Se enviará este mensaje de <b></b> al responsable del juego.', nombre: m.n, si: 'Reportar', no: 'No' })) return;
    try { avisa(await Acceso.rpc('relics_reporta', { p_nombre: m.n, p_mensaje: m.t, p_canal: m.riv ? 'rival' : 'global' }, true) ? 'Reporte enviado. Gracias.' : 'No se pudo enviar el reporte.'); }
    catch (e) { avisa(e.estado === 404 ? 'Los reportes todavía no están disponibles. Escribe al correo de Contacto.' : 'No se pudo enviar. Revisa tu internet.'); }
  }
  async function bloquea(m) {
    if (!await Pregunta.abre({ titulo: '¿Bloquear?', texto: 'No verás más mensajes de <b></b>. Puedes desbloquear en «Reglas del chat».', nombre: m.n, si: 'Bloquear', no: 'No' })) return;
    localStorage.setItem('relics.bloqueados', JSON.stringify([...bloqueos().filter(x => x.toLowerCase() !== m.n.toLowerCase()), m.n].slice(-200)));
    for (const c of ['global', 'rival']) L[c] = L[c].filter(x => x.sis || x.yo || x.n.toLowerCase() !== m.n.toLowerCase()); pinta(); avisa('Bloqueaste a ' + m.n + '.');
    if (Acceso.usuario()) Acceso.rpc('relics_amigo', { p_nombre: m.n, p_que: 'bloquea' }, true).catch(() => {});
  }
  function desbloquea(n) { localStorage.setItem('relics.bloqueados', JSON.stringify(bloqueos().filter(x => x !== n))); if (Acceso.usuario()) Acceso.rpc('relics_amigo', { p_nombre: n, p_que: 'quita' }, true).catch(() => {}); reglas(); }
  function reglas() {
    const c = $('#chat .lista-c'), p = el('p', 'sis', 'Respeta a todos. Nada de insultos, odio, cosas sexuales, datos personales, spam ni hacerte pasar por otro. Toca un mensaje para reportar o bloquear. '), a = el('button', 'enlace', 'Ver todas'); a.type = 'button'; a.dataset.doc = 'terminos'; a.dataset.ancla = 'chat'; p.append(a);
    const l = bloqueos().map(n => { const q = el('p', 'acc', n + ' '); q.append(boton('Desbloquear', () => desbloquea(n))); return q; });
    c.replaceChildren(p, el('p', 'sis', l.length ? 'Bloqueados:' : 'No has bloqueado a nadie.'), ...l, boton('Volver al chat', pinta)); c.scrollTop = 0;
  }
  function cuentas() { const t = nuevos.global + nuevos.rival, pon = (e, n) => { e.hidden = !n; e.textContent = n > 9 ? '9+' : n; }; $$('.b-chat .sin-leer').forEach(e => pon(e, t)); $$('#chat [data-c]').forEach(b => pon(b.querySelector('.sin-leer'), nuevos[b.dataset.c])); }
  // un código de mazo sale como botón: al tocarlo se ve el mazo y se puede guardar
  function cuerpo(t, de) { if (!/^RPD1-\S+$/.test(t)) return el('span', '', t); const r = Mazos.descifra(t); if (typeof r === 'string') return el('span', '', t); const b = el('button', 'trae-m', 'Ver mazo'); b.type = 'button'; b.onclick = () => { $('#chat').classList.remove('ve'); Mazos.anade(t, de); }; return b; }
  function linea(m) {
    if (m.sis) return el('p', 'sis', m.t); const ajeno = !m.yo, p = el('p', m.yo ? 'mio' : 'ajeno'), n = el(ajeno ? 'button' : 'b', 'quien', m.n);
    p.append(n, ' ', ...(m.a ? [Premios.chapa(m.a), ' '] : []), cuerpo(m.t, m.yo ? '' : m.n));
    if (ajeno) {
      n.type = 'button'; n.setAttribute('aria-expanded', 'false'); n.setAttribute('aria-label', m.n + ': reportar o bloquear');
      p.onclick = e => { if (e.target.closest('.trae-m,.acc') || String(getSelection())) return; const ya = p.querySelector('.acc'); $$('#chat .lista-c .ajeno .acc').forEach(x => x.remove()); $$('#chat .ajeno .quien').forEach(x => x.setAttribute('aria-expanded', 'false')); if (ya) return; const a = el('span', 'acc'); a.append(boton('Reportar', () => reporta(m)), boton('Bloquear', () => bloquea(m))); p.append(a); n.setAttribute('aria-expanded', 'true'); a.scrollIntoView({ block: 'nearest' }); };
    }
    return p;
  }
  function pinta() {
    const c = $('#chat .lista-c'), l = L[canal]; c.replaceChildren(...l.map(linea)); if (!l.length) c.append(el('p', 'sis', canal === 'global' ? 'Escribe a todos los que están en el juego. No compartas datos personales. Toca un mensaje para reportarlo o bloquear.' : 'Este chat solo lo ven ' + rival + ' y tú.')); c.scrollTop = c.scrollHeight;
    $$('#chat [data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === canal)); $('#chat input').placeholder = canal === 'global' ? 'Mensaje para todos' : 'Mensaje para ' + rival; if (abierto()) nuevos[canal] = 0; cuentas();
  }
  function mete(cual, m) { const l = L[cual]; l.push(m); if (l.length > 80) l.shift(); if (!abierto() || canal !== cual) { nuevos[cual]++; cuentas(); return; } const c = $('#chat .lista-c'), abajo = c.scrollHeight - c.scrollTop - c.clientHeight < 60; if (l.length === 1) c.replaceChildren(); c.append(linea(m)); while (c.children.length > 80) c.firstChild.remove(); if (abajo || m.yo) c.scrollTop = c.scrollHeight; }
  // freno por persona: como mucho 5 mensajes cada 8 segundos
  function deprisa(id) { const h = Date.now(), r = (ritmo.get(id) || []).filter(t => h - t < 8000); r.push(h); ritmo.set(id, r); return r.length > 5; }
  const valida = m => { const x = m && { id: String(m.id).slice(0, 20), k: String(m.k).slice(0, 24), n: limpio(m.n, 20) || 'Invitado', t: limpio(m.t, LARGO), a: Premios.deOtro(m.a, m.n) }; return x && x.t && !bloqueado(x.n) && !llegados.has(x.k) ? x : null; };
  function llega(ev, m) {
    if (ev === 'chat') { const x = valida(m); if (!x || x.id === Red.id || deprisa(x.id)) return; llegados.add(x.k); mete('global', x); }
    // a quien acaba de entrar le contesta uno solo de los que ya estaban
    else if (ev === 'hist?' && m && m.id !== Red.id && L.global.length) { clearTimeout(dado); dado = setTimeout(() => Mesa.alVestibulo('hist', { para: m.id, l: L.global.slice(-GUARDA).map(({ id, k, n, t, a }) => ({ id, k, n, t, a })) }), 100 + Math.random() * 1400); }
    else if (ev === 'hist') { clearTimeout(dado); if (m.para !== Red.id || !Array.isArray(m.l)) return; const l = m.l.slice(-GUARDA).map(valida).filter(Boolean); l.forEach(x => { llegados.add(x.k); x.yo = x.id === Red.id; }); L.global = [...l, ...L.global]; pinta(); }
  }
  let pedida = false; const pideHistoria = () => { if (pedida) return; pedida = true; Mesa.alVestibulo('hist?', { id: Red.id }); };
  function delRival(t) {
    t = limpio(t, LARGO); if (!t || Stickers.mudo || bloqueado(rival) || deprisa('rival')) return; mete('rival', { n: rival, t, riv: true }); Sonido.suena('carta-mostrar', .6); if (abierto() && canal === 'rival') return;
    const caja = $('#rival'), b = el('div', 'burbuja dicho', t); caja.querySelectorAll('.burbuja').forEach(x => x.remove()); caja.append(b); setTimeout(() => b.remove(), 5000);
  }
  function envia(e) {
    e.preventDefault(); const i = $('#chat input'), t = limpio(i.value, LARGO); if (!t) return; if (Date.now() - ultimo < 900) return; if (!Red.vivo) return mete(canal, { sis: true, t: 'Sin conexión: no se envió.' }); ultimo = Date.now(); i.value = '';
    if (canal === 'rival') { Mesa.alRival(t); return mete('rival', { n: Identidad.nombre(), t, yo: true }); } const m = { id: Red.id, k: Red.azarId(10), n: Identidad.nombre(), t, a: Premios.usa().t }; llegados.add(m.k); Mesa.alVestibulo('chat', m); mete('global', { ...m, yo: true });
  }
  // enviar algo al chat global desde otra pantalla; devuelve el motivo si no se pudo
  function manda(t) { if (!Red.vivo) return 'Sin conexión: no se envió.'; if (Date.now() - ultimo < 5000) return 'Espera unos segundos para volver a enviar.'; ultimo = Date.now(); const m = { id: Red.id, k: Red.azarId(10), n: Identidad.nombre(), t: limpio(t, LARGO), a: Premios.usa().t }; llegados.add(m.k); Mesa.alVestibulo('chat', m); mete('global', { ...m, yo: true }); return ''; }
  function enPartida(n) { rival = n; L.rival = []; nuevos.rival = 0; canal = n ? 'rival' : 'global'; $('#chat [data-c=rival]').hidden = !n; if (n) $('#chat').classList.remove('ve'); pinta(); }

  function iniciar(o) {
    op = o; const d = $('#d-nombre'); d.querySelector('form').onsubmit = guardaPerfil; d.onclick = e => { if (e.target === d && !d.dataset.primera) cierraPerfil(); };   // sin devolver false: cancelaría el envío
    $$('.b-chat').forEach(b => b.onclick = () => { $('#chat').classList.toggle('ve'); if (abierto()) { Registro.cierra(); if (nuevos.rival) canal = 'rival'; else if (nuevos.global) canal = 'global'; } pinta(); }); $('.cierra-c').onclick = () => $('#chat').classList.remove('ve');
    $('#b-reglas').onclick = reglas; $$('#chat [data-c]').forEach(b => b.onclick = () => { canal = b.dataset.c; pinta(); }); $('#chat form').onsubmit = envia; addEventListener('keydown', e => e.key === 'Escape' && e.target.closest && e.target.closest('#chat') && $('#chat').classList.remove('ve')); pinta(); avisos();
  }
  const alterna = () => { $('#chat').classList.toggle('ve'); if (abierto()) { Registro.cierra(); canal = nuevos.rival ? 'rival' : 'global'; } pinta(); };   // lo usa el refugio
  return { alterna, get abierto() { return abierto(); }, get nuevos() { return nuevos.global + nuevos.rival; }, iniciar, perfil, manda, avisos, llega, pideHistoria, delRival, enPartida };
})();
