/* Refugio nuevo (la «aldea»), datos y reglas: qué hay en el terreno, cuánto cuesta, qué da y qué se guarda. No dibuja nada: eso es aldea.js.
   Todo va dentro de «relics.refugio», que es lo que se sincroniza con la cuenta: ahí siguen el rocío, las criaturas y los premios de las partidas, y en «aldea» va el terreno.
   La primera vez se devuelve lo gastado en muebles y queda una copia del refugio de antes en «relics.refugio.antes». Con ?nuevo, ?limpio o ?rico se juega aparte, sin tocar lo de verdad.
   En local: ?nuevo (de cero), ?rico (con materiales), ?limpio (ya arreglado), ?noche / ?dia, ?rapido (plantas y huevos 600 veces más rápido), ?salvaje o ?salvaje=m-lobo (sale enseguida). */
const EN_WEB = /\/Juegos_de_Mesa\//.test(location.pathname), PRUEBA = new URLSearchParams(EN_WEB ? '' : location.search);
// visitando el refugio de un amigo: lo trae la página del juego (refugio-enlace.js) y aquí no se guarda nada
const VISITA = (() => { try { return new URLSearchParams(location.search).has('visita') && parent !== window && parent.VISITA || null; } catch { return null; } })();

/* ---------- números que se pueden tocar ---------- */
const NUM = {
  golpes: { hueso: 4, geoda: 8, tela: 3, mata: 3, arbusto: 6, piedra: 10, seco: 20, arbol: 15, tocon: 6, derrumbe: 100, cofre: 8, ruina: 40, hongo: 1 },
  nivelHerr: [1, .6, .4, .25],                       // cuántos de esos golpes hacen falta con cada nivel de herramienta (el árbol seco: 20, 12, 8 y 5)
  mejora: [150, 600, 1500], cristalMejora: 3,        // precio de subir de nivel; el último pide además cristal
  muro: { pared: 4, ventana: 8, puerta: 10 }, suelo: 2, techo: 2, camino: 1,      // camino de losas: 1 de piedra
  pasto: 2, pastoMin: 30, pastoSuerte: .3,           // tepe de pasto: rocío que cuesta, cada cuántos minutos se extiende y con qué suerte en cada casilla de al lado
  antorcha: 5, minutosAntorcha: 45, casillas: 12, maxCasillas: 60, porNivel: 4, riego: .25, aguaCerca: 2, aguaVel: 1.25, arbolH: 4, semillaArbol: 5,
  cristalEnPiedra: .02                               // alguna piedra del terreno trae cristal; lo bueno está en la mina
};
// la cueva: columna del centro, primera fila, cuánto separa las puertas y, fila por fila, cuántas casillas hay a cada lado del centro
const GRUTA = { x: 32, y: 50, paso: 5, medio: [8, 8, 9, 9, 9, 9, 8, 6, 2, 1] };
// la mina: otra zona del mismo mapa, debajo de la cueva. Solo hay un piso puesto a la vez y se hace al entrar; lo que se guarda es qué rocas rompiste hoy
const MINA = { x: 32, y: 72, r: 12, h: 12, pisos: 15, cada: 5 }, ANTRO = MINA.y - 6;   // columna del centro, primera fila, medio ancho, filas; ANTRO: desde qué fila todo es mina
const AMBIENTES = [{ n: 'Alcantarilla', s: 'sewers' }, { n: 'Prisión', s: 'prison' }, { n: 'Cavernas', s: 'caves' }], ambienteDe = n => Math.min(2, Math.floor((n - 1) / 5));
const NUM_M = {
  golpes: n => 4 + 2 * n, dens: .46,                          // golpes por roca con el primer pico; qué parte del suelo tiene roca
  piedra: [1, .3], rocio: .15, cristal: .04,                 // cada roca: piedra, suerte de una más, suerte de 1 de rocío y, en cavernas, de cristal
  arca: [4, 8], arcaCristal: .4, arcaSemilla: .6, veta: .3,  // cofre de la prisión; suerte de que una veta dé 2
  reliquia: .18, fondo: .5, repe: 2,                         // suerte de reliquia en cada piso de cavernas y en el último; cristal por una repetida
  pista: 12,                                                 // tras romper tantas rocas sin dar con la escalera, el aire que sale de ella se ve desde lejos
  salvaje: { rara: .015, epica: .01, legendaria: .005 }      // pisos 6 a 10, 11 a 15 y 13 a 15; como mucho un animal al día contando los de fuera
};
const MAT = { madera: 'lena', piedra: 'pied', cristal: 'cris', tierra: 'tierra_i' };
const MUROS = ['Madera', 'Piedra gris', 'Piedra arena', 'Ladrillo', 'Panel', 'Nogal', 'Listones', 'Troncos', 'Roble', 'Morada', 'Alcantarilla'].map((n, i) => ({ n, pase: i === 10, m: [1, 2, 3, 9, 10].includes(i) ? 'piedra' : 'madera' }));
const SUELOS = ['Tablas', 'Claras', 'Oscuras', 'Losas', 'Piedra', 'Azul', 'Espiga', 'Caoba', 'Nogal', 'Placas', 'Parquet', 'Diagonal', 'Rojo', 'Alcantarilla'].map((n, i) => ({ n, pase: i === 13, m: [3, 4, 5, 12, 13].includes(i) ? 'piedra' : 'madera' }));
const TECHOS = ['Paja', 'Madera', 'Pizarra', 'Teja', 'Metal'].map((n, i) => ({ n, m: [2, 3, 4].includes(i) ? 'piedra' : 'madera' }));
const PUERTAS = ['Puerta de madera', 'Puerta reforzada', 'Puerta clara', 'Puerta oscura'];
const COLORES = [['Rojo', '#c8323a'], ['Naranja', '#e0802c'], ['Amarillo', '#e8c23a'], ['Verde', '#4fa83c'], ['Celeste', '#3fc0c8'], ['Azul', '#3f74d8'], ['Morado', '#9050c8'], ['Blanco', '#e8e4dc']];

/* ---------- muebles ----------
   Nombre, y si hace falta: m madera, p piedra, c cristal. El tamaño sale del dibujo. mesa: se le ponen cosas encima. chico: se puede apoyar en una mesa. luz: [radio, color] */
