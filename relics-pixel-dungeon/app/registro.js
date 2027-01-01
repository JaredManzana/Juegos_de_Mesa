/* Historial de la partida: lo que pasó, contado con cartas en miniatura. Se abre con el botón del pergamino y no se ve mientras tanto.
   Cada jugada es una fila: quién -> qué hizo -> a quién, con el resultado encima. Azul, lo tuyo; rojo, lo del rival. */
const Registro = (() => {
  const COLOR = { nadie: '#7fc06a', yo: '#5da0ff', rival: '#ff5a48' }, TOPE = 80; let caja, lista, R = 'assets/', historia = [], pintadas = 0, vez = 0;
  const mk = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }, abierto = () => !!caja && caja.classList.contains('ve');
  // retrato del héroe: no tiene carta, va su dibujo
  async function retrato(q) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 20; const g = cv.getContext('2d'), f = ANIMACIONES['@heroe'], h = await Motor.hoja(R + 'heroes/' + q.heroe + '.png'), k = f.a.reposo.c[0], por = Math.floor(h.w / f.w);
    g.drawImage(h.img, k % por * f.w, (Math.floor(k / por) + 3) * f.h, f.w, f.h, Math.round(10 - f.w / 2), 19 - f.h, f.w, f.h); return cv;
  }
  const foto = f => ({ id: f.id, heroe: f.heroe, bando: f.bando, f: f.f, c: f.c, oculta: f.tapada, nombre: f.jefe ? JEFES[f.jefe].nombre : f.heroe ? (P.modo === 'ver' ? 'Héroe de ' + nombreDe(f.bando) : f.bando === 'yo' ? 'Tu héroe' : 'Héroe rival') : f.tapada ? 'Cofre cerrado' : cartaU(f).nombre });
  const cartaDe = q => q.heroe ? null : q.carta || (q.oculta ? tapaDe(q.id) : POR['criatura-' + q.id] || POR['edificio-' + q.id]);
  const minis = new Map(), mini = (c, b) => { const k = c.id + '|' + Carta3D.clave(b); if (!minis.has(k)) minis.set(k, Carta3D.plana(c, 2, b)); return minis.get(k); };
  async function cara(q, res) {
    const c = cartaDe(q), d = mk(c ? 'button' : 'span', 'mini-h ' + (q.bando || 'nadie') + (c ? '' : ' cuerpo')), v = document.createElement('canvas');
    if (c) { const o = await mini(c, q.bando ? trajeDe(q.bando, c) : ''); v.width = 96; v.height = 160; v.getContext('2d').drawImage(o, 0, 0, 96, 160, 0, 0, 96, 160); d.setAttribute('aria-label', 'Ver ' + c.nombre); if (!/^trampa-(cofre|oculta)/.test(c.id)) d.onclick = e => { e.stopPropagation(); verCarta(c, null, q.bando); }; d.append(v); } else d.append(await retrato(q));
    if (res) { if (res.arm) d.append(mk('b', 'g arm', '-' + res.arm)); if (res.vida) d.append(mk('b', 'g vida', '-' + res.vida)); if (res.cura) d.append(mk('b', 'g cura', '+' + res.cura)); if (res.muere) d.classList.add('muerta'); } return d;
  }
  const ICONO = { golpe: 'dano', disparo: 'alcance', mover: 'velocidad', invocar: 'costo', objeto: 'costo', subita: 'vida', cofre: 'costo' }, mio = j => j.a.bando === 'yo' && P.modo !== 'ver', quien = j => P.modo === 'ver' ? nombreDe(j.a.bando) : 'El rival';
  const FRASE = {
    golpe: j => `<b>${j.a.nombre}</b> golpea a <b>${j.b.nombre}</b>`, disparo: j => `<b>${j.a.nombre}</b> dispara a <b>${j.b.nombre}</b>`, mover: j => `<b>${j.a.nombre}</b> se mueve`, invocar: j => `${mio(j) ? 'Pones' : quien(j) + ' pone'} <b>${j.a.nombre}</b>`,
    objeto: j => `${mio(j) ? 'Usas' : quien(j) + ' usa'} <b>${j.a.nombre}</b>${j.b ? ` sobre <b>${j.b.nombre}</b>` : ''}`, robar: j => `${mio(j) ? 'Robas' : quien(j) + ' roba'} una carta`, tirar: j => `${mio(j) ? 'Tiras' : quien(j) + ' tira'} <b>${j.a.nombre}</b> a la basura`,
    cofre: j => j.despierta ? `Despierta <b>${j.a.nombre}</b>` : `Se abre solo: <b>${j.a.nombre}</b>${P.modo === 'ver' ? '' : j.a.bando === 'yo' ? ', tuyo' : ', del rival'}`
  };
  const cuenta = r => !r ? '' : r.cura ? `recupera ${r.cura}` : [r.arm && `la armadura para ${r.arm}`, r.vida && `pierde ${r.vida} de vida`].filter(Boolean).join(' y ') + (r.muere ? ' y muere' : '');
  const texto = j => j.tipo === 'subita' ? `<b>Muerte súbita</b>: ${j.a.nombre} pierde ${j.ra.vida} y ${j.b.nombre} pierde ${j.rb.vida}.` : FRASE[j.tipo](j) + (j.rb ? ': ' + (cuenta(j.rb) || 'sin daño') : '') + (j.ra ? `. Le devuelven el golpe: ${cuenta(j.ra) || 'sin daño'}` : '') + (j.hab && j.hab.length ? '. ' + j.hab.join('. ') : '') + '.';
  async function fila(j) {
    const d = mk('div', 'jug-h ' + j.a.bando), l = mk('span', 'minis'); if (j.tipo === 'robar') l.append(mk('i', 'dorso-h')); else l.append(await cara(j.a, j.ra));
    if (j.b) l.append(mk('i', 'que ' + ICONO[j.tipo]), await cara(j.b, j.rb)); d.append(l, mk('p', '', texto(j))); return d;
  }
  // solo se dibuja con el panel abierto: cerrado no gasta nada
  async function pinta() {
    const mia = ++vez; if (!abierto()) return;
    while (pintadas < historia.length) {
      const j = historia[pintadas], a = historia[pintadas - 1], f = await fila(j); if (mia !== vez) return;
      if (!a || a.n !== j.n || a.de_ !== j.de_) lista.prepend(mk('h3', j.de_, `Turno ${j.n}: ${P.modo === 'ver' ? '' : j.de_ === 'yo' ? 'tú' : 'rival'}`)), P.modo === 'ver' && lista.firstChild.append(nombreDe(j.de_));
      lista.firstChild.after(f); pintadas++; while (lista.querySelectorAll('.jug-h').length > TOPE || (lista.lastChild && lista.lastChild.tagName === 'H3')) lista.lastChild.remove();
    }
    caja.querySelector('.vacio').hidden = historia.length > 0;
  }
  function guardar(j) { const b = turno || j.a.bando; historia.push({ ...j, n: Math.max(1, B[b].n), de_: b }); if (historia.length > TOPE) { historia.shift(); pintadas = Math.max(0, pintadas - 1); } pinta(); }
  function cierra() { if (caja) caja.classList.remove('ve'); }
  function abre() { caja.classList.toggle('ve'); if (abierto()) { document.querySelector('#chat').classList.remove('ve'); pinta(); lista.scrollTop = 0; } }
  return {
    iniciar(r) { R = r; caja = document.querySelector('#historial'); lista = caja.querySelector('.lista-h'); document.querySelector('#b-historial').onclick = abre; caja.querySelector('.cierra-h').onclick = cierra; addEventListener('keydown', e => e.key === 'Escape' && cierra()); },
    contar() {}, callar() {}, guardar, foto, COLOR, cierra, limpiar() { historia = []; pintadas = 0; vez++; if (lista) lista.replaceChildren(); if (caja) caja.querySelector('.vacio').hidden = false; cierra(); }
  };
})();
