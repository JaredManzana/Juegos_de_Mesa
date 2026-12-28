/* Logros: medallas de Pixel Dungeon. Se guardan en el aparato y en la cuenta, y se miran al acabar cada partida */
const Logros = (() => {
  const CL = 'relics.logros', $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let D; function recarga() { let d; try { d = JSON.parse(localStorage.getItem(CL)); } catch {} D = Object.assign({ hechos: {}, victorias: 0, linea: 0, vencidas: 0, jugadas: 0, heroes: [], niveles: [] }, d); } recarga();
  // [clave, nombre, qué hay que hacer, medalla (columna, fila), avance y meta]
  const L = [
    ['tutorial', 'Primeros pasos', 'Termina el tutorial', 6, 2], ['primera', 'Primera victoria', 'Gana una partida', 0, 2, () => D.victorias, 1], ['diez', 'Veterano', 'Gana 10 partidas', 7, 8, () => D.victorias, 10], ['cincuenta', 'Leyenda de la mazmorra', 'Gana 50 partidas', 7, 15, () => D.victorias, 50],
    ['enlinea', 'Duelo de verdad', 'Gana una partida en línea', 0, 4], ['enlinea10', 'Terror de la sala', 'Gana 10 partidas en línea', 1, 4, () => D.linea, 10],
    ['dificil', 'Contra un monje', 'Vence al bot difícil', 5, 8], ['experto', 'Contra un mago', 'Vence al bot experto', 6, 13], ['pesadilla', 'Despertar', 'Vence al bot de pesadilla', 2, 8], ['infernal', 'Jaque', 'Vence al bot infernal', 0, 9], ['imposible', 'Jaque mate', 'Vence al bot imposible', 2, 12],
    ['intacto', 'Ni un rasguño', 'Gana sin perder vida', 7, 1], ['pelo', 'Por un pelo', 'Gana con 1 o 2 de vida', 1, 10], ['rapido', 'Relámpago', 'Gana antes de tu turno 10', 3, 6], ['muerte', 'Muerte súbita', 'Gana desde el turno 30', 0, 13],
    ['cazador', 'Cazador', 'Vence 10 criaturas en una partida', 6, 4], ['plaga', 'Exterminador', 'Vence 200 criaturas en total', 0, 10, () => D.vencidas, 200], ['cartas', 'Mano larga', 'Juega 500 cartas', 6, 10, () => D.jugadas, 500],
    ['heroes', 'Los seis héroes', 'Gana con cada uno de los seis', 3, 13, () => D.heroes.length, 6], ['mazo', 'A mi manera', 'Arma un mazo tuyo de 20 cartas', 7, 2], ['comparte', 'Entre amigos', 'Comparte el código de un mazo', 4, 12], ['mira', 'En la tribuna', 'Mira la partida de otros', 0, 15],
    ['diario', 'El reto del día', 'Supera un desafío diario', 2, 4], ['racha', 'Una semana entera', 'Supera el desafío 7 días seguidos', 3, 8]
  ];
  const guarda = () => localStorage.setItem(CL, JSON.stringify(D)), cola = []; let puesto = false;
  function da(k) { if (D.hechos[k]) return; D.hechos[k] = Date.now(); guarda(); cola.push(L.find(x => x[0] === k)); if (!puesto) enseña(); }
  function enseña() { const x = cola.shift(), p = $('#premio'); if (!x) { puesto = false; p.hidden = true; return; } puesto = true; p.querySelector('b').textContent = x[1]; pon(p.querySelector('.medalla'), x); p.hidden = true; void p.offsetWidth; p.hidden = false; Sonido.suena('logro'); setTimeout(enseña, 3600); }
  const pon = (i, x) => { i.style.setProperty('--x', x[3]); i.style.setProperty('--y', x[4]); };
  // lo que cuenta al acabar una partida propia
  function partida({ gana, modo, nivel, vida, tope, turnos, est, heroe }) {
    D.vencidas += est.bajas; D.jugadas += est.cartas; if (est.bajas >= 10) da('cazador');
    if (gana) { D.victorias++; if (modo === 'red') D.linea++; if (!D.heroes.includes(heroe)) D.heroes.push(heroe); if (modo === 'red') da('enlinea'); if (modo === 'bot' && ['dificil', 'experto', 'pesadilla', 'infernal', 'imposible'].includes(nivel)) da(nivel); if (vida >= tope) da('intacto'); else if (vida > 0 && vida <= 2) da('pelo'); if (turnos < 10) da('rapido'); if (turnos >= 30) da('muerte'); }
    L.forEach(x => x[5] && x[5]() >= x[6] && da(x[0])); guarda();
  }
  function pinta() {
    const n = L.filter(x => D.hechos[x[0]]).length; $('#p-logros .avance').style.setProperty('--a', n / L.length); $('#p-logros .avance b').textContent = `${n} de ${L.length}`;
    $('#logros').replaceChildren(...[...L].sort((a, b) => !!D.hechos[b[0]] - !!D.hechos[a[0]]).map(x => { const ya = D.hechos[x[0]], d = el('div', 'logro' + (ya ? ' ya' : '')), i = el('i', 'medalla'), t = el('div'); pon(i, x); t.append(el('b', '', x[1]), el('small', '', x[2])); if (!ya && x[5] && x[6] > 1) { const v = Math.min(x[6], x[5]()), a = el('div', 'avance chico'); a.style.setProperty('--a', v / x[6]); a.append(el('i'), el('b', '', v + '/' + x[6])); t.append(a); } d.append(i, t); return d; }));
  }
  return { da, partida, pinta, recarga, tiene: k => !!D.hechos[k] };
})();
