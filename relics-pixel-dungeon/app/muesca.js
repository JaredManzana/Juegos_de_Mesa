/* Celulares con la cámara metida en la pantalla: si tapa algo, todo el juego se aparta de ella (la regla está en ui.css) y ahí queda una franja negra.
   Si el celular no avisa de ninguna cámara, no cambia nada */
(() => {
  const h = document.documentElement, p = document.createElement('i'); p.style.cssText = 'position:absolute;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) 0 env(safe-area-inset-left,0px)'; h.append(p);
  const mide = () => { const s = getComputedStyle(p), si = [s.paddingTop, s.paddingRight, s.paddingLeft].some(x => parseFloat(x) > 0); if (si !== h.classList.contains('muesca')) { h.classList.toggle('muesca', si); dispatchEvent(new Event('resize')); } };
  mide(); addEventListener('resize', mide); addEventListener('orientationchange', () => setTimeout(mide, 350)); setTimeout(mide, 1500);
})();
/* Celular con «Sitio para computadoras» activado: el navegador finge una pantalla de unos 980 px y todo sale chiquito. La página no puede apagarlo, solo decir cómo */
(() => {
  const no = () => { try { return sessionStorage.getItem('relics.sitiopc'); } catch { return null; } }, fingida = () => navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches && innerWidth >= 900 && innerHeight / innerWidth > 1.55;
  const mira = () => {
    let e = document.getElementById('sitio-pc'); if (!fingida() || no()) { if (e) e.remove(); return; } if (e) return;
    e = document.createElement('div'); e.id = 'sitio-pc'; const p = document.createElement('p'), b = document.createElement('button'); p.textContent = '¿Se ve muy chiquito? Tienes activado «Sitio para computadoras». Quítalo en el menú ⋮ de tu navegador.'; b.textContent = 'Entendido';
    b.onclick = () => { try { sessionStorage.setItem('relics.sitiopc', 1); } catch { /* privado */ } e.remove(); }; e.append(p, b); document.body.append(e);
  };
  addEventListener('load', () => setTimeout(mira, 800)); addEventListener('resize', mira);
})();
