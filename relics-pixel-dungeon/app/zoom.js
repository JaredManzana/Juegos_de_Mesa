/* Sin zoom en celular. El iPhone no hace caso a «user-scalable=no»: hay que pararle el gesto de dos dedos. Lo demás está en ui.css y en la etiqueta viewport */
(() => {
  const para = e => { if (e.cancelable) e.preventDefault(); };
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, para, { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) para(e); }, { passive: false });
})();
