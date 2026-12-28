/* El mapa del refugio. Cada casilla es una letra y su centro está en (x, z) enteros; la casa va de -3 a 3.
   H casa  N incubadora  T huerto  s piedra  . césped  y hierba alta  f flores  (se pisan)
   # muralla  W pared alta  w jardinera  ~ agua  b arbusto  p pino  r roca  m M setas  F farol  X mueble fijo  (no se pisan) */
const MUNDO = (() => {
  const X0 = -15, X1 = 16, Z0 = -8, Z1 = 14, az = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); }, en = (x, z, a, b, c, d) => x >= a && x <= b && z >= c && z <= d;
  const ESTANQUES = [[2.6, 11.8, 3.9, 2.2], [-5.6, -5.9, 2.4, 1.5]], FAROLES = [[-3, 5], [3, 5], [9, 5], [-9, 5], [5, -2], [-5, -2], [-3, 9], [8, 9]], FUEGO = [-6, 10], MERCADER = [6, 6], LIBRO = [12, -2], HORNO = [8, -3];
  // muebles que no se mueven: dibujo, x, z y si ocupa casilla
  const FIJOS = [['horno', 8, -3], ['pociones', 9, -3], ['tocador', 10, -3], ['libros2', 11, -3], ['pergas', 12, -2], ['cojin', 8, -1], ['cofre2', 12, 0], ['espanta', -10, -3], ['barril', -12, -3], ['sacos', -8, -3], ['pociones', 5, 5], ['libros', 6, 5], ['tocador', 7, 5], ['barril', 5, 6], ['cofre', 7, 6.05], ['fogata', ...FUEGO], ['tronco', -7.1, 10], ['tronco', -4.9, 10], ['tronco', -6, 11.1]], topa = new Set(['5,6', '6,6', '7,6', '5,5', '6,5', '7,5']);
  FIJOS.forEach(([, x, z]) => topa.add(Math.round(x) + ',' + Math.round(z)));
  function calcula(x, z) {
    if (x <= X0 || x >= X1 || z <= Z0 || z >= Z1) return '#'; if (en(x, z, -3, 3, -3, 3)) return 'H';
    if (z === -4 && Math.abs(x) <= 4) return 'W'; if (Math.abs(x) === 4 && Math.abs(z) <= 3) return z ? 'w' : 's'; if (z === 4 && Math.abs(x) <= 4) return Math.abs(x) <= 1 ? 's' : 'w';
    if (topa.has(x + ',' + z)) return en(x, z, 8, 12, -3, 1) ? 'n' : en(x, z, -12, -8, -3, 2) ? 't' : en(x, z, 5, 7, 5, 6) ? 'S' : 'X'; if (en(x, z, 8, 12, -3, 1)) return 'N'; if (z === -4 && en(x, z, 7, 13, -4, -4)) return 'W'; if ((x === 7 || x === 13) && en(x, z, 7, 13, -3, 1)) return x === 7 && !z ? 's' : 'w'; if (z === 2 && en(x, z, 7, 13, 2, 2)) return x === 10 ? 's' : 'w';
    if (en(x, z, -12, -8, -3, 2)) return 'T'; if (en(x, z, -13, -7, -4, 3)) return (x === -7 && !z) || (x === -10 && z === 3) ? 's' : 'w';
    if (FAROLES.some(q => q[0] === x && q[1] === z)) return 'F'; if (!z && en(x, z, -6, 6, 0, 0)) return 's'; if (en(x, z, -1, 1, 5, 6) || en(x, z, -11, 11, 7, 8)) return z === 8 && az(x, 3) > .72 ? '.' : 's'; if ((x === 10 && en(x, z, 10, 10, 3, 6)) || (x === -10 && en(x, z, -10, -10, 4, 6)) || (x === -6 && z === 9)) return 's';
    if (ESTANQUES.some(([a, b, r, s]) => ((x - a) / r) ** 2 + ((z - b) / s) ** 2 < 1)) return '~'; if (en(x, z, -8, -4, 9, 12)) return '.';
    const borde = Math.min(x - X0, X1 - x, z - Z0, Z1 - z), r = az(x * 3 + 1, z * 5 + 2), e = Math.max(0, .2 - borde * .05); if (az(x + 5, z) > .955) return az(z, x) > .5 ? 'm' : 'M'; if (r < .07 + e) return 'b'; if (r < .11 + e * 2) return 'p'; if (r > .96) return 'r'; if (r > .82) return 'y'; if (r > .7) return 'f'; return '.';
  }
  const memo = new Map(), letra = (x, z) => { const k = x + ',' + z; let l = memo.get(k); if (!l) memo.set(k, l = calcula(x, z)); return l; }, piso = (x, z) => 'HNTs.yf'.includes(letra(x, z));
  // adonde se puede llegar andando desde la casa: ahí cae el rocío y pasean las criaturas
  const NIDO = [10, -1], MACETAS = [[-11, -2], [-9, -2], [-11, 0], [-9, 0], [-11, 2], [-9, 2]], ocupa = new Set([NIDO, ...MACETAS].map(String));
  const campo = []; { const v = new Set(['0,0']), q = [[0, 0]]; while (q.length) { const [x, z] = q.shift(); campo.push([x, z]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (z + b); if (!v.has(k) && !ocupa.has(k) && piso(x + a, z + b)) { v.add(k); q.push([x + a, z + b]); } } } }
  const zona = (x, z) => { const l = letra(x, z); return l === 'H' ? 'Tu casa' : l === 'N' ? 'La incubadora' : l === 'T' ? 'El huerto' : en(x, z, 4, 8, 7, 8) ? 'El mercader' : en(x, z, -8, -4, 9, 12) ? 'La fogata' : 'El jardín'; };
  return { X0, X1, Z0, Z1, az, letra, piso, campo, zona, ESTANQUES, FAROLES, FUEGO, MERCADER, LIBRO, HORNO, FIJOS, NIDO, MACETAS };
})();
