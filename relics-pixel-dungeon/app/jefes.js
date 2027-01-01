/* Jefes: ocupan la fila entera del héroe rival, sin mazo ni oro. Avisan su golpe un turno antes y lo sueltan al empezar el suyo; entre medias juegan sus criaturas y su cuerpo.
   P.jefe dice cuál es. Todo pasa dentro de la jugada «pasar», con azar(): quien mira ve lo mismo. Se mide con herramientas/simulador/jefe.cjs */
ANIMACIONES['@goo'] = { hoja: 'enemigos/goo.png', w: 20, h: 14, sangre: '', alza: .3, a: { reposo: { fps: 8, bucle: true, c: [2, 1, 0, 0, 1] }, hincha: { fps: 16, bucle: true, c: [4, 3, 2, 1, 0] }, usar: { fps: 14, bucle: false, c: [4, 3, 2, 1, 0, 5] }, atacar: { fps: 15, bucle: false, c: [8, 9, 10] }, morir: { fps: 8, bucle: false, c: [5, 6, 7] } } };
ANIMACIONES['@tengu'] = { hoja: 'enemigos/tengu.png', w: 14, h: 16, sangre: '#bb0000', alza: .3, a: { reposo: { fps: 2, bucle: true, c: [0, 0, 0, 1] }, hincha: { fps: 5, bucle: true, c: [6, 0, 6, 1] }, usar: { fps: 11, bucle: false, c: [6, 7, 7, 7, 0] }, atacar: { fps: 15, bucle: false, c: [6, 7, 7, 0] }, esfuma: { fps: 22, bucle: false, c: [5, 4, 3, 2] }, llega: { fps: 16, bucle: false, c: [2, 3, 4, 5, 0] }, morir: { fps: 8, bucle: false, c: [8, 9, 10, 10, 10, 10] } } };
ANIMACIONES['sombra-de-tengu'] = { ...ANIMACIONES['@tengu'], hoja: 'enemigos/tengu_sombra.png', sangre: '#8a5cff' };
const JEFES = {
  goo: {
    nombre: 'Goo', al: 'al Goo', titulo: 'El Goo de las alcantarillas', texto: 'Una masa enorme que se lo traga todo.', vida: 40, dano: 1, esc: 2.5, tinte: [.55, .8, .35, .16], sala: 'sewers', furia: 20,
    trucos: [['Se hincha', 'Marca las filas que tiene cerca y al turno siguiente revienta contra todo lo que siga ahí. Siempre deja una casilla libre en cada fila: métete ahí.'], ['Cieno', 'Tocarlo mancha de cieno, y al reventar deja charcos que también manchan. Quita vida dos turnos, pero se lava con agua: muévete a una casilla de los lados del tablero.'], ['Agua', 'Si en un turno no lo hieres, el agua cura 2 de vida a sus pequeños goos. Él no se cura.'], ['Pequeños goos', 'Suelta de a dos trozos suyos que van a por tu héroe, pero nunca en el turno en que se hincha.'], ['Crece', 'Cada pocos turnos su golpe llega una fila más lejos, hasta alcanzar a tu héroe. Después vuelve a empezar desde una sola fila. A media vida se enfurece y se hincha más seguido.']],
    // Como en Shattered: se hincha un turno, avisando, y al siguiente golpea muy fuerte lo que tiene cerca. n: su turno, desde 1
    // 6: alcanza al héroe. Tras llegar ahí vuelve a 1 fila (h.desde: el turno de ese primer golpe corto) y crece otra vez, una cada 2 turnos
    filas: (h, n) => Math.min(6, h.desde ? 1 + Math.floor((n - h.desde) / 2) : 2 + (h.furia ? 1 : 0) + Math.floor(Math.max(0, n - 4) / 2)),
    carga: (h, n) => h.furia ? n % 3 !== 0 : n % 2 === 0,
    planea(h, n) {
      if (!this.carga(h, n)) return []; if (h.lleno) { h.lleno = false; h.desde = n; } const k = this.filas(h, n), l = []; if (k > 5) h.lleno = true;
      for (let i = 1; i <= k; i++) { const libre = Math.floor(azar() * 5); for (let c = 0; c < 5; c++) if (c !== libre) l.push([h.f + adelante(h.bando) * i, c]); }   // en cada fila queda 1 casilla a salvo
      return [{ que: 'hincha', filas: k, cs: l }];
    },
    fuerza: n => Math.max(0, Math.floor((n - 5) / 4)),   // cuánto pega de más según el turno
    duele: (h, x, n) => 4 + JEFES.goo.fuerza(n),
    frase: x => x.filas > 5 ? 'revienta y alcanza a tu héroe' : `revienta en ${x.filas} filas`,
    async suelta(h, x, n) {
      const riv = otro(h.bando), dn = this.duele(h, x, n), suyo = x.filas > 5 && heroe(riv); await aviso(h, '¡Revienta!'); h.poner('usar'); const e0 = h.esc; Sonido.suena('gas');
      await Reloj.anim(260, k => { h.esc = e0 * (1 + .3 * k); }, Curva.entra); explota(x.cs.filter(q => dentro(...q)), CIENO, 'caida', 1.6); Reloj.anim(420, k => { h.esc = e0 * (1.3 - .3 * k); }).then(() => { h.esc = e0; });
      await area(x.cs, dn, null, u => u.bando === riv && !u.heroe); if (caida) return; if (suyo && viva(suyo)) { suyo.tocado = null; await herir(suyo, 2 + this.fuerza(n), null); if (caida) return; }
      const l = x.cs.filter(q => dentro(...q) && !en(...q) && !alli(...q, 'baba').length); for (let i = 0; i < (h.furia ? 3 : 2) && l.length; i++) { const [q] = l.splice(Math.floor(azar() * l.length), 1); deja({ tipo: 'baba', f: q[0], c: q[1], bando: h.bando, turnos: 3 }); }
    },
    async despues(h, n) {   // al acabar su turno: suelta trozos (2, y nunca si le toca hincharse) y el agua cura a los que tenga
      suelo.filter(s => s.tipo === 'baba').forEach(s => { if (--s.turnos <= 0) quita(s); });
      if (n > 1 && !this.carga(h, n)) for (let q = 0; q < 2; q++) { const l = celdas().filter(([f, c]) => f === filaDe(h.bando) && !en(f, c)); if (l.length && todas().filter(u => u.bando === h.bando && !u.heroe).length < 6) { await aviso(h, 'Suelta un trozo'); await nueva(POR['criatura-pequeno-goo'], ...alAzar(l), h.bando, { token: true, vida: 2 + (h.furia ? 1 : 0), dano: 1 + Math.floor((this.fuerza(n) + (h.furia ? 1 : 0)) / 2) }); } }
      if (h.vida >= h.antes) { const l = todas().filter(u => u.bando === h.bando && !u.heroe && u.vida < tope(u)); if (l.length) { Sonido.suena('cura'); await aviso(h, 'Nadie lo hirió: el agua cura a los suyos'); l.forEach(u => curar(u, 2)); } }
    },
    alTocar: (u, j) => pon(u, 'cieno', 2, j),
    airado: 'Ahora se hincha más seguido y llega más lejos', letrero: l => 'Hinchado: ' + l, avisa: l => 'Se hincha: ' + l, suena: 'gas',
    habla: u => u.plan && u.plan.length ? ` Se hincha: en su turno ${u.plan.map(JEFES.goo.frase).join(' y ')}. Saca a los tuyos de lo marcado.` : ' Ahora no está hinchado: es el momento de pegarle.'
  },
  /* Tengu, como en Shattered: se esfuma y salta entre troncos cada vez que le aciertan, siembra trampas, tira shurikens y usa sus tres artes (fuego, rayos y bomba).
     No tiene mazo: cada turno recibe oro nuevo y una mano al azar de trampas y arrojadizos, y los juega con las mismas reglas que cualquiera.
     Anuncia un arte cada turno, sacada de una bolsa: no repite ninguna hasta haberlas usado todas */
  tengu: {
    nombre: 'Tengu', al: 'a Tengu', titulo: 'Tengu, maestro de las sombras', texto: 'Nunca está donde lo buscas.', vida: 20, dano: 1, esc: 1.45, sala: 'prison', musica: 'prison_boss', furia: 10, por: 5, todos: true, doble: true, mas: { humo: true, troncos: true },
    trucos: [['Llegas preparado', 'Contra él empiezas con 25 de vida y recibes 3 de oro más cada turno.'], ['Salta entre troncos', 'Golpéalo en su propia casilla y le haces el doble. Si le das a un tronco, el daño es normal. Cada vez que le aciertas de lleno, salta a otro sitio.'], ['Sombras', 'Llama a una por turno, hasta 5. Tiran shurikens a 3 casillas y reaparecen donde más les conviene, pero solo una a la vez va a por tu héroe. Un cuerpo en medio tapa el tiro. Son parte de él: cada golpe a una le quita 2 de vida a Tengu, y 5 más si cae.'], ['Trampas y bombas', 'Cada turno gasta 15 de oro: hasta 2 trampas y 1 bomba. Nunca esconde una trampa debajo de una criatura.'], ['Artes ninja', 'Marca casillas un turno antes. Abanico de fuego, descarga en damero (primero unas casillas y luego las otras), lluvia de shurikens por columnas, cadena que devuelve a los tuyos atrás y cortina de humo que esconde a sus sombras.'], ['A media vida', 'Se enfurece: llama a 2 sombras, suma la bomba enorme y usa dos artes a la vez.']],
    oro: n => n <= 2 ? 8 : 15, MAX_SOMBRAS: 5, MAX_TRAMPAS: 6, LAZO: 5, ROCE: 2, apoyo: { oro: 3, vida: 25 },   // apoyo: lo que recibe de más quien pelea contra él
   
    // lo que no le sirve o le estropea lo suyo: semillas, ovejas, agua, y lo que solo vale para criaturas que caminan
    NO: /semilla|ciegahierba|rebano|lana|acuatica|tormenta|salto|bumeran|miel|clarividencia|adrenalina/, esBomba: c => c.tipo === 'arrojadizo' && /bomba/.test(c.id),
    reparte(b) { const q = B[b], saca = (l, n) => { const r = []; while (r.length < n && l.length) r.push(l.splice(Math.floor(azar() * l.length), 1)[0]); return r; }, tiros = CARTAS.filter(c => c.tipo === 'arrojadizo' && !this.NO.test(c.id)); q.puso = { trampa: 0, bomba: 0 }; q.mano = [...saca(CARTAS.filter(c => c.tipo === 'trampa'), 2), ...saca(tiros.filter(this.esBomba), 1), ...saca(tiros.filter(c => !this.esBomba(c)), 2)]; },
    veta: (c, b) => { const p = B[b].puso || { trampa: 0, bomba: 0 }; return c.tipo === 'trampa' ? p.trampa >= 2 || suelo.filter(s => s.tipo === 'trampa' && s.bando === b).length >= JEFES.tengu.MAX_TRAMPAS : JEFES.tengu.esBomba(c) && p.bomba >= 1; },
    gasta(c, b) { const p = B[b].puso; if (!p) return; if (c.tipo === 'trampa') p.trampa++; else if (this.esBomba(c)) p.bomba++; },
    sombras: h => todas().filter(u => u.id === 'sombra-de-tengu' && u.bando === h.bando), presas: h => todas().filter(u => u.bando !== h.bando && !u.heroe),
    // lo que vale para una sombra estar en esa casilla: a quién alcanza menos quién la alcanza
    acecha(u, f, c, h) { const riv = heroe(otro(h.bando)); return !!riv && [0, 1, 2, 3, 4].some(k => Math.abs(riv.f - f) + Math.abs(k - c) <= SOMBRA.alcance && !tapado({ f, c, bando: h.bando }, riv.f, k, u)); },
    puntua(u, f, c, h) {
      const o = { f, c, bando: u.bando }; let v = this.acecha(u, f, c, h) ? 4.2 : 0;
      let susto = 0; for (const e of this.presas(h)) { const d = dist(e, o); if (d <= SOMBRA.alcance && apuntable(e) && !e.oculta && !tapado(o, e.f, e.c, u)) v = Math.max(v, e.vida + (e.arm || 0) <= SOMBRA.dano ? 3 + val(e) * .5 : 1 + e.dano * .35 + .8 / (e.vida + (e.arm || 0))); if (esCriatura(e) && e.dano > 0 && !quieta(e) && d <= alcanceDe(e) + velocidad(e)) susto += e.dano * .22; }
      return v - Math.min(2.4, susto) - (alli(f, c, 'fuego').length ? 3 : 0) + (u.f === f && u.c === c ? .35 : 0) - Math.abs(c - 2) * .03;
    },
    // solo una a la vez se pone a tiro del héroe (dos con Tengu furioso); las demás cuidan el tablero
    libre(h, otras) { return (h.furia ? 2 : 1) - otras.filter(([u, f, c]) => this.acecha(u, f, c, h)).length > 0; },
    mejor(u, l, h) { let m = null, v = -99; for (const [f, c] of l) { const p = this.puntua(u, f, c, h); if (p > v + 1e-9) { v = p; m = [f, c]; } } return m; },
    async llama(h) {
      if (this.sombras(h).length >= this.MAX_SOMBRAS || B[h.bando].n < 2) return; const l = destinosTp(h), va = this.libre(h, this.sombras(h).map(u => [u, u.f, u.c])), cerca_ = l.filter(([f, c]) => Math.abs(f - h.f) <= 3 && (va || !this.acecha({ bando: h.bando }, f, c, h))), m = this.mejor({ bando: h.bando }, cerca_.length ? cerca_ : l, h); if (!m) return;
      Sonido.suena('humo-ninja'); await nueva(SOMBRA, ...m, h.bando, { token: true, humo: true });
    },
    // antes de jugar, todas a la vez: humo, y aparecen donde más daño hacen. La que tiene raíces, hielo o sueño se queda
    async llega(h) {
      const van = [], tomadas = new Set(), k = q => q.join(), todas_ = this.sombras(h), fija = u => quieta(u) || !!E(u).raices, puestas = todas_.filter(fija).map(u => [u, u.f, u.c]);
      for (const u of todas_) { if (fija(u)) continue; const va = this.libre(h, puestas), m = this.mejor(u, [[u.f, u.c], ...destinosTp(u).filter(q => !tomadas.has(k(q)))].filter(q => va || !this.acecha(u, ...q, h)), h); if (m) puestas.push([u, ...m]); if (m && (m[0] !== u.f || m[1] !== u.c)) { tomadas.add(k(m)); van.push([u, m]); } }
      if (!van.length) return; Sonido.suena('humo-ninja'); await Promise.all(van.map(([u, m]) => Sala.teleportar(u, ...m))); for (const [u] of van) if (viva(u) && !caida) await pisar(u);
    },
    async salta(h) { const l = [0, 1, 2, 3, 4].filter(c => c !== h.c); Sonido.suena('humo-ninja'); await Sala.teleportar(h, h.f, l[Math.floor(azar() * l.length)]); },
    async alHerido(h, j) { if (h.tocado !== h.c) return; if (j) (j.hab = j.hab || []).push('Tengu salta a otro sitio'); await this.salta(h); },
    // cada sombra es parte de él: si cae, a él también le duele
    async alCaer(j, b) { const h = heroe(b), n = this.LAZO; if (!viva(h) || caida) return; await aviso(h, `Pierde una sombra: -${n}`, j); await herir(h, n, null); },
    async alRozar(j, b) { const h = heroe(b); if (viva(h) && !caida) await herir(h, this.ROCE, null); },
    async alFuria(h) { Sala.hoguera({ c: 2, f: 1, color: [.62, .3, 1], tenue: .78, tono: [.92, .84, 1.12] }); h.bolsa = ['bombazo']; await this.llama(h); await this.llama(h); },
    async despues(h, n) {
      const b = h.bando; B[b].mano = []; B[b].basura = []; if (Sala.pilas[3]) { Sala.pilas[3].n = 0; Sala.ponerCara(3); } suelo.filter(s => s.tipo === 'petardo').forEach(quita); await this.llama(h); if (caida) return; await this.salta(h);
      // qué artes tocan: una, o dos cuando está furioso. El humo se usa en el acto y no gasta el aviso
      h.toca = []; if (h.sigue || n < 3) return; const quiere = h.furia ? 2 : 1;
      for (let i = 0; i < 9 && h.toca.length < quiere; i++) {
        if (!h.bolsa || !h.bolsa.length) { h.bolsa = baraja(['estrellas', 'fuego', 'rayos', 'cadena', 'humo', ...(h.furia ? ['bombazo'] : [])], azar); if (h.bolsa[0] === h.ultima) h.bolsa.push(h.bolsa.shift()); }
        const a = h.bolsa.shift(); h.ultima = a; if (a === 'humo') { await this.humo(h); continue; } if (h.toca.includes(a) || (a === 'cadena' && !this.presas(h).some(esCriatura))) continue; h.toca.push(a);
      }
    },
    async humo(h) {
      const l = this.sombras(h).filter(u => !alli(u.f, u.c, 'humo').length); if (!l.length) return; await aviso(h, 'Cortina de humo'); h.poner('usar'); Sonido.suena('gas');
      for (const u of l) { Motor.nube(punto(u.f, u.c, .1), HUMO, 1.2, 8); deja({ tipo: 'humo', f: u.f, c: u.c, bando: h.bando, turnos: 1 }); } await Reloj.espera(450);
    },
    planea(h, n) {
      if (h.sigue) { const x = h.sigue; h.sigue = null; return [x]; } const ad = adelante(h.bando), P_ = this.presas(h), cuantos = cs => P_.reduce((s, u) => s + (hay(cs, u) ? val(u) : 0), 0), todo = celdas();
      const mejorDe = l => { let m = l[0], v = -1; for (const x of l) { const p = cuantos(x.cs) + azar() * .9; if (p > v) { v = p; m = x; } } return m; };
      const ARTE = {
        estrellas: () => { const l = [0, 1, 2, 3, 4].map(c => ({ c, cs: todo.filter(q => q[1] === c) })), cols = []; while (cols.length < (h.furia ? 3 : 2)) { const m = mejorDe(l); cols.push(m.c); l.splice(l.indexOf(m), 1); } return { que: 'estrella', cols, cs: todo.filter(q => cols.includes(q[1])) }; },
        fuego: () => { const m = mejorDe([0, 1, 2, 3, 4].map(c => ({ c, cs: todo.filter(([f, k]) => Math.abs(k - c) <= Math.min(1, Math.abs(f - h.f) - 1)) }))); return { que: 'fuego', c: m.c, cs: m.cs }; },
        rayos: () => { const lado = p => ({ que: 'rayo', p, cs: todo.filter(([f, c]) => (Math.abs(f - h.f) + c) % 2 === p) }), m = mejorDe([lado(0), lado(1)]); h.sigue = lado(1 - m.p); return m; },
        cadena: () => { const l = P_.filter(esCriatura).sort((x, y) => dist(x, h) - dist(y, h) || val(y) - val(x) || x.uid - y.uid).slice(0, h.furia ? 2 : 1); return { que: 'cadena', cs: l.map(u => [u.f, u.c]) }; },
        bombazo: () => { const m = mejorDe(todo.filter(([f, c]) => f > 1 && f < 5 && c > 0 && c < 4).map(([f, c]) => ({ f, c, cs: cuadro(f, c) }))); deja({ tipo: 'petardo', f: m.f, c: m.c, bando: h.bando, sprite: { archivo: 'objetos/items.png', cuadro: 89, cw: 16, ch: 16 } }); return { que: 'bomba', f: m.f, c: m.c, cs: m.cs.filter(q => dentro(...q)) }; }
      };
      return h.toca.map(a => ARTE[a]());
    },
    fuerza: n => Math.floor(Math.max(0, n - 1) / 5), BASE: { estrella: 2, fuego: 1, rayo: 2, cadena: 0, bomba: 4 }, duele(h, x, n) { return this.BASE[x.que] + this.fuerza(n); },
    frase: x => ({ estrella: 'shurikens por columnas', fuego: 'abanico de fuego', rayo: 'descarga en damero', cadena: 'cadena: atrapa a quien siga ahí', bomba: 'bomba enorme' })[x.que],
    async suelta(h, x, n) {
      const riv = otro(h.bando), dn = this.duele(h, x, n), suyo = u => u.bando === riv && !u.heroe, ad = adelante(h.bando), filas = [1, 2, 3, 4, 5].map(i => h.f + ad * i); h.poner('usar');
      if (x.que === 'estrella') {
        await aviso(h, '¡Lluvia de shurikens!'); const tiros = x.cols.map(c => { const u = filas.map(f => en(f, c)).find(u => u && suyo(u)); return [c, u]; }); Sonido.suena('impulso'); await Sala.efecto('estrellas', tiros.map(([c, u]) => [h.f, c, u ? u.f : heroe(riv).f, c]));
        const l = tiros.map(t => t[1]).filter(Boolean); if (l.length) { Sonido.suena('impacto'); await area(l.map(u => [u.f, u.c]), dn, null, u => l.includes(u)); }
        for (const [c, u] of tiros) { const e = heroe(riv); if (u || caida || !viva(e)) continue; e.tocado = c; await herir(e, 1, null); }   // columna vacía: llega hasta el héroe
      } else if (x.que === 'fuego') {
        await aviso(h, '¡Abanico de fuego!'); Motor.sacudir(.6); for (const f of filas) { const l = x.cs.filter(q => q[0] === f); Sonido.suena('fuego', .7); l.forEach(q => Motor.estallido(punto(...q), FUEGO, 20, 10, 40)); prende(l, 2); await Reloj.espera(95); } await area(x.cs, u => noArde(u) ? 0 : dn, null, suyo);
      } else if (x.que === 'rayo') {
        await aviso(h, h.sigue ? '¡Descarga!' : '¡Y las otras!'); Sonido.suena('disparo-electrico'); Motor.sacudir(.7); await Sala.efecto('descarga', x.cs); await area(x.cs, dn, null, suyo);
      } else if (x.que === 'cadena') {
        for (const q of x.cs) { const u = en(...q); if (!u || !suyo(u) || !esCriatura(u)) { Sala.numero(punto(...q, .5), 'Falla', 'bien'); continue; } await aviso(h, '¡Cadena!'); Sonido.suena('cadena'); await Sala.efecto('estrellas', [[h.f, h.c, u.f, u.c]]); if (await herir(u, dn, null) || !viva(u)) continue; await empujaN(u, ad, 0, 3); if (viva(u)) pon(u, 'raices', 1); }
      } else if (x.que === 'bomba') {
        suelo.filter(s => s.tipo === 'petardo' && s.f === x.f && s.c === x.c).forEach(quita); await aviso(h, '¡Boom!'); explota(x.cs, FUEGO, 'explosion', 1.8); await area(x.cs, dn, null, suyo); prende([[x.f, x.c]], 2);
      }
      await Reloj.espera(200);
    },
    alTocar: () => {}, airado: 'Más sombras, bombas enormes y dos artes a la vez', CORTO: { estrella: 'shurikens', fuego: 'fuego', rayo: 'rayos', cadena: 'cadena', bomba: 'bomba enorme' }, letrero: (l, plan) => plan.map(x => JEFES.tengu.CORTO[x.que]).join(' y ').replace(/^./, q => q.toUpperCase()), avisa: l => 'Prepara ' + l, suena: 'habilidad',
    habla: u => (u.plan && u.plan.length ? ` Prepara ${u.plan.map(JEFES.tengu.frase).join(' y ')}: saca a los tuyos de lo marcado.` : '') + ' En su propia casilla recibe el doble.'
  }
};
const jefeDe = b => P.jefe && Object.hasOwn(JEFES, P.jefe) && sillaDe(b) === 1 ? JEFES[P.jefe] : null, vidaDe = b => (jefeDe(b) || (jefeDe(otro(b)) || {}).apoyo || { vida: VIDA }).vida;
const Jefe = {
  marca(h) { Sala.avisos.clear(); if (h && h.plan && viva(h)) h.plan.forEach(x => x.cs.forEach(q => Sala.avisos.set(q.join(), x.que))); this.texto(h); },
  texto(h) { const e = $('#plan'); if (!e) return; const J = h && jefeDe(h.bando); e.textContent = J && h.plan && h.plan.length ? J.letrero(h.plan.map(J.frase).join(' y '), h.plan) : ''; },
  // justo antes de que empiece su turno: suelta lo que avisó
  async golpea(h) { const J = jefeDe(h.bando), l = h.plan || []; h.plan = null; this.marca(h); h.an = 'reposo'; culpa = J.nombre; for (const x of l) { if (!viva(h) || caida) break; await J.suelta(h, x, B[h.bando].n + 1); await ankhs(); } if (J.llega && viva(h) && !caida) await J.llega(h, B[h.bando].n + 1); culpa = ''; },
  // al acabar su turno
  async acaba(h) {
    const J = jefeDe(h.bando), n = B[h.bando].n; h.minima = Math.min(h.minima, h.vida); if (!h.furia && h.vida <= J.furia) { h.furia = true; Motor.sacudir(1.3); Sonido.suena('jefe'); anuncia('¡' + J.nombre + ' se enfurece!', 'rival fuerte', J.airado, 2400); await Reloj.espera(1500); if (J.alFuria) await J.alFuria(h, n); }
    await J.despues(h, n); if (caida || !viva(h)) return; h.antes = h.vida; h.plan = J.planea(h, n); this.marca(h); if (!h.plan.length) return void h.poner('reposo'); Sonido.suena(J.suena, .6); h.poner('hincha', 'hincha'); await aviso(h, J.avisa(h.plan.map(J.frase).join(' y '))); await Reloj.espera(500);
  },
  hecho: () => { const h = P.jefeF; return h ? Math.max(0, h.tope - Math.max(0, Math.min(h.minima, h.vida))) : 0; },   // cuánta vida se le llegó a quitar, sin contar lo que se curó
  cuenta: () => Jefe.hecho() * (JEFES[P.jefe].por || 1),   // lo que se suma a la vida de todos
};
