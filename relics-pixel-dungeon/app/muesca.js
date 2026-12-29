/* Celulares con la cámara metida en la pantalla: si tapa algo, todo el juego se aparta de ella (la regla está en ui.css) y ahí queda una franja negra.
   Si el celular no avisa de ninguna cámara, no cambia nada */
(() => {
  const h = document.documentElement, p = document.createElement('i'); p.style.cssText = 'position:absolute;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px)'; h.append(p);
  const mide = () => { const s = getComputedStyle(p), si = [s.paddingTop, s.paddingRight, s.paddingLeft].some(x => parseFloat(x) > 0); if (si !== h.classList.contains('muesca')) { h.classList.toggle('muesca', si); dispatchEvent(new Event('resize')); } };
  mide(); addEventListener('resize', mide); addEventListener('orientationchange', () => setTimeout(mide, 350)); setTimeout(mide, 1500);
})();
