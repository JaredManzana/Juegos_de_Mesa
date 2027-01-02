/* Inventario (antes «Personalizar»): lo que tienes guardado (sobres, objetos del refugio y brillantes) y lo que te puedes poner: el bioma de tu mitad del mapa, tu héroe, qué criaturas del refugio van en lugar de tus reliquias, los 6 emotes que llevas, tu título, el marco de tus cartas y los 3 logros que luces.
   Para añadir otra cosa: una pestaña más en PESTAS con su función. El bioma viaja al rival en «adorno» (red.js), como el título y las mascotas. */
const Estilo = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const BIOMAS = { sewers: 'Alcantarillas', prison: 'Prisión', caves: 'Cuevas', city: 'Ciudad enana', halls: 'Infierno' }, IDS = Object.keys(BIOMAS), CL = 'relics.bioma', DEL_PASE = { inundada: 'Inundada' };   // los del Pase no salen nunca al azar
  const vale = z => typeof z === 'string' && (IDS.includes(z) || Object.hasOwn(DEL_PASE, z)) ? z : '', mio = () => { const z = vale(localStorage.getItem(CL)); return DEL_PASE[z] && !delPase(z) ? '' : z; }, delPase = z => Extras.de('tablero:' + z) ? Extras.de('tablero:' + z) > 0 : PaseDatos.tengo('tablero', z);
  // quien no eligió (los bots, «al azar» y las versiones viejas) recibe uno según la semilla: así los dos jugadores y quien mira ven lo mismo
  const de = (z, semilla, silla) => { if (vale(z)) return z; const s = semilla >>> 0, a = s % 5; return IDS[silla ? (a + 1 + (s >>> 8) % 4) % 5 : a]; };

  const REL = [[246, 'Libro'], [244, 'Reloj'], [243, 'Talismán'], [60, 'Corona']], PESTAS = { sobres: ['Sobres', sobres], objetos: ['Objetos', objetos], brillos: ['Brillantes', brillos], retrato: ['Marco', retratos], titulo: ['Título', titulo], logros: ['Logros', logros], mascota: ['Mascota', mascota], mazo: ['Mazo', mazo], fotos: ['Fotos', fotos], heroe: ['Héroe', heroe], marco: ['Cartas', marco], dorso: ['Dorso', dorso], emotes: ['Stickers', emotes], mascotas: ['Reliquias', mascotas], mapa: ['Mapa', mapa], victoria: ['Victoria', victoria] };
  const GRUPOS = { guardado: ['Guardado', ['sobres', 'objetos', 'brillos']], perfil: ['Mi perfil', ['retrato', 'titulo', 'logros', 'mascota', 'mazo', 'fotos']], partida: ['En partida', ['heroe', 'marco', 'dorso', 'emotes', 'mascotas', 'mapa', 'victoria']] }, grupoDe = k => Object.keys(GRUPOS).find(g => GRUPOS[g][1].includes(k)), ult = {};   // ult: la última pestaña vista de cada grupo
  // cada pestaña dice para qué sirve: icono de iconos.png y una línea en lenguaje llano
  const GUIA = { guardado: 'Lo que tienes', perfil: 'Cómo te ven', partida: 'Al jugar' }, QUE = { sobres: [39, 'Cartas por abrir'], objetos: [2, 'Lo de tu refugio'], brillos: [8, 'Tus cartas que brillan'],
    retrato: [25, 'Borde de tu retrato'], titulo: [23, 'Frase bajo tu nombre'], logros: [29, 'Tus 3 medallas'], mascota: [1, 'La que enseñas'], mazo: [14, 'El que enseñas'], fotos: [19, 'De tu refugio'],
    heroe: [10, 'Tu personaje'], marco: [18, 'Borde de tus cartas'], dorso: [4, 'Revés de tus cartas'], emotes: [21, 'Caritas que envías'], mascotas: [0, 'Quién va a tu lado'], mapa: [32, 'Tu lado del tablero'], victoria: [24, 'Lo que sale al ganar'] };
  const rotulo = (b, n, d) => { const t = el('span'); t.append(el('b', '', n), el('small', '', d)); b.append(t); return b; };
  let op = {}, pesta = 'sobres', sitio = 0, hueco = 0, late = 0, ojo = 0, directo = false;
  function dibuja(c, h, w, a, k, fila = 0) { const por = Math.floor(h.w / w); c.width = w; c.height = a; c.style.setProperty('--w', w); c.style.setProperty('--a', a); const x = k % por * w, y = (Math.floor(k / por) + fila) * a; let v = 0; busca: for (; v < a - 1; v++) for (let i = 0; i < w; i++) if (h.px[((y + a - 1 - v) * h.w + x + i) * 4 + 3] > 40) break busca; c.getContext('2d').drawImage(h.img, x, y, w, a, 0, v, w, a); }   // v: filas vacías bajo el dibujo; se baja para que pise la peana
  const bicho = b => { const c = el('canvas'), f = ANIMACIONES[b.id]; Tintes.hoja(b.id, b.v).then(h => dibuja(c, h, f.w, f.h, f.a.reposo.c[0])).catch(() => {}); return c; };
  const reliquia = i => { const c = el('canvas'); Motor.hoja('assets/sprites/objetos/items.png').then(h => dibuja(c, h, 16, 16, REL[i][0])).catch(() => {}); return c; };
  const figHeroe = id => { const c = el('canvas'), f = ANIMACIONES['@heroe']; Motor.hoja(`assets/heroes/${id}.png`).then(h => dibuja(c, h, f.w, f.h, f.a.reposo.c[0], 6)).catch(() => {}); return c; };
  const boton = (c, si, f) => { const b = el('button', c); b.type = 'button'; b.setAttribute('aria-pressed', !!si); b.onclick = f; return b; };

  // los emotes se mueven solos: se paran al repintar y al salir de esta pantalla
  const para = () => document.querySelectorAll('#p-estilo canvas').forEach(c => c.parar && c.parar());
  function emote(id, lado) { const s = el('span', 'emo'); Stickers.dibujo(id, lado).then(c => { if (s.isConnected) s.append(c); else c.parar(); }).catch(() => {}); return s; }
  /* ----- lo que se ve en tu perfil ----- */
  const pon = (k, v) => { localStorage.setItem(k, JSON.stringify(v)); Sonido.suena('carta-soltar'); pinta(); };
  const opcion = (c, si, f, dib, t, sub, falta) => { const b = boton('quien-e ' + c + (falta ? ' falta' : ''), si, falta ? () => { Sonido.suena('error'); $('#e-nota').textContent = falta + '.'; } : f); b.append(dib, el('small', '', t)); if (sub) b.append(el('em', '', sub)); return b; };
  function retratos(o) {
    o.className = 'marcos-e'; const y = Comunidad.miMarco(), l = Object.entries(Comunidad.MARCOS);
    o.replaceChildren(...l.map(([k, [n, , como]]) => opcion('marco-p', k === y, () => pon('relics.marco', k), Comunidad.retrato(Identidad.heroe(), k), n, k === y ? 'Puesto' : Comunidad.marcoLibre(k) ? '' : como, Comunidad.marcoLibre(k) ? '' : como)));
    $('#e-tit').textContent = `Marcos · ${l.filter(([k]) => Comunidad.marcoLibre(k)).length} de ${l.length}`; return 'El marco rodea tu retrato en el perfil, en amigos y en tu tarjeta de la partida.';
  }
  function fotos(o) {
    o.className = 'fotos-e'; const t = Comunidad.fotos(), y = Comunidad.elegidas().map(q => q.t);
    if (!t.length) { const b = boton('principal', false, () => { Menu.ir('inicio'); $('#b-tutorial').click(); }); b.removeAttribute('aria-pressed'); b.textContent = ElRefugio.tiene() ? 'Ir al refugio' : 'Hacer el tutorial'; o.replaceChildren(el('p', 'nota-p', 'Toma fotos con la cámara de tu refugio (tecla F) y elige aquí cuáles se ven.'), b); return ''; }
    o.replaceChildren(...t.map(q => { const si = y.includes(q.t), i = el('img'); i.src = q.i; i.alt = 'Foto del refugio'; return opcion('foto-e', si, () => pon('relics.fotos.perfil', si ? y.filter(x => x !== q.t) : [...y, q.t]), i, si ? 'Se ve' : 'No se ve'); })); return 'Toca una foto para mostrarla o quitarla de tu perfil.';
  }
  function mazo(o) {
    o.className = 'premios-e mazos-e'; const y = (Comunidad.mazoMio() || {}).n, l = Mazos.lista;
    if (!l.length) { o.replaceChildren(el('p', 'nota-p', 'Todavía no tienes un mazo completo. Ármalo en Mazos.')); return ''; }
    o.replaceChildren(...l.map(m => { const b = boton('premio-e', m.nombre === y, () => pon('relics.mazo.perfil', m.id)), t = el('span'); t.append(el('b', '', m.nombre), el('small', '', m.nombre === y ? 'Es el que se ve' : 'Mostrar este')); b.append(icono(14), t); return b; })); return 'Tus amigos pueden verlo y copiarlo. Durante una partida nadie lo ve.';
  }
  const icono = i => { const e = el('i', 'in'); e.style.setProperty('--i', i); return e; };
  const carta = k => { const c = el('canvas', 'dorso-p'); Carta3D.dorso(k).then(d => { c.width = d.width; c.height = d.height; c.getContext('2d').drawImage(d, 0, 0); }).catch(() => {}); return c; };
  // lo del Pase dice en qué nivel sale; los dorsos de zona, a qué rango hay que llegar
  const nivelPase = (t, id) => `Nivel ${PaseDatos.P.findIndex(p => p.t === t && p.id === id) + 1} del Pase`, unos = (o, k, que, lista, normal, dib, como) => { const y = Premios.usa()[k]; o.className = 'marcos-e'; o.replaceChildren(...['', ...Object.keys(lista)].map(j => { const si = !j || Premios.tiene(que, j), f = si ? '' : como(j); return opcion('premio-p', y === j, () => { if (y !== j) Premios.pon(k, j || y); Sonido.suena('carta-soltar'); pinta(); }, dib(j), j ? lista[j] : normal, y === j ? 'Puesto' : f, f); })); };
  function dorso(o) { unos(o, 'd', 'dorso', Premios.DORSOS, 'Del juego', carta, j => j === 'rejilla' ? nivelPase('dorso', j) : 'Termina una temporada de Ranked en esta zona'); return 'El revés de tus cartas. Tu rival lo ve en tu mano y en tu mazo.'; }
  function victoria(o) { unos(o, 'v', 'victoria', Premios.VICTORIAS, 'Del juego', j => { if (j) return Victoria.mini(); const i = el('img', 'letra-v'); i.src = 'assets/ui/letrero-victoria.png'; i.alt = ''; return i; }, j => nivelPase('victoria', j)); return 'Lo que se ve cuando ganas.'; }
  // las brillantes que tienes: tocar una la lleva normal o brillante
  function brillos(o) {
    o.className = 'brillos-e'; const mias = (PaseDatos.copia() || {}).brillos || {}, l = CARTAS.filter(c => mias[c.id]).sort((a, b) => mias[b.id] - mias[a.id] || a.costo - b.costo);
    if (!l.length) { const b = boton('principal', false, () => Menu.ir('pase')); b.removeAttribute('aria-pressed'); b.textContent = 'Ir al Pase'; o.replaceChildren(el('p', 'nota-p', 'Todavía no tienes cartas brillantes. Saldrán de los sobres que guardes; también se ganan en el Pase y en Ranked.'), b); return ''; }
    const ojo = new IntersectionObserver(q => { for (const x of q) if (x.isIntersecting) { ojo.unobserve(x.target); viste(x.target); } }, { root: o, rootMargin: '250px' });
    function viste(b) { const id = b.dataset.c, v = Premios.usa().c[id] || 0; b.setAttribute('aria-pressed', !!v); b.lastChild.textContent = v === 2 ? 'Dorada' : v ? 'Brillante' : 'Normal'; Carta3D.plana(POR[id], 4, { b: Premios.usa().b, v }).then(x => { const c = el('canvas'); c.width = x.width; c.height = x.height; c.getContext('2d').drawImage(x, 0, 0); const a = b.querySelector('canvas'); a ? a.replaceWith(c) : b.prepend(c); }).catch(() => {}); }
    o.replaceChildren(...l.map(c => { const b = boton('brillo-e', false, () => { Premios.brilla(c.id); Sonido.suena('carta-pasar'); viste(b); }); b.dataset.c = c.id; b.setAttribute('aria-label', c.nombre); b.append(el('small', '', '')); ojo.observe(b); return b; }));
    $('#e-tit').textContent = `Brillantes · ${l.length} de ${CARTAS.length}`; return 'Toca una carta para llevarla normal o brillante. Juegan igual y tu rival las ve.';
  }
  /* ----- lo guardado ----- */
  function sobres(o) {
    o.className = 'sobres-e'; const l = Pase.guardados(), d = Pase.mio(), b = boton(l.length ? '' : 'principal', false, () => { Menu.ir('pase'); Pase.tienda(); }); b.removeAttribute('aria-pressed'); b.textContent = d && d.gratis ? 'Conseguir uno gratis' : 'Conseguir sobres';
    $('#e-tit').textContent = l.length ? `Sobres · ${Pase.totalS()}` : 'Sobres';
    if (!l.length) { o.replaceChildren(el('p', 'nota-p', d ? 'Aquí se guardan tus sobres. Todavía no tienes ninguno.' : 'Entra con tu cuenta para guardar sobres.'), ...(d ? [b] : [])); return d ? Pase.CERRADO : ''; }
    o.replaceChildren(...l.map(([t, n]) => { let q = null; if (d.abren) { q = el('button', 'principal', 'Abrir'); q.type = 'button'; q.onclick = () => Pase.abrir(t); } const f = Pase.enEstante(t, Pase.trae(t), q, n); f.querySelector('.foto-s').onclick = () => Pase.abrir(t); return f; }), b); return d.abren ? 'Toca un sobre para abrirlo.' : Pase.CERRADO;
  }
  // lo del refugio: se lee de lo guardado y se dibuja con los nombres y las piezas del propio refugio. Sus datos se cargan aparte porque repiten nombres de este juego
  let casa = null; const deCasa = () => casa = casa || (async () => { const v = '?v=' + ($('meta[name=version]').content || ''), [a, d, img] = await Promise.all([...['aldea-atlas.js', 'aldea-datos.js'].map(f => fetch('app/' + f + v).then(r => { if (!r.ok) throw Error(f); return r.text(); })), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'assets/aldea/piezas.png' + v; })]); return { ...new Function(a + ';' + d + ';return { AL, MAT, PLANTAS, MUEBLES, TESOROS, RELIQUIAS, RAREZAS, COLORES, POCIONES };')(), img }; })().catch(e => { casa = null; throw e; });
  function objetos(o) {
    o.className = 'objetos-e'; let R = null; try { R = JSON.parse(localStorage.getItem('relics.refugio')); } catch { /* vacío */ } const S = R && R.aldea, ir = () => { const b = boton('principal', false, () => { Menu.ir('inicio'); $('#b-tutorial').click(); }); b.removeAttribute('aria-pressed'); b.textContent = ElRefugio.tiene() ? 'Ir al refugio' : 'Hacer el tutorial'; return b; };
    if (!S || !ElRefugio.tiene()) { o.replaceChildren(el('p', 'nota-p', ElRefugio.tiene() ? 'Aquí verás lo que juntes en tu refugio.' : 'El refugio se abre al terminar el tutorial. Lo que juntes ahí se verá aquí.'), ir()); return ''; }
    deCasa().then(C => {
      if (pesta !== 'objetos') return; const pieza = n => { const a = C.AL[n] || [0, 0, 1, 1], c = el('canvas'), k = Math.max(1, Math.min(3, Math.floor(44 / Math.max(a[2], a[3])))); c.width = a[2]; c.height = a[3]; c.style.width = Math.min(44, a[2] * k) + 'px'; c.getContext('2d').drawImage(C.img, a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]); return c; }, hijos = [];
      const g = (t, l) => { l = l.filter(q => q[1] > 0); if (!l.length) return; hijos.push(el('h4', '', t)); for (const [i, n, x] of l) { const d = el('div', 'cosa-e'); d.append(pieza(i), el('small', '', x), el('em', '', n > 9999 ? '9999+' : n)); hijos.push(d); } }, v = q => Object.keys(q || {});
      const NOM = { madera: 'Madera', piedra: 'Piedra', cristal: 'Cristal', tierra: 'Tierra' }, hue = Array.isArray(S.hue) ? S.hue : [];
      g('Materiales', [['rocio', Math.floor(+R.rocio || 0), 'Rocío'], ...Object.keys(C.MAT).map(k => [C.MAT[k], (S.mat || {})[k], NOM[k]])]); g('Huevos', C.RAREZAS.map((q, r) => { const l = hue.filter(h => (MASCOTAS[h.id] || {}).r === r); return ['h_' + (l[0] || {}).id, l.length, q.n]; })); g('Pociones', Object.keys(C.POCIONES).map(k => ['po_' + k, (S.poc || {})[k], C.POCIONES[k].n.replace(/^Poción de /, '').replace(/^./, x => x.toUpperCase())]));
      g('Tesoros', Object.keys({ ...C.TESOROS, ...C.RELIQUIAS }).map(k => ['f' + k, (S.mat || {})[k], C.MUEBLES[k].n])); const P = k => C.PLANTAS[k]; g('Cosecha', v(S.bolsa).filter(P).map(k => [`q${k}_3`, S.bolsa[k], P(k).n])); g('Cosecha dorada', v(S.oro).filter(P).map(k => [`q${k}_3`, S.oro[k], P(k).n])); g('Semillas', v(S.sem).filter(P).map(k => [`q${k}_s`, S.sem[k], P(k).n])); g('Tintes', C.COLORES.map(([n], i) => [`q4_${i}_3`, (S.tintes || {})[i], n]));
      o.replaceChildren(...(hijos.length ? hijos : [el('p', 'nota-p', 'Todavía no has juntado nada en tu refugio.')]), ir());
    }).catch(() => { if (pesta === 'objetos') o.replaceChildren(el('p', 'nota-p', 'No se pudo leer tu refugio. Revisa tu internet.')); }); if (o.dataset.p !== 'objetos') o.replaceChildren(el('p', 'nota-p', 'Abriendo tu mochila…')); return 'Se usan y se venden en tu refugio.';
  }
  function mascota(o) {
    o.className = 'mascotas-e'; const l = ElRefugio.todas(), y = Comunidad.miMascota();
    if (!l.length) { o.replaceChildren(el('p', 'nota-p', 'Todavía no tienes mascotas. Consíguelas en tu refugio.')); return ''; }
    o.replaceChildren(...l.map(m => { const si = !!y && localStorage.getItem('relics.mascota.perfil') ? JSON.parse(localStorage.getItem('relics.mascota.perfil')) === m.u : m === l[0]; return opcion('', si, () => pon('relics.mascota.perfil', m.u), bicho(m), m.n || 'Mascota'); })); return 'Sale en la vitrina de tu perfil.';
  }
  // arriba, cómo se verá tu lado: tu héroe y tus cuatro acompañantes; en Stickers, los que llevas
  function vitrina() {
    const v = $('#e-vitrina'), z = mio(), t = Premios.usa().t, l = ElRefugio.enReliquias(); v.hidden = pesta !== 'emotes' && pesta !== 'mascotas' && pesta !== 'mapa'; v.dataset.z = z || 'azar'; v.style.backgroundImage = z ? `url(assets/ui/sala-${z}.webp)` : '';
    if (pesta === 'emotes') return v.replaceChildren(...Stickers.elegidos().map((id, i) => { const b = boton('puesto con-emo', hueco === i, () => { hueco = i; pinta(); }); b.append(emote(id, innerHeight <= 480 ? 46 : innerWidth <= 600 ? 54 : 78), el('small', '', Stickers.L[id][9])); b.setAttribute('aria-label', `Emote ${i + 1}: ${Stickers.L[id][9]}. Cambiar`); return b; }));
    if (pesta === 'logros') { const mis = Premios.usa().l; return v.replaceChildren(...[0, 1, 2].map(i => { const x = Logros.info(mis[i]), b = boton('puesto con-logro' + (x ? '' : ' vacio'), false, () => x && luce(x)); b.removeAttribute('aria-pressed'); b.disabled = !x; b.append(x ? Logros.medalla(x) : el('i', 'medalla hueca'), el('small', '', x ? x[1] : 'Vacío')); b.setAttribute('aria-label', x ? `Quitar ${x[1]}` : 'Sitio vacío'); return b; })); }
    const lugar = i => { const b = boton('puesto', pesta === 'mascotas' && sitio === i, () => { sitio = i; pesta = 'mascotas'; pinta(); }), m = l[i]; b.append(m ? bicho(m) : reliquia(i), el('small', '', m ? m.n || 'Mascota' : REL[i][1])); b.setAttribute('aria-label', `Cambiar ${REL[i][1].toLowerCase()}`); return b; };
    const h = boton('puesto yo', false, () => { pesta = 'heroe'; pinta(); }); h.append(figHeroe(Identidad.heroe()), el('small', '', Identidad.nombre())); if (t) h.append(Premios.chapa(t)); v.replaceChildren(lugar(0), lugar(1), h, lugar(2), lugar(3));
  }
  function mapa(o) {
    o.className = 'mapas'; const z = mio(), pon = x => () => { localStorage.setItem(CL, x || 'azar'); Sonido.suena('carta-soltar'); pinta(); };
    o.replaceChildren(...IDS.map(k => { const b = boton('mapa', k === z, pon(k)), i = el('i'); i.style.backgroundImage = `url(assets/ui/sala-${k}.webp)`; b.append(i, el('span', '', BIOMAS[k])); return b; }), ...Object.keys(DEL_PASE).map(k => { const si = delPase(k), b = boton('mapa' + (si ? '' : ' falta'), k === z, si ? pon(k) : () => { Sonido.suena('error'); $('#e-nota').textContent = nivelPase('tablero', k) + '.'; }), i = el('i'); i.style.backgroundImage = `url(assets/ui/sala-${k}.webp)`; b.append(i, el('span', '', si ? DEL_PASE[k] : nivelPase('tablero', k))); return b; }), (() => { const b = boton('mapa azar', !z, pon('')), i = el('i'); IDS.forEach(k => { const t = el('u'); t.style.backgroundImage = `url(assets/ui/sala-${k}.webp)`; i.append(t); }); b.append(i, el('span', '', 'Al azar')); return b; })());
    return 'Tu mitad del tablero y su música. El rival pone la suya.';
  }
  function heroe(o) {
    o.className = 'heroes-e'; const y = Identidad.heroe();
    o.replaceChildren(...HEROES.map(([id, n]) => { const b = boton('heroe', id === y, () => { Identidad.ponerHeroe(id); Sonido.suena('carta-tomar'); op.alCambiar(); if (Mesa.yo) Mesa.estado(Mesa.yo); pinta(); }), i = el('i'); i.style.backgroundImage = `url(assets/ui/heroe-${id}.webp)`; b.append(i, el('span', '', n)); return b; })); return 'Solo cambia el aspecto: todos juegan igual.';
  }
  function mascotas(o) {
    o.className = 'mascotas-e'; const l = ElRefugio.todas(), puestas = ElRefugio.puestas();
    if (!l.length) { const b = boton('principal', false, () => { Menu.ir('inicio'); $('#b-tutorial').click(); }); b.removeAttribute('aria-pressed'); b.textContent = ElRefugio.tiene() ? 'Ir al refugio' : 'Hacer el tutorial'; o.replaceChildren(b); return ElRefugio.tiene() ? 'Todavía no tienes mascotas. Consíguelas en el refugio.' : 'Las mascotas viven en el refugio, que se abre al terminar el tutorial.'; }
    const pon = u => () => { if (!ElRefugio.ponReliquia(sitio, u)) return; Sonido.suena('carta-soltar'); clearTimeout(late); late = setTimeout(() => Acceso.sincroniza(), 1500); pinta(); };
    const r = boton('quien-e', puestas[sitio] == null, pon(null)); r.append(reliquia(sitio), el('small', '', REL[sitio][1])); o.replaceChildren(r, ...l.map(m => { const b = boton('quien-e', puestas[sitio] === m.u, pon(m.u)); if (puestas.includes(m.u) && puestas[sitio] !== m.u) b.classList.add('usada'); b.append(bicho(m), el('small', '', m.n || 'Mascota')); return b; }));
    return `Elige quién ocupa el lugar de ${['tu libro', 'tu reloj', 'tu talismán', 'tu corona'][sitio]}. Arriba puedes tocar otro sitio.`;
  }
  // los que faltan por ganar salen apagados y dicen cómo se consiguen
  const jefeDe_ = j => (typeof JEFES !== 'undefined' && JEFES[j] || {}).nombre || 'jefe', deTodos = j => (typeof JEFES !== 'undefined' && JEFES[j] || {}).todos, CAE = j => `Hazle daño a ${jefeDe_(j)} la semana en que caiga`, COMO = { pase: n => `Nivel ${n} del Pase`, gesto: j => deTodos(j) ? CAE(j) : `Pelea una vez contra ${jefeDe_(j)}`, gesto2: CAE, titulo: j => j === 'matarratas' ? nivelPase('titulo', j) : j === 'platino' ? 'Consigue todos los logros' : deTodos(j) ? CAE(j) : `Queda entre los 3 que más daño le hagan a ${jefeDe_(j)}`, borde: j => j === 'baba' ? nivelPase('borde', j) : j === 'platino' ? 'Consigue todos los logros' : deTodos(j) ? CAE(j) : `Pelea contra ${jefeDe_(j)} la semana en que caiga` };
  function emotes(o) {   // los de consuelo solo los ve quien ya los tiene: no se pueden ganar a propósito
    o.className = 'emotes-e'; const l = Stickers.elegidos(); hueco = Math.min(hueco, l.length - 1);
    o.replaceChildren(...Object.keys(Stickers.L).filter(id => Stickers.libre(id) || Stickers.PREMIO[id][0] !== 'consuelo').map(id => { const si = Stickers.libre(id), pr = Stickers.PREMIO[id], b = boton('quien-e', l[hueco] === id, () => { if (!si) { Sonido.suena('error'); $('#e-nota').textContent = COMO[pr[0]](pr[1]) + '.'; return; } Stickers.elige(hueco, id); Sonido.suena(Stickers.L[id][7], .7); pinta(); }); if (!si) b.classList.add('falta'); else if (l.includes(id) && l[hueco] !== id) b.classList.add('usada'); b.append(emote(id, innerWidth <= 600 ? 56 : innerHeight <= 760 ? 48 : 56), el('small', '', Stickers.L[id][9])); return b; }));
    return 'Llevas 6 a la partida. Toca uno de arriba y elige cuál va en su lugar.';
  }
  // título y marco: «ninguno» y uno por cada jefe
  function premios(o, k, que, ninguno, nombre, muestra) {
    const usa = Premios.usa()[k]; o.className = 'premios-e ' + que; o.replaceChildren(...['', ...Object.keys(que === 'borde' ? Premios.BORDES : Premios.TITULOS).filter(j => !Premios.esDado(j) || que === 'titulo' && Premios.tiene(que, j))].map(j => { const si = !j || Premios.tiene(que, j), b = boton('premio-e', usa === j, () => { if (!si) { Sonido.suena('error'); $('#e-nota').textContent = COMO[que](j) + '.'; return; } if (usa !== j) Premios.pon(k, j || usa); Sonido.suena('carta-soltar'); pinta(); }), t = el('span'); if (!si) b.classList.add('falta'); t.append(el('b', '', j ? nombre(j) : ninguno), el('small', '', si ? (usa === j ? 'Lo llevas puesto' : j ? 'Ganado' : '') : COMO[que](j))); b.append(muestra(j), t); return b; }));
  }
  function titulo(o) { premios(o, 't', 'titulo', 'Sin título', Premios.texto, j => { const s = el('span', 'placa-e'); s.append(el('b', '', Identidad.nombre())); if (j) s.append(Premios.chapa(j)); return s; }); return 'Se ve junto a tu nombre en la partida, en el chat y en Conectados.'; }
  function marco(o) {
    const m = Mazos.activo, c = m && Object.keys(m.cartas).map(i => POR[i]).find(c => c && c.tipo === 'criatura') || CARTAS.find(c => c.tipo === 'criatura');
    premios(o, 'b', 'borde', 'Normal', Premios.textoB, j => { const s = el('span', 'carta-e'); Carta3D.plana(c, 4, { b: j }).then(x => s.append(x)).catch(() => {}); return s; }); return 'El rival también lo ve en tus cartas.';
  }
  function luce(x) { if (!Premios.lucir(x[0])) { Sonido.suena('error'); $('#e-nota').textContent = 'Ya llevas 3. Toca uno de los que llevas para quitarlo.'; return; } Sonido.suena('carta-soltar'); pinta(); $('#e-nota').textContent = `${x[1]}: ${x[2]}.`; }
  function logros(o) {
    o.className = 'logros-e'; const l = Logros.mios, mis = Premios.usa().l;
    if (!l.length) { const b = boton('principal', false, () => Menu.ir('logros')); b.removeAttribute('aria-pressed'); b.textContent = 'Ver los logros'; o.replaceChildren(b); return 'Todavía no tienes logros. Gana el primero y podrás lucirlo aquí.'; }
    o.replaceChildren(...l.map(x => { const b = boton('quien-e', mis.includes(x[0]), () => luce(x)); b.append(Logros.medalla(x), el('small', '', x[1])); return b; })); return 'Elige hasta 3. El rival los ve al empezar la partida.';
  }
  function pinta() { para(); const gr = grupoDe(pesta); if ($('#p-estilo').dataset.g !== gr || !$('#e-pestas').children.length) { $('#p-estilo').dataset.g = gr; $('#e-pestas').replaceChildren(...GRUPOS[gr][1].map(k => { const b = rotulo(el('button'), PESTAS[k][0], QUE[k][1]); b.prepend(icono(QUE[k][0])); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.e = k; b.onclick = () => { pesta = k; Sonido.suena('boton'); pinta(); }; return b; })); document.querySelectorAll('#e-grupos button').forEach(b => b.setAttribute('aria-selected', b.dataset.g === gr)); } ult[gr] = pesta; const o = $('#e-opciones'), y = o.scrollTop, antes = o.dataset.p; vitrina(); $('#e-tit').textContent = PESTAS[pesta][0]; $('#e-nota').textContent = PESTAS[pesta][1](o); $('#e-vista').replaceChildren(Comunidad.ficha(Identidad.nombre(), Comunidad.base())); o.dataset.p = pesta; o.scrollTop = antes === pesta ? y : 0; document.querySelectorAll('#e-pestas button').forEach(b => { const si = b.dataset.e === pesta, l = b.parentElement; b.setAttribute('aria-selected', si); if (si && antes !== pesta) { const r = b.getBoundingClientRect(), q = l.getBoundingClientRect(); l.scrollLeft += r.left + r.width / 2 - q.left - q.width / 2; l.scrollTop += r.top + r.height / 2 - q.top - q.height / 2; } }); }
  const punto = () => { $('#b-estilo em').textContent = Premios.nuevo ? '¡Premio!' : localStorage.getItem('relics.estilo-visto') === '5' ? '' : '¡Nuevo!'; };
  function abre() { localStorage.setItem('relics.estilo-visto', '5'); if (Premios.nuevo && !directo) { pesta = 'titulo'; Premios.visto(); Semana.insignia(); } directo = false; punto(); pinta(); clearInterval(ojo); ojo = setInterval(() => { if ($('#menu').dataset.p !== 'estilo' || !document.body.classList.contains('en-menu')) { clearInterval(ojo); para(); } }, 500); }
  function iniciar(o) { op = o; $('#e-grupos').replaceChildren(...Object.entries(GRUPOS).map(([k, [n, l]]) => { const b = rotulo(el('button'), n, GUIA[k]); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.g = k; b.onclick = () => { pesta = ult[k] || l[0]; Sonido.suena('boton'); pinta(); }; return b; })); $('#e-guarda').onclick = () => { Comunidad.publica(); Sonido.suena('carta-soltar'); Comunidad.perfil(); }; punto(); }
  return { BIOMAS, vale, mio, de, abre, repinta() { if ($('#menu').dataset.p === 'estilo') pinta(); }, abreEn(k) { if (PESTAS[k]) { pesta = k; directo = true; } Menu.ir('estilo'); }, iniciar, punto };
})();
