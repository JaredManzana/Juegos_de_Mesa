/* Anuncio grande, a toda la pantalla, para un cambio que afecta a todos. Sale una sola vez por aparato, al entrar al menú, y solo a quien ya jugaba antes del cambio.
   El de hoy: los mazos pasan de 40 a 20 cartas. Mazos.carga dice a quién le toca (apunta); para uno nuevo, cambiar CL y el texto de index.html. En local, ?anuncio lo enseña siempre */
const Anuncio = (() => {
  const L = localStorage, CL = 'relics.anuncio-20', $ = s => document.querySelector(s), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches; let paso = 0;
  // ya: tenía mazos de antes; cambio: se le convirtió alguno (también al entrar con su cuenta en un aparato nuevo)
  function apunta(cambio, ya) { const v = L.getItem(CL); if (v === 'visto' || v === 'si') return; if (cambio || (ya && !v)) L.setItem(CL, 'si'); else if (!v) L.setItem(CL, 'nuevo'); }
  const toca = () => L.getItem(CL) === 'si' || (!EN_WEB && /[?&]anuncio\b/.test(location.search) && !paso);
  function mira() {
    if (!toca() || !document.body.classList.contains('en-menu') || $('#menu').dataset.p !== 'inicio' || $('#cartel').classList.contains('ve') || [...document.querySelectorAll('.capa.ve')].length) return false;
    abre(); return true;
  }
  async function abre() {
    const e = $('#cartel'), m = e.querySelector('.monton'), n = e.querySelector('.cifra b'), vez = ++paso; e.classList.remove('listo'); m.replaceChildren(); n.textContent = quieto ? 20 : 40; e.classList.add('ve'); e.querySelector('.principal').focus({ preventScroll: true }); Sonido.suena('gloria', .6);
    const d = await Carta3D.dorso().catch(() => null); if (vez !== paso) return; const cs = Array.from({ length: 40 }, (_, i) => { const c = document.createElement('i'), v = document.createElement('canvas'), k = i % 20, a = k - 9.5; if (d) { v.width = d.width; v.height = d.height; v.getContext('2d').drawImage(d, 0, 0); } c.append(v); c.style.cssText = `--x:${a * 5}%;--g:${a * 2.6}deg;--y:${a * a * .16}px;--s:${(i * 53 % 17) - 8};--t:${k * 55}ms;z-index:${i}`; if (i > 19) c.className = 'sobra'; return c; });
    if (quieto) { m.append(...cs.slice(0, 20)); return e.classList.add('listo'); } m.append(...cs); await new Promise(r => setTimeout(r, 900)); if (vez !== paso || !e.classList.contains('ve')) return;
    e.classList.add('cae'); for (let q = 39; q >= 20; q--) { await new Promise(r => setTimeout(r, 55)); if (vez !== paso) return; n.textContent = q; if (q % 4 === 0) Sonido.suena('carta-soltar', .5); } e.classList.remove('cae'); e.classList.add('listo'); m.querySelectorAll('.sobra').forEach(x => x.remove());
  }
  function cierra(mazos) { paso++; L.setItem(CL, 'visto'); $('#cartel').classList.remove('ve', 'cae'); if (mazos) Menu.ir('mazos'); }
  function iniciar() { $('#cartel .principal').onclick = () => { cierra(true); }; $('#cartel .no').onclick = () => { cierra(); }; addEventListener('keydown', e => { if (e.key === 'Escape' && $('#cartel').classList.contains('ve')) cierra(); }); }
  return { iniciar, apunta, mira, abre };
})();
