/* Refugio nuevo, el día a día: tablón de tareas, sucesos (lluvia, cofre enterrado, hongos), ruinas enterradas, cámara de fotos y botón del chat.
   Los números y lo que da cada cosa están en aldea-datos.js; aquí, cuándo pasan, dónde salen y sus ventanas. x: lo que presta aldea.js */
function creaDias(x) {
  const { $, el, h, boton, di, suena } = x, { W, H, CIELO, id, xy } = Aldea, dib = (n, z = 3) => Pinta.icono(n, z * Math.max(AL[n][2], AL[n][3])), azar = (a, b) => a + Math.random() * (b - a), uno = l => l[Math.random() * l.length | 0], mmss = ms => { const m = Math.max(1, Math.ceil(ms / 6e4)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ` ${m % 60} min` : ''); };
  const cola = []; let tCola = 0; const luego = (t, ms = 3600) => { cola.push([t, ms]); if (tCola <= 0) tCola = 1.5; };   // avisos que esperan su turno para no pisar al que se está leyendo

  /* ================= sitio en el terreno ================= */
  // casillas a las que el héroe puede llegar andando y donde cabe algo, con su distancia
  function alcance() {
    const S = x.S, l = []; let [a, b] = x.casilla(); if (b >= GRUTA.y - 2) [a, b] = [S.cueva, CIELO + 2]; const v = new Set([id(a, b)]), q = [[a, b]]; for (let k = 0; k < q.length; k++) { const [c, d] = q[k]; for (const [m, n] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = c + m, Y = d + n, i = id(X, Y); if (v.has(i) || !x.pisa(X, Y)) continue; v.add(i); q.push([X, Y]); if (x.vacia(i) && Y > CIELO + 2 && Y < H - 3 && X > 2 && X < W - 3) l.push({ i, x: X, y: Y, d: Math.hypot(X - a, Y - b) }); } } return l;
  }
  const elige = (l, a, b) => { const c = l.filter(q => q.d >= a && q.d <= b), m = c.length ? c : l.filter(q => q.d >= 3); return m.length ? uno(m) : null; }, pone = (q, k, v, mas) => { Aldea.pone(q.i, k, v, mas); x.rehornea(q.i); };
  // el tablón se pone solo la primera vez, junto al campamento; después se mueve desde Huerto
  function ponTablon() {
    const S = x.S; if (S.tab != null) return; const l = []; for (let a = -7; a <= 7; a++) for (let b = -5; b <= 5; b++) { const X = S.x0 + a, Y = S.y0 + b, i = id(X, Y), o = S.obj[i]; if (!Aldea.dentro(X, Y) || Aldea.esFijo(i) || S.muro[i] || S.agua[i] || S.huerto[i] || S.suelo[i] != null || S.camino[i] || x.ocupado(i) || o && !['mata', 'tela', 'arbusto'].includes(o.k) || !a && b >= 0 || Math.hypot(a, b) < 2 || [1, -1, W, -W, 2 * W].some(d => Aldea.esFijo(i + d))) continue; l.push([i, Math.hypot(a - 2, (b + 2) * 1.2) + (o ? .4 : 0)]); }
    if (!l.length) return; S.tab = l.sort((p, q) => p[1] - q[1])[0][0]; if (S.obj[S.tab]) { S.total = Math.max(1, S.total - 1); delete S.obj[S.tab]; } x.ocupa(); x.rehornea(S.tab); Aldea.luego();
  }

  /* ================= sucesos ================= */
  let tLluvia = 0, tRiego = 0, tSon = 0, tMira = 0;
  function empiezaLluvia() { tLluvia = NUM_D.lluvia; tRiego = 3; tSon = 0; Pinta.llueve(NUM_D.lluvia); suena('trueno', .7); luego('Empezó a llover: tu huerto se riega solo'); }
  function cofre() { const q = elige(alcance(), 6, 15); if (!q) return false; pone(q, 'cofre', 0); x.S.suc.c = (x.S.suc.c || 0) + 1; luego('Algo brilla en la tierra. Búscalo con el tablón'); return true; }
  function hongos(tras) {
    const S = x.S, l = alcance(), cabe = NUM_D.maxHongos - Aldea.hayDe('hongo').length; if (cabe < 2) return false; const umbria = l.filter(q => [1, -1, W, -W].some(d => ['seco', 'arbol', 'piedra', 'tocon'].includes((S.obj[q.i + d] || {}).k))), c = elige(umbria.length ? umbria : l, 4, 14); if (!c) return false;
    const n = Math.min(cabe, 3 + (Math.random() * 3 | 0)), fin = Aldea.ahora() + NUM_D.hongoH * 36e5, v = Math.random() * 2 | 0, j = l.map(q => [q, Math.hypot(q.x - c.x, q.y - c.y) + Math.random() * 1.8 + ([1, -1, W, -W].some(d => S.obj[q.i + d]) ? 0 : .8)]).sort((a, b) => a[1] - b[1]).slice(0, n); for (const [q] of j) pone(q, 'hongo', Math.random() < .8 ? v : 1 - v, { fin }); luego(tras ? 'Con la lluvia brotaron hongos' : 'Brotaron hongos en lo oscuro'); return true;
  }
  const PUEDE = { lluvia: () => Object.values(x.S.huerto).some(q => q.p && Aldea.sed(q.p)) ? 3 : 1, cofre: () => Aldea.hayDe('cofre').length || (x.S.suc.c || 0) >= NUM_D.maxCofres ? 0 : 2, hongos: () => Pinta.noche() > .5 && Aldea.hayDe('hongo').length < 3 ? 3 : 0 }, HACE = { lluvia: empiezaLluvia, cofre, hongos };
  function suceso(k) { const S = x.S; if (!k) { const l = Object.keys(PUEDE).flatMap(q => q === S.suc.u ? [] : Array(PUEDE[q]()).fill(q)); k = l.length ? uno(l) : 'lluvia'; } S.suc.u = k; HACE[k](); Aldea.luego(); }
  function ruina() { const S = x.S, k = Aldea.ruinaToca(); if (!k) return false; const q = elige(alcance(), 8, 22); if (!q) return false; pone(q, 'ruina', k); S.rui.n = (S.rui.n || 0) + 1; Motor.sacudir(.5); suena('ruina', .5); luego('La tierra tembló: asomó una ruina. Mírala en el tablón', 4600); return true; }
  function pasa(dt) {
    const S = x.S, fuera = !x.enGr(); if (fuera && (tCola > 0 || cola.length)) { tCola -= dt; if (tCola <= 0 && cola.length) { const [t, ms] = cola.shift(); di(t, ms); tCola = ms / 1000 + .3; } }
    if (tLluvia > 0) { tLluvia -= dt; if (fuera && (tSon -= dt) <= 0) { tSon = 1.5; suena('llueve', .5); } if ((tRiego -= dt) <= 0) { tRiego = 4; let n = 0; for (const k in S.huerto) { const p = S.huerto[k].p; if (p && Aldea.sed(p)) { Aldea.riega(p); n++; } } if (n) Pinta.rehaz(); } if (tLluvia <= 0 && Math.random() < .7) hongos(true); }
    if ((tMira -= dt) <= 0) { const t = .5 - tMira; tMira = .5; chatMira(); if (Aldea.tareasDeHoy()) { S.suc = {}; luego('Hay tareas nuevas en el tablón'); } Aldea.miraPartidas(); aviso(); if (S.suc.d !== Aldea.hoy()) S.suc = { d: Aldea.hoy(), t: NUM_D.primero }; if (fuera && !x.obra && $('#panel').hidden && !foto && tLluvia <= 0) { S.suc.t -= t; if (S.suc.t <= 0) { S.suc.t = azar(...NUM_D.cada) * 60; suceso(); } else if (S.suc.t > 8 && !cola.length && Aldea.ruinaToca()) ruina(); } }
  }

  /* ================= botones del lado ================= */
  const L = $('#lado'); function pintaLado() { if (L.children.length) return; for (const [k, n, i, f] of [['tareas', 'Tareas', 'tablon3', () => { suena('boton'); tablon(); }], ['foto', 'Foto', 'f5_20', () => camara()], ['chat', 'Chat', '', chat], ...(GE() ? [['gente', 'Conectados', '', () => { suena('boton'); GE().alterna(); chatMira(); }]] : []), ...(parent !== window && parent.ajustesRefugio ? [['ajustes', 'Ajustes', '', () => { suena('boton'); parent.ajustesRefugio(); }]] : [])]) { const b = el('button'), q = el('i'); if (i) q.append(dib(i, 2)); else q.className = k === 'ajustes' ? 'ico-aj' : k === 'gente' ? 'ico-gente' : 'ic-chat'; b.append(q, el('span', '', n)); b.id = 'b-' + k; if (k !== 'ajustes' && k !== 'gente') b.append(el('kbd', '', { tareas: 'T', foto: 'F', chat: 'Q' }[k])); b.onclick = f; if (k === 'chat') b.append(Object.assign(el('b', 'sin-l'), { hidden: true })); if (k === 'gente') b.append(el('b', 'sin-l nro-g', String(GE().n))); L.append(b); } aviso(); }
  const aviso = () => { const b = $('#b-tareas'); if (b) b.classList.toggle('aviso', Aldea.porCobrar() > 0); };
  Aldea.avisaTarea = q => { aviso(); suena('logro', .6); luego('¡Tarea hecha! Cobra en el tablón'); };

  /* ================= chat: es el mismo del menú, que vive en la página de fuera ================= */
  const CH = () => { try { return parent !== window && parent.elChat ? parent.elChat : null; } catch { return null; } };
  function chat() { const c = CH(); if (!c) { suena('error'); return di('Entra al refugio desde el inicio del juego para chatear', 3600); } x.teclas.clear(); suena('boton'); c.alterna(); chatMira(); }
  const GE = () => { try { return parent !== window && parent.elGente ? parent.elGente : null; } catch { return null; } };
  addEventListener('pointerdown', e => { const g = GE(); if (g && !(e.target.closest && e.target.closest('#b-gente'))) g.cierra(); }, true);
  function chatMira() { const G = GE(), q = $('#b-gente'); if (G && q) { const n = String(G.n); if (q.lastChild.textContent !== n) q.lastChild.textContent = n; q.setAttribute('aria-pressed', G.abierto); } const c = CH(), b = $('#b-chat'); if (!b) return; const n = c ? c.nuevos : 0, m = b.lastChild, t = n > 9 ? '9+' : String(n); if (m.hidden !== !n) m.hidden = !n; if (m.textContent !== t) m.textContent = t; b.setAttribute('aria-pressed', !!(c && c.abierto)); }

  /* ================= tablón ================= */
  function ver(i) { x.cierra(); x.mira(...xy(i)); }
  function tablon(t = 'tareas') {
    const S = x.S; Aldea.tareasDeHoy(); Aldea.miraPartidas(); x.panel('Tablón', c => {
      c.classList.add('tablon'); const d = el('div', 'bots'); d.style.marginTop = 0; const bz = () => { try { return parent !== window && parent.elBuzon; } catch { return null; } }; if (bz()) { const b = boton(bz().pendientes() ? `Buzón (${bz().pendientes()})` : 'Buzón', () => { suena('boton'); bz().abre(); }); d.append(b); } for (const [k, n] of [['tareas', 'Tareas de hoy'], ['ruinas', 'Ruinas']]) { const b = boton(n, () => { suena('boton', .6); tablon(k); }); b.setAttribute('aria-pressed', k === t); b.dataset.t = k; d.append(b); } c.append(d); if (t === 'ruinas') return ruinas(c);
      const g = el('div', 'papeles'); S.tar.l.forEach((q, i) => { const T = TAREAS[q.k], ya = Aldea.tareaLista(q), p = el('div', 'encargo' + (q.c ? ' cobrada' : ya ? ' lista' : '')), v = el('span', 'dib-p'); v.append(dib(T.i, 3)); const a = el('div', 'avance-p'), u = el('i'); u.style.width = q.v / q.n * 100 + '%'; a.append(u, el('span', '', `${q.v} de ${q.n}`)); const pr = el('div', 'premio-p'); pr.append(dib('rocio', 2), el('b', '', '+' + NUM_D.premio[q.nv])); p.append(v, el('p', '', T.t(q.n)), a); if (q.c) p.append(el('em', 'sello-p', 'Cobrada')); else if (ya) { const b = boton(`Cobrar ${NUM_D.premio[q.nv]}`, () => { const n = Aldea.cobra(i); if (!n) return; suena('oro'); x.marca(); di(`+${n} de rocío`); aviso(); tablon(); }, 'principal'); b.prepend(dib('rocio', 2)); b.dataset.cobra = i; p.append(b); } else p.append(pr); g.append(p); }); c.append(g);
      const n = S.tar.l.filter(q => q.c).length, r = x.fila('p_cofre', S.tar.todo ? 'Premio del día cobrado' : 'Premio por hacer las tres', S.tar.todo ? `Mañana hay más. Cambian en ${mmss(hastaMañana())}` : `${NUM_D.cofreDia} de rocío, 1 de cristal y una semilla. Cambian en ${mmss(hastaMañana())}`); r.classList.add('cofre-d'); if (!S.tar.todo) { const b = boton(n === 3 ? 'Abrir' : `${n} de 3`, () => { const q = Aldea.cobraTodo(); if (!q) { suena('error'); return di('Cobra antes las tres tareas'); } suena('logro'); x.marca(); di(`+${q.rocio} de rocío, 1 de cristal y semilla de ${PLANTAS[q.semilla].n}`, 4200); aviso(); tablon(); }, n === 3 ? 'principal' : ''); b.id = 'b-dia'; r.append(b); } c.append(r);
      const ahi = [['cofre', 'p_cofre', () => 'Algo enterrado que brilla', 'Ve con el pico y desentiérralo'], ['hongo', 'q2_1_3', n => n > 1 ? `${n} hongos silvestres` : '1 hongo silvestre', 'Se recogen tocándolos. Sirven para pociones'], ['ruina', 'escom1', () => 'Una ruina enterrada', 'Hay que picar bastante. Guarda una pieza única']].map(([k, ...q]) => [Aldea.hayDe(k), ...q]).filter(q => q[0].length); const sal = x.cria().sal || !!(S.sal.k && S.sal.p); if (ahi.length || tLluvia > 0 || sal) c.append(el('h3', '', 'En tu terreno')); if (S.sal.k && S.sal.p) c.append(x.fila('mr2_2', 'Un animal salvaje en la mina', `Se esconde en el piso ${S.sal.p}. Lleva bayas`)); else if (sal) { const b = boton('Ver', () => { if (x.enGr()) return di('Está fuera, en tu terreno'); ver(S.sal.i); }); b.dataset.ver = 'salvaje'; c.append(x.fila('arbusto', 'Un animal salvaje', 'Lleva bayas y tócalo para domesticarlo', b)); } if (tLluvia > 0) c.append(x.fila('po_lluvia', 'Está lloviendo', 'Tus plantas se riegan solas')); for (const [l, i, n, t] of ahi) { const b = boton('Ver', () => { if (x.enGr()) return di('Está fuera, en tu terreno'); ver(l[0]); }); b.dataset.ver = (S.obj[l[0]] || {}).k; c.append(x.fila(i, n(l.length), t, b)); }
    });
  }
  const hastaMañana = () => { const a = new Date(Aldea.ahora()), b = new Date(a); b.setHours(24, 0, 0, 0); return b - a; };
  function ruinas(c) {
    const S = x.S, n = S.rui.n || 0, en = Aldea.hayDe('ruina'), g = el('div', 'huecos ruinas-p'); c.append(el('p', '', `Bajo tu terreno hay ${NUM_D.ruinas.length} piezas únicas. Asoman de una en una al subir de nivel.`));
    Object.keys(TESOROS).forEach((k, i) => { const ya = !!S.tes[k], aqui = !ya && en.some(q => S.obj[q].v === k), b = el('div', 'hueco2' + (ya ? ' ya' : aqui ? ' aqui' : '')); b.append(dib('f' + k, 3), el('small', '', ya ? TESOROS[k].n : aqui ? 'Asomó' : 'Nivel ' + NUM_D.ruinas[i])); g.append(b); }); c.append(g);
    const d = el('div', 'bots'); if (en.length) d.append(boton('Ver dónde está', () => { if (x.enGr()) return di('Está fuera, en tu terreno'); ver(en[0]); }, 'principal')); if (Object.keys(S.tes).some(k => S.mat[k] > 0)) d.append(boton('Colocar mis piezas', () => { x.cierra(); x.abreObra('tesoros'); })); if (d.children.length) c.append(d); else if (n < NUM_D.ruinas.length) c.append(el('p', 'nota', `La siguiente asoma en el nivel ${NUM_D.ruinas[n]}.`));
  }

  /* ================= cámara de fotos: guarda tres en este aparato ================= */
  const CL = Aldea.deLado ? 'relics.fotos.prueba' : 'relics.fotos', TOPE = 3, C = $('#camara'), lee = () => { try { const l = JSON.parse(localStorage.getItem(CL)); return Array.isArray(l) ? l.filter(q => q && /^data:image\//.test(q.i)).slice(0, TOPE) : []; } catch { return []; } }, escribe = l => { try { localStorage.setItem(CL, JSON.stringify(l)); return true; } catch { return false; } };
  let foto = false, tira = false; const cuenta = () => { $('#f-fotos').textContent = `Fotos ${lee().length} de ${TOPE}`; };
  function camara() { if (x.obra || foto) return; foto = true; document.body.classList.add('con-foto'); C.hidden = false; cuenta(); x.teclas.clear(); suena('carta-tomar'); $('#f-tira').focus({ preventScroll: true }); }
  function salFoto() { if (!foto) return; foto = false; document.body.classList.remove('con-foto'); C.hidden = true; suena('boton', .6); const b = $('#b-foto'); if (b) b.focus({ preventScroll: true }); }
  // recorta lo que se ve dentro del marco y lo achica a 960 de lado como mucho
  function dispara() {
    if (tira) return; tira = true; const m = $('#camara .marco-f').getBoundingClientRect(); Pinta.retrata(cv => {
      const r = cv.getBoundingClientRect(), k = cv.width / r.width, w = m.width * k, a = m.height * k, e = Math.min(1, 960 / Math.max(w, a)), q = document.createElement('canvas'), g = q.getContext('2d'); q.width = Math.round(w * e); q.height = Math.round(a * e); g.fillStyle = '#05080a'; g.fillRect(0, 0, q.width, q.height); g.imageSmoothingQuality = 'high'; g.drawImage(cv, (m.left - r.left) * k, (m.top - r.top) * k, w, a, 0, 0, q.width, q.height);
      let i = q.toDataURL('image/webp', .86); if (!i.startsWith('data:image/webp')) i = q.toDataURL('image/jpeg', .88); tira = false; suena('foto'); C.classList.remove('clic'); void C.offsetWidth; C.classList.add('clic'); const n = { i, t: Aldea.ahora(), w: q.width, h: q.height }, l = lee();
      if (l.length < TOPE) { l.unshift(n); if (!escribe(l)) { suena('error'); return di('No queda sitio en este aparato para la foto'); } cuenta(); setTimeout(() => { salFoto(); fotos(); }, 420); } else setTimeout(() => { salFoto(); fotos(n); }, 420);
    });
  }
  const fecha = t => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'long' }), nombreF = q => 'refugio-' + new Date(q.t).toISOString().slice(0, 10) + (q.i.includes('webp') ? '.webp' : '.jpg'), aBlob = q => { const [c, d] = q.i.split(','), b = atob(d), u = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) u[k] = b.charCodeAt(k); return new Blob([u], { type: c.slice(5, c.indexOf(';')) }); };
  const polaroid = (q, f) => { const b = el(f ? 'button' : 'div', 'polaroid'), i = el('img'); i.src = q.i; i.alt = 'Foto del refugio, ' + fecha(q.t); i.width = q.w; i.height = q.h; b.append(i, el('small', '', fecha(q.t))); if (f) b.onclick = f; return b; };
  // nueva: la recién tomada cuando ya hay tres; se elige cuál se cambia
  function fotos(nueva) {
    const l = lee(); x.panel(nueva ? 'Ya tienes 3 fotos' : 'Tus fotos', c => {
      c.classList.add('fotos'); if (nueva) { c.classList.add('cambio'); const p = polaroid(nueva); p.classList.add('grande'); c.append(p, el('p', '', 'Toca la que quieras cambiar por esta.')); }
      if (!l.length) c.append(el('p', 'nota', 'Todavía no has tomado ninguna.')); const g = el('div', 'tres-f'); l.forEach((q, i) => g.append(polaroid(q, () => { if (!nueva) { suena('carta-tomar', .7); return unaFoto(i); } const m = lee(); m[i] = nueva; if (!escribe(m)) { suena('error'); return di('No queda sitio en este aparato para la foto'); } suena('logro', .6); fotos(); }))); if (!nueva) for (let k = l.length; k < TOPE; k++) g.append(el('div', 'polaroid vacia', 'Libre')); c.append(g);
      const d = el('div', 'bots'); if (nueva) d.append(boton('No guardarla', () => { x.cierra(); })); else d.append(boton('Tomar una foto', () => { x.cierra(); camara(); }, 'principal')); c.append(d);
    });
  }
  function unaFoto(i) {
    const q = lee()[i]; if (!q) return fotos(); x.panel('Tu foto', c => {
      c.classList.add('fotos'); const p = polaroid(q), d = el('div', 'bots'); p.classList.add('grande'); c.append(p); d.append(boton('Volver', () => fotos())); let seguro = false; const b = boton('Borrar', () => { if (!seguro) { seguro = true; b.textContent = '¿Borrarla?'; b.classList.add('principal'); return setTimeout(() => { if (b.isConnected) { seguro = false; b.textContent = 'Borrar'; b.classList.remove('principal'); } }, 3500); } const l = lee(); l.splice(i, 1); escribe(l); suena('quita'); fotos(); }); b.id = 'f-borra'; d.append(b);
      d.append(boton('Descargar', () => { const u = URL.createObjectURL(aBlob(q)), a = el('a'); a.href = u; a.download = nombreF(q); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); di('Foto enviada a tus descargas'); })); let f = null; try { f = new File([aBlob(q)], nombreF(q), { type: q.i.slice(5, q.i.indexOf(';')) }); } catch { /* navegador viejo */ } if (f && navigator.canShare && navigator.canShare({ files: [f] })) d.append(boton('Compartir', () => navigator.share({ files: [f], title: 'Mi refugio' }).catch(() => {}), 'principal')); c.append(d);
    });
  }
  $('#f-tira').onclick = dispara; $('#f-sale').onclick = salFoto; $('#f-fotos').onclick = () => { salFoto(); fotos(); };
  const tecla = k => { if (foto) { if (k === 'escape' || k === 'f') salFoto(); else if (k === ' ' || k === 'enter') dispara(); else return false; return true; } if (x.obra || !$('#panel').hidden) return false; if (k === 't') tablon(); else if (k === 'f') camara(); else if (k === 'q') chat(); else return false; return true; };
  return { alcance, luego, ponTablon, pasa, pintaLado, tablon, camara, fotos, tecla, suceso, ruina, aviso, get foto() { return foto; }, get lluvia() { return tLluvia; } };
}
