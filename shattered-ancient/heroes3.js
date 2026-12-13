// Shattered Ancient: otros 20 heroes (datos). Sus efectos estan en poderes2.js y sus animaciones en efectos3.js
"use strict";

// fijo: la cifra no es dano, asi que no crece con el poder magico
const hf = (n, ic, cd, m, v, mira, d, extra) => hn(n, ic, cd, m, v, mira, d, Object.assign({ fijo: true }, extra));
const heroe3 = (n, rol, pas, spr, datos, hab) => Object.assign({ n, rol, pas, cuerpo: spr, hab }, datos);
const fis = (hp, mana, dmg, vel, rango, cad, sube, bala) => ({ hp, mana, dmg, vel, rango, cad, sube, bala });

const HEROES3 = {
  piromante: heroe3("Piromante", "Fuego a lo grande", ["Ascuas", "Su fuego se ve desde lejos"],
    cuerpo("wandmaker", 12, 14, [3, [0, 1, 2, 3]], [0, 1, 2, 3], [0, 1], [0]), fis(480, 300, 36, 56, 68, 1, [50, 3.6, 26], "#ff8030"), [
    hn("Ola de fuego", [0, 5], [11, 10, 9, 8], [90, 100, 110, 120], [90, 140, 190, 240], "linea", "Una ola que quema todo en linea", { r: 140 }),
    hn("Columna solar", [6, 8], [13, 12, 11, 10], [90, 100, 110, 120], [90, 130, 170, 210], "area", "Al instante siguiente estalla y aturde", { r: 110, radio: 30 }),
    pasiva("Alma ardiente", [1, 8], [.2, .35, .5, .65], "Tras usar magia corre y ataca mas rapido", { cif: "Velocidad", pct: true }),
    hn("Rayo laguna", [2, 14], [60, 50, 40], [200, 300, 400], [420, 580, 760], "blanco", "Un rayo que casi borra a un enemigo", { r: 110 })]),
  hechicero: heroe3("Hechicero", "Controla y remata", ["Malas artes", "Sus hechizos dejan quieto a cualquiera"],
    cuerpo("shaman", 12, 15, [2, [0, 0, 0, 1]], [4, 5, 6, 7], [2, 3, 0], [8, 9, 10]), fis(480, 300, 36, 54, 64, 1.05, [52, 3.5, 25], "#ff60c0"), [
    hn("Puas", [1, 7], [14, 13, 12, 11], [90, 100, 110, 120], [70, 120, 170, 220], "linea", "Puas de piedra en linea que aturden", { r: 120 }),
    hf("Maleficio", [8, 13], [20, 17, 14, 11], [100, 110, 120, 130], [1.8, 2.2, 2.6, 3], "blanco", "Convierte a un enemigo en oveja", { r: 100, cif: "Segundos" }),
    hn("Robar mana", [0, 13], [14, 12, 10, 8], [20, 20, 20, 20], [30, 45, 60, 75], "blanco", "Le chupa el mana mientras no te muevas", { r: 100, cif: "Mana por segundo" }),
    hn("Dedo mortal", [3, 3], [70, 55, 40], [200, 270, 340], [480, 640, 820], "blanco", "Un golpe de magia brutal a uno solo", { r: 110 })]),
  tronador: heroe3("Tronador", "Rayos por todo el mapa", ["Tormenta", "Sus rayos no fallan"],
    cuerpo("shopkeeper", 14, 14, [2, [0, 1]], [0, 1], [0, 1], [0]), fis(500, 320, 38, 54, 62, 1.05, [54, 3.5, 27], "#ffe040"), [
    hn("Arco", [2, 7], [5, 4, 3, 2], [70, 75, 80, 85], [60, 90, 120, 150], "blanco", "Rayo que salta entre varios enemigos", { r: 110 }),
    hn("Descarga", [0, 13], [10, 9, 8, 7], [90, 100, 110, 120], [110, 160, 220, 290], "blanco", "Rayo del cielo que aturde un instante", { r: 120 }),
    pasiva("Estatica", [6, 8], [.03, .045, .06, .075], "Cada habilidad quema vida a los que estan cerca", { cif: "Parte de su vida", pct: true }),
    hn("Juicio", [0, 3], [90, 80, 70], [220, 320, 420], [200, 300, 400], "yo", "Cae un rayo sobre TODOS los heroes enemigos", { br: 3000 })]),
  reina: heroe3("Reina oscura", "Salta y grita", ["Seduccion", "Se mueve mas rapido que otros magos"],
    cuerpo("succubus", 12, 15, [2, [0, 1]], [3, 4, 5, 6, 7, 8], [9, 10, 11], [0]), fis(500, 290, 40, 59, 58, 1, [55, 3.8, 24], "#ff3060"), [
    hn("Daga maldita", [3, 6], [9, 8, 7, 6], [80, 90, 100, 110], [50, 75, 100, 125], "blanco", "Daga que frena y envenena", { r: 110, cif: "Dano por golpe" }),
    hf("Destello", [0, 19], [12, 10, 8, 6], [60, 60, 60, 60], [70, 85, 100, 115], "linea", "Se teletransporta donde apuntes", { r: 115, cif: "Distancia" }),
    hn("Chillido", [0, 7], [8, 7, 6, 6], [100, 115, 130, 145], [85, 140, 195, 250], "yo", "Grito que dana todo alrededor", { radio: 58 }),
    hn("Onda sonica", [12, 9], [60, 50, 40], [220, 300, 380], [320, 440, 560], "linea", "Una onda enorme que arrasa en linea", { r: 190 })]),
  lunar: heroe3("Jinete lunar", "Flechas y saltos", ["Luz de luna", "De noche ve como de dia"],
    cuerpo("crystal_guardian", 12, 15, [2, [0]], [2, 3, 4, 5, 6, 7], [8, 9, 10], [11, 12, 13, 14, 15]), fis(520, 260, 46, 57, 74, 1, [56, 4.6, 19], "#c0e8ff"), [
    hn("Lluvia estelar", [2, 16], [13, 12, 11, 10], [100, 110, 120, 130], [80, 130, 180, 230], "yo", "Estrellas que caen sobre los de alrededor", { radio: 85 }),
    hn("Flecha sagrada", [0, 10], [16, 14, 12, 10], [80, 80, 80, 80], [90, 160, 230, 300], "linea", "Flecha larga: cuanto mas lejos, mas aturde", { r: 260 }),
    hf("Brinco", [0, 19], [18, 15, 12, 9], [40, 40, 40, 40], [75, 85, 95, 105], "linea", "Salta y queda ligera para atacar", { r: 105, cif: "Distancia" }),
    hf("Manto lunar", [0, 15], [100, 85, 70], [125, 125, 125], [8, 10, 12], "yo", "Todo tu equipo se vuelve invisible", { br: 3000, cif: "Segundos" })]),
  ventolera: heroe3("Ventolera", "Arco y viento", ["Ligera", "Apunta y corre"],
    cuerpo("thief", 12, 13, [2, [0, 0, 1]], [0, 2, 3, 4], [0, 2, 3], [5, 6, 7, 8, 9]), fis(500, 250, 44, 57, 76, .95, [54, 4.6, 19], "#90ff70"), [
    hn("Lazo", [3, 7], [14, 13, 12, 11], [90, 90, 90, 90], [1.4, 1.9, 2.4, 2.9], "blanco", "Ata al blanco y al que tenga detras", { r: 100, cif: "Segundos", fijo: true }),
    hn("Tiro cargado", [0, 10], [12, 11, 10, 9], [90, 100, 110, 120], [150, 220, 290, 360], "linea", "Carga un momento y atraviesa a todos", { r: 250 }),
    hf("Brisa", [2, 16], [16, 14, 12, 10], [75, 75, 75, 75], [.6, .7, .8, .9], "yo", "4 s casi intocable y muy veloz", { radio: 100, cif: "Esquivar", pct: true }),
    hf("Fuego graneado", [4, 7], [60, 50, 40], [120, 140, 160], [1.6, 2, 2.4], "blanco", "Dispara rapidisimo a un solo blanco 8 s", { r: 95, cif: "Velocidad +", pct: true })]),
  antimago: heroe3("Antimago", "Quema mana", ["Sin magia", "Resiste los hechizos"],
    cuerpo("tengu", 14, 16, [2, [0, 0, 1]], [0, 1], [6, 7, 8], [8, 9, 10]), fis(540, 200, 46, 62, 19, .8, [60, 5, 14]), [
    pasiva("Rompemana", [0, 13], [18, 28, 38, 48], "Cada golpe quema mana y hace dano extra", { cif: "Mana por golpe" }),
    hf("Parpadear", [0, 19], [12, 9, 7, 5], [50, 50, 50, 50], [75, 90, 105, 120], "linea", "Salto instantaneo y muy seguido", { r: 120, cif: "Distancia" }),
    hf("Contrahechizo", [3, 7], [15, 12, 9, 6], [45, 50, 55, 60], [1, 1.2, 1.4, 1.6], "yo", "Ningun hechizo te toca por un momento", { radio: 100, cif: "Segundos" }),
    hn("Vacio de mana", [2, 14], [60, 55, 50], [125, 200, 275], [.8, 1.05, 1.3], "blanco", "Estalla: mas dano cuanto mana le falte", { r: 100, cif: "Dano por mana", fijo: true })]),
  cronomante: heroe3("Cronomante", "Detiene el tiempo", ["Fuera del tiempo", "Su propia burbuja no lo frena"],
    cuerpo("dm100", 16, 14, [2, [0, 1]], [0, 1, 2, 3, 4, 5], [6, 7], [10, 11, 12, 13, 14]), fis(580, 250, 47, 57, 20, .9, [68, 5, 17]), [
    hf("Paso temporal", [0, 19], [14, 11, 9, 7], [40, 40, 40, 40], [70, 80, 90, 100], "linea", "Avanza y recupera la vida recien perdida", { r: 100, cif: "Distancia" }),
    hf("Dilatacion", [1, 6], [16, 14, 12, 10], [75, 80, 85, 90], [.35, .45, .55, .65], "yo", "Frena muchisimo a los de alrededor", { radio: 66, cif: "Freno", pct: true }),
    pasiva("Candado", [1, 7], [25, 40, 55, 70], "A veces el golpe aturde y pega extra (18%)"),
    hf("Cronosfera", [3, 1], [110, 95, 80], [150, 200, 250], [3.5, 4, 4.5], "area", "Burbuja que congela a todos, tambien aliados", { r: 100, radio: 48, cif: "Segundos" })]),
  caballero: heroe3("Caballero", "Aturde y arrasa", ["Honor", "Aguanta en primera fila"],
    cuerpo("guard", 12, 16, [2, [0, 1]], [2, 3, 4, 5, 6, 7], [8, 9, 10], [11, 12, 13, 14]), fis(640, 220, 48, 55, 20, 1, [76, 5, 17]), [
    hn("Martillo", [5, 8], [14, 13, 12, 11], [110, 115, 120, 125], [80, 130, 180, 230], "blanco", "Martillazo a distancia que aturde en area", { r: 100, radio: 34 }),
    pasiva("Gran barrido", [6, 8], [.3, .45, .6, .75], "Los golpes dan tambien a los de al lado", { cif: "Dano repartido", pct: true }),
    hf("Grito de guerra", [3, 7], [24, 22, 20, 18], [30, 40, 50, 60], [6, 9, 12, 15], "yo", "Armadura y velocidad para los tuyos", { radio: 80, br: 90, cif: "Armadura extra" }),
    hf("Fuerza divina", [4, 7], [80, 70, 60], [100, 150, 200], [1.1, 1.5, 1.9], "yo", "20 s pegando muchisimo mas fuerte", { radio: 50, cif: "Dano extra", pct: true })]),
  marea: heroe3("Cazamareas", "Ola gigante", ["Escamas", "Mas armadura y menos tiempo aturdido"],
    cuerpo("piranha", 12, 16, [3, [4, 5, 6, 5]], [4, 5, 6], [7, 8, 9], [11, 12, 13, 14]), fis(660, 240, 45, 53, 22, 1.05, [78, 4.5, 18]), [
    hn("Chorro", [0, 21], [13, 12, 11, 10], [90, 100, 110, 120], [90, 150, 210, 270], "blanco", "Chorro a presion que frena y quita armadura", { r: 110 }),
    pasiva("Coraza abisal", [3, 7], [3, 5, 7, 9], "Armadura y resistencia a quedar aturdido", { cif: "Armadura" }),
    hn("Golpe de ancla", [1, 9], [9, 8, 7, 6], [40, 50, 60, 70], [70, 110, 150, 190], "yo", "Barre alrededor y deja sin poder pegar", { radio: 38 }),
    hn("Maremoto", [2, 14], [100, 90, 80], [160, 240, 320], [200, 300, 400], "yo", "Tentaculos que aturden a todos a gran distancia", { radio: 110 })]),
  osa: heroe3("Rey rata", "Zarpazos que crecen", ["Hambre", "Ataca sin parar"],
    cuerpo("ratking", 16, 17, [3, [0, 1, 2]], [3, 4, 5, 6], [3, 4, 5], [0]), fis(600, 210, 44, 59, 19, .82, [70, 4.6, 15]), [
    hn("Temblor", [1, 8], [11, 10, 9, 8], [75, 80, 85, 90], [80, 130, 180, 230], "yo", "Salta y golpea el suelo frenando", { radio: 42 }),
    hf("Frenesi salvaje", [4, 7], [12, 11, 10, 9], [45, 55, 65, 75], [1, 1.4, 1.8, 2.2], "yo", "4 s atacando a toda velocidad", { radio: 45, cif: "Velocidad +", pct: true }),
    pasiva("Zarpas", [3, 6], [6, 10, 14, 18], "Cada golpe al mismo enemigo suma mas dano", { cif: "Dano acumulado" }),
    hf("Furor", [1, 7], [60, 45, 30], [0, 0, 0], [.5, .6, .7], "yo", "Se libra de todo y recibe mucho menos dano", { radio: 60, cif: "Dano que evita", pct: true })]),
  erizo: heroe3("Erizo", "Cuanto mas pelea, peor", ["Espalda dura", "Dificil de tumbar"],
    cuerpo("gnoll_guard", 12, 16, [2, [0, 1]], [4, 5, 6, 7], [2, 3, 0], [8, 9, 10]), fis(640, 240, 43, 54, 20, 1, [76, 4.4, 17]), [
    hn("Moco", [0, 24], [3, 3, 3, 3], [20, 22, 24, 26], [1.5, 2, 2.5, 3], "blanco", "Frena y baja armadura, y se acumula", { r: 90, cif: "Armadura que quita", fijo: true }),
    hn("Puas al aire", [2, 7], [4, 3.5, 3, 2.5], [35, 35, 35, 35], [22, 30, 38, 46], "yo", "Lanza puas; mas dano cada vez seguida", { radio: 52 }),
    pasiva("Lomo de puas", [3, 7], [.1, .16, .22, .28], "Recibe menos dano de todo", { cif: "Dano que evita", pct: true }),
    hf("Senda de guerra", [1, 8], [50, 40, 30], [70, 80, 90], [12, 20, 28], "yo", "25 s mas rapido y cada vez pega mas", { radio: 50, cif: "Dano extra" })]),
  vudu: heroe3("Curandero vudu", "Cura y maldice", ["Vudu", "Sus totems pegan solos"],
    cuerpo("gnoll_geomancer", 12, 16, [2, [0, 1]], [4, 5, 6, 7], [2, 3, 0], [8, 9, 10]), fis(500, 280, 38, 55, 64, 1.05, [54, 3.8, 24], "#c060ff"), [
    hn("Barril", [8, 0], [14, 13, 12, 11], [100, 110, 120, 130], [50, 75, 100, 125], "blanco", "Barril que rebota y aturde a varios", { r: 100 }),
    hn("Cura vudu", [0, 3], [18, 16, 14, 12], [70, 90, 110, 130], [20, 30, 40, 50], "yo", "Te cura y a los tuyos durante 6 s", { radio: 60, cif: "Cura por segundo" }),
    hn("Maldicion", [3, 3], [20, 18, 16, 14], [90, 100, 110, 120], [14, 20, 26, 32], "area", "Danan mas cuanta mas vida pierden", { r: 100, radio: 34 }),
    hn("Totem de muerte", [12, 3], [80, 70, 60], [200, 240, 280], [70, 100, 130], "yo", "Totem que dispara sin parar mientras no te muevas", { radio: 110, cif: "Dano por disparo" })]),
  serpientes: heroe3("Encantador", "Serpientes guardianas", ["Encanto", "Los animales le obedecen"],
    cuerpo("blacksmith", 13, 16, [3, [0, 1, 2, 3]], [0, 1, 2, 3], [0, 2], [0]), fis(490, 300, 37, 54, 62, 1.05, [52, 3.6, 25], "#80ffd0"), [
    hn("Chispazo", [0, 13], [11, 10, 9, 8], [90, 110, 130, 150], [110, 160, 210, 260], "blanco", "Electricidad en abanico a varios", { r: 100 }),
    hf("Encantar", [8, 13], [20, 17, 14, 11], [100, 110, 120, 130], [1.8, 2.2, 2.6, 3], "blanco", "Convierte a un enemigo en oveja", { r: 100, cif: "Segundos" }),
    hn("Grilletes", [3, 6], [16, 15, 14, 13], [90, 100, 110, 120], [50, 80, 110, 140], "blanco", "Lo ata y le hace dano mientras no te muevas", { r: 80, cif: "Dano por segundo" }),
    hn("Nido de serpientes", [1, 7], [90, 80, 70], [200, 300, 400], [24, 34, 44], "area", "Ocho serpientes fijas que escupen y tumban torres", { r: 90, cif: "Dano por serpiente" })]),
  segador: heroe3("Segador", "Plaga y sentencia", ["Peste", "Vive de la muerte"],
    cuerpo("undead", 12, 15, [2, [0]], [4, 5, 6, 7, 8, 9], [14, 15, 16], [10, 11, 12, 13]), fis(540, 280, 40, 53, 60, 1.1, [62, 3.6, 24], "#a0ff60"), [
    hn("Pulso de muerte", [0, 24], [8, 7, 6, 5], [100, 125, 150, 175], [70, 110, 150, 190], "yo", "Dana a los rivales y cura a los tuyos", { radio: 62 }),
    hf("Sudario", [0, 15], [22, 20, 18, 16], [50, 50, 50, 50], [2.5, 3, 3.5, 4], "yo", "Fantasma: no te pegan y te curas mas", { radio: 60, cif: "Segundos" }),
    pasiva("Paro cardiaco", [3, 1], [.006, .009, .012, .015], "Los enemigos cerca pierden vida sin parar", { cif: "Parte por segundo", pct: true }),
    hn("Guadana", [2, 7], [100, 85, 70], [200, 300, 400], [.45, .6, .75], "blanco", "Mas dano cuanta vida le falte", { r: 90, cif: "Dano por vida perdida", fijo: true })]),
  vibora: heroe3("Vibora", "Veneno que frena", ["Alas", "Flota sobre el suelo"],
    cuerpo("swarm", 16, 16, [6, [0, 1, 2, 3, 4, 5]], [0, 1, 2, 3, 4, 5], [6, 7, 8, 9], [11, 12, 13, 14]), fis(520, 250, 45, 52, 70, 1, [60, 4.4, 20], "#70ff40"), [
    pasiva("Aguijon toxico", [0, 24], [10, 18, 26, 34], "Sus disparos envenenan y frenan", { cif: "Dano por segundo" }),
    hn("Charco toxico", [0, 9], [16, 14, 12, 10], [80, 80, 80, 80], [25, 40, 55, 70], "area", "Charco que quema y quita armadura", { r: 110, radio: 36, cif: "Dano por segundo" }),
    pasiva("Piel corrosiva", [3, 7], [10, 16, 22, 28], "El que le pega queda envenenado", { cif: "Dano por segundo" }),
    hn("Picadura letal", [3, 3], [50, 40, 30], [125, 150, 175], [80, 120, 160], "blanco", "Veneno muy fuerte que casi lo para", { r: 100, cif: "Dano por segundo" })]),
  sangriento: heroe3("Acechador", "Huele la sangre", ["Cazador", "Persigue a los heridos"],
    cuerpo("ripper", 15, 14, [2, [0, 1]], [2, 3, 4, 5, 6, 7], [10, 11, 12], [13, 14, 15, 16]), fis(580, 220, 46, 58, 20, .9, [68, 4.8, 17]), [
    hf("Sed de sangre", [1, 8], [9, 8, 7, 6], [45, 50, 55, 60], [.4, .55, .7, .85], "yo", "Ataca mas rapido y se cura 6 s", { radio: 45, cif: "Velocidad +", pct: true }),
    hn("Rito", [0, 5], [15, 14, 13, 12], [90, 100, 110, 120], [120, 180, 240, 300], "area", "Circulo que tarda en estallar, pero duele", { r: 130, radio: 40 }),
    pasiva("Rastro", [2, 16], [.15, .22, .29, .36], "Corre mucho mas si un heroe rival esta herido", { cif: "Velocidad extra", pct: true }),
    hn("Ruptura", [3, 1], [70, 60, 50], [150, 175, 200], [1.4, 2, 2.6], "blanco", "Si se mueve, se desangra", { r: 100, cif: "Dano por paso", fijo: true })]),
  vacio: heroe3("Vacio", "Agujero negro", ["Gravedad", "Atrae el desastre"],
    cuerpo("eye", 16, 18, [3, [0, 1, 2]], [0, 1, 2], [3, 4], [8, 9]), fis(520, 300, 38, 52, 62, 1.1, [58, 3.6, 25], "#b060ff"), [
    hn("Mal de ojo", [0, 15], [14, 13, 12, 11], [100, 115, 130, 145], [35, 55, 75, 95], "blanco", "Lo aturde tres veces seguidas", { r: 100, cif: "Dano por golpe" }),
    hf("Engendros", [0, 13], [30, 27, 24, 21], [120, 130, 140, 150], [200, 260, 320, 380], "yo", "Invoca tres ojitos que pelean contigo", { br: 120, radio: 90, cif: "Vida de cada uno" }),
    hn("Noche cerrada", [6, 8], [28, 26, 24, 22], [110, 130, 150, 170], [.04, .05, .06, .07], "area", "Zona que quita parte de la vida cada segundo", { r: 110, radio: 46, cif: "Parte de la vida", pct: true, fijo: true }),
    hn("Agujero negro", [2, 16], [130, 115, 100], [275, 375, 475], [70, 110, 150], "area", "Traga y sujeta a todos mientras no te muevas", { r: 90, radio: 55, cif: "Dano por segundo" })]),
  comandante: heroe3("Comandante", "Duelos a muerte", ["Veterana", "Cada duelo ganado le da +6 de dano (hasta 48)"],
    cuerpo("statue", 12, 15, [2, [0]], [2, 3, 4, 5, 6, 7], [8, 9, 10], [11, 12, 13, 14, 15]), fis(580, 240, 43, 56, 20, .95, [74, 4.8, 18]), [
    hn("Andanada", [0, 10], [16, 15, 14, 13], [100, 110, 120, 130], [60, 90, 120, 150], "area", "Lluvia de flechas: mas dano si hay mas", { r: 120, radio: 40 }),
    hn("Animo", [3, 7], [16, 15, 14, 13], [80, 90, 100, 110], [30, 42, 54, 66], "aliado", "Limpia a un aliado y lo cura rapido", { r: 100, cif: "Cura por segundo" }),
    pasiva("Contraataque", [2, 7], [.35, .45, .55, .65], "Al recibir golpes a veces responde y se cura", { cif: "Dano y cura", pct: true }),
    hf("Duelo", [1, 7], [50, 45, 40], [75, 90, 105], [3.5, 4, 4.5], "blanco", "Los dos pelean sin escapar. El que gana, crece", { r: 60, cif: "Segundos" })]),
  automata: heroe3("Automata", "Atrapa y dispara", ["Blindaje", "Es una maquina muy dura"],
    cuerpo("dm200", 21, 18, [2, [0, 1]], [2, 3, 4, 5], [6, 7, 8], [9, 10, 11]), fis(660, 250, 44, 52, 22, 1.1, [78, 4.4, 19]), [
    hn("Bateria", [6, 8], [28, 26, 24, 22], [80, 90, 100, 110], [20, 32, 44, 56], "yo", "Dispara chispas que aturden a su lado 8 s", { radio: 40 }),
    hf("Engranajes", [3, 1], [18, 17, 16, 15], [80, 90, 100, 110], [3, 3.5, 4, 4.5], "yo", "Un cerco de engranajes: nadie sale ni entra", { radio: 40, cif: "Segundos" }),
    hn("Bengala", [0, 5], [16, 14, 12, 10], [50, 50, 50, 50], [80, 120, 160, 200], "area", "Cohete que llega a cualquier parte del mapa", { r: 3000, radio: 34 }),
    hn("Arpeo", [2, 8], [55, 45, 35], [150, 150, 150], [100, 200, 300], "linea", "Se engancha al primero en linea y vuela hasta el", { r: 260 })]),
};
Object.assign(CLASES, HEROES3);
ORDEN_CLASES.push(...Object.keys(HEROES3));
// los nuevos compran como uno de los de siempre
const PARECIDO3 = { piromante: "mage", hechicero: "mage", tronador: "mage", reina: "mage", lunar: "huntress", ventolera: "huntress", antimago: "rogue", cronomante: "duelist", caballero: "warrior", marea: "warrior",
  osa: "duelist", erizo: "warrior", vudu: "cleric", serpientes: "cleric", segador: "cleric", vibora: "huntress", sangriento: "rogue", vacio: "mage", comandante: "warrior", automata: "warrior" };
