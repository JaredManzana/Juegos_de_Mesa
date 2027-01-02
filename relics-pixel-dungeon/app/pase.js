/* Pase (Expedición 1: Goo): la pantalla, las misiones, reclamar, los sobres y elegir una carta brillante.
   Las cuentas las hace la base (datos/supabase-pase.sql). En local y con ?muestra las hace «Local», que imita las mismas funciones y guarda en relics.pase.local.
   Para probar en local: ?local&pase=1800 (empezar con 1800 puntos), ?local&pase=fin (expedición terminada), ?local&pase=nuevo (de cero) */
const Pase = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const boton = (t, f, c = '') => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; }, espera = ms => new Promise(r => setTimeout(r, ms)), lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const quieto = () => document.body.dataset.calidad === 'baja' || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const D_ = PaseDatos, { PASO, PASO_FIN, NIVELES, premio, nivel, lee, pon } = D_;
  const TIPOS = { criatura: 'Criaturas', arrojadizo: 'Arrojadizos', consumible: 'Consumibles', edificio: 'Edificios', trampa: 'Trampas' };
  const PARAM = new URLSearchParams(location.search), EN_CASA = () => !window.RELICS_RPC && (!EN_WEB || PARAM.has('muestra'));

  /* ================= la base de mentira ================= */
  const Local = (() => {
    const K = 'relics.pase.local', DIAS = 45, hoy = () => D_.dia(); let preparado = false;
    const saldo = () => Math.max(0, Math.floor(+(lee('relics.refugio', {}) || {}).rocio || 0));
    function da() {
      let s = lee(K, null); const q = preparado ? null : PARAM.get('pase'); preparado = true;
      if (!s || q === 'nuevo') s = { ini: hoy(), puntos: 0, r: [], cob: {}, c: {}, cambio: '', pag: {}, sobres: {}, gratis: true, brillos: {}, vales: [], usados: [], hoy: {} };
      if (/^\d+$/.test(q || '')) s.puntos = +q; if (q === 'fin') s.ini = D_.masDias(hoy(), -DIAS - 2); if (typeof s.sobres !== 'object') s.sobres = s.sobres ? { goo: s.sobres } : {}; return s;
    }
    const fin = s => Date.parse(D_.masDias(s.ini, DIAS) + 'T05:00:00Z');
    function misiones(s) {
      const a = D_.avance(), l = []; for (let j = 0; j < D_.GUARDA; j++) for (let i = 0; i < 3; i++) { const d = D_.dia(-j), c = s.c[d + i] || 0, [k, n] = D_.cual(d, i, c); if (d < s.ini) continue; l.push({ d, i, k, n, v: Math.min(n, D_.hecho(a, d, k)), c: !!s.cob[d + i] }); } return l;
    }
    function estado(s) {
      const a = D_.avance(); for (const d in a) { const n = Math.min(3, a[d].estelar || 0) - (s.pag[d] || 0); if (n > 0) { s.pag[d] = (s.pag[d] || 0) + n; s.puntos += 20 * n; } }
      const rk = (Ranked.cobrados && Ranked.cobrados()) || []; for (const p of rk) if (!s.usados.includes('ranked:' + p.t) && !s.vales.some(v => v.de === 'ranked:' + p.t)) s.vales.push({ de: 'ranked:' + p.t, oro: false });
      pon(K, s); const ok = Date.now() < fin(s); return { exp: 1, ini: s.ini, fin: new Date(fin(s)).toISOString(), activo: ok, puntos: s.puntos, r: [...s.r], mis: ok ? misiones(s) : [], cambio: s.cambio !== hoy(), sobres: { ...s.sobres }, abren: PARAM.has('abren'), gratis: s.gratis, precio: D_.PRECIO, brillos: { ...s.brillos }, vales: [...s.vales], zonas: [...new Set(rk.map(p => p.zona))], hoy: s.hoy[hoy()] || 0 };
    }
    const cartas = () => CARTAS.filter(c => TIPOS[c.tipo]);
    function abre(s, tipo) {
      if (!PARAM.has('abren')) return { porque: 'cerrado' }; if (!cartas().some(c => s.brillos[c.id] !== 2)) return { porque: 'completo' }; if (!s.sobres[tipo]) return { porque: 'sin' }; if (!--s.sobres[tipo]) delete s.sobres[tipo];
      const sale = []; for (let k = 0; k < 3; k++) { const t = tipo !== 'goo' ? tipo : '', x = Math.random(); let v = x < .05 ? 2 : x < .15 ? 1 : 0, l = []; const libres = () => cartas().filter(c => (!v || (s.brillos[c.id] || 0) < v) && !sale.some(y => y.c === c.id)); l = libres(); if (!l.length) { v = 0; l = libres(); } const mejor = f => { const q = l.filter(f); if (q.length) l = q; }; if (t) mejor(c => c.tipo === t); if (v) mejor(c => !s.brillos[c.id]); const c = Motor.uno(l); if (v) s.brillos[c.id] = v; sale.push({ c: c.id, v }); }
      return { ...estado(s), cartas: sale };
    }
    // conseguir uno: se guarda. El primero es gratis
    function guarda(s, tipo) { if (!TIPOS[tipo]) return null; let fue = 'rocio', sal = saldo(); if (s.gratis) { s.gratis = false; fue = 'gratis'; } else if (sal < D_.PRECIO) return { porque: 'saldo', saldo: sal }; else sal -= D_.PRECIO; s.sobres[tipo] = (s.sobres[tipo] || 0) + 1; return { ...estado(s), saldo: sal, fue }; }
    return (f, a) => {
      const s = da(), e = f.replace('relics_', '');
      if (e === 'pase_yo') return estado(s);
      if (e === 'pase_cobra') { const m = misiones(s).find(m => m.d === a.p_dia && m.i === a.p_i); if (!m || m.c || m.v < m.n || Date.now() >= fin(s)) return null; s.cob[m.d + m.i] = 1; s.puntos += D_.VALE_MISION; return estado(s); }
      if (e === 'pase_cambia') { const m = misiones(s).find(m => m.d === a.p_dia && m.i === a.p_i); if (!m || m.c || m.v >= m.n || s.cambio === hoy()) return null; s.c[m.d + m.i] = (s.c[m.d + m.i] || 0) + 1; s.cambio = hoy(); return estado(s); }
      if (e === 'pase_reclama') { const ya = [...new Set(a.p_niveles)].filter(n => n >= 1 && n <= nivel(s.puntos) && !s.r.includes(n)); if (!ya.length) return null; let ro = 0; for (const n of ya) { const p = premio(n); if (p.t === 'sobre') s.sobres.goo = (s.sobres.goo || 0) + 1; if (p.t === 'rocio') ro += p.n; if (p.t === 'vale') s.vales.push({ de: 'pase:1', oro: true }); } s.r.push(...ya); return { ...estado(s), dado: ya, rocio: ro, saldo: saldo() + ro }; }
      if (e === 'sobre_abre') return abre(s, a.p_tipo); if (e === 'sobre_guarda') return guarda(s, a.p_tipo);
      if (e === 'brillo_elige') { const i = s.vales.findIndex(v => v.de === a.p_de), n = i >= 0 && s.vales[i].oro ? 2 : 1; if (i < 0 || (s.brillos[a.p_carta] || 0) >= n) return null; s.brillos[a.p_carta] = n; s.usados.push(a.p_de); s.vales.splice(i, 1); return estado(s); }
      if (e === 'punto') { s.puntos += a.n; s.hoy[hoy()] = (s.hoy[hoy()] || 0) + a.n; return estado(s); }   // solo en local: una partida en línea de prueba
      return null;
    };
  })();

  /* ================= mis datos ================= */
  const quien = () => EN_CASA() ? 'local' : (Acceso.usuario() || {}).id || (window.RELICS_CLAVE || ''), hay = () => EN_CASA() || !!window.RELICS_RPC || !!Acceso.usuario();
  const rpc = (f, a = {}) => EN_CASA() ? Promise.resolve(Local(f, a)) : window.RELICS_RPC ? window.RELICS_RPC(f, a) : Acceso.rpc(f, a, true);
  const guardado = () => { const c = lee('relics.pase', null); return c && c.u === quien() ? c.d : null; };
  let D = null, fallo = '', pidiendo = null, viva = false;
  // se queda con lo nuevo y avisa a lo que cambia con ello: insignias, botones y lo que llevas puesto
  function toma(d) { if (!d || !Number.isFinite(d.puntos)) return false; const g = {}; for (const k of ['exp', 'ini', 'fin', 'activo', 'puntos', 'r', 'mis', 'cambio', 'sobres', 'abren', 'gratis', 'precio', 'brillos', 'vales', 'zonas', 'hoy']) g[k] = d[k]; D = g; fallo = ''; pon('relics.pase', { u: quien(), d: g }); luce(); return true; }
  function fresco() {
    const c = lee('relics.pase', null); if (c && c.u !== quien()) { localStorage.removeItem('relics.pase'); D = null; } if (!hay()) { luce(); return Promise.resolve(); } if (pidiendo) return pidiendo;
    return pidiendo = (async () => { try { if (!toma(await rpc('relics_pase_yo', { p_avance: D_.avance() }))) fallo = 'El Pase todavía no está disponible.'; } catch (e) { fallo = e && e.estado === 404 ? 'El Pase llega con la próxima actualización.' : 'No se pudo leer tu Pase. Revisa tu internet.'; } finally { pidiendo = null; } })();
  }
  const mio = () => D || guardado(), listas = () => { const d = mio(); return d && d.activo ? (d.mis || []).filter(m => !m.c && m.v >= m.n) : []; };
  const porReclamar = () => { const d = mio(); if (!d) return []; const l = []; for (let n = 1; n <= nivel(d.puntos); n++) if (!d.r.includes(n)) l.push(n); return l; };
  const olvidados = () => { const d = mio(); return d && !d.activo ? porReclamar() : []; };   // lo que llega al buzón al terminar
  function luce() { const b = $('#barra [data-ir=pase] .punto-n'), d = mio(), n = d && d.activo ? porReclamar().length + listas().length : 0; if (b) { b.hidden = !n; b.textContent = n > 9 ? '9+' : n; } }
  const dias = f => { const h = (Date.parse(f) - Date.now()) / 36e5; return h <= 0 ? 'Terminó' : h < 1 ? 'Termina en menos de 1 hora' : h < 48 ? `Termina en ${Math.floor(h)} ${Math.floor(h) === 1 ? 'hora' : 'horas'}` : `Termina en ${Math.ceil(h / 24)} días`; };
  const no = e => { Sonido.suena('error'); Comunidad.aviso(e && e.estado === 404 ? 'Todavía no está disponible.' : 'No se pudo conectar. Prueba dentro de un rato.'); };

  /* ================= dibujos de los premios ================= */
  let anim = []; const para = () => { anim.forEach(f => f()); anim = []; };
  const pinta = (o, c = '') => { const v = el('canvas', c); v.width = o.width; v.height = Math.round(o.width * 5 / 3); v.getContext('2d').drawImage(o, 0, 0); return v; };
  const tira = (n, w, h, k = 1, fps = 7) => { const i = el('i', k > 1 ? 'tira-p' : 'tira-p sola'), q = el('i'); i.style.cssText = `--w:${w};--h:${h};--n:${k};--d:${k / fps}s`; q.style.backgroundImage = `url(assets/pase/${n}.png)`; i.append(q); return i; };
  const imagen = (s, c = '') => { const i = el('img', c); i.src = s; i.alt = ''; i.draggable = false; return i; };
  const sobre = t => imagen(`assets/pase/sobre-${t}.png`, 'sobre-i');
  const miCarta = () => { const m = Mazos.activo; return m && Object.keys(m.cartas).map(i => POR[i]).find(c => c && c.tipo === 'criatura') || CARTAS.find(c => c.tipo === 'criatura'); };
  function bicho(id) {
    const f = ANIMACIONES[id], c = el('canvas', 'bicho-pa'), g = c.getContext('2d'); c.width = f.w; c.height = f.h; c.style.setProperty('--w', f.w); c.style.setProperty('--h', f.h); let vivo = true; anim.push(() => vivo = false);
    Tintes.hoja(id, 0).then(h => { const por = Math.floor(h.w / f.w), a = f.a.reposo; (function paso() { if (!vivo) return; const k = a.c[Math.floor(performance.now() / 1000 * a.fps) % a.c.length]; g.clearRect(0, 0, f.w, f.h); g.drawImage(h.img, k % por * f.w, Math.floor(k / por) * f.h, f.w, f.h, 0, 0, f.w, f.h); if (!quieto()) setTimeout(paso, 120); })(); }).catch(() => {}); return c;
  }
  // el dibujo de un premio. lado: lo que puede ocupar un sticker
  function dibujo(p, lado = 64) {
    const d = el('span', 'dib-pa d-' + p.t), luego = f => f.then(o => d.append(pinta(o))).catch(() => {});
    if (p.t === 'sobre') d.append(sobre('goo')); else if (p.t === 'rocio') d.append(el('i', 'gota-p'), el('b', '', p.n));
    else if (p.t === 'sticker') Stickers.dibujo(p.id, lado).then(c => { d.append(c); anim.push(() => c.parar()); if (quieto()) setTimeout(() => c.parar(), 150); }).catch(() => {});
    else if (p.t === 'casa') d.append(p.id === 'barriles' ? tira('barriles', 32, 28) : p.id === 'desague' ? tira('desague', 18, 30, 4, 8) : p.id === 'fuente' ? tira('fuente', 32, 34, 6, 8) : p.id === 'antorchas' ? tira('antorchas', 29, 25, 3) : tira('obra', 48, 48));
    else if (p.t === 'dorso') luego(Carta3D.dorso(p.id)); else if (p.t === 'mascota') d.append(bicho(p.id)); else if (p.t === 'marco') d.append(Comunidad.retrato(Identidad.heroe(), p.id));
    else if (p.t === 'tablero') d.append(imagen(`assets/ui/sala-${p.id}.webp`, 'sala-pa')); else if (p.t === 'titulo') d.append(Premios.chapa(p.id)); else if (p.t === 'victoria') d.append(Victoria.mini());
    else if (p.t === 'vale') luego(Carta3D.plana(miCarta(), 4, { v: 2 })); else if (p.t === 'borde') luego(Carta3D.plana(miCarta(), 4, { b: p.id })); return d;
  }

  /* ================= la sala: la alcantarilla en 3D, con Goo dentro ================= */
  let vez = 0, gente = [], G = null, goo = null, late = 0, otroRato = 0;
  function encuadra() {
    if (!viva || !G) return; const v = G.querySelector('.ventana-pa').getBoundingClientRect(), a = $('#lienzo').getBoundingClientRect().top; if (v.height < 30) return; const ancho = v.width / v.height > 2.2;
    Motor.encuadre({ x0: ancho ? -2.2 : -1.25, x1: ancho ? 2.2 : 1.25, z0: -.5, z1: .8, y1: 1.5, y0: 0 }, { x: v.left, y: v.top - a, w: v.width, h: v.height });
  }
  async function monta() {
    const n = ++vez; gente.forEach(f => Sala.quitar(f)); gente = []; Sala.figuras.clear(); limpiaSuelo(); limpiar(); Sala.pilas.forEach((p, i) => { p.n = 0; Sala.ponerCara(i); }); Sala.extra = null;
    Sala.hoguera({ f: 3, c: 2, color: [.62, .95, .84], tenue: .6 }); Sala.ambientar('inundada').catch(() => {}); encuadra();
    const g = await Sala.crearFigura({ heroe: 'goo', f: 3, c: 2, bando: 'yo', vida: 1, dano: 0, arm: 0, mas: { jefe: 'goo', nums: false, peana: false, esc: 1.9 } }); if (n !== vez || !viva) return Sala.quitar(g); goo = g; gente.push(g); calma(g); document.body.classList.add('sala-r');
    clearInterval(late); if (quieto()) setTimeout(() => { if (n === vez && viva) Motor.pausa = true; }, 1200); else late = setInterval(() => { if (!document.hidden && Math.random() < .5) hincha(false); }, 9000);
  }
  // en el Pase Goo respira despacio: a su ritmo de pelea cansaba
  const calma = g => { g.anim = Object.fromEntries(Object.entries(g.anim).map(([k, a]) => [k, { ...a, fps: a.fps * (k === 'reposo' ? .4 : .7) }])); };
  function hincha(son = true) { if (!goo || performance.now() < otroRato) return; otroRato = performance.now() + goo.poner('hincha') + 200; if (!son) return; Sonido.suena('gas', .6); if (!quieto()) Motor.estallido(goo.centro, ['#0c0c10', '#2a2a32', '#6a6a78'], 16, 7, 40); }
  function prende(si) {
    if (!si) { if (!viva) return; viva = false; vez++; clearInterval(late); para(); if (ojo) ojo.disconnect(); cierraVentana(); gente.forEach(f => Sala.quitar(f)); gente = []; goo = null; Sala.hoguera(null); document.body.classList.remove('sala-r'); Motor.calmo = false; Motor.pausa = true; return; }
    viva = true; if (!Motor.lienzo) return; Motor.pausa = false; Motor.calmo = matchMedia('(pointer:coarse)').matches; monta();
  }

  /* ================= la pantalla ================= */
  const parado = () => innerWidth <= 760 && innerHeight > innerWidth;
  function datosDe(p) { const n = nivel(p); return n < NIVELES ? { n, de: p - n * PASO, a: PASO } : { n, de: (p - NIVELES * PASO) % PASO_FIN, a: PASO_FIN }; }
  let barraVista = null;
  function info() {
    const c = G.querySelector('.info-pa'), d = mio(), q = datosDe(d ? d.puntos : 0), h = el('div', 'cab-pa'), b = el('div', 'tubo-p'), i = el('i'), bots = el('div', 'bots-pa'), li = listas().length, pr = porReclamar(), va = q.de / q.a;
    h.append(el('h4', '', 'Nivel ' + q.n), el('small', '', `${q.de} de ${q.a} puntos para ${q.n < NIVELES ? 'el nivel ' + (q.n + 1) : 'otro sobre'}`), ...(d ? [el('em', 'queda-i', dias(d.fin))] : [])); b.append(i); b.setAttribute('role', 'img'); b.setAttribute('aria-label', `${q.de} de ${q.a} puntos`);
    const antes = barraVista && barraVista.n === q.n ? barraVista.va : 0; i.style.transform = `scaleX(${antes})`; requestAnimationFrame(() => requestAnimationFrame(() => { i.style.transform = `scaleX(${va})`; })); barraVista = { n: q.n, va };
    const m = boton('', () => misiones(), li ? 'principal' : ''); m.append('Misiones'); if (li) m.append(el('b', 'cuenta-p', li)); const s = boton('', () => tienda(), !li && d && d.gratis ? 'principal' : ''); s.append('Sobres'); if (d && d.gratis) s.append(el('b', 'cuenta-p', 1));
    const r = boton(pr.length > 1 ? `Reclamar todo (${pr.length})` : 'Reclamar todo', () => reclama(porReclamar()), pr.length ? 'principal' : ''); r.disabled = !pr.length; if (!d) m.disabled = s.disabled = true; bots.append(m, s, r);
    const k = [h, b, bots]; if (d && d.vales && d.vales.length) { const v = boton(d.vales[0].oro ? 'Elige tu carta dorada' : 'Elige tu carta brillante', () => elige(mio().vales[0]), 'principal vale-pa'); bots.prepend(v); bots.classList.add('cuatro'); }
    if (!d) k.push(el('p', 'nota-p', hay() ? fallo || 'Buscando tu Pase…' : 'Entra con tu cuenta de la comunidad para ganar los premios. Es gratis.')); c.replaceChildren(...k);
  }
  // un nivel de la línea: su número en la tubería, el dibujo, el nombre y qué se puede hacer
  function ficha(n, d) {
    const p = premio(n), va = d ? nivel(d.puntos) : 0, ya = !!d && d.r.includes(n), listo = !!d && n <= va && !ya, e = el('li', 'nivel-p ' + (ya ? 'ya' : listo ? 'listo' : 'cerrado')), q = datosDe(d ? d.puntos : 0), nudo = el('span', 'nudo-p'), c = el('div', 'caja-n'), t = el('div', 'txt-n');
    e.dataset.n = n; e.dataset.t = p.t; if (n % 10 === 0) e.classList.add('grande'); e.style.setProperty('--va', n <= va ? 1 : n === va + 1 ? (q.de / q.a).toFixed(3) : 0); nudo.append(el('i'), el('b', '', n)); t.append(el('b', '', p.nom), el('small', '', p.como));
    c.append(dibujo(p, 64), t); if (listo) c.append(boton('Reclamar', () => reclama([n]), 'principal')); else c.append(el('span', 'est-n', ya ? 'Reclamado' : d && n === va + 1 ? `Faltan ${q.a - q.de}` : '')); if (!ya && !listo) c.lastChild.classList.add('candado'); e.append(nudo, c); return e;
  }
  let ojo = null; const mirar = (l, hijos) => { if (ojo) ojo.disconnect(); ojo = new IntersectionObserver(q => q.forEach(x => x.target.classList.toggle('lejos', !x.isIntersecting)), { root: l, rootMargin: '80px' }); hijos.forEach(h => ojo.observe(h)); };   // solo se mueven los premios que se ven
  function linea(mueve) {
    para(); const l = G.querySelector('.linea-p'), d = mio(), va = d ? nivel(d.puntos) : 0, tope = Math.max(NIVELES, va + 1), x = l.scrollLeft, y = l.scrollTop, pend = porReclamar(), de = va > NIVELES + 3 ? Math.max(1, Math.min(pend[0] || va, va - 2)) : 1, hijos = [];
    for (let n = 1; n <= tope; n++) if (n <= NIVELES || n >= de) hijos.push(ficha(n, d)); if (va < NIVELES) { const f = el('li', 'nivel-p fin-l'), c = el('div', 'caja-n'), t = el('div', 'txt-n'); t.append(el('b', '', 'Y después'), el('small', '', 'Un sobre de Goo cada 200 puntos, sin límite.')); c.append(sobre('goo'), t); f.append(el('span', 'nudo-p mas'), c); hijos.push(f); } l.replaceChildren(...hijos); mirar(l, hijos);
    if (!mueve) { l.scrollLeft = x; l.scrollTop = y; return; } const a = l.querySelector(`[data-n="${Math.min(tope, pend[0] || va + 1)}"]`); if (a) requestAnimationFrame(() => { l.scrollLeft = a.offsetLeft - l.clientWidth / 2 + a.offsetWidth / 2; l.scrollTop = a.offsetTop - l.clientHeight / 3; flechas(); });
  }
  function flechas() { const l = G && G.querySelector('.linea-p'); if (!l) return; G.querySelector('.ant').hidden = l.scrollLeft < 8; G.querySelector('.sig').hidden = l.scrollLeft > l.scrollWidth - l.clientWidth - 8; }
  function pintaTodo() {
    const S = $('#p-pase'), c = el('header', 'cab-p'), d = mio(), v = el('div', 'ventana-pa'), a = el('div', 'arriba-p'), p = el('section', 'panel caja-c lin-c'), l = el('ol', 'linea-p'), va = k => l.scrollBy({ left: k * l.clientWidth * .8, behavior: quieto() ? 'auto' : 'smooth' }), an = boton('', () => va(-1), 'hojea ant'), si = boton('', () => va(1), 'hojea sig'); G = el('div', 'pase-g');
    c.append(boton('Volver', () => Menu.ir('inicio'), 'vuelve'), el('h2', '', 'Expedición 1: Goo'), el('small', 'queda-p', d ? dias(d.fin) : '')); v.onclick = () => hincha(); v.title = ''; a.append(v, el('div', 'panel caja-c info-pa')); an.setAttribute('aria-label', 'Niveles anteriores'); si.setAttribute('aria-label', 'Más niveles');
    l.onscroll = flechas; l.addEventListener('wheel', e => { if (parado() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); l.scrollLeft += e.deltaY; }, { passive: false });
    p.append(an, si, l, el('p', 'nota-p pie-pa', d && !d.activo ? 'La expedición terminó. Lo que no reclamaste también está en tu buzón.' : `${parado() ? '' : 'Desliza para ver los 30 niveles. '}Nada se reclama solo: lo que olvides llega al buzón.`)); G.append(a, p); S.replaceChildren(c, G); info(); linea(true); requestAnimationFrame(flechas);
  }
  function repinta(mueve) { if (!viva || !G || !G.isConnected) return; info(); linea(mueve); requestAnimationFrame(flechas); }
  function abre() { const p = D_.copia() && mio() ? mio().puntos : -1; barraVista = null; pintaTodo(); prende(true); for (const m of [320, 800]) setTimeout(encuadra, m); /* la página entra deslizándose: se vuelve a medir al llegar */ fresco().then(() => { if (!viva) return; const d = mio(); if (p < 0 || !d || d.puntos !== p) pintaTodo(); else repinta(); encuadra(); }); }

  /* ================= ventanas encima: misiones, sobres, elegir carta y lo reclamado ================= */
  function ventana(titulo, clase) { let v = $('#pase-v'); if (!v) { v = el('div'); v.id = 'pase-v'; v.hidden = true; v.onclick = e => { if (e.target === v) cierraVentana(); }; document.body.append(v); } const p = el('div', 'panel caja-c ' + clase), h = el('div', 'tit-v'), x = boton('', cierraVentana, 'equis-v'); x.setAttribute('aria-label', 'Cerrar'); h.append(el('h3', '', titulo), x); p.append(h); p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', titulo); v.replaceChildren(p); v.hidden = false; return p; }
  let animV = []; function cierraVentana() { const v = $('#pase-v'); if (v && !v.hidden) { v.hidden = true; v.replaceChildren(); animV.forEach(f => f()); animV = []; } }
  const abierta = () => { const v = $('#pase-v'); return !!v && !v.hidden || abriendo; };
  // los dibujos de una ventana se paran al cerrarla, no al repintar la línea
  const enVentana = f => { const a = anim; anim = []; const r = f(); animV.push(...anim.splice(0)); anim = a; return r; };
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('#pase-v') && !$('#pase-v').hidden && !Pregunta.abierta) { e.stopImmediatePropagation(); cierraVentana(); } }, true);

  let ocupado = false; const uno = async f => { if (ocupado) return; ocupado = true; try { return await f(); } catch (e) { console.warn(e); no(e); } finally { ocupado = false; } };
  const DIA = ['Hoy', 'Ayer', 'Anteayer'];
  function misiones() {
    const d = mio(); if (!d) return; const p = ventana('Misiones', 'mis-v'), l = el('div', 'lista-v');
    if (!d.activo) l.append(el('p', 'nota-p', 'La expedición terminó. Lo que dejaste hecho ya se sumó solo.'));
    for (let j = 0; j < D_.GUARDA; j++) { const dia = D_.dia(-j), ms = d.mis.filter(m => m.d === dia); if (!ms.length) continue; l.append(el('h4', 'dia-v', DIA[j] + (j === 2 ? ': último día para hacerlas' : ''))); for (const m of ms) l.append(mision(m, d)); }
    const o = el('div', 'otras-v'); for (const [n, t] of [['+20', 'Gana una partida en línea'], ['+10', 'Pierde una partida en línea'], ['+20', 'Cosecha una Flor estelar en tu refugio (3 al día)']]) { const f = el('p'); f.append(el('b', '', n), t); o.append(f); } if (d.activo) l.append(el('h4', 'dia-v', 'También dan puntos'), o, el('p', 'nota-p', 'Las misiones cuentan jugando contra personas o contra bots. Se guardan 3 días.')); p.append(l);
  }
  function mision(m, d) {
    const f = el('div', 'mision-p' + (m.c ? ' ya' : m.v >= m.n ? ' listo' : '')), t = el('div'), b = el('div', 'barra-mi'), i = el('i'); i.style.width = m.v / m.n * 100 + '%'; b.append(i, el('span', '', `${m.v} de ${m.n}`)); t.append(el('b', '', D_.texto(m.k)), b); f.append(el('span', 'vale-m', '+' + D_.VALE_MISION), t);
    if (m.c) f.append(el('span', 'hecha-m', 'Hecha')); else if (m.v >= m.n) f.append(boton('Reclamar', () => uno(async () => { const r = await rpc('relics_pase_cobra', { p_dia: m.d, p_i: m.i }); if (!r) await fresco(); else { toma(r); Sonido.suena('logro', .8); } repinta(true); misiones(); }), 'principal'));
    else if (d.cambio) f.append(boton('Cambiar', async () => { if (await Pregunta.abre({ titulo: '¿Cambiar esta misión?', texto: 'Te damos otra parecida. Solo puedes cambiar una al día.', si: 'Cambiar', no: 'Dejarla' })) uno(async () => { const r = await rpc('relics_pase_cambia', { p_dia: m.d, p_i: m.i }); if (!r) await fresco(); else { toma(r); Sonido.suena('carta-pasar'); } repinta(); misiones(); }); })); return f;
  }

  /* ----- reclamar ----- */
  async function reclama(l) {
    if (!l.length) return false; return uno(async () => {
      const r = await Monedero.paga(() => rpc('relics_pase_reclama', { p_niveles: l }), EN_CASA()); if (!r) { await fresco(); repinta(); return false; } toma(r); repinta(); Estilo.punto(); Sonido.suena('logro', .8);
      const ya = r.dado || [], ps = ya.map(premio); if (ps.some(p => p.id === 'mini-goo')) { const g = () => { const q = dibujo(premio(30), 200); return q.firstChild; }; enVentana(() => Entrega.abre({ titulo: '¡Terminaste la expedición!', sub: 'Llegaste al nivel 30', sala: 'inundada', premios: [{ tipo: 'Mascota', nombre: 'Mini Goo', como: 'Te espera en tu refugio.', dib: g(), chico: g() }] })); if (ps.length === 1) return true; }
      if (viva || ps.length) ganado(ps); return true;
    });
  }
  // qué se puede hacer con un premio recién reclamado: [texto, función]
  function usar(p) {
    const pone = (k, j) => ['Ponérmelo', () => { if (Premios.usa()[k] !== j) Premios.pon(k, j); Sonido.suena('carta-soltar'); cierraVentana(); }];
    return p.t === 'sobre' ? ['Ver en mi inventario', () => { cierraVentana(); Estilo.abreEn('sobres'); }] : p.t === 'vale' ? ['Elegir carta', () => elige((mio().vales || []).find(v => v.oro) || mio().vales[0])] : p.t === 'dorso' ? pone('d', p.id) : p.t === 'borde' ? pone('b', p.id) : p.t === 'titulo' ? pone('t', p.id) : p.t === 'victoria' ? pone('v', p.id)
      : p.t === 'marco' ? ['Ponérmelo', () => { pon('relics.marco', p.id); Sonido.suena('carta-soltar'); cierraVentana(); }] : p.t === 'tablero' ? ['Usar este mapa', () => { localStorage.setItem('relics.bioma', p.id); Sonido.suena('carta-soltar'); cierraVentana(); }] : p.t === 'sticker' ? ['Ponerlo en mis stickers', () => { cierraVentana(); Estilo.abreEn('emotes'); }] : null;
  }
  function ganado(ps) {
    const v = ventana(ps.length > 1 ? `Reclamaste ${ps.length} premios` : '¡Premio reclamado!', 'gan-v' + (ps.length > 1 ? ' muchos' : '')), l = el('div', 'ganado-v'), bots = el('div', 'bots-v'); enVentana(() => { for (const p of ps) { const q = el('div', 'gana-p'), t = el('div'); t.append(el('b', '', p.nom), el('small', '', p.como)); q.append(dibujo(p, ps.length > 1 ? 56 : 120), t); l.append(q); } }); v.append(l);
    if (!quieto()) [...l.children].forEach((e, i) => e.animate([{ opacity: 0, scale: '.5' }, { opacity: 1, scale: '1.06', offset: .7 }, { opacity: 1, scale: '1' }], { duration: 300, delay: Math.min(i, 10) * 50, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' }));
    const u = ps.length === 1 ? usar(ps[0]) : ps.some(p => p.t === 'sobre') ? ['Ver en mi inventario', () => { cierraVentana(); Estilo.abreEn('sobres'); }] : null; if (u) bots.append(boton(u[0], u[1], 'principal')); bots.append(boton(u ? 'Ahora no' : '¡Genial!', cierraVentana, u ? '' : 'principal')); v.append(bots); bots.firstChild.focus({ preventScroll: true });
  }

  /* ================= sobres ================= */
  const rocio = () => ElRefugio.rocio(), cuantas = () => Object.keys((mio() || {}).brillos || {}).length;
  const NOM = { goo: 'Goo', ...TIPOS }, trae = t => t === 'goo' ? '3 de cualquier tipo' : `3 de ${TIPOS[t].toLowerCase()}`, guardados = () => { const s = (mio() || {}).sobres || {}; return ['goo', ...Object.keys(TIPOS)].filter(t => s[t] > 0).map(t => [t, s[t]]); }, totalS = () => guardados().reduce((a, q) => a + q[1], 0);
  const CERRADO = 'Se guardan hasta que termine la beta: ahora todos tienen todas las cartas.';
  // un sobre en la estantería: dibujo, nombre, cuántos llevas y su botón. Lo usan la tienda y el Inventario
  function enEstante(t, sub, b, n) { const f = el('div', 'sobre-p'), i = boton('', () => b && b.click(), 'foto-s'); i.append(sobre(t)); i.setAttribute('aria-label', NOM[t]); i.tabIndex = -1; if (n) i.append(el('b', 'cuantos-s', 'x' + n)); f.append(i, el('b', '', NOM[t]), el('small', '', sub)); if (b) f.append(b); return f; }
  function tienda() {
    const d = mio(); if (!d) return; const p = ventana('Sobres', 'sob-v'), g = el('div', 'estante-p'), r = rocio(), cab = el('div', 'cab-s'), x = el('span', 'rocio-r'), tot = totalS(), s = d.sobres || {}; x.append(el('i', 'rocio-b'), el('b', '', r || 0));
    cab.append(el('p', 'nota-p', (d.gratis ? 'El primero es gratis. ' : '') + (d.abren ? 'Cada uno trae 3 cartas. Cada carta puede salir brillante (10 %) o dorada (5 %); juegan igual que las normales.' : 'Cada uno traerá 3 cartas. ' + CERRADO)), x);
    const bg = boton('Se gana en el Pase', () => {}); bg.disabled = true; g.append(enEstante('goo', trae('goo'), bg, s.goo));
    for (const t in TIPOS) { const b = boton('', () => compra(t), d.gratis ? 'principal' : ''); if (d.gratis) b.append('Gratis'); else { b.append(el('i', 'rocio-b'), String(d.precio)); if ((r || 0) < d.precio) b.classList.add('caro'); } g.append(enEstante(t, trae(t), b, s[t])); }
    cab.append(boton(`Mi inventario${tot ? ` (${tot})` : ''}`, () => { cierraVentana(); Estilo.abreEn('sobres'); }, 'mio-s')); p.append(cab, g);
  }
  // conseguir uno: se paga y va al Inventario
  async function compra(t) {
    const d = mio(); if (!d || ocupado || abriendo || !TIPOS[t]) return; const paga = !d.gratis;
    if (paga && (rocio() || 0) < d.precio) { Sonido.suena('error'); return Comunidad.aviso(`Te faltan ${d.precio - (rocio() || 0)} de rocío. Se gana jugando y en tu refugio.`); }
    if (paga && !await Pregunta.abre({ titulo: `¿Guardar un sobre de ${TIPOS[t].toLowerCase()}?`, texto: `Cuesta ${d.precio} de rocío y te quedarán ${(rocio() || 0) - d.precio}.${d.abren ? '' : ' Todavía no se puede abrir: se queda en tu Inventario.'}`, si: 'Guardar', no: 'Ahora no' })) return;
    await uno(async () => {
      const r = await Monedero.paga(() => rpc('relics_sobre_guarda', { p_tipo: t }), EN_CASA()); if (!r || r.porque) { Sonido.suena('error'); Comunidad.aviso(!r ? 'Entra con tu cuenta para guardar sobres.' : 'No te alcanza el rocío.'); await fresco(); repinta(); return; }
      toma(r); ElRefugio.pinta(); repinta(); Sonido.suena('carta-mostrar'); tienda(); Comunidad.aviso(`Sobre de ${TIPOS[t].toLowerCase()} guardado en tu Inventario.`); const i = $(`#pase-v .sobre-p:nth-child(${Object.keys(TIPOS).indexOf(t) + 2}) .sobre-i`); if (i && !quieto()) i.animate([{ translate: '0 0' }, { translate: '0 -18px', rotate: '-4deg', offset: .4 }, { translate: '0 0' }], { duration: 380, easing: 'ease-out' });
    });
  }
  // abrir uno guardado. Cerrado hasta que la base diga que ya se puede (ajuste sobres_abren)
  async function abrir(t) {
    const d = mio(); if (!d || ocupado || abriendo) return; if (!d.abren) { Sonido.suena('error'); const n = $('#e-nota'); if (n && n.textContent === CERRADO) return void n.animate([{ color: '#ffe44a', scale: '1.06' }, {}], { duration: 700, easing: 'ease-out' }); return Comunidad.aviso(CERRADO); }
    await uno(async () => { const r = await rpc('relics_sobre_abre', { p_tipo: t }); if (!r || r.porque) { Sonido.suena('error'); Comunidad.aviso(!r ? 'Entra con tu cuenta para abrir sobres.' : r.porque === 'completo' ? 'Ya tienes todas las cartas en dorado.' : r.porque === 'cerrado' ? CERRADO : 'No te quedan de esos.'); await fresco(); return Estilo.repinta(); } toma(r); await abreSobre(t, r.cartas); });
  }

  /* ----- abrir un sobre: se rasga con el dedo, salen las 3 juntas y se voltean de una en una ----- */
  let abriendo = false;
  async function abreSobre(t, cs) {
    abriendo = true; const poco = quieto(), e = el('div'); e.id = 'sobre'; const pista = el('p', 'pista-s', 'Desliza por arriba para abrirlo'), mesa = el('div', 'mesa-s'), fin = el('div', 'bots-s'), cv = el('canvas', 'chispas-s'), luz = el('i', 'luz-so'), s = el('div', 'sobre-g'), tapa = imagen(`assets/pase/sobre-${t}.png`, 'tapa'), cuerpo = imagen(`assets/pase/sobre-${t}.png`, 'cuerpo'), fondo = el('i', 'fondo-so'), filo = el('i', 'filo-so');
    fondo.style.backgroundImage = 'url(assets/ui/sala-inundada.webp)'; s.append(cuerpo, tapa, filo); e.append(fondo, el('i', 'velo-so'), cv, mesa, s, luz, pista, fin); document.body.append(e); const fx = Epico.lluvia(cv), esta = () => e.isConnected, traje = c => { const a = Premios.usa(); return { b: a.b, d: a.d, v: c.v }; };
    const ancho = () => { const w = innerWidth, h = innerHeight; return w > h ? Math.min(h <= 480 ? 124 : 190, (w - 90) / 3 - 12, (h - (h <= 480 ? 110 : 210)) * .6) : Math.min((w - 48) / 3, (h - 250) / 2 * .6, 170); };
    const W = Math.floor(ancho()), cartas = Promise.all(cs.map(async x => { const c = await Carta3D.crear(POR[x.c], W, traje(x)); c.voltear(true); return c; }));
    if (!poco) s.animate([{ translate: '0 60vh', rotate: '-6deg' }, { translate: '0 -14px', rotate: '2deg', offset: .75 }, { translate: '0 0', rotate: '0deg' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.3,1)' }); Sonido.suena('carta-mostrar');
    // 1. rasgar: el dedo cruza el borde de arriba. Un toque o Enter también vale
    await new Promise(ok => {
      let x0 = null, k = 0, hecho = false; const pone = v => { k = lim(v, 0, 1); s.style.setProperty('--k', k); }, ya = async () => { if (hecho) return; hecho = true; e.onpointerdown = e.onpointermove = e.onpointerup = e.onpointercancel = null; removeEventListener('keydown', tecla); const de = k, t0 = performance.now(); if (!poco) await new Promise(r => (function paso() { const q = Math.min(1, (performance.now() - t0) / 190); pone(de + (1 - de) * q); q < 1 ? requestAnimationFrame(paso) : r(); })()); pone(1); ok(); };
      const tecla = v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); ya(); } }; addEventListener('keydown', tecla); let sono = 0;
      e.onpointerdown = v => { x0 = v.clientX; try { e.setPointerCapture(v.pointerId); } catch { /* ya soltó */ } }; e.onpointermove = v => { if (x0 == null) return; const q = Math.abs(v.clientX - x0) / (s.clientWidth * .85); if (q > k) { pone(q); if (k - sono > .2) { sono = k; Sonido.suena('carta-pasar', .8); } } if (k >= .8) ya(); };
      e.onpointerup = v => { if (x0 == null) return; const d = Math.abs(v.clientX - x0); x0 = null; if (d < 9 || k > .5) ya(); else { pone(0); sono = 0; } }; e.onpointercancel = () => { x0 = null; if (!hecho) pone(0); };
    });
    if (!esta()) return; pista.textContent = ''; Sonido.suena('choque', .7); Sonido.suena('gloria', .5); if (!poco) { luz.animate([{ opacity: .75 }, { opacity: 0 }], { duration: 420 }); fx.chispas(.5, .4, 90, ['#ffffff', '#ffe08a', '#8ff0ff', '#ff8fd0'], 190); tapa.animate([{ opacity: 1 }, { opacity: 0, translate: '50% -160%', rotate: '40deg' }], { duration: 420, fill: 'forwards', easing: 'ease-out' }); } else tapa.style.opacity = 0;
    // 2. las tres salen juntas del sobre y se reparten
    const l = await cartas; if (!esta()) return; mesa.append(...l); const centro = s.getBoundingClientRect(), cx = centro.left + centro.width / 2, cy = centro.top + centro.height / 2; l.forEach((c, i) => { c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', `Carta ${i + 1}, tapada`); });
    if (poco) s.remove(); else {
      const sitios = l.map(c => { const r = c.getBoundingClientRect(); return [cx - r.left - r.width / 2, cy - r.top - r.height / 2]; }), junta = (i, y) => `translate(${sitios[i][0] + (i - 1) * 3}px,${sitios[i][1] + y}px) rotate(${(i - 1) * 1.2}deg)`, alto = centro.height * .55;
      mesa.style.zIndex = 0; await Promise.all(l.map((c, i) => c.animate([{ transform: junta(i, 20) }, { transform: junta(i, -alto) }], { duration: 430, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'forwards' }).finished)); if (!esta()) return; Sonido.suena('carta-tomar'); mesa.style.zIndex = 2;
      s.animate([{ translate: '0 0', opacity: 1 }, { translate: '0 90vh', rotate: '8deg', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
      await Promise.all(l.map((c, i) => espera(i * 70).then(() => { Sonido.suena('carta-soltar', .6); return c.animate([{ transform: junta(i, -alto) }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'forwards' }).finished; }))); if (!esta()) return; l.forEach(c => c.getAnimations().forEach(a => a.cancel())); s.remove();
    }
    // 3. voltearlas
    pista.textContent = 'Toca cada carta para voltearla'; let faltan = l.length; const todas = boton('Voltear todas', async () => { todas.disabled = true; for (const c of l) if (c.classList.contains('dorso')) { c.click(); await espera(poco ? 0 : 190); } }); fin.append(todas);
    const acaba = new Promise(ok => l.forEach((c, i) => {
      const x = cs[i], q = POR[x.c]; c.onkeydown = v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); c.click(); } };
      c.onclick = () => {
        if (!c.classList.contains('dorso')) return; c.classList.add('gira'); c.voltear(false); c.setAttribute('aria-label', q.nombre + (x.v === 2 ? ', dorada' : x.v ? ', brillante' : '')); const oro = x.v === 2, raro = Carta3D.NIVEL[q.rareza] >= 2; Sonido.suena('carta-pasar');
        setTimeout(() => { if (!esta()) return; const r = c.getBoundingClientRect(), X = (r.left + r.width / 2) / innerWidth, Y = (r.top + r.height / 2) / innerHeight; c.classList.add('vista'); if (oro) c.classList.add('de-oro'); Sonido.suena(oro ? 'gloria' : raro ? 'logro' : 'oro', oro ? .9 : .6); if (!poco) fx.chispas(X, Y, oro ? 90 : raro ? 40 : 18, oro ? ['#fff6c0', '#ffd84a', '#ff9d2a'] : ['#ffffff', '#8ff0ff', '#ff8fd0', '#b0ff9a'], oro ? 200 : 110); const t = el('small', 'nom-so', oro ? '¡Dorada!' : q.nombre); c.append(t); }, poco ? 0 : 300);
        if (!--faltan) setTimeout(ok, poco ? 100 : 900);
      };
    }));
    await acaba; if (!esta()) return; const otro = (mio().sobres || {})[t] || 0; pista.textContent = cs.some(c => c.v === 2) ? '¡Te salió una dorada!' : 'Ya puedes jugar con ellas'; fin.replaceChildren();
    await new Promise(ok => { const sal = f => { fx.para(); e.remove(); abriendo = false; ok(); if (f) setTimeout(f, 0); }; fin.append(boton('Listo', () => sal(() => { repinta(); Estilo.repinta(); }), 'principal')); if (otro) fin.append(boton(`Abrir otro (${otro})`, () => sal(() => abrir(t)))); fin.firstChild.focus({ preventScroll: true }); });
  }

  /* ----- elegir una carta con un vale ----- */
  let filtro = 'criatura';
  function elige(v) {
    if (!v) return; const d = mio(), n = v.oro ? 2 : 1, p = ventana(v.oro ? 'Elige tu carta dorada' : 'Elige tu carta brillante', 'eli-v'), tabs = el('div', 'tabs-e'), g = el('div', 'cartas-e');
    for (const t in TIPOS) { const b = boton(TIPOS[t], () => { filtro = t; Sonido.suena('boton'); elige(v); }); b.setAttribute('aria-pressed', t === filtro); tabs.append(b); } p.append(el('p', 'nota-p', v.de.startsWith('pase') ? 'Nivel 25 del Pase. Se verá dorada en tus mazos y tu rival también la verá.' : 'Premio de Ranked. Se verá brillante en tus mazos y tu rival también la verá.'), tabs, g);
    const ojo = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { ojo.unobserve(x.target); const c = POR[x.target.dataset.c]; Carta3D.plana(c, 4, { b: Premios.usa().b, v: n }).then(o => x.target.prepend(pinta(o))).catch(() => {}); } }, { root: g, rootMargin: '200px' }); animV.push(() => ojo.disconnect());
    for (const c of CARTAS.filter(c => c.tipo === filtro).sort((a, b) => a.costo - b.costo)) { const ya = (d.brillos[c.id] || 0) >= n, b = boton('', () => escoge(v, c), 'carta-el'); b.dataset.c = c.id; b.disabled = ya; b.setAttribute('aria-label', c.nombre); if (ya) b.append(el('small', '', 'Ya la tienes')); g.append(b); ojo.observe(b); }
  }
  async function escoge(v, c) {
    if (!await Pregunta.abre({ titulo: c.nombre, texto: `¿Quieres esta carta ${v.oro ? 'dorada' : 'brillante'}? No se puede cambiar después.`, si: 'Sí, esta', no: 'Ver otras', carta: c })) return;
    uno(async () => { const r = await rpc('relics_brillo_elige', { p_de: v.de, p_carta: c.id }); if (!r) { await fresco(); cierraVentana(); return repinta(); } toma(r); repinta(); Sonido.suena('gloria', .7); const w = ventana(v.oro ? '¡Ya es dorada!' : '¡Ya brilla!', 'gan-v'), q = await Carta3D.crear(c, Math.min(200, innerHeight * .34), { b: Premios.usa().b, v: v.oro ? 2 : 1 }), b = el('div', 'bots-v'), caja = el('div', 'luce-v'); caja.append(q); b.append(boton('¡Genial!', cierraVentana, 'principal')); w.append(caja, el('p', 'nota-p', `${c.nombre} sale así en tus mazos. Puedes quitarlo en Inventario, Brillantes.`), b); });
  }

  /* ================= después de la partida ================= */
  // q: lo mismo que reciben los logros. Solo cuentan partidas contra personas y contra bots
  function partida(q) {
    if (q.modo !== 'red' && q.modo !== 'bot') return; const antes = new Set(listas().map(m => m.d + m.i)), en = P_();
    if (q.turnos >= 3) D_.suma('juega'); if (q.gana) D_.suma('gana'); D_.suma('dano', q.est.dano); D_.suma('bajas', q.est.bajas); const por = {}; for (const a of q.acc || []) if (a && a.t === 'jugar' && POR[a.c]) { const t = POR[a.c].tipo; por[t] = (por[t] || 0) + 1; D_.suma('cartas'); } for (const t in por) D_.suma(t, por[t]);
    if (!hay()) return; const p0 = (mio() || {}).puntos; if (EN_CASA() && q.modo === 'red' && !EN_WEB) Local('relics_punto', { n: q.gana ? 20 : 10 });
    let n = 0; (async function mira() { await fresco(); if (P_() !== en) return; const d = mio(), l = []; if (!d || !d.activo) return; if (q.modo === 'red' && p0 != null && d.puntos > p0) l.push(`+${d.puntos - p0} puntos del Pase`); for (const m of listas()) if (!antes.has(m.d + m.i)) l.push(`Misión lista: ${D_.texto(m.k)}`); if (l.length) chapa(l); if (q.modo === 'red' && !(d.puntos > p0) && n++ < 8) setTimeout(mira, 4000); })();
  }
  const P_ = () => P.semilla;   // qué partida es: si ya empezó otra, el aviso no sale
  function chapa(l) { const f = $('#final .centro'); if (!f || !$('#final').classList.contains('ve')) return; let c = f.querySelector('.chapa-pa'); if (!c) { c = el('div', 'chapa-pa'); f.insertBefore(c, f.querySelector('.datos')); } c.replaceChildren(el('i', 'goo-chico'), ...l.slice(0, 3).map(t => el('span', '', t))); }
  const quitaChapa = () => { const c = $('#final .chapa-pa'); if (c) c.remove(); };

  function iniciar() { luce(); setTimeout(fresco, 3000); setInterval(() => { if (!document.hidden && document.body.classList.contains('en-menu') && !viva && !ElRefugio.abierto) fresco(); }, 180000); }
  return { iniciar, abre, prende, encuadra, fresco, partida, quitaChapa, reclama, olvidados, porReclamar, mio, hay, dibujo, tienda, elige, abrir, guardados, totalS, enEstante, trae, CERRADO, TIPOS, get activa() { return viva; }, get abierta() { return abierta(); }, falso: Local };
})();
