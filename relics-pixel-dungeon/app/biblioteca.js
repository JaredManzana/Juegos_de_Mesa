/* Biblioteca: un libro que se abre y se hojea, con todas las cartas. Se arrastra, se usan las flechas o los separadores.
   En celular vertical se ve una página a la vez. Al tocar una carta se ve en grande y se puede comparar con otra. */
// velocidad del dedo al soltar, en px por ms: solo cuenta lo último (90 ms), no todo el gesto. También la usa Ranked
const Tiron = {
  pon(l, e) { l.push({ x: e.clientX, t: e.timeStamp }); while (l.length > 1 && l[1].t <= e.timeStamp - 90) l.shift(); },
  mide(l) { const a = l[0], z = l[l.length - 1], t = l[1] && l[1].t - a.t > 80 ? Math.max(a.t, z.t - 90) : a.t; return (z.x - a.x) / Math.max(8, z.t - t); },   // si el dedo estaba quieto, a.t queda muy atrás y no vale
};
const Biblioteca = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const CALIDADES = [['comun', 'Comunes', 5], ['poco-comun', 'Poco comunes', 6], ['rara', 'Raras', 7], ['legendaria', 'Épicas', 8]], TIPOS = [['criatura', 'Criaturas', 1], ['arrojadizo', 'Arrojadizos', 36], ['consumible', 'Consumibles', 2], ['edificio', 'Edificios', 3], ['trampa', 'Trampas', 4]], NOM = { criatura: 'Criatura', arrojadizo: 'Arrojadizo', consumible: 'Consumible', edificio: 'Edificio', trampa: 'Trampa', comun: 'común', 'poco-comun': 'poco común', rara: 'rara', legendaria: 'épica' };
  let filtro, pags = [], n = 0, doble = true, col = 3, fil = 2, hoja = null, orden = [], primera = null, medido = '', hechas = new Map(), rato = 0;   // hechas: las páginas ya montadas, para no volver a hacerlas al pasar la hoja
  const paso = () => doble ? 2 : 1, tope = () => Math.max(0, doble ? (pags.length - 1) >> 1 << 1 : pags.length - 1);
  // cuántas cartas caben por página según el sitio que hay
  function medir() {
    const m = $('#mesa-l'), w = m.clientWidth, h = m.clientHeight; if (!w) return; doble = w > 640 || (w > 480 && w > h * 1.5); const lib = $('#libro'), al = lib.clientHeight, an = Math.min(w - (doble ? (h < 330 ? 206 : 120) : 34), doble ? h * (h < 330 ? 2.75 : 2.05) : h * .8), pw = an / paso(), util = pw - 40, alto = al - (doble && h < 330 ? 48 : 70);
    let mejor = [0, 1, 1]; for (let c = 1; c <= 5; c++) for (let f = 1; f <= 4; f++) { const l = Math.min((util - (c - 1) * 10) / c, (alto / f - 37) * .6), v = Math.min(l, 112) * Math.sqrt(c * f) * (l < 70 ? .8 : 1); if (v > mejor[0]) mejor = [v, c, f, l]; }
    [, col, fil] = mejor; lib.style.width = Math.round(an) + 'px'; lib.style.setProperty('--col', col); lib.style.setProperty('--carta', Math.floor(Math.min(150, mejor[3])) + 'px'); medido = w + 'x' + h;
  }
  // el título de una página cuando el libro va todo seguido
  function rango(l) {
    const k = filtro.campo, f = filtro.valor, a = l[0], b = l[l.length - 1]; if (k === 'nombre') { const x = a.nombre[0], y = b.nombre[0]; return x === y ? x : x + ' – ' + y; }
    const v = l.map(f).filter(x => x != null), q = { costo: x => x + ' de oro', vida: x => x + ' de vida', dano: x => x + ' de daño' }[k]; if (!v.length) return k === 'vida' ? 'Sin vida' : 'Sin daño'; const x = v[0], y = v[v.length - 1]; return x === y ? q(x) : `De ${x} a ${q(y)}`;
  }
  function reparte(otro) {
    const por = col * fil, ya = !otro && pags[n] && pags[n].l[0]; pags = []; orden = []; hechas.clear(); const k = filtro.campo, G = k === 'tipo' ? TIPOS : k === 'rareza' ? CALIDADES : null;
    if (!G) { orden = CARTAS.filter(filtro.pasa).sort(filtro.compara); for (let i = 0; i < orden.length; i += por) { const l = orden.slice(i, i + por); pags.push({ t: '', nom: rango(l), l, de: 1, i: 1 }); } }
    else for (const [t, nom, ic] of filtro.sube ? G : [...G].reverse()) { const l = CARTAS.filter(c => c[k] === t && filtro.pasa(c)).sort(filtro.compara); orden.push(...l); for (let i = 0; i < l.length; i += por) pags.push({ t, nom, ic, l: l.slice(i, i + por), de: Math.ceil(l.length / por), i: i / por + 1 }); }
    const j = ya ? pags.findIndex(p => p.l.includes(ya)) : 0; n = Math.min(tope(), Math.max(0, doble ? j >> 1 << 1 : j));
  }
  function pagina(i, lado) { let d = hechas.get(i); if (!d) { d = monta1(i); if (pags[i]) hechas.set(i, d); } d.className = 'pagina ' + lado; if (!pags.length && lado !== 'der' && !d.firstChild) d.append(el('p', 'nadie', 'Ninguna carta con esos filtros.')); return d; }
  function monta1(i) {
    const p = pags[i], d = el('div', 'pagina'); if (!p) return d;
    const h = el('h3'); h.append(...(p.ic != null ? [Filtros.icono(p.ic)] : []), el('span', '', p.nom), el('small', '', p.de > 1 ? p.i + ' de ' + p.de : '')); const r = el('div', 'cartas-p' + (p.l.length < col * fil ? ' pocas' : ''));
    r.append(...p.l.map(c => { const b = el('button', 'cp'), m = el('i', 'mini'); m.dataset.id = c.id; b.setAttribute('aria-label', c.nombre); b._c = c; Mazos.dibuja(m, c); b.append(m, el('span', '', c.nombre)); b.onclick = () => { if (movido) return; primera && primera !== c ? compara(primera, c) : ficha(c); }; return b; })); d.append(h, r, el('small', 'num', i + 1)); return d;
  }
  function pinta() {
    const l = $('#libro'); hoja = null; cola = null; l.className = doble ? 'doble' : 'una'; l.replaceChildren(el('i', 'tapa'), ...(doble ? [pagina(n, 'izq'), pagina(n + 1, 'der')] : [pagina(n, 'sola')]), marcas()); l.querySelectorAll('.cp').forEach(b => b.classList.toggle('elegida', b._c === primera)); mandos(); prepara();
  }
  // en un rato libre deja montadas las páginas de al lado y olvida las lejanas
  function prepara() { clearTimeout(rato); rato = setTimeout(() => { if (hoja || dedo) return prepara(); for (const i of hechas.keys()) if (Math.abs(i - n) > 6) hechas.delete(i); const l = []; for (let i = n - paso(); i < n + 2 * paso(); i++) if (pags[i] && !hechas.has(i)) l.push(i); const una = () => { const i = l.shift(); if (i == null || hoja || !pags[i]) return; if (!hechas.has(i)) hechas.set(i, monta1(i)); setTimeout(una, 30); }; una(); }, 90); }
  function marcas() { const d = el('div', 'marcas'); for (const [t, nom, ic] of filtro.campo === 'rareza' ? CALIDADES : TIPOS) { const i = pags.findIndex(p => p.t === t); if (i < 0) continue; const b = el('button', 'marca m-' + t); b.append(Filtros.icono(ic)); b.setAttribute('aria-label', 'Ir a ' + nom); b.title = nom; const v = [pags[n], doble && pags[n + 1]].some(p => p && p.t === t); b.setAttribute('aria-pressed', v); b.onclick = () => va(doble ? i >> 1 << 1 : i); d.append(b); } return d; }
  function mandos() { $('.hojea.ant').disabled = n <= 0; $('.hojea.sig').disabled = n >= tope(); $('#pie-l').textContent = primera ? `Elige otra carta para compararla con ${primera.nombre}.` : pags.length ? `${orden.length} cartas. Toca una para verla en grande.` : ''; $('#p-biblio').classList.toggle('comparando', !!primera); }
  // pasa la hoja: la de encima gira por el lomo. «a» puede ir de 0 a 1 siguiendo al dedo
  function levanta(m) {
    const d = m > n ? 1 : -1, l = $('#libro'), h = el('div', 'hoja-l ' + (d > 0 ? 'sig' : 'ant')), [iz, de] = l.querySelectorAll('.pagina');
    // primero se cambia la de abajo y luego la que se levanta pasa a la hoja: son las mismas páginas, no copias
    if (doble) { (d > 0 ? de : iz).replaceWith(pagina(d > 0 ? m + 1 : m, d > 0 ? 'der' : 'izq')); h.append(pagina(d > 0 ? n + 1 : n, d > 0 ? 'der' : 'izq'), pagina(d > 0 ? m : m + 1, d > 0 ? 'izq rev' : 'der rev')); }
    else { if (d > 0) iz.replaceWith(pagina(m, 'sola')); h.append(pagina(d > 0 ? n : m, 'sola'), el('div', 'pagina sola rev')); }
    const som = [el('i', 'sombra'), el('i', 'sombra rev')]; h.append(...som); l.append(h); hoja = { h, d, m, n0: n, a: 0, som }; gira(0); return hoja;
  }
  const angulo = a => doble ? (hoja.d > 0 ? -180 : 180) * a : hoja.d > 0 ? -180 * a : -180 * (1 - a), gira = a => { hoja.a = a; hoja.h.style.transform = `rotateY(${angulo(a)}deg)`; hoja.som.forEach(s => s.style.opacity = fuerza(a)); };
  const fuerza = a => (Math.sin(a * Math.PI) * .35).toFixed(2);
  // la hoja sigue sola desde donde está hasta pasar (si) o volver. Guarda de dónde sale para poder atraparla a medio giro
  function suelta(si) {
    const q = hoja, de = q.a, a = si ? 1 : 0, op = { duration: quieto ? 1 : Math.max(140, 430 * Math.abs(a - de)), easing: 'cubic-bezier(.3,.1,.25,1)', fill: 'forwards' }; if (si && !q.si) Sonido.suena('pagina');
    Object.assign(q, { ya: true, si, an: q.h.animate([{ transform: `rotateY(${angulo(de)}deg)` }, { transform: `rotateY(${angulo(a)}deg)` }], op), luz: q.som.map(s => s.animate(Array.from({ length: 9 }, (_, i) => ({ opacity: fuerza(de + (a - de) * i / 8) })), op)) }); n = si ? q.m : q.n0; mandos();
    q.an.onfinish = () => { if (hoja !== q) return; const c = cola; pinta(); if (c != null) va(c); };
  }
  // para la hoja en el ángulo que lleva y la deja en la mano
  function atrapa() { const q = hoja; if (q.ya) { const m = new DOMMatrix(getComputedStyle(q.h).transform), k = Math.abs(Math.atan2(m.m13, m.m11)) / Math.PI; q.an.onfinish = null; gira(doble || q.d > 0 ? k : 1 - k); [q.an, ...q.luz].forEach(x => x.cancel()); q.ya = false; cola = null; } return q; }
  // flechas y separadores: si la hoja va girando, volver atrás la regresa desde donde está; seguir adelante la apura y luego pasa la otra
  function va(m) {
    m = Math.max(0, Math.min(tope(), m)); if (hoja && hoja.ya) { const q = hoja, otra = q.si ? q.n0 : q.m; if (m === n) { cola = null; return; } if (m === otra) { atrapa(); suelta(!q.si); return; } cola = m; [q.an, ...q.luz].forEach(x => x.updatePlaybackRate(4)); return; }
    if (hoja) pinta(); if (m === n) return; levanta(m); suelta(true);
  }
  const salta = d => va((cola == null ? n : cola) + d * paso());
  let dedo = null, movido = false, cola = null;   // cola: la página que pidieron mientras la hoja aún gira
  function arrastre() {
    const l = $('#mesa-l'), ancho = () => $('#libro').clientWidth * (doble ? .85 : .9);
    l.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('.hojea,.marcas') || (dedo && !e.isPrimary)) return; movido = false; dedo = { x: e.clientX, y: e.clientY, id: e.pointerId, l: [] }; Tiron.pon(dedo.l, e);
      if (hoja) { dedo.h = atrapa(); dedo.a = hoja.a; }
    });
    addEventListener('pointermove', e => {
      if (!dedo || e.pointerId !== dedo.id) return; const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y; Tiron.pon(dedo.l, e); if (Math.abs(dx) >= 9) movido = true;
      if (!dedo.h) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy)) return; const m = n + (dx < 0 ? 1 : -1) * paso(); if (hoja || m < 0 || m > tope()) { dedo = null; return; } dedo.h = levanta(m); dedo.a = 0; }
      if (dedo.h !== hoja || hoja.ya) { dedo = null; return; }   // otra cosa cambió la página mientras tanto
      gira(Math.max(0, Math.min(1, dedo.a - dx * hoja.d / ancho())));
    });
    const fin = e => {
      if (!dedo || e.pointerId !== dedo.id) return; const q = dedo.h;
      if (q && q === hoja && !q.ya) { if (e.type === 'pointerup') Tiron.pon(dedo.l, e); const v = -Tiron.mide(dedo.l) * q.d; suelta(e.type !== 'pointerup' || !movido ? !!q.si : v > .45 ? q.a > .05 : v < -.45 ? false : q.a > .38); }
      dedo = null; setTimeout(() => movido = false, 30);
    }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  }
  // el libro se abre entero solo la primera vez de la sesión; después entra con la página, como las demás
  function abre() { if (!filtro) return; const m = $('#mesa-l'); if (medido !== m.clientWidth + 'x' + m.clientHeight) { medir(); reparte(); } pinta(); const l = $('#libro'); if (!quieto && !sessionStorage.getItem('relics.libro')) { sessionStorage.setItem('relics.libro', '1'); l.classList.add('abre'); setTimeout(() => l.classList.remove('abre'), 750); } Sonido.suena('pagina'); setTimeout(() => Mazos.calienta(orden, () => !hoja && !dedo), 800); }

  /* ----- carta en grande y comparación ----- */
  const vivo = c => c.tipo === 'criatura' || c.tipo === 'edificio', datos = c => [['i-oro', 'Costo', c.costo, -1], ...(vivo(c) ? [['i-vida', 'Vida', c.vida, 1], ['i-arm', 'Armadura', c.armadura || 0, 1]] : []), ...(c.tipo === 'criatura' || c.dano > 0 ? [['i-dano', 'Daño', c.dano, 1], ['i-vel', 'Velocidad', c.velocidad || 0, 1], ['i-alc', 'Alcance', c.alcance || 0, 1]] : [])];
  let late = 0; function cierra() { clearInterval(late); $('#ficha').classList.remove('ve'); $('#ficha').replaceChildren(); }
  async function columna(c, otra, ancho) {
    const d = el('div', 'panel dato-c'), g = await Carta3D.crear(c, ancho), dl = el('dl'), suyo = otra ? new Map(datos(otra).map(x => [x[1], x[2]])) : null;
    for (const [i, t, v, s] of datos(c)) { const f = el('div'), dd = el('dd', '', v), o = suyo && suyo.get(t); if (o != null && o !== v) dd.className = (v - o) * s > 0 ? 'sube' : 'baja'; f.append(el('i', 'que ' + i), el('dt', '', t), dd); dl.append(f); }
    d.append(el('h2', '', c.nombre), el('p', 'sub', NOM[c.tipo] + ' ' + NOM[c.rareza]), dl, el('p', 'texto', c.texto || 'No tiene habilidad.')); return [g, d];
  }
  const medidas = dos => { const v = innerWidth <= 640; return Math.round(Math.min(v ? innerHeight * (dos ? .28 : .46) * .6 : (innerHeight - 90) * .6, innerWidth * (dos ? (v ? .4 : .17) : v ? .66 : .3), 300)); };
  function boton(i, t, f, c = '') { const b = el('button', c); if (i != null) b.append(Filtros.icono(i)); b.append(el('span', '', t)); b.onclick = f; return b; }
  function monta(cs, ...hijos) { cierra(); const f = $('#ficha'); f.append(...hijos); f.classList.add('ve'); late = setInterval(() => cs.forEach(g => g.animar(performance.now() / 1000)), 100); }
  async function ficha(c) {
    const [g, d] = await columna(c, null, medidas(false)), j = orden.indexOf(c), pie = el('div', 'dos-op'), caja = el('div', 'una-c'); pie.append(boton(11, 'Probar', () => { cierra(); Menu.creativo(c.id); }), boton(20, 'Comparar', () => { primera = c; cierra(); pinta(); }), boton(null, 'Cerrar', cierra, 'principal')); d.append(pie); caja.append(g, d);
    const f = (k, cl, t) => { const b = el('button', 'hojea ' + cl); b.setAttribute('aria-label', t); b.disabled = !orden[k]; b.onclick = () => ficha(orden[k]); return b; }; monta([g], f(j - 1, 'ant', 'Carta anterior'), caja, f(j + 1, 'sig', 'Carta siguiente')); Sonido.suena('carta-tomar');
  }
  async function compara(a, b) {
    const an = medidas(true), [[g1, d1], [g2, d2]] = await Promise.all([columna(a, b, an), columna(b, a, an)]), caja = el('div', 'dos-c'), l = (g, d) => { const x = el('div', 'lado-c'); x.append(g, d); return x; }, pie = el('div', 'pie-c'), fin = () => { primera = null; cierra(); pinta(); };
    pie.append(boton(20, 'Cambiar la segunda', () => cierra()), boton(null, 'Listo', fin, 'principal')); caja.append(l(g1, d1), el('div', 'contra', 'VS'), l(g2, d2)); monta([g1, g2], caja, pie); Sonido.suena('carta-mostrar');
  }
  function iniciar() {
    filtro = Filtros.crear($('#p-biblio .filtros'), otro => { medir(); reparte(otro); if (otro) n = 0; pinta(); }, 'biblio', 'tipo'); reparte(); arrastre(); $('.hojea.ant').onclick = () => salta(-1); $('.hojea.sig').onclick = () => salta(1); $('#pie-l').onclick = () => { if (primera) { primera = null; pinta(); } };
    $('#ficha').onclick = e => e.target === $('#ficha') && cierra(); addEventListener('keydown', e => { if ($('#menu').dataset.p !== 'biblio' || !document.body.classList.contains('en-menu') || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const f = $('#ficha').classList.contains('ve'); if (e.key === 'Escape') return f ? cierra() : primera && (primera = null, pinta()); if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const s = e.key === 'ArrowRight' ? 1 : -1; if (f) { const b = $('#ficha>.hojea.' + (s > 0 ? 'sig' : 'ant')); if (b && !b.disabled) b.click(); } else salta(s); });
    let r = 0; addEventListener('resize', () => { clearTimeout(r); r = setTimeout(() => { if ($('#menu').dataset.p === 'biblio') { medir(); reparte(); pinta(); } else medido = ''; }, 120); });
  }
  return { iniciar, abre, ficha };
})();
