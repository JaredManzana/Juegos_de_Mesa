/* Entrada y final de cada combate, y la ventana que pregunta antes de algo que no se puede deshacer.
   Un toque salta la entrada. Letreros e ilustraciones: herramientas/hacer-letreros.py */
const Pregunta = (() => {
  const $ = s => document.querySelector(s); let responde = null, antes = null, fija = false;
  function cierra(v = false) { if (!responde) return; const r = responde; responde = null; $('#confirma').classList.remove('ve'); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); r(v); }
  function abre({ titulo, texto, si = 'Sí', no = 'No', carta, nombre, fija: f = false }) {
    cierra(); fija = f; antes = document.activeElement; const c = $('#confirma'); c.querySelector('h1').textContent = titulo; const p = c.querySelector('p'); p.innerHTML = texto; if (nombre) p.querySelector('b').textContent = nombre; c.querySelector('.si').textContent = si; c.querySelector('.no').textContent = no;
    const q = c.querySelector('.carta-q'); q.replaceChildren(); q.hidden = !carta; if (carta) Carta3D.plana(carta, 4).then(o => { const v = document.createElement('canvas'); v.width = o.width; v.height = o.width * 5 / 3; v.getContext('2d').drawImage(o, 0, 0); q.replaceChildren(v); });
    c.classList.add('ve'); c.querySelector('.no').focus({ preventScroll: true }); return new Promise(r => responde = r);
  }
  function iniciar() { const c = $('#confirma'); c.querySelector('.si').onclick = () => cierra(true); c.querySelector('.no').onclick = () => cierra(false); c.onclick = e => !fija && e.target === c && cierra(false); addEventListener('keydown', e => { if (e.key === 'Escape' && responde) { e.stopImmediatePropagation(); if (!fija) cierra(false); } }, true); }
  return { abre, cierra, iniciar, get abierta() { return !!responde; }, get cartas() { return localStorage.getItem('relics.pregunta') !== 'no'; }, set cartas(v) { localStorage.setItem('relics.pregunta', v ? 'si' : 'no'); } };
})();