const LUZ = { fuego: [255, 176, 92], calida: [255, 200, 124], azul: [96, 176, 255], verde: [84, 240, 200], morada: [190, 120, 255], roja: [255, 130, 70] };
const MUEBLES = {}; const GRUPOS = ['Camas y asientos', 'Mesas', 'Cocina y taller', 'Estantes', 'En la pared', 'Adornos', 'Alfombras', 'Luces'];
{
  const N = [
    'Cama verde*15,Cama verde destendida*15,Cama rosa*15,Cama roja*15,Cama de lana*15,Sofá de caoba*10,Banca crema*8,Banca gris*8,Banca de nogal*8,Sofá rojo*12,Banca larga*8,Banco de tronco*6,Cojín*3,Taburete*3,Puf*4,Silla*4,Silla de lado*4,Banquito*3,Sillón*6',
    'Escritorio en L*14,Escritorio en L corto*14,Mesa de mapas*14,Mesa con mantel y comida*14,Mesa revuelta*14,Mesa del tesoro*16,Mesa servida*10,Mesa*8,Mesa con mantel*8,Mesa con mantel morado*8,Mesita con libros*6,Pupitre*6,Mesa con bola*8*0*1,Mesita*4,Mostrador dorado*12*4',
    'Alacena de barriles*16,Horno de piedra*0*14,Barra de cocina*14,Horno*0*10,Arcón con manta*6,Caja de frascos*5,Mesa con tela azul*8,Tablero de herramientas*6,Cesta de hierbas*3,Vasijas*0*4,Cuenco*2*1,Barril*5,Sacos*3,Barriles echados*7,Caldero de alquimia*4*8',
    'Reloj con estante*12,Vitrina*9,Estante de libros*9,Vitrina con trofeo*10,Vitrina con platos*10,Armario*10,Estante vacío*8,Estante de pociones*10,Secreter*9,Estante*8,Librero*9,Pociones*9,Tocador*8,Cajonera*6,Cajonera con adorno*6,Cajonera con flor*6,Cofre dorado*8*2,Cofre de hierro*6*4,Baúl claro*7,Baúl*7,Arcón verde*7,Cajas apiladas*6,Caja grande*4,Caja*3,Aparador*12,Aparador largo*12,Repisa de cocina*14,Mesa de cráneos*10*4',
    'Escudos*6*2,Armas*6*2,Repisa de frascos*6,Repisa de pociones*6,Retrato*3,Cuadro*3,Retrato chico*2,Cortina abierta*3,Cortina*3,Cortina angosta*3,Postigos*3,Reloj de pared*4,Reloj de péndulo*4,Escudo de madera*4,Escudo con pluma*4,Notas*1,Muchas notas*1,Mapa*2,Espejo*3*0*1,Planta colgante*2,Hojas colgantes*2,Banderines*2,Tapiz grande*8',
    'Maceta*2*2,Jarrón*0*3,Maceta roja*1*2,Maceta azul*1*2,Estatua alada*0*12,Estatua de ídolo*0*10,Gárgola*0*12,Busto*0*10,Busto doble*0*10,Tótem rojo*0*10,Tótem de madera*10,Estatua de serpiente*0*12,Estatua de hielo*0*8*1,Ángel de piedra*0*20,Urna*0*6,Maniquí marrón*6,Maniquí dorado*6,Maniquí blanco*6,Perchero con armas*8*2,Puesto de armadura*8*6,Telescopio*6*2*1,Bola de cristal*4*0*1,Reloj de pie*10',
    'Alfombra roja*6,Alfombra beige*6,Alfombra marrón*6,Alfombra gris*6,Alfombra rosada*6,Alfombra azul*12,Alfombra real*9,Alfombra redonda*6',
    'Vela*1,Mesita con vela*5,,Farol*0*5*2,Poste con fuego*4*2,Fogata*6*4,Chimenea*2*14,,Brasero claro*0*8,Brasero gris*0*8,Brasero de piedra*0*8,Brasero rojizo*0*8,Brasero oscuro*0*8,Cristal azul*0*0*2,Cristal verde*0*0*2,Cristal rojo*0*0*2,Seta azul*2*0*1,Seta morada*2*0*1,,,,Farolillos*3,,'
  ];
  const mesa = new Set('1_2,1_6,1_7,1_8,1_9,1_13,3_13,3_24,3_25,0_11'.split(',')), chico = new Set('7_0,5_2,5_3,5_1,2_8,2_9,2_10,7_13,7_14,7_15'.split(',')), luz = { '7_0': [34, 'calida'], '7_1': [46, 'calida'], '7_3': [62, 'calida'], '7_4': [58, 'fuego'], '7_5': [96, 'fuego'], '7_6': [84, 'fuego'], '2_1': [50, 'fuego'], '2_3': [56, 'fuego'], '7_13': [34, 'azul'], '7_14': [34, 'verde'], '7_15': [34, 'roja'], '7_16': [40, 'verde'], '7_17': [40, 'morada'], '7_21': [44, 'calida'], '5_21': [26, 'azul'], '1_12': [26, 'azul'], '2_14': [44, 'verde'] };
  for (let i = 8; i < 13; i++) luz['7_' + i] = [70, 'fuego'];
  N.forEach((l, g) => l.split(',').forEach((t, i) => {
    if (!t) return; const [n, m = 0, p = 0, c = 0] = t.split('*'), q = g + '_' + i, d = AL['f' + q], pared = g === 4 || q === '7_21', tapete = g === 6, M = { k: q, n, g, d: 'f' + q, pw: d[2], ph: d[3], w: Math.max(1, Math.ceil((d[2] - 3) / 16)), f: tapete ? Math.round(d[3] / 16) : (g < 2 && d[3] >= 23) ? 2 : 1, cuesta: {} };
    if (+m) M.cuesta.madera = +m; if (+p) M.cuesta.piedra = +p; if (+c) M.cuesta.cristal = +c; if (pared) M.pared = 1; if (tapete) M.tapete = 1; if (mesa.has(q)) M.mesa = 1; if (chico.has(q)) M.chico = 1; if (luz[q]) M.luz = luz[q]; if (AL_TELA['f' + q]) M.tela = 1; MUEBLES[q] = M;
  }));
}
// piezas únicas: no se construyen, salen de las ruinas enterradas. Cada una «cuesta» su propia pieza, así se pone, se quita y se deshace como un mueble más
const TESOROS = {}; GRUPOS.push('Tesoros'); 'Rata sagrada|Caballero de piedra|Ídolo de la fuente|Guardia de bronce|Anciano de piedra|Obelisco de sangre|Altar del silencio|Guerrero de oro'.split('|').forEach((n, i) => { const k = '8_' + i, d = AL['f' + k]; TESOROS[k] = MUEBLES[k] = { k, n, g: 8, d: 'f' + k, pw: d[2], ph: d[3], w: Math.max(1, Math.ceil((d[2] - 3) / 16)), f: 1, cuesta: { [k]: 1 }, unica: 1 }; }); MUEBLES['8_2'].luz = [40, 'azul']; MUEBLES['8_5'].luz = [44, 'roja']; MUEBLES['8_6'].luz = [60, 'calida'];
// reliquias de la mina: piezas únicas de las cavernas, que alumban un poco
const RELIQUIAS = {}; 'Gema violeta|Gema de sangre|Gema verde|Gema de hielo|Orbe de fuego|Cubo antiguo'.split('|').forEach((n, i) => { const k = '10_' + i, d = AL['f' + k]; RELIQUIAS[k] = MUEBLES[k] = { k, n, g: 10, d: 'f' + k, pw: d[2], ph: d[3], w: 1, f: 1, cuesta: { [k]: 1 }, unica: 1, luz: [14, ['morada', 'roja', 'verde', 'azul', 'fuego', 'fuego'][i]] }; });
// piezas del Pase: se reciben hechas (da: cuántas) y se ponen como un mueble más. cu: cuadros de su animación
const DEL_PASE = {}; [['barriles', 'Barriles', 2, 4], ['desague', 'Desagüe', 1, 7, 4], ['antorchas', 'Antorcha de pared', 4, 13, 3], ['fuente', 'Fuente de piedra', 1, 18, 6]].forEach(([id, n, da, nivel, cu], i) => { const k = '11_' + i, d = AL['f' + k]; DEL_PASE[k] = MUEBLES[k] = { k, id, n, g: 11, d: 'f' + k, pw: d[2], ph: d[3], w: Math.max(1, Math.ceil((d[2] - 3) / 16)), f: 1, cuesta: { [k]: 1 }, unica: 1, da, nivel, cu, ...(i === 1 || i === 2 ? { pared: 1 } : {}) }; }); MUEBLES['11_2'].luz = [70, 'fuego'];
// incubadoras: como los tesoros, cada una es única. La primera se gana al cerrar el primer cuarto; las demás se compran (NUM_C.inc)
const INCUBADORAS = {}; GRUPOS.push('Incubadoras', 'Reliquias', 'Pase'); 'Incubadora gris|Incubadora rojiza|Incubadora azul|Incubadora dorada'.split('|').forEach((n, i) => { const k = '9_' + i, d = AL['f' + k]; INCUBADORAS[k] = MUEBLES[k] = { k, n, g: 9, d: 'f' + k, pw: d[2], ph: d[3], w: 2, f: 1, cuesta: { [k]: 1 }, unica: 1, inc: 1 }; });
// con cuáles se empieza; el resto se abre al subir de nivel, cinco por nivel y en este orden de tamaño y rareza
const DE_INICIO = '2_14,0_3,0_4,0_10,0_11,0_12,0_13,0_15,0_16,1_7,1_13,1_6,2_3,2_11,2_12,3_9,3_10,3_13,3_19,3_23,4_4,4_5,4_7,4_21,5_0,5_2,6_7,6_1,7_0,7_3,7_5,7_4'.split(','), POR_NIVEL = 5;
const ORDEN_MUEBLES = [...DE_INICIO, ...Object.values(MUEBLES).filter(m => !m.unica && !DE_INICIO.includes(m.k)).sort((a, b) => a.pw * a.ph - b.pw * b.ph).map(m => m.k)];
const pideNivel = k => Math.max(1, 1 + Math.ceil((ORDEN_MUEBLES.indexOf(k) + 1 - DE_INICIO.length) / POR_NIVEL));

/* ---------- plantas ----------
   g_i es su dibujo en el atlas. h: horas, semilla: precio (0 gratis, -1 no se vende), da: rocío al venderla, cuando: '' siempre, 'dia' o 'noche' (solo importa al sembrar) */
const PLANTAS = {};
{
  const P = (g, l) => l.split('|').forEach((t, i) => { const [n, h, s, da, cu = '', luz] = t.split(','); if (n) PLANTAS[g + '_' + i] = { k: g + '_' + i, g, n, h: +h, semilla: +s, da: +da, cuando: { d: 'dia', n: 'noche' }[cu] || '', luz: luz || '' }; });
  P(0, 'Bayas,.34,0,1,d|Trigo,1,1,3|Tomate,2,2,5|Col,3,2,6|Mazorca,4,3,8|Calabacín,5,3,9|Zarzamora,6,4,11|Raíz de tierra,2,2,5');
  P(1, 'Hierba solar,8,3,12,d|Casquete de hielo,8,3,13,n|Cardo veloz,1,2,4|Margarita,4,2,7|Tulipán,5,3,9|Amapola,6,3,10|Violeta,6,3,10,n|Loto rosa,10,5,16');
  P(2, 'Flor de fuego,2,2,5,n,fuego|Hongo azul,3,3,6,n,verde|Hongo morado,3,3,6,n,morada|Flor sol,8,-1,15,d,calida|Farolillo,5,4,9,,calida|Flor de mar,6,4,10,,azul|Loto dorado,10,-1,20,,calida|Junco brillo,4,3,7,,verde');
  P(3, 'Tormenta,5,3,8|Musgo lila,4,3,7,n|Rosa real,8,4,13|Hoja ida,5,3,8|Flor ciega,4,3,7|Piedra viva,3,3,6|Flor de ojos,6,4,10|Menta,3,2,5');
  P(4, 'Rojo,4,3,5|Naranja,4,3,5|Amarillo,4,3,5|Verde,4,3,5|Celeste,4,3,5|Azul,4,3,5|Morado,4,3,5|Blanco,4,3,5'); for (let i = 0; i < 8; i++) PLANTAS['4_' + i].tinte = i, PLANTAS['4_' + i].n = 'Flor de tinte ' + COLORES[i][0].toLowerCase();
  P(5, 'Flor estelar,8,-1,30,n,azul|Flor reloj,6,-1,18|Flor ojo,6,-1,18|Cristalera,8,-1,12,,morada|Carnívora,7,-1,20|Rosa veneno,8,-1,22|Coral,6,-1,20|Hielo vivo,8,-1,24,,azul');
}
const G_PLANTAS = { 0: 'Comida', 1: 'Venta', 2: 'Luz', 3: 'Pociones', 4: 'Tintes', 5: 'Raras' };
// semillas poco a poco: en qué nivel empieza a venderse cada una (las que no están, desde el primero)
const SEM_NIVEL = {}; '0_2,1_1,1_3,2_1|0_3,3_4,3_5,4_0,4_2,4_5|0_4,1_4,2_2,2_4,3_1|0_5,1_5,2_7,3_0,4_1,4_3|0_6,1_6,3_2,4_4,4_6,4_7|2_5,3_3,3_7|1_7,3_6'.split('|').forEach((l, i) => l.split(',').forEach(k => SEM_NIVEL[k] = i + 2));
// cruces: dos plantas distintas sembradas pegadas (también en diagonal). Al cosechar una con la otra a medio crecer o más, a veces sale la semilla de la nueva. No se venden: solo salen así
const CRUCES = { '2_3': ['2_0', '1_0'], '5_3': ['1_1', '3_1'], '5_0': ['3_2', '3_4'], '5_1': ['1_2', '3_6'], '5_2': ['3_6', '1_5'], '5_4': ['0_6', '3_7'], '5_5': ['3_2', '3_0'], '5_7': ['1_1', '2_7'], '5_6': ['1_7', '2_5'], '2_6': ['1_7', '2_4'] };
const NUM_H = { cruce: .25, cruceSuerte: .5, cruceFijo: 5, oro: .05, oroSuerte: .15, vale: 3, doble: .25, doble2: .6, reloj: .75, premio: [50, 50, 50, 50, 50, 150] };   // cruceFijo: a la quinta sale seguro. oro: suerte de que una planta nazca dorada; vale: cuántas veces más se paga
const GRACIA = { '5_1': 'Lo que siembras pegado a ella crece un 25 % más rápido.', '5_3': 'Cada cosecha da 1 de cristal.', '5_4': 'Cuida a sus vecinas: dan doble cosecha más a menudo.' };
// pociones: solo sirven en el refugio. r: recetas posibles, cualquiera vale. s: segundos que dura (solo corren dentro del refugio)
const POCIONES = {
  crecer: { n: 'Poción de crecimiento', c: '#4fd06a', d: 'A las plantas de tu alrededor les falta la mitad de tiempo.', r: [{ '1_0': 2, hongo: 1 }, { '3_5': 2 }] },
  lluvia: { n: 'Poción de lluvia', c: '#5a9cff', d: 'Llueve: riega todo tu huerto de una vez.', r: [{ '3_0': 2 }] },
  luz: { n: 'Poción de luz', c: '#ffd84a', d: 'Brillas en la noche durante 30 minutos, sin antorcha.', s: 1800, r: [{ '2_0': 2 }, { '3_4': 2 }] },
  fuerza: { n: 'Poción de fuerza', c: '#ff5a44', d: 'Cada golpe vale por dos durante 10 minutos.', s: 600, r: [{ '0_7': 2, hongo: 1 }, { '3_1': 2 }] },
  suerte: { n: 'Poción de suerte', c: '#ff6ad0', d: 'Durante 15 minutos: más cosechas dobles, más cruces y más plantas doradas.', s: 900, r: [{ '5_0': 1, cristal: 1 }, { '3_2': 3, cristal: 1 }] },
  volver: { n: 'Poción de regreso', c: '#a06aff', d: 'Te lleva al campamento donde empezaste.', r: [{ '3_3': 2 }] },
  cruces: { n: 'Poción de cruces', c: '#8affd8', d: 'El próximo cruce que coseches sale seguro.', r: [{ '5_5': 1, '3_2': 1 }] },
  ver: { n: 'Poción de mirada', c: '#5ae0ff', d: 'Te enseña qué criatura hay en cada uno de tus huevos, y de qué color.', r: [{ '3_6': 2 }] },
  calma: { n: 'Poción de calma', c: '#ffa04a', d: 'En tu próxima doma la flecha gira un 25 % más lento.', r: [{ '3_7': 2 }] }
}, HONGOS = ['2_1', '2_2'];
const ARBOLES = { roble: 'Roble', pino: 'Pino', otono: 'Otoño', nevado: 'Nevado' };

