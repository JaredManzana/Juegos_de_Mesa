/* Sin zoom sobre el tablero ni el refugio (en menús y textos sí: lo decide legal.js). El iPhone no hace caso a «user-scalable=no»: hay que pararle el gesto de dos dedos. Lo demás está en ui.css y en la etiqueta viewport */
(() => {
  const para = e => { if (e.cancelable && !document.documentElement.classList.contains('con-zoom')) e.preventDefault(); };
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, para, { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) para(e); }, { passive: false });
})();
/* Teclado del celular: al abrirse, la app encoge la pantalla y todos los menús se corrían. Lo de atrás conserva su alto (celular.css) y, al cerrarse, nada se queda corrido */
(() => {
  if (!navigator.maxTouchPoints) return; const h = document.documentElement, escribe = () => { const e = document.activeElement; return !!e && (e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/range|checkbox|radio|button/.test(e.type))); };
  let ancho = innerWidth, alto = innerHeight;
  const recoloca = () => { for (const e of [h, document.body, document.querySelector('main'), document.querySelector('#menu')]) if (e) { e.scrollTop = 0; e.scrollLeft = 0; } };
  const mira = () => {
    if (innerWidth === ancho && escribe() && alto - innerHeight > 110) {
      // si lo de atrás es justo donde se escribe y quedaría bajo el teclado, se deja encoger para poder verlo
      const e = document.activeElement, m = document.querySelector('#menu'); h.style.setProperty('--alto', alto + 'px'); h.classList.add('teclado'); if (m && m.contains(e) && e.getBoundingClientRect().bottom > innerHeight - 4) { h.classList.remove('teclado'); h.classList.add('sin-barra'); } requestAnimationFrame(() => e.scrollIntoView({ block: 'nearest' })); return;
    }
    if (h.matches('.teclado,.sin-barra') || !escribe()) { h.classList.remove('teclado', 'sin-barra'); recoloca(); } ancho = innerWidth; if (!escribe() || innerHeight > alto) alto = innerHeight;
  };
  addEventListener('resize', mira, true); addEventListener('focusout', () => setTimeout(() => { if (!escribe()) recoloca(); }, 250));
})();
