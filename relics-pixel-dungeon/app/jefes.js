/* Jefes: ocupan la fila entera del héroe rival, sin mazo ni oro. Avisan su golpe un turno antes y lo sueltan al empezar el suyo; entre medias juegan sus criaturas y su cuerpo.
   P.jefe dice cuál es. Todo pasa dentro de la jugada «pasar», con azar(): quien mira ve lo mismo. Se mide con herramientas/simulador/jefe.cjs */
ANIMACIONES['@goo'] = { hoja: 'enemigos/goo.png', w: 20, h: 14, sangre: '', alza: .3, a: { reposo: { fps: 8, bucle: true, c: [2, 1, 0, 0, 1] }, hincha: { fps: 16, bucle: true, c: [4, 3, 2, 1, 0] }, usar: { fps: 14, bucle: false, c: [4, 3, 2, 1, 0, 5] }, atacar: { fps: 15, bucle: false, c: [8, 9, 10] }, morir: { fps: 8, bucle: false, c: [5, 6, 7] } } };
const JEFES = {
  goo: {
    nombre: 'Goo', titulo: 'El Goo de las alcantarillas', texto: 'Una masa enorme que se lo traga todo.', vida: 40, dano: 1, esc: 2.5, tinte: [.55, .8, .35, .16], sala: 'sewers', furia: 20,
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
    alTocar: (u, j) => pon(u, 'cieno', 2, j)
  }
};
const jefeDe = b => P.jefe && Object.hasOwn(JEFES, P.jefe) && sillaDe(b) === 1 ? JEFES[P.jefe] : null, vidaDe = b => (jefeDe(b) || { vida: VIDA }).vida;
const Jefe = {
  marca(h) { Sala.avisos.clear(); if (h && h.plan && viva(h)) h.plan.forEach(x => x.cs.forEach(q => Sala.avisos.set(q.join(), x.que))); this.texto(h); },
  texto(h) { const e = $('#plan'); if (!e) return; const J = h && jefeDe(h.bando); e.textContent = J && h.plan && h.plan.length ? 'Hinchado: ' + h.plan.map(J.frase).join(' y ') : ''; },
  // justo antes de que empiece su turno: suelta lo que avisó
  async golpea(h) { const J = jefeDe(h.bando), l = h.plan || []; h.plan = null; this.marca(h); h.an = 'reposo'; culpa = J.nombre; for (const x of l) { if (!viva(h) || caida) break; await J.suelta(h, x, B[h.bando].n + 1); await ankhs(); } culpa = ''; },
  // al acabar su turno
  async acaba(h) {
    const J = jefeDe(h.bando), n = B[h.bando].n; h.minima = Math.min(h.minima, h.vida); if (!h.furia && h.vida <= J.furia) { h.furia = true; Motor.sacudir(1.3); Sonido.suena('jefe'); anuncia('¡' + J.nombre + ' se enfurece!', 'rival fuerte', 'Ahora se hincha más seguido y llega más lejos', 2400); await Reloj.espera(1500); }
    await J.despues(h, n); if (caida || !viva(h)) return; h.antes = h.vida; h.plan = J.planea(h, n); this.marca(h); if (!h.plan.length) return void h.poner('reposo'); Sonido.suena('gas', .6); h.poner('hincha', 'hincha'); await aviso(h, 'Se hincha: ' + h.plan.map(J.frase).join(' y ')); await Reloj.espera(500);
  },
  hecho: () => { const h = P.jefeF; return h ? Math.max(0, h.tope - Math.max(0, Math.min(h.minima, h.vida))) : 0; }   // cuánta vida se le llegó a quitar, sin contar lo que se curó
};