/* ---------- mascotas ----------
   Las especies están en mascotas.js. Aquí, lo que cuesta y dura cada cosa.
   RAREZAS: h horas del huevo; ac aciertos para domesticar; s segundos de la primera vuelta; z ancho de la zona en grados, de la primera a la última; b bayas que cuesta cada fallo */
const RAREZAS = [{ n: 'Común', c: '#7ece6e', h: 16, ac: 3, s: 2.4, z: [70, 70], b: 1 }, { n: 'Rara', c: '#60a8f0', h: 24, ac: 5, s: 2, z: [55, 55], b: 2 }, { n: 'Épica', c: '#bc78f0', h: 36, ac: 7, s: 1.6, z: [45, 35], b: 3 }, { n: 'Legendaria', c: '#ffc446', h: 48, ac: 10, s: 1.4, z: [40, 25], b: 5 }];
const NUM_C = {
  cabe: 10, cabeCasa: 20, casa: 30,                          // cuántas mascotas caben, cuántas con casa grande, y desde cuántas casillas bajo techo lo es
  huevo: 250, suerte: [.7, .24, .05, .01], color: [.78, .18, .04],   // huevo sorpresa: precio y suerte de cada rareza; suerte de color normal, raro y dorado
  inc: [0, 1500, 3500, 6000], cuarto: 4,                     // precio de la 1.ª a la 4.ª incubadora; casillas por dentro del primer cuarto para ganar la primera
  frota: 6, frotaMax: 180,                                   // minutos que adelanta cada segundo de frotar y tope por huevo y día
  salvaje: [.25, .05], sale: 40, bayas: 3, fallos: 3, fuera: 4,   // suerte al día de salvaje común y raro; segundos dentro hasta que aparece; con cuántas bayas sale seguro el primero; fallos antes de huir; cuántas mascotas pueden andar sueltas a la vez (las demás descansan guardadas)
  acelera: 1.05, dorada: 1.4, calma: 1.25,                   // cada acierto acelera; la baya dorada agranda la zona; la poción de calma alarga la vuelta
  mimo: 2, mimoMax: 20, baya: 4, bayaMax: 8, regalo: [4, 8], regaloSemilla: .25, fogata: 3
};
// vínculo: puntos para cada nivel y qué gana
const LAZOS = [{ n: 'Recién llegada', p: 0 }, { n: 'Conocida', p: 15, da: 'Ya puede seguirte' }, { n: 'Amiga', p: 45, da: 'Salta al verte' }, { n: 'Buena amiga', p: 90, da: 'Viene sola cuando andas cerca' }, { n: 'Mejor amiga', p: 160, da: 'Su regalo vale el doble' }, { n: 'Inseparable', p: 260, da: 'Suelta corazones dorados' }];

/* ---------- el día a día: tareas del tablón, sucesos y ruinas ----------
   n: cuánto pide según sea fácil, mediana o larga. Aldea.cabeTarea dice si hoy se puede cumplir */
const TAREAS = {
  limpia: { t: n => `Limpia ${n} cosas del terreno`, n: [8, 14, 22], i: 'i_hoz' }, tala: { t: n => `Tala ${n} árboles`, n: [2, 3, 4], i: 'i_hacha' }, pica: { t: n => `Rompe ${n} piedras`, n: [3, 5, 8], i: 'i_pico' },
  siembra: { t: n => `Siembra ${n} semillas`, n: [3, 6, 9], i: 'q0_0_s' }, riega: { t: n => `Riega ${n} plantas`, n: [3, 5, 8], i: 'q0_2_1' }, cosecha: { t: n => `Cosecha ${n} plantas`, n: [3, 5, 8], i: 'q0_2_3' },
  vende: { t: n => `Gana ${n} de rocío vendiendo cosecha`, n: [12, 25, 45], i: 'caja' }, pocion: { t: n => n > 1 ? `Prepara ${n} pociones` : 'Prepara una poción', n: [1, 1, 2], i: 'po_crecer' }, mima: { t: n => n > 1 ? `Acaricia ${n} veces a tus criaturas` : 'Acaricia a una criatura', n: [1, 2, 4], i: 'f4_4' },
  decora: { t: n => n > 1 ? `Coloca ${n} muebles` : 'Coloca un mueble', n: [1, 2, 3], i: 'f0_15' }, juega: { t: n => n > 1 ? `Juega ${n} partidas` : 'Juega una partida', n: [1, 1, 2], i: 'pb6' }
};
const NUM_D = {
  premio: [10, 15, 25], cofreDia: 30,                                            // rocío de cada tarea, y el del premio por hacer las tres (además, 1 de cristal y una semilla)
  primero: 25, cada: [6, 11], lluvia: 70, maxCofres: 3, maxHongos: 6, hongoH: 20,   // sucesos: segundos hasta el primero del día, minutos entre uno y otro (solo corren dentro), segundos de lluvia, cofres por día, hongos a la vez y horas que duran
  cofre: [15, 30], cofreCristal: .35, cofreEstelar: .2,                          // cofre enterrado: rocío, suerte de cristal y de que la semilla sea de Flor estelar
  ruinas: [2, 4, 6, 8, 10, 13, 16, 20]                                            // en qué nivel asoma cada ruina
};

// lo que costaba cada cosa del refugio de antes, para devolverlo entero
const ANTES = { cama: 40, cama2: 40, libros: 30, pociones: 40, reloj: 45, tocador: 30, sofa: 45, comedor: 45, mesa: 30, silla: 20, mesita: 15, cojin: 15, horno: 60, farol: 30, bola: 70, setaA: 35, setaM: 35, cofre: 45, telescopio: 55, maceton: 15, arbol: 20, barril: 15, saco: 10 }, ANTES_S = { madera: 25, clara: 40, musgo: 40, piedra: 30, azul: 60, roja: 80 }, ANTES_P = { calabozo: 30, gris: 45, rosada: 60, jardin: 90, oro: 150 }, ANTES_T = { rosa: 30, roja: 40 };

