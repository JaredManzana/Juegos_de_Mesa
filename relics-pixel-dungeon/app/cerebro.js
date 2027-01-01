/* Los bots. Hay dos cabezas:
   - el cerebro rápido (este archivo): en cada paso puntúa todo lo que puede hacer (carta, golpe o movimiento), hace lo mejor y vuelve a mirar el tablero.
     La idea que más pesa: aquí se mueve O se ataca, así que quien se acerca primero recibe el primer golpe;
   - la mente (mente.js), de Difícil para arriba: prueba por dentro muchos turnos enteros, imagina la respuesta y elige el mejor, como un programa de ajedrez.
   Ninguna mira tu mano ni tus trampas. ruido: cuánto se despista. flojo: cada cuánto termina antes de tiempo. busca: cuántos futuros prueba. hondo: cuántos turnos mira. ms: lo más que puede tardar en un turno */
const NIVELES = {
  facil: { n: 'Fácil', d: 'Piensa, pero se despista', piensa: 1, ruido: 14, flojo: .12 },
  normal: { n: 'Normal', d: 'Juega bien y va a por ti', piensa: 1, ruido: 1 },
  dificil: { n: 'Difícil', d: 'Prueba jugadas antes de mover', piensa: 1, ruido: .1, busca: 30, hondo: 2, ms: 1800 },
  experto: { n: 'Experto', d: 'Calcula tu respuesta. Buen mazo', piensa: 1, ruido: .1, busca: 70, hondo: 3, ms: 2600, mazo: 1 },
  pesadilla: { n: 'Pesadilla', d: 'Calcula más. +1 de oro por turno', piensa: 1, ruido: .1, busca: 200, hondo: 3, ms: 3500, mazo: 1, ventaja: 1 },
  infernal: { n: 'Infernal', d: 'Mazo temible. +2 de oro por turno', piensa: 1, ruido: .1, busca: 320, hondo: 3, ms: 4200, mazo: 2, ventaja: 2 },
  imposible: { n: 'Imposible', d: 'No perdona. +3 de oro por turno', piensa: 1, ruido: .1, busca: 500, hondo: 3, ms: 5000, mazo: 2, ventaja: 3 }
};
// no salen en el menú. reto: el desafío diario, que está medido con él; rapido: las criaturas del jefe y las mediciones
Object.defineProperties(NIVELES, { reto: { value: { piensa: 1, ruido: 2.6 } }, rapido: { value: { piensa: 1, ruido: .1 } } });
const Cerebro = (() => {
  const BASE = { heroe: 1.5, herir: .55, avance: .3, avanceDano: .14, peligro: .75, ocasion: .6, guardia: .6, quita: .5, carta: .3 }; let W = BASE;
  const dureza = u => u.vida + (u.arm || 0), valor = u => u.heroe ? 6 : (u.token ? u.vida * .6 + u.dano * 1.3 + .4 : cartaU(u).costo + 1) * (u.edificio ? .7 : 1);
  function golpe(a, b, cerca_, vuelve) { let n = Math.max(0, a.dano + masDano(a, b)); if (a.id === 'dm100' && (!cerca_ || (!b.heroe && a.f !== b.f && a.c !== b.c))) n += nu('criatura-dm100', 'mas'); if (a.id === 'mimic-de-ebano' && vuelve && !a.estreno) n *= nu('criatura-mimic-de-ebano', 'veces'); if (a.id === 'cangrejo' && a.f === b.f) n += nu('criatura-cangrejo', 'mas'); if (b.id === 'slime') n = Math.min(nu('criatura-slime', 'tope'), n); if (b.id === 'cangrejo-de-gran-tenaza' && b.bloqueo && !quieta(b)) return 0; return n; }
  const duda = b => ESQUIVA.includes(b.id) && !quieta(b) ? 1 - probEsquiva(b) : 1;
  // lo que vale quitarle n a alguien
  function cobro(n, e, ph = W.heroe) { if (n <= 0) return 0; if (e.heroe) return n >= e.vida ? 400 : n * (ph + 3 * n / e.vida); const d = dureza(e); return duda(e) * (n >= d ? valor(e) + .6 : n / d * valor(e) * W.herir); }
  const llega = (e, f, c, u) => { const d = Math.abs(e.f - f) + (u.heroe ? 0 : Math.abs(e.c - c)); return e.dano > 0 && !e.edificio && !dormida(e) && (E(e).paralisis || 0) < 2 && (E(e).congelado || 0) < 2 && !E(e).sueno && !e.recarga && (d <= alcanceDe(e) || (e.id === 'guardia-de-prision' && !e.cadena && !u.heroe && d <= nu('criatura-guardia-de-prision', 'casillas'))) && (d < 2 || u.heroe || !tapado(e, f, c, u)); };
  const vigila = (e, f, c) => { const d = Math.abs(e.f - f) + Math.abs(e.c - c), m = Math.max(Math.abs(e.f - f), Math.abs(e.c - c)); return e.id === 'centinela' && d <= nu('edificio-centinela', 'casillas') ? (nu('edificio-centinela', 'dano') + nu('edificio-centinela', 'sube')) / 2 : e.id === 'latigo-podrido' && m === 1 ? nu('edificio-latigo-podrido', 'dano') : e.id === 'pilar-electrico' && m === 1 ? nu('edificio-pilar-electrico', 'dano') : e.id === 'dm200' && m === 1 ? 1 : 0; };
  const junto = (e, f, c) => e.heroe ? Math.abs(e.f - f) === 1 : Math.max(Math.abs(e.f - f), Math.abs(e.c - c)) === 1;   // cuerpo a cuerpo, también en diagonal
  // qué tan buena es una casilla para u, pensando en el turno que viene
  function sitio(u, f, c, T) {
    let d = 0, oc = 0; const a = u.alcance != null ? u.alcance : alcanceDe(u);
    for (const e of T.ellos) { if (!e.heroe) { if (llega(e, f, c, u)) d += golpe(e, u, junto(e, f, c)) * duda(u); d += vigila(e, f, c); } }
    if (alli(f, c, 'fuego').length && !(u.uid && noArde(u))) d += REGLA.fuego; if (Math.abs(T.meta.f - f) === 1 && dureza(u) <= T.meta.dano) d += T.meta.dano;   // su héroe o una reliquia lo remata
    if (T.meta.plan) for (const x of T.meta.plan) if (x.cs.some(q => q[0] === f && q[1] === c)) d += jefeDe(T.meta.bando).duele(T.meta, x, B[T.meta.bando].n + 1);   // lo que el jefe avisó
    const cae = d >= dureza(u); for (const e of T.ellos) { const q = dist(e, { f, c }); if (q <= a && apuntable(e) && (q < 2 || e.heroe || !tapado({ f, c, bando: u.bando }, e.f, e.c, u))) oc = Math.max(oc, Math.min(12, cobro(golpe(u, e, junto(e, f, c)), e, T.ph))); }
    let g = 0; if (u.uid && !vuela(u)) for (const s of alli(f, c, 'bomba')) if (s.apagada) g += s.bando === u.bando ? 1.6 : 1;   // recoger la suya o romper la del otro
    if (T.riesgo.length && Math.abs(T.mio.f - f) <= 2) for (const e of T.riesgo) if (Math.abs(e.f - f) + Math.abs(e.c - c) <= a + 1) g += W.guardia * e.dano;
    const lejos = Math.abs(T.meta.f - f);
    return oc * W.ocasion * (cae ? .3 : 1) - W.peligro * (cae ? valor(u) : d / dureza(u) * valor(u) * W.herir) + g - lejos * (W.avance + W.avanceDano * u.dano) * T.prisa;
  }
  function mira(yo) {
    const l = todas(), mio = heroe(yo), meta = heroe(otro(yo)), ellos = l.filter(e => e.bando !== yo), nuestros = l.filter(e => e.bando === yo), ronda = B[yo].n;
    // si la muerte súbita está cerca, quien va perdiendo tiene que arriesgar
    const prisa = ronda >= SUBITA - 6 ? (mio.vida < meta.vida ? 1.5 : mio.vida > meta.vida ? .8 : 1.15) : 1;
    return { yo, l, mio, meta, ellos, nuestros, prisa, ph: W.heroe * prisa, riesgo: ellos.filter(e => esCriatura(e) && dist(e, mio) <= alcanceDe(e) + 2) };
  }
  /* Un cofre cerrado del rival: puede ser un mimic. El bot no mira cuál es (aunque el juego lo sepa): cuenta mitad y mitad, y se atreve según lo que arriesga */
  const GANA = { '': [1.6, 4.5], 'de-oro': [2.2, 5], 'de-cristal': [2, 5.5], 'de-ebano': [3, 8] };
  function tantea(u, e, T) { const k = claseCofre(e.id), [chico, lleno] = GANA[k], p = e.oculta ? .5 : 0, m = POR['criatura-mimic' + (k && '-' + k)].dano, d = dureza(u); return (1 - p) * (chico + lleno * (e.cofre > 2 ? .3 : .5)) - p * (u.heroe ? 0 : !enRecto(u, e) ? 0 : m >= d ? valor(u) : m / d * valor(u) * W.herir); }
  function pelea(u, e, T, letal) {
    if (e.cofre && cerca(u, e)) return tantea(u, e, T);
    const pegado = cerca(u, e), n = golpe(u, e, cerca(u, e)); let v = e.heroe ? (letal ? 500 : cobro(n, e, T.ph)) : cobro(n, e, T.ph); const mata = !e.heroe && n >= dureza(e);
    if (!e.heroe && e.dano > 0) { let am = llega(e, T.mio.f, T.mio.c, T.mio) ? e.dano * T.ph : 0; for (const x of T.nuestros) if (!x.heroe && llega(e, x.f, x.c, x)) am = Math.max(am, Math.min(8, cobro(golpe(e, x, cerca(e, x)), x))); v += am * W.quita * (mata ? duda(e) : .15); }
    if (pegado && (e.heroe || enRecto(u, e)) && !mata && e.dano > 0 && !e.edificio && !quieta(e) && !E(e).ciego && !(E(e).hechizo && u.id === 'sucubo') && !(u.id === 'anciano-monje' && esCriatura(e))) { const c = golpe(e, u, 1, true); v -= (e.heroe ? 1 : duda(u)) * (c >= dureza(u) ? valor(u) : c / dureza(u) * valor(u) * W.herir); }
    if (e.id === 'esqueleto' && mata && cerca(u, e)) v -= dureza(u) <= nu('criatura-esqueleto', 'salto') ? valor(u) : .8; if (e.id === 'gnoll-fiero' && mata && pegado && enRecto(u, e)) v -= e.dano >= dureza(u) ? valor(u) : .8; if (E(e).sueno && !mata) v -= 1.5; return v;
  }
  const dondeDa = (u, e) => { const l = tocables(u, e); return e.jefe && l.includes(e.c) ? e.c : l[0]; };   // a un jefe que se mueve, mejor de lleno
  const relleno = (l, oro) => { const m = Array(oro + 1).fill(0); for (const c of l) for (let o = oro; o >= c; o--) m[o] = Math.max(m[o], m[o - c] + c); return m[oro]; };
  function opciones(yo, N) {
    if (B[yo].elige && nMano(yo) < MANO) return [[99, { t: 'elige', n: B[yo].elige.reduce((m, id, i, l) => POR[id].costo > POR[l[m]].costo ? i : m, 0) }]];
    const T = mira(yo), q = B[yo], G = f => yo === 'yo' ? f : 6 - f, ops = [], ruido = () => Math.random() * N.ruido, listos = T.nuestros.filter(puede);
    const alHeroe = listos.filter(u => blancos(u).includes(T.meta)).reduce((s, u) => s + u.dano, 0), letal = alHeroe >= T.meta.vida, caeSolo = new Set();
    for (const u of listos) {
      for (const e of blancos(u)) { const v = pelea(u, e, T, letal); if (v > 1 && !(e.cofre && cerca(u, e)) && golpe(u, e, cerca(u, e)) >= dureza(e) && duda(e) === 1) caeSolo.add(e); ops.push([v + ruido(), { t: 'atacar', f: G(u.f), c: u.c, a: G(e.f), b: e.heroe ? dondeDa(u, e) : e.c }]); }
      if (u.id === 'dm200' && !E(u).ciego) { const v = pegadas(u).filter(x => !E(x).veneno).reduce((s, x) => s + (x.bando === yo ? -1.2 : 1) * cobro(nu('criatura-dm200', 'veneno') * REGLA.veneno, x, T.ph), 0); if (v > 1) ops.push([v, { t: 'hab', f: G(u.f), c: u.c }]); }
      const aqui = sitio(u, u.f, u.c, T); for (const cam of caminos(u).values()) { if (!cam.length || cam.some(w => alli(w.f, w.c).some(z => z.tipo === 'fuego' || z.tipo === 'telarana' || (z.tipo === 'baba' && z.bando !== yo) || (z.tipo === 'trampa' && z.bando === yo)))) continue; const w = cam[cam.length - 1], cr = T.ellos.some(x => x.id === 'cristal-centinela' && cam.some(z => cerca(x, z))), v = sitio(u, w.f, w.c, T) - aqui - (cr ? (dureza(u) <= nu('edificio-cristal-centinela', 'dano') ? valor(u) : 1.2) : 0) - cam.length * .02; if (v > .1) ops.push([v + ruido() * .3, { t: 'mover', f: G(u.f), c: u.c, cam: cam.map(z => ({ f: G(z.f), c: z.c })) }]); }
    }
    for (const c of PARTES) {   // el héroe y sus reliquias, contra quien tengan delante
      const e = delante(T.mio, c); if (!e) continue; if (e.cofre) { const v = tantea(T.mio, e, T); if (v > .1) ops.push([v + ruido() * .3, { t: 'atacar', f: G(T.mio.f), c, a: G(e.f), b: c }]); continue; } const n = golpe(T.mio, e, true), mata = n >= dureza(e), r = (!mata && devuelve(e)) || (mata && e.id === 'gnoll-fiero') ? golpe(e, T.mio, true, true) : mata && e.id === 'esqueleto' ? nu('criatura-esqueleto', 'salto') : 0;
      const v = cobro(n, e, T.ph) + (mata ? e.dano * T.ph * W.quita : 0) - cobro(r, T.mio, T.ph) - (E(e).sueno && !mata ? 1.5 : 0); if (v > .1) ops.push([v + ruido() * .3, { t: 'atacar', f: G(T.mio.f), c, a: G(e.f), b: c }]);
    }
    const paga = q.mano.filter(c => c.costo <= q.oro), cuerpos = q.mano.filter(c => c.tipo === 'criatura' || c.tipo === 'edificio').map(c => c.costo), vistas = new Set(), llenas = T.nuestros.length > 9;
    for (const c of paga) {
      if (vistas.has(idDe(c))) continue; vistas.add(idDe(c)); const e = objeto(c), resto = cuerpos.slice(); if (!e && c.tipo !== 'trampa') resto.splice(resto.indexOf(c.costo), 1); const lleno = e ? 0 : relleno(resto, q.oro - c.costo), r = ruido(), h = T.mio;
      const fig = c.tipo === 'criatura' ? { id: c.id.slice(9), carta: c.id, bando: yo, vida: c.vida, arm: c.armadura, dano: c.dano, alcance: c.alcance, ef: {} } : null;
      for (let f = fig ? filaDe(yo) : e ? 0 : 1, f1 = fig ? f : e ? 6 : 5; f <= f1; f++) for (let k = 0; k < 5; k++) if ((!cierra(c) || f === filaDe(yo)) && vale(c, f, k, yo)) {
        const u = en(f, k), L = yo === 'yo' ? 6 - f : f; let v;
        if (fig) v = llenas ? 0 : 2.4 + c.costo + lleno * .6 + .6 * (sitio(fig, f, k, T) + (Math.abs(T.meta.f - f) + 1) * (W.avance + W.avanceDano * c.dano) * T.prisa);
        else if (c.tipo === 'edificio') v = 1.4 + c.costo * .7 + lleno * .5 - Math.abs(L - 2) * .5 - Math.abs(k - 2) * .2 + Math.min(2, T.ellos.filter(x => esCriatura(x) && Math.abs(x.f - f) + Math.abs(x.c - k) <= 2).length * .6);
        else if (c.tipo === 'trampa') v = f < 2 || f > 4 ? 0 : 1.2 + c.costo * .35 + T.ellos.filter(x => esCriatura(x) && !vuela(x) && Math.abs(x.f - f) + Math.abs(x.c - k) <= 2 && dist(x, h) > Math.abs(h.f - f)).length * .7;
        else { v = e.ia({ u, f, k, b: yo, h }) - c.costo * (e.vuelve ? .5 : W.carta); if (u && u.bando !== yo && caeSolo.has(u)) v *= .3; if (u && !u.heroe && u.bando !== yo && T.riesgo.includes(u)) v += u.dano * .5; if (v < 1.6) v = 0; }
        if (v > 1.2) ops.push([v + r, conDos({ t: 'jugar', c: idDe(c), f: G(f), k }, c, f, k, yo)]);
      }
    }
    return ops.sort((a, b) => b[0] - a[0]);
  }
  // lo que este bot puede ver, listo para mandárselo a la mente. De la mano y el mazo del otro solo va el número de cartas; las trampas sin descubrir no van
  const plana = o => { const r = {}; for (const k in o) { const v = o[k]; if (v === null || typeof v !== 'object' && typeof v !== 'function' && typeof v !== 'symbol') r[k] = v; } return r; };
  function foto(yo) {
    const id = l => l.map(c => c.gratis ? c.id + '*' : idDe(c)), b = otro(yo), q = B[b], numeros = ({ oro, max, n, bono, ankh }) => ({ oro, max, n, bono: bono || 0, ankh: ankh || 0 });
    return { P: { silla: P.silla, primero: P.primero, ventaja: P.ventaja || 0, uid: P.uid }, figuras: todas().map(u => ({ ...plana(u), ...(u.oculta && u.bando !== yo ? { velo: true, id: 'cofre' + (claseCofre(u.id) && '-' + claseCofre(u.id)), carta: 'edificio-cofre' + (claseCofre(u.id) && '-' + claseCofre(u.id)), dano: 0, danoBase: 0 } : {}), ef: { ...u.ef }, usadas: (u.usadas || []).slice() })), suelo: suelo.filter(s => s.tipo !== 'trampa' || s.bando === yo || (s.visto && s.visto[yo])).map(s => ({ ...plana(s), visto: { ...s.visto } })),
      B: { [yo]: { ...numeros(B[yo]), ultima: B[yo].ultima, elige: B[yo].elige, mano: id(B[yo].mano), mazo: id(B[yo].mazo).sort(), basura: id(B[yo].basura) }, [b]: { ...numeros(q), ultima: q.ultima && (cierra(POR[q.ultima]) || POR[q.ultima].tipo === 'trampa') ? null : q.ultima, mano: nMano(b), mazo: q.mazo.length, basura: id(q.basura) } } };
  }
  const huella = () => todas().map(u => [u.oculta ? 'cofre' : u.id || 'h', u.bando[0], u.f, u.c, u.vida, u.arm || 0].join()).join(';');
  // como en ajedrez: pide un plan para todo el turno y lo va jugando; si algo sale distinto (una esquiva, una carta robada), vuelve a pensar
  async function calcula(p, yo, N, { sigue, hace, libreYa }) {
    let plan = [], veces = 0, gasto = 0; await libreYa();
    for (let i = 0; i < 60 && sigue(); i++) {
      if (!plan.length) { if (veces > 9) return false; const t0 = Date.now(), tope = N.ms || 1e9; P.piensa = true; estados(); const r = await Mente.piensa(foto(yo), yo, { ...N, busca: veces ? Math.ceil(N.busca * .6) : N.busca, ms: Math.max(tope * .12, Math.min(tope * .6, tope - gasto)) }); if (p === partida) { P.piensa = false; estados(); } gasto += Date.now() - t0; veces++; if (!sigue()) return true; if (!r || !r.l.length) return false; plan = r.l.slice(); }
      const [a, h] = plan.shift(); if (!legal(yo, a)) { plan = []; continue; } if (!await hace(a)) return !sigue() || a.t === 'pasar'; if (a.t === 'robar' || h !== huella()) plan = []; await Reloj.espera(a.t === 'jugar' ? 250 : 180);
    }
    return !sigue();
  }
  async function juega(p, yo, N, hecho) {
    W = N.W ? { ...BASE, ...N.W } : BASE;
    const q = B[yo], sigue = () => !caida && !fin && p === partida && turno === yo, libreYa = async () => { while (ocupado && p === partida) await new Promise(r => setTimeout(r, 30)); };
    const hace = async a => { await libreYa(); if (!sigue()) return false; if (!legal(yo, a)) { console.warn('La máquina pensó algo no válido', JSON.stringify(a)); return false; } await haz(yo, a); if (hecho) hecho(); await libreYa(); return sigue(); };
    if (N.busca && await calcula(p, yo, N, { sigue, hace, libreYa })) return; if (!sigue()) return;   // si la mente no responde, sigue con el cerebro rápido
    await libreYa(); if (!N.busca) await Reloj.espera(700);
    for (let i = 0; i < 45 && sigue(); i++) {
      if (N.flojo && i && Math.random() < N.flojo) break;   // se distrae y termina el turno antes de tiempo
      const [o] = opciones(yo, N); if (o && o[0] > .1) { if (!await hace(o[1])) { if (!sigue()) return; break; } await Reloj.espera(o[1].t === 'jugar' ? 250 : 180); continue; }
      if (!jefeDe(yo) && q.oro >= COSTO_ROBAR && q.mano.length < MANO && q.mazo.length + q.basura.length > 4) { if (!await hace({ t: 'robar' })) return; continue; } break;
    }
    await hace({ t: 'pasar' });
  }
  return { juega, golpe, huella };
})();
