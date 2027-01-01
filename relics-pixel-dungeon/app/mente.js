/* La mente de los bots: las reglas REALES del juego (partida.js, habilidades.js…) sin pantalla. Sirve para dos cosas:
   - en el juego, un bot prueba por dentro cientos de turnos, imagina la respuesta y elige el mejor (como un programa de ajedrez). Corre aparte, en un Worker;
   - en herramientas/simulador/motor.cjs, juega partidas enteras máquina contra máquina para medir.
   No hace trampa: de tu mano y tu mazo solo le llega CUÁNTAS cartas hay, y las trampas que no ha visto ni le llegan. */
const fabricaMente = function (lee, cartas, env = {}, dentro) {
  const nada = () => {}, ya = Promise.resolve(), listo = () => ya;
  const el = new Proxy(function () {}, { get: (o, k) => k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : k === 'textContent' ? '' : k === 'then' ? undefined : el, set: () => true, apply: () => el });
  const VUELAN = new Function('return ' + lee('app/sala.js').match(/const VUELAN = (\{.*?\});/)[1])();
  let semilla = 1; const M = Object.create(Math); for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k];
  M.random = () => { semilla = (semilla + 0x6D2B79F5) >>> 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const figuras = new Set(), recibir = (b, n, dir = 0, ign = 0) => { const a = Math.min(Math.max(0, (b.arm || 0) - ign), n); b.arm -= a; b.vida -= n - a; return Promise.resolve(b.vida <= 0); };
  const pega = (a, b, n, ign) => { if (b.esquiva) { b.esquiva = false; return Promise.resolve(false); } return recibir(b, n, 0, ign); }, va = (u, p) => { u.f = p.f; u.c = p.c; return ya; }, fuera = u => { figuras.delete(u); return ya; };
  const crea = o => { const u = { cansada: false, ef: {}, anim: {}, centro: [0, 0, 0], poner: nada, ...o, ...o.mas }; delete u.mas; figuras.add(u); return Promise.resolve(u); };
  const Sala = { figuras, suelo: [], marcas: new Map(), avisos: new Map(), pilas: [{}, {}, {}, {}], VUELAN, X: c => c, Z: f => f, crearFigura: crea, invocar: async o => { const u = await crea(o); u.cansada = true; return u; }, recibir, golpe: pega, disparar: pega, caminar: (u, l) => va(u, l[l.length - 1]), saltar: va, teleportar: (u, f, c) => va(u, { f, c }), arrastrar: (u, f, c) => va(u, { f, c }), desvanecer: fuera, morir: fuera, quitar: fuera, habilidad: listo, rayo: listo, numero: nada, dibujar: nada, ambientar: listo, ponerCara: nada, ponerDorso: nada, senalar: nada, misReliquias: nada, hoguera: nada, efecto: listo };
  const Reloj = { anim: (ms, fn) => { if (fn) fn(1, 1); return ya; }, espera: listo, cuadro: nada, impacto: nada, t: 0, velocidad: 1, rapido: false };
  const suelto = new Proxy({}, { get: (o, k) => k === 'then' ? undefined : nada });
  const ctx = { Math: M, console: { warn: (...a) => { ctx.avisos.push(a.join(' ')); }, error: console.error, log: console.log }, avisos: [], Sala, Reloj, Curva: {}, setTimeout, clearTimeout, setInterval: nada, clearInterval: nada, addEventListener: nada, navigator: {}, FondoMenu: suelto, Campamento: suelto, Logros: suelto, Ranked: suelto, Streamer: suelto, matchMedia: () => ({ matches: true }), document: el, window: {}, localStorage: { getItem: () => null, setItem: nada },
    Motor: { ...{ aPantalla: () => ({ x: 0, y: 0 }), disparo: listo, nube: listo, estallido: nada, sacudir: nada, polvo: nada, uno: l => l[0], al: (a, b) => a }, pausa: true }, Sonido: suelto, Menu: suelto, Social: suelto, Tutorial: suelto, Creativo: suelto, Repeticion: suelto, ElRefugio: suelto, Mente: dentro || { piensa: async () => null }, Stickers: suelto, Estilo: { de: () => 'prison', mio: () => '' }, Premios: { usa: () => ({}), vale: () => '', texto: () => '', chapa: nada, deOtro: () => '' }, Identidad: suelto, Mesa: suelto, Pregunta: suelto,
    Epico: { inicio: listo, final: nada, quita: nada, caida: fuera }, Registro: { foto: f => ({ nombre: f.id || 'heroe', bando: f.bando }), contar: nada, guardar: listo, callar: nada, limpiar: nada, COLOR: {} }, Carta3D: { crear: async () => el, plana: listo, dorso: listo }, heroeValido: h => h, heroeN: () => 0, HEROES: [], EN_WEB: true };
  // todo junto en una función: dentro de un contexto de vm cada variable global sale muy cara
  let p = lee('partida.js'); p = p.slice(0, p.indexOf('(async () => {\n  CARTAS ='));
  const cambia = (s, a, b) => { if (!s.includes(a)) throw Error('El juego cambió y el simulador no encuentra: ' + a); return s.replace(a, b); };
  // las figuras entran en la lista por orden de uid: no hace falta ordenarlas
  let h = cambia(lee('app/habilidades.js'), "todas = () => [...Sala.figuras].filter(viva).sort((a, b) => a.uid - b.uid)", "todas = () => { const l = []; for (const u of Sala.figuras) if (viva(u)) l.push(u); return l; }");
  // probar otra forma de jugar de la máquina: BOT='rival' (solo un lado, para ver si gana más) o BOT='todos'
  if (env.BOT) h = cambia(h, "|| (a.edificio ? 1 : 0) - (b.edificio ? 1 : 0) ||", "|| (" + (env.BOT === 'todos' ? 'true' : "yo === 'rival'") + " ? (b.heroe ? 1 : 0) - (a.heroe ? 1 : 0) : 0) || (a.edificio ? 1 : 0) - (b.edificio ? 1 : 0) ||");
  if (env.REGLAS) p = cambia(p, p.match(/const SUBITA = .*?;/)[0], 'const ' + env.REGLAS + ';');   // probar otros números: REGLAS='SUBITA = 10, ORO_2 = 1, CARTA_2 = 0' y VIDA_H=10 para la vida del héroe
  if (env.VIDA_H) p = cambia(p, /VIDA = REGLA\.vida;/.exec(p)[0], 'VIDA = ' + env.VIDA_H + ';');
  p = cambia(p, "en = (f, c) => [...Sala.figuras].find(x => x.f === f && (x.c === c || (x.heroe && c >= 0 && c < 5)) && !x.muerta)", "en = (f, c) => { for (const x of Sala.figuras) if (x.f === f && (x.c === c || (x.heroe && c >= 0 && c < 5)) && !x.muerta) return x; }");
  ctx.lista = JSON.parse(JSON.stringify(cartas));
  const sim = `if (${JSON.stringify(env.PRUEBA || '')}) NIVELES.prueba = { ...NIVELES.experto, W: JSON.parse(${JSON.stringify(env.PRUEBA || '{}')}) };   // PRUEBA='{"heroe":2}' crea el nivel «prueba» con otros pesos
    CARTAS = lista; CARTAS.forEach(c => POR[c.id] = c); POR[OVEJA.id] = OVEJA; POR[FANTASMA.id] = FANTASMA; POR[SOMBRA.id] = SOMBRA; POR[BUMERAN2.id] = Object.assign(BUMERAN2, { costo: POR['consumible-bumeran'].costo }); mano = { cartas: [] };
    var robadas = { yo: [], rival: [] }; { const s0 = sacar; sacar = async b => { const c = await s0(b); if (c) robadas[b].push(c.id); return c; }; }
    jugar = async (c, f, k, bando) => { P.est[bando].cartas++; const u = en(f, k), h = heroe(bando); await resuelve(c, f, k, bando, { tipo: 'objeto', a: { nombre: c.nombre }, de: { f: h.f, c: h.c }, a2: { f, c: k } }, u, h); };
    aLaPila = async (b, c) => aBasura(b, c); veRobo = async () => {}; masCarta = () => {}; estados = () => {}; final = () => { fin = true; };
    var n_sub = 0; { const s0 = subita; subita = async () => { const a = B.yo.n, r = await s0(); if (Math.max(B.yo.n, B.rival.n) + 2 > SUBITA && caida) n_sub = 1; return r; }; }
    var choques = {}, haz0 = haz; haz = async (b, a) => { const r = await haz0(b, a), v = {}; for (const u of todas()) { const k = u.f + ',' + u.c; if (v[k]) { const q = 'dos en una casilla tras ' + a.t + ' ' + (a.c || '') + ': ' + [v[k].id, u.id].join(' + '); if (!u.choca) { u.choca = 1; choques[q] = (choques[q] || 0) + 1; } } v[k] = u; } return r; };
    async function simula(sem, mazos, primero, niveles, ventaja, tope = 40, jefe) {
      n_sub = 0; robadas = { yo: [], rival: [] }; const p0 = POR; await empezar({ modo: 'ver', semilla: sem, nombres: ['A', 'B'], mazos, primero, silla: 0, niveles, ventaja, jefe });
      for (const b of ['yo', 'rival']) robadas[b].push(...B[b].mano.map(c => c.id));
      let n = 0; const vidas = []; while (!fin && n++ < tope * 2) { const t = turno, k = B[t].n; await maquina(partida, t); if (!fin && turno === t && B[t].n === k) await haz(t, { t: 'pasar' }); }
      const jug = { yo: [], rival: [] }; P.acciones.forEach(x => x.a.t === 'jugar' && jug[bandoDe(x.s)].push(x.a.c));
      return { dano: jefe ? Jefe.hecho() : 0, gana: !fin ? -1 : caida === 'rival' ? 0 : 1, primero, subita: n_sub, turnos: Math.max(B.yo.n, B.rival.n), rob: [robadas.yo, robadas.rival], jug: [jug.yo, jug.rival], vida: [heroe('yo') ? heroe('yo').vida : 0, heroe('rival') ? heroe('rival').vida : 0] };
    }
    /* ---------- pensar un turno ---------- */
    const deck = [], ids = l => l.map(i => i.endsWith('*') ? gratis(POR[i.slice(0, -1)]) : i.startsWith(IMAGEN + ':') ? (c => fijada(c, c.costo + nu(IMAGEN, 'mas')))(POR[i.slice(IMAGEN.length + 1)]) : POR[i]);
    // un cofre cerrado del rival: en la mitad de los futuros resulta ser un mimic
    const mimicDe = u => { const c = POR[u.carta.replace('edificio-cofre', 'criatura-mimic')]; return { id: c.id.slice(9), carta: c.id, dano: c.dano, danoBase: c.dano }; };
    // pone el tablero tal como lo ve «yo». Lo que no puede saber (mano y mazo del otro, el orden del suyo) se inventa distinto en cada semilla
    function carga(e, yo, s) {
      robadas = { yo: [], rival: [] };
      const r = dado(s ^ 0x5bd1e995), ot = otro(yo); partida++; fin = ocupado = false; caida = null; culpa = ''; salteador = null; turno = yo; azar = dado(s);
      P = { ...e.P, modo: 'ver', semilla: s >>> 0, acciones: [], cola: [], nombres: ['A', 'B'], est: { yo: { bajas: 0, dano: 0, cartas: 0 }, rival: { bajas: 0, dano: 0, cartas: 0 } }, revive: [] };
      Sala.figuras.clear(); for (const u of e.figuras) Sala.figuras.add({ ...u, ...(u.velo && r() < .5 ? mimicDe(u) : {}), ef: { ...u.ef }, usadas: (u.usadas || []).slice(), centro: [0, 0, 0], anim: {}, poner: () => {} });
      suelo = e.suelo.map(x => ({ ...x, visto: { ...x.visto } })); Sala.suelo = suelo; B = nuevo();
      const a = e.B[yo], b = e.B[ot]; B[yo] = { ...a, mano: ids(a.mano), basura: ids(a.basura), mazo: baraja(ids(a.mazo), r) };
      if (deck.length < 12) deck.push(Mazos.completa()); const d = baraja(ids(deck[Math.floor(r() * deck.length)]), r); while (d.length < b.mano + b.mazo) d.push(...d.slice(0, 20)); B[ot] = { ...b, basura: ids(b.basura), mano: d.splice(0, b.mano), mazo: d.splice(0, b.mazo) }; refleja(yo); refleja(ot);
    }
    const huella = () => Cerebro.huella();
    // juega lo pedido y, donde se acabe o ya no se pueda, sigue con el cerebro rápido hasta terminar el turno
    async function turnoDe(b, pasos, N) {
      const p = partida, l = []; for (const a of pasos || []) { if (caida || turno !== b || !legal(b, a)) break; await haz(b, a); l.push([a, huella()]); if (a.t === 'robar') break; }
      if (!caida && turno === b) { const n = P.acciones.length, hs = []; await Cerebro.juega(p, b, N, () => hs.push(huella())); P.acciones.slice(n).forEach((x, i) => l.push([x.a, hs[i]])); }
      if (!caida && turno === b) await haz(b, { t: 'pasar' }); return l;
    }
    function nota(yo) {   // de 0 a 1: qué tan ganada está
      if (caida) return caida === yo ? 0 : 1; const l = todas(), a = heroe(yo), b = heroe(otro(yo)); let s = 0;
      const vh = h => K.vida * h.vida - K.apuro * Math.max(0, 6 - h.vida); s += vh(a) - vh(b);
      for (const u of l) { if (u.heroe || u.bando === NADIE) continue; if (u.cofre) { s += (u.bando === yo ? 1 : -1) * (cartaU(u).costo * .7 + .8 + (TURNOS_COFRE - u.cofre) * .5) * K.mesa; continue; } const c = cartaU(u), en_ = u.bando === yo ? a : b, e = u.bando === yo ? b : a, t = Math.max(1, tope(u) + (c.armadura || 0)), q = Math.min(1, (u.vida + (u.arm || 0)) / t), base = (u.token ? 1 + u.dano : (c.costo || 0) + 1) * (u.edificio ? .6 : 1);
        let v = base * (.45 + .55 * q); if (!u.edificio && u.dano > 0) { const d = Math.abs(e.f - u.f); v += u.dano * (d <= alcanceDe(u) ? K.amenaza : K.cerca * (1 - d / 6)); if (E(u).paralisis || E(u).congelado || E(u).sueno || E(u).ciego) v *= .8; } s += (u.bando === yo ? 1 : -1) * v * K.mesa; }
      s += K.mano * (B[yo].mano.length - B[otro(yo)].mano.length); for (const b of ['yo', 'rival']) s += (b === yo ? 1 : -1) * B[b].mano.reduce((n, c) => n + (c.gratis ? 2.5 : 0), 0); return 1 / (1 + Math.exp(-s / K.escala));
    }
    const K = { vida: 1.6, apuro: 1.2, mesa: 1, amenaza: 1.3, cerca: .5, mano: 1.1, escala: 9, ...JSON.parse(${JSON.stringify(env.NOTA || '{}')}) };
    // estilos con que busca ideas: del más tranquilo al que va a la yugular
    const ESTILOS = [{ ruido: .1 }, { ruido: .1, W: { heroe: 3, peligro: .45, avance: .5 } }, { ruido: .1, W: { peligro: 1.1, guardia: 1 } }, { ruido: 2.5 }, { ruido: 2.5, W: { heroe: 2.6, peligro: .5 } }, { ruido: 5 }, { ruido: 1.2, W: { carta: .1, ocasion: 1 } }];
    const RAPIDO = { ruido: .1 };
    async function prueba(e, yo, s, pasos, N, hondo, vista) {   // un futuro posible: mi turno, su respuesta y los que sigan
      carga(e, yo, s); const l = await turnoDe(yo, pasos, N); if (vista(l)) return; let b = otro(yo); for (let i = 1; i < hondo && !caida; i++) { await turnoDe(b, null, RAPIDO); b = otro(b); } return nota(yo);
    }
    async function piensa(e, yo, cfg) {
      const t0 = Date.now(), ms = cfg.ms || 1e9, base = Math.floor(Math.random() * 2 ** 31), ideas = new Map(), hondo = cfg.hondo || 2; let n = 0; const queda = () => n < cfg.busca && !(n > 14 && ideas.size < 2) && Date.now() - t0 < ms;
      const corta = l => { const i = l.findIndex(x => x[0].t === 'robar'); return i < 0 ? l : l.slice(0, i + 1); }, media = x => x.s / x.n, valor = x => (x.s + .5 * media(x)) / (x.n + .5) - .12 / Math.sqrt(x.n), lista = () => [...ideas.values()].sort((a, b) => valor(b) - valor(a));
      const una = async (s, pasos, N) => {
        let x; const v = await prueba(e, yo, base + s, pasos, N, hondo, l0 => { const l = corta(l0), k = JSON.stringify(l.map(y => y[0])); x = ideas.get(k); if (!x) ideas.set(k, x = { l, s: 0, n: 0, v: new Set() }); return x.v.has(s); });   // si ya se miró esa idea en ese futuro, no se repite la respuesta
        if (v == null) { n += .4; return; } n++; x.v.add(s); x.s += v; x.n++;
      };
      const lluvia = Math.max(4, Math.floor(cfg.busca * .4)); for (let i = 0; i < lluvia && queda(); i++) await una(Math.floor(i / ESTILOS.length) % 4, null, ESTILOS[i % ESTILOS.length]);
      while (queda()) {   // la mitad del tiempo retoca las mejores ideas; la otra las pone a prueba contra otras manos posibles
        const L = lista().slice(0, 6); if (Math.random() < .5) { const x = L[Math.floor(Math.random() * Math.min(4, L.length))], q = x.l.map(y => y[0]).filter(a => a.t !== 'pasar'), k = Math.floor(Math.random() * (q.length + 1)), m = q.slice(0, k); if (Math.random() < .4 && q.length > k + 1) m.push(...q.slice(k + 1)); if (Math.random() < .3) m.push({ t: 'pasar' }); await una(Math.floor(Math.random() * 4), m, ESTILOS[Math.floor(Math.random() * ESTILOS.length)]); }
        else { const x = L.reduce((a, b) => media(b) + .16 / Math.sqrt(b.n) > media(a) + .16 / Math.sqrt(a.n) ? b : a); let s = 0; while (x.v.has(s)) s++; await una(s, x.l.map(y => y[0]), RAPIDO); }
      }
      const L = lista(), x = L[0]; return x && { l: x.l, n, ideas: ideas.size, v: media(x), ms: Date.now() - t0 };
    }
    // para medir: con ese turno, cuántas veces acaba ganando si después los dos siguen con el cerebro rápido
    async function juzga(e, yo, l, veces) { let g = 0; for (let i = 0; i < veces; i++) { await prueba(e, yo, 77000 + i * 13, l && l.map(x => x[0]), RAPIDO, 60, () => false); g += caida ? caida !== yo : nota(yo); } return g / veces; }
    return { simula, piensa, juzga, ajusta: k => Object.assign(K, k), NIVELES, choques, completa: () => Mazos.completa(), iniciales: () => Mazos.iniciales(), temibles: () => Mazos.temibles(), EF, tipo: id => POR[id] };`;
  const S = new Function(...Object.keys(ctx), [lee('app/numeros.js'), lee('app/animaciones.js'), h, lee('app/jefes.js'), lee('app/cerebro.js'), p, lee('app/mazos.js'), sim].join('\n;'))(...Object.values(ctx));
  return { piensa: S.piensa, juzga: S.juzga, ajusta: S.ajusta, siembra: s => { semilla = s; }, juega: (s, mazos, primero, niveles = env.NIVEL && [env.NIVEL, env.NIVEL], ventaja, jefe) => { semilla = s; return S.simula(s, mazos, primero, niveles, ventaja, 40, jefe); }, mazo: s => { semilla = s; return S.completa(); },
    // mazo de medir: 20 cartas, 1 o 2 copias de cada una, de cualquier costo; al menos 5 criaturas de 3 o menos y 11 en total
    libre: s => { semilla = s; const az = l => l[Math.floor(M.random() * l.length)], m = {}, n = () => Object.values(m).reduce((a, b) => a + b, 0), mete = (l, hasta) => { while (n() < hasta) { const c = az(l); if (!m[c.id]) m[c.id] = Math.min(hasta - n(), 1 + Math.floor(M.random() * 2)); } }; const cr = ctx.lista.filter(c => c.tipo === 'criatura'); mete(cr.filter(c => c.costo <= 3), 5); mete(cr, 11); mete(ctx.lista, 20); return Object.entries(m).flatMap(([id, k]) => Array(k).fill(id)); }, avisos: ctx.avisos, S };
};

