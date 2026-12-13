// Shattered Ancient: 11 heroes mas, con la forma de jugar de los mas conocidos de los juegos de este genero
"use strict";

// el dibujo de cada heroe nuevo: hoja, tamano del cuadro y animaciones [dato, cuadros]
const cuerpo = (hoja, fw, fh, quieto, correr, atacar, morir, fila = 0) => ({ hoja, fw, fh, fila, anim: { quieto, correr: [1, correr], atacar: [1, atacar], morir: [9, morir] } });

// mira: como se apunta. usa(c): lo que hace. pasiva: se aprende y actua sola
const hn = (n, ic, cd, m, v, mira, d, extra) => Object.assign({ n, t: "nuevo", ic, cd, m, v, mira, d }, extra);
const pasiva = (n, ic, v, d, extra) => Object.assign({ n, t: "pasiva", ic, v, d, cd: v.map(() => 0), m: v.map(() => 0) }, extra);

Object.assign(CLASES, {
  carnicero: { n: "Carnicero", rol: "Gancho y aguante", hp: 660, mana: 220, dmg: 46, vel: 52, rango: 20, cad: 1, sube: [80, 4.4, 16],
    pas: ["Apetito", "Cada heroe que cae cerca le da vida maxima para siempre"], cuerpo: cuerpo("ghoul", 12, 14, [2, [0, 0, 0, 1]], [2, 3, 4, 5, 6, 7], [0, 8, 9], [10, 11, 12, 13]),
    hab: [
      hn("Gancho", [3, 6], [13, 12, 11, 10], [60, 65, 70, 75], [90, 150, 210, 270], "linea", "Lanza el gancho y arrastra al primero que toque", { r: 130 }),
      hn("Podredumbre", [0, 24], [14, 13, 12, 11], [40, 45, 50, 55], [22, 34, 46, 58], "yo", "Gas 4 s que dana y frena a tu alrededor", { radio: 34, cif: "Dano por segundo" }),
      pasiva("Carne", [3, 1], [25, 40, 55, 70], "Mas vida por cada heroe que cae cerca", { cif: "Vida por caida" }),
      hn("Destripar", [2, 7], [60, 50, 40], [100, 130, 160], [110, 170, 230], "blanco", "Sujeta y destroza a un enemigo durante 3 s", { r: 32, cif: "Dano por segundo" })] },
  espadachin: { n: "Espadachin", rol: "Espadas y curacion", hp: 560, mana: 220, dmg: 46, vel: 58, rango: 20, cad: .84, sube: [62, 5, 16],
    pas: ["Disciplina", "Ataca un poco mas rapido que los demas"], cuerpo: cuerpo("monk", 15, 14, [3, [1, 0, 1, 2]], [11, 12, 13, 14, 15, 16], [3, 4, 5, 6], [8, 9, 10]),
    hab: [
      hn("Torbellino", [0, 7], [18, 16, 14, 12], [80, 85, 90, 95], [50, 70, 90, 110], "yo", "Gira 3 s: dana alrededor y resiste la magia", { radio: 34, cif: "Dano por segundo" }),
      hn("Totem", [12, 3], [34, 30, 26, 22], [90, 100, 110, 120], [30, 45, 60, 75], "yo", "Planta un totem que cura a los aliados 6 s", { radio: 55, cif: "Cura por segundo" }),
      pasiva("Filo certero", [2, 7], [.15, .2, .25, .3], "Probabilidad de golpe doble", { cif: "Probabilidad", pct: true }),
      hn("Mil tajos", [4, 7], [70, 60, 50], [130, 160, 190], [70, 100, 130], "blanco", "Salta entre enemigos tajando, sin que le puedan pegar", { r: 75, cif: "Dano por tajo" })] },
  sombra: { n: "Sombra", rol: "Criticos enormes", hp: 520, mana: 200, dmg: 47, vel: 59, rango: 19, cad: .85, sube: [58, 5.4, 14],
    pas: ["Niebla", "De noche no pierde casi nada de vista"], cuerpo: cuerpo("wraith", 14, 15, [4, [0, 1]], [0, 1], [0, 2, 3], [4, 5, 6, 7]),
    hab: [
      hn("Daga", [3, 6], [9, 8, 7, 6], [30, 30, 30, 30], [60, 100, 140, 180], "blanco", "Daga a distancia que frena", { r: 120 }),
      hn("Salto fantasma", [0, 19], [12, 10, 8, 6], [35, 40, 45, 50], [.3, .45, .6, .75], "blanco", "Salta hasta un enemigo y ataca mas rapido", { r: 105, cif: "Velocidad de ataque +", pct: true }),
      pasiva("Desvanecer", [0, 15], [.15, .22, .29, .36], "Esquiva golpes", { cif: "Esquivar", pct: true }),
      pasiva("Golpe de gracia", [0, 3], [3, 3.8, 4.6], "A veces un golpe hace muchisimo mas", { cif: "Multiplica el dano por" })] },
  rey: { n: "Rey caido", rol: "Vuelve de la muerte", hp: 640, mana: 210, dmg: 48, vel: 54, rango: 20, cad: .98, sube: [74, 4.8, 15],
    pas: ["Corona", "Muy duro de matar"], cuerpo: cuerpo("king", 16, 16, [2, [0, 0, 0, 1]], [2, 3, 4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]),
    hab: [
      hn("Fuego fatuo", [0, 5], [13, 12, 11, 10], [70, 75, 80, 85], [70, 120, 170, 220], "blanco", "Bola de fuego verde que aturde", { r: 110 }),
      pasiva("Vampirismo", [2, 1], [.12, .18, .24, .3], "Se cura con cada golpe", { cif: "Robo de vida", pct: true }),
      pasiva("Golpe mortal", [1, 8], [.6, 1, 1.4, 1.8], "A veces pega mucho mas fuerte (15%)", { cif: "Dano extra", pct: true }),
      pasiva("Reencarnacion", [12, 3], [150, 120, 90], "Al morir revive ahi mismo y frena a los que rodean", { cif: "Se recarga en segundos" })] },
  verdugo: { n: "Verdugo", rol: "Aguanta y ejecuta", hp: 700, mana: 190, dmg: 44, vel: 56, rango: 20, cad: 1, sube: [86, 4, 14],
    pas: ["Piel dura", "Tiene armadura extra"], cuerpo: cuerpo("brute", 12, 16, [2, [0, 0, 0, 1, 0, 0, 1, 1]], [4, 5, 6, 7], [2, 3, 0], [8, 9, 10]),
    hab: [
      hn("Desafio", [0, 0], [17, 15, 13, 11], [70, 75, 80, 85], [8, 11, 14, 17], "yo", "Obliga a todos alrededor a pegarte y ganas armadura", { radio: 55, cif: "Armadura extra" }),
      hn("Hambre", [1, 8], [12, 11, 10, 9], [50, 55, 60, 65], [18, 28, 38, 48], "blanco", "El enemigo se desangra y va lento 6 s", { r: 90, cif: "Dano por segundo" }),
      pasiva("Contragolpe", [0, 7], [40, 65, 90, 115], "Al recibir golpes a veces gira y corta todo (22%)"),
      hn("Sentencia", [1, 7], [50, 42, 35], [80, 100, 120], [260, 380, 500], "blanco", "Remata al que tenga menos vida que el corte. Si mata, se recarga", { r: 30, cif: "Vida que remata" })] },
  hechicera: { n: "Hechicera", rol: "Hielo y mana", hp: 470, mana: 310, dmg: 35, vel: 52, rango: 66, cad: 1.1, sube: [50, 3.4, 27], bala: "#a0e8ff",
    pas: ["Frio", "Sus disparos son de hielo"], cuerpo: cuerpo("elemental", 12, 14, [5, [28, 29, 30]], [28, 29, 31], [32, 33, 34], [35, 36, 37, 38]),
    hab: [
      hn("Nova", [0, 21], [12, 11, 10, 9], [70, 80, 90, 100], [90, 140, 190, 240], "area", "Estallido de hielo que frena", { r: 110, radio: 40 }),
      hn("Congelar", [0, 24], [12, 11, 10, 9], [80, 90, 100, 110], [40, 60, 80, 100], "blanco", "Encierra en hielo: no se mueve y sufre dano", { r: 90, cif: "Dano por segundo" }),
      pasiva("Aura de mana", [0, 13], [1.5, 2.5, 3.5, 4.5], "Todo tu equipo recupera mas mana", { cif: "Mana por segundo" }),
      hn("Ventisca", [0, 10], [70, 60, 50], [150, 180, 210], [70, 100, 130], "yo", "6 s de explosiones de hielo alrededor. No te muevas", { radio: 72, cif: "Dano por explosion" })] },
  rompetierra: { n: "Rompetierra", rol: "Aturde a muchos", hp: 620, mana: 250, dmg: 45, vel: 53, rango: 22, cad: 1.05, sube: [72, 4.5, 20],
    pas: ["Roca", "Cada habilidad que usa sacude y aturde a los pegados a el"], cuerpo: cuerpo("golem", 17, 19, [2, [0, 0, 1, 1]], [2, 3, 4, 5], [6, 7, 8], [10, 11, 12, 13]),
    hab: [
      hn("Grieta", [1, 7], [15, 14, 13, 12], [90, 100, 110, 120], [80, 130, 180, 230], "linea", "Levanta una pared de roca que aturde y bloquea el paso", { r: 125 }),
      hn("Totem de piedra", [1, 3], [8, 7, 6, 5], [40, 45, 50, 55], [1, 1.6, 2.2, 2.8], "yo", "Tu siguiente golpe hace muchisimo mas", { cif: "Dano extra", pct: true }),
      pasiva("Replica", [0, 7], [30, 50, 70, 90], "El temblor de sus habilidades pega mas fuerte"),
      hn("Cataclismo", [2, 16], [70, 60, 50], [140, 170, 200], [90, 130, 170], "yo", "Mientras mas enemigos cerca, mas fuerte el golpe", { radio: 80 })] },
  tirador: { n: "Tirador", rol: "Dispara desde lejos", hp: 470, mana: 220, dmg: 45, vel: 50, rango: 82, cad: 1.15, sube: [50, 5, 17], bala: "#ffd070",
    pas: ["Vigia", "Ve y dispara mas lejos que nadie"], cuerpo: cuerpo("gnoll", 12, 15, [2, [0, 0, 0, 1]], [4, 5, 6, 7], [2, 3, 0], [8, 9, 10]),
    hab: [
      hn("Metralla", [4, 10], [14, 12, 10, 8], [60, 65, 70, 75], [20, 32, 44, 56], "area", "Lluvia de plomo 6 s que dana y frena", { r: 135, radio: 40, cif: "Dano por segundo" }),
      pasiva("Tiro a la cabeza", [5, 10], [30, 50, 70, 90], "A veces dana mas y aturde un momento (35%)", { cif: "Dano extra" }),
      pasiva("Punteria fina", [2, 16], [10, 18, 26, 34], "Mas alcance de disparo", { cif: "Alcance extra" }),
      hn("Asesinato", [12, 9], [55, 45, 35], [150, 180, 210], [300, 440, 580], "blanco", "Apunta un momento y dispara desde lejisimos", { r: 260 })] },
  liche: { n: "Liche", rol: "Hielo que rebota", hp: 500, mana: 290, dmg: 36, vel: 52, rango: 64, cad: 1.1, sube: [54, 3.5, 25], bala: "#90c8ff",
    pas: ["Ultratumba", "Cada muerte cercana le devuelve mana"], cuerpo: cuerpo("necromancer", 16, 16, [2, [0, 0, 0, 1]], [0, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]),
    hab: [
      hn("Estallido gelido", [0, 21], [11, 10, 9, 8], [70, 85, 100, 115], [90, 140, 190, 240], "blanco", "Golpea a uno y enfria a los de al lado", { r: 100, radio: 34 }),
      hn("Escudo de hielo", [3, 7], [16, 14, 12, 10], [50, 55, 60, 65], [10, 15, 20, 25], "aliado", "Protege a un aliado y enfria a los que se acercan 6 s", { r: 100, cif: "Armadura extra" }),
      hn("Mirada", [0, 19], [18, 16, 14, 12], [50, 55, 60, 65], [1.2, 1.6, 2, 2.4], "blanco", "El enemigo camina hacia ti sin poder hacer nada", { r: 80, cif: "Segundos" }),
      hn("Cadena helada", [2, 14], [65, 55, 45], [170, 210, 250], [130, 190, 250], "blanco", "Orbe que rebota hasta 8 veces entre enemigos", { r: 110 })] },
  pugna: { n: "Pugna", rol: "Magia y drenaje", hp: 470, mana: 300, dmg: 36, vel: 54, rango: 64, cad: 1.05, sube: [50, 3.6, 27], bala: "#80ff60",
    pas: ["Abismo", "Sus habilidades mueven mucha magia"], cuerpo: cuerpo("imp", 12, 14, [3, [0, 1]], [0, 2, 0, 3], [0, 3, 4], [2, 3, 4]),
    hab: [
      hn("Explosion abisal", [6, 8], [7, 6, 5, 4], [65, 80, 95, 110], [80, 130, 180, 230], "area", "Estalla al poco rato. Tambien dana edificios", { r: 100, radio: 32 }),
      hn("Decrepitud", [0, 15], [16, 14, 12, 10], [60, 60, 60, 60], [2, 2.5, 3, 3.5], "blanco", "Lo vuelve fantasma: no pega ni recibe golpes, pero sufre mas magia", { r: 100, cif: "Segundos" }),
      hn("Guardian del vacio", [3, 3], [30, 28, 26, 24], [80, 80, 80, 80], [40, 60, 80, 100], "yo", "Totem que fulmina al rival que lance habilidades cerca", { radio: 90 }),
      hn("Drenar vida", [2, 1], [30, 22, 14], [125, 175, 225], [90, 130, 170], "blanco", "Chupa la vida del enemigo mientras no te muevas", { r: 90, cif: "Dano por segundo" })] },
});

