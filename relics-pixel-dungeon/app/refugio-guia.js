/* La guía de la primera vez en el refugio: se oscurece todo menos lo que toca, una mano enseña el gesto y el héroe camina solo de un sitio a otro.
   Se puede saltar en cualquier momento (pregunta antes). Lo que ya esté hecho se salta solo. */
const GuiaRefugio = (() => {
  const MANO = ['....oo........', '...owwo.......', '...owwo.......', '...owwo.......', '...owwooo.....', '...owwowwoo...', '.ooowwowwowwo.', 'owwowwwwwowwwo', 'owwwwwwwwwwwwo', '.owwwwwwwwwwso', '..owwwwwwwwwso', '..owwwwwwwwso.', '...owwwwwwsso.', '....orrrrrro..', '....orrrrrro..', '....oooooooo..'], TINTA = { o: '#1a0f14', w: '#fff3dc', s: '#d9b48c', r: '#c0303c' }, K = 3, REGALO = 40;
  const $ = s => document.querySelector(s), mundo = (x, y, z, r) => { const p = Motor.aPantalla(x, y, z), k = p.k * r; return { x: p.x - k, y: p.y - k, w: k * 2, h: k * 2, cx: p.x, cy: p.y }; }, deEl = e => { const r = e && e.getBoundingClientRect(); return r && r.width ? { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height * .55 } : null; };
  let A, S, R, i = -1, vivo = false, cv, g, mem = {}, frase = '', sitio = '', listoEn = 0, tiembla = -1e9, antes = 0, chispas = [], pregunta = false;
  const ve = s => $(s).classList.contains('ve'), yo = () => A.yo(), cerca = (x, z, d) => Math.hypot(yo().x - x, yo().z - z) < d, nido = () => mundo(S.nido.c - 3, .35, S.nido.f - 3, .62), maceta = () => mundo(mem.m.c - 3, .3, mem.m.f - 3, .6), elNido = () => ({ t: 'nido', o: S.nido }), laMaceta = () => ({ t: 'maceta', o: mem.m }), enPanel = s => ve('#panel') ? $('#panel ' + s) : null;
  // t: lo que dice. a: qué se señala. ya: cuándo está hecho. si: solo si hace falta. va: el héroe camina solo hasta ahí. info: basta con tocarlo
  // lo más cercano de esa clase, dentro de la casa y sin otra cosa encima: se trae a un sitio despejado para que la mano no señale dos a la vez
  const cercano = k => { const s = S.sucio.filter(q => q.k === k).sort((a, b) => Math.hypot(a.x - yo().x, a.z - yo().z) - Math.hypot(b.x - yo().x, b.z - yo().z))[0]; if (Math.abs(s.x) > 2.6 || s.z < -1.6 || s.z > 2.2) { s.x = k === 'tela' ? 1 : 0; s.z = k === 'tela' ? 1 : -1; } return s; };
  const PASOS = [
    { t: 'Toca el suelo para caminar', ini() { mem.p = [2, 0]; }, m: () => ({ t: 'suelo' }), a: () => mundo(2, 0, 0, .55), ya: () => cerca(2, 0, 1) && !yo().ruta.length },
    { t: '¡Qué desastre! Frota la telaraña', frota: true, si: () => S.sucio.some(s => s.k === 'tela'), ini() { mem.s = cercano('tela'); mem.s.f = 5; }, m: () => ({ t: 'sucio', o: mem.s }), a: () => mundo(mem.s.x, .02, mem.s.z, .6), ya: () => !S.sucio.includes(mem.s) },
    { t: 'Arranca la maleza: tira hacia arriba', sube: true, si: () => S.sucio.some(s => s.k === 'maleza'), ini() { mem.s = cercano('maleza'); }, m: () => ({ t: 'sucio', o: mem.s }), a: () => mundo(mem.s.x, .35, mem.s.z, .6), ya: () => !S.sucio.includes(mem.s) },
    { t: 'Recoge la gota: con rocío se compra', ini() { const o = S.gotas.find(q => Math.hypot(q.x + 1, q.z - 1) < 1.2); mem.g = o || { x: -1, z: 1 }; if (!o) S.gotas.push(mem.g); }, m: () => ({ t: 'gota', o: mem.g }), a: () => mundo(mem.g.x, .2, mem.g.z, .5), ya: () => !S.gotas.includes(mem.g) },
    { t: 'Vamos a la incubadora', va: [10, 0], si: () => S.nido.h && (S.nido.h.primero || R.falta(S.nido.h) <= 0) },
    { t: 'Frota el huevo para darle calor', frota: true, si: () => S.nido.h && S.nido.h.primero && R.falta(S.nido.h) > 0, m: elNido, a: nido, ya: () => !S.nido.h || R.falta(S.nido.h) <= 0 },
    { t: '¡Ya nace! Tócalo', si: () => S.nido.h && R.falta(S.nido.h) <= 0, m: elNido, a: nido, ya: () => !S.nido.h && mem.nacio && !ve('#nace') },
    { t: 'Tu criatura tiene hambre: tócala', t2: 'Dale una baya', si: () => S.bayas > 0 && S.bichos.some(R.hambre), ini() { const h = yo(); mem.b = A.bichos().filter(b => !b.yo && R.hambre(b.d)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0]; if (Math.hypot(mem.b.x - S.nido.c + 3, mem.b.z - S.nido.f + 3) < .8) { mem.b.x = 11; mem.b.z = 0; mem.b.dir = -1; Reloj.anim(420, k => mem.b.y = Math.sin(k * Math.PI) * .5); } if (!seve()) A.ve(mem.b.x, mem.b.z, null, 1.5); }, m: () => ({ t: 'bicho', o: mem.b }), a: () => deEl(enPanel('.cu>.principal')) || mundo(mem.b.x, mem.b.y + .4, mem.b.z, .55), ya: () => !R.hambre(mem.b.d), cada() { mem.b.quieto = Reloj.t + 1; mem.b.ruta = []; } },
    { t: 'Frótala para acariciarla', frota: true, si: () => mem.b, ini() { mem.mimo = mem.b.d.hoy && mem.b.d.hoy.mimo || 0; }, m: () => ({ t: 'bicho', o: mem.b }), a: () => mundo(mem.b.x, mem.b.y + .4, mem.b.z, .6), ya: () => !!mem.b.d.hoy && (mem.b.d.hoy.mimo || 0) > mem.mimo, cada() { mem.b.quieto = Reloj.t + 1; mem.b.ruta = []; } },
    { t: 'Ahora, al huerto', va: [-10, 0], si: () => S.macetas.some(m => !m.p) && Object.values(S.semillas).some(Boolean) },
    { t: 'Toca una maceta', t2: 'Elige una semilla', si: () => S.macetas.some(m => !m.p) && Object.values(S.semillas).some(Boolean), ini() { mem.m = [...S.macetas].filter(m => !m.p).sort((a, b) => Math.hypot(a.c - 3 - yo().x, a.f - 3 - yo().z) - Math.hypot(b.c - 3 - yo().x, b.f - 3 - yo().z))[0]; }, m: laMaceta, a: () => deEl(enPanel('.sem')) || maceta(), ya: () => !!mem.m.p },
    { t: 'Tiene sed: tócala para regar', si: () => mem.m && mem.m.p && R.sed(mem.m.p), m: laMaceta, a: maceta, ya: () => !mem.m.p || !R.sed(mem.m.p) },
    { t: 'Aquí compras suelo, paredes, muebles y huevos', info: true, a: () => deEl($('#b-tienda')) },
    { t: '¿No sabes qué hacer? Toca aquí y te llevo', info: true, si: () => !$('#pista').hidden, a: () => deEl($('#pista')) }
  ];
  function seve() { const p = Motor.aPantalla(mem.b.x, .3, mem.b.z); return p.x > 60 && p.x < innerWidth - 60 && p.y > 90 && p.y < innerHeight - 120; }
  const dentro = (r, e, m = 10) => r && e.clientX > r.x - m && e.clientX < r.x + r.w + m && e.clientY > r.y - m && e.clientY < r.y + r.h + m, lista = () => performance.now() > listoEn;
  // solo responde lo señalado
  function filtra(e) {
    if (!vivo || pregunta || !e.target.closest || e.target.closest('#sin-tablero,#b-salta,#nace,#panel .equis')) return; const p = PASOS[i]; if (!p) return; const r = p.a && lista() ? p.a() : null, bien = !p.va && dentro(r, e); if (bien && !p.info) return;
    e.stopImmediatePropagation(); e.preventDefault(); if (e.type !== 'click') return; if (bien) return sigue(); if (lista()) { tiembla = performance.now(); Sonido.suena('error', .5); }
  }
  for (const t of ['pointerdown', 'click', 'contextmenu']) addEventListener(t, filtra, true);
  function entra(n) { i = n; while (PASOS[i] && PASOS[i].si && !PASOS[i].si()) i++; const p = PASOS[i]; if (!p) return acaba(true); frase = sitio = ''; document.body.classList.toggle('en-pista', p === PASOS[PASOS.length - 1]); listoEn = performance.now() + 350; if (p.ini) p.ini(); }
  function sigue() { const r = PASOS[i].a && PASOS[i].a(); if (r) for (let n = 0; n < 24; n++) { const a = Math.random() * 6.283, v = 20 + Math.random() * 50; chispas.push({ x: r.cx / K, y: r.cy / K, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, t: 0, c: ['#ffe44a', '#fff6c0', '#a6e84a', '#ff9d3a'][n % 4] }); } if (!PASOS[i].va) Sonido.suena('oro', .7); entra(i + 1); }
  function acaba(bien) { vivo = false; S.guia = 1; S.sembro = 1; $('#capa-guia').hidden = $('#guia-r').hidden = $('#b-salta').hidden = true; document.body.classList.remove('guiando', 'en-pista'); if (bien) { S.rocio += REGALO; A.fiesta(); A.dice(S.sucio.length ? `¡Listo! Te regalo ${REGALO} de rocío. Limpia todo y ponle suelo y paredes.` : `¡Listo! Te regalo ${REGALO} de rocío para empezar.`); } A.barra(); R.guarda(); }
  function salta() { if (pregunta) return; pregunta = true; A.panel('¿Saltar la guía?', null, A.nota('Puedes aprender por tu cuenta: arriba siempre verás qué hacer.'), A.boton('Seguir con la guía', A.cierra, 'principal'), A.boton('Saltar', () => { A.cierra(); acaba(false); }, 'suelto')); }

  const marca = r => { const x = Math.round(r.x / K) - 1, y = Math.round(r.y / K) - 1, w = Math.round(r.w / K) + 2, h = Math.round(r.h / K) + 2, a = Math.round(Math.abs(Math.sin(performance.now() / 260)) * 2), L = Math.min(7, w >> 1, h >> 1); for (const [o, c] of [[1, '#1a0f14'], [0, '#ffe44a']]) { g.fillStyle = c; for (const [px, py, dx, dy] of [[x - a, y - a, 1, 1], [x + w + a, y - a, -1, 1], [x - a, y + h + a, 1, -1], [x + w + a, y + h + a, -1, -1]]) { g.fillRect((dx > 0 ? px : px - L) + o, (dy > 0 ? py : py - 2) + o, L, 2); g.fillRect((dx > 0 ? px : px - 2) + o, (dy > 0 ? py : py - L) + o, 2, L); } } };
  const mano = (x, y, baja) => { x = Math.round(x) - 5; y = Math.round(y) + (baja ? 0 : 3); MANO.forEach((f, b) => [...f].forEach((c, a) => { if (c !== '.') { g.fillStyle = TINTA[c]; g.fillRect(x + a, y + b, 1, 1); } })); };
  function burbuja(p, r) {
    const e = $('#guia-r'), t = p.t2 && ve('#panel') ? p.t2 : p.t; if (t !== frase) { frase = t; e.querySelector('p').textContent = t; e.querySelector('.pasitos').replaceChildren(...PASOS.map((_, n) => { const d = document.createElement('i'); d.className = n < i ? 've' : n === i ? 'aqui' : ''; return d; })); e.classList.remove('salta'); void e.offsetWidth; e.classList.add('salta'); sitio = ''; }
    e.hidden = false; const w = e.offsetWidth, h = e.offsetHeight, W = innerWidth, H = innerHeight, m = (W - w) / 2, tapa = ([x, y]) => r && !(r.x - 14 > x + w || r.x + r.w + 14 < x || r.y - 14 > y + h || r.y + r.h + 40 < y), l = [[m, $('#b-salta').getBoundingClientRect().bottom + 10], [m, H * .62], [m, H * .3], [8, H * .4], [m, H - h - 8]], n = sitio && !tapa(l[sitio]) ? sitio : Math.max(0, l.findIndex(q => !tapa(q))); if (String(n) + W === sitio + W && e.dataset.w === String(W)) return; sitio = String(n); e.dataset.w = W; e.style.left = Math.round(l[n][0]) + 'px'; e.style.top = Math.round(l[n][1]) + 'px';
  }
  function pinta(t) {
    if (!vivo) return; requestAnimationFrame(pinta); const dt = Math.min(.05, (t - antes) / 1000 || 0); antes = t; const W = Math.ceil(innerWidth / K), H = Math.ceil(innerHeight / K); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } g.clearRect(0, 0, W, H); if (pregunta && !ve('#panel')) pregunta = false; if (ve('#nace')) mem.nacio = true;
    let p = PASOS[i]; if (!pregunta) { if (p.cada) p.cada(); if (p.va) { if (cerca(...p.va, .3)) { sigue(); return; } if (!yo().ruta.length) A.ve(...p.va); } else if (lista() && !p.info && p.ya()) { sigue(); return; } } p = PASOS[i];
    const calla = pregunta || ve('#nace') || (p.t[0] === '¡' && !S.nido.h); $('#guia-r').hidden = calla; $('#b-salta').hidden = ve('#nace'); if (!calla) {
      const r = p.a && lista() ? p.a() : null; if (r) {
        g.fillStyle = 'rgba(8,4,12,.6)'; g.fillRect(0, 0, W, H); g.clearRect(Math.round(r.x / K) - 1, Math.round(r.y / K) - 1, Math.round(r.w / K) + 2, Math.round(r.h / K) + 2); marca(r); const s = t - tiembla < 420 ? Math.sin(t / 22) * 4 : 0, x = r.cx / K + s, y = r.cy / K, k = (t / 900) % 1;
        if (p.sube) mano(x, y + 6 - k * 22, k < .8); else if (p.frota) mano(x + Math.sin(t / 150) * r.w / K * .3, y + 2, true); else { if (k > .45) { g.strokeStyle = `rgba(255,236,120,${1 - (k - .45) / .55})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 3 + (k - .45) * 20, 0, 6.284); g.stroke(); } mano(x, y + (k < .45 ? Math.cos(k / .45 * 1.57) * 6 : 0), k > .4 && k < .7); }
      } burbuja(p, r);
    }
    chispas = chispas.filter(c => (c.t += dt) < .8); for (const c of chispas) { c.vy += 90 * dt; c.x += c.vx * dt; c.y += c.vy * dt; g.globalAlpha = Math.min(1, (.8 - c.t) * 4); g.fillStyle = c.c; g.fillRect(c.x | 0, c.y | 0, 2, 2); } g.globalAlpha = 1;
  }
  function empieza(api) {
    A = api; S = A.S; R = Refugio; cv = $('#capa-guia'); g = cv.getContext('2d'); cv.hidden = $('#b-salta').hidden = false; document.body.classList.add('guiando'); $('#guia-r .cara').replaceChildren(A.cara()); $('#b-salta').onclick = salta; vivo = true; entra(0); requestAnimationFrame(pinta);
  }
  // lo que se toca durante la guía es siempre lo señalado, aunque haya algo delante
  const pide = () => { const p = vivo && PASOS[i]; return p && p.m ? p.m() : null; };
  return { empieza, pide, get viva() { return vivo; }, get paso() { return i; }, get blanco() { const p = PASOS[i]; return vivo && p && p.a && lista() ? p.a() : null; }, PASOS };
})();
window.GuiaRefugio = GuiaRefugio;
