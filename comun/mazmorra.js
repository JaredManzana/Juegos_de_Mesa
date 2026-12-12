/* La mazmorra de Juegos Amigos: fondo, modo día/noche y sonido de los botones.
   La usan el menú, Pueblos y Caminos y Batalla Naval. Necesita sprites.js antes. */
(() => {
  const html = document.documentElement;
  const leer = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  const sistema = matchMedia('(prefers-color-scheme: dark)');
  const aplicar = () => { html.dataset.tema = leer('ja-tema') || (sistema.matches ? 'noche' : 'dia') };
  aplicar();
  sistema.addEventListener && sistema.addEventListener('change', aplicar);
  const IMG = window.SPR.BASE;

  /* sonidos cortitos al tocar botones */
  let ac = null;
  const toc = () => {
    const clave = document.body.dataset.mudo || 'pyc-mute';
    if (leer(clave) === 'true') return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(820, t + .07);
      g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + .1);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .1);
    } catch (e) {}
  };

  /* un bicho que pasea de un lado a otro: de, a (en vw), segundos */
  const paseo = (n, de, a, seg, alto, i, extra = '') =>
    `<div class="actor ${extra}" style="--de:${de}vw;--a:${a}vw;--t:${seg}s;bottom:${alto}px;animation-delay:-${(i * seg / 5).toFixed(1)}s">${window.SPR.html(n, 'correr', { semilla: i })}</div>`;
  const parado = (n, anim, estilo, i) => `<div class="fijo" style="${estilo}">${window.SPR.html(n, anim, { semilla: i })}</div>`;

  function escena(tipo) {
    const d = document.createElement('div');
    d.className = 'mazmorra ' + tipo;
    d.setAttribute('aria-hidden', 'true');
    let h = '<i class="muro arriba"></i>' + [1, 2, 3, 4].map(i => `<span class="antorcha a${i}"><img src="${IMG}antorcha.png?v=1" alt=""></span>`).join('');
    if (tipo === 'puerto') {
      const barco = (n, i, seg, alto) => `<div class="nave" style="--t:${seg}s;bottom:${alto}px;animation-delay:-${i * 17}s"><img src="../batalla-naval/img/b_${n}.png?v=1" alt=""></div>`;
      h += '<div class="canal"><i class="corriente"></i></div>' + barco('galeon', 1, 62, 74) + barco('velero', 2, 44, 38) + barco('submarino', 3, 80, 110) +
        '<i class="muro abajo"></i>' + paseo('crab', 2, 30, 26, 26, 1) + paseo('crab', 90, 66, 31, 30, 3) + parado('goo', 'vivo', 'right:3%;bottom:96px', 2) + parado('shaman', 'vivo', 'left:2%;bottom:30px', 4);
    } else {
      h += '<i class="muro abajo"></i>' + paseo('warrior', 0, 26, 24, 24, 1) + paseo('mage', 8, 40, 36, 30, 2) + paseo('rat', 30, 74, 30, 22, 3) + paseo('huntress', 92, 66, 27, 26, 4) +
        paseo('gnoll', 70, 40, 33, 32, 5) + parado('cleric', 'vivo', 'right:2%;bottom:28px', 2) + parado('slime', 'vivo', 'left:6%;bottom:30px', 3) + parado('crab', 'vivo', 'right:8%;bottom:28px', 6);
    }
    d.innerHTML = h + '<i class="luz"></i>';
    return d;
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.body.prepend(escena(document.body.dataset.escena || 'sala'));
    window.SPR.pintar();
    document.querySelectorAll('[data-tema-btn]').forEach(b => b.onclick = () => {
      const n = html.dataset.tema === 'noche' ? 'dia' : 'noche';
      html.dataset.tema = n; guardar('ja-tema', n); toc();
    });
    /* Batalla Naval: el botón de sonido de la portada usa el de la partida */
    const callar = document.getElementById('btnMuteHome'), original = document.getElementById('btnMute');
    if (callar && original) {
      const pintar = () => callar.classList.toggle('callado', leer('bn-mute') === 'true');
      callar.onclick = () => { original.click(); pintar(); toc() };
      original.addEventListener('click', pintar);
      pintar();
    }
    document.querySelectorAll('[data-suena]').forEach(el => el.addEventListener('click', toc));
  });
})();
