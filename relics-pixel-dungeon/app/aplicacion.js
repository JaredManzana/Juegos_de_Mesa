/* La app de Android (app-android/) es esta misma página dentro de una ventana sin barras, con el puente «RelicsApp».
   Aquí va lo que la página hace distinto dentro de la app y el aviso para bajarla desde el navegador del celular. */
const Aplicacion = (() => {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), A = window.RelicsApp, android = /Android/i.test(navigator.userAgent); let hay = null;
  // el botón «atrás» del celular: cierra lo que esté encima; en partida abre los ajustes; en el inicio deja que la app se minimice
  function atras() {
    if (ElRefugio.abierto && $('#ajustes').classList.contains('ve')) { $('#ajustes').classList.remove('ve'); return 1; }
    if (ElRefugio.abierto) { ElRefugio.cierra(); return 1; }
    if ($('#entrada').classList.contains('ve') || $('#d-nombre').dataset.primera && $('#d-nombre').classList.contains('ve')) return 0;
    if ($('#confirma').classList.contains('ve')) { $('#confirma .no').click(); return 1; } if ($('#ver').classList.contains('ve')) { cerrarVer(); return 1; }
    for (const s of ['#legal', '#borra', '#pasa', '#pega', '#hoja-f', '#ficha', '#d-nombre', '#chat', '#gente']) if ($(s).classList.contains('ve')) { $(s).classList.remove('ve'); return 1; }
    if (document.body.classList.contains('en-menu') && $('#ajustes').classList.contains('ve')) { $('#ajustes').classList.remove('ve'); return 1; }
    if (!document.body.classList.contains('en-menu')) { if ($('#ajustes').classList.contains('ve')) $('#ajustes').classList.remove('ve'); else if ($('#final').classList.contains('ve')) $('#b-salir').click(); else $('#b-ajustes').click(); return 1; }
    if ($('#p-mazos').classList.contains('editando')) { $('#m-listo').click(); return 1; } const v = $('#menu').dataset.p; if (v === 'inicio') return 0; if (v === 'espera') $('#b-cancelar').click(); else Menu.ir(v === 'duelos' ? 'bots' : 'inicio'); return 1;
  }
  const baja = () => { location.href = hay.enlace; };
  // la web dice en version.json si ya hay app para bajar: sin eso, el aviso no sale nunca
  async function mira() {
    if (A || !android) return; try { const v = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json(); if (v.apk) hay = { enlace: String(v.apk), mb: +v.mb || 0 }; } catch {} if (!hay) return; $('#b-app').hidden = false; $('#b-app').onclick = baja;
    if (Date.now() - (+localStorage.getItem('relics.sinapp') || 0) < 3 * 864e5) return; const d = $('#baja-app'); d.querySelector('.peso').textContent = `${hay.mb ? hay.mb + ' MB. ' : ''}La primera vez necesitas internet para entrar con tu cuenta. Si Android pregunta, permite instalar desde el navegador.`;
    d.classList.add('ve'); const cierra = () => { d.classList.remove('ve'); localStorage.setItem('relics.sinapp', Date.now()); }; d.querySelector('.baja').onclick = () => { baja(); cierra(); }; d.querySelector('.sigue').onclick = cierra; return new Promise(ok => { const t = setInterval(() => { if (!d.classList.contains('ve')) { clearInterval(t); ok(); } }, 200); });
  }
  function iniciar() {
    if (!A) return; document.body.classList.add('en-app'); window.Atras = atras; const o = $('#orienta'), pinta = () => { const v = A.orientacion(); o.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.o === v)); }; o.hidden = false; o.querySelectorAll('button').forEach(b => b.onclick = () => { A.ponOrientacion(b.dataset.o); pinta(); }); pinta();
  }
  return { iniciar, mira, app: A || null, listo: () => A && A.listo() };
})();
