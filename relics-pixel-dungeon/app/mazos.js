/* Mazos: varios por jugador, con nombre, guardados en este navegador. 40 cartas, hasta 4 copias. */
const Mazos = (() => {
  const TOTAL = 40, MAX = 4, CL = 'relics.mazos', $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let D, act = null, minis = new Map(), filtro = { tipo: '', costo: '', zona: '', rareza: '', texto: '' }, obs;
  const cuenta = m => Object.values(m.cartas).reduce((a, b) => a + b, 0), plano = m => Object.entries(m.cartas).flatMap(([id, n]) => Array(n).fill(id)), guarda = () => localStorage.setItem(CL, JSON.stringify(D));
  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), baraja = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // rellena con más baratas que caras, respetando lo que ya haya. Al menos 24 criaturas: sin ellas no se puede atacar
  function completa(cartas = {}, zonas) {
    const m = { ...cartas }, hay = () => Object.values(m).reduce((a, b) => a + b, 0), CUPO = [0, 6, 9, 8, 6, 4, 3, 2, 1, 1, 0], por = Array(11).fill(0), OTRAS = 16; let otras = 0; for (const id in m) { por[POR[id].costo] += m[id]; if (POR[id].tipo !== 'criatura') otras += m[id]; }
    const l = baraja(CARTAS.filter(c => !zonas || c.tipo === 'consumible' || c.tipo === 'trampa' || zonas.includes(c.zona)));
    for (const lim of [2, MAX]) for (const libre of [false, true]) for (const c of l) while (hay() < TOTAL && (m[c.id] || 0) < lim && (c.tipo === 'criatura' || otras < OTRAS) && (libre || por[c.costo] < CUPO[c.costo])) { m[c.id] = (m[c.id] || 0) + 1; por[c.costo]++; if (c.tipo !== 'criatura') otras++; }
    return m;
  }
  // Barajas de regalo, pensadas y medidas en el simulador (herramientas/simulador/barajas.cjs)
  const INICIALES = [
    ['Plaga de la prisión', {'criatura-rata-albina': 4, 'criatura-serpiente': 4, 'criatura-gnoll-explorador': 3, 'criatura-cangrejo-ermitano': 4, 'criatura-esqueleto': 4, 'criatura-dm100': 3, 'criatura-espectro': 3, 'criatura-guardia-de-prision': 2, 'criatura-gnoll-fiero': 3, 'criatura-nigromante-de-espectros': 1, 'criatura-pirana-fantasmal': 1, 'consumible-lanza-corta': 3, 'consumible-lanza': 2, 'consumible-bomba-de-fuego': 1, 'criatura-rata-marsupial': 2}],
    ['Bestias del abismo', {'criatura-rata-albina': 4, 'criatura-gnoll-explorador': 4, 'criatura-serpiente': 4, 'criatura-cangrejo-ermitano': 4, 'criatura-gnoll-lancero': 4, 'criatura-espectro': 4, 'criatura-gnoll-fiero': 3, 'criatura-cristal-viviente': 3, 'criatura-mimic-de-oro': 1, 'criatura-dm100': 1, 'criatura-destripador': 1, 'criatura-ojo-demoniaco': 1, 'consumible-lanza-corta': 2, 'consumible-lanza': 2, 'consumible-bomba-de-fuego': 2}],
    ['Muralla enana', {'criatura-rata-albina': 4, 'criatura-serpiente': 3, 'criatura-cangrejo-ermitano': 4, 'edificio-roca': 2, 'criatura-esqueleto': 4, 'criatura-enano': 4, 'criatura-enano-monje': 2, 'criatura-sirviente-del-rey': 2, 'criatura-enano-mago': 1, 'criatura-anciano-monje': 1, 'criatura-golem-de-tierra': 2, 'criatura-estatua-viva': 1, 'criatura-golem': 2, 'consumible-pocion-de-escudo': 2, 'consumible-lanza-corta': 2, 'edificio-pilar-electrico': 1, 'consumible-kunai': 1, 'edificio-senuelo': 1, 'trampa-trampa-de-agarre': 1}],
    ['Lluvia de bombas', {'criatura-rata-albina': 4, 'criatura-serpiente': 4, 'criatura-cangrejo-ermitano': 4, 'criatura-dm100': 4, 'criatura-gnoll-lancero': 3, 'criatura-espectro': 4, 'criatura-sirviente-del-rey': 2, 'criatura-anciano-monje': 1, 'consumible-bomba': 2, 'consumible-bomba-de-fuego': 3, 'consumible-bomba-electrica': 1, 'consumible-pocion-de-fuego': 3, 'consumible-piedra-electrica': 1, 'consumible-lanza-corta': 2, 'consumible-lanza': 1, 'trampa-derrumbe': 1}]
  ];
  function carga() {
    try { D = JSON.parse(localStorage.getItem(CL)); } catch { D = null; }
    const nuevo = !D || !Array.isArray(D.lista); if (nuevo) D = { lista: [] };
    // a quien ya tenía mazos se le añaden una sola vez, sin tocar los suyos
    if (D.regalo !== 2) { INICIALES.forEach(([nombre, cartas]) => D.lista.push({ id: nuevoId(), nombre, cartas: { ...cartas } })); D.regalo = 2; } if (nuevo) D.activo = D.lista[0].id;
    D.lista.forEach(m => { for (const id in m.cartas) if (!POR[id]) delete m.cartas[id]; }); guarda();
  }
  const activo = () => D.lista.find(m => m.id === D.activo && cuenta(m) === TOTAL) || D.lista.find(m => cuenta(m) === TOTAL);
  const paraJugar = () => { const m = activo(); return m ? plano(m) : plano({ cartas: completa() }); };
  function valido(l) { const n = {}; const ok = Array.isArray(l) && l.length === TOTAL && l.every(id => typeof id === 'string' && Object.hasOwn(POR, id) && POR[id] !== OVEJA && (n[id] = (n[id] || 0) + 1) <= MAX); return ok ? l : plano({ cartas: completa() }); }

  /* ----- estante: todos los mazos ----- */
  const mini = c => { let p = minis.get(c.id); if (!p) minis.set(c.id, p = Carta3D.plana(c, 4)); return p; };
  async function dibuja(caja, c) { const o = await mini(c), v = el('canvas'); v.width = o.width; v.height = o.height; v.getContext('2d').drawImage(o, 0, 0); caja.prepend(v); }
  function estante() {
    const l = $('#estante'); l.replaceChildren(); $('#p-mazos').classList.remove('editando');
    for (const m of D.lista) {
      const n = cuenta(m), d = el('article', 'caja-mazo' + (m.id === (activo() || {}).id ? ' en-uso' : '')), por = el('button', 'portada'), t = el('div', 'tapas'); por.setAttribute('aria-label', 'Editar ' + m.nombre);
      Object.keys(m.cartas).map(id => POR[id]).sort((a, b) => b.costo - a.costo).slice(0, 3).reverse().forEach(c => { const k = el('i', 'mini'); dibuja(k, c); t.append(k); }); por.append(t, el('b', '', m.nombre), el('span', n === TOTAL ? '' : 'falta', n === TOTAL ? 'Listo para jugar' : `${n} de ${TOTAL} cartas`)); por.onclick = () => editar(m.id);
      const f = el('div', 'acc-mazo'), uso = el('button', m.id === D.activo ? 'principal' : '', m.id === (activo() || {}).id ? 'En uso' : 'Usar'); uso.disabled = n !== TOTAL; uso.onclick = () => { D.activo = m.id; guarda(); estante(); };
      const dup = el('button', '', 'Copiar'); dup.onclick = () => { D.lista.push({ id: nuevoId(), nombre: (m.nombre + ' 2').slice(0, 24), cartas: { ...m.cartas } }); guarda(); estante(); };
      const bor = el('button', '', 'Borrar'); bor.onclick = async () => { if (await Pregunta.abre({ titulo: '¿Borrar este mazo?', texto: `<b></b> se borra para siempre, con sus ${n} cartas.`, nombre: m.nombre, si: 'Sí, borrarlo', no: 'No' })) { D.lista = D.lista.filter(x => x !== m); guarda(); estante(); } };
      f.append(uso, dup, bor); d.append(por, f); l.append(d);
    }
    const mas = el('button', 'caja-mazo nuevo'); mas.append(el('i', 'ic i-mas'), el('b', '', 'Nuevo mazo')); mas.onclick = () => { const m = { id: nuevoId(), nombre: 'Mazo ' + (D.lista.length + 1), cartas: {} }; D.lista.push(m); guarda(); editar(m.id); }; l.append(mas);
  }

  /* ----- editor ----- */
  function editar(id) { act = D.lista.find(m => m.id === id); $('#p-mazos').classList.add('editando'); $('#p-mazos').classList.remove('ve-mazo'); $('#m-nombre').value = act.nombre; if (!$('#rejilla').children.length) rejilla(); filtra(); pinta(); $('#rejilla').scrollTop = 0; }
  function pon(id, d) {
    const n = act.cartas[id] || 0; if (d > 0 && (n >= MAX || cuenta(act) >= TOTAL)) { Sonido.suena('error'); return dice(n >= MAX ? 'Máximo 4 copias de cada carta.' : 'El mazo ya tiene 40 cartas.'); }
    if (n + d <= 0) delete act.cartas[id]; else act.cartas[id] = n + d; Sonido.suena(d > 0 ? 'carta-tomar' : 'carta-soltar'); guarda(); pinta(id, d);
  }
  let calla = 0; function dice(t) { $('#m-aviso').textContent = t; clearTimeout(calla); calla = setTimeout(() => $('#m-aviso').textContent = '', 2600); }
  function rejilla() {
    const r = $('#rejilla'); obs = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { obs.unobserve(e.target); dibuja(e.target.querySelector('.mini'), POR[e.target.dataset.id]); } }), { root: r, rootMargin: '300px' });
    [...CARTAS].sort((a, b) => a.costo - b.costo || a.nombre.localeCompare(b.nombre)).forEach(c => {
      const d = el('div', 'carta'), b = el('button', 'mini'), n = el('b', 'cuantas'), q = el('button', 'quita', '−'); d.dataset.id = c.id; b.setAttribute('aria-label', 'Añadir ' + c.nombre); q.setAttribute('aria-label', 'Quitar ' + c.nombre);
      let largo = 0, miro = false; const mira = () => { miro = true; verCarta(c); }; b.onpointerdown = e => { miro = false; if (!e.button) largo = setTimeout(mira, 430); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(largo); b.oncontextmenu = e => { e.preventDefault(); clearTimeout(largo); if (!miro) mira(); };
      b.onclick = () => miro ? miro = false : pon(c.id, 1); q.onclick = () => pon(c.id, -1); d.append(b, el('span', 'nom', c.nombre), n, q); r.append(d); obs.observe(d);
    });
  }
  const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function filtra() {
    let n = 0; const t = llano(filtro.texto); $('#rejilla').querySelectorAll('.carta').forEach(d => { const c = POR[d.dataset.id], si = (!filtro.tipo || c.tipo === filtro.tipo) && (!filtro.costo || (filtro.costo === '7' ? c.costo >= 7 : c.costo === +filtro.costo)) && (!filtro.zona || (c.zona || 0) === +filtro.zona) && (!filtro.rareza || c.rareza === filtro.rareza) && llano(c.nombre + ' ' + c.texto).includes(t); d.hidden = !si; n += si; }); $('#nada').hidden = !!n;
  }
  function pinta(id, d) {
    const n = cuenta(act); $('#m-cuenta').textContent = $('#m-cuenta2').textContent = n + '/' + TOTAL; $('#p-mazos').classList.toggle('lleno', n === TOTAL);
    const marca = e => { const k = act.cartas[e.dataset.id] || 0; e.classList.toggle('puesta', !!k); e.querySelector('.cuantas').textContent = '×' + k; }, r = $('#rejilla'); if (id) { const e = r.querySelector(`[data-id="${id}"]`); marca(e); if (d > 0) e.querySelector('.cuantas').animate([{ transform: 'scale(1.7)' }, { transform: 'none' }], 180); } else r.querySelectorAll('.carta').forEach(marca);
    const cv = Array(8).fill(0); for (const k in act.cartas) cv[Math.min(7, POR[k].costo)] += act.cartas[k]; const mx = Math.max(4, ...cv); $('#curva').replaceChildren(...cv.slice(1).map((v, i) => { const s = el('span', '', ''); s.style.setProperty('--h', v / mx); s.append(el('i', '', v || ''), el('u'), el('small', '', i === 6 ? '7+' : i + 1)); return s; }));
    const l = $('#lista-mazo'), y = l.scrollTop; l.replaceChildren(...Object.keys(act.cartas).map(k => POR[k]).sort((a, b) => a.costo - b.costo || a.nombre.localeCompare(b.nombre)).map(c => {
      const f = el('div', 'renglon r-' + c.rareza), nom = el('button', 'n', c.nombre), me = el('button', 'pm', '−'), ma = el('button', 'pm', '+'); nom.onclick = () => verCarta(c); me.onclick = () => pon(c.id, -1); ma.onclick = () => pon(c.id, 1); me.setAttribute('aria-label', 'Quitar una ' + c.nombre); ma.setAttribute('aria-label', 'Añadir una ' + c.nombre); ma.disabled = act.cartas[c.id] >= MAX || n >= TOTAL; f.append(el('b', 'costo', c.costo), nom, me, el('span', '', act.cartas[c.id]), ma); return f; }));
    l.scrollTop = y; if (!n) l.append(el('p', 'vacio', 'Toca las cartas para añadirlas, o pulsa «Completar».'));
  }
  function iniciar() {
    carga(); $('#m-nombre').oninput = e => { act.nombre = e.target.value.trim() || 'Sin nombre'; guarda(); }; $('#m-nombre').onkeydown = e => e.key === 'Enter' && e.target.blur(); $('#m-listo').onclick = estante; $('#m-ver').onclick = () => $('#p-mazos').classList.toggle('ve-mazo');
    $('#m-completa').onclick = () => { act.cartas = completa(act.cartas); guarda(); pinta(); }; $('#m-vacia').onclick = async () => { if (cuenta(act) && await Pregunta.abre({ titulo: '¿Vaciar el mazo?', texto: `Se quitan las ${cuenta(act)} cartas de este mazo.`, si: 'Sí, vaciarlo', no: 'No' })) { act.cartas = {}; guarda(); pinta(); } };
    document.querySelectorAll('#tipos button').forEach(b => b.onclick = () => { filtro.tipo = b.dataset.t; document.querySelectorAll('#tipos button').forEach(x => x.setAttribute('aria-pressed', x === b)); filtra(); $('#rejilla').scrollTop = 0; });
    for (const [s, k] of [['#f-costo', 'costo'], ['#f-zona', 'zona'], ['#f-rareza', 'rareza'], ['#f-texto', 'texto']]) $(s).oninput = e => { filtro[k] = e.target.value; filtra(); };
  }
  return { iniciar, estante, paraJugar, valido, completa: () => plano({ cartas: completa() }), iniciales: () => INICIALES.map(([n, cartas]) => [n, plano({ cartas })]), get lista() { return D.lista.filter(m => cuenta(m) === TOTAL); }, get activo() { return activo(); }, usar(id) { D.activo = id; guarda(); } };
})();
