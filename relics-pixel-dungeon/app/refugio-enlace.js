/* Une el refugio con el juego. El refugio es otra página (refugio.html) que se abre aquí dentro, en un marco: así no se recarga nada,
   sigues conectado y te llegan los avisos de quien busca partida. Aquí solo se lee y se toca lo guardado (relics.refugio) con el refugio cerrado. */
const ElRefugio = (() => {
  const $ = s => document.querySelector(s), CL = 'relics.refugio', SEMILLAS = ['sol', 'sol', 'fuego', 'fuego', 'hielo', 'tormenta', 'real', 'estrella'], TOPE = 6; let marco = null;
  const lee = () => { try { const s = JSON.parse(localStorage.getItem(CL)); return s && s.v === 1 && Array.isArray(s.bichos) ? s : null; } catch { return null; } }, tiene = () => Logros.tiene('tutorial');
  const buenos = l => l.map(b => b && Tintes.conoce(b.id) ? { id: b.id, v: b.v === 1 || b.v === 2 ? b.v : 0, n: String(b.n || '').slice(0, 14) } : null), busca = (s, u) => s.bichos.find(b => b.u === u);
  const enInicio = () => { const s = tiene() && lee(); return s ? buenos((s.inicio || []).map(u => busca(s, u))).filter(Boolean).slice(0, 3) : []; }, enReliquias = () => { const s = tiene() && lee(); return s ? buenos([0, 1, 2, 3].map(i => busca(s, (s.reliquias || [])[i]))) : []; };
  // para el menú de personalización: todas las que tienes, quién está en cada reliquia y cambiarlo. Si ya estaba en otro sitio, se intercambian
  const todas = () => { const s = tiene() && lee(); return s ? s.bichos.filter(b => b && Tintes.conoce(b.id)).map(b => ({ u: b.u, ...buenos([b])[0] })) : []; }, puestas = () => { const s = tiene() && lee(); return [0, 1, 2, 3].map(i => { const u = s ? (s.reliquias || [])[i] : null; return u != null && busca(s, u) ? u : null; }); };
  function ponReliquia(i, u) { const s = !marco && tiene() && lee(); if (!s || (u != null && !busca(s, u))) return false; const l = puestas(), j = u == null ? -1 : l.indexOf(u); if (j >= 0) l[j] = l[i]; l[i] = u; s.reliquias = l; s.ts = Date.now(); try { localStorage.setItem(CL, JSON.stringify(s)); } catch { return false; } return true; }
  // las que manda otro jugador: siempre cuatro sitios y solo criaturas que existen
  const limpias = l => Array.isArray(l) ? buenos([0, 1, 2, 3].map(i => l[i] && typeof l[i] === 'object' ? l[i] : null)) : [];
  // el botón del inicio: Tutorial hasta que lo terminas; desde entonces, Refugio
  function pinta() {
    const b = $('#b-tutorial'), ya = tiene(), s = ya && lee(), hoy = Date.now(), hecho = x => x && !x.mustia && x.ini + x.dur <= hoy; b.classList.toggle('refugio', ya); b.querySelector('span').textContent = ya ? 'Refugio' : 'Tutorial'; $('#b-repite').hidden = !ya;
    b.querySelector('em').textContent = !ya ? '' : !s ? '¡Nuevo!' : hecho(s.nido && s.nido.h) || (s.macetas || []).some(m => hecho(m.p)) ? '¡Listo!' : '';
  }
  function abre() {
    if (marco) return; Campamento.prende(false); FondoMenu.prende(false); Sonido.duerme(true); marco = document.createElement('iframe'); marco.id = 'marco-refugio'; marco.title = 'El refugio'; marco.allow = 'autoplay; fullscreen'; marco.src = 'refugio.html?dentro&v=' + ($('meta[name=version]').content || ''); marco.onload = () => marco && marco.contentWindow.focus(); document.body.append(marco); document.body.classList.add('en-refugio');
  }
  // sigue: true cuando se cierra porque empieza otra cosa (una partida, otra pantalla)
  function cierra(sigue) {
    if (!marco) return; try { marco.contentWindow.guardaRefugio(); } catch { /* no llegó a cargar */ } marco.remove(); marco = null; document.body.classList.remove('en-refugio'); Sonido.duerme(false); pinta(); if (!sigue) { Campamento.prende(true); FondoMenu.prende(true); } Acceso.sincroniza();
  }
  window.cierraRefugio = () => cierra();
  // lo que ganas para el refugio al acabar una partida tuya: ganar da una semilla y perder, algo de rocío (6 partidas al día); el desafío del día, un huevo
  function premio(gana, reto) {
    const s = !marco && tiene() && lee(); if (!s) return ''; const d = new Date().toDateString(), t = [], g = s.ganado = s.ganado || { sem: 0, rocio: 0, huevo: 0 }; if (!s.partidas || s.partidas.d !== d) s.partidas = { d, n: 0 };
    if (reto && gana && s.reto !== reto) { s.reto = reto; s.huevos = (s.huevos || 0) + 1; g.huevo++; t.push('un huevo'); }
    if (s.partidas.n < TOPE) { s.partidas.n++; if (gana) { const k = SEMILLAS[Math.floor(Math.random() * SEMILLAS.length)]; s.semillas[k] = (s.semillas[k] || 0) + 1; g.sem++; t.push('una semilla'); } else { s.rocio += 3; g.rocio += 3; t.push('3 de rocío'); } }
    if (!t.length) return ''; try { localStorage.setItem(CL, JSON.stringify(s)); } catch { return ''; } return ` Para tu refugio: ${t.join(' y ')}.`;
  }
  return { pinta, abre, cierra, premio, enInicio, enReliquias, todas, puestas, ponReliquia, limpias, tiene, get abierto() { return !!marco; }, get marco() { return marco; } };
})();
