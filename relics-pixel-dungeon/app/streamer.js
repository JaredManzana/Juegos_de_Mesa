/* Modo streamer (Ajustes > Partida): para transmitir sin regalar las trampas ni la mano. Solo en computadora.
   Las trampas propias no se dibujan y se ponen escribiendo la casilla; la mano vive en un recuadro fijo que se tapa en OBS; las cartas se eligen con 1 a 6
   y nada fuera del recuadro dice cuál se eligió. */
const Streamer = (() => {
  const $ = s => document.querySelector(s), CL = 'relics.streamer', pc = matchMedia('(pointer:fine)');
  const si = () => localStorage.getItem(CL) === 'si';
  const activo = () => si() && pc.matches && !document.body.classList.contains('en-menu') && (P.modo === 'bot' || P.modo === 'red');
  // mis trampas no se ven (tampoco en celular, donde no hay recuadro)
  const esconde = (tipo, bando) => si() && tipo === 'trampa' && (P.modo === 'bot' || P.modo === 'red') && bando === lado();
  function elegir(c) {
    const f = $('#casilla-st'), t = !!c && c.tipo === 'trampa' && libre(); f.hidden = !t; if (!t) { f.querySelector('input').value = ''; return; }
    setTimeout(() => f.querySelector('input').focus(), 30);
  }
  // el sitio de la carta i: seis huecos fijos, llenos o no
  function sitio(m, i) {
    const W = m.caja.clientWidth, H = m.caja.clientHeight, paso = m.ancho + 8, x0 = W / 2 - paso * 2.5, y = H - m.alto - 14;
    marco(x0 - paso / 2, y, paso * 6, m.alto);
    return { x: x0 + i * paso, y, rot: 0, s: 1, paso };
  }
  let antes = '';
  function marco(x, y, w, h) {
    const k = [x, y, w, h].map(Math.round).join(); if (k === antes) return; antes = k; const e = $('#marco-st'), d = e.lastElementChild;
    Object.assign(e.style, { left: x - 6 + 'px', top: y - 24 + 'px', width: w + 12 + 'px', height: h + 34 + 'px' }); d.replaceChildren(...[1, 2, 3, 4, 5, 6].map(n => Object.assign(document.createElement('b'), { textContent: n })));
  }
  function iniciar() {
    const b = $('#s-streamer'), pinta = () => { b.setAttribute('aria-pressed', si()); $('#n-streamer').hidden = !si(); };
    b.onclick = () => { localStorage.setItem(CL, si() ? 'no' : 'si'); pinta(); }; pinta();
    const f = $('#casilla-st'), i = f.querySelector('input');
    i.oninput = () => { i.value = i.value.toUpperCase().replace(/[^A-E1-7]/g, ''); };
    f.onsubmit = e => {
      e.preventDefault(); const m = /^([A-E])([1-7])$/.exec(i.value), o = mano.elegida; if (!o) return elegir(null);
      if (!m) return niega('Escribe una letra de A a E y un número de 1 a 7.'); i.value = '';
      if (!usar(o, 7 - +m[2], 'ABCDE'.indexOf(m[1]))) return niega('Ahí no se puede.'); f.hidden = true;
    };
    addEventListener('keydown', e => {
      if (!activo() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape' && mano.elegida) { mano.elegir(mano.elegida); return; }
      const n = '123456'.indexOf(e.key); if (e.key.length !== 1 || n < 0) return;
      // dentro del cuadro de casilla, un número después de la letra es la fila
      if (e.target === i && /^[A-E]$/.test(i.value)) return; if (e.target !== i && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      e.preventDefault(); const o = mano.cartas[n]; if (o) mano.elegir(o);
    }, true);
    setInterval(() => { const v = activo() && !fin; $('#marco-st').hidden = !v; if (!v) { $('#casilla-st').hidden = true; antes = ''; } }, 300);
  }
  return { iniciar, activo, esconde, elegir, sitio, get si() { return si(); } };
})();
