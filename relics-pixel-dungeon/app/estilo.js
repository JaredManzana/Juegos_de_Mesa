/* Personalización: el bioma de tu mitad del mapa, tu héroe, qué criaturas del refugio van en lugar de tus reliquias, los 6 emotes que llevas, tu título, el marco de tus cartas y los 3 logros que luces.
   Para añadir otra cosa: una pestaña más en PESTAS con su función. El bioma viaja al rival en «adorno» (red.js), como el título y las mascotas. */
const Estilo = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const BIOMAS = { sewers: 'Alcantarillas', prison: 'Prisión', caves: 'Cuevas', city: 'Ciudad enana', halls: 'Infierno' }, IDS = Object.keys(BIOMAS), CL = 'relics.bioma';
  const vale = z => typeof z === 'string' && IDS.includes(z) ? z : '', mio = () => vale(localStorage.getItem(CL));
  // quien no eligió (los bots, «al azar» y las versiones viejas) recibe uno según la semilla: así los dos jugadores y quien mira ven lo mismo
  const de = (z, semilla, silla) => { if (vale(z)) return z; const s = semilla >>> 0, a = s % 5; return IDS[silla ? (a + 1 + (s >>> 8) % 4) % 5 : a]; };

  const REL = [[246, 'Libro'], [244, 'Reloj'], [243, 'Talismán'], [60, 'Corona']], PESTAS = { mapa: ['Mapa', mapa], heroe: ['Héroe', heroe], mascotas: ['Mascotas', mascotas], emotes: ['Emotes', emotes], titulo: ['Título', titulo], marco: ['Marco', marco], logros: ['Logros', logros] };
  let op = {}, pesta = 'mapa', sitio = 0, hueco = 0, late = 0, ojo = 0;
  function dibuja(c, h, w, a, k, fila = 0) { const por = Math.floor(h.w / w); c.width = w; c.height = a; c.style.setProperty('--w', w); c.style.setProperty('--a', a); const x = k % por * w, y = (Math.floor(k / por) + fila) * a; let v = 0; busca: for (; v < a - 1; v++) for (let i = 0; i < w; i++) if (h.px[((y + a - 1 - v) * h.w + x + i) * 4 + 3] > 40) break busca; c.getContext('2d').drawImage(h.img, x, y, w, a, 0, v, w, a); }   // v: filas vacías bajo el dibujo; se baja para que pise la peana
  const bicho = b => { const c = el('canvas'), f = ANIMACIONES[b.id]; Tintes.hoja(b.id, b.v).then(h => dibuja(c, h, f.w, f.h, f.a.reposo.c[0])).catch(() => {}); return c; };
  const reliquia = i => { const c = el('canvas'); Motor.hoja('assets/sprites/objetos/items.png').then(h => dibuja(c, h, 16, 16, REL[i][0])).catch(() => {}); return c; };
  const figHeroe = id => { const c = el('canvas'), f = ANIMACIONES['@heroe']; Motor.hoja(`assets/heroes/${id}.png`).then(h => dibuja(c, h, f.w, f.h, f.a.reposo.c[0], 6)).catch(() => {}); return c; };
  const boton = (c, si, f) => { const b = el('button', c); b.type = 'button'; b.setAttribute('aria-pressed', !!si); b.onclick = f; return b; };

  // los emotes se mueven solos: se paran al repintar y al salir de esta pantalla
  const para = () => document.querySelectorAll('#p-estilo canvas').forEach(c => c.parar && c.parar());
  function emote(id, lado) { const s = el('span', 'emo'); Stickers.dibujo(id, lado).then(c => { if (s.isConnected) s.append(c); else c.parar(); }).catch(() => {}); return s; }
  // arriba, cómo se verá tu lado: tu bioma, tu héroe y tus cuatro acompañantes
  function vitrina() {
    const v = $('#e-vitrina'), z = mio(), t = Premios.usa().t, l = ElRefugio.enReliquias(); v.dataset.z = z || 'azar'; v.style.backgroundImage = z ? `url(assets/ui/sala-${z}.webp)` : '';
    if (pesta === 'emotes') return v.replaceChildren(...Stickers.elegidos().map((id, i) => { const b = boton('puesto con-emo', hueco === i, () => { hueco = i; pinta(); }); b.append(emote(id, innerHeight <= 480 ? 46 : innerWidth <= 600 ? 54 : 78), el('small', '', Stickers.L[id][9])); b.setAttribute('aria-label', `Emote ${i + 1}: ${Stickers.L[id][9]}. Cambiar`); return b; }));
    if (pesta === 'logros') { const mis = Premios.usa().l; return v.replaceChildren(...[0, 1, 2].map(i => { const x = Logros.info(mis[i]), b = boton('puesto con-logro' + (x ? '' : ' vacio'), false, () => x && luce(x)); b.removeAttribute('aria-pressed'); b.disabled = !x; b.append(x ? Logros.medalla(x) : el('i', 'medalla hueca'), el('small', '', x ? x[1] : 'Vacío')); b.setAttribute('aria-label', x ? `Quitar ${x[1]}` : 'Sitio vacío'); return b; })); }
    const lugar = i => { const b = boton('puesto', pesta === 'mascotas' && sitio === i, () => { sitio = i; pesta = 'mascotas'; pinta(); }), m = l[i]; b.append(m ? bicho(m) : reliquia(i), el('small', '', m ? m.n || 'Mascota' : REL[i][1])); b.setAttribute('aria-label', `Cambiar ${REL[i][1].toLowerCase()}`); return b; };
    const h = boton('puesto yo', false, () => { pesta = 'heroe'; pinta(); }); h.append(figHeroe(Identidad.heroe()), el('small', '', Identidad.nombre())); if (t) h.append(Premios.chapa(t)); v.replaceChildren(lugar(0), lugar(1), h, lugar(2), lugar(3));
  }
  function mapa(o) {
    o.className = 'mapas'; const z = mio(), pon = x => () => { localStorage.setItem(CL, x || 'azar'); Sonido.suena('carta-soltar'); pinta(); };
    o.replaceChildren(...IDS.map(k => { const b = boton('mapa', k === z, pon(k)), i = el('i'); i.style.backgroundImage = `url(assets/ui/sala-${k}.webp)`; b.append(i, el('span', '', BIOMAS[k])); return b; }), (() => { const b = boton('mapa azar', !z, pon('')), i = el('i'); IDS.forEach(k => { const t = el('u'); t.style.backgroundImage = `url(assets/ui/sala-${k}.webp)`; i.append(t); }); b.append(i, el('span', '', 'Al azar')); return b; })());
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
  const jefeDe_ = j => (typeof JEFES !== 'undefined' && JEFES[j] || {}).nombre || 'jefe', COMO = { gesto: j => `Pelea una vez contra ${jefeDe_(j)}`, titulo: j => j === 'platino' ? 'Consigue todos los logros' : `Queda entre los 3 que más daño le hagan a ${jefeDe_(j)}`, borde: j => j === 'platino' ? 'Consigue todos los logros' : `Pelea contra ${jefeDe_(j)} la semana en que caiga` };
  function emotes(o) {   // los de consuelo solo los ve quien ya los tiene: no se pueden ganar a propósito
    o.className = 'emotes-e'; const l = Stickers.elegidos(); hueco = Math.min(hueco, l.length - 1);
    o.replaceChildren(...Object.keys(Stickers.L).filter(id => Stickers.libre(id) || Stickers.PREMIO[id][0] !== 'consuelo').map(id => { const si = Stickers.libre(id), pr = Stickers.PREMIO[id], b = boton('quien-e', l[hueco] === id, () => { if (!si) { Sonido.suena('error'); $('#e-nota').textContent = COMO[pr[0]](pr[1]) + '.'; return; } Stickers.elige(hueco, id); Sonido.suena(Stickers.L[id][7], .7); pinta(); }); if (!si) b.classList.add('falta'); else if (l.includes(id) && l[hueco] !== id) b.classList.add('usada'); b.append(emote(id, innerWidth <= 600 ? 56 : innerHeight <= 760 ? 48 : 56), el('small', '', Stickers.L[id][9])); return b; }));
    return 'Llevas 6 a la partida. Toca uno de arriba y elige cuál va en su lugar.';
  }
  // título y marco: «ninguno» y uno por cada jefe
  function premios(o, k, que, ninguno, nombre, muestra) {
    const usa = Premios.usa()[k]; o.className = 'premios-e ' + que; o.replaceChildren(...['', ...Object.keys(Premios.TITULOS).filter(j => !Premios.esDado(j) || que === 'titulo' && Premios.tiene(que, j))].map(j => { const si = !j || Premios.tiene(que, j), b = boton('premio-e', usa === j, () => { if (!si) { Sonido.suena('error'); $('#e-nota').textContent = COMO[que](j) + '.'; return; } if (usa !== j) Premios.pon(k, j || usa); Sonido.suena('carta-soltar'); pinta(); }), t = el('span'); if (!si) b.classList.add('falta'); t.append(el('b', '', j ? nombre(j) : ninguno), el('small', '', si ? (usa === j ? 'Lo llevas puesto' : j ? 'Ganado' : '') : COMO[que](j))); b.append(muestra(j), t); return b; }));
  }
  function titulo(o) { premios(o, 't', 'titulo', 'Sin título', Premios.texto, j => { const s = el('span', 'placa-e'); s.append(el('b', '', Identidad.nombre())); if (j) s.append(Premios.chapa(j)); return s; }); return 'Se ve junto a tu nombre en la partida, en el chat y en Conectados.'; }
  function marco(o) {
    const m = Mazos.activo, c = m && Object.keys(m.cartas).map(i => POR[i]).find(c => c && c.tipo === 'criatura') || CARTAS.find(c => c.tipo === 'criatura');
    premios(o, 'b', 'borde', 'Normal', Premios.texto, j => { const s = el('span', 'carta-e'); Carta3D.plana(c, 4, j).then(x => s.append(x)).catch(() => {}); return s; }); return 'El rival también lo ve en tus cartas.';
  }
  function luce(x) { if (!Premios.lucir(x[0])) { Sonido.suena('error'); $('#e-nota').textContent = 'Ya llevas 3. Toca uno de los que llevas para quitarlo.'; return; } Sonido.suena('carta-soltar'); pinta(); $('#e-nota').textContent = `${x[1]}: ${x[2]}.`; }
  function logros(o) {
    o.className = 'logros-e'; const l = Logros.mios, mis = Premios.usa().l;
    if (!l.length) { const b = boton('principal', false, () => Menu.ir('logros')); b.removeAttribute('aria-pressed'); b.textContent = 'Ver los logros'; o.replaceChildren(b); return 'Todavía no tienes logros. Gana el primero y podrás lucirlo aquí.'; }
    o.replaceChildren(...l.map(x => { const b = boton('quien-e', mis.includes(x[0]), () => luce(x)); b.append(Logros.medalla(x), el('small', '', x[1])); return b; })); return 'Elige hasta 3. El rival los ve al empezar la partida.';
  }
  function pinta() { para(); const o = $('#e-opciones'), y = o.scrollTop, antes = o.dataset.p; vitrina(); $('#e-nota').textContent = PESTAS[pesta][1](o); o.dataset.p = pesta; o.scrollTop = antes === pesta ? y : 0; document.querySelectorAll('#e-pestas button').forEach(b => b.setAttribute('aria-selected', b.dataset.e === pesta)); }
  const punto = () => { $('#b-estilo em').textContent = Premios.nuevo ? '¡Premio!' : localStorage.getItem('relics.estilo-visto') === '3' ? '' : '¡Nuevo!'; };
  function abre() { localStorage.setItem('relics.estilo-visto', '3'); if (Premios.nuevo) { Premios.visto(); Semana.insignia(); } punto(); pinta(); clearInterval(ojo); ojo = setInterval(() => { if ($('#menu').dataset.p !== 'estilo' || !document.body.classList.contains('en-menu')) { clearInterval(ojo); para(); } }, 500); }
  function iniciar(o) { op = o; $('#e-pestas').replaceChildren(...Object.entries(PESTAS).map(([k, [n]]) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.e = k; b.onclick = () => { pesta = k; pinta(); }; return b; })); punto(); }
  return { BIOMAS, vale, mio, de, abre, iniciar, punto };
})();
