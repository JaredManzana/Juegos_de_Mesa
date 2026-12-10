/* Puerto de Batalla Naval: fondo dibujado con movimiento, día/noche y sonido de los botones. */
(() => {
  const html = document.documentElement;
  const leer = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  const sistema = matchMedia('(prefers-color-scheme: dark)');
  const aplicar = () => { html.dataset.tema = leer('ja-tema') || (sistema.matches ? 'noche' : 'dia') };
  aplicar();
  sistema.addEventListener && sistema.addEventListener('change', aplicar);

  const O = '#14263f';
  const nube = '<svg viewBox="0 0 160 70"><path d="M28 62 Q4 62 6 44 Q9 28 30 31 Q32 8 60 10 Q82 10 88 28 Q100 14 120 22 Q136 30 132 42 Q156 40 154 54 Q152 62 138 62Z" fill="currentColor"/></svg>';
  const gaviota = '<svg viewBox="0 0 60 24"><path d="M3 18 Q16 0 30 15 Q44 0 57 18" fill="none" stroke="#14263f" stroke-width="4" stroke-linecap="round"/></svg>';
  const faro = `<svg viewBox="0 0 220 170"><path d="M0 170 Q30 112 82 120 Q110 92 150 124 Q190 120 220 170Z" fill="#3f9d6b" stroke="${O}" stroke-width="3"/><g stroke="${O}" stroke-width="3" stroke-linejoin="round"><path d="M92 122 L101 44 H125 L134 122Z" fill="#fff"/><path d="M98 70 H128 L130 90 H96Z M95 104 H131 L134 122 H92Z" fill="#e5484d"/><rect x="99" y="28" width="28" height="17" fill="#ffe27a"/><path d="M95 29 L113 12 L131 29Z" fill="#e5484d"/></g><g fill="#2f7d52" stroke="${O}" stroke-width="2.5"><circle cx="52" cy="128" r="13"/><circle cx="170" cy="134" r="15"/><circle cx="188" cy="146" r="11"/></g></svg>`;
  const barco = (vela, franja, cara) => `<svg viewBox="0 0 160 140"><path d="M80 12 V100" stroke="#6b3d1a" stroke-width="6"/><path d="M84 8 L116 17 L84 28Z" fill="${franja}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M40 34 Q82 22 122 34 Q136 62 122 86 Q82 74 40 86 Q54 60 40 34Z" fill="${vela}" stroke="${O}" stroke-width="3.5" stroke-linejoin="round"/><g fill="${O}"><circle cx="68" cy="52" r="4.500"/><circle cx="96" cy="52" r="4.500"/></g><path d="${cara}" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/><path d="M10 96 H152 L130 128 Q124 134 114 134 H46 Q36 134 30 128Z" fill="#c9803f" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><path d="M18 108 H144" stroke="${franja}" stroke-width="8"/><g fill="#ffe9a8" stroke="${O}" stroke-width="3"><circle cx="52" cy="121" r="6"/><circle cx="80" cy="121" r="6"/><circle cx="108" cy="121" r="6"/></g></svg>`;
  const barril = `<svg viewBox="0 0 90 110"><path d="M18 8 H72 Q90 55 72 104 H18 Q0 55 18 8Z" fill="#b97336" stroke="${O}" stroke-width="4"/><path d="M11 32 H79 M11 80 H79" stroke="#4c5a6b" stroke-width="9"/><path d="M33 10 Q25 55 33 102 M57 10 Q65 55 57 102" fill="none" stroke="#8a4f1f" stroke-width="3"/></svg>`;
  const salvavidas = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="none" stroke="${O}" stroke-width="28"/><circle cx="50" cy="50" r="34" fill="none" stroke="#fff" stroke-width="21"/><circle cx="50" cy="50" r="34" fill="none" stroke="#e5484d" stroke-width="21" stroke-dasharray="27 26.400"/></svg>`;

  const escena = document.createElement('div');
  escena.className = 'puerto';
  escena.setAttribute('aria-hidden', 'true');
  escena.innerHTML =
    '<div class="estrellas"></div><div class="astro"></div>' +
    `<div class="nube n1">${nube}</div><div class="nube n2">${nube}</div><div class="gaviota g1">${gaviota}</div><div class="gaviota g2">${gaviota}</div>` +
    `<div class="agua"><div class="haz"></div><div class="faro">${faro}</div><i class="onda a1"></i>` +
    `<div class="nave izq">${barco('#fff3d6', '#e5484d', 'M70 66 Q82 76 94 66')}</div><div class="nave der">${barco('#d9ecff', '#2f6fdd', 'M71 70 Q82 62 93 70')}</div>` +
    '<div class="bala"><i></i></div><i class="onda a2"></i><i class="onda a3"></i></div>' +
    `<div class="muelle"></div><div class="barril">${barril}</div><div class="flotador">${salvavidas}</div>`;

  let ac = null;
  const toc = () => {
    if (leer('bn-mute') === 'true') return;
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
    const callar = document.getElementById('btnMuteHome'), original = document.getElementById('btnMute');
    const pintar = () => callar.classList.toggle('callado', leer('bn-mute') === 'true');
    callar.onclick = () => { original.click(); pintar(); toc() };
    original.addEventListener('click', pintar);
    pintar();
    document.querySelectorAll('[data-suena]').forEach(el => el.addEventListener('click', toc));
  });
})();
