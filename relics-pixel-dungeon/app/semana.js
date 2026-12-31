/* Premios del jefe: solo adornos. Gesto (pelear), borde de carta (cayó esa semana) y título (los 3 que más daño hicieron). Los reparte la base; aquí se guarda una copia para verlos al momento.
   Lo que llega de otros jugadores pasa por limpio(): solo valen los nombres de esta lista. */
const Premios = (() => {
  const L = localStorage, TITULOS = { goo: 'Pegajoso', platino: 'Platino' }, TIENE = 'relics.premios', USA = 'relics.adorno', lee = k => { try { return JSON.parse(L.getItem(k)); } catch { return null; } };
  const de = () => EN_WEB ? (Acceso.usuario() || {}).id || '' : 'local', mios = () => { const d = lee(TIENE); return d && d.u === de() && Array.isArray(d.l) ? d : { u: de(), l: [], nuevo: false }; };
  // títulos que Jared reparte desde el taller (tablon.json): a nombres concretos o a todos ('*'). Se guarda copia para verlos sin esperar
  const DADOS = 'relics.dados', VISTOS = 'relics.dados-vistos', FIJOS = Object.keys(TITULOS); let dado = [];
  const quien = () => String((EN_WEB ? (Acceso.usuario() || {}).nombre : Identidad.nombre()) || '').trim().toLowerCase(), esDado = j => dado.some(d => d.id === j);
  const mio = d => d.para.includes('*') || d.para.includes(quien()), regalado = (que, j) => dado.some(d => mio(d) && (que === 'titulo' && d.id === j || d.extra.includes(que + ':' + j)));
  function registra(l) {
    for (const d of dado) delete TITULOS[d.id];
    dado = (Array.isArray(l) ? l : []).filter(d => d && /^t-[a-z0-9-]{1,30}$/.test(d.id) && d.texto && Array.isArray(d.para)).slice(0, 100).map(d => ({ id: d.id, texto: String(d.texto).slice(0, 24), color: /^[a-z]{1,10}$/.test(d.color) ? d.color : 'verde', para: d.para.map(n => String(n).trim().toLowerCase()), extra: Array.isArray(d.extra) ? d.extra.filter(x => x === 'borde:goo' || x === 'gesto:goo') : [] }));
    for (const d of dado) if (d.id !== 't-platino') TITULOS[d.id] = d.texto;
  }
  registra(lee(DADOS));
  // quién tiene el Platino aprobado, y lo que se le cree a otro jugador
  const aprobado = n => { const d = dado.find(d => d.id === 't-platino'), x = String(n || '').trim().toLowerCase(); return !!d && (d.para.includes('*') || d.para.includes(x)); }, deOtro = (v, n) => v === 'platino' && EN_WEB && !aprobado(n) ? '' : vale(v);
  // lo recién regalado avisa en «Tu estilo», y el título se pone solo si no llevaba ninguno
  function dados(l) {
    registra(l); L.setItem(DADOS, JSON.stringify(dado)); const ya = lee(VISTOS) || [], mios_ = dado.filter(d => d.id !== 't-platino' && mio(d)), n = mios_.filter(d => !ya.includes(de() + '|' + d.id)); if (!n.length) return;
    L.setItem(VISTOS, JSON.stringify([...ya, ...n.map(d => de() + '|' + d.id)])); const a = usa(); if (!a.t) { a.t = n[0].id; L.setItem(USA, JSON.stringify(a)); if (Mesa.yo) Mesa.estado(Mesa.yo); } L.setItem(TIENE, JSON.stringify({ ...mios(), nuevo: true }));
  }
  const tiene = (que, jefe) => regalado(que, jefe) ? true : jefe === 'platino' ? (que === 'titulo' || que === 'borde') && Logros.tiene('platino') : mios().l.includes(que + ':' + jefe), vale = x => typeof x === 'string' && Object.hasOwn(TITULOS, x) ? x : '', 
    // l: hasta 3 logros para lucir al empezar la partida
    luce = l => Array.isArray(l) ? [...new Set(l.slice(0, 9).filter(k => typeof k === 'string' && Logros.info(k)))].slice(0, 3) : [], limpio = a => ({ t: vale(a && a.t), b: vale(a && a.b), l: luce(a && a.l) });
  const usa = () => { const a = limpio(lee(USA)); return { t: tiene('titulo', a.t) ? a.t : '', b: tiene('borde', a.b) ? a.b : '', l: a.l.filter(Logros.tiene) }; };
  // poner o quitar un logro de los que luces; false si ya llevas 3
  function lucir(k) { const a = usa(), i = a.l.indexOf(k); if (i >= 0) a.l.splice(i, 1); else if (a.l.length >= 3 || !Logros.tiene(k)) return false; else a.l.push(k); L.setItem(USA, JSON.stringify(a)); if (Mesa.yo) Mesa.estado(Mesa.yo); return true; }
  function pon(k, jefe) { const a = usa(); a[k] = a[k] === jefe ? '' : vale(jefe); L.setItem(USA, JSON.stringify(a)); if (Mesa.yo) Mesa.estado(Mesa.yo); }
  // lo recién ganado se pone solo si no llevaba nada
  function recibe(l) { const d = mios(), n = l.filter(x => !d.l.includes(x)); L.setItem(TIENE, JSON.stringify({ u: d.u, l, nuevo: d.nuevo || n.length > 0 })); const a = usa(), solo = d.l.length || !lee(USA); /* aparato nuevo con lo suyo ya bajado de la cuenta: se respeta */ for (const x of n) { const [q, j] = x.split(':'), k = { titulo: 't', borde: 'b' }[q]; if (k && solo && !a[k]) a[k] = j; } if (n.length && solo) { L.setItem(USA, JSON.stringify(a)); if (Mesa.yo) Mesa.estado(Mesa.yo); } }
  // el premio de tener todos los logros: se pone solo si no llevaba nada
  function platino() { const a = usa(), d = mios(); for (const k of ['t', 'b']) a[k] = a[k] || 'platino'; L.setItem(USA, JSON.stringify(a)); L.setItem(TIENE, JSON.stringify({ ...d, nuevo: true })); if (Mesa.yo) Mesa.estado(Mesa.yo); Estilo.punto(); }
  const visto = () => { const d = mios(); if (d.nuevo) L.setItem(TIENE, JSON.stringify({ ...d, nuevo: false })); };
  const texto = t => TITULOS[vale(t)] || '', chapa = t => { const e = document.createElement('em'); e.className = 'titulo t-' + vale(t); const d = dado.find(d => d.id === t); if (d) e.className += ' dado c-' + d.color; e.textContent = texto(t); return e; };
  return { aprobado, deOtro, TITULOS, FIJOS, esDado, dados, platino, tiene, usa, pon, lucir, recibe, visto, limpio, vale, texto, chapa, get nuevo() { return mios().nuevo; }, get borde() { return usa().b; } };
})();

