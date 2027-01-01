/* Las 45 mascotas del refugio: nombre, rareza, cómo se mueven y de qué color son la rara y la dorada.
   Va después de animaciones.js y tintes.js, en el juego y en el refugio: así la fogata del inicio, las reliquias y el rival también las conocen.
   r: 0 común, 1 rara, 2 épica, 3 legendaria. vuela: va por el aire. agua: vive en el agua. luz: alumbra de noche. son: a qué familia suena (sonido.js). alto: sale salvaje en el terreno si no dice «no» */
const MASCOTAS = {};
{
  const AZ = ['#1d2b52', '#4a7fd6', '#cfe8ff'], VE = ['#0f3a2c', '#2fae72', '#c6ffd8'], RO = ['#4a1238', '#e05aa8', '#ffd3ec'], NA = ['#5a2408', '#f08a2a', '#ffe3a0'], MO = ['#2a1650', '#8a5ae0', '#e2ccff'], RJ = ['#5a1420', '#e0485a', '#ffd0c8'];
  // medidas de cada tira nueva: [ancho, alto, cuadros]. Las escribe herramientas/atlas-mascotas.py
  const MH = {"m-conejo":[14,13,3],"m-ardilla":[16,15,6],"m-caracol":[15,14,8],"m-erizo":[8,16,4],"m-gallina":[16,16,5],"m-escarabajo":[12,10,6],"m-saltamontes":[16,12,4],"m-cabra":[16,16,4],"m-lobo":[16,14,5],"m-ciervo":[16,16,5],"m-buho":[15,12,3],"m-aguila":[15,14,3],"m-ermitano":[16,16,7],"m-calamar":[13,13,2],"m-florido":[15,11,6],"m-ostra":[12,12,3],"m-caiman":[24,12,4],"m-camello":[16,17,4],"m-bisonte":[19,16,4],"m-caballo":[24,18,6],"m-calabaza":[13,17,8],"m-dragon-fuego":[11,12,8],"m-dragon-hielo":[11,12,8],"m-dragon-noche":[14,12,5],"m-cerberito":[19,14,10],"m-golem-hielo":[14,16,6]};
  const P = (r, id, n, tinte, son, txt, mas = {}) => { MASCOTAS[id] = { id, n, r, son, txt, tinte, ...mas }; };
  P(0, 'rata-albina', 'Rata albina', AZ, 'roedor', 'Guarda migas en todos los rincones. Si oye la bolsa de bayas, ya está ahí.');
  P(0, 'cangrejo', 'Cangrejo', VE, 'pinza', 'Camina de lado y pelea de frente. Le encanta que le froten el caparazón.');
  P(0, 'murcielago', 'Murciélago', RO, 'ave', 'Duerme de día y da vueltas de noche. Siempre encuentra tu mano.', { vuela: 1 });
  P(0, 'slime', 'Slime', NA, 'baba', 'Blando, tibio y cariñoso. Deja el suelo brillante, a su manera.');
  P(0, 'serpiente', 'Serpiente', MO, 'arana', 'Toma el sol sobre las piedras y saluda con la lengua.');
  P(0, 'm-conejo', 'Conejo', RO, 'roedor', 'Salta cuando está contento. También cuando no.');
  P(0, 'm-ardilla', 'Ardilla', AZ, 'roedor', 'Entierra bellotas y olvida dónde. Así nacen los árboles.');
  P(0, 'm-caracol', 'Caracol', MO, 'baba', 'Llega tarde a todo, pero siempre llega.');
  P(0, 'm-erizo', 'Erizo', VE, 'roedor', 'Pincha solo a los desconocidos. A ti ya te conoce.');
  P(0, 'm-gallina', 'Gallina', RJ, 'ave', 'Se cree la jefa del terreno. Nadie se lo discute.');
  P(0, 'oveja', 'Oveja', RO, 'oveja', 'Antes era un mago enemigo. Dice que así vive mejor.');
  P(0, 'abeja', 'Abeja', VE, 'insecto', 'Visita todas tus flores y no cobra por el trabajo.', { vuela: 1 });
  P(0, 'larva-de-dios', 'Larva', VE, 'baba', 'Nadie sabe en qué se va a convertir. Ella tampoco.');
  P(0, 'm-escarabajo', 'Escarabajo', AZ, 'insecto', 'Carga cosas diez veces más grandes que él, por gusto.');
  P(0, 'm-saltamontes', 'Saltamontes', NA, 'insecto', 'Da conciertos de noche. La entrada es gratis.');
  P(0, 'm-cabra', 'Cabra', MO, 'oveja', 'Come de todo. Cuida tus carteles.');
  P(1, 'gnoll-explorador', 'Gnoll', MO, 'gnoll', 'Dice que cuida la casa, aunque casi siempre está echando una siesta.');
  P(1, 'pirana', 'Piraña', RJ, 'pez', 'Vive en tu agua. Muerde menos de lo que aparenta.', { agua: 1 });
  P(1, 'm-lobo', 'Lobo', RJ, 'gnoll', 'Aúlla a la luna y luego se hace una bolita a tus pies.');
  P(1, 'm-ciervo', 'Ciervo', AZ, 'oveja', 'Camina sin hacer ruido. Los pájaros se posan en sus cuernos.');
  P(1, 'm-buho', 'Búho', AZ, 'ave', 'Lo sabe todo, pero solo lo cuenta de noche.', { vuela: 1 });
  P(1, 'm-aguila', 'Águila', VE, 'ave', 'Desde arriba vigila tu huerto entero.', { vuela: 1 });
  P(1, 'm-ermitano', 'Cangrejo ermitaño', AZ, 'pinza', 'Cambió de casa seis veces. Esta es su favorita.');
  P(1, 'm-calamar', 'Calamar', RO, 'pez', 'Se pone tímido y suelta tinta. Perdónalo.', { agua: 1 });
  P(1, 'escorpion-corrosivo', 'Escorpión', RJ, 'pinza', 'Su aguijón brilla en la oscuridad. Lo usa de lamparita.');
  P(1, 'ruedacuevas', 'Araña', MO, 'arana', 'Teje telas preciosas justo donde acabas de limpiar.');
  P(1, 'm-florido', 'Slime florido', RO, 'baba', 'Un día se revolcó en un jardín y el jardín se quedó.');
  P(1, 'm-ostra', 'Ostra', AZ, 'pinza', 'Esconde una perla y te la enseña solo a ti.');
  P(1, 'm-caiman', 'Caimán', NA, 'pez', 'Parece un tronco. Cuando bosteza, ya no.');
  P(1, 'm-camello', 'Camello', VE, 'oveja', 'Guarda agua para una semana y chismes para un mes.');
  P(1, 'm-bisonte', 'Bisonte', AZ, 'oveja', 'Enorme, peludo y asustadizo con las mariposas.');
  P(1, 'm-caballo', 'Caballo', MO, 'oveja', 'Galopa aunque no tenga prisa. Solo por el viento.');
  P(2, 'm-elemental', 'Elemental de fuego', AZ, 'espectro', 'Alumbra de noche. No lo dejes dormir sobre la alfombra.', { vuela: 1, luz: 'fuego' });
  P(2, 'm-fantasma', 'Fantasma', VE, 'espectro', 'Ya no está triste: ahora tiene con quién hablar.', { vuela: 1, luz: 'luna' });
  P(2, 'm-calabaza', 'Fantasma calabaza', MO, 'espectro', 'Se disfrazó una noche y le gustó demasiado.', { vuela: 1, luz: 'calida' });
  P(2, 'ojo-demoniaco', 'Ojo', VE, 'demonio', 'Te mira fijo porque te quiere. Parpadea para decir hola.', { vuela: 1 });
  P(2, 'mimic', 'Mímico', VE, 'mimic', 'Guarda tus cosas con cariño. A veces las devuelve.');
  P(2, 'halcon-familiar', 'Halcón espíritu', RJ, 'ave', 'Hecho de viento azul. Solo se posa en quien confía.', { vuela: 1, luz: 'azul' });
  P(3, 'golem', 'Gólem', VE, 'piedra', 'Los enanos lo hicieron para la guerra. Él prefiere regar plantas.');
  P(3, 'm-dragon-fuego', 'Dragón de fuego', VE, 'demonio', 'Enciende la fogata él solo y espera su aplauso.', { luz: 'fuego' });
  P(3, 'm-dragon-hielo', 'Dragón de hielo', RO, 'demonio', 'Donde duerme, amanece con escarcha.', { luz: 'azul' });
  P(3, 'm-dragon-noche', 'Dragón de la noche', RJ, 'demonio', 'Colecciona estrellas. Dice que una es para ti.', { luz: 'morada' });
  P(3, 'm-cerberito', 'Cerberito', AZ, 'gnoll', 'Le salió una sola cabeza, pero la usa para tres travesuras a la vez.', { luz: 'roja' });
  P(3, 'cristal-viviente', 'Luz viva', RO, 'cristal', 'Una chispa de las minas profundas que decidió seguirte.', { vuela: 1, luz: 'azul' });
  P(3, 'm-golem-hielo', 'Gólem de hielo', RJ, 'cristal', 'Da abrazos fríos. En verano tiene mucho éxito.');
  P(3, 'mini-goo', 'Mini Goo', AZ, 'baba', 'Se hincha de orgullo cada vez que te ve. Tranquilo: no explota.', { pase: 1 });   // pase: solo se gana en el Pase, no sale de huevos ni salvaje
  // cuadros de las nuevas: reposo [velocidad, cuadros] y caminar
  const A = {
    'm-conejo': [2, [0, 1, 0, 0], 6, [0, 2]], 'm-ardilla': [3, [0, 0, 0, 1, 0, 0, 1, 1], 14, [2, 3, 4, 5]], 'm-caracol': [4, [0, 0, 1, 1, 2, 2, 3, 3], 5, [4, 5, 6, 7]], 'm-erizo': [2, [0, 0, 0, 2], 8, [0, 1, 2, 3]], 'm-gallina': [2, [0, 0, 0, 2, 0, 3, 4, 0], 10, [0, 1, 2, 1]], 'm-escarabajo': [6, [0, 0, 0, 1], 12, [2, 3, 4, 5]], 'm-saltamontes': [3, [0, 0, 0, 1], 10, [0, 2, 3, 2]],
    'm-cabra': [2, [0, 0, 0, 0, 1, 1, 1, 0], 10, [2, 3]], 'm-lobo': [2, [0, 0, 0, 0, 3, 3, 4, 3], 10, [0, 1, 2]], 'm-ciervo': [2, [0, 0, 0, 0, 1, 1, 1, 0], 12, [2, 3, 4, 3]], 'm-buho': [6, [0, 1], 8, [0, 1, 2, 1]], 'm-aguila': [6, [0, 1], 8, [0, 1, 2, 1]], 'm-ermitano': [2, [0, 0, 0, 1, 0, 0, 1, 1], 12, [2, 3, 4, 5, 6]], 'm-calamar': [2, [0, 0, 1, 0], 5, [0, 1]], 'm-florido': [4, [0, 1, 1, 0], 8, [0, 2, 3, 4, 5]], 'm-ostra': [3, [0, 0, 0, 0, 0, 0, 1, 2, 2, 1], 6, [0, 1]],
    'm-caiman': [2, [0, 0, 0, 0, 1, 1, 0, 0], 8, [2, 0, 3, 0]], 'm-camello': [2, [0, 0, 0, 1, 0, 1, 0, 0], 8, [2, 0, 3, 0]], 'm-bisonte': [2, [0, 0, 0, 0, 1, 1, 1, 0], 10, [2, 0, 3, 0]], 'm-caballo': [2, [0, 0, 0, 0, 1, 1, 1, 0], 12, [2, 3, 4, 5]], 'm-calabaza': [6, [0, 1, 2, 3], 8, [4, 5, 6, 7]], 'm-dragon-fuego': [5, [0, 1, 2, 3], 9, [4, 5, 6, 7]], 'm-dragon-hielo': [5, [0, 1, 2, 3], 9, [4, 5, 6, 7]], 'm-dragon-noche': [4, [0, 0, 1, 2], 9, [1, 3, 4, 3]],
    'm-cerberito': [5, [0, 1, 2, 3], 12, [4, 5, 6, 7, 8, 9]], 'm-golem-hielo': [3, [0, 1], 9, [2, 3, 4, 5]]
  };
  const pon = (id, hoja, w, h, [fr, re, fc, ca]) => { const m = (fps, c, bucle = true) => ({ fps, bucle, c }); ANIMACIONES[id] = { hoja, w, h, sangre: '', alza: .375, a: { reposo: m(fr, re), caminar: m(fc, ca), atacar: m(fc, [...ca, re[0]], false), morir: m(4, [re[0]], false) } }; };
  for (const id in A) if (MH[id]) pon(id, `mascotas/${id.slice(2)}.png`, MH[id][0], MH[id][1], A[id]);
  pon('m-elemental', 'enemigos/elemental.png', 12, 14, [10, [0, 1, 2], 12, [0, 1, 3]]); pon('m-fantasma', 'enemigos/ghost.png', 14, 15, [5, [0, 1], 10, [0, 1]]);
  pon('mini-goo', 'enemigos/goo.png', 20, 14, [6, [0, 0, 1, 1, 2, 2, 1, 1], 9, [0, 1, 2, 1]]);
  if (typeof Tintes !== 'undefined') for (const id in MASCOTAS) Tintes.suma(id, MASCOTAS[id].tinte);
  if (typeof Sala !== 'undefined') for (const id in MASCOTAS) if (MASCOTAS[id].vuela) Sala.VUELAN[id] = 1;
}