// ------------------------------------------------------------ el arcanista: tres elementos y diez hechizos
const ELEMENTOS = [{ n: "Cuarzo", c: "#70c8ff" }, { n: "Viento", c: "#e090ff" }, { n: "Ascua", c: "#ffa030" }];
const orbe = (i, ic, d) => ({ n: ELEMENTOS[i].n, t: "orbe", ic, orbe: i, d, cd: [0, 0, 0, 0], m: [0, 0, 0, 0], v: [0, 0, 0, 0] });
// clave = cuantos de cada elemento lleva, en orden (0 Cuarzo, 1 Viento, 2 Ascua). v, cd y m: un valor por nivel de Invocar
const he = (clave, n, ic, cd, m, v, mira, d, extra) => [clave, Object.assign({ clave, n, t: "nuevo", ic, cd, m, v, mira, d }, extra)];
const HECHIZOS = Object.fromEntries([
  he("000", "Golpe frio", [0, 21], [20, 17, 14], [90, 100, 110], [35, 50, 65], "blanco", "Castiga con hielo una y otra vez: lo interrumpe 4 s", { r: 100 }),
  he("001", "Paso fantasma", [0, 15], [35, 28, 22], [120, 130, 140], [5, 6.5, 8], "yo", "Invisible y frena a los que pasen cerca", { radio: 40, cif: "Segundos" }),
  he("002", "Muro de hielo", [0, 19], [24, 20, 16], [110, 120, 130], [35, 55, 75], "linea", "Pared helada que frena y quema de frio", { r: 70, cif: "Dano por segundo" }),
  he("111", "Pulso", [6, 8], [28, 24, 20], [110, 125, 140], [130, 200, 270], "area", "Tras un instante borra mana y dana", { r: 130, radio: 46, cif: "Mana que borra" }),
  he("011", "Tornado", [2, 16], [28, 23, 18], [140, 150, 160], [80, 130, 180], "linea", "Levanta por los aires a todo lo que cruza", { r: 170 }),
  he("112", "Presteza", [4, 7], [18, 15, 12], [60, 70, 80], [30, 45, 60], "aliado", "Un aliado ataca mas rapido y pega mas 8 s", { r: 100, cif: "Dano extra" }),
  he("222", "Rayo solar", [0, 3], [24, 20, 16], [140, 160, 180], [260, 380, 500], "area", "Cae en cualquier parte del mapa tras 1.6 s", { r: 3000, radio: 24 }),
  he("022", "Forja", [1, 7], [32, 27, 22], [75, 90, 105], [260, 380, 500], "yo", "Invoca dos espiritus de fuego que pelean contigo", { cif: "Vida de cada uno" }),
  he("122", "Meteoro rodante", [0, 5], [40, 34, 28], [180, 200, 220], [70, 100, 130], "linea", "Un meteoro cae y rueda arrasando", { r: 150, cif: "Dano por golpe" }),
  he("012", "Onda muda", [3, 13], [30, 25, 20], [200, 215, 230], [110, 170, 230], "linea", "Empuja y desarma a los que tengas delante", { r: 110 }),
]);
CLASES.arcanista = { n: "Arcanista", rol: "Diez hechizos en uno", hp: 500, mana: 320, dmg: 38, vel: 54, rango: 60, cad: 1.05, sube: [56, 3.8, 28], bala: "#c8a0ff",
  pas: ["Elementos", "Los 3 ultimos que toques deciden el hechizo de Invocar"], cuerpo: cuerpo("warlock", 12, 15, [2, [0, 1]], [2, 3, 4, 5], [0, 5, 6], [7, 8, 9, 10]),
  hab: [orbe(0, [0, 13], "Anade un Cuarzo. Los Cuarzos activos curan poco a poco"), orbe(1, [2, 16], "Anade un Viento. Dan velocidad de ataque y de paso"), orbe(2, [0, 5], "Anade un Ascua. Dan dano de ataque"),
    { n: "Invocar", t: "nuevo", ic: [3, 1], cd: [0, 0, 0], m: [0, 0, 0], v: [0, 0, 0], d: "Lanza el hechizo de tus tres elementos", mira: "yo" }] };

ORDEN_CLASES.push("carnicero", "espadachin", "sombra", "rey", "verdugo", "hechicera", "rompetierra", "tirador", "liche", "pugna", "arcanista");
const claveDe = h => [...(h.orbes || [0, 1, 2])].sort().join("");
const hechizoDe = h => HECHIZOS[claveDe(h)];