/* El jefe de la semana: una sola vida entre todos, 3 peleas al día por cuenta y quién le quitó más (datos/supabase-jefe.sql).
   La semana empieza el lunes a medianoche de Perú. Si la base no está puesta o no hay internet, se puede practicar sin que cuente.
   En la versión local los números son de mentira y se guardan en el aparato. */
const Semana = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, L = localStorage, DEBE = 'relics.jefe-debe', PRUEBA = 'relics.jefe-prueba', AL_DIA = 3;
  // CANDADO: true cierra el jefe en el inicio (se ve, pero no se entra). Para abrirlo a todos: false. En local se prueba igual con ?jefe o ?premios
  const CANDADO = false, cerrado = CANDADO && (EN_WEB || !/[?&](jefe|premios)\b/.test(location.search));
  const ORDEN = ['goo'], real = EN_WEB, lunes = (d = 0) => { const t = new Date(Date.now() - 5 * 36e5), x = (t.getUTCDay() + 6) % 7; return Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - x + 7 * d) + 5 * 36e5; };
  // la semana del 21 de diciembre de 2026 es la primera
  const cual = () => ORDEN[((Math.round((lunes() - Date.UTC(2026, 11, 21, 5)) / 6048e5) % ORDEN.length) + ORDEN.length) % ORDEN.length], lee = k => { try { return JSON.parse(L.getItem(k)); } catch { return null; } };
  let E = null, mejores = [], reloj = 0;   // E: { vida, dano, hoy, mio, gente } o null si no se pudo leer
  const falso = () => { const s = lunes(), d = lee(PRUEBA); return d && d.s === s && d.dia === Diario.fecha() ? d : { s, dia: Diario.fecha(), vida: 3000, dano: 700, gente: 6, mio: 0, hoy: 0, ...(d && d.s === s && { dano: d.dano, mio: d.mio }) }; };
  const pide = (f, d) => Acceso.rpc(f, d || {}, true);
  async function trae() {
    if (!real) { E = falso(); mejores = [['Marea', 41], ['Kobo', 33], ['Rata Feliz', 27]].map(([nombre, dano]) => ({ nombre, dano })); if (E.mio) mejores.push({ nombre: Identidad.nombre(), dano: E.mio, yo: true }); mejores.sort((a, b) => b.dano - a.dano); return; }
    if (!Acceso.usuario()) { E = null; return; }
    try { await paga(); const [e, m] = await Promise.all([pide('relics_jefe_estado'), pide('relics_jefe_mejores')]); E = e && Number.isFinite(+e.vida) ? { vida: +e.vida, dano: +e.dano, hoy: +e.hoy, mio: +e.mio, gente: +e.gente } : null; mejores = Array.isArray(m) ? m.map(x => ({ nombre: String(x.nombre || 'Jugador').slice(0, 20), dano: +x.dano, yo: !!x.yo })) : []; } catch { E = null; }
  }
  // lo que no se pudo apuntar (se cerró el juego o falló internet) se apunta la próxima vez
  async function paga() { const d = lee(DEBE), u = Acceso.usuario(); if (!d || !u || d.u !== u.id) return; try { await pide('relics_jefe_pega', { p_id: d.id, p_dano: d.dano }); L.removeItem(DEBE); } catch (e) { if (e.estado >= 400 && e.estado < 500 && e.estado !== 401) L.removeItem(DEBE); } }
  // en la versión local no hay semanas cerradas: el título se da al entrar en los 3 primeros, y con ?premios salen los tres
  async function premia() {
    if (cerrado) return insignia();
    if (!real) { const d = falso(), t = new URLSearchParams(location.search).has('premios'), l = []; if (t || d.hoy) l.push('gesto:goo'); if (t) l.push('consuelo:goo'); if (t || (d.mio && d.dano >= d.vida)) l.push('borde:goo'); if (t || d.mio > 27) l.push('titulo:goo'); Premios.recibe(l); Entrega.prueba(); }
    else if (Acceso.usuario()) try {
      const r = await pide('relics_jefe_premios'); if (Array.isArray(r)) {
        const l = r.map(x => x.premio + ':' + x.jefe).filter(x => /^(gesto|borde|titulo|consuelo):\w+$/.test(x)), p = await podio(cual()), t = 'titulo:' + cual(); if (!p.firme && p.some(x => x.yo) && !l.includes(t)) l.push(t);
        Premios.recibe(l); Entrega.revisa(l, j => j === cual() ? p : podio(j));
      }
    } catch { /* sin internet se queda la copia */ }
    insignia();
  }
  // los 3 que se llevan el título: los guarda la base cuando cae el jefe (datos/supabase-premios-jefe.sql). Si ese archivo aún no está puesto, valen los 3 primeros de la tabla, solo con el jefe ya vencido
  async function podio(j) {
    const limpio = (l, firme) => Object.assign(l.map((x, i) => ({ puesto: +x.puesto || i + 1, nombre: String(x.nombre || 'Jugador').slice(0, 20), dano: +x.dano || 0, yo: !!x.yo })), { firme });
    try { const l = await pide('relics_jefe_podio', { p_jefe: j }); return limpio(Array.isArray(l) ? l : [], true); } catch (e) { if (e.estado !== 404 || j !== cual()) return limpio([], true); }
    try { const [e, m] = await Promise.all([pide('relics_jefe_estado'), pide('relics_jefe_mejores')]); return limpio(e && +e.dano >= +e.vida && Array.isArray(m) ? m.slice(0, 3) : [], false); } catch { return limpio([], true); }
  }
  const quedan = () => E ? Math.max(0, AL_DIA - E.hoy) : 0;
  function insignia() { const e = $('#p-inicio [data-ir=jefe] em'); if (e) e.closest('button').classList.toggle('candado', cerrado); if (e) e.textContent = cerrado ? 'Pronto' : Premios.nuevo ? '¡Premio!' : JEFES[cual()].nombre; Estilo.punto(); }
  function dibuja() {
    const id = cual(), J = JEFES[id], p = $('#p-jefe'), q = quedan(), resta = E ? Math.max(0, E.vida - E.dano) : 0; p.dataset.jefe = id; p.querySelector('h2').textContent = J.titulo; p.querySelector('.frase').textContent = J.texto;
    const v = p.querySelector('.vida-t'); v.hidden = !E; if (E) { v.style.setProperty('--v', resta / E.vida); v.querySelector('b').textContent = resta ? `${resta} de ${E.vida}` : '¡Vencido!'; }
    p.querySelector('.nota').textContent = !E ? (real && Acceso.usuario() ? 'Ahora no se puede leer la vida compartida. Puedes practicar sin que cuente.' : 'Entra con tu cuenta para que tu daño cuente.') : resta ? `Es una sola vida entre todos. ${E.gente === 1 ? 'Ya peleó 1 jugador' : `Ya pelearon ${E.gente} jugadores`}${E.mio ? `, y tú le quitaste ${E.mio}` : ''}.` : 'Cayó entre todos. El título ya es de los 3 que más daño le hicieron.';
    p.querySelector('.trucos').replaceChildren(...J.trucos.map(([n, t]) => { const l = el('li'); l.append(el('b', '', n), el('span', '', t)); return l; }));
    const t = p.querySelector('.tabla'); t.replaceChildren(...mejores.slice(0, 10).map((x, i) => { const l = el('li', x.yo ? 'yo' : ''); l.append(el('i', '', i + 1), el('b', '', x.nombre), el('span', '', x.dano)); return l; })); p.querySelector('.sin-t').hidden = !!mejores.length;
    const usa = Premios.usa(), N = J.nombre; p.querySelector('.premios').replaceChildren(...[...(Premios.tiene('consuelo', id) ? [['consuelo', 'Emote «¡Casi!»', '']] : []), ['gesto', 'Emote del ' + N, 'Pelea una vez.'], ['borde', 'Marco pegajoso', 'Pelea la semana en que caiga.', 'b'], ['titulo', `Título «${Premios.texto(id)}»`, 'Queda entre los 3 que más daño hicieron.', 't']].map(([q, nom, como, k]) => {
      const ya = Premios.tiene(q, id), l = el('li', ya ? 'ya' : ''), t = el('span'); t.append(el('b', '', nom), el('small', '', ya ? (k ? (usa[k] === id ? 'Lo llevas puesto.' : 'Ganado.') : 'Ganado. Ponlo en Personalizar.') : como)); l.append(el('i', 'pr-' + q), t);
      if (ya && k) { const b = el('button', '', usa[k] === id ? 'Quitar' : 'Poner'); b.onclick = () => { Premios.pon(k, id); Sonido.suena('carta-tomar'); dibuja(); }; l.append(b); } return l; }));
    const n = p.querySelector('.intentos'); n.hidden = !E; n.querySelector('span').textContent = q ? (q === 1 ? 'Te queda 1 pelea hoy' : `Te quedan ${q} peleas hoy`) : 'Mañana tienes 3 peleas más'; n.querySelector('div').replaceChildren(...[0, 1, 2].map(i => el('i', i < q ? 've' : '')));
    $('#b-jefe').textContent = q ? 'Pelear' : 'Practicar sin que cuente'; const falta = lunes(1) - Date.now(), d = Math.floor(falta / 864e5), h = Math.floor(falta / 36e5) % 24; p.querySelector('.queda-t').textContent = `Termina en ${d ? d + (d === 1 ? ' día y ' : ' días y ') : ''}${h ? h + ' h' : Math.max(1, Math.ceil(falta / 6e4) % 60) + ' min'}`;
  }
  async function pinta() { dibuja(); clearInterval(reloj); reloj = setInterval(() => $('#menu').dataset.p === 'jefe' ? dibuja() : clearInterval(reloj), 60000); await trae(); await premia(); if ($('#menu').dataset.p === 'jefe') { dibuja(); Premios.visto(); insignia(); } }
  // tocar el botón cerrado: el candado se sacude
  function llama() { const b = $('#p-inicio [data-ir=jefe]'); Sonido.suena('error'); b.classList.remove('sacude'); void b.offsetWidth; b.classList.add('sacude'); }
  let empieza = false; async function pelear() {
    if (empieza) return; empieza = true; $('#b-jefe').disabled = true; let id = null;
    try { if (quedan()) { if (!real) { const d = falso(); d.hoy++; L.setItem(PRUEBA, JSON.stringify(d)); id = 'local'; } else { id = await pide('relics_jefe_empieza'); if (!id) { await trae(); return dibuja(); } L.setItem(DEBE, JSON.stringify({ u: Acceso.usuario().id, id, dano: 0 })); } } await Menu.bot('experto', null, null, { id: cual(), cuenta: id }); }
    catch { E = null; dibuja(); } finally { empieza = false; $('#b-jefe').disabled = false; }
  }
  // cada turno se deja apuntado cuánto va, por si se cierra el juego
  function lleva(n) { const d = lee(DEBE); if (d && P.pelea && d.id === P.pelea.cuenta && n > d.dano) { d.dano = n; L.setItem(DEBE, JSON.stringify(d)); } }
  async function acaba(n) { const c = P.pelea && P.pelea.cuenta; if (!c) return; if (!real) { const d = falso(); d.dano = Math.min(d.vida, d.dano + n); d.mio += n; L.setItem(PRUEBA, JSON.stringify(d)); return; } lleva(n); await paga(); }
  return { cerrado, llama, pinta, premia, pelear, lleva, acaba, insignia, cual };
})();