const Epico = (() => {
  const $ = s => document.querySelector(s), quieto = () => document.body.dataset.calidad === 'baja' || matchMedia('(prefers-reduced-motion:reduce)').matches, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  // [x, ancho] de cada letra dentro de su letrero
  const LETRAS = {"victoria": [[0, 24], [24, 13], [37, 22], [59, 20], [79, 23], [102, 22], [124, 13], [137, 25]], "derrota": [[0, 22], [22, 19], [41, 22], [63, 22], [85, 23], [108, 20], [128, 25]], "vs": [[0, 24], [24, 19]]};
  let suelta = null, vez = 0;
  function letrero(caja, cual) { caja.replaceChildren(...LETRAS[cual].map(([x, w]) => { const s = el('span', 'letra'); s.style.cssText = `--x:${x};--w:${w};--total:${LETRAS[cual].reduce((a, l) => a + l[1], 0)};background-image:url(assets/ui/letrero-${cual}.png)`; return s; })); return [...caja.children]; }

  /* ---------- la cámara: acerca el tablero a un punto ---------- */
  let tomas = []; function camara(de, a, ms, p, curva = 'cubic-bezier(.2,.8,.2,1)') { tomas.forEach(t => t.cancel()); tomas = quieto() ? [] : ['#lienzo', '#capa'].map(s => { const e = $(s); e.style.transformOrigin = p ? `${p.x}px ${p.y}px` : '50% 50%'; return e.animate([{ transform: `scale(${de})` }, { transform: `scale(${a})` }], { duration: ms, easing: curva, fill: 'forwards' }); }); }
  const sueltaCamara = () => { tomas.forEach(t => t.cancel()); tomas = []; };

  /* ---------- chispas, monedas y ceniza: un lienzo de píxeles gordos ---------- */
  function lluvia(cv) {
    const g = cv.getContext('2d'), K = 3; let l = [], corre = true, antes = performance.now(), nace = null; const mide = () => { cv.width = Math.max(1, cv.clientWidth / K | 0); cv.height = Math.max(1, cv.clientHeight / K | 0); }; mide(); addEventListener('resize', mide);
    const al = (a, b) => a + Math.random() * (b - a), mas = o => l.length < 260 && l.push({ t: 0, g: 0, l: 1, ...o });
    (function paso(t) { if (!corre) return; const dt = Math.min(.05, (t - antes) / 1000 || 0); antes = t; if (nace) nace(dt); g.clearRect(0, 0, cv.width, cv.height); l = l.filter(p => (p.t += dt) < p.vida && p.y < cv.height + 6); for (const p of l) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const q = 1 - p.t / p.vida; g.globalAlpha = Math.min(1, q * 2.5); g.fillStyle = p.c; if (p.moneda) { const w = Math.max(1, Math.round(Math.abs(Math.cos(p.t * p.moneda)) * 5)); g.fillStyle = '#7a4a0c'; g.fillRect(p.x - w / 2 - 1 | 0, p.y - 3 | 0, w + 2, 6); g.fillStyle = p.c; g.fillRect(p.x - w / 2 | 0, p.y - 2 | 0, w, 4); g.fillStyle = '#fff6c0'; g.fillRect(p.x - w / 2 | 0, p.y - 2 | 0, 1, 3); } else g.fillRect(p.x | 0, p.y | 0, p.l, p.l); } g.globalAlpha = 1; requestAnimationFrame(paso); })(antes);
    return {
      chispas(x, y, n, cols, v = 130) { for (let i = 0; i < n; i++) { const a = al(0, 6.283), r = al(.2, 1) * v; mas({ x: x * cv.width, y: y * cv.height, vx: Math.cos(a) * r, vy: Math.sin(a) * r - 20, g: 190, c: cols[Math.random() * cols.length | 0], vida: al(.4, 1.1), l: Math.random() < .3 ? 2 : 1 }); } },
      monedas() { nace = dt => { if (Math.random() < dt * 22) mas({ x: al(0, cv.width), y: -5, vx: al(-6, 6), vy: al(30, 70), g: 40, c: Math.random() < .5 ? '#ffd84a' : '#f0a92a', moneda: al(4, 9), vida: 6 }); if (Math.random() < dt * 14) mas({ x: al(0, cv.width), y: al(0, cv.height), vx: 0, vy: -6, c: '#fff6c0', vida: .7 }); }; },
      ceniza() { nace = dt => { if (Math.random() < dt * 26) mas({ x: al(0, cv.width), y: -2, vx: al(-8, 8), vy: al(8, 22), c: ['#6b6470', '#4a444e', '#8f1d22'][Math.random() * 3 | 0], l: Math.random() < .3 ? 2 : 1, vida: 9 }); if (Math.random() < dt * 9) mas({ x: al(0, cv.width), y: cv.height, vx: al(-6, 6), vy: al(-46, -18), c: Math.random() < .5 ? '#ff7a1a' : '#ff3b1a', vida: al(1.5, 3) }); }; },
      para() { corre = false; removeEventListener('resize', mide); }
    };
  }

  /* ---------- la entrada: los dos héroes chocan y el tablero aparece detrás ---------- */
  // contra bots, entera solo la primera del día; después, la corta (1,5 s). En línea, Ranked, jefe, tutorial y mirando: siempre entera
  function esCorta() { if (P.modo !== 'bot' || P.jefe) return false; const hoy = new Date().toDateString(); if (localStorage.getItem('relics.vs') === hoy) return true; localStorage.setItem('relics.vs', hoy); return false; }
  async function inicio({ yo, rival, primero, ver }) {
    const mia = ++vez, c = $('#intro'), hs = [heroe('yo'), heroe('rival')], poco = quieto(); let salto; const fuera = new Promise(r => salto = r), pasa = ms => Promise.race([new Promise(r => setTimeout(r, ms)), fuera]); let saltada = false; suelta = () => { saltada = true; salto(); };
    hs.forEach(h => { h.nums = false; h.dy = 8; h.disP = .01; }); ['yo', 'rival'].forEach((b, i) => { const l = c.querySelector(i ? '.b' : '.a'), q = heroeDe(b); l.dataset.borde = bordeDe(b); l.style.setProperty('--arte', `url(../assets/ui/heroe-${q}.webp)`.replace('../', new URL('./', location.href).href)); l.querySelector('small').textContent = jefeDe(b) ? 'Jefe de la semana' : HEROES[heroeN(q)][1]; const p = l.querySelector('.placa'), u = p.querySelector('.luce'), g = jefeDe(b) ? [] : Premios.limpio(adornoDe(b)).l.map(Logros.info); if (u) u.remove(); if (g.length) { const d = el('div', 'luce'); d.append(...g.map(x => { const s = el('span'); s.append(Logros.medalla(x), el('em', '', x[1])); return s; })); p.append(d); } }); c.querySelector('.a b').textContent = yo; c.querySelector('.b b').textContent = rival; c.querySelector('.empieza').textContent = ver || primero === 'rival' ? 'Empieza ' + (primero === 'yo' ? yo : rival) : 'Empiezas tú';
    await Promise.race([Promise.all([`heroe-${heroeDe('yo')}.webp`, `heroe-${heroeDe('rival')}.webp`, 'letrero-vs.png'].map(n => { const i = new Image(); i.src = 'assets/ui/' + n; return i.decode().catch(() => {}); })), new Promise(r => setTimeout(r, 1500))]); if (mia !== vez) return;
    const corta = esCorta(); c.classList.toggle('corta', corta); letrero(c.querySelector('.vs'), 'vs'); c.hidden = false; c.onclick = suelta; const an = [], mueve = (s, k, o) => { if (saltada) return; const e = s === 'todo' ? c.querySelector('.escena') : c.querySelector(s); an.push(e.animate(k, { fill: 'both', ...o })); }, fx = lluvia(c.querySelector('canvas')), alto = c.clientHeight > c.clientWidth, de = alto ? ['0 100%', '0 -100%'] : ['-100% 0', '100% 0'];
    const FUERTE = 'cubic-bezier(.7,0,.9,.6)', tiembla = (n, ms) => !poco && mueve('todo', Array.from({ length: 9 }, (_, i) => ({ transform: i === 8 ? 'none' : `translate(${(Math.random() - .5) * n * (1 - i / 9)}px,${(Math.random() - .5) * n * (1 - i / 9)}px)` })), { duration: ms });
    const acaba = () => { hs.forEach(h => { h.dy = 0; h.disP = 0; h.nums = true; h.sx = h.sy = 1; }); c.hidden = true; c.classList.remove('abre'); an.forEach(a => a.cancel()); fx.para(); sueltaCamara(); suelta = null; };
    mueve('.vs', [{ opacity: 0 }, { opacity: 0 }], { duration: 1 }); mueve('.empieza', [{ opacity: 0 }, { opacity: 0 }], { duration: 1 });
    if (corta) {   // un solo golpe: los dos lados y el VS llegan juntos, se leen los nombres y se abren con los héroes ya en su sitio
      if (poco) for (const s of ['.a', '.b', '.vs']) mueve(s, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      else { mueve('.a', [{ translate: de[0] }, { translate: '0 0' }], { duration: 240, easing: FUERTE }); mueve('.b', [{ translate: de[1] }, { translate: '0 0' }], { duration: 240, easing: FUERTE }); for (const s of ['.a .arte', '.b .arte']) mueve(s, [{ transform: 'scale(1.2)' }, { transform: 'scale(1.06)' }], { duration: 1200, easing: 'cubic-bezier(.1,.7,.3,1)' }); mueve('.vs', [{ opacity: 0, scale: '4', rotate: '-14deg' }, { opacity: 1, scale: '1', rotate: '-4deg' }], { duration: 170, delay: 80, easing: FUERTE }); }
      Sonido.suena('viento'); await pasa(240);
      if (!saltada) { Sonido.suena('choque'); Sonido.suena('letra'); tiembla(22, 300); mueve('.fogonazo', [{ opacity: .45 }, { opacity: 0 }], { duration: 300 }); fx.chispas(.5, .5, 90, ['#fff6c0', '#ffd84a', '#ff7a1a', '#8ee3ff'], 190); mueve('.empieza', [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 180, delay: 80 }); await pasa(930); }
      if (mia !== vez) return; hs.forEach(h => { h.dy = 0; h.disP = 0; });
      if (!saltada) { mueve('.vs', [{ opacity: 1, scale: '1', rotate: '-4deg' }, { opacity: 0, scale: '2', rotate: '-4deg' }], { duration: 200 }); mueve('.empieza', [{ opacity: 1 }, { opacity: 0 }], { duration: 120 }); if (poco) mueve('todo', [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }); else { mueve('.a', [{ translate: '0 0' }, { translate: de[0] }], { duration: 310, easing: 'cubic-bezier(.6,0,.8,.3)' }); mueve('.b', [{ translate: '0 0' }, { translate: de[1] }], { duration: 310, easing: 'cubic-bezier(.6,0,.8,.3)' }); } c.classList.add('abre'); camara(1.15, 1, 320); await pasa(330); }
      if (mia !== vez) return; return acaba();
    }
    // 1. entran desde los lados y chocan
    if (poco) { mueve('.a', [{ opacity: 0 }, { opacity: 1 }], { duration: 250 }); mueve('.b', [{ opacity: 0 }, { opacity: 1 }], { duration: 250 }); }
    else { mueve('.a', [{ translate: de[0] }, { translate: '0 0' }], { duration: 430, easing: FUERTE }); mueve('.b', [{ translate: de[1] }, { translate: '0 0' }], { duration: 430, easing: FUERTE }); mueve('.a .arte', [{ transform: 'scale(1.32)' }, { transform: 'scale(1.06)' }], { duration: 3200, easing: 'cubic-bezier(.1,.7,.3,1)' }); mueve('.b .arte', [{ transform: 'scale(1.32)' }, { transform: 'scale(1.06)' }], { duration: 3200, easing: 'cubic-bezier(.1,.7,.3,1)' }); mueve('.a .placa', [{ translate: '-120% 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 420, delay: 520, easing: 'cubic-bezier(.2,1.2,.4,1)' }); mueve('.b .placa', [{ translate: '120% 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 420, delay: 620, easing: 'cubic-bezier(.2,1.2,.4,1)' }); }
    Sonido.suena('viento'); await pasa(420);
    if (!saltada) { Sonido.suena('choque'); tiembla(34, 480); mueve('.fogonazo', [{ opacity: .6 }, { opacity: 0 }], { duration: 420 }); fx.chispas(.5, .5, 90, ['#fff6c0', '#ffd84a', '#ff7a1a', '#8ee3ff'], 210); await pasa(430); }
    // 2. el VS cae como un sello
    if (!saltada) { mueve('.vs', poco ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, scale: '5', rotate: '-14deg' }, { opacity: 1, scale: '1', rotate: '-4deg' }], { duration: 230, easing: FUERTE }); await pasa(220); }
    if (!saltada) { Sonido.suena('letra'); Sonido.suena('desafio'); tiembla(20, 320); mueve('.fogonazo', [{ opacity: .3 }, { opacity: 0 }], { duration: 260 }); fx.chispas(.5, .5, 70, ['#ffffff', '#cfdcff', '#8ee3ff'], 150); mueve('.empieza', [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 260, delay: 380 }); await pasa(c.querySelector('.luce') ? 2900 : 1650); /* con logros a la vista, un poco más para leerlos */ }
    // 3. se abren y los héroes caen al tablero
    if (!saltada && mia === vez) { Sonido.suena('viento'); mueve('.vs', [{ opacity: 1, scale: '1', rotate: '-4deg' }, { opacity: 0, scale: '2.4', rotate: '-4deg' }], { duration: 240 }); mueve('.empieza', [{ opacity: 1 }, { opacity: 0 }], { duration: 150 }); if (poco) mueve('todo', [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }); else { mueve('.a', [{ translate: '0 0' }, { translate: de[0] }], { duration: 460, easing: 'cubic-bezier(.6,0,.8,.3)' }); mueve('.b', [{ translate: '0 0' }, { translate: de[1] }], { duration: 460, easing: 'cubic-bezier(.6,0,.8,.3)' }); } c.classList.add('abre'); camara(1.4, 1, 1500); await pasa(330); }
    if (mia !== vez) return; const cae = hs.map((h, i) => new Promise(r => setTimeout(() => (Sala.figuras.has(h) && !saltada ? Sala.aterriza(h) : Promise.resolve()).then(r), i * 200))); await Promise.race([Promise.all(cae), fuera]); if (mia !== vez) return;
    acaba();
  }

  /* ---------- el golpe que acaba la partida: cámara lenta sobre el héroe que cae ---------- */
  async function caida(h) {
    if (P.aldia) return Sala.morir(h); const mia = vez, r = $('#lienzo').getBoundingClientRect(), p = Motor.aPantalla(h.x, .5, h.z); document.body.classList.add('cine'); camara(1, 1.9, 700, p); Sonido.suena('remate'); Motor.sacudir(1.4); Motor.estallido(h.centro, ['#ffffff', '#ffd84a', '#ff7a1a', '#ff3b1a'], 70, 14, 70); $('#golpe').animate([{ opacity: .9 }, { opacity: 0 }], { duration: 500 });
    Reloj.velocidad = quieto() ? 1 : .42; const lenta = setInterval(() => { if (mia === vez && !quieto()) Motor.estallido([h.x + Motor.al(-.3, .3), .2 + Math.random() * .7, h.z], ['#ffd84a', '#ff7a1a', '#ffffff'], 14, 6, 34); }, 260); await Sala.morir(h); clearInterval(lenta); Reloj.velocidad = 1; Motor.sacudir(1.2); await Reloj.espera(450);
  }

  /* ---------- victoria y derrota ---------- */
  // lo que te llevas al refugio, dibujado: cada premio en grande con su cantidad, debajo por qué salió menos (si pasa) y cuántas partidas llevas hoy
  function pintaPremios(e, p) {
    e.className = 'premios'; e.replaceChildren(); e.hidden = !p; if (!p) return; const fila = el('div', 'fila');
    fila.append(...p.cosas.map(c => { const d = el('div', 'cosa ' + c.k), i = el('i', 'dib'); if (c.col) i.style.setProperty('--c', c.col); const q = el('div'); q.append(el('b', '', '+' + c.n), el('span', '', c.x), ...(c.y ? [el('small', '', c.y)] : [])); d.append(i, q); return d; }));
    const hoy = el('div', 'hoy'); for (let i = 0; i < p.tope; i++) hoy.append(el('i', i < p.n ? 'si' : '')); const lleno = p.n >= p.tope; hoy.append(el('span', '', p.lleva)); if (lleno) hoy.classList.add('lleno'); e.append(...(p.cosas.length ? [fila] : []), ...(p.nota ? [el('p', 'nota', p.nota)] : []), hoy);
  }
  // los avisos que llegan tarde (Pase, Ranked) entran encima de los botones: se sube lo de arriba para que los botones no se muevan bajo el dedo
  let ojo = null; function quietos(f) {
    const c = f.querySelector('.centro'), b = c.querySelector('.bots'), h = c.querySelector('h1'); if (ojo) ojo.disconnect(); c.style.paddingBottom = ''; const pad = parseFloat(getComputedStyle(c).paddingBottom), ancho = innerWidth, y = b.offsetTop;
    ojo = new MutationObserver(() => { c.style.paddingBottom = ''; if (innerWidth !== ancho) return; const d = Math.min(b.offsetTop - y, h.offsetTop); if (d > 0) c.style.paddingBottom = pad + d * 2 + 'px'; }); ojo.observe(c, { childList: true });
  }
  let fxFinal = null; const corta_ = t => t === 'Partida cortada' || t === 'Paz' || t === 'Fin de la repetición'; async function final({ gana, titulo, texto, heroe: quien, datos, otra, premios }) {
    Victoria.quita(); const conGoo = gana && !corta_(titulo) && (Victoria.prueba() || Premios.usa().v) === 'goo' && !/^Ganó/.test(titulo || ''), mia = ++vez, f = $('#final'), h = f.querySelector('h1'), poco = quieto(), sigue = () => mia === vez, corta = corta_(titulo); let prisa = false, apura; const fuera = new Promise(r => apura = r), pasa = ms => prisa ? Promise.resolve() : Promise.race([new Promise(r => setTimeout(r, poco ? 0 : ms)), fuera]), son = (...x) => prisa || Sonido.suena(...x);
    // un toque fuera de los botones completa todo de golpe
    f.onclick = () => { if (!sigue() || prisa || f.classList.contains('contado')) return; prisa = true; f.classList.add('mandos'); Victoria.apura(); h.querySelectorAll('.letra').forEach(s => s.getAnimations().forEach(a => a.finish())); apura(); };
    $('#intro').hidden = true;
    f.className = 'capa ' + (gana ? 'gana' : 'pierde'); f.querySelector('.retrato').style.backgroundImage = `url(assets/ui/heroe-${quien}.webp)`; h.setAttribute('aria-label', titulo || (gana ? 'Victoria' : 'Derrota')); const l = corta ? [] : letrero(h, gana ? 'victoria' : 'derrota'); if (corta) h.replaceChildren(); l.forEach(s => s.style.opacity = 0);
    f.querySelector('.sub').textContent = titulo; f.querySelector('.txt').textContent = texto; const dl = f.querySelector('.datos'); dl.replaceChildren(...datos.map(([n, v]) => { const d = el('div'), dd = el('dd', '', '0'); dd.dataset.v = v; d.append(el('dt', '', n), dd); return d; })); const pr = f.querySelector('.premios'); pintaPremios(pr, premios); $('#b-otra').hidden = !otra; const lf = f.querySelector('.logros-f'); lf.className = 'logros-f'; lf.replaceChildren(); lf.l = []; f.classList.add('ve'); document.body.classList.remove('cine'); sueltaCamara();
    if (fxFinal) fxFinal.para(); const fx = fxFinal = lluvia(f.querySelector('canvas')); if (!poco) gana ? fx.monedas() : fx.ceniza(); Sonido.suena(gana ? 'gloria' : 'ruina'); quietos(f); if (!gana) setTimeout(() => sigue() && f.classList.add('mandos'), poco ? 0 : 450);   /* en la derrota, datos y botones no esperan a las letras */ await pasa(gana ? 320 : 150); if (conGoo) { await Promise.race([Victoria.goo(f), new Promise(r => setTimeout(r, 4000)), fuera]); if (!sigue()) return; }
    for (const [i, s] of l.entries()) { if (!sigue()) return; s.style.opacity = ''; if (poco || prisa) continue; s.animate([{ opacity: 0, transform: gana ? 'scale(4)' : 'translateY(-90vh)' }, { opacity: 1, transform: 'none' }], { duration: gana ? 170 : 260, easing: 'cubic-bezier(.7,0,.9,.6)' }); await pasa(gana ? 95 : 75); if (prisa) continue; if (i % 2 === 0) Sonido.suena('letra', .7); fx.chispas(.5 + (i - l.length / 2 + .5) * (h.clientWidth / f.clientWidth) / l.length, h.getBoundingClientRect().top / f.clientHeight + .06, 12, gana ? ['#fff6c0', '#ffd84a', '#ff9d2a'] : ['#8f1d22', '#6b6470', '#ff3b1a'], 90); }
    if (conGoo && sigue()) Victoria.letras(h, poco || prisa);
    await pasa(200); if (!sigue()) return; if (!poco && !prisa && l.length) { (gana ? f.querySelector('.centro') : h).animate([{ transform: 'translate(-9px,5px)' }, { transform: 'translate(8px,-5px)' }, { transform: 'translate(-4px,2px)' }, { transform: 'none' }], 240); Sonido.suena('choque', .6); $('#golpe').animate([{ opacity: gana ? .7 : .35 }, { opacity: 0 }], { duration: 380 }); }
    f.classList.add('listo'); await pasa(420); for (const c of pr.querySelectorAll('.cosa')) { if (!sigue()) return; c.classList.add('sale'); son('oro', .8); if (!poco && !prisa) { const r = c.querySelector('.dib').getBoundingClientRect(); fx.chispas((r.left + r.width / 2) / f.clientWidth, (r.top + r.height / 2) / f.clientHeight, 16, ['#ffffff', '#ffe44a', '#7fd8ff'], 80); } await pasa(320); } pr.classList.add('ya');
    for (const d of dl.querySelectorAll('dd')) { if (!sigue()) return; const v = +d.dataset.v, n = poco ? 1 : Math.min(12, Math.max(1, v)); for (let i = 1; i <= n; i++) { d.textContent = Math.round(v * i / n); if (i % 3 === 1) son('cuenta', .5); await pasa(28); } d.textContent = v; await pasa(90); }
    if (sigue()) f.classList.add('contado');   // ya salió todo: ahora sí, los logros (logros.js)
  }
  function quita() { vez++; Victoria.quita(); if (suelta) suelta(); suelta = null; $('#intro').hidden = true; $('#intro').classList.remove('abre'); $('#intro').getAnimations({ subtree: true }).forEach(a => a.cancel()); $('#final').className = 'capa'; if (fxFinal) fxFinal.para(); fxFinal = null; document.body.classList.remove('cine'); sueltaCamara(); }
  return { inicio, caida, final, quita, lluvia, LETRAS };
})();
