/* Visitar el refugio de un amigo (aldea.html?visita). Si él está dentro, entras a ayudarle: caminas a su lado y lo que talas, picas o cosechas se lo queda él.
   Si no está, solo se pasea. Aquí nunca se guarda nada del visitante: quien manda (y guarda) es el dueño del refugio.
   Mensajes por el canal del refugio: hola (llego), estado (así está), pos (dónde estoy), haz (golpe, cosecha, riega), cambio (lo que cambió), da (lo que sacaste), adios */
function creaVisita({ get, h, xy, Pinta, gana, sube, marca, di, suena, aPantalla }) {
  const P = (() => { try { return parent !== window ? parent : null; } catch { return null; } })(), yo = P && P.miRed && P.miRed(), NO = ['plantado', 'cofre', 'ruina', 'hongo', 'derrumbe'];
  const clave = VISITA ? VISITA.clave : yo && yo.clave, canal = clave && P.canalRefugio ? P.canalRefugio(clave) : null;
  const otros = new Map(); let tPos = 0, tCambio = 0, tHola = 0, llegado = false, antes = null, ultima = '';
  const manda = (ev, d) => canal && canal.manda(ev, { ...d, id: yo.id }), foto = () => ({ obj: JSON.stringify(get().obj), huerto: JSON.stringify(get().huerto) });
  function pone(k, cambios) {
    const S = get(); let toco = false;
    for (const i in cambios) { const v = cambios[i]; if (!/^\d+$/.test(i)) continue; if (v) S[k][i] = v; else delete S[k][i]; const [x, y] = xy(+i); Pinta.hornea(x, y, x, y); toco = true; } return toco;
  }
  function ve(m) {
    let o = otros.get(m.id);
    if (!o) { if (otros.size >= 4) return null; o = { x: +m.x || 0, y: +m.y || 0, X: +m.x || 0, Y: +m.y || 0, nombre: String(m.nombre || 'Alguien').slice(0, 20), heroe: heroeDeVisita(m.heroe), alto: 0 }; otros.set(m.id, o); Pinta.otroHeroe(o.heroe); o.el = document.createElement('b'); o.el.className = 'nombre-v'; o.el.textContent = o.nombre; document.body.append(o.el); if (!VISITA) { di(`${o.nombre} llegó a tu refugio a echar una mano`, 4200); suena('teleporte', .6); } }
    o.visto = Date.now(); if (Number.isFinite(m.x) && Number.isFinite(m.y)) { o.X = m.x; o.Y = m.y; o.izq = !!m.izq; } return o;
  }
  function fuera(id) { const o = otros.get(id); if (!o) return; o.el.remove(); otros.delete(id); if (!VISITA) di(`${o.nombre} se fue`, 3000); else { llegado = false; di(`${VISITA.nombre} salió de su refugio: ahora solo puedes pasear`, 5000); } }
  // lo que pide un visitante, hecho por el dueño: las mismas cuentas que si lo hiciera él
  function haz(m) {
    const S = get(), i = m.i | 0, [x, y] = xy(i), X = x * 16 + 8, Y = y * 16 + 10; let da = null;
    if (m.que === 'golpe') { const o = S.obj[i]; if (!o || NO.includes(o.k)) return; const r = Aldea.golpea(i); if (!r) return; Pinta.tiembla(i); if (r.roto) { da = r.da; gana(X, Y - 18, r.da); Pinta.hornea(x, y, x, y); Pinta.rehaz(); } }
    else if (m.que === 'cosecha') { const q = S.huerto[i]; if (!q || !q.p || Aldea.crece(q.p) < 1) return; const r = Aldea.cosecha(i); if (!r) return; da = { [`q${r.k}_3`]: r.n }; sube(X, y * 16, [[`q${r.k}_3`, '+' + r.n]]); Pinta.rehaz(); }
    else if (m.que === 'riega') { const q = S.huerto[i]; if (!q || !q.p || !Aldea.riega(q.p)) return; Aldea.apunta('riega'); Pinta.rehaz(); }
    else return;
    Aldea.luego(); marca(); if (da && Object.keys(da).length) manda('da', { para: m.id, i, da });
  }
  if (canal) {
    canal.alMensaje = (ev, m) => {
      if (!m || m.id === yo.id) return;
      if (ev === 'adios') return fuera(m.id);
      if (!VISITA) {   // soy el dueño
        if (ev === 'hola') { if (!ve(m)) return; const S = get(); manda('estado', { para: m.id, obj: S.obj, huerto: S.huerto, x: h.x, y: h.y, nombre: yo.nombre, heroe: yo.heroe }); antes = antes || foto(); tPos = 0; }
        else if (ev === 'pos') ve(m); else if (ev === 'haz' && otros.has(m.id)) haz(m);
        return;
      }
      if (ev === 'estado' && m.para === yo.id) { const S = get(); if (!llegado) { llegado = true; S.obj = m.obj || S.obj; S.huerto = m.huerto || S.huerto; Pinta.rehaz(); Pinta.hornea(0, 0, 63, 43); di(`Estás con ${VISITA.nombre}. Lo que saques se lo queda`, 4600); } ve(m); }
      else if (!llegado) return;
      else if (ev === 'pos') ve(m);
      else if (ev === 'cambio') { const a = pone('obj', m.obj), b = pone('huerto', m.huerto); if (a || b) Pinta.rehaz(); }
      else if (ev === 'da' && m.para === yo.id) { const [x, y] = xy(m.i | 0); gana(x * 16 + 8, y * 16 - 8, m.da); suena('oro', .5); }
    };
    addEventListener('pagehide', () => manda('adios'));
  }
  // cada cuadro: avisar dónde estoy y mover a los demás
  function cuadro(dt) {
    if (!canal) return; const ahora = Date.now();
    for (const [id, o] of otros) {
      if (ahora - o.visto > 9000) { fuera(id); continue; }
      const dx = o.X - o.x, dy = o.Y - o.y, d = Math.hypot(dx, dy); o.anda = d > 1.5; const k = d > 160 ? 1 : Math.min(1, dt * 7); o.x += dx * k; o.y += dy * k;
      const [px, py] = aPantalla(o.x, o.y - 24); o.el.style.translate = `${px}px ${py}px`;
    }
    if (VISITA && !llegado && canal) { tHola -= dt; if (tHola <= 0) { tHola = 2; manda('hola', { nombre: yo.nombre, heroe: yo.heroe, x: h.x, y: h.y }); } return; }
    if (!otros.size) return;
    tPos -= dt; if (tPos <= 0) { const p = `${Math.round(h.x)},${Math.round(h.y)},${h.izq ? 1 : 0}`, cambio = p !== ultima; tPos = cambio ? .35 : 2.5; ultima = p; manda('pos', { x: Math.round(h.x), y: Math.round(h.y), izq: !!h.izq, nombre: yo.nombre, heroe: yo.heroe }); }
    tCambio -= dt; if (!VISITA && tCambio <= 0) {
      tCambio = .7; const f = foto(), c = {}; let hay = false;
      for (const k of ['obj', 'huerto']) { c[k] = {}; if (antes && f[k] !== antes[k]) { const a = JSON.parse(antes[k]), b = get()[k]; for (const i in { ...a, ...b }) if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) { c[k][i] = b[i] || null; hay = true; } } }
      antes = f; if (hay) manda('cambio', c);
    }
  }
  const puede = () => !!VISITA && llegado;
  return {
    cuadro, otros: () => [...otros.values()], puede, llega: i => !NO.includes((get().obj[i] || {}).k),
    golpe(i) { if (!puede()) return false; manda('haz', { que: 'golpe', i }); return true; },
    planta(i) { if (!puede()) return; const q = get().huerto[i]; if (!q || !q.p) return; const que = Aldea.crece(q.p) >= 1 ? 'cosecha' : Aldea.sed(q.p) ? 'riega' : ''; if (que) manda('haz', { que, i }); else di('Todavía está creciendo', 2200); }
  };
}
const heroeDeVisita = x => ['warrior', 'mage', 'rogue', 'huntress', 'duelist', 'cleric'].includes(x) ? x : 'warrior';
