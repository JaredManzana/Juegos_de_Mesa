/* Lo que pasó, contado con dibujos. Cada jugada es UNA ficha: quién -> qué hizo -> a quién, con el resultado encima.
   Mientras ocurre se ve entera en la tira, con una flecha en el tablero; al terminar se apaga. No tapa nada. */
const Registro = (() => {
  const COLOR = { yo: '#5da0ff', rival: '#ff5a48' }; let tira, cartel, R = 'assets/', POR = {}, historia = [];
  const mk = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  // retrato: la criatura (cuadro de reposo) a su tamaño, sobre el color de su bando
  async function retrato(q) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 20; const g = cv.getContext('2d');
    if (q.carta && (q.carta.tipo !== 'criatura' && q.carta.tipo !== 'edificio')) { const s = await Carta3D.figura(q.carta); g.drawImage(s, 14, Carta3D.ventana(q.carta).y1 - 27, 20, 20, 0, 0, 20, 20); return cv; }
    const f = q.heroe ? ANIMACIONES['@heroe'] : ANIMACIONES[q.id], h = await Motor.hoja(R + (q.heroe ? 'heroes/' + q.heroe + '.png' : 'sprites/' + f.hoja)), k = (q.oculta && f.a.escondido || f.a.reposo).c[0], por = Math.floor(h.w / f.w);
    g.drawImage(h.img, k % por * f.w, (Math.floor(k / por) + (q.heroe ? 3 : 0)) * f.h, f.w, f.h, Math.round(10 - f.w / 2), 19 - f.h, f.w, f.h); return cv;
  }
  const foto = f => ({ id: f.id, heroe: f.heroe, bando: f.bando, f: f.f, c: f.c, oculta: f.tapada, nombre: f.heroe ? (P.modo === 'ver' ? 'Héroe de ' + nombreDe(f.bando) : f.bando === 'yo' ? 'Tu héroe' : 'Héroe rival') : f.tapada ? 'Cofre cerrado' : cartaU(f).nombre });
  async function cara(q, res) {
    const d = mk('span', 'cara ' + (q.bando || 'nadie')); d.append(await retrato(q));
    if (res) { if (res.arm) d.append(mk('b', 'g arm', '-' + res.arm)); if (res.vida) d.append(mk('b', 'g vida', '-' + res.vida)); if (res.cura) d.append(mk('b', 'g cura', '+' + res.cura)); if (res.muere) d.classList.add('muerta'); } return d;
  }
  const ICONO = { golpe: 'dano', disparo: 'alcance', mover: 'velocidad', invocar: 'costo', objeto: 'costo' };
  const FRASE = {
    golpe: j => `<b>${j.a.nombre}</b> golpea a <b>${j.b.nombre}</b>`, disparo: j => `<b>${j.a.nombre}</b> dispara a <b>${j.b.nombre}</b>`, mover: j => `<b>${j.a.nombre}</b> avanza`, invocar: j => `${j.a.bando === 'yo' ? 'Invocas' : 'El rival invoca'} <b>${j.a.nombre}</b>`, objeto: j => j.b ? `<b>${j.a.nombre}</b> sobre <b>${j.b.nombre}</b>` : `${j.a.bando === 'yo' ? 'Usas' : 'El rival usa'} <b>${j.a.nombre}</b>`
  };
  const cuenta = (r, n) => !r ? '' : r.cura ? `${n} recupera ${r.cura}` : [r.arm && `la armadura para ${r.arm}`, r.vida && `pierde ${r.vida} de vida`].filter(Boolean).join(' y ') + (r.muere ? ' y muere' : '');
  async function fila(j) {
    const d = mk('span', 'fila'), i = mk('i', 'que ' + ICONO[j.tipo]); d.append(await cara(j.a, j.ra), i); if (j.b) d.append(await cara(j.b, j.rb)); if (j.hab && j.hab.length) d.append(mk('b', 'rayito', '★')); return d;
  }
  // Cartel en vivo. Se llama varias veces durante la misma jugada para ir completándola
  let turno = 0;
  async function contar(j, extra) {
    const mio = ++turno, f = await fila(j); if (mio !== turno) return;
    if (!viva) { viva = mk('button', 'ficha viva ' + j.a.bando); tira.prepend(viva); recorta(); } viva.replaceChildren(f);
  }
  let viva = null; const recorta = () => { while (tira.children.length > 6) tira.lastChild.remove(); };
  const callar = () => { if (viva) { viva.remove(); viva = null; } turno++; };
  async function guardar(j) {
    turno++; const b = viva || mk('button', 'ficha viva ' + j.a.bando); if (!viva) tira.prepend(b); viva = null; historia.push(j); b.replaceChildren(await fila(j)); setTimeout(() => b.classList.remove('viva'), 1200); const txt = FRASE[j.tipo](j) + (j.rb ? ': ' + (cuenta(j.rb, 'la criatura') || 'sin daño') : '') + (j.ra ? `. Contraataque: ${cuenta(j.ra) || 'sin daño'}` : '') + (j.hab && j.hab.length ? '. Habilidad: ' + j.hab.join('; ') : ''); b.setAttribute('aria-label', txt.replace(/<[^>]+>/g, ''));
    const abre = () => { tira.querySelectorAll('.abierta').forEach(x => x !== b && x.classList.remove('abierta')); const ya = b.classList.toggle('abierta'); if (!b.querySelector('p')) b.append(mk('p', '', txt + '.')); Sala.marcas.forEach((v, k) => v === 'ultima' && Sala.marcas.delete(k)); Sala.senalar(); if (ya) { Sala.marcas.set(j.de.f + ',' + j.de.c, 'ultima'); Sala.marcas.set(j.a2.f + ',' + j.a2.c, 'ultima'); if (j.de.f !== j.a2.f || j.de.c !== j.a2.c) Sala.senalar(j.de, j.a2, COLOR[j.a.bando]); } };
    b.onclick = () => { Sonido.suena('boton'); abre(); }; recorta();
  }
  return { iniciar(t, c, por, r) { tira = t; cartel = c; POR = por; if (r) R = r; }, contar, callar, guardar, foto, retrato, COLOR, limpiar() { tira.replaceChildren(); historia = []; callar(); } };
})();
