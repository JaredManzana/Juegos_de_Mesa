/* Entrega de premios: la cinemática de cuando ganas algo especial. Sirve para cualquier jefe y para cualquier otro premio.
   Jefe: sale solo. Al añadir uno a JEFES, a ORDEN (semana.js) y a Premios.TITULOS no hay que tocar nada aquí: usa su dibujo, su sala y su color.
   Otro premio, desde cualquier parte: Entrega.abre({ id, titulo, sub, sala, premios })  ·  id: no se repite en ese aparato; sin id sale siempre
     premios: ['titulo:goo', 'borde:goo', 'gesto:goo', 'consuelo:goo'] o sueltos { tipo: 'Regalo', nombre: '50 de rocío', como: 'Por jugar en Navidad', item: 18 }  ·  item: número del dibujo en items.png
     Sin jefe, los premios salen de un cofre.
   Probarla en local: ?local&entrega (todo), ?local&entrega=borde,gesto o ?local&entrega=cofre */
const Entrega = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, L = localStorage, VISTAS = 'relics.entregas';
  const quieto = () => document.body.dataset.calidad === 'baja' || matchMedia('(prefers-reduced-motion:reduce)').matches, espera = ms => new Promise(r => setTimeout(r, ms));
  const COFRE = 36, COLOR = { goo: ['#a6e84a', '#5f9a2a', '#1b2a16', '#d9ff9a'], tengu: ['#a06bff', '#5f3fb0', '#170f26', '#e0c8ff'], '': ['#ffd84a', '#f0a92a', '#7a4a0c', '#fff6c0'] }, ORDEN = ['gesto', 'gesto2', 'consuelo', 'borde', 'titulo'], PUESTO = ['', 'Primer lugar', 'Segundo lugar', 'Tercer lugar'];
  let cola = [], abierta = false, vez = 0, toque = null, ronda = 0, limpia = [];

  /* ---------- qué se entregó ya: por cuenta y en este aparato ---------- */
  const de = () => EN_WEB ? (Acceso.usuario() || {}).id || '' : 'local', vistas = () => { try { const d = JSON.parse(L.getItem(VISTAS)); if (d && d.u === de() && Array.isArray(d.l)) return d.l; } catch { /* de cero */ } return []; };
  const apunta = l => L.setItem(VISTAS, JSON.stringify({ u: de(), l: [...new Set([...vistas(), ...l])].slice(-300) }));

  /* Lo que tiene la cuenta (['borde:goo', ...]) se entrega si hay algo sin enseñar. El gesto de pelear espera a que haya marco o título, para que salga todo junto */
  function revisa(l, podioDe) {
    const ya = vistas(), por = {}; for (const x of l) { const [q, j] = x.split(':'); if (ORDEN.includes(q) && Object.hasOwn(JEFES, j) && !ya.includes(x)) (por[j] = por[j] || []).push(x); }
    for (const j in por) if (por[j].some(x => /^(borde|titulo):/.test(x))) pide({ jefe: j, premios: por[j], cayo: l.includes('borde:' + j), podio: podioDe && podioDe(j) });
  }
  function pide(o) { const k = o.id || (o.jefe ? 'jefe:' + o.jefe : ''); if (k && cola.some(x => x.k === k)) return; cola.push({ ...o, k }); clearInterval(ronda); ronda = setInterval(mira, 700); mira(); }
  // sale en el menú y cuando no hay otra ventana encima; si estás en partida, espera
  const cabe = () => !abierta && window.LISTO && !document.hidden && document.body.classList.contains('en-menu') && !document.body.classList.contains('sin-cuenta') && ['inicio', 'novedades', 'jefe', 'ranked', 'pase', 'buzon'].includes($('#menu').dataset.p) && !ElRefugio.abierto && !document.querySelector('.capa.ve,#gente.ve,#chat.ve,#sobre,#pase-v:not([hidden])');
  function mira() { if (!cola.length) return clearInterval(ronda); if (cabe()) { const o = cola.shift(); corre(o).catch(e => { console.error(e); cierra(); }); } }
  function abre(o) { if (o.id && vistas().includes(o.id)) return false; pide(o); return true; }

  /* ---------- dibujos ---------- */
  const lienzo = (w, h, k) => { const c = el('canvas'); c.width = w; c.height = h; c.style.setProperty('--w', w); c.style.setProperty('--h', h); if (k) c.className = k; return c; };
  // el bicho del jefe con sus animaciones de verdad. pon('hincha') cambia de animación; las que no se repiten avisan al acabar
  async function bicho(id) {
    const f = ANIMACIONES['@' + id], h = await Motor.hoja('assets/sprites/' + f.hoja), c = lienzo(f.w, f.h, 'jefe'), g = c.getContext('2d'), por = Math.floor(h.w / f.w); let a = f.a.reposo, t0 = performance.now(), fin = null, vivo = true;
    (function pinta() { if (!vivo) return; let n = Math.floor((performance.now() - t0) / 1000 * a.fps); if (a.bucle) n %= a.c.length; else if (n >= a.c.length) { n = a.c.length - 1; if (fin) { fin(); fin = null; } } const k = a.c[n]; g.clearRect(0, 0, f.w, f.h); g.drawImage(h.img, k % por * f.w, Math.floor(k / por) * f.h, f.w, f.h, 0, 0, f.w, f.h); setTimeout(pinta, 40); })();
    limpia.push(() => vivo = false); return { c, pon: n => { a = f.a[n] || f.a.reposo; t0 = performance.now(); return a.bucle ? null : new Promise(r => fin = r); } };
  }
  async function item(n) { const h = await Motor.hoja('assets/sprites/objetos/items.png'), c = lienzo(16, 16, 'item'); c.getContext('2d').drawImage(h.img, n % 16 * 16, Math.floor(n / 16) * 16, 16, 16, 0, 0, 16, 16); return c; }
  const miCarta = () => { const m = Mazos.activo; return m && Object.keys(m.cartas).map(i => POR[i]).find(c => c && c.tipo === 'criatura') || CARTAS.find(c => c.tipo === 'criatura'); };
  // cada premio: cómo se ve en grande y en chico
  async function ficha(x) {
    if (typeof x === 'object') return { tipo: x.tipo || 'Premio', nombre: x.nombre, como: x.como || '', dib: x.dib || await item(x.item || 0), corto: x.corto, chico: x.chico || await item(x.item || 0) };
    const [q, j] = x.split(':'), J = (JEFES[j] || {}).nombre || Premios.texto(j);
    if (q === 'titulo') { const placa = () => { const p = el('div', 'placa-t'); p.append(el('b', '', Identidad.nombre()), Premios.chapa(j)); return p; }; return { q, tipo: 'Título', nombre: `«${Premios.texto(j)}»`, como: 'Se ve junto a tu nombre en la partida y en el chat.', dib: placa(), chico: Premios.chapa(j) }; }
    if (q === 'borde') { const c = miCarta(), [a, b, d] = await Promise.all([Carta3D.plana(c, 6), Carta3D.plana(c, 6, j), Carta3D.plana(c, 4, j)]), caja = el('div', 'carta-m'); b.classList.add('nuevo'); caja.append(a, b, el('i', 'filo')); const m = lienzo(d.width, Math.round(d.width * 5 / 3)); m.getContext('2d').drawImage(d, 0, 0); /* sin la franja del canto */ return { q, tipo: 'Marco de carta', corto: 'Marco', nombre: `Marco de ${J}`, como: 'Tu rival también lo ve en tus cartas.', dib: caja, chico: m }; }
    const id = Object.keys(Stickers.PREMIO).find(k => Stickers.PREMIO[k].join(':') === x), dib = async lado => { const c = await Stickers.dibujo(id, lado); limpia.push(() => c.parar()); return c; }; if (!id) return null;
    return { q, tipo: 'Emote', nombre: Stickers.L[id][9], como: 'Úsalo en la partida para hablar con tu rival.', dib: await dib(200), chico: await dib(60), son: Stickers.L[id][7] };
  }

  /* ---------- la cinemática ---------- */
  // un toque adelanta: lo que se esté esperando termina ya
  const pausa = ms => new Promise(r => { const t = setTimeout(fin, ms); function fin() { clearTimeout(t); if (toque === fin) toque = null; r(); } toque = fin; }), hastaToque = () => new Promise(r => toque = () => { toque = null; r(); });
  async function corre(o) {
    abierta = true; const mia = ++vez, sigue = () => mia === vez, e = $('#entrega'), poco = quieto(), J = o.jefe && JEFES[o.jefe], col = COLOR[o.jefe] || COLOR[''], esc = e.querySelector('.escena-e'), centro = e.querySelector('.centro-e'), fila = e.querySelector('.fila-e'), pista = e.querySelector('.pista-e'), h = e.querySelector('h1'), sub = e.querySelector('.sub-e'), fin = e.querySelector('.fin-e');
    const podio = o.podio ? await Promise.race([Promise.resolve(o.podio).catch(() => []), espera(4000).then(() => [])]) : [], lista = [...o.premios].sort((a, b) => ORDEN.indexOf(String(a).split(':')[0]) - ORDEN.indexOf(String(b).split(':')[0])), fs = (await Promise.all(lista.map(x => ficha(x).catch(() => null)))).filter(Boolean);
    const fuente = J ? await bicho(o.jefe) : { c: await item(COFRE), pon: () => null }; if (!sigue()) return; if (!fs.length || !document.body.classList.contains('en-menu')) { soltar(); abierta = false; if (fs.length) pide(o); return; }
    const yo = podio.find(x => x.yo), titulo = o.titulo || (J ? o.cayo ? `¡${J.nombre} ha caído!` : `Fin de la semana de ${J.nombre}` : '¡Tienes un premio!');
    e.className = J ? 'con-jefe' : 'con-cofre'; e.style.setProperty('--col', col[0]); e.style.setProperty('--hondo', col[2]); e.style.setProperty('--claro', col[3]); e.querySelector('.fondo-e').style.backgroundImage = `url(assets/ui/sala-${o.sala || (J && J.sala) || 'prison'}.webp)`;
    h.textContent = titulo; sub.textContent = ''; centro.replaceChildren(fuente.c); fila.replaceChildren(); fin.replaceChildren(); pista.textContent = J ? 'Toca para recoger tus premios' : 'Toca para abrirlo'; e.hidden = false; e.onclick = ev => { if (!ev.target.closest('button') && toque) toque(); }; e.focus({ preventScroll: true });
    const fx = Epico.lluvia(e.querySelector('.chispas-e')), punto = (n, x = .5, y = .46, v = 150) => { if (!poco) fx.chispas(x, y, n, col, v); }; limpia.push(() => fx.para());
    const golpe = (n = 14, luz = .6) => { if (poco) return; esc.animate(Array.from({ length: 8 }, (_, i) => ({ transform: i === 7 ? 'none' : `translate(${(Math.random() - .5) * n * (1 - i / 8)}px,${(Math.random() - .5) * n * (1 - i / 8)}px)` })), { duration: 380 }); e.querySelector('.luz-e').animate([{ opacity: luz }, { opacity: 0 }], { duration: 420 }); };
    // 1. el jefe, o el cofre, espera a que lo toques: ese toque también deja que suene
    await hastaToque(); if (!sigue()) return; e.classList.add('abre'); pista.textContent = ''; Sonido.abrir().catch(() => {});
    // 2. se hincha tres veces y revienta
    if (!poco) { fuente.pon('hincha'); for (const [i, z] of [1.14, 1.3, 1.5].entries()) { Sonido.suena(J ? 'gas' : 'carta-tomar', .6 + i * .2); fuente.c.animate([{ scale: i ? String([1, 1.14, 1.3][i]) : '1' }, { scale: String(z + .08) }, { scale: String(z) }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }); punto(8, .5, .5, 70); await pausa(340); if (!sigue()) return; } }
    Sonido.suena('choque'); Sonido.suena('gloria'); golpe(30, .9); punto(120, .5, .5, 230); const cae = fuente.pon('morir'); fuente.c.animate([{ opacity: 1 }, { opacity: 0, scale: poco ? '1' : '1.9' }], { duration: poco ? 200 : 420, fill: 'forwards' }); if (cae) await Promise.race([cae, espera(420)]);
    e.classList.add('titular'); sub.textContent = o.sub || (yo ? `${PUESTO[yo.puesto] || 'En el podio'} con ${yo.dano} de daño` : J && o.cayo ? 'Lo vencieron entre todos, y tú ayudaste' : ''); if (o.podio && podio.length) await pintaPodio(podio); await pausa(poco ? 900 : podio.length ? 2600 : 1500); if (!sigue()) return; e.classList.remove('titular'); centro.replaceChildren();
    // 3. los premios, de uno en uno: aparece en grande, se lee y baja a la fila
    for (const [i, f] of fs.entries()) {
      const p = el('div', 'premio-g p-' + (f.q || 'cosa')), t = el('div', 'letra-p'), marco = el('div', 'dib-e'); marco.append(f.dib); t.append(el('small', '', f.tipo), el('b', '', f.nombre), el('span', '', f.como)); p.append(marco, t); centro.replaceChildren(p); pista.textContent = `${i + 1} de ${fs.length}`;
      if (!poco) marco.animate([{ scale: '.2', opacity: 0 }, { scale: '1.12', opacity: 1, offset: .7 }, { scale: '1' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); Sonido.suena('carta-mostrar'); punto(40);
      if (f.q === 'borde') { await pausa(poco ? 100 : 750); if (!sigue()) return; p.classList.add('baja-marco'); Sonido.suena('gas', .9); await pausa(poco ? 100 : 1000); if (!sigue()) return; p.classList.add('puesto'); Sonido.suena('logro'); punto(50); golpe(8, .3); }
      else if (f.q === 'titulo') { await pausa(poco ? 100 : 620); if (!sigue()) return; p.classList.add('sella'); Sonido.suena('letra'); golpe(18, .5); punto(80); Sonido.suena('logro'); }
      else Sonido.suena(f.son || 'logro', .8);
      await pausa(3000); if (!sigue()) return;
      const s = el('div', 'gana-e'); s.append(f.chico, el('small', '', f.corto || f.tipo)); fila.append(s); if (!poco) { const a = marco.getBoundingClientRect(), b = s.getBoundingClientRect(); marco.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.3)`, opacity: .4 }], { duration: 300, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'forwards' }); t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' }); s.animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], { duration: 320 }); await espera(300); if (!sigue()) return; s.animate([{ scale: '1.25' }, { scale: '1' }], { duration: 200, easing: 'ease-out' }); } Sonido.suena('oro');
    }
    // 4. todo lo ganado junto, y ponérselo ya
    apunta([...o.premios.filter(x => typeof x === 'string'), ...(o.id ? [o.id] : [])]); Premios.visto(); Semana.insignia(); centro.replaceChildren(); e.classList.add('final-e'); pista.textContent = ''; sub.textContent = fs.length === 1 ? 'Ya es tuyo para siempre' : 'Ya son tuyos para siempre'; if (!poco) fx.monedas(); Sonido.suena('victoria', .7);
    const usa = Premios.usa(), falta = o.premios.filter(x => typeof x === 'string').map(x => x.split(':')).map(([q, j]) => [{ titulo: 't', borde: 'b' }[q], j]).filter(([k, j]) => k && usa[k] !== j), b1 = el('button', 'principal', falta.length ? 'Ponérmelo' : '¡Genial!'); b1.onclick = () => { falta.forEach(([k, j]) => Premios.pon(k, j)); Sonido.suena('carta-soltar'); cierra(); }; fin.append(b1); if (falta.length) { const b2 = el('button', '', 'Ahora no'); b2.onclick = cierra; fin.append(b2); } b1.focus({ preventScroll: true });
    async function pintaPodio(l) { const d = el('ol', 'podio-e'); d.append(...l.slice(0, 3).map(x => { const i = el('li', 'n' + x.puesto + (x.yo ? ' yo' : '')); i.append(el('i', '', x.puesto + 'º'), el('b', '', x.nombre), el('span', '', x.dano + ' de daño')); return i; })); centro.replaceChildren(d); for (const [n, li] of [...d.children].reverse().entries()) if (!poco) li.animate([{ opacity: 0, translate: '0 40px' }, { opacity: 1, translate: '0 0' }], { duration: 320, delay: n * 260, easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'backwards' }); }
  }
  function soltar() { limpia.forEach(f => f()); limpia = []; toque = null; }
  function cierra() { vez++; soltar(); const e = $('#entrega'); e.hidden = true; e.className = ''; e.querySelector('.centro-e').replaceChildren(); e.querySelector('.fila-e').replaceChildren(); abierta = false; }
  addEventListener('keydown', e => { if (!abierta || $('#entrega').hidden) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); $('#entrega .fin-e button') ? cierra() : toque && toque(); } else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button') && toque) { e.preventDefault(); toque(); } }, true);
  // en local, para verla cuando quieras
  function prueba() { const q = !EN_WEB && new URLSearchParams(location.search).get('entrega'); if (q == null || q === false) return; if (q === 'cofre') return pide({ titulo: 'Regalo de prueba', sub: 'Solo sale en tu computadora', premios: [{ tipo: 'Regalo', nombre: 'Bolsa de oro', como: 'Esto es un ejemplo.', item: 18 }] }); const jf = Semana.cual(), l = (q || (JEFES[jf].todos ? 'gesto,gesto2,borde,titulo' : 'gesto,consuelo,borde,titulo')).split(',').map(x => x + ':' + jf); pide({ jefe: jf, premios: l, cayo: l.includes('borde:' + jf), podio: [{ puesto: 1, nombre: 'Marea', dano: 212 }, { puesto: 2, nombre: Identidad.nombre(), dano: 187, yo: l.includes('titulo:' + jf) }, { puesto: 3, nombre: 'Kobo', dano: 143 }] }); }
  return { revisa, abre, cierra, prueba, get abierta() { return abierta; } };
})();
