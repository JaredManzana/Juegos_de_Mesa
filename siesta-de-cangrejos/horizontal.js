// Juegos Amigos: en celulares Android, el primer toque pone el juego a pantalla completa y echado.
// El navegador no deja hacerlo sin un toque, y el iPhone no lo permite de ninguna forma.
(() => {
  const d = document.documentElement;
  if (!matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) >= 600) return;
  if (!d.requestFullscreen || !(screen.orientation && screen.orientation.lock)) return;
  let hecho = false;
  addEventListener("click", e => {
    // escribir, seguir un enlace o usar el boton de pantalla completa no cuenta
    if (hecho || e.target.closest("input, textarea, select, label, a[href], #btnFull, #pFull")) return;
    const echar = () => screen.orientation.lock("landscape").then(() => { hecho = true; }, () => {});
    if (document.fullscreenElement) echar();
    else d.requestFullscreen({ navigationUI: "hide" }).then(echar, () => {});
  }, true);
})();
