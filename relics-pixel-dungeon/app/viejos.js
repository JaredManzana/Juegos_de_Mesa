/* Celulares con el navegador interno viejo (Chrome 87 a 107). Pone lo que les falta para que el juego sea el mismo.
   - Funciones: Object.hasOwn y parecidas. Sin ellas la partida no llegaba a empezar.
   - Estilos: translate, scale, rotate, :has() y dvh. Vuelve a leer las hojas de estilo y las escribe de una forma que entienden.
   En un navegador al día no hace nada. Va en el <head>, después de las hojas de estilo y antes de cualquier otro código. */
(() => {
  const pon = (o, k, f) => { if (!o[k]) Object.defineProperty(o, k, { value: f, writable: true, configurable: true }); }, at = function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; };
  pon(Object, 'hasOwn', (o, k) => Object.prototype.hasOwnProperty.call(o, k)); pon(Array.prototype, 'at', at); pon(String.prototype, 'at', at);
  pon(Array.prototype, 'findLast', function (f, t) { for (let i = this.length - 1; i >= 0; i--) if (f.call(t, this[i], i, this)) return this[i]; });
  const sinMueve = !CSS.supports('translate', '0 0'), sinTiene = !CSS.supports('selector(:has(a))'), sinAlto = !CSS.supports('height', '1dvh'); if (!sinMueve && !sinTiene && !sinAlto) return;

  // «10px 0» en trozos, sin partir lo que va entre paréntesis
  const trozos = s => { const l = ['']; let n = 0; for (const c of s.trim()) { if (c === '(') n++; if (c === ')') n--; if (c === ' ' && !n) l.push(''); else l[l.length - 1] += c; } return l.filter(Boolean); };
  const FN = { translate: v => v === 'none' ? 'translate(0,0)' : `translate(${trozos(v).slice(0, 2).join(',')})`, rotate: v => v === 'none' ? 'rotate(0deg)' : `rotate(${v})`, scale: v => v === 'none' ? 'scale(1)' : `scale(${trozos(v).join(',')})` };
  const BASE = 'var(--vt,translate(0,0))';   // --vt: el sitio del elemento; así una animación que lo gira o lo agranda no lo descoloca
  function bloque(todo, sel, dentro) {
    if (!/(^|[;\s])(translate|scale|rotate|transform)\s*:/.test(dentro)) return todo;
    const v = {}, cuadro = /^[\s\d.,%]*$|^\s*(from|to)\s*$/.test(sel), resto = dentro.replace(/(^|;)\s*(translate|scale|rotate|transform)\s*:([^;]*)/g, (m, a, k, x) => { v[k] = x.trim(); return a; });
    let t = '', antes = ''; if (v.translate) { if (cuadro) t = FN.translate(v.translate); else { antes = `--vt:${FN.translate(v.translate)};`; t = BASE; } } else t = BASE;
    if (v.rotate) t += ' ' + FN.rotate(v.rotate); if (v.scale) t += ' ' + FN.scale(v.scale); if (v.transform && v.transform !== 'none') t += ' ' + v.transform;
    if (v.transform === 'none' && t === BASE) t = 'var(--vt,none)';
    return `${sel}{${antes}transform:${t};${resto.replace(/^;+/, '')}}`;
  }
  const tiene = [];   // [quién, qué lleva dentro, clase que lo dice]
  const traduce = (css, dir) => {
    css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\(\s*(['"]?)(?!data:|#)([^'")]+)\1\s*\)/g, (m, q, u) => `url("${new URL(u, dir).href}")`);
    if (sinAlto) css = css.replace(/(\d)dvh/g, '$1vh');
    if (sinTiene) css = css.replace(/([^\s,>+~{}]*?)(:not\()?:has\(((?:[^()]|\([^()]*\))*)\)/g, (m, quien, no, que) => { let x = tiene.find(t => t[0] === quien && t[1] === que); if (!x) tiene.push(x = [quien, que, 'tiene-' + tiene.length]); return `${quien}${no || ''}.${x[2]}`; });
    if (sinMueve) css = css.replace(/([^{};]*)\{([^{}]*)\}/g, bloque);
    return css;
  };
  if (sinMueve) { const s = document.createElement('style'); s.textContent = '@property --vt{syntax:"*";inherits:false}'; document.head.append(s); }
  for (const l of document.querySelectorAll('link[rel=stylesheet]')) try { const x = new XMLHttpRequest(); x.open('GET', l.href, false); x.send(); if (x.status !== 200) continue; const s = document.createElement('style'); s.textContent = traduce(x.responseText, l.href); l.replaceWith(s); } catch (e) { console.warn('Estilo sin adaptar', e.message); }

  if (tiene.length) {
    let pedido = 0; const mira = () => { pedido = 0; for (const [quien, que, clase] of tiene) for (const e of document.querySelectorAll(quien || '*')) { const si = !!e.querySelector(/^\s*>/.test(que) ? ':scope ' + que : que); if (e.classList.contains(clase) !== si) e.classList.toggle(clase, si); } };
    new MutationObserver(() => { if (!pedido) pedido = requestAnimationFrame(mira); }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-p'] });
  }
  // las animaciones hechas desde el código usan las mismas propiedades
  if (sinMueve) { const anima = Element.prototype.animate; Element.prototype.animate = function (l, o) { return anima.call(this, Array.isArray(l) ? l.map(({ translate, rotate, scale, ...q }) => translate == null && rotate == null && scale == null ? q : { ...q, transform: [translate == null ? BASE : FN.translate(String(translate)), rotate != null && FN.rotate(String(rotate)), scale != null && FN.scale(String(scale)), q.transform].filter(Boolean).join(' ') }) : l, o); }; }
})();