const Aldea = (() => {
  const CL = 'relics.refugio', DE_PRUEBA = ['nuevo', 'limpio', 'rico'].some(k => PRUEBA.has(k)), lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, W = 64, H = 44, HT = 88, CIELO = 5, HORA = 36e5, VEL = PRUEBA.has('rapido') ? 600 : 1; let S = null, R = null, t = 0, piso = null;
  const id = (x, y) => y * W + x, xy = i => [i % W, Math.floor(i / W)], enGruta = (x, y) => { const m = GRUTA.medio[y - GRUTA.y]; return m != null && Math.abs(x - GRUTA.x) <= m; }, dentro = (x, y) => y >= ANTRO ? !!piso && piso.cel.has(id(x, y)) : y >= GRUTA.y ? enGruta(x, y) : x > 0 && y >= CIELO && x < W - 1 && y < H - 1;
  const PUERTAS = ['bots', 'casual', 'ranked'].map((k, i) => ({ k, x: GRUTA.x + (i - 1) * GRUTA.paso, y: GRUTA.y })), puertaDe = i => PUERTAS.find(p => Math.abs(i % W - p.x) <= 1 && Math.floor(i / W) === p.y);
  /* ---------- la cueva de las partidas: está en el mismo mapa, unas filas más abajo del terreno, y se entra por la boca del acantilado ----------
     Sucia al empezar: rocas, telarañas, huesos y algún cristal. Siempre queda libre el paso desde la boca hasta las tres puertas */
  function ensucia() {
    const r = dado(S.semilla + 505), paso = new Set(), G = GRUTA; for (let y = G.y; y < G.y + G.medio.length; y++) for (let a = -1; a <= 1; a++) paso.add(id(G.x + (y > G.y + 4 ? 0 : a), y)); for (let x = G.x - G.paso; x <= G.x + G.paso; x++) paso.add(id(x, G.y + 2 + (Math.abs(x - G.x) > 2 ? 0 : 1))); for (const p of PUERTAS) for (let y = 0; y < 3; y++) paso.add(id(p.x, p.y + y));
    for (let y = G.y; y < G.y + 8; y++) for (let x = G.x - G.medio[y - G.y]; x <= G.x + G.medio[y - G.y]; x++) { const i = id(x, y), q = r(), borde = G.medio[y - G.y] - Math.abs(x - G.x) < 2 || y === G.y; if (paso.has(i) || puertaDe(i)) continue; const k = q < (borde ? .3 : .17) ? 'piedra' : q < (borde ? .44 : .2) ? 'tela' : q < .5 ? 'hueso' : q < .56 ? 'arbusto' : q < .6 ? 'geoda' : ''; if (!k || (k === 'hueso' && r() < .6)) continue; S.obj[i] = { k, v: k === 'piedra' ? [0, 1, 1, 3][r() * 4 | 0] : k === 'arbusto' ? [0, 1, 2, 5][r() * 4 | 0] : k === 'tela' ? r() * 4 | 0 : k === 'geoda' ? 0 : r() * 2 | 0, h: NUM.golpes[k] }; }
    S.gruta = 1;
  }
  const grutaSucia = () => { let n = 0; for (const i in S.obj) if (i >= W * GRUTA.y) n++; return n; };
  const dado = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  /* En la web manda la hora de internet, no la del aparato (adelantar el reloj no hace crecer nada). Desde ahí se cuenta con performance.now(), que no se puede mover.
     Sin conexión el tiempo sigue desde lo último guardado. En local vale el reloj del aparato (así corren las pruebas); ?hora=1 obliga a pedirla */
  const DE_RED = EN_WEB || PRUEBA.has('hora'); let reloj = null, ancla = null;
  const ahora = () => { if (reloj) return reloj.h + performance.now() - reloj.p; if (!DE_RED) return Math.max(Date.now(), S ? S.ts : 0); return ancla ? ancla.h + performance.now() - ancla.p : Date.now(); };
  async function pide() {
    try { const f = window.parent !== window && parent.rpcCuenta; if (f) { const h = +await f('relics_ahora', {}); if (h > 16e11) return h; } } catch { /* sin cuenta o la base aún no la tiene */ }
    const r = await fetch('version.json?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' }), h = Date.parse(r.headers.get('date')); return h ? h + (+r.headers.get('age') || 0) * 1000 : 0;
  }
  async function hora() { if (!DE_RED) return; try { const h = await Promise.race([pide(), new Promise(r => setTimeout(r, 5000, 0))]); if (h) reloj = { h, p: performance.now() }; } catch { /* sin internet */ } }
  if (DE_RED) document.addEventListener('visibilitychange', () => { if (!document.hidden) hora(); });
  // con la hora de verdad, nada puede haber empezado en el futuro (quedaba así si se adelantó el reloj)
  function alDia() {
    if (!reloj) return; const a = ahora(), tope = (o, k) => { if (o && o[k] > a + 3e5) o[k] = a; };
    tope(S, 'ts'); tope(S, 'tPasto'); for (const k in S.inc || {}) tope(S.inc[k], 'ini'); for (const i in S.huerto || {}) tope((S.huerto[i] || {}).p, 'ini'); for (const i in S.obj || {}) tope(S.obj[i], 'ini'); for (const b of R.bichos) { tope(b, 'comio'); tope(b, 'ta'); }
  }

  /* ---------- terreno al empezar: sale de la semilla de cada jugador ---------- */
  function terreno(semilla) {
    const r = dado(semilla), en = (a, b) => a + Math.floor(r() * (b - a + 1)), C = en(18, 42), cueva = 7, mina = 55, inicio = [C < 30 ? en(34, 40) : en(20, 26), 20], o = {}, agua = {}, hay = (x, y) => o[id(x, y)];
    for (let y = CIELO; y < CIELO + 4; y++) for (let x = C - 4; x <= C + 4; x++) if (((x - C) / 3.6) ** 2 + ((y - CIELO + .3) / 2.9) ** 2 < 1) agua[id(x, y)] = 2;   // 2: la poza de la cascada, no se tapa
    const libre = (x, y, d = 0) => dentro(x, y) && !hay(x, y) && !agua[id(x, y)] && Math.hypot(x - inicio[0], y - inicio[1]) > 2.3 && !(y < CIELO + 3 && (Math.abs(x - cueva) < 3 || Math.abs(x - mina) < 4)) && (!d || ![-1, 0, 1].some(a => [-1, 0, 1].some(b => (hay(x + a, y + b) || {}).k === 'seco')));
    const echa = (k, n, v, d) => { for (let i = 0, q = 0; i < n && q < n * 30; q++) { const x = en(1, W - 2), y = en(CIELO + 1, H - 2); if (libre(x, y, d)) { o[id(x, y)] = { k, v: en(0, v - 1), h: NUM.golpes[k] }; i++; } } };
    echa('seco', 52, 2, 1); echa('piedra', 88, 4); echa('arbusto', 60, 6); echa('mata', 190, 4); echa('tela', 44, 4);
    for (let x = mina - 2; x <= mina + 2; x++) for (let y = CIELO; y < CIELO + 2; y++) o[id(x, y)] = { k: 'derrumbe', v: (x + y) % 3, h: 0 };
    o[id(cueva - 1, CIELO)] = { k: 'tela', v: 1, h: 3 }; o[id(cueva, CIELO)] = { k: 'tela', v: 3, h: 3 }; o[id(cueva + 1, CIELO)] = { k: 'tela', v: 0, h: 3 };
    return { C, cueva, mina, inicio, o, agua };
  }
  function nuevo() {
    const semilla = Math.floor(Math.random() * 2 ** 31), T = terreno(semilla);
    S = { v: 2, ts: Date.now(), semilla, C: T.C, cueva: T.cueva, mina: T.mina, x: T.inicio[0], y: T.inicio[1], rocio: 30, mat: { madera: 0, piedra: 0, cristal: 0, tierra: 0 }, herr: { hacha: 0, hoz: 0, pico: 0 }, xp: 0, total: Object.values(T.o).filter(q => q.k !== 'derrumbe').length, obj: T.o, derr: NUM.golpes.derrumbe, agua: T.agua, pasto: {}, suelo: {}, muro: {}, techo: {}, camino: {}, mue: [], huerto: {}, sem: { '0_0': 6 }, bolsa: {}, tintes: {}, bichos: [], ant: NUM.minutosAntorcha * 60, prende: 1, caja: null };
    traeDeAntes();
  }
  // criaturas y rocío se conservan; lo gastado en muebles, suelos, paredes y alfombras vuelve entero en rocío
  function traeDeAntes() {
    const v = R, suma = (l, T) => (l || []).reduce((a, k) => a + (T[k] || 0), 0);
    const vuelve = Object.entries(v.tengo || {}).reduce((a, [k, n]) => a + (ANTES[k] || 0) * n, 0) + suma(v.suelos, ANTES_S) + suma(v.paredes, ANTES_P) + suma(v.tapetes, ANTES_T); S.rocio += Math.max(0, Math.floor(+v.rocio || 0)) + vuelve; misBichos(); S.devuelto = vuelve; S.trajo = S.bichos.length;
  }
  // R.bichos es la lista de verdad: la que leen la fogata, las reliquias y la cuenta. Aquí son los mismos objetos, sin los de especies que este juego no conozca
  const misBichos = () => { for (const b of R.bichos) if (b) { b.v = [1, 2].includes(b.v) ? b.v : 0; b.n = String(b.n || '').slice(0, 16); b.lazo = +b.lazo || 0; if (!(Array.isArray(b.z) && b.z.length === 3 && b.z.every(Number.isInteger))) delete b.z; } S.bichos = R.bichos.filter(b => b && Object.hasOwn(MASCOTAS, b.id)); };
  // lo mínimo que esperan las partidas, los premios y el menú de un refugio guardado
  const cartera = () => ({ v: 1, ts: Date.now(), rocio: 0, base: 0, bayas: 0, semillas: {}, macetas: [], nido: { c: 0, f: 0, h: null }, bichos: [], objetos: [], tengo: {}, suelo: 'tierra', suelos: ['tierra'], pared: 'rota', paredes: ['rota'], tapete: 'nada', tapetes: ['nada'], album: {}, sucio: [], limpiar: 0, gotas: [], tg: Date.now(), inicio: [], reliquias: [null, null, null, null], n: 1 });
  // los muebles de antes ya se pagaron: se guarda la copia y se vacían, para no devolverlos dos veces. devuelve: lo que el servidor todavía tiene que reconocer
  function muda() { if (!DE_PRUEBA && localStorage.getItem(CL) && !localStorage.getItem('relics.refugio.antes')) localStorage.setItem('relics.refugio.antes', localStorage.getItem(CL)); if (S.devuelto) R.devuelve = S.devuelto; const c = cartera(); for (const k of ['tengo', 'objetos', 'suelo', 'suelos', 'pared', 'paredes', 'tapete', 'tapetes', 'sucio', 'gotas', 'limpiar']) R[k] = c[k]; }
  // las semillas y bayas que dan las partidas (o que quedaban del huerto de antes) pasan a las de ahora
  const SEM_DE = { sol: '1_0', fuego: '2_0', hielo: '1_1', tormenta: '2_7', real: '1_7', estrella: '5_0' };
  function recoge() { const da = (k, n) => { if (SEM_DE[k] && n > 0) S.sem[SEM_DE[k]] = (S.sem[SEM_DE[k]] || 0) + Math.floor(n); }; for (const k in R.semillas || {}) da(k, +R.semillas[k]); for (const m of R.macetas || []) if (m && m.p) { da(m.p.k, 1); m.p = null; } if (R.bayas > 0) S.bolsa['0_0'] = (S.bolsa['0_0'] || 0) + Math.floor(R.bayas); R.semillas = {}; R.bayas = 0;
    // huevos ganados en partidas, y el que se estaba incubando en el refugio de antes: conserva su criatura y lo que llevaba
    for (let n = Math.min(99, Math.floor(+R.huevos || 0)); n > 0; n--) daHuevo(); R.huevos = 0; const h = R.nido && R.nido.h; if (h) { R.nido.h = null; if (Object.hasOwn(MASCOTAS, h.id)) S.hue.push({ id: h.id, v: h.v | 0, a: Math.max(0, Math.min(1, (ahora() - h.ini) / h.dur)) || 0 }); } }
  function abre() {
    R = VISITA ? JSON.parse(JSON.stringify(VISITA.refugio)) : lee(CL); if (!R || R.v !== 1 || !Array.isArray(R.bichos)) R = cartera(); const ya = !!R.aldea; S = PRUEBA.has('nuevo') || PRUEBA.has('limpio') ? null : R.aldea || lee('relics.aldea'); if (ya && S) S.rocio = Math.max(0, Math.floor(+R.rocio || 0)); if (S && S.v === 1) { S.v = 2; S.pasto = {}; delete S.vivo; } const es = !S || S.v !== 2; if (es) nuevo(); { const t = [...(S.mue || []), ...(S.aparte || [])].filter(Boolean); S.mue = t.filter(m => MUEBLES[m.k]); S.aparte = t.filter(m => !MUEBLES[m.k]); }   /* un mueble de una versión más nueva no tumba el refugio: espera aparte hasta que exista */ S.hue = S.hue || []; S.inc = S.inc || {}; if (!ya && !VISITA) muda(); misBichos(); if (!VISITA) recoge(); if (S.x0 == null) { const z = es ? [S.x, S.y] : terreno(S.semilla).inicio; S.x0 = z[0]; S.y0 = z[1]; } ponFijos(); if (!S.gruta) ensucia(); if (!S.tPasto) S.tPasto = ahora(); if (!S.alb) { S.alb = {}; for (const k in S.bolsa) S.alb[k] = { n: S.bolsa[k] }; } for (const k of ['oro', 'poc', 'ef', 'cru', 'int', 'albP', 'tes', 'rui', 'suc', 'sal']) S[k] = S[k] || {}; if (!S.min || !S.min.r) S.min = { top: 0, r: {} }; if (!DE_PRUEBA && !VISITA) premiosPase(); miraFuera(); if (S.y >= ANTRO) { S.x = S.mina; S.y = CIELO + 2; } extiende();
    if (PRUEBA.has('limpio')) { const q = dado(S.semilla + 9); for (const i in S.obj) { const k = S.obj[i].k; if (k === 'seco' && q() < .5) S.obj[i] = { k: 'arbol', v: q() < .6 ? 'roble' : 'pino', h: 15 }; else if (!['derrumbe', 'cofre', 'ruina', 'hongo'].includes(k)) delete S.obj[i]; } if (!PRUEBA.has('tierra')) { const [a, b] = [S.x, S.y], z = dado(S.semilla + 3); for (let y = CIELO; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (Math.hypot(x - a, (y - b) * 1.3) < 11 + z() * 2.5) S.pasto[id(x, y)] = 1; } S.xp = 1000; }
    if (PRUEBA.has('rico') || PRUEBA.has('limpio')) { S.rocio = 3000; Object.assign(S.mat, { madera: 900, piedra: 900, cristal: 60, tierra: 60 }); for (const k in PLANTAS) S.sem[k] = 8; for (let i = 0; i < 8; i++) S.tintes[i] = 9; for (const k in PLANTAS) S.bolsa[k] = S.bolsa[k] || 6; S.oro['0_0'] = 3; for (let i = 0; i < 4; i++) if (!S.tes['9_' + i]) { S.tes['9_' + i] = 1; S.mat['9_' + i] = 1; } if (!S.hue.length) for (const k of ['m-conejo', 'm-ciervo', 'm-calabaza', 'm-dragon-fuego']) S.hue.push({ id: k, v: 0, a: 0 }); if (!S.bichos.length) ['rata-albina', 'cangrejo', 'murcielago', 'slime', 'gnoll-explorador'].forEach((k, i) => suma(k, i % 3)); }
    ancla = { h: S.ts || Date.now(), p: performance.now() }; alDia(); tareasDeHoy(); guarda(); return es;
  }
  const guarda = () => { clearTimeout(t); t = 0; if (VISITA) return; S.ts = R.ts = ahora(); R.rocio = S.rocio; R.aldea = S; try { localStorage.setItem(DE_PRUEBA ? 'relics.prueba' : CL, JSON.stringify(R)); } catch { /* lleno o privado: se juega igual */ } }, luego = () => { if (!t) t = setTimeout(guarda, 900); };

  /* ---------- mascotas: huevos, incubadoras y vínculo. Cuándo sale un salvaje y cómo se domestica está en aldea-mascotas.js ---------- */
  // sueltas por el terreno: como mucho NUM_C.fuera. La primera vez salen las que te seguían y las de más vínculo
  function miraFuera() { const hay = u => R.bichos.some(b => b && b.u === u); if (!Array.isArray(S.fuera)) S.fuera = [...S.bichos].sort((a, b) => (b.u === S.sigue) - (a.u === S.sigue) || (b.lazo || 0) - (a.lazo || 0)).map(b => b.u); S.fuera = [...new Set(S.fuera)].filter(hay).slice(0, NUM_C.fuera); if (S.sigue && !S.fuera.includes(S.sigue)) S.sigue = 0; }
  const estaFuera = b => S.fuera.includes(b.u), sacaB = b => { if (estaFuera(b)) return true; if (S.fuera.length >= NUM_C.fuera) return false; S.fuera.push(b.u); luego(); return true; }, guardaB = b => { S.fuera = S.fuera.filter(u => u !== b.u); if (S.sigue === b.u) S.sigue = 0; luego(); };
  const casaGrande = () => Object.keys(S.techo).length >= NUM_C.casa, tope_ = () => casaGrande() ? NUM_C.cabeCasa : NUM_C.cabe, sitioB = () => tope_() - R.bichos.length, deRareza = r => Object.values(MASCOTAS).filter(M => M.r === r && !M.pase).map(M => M.id);
  const saca_ = (l, q = Math.random()) => { let i = 0; for (; i < l.length - 1 && (q -= l[i]) > 0; i++); return i; };
  // un huevo nuevo a la bolsa. rz: rareza; si no se dice, se sortea
  function daHuevo(rz = saca_(NUM_C.suerte)) { const l = deRareza(rz), h = { id: l[Math.random() * l.length | 0], v: saca_(NUM_C.color), a: 0 }; S.hue.push(h); luego(); return h; }
  const compraHuevo = () => { if (S.rocio < NUM_C.huevo) return null; S.rocio -= NUM_C.huevo; const h = daHuevo(); guarda(); return h; };
  // premios del Pase para el refugio: se dan una sola vez, al entrar. S.pase guarda cuáles ya se dieron
  function premiosPase() {
    S.pase = S.pase || {}; const falta = (t, id) => !S.pase[id] && PaseDatos.tengo(t, id) && (S.pase[id] = 1); for (const M of Object.values(DEL_PASE)) if (falta('casa', M.id)) { S.tes[M.k] = M.da; S.mat[M.k] = (S.mat[M.k] || 0) + M.da; } falta('casa', 'obra');
    for (const id of ['rata-albina', 'mini-goo']) if (falta('mascota', id)) suma(id, 0);
  }
  const misInc = () => Object.keys(INCUBADORAS).filter(k => S.tes[k]), precioInc = () => NUM_C.inc[misInc().length], daInc = k => { S.tes[k] = 1; S.mat[k] = 1; guarda(); }, compraInc = k => { const p = precioInc(); if (!misInc().length || S.tes[k] || S.rocio < p) return false; S.rocio -= p; daInc(k); return true; };
  const puestaInc = k => S.mue.find(m => m.k === k), faltaH = q => Math.max(0, q.ini + q.dur - ahora()), listoH = q => faltaH(q) <= 0;
  function incuba(k, i) { const h = S.hue[i]; if (!h || S.inc[k] || !puestaInc(k)) return false; S.hue.splice(i, 1); const dur = RAREZAS[MASCOTAS[h.id].r].h * HORA / VEL; S.inc[k] = { id: h.id, v: h.v, ini: ahora() - dur * (h.a || 0), dur, ...(h.ve ? { ve: 1 } : {}) }; guarda(); return true; }
  // frotarlo lo adelanta, con un tope al día. Devuelve cuánto de ese tope va gastado, de 0 a 1
  const mimado = q => q.d === hoy() ? q.f / NUM_C.frotaMax : 0; function frota(k, seg) { const q = S.inc[k]; if (!q || listoH(q)) return 1; if (q.d !== hoy()) { q.d = hoy(); q.f = 0; } const m = Math.min(NUM_C.frota * seg, NUM_C.frotaMax - q.f); if (m > 0) { q.f += m; q.ini -= m * 6e4 / VEL; luego(); } return q.f / NUM_C.frotaMax; }
  // una mascota más: a la lista, al álbum y, si hay sitio, a la fogata del inicio
  function suma(id, v) { R.n = Math.max(R.n || 1, ...R.bichos.map(b => (b.u || 0) + 1)); const cl = id + ':' + v, b = { u: R.n++, id, v, n: MASCOTAS[id].n.slice(0, 16), lazo: 0, comio: ahora(), animo: 60, ta: ahora(), susto: 0, regalo: '' }; R.album = R.album || {}; const nueva = !R.album[cl]; if (nueva) R.album[cl] = ahora(); R.bichos.push(b); R.inicio = R.inicio || []; if (R.inicio.length < NUM_C.fogata) R.inicio.push(b.u); if (S.fuera && S.fuera.length < NUM_C.fuera) S.fuera.push(b.u); misBichos(); luego(); return { b, nueva }; }
  function nace(k) { const q = S.inc[k]; if (!q || !listoH(q) || sitioB() < 1) return null; const r = suma(q.id, q.v); delete S.inc[k]; S.xp += 15 + 10 * MASCOTAS[q.id].r; guarda(); return r; }
  // soltarla hace sitio; en el álbum se queda. La última no se va
  function sueltaB(b) { const i = R.bichos.indexOf(b); if (i < 0 || R.bichos.length < 2) return false; R.bichos.splice(i, 1); R.inicio = (R.inicio || []).filter(u => u !== b.u); R.reliquias = (R.reliquias || []).map(u => u === b.u ? null : u); guardaB(b); misBichos(); guarda(); return true; }
  const lazo = b => { let n = 0; while (LAZOS[n + 1] && b.lazo >= LAZOS[n + 1].p) n++; return n; }, deHoy = b => b.hoy && b.hoy.d === hoy() ? b.hoy : b.hoy = { d: hoy() };
  // c: 'mimo' o 'baya'. Devuelve { sumo, sube }: puntos ganados y si pasó de nivel
  function quiere(b, c) { const q = deHoy(b), n = Math.min(NUM_C[c], NUM_C[c + 'Max'] - (q[c] || 0)), a = lazo(b); if (n <= 0) return { sumo: 0 }; q[c] = (q[c] || 0) + n; b.lazo += n; luego(); return { sumo: n, sube: lazo(b) > a }; }
  // con la primera baya del día devuelve el favor
  function come(b) { if (!(S.bolsa['0_0'] > 0)) return null; const r = quiere(b, 'baya'); if (!r.sumo) return r; gastaBaya(1); if (b.regalo !== hoy()) { b.regalo = hoy(); if (Math.random() < NUM_C.regaloSemilla) r.semilla = semillaAzar(false); else S.rocio += r.rocio = NUM_C.regalo[lazo(b) >= 4 ? 1 : 0]; } luego(); return r; }
  const gastaBaya = (n, oro) => { const B = oro ? S.oro : S.bolsa; B['0_0'] = Math.max(0, (B['0_0'] || 0) - n); if (!B['0_0']) delete B['0_0']; luego(); };
  const enFogata = b => (R.inicio || []).includes(b.u), fogata = b => { const l = (R.inicio || []).filter(u => R.bichos.some(q => q.u === u)); if (l.includes(b.u)) R.inicio = l.filter(u => u !== b.u); else { if (l.length >= NUM_C.fogata) return false; R.inicio = [...l, b.u]; } guarda(); return true; };
  const apodo = (b, n) => { b.n = String(n).replace(/\s+/g, ' ').trim().slice(0, 16) || MASCOTAS[b.id].n.slice(0, 16); guarda(); };
  // el salvaje de hoy, si toca: lo deciden la semilla del terreno y el día, así recargar no cambia la suerte. El primero sale seguro en cuanto haya bayas
  function salvajeDeHoy() {
    const d = hoy(), q = PRUEBA.get('salvaje'); if (S.sal.d === d && (S.sal.k || S.sal.ya || S.sal1 || !((S.bolsa['0_0'] || 0) >= NUM_C.bayas)) && !(PRUEBA.has('salvaje') && !S.sal.ya && !S.sal.k)) return false;
    const r = dado(S.semilla + Math.floor(ahora() / 864e5) * 53 + 11), a = r(), seguro = !S.sal1 && (S.bolsa['0_0'] || 0) >= NUM_C.bayas, rz = a < NUM_C.salvaje[1] ? 1 : a < NUM_C.salvaje[0] + NUM_C.salvaje[1] || seguro || PRUEBA.has('salvaje') ? 0 : -1, l = rz < 0 ? [] : deRareza(rz), k = q && Object.hasOwn(MASCOTAS, q) ? q : l[r() * l.length | 0] || ''; S.sal = { d, k, v: k ? saca_(NUM_C.color, r()) : 0, i: null, f: 0 }; if (k) S.sal1 = 1; luego(); return true;
  }

  /* ---------- la mina ----------
     piso: { n, b ambiente, cel casillas con suelo, ini donde se aparece, sube y asc en la pared del fondo, esc escalera escondida, fijo adornos que estorban, hierba, rotas }.
     Rocas y agua se ponen en S.obj y S.agua sin que cuenten al recorrerlos ni se guarden (enumerable: false): solo existen mientras estás en el piso */
  const oculto = (T, i, v) => Object.defineProperty(T, i, { value: v, enumerable: false, configurable: true, writable: true }), local = i => i - MINA.y * W, rotas = n => S.min.r[n] = S.min.r[n] || [];
  function diaMina() { if (S.min.d === hoy()) return false; S.min = { d: hoy(), s: Math.random() * 2 ** 31 | 0, r: {}, top: S.min.top || 0 }; luego(); return true; }
  function dejaPiso() { if (!piso) return; for (const i of piso.mias) delete S.obj[i]; for (const i of piso.agua) delete S.agua[i]; piso = null; }
  function ponPiso(n) {
    dejaPiso(); diaMina(); const M = MINA, b = ambienteDe(n), r = dado(S.min.s + n * 7919), en = (a, z) => a + Math.floor(r() * (z - a + 1)), P = { n, b, cel: new Set(), fijo: new Map(), hierba: [], mias: new Set(), agua: new Set(), esc: null, rotas: 0 }, arr = {}, aba = {}, forma = en(0, 3);
    // silueta: escalones de tres en tres; según la forma, cintura en medio, esquinas comidas o salón entero
    const sx = en(-8, 5); for (let x = -M.r; x <= M.r; x++) { const q = Math.floor((x + M.r) / 3), t_ = dado(S.min.s + n * 31 + q * 101), a = t_() * 2.4 | 0, z = t_() * 2.4 | 0, l = Math.abs(x); arr[x] = a + (forma === 1 && l < 3 ? 2 : forma === 2 && l > 9 ? 2 : 0); aba[x] = M.h - 1 - z - (forma === 1 && l < 3 ? 2 : forma === 2 && l > 8 ? 2 : forma === 3 && x > 3 ? 1 : 0); }
    const techo_ = Math.min(2, arr[sx]); for (let x = sx - 2; x <= sx + 6; x++) if (arr[x] != null) { arr[x] = techo_; aba[x] = Math.max(aba[x], 7); } for (let x = -M.r; x <= M.r; x++) for (let y = arr[x]; y <= aba[x]; y++) P.cel.add(id(M.x + x, M.y + y));
    const ix = M.x + sx, iy = M.y + techo_; P.sube = [ix, iy]; P.asc = n === 1 || n % M.cada === 0 ? [ix + 3, iy] : null; P.ini = [ix, iy + 1]; const cerca = (x, y) => Math.hypot(x - ix, y - iy - 1) < 2.3 || (P.asc && y < iy + 2 && x >= ix && x <= ix + 5) || (x === ix && y < iy + 3);
    const llega = tapa => { const v = new Set([id(...P.ini)]), q = [id(...P.ini)]; for (let k = 0; k < q.length; k++) for (const d of [1, -1, W, -W]) { const i = q[k] + d; if (!v.has(i) && P.cel.has(i) && !tapa.has(i)) { v.add(i); q.push(i); } } return v; };
    // columnas de roca sueltas y, en la alcantarilla (a veces en las cavernas), lagunas
    for (let k = en(0, 3); k > 0; k--) { const x = M.x + en(-9, 9), y = M.y + en(4, 8), w = en(1, 2), l = []; for (let a = 0; a < w; a++) l.push(id(x + a, y)); if (l.some(i => !P.cel.has(i) || cerca(...xy(i)))) continue; l.forEach(i => P.cel.delete(i)); }
    for (let k = b === 0 ? en(1, 2) : b === 2 && r() < .3 ? 1 : 0; k > 0; k--) { const cx = M.x + en(-8, 8), cy = M.y + en(5, 8), rx = 1.6 + r() * 1.6, ry = 1.1 + r() * .8; for (const i of P.cel) { const [x, y] = xy(i); if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 && !cerca(x, y)) P.agua.add(i); } }
    { const v = llega(P.agua); for (const i of [...P.cel]) if (!v.has(i) && !P.agua.has(i)) P.cel.delete(i); }
    // adornos pegados a la pared del fondo
    const nada = new Set(P.agua), pegado = [...P.cel].filter(i => !P.cel.has(i - W) && !P.agua.has(i) && !cerca(...xy(i)) && Math.floor(i / W) < M.y + 4); for (let k = en(2, 4); k > 0 && pegado.length; k--) { const i = pegado.splice(r() * pegado.length | 0, 1)[0]; if ([1, -1].some(d => P.fijo.has(i + d))) continue; nada.add(i); if (llega(nada).size < P.cel.size - nada.size) { nada.delete(i); continue; } P.fijo.set(i, [['mbarr', 'mbarr', 'p_farol'], ['f7_9', 'mjaula', 'f5_7', 'f7_9'], ['p_farol', 'f5_6', 'mbarr']][b][r() * 3 | 0]); }
    const suelo = [...P.cel].filter(i => !P.agua.has(i) && !P.fijo.has(i) && !cerca(...xy(i))), pon = (i, k, v, h) => { P.mias.add(i); oculto(S.obj, i, { k, v, h, H: h }); }, G = NUM_M.golpes(n), saca = f => { const l = suelo.filter(i => !P.mias.has(i) && (!f || f(i))); return l.length ? l[r() * l.length | 0] : null; }, lejos = i => { const [x, y] = xy(i); return Math.hypot(x - ix, y - iy); };
    // lo bueno, a unos pasos de donde apareces
    const mete = (k, c, v, h) => { for (; c > 0; c--) { const i = saca(i => lejos(i) > 4); if (i != null) pon(i, k, v(), h); } };
    if (b === 0) { const c = saca(i => lejos(i) > 4); if (c != null) for (const i of suelo.filter(i => Math.hypot(i % W - c % W, Math.floor(i / W) - Math.floor(c / W)) < 1.9).sort(() => r() - .5).slice(0, en(2, 3))) pon(i, 'hongo', 0, 1); mete('hongo', en(1, 2), () => r() < .7 ? 0 : 1, 1); }
    if (b === 1) { mete('arca', r() < .5 ? 2 : 1, () => 0, 6); mete('hueso', en(3, 5), () => r() * 2 | 0, 4); }
    if (b === 2) { mete('veta', en(3, 5), () => r() * 3 | 0, G); const q = r(); if (q < (n === M.pisos ? NUM_M.fondo : NUM_M.reliquia)) mete('relq', 1, () => '10_' + (r() * 6 | 0), G); }
    for (const i of suelo) if (!P.mias.has(i)) { const q = r(); if (q < NUM_M.dens) pon(i, 'roca', r() * 4 | 0, G); else if (q > .94) P.hierba.push(i); }
    if (n < M.pisos) { const l = suelo.filter(i => (S.obj[i] || {}).k === 'roca' && lejos(i) > 6); P.esc = l[r() * l.length | 0]; } for (const i of P.agua) oculto(S.agua, i, 1);
    for (const l of rotas(n)) { const i = l + M.y * W; delete S.obj[i]; P.mias.delete(i); } P.rotas = rotas(n).length; piso = P; if (n > S.min.top) { S.min.top = n; S.xp += 8; P.estreno = 1; } luego(); return P;
  }
  const escVista = () => !!piso && piso.esc != null && !S.obj[piso.esc];
  // estorba al andar: adornos y la escalera ya descubierta
  const tapaM = i => !!piso && (piso.fijo.has(i) || i === piso.esc && escVista());
  // un golpe en la mina. duro: nivel de pico que pide
  function picaMina(i) {
    const o = S.obj[i], h = herrDe(o.k), r = { k: o.k, v: o.v, da: {}, roto: false, H: o.H }, da = (k, n) => { if (k === 'rocio') S.rocio += n; else S.mat[k] += n; r.da[k] = (r.da[k] || 0) + n; }; if (['roca', 'veta', 'relq'].includes(o.k) && S.herr.pico < piso.b) { r.duro = piso.b + 1; return r; }
    o.h -= fuerza(h) * (S.ef.fuerza > 0 ? 2 : 1); r.h = Math.max(0, Math.ceil(o.h - .001)); if (o.h > .001) return r; r.roto = true; delete S.obj[i]; piso.mias.delete(i); rotas(piso.n).push(local(i)); piso.rotas++; S.xp += o.k === 'roca' ? 1 : 3; luego();
    if (o.k === 'roca') { da('piedra', NUM_M.piedra[0] + (Math.random() < NUM_M.piedra[1] ? 1 : 0)); if (Math.random() < NUM_M.rocio) da('rocio', 1); if (piso.b === 2 && Math.random() < NUM_M.cristal) da('cristal', 1); apunta('pica'); r.escalera = i === piso.esc; }
    if (o.k === 'veta') { da('cristal', Math.random() < NUM_M.veta ? 2 : 1); apunta('pica'); } if (o.k === 'hueso') da('rocio', 1);
    if (o.k === 'arca') { const A = NUM_M.arca; da('rocio', A[0] + Math.floor(Math.random() * (A[1] - A[0] + 1))); if (Math.random() < NUM_M.arcaCristal) da('cristal', 1); if (Math.random() < NUM_M.arcaSemilla) r.semilla = semillaAzar(false); }
    if (o.k === 'hongo') { const q = HONGOS[o.v], A = S.alb[q]; S.bolsa[q] = (S.bolsa[q] || 0) + 1; r.nueva = !A; S.alb[q] = { ...A, n: (A ? A.n : 0) + 1 }; r.hongo = q; }
    if (o.k === 'relq') { if (S.tes[o.v]) { da('cristal', NUM_M.repe); r.repe = 1; } else { S.tes[o.v] = 1; S.mat[o.v] = 1; r.reliquia = o.v; S.xp += 15; } }
    return r;
  }
  // ¿hay un animal en este piso? Lo deciden el día y el piso: volver a entrar no cambia la suerte
  function salvajeMina() {
    const d = hoy(), q = PRUEBA.get('salvajem'), n = piso.n; if (S.sal.d === d && (S.sal.k || S.sal.ya) && !(q && !S.sal.p && !S.sal.ya)) return S.sal.p === n && !!S.sal.k; const r = dado(S.min.s + n * 977 + 5), a = r(), N = NUM_M.salvaje, rz = n < 6 ? -1 : n < 11 ? a < N.rara ? 1 : -1 : n > 12 && a < N.legendaria ? 3 : a < N.epica + (n > 12 ? N.legendaria : 0) ? 2 : -1, l = rz < 0 ? [] : deRareza(rz).filter(k => !MASCOTAS[k].agua), k = q && Object.hasOwn(MASCOTAS, q) ? q : l[r() * l.length | 0] || ''; if (!k) return false; S.sal = { d, k, v: saca_(NUM_C.color, r()), i: null, f: 0, p: n }; luego(); return true;
  }

  /* ---------- nivel y limpieza ---------- */
  const nivel = () => 1 + Math.floor(Math.sqrt(S.xp / 11)), faltaNivel = () => { const n = nivel(), a = 11 * (n - 1) ** 2, b = 11 * n ** 2; return (S.xp - a) / (b - a); };
  const sucias = () => Object.entries(S.obj).filter(([i]) => i < W * H).map(q => q[1]).filter(o => ['tela', 'mata', 'arbusto', 'piedra', 'seco'].includes(o.k)).length, limpio = () => 1 - sucias() / S.total;
  const abierto = k => MUEBLES[k].unica ? !!S.tes[k] : pideNivel(k) <= nivel(), fuerza = h => 1 / NUM.nivelHerr[S.herr[h]];
  const herrDe = k => ({ seco: 'hacha', arbol: 'hacha', tocon: 'hacha', tela: 'hoz', mata: 'hoz', arbusto: 'hoz', hueso: 'hoz', geoda: 'pico', piedra: 'pico', derrumbe: 'pico', cofre: 'pico', ruina: 'pico', hongo: 'hoz', roca: 'pico', veta: 'pico', relq: 'pico', arca: 'pico' })[k];
  // un golpe. Devuelve { roto, da: {…}, etapa } y revive el pasto de alrededor cuando se rompe
  function golpea(i) {
    const o = S.obj[i]; if (!o) return null; if (i >= W * ANTRO) return picaMina(i); const h = herrDe(o.k), f = fuerza(h) * (S.ef.fuerza > 0 ? 2 : 1), r = { k: o.k, da: {}, roto: false }; S.xp += 1; luego();
    if (o.k === 'derrumbe') { const a = Math.ceil(S.derr / (NUM.golpes.derrumbe / 3)); S.derr -= f; const b = Math.ceil(Math.max(0, S.derr) / (NUM.golpes.derrumbe / 3)); if (b < a) { r.etapa = b; const l = Object.keys(S.obj).filter(q => S.obj[q].k === 'derrumbe').sort((p, q) => q - p); l.slice(0, b ? Math.ceil(l.length / (b + 1)) : l.length).forEach(q => delete S.obj[q]); if (!b) { S.rocio += 30; r.da.rocio = 30; r.mina = true; } } return r; }
    o.h -= f; if (o.h > .001) return r; r.roto = true; delete S.obj[i]; const da = (k, n) => { if (k === 'rocio') S.rocio += n; else S.mat[k] += n; r.da[k] = (r.da[k] || 0) + n; };
    if (['tela', 'mata', 'arbusto', 'piedra', 'seco', 'hueso', 'geoda'].includes(o.k)) apunta('limpia'); if (o.k === 'seco' || o.k === 'arbol') apunta('tala'); if (o.k === 'piedra' || o.k === 'geoda') apunta('pica');
    if (o.k === 'cofre') { const C = NUM_D.cofre; da('rocio', C[0] + Math.floor(Math.random() * (C[1] - C[0] + 1))); if (Math.random() < NUM_D.cofreCristal) da('cristal', 1); r.semilla = semillaAzar(Math.random() < NUM_D.cofreEstelar); S.xp += 6; }
    if (o.k === 'hongo') { const q = HONGOS[o.v], A = S.alb[q]; S.bolsa[q] = (S.bolsa[q] || 0) + 1; r.nueva = !A; S.alb[q] = { ...A, n: (A ? A.n : 0) + 1 }; r.hongo = q; }
    if (o.k === 'ruina') { S.tes[o.v] = 1; S.mat[o.v] = 1; da('rocio', 15); S.xp += 20; r.tesoro = o.v; }
    if (o.k === 'arbusto') da('rocio', 1); if (o.k === 'hueso') da('rocio', 1); if (o.k === 'geoda') { da('rocio', 3); da('cristal', 2); } if (o.k === 'piedra') { da('rocio', 3); da('piedra', 3); if (Math.random() < NUM.cristalEnPiedra) da('cristal', 1); }
    if (o.k === 'seco') { da('rocio', 8); da('madera', 8); S.obj[i] = { k: 'tocon', v: 0, h: NUM.golpes.tocon }; r.bicho = Math.random() < .16; if (!r.bicho && Math.random() < .1) { r.cofre = 1; da('rocio', 12); } }
    if (o.k === 'arbol') { da('madera', 8); S.obj[i] = { k: 'plantado', v: o.v, ini: ahora() }; } if (o.k === 'tocon') da('madera', 2); if (['tela', 'mata'].includes(o.k)) S.xp += 2; S.xp += 3;
    if (o.k === 'mata' && Math.random() < .3) { const q = ['0_0', '0_1', '0_7', '1_3', '2_0'][Math.floor(Math.random() * 5)]; S.sem[q] = (S.sem[q] || 0) + 1; r.semilla = q; }
    return r;
  }
  /* ---------- pasto: se compra por casillas y él solo se extiende a la tierra libre de al lado, también mientras no estás. Lo frenan la maleza, las piedras y todo lo construido ---------- */
  const tierraLibre = i => { const [x, y] = xy(i); return dentro(x, y) && !S.pasto[i] && !S.obj[i] && !S.agua[i] && !S.camino[i] && !S.huerto[i] && !S.muro[i] && S.suelo[i] == null && !fijo.has(i); };
  // devuelve las casillas nuevas
  function extiende() {
    const paso = NUM.pastoMin * 6e4 / VEL, n = Math.min(400, Math.floor((ahora() - S.tPasto) / paso)), todas = []; if (n < 1) return todas; S.tPasto += n * paso; if (ahora() - S.tPasto > paso) S.tPasto = ahora(); let borde = Object.keys(S.pasto).map(Number);
    for (let k = 0; k < n && borde.length; k++) { const q = [], sigue = []; for (const i of borde) { let hay = false; for (const d of [1, -1, W, -W]) if (tierraLibre(i + d)) { if (Math.random() < NUM.pastoSuerte) q.push(i + d); else hay = true; } if (hay) sigue.push(i); } for (const i of new Set(q)) { S.pasto[i] = 1; sigue.push(i); todas.push(i); } borde = sigue; } luego(); return todas;
  }
  // adornos del borde, siempre los mismos para cada terreno: faroles viejos, setas que brillan y ruinas. No se quitan ni estorban al centro
  let fijos = [], fijo = new Set(); function ponFijos() {
    fijos = []; fijo = new Set(); S.sinF = S.sinF || {}; const r = dado(S.semilla + 77), cabe = (x, y) => dentro(x, y) && !S.sinF[id(x, y)] && !fijo.has(id(x, y)) && !S.agua[id(x, y)] && !S.muro[id(x, y)] && S.suelo[id(x, y)] == null && !S.huerto[id(x, y)] && !(y < CIELO + 4 && (Math.abs(x - S.cueva) < 3 || Math.abs(x - S.mina) < 4 || Math.abs(x - S.C) < 2)) && Math.hypot(x - S.x0, y - S.y0) !== 0, pon = (n, x, y, e) => { if (!cabe(x, y)) return; fijos.push({ n, x, y, e }); fijo.add(id(x, y)); delete S.obj[id(x, y)]; };
    // campamento viejo junto a donde empiezas: así hay luz y algo que mirar desde el primer momento
    for (const [n, x, y, e] of [['fogata', 2, -1], ['tronco', 0, -1], ['tronco', 4, -1], ['farol', -3, -2], ['farol', 6, 1], ['setaA', -4, 1, .9], ['setaM', 5, -3, .85], ['ruina', -3, -4], ['ruina', -2, -4], ['ruina', -1, -4], ['ruina', 1, -4], ['ruina', 2, -4], ['ruina', 3, -4], ['ruina', -6, 2], ['ruina', -5, 2], ['setaA', -1, 4, .6], ['ruina', 6, 4], ['ruina', 7, 4], ['farol', -7, 4], ['setaA', 8, -2, .8], ['roca', -5, -2]]) pon(n, S.x0 + x, S.y0 + y, e);
    for (const a of [-1, 1]) { pon('farol', S.C + a * 5, CIELO + 2); pon(a < 0 ? 'setaA' : 'setaM', S.C + a * 6, CIELO + 1); pon('farol', S.cueva + a * 3, CIELO + 1); pon('farol', S.mina + a * 4, CIELO + 1); } pon('setaA', S.C + 4, CIELO + 4, .8); pon('setaM', S.C - 4, CIELO + 4, .75);
    for (let x = 4; x < W - 4; x += 5 + (r() * 4 | 0)) { const q = r(), y = r() < .5 ? CIELO : H - 2; if (q < .3) pon('farol', x, y); else if (q < .55) pon(r() < .5 ? 'setaA' : 'setaM', x, y, .7 + r() * .4); else if (q < .7) pon('tronco', x, y); else for (let k = 0, n = 2 + r() * 3; k < n; k++) pon('ruina', x + k, y); }
    for (let y = CIELO + 5; y < H - 3; y += 4 + (r() * 4 | 0)) for (const x of [1, W - 2]) { const q = r(); if (q < .35) pon('farol', x, y); else if (q < .7) pon(r() < .5 ? 'setaA' : 'setaM', x, y, .7 + r() * .4); else if (q < .85) pon('roca', x, y); else { pon('ruina', x, y); pon('ruina', x < 9 ? x + 1 : x - 1, y); } }
  }
  // junto al agua (a 2 casillas): los surcos se riegan solos, y huerto y árboles plantados crecen un 25 % más rápido. Si se tapa el agua, vuelven a su paso
  const cercaAgua = i => { const [x, y] = xy(i), n = NUM.aguaCerca; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (dentro(x + a, y + b) && S.agua[id(x + a, y + b)]) return true; return false; };
  function porAgua() {
    let c = false; const t = ahora();
    for (const i in S.huerto) { const p = S.huerto[i].p; if (!p || crece(p) >= 1) continue; const a = cercaAgua(+i); if (a !== !!p.ag) { const g = crece(p); p.dur = a ? p.dur / NUM.aguaVel : p.dur * NUM.aguaVel; p.ini = t - g * p.dur; if (a) p.ag = 1; else delete p.ag; c = true; } if (a && riega(p)) c = true; }
    for (const i in S.obj) { const o = S.obj[i]; if (o.k !== 'plantado') continue; const a = cercaAgua(+i); if (a === !!o.ag) continue; const g = (t - o.ini) / durArbol(o); if (a) o.ag = 1; else delete o.ag; o.ini = t - g * durArbol(o); c = true; }
    if (c) luego(); return c;
  }
  // árboles plantados: etapa 0 a 3 y, al cumplirse, árbol de verdad
  const etapaArbol = o => Math.min(4, Math.floor((ahora() - o.ini) / durArbol(o) * 4)), durArbol = o => NUM.arbolH * HORA / VEL / (o.ag ? NUM.aguaVel : 1), crecen = () => { let c = porAgua(); for (const i in S.obj) { const o = S.obj[i]; if (o.k === 'plantado' && etapaArbol(o) >= 4) { S.obj[i] = { k: 'arbol', v: o.v, h: NUM.golpes.arbol }; c = true; } if (o.k === 'hongo' && o.fin < ahora()) { delete S.obj[i]; c = true; } } if (c) luego(); return c; };

  /* ---------- pagar y devolver ---------- */
  const alcanza = c => Object.entries(c).every(([k, n]) => (k === 'rocio' ? S.rocio : S.mat[k]) >= n), paga = c => { if (!alcanza(c)) return false; for (const k in c) if (k === 'rocio') S.rocio -= c[k]; else S.mat[k] -= c[k]; luego(); return true; }, devuelve = c => { for (const k in c) if (k === 'rocio') S.rocio += c[k]; else S.mat[k] += c[k]; luego(); };
  const costeMuro = q => q.t === 'puerta' ? { madera: NUM.muro.puerta } : { [MUROS[q.m].m]: NUM.muro[q.t] };

  /* ---------- huerto ---------- */
  const tope = () => Math.min(NUM.maxCasillas, NUM.casillas + (nivel() - 1) * NUM.porNivel), crece = p => Math.min(1, (ahora() - p.ini) / p.dur), falta = p => Math.max(0, p.ini + p.dur - ahora());
  const vecinas = i => { const l = []; for (const d of [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) { const q = S.huerto[i + d]; if (q && q.p && Math.abs((i + d) % W - i % W) < 2) l.push(i + d); } return l; }, cruceDe = (a, b) => Object.keys(CRUCES).find(c => CRUCES[c].includes(a) && CRUCES[c].includes(b) && a !== b) || '';
  // con quién se puede cruzar la planta de i. min: cuánto tienen que haber crecido las dos
  const pareja = (i, min = .5) => { const p = S.huerto[i] && S.huerto[i].p; if (!p || crece(p) < min) return null; for (const j of vecinas(i)) { const q = S.huerto[j].p, c = cruceDe(p.k, q.k); if (c && crece(q) >= min) return { c, j }; } return null; }, suerte = () => S.ef.suerte > 0;
  const siembra = (i, k) => { const q = S.huerto[i]; if (!q || q.p || !(S.sem[k] > 0)) return false; S.sem[k]--; q.p = { k, ini: ahora(), dur: PLANTAS[k].h * HORA / VEL * (vecinas(i).some(j => S.huerto[j].p.k === '5_1') ? NUM_H.reloj : 1), r: 0 }; if (Math.random() < (suerte() ? NUM_H.oroSuerte : NUM_H.oro)) q.p.o = 1; apunta('siembra'); porAgua(); luego(); return true; };
  const sed = p => crece(p) < 1 && !p.r, riega = p => { if (!sed(p)) return false; p.r = 1; p.ini -= falta(p) * NUM.riego; luego(); return true; };
  function cosecha(i) {
    const q = S.huerto[i], p = q && q.p; if (!p || crece(p) < 1) return null; const P = PLANTAS[p.k], cuida = vecinas(i).some(j => S.huerto[j].p.k === '5_4'), r = { k: p.k, n: 1 + (Math.random() < (suerte() || cuida ? NUM_H.doble2 : NUM_H.doble) ? 1 : 0), semilla: Math.random() < .5 || P.semilla < 0, oro: !!p.o }, B = p.o ? S.oro : S.bolsa, A = S.alb[p.k], u = pareja(i);
    B[p.k] = (B[p.k] || 0) + r.n; if (P.tinte != null) S.tintes[P.tinte] = (S.tintes[P.tinte] || 0) + 1; if (r.semilla) S.sem[p.k] = (S.sem[p.k] || 0) + 1; if (p.k === '5_3') { S.mat.cristal++; r.cristal = 1; }
    r.nueva = !A; S.alb[p.k] = { n: (A ? A.n : 0) + r.n }; if (p.o || A && A.o) S.alb[p.k].o = 1;
    if (u) { const n = S.int[u.c] = (S.int[u.c] || 0) + 1; if (S.seguro || n >= NUM_H.cruceFijo || Math.random() < (suerte() ? NUM_H.cruceSuerte : NUM_H.cruce)) { S.int[u.c] = 0; S.seguro = 0; r.cruce = u.c; r.cruceNuevo = !S.cru[u.c]; S.cru[u.c] = 1; S.sem[u.c] = (S.sem[u.c] || 0) + 1; S.xp += 10; } }
    q.p = null; S.xp += 4; apunta('cosecha'); if (r.k === '5_0' && !DE_PRUEBA) PaseDatos.suma('estelar'); luego(); return r;
  }
  const vende = (k, n, oro) => { const B = oro ? S.oro : S.bolsa; n = Math.min(n, B[k] || 0); if (n <= 0) return 0; B[k] -= n; if (!B[k]) delete B[k]; const g = n * PLANTAS[k].da * (oro ? NUM_H.vale : 1); S.rocio += g; apunta('vende', g); luego(); return g; };
  /* ---------- alquimia ---------- */
  const tiene = k => k === 'hongo' ? HONGOS.reduce((a, q) => a + (S.bolsa[q] || 0), 0) : k === 'cristal' ? S.mat.cristal : S.bolsa[k] || 0, puede = r => Object.entries(r).every(([k, n]) => tiene(k) >= n);
  function prepara(k, r) { if (!puede(r)) return false; for (const [q, n] of Object.entries(r)) { if (q === 'cristal') { S.mat.cristal -= n; continue; } let f = n; for (const u of q === 'hongo' ? HONGOS : [q]) { const m = Math.min(f, S.bolsa[u] || 0); if (!m) continue; f -= m; S.bolsa[u] -= m; if (!S.bolsa[u]) delete S.bolsa[u]; } } S.poc[k] = (S.poc[k] || 0) + 1; S.xp += 5; apunta('pocion'); guarda(); return true; }
  const gasta = k => { if (!(S.poc[k] > 0)) return false; if (!--S.poc[k]) delete S.poc[k]; guarda(); return true; };
  // álbum: cuántas de un grupo ya se cosecharon, y su premio (una sola vez)
  const delGrupo = g => Object.values(PLANTAS).filter(P => P.g === g), lleva = g => delGrupo(g).filter(P => S.alb[P.k]).length, premia = g => { if (S.albP[g] || lleva(g) < delGrupo(g).length) return 0; S.albP[g] = 1; S.rocio += NUM_H.premio[g]; guarda(); return NUM_H.premio[g]; };

  /* ---------- tareas del día: tres, distintas y que hoy se puedan cumplir. Cambian a medianoche y no se pueden sortear otra vez ---------- */
  const hoy = () => new Date(ahora()).toDateString(), jugadas = () => { const q = R.partidas; return q && q.d === new Date().toDateString() ? (q.n || 0) + (q.p || 0) : 0; };
  function cabeTarea(k) {
    const cu = f => Object.values(S.obj).filter(f).length, surcos = Object.keys(S.huerto).filter(i => k !== 'riega' || !cercaAgua(+i)).length; if (k === 'limpia') return cu(o => ['tela', 'mata', 'arbusto', 'piedra', 'seco'].includes(o.k)); if (k === 'tala') return cu(o => ['seco', 'arbol'].includes(o.k)); if (k === 'pica') return cu(o => o.k === 'piedra');
    if (k === 'siembra' || k === 'riega' || k === 'cosecha') return surcos * (k === 'siembra' ? 2 : 1); if (k === 'vende') return S.caja != null && surcos > 3 ? 99 : 0; if (k === 'pocion') return S.mue.some(m => m.k === '2_14') ? Object.values(POCIONES).filter(P => P.r.some(puede)).length : 0; if (k === 'mima') return S.bichos.length * 4; if (k === 'decora') return S.mat.madera / 12 | 0; if (k === 'juega') return DE_PRUEBA || !R.partidas || (R.partidas.d === new Date().toDateString() && R.partidas.n > 3) ? 0 : 9; return 0;
  }
  function tareasDeHoy() {
    const d = hoy(); if (S.tar && S.tar.d === d) return false; const r = dado(S.semilla + Math.floor(ahora() / 864e5) * 31), ayer = S.tar ? S.tar.l.map(q => q.k) : [], l = []; for (const nv of [0, 1, 2]) { let c = Object.keys(TAREAS).filter(k => !l.some(q => q.k === k) && cabeTarea(k) >= TAREAS[k].n[nv]); const otras = c.filter(k => !ayer.includes(k)); if (otras.length) c = otras; const k = c[r() * c.length | 0] || ['siembra', 'riega', 'cosecha'].find(k => !l.some(q => q.k === k)); l.push({ k, n: TAREAS[k].n[nv], v: 0, nv, ...(k === 'juega' ? { b: jugadas() } : {}) }); }
    S.tar = { d, l, todo: 0 }; luego(); return true;
  }
  let avisaTarea = null; const lista = q => q.v >= q.n;
  function apunta(k, n = 1) { if (!DE_PRUEBA) PaseDatos.suma(k, n); if (!S.tar) return; for (const q of S.tar.l) if (q.k === k && !lista(q)) { q.v = Math.min(q.n, q.v + n); if (lista(q) && avisaTarea) avisaTarea(q); } }
  // las partidas las cuenta la página del juego con el refugio cerrado
  const miraPartidas = () => { for (const q of S.tar.l) if (q.k === 'juega' && !lista(q)) { const v = Math.max(0, jugadas() - (q.b || 0)); if (v > q.v) apunta('juega', v - q.v); } };
  const cobra = i => { const q = S.tar.l[i]; if (!q || q.c || !lista(q)) return 0; q.c = 1; const g = NUM_D.premio[q.nv]; S.rocio += g; S.xp += 5; guarda(); return g; };
  const semillaAzar = rara => { const l = Object.values(PLANTAS).filter(P => P.semilla > 0 && (SEM_NIVEL[P.k] || 1) <= nivel() + 1), k = rara ? '5_0' : l[Math.random() * l.length | 0].k; S.sem[k] = (S.sem[k] || 0) + 1; return k; };
  function cobraTodo() { const T = S.tar; if (T.todo || !T.l.every(q => q.c)) return null; T.todo = 1; S.rocio += NUM_D.cofreDia; S.mat.cristal++; S.xp += 10; const k = semillaAzar(Math.random() < .25); guarda(); return { rocio: NUM_D.cofreDia, cristal: 1, semilla: k }; }
  const porCobrar = () => S.tar.l.filter(q => lista(q) && !q.c).length + (!S.tar.todo && S.tar.l.every(q => q.c) ? 1 : 0);
  /* ---------- sucesos y ruinas: aquí se ponen en el terreno; cuándo y dónde lo decide aldea-dias.js ---------- */
  const pone = (i, k, v, mas) => { S.obj[i] = { k, v, h: NUM.golpes[k], ...mas }; luego(); }, hayDe = k => Object.keys(S.obj).filter(i => S.obj[i].k === k).map(Number), ruinaToca = () => { const n = S.rui.n || 0; return n < NUM_D.ruinas.length && nivel() >= NUM_D.ruinas[n] && !hayDe('ruina').length ? '8_' + n : ''; };
  return { hora, sed, ponPiso, dejaPiso, diaMina, escVista, tapaM, salvajeMina, miraFuera, estaFuera, sacaB, guardaB, get piso() { return piso; }, casaGrande, caben: tope_, sitioB, daHuevo, compraHuevo, misInc, precioInc, daInc, compraInc, puestaInc, faltaH, listoH, incuba, mimado, frota, suma, nace, sueltaB, lazo, deHoy, quiere, come, gastaBaya, enFogata, fogata, apodo, salvajeDeHoy, get album() { return R.album || {}; }, hoy, tareasDeHoy, apunta, miraPartidas, cobra, cobraTodo, porCobrar, tareaLista: lista, set avisaTarea(f) { avisaTarea = f; }, pone, hayDe, ruinaToca, deLado: DE_PRUEBA, W, H, HT, CIELO, enGruta, puertas: PUERTAS, puertaDe, grutaSucia, id, xy, dentro, dado, ahora, abre, guarda, luego, nivel, faltaNivel, limpio, sucias, abierto, fuerza, herrDe, golpea, extiende, tierraLibre, get fijos() { return fijos; }, esFijo: i => fijo.has(i), quitaFijo(i) { S.sinF[i] = 1; fijo.delete(i); fijos = fijos.filter(q => id(q.x, q.y) !== i); }, etapaArbol, crecen, alcanza, paga, devuelve, costeMuro, tope, crece, falta, siembra, sed, riega, cosecha, vende, pareja, vecinas, cruceDe, tiene, puede, prepara, gasta, delGrupo, lleva, premia, semAbierta: k => (SEM_NIVEL[k] || 1) <= nivel(), get S() { return S; }, pon(x) { S = x; } };
})();
