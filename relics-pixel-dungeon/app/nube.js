/* Lo que se guarda en Supabase con funciones (base: datos/supabase-duelos-y-horas.sql): los mazos que otros pueden retar
   y el conteo anónimo de gente por hora. Si falla o la base no está puesta, el juego sigue igual. Solo en la web publicada o con ?nube */
const Nube = (() => {
  const activa = EN_WEB || new URLSearchParams(location.search).has('nube'), L = localStorage; let lista = null;
  async function rpc(f, d) { if (!activa) return null; try { const r = await fetch(`https://${Red.REF}.supabase.co/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: Red.CLAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); return r.ok ? await r.json().catch(() => true) : null; } catch { return null; } }
  // una clave al azar por aparato: sirve para cambiar o quitar solo tu propio mazo
  const clave = () => { let k = L.getItem('relics.clave'); if (!k) L.setItem('relics.clave', k = Red.azarId(32)); return k; };
  const comparte = () => L.getItem('relics.comparte') !== 'no';
  async function guarda() { const m = Mazos.activo; if (!activa || !comparte() || !m) return; const d = { p_nombre: Identidad.nombre(), p_heroe: Identidad.heroe(), p_mazo: Mazos.paraJugar() }, h = JSON.stringify(d) + Math.floor(Date.now() / 6048e5); if (L.getItem('relics.subido') === h) return; if (await rpc('relics_guarda_mazo', { p_clave: clave(), ...d }) === true) L.setItem('relics.subido', h); }
  async function ponComparte(v) { L.setItem('relics.comparte', v ? 'si' : 'no'); L.removeItem('relics.subido'); if (v) guarda(); else rpc('relics_quita_mazo', { p_clave: clave() }); }
  async function trae() { const r = await rpc('relics_trae_mazos', { p_clave: clave() }); if (!Array.isArray(r)) return lista || []; return lista = r.filter(x => x && Array.isArray(x.mazo) && Mazos.valido(x.mazo) === x.mazo).map(x => ({ id: String(x.id), nombre: String(x.nombre || 'Invitado').slice(0, 16), heroe: heroeValido(x.heroe), mazo: x.mazo, ganadas: +x.ganadas || 0, perdidas: +x.perdidas || 0 })); }
  // el tamaño de mazo que acepta la base sale de sus ajustes, y solo los cambia el dueño de la página: al entrar con su cuenta se ponen solos. A los demás la base les dice que no.
  // mazo_reglas evita que una versión vieja del juego deshaga lo de una nueva
  async function regla() {
    if (!EN_WEB || !Acceso.usuario()) return; const a = await rpc('relics_lee_ajustes', {}); if (!a || typeof a !== 'object' || (+a.mazo_reglas || 0) >= REGLAS) return;
    try { for (const [k, v] of [['mazo_tamano', Mazos.TOTAL], ['mazo_copias', Mazos.MAX], ['mazo_reglas', REGLAS]]) if (await Acceso.rpc('relics_pon_ajuste', { p_clave: k, p_valor: v }, true) !== true) return; guarda(); } catch { /* otra vez será */ }
  }
  const resultado = async (id, ganoMazo) => { const d = { p_id: id, p_gano: !!ganoMazo }; if (Acceso.usuario()) try { return await Acceso.rpc('relics_resultado', d, true); } catch { return null; } return rpc('relics_resultado', d); };
  // el ranking sale de las partidas en línea que guarda la comunidad: solo lectura, sin cuenta. null si no se pudo leer
  async function lee(q) { const r = await fetch(`https://${Red.REF}.supabase.co/rest/v1/${q}`, { headers: { apikey: Red.CLAVE } }); if (!r.ok) throw Error(r.status); return r.json(); }
  async function ranking() {
    if (!activa) return null; try {
      const m = new Map(); for (const x of await lee('resumen_jugadores?select=usuario,victorias,jugadas&juego=eq.' + Identidad.ID + '&limit=1000')) { const y = m.get(x.usuario) || { id: x.usuario, g: 0, j: 0 }; y.g += +x.victorias || 0; y.j += +x.jugadas || 0; m.set(x.usuario, y); }
      const l = [...m.values()].filter(x => x.g).sort((a, b) => b.g - a.g || a.j - b.j).slice(0, 30); if (!l.length) return []; const n = new Map((await lee('perfiles?select=id,nombre&id=in.(' + l.map(x => x.id).join(',') + ')')).map(p => [p.id, p.nombre])); return l.map(x => ({ ...x, nombre: String(n.get(x.id) || 'Jugador').slice(0, 20) }));
    } catch { return null; }
  }
  // cómo le fue a tu mazo desde la última vez que miraste
  async function mio() { const r = await rpc('relics_mi_mazo', { p_clave: clave() }), x = Array.isArray(r) ? r[0] : r; if (!x || x.ganadas == null) return null; const v = (L.getItem('relics.vistas') || '0,0').split(',').map(Number), g = Math.max(0, x.ganadas - v[0]), p = Math.max(0, x.perdidas - v[1]); return g + p ? { g, p, visto: () => L.setItem('relics.vistas', x.ganadas + ',' + x.perdidas) } : null; }
  // conteo por hora: sin nombre ni identificador. Cada navegador suma una persona como mucho una vez por hora
  const cuenta = que => rpc('relics_cuenta', { p_que: que, p_pico: Math.max(1, Mesa.gente().length) });
  function visita() { const h = String(Math.floor(Date.now() / 36e5)); if (document.hidden || !activa || L.getItem('relics.hora') === h) return; L.setItem('relics.hora', h); cuenta('persona'); }
  function iniciar() { setTimeout(visita, 8000); setInterval(visita, 120000); }
  return { iniciar, regla, guarda, trae, resultado, mio, cuenta, ranking, ponComparte, get comparte() { return comparte(); }, get lista() { return lista || []; } };
})();
