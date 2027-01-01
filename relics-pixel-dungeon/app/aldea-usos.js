/* Para qué sirve cada mueble del refugio. Las sillas, bancos y sofás son para sentarse; mesas, alfombras y cortinas solo adornan */
const USOS = {
  cartas: ['Ver la biblioteca de cartas', '3_2,3_8,3_10'], pociones: ['Ver tus cartas de pociones', '3_7,3_11,4_2,4_3,2_5'], armas: ['Ver tus cartas de armas', '4_0,4_1,4_13,4_14,5_18,5_19'], comida: ['Ver tus cartas de comida', '2_0,2_1,2_2,2_3,3_4,3_26,1_3,1_6'], criaturas: ['Ver tus cartas de criaturas', '5_4,5_5,5_6,5_7,5_8,5_9,5_10,5_11,5_12,5_13,1_5,3_27'],
  magia: ['Ver tus cartas de magia', '5_21,1_12'], epicas: ['Ver las cartas épicas', '3_1,3_3'], trampas: ['Ver las cartas de trampas', '2_13,3_24,3_25,4_10'],
  bolsa: ['Abrir tu bolsa', '3_6,3_9,3_13,3_14,3_15,3_16,3_17,3_18,3_19,3_20,3_21,3_22,3_23,2_4,5_14'], semillas: ['Sacar tus semillas', '2_8,2_9,2_11,2_12,5_0,5_1,5_2,5_3'], tienda: ['Vender la cosecha y comprar semillas', '1_14'], herr: ['Mejorar tus herramientas', '2_7'],
  incubadora: ['Calentar un huevo hasta que nazca', '9_0,9_1,9_2,9_3'], alquimia: ['Preparar pociones con tu cosecha', '2_14'],
  heroe: ['Cambiar de héroe', '3_5,3_12,4_18,5_15,5_16,5_17'], reloj: ['Ver cuánto falta para cada planta', '3_0,4_11,4_12,5_22'], mapa: ['Ver tu terreno desde arriba', '1_0,1_1,1_2,1_4,1_11,4_17'], notas: ['Ver qué hay por hacer', '4_15,4_16,1_10'], mascotas: ['Ver tus mascotas', '4_4,4_5,4_6'], luna: ['Buscar los rayos de luna', '5_20'],
  dormir: ['Dormir: pasa de día a noche, o al revés', '0_0,0_1,0_2,0_3,0_4'], sentarse: ['Sentarse un rato', '0_5,0_6,0_7,0_8,0_9,0_10,0_11,0_12,0_13,0_14,0_15,0_16,0_17,0_18'], luz: ['Encender o apagar', '7_0,7_1,7_3,7_4,7_5,7_6,7_8,7_9,7_10,7_11,7_12,7_13,7_14,7_15,7_16,7_17,7_21,8_2,8_5,8_6']
}, USO_DE = {};
for (const [k, [, l]] of Object.entries(USOS)) for (const m of l.split(',')) if (MUEBLES[m]) USO_DE[m] = k;
const usoDe = k => USO_DE[k] || '';
