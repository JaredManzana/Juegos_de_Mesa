/* Refugio nuevo: caldero, pociones y álbum de plantas. Las recetas, los cruces y los números están en aldea-datos.js; aquí solo las ventanas y los efectos.
   x: lo que presta aldea.js (héroe, ventanas, avisos). El álbum usa el libro del refugio de antes (refugio.css) */
function creaBotica(x) {
  const { $, el, h, boton, di, suena } = x, quieto = matchMedia('(prefers-reduced-motion:reduce)'), dib = (n, z = 3) => Pinta.icono(n, z * Math.max(AL[n][2], AL[n][3])), nom = k => k === 'hongo' ? 'Hongo' : k === 'cristal' ? 'Cristal' : PLANTAS[k].n, icoDe = k => k === 'hongo' ? 'q2_1_3' : k === 'cristal' ? 'cris' : `q${k}_3`, reloj = s => { s = Math.ceil(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const enRecetas = new Set(Object.values(POCIONES).flatMap(P => P.r.flatMap(r => Object.keys(r).flatMap(k => k === 'hongo' ? HONGOS : [k])))), sirve = k => enRecetas.has(k);

  /* ---------- pestañas de la bolsa ---------- */
  const conPremio = () => Object.keys(G_PLANTAS).some(g => !x.S.albP[g] && Aldea.lleva(+g) === Aldea.delGrupo(+g).length);
  function pestas(c, t) { const d = el('div', 'bots'); d.style.marginTop = 0; for (const [k, n, f] of [['bolsa', 'Bolsa', x.bolsa], ['pociones', 'Pociones', () => frascos()], ['album', 'Álbum', () => { x.cierra(); album(); }]]) { const b = boton(n, () => { suena('boton', .6); f(); }); b.dataset.t = k; b.setAttribute('aria-pressed', k === t); if (k === 'album' && conPremio()) b.append(el('i', 'punto')); d.append(b); } c.append(d); }
  const avisa = () => { const b = $('#b-bolsa'); if (b) b.classList.toggle('aviso', conPremio()); };

  /* ---------- beber ---------- */
  function frascos() {
    x.panel('Tu bolsa', c => {
      pestas(c, 'pociones'); const S = x.S, l = Object.keys(POCIONES).filter(k => S.poc[k] > 0); if (!l.length) { c.append(el('p', 'nota', S.mue.some(m => m.k === '2_14') ? 'No tienes pociones. Prepáralas tocando tu caldero.' : 'No tienes pociones. Pon un caldero y prepáralas con tu cosecha.')); if (!S.mue.some(m => m.k === '2_14')) { const d = el('div', 'bots'); d.append(boton('Poner un caldero', () => { x.cierra(); x.abreObra('caldero'); }, 'principal')); c.append(d); } return; }
      for (const k of l) { const P = POCIONES[k], b = boton(k === 'lluvia' ? 'Lanzar' : 'Beber', () => { const e = bebe(k); if (e) { suena('error'); return di(e, 3400); } x.cierra(); }); b.dataset.bebe = k; c.append(x.fila('po_' + k, `${P.n} x${S.poc[k]}`, P.d, b)); }
    });
  }
  // devuelve un texto si ahora no sirve (y no se gasta)
  function bebe(k) {
    const S = x.S, P = POCIONES[k], N = Aldea.ahora(), [hx, hy] = x.casilla(); if (!(S.poc[k] > 0)) return 'No te queda ninguna'; if (x.enGr() && (k === 'volver' && !Aldea.piso || ['crecer', 'lluvia'].includes(k))) return 'Aquí abajo no hace nada: sal a tu terreno'; let dicho = '';
    if (k === 'crecer') { const l = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const i = Aldea.id(hx + a, hy + b), q = S.huerto[i]; if (q && q.p && Aldea.crece(q.p) < 1) l.push(i); } if (!l.length) return 'No hay plantas creciendo a tu lado. Acércate a tu huerto'; for (const i of l) { const p = S.huerto[i].p, [a, b] = Aldea.xy(i); p.ini -= (p.ini + p.dur - N) / 2; Pinta.chispa(a * 16 + 8, b * 16 + 6, ['#4fd06a', '#c8ff9a'], 12, 50); } dicho = l.length === 1 ? 'Una planta dio un estirón' : `${l.length} plantas dieron un estirón`; }
    else if (k === 'lluvia') { const l = Object.values(S.huerto).filter(q => q.p && Aldea.sed(q.p)); if (!l.length) return 'Ninguna planta tiene sed ahora'; for (const q of l) Aldea.riega(q.p); Pinta.llueve(5); suena('regar'); dicho = l.length === 1 ? 'La lluvia regó 1 planta' : `La lluvia regó ${l.length} plantas`; }
    else if (k === 'volver') { Pinta.chispa(h.x, h.y - 6, ['#a06aff', '#e0c8ff'], 24, 80); if (!x.vuelve()) return 'Tu campamento está tapado: despeja un sitio'; suena('teleporte'); dicho = 'De vuelta en el campamento'; }
    else if (k === 'ver' || k === 'calma') { const e = x.cria(k); if (e) return e; dicho = k === 'ver' ? 'Ahora ves qué hay en cada huevo' : 'Tu próxima doma irá más despacio'; }
    else if (k === 'cruces') { if (S.seguro) return 'Ya tienes un cruce asegurado'; S.seguro = 1; dicho = 'El próximo cruce que coseches sale seguro'; }
    else { S.ef[k] = (S.ef[k] || 0) + P.s; dicho = { luz: 'Brillas en la oscuridad', fuerza: 'Tus golpes valen por dos', suerte: 'Te sientes con suerte' }[k]; }
    Aldea.gasta(k); suena('trago'); Pinta.chispa(h.x, h.y - 4, [P.c, '#ffffff'], 22, 70); Pinta.rehaz(); di(dicho, 3200); pintaEf(); return '';
  }
  // fichas con lo que queda de cada poción
  let tE = 0; function pintaEf() { const S = x.S, c = $('#efectos'), l = [...Object.keys(S.ef).filter(k => S.ef[k] > 0), ...(S.seguro ? ['cruces'] : []), ...(S.calma ? ['calma'] : [])], k0 = l.join(); if (c.dataset.k !== k0) { c.dataset.k = k0; c.replaceChildren(...l.map(k => { const d = el('div'); d.dataset.k = k; d.title = POCIONES[k].n; d.append(dib('po_' + k, 2), el('b')); return d; })); } for (const d of c.children) { const t = d.dataset.k === 'cruces' ? 'Cruce' : d.dataset.k === 'calma' ? 'Doma' : reloj(S.ef[d.dataset.k]), b = d.lastChild; if (b.textContent !== t) b.textContent = t; } }
  function pasa(dt) { const S = x.S; for (const k in S.ef) { S.ef[k] -= dt; if (S.ef[k] <= 0) { delete S.ef[k]; di(`Se acabó la ${POCIONES[k].n.toLowerCase()}`); } } tE -= dt; if (tE <= 0) { tE = .5; pintaEf(); } }

  /* ---------- caldero ---------- */
  let cual = 'crecer', hierve = false;
  function caldero() {
    x.panel('Caldero', c => {
      c.classList.add('botica'); const S = x.S, ol = el('div', 'olla'), cv = document.createElement('canvas'), r0 = AL.cald0, g = cv.getContext('2d'), im = new Image(); cv.width = r0[2]; cv.height = r0[3]; cv.className = 'pi'; im.src = 'assets/aldea/piezas.png?v=9'; let col = '';
      const pinta = () => { const q = AL[(col ? 'cald_' + col : 'cald') + (Math.floor(performance.now() / (hierve ? 70 : 170)) & 3)]; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(im, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]); }; im.onload = () => { pinta(); const t = setInterval(() => cv.isConnected ? pinta() : clearInterval(t), 70); };
      const burb = quieto.matches ? 0 : setInterval(() => { if (!cv.isConnected) return clearInterval(burb); if (Math.random() < (hierve ? 1 : .35)) { const b = el('i', 'burbu'); b.style.cssText = `left:${38 + Math.random() * 24}%;background:${POCIONES[cual].c};--d:${Math.round(Math.random() * 26 - 13)}px`; ol.append(b); setTimeout(() => b.remove(), 1100); } }, 110);
      ol.append(el('span', 'brillo-o'), cv); const lista = el('div', 'frascos-o'), det = el('div', 'receta'); lista.setAttribute('role', 'tablist');
      for (const k of Object.keys(POCIONES)) { const b = el('button', 'fr'); b.append(dib('po_' + k, 3)); b.setAttribute('role', 'tab'); b.setAttribute('aria-label', POCIONES[k].n); b.dataset.p = k; b.onclick = () => { cual = k; suena('carta-tomar', .7); ver(); }; lista.append(b); }
      const ver = () => {
        if (!hierve) col = cual; ol.style.setProperty('--c', POCIONES[cual].c); for (const b of lista.children) { const P = POCIONES[b.dataset.p], n = S.poc[b.dataset.p] || 0; b.setAttribute('aria-pressed', b.dataset.p === cual); b.classList.toggle('lista', P.r.some(Aldea.puede)); let e = b.querySelector('em'); if (!n) e && e.remove(); else { if (!e) b.append(e = el('em')); e.textContent = n; } }
        const P = POCIONES[cual]; det.replaceChildren(el('h3', '', P.n), el('p', '', P.d)); P.r.forEach((r, i) => { if (i) det.append(el('p', 'o-bien', 'o bien')); const f = el('div', 'pide'); for (const [k, n] of Object.entries(r)) { const t = Aldea.tiene(k), q = el('div', 'ing' + (t < n ? ' falta' : '')); q.append(dib(icoDe(k), 2), el('small', '', nom(k)), el('b', '', `${Math.min(t, 999)}/${n}`)); f.append(q); } const b = boton('Preparar', () => cuece(r, f), Aldea.puede(r) ? 'principal' : ''); b.disabled = hierve || !Aldea.puede(r); f.append(b); det.append(f); });
      };
      // los ingredientes saltan a la olla, el caldo hierve y sale el frasco
      function cuece(r, f) {
        if (hierve) return; const ing = [...f.querySelectorAll('.ing .pi')], k = cual; if (!Aldea.prepara(k, r)) return; hierve = true; col = k; ol.classList.add('ocupada'); x.marca(); for (const b of det.querySelectorAll('button')) b.disabled = true; const A = ol.getBoundingClientRect(), ms = quieto.matches ? 0 : 420;
        ing.forEach((q, i) => { if (!ms) return; const a = q.getBoundingClientRect(), v = dib(icoDe(Object.keys(r)[i]), 2), X = A.left + A.width / 2 - a.left - a.width / 2, Y = A.top + A.height * .46 - a.top; v.classList.add('vuela-o'); v.style.left = a.left + 'px'; v.style.top = a.top + 'px'; document.body.append(v); v.animate([{ transform: 'none' }, { transform: `translate(${X * .5}px,${Math.min(0, Y) - 46}px) rotate(160deg)`, offset: .5 }, { transform: `translate(${X}px,${Y}px) rotate(330deg) scale(.5)` }], { duration: ms, delay: i * 130, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'both' }).onfinish = () => { v.remove(); suena('burbuja', .9); }; });
        setTimeout(() => { ol.classList.add('hierve'); suena('burbuja'); }, ms); setTimeout(() => { hierve = false; if (!ol.isConnected) return di(`${POCIONES[k].n} lista, está en tu bolsa`); ol.classList.remove('hierve', 'ocupada'); const s = el('span', 'sale-o'); s.append(dib('po_' + k, 4)); ol.append(s); setTimeout(() => s.remove(), 1300); suena('logro', .7); ver(); di(`${POCIONES[k].n} lista. Bébela desde la Bolsa`, 2600); }, ms ? ms + 130 * ing.length + 620 : 60);
      }
      c.append(ol, lista, det); ver();
    });
  }

  /* ---------- álbum ---------- */
  const L = $('#libro-p'), HO = ['0', '1', '2', '3', '4', '5', 'x'], MARCA = { 0: 'q0_2_3', 1: 'q1_0_3', 2: 'q2_0_3', 3: 'q3_1_3', 4: 'q4_5_3', 5: 'q5_0_3', x: 'q5_3_3' }; let hoja = '0', sel = {}, antes = null;
  const maceta = (k, e = 3, si = true, z = 3) => { const v = el('span', 'maceta' + (si ? '' : ' sombra')); v.style.setProperty('--z', z); v.append(dib(`q${k}_${e}`, z)); return v; }, cuando = P => `${P.h < 1 ? Math.round(P.h * 60) + ' min' : P.h + ' h'}${P.cuando ? `, se siembra de ${P.cuando === 'dia' ? 'día' : 'noche'}` : ''}`;
  function usos(k) { const P = PLANTAS[k], l = [`Se vende a ${P.da} de rocío${x.S.alb[k].o ? `, dorada a ${P.da * NUM_H.vale}` : ''}.`]; for (const q of Object.values(POCIONES)) if (q.r.some(r => r[k] || r.hongo && HONGOS.includes(k))) l.push(q.n + '.'); if (P.luz) l.push('Alumbra de noche.'); if (P.tinte != null) l.push('Da 1 tinte para telas.'); if (GRACIA[k]) l.push(GRACIA[k]); return l.join(' '); }
  function ficha(k) {
    const S = x.S, P = PLANTAS[k], A = S.alb[k], d = el('div', 'pag de'), C = CRUCES[k]; if (!A) { d.append(maceta(k, 3, false, 5), el('h2', '', 'Sin descubrir')); d.append(el('p', 'nota_', C ? S.cru[k] ? 'Ya tienes su semilla: siémbrala y coséchala.' : 'No se vende. Sale al cruzar dos plantas: mira la última hoja del álbum.' : Aldea.semAbierta(k) ? 'Compra su semilla en la caja de envíos y coséchala.' : `Su semilla se vende desde el nivel ${SEM_NIVEL[k]}.`)); return d; }
    const t = el('div', 'etapas'); for (const e of [0, 1, 2]) t.append(maceta(k, e, true, 2)); d.append(maceta(k, 3, true, 5), el('h2', '', P.n)); if (A.o) { d.querySelector('.maceta').classList.add('oro'); d.append(el('p', 'sello v2', 'Dorada')); } d.append(t, el('p', 'fecha', `Crece en ${cuando(P)}. Cosechadas: ${A.n}`), el('p', 'nota_', usos(k))); return d;
  }
  function renglonX(k) { const S = x.S, [a, b] = CRUCES[k], si = !!S.cru[k] || !!S.alb[k], d = el('div', 'cruce' + (si ? ' ya' : '')), P = (q, v) => { const f = el('span', 'cq'); f.append(maceta(q, 3, v, 2), el('small', '', v ? PLANTAS[q].n : '?')); return f; }; d.append(P(a, !!S.alb[a] || si), el('i', '', '+'), P(b, !!S.alb[b] || si), el('i', '', '='), P(k, si)); return d; }
  function pintaLibro(va = '') {
    const S = x.S, b = el('div', 'libro plantas ' + va), m = el('div', 'marcas'), iz = el('div', 'pag iz'); m.setAttribute('role', 'tablist');
    for (const q of HO) { const r = el('button', 'marca'); r.append(dib(MARCA[q], 2)); r.setAttribute('role', 'tab'); r.setAttribute('aria-label', q === 'x' ? 'Cruces' : G_PLANTAS[q]); r.setAttribute('aria-pressed', q === hoja); if (q !== 'x' && !S.albP[q] && Aldea.lleva(+q) === Aldea.delGrupo(+q).length) r.append(el('i', 'punto')); r.onclick = () => ir(q); m.append(r); } b.append(m);
    if (hoja === 'x') { b.classList.add('con-cruces'); const l = Object.keys(CRUCES), de = el('div', 'pag de'); iz.classList.add('cruces'); de.classList.add('cruces'); iz.append(el('h2', '', 'Cruces')); l.slice(0, 5).forEach(k => iz.append(renglonX(k))); de.append(el('p', 'nota_', 'Siembra juntas dos plantas que se entiendan. Cuando pase polen entre ellas, cosecha.')); l.slice(5).forEach(k => de.append(renglonX(k))); b.append(iz, de); }
    else {
      const g = +hoja, l = Aldea.delGrupo(g), n = Aldea.lleva(g); if (!sel[g]) sel[g] = (l.find(P => S.alb[P.k]) || l[0]).k; iz.append(el('h2', '', G_PLANTAS[g])); const r = el('div', 'ocho'); for (const P of l) { const A = S.alb[P.k], q = el('button', 'cromo'); q.append(maceta(P.k, 3, !!A, 3)); if (A && A.o) q.classList.add('oro'); q.append(el('small', '', A ? P.n.replace('Flor de tinte ', 'Tinte ') : '?')); q.setAttribute('aria-label', A ? P.n : 'Sin descubrir'); q.setAttribute('aria-pressed', P.k === sel[g]); q.onclick = () => { sel[g] = P.k; suena('carta-tomar', .5); pintaLibro(); }; r.append(q); } iz.append(r);
      if (n === l.length && !S.albP[g]) { const q = boton(`Cobrar ${NUM_H.premio[g]} de rocío`, () => { const v = Aldea.premia(g); if (!v) return; suena('logro'); x.marca(); di(`+${v} de rocío por completar la hoja`); avisa(); pintaLibro(); }, 'principal'); q.id = 'b-premio'; iz.append(q); } else { const a = el('div', 'avance-p'), u = el('i'); u.style.width = n / l.length * 100 + '%'; a.append(u, el('span', '', S.albP[g] ? 'Hoja completa' : `${n} de ${l.length}. Premio: ${NUM_H.premio[g]} de rocío`)); iz.append(a); } b.append(iz, ficha(sel[g]));
    }
    const i = HO.indexOf(hoja); for (const [s, t, q] of [[-1, '‹', 'Hoja anterior'], [1, '›', 'Hoja siguiente']]) { const r = el('button', 'pasa', t); r.setAttribute('aria-label', q); r.disabled = !HO[i + s]; r.onclick = () => ir(HO[i + s]); b.append(r); } const e = boton('×', cierraAlbum, 'equis'); e.setAttribute('aria-label', 'Cerrar el álbum'); L.replaceChildren(b, e);
  }
  const ir = q => { if (!q || q === hoja) return; const d = HO.indexOf(q) > HO.indexOf(hoja) ? 'va' : 'vuelve'; hoja = q; suena('pagina'); pintaLibro(d); };
  function album(q) { if (q) hoja = q; antes = document.activeElement; x.teclas.clear(); suena('pagina'); pintaLibro(); L.hidden = false; L.querySelector('.equis').focus({ preventScroll: true }); }
  function cierraAlbum() { L.hidden = true; suena('boton', .6); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); } L.onclick = e => { if (e.target === L) cierraAlbum(); };
  const tecla = k => { if (L.hidden) return false; const i = HO.indexOf(hoja); if (k === 'escape' || k === 'l') cierraAlbum(); else if (k === 'arrowright') ir(HO[i + 1]); else if (k === 'arrowleft') ir(HO[i - 1]); else return k.length === 1 && k !== ' '; return true; };
  return { caldero, frascos, bebe, album, pestas, avisa, pasa, sirve, tecla };
}
