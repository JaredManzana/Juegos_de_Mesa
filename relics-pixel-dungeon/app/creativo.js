/* Modo creativo: un tablero libre para probar cartas. Quien juega maneja los dos lados, saca cualquier carta del catálogo y no gasta oro.
   La partida es la de siempre (partida.js) con P.modo «creativo»; P.lado dice de quién es la mano que se ve. No da victorias, gotas ni logros de partida. */
const Creativo = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let filtro, obs, borra = false, listo = false; const si = () => P.modo === 'creativo' && !fin;
  // cambia la mano que se ve por la del otro lado
  async function mano_(b) {
    if (P.lado === b) return; const d = P.lado; B[d].mano = mano.cartas.map(o => o.carta); mano.elegida = null; mano.cartas.splice(0).forEach(o => o.el.remove()); P.lado = b; document.body.dataset.lado = b;
    const l = B[b].mano.splice(0), p = partida; for (const c of l) { if (p !== partida) return; await mano.meter(c); }
  }
  const lado_ = async b => { if (!si() || ocupado || P.auto || P.lado === b) return; apaga(); await solo(async () => { await mano_(b); turno = b; }); anuncia(b === 'yo' ? 'Tu lado' : 'Lado del rival', b === 'yo' ? 'yo mio' : b, 'Lo manejas tú', 800); };
  async function mete(id) {
    if (!si() || ocupado || !Object.hasOwn(POR, id)) return false; if (mano.cartas.length >= MANO) { avisa(`La mano está llena: máximo ${MANO} cartas. Juega alguna o vacíala.`, true); return false; }
    let ok = true; await solo(async () => { await mano.meter(id === IMAGEN ? espejoDe(P.lado) : POR[id]); }); cuenta(); Logros.da('creativo'); Logros.suma('creativo'); return ok;
  }
  // un héroe que cae vuelve con toda su vida, para seguir probando
  async function renace(h) { h.vida = VIDA; h.arm = 0; h.ef = {}; anuncia(h.bando === 'yo' ? 'Tu héroe cayó' : 'El héroe rival cayó', h.bando + ' fuerte', 'Vuelve con toda su vida', 1700); await Reloj.espera(700); }

  /* ----- catálogo ----- */
  function avisa(t, mal) { const e = $('#cat-nota'); e.textContent = t; e.classList.toggle('mal', !!mal); if (mal) Sonido.suena('error'); }
  function cuenta() { const n = {}; mano.cartas.forEach(o => { const i = idDe(o.carta); n[i] = (n[i] || 0) + 1; }); $('#cat-cartas').querySelectorAll('.carta').forEach(d => { const k = n[d.dataset.id] || 0; d.classList.toggle('puesta', !!k); d.querySelector('.van').textContent = k ? '×' + k : ''; }); $('#catalogo').querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === P.lado)); avisa(`En ${P.lado === 'yo' ? 'tu mano' : 'la mano del rival'}: ${mano.cartas.length} de ${MANO}`); }
  function monta() {
    if (listo) return; listo = true; const r = $('#cat-cartas'); filtro = Filtros.crear($('#catalogo .filtros'), o => { if (o) r.append(...[...r.children].sort((a, b) => filtro.compara(POR[a.dataset.id], POR[b.dataset.id]))); filtra(); r.scrollTop = 0; }, 'creativo', 'tipo');
    obs = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { obs.unobserve(e.target); Mazos.dibuja(e.target.querySelector('.mini'), POR[e.target.dataset.id]); } }), { root: r, rootMargin: '300px' });
    [...CARTAS].sort(filtro.compara).forEach(c => {
      const d = el('div', 'carta'), b = el('button', 'mini'); d.dataset.id = c.id; b.setAttribute('aria-label', 'Sacar ' + c.nombre); let largo = 0, miro = false; const mira = () => { miro = true; verCarta(c); };
      b.onpointerdown = e => { miro = false; if (!e.button) largo = setTimeout(mira, 430); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => clearTimeout(largo); b.oncontextmenu = e => { e.preventDefault(); clearTimeout(largo); if (!miro) mira(); };
      b.onclick = async () => { if (miro) return miro = false; if (await mete(c.id)) d.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'none' }], 160); }; d.append(b, el('b', 'van'), el('span', 'nom', c.nombre)); r.append(d); obs.observe(d);
    });
  }
  function filtra() { let n = 0; $('#cat-cartas').querySelectorAll('.carta').forEach(d => { const v = filtro.pasa(POR[d.dataset.id]); d.hidden = !v; n += v; }); $('#cat-nada').hidden = !!n; }
  function catalogo() { if (!si() || P.auto) return; apaga(); monta(); $('#trucos').classList.remove('ve'); $('#catalogo').classList.add('ve'); cuenta(); }
  const cierra = () => { $('#catalogo').classList.remove('ve'); $('#trucos').classList.remove('ve'); };

  /* ----- herramientas ----- */
  const apaga = () => { if (borra) { borra = false; ayuda(); } };
  const quitaFicha = async u => { Object.assign(u, { tapada: false }); await Sala.desvanecer(u); u.muerta = true; };
  const TRUCOS = {
    async maquina() { const b = P.lado, p = partida; await solo(async () => { await mano_(otro(b)); P.auto = true; for (const q of ['yo', 'rival']) B[q].oro = B[q].max = MAX_ORO; }); if (p !== partida) return; estados(); try { await Cerebro.juega(p, b, NIVELES.normal); } finally { if (p === partida && P.auto) { P.auto = false; estados(); } } },
    actuar: () => solo(async () => { Sala.figuras.forEach(f => { f.cansada = f.actuo = f.antes = false; f.recarga = 0; f.usadas = []; }); dice('Todos pueden moverse y atacar otra vez.'); }),
    curar: () => solo(async () => { for (const u of todas()) { u.vida = Math.max(u.vida, tope(u)); if (u.heroe) u.ef = {}; Motor.estallido(u.centro, ['#8dff9a', '#ffffff'], 10); } Sonido.suena('oro', .6); }),
    robar: () => mano.cartas.length >= MANO ? niega(`La mano está llena: máximo ${MANO} cartas.`) : haz(P.lado, { t: 'robar' }),
    borrar() { borra = true; limpiar(); ayuda('Toca una ficha o una trampa para borrarla.'); },
    async mano() { await solo(async () => { mano.elegida = null; mano.cartas.splice(0).forEach(o => o.el.remove()); }); },
    vaciar: () => solo(async () => { await Promise.all(todas().filter(u => !u.heroe).map(quitaFicha)); limpiaSuelo(); for (const b of ['yo', 'rival']) { const h = heroe(b); h.vida = VIDA; h.arm = 0; h.ef = {}; h.usadas = []; } })
  };
  // tocar el tablero con «borrar» encendido
  function toca(f, c, u) {
    if (!borra) return false; const s = suelo.filter(x => x.f === f && x.c === c); if (ocupado) return true; if (u && u.heroe) { niega('Los héroes no se borran.'); return true; } if (!u && !s.length) { apaga(); return true; }
    solo(async () => { if (u) await quitaFicha(u); else s.forEach(quita); }).then(() => borra && ayuda('Toca otra para borrarla, o una casilla vacía para terminar.')); return true;
  }
  function pinta() { const b = $('#b-lado'), y = P.lado === 'yo', t = y ? 'Tu lado' : 'Lado del rival'; if (b.querySelector('b').textContent !== t) b.querySelector('b').textContent = t; b.classList.toggle('rival', !y); b.disabled = $('#b-cartas').disabled = $('#b-trucos').disabled = !!P.auto; }

  async function empieza(id, practica) {
    cierra(); borra = false; document.body.dataset.lado = 'yo'; Mesa.estado({ estado: 'creativo' }); const h = Identidad.heroe(), r = HEROES.map(x => x[0]).filter(x => x !== h);
    await empezar({ modo: 'creativo', practica: !!practica, silla: 0, primero: 0, nombres: ['Tú', 'Rival'], nombreMio: Identidad.nombre(), heroes: [h, r[Math.floor(Math.random() * r.length)]], mazos: [Mazos.completa(), Mazos.completa()], adornos: [Mesa.adorno(), {}] });
    if (!si()) return; if (practica) await muneco(); if (Object.hasOwn(POR, id || '')) { await mete(id); dice(`${POR[id].nombre} está en tu mano. Ponla donde quieras.`, 5000); } else catalogo();
  }
  // el muñeco de práctica: una oveja del juego que no muere. Se vuelve a llenar sola después de cada golpe
  async function muneco() {
    await nueva(OVEJA, 2, 2, 'rival', { vida: 999, tope: 999 }); const f = en(2, 2); if (!f) return;
    const t = setInterval(() => { if (!P.practica || en(f.f, f.c) !== f && !todas().includes(f)) return clearInterval(t); if (f.vida < 999) f.vida = 999; f.ef = {}; f.dis = 0; }, 150);
  }
  function iniciar() {
    $('#b-cartas').onclick = catalogo; $('#b-lado').onclick = () => lado_(otro(P.lado)); $('#b-trucos').onclick = () => si() && !P.auto && (apaga(), $('#trucos').classList.toggle('ve'));
    $('#catalogo').querySelectorAll('[data-l]').forEach(b => b.onclick = async () => { await lado_(b.dataset.l); cuenta(); }); $('#cat-vacia').onclick = async () => { await TRUCOS.mano(); cuenta(); };
    document.querySelectorAll('#catalogo .cierra,#trucos .cierra').forEach(b => b.onclick = cierra); for (const i of ['#catalogo', '#trucos']) $(i).addEventListener('click', e => e.target === $(i) && cierra());
    $('#trucos').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { cierra(); if (!si()) return; if (!libre()) return niega('Espera a que acabe la jugada.'); if (b.dataset.t !== 'borrar') apaga(); TRUCOS[b.dataset.t](); }); addEventListener('keydown', e => e.key === 'Escape' && !$('#ver').classList.contains('ve') && !$('#hoja-f').classList.contains('ve') && cierra());
  }
  return { iniciar, empieza, mano: mano_, mete, renace, toca, pinta, catalogo, cierra };
})();
