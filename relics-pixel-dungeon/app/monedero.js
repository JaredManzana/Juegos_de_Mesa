/* Lo que decide el servidor para que no sirva hacer trampa (datos/supabase-antitrampas.sql): las victorias en línea y el rocío.
   Se carga en el juego y en el refugio; el refugio habla con Supabase a través de la página que lo abre (window.rpcCuenta).
   Sin cuenta (en local) o mientras la base no tenga esas funciones, todo sigue como antes. */
const Monedero = (() => {
  const L = localStorage, DUELOS = 'relics.duelos', REF = 'relics.refugio';
  if (typeof Acceso !== 'undefined' && Acceso.activo) window.rpcCuenta = (f, d) => Acceso.usuario() ? Acceso.rpc(f, d || {}, true) : Promise.reject(Object.assign(Error('sin cuenta'), { estado: 401 }));
  const arriba = () => { try { return window.parent !== window ? window.parent : null; } catch { return null; } };
  const rpc = () => window.rpcCuenta || (arriba() && arriba().rpcCuenta) || null, enWeb = /\/Juegos_de_Mesa\//.test(location.pathname);
  const lee = k => { try { return JSON.parse(L.getItem(k)); } catch { return null; } };
  let turno = Promise.resolve(); const enFila = f => turno = turno.then(f, f);   // de una en una: así no se cruzan dos cuentas

  /* ----- rocío: s es el refugio guardado. base: el saldo que confirmó el servidor; lo que pase de ahí está por subir ----- */
  function limita(s, c) {
    if (!c) return; const cuantos = {};
    for (const k in s.tengo || {}) s.tengo[k] = Math.min(s.tengo[k], c['adorno:' + k] || 0);
    s.objetos = (s.objetos || []).filter(o => (cuantos[o.k] = (cuantos[o.k] || 0) + 1) <= ((s.tengo || {})[o.k] || 0));
    for (const [lista, uno, p, libre] of [['suelos', 'suelo', 'suelo', 'tierra'], ['paredes', 'pared', 'pared', 'rota'], ['tapetes', 'tapete', 'tapete', 'nada']]) {
      if (!Array.isArray(s[lista])) continue; s[lista] = s[lista].filter(k => k === libre || c[p + ':' + k]); if (s[uno] !== libre && !s[lista].includes(s[uno])) s[uno] = libre; }
  }
  // da: () => el refugio tal como está ahora; pon: lo guarda
  const sube = (da, pon) => enFila(async () => {
    const f = rpc(); let s = da(); if (!f || !s) return false; const enviado = s.rocio, base = typeof s.base === 'number' ? s.base : enviado;
    let r; const dif = Math.floor(enviado - base);
    try {
      // los muebles del refugio de antes: la cuenta los devuelve una sola vez (datos/supabase-refugio-nuevo.sql). Hasta que esa función exista no se sube nada y el rocío se queda en el aparato
      if (s.devuelve) { const q = await f('relics_devuelve_muebles', {}); if (!q || typeof q.vuelve !== 'number') return false; s = da(); if (!s) return false; s.base = base + q.vuelve; delete s.devuelve; pon(s); return 'otra'; }
      r = dif < 0 ? await f('relics_gasta', { p_n: -dif }) : await f('relics_rocio', { p_sube: dif });
    } catch { return false; }
    // lo que pasa del tope del día no se tira: se queda en el aparato y sube otro día (tomado: lo que la base sí contó)
    const resto = dif > 0 && r && typeof r.tomado === 'number' ? Math.max(0, dif - r.tomado) : 0;
    s = da(); if (!s || !r || typeof r.saldo !== 'number') return false; s.rocio = r.saldo + (s.rocio - enviado) + resto; s.base = r.saldo; limita(s, r.comprado); pon(s); return true;
  });
  // devuelve '' si se compró; si no, por qué. paga: la compra de siempre, para cuando no hay servidor
  async function compra(cosa, s, paga) {
    const f = rpc(), local = () => paga() ? '' : 'No te alcanza el rocío.';
    if (!f) return enWeb ? 'Para comprar, abre el refugio desde el juego.' : local();
    await sube(() => s, () => {});
    return enFila(async () => {
      try {
        const r = await f('relics_compra', { p_cosa: cosa }); if (!r) return 'Entra con tu cuenta para comprar.';
        if (!r.ok) return r.porque === 'saldo' ? 'No te alcanza el rocío.' : 'Eso todavía no está a la venta.';
        s.rocio = r.saldo + (s.rocio - (typeof s.base === 'number' ? s.base : s.rocio)); s.base = r.saldo; return '';
      } catch (e) { return e.estado === 404 ? local() : 'Para comprar hace falta internet.'; }
    });
  }
  // una función de la base que mueve el rocío y devuelve { saldo } (reclamar el Pase, abrir un sobre). local: la cuenta la hace el propio juego
  async function paga(f, local) {
    const pone = s => { s.ts = Date.now(); if (s.aldea) s.aldea.rocio = s.rocio; L.setItem(REF, JSON.stringify(s)); }; if (!local && await sube(guardado, pone) === 'otra') await sube(guardado, pone);
    return enFila(async () => { const r = await f(), s = guardado(); if (r && typeof r.saldo === 'number' && s) { s.rocio = local ? r.saldo : r.saldo + (s.rocio - (typeof s.base === 'number' ? s.base : s.rocio)); if (!local) s.base = r.saldo; pone(s); if (typeof ElRefugio !== 'undefined') ElRefugio.pinta(); } return r; });
  }
  // si el dueño cambia precios en el juego, se suben solos con su cuenta; a los demás la base les dice que no
  async function precios(p) { const f = rpc(), h = JSON.stringify(p); if (!f || !enWeb || L.getItem('relics.precios') === h) return; try { await f('relics_pon_ajuste', { p_clave: 'precios', p_valor: p }); L.setItem('relics.precios', h); } catch { /* otra vez será */ } }

  /* ----- victorias en línea ----- */
  const cola = () => lee(DUELOS) || [], yo = () => typeof Acceso !== 'undefined' && Acceso.usuario();
  function empieza(partida) { const f = rpc(); if (f && partida) f('relics_duelo_empieza', { p_partida: partida }).catch(() => {}); }
  // viejo: cómo se apuntaba antes; se usa si la base todavía no tiene las funciones
  function fin(partida, gana, viejo) { const u = yo(); if (!u || !rpc() || !partida) return viejo(); L.setItem(DUELOS, JSON.stringify([...cola(), { u: u.id, partida, gana }].slice(-30))); if (!gana) viejo(); envia(viejo); }
  const envia = viejo => enFila(async () => {
    const u = yo(), f = rpc(); if (!u || !f) return;
    for (const x of cola().filter(q => q.u === u.id)) {
      try { await f('relics_duelo_fin', { p_partida: x.partida, p_gane: x.gana }); }
      catch (e) { if (e.estado !== 404) return; if (x.gana && viejo) viejo(); }
      L.setItem(DUELOS, JSON.stringify(cola().filter(q => q.partida !== x.partida || q.u !== x.u)));
    }
    await f('relics_duelo_cobra', {}).catch(() => {});
  });

  /* ----- en el juego: cada minuto, con el refugio cerrado ----- */
  const guardado = () => { const s = lee(REF); return s && s.v === 1 ? s : null; };
  async function ciclo() {
    if (typeof ElRefugio === 'undefined' || !yo() || ElRefugio.abierto) return; envia();
    const s = guardado(); if (!s) return; if (typeof s.base !== 'number') await Acceso.sincroniza();   // la primera vez la base copia lo de la cuenta: que esté al día
    const una = () => sube(() => ElRefugio.abierto ? null : guardado(), x => { x.ts = Date.now(); L.setItem(REF, JSON.stringify(x)); }); let r = await una(); if (r === 'otra') r = await una(); if (r) ElRefugio.pinta();
  }
  if (typeof ElRefugio !== 'undefined') { setTimeout(ciclo, 5000); setInterval(ciclo, 60000); }
  return { sube, compra, paga, precios, empieza, fin, ciclo };
})();
