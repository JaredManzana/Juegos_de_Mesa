/* Campamento del inicio: la misma sala 3D de las partidas, de noche. Tu héroe con su armadura de clase y, alrededor del fuego,
   criaturas del mazo que tienes en uso. No dibuja nada propio: usa el motor, las baldosas y las llamas del juego. */
const Campamento = (() => {
  const $ = s => document.querySelector(s), al = (a, b) => a + Math.random() * (b - a), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // sitio de cada uno: fila, columna y hacia dónde mira. El fuego va en la 4,2
  const FUEGO = { f: 4, c: 2 }, HEROE = [5, 1, 1], SITIOS = [[4, 4, -1], [3, 1, 1], [5, 3, -1]];
  let vivo = false, puesto = false, vez = 0, reloj = 0, gente = [], clave = '';
  const deMazo = () => { const m = Mazos.activo, ids = m ? Object.keys(m.cartas) : [], l = ids.map(i => POR[i]).filter(c => c && c.tipo === 'criatura' && !/espectro|sombra/.test(c.id) && ANIMACIONES[c.id.replace('criatura-', '')]); return l.sort((a, b) => b.costo - a.costo).slice(0, 3).map(c => c.id.replace('criatura-', '')); };
  function encuadra() {
    const v = innerWidth <= 600, t = $('#titulo').getBoundingClientRect(), tb = $('#b-tablon'), j = (v ? (tb.hidden ? $('.lados.izq') : tb) : $('.jugar')).getBoundingClientRect(), arriba = $('#lienzo').getBoundingClientRect().top, y = Math.max(0, t.bottom - arriba - (v ? 0 : 30)), h = Math.max(90, j.top - arriba - y - (v ? 10 : 4));
    Motor.encuadre(v ? { x0: -1.75, x1: 2.45, z0: -.7, z1: 2.7, y1: 1, y0: 0 } : { x0: -2.1, x1: 2.6, z0: -.9, z1: 2.9, y1: 1, y0: 0 }, { x: v ? 10 : innerWidth * .24, y, w: v ? innerWidth - 20 : innerWidth * .52, h });
  }
  async function monta() {
    const n = ++vez, mios = ElRefugio.enInicio(), ids = mios.length ? mios.map(b => b.id) : deMazo();   // tus criaturas del refugio; si aún no tienes, las de tu mazo
    gente = []; Sala.figuras.clear(); limpiaSuelo(); limpiar(); Sala.pilas.forEach((p, i) => { p.n = 0; Sala.ponerCara(i); }); Sala.hoguera(FUEGO); Sala.ambientar(Estilo.mio() || 'prison').catch(() => {}); encuadra();
    const crea = async (d, [f, c, dir]) => { const x = await Sala.crearFigura({ ...d, f, c, bando: 'yo', vida: 1, dano: 0, arm: 0, mas: { nums: false } }); x.dir = dir; if (n !== vez) Sala.quitar(x); else gente.push(x); return x; };
    const h = await crea({ heroe: Identidad.heroe() }, HEROE); h.heroe = null; h.fila = 6; h.soyYo = true;   // la fila 6 de la hoja es la armadura propia de cada clase
    for (let i = 0; i < ids.length; i++) { if (n !== vez) return; const h = mios[i] && await Tintes.hoja(mios[i].id, mios[i].v, 'assets/'); if (n !== vez) return; const x = await crea({ id: ids[i] }, SITIOS[i]); if (h) x.h = h; }
    if (n !== vez) return; puesto = true; Motor.velar(1500); document.body.classList.add('acampa'); clearInterval(reloj); if (quieto || Motor.calidad === 'baja') setTimeout(() => { if (n === vez && vivo) Motor.pausa = true; }, 1500); else reloj = setInterval(() => { if (!document.hidden && !Motor.tapado && gente.length) gesto(gente[Math.floor(Math.random() * gente.length)]); }, 3800);
  }
  function gesto(x, fuerte) { if (x.ocupado) return; x.ocupado = true; const fin = () => { x.dy = 0; x.ocupado = false; }; if (fuerte || Math.random() < .55) Reloj.anim(380, k => x.dy = Math.sin(k * Math.PI) * (fuerte ? .42 : .16)).then(fin); else { x.poner('atacar'); setTimeout(fin, 900); } }
  function desmonta() { vez++; clearInterval(reloj); gente.forEach(x => Sala.quitar(x)); gente = []; Sala.hoguera(null);   // siempre: aunque el campamento no hubiera terminado de cargar
    puesto = false; document.body.classList.remove('acampa'); }
  // con Ajustes abierto en el inicio se para lo de atrás. Se mira la ventana y no el botón, porque se cierra desde muchos sitios
  // en la partida igual: contra la máquina el tablero deja de dibujarse; en línea o mirando sigue a 5 cuadros por segundo. El reloj y las jugadas no se paran nunca
  const tapa = () => { const c = document.body.classList, menu = c.contains('en-menu'), si = $('#ajustes').classList.contains('ve') && (menu ? $('#menu').dataset.p === 'inicio' : /^(red|ver)$/.test(P.modo) ? 200 : true); if (si !== Motor.tapado) { Motor.tapado = si; c.toggle('tapado', !!si); } }, mira = new MutationObserver(tapa);
  for (const q of [document.body, $('#menu'), $('#ajustes')]) mira.observe(q, { attributes: true, attributeFilter: ['class', 'data-p'] });
  /* Las animaciones del inicio a su ritmo. Mientras una animación CSS corre, el navegador recalcula estilos en cada cuadro (60 por segundo) aunque el dibujo cambie 12.
     Se dejan en pausa y se adelantan cada 80 ms, lo que dura un cuadro de la llama. El destello de «Jugar» sí corre suelto, pero solo mientras cruza el botón */
  let latido = 0, suyas = [];
  function late(si) {
    clearInterval(latido); suyas.forEach(a => a.play()); suyas = []; if (!si) return; let n = 0;
    latido = setInterval(() => {
      if (document.hidden) return; if (Motor.tapado) return suyas.forEach(a => a.pause());
      if (n++ % 12 === 0) suyas = $('#menu').getAnimations({ subtree: true }).filter(a => /^(ll|late-b|late-p|destello)$/.test(a.animationName));
      const t = performance.now(); for (const a of suyas) { if (a.animationName !== 'destello') { a.pause(); a.currentTime = t; } else if (t % 5000 < 3880) { if (a.playState !== 'paused' || a.currentTime) { a.pause(); a.currentTime = 0; } } else if (a.playState === 'paused') { a.currentTime = t % 5000; a.play(); } }
    }, 80);
  }
  return {
    get activo() { return vivo; }, encuadra,
    prende(si) { if (si === vivo && !si) return; if (!Motor.lienzo) { vivo = si; return; } if (si) { vivo = true; late(true); Motor.pausa = false; Motor.calmo = matchMedia('(pointer:coarse)').matches; monta(); } else { vivo = Motor.calmo = false; late(false); desmonta(); Motor.pausa = true; } },
    listo() { if (vivo) this.prende(true); }, refresca() { if (vivo && Motor.lienzo && puesto) this.prende(true); }, viste() { const k = Identidad.heroe(); if (k !== clave) { clave = k; if (vivo && Motor.lienzo) this.prende(true); } },
    // tocar el fuego lo aviva; tocar a alguien lo hace saltar
    toca(px, py) {
      if (!vivo || !puesto) return; const f = Motor.aPantalla(Sala.X(FUEGO.c), .4, Sala.Z(FUEGO.f)); if (Math.hypot(px - f.x, py - f.y) < f.k * .55) { Sonido.suena('fuego'); Motor.estallido([Sala.X(FUEGO.c), .5, Sala.Z(FUEGO.f)], ['#ee7722', '#ffb030', '#ffdf6a'], 26, 8, 30); return; }
      let q = null, d = 1e9; for (const x of gente) { const p = Motor.aPantalla(...x.centro), e = Math.hypot(px - p.x, py - p.y); if (e < p.k * .6 && e < d) { d = e; q = x; } } if (q) { Sonido.suena('boton'); gesto(q, true); }
    }
  };
})();
