/* Desafío diario: un rival distinto cada día, con su mazo de tema, y el mismo para todos (mismo mazo, mismo orden de cartas).
   El día cambia a medianoche de Perú. Los mazos son de 40 cartas y no siguen la regla de 20 y 2 copias: por eso son especiales.
   Se miden con herramientas/simulador/diario.cjs */
const Diario = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  // nombre, héroe, qué trae, cartas que se enseñan, mazo («c:» criatura, «e:» edificio, «t:» trampa, «o:» objeto) y oro extra por turno
  const RETOS = [
    ['Plaga de ratas', 'rogue', 'Salen de todas partes y no paran.', 'c:rata-fetida c:rata-albina c:rata-marsupial', 'c:rata-albina*12 c:rata-fetida*7 c:rata-marsupial*3 c:cangrejo-ermitano*4 c:gnoll-lancero*4 c:gnoll-fiero*3 o:lanza-corta*4 o:lanza*3', 1],
    ['El criadero de mímicos', 'duelist', 'Nada es lo que parece, ni siquiera los cofres.', 'c:mimic-de-ebano c:mimic-de-oro c:mimic', 'c:mimic*14 c:mimic-de-oro*7 c:mimic-de-cristal*4 c:mimic-de-ebano*3 c:rata-albina*6 c:gnoll-explorador*4 e:senuelo*2'],
    ['Marea alta', 'huntress', 'Pinzas, dientes y mucha agua.', 'c:cangrejo-de-gran-tenaza c:pirana-fantasmal c:cangrejo', 'c:cangrejo*7 c:cangrejo-ermitano*9 c:rata-albina*4 c:pirana*6 c:pirana-fantasmal*3 c:cangrejo-de-gran-tenaza*4 o:lanza-corta*4 o:lanza*3', 2],
    ['El laboratorio de Tengu', 'rogue', 'Cuida dónde pisas y de lejos también.', 'o:shuriken t:trampa-explosiva o:bomba', 'c:ladron*4 c:ladron-desquiciado*3 c:serpiente*4 c:gnoll-explorador*4 c:rata-albina*7 c:cangrejo-ermitano*4 c:guardia-de-prision*4 c:gnoll-lancero*2 o:shuriken*3 o:kunai*2 t:trampa-explosiva*2 o:bomba*1', 1],
    ['Los muertos se levantan', 'mage', 'Los nigromantes traen compañía.', 'c:nigromante c:nigromante-de-espectros c:esqueleto', 'c:esqueleto*8 c:espectro*5 c:nigromante*1 c:nigromante-de-espectros*2 c:rata-albina*10 c:cangrejo-ermitano*7 c:gnoll-lancero*3 o:lanza-corta*4', 2],
    ['La tribu gnoll', 'warrior', 'Lanzas, magia de tierra y muy mal genio.', 'c:gnoll-fiero-acorazado c:gnoll-geomante c:gnoll-lancero', 'c:gnoll-explorador*12 c:gnoll-lancero*8 c:gnoll-fiero*7 c:aprendiz-geomante*4 c:gnoll-zapador*3 c:gnoll-fiero-acorazado*2 c:gnoll-geomante*1 o:lanza*3'],
    ['La fábrica de DM', 'duelist', 'Máquinas con demasiada corriente.', 'c:dm200 c:dm100 e:pilar-electrico', 'c:dm100*13 c:dm200*4 c:serpiente*6 c:rata-albina*6 c:ruedacuevas*3 e:pilar-electrico*2 o:piedra-electrica*4 t:trampa-electrica*2'],
    ['El jardín hambriento', 'huntress', 'Plantas y bichos que pican.', 'c:arana-de-hongo c:enjambre-de-moscas e:corazon-podrido', 'c:enjambre-de-moscas*5 c:arana-de-hongo*4 c:abeja*2 c:rata-albina*9 c:cangrejo-ermitano*6 c:gnoll-lancero*5 c:gnoll-fiero*2 e:latigo-podrido*2 e:corazon-podrido*1 o:lanza-corta*4', 2],
    ['Noche de murciélagos', 'rogue', 'Vuelan, muerden y se curan.', 'c:murcielago c:sucubo c:halcon-familiar', 'c:murcielago*5 c:halcon-familiar*1 c:espectro*4 c:sucubo*3 c:rata-albina*10 c:cangrejo-ermitano*6 c:gnoll-lancero*4 c:gnoll-fiero*3 o:lanza-corta*4', 2],
    ['El rey enano despierta', 'cleric', 'Su guardia todavía le obedece.', 'c:golem c:anciano-monje c:sirviente-del-rey', 'c:enano*4 c:sirviente-del-rey*4 c:enano-monje*2 c:enano-mago*2 c:anciano-monje*1 c:golem*2 c:rata-marsupial*9 c:cangrejo-ermitano*2 c:serpiente*6 c:ladron*5 o:pocion-de-escudo*3'],
    ['Fuegos artificiales', 'mage', 'Le sobra pólvora.', 'o:bomba-super-potente o:bomba-de-fuego o:pocion-de-fuego', 'c:rata-albina*9 c:cangrejo-ermitano*7 c:dm100*6 c:gnoll-lancero*4 c:serpiente*4 o:bomba*4 o:bomba-de-fuego*3 o:pocion-de-fuego*2 o:bomba-super-potente*1'],
    ['Corazón de cristal', 'mage', 'Brillan mucho y cuesta romperlos.', 'c:guardian-de-cristal c:cristal-viviente e:cristal-centinela', 'c:cristal-viviente*7 c:guardian-de-cristal*1 c:mimic-de-cristal*2 c:rata-albina*10 c:cangrejo-ermitano*8 c:gnoll-lancero*5 c:esqueleto*3 o:lanza-corta*4', 1],
    ['Puertas del infierno', 'warrior', 'Lo peor de abajo del todo.', 'c:ojo-demoniaco c:destripador c:escorpion-corrosivo', 'c:larva-de-dios*4 c:rata-albina*10 c:gnoll-lancero*8 c:espectro*6 c:sucubo*2 c:destripador*2 c:escorpion-corrosivo*2 c:ojo-demoniaco*2 c:espectro-infernal*1 o:lanza-corta*3', 2],
    ['La gran gelatina', 'cleric', 'Pegajosos y difíciles de aplastar.', 'c:slime c:pequeno-goo c:rata-fetida', 'c:slime*10 c:pequeno-goo*2 c:rata-fetida*4 c:rata-albina*9 c:cangrejo-ermitano*5 c:gnoll-lancero*3 o:lanza-corta*4 o:lanza*3', 1]
  ];
  const LARGO = { c: 'criatura-', e: 'edificio-', t: 'trampa-', o: 'consumible-' }, id = x => LARGO[x[0]] + x.slice(2);
  const abre = m => m.split(' ').flatMap(x => { const [k, n] = x.split('*'); return Array(+n || 1).fill(id(k)); });
  const fecha = (d = 0) => new Date(Date.now() - 5 * 36e5 - d * 864e5).toISOString().slice(0, 10), dia = f => Math.round(Date.parse(f) / 864e5);
  function de(f) { const n = dia(f), [nombre, heroe, texto, ver, mazo, ventaja] = RETOS[n % RETOS.length]; let s = 2166136261; for (const c of 'reto' + f) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0; return { fecha: f, nombre, heroe, texto, ver: ver.split(' ').map(id), mazo: abre(mazo), ventaja: ventaja || 0, semilla: s }; }
  const lee = () => { try { const d = JSON.parse(localStorage.getItem('relics.diario')); return d && d.g ? d : { g: {} }; } catch { return { g: {} }; } };
  // días seguidos ganados; el de hoy todavía puede faltar
  function racha() { const g = lee().g; let n = 0, i = g[fecha()] ? 0 : 1; while (g[fecha(i)]) { n++; i++; } return n; }
  function gana(f) { const d = lee(); if (d.g[f]) return; d.g[f] = 1; const l = Object.keys(d.g).sort(); l.slice(0, -120).forEach(k => delete d.g[k]); localStorage.setItem('relics.diario', JSON.stringify(d)); punto(); if (racha() >= 7) Logros.da('racha'); Logros.da('diario'); Logros.racha(racha()); }
  const frase = () => { const n = racha(); return n > 1 ? `Llevas ${n} días seguidos.` : n === 1 ? 'Vuelve mañana para empezar una racha.' : ''; };
  function punto() { const e = $('#p-inicio [data-ir=diario] em'), ya = lee().g[fecha()]; e.textContent = ya ? 'Superado' : 'Nuevo'; e.classList.toggle('ya', !!ya); }
  // mientras la carta se dibuja se ve su dorso, del mismo tamaño
  const dorso = () => { const c = el('canvas', 'espera'); Carta3D.dorso().then(o => { c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); }).catch(() => {}); return c; };
  let reloj = 0;
  function pinta() {
    const r = de(fecha()), g = lee().g, ya = g[r.fecha], p = $('#p-diario'); punto(); p.querySelector('.foto').style.setProperty('--h', heroeN(r.heroe)); p.querySelector('.reto b').textContent = r.nombre; p.querySelector('.reto small').textContent = r.texto;
    p.querySelector('.cartas-r').replaceChildren(...r.ver.map(k => { const b = el('button', 'mini'); b.setAttribute('aria-label', 'Ver ' + POR[k].nombre); b.append(dorso()); Mazos.dibuja(b, POR[k]).then(() => b.querySelector('.espera').remove(), () => {}); b.onclick = () => verCarta(POR[k]); return b; }));
    p.querySelector('.semana').replaceChildren(...[6, 5, 4, 3, 2, 1, 0].map(i => { const f = fecha(i), d = el('span', (g[f] ? 'ya' : '') + (i ? '' : ' hoy')); d.append(el('i'), el('small', '', i ? ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][new Date(f + 'T12:00Z').getUTCDay()] : 'hoy')); return d; }));
    p.querySelector('.jugar-d').textContent = ya ? 'Jugarlo otra vez' : 'Aceptar el desafío'; clearInterval(reloj);
    const t = () => { if (fecha() !== r.fecha) return pinta(); const m = Math.ceil((864e5 - (Date.now() - 5 * 36e5) % 864e5) / 6e4), h = Math.floor(m / 60); p.querySelector('.prox').textContent = `${ya ? '¡Superado! ' + frase() : racha() ? frase() + ' No la pierdas.' : 'Es el mismo para todos.'} El próximo llega en ${h ? h + ' h' : m + ' min'}.`; }; t(); reloj = setInterval(t, 30000);
  }
  return { hoy: () => de(fecha()), de, gana, pinta, punto, frase, fecha, RETOS, abre };
})();
