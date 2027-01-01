/* Colores raros de las criaturas del refugio. Lo usan el refugio, la fogata del inicio y las reliquias de la partida. */
const Tintes = (() => {
  const RAROS = { 'rata-albina': ['#1d2b52', '#4a7fd6', '#cfe8ff'], cangrejo: ['#0f3a2c', '#2fae72', '#c6ffd8'], murcielago: ['#4a1238', '#e05aa8', '#ffd3ec'], slime: ['#5a2408', '#f08a2a', '#ffe3a0'], 'gnoll-explorador': ['#2a1650', '#8a5ae0', '#e2ccff'] }, ORO = ['#5a3206', '#f0ac22', '#fff6bf'], rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), HO = {};
  // recolorea una hoja entera por brillo: oscuro, medio, claro
  function tine(h, tres, url, sube = [0, 0, 0]) {
    const p = tres.map(rgb), c = document.createElement('canvas'); c.width = h.w; c.height = h.h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(h.img, 0, 0); const d = g.getImageData(0, 0, h.w, h.h), q = d.data;
    for (let i = 0; i < q.length; i += 4) { if (!q[i + 3]) continue; for (let j = 0; j < 3; j++) q[i + j] = Math.min(255, q[i + j] + sube[j]); const l = (q[i] * .3 + q[i + 1] * .55 + q[i + 2] * .15) / 255; if (l < .1) continue; const [u, v, k] = l < .5 ? [p[0], p[1], l * 2] : [p[1], p[2], l * 2 - 1]; for (let j = 0; j < 3; j++) q[i + j] = u[j] + (v[j] - u[j]) * k; }
    g.putImageData(d, 0, 0); return { img: c, w: h.w, h: h.h, px: d.data, tx: Motor.textura(c), url };
  }
  // hoja de una criatura con su color: v 0 normal, 1 raro, 2 rarísimo
  async function hoja(id, v, ruta = 'assets/') { const k = id + v; if (HO[k]) return HO[k]; const h = await Motor.hoja(ruta + 'sprites/' + ANIMACIONES[id].hoja); return HO[k] = v && RAROS[id] ? tine(h, v === 2 ? ORO : RAROS[id], k, id === 'murcielago' ? [62, 48, 74] : undefined) : h; }   // el murciélago es casi negro: sin aclararlo no se le notaba el color
  return { tine, hoja, conoce: id => !!RAROS[id], suma(id, tres) { RAROS[id] = tres; } };   // suma: las especies nuevas (mascotas.js)
})();
