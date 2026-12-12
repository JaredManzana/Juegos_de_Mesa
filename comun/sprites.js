/* Animaciones de los personajes: recorre los cuadros de cada tira (img/s_*.png).
   Todo va a saltos (step-end) para que solo se repinte cuando cambia el cuadro. */
window.SPR = (() => {
  const BASE = (document.currentScript ? document.currentScript.src : '').replace(/[^/]*$/, '') + 'img/';
  /* [ancho, alto, cuadros]; en la tira cada cuadro lleva además 1 px vacío a cada lado */
  const HOJAS = { mage: [14, 17, 18], warrior: [14, 17, 18], rogue: [14, 17, 18], cleric: [14, 17, 18], duelist: [14, 17, 18], huntress: [14, 17, 18],
    rat: [18, 17, 11], gnoll: [14, 17, 8], ladron: [14, 17, 8], crab: [18, 18, 7], shaman: [14, 17, 4], slime: [16, 14, 5], goo: [22, 16, 5] };
  const rep = (lista, ms, veces = 1) => Array.from({ length: veces }, () => lista.map(f => [f, ms])).flat();
  const quieto = rep([0, 0, 0, 1, 0, 0, 1, 1], 420);
  const HEROE = {
    quieto,
    correr: rep([2, 3, 4, 5, 6, 7], 90),
    operar: rep([16, 17], 170),
    atacar: [[13, 90], [14, 90], [15, 110], [0, 500]],
    /* de vez en cuando hace algo: mira, trabaja, lanza un golpe */
    vivo: [...quieto, ...rep([16, 17], 200, 3), ...quieto, [13, 90], [14, 90], [15, 120], [0, 700], ...rep([2, 3, 4, 5, 6, 7], 100)],
    listo: [[0, 260], [13, 90], [14, 90], [15, 120], [0, 260], [1, 260], ...rep([2, 3, 4, 5, 6, 7], 90, 2)]
  };
  const GNOLL = { quieto: rep([0, 0, 0, 1, 0, 0, 1, 1], 300), correr: rep([4, 5, 6, 7], 100), atacar: [[2, 110], [3, 110], [0, 400]] };
  GNOLL.vivo = [...GNOLL.quieto, ...GNOLL.atacar, ...GNOLL.quieto];
  const SEQ = {
    gnoll: GNOLL, ladron: GNOLL,
    rat: { quieto: [[0, 900], [1, 300]], correr: rep([6, 7, 8, 9, 10], 100), vivo: [[0, 900], [1, 300], [2, 110], [3, 110], [4, 110], [0, 600]],
      /* quieta 2 s, camina 2 s, quieta 2 s, vuelve 2 s: va a la par del paseo en CSS */
      ronda: [[0, 1500], [1, 500], ...rep([6, 7, 8, 9, 10], 100, 4), [0, 1500], [1, 500], ...rep([6, 7, 8, 9, 10], 100, 4)] },
    crab: { quieto: rep([0, 1, 0, 2], 260), correr: rep([3, 4, 5, 6], 110), vivo: rep([0, 1, 0, 2], 260) },
    shaman: { quieto: rep([0, 0, 0, 1, 0, 0, 1, 1], 400), vivo: [...rep([0, 0, 1], 400), [2, 130], [3, 130], [0, 500]] },
    slime: { quieto: rep([0, 1, 1, 0], 260), vivo: rep([0, 1, 1, 0], 260) },
    goo: { quieto: rep([2, 1, 0, 0, 1], 240), vivo: rep([2, 1, 0, 0, 1], 240) }
  };
  const secuencia = (n, a) => { const s = SEQ[n] || HEROE; return s[a] || s.quieto };
  const hechas = new Map();
  let hoja = null;
  /* crea (una vez) los @keyframes; px para SVG, % para HTML */
  function kf(n, a, svg) {
    const id = 'k-' + n + '-' + a + (svg ? '-s' : '-h');
    if (hechas.has(id)) return hechas.get(id);
    const [w, , total] = HOJAS[n], seq = secuencia(n, a), dura = seq.reduce((t, x) => t + x[1], 0);
    let t = 0, css = '@keyframes ' + id + '{';
    for (const [f, ms] of seq) { css += (t / dura * 100).toFixed(3) + '%{transform:translateX(' + (svg ? -f * (w + 2) + 'px' : (-f / total * 100).toFixed(4) + '%') + ')}'; t += ms }
    css += '100%{transform:translateX(' + (svg ? -seq[0][0] * (w + 2) + 'px' : (-seq[0][0] / total * 100).toFixed(4) + '%') + ')}}';
    if (!hoja) { hoja = document.createElement('style'); document.head.appendChild(hoja) }
    hoja.appendChild(document.createTextNode(css));
    const r = { id, dura }; hechas.set(id, r); return r;
  }
  /* la semilla desfasa a cada uno para que no se muevan todos a la vez (y el HTML salga siempre igual) */
  const anim = (n, a, svg, semilla, sinDesfase) => { const k = kf(n, a, svg), d = sinDesfase ? 0 : ((semilla || 0) * 1777) % k.dura; return k.id + ' ' + k.dura + 'ms step-end -' + d + 'ms infinite' };
  const url = n => BASE + 's_' + n + '.png?v=2';
  return {
    BASE, HOJAS,
    anim,
    svg(n, a, x, y, w, o = {}) {
      const [fw, fh, total] = HOJAS[n], h = w * fh / fw;
      return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${fw} ${fh}" overflow="hidden"><g${o.voltear ? ` transform="translate(${fw} 0) scale(-1 1)"` : ''}><image href="${url(n)}" x="-1" width="${(fw + 2) * total}" height="${fh}" style="--a:${anim(n, a, true, o.semilla, o.sinDesfase)}"/></g></svg>`;
    },
    html(n, a, o = {}) {
      const [fw, fh, total] = HOJAS[n];
      return `<span class="spr ${o.cls || ''}" style="aspect-ratio:${fw}/${fh}${o.voltear ? ';scale:-1 1' : ''}"><img src="${url(n)}" alt="" style="width:${total * (fw + 2) / fw * 100}%;margin-left:${-100 / fw}%;animation:${anim(n, a, false, o.semilla)}"></span>`;
    },
    /* rellena los <span data-spr="nombre:anim"> escritos en el HTML */
    pintar(raiz = document) {
      raiz.querySelectorAll('[data-spr]').forEach((el, i) => { const [n, a] = el.dataset.spr.split(':'); el.innerHTML = this.html(n, a || 'vivo', { semilla: i + 1 }); delete el.dataset.spr });
    }
  };
})();
