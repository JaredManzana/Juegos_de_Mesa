/* Playa de Juegos Amigos: fondo con movimiento, modo día/noche y sonido de los botones.
   La usan el menú de juegos y el lobby de Pueblos y Caminos. */
(() => {
  const html = document.documentElement;
  const leer = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  const sistema = matchMedia('(prefers-color-scheme: dark)');
  const aplicar = () => { html.dataset.tema = leer('ja-tema') || (sistema.matches ? 'noche' : 'dia') };
  aplicar();
  sistema.addEventListener && sistema.addEventListener('change', aplicar);

  const nube = '<svg viewBox="0 0 160 70"><path d="M28 62 Q4 62 6 44 Q9 28 30 31 Q32 8 60 10 Q82 10 88 28 Q100 14 120 22 Q136 30 132 42 Q156 40 154 54 Q152 62 138 62Z" fill="currentColor"/></svg>';
  const palmera = '<svg viewBox="0 0 220 240"><path d="M96 236 Q104 160 132 90" fill="none" stroke="#7a4a22" stroke-width="17" stroke-linecap="round"/><path d="M96 236 Q104 160 132 90" fill="none" stroke="#a96d36" stroke-width="9" stroke-linecap="round" stroke-dasharray="10 9"/><g class="copa"><g fill="#2f9a4c" stroke="#16592a" stroke-width="3" stroke-linejoin="round"><path d="M132 90 Q80 50 24 78 Q70 80 96 100Z"/><path d="M132 90 Q104 28 48 24 Q90 54 102 92Z"/><path d="M132 90 Q146 26 204 22 Q166 50 162 92Z"/><path d="M132 90 Q192 58 218 106 Q176 88 150 104Z"/><path d="M132 90 Q176 112 176 156 Q154 118 126 110Z"/></g><g fill="#7a4a22" stroke="#43240c" stroke-width="2.5"><circle cx="124" cy="100" r="11"/><circle cx="144" cy="102" r="11"/></g></g></svg>';
  const barco = '<svg viewBox="0 0 120 110"><path d="M60 6 V82" stroke="#5a3517" stroke-width="5"/><path d="M64 10 Q106 44 108 76 H64Z" fill="#fff" stroke="#16304a" stroke-width="3" stroke-linejoin="round"/><path d="M56 22 Q28 50 20 76 H56Z" fill="#ff6b5b" stroke="#16304a" stroke-width="3" stroke-linejoin="round"/><path d="M10 82 H112 L94 104 H30Z" fill="#c9803f" stroke="#16304a" stroke-width="3" stroke-linejoin="round"/><path d="M60 6 L78 12 L60 18Z" fill="#ffcf3f"/></svg>';
  const sombrilla = '<svg viewBox="0 0 150 150"><path d="M76 62 L96 144" stroke="#8a5a2c" stroke-width="7" stroke-linecap="round"/><g stroke="#16304a" stroke-width="3" stroke-linejoin="round"><path d="M8 74 Q18 14 74 12 Q130 12 142 68 Q120 56 102 68 Q88 54 70 68 Q54 56 38 72 Q24 62 8 74Z" fill="#ff6b5b"/><path d="M74 12 Q42 24 38 72 Q54 56 70 68Z M74 12 Q106 24 102 68 Q120 56 142 68 Q130 14 74 12Z" fill="#fff3d6"/></g><circle cx="74" cy="11" r="6" fill="#ffcf3f" stroke="#16304a" stroke-width="3"/></svg>';
  const fogata = '<svg viewBox="0 0 130 130"><circle cx="65" cy="80" r="58" fill="url(#brillo)"/><defs><radialGradient id="brillo"><stop offset="0" stop-color="#ffb23f" stop-opacity=".75"/><stop offset="1" stop-color="#ffb23f" stop-opacity="0"/></radialGradient></defs><g class="llama"><path d="M65 36 Q96 66 86 90 Q78 106 65 106 Q50 106 43 90 Q36 72 54 56 Q52 72 62 76 Q54 56 65 36Z" fill="#ff7a2a"/><path d="M66 66 Q80 82 74 96 Q70 104 64 104 Q54 102 55 90 Q56 80 66 66Z" fill="#ffd84d"/></g><path d="M34 100 L96 118 M96 100 L34 118" stroke="#6b3d1a" stroke-width="11" stroke-linecap="round"/></svg>';

  const escena = document.createElement('div');
  escena.className = 'playa';
  escena.setAttribute('aria-hidden', 'true');
  escena.innerHTML =
    '<div class="estrellas"></div><div class="astro"></div>' +
    `<div class="nube n1">${nube}</div><div class="nube n2">${nube}</div><div class="nube n3">${nube}</div>` +
    '<div class="mar"><i class="ola o1"></i>' + `<div class="barco">${barco}</div>` + '<i class="ola o2"></i><i class="ola o3"></i></div>' +
    '<div class="arena"></div>' + `<div class="palmera">${palmera}</div><div class="sombrilla">${sombrilla}</div><div class="fogata">${fogata}</div>`;

  /* sonidos cortitos al tocar botones */
  let ac = null;
  const callado = () => leer('pyc-mute') === 'true';
  const toc = () => {
    if (callado()) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(820, t + .07);
      g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + .1);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .1);
    } catch (e) {}
  };

  document.addEventListener('DOMContentLoaded', () => {
    document.body.prepend(escena);
    document.querySelectorAll('[data-tema-btn]').forEach(b => b.onclick = () => {
      const n = html.dataset.tema === 'noche' ? 'dia' : 'noche';
      html.dataset.tema = n; guardar('ja-tema', n); toc();
    });
    document.querySelectorAll('[data-suena]').forEach(el => el.addEventListener('click', toc));
  });
})();
