/* Personalización: el bioma de tu mitad del mapa, tu héroe y qué criaturas del refugio van en lugar de tus reliquias.
   Para añadir otra cosa: una pestaña más en PESTAS con su función. El bioma viaja al rival en «adorno» (red.js), como el título y las mascotas. */
const Estilo = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const BIOMAS = { sewers: 'Alcantarillas', prison: 'Prisión', caves: 'Cuevas', city: 'Ciudad enana', halls: 'Infierno' }, IDS = Object.keys(BIOMAS), CL = 'relics.bioma';
  const vale = z => typeof z === 'string' && IDS.includes(z) ? z : '', mio = () => vale(localStorage.getItem(CL));
  // quien no eligió (los bots, «al azar» y las versiones viejas) recibe uno según la semilla: así los dos jugadores y quien mira ven lo mismo
  const de = (z, semilla, silla) => { if (vale(z)) return z; const s = semilla >>> 0, a = s % 5; return IDS[silla ? (a + 1 + (s >>> 8) % 4) % 5 : a]; };

  const REL = [[246, 'Libro'], [244, 'Reloj'], [243, 'Talismán'], [60, 'Corona']], PESTAS = { mapa: ['Mapa', mapa], heroe: ['Héroe', heroe], mascotas: ['Mascotas', mascotas] };
  let op = {}, pesta = 'mapa', sitio = 0, vez = 0, late = 0;
  function dibuja(c, h, w, a, k, fila = 0) { const por = Math.floor(h.w / w); c.width = w; c.height = a; c.style.setProperty('--w', w); c.style.setProperty('--a', a); const x = k % por * w, y = (Math.floor(k / por) + fila) * a; let v = 0; busca: for (; v < a - 1; v++) for (let i = 0; i < w; i++) if (h.px[((y + a - 1 - v) * h.w + x + i) * 4 + 3] > 40) break busca; c.getContext('2d').drawImage(h.img, x, y, w, a, 0, v, w, a); }   // v: filas vacías bajo el dibujo; se baja para que pise la peana
  const bicho = b => { const c = el('canvas'), f = ANIMACIONES[b.id]; Tintes.hoja(b.id, b.v).then(h => dibuja(c, h, f.w, f.h, f.a.reposo.c[0])).catch(() => {}); return c; };
  const reliquia = i => { const c = el('canvas'); Motor.hoja('assets/sprites/objetos/items.png').then(h => dibuja(c, h, 16, 16, REL[i][0])).catch(() => {}); return c; };
  const figHeroe = id => { const c = el('canvas'), f = ANIMACIONES['@heroe']; Motor.hoja(`assets/heroes/${id}.png`).then(h => dibuja(c, h, f.w, f.h, f.a.reposo.c[0], 6)).catch(() => {}); return c; };
  const boton = (c, si, f) => { const b = el('button', c); b.type = 'button'; b.setAttribute('aria-pressed', !!si); b.onclick = f; return b; };

  // arriba, cómo se verá tu lado: tu bioma, tu héroe y tus cuatro acompañantes
  function vitrina() {
    const v = $('#e-vitrina'), z = mio(), l = ElRefugio.enReliquias(); v.dataset.z = z || 'azar'; v.style.backgroundImage = z ? `url(assets/ui/sala-${z}.webp)` : '';
    const lugar = i => { const b = boton('puesto', pesta === 'mascotas' && sitio === i, () => { sitio = i; pesta = 'mascotas'; pinta(); }), m = l[i]; b.append(m ? bicho(m) : reliquia(i), el('small', '', m ? m.n || 'Mascota' : REL[i][1])); b.setAttribute('aria-label', `Cambiar ${REL[i][1].toLowerCase()}`); return b; };
    const h = boton('puesto yo', false, () => { pesta = 'heroe'; pinta(); }); h.append(figHeroe(Identidad.heroe()), el('small', '', Identidad.nombre())); v.replaceChildren(lugar(0), lugar(1), h, lugar(2), lugar(3));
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
  function pinta() { const o = $('#e-opciones'), y = o.scrollTop, antes = o.dataset.p; vitrina(); $('#e-nota').textContent = PESTAS[pesta][1](o); o.dataset.p = pesta; o.scrollTop = antes === pesta ? y : 0; document.querySelectorAll('#e-pestas button').forEach(b => b.setAttribute('aria-selected', b.dataset.e === pesta)); }
  const punto = () => { $('#b-estilo em').textContent = localStorage.getItem('relics.estilo-visto') ? '' : '¡Nuevo!'; };
  function abre() { localStorage.setItem('relics.estilo-visto', '1'); punto(); pinta(); }
  function iniciar(o) { op = o; $('#e-pestas').replaceChildren(...Object.entries(PESTAS).map(([k, [n]]) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.e = k; b.onclick = () => { pesta = k; pinta(); }; return b; })); punto(); }
  return { BIOMAS, vale, mio, de, abre, iniciar };
})();
