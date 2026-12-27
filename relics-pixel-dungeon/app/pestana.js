/* Aviso en la pestaña del navegador (título que parpadea y sonido) y aviso de versión nueva del juego */
const Pestana = (() => {
  const base = document.title; let fijo = '', t = 0;
  const pinta = () => { document.title = fijo || base; }, para = () => { clearInterval(t); t = 0; pinta(); };
  document.addEventListener('visibilitychange', () => !document.hidden && para());
  return {
    pon(x) { fijo = x; if (!t) pinta(); },
    // llama la atención solo si está en otra pestaña; se apaga al volver
    llama(x) { if (!document.hidden) return; clearInterval(t); let si = true; const p = () => { document.title = si ? '🔔 ' + x : fijo || base; si = !si; }; p(); t = setInterval(p, 1000); },
    timbre() { [0, 380, 760].forEach(d => setTimeout(() => Sonido.suena('turno', 1.2), d)); }
  };
})();

/* La versión la escribe herramientas/copiar-a-la-web.sh en index.html y en version.json. En local vale «local» y no se mira */
const Version = (() => {
  const mia = document.querySelector('meta[name=version]').content; let hay = '';
  async function mira() { if (mia === 'local' || hay) return; try { const v = (await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json()).version; if (v && v !== mia) { hay = String(v); document.querySelector('#aviso-version').hidden = false; } } catch {} }
  function iniciar() {
    const u = new URL(location.href); if (u.searchParams.has('nueva')) { u.searchParams.delete('nueva'); history.replaceState(null, '', u); }
    document.querySelector('#aviso-version button').onclick = () => { if (Aplicacion.app) return Aplicacion.app.actualizar(); const n = new URL(location.href); n.searchParams.set('nueva', hay); location.replace(n); };   // con otra dirección el navegador no usa la página guardada
    mira(); setInterval(mira, 300000); document.addEventListener('visibilitychange', () => !document.hidden && mira());
  }
  return { iniciar, mira };
})();
