/* Biblioteca: un libro que se abre y se hojea, con todas las cartas. Se arrastra, se usan las flechas o los separadores.
   En celular vertical se ve una página a la vez. Al tocar una carta se ve en grande y se puede comparar con otra. */
const Biblioteca = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const TIPOS = [['criatura', 'Criaturas', 1], ['consumible', 'Objetos', 2], ['edificio', 'Edificios', 3], ['trampa', 'Trampas', 4]], NOM = { criatura: 'Criatura', consumible: 'Objeto', edificio: 'Edificio', trampa: 'Trampa', comun: 'común', 'poco-comun': 'poco común', rara: 'rara', legendaria: 'legendaria' };
  let filtro, pags = [], n = 0, doble = true, col = 3, fil = 2, hoja = null, orden = [], primera = null, medido = '';
  const paso = () => doble ? 2 : 1, tope = () => Math.max(0, doble ? (pags.length - 1) >> 1 << 1 : pags.length - 1);
  // cuántas cartas caben por página según el sitio que hay
  function medir() {
    const m = $('#mesa-l'), w = m.clientWidth, h = m.clientHeight; if (!w) return; doble = w > 640; const lib = $('#libro'), al = lib.clientHeight, an = Math.min(w - (doble ? (h < 330 ? 206 : 120) : 34), doble ? h * (h < 330 ? 2.75 : 2.05) : h * .8), pw = an / paso(), util = pw - 40, alto = al - (doble && h < 330 ? 48 : 70);
    let mejor = [0, 1, 1]; for (let c = 1; c <= 5; c++) for (let f = 1; f <= 4; f++) { const l = Math.min((util - (c - 1) * 10) / c, (alto / f - 37) * .6), v = Math.min(l, 112) * Math.sqrt(c * f) * (l < 70 ? .8 : 1); if (v > mejor[0]) mejor = [v, c, f, l]; }
    [, col, fil] = mejor; lib.style.width = Math.round(an) + 'px'; lib.style.setProperty('--col', col); lib.style.setProperty('--carta', Math.floor(Math.min(150, mejor[3])) + 'px'); medido = w + 'x' + h;
  }
  function reparte() {
    const por = col * fil, ya = pags[n] && pags[n].l[0]; pags = []; orden = [];
    for (const [t, nom, ic] of TIPOS) { const l = CARTAS.filter(c => c.tipo === t && filtro.pasa(c)).sort((a, b) => a.costo - b.costo || a.nombre.localeCompare(b.nombre)); orden.push(...l); for (let i = 0; i < l.length; i += por) pags.push({ t, nom, ic, l: l.slice(i, i + por), de: Math.ceil(l.length / por), i: i / por + 1 }); }
    const j = ya ? pags.findIndex(p => p.l.includes(ya)) : 0; n = Math.min(tope(), Math.max(0, doble ? j >> 1 << 1 : j));
  }
  function pagina(i, lado) {
    const p = pags[i], d = el('div', 'pagina ' + lado); if (!p) { if (!pags.length && lado !== 'der') d.append(el('p', 'nadie', 'Ninguna carta con esos filtros.')); return d; }
    const h = el('h3'); h.append(Filtros.icono(p.ic), el('span', '', p.nom), el('small', '', p.de > 1 ? p.i + ' de ' + p.de : '')); const r = el('div', 'cartas-p' + (p.l.length < col * fil ? ' pocas' : ''));
    r.append(...p.l.map(c => { const b = el('button', 'cp'), m = el('i', 'mini'); m.dataset.id = c.id; b.setAttribute('aria-label', c.nombre); if (primera === c) b.classList.add('elegida'); Mazos.dibuja(m, c); b.append(m, el('span', '', c.nombre)); b.onclick = () => { if (movido) return; primera && primera !== c ? compara(primera, c) : ficha(c); }; return b; })); d.append(h, r, el('small', 'num', i + 1)); return d;
  }
  function pinta() {
    const l = $('#libro'); hoja = null; l.className = doble ? 'doble' : 'una'; l.replaceChildren(el('i', 'tapa'), ...(doble ? [pagina(n, 'izq'), pagina(n + 1, 'der')] : [pagina(n, 'sola')]), marcas()); mandos();
  }
  function marcas() { const d = el('div', 'marcas'); for (const [t, nom, ic] of TIPOS) { const i = pags.findIndex(p => p.t === t); if (i < 0) continue; const b = el('button', 'marca m-' + t); b.append(Filtros.icono(ic)); b.setAttribute('aria-label', 'Ir a ' + nom); b.title = nom; const v = [pags[n], doble && pags[n + 1]].some(p => p && p.t === t); b.setAttribute('aria-pressed', v); b.onclick = () => va(doble ? i >> 1 << 1 : i); d.append(b); } return d; }
  function mandos() { $('.hojea.ant').disabled = n <= 0; $('.hojea.sig').disabled = n >= tope(); $('#pie-l').textContent = primera ? `Elige otra carta para compararla con ${primera.nombre}.` : pags.length ? `${orden.length} cartas. Toca una para verla en grande.` : ''; $('#p-biblio').classList.toggle('comparando', !!primera); }
  // pasa la hoja: la de encima gira por el lomo. «a» puede ir de 0 a 1 siguiendo al dedo
  function levanta(m) {
    const d = m > n ? 1 : -1, l = $('#libro'), h = el('div', 'hoja-l ' + (d > 0 ? 'sig' : 'ant')), [iz, de] = l.querySelectorAll('.pagina');
    if (doble) { h.append(pagina(d > 0 ? n + 1 : n, d > 0 ? 'der' : 'izq'), pagina(d > 0 ? m : m + 1, d > 0 ? 'izq rev' : 'der rev')); (d > 0 ? de : iz).replaceWith(pagina(d > 0 ? m + 1 : m, d > 0 ? 'der' : 'izq')); }
    else { h.append(pagina(d > 0 ? n : m, 'sola'), el('div', 'pagina sola rev')); if (d > 0) iz.replaceWith(pagina(m, 'sola')); }
    l.append(h); hoja = { h, d, m, a: 0 }; gira(0); return hoja;
  }
  const angulo = a => doble ? (hoja.d > 0 ? -180 : 180) * a : hoja.d > 0 ? -180 * a : -180 * (1 - a), gira = a => { hoja.a = a; hoja.h.style.transform = `rotateY(${angulo(a)}deg)`; hoja.h.style.setProperty('--som', Math.sin(a * Math.PI).toFixed(2)); };
  function suelta(si) {
    const q = hoja, dur = quieto ? 1 : Math.max(140, 430 * (si ? 1 - q.a : q.a)); q.ya = true; const an = q.h.animate([{ transform: `rotateY(${angulo(q.a)}deg)` }, { transform: `rotateY(${angulo(si ? 1 : 0)}deg)` }], { duration: dur, easing: 'cubic-bezier(.3,.1,.25,1)', fill: 'forwards' }); if (si) { n = q.m; mandos(); Sonido.suena('pagina'); }
    an.onfinish = () => { if (hoja === q) pinta(); };
  }
  function va(m) { m = Math.max(0, Math.min(tope(), m)); if (hoja) { hoja.h.getAnimations().forEach(a => a.finish()); pinta(); } if (m === n) return; levanta(m); suelta(true); }
  let dedo = null, movido = false;
  function arrastre() {
    const l = $('#mesa-l'); l.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.hojea,.marcas')) return; movido = false; dedo = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
    addEventListener('pointermove', e => {
      if (!dedo) return; const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y; if (!dedo.va) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy)) return; if (hoja) { dedo = null; return; } const m = n + (dx < 0 ? 1 : -1) * paso(); movido = true; if (m < 0 || m > tope()) { dedo = null; return; } dedo.va = true; levanta(m); }
      gira(Math.max(0, Math.min(1, -dx * hoja.d / ($('#libro').clientWidth * (doble ? .85 : .9)))));
    });
    const fin = e => { if (dedo && dedo.va && hoja && !hoja.ya) { const v = Math.abs(e.clientX - dedo.x) / Math.max(1, e.timeStamp - dedo.t); suelta(e.type === 'pointerup' && (hoja.a > .38 || (v > .45 && hoja.a > .05))); } dedo = null; setTimeout(() => movido = false, 30); }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
  }
  function abre() { if (!filtro) return; const m = $('#mesa-l'); if (medido !== m.clientWidth + 'x' + m.clientHeight) { medir(); reparte(); } pinta(); const l = $('#libro'); if (!quieto) { l.classList.add('abre'); setTimeout(() => l.classList.remove('abre'), 750); } Sonido.suena('pagina'); }

  /* ----- carta en grande y comparación ----- */
  const vivo = c => c.tipo === 'criatura' || c.tipo === 'edificio', datos = c => [['i-oro', 'Costo', c.costo, -1], ...(vivo(c) ? [['i-vida', 'Vida', c.vida, 1], ['i-arm', 'Armadura', c.armadura || 0, 1]] : []), ...(c.tipo === 'criatura' ? [['i-dano', 'Daño', c.dano, 1], ['i-vel', 'Velocidad', c.velocidad || 0, 1], ['i-alc', 'Alcance', c.alcance || 0, 1]] : [])];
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
    const [g, d] = await columna(c, null, medidas(false)), j = orden.indexOf(c), pie = el('div', 'dos-op'), caja = el('div', 'una-c'); pie.append(boton(20, 'Comparar', () => { primera = c; cierra(); pinta(); }), boton(null, 'Cerrar', cierra, 'principal')); d.append(pie); caja.append(g, d);
    const f = (k, cl, t) => { const b = el('button', 'hojea ' + cl); b.setAttribute('aria-label', t); b.disabled = !orden[k]; b.onclick = () => ficha(orden[k]); return b; }; monta([g], f(j - 1, 'ant', 'Carta anterior'), caja, f(j + 1, 'sig', 'Carta siguiente')); Sonido.suena('carta-tomar');
  }
  async function compara(a, b) {
    const an = medidas(true), [[g1, d1], [g2, d2]] = await Promise.all([columna(a, b, an), columna(b, a, an)]), caja = el('div', 'dos-c'), l = (g, d) => { const x = el('div', 'lado-c'); x.append(g, d); return x; }, pie = el('div', 'pie-c'), fin = () => { primera = null; cierra(); pinta(); };
    pie.append(boton(20, 'Cambiar la segunda', () => cierra()), boton(null, 'Listo', fin, 'principal')); caja.append(l(g1, d1), el('div', 'contra', 'VS'), l(g2, d2)); monta([g1, g2], caja, pie); Sonido.suena('carta-mostrar');
  }
  function iniciar() {
    filtro = Filtros.crear($('#p-biblio .filtros'), () => { medir(); reparte(); pinta(); }); reparte(); arrastre(); $('.hojea.ant').onclick = () => va(n - paso()); $('.hojea.sig').onclick = () => va(n + paso()); $('#pie-l').onclick = () => { if (primera) { primera = null; pinta(); } };
    $('#ficha').onclick = e => e.target === $('#ficha') && cierra(); addEventListener('keydown', e => { if ($('#menu').dataset.p !== 'biblio' || !document.body.classList.contains('en-menu') || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const f = $('#ficha').classList.contains('ve'); if (e.key === 'Escape') return f ? cierra() : primera && (primera = null, pinta()); if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; const s = e.key === 'ArrowRight' ? 1 : -1; if (f) { const b = $('#ficha>.hojea.' + (s > 0 ? 'sig' : 'ant')); if (b && !b.disabled) b.click(); } else va(n + s * paso()); });
    let r = 0; addEventListener('resize', () => { clearTimeout(r); r = setTimeout(() => { if ($('#menu').dataset.p === 'biblio') { medir(); reparte(); pinta(); } else medido = ''; }, 120); });
  }
  return { iniciar, abre, ficha };
})();
