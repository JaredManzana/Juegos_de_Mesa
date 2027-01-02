/* Mazos: varios por jugador, con nombre, guardados en este navegador. 20 cartas, hasta 2 copias (hasta el 28-12-2026 eran 40 y 4: ver reduce). */
const Mazos = (() => {
  const TOTAL = 20, MAX = 2, CL = 'relics.mazos', $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let D, act = null, minis = new Map(), filtro, obs;
  const cuenta = m => Object.values(m.cartas).reduce((a, b) => a + b, 0), plano = m => Object.entries(m.cartas).flatMap(([id, n]) => Array(n).fill(id)), guarda = () => localStorage.setItem(CL, JSON.stringify(D));
  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), baraja = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  // rellena con más baratas que caras, respetando lo que ya haya. Al menos 12 criaturas: sin ellas no se puede atacar
  function completa(cartas = {}, zonas) {
    const m = { ...cartas }, hay = () => Object.values(m).reduce((a, b) => a + b, 0), CUPO = [0, 3, 5, 4, 3, 2, 1, 1, 1, 0, 0], por = Array(11).fill(0), OTRAS = 8; let otras = 0; for (const id in m) { por[POR[id].costo] += m[id]; if (POR[id].tipo !== 'criatura') otras += m[id]; }
    const l = baraja(CARTAS.filter(c => !zonas || c.tipo === 'arrojadizo' || c.tipo === 'consumible' || c.tipo === 'trampa' || zonas.includes(c.zona)));
    for (const libre of [false, true]) for (const c of l) while (hay() < TOTAL && (m[c.id] || 0) < MAX && (c.tipo === 'criatura' || otras < OTRAS) && (libre || por[c.costo] < CUPO[c.costo])) { m[c.id] = (m[c.id] || 0) + 1; por[c.costo]++; if (c.tipo !== 'criatura') otras++; }
    return m;
  }
  // Un mazo de antes (40 cartas, hasta 4 copias) pasa a 20 con la mitad de cada carta, cuidando que queden las mismas criaturas y costos en proporción.
  // Sale siempre igual para el mismo mazo: así dos aparatos con la misma cuenta llegan a lo mismo
  const pasado = m => cuenta(m) > TOTAL || Object.values(m.cartas).some(n => n > MAX);
  function reduce(cartas) {
    const r = {}, ids = Object.keys(cartas).sort(), hueco = {}, g = id => POR[id].costo + (POR[id].tipo === 'criatura' ? 'c' : 'o'), t = ids.reduce((a, k) => a + cartas[k], 0), f = Math.min(1, TOTAL / t); let n = 0;
    ids.forEach(k => { hueco[g(k)] = (hueco[g(k)] || 0) + cartas[k] * f; });
    while (n < TOTAL) { let m = null, nota = -1e9; for (const k of ids) { const h = r[k] || 0; if (h >= Math.min(MAX, cartas[k])) continue; const v = 2 * (cartas[k] * f - h) + hueco[g(k)]; if (v > nota + 1e-9) { nota = v; m = k; } } if (!m) break; r[m] = (r[m] || 0) + 1; hueco[g(m)]--; n++; }
    return r;
  }
  // códigos de las cuatro barajas de regalo de 40: a quien no las tocó se le cambian por las nuevas
  const REGALOS40 = ['RPD1-ibVMxDL3h6pM-pnRt1FifnQvShiK-TRdPmj0V9-TEH4sFCY2-01','RPD1-ibVQvShiK8VqL3h-Ypx6pM-TEHTRdpnRifnzGa-lOkK2yt1FfZq-5y','RPD1-ibVeZHMxDL3h-6pMFep-pnRJrwbfWJnEp7A-9pceuYX4dQzpzrmBzIp00pJ5-g1','RPD1-ibVt1FifnL3h6pM-TEHkg88Vq-kYLpnRBzI-N1DTRdZ2teuYTN6-yR'];
  // Barajas de regalo, pensadas y medidas en el simulador (herramientas/simulador/barajas.cjs)
  // Barajas de los bots Infernal e Imposible: se miden con herramientas/simulador/candidatos.cjs (ganan más del 80 % a las de regalo)
  const TEMIBLES = [
    ['Martillo enano', {'consumible-lanza-corta':2,'criatura-rata-albina':2,'consumible-kunai':2,'criatura-anciano-monje':2,'consumible-pocion-de-escudo':2,'criatura-enano':2,'criatura-golem-de-tierra':1,'consumible-shuriken':1,'criatura-golem':1,'criatura-enano-mago':1,'criatura-enano-monje':1,'criatura-cangrejo-ermitano':1,'criatura-esqueleto':1,'criatura-nigromante':1}],
    ['Pólvora y conchas', {'criatura-rata-albina':2,'criatura-cangrejo-ermitano':2,'criatura-serpiente':2,'criatura-dm100':2,'criatura-dm100-mejorado':1,'criatura-dm200':1,'criatura-gnoll-lancero':2,'criatura-sirviente-del-rey':2,'consumible-bomba':2,'consumible-bomba-de-metralla':1,'consumible-bomba-de-fuego':1,'consumible-pocion-de-fuego':1,'consumible-kunai':1}],
    ['Monjes con pólvora', {'criatura-rata-albina':2,'criatura-serpiente':2,'criatura-cangrejo-ermitano':2,'criatura-enano-monje':1,'criatura-anciano-monje':2,'criatura-sirviente-del-rey':2,'criatura-gnoll-fiero':2,'consumible-bomba':2,'consumible-bomba-de-metralla':1,'consumible-kunai':2,'consumible-shuriken':1,'criatura-esqueleto':1}]
  ];
  const INICIALES = [
    ['Plaga de la prisión', {'criatura-rata-albina':2,'criatura-serpiente':2,'criatura-esqueleto':2,'criatura-espectro':2,'criatura-gnoll-explorador':1,'criatura-cangrejo-ermitano':2,'criatura-gnoll-fiero':1,'criatura-dm100':2,'consumible-lanza-corta':2,'criatura-guardia-de-prision':1,'consumible-lanza':1,'criatura-rata-marsupial':1,'consumible-bomba-de-fuego':1}],
    ['Bestias del abismo', {'criatura-gnoll-explorador':2,'criatura-rata-albina':2,'criatura-gnoll-fiero':2,'criatura-gnoll-lancero':2,'criatura-serpiente':1,'criatura-cangrejo-ermitano':2,'criatura-cristal-viviente':2,'criatura-espectro':1,'consumible-bomba-de-fuego':1,'consumible-lanza':1,'consumible-lanza-corta':1,'criatura-mimic-de-oro':1,'criatura-cangrejo-de-gran-tenaza':1,'criatura-destripador':1}],
    ['Muralla enana', {'criatura-rata-albina':2,'criatura-cangrejo-ermitano':2,'criatura-enano':2,'criatura-esqueleto':2,'criatura-serpiente':2,'edificio-roca':2,'criatura-golem-de-tierra':1,'trampa-trampa-de-agarre':1,'consumible-lanza-corta':1,'consumible-pocion-de-escudo':2,'criatura-golem':1,'criatura-enano-mago':1,'consumible-kunai':1}],
    ['Lluvia de bombas', {'criatura-rata-albina':2,'criatura-dm100':2,'criatura-serpiente':2,'consumible-bomba-de-fuego':2,'criatura-cangrejo-ermitano':2,'criatura-espectro':2,'consumible-pocion-de-fuego':1,'criatura-gnoll-lancero':1,'consumible-lanza-corta':1,'consumible-bomba':2,'criatura-sirviente-del-rey':1,'criatura-anciano-monje':1,'consumible-lanza':1}]
  ];
  function carga() {
    try { D = JSON.parse(localStorage.getItem(CL)); } catch { D = null; }
    const nuevo = !D || !Array.isArray(D.lista); if (nuevo) D = { lista: [] };
    // a quien ya tenía mazos se le añaden una sola vez, sin tocar los suyos
    if (D.regalo !== 2) { INICIALES.forEach(([nombre, cartas]) => D.lista.push({ id: nuevoId(), nombre, cartas: { ...cartas } })); D.regalo = 2; } if (nuevo) D.activo = D.lista[0].id;
    D.lista.forEach(m => { for (const id in m.cartas) if (!POR[id]) delete m.cartas[id]; });
    let cambio = 0; for (const m of D.lista) if (pasado(m)) { const cod = codigo(m), i = REGALOS40.indexOf(cod); if (i >= 0) m.cartas = { ...INICIALES[i][1] }; else { m.antes = cod; m.cartas = reduce(m.cartas); } cambio++; }
    guarda(); Anuncio.apunta(cambio > 0, !nuevo);
  }
  const activo = () => D.lista.find(m => m.id === D.activo && cuenta(m) === TOTAL) || D.lista.find(m => cuenta(m) === TOTAL);
  const paraJugar = () => { const m = activo(); return m ? plano(m) : plano({ cartas: completa() }); };
  function valido(l) { const n = {}; const ok = Array.isArray(l) && l.length === TOTAL && l.every(id => typeof id === 'string' && Object.hasOwn(POR, id) && POR[id] !== OVEJA && POR[id] !== FANTASMA && POR[id] !== SOMBRA && POR[id] !== BUMERAN2 && (n[id] = (n[id] || 0) + 1) <= MAX); return ok ? l : plano({ cartas: completa() }); }

  /* ----- estante: todos los mazos ----- */
  const mini = c => { const b = Premios.miTraje(c.id), k = c.id + '|' + Carta3D.clave(b); let p = minis.get(k); if (!p) minis.set(k, p = Carta3D.plana(c, 4, b)); return p; };
  async function dibuja(caja, c) { const o = await mini(c), v = el('canvas'); v.width = o.width; v.height = o.height; v.getContext('2d').drawImage(o, 0, 0); caja.prepend(v); }
  // va dibujando las cartas en los ratos libres, de una en una, para que luego salgan al momento
  let calor = 0; function calienta(l, libre = () => true) { const vez = ++calor, q = l.filter(c => !minis.has(c.id + '|' + Premios.borde)), rato = window.requestIdleCallback || (f => setTimeout(f, 30)); const una = () => { if (vez !== calor || !q.length || !document.body.classList.contains('en-menu')) return; if (!libre()) return setTimeout(una, 200); mini(q.shift()).then(() => setTimeout(() => rato(una), 25)); }; rato(una); }
  function estante() {
    const l = $('#estante'); l.replaceChildren(); $('#p-mazos').classList.remove('editando');
    for (const m of D.lista) {
      const n = cuenta(m), d = el('article', 'caja-mazo' + (m.id === (activo() || {}).id ? ' en-uso' : '')), por = el('button', 'portada'), t = el('div', 'tapas'); por.setAttribute('aria-label', 'Editar ' + m.nombre);
      Object.keys(m.cartas).map(id => POR[id]).sort((a, b) => b.costo - a.costo).slice(0, 3).reverse().forEach(c => { const k = el('i', 'mini'); dibuja(k, c); t.append(k); }); por.append(t, el('b', '', m.nombre), el('span', n === TOTAL ? '' : 'falta', n === TOTAL ? 'Listo para jugar' : `${n} de ${TOTAL} cartas`)); if (m.id === (activo() || {}).id) d.append(el('em', 'cinta', 'En uso')); por.onclick = () => editar(m.id);
      const f = el('div', 'acc-mazo'), uso = el('button', m.id === D.activo ? 'principal' : '', m.id === (activo() || {}).id ? 'En uso' : 'Usar'); uso.disabled = n !== TOTAL; uso.onclick = () => { D.activo = m.id; guarda(); estante(); };
      const accion = (i, t) => { const b = el('button', 'solo-ic'); b.append(Filtros.icono(i)); b.title = t; b.setAttribute('aria-label', t + ': ' + m.nombre); return b; }, com = accion(16, 'Compartir'), dup = accion(18, 'Duplicar'); com.onclick = () => comparte(m); dup.onclick = () => { D.lista.push({ id: nuevoId(), nombre: (m.nombre + ' 2').slice(0, 24), cartas: { ...m.cartas } }); guarda(); estante(); };
      const bor = accion(30, 'Borrar'); bor.onclick = async () => { if (await Pregunta.abre({ titulo: '¿Borrar este mazo?', texto: `<b></b> se borra para siempre, con sus ${n} cartas.`, nombre: m.nombre, si: 'Sí, borrarlo', no: 'No' })) { D.lista = D.lista.filter(x => x !== m); guarda(); estante(); } };
      f.append(uso, com, dup, bor); d.append(por, f); l.append(d);
    }
    const mas = el('button', 'caja-mazo nuevo'); mas.append(el('i', 'cruz'), el('b', '', 'Nuevo mazo')); mas.onclick = () => { const m = { id: nuevoId(), nombre: 'Mazo ' + (D.lista.length + 1), cartas: {} }; D.lista.push(m); guarda(); editar(m.id); }; l.append(mas);
  }

  /* ----- código de mazo: RPD1-(las de 4 copias)-(3)-(2)-(1)-control. Cada carta son 3 letras sacadas de su nombre interno, así que el código sigue valiendo aunque haya cartas nuevas ----- */
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', letras = (t, n) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; let r = ''; for (let i = 0; i < n; i++) { r += ABC[h % 62]; h = Math.floor(h / 62); } return r; };
  function codigo(m) { const g = [4, 3, 2, 1].map(n => Object.keys(m.cartas).filter(k => m.cartas[k] === n).sort().map(k => letras(k, 3)).join('') || '0').join('-'); return 'RPD1-' + g + '-' + letras(g, 2); }
  const deCodigo = t => { const de = new Map(CARTAS.map(c => [letras(c.id, 3), c.id])), r = {}; String(t).split('-').slice(1, 5).forEach((q, i) => { if (q !== '0') for (let j = 0; j < q.length; j += 3) { const id = de.get(q.slice(j, j + 3)); if (id) r[id] = 4 - i; } }); return r; };
  // devuelve el mazo, o el motivo por el que no se puede leer. Los códigos de 40 cartas que ya circulan se pasan a 20
  function descifra(t) {
    const x = /RPD1-([A-Za-z0-9]*)-([A-Za-z0-9]*)-([A-Za-z0-9]*)-([A-Za-z0-9]*)-([A-Za-z0-9]{2})(?![A-Za-z0-9])/.exec(t.replace(/\u2010|\u2011|\u2013/g, '-')); if (!x) return /RPD1/.test(t) ? 'El código está incompleto. Pide que te lo copien otra vez.' : 'Ahí no hay ningún código de mazo. Empieza por RPD1.';
    const g = x.slice(1, 5); if (letras(g.join('-'), 2) !== x[5] || g.some(q => q !== '0' && q.length % 3)) return 'El código está incompleto o cambiado. Pide que te lo copien otra vez.';
    const de = new Map(CARTAS.map(c => [letras(c.id, 3), c.id])), cartas = {}; let faltan = 0; g.forEach((q, i) => { if (q !== '0') for (let j = 0; j < q.length; j += 3) { const id = de.get(q.slice(j, j + 3)); if (id && !cartas[id]) cartas[id] = 4 - i; else faltan += 4 - i; } });
    const n = cuenta({ cartas }); if (!n || n > 40) return 'Ese código no es de un mazo válido.'; const nom = /«([^»\n]{1,24})»/.exec(t); return { nombre: nom ? nom[1].trim() : 'Mazo de un amigo', cartas: pasado({ cartas }) ? reduce(cartas) : cartas, viejo: pasado({ cartas }), faltan };
  }
  /* ----- compartir y añadir: una sola ventana (#pasa) con dos caras ----- */
  const caja = () => $('#pasa'), abre = cara => { caja().dataset.cara = cara; caja().classList.add('ve'); }, cierra = () => { caja().classList.remove('ve'); clearTimeout(vuelve); };
  const asoma = (d, cartas) => d.replaceChildren(...Object.keys(cartas).map(id => POR[id]).sort((a, b) => b.costo - a.costo).slice(0, 3).reverse().map(c => { const k = el('i', 'mini'); dibuja(k, c); return k; }));
  let vuelve = 0;
  // al portapapeles; si el navegador no deja, por el camino antiguo, que necesita el texto marcado
  async function alPortapapeles(t, campo) { try { await navigator.clipboard.writeText(t); return true; } catch {} campo.focus({ preventScroll: true }); campo.select(); campo.setSelectionRange(0, t.length); try { return document.execCommand('copy'); } catch { return false; } }
  function comparte(m) {
    if (!cuenta(m)) return avisa('Este mazo está vacío.'); const p = caja(), solo = codigo(m), cod = `${solo} «${`Mazo de ${Identidad.nombre()}`.replace(/[«»\n]/g, '').slice(0, 24)}»`, n = cuenta(m), campo = p.querySelector('.el-cod'), b = p.querySelector('.copia'), nota = p.querySelector('.dar .nota'), di = (t, si) => { nota.textContent = t; nota.classList.toggle('bien', !!si); };
    p.querySelector('.dar h1').textContent = m.nombre; asoma(p.querySelector('.dar .tapas'), m.cartas); campo.value = cod; campo.onclick = () => campo.select(); di(n === TOTAL ? 'Este es el código de tu mazo.' : `Este es el código de tu mazo. Lleva ${n} de ${TOTAL} cartas.`);
    const pon_ = si => { b.classList.toggle('hecho', si); b.querySelector('span').textContent = si ? '¡Copiado!' : 'Copiar código'; }; pon_(false); clearTimeout(vuelve);
    b.onclick = async () => { const si = await alPortapapeles(cod, campo); clearTimeout(vuelve); if (!si) { Sonido.suena('error'); campo.select(); return di('No se pudo copiar solo. Mantén pulsado el código y elige Copiar.'); } pon_(true); Sonido.suena('logro'); di('Ya puedes pegarlo donde quieras. En el juego: Mazos, Pegar código.', true); Logros.da('comparte'); vuelve = setTimeout(() => pon_(false), 2600); };
    p.querySelector('.wa-m').onclick = () => { window.open('https://wa.me/?text=' + encodeURIComponent(cod), '_blank', 'noopener'); Logros.da('comparte'); };
    p.querySelector('.al-chat').onclick = async () => { if (!await Pregunta.abre({ titulo: '¿Enviarlo al chat?', texto: 'Todos los conectados podrán ver y guardar <b></b>.', nombre: m.nombre, si: 'Enviar', no: 'No' })) return; const e = Social.manda(solo); if (e) { Sonido.suena('error'); return di(e); } di('Enviado al chat global.', true); Sonido.suena('carta-soltar'); Logros.da('comparte'); };
    const o = p.querySelector('.otras'); o.hidden = !navigator.share; o.onclick = () => navigator.share({ text: cod }).then(() => Logros.da('comparte'), () => {}); abre('dar'); b.focus({ preventScroll: true });
  }
  // lee lo escrito y enseña el mazo antes de guardarlo
  let leido = null;
  function mira(t) {
    const p = caja(), r = t.trim() ? descifra(t) : null, e = p.querySelector('.traer .error'), v = p.querySelector('.vista-m'), ok = r && typeof r === 'object', campo = p.querySelector('.traer textarea'); leido = ok ? r : null; e.textContent = typeof r === 'string' ? r : ''; v.hidden = !ok; p.querySelector('.guarda-m').disabled = !ok; campo.classList.toggle('vale', !!ok); if (!ok) return;
    if (!r.viejo) campo.value = codigo(r); asoma(v.querySelector('.tapas'), r.cartas); const n = cuenta(r), ya = D.lista.find(m => codigo(m) === codigo(r)); v.querySelector('p').textContent = r.viejo ? `Era un mazo de los de antes. Así queda con ${n} cartas.` : r.faltan ? `${n} cartas. ${r.faltan} ya no existen y no se añaden.` : ya ? `${n} cartas. Ya lo tienes: «${ya.nombre}».` : n === TOTAL ? `${n} cartas. Listo para jugar.` : `${n} de ${TOTAL} cartas.`; v.querySelector('input').value = dueno ? `Mazo de ${dueno}`.slice(0, 24) : r.nombre;
  }
  // de: quién me lo pasó; se guarda como «Mazo de …»
  let dueno = '';
  async function abrePega(t, de) {
    dueno = String(de || '').trim(); const p = caja(), campo = p.querySelector('.traer textarea'); campo.value = ''; mira(''); abre('traer'); if (typeof t === 'string') { campo.value = t; return mira(t); }
    // si ya hay un código copiado, entra solo; si no hay o el navegador no deja leerlo, se pega a mano
    try { const c = await navigator.clipboard.readText(); if (!campo.value && typeof descifra(c) === 'object') { campo.value = c; mira(c); Sonido.suena('carta-tomar'); return; } } catch {} if (!campo.value && caja().classList.contains('ve')) campo.focus();
  }
  function guardaLeido(e) {
    e.preventDefault(); if (!leido) return; const m = { id: nuevoId(), nombre: caja().querySelector('.vista-m input').value.trim() || leido.nombre, cartas: leido.cartas }; D.lista.push(m); guarda(); cierra(); Sonido.suena('logro'); avisa(`«${m.nombre}» ya está en tus mazos.`);
    if ($('#p-mazos').classList.contains('editando')) return; estante(); const d = $('#estante').lastChild.previousSibling; d.scrollIntoView({ block: 'nearest' }); d.classList.add('recien-m');
  }
  function preparaPasa() {
    const p = caja(); p.onclick = e => { if (e.target === p) cierra(); }; p.querySelectorAll('.no').forEach(b => b.onclick = cierra); p.querySelector('.traer').onsubmit = guardaLeido; p.querySelector('.traer textarea').oninput = e => mira(e.target.value); p.querySelector('.traer textarea').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); guardaLeido(e); } };
    addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#confirma').classList.contains('ve')) cierra(); });
    // Ctrl+V en cualquier parte de Mis mazos
    addEventListener('paste', e => { if (!$('#p-mazos').offsetParent || caja().classList.contains('ve') || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const t = e.clipboardData.getData('text'); if (/RPD1-/.test(t)) { e.preventDefault(); abrePega(t); } });
  }

  /* ----- editor ----- */
  function editar(id) { act = D.lista.find(m => m.id === id); $('#p-mazos').classList.add('editando'); $('#p-mazos').classList.remove('ve-mazo'); $('#m-nombre').value = act.nombre; if (!$('#rejilla').children.length) rejilla(); filtra(); pinta(); $('#rejilla').scrollTop = 0; }
  function pon(id, d) {
    const n = act.cartas[id] || 0; if (d > 0 && (n >= MAX || cuenta(act) >= TOTAL)) { Sonido.suena('error'); return dice(n >= MAX ? `Máximo ${MAX} copias de cada carta.` : `El mazo ya tiene ${TOTAL} cartas.`); }
    if (n + d <= 0) delete act.cartas[id]; else act.cartas[id] = n + d; Sonido.suena(d > 0 ? 'carta-tomar' : 'carta-soltar'); guarda(); pinta(id, d);
  }
  const avisa = t => dice(t);
  let calla = 0; function dice(t) { $('#m-aviso').textContent = t; clearTimeout(calla); calla = setTimeout(() => $('#m-aviso').textContent = '', 3000); }
  function rejilla() {
    const r = $('#rejilla'); obs = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { obs.unobserve(e.target); dibuja(e.target.querySelector('.mini'), POR[e.target.dataset.id]); } }), { root: r, rootMargin: '300px' });
    [...CARTAS].sort(filtro.compara).forEach(c => {
      const d = el('div', 'carta'), b = el('button', 'mini'), n = el('span', 'copias'), q = el('button', 'quita', '−'); d.dataset.id = c.id; b.setAttribute('aria-label', 'Añadir ' + c.nombre); q.setAttribute('aria-label', 'Quitar ' + c.nombre);
      let largo = 0, miro = false; const mira = () => { miro = true; verCarta(c); }; b.onpointerdown = e => { miro = false; if (!e.button) largo = setTimeout(mira, 430); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(largo); b.oncontextmenu = e => { e.preventDefault(); clearTimeout(largo); if (!miro) mira(); };
      b.onclick = () => miro ? miro = false : pon(c.id, 1); q.onclick = () => pon(c.id, -1); d.append(b, el('span', 'nom', c.nombre), n, q); r.append(d); obs.observe(d);
    });
  }
  function ordena() { const r = $('#rejilla'); r.append(...[...r.children].sort((a, b) => filtro.compara(POR[a.dataset.id], POR[b.dataset.id]))); }
  function filtra() {
    let n = 0; $('#rejilla').querySelectorAll('.carta').forEach(d => { const si = filtro.pasa(POR[d.dataset.id]); d.hidden = !si; n += si; }); $('#nada').hidden = !!n;
  }
  function pinta(id, d) {
    const n = cuenta(act); $('#m-cuenta').textContent = $('#m-cuenta2').textContent = n + '/' + TOTAL; $('#p-mazos').classList.toggle('lleno', n === TOTAL); if (n === TOTAL && id && d > 0) Logros.da('mazo');
    const marca = e => { const k = act.cartas[e.dataset.id] || 0; e.classList.toggle('puesta', !!k); e.querySelector('.copias').style.setProperty('--n', k); e.querySelector('.copias').title = k + ' de ' + MAX; }, r = $('#rejilla'); if (id) { const e = r.querySelector(`[data-id="${id}"]`); marca(e); if (d > 0) vuela(e); else e.animate([{ translate: '-4px 0' }, { translate: '4px 0' }, { translate: '0 0' }], 140); } else r.querySelectorAll('.carta').forEach(marca);
    const cv = Array(8).fill(0); for (const k in act.cartas) cv[Math.min(7, POR[k].costo)] += act.cartas[k]; const mx = Math.max(4, ...cv); $('#curva').replaceChildren(...cv.slice(1).map((v, i) => { const s = el('span', '', ''); s.style.setProperty('--h', v / mx); s.append(el('i', '', v || ''), el('u'), el('small', '', i === 6 ? '7+' : i + 1)); return s; }));
    const l = $('#lista-mazo'), y = l.scrollTop; l.replaceChildren(...Object.keys(act.cartas).map(k => POR[k]).sort((a, b) => a.costo - b.costo || a.nombre.localeCompare(b.nombre)).map(c => {
      const f = el('div', 'renglon r-' + c.rareza), arte = el('i', 'arte-r'), nom = el('button', 'n', c.nombre), me = el('button', 'pm', '−'), ma = el('button', 'pm', '+'); nom.onclick = () => verCarta(c); me.onclick = () => pon(c.id, -1); ma.onclick = () => pon(c.id, 1); me.setAttribute('aria-label', 'Quitar una ' + c.nombre); ma.setAttribute('aria-label', 'Añadir una ' + c.nombre); ma.disabled = act.cartas[c.id] >= MAX || n >= TOTAL; f.dataset.id = c.id; dibuja(arte, c); f.append(arte, el('b', 'costo', c.costo), nom, me, el('span', '', act.cartas[c.id]), ma); return f; }));
    fuera(l); l.scrollTop = y; if (id && d > 0) { const f = l.querySelector(`[data-id="${id}"]`); if (f && f.offsetParent) { f.scrollIntoView({ block: 'nearest' }); f.animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], 420); } } if (!n) l.append(el('p', 'vacio', 'Toca las cartas para añadirlas, o pulsa «Completar».'));
  }
  // un mazo que era de 40: debajo, las cartas que no entraron, para cambiarlas a gusto
  function fuera(l) {
    if (!act.antes) return; const v = deCodigo(act.antes), ids = Object.keys(v).filter(k => !act.cartas[k]).map(k => POR[k]).sort((a, b) => a.costo - b.costo || a.nombre.localeCompare(b.nombre)); if (!ids.length) return;
    const h = el('div', 'fuera-t'), x = el('button', 'pm', '×'); x.setAttribute('aria-label', 'Quitar esta lista'); x.onclick = () => { delete act.antes; guarda(); pinta(); }; h.append(el('b', '', 'Se quedaron fuera de tu mazo de 40'), x); l.append(h);
    l.append(...ids.map(c => { const f = el('div', 'renglon fuera r-' + c.rareza), arte = el('i', 'arte-r'), nom = el('button', 'n', c.nombre), ma = el('button', 'pm', '+'); dibuja(arte, c); nom.onclick = () => verCarta(c); ma.onclick = () => pon(c.id, 1); ma.setAttribute('aria-label', 'Añadir una ' + c.nombre); ma.disabled = cuenta(act) >= TOTAL; f.append(arte, el('b', 'costo', c.costo), nom, ma); return f; }));
  }
  // la carta vuela hasta el mazo
  function vuela(e) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const o = e.querySelector('.mini canvas'), a = o && o.getBoundingClientRect(), m = $('#lado').offsetParent ? $('#m-cuenta') : $('#m-ver'), b = m.getBoundingClientRect(); if (!a) return; const v = el('canvas', 'volando'); v.width = o.width; v.height = o.height; v.getContext('2d').drawImage(o, 0, 0); v.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`; $('#p-mazos').append(v); const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2; v.animate([{ transform: 'none' }, { transform: `translate(${dx * .4}px,${dy * .4 - 46}px) scale(.7) rotate(5deg)`, offset: .45 }, { transform: `translate(${dx}px,${dy}px) scale(.16)`, opacity: .5 }], { duration: 380, easing: 'cubic-bezier(.35,0,.4,1)' }).onfinish = () => { v.remove(); m.animate([{ scale: 1.14 }, { scale: 1 }], 160); }; }
  function iniciar() {
    carga(); filtro = Filtros.crear($('#col .filtros'), o => { if (o) ordena(); filtra(); $('#rejilla').scrollTop = 0; }, 'mazo'); $('#b-pega').onclick = () => abrePega(); preparaPasa(); $('#pega .no').onclick = () => $('#pega').classList.remove('ve'); $('#m-comparte').onclick = () => comparte(act); $('#m-nombre').oninput = e => { act.nombre = e.target.value.trim() || 'Sin nombre'; guarda(); }; $('#m-nombre').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); }; $('#m-nombre').onblur = e => { if (act) e.target.value = act.nombre; };   // con llaves: si devolviera false, el navegador anularía cada tecla
    $('#m-listo').onclick = estante; $('#m-ver').onclick = () => $('#p-mazos').classList.toggle('ve-mazo');
    $('#m-completa').onclick = () => { act.cartas = completa(act.cartas); guarda(); pinta(); }; $('#m-vacia').onclick = async () => { if (cuenta(act) && await Pregunta.abre({ titulo: '¿Vaciar el mazo?', texto: `Se quitan las ${cuenta(act)} cartas de este mazo.`, si: 'Sí, vaciarlo', no: 'No' })) { act.cartas = {}; guarda(); pinta(); } };
  }
  return { iniciar, TOTAL, MAX, reduce, letras, recarga: carga, regalos: () => INICIALES.map(([nombre, cartas]) => ({ nombre, cartas })), estante, dibuja, calienta, codigo, descifra, anade: abrePega, paraJugar, valido, completa: () => plano({ cartas: completa() }), temibles: () => TEMIBLES.map(([n, cartas]) => [n, plano({ cartas })]), iniciales: () => INICIALES.map(([n, cartas]) => [n, plano({ cartas })]), get lista() { return D && D.lista.filter(m => cuenta(m) === TOTAL); }, get activo() { return activo(); }, usar(id) { D.activo = id; guarda(); } };
})();
