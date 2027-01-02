/* Ranked: MMR, rangos con estrellas, temporada, premios y la animación de después de cada partida.
   Las cuentas las hace la base (datos/supabase-ranked.sql); aquí se repiten solo para dibujar. Si cambia un número, cambiarlo en los dos sitios.
   Estrella r, de 0 a 38: Alcantarilla tiene 3 (0-2), Prisión 5 (3-7), Cavernas, Ciudad e Infierno 10 cada una (8-37) y Vacío es la 38.
   Se gana al llegar a 950 + 50 r y se pierde 10 puntos por debajo.
   Verla sin servidor: ?muestra (gente inventada). Ver la animación: ?local&subida=1240,1268 (MMR de antes y de ahora) */
const Ranked = (() => {
  const $ = s => document.querySelector(s), L = localStorage, el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const lee = (k, si) => { try { return JSON.parse(L.getItem(k)) ?? si; } catch { return si; } }, pon = (k, v) => { try { L.setItem(k, JSON.stringify(v)); } catch { /* sin sitio */ } };
  const boton = (t, f, c = '') => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; }, lim = (v, a, b) => Math.max(a, Math.min(b, v)), espera = ms => new Promise(r => setTimeout(r, ms));
  const quieto = () => document.body.dataset.calidad === 'baja' || matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- rangos ---------- */
  const TOPE = 38, PRIMERA = [0, 3, 8, 18, 28, 38], CERCA = 100, AMPLIA = 20000, ROCIO = [100, 200, 300, 450, 600, 800];
  // k: nombre en el juego; sala: su bioma; col: color, sombra y brillo; gente: quién la guarda; luz y tenue: la luz de la medalla y lo oscuro del resto
  const Z = [
    { k: 'sewers', n: 'Alcantarilla', sala: 'sewers', col: ['#7fd06a', '#14281a', '#d9ffb0'], gente: ['gnoll-explorador', 'cangrejo'], luz: [.5, .95, .4] },
    { k: 'prison', n: 'Prisión', sala: 'prison', col: ['#f0a04a', '#2c1a10', '#ffe2b0'], gente: ['esqueleto', 'guardia-de-prision'], luz: [1, .66, .34] },
    { k: 'caves', n: 'Cavernas', sala: 'caves', col: ['#5ccdf0', '#10262e', '#d2f6ff'], gente: ['gnoll-geomante', 'dm200'], luz: [.4, .84, 1] },
    { k: 'city', n: 'Ciudad enana', sala: 'city', col: ['#ffcf4a', '#2c200c', '#fff2b8'], gente: ['enano-mago', 'golem'], luz: [1, .8, .36] },
    { k: 'halls', n: 'Infierno', sala: 'halls', col: ['#ff6236', '#300c0a', '#ffc9a0'], gente: ['ojo-demoniaco', 'sucubo'], luz: [1, .36, .2] },
    { k: 'vacio', n: 'Vacío', sala: 'halls', col: ['#b070ff', '#1c0c34', '#ead2ff'], gente: ['espectro-infernal', 'invocador-demoniaco'], luz: [.7, .36, 1], tono: [.62, .5, 1.15] }];
  const sube = r => r ? 950 + 50 * r : 0, zona = r => { let z = 5; while (z && r < PRIMERA[z]) z--; return z; }, estrellas = r => r - PRIMERA[zona(r)] + 1, ultima = z => z >= 5 ? TOPE : PRIMERA[z + 1] - 1;
  function estrella(m, r) { while (r < TOPE && m >= sube(r + 1)) r++; while (r > 0 && m < sube(r) - 10) r--; return r; }
  // por dónde va la barra, entre esta estrella y la siguiente
  const tramo = r => r >= TOPE ? null : [r ? sube(r) : 900, sube(r + 1)], llena = (m, r) => { const t = tramo(r); return t ? lim((m - t[0]) / (t[1] - t[0]), 0, 1) : 1; };
  const nombre = r => r >= TOPE ? Z[5].n : Z[zona(r)].n + ' ' + '★'.repeat(estrellas(r)), dice = r => r >= TOPE ? Z[5].n : `${Z[zona(r)].n}, ${estrellas(r)} ${estrellas(r) === 1 ? 'estrella' : 'estrellas'}`;
  const mes = () => { const d = new Date(Date.now() - 5 * 36e5); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); };   // hora de Lima, como la base
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], deMes = t => { const [a, m] = String(t).split('-'); return (MESES[m - 1] || '') + (a * 12 + +m > mes().split('-').reduce((y, n, i) => i ? y + +n : n * 12, 0) - 12 ? '' : ` de ${a}`); };
  // lo que llega de otros: números de verdad o nada. Si es de un mes pasado, se acerca a 1000 como lo hará la base
  function limpio(x) {
    if (!x || typeof x !== 'object' || !Number.isFinite(x.m) || !/^\d{4}-\d\d$/.test(x.t)) return null; let m = lim(Math.round(x.m), 0, 9999), t = x.t, r = lim(x.r | 0, 0, TOPE), y = lim(x.x | 0, 0, TOPE), v = 0; const h = mes();
    while (t < h && v++ < 60) { m = Math.round(1000 + (m - 1000) / 2); const [a, n] = t.split('-').map(Number); t = n === 12 ? a + 1 + '-01' : a + '-' + String(n + 1).padStart(2, '0'); } if (v) y = r = estrella(m, m < 1000 ? 0 : 1); r = estrella(m, r); return { t, m, r, x: Math.max(r, y) };
  }

  /* ---------- lo mío ---------- */
  const quien = () => (Acceso.usuario() || {}).id || (window.RELICS_CLAVE || 'muestra'), hay = () => Comunidad.hay();
  let D = null, fallo = '', T = null, falloT = '', pidiendo = null;
  const guardado = () => { const g = lee('relics.ranked', null); return g && g.u === quien() ? g.d : null; };
  const mio = () => hay() ? limpio(D || guardado()) : null, juega = d => !!d && (d.total > 0 || d.p > 0);
  function fresco() {
    if (!hay()) return Promise.resolve(); if (pidiendo) return pidiendo;
    return pidiendo = (async () => { try { const d = await Comunidad.rpc('relics_ranked_yo'); if (d && Number.isFinite(d.m)) { D = d; fallo = ''; if (Number.isFinite(d.castigo)) castiga(d.castigo); pon('relics.ranked', { u: quien(), d: { t: d.t, m: d.m, r: d.r, x: d.x, total: d.total, p: d.p, verificado: d.verificado } }); } else fallo = 'Ranked todavía no está disponible.'; } catch (e) { fallo = e && e.estado === 404 ? 'Ranked llega con la próxima actualización.' : 'No se pudo leer tu rango. Prueba dentro de un rato.'; } finally { pidiendo = null; } luce(); })();
  }
  const cobrados = () => D && Array.isArray(D.premios) ? D.premios.filter(p => p.cobrado) : [];
  const porCobrar = () => D && Array.isArray(D.premios) ? D.premios.filter(p => !p.cobrado) : [];
  // el botón del inicio y el de Jugar enseñan la medalla de ahora
  function luce() {
    const m = mio(), r = m ? m.r : 1, con = m && juega(D || guardado()); for (const i of document.querySelectorAll('.medalla-b')) { const s = `assets/ui/medallas/${zona(r)}${estrellas(r)}.png`; if (!i.src.endsWith(s)) i.src = s; }
    const e = $('.lados [data-ir=ranked] em'), p = porCobrar().length; if (e) { e.textContent = p ? '¡Premio!' : con ? m.m : ''; e.classList.toggle('ya', !!p); }
    const j = $('#b-ranked-j small'); if (j) j.textContent = con ? `${nombre(r)} · ${m.m} MMR` : hay() ? 'Gana estrellas y sube de rango' : 'Necesita tu cuenta de la comunidad';
  }
  // 1 h sin Ranked por rendirse o dejarse ganar. s: segundos que faltan
  const CASTIGO = 'relics.ranked.castigo';
  function castiga(s) { pon(CASTIGO, s > 0 ? { u: quien(), h: Date.now() + s * 1000 } : null); }
  const castigado = () => { const c = lee(CASTIGO, null); return c && c.u === quien() ? Math.max(0, Math.min(3600, Math.ceil((c.h - Date.now()) / 1000))) : 0; };
  // mientras no haya jugado su partida de prueba, no cuenta
  const verificado = () => { const d = D || guardado(); return !d || d.verificado !== false; };
  // por qué no se puede buscar; vacío si sí
  const impide = () => !hay() ? 'Para jugar Ranked entra con tu cuenta de la comunidad: ahí se guarda tu rango.' : castigado() ? `Te rendiste o te dejaste ganar. Vuelves a Ranked en ${Math.ceil(castigado() / 60)} min.` : fallo && !D ? fallo : '', ficha = () => { const m = mio() || { m: 1000, r: 1 }; return [m.m, m.r, verificado() ? 1 : 0]; };
  // a quién busca Ranked se le avisa solo a quien puede jugarla y está cerca, o a todos si lleva 20 s
  const sirve = g => { const f = fichaDe(g.rk), m = ficha(); return !!f && !impide() && !!mio() && g.cl !== Comunidad.clave() && (Math.abs(f[0] - m[0]) <= CERCA || Date.now() - g.desde >= AMPLIA); };
  const fichaDe = x => Array.isArray(x) && Number.isFinite(x[0]) && Number.isFinite(x[1]) ? [lim(Math.round(x[0]), 0, 9999), lim(x[1] | 0, 0, TOPE), x[2] === 0 ? 0 : 1] : null;

  /* ---------- la partida: empieza, late y termina ---------- */
  const COLA = 'relics.ranked.cola', VER = 'relics.ranked.ver'; let late = 0, enviando = false, otra = 0, vueltas = 0;
  function empieza(id) { clearInterval(late); if (!hay()) return; const u = quien(), f = () => Comunidad.rpc('relics_ranked_empieza', { p_partida: id }).catch(() => setTimeout(() => u === quien() && !Juego.acabo() && f(), 5000)); f(); late = setInterval(() => { if (Juego.acabo()) return clearInterval(late); Comunidad.rpc('relics_ranked_late', { p_partida: id }).catch(() => {}); }, 60000); }
  // como: 'rendido', 'inactivo' o 'desconexion' cuando se pierde sin jugarla
  function fin(id, gane, vida, como) { clearInterval(late); if (!hay() || !id) return; if (!gane && (como === 'rendido' || como === 'inactivo')) castiga(3600); const c = lee(COLA, []); if (!c.some(x => x.id === id && x.u === quien())) { c.push({ u: quien(), id, g: !!gane, v: lim(vida | 0, 0, 15), c: como || undefined, t: Date.now() }); pon(COLA, c.slice(-30)); } vueltas = 0; hasta_ = Date.now() + 12000; chapa('Confirmando el resultado…'); envia(); }
  // manda los resultados; si falta que el rival confirme, vuelve a preguntar cada vez más despacio
  async function envia() {
    clearTimeout(otra); if (enviando || !hay()) return; enviando = true; let faltan = 0;
    for (const x of lee(COLA, []).filter(x => x.u === quien())) {
      let r; const a = { p_partida: x.id, p_gane: x.g, p_vida: x.v }; try { try { r = await Comunidad.rpc('relics_ranked_fin', x.c ? { ...a, p_como: x.c } : a); } catch (e) { if (!x.c || !e || e.estado !== 404) throw e; r = await Comunidad.rpc('relics_ranked_fin', a); } } catch (e) { if (!e || e.estado !== 404) faltan++; continue; }
      if (r && r.espera && Date.now() - x.t < 1728e5) { faltan++; continue; } pon(COLA, lee(COLA, []).filter(y => y.id !== x.id || y.u !== x.u)); if (r && !r.espera) resultado(r);
    }
    enviando = false; if (faltan) { vueltas++; if (vueltas === 4) chapa('Falta que tu rival confirme. Te avisamos al saberlo.'); otra = setTimeout(envia, vueltas < 6 ? 2000 : vueltas < 20 ? 15000 : 60000); }
  }
  function resultado(r) {
    if (r.cuenta && Number.isFinite(r.antes)) { chapa('', r); pon(VER, [...lee(VER, []), { ...r, u: quien() }].slice(-5)); mira(); } else chapa(r.prueba ? 'Partida de comprobación lista: desde la próxima, Ranked cuenta.' : Number.isFinite(r.antes) ? 'No mueve tu MMR: contra el mismo rival cuentan 3 partidas al día.' : 'No mueve tu MMR: el resultado no quedó claro.');
    fresco().then(() => Comunidad.publica());
  }
  // el renglón de Ranked en la pantalla final
  function chapa(t, r) {
    const f = $('#final .centro'); if (!f || typeof P === 'undefined' || !P.rk || P.modo !== 'red') return; let c = f.querySelector('.chapa-rk'); if (!c) { c = el('div', 'chapa-rk'); f.insertBefore(c, f.querySelector('.datos')); } c.hidden = false; c.className = 'chapa-rk' + (r ? r.ahora >= r.antes ? ' sube' : ' baja' : '');
    if (r) { const d = r.ahora - r.antes; c.replaceChildren(medalla(r.r1), el('b', '', (d >= 0 ? '+' : '−') + Math.abs(d)), el('span', '', `${r.ahora} de MMR`)); } else c.replaceChildren(el('span', '', t));
  }
  const quitaChapa = () => { const c = $('#final .chapa-rk'); if (c) c.remove(); };

  /* ---------- piezas ---------- */
  function medalla(r, c = '') { const i = el('img', 'medalla-r ' + c); i.src = `assets/ui/medallas/${zona(r)}${estrellas(r)}.png`; i.alt = dice(r); i.width = 96; i.height = 106; return i; }
  // barra entre dos estrellas. Devuelve el elemento con .pon(mmr, r)
  function barra(m, r) { const d = el('div', 'mmr'), i = el('i'); d.append(i); d.setAttribute('role', 'img'); d.pon = (m, r) => { i.style.transform = `scaleX(${llena(m, r)})`; const t = tramo(r); d.setAttribute('aria-label', t ? `${m} de MMR. Siguiente estrella en ${t[1]}` : `${m} de MMR`); }; d.pon(m, r); return d; }
  // medalla, nombre y MMR para el perfil y las tarjetas. x: datos.rk de esa persona
  function placa(x, compacto) {
    const q = limpio(x), r = el('div', 'rango-p'), t = el('div'); if (!q) { t.append(el('b', '', 'Sin rango'), el('small', compacto ? 'gris' : '', 'Todavía no juega Ranked')); r.append(medalla(1, 'apagada'), t); return r; }
    const c = Z[zona(q.r)].col[0]; r.style.setProperty('--z', c); t.append(el('b', '', dice(q.r).split(',')[0]), el('small', '', `${q.m} de MMR`)); if (!compacto && q.x > q.r) t.append(el('small', 'gris', `Lo más alto: ${nombre(q.x)}`)); r.append(medalla(q.r), t); return r;
  }
  const dorsoZona = z => { const c = el('canvas', 'dorso-p'); Carta3D.dorso('zona' + z).then(o => { c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); }).catch(() => {}); return c; };

  /* ================= la pantalla: la sala de tu rango en 3D, con la medalla flotando ================= */
  let viva = false, vez = 0, mirando = 0, figura = [], piezaM = null, lado = 0, entra = 0, pesta = 'tabla', G = null, visto = null, arrastre = null;
  const topeZ = () => { const m = mio(); return m ? zona(Math.max(m.r, m.x)) : 0; };
  // la medalla de una zona: la de ahora con sus estrellas; las ya pasadas, completas
  function enZona(z) { const m = mio() || { m: 1000, r: 1, x: 1 }, a = zona(m.r); return z === a ? { r: m.r, ahora: true } : { r: z === 5 ? TOPE : Math.min(ultima(z), Math.max(m.x, m.r)), ahora: false, antes: z < a }; }
  function encuadra() {
    if (!viva || !G) return; const v = G.querySelector('.ventana-r').getBoundingClientRect(), a = $('#lienzo').getBoundingClientRect().top; if (v.height < 40) return;
    Motor.encuadre({ x0: -2.5, x1: 2.5, z0: -1.3, z1: 1.95, y1: innerHeight <= 480 ? 3.9 : 3.35, y0: 0 }, { x: v.left, y: v.top - a, w: v.width, h: v.height });
  }
  async function monta(z, dir = 0) {
    const n = ++vez, q = Z[z]; mirando = z; const e = enZona(z); figura.forEach(f => Sala.quitar(f)); figura = []; Sala.figuras.clear(); limpiaSuelo(); limpiar(); Sala.pilas.forEach((p, i) => { p.n = 0; Sala.ponerCara(i); });
    const h = await Motor.hoja(`assets/ui/medallas/${zona(e.r)}${estrellas(e.r)}.png`); if (n !== vez || !viva) return; piezaM = { m: Motor.extruir(h, 0, 0, 96, 106, 9), tx: h.tx, gris: !e.ahora, col: q.col }; lado = dir * 5; entra = quieto() ? 1 : 0;
    Sala.extra = pintaMedalla; Sala.hoguera({ f: 3, c: 2, color: q.luz, tono: q.tono, tenue: .5 }); Sala.ambientar(q.sala).catch(() => {}); encuadra();
    const crea = async (d, [f, c, m]) => { const x = await Sala.crearFigura({ ...d, f, c, bando: 'yo', vida: 1, dano: 0, arm: 0, mas: { nums: false } }); x.dir = m; if (n !== vez || !viva) { Sala.quitar(x); return null; } figura.push(x); return x; };
    const yo = await crea({ heroe: Identidad.heroe() }, [4, 2, 1]); if (yo) { yo.heroe = null; yo.fila = 6; yo.soyYo = true; } for (let i = 0; i < 2; i++) { if (n !== vez) return; await crea({ id: q.gente[i] }, [3, i ? 4 : 0, i ? -1 : 1]); }
    if (n !== vez) return; document.body.classList.add('sala-r'); if (quieto() || Motor.calidad === 'baja') setTimeout(() => { if (n === vez && viva) Motor.pausa = true; }, 1200);
  }
  // Sala la llama en cada cuadro
  function pintaMedalla(dt, t) {
    if (!piezaM) return; if (!arrastre) lado += (0 - lado) * (1 - Math.exp(-dt * 9)); entra = Math.min(1, entra + dt * 1.6); const k = 1 - (1 - entra) ** 3, s = .385 * (.55 + .45 * k), y = .62 + (quieto() ? 0 : Math.sin(t * 1.5) * .06), x = lado, c = piezaM.col, gira = (1 - k) * 2.6 + (quieto() ? .12 : Math.sin(t * .8) * .24) - lado * .25;
    Motor.pinta(piezaM.m, piezaM.tx, Motor.modelo(x, y, -.75, gira, -.62, s, s, s * 1.2), { brillo: piezaM.gris ? [.06, .05, .09, .14] : [1, .97, .9, .1 + .03 * Math.sin(t * 1.7)] });
    if (piezaM.gris || Motor.calidad === 'baja') return; if (Math.random() < dt * 16) { const a = Motor.al(0, 6.28), r = Motor.al(1.05, 1.6); Motor.particula({ x: x + Math.cos(a) * r, y: y + 1 + Math.sin(a) * r * .7, z: -1.5 + Math.sin(a) * -.5, vx: -Math.sin(a) * .25, vy: Motor.al(.15, .5), c: Motor.uno(c.slice(0, 1).concat(c[2])), vida: Motor.al(.7, 1.5), lado: Motor.al(1.6, 3.4), alfa: .9, modo: 1 }); }
  }
  function prende(si) {
    if (!si) { if (!viva) return; viva = false; vez++; figura.forEach(f => Sala.quitar(f)); figura = []; piezaM = null; Sala.extra = null; Sala.hoguera(null); document.body.classList.remove('sala-r'); Motor.calmo = false; Motor.pausa = true; return; }
    viva = true; if (!Motor.lienzo) return; Motor.pausa = false; Motor.calmo = matchMedia('(pointer:coarse)').matches; monta(mirando);
  }
  // pasar a otro rango ya conseguido
  function pasa(d) { const z = mirando + d; if (z < 0 || z > topeZ()) { Sonido.suena('boton', .5); return; } Sonido.suena('carta-pasar'); Motor.pausa = false; monta(z, d); datosSala(); }
  function desliza(v) {   // el dedo mueve la medalla; al soltar, pasa o vuelve
    v.onpointerdown = e => { if (e.target.closest('button') || (arrastre && !e.isPrimary)) return; arrastre = { x: e.clientX, id: e.pointerId, l: [] }; Tiron.pon(arrastre.l, e); try { v.setPointerCapture(e.pointerId); } catch { /* ya soltó */ } };
    v.onpointermove = e => { if (!arrastre || arrastre.id !== e.pointerId) return; Tiron.pon(arrastre.l, e); const d = e.clientX - arrastre.x, fuera = d > 0 ? mirando === 0 : mirando >= topeZ(); lado = d / (v.clientWidth / 5) * (fuera ? .25 : 1); };
    v.onpointerup = v.onpointercancel = e => { if (!arrastre || arrastre.id !== e.pointerId) return; Tiron.pon(arrastre.l, e); const d = e.clientX - arrastre.x, r = Tiron.mide(arrastre.l) * Math.sign(d); arrastre = null; if (e.type === 'pointerup' && r > -.45 && (Math.abs(d) > v.clientWidth * .22 || r > .45 && Math.abs(d) > 24)) pasa(d > 0 ? -1 : 1); };
  }
  function datosSala() {
    if (!G) return; const c = G.querySelector('.info-r'), v = G.querySelector('.ventana-r'), m = mio(), e = enZona(mirando), q = Z[mirando], tope = topeZ(); v.querySelector('.ant').hidden = mirando === 0; v.querySelector('.sig').hidden = mirando >= tope; c.style.setProperty('--z', q.col[0]); G.querySelector('.puntos-r').replaceChildren(...(tope ? Array.from({ length: tope + 1 }, (_, i) => el('i', i === mirando ? 'si' : '')) : []));
    const h = el('div', 'cab-i'); h.append(el('h4', '', q.n));
    if (!m) { c.replaceChildren(h, el('p', 'nota-p', hay() ? fallo || 'Buscando tu rango…' : 'Todos empiezan aquí, en 1000 de MMR. Para jugar Ranked entra con tu cuenta de la comunidad.')); return; }
    if (!e.ahora) { h.append(el('b', 'mmr-n', e.antes ? 'Superado' : 'Alcanzado')); c.replaceChildren(h, el('p', 'nota-p', e.antes ? `Lo dejaste atrás al llegar a ${sube(PRIMERA[mirando + 1])} de MMR.` : `Es lo más alto que llegaste esta temporada: cuenta para tu premio.`), boton('Volver a mi rango', () => { const z = zona(m.r), d = Math.sign(z - mirando); Sonido.suena('carta-pasar'); Motor.pausa = false; monta(z, d); datosSala(); })); return; }
    const t = tramo(m.r), de = visto && visto.r === m.r ? visto.m : m.m, b = barra(de, m.r), pie = el('div', 'pie-i'), nueva = m.r === ultima(zona(m.r)); visto = { m: m.m, r: m.r }; requestAnimationFrame(() => requestAnimationFrame(() => b.pon(m.m, m.r)));
    h.append(el('b', 'mmr-n', m.m), el('small', '', 'MMR')); const f = el('div', 'tramo-r'); if (t) f.append(el('span', '', t[0]), b, el('span', '', t[1])); else f.append(b);
    pie.append(el('span', '', !t ? 'Estás en lo más hondo. Aquí el MMR no tiene tope.' : nueva ? `Faltan ${t[1] - m.m} para un rango nuevo` : `Faltan ${t[1] - m.m} para otra estrella`), el('span', 'quedan', queda()));
    const d = D || {}, n = el('p', 'nota-p', d.p ? `${d.p} ${d.p === 1 ? 'partida' : 'partidas'}, ${d.g} ${d.g === 1 ? 'ganada' : 'ganadas'}` + (d.racha > 1 ? `. Llevas ${d.racha} seguidas` : '') : 'Esta temporada aún no juegas. Se entra desde «Jugar partida» o por la puerta roja de tu refugio.'); c.replaceChildren(h, f, pie, n);
  }
  function queda() { const f = Date.parse(D && D.fin); if (!f) return ''; const h = Math.max(0, (f - Date.now()) / 36e5), d = Math.ceil(h / 24); return h < 24 ? `Quedan ${Math.max(1, Math.round(h))} h` : `Quedan ${d} días`; }

  function pinta() {
    const S = $('#p-ranked'), c = el('header', 'cab-p'), v = el('div', 'ventana-r'), a = boton('', () => pasa(-1), 'hojea ant'), s = boton('', () => pasa(1), 'hojea sig'), iz = el('div', 'sala-i'), p = el('section', 'panel caja-c lado-r'), tabs = el('div', 'tabs-r'), l = el('div', 'lista-r'); G = el('div', 'ranked-g');
    c.append(boton('Volver', () => Menu.ir('inicio'), 'vuelve'), el('h2', '', 'Ranked'), el('span')); a.setAttribute('aria-label', 'Rango anterior'); s.setAttribute('aria-label', 'Rango siguiente'); v.append(a, s, el('div', 'puntos-r')); desliza(v);
    for (const [k, t] of [['tabla', 'Tabla'], ['historial', 'Historial'], ['premios', 'Premios']]) { const b = boton(t, () => { pesta = k; Sonido.suena('boton'); lista(); if (k === 'tabla') traeTabla(); }); b.dataset.k = k; tabs.append(b); }
    p.append(tabs, l); iz.append(v, el('div', 'panel caja-c info-r')); G.append(iz, p); S.replaceChildren(c, G); datosSala(); lista();
  }
  function abre() {
    const m = mio(); mirando = m ? zona(m.r) : 0; if (porCobrar().length) pesta = 'premios'; pinta(); prende(true); const antes = m && m.r;
    fresco().then(() => { if (!viva) return; const q = mio(); if (q && q.r !== antes) { mirando = zona(q.r); Motor.pausa = false; monta(mirando); } datosSala(); lista(); encuadra(); }); traeTabla();
  }
  async function traeTabla() { if (!hay() && !EN_WEB) { falloT = 'La tabla solo se ve en la página publicada.'; return lista(); } try { const r = await Comunidad.rpc('relics_ranked_tabla'); T = Array.isArray(r) ? r : []; falloT = ''; } catch (e) { falloT = e && e.estado === 404 ? 'La tabla llega con la próxima actualización.' : 'No se pudo leer la tabla. Prueba dentro de un rato.'; } if (viva && pesta === 'tabla') lista(); }
  const cara = h => { const i = el('i', 'cara-h'); i.style.setProperty('--h', heroeN(h)); return i; }, hace = f => { const h = (Date.now() - Date.parse(f)) / 36e5; return !(h >= 0) || h < 1 / 30 ? 'ahora' : h < 1 ? `hace ${Math.round(h * 60)} min` : h < 24 ? `hace ${Math.floor(h)} h` : h < 48 ? 'ayer' : `hace ${Math.floor(h / 24)} días`; };
  function lista() {
    if (!G) return; const l = G.querySelector('.lista-r'), nota = t => l.append(el('p', 'nota-p', t)); for (const b of G.querySelectorAll('.tabs-r button')) b.setAttribute('aria-pressed', b.dataset.k === pesta); const np = porCobrar().length, bp = G.querySelector('[data-k=premios]'); bp.textContent = 'Premios'; if (np) bp.append(el('b', 'punto-n', np)); l.replaceChildren(); l.scrollTop = 0;
    if (pesta === 'tabla') {
      if (!T) return nota(falloT || 'Buscando a los mejores…'); if (!T.length) return nota('Nadie ha jugado Ranked esta temporada. El primer puesto está libre.'); let ant = 0;
      for (const x of T) { const r = lim(x.r | 0, 0, TOPE), n = +x.puesto || 0, b = boton('', () => Comunidad.perfil(x.nombre, 'ranked'), 'fila-r' + (x.yo ? ' yo' : '') + (n < 4 ? ' p' + n : '')); if (n > ant + 1) l.append(el('p', 'corte-r', '· · ·')); ant = n; b.append(el('i', 'puesto-a', n), cara(x.h), el('b', '', String(x.nombre)), medalla(r), el('span', 'mmr-f', +x.mmr || 0)); l.append(b); }
    } else if (pesta === 'historial') {
      const j = D && Array.isArray(D.juegos) ? D.juegos : []; if (!j.length) return nota(hay() ? 'Aquí saldrán tus partidas Ranked, con lo que ganaste o perdiste en cada una.' : 'Entra con tu cuenta para guardar tu historial.');
      for (const x of j) { const d = (x.ahora | 0) - (x.antes | 0), b = boton('', () => Comunidad.perfil(String(x.rival), 'ranked'), 'fila-r ' + (!x.cuenta ? 'nula' : x.gano ? 'gano' : 'perdio')), t = el('span', 'quien-r'); t.append(el('b', '', String(x.rival)), el('small', '', (x.cuenta ? '' : 'No contó, ') + hace(x.cuando))); b.append(el('i', 'dif-r', x.cuenta ? (d >= 0 ? '+' : '−') + Math.abs(d) : '0'), cara(x.h), t, ...(x.cuenta && x.r1 !== x.r0 ? [el('em', x.r1 > x.r0 ? 'mas' : 'menos', x.r1 > x.r0 ? '★ ganada' : '★ perdida')] : []), el('span', 'mmr-f', Number.isFinite(x.ahora) ? x.ahora : '')); l.append(b); }
    } else premios(l);
  }
  function premios(l) {
    for (const p of porCobrar()) { const z = lim(p.zona | 0, 0, 5), f = el('div', 'premio-r cobra'), t = el('div'); f.style.setProperty('--z', Z[z].col[0]); t.append(el('b', '', `Premio de ${deMes(p.t)}`), el('small', '', `Llegaste a ${Z[z].n}`)); f.append(medalla(ultima(z)), t, boton('Reclamar', () => cobra(p), 'principal')); l.append(f); }
    const m = mio(), tope = m ? zona(Math.max(m.x, m.r)) : -1, h = el('p', 'nota-p', 'Al terminar el mes cobras el premio del rango más alto que alcanzaste.'); l.append(h);
    Z.forEach((q, z) => { const ya = z <= tope, f = el('div', 'premio-r' + (ya ? z === tope ? ' mejor' : ' ya' : ' falta')), t = el('div'), c = el('div', 'cosas-r'), r = el('span', 'rocio-r'); f.style.setProperty('--z', q.col[0]); r.append(el('i', 'rocio-b'), el('b', '', ROCIO[z])); t.append(el('b', '', ya ? q.n : 'Rango por descubrir'), el('small', '', z === tope ? 'Este es tu premio por ahora' : ya ? 'Superado' : 'Rocío, dorso y carta brillante'));
      c.append(r); if (ya) { const k = dorsoZona(z); k.title = 'Dorso de ' + q.n; c.append(k); } f.append(ya ? medalla(ultima(z)) : el('span', 'oculta-r', '?'), t, c); l.append(f); });
    l.append(el('p', 'nota-p', 'Cada premio trae también el dorso de su zona y una carta brillante. El dorso se pone en Inventario, En partida; la carta la eliges tú en el Pase.'));
  }
  let cobrando = false; async function cobra(p) {
    if (cobrando) return false; cobrando = true; let r = null; try { r = await Comunidad.rpc('relics_ranked_cobra', { p_t: p.t }); } catch { Comunidad.aviso('No se pudo cobrar. Prueba dentro de un rato.'); cobrando = false; return false; } cobrando = false; if (!r) { await fresco(); lista(); return false; }
    const z = lim(r.zona | 0, 0, 5), q = Z[z]; Comunidad.sumaRocio(r.rocio); p.cobrado = true; luce(); Pase.fresco(); if (viva) lista(); const d = dorsoZona(z), g = dorsoZona(z); d.className = 'dorso-e'; const carta = el('canvas', 'brilla-e'), chica = el('canvas'); const c = CARTAS.find(c => c.id === 'criatura-' + q.gente[0]) || CARTAS[0]; for (const [e, k] of [[carta, 5], [chica, 3]]) Carta3D.plana(c, k).then(o => { e.width = o.width; e.height = Math.round(o.width * 5 / 3); e.getContext('2d').drawImage(o, 0, 0); });
    Entrega.abre({ titulo: '¡Fin de temporada!', sub: `Llegaste a ${q.n} en ${deMes(r.t)}`, sala: q.sala, premios: [{ tipo: 'Rocío', nombre: `${r.rocio} de rocío`, como: 'Ya está en tu refugio.', dib: el('i', 'rocio-e'), chico: el('i', 'rocio-b') }, { tipo: 'Dorso', nombre: `Dorso de ${q.n}`, como: 'Póntelo en Inventario, En partida.', dib: d, chico: g }, { tipo: 'Carta brillante', corto: 'Brillante', nombre: 'Una carta brillante', como: 'La eliges tú: entra al Pase y toca «Elige tu carta brillante».', dib: carta, chico: chica }] }); return true;
  }

  /* ================= después de la partida: la barra, la estrella y el rango nuevo ================= */
  let abierta = false, turno = 0, toque = null, hasta_ = 0;
  // los avisos de logro esperan a que pase la animación (como mucho 12 s si el resultado no llega)
  const tapa = () => abierta || Date.now() < hasta_;
  // sale encima de la pantalla final cuando ya se leyó, o en el menú si te fuiste antes
  const cabe = () => { if (abierta || document.hidden || !window.LISTO || document.querySelector('#confirma.ve,#cita.ve,#lupa.ve') || !$('#entrega').hidden) return false; if (Pase.abierta) return false; if (document.body.classList.contains('en-menu')) return !ElRefugio.abierto && ['inicio', 'ranked', 'pase', 'perfil', 'amigos', 'mazos', 'jugar'].includes($('#menu').dataset.p); return Juego.acabo() && $('#final').classList.contains('listo'); };
  let ronda = 0, lista_ = 0; function mira() { clearInterval(ronda); ronda = setInterval(() => { const l = lee(VER, []).filter(x => x.u === quien()); if (!l.length) return clearInterval(ronda); if (!cabe()) { lista_ = 0; return; } if (++lista_ < 4) return; lista_ = 0; pon(VER, lee(VER, []).filter(x => x.id !== l[0].id || x.u !== l[0].u)); sale(l[0]).catch(e => { console.error(e); cierra(); }); }, 400); }
  const pausa = ms => new Promise(r => { const t = setTimeout(f, ms); function f() { clearTimeout(t); if (toque === f) toque = null; r(); } toque = f; });
  // trozo de la medalla con la estrella de r. Los huecos de 5 y 10 son los de herramientas/hacer-medallas.py
  const hueco = r => { const z = zona(r), i = estrellas(r) - 1; return z === 1 ? [18 + 12 * i, 88, 11, 11] : z > 1 && z < 5 ? [20 + 12 * (i % 5), 86 + 8 * (i / 5 | 0), 7, 7] : [21 + 18 * i, 84, 18, 17]; }, img = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; }), dibM = r => img(`assets/ui/medallas/${zona(r)}${estrellas(r)}.png`);
  async function suelta(r) { const [x, y, w, h] = hueco(r), m = await dibM(r), c = el('canvas', 'estrella-s'); c.width = w; c.height = h; c.getContext('2d').drawImage(m, x, y, w, h, 0, 0, w, h); return { c, x: (x + w / 2) / 96, y: (y + h / 2) / 106, w: w / 96 }; }
  function sale(x) {
    abierta = true; const mia = ++turno, sigue = () => mia === turno, poco = quieto(), e = $('#subida'), q = s => e.querySelector(s), fx = Epico.lluvia(q('.chispas-s')), gana = x.ahora >= x.antes; let m = x.antes, r = x.r0;
    e.innerHTML = ''; return corre();
    async function corre() {
      const fondo = el('div', 'fondo-s'), fondo2 = el('div', 'fondo-s otro'), velo = el('div', 'velo-s'), rayos = el('div', 'rayos-s'), cv = el('canvas', 'chispas-s'), guion = el('div', 'guion-s'), caja = el('div', 'medalla-s'), im = el('img'), tr = el('canvas', 'trozos-s'), t = el('h1'), sub = el('p', 'sub-s'), nom = el('b', 'nom-s'), num = el('b', 'num-s', m), dif = el('b', 'dif-s', (gana ? '+' : '−') + Math.abs(x.ahora - x.antes)), fila = el('div', 'fila-s'), tra = el('div', 'tramo-r'), a = el('span'), b = el('span'), bar = barra(m, r), fin = boton('Continuar', cierra, 'principal'), luz = el('div', 'luz-s');
      fx.para(); e.append(fondo, fondo2, velo, rayos, cv, guion, luz); caja.append(im, tr); tra.append(a, bar, b); fila.append(num, el('small', '', 'MMR'), dif); guion.append(t, caja, nom, fila, tra, sub, fin); e.className = gana ? 'sube' : 'baja'; e.hidden = false; const F = Epico.lluvia(cv); corre.fx = F; cierra.fx = F; e.onclick = v => { if (!v.target.closest('button') && toque) toque(); };
      const viste = async (n, f = fondo) => { const z = Z[zona(n)]; e.style.setProperty('--z', z.col[0]); e.style.setProperty('--hondo', z.col[1]); e.style.setProperty('--claro', z.col[2]); f.style.backgroundImage = `url(assets/ui/sala-${z.sala}.webp)`; f.classList.toggle('vacio', n >= TOPE); }, rotula = () => { const k = tramo(r); nom.textContent = dice(r).split(',')[0]; a.textContent = k ? k[0] : ''; b.textContent = k ? k[1] : ''; tra.classList.toggle('sin-fin', !k); };
      viste(r); rotula(); im.src = (await dibM(r)).src; im.alt = dice(r); if (!sigue()) return; const donde = (fx_, fy) => { const k = caja.getBoundingClientRect(); return [(k.left + k.width * fx_) / innerWidth, (k.top + k.height * fy) / innerHeight]; }, golpe = (n, l) => { if (poco) return; guion.animate(Array.from({ length: 8 }, (_, i) => ({ transform: i === 7 ? 'none' : `translate(${(Math.random() - .5) * n * (1 - i / 8)}px,${(Math.random() - .5) * n * (1 - i / 8)}px)` })), { duration: 340 }); luz.animate([{ opacity: l }, { opacity: 0 }], { duration: 420 }); };
      t.textContent = gana ? 'Victoria Ranked' : 'Derrota Ranked'; if (!poco) { caja.animate([{ scale: '.6', opacity: 0 }, { scale: '1.06', opacity: 1, offset: .7 }, { scale: '1' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }); dif.animate([{ translate: '0 14px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 260, delay: 300, fill: 'backwards' }); } Sonido.suena('carta-mostrar'); await pausa(poco ? 50 : 720); if (!sigue()) return;
      // la barra se mueve de tramo en tramo: en cada estrella se para y la celebra
      for (let v = 0; v < 20 && (m !== x.ahora || r !== x.r1); v++) {
        const k = tramo(r), hasta = gana ? k && x.ahora >= k[1] && r < x.r1 ? k[1] : x.ahora : r > x.r1 ? Math.max(x.ahora, sube(r) - 10) : x.ahora; await cuenta(hasta); if (!sigue()) return; m = hasta;
        if (gana && r < x.r1) { const n = r + 1; zona(n) !== zona(r) ? await rangoNuevo(n) : await ganaEstrella(n); if (!sigue()) return; r = n; } else if (!gana && r > x.r1) { const n = r - 1; zona(n) !== zona(r) ? await rangoPierde(n) : await pierdeEstrella(n); if (!sigue()) return; r = n; } else break; rotula(); saltaA(); await pausa(poco ? 30 : 260); if (!sigue()) return;
      }
      num.textContent = x.ahora; bar.pon(x.ahora, x.r1); const k = tramo(x.r1); if (!sub.textContent) sub.textContent = !k ? 'Aquí el MMR no tiene tope' : gana ? `Te faltan ${k[1] - x.ahora} para ${x.r1 === ultima(zona(x.r1)) ? 'un rango nuevo' : 'otra estrella'}` : x.ahora < k[0] ? 'Por poco conservas tu estrella' : 'La próxima la recuperas'; e.classList.add('fin'); fin.focus({ preventScroll: true });
      function saltaA() { const i = bar.firstChild; i.style.transition = 'none'; bar.pon(m, r); if (!gana) i.style.transform = `scaleX(${llena(m, r)})`; void i.offsetWidth; i.style.transition = ''; }
      // número y barra juntos
      async function cuenta(h) { const de = m; if (de === h) return; if (poco) { num.textContent = h; bar.pon(h, r); return; } const ms = lim(Math.abs(h - de) * 26, 320, 1100), t0 = performance.now(); let salta = false, son = 0; const ya = () => salta = true; toque = ya; e.classList.add('corre'); while (sigue()) { const k = salta ? 1 : Math.min(1, (performance.now() - t0) / ms), s = 1 - (1 - k) ** 2, v = Math.round(de + (h - de) * s); num.textContent = v; bar.firstChild.style.transition = 'none'; bar.pon(de + (h - de) * s, r); if (v !== son && v % 3 === 0) { son = v; Sonido.suena('cuenta', .5); } if (gana) { const q = bar.getBoundingClientRect(); if (Math.random() < .5) F.chispas((q.left + q.width * llena(de + (h - de) * s, r)) / innerWidth, (q.top + q.height / 2) / innerHeight, 2, [Z[zona(r)].col[0], '#fff6c0'], 40); } if (k === 1) break; await new Promise(requestAnimationFrame); } if (toque === ya) toque = null; bar.firstChild.style.transition = ''; e.classList.remove('corre'); }
      // la estrella sale del final de la barra, da un salto y encaja en su hueco
      async function ganaEstrella(n, calla) {
        const s = await suelta(n); if (!sigue()) return; const k = caja.getBoundingClientRect(), q = bar.getBoundingClientRect(), an = k.width * s.w, X = k.left + k.width * s.x, Y = k.top + k.height * s.y, X0 = q.right, Y0 = q.top + q.height / 2; if (!poco) { s.c.style.cssText = `width:${an}px;left:${X}px;top:${Y}px`; e.append(s.c); Sonido.suena('carta-tomar'); F.chispas(X0 / innerWidth, Y0 / innerHeight, 26, ['#fff6c0', '#ffd84a', '#ff9d2a'], 90); const dx = X0 - X, dy = Y0 - Y, pico = -k.height * .5;
          await s.c.animate([{ transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.4)` }, { transform: `translate(-50%,-50%) translate(${dx * .55}px,${Math.min(dy, 0) + pico}px) scale(3.6) rotate(200deg)`, offset: .55, easing: 'cubic-bezier(.6,0,.9,.5)' }, { transform: 'translate(-50%,-50%) scale(1) rotate(360deg)' }], { duration: 820, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).finished.catch(() => {}); s.c.remove(); if (!sigue()) return; }
        im.src = (await dibM(n)).src; im.alt = dice(n); const [fx_, fy] = donde(s.x, s.y); F.chispas(fx_, fy, 46, ['#fff6c0', '#ffd84a', '#ffffff'], 130); golpe(14, .35); Sonido.suena('letra'); if (!calla) { Sonido.suena('logro'); t.textContent = '¡Nueva estrella!'; if (!poco) t.animate([{ scale: '1.7', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.7,0,.9,.6)' }); } if (!poco) im.animate([{ scale: '1.14' }, { scale: '1' }], { duration: 260, easing: 'cubic-bezier(.2,1.6,.4,1)' }); await pausa(poco ? 60 : 900);
      }
      async function pierdeEstrella(n) {
        const s = await suelta(r); if (!sigue()) return; im.src = (await dibM(n)).src; im.alt = dice(n); t.textContent = 'Pierdes una estrella'; Sonido.suena('roca-rompe'); golpe(8, .12); if (!poco) { const k = caja.getBoundingClientRect(); s.c.style.cssText = `width:${k.width * s.w}px;left:${k.left + k.width * s.x}px;top:${k.top + k.height * s.y}px`; e.append(s.c); s.c.animate([{ transform: 'translate(-50%,-50%)', filter: 'none' }, { transform: 'translate(-50%,-50%) translate(10px,-16px) rotate(40deg)', offset: .25 }, { transform: `translate(-50%,-50%) translate(34px,${innerHeight * .4}px) rotate(300deg)`, filter: 'grayscale(1) brightness(.5)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.4,0,.9,.7)', fill: 'forwards' }).finished.then(() => s.c.remove(), () => {}); } await pausa(poco ? 60 : 800);
      }
      // cambio de zona: la medalla se rompe en píxeles y con ellos se arma la nueva
      async function rangoNuevo(n) {
        const A = await dibM(r), B = await dibM(n); if (!sigue()) return; if (!poco) { Sonido.suena('gas'); await im.animate([{ transform: 'none', filter: 'none' }, { transform: 'translate(-3px,1px) scale(1.03)' }, { transform: 'translate(4px,-2px) scale(1.06)' }, { transform: 'translate(-5px,2px) scale(1.1)' }, { transform: 'translate(5px,-1px) scale(1.16)', filter: 'brightness(3) saturate(0)' }], { duration: 620 }).finished.catch(() => {}); if (!sigue()) return; }
        Sonido.suena('choque'); golpe(28, .9); viste(n, fondo2); fondo2.classList.add('ve'); im.style.visibility = 'hidden'; e.classList.add('rango'); t.textContent = ''; nom.textContent = ''; F.chispas(...donde(.5, .45), 90, [Z[zona(r)].col[0], '#ffffff'], 210); if (!poco) { await rompe(A, false); if (!sigue()) return; Sonido.suena('teleporte'); await rompe(B, true); if (!sigue()) return; }
        im.src = B.src; im.alt = dice(n); im.style.visibility = ''; Sonido.suena('gloria'); Sonido.suena('choque', .7); golpe(22, .8); F.chispas(...donde(.5, .45), 120, [Z[zona(n)].col[0], Z[zona(n)].col[2], '#ffffff'], 240); if (!poco) im.animate([{ scale: '1.3' }, { scale: '1' }], { duration: 380, easing: 'cubic-bezier(.2,1.5,.4,1)' });
        t.textContent = '¡Nuevo rango!'; nom.textContent = Z[zona(n)].n; sub.textContent = `Aquí el premio de temporada es de ${ROCIO[zona(n)]} de rocío`; if (!poco) { t.animate([{ scale: '2.6', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.7,0,.9,.6)' }); nom.animate([{ letterSpacing: '.5em', opacity: 0 }, { letterSpacing: 'normal', opacity: 1 }], { duration: 460, delay: 140, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' }); F.monedas(); } await pausa(poco ? 100 : 1900);
      }
      async function rangoPierde(n) {
        const A = await dibM(r); if (!sigue()) return; t.textContent = 'Bajas de rango'; Sonido.suena('ruina', .8); golpe(12, .2); im.style.visibility = 'hidden'; if (!poco) { F.ceniza(); await rompe(A, false, true); } if (!sigue()) return; viste(n, fondo2); fondo2.classList.add('ve'); im.src = (await dibM(n)).src; im.alt = dice(n); im.style.visibility = ''; nom.textContent = Z[zona(n)].n; if (!poco) im.animate([{ opacity: 0, translate: '0 -18px' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: 'ease-out' }); sub.textContent = 'Tu premio de temporada no baja: cuenta lo más alto que llegaste'; await pausa(poco ? 100 : 1100);
      }
      // junta: los cuadritos vienen de fuera y forman la medalla; si no, salen volando. cae: se desmorona
      function rompe(o, junta, cae) {
        const K = 3, W = 96 * 3, H = 106 * 3, g = tr.getContext('2d', { willReadFrequently: false }); tr.width = W; tr.height = H; const tmp = el('canvas'); tmp.width = 96; tmp.height = 106; const p = tmp.getContext('2d'); p.drawImage(o, 0, 0); const d = p.getImageData(0, 0, 96, 106).data, l = [];
        for (let y = 0; y < 106; y += K) for (let x = 0; x < 96; x += K) { const i = ((Math.min(105, y + 1)) * 96 + Math.min(95, x + 1)) * 4; if (d[i + 3] < 100) continue; const a = Math.atan2(y - 50, x - 48) + (Math.random() - .5), v = 60 + Math.random() * 190; l.push({ x: 96 + x, y: 106 + y, vx: cae ? (Math.random() - .5) * 30 : Math.cos(a) * v, vy: cae ? 20 + Math.random() * 60 : Math.sin(a) * v, e: cae ? (106 - y) / 106 * .0 + Math.random() * .35 : Math.random() * .12, c: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})` }); }
        const ms = junta ? 760 : cae ? 900 : 560, t0 = performance.now(); let salta = false; const ya = () => salta = true; toque = ya;
        return new Promise(ok => (function paso() { const k = salta ? 1 : Math.min(1, (performance.now() - t0) / ms); g.clearRect(0, 0, W, H); for (const q of l) { const f = junta ? (1 - k) ** 2 : Math.max(0, k - q.e), s = f * ms / 1000, gr = cae ? 420 * s * s : junta ? 0 : 90 * s * s, vu = junta ? f * 1.5 : 0, X = q.x + q.vx * (junta ? vu : s), Y = q.y + q.vy * (junta ? vu : s) + gr; g.globalAlpha = junta ? Math.min(1, k * 2.2) : Math.max(0, 1 - k * (cae ? 1 : .9)); g.fillStyle = q.c; g.fillRect(X | 0, Y | 0, K, K); } if (k < 1 && sigue()) return requestAnimationFrame(paso); if (toque === ya) toque = null; g.clearRect(0, 0, W, H); ok(); })());
      }
    }
  }
  function cierra() { turno++; toque = null; if (cierra.fx) cierra.fx.para(); cierra.fx = null; const e = $('#subida'); e.hidden = true; e.className = ''; e.replaceChildren(el('canvas', 'chispas-s')); abierta = false; hasta_ = 0; }
  addEventListener('keydown', e => { if (!abierta) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); $('#subida').classList.contains('fin') ? cierra() : toque && toque(); } else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('#subida button') && toque) { e.preventDefault(); toque(); } }, true);
  // de un MMR a otro, para verla en local
  function ensena(a, b) { const r0 = estrella(a, a < 1000 ? 0 : 1); pon(VER, [{ id: 'muestra-' + Date.now(), u: quien(), cuenta: true, gano: b >= a, antes: a, ahora: b, r0, r1: estrella(b, r0) }]); mira(); }

  function iniciar() {
    const e = el('div'); e.id = 'subida'; e.hidden = true; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', 'Resultado de Ranked'); e.append(el('canvas', 'chispas-s')); document.body.append(e);
    setTimeout(() => { for (let r = 0; r <= TOPE; r++) medalla(r); }, 2500);   // ya cargadas cuando se abra la tabla
    luce(); setTimeout(() => { fresco(); envia(); mira(); }, 3000); setInterval(() => { if (!document.hidden && document.body.classList.contains('en-menu') && hay()) fresco(); }, 300000); const q = !EN_WEB && new URLSearchParams(location.search).get('subida'); if (q) { const [a, b] = q.split(',').map(Number); ensena(a || 1000, b || 1060); }
  }

  /* ---------- ?muestra ---------- */
  let MU = null; function falso(f, a) {
    const ayer = h => new Date(Date.now() - h * 36e5).toISOString(), [an, me] = mes().split('-').map(Number), ant = me === 1 ? an - 1 + '-12' : an + '-' + String(me - 1).padStart(2, '0');
    MU = MU || { t: mes(), m: 1268, r: 6, x: 6, total: 41, p: 23, g: 14, racha: 3, fin: new Date(Date.UTC(an, me, 1, 5)).toISOString(), premios: [{ t: ant, zona: 1, rocio: 200, cobrado: false }], juegos: [['Kari', 21, 2, 1, 'duelist', 6, 5], ['Luna', 24, 4, 1, 'huntress', 5, 5], ['Mateo', 19, 20, 1, 'warrior', 5, 4], ['Beto', -12, 26, 0, 'cleric', 4, 5], ['Un nombre de vein', -14, 50, 0, 'mage', 5, 5], ['Ada', 0, 70, 1, 'rogue', 5, 5]].reduce((l, [rival, d, h, g, he, r1, r0]) => { const ah = l.length ? l.at(-1).antes : 1268; l.push({ id: rival, cuenta: !!d, gano: !!g, antes: ah - d, ahora: ah, r0, r1, cuando: ayer(h), rival, rr: 6, h: he }); return l; }, []) };
    if (f === 'relics_ranked_yo') return MU; if (f === 'relics_ranked_cobra') { const p = MU.premios.find(p => p.t === a.p_t && !p.cobrado); if (!p) return null; p.cobrado = true; return { ...p, saldo: 0 }; }
    if (f === 'relics_ranked_tabla') return [['Kari', 1742, 15, 'duelist'], ['Mateo', 1655, 14, 'warrior'], ['Luna', 1498, 10, 'huntress'], ['Un nombre de vein', 1410, 9, 'mage'], ['Ada', 1352, 8, 'rogue'], ['Nilo', 1301, 7, 'cleric'], [Identidad.nombre(), 1268, 6, Identidad.heroe()], ['Beto', 1122, 3, 'cleric'], ['Sol', 1004, 1, 'mage'], ['Pez', 871, 0, 'rogue']].map(([nombre, mmr, r, h], i) => ({ puesto: i + 1, nombre, mmr, r, h, yo: nombre === Identidad.nombre() })); return true;
  }
  return { cobrados, iniciar, tapa, abre, prende, encuadra, fresco, luce, mio, limpio, impide, ficha, fichaDe, sirve, get lucir() { return juega(D || guardado()) ? mio() : null; }, empieza, fin, envia, chapa, quitaChapa, placa, medalla, barra, zona, ultima, estrellas, dice, nombre, porCobrar, cobra, deMes, ensena, falso, cierra, Z, CERCA, AMPLIA, estrella, get zonaK() { const m = mio(); return Z[m ? zona(m.r) : 0].k; }, get activa() { return viva; }, get abierta() { return abierta; }, get cola() { return lee(COLA, []); } };
})();
