/* Filtros de cartas: los mismos en la Biblioteca y en el editor de mazos.
   Arriba, lo que más se usa (tipo, costo y rareza) con iconos; el resto, en una hoja que en celular sube desde abajo. */
const Filtros = (() => {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), icono = n => { const i = el('i', 'in'); i.style.setProperty('--i', n); return i; };
  const HACE = { cura: /\bcura\b|curados|\+2 de vida/i, dano: /(^|[^+])\b\d+ de daño|\d+ en cruz|\d cortes|veneno|sangrado|fuego|corrosión|cieno|arde|Golpea \d/i, invoca: /invoca|aparece|deja una cría|saca|sale una|copia de|se parte en dos|revive|una roca tuya/i, protege: /(^|\+\d de |\d de )armadura|esquiva|no se le puede apuntar|nadie apunta|da inmunidad|bloquea|parece un cofre/i, frena: /paraliza|congela|duerme|lisia|no se mueve|enraíza|ciega|ceguera|jala|empuja|huye|criatura retrocede|pierde su siguiente|frena|hechiza/i, roba: /roba|te da |eliges gratis|ganas \d de oro|da \d de oro|a tu mano|a la mano/i };
  const hace = (c, h) => HACE[h].test(c.texto || '') && !(h === 'dano' && c.tipo === 'criatura') && !(h === 'frena' && c.tipo === 'edificio') && c.id !== { frena: 'consumible-armadura-de-tierra', protege: 'consumible-pincho' }[h];
  const GRUPOS = [
    ['tipo', 'Tipo', [['criatura', 'Criaturas', 1], ['arrojadizo', 'Arrojadizos', 36], ['consumible', 'Consumibles', 2], ['edificio', 'Edificios', 3], ['trampa', 'Trampas', 4]]],
    ['costo', 'Costo', [0, 1, 2, 3, 4, 5, 6, 7].map(n => [String(n), n === 7 ? '7 o más de oro' : n + ' de oro'])],
    ['rareza', 'Rareza', [['comun', 'Común', 5], ['poco-comun', 'Poco común', 6], ['rara', 'Rara', 7], ['legendaria', 'Épica', 8]]],
    ['hace', 'Qué hace', [['cura', 'Cura', 9], ['dano', 'Hace daño', 10], ['invoca', 'Invoca', 11], ['protege', 'Protege', 12], ['frena', 'Frena', 13], ['roba', 'Da cartas u oro', 14]]],
    ['zona', 'Zona', [['1', 'Alcantarillas', 'sewers'], ['2', 'Prisión', 'prison'], ['3', 'Cuevas', 'caves'], ['4', 'Ciudad enana', 'city'], ['5', 'Infierno', 'halls']]]
  ];
  // ordenar: por qué dato y en qué sentido. A igualdad, por costo y nombre; lo que no tiene ese dato va siempre al final
  const TIPO = ['criatura', 'arrojadizo', 'consumible', 'edificio', 'trampa'], CALIDAD = ['comun', 'poco-comun', 'rara', 'legendaria'], num = v => v == null ? null : +v;
  const ORDEN = { tipo: ['Por tipo', c => TIPO.indexOf(c.tipo)], costo: ['Por oro', c => c.costo], rareza: ['Por calidad', c => CALIDAD.indexOf(c.rareza)], nombre: ['Por nombre'], vida: ['Por vida', c => c.tipo === 'criatura' || c.tipo === 'edificio' ? num(c.vida) : null], dano: ['Por daño', c => c.tipo === 'criatura' || c.dano > 0 ? num(c.dano) : null] };
  const hoja = document.querySelector('#hoja-f'); let actual = null;
  hoja.onclick = e => (e.target === hoja || e.target.closest('.cierra')) && hoja.classList.remove('ve'); addEventListener('keydown', e => e.key === 'Escape' && hoja.classList.remove('ve'));
  function crear(caja, cambia, sitio, campo = 'costo') {
    const S = { tipo: new Set(), costo: new Set(), rareza: new Set(), hace: new Set(), zona: new Set() }; let texto = '';
    const opcion = ([g], [v, n, i]) => { const b = el('button', 'opf f-' + g); b.type = 'button'; b.dataset.g = g; b.dataset.v = v; b.title = n; b.setAttribute('aria-label', n); if (g === 'costo') { b.classList.add('moneda'); b.append(el('b', '', v === '7' ? '7+' : v)); } else if (g === 'zona') { const q = el('i', 'losa'); q.style.backgroundImage = `url(assets/ui/fondo-${i}.png)`; b.append(q); } else b.append(icono(i)); if (g !== 'costo') b.append(el('span', '', n)); b.onclick = () => { S[g].has(v) ? S[g].delete(v) : S[g].add(v); aplica(); }; return b; };
    const barra = el('div', 'rapidos'), mas = el('button', 'b-filtros'), n = el('b', 'cuenta-f'), busca = el('input'), etiq = el('div', 'etiquetas');
    GRUPOS.slice(0, 3).forEach(g => { const d = el('div', 'grupo g-' + g[0]); d.setAttribute('role', 'group'); d.setAttribute('aria-label', g[1]); d.append(...g[2].map(o => opcion(g, o))); barra.append(d); });
    mas.type = 'button'; mas.append(icono(15), el('span', '', 'Filtros'), n); mas.onclick = () => { actual = { pinta: abre }; abre(); hoja.classList.add('ve'); }; busca.type = 'search'; busca.placeholder = 'Buscar'; busca.setAttribute('aria-label', 'Buscar carta'); busca.oninput = () => { texto = llano(busca.value.trim()); aplica(); }; busca.onkeydown = e => { if (e.key === 'Enter') busca.blur(); };   // con llaves: si devolviera false, el navegador anularía cada tecla
   
    const CL = 'relics.orden-' + sitio, ord = el('div', 'ordena'), elige = el('select'), flecha = el('button', 'sentido'); let sube = true; try { const g = JSON.parse(localStorage.getItem(CL)); if (g && ORDEN[g[0]]) [campo, sube] = [g[0], g[1] !== false]; } catch { /* se queda el de siempre */ }
    elige.setAttribute('aria-label', 'Ordenar las cartas'); elige.append(...Object.entries(ORDEN).map(([k, [t]]) => { const o = el('option', '', t); o.value = k; return o; })); elige.value = campo; flecha.type = 'button';
    const sentido = () => { flecha.classList.toggle('baja', !sube); const t = campo === 'nombre' ? (sube ? 'De la A a la Z' : 'De la Z a la A') : campo === 'tipo' ? (sube ? 'Criaturas primero' : 'Trampas primero') : sube ? 'De menor a mayor' : 'De mayor a menor'; flecha.title = t; flecha.setAttribute('aria-label', t + '. Tocar para invertir'); }, reordena = () => { localStorage.setItem(CL, JSON.stringify([campo, sube])); sentido(); cambia(true); };
    elige.onchange = () => { campo = elige.value; sube = true; reordena(); }; flecha.onclick = () => { sube = !sube; reordena(); }; sentido(); ord.append(elige, flecha);
    const nom = (a, b) => a.nombre.localeCompare(b.nombre), compara = (a, b) => { const s = sube ? 1 : -1; if (campo === 'nombre') return s * nom(a, b); const f = ORDEN[campo][1], x = f(a), y = f(b); return x === y ? a.costo - b.costo || nom(a, b) : x == null ? 1 : y == null ? -1 : s * (x - y); };
    caja.replaceChildren(barra, busca, mas, ord, etiq);
    function abre() { const p = hoja.querySelector('.panel'), fin = el('button', 'principal cierra'), lim = el('button', '', 'Quitar todos'), h = el('h1', '', 'Filtros'), pie = el('div', 'dos-op'), y = p.scrollTop; lim.onclick = limpia; lim.disabled = !cuantos(); fin.textContent = `Ver ${CARTAS.filter(pasa).length} cartas`; pie.append(lim, fin); p.replaceChildren(h, ...GRUPOS.map(g => { const d = el('div', 'grupo g-' + g[0]); d.append(el('h3', '', g[1]), ...g[2].map(o => opcion(g, o))); return d; }), pie); p.scrollTop = y; marca(p); }
    const cuantos = () => Object.values(S).reduce((a, s) => a + s.size, 0), marca = c => c.querySelectorAll('.opf').forEach(b => b.setAttribute('aria-pressed', S[b.dataset.g].has(b.dataset.v)));
    const limpia = () => { Object.values(S).forEach(s => s.clear()); texto = busca.value = ''; aplica(); };
    const pasa = c => (!S.tipo.size || S.tipo.has(c.tipo)) && (!S.costo.size || S.costo.has(String(Math.min(7, c.costo)))) && (!S.rareza.size || S.rareza.has(c.rareza)) && (!S.zona.size || S.zona.has(String(c.zona || 0))) && (!S.hace.size || [...S.hace].some(h => hace(c, h))) && (!texto || llano(c.nombre + ' ' + c.texto).includes(texto));
    function aplica() {
      marca(caja); const t = cuantos(); n.textContent = t || ''; n.hidden = !t;
      etiq.replaceChildren(...GRUPOS.flatMap(g => g[2].filter(o => S[g[0]].has(o[0])).map(o => { const b = el('button', 'etiqueta', o[1]); b.append(icono(30)); b.setAttribute('aria-label', 'Quitar el filtro ' + o[1]); b.onclick = () => { S[g[0]].delete(o[0]); aplica(); }; return b; }))); if (t > 1) { const b = el('button', 'etiqueta todas', 'Quitar todos'); b.onclick = limpia; etiq.append(b); }
      if (hoja.classList.contains('ve') && actual) actual.pinta(); cambia();
    }
    marca(caja); n.hidden = true; return { pasa, limpia, compara, get campo() { return campo; }, get sube() { return sube; }, valor: c => ORDEN[campo][1](c), get hay() { return cuantos() + (texto ? 1 : 0); } };
  }
  return { crear, icono, GRUPOS };
})();