/* En el juego: la mente vive en un Worker, así pensar no congela la pantalla. Si algo falla devuelve null y el bot juega con el cerebro rápido. */
const Mente = (() => {
  const ARCHIVOS = ['app/numeros.js', 'app/animaciones.js', 'app/habilidades.js', 'app/jefes.js', 'app/cerebro.js', 'partida.js', 'app/mazos.js']; let w = null, abriendo = null, n = 0, rota = 0; const faltan = new Map();
  function cierra() { if (w) w.terminate(); w = abriendo = null; faltan.forEach(f => f(null)); faltan.clear(); }
  async function monta() {
    const t = {}; await Promise.all(ARCHIVOS.map(async a => { const s = [...document.scripts].find(x => (x.getAttribute('src') || '').startsWith(a)), r = await fetch(s ? s.src : a); if (!r.ok) throw Error(a); t[a] = await r.text(); })); t['app/sala.js'] = 'const VUELAN = ' + JSON.stringify(Sala.VUELAN) + ';';
    const u = URL.createObjectURL(new Blob(['Object.hasOwn = Object.hasOwn || ((o, k) => Object.prototype.hasOwnProperty.call(o, k)); const fabricaMente = ' + fabricaMente + `;let m; onmessage = async e => { const d = e.data; try { if (d.t) { m = fabricaMente(f => d.t[f], d.cartas); m.siembra(d.semilla); return postMessage({ n: d.n, r: true }); } postMessage({ n: d.n, r: await m.piensa(d.e, d.yo, d.N) }); } catch (x) { postMessage({ n: d.n, r: null, error: String(x && x.stack || x) }); } };`], { type: 'text/javascript' }));
    w = new Worker(u); URL.revokeObjectURL(u); w.onmessage = e => { const f = faltan.get(e.data.n); faltan.delete(e.data.n); if (e.data.error) console.warn('La mente falló', e.data.error); if (f) f(e.data.r); }; w.onerror = e => { console.warn('La mente se cayó', e.message); rota++; cierra(); };
    if (!await manda({ t, cartas: CARTAS, semilla: Math.floor(Math.random() * 2 ** 31) }, 15000)) throw Error('no arrancó');
  }
  const manda = (d, plazo) => new Promise(r => { const k = ++n, x = setTimeout(() => { if (!faltan.has(k)) return; rota++; cierra(); }, plazo); faltan.set(k, v => { clearTimeout(x); r(v); }); w.postMessage({ n: k, ...d }); });
  const lista = () => rota > 2 ? Promise.resolve(false) : abriendo = abriendo || monta().then(() => true, e => { console.warn('La mente no abre', e); rota++; cierra(); return false; });
  return { lista, async piensa(e, yo, N) { if (!await lista() || !w) return null; return manda({ e, yo, N: { busca: N.busca, hondo: N.hondo, ms: N.ms } }, N.ms * 3 + 4000); } };
})();
