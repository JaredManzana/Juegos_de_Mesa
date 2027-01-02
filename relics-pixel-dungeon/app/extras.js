/* Lo que Jared da o quita desde el taller (datos/supabase-taller.sql): adornos, títulos y logros, y cosas del refugio. También los regalos con premio y los códigos.
   de('borde:goo'): 1 dado, -1 quitado, 0 como siempre. Las «órdenes» cambian lo guardado del refugio, con el refugio cerrado y una sola vez.
   Si la base todavía no tiene esas funciones, o no hay internet, todo sigue como siempre. */
const Extras = (() => {
  const L = localStorage, CL = 'relics.extras', HECHAS = 'relics.ordenes', REF = 'relics.refugio', lee = k => { try { return JSON.parse(L.getItem(k)); } catch { return null; } };
  const yo = () => (EN_WEB && typeof Acceso !== 'undefined' && Acceso.usuario() || {}).id || 'local', rpc = (f, d) => window.RELICS_RPC ? window.RELICS_RPC(f, d || {}) : Acceso.rpc(f, d || {}, true);
  let C = null, falta = false, castigo = '', va = null;
  function copia() { const u = yo(); if (!C || C.u !== u) { const g = lee(CL), l = x => new Set(Array.isArray(x) ? x : []); C = g && g.u === u ? { u, da: l(g.da), quita: l(g.quita) } : { u, da: l(), quita: l() }; } return C; }
  const de = k => { const c = copia(); return c.quita.has(k) ? -1 : c.da.has(k) ? 1 : 0; }, con = que => { const c = copia(), q = x => [...x].filter(k => k.startsWith(que + ':')).map(k => k.slice(que.length + 1)); return { da: q(c.da), quita: q(c.quita) }; };

  /* ----- refugio ----- */
  const PILA = { mat: 'mat', sem: 'sem', bolsa: 'bolsa', poc: 'poc' };
  function aplica(s, { c, n }) {   // devuelve false si todavía no se puede (el refugio nuevo no se ha abierto nunca)
    const [que, k, v] = c.split(':'), A = s.aldea;
    if (PILA[que]) { if (!A) return false; const B = A[PILA[que]] = A[PILA[que]] || {}; B[k] = Math.max(0, Math.floor(+B[k] || 0) + n); if (!B[k] && que !== 'mat') delete B[k]; return true; }
    if (que === 'huevo') { if (n > 0) s.huevos = (+s.huevos || 0) + n; else for (let i = -n; i > 0; i--) if (s.huevos > 0) s.huevos--; else if (A && Array.isArray(A.hue)) A.hue.pop(); return true; }
    if (que === 'bicho') { if (!Object.hasOwn(MASCOTAS, k)) return true; const cl = k + ':' + v, t = Date.now(); if (n < 0) { for (let i = -n; i > 0; i--) { const b = s.bichos.filter(b => b && b.id === k && (b.v | 0) === +v).pop(); if (b) suelta(s, b.u); } return true; }
      for (let i = 0; i < Math.min(n, 20); i++) { s.n = Math.max(s.n || 1, ...s.bichos.map(b => (b && b.u || 0) + 1)); const b = { u: s.n++, id: k, v: +v, n: MASCOTAS[k].n.slice(0, 16), lazo: 0, comio: t, animo: 60, ta: t, susto: 0, regalo: '' }; s.bichos.push(b); s.album = s.album || {}; s.album[cl] = s.album[cl] || t; s.inicio = s.inicio || []; if (s.inicio.length < 3) s.inicio.push(b.u); } return true; }
    if (que === 'suelta') suelta(s, +k); return true;
  }
  function suelta(s, u) { s.bichos = s.bichos.filter(b => b && b.u !== u); s.inicio = (s.inicio || []).filter(x => x !== u); s.reliquias = (s.reliquias || []).map(x => x === u ? null : x); const A = s.aldea; if (A) { if (Array.isArray(A.fuera)) A.fuera = A.fuera.filter(x => x !== u); if (A.sigue === u) A.sigue = 0; } }
  async function ordenes(l) {
    if (!l.length || typeof ElRefugio === 'undefined' || ElRefugio.abierto) return; const s = lee(REF); if (!s || s.v !== 1 || !Array.isArray(s.bichos)) return;
    const u = yo(), g = lee(HECHAS), ya = new Set(g && g.u === u && Array.isArray(g.l) ? g.l : []), listas = []; let cambio = false;   // ya: aplicadas aquí aunque se cortara internet antes de avisar
    for (const o of l) { if (ya.has(o.id)) { listas.push(o.id); continue; } if (aplica(s, { c: String(o.c), n: o.n | 0 })) { listas.push(o.id); ya.add(o.id); cambio = true; } }
    if (cambio) { s.ts = Date.now(); if (s.aldea) s.aldea.ts = s.ts; L.setItem(REF, JSON.stringify(s)); L.setItem(HECHAS, JSON.stringify({ u, l: [...ya].slice(-400) })); ElRefugio.pinta(); if (EN_WEB) Acceso.sincroniza(); }
    if (listas.length) await rpc('relics_ordenes_hechas', { p_ids: listas });
  }

  /* ----- traer lo mío ----- */
  const hay = () => !!(window.RELICS_RPC || EN_WEB && Acceso.usuario());
  function carga() { return va = va || trae().catch(e => { if (e && e.estado === 404) falta = true; }).finally(() => va = null); }
  async function trae() {
    if (falta || !hay()) return; const u = yo(), d = await rpc('relics_mis_extras'); if (!d || u !== yo()) return; const antes = copia(), l = x => (Array.isArray(x) ? x : []).filter(k => typeof k === 'string'), nuevo = l(d.da).some(k => !antes.da.has(k) && !k.startsWith('logro:'));
    L.setItem(CL, JSON.stringify({ u, da: l(d.da), quita: l(d.quita) })); C = null; Logros.extras(); if (nuevo) Premios.hayNuevo(); else Estilo.punto();
    const s = d.sancion, clave = s ? String(s.hasta || 'siempre') : ''; if (s && castigo !== clave && document.body.classList.contains('en-menu')) { castigo = clave; avisa(s); }
    await ordenes(Array.isArray(d.ordenes) ? d.ordenes : []);
  }
  function avisa(s) { const q = document.createElement('i'); q.textContent = String(s.motivo || ''); Pregunta.abre({ titulo: 'Tu cuenta está castigada', texto: (s.hasta ? 'Hasta el ' + new Date(s.hasta).toLocaleString('es', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : 'Para siempre') + ': puedes jugar, pero no se guarda nada en tu cuenta.' + (s.motivo ? '<br>Motivo: ' + q.innerHTML : ''), si: 'Entendido', no: 'Cerrar' }); }

  /* ----- premios: cómo se dicen y cómo se reciben ----- */
  const ADORNO = { titulo: 'título', borde: 'marco de cartas', dorso: 'dorso', victoria: 'victoria', sticker: 'emote', marco: 'marco de retrato', tablero: 'tablero', logro: 'logro' }, SOBRE = { goo: 'de Goo', criatura: 'de criaturas', arrojadizo: 'de arrojadizos', consumible: 'de consumibles', edificio: 'de edificios', trampa: 'de trampas' }, COSA = { 'mat:madera': 'de madera', 'mat:piedra': 'de piedra', 'mat:cristal': 'de cristal', 'mat:tierra': 'de tierra', 'bolsa:0_0': 'bayas' };
  // nombre(k): cómo se llama un adorno, una carta o algo del refugio; el taller pasa el suyo
  function nombre(k) { const [q, j] = k.split(/:(.*)/); return COSA[k] || (q === 'titulo' ? Premios.TITULOS[j] : q === 'borde' ? Premios.BORDES[j] : q === 'dorso' ? Premios.DORSOS[j] : q === 'sticker' ? (Stickers.L[j] || [])[8] : q === 'marco' ? (Comunidad.MARCOS[j] || [])[0] : q === 'bicho' ? (MASCOTAS[j.split(':')[0]] || {}).n : q === 'carta' ? (POR[j] || {}).nombre : '') || ''; }
  function lista(p, nom = nombre) {
    p = p || {}; const r = [], n = x => Math.max(0, Math.floor(+x || 0)), o = x => Object.entries(x && typeof x === 'object' ? x : {}); if (n(p.rocio)) r.push(`${n(p.rocio)} de rocío`); if (n(p.pase)) r.push(`${n(p.pase)} puntos del Pase`);
    for (const [k, v] of o(p.sobres)) if (n(v)) r.push(`${n(v)} ${n(v) === 1 ? 'sobre' : 'sobres'} ${SOBRE[k] || ''}`.trim()); for (const [k, v] of o(p.vales)) if (n(v)) r.push(`${n(v)} ${n(v) === 1 ? 'carta' : 'cartas'} ${k === 'oro' ? 'dorada' : 'brillante'}${n(v) === 1 ? '' : 's'} a elegir`);
    for (const [k, v] of o(p.brillos)) r.push(`${nom('carta:' + k) || 'Carta'} ${v === 2 ? 'dorada' : 'brillante'}`); for (const k of Array.isArray(p.extras) ? p.extras : []) r.push(`${ADORNO[String(k).split(':')[0]] || 'adorno'} «${nom(String(k)) || 'nuevo'}»`);
    for (const [k, v] of o(p.refugio)) if (n(v)) { const q = k.split(':')[0]; r.push(k === 'huevo' ? `${n(v)} ${n(v) === 1 ? 'huevo' : 'huevos'}` : q === 'bicho' ? `mascota ${nom(k)}` : q === 'sem' ? `${n(v)} semillas${nom(k) ? ' de ' + nom(k) : ''}` : q === 'poc' ? `${n(v)} pociones` : `${n(v)} ${nom(k) || 'para el refugio'}`); } return r;
  }
  const texto = (p, nom) => { const l = lista(p, nom); return l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l.at(-1) : l[0] || ''; };
  async function recibido(r) { if (!r) return; Comunidad.sumaRocio(r.rocio); const p = r.premio || {}; if (p.extras || p.refugio) await carga(); if (p.sobres || p.vales || p.brillos || p.pase) await Pase.fresco(true); }
  async function reclama(id) { const r = await rpc('relics_reclama', { p_id: id }); await recibido(r); return r; }
  // devuelve { ok, texto }
  async function canjea(codigo) {
    let r; try { r = await rpc('relics_canjea', { p_codigo: codigo }); } catch (e) { return { ok: false, texto: e && e.estado === 404 ? 'Los códigos todavía no están disponibles.' : 'No se pudo conectar. Prueba dentro de un rato.' }; }
    if (!r || r.porque) return { ok: false, texto: { ya: 'Ya usaste ese código.', fin: 'Ese código ya venció o se acabó.', muchos: 'Demasiados intentos por hoy. Prueba mañana.' }[r && r.porque] || 'Ese código no existe.' }; await recibido(r); return { ok: true, texto: `¡Recibiste ${texto(r.premio) || 'tu regalo'}!`, r };
  }
  /* El premio a lo grande, como al vencer a Goo. l: lo que devolvió la base por cada regalo o código ({ rocio, premio }). Devuelve false si no había nada que dibujar */
  const canvas = (id, v) => { const c = document.createElement('canvas'); Carta3D.plana(POR[id], 4, { v }).then(o => { c.width = o.width; c.height = Math.round(o.width * 5 / 3); c.getContext('2d').drawImage(o, 0, 0); }).catch(() => {}); return c; };
  const img = (s, c) => { const i = new Image(); i.src = s; i.alt = ''; if (c) i.className = c; return i; }, i_ = c => { const e = document.createElement('i'); e.className = c; return e; };
  function fichas({ rocio, premio }) {
    const p = { ...(premio || {}) }, l = [], ya = 'Ya es tuyo.', gotas = Math.max(0, Math.floor(+rocio || +p.rocio || 0)); delete p.rocio;
    if (gotas) l.push({ tipo: 'Rocío', nombre: `${gotas} de rocío`, como: 'Ya está en tu refugio.', dib: i_('rocio-e'), chico: i_('rocio-b') });
    for (const [k, v] of Object.entries(p.sobres || {})) if (v > 0) l.push({ tipo: 'Sobre', nombre: lista({ sobres: { [k]: v } })[0], como: 'Te espera en tu Inventario.', dib: img(`assets/pase/sobre-${k}.png`, 'sobre-b'), chico: img(`assets/pase/sobre-${k}.png`, 'sobre-b') });
    for (const [k, v] of Object.entries(p.brillos || {})) if (POR[k]) l.push({ tipo: v === 2 ? 'Carta dorada' : 'Carta brillante', corto: v === 2 ? 'Dorada' : 'Brillante', nombre: POR[k].nombre, como: ya, dib: canvas(k, v), chico: canvas(k, v) });
    for (const t of lista({ ...p, sobres: 0, brillos: 0 })) l.push({ tipo: 'Regalo', nombre: t[0].toUpperCase() + t.slice(1), como: ya, item: 36 });
    return l;
  }
  function celebra(l, titulo = '¡Premio!', sub = '') { const premios = l.filter(Boolean).flatMap(fichas).slice(0, 8); return premios.length ? Entrega.abre({ titulo, sub, sala: 'sewers', premios }) : false; }
  function iniciar() { setTimeout(carga, 2500); setInterval(() => !document.hidden && document.body.classList.contains('en-menu') && carga(), 60000); }
  return { de, con, carga, lista, texto, reclama, canjea, celebra, iniciar, aplica, hay };
})();
